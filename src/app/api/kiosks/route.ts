import { KIOSKS } from "@/lib/kiosks";

export function GET() {
  return Response.json(KIOSKS);
}
