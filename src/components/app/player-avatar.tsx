import { Bot } from "lucide-react";
import { cn } from "@/lib/utils";

const GRADIENTS = [
  "from-mint/80 to-violet/80",
  "from-violet/80 to-sky-400/80",
  "from-amber/80 to-down/80",
  "from-up/80 to-mint/80",
  "from-sky-400/80 to-violet/80",
];

const SIZES = {
  sm: "size-7 text-[10px]",
  md: "size-9 text-xs",
  lg: "size-12 text-sm",
};

export function PlayerAvatar({
  name,
  kind,
  index = 0,
  size = "md",
}: {
  name: string;
  kind: "human" | "agent";
  index?: number;
  size?: keyof typeof SIZES;
}) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-ink",
        GRADIENTS[index % GRADIENTS.length],
        SIZES[size],
      )}
    >
      {name.slice(0, 1)}
      {kind === "agent" && (
        <span className="absolute -bottom-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full border border-ink bg-violet">
          <Bot className="size-2 text-white" />
        </span>
      )}
    </span>
  );
}
