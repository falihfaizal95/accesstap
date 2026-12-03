import { body, handle } from "@/lib/api";
import { resetProfile } from "@/lib/server";

/** Demo helper: restore the profile to the demo persona and clear its activity. */
export async function POST(req: Request) {
  return handle(async () => {
    const { token } = await body<{ token: string }>(req);
    return resetProfile(String(token));
  });
}
