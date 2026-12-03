import { describe, expect, it } from "vitest";
import { crearBarajaEspanola } from "./deck.js";
import { iniciarDesempate, registrarYResolverDesempate, serializarDesempatePublico } from "./desempate.js";
import { RoomError, RoomManager } from "./roomEngine.js";
import type { CartaDto } from "../types/protocol.js";

function carta(numero: number, palo: CartaDto["palo"] = "OROS"): CartaDto {
  return { id: `${palo}_${numero}`, numero, palo };
}

describe("Baraja española de 40 cartas", () => {
  it("crea exactamente 40 cartas únicas sin 8 ni 9", () => {
    const baraja = crearBarajaEspanola(1);
    expect(baraja).toHaveLength(40);
    expect(new Set(baraja.map((c) => c.id)).size).toBe(40);
    expect(baraja.some((c) => c.numero === 8 || c.numero === 9)).toBe(false);
  });
});

describe("Duelo de Desempate puro", () => {
  it("declara perdedor a quien saca la carta de mayor valor numérico", () => {
    const nombres = { j1: "Ana", j2: "Carlos" };
    const inicio = iniciarDesempate(["j1", "j2"]);

    const tras1 = registrarYResolverDesempate(inicio, "j1", carta(4, "OROS"), nombres);
    expect(tras1.estado.resuelto).toBe(false);
    expect(tras1.estado.perdedorId).toBeNull();

    // Antes de resolverse, la vista pública oculta la carta de j1
    const vistaParcial = serializarDesempatePublico(tras1.estado);
    expect(vistaParcial.cartasExtraidas.j1).toEqual({ haSacado: true, carta: null });
    expect(vistaParcial.cartasExtraidas.j2).toEqual({ haSacado: false, carta: null });

    const tras2 = registrarYResolverDesempate(tras1.estado, "j2", carta(12, "BASTOS"), nombres);
    expect(tras2.estado.resuelto).toBe(true);
    expect(tras2.estado.perdedorId).toBe("j2");
    expect(tras2.estado.ronda).toBe(1);
    expect(tras2.estado.mensajeResultado).toContain("Carlos");

    // Al resolverse, ambas cartas quedan visibles para el volteo 3D sincronizado
    const vistaResuelta = serializarDesempatePublico(tras2.estado);
    expect(vistaResuelta.cartasExtraidas.j1.carta?.numero).toBe(4);
    expect(vistaResuelta.cartasExtraidas.j2.carta?.numero).toBe(12);
  });

  it("en empate numérico exacto incrementa ronda, limpia cartas y repite con los mismos contendientes", () => {
    const nombres = { j1: "Ana", j2: "Carlos" };
    const inicio = iniciarDesempate(["j1", "j2"]);

    const r1p1 = registrarYResolverDesempate(inicio, "j1", carta(7, "OROS"), nombres);
    const r1Empate = registrarYResolverDesempate(r1p1.estado, "j2", carta(7, "BASTOS"), nombres);

    expect(r1Empate.estado.resuelto).toBe(false);
    expect(r1Empate.estado.perdedorId).toBeNull();
    expect(r1Empate.estado.ronda).toBe(2);
    expect(r1Empate.estado.contendientesIds).toEqual(["j1", "j2"]);
    expect(r1Empate.estado.cartasExtraidas).toEqual({ j1: null, j2: null });
    expect(r1Empate.cartasEmpatadasADescartar).toHaveLength(2);

    // Ronda 2: 11 > 2 -> pierde j1
    const r2p1 = registrarYResolverDesempate(r1Empate.estado, "j1", carta(11, "COPAS"), nombres);
    const r2Fin = registrarYResolverDesempate(r2p1.estado, "j2", carta(2, "ESPADAS"), nombres);
    expect(r2Fin.estado.resuelto).toBe(true);
    expect(r2Fin.estado.ronda).toBe(2);
    expect(r2Fin.estado.perdedorId).toBe("j1");
  });
});

