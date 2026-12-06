import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Anchor,
  Check,
  Copy,
  HelpCircle,
  LogOut,
  QrCode,
  RefreshCw,
  Trophy,
  Wifi,
  WifiOff,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { AccesoSalaModal } from "./components/AccesoSalaModal";
import { AdBannerSlot } from "./components/ads/AdBannerSlot";
import { ArenaDesempate } from "./components/ArenaDesempate";
import { AudioControls } from "./components/AudioControls";
import { BarcoTrialBoard } from "./components/BarcoTrialBoard";
import { ComoJugarModal } from "./components/ComoJugarModal";
import { CookieConsentBanner } from "./components/CookieConsentBanner";
import { DrinkAlertBanner, type DrinkAlertState } from "./components/DrinkAlertBanner";
import { LegalModal, type LegalTab } from "./components/LegalModal";
import { LobbyView } from "./components/LobbyView";
import { ManoPrivadaDock } from "./components/ManoPrivadaDock";
import { PartyMilestoneToast, type PartyMilestoneState } from "./components/PartyMilestoneToast";
import { PiramideBoard } from "./components/PiramideBoard";
import { PlayerStatsBoard } from "./components/PlayerStatsBoard";
import { PulsingDrinkBadge } from "./components/PulsingDrinkBadge";
import { SpanishCard } from "./components/SpanishCard";
import { ViewModeSelector } from "./components/ViewModeSelector";
import {
  obtenerFrasePorCategoria,
  type CategoriaFraseFiesta,
} from "./data/partyQuotes";
import { useBarcoSocket } from "./hooks/useBarcoSocket";
import {
  esJugadorEspectadorTv,
  type FaseSala,
  type RolCliente,
} from "./types/protocol";
import {
  VOLUMEN_AUDIO_POR_DEFECTO,
  audioAmbienteTaberna,
  guardarAudioSilenciado,
  guardarVolumenAudio,
  leerAudioSilenciadoGuardado,
  leerVolumenAudioGuardado,
} from "./utils/audioAmbiente";
import { HAPTIC, construirEnlaceInvitacion, vibrarSeguro } from "./utils/haptics";
import { detenerNarracionVoz, hablarFraseTaberna } from "./utils/narradorVoz";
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
  const [hitoFiesta, setHitoFiesta] = useState<PartyMilestoneState | null>(null);
  const [ayudaAbierta, setAyudaAbierta] = useState(false);
  const [legalAbierto, setLegalAbierto] = useState(false);
  const [legalTabInicial, setLegalTabInicial] = useState<LegalTab>("aviso");
  const [audioSilenciado, setAudioSilenciado] = useState<boolean>(() =>
    leerAudioSilenciadoGuardado(),
  );
  const [audioVolumen, setAudioVolumen] = useState<number>(() => leerVolumenAudioGuardado());

  const abrirAyuda = useCallback(() => {
    setAyudaAbierta(true);
  }, []);

  const cerrarAyuda = useCallback(() => {
    setAyudaAbierta(false);
  }, []);

  const abrirLegal = useCallback(() => {
    setLegalTabInicial("aviso");
    setLegalAbierto(true);
  }, []);

  const abrirLegalCookies = useCallback(() => {
    setLegalTabInicial("cookies");
    setLegalAbierto(true);
  }, []);

  const cerrarLegal = useCallback(() => {
    setLegalAbierto(false);
  }, []);

  const descartarHitoFiesta = useCallback(() => {
    setHitoFiesta(null);
  }, []);

  const toggleAudioSilenciado = useCallback(() => {
    setAudioSilenciado((prev) => {
      const siguiente = !prev;
      guardarAudioSilenciado(siguiente);
      if (siguiente) {
        detenerNarracionVoz();
        audioAmbienteTaberna.atenuarPorVoz(false);
      } else {
        if (audioVolumen <= 0) {
          setAudioVolumen(VOLUMEN_AUDIO_POR_DEFECTO);
          guardarVolumenAudio(VOLUMEN_AUDIO_POR_DEFECTO);
        }
        audioAmbienteTaberna.desbloquearPorInteraccion();
      }
      return siguiente;
    });
  }, [audioVolumen]);

  const cambiarVolumenAudio = useCallback((nuevoVolumen: number) => {
    const clamped = Math.max(0, Math.min(1, nuevoVolumen));
    setAudioVolumen(clamped);
    guardarVolumenAudio(clamped);
    if (clamped <= 0) {
      detenerNarracionVoz();
      audioAmbienteTaberna.atenuarPorVoz(false);
      return;
    }
    setAudioSilenciado((prev) => {
      if (prev) {
        guardarAudioSilenciado(false);
      }
      return false;
    });
    audioAmbienteTaberna.desbloquearPorInteraccion();
  }, []);

  const miJugador = estadoSala?.jugadores.find((j) => j.id === estadoSala.miJugadorId) ?? null;
  const miRol: RolCliente =
    estadoSala?.miRol ?? (esJugadorEspectadorTv(miJugador) ? "ESPECTADOR_TV" : "JUGADOR");
  const soyEspectadorTv = Boolean(estadoSala && miRol === "ESPECTADOR_TV");
  const soyHostActivo = Boolean(miJugador?.esHost && !soyEspectadorTv);
  const partidaEnCurso = Boolean(estadoSala && estadoSala.fase !== "SIN_INICIAR");
  const haySmartTvEnSala = Boolean(
    estadoSala &&
      (estadoSala.smartTvOcupada ||
        estadoSala.jugadores.some((j) => esJugadorEspectadorTv(j) && j.conectado)),
  );
  const smartTvOcupadaPorOtro = Boolean(
    estadoSala?.smartTvOcupada &&
      estadoSala.smartTvId &&
      estadoSala.smartTvId !== estadoSala.miJugadorId,
  );

  // Enrutamiento condicional estricto de música, voz TTS y toast festivo:
  // - Con Smart TV conectada: solo la Smart TV reproduce música, narra TTS y muestra toast festivo.
  // - Sin Smart TV (solo móviles): música en todos los móviles, TTS solo en host, toast en todos los móviles.
  const puedeSonarMusica = Boolean(estadoSala) && (haySmartTvEnSala ? soyEspectadorTv : true);
  const puedeHablarVoz = Boolean(estadoSala) && (haySmartTvEnSala ? soyEspectadorTv : soyHostActivo);
  const puedeMostrarToastFiesta =
    Boolean(estadoSala) && (haySmartTvEnSala ? soyEspectadorTv : true);
  const audioCentralizadoEnTv = Boolean(estadoSala) && haySmartTvEnSala && !soyEspectadorTv;

  const routingAudioRef = useRef({
    puedeHablarVoz,
    puedeMostrarToastFiesta,
    audioSilenciado,
    audioVolumen,
  });
  routingAudioRef.current = {
    puedeHablarVoz,
    puedeMostrarToastFiesta,
    audioSilenciado,
    audioVolumen,
  };

  // Cumplimiento estricto de autoplay: desbloquea Web Audio en la primera interacción del usuario
  useEffect(() => {
    const desbloquear = () => {
      audioAmbienteTaberna.desbloquearPorInteraccion();
    };
    window.addEventListener("pointerdown", desbloquear, { passive: true });
    window.addEventListener("keydown", desbloquear, { passive: true });
    window.addEventListener("touchstart", desbloquear, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", desbloquear);
      window.removeEventListener("keydown", desbloquear);
      window.removeEventListener("touchstart", desbloquear);
      detenerNarracionVoz();
      audioAmbienteTaberna.detenerCompletamente();
    };
  }, []);

  // Sincroniza el motor de música ambiental con el enrutamiento Smart TV y controles de usuario
  useEffect(() => {
    audioAmbienteTaberna.configurarEstado({
      permitido: puedeSonarMusica,
      silenciado: audioSilenciado,
      volumen: audioVolumen,
    });
    if (!puedeHablarVoz || audioSilenciado || audioVolumen <= 0) {
      detenerNarracionVoz();
      audioAmbienteTaberna.atenuarPorVoz(false);
    }
    if (!puedeMostrarToastFiesta) {
      setHitoFiesta(null);
    }
  }, [puedeSonarMusica, puedeHablarVoz, puedeMostrarToastFiesta, audioSilenciado, audioVolumen]);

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

  const prevHitoSessionRef = useRef<string | null>(null);
  const prevTragosPorJugadorRef = useRef<Record<string, number>>({});
  const prevJugadorEnBarcoRef = useRef<string | null>(null);
  const seqHitoRef = useRef<number>(0);

  // Detección reactiva de hitos festivos de la sala (excluyendo siempre Smart TV) -> Toast + TTS
  useEffect(() => {
    if (!estadoSala) {
      prevHitoSessionRef.current = null;
      prevTragosPorJugadorRef.current = {};
      prevJugadorEnBarcoRef.current = null;
      setHitoFiesta(null);
      detenerNarracionVoz();
      audioAmbienteTaberna.atenuarPorVoz(false);
      return;
    }

    const sessionKey = `${estadoSala.codigoSala}:${estadoSala.miJugadorId}`;
    const activos = estadoSala.jugadores.filter((j) => !esJugadorEspectadorTv(j));
    const mapaActual: Record<string, number> = Object.fromEntries(
      activos.map((j) => [j.id, j.tragosTotales]),
    );
    const actualEnBarcoId = estadoSala.tableroBarco?.jugadorEnBarcoId ?? null;

    if (prevHitoSessionRef.current !== sessionKey) {
      prevHitoSessionRef.current = sessionKey;
      prevTragosPorJugadorRef.current = mapaActual;
      prevJugadorEnBarcoRef.current = actualEnBarcoId;
      setHitoFiesta(null);
      return;
    }

    if (estadoSala.fase === "SIN_INICIAR") {
      prevTragosPorJugadorRef.current = mapaActual;
      prevJugadorEnBarcoRef.current = null;
      setHitoFiesta(null);
      return;
    }

    let eventoElegido: {
      prioridad: number;
      categoria: CategoriaFraseFiesta;
      jugador: string;
      cantidad?: number;
    } | null = null;

    // Prioridad máxima: entrada de un jugador activo a El Barco / Las 4 Pruebas
    if (
      estadoSala.fase === "BARCO_PASO_1_PAR_IMPAR" &&
      actualEnBarcoId &&
      actualEnBarcoId !== prevJugadorEnBarcoRef.current
    ) {
      const jugadorBarco = activos.find((j) => j.id === actualEnBarcoId);
      if (jugadorBarco) {
        eventoElegido = {
          prioridad: 5,
          categoria: "entrada_barco",
          jugador: jugadorBarco.nombre,
        };
      }
    }

    // Si no hubo entrada a El Barco, evaluamos incrementos de tragos en jugadores activos
    if (!eventoElegido) {
      for (const j of activos) {
        const previo = prevTragosPorJugadorRef.current[j.id] ?? 0;
        const delta = j.tragosTotales - previo;
        if (delta <= 0) continue;

        let categoria: CategoriaFraseFiesta;
        let prioridad: number;

        if (
          j.tragosTotales >= 10 &&
          (previo < 10 || Math.floor(j.tragosTotales / 10) > Math.floor(previo / 10))
        ) {
          categoria = "hito_10";
          prioridad = 4;
        } else if (previo < 5 && j.tragosTotales >= 5) {
          categoria = "hito_5";
          prioridad = 3;
        } else if (delta >= 2) {
          categoria = "trago_multiple";
          prioridad = 2;
        } else {
          categoria = "trago_individual";
          prioridad = 1;
        }

        if (
          !eventoElegido ||
          prioridad > eventoElegido.prioridad ||
          (prioridad === eventoElegido.prioridad && delta > (eventoElegido.cantidad ?? 0))
        ) {
          eventoElegido = {
            prioridad,
            categoria,
            jugador: j.nombre,
            cantidad: delta,
          };
        }
      }
    }

    prevTragosPorJugadorRef.current = mapaActual;
    prevJugadorEnBarcoRef.current = actualEnBarcoId;

    if (!eventoElegido) return;

    const routing = routingAudioRef.current;
    if (!routing.puedeMostrarToastFiesta && !routing.puedeHablarVoz) return;

    const frase = obtenerFrasePorCategoria(
      eventoElegido.categoria,
      eventoElegido.jugador,
      eventoElegido.cantidad,
    );
    if (!frase) return;

    if (routing.puedeMostrarToastFiesta) {
      seqHitoRef.current += 1;
      setHitoFiesta({
        id: seqHitoRef.current,
        categoria: eventoElegido.categoria,
        jugador: eventoElegido.jugador,
        frase,
        cantidad: eventoElegido.cantidad,
      });
    }

    if (routing.puedeHablarVoz && !routing.audioSilenciado && routing.audioVolumen > 0) {
      hablarFraseTaberna(frase, {
        silenciado: routing.audioSilenciado,
        volumen: routing.audioVolumen,
        onStart: () => audioAmbienteTaberna.atenuarPorVoz(true),
        onEnd: () => audioAmbienteTaberna.atenuarPorVoz(false),
      });
    }
  }, [estadoSala]);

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
      <>
        <AccesoSalaModal
          estadoConexion={estadoConexion}
          errorMensaje={errorMensaje}
          viewMode={viewMode}
          desdeUrlTv={desdeUrlTv}
          onChangeViewMode={cambiarViewModeAcceso}
          onAbrirAyuda={abrirAyuda}
          onAbrirLegal={abrirLegal}
          onCrearSala={crearSala}
          onUnirseSala={unirseSala}
        />
        <ComoJugarModal abierto={ayudaAbierta} onCerrar={cerrarAyuda} />
        <LegalModal
          abierto={legalAbierto}
          onCerrar={cerrarLegal}
          tabInicial={legalTabInicial}
        />
        <CookieConsentBanner
          visible={!legalAbierto && !ayudaAbierta}
          onAbrirLegalCookies={abrirLegalCookies}
        />
      </>
    );
  }

  const esTv = soyEspectadorTv || effectiveViewMode === "tv";
  const esController = !esTv && effectiveViewMode === "controller";
  const mostrarSidebarEstadisticas = !esController && estadoSala.fase !== "SIN_INICIAR";

  const jugadoresActivos = estadoSala.jugadores.filter((j) => !esJugadorEspectadorTv(j));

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
      : mostrarSidebarEstadisticas
        ? "max-w-6xl"
        : "max-w-4xl";

  const tarjetaQrPermanenteTv = (
    <div
      aria-label="Código y QR de sala permanente para Smart TV"
      className="tavern-panel flex items-center justify-between gap-3 rounded-3xl border border-[#FFB703]/50 p-3.5"
    >
      <div className="rounded-xl border-2 border-[#FFD166]/80 bg-white p-1.5 shadow">
        <QRCodeSVG
          value={enlaceInvitacion}
          size={84}
          bgColor="#FFFFFF"
          fgColor="#070B13"
          level="M"
        />
      </div>
      <div className="min-w-0 flex-1 pr-1 text-left">
        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#FFD166]">
          <QrCode className="h-3 w-3" />
          Sala en directo
        </span>
        <p className="mt-0.5 font-mono text-2xl font-black tracking-[0.28em] text-white xl:text-3xl">
          {estadoSala.codigoSala}
        </p>
        <p className="text-[11px] font-semibold text-slate-400">
          Smart TV · Espectador (1/1)
        </p>
      </div>
    </div>
  );

  return (
    <div className="tavern-deck-bg flex min-h-[100dvh] w-full flex-col overflow-x-hidden text-amber-50/95">
      <div className="tavern-lantern-glow" aria-hidden="true" />

      {/* Cabecera náutica fija con código de sala, conexión, selector de vista y tira móvil (< 1024px) */}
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

            {/* Selector discreto + audio ambiental/voz + ayuda rápida + botón Salir */}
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

              <AudioControls
                audioCentralizadoEnTv={audioCentralizadoEnTv}
                esNarradorActivo={puedeHablarVoz}
                silenciado={audioSilenciado}
                volumen={audioVolumen}
                onToggleMute={toggleAudioSilenciado}
                onChangeVolumen={cambiarVolumenAudio}
              />

              <button
                type="button"
                onClick={() => {
                  vibrarSeguro(HAPTIC.tap);
                  abrirAyuda();
                }}
                aria-label="¿Cómo se juega?"
                title="¿Cómo se juega?"
                className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-xl border border-[#FFB703]/40 bg-[#0D1626] text-[#FFD166] transition hover:border-[#FFD166] hover:text-white active:scale-95"
              >
                <HelpCircle className="h-4 w-4" />
              </button>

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

          {/* Tira compacta de estadísticas para móviles (< 1024px) y lobby/mando */}
          <PlayerStatsBoard
            jugadores={estadoSala.jugadores}
            miJugadorId={estadoSala.miJugadorId}
            jugadorActivoId={estadoSala.jugadorActivoId}
            jugadorEnBarcoId={estadoSala.tableroBarco?.jugadorEnBarcoId ?? null}
            tragosPendientesPorJugador={estadoSala.tragosPendientesPorJugador}
            fase={estadoSala.fase}
            esTv={esTv}
            variant="strip"
            className={mostrarSidebarEstadisticas ? "lg:hidden" : ""}
          />
        </div>
      </header>

      {/* Alerta visual y háptica inmediata al recibir tragos (solo jugadores activos, UI local) */}
      {!soyEspectadorTv && (
        <DrinkAlertBanner alerta={alertaTragos} onDismiss={descartarAlertaTragos} />
      )}

      {/* Toast festivo de hitos y frases cómicas (solo en Smart TV si hay TV; o en todos los móviles si no hay TV) */}
      {puedeMostrarToastFiesta && (
        <PartyMilestoneToast
          hito={hitoFiesta}
          esTv={esTv}
          desplazarAbajo={Boolean(!soyEspectadorTv && alertaTragos)}
          onDismiss={descartarHitoFiesta}
        />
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

      {/* ZONA PRINCIPAL: tablero sincronizado + barra lateral de estadísticas (>= 1024px) */}
      <main
        className={[
          "relative z-10 mx-auto w-full flex-1 px-3.5 py-4 sm:px-5 sm:py-6",
          anchoContenedor,
          esTv ? "lg:px-8" : "",
        ].join(" ")}
      >
        <div
          className={
            mostrarSidebarEstadisticas
              ? "grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start xl:grid-cols-[minmax(0,1fr)_360px] xl:gap-6"
              : ""
          }
        >
          {/* Columna de tablero principal */}
          <div className="min-w-0 space-y-4">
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
                onAbrirAyuda={abrirAyuda}
                onAbrirLegal={abrirLegal}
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
                  esTv ? "max-w-4xl lg:p-9" : "max-w-3xl",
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

                <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1fr)_300px]">
                  <div className="space-y-4">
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
                      <div className="space-y-2.5">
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
                  </div>

                  {/* Slot publicitario 300x250 centrado en pantalla de resumen final */}
                  <AdBannerSlot slotType="rectangle" className="mx-auto" />
                </div>
              </section>
            )}

            {/* Placa QR permanente en Smart TV para pantallas < 1024px */}
            {esTv && estadoSala.fase !== "SIN_INICIAR" && (
              <div className="lg:hidden">{tarjetaQrPermanenteTv}</div>
            )}
          </div>

          {/* Barra lateral de estadísticas (>= 1024px) legible a 3 metros + QR permanente en TV */}
          {mostrarSidebarEstadisticas && (
            <aside className="hidden lg:sticky lg:top-[4.75rem] lg:flex lg:flex-col lg:gap-4">
              <PlayerStatsBoard
                jugadores={estadoSala.jugadores}
                miJugadorId={estadoSala.miJugadorId}
                jugadorActivoId={estadoSala.jugadorActivoId}
                jugadorEnBarcoId={estadoSala.tableroBarco?.jugadorEnBarcoId ?? null}
                tragosPendientesPorJugador={estadoSala.tragosPendientesPorJugador}
                fase={estadoSala.fase}
                esTv={esTv}
                variant="sidebar"
              />
              {esTv && tarjetaQrPermanenteTv}
            </aside>
          )}
        </div>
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

      {/* Modal guía rápida "¿Cómo se juega?" */}
      <ComoJugarModal abierto={ayudaAbierta} onCerrar={cerrarAyuda} />

      {/* Modal de información legal (Aviso Legal, Privacidad y Cookies) */}
      <LegalModal
        abierto={legalAbierto}
        onCerrar={cerrarLegal}
        tabInicial={legalTabInicial}
      />

      {/* Banner compacto de consentimiento de cookies: solo en Lobby/Resumen, nunca en partida activa */}
      <CookieConsentBanner
        visible={
          !legalAbierto &&
          !ayudaAbierta &&
          (estadoSala.fase === "SIN_INICIAR" || estadoSala.fase === "FINALIZADO")
        }
        onAbrirLegalCookies={abrirLegalCookies}
      />
    </div>
  );
};
