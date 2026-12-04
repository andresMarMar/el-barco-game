import http, { type IncomingMessage, type ServerResponse } from "node:http";
import { WebSocketServer, WebSocket, type RawData } from "ws";
import { RoomError, RoomManager, normalizarRolCliente } from "./engine/roomEngine.js";
import type {
  CambiarRolPayload,
  CrearSalaPayload,
  DescartarCartasPayload,
  ErrorAccionPayload,
  IniciarPartidaPayload,
  ReconectarPayload,
  RepartirTragosPayload,
  ResponderBarcoPayload,
  SacarCartaDesempatePayload,
  SesionSalaPayload,
  SocketMessage,
  UnirseSalaPayload,
} from "./types/protocol.js";

interface ConexionCliente {
  ws: WebSocket;
  codigoSala: string | null;
  jugadorId: string | null;
  vivo: boolean;
}

export interface BarcoServerInstance {
  httpServer: http.Server;
  wss: WebSocketServer;
  roomManager: RoomManager;
  close: () => Promise<void>;
}

function rawDataToString(data: RawData): string {
  if (Buffer.isBuffer(data)) return data.toString("utf8");
  if (Array.isArray(data)) return Buffer.concat(data).toString("utf8");
  return Buffer.from(data).toString("utf8");
}

function enviarMensaje<T>(ws: WebSocket, tipo: string, payload: T): void {
  if (ws.readyState === WebSocket.OPEN) {
    const trama: SocketMessage<T> = { tipo, payload };
    ws.send(JSON.stringify(trama));
  }
}

function enviarError(ws: WebSocket, codigo: string, mensaje: string): void {
  const payload: ErrorAccionPayload = { codigo, mensaje };
  enviarMensaje(ws, "ERROR_ACCION", payload);
}

