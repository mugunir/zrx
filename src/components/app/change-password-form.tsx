"use client";

import { useActionState } from "react";
import {
  changePasswordAction,
  type AccountActionState,
} from "@/app/actions/account";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState<AccountActionState, FormData>(
    changePasswordAction,
    { ok: false },
  );

  return (
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-2">
      <Field
        label="Current password"
        name="current"
        type="password"
        placeholder="••••••••"
        autoComplete="current-password"
      />
      <Field
        label="New password"
        name="next"
        type="password"
        placeholder="8+ characters"
        autoComplete="new-password"
      />
      {state.error && (
        <p className="text-xs text-down sm:col-span-2">{state.error}</p>
      )}
      {state.ok && state.message && (
        <p className="text-xs text-up sm:col-span-2">{state.message}</p>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Updating…" : "Update password"}
        </Button>
      </div>
    </form>
  );
}
