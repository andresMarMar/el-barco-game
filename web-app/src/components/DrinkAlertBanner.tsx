import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Flame, Wine } from "lucide-react";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";

export interface DrinkAlertState {
  cantidad: number;
  acumulaciones: number;
  motivo: string;
  updateSeq: number;
}

interface DrinkAlertBannerProps {
  alerta: DrinkAlertState | null;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 6500;
const EXIT_ANIMATION_MS = 220;

function prefiereMovimientoReducido(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const DrinkAlertBanner: React.FC<DrinkAlertBannerProps> = ({ alerta, onDismiss }) => {
  const [saliendo, setSaliendo] = useState(false);

  const autoTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const saliendoRef = useRef(false);

  const limpiarTimers = useCallback(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
  }, []);

  const iniciarCierre = useCallback(
    (confirmadoPorUsuario: boolean) => {
      if (saliendoRef.current) return;
      limpiarTimers();

      if (confirmadoPorUsuario) {
        vibrarSeguro(HAPTIC.confirmDrink);
      }

      if (prefiereMovimientoReducido()) {
        onDismiss();
        return;
      }

      saliendoRef.current = true;
      setSaliendo(true);
      exitTimerRef.current = window.setTimeout(() => {
        saliendoRef.current = false;
        setSaliendo(false);
        onDismiss();
      }, EXIT_ANIMATION_MS);
    },
    [limpiarTimers, onDismiss],
  );

  const updateSeq = alerta?.updateSeq ?? null;

  // Reinicia el auto-descarte cada vez que llega una alerta o se acumulan nuevos tragos
  useEffect(() => {
    limpiarTimers();

    if (updateSeq === null) {
      saliendoRef.current = false;
      setSaliendo(false);
      return;
    }

    saliendoRef.current = false;
    setSaliendo(false);

    autoTimerRef.current = window.setTimeout(() => {
      iniciarCierre(false);
    }, AUTO_DISMISS_MS);

    return () => {
      limpiarTimers();
    };
  }, [updateSeq, iniciarCierre, limpiarTimers]);

  if (!alerta) return null;

  const etiquetaTrago = alerta.cantidad === 1 ? "trago" : "tragos";

  return (
    <div
      role="alert"
      aria-live="assertive"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 top-[max(4.75rem,calc(env(safe-area-inset-top)+4.25rem))] z-40 flex justify-center overflow-x-hidden px-3.5"
    >
      <div
        className={[
          "pointer-events-auto relative w-full max-w-md overflow-hidden rounded-3xl border-2 border-[#EF233C] bg-gradient-to-b from-[#3A0C18]/97 via-[#230912]/97 to-[#12070D]/98 p-4 shadow-[0_22px_54px_-10px_rgba(239,35,60,0.72)] ring-1 ring-[#FFD166]/65 backdrop-blur-md",
          saliendo ? "animate-drink-toast-out" : "animate-drink-toast-in",
        ].join(" ")}
      >
        {/* Barra de cuenta atrás de auto-descarte (6.5s, solo GPU transform scaleX) */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-[#070B13]/65"
        >
          <div
            key={`countdown-${alerta.updateSeq}`}
            className="animate-drink-countdown h-full w-full bg-gradient-to-r from-[#FFD166] via-[#FFB703] to-[#EF233C]"
          />
        </div>

        <div className="flex items-start gap-3 pt-1">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#FFD166]/65 bg-gradient-to-b from-[#EF233C] to-[#9F1239] text-[#FFF3C4] shadow-lg">
            <span
              aria-hidden="true"
              className="animate-badge-halo pointer-events-none absolute inset-0 rounded-2xl border border-[#FFD166]/80"
            />
            <Wine className="h-6 w-6" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#FFD166]">
                <Flame className="h-3 w-3 text-[#FFB703]" />
                ¡A tu salud!
              </span>
              {alerta.acumulaciones > 1 && (
                <span className="rounded-full border border-[#FFB703]/60 bg-[#FFB703]/20 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#FFD166]">
                  Acumulado ×{alerta.acumulaciones}
                </span>
              )}
            </div>

            <div className="mt-0.5 flex flex-wrap items-baseline gap-2">
              <h2 className="font-display text-lg font-black tracking-wide text-white sm:text-xl">
                ¡TE TOCA BEBER!
              </h2>
              <span
                key={`count-${alerta.updateSeq}`}
                className="animate-drink-count-pop inline-flex items-center rounded-full border border-[#FFD166]/75 bg-[#EF233C] px-2.5 py-0.5 font-mono text-sm font-black text-white shadow tabular-nums"
              >
                +{alerta.cantidad} {etiquetaTrago}
              </span>
            </div>

            <p className="mt-1 truncate text-xs font-semibold text-rose-100/85">
              {alerta.motivo}
            </p>
          </div>
        </div>

        {/* Botón de confirmación local (no envía mensajes ni altera estado del servidor) */}
        <button
          type="button"
          onClick={() => iniciarCierre(true)}
          className="mt-3.5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-4 py-2.5 text-xs font-black uppercase tracking-[0.14em] text-[#070B13] shadow-[0_8px_22px_-6px_rgba(255,183,3,0.65)] transition-transform active:scale-[0.98]"
        >
          <Check className="h-4 w-4 stroke-[3]" />
          ¡Bebido! · Trago hecho
        </button>
      </div>
    </div>
  );
};
