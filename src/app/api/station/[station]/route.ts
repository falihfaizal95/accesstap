import { body, handle, requireStation } from "@/lib/api";
import { setStationKiosk } from "@/lib/server";

/** A kiosk screen announces which store it is showing at this station. */
export async function POST(req: Request, ctx: RouteContext<"/api/station/[station]">) {
  const { station } = await ctx.params;
  return handle(async () => {
    const { kioskId } = await body<{ kioskId: string }>(req);
    await setStationKiosk(requireStation(station), kioskId);
  });
}
