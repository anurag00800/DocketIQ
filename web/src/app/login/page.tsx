import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

// Reads ?as=judge|desk|registrar in the browser, so skip instant-navigation validation.
export const instant = false;

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-full bg-navy" />}>
      <LoginForm />
    </Suspense>
  );
}
