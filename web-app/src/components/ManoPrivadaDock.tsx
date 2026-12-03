import React, { useEffect, useState } from "react";
import type {
  CartaDto,
  CartaPiramideDto,
  FaseSala,
  PermisosClienteDto,
} from "../types/protocol";
import { SpanishCard } from "./SpanishCard";

interface ManoPrivadaDockProps {
  fase: FaseSala;
  manoPrivada: CartaDto[];
  cartaPiramideActual: CartaPiramideDto | null;
  permisos: PermisosClienteDto;
  onDescartar: (idsCartas: string[]) => void;
}

export const ManoPrivadaDock: React.FC<ManoPrivadaDockProps> = ({
  fase,
  manoPrivada,
  cartaPiramideActual,
  permisos,
  onDescartar,
}) => {
  const [seleccionadas, setSeleccionadas] = useState<string[]>([]);

  useEffect(() => {
    setSeleccionadas([]);
  }, [cartaPiramideActual?.fila, cartaPiramideActual?.posicion, manoPrivada.length]);

  const toggleCarta = (id: string) => {
    setSeleccionadas((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const puedeDescartarFase =
    fase === "PIRAMIDE" &&
    permisos.puedoAccionar &&
    Boolean(cartaPiramideActual?.revelada && cartaPiramideActual.carta);

  const tragosCalculados =
    seleccionadas.length * (cartaPiramideActual?.tragosAsignados ?? 0);

  return (
    <footer className="sticky bottom-0 z-30 border-t border-[#FFB703]/35 bg-[#0D131F]/95 px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] backdrop-blur">
      <div className="mx-auto max-w-md space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#FFD166]">
            Tu mano privada ({manoPrivada.length})
          </span>
          {permisos.debeSacarDesempate ? (
            <span className="rounded-full bg-[#EF233C] px-2.5 py-0.5 text-[10px] font-black text-white">
              ¡Saca carta en el duelo!
            </span>
          ) : permisos.puedoAccionar ? (
            <span className="rounded-full bg-[#06D6A0] px-2.5 py-0.5 text-[10px] font-black text-[#0D131F]">
              Puedes accionar
            </span>
          ) : (
            <span className="rounded-full border border-[#2C3B57] px-2.5 py-0.5 text-[10px] font-bold text-slate-400">
              Esperando turno
            </span>
          )}
        </div>

        {manoPrivada.length === 0 ? (
          <p className="py-2 text-center text-xs text-slate-400">
            {fase === "SIN_INICIAR"
              ? "Recibirás tus cartas privadas cuando el anfitrión inicie la partida."
              : "¡Sin cartas en mano!"}
          </p>
        ) : (
          <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto py-1">
            {manoPrivada.map((carta) => {
              const coincide =
                puedeDescartarFase && carta.numero === cartaPiramideActual?.carta?.numero;
              const estaSeleccionada = seleccionadas.includes(carta.id);
              return (
                <SpanishCard
                  key={carta.id}
                  carta={carta}
                  isFaceUp
                  size="sm"
                  selected={estaSeleccionada}
                  highlighted={coincide && !estaSeleccionada}
                  disabled={!coincide}
                  onClick={coincide ? () => toggleCarta(carta.id) : undefined}
                />
              );
            })}
          </div>
        )}

        {seleccionadas.length > 0 && puedeDescartarFase && (
          <button
            type="button"
            onClick={() => {
              onDescartar(seleccionadas);
              setSeleccionadas([]);
            }}
            className="w-full rounded-xl bg-[#FFB703] py-2.5 text-xs font-black uppercase tracking-wider text-[#0D131F] shadow active:scale-[0.98]"
          >
            Descartar ({seleccionadas.length}) · Repartir {tragosCalculados}{" "}
            {tragosCalculados === 1 ? "trago" : "tragos"}
          </button>
        )}
      </div>
    </footer>
  );
};
