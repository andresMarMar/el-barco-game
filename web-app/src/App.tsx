import React, { useEffect, useRef, useState } from "react";
import {
  Anchor,
  Check,
  Copy,
  Crown,
  LogOut,
  RefreshCw,
  Trophy,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AccesoSalaModal } from "./components/AccesoSalaModal";
import { ArenaDesempate } from "./components/ArenaDesempate";
import { BarcoTrialBoard } from "./components/BarcoTrialBoard";
import { LobbyView } from "./components/LobbyView";
import { ManoPrivadaDock } from "./components/ManoPrivadaDock";
import { PiramideBoard } from "./components/PiramideBoard";
import { PulsingDrinkBadge } from "./components/PulsingDrinkBadge";
import { SpanishCard } from "./components/SpanishCard";
import { useBarcoSocket } from "./hooks/useBarcoSocket";
import type { FaseSala } from "./types/protocol";
import { HAPTIC, construirEnlaceInvitacion, vibrarSeguro } from "./utils/haptics";

function etiquetaFase(fase: FaseSala): string {
  switch (fase) {
    case "SIN_INICIAR":
      return "Sala de espera";
    case "PIRAMIDE":
      return "La Pirámide";
    case "DESEMPATE":
      return "Desempate";
    case "BARCO_PASO_1_PAR_IMPAR":
      return "Barco · 1/4";
    case "BARCO_PASO_2_ARRIBA_ABAJO":
      return "Barco · 2/4";
    case "BARCO_PASO_3_DENTRO_FUERA":
      return "Barco · 3/4";
    case "BARCO_PASO_4_PALO":
      return "Barco · 4/4";
    case "FINALIZADO":
      return "Ronda finalizada";
  }
}

