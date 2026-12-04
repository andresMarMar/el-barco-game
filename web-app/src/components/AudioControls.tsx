import React, { useState } from "react";
import { SlidersHorizontal, Tv, Volume2, VolumeX } from "lucide-react";
import { HAPTIC, vibrarSeguro } from "../utils/haptics";

interface AudioControlsProps {
  audioCentralizadoEnTv: boolean;
  esNarradorActivo: boolean;
  silenciado: boolean;
  volumen: number;
  onToggleMute: () => void;
  onChangeVolumen: (volumen: number) => void;
}

export const AudioControls: React.FC<AudioControlsProps> = ({
  audioCentralizadoEnTv,
  esNarradorActivo,
  silenciado,
  volumen,
  onToggleMute,
  onChangeVolumen,
}) => {
  const [sliderMovilAbierto, setSliderMovilAbierto] = useState(false);

  // Cuando hay Smart TV conectada, los móviles se silencian automáticamente para evitar ecos
  if (audioCentralizadoEnTv) {
    return (
      <span
        title="Música y voz centralizadas en la Smart TV (móvil silenciado para evitar ecos)"
        className="inline-flex h-[34px] shrink-0 items-center gap-1 rounded-xl border border-[#283956] bg-[#0B1220]/90 px-2 text-[10px] font-extrabold text-slate-400"
      >
        <Tv className="h-3.5 w-3.5 text-[#FFB703]" />
        <VolumeX className="h-3.5 w-3.5 text-slate-400" />
        <span className="hidden lg:inline">Audio en TV</span>
      </span>
    );
  }

  const porcentaje = Math.round(volumen * 100);
  const efectivamenteSilenciado = silenciado || porcentaje === 0;

  return (
    <div className="relative flex shrink-0 items-center gap-1">
      <div className="inline-flex h-[34px] items-center gap-1.5 rounded-xl border border-[#283956] bg-[#0B1220]/95 px-1.5">
        <button
          type="button"
          onClick={() => {
            vibrarSeguro(HAPTIC.tap);
            onToggleMute();
          }}
          aria-label={efectivamenteSilenciado ? "Activar sonido de taberna" : "Silenciar sonido"}
          aria-pressed={!efectivamenteSilenciado}
          title={
            efectivamenteSilenciado
              ? "Activar música ambiental y voz"
              : esNarradorActivo
                ? `Audio y narrador activos (${porcentaje}%)`
                : `Música ambiental activa (${porcentaje}%)`
          }
          className={[
            "inline-flex h-7 w-7 items-center justify-center rounded-lg transition active:scale-95",
            efectivamenteSilenciado
              ? "text-slate-400 hover:text-white"
              : "bg-[#FFB703]/15 text-[#FFD166] hover:bg-[#FFB703]/25",
          ].join(" ")}
        >
          {efectivamenteSilenciado ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
        </button>

        {/* Slider inline en pantallas medianas y Smart TV */}
        <div className="hidden items-center gap-1.5 pr-1 md:flex">
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={silenciado ? 0 : porcentaje}
            aria-label="Volumen de audio"
            onChange={(e) => onChangeVolumen(Number(e.target.value) / 100)}
            className="h-1.5 w-16 cursor-pointer appearance-none rounded-lg bg-[#23324D] accent-[#FFB703] lg:w-20"
          />
          <span className="w-7 text-right font-mono text-[10px] font-bold text-slate-300 tabular-nums">
            {silenciado ? 0 : porcentaje}%
          </span>
        </div>

        {/* Botón compacto de volumen en móvil (< 768px) para no desbordar la cabecera */}
        <button
          type="button"
          onClick={() => {
            vibrarSeguro(HAPTIC.tap);
            setSliderMovilAbierto((v) => !v);
          }}
          aria-label="Ajustar volumen"
          aria-expanded={sliderMovilAbierto}
          className="inline-flex h-7 w-6 items-center justify-center rounded-lg text-slate-400 hover:text-[#FFD166] md:hidden"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Popover flotante de volumen en móvil */}
      {sliderMovilAbierto && (
        <div className="tavern-panel animate-subtle-rise absolute right-0 top-[42px] z-40 flex w-48 items-center gap-2 rounded-2xl border border-[#FFB703]/45 p-3 shadow-2xl md:hidden">
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={silenciado ? 0 : porcentaje}
            aria-label="Volumen de audio en móvil"
            onChange={(e) => onChangeVolumen(Number(e.target.value) / 100)}
            className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-[#23324D] accent-[#FFB703]"
          />
          <span className="w-8 text-right font-mono text-xs font-black text-[#FFD166] tabular-nums">
            {silenciado ? 0 : porcentaje}%
          </span>
        </div>
      )}
    </div>
  );
};
