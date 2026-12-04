import React from "react";
import { Anchor, BarChart3, Crown, Tv } from "lucide-react";
import {
  esJugadorEspectadorTv,
  type FaseSala,
  type JugadorRemotoDto,
} from "../types/protocol";

interface PlayerStatsBoardProps {
  jugadores: JugadorRemotoDto[];
  miJugadorId: string;
  jugadorActivoId: string | null;
  jugadorEnBarcoId?: string | null;
  tragosPendientesPorJugador?: Record<string, number>;
  fase: FaseSala;
  esTv?: boolean;
  variant: "strip" | "sidebar";
  className?: string;
}

export const PlayerStatsBoard: React.FC<PlayerStatsBoardProps> = ({
  jugadores,
  miJugadorId,
  jugadorActivoId,
  jugadorEnBarcoId = null,
  tragosPendientesPorJugador = {},
  fase,
  esTv = false,
  variant,
  className = "",
}) => {
  // Excluye estrictamente a cualquier cliente Smart TV / espectador de las estadísticas de juego
  const jugadoresActivos = jugadores.filter((j) => !esJugadorEspectadorTv(j));
  const smartTvActiva = jugadores.find((j) => esJugadorEspectadorTv(j) && j.conectado) ?? null;

  const totalTragosMesa = jugadoresActivos.reduce((acc, j) => acc + j.tragosTotales, 0);
  const maxCartasEnPiramide =
    fase === "PIRAMIDE" && jugadoresActivos.length > 0
      ? Math.max(...jugadoresActivos.map((j) => j.cantidadCartasMano))
      : 0;

  if (variant === "strip") {
    return (
      <div
        aria-label="Marcador compacto de jugadores"
        className={[
          "no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5",
          className,
        ].join(" ")}
      >
        {esTv && (
          <span className="inline-flex shrink-0 items-center rounded-xl border border-[#FFB703]/35 bg-[#0C1320] px-2.5 py-1 font-mono text-[11px] font-black text-[#FFD166] tabular-nums">
            {jugadoresActivos.length}/10
          </span>
        )}

        {smartTvActiva && !esTv && (
          <span
            title={`Pantalla espectadora activa: ${smartTvActiva.nombre}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#FFB703]/45 bg-[#FFB703]/12 px-2 py-1 text-[10px] font-extrabold text-[#FFD166]"
          >
            <Tv className="h-3 w-3 text-[#FFB703]" />
            TV
          </span>
        )}

        {jugadoresActivos.map((j) => {
          const activo = j.id === jugadorActivoId;
          const esYo = j.id === miJugadorId;
          const enBarco = Boolean(
            jugadorEnBarcoId && j.id === jugadorEnBarcoId && fase.startsWith("BARCO_PASO_"),
          );

          return (
            <div
              key={j.id}
              className={[
                "inline-flex shrink-0 items-center gap-1.5 rounded-xl border font-bold transition-colors",
                esTv ? "px-3 py-1.5 text-xs" : "px-2.5 py-1 text-[11px]",
                activo
                  ? "border-[#FFB703] bg-gradient-to-b from-[#FFD166] to-[#F59E0B] text-[#070B13] shadow"
                  : enBarco
                    ? "border-[#EF233C]/75 bg-[#2A0E17] text-rose-50"
                    : esYo && !esTv
                      ? "border-[#FFB703]/45 bg-[#162238] text-amber-50"
                      : "border-[#23324D] bg-[#0E1627] text-slate-200",
                !j.conectado ? "opacity-45" : "",
              ].join(" ")}
            >
              {j.esHost && <Crown className="h-3 w-3 shrink-0" />}
              {enBarco && !j.esHost && <Anchor className="h-3 w-3 shrink-0" />}

              <span className={esTv ? "max-w-[140px] truncate" : "max-w-[88px] truncate"}>
                {j.nombre}
                {esYo && !esTv ? " (Tú)" : ""}
              </span>

              <span
                title={`${j.cantidadCartasMano} cartas en mano`}
                className={[
                  "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black tabular-nums",
                  activo
                    ? "bg-[#070B13]/15 text-[#070B13]"
                    : "bg-[#19263D] text-amber-100",
                ].join(" ")}
              >
                <span aria-hidden="true">🃏</span>
                {j.cantidadCartasMano}c
              </span>

              <span
                title={`${j.tragosTotales} tragos acumulados`}
                className={[
                  "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-black tabular-nums",
                  j.tragosTotales > 0
                    ? activo
                      ? "bg-[#070B13]/20 text-[#070B13]"
                      : "bg-[#EF233C]/28 text-[#FDA4AF]"
                    : activo
                      ? "bg-[#070B13]/15 text-[#070B13]/80"
                      : "bg-[#1A263D] text-slate-400",
                ].join(" ")}
              >
                <span aria-hidden="true">🍺</span>
                {j.tragosTotales}t
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  // Variante "sidebar" optimizada para pantallas grandes / Smart TV (>= 1024px, legible a 3 metros)
  return (
    <section
      aria-label="Marcador de estadísticas de jugadores"
      className={[
        "tavern-panel rounded-3xl border border-[#FFB703]/35 p-4 xl:p-5",
        className,
      ].join(" ")}
    >
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#FFB703]" />
          <h2
            className={[
              "font-display font-black uppercase tracking-[0.12em] text-[#FFD166]",
              esTv ? "text-sm xl:text-base" : "text-xs xl:text-sm",
            ].join(" ")}
          >
            Marcador en vivo
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="rounded-full border border-[#FFB703]/40 bg-[#070B13] px-2.5 py-0.5 font-mono text-xs font-black text-[#FFD166] tabular-nums">
            {jugadoresActivos.length}/10
          </span>
          <span
            title="Total de tragos acumulados en la mesa"
            className="rounded-full border border-[#EF233C]/45 bg-[#EF233C]/15 px-2.5 py-0.5 font-mono text-xs font-black text-rose-200 tabular-nums"
          >
            🍺 {totalTragosMesa}t
          </span>
        </div>
      </div>

      {jugadoresActivos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#283956] bg-[#070B13]/65 px-3 py-4 text-center text-xs text-slate-400">
          Esperando jugadores activos…
        </p>
      ) : (
        <ul className="space-y-2.5">
          {jugadoresActivos.map((j) => {
            const activo = j.id === jugadorActivoId;
            const esYo = j.id === miJugadorId;
            const enBarco = Boolean(
              jugadorEnBarcoId && j.id === jugadorEnBarcoId && fase.startsWith("BARCO_PASO_"),
            );
            const tragosPorRepartir = tragosPendientesPorJugador[j.id] ?? 0;
            const riesgoBarco =
              fase === "PIRAMIDE" &&
              maxCartasEnPiramide > 0 &&
              j.cantidadCartasMano === maxCartasEnPiramide;
            const inicial = j.nombre.trim().charAt(0).toUpperCase() || "?";

            return (
              <li
                key={j.id}
                className={[
                  "flex items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 transition-colors",
                  enBarco
                    ? "border-[#EF233C]/85 bg-gradient-to-r from-[#EF233C]/20 to-[#140B12]/90 shadow-[0_0_20px_-8px_rgba(239,35,60,0.55)]"
                    : activo
                      ? "border-[#FFB703]/80 bg-gradient-to-r from-[#FFB703]/18 to-[#0E1627]/95 shadow-[0_0_18px_-8px_rgba(255,183,3,0.45)]"
                      : esYo && !esTv
                        ? "border-[#FFB703]/40 bg-[#142036]/90"
                        : "border-[#22314C] bg-[#080E1B]/90",
                  !j.conectado ? "opacity-50" : "",
                ].join(" ")}
              >
                {/* Identidad del jugador */}
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={[
                      "flex shrink-0 items-center justify-center rounded-xl font-black",
                      esTv ? "h-10 w-10 text-sm" : "h-9 w-9 text-xs",
                      enBarco
                        ? "bg-gradient-to-br from-[#F43F5E] to-[#B91C1C] text-white"
                        : j.esHost
                          ? "bg-gradient-to-br from-[#FFD166] to-[#E59A00] text-[#070B13]"
                          : "border border-[#2C3F60] bg-[#131E32] text-amber-100",
                    ].join(" ")}
                  >
                    {enBarco ? (
                      <Anchor className="h-4 w-4" />
                    ) : j.esHost ? (
                      <Crown className="h-4 w-4" />
                    ) : (
                      inicial
                    )}
                  </span>

                  <div className="min-w-0">
                    <p
                      className={[
                        "truncate font-black leading-tight text-white",
                        esTv ? "text-base xl:text-lg" : "text-sm xl:text-base",
                      ].join(" ")}
                    >
                      {j.nombre}
                      {esYo && !esTv && (
                        <span className="ml-1.5 rounded bg-[#FFB703]/20 px-1.5 py-0.5 text-[10px] font-extrabold text-[#FFD166]">
                          Tú
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] font-bold text-slate-400">
                      {!j.conectado
                        ? "Desconectado"
                        : enBarco
                          ? "En El Barco"
                          : tragosPorRepartir > 0
                            ? `Reparte ${tragosPorRepartir}t`
                            : activo
                              ? "Turno activo"
                              : j.esHost
                                ? "Capitán"
                                : "Jugador"}
                    </p>
                  </div>
                </div>

                {/* Badges visuales de cartas restantes y tragos acumulados */}
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    title={`${j.cantidadCartasMano} cartas restantes en mano`}
                    className={[
                      "inline-flex items-center gap-1 rounded-xl border px-2 py-1 font-mono font-black tabular-nums",
                      esTv ? "text-sm xl:text-base" : "text-xs xl:text-sm",
                      riesgoBarco
                        ? "border-[#FFB703]/70 bg-[#FFB703]/16 text-[#FFF1C2]"
                        : "border-[#2A3C5C] bg-[#111B2E] text-amber-50",
                    ].join(" ")}
                  >
                    <span aria-hidden="true">🃏</span>
                    {j.cantidadCartasMano}c
                  </span>

                  <span
                    title={`${j.tragosTotales} tragos acumulados`}
                    className={[
                      "inline-flex items-center gap-1 rounded-xl border px-2 py-1 font-mono font-black tabular-nums",
                      esTv ? "text-sm xl:text-base" : "text-xs xl:text-sm",
                      j.tragosTotales > 0
                        ? "border-[#EF233C]/70 bg-[#EF233C]/22 text-rose-100"
                        : "border-[#23324D] bg-[#0D1626] text-slate-400",
                    ].join(" ")}
                  >
                    <span aria-hidden="true">🍺</span>
                    {j.tragosTotales}t
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-[#23324D]/80 pt-2.5 text-[10px] font-bold text-slate-400">
        <span>🃏 Cartas en mano</span>
        <span>🍺 Tragos acumulados</span>
      </div>
    </section>
  );
};
