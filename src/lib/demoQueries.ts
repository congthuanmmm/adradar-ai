/** Queries ViralOwl ran itself; the guest demo never reveals what customers searched. */
export const DEMO_QUERIES = ["led dog collar", "glow in the dark pajamas", "posture corrector", "magnetic phone mount", "light up christmas pajamas", "glow pajama"];
export const isDemoQuery = (q: string) => DEMO_QUERIES.includes(q.trim().toLowerCase());
