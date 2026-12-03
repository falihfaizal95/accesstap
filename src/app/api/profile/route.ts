import { handle } from "@/lib/api";
import { createProfile } from "@/lib/server";

/** Create a new AccessTap profile (pre-filled with the demo persona) and return its card token. */
export async function POST() {
  return handle(() => createProfile());
}
