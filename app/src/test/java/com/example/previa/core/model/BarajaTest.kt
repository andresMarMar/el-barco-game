package com.example.previa.core.model

import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class BarajaTest {

    @Test
    fun `baraja estandar tiene 40 cartas sin repetir`() {
        val baraja = Baraja.crear()
        assertEquals(40, baraja.tamano)
        assertEquals(40, baraja.cartas.map { it.id }.toSet().size)
        assertEquals(40, baraja.cartas.map { it.numero to it.palo }.toSet().size)
        Palo.entries.forEach { palo ->
            assertEquals(10, baraja.cartas.count { it.palo == palo }, "cartas de $palo")
        }
    }

    @Test
    fun `dos mazos generan 80 cartas con ids unicos`() {
        val baraja = Baraja.crear(mazos = 2)
        assertEquals(80, baraja.tamano)
        assertEquals(80, baraja.cartas.map { it.id }.toSet().size)
    }

    @Test
    fun `cero mazos lanza IllegalArgumentException`() {
        assertFailsWith<IllegalArgumentException> { Baraja.crear(mazos = 0) }
    }

    @Test
    fun `robar reduce la baraja y no muta la original`() {
        val original = Baraja.crear()
        val copiaCartas = original.cartas

        val resultado = original.robar(5)

        assertEquals(5, resultado.cartas.size)
        assertEquals(copiaCartas.take(5), resultado.cartas)
        assertEquals(35, resultado.baraja.tamano)
        assertEquals(copiaCartas.drop(5), resultado.baraja.cartas)
        assertEquals(40, original.tamano)
        assertEquals(copiaCartas, original.cartas)
    }

    @Test
    fun `robar cero devuelve lista vacia y misma baraja`() {
        val original = Baraja.crear()
        val resultado = original.robar(0)
        assertTrue(resultado.cartas.isEmpty())
        assertEquals(original, resultado.baraja)
    }

    @Test
    fun `robar cantidad invalida lanza IllegalArgumentException`() {
        val baraja = Baraja.crear()
        assertFailsWith<IllegalArgumentException> { baraja.robar(-1) }
        assertFailsWith<IllegalArgumentException> { baraja.robar(41) }
    }

    @Test
    fun `robar todas deja la baraja vacia`() {
        val resultado = Baraja.crear().robar(40)
        assertEquals(40, resultado.cartas.size)
        assertTrue(resultado.baraja.estaVacia)
    }

    @Test
    fun `barajar con la misma semilla es determinista`() {
        val a = Baraja.crear().barajar(Random(42))
        val b = Baraja.crear().barajar(Random(42))
        assertEquals(a, b)
    }

    @Test
    fun `barajar conserva las cartas y cambia el orden`() {
        val ordenada = Baraja.crear()
        val barajada = ordenada.barajar(Random(7))
        assertEquals(ordenada.cartas.toSet(), barajada.cartas.toSet())
        assertEquals(40, barajada.tamano)
        assertNotEquals(ordenada.cartas, barajada.cartas)
    }

    @Test
    fun `barajar no muta la baraja original`() {
        val ordenada = Baraja.crear()
        val antes = ordenada.cartas
        ordenada.barajar(Random(1))
        assertEquals(antes, ordenada.cartas)
    }
}
