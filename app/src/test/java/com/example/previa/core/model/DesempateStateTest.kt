package com.example.previa.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class DesempateStateTest {

    private fun carta(numero: Int, palo: Palo = Palo.OROS): Carta =
        Carta(id = "${palo.name}_$numero", numero = numero, palo = palo)

    @Test
    fun `el jugador con la carta de mayor valor numerico es declarado perdedor`() {
        val inicio = DesempateState.iniciar(listOf("j1", "j2"))
        val nombres = mapOf("j1" to "Ana", "j2" to "Carlos")

        val trasJ1 = registrarCartaDesempate(inicio, "j1", carta(4, Palo.OROS), nombres)
        val resuelto = registrarCartaDesempate(trasJ1, "j2", carta(12, Palo.BASTOS), nombres)

        assertTrue(resuelto.resuelto)
        assertEquals("j2", resuelto.perdedorId)
        assertEquals(1, resuelto.ronda)
        assertEquals(carta(4, Palo.OROS), resuelto.cartasExtraidas["j1"])
        assertEquals(carta(12, Palo.BASTOS), resuelto.cartasExtraidas["j2"])
        assertNull(resuelto.siguienteJugadorEnSacarId)
        val mensaje = assertNotNull(resuelto.mensajeResultado)
        assertTrue(mensaje.contains("Carlos"))
        assertTrue(mensaje.contains("Rey de Bastos"))
    }

    @Test
    fun `en empate exacto de valor numerico no hay perdedor se incrementa la ronda y se limpian las cartas`() {
        val inicio = DesempateState.iniciar(listOf("j1", "j2"))

        val trasJ1 = registrarCartaDesempate(inicio, "j1", carta(7, Palo.OROS))
        val empatado = registrarCartaDesempate(trasJ1, "j2", carta(7, Palo.BASTOS))

        assertFalse(empatado.resuelto)
        assertNull(empatado.perdedorId)
        assertEquals(2, empatado.ronda)
        assertEquals(listOf("j1", "j2"), empatado.contendientesIds)
        assertEquals(mapOf("j1" to null, "j2" to null), empatado.cartasExtraidas)
        assertEquals("j1", empatado.siguienteJugadorEnSacarId)
        assertNotNull(empatado.mensajeResultado)
    }

    @Test
    fun `transicion de estados inicio extraccion 1 extraccion 2 resuelto`() {
        // 1. Inicio
        val inicio = DesempateState.iniciar(listOf("j1", "j2"))
        assertEquals(1, inicio.ronda)
        assertFalse(inicio.resuelto)
        assertNull(inicio.perdedorId)
        assertEquals(mapOf("j1" to null, "j2" to null), inicio.cartasExtraidas)
        assertEquals("j1", inicio.siguienteJugadorEnSacarId)

        // 2. Extracción 1 (pendiente el segundo jugador)
        val c1 = carta(10, Palo.COPAS)
        val trasExtraccion1 = registrarCartaDesempate(inicio, "j1", c1)
        assertFalse(trasExtraccion1.resuelto)
        assertNull(trasExtraccion1.perdedorId)
        assertEquals(1, trasExtraccion1.ronda)
        assertEquals(c1, trasExtraccion1.cartasExtraidas["j1"])
        assertNull(trasExtraccion1.cartasExtraidas["j2"])
        assertEquals("j2", trasExtraccion1.siguienteJugadorEnSacarId)

        // 3. Extracción 2 -> resuelto (10 > 3, pierde j1)
        val c2 = carta(3, Palo.ESPADAS)
        val resuelto = registrarCartaDesempate(trasExtraccion1, "j2", c2)
        assertTrue(resuelto.resuelto)
        assertEquals("j1", resuelto.perdedorId)
        assertEquals(c1, resuelto.cartasExtraidas["j1"])
        assertEquals(c2, resuelto.cartasExtraidas["j2"])
        assertNull(resuelto.siguienteJugadorEnSacarId)
    }

    @Test
    fun `tras empate en ronda 1 el duelo se resuelve en ronda 2 manteniendo contendientes`() {
        val inicio = DesempateState.iniciar(listOf("j1", "j2"))

        // Ronda 1: empate a 5
        val r1Paso1 = registrarCartaDesempate(inicio, "j1", carta(5, Palo.COPAS))
        val r2Inicio = registrarCartaDesempate(r1Paso1, "j2", carta(5, Palo.ESPADAS))
        assertEquals(2, r2Inicio.ronda)
        assertFalse(r2Inicio.resuelto)
        assertEquals(mapOf("j1" to null, "j2" to null), r2Inicio.cartasExtraidas)

        // Ronda 2: 11 > 2 -> pierde j1
        val r2Paso1 = registrarCartaDesempate(r2Inicio, "j1", carta(11, Palo.BASTOS))
        assertNull(r2Paso1.mensajeResultado)
        val r2Final = registrarCartaDesempate(r2Paso1, "j2", carta(2, Palo.OROS))

        assertTrue(r2Final.resuelto)
        assertEquals(2, r2Final.ronda)
        assertEquals("j1", r2Final.perdedorId)
    }

    @Test
    fun `resolverDesempate con extracciones incompletas mantiene el estado sin resolver`() {
        val pendiente = DesempateState(
            contendientesIds = listOf("j1", "j2"),
            cartasExtraidas = mapOf("j1" to carta(7), "j2" to null),
        )
        val resultado = resolverDesempate(pendiente)
        assertEquals(pendiente, resultado)
        assertFalse(resultado.resuelto)
        assertNull(resultado.perdedorId)
    }

    @Test
    fun `empate entre tres contendientes con dos empatados en maximo repite solo entre ellos`() {
        val inicio = DesempateState.iniciar(listOf("j1", "j2", "j3"))
        val p1 = registrarCartaDesempate(inicio, "j1", carta(12, Palo.OROS))
        val p2 = registrarCartaDesempate(p1, "j2", carta(12, Palo.COPAS))
        val r2 = registrarCartaDesempate(p2, "j3", carta(4, Palo.BASTOS))

        assertFalse(r2.resuelto)
        assertNull(r2.perdedorId)
        assertEquals(2, r2.ronda)
        assertEquals(listOf("j1", "j2"), r2.contendientesIds)
        assertEquals(mapOf("j1" to null, "j2" to null), r2.cartasExtraidas)
    }

    @Test
    fun `validaciones rechazan jugador ajeno extraccion duplicada o duelo ya resuelto`() {
        val inicio = DesempateState.iniciar(listOf("j1", "j2"))
        assertFailsWith<IllegalArgumentException> {
            registrarCartaDesempate(inicio, "j9", carta(5))
        }

        val trasJ1 = registrarCartaDesempate(inicio, "j1", carta(5))
        assertFailsWith<IllegalStateException> {
            registrarCartaDesempate(trasJ1, "j1", carta(6))
        }

        val resuelto = registrarCartaDesempate(trasJ1, "j2", carta(10))
        assertFailsWith<IllegalStateException> {
            registrarCartaDesempate(resuelto, "j1", carta(1))
        }
    }
}
