import { handle } from "@/lib/api";
import { getVisits } from "@/lib/server";

export async function GET(_req: Request, ctx: RouteContext<"/api/visits/[token]">) {
  const { token } = await ctx.params;
  return handle(() => getVisits(token));
}
