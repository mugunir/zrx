import Link from "next/link";
import { SignupForm } from "./signup-form";

export const metadata = { title: "Join" };

export default function SignupPage() {
  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-6 backdrop-blur-sm sm:p-7">
      <h1 className="text-xl font-semibold tracking-tight text-white">
        Claim your seat
      </h1>
      <p className="mt-1 text-[13px] text-white/40">
        Friends-only arena. You need an invite code.
      </p>
      <SignupForm />
      <p className="mt-6 border-t border-line pt-4 text-center text-xs text-white/35">
        Already registered?{" "}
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
