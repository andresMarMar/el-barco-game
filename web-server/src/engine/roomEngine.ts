import crypto from "node:crypto";
import { barajarCartas, crearBarajaEspanola, mazosNecesarios } from "./deck.js";
import {
  iniciarDesempate,
  registrarYResolverDesempate,
  serializarDesempatePublico,
  type DesempateInterno,
} from "./desempate.js";
import type {
  CartaDto,
  EstadoSalaPayload,
  FaseSala,
  Palo,
  PermisosClienteDto,
  ResultadoPasoBarco,
  SesionSalaPayload,
} from "../types/protocol.js";

export class RoomError extends Error {
  readonly codigo: string;

  constructor(codigo: string, mensaje: string) {
    super(mensaje);
    this.codigo = codigo;
  }
}

interface JugadorSala {
  id: string;
  nombre: string;
  sessionToken: string;
  esHost: boolean;
  conectado: boolean;
  tragosTotales: number;
  mano: CartaDto[];
}

interface CartaPiramideInterna {
  carta: CartaDto;
  fila: number;
  posicion: number;
  revelada: boolean;
  tragosAsignados: number;
}

interface SalaInterna {
  codigoSala: string;
  fase: FaseSala;
  jugadores: JugadorSala[];
  mazo: CartaDto[];
  descarte: CartaDto[];
  piramide: CartaPiramideInterna[];
  indiceCartaPiramideActual: number;
  tragosPendientesPorJugador: Record<string, number>;
  desempate: DesempateInterno | null;
  jugadorEnBarcoId: string | null;
  rachaBarco: CartaDto[];
  cartasBarcoReveladas: CartaDto[];
  tragosCastigoBarco: number;
  ultimoResultadoBarco: ResultadoPasoBarco | null;
}

const LETRAS_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const MAX_JUGADORES = 10;
const MIN_JUGADORES = 2;

export class RoomManager {
  private readonly salas = new Map<string, SalaInterna>();
  private readonly rng: () => number;

  constructor(rng: () => number = Math.random) {
    this.rng = rng;
  }

  get totalSalas(): number {
    return this.salas.size;
  }

  /** Crea una sala nueva de 4 letras y devuelve los datos de sesión del host. */
  crearSala(nombreHost: string): SesionSalaPayload {
    const limpio = nombreHost.trim();
    if (!limpio) {
      throw new RoomError("NOMBRE_INVALIDO", "Escribe un nombre para crear la sala");
    }
    const codigoSala = this.generarCodigoUnico();
    const jugador: JugadorSala = {
      id: "j1",
      nombre: limpio,
      sessionToken: this.generarToken(),
      esHost: true,
      conectado: true,
      tragosTotales: 0,
      mano: [],
    };
    this.salas.set(codigoSala, {
      codigoSala,
      fase: "SIN_INICIAR",
      jugadores: [jugador],
      mazo: [],
      descarte: [],
      piramide: [],
      indiceCartaPiramideActual: -1,
      tragosPendientesPorJugador: {},
      desempate: null,
      jugadorEnBarcoId: null,
      rachaBarco: [],
      cartasBarcoReveladas: [],
      tragosCastigoBarco: 0,
      ultimoResultadoBarco: null,
    });

    return {
      codigoSala,
      jugadorId: jugador.id,
      sessionToken: jugador.sessionToken,
    };
  }

