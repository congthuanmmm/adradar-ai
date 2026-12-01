import "server-only";

const API = "https://api.apify.com/v2";

/** APIFY_TOKEN, APIFY_TOKEN_2..APIFY_TOKEN_20 and comma-separated APIFY_TOKENS, deduplicated, in that order. */
const tokens = () => {
  const env = process.env;
  const list = [env.APIFY_TOKEN, ...Array.from({ length: 19 }, (_, i) => env[`APIFY_TOKEN_${i + 2}`]), ...(env.APIFY_TOKENS ?? "").split(",")];
  return [...new Set(list.map((t) => t?.trim()).filter(Boolean) as string[])];
};

/** Runs an actor, switching to the backup token when the first account is out of credit or rate limited, and retrying briefly when both are at their concurrent-run limit. */
export async function runActor<T>(actor: string, input: unknown, maxUsd: number, timeoutSecs = 240): Promise<{ items: T[]; costUsd: number }> {
  const list = tokens();
  if (!list.length) throw new Error("APIFY_TOKEN missing");
  let last: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 4000 * attempt));
    let transient = false;
    for (const token of list) {
      try {
        return await runWith<T>(token, actor, input, maxUsd, timeoutSecs);
      } catch (e) {
        last = e;
        const msg = String((e as Error).message);
        if (!/start (401|402|403|429)/.test(msg)) throw e;
        // Only a concurrency limit clears by itself; credit or auth errors won't.
        if (/concurrent-runs-limit|start 429/.test(msg)) transient = true;
      }
    }
    if (!transient) break;
  }
  throw last;
}

async function runWith<T>(token: string, actor: string, input: unknown, maxUsd: number, timeoutSecs: number) {
  const start = await fetch(
    `${API}/acts/${actor}/runs?token=${token}&maxTotalChargeUsd=${maxUsd}&timeout=${timeoutSecs}&waitForFinish=60`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) },
  );
  if (!start.ok) throw new Error(`Apify ${actor} start ${start.status}: ${(await start.text()).slice(0, 200)}`);
  let run = (await start.json()).data;
  const deadline = Date.now() + timeoutSecs * 1000;
  while (["READY", "RUNNING"].includes(run.status) && Date.now() < deadline) {
    const r = await fetch(`${API}/actor-runs/${run.id}?token=${token}&waitForFinish=30`);
    run = (await r.json()).data;
  }
  if (run.status !== "SUCCEEDED") throw new Error(`Apify ${actor} ${run.status}`);
  const items = await fetch(`${API}/datasets/${run.defaultDatasetId}/items?clean=true&format=json&token=${token}`);
  return { items: (await items.json()) as T[], costUsd: Number(run.usageTotalUsd ?? 0) };
}
