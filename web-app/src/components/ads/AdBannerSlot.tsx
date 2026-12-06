import React, { useEffect, useRef } from "react";
import { Compass } from "lucide-react";
import { useConsentimientoCookies } from "../../utils/consentimientoCookies";

export type AdSlotType = "banner-mobile" | "rectangle" | "leaderboard";

export interface AdBannerSlotProps {
  slotType: AdSlotType;
  /** Identificador opcional del bloque en la red publicitaria (sobreescribe el de entorno). */
  slotId?: string;
  className?: string;
}

interface AdDimensionMeta {
  width: number;
  height: number;
  etiqueta: string;
  sizeClass: string;
}

const AD_DIMENSIONS: Record<AdSlotType, AdDimensionMeta> = {
  "banner-mobile": {
    width: 320,
    height: 50,
    etiqueta: "320 × 50",
    sizeClass: "h-[50px] min-h-[50px] w-full max-w-[320px]",
  },
  rectangle: {
    width: 300,
    height: 250,
    etiqueta: "300 × 250",
    sizeClass: "h-[250px] min-h-[250px] w-full max-w-[300px]",
  },
  leaderboard: {
    width: 728,
    height: 90,
    etiqueta: "728 × 90",
    sizeClass: "h-[90px] min-h-[90px] w-full max-w-[728px]",
  },
};

type WindowConAds = Window & {
  adsbygoogle?: unknown[];
};

/** Contador de unidades AdSense montadas para retirar el script de `<head>` al quedar en 0. */
let activeAdSenseMounts = 0;

function removerScriptAdSenseHead(): void {
  const scripts = document.querySelectorAll<HTMLScriptElement>(
    'script[data-el-barco-ads="adsense"]',
  );
  scripts.forEach((script) => {
    if (script.parentNode) {
      script.parentNode.removeChild(script);
    }
  });
}

function resolverSlotIdEntorno(slotType: AdSlotType): string | undefined {
  switch (slotType) {
    case "banner-mobile":
      return import.meta.env.VITE_ADSENSE_SLOT_BANNER_MOBILE?.trim() || undefined;
    case "rectangle":
      return import.meta.env.VITE_ADSENSE_SLOT_RECTANGLE?.trim() || undefined;
    case "leaderboard":
      return import.meta.env.VITE_ADSENSE_SLOT_LEADERBOARD?.trim() || undefined;
  }
}

/**
 * Slot publicitario reservado con dimensiones fijas (0 CLS / layout shift):
 * - En desarrollo (`import.meta.env.DEV`), sin consentimiento publicitario activo o sin red
 *   configurada, muestra un placeholder náutico seguro sin inyectar scripts ni generar errores.
 * - En producción con consentimiento explícito y red configurada (AdSense o script externo),
 *   inyecta el anuncio en el contenedor y limpia completamente nodos y scripts al desmontar o
 *   al revocar el consentimiento.
 */
