import React, { useId } from "react";
import { Check } from "lucide-react";
import { nombreLegibleCarta, nombreValorCarta, type CartaDto, type Palo } from "../types/protocol";
import {
  PALO_META,
  asegurarRangoBaraja,
  normalizarPalo,
  type PaloSlug,
  type RangoBaraja,
} from "../utils/barajaEspanola";

export type CardSize = "xs" | "sm" | "md" | "lg" | "tv" | "xl";

interface SpanishCardProps {
  carta?: CartaDto | null;
  isFaceUp: boolean;
  size?: CardSize;
  selected?: boolean;
  highlighted?: boolean;
  activeFocus?: boolean;
  loserHighlight?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}

const SIZE_CLASSES: Record<CardSize, string> = {
  xs: "w-[50px] h-[74px] sm:w-[58px] sm:h-[86px] rounded-[7px]",
  sm: "w-[66px] h-[98px] sm:w-[74px] sm:h-[110px] rounded-[10px]",
  md: "w-[86px] h-[128px] sm:w-[98px] sm:h-[146px] rounded-xl",
  lg: "w-[104px] h-[156px] sm:w-[122px] sm:h-[182px] rounded-2xl",
  tv: "w-[60px] h-[90px] sm:w-[72px] sm:h-[108px] lg:w-[84px] lg:h-[126px] xl:w-[96px] xl:h-[144px] rounded-[10px]",
  xl: "w-[116px] h-[174px] sm:w-[138px] sm:h-[206px] lg:w-[164px] lg:h-[246px] rounded-2xl",
};

/** Dibuja las "pintas" clásicas de la baraja española (0=Oros, 1=Copas, 2=Espadas, 3=Bastos). */
function renderPintaSegments(x0: number, x1: number, y: number, breaks: number, color: string) {
  if (breaks === 0) {
    return (
      <line
        x1={x0}
        y1={y}
        x2={x1}
        y2={y}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    );
  }
  const gap = 5.5;
  const seg = (x1 - x0 - gap * breaks) / (breaks + 1);
  return Array.from({ length: breaks + 1 }).map((_, i) => {
    const start = x0 + i * (seg + gap);
    return (
      <line
        key={`${y}-${i}`}
        x1={start}
        y1={y}
        x2={start + seg}
        y2={y}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    );
  });
}

