import { body, handle } from "@/lib/api";
import { getProfile, updateProfile } from "@/lib/server";
import type { Profile } from "@/lib/types";

export async function GET(_req: Request, ctx: RouteContext<"/api/profile/[token]">) {
  const { token } = await ctx.params;
  return handle(() => getProfile(token));
}

export async function PUT(req: Request, ctx: RouteContext<"/api/profile/[token]">) {
  const { token } = await ctx.params;
  return handle(async () => updateProfile(token, await body<Partial<Profile>>(req)));
}
