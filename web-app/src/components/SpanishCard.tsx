import React from "react";
import { Check } from "lucide-react";
import { nombreLegibleCarta, nombreValorCarta, type CartaDto, type Palo } from "../types/protocol";

export type CardSize = "xs" | "sm" | "md" | "lg";

interface SpanishCardProps {
  carta?: CartaDto | null;
  isFaceUp: boolean;
  size?: CardSize;
  selected?: boolean;
  highlighted?: boolean;
  loserHighlight?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}

const SIZE_CLASSES: Record<CardSize, string> = {
  xs: "w-[50px] h-[74px] rounded-md",
  sm: "w-[62px] h-[92px] rounded-lg",
  md: "w-[78px] h-[116px] rounded-xl",
  lg: "w-[92px] h-[136px] rounded-xl",
};

const PALO_STYLE: Record<
  Palo,
  { primary: string; text: string; frame: string; breaks: number; robe: string }
> = {
  OROS: { primary: "#F4B41A", text: "#9A6700", frame: "#B8860B", breaks: 0, robe: "#C62828" },
  COPAS: { primary: "#C62828", text: "#B71C1C", frame: "#A61C1C", breaks: 1, robe: "#B71C1C" },
  ESPADAS: { primary: "#1D5FA7", text: "#154A8A", frame: "#184E8C", breaks: 2, robe: "#1B4F8A" },
  BASTOS: { primary: "#2E7D32", text: "#1B5E20", frame: "#1F6E38", breaks: 3, robe: "#246B35" },
};

function renderPintaSegments(x0: number, x1: number, y: number, breaks: number, color: string) {
  if (breaks === 0) {
    return <line x1={x0} y1={y} x2={x1} y2={y} stroke={color} strokeWidth={1.7} strokeLinecap="round" />;
  }
  const gap = 5;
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
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    );
  });
}

