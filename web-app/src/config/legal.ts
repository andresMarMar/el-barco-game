/**
 * Datos centralizados del titular y dominio de la aplicación.
 * Actualiza `dominio` aquí si el despliegue cambia de URL en el futuro.
 */
export const LEGAL_CONFIG = {
  nombreApp: "El Barco",
  titular: "Andrés Martínez Martínez",
  nif: "78108987K",
  ubicacion: "Granada, España",
  correo: "elbarcogame@gmail.com",
  dominio: "https://el-barco-game.vercel.app",
  ultimaActualizacion: "2026",
} as const;

export const ALMACENAMIENTO_LOCAL_INFO = [
  {
    clave: "el_barco_sesion_v1",
    tipo: "Técnico (sessionStorage / localStorage)",
    finalidad: "Permite reconectar automáticamente a tu sala si recargas la página.",
  },
  {
    clave: "el_barco_view_mode",
    tipo: "Preferencia local (localStorage)",
    finalidad: "Recuerda tu modo de pantalla elegido (Estándar, Mando Móvil o Smart TV).",
  },
  {
    clave: "el_barco_audio_muted / el_barco_audio_volume",
    tipo: "Preferencia local (localStorage)",
    finalidad: "Guarda si prefieres el sonido silenciado y el nivel de volumen ambiental.",
  },
  {
    clave: "el_barco_cookie_consent_v1",
    tipo: "Técnico (localStorage)",
    finalidad: "Registra tu consentimiento o rechazo respecto a cookies publicitarias de terceros.",
  },
] as const;
