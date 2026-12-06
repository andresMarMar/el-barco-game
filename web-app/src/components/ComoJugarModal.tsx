import React, { useEffect, useState } from "react";
import {
  Anchor,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Gamepad2,
  Repeat2,
  Smartphone,
  Swords,
  Tv,
  X,
} from "lucide-react";
import { PALOS_ORDEN } from "../utils/barajaEspanola";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";
import { SuitGlyph } from "./SpanishCard";

interface ComoJugarModalProps {
  abierto: boolean;
  onCerrar: () => void;
}

const SECCIONES = [
  { id: 0, corto: "1. Resumen", titulo: "1. ¿De qué va esto?" },
  { id: 1, corto: "2. Pantallas", titulo: "2. Tipos de pantalla" },
  { id: 2, corto: "3. Pirámide", titulo: "3. La Pirámide" },
  { id: 3, corto: "4. Desempate", titulo: "4. El Desempate" },
  { id: 4, corto: "5. El Barco", titulo: "5. Las 4 Pruebas (El Barco)" },
] as const;

const FILAS_PIRAMIDE = [
  { fila: 1, cartas: 1, tragos: 5, etiqueta: "Cima" },
  { fila: 2, cartas: 2, tragos: 4, etiqueta: "Nivel 2" },
  { fila: 3, cartas: 3, tragos: 3, etiqueta: "Nivel 3" },
  { fila: 4, cartas: 4, tragos: 2, etiqueta: "Nivel 4" },
  { fila: 5, cartas: 5, tragos: 1, etiqueta: "Base (empieza aquí)" },
] as const;

