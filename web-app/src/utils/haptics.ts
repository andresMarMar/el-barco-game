/** Patrones táctiles sutiles para interacciones en móvil. */
export const HAPTIC = {
  tap: 12,
  select: 18,
  cardFlip: 24,
  confirmDrink: 50,
  success: [22, 35, 34] as number[],
  drink: [85, 45, 85] as number[],
  tie: [45, 40, 45, 40, 70] as number[],
};

/**
 * Dispara feedback háptico de forma segura en dispositivos compatibles (Android Chrome / PWA).
 * En navegadores que no implementan Vibration API (p. ej. iOS Safari o escritorio) es un no-op silencioso.
 */
export function vibrarSeguro(patron: number | number[] = HAPTIC.drink): void {
  try {
    if (
      typeof navigator !== "undefined" &&
      "vibrate" in navigator &&
      typeof navigator.vibrate === "function"
    ) {
      navigator.vibrate(patron);
    }
  } catch {
    // Ignoramos restricciones de permisos o navegadores sin soporte háptico.
  }
}

/** Extrae y normaliza el código de sala del query param `?room=XXXX` (4 letras A-Z) si existe. */
export function leerCodigoSalaDeUrl(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = new URLSearchParams(window.location.search).get("room");
    if (!raw) return null;
    const limpio = raw.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
    return limpio.length === 4 ? limpio : null;
  } catch {
    return null;
  }
}

/** Construye el enlace compartible / QR para entrar directamente en [codigoSala]. */
export function construirEnlaceInvitacion(codigoSala: string): string {
  if (typeof window === "undefined") return `?room=${codigoSala}`;
  const url = new URL(window.location.href);
  url.search = `?room=${encodeURIComponent(codigoSala.trim().toUpperCase())}`;
  url.hash = "";
  return url.toString();
}
