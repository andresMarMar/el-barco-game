import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Anchor,
  Check,
  Copy,
  Crown,
  LogOut,
  QrCode,
  RefreshCw,
  Trophy,
  Tv,
  Wifi,
  WifiOff,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { AccesoSalaModal } from "./components/AccesoSalaModal";
import { ArenaDesempate } from "./components/ArenaDesempate";
import { BarcoTrialBoard } from "./components/BarcoTrialBoard";
import { DrinkAlertBanner, type DrinkAlertState } from "./components/DrinkAlertBanner";
import { LobbyView } from "./components/LobbyView";
import { ManoPrivadaDock } from "./components/ManoPrivadaDock";
import { PiramideBoard } from "./components/PiramideBoard";
import { PulsingDrinkBadge } from "./components/PulsingDrinkBadge";
import { SpanishCard } from "./components/SpanishCard";
import { ViewModeSelector } from "./components/ViewModeSelector";
import { useBarcoSocket } from "./hooks/useBarcoSocket";
import {
  esJugadorEspectadorTv,
  type FaseSala,
  type RolCliente,
} from "./types/protocol";
import { HAPTIC, construirEnlaceInvitacion, vibrarSeguro } from "./utils/haptics";
import {
  guardarViewMode,
  resolverViewModeInicial,
  type ViewMode,
} from "./utils/viewMode";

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
    cambiarRol,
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

  const [{ mode: initialViewMode, desdeUrlTv }] = useState(() => resolverViewModeInicial());
  const [viewMode, setViewMode] = useState<ViewMode>(initialViewMode);
  const [copiado, setCopiado] = useState(false);
  const [cartasNuevaRonda, setCartasNuevaRonda] = useState<4 | 5>(4);
  const [alertaTragos, setAlertaTragos] = useState<DrinkAlertState | null>(null);

  const miJugador = estadoSala?.jugadores.find((j) => j.id === estadoSala.miJugadorId) ?? null;
  const miRol: RolCliente =
    estadoSala?.miRol ?? (esJugadorEspectadorTv(miJugador) ? "ESPECTADOR_TV" : "JUGADOR");
  const soyEspectadorTv = Boolean(estadoSala && miRol === "ESPECTADOR_TV");
  const partidaEnCurso = Boolean(estadoSala && estadoSala.fase !== "SIN_INICIAR");
  const smartTvOcupadaPorOtro = Boolean(
    estadoSala?.smartTvOcupada &&
      estadoSala.smartTvId &&
      estadoSala.smartTvId !== estadoSala.miJugadorId,
  );

  // El modo de vista efectivo en sala siempre respeta el rol autoritativo del servidor
  const effectiveViewMode: ViewMode = !estadoSala
    ? viewMode
    : soyEspectadorTv
      ? "tv"
      : viewMode === "tv"
        ? "standard"
        : viewMode;

  const cambiarViewModeAcceso = useCallback((nuevoModo: ViewMode) => {
    setViewMode(nuevoModo);
    guardarViewMode(nuevoModo);
  }, []);

  const cambiarViewModeEnSala = useCallback(
    (nuevoModo: ViewMode) => {
      if (!estadoSala) {
        cambiarViewModeAcceso(nuevoModo);
        return;
      }

      if (nuevoModo === "tv") {
        // Bloqueado una vez iniciada la partida o si ya existe una Smart TV ocupada
        if (partidaEnCurso || smartTvOcupadaPorOtro) return;
        if (!soyEspectadorTv) {
          cambiarRol("ESPECTADOR_TV");
        }
        setViewMode("tv");
        guardarViewMode("tv");
        return;
      }

      // Cambio a modo jugador ("standard" o "controller")
      if (soyEspectadorTv) {
        if (partidaEnCurso) return;
        cambiarRol("JUGADOR");
      }
      setViewMode(nuevoModo);
      guardarViewMode(nuevoModo);
    },
    [
      estadoSala,
      partidaEnCurso,
      smartTvOcupadaPorOtro,
      soyEspectadorTv,
      cambiarRol,
      cambiarViewModeAcceso,
    ],
  );

  const descartarAlertaTragos = useCallback(() => {
    setAlertaTragos(null);
  }, []);

  const prevSessionKeyRef = useRef<string | null>(null);
  const prevTragosRef = useRef<number | null>(null);
  const prevFaseRef = useRef<FaseSala | null>(null);
  const prevDebeSacarRef = useRef<boolean>(false);
  const prevPerdedorResueltoRef = useRef<boolean>(false);
  const seqAlertaRef = useRef<number>(0);

  // Detección reactiva de tragos recibidos + acumulación en alerta y feedback háptico seguro
  useEffect(() => {
    if (!estadoSala) {
      prevSessionKeyRef.current = null;
      prevTragosRef.current = null;
      prevFaseRef.current = null;
      prevDebeSacarRef.current = false;
      prevPerdedorResueltoRef.current = false;
      setAlertaTragos(null);
      return;
    }

    const sessionKey = `${estadoSala.codigoSala}:${estadoSala.miJugadorId}`;
    const yo = estadoSala.jugadores.find((j) => j.id === estadoSala.miJugadorId);
    const rolLocal: RolCliente =
      estadoSala.miRol ?? (esJugadorEspectadorTv(yo) ? "ESPECTADOR_TV" : "JUGADOR");

    // La Smart TV espectadora jamás recibe tragos ni alertas de bebida
    if (rolLocal === "ESPECTADOR_TV") {
      prevSessionKeyRef.current = sessionKey;
      prevTragosRef.current = 0;
      prevFaseRef.current = estadoSala.fase;
      prevDebeSacarRef.current = false;
      prevPerdedorResueltoRef.current = false;
      setAlertaTragos(null);
      return;
    }

    const misTragos = yo?.tragosTotales ?? 0;
    const debeSacarAhora = estadoSala.permisosCliente.debeSacarDesempate;
    const perdiDesempateAhora = Boolean(
      estadoSala.desempate?.resuelto && estadoSala.desempate.perdedorId === estadoSala.miJugadorId,
    );

    if (prevSessionKeyRef.current !== sessionKey) {
      prevSessionKeyRef.current = sessionKey;
      prevTragosRef.current = misTragos;
      prevFaseRef.current = estadoSala.fase;
      prevDebeSacarRef.current = debeSacarAhora;
      prevPerdedorResueltoRef.current = perdiDesempateAhora;
      setAlertaTragos(null);
      return;
    }

    const tragosPrevios = prevTragosRef.current ?? misTragos;
    const deltaTragos = misTragos - tragosPrevios;
    const turnoDesempateActivado = !prevDebeSacarRef.current && debeSacarAhora;
    const acaboDePerderDesempate = !prevPerdedorResueltoRef.current && perdiDesempateAhora;

    if (estadoSala.fase === "SIN_INICIAR" || (misTragos === 0 && tragosPrevios > 0)) {
      setAlertaTragos(null);
    }

    if (deltaTragos > 0) {
      let motivo = "Penalización recibida en la partida";
      if (estadoSala.fase === "PIRAMIDE") {
        motivo = "Te han asignado tragos en La Pirámide";
      } else if (prevFaseRef.current === "DESEMPATE") {
        motivo = "Castigo por perder el Duelo de Desempate";
      } else if (estadoSala.tableroBarco?.ultimoResultadoBarco === "REPETIDA") {
        motivo = "Carta repetida en Paso 3 (sin reinicio)";
      } else if (estadoSala.fase.startsWith("BARCO_PASO_")) {
        motivo = "Castigo en Las 4 Pruebas de El Barco";
      }

      seqAlertaRef.current += 1;
      const nextSeq = seqAlertaRef.current;

      setAlertaTragos((prev) => ({
        cantidad: (prev?.cantidad ?? 0) + deltaTragos,
        acumulaciones: (prev?.acumulaciones ?? 0) + 1,
        motivo,
        updateSeq: nextSeq,
      }));
      vibrarSeguro(HAPTIC.drink);
    } else if (turnoDesempateActivado || acaboDePerderDesempate) {
      vibrarSeguro(HAPTIC.drink);
    }

    prevTragosRef.current = misTragos;
    prevFaseRef.current = estadoSala.fase;
    prevDebeSacarRef.current = debeSacarAhora;
    prevPerdedorResueltoRef.current = perdiDesempateAhora;
  }, [estadoSala]);

  if (!estadoSala) {
    return (
      <AccesoSalaModal
        estadoConexion={estadoConexion}
        errorMensaje={errorMensaje}
        viewMode={viewMode}
        desdeUrlTv={desdeUrlTv}
        onChangeViewMode={cambiarViewModeAcceso}
        onCrearSala={crearSala}
        onUnirseSala={unirseSala}
      />
    );
  }

  const esTv = soyEspectadorTv || effectiveViewMode === "tv";
  const esController = !esTv && effectiveViewMode === "controller";

  const jugadoresActivos = estadoSala.jugadores.filter((j) => !esJugadorEspectadorTv(j));
  const smartTvConectada =
    estadoSala.jugadores.find((j) => esJugadorEspectadorTv(j) && j.conectado) ?? null;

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
    jugadoresActivos.find((j) => j.id === estadoSala.tableroBarco?.jugadorEnBarcoId)?.nombre ??
    "El capitán";

  const anchoContenedor = esTv
    ? "max-w-[1440px]"
    : esController
      ? "max-w-md"
      : "max-w-4xl";

  return (
    <div className="tavern-deck-bg flex min-h-[100dvh] w-full flex-col overflow-x-hidden text-amber-50/95">
      <div className="tavern-lantern-glow" aria-hidden="true" />

      {/* Cabecera náutica fija con código de sala, conexión, selector de vista y tripulación */}
      <header className="sticky top-0 z-30 border-b border-[#FFB703]/22 bg-[#080D18]/92 px-3.5 pb-2.5 pt-[max(0.65rem,env(safe-area-inset-top))] backdrop-blur-md">
        <div className={`mx-auto space-y-2 ${anchoContenedor}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={copiarCodigo}
                title="Copiar código de sala"
                className={[
                  "inline-flex items-center gap-1.5 rounded-xl border border-[#FFB703]/65 bg-[#111A2B] font-mono font-black text-[#FFD166] transition active:scale-95",
                  esTv
                    ? "min-h-[38px] px-3.5 py-1.5 text-base tracking-[0.28em]"
                    : "min-h-[34px] px-2.5 py-1 text-xs tracking-[0.2em] sm:px-3 sm:text-sm",
                ].join(" ")}
              >
                {estadoSala.codigoSala}
                {copiado ? (
                  <Check className="h-3.5 w-3.5 text-[#06D6A0]" />
                ) : (
                  <Copy className="h-3.5 w-3.5 opacity-75" />
                )}
              </button>

              <span className="hidden rounded-lg border border-[#283956] bg-[#0D1626] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-100/90 md:inline-flex">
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

            {/* Selector discreto: en partida bloquea/oculta Smart TV para no romper el estado */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <ViewModeSelector
                viewMode={effectiveViewMode}
                onChange={cambiarViewModeEnSala}
                variant="compact"
                allowTv={!partidaEnCurso}
                tvDisabled={smartTvOcupadaPorOtro}
                tvDisabledReason="Ya hay una Smart TV activa en esta sala (máx. 1)"
                lockedSpectatorTv={soyEspectadorTv && partidaEnCurso}
              />

              <button
                type="button"
                onClick={() => {
                  vibrarSeguro(HAPTIC.tap);
                  salirSala();
                }}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#283956] bg-[#0D1626] px-2.5 py-1 text-xs font-bold text-slate-300 transition hover:border-[#EF233C]/50 hover:text-white active:scale-95"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </div>
          </div>

          {/* Tira de jugadores activos sincronizados + indicador de Smart TV si está conectada */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {esTv && (
              <span className="inline-flex shrink-0 items-center rounded-xl border border-[#FFB703]/35 bg-[#0C1320] px-2.5 py-1 font-mono text-[11px] font-black text-[#FFD166] tabular-nums">
                {jugadoresActivos.length}/10
              </span>
            )}
            {smartTvConectada && !esTv && (
              <span
                title={`Pantalla espectadora activa: ${smartTvConectada.nombre}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#FFB703]/45 bg-[#FFB703]/12 px-2 py-1 text-[10px] font-extrabold text-[#FFD166]"
              >
                <Tv className="h-3 w-3 text-[#FFB703]" />
                TV
              </span>
            )}
            {jugadoresActivos.map((j) => {
              const activo = j.id === estadoSala.jugadorActivoId;
              const esYo = j.id === estadoSala.miJugadorId;
              return (
                <div
                  key={j.id}
                  className={[
                    "inline-flex shrink-0 items-center gap-1.5 rounded-xl border font-bold transition-colors",
                    esTv ? "px-3 py-1.5 text-xs" : "px-2.5 py-1 text-[11px]",
                    activo
                      ? "border-[#FFB703] bg-gradient-to-b from-[#FFD166] to-[#F59E0B] text-[#070B13] shadow"
                      : esYo && !esTv
                        ? "border-[#FFB703]/45 bg-[#162238] text-amber-50"
                        : "border-[#23324D] bg-[#0E1627] text-slate-200",
                    !j.conectado ? "opacity-45" : "",
                  ].join(" ")}
                >
                  {j.esHost && <Crown className="h-3 w-3 shrink-0" />}
                  <span className={esTv ? "max-w-[140px] truncate" : "max-w-[96px] truncate"}>
                    {j.nombre}
                    {esYo && !esTv ? " (Tú)" : ""}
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

      {/* Alerta visual y háptica inmediata al recibir tragos (solo jugadores activos, UI local) */}
      {!soyEspectadorTv && (
        <DrinkAlertBanner alerta={alertaTragos} onDismiss={descartarAlertaTragos} />
      )}

      {/* Aviso de error de acción del servidor */}
      {errorMensaje && (
        <div className={`relative z-20 mx-auto mt-2.5 w-full px-3.5 ${anchoContenedor}`}>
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

      {/* ZONA PRINCIPAL: tablero sincronizado adaptado a rol y ViewMode */}
      <main
        className={[
          "relative z-10 mx-auto w-full flex-1 px-3.5 py-4 sm:px-5",
          anchoContenedor,
          esTv
            ? "flex flex-col justify-center sm:py-6 lg:px-8 lg:pb-28"
            : "sm:py-6",
        ].join(" ")}
      >
        {estadoSala.fase === "SIN_INICIAR" && (
          <LobbyView
            codigoSala={estadoSala.codigoSala}
            enlaceInvitacion={enlaceInvitacion}
            jugadores={estadoSala.jugadores}
            miJugadorId={estadoSala.miJugadorId}
            esHost={Boolean(miJugador?.esHost) && !soyEspectadorTv}
            soyEspectadorTv={soyEspectadorTv}
            smartTvOcupadaPorOtro={smartTvOcupadaPorOtro}
            permisos={estadoSala.permisosCliente}
            viewMode={effectiveViewMode}
            onChangeViewMode={cambiarViewModeEnSala}
            onIniciarPartida={iniciarPartida}
          />
        )}

        {estadoSala.fase === "PIRAMIDE" && estadoSala.tableroPiramide && (
          <PiramideBoard
            tablero={estadoSala.tableroPiramide}
            jugadores={estadoSala.jugadores}
            miJugadorId={estadoSala.miJugadorId}
            manoPrivada={soyEspectadorTv ? [] : estadoSala.miManoPrivada}
            tragosPendientes={estadoSala.tragosPendientesPorJugador}
            cartasRestantesMazo={estadoSala.cartasRestantesMazo}
            puedoDestapar={Boolean(miJugador?.esHost) && !soyEspectadorTv}
            esEspectadorTv={soyEspectadorTv}
            viewMode={effectiveViewMode}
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
            esEspectadorTv={soyEspectadorTv}
            viewMode={effectiveViewMode}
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
              puedoAccionar={!soyEspectadorTv && estadoSala.permisosCliente.puedoAccionar}
              esEspectadorTv={soyEspectadorTv}
              viewMode={effectiveViewMode}
              onResponder={responderBarco}
            />
          )}

        {estadoSala.fase === "FINALIZADO" && (
          <section
            className={[
              "tavern-panel animate-subtle-rise mx-auto space-y-5 rounded-3xl border border-[#06D6A0]/60 p-5 text-center sm:p-7",
              esTv ? "max-w-3xl lg:p-10" : "max-w-xl",
            ].join(" ")}
          >
            <div className="flex flex-col items-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#06D6A0]/60 bg-[#06D6A0]/15 text-[#06D6A0] shadow-[0_0_24px_rgba(6,214,160,0.3)]">
                <Trophy className="h-7 w-7" />
              </div>
              <span className="rounded-full border border-[#06D6A0]/40 bg-[#06D6A0]/15 px-3 py-0.5 text-[10px] font-black uppercase tracking-[0.18em] text-[#6FFFE0]">
                4 de 4 superadas
              </span>
              <h2
                className={`mt-2 font-display font-black text-white ${
                  esTv ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"
                }`}
              >
                ¡{sobrevivienteBarco} sobrevivió al Barco!
              </h2>
            </div>

            {estadoSala.tableroBarco && estadoSala.tableroBarco.rachaBarco.length > 0 && (
              <div className="flex items-center justify-center gap-2 sm:gap-4">
                {estadoSala.tableroBarco.rachaBarco.map((c) => (
                  <SpanishCard
                    key={c.id}
                    carta={c}
                    isFaceUp
                    size={esTv ? "md" : "sm"}
                    highlighted
                  />
                ))}
              </div>
            )}

            <div className="tavern-panel-deep space-y-2 rounded-2xl border border-[#23324D] p-4 text-left">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FFD166]">
                Marcador de tragos de la ronda
              </p>
              {[...jugadoresActivos]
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
                        {j.id === estadoSala.miJugadorId && !esTv ? " (Tú)" : ""}
                      </span>
                    </span>
                    <PulsingDrinkBadge drinkCount={j.tragosTotales} compact={!esTv} />
                  </div>
                ))}
            </div>

            {miJugador?.esHost && !soyEspectadorTv && (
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

        {/* Placa permanente de Código + QR en esquina para Smart TV durante la partida */}
        {esTv && estadoSala.fase !== "SIN_INICIAR" && (
          <aside
            aria-label="Código y QR de sala permanente para Smart TV"
            className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#FFB703]/55 bg-[#080E1A]/95 p-3 shadow-[0_14px_34px_rgba(0,0,0,0.75)] backdrop-blur-md lg:fixed lg:bottom-4 lg:right-4 lg:z-30 lg:mt-0 lg:w-auto"
          >
            <div className="rounded-xl border-2 border-[#FFD166]/80 bg-white p-1.5 shadow">
              <QRCodeSVG
                value={enlaceInvitacion}
                size={76}
                bgColor="#FFFFFF"
                fgColor="#070B13"
                level="M"
              />
            </div>
            <div className="pr-1 text-left">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FFD166]">
                <QrCode className="h-3 w-3" />
                Sala en directo
              </span>
              <p className="mt-0.5 font-mono text-2xl font-black tracking-[0.28em] text-white">
                {estadoSala.codigoSala}
              </p>
              <p className="text-[10px] font-semibold text-slate-400">
                Smart TV · Espectador (1/1)
              </p>
            </div>
          </aside>
        )}
      </main>

      {/* ZONA INFERIOR: mano privada oculta para Smart TV; protagonismo total en modo Mando */}
      {!esTv && (
        <ManoPrivadaDock
          fase={estadoSala.fase}
          manoPrivada={estadoSala.miManoPrivada}
          cartaPiramideActual={cartaPiramideActual}
          permisos={estadoSala.permisosCliente}
          viewMode={effectiveViewMode}
          onDescartar={descartarCartas}
        />
      )}
    </div>
  );
};
