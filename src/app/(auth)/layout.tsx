import Link from "next/link";
import { Logo } from "@/components/ui/logo";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-16">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-grid mask-radial opacity-60" />
        <div className="absolute left-1/2 top-0 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint/[0.08] blur-[120px]" />
        <div className="absolute bottom-0 right-0 size-[420px] translate-x-1/3 translate-y-1/3 rounded-full bg-violet/[0.09] blur-[120px]" />
      </div>

      <div className="relative mb-8">
        <Link href="/" aria-label="ZeroRisk Exchange home">
          <Logo />
        </Link>
      </div>

      <div className="relative w-full max-w-sm">{children}</div>

      <p className="relative mt-8 text-[11px] text-white/25">
        Paper trading only · no real money, ever
      </p>
    </div>
  );
}
