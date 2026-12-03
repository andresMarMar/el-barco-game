import { nombreLegibleCarta, nombreValorCarta } from "./deck.js";
import type { CartaDto, DesempateRemotoDto, InfoCartaDesempateDto } from "../types/protocol.js";

export interface DesempateInterno {
  contendientesIds: string[];
  cartasExtraidas: Record<string, CartaDto | null>;
  ronda: number;
  perdedorId: string | null;
  resuelto: boolean;
  mensajeResultado: string | null;
}

export interface ResultadoResolucionDesempate {
  estado: DesempateInterno;
  cartasEmpatadasADescartar: CartaDto[];
}

export function iniciarDesempate(contendientesIds: string[], ronda = 1): DesempateInterno {
  const cartasExtraidas: Record<string, CartaDto | null> = {};
  for (const id of contendientesIds) {
    cartasExtraidas[id] = null;
  }
  return {
    contendientesIds: [...contendientesIds],
    cartasExtraidas,
    ronda,
    perdedorId: null,
    resuelto: false,
    mensajeResultado: null,
  };
}

/**
 * Registra la carta extraída por [jugadorId] y resuelve el duelo cuando todos los
 * contendientes han sacado:
 * - Carta de mayor valor numérico pierde (`perdedorId`, `resuelto = true`).
 * - Empate de valor numérico: incrementa `ronda`, limpia las cartas extraídas y reinicia
 *   el duelo manteniendo a los empatados (devolviendo las cartas empatadas al descarte).
 */
export function registrarYResolverDesempate(
  actual: DesempateInterno,
  jugadorId: string,
  carta: CartaDto,
  nombresPorId: Record<string, string>,
): ResultadoResolucionDesempate {
  if (actual.resuelto) {
    throw new Error("El duelo de desempate ya está resuelto; confirma para continuar");
  }
  if (!actual.contendientesIds.includes(jugadorId)) {
    throw new Error("No participas en este duelo de desempate");
  }
  if (actual.cartasExtraidas[jugadorId] !== null) {
    throw new Error("Ya has sacado carta en esta ronda");
  }

  const nuevasCartas: Record<string, CartaDto | null> = {
    ...actual.cartasExtraidas,
    [jugadorId]: carta,
  };

  const todosSacaron = actual.contendientesIds.every((id) => nuevasCartas[id] !== null);
  if (!todosSacaron) {
    return {
      estado: {
        ...actual,
        cartasExtraidas: nuevasCartas,
        mensajeResultado: null,
      },
      cartasEmpatadasADescartar: [],
    };
  }

  const cartasRonda = actual.contendientesIds.map((id) => ({
    jugadorId: id,
    carta: nuevasCartas[id] as CartaDto,
  }));

  const maxValor = Math.max(...cartasRonda.map((entry) => entry.carta.numero));
  const empatadosEnMax = cartasRonda.filter((entry) => entry.carta.numero === maxValor);

  if (empatadosEnMax.length === 1) {
    const perdedor = empatadosEnMax[0];
    const nombre = nombresPorId[perdedor.jugadorId] ?? perdedor.jugadorId;
    return {
      estado: {
        ...actual,
        cartasExtraidas: nuevasCartas,
        perdedorId: perdedor.jugadorId,
        resuelto: true,
        mensajeResultado: `${nombre} pierde con ${nombreLegibleCarta(perdedor.carta)} y bebe.`,
      },
      cartasEmpatadasADescartar: [],
    };
  }

  const siguienteRonda = actual.ronda + 1;
  const idsEmpatados = empatadosEnMax.map((entry) => entry.jugadorId);
  const limpias: Record<string, CartaDto | null> = {};
  for (const id of idsEmpatados) {
    limpias[id] = null;
  }

  return {
    estado: {
      contendientesIds: idsEmpatados,
      cartasExtraidas: limpias,
      ronda: siguienteRonda,
      perdedorId: null,
      resuelto: false,
      mensajeResultado: `¡Empate a ${nombreValorCarta(maxValor)} (${maxValor})! Ronda ${siguienteRonda}: volved a sacar carta.`,
    },
    cartasEmpatadasADescartar: cartasRonda.map((entry) => entry.carta),
  };
}

/**
 * Serializa el estado del desempate ocultando el valor real de las cartas hasta que
 * `resuelto === true` para evitar filtraciones antes del volteo 3D sincronizado.
 */
export function serializarDesempatePublico(estado: DesempateInterno): DesempateRemotoDto {
  const cartasExtraidas: Record<string, InfoCartaDesempateDto> = {};
  for (const id of estado.contendientesIds) {
    const carta = estado.cartasExtraidas[id];
    cartasExtraidas[id] = {
      haSacado: carta !== null,
      carta: estado.resuelto ? carta : null,
    };
  }
  return {
    contendientesIds: [...estado.contendientesIds],
    ronda: estado.ronda,
    resuelto: estado.resuelto,
    perdedorId: estado.perdedorId,
    mensajeResultado: estado.mensajeResultado,
    cartasExtraidas,
  };
}
