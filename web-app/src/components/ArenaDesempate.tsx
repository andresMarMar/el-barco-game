import React from "react";
import { Swords } from "lucide-react";
import type { DesempateRemotoDto, JugadorRemotoDto, PermisosClienteDto } from "../types/protocol";
import { PulsingDrinkBadge } from "./PulsingDrinkBadge";
import { SpanishCard } from "./SpanishCard";

interface ArenaDesempateProps {
  desempate: DesempateRemotoDto;
  jugadores: JugadorRemotoDto[];
  miJugadorId: string;
  permisos: PermisosClienteDto;
  onSacarCarta: (jugadorId: string) => void;
  onConfirmarFin: () => void;
}

export const ArenaDesempate: React.FC<ArenaDesempateProps> = ({
  desempate,
  jugadores,
  miJugadorId,
  permisos,
  onSacarCarta,
  onConfirmarFin,
}) => {
  const nombresPorId = Object.fromEntries(jugadores.map((j) => [j.id, j.nombre]));
  const esDos = desempate.contendientesIds.length === 2;

  return (
    <section className="rounded-3xl border border-[#FFB703]/70 bg-[#151D2A]/95 p-4 shadow-2xl">
      <div className="mb-3 flex flex-col items-center text-center">
        <div className="flex items-center gap-2">
          <Swords className="h-5 w-5 text-[#FFB703]" />
          <h2 className="text-lg font-black tracking-wider text-[#FFD166]">DUELO DE DESEMPATE</h2>
          {desempate.ronda > 1 && (
            <span className="rounded-full bg-[#FFB703] px-2.5 py-0.5 text-[11px] font-black text-[#0D131F]">
              Ronda {desempate.ronda}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs font-medium text-slate-300">
          La carta más alta pierde (bebe)
        </p>
      </div>

      {!desempate.resuelto && desempate.mensajeResultado && (
        <div className="mb-3 rounded-xl border border-[#FFB703]/70 bg-[#0D131F]/90 px-3 py-2 text-center text-xs font-bold text-[#FFD166]">
          {desempate.mensajeResultado}
        </div>
      )}

      <div
        className={
          esDos
            ? "grid grid-cols-[1fr_auto_1fr] items-start gap-2"
            : "no-scrollbar flex gap-3 overflow-x-auto pb-2"
        }
      >
        {desempate.contendientesIds.map((id, index) => {
          const info = desempate.cartasExtraidas[id];
          const haSacado = Boolean(info?.haSacado);
          const revelada = desempate.resuelto && Boolean(info?.carta);
          const esPerdedor = desempate.resuelto && desempate.perdedorId === id;
          const esYo = id === miJugadorId;

          const textoEstado = desempate.resuelto
            ? esPerdedor
              ? "¡Pierde y bebe!"
              : "A salvo"
            : haSacado
              ? "¡Carta lista!"
              : "Esperando carta...";

          const colorEstado = desempate.resuelto
            ? esPerdedor
              ? "text-[#EF233C]"
              : "text-[#06D6A0]"
            : haSacado
              ? "text-[#FFD166]"
              : "text-slate-400";

          return (
            <React.Fragment key={id}>
              {esDos && index === 1 && (
                <div className="mt-16 flex h-9 w-9 items-center justify-center rounded-full border border-[#FFB703] bg-[#0D131F] text-xs font-black text-[#FFD166] shadow">
                  VS
                </div>
              )}

              <div
                className={[
                  "flex min-w-[120px] flex-col items-center rounded-2xl border bg-[#0D131F]/80 px-2 py-3",
                  esPerdedor
                    ? "border-[#EF233C]"
                    : esYo && permisos.debeSacarDesempate
                      ? "border-[#FFB703]"
                      : "border-[#2C3B57]",
                ].join(" ")}
              >
                <span className="max-w-full truncate text-sm font-extrabold text-white">
                  {nombresPorId[id] ?? id}
                  {esYo ? " (Tú)" : ""}
                </span>
                <span className={`mb-3 mt-0.5 text-[11px] font-bold ${colorEstado}`}>
                  {textoEstado}
                </span>

                <div className={`relative ${esPerdedor ? "mb-4" : ""}`}>
                  <SpanishCard
                    carta={info?.carta ?? null}
                    isFaceUp={revelada}
                    size="md"
                    highlighted={haSacado && !desempate.resuelto}
                    loserHighlight={esPerdedor}
                  />
                  {esPerdedor && (
                    <div className="absolute -bottom-3.5 left-1/2 -translate-x-1/2">
                      <PulsingDrinkBadge drinkCount={1} />
                    </div>
                  )}
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      <div className="mt-4 space-y-2.5">
        {desempate.resuelto ? (
          <>
            {desempate.mensajeResultado && (
              <div className="rounded-xl border border-[#EF233C] bg-[#0D131F]/90 px-3 py-2 text-center text-xs font-bold text-white">
                {desempate.mensajeResultado}
              </div>
            )}
            <button
              type="button"
              disabled={!permisos.puedoAccionar}
              onClick={onConfirmarFin}
              className="w-full rounded-2xl bg-[#FFB703] py-3 text-sm font-black uppercase tracking-wider text-[#0D131F] shadow-lg transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#2C3B57] disabled:text-slate-400"
            >
              {permisos.puedoAccionar ? "Continuar hacia El Barco" : "Esperando confirmación…"}
            </button>
          </>
        ) : (
          <button
            type="button"
            disabled={!permisos.debeSacarDesempate}
            onClick={() => onSacarCarta(miJugadorId)}
            className="w-full rounded-2xl bg-[#FFB703] py-3.5 text-sm font-black uppercase tracking-wider text-[#0D131F] shadow-lg transition active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#2C3B57] disabled:text-slate-400"
          >
            {permisos.debeSacarDesempate
              ? "SACAR CARTA"
              : "Esperando a los demás contrincantes…"}
          </button>
        )}
      </div>
    </section>
  );
};