function OroCoin({
  cx,
  cy,
  r,
  ornate = false,
}: {
  cx: number;
  cy: number;
  r: number;
  ornate?: boolean;
}) {
  const rays = ornate ? 16 : 8;
  return (
    <g>
      {ornate && (
        <>
          <circle
            cx={cx}
            cy={cy}
            r={r * 1.24}
            fill="none"
            stroke="#C62828"
            strokeWidth={1.3}
            strokeDasharray="3 2.2"
          />
          <circle
            cx={cx}
            cy={cy}
            r={r * 1.12}
            fill="none"
            stroke="#B57B00"
            strokeWidth={1}
          />
        </>
      )}
      <circle cx={cx} cy={cy} r={r} fill="#EAA60F" stroke="#7E4C00" strokeWidth={1.35} />
      <circle cx={cx} cy={cy} r={r * 0.8} fill="#FFD55A" stroke="#B57200" strokeWidth={0.85} />
      {Array.from({ length: rays }).map((_, i) => {
        const a = (i * 2 * Math.PI) / rays;
        return (
          <line
            key={i}
            x1={cx + r * 0.34 * Math.cos(a)}
            y1={cy + r * 0.34 * Math.sin(a)}
            x2={cx + r * 0.72 * Math.cos(a)}
            y2={cy + r * 0.72 * Math.sin(a)}
            stroke="#A56400"
            strokeWidth={ornate ? 0.9 : 1}
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r * 0.38} fill="#BE1E2D" stroke="#7E4C00" strokeWidth={0.85} />
      <circle cx={cx} cy={cy} r={r * 0.17} fill="#FFF0A8" />
    </g>
  );
}

function CopaIcon({
  cx,
  cy,
  scale = 1,
  ornate = false,
}: {
  cx: number;
  cy: number;
  scale?: number;
  ornate?: boolean;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      {ornate && (
        <>
          <path
            d="M-10 -9.5 C-16.5 -9.5 -16.5 -1.8 -9 -0.8 M10 -9.5 C16.5 -9.5 16.5 -1.8 9 -0.8"
            fill="none"
            stroke="#E6A100"
            strokeWidth={1.9}
            strokeLinecap="round"
          />
          <path
            d="M-6.5 -13 C-4.2 -18.2 4.2 -18.2 6.5 -13 Z"
            fill="#C81E32"
            stroke="#8A5600"
            strokeWidth={0.9}
          />
          <circle cx={0} cy={-18.6} r={1.6} fill="#FFD55A" stroke="#8A5600" strokeWidth={0.6} />
        </>
      )}
      <path
        d="M-9.6 -11.5 L9.6 -11.5 C9.6 -3 5.5 1.4 0 2.4 C-5.5 1.4 -9.6 -3 -9.6 -11.5 Z"
        fill="#E6A100"
        stroke="#7E1420"
        strokeWidth={1.15}
        strokeLinejoin="round"
      />
      <path
        d="M-8.5 -8.8 L8.5 -8.8 C8 -4.7 5.2 -2 0 -1.3 C-5.2 -2 -8 -4.7 -8.5 -8.8 Z"
        fill="#C81E32"
      />
      <path
        d="M-10.8 -12.8 L10.8 -12.8 L9.8 -10.3 L-9.8 -10.3 Z"
        fill="#FFE07D"
        stroke="#8A5600"
        strokeWidth={0.85}
      />
      <path
        d="M-2 2 L2 2 L2.6 10 L-2.6 10 Z"
        fill="#E6A100"
        stroke="#7E1420"
        strokeWidth={0.95}
      />
      <circle cx={0} cy={5.9} r={2.8} fill="#C81E32" stroke="#8A5600" strokeWidth={0.85} />
      <path
        d="M-8.2 13 C-6.8 9.6 -3.6 9.1 0 9.1 C3.6 9.1 6.8 9.6 8.2 13 Z"
        fill="#E6A100"
        stroke="#7E1420"
        strokeWidth={1.05}
      />
    </g>
  );
}

function EspadaIcon({
  cx,
  cy,
  scale = 1,
  rot = 0,
  ornate = false,
}: {
  cx: number;
  cy: number;
  scale?: number;
  rot?: number;
  ornate?: boolean;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${scale})`}>
      {ornate && (
        <path
          d="M-7 -6 C-10 -2 -7 2 7 -1 C10 3 6 7 -6 5"
          fill="none"
          stroke="#C81E32"
          strokeWidth={1.8}
          strokeLinecap="round"
          opacity={0.9}
        />
      )}
      <path
        d="M0 -23.5 L3.6 -16.2 L2.7 11 L-2.7 11 L-3.6 -16.2 Z"
        fill="#1D5FA7"
        stroke="#0D2F57"
        strokeWidth={1}
        strokeLinejoin="round"
      />
      <path d="M0 -22 L2.5 -16.2 L1.8 10.2 L0 10.2 Z" fill="#9BC6F0" />
      <line x1={0} y1={-20} x2={0} y2={9.5} stroke="#EBF4FF" strokeWidth={0.7} opacity={0.85} />
      <path
        d="M-9.2 10.6 C-5.8 13.1 5.8 13.1 9.2 10.6"
        fill="none"
        stroke="#E6A100"
        strokeWidth={2.7}
        strokeLinecap="round"
      />
      <path
        d="M-1.8 11.7 L1.8 11.7 L1.5 19.6 L-1.5 19.6 Z"
        fill="#C81E32"
        stroke="#73101B"
        strokeWidth={0.8}
      />
      <circle cx={0} cy={21.2} r={2.5} fill="#E6A100" stroke="#7E4C00" strokeWidth={0.85} />
    </g>
  );
}

function BastoIcon({
  cx,
  cy,
  scale = 1,
  rot = 0,
  ornate = false,
}: {
  cx: number;
  cy: number;
  scale?: number;
  rot?: number;
  ornate?: boolean;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${scale})`}>
      <path
        d="M-4.9 -19.8 C-4.9 -23.5 4.9 -23.5 4.9 -19.8 L3.3 19.8 C3.3 22.6 -3.3 22.6 -3.3 19.8 Z"
        fill="#237A37"
        stroke="#113D1B"
        strokeWidth={1.1}
      />
      <path d="M-1.5 -19.5 L1.5 -19.5 L0.9 19.2 L-1 19.2 Z" fill="#52B565" />
      <path
        d="M-4.4 -9.5 C-9 -12 -9.4 -6.2 -4.2 -5.2 Z"
        fill="#2F9444"
        stroke="#113D1B"
        strokeWidth={0.9}
      />
      <path
        d="M4.2 -2 C9 -4.4 9.2 1.4 3.9 2.3 Z"
        fill="#2F9444"
        stroke="#113D1B"
        strokeWidth={0.9}
      />
      {ornate && (
        <path
          d="M-3.8 8.5 C-8.4 6.8 -8.2 12.2 -3.4 12.6 Z"
          fill="#2F9444"
          stroke="#113D1B"
          strokeWidth={0.85}
        />
      )}
      <line x1={-4.3} y1={-14.2} x2={4.3} y2={-14.2} stroke="#E6A100" strokeWidth={2} strokeLinecap="round" />
      <line x1={-4} y1={-1.2} x2={4} y2={-1.2} stroke="#C81E32" strokeWidth={2.3} strokeLinecap="round" />
      <line x1={-3.6} y1={13.6} x2={3.6} y2={13.6} stroke="#E6A100" strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

function SuitEmblem({
  palo,
  cx,
  cy,
  scale,
}: {
  palo: Palo;
  cx: number;
  cy: number;
  scale: number;
}) {
  if (palo === "OROS") return <OroCoin cx={cx} cy={cy} r={11 * scale} />;
  if (palo === "COPAS") return <CopaIcon cx={cx} cy={cy} scale={scale} />;
  if (palo === "ESPADAS") return <EspadaIcon cx={cx} cy={cy} scale={scale * 0.72} />;
  return <BastoIcon cx={cx} cy={cy} scale={scale * 0.72} />;
}

/** Emblema vectorial reutilizable para botones de Palo (Paso 4), badges y cabeceras. */
export const SuitGlyph: React.FC<{
  palo: Palo | PaloSlug | string;
  className?: string;
}> = ({ palo, className = "h-5 w-5" }) => {
  const normalizado = normalizarPalo(palo);
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      {normalizado === "OROS" && <OroCoin cx={20} cy={20} r={14} ornate />}
      {normalizado === "COPAS" && <CopaIcon cx={20} cy={21} scale={1.15} ornate />}
      {normalizado === "ESPADAS" && <EspadaIcon cx={20} cy={20} scale={0.78} rot={18} />}
      {normalizado === "BASTOS" && <BastoIcon cx={20} cy={20} scale={0.78} rot={-18} />}
    </svg>
  );
};

function SpanishCardArtwork({ carta }: { carta: CartaDto }) {
  const uid = useId().replace(/:/g, "");
  const palo = normalizarPalo(carta.palo);
  const style = PALO_META[palo];
  const n = asegurarRangoBaraja(carta.numero);

  const renderPips = () => {
    if (n >= 10) {
      const isRey = n === 12;
      const isCaballo = n === 11;
      return (
        <g>
          {/* Fondo de retablo dorado sutil para figuras */}
          <rect
            x={16}
            y={22}
            width={68}
            height={107}
            rx={3}
            fill={style.softTint}
            stroke={style.frame}
            strokeOpacity={0.3}
            strokeWidth={0.7}
          />
          {/* Cartela inferior de figura */}
          <rect
            x={16}
            y={114}
            width={68}
            height={15}
            fill="#F1D69B"
            stroke="#9E6A00"
            strokeWidth={0.9}
          />
          <SuitEmblem palo={palo} cx={74} cy={33} scale={0.56} />

          {isCaballo ? (
            <>
              {/* Corcel andaluz */}
              <path
                d="M31 86 C31 74 58 72 68 82 C72 88 68 96 58 96 L38 95 C32 94 29 89 31 86 Z"
                fill="#F7F1E3"
                stroke="#5A4735"
                strokeWidth={1.15}
              />
              <path
                d="M34 82 C29 72 28 60 34 55 C38 52 42 55 43 62 L44 78 Z"
                fill="#F7F1E3"
                stroke="#5A4735"
                strokeWidth={1.05}
              />
              <path
                d="M32 57 L21 63 L24 67 L35 64 Z"
                fill="#F7F1E3"
                stroke="#5A4735"
                strokeWidth={1}
              />
              <path
                d="M34 89 L22 103 L26 106 L38 94 Z M58 92 L65 113 L70 113 L64 90 Z"
                fill="#EFE5D1"
                stroke="#635140"
                strokeWidth={0.95}
              />
              {/* Gualdrapa y jinete */}
              <path
                d="M42 76 L64 77 L62 96 L40 95 Z"
                fill={style.robe}
                stroke="#E6A100"
                strokeWidth={1.3}
              />
              <path
                d="M46 50 L62 50 L65 78 L44 78 Z"
                fill={style.robe}
                stroke="#3A2410"
                strokeWidth={1.05}
              />
              <circle cx={54} cy={41} r={6.6} fill="#F5CCA3" stroke="#6B4226" strokeWidth={0.95} />
              <path
                d="M42 36 L66 36 L61 29 L47 29 Z"
                fill={style.robe}
                stroke="#3A2410"
                strokeWidth={1}
              />
              <line x1={42} y1={36} x2={66} y2={36} stroke="#E6A100" strokeWidth={1.6} />
            </>
          ) : (
            <>
              <path
                d={
                  isRey
                    ? "M26 60 C23 79 23 102 27 114 L73 114 C77 102 77 79 74 60 L60 55 L40 55 Z"
                    : "M38 56 L62 56 L67 94 L33 94 Z"
                }
                fill={style.robe}
                stroke="#3A2410"
                strokeWidth={1.15}
              />
              {!isRey && (
                <>
                  <path
                    d="M42 93 L37 114 L43 114 L47 93 Z"
                    fill="#E6A100"
                    stroke="#4A2E14"
                    strokeWidth={0.95}
                  />
                  <path
                    d="M53 93 L58 114 L64 114 L58 93 Z"
                    fill={style.robe}
                    stroke="#4A2E14"
                    strokeWidth={0.95}
                  />
                </>
              )}
              <path d="M44 58 L56 58 L57 113 L43 113 Z" fill="#E6A100" opacity={0.92} />
              <line x1={35} y1={81} x2={65} y2={81} stroke="#3A2410" strokeWidth={2.5} />
              <circle cx={50} cy={44} r={7.6} fill="#F5CCA3" stroke="#6B4226" strokeWidth={0.95} />
              {isRey ? (
                <>
                  <path
                    d="M43 46 C43 53 47 57 50 57 C53 57 57 53 57 46 C54 49 46 49 43 46 Z"
                    fill="#4A2F24"
                  />
                  <path
                    d="M38 38 L37 26 L44 33 L50 23 L56 33 L63 26 L62 38 Z"
                    fill="#F4B41A"
                    stroke="#8A5600"
                    strokeWidth={1.05}
                  />
                  <circle cx={50} cy={34} r={1.6} fill="#C81E32" />
                </>
              ) : (
                <>
                  <path
                    d="M38 39 C40 30 60 30 62 39 Z"
                    fill={style.robe}
                    stroke="#3A2410"
                    strokeWidth={1.05}
                  />
                  <line x1={38} y1={39} x2={62} y2={39} stroke="#E6A100" strokeWidth={1.7} />
                  <path
                    d="M57 33 C64 25 71 29 66 36"
                    fill="none"
                    stroke="#FFE082"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />
                </>
              )}
            </>
          )}
          <SuitEmblem
            palo={palo}
            cx={28}
            cy={isCaballo ? 44 : 74}
            scale={isRey ? 0.94 : 0.82}
          />
          <text
            x={50}
            y={124.5}
            textAnchor="middle"
            fontSize="8.8"
            fontWeight="900"
            letterSpacing="0.8"
            fill="#4A2C0F"
          >
            {nombreValorCarta(n).toUpperCase()}
          </text>
        </g>
      );
    }

    type RangoNumerico = Exclude<RangoBaraja, 1 | 10 | 11 | 12>;

    if (palo === "OROS") {
      if (n === 1) return <OroCoin cx={50} cy={75} r={21} ornate />;
      const map: Record<RangoNumerico, [number, [number, number][]]> = {
        2: [14.5, [[50, 48], [50, 102]]],
        3: [12, [[50, 39], [50, 75], [50, 111]]],
        4: [12, [[33, 48], [67, 48], [33, 102], [67, 102]]],
        5: [11, [[32, 43], [68, 43], [50, 75], [32, 107], [68, 107]]],
        6: [10.5, [[33, 39], [67, 39], [33, 75], [67, 75], [33, 111], [67, 111]]],
        7: [10, [[32, 38], [68, 38], [32, 75], [50, 75], [68, 75], [32, 112], [68, 112]]],
        8: [9, [[33, 35], [67, 35], [33, 62], [67, 62], [33, 88], [67, 88], [33, 115], [67, 115]]],
        9: [8.2, [[28, 38], [50, 38], [72, 38], [28, 75], [50, 75], [72, 75], [28, 112], [50, 112], [72, 112]]],
      };
      const [r, pts] = map[n as RangoNumerico];
      return pts.map(([cx, cy], i) => <OroCoin key={i} cx={cx} cy={cy} r={r} />);
    }

    if (palo === "COPAS") {
      if (n === 1) return <CopaIcon cx={50} cy={78} scale={2.15} ornate />;
      const map: Record<RangoNumerico, [number, [number, number][]]> = {
        2: [1.15, [[50, 48], [50, 102]]],
        3: [1.0, [[50, 42], [34, 98], [66, 98]]],
        4: [0.96, [[34, 48], [66, 48], [34, 102], [66, 102]]],
        5: [0.86, [[32, 43], [68, 43], [50, 75], [32, 107], [68, 107]]],
        6: [0.84, [[34, 40], [66, 40], [34, 75], [66, 75], [34, 110], [66, 110]]],
        7: [0.8, [[33, 39], [67, 39], [28, 75], [50, 75], [72, 75], [33, 111], [67, 111]]],
        8: [0.72, [[33, 35], [67, 35], [33, 62], [67, 62], [33, 88], [67, 88], [33, 115], [67, 115]]],
        9: [0.68, [[28, 39], [50, 39], [72, 39], [28, 75], [50, 75], [72, 75], [28, 111], [50, 111], [72, 111]]],
      };
      const [sc, pts] = map[n as RangoNumerico];
      return pts.map(([cx, cy], i) => <CopaIcon key={i} cx={cx} cy={cy} scale={sc} />);
    }

    if (palo === "ESPADAS") {
      if (n === 1) return <EspadaIcon cx={50} cy={75} scale={2.05} ornate />;
      const map: Record<RangoNumerico, [number, [number, number, number][]]> = {
        2: [1.5, [[36, 75, 8], [64, 75, -8]]],
        3: [1.4, [[31, 76, 12], [50, 74, 0], [69, 76, -12]]],
        4: [0.95, [[34, 49, 10], [66, 49, -10], [34, 102, 10], [66, 102, -10]]],
        5: [0.9, [[31, 46, 12], [69, 46, -12], [50, 75, 0], [31, 104, 12], [69, 104, -12]]],
        6: [0.9, [[31, 48, 0], [50, 48, 0], [69, 48, 0], [31, 102, 0], [50, 102, 0], [69, 102, 0]]],
        7: [0.76, [[34, 43, 0], [66, 43, 0], [29, 76, 0], [50, 76, 0], [71, 76, 0], [34, 109, 0], [66, 109, 0]]],
        8: [0.74, [[24, 48, 0], [41, 48, 0], [59, 48, 0], [76, 48, 0], [24, 102, 0], [41, 102, 0], [59, 102, 0], [76, 102, 0]]],
        9: [0.64, [[29, 41, 0], [50, 41, 0], [71, 41, 0], [29, 75, 0], [50, 75, 0], [71, 75, 0], [29, 109, 0], [50, 109, 0], [71, 109, 0]]],
      };
      const [sc, pts] = map[n as RangoNumerico];
      return pts.map(([cx, cy, rot], i) => (
        <EspadaIcon key={i} cx={cx} cy={cy} scale={sc} rot={rot} />
      ));
    }

    // BASTOS
    if (n === 1) return <BastoIcon cx={50} cy={75} scale={2.05} ornate />;
    const map: Record<RangoNumerico, [number, [number, number, number][]]> = {
      2: [1.6, [[50, 75, 24], [50, 75, -24]]],
      3: [1.5, [[50, 75, 26], [50, 75, -26], [50, 75, 0]]],
      4: [0.95, [[34, 49, 12], [66, 49, -12], [34, 102, 12], [66, 102, -12]]],
      5: [0.9, [[31, 46, 14], [69, 46, -14], [50, 75, 0], [31, 104, 14], [69, 104, -14]]],
      6: [0.9, [[31, 48, 0], [50, 48, 0], [69, 48, 0], [31, 102, 0], [50, 102, 0], [69, 102, 0]]],
      7: [0.76, [[34, 43, 0], [66, 43, 0], [29, 76, 0], [50, 76, 0], [71, 76, 0], [34, 109, 0], [66, 109, 0]]],
      8: [0.74, [[24, 48, 0], [41, 48, 0], [59, 48, 0], [76, 48, 0], [24, 102, 0], [41, 102, 0], [59, 102, 0], [76, 102, 0]]],
      9: [0.64, [[29, 41, 0], [50, 41, 0], [71, 41, 0], [29, 75, 0], [50, 75, 0], [71, 75, 0], [29, 109, 0], [50, 109, 0], [71, 109, 0]]],
    };
    const [sc, pts] = map[n as RangoNumerico];
    return pts.map(([cx, cy, rot], i) => (
      <BastoIcon key={i} cx={cx} cy={cy} scale={sc} rot={rot} />
    ));
  };

  return (
    <svg viewBox="0 0 100 150" className="h-full w-full select-none" aria-hidden="true">
      <defs>
        <linearGradient id={`parch-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="55%" stopColor="#FBF3DE" />
          <stop offset="100%" stopColor="#F1E1BC" />
        </linearGradient>
      </defs>

      {/* Base de pergamino cálido */}
      <rect width={100} height={150} fill={`url(#parch-${uid})`} />
      <rect
        x={3.2}
        y={3.2}
        width={93.6}
        height={143.6}
        rx={4}
        fill="none"
        stroke="#CEB580"
        strokeWidth={1.15}
      />

      {/* Marco interior tradicional con pintas por palo */}
      <line
        x1={11}
        y1={25}
        x2={11}
        y2={137}
        stroke={style.frame}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <line
        x1={89}
        y1={13}
        x2={89}
        y2={125}
        stroke={style.frame}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      {renderPintaSegments(25, 89, 13, style.pintas, style.frame)}
      {renderPintaSegments(11, 75, 137, style.pintas, style.frame)}

      {/* Pips o Figura */}
      {renderPips()}

      {/* Índices superior izquierdo e inferior derecho */}
      <text
        x={7.5}
        y={20.5}
        fontSize={n >= 10 ? "13.5" : "15"}
        fontWeight="900"
        fontFamily="Georgia, serif"
        fill={style.ink}
      >
        {n}
      </text>
      <text
        x={92.5}
        y={142.5}
        textAnchor="end"
        fontSize={n >= 10 ? "13.5" : "15"}
        fontWeight="900"
        fontFamily="Georgia, serif"
        fill={style.ink}
      >
        {n}
      </text>
    </svg>
  );
}

function PirateCardBack() {
  const uid = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 100 150" className="h-full w-full select-none" aria-hidden="true">
      <defs>
        <linearGradient id={`back-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#142038" />
          <stop offset="50%" stopColor="#0B1322" />
          <stop offset="100%" stopColor="#070B14" />
        </linearGradient>
        <pattern
          id={`grid-${uid}`}
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path
            d="M 6 0 L 6 12 M 0 6 L 12 6"
            stroke="#FFB703"
            strokeOpacity="0.11"
            strokeWidth="0.7"
          />
        </pattern>
      </defs>

      <rect width={100} height={150} fill={`url(#back-${uid})`} />
      <rect x={8} y={8} width={84} height={134} rx={5} fill={`url(#grid-${uid})`} />

      {/* Doble marco de latón y filigrana */}
      <rect
        x={6}
        y={6}
        width={88}
        height={138}
        rx={6}
        fill="none"
        stroke="#FFB703"
        strokeWidth={1.8}
        strokeOpacity={0.9}
      />
      <rect
        x={10.5}
        y={10.5}
        width={79}
        height={129}
        rx={4}
        fill="none"
        stroke="#FFD166"
        strokeWidth={0.8}
        strokeOpacity={0.48}
      />

      {/* Remaches náuticos en las 4 esquinas */}
      <circle cx={15} cy={15} r={2.2} fill="#FFB703" fillOpacity={0.85} />
      <circle cx={85} cy={15} r={2.2} fill="#FFB703" fillOpacity={0.85} />
      <circle cx={15} cy={135} r={2.2} fill="#FFB703" fillOpacity={0.85} />
      <circle cx={85} cy={135} r={2.2} fill="#FFB703" fillOpacity={0.85} />

      {/* Medallón central: Rosa de los vientos */}
      <circle
        cx={50}
        cy={75}
        r={24}
        fill="#0A1120"
        stroke="#FFB703"
        strokeWidth={1.25}
        strokeOpacity={0.75}
      />
      <circle
        cx={50}
        cy={75}
        r={19.5}
        fill="none"
        stroke="#FFD166"
        strokeWidth={0.7}
        strokeDasharray="2.5 2"
        strokeOpacity={0.5}
      />
      {/* Puntas secundarias */}
      <path
        d="M50 56 L54 71 L69 75 L54 79 L50 94 L46 79 L31 75 L46 71 Z"
        fill="#FFB703"
        fillOpacity={0.28}
        transform="rotate(45 50 75)"
      />
      {/* Puntas cardinales */}
      <path
        d="M50 51 L54.2 70.8 L74 75 L54.2 79.2 L50 99 L45.8 79.2 L26 75 L45.8 70.8 Z"
        fill="#FFB703"
      />
      <path
        d="M50 54 L52.6 72.4 L71 75 L52.6 77.6 L50 96 L47.4 77.6 L29 75 L47.4 72.4 Z"
        fill="#FFE394"
      />
      <circle cx={50} cy={75} r={4.2} fill="#0A1120" stroke="#FFB703" strokeWidth={1.2} />
      <circle cx={50} cy={75} r={1.6} fill="#EF233C" />

      {/* Florones superior e inferior */}
      <path d="M50 22 L54 28 L50 34 L46 28 Z" fill="#FFB703" fillOpacity={0.7} />
      <path d="M50 116 L54 122 L50 128 L46 122 Z" fill="#FFB703" fillOpacity={0.7} />
    </svg>
  );
}

export const SpanishCard: React.FC<SpanishCardProps> = ({
  carta,
  isFaceUp,
  size = "md",
  selected = false,
  highlighted = false,
  activeFocus = false,
  loserHighlight = false,
  disabled = false,
  onClick,
  className = "",
}) => {
  const showFront = isFaceUp && Boolean(carta);

  const stateClass = loserHighlight
    ? "ring-2 ring-[#EF233C] shadow-[0_0_26px_rgba(239,35,60,0.65)] animate-loser-impact"
    : selected
      ? "ring-2 ring-[#FFB703] -translate-y-2.5 shadow-[0_12px_24px_-4px_rgba(255,183,3,0.52)]"
      : activeFocus
        ? "ring-2 ring-[#FFB703] -translate-y-1 shadow-[0_0_22px_rgba(255,183,3,0.48)]"
        : highlighted
          ? "ring-2 ring-[#06D6A0] shadow-[0_0_18px_rgba(6,214,160,0.42)]"
          : "ring-1 ring-[#FFB703]/35 shadow-[0_6px_16px_rgba(0,0,0,0.55)]";

  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      disabled={onClick ? disabled : undefined}
      onClick={onClick}
      aria-label={showFront && carta ? nombreLegibleCarta(carta) : "Carta boca abajo"}
      aria-pressed={onClick ? selected : undefined}
      className={[
        "card-3d-scene relative shrink-0 transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD166]",
        SIZE_CLASSES[size],
        stateClass,
        onClick && !disabled
          ? "cursor-pointer hover:-translate-y-1 active:scale-95"
          : "",
        disabled && !selected && !highlighted ? "opacity-70" : "",
        className,
      ].join(" ")}
    >
      {/* Halo pulsante GPU para coincidencias (transform + opacity) */}
      {highlighted && !selected && !loserHighlight && (
        <span
          aria-hidden="true"
          className="animate-emerald-beacon pointer-events-none absolute -inset-1 rounded-[inherit] border-2 border-[#06D6A0]/80"
        />
      )}

      <div className={`card-3d-inner rounded-[inherit] ${showFront ? "is-flipped" : ""}`}>
        <div className="card-3d-face">
          <PirateCardBack />
        </div>
        <div className="card-3d-face card-3d-front bg-[#FCF6E3]">
          {carta && <SpanishCardArtwork carta={carta} />}

          {/* Tinte carmesí sutil sobre la carta perdedora en desempate */}
          {loserHighlight && showFront && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#EF233C]/28 via-transparent to-[#EF233C]/12"
            />
          )}

          {selected && (
            <div className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full border border-[#070B13]/40 bg-[#FFB703] text-[#070B13] shadow-md">
              <Check className="h-3.5 w-3.5 stroke-[3]" />
            </div>
          )}
        </div>
      </div>
    </Tag>
  );
};
