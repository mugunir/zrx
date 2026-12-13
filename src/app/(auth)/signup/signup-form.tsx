"use client";

import { useActionState } from "react";
import { ArrowUpRight } from "lucide-react";
import { signupAction, type AuthState } from "@/app/actions/auth";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";

export function SignupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    signupAction,
    {},
  );

  return (
    <form action={action} className="mt-7 space-y-3">
      <Field label="Name" name="name" placeholder="Mugun" autoComplete="name" />
      <Field
        label="Email"
        name="email"
        type="email"
        placeholder="you@example.com"
        autoComplete="email"
      />
      <Field
        label="Password"
        name="password"
        type="password"
        placeholder="8+ characters"
        autoComplete="new-password"
      />
      <Field
        label="Invite code"
        name="invite"
        placeholder="ZRX-XXXX-XXXX"
        autoComplete="off"
      />
      {state.error && <p className="text-xs text-down">{state.error}</p>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Creating player…" : "Claim your seat"}
        {!pending && <ArrowUpRight className="size-4" />}
      </Button>
    </form>
  );
}
