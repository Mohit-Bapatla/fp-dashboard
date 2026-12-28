// Operator-only, read-only drift check. Never promote total_raised into revenue.
// The organization response may contain public member metadata. Never log it.
import { getRevenue } from "../src/lib/revenue-config";

async function compare() {
  const snapshot = getRevenue();
  const result = await fetch(
    "https://hcb.hackclub.com/api/v3/organizations/future-physicians",
    {
      signal: AbortSignal.timeout(6000),
      redirect: "error",
      headers: { Accept: "application/json" },
    },
  );
  if (
    !result.ok ||
    !result.headers.get("content-type")?.includes("application/json")
  )
    throw new Error();
  const data = await result.json();
  const aggregate = data?.balances?.total_raised;
  if (
    !snapshot ||
    data?.slug !== "future-physicians" ||
    data.name !== "Future Physicians" ||
    data.transparent !== true ||
    data.demo_mode !== false ||
    !Number.isSafeInteger(aggregate) ||
    aggregate < 0
  )
    throw new Error();

  console.log(
    aggregate === snapshot.totalCents
      ? "Public total raised matches the approved amount. This does not verify the accounting basis."
      : "Public total raised differs. Compare the lifetime revenue statement before making changes.",
  );
}

void compare().catch(() => {
  console.error(
    "Comparison unavailable. The approved record remains unchanged.",
  );
  process.exitCode = 1;
});