export const AdBannerSlot: React.FC<AdBannerSlotProps> = ({
  slotType,
  slotId,
  className = "",
}) => {
  const adMountRef = useRef<HTMLDivElement | null>(null);
  const meta = AD_DIMENSIONS[slotType];
  const { consentimientoPublicidad } = useConsentimientoCookies();

  const redConfigurada = import.meta.env.VITE_AD_NETWORK?.trim().toLowerCase() || "";
  const adsenseClient = import.meta.env.VITE_ADSENSE_CLIENT?.trim() || "";
  const resolvedSlotId = slotId?.trim() || resolverSlotIdEntorno(slotType) || "";
  const customScriptUrl = import.meta.env.VITE_AD_SCRIPT_URL?.trim() || "";

  const usarAdSense =
    !import.meta.env.DEV &&
    consentimientoPublicidad &&
    redConfigurada === "adsense" &&
    Boolean(adsenseClient) &&
    Boolean(resolvedSlotId);

  const usarScriptPersonalizado =
    !import.meta.env.DEV &&
    consentimientoPublicidad &&
    redConfigurada !== "" &&
    redConfigurada !== "adsense" &&
    Boolean(customScriptUrl);

  const mostrarAnuncioReal = usarAdSense || usarScriptPersonalizado;

  useEffect(() => {
    const container = adMountRef.current;
    if (!mostrarAnuncioReal || !container) {
      container?.replaceChildren();
      return;
    }

    // Limpia cualquier nodo previo antes de montar la unidad
    container.replaceChildren();

    let scriptInyectado: HTMLScriptElement | null = null;
    let incrementoAdSense = false;

    try {
      if (usarAdSense) {
        activeAdSenseMounts += 1;
        incrementoAdSense = true;

        const scriptExistente = document.querySelector<HTMLScriptElement>(
          'script[data-el-barco-ads="adsense"]',
        );
        if (!scriptExistente) {
          const s = document.createElement("script");
          s.async = true;
          s.crossOrigin = "anonymous";
          s.dataset.elBarcoAds = "adsense";
          s.onerror = () => {
            // Silenciamos fallos de carga por bloqueadores o sin red.
          };
          s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
            adsenseClient,
          )}`;
          document.head.appendChild(s);
        }

        const ins = document.createElement("ins");
        ins.className = "adsbygoogle";
        ins.style.display = "inline-block";
        ins.style.width = `${meta.width}px`;
        ins.style.height = `${meta.height}px`;
        ins.setAttribute("data-ad-client", adsenseClient);
        ins.setAttribute("data-ad-slot", resolvedSlotId);
        container.appendChild(ins);

        const w = window as WindowConAds;
        w.adsbygoogle = w.adsbygoogle || [];
        w.adsbygoogle.push({});
      } else if (usarScriptPersonalizado) {
        const s = document.createElement("script");
        s.async = true;
        s.dataset.elBarcoAds = "custom";
        s.dataset.adSlotType = slotType;
        if (resolvedSlotId) {
          s.dataset.adSlotId = resolvedSlotId;
        }
        s.onerror = () => {
          // Silenciamos fallos de carga de script externo.
        };
        s.src = customScriptUrl;
        container.appendChild(s);
        scriptInyectado = s;
      }
    } catch {
      // Degradación silenciosa si un bloqueador de anuncios o CSP impide cargar la red.
    }

    return () => {
      if (scriptInyectado && scriptInyectado.parentNode) {
        scriptInyectado.parentNode.removeChild(scriptInyectado);
      }
      container.replaceChildren();
      if (incrementoAdSense) {
        activeAdSenseMounts = Math.max(0, activeAdSenseMounts - 1);
        if (activeAdSenseMounts === 0) {
          removerScriptAdSenseHead();
        }
      }
    };
  }, [
    mostrarAnuncioReal,
    usarAdSense,
    usarScriptPersonalizado,
    adsenseClient,
    resolvedSlotId,
    customScriptUrl,
    meta.width,
    meta.height,
    slotType,
  ]);

  const esCompacto = slotType === "banner-mobile";

  return (
    <div
      role="complementary"
      aria-label="Espacio publicitario"
      data-ad-slot={slotType}
      className={[
        "flex w-full justify-center overflow-x-hidden",
        className,
      ].join(" ")}
    >
      <div
        className={[
          "relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#FFB703]/22 bg-[#080E1B]/70 shadow-[inset_0_1px_0_rgba(255,215,128,0.06)]",
          meta.sizeClass,
        ].join(" ")}
      >
        {mostrarAnuncioReal ? (
          <div
            ref={adMountRef}
            className="flex h-full w-full items-center justify-center overflow-hidden"
          />
        ) : (
          <div
            className={[
              "pointer-events-none flex select-none items-center justify-center text-center text-slate-400/80",
              esCompacto ? "flex-row gap-2 px-3" : "flex-col gap-1.5 px-4",
            ].join(" ")}
          >
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#FFD166]/70">
              <Compass className="h-3.5 w-3.5 shrink-0 text-[#FFB703]/65" />
              Espacio publicitario
            </span>
            <span className="rounded-md border border-[#253552] bg-[#0B1220]/85 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-400/85 tabular-nums">
              {meta.etiqueta}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
