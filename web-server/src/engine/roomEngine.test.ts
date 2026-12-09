import { describe, expect, it } from "vitest";
import { CARTAS_POR_MAZO, crearBarajaEspanola, mazosNecesarios, nombreLegibleCarta } from "./deck.js";
import { iniciarDesempate, registrarYResolverDesempate, serializarDesempatePublico } from "./desempate.js";
import { RoomError, RoomManager } from "./roomEngine.js";
import type { CartaDto, ValorCarta } from "../types/protocol.js";

function carta(numero: ValorCarta, palo: CartaDto["palo"] = "OROS"): CartaDto {
  return { id: `${palo}_${numero}`, numero, palo };
}

describe("Baraja española completa de 48 cartas (incluyendo 8 y 9)", () => {
  it("crea exactamente 48 cartas únicas con 8 y 9 en los 4 palos", () => {
    const baraja = crearBarajaEspanola(1);
    expect(CARTAS_POR_MAZO).toBe(48);
    expect(baraja).toHaveLength(48);
    expect(new Set(baraja.map((c) => c.id)).size).toBe(48);

    const ochos = baraja.filter((c) => c.numero === 8);
    const nueves = baraja.filter((c) => c.numero === 9);
    expect(ochos).toHaveLength(4);
    expect(nueves).toHaveLength(4);
    expect(new Set(ochos.map((c) => c.palo))).toEqual(new Set(["OROS", "COPAS", "ESPADAS", "BASTOS"]));
    expect(new Set(nueves.map((c) => c.palo))).toEqual(new Set(["OROS", "COPAS", "ESPADAS", "BASTOS"]));
    expect(nombreLegibleCarta(carta(8, "OROS"))).toBe("8 de Oros");
    expect(nombreLegibleCarta(carta(9, "COPAS"))).toBe("9 de Copas");
  });

  it("calcula mazos necesarios sobre baraja de 48 cartas", () => {
    // 15 + 8*4 + 1 = 48 -> 1 mazo exacto
    expect(mazosNecesarios(8, 4)).toBe(1);
    // 15 + 9*4 + 1 = 52 -> 2 mazos
    expect(mazosNecesarios(9, 4)).toBe(2);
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

  it("aplica orden numérico natural para 8 y 9 en desempate y Las 4 Pruebas de El Barco", () => {
    const nombres = { j1: "Ana", j2: "Carlos" };
    // Desempate: 9 > 8 (pierde j2), y empate exacto 8 vs 8 incrementa ronda
    const empate8 = registrarYResolverDesempate(
      registrarYResolverDesempate(iniciarDesempate(["j1", "j2"]), "j1", carta(8, "OROS"), nombres).estado,
      "j2",
      carta(8, "COPAS"),
      nombres,
    );
    expect(empate8.estado.resuelto).toBe(false);
    expect(empate8.estado.ronda).toBe(2);

    const duelo8vs9 = registrarYResolverDesempate(
      registrarYResolverDesempate(empate8.estado, "j1", carta(8, "ESPADAS"), nombres).estado,
      "j2",
      carta(9, "BASTOS"),
      nombres,
    );
    expect(duelo8vs9.estado.resuelto).toBe(true);
    expect(duelo8vs9.estado.perdedorId).toBe("j2");

    // El Barco con 8 (par) y 9 (impar) dentro de rango 7..10 y repetida sin reinicio
    const manager = new RoomManager(() => 0.1);
    const host = manager.crearSala("Ana");
    manager.unirseSala(host.codigoSala, "Carlos");
    manager.iniciarPartida(host.codigoSala, host.jugadorId, 4);
    for (let i = 0; i < 16; i++) {
      manager.destaparCartaPiramide(host.codigoSala, host.jugadorId);
    }

    manager.inyectarMazoParaTest(host.codigoSala, [
      carta(7, "OROS"),    // Desempate j1
      carta(9, "COPAS"),   // Desempate j2 -> pierde j2 (9 > 7)
      carta(8, "OROS"),    // Paso 1: 8 es PAR -> acierto
      carta(10, "COPAS"),  // Paso 2: 10 > 8 (arriba) -> acierto (rango 8..10)
      carta(8, "ESPADAS"), // Paso 3: 8 == extremo -> REPETIDA (sin reinicio)
      carta(9, "BASTOS"),  // Paso 3: 9 dentro de (8, 10) -> acierto
      carta(9, "OROS"),    // Paso 4: OROS -> acierto y FINALIZADO
    ]);

    manager.sacarCartaDesempate(host.codigoSala, "j1");
    manager.sacarCartaDesempate(host.codigoSala, "j2");
    manager.confirmarFinDesempate(host.codigoSala, "j2");

    manager.responderBarco(host.codigoSala, "j2", 1, true); // 8 PAR
    expect(manager.construirEstadoParaCliente(host.codigoSala, "j2").fase).toBe("BARCO_PASO_2_ARRIBA_ABAJO");

    manager.responderBarco(host.codigoSala, "j2", 2, true); // 10 > 8
    expect(manager.construirEstadoParaCliente(host.codigoSala, "j2").fase).toBe("BARCO_PASO_3_DENTRO_FUERA");

    manager.responderBarco(host.codigoSala, "j2", 3, true); // 8 repetida -> sigue en paso 3
    const trasRepetida = manager.construirEstadoParaCliente(host.codigoSala, "j2");
    expect(trasRepetida.fase).toBe("BARCO_PASO_3_DENTRO_FUERA");
    expect(trasRepetida.tableroBarco?.ultimoResultadoBarco).toBe("REPETIDA");

    manager.responderBarco(host.codigoSala, "j2", 3, true); // 9 dentro de 8..10
    expect(manager.construirEstadoParaCliente(host.codigoSala, "j2").fase).toBe("BARCO_PASO_4_PALO");

    manager.responderBarco(host.codigoSala, "j2", 4, null, "OROS");
    expect(manager.construirEstadoParaCliente(host.codigoSala, "j2").fase).toBe("FINALIZADO");
  });

  it("expone carta, paso (1..4), racha previa y secuencia única al fallar una prueba de El Barco", () => {
    const manager = new RoomManager(() => 0.1);
    const host = manager.crearSala("Ana");
    manager.unirseSala(host.codigoSala, "Carlos");
    manager.iniciarPartida(host.codigoSala, host.jugadorId, 4);
    for (let i = 0; i < 16; i++) {
      manager.destaparCartaPiramide(host.codigoSala, host.jugadorId);
    }

    const c1 = carta(6, "OROS");
    const c2 = carta(9, "COPAS");
    const cFalloPaso3 = carta(12, "BASTOS");
    const cAciertoNuevo = carta(4, "ESPADAS");
    const cFalloPaso2 = carta(4, "OROS");

    manager.inyectarMazoParaTest(host.codigoSala, [
      carta(2, "OROS"),   // Desempate j1
      carta(11, "COPAS"), // Desempate j2 -> pierde j2
      c1,                 // Paso 1: 6 PAR -> acierto
      c2,                 // Paso 2: 9 > 6 (arriba) -> acierto
      cFalloPaso3,        // Paso 3: pide DENTRO entre 6..9, sale 12 -> FALLO en paso 3
      cAciertoNuevo,      // Nuevo intento Paso 1: 4 PAR -> acierto (limpia ultimoFalloBarco)
      cFalloPaso2,        // Nuevo intento Paso 2: pide arriba de 4, sale 4 (igual) -> FALLO en paso 2
    ]);

    manager.sacarCartaDesempate(host.codigoSala, "j1");
    manager.sacarCartaDesempate(host.codigoSala, "j2");
    manager.confirmarFinDesempate(host.codigoSala, "j2");

    manager.responderBarco(host.codigoSala, "j2", 1, true); // acierto 6 par
    manager.responderBarco(host.codigoSala, "j2", 2, true); // acierto 9 > 6
    manager.responderBarco(host.codigoSala, "j2", 3, true); // fallo: 12 no está dentro de (6, 9)

    const trasFalloPaso3 = manager.construirEstadoParaCliente(host.codigoSala, "j2");
    expect(trasFalloPaso3.fase).toBe("BARCO_PASO_1_PAR_IMPAR");
    expect(trasFalloPaso3.tableroBarco?.rachaBarco).toEqual([]);
    expect(trasFalloPaso3.tableroBarco?.ultimoResultadoBarco).toBe("FALLO");
    expect(trasFalloPaso3.tableroBarco?.ultimaCarta).toEqual(cFalloPaso3);
    expect(trasFalloPaso3.tableroBarco?.ultimoPasoBarco).toBe(3);
    expect(trasFalloPaso3.tableroBarco?.ultimoFalloBarco).toEqual({
      secuencia: 1,
      paso: 3,
      carta: cFalloPaso3,
      rachaPrevia: [c1, c2],
    });

    // Al acertar en el siguiente intento se limpia ultimoFalloBarco
    manager.responderBarco(host.codigoSala, "j2", 1, true); // 4 par
    const trasAcierto = manager.construirEstadoParaCliente(host.codigoSala, "j2");
    expect(trasAcierto.fase).toBe("BARCO_PASO_2_ARRIBA_ABAJO");
    expect(trasAcierto.tableroBarco?.ultimoFalloBarco).toBeNull();
    expect(trasAcierto.tableroBarco?.ultimaCarta).toEqual(cAciertoNuevo);
    expect(trasAcierto.tableroBarco?.ultimoPasoBarco).toBe(1);

    // Segundo fallo incrementa secuencia a 2 y registra paso 2 + rachaPrevia [cAciertoNuevo]
    manager.responderBarco(host.codigoSala, "j2", 2, true);
    const trasFalloPaso2 = manager.construirEstadoParaCliente(host.codigoSala, "j2");
    expect(trasFalloPaso2.fase).toBe("BARCO_PASO_1_PAR_IMPAR");
    expect(trasFalloPaso2.tableroBarco?.ultimoFalloBarco).toEqual({
      secuencia: 2,
      paso: 2,
      carta: cFalloPaso2,
      rachaPrevia: [cAciertoNuevo],
    });
  });
});

describe("Rol espectador Smart TV — máximo 1 por sala y exclusión total del juego", () => {
  it("impone máximo 1 Smart TV por sala, promueve al primer jugador a host y bloquea cambios en partida", () => {
    const manager = new RoomManager(() => 0.2);
    const tv = manager.crearSala("TV Salón", "ESPECTADOR_TV");
    expect(tv.rol).toBe("ESPECTADOR_TV");

    // Una segunda Smart TV es rechazada
    expect(() => manager.unirseSala(tv.codigoSala, "TV Cocina", "ESPECTADOR_TV")).toThrowError(
      /Smart TV/i,
    );

    // El primer jugador activo hereda el rol de anfitrión automáticamente
    const ana = manager.unirseSala(tv.codigoSala, "Ana", "JUGADOR");
    const estadoCon1 = manager.construirEstadoParaCliente(tv.codigoSala, ana.jugadorId);
    expect(estadoCon1.smartTvOcupada).toBe(true);
    expect(estadoCon1.smartTvId).toBe(tv.jugadorId);
    expect(estadoCon1.jugadores.find((j) => j.id === ana.jugadorId)?.esHost).toBe(true);
    expect(estadoCon1.jugadores.find((j) => j.id === tv.jugadorId)?.esHost).toBe(false);
    expect(estadoCon1.jugadores.find((j) => j.id === tv.jugadorId)?.esEspectadorTv).toBe(true);

    // 1 jugador + 1 TV NO alcanzan para iniciar (requiere al menos 2 jugadores activos)
    expect(() => manager.iniciarPartida(tv.codigoSala, ana.jugadorId, 4)).toThrow(RoomError);
    // La Smart TV nunca puede iniciar la partida
    expect(() => manager.iniciarPartida(tv.codigoSala, tv.jugadorId, 4)).toThrow(RoomError);

    // Un jugador no puede cambiarse a Smart TV si ya existe una ocupada
    expect(() => manager.cambiarRol(tv.codigoSala, ana.jugadorId, "ESPECTADOR_TV")).toThrowError(
      /Smart TV/i,
    );

    const carlos = manager.unirseSala(tv.codigoSala, "Carlos", "JUGADOR");
    manager.iniciarPartida(tv.codigoSala, ana.jugadorId, 4);

    // Una vez iniciada la partida, nadie puede cambiar de rol
    expect(() => manager.cambiarRol(tv.codigoSala, carlos.jugadorId, "ESPECTADOR_TV")).toThrowError(
      /iniciada/i,
    );
    expect(() => manager.cambiarRol(tv.codigoSala, tv.jugadorId, "JUGADOR")).toThrowError(
      /iniciada/i,
    );
  });

  it("excluye a la Smart TV de cartas, reparto de tragos, desempate y Las 4 Pruebas de El Barco", () => {
    const manager = new RoomManager(() => 0.15);
    const ana = manager.crearSala("Ana", "JUGADOR");
    const carlos = manager.unirseSala(ana.codigoSala, "Carlos", "JUGADOR");
    const tv = manager.unirseSala(ana.codigoSala, "Smart TV", "ESPECTADOR_TV");

    manager.iniciarPartida(ana.codigoSala, ana.jugadorId, 4);

    // La Smart TV no recibe cartas ni permisos de acción
    const vistaTv = manager.construirEstadoParaCliente(ana.codigoSala, tv.jugadorId);
    expect(vistaTv.miRol).toBe("ESPECTADOR_TV");
    expect(vistaTv.miManoPrivada).toEqual([]);
    expect(vistaTv.permisosCliente).toEqual({ puedoAccionar: false, debeSacarDesempate: false });

    // Destapamos hasta que Ana o Carlos pueda descartar y comprobamos que repartir tragos a la TV se rechaza
    let origenDescarteId: string | null = null;
    for (let paso = 0; paso < 15 && !origenDescarteId; paso++) {
      manager.destaparCartaPiramide(ana.codigoSala, ana.jugadorId);
      const vAna = manager.construirEstadoParaCliente(ana.codigoSala, ana.jugadorId);
      const vCarlos = manager.construirEstadoParaCliente(ana.codigoSala, carlos.jugadorId);
      const cartaActiva =
        vAna.tableroPiramide?.cartas[vAna.tableroPiramide.indiceCartaActual]?.carta;
      if (!cartaActiva) continue;

      const coincAna = vAna.miManoPrivada.find((c) => c.numero === cartaActiva.numero);
      if (coincAna) {
        manager.descartarCartas(ana.codigoSala, ana.jugadorId, [coincAna.id]);
        origenDescarteId = ana.jugadorId;
        break;
      }
      const coincCarlos = vCarlos.miManoPrivada.find((c) => c.numero === cartaActiva.numero);
      if (coincCarlos) {
        manager.descartarCartas(ana.codigoSala, carlos.jugadorId, [coincCarlos.id]);
        origenDescarteId = carlos.jugadorId;
        break;
      }
    }

    expect(origenDescarteId).not.toBeNull();
    const estadoPend = manager.construirEstadoParaCliente(ana.codigoSala, origenDescarteId!);
    const tragosPend = estadoPend.tragosPendientesPorJugador[origenDescarteId!] ?? 0;
    expect(tragosPend).toBeGreaterThan(0);

    // Rechaza asignar tragos a la Smart TV
    expect(() =>
      manager.repartirTragos(ana.codigoSala, origenDescarteId!, { [tv.jugadorId]: tragosPend }),
    ).toThrowError(/Smart TV/i);

    // Reparte legalmente al otro jugador activo
    const destinoLegal = origenDescarteId === ana.jugadorId ? carlos.jugadorId : ana.jugadorId;
    manager.repartirTragos(ana.codigoSala, origenDescarteId!, { [destinoLegal]: tragosPend });

    // Cerramos el resto de la pirámide
    while (manager.construirEstadoParaCliente(ana.codigoSala, ana.jugadorId).fase === "PIRAMIDE") {
      manager.destaparCartaPiramide(ana.codigoSala, ana.jugadorId);
    }

    const postPiramide = manager.construirEstadoParaCliente(ana.codigoSala, tv.jugadorId);
    // La TV nunca entra en desempate ni en El Barco
    if (postPiramide.fase === "DESEMPATE") {
      expect(postPiramide.desempate?.contendientesIds).not.toContain(tv.jugadorId);
      expect(() => manager.sacarCartaDesempate(ana.codigoSala, tv.jugadorId)).toThrow(RoomError);
    } else {
      expect(postPiramide.fase).toBe("BARCO_PASO_1_PAR_IMPAR");
      expect(postPiramide.tableroBarco?.jugadorEnBarcoId).not.toBe(tv.jugadorId);
      expect(postPiramide.permisosCliente).toEqual({
        puedoAccionar: false,
        debeSacarDesempate: false,
      });
      expect(() => manager.responderBarco(ana.codigoSala, tv.jugadorId, 1, true)).toThrow(RoomError);
    }

    // La Smart TV mantiene siempre 0 tragos y 0 cartas
    const dtoTv = postPiramide.jugadores.find((j) => j.id === tv.jugadorId);
    expect(dtoTv?.tragosTotales).toBe(0);
    expect(dtoTv?.cantidadCartasMano).toBe(0);
  });

  it("excluye a la Smart TV del desempate y El Barco incluso si todos los jugadores quedan empatados con 0 cartas", () => {
    const manager = new RoomManager(() => 0.35);
    const ana = manager.crearSala("Ana", "JUGADOR");
    const carlos = manager.unirseSala(ana.codigoSala, "Carlos", "JUGADOR");
    const tv = manager.unirseSala(ana.codigoSala, "Smart TV", "ESPECTADOR_TV");

    manager.iniciarPartida(ana.codigoSala, ana.jugadorId, 4);

    // Destapamos las 15 cartas descartando cualquier coincidencia y repartiendo solo entre jugadores activos
    for (let i = 0; i < 15; i++) {
      manager.destaparCartaPiramide(ana.codigoSala, ana.jugadorId);
      const estadoAna = manager.construirEstadoParaCliente(ana.codigoSala, ana.jugadorId);
      const cartaActiva =
        estadoAna.tableroPiramide?.cartas[estadoAna.tableroPiramide.indiceCartaActual]?.carta;
      if (!cartaActiva) continue;

      for (const idJugador of [ana.jugadorId, carlos.jugadorId]) {
        const vista = manager.construirEstadoParaCliente(ana.codigoSala, idJugador);
        const idsCoinc = vista.miManoPrivada
          .filter((c) => c.numero === cartaActiva.numero)
          .map((c) => c.id);
        if (idsCoinc.length > 0) {
          manager.descartarCartas(ana.codigoSala, idJugador, idsCoinc);
          const pend =
            manager.construirEstadoParaCliente(ana.codigoSala, idJugador)
              .tragosPendientesPorJugador[idJugador] ?? 0;
          const otroId = idJugador === ana.jugadorId ? carlos.jugadorId : ana.jugadorId;
          if (pend > 0) {
            manager.repartirTragos(ana.codigoSala, idJugador, { [otroId]: pend });
          }
        }
      }
    }

    // Cerramos la pirámide (16º paso)
    manager.destaparCartaPiramide(ana.codigoSala, ana.jugadorId);
    const trasCierre = manager.construirEstadoParaCliente(ana.codigoSala, tv.jugadorId);

    expect(trasCierre.miRol).toBe("ESPECTADOR_TV");
    expect(trasCierre.permisosCliente).toEqual({
      puedoAccionar: false,
      debeSacarDesempate: false,
    });
    if (trasCierre.fase === "DESEMPATE") {
      expect(trasCierre.desempate?.contendientesIds).not.toContain(tv.jugadorId);
    } else {
      expect(trasCierre.tableroBarco?.jugadorEnBarcoId).not.toBe(tv.jugadorId);
    }
  });
});
