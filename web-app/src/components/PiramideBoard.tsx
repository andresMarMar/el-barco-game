import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUp,
  Eye,
  Flame,
  Gamepad2,
  Layers,
  Sparkles,
  Tv,
  Wine,
  X,
} from "lucide-react";
import {
  esJugadorEspectadorTv,
  nombreLegibleCarta,
  nombreValorCarta,
  type CartaDto,
  type CartaPiramideDto,
  type JugadorRemotoDto,
  type TableroPiramideDto,
} from "../types/protocol";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";
import type { ViewMode } from "../utils/viewMode";
import { PulsingDrinkBadge } from "./PulsingDrinkBadge";
import { SpanishCard } from "./SpanishCard";

interface PiramideBoardProps {
  tablero: TableroPiramideDto;
  jugadores: JugadorRemotoDto[];
  miJugadorId: string;
  manoPrivada: CartaDto[];
  tragosPendientes: Record<string, number>;
  cartasRestantesMazo: number;
  puedoDestapar: boolean;
  esEspectadorTv?: boolean;
  viewMode?: ViewMode;
  onDestapar: () => void;
  onRepartirTragos: (asignaciones: Record<string, number>) => void;
}

const ETIQUETA_FILA: Record<number, string> = {
  1: "Cima",
  2: "Nivel 2",
  3: "Nivel 3",
  4: "Nivel 4",
  5: "Base",
};