/** Crea el servidor HTTP + WebSocket de El Barco (escucha en todas las rutas WS, p. ej. `/` y `/ws/barco`). */
export function createBarcoServer(roomManager: RoomManager = new RoomManager()): BarcoServerInstance {
  const conexionesPorSala = new Map<string, Map<string, ConexionCliente>>();

  const registrarSocket = (codigoSala: string, jugadorId: string, conn: ConexionCliente): void => {
    conn.codigoSala = codigoSala;
    conn.jugadorId = jugadorId;
    let mapa = conexionesPorSala.get(codigoSala);
    if (!mapa) {
      mapa = new Map<string, ConexionCliente>();
      conexionesPorSala.set(codigoSala, mapa);
    }
    mapa.set(jugadorId, conn);
  };

  const difundirEstadoSala = (codigoSala: string): void => {
    const mapa = conexionesPorSala.get(codigoSala);
    if (!mapa) return;
    for (const [jugadorId, conn] of mapa.entries()) {
      if (conn.ws.readyState !== WebSocket.OPEN) continue;
      try {
        const estadoPrivado = roomManager.construirEstadoParaCliente(codigoSala, jugadorId);
        enviarMensaje(conn.ws, "ESTADO_SALA_ACTUALIZADO", estadoPrivado);
      } catch {
        // Ignoramos sockets ya desconectados o sesiones eliminadas.
      }
    }
  };

  const httpServer = http.createServer((req: IncomingMessage, res: ServerResponse) => {
    if (req.url === "/health" || req.url?.startsWith("/health?")) {
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      });
      if (req.method === "HEAD") {
        res.end();
        return;
      }
      res.end(
        JSON.stringify({
          ok: true,
          service: "el-barco-ws-server",
          salasActivas: roomManager.totalSalas,
          uptimeSec: Math.floor(process.uptime()),
        }),
      );
      return;
    }
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("El Barco WebSocket Server activo. Conéctate vía wss://<host>/ws/barco\n");
  });

  const wss = new WebSocketServer({ server: httpServer });

  const intervaloPing = setInterval(() => {
    for (const mapa of conexionesPorSala.values()) {
      for (const conn of mapa.values()) {
        if (!conn.vivo) {
          conn.ws.terminate();
          continue;
        }
        conn.vivo = false;
        if (conn.ws.readyState === WebSocket.OPEN) {
          conn.ws.ping();
        }
      }
    }
  }, 25_000);

  wss.on("connection", (ws: WebSocket) => {
    const conn: ConexionCliente = {
      ws,
      codigoSala: null,
      jugadorId: null,
      vivo: true,
    };

    ws.on("pong", () => {
      conn.vivo = true;
    });

    ws.on("message", (data: RawData) => {
      conn.vivo = true;
      let mensaje: SocketMessage;
      try {
        mensaje = JSON.parse(rawDataToString(data)) as SocketMessage;
      } catch {
        enviarError(ws, "JSON_INVALIDO", "No se pudo interpretar el mensaje JSON");
        return;
      }

      if (!mensaje || typeof mensaje.tipo !== "string") {
        enviarError(ws, "MENSAJE_INVALIDO", "Falta el campo 'tipo' en el mensaje");
        return;
      }

      try {
        switch (mensaje.tipo) {
          case "CREAR_SALA": {
            const p = mensaje.payload as CrearSalaPayload;
            const rol = normalizarRolCliente(p?.rol, p?.esEspectadorTv);
            const sesion: SesionSalaPayload = roomManager.crearSala(p?.nombreHost ?? "", rol);
            registrarSocket(sesion.codigoSala, sesion.jugadorId, conn);
            enviarMensaje(ws, "SALA_CREADA", sesion);
            difundirEstadoSala(sesion.codigoSala);
            break;
          }

          case "UNIRSE_SALA": {
            const p = mensaje.payload as UnirseSalaPayload;
            const rol = normalizarRolCliente(p?.rol, p?.esEspectadorTv);
            const sesion: SesionSalaPayload = roomManager.unirseSala(
              p?.codigoSala ?? "",
              p?.nombreJugador ?? "",
              rol,
            );
            registrarSocket(sesion.codigoSala, sesion.jugadorId, conn);
            enviarMensaje(ws, "UNIDO_A_SALA", sesion);
            difundirEstadoSala(sesion.codigoSala);
            break;
          }

          case "CAMBIAR_ROL": {
            const { codigoSala, jugadorId } = exigirSesion(conn);
            const p = mensaje.payload as CambiarRolPayload;
            const rol = normalizarRolCliente(p?.rol);
            roomManager.cambiarRol(codigoSala, jugadorId, rol);
            difundirEstadoSala(codigoSala);
            break;
          }

          case "RECONECTAR": {
            const p = mensaje.payload as ReconectarPayload;
            const sesion = roomManager.reconectar(
              p?.codigoSala ?? "",
              p?.jugadorId ?? "",
              p?.sessionToken ?? "",
            );
            registrarSocket(sesion.codigoSala, sesion.jugadorId, conn);
            enviarMensaje(ws, "UNIDO_A_SALA", sesion);
            difundirEstadoSala(sesion.codigoSala);
            break;
          }

          case "INICIAR_PARTIDA": {
            const { codigoSala, jugadorId } = exigirSesion(conn);
            const p = (mensaje.payload ?? {}) as IniciarPartidaPayload;
            roomManager.iniciarPartida(codigoSala, jugadorId, p.cartasPorJugador ?? 4);
            difundirEstadoSala(codigoSala);
            break;
          }

          case "DESTAPAR_CARTA_PIRAMIDE": {
            const { codigoSala, jugadorId } = exigirSesion(conn);
            roomManager.destaparCartaPiramide(codigoSala, jugadorId);
            difundirEstadoSala(codigoSala);
            break;
          }

          case "DESCARTAR_CARTAS": {
            const { codigoSala, jugadorId } = exigirSesion(conn);
            const p = mensaje.payload as DescartarCartasPayload;
            roomManager.descartarCartas(codigoSala, jugadorId, p?.idsCartas ?? []);
            difundirEstadoSala(codigoSala);
            break;
          }

          case "REPARTIR_TRAGOS": {
            const { codigoSala, jugadorId } = exigirSesion(conn);
            const p = mensaje.payload as RepartirTragosPayload;
            roomManager.repartirTragos(codigoSala, jugadorId, p?.asignaciones ?? {});
            difundirEstadoSala(codigoSala);
            break;
          }

          case "SACAR_CARTA_DESEMPATE": {
            const { codigoSala, jugadorId } = exigirSesion(conn);
            const p = (mensaje.payload ?? {}) as SacarCartaDesempatePayload;
            if (p.jugadorId && p.jugadorId !== jugadorId) {
              throw new RoomError("IDENTIDAD_INVALIDA", "Solo puedes sacar tu propia carta en el desempate");
            }
            roomManager.sacarCartaDesempate(codigoSala, jugadorId);
            difundirEstadoSala(codigoSala);
            break;
          }

          case "CONFIRMAR_FIN_DESEMPATE": {
            const { codigoSala, jugadorId } = exigirSesion(conn);
            roomManager.confirmarFinDesempate(codigoSala, jugadorId);
            difundirEstadoSala(codigoSala);
            break;
          }

          case "RESPONDER_BARCO": {
            const { codigoSala, jugadorId } = exigirSesion(conn);
            const p = mensaje.payload as ResponderBarcoPayload;
            roomManager.responderBarco(
              codigoSala,
              jugadorId,
              p?.paso ?? 0,
              p?.eleccionBooleana,
              p?.eleccionPalo,
            );
            difundirEstadoSala(codigoSala);
            break;
          }

          default:
            enviarError(ws, "EVENTO_NO_SOPORTADO", `Tipo de evento desconocido: ${mensaje.tipo}`);
        }
      } catch (err) {
        if (err instanceof RoomError) {
          enviarError(ws, err.codigo, err.message);
        } else if (err instanceof Error) {
          enviarError(ws, "ERROR_INTERNO", err.message);
        } else {
          enviarError(ws, "ERROR_INTERNO", "Error inesperado procesando la acción");
        }
      }
    });

    ws.on("close", () => {
      if (conn.codigoSala && conn.jugadorId) {
        const mapa = conexionesPorSala.get(conn.codigoSala);
        if (mapa?.get(conn.jugadorId) === conn) {
          mapa.delete(conn.jugadorId);
          roomManager.marcarDesconectado(conn.codigoSala, conn.jugadorId);
          difundirEstadoSala(conn.codigoSala);
        }
      }
    });
  });

  const close = async (): Promise<void> => {
    clearInterval(intervaloPing);
    for (const client of wss.clients) {
      client.terminate();
    }
    await new Promise<void>((resolve) => wss.close(() => resolve()));
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
  };

  return { httpServer, wss, roomManager, close };
}

function exigirSesion(conn: ConexionCliente): { codigoSala: string; jugadorId: string } {
  if (!conn.codigoSala || !conn.jugadorId) {
    throw new RoomError("SIN_SESION", "Debes crear o unirte a una sala primero");
  }
  return { codigoSala: conn.codigoSala, jugadorId: conn.jugadorId };
}
