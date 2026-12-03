import React, { useState } from "react";
import { Anchor, Compass, QrCode, Settings2, Users } from "lucide-react";
import { obtenerUrlWsPorDefecto, type EstadoConexion } from "../hooks/useBarcoSocket";
import { leerCodigoSalaDeUrl } from "../utils/haptics";

interface AccesoSalaModalProps {
  estadoConexion: EstadoConexion;
  errorMensaje: string | null;
  onCrearSala: (wsUrl: string, nombreHost: string) => void;
  onUnirseSala: (wsUrl: string, codigoSala: string, nombreJugador: string) => void;
}

export const AccesoSalaModal: React.FC<AccesoSalaModalProps> = ({
  estadoConexion,
  errorMensaje,
  onCrearSala,
  onUnirseSala,
}) => {
  const [codigoInvitacion] = useState<string | null>(() => leerCodigoSalaDeUrl());
  const [modo, setModo] = useState<"unirse" | "crear">("unirse");
  const [codigoSala, setCodigoSala] = useState<string>(() => codigoInvitacion ?? "");
  const [nombre, setNombre] = useState("");
  const [wsUrl, setWsUrl] = useState(obtenerUrlWsPorDefecto);
  const [mostrarAvanzado, setMostrarAvanzado] = useState(false);

  const conectando = estadoConexion === "conectando" || estadoConexion === "reconectando";
  const nombreValido = nombre.trim().length > 0;
  const codigoValido = codigoSala.length === 4;
  const urlValida = wsUrl.trim().startsWith("ws://") || wsUrl.trim().startsWith("wss://");
  const puedeEnviar = !conectando && nombreValido && urlValida && (modo === "crear" || codigoValido);

  const manejarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!puedeEnviar) return;
    if (modo === "crear") {
      onCrearSala(wsUrl, nombre);
    } else {
      onUnirseSala(wsUrl, codigoSala, nombre);
    }
  };

  return (
    <div className="pirate-sea-bg flex min-h-[100dvh] flex-col items-center justify-center px-5 py-8">
      <div className="w-full max-w-sm rounded-3xl border border-[#FFB703]/45 bg-[#151D2A]/95 p-6 shadow-2xl backdrop-blur">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#FFB703]/60 bg-[#0D131F] shadow-lg">
            <Compass className="h-9 w-9 text-[#FFB703]" />
          </div>
          <h1 className="text-2xl font-black tracking-wide text-[#FFD166]">EL BARCO</h1>
          <p className="mt-1 text-xs font-medium text-slate-300">
            Baraja española · Salas en tiempo real
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-[#0D131F] p-1">
          <button
            type="button"
            onClick={() => setModo("unirse")}
            className={[
              "flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition",
              modo === "unirse"
                ? "bg-[#FFB703] text-[#0D131F] shadow"
                : "text-slate-300 hover:text-white",
            ].join(" ")}
          >
            <Users className="h-4 w-4" />
            Unirse a sala
          </button>
          <button
            type="button"
            onClick={() => setModo("crear")}
            className={[
              "flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition",
              modo === "crear"
                ? "bg-[#FFB703] text-[#0D131F] shadow"
                : "text-slate-300 hover:text-white",
            ].join(" ")}
          >
            <Anchor className="h-4 w-4" />
            Crear sala
          </button>
        </div>

        <form onSubmit={manejarSubmit} className="space-y-4">
          {codigoInvitacion && modo === "unirse" && (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[#06D6A0]/60 bg-[#06D6A0]/10 px-3 py-2 text-xs font-bold text-[#06D6A0]">
              <QrCode className="h-4 w-4 shrink-0" />
              <span>Invitación detectada: sala {codigoInvitacion}. ¡Escribe tu nombre!</span>
            </div>
          )}

          {modo === "unirse" && (
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300">
                Código de sala (4 letras)
              </label>
              <input
                type="text"
                inputMode="text"
                autoCapitalize="characters"
                maxLength={4}
                placeholder="Ej. BARC"
                value={codigoSala}
                onChange={(e) =>
                  setCodigoSala(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))
                }
                className="w-full rounded-xl border border-[#2C3B57] bg-[#0D131F] px-4 py-3 text-center font-mono text-xl font-black tracking-[0.4em] text-[#FFD166] placeholder:tracking-normal placeholder:text-slate-500 focus:border-[#FFB703] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300">
              Tu nombre pirata
            </label>
            <input
              type="text"
              maxLength={18}
              placeholder="Ej. Capitán Ana"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full rounded-xl border border-[#2C3B57] bg-[#0D131F] px-4 py-3 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-[#FFB703] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setMostrarAvanzado((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 hover:text-[#FFD166]"
          >
            <Settings2 className="h-3.5 w-3.5" />
            {mostrarAvanzado ? "Ocultar servidor WebSocket" : "Configurar servidor WebSocket"}
          </button>

          {mostrarAvanzado && (
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-400">
                URL WebSocket (LAN / Servidor)
              </label>
              <input
                type="url"
                value={wsUrl}
                onChange={(e) => setWsUrl(e.target.value)}
                className="w-full rounded-xl border border-[#2C3B57] bg-[#0D131F] px-3 py-2 text-xs text-slate-200 focus:border-[#FFB703] focus:outline-none"
              />
            </div>
          )}

          {errorMensaje && (
            <div className="rounded-xl border border-[#EF233C]/70 bg-[#EF233C]/15 px-3 py-2 text-xs font-semibold text-[#FFD166]">
              {errorMensaje}
            </div>
          )}

          <button
            type="submit"
            disabled={!puedeEnviar}
            className="w-full rounded-2xl bg-[#FFB703] py-3.5 text-sm font-black uppercase tracking-wider text-[#0D131F] shadow-lg transition hover:bg-[#FFD166] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#2C3B57] disabled:text-slate-400"
          >
            {conectando
              ? "Conectando..."
              : modo === "crear"
                ? "Crear sala y entrar"
                : "Unirme a la sala"}
          </button>
        </form>
      </div>
    </div>
  );
};