  /** Une un jugador a una sala existente por código de 4 letras. */
  unirseSala(codigoSala: string, nombreJugador: string): SesionSalaPayload {
    const sala = this.obtenerSala(codigoSala);
    const limpio = nombreJugador.trim();
    if (!limpio) {
      throw new RoomError("NOMBRE_INVALIDO", "Escribe tu nombre para unirte");
    }
    if (sala.fase !== "SIN_INICIAR") {
      throw new RoomError("PARTIDA_EN_CURSO", "La partida ya ha comenzado en esta sala");
    }
    if (sala.jugadores.length >= MAX_JUGADORES) {
      throw new RoomError("SALA_LLENA", `La sala alcanzó el límite de ${MAX_JUGADORES} jugadores`);
    }
    if (sala.jugadores.some((j) => j.nombre.toLowerCase() === limpio.toLowerCase())) {
      throw new RoomError("NOMBRE_DUPLICADO", `Ya existe un jugador llamado "${limpio}" en la sala`);
    }

    const jugador: JugadorSala = {
      id: `j${sala.jugadores.length + 1}`,
      nombre: limpio,
      sessionToken: this.generarToken(),
      esHost: false,
      conectado: true,
      tragosTotales: 0,
      mano: [],
    };
    sala.jugadores.push(jugador);

    return {
      codigoSala: sala.codigoSala,
      jugadorId: jugador.id,
      sessionToken: jugador.sessionToken,
    };
  }

  /** Restaura una sesión existente validando `sessionToken`. */
  reconectar(codigoSala: string, jugadorId: string, sessionToken: string): SesionSalaPayload {
    const sala = this.obtenerSala(codigoSala);
    const jugador = sala.jugadores.find((j) => j.id === jugadorId);
    if (!jugador || jugador.sessionToken !== sessionToken) {
      throw new RoomError("SESION_INVALIDA", "Sesión expirada o credenciales inválidas");
    }
    jugador.conectado = true;
    return {
      codigoSala: sala.codigoSala,
      jugadorId: jugador.id,
      sessionToken: jugador.sessionToken,
    };
  }

  marcarDesconectado(codigoSala: string, jugadorId: string): boolean {
    const sala = this.salas.get(codigoSala.trim().toUpperCase());
    if (!sala) return false;
    const jugador = sala.jugadores.find((j) => j.id === jugadorId);
    if (!jugador) return false;
    jugador.conectado = false;
    return true;
  }

  /** Inicia (o reinicia) una partida en la sala repartiendo 4 o 5 cartas privadas por jugador. */
  iniciarPartida(codigoSala: string, solicitanteId: string, cartasPorJugador = 4): void {
    const sala = this.obtenerSala(codigoSala);
    const solicitante = this.obtenerJugador(sala, solicitanteId);
    if (!solicitante.esHost) {
      throw new RoomError("SOLO_HOST", "Solo el anfitrión puede iniciar la partida");
    }
    if (sala.jugadores.length < MIN_JUGADORES) {
      throw new RoomError("FALTAN_JUGADORES", `Se necesitan al menos ${MIN_JUGADORES} jugadores`);
    }
    const cartasPorMano = cartasPorJugador === 5 ? 5 : 4;
    const numMazos = mazosNecesarios(sala.jugadores.length, cartasPorMano);
    const barajada = barajarCartas(crearBarajaEspanola(numMazos), this.rng);

    const cartasPiramide = barajada.splice(0, 15);
    sala.piramide = this.construirPiramide(cartasPiramide);
    sala.indiceCartaPiramideActual = -1;
    sala.tragosPendientesPorJugador = {};
    sala.descarte = [];
    sala.desempate = null;
    sala.jugadorEnBarcoId = null;
    sala.rachaBarco = [];
    sala.cartasBarcoReveladas = [];
    sala.tragosCastigoBarco = 0;
    sala.ultimoResultadoBarco = null;

    for (const jugador of sala.jugadores) {
      jugador.mano = barajada.splice(0, cartasPorMano);
      jugador.tragosTotales = 0;
    }

    sala.mazo = barajada;
    sala.fase = "PIRAMIDE";
  }

  /** Destapa la siguiente carta de la pirámide; al completar las 15 cierra la pirámide. */
  destaparCartaPiramide(codigoSala: string, solicitanteId: string): void {
    const sala = this.obtenerSala(codigoSala);
    this.exigirFase(sala, "PIRAMIDE");
    const solicitante = this.obtenerJugador(sala, solicitanteId);
    if (!solicitante.esHost) {
      throw new RoomError("SOLO_HOST", "Solo el anfitrión puede destapar cartas de la pirámide");
    }
    const pendientes = this.totalTragosPendientes(sala);
    if (pendientes > 0) {
      throw new RoomError(
        "TRAGOS_PENDIENTES",
        `Quedan ${pendientes} tragos por repartir antes de continuar`,
      );
    }

    const siguiente = sala.indiceCartaPiramideActual + 1;
    if (siguiente >= sala.piramide.length) {
      this.cerrarPiramide(sala);
      return;
    }

    sala.piramide[siguiente].revelada = true;
    sala.indiceCartaPiramideActual = siguiente;
  }

