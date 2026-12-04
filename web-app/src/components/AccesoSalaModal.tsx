import React, { useState } from "react";
import {
  Anchor,
  BookOpen,
  Compass,
  Gamepad2,
  QrCode,
  Scale,
  Settings2,
  Smartphone,
  Sparkles,
  Tv,
  Users,
  Wifi,
} from "lucide-react";
import { obtenerUrlWsPorDefecto, type EstadoConexion } from "../hooks/useBarcoSocket";
import type { CartaDto, RolCliente } from "../types/protocol";
import { HAPTIC, leerCodigoSalaDeUrl, vibrarSeguro } from "../utils/haptics";
import type { ViewMode } from "../utils/viewMode";
import { SpanishCard, SuitGlyph } from "./SpanishCard";
import { ViewModeSelector } from "./ViewModeSelector";

interface AccesoSalaModalProps {
  estadoConexion: EstadoConexion;
  errorMensaje: string | null;
  viewMode: ViewMode;
  desdeUrlTv: boolean;
  onChangeViewMode: (mode: ViewMode) => void;
  onAbrirAyuda: () => void;
  onAbrirLegal: () => void;
  onCrearSala: (wsUrl: string, nombreHost: string, rol: RolCliente) => void;
  onUnirseSala: (
    wsUrl: string,
    codigoSala: string,
    nombreJugador: string,
    rol: RolCliente,
  ) => void;
}

const CARTAS_DECORATIVAS: CartaDto[] = [
  { id: "preview_oros_1", numero: 1, palo: "OROS" },
  { id: "preview_copas_12", numero: 12, palo: "COPAS" },
  { id: "preview_espadas_11", numero: 11, palo: "ESPADAS" },
  { id: "preview_bastos_10", numero: 10, palo: "BASTOS" },
];

