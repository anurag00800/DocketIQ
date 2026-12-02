import type { Metadata } from "next";
import { CauseList } from "./cause-list";

// Browser-only demo page (data in localStorage): skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Cause list" };

export default function ListPage() {
  return <CauseList />;
}