  /** Permite a un jugador descartar cartas de su mano que coincidan con la carta activa de pirámide. */
  descartarCartas(codigoSala: string, jugadorId: string, idsCartas: string[]): void {
    const sala = this.obtenerSala(codigoSala);
    this.exigirFase(sala, "PIRAMIDE");
    const actual = sala.piramide[sala.indiceCartaPiramideActual];
    if (!actual || !actual.revelada) {
      throw new RoomError("SIN_CARTA_ACTIVA", "Aún no se ha destapado ninguna carta de la pirámide");
    }
    const jugador = this.obtenerJugador(sala, jugadorId);
    if (idsCartas.length === 0) {
      throw new RoomError("DESCARTES_VACIOS", "Selecciona al menos una carta para descartar");
    }
    const idsUnicos = new Set(idsCartas);
    if (idsUnicos.size !== idsCartas.length) {
      throw new RoomError("CARTAS_DUPLICADAS", "No puedes descartar la misma carta dos veces");
    }

    const cartasElegidas: CartaDto[] = [];
    for (const id of idsCartas) {
      const encontrada = jugador.mano.find((c) => c.id === id);
      if (!encontrada) {
        throw new RoomError("CARTA_NO_EN_MANO", "Una de las cartas seleccionadas no está en tu mano");
      }
      if (encontrada.numero !== actual.carta.numero) {
        throw new RoomError(
          "VALOR_NO_COINCIDE",
          `Solo puedes descartar cartas de valor ${actual.carta.numero}`,
        );
      }
      cartasElegidas.push(encontrada);
    }

    jugador.mano = jugador.mano.filter((c) => !idsUnicos.has(c.id));
    sala.descarte.push(...cartasElegidas);
    const tragosGanados = cartasElegidas.length * actual.tragosAsignados;
    sala.tragosPendientesPorJugador[jugador.id] =
      (sala.tragosPendientesPorJugador[jugador.id] ?? 0) + tragosGanados;
  }

  /** Reparte los tragos pendientes del jugador origen entre otros jugadores de la sala. */
  repartirTragos(
    codigoSala: string,
    origenJugadorId: string,
    asignaciones: Record<string, number>,
  ): void {
    const sala = this.obtenerSala(codigoSala);
    this.exigirFase(sala, "PIRAMIDE");
    this.obtenerJugador(sala, origenJugadorId);
    const pendientes = sala.tragosPendientesPorJugador[origenJugadorId] ?? 0;
    if (pendientes <= 0) {
      throw new RoomError("SIN_TRAGOS_PENDIENTES", "No tienes tragos pendientes de repartir");
    }

    const entradas = Object.entries(asignaciones).filter(([, cantidad]) => cantidad > 0);
    if (entradas.length === 0) {
      throw new RoomError("ASIGNACION_INVALIDA", "Debes asignar tragos al menos a un jugador");
    }

    let suma = 0;
    for (const [destinoId, cantidad] of entradas) {
      if (!Number.isInteger(cantidad) || cantidad <= 0) {
        throw new RoomError("ASIGNACION_INVALIDA", "Las cantidades de tragos deben ser positivas");
      }
      if (destinoId === origenJugadorId) {
        throw new RoomError("AUTO_REPARTO", "No puedes repartir tragos a ti mismo");
      }
      this.obtenerJugador(sala, destinoId);
      suma += cantidad;
    }

    if (suma !== pendientes) {
      throw new RoomError(
        "SUMA_INCORRECTA",
        `Debes repartir exactamente ${pendientes} tragos (enviados ${suma})`,
      );
    }

    for (const [destinoId, cantidad] of entradas) {
      const destino = this.obtenerJugador(sala, destinoId);
      destino.tragosTotales += cantidad;
    }
    delete sala.tragosPendientesPorJugador[origenJugadorId];
  }

