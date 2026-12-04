import React, { useEffect, useRef } from "react";
import { AlertTriangle, CheckCircle2, Flame, RefreshCw, ShieldCheck, Swords, Tv } from "lucide-react";
import {
  esJugadorEspectadorTv,
  type DesempateRemotoDto,
  type JugadorRemotoDto,
  type PermisosClienteDto,
} from "../types/protocol";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";
import type { ViewMode } from "../utils/viewMode";
import { PulsingDrinkBadge } from "./PulsingDrinkBadge";
import { SpanishCard } from "./SpanishCard";

interface ArenaDesempateProps {
  desempate: DesempateRemotoDto;
  jugadores: JugadorRemotoDto[];
  miJugadorId: string;
  permisos: PermisosClienteDto;
  esEspectadorTv?: boolean;
  viewMode?: ViewMode;
  onSacarCarta: (jugadorId: string) => void;
  onConfirmarFin: () => void;
}

export const ArenaDesempate: React.FC<ArenaDesempateProps> = ({
  desempate,
  jugadores,
  miJugadorId,
  permisos,
  esEspectadorTv = false,
  viewMode = "standard",
  onSacarCarta,
  onConfirmarFin,
}) => {
  const prevRondaRef = useRef<number>(desempate.ronda);

  // Vibración distintiva cuando un empate exacto incrementa la ronda y repite el duelo
  useEffect(() => {
    if (desempate.ronda > prevRondaRef.current) {
      vibrarSeguro(HAPTIC.tie);
    }
    prevRondaRef.current = desempate.ronda;
  }, [desempate.ronda]);

  const esTv = esEspectadorTv || viewMode === "tv";
  const esController = !esEspectadorTv && viewMode === "controller";

  const jugadoresPorId = Object.fromEntries(jugadores.map((j) => [j.id, j]));
  const nombresPorId = Object.fromEntries(jugadores.map((j) => [j.id, j.nombre]));
  const contendientesActivos = desempate.contendientesIds.filter(
    (id) => !esJugadorEspectadorTv(jugadoresPorId[id]),
  );
  const esDos = contendientesActivos.length === 2;
  const totalContendientes = contendientesActivos.length;
  const cartasListas = contendientesActivos.filter(
    (id) => desempate.cartasExtraidas[id]?.haSacado,
  ).length;
  const esEmpateExactoRepetido =
    !desempate.resuelto && (desempate.ronda > 1 || Boolean(desempate.mensajeResultado));

  const cardSize = esTv ? (esDos ? "xl" : "lg") : esDos ? "md" : "sm";

  return (
    <section
      aria-label="Arena de Desempate"
      className={[
        "tavern-panel animate-subtle-rise relative overflow-hidden rounded-3xl border border-[#FFB703]/45",
        esTv ? "p-6 sm:p-8 lg:p-10" : "p-4 sm:p-6",
      ].join(" ")}
    >
      {/* Resplandor superior sutil de la arena */}
      <div
        aria-hidden="true"
        className={[
          "pointer-events-none absolute -top-24 left-1/2 h-56 w-96 -translate-x-1/2 rounded-full blur-3xl",
          desempate.resuelto
            ? "bg-[#EF233C]/22"
            : esEmpateExactoRepetido
              ? "bg-[#FFB703]/25"
              : "bg-[#FFB703]/14",
        ].join(" ")}
      />

      {/* Cabecera de la Arena */}
      <div className="relative z-10 mb-5 flex flex-col items-center text-center">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB703]/45 bg-[#070B13]/85 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FFD166]">
            <Swords className="h-3.5 w-3.5 text-[#FFB703]" />
            Arena de Desempate
          </span>

          <span
            className={[
              "inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[11px] font-black uppercase tracking-wider",
              desempate.ronda > 1
                ? "border border-[#EF233C]/70 bg-gradient-to-r from-[#EF233C] to-[#F59E0B] text-white shadow"
                : "border border-[#283956] bg-[#0B1220] text-slate-200",
            ].join(" ")}
          >
            {desempate.ronda > 1 && <RefreshCw className="h-3 w-3" />}
            Ronda {desempate.ronda}
          </span>
        </div>

        <h2
          className={[
            "mt-2 font-display font-black tracking-wide text-[#FFF1C2]",
            esTv ? "text-3xl sm:text-4xl" : "text-xl sm:text-2xl",
          ].join(" ")}
        >
          {desempate.resuelto
            ? "¡Veredicto del duelo!"
            : esEmpateExactoRepetido
              ? "¡Empate exacto! Nuevo duelo"
              : "Duelo cara a cara"}
        </h2>
        <p className={`mt-1 text-slate-300 ${esTv ? "text-sm sm:text-base" : "text-xs"}`}>
          La carta más alta{" "}
          <strong className="text-[#FB7185]">pierde, bebe 1 trago y va al Barco</strong>.
          {!desempate.resuelto && (
            <span className="ml-1.5 font-mono text-[11px] font-bold text-[#FFD166]">
              ({cartasListas}/{totalContendientes} listas)
            </span>
          )}
        </p>
      </div>

      {/* Tratamiento destacado de empate exacto al repetirse el duelo */}
      {esEmpateExactoRepetido && (
        <div
          key={`empate-ronda-${desempate.ronda}`}
          className="animate-tie-shake relative z-10 mb-5 rounded-2xl border border-[#FFB703]/80 bg-gradient-to-r from-[#EF233C]/22 via-[#FFB703]/20 to-[#EF233C]/22 px-4 py-3 text-center shadow-lg"
        >
          <div className="flex items-center justify-center gap-2 text-[11px] font-black uppercase tracking-[0.16em] text-[#FFD166]">
            <AlertTriangle className="h-4 w-4 text-[#FFB703]" />
            Empate exacto · Ronda {desempate.ronda}
            <RefreshCw className="h-3.5 w-3.5 text-[#FFB703]" />
          </div>
          <p className={`mt-1 font-bold text-white ${esTv ? "text-sm sm:text-base" : "text-xs"}`}>
            {desempate.mensajeResultado ??
              `Las cartas más altas empataron. Se repite el duelo en la Ronda ${desempate.ronda}.`}
          </p>
        </div>
      )}

      {/* Escenario cara a cara (2 contendientes) o grilla balanceada (3+) */}
      <div
        className={[
          "relative z-10",
          esDos
            ? `grid grid-cols-[1fr_auto_1fr] items-stretch ${esTv ? "gap-4 sm:gap-8" : "gap-2 sm:gap-4"}`
            : `grid grid-cols-2 ${esTv ? "gap-4 sm:grid-cols-3 lg:grid-cols-4" : "gap-2.5 sm:grid-cols-3 sm:gap-3"}`,
        ].join(" ")}
      >
        {contendientesActivos.map((id, index) => {
          const info = desempate.cartasExtraidas[id];
          const haSacado = Boolean(info?.haSacado);
          const revelada = desempate.resuelto && Boolean(info?.carta);
          const esPerdedor = desempate.resuelto && desempate.perdedorId === id;
          const esSalvado = desempate.resuelto && !esPerdedor;
          const esYo = id === miJugadorId;

          const textoEstado = desempate.resuelto
            ? esPerdedor
              ? "¡Pierde y bebe!"
              : "A salvo"
            : haSacado
              ? "Carta lista"
              : "Por sacar…";

          return (
            <React.Fragment key={`${desempate.ronda}-${id}`}>
              {esDos && index === 1 && (
                <div className="flex flex-col items-center justify-center">
                  <div
                    className={[
                      "flex items-center justify-center rounded-full border-2 font-display font-black tracking-wider shadow-xl",
                      esTv
                        ? "h-16 w-16 text-lg sm:h-20 sm:w-20 sm:text-2xl"
                        : "h-11 w-11 text-xs sm:h-12 sm:w-12 sm:text-sm",
                      desempate.resuelto
                        ? "border-[#EF233C] bg-[#240B14] text-[#FB7185]"
                        : esEmpateExactoRepetido
                          ? "border-[#FFB703] bg-[#241A08] text-[#FFD166]"
                          : "border-[#FFB703]/80 bg-[#0B1220] text-[#FFD166]",
                    ].join(" ")}
                  >
                    VS
                  </div>
                </div>
              )}

              <div
                className={[
                  "flex flex-col items-center justify-between rounded-2xl border transition-colors",
                  esTv ? "px-4 py-6 sm:px-6 sm:py-8" : "px-2.5 py-3.5 sm:px-4 sm:py-4",
                  esPerdedor
                    ? "border-[#EF233C] bg-gradient-to-b from-[#EF233C]/22 via-[#1A0D16]/90 to-[#0B111E] shadow-[0_0_30px_-8px_rgba(239,35,60,0.55)]"
                    : esSalvado
                      ? "border-[#06D6A0]/50 bg-gradient-to-b from-[#06D6A0]/12 to-[#0B1220]/90"
                      : esYo && permisos.debeSacarDesempate
                        ? "border-[#FFB703]/80 bg-gradient-to-b from-[#FFB703]/14 to-[#0B1220]/90"
                        : haSacado
                          ? "border-[#FFB703]/40 bg-[#0D1626]/90"
                          : "border-[#253552] bg-[#09101D]/85",
                ].join(" ")}
              >
                <div className={`flex w-full flex-col items-center text-center ${esTv ? "mb-5" : "mb-3"}`}>
                  <span
                    className={[
                      "max-w-full truncate font-black text-white",
                      esTv ? "text-lg sm:text-2xl" : "text-sm sm:text-base",
                    ].join(" ")}
                  >
                    {nombresPorId[id] ?? id}
                    {esYo && !esTv && (
                      <span className="ml-1 text-xs font-bold text-[#FFD166]">(Tú)</span>
                    )}
                  </span>

                  <span
                    className={[
                      "mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-extrabold",
                      esTv ? "text-xs" : "text-[10px]",
                      esPerdedor
                        ? "bg-[#EF233C]/25 text-[#FDA4AF]"
                        : esSalvado
                          ? "bg-[#06D6A0]/20 text-[#6FFFE0]"
                          : haSacado
                            ? "bg-[#FFB703]/20 text-[#FFD166]"
                            : "bg-[#172338] text-slate-400",
                    ].join(" ")}
                  >
                    {esPerdedor && <Flame className="h-3 w-3 text-[#EF233C]" />}
                    {esSalvado && <ShieldCheck className="h-3 w-3 text-[#06D6A0]" />}
                    {!desempate.resuelto && haSacado && (
                      <CheckCircle2 className="h-3 w-3 text-[#FFB703]" />
                    )}
                    {textoEstado}
                  </span>
                </div>

                {/* Carta con volteo 3D sincronizado controlado por el servidor */}
                <div className={`relative ${esPerdedor ? (esTv ? "mb-7" : "mb-5") : "mb-1"}`}>
                  <SpanishCard
                    carta={info?.carta ?? null}
                    isFaceUp={revelada}
                    size={cardSize}
                    activeFocus={haSacado && !desempate.resuelto}
                    highlighted={esSalvado}
                    loserHighlight={esPerdedor}
                  />

                  {esPerdedor && (
                    <div className="absolute -bottom-4 left-1/2 z-20 -translate-x-1/2">
                      <PulsingDrinkBadge drinkCount={1} label="al Barco" />
                    </div>
                  )}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      {/* Mensaje de resolución y acción inferior ergonómica (solo lectura para Smart TV) */}
      <div className="relative z-10 mt-6 space-y-3">
        {desempate.resuelto ? (
          <>
            {desempate.mensajeResultado && (
              <div
                className={[
                  "rounded-2xl border border-[#EF233C]/70 bg-[#1B0C14]/90 px-4 py-3 text-center font-extrabold text-rose-100 shadow",
                  esTv ? "text-base sm:text-lg" : "text-xs sm:text-sm",
                ].join(" ")}
              >
                {desempate.mensajeResultado}
              </div>
            )}
            {esEspectadorTv ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#FFB703]/40 bg-[#070B13]/85 px-4 py-3 text-center text-xs font-bold text-[#FFD166] sm:text-sm">
                <Tv className="h-4 w-4 text-[#FFB703]" />
                Modo espectador Smart TV · Esperando confirmación desde el móvil para continuar al Barco…
              </div>
            ) : (
              <button
                type="button"
                disabled={!permisos.puedoAccionar}
                onClick={() => {
                  vibrarSeguro(HAPTIC.tap);
                  onConfirmarFin();
                }}
                className={[
                  "flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-5 font-black uppercase tracking-[0.14em] text-[#070B13] shadow-[0_12px_28px_-6px_rgba(255,183,3,0.55)] transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1B263B] disabled:text-slate-400 disabled:shadow-none",
                  esController ? "min-h-[60px] py-4 text-base" : "min-h-[54px] py-3.5 text-sm",
                ].join(" ")}
              >
                {permisos.puedoAccionar
                  ? "Continuar hacia El Barco"
                  : "Esperando confirmación del capitán o perdedor…"}
              </button>
            )}
          </>
        ) : esEspectadorTv ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#FFB703]/40 bg-[#070B13]/85 px-4 py-3 text-center text-xs font-bold text-[#FFD166] sm:text-sm">
            <Tv className="h-4 w-4 text-[#FFB703]" />
            Modo espectador Smart TV · Volteo 3D sincronizado cuando todos los duelistas saquen su carta.
          </div>
        ) : (
          <div className="space-y-2">
            {!permisos.debeSacarDesempate && (
              <p className="text-center text-xs font-semibold text-slate-400">
                Volteo 3D sincronizado en cuanto todos saquen su carta.
              </p>
            )}
            <button
              type="button"
              disabled={!permisos.debeSacarDesempate}
              onClick={() => {
                vibrarSeguro(HAPTIC.cardFlip);
                onSacarCarta(miJugadorId);
              }}
              className={[
                "flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-5 font-black uppercase tracking-[0.14em] text-[#070B13] shadow-[0_12px_28px_-6px_rgba(255,183,3,0.55)] transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1B263B] disabled:text-slate-400 disabled:shadow-none",
                esController ? "min-h-[64px] py-4 text-base" : "min-h-[54px] py-3.5 text-sm",
              ].join(" ")}
            >
              <Swords className="h-5 w-5" />
              {permisos.debeSacarDesempate
                ? desempate.ronda > 1
                  ? `Sacar carta · Ronda ${desempate.ronda}`
                  : "Sacar mi carta"
                : "Esperando a los demás contrincantes…"}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
