import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-300 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-mint text-ink hover:bg-[#5fffcb] hover:shadow-[0_0_36px_-6px_rgba(61,245,192,0.65)] active:scale-[0.98]",
        secondary:
          "border border-line-strong bg-white/[0.03] text-white hover:border-white/25 hover:bg-white/[0.07] active:scale-[0.98]",
        ghost: "text-white/60 hover:bg-white/[0.05] hover:text-white",
        outline:
          "border border-mint/40 text-mint hover:bg-mint/10 hover:border-mint/70",
      },
      size: {
        sm: "h-8 px-3.5 text-xs",
        md: "h-10 px-5",
        lg: "h-12 px-7 text-[15px]",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
