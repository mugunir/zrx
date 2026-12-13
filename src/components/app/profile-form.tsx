"use client";

import { useActionState } from "react";
import {
  updateProfileAction,
  type AccountActionState,
} from "@/app/actions/account";
import { Field } from "@/components/auth/field";
import { Button } from "@/components/ui/button";

export function ProfileForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState<AccountActionState, FormData>(
    updateProfileAction,
    { ok: false },
  );

  return (
    <form action={action} className="mt-3 flex flex-wrap items-end gap-2">
      <Field label="Display name" name="name" placeholder={name} className="w-full max-w-[220px]" />
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
      {state.error && <p className="w-full text-xs text-down">{state.error}</p>}
      {state.ok && state.message && (
        <p className="w-full text-xs text-up">{state.message}</p>
      )}
    </form>
  );
}
