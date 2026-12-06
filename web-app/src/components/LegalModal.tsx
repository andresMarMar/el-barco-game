import React, { useEffect, useState } from "react";
import { AlertTriangle, Cookie, Mail, Scale, ShieldCheck, X } from "lucide-react";
import { ALMACENAMIENTO_LOCAL_INFO, LEGAL_CONFIG } from "../config/legal";
import { useConsentimientoCookies } from "../utils/consentimientoCookies";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";

export type LegalTab = "aviso" | "privacidad" | "cookies";

interface LegalModalProps {
  abierto: boolean;
  onCerrar: () => void;
  tabInicial?: LegalTab;
}

const PESTAÑAS: readonly { id: LegalTab; etiqueta: string }[] = [
  { id: "aviso", etiqueta: "Aviso Legal" },
  { id: "privacidad", etiqueta: "Privacidad" },
  { id: "cookies", etiqueta: "Cookies y Almacenamiento" },
] as const;

export const LegalModal: React.FC<LegalModalProps> = ({
  abierto,
  onCerrar,
  tabInicial = "aviso",
}) => {
  const [tab, setTab] = useState<LegalTab>(tabInicial);
  const { preferencias, consentimientoPublicidad, aceptarPublicidad, rechazarPublicidad } =
    useConsentimientoCookies();

  useEffect(() => {
    if (abierto) {
      setTab(tabInicial);
    }
  }, [abierto, tabInicial]);

  useEffect(() => {
    if (!abierto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onCerrar();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  const cerrarConHaptico = () => {
    vibrarSeguro(HAPTIC.tap);
    onCerrar();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-legal"
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrarConHaptico();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="tavern-panel animate-subtle-rise flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#FFB703]/45 shadow-[0_24px_60px_rgba(0,0,0,0.85)] sm:rounded-3xl">
        {/* Tirador de bottom sheet en móvil */}
        <div
          aria-hidden="true"
          className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-[#FFB703]/35 sm:hidden"
        />

        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3 border-b border-[#253552] px-5 pb-3.5 pt-3.5 sm:pt-5">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-[#FFB703]">
              <Scale className="h-3.5 w-3.5" />
              Información legal · {LEGAL_CONFIG.nombreApp}
            </span>
            <h2
              id="titulo-modal-legal"
              className="mt-0.5 font-display text-lg font-black text-[#FFF1C2] sm:text-xl"
            >
              Aviso legal, Privacidad y Cookies
            </h2>
          </div>

          <button
            type="button"
            onClick={cerrarConHaptico}
            aria-label="Cerrar información legal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#283956] bg-[#0B1220] text-slate-300 transition hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pestañas */}
        <div
          role="tablist"
          aria-label="Secciones legales"
          className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#1E2C45] bg-[#070B13]/75 px-4 py-2.5"
        >
          {PESTAÑAS.map((item) => {
            const activa = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activa}
                onClick={() => {
                  vibrarSeguro(HAPTIC.tap);
                  setTab(item.id);
                }}
                className={[
                  "min-h-[34px] shrink-0 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition-colors",
                  activa
                    ? "border-[#FFD166] bg-gradient-to-b from-[#FFD166] to-[#F59E0B] text-[#070B13] shadow"
                    : "border-[#253552] bg-[#0E1627] text-slate-300 hover:text-white",
                ].join(" ")}
              >
                {item.etiqueta}
              </button>
            );
          })}
        </div>

        {/* Cuerpo desplazable */}
        <div className="flex-1 space-y-3.5 overflow-y-auto overflow-x-hidden px-5 py-4 text-xs leading-relaxed text-slate-300 sm:text-sm">
          {tab === "aviso" && (
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-[#253552] bg-[#080E1B]/90 p-3.5">
                <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#FFD166]">
                  Datos identificativos del titular (LSSI-CE)
                </p>
                <dl className="mt-2 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-[10px] font-bold uppercase text-slate-400">Titular</dt>
                    <dd className="font-bold text-white">{LEGAL_CONFIG.titular}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold uppercase text-slate-400">NIF</dt>
                    <dd className="font-mono font-bold text-white">{LEGAL_CONFIG.nif}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold uppercase text-slate-400">Ubicación</dt>
                    <dd className="font-bold text-white">{LEGAL_CONFIG.ubicacion}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-bold uppercase text-slate-400">Contacto</dt>
                    <dd>
                      <a
                        href={`mailto:${LEGAL_CONFIG.correo}`}
                        className="font-bold text-[#FFD166] underline decoration-[#FFB703]/50 underline-offset-2 hover:text-white"
                      >
                        {LEGAL_CONFIG.correo}
                      </a>
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[10px] font-bold uppercase text-slate-400">Dominio web</dt>
                    <dd className="break-all font-mono text-[11px] font-semibold text-slate-200">
                      {LEGAL_CONFIG.dominio}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Aviso de consumo responsable y mayoría de edad */}
              <div className="rounded-2xl border border-[#EF233C]/65 bg-[#260C15]/85 p-3.5">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#FDA4AF]">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#EF233C]" />
                  Uso responsable y mayoría de edad (+18)
                </div>
                <p className="mt-1.5 text-xs text-rose-100/90">
                  <strong className="text-white">{LEGAL_CONFIG.nombreApp}</strong> es una aplicación
                  de entretenimiento social dirigida únicamente a personas con{" "}
                  <strong className="text-white">mayoría de edad legal</strong> en su país (18 años
                  en España). El titular no fomenta el consumo excesivo de alcohol: bebe siempre con
                  moderación, alterna con agua o juega con bebidas sin alcohol, y{" "}
                  <strong className="text-white">nunca conduzcas si has bebido</strong>.
                </p>
              </div>

              <div className="space-y-1.5 text-xs text-slate-300">
                <p>
                  <strong className="text-white">Condiciones de uso:</strong> el acceso a la
                  aplicación es gratuito y se ofrece tal cual («as is») con fines recreativos. El
                  usuario es responsable del uso adecuado de la plataforma y de los alias elegidos
                  en las salas.
                </p>
                <p>
                  <strong className="text-white">Propiedad intelectual:</strong> el diseño visual,
                  código fuente, ilustraciones vectoriales de la baraja y textos de{" "}
                  {LEGAL_CONFIG.nombreApp} pertenecen a {LEGAL_CONFIG.titular} o cuentan con
                  licencia correspondiente.
                </p>
              </div>
            </div>
          )}

          {tab === "privacidad" && (
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 text-sm font-black text-[#6FFFE0]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#06D6A0]" />
                <h3>Privacidad mínima y sin cuentas de usuario</h3>
              </div>

              <div className="space-y-2 rounded-2xl border border-[#253552] bg-[#080E1B]/90 p-3.5 text-xs">
                <p>
                  <strong className="text-white">Sin registro ni contraseñas:</strong> en{" "}
                  {LEGAL_CONFIG.nombreApp} no necesitas crear cuenta, ni facilitar tu nombre real,
                  teléfono, correo electrónico ni contraseña para jugar.
                </p>
                <p>
                  <strong className="text-white">Estado temporal en tiempo real:</strong> el apodo
                  libre que escribes al entrar, el código de sala y el estado de la partida se
                  mantienen únicamente de forma temporal en memoria del servidor WebSocket para
                  sincronizar la partida en directo entre los dispositivos conectados y se descartan
                  al finalizar o cerrarse la sala.
                </p>
                <p>
                  <strong className="text-white">Privacidad de tu mano:</strong> tus cartas privadas
                  (`miManoPrivada`) se envían exclusivamente a tu propia sesión autenticada.
                </p>
              </div>

              <div className="rounded-2xl border border-[#FFB703]/35 bg-[#FFB703]/10 p-3.5 text-xs text-slate-200">
                <p className="flex items-center gap-1.5 font-black text-[#FFD166]">
                  <Mail className="h-3.5 w-3.5" />
                  Responsable y ejercicio de derechos (RGPD / LOPDGDD)
                </p>
                <p className="mt-1">
                  Responsable: <strong className="text-white">{LEGAL_CONFIG.titular}</strong> (NIF{" "}
                  {LEGAL_CONFIG.nif}, {LEGAL_CONFIG.ubicacion}). Para cualquier consulta sobre
                  protección de datos o solicitud de supresión, escribe a{" "}
                  <a
                    href={`mailto:${LEGAL_CONFIG.correo}`}
                    className="font-bold text-[#FFD166] underline decoration-[#FFB703]/50 underline-offset-2"
                  >
                    {LEGAL_CONFIG.correo}
                  </a>
                  .
                </p>
              </div>
            </div>
          )}

          {tab === "cookies" && (
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 text-sm font-black text-[#FFD166]">
                <Cookie className="h-4 w-4 shrink-0 text-[#FFB703]" />
                <h3>Almacenamiento local y cookies</h3>
              </div>

              <p className="text-xs text-slate-300">
                {LEGAL_CONFIG.nombreApp} utiliza almacenamiento local técnico del navegador para
                recordar tus preferencias y mantener tu reconexión sin necesidad de cuentas:
              </p>

              <div className="space-y-2">
                {ALMACENAMIENTO_LOCAL_INFO.map((item) => (
                  <div
                    key={item.clave}
                    className="rounded-2xl border border-[#253552] bg-[#080E1B]/90 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <code className="font-mono text-[11px] font-bold text-[#FFD166]">
                        {item.clave}
                      </code>
                      <span className="rounded-md bg-[#131E32] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        {item.tipo}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-300">{item.finalidad}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#283956] bg-[#0B1220]/90 p-3.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-black text-white">Publicidad de terceros (opcional)</p>
                  <span
                    className={[
                      "rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider",
                      preferencias.estado === "aceptado"
                        ? "border border-[#06D6A0]/50 bg-[#06D6A0]/15 text-[#6FFFE0]"
                        : preferencias.estado === "rechazado"
                          ? "border border-slate-500/50 bg-slate-500/15 text-slate-300"
                          : "border border-[#FFB703]/45 bg-[#FFB703]/15 text-[#FFD166]",
                    ].join(" ")}
                  >
                    {preferencias.estado === "aceptado"
                      ? "Aceptadas"
                      : preferencias.estado === "rechazado"
                        ? "Solo técnicas"
                        : "Sin decidir"}
                  </span>
                </div>
                <p className="mt-1.5 text-slate-300">
                  En entornos de producción con una red publicitaria configurada (por ejemplo,
                  Google AdSense en los espacios reservados del Lobby o resumen final), los scripts
                  de terceros <strong className="text-white">solo se cargan si otorgas tu consentimiento</strong>.
                  Si eliges «Solo técnicas», no se inyectan scripts publicitarios ni cookies de
                  rastreo.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      vibrarSeguro(HAPTIC.tap);
                      rechazarPublicidad();
                    }}
                    className={[
                      "min-h-[38px] flex-1 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition active:scale-95",
                      preferencias.estado === "rechazado"
                        ? "border-[#FFD166] bg-[#FFB703]/20 text-[#FFD166]"
                        : "border-[#283956] bg-[#111A2B] text-slate-200 hover:text-white",
                    ].join(" ")}
                  >
                    Solo técnicas (rechazar)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      vibrarSeguro(HAPTIC.success);
                      aceptarPublicidad();
                    }}
                    className={[
                      "min-h-[38px] flex-1 rounded-xl px-3 py-1.5 text-[11px] font-black uppercase tracking-wider transition active:scale-95",
                      consentimientoPublicidad
                        ? "bg-[#06D6A0] text-[#070B13] shadow"
                        : "bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] text-[#070B13] shadow",
                    ].join(" ")}
                  >
                    Aceptar publicidad
                  </button>
                </div>
                <p className="mt-2 text-[11px] text-slate-400">
                  Puedes cambiar tu decisión en cualquier momento desde esta pestaña o borrar el
                  almacenamiento local desde tu navegador.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Pie */}
        <div className="flex items-center justify-between gap-2 border-t border-[#253552] bg-[#070B13]/90 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <span className="text-[10px] font-semibold text-slate-400">
            © {LEGAL_CONFIG.ultimaActualizacion} · {LEGAL_CONFIG.titular}
          </span>
          <button
            type="button"
            onClick={cerrarConHaptico}
            className="min-h-[42px] rounded-xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-5 text-xs font-black uppercase tracking-wider text-[#070B13] shadow active:scale-95"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
