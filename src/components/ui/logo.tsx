import { cn } from "@/lib/utils";

export function LogoMark({
  className,
  size = 28,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[9px] bg-gradient-to-br from-mint via-[#4ad8d0] to-violet shadow-[0_0_24px_-6px_rgba(61,245,192,0.6)]",
        className,
      )}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg
        viewBox="0 0 24 24"
        width={size * 0.62}
        height={size * 0.62}
        fill="none"
      >
        <path
          d="M5 16V8M5 18.5v-1.5M5 8V6.5M12 13V6M12 16v-2M12 6V4.5M19 18V11M19 20v-1M19 11V9.5"
          stroke="#04060a"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function Logo({
  className,
  size = 28,
  withWordmark = true,
}: {
  className?: string;
  size?: number;
  withWordmark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      {withWordmark && (
        <span className="flex items-baseline gap-1.5 leading-none">
          <span className="text-[15px] font-semibold tracking-tight text-white">
            ZeroRisk
          </span>
          <span className="hidden text-[10px] font-medium uppercase tracking-[0.22em] text-mint/80 sm:inline">
            Exchange
          </span>
        </span>
      )}
    </span>
  );
}
