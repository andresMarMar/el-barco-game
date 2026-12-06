import React from "react";
import { Cookie, Scale } from "lucide-react";
import { useConsentimientoCookies } from "../utils/consentimientoCookies";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";

interface CookieConsentBannerProps {
  /** Oculta el banner cuando no debe interferir (p. ej. partida activa). */
  visible: boolean;
  onAbrirLegalCookies: () => void;
}

/**
 * Banner compacto y no intrusivo de consentimiento de cookies:
 * - Solo aparece cuando no existe decisión previa registrada (`pendiente`) y fuera de juego activo.
 * - Distingue almacenamiento técnico necesario frente a cookies publicitarias de terceros.
 * - Respeta `overflow-x-hidden` y nunca bloquea los controles principales de juego.
 */
export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({
  visible,
  onAbrirLegalCookies,
}) => {
  const { pendiente, aceptarPublicidad, rechazarPublicidad } = useConsentimientoCookies();

  if (!visible || !pendiente) return null;

  return (
    <aside
      role="region"
      aria-label="Preferencias de cookies y publicidad"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 overflow-x-hidden px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:px-4"
    >
      <div className="tavern-panel pointer-events-auto animate-subtle-rise mx-auto w-full max-w-2xl overflow-x-hidden rounded-2xl border border-[#FFB703]/45 bg-[#0A1120]/96 px-3.5 py-3 shadow-[0_18px_46px_rgba(0,0,0,0.8)] backdrop-blur-md sm:px-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#FFB703]/40 bg-[#FFB703]/12 text-[#FFB703]">
              <Cookie className="h-4 w-4" />
            </span>
            <div className="min-w-0 text-[11px] leading-snug text-slate-300 sm:text-xs">
              <p className="font-extrabold text-[#FFF1C2]">Privacidad y cookies</p>
              <p className="mt-0.5">
                Usamos almacenamiento técnico necesario para tu sesión y audio. Puedes aceptar o
                rechazar cookies publicitarias de terceros en los espacios del lobby y resumen.{" "}
                <button
                  type="button"
                  onClick={() => {
                    vibrarSeguro(HAPTIC.tap);
                    onAbrirLegalCookies();
                  }}
                  className="inline-flex items-center gap-1 font-bold text-[#FFD166] underline decoration-[#FFB703]/55 underline-offset-2 transition hover:text-white"
                >
                  <Scale className="h-3 w-3 shrink-0" />
                  Más info
                </button>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:flex-nowrap">
            <button
              type="button"
              onClick={() => {
                vibrarSeguro(HAPTIC.tap);
                rechazarPublicidad();
              }}
              className="min-h-[38px] flex-1 rounded-xl border border-[#283956] bg-[#111A2B] px-3 py-1.5 text-[11px] font-extrabold text-slate-200 transition hover:border-slate-400/50 hover:text-white active:scale-95 sm:flex-none"
            >
              Solo técnicas
            </button>
            <button
              type="button"
              onClick={() => {
                vibrarSeguro(HAPTIC.success);
                aceptarPublicidad();
              }}
              className="min-h-[38px] flex-1 rounded-xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-3.5 py-1.5 text-[11px] font-black uppercase tracking-wider text-[#070B13] shadow transition active:scale-95 sm:flex-none"
            >
              Aceptar ads
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
