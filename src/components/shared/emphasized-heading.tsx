type HeadingParts = {
  as: "h1" | "h2";
  id?: string;
  before: string;
  emphasis: string;
  after?: string;
};

// Safari's heading summary can drop a word boundary where a wrapped line
// meets inline emphasis. Keep the spoken and printed text in one place.
export function EmphasizedHeading({
  as: Heading,
  id,
  before,
  emphasis,
  after,
}: HeadingParts) {
  const label = [before, emphasis, after].filter(Boolean).join(" ");
  return (
    <Heading id={id} aria-label={label}>
      {before} <em>{emphasis}</em>
      {after ? " " + after : null}
    </Heading>
  );
}