function OroCoin({ cx, cy, r, ornate = false }: { cx: number; cy: number; r: number; ornate?: boolean }) {
  const rays = ornate ? 12 : 8;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#F4B41A" stroke="#8C5800" strokeWidth={1.2} />
      <circle cx={cx} cy={cy} r={r * 0.78} fill="#FFD54F" stroke="#B87300" strokeWidth={0.8} />
      {Array.from({ length: rays }).map((_, i) => {
        const a = (i * 2 * Math.PI) / rays;
        return (
          <line
            key={i}
            x1={cx + r * 0.3 * Math.cos(a)}
            y1={cy + r * 0.3 * Math.sin(a)}
            x2={cx + r * 0.7 * Math.cos(a)}
            y2={cy + r * 0.7 * Math.sin(a)}
            stroke="#B87300"
            strokeWidth={0.9}
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r * 0.35} fill="#C62828" stroke="#8C5800" strokeWidth={0.7} />
      <circle cx={cx} cy={cy} r={r * 0.16} fill="#FFE082" />
    </g>
  );
}

function CopaIcon({ cx, cy, scale = 1, ornate = false }: { cx: number; cy: number; scale?: number; ornate?: boolean }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <path
        d="M-9.5 -11.5 L9.5 -11.5 C9.5 -3.2 5.4 1.2 0 2.2 C-5.4 1.2 -9.5 -3.2 -9.5 -11.5 Z"
        fill="#F4B41A"
        stroke="#8A1818"
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
      <path
        d="M-8.6 -8.8 L8.6 -8.8 C8.1 -4.8 5.2 -2.2 0 -1.5 C-5.2 -2.2 -8.1 -4.8 -8.6 -8.8 Z"
        fill="#C62828"
      />
      <path d="M-10.5 -12.6 L10.5 -12.6 L9.6 -10.4 L-9.6 -10.4 Z" fill="#FFDF70" stroke="#9A6700" strokeWidth={0.8} />
      {ornate && (
        <>
          <path d="M-9.5 -9.5 C-14.5 -9.5 -14.5 -2.5 -8.5 -1.5 M9.5 -9.5 C14.5 -9.5 14.5 -2.5 8.5 -1.5" fill="none" stroke="#F4B41A" strokeWidth={1.6} strokeLinecap="round" />
          <path d="M-5.5 -12.6 C-4 -16.5 4 -16.5 5.5 -12.6 Z" fill="#C62828" stroke="#9A6700" strokeWidth={0.8} />
        </>
      )}
      <path d="M-1.9 1.8 L1.9 1.8 L2.4 9.8 L-2.4 9.8 Z" fill="#F4B41A" stroke="#8A1818" strokeWidth={0.9} />
      <circle cx={0} cy={5.8} r={2.6} fill="#C62828" stroke="#9A6700" strokeWidth={0.8} />
      <path d="M-7.8 12.8 C-6.5 9.6 -3.5 9.2 0 9.2 C3.5 9.2 6.5 9.6 7.8 12.8 Z" fill="#F4B41A" stroke="#8A1818" strokeWidth={1} />
    </g>
  );
}

function EspadaIcon({ cx, cy, scale = 1, rot = 0 }: { cx: number; cy: number; scale?: number; rot?: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${scale})`}>
      <path d="M0 -23 L3.4 -16.5 L2.6 11 L-2.6 11 L-3.4 -16.5 Z" fill="#1D5FA7" stroke="#0F3560" strokeWidth={0.95} strokeLinejoin="round" />
      <path d="M0 -21.8 L2.4 -16.4 L1.8 10.2 L0 10.2 Z" fill="#90BCE8" />
      <path d="M-8.5 10.8 C-5.5 12.5 5.5 12.5 8.5 10.8" fill="none" stroke="#F4B41A" strokeWidth={2.4} strokeLinecap="round" />
      <path d="M-1.7 11.6 L1.7 11.6 L1.5 19.4 L-1.5 19.4 Z" fill="#C62828" stroke="#7A1212" strokeWidth={0.75} />
      <circle cx={0} cy={21} r={2.3} fill="#F4B41A" stroke="#8C5800" strokeWidth={0.8} />
    </g>
  );
}

function BastoIcon({ cx, cy, scale = 1, rot = 0 }: { cx: number; cy: number; scale?: number; rot?: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${scale})`}>
      <path d="M-4.6 -19.5 C-4.6 -23 4.6 -23 4.6 -19.5 L3.2 19.5 C3.2 22.2 -3.2 22.2 -3.2 19.5 Z" fill="#2E7D32" stroke="#164719" strokeWidth={1.05} />
      <path d="M-1.5 -19.5 L1.4 -19.5 L0.8 19 L-1 19 Z" fill="#4CAF50" />
      <path d="M-4.2 -9.5 C-8.2 -11.5 -8.5 -6.5 -4 -5.5 Z" fill="#388E3C" stroke="#164719" strokeWidth={0.85} />
      <path d="M4 -2 C8.2 -4 8.4 1.2 3.8 2 Z" fill="#388E3C" stroke="#164719" strokeWidth={0.85} />
      <line x1={-4} y1={-14} x2={4} y2={-14} stroke="#F4B41A" strokeWidth={1.8} strokeLinecap="round" />
      <line x1={-3.8} y1={-1.2} x2={3.8} y2={-1.2} stroke="#C62828" strokeWidth={2.1} strokeLinecap="round" />
      <line x1={-3.5} y1={13.5} x2={3.5} y2={13.5} stroke="#F4B41A" strokeWidth={1.8} strokeLinecap="round" />
    </g>
  );
}

function SuitEmblem({ palo, cx, cy, scale }: { palo: Palo; cx: number; cy: number; scale: number }) {
  if (palo === "OROS") return <OroCoin cx={cx} cy={cy} r={11 * scale} />;
  if (palo === "COPAS") return <CopaIcon cx={cx} cy={cy} scale={scale} />;
  if (palo === "ESPADAS") return <EspadaIcon cx={cx} cy={cy} scale={scale * 0.72} />;
  return <BastoIcon cx={cx} cy={cy} scale={scale * 0.72} />;
}

