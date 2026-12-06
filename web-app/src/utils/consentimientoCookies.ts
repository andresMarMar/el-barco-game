import { useCallback, useEffect, useState } from "react";

export const COOKIE_CONSENT_STORAGE_KEY = "el_barco_cookie_consent_v1";

export type EstadoConsentimientoAds = "pendiente" | "aceptado" | "rechazado";

export interface PreferenciasCookies {
  /** Almacenamiento técnico estrictamente necesario (sesión, vista y audio): siempre activo. */
  tecnicas: true;
  /** Cookies y scripts de publicidad / analítica de terceros (requiere consentimiento explícito). */
  publicidad: boolean;
  /** Estado explícito de la decisión del usuario. */
  estado: EstadoConsentimientoAds;
  /** Marca temporal ISO de la última decisión registrada. */
  actualizadoEn: string | null;
  version: 1;
}

const PREFERENCIAS_POR_DEFECTO: PreferenciasCookies = {
  tecnicas: true,
  publicidad: false,
  estado: "pendiente",
  actualizadoEn: null,
  version: 1,
};

type ListenerConsentimiento = (prefs: PreferenciasCookies) => void;

const listeners = new Set<ListenerConsentimiento>();

function normalizarPreferencias(valor: unknown): PreferenciasCookies {
  if (!valor || typeof valor !== "object") {
    return PREFERENCIAS_POR_DEFECTO;
  }
  const obj = valor as Partial<PreferenciasCookies>;
  if (obj.estado === "aceptado" && obj.publicidad === true) {
    return {
      tecnicas: true,
      publicidad: true,
      estado: "aceptado",
      actualizadoEn: typeof obj.actualizadoEn === "string" ? obj.actualizadoEn : null,
      version: 1,
    };
  }
  if (obj.estado === "rechazado") {
    return {
      tecnicas: true,
      publicidad: false,
      estado: "rechazado",
      actualizadoEn: typeof obj.actualizadoEn === "string" ? obj.actualizadoEn : null,
      version: 1,
    };
  }
  return PREFERENCIAS_POR_DEFECTO;
}

/** Lee las preferencias persistidas en localStorage (opt-in estricto por defecto). */
export function leerPreferenciasCookies(): PreferenciasCookies {
  if (typeof window === "undefined") return PREFERENCIAS_POR_DEFECTO;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return PREFERENCIAS_POR_DEFECTO;
    return normalizarPreferencias(JSON.parse(raw));
  } catch {
    return PREFERENCIAS_POR_DEFECTO;
  }
}

/** Elimina de forma segura cualquier script publicitario de terceros inyectado en el documento. */
export function limpiarScriptsPublicidadGlobales(): void {
  if (typeof document === "undefined") return;
  try {
    const scripts = document.querySelectorAll<HTMLScriptElement>("script[data-el-barco-ads]");
    scripts.forEach((script) => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    });
  } catch {
    // Degradación silenciosa en entornos restringidos.
  }
}

function notificarListeners(prefs: PreferenciasCookies): void {
  for (const listener of listeners) {
    try {
      listener(prefs);
    } catch {
      // Aislamos cualquier fallo individual de un suscriptor.
    }
  }
}

/** Persiste la decisión del usuario para cookies publicitarias de terceros y notifica a la app. */
export function guardarConsentimientoPublicidad(aceptar: boolean): PreferenciasCookies {
  const siguiente: PreferenciasCookies = {
    tecnicas: true,
    publicidad: aceptar,
    estado: aceptar ? "aceptado" : "rechazado",
    actualizadoEn: new Date().toISOString(),
    version: 1,
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(siguiente));
    } catch {
      // Si localStorage está bloqueado en modo privado, mantenemos la decisión en memoria.
    }
  }

  if (!aceptar) {
    limpiarScriptsPublicidadGlobales();
  }

  notificarListeners(siguiente);
  return siguiente;
}

export function tieneConsentimientoPublicidad(): boolean {
  const prefs = leerPreferenciasCookies();
  return prefs.estado === "aceptado" && prefs.publicidad;
}

export function suscribirConsentimientoCookies(listener: ListenerConsentimiento): () => void {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== COOKIE_CONSENT_STORAGE_KEY) return;
    const actualizadas = leerPreferenciasCookies();
    if (!actualizadas.publicidad) {
      limpiarScriptsPublicidadGlobales();
    }
    listener(actualizadas);
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

/** Hook ligero y reactivo para consultar y actualizar el consentimiento de cookies publicitarias. */
export function useConsentimientoCookies() {
  const [preferencias, setPreferencias] = useState<PreferenciasCookies>(() =>
    leerPreferenciasCookies(),
  );

  useEffect(() => {
    return suscribirConsentimientoCookies((actualizadas) => {
      setPreferencias(actualizadas);
    });
  }, []);

  const aceptarPublicidad = useCallback(() => {
    guardarConsentimientoPublicidad(true);
  }, []);

  const rechazarPublicidad = useCallback(() => {
    guardarConsentimientoPublicidad(false);
  }, []);

  return {
    preferencias,
    pendiente: preferencias.estado === "pendiente",
    consentimientoPublicidad: preferencias.estado === "aceptado" && preferencias.publicidad,
    aceptarPublicidad,
    rechazarPublicidad,
  };
}
