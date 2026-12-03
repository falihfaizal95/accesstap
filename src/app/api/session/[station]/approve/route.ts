import { body, handle, requireStation } from "@/lib/api";
import { approve } from "@/lib/server";
import type { FieldKey } from "@/lib/types";

/** The user answers the kiosk's share request on their phone. */
export async function POST(req: Request, ctx: RouteContext<"/api/session/[station]/approve">) {
  const { station } = await ctx.params;
  return handle(async () => {
    const b = await body<{ token: string; decision: "once" | "always" | "deny"; fields: FieldKey[] }>(req);
    const decision = ["once", "always", "deny"].includes(b.decision) ? b.decision : "deny";
    return approve(requireStation(station), String(b.token), decision, Array.isArray(b.fields) ? b.fields : []);
  });
}