function SpanishCardArtwork({ carta }: { carta: CartaDto }) {
  const style = PALO_STYLE[carta.palo];
  const n = carta.numero;

  const renderPips = () => {
    if (n >= 10) {
      // Figuras clásicas: Sota (10), Caballo (11), Rey (12)
      const isRey = n === 12;
      const isCaballo = n === 11;
      return (
        <g>
          <rect x={15} y={115} width={70} height={14} fill="#F3D9A6" stroke="#B8860B" strokeWidth={0.8} />
          <SuitEmblem palo={carta.palo} cx={75} cy={31} scale={0.58} />
          {isCaballo ? (
            <>
              <path d="M32 85 C32 74 58 72 68 82 C72 88 68 96 58 96 L38 95 C32 94 30 89 32 85 Z" fill="#F5EFE2" stroke="#5E4E3D" strokeWidth={1.1} />
              <path d="M34 82 C29 72 28 60 34 55 C38 52 42 55 43 62 L44 78 Z" fill="#F5EFE2" stroke="#5E4E3D" strokeWidth={1} />
              <path d="M32 57 L22 63 L24 67 L35 64 Z" fill="#F5EFE2" stroke="#5E4E3D" strokeWidth={0.95} />
              <path d="M34 89 L23 103 L27 106 L38 94 Z M58 92 L65 117 L70 117 L64 90 Z" fill="#EFE6D5" stroke="#6B5B4A" strokeWidth={0.9} />
              <path d="M42 76 L64 77 L62 96 L40 95 Z" fill={style.robe} stroke="#F4B41A" strokeWidth={1.2} />
              <path d="M46 50 L62 50 L65 78 L44 78 Z" fill={style.robe} stroke="#3A2410" strokeWidth={1} />
              <circle cx={54} cy={41} r={6.5} fill="#F6CFA8" stroke="#6B4226" strokeWidth={0.9} />
              <path d="M43 36 L65 36 L60 29 L48 29 Z" fill={style.robe} stroke="#3A2410" strokeWidth={0.95} />
              <line x1={43} y1={36} x2={65} y2={36} stroke="#F4B41A" strokeWidth={1.5} />
            </>
          ) : (
            <>
              <path
                d={isRey ? "M27 60 C24 80 24 104 28 118 L72 118 C76 104 76 80 73 60 L60 55 L40 55 Z" : "M38 56 L62 56 L67 96 L33 96 Z"}
                fill={style.robe}
                stroke="#3A2410"
                strokeWidth={1.1}
              />
              {!isRey && (
                <>
                  <path d="M42 95 L37 118 L43 118 L47 95 Z" fill="#F4B41A" stroke="#4A2E14" strokeWidth={0.9} />
                  <path d="M53 95 L58 118 L64 118 L58 95 Z" fill={style.robe} stroke="#4A2E14" strokeWidth={0.9} />
                </>
              )}
              <path d="M44 58 L56 58 L57 116 L43 116 Z" fill="#F4B41A" opacity={0.92} />
              <line x1={35} y1={82} x2={65} y2={82} stroke="#3A2410" strokeWidth={2.4} />
              <circle cx={50} cy={44} r={7.5} fill="#F6CFA8" stroke="#6B4226" strokeWidth={0.9} />
              {isRey ? (
                <>
                  <path d="M43 46 C43 53 47 57 50 57 C53 57 57 53 57 46 C54 49 46 49 43 46 Z" fill="#4E342E" />
                  <path d="M39 38 L38 27 L44 33 L50 24 L56 33 L62 27 L61 38 Z" fill="#F4B41A" stroke="#8C5800" strokeWidth={1} />
                  <circle cx={50} cy={34.5} r={1.4} fill="#C62828" />
                </>
              ) : (
                <>
                  <path d="M38 39 C40 30 60 30 62 39 Z" fill={style.robe} stroke="#3A2410" strokeWidth={1} />
                  <line x1={38} y1={39} x2={62} y2={39} stroke="#F4B41A" strokeWidth={1.6} />
                  <path d="M57 33 C64 26 70 29 66 36" fill="none" stroke="#FFE082" strokeWidth={2} strokeLinecap="round" />
                </>
              )}
            </>
          )}
          <SuitEmblem palo={carta.palo} cx={29} cy={isCaballo ? 44 : 73} scale={isRey ? 0.92 : 0.8} />
          <text x={50} y={125} textAnchor="middle" fontSize="9" fontWeight="800" fill="#4A2E14">
            {nombreValorCarta(n).toUpperCase()}
          </text>
        </g>
      );
    }

    if (carta.palo === "OROS") {
      if (n === 1) return <OroCoin cx={50} cy={75} r={22} ornate />;
      const map: Record<number, [number, [number, number][]]> = {
        2: [14, [[50, 48], [50, 102]]],
        3: [12, [[50, 39], [50, 75], [50, 111]]],
        4: [12, [[33, 48], [67, 48], [33, 102], [67, 102]]],
        5: [11, [[32, 43], [68, 43], [50, 75], [32, 107], [68, 107]]],
        6: [10.5, [[33, 39], [67, 39], [33, 75], [67, 75], [33, 111], [67, 111]]],
        7: [10, [[32, 38], [68, 38], [32, 75], [50, 75], [68, 75], [32, 112], [68, 112]]],
      };
      const [r, pts] = map[n];
      return pts.map(([cx, cy], i) => <OroCoin key={i} cx={cx} cy={cy} r={r} />);
    }

    if (carta.palo === "COPAS") {
      if (n === 1) return <CopaIcon cx={50} cy={78} scale={2.1} ornate />;
      const map: Record<number, [number, [number, number][]]> = {
        2: [1.15, [[50, 48], [50, 102]]],
        3: [1.0, [[50, 42], [34, 98], [66, 98]]],
        4: [0.96, [[34, 48], [66, 48], [34, 102], [66, 102]]],
        5: [0.86, [[32, 43], [68, 43], [50, 75], [32, 107], [68, 107]]],
        6: [0.84, [[34, 40], [66, 40], [34, 75], [66, 75], [34, 110], [66, 110]]],
        7: [0.8, [[33, 39], [67, 39], [28, 75], [50, 75], [72, 75], [33, 111], [67, 111]]],
      };
      const [sc, pts] = map[n];
      return pts.map(([cx, cy], i) => <CopaIcon key={i} cx={cx} cy={cy} scale={sc} />);
    }

    if (carta.palo === "ESPADAS") {
      if (n === 1) return <EspadaIcon cx={50} cy={75} scale={2.0} />;
      const map: Record<number, [number, [number, number, number][]]> = {
        2: [1.5, [[36, 75, 8], [64, 75, -8]]],
        3: [1.4, [[31, 76, 12], [50, 74, 0], [69, 76, -12]]],
        4: [0.95, [[34, 49, 10], [66, 49, -10], [34, 102, 10], [66, 102, -10]]],
        5: [0.9, [[31, 46, 12], [69, 46, -12], [50, 75, 0], [31, 104, 12], [69, 104, -12]]],
        6: [0.9, [[31, 48, 0], [50, 48, 0], [69, 48, 0], [31, 102, 0], [50, 102, 0], [69, 102, 0]]],
        7: [0.76, [[34, 43, 0], [66, 43, 0], [29, 76, 0], [50, 76, 0], [71, 76, 0], [34, 109, 0], [66, 109, 0]]],
      };
      const [sc, pts] = map[n];
      return pts.map(([cx, cy, rot], i) => <EspadaIcon key={i} cx={cx} cy={cy} scale={sc} rot={rot} />);
    }

    // BASTOS
    if (n === 1) return <BastoIcon cx={50} cy={75} scale={2.0} />;
    const map: Record<number, [number, [number, number, number][]]> = {
      2: [1.6, [[50, 75, 24], [50, 75, -24]]],
      3: [1.5, [[50, 75, 26], [50, 75, -26], [50, 75, 0]]],
      4: [0.95, [[34, 49, 12], [66, 49, -12], [34, 102, 12], [66, 102, -12]]],
      5: [0.9, [[31, 46, 14], [69, 46, -14], [50, 75, 0], [31, 104, 14], [69, 104, -14]]],
      6: [0.9, [[31, 48, 0], [50, 48, 0], [69, 48, 0], [31, 102, 0], [50, 102, 0], [69, 102, 0]]],
      7: [0.76, [[34, 43, 0], [66, 43, 0], [29, 76, 0], [50, 76, 0], [71, 76, 0], [34, 109, 0], [66, 109, 0]]],
    };
    const [sc, pts] = map[n];
    return pts.map(([cx, cy, rot], i) => <BastoIcon key={i} cx={cx} cy={cy} scale={sc} rot={rot} />);
  };

  return (
    <svg viewBox="0 0 100 150" className="h-full w-full select-none" aria-hidden="true">
      <rect width={100} height={150} fill="#FFFBF0" />
      <rect x={3} y={3} width={94} height={144} fill="#FFFDF6" stroke="#D8C59B" strokeWidth={1.2} />
      <line x1={11} y1={23} x2={11} y2={137} stroke={style.frame} strokeWidth={1.5} strokeLinecap="round" />
      <line x1={89} y1={13} x2={89} y2={127} stroke={style.frame} strokeWidth={1.5} strokeLinecap="round" />
      {renderPintaSegments(24, 89, 13, style.breaks, style.frame)}
      {renderPintaSegments(11, 76, 137, style.breaks, style.frame)}
      {renderPips()}
      <text x={8} y={19} fontSize="14" fontWeight="900" fill={style.text}>
        {n}
      </text>
      <text x={92} y={142} textAnchor="end" fontSize="14" fontWeight="900" fill={style.text}>
        {n}
      </text>
    </svg>
  );
}

