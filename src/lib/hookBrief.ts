export const HOOK_BRIEF_PATH = "/app/hook-brief";
export const HOOK_BRIEF_KEY = "viralowl:hook-brief";

export type HookBriefSource = {
  video: string;
  observation: string;
  opening: string;
  visual: string;
};

export function readHookBriefSource(): HookBriefSource | null {
  try {
    const raw = sessionStorage.getItem(HOOK_BRIEF_KEY);
    if (!raw) return null;
    const source = JSON.parse(raw) as Partial<HookBriefSource>;
    if (typeof source?.video !== "string" || !source.video || typeof source.observation !== "string" ||
      typeof source.opening !== "string" || typeof source.visual !== "string") return null;
    return { video: source.video, observation: source.observation, opening: source.opening, visual: source.visual };
  } catch {
    return null;
  }
}
