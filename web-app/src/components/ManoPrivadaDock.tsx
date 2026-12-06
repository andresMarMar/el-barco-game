import React, { useCallback, useEffect, useRef, useState } from "react";
import { EyeOff, Gamepad2, Sparkles, Swords } from "lucide-react";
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

const BLOQUEO_DESCARTE_MS = 1500;

export const ManoPrivadaDock: React.FC<ManoPrivadaDockProps> = ({
  fase,
  manoPrivada,
  cartaPiramideActual,
  permisos,
  viewMode = "standard",
  onDescartar,
}) => {
  // Bloqueo temporal por ID de carta para evitar dobles envíos accidentales en toques rápidos
  const [descartandoIds, setDescartandoIds] = useState<string[]>([]);
  const descartandoRef = useRef<Set<string>>(new Set());
  const timersRef = useRef<Map<string, number>>(new Map());

  const limpiarBloqueos = useCallback(() => {
    for (const timerId of timersRef.current.values()) {
      window.clearTimeout(timerId);
    }
    timersRef.current.clear();
    if (descartandoRef.current.size > 0) {
      descartandoRef.current.clear();
      setDescartandoIds([]);
    }
  }, []);

  // Limpia cualquier bloqueo residual al cambiar la carta activa de pirámide o salir de la fase
  useEffect(() => {
    limpiarBloqueos();
  }, [
    fase,
    cartaPiramideActual?.fila,
    cartaPiramideActual?.posicion,
    cartaPiramideActual?.carta?.id,
    limpiarBloqueos,
  ]);

  // Libera IDs que ya fueron confirmados y retirados de miManoPrivada por el servidor
  useEffect(() => {
    if (descartandoRef.current.size === 0) return;
    const idsEnMano = new Set(manoPrivada.map((c) => c.id));
    let huboCambios = false;
    for (const id of Array.from(descartandoRef.current)) {
      if (!idsEnMano.has(id)) {
        descartandoRef.current.delete(id);
        const timerId = timersRef.current.get(id);
        if (timerId !== undefined) {
          window.clearTimeout(timerId);
          timersRef.current.delete(id);
        }
        huboCambios = true;
      }
    }
    if (huboCambios) {
      setDescartandoIds(Array.from(descartandoRef.current));
    }
  }, [manoPrivada]);

  // Limpieza de temporizadores al desmontar
  useEffect(() => {
    return () => {
      for (const timerId of timersRef.current.values()) {
        window.clearTimeout(timerId);
      }
      timersRef.current.clear();
      descartandoRef.current.clear();
    };
  }, []);

  const esController = viewMode === "controller";

  const puedeDescartarFase =
    fase === "PIRAMIDE" &&
    permisos.puedoAccionar &&
    Boolean(cartaPiramideActual?.revelada && cartaPiramideActual.carta);

  const descartarCartaInmediato = (carta: CartaDto) => {
    if (
      !puedeDescartarFase ||
      carta.numero !== cartaPiramideActual?.carta?.numero ||
      descartandoRef.current.has(carta.id)
    ) {
      return;
    }

    descartandoRef.current.add(carta.id);
    setDescartandoIds(Array.from(descartandoRef.current));

    const timerPrevio = timersRef.current.get(carta.id);
    if (timerPrevio !== undefined) {
      window.clearTimeout(timerPrevio);
    }
    const timerId = window.setTimeout(() => {
      timersRef.current.delete(carta.id);
      if (descartandoRef.current.delete(carta.id)) {
        setDescartandoIds(Array.from(descartandoRef.current));
      }
    }, BLOQUEO_DESCARTE_MS);
    timersRef.current.set(carta.id, timerId);

    vibrarSeguro(HAPTIC.success);
    onDescartar([carta.id]);
  };

  const coincidencias = puedeDescartarFase
    ? manoPrivada.filter((c) => c.numero === cartaPiramideActual?.carta?.numero).length
    : 0;

  const esCompacta = fase === "SIN_INICIAR" || fase === "FINALIZADO";
  const protagonismoMando = esController && fase === "PIRAMIDE";

  return (
    <footer
      className={[
        "sticky bottom-0 z-30 overflow-x-hidden border-t bg-[#080D18]/96 px-3.5 pb-[max(0.95rem,env(safe-area-inset-bottom))] backdrop-blur-md",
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
              const estaDescartando = descartandoIds.includes(carta.id);
              const habilitada = coincide && !estaDescartando;
              return (
                <div key={carta.id} className="relative flex flex-col items-center">
                  {coincide && (
                    <span
                      className={[
                        "pointer-events-none absolute -top-2.5 z-20 rounded-full border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow",
                        estaDescartando
                          ? "border-[#FFB703] bg-[#070B13] text-[#FFD166]"
                          : "border-[#06D6A0] bg-[#070B13] text-[#6FFFE0]",
                      ].join(" ")}
                    >
                      {estaDescartando ? "Echando…" : "¡Toca!"}
                    </span>
                  )}
                  <SpanishCard
                    carta={carta}
                    isFaceUp
                    size={protagonismoMando ? "md" : "sm"}
                    highlighted={habilitada}
                    disabled={!habilitada}
                    onClick={habilitada ? () => descartarCartaInmediato(carta) : undefined}
                    className={estaDescartando ? "scale-95 opacity-60" : ""}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </footer>
  );
};