  /** Extrae una carta del mazo para [jugadorId] en el duelo de desempate activo. */
  sacarCartaDesempate(codigoSala: string, jugadorId: string): void {
    const sala = this.obtenerSala(codigoSala);
    this.exigirFase(sala, "DESEMPATE");
    if (!sala.desempate) {
      throw new RoomError("SIN_DESEMPATE", "No hay ningún duelo de desempate activo");
    }
    if (sala.desempate.resuelto) {
      throw new RoomError("DESEMPATE_RESUELTO", "El duelo ya está resuelto; confirma para continuar");
    }
    if (!sala.desempate.contendientesIds.includes(jugadorId)) {
      throw new RoomError("NO_CONTENDIENTE", "No participas en este duelo de desempate");
    }
    if (sala.desempate.cartasExtraidas[jugadorId] !== null) {
      throw new RoomError("YA_SACO_CARTA", "Ya has sacado tu carta en esta ronda");
    }

    const carta = this.robarCarta(sala);
    const nombresPorId = Object.fromEntries(sala.jugadores.map((j) => [j.id, j.nombre]));
    const { estado, cartasEmpatadasADescartar } = registrarYResolverDesempate(
      sala.desempate,
      jugadorId,
      carta,
      nombresPorId,
    );

    sala.desempate = estado;
    if (cartasEmpatadasADescartar.length > 0) {
      sala.descarte.push(...cartasEmpatadasADescartar);
    }
  }

  /** Confirma el cierre del duelo resuelto, anota 1 trago al perdedor y pasa al Barco. */
  confirmarFinDesempate(codigoSala: string, solicitanteId: string): void {
    const sala = this.obtenerSala(codigoSala);
    this.exigirFase(sala, "DESEMPATE");
    const duelo = sala.desempate;
    if (!duelo || !duelo.resuelto || !duelo.perdedorId) {
      throw new RoomError("DESEMPATE_PENDIENTE", "El duelo de desempate aún no se ha resuelto");
    }
    const solicitante = this.obtenerJugador(sala, solicitanteId);
    if (!solicitante.esHost && solicitante.id !== duelo.perdedorId) {
      throw new RoomError("SIN_PERMISO", "Solo el anfitrión o el perdedor puede continuar al Barco");
    }

    const perdedor = this.obtenerJugador(sala, duelo.perdedorId);
    perdedor.tragosTotales += 1;

    for (const carta of Object.values(duelo.cartasExtraidas)) {
      if (carta) sala.descarte.push(carta);
    }

    sala.jugadorEnBarcoId = perdedor.id;
    sala.desempate = null;
    sala.fase = "BARCO_PASO_1_PAR_IMPAR";
  }

