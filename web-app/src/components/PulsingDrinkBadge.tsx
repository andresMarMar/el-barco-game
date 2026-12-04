import React from "react";
import { Flame } from "lucide-react";

interface PulsingDrinkBadgeProps {
  drinkCount: number;
  label?: string;
  compact?: boolean;
  className?: string;
}

export const PulsingDrinkBadge: React.FC<PulsingDrinkBadgeProps> = ({
  drinkCount,
  label,
  compact = false,
  className = "",
}) => {
  const active = drinkCount > 0;
  const text = label ?? (drinkCount === 1 ? "trago" : "tragos");

  return (
    <div
      className={[
        "relative inline-flex select-none items-center gap-1.5 rounded-full font-extrabold shadow-lg",
        compact ? "px-2 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
        active
          ? "animate-drink-pulse border border-[#FFD166]/80 bg-gradient-to-r from-[#C81E32] via-[#EF233C] to-[#D91B36] text-white"
          : "border border-[#283956] bg-[#111A2B]/90 text-slate-300",
        className,
      ].join(" ")}
      aria-label={`${drinkCount} ${text}`}
    >
      {active && (
        <span
          aria-hidden="true"
          className="animate-badge-halo pointer-events-none absolute inset-0 rounded-full border border-[#EF233C]"
        />
      )}
      <span
        className={[
          "inline-flex items-center justify-center rounded-full font-mono font-black tabular-nums",
          compact ? "h-4 min-w-[16px] px-1 text-[10px]" : "h-5 min-w-[20px] px-1.5 text-[11px]",
          active ? "bg-[#FFD166] text-[#070B13]" : "bg-[#22314B] text-slate-200",
        ].join(" ")}
      >
        {drinkCount}
      </span>
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        {active && !compact && <Flame className="h-3 w-3 text-[#FFD166]" />}
        {text}
      </span>
    </div>
  );
};
