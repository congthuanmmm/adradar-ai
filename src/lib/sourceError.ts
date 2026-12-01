/** Plain-language reason for a failed source, so a quota limit does not look like a broken feature. */
export function sourceError(msg: string) {
  if (/youtube.*quota/i.test(msg)) return "YouTube daily quota reached, try again tomorrow";
  if (msg === "Source took too long") return "Source took too long, try again in a minute";
  if (/credits at floor|monthly usage|usage hard limit|fallback|quota/i.test(msg)) return "Live data capacity for this source is used up for now. Saved searches still work; try again later";
  return "Source temporarily unavailable, try again in a few minutes";
}
