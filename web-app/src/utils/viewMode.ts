import { leerCodigoSalaDeUrl } from "./haptics";

export type ViewMode = "standard" | "controller" | "tv";

export const VIEW_MODE_STORAGE_KEY = "el_barco_view_mode";

export const VIEW_MODES_ORDEN: readonly ViewMode[] = ["standard", "controller", "tv"] as const;

export interface ViewModeMeta {
  id: ViewMode;
  titulo: string;
  tituloCorto: string;
  subtitulo: string;
}

export const VIEW_MODE_META: Record<ViewMode, ViewModeMeta> = {
  standard: {
    id: "standard",
    titulo: "Móvil / Estándar",
    tituloCorto: "Estándar",
    subtitulo: "Juego completo en esta pantalla: tablero + cartas.",
  },
  controller: {
    id: "controller",
    titulo: "Mando Móvil",
    tituloCorto: "Mando",
    subtitulo: "Prioriza tu mano privada y controles mirando a la TV.",
  },
  tv: {
    id: "tv",
    titulo: "Tablero Smart TV",
    tituloCorto: "Smart TV",
    subtitulo: "Tablero panorámico 16:9: pirámide gigante, QR fijo y sin mano privada.",
  },
};

export function esViewModeValido(valor: unknown): valor is ViewMode {
  return valor === "standard" || valor === "controller" || valor === "tv";
}

export function leerViewModeGuardado(): ViewMode | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return esViewModeValido(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function guardarViewMode(mode: ViewMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
  } catch {
    // Modo privado estricto en Safari: continuamos solo en memoria.
  }
}

export function leerViewModeDeUrl(): ViewMode | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = new URLSearchParams(window.location.search).get("view")?.trim().toLowerCase();
    return esViewModeValido(raw) ? raw : null;
  } catch {
    return null;
  }
}

/**
 * Resuelve el ViewMode inicial respetando prioridades de URL y preferencia guardada:
 * 1) `?view=tv` (o `controller`/`standard`) tiene prioridad explícita.
 * 2) `?room=XXXX` (escaneo de QR desde móvil) prioriza modo jugador (`controller` si estaba guardado, o `standard`).
 * 3) Preferencia guardada en `localStorage` (`el_barco_view_mode`) con fallback a `standard`.
 */
export function resolverViewModeInicial(): {
  mode: ViewMode;
  desdeUrlTv: boolean;
  esInvitacionRoom: boolean;
} {
  const viewUrl = leerViewModeDeUrl();
  const esInvitacionRoom = Boolean(leerCodigoSalaDeUrl());

  if (viewUrl) {
    return {
      mode: viewUrl,
      desdeUrlTv: viewUrl === "tv",
      esInvitacionRoom,
    };
  }

  const guardado = leerViewModeGuardado();

  if (esInvitacionRoom) {
    const modoJugador: ViewMode = guardado === "controller" ? "controller" : "standard";
    return {
      mode: modoJugador,
      desdeUrlTv: false,
      esInvitacionRoom: true,
    };
  }

  return {
    mode: guardado ?? "standard",
    desdeUrlTv: false,
    esInvitacionRoom: false,
  };
}