function PirateCardBack() {
  return (
    <svg viewBox="0 0 100 150" className="h-full w-full select-none" aria-hidden="true">
      <rect width={100} height={150} fill="#151D2A" />
      <rect x={7} y={7} width={86} height={136} rx={7} fill="none" stroke="#FFB703" strokeWidth={1.8} strokeOpacity={0.85} />
      <rect x={12} y={12} width={76} height={126} rx={5} fill="none" stroke="#FFD166" strokeWidth={0.8} strokeOpacity={0.4} />
      <path d="M50 38 L74 75 L50 112 L26 75 Z" fill="#FFB703" fillOpacity={0.14} stroke="#FFD166" strokeWidth={1.6} />
      <path d="M50 56 L53 71 L68 75 L53 79 L50 94 L47 79 L32 75 L47 71 Z" fill="#FFB703" />
      <circle cx={50} cy={75} r={3.5} fill="#0D131F" />
    </svg>
  );
}

export const SpanishCard: React.FC<SpanishCardProps> = ({
  carta,
  isFaceUp,
  size = "md",
  selected = false,
  highlighted = false,
  loserHighlight = false,
  disabled = false,
  onClick,
  className = "",
}) => {
  const showFront = isFaceUp && Boolean(carta);
  const borderClass = loserHighlight
    ? "ring-2 ring-[#EF233C] shadow-[0_0_18px_rgba(239,35,60,0.65)]"
    : selected
      ? "ring-2 ring-[#FFB703] -translate-y-1.5 shadow-[0_6px_16px_rgba(255,183,3,0.45)]"
      : highlighted
        ? "ring-2 ring-[#06D6A0] shadow-[0_0_12px_rgba(6,214,160,0.45)]"
        : "ring-1 ring-[#FFB703]/45";

  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      disabled={onClick ? disabled : undefined}
      onClick={onClick}
      aria-label={showFront && carta ? nombreLegibleCarta(carta) : "Carta boca abajo"}
      className={[
        "card-3d-scene relative shrink-0 transition-transform duration-200",
        SIZE_CLASSES[size],
        borderClass,
        onClick && !disabled ? "cursor-pointer active:scale-95" : "",
        className,
      ].join(" ")}
    >
      <div className={`card-3d-inner rounded-[inherit] ${showFront ? "is-flipped" : ""}`}>
        <div className="card-3d-face">
          <PirateCardBack />
        </div>
        <div className="card-3d-face card-3d-front bg-[#FFFBF0]">
          {carta && <SpanishCardArtwork carta={carta} />}
          {selected && (
            <div className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#FFB703] text-[#0D131F] shadow">
              <Check className="h-3.5 w-3.5 stroke-[3]" />
            </div>
          )}
        </div>
      </div>
    </Tag>
  );
};
