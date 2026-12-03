import type { Metadata } from "next";
import { DemoView } from "./DemoView";

export const metadata: Metadata = { title: "AccessTap · Prototype" };

export default function DemoPage() {
  return <DemoView />;
}
