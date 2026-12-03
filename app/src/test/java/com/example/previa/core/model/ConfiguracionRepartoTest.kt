package com.example.previa.core.model

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class ConfiguracionRepartoTest {

    @Test
    fun `maximo de jugadores con un mazo`() {
        assertEquals(6, ConfiguracionReparto.maxJugadoresUnMazo(4))
        assertEquals(5, ConfiguracionReparto.maxJugadoresUnMazo(5))
    }

    @Test
    fun `un mazo admite hasta el limite`() {
        assertEquals(1, ConfiguracionReparto(6, 4, ModoReparto.UN_MAZO).mazos)
        assertEquals(1, ConfiguracionReparto(5, 5, ModoReparto.UN_MAZO).mazos)
        assertEquals(1, ConfiguracionReparto(2, 4, ModoReparto.UN_MAZO).mazos)
    }

    @Test
    fun `un mazo rechaza mas jugadores del limite`() {
        assertFailsWith<IllegalArgumentException> { ConfiguracionReparto(7, 4, ModoReparto.UN_MAZO) }
        assertFailsWith<IllegalArgumentException> { ConfiguracionReparto(6, 5, ModoReparto.UN_MAZO) }
        assertFailsWith<IllegalArgumentException> { ConfiguracionReparto(10, 4, ModoReparto.UN_MAZO) }
    }

    @Test
    fun `multimazo usa un mazo cuando cabe`() {
        // 15 + 2*4 + 10 = 33 <= 40
        assertEquals(1, ConfiguracionReparto(2, 4, ModoReparto.MULTIMAZO).mazos)
    }

    @Test
    fun `multimazo calcula los mazos necesarios`() {
        // 15 + 6*4 + 10 = 49 -> 2
        assertEquals(2, ConfiguracionReparto(6, 4, ModoReparto.MULTIMAZO).mazos)
        // 15 + 10*5 + 10 = 75 -> 2
        assertEquals(2, ConfiguracionReparto(10, 5, ModoReparto.MULTIMAZO).mazos)
        // 15 + 10*4 + 10 = 65 -> 2
        assertEquals(2, ConfiguracionReparto(10, 4, ModoReparto.MULTIMAZO).mazos)
    }

    @Test
    fun `multimazo siempre alcanza para repartir piramide y reserva`() {
        for (jugadores in 2..10) {
            for (cartas in listOf(4, 5)) {
                val config = ConfiguracionReparto(jugadores, cartas, ModoReparto.MULTIMAZO)
                val necesarias = ConfiguracionReparto.CARTAS_PIRAMIDE +
                    config.cartasRepartidas + ConfiguracionReparto.RESERVA_BARCO
                assertTrue(config.mazos * ConfiguracionReparto.CARTAS_BARAJA >= necesarias)
            }
        }
    }

    @Test
    fun `valida rangos de jugadores y cartas`() {
        assertFailsWith<IllegalArgumentException> { ConfiguracionReparto(1, 4, ModoReparto.MULTIMAZO) }
        assertFailsWith<IllegalArgumentException> { ConfiguracionReparto(11, 4, ModoReparto.MULTIMAZO) }
        assertFailsWith<IllegalArgumentException> { ConfiguracionReparto(4, 3, ModoReparto.MULTIMAZO) }
        assertFailsWith<IllegalArgumentException> { ConfiguracionReparto(4, 6, ModoReparto.MULTIMAZO) }
    }
}
