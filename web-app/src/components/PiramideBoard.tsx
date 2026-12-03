import React, { useMemo, useState } from "react";
import {
  nombreLegibleCarta,
  nombreValorCarta,
  type CartaPiramideDto,
  type JugadorRemotoDto,
  type TableroPiramideDto,
} from "../types/protocol";
import { PulsingDrinkBadge } from "./PulsingDrinkBadge";
import { SpanishCard } from "./SpanishCard";

interface PiramideBoardProps {
  tablero: TableroPiramideDto;
  jugadores: JugadorRemotoDto[];
  miJugadorId: string;
  tragosPendientes: Record<string, number>;
  cartasRestantesMazo: number;
  puedoDestapar: boolean;
  onDestapar: () => void;
  onRepartirTragos: (asignaciones: Record<string, number>) => void;
}

export const PiramideBoard: React.FC<PiramideBoardProps> = ({
  tablero,
  jugadores,
  miJugadorId,
  tragosPendientes,
  cartasRestantesMazo,
  puedoDestapar,
  onDestapar,
  onRepartirTragos,
}) => {
  const [abiertoReparto, setAbiertoReparto] = useState(false);
  const [asignaciones, setAsignaciones] = useState<Record<string, number>>({});

  const cartaActual: CartaPiramideDto | null =
    tablero.indiceCartaActual >= 0 ? (tablero.cartas[tablero.indiceCartaActual] ?? null) : null;

  const porFila = useMemo(() => {
    return [1, 2, 3, 4, 5].map((fila) => ({
      fila,
      tragos: 6 - fila,
      cartas: tablero.cartas
        .filter((c) => c.fila === fila)
        .sort((a, b) => a.posicion - b.posicion),
    }));
  }, [tablero.cartas]);

  const entradasPendientes = Object.entries(tragosPendientes).filter(([, n]) => n > 0);
  const misTragosPendientes = tragosPendientes[miJugadorId] ?? 0;
  const destinos = jugadores.filter((j) => j.id !== miJugadorId);
  const asignados = Object.values(asignaciones).reduce((a, b) => a + b, 0);
  const restantes = misTragosPendientes - asignados;

  const piramideCompleta = tablero.indiceCartaActual >= tablero.cartas.length - 1;
  const reveladas = Math.max(0, tablero.indiceCartaActual + 1);

  const abrirModalReparto = () => {
    setAsignaciones(Object.fromEntries(destinos.map((d) => [d.id, 0])));
    setAbiertoReparto(true);
  };

  return (
    <div className="space-y-3">
      {/* Barra superior compacta de progreso */}
      <div className="flex items-center justify-between text-xs font-bold">
        <span className="rounded-lg border border-[#2C3B57] bg-[#151D2A] px-2.5 py-1 text-slate-200">
          Pirámide {reveladas} / {tablero.cartas.length}
        </span>
        <span className="rounded-lg border border-[#2C3B57] bg-[#151D2A] px-2.5 py-1 text-slate-200">
          Mazo: {cartasRestantesMazo}
        </span>
      </div>

      {/* Banner de carta activa */}
      <div className="rounded-2xl border border-[#2C3B57] bg-[#151D2A]/95 p-3 shadow">
        {cartaActual?.revelada && cartaActual.carta ? (
          <div className="flex items-center gap-3">
            <SpanishCard carta={cartaActual.carta} isFaceUp size="xs" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD166]">
                Fila {cartaActual.fila}
              </p>
              <p className="truncate text-sm font-black text-white">
                {nombreLegibleCarta(cartaActual.carta)}
              </p>
              <p className="text-[11px] text-slate-300">
                Si tienes un {nombreValorCarta(cartaActual.carta.numero)} ({cartaActual.carta.numero}),
                descarta abajo y reparte.
              </p>
            </div>
            <PulsingDrinkBadge drinkCount={cartaActual.tragosAsignados} />
          </div>
        ) : (
          <p className="text-center text-xs font-medium text-slate-300">
            Se destapa de abajo a arriba (Fila 5 → Fila 1). El anfitrión destapa la primera carta.
          </p>
        )}
      </div>

      {/* Tablero triangular de 5 filas */}
      <div className="flex flex-col items-center gap-1.5 py-1">
        {porFila.map(({ fila, tragos, cartas }) => {
          const activa = cartaActual?.fila === fila;
          return (
            <div key={fila} className="flex items-center justify-center gap-1.5">
              <span
                className={[
                  "w-7 rounded-md py-0.5 text-center text-[10px] font-black",
                  activa
                    ? "bg-[#FFB703] text-[#0D131F]"
                    : "border border-[#2C3B57] bg-[#151D2A] text-slate-400",
                ].join(" ")}
              >
                ×{tragos}
              </span>
              <div className="flex items-center gap-1">
                {cartas.map((c) => {
                  const esActual =
                    cartaActual?.fila === c.fila && cartaActual?.posicion === c.posicion;
                  return (
                    <SpanishCard
                      key={`${c.fila}-${c.posicion}`}
                      carta={c.carta}
                      isFaceUp={c.revelada}
                      size="xs"
                      selected={esActual}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Tragos pendientes por repartir */}
      {entradasPendientes.length > 0 && (
        <div className="rounded-2xl border border-[#EF233C]/70 bg-[#151D2A] p-3">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#FFD166]">
            Tragos pendientes de repartir
          </p>
          <div className="space-y-2">
            {entradasPendientes.map(([id, cantidad]) => {
              const nombre = jugadores.find((j) => j.id === id)?.nombre ?? id;
              const esMio = id === miJugadorId;
              return (
                <div key={id} className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-white">{nombre}</span>
                  <div className="flex items-center gap-2">
                    <PulsingDrinkBadge drinkCount={cantidad} />
                    {esMio && (
                      <button
                        type="button"
                        onClick={abrirModalReparto}
                        className="rounded-xl bg-[#FFB703] px-3 py-1.5 text-xs font-black text-[#0D131F]"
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
      )}

      {/* Botón principal de avance (habilitado para el host si no hay tragos pendientes) */}
      <button
        type="button"
        disabled={!puedoDestapar || entradasPendientes.length > 0}
        onClick={onDestapar}
        className="w-full rounded-2xl bg-[#FFB703] py-3 text-sm font-black uppercase tracking-wider text-[#0D131F] shadow-lg transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#2C3B57] disabled:text-slate-400"
      >
        {piramideCompleta ? "Cerrar pirámide e ir al Barco" : "Destapar siguiente carta"}
      </button>

      {/* Modal de reparto de tragos */}
      {abiertoReparto && misTragosPendientes > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border border-[#FFB703]/70 bg-[#151D2A] p-5 shadow-2xl">
            <h3 className="text-lg font-black text-[#FFD166]">
              Reparte {misTragosPendientes} {misTragosPendientes === 1 ? "trago" : "tragos"}
            </h3>
            <p className="mt-1 text-xs font-semibold text-slate-300">
              {restantes === 0
                ? "Todos los tragos están asignados."
                : `Faltan ${restantes} por repartir.`}
            </p>

            <div className="my-4 space-y-2.5">
              {destinos.map((dest) => {
                const actual = asignaciones[dest.id] ?? 0;
                return (
                  <div
                    key={dest.id}
                    className="flex items-center justify-between rounded-xl border border-[#2C3B57] bg-[#0D131F] px-3 py-2"
                  >
                    <span className="truncate text-sm font-bold text-white">{dest.nombre}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={actual <= 0}
                        onClick={() =>
                          setAsignaciones((prev) => ({ ...prev, [dest.id]: Math.max(0, actual - 1) }))
                        }
                        className="h-8 w-8 rounded-lg bg-[#151D2A] text-base font-black text-white disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="w-5 text-center text-sm font-black text-[#FFD166]">
                        {actual}
                      </span>
                      <button
                        type="button"
                        disabled={restantes <= 0}
                        onClick={() =>
                          setAsignaciones((prev) => ({ ...prev, [dest.id]: actual + 1 }))
                        }
                        className="h-8 w-8 rounded-lg bg-[#FFB703] text-base font-black text-[#0D131F] disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAbiertoReparto(false)}
                className="flex-1 rounded-xl border border-[#2C3B57] py-2.5 text-xs font-bold text-slate-300"
              >
                Luego
              </button>
              <button
                type="button"
                disabled={restantes !== 0}
                onClick={() => {
                  const filtradas = Object.fromEntries(
                    Object.entries(asignaciones).filter(([, n]) => n > 0),
                  );
                  onRepartirTragos(filtradas);
                  setAbiertoReparto(false);
                }}
                className="flex-1 rounded-xl bg-[#FFB703] py-2.5 text-xs font-black text-[#0D131F] disabled:bg-[#2C3B57] disabled:text-slate-400"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