export const ComoJugarModal: React.FC<ComoJugarModalProps> = ({ abierto, onCerrar }) => {
  const [paso, setPaso] = useState<number>(0);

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

  const cambiarPaso = (nuevo: number) => {
    vibrarSeguro(HAPTIC.tap);
    setPaso(Math.max(0, Math.min(SECCIONES.length - 1, nuevo)));
  };

  const cerrarConHaptico = () => {
    vibrarSeguro(HAPTIC.tap);
    onCerrar();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-como-jugar"
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrarConHaptico();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="tavern-panel animate-subtle-rise flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#FFB703]/55 shadow-[0_24px_60px_rgba(0,0,0,0.85)] sm:rounded-3xl">
        {/* Tirador de bottom sheet en móvil */}
        <div
          aria-hidden="true"
          className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-[#FFB703]/35 sm:hidden"
        />

        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3 border-b border-[#253552] px-5 pb-3.5 pt-3.5 sm:pt-5">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.18em] text-[#FFB703]">
              <BookOpen className="h-3.5 w-3.5" />
              Guía rápida de taberna
            </span>
            <h2
              id="titulo-como-jugar"
              className="mt-0.5 font-display text-xl font-black text-[#FFF1C2]"
            >
              ¿Cómo se juega a El Barco?
            </h2>
          </div>

          <button
            type="button"
            onClick={cerrarConHaptico}
            aria-label="Cerrar guía"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#283956] bg-[#0B1220] text-slate-300 transition hover:text-white active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Pestañas compactas de las 5 secciones */}
        <div
          role="tablist"
          aria-label="Secciones de la guía"
          className="no-scrollbar flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-[#1E2C45] bg-[#070B13]/75 px-4 py-2.5"
        >
          {SECCIONES.map((sec) => {
            const activa = paso === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={activa}
                onClick={() => cambiarPaso(sec.id)}
                className={[
                  "min-h-[34px] shrink-0 rounded-xl border px-3 py-1.5 text-[11px] font-extrabold transition-colors",
                  activa
                    ? "border-[#FFD166] bg-gradient-to-b from-[#FFD166] to-[#F59E0B] text-[#070B13] shadow"
                    : "border-[#253552] bg-[#0E1627] text-slate-300 hover:text-white",
                ].join(" ")}
              >
                {sec.corto}
              </button>
            );
          })}
        </div>

        {/* Contenido desplazable de la sección activa */}
        <div className="flex-1 space-y-3.5 overflow-y-auto overflow-x-hidden px-5 py-4 text-sm text-slate-200">
          {paso === 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-base font-black text-[#FFD166]">
                <Compass className="h-5 w-5 shrink-0 text-[#FFB703]" />
                <h3>1. ¿De qué va esto?</h3>
              </div>

              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                Tu objetivo es facilísimo:{" "}
                <strong className="text-white">quítate cartas de tu mano</strong> durante La
                Pirámide para repartir tragos y evitar el gran castigo final:{" "}
                <strong className="text-[#FB7185]">subirte a El Barco</strong>.
              </p>

              <div className="space-y-2">
                <div className="rounded-2xl border border-[#253552] bg-[#080E1B]/90 p-3">
                  <p className="text-xs font-black text-[#FFD166]">🃏 1. Quítate cartas</p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Cada jugador tiene 4 o 5 cartas secretas en su móvil. Si coincide el número con
                    la Pirámide, la echas y mandas beber.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#253552] bg-[#080E1B]/90 p-3">
                  <p className="text-xs font-black text-[#FB7185]">🚢 2. El castigo del Barco</p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Cuando se acaban las 15 cartas, quien tenga{" "}
                    <strong className="text-white">más cartas en la mano</strong> sube a El Barco y
                    debe superar 4 pruebas seguidas para salir vivo.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#FFB703]/35 bg-[#FFB703]/10 px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-black uppercase tracking-wider text-[#FFD166]">
                    Baraja española de 48 cartas
                  </p>
                  <p className="text-[11px] text-slate-200">
                    Del 1 al 9, Sota (10), Caballo (11) y Rey (12){" "}
                    <strong className="text-white">en los 4 palos (incluye 8 y 9).</strong>
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {PALOS_ORDEN.map((palo) => (
                    <SuitGlyph key={palo} palo={palo} className="h-5 w-5" />
                  ))}
                </div>
              </div>
            </div>
          )}

          {paso === 1 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-base font-black text-[#FFD166]">
                <Tv className="h-5 w-5 shrink-0 text-[#FFB703]" />
                <h3>2. Tipos de pantalla</h3>
              </div>

              <p className="text-xs text-slate-300">
                Antes de empezar la partida podéis elegir cómo ver la mesa en cada dispositivo:
              </p>

              <div className="space-y-2.5">
                <div className="flex items-start gap-3 rounded-2xl border border-[#283956] bg-[#080E1B]/90 p-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FFB703]/50 bg-[#FFB703]/15 text-[#FFD166]">
                    <Smartphone className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-black text-white sm:text-sm">Móvil / Estándar</p>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Para jugar viendo todo en tu móvil: tablero completo arriba y tus cartas
                      privadas abajo.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-[#283956] bg-[#080E1B]/90 p-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#06D6A0]/50 bg-[#06D6A0]/15 text-[#6FFFE0]">
                    <Gamepad2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-black text-white sm:text-sm">Mando Móvil</p>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Si usáis la tele del salón, oculta la pirámide gigante y te deja solo tus
                      cartas en grande y botones cómodos para jugar con una mano.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-2xl border border-[#FFB703]/45 bg-[#FFB703]/10 p-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#FFB703] bg-[#FFB703] text-[#070B13]">
                    <Tv className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-black text-[#FFD166] sm:text-sm">
                      Smart TV (máx. 1 por sala)
                    </p>
                    <p className="mt-0.5 text-xs text-slate-200">
                      Pones la tele como tablero gigante en 16:9 con marcador en vivo y QR fijo.{" "}
                      <strong className="text-white">
                        La tele es espectadora: no juega, no recibe tragos ni le toca el barco.
                      </strong>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {paso === 2 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-base font-black text-[#FFD166]">
                <Flame className="h-5 w-5 shrink-0 text-[#FFB703]" />
                <h3>3. La Pirámide</h3>
              </div>

              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                El capitán destapa las <strong className="text-white">15 cartas</strong> una a una,
                desde abajo (Fila 5) hasta la cima (Fila 1). Si tienes una carta del{" "}
                <strong className="text-[#6FFFE0]">mismo número</strong> (el palo da igual), tócala
                abajo para descartarla y se abrirá al momento el reparto de tragos.
              </p>

              {/* Escalera visual de Fila 1 a Fila 5 */}
              <div className="space-y-1.5 rounded-2xl border border-[#253552] bg-[#080E1B]/90 p-3">
                {FILAS_PIRAMIDE.map(({ fila, cartas, tragos, etiqueta }) => (
                  <div
                    key={fila}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#1E2C45] bg-[#0D1626]/90 px-3 py-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-black text-[#FFD166]">
                        Fila {fila}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {etiqueta} · {cartas} {cartas === 1 ? "carta" : "cartas"}
                      </span>
                    </div>
                    <span
                      className={[
                        "rounded-full px-2.5 py-0.5 font-mono text-[11px] font-black",
                        fila === 1
                          ? "bg-[#EF233C] text-white"
                          : "bg-[#FFB703]/20 text-[#FFD166]",
                      ].join(" ")}
                    >
                      🍺 {tragos} {tragos === 1 ? "trago" : "tragos"}
                    </span>
                  </div>
                ))}
              </div>

              <p className="rounded-xl border border-[#06D6A0]/40 bg-[#06D6A0]/10 px-3 py-2 text-[11px] font-semibold text-[#A7F3D0]">
                💡 Truco: si tienes dos cartas iguales, puedes tocarlas para echarlas y repartir el
                doble de tragos entre quien tú elijas.
              </p>
            </div>
          )}

          {paso === 3 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-base font-black text-[#FFD166]">
                <Swords className="h-5 w-5 shrink-0 text-[#FFB703]" />
                <h3>4. El Desempate</h3>
              </div>

              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                Al cerrar La Pirámide, va al Barco quien tenga más cartas en mano. Si{" "}
                <strong className="text-white">dos o más empatan</strong>, se van al Duelo de
                Desempate:
              </p>

              <div className="space-y-2">
                <div className="rounded-2xl border border-[#253552] bg-[#080E1B]/90 p-3">
                  <p className="text-xs font-black text-[#FFD166]">1. Carta boca abajo</p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Cada empatado pulsa <strong className="text-white">«Sacar mi carta»</strong> en
                    su móvil. Nadie ve qué ha salido hasta que saquen todos.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EF233C]/55 bg-[#240B14]/85 p-3">
                  <p className="text-xs font-black text-[#FDA4AF]">
                    2. Volteo 3D sincronizado: la más alta pierde
                  </p>
                  <p className="mt-0.5 text-xs text-rose-100/90">
                    El número más alto (el Rey 12 es el peor y el As 1 el mejor){" "}
                    <strong className="text-white">pierde, bebe 1 trago y sube a El Barco</strong>.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#FFB703]/45 bg-[#FFB703]/10 p-3">
                  <p className="text-xs font-black text-[#FFD166]">3. ¿Empate exacto?</p>
                  <p className="mt-0.5 text-xs text-slate-200">
                    Si sacáis el mismo número, sube la ronda y volvéis a sacar carta hasta que haya
                    un único perdedor.
                  </p>
                </div>
              </div>
            </div>
          )}

          {paso === 4 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-base font-black text-[#FFD166]">
                <Anchor className="h-5 w-5 shrink-0 text-[#FFB703]" />
                <h3>5. Las 4 Pruebas (El Barco)</h3>
              </div>

              <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                Quien sube a El Barco debe acertar{" "}
                <strong className="text-[#6FFFE0]">4 pruebas SEGUIDAS</strong> para bajarse y
                terminar la ronda:
              </p>

              <div className="space-y-2">
                <div className="rounded-2xl border border-[#253552] bg-[#080E1B]/90 px-3.5 py-2.5">
                  <p className="text-xs font-black text-[#FFD166]">1 · Par o Impar</p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Adivina si la carta es par (2, 4, 6, 8, 10, 12) o impar (1, 3, 5, 7, 9, 11).
                  </p>
                </div>

                <div className="rounded-2xl border border-[#253552] bg-[#080E1B]/90 px-3.5 py-2.5">
                  <p className="text-xs font-black text-[#FFD166]">2 · Mayor o Menor (↑ / ↓)</p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    ¿La siguiente carta es más alta o más baja que la primera? Si sale el mismo
                    número, fallas.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#FFB703]/50 bg-[#080E1B]/90 px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="text-xs font-black text-[#FFD166]">3 · Dentro o Fuera</p>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFB703]/15 px-2 py-0.5 text-[10px] font-black text-[#FFD166]">
                      <Repeat2 className="h-3 w-3" />
                      Repetida = sin reinicio
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-300">
                    ¿Cae entre los valores de las dos cartas anteriores o por fuera? Si sale
                    repetida (igual a uno de los extremos),{" "}
                    <strong className="text-white">bebes 1 trago pero sigues en la Prueba 3</strong>
                    .
                  </p>
                </div>

                <div className="rounded-2xl border border-[#06D6A0]/45 bg-[#06D6A0]/10 px-3.5 py-2.5">
                  <p className="text-xs font-black text-[#6FFFE0]">4 · Adivina el Palo</p>
                  <p className="mt-0.5 text-xs text-slate-200">
                    Elige Oros, Copas, Espadas o Bastos. ¡Si aciertas, te salvas del Barco!
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#EF233C]/70 bg-[#EF233C]/18 px-3.5 py-2.5 text-xs font-bold text-rose-100">
                🍺 <strong className="text-white">Si fallas cualquier prueba:</strong> bebes 1 trago
                y vuelves a empezar desde la Prueba 1.
              </div>
            </div>
          )}
        </div>

        {/* Pie con navegación rápida y cierre ergonómico */}
        <div className="flex items-center justify-between gap-2 border-t border-[#253552] bg-[#070B13]/90 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button
            type="button"
            disabled={paso === 0}
            onClick={() => cambiarPaso(paso - 1)}
            aria-label="Sección anterior"
            className="flex min-h-[46px] items-center justify-center gap-1 rounded-2xl border border-[#283956] bg-[#111A2B] px-3 text-xs font-extrabold text-slate-200 active:scale-95 disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Anterior</span>
          </button>

          {paso < SECCIONES.length - 1 ? (
            <button
              type="button"
              onClick={() => cambiarPaso(paso + 1)}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#FFD166] via-[#FFB703] to-[#E59A00] px-4 text-xs font-black uppercase tracking-[0.12em] text-[#070B13] shadow-lg active:scale-[0.98]"
            >
              Siguiente ({paso + 2}/{SECCIONES.length})
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={cerrarConHaptico}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-b from-[#34D399] via-[#06D6A0] to-[#059669] px-4 text-xs font-black uppercase tracking-[0.12em] text-[#070B13] shadow-lg active:scale-[0.98]"
            >
              ¡Entendido, a jugar!
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
