import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";

const port = Number(process.env.PORT ?? 3001);
// Only reachable from this computer unless HOST says otherwise.
const hostname = process.env.HOST ?? "127.0.0.1";
// The wiki asks for a descriptive User-Agent. Set a contact here before launch.
const userAgent = process.env.PRICE_USER_AGENT ?? "osrs-profit-helper (development)";

const app = createApp(async (url) => {
  const response = await fetch(url, {
    headers: { "User-Agent": userAgent },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
});

serve({ fetch: app.fetch, port, hostname }, () => {
  console.log(`Server ready on http://${hostname}:${port}`);
});
