import React from "react";
import { Gamepad2, Smartphone, Tv } from "lucide-react";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";
import { VIEW_MODES_ORDEN, VIEW_MODE_META, type ViewMode } from "../utils/viewMode";

interface ViewModeSelectorProps {
  viewMode: ViewMode;
  onChange: (mode: ViewMode) => void;
  variant?: "cards" | "compact";
  title?: string;
  className?: string;
}

function ModeIcon({ mode, className }: { mode: ViewMode; className?: string }) {
  if (mode === "controller") return <Gamepad2 className={className} />;
  if (mode === "tv") return <Tv className={className} />;
  return <Smartphone className={className} />;
}

export const ViewModeSelector: React.FC<ViewModeSelectorProps> = ({
  viewMode,
  onChange,
  variant = "cards",
  title = "¿Cómo vas a jugar?",
  className = "",
}) => {
  const seleccionar = (mode: ViewMode) => {
    if (mode === viewMode) return;
    vibrarSeguro(HAPTIC.tap);
    onChange(mode);
  };

  if (variant === "compact") {
    return (
      <div
        role="group"
        aria-label="Modo de pantalla"
        className={[
          "inline-flex items-center rounded-xl border border-[#283956] bg-[#0B1220]/95 p-0.5",
          className,
        ].join(" ")}
      >
        {VIEW_MODES_ORDEN.map((mode) => {
          const meta = VIEW_MODE_META[mode];
          const activo = viewMode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => seleccionar(mode)}
              aria-pressed={activo}
              title={`${meta.titulo}: ${meta.subtitulo}`}
              className={[
                "inline-flex min-h-[30px] items-center justify-center gap-1 rounded-[9px] px-2 py-1 text-[10px] font-extrabold transition-colors sm:px-2.5 sm:text-[11px]",
                activo
                  ? "bg-gradient-to-b from-[#FFD166] to-[#F59E0B] text-[#070B13] shadow"
                  : "text-slate-300 hover:text-white",
              ].join(" ")}
            >
              <ModeIcon mode={mode} className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{meta.tituloCorto}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={`space-y-2.5 ${className}`} role="radiogroup" aria-label={title}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-200/85">
          {title}
        </span>
        <span className="rounded-full border border-[#283956] bg-[#070B13]/85 px-2 py-0.5 text-[10px] font-bold text-[#FFD166]">
          {VIEW_MODE_META[viewMode].tituloCorto}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {VIEW_MODES_ORDEN.map((mode) => {
          const meta = VIEW_MODE_META[mode];
          const activo = viewMode === mode;
          return (
            <button
              key={mode}
              type="button"
              role="radio"
              aria-checked={activo}
              onClick={() => seleccionar(mode)}
              className={[
                "flex min-h-[64px] items-start gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-all active:scale-[0.98] sm:flex-col sm:gap-1.5",
                activo
                  ? "border-[#FFB703] bg-gradient-to-b from-[#FFB703]/20 to-[#FFB703]/8 text-white shadow-[0_0_18px_rgba(255,183,3,0.18)]"
                  : "border-[#253552] bg-[#070B13]/85 text-slate-300 hover:border-[#3A527A] hover:text-white",
              ].join(" ")}
            >
              <span
                className={[
                  "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border",
                  activo
                    ? "border-[#FFD166] bg-[#FFB703] text-[#070B13]"
                    : "border-[#283956] bg-[#111A2B] text-[#FFD166]",
                ].join(" ")}
              >
                <ModeIcon mode={mode} className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p
                  className={`text-xs font-black leading-tight ${
                    activo ? "text-[#FFD166]" : "text-white"
                  }`}
                >
                  {meta.titulo}
                </p>
                <p className="mt-0.5 text-[10px] leading-snug text-slate-400">{meta.subtitulo}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
