import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ErrorAccionPayload,
  EstadoSalaPayload,
  Palo,
  RolCliente,
  SesionSalaPayload,
} from "../types/protocol";
import { leerCodigoSalaDeUrl } from "../utils/haptics";

export type EstadoConexion =
  | "desconectado"
  | "conectando"
  | "conectado"
  | "reconectando"
  | "error";

interface SesionGuardada {
  codigoSala: string;
  jugadorId: string;
  sessionToken: string;
  wsUrl: string;
  nombreJugador: string;
}

const STORAGE_KEY = "el_barco_sesion_v1";

/**
 * Resuelve la URL WebSocket en cascada:
 * 1) Variable de entorno Vite `VITE_WS_URL` (producción WSS, p. ej. Render).
 * 2) Fallback dinámico en red local (`ws(s)://<hostname>:8080/ws/barco`).
 */
export function obtenerUrlWsPorDefecto(): string {
  const envUrl = import.meta.env.VITE_WS_URL?.trim();
  if (envUrl) {
    return envUrl;
  }
  if (typeof window === "undefined") return "ws://localhost:8080/ws/barco";
  const protocolo = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = window.location.hostname || "localhost";
  return `${protocolo}//${host}:8080/ws/barco`;
}

function leerSesionGuardada(): SesionGuardada | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SesionGuardada>;
    if (parsed.codigoSala && parsed.jugadorId && parsed.sessionToken && parsed.wsUrl) {
      return {
        codigoSala: parsed.codigoSala,
        jugadorId: parsed.jugadorId,
        sessionToken: parsed.sessionToken,
        wsUrl: parsed.wsUrl,
        nombreJugador: parsed.nombreJugador ?? "",
      };
    }
    return null;
  } catch {
    return null;
  }
}

function guardarSesion(sesion: SesionGuardada): void {
  const serializada = JSON.stringify(sesion);
  try {
    sessionStorage.setItem(STORAGE_KEY, serializada);
    localStorage.setItem(STORAGE_KEY, serializada);
  } catch {
    // Modo privado estricto en Safari: continuamos solo en memoria.
  }
}

function borrarSesion(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin efecto.
  }
}

