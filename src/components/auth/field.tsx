import { cn } from "@/lib/utils";

export function Field({
  label,
  name,
  type = "text",
  placeholder,
  autoComplete,
  className,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-white/35">
        {label}
      </span>
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        className="h-10 w-full rounded-lg border border-line bg-white/[0.02] px-3 text-sm text-white outline-none transition-colors placeholder:text-white/25 focus:border-mint/40 focus:bg-white/[0.03]"
      />
    </label>
  );
}
