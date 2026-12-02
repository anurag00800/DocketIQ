import type { Metadata } from "next";
import { Insights } from "./insights";

// Browser-only demo page (data in localStorage): skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Insights" };

export default function InsightsPage() {
  return <Insights />;
}
