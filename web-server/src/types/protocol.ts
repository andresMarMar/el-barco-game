export type Palo = "OROS" | "COPAS" | "ESPADAS" | "BASTOS";

export const VALORES_CARTA = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type ValorCarta = (typeof VALORES_CARTA)[number];

export type RolCliente = "JUGADOR" | "ESPECTADOR_TV";

export type FaseSala =
  | "SIN_INICIAR"
  | "PIRAMIDE"
  | "DESEMPATE"
  | "BARCO_PASO_1_PAR_IMPAR"
  | "BARCO_PASO_2_ARRIBA_ABAJO"
  | "BARCO_PASO_3_DENTRO_FUERA"
  | "BARCO_PASO_4_PALO"
  | "FINALIZADO";

export type ResultadoPasoBarco = "ACIERTO" | "FALLO" | "REPETIDA";

export type PasoBarco = 1 | 2 | 3 | 4;

export interface UltimoFalloBarcoDto {
  /** Identificador secuencial único del fallo para evitar redisparos en el cliente. */
  secuencia: number;
  /** Paso (1..4) en el que se produjo el fallo (`P1`, `P2`, `P3` o `P4`). */
  paso: PasoBarco;
  /** Carta exacta que provocó el fallo. */
  carta: CartaDto;
  /** Cartas acertadas en ese mismo intento antes del fallo (`P1..P{paso-1}`). */
  rachaPrevia: CartaDto[];
}

export interface CartaDto {
  id: string;
  numero: ValorCarta;
  palo: Palo;
}

export interface JugadorRemotoDto {
  id: string;
  nombre: string;
  esHost: boolean;
  conectado: boolean;
  tragosTotales: number;
  cantidadCartasMano: number;
  rol?: RolCliente;
  esEspectadorTv?: boolean;
}

export interface CartaPiramideDto {
  carta: CartaDto | null;
  fila: number;
  posicion: number;
  revelada: boolean;
  tragosAsignados: number;
}

export interface TableroPiramideDto {
  cartas: CartaPiramideDto[];
  indiceCartaActual: number;
}

export interface TableroBarcoDto {
  jugadorEnBarcoId: string | null;
  rachaBarco: CartaDto[];
  cartasBarcoReveladas: CartaDto[];
  tragosCastigoBarco: number;
  ultimoResultadoBarco: ResultadoPasoBarco | null;
  /** Última carta revelada en las pruebas de El Barco. */
  ultimaCarta?: CartaDto | null;
  /** Último paso (1..4) evaluado en El Barco. */
  ultimoPasoBarco?: PasoBarco | null;
  /** Detalle del fallo activo cuando `ultimoResultadoBarco === "FALLO"`. */
  ultimoFalloBarco?: UltimoFalloBarcoDto | null;
}

export interface InfoCartaDesempateDto {
  haSacado: boolean;
  carta: CartaDto | null;
}

export interface DesempateRemotoDto {
  contendientesIds: string[];
  ronda: number;
  resuelto: boolean;
  perdedorId: string | null;
  mensajeResultado: string | null;
  cartasExtraidas: Record<string, InfoCartaDesempateDto>;
}

export interface PermisosClienteDto {
  puedoAccionar: boolean;
  debeSacarDesempate: boolean;
}

export interface EstadoSalaPayload {
  codigoSala: string;
  fase: FaseSala;
  jugadorActivoId: string | null;
  jugadores: JugadorRemotoDto[];
  tableroPiramide: TableroPiramideDto | null;
  tableroBarco: TableroBarcoDto | null;
  desempate: DesempateRemotoDto | null;
  miManoPrivada: CartaDto[];
  permisosCliente: PermisosClienteDto;
  miJugadorId: string;
  miRol?: RolCliente;
  smartTvOcupada?: boolean;
  smartTvId?: string | null;
  sessionToken: string;
  cartasRestantesMazo: number;
  tragosPendientesPorJugador: Record<string, number>;
}

export interface SesionSalaPayload {
  codigoSala: string;
  jugadorId: string;
  sessionToken: string;
  rol?: RolCliente;
}

export interface ErrorAccionPayload {
  codigo: string;
  mensaje: string;
}

export interface SocketMessage<T = unknown> {
  tipo: string;
  payload: T;
}

export interface CrearSalaPayload {
  nombreHost: string;
  rol?: RolCliente;
  esEspectadorTv?: boolean;
}

export interface UnirseSalaPayload {
  codigoSala: string;
  nombreJugador: string;
  rol?: RolCliente;
  esEspectadorTv?: boolean;
}

export interface CambiarRolPayload {
  rol: RolCliente;
}

export interface ReconectarPayload {
  codigoSala: string;
  jugadorId: string;
  sessionToken: string;
}

export interface IniciarPartidaPayload {
  cartasPorJugador?: number;
}

export interface DescartarCartasPayload {
  jugadorId?: string;
  idsCartas: string[];
}

export interface RepartirTragosPayload {
  origenJugadorId?: string;
  asignaciones: Record<string, number>;
}

export interface SacarCartaDesempatePayload {
  jugadorId?: string;
}

export interface ResponderBarcoPayload {
  paso: number;
  eleccionBooleana?: boolean | null;
  eleccionPalo?: Palo | null;
}
