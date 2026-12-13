"use client";

import NumberFlow from "@number-flow/react";
import { cn } from "@/lib/utils";

type NumberFlowFormat = React.ComponentProps<typeof NumberFlow>["format"];

type AnimatedNumberProps = {
  value: number;
  format?: NumberFlowFormat;
  locales?: Intl.LocalesArgument;
  prefix?: string;
  suffix?: string;
  className?: string;
};

/** Smoothly tweens between values using NumberFlow. */
export function AnimatedNumber({
  value,
  format,
  locales,
  prefix,
  suffix,
  className,
}: AnimatedNumberProps) {
  return (
    <NumberFlow
      value={value}
      locales={locales}
      format={format}
      prefix={prefix}
      suffix={suffix}
      className={cn("tabular-nums", className)}
      willChange
    />
  );
}
