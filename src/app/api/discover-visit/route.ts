import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { randomUUID, createHash } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { issueReferral, verifiedReferral } from "@/lib/public/referral";
import {
  acquisitionChannel,
  insightEvents,
  measurementSeconds,
  referralCandidate,
} from "@/lib/analytics/discover-events";
import { enforcePublicRateLimit } from "@/lib/security/rate-limit";
const cookie = "fp-insights-id";
const path = "/api/discover-visit";
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const referralKey = (value: string | null) =>
  value ? value[0] + digest(value) : null;
const reply = (status = 204) =>
  new NextResponse(null, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const utcDay = (date: Date) =>
  new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );

export async function POST(req: NextRequest) {
  const size = Number(req.headers.get("content-length"));
  const origin = req.headers.get("origin");
  if (
    req.headers.get("sec-fetch-site") !== "same-origin" ||
    (origin && origin !== req.nextUrl.origin) ||
    req.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json" ||
    !Number.isInteger(size) ||
    size < 2 ||
    size > 512
  )
    return reply(403);
  const body = await req.json().catch(() => null);
  const now = new Date();
  const value = req.cookies.get(cookie)?.value;
  const existing =
    value && /^\d{13}\.[a-f0-9-]{36}$/.test(value) ? value : null;
  const issued = Number(existing?.split(".")[0]);
  const valid =
    existing && issued <= +now && +now - issued < measurementSeconds * 1000;
  const options = {
    httpOnly: true,
    secure: req.nextUrl.protocol === "https:",
    sameSite: "lax" as const,
    path,
  };
  const forget = async (status = 204) => {
    const res = reply(status);
    res.cookies.set(cookie, "", { ...options, maxAge: 0 });
    if (existing)
      await prisma.discoverVisit.deleteMany({
        where: { visitor: digest(existing) },
      });
    return res;
  };
  if (
    body?.event === "forget" ||
    req.headers.get("dnt") === "1" ||
    req.headers.get("sec-gpc") === "1"
  )
    return forget(body?.event === "forget" ? 204 : 403);
  const granting = body?.event === "consent" && body?.adult === true;
  if (!granting && !insightEvents.includes(body?.event)) return reply(400);
  if (!granting && !valid) return reply(403);
  if (
    !(
      await enforcePublicRateLimit(req, {
        action: "discover_measure",
        limit: 120,
        windowSeconds: 300,
      })
    ).allowed
  )
    return reply(429);
  const { userId } = await auth();
  const account = userId
    ? await prisma.user.findUnique({
        where: { clerkUserId: userId },
        select: {
          id: true,
          createdAt: true,
          role: true,
          studentProfile: { select: { ageYears: true } },
        },
      })
    : null;
  if (
    account &&
    (account.role !== "STUDENT" ||
      (account.studentProfile?.ageYears ?? 18) < 18)
  )
    return forget(403);
  if (granting) {
    const res = reply();
    // Repeat consent must not reset attribution or extend a browser's lifetime.
    if (!valid)
      res.cookies.set(cookie, String(+now) + "." + randomUUID(), {
        ...options,
        maxAge: measurementSeconds,
      });
    return res;
  }
  if (!existing) return reply(403);
  const visitor = digest(existing);
  const first = await prisma.discoverVisit.findFirst({
    where: { visitor, event: "entry" },
    orderBy: { day: "asc" },
    select: { channel: true, referral: true, day: true },
  });
  let referral = first
    ? first.referral
    : referralKey(verifiedReferral(referralCandidate(body.ref), userId));
  if (userId && referral && referral === referralKey(issueReferral(userId))) {
    // A signed-out visitor may subsequently sign into the referring account.
    await prisma.discoverVisit.updateMany({
      where: { visitor },
      data: { channel: "direct", referral: null },
    });
    referral = null;
  }
  const channel = referral
    ? "referral"
    : acquisitionChannel(first?.channel ?? body.source);
  const common = {
    visitor,
    channel,
    referral,
    variant: parseInt(visitor[0], 16) % 2 ? "B" : "A",
  };
  const events = new Set<string>(["visit", body.event]);
  if (!first) events.add("entry");
  const data = [...events].map((event) => ({
    ...common,
    event,
    day: utcDay(now),
  }));
  // Only a registration in a browser's observation period can enter its funnel.
  // Anchor milestones to the actual action day. Return visits cannot repeat them.
  if (
    userId &&
    account &&
    first &&
    +account.createdAt >= issued &&
    account.createdAt >= first.day &&
    account.createdAt <= now
  ) {
    data.push({
      ...common,
      event: "registered",
      day: utcDay(account.createdAt),
    });
    const activity = await prisma.studentProfile.findUnique({
      where: { userId: account.id },
      select: {
        savedOpportunities: {
          where: {
            dismissedAt: null,
            createdAt: { gte: account.createdAt, lte: now },
          },
          orderBy: { createdAt: "asc" },
          take: 1,
          select: { createdAt: true },
        },
        applications: {
          where: { createdAt: { gte: account.createdAt, lte: now } },
          orderBy: { createdAt: "asc" },
          take: 1,
          select: { createdAt: true },
        },
      },
    });
    const activation = [
      ...(activity?.savedOpportunities ?? []),
      ...(activity?.applications ?? []),
    ].sort((a, b) => +a.createdAt - +b.createdAt)[0];
    if (activation)
      data.push({
        ...common,
        event: "activated",
        day: utcDay(activation.createdAt),
      });
  }
  await prisma.discoverVisit.createMany({ data, skipDuplicates: true });
  return reply();
}