  /** Resuelve uno de los 4 pasos de la fase de El Barco para el jugador penalizado. */
  responderBarco(
    codigoSala: string,
    jugadorId: string,
    paso: number,
    eleccionBooleana?: boolean | null,
    eleccionPalo?: Palo | null,
  ): void {
    const sala = this.obtenerSala(codigoSala);
    if (!sala.jugadorEnBarcoId || sala.jugadorEnBarcoId !== jugadorId) {
      throw new RoomError("NO_ES_TU_TURNO", "Solo el jugador que está en El Barco puede responder");
    }

    const faseEsperada: Record<number, FaseSala> = {
      1: "BARCO_PASO_1_PAR_IMPAR",
      2: "BARCO_PASO_2_ARRIBA_ABAJO",
      3: "BARCO_PASO_3_DENTRO_FUERA",
      4: "BARCO_PASO_4_PALO",
    };
    const siguienteFase: Record<number, FaseSala> = {
      1: "BARCO_PASO_2_ARRIBA_ABAJO",
      2: "BARCO_PASO_3_DENTRO_FUERA",
      3: "BARCO_PASO_4_PALO",
      4: "FINALIZADO",
    };

    if (!faseEsperada[paso] || sala.fase !== faseEsperada[paso]) {
      throw new RoomError("FASE_INCORRECTA", `El paso ${paso} no corresponde a la fase ${sala.fase}`);
    }

    const carta = this.robarCarta(sala);
    let resultado: ResultadoPasoBarco = "FALLO";

    if (paso === 1) {
      if (typeof eleccionBooleana !== "boolean") {
        throw new RoomError("ELECCION_INVALIDA", "Indica par (true) o impar (false)");
      }
      resultado = (carta.numero % 2 === 0) === eleccionBooleana ? "ACIERTO" : "FALLO";
    } else if (paso === 2) {
      if (typeof eleccionBooleana !== "boolean") {
        throw new RoomError("ELECCION_INVALIDA", "Indica arriba (true) o abajo (false)");
      }
      const previa = sala.rachaBarco[sala.rachaBarco.length - 1];
      if (!previa || carta.numero === previa.numero) {
        resultado = "FALLO";
      } else {
        resultado = (carta.numero > previa.numero) === eleccionBooleana ? "ACIERTO" : "FALLO";
      }
    } else if (paso === 3) {
      if (typeof eleccionBooleana !== "boolean") {
        throw new RoomError("ELECCION_INVALIDA", "Indica dentro (true) o fuera (false)");
      }
      const valores = sala.rachaBarco.map((c) => c.numero);
      const minV = Math.min(...valores);
      const maxV = Math.max(...valores);
      if (carta.numero === minV || carta.numero === maxV) {
        resultado = "REPETIDA";
      } else {
        const dentro = carta.numero > minV && carta.numero < maxV;
        resultado = dentro === eleccionBooleana ? "ACIERTO" : "FALLO";
      }
    } else if (paso === 4) {
      if (!eleccionPalo) {
        throw new RoomError("ELECCION_INVALIDA", "Selecciona un palo");
      }
      resultado = carta.palo === eleccionPalo ? "ACIERTO" : "FALLO";
    }

    sala.cartasBarcoReveladas.push(carta);
    sala.ultimoResultadoBarco = resultado;

    const jugadorEnBarco = this.obtenerJugador(sala, jugadorId);
    if (resultado === "ACIERTO") {
      sala.rachaBarco.push(carta);
      sala.fase = siguienteFase[paso];
    } else if (resultado === "REPETIDA") {
      sala.descarte.push(carta);
      sala.tragosCastigoBarco += 1;
      jugadorEnBarco.tragosTotales += 1;
    } else {
      sala.descarte.push(...sala.rachaBarco, carta);
      sala.rachaBarco = [];
      sala.tragosCastigoBarco += 1;
      jugadorEnBarco.tragosTotales += 1;
      sala.fase = "BARCO_PASO_1_PAR_IMPAR";
    }
  }

  /** Devuelve los IDs de todos los jugadores registrados en [codigoSala]. */
  obtenerIdsJugadores(codigoSala: string): string[] {
    const sala = this.salas.get(codigoSala.trim().toUpperCase());
    return sala ? sala.jugadores.map((j) => j.id) : [];
  }

