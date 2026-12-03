import React from "react";
import {
  nombreLegibleCarta,
  nombrePaloUi,
  type FaseSala,
  type JugadorRemotoDto,
  type Palo,
  type TableroBarcoDto,
} from "../types/protocol";
import { PulsingDrinkBadge } from "./PulsingDrinkBadge";
import { SpanishCard } from "./SpanishCard";

interface BarcoTrialBoardProps {
  fase: FaseSala;
  tablero: TableroBarcoDto;
  jugadores: JugadorRemotoDto[];
  cartasRestantesMazo: number;
  puedoAccionar: boolean;
  onResponder: (paso: number, eleccionBooleana?: boolean, eleccionPalo?: Palo) => void;
}

const PASOS = ["1. Par/Impar", "2. ↑ / ↓", "3. ↔", "4. Palo"];
const PALOS: Palo[] = ["OROS", "COPAS", "ESPADAS", "BASTOS"];

export const BarcoTrialBoard: React.FC<BarcoTrialBoardProps> = ({
  fase,
  tablero,
  jugadores,
  cartasRestantesMazo,
  puedoAccionar,
  onResponder,
}) => {
  const pasoActual =
    fase === "BARCO_PASO_1_PAR_IMPAR"
      ? 1
      : fase === "BARCO_PASO_2_ARRIBA_ABAJO"
        ? 2
        : fase === "BARCO_PASO_3_DENTRO_FUERA"
          ? 3
          : 4;

  const jugadorEnBarco = jugadores.find((j) => j.id === tablero.jugadorEnBarcoId);
  const ultimaCarta = tablero.cartasBarcoReveladas[tablero.cartasBarcoReveladas.length - 1] ?? null;

  return (
    <div className="space-y-3">
      {/* Cabecera de jugador en el Barco */}
      <div className="flex items-center justify-between rounded-2xl border border-[#FFB703]/60 bg-[#151D2A] p-3.5 shadow">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FFB703]">
            EN EL BARCO
          </p>
          <p className="text-xl font-black text-white">{jugadorEnBarco?.nombre ?? "Jugador"}</p>
          <p className="text-xs text-slate-400">Mazo: {cartasRestantesMazo} cartas</p>
        </div>
        <PulsingDrinkBadge drinkCount={tablero.tragosCastigoBarco} />
      </div>

      {/* Progreso 4 pasos */}
      <div className="grid grid-cols-4 gap-1.5">
        {PASOS.map((etiqueta, idx) => {
          const n = idx + 1;
          const estilo =
            n < pasoActual
              ? "bg-[#06D6A0] text-[#0D131F]"
              : n === pasoActual
                ? "bg-[#FFB703] text-[#0D131F]"
                : "border border-[#2C3B57] bg-[#151D2A] text-slate-400";
          return (
            <div
              key={etiqueta}
              className={`rounded-lg py-1.5 text-center text-[10px] font-extrabold ${estilo}`}
            >
              {etiqueta}
            </div>
          );
        })}
      </div>

      {/* Banner de resultado del último intento */}
      {ultimaCarta && tablero.ultimoResultadoBarco && (
        <div
          className={[
            "flex items-center justify-between gap-2 rounded-2xl border bg-[#151D2A] px-3 py-2.5 text-xs font-bold",
            tablero.ultimoResultadoBarco === "ACIERTO"
              ? "border-[#06D6A0] text-[#06D6A0]"
              : tablero.ultimoResultadoBarco === "FALLO"
                ? "border-[#EF233C] text-white"
                : "border-[#FFB703] text-[#FFD166]",
          ].join(" ")}
        >
          <span>
            {tablero.ultimoResultadoBarco === "ACIERTO" &&
              `¡Acierto! Salió ${nombreLegibleCarta(ultimaCarta)}.`}
            {tablero.ultimoResultadoBarco === "FALLO" &&
              `¡Falló con ${nombreLegibleCarta(ultimaCarta)}! Bebe 1 y vuelve al Paso 1.`}
            {tablero.ultimoResultadoBarco === "REPETIDA" &&
              `¡Repetida (${nombreLegibleCarta(ultimaCarta)})! Bebe 1 y sigue en Paso 3.`}
          </span>
          {tablero.ultimoResultadoBarco !== "ACIERTO" && <PulsingDrinkBadge drinkCount={1} />}
        </div>
      )}

      {/* 4 huecos de racha */}
      <div className="flex items-center justify-center gap-2 py-1">
        {[0, 1, 2, 3].map((idx) => {
          const carta = tablero.rachaBarco[idx];
          if (carta) {
            return <SpanishCard key={carta.id} carta={carta} isFaceUp size="sm" highlighted />;
          }
          const activo = idx + 1 === pasoActual;
          return (
            <div
              key={idx}
              className={[
                "flex h-[92px] w-[62px] items-center justify-center rounded-lg border text-sm font-black",
                activo
                  ? "border-[#FFB703] bg-[#151D2A] text-[#FFD166] shadow-[0_0_12px_rgba(255,183,3,0.3)]"
                  : "border-[#2C3B57] bg-[#0D131F]/60 text-slate-500",
              ].join(" ")}
            >
              {activo ? "?" : `P${idx + 1}`}
            </div>
          );
        })}
      </div>

      {/* Controles interactivos (habilitados solo cuando puedoAccionar === true) */}
      <div className="rounded-2xl border border-[#2C3B57] bg-[#151D2A] p-4">
        {!puedoAccionar && (
          <p className="mb-2 text-center text-xs font-bold text-[#FFD166]">
            Observando el turno de {jugadorEnBarco?.nombre ?? "otro jugador"}…
          </p>
        )}

        {pasoActual === 1 && (
          <div className="space-y-3">
            <p className="text-sm font-extrabold text-white">Paso 1 · ¿PAR o IMPAR?</p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!puedoAccionar}
                onClick={() => onResponder(1, true)}
                className="rounded-2xl bg-[#FFB703] py-3.5 text-sm font-black text-[#0D131F] disabled:bg-[#2C3B57] disabled:text-slate-400"
              >
                PAR
              </button>
              <button
                type="button"
                disabled={!puedoAccionar}
                onClick={() => onResponder(1, false)}
                className="rounded-2xl bg-[#EF233C] py-3.5 text-sm font-black text-white disabled:bg-[#2C3B57] disabled:text-slate-400"
              >
                IMPAR
              </button>
            </div>
          </div>
        )}

        {pasoActual === 2 && (
          <div className="space-y-3">
            <p className="text-sm font-extrabold text-white">
              Paso 2 · ¿ARRIBA o ABAJO del{" "}
              {tablero.rachaBarco[tablero.rachaBarco.length - 1]?.numero ?? "?"}?
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!puedoAccionar}
                onClick={() => onResponder(2, true)}
                className="rounded-2xl bg-[#FFB703] py-3.5 text-sm font-black text-[#0D131F] disabled:bg-[#2C3B57] disabled:text-slate-400"
              >
                ARRIBA ↑
              </button>
              <button
                type="button"
                disabled={!puedoAccionar}
                onClick={() => onResponder(2, false)}
                className="rounded-2xl bg-[#EF233C] py-3.5 text-sm font-black text-white disabled:bg-[#2C3B57] disabled:text-slate-400"
              >
                ABAJO ↓
              </button>
            </div>
          </div>
        )}

        {pasoActual === 3 && (
          <div className="space-y-3">
            <p className="text-sm font-extrabold text-white">
              Paso 3 · ¿DENTRO o FUERA entre{" "}
              {Math.min(...tablero.rachaBarco.map((c) => c.numero))} y{" "}
              {Math.max(...tablero.rachaBarco.map((c) => c.numero))}?
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!puedoAccionar}
                onClick={() => onResponder(3, true)}
                className="rounded-2xl bg-[#FFB703] py-3.5 text-sm font-black text-[#0D131F] disabled:bg-[#2C3B57] disabled:text-slate-400"
              >
                DENTRO
              </button>
              <button
                type="button"
                disabled={!puedoAccionar}
                onClick={() => onResponder(3, false)}
                className="rounded-2xl bg-[#EF233C] py-3.5 text-sm font-black text-white disabled:bg-[#2C3B57] disabled:text-slate-400"
              >
                FUERA
              </button>
            </div>
          </div>
        )}

        {pasoActual === 4 && (
          <div className="space-y-3">
            <p className="text-sm font-extrabold text-white">Paso 4 · Adivina el PALO</p>
            <div className="grid grid-cols-2 gap-2.5">
              {PALOS.map((palo) => (
                <button
                  key={palo}
                  type="button"
                  disabled={!puedoAccionar}
                  onClick={() => onResponder(4, undefined, palo)}
                  className="rounded-2xl border border-[#FFB703]/60 bg-[#0D131F] py-3 text-sm font-black text-[#FFD166] transition active:scale-95 disabled:border-[#2C3B57] disabled:text-slate-500"
                >
                  {nombrePaloUi(palo)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
