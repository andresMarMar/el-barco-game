import React, { useCallback, useEffect, useRef, useState } from "react";
import { Anchor, Crown, Flame, Sparkles, Volume2, Wine, X } from "lucide-react";
import type { CategoriaFraseFiesta } from "../data/partyQuotes";

export interface PartyMilestoneState {
  id: number;
  categoria: CategoriaFraseFiesta;
  jugador: string;
  frase: string;
  cantidad?: number;
}

interface PartyMilestoneToastProps {
  hito: PartyMilestoneState | null;
  esTv?: boolean;
  desplazarAbajo?: boolean;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 5800;
const EXIT_ANIMATION_MS = 220;

function prefiereMovimientoReducido(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function metaVisualCategoria(categoria: CategoriaFraseFiesta, cantidad?: number) {
  switch (categoria) {
    case "entrada_barco":
      return {
        etiqueta: "¡AL BARCO · LAS 4 PRUEBAS!",
        borde: "border-[#FFB703] ring-1 ring-[#EF233C]/70",
        fondo: "from-[#2D1409]/96 via-[#1B1018]/96 to-[#0E0B14]/97",
        iconoBg: "from-[#FFB703] to-[#D97706] text-[#070B13]",
        badgeColor: "text-[#FFD166]",
        Icono: Anchor,
      };
    case "hito_10":
      return {
        etiqueta: "¡HITO LEGENDARIO · 10+ TRAGOS!",
        borde: "border-[#EF233C] ring-1 ring-[#FFD166]/80",
        fondo: "from-[#3F0B19]/96 via-[#230912]/96 to-[#11070C]/97",
        iconoBg: "from-[#EF233C] to-[#9F1239] text-[#FFF3C4]",
        badgeColor: "text-[#FDA4AF]",
        Icono: Crown,
      };
    case "hito_5":
      return {
        etiqueta: "¡HITO DE 5 TRAGOS!",
        borde: "border-[#F59E0B] ring-1 ring-[#FFD166]/60",
        fondo: "from-[#2E1A08]/96 via-[#1B1312]/96 to-[#0F0C14]/97",
        iconoBg: "from-[#F59E0B] to-[#B45309] text-[#070B13]",
        badgeColor: "text-[#FFD166]",
        Icono: Flame,
      };
    case "trago_multiple":
      return {
        etiqueta: `¡COMBO ×${cantidad ?? 2} TRAGOS!`,
        borde: "border-[#EF233C]/85 ring-1 ring-[#FFB703]/55",
        fondo: "from-[#320D18]/96 via-[#1B0C16]/96 to-[#0E0A14]/97",
        iconoBg: "from-[#F43F5E] to-[#BE123C] text-white",
        badgeColor: "text-[#FFD166]",
        Icono: Wine,
      };
    case "trago_individual":
      return {
        etiqueta: "BRINDIS EN CUBIERTA",
        borde: "border-[#FFB703]/70 ring-1 ring-[#FFD166]/35",
        fondo: "from-[#1B2234]/96 via-[#11192A]/96 to-[#0A101D]/97",
        iconoBg: "from-[#FFD166] to-[#E59A00] text-[#070B13]",
        badgeColor: "text-[#FFD166]",
        Icono: Sparkles,
      };
  }
}

export const PartyMilestoneToast: React.FC<PartyMilestoneToastProps> = ({
  hito,
  esTv = false,
  desplazarAbajo = false,
  onDismiss,
}) => {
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

  const iniciarCierre = useCallback(() => {
    if (saliendoRef.current) return;
    limpiarTimers();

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
  }, [limpiarTimers, onDismiss]);

  const hitoId = hito?.id ?? null;

  useEffect(() => {
    limpiarTimers();
    if (hitoId === null) {
      saliendoRef.current = false;
      setSaliendo(false);
      return;
    }

    saliendoRef.current = false;
    setSaliendo(false);

    autoTimerRef.current = window.setTimeout(() => {
      iniciarCierre();
    }, AUTO_DISMISS_MS);

    return () => {
      limpiarTimers();
    };
  }, [hitoId, iniciarCierre, limpiarTimers]);

  if (!hito) return null;

  const visual = metaVisualCategoria(hito.categoria, hito.cantidad);
  const Icono = visual.Icono;

  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        "pointer-events-none fixed inset-x-0 z-30 flex justify-center overflow-x-hidden px-3.5",
        esTv
          ? "top-[max(4.75rem,calc(env(safe-area-inset-top)+4.25rem))]"
          : desplazarAbajo
            ? "bottom-[max(9.75rem,calc(env(safe-area-inset-bottom)+9rem))]"
            : "top-[max(5rem,calc(env(safe-area-inset-top)+4.5rem))]",
      ].join(" ")}
    >
      <div
        className={[
          "pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-3xl border-2 bg-gradient-to-b shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)] backdrop-blur-md",
          esTv ? "max-w-2xl p-5" : "max-w-md px-4 py-3",
          visual.borde,
          visual.fondo,
          saliendo ? "animate-drink-toast-out" : "animate-drink-toast-in",
        ].join(" ")}
      >
        <span
          className={[
            "flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b shadow-lg",
            esTv ? "h-14 w-14" : "h-10 w-10",
            visual.iconoBg,
          ].join(" ")}
        >
          <Icono className={esTv ? "h-7 w-7" : "h-5 w-5"} />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={[
                "inline-flex items-center gap-1 font-black uppercase tracking-[0.16em]",
                esTv ? "text-xs" : "text-[10px]",
                visual.badgeColor,
              ].join(" ")}
            >
              <Volume2 className="h-3 w-3" />
              {visual.etiqueta}
            </span>
          </div>

          <p
            className={[
              "mt-1 font-display font-black leading-snug text-white",
              esTv ? "text-xl sm:text-2xl" : "text-sm sm:text-base",
            ].join(" ")}
          >
            “{hito.frase}”
          </p>
        </div>

        <button
          type="button"
          onClick={iniciarCierre}
          aria-label="Cerrar anuncio festivo"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black/25 text-slate-300 hover:text-white active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