export const App: React.FC = () => {
  const {
    estadoConexion,
    intentoReconexion,
    estadoSala,
    errorMensaje,
    crearSala,
    unirseSala,
    salirSala,
    iniciarPartida,
    destaparCartaPiramide,
    descartarCartas,
    repartirTragos,
    sacarCartaDesempate,
    confirmarFinDesempate,
    responderBarco,
    limpiarError,
  } = useBarcoSocket();

  const [copiado, setCopiado] = useState(false);
  const [cartasNuevaRonda, setCartasNuevaRonda] = useState<4 | 5>(4);

  const prevTragosRef = useRef<number | null>(null);
  const prevDebeSacarRef = useRef<boolean>(false);
  const prevPerdedorResueltoRef = useRef<boolean>(false);

  // Feedback háptico seguro al recibir tragos o al activarse tu turno de desempate
  useEffect(() => {
    if (!estadoSala) {
      prevTragosRef.current = null;
      prevDebeSacarRef.current = false;
      prevPerdedorResueltoRef.current = false;
      return;
    }

    const yo = estadoSala.jugadores.find((j) => j.id === estadoSala.miJugadorId);
    const misTragos = yo?.tragosTotales ?? 0;
    const debeSacarAhora = estadoSala.permisosCliente.debeSacarDesempate;
    const perdiDesempateAhora = Boolean(
      estadoSala.desempate?.resuelto && estadoSala.desempate.perdedorId === estadoSala.miJugadorId,
    );

    const recibiTragos = prevTragosRef.current !== null && misTragos > prevTragosRef.current;
    const turnoDesempateActivado = !prevDebeSacarRef.current && debeSacarAhora;
    const acaboDePerderDesempate = !prevPerdedorResueltoRef.current && perdiDesempateAhora;

    if (recibiTragos || turnoDesempateActivado || acaboDePerderDesempate) {
      vibrarSeguro(HAPTIC.drink);
    }

    prevTragosRef.current = misTragos;
    prevDebeSacarRef.current = debeSacarAhora;
    prevPerdedorResueltoRef.current = perdiDesempateAhora;
  }, [estadoSala]);

  if (!estadoSala) {
    return (
      <AccesoSalaModal
        estadoConexion={estadoConexion}
        errorMensaje={errorMensaje}
        onCrearSala={crearSala}
        onUnirseSala={unirseSala}
      />
    );
  }

  const miJugador = estadoSala.jugadores.find((j) => j.id === estadoSala.miJugadorId);
  const cartaPiramideActual =
    estadoSala.tableroPiramide && estadoSala.tableroPiramide.indiceCartaActual >= 0
      ? (estadoSala.tableroPiramide.cartas[estadoSala.tableroPiramide.indiceCartaActual] ?? null)
      : null;

  const enlaceInvitacion = construirEnlaceInvitacion(estadoSala.codigoSala);

  const copiarCodigo = async () => {
    vibrarSeguro(HAPTIC.tap);
    try {
      await navigator.clipboard.writeText(estadoSala.codigoSala);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1800);
    } catch {
      // Clipboard no disponible en contextos HTTP inseguros; el código ya está visible.
    }
  };

  const sobrevivienteBarco =
    estadoSala.jugadores.find((j) => j.id === estadoSala.tableroBarco?.jugadorEnBarcoId)?.nombre ??
    "El capitán";

  return (
    <div className="tavern-deck-bg flex min-h-[100dvh] w-full flex-col overflow-x-hidden text-amber-50/95">
      <div className="tavern-lantern-glow" aria-hidden="true" />

      {/* Cabecera náutica fija con código de sala, conexión, fase y tripulación */}
      <header className="sticky top-0 z-30 border-b border-[#FFB703]/22 bg-[#080D18]/92 px-3.5 pb-2.5 pt-[max(0.65rem,env(safe-area-inset-top))] backdrop-blur-md">
        <div className="mx-auto max-w-4xl space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={copiarCodigo}
                title="Copiar código de sala"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-[#FFB703]/60 bg-[#111A2B] px-2.5 py-1 font-mono text-xs font-black tracking-[0.2em] text-[#FFD166] transition active:scale-95 sm:px-3 sm:text-sm"
              >
                {estadoSala.codigoSala}
                {copiado ? (
                  <Check className="h-3.5 w-3.5 text-[#06D6A0]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 opacity-75" />
                )}
              </button>

              <span className="hidden rounded-lg border border-[#283956] bg-[#0D1626] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-100/90 sm:inline-flex">
                {etiquetaFase(estadoSala.fase)}
              </span>

              <span
                className={[
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold",
                  estadoConexion === "conectado"
                    ? "bg-[#06D6A0]/15 text-[#06D6A0]"
                    : estadoConexion === "reconectando"
                      ? "bg-[#FFB703]/20 text-[#FFD166]"
                      : "bg-[#EF233C]/20 text-[#FB7185]",
                ].join(" ")}
              >
                {estadoConexion === "conectado" ? (
                  <>
                    <Wifi className="h-3 w-3" /> En vivo
                  </>
                ) : estadoConexion === "reconectando" ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" /> #{intentoReconexion}
                  </>
                ) : (
                  <>
                    <WifiOff className="h-3 w-3" /> Sin red
                  </>
                )}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                vibrarSeguro(HAPTIC.tap);
                salirSala();
              }}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#283956] bg-[#0D1626] px-2.5 py-1 text-xs font-bold text-slate-300 transition hover:border-[#EF233C]/50 hover:text-white active:scale-95"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>

          {/* Tira de tripulantes sincronizados */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {estadoSala.jugadores.map((j) => {
              const activo = j.id === estadoSala.jugadorActivoId;
              const esYo = j.id === estadoSala.miJugadorId;
              return (
                <div
                  key={j.id}
                  className={[
                    "inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition-colors",
                    activo
                      ? "border-[#FFB703] bg-gradient-to-b from-[#FFD166] to-[#F59E0B] text-[#070B13] shadow"
                      : esYo
                        ? "border-[#FFB703]/45 bg-[#162238] text-amber-50"
                        : "border-[#23324D] bg-[#0E1627] text-slate-200",
                    !j.conectado ? "opacity-45" : "",
                  ].join(" ")}
                >
                  {j.esHost && <Crown className="h-3 w-3 shrink-0" />}
                  <span className="max-w-[96px] truncate">
                    {j.nombre}
                    {esYo ? " (Tú)" : ""}
                  </span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      activo ? "text-[#070B13]/80" : "text-slate-400"
                    }`}
                  >
                    {j.cantidadCartasMano}c
                  </span>
                  <span
                    className={[
                      "rounded-md px-1 py-0.5 font-mono text-[10px] font-black tabular-nums",
                      j.tragosTotales > 0
                        ? activo
                          ? "bg-[#070B13]/20 text-[#070B13]"
                          : "bg-[#EF233C]/25 text-[#FDA4AF]"
                        : activo
                          ? "bg-[#070B13]/15 text-[#070B13]/80"
                          : "bg-[#1A263D] text-slate-400",
                    ].join(" ")}
                  >
                    {j.tragosTotales}t
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </header>

      {/* Aviso de error de acción del servidor */}
      {errorMensaje && (
        <div className="relative z-20 mx-auto mt-2.5 w-full max-w-4xl px-3.5">
          <button
            type="button"
            onClick={limpiarError}
            role="alert"
            className="w-full rounded-2xl border border-[#EF233C]/80 bg-[#260C15]/95 px-4 py-2.5 text-left text-xs font-bold text-rose-100 shadow-lg"
          >
            {errorMensaje} <span className="text-[#FFD166]">(toca para cerrar)</span>
          </button>
        </div>
      )}

      {/* ZONA PRINCIPAL: tablero sincronizado por fase */}
      <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 px-3.5 py-4 sm:px-5 sm:py-6">
        {estadoSala.fase === "SIN_INICIAR" && (
          <LobbyView
            codigoSala={estadoSala.codigoSala}
            enlaceInvitacion={enlaceInvitacion}
            jugadores={estadoSala.jugadores}
            miJugadorId={estadoSala.miJugadorId}
            esHost={Boolean(miJugador?.esHost)}
            permisos={estadoSala.permisosCliente}
            onIniciarPartida={iniciarPartida}
          />
        )}

        {estadoSala.fase === "PIRAMIDE" && estadoSala.tableroPiramide && (
          <PiramideBoard
            tablero={estadoSala.tableroPiramide}
            jugadores={estadoSala.jugadores}
            miJugadorId={estadoSala.miJugadorId}
            manoPrivada={estadoSala.miManoPrivada}
            tragosPendientes={estadoSala.tragosPendientesPorJugador}
            cartasRestantesMazo={estadoSala.cartasRestantesMazo}
            puedoDestapar={Boolean(miJugador?.esHost)}
            onDestapar={destaparCartaPiramide}
            onRepartirTragos={repartirTragos}
          />
        )}

        {estadoSala.fase === "DESEMPATE" && estadoSala.desempate && (
          <ArenaDesempate
            desempate={estadoSala.desempate}
            jugadores={estadoSala.jugadores}
            miJugadorId={estadoSala.miJugadorId}
            permisos={estadoSala.permisosCliente}
            onSacarCarta={sacarCartaDesempate}
            onConfirmarFin={confirmarFinDesempate}
          />
        )}

        {(estadoSala.fase === "BARCO_PASO_1_PAR_IMPAR" ||
          estadoSala.fase === "BARCO_PASO_2_ARRIBA_ABAJO" ||
          estadoSala.fase === "BARCO_PASO_3_DENTRO_FUERA" ||
          estadoSala.fase === "BARCO_PASO_4_PALO") &&
          estadoSala.tableroBarco && (
            <BarcoTrialBoard
              fase={estadoSala.fase}
              tablero={estadoSala.tableroBarco}
              jugadores={estadoSala.jugadores}
              cartasRestantesMazo={estadoSala.cartasRestantesMazo}
              puedoAccionar={estadoSala.permisosCliente.puedoAccionar}
              onResponder={responderBarco}
            />
          )}

        {estadoSala.fase === "FINALIZADO" && (
          <section className="tavern-panel animate-subtle-rise mx-auto max-w-xl space-y-5 rounded-3xl border border-[#06D6A0]/60 p-5 text-center sm:p-7">
            <div className="flex flex-col items-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#06D6A0]/60 bg-[#06D6A0]/15 text-[#06D6A0] shadow-[0_0_24px_rgba(6,214,160,0.3)]">
                <Trophy className="h-7 w-7" />
              </div>
              <span className="rounded-full border border-[#06D6A0]/40 bg-[#06D6A0]/15 px-3 py-0.5 text-[10px] font-black uppercase tracking-[0.18em] text-[#6FFFE0]">
                4 de 4 superadas
              </span>
              <h2 className="mt-2 font-display text-2xl font-black text-white sm:text-3xl">
                ¡{sobrevivienteBarco} sobrevivió al Barco!
              </h2>
            </div>

            {estadoSala.tableroBarco && estadoSala.tableroBarco.rachaBarco.length > 0 && (
              <div className="flex items-center justify-center gap-2 sm:gap-3">
                {estadoSala.tableroBarco.rachaBarco.map((c) => (
                  <SpanishCard key={c.id} carta={c} isFaceUp size="sm" highlighted />
                ))}
              </div>
            )}

            <div className="tavern-panel-deep space-y-2 rounded-2xl border border-[#23324D] p-4 text-left">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FFD166]">
                Marcador de tragos de la ronda
              </p>
              {[...estadoSala.jugadores]
                .sort((a, b) => b.tragosTotales - a.tragosTotales)
                .map((j, idx) => (
                  <div
                    key={j.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#1E2C45] bg-[#0C1320]/85 px-3 py-2 text-sm font-bold"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-white">
                      <span className="font-mono text-xs font-black text-slate-400">
                        #{idx + 1}
                      </span>
                      <span className="truncate">
                        {j.nombre}
                        {j.id === estadoSala.miJugadorId ? " (Tú)" : ""}
                      </span>
                    </span>
                    <PulsingDrinkBadge drinkCount={j.tragosTotales} compact />
                  </div>
                ))}
            </div>

            {miJugador?.esHost && (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  {([4, 5] as const).map((cantidad) => (
                    <button
                      key={cantidad}
                      type="button"
                      onClick={() => {
                        vibrarSeguro(HAPTIC.tap);
                        setCartasNuevaRonda(cantidad);
                      }}
                      className={[
                        "min-h-[40px] rounded-xl border text-xs font-extrabold transition",
                        cartasNuevaRonda === cantidad
                          ? "border-[#FFB703] bg-[#FFB703]/15 text-[#FFD166]"
                          : "border-[#283956] bg-[#0B1220] text-slate-400",
                      ].join(" ")}
                    >
                      {cantidad} cartas / mano
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    vibrarSeguro(HAPTIC.success);
                    iniciarPartida(cartasNuevaRonda);
                  }}
                  className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] py-3.5 text-sm font-black uppercase tracking-[0.14em] text-[#070B13] shadow-lg transition-transform active:scale-[0.98]"
                >
                  <Anchor className="h-4 w-4" />
                  Jugar otra ronda ({cartasNuevaRonda} cartas)
                </button>
              </div>
            )}
          </section>
        )}
      </main>

      {/* ZONA INFERIOR: mano privada del jugador conectado y permisos autoritativos */}
      <ManoPrivadaDock
        fase={estadoSala.fase}
        manoPrivada={estadoSala.miManoPrivada}
        cartaPiramideActual={cartaPiramideActual}
        permisos={estadoSala.permisosCliente}
        onDescartar={descartarCartas}
      />
    </div>
  );
};
