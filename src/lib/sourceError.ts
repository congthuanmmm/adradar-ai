/** Plain-language reason for a failed source, so a quota limit does not look like a broken feature. */
export function sourceError(msg: string) {
  if (msg.includes("quota")) return "YouTube daily quota reached, try again tomorrow";
  if (msg === "Source took too long") return "Source took too long, try again in a minute";
  if (/credits at floor|monthly usage|usage hard limit|fallback/i.test(msg)) return "Today's live data capacity for this source is used up. Saved searches still work; try again tomorrow";
  return "Source temporarily unavailable, try again in a few minutes";
}
