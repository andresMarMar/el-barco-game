import React, { useEffect, useRef, useState } from "react";
import {
  Anchor,
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  Flame,
  Layers,
  MoveHorizontal,
  Repeat2,
  ShieldAlert,
  Sparkles,
  Tv,
  X,
} from "lucide-react";
import {
  nombreLegibleCarta,
  nombrePaloUi,
  nombreValorCarta,
  type CartaDto,
  type FaseSala,
  type JugadorRemotoDto,
  type Palo,
  type PasoBarco,
  type TableroBarcoDto,
  type UltimoFalloBarcoDto,
} from "../types/protocol";
import { PALOS_ORDEN, PALO_META, RANGOS_BARAJA } from "../utils/barajaEspanola";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";
import type { ViewMode } from "../utils/viewMode";
import { PulsingDrinkBadge } from "./PulsingDrinkBadge";
import { SpanishCard, SuitGlyph } from "./SpanishCard";

interface BarcoTrialBoardProps {
  fase: FaseSala;
  tablero: TableroBarcoDto;
  jugadores: JugadorRemotoDto[];
  cartasRestantesMazo: number;
  puedoAccionar: boolean;
  esEspectadorTv?: boolean;
  viewMode?: ViewMode;
  onResponder: (paso: number, eleccionBooleana?: boolean, eleccionPalo?: Palo) => void;
}

const DURACION_REVELACION_FALLO_MS = 2000;

const PRUEBAS = [
  { paso: 1, corto: "Par / Impar", titulo: "Par o Impar" },
  { paso: 2, corto: "↑ / ↓", titulo: "Arriba o Abajo" },
  { paso: 3, corto: "Dentro / Fuera", titulo: "Dentro o Fuera" },
  { paso: 4, corto: "Palo", titulo: "Adivina el Palo" },
] as const;

