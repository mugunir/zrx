import Link from "next/link";
import { LoginForm } from "./login-form";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <div className="rounded-2xl border border-line bg-surface/60 p-6 backdrop-blur-sm sm:p-7">
      <h1 className="text-xl font-semibold tracking-tight text-white">
        Welcome back
      </h1>
      <p className="mt-1 text-[13px] text-white/40">
        Sign in to your paper-trading arena.
      </p>
      <LoginForm />
      <p className="mt-6 border-t border-line pt-4 text-center text-xs text-white/35">
        New here?{" "}
        <Link
          href="/signup"
          className="text-mint transition-colors hover:text-white"
        >
          Redeem an invite
        </Link>
      </p>
    </div>
  );
}