export const PiramideBoard: React.FC<PiramideBoardProps> = ({
  tablero,
  jugadores,
  miJugadorId,
  manoPrivada,
  tragosPendientes,
  cartasRestantesMazo,
  puedoDestapar,
  esEspectadorTv = false,
  viewMode = "standard",
  onDestapar,
  onRepartirTragos,
}) => {
  const [abiertoReparto, setAbiertoReparto] = useState(false);
  const [asignaciones, setAsignaciones] = useState<Record<string, number>>({});
  const ultimoLoteMostradoRef = useRef<string | null>(null);
  const abiertoRepartoRef = useRef(false);
  abiertoRepartoRef.current = abiertoReparto;

  const esTv = esEspectadorTv || viewMode === "tv";
  const esController = !esEspectadorTv && viewMode === "controller";
  // En TV compartida nunca exponemos coincidencias con la mano privada del dispositivo.
  const mostrarCoincidenciasPrivadas = !esTv;

  const cartaActual: CartaPiramideDto | null =
    tablero.indiceCartaActual >= 0 ? (tablero.cartas[tablero.indiceCartaActual] ?? null) : null;

  const numerosEnMiMano = useMemo(
    () => new Set(manoPrivada.map((c) => c.numero)),
    [manoPrivada],
  );

  const coincidenciasActivas = useMemo(() => {
    if (!mostrarCoincidenciasPrivadas || !cartaActual?.revelada || !cartaActual.carta) return 0;
    const numeroActivo = cartaActual.carta.numero;
    return manoPrivada.filter((c) => c.numero === numeroActivo).length;
  }, [cartaActual, manoPrivada, mostrarCoincidenciasPrivadas]);

  const porFila = useMemo(() => {
    return [1, 2, 3, 4, 5].map((fila) => ({
      fila,
      tragos: 6 - fila,
      cartas: tablero.cartas
        .filter((c) => c.fila === fila)
        .sort((a, b) => a.posicion - b.posicion),
    }));
  }, [tablero.cartas]);

  const jugadoresPorId = useMemo(
    () => Object.fromEntries(jugadores.map((j) => [j.id, j])),
    [jugadores],
  );

  // Excluimos estrictamente a cualquier espectador Smart TV del reparto de tragos
  const entradasPendientes = Object.entries(tragosPendientes).filter(
    ([id, n]) => n > 0 && !esJugadorEspectadorTv(jugadoresPorId[id]),
  );
  const misTragosPendientes = esEspectadorTv ? 0 : (tragosPendientes[miJugadorId] ?? 0);
  const destinos = useMemo(
    () => jugadores.filter((j) => j.id !== miJugadorId && !esJugadorEspectadorTv(j)),
    [jugadores, miJugadorId],
  );
  const destinosRef = useRef(destinos);
  destinosRef.current = destinos;

  const idsDestinosValidos = useMemo(() => new Set(destinos.map((d) => d.id)), [destinos]);
  const asignados = Object.entries(asignaciones).reduce(
    (acc, [id, n]) => (idsDestinosValidos.has(id) ? acc + n : acc),
    0,
  );
  const restantes = misTragosPendientes - asignados;

  const piramideCompleta = tablero.indiceCartaActual >= tablero.cartas.length - 1;
  const reveladas = Math.max(0, tablero.indiceCartaActual + 1);
  const porcentajeProgreso = Math.round((reveladas / Math.max(1, tablero.cartas.length)) * 100);

  // Clave única del lote pendiente del jugador local para abrir automáticamente una sola vez por lote
  const claveCartaActiva = cartaActual
    ? `${cartaActual.fila}-${cartaActual.posicion}-${cartaActual.carta?.id ?? ""}`
    : `idx-${tablero.indiceCartaActual}`;
  const claveLotePendiente =
    !esEspectadorTv && misTragosPendientes > 0 && destinos.length > 0
      ? `${miJugadorId}|${claveCartaActiva}|${misTragosPendientes}`
      : null;

  useEffect(() => {
    if (!claveLotePendiente) {
      ultimoLoteMostradoRef.current = null;
      setAbiertoReparto(false);
      setAsignaciones({});
      return;
    }

    if (ultimoLoteMostradoRef.current === claveLotePendiente) {
      return;
    }

    ultimoLoteMostradoRef.current = claveLotePendiente;
    const destinosActuales = destinosRef.current;
    const yaAbierto = abiertoRepartoRef.current;

    setAsignaciones((prev) =>
      Object.fromEntries(destinosActuales.map((d) => [d.id, yaAbierto ? (prev[d.id] ?? 0) : 0])),
    );
    setAbiertoReparto(true);
  }, [claveLotePendiente]);

  useEffect(() => {
    if (!abiertoReparto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbiertoReparto(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [abiertoReparto]);

  const abrirModalReparto = () => {
    if (esEspectadorTv || misTragosPendientes <= 0 || destinos.length === 0) return;
    vibrarSeguro(HAPTIC.tap);
    setAsignaciones(Object.fromEntries(destinos.map((d) => [d.id, 0])));
    setAbiertoReparto(true);
  };

  const cerrarModalReparto = () => {
    vibrarSeguro(HAPTIC.tap);
    setAbiertoReparto(false);
  };

  const renderModalReparto = () =>
    abiertoReparto && !esEspectadorTv && misTragosPendientes > 0 && destinos.length > 0 ? (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-reparto-tragos"
        onClick={(e) => {
          if (e.target === e.currentTarget) cerrarModalReparto();
        }}
        className="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      >
        <div className="tavern-panel animate-subtle-rise w-full max-w-md overflow-x-hidden rounded-t-3xl border border-[#FFB703]/60 px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3.5 shadow-2xl sm:rounded-3xl sm:pt-5">
          {/* Tirador visual de bottom-sheet en móvil */}
          <div
            aria-hidden="true"
            className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#FFB703]/35 sm:hidden"
          />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {cartaActual?.revelada && cartaActual.carta && (
                <span className="mb-1 inline-flex items-center rounded-md border border-[#FFB703]/35 bg-[#FFB703]/12 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FFD166]">
                  Fila {cartaActual.fila} · {nombreLegibleCarta(cartaActual.carta)}
                </span>
              )}
              <h3
                id="titulo-reparto-tragos"
                className="font-display text-lg font-black text-[#FFD166]"
              >
                Reparte {misTragosPendientes}{" "}
                {misTragosPendientes === 1 ? "trago" : "tragos"}
              </h3>
              <p className="mt-0.5 text-xs font-semibold text-slate-300">
                {restantes === 0
                  ? "¡Listo! Todos los tragos están asignados."
                  : `Te faltan ${restantes} ${restantes === 1 ? "trago" : "tragos"} por asignar.`}
              </p>
            </div>
            <button
              type="button"
              onClick={cerrarModalReparto}
              aria-label="Cerrar reparto"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#283956] bg-[#0C1320] text-slate-300 hover:text-white active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="my-4 max-h-[46dvh] space-y-2 overflow-y-auto overflow-x-hidden pr-0.5">
            {destinos.map((dest) => {
              const actual = asignaciones[dest.id] ?? 0;
              return (
                <div
                  key={dest.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-[#283956] bg-[#070B13]/90 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{dest.nombre}</p>
                    <p className="text-[10px] font-semibold text-slate-400">
                      Lleva 🍺 {dest.tragosTotales}t · 🃏 {dest.cantidadCartasMano}c
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      disabled={actual <= 0}
                      onClick={() => {
                        vibrarSeguro(HAPTIC.tap);
                        setAsignaciones((prev) => ({
                          ...prev,
                          [dest.id]: Math.max(0, actual - 1),
                        }));
                      }}
                      aria-label={`Quitar un trago a ${dest.nombre}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#283956] bg-[#131E32] text-lg font-black text-white active:scale-95 disabled:opacity-35"
                    >
                      −
                    </button>
                    <span className="w-6 text-center font-mono text-base font-black text-[#FFD166] tabular-nums">
                      {actual}
                    </span>
                    <button
                      type="button"
                      disabled={restantes <= 0}
                      onClick={() => {
                        vibrarSeguro(HAPTIC.tap);
                        setAsignaciones((prev) => ({
                          ...prev,
                          [dest.id]: actual + 1,
                        }));
                      }}
                      aria-label={`Sumar un trago a ${dest.nombre}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-b from-[#FFD166] to-[#F59E0B] text-lg font-black text-[#070B13] active:scale-95 disabled:bg-none disabled:bg-[#1E2B42] disabled:text-slate-500"
                    >
                      +
                    </button>
                    {restantes > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          vibrarSeguro(HAPTIC.select);
                          setAsignaciones((prev) => ({
                            ...prev,
                            [dest.id]: actual + restantes,
                          }));
                        }}
                        className="ml-0.5 min-h-[44px] rounded-xl border border-[#EF233C]/50 bg-[#EF233C]/15 px-2.5 py-1.5 text-[11px] font-black text-rose-200 active:scale-95"
                      >
                        +{restantes}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={cerrarModalReparto}
              className="min-h-[48px] flex-1 rounded-2xl border border-[#283956] bg-[#0C1320] text-xs font-extrabold text-slate-300 active:scale-[0.98]"
            >
              Luego
            </button>
            <button
              type="button"
              disabled={restantes !== 0}
              onClick={() => {
                vibrarSeguro(HAPTIC.success);
                const filtradas = Object.fromEntries(
                  Object.entries(asignaciones).filter(
                    ([id, n]) => n > 0 && idsDestinosValidos.has(id),
                  ),
                );
                onRepartirTragos(filtradas);
                setAsignaciones({});
                setAbiertoReparto(false);
              }}
              className="min-h-[48px] flex-[1.5] rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] text-xs font-black uppercase tracking-wider text-[#070B13] shadow-lg active:scale-[0.98] disabled:bg-none disabled:bg-[#1E2B42] disabled:text-slate-500"
            >
              Confirmar reparto
            </button>
          </div>
        </div>
      </div>
    ) : null;

  const renderTragosPendientes = () =>
    entradasPendientes.length > 0 ? (
      <div className="tavern-panel animate-subtle-rise rounded-3xl border border-[#EF233C]/70 p-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.12em] text-rose-200">
            <Wine className="h-4 w-4 text-[#EF233C]" />
            Tragos pendientes de repartir
          </span>
        </div>
        <div className="space-y-2">
          {entradasPendientes.map(([id, cantidad]) => {
            const nombre = jugadores.find((j) => j.id === id)?.nombre ?? id;
            const esMio = id === miJugadorId;
            return (
              <div
                key={id}
                className={[
                  "flex items-center justify-between gap-2 rounded-2xl border px-3 py-2",
                  esMio
                    ? "border-[#FFB703]/55 bg-[#FFB703]/10"
                    : "border-[#283956] bg-[#070B13]/80",
                ].join(" ")}
              >
                <span className={`truncate font-extrabold text-white ${esTv ? "text-sm" : "text-xs"}`}>
                  {nombre}
                  {esMio && !esTv ? " (Tú)" : ""}
                </span>
                <div className="flex items-center gap-2">
                  <PulsingDrinkBadge drinkCount={cantidad} compact={!esTv} />
                  {esMio && (
                    <button
                      type="button"
                      onClick={abrirModalReparto}
                      className="min-h-[38px] rounded-xl bg-gradient-to-b from-[#FFD166] to-[#F59E0B] px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-[#070B13] shadow transition active:scale-95"
                    >
                      Repartir
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    ) : null;

  const renderBotonDestapar = () => (
    <button
      type="button"
      disabled={!puedoDestapar || entradasPendientes.length > 0}
      onClick={() => {
        vibrarSeguro(HAPTIC.cardFlip);
        onDestapar();
      }}
      className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-4 py-3.5 text-xs font-black uppercase tracking-[0.14em] text-[#070B13] shadow-[0_10px_26px_-6px_rgba(255,183,3,0.52)] transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1B263B] disabled:text-slate-400 disabled:shadow-none sm:text-sm"
    >
      <Eye className="h-4 w-4" />
      {entradasPendientes.length > 0
        ? "Esperando reparto de tragos…"
        : !puedoDestapar
          ? "El capitán destapa la siguiente carta…"
          : piramideCompleta
            ? "Cerrar pirámide e ir al Barco"
            : "Destapar siguiente carta"}
    </button>
  );

  // ─────────────── MODO MANDO MÓVIL ('controller'): pirámide minimizada a franja fija ───────────────
  if (esController) {
    const filaActivaTexto = cartaActual
      ? `Fila activa: Fila ${cartaActual.fila} · ${cartaActual.tragosAsignados} ${
          cartaActual.tragosAsignados === 1 ? "trago" : "tragos"
        }`
      : "Fila activa: Fila 5 · 1 trago (sin destapar)";

    return (
      <div className="animate-subtle-rise space-y-3">
        {/* Franja informativa fija de fila activa para jugar mirando la TV */}
        <section
          aria-label="Indicador compacto de la Pirámide"
          className={[
            "tavern-panel rounded-3xl border p-4 transition-colors",
            coincidenciasActivas > 0 ? "border-[#06D6A0]/80" : "border-[#FFB703]/45",
          ].join(" ")}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB703]/45 bg-[#FFB703]/15 px-2.5 py-1 text-[11px] font-black text-[#FFD166]">
              <Gamepad2 className="h-3.5 w-3.5 text-[#FFB703]" />
              {filaActivaTexto}
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-300 tabular-nums">
              {reveladas}/{tablero.cartas.length} · Mazo {cartasRestantesMazo}
            </span>
          </div>

          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#141E32]">
            <div
              className="h-full origin-left rounded-full bg-gradient-to-r from-[#06D6A0] via-[#FFB703] to-[#EF233C] transition-transform duration-500"
              style={{ transform: `scaleX(${Math.max(0.03, porcentajeProgreso / 100)})` }}
            />
          </div>

          {cartaActual?.revelada && cartaActual.carta ? (
            <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[#23324D] bg-[#070B13]/85 p-3">
              <SpanishCard
                carta={cartaActual.carta}
                isFaceUp
                size="xs"
                activeFocus={coincidenciasActivas === 0}
                highlighted={coincidenciasActivas > 0}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-400">
                  Carta en la TV · Fila {cartaActual.fila}
                </p>
                <p className="truncate font-display text-base font-black text-white">
                  {nombreLegibleCarta(cartaActual.carta)}
                </p>
                <p className="text-[11px] text-slate-300">
                  Busca un{" "}
                  <strong className="text-[#FFD166]">
                    {nombreValorCarta(cartaActual.carta.numero)} ({cartaActual.carta.numero})
                  </strong>{" "}
                  en tu mano abajo.
                </p>
              </div>
              <PulsingDrinkBadge drinkCount={cartaActual.tragosAsignados} compact />
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-300">
              Mira la pantalla de la TV. Cuando se destape una carta, tus coincidencias brillarán
              abajo listas para descartar con un toque.
            </p>
          )}

          {coincidenciasActivas > 0 && cartaActual && (
            <div className="animate-subtle-rise mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[#06D6A0]/65 bg-[#06D6A0]/18 px-3.5 py-2.5 text-xs font-extrabold text-[#6FFFE0]">
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 shrink-0 text-[#06D6A0]" />
                ¡Tienes {coincidenciasActivas}{" "}
                {coincidenciasActivas === 1 ? "coincidencia" : "coincidencias"} abajo!
              </span>
              <span className="shrink-0 font-mono text-xs font-black text-white">
                +{coincidenciasActivas * cartaActual.tragosAsignados}t
              </span>
            </div>
          )}
        </section>

        {renderTragosPendientes()}

        {puedoDestapar && renderBotonDestapar()}

        {renderModalReparto()}
      </div>
    );
  }

  // ─────────────── MODO ESTÁNDAR ('standard') Y TABLERO SMART TV ('tv') ───────────────
  const renderTarjetaCartaActiva = () => (
    <div
      className={[
        "tavern-panel rounded-3xl border transition-colors",
        esTv ? "px-5 py-3.5" : "p-3.5",
        coincidenciasActivas > 0
          ? "border-[#06D6A0]/70"
          : cartaActual?.revelada
            ? "border-[#FFB703]/45"
            : "border-[#283956]",
      ].join(" ")}
    >
      {cartaActual?.revelada && cartaActual.carta ? (
        <div className="space-y-2.5">
          <div className="flex items-center gap-3.5">
            <SpanishCard
              carta={cartaActual.carta}
              isFaceUp
              size={esTv ? "sm" : "xs"}
              activeFocus={coincidenciasActivas === 0}
              highlighted={coincidenciasActivas > 0}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-[#FFB703]/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FFD166]">
                  Fila {cartaActual.fila} · {ETIQUETA_FILA[cartaActual.fila]}
                </span>
              </div>
              <p
                className={[
                  "mt-1 truncate font-display font-black text-white",
                  esTv ? "text-xl xl:text-2xl" : "text-base sm:text-lg",
                ].join(" ")}
              >
                {nombreLegibleCarta(cartaActual.carta)}
              </p>
              <p className={`mt-0.5 leading-snug text-slate-300 ${esTv ? "text-xs sm:text-sm" : "text-[11px]"}`}>
                Valor{" "}
                <strong className="text-[#FFD166]">
                  {nombreValorCarta(cartaActual.carta.numero)} ({cartaActual.carta.numero})
                </strong>{" "}
                · cada carta echada reparte{" "}
                <strong className="text-rose-300">
                  {cartaActual.tragosAsignados}{" "}
                  {cartaActual.tragosAsignados === 1 ? "trago" : "tragos"}
                </strong>
                .
              </p>
            </div>
            <PulsingDrinkBadge drinkCount={cartaActual.tragosAsignados} />
          </div>

          {coincidenciasActivas > 0 && (
            <div className="animate-subtle-rise flex items-center justify-between gap-2 rounded-2xl border border-[#06D6A0]/55 bg-[#06D6A0]/15 px-3 py-2 text-xs font-bold text-[#6FFFE0]">
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 shrink-0 text-[#06D6A0]" />
                ¡Tienes {coincidenciasActivas}{" "}
                {coincidenciasActivas === 1 ? "carta coincidente" : "cartas coincidentes"} en tu
                mano!
              </span>
              <span className="shrink-0 font-mono text-[11px] font-black text-white">
                Hasta {coincidenciasActivas * cartaActual.tragosAsignados}t
              </span>
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3 py-1">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#FFB703]/35 bg-[#070B13] text-[#FFB703]">
            <ArrowUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#FFD166]">
              La Pirámide · 5 Filas / 15 Cartas
            </p>
            <p className={`mt-0.5 text-slate-300 ${esTv ? "text-xs sm:text-sm" : "text-xs"}`}>
              Se destapa de <strong className="text-white">Fila 5 (1 trago)</strong> hacia{" "}
              <strong className="text-[#FFD166]">Fila 1 (5 tragos)</strong>. El capitán levanta la
              primera carta desde su móvil.
            </p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="animate-subtle-rise space-y-3.5">
      {/* Telemetría superior de la Pirámide */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFB703]/30 bg-[#0C1320]/90 px-3 py-1.5 text-xs font-extrabold text-[#FFD166]">
            {esTv ? (
              <Tv className="h-3.5 w-3.5 text-[#FFB703]" />
            ) : (
              <Flame className="h-3.5 w-3.5 text-[#FFB703]" />
            )}
            Pirámide{" "}
            <span className="font-mono tabular-nums text-white">
              {reveladas}/{tablero.cartas.length}
            </span>
          </span>
          <span className="hidden items-center gap-1 rounded-xl border border-[#283956] bg-[#0C1320]/80 px-2.5 py-1.5 text-[11px] font-bold text-slate-300 sm:inline-flex">
            <ArrowUp className="h-3 w-3 text-[#FFB703]" />
            Fila 5 (1t) → Fila 1 (5t)
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#283956] bg-[#0C1320]/90 px-3 py-1.5 text-xs font-bold text-slate-200">
          <Layers className="h-3.5 w-3.5 text-[#FFB703]" />
          Mazo: <strong className="font-mono text-[#FFD166] tabular-nums">{cartasRestantesMazo}</strong>
        </span>
      </div>

      {/* Barra de progreso de destapado */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#141E32]">
        <div
          className="h-full origin-left rounded-full bg-gradient-to-r from-[#06D6A0] via-[#FFB703] to-[#EF233C] transition-transform duration-500"
          style={{ transform: `scaleX(${Math.max(0.03, porcentajeProgreso / 100)})` }}
        />
      </div>

      {/* Carta activa destacada */}
      {renderTarjetaCartaActiva()}

      {/* Tablero triangular de 5 filas / 15 cartas */}
      <section
        aria-label="Tablero de la Pirámide de 5 filas"
        className={[
          "tavern-panel rounded-3xl border border-[#FFB703]/25",
          esTv ? "px-3 py-4 sm:p-5" : "px-2.5 py-3.5 sm:p-5",
        ].join(" ")}
      >
        <div className="mb-2.5 flex items-center justify-between px-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
          <span>Cima · 5 tragos</span>
          <span>Orden: F5 ↑ F1</span>
        </div>

        <div className={`flex flex-col items-stretch ${esTv ? "gap-2 sm:gap-2.5" : "gap-1.5 sm:gap-2"}`}>
          {porFila.map(({ fila, tragos, cartas }) => {
            const activa = cartaActual?.fila === fila;
            const filaCompletada = cartas.every((c) => c.revelada) && !activa;
            const esCima = fila === 1;

            return (
              <div
                key={fila}
                className={[
                  "relative flex items-center justify-center rounded-2xl border transition-colors",
                  esTv ? "px-2.5 py-2 sm:px-4 sm:py-2.5" : "px-1.5 py-1.5 sm:px-3 sm:py-2",
                  activa
                    ? "border-[#FFB703]/75 bg-gradient-to-r from-[#FFB703]/16 via-[#FFB703]/10 to-[#FFB703]/16 shadow-[inset_0_1px_0_rgba(255,215,128,0.22)]"
                    : esCima
                      ? "border-[#EF233C]/35 bg-[#EF233C]/[0.06]"
                      : filaCompletada
                        ? "border-[#23324D]/60 bg-[#0A1120]/45"
                        : "border-[#1D2B44]/75 bg-[#0A1120]/65",
                ].join(" ")}
              >
                {/* Etiqueta de fila y multiplicador de tragos */}
                <div
                  className={[
                    "flex shrink-0 flex-col items-center justify-center rounded-xl border text-center",
                    esTv
                      ? "mr-2.5 min-w-[54px] px-2.5 py-1.5 sm:mr-4 sm:min-w-[74px]"
                      : "mr-1.5 px-1.5 py-1 sm:mr-3 sm:min-w-[56px] sm:px-2",
                    activa
                      ? "border-[#FFD166] bg-[#FFB703] text-[#070B13] shadow"
                      : esCima
                        ? "border-[#EF233C]/55 bg-[#EF233C]/20 text-rose-200"
                        : "border-[#283956] bg-[#0D1626] text-slate-300",
                  ].join(" ")}
                >
                  <span className={`font-black uppercase leading-none opacity-85 ${esTv ? "text-[10px]" : "text-[9px]"}`}>
                    Fila {fila}
                  </span>
                  <span
                    className={`mt-0.5 font-mono font-black leading-none tabular-nums ${
                      esTv ? "text-sm sm:text-base" : "text-[11px]"
                    }`}
                  >
                    ×{tragos}
                  </span>
                </div>

                {/* Cartas de la fila */}
                <div className={`flex flex-1 items-center justify-center ${esTv ? "gap-1.5 sm:gap-3" : "gap-1 sm:gap-2"}`}>
                  {cartas.map((c) => {
                    const esActual =
                      cartaActual?.fila === c.fila && cartaActual?.posicion === c.posicion;
                    const coincideConMiMano =
                      mostrarCoincidenciasPrivadas &&
                      Boolean(c.revelada && c.carta && numerosEnMiMano.has(c.carta.numero));
                    const esCoincidenciaActiva = esActual && coincideConMiMano;

                    return (
                      <div key={`${c.fila}-${c.posicion}`} className="relative">
                        <SpanishCard
                          carta={c.carta}
                          isFaceUp={c.revelada}
                          size={esTv ? "tv" : "xs"}
                          activeFocus={esActual && !esCoincidenciaActiva}
                          highlighted={esCoincidenciaActiva}
                        />

                        {/* Marca visual de coincidencia con miManoPrivada (solo en modo jugador) */}
                        {coincideConMiMano && (
                          <span
                            title="Coincide con una carta de tu mano privada"
                            className={[
                              "pointer-events-none absolute -right-1 -top-1.5 z-20 flex items-center justify-center rounded-full border font-black shadow",
                              esActual
                                ? "border-[#070B13] bg-[#06D6A0] px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-[#070B13]"
                                : "h-3.5 w-3.5 border-[#070B13] bg-[#06D6A0]/85 text-[8px] text-[#070B13]",
                            ].join(" ")}
                          >
                            {esActual ? "Tuya" : "•"}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center justify-between px-1 text-[10px] font-bold text-slate-400">
          <span>Base · Fila 5 (1 trago)</span>
          {mostrarCoincidenciasPrivadas ? (
            <span className="inline-flex items-center gap-1 text-[#06D6A0]">
              <span className="h-2 w-2 rounded-full bg-[#06D6A0]" />
              Coincidencia con tu mano
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#FFD166]">
              <Tv className="h-3 w-3" />
              Vista panorámica Smart TV
            </span>
          )}
        </div>
      </section>

      {/* Tragos pendientes y botón de destape en zona inferior ergonómica */}
      {renderTragosPendientes()}

      {(!esTv || (puedoDestapar && !esEspectadorTv)) && renderBotonDestapar()}

      {renderModalReparto()}
    </div>
  );
};