export const BarcoTrialBoard: React.FC<BarcoTrialBoardProps> = ({
  fase,
  tablero,
  jugadores,
  cartasRestantesMazo,
  puedoAccionar,
  esEspectadorTv = false,
  viewMode = "standard",
  onResponder,
}) => {
  const prevTotalReveladasRef = useRef<number>(tablero.cartasBarcoReveladas.length);
  const prevRachaRef = useRef<CartaDto[]>(tablero.rachaBarco);

  const ultimaCarta =
    tablero.ultimaCarta ??
    tablero.cartasBarcoReveladas[tablero.cartasBarcoReveladas.length - 1] ??
    null;

  // Clave única del fallo actual para disparar la visualización de 2s exactamente una vez
  const falloServidor =
    tablero.ultimoResultadoBarco === "FALLO" ? (tablero.ultimoFalloBarco ?? null) : null;
  const claveFallo =
    tablero.ultimoResultadoBarco === "FALLO" && falloServidor
      ? `${tablero.jugadorEnBarcoId ?? ""}|seq:${falloServidor.secuencia}|rev:${tablero.cartasBarcoReveladas.length}|${falloServidor.carta.id}`
      : tablero.ultimoResultadoBarco === "FALLO" && ultimaCarta
        ? `${tablero.jugadorEnBarcoId ?? ""}|rev:${tablero.cartasBarcoReveladas.length}|${ultimaCarta.id}`
        : null;

  const falloDetectado: UltimoFalloBarcoDto | null =
    tablero.ultimoResultadoBarco !== "FALLO"
      ? null
      : falloServidor ??
        (ultimaCarta
          ? {
              secuencia: tablero.cartasBarcoReveladas.length,
              paso: (tablero.ultimoPasoBarco ??
                Math.min(4, prevRachaRef.current.length + 1)) as PasoBarco,
              carta: ultimaCarta,
              rachaPrevia: prevRachaRef.current,
            }
          : null);

  const falloDetectadoRef = useRef<UltimoFalloBarcoDto | null>(falloDetectado);
  falloDetectadoRef.current = falloDetectado;

  // Si montamos con un fallo antiguo ya presente (p. ej. tras recarga), no lo reproducimos de nuevo
  const ultimoFalloCompletadoRef = useRef<string | null>(claveFallo);
  const [falloEnPausa, setFalloEnPausa] = useState<UltimoFalloBarcoDto | null>(null);

  const esFaseBarco = fase.startsWith("BARCO_PASO_");

  // Guardamos la racha más reciente cuando no ha habido reset por fallo (respaldo si falta ultimoFalloBarco)
  useEffect(() => {
    if (tablero.ultimoResultadoBarco !== "FALLO" || tablero.rachaBarco.length > 0) {
      prevRachaRef.current = tablero.rachaBarco;
    }
  }, [tablero.rachaBarco, tablero.ultimoResultadoBarco]);

  useEffect(() => {
    const totalActual = tablero.cartasBarcoReveladas.length;
    if (totalActual > prevTotalReveladasRef.current && tablero.ultimoResultadoBarco) {
      if (tablero.ultimoResultadoBarco === "ACIERTO") {
        vibrarSeguro(HAPTIC.success);
      } else {
        vibrarSeguro(HAPTIC.drink);
      }
    }
    prevTotalReveladasRef.current = totalActual;
  }, [tablero.cartasBarcoReveladas.length, tablero.ultimoResultadoBarco]);

  // Revelación temporal de exactamente 2000ms de la carta que provocó el fallo antes del reinicio visual
  useEffect(() => {
    if (!esFaseBarco || !claveFallo || !falloDetectadoRef.current) {
      setFalloEnPausa(null);
      return;
    }
    if (ultimoFalloCompletadoRef.current === claveFallo) {
      return;
    }

    const falloActual = falloDetectadoRef.current;
    setFalloEnPausa(falloActual);

    const timerId = window.setTimeout(() => {
      ultimoFalloCompletadoRef.current = claveFallo;
      setFalloEnPausa(null);
    }, DURACION_REVELACION_FALLO_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [esFaseBarco, claveFallo]);

  const esTv = esEspectadorTv || viewMode === "tv";
  const esController = !esEspectadorTv && viewMode === "controller";
  const mostrandoFallo = falloEnPausa !== null;
  const puedeResponderJugador = puedoAccionar && !esEspectadorTv && !esTv && !mostrandoFallo;

  const pasoActual =
    fase === "BARCO_PASO_1_PAR_IMPAR"
      ? 1
      : fase === "BARCO_PASO_2_ARRIBA_ABAJO"
        ? 2
        : fase === "BARCO_PASO_3_DENTRO_FUERA"
          ? 3
          : 4;

  const jugadorEnBarco = jugadores.find((j) => j.id === tablero.jugadorEnBarcoId);
  const rachaCompletada = falloEnPausa ? falloEnPausa.rachaPrevia.length : tablero.rachaBarco.length;

  const cartaPaso1 = tablero.rachaBarco[tablero.rachaBarco.length - 1] ?? null;
  const valoresRacha = tablero.rachaBarco.map((c) => c.numero);
  const minRango = valoresRacha.length > 0 ? Math.min(...valoresRacha) : 1;
  const maxRango = valoresRacha.length > 0 ? Math.max(...valoresRacha) : 12;

  const manejarEleccion = (paso: number, eleccionBooleana?: boolean, eleccionPalo?: Palo) => {
    if (!puedeResponderJugador) return;
    vibrarSeguro(HAPTIC.tap);
    onResponder(paso, eleccionBooleana, eleccionPalo);
  };

  const slotCardSize = esTv ? "lg" : esController ? "xs" : "sm";
  const slotPlaceholderSize = esTv
    ? "h-[156px] w-[104px] sm:h-[182px] sm:w-[122px] rounded-2xl"
    : esController
      ? "h-[74px] w-[50px] sm:h-[86px] sm:w-[58px] rounded-[7px]"
      : "h-[98px] w-[66px] sm:h-[110px] sm:w-[74px] rounded-[10px]";

  return (
    <div className="animate-subtle-rise space-y-3.5 overflow-x-hidden">
      {/* Cabecera del capitán condenado al Barco */}
      <section
        className={[
          "tavern-panel flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#FFB703]/45",
          esTv ? "p-5 sm:p-6" : "p-4",
        ].join(" ")}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#FFB703]/50 bg-gradient-to-b from-[#1B2A45] to-[#0B1220] text-[#FFB703] shadow">
            <Anchor className="h-6 w-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-[0.18em] text-[#FFB703]">
                Las 4 Pruebas · En el Barco
              </span>
              {puedoAccionar && !esTv && (
                <span className="rounded-full bg-[#06D6A0]/20 px-2 py-0.5 text-[10px] font-black text-[#6FFFE0]">
                  ¡Tu turno!
                </span>
              )}
            </div>
            <h2 className={`font-display font-black text-white ${esTv ? "text-2xl sm:text-3xl" : "text-xl"}`}>
              {jugadorEnBarco?.nombre ?? "Capitán"}
            </h2>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
              <Layers className="h-3.5 w-3.5 text-[#FFB703]" />
              Mazo restante:{" "}
              <strong className="font-mono text-slate-200 tabular-nums">
                {cartasRestantesMazo}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <PulsingDrinkBadge drinkCount={tablero.tragosCastigoBarco} />
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Castigo acumulado
          </span>
        </div>
      </section>

      {/* Indicador de racha de 4 aciertos seguidos */}
      <section className={`tavern-panel rounded-3xl border border-[#283956] ${esTv ? "p-5 sm:p-6" : "p-3.5 sm:p-4"}`}>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FFD166]">
            <Sparkles className="h-3.5 w-3.5 text-[#FFB703]" />
            Racha para salvarte
          </span>
          <span
            className={[
              "rounded-full border px-2.5 py-0.5 font-mono text-xs font-black tabular-nums",
              mostrandoFallo
                ? "border-[#EF233C]/70 bg-[#EF233C]/20 text-rose-200"
                : "border-[#06D6A0]/40 bg-[#06D6A0]/15 text-[#6FFFE0]",
            ].join(" ")}
          >
            {mostrandoFallo ? `Fallo en P${falloEnPausa.paso}` : `${rachaCompletada} / 4 seguidos`}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
          {PRUEBAS.map(({ paso, corto }) => {
            const esPasoFallido = falloEnPausa !== null && paso === falloEnPausa.paso;
            const completado = falloEnPausa !== null ? paso < falloEnPausa.paso : paso < pasoActual;
            const actual = falloEnPausa === null && paso === pasoActual;
            return (
              <div
                key={paso}
                className={[
                  "flex flex-col items-center justify-center rounded-2xl border px-1.5 py-2 text-center transition-colors",
                  esTv ? "py-3" : "",
                  esPasoFallido
                    ? "border-[#EF233C] bg-gradient-to-b from-[#EF233C]/30 to-[#FFB703]/14 text-rose-100 shadow-[0_0_18px_rgba(239,35,60,0.38)]"
                    : completado
                      ? "border-[#06D6A0]/70 bg-[#06D6A0]/18 text-[#6FFFE0]"
                      : actual
                        ? "border-[#FFB703] bg-gradient-to-b from-[#FFB703]/25 to-[#FFB703]/10 text-[#FFF1C2] shadow-[0_0_16px_rgba(255,183,3,0.22)]"
                        : "border-[#23324D] bg-[#09101D]/80 text-slate-500",
                ].join(" ")}
              >
                <span
                  className={[
                    "mb-1 flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-black",
                    esPasoFallido
                      ? "bg-[#EF233C] text-white"
                      : completado
                        ? "bg-[#06D6A0] text-[#070B13]"
                        : actual
                          ? "bg-[#FFB703] text-[#070B13]"
                          : "bg-[#1A263C] text-slate-400",
                  ].join(" ")}
                >
                  {esPasoFallido ? (
                    <X className="h-3 w-3 stroke-[3]" />
                  ) : completado ? (
                    <Check className="h-3 w-3 stroke-[3]" />
                  ) : (
                    paso
                  )}
                </span>
                <span className={`font-extrabold leading-tight ${esTv ? "text-xs sm:text-sm" : "text-[10px] sm:text-[11px]"}`}>
                  {corto}
                </span>
              </div>
            );
          })}
        </div>

        {/* 4 pedestales de cartas de la racha (visibles siempre en estándar/TV y durante los 2s de fallo en mando) */}
        {(!esController || mostrandoFallo) && (
          <div className={`mt-4 flex items-center justify-center pt-2 ${esTv ? "gap-3 sm:gap-5" : "gap-2 sm:gap-3"}`}>
            {[0, 1, 2, 3].map((idx) => {
              const esSlotFallido = falloEnPausa !== null && idx === falloEnPausa.paso - 1;
              if (esSlotFallido && falloEnPausa) {
                return (
                  <div
                    key={`fallo-${falloEnPausa.secuencia}-${idx}-${falloEnPausa.carta.id}`}
                    className="animate-card-enter relative flex flex-col items-center gap-1"
                  >
                    <span className="pointer-events-none absolute -top-2.5 z-20 rounded-full border border-[#FFD166] bg-gradient-to-r from-[#EF233C] to-[#D97706] px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white shadow-md">
                      Fallo
                    </span>
                    <SpanishCard
                      carta={falloEnPausa.carta}
                      isFaceUp
                      size={slotCardSize}
                      loserHighlight
                    />
                    <span className="font-mono text-[10px] font-black text-[#FDA4AF]">
                      P{idx + 1} ✕ Fallo
                    </span>
                  </div>
                );
              }

              const carta = falloEnPausa
                ? falloEnPausa.rachaPrevia[idx]
                : tablero.rachaBarco[idx];
              const activo = !mostrandoFallo && idx + 1 === pasoActual;
              if (carta) {
                return (
                  <div
                    key={`${falloEnPausa ? `prev-${falloEnPausa.secuencia}` : "racha"}-${idx}-${carta.id}`}
                    className="animate-card-enter flex flex-col items-center gap-1"
                  >
                    <SpanishCard carta={carta} isFaceUp size={slotCardSize} highlighted />
                    <span className="font-mono text-[10px] font-bold text-[#06D6A0]">
                      P{idx + 1} ✓
                    </span>
                  </div>
                );
              }
              return (
                <div key={idx} className="flex flex-col items-center gap-1">
                  <div
                    className={[
                      "flex flex-col items-center justify-center border-2 border-dashed",
                      slotPlaceholderSize,
                      activo
                        ? "border-[#FFB703] bg-[#FFB703]/10 text-[#FFD166] shadow-[0_0_18px_rgba(255,183,3,0.22)]"
                        : "border-[#253552] bg-[#080E1A]/80 text-slate-600",
                    ].join(" ")}
                  >
                    <span className={`font-display font-black ${esTv ? "text-2xl" : "text-lg"}`}>
                      {activo ? "?" : idx + 1}
                    </span>
                    <span className="mt-0.5 text-[9px] font-bold uppercase tracking-wider opacity-80">
                      {activo ? "Actual" : `Paso ${idx + 1}`}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      activo ? "text-[#FFD166]" : "text-slate-500"
                    }`}
                  >
                    P{idx + 1}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Banner de feedback del último intento */}
      {ultimaCarta && tablero.ultimoResultadoBarco && (
        <div
          key={`resultado-${tablero.cartasBarcoReveladas.length}`}
          className={[
            "flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 font-bold shadow-lg",
            esTv ? "text-sm sm:text-base" : "text-xs",
            tablero.ultimoResultadoBarco === "ACIERTO"
              ? "animate-subtle-rise border-[#06D6A0]/70 bg-[#06D6A0]/14 text-[#A7F3D0]"
              : tablero.ultimoResultadoBarco === "FALLO"
                ? "animate-tie-shake border-[#EF233C]/80 bg-[#EF233C]/18 text-rose-100"
                : "animate-subtle-rise border-[#FFB703]/80 bg-gradient-to-r from-[#FFB703]/20 to-[#EF233C]/16 text-[#FFF1C2]",
          ].join(" ")}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {tablero.ultimoResultadoBarco === "ACIERTO" && (
              <Check className="h-4 w-4 shrink-0 text-[#06D6A0]" />
            )}
            {tablero.ultimoResultadoBarco === "FALLO" && (
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#EF233C]" />
            )}
            {tablero.ultimoResultadoBarco === "REPETIDA" && (
              <Repeat2 className="h-4 w-4 shrink-0 text-[#FFB703]" />
            )}
            <span className="leading-snug">
              {tablero.ultimoResultadoBarco === "ACIERTO" &&
                `¡Acierto! Salió ${nombreLegibleCarta(ultimaCarta)}. Sigue tu racha.`}
              {tablero.ultimoResultadoBarco === "FALLO" &&
                `¡Falló con ${nombreLegibleCarta(ultimaCarta)}! Bebe 1 trago y vuelve al Paso 1.`}
              {tablero.ultimoResultadoBarco === "REPETIDA" &&
                `¡Carta repetida (${nombreLegibleCarta(ultimaCarta)})! Bebe 1 trago, SIN reinicio: continúas en Paso 3.`}
            </span>
          </div>
          {tablero.ultimoResultadoBarco !== "ACIERTO" && (
            <PulsingDrinkBadge drinkCount={1} compact={!esTv} />
          )}
        </div>
      )}

      {/* Panel de decisión: solo lectura para Smart TV (sin controles de apuesta) */}
      {esTv ? (
        <section className="tavern-panel rounded-3xl border border-[#FFB703]/40 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB703]/45 bg-[#FFB703]/14 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-[#FFD166]">
              <Tv className="h-3.5 w-3.5 text-[#FFB703]" />
              Tablero Smart TV · Solo lectura
            </span>
            <span className="text-xs font-extrabold text-slate-300">
              {mostrandoFallo
                ? `Fallo en Prueba ${falloEnPausa.paso} de 4 · ${PRUEBAS[falloEnPausa.paso - 1]?.titulo}`
                : `Prueba ${pasoActual} de 4 · ${PRUEBAS[pasoActual - 1]?.titulo}`}
            </span>
          </div>

          <h3 className="mt-3 font-display text-2xl font-black text-white sm:text-3xl">
            {mostrandoFallo ? (
              <>
                ¡Falló con{" "}
                <span className="text-[#FDA4AF]">{nombreLegibleCarta(falloEnPausa.carta)}</span>!
              </>
            ) : (
              <>
                {pasoActual === 1 && "¿PAR o IMPAR?"}
                {pasoActual === 2 &&
                  `¿ARRIBA o ABAJO del ${
                    cartaPaso1
                      ? `${nombreValorCarta(cartaPaso1.numero)} (${cartaPaso1.numero})`
                      : "?"
                  }?`}
                {pasoActual === 3 && `¿DENTRO o FUERA entre ${minRango} y ${maxRango}?`}
                {pasoActual === 4 && "¡Adivina el PALO para sobrevivir al Barco!"}
              </>
            )}
          </h3>

          {!mostrandoFallo && pasoActual === 3 && (
            <div className="mt-3 rounded-2xl border border-[#23324D] bg-[#070B13]/85 p-3">
              <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
                {RANGOS_BARAJA.map((valor) => {
                  const esExtremo = valor === minRango || valor === maxRango;
                  const esDentro = valor > minRango && valor < maxRango;
                  return (
                    <span
                      key={valor}
                      className={[
                        "flex h-9 items-center justify-center rounded-lg font-mono text-sm font-black tabular-nums",
                        esExtremo
                          ? "border border-[#FFB703] bg-[#FFB703]/25 text-[#FFD166]"
                          : esDentro
                            ? "border border-[#06D6A0]/55 bg-[#06D6A0]/18 text-[#6FFFE0]"
                            : "border border-[#23324D] bg-[#111A2B] text-slate-400",
                      ].join(" ")}
                    >
                      {valor}
                    </span>
                  );
                })}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <span className="text-[#6FFFE0]">■ Dentro ({minRango} &lt; x &lt; {maxRango})</span>
                <span className="text-[#FFD166]">■ Extremo = Repetida (bebe 1 sin reinicio)</span>
                <span className="text-slate-400">■ Fuera</span>
              </div>
            </div>
          )}

          <p
            className={[
              "mt-3 flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold",
              mostrandoFallo
                ? "border-[#EF233C]/65 bg-[#240B14]/85 text-rose-100"
                : "border-[#283956] bg-[#070B13]/80 text-[#FFD166]",
            ].join(" ")}
          >
            {mostrandoFallo ? (
              <>
                <ShieldAlert className="h-4 w-4 shrink-0 text-[#EF233C]" />
                <span>
                  Mostrando carta fallida en <strong className="text-[#FFD166]">P{falloEnPausa.paso}</strong> ·
                  Reiniciando racha al Paso 1…
                </span>
              </>
            ) : (
              <>
                <Eye className="h-4 w-4 shrink-0 text-[#FFB703]" />
                <span>
                  Turno de <strong className="text-white">{jugadorEnBarco?.nombre ?? "el jugador en El Barco"}</strong>{" "}
                  — respondiendo desde su móvil…
                </span>
              </>
            )}
          </p>
        </section>
      ) : (
        <section className="tavern-panel rounded-3xl border border-[#FFB703]/35 p-4 sm:p-5">
          {mostrandoFallo ? (
            <div className="mb-3 flex items-center justify-center gap-2 rounded-xl border border-[#EF233C]/70 bg-[#EF233C]/16 px-3 py-2 text-xs font-extrabold text-rose-100">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[#EF233C]" />
              <span>
                Fallo en P{falloEnPausa.paso} ({nombreLegibleCarta(falloEnPausa.carta)}) ·
                Reiniciando al Paso 1…
              </span>
            </div>
          ) : !puedeResponderJugador ? (
            <div className="mb-3 flex items-center justify-center gap-1.5 rounded-xl border border-[#283956] bg-[#070B13]/85 px-3 py-2 text-xs font-bold text-[#FFD166]">
              <Eye className="h-3.5 w-3.5 text-[#FFB703]" />
              Observando el turno de {jugadorEnBarco?.nombre ?? "otro jugador"}…
            </div>
          ) : null}

        {pasoActual === 1 && (
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#FFB703]">
                Prueba 1 de 4 · Paridad
              </p>
              <h3 className={`mt-0.5 font-display font-black text-white ${esTv ? "text-2xl" : "text-lg"}`}>
                ¿La carta será PAR o IMPAR?
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Baraja de 48 (1 al 12): Sota (10) y Rey (12) son pares · Caballo (11) y As (1) son impares.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!puedeResponderJugador}
                onClick={() => manejarEleccion(1, true)}
                className={[
                  "flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-3 py-3 text-[#070B13] shadow-lg transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1B263B] disabled:text-slate-500 disabled:shadow-none",
                  esController ? "min-h-[72px]" : "min-h-[60px]",
                ].join(" ")}
              >
                <span className="text-base font-black tracking-wider">PAR</span>
                <span className="font-mono text-[10px] font-bold opacity-80">2 · 4 · 6 · 8 · 10 · 12</span>
              </button>
              <button
                type="button"
                disabled={!puedeResponderJugador}
                onClick={() => manejarEleccion(1, false)}
                className={[
                  "flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-[#F43F5E] via-[#EF233C] to-[#C81E32] px-3 py-3 text-white shadow-lg transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1B263B] disabled:text-slate-500 disabled:shadow-none",
                  esController ? "min-h-[72px]" : "min-h-[60px]",
                ].join(" ")}
              >
                <span className="text-base font-black tracking-wider">IMPAR</span>
                <span className="font-mono text-[10px] font-bold opacity-85">1 · 3 · 5 · 7 · 9 · 11</span>
              </button>
            </div>
          </div>
        )}

        {pasoActual === 2 && (
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#FFB703]">
                Prueba 2 de 4 · Altura
              </p>
              <h3 className={`mt-0.5 font-display font-black text-white ${esTv ? "text-2xl" : "text-lg"}`}>
                ¿ARRIBA o ABAJO del{" "}
                <span className="text-[#FFD166]">
                  {cartaPaso1
                    ? `${nombreValorCarta(cartaPaso1.numero)} (${cartaPaso1.numero})`
                    : "?"}
                </span>
                ?
              </h3>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Si sale el mismo valor exacto, fallas: bebes 1 y reinicias al Paso 1.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!puedeResponderJugador}
                onClick={() => manejarEleccion(2, true)}
                className={[
                  "flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-4 py-3.5 text-sm font-black uppercase tracking-wider text-[#070B13] shadow-lg transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1B263B] disabled:text-slate-500 disabled:shadow-none",
                  esController ? "min-h-[68px]" : "min-h-[58px]",
                ].join(" ")}
              >
                <ArrowUp className="h-5 w-5 stroke-[2.6]" />
                Arriba
              </button>
              <button
                type="button"
                disabled={!puedeResponderJugador}
                onClick={() => manejarEleccion(2, false)}
                className={[
                  "flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#F43F5E] via-[#EF233C] to-[#C81E32] px-4 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-lg transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1B263B] disabled:text-slate-500 disabled:shadow-none",
                  esController ? "min-h-[68px]" : "min-h-[58px]",
                ].join(" ")}
              >
                <ArrowDown className="h-5 w-5 stroke-[2.6]" />
                Abajo
              </button>
            </div>
          </div>
        )}

        {pasoActual === 3 && (
          <div className="space-y-3">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#FFB703]">
                  Prueba 3 de 4 · Rango
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#FFB703]/45 bg-[#FFB703]/12 px-2.5 py-0.5 text-[10px] font-extrabold text-[#FFD166]">
                  <Repeat2 className="h-3 w-3" />
                  Repetida = 1 trago · SIN reinicio
                </span>
              </div>
              <h3 className={`mt-1 font-display font-black text-white ${esTv ? "text-2xl" : "text-lg"}`}>
                ¿DENTRO o FUERA entre{" "}
                <span className="text-[#FFD166]">{minRango}</span> y{" "}
                <span className="text-[#FFD166]">{maxRango}</span>?
              </h3>
            </div>

            {/* Escala visual de la baraja española de 48 cartas (1 al 12, incluyendo 8 y 9) */}
            <div className="rounded-2xl border border-[#23324D] bg-[#070B13]/85 p-2.5">
              <div className="grid grid-cols-6 gap-1 sm:grid-cols-12">
                {RANGOS_BARAJA.map((valor) => {
                  const esExtremo = valor === minRango || valor === maxRango;
                  const esDentro = valor > minRango && valor < maxRango;
                  return (
                    <span
                      key={valor}
                      className={[
                        "flex h-7 items-center justify-center rounded-lg font-mono text-[11px] font-black tabular-nums",
                        esExtremo
                          ? "border border-[#FFB703] bg-[#FFB703]/25 text-[#FFD166]"
                          : esDentro
                            ? "border border-[#06D6A0]/55 bg-[#06D6A0]/18 text-[#6FFFE0]"
                            : "border border-[#23324D] bg-[#111A2B] text-slate-400",
                      ].join(" ")}
                    >
                      {valor}
                    </span>
                  );
                })}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold">
                <span className="text-[#6FFFE0]">■ Dentro ({minRango} &lt; x &lt; {maxRango})</span>
                <span className="text-[#FFD166]">■ Extremo = Repetida (no reinicia)</span>
                <span className="text-slate-400">■ Fuera</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!puedeResponderJugador}
                onClick={() => manejarEleccion(3, true)}
                className={[
                  "flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#34D399] via-[#06D6A0] to-[#059669] px-4 py-3.5 text-sm font-black uppercase tracking-wider text-[#070B13] shadow-lg transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1B263B] disabled:text-slate-500 disabled:shadow-none",
                  esController ? "min-h-[68px]" : "min-h-[58px]",
                ].join(" ")}
              >
                <MoveHorizontal className="h-5 w-5" />
                Dentro
              </button>
              <button
                type="button"
                disabled={!puedeResponderJugador}
                onClick={() => manejarEleccion(3, false)}
                className={[
                  "flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#F43F5E] via-[#EF233C] to-[#C81E32] px-4 py-3.5 text-sm font-black uppercase tracking-wider text-white shadow-lg transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1B263B] disabled:text-slate-500 disabled:shadow-none",
                  esController ? "min-h-[68px]" : "min-h-[58px]",
                ].join(" ")}
              >
                <Flame className="h-4 w-4" />
                Fuera
              </button>
            </div>
          </div>
        )}

        {pasoActual === 4 && (
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#06D6A0]">
                Prueba final · 4 de 4
              </p>
              <h3 className={`mt-0.5 font-display font-black text-white ${esTv ? "text-2xl" : "text-lg"}`}>
                ¡Adivina el PALO para sobrevivir al Barco!
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {PALOS_ORDEN.map((palo) => {
                const meta = PALO_META[palo];
                return (
                    <button
                      key={palo}
                      type="button"
                      disabled={!puedeResponderJugador}
                      onClick={() => manejarEleccion(4, undefined, palo)}
                      className={[
                        "flex items-center justify-center gap-2.5 rounded-2xl border bg-[#09101D]/95 px-3 py-3 text-left transition-transform active:scale-[0.97] disabled:cursor-not-allowed disabled:border-[#23324D] disabled:opacity-45",
                        esController ? "min-h-[70px]" : "min-h-[60px]",
                        meta.badgeBorder,
                      ].join(" ")}
                    >
                      <SuitGlyph palo={palo} className="h-7 w-7 shrink-0" />
                      <div>
                        <p className={`text-sm font-black ${meta.badgeText}`}>{nombrePaloUi(palo)}</p>
                        <p className="text-[10px] font-semibold text-slate-400">
                          {meta.descripcionPinta}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
