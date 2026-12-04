import React, { useEffect, useState } from "react";
import { EyeOff, Flame, Gamepad2, Sparkles, Swords } from "lucide-react";
import type {
  CartaDto,
  CartaPiramideDto,
  FaseSala,
  PermisosClienteDto,
} from "../types/protocol";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";
import type { ViewMode } from "../utils/viewMode";
import { SpanishCard } from "./SpanishCard";

interface ManoPrivadaDockProps {
  fase: FaseSala;
  manoPrivada: CartaDto[];
  cartaPiramideActual: CartaPiramideDto | null;
  permisos: PermisosClienteDto;
  viewMode?: ViewMode;
  onDescartar: (idsCartas: string[]) => void;
}

export const ManoPrivadaDock: React.FC<ManoPrivadaDockProps> = ({
  fase,
  manoPrivada,
  cartaPiramideActual,
  permisos,
  viewMode = "standard",
  onDescartar,
}) => {
  const [seleccionadas, setSeleccionadas] = useState<string[]>([]);

  useEffect(() => {
    setSeleccionadas([]);
  }, [cartaPiramideActual?.fila, cartaPiramideActual?.posicion, manoPrivada.length]);

  const toggleCarta = (id: string) => {
    vibrarSeguro(HAPTIC.select);
    setSeleccionadas((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const esController = viewMode === "controller";

  const puedeDescartarFase =
    fase === "PIRAMIDE" &&
    permisos.puedoAccionar &&
    Boolean(cartaPiramideActual?.revelada && cartaPiramideActual.carta);

  const coincidencias = puedeDescartarFase
    ? manoPrivada.filter((c) => c.numero === cartaPiramideActual?.carta?.numero).length
    : 0;

  const tragosCalculados =
    seleccionadas.length * (cartaPiramideActual?.tragosAsignados ?? 0);

  const esCompacta = fase === "SIN_INICIAR" || fase === "FINALIZADO";
  const protagonismoMando = esController && fase === "PIRAMIDE";

  return (
    <footer
      className={[
        "sticky bottom-0 z-30 border-t bg-[#080D18]/96 px-3.5 pb-[max(0.95rem,env(safe-area-inset-bottom))] backdrop-blur-md",
        protagonismoMando
          ? "border-[#FFB703]/55 pt-4 shadow-[0_-18px_44px_rgba(0,0,0,0.8)]"
          : "border-[#FFB703]/30 pt-2.5 shadow-[0_-14px_34px_rgba(0,0,0,0.65)]",
      ].join(" ")}
    >
      <div className={`mx-auto space-y-3 ${esController ? "max-w-md" : "max-w-4xl"}`}>
        {/* Cabecera del dock privado */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#FFD166]">
              {esController ? (
                <Gamepad2 className="h-3.5 w-3.5 text-[#FFB703]" />
              ) : (
                <EyeOff className="h-3.5 w-3.5 text-[#FFB703]" />
              )}
              {esController ? "Mando · Tu mano privada" : "Tu mano privada"}
            </span>
            <span className="rounded-md border border-[#283956] bg-[#111A2B] px-1.5 py-0.5 font-mono text-[10px] font-black text-amber-100 tabular-nums">
              {manoPrivada.length}
            </span>
          </div>

          {permisos.debeSacarDesempate ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#FFD166]/60 bg-[#EF233C] px-2.5 py-0.5 text-[10px] font-black text-white shadow">
              <Swords className="h-3 w-3" />
              ¡Saca carta en el duelo!
            </span>
          ) : coincidencias > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#06D6A0]/60 bg-[#06D6A0]/20 px-2.5 py-0.5 text-[10px] font-black text-[#6FFFE0]">
              <Sparkles className="h-3 w-3" />
              ¡{coincidencias} {coincidencias === 1 ? "coincidencia" : "coincidencias"}! Toca para
              echar
            </span>
          ) : permisos.puedoAccionar ? (
            <span className="rounded-full bg-[#06D6A0] px-2.5 py-0.5 text-[10px] font-black text-[#070B13]">
              Puedes accionar
            </span>
          ) : (
            <span className="rounded-full border border-[#283956] bg-[#111A2B] px-2.5 py-0.5 text-[10px] font-bold text-slate-400">
              Esperando turno
            </span>
          )}
        </div>

        {/* Cartas privadas del jugador */}
        {manoPrivada.length === 0 ? (
          <p className={`text-center text-xs text-slate-400 ${esCompacta ? "py-0.5" : "py-3"}`}>
            {fase === "SIN_INICIAR"
              ? "Tus cartas privadas aparecerán aquí cuando comience la partida."
              : "¡Mano vacía! Sin cartas restantes."}
          </p>
        ) : (
          <div
            className={[
              "no-scrollbar flex items-end overflow-x-auto px-1 pb-1.5 pt-3",
              protagonismoMando
                ? "justify-center gap-3 py-3"
                : "justify-start gap-2.5 sm:justify-center",
            ].join(" ")}
          >
            {manoPrivada.map((carta) => {
              const coincide =
                puedeDescartarFase && carta.numero === cartaPiramideActual?.carta?.numero;
              const estaSeleccionada = seleccionadas.includes(carta.id);
              return (
                <div key={carta.id} className="relative flex flex-col items-center">
                  {coincide && !estaSeleccionada && (
                    <span className="pointer-events-none absolute -top-2.5 z-20 rounded-full border border-[#06D6A0] bg-[#070B13] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#6FFFE0] shadow">
                      ¡Toca!
                    </span>
                  )}
                  <SpanishCard
                    carta={carta}
                    isFaceUp
                    size={protagonismoMando ? "md" : "sm"}
                    selected={estaSeleccionada}
                    highlighted={coincide && !estaSeleccionada}
                    disabled={!coincide}
                    onClick={coincide ? () => toggleCarta(carta.id) : undefined}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* CTA de descarte en zona inferior de pulgar */}
        {seleccionadas.length > 0 && puedeDescartarFase && (
          <button
            type="button"
            onClick={() => {
              vibrarSeguro(HAPTIC.success);
              onDescartar(seleccionadas);
              setSeleccionadas([]);
            }}
            className={[
              "animate-subtle-rise flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-4 font-black uppercase tracking-[0.12em] text-[#070B13] shadow-[0_10px_24px_-6px_rgba(255,183,3,0.6)] transition-transform active:scale-[0.98]",
              protagonismoMando ? "min-h-[56px] py-3.5 text-sm" : "min-h-[48px] py-3 text-xs",
            ].join(" ")}
          >
            <Flame className="h-4 w-4" />
            Descartar ({seleccionadas.length}) · Repartir {tragosCalculados}{" "}
            {tragosCalculados === 1 ? "trago" : "tragos"}
          </button>
        )}
      </div>
    </footer>
  );
};
