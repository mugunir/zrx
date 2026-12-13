"use client";

import { useActionState } from "react";
import { ArrowUpRight } from "lucide-react";
import { loginAction, type AuthState } from "@/app/actions/auth";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(
    loginAction,
    {},
  );

  return (
    <form action={action} className="mt-7 space-y-3">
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
        placeholder="••••••••"
        autoComplete="current-password"
      />
      {state.error && <p className="text-xs text-down">{state.error}</p>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
        {!pending && <ArrowUpRight className="size-4" />}
      </Button>
    </form>
  );
}
