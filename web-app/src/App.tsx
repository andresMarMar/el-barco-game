import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, Crown, Link2, LogOut, RefreshCw, Wifi, WifiOff } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { AccesoSalaModal } from "./components/AccesoSalaModal";
import { ArenaDesempate } from "./components/ArenaDesempate";
import { BarcoTrialBoard } from "./components/BarcoTrialBoard";
import { ManoPrivadaDock } from "./components/ManoPrivadaDock";
import { PiramideBoard } from "./components/PiramideBoard";
import { PulsingDrinkBadge } from "./components/PulsingDrinkBadge";
import { SpanishCard } from "./components/SpanishCard";
import { useBarcoSocket } from "./hooks/useBarcoSocket";
import { construirEnlaceInvitacion, vibrarSeguro } from "./utils/haptics";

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
  const [enlaceCopiado, setEnlaceCopiado] = useState(false);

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
      vibrarSeguro([100, 50, 100]);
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

  const copiarCodigo = async () => {
    try {
      await navigator.clipboard.writeText(estadoSala.codigoSala);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1800);
    } catch {
      // Clipboard no disponible en contextos HTTP inseguros; el código ya está visible.
    }
  };

  const enlaceInvitacion = construirEnlaceInvitacion(estadoSala.codigoSala);

  const copiarEnlace = async () => {
    try {
      await navigator.clipboard.writeText(enlaceInvitacion);
      setEnlaceCopiado(true);
      window.setTimeout(() => setEnlaceCopiado(false), 1800);
    } catch {
      // Clipboard no disponible en contextos HTTP inseguros.
    }
  };

  return (
    <div className="pirate-sea-bg flex min-h-[100dvh] flex-col text-slate-50">
      {/* Cabecera fija con código de sala, conexión y jugadores */}
      <header className="sticky top-0 z-30 border-b border-[#FFB703]/25 bg-[#0D131F]/90 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur">
        <div className="mx-auto max-w-md space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copiarCodigo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFB703]/70 bg-[#151D2A] px-3 py-1 font-mono text-sm font-black tracking-widest text-[#FFD166]"
              >
                {estadoSala.codigoSala}
                {copiado ? (
                  <Check className="h-3.5 w-3.5 text-[#06D6A0]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 opacity-75" />
                )}
              </button>

              <span
                className={[
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
                  estadoConexion === "conectado"
                    ? "bg-[#06D6A0]/15 text-[#06D6A0]"
                    : estadoConexion === "reconectando"
                      ? "bg-[#FFB703]/20 text-[#FFD166]"
                      : "bg-[#EF233C]/20 text-[#EF233C]",
                ].join(" ")}
              >
                {estadoConexion === "conectado" ? (
                  <>
                    <Wifi className="h-3 w-3" /> En vivo
                  </>
                ) : estadoConexion === "reconectando" ? (
                  <>
                    <RefreshCw className="h-3 w-3 animate-spin" /> Reconectando #{intentoReconexion}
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
              onClick={salirSala}
              className="inline-flex items-center gap-1 rounded-lg border border-[#2C3B57] px-2.5 py-1 text-xs font-bold text-slate-300 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Salir
            </button>
          </div>

          {/* Tira de jugadores sincronizados */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {estadoSala.jugadores.map((j) => {
              const activo = j.id === estadoSala.jugadorActivoId;
              const esYo = j.id === estadoSala.miJugadorId;
              return (
                <div
                  key={j.id}
                  className={[
                    "inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold",
                    activo
                      ? "border-[#FFB703] bg-[#FFB703] text-[#0D131F]"
                      : "border-[#2C3B57] bg-[#151D2A] text-slate-200",
                    !j.conectado ? "opacity-50" : "",
                  ].join(" ")}
                >
                  {j.esHost && <Crown className="h-3 w-3" />}
                  <span>
                    {j.nombre}
                    {esYo ? " (Tú)" : ""}
                  </span>
                  <span className="opacity-75">
                    · {j.cantidadCartasMano}c · {j.tragosTotales}t
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </header>

      {/* Aviso de error de acción del servidor */}
      {errorMensaje && (
        <div className="mx-auto mt-2 w-full max-w-md px-4">
          <button
            type="button"
            onClick={limpiarError}
            className="w-full rounded-xl border border-[#EF233C] bg-[#EF233C]/20 px-3 py-2 text-left text-xs font-bold text-[#FFD166]"
          >
            {errorMensaje} (toca para cerrar)
          </button>
        </div>
      )}

      {/* ZONA SUPERIOR: tablero común sincronizado */}
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-4">
        {estadoSala.fase === "SIN_INICIAR" && (
          <section className="space-y-4 rounded-3xl border border-[#FFB703]/45 bg-[#151D2A]/95 p-5 text-center shadow-xl">
            <h2 className="text-xl font-black text-[#FFD166]">Sala de espera</h2>
            <p className="text-xs text-slate-300">
              Escanea el QR o comparte el código{" "}
              <strong className="font-mono text-[#FFB703]">{estadoSala.codigoSala}</strong> para
              entrar directo desde iPhone o Android.
            </p>

            {/* Tarjeta QR con enlace directo ?room=XXXX */}
            <div className="flex flex-col items-center gap-2.5 rounded-2xl border border-[#FFB703]/40 bg-[#0D131F] p-4">
              <div className="rounded-2xl bg-white p-3 shadow-md">
                <QRCodeSVG
                  value={enlaceInvitacion}
                  size={156}
                  bgColor="#FFFFFF"
                  fgColor="#0D131F"
                  level="M"
                />
              </div>
              <p className="max-w-full truncate font-mono text-[10px] text-slate-400">
                {enlaceInvitacion}
              </p>
              <button
                type="button"
                onClick={copiarEnlace}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFB703]/60 bg-[#151D2A] px-3 py-1.5 text-xs font-bold text-[#FFD166] active:scale-95"
              >
                {enlaceCopiado ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#06D6A0]" /> Enlace copiado
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" /> Copiar enlace de invitación
                  </>
                )}
              </button>
            </div>

            <div className="space-y-1.5 rounded-2xl bg-[#0D131F] p-3 text-left">
              {estadoSala.jugadores.map((j) => (
                <div key={j.id} className="flex items-center justify-between text-sm font-semibold">
                  <span className="flex items-center gap-1.5 text-white">
                    {j.esHost && <Crown className="h-4 w-4 text-[#FFB703]" />}
                    {j.nombre}
                    {j.id === estadoSala.miJugadorId ? " (Tú)" : ""}
                  </span>
                  <span className={`text-xs ${j.conectado ? "text-[#06D6A0]" : "text-[#EF233C]"}`}>
                    {j.conectado ? "Listo" : "Desconectado"}
                  </span>
                </div>
              ))}
            </div>

            {miJugador?.esHost ? (
              <button
                type="button"
                disabled={!estadoSala.permisosCliente.puedoAccionar}
                onClick={() => iniciarPartida(4)}
                className="w-full rounded-2xl bg-[#FFB703] py-3.5 text-sm font-black uppercase tracking-wider text-[#0D131F] shadow-lg disabled:bg-[#2C3B57] disabled:text-slate-400"
              >
                {estadoSala.jugadores.length < 2
                  ? "Esperando al menos 2 jugadores…"
                  : "Iniciar partida (4 cartas)"}
              </button>
            ) : (
              <p className="text-xs font-bold text-[#FFD166]">
                Esperando a que el anfitrión inicie la partida…
              </p>
            )}
          </section>
        )}

        {estadoSala.fase === "PIRAMIDE" && estadoSala.tableroPiramide && (
          <PiramideBoard
            tablero={estadoSala.tableroPiramide}
            jugadores={estadoSala.jugadores}
            miJugadorId={estadoSala.miJugadorId}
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
          <section className="space-y-4 rounded-3xl border border-[#06D6A0]/70 bg-[#151D2A] p-5 text-center shadow-xl">
            <h2 className="text-xl font-black text-[#06D6A0]">
              ¡
              {estadoSala.jugadores.find((j) => j.id === estadoSala.tableroBarco?.jugadorEnBarcoId)
                ?.nombre ?? "El capitán"}{" "}
              sobrevivió al Barco!
            </h2>

            {estadoSala.tableroBarco && estadoSala.tableroBarco.rachaBarco.length > 0 && (
              <div className="flex justify-center gap-2">
                {estadoSala.tableroBarco.rachaBarco.map((c) => (
                  <SpanishCard key={c.id} carta={c} isFaceUp size="xs" highlighted />
                ))}
              </div>
            )}

            <div className="space-y-2 rounded-2xl bg-[#0D131F] p-3 text-left">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#FFD166]">
                Tragos totales de la ronda
              </p>
              {[...estadoSala.jugadores]
                .sort((a, b) => b.tragosTotales - a.tragosTotales)
                .map((j) => (
                  <div key={j.id} className="flex items-center justify-between text-sm font-bold">
                    <span className="text-white">{j.nombre}</span>
                    <PulsingDrinkBadge drinkCount={j.tragosTotales} />
                  </div>
                ))}
            </div>

            {miJugador?.esHost && (
              <button
                type="button"
                onClick={() => iniciarPartida(4)}
                className="w-full rounded-2xl bg-[#FFB703] py-3 text-sm font-black uppercase tracking-wider text-[#0D131F]"
              >
                Jugar otra ronda
              </button>
            )}
          </section>
        )}
      </main>

      {/* ZONA INFERIOR: mano privada del jugador conectado y permisos */}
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
