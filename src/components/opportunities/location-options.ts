// Tile positions are a schematic of the states, not listing coordinates.
// Only recognized terminal state labels are mapped. Every other option
// stays available under Other locations and All locations.
export const states = [
  ["AL", "Alabama", 7, 7],
  ["AK", "Alaska", 1, 1],
  ["AZ", "Arizona", 2, 6],
  ["AR", "Arkansas", 5, 6],
  ["CA", "California", 1, 5],
  ["CO", "Colorado", 3, 5],
  ["CT", "Connecticut", 11, 4],
  ["DE", "Delaware", 11, 5],
  ["DC", "District of Columbia", 10, 5],
  ["FL", "Florida", 9, 8],
  ["GA", "Georgia", 8, 7],
  ["HI", "Hawaii", 1, 8],
  ["ID", "Idaho", 2, 3],
  ["IL", "Illinois", 6, 4],
  ["IN", "Indiana", 7, 4],
  ["IA", "Iowa", 5, 4],
  ["KS", "Kansas", 4, 6],
  ["KY", "Kentucky", 6, 5],
  ["LA", "Louisiana", 5, 7],
  ["ME", "Maine", 12, 1],
  ["MD", "Maryland", 9, 5],
  ["MA", "Massachusetts", 11, 3],
  ["MI", "Michigan", 8, 3],
  ["MN", "Minnesota", 5, 3],
  ["MS", "Mississippi", 6, 7],
  ["MO", "Missouri", 5, 5],
  ["MT", "Montana", 3, 3],
  ["NE", "Nebraska", 4, 5],
  ["NV", "Nevada", 2, 4],
  ["NH", "New Hampshire", 12, 2],
  ["NJ", "New Jersey", 10, 4],
  ["NM", "New Mexico", 3, 6],
  ["NY", "New York", 10, 3],
  ["NC", "North Carolina", 7, 6],
  ["ND", "North Dakota", 4, 3],
  ["OH", "Ohio", 8, 4],
  ["OK", "Oklahoma", 4, 7],
  ["OR", "Oregon", 1, 4],
  ["PA", "Pennsylvania", 9, 4],
  ["RI", "Rhode Island", 12, 4],
  ["SC", "South Carolina", 8, 6],
  ["SD", "South Dakota", 4, 4],
  ["TN", "Tennessee", 6, 6],
  ["TX", "Texas", 4, 8],
  ["UT", "Utah", 2, 5],
  ["VT", "Vermont", 11, 2],
  ["VA", "Virginia", 8, 5],
  ["WA", "Washington", 1, 3],
  ["WV", "West Virginia", 7, 5],
  ["WI", "Wisconsin", 6, 3],
  ["WY", "Wyoming", 3, 4],
] as const;

const stateCodes = new Map<string, string>(
  states.flatMap(([code, name]) => [
    [code, code],
    [name, code],
  ]),
);

export function locationGroup(location: string) {
  const parts = location.trim().split(/,\s*/);
  const us = /^(?:USA|US|United States|United States of America)$/i.test(
    parts.at(-1) ?? "",
  );
  if (us) parts.pop();
  const suffix = parts.at(-1);
  return suffix && (us || parts.length > 1) && !location.includes("/")
    ? (stateCodes.get(suffix) ?? "other")
    : "other";
}

export function groupLocations(locations: string[]) {
  const grouped = new Map<string, string[]>();
  for (const location of locations) {
    const group = locationGroup(location);
    const items = grouped.get(group) ?? [];
    items.push(location);
    grouped.set(group, items);
  }
  return grouped;
}
