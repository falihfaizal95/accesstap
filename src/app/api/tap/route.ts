import { body, handle, requireStation } from "@/lib/api";
import { tap } from "@/lib/server";

/** Phone or physical card tapped on the kiosk reader. Only the card token is sent. */
export async function POST(req: Request) {
  return handle(async () => {
    const b = await body<{ station: string; token: string; via?: "phone" | "card" }>(req);
    return tap(requireStation(b.station), String(b.token), b.via === "card" ? "card" : "phone");
  });
}
