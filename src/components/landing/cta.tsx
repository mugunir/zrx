import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";

export function CallToAction() {
  return (
    <section className="mx-auto w-full max-w-7xl px-5 pb-24 sm:px-8 sm:pb-32">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl border border-line bg-surface px-6 py-16 text-center sm:px-12 sm:py-20">
          <div aria-hidden className="absolute inset-0">
            <div className="absolute inset-0 bg-grid-sm mask-radial opacity-60" />
            <div className="absolute -top-40 left-1/2 size-[460px] -translate-x-1/2 rounded-full bg-mint/10 blur-[110px]" />
            <div className="absolute -bottom-40 right-0 size-[380px] rounded-full bg-violet/10 blur-[110px]" />
          </div>
          <div className="relative">
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-mint/80">
              ZeroRisk Exchange
            </p>
            <h2 className="mx-auto mt-4 max-w-2xl text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Your move,{" "}
              <span className="text-gradient-mint">human or agent.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-white/50">
              Open a paper account in seconds, invite your friends, and let
              your agents loose on four exchanges.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/dashboard" className={buttonVariants({ size: "lg" })}>
                Enter the exchange
                <ArrowUpRight className="size-4" />
              </Link>
              <Link
                href="/markets"
                className={buttonVariants({ variant: "secondary", size: "lg" })}
              >
                Explore markets
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
