import { Marquee } from "@/components/ui/marquee";
import { INDICES, INSTRUMENTS } from "@/lib/mock/market";

const fmt = (v: number, locale: string) =>
  new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(v);

export function TickerTape() {
  const items = [
    ...INDICES.map((i) => ({
      label: i.name,
      value: fmt(i.value, i.market === "NSE" || i.market === "BSE" ? "en-IN" : "en-US"),
      change: i.changePct,
    })),
    ...INSTRUMENTS.slice(0, 12).map((s) => ({
      label: s.symbol,
      value: fmt(s.price, s.market === "NSE" || s.market === "BSE" ? "en-IN" : "en-US"),
      change: s.changePct,
    })),
  ];

  return (
    <div className="border-y border-line bg-white/[0.015] py-3">
      <Marquee className="mask-fade-x">
        {items.map((it) => (
          <span
            key={it.label}
            className="flex items-center gap-2.5 whitespace-nowrap px-6 font-mono text-xs"
          >
            <span className="text-white/35">{it.label}</span>
            <span className="text-white/80">{it.value}</span>
            <span className={it.change >= 0 ? "text-up" : "text-down"}>
              {it.change >= 0 ? "▲" : "▼"} {Math.abs(it.change).toFixed(2)}%
            </span>
            <span className="ml-4 text-white/[0.08]">/</span>
          </span>
        ))}
      </Marquee>
    </div>
  );
}
