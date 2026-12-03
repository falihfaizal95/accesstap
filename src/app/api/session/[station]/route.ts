import { handle, requireStation } from "@/lib/api";
import { cancelSession, getSessionView } from "@/lib/server";

/** Polled by the kiosk and the phone. Returns settings, plus personal fields only after approval. */
export async function GET(_req: Request, ctx: RouteContext<"/api/session/[station]">) {
  const { station } = await ctx.params;
  return handle(async () => ({ view: await getSessionView(requireStation(station)) }));
}

/** Cancel / walk away. The kiosk returns to its default settings for the next customer. */
export async function DELETE(_req: Request, ctx: RouteContext<"/api/session/[station]">) {
  const { station } = await ctx.params;
  return handle(() => cancelSession(requireStation(station)));
}
