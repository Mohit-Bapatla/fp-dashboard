export function SponsorshipAmountField({
  cents,
  name,
}: {
  cents?: number | null;
  name: "goalAmount" | "amount";
}) {
  return (
    <label className="block text-sm font-medium text-foreground">
      {name === "goalAmount" ? "Goal amount (USD)" : "Amount (USD)"}
      <input
        className="workspace-field mt-2"
        defaultValue={cents == null ? "" : (cents / 100).toFixed(2)}
        inputMode="decimal"
        min="0"
        name={name}
        step="0.01"
        type="number"
      />
    </label>
  );
}
