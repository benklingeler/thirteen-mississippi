import { exports } from "cloudflare:workers";
import { version } from "../package.json" with { type: "json" };
import { CODE_LENGTH, CODE_LETTERS } from "../shared/protocol.ts";
import { createTable } from "./matchmaker.ts";

export { Matchmaker } from "./matchmaker.ts";
export { Table } from "./table.ts";

const TABLE_PATH = new RegExp(`^/api/tables/([${CODE_LETTERS}]{${CODE_LENGTH}})$`);

function problem(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

/** Browsers always send an Origin with these requests; other sites may not use the API. */
function isOwnPage(request: Request, url: URL): boolean {
  const origin = request.headers.get("Origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === url.host;
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") return Response.json({ version });
    if (!isOwnPage(request, url)) return problem(403, "origin");
    const address = request.headers.get("CF-Connecting-IP") ?? "local";

    if (url.pathname === "/api/tables" || url.pathname === "/api/quick") {
      if (request.method !== "POST") return problem(405, "method");
      if (!(await env.CREATE_LIMIT.limit({ key: address })).success) {
        return problem(429, "slow-down");
      }
      const code =
        url.pathname === "/api/quick"
          ? await exports.Matchmaker.getByName("matchmaker").findTable()
          : await createTable(false);
      return Response.json({ code }, { status: 201 });
    }

    const code = TABLE_PATH.exec(url.pathname)?.[1];
    if (!code) return problem(404, "not-found");
    if (request.headers.get("Upgrade") !== "websocket") return problem(426, "websocket");
    if (!(await env.CONNECT_LIMIT.limit({ key: address })).success) {
      return problem(429, "slow-down");
    }
    return exports.Table.getByName(code).fetch(request);
  },
} satisfies ExportedHandler<Env>;