export const AccesoSalaModal: React.FC<AccesoSalaModalProps> = ({
  estadoConexion,
  errorMensaje,
  viewMode,
  desdeUrlTv,
  onChangeViewMode,
  onAbrirAyuda,
  onAbrirLegal,
  onCrearSala,
  onUnirseSala,
}) => {
  const [codigoInvitacion] = useState<string | null>(() => leerCodigoSalaDeUrl());
  const [modo, setModo] = useState<"unirse" | "crear">(() =>
    desdeUrlTv && !codigoInvitacion ? "crear" : "unirse",
  );
  const [codigoSala, setCodigoSala] = useState<string>(() => codigoInvitacion ?? "");
  const [nombre, setNombre] = useState("");
  const [wsUrl, setWsUrl] = useState(obtenerUrlWsPorDefecto);
  const [mostrarAvanzado, setMostrarAvanzado] = useState(false);

  const conectando = estadoConexion === "conectando" || estadoConexion === "reconectando";
  const rolElegido: RolCliente = viewMode === "tv" ? "ESPECTADOR_TV" : "JUGADOR";
  const nombreEfectivo = nombre.trim() || (rolElegido === "ESPECTADOR_TV" ? "Smart TV" : "");
  const nombreValido = nombreEfectivo.length > 0;
  const codigoValido = codigoSala.length === 4;
  const urlValida = wsUrl.trim().startsWith("ws://") || wsUrl.trim().startsWith("wss://");
  const puedeEnviar = !conectando && nombreValido && urlValida && (modo === "crear" || codigoValido);

  const esFlujoRapidoQr = Boolean(codigoInvitacion) && !desdeUrlTv;

  const manejarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!puedeEnviar) return;
    vibrarSeguro(HAPTIC.tap);
    if (modo === "crear") {
      onCrearSala(wsUrl, nombreEfectivo, rolElegido);
    } else {
      onUnirseSala(wsUrl, codigoSala, nombreEfectivo, rolElegido);
    }
  };

  return (
    <div className="tavern-deck-bg flex min-h-[100dvh] w-full flex-col items-center justify-between overflow-x-hidden px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] sm:justify-center sm:py-10">
      <div className="tavern-lantern-glow" aria-hidden="true" />

      <div className="relative z-10 flex w-full max-w-lg flex-col items-center lg:max-w-5xl lg:flex-row lg:items-center lg:gap-10">
        {/* Identidad y abanico de baraja española de 40 cartas */}
        <div className="mb-5 flex flex-col items-center text-center lg:mb-0 lg:flex-1">
          <div className="relative mb-4 flex h-[112px] w-[224px] items-end justify-center sm:h-[128px] sm:w-[250px]">
            {CARTAS_DECORATIVAS.map((carta, idx) => {
              const rotaciones = ["-16deg", "-6deg", "6deg", "16deg"];
              const desplazamientosX = ["-54px", "-18px", "18px", "54px"];
              const desplazamientosY = ["12px", "2px", "2px", "12px"];
              return (
                <div
                  key={carta.id}
                  style={{
                    transform: `translate3d(${desplazamientosX[idx]}, ${desplazamientosY[idx]}, 0) rotate(${rotaciones[idx]})`,
                    zIndex: idx + 1,
                  }}
                  className="pointer-events-none absolute bottom-0 transition-transform duration-500"
                >
                  <SpanishCard carta={carta} isFaceUp size="sm" />
                </div>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB703]/35 bg-[#0C1320]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#FFD166]">
            <Compass className="h-3.5 w-3.5 text-[#FFB703]" />
            Taberna Náutica · 40 Cartas
          </div>

          <h1 className="mt-2.5 bg-gradient-to-b from-[#FFF3C4] via-[#FFD166] to-[#D98A00] bg-clip-text font-display text-4xl font-black tracking-[0.14em] text-transparent drop-shadow-[0_4px_18px_rgba(255,183,3,0.28)] sm:text-5xl">
            EL BARCO
          </h1>

          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-300/90 sm:text-sm">
            La Pirámide, Duelo de Desempate y las 4 Pruebas en tiempo real para hasta{" "}
            <span className="font-bold text-[#FFD166]">10 tripulantes</span> con multimazo
            automático.
          </p>

          <button
            type="button"
            onClick={() => {
              vibrarSeguro(HAPTIC.tap);
              onAbrirAyuda();
            }}
            className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#FFB703]/45 bg-[#0C1320]/90 px-3.5 py-1.5 text-xs font-extrabold text-[#FFD166] shadow transition hover:border-[#FFD166] hover:bg-[#131E32] active:scale-95"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#FFB703]" />
            ¿Cómo se juega?
          </button>

          <div className="mt-4 hidden items-center gap-2 lg:flex">
            {(["OROS", "COPAS", "ESPADAS", "BASTOS"] as const).map((palo) => (
              <div
                key={palo}
                className="flex items-center gap-1.5 rounded-full border border-[#283956] bg-[#0B1220]/80 px-2.5 py-1 text-[11px] font-semibold text-slate-300"
              >
                <SuitGlyph palo={palo} className="h-4 w-4" />
                <span>{palo[0] + palo.slice(1).toLowerCase()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tarjeta de acceso ergonómica */}
        <div className="tavern-panel animate-subtle-rise w-full max-w-lg rounded-3xl border border-[#FFB703]/30 p-5 backdrop-blur-md sm:p-6">
          {desdeUrlTv && (
            <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#FFB703]/55 bg-[#FFB703]/14 px-3.5 py-2.5 text-xs font-bold text-[#FFD166]">
              <Tv className="h-4 w-4 shrink-0 text-[#FFB703]" />
              <span>Modo Tablero Smart TV activado por URL (?view=tv).</span>
            </div>
          )}

          {/* Selector de acción: Unirse / Crear */}
          <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl border border-[#283956]/80 bg-[#070B13]/85 p-1">
            <button
              type="button"
              onClick={() => {
                vibrarSeguro(HAPTIC.tap);
                setModo("unirse");
              }}
              className={[
                "flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-xs font-extrabold transition-all",
                modo === "unirse"
                  ? "bg-gradient-to-b from-[#FFD166] to-[#F59E0B] text-[#070B13] shadow-[0_4px_14px_rgba(255,183,3,0.3)]"
                  : "text-slate-300 hover:text-white",
              ].join(" ")}
            >
              <Users className="h-4 w-4" />
              Unirse a sala
            </button>
            <button
              type="button"
              onClick={() => {
                vibrarSeguro(HAPTIC.tap);
                setModo("crear");
              }}
              className={[
                "flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-xs font-extrabold transition-all",
                modo === "crear"
                  ? "bg-gradient-to-b from-[#FFD166] to-[#F59E0B] text-[#070B13] shadow-[0_4px_14px_rgba(255,183,3,0.3)]"
                  : "text-slate-300 hover:text-white",
              ].join(" ")}
            >
              <Anchor className="h-4 w-4" />
              Crear sala
            </button>
          </div>

          <form onSubmit={manejarSubmit} className="space-y-4">
            {codigoInvitacion && modo === "unirse" && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#06D6A0]/55 bg-[#06D6A0]/12 px-3.5 py-2.5 text-xs font-bold text-[#6FFFE0]">
                <QrCode className="h-4 w-4 shrink-0 text-[#06D6A0]" />
                <span>
                  Invitación QR detectada: sala{" "}
                  <strong className="font-mono tracking-widest text-white">
                    {codigoInvitacion}
                  </strong>
                  . ¡Escribe tu nombre!
                </span>
              </div>
            )}

            {modo === "unirse" && (
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="codigo-sala-input"
                    className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-200/85"
                  >
                    Código de sala (4 letras)
                  </label>
                  <span className="font-mono text-[10px] font-bold text-slate-400">
                    {codigoSala.length}/4
                  </span>
                </div>
                <input
                  id="codigo-sala-input"
                  type="text"
                  inputMode="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={4}
                  placeholder="BARC"
                  value={codigoSala}
                  onChange={(e) =>
                    setCodigoSala(
                      e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4),
                    )
                  }
                  className="w-full rounded-2xl border border-[#2C3F60] bg-[#070B13]/90 px-4 py-3.5 text-center font-mono text-2xl font-black tracking-[0.55em] text-[#FFD166] placeholder:tracking-[0.4em] placeholder:text-slate-600 focus:border-[#FFB703] focus:outline-none focus:ring-2 focus:ring-[#FFB703]/25"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="nombre-jugador-input"
                className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-200/85"
              >
                {viewMode === "tv"
                  ? "Etiqueta de la Smart TV (opcional)"
                  : "Tu apodo en cubierta"}
              </label>
              <input
                id="nombre-jugador-input"
                type="text"
                autoComplete="nickname"
                maxLength={18}
                placeholder={viewMode === "tv" ? "Smart TV (por defecto)" : "Ej. Capitán Ana"}
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="min-h-[48px] w-full rounded-2xl border border-[#2C3F60] bg-[#070B13]/90 px-4 py-3 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-[#FFB703] focus:outline-none focus:ring-2 focus:ring-[#FFB703]/25"
              />
              {viewMode === "tv" && (
                <p className="mt-1.5 text-[11px] font-medium text-amber-200/80">
                  Entrarás como pantalla espectadora (máx. 1 por sala): no recibirás cartas,
                  tragos ni turnos de juego.
                </p>
              )}
            </div>

            {/* Selector visual "¿Cómo vas a jugar?" — compacto y no intrusivo si viene por QR ?room=XXXX */}
            {esFlujoRapidoQr ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#253552] bg-[#070B13]/75 px-3 py-2">
                <span className="text-[11px] font-bold text-slate-300">
                  Modo de juego en móvil:
                </span>
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      vibrarSeguro(HAPTIC.tap);
                      onChangeViewMode("standard");
                    }}
                    className={[
                      "inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition",
                      viewMode === "standard"
                        ? "bg-[#FFB703] text-[#070B13]"
                        : "bg-[#111A2B] text-slate-300 hover:text-white",
                    ].join(" ")}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Estándar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      vibrarSeguro(HAPTIC.tap);
                      onChangeViewMode("controller");
                    }}
                    className={[
                      "inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition",
                      viewMode === "controller"
                        ? "bg-[#FFB703] text-[#070B13]"
                        : "bg-[#111A2B] text-slate-300 hover:text-white",
                    ].join(" ")}
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    Mando
                  </button>
                </div>
              </div>
            ) : (
              <ViewModeSelector
                viewMode={viewMode}
                onChange={onChangeViewMode}
                variant="cards"
              />
            )}

            <div>
              <button
                type="button"
                onClick={() => setMostrarAvanzado((v) => !v)}
                className="inline-flex items-center gap-1.5 py-1 text-[11px] font-semibold text-slate-400 transition hover:text-[#FFD166]"
              >
                <Settings2 className="h-3.5 w-3.5" />
                {mostrarAvanzado ? "Ocultar servidor WebSocket" : "Servidor WebSocket"}
              </button>

              {mostrarAvanzado && (
                <div className="mt-2 rounded-2xl border border-[#283956] bg-[#070B13]/75 p-3">
                  <label
                    htmlFor="ws-url-input"
                    className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-slate-300"
                  >
                    <Wifi className="h-3.5 w-3.5 text-[#FFB703]" />
                    URL WebSocket (LAN / Servidor)
                  </label>
                  <input
                    id="ws-url-input"
                    type="url"
                    value={wsUrl}
                    onChange={(e) => setWsUrl(e.target.value)}
                    className="w-full rounded-xl border border-[#283956] bg-[#0C1320] px-3 py-2 font-mono text-xs text-slate-200 focus:border-[#FFB703] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {errorMensaje && (
              <div
                role="alert"
                className="rounded-2xl border border-[#EF233C]/70 bg-[#EF233C]/15 px-3.5 py-2.5 text-xs font-semibold text-rose-100"
              >
                {errorMensaje}
              </div>
            )}

            <button
              type="submit"
              disabled={!puedeEnviar}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-5 py-3.5 text-sm font-black uppercase tracking-[0.14em] text-[#070B13] shadow-[0_10px_28px_-6px_rgba(255,183,3,0.55)] transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-none disabled:bg-[#1E2B42] disabled:text-slate-500 disabled:shadow-none"
            >
              <Sparkles className="h-4 w-4" />
              {conectando
                ? "Conectando a la mesa…"
                : modo === "crear"
                  ? "Crear sala y subir a bordo"
                  : "Entrar a la sala"}
            </button>
          </form>
        </div>
      </div>

      <footer className="relative z-10 mt-5 flex flex-col items-center gap-1.5 text-center text-[11px] font-medium text-slate-400/80">
        <p>Baraja española de 40 cartas · 1–7, Sota (10), Caballo (11), Rey (12)</p>
        <button
          type="button"
          onClick={() => {
            vibrarSeguro(HAPTIC.tap);
            onAbrirLegal();
          }}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-400 underline decoration-slate-500/50 underline-offset-4 transition hover:text-[#FFD166] hover:decoration-[#FFB703]"
        >
          <Scale className="h-3 w-3" />
          Legal · Privacidad · Cookies
        </button>
      </footer>
    </div>
  );
};