describe("RoomManager — salas, privacidad, pirámide, desempate y El Barco", () => {
  it("crea sala de 4 letras, une jugadores, mantiene manos privadas y permite reconectar", () => {
    const manager = new RoomManager(() => 0.25);
    const host = manager.crearSala("Ana");
    expect(host.codigoSala).toMatch(/^[A-Z]{4}$/);

    const invitado = manager.unirseSala(host.codigoSala, "Carlos");
    expect(invitado.jugadorId).toBe("j2");

    manager.iniciarPartida(host.codigoSala, host.jugadorId, 4);

    const vistaAna = manager.construirEstadoParaCliente(host.codigoSala, host.jugadorId);
    const vistaCarlos = manager.construirEstadoParaCliente(host.codigoSala, invitado.jugadorId);

    expect(vistaAna.fase).toBe("PIRAMIDE");
    expect(vistaAna.miManoPrivada).toHaveLength(4);
    expect(vistaCarlos.miManoPrivada).toHaveLength(4);
    // Las manos son completamente disjuntas (no se filtran cartas del rival)
    const idsAna = new Set(vistaAna.miManoPrivada.map((c) => c.id));
    expect(vistaCarlos.miManoPrivada.every((c) => !idsAna.has(c.id))).toBe(true);
    // Las cartas no reveladas de la pirámide van en null
    expect(vistaAna.tableroPiramide?.cartas.every((c) => c.carta === null && !c.revelada)).toBe(true);

    // Reconexión con token válido
    manager.marcarDesconectado(host.codigoSala, invitado.jugadorId);
    expect(
      manager.construirEstadoParaCliente(host.codigoSala, host.jugadorId).jugadores[1].conectado,
    ).toBe(false);

    manager.reconectar(host.codigoSala, invitado.jugadorId, invitado.sessionToken);
    expect(
      manager.construirEstadoParaCliente(host.codigoSala, host.jugadorId).jugadores[1].conectado,
    ).toBe(true);

    expect(() => manager.reconectar(host.codigoSala, invitado.jugadorId, "token-falso")).toThrow(RoomError);
  });

  it("completa la pirámide en empate, ejecuta desempate (empate + resolución) y entra al Barco", () => {
    const manager = new RoomManager(() => 0.1);
    const host = manager.crearSala("Ana");
    const invitado = manager.unirseSala(host.codigoSala, "Carlos");
    manager.iniciarPartida(host.codigoSala, host.jugadorId, 4);

    // Destapamos las 15 cartas sin descartes -> ambos quedan con 4 cartas -> empate al cerrar (16º toque)
    for (let i = 0; i < 16; i++) {
      manager.destaparCartaPiramide(host.codigoSala, host.jugadorId);
    }

    const estadoDesempate = manager.construirEstadoParaCliente(host.codigoSala, host.jugadorId);
    expect(estadoDesempate.fase).toBe("DESEMPATE");
    expect(estadoDesempate.permisosCliente.debeSacarDesempate).toBe(true);

    // Inyectamos mazo determinista: Ronda 1 empate 6 vs 6; Ronda 2 pierde j2 con 12 vs 3
    manager.inyectarMazoParaTest(host.codigoSala, [
      carta(6, "OROS"),
      carta(6, "COPAS"),
      carta(3, "BASTOS"),
      carta(12, "ESPADAS"),
      carta(4, "OROS"),
      carta(7, "COPAS"),
      carta(5, "BASTOS"),
      carta(2, "OROS"),
    ]);

    manager.sacarCartaDesempate(host.codigoSala, "j1");
    manager.sacarCartaDesempate(host.codigoSala, "j2");

    const trasEmpate = manager.construirEstadoParaCliente(host.codigoSala, "j1");
    expect(trasEmpate.fase).toBe("DESEMPATE");
    expect(trasEmpate.desempate?.ronda).toBe(2);
    expect(trasEmpate.desempate?.resuelto).toBe(false);

    manager.sacarCartaDesempate(host.codigoSala, "j1");
    manager.sacarCartaDesempate(host.codigoSala, "j2");

    const trasResolucion = manager.construirEstadoParaCliente(host.codigoSala, "j2");
    expect(trasResolucion.desempate?.resuelto).toBe(true);
    expect(trasResolucion.desempate?.perdedorId).toBe("j2");
    expect(trasResolucion.permisosCliente.puedoAccionar).toBe(true);

    manager.confirmarFinDesempate(host.codigoSala, "j2");

    const enBarcoJ2 = manager.construirEstadoParaCliente(host.codigoSala, "j2");
    const enBarcoJ1 = manager.construirEstadoParaCliente(host.codigoSala, "j1");
    expect(enBarcoJ2.fase).toBe("BARCO_PASO_1_PAR_IMPAR");
    expect(enBarcoJ2.tableroBarco?.jugadorEnBarcoId).toBe("j2");
    expect(enBarcoJ2.permisosCliente.puedoAccionar).toBe(true);
    expect(enBarcoJ1.permisosCliente.puedoAccionar).toBe(false);
    expect(enBarcoJ2.jugadores.find((j) => j.id === "j2")?.tragosTotales).toBe(1);

    // 4 aciertos seguidos en El Barco -> FINALIZADO
    manager.responderBarco(host.codigoSala, "j2", 1, true); // 4 par
    manager.responderBarco(host.codigoSala, "j2", 2, true); // 7 arriba de 4
    manager.responderBarco(host.codigoSala, "j2", 3, true); // 5 dentro de 4..7
    manager.responderBarco(host.codigoSala, "j2", 4, null, "OROS"); // 2 de Oros

    expect(manager.construirEstadoParaCliente(host.codigoSala, "j2").fase).toBe("FINALIZADO");
  });
});
