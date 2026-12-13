"use client";

import { useActionState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  resetPasswordAction,
  type ResetActionState,
} from "@/app/actions/password-reset";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ResetActionState, FormData>(
    resetPasswordAction,
    { ok: false },
  );

  return (
    <form action={action} className="mt-7 space-y-3">
      <input type="hidden" name="token" value={token} />
      <Field
        label="New password"
        name="password"
        type="password"
        placeholder="8+ characters"
        autoComplete="new-password"
      />
      {state.error && <p className="text-xs text-down">{state.error}</p>}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Updating…" : "Set new password"}
        {!pending && <ArrowUpRight className="size-4" />}
      </Button>
    </form>
  );
}
