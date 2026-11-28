import "server-only";

const API = "https://api.apify.com/v2";

export async function runActor<T>(actor: string, input: unknown, maxUsd: number, timeoutSecs = 240) {
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error("APIFY_TOKEN missing");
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
