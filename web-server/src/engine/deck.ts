import { VALORES_CARTA, type CartaDto, type Palo, type ValorCarta } from "../types/protocol.js";

export const PALOS: readonly Palo[] = ["OROS", "COPAS", "ESPADAS", "BASTOS"] as const;
export const NUMEROS_VALIDOS: readonly ValorCarta[] = VALORES_CARTA;
export const CARTAS_POR_MAZO = PALOS.length * NUMEROS_VALIDOS.length;

export function nombreValorCarta(numero: number): string {
  switch (numero) {
    case 1:
      return "As";
    case 10:
      return "Sota";
    case 11:
      return "Caballo";
    case 12:
      return "Rey";
    default:
      return String(numero);
  }
}

export function nombrePaloUi(palo: Palo): string {
  switch (palo) {
    case "OROS":
      return "Oros";
    case "COPAS":
      return "Copas";
    case "ESPADAS":
      return "Espadas";
    case "BASTOS":
      return "Bastos";
  }
}

export function nombreLegibleCarta(carta: CartaDto): string {
  return `${nombreValorCarta(carta.numero)} de ${nombrePaloUi(carta.palo)}`;
}

/** Crea una o más barajas españolas completas de 48 cartas (1 al 12, incluyendo 8 y 9) con IDs únicos. */
export function crearBarajaEspanola(mazos = 1): CartaDto[] {
  if (mazos < 1) {
    throw new Error("El número de mazos debe ser al menos 1");
  }
  const cartas: CartaDto[] = [];
  for (let m = 0; m < mazos; m++) {
    const sufijo = m === 0 ? "" : `_M${m + 1}`;
    for (const palo of PALOS) {
      for (const numero of NUMEROS_VALIDOS) {
        cartas.push({
          id: `${palo}_${numero}${sufijo}`,
          numero,
          palo,
        });
      }
    }
  }
  return cartas;
}

/** Barajado Fisher-Yates determinista con generador [rng] inyectable. */
export function barajarCartas(cartas: readonly CartaDto[], rng: () => number = Math.random): CartaDto[] {
  const copia = [...cartas];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Calcula cuántos mazos de 48 cartas se necesitan para pirámide (15) + manos + reserva mínima (1). */
export function mazosNecesarios(numJugadores: number, cartasPorJugador: number): number {
  const requeridas = 15 + numJugadores * cartasPorJugador + 1;
  return Math.max(1, Math.ceil(requeridas / CARTAS_POR_MAZO));
}
