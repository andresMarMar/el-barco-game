import React from "react";

interface PulsingDrinkBadgeProps {
  drinkCount: number;
  label?: string;
  className?: string;
}

export const PulsingDrinkBadge: React.FC<PulsingDrinkBadgeProps> = ({
  drinkCount,
  label,
  className = "",
}) => {
  const active = drinkCount > 0;
  const text = label ?? (drinkCount === 1 ? "trago" : "tragos");

  return (
    <div
      className={[
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-extrabold shadow-md select-none",
        active
          ? "bg-[#EF233C] text-white border border-[#FFD166] animate-drink-pulse"
          : "bg-[#151D2A] text-slate-300 border border-[#2C3B57]",
        className,
      ].join(" ")}
      aria-label={`${drinkCount} ${text}`}
    >
      <span
        className={[
          "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-black",
          active ? "bg-[#FFD166] text-[#0D131F]" : "bg-[#2C3B57] text-slate-200",
        ].join(" ")}
      >
        {drinkCount}
      </span>
      <span>{text}</span>
    </div>
  );
};
