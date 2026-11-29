// Daily cleanup of expired demo sandboxes. Runs on published deploys only.
// Once a day on purpose: every run wakes the database (Free plan: 48 awake hours/month).
import type { Config } from "@netlify/functions";

const cleanup = async () => {
  const site = process.env.URL;
  const secret = process.env.CRON_SECRET;
  if (!site || !secret) return new Response("Not configured", { status: 500 });
  const res = await fetch(`${site}/api/cron/cleanup`, { method: "POST", headers: { authorization: `Bearer ${secret}` } });
  return new Response(await res.text(), { status: res.status });
};

export default cleanup;

export const config: Config = { schedule: "0 18 * * *" };