  /**
   * Construye la vista personalizada de [EstadoSalaPayload] para [paraJugadorId]:
   * - Solo expone `miManoPrivada` del jugador consultado.
   * - Oculta cartas boca abajo de la pirámide y cartas aún no reveladas del desempate.
   */
  construirEstadoParaCliente(codigoSala: string, paraJugadorId: string): EstadoSalaPayload {
    const sala = this.obtenerSala(codigoSala);
    const jugador = this.obtenerJugador(sala, paraJugadorId);

    const jugadorActivoId = this.calcularJugadorActivoId(sala);
    const permisosCliente = this.calcularPermisos(sala, jugador);

    return {
      codigoSala: sala.codigoSala,
      fase: sala.fase,
      jugadorActivoId,
      jugadores: sala.jugadores.map((j) => ({
        id: j.id,
        nombre: j.nombre,
        esHost: j.esHost,
        conectado: j.conectado,
        tragosTotales: j.tragosTotales,
        cantidadCartasMano: j.mano.length,
      })),
      tableroPiramide:
        sala.piramide.length > 0
          ? {
              cartas: sala.piramide.map((c) => ({
                carta: c.revelada ? c.carta : null,
                fila: c.fila,
                posicion: c.posicion,
                revelada: c.revelada,
                tragosAsignados: c.tragosAsignados,
              })),
              indiceCartaActual: sala.indiceCartaPiramideActual,
            }
          : null,
      tableroBarco:
        sala.jugadorEnBarcoId !== null
          ? {
              jugadorEnBarcoId: sala.jugadorEnBarcoId,
              rachaBarco: [...sala.rachaBarco],
              cartasBarcoReveladas: [...sala.cartasBarcoReveladas],
              tragosCastigoBarco: sala.tragosCastigoBarco,
              ultimoResultadoBarco: sala.ultimoResultadoBarco,
            }
          : null,
      desempate: sala.desempate ? serializarDesempatePublico(sala.desempate) : null,
      miManoPrivada: [...jugador.mano],
      permisosCliente,
      miJugadorId: jugador.id,
      sessionToken: jugador.sessionToken,
      cartasRestantesMazo: sala.mazo.length,
      tragosPendientesPorJugador: { ...sala.tragosPendientesPorJugador },
    };
  }

  /** Método auxiliar pensado para pruebas deterministas de escenarios concretos. */
  inyectarMazoParaTest(codigoSala: string, mazo: CartaDto[]): void {
    const sala = this.obtenerSala(codigoSala);
    sala.mazo = [...mazo];
  }

  // ──────────────────────────── Auxiliares internos ────────────────────────

  private construirPiramide(cartas: CartaDto[]): CartaPiramideInterna[] {
    const resultado: CartaPiramideInterna[] = [];
    let idx = 0;
    for (let fila = 5; fila >= 1; fila--) {
      for (let posicion = 0; posicion < fila; posicion++) {
        resultado.push({
          carta: cartas[idx++],
          fila,
          posicion,
          revelada: false,
          tragosAsignados: 6 - fila,
        });
      }
    }
    return resultado;
  }

  private cerrarPiramide(sala: SalaInterna): void {
    sala.descarte.push(...sala.piramide.map((c) => c.carta));
    const maxCartas = Math.max(...sala.jugadores.map((j) => j.mano.length));
    const empatados = sala.jugadores.filter((j) => j.mano.length === maxCartas).map((j) => j.id);

    if (empatados.length === 1) {
      sala.jugadorEnBarcoId = empatados[0];
      sala.desempate = null;
      sala.fase = "BARCO_PASO_1_PAR_IMPAR";
    } else {
      sala.jugadorEnBarcoId = null;
      sala.desempate = iniciarDesempate(empatados, 1);
      sala.fase = "DESEMPATE";
    }
  }

  private robarCarta(sala: SalaInterna): CartaDto {
    if (sala.mazo.length === 0) {
      if (sala.descarte.length === 0) {
        throw new RoomError("MAZO_AGOTADO", "No quedan cartas en el mazo ni en el descarte");
      }
      sala.mazo = barajarCartas(sala.descarte, this.rng);
      sala.descarte = [];
    }
    const carta = sala.mazo.shift();
    if (!carta) {
      throw new RoomError("MAZO_AGOTADO", "No quedan cartas disponibles");
    }
    return carta;
  }

