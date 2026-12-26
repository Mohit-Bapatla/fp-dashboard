import "server-only";
import { prisma } from "@/lib/db/prisma";
import { verifyOpportunityUrl } from "@/lib/opportunities/url-verifier";
import { studentDirectoryOpportunityWhere } from "@/lib/opportunities/student-visibility";
import { enforceRateLimit } from "@/lib/security/rate-limit";

export function approvedAddresses(input: string, now: Date) {
  const entries = new Set<string>();
  for (const entry of input.split(/\s+/)) {
    const [date, address] = entry.split("|");
    if (
      !address ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !(Date.parse(date) > now.getTime()) ||
      Date.parse(date) > now.getTime() + 31 * 86400000
    )
      continue;
    try {
      const url = new URL(address);
      if (
        url.protocol === "https:" &&
        !url.username &&
        !url.password &&
        !url.search &&
        !url.hash &&
        !url.port &&
        url.href === address &&
        address.length <= 500
      )
        entries.add(address);
    } catch {
      continue;
    }
  }
  return [...entries].slice(0, 500);
}
export async function scanSources(now = new Date()) {
  const approved = approvedAddresses(
    process.env.DISCOVER_APPROVED_SOURCES ?? "",
    now,
  );
  if (!approved.length)
    return {
      success: true,
      skipped: true,
      checked: 0,
      reason: "No current source approvals",
    };
  const lock = await enforceRateLimit({
    action: "discover_sources",
    identifier: "cron",
    limit: 1,
    windowSeconds: 900,
  });
  if (!lock.allowed) return { success: true, skipped: true, checked: 0 };
  const id = "sources-" + now.toISOString();
  await prisma.discoverRun.create({
    data: { id, status: "running", summary: {} },
  });
  try {
    const urls = await prisma.opportunity.findMany({
      where: {
        ...studentDirectoryOpportunityWhere(now),
        AND: [
          {
            OR: [
              { officialSourceUrl: { in: approved } },
              { officialApplicationUrl: { in: approved } },
            ],
          },
        ],
      },
      select: { officialSourceUrl: true, officialApplicationUrl: true },
    });
    const eligible = [
      ...new Set(
        urls
          .flatMap((o) => [o.officialSourceUrl, o.officialApplicationUrl])
          .filter((s): s is string => !!s && approved.includes(s)),
      ),
    ];
    if (eligible.length)
      await prisma.discoverSource.createMany({
        data: eligible.map((url) => ({ url, due: now })),
        skipDuplicates: true,
      });
    const queue = await prisma.discoverSource.findMany({
      where: {
        url: { in: eligible },
        due: { lte: now },
        state: { notIn: ["BOT_PROTECTED", "BLOCKED"] },
      },
      orderBy: { due: "asc" },
      take: 500,
    });
    const hosts = new Set<string>();
    const selected = queue
      .filter((s) => {
        const host = new URL(s.url).hostname;
        if (hosts.has(host)) return false;
        hosts.add(host);
        return true;
      })
      .slice(0, 8);
    let flagged = 0;
    for (let i = 0; i < selected.length; i += 4) {
      await Promise.all(
        selected.slice(i, i + 4).map(async (s) => {
          const result = await verifyOpportunityUrl(s.url, s.digest, {
            scheduled: true,
            previousStatus:
              s.state === "LIKELY_CLOSED" ? "LIKELY_CLOSED" : null,
          });
          const ok = !!result.contentHash;
          const state = result.status;
          const delay = ok
            ? 7 * 24
            : Math.min(24 * 30, 2 ** Math.min(s.failures + 1, 10));
          const due = new Date(now.getTime() + delay * 3600000);
          if (state !== "HEALTHY") flagged++;
          const old =
            s.details &&
            typeof s.details === "object" &&
            !Array.isArray(s.details)
              ? s.details
              : {};
          const next = result.findings;
          const changes =
            next && s.digest
              ? (["finance", "eligibility", "cycle"] as const).filter(
                  (k) => old[k] !== next[k],
                )
              : [];
          await prisma.$transaction([
            prisma.discoverSource.update({
              where: { url: s.url },
              data: {
                state,
                due,
                checked: now,
                digest: result.contentHash ?? s.digest,
                failures: ok ? 0 : { increment: 1 },
                successes: { increment: ok ? 1 : 0 },
                details: next ? { ...next, changes } : undefined,
              },
            }),
            prisma.auditLog.create({
              data: {
                action: "DISCOVER_SOURCE_CHECK",
                entityType: "DiscoverRun",
                entityId: id,
                metadata: {
                  host: new URL(s.url).hostname,
                  state,
                  changes,
                  previous: s.digest,
                  current: result.contentHash,
                  code: result.httpStatus,
                },
              },
            }),
          ]);
        }),
      );
    }
    const summary = {
      checked: selected.length,
      flagged,
      eligible: eligible.length,
    };
    await prisma.discoverRun.update({
      where: { id },
      data: { summary, status: flagged ? "review" : "ok" },
    });
    return { ...summary, success: true, skipped: false };
  } catch {
    await prisma.discoverRun.update({
      where: { id },
      data: { summary: { retry: true }, status: "failed" },
    });
    throw new Error("Discover source check failed");
  }
}
