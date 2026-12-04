import type { Palo } from "../types/protocol";

export type PaloSlug = "oros" | "copas" | "espadas" | "bastos";

/** Rangos oficiales de la baraja española de 40 cartas (sin 8 ni 9). */
export const RANGOS_BARAJA_40 = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] as const;
export type RangoBaraja40 = (typeof RANGOS_BARAJA_40)[number];

export const PALOS_ORDEN: readonly Palo[] = ["OROS", "COPAS", "ESPADAS", "BASTOS"] as const;

export interface MetaPalo {
  palo: Palo;
  slug: PaloSlug;
  nombre: string;
  /** Número de cortes ("pintas") tradicionales en el marco superior/inferior. */
  pintas: 0 | 1 | 2 | 3;
  descripcionPinta: string;
  primary: string;
  ink: string;
  frame: string;
  robe: string;
  softTint: string;
  badgeBorder: string;
  badgeText: string;
}

export const PALO_META: Record<Palo, MetaPalo> = {
  OROS: {
    palo: "OROS",
    slug: "oros",
    nombre: "Oros",
    pintas: 0,
    descripcionPinta: "Marco continuo",
    primary: "#E6A100",
    ink: "#8A5600",
    frame: "#B57B00",
    robe: "#B91C1C",
    softTint: "rgba(255, 183, 3, 0.14)",
    badgeBorder: "border-amber-400/50",
    badgeText: "text-amber-300",
  },
  COPAS: {
    palo: "COPAS",
    slug: "copas",
    nombre: "Copas",
    pintas: 1,
    descripcionPinta: "1 corte en marco",
    primary: "#C81E32",
    ink: "#9F1224",
    frame: "#A81C2E",
    robe: "#9F1224",
    softTint: "rgba(239, 35, 60, 0.14)",
    badgeBorder: "border-rose-400/50",
    badgeText: "text-rose-300",
  },
  ESPADAS: {
    palo: "ESPADAS",
    slug: "espadas",
    nombre: "Espadas",
    pintas: 2,
    descripcionPinta: "2 cortes en marco",
    primary: "#1D5FA7",
    ink: "#13427A",
    frame: "#1A4F8C",
    robe: "#16447A",
    softTint: "rgba(56, 139, 232, 0.15)",
    badgeBorder: "border-sky-400/50",
    badgeText: "text-sky-300",
  },
  BASTOS: {
    palo: "BASTOS",
    slug: "bastos",
    nombre: "Bastos",
    pintas: 3,
    descripcionPinta: "3 cortes en marco",
    primary: "#237A37",
    ink: "#165224",
    frame: "#1C632D",
    robe: "#1D5E2C",
    softTint: "rgba(6, 214, 160, 0.14)",
    badgeBorder: "border-emerald-400/50",
    badgeText: "text-emerald-300",
  },
};

const SLUG_A_PALO: Record<PaloSlug, Palo> = {
  oros: "OROS",
  copas: "COPAS",
  espadas: "ESPADAS",
  bastos: "BASTOS",
};

/** Mapea de forma segura identificadores de palo en mayúsculas o minúsculas al tipo `Palo` del protocolo. */
export function normalizarPalo(palo: Palo | PaloSlug | string): Palo {
  const clave = String(palo).trim().toLowerCase() as PaloSlug;
  return SLUG_A_PALO[clave] ?? "OROS";
}

export function paloASlug(palo: Palo | PaloSlug | string): PaloSlug {
  return PALO_META[normalizarPalo(palo)].slug;
}

export function esRangoBaraja40(numero: number): numero is RangoBaraja40 {
  return (RANGOS_BARAJA_40 as readonly number[]).includes(numero);
}

/** Valida que el rango pertenezca a la baraja de 40 cartas (1-7, 10, 11, 12; nunca 8 ni 9). */
export function asegurarRangoBaraja40(numero: number): RangoBaraja40 {
  if (esRangoBaraja40(numero)) return numero;
  if (numero <= 1) return 1;
  if (numero === 8) return 7;
  if (numero === 9) return 10;
  return 12;
}

export function esFiguraEspanola(numero: number): boolean {
  return numero === 10 || numero === 11 || numero === 12;
}

export function etiquetaFigura(numero: number): string | null {
  switch (numero) {
    case 1:
      return "AS";
    case 10:
      return "SOTA";
    case 11:
      return "CABALLO";
    case 12:
      return "REY";
    default:
      return null;
  }
}

/**
 * Calcula los mazos de 40 cartas necesarios con la misma fórmula del servidor:
 * pirámide (15) + manos + reserva mínima (1).
 */
export function calcularInfoMultimazo(numJugadores: number, cartasPorJugador: 4 | 5 = 4) {
  const jugadoresClamped = Math.max(2, Math.min(10, numJugadores));
  const cartasRequeridas = 15 + jugadoresClamped * cartasPorJugador + 1;
  const mazos = Math.max(1, Math.ceil(cartasRequeridas / 40));
  const totalCartas = mazos * 40;
  const cartasEnJuegoInicial = 15 + jugadoresClamped * cartasPorJugador;
  const reservaInicial = totalCartas - cartasEnJuegoInicial;
  return {
    mazos,
    esMultimazo: mazos > 1,
    totalCartas,
    reservaInicial,
  };
}
