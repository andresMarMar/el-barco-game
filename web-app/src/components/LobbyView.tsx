import React, { useEffect, useState } from "react";
import {
  Anchor,
  BookOpen,
  Check,
  Copy,
  Crown,
  Layers,
  Link2,
  QrCode,
  Scale,
  Share2,
  Tv,
  Users,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import {
  esJugadorEspectadorTv,
  type JugadorRemotoDto,
  type PermisosClienteDto,
} from "../types/protocol";
import { PALOS_ORDEN, calcularInfoMultimazo } from "../utils/barajaEspanola";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";
import type { ViewMode } from "../utils/viewMode";
import { AdBannerSlot } from "./ads/AdBannerSlot";
import { SuitGlyph } from "./SpanishCard";
import { ViewModeSelector } from "./ViewModeSelector";

interface LobbyViewProps {
  codigoSala: string;
  enlaceInvitacion: string;
  jugadores: JugadorRemotoDto[];
  miJugadorId: string;
  esHost: boolean;
  soyEspectadorTv: boolean;
  smartTvOcupadaPorOtro: boolean;
  permisos: PermisosClienteDto;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  onAbrirAyuda: () => void;
  onAbrirLegal: () => void;
  onIniciarPartida: (cartasPorJugador: number) => void;
}

const MAX_JUGADORES = 10;

export const LobbyView: React.FC<LobbyViewProps> = ({
  codigoSala,
  enlaceInvitacion,
  jugadores,
  miJugadorId,
  esHost,
  soyEspectadorTv,
  smartTvOcupadaPorOtro,
  permisos,
  viewMode,
  onChangeViewMode,
  onAbrirAyuda,
  onAbrirLegal,
  onIniciarPartida,
}) => {
  const [cartasPorJugador, setCartasPorJugador] = useState<4 | 5>(4);
  const [codigoCopiado, setCodigoCopiado] = useState(false);
  const [enlaceCopiado, setEnlaceCopiado] = useState(false);
  const [esPantallaGrande, setEsPantallaGrande] = useState<boolean>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(min-width: 768px)").matches
      : false,
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia("(min-width: 768px)");
    const onChange = (e: MediaQueryListEvent) => setEsPantallaGrande(e.matches);
    setEsPantallaGrande(mql.matches);
    mql.addEventListener?.("change", onChange);
    return () => mql.removeEventListener?.("change", onChange);
  }, []);

  const jugadoresActivos = jugadores.filter((j) => !esJugadorEspectadorTv(j));
  const espectadorTv = jugadores.find((j) => esJugadorEspectadorTv(j) && j.conectado) ?? null;
  const hostActivo = jugadoresActivos.find((j) => j.esHost) ?? null;

  const infoMultimazo = calcularInfoMultimazo(jugadoresActivos.length, cartasPorJugador);
  const letrasCodigo = codigoSala.split("");
  const esTv = soyEspectadorTv || viewMode === "tv";
  const puedeCompartirNativo =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copiarCodigo = async () => {
    vibrarSeguro(HAPTIC.tap);
    try {
      await navigator.clipboard.writeText(codigoSala);
      setCodigoCopiado(true);
      window.setTimeout(() => setCodigoCopiado(false), 1800);
    } catch {
      // El código es completamente visible para copiar manualmente.
    }
  };

  const copiarEnlace = async () => {
    vibrarSeguro(HAPTIC.tap);
    try {
      await navigator.clipboard.writeText(enlaceInvitacion);
      setEnlaceCopiado(true);
      window.setTimeout(() => setEnlaceCopiado(false), 1800);
    } catch {
      // Clipboard no disponible en contextos HTTP inseguros.
    }
  };

  const compartirInvitacion = async () => {
    if (!puedeCompartirNativo) return;
    vibrarSeguro(HAPTIC.tap);
    try {
      await navigator.share({
        title: `El Barco · Sala ${codigoSala}`,
        text: `Únete a mi partida de El Barco con el código ${codigoSala}`,
        url: enlaceInvitacion,
      });
    } catch {
      // El usuario canceló el menú de compartir.
    }
  };

  return (
    <div className="animate-subtle-rise space-y-4">
      <div
        className={[
          "grid grid-cols-1 gap-4",
          esTv ? "lg:grid-cols-[0.95fr_1.25fr] lg:gap-6" : "lg:grid-cols-[1.05fr_0.95fr]",
        ].join(" ")}
      >
        {/* Columna izquierda: Código de 4 letras y QR de unión rápida */}
        <section
          className={[
            "tavern-panel flex flex-col items-center rounded-3xl border border-[#FFB703]/35 text-center",
            esTv ? "justify-center p-6 lg:p-8" : "p-5",
          ].join(" ")}
        >
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB703]/30 bg-[#FFB703]/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FFD166]">
            {esTv ? <Tv className="h-3.5 w-3.5" /> : <QrCode className="h-3.5 w-3.5" />}
            {esTv
              ? "Tablero Smart TV · Espectador (1/1)"
              : "Sala de espera · Invitación rápida"}
          </div>

          <h2
            className={[
              "mt-2 font-display font-black tracking-wide text-[#FFF1C2]",
              esTv ? "text-3xl lg:text-4xl" : "text-2xl",
            ].join(" ")}
          >
            Sube a la tripulación
          </h2>
          <p className={`mt-1 max-w-sm text-slate-300 ${esTv ? "text-sm" : "text-xs"}`}>
            Escanea el código QR o entra con las 4 letras usando{" "}
            <code className="rounded bg-[#070B13] px-1.5 py-0.5 font-mono text-[11px] text-[#FFD166]">
              ?room={codigoSala}
            </code>
          </p>

          {/* Placa de código de 4 letras */}
          <div className="mt-4 flex items-center gap-2 sm:gap-2.5">
            {letrasCodigo.map((letra, i) => (
              <span
                key={`${letra}-${i}`}
                className={[
                  "flex items-center justify-center rounded-2xl border border-[#FFB703]/60 bg-[#070B13] font-mono font-black text-[#FFD166] shadow-[inset_0_1px_0_rgba(255,215,128,0.22)]",
                  esTv
                    ? "h-16 w-14 text-4xl lg:h-20 lg:w-16 lg:text-5xl"
                    : "h-12 w-11 text-2xl sm:h-14 sm:w-12 sm:text-3xl",
                ].join(" ")}
              >
                {letra}
              </span>
            ))}
          </div>

          {/* Tarjeta QR */}
          <div className="tavern-panel-deep mt-4 flex w-full flex-col items-center gap-3 rounded-2xl border border-[#FFB703]/25 p-4">
            <div className="rounded-2xl border-4 border-[#FFD166]/80 bg-white p-3 shadow-[0_10px_30px_rgba(0,0,0,0.6)]">
              <QRCodeSVG
                value={enlaceInvitacion}
                size={esTv ? 224 : 164}
                bgColor="#FFFFFF"
                fgColor="#070B13"
                level="M"
              />
            </div>

            <p className="max-w-full truncate font-mono text-[10px] text-slate-400">
              {enlaceInvitacion}
            </p>

            <div className="flex w-full flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={copiarCodigo}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#FFB703]/45 bg-[#121C2E] px-3 py-2 text-xs font-extrabold text-[#FFD166] transition active:scale-95"
              >
                {codigoCopiado ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#06D6A0]" /> Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Código
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={copiarEnlace}
                className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#FFB703]/45 bg-[#121C2E] px-3 py-2 text-xs font-extrabold text-[#FFD166] transition active:scale-95"
              >
                {enlaceCopiado ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#06D6A0]" /> Enlace listo
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" /> Enlace
                  </>
                )}
              </button>

              {puedeCompartirNativo && (
                <button
                  type="button"
                  onClick={compartirInvitacion}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#06D6A0]/45 bg-[#06D6A0]/15 px-3 py-2 text-xs font-extrabold text-[#6FFFE0] transition active:scale-95"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Compartir
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              vibrarSeguro(HAPTIC.tap);
              onAbrirAyuda();
            }}
            className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#FFB703]/45 bg-[#0C1320]/90 px-3.5 py-1.5 text-xs font-extrabold text-[#FFD166] transition hover:border-[#FFD166] active:scale-95"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#FFB703]" />
            ¿Cómo se juega?
          </button>
        </section>

        {/* Columna derecha: Jugadores activos (hasta 10) + Smart TV + Multimazo + Selector */}
        <div className="flex flex-col gap-4">
          {/* Tripulación activa (excluye Smart TV del cupo de 10 jugadores) */}
          <section className="tavern-panel rounded-3xl border border-[#283956] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#FFB703]" />
                <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#FFD166]">
                  Jugadores activos
                </h3>
              </div>
              <span className="rounded-full border border-[#FFB703]/40 bg-[#070B13] px-2.5 py-0.5 font-mono text-xs font-black text-[#FFD166] tabular-nums">
                {jugadoresActivos.length} / {MAX_JUGADORES}
              </span>
            </div>

            {/* 10 marcadores visuales de aforo */}
            <div className="mt-3 grid grid-cols-10 gap-1" aria-hidden="true">
              {Array.from({ length: MAX_JUGADORES }).map((_, idx) => {
                const j = jugadoresActivos[idx];
                return (
                  <span
                    key={idx}
                    className={[
                      "h-1.5 rounded-full transition-colors",
                      !j
                        ? "bg-[#1C2840]"
                        : j.conectado
                          ? "bg-[#06D6A0]"
                          : "bg-[#EF233C]/70",
                    ].join(" ")}
                  />
                );
              })}
            </div>

            {/* Estado de Smart TV conectada (espectador, máx. 1) */}
            {espectadorTv && (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[#FFB703]/45 bg-[#FFB703]/10 px-3 py-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-2 font-extrabold text-[#FFD166]">
                  <Tv className="h-4 w-4 shrink-0 text-[#FFB703]" />
                  <span className="truncate">
                    {espectadorTv.nombre}
                    {espectadorTv.id === miJugadorId ? " (Esta pantalla)" : ""}
                  </span>
                </span>
                <span className="shrink-0 rounded-full border border-[#FFB703]/40 bg-[#070B13]/85 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FFD166]">
                  Espectador TV · 1/1
                </span>
              </div>
            )}

            {jugadoresActivos.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-[#283956] bg-[#070B13]/60 px-3 py-4 text-center text-xs text-slate-400">
                Aún no hay jugadores activos. Escanead el QR desde al menos 2 móviles para comenzar.
              </p>
            ) : (
              <div className={`mt-3 grid gap-2 ${esTv ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"}`}>
                {jugadoresActivos.map((j) => {
                  const esYo = j.id === miJugadorId;
                  const inicial = j.nombre.trim().charAt(0).toUpperCase() || "?";
                  return (
                    <div
                      key={j.id}
                      className={[
                        "flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5",
                        esYo
                          ? "border-[#FFB703]/45 bg-[#FFB703]/10"
                          : "border-[#23324D] bg-[#070B13]/80",
                      ].join(" ")}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={[
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black",
                            j.esHost
                              ? "bg-gradient-to-br from-[#FFD166] to-[#E59A00] text-[#070B13]"
                              : "border border-[#2C3F60] bg-[#131E32] text-amber-100",
                          ].join(" ")}
                        >
                          {j.esHost ? <Crown className="h-4 w-4" /> : inicial}
                        </span>
                        <div className="min-w-0">
                          <p className={`truncate font-bold text-white ${esTv ? "text-base" : "text-sm"}`}>
                            {j.nombre}
                            {esYo && !esTv && (
                              <span className="ml-1.5 rounded bg-[#FFB703]/20 px-1.5 py-0.5 text-[10px] font-extrabold text-[#FFD166]">
                                Tú
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-400">
                            {j.esHost ? "Capitán anfitrión" : "Jugador activo"}
                          </p>
                        </div>
                      </div>

                      <span
                        className={[
                          "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold",
                          j.conectado
                            ? "bg-[#06D6A0]/15 text-[#06D6A0]"
                            : "bg-[#EF233C]/15 text-[#FB7185]",
                        ].join(" ")}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            j.conectado ? "bg-[#06D6A0]" : "bg-[#EF233C]"
                          }`}
                        />
                        {j.conectado ? "Listo" : "Sin red"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Panel Multimazo y Baraja Española de 40 cartas */}
          <section className="tavern-panel rounded-3xl border border-[#283956] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#FFB703]" />
                <h3 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#FFD166]">
                  Baraja 40 · Multimazo
                </h3>
              </div>
              <span
                className={[
                  "rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider",
                  infoMultimazo.esMultimazo
                    ? "border border-[#FFB703]/55 bg-[#FFB703]/15 text-[#FFD166]"
                    : "border border-[#06D6A0]/40 bg-[#06D6A0]/15 text-[#06D6A0]",
                ].join(" ")}
              >
                {infoMultimazo.esMultimazo
                  ? `Multimazo ×${infoMultimazo.mazos}`
                  : "1 mazo clásico"}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#23324D] bg-[#070B13]/80 px-3 py-2.5">
              <div>
                <p className="text-xs font-bold text-white">
                  {infoMultimazo.totalCartas} cartas españolas en juego
                </p>
                <p className="text-[11px] text-slate-400">
                  15 en Pirámide · {jugadoresActivos.length}×{cartasPorJugador} en manos · reserva de{" "}
                  {infoMultimazo.reservaInicial}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {PALOS_ORDEN.map((palo) => (
                  <SuitGlyph key={palo} palo={palo} className="h-5 w-5" />
                ))}
              </div>
            </div>

            {esHost && !soyEspectadorTv && (
              <div className="mt-3">
                <p className="mb-1.5 text-[11px] font-bold text-slate-300">
                  Cartas privadas por jugador
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {([4, 5] as const).map((cantidad) => {
                    const seleccionado = cartasPorJugador === cantidad;
                    return (
                      <button
                        key={cantidad}
                        type="button"
                        onClick={() => {
                          vibrarSeguro(HAPTIC.tap);
                          setCartasPorJugador(cantidad);
                        }}
                        className={[
                          "min-h-[42px] rounded-xl border px-3 py-2 text-xs font-extrabold transition",
                          seleccionado
                            ? "border-[#FFB703] bg-[#FFB703]/15 text-[#FFD166]"
                            : "border-[#283956] bg-[#070B13]/75 text-slate-300 hover:border-[#3A527A]",
                        ].join(" ")}
                      >
                        {cantidad} cartas {cantidad === 4 ? "(Clásico)" : "(Intenso)"}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Selector de modo de pantalla en Lobby (Smart TV bloqueada si ya hay una ocupada) */}
          <section className="tavern-panel rounded-3xl border border-[#283956] p-4 sm:p-5">
            <ViewModeSelector
              viewMode={viewMode}
              onChange={onChangeViewMode}
              variant="cards"
              allowTv
              tvDisabled={smartTvOcupadaPorOtro}
              tvDisabledReason="Ya hay una Smart TV activa en esta sala (máx. 1)"
            />
          </section>
        </div>
      </div>

      {/* Acción principal en zona ergonómica inferior */}
      <div className="pt-1">
        {soyEspectadorTv ? (
          <div className="tavern-panel flex min-h-[54px] items-center justify-center gap-2 rounded-2xl border border-[#FFB703]/45 px-4 py-3 text-center text-xs font-bold text-[#FFD166] sm:text-sm">
            <Tv className="h-4 w-4 shrink-0 text-[#FFB703]" />
            {hostActivo ? (
              <span>
                Modo espectador Smart TV · Esperando a que{" "}
                <strong className="text-white">{hostActivo.nombre}</strong> inicie la partida desde
                su móvil…
              </span>
            ) : (
              <span>
                Modo espectador Smart TV · El primer jugador en escanear el QR será el capitán
                anfitrión.
              </span>
            )}
          </div>
        ) : esHost ? (
          <button
            type="button"
            disabled={!permisos.puedoAccionar}
            onClick={() => {
              vibrarSeguro(HAPTIC.success);
              onIniciarPartida(cartasPorJugador);
            }}
            className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-5 py-3.5 text-sm font-black uppercase tracking-[0.14em] text-[#070B13] shadow-[0_12px_30px_-6px_rgba(255,183,3,0.55)] transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1E2B42] disabled:text-slate-400 disabled:shadow-none"
          >
            <Anchor className="h-5 w-5" />
            {jugadoresActivos.length < 2
              ? "Esperando al menos 2 jugadores activos…"
              : `Zarpar partida (${cartasPorJugador} cartas · ${infoMultimazo.mazos} ${
                  infoMultimazo.mazos === 1 ? "mazo" : "mazos"
                })`}
          </button>
        ) : (
          <div className="tavern-panel flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#FFB703]/30 px-4 py-3 text-center text-xs font-bold text-[#FFD166]">
            <Anchor className="h-4 w-4 text-[#FFB703]" />
            Esperando a que {hostActivo?.nombre ?? "el capitán"} inicie la partida…
          </div>
        )}
      </div>
      {/* Slot publicitario inferior no invasivo (solo en Lobby; nunca en juego activo) */}
      <AdBannerSlot
        slotType={esPantallaGrande ? "leaderboard" : "banner-mobile"}
        className="pt-1"
      />

      {/* Acceso discreto a información legal sin saturar la vista */}
      <div className="flex justify-center pt-0.5">
        <button
          type="button"
          onClick={() => {
            vibrarSeguro(HAPTIC.tap);
            onAbrirLegal();
          }}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-400 underline decoration-slate-500/45 underline-offset-4 transition hover:text-[#FFD166] hover:decoration-[#FFB703]"
        >
          <Scale className="h-3 w-3" />
          Aviso legal, Privacidad y Cookies
        </button>
      </div>
    </div>
  );
};
