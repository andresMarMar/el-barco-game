import React, { useEffect, useState } from "react";
import { EyeOff, Flame, Sparkles, Swords } from "lucide-react";
import type {
  CartaDto,
  CartaPiramideDto,
  FaseSala,
  PermisosClienteDto,
} from "../types/protocol";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";
import { SpanishCard } from "./SpanishCard";

interface ManoPrivadaDockProps {
  fase: FaseSala;
  manoPrivada: CartaDto[];
  cartaPiramideActual: CartaPiramideDto | null;
  permisos: PermisosClienteDto;
  onDescartar: (idsCartas: string[]) => void;
}

export const ManoPrivadaDock: React.FC<ManoPrivadaDockProps> = ({
  fase,
  manoPrivada,
  cartaPiramideActual,
  permisos,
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

  return (
    <footer className="sticky bottom-0 z-30 border-t border-[#FFB703]/30 bg-[#080D18]/95 px-3.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-14px_34px_rgba(0,0,0,0.65)] backdrop-blur-md">
      <div className="mx-auto max-w-4xl space-y-2.5">
        {/* Cabecera del dock privado */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#FFD166]">
              <EyeOff className="h-3.5 w-3.5 text-[#FFB703]" />
              Tu mano privada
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
          <p className={`text-center text-xs text-slate-400 ${esCompacta ? "py-0.5" : "py-2"}`}>
            {fase === "SIN_INICIAR"
              ? "Tus cartas privadas aparecerán aquí cuando comience la partida."
              : "¡Mano vacía! Sin cartas restantes."}
          </p>
        ) : (
          <div className="no-scrollbar flex items-end justify-start gap-2.5 overflow-x-auto px-0.5 pb-1 pt-2.5 sm:justify-center">
            {manoPrivada.map((carta) => {
              const coincide =
                puedeDescartarFase && carta.numero === cartaPiramideActual?.carta?.numero;
              const estaSeleccionada = seleccionadas.includes(carta.id);
              return (
                <div key={carta.id} className="relative flex flex-col items-center">
                  {coincide && !estaSeleccionada && (
                    <span className="pointer-events-none absolute -top-2.5 z-20 rounded-full border border-[#06D6A0] bg-[#070B13] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-[#6FFFE0] shadow">
                      ¡Toca!
                    </span>
                  )}
                  <SpanishCard
                    carta={carta}
                    isFaceUp
                    size="sm"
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
            className="animate-subtle-rise flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-4 py-3 text-xs font-black uppercase tracking-[0.12em] text-[#070B13] shadow-[0_10px_24px_-6px_rgba(255,183,3,0.6)] transition-transform active:scale-[0.98]"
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
