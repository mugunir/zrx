import { Suspense } from "react";
import Link from "next/link";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata = { title: "Reset password" };

async function ResetBody({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return token ? (
    <ResetPasswordForm token={token} />
  ) : (
    <p className="mt-6 rounded-lg border border-down/25 bg-down/[0.06] px-3 py-2 text-xs text-down">
      This link is missing its token. Ask an admin for a fresh reset link.
    </p>
  );
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-6 backdrop-blur-sm sm:p-7">
      <h1 className="text-xl font-semibold tracking-tight text-white">
        Set a new password
      </h1>
      <p className="mt-1 text-[13px] text-white/40">
        Reset links are one-time and expire after 24 hours.
      </p>

      <Suspense
        fallback={
          <p className="mt-6 text-xs text-white/25">Checking link…</p>
        }
      >
        <ResetBody searchParams={searchParams} />
      </Suspense>

      <p className="mt-6 border-t border-line pt-4 text-center text-xs text-white/35">
        Remembered it?{" "}
        <Link
          href="/login"
          className="text-mint transition-colors hover:text-white"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
