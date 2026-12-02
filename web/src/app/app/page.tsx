import { redirect } from "next/navigation";

// "/app" on its own goes straight to the cause list.
// Browser-only demo page (data in localStorage): skip instant-navigation validation.
export const instant = false;

export default function AppHome() {
  redirect("/app/list");
}
