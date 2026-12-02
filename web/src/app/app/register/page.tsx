import type { Metadata } from "next";
import { RegisterForm } from "./register-form";

// Browser-only demo page (data in localStorage): skip instant-navigation validation.
export const instant = false;

export const metadata: Metadata = { title: "Register a case" };

export default function RegisterPage() {
  return (
    <>
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold tracking-tight">Register a legal-aid case</h1>
        <p className="text-muted-foreground">
          Type what the litigant says. DocketIQ detects the case type, scores urgency and shows the real slot it will get.
        </p>
      </div>
      <RegisterForm />
    </>
  );
}