export function useBarcoSocket() {
  const [estadoConexion, setEstadoConexion] = useState<EstadoConexion>("desconectado");
  const [estadoSala, setEstadoSala] = useState<EstadoSalaPayload | null>(null);
  const [errorMensaje, setErrorMensaje] = useState<string | null>(null);
  const [intentoReconexion, setIntentoReconexion] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const urlRef = useRef<string>(obtenerUrlWsPorDefecto());
  const nombreRef = useRef<string>("");
  const sesionRef = useRef<SesionGuardada | null>(null);
  const colaPendientesRef = useRef<string[]>([]);
  const desconexionManualRef = useRef<boolean>(false);
  const timerReconexionRef = useRef<number | null>(null);
  const intentosRef = useRef<number>(0);

  const limpiarTimer = useCallback(() => {
    if (timerReconexionRef.current !== null) {
      window.clearTimeout(timerReconexionRef.current);
      timerReconexionRef.current = null;
    }
  }, []);

  const abrirSocket = useCallback(
    (url: string, esReconexion: boolean) => {
      limpiarTimer();
      wsRef.current?.close(1000, "Nueva conexión");
      wsRef.current = null;
      urlRef.current = url;
      if (!esReconexion) {
        setEstadoConexion("conectando");
      }

      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (wsRef.current !== ws || desconexionManualRef.current) return;
        intentosRef.current = 0;
        setIntentoReconexion(0);
        setEstadoConexion("conectado");
        setErrorMensaje(null);

        if (esReconexion && sesionRef.current) {
          const s = sesionRef.current;
          ws.send(
            JSON.stringify({
              tipo: "RECONECTAR",
              payload: {
                codigoSala: s.codigoSala,
                jugadorId: s.jugadorId,
                sessionToken: s.sessionToken,
              },
            }),
          );
        }

        while (colaPendientesRef.current.length > 0) {
          const trama = colaPendientesRef.current.shift();
          if (trama) ws.send(trama);
        }
      };

      ws.onmessage = (event) => {
        if (wsRef.current !== ws) return;
        try {
          const msg = JSON.parse(String(event.data)) as { tipo?: string; payload?: unknown };
          if (msg.tipo === "SALA_CREADA" || msg.tipo === "UNIDO_A_SALA") {
            const p = msg.payload as SesionSalaPayload;
            const nueva: SesionGuardada = {
              codigoSala: p.codigoSala,
              jugadorId: p.jugadorId,
              sessionToken: p.sessionToken,
              wsUrl: urlRef.current,
              nombreJugador: nombreRef.current,
            };
            sesionRef.current = nueva;
            guardarSesion(nueva);
          } else if (msg.tipo === "ESTADO_SALA_ACTUALIZADO" || msg.tipo === "ESTADO_SALA") {
            const payload = msg.payload as EstadoSalaPayload;
            setEstadoSala(payload);
            setErrorMensaje(null);
            if (payload.miJugadorId && payload.sessionToken) {
              const actualizada: SesionGuardada = {
                codigoSala: payload.codigoSala,
                jugadorId: payload.miJugadorId,
                sessionToken: payload.sessionToken,
                wsUrl: urlRef.current,
                nombreJugador:
                  payload.jugadores.find((j) => j.id === payload.miJugadorId)?.nombre ??
                  nombreRef.current,
              };
              sesionRef.current = actualizada;
              guardarSesion(actualizada);
            }
          } else if (msg.tipo === "ERROR_ACCION") {
            const err = msg.payload as ErrorAccionPayload;
            setErrorMensaje(err.mensaje);
            if (err.codigo === "SESION_INVALIDA" || err.codigo === "SALA_NO_ENCONTRADA") {
              borrarSesion();
              sesionRef.current = null;
            }
          }
        } catch {
          setErrorMensaje("Error interpretando un mensaje del servidor");
        }
      };

      ws.onerror = () => {
        // El cierre inmediatamente posterior gestiona la reconexión exponencial.
      };

      ws.onclose = (ev) => {
        if (wsRef.current !== ws) return;
        wsRef.current = null;
        if (desconexionManualRef.current || ev.code === 1000) {
          setEstadoConexion("desconectado");
          return;
        }
        if (intentosRef.current >= 8) {
          setEstadoConexion("error");
          setErrorMensaje("No se pudo reconectar con el servidor WebSocket");
          return;
        }
        intentosRef.current += 1;
        const intento = intentosRef.current;
        const retrasoMs = Math.min(1000 * Math.pow(2, intento - 1), 20_000);
        setIntentoReconexion(intento);
        setEstadoConexion("reconectando");
        timerReconexionRef.current = window.setTimeout(() => {
          if (!desconexionManualRef.current) {
            abrirSocket(urlRef.current, true);
          }
        }, retrasoMs);
      };
    },
    [limpiarTimer],
  );

  const enviar = useCallback((tipo: string, payload: unknown) => {
    const trama = JSON.stringify({ tipo, payload });
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(trama);
    } else {
      colaPendientesRef.current.push(trama);
    }
  }, []);

  // Reconexión automática si el usuario recarga la página (respetando invitaciones nuevas ?room=XXXX)
  useEffect(() => {
    const guardada = leerSesionGuardada();
    const codigoEnUrl = leerCodigoSalaDeUrl();
    if (guardada && (!codigoEnUrl || guardada.codigoSala === codigoEnUrl)) {
      sesionRef.current = guardada;
      nombreRef.current = guardada.nombreJugador;
      desconexionManualRef.current = false;
      abrirSocket(guardada.wsUrl, true);
    }
    return () => {
      desconexionManualRef.current = true;
      limpiarTimer();
      wsRef.current?.close(1000, "Desmontado");
    };
  }, [abrirSocket, limpiarTimer]);

  const crearSala = useCallback(
    (wsUrl: string, nombreHost: string, rol: RolCliente = "JUGADOR") => {
      desconexionManualRef.current = false;
      intentosRef.current = 0;
      colaPendientesRef.current = [];
      const nombreLimpio = nombreHost.trim() || (rol === "ESPECTADOR_TV" ? "Smart TV" : "");
      nombreRef.current = nombreLimpio;
      sesionRef.current = null;
      borrarSesion();
      colaPendientesRef.current.push(
        JSON.stringify({
          tipo: "CREAR_SALA",
          payload: {
            nombreHost: nombreLimpio,
            rol,
            esEspectadorTv: rol === "ESPECTADOR_TV",
          },
        }),
      );
      abrirSocket(wsUrl.trim(), false);
    },
    [abrirSocket],
  );

  const unirseSala = useCallback(
    (wsUrl: string, codigoSala: string, nombreJugador: string, rol: RolCliente = "JUGADOR") => {
      desconexionManualRef.current = false;
      intentosRef.current = 0;
      colaPendientesRef.current = [];
      const nombreLimpio = nombreJugador.trim() || (rol === "ESPECTADOR_TV" ? "Smart TV" : "");
      nombreRef.current = nombreLimpio;
      sesionRef.current = null;
      borrarSesion();
      colaPendientesRef.current.push(
        JSON.stringify({
          tipo: "UNIRSE_SALA",
          payload: {
            codigoSala: codigoSala.trim().toUpperCase(),
            nombreJugador: nombreLimpio,
            rol,
            esEspectadorTv: rol === "ESPECTADOR_TV",
          },
        }),
      );
      abrirSocket(wsUrl.trim(), false);
    },
    [abrirSocket],
  );

  const cambiarRol = useCallback(
    (rol: RolCliente) => enviar("CAMBIAR_ROL", { rol }),
    [enviar],
  );

  const salirSala = useCallback(() => {
    desconexionManualRef.current = true;
    limpiarTimer();
    colaPendientesRef.current = [];
    sesionRef.current = null;
    borrarSesion();
    wsRef.current?.close(1000, "Salida manual");
    wsRef.current = null;
    setEstadoSala(null);
    setEstadoConexion("desconectado");
    setErrorMensaje(null);
  }, [limpiarTimer]);

  const iniciarPartida = useCallback(
    (cartasPorJugador = 4) => enviar("INICIAR_PARTIDA", { cartasPorJugador }),
    [enviar],
  );

  const destaparCartaPiramide = useCallback(
    () => enviar("DESTAPAR_CARTA_PIRAMIDE", {}),
    [enviar],
  );

  const descartarCartas = useCallback(
    (idsCartas: string[]) => enviar("DESCARTAR_CARTAS", { idsCartas }),
    [enviar],
  );

  const repartirTragos = useCallback(
    (asignaciones: Record<string, number>) => enviar("REPARTIR_TRAGOS", { asignaciones }),
    [enviar],
  );

  const sacarCartaDesempate = useCallback(
    (jugadorId: string) => enviar("SACAR_CARTA_DESEMPATE", { jugadorId }),
    [enviar],
  );

  const confirmarFinDesempate = useCallback(
    () => enviar("CONFIRMAR_FIN_DESEMPATE", { confirmar: true }),
    [enviar],
  );

  const responderBarco = useCallback(
    (paso: number, eleccionBooleana?: boolean, eleccionPalo?: Palo) =>
      enviar("RESPONDER_BARCO", {
        paso,
        eleccionBooleana: eleccionBooleana ?? null,
        eleccionPalo: eleccionPalo ?? null,
      }),
    [enviar],
  );

  const limpiarError = useCallback(() => setErrorMensaje(null), []);

  return {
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
  };
}
