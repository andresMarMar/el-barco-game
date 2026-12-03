package com.example.previa.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class CartaTest {

    private val numerosLegales = listOf(1, 2, 3, 4, 5, 6, 7, 10, 11, 12)

    @Test
    fun `acepta todos los numeros legales`() {
        numerosLegales.forEach { numero ->
            val carta = Carta(id = "c$numero", numero = numero, palo = Palo.OROS)
            assertEquals(numero, carta.numero)
        }
    }

    @Test
    fun `numeros invalidos lanzan IllegalArgumentException`() {
        listOf(0, 8, 9, 13, -1).forEach { numero ->
            assertFailsWith<IllegalArgumentException>("Debería rechazar $numero") {
                Carta(id = "x", numero = numero, palo = Palo.COPAS)
            }
        }
    }

    @Test
    fun `id en blanco lanza IllegalArgumentException`() {
        assertFailsWith<IllegalArgumentException> {
            Carta(id = " ", numero = 1, palo = Palo.BASTOS)
        }
    }

    @Test
    fun `esPar se basa en el valor numerico`() {
        val pares = setOf(2, 4, 6, 10, 12)
        numerosLegales.forEach { numero ->
            val carta = Carta("c$numero", numero, Palo.ESPADAS)
            assertEquals(numero in pares, carta.esPar, "esPar de $numero")
        }
    }

    @Test
    fun `esFigura solo para sota caballo y rey`() {
        numerosLegales.forEach { numero ->
            val carta = Carta("c$numero", numero, Palo.BASTOS)
            assertEquals(numero >= 10, carta.esFigura, "esFigura de $numero")
        }
        assertTrue(Carta("a", 12, Palo.OROS).esFigura)
        assertFalse(Carta("b", 7, Palo.OROS).esFigura)
    }

    @Test
    fun `nombre legible`() {
        assertEquals("5 de Copas", Carta("COPAS_5", 5, Palo.COPAS).nombreLegible)
        assertEquals("As de Bastos", Carta("BASTOS_1", 1, Palo.BASTOS).nombreLegible)
        assertEquals("Sota de Espadas", Carta("ESPADAS_10", 10, Palo.ESPADAS).nombreLegible)
        assertEquals("Caballo de Oros", Carta("OROS_11", 11, Palo.OROS).nombreLegible)
        assertEquals("Rey de Copas", Carta("COPAS_12", 12, Palo.COPAS).nombreLegible)
    }

    @Test
    fun `las 40 cartas de la baraja espanola resuelven a drawables unicos y validos`() {
        val baraja = Baraja.crear()
        val recursos = baraja.cartas.map { it.obtenerDrawableRes() }

        assertEquals(40, recursos.size)
        assertTrue(recursos.all { it != DRAWABLE_CARTA_NO_DISPONIBLE })
        assertEquals(40, recursos.toSet().size)
        assertEquals("carta_oros_1", Carta("OROS_1", 1, Palo.OROS).obtenerNombreDrawable())
        assertEquals("carta_copas_10", Carta("COPAS_10", 10, Palo.COPAS).obtenerNombreDrawable())
        assertEquals("carta_espadas_11", Carta("ESPADAS_11", 11, Palo.ESPADAS).obtenerNombreDrawable())
        assertEquals("carta_bastos_12", Carta("BASTOS_12", 12, Palo.BASTOS).obtenerNombreDrawable())
    }

    @Test
    fun `numeros omitidos 8 y 9 devuelven centinela de fallback`() {
        Palo.entries.forEach { palo ->
            assertEquals(DRAWABLE_CARTA_NO_DISPONIBLE, obtenerDrawableResCarta(palo, 8))
            assertEquals(DRAWABLE_CARTA_NO_DISPONIBLE, obtenerDrawableResCarta(palo, 9))
            assertEquals(DRAWABLE_CARTA_NO_DISPONIBLE, obtenerDrawableResCarta(palo, 0))
        }
    }
}
