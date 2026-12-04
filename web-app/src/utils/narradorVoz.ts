export interface OpcionesNarradorVoz {
  silenciado: boolean;
  volumen: number;
  onStart?: () => void;
  onEnd?: () => void;
}

let vozEspanolCache: SpeechSynthesisVoice | null = null;
let listenerRegistrado = false;
let safetyDuckTimer: number | null = null;

export function esNarradorVozSoportado(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.speechSynthesis?.speak === "function" &&
    typeof window.SpeechSynthesisUtterance === "function"
  );
}

function seleccionarVozEspanol(): SpeechSynthesisVoice | null {
  if (!esNarradorVozSoportado()) return null;
  try {
    const voces = window.speechSynthesis.getVoices();
    if (!voces || voces.length === 0) return vozEspanolCache;

    const esEs =
      voces.find((v) => v.lang.toLowerCase() === "es-es" && v.localService) ??
      voces.find((v) => v.lang.toLowerCase() === "es-es") ??
      voces.find((v) => v.lang.toLowerCase().startsWith("es-")) ??
      voces.find((v) => v.lang.toLowerCase() === "es") ??
      null;

    vozEspanolCache = esEs;
    return esEs;
  } catch {
    return null;
  }
}

function registrarListenerVoces(): void {
  if (listenerRegistrado || !esNarradorVozSoportado()) return;
  listenerRegistrado = true;
  try {
    seleccionarVozEspanol();
    window.speechSynthesis.addEventListener?.("voiceschanged", () => {
      seleccionarVozEspanol();
    });
  } catch {
    // Algunos navegadores móviles/Smart TV no implementan addEventListener en speechSynthesis.
  }
}

function limpiarTimerSeguridad(): void {
  if (safetyDuckTimer !== null) {
    window.clearTimeout(safetyDuckTimer);
    safetyDuckTimer = null;
  }
}

export function detenerNarracionVoz(): void {
  limpiarTimerSeguridad();
  if (!esNarradorVozSoportado()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Degradación silenciosa si el navegador bloquea cancel().
  }
}

/**
 * Locuta una frase en español (es-ES) con tono ligeramente grave (pitch 0.9, rate 0.95).
 * Respeta el silencio global y se degrada limpiamente si SpeechSynthesis no está disponible.
 */
export function hablarFraseTaberna(texto: string, opciones: OpcionesNarradorVoz): void {
  const limpio = texto.trim();
  if (!limpio || opciones.silenciado || opciones.volumen <= 0) return;
  if (!esNarradorVozSoportado()) return;

  registrarListenerVoces();

  try {
    limpiarTimerSeguridad();
    window.speechSynthesis.cancel();

    const utterance = new window.SpeechSynthesisUtterance(limpio);
    utterance.lang = "es-ES";
    utterance.pitch = 0.9;
    utterance.rate = 0.95;
    // La voz debe ser clara aunque la música ambiental esté al 20% por defecto
    utterance.volume = Math.max(0.35, Math.min(1, opciones.volumen * 1.8));

    const voz = seleccionarVozEspanol();
    if (voz) {
      utterance.voice = voz;
    }

    let finalizado = false;
    const cerrar = () => {
      if (finalizado) return;
      finalizado = true;
      limpiarTimerSeguridad();
      opciones.onEnd?.();
    };

    utterance.onstart = () => {
      opciones.onStart?.();
    };
    utterance.onend = cerrar;
    utterance.onerror = cerrar;

    // Respaldo por si algún navegador móvil/TV no dispara onend
    safetyDuckTimer = window.setTimeout(cerrar, 9500);

    window.speechSynthesis.speak(utterance);
  } catch {
    limpiarTimerSeguridad();
    opciones.onEnd?.();
  }
}