  private calcularJugadorActivoId(sala: SalaInterna): string | null {
    if (sala.fase === "SIN_INICIAR" || sala.fase === "FINALIZADO") {
      return sala.jugadores.find((j) => j.esHost)?.id ?? null;
    }
    if (sala.fase === "PIRAMIDE") {
      const pendiente = Object.entries(sala.tragosPendientesPorJugador).find(([, n]) => n > 0);
      if (pendiente) return pendiente[0];
      return sala.jugadores.find((j) => j.esHost)?.id ?? null;
    }
    if (sala.fase === "DESEMPATE") {
      if (!sala.desempate) return null;
      if (sala.desempate.resuelto) return sala.desempate.perdedorId;
      return (
        sala.desempate.contendientesIds.find((id) => sala.desempate?.cartasExtraidas[id] === null) ??
        null
      );
    }
    return sala.jugadorEnBarcoId;
  }

  private calcularPermisos(sala: SalaInterna, jugador: JugadorSala): PermisosClienteDto {
    if (sala.fase === "SIN_INICIAR") {
      return {
        puedoAccionar: jugador.esHost && sala.jugadores.length >= MIN_JUGADORES,
        debeSacarDesempate: false,
      };
    }

    if (sala.fase === "PIRAMIDE") {
      const totalPendientes = this.totalTragosPendientes(sala);
      if (totalPendientes > 0) {
        return {
          puedoAccionar: (sala.tragosPendientesPorJugador[jugador.id] ?? 0) > 0,
          debeSacarDesempate: false,
        };
      }
      const actual = sala.piramide[sala.indiceCartaPiramideActual];
      const tieneCoincidencia =
        Boolean(actual?.revelada) && jugador.mano.some((c) => c.numero === actual.carta.numero);
      return {
        puedoAccionar: jugador.esHost || tieneCoincidencia,
        debeSacarDesempate: false,
      };
    }

    if (sala.fase === "DESEMPATE") {
      const duelo = sala.desempate;
      if (!duelo) {
        return { puedoAccionar: false, debeSacarDesempate: false };
      }
      const debeSacar =
        !duelo.resuelto &&
        duelo.contendientesIds.includes(jugador.id) &&
        duelo.cartasExtraidas[jugador.id] === null;
      const puedeConfirmar = duelo.resuelto && (jugador.esHost || jugador.id === duelo.perdedorId);
      return {
        puedoAccionar: puedeConfirmar,
        debeSacarDesempate: debeSacar,
      };
    }

    if (sala.fase === "FINALIZADO") {
      return {
        puedoAccionar: jugador.esHost,
        debeSacarDesempate: false,
      };
    }

    return {
      puedoAccionar: sala.jugadorEnBarcoId === jugador.id,
      debeSacarDesempate: false,
    };
  }

  private totalTragosPendientes(sala: SalaInterna): number {
    return Object.values(sala.tragosPendientesPorJugador).reduce((acc, v) => acc + v, 0);
  }

  private obtenerSala(codigoSala: string): SalaInterna {
    const normalizado = codigoSala.trim().toUpperCase();
    const sala = this.salas.get(normalizado);
    if (!sala) {
      throw new RoomError("SALA_NO_ENCONTRADA", `No existe ninguna sala con el código "${normalizado}"`);
    }
    return sala;
  }

  private obtenerJugador(sala: SalaInterna, jugadorId: string): JugadorSala {
    const jugador = sala.jugadores.find((j) => j.id === jugadorId);
    if (!jugador) {
      throw new RoomError("JUGADOR_DESCONOCIDO", `Jugador "${jugadorId}" no encontrado en la sala`);
    }
    return jugador;
  }

  private exigirFase(sala: SalaInterna, esperada: FaseSala): void {
    if (sala.fase !== esperada) {
      throw new RoomError("FASE_INCORRECTA", `Acción no permitida en fase ${sala.fase}`);
    }
  }

  private generarCodigoUnico(): string {
    for (let intento = 0; intento < 500; intento++) {
      let codigo = "";
      for (let i = 0; i < 4; i++) {
        codigo += LETRAS_CODIGO[Math.floor(this.rng() * LETRAS_CODIGO.length)];
      }
      if (!this.salas.has(codigo)) return codigo;
    }
    throw new RoomError("SIN_CODIGOS", "No hay códigos de sala disponibles");
  }

  private generarToken(): string {
    return crypto.randomBytes(16).toString("hex");
  }
}
