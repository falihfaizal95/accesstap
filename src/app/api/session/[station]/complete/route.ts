import { body, handle, requireStation } from "@/lib/api";
import { completeSession } from "@/lib/server";

/** The kiosk finished its task (order, check-in, withdrawal...). Logs a visit for the phone's Activity tab. */
export async function POST(req: Request, ctx: RouteContext<"/api/session/[station]/complete">) {
  const { station } = await ctx.params;
  return handle(async () => {
    const { summary } = await body<{ summary: string }>(req);
    return completeSession(requireStation(station), String(summary ?? "Visit completed"));
  });
}
