package com.example.previa.games.barco.domain

import com.example.previa.core.model.Baraja
import com.example.previa.core.model.Carta
import com.example.previa.core.model.ConfiguracionReparto
import com.example.previa.core.model.Jugador
import com.example.previa.core.model.ModoReparto
import com.example.previa.core.model.Palo
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertFalse
import kotlin.test.assertNull
import kotlin.test.assertTrue

class BarcoEngineTest {

    private val engine = BarcoEngine(Random(1234))

    // ─────────────────────────────── Fixtures ────────────────────────────────

    private fun carta(numero: Int, palo: Palo = Palo.BASTOS, sufijo: String = ""): Carta =
        Carta(id = "${palo.name}_$numero$sufijo", numero = numero, palo = palo)

    /** Pirámide de 15 cartas distintas; la carta de la posición [indice] (orden de levantado) es [primera]. */
    private fun piramideDe(cartas: List<Carta>): List<CartaPiramide> {
        require(cartas.size == 15)
        val resultado = mutableListOf<CartaPiramide>()
        var i = 0
        for (fila in 5 downTo 1) {
            for (pos in 0 until fila) {
                resultado += CartaPiramide(cartas[i++], fila, pos)
            }
        }
        return resultado
    }

    /** Quince cartas de relleno con valores distintos de 7 (no interfieren con las manos de los tests). */
    private fun cartasRelleno(): List<Carta> =
        Baraja.crear().cartas.filter { it.numero != 7 }.take(15)

    private fun jugador(id: String, vararg cartas: Carta) = Jugador(id, "Jugador $id", cartas.toList())

    /** Estado en PIRAMIDE con las cartas hasta [indice] (incluido) ya levantadas. */
    private fun estadoPiramide(
        jugadores: List<Jugador>,
        cartasPiramide: List<Carta> = cartasRelleno(),
        indice: Int = 0,
    ): EstadoBarco {
        val piramide = piramideDe(cartasPiramide).mapIndexed { i, c -> c.copy(revelada = i <= indice) }
        return EstadoBarco(
            jugadores = jugadores,
            barajaRestante = Baraja(emptyList()),
            piramide = piramide,
            indiceCartaPiramideActual = indice,
            faseActual = BarcoFase.PIRAMIDE,
        )
    }

    /** Estado listo en un paso del Barco, con el mazo en el orden dado (el tope es el primero). */
    private fun estadoBarco(
        fase: BarcoFase,
        mazo: List<Carta>,
        racha: List<Carta> = emptyList(),
        descarte: List<Carta> = emptyList(),
    ): EstadoBarco = EstadoBarco(
        jugadores = listOf(jugador("j1"), jugador("j2")),
        barajaRestante = Baraja(mazo),
        faseActual = fase,
        jugadorEnBarcoId = "j1",
        rachaBarco = racha,
        descarte = descarte,
    )

    // ───────────────────────────── Inicialización ────────────────────────────

    @Test
    fun `iniciar crea piramide de 15 cartas con filas y tragos correctos`() {
        val estado = engine.iniciar(ConfiguracionReparto(3, 4, ModoReparto.UN_MAZO), listOf("A", "B", "C"))

        assertEquals(BarcoFase.PIRAMIDE, estado.faseActual)
        assertEquals(15, estado.piramide.size)
        assertEquals(-1, estado.indiceCartaPiramideActual)
        assertTrue(estado.piramide.none { it.revelada })
        assertNull(estado.cartaPiramideActual)
        assertEquals(listOf(5, 4, 3, 2, 1), listOf(5, 4, 3, 2, 1).map { f -> estado.piramide.count { it.fila == f } })
        assertEquals(listOf(5, 5, 5, 5, 5, 4, 4, 4, 4, 3, 3, 3, 2, 2, 1), estado.piramide.map { it.fila })
        estado.piramide.forEach { assertEquals(6 - it.fila, it.tragosAsignados) }
        (1..5).forEach { fila ->
            assertEquals((0 until fila).toList(), estado.piramide.filter { it.fila == fila }.map { it.posicion })
        }
    }

    @Test
    fun `iniciar reparte exactamente las cartas por jugador y deja un mazo valido`() {
        listOf(4, 5).forEach { k ->
            val config = ConfiguracionReparto(4, k, ModoReparto.UN_MAZO)
            val estado = engine.iniciar(config, listOf("A", "B", "C", "D"))

            assertEquals(listOf("j1", "j2", "j3", "j4"), estado.jugadores.map { it.id })
            assertEquals(listOf("A", "B", "C", "D"), estado.jugadores.map { it.nombre })
            assertTrue(estado.jugadores.all { it.numeroCartas == k })
            assertEquals(40 - 15 - 4 * k, estado.barajaRestante.tamano)

            val todas = estado.piramide.map { it.carta } +
                estado.jugadores.flatMap { it.cartasEnMano } +
                estado.barajaRestante.cartas
            assertEquals(40, todas.size)
            assertEquals(40, todas.map { it.id }.toSet().size)
        }
    }

    @Test
    fun `iniciar con un mazo en el limite deja una carta de mazo`() {
        val estado = engine.iniciar(
            ConfiguracionReparto(6, 4, ModoReparto.UN_MAZO),
            List(6) { "J$it" },
        )
        assertEquals(1, estado.barajaRestante.tamano)
    }

    @Test
    fun `iniciar en multimazo con 10 jugadores usa 80 cartas sin repetir ids`() {
        val config = ConfiguracionReparto(10, 5, ModoReparto.MULTIMAZO)
        val estado = engine.iniciar(config, List(10) { "J$it" })

        assertTrue(estado.jugadores.all { it.numeroCartas == 5 })
        assertEquals(80 - 15 - 50, estado.barajaRestante.tamano)
        val todas = estado.piramide.map { it.carta } +
            estado.jugadores.flatMap { it.cartasEnMano } +
            estado.barajaRestante.cartas
        assertEquals(80, todas.map { it.id }.toSet().size)
    }

    @Test
    fun `iniciar es determinista con la misma semilla y distinto con otra`() {
        val config = ConfiguracionReparto(3, 4, ModoReparto.UN_MAZO)
        val nombres = listOf("A", "B", "C")
        val a = BarcoEngine(Random(7)).iniciar(config, nombres)
        val b = BarcoEngine(Random(7)).iniciar(config, nombres)
        val c = BarcoEngine(Random(8)).iniciar(config, nombres)
        assertEquals(a, b)
        assertFalse(a == c)
    }

    @Test
    fun `iniciar valida los nombres`() {
        val config = ConfiguracionReparto(3, 4, ModoReparto.UN_MAZO)
        assertFailsWith<IllegalArgumentException> { engine.iniciar(config, listOf("A", "B")) }
        assertFailsWith<IllegalArgumentException> { engine.iniciar(config, listOf("A", "B", " ")) }
    }

    @Test
    fun `IniciarPartida desde el reductor equivale a iniciar`() {
        val config = ConfiguracionReparto(2, 5, ModoReparto.UN_MAZO)
        val directo = BarcoEngine(Random(3)).iniciar(config, listOf("A", "B"))
        val reducido = BarcoEngine(Random(3)).reducir(
            EstadoBarco.inicial(),
            BarcoAccion.IniciarPartida(config, listOf("A", "B")),
        )
        assertEquals(directo, reducido)
    }

    @Test
    fun `acciones en estado sin iniciar fallan`() {
        assertFailsWith<IllegalStateException> {
            engine.reducir(EstadoBarco.inicial(), BarcoAccion.DestaparSiguienteCartaPiramide)
        }
    }

    // ──────────────────────────────── Pirámide ───────────────────────────────

    @Test
    fun `destapar levanta las cartas de abajo a arriba y de una en una`() {
        var estado = engine.iniciar(ConfiguracionReparto(2, 4, ModoReparto.UN_MAZO), listOf("A", "B"))

        repeat(15) { n ->
            estado = engine.reducir(estado, BarcoAccion.DestaparSiguienteCartaPiramide)
            assertEquals(n, estado.indiceCartaPiramideActual)
            assertEquals(n + 1, estado.piramide.count { it.revelada })
            assertTrue(estado.piramide[n].revelada)
            assertEquals(estado.piramide[n], estado.cartaPiramideActual)
        }
        assertEquals(1, estado.cartaPiramideActual?.fila)
        assertEquals(5, estado.cartaPiramideActual?.tragosAsignados)
        assertEquals(BarcoFase.PIRAMIDE, estado.faseActual)
    }

    @Test
    fun `destapar no muta el estado original`() {
        val original = engine.iniciar(ConfiguracionReparto(2, 4, ModoReparto.UN_MAZO), listOf("A", "B"))
        val copia = original.copy()
        engine.reducir(original, BarcoAccion.DestaparSiguienteCartaPiramide)
        assertEquals(copia, original)
    }

    @Test
    fun `descartar cartas coincidentes suma tragos segun la fila`() {
        // Fila 5 (índice 0): 1 trago por carta.
        val cartas = cartasRelleno().toMutableList().also { it[0] = carta(5, Palo.COPAS) }
        val j1 = jugador("j1", carta(5, Palo.OROS), carta(5, Palo.ESPADAS), carta(7))
        val estado = estadoPiramide(listOf(j1, jugador("j2", carta(1, Palo.OROS))), cartas, indice = 0)

        val tras = engine.reducir(
            estado,
            BarcoAccion.DescartarCartasJugador("j1", listOf("OROS_5", "ESPADAS_5")),
        )

        assertEquals(2, tras.tragosPendientesPorJugador["j1"])
        assertEquals(2, tras.tragosPendientesRepartir)
        assertEquals(listOf(carta(7)), tras.jugadores.first { it.id == "j1" }.cartasEnMano)
        assertEquals(listOf(carta(5, Palo.OROS), carta(5, Palo.ESPADAS)), tras.descarte)
        // El estado original no cambia.
        assertEquals(3, estado.jugadores.first().numeroCartas)
    }

    @Test
    fun `los tragos por carta crecen al subir de fila`() {
        // índice -> (fila, tragos): 0→5/1, 5→4/2, 9→3/3, 12→2/4, 14→1/5
        listOf(0 to 1, 5 to 2, 9 to 3, 12 to 4, 14 to 5).forEach { (indice, tragosPorCarta) ->
            val cartas = cartasRelleno().toMutableList().also { it[indice] = carta(5, Palo.COPAS) }
            val j1 = jugador("j1", carta(5, Palo.OROS), carta(5, Palo.ESPADAS))
            val estado = estadoPiramide(listOf(j1, jugador("j2")), cartas, indice)

            val una = engine.reducir(estado, BarcoAccion.DescartarCartasJugador("j1", listOf("OROS_5")))
            assertEquals(1 * tragosPorCarta, una.tragosPendientesRepartir, "una carta, índice $indice")

            val dos = engine.reducir(
                estado,
                BarcoAccion.DescartarCartasJugador("j1", listOf("OROS_5", "ESPADAS_5")),
            )
            assertEquals(2 * tragosPorCarta, dos.tragosPendientesRepartir, "dos cartas, índice $indice")
        }
    }

    @Test
    fun `descartes sucesivos del mismo jugador acumulan tragos`() {
        val cartas = cartasRelleno().toMutableList().also { it[9] = carta(5, Palo.COPAS) } // fila 3
        val j1 = jugador("j1", carta(5, Palo.OROS), carta(5, Palo.ESPADAS))
        var estado = estadoPiramide(listOf(j1, jugador("j2")), cartas, indice = 9)
        estado = engine.reducir(estado, BarcoAccion.DescartarCartasJugador("j1", listOf("OROS_5")))
        estado = engine.reducir(estado, BarcoAccion.DescartarCartasJugador("j1", listOf("ESPADAS_5")))
        assertEquals(6, estado.tragosPendientesPorJugador["j1"])
    }

    @Test
    fun `no se pueden descartar cartas de otro valor ni ajenas ni repetidas`() {
        val cartas = cartasRelleno().toMutableList().also { it[0] = carta(5, Palo.COPAS) }
        val estado = estadoPiramide(
            listOf(jugador("j1", carta(5, Palo.OROS), carta(7)), jugador("j2", carta(5, Palo.ESPADAS))),
            cartas,
        )

        // Valor distinto.
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.DescartarCartasJugador("j1", listOf("BASTOS_7")))
        }
        // Mezcla de válida e inválida: no se aplica nada.
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.DescartarCartasJugador("j1", listOf("OROS_5", "BASTOS_7")))
        }
        // Carta de otro jugador.
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.DescartarCartasJugador("j1", listOf("ESPADAS_5")))
        }
        // Ids repetidos, lista vacía y jugador desconocido.
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.DescartarCartasJugador("j1", listOf("OROS_5", "OROS_5")))
        }
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.DescartarCartasJugador("j1", emptyList()))
        }
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.DescartarCartasJugador("zz", listOf("OROS_5")))
        }
    }

    @Test
    fun `no se puede descartar antes de levantar ninguna carta`() {
        val estado = engine.iniciar(ConfiguracionReparto(2, 4, ModoReparto.UN_MAZO), listOf("A", "B"))
        val cartaMano = estado.jugadores.first().cartasEnMano.first()
        assertFailsWith<IllegalStateException> {
            engine.reducir(estado, BarcoAccion.DescartarCartasJugador("j1", listOf(cartaMano.id)))
        }
    }

    @Test
    fun `repartir tragos permite dividirlos y los anota en el historial`() {
        val cartas = cartasRelleno().toMutableList().also { it[9] = carta(5, Palo.COPAS) } // fila 3
        val estado = estadoPiramide(
            listOf(jugador("j1", carta(5, Palo.OROS)), jugador("j2"), jugador("j3")),
            cartas,
            indice = 9,
        )
        val conPendientes = engine.reducir(estado, BarcoAccion.DescartarCartasJugador("j1", listOf("OROS_5")))
        assertEquals(3, conPendientes.tragosPendientesRepartir)

        val tras = engine.reducir(conPendientes, BarcoAccion.RepartirTragos("j1", mapOf("j2" to 2, "j3" to 1)))

        assertEquals(0, tras.tragosPendientesRepartir)
        assertEquals(
            listOf(
                RegistroTrago("j1", "j2", 2, MotivoTrago.REPARTO_PIRAMIDE),
                RegistroTrago("j1", "j3", 1, MotivoTrago.REPARTO_PIRAMIDE),
            ),
            tras.historialTragos,
        )
    }

    @Test
    fun `repartir tragos valida origen destino y cantidades`() {
        val cartas = cartasRelleno().toMutableList().also { it[9] = carta(5, Palo.COPAS) } // fila 3 → 3 tragos
        val base = estadoPiramide(listOf(jugador("j1", carta(5, Palo.OROS)), jugador("j2"), jugador("j3")), cartas, 9)
        val estado = engine.reducir(base, BarcoAccion.DescartarCartasJugador("j1", listOf("OROS_5")))

        // Suma distinta de lo pendiente.
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.RepartirTragos("j1", mapOf("j2" to 2)))
        }
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.RepartirTragos("j1", mapOf("j2" to 3, "j3" to 1)))
        }
        // A uno mismo, a un desconocido, importes no positivos y mapa vacío.
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.RepartirTragos("j1", mapOf("j1" to 3)))
        }
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.RepartirTragos("j1", mapOf("zz" to 3)))
        }
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.RepartirTragos("j1", mapOf("j2" to 4, "j3" to -1)))
        }
        assertFailsWith<IllegalArgumentException> {
            engine.reducir(estado, BarcoAccion.RepartirTragos("j1", emptyMap()))
        }
        // Quien no tiene tragos pendientes no puede repartir.
        assertFailsWith<IllegalStateException> {
            engine.reducir(estado, BarcoAccion.RepartirTragos("j2", mapOf("j3" to 1)))
        }
    }

    @Test
    fun `no se puede destapar con tragos pendientes de repartir`() {
        val cartas = cartasRelleno().toMutableList().also { it[0] = carta(5, Palo.COPAS) }
        val base = estadoPiramide(listOf(jugador("j1", carta(5, Palo.OROS)), jugador("j2")), cartas)
        val estado = engine.reducir(base, BarcoAccion.DescartarCartasJugador("j1", listOf("OROS_5")))

        assertFailsWith<IllegalStateException> {
            engine.reducir(estado, BarcoAccion.DestaparSiguienteCartaPiramide)
        }
        val repartido = engine.reducir(estado, BarcoAccion.RepartirTragos("j1", mapOf("j2" to 1)))
        val siguiente = engine.reducir(repartido, BarcoAccion.DestaparSiguienteCartaPiramide)
        assertEquals(1, siguiente.indiceCartaPiramideActual)
    }

    // ───────────────────── Fin de pirámide y desempate ───────────────────────

    private fun piramideCompleta(jugadores: List<Jugador>, mazo: List<Carta> = emptyList()): EstadoBarco =
        estadoPiramide(jugadores, indice = 14).copy(barajaRestante = Baraja(mazo))

    @Test
    fun `al cerrar la piramide va al Barco quien tiene mas cartas`() {
        val estado = piramideCompleta(
            listOf(
                jugador("j1", carta(1), carta(2)),
                jugador("j2", carta(3), carta(4), carta(5)),
                jugador("j3", carta(6)),
            ),
        )

        val tras = engine.reducir(estado, BarcoAccion.DestaparSiguienteCartaPiramide)

        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, tras.faseActual)
        assertEquals("j2", tras.jugadorEnBarcoId)
        assertEquals("j2", tras.jugadorEnBarco?.id)
        assertTrue(tras.candidatosDesempate.isEmpty())
        // Las 15 cartas de la pirámide pasan al descarte.
        assertEquals(15, tras.descarte.size)
    }

    @Test
    fun `no se cierra la piramide si quedan tragos por repartir`() {
        val estado = piramideCompleta(listOf(jugador("j1", carta(1)), jugador("j2")))
            .copy(tragosPendientesPorJugador = mapOf("j1" to 5))
        assertFailsWith<IllegalStateException> {
            engine.reducir(estado, BarcoAccion.DestaparSiguienteCartaPiramide)
        }
    }

    @Test
    fun `un empate en numero de cartas pasa a DESEMPATE con los candidatos`() {
        val estado = piramideCompleta(
            listOf(
                jugador("j1", carta(1), carta(2)),
                jugador("j2", carta(3), carta(4)),
                jugador("j3", carta(6)),
                jugador("j4", carta(1, Palo.OROS), carta(2, Palo.OROS)),
            ),
        )

        val tras = engine.reducir(estado, BarcoAccion.DestaparSiguienteCartaPiramide)

        assertEquals(BarcoFase.DESEMPATE, tras.faseActual)
        assertEquals(listOf("j1", "j2", "j4"), tras.candidatosDesempate)
        assertNull(tras.jugadorEnBarcoId)
    }

    @Test
    fun `si todos se quedan sin cartas todos van a desempate`() {
        val estado = piramideCompleta(listOf(jugador("j1"), jugador("j2")))
        val tras = engine.reducir(estado, BarcoAccion.DestaparSiguienteCartaPiramide)
        assertEquals(BarcoFase.DESEMPATE, tras.faseActual)
        assertEquals(listOf("j1", "j2"), tras.candidatosDesempate)
    }

    private fun estadoDesempate(candidatos: List<String>, mazo: List<Carta>, descarte: List<Carta> = emptyList()) =
        EstadoBarco(
            jugadores = listOf(jugador("j1"), jugador("j2"), jugador("j3")),
            barajaRestante = Baraja(mazo),
            faseActual = BarcoFase.DESEMPATE,
            candidatosDesempate = candidatos,
            descarte = descarte,
        )

    @Test
    fun `desempate gana la carta de mayor valor`() {
        val estado = estadoDesempate(listOf("j1", "j2"), listOf(carta(3, Palo.OROS), carta(12, Palo.BASTOS), carta(1)))

        val tras = engine.reducir(estado, BarcoAccion.ResolverDesempate)

        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, tras.faseActual)
        assertEquals("j2", tras.jugadorEnBarcoId)
        assertEquals(
            listOf(CartaDesempate("j1", carta(3, Palo.OROS)), CartaDesempate("j2", carta(12, Palo.BASTOS))),
            tras.cartasDesempate,
        )
        assertEquals(1, tras.barajaRestante.tamano)
        assertEquals(2, tras.descarte.size)
        assertTrue(tras.candidatosDesempate.isEmpty())
    }

    @Test
    fun `desempate con mismo valor se decide por palo Oros Copas Espadas Bastos`() {
        val ordenPalos = listOf(Palo.BASTOS, Palo.ESPADAS, Palo.COPAS, Palo.OROS)
        // Cada par (a, b): gana el de mayor rango de palo.
        ordenPalos.indices.forEach { i ->
            ordenPalos.indices.filter { it != i }.forEach { j ->
                val estado = estadoDesempate(
                    listOf("j1", "j2"),
                    listOf(carta(5, ordenPalos[i]), carta(5, ordenPalos[j])),
                )
                val tras = engine.reducir(estado, BarcoAccion.ResolverDesempate)
                val esperado = if (i > j) "j1" else "j2"
                assertEquals(esperado, tras.jugadorEnBarcoId, "${ordenPalos[i]} vs ${ordenPalos[j]}")
            }
        }
    }

    @Test
    fun `el valor pesa mas que el palo en el desempate`() {
        val estado = estadoDesempate(listOf("j1", "j2"), listOf(carta(4, Palo.OROS), carta(5, Palo.BASTOS)))
        assertEquals("j2", engine.reducir(estado, BarcoAccion.ResolverDesempate).jugadorEnBarcoId)
    }

    @Test
    fun `el As es la carta mas baja en el desempate`() {
        val estado = estadoDesempate(listOf("j1", "j2"), listOf(carta(1, Palo.OROS), carta(2, Palo.BASTOS)))
        assertEquals("j2", engine.reducir(estado, BarcoAccion.ResolverDesempate).jugadorEnBarcoId)
    }

    @Test
    fun `desempate de tres solo con dos primeros empatados totalmente repite entre ellos`() {
        // Multimazo: dos Reyes de Copas idénticos en valor y palo.
        val estado = estadoDesempate(
            listOf("j1", "j2", "j3"),
            listOf(
                carta(12, Palo.COPAS), carta(12, Palo.COPAS, "_M2"), carta(3),
                carta(2, Palo.OROS), carta(9 + 1, Palo.BASTOS),
            ),
        )

        val ronda1 = engine.reducir(estado, BarcoAccion.ResolverDesempate)
        assertEquals(BarcoFase.DESEMPATE, ronda1.faseActual)
        assertEquals(listOf("j1", "j2"), ronda1.candidatosDesempate)
        assertNull(ronda1.jugadorEnBarcoId)

        val ronda2 = engine.reducir(ronda1, BarcoAccion.ResolverDesempate)
        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, ronda2.faseActual)
        assertEquals("j2", ronda2.jugadorEnBarcoId) // Sota de Bastos > 2 de Oros
    }

    @Test
    fun `desempate rebaraja el descarte si el mazo se agota`() {
        val descarte = listOf(carta(2, Palo.COPAS), carta(9 + 3, Palo.OROS), carta(4))
        val estado = estadoDesempate(listOf("j1", "j2"), mazo = listOf(carta(6)), descarte = descarte)

        val tras = engine.reducir(estado, BarcoAccion.ResolverDesempate)

        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, tras.faseActual)
        assertTrue(tras.jugadorEnBarcoId in listOf("j1", "j2"))
        // 1 carta del mazo + 1 del descarte rebarajado; quedan 2 en el mazo; las sacadas van al descarte.
        assertEquals(2, tras.barajaRestante.tamano)
        assertEquals(2, tras.descarte.size)
    }

    @Test
    fun `desempate es determinista con semilla fija al rebarajar`() {
        val descarte = Baraja.crear().cartas.take(10)
        val estado = estadoDesempate(listOf("j1", "j2"), mazo = emptyList(), descarte = descarte)
        val a = BarcoEngine(Random(5)).reducir(estado, BarcoAccion.ResolverDesempate)
        val b = BarcoEngine(Random(5)).reducir(estado, BarcoAccion.ResolverDesempate)
        assertEquals(a, b)
    }

    @Test
    fun `resolver desempate fuera de fase falla`() {
        assertFailsWith<IllegalStateException> {
            engine.reducir(estadoPiramide(listOf(jugador("j1"), jugador("j2"))), BarcoAccion.ResolverDesempate)
        }
    }

    @Test
    fun `duelo interactivo transiciona inicio extraccion 1 extraccion 2 resuelto y confirmar fin`() {
        val piramide = piramideCompleta(
            jugadores = listOf(jugador("j1", carta(1), carta(2)), jugador("j2", carta(3), carta(4))),
            mazo = listOf(carta(4, Palo.OROS), carta(11, Palo.BASTOS), carta(2, Palo.COPAS)),
        )

        // Al cerrar pirámide con empate se inicializa el duelo interactivo.
        val enDesempate = engine.reducir(piramide, BarcoAccion.DestaparSiguienteCartaPiramide)
        assertEquals(BarcoFase.DESEMPATE, enDesempate.faseActual)
        val dueloInicial = checkNotNull(enDesempate.desempate)
        assertEquals(listOf("j1", "j2"), dueloInicial.contendientesIds)
        assertEquals(mapOf("j1" to null, "j2" to null), dueloInicial.cartasExtraidas)
        assertEquals(1, dueloInicial.ronda)
        assertFalse(dueloInicial.resuelto)

        // Extracción 1: j1 saca 4 de Oros; aún no resuelto.
        val trasJ1 = engine.reducir(enDesempate, BarcoAccion.SacarCartaDesempate("j1"))
        val dueloTrasJ1 = checkNotNull(trasJ1.desempate)
        assertEquals(BarcoFase.DESEMPATE, trasJ1.faseActual)
        assertEquals(carta(4, Palo.OROS), dueloTrasJ1.cartasExtraidas["j1"])
        assertNull(dueloTrasJ1.cartasExtraidas["j2"])
        assertFalse(dueloTrasJ1.resuelto)
        assertNull(dueloTrasJ1.perdedorId)

        // Extracción 2: j2 saca Caballo (11) > 4 -> pierde j2 y queda resuelto esperando confirmación.
        val trasJ2 = engine.reducir(trasJ1, BarcoAccion.SacarCartaDesempate("j2"))
        val dueloResuelto = checkNotNull(trasJ2.desempate)
        assertEquals(BarcoFase.DESEMPATE, trasJ2.faseActual)
        assertTrue(dueloResuelto.resuelto)
        assertEquals("j2", dueloResuelto.perdedorId)
        assertEquals(carta(4, Palo.OROS), dueloResuelto.cartasExtraidas["j1"])
        assertEquals(carta(11, Palo.BASTOS), dueloResuelto.cartasExtraidas["j2"])

        // Confirmar fin de desempate: j2 pasa al Barco, se anota su trago y las cartas van al descarte.
        val enBarco = engine.reducir(trasJ2, BarcoAccion.ConfirmarFinDesempate)
        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, enBarco.faseActual)
        assertEquals("j2", enBarco.jugadorEnBarcoId)
        assertNull(enBarco.desempate)
        assertTrue(enBarco.candidatosDesempate.isEmpty())
        assertEquals(1, enBarco.barajaRestante.tamano)
        assertEquals(17, enBarco.descarte.size) // 15 de pirámide + 2 del duelo
        assertEquals(
            listOf(RegistroTrago(null, "j2", BarcoEngine.TRAGOS_PENALIZACION_DESEMPATE, MotivoTrago.DESEMPATE)),
            enBarco.historialTragos,
        )
    }

    @Test
    fun `duelo interactivo con empate numerico incrementa ronda limpia cartas y descarta las empatadas`() {
        val inicio = estadoDesempate(
            candidatos = listOf("j1", "j2"),
            mazo = listOf(
                carta(7, Palo.OROS),
                carta(7, Palo.BASTOS),
                carta(12, Palo.COPAS),
                carta(3, Palo.ESPADAS),
            ),
        )

        // Ronda 1: 7 vs 7 -> empate numérico exacto.
        val r1p1 = engine.reducir(inicio, BarcoAccion.SacarCartaDesempate("j1"))
        val r1Empate = engine.reducir(r1p1, BarcoAccion.SacarCartaDesempate("j2"))
        val dueloR2 = checkNotNull(r1Empate.desempate)

        assertEquals(BarcoFase.DESEMPATE, r1Empate.faseActual)
        assertEquals(2, dueloR2.ronda)
        assertFalse(dueloR2.resuelto)
        assertNull(dueloR2.perdedorId)
        assertEquals(mapOf("j1" to null, "j2" to null), dueloR2.cartasExtraidas)
        assertEquals(2, r1Empate.descarte.size)

        // Ronda 2: 12 vs 3 -> pierde j1.
        val r2p1 = engine.reducir(r1Empate, BarcoAccion.SacarCartaDesempate("j1"))
        val r2Resuelto = engine.reducir(r2p1, BarcoAccion.SacarCartaDesempate("j2"))
        val dueloFinal = checkNotNull(r2Resuelto.desempate)

        assertTrue(dueloFinal.resuelto)
        assertEquals(2, dueloFinal.ronda)
        assertEquals("j1", dueloFinal.perdedorId)
    }

    @Test
    fun `confirmar fin de desempate antes de resolver falla`() {
        val inicio = estadoDesempate(listOf("j1", "j2"), listOf(carta(2), carta(5)))
        val trasJ1 = engine.reducir(inicio, BarcoAccion.SacarCartaDesempate("j1"))
        assertFailsWith<IllegalStateException> {
            engine.reducir(trasJ1, BarcoAccion.ConfirmarFinDesempate)
        }
    }

    // ─────────────────────────── Fase del Barco: paso 1 ──────────────────────

    @Test
    fun `paso 1 acierto par avanza al paso 2`() {
        val estado = estadoBarco(BarcoFase.BARCO_PASO_1_PAR_IMPAR, listOf(carta(4), carta(1)))

        val tras = engine.reducir(estado, BarcoAccion.ResponderPaso1(eleccionEsPar = true))

        assertEquals(BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO, tras.faseActual)
        assertEquals(listOf(carta(4)), tras.rachaBarco)
        assertEquals(listOf(carta(4)), tras.cartasBarcoReveladas)
        assertEquals(1, tras.barajaRestante.tamano)
        assertEquals(0, tras.tragosCastigoBarco)
        assertEquals(ResultadoPasoBarco.ACIERTO, tras.ultimoResultadoBarco)
    }

    @Test
    fun `paso 1 acierto impar con figura`() {
        // Caballo (11) es impar; Sota (10) y Rey (12) son pares.
        assertEquals(
            BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO,
            engine.reducir(
                estadoBarco(BarcoFase.BARCO_PASO_1_PAR_IMPAR, listOf(carta(11))),
                BarcoAccion.ResponderPaso1(false),
            ).faseActual,
        )
        listOf(10, 12).forEach { numero ->
            assertEquals(
                BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO,
                engine.reducir(
                    estadoBarco(BarcoFase.BARCO_PASO_1_PAR_IMPAR, listOf(carta(numero))),
                    BarcoAccion.ResponderPaso1(true),
                ).faseActual,
            )
        }
    }

    @Test
    fun `paso 1 fallo suma un trago y se queda en el paso 1`() {
        val estado = estadoBarco(BarcoFase.BARCO_PASO_1_PAR_IMPAR, listOf(carta(4), carta(1)))

        val tras = engine.reducir(estado, BarcoAccion.ResponderPaso1(eleccionEsPar = false))

        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, tras.faseActual)
        assertEquals(1, tras.tragosCastigoBarco)
        assertTrue(tras.rachaBarco.isEmpty())
        assertEquals(listOf(carta(4)), tras.cartasBarcoReveladas)
        assertEquals(listOf(carta(4)), tras.descarte)
        assertEquals(listOf(RegistroTrago(null, "j1", 1, MotivoTrago.FALLO_BARCO)), tras.historialTragos)
        assertEquals(ResultadoPasoBarco.FALLO, tras.ultimoResultadoBarco)
    }

    // ─────────────────────────── Fase del Barco: paso 2 ──────────────────────

    @Test
    fun `paso 2 acierta arriba y abajo y avanza al paso 3`() {
        val arriba = engine.reducir(
            estadoBarco(BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO, listOf(carta(7)), racha = listOf(carta(5))),
            BarcoAccion.ResponderPaso2(eleccionArriba = true),
        )
        assertEquals(BarcoFase.BARCO_PASO_3_DENTRO_FUERA, arriba.faseActual)
        assertEquals(listOf(carta(5), carta(7)), arriba.rachaBarco)

        val abajo = engine.reducir(
            estadoBarco(BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO, listOf(carta(3)), racha = listOf(carta(5))),
            BarcoAccion.ResponderPaso2(eleccionArriba = false),
        )
        assertEquals(BarcoFase.BARCO_PASO_3_DENTRO_FUERA, abajo.faseActual)
        assertEquals(listOf(carta(5), carta(3)), abajo.rachaBarco)
    }

    @Test
    fun `paso 2 compara por valor numerico con figuras`() {
        // 7 → Sota (10) es "arriba".
        val tras = engine.reducir(
            estadoBarco(BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO, listOf(carta(10)), racha = listOf(carta(7))),
            BarcoAccion.ResponderPaso2(true),
        )
        assertEquals(BarcoFase.BARCO_PASO_3_DENTRO_FUERA, tras.faseActual)
    }

    @Test
    fun `paso 2 fallo reinicia al paso 1 conservando el historial`() {
        val estado = estadoBarco(
            BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO,
            mazo = listOf(carta(7), carta(1)),
            racha = listOf(carta(5)),
        ).copy(cartasBarcoReveladas = listOf(carta(5)))

        val tras = engine.reducir(estado, BarcoAccion.ResponderPaso2(eleccionArriba = false))

        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, tras.faseActual)
        assertEquals(1, tras.tragosCastigoBarco)
        assertTrue(tras.rachaBarco.isEmpty())
        assertEquals(listOf(carta(5), carta(7)), tras.cartasBarcoReveladas)
        assertEquals(listOf(carta(5), carta(7)), tras.descarte)
    }

    @Test
    fun `paso 2 carta igual es fallo con cualquier eleccion`() {
        listOf(true, false).forEach { arriba ->
            val tras = engine.reducir(
                estadoBarco(
                    BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO,
                    listOf(carta(5, Palo.OROS)),
                    racha = listOf(carta(5, Palo.COPAS)),
                ),
                BarcoAccion.ResponderPaso2(arriba),
            )
            assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, tras.faseActual, "eleccionArriba=$arriba")
            assertEquals(1, tras.tragosCastigoBarco)
        }
    }

    // ─────────────────────────── Fase del Barco: paso 3 ──────────────────────

    private fun paso3(mazo: List<Carta>, racha: List<Carta>) =
        estadoBarco(BarcoFase.BARCO_PASO_3_DENTRO_FUERA, mazo, racha)

    @Test
    fun `paso 3 acierta dentro y fuera y avanza al paso 4`() {
        val racha = listOf(carta(3), carta(10))

        val dentro = engine.reducir(paso3(listOf(carta(7)), racha), BarcoAccion.ResponderPaso3(true))
        assertEquals(BarcoFase.BARCO_PASO_4_PALO, dentro.faseActual)
        assertEquals(listOf(carta(3), carta(10), carta(7)), dentro.rachaBarco)

        val fueraAlto = engine.reducir(paso3(listOf(carta(12)), racha), BarcoAccion.ResponderPaso3(false))
        assertEquals(BarcoFase.BARCO_PASO_4_PALO, fueraAlto.faseActual)

        val fueraBajo = engine.reducir(paso3(listOf(carta(1)), racha), BarcoAccion.ResponderPaso3(false))
        assertEquals(BarcoFase.BARCO_PASO_4_PALO, fueraBajo.faseActual)
    }

    @Test
    fun `paso 3 el orden de las dos previas no importa`() {
        val tras = engine.reducir(
            paso3(listOf(carta(7)), listOf(carta(10), carta(3))),
            BarcoAccion.ResponderPaso3(true),
        )
        assertEquals(BarcoFase.BARCO_PASO_4_PALO, tras.faseActual)
    }

    @Test
    fun `paso 3 fallo reinicia al paso 1 y conserva el historial`() {
        val estado = paso3(listOf(carta(7), carta(1)), listOf(carta(3), carta(10)))
            .copy(cartasBarcoReveladas = listOf(carta(4), carta(3), carta(10)))

        val tras = engine.reducir(estado, BarcoAccion.ResponderPaso3(eleccionDentro = false))

        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, tras.faseActual)
        assertEquals(1, tras.tragosCastigoBarco)
        assertTrue(tras.rachaBarco.isEmpty())
        assertEquals(listOf(carta(4), carta(3), carta(10), carta(7)), tras.cartasBarcoReveladas)
        assertEquals(listOf(carta(3), carta(10), carta(7)), tras.descarte)
        assertEquals(ResultadoPasoBarco.FALLO, tras.ultimoResultadoBarco)
    }

    @Test
    fun `paso 3 carta repetida bebe pero no reinicia ni cambia la racha`() {
        listOf(3, 10).forEach { repetida ->
            listOf(true, false).forEach { eleccion ->
                val racha = listOf(carta(3), carta(10))
                val estado = paso3(listOf(carta(repetida, Palo.OROS), carta(7)), racha)

                val tras = engine.reducir(estado, BarcoAccion.ResponderPaso3(eleccion))

                val etiqueta = "repetida=$repetida eleccionDentro=$eleccion"
                assertEquals(BarcoFase.BARCO_PASO_3_DENTRO_FUERA, tras.faseActual, etiqueta)
                assertEquals(racha, tras.rachaBarco, etiqueta)
                assertEquals(1, tras.tragosCastigoBarco, etiqueta)
                assertEquals(ResultadoPasoBarco.REPETIDA, tras.ultimoResultadoBarco, etiqueta)
                assertEquals(listOf(carta(repetida, Palo.OROS)), tras.cartasBarcoReveladas, etiqueta)
                assertEquals(listOf(carta(repetida, Palo.OROS)), tras.descarte, etiqueta)
                assertEquals(
                    listOf(RegistroTrago(null, "j1", 1, MotivoTrago.CARTA_REPETIDA_BARCO)),
                    tras.historialTragos,
                    etiqueta,
                )
                assertEquals(1, tras.barajaRestante.tamano, etiqueta)
            }
        }
    }

    @Test
    fun `paso 3 tras una repetida se puede seguir y acertar con la siguiente carta`() {
        var estado = paso3(listOf(carta(3, Palo.OROS), carta(7)), listOf(carta(3), carta(10)))
        estado = engine.reducir(estado, BarcoAccion.ResponderPaso3(true))
        assertEquals(BarcoFase.BARCO_PASO_3_DENTRO_FUERA, estado.faseActual)

        estado = engine.reducir(estado, BarcoAccion.ResponderPaso3(true))

        assertEquals(BarcoFase.BARCO_PASO_4_PALO, estado.faseActual)
        assertEquals(1, estado.tragosCastigoBarco)
        assertEquals(listOf(carta(3), carta(10), carta(7)), estado.rachaBarco)
        assertEquals(listOf(carta(3, Palo.OROS), carta(7)), estado.cartasBarcoReveladas)
    }

    @Test
    fun `paso 3 con extremos iguales el rango es vacio`() {
        val racha = listOf(carta(5), carta(5, Palo.OROS))

        // Igual a los extremos: repetida.
        assertEquals(
            ResultadoPasoBarco.REPETIDA,
            engine.reducir(paso3(listOf(carta(5, Palo.COPAS)), racha), BarcoAccion.ResponderPaso3(true))
                .ultimoResultadoBarco,
        )
        // "Dentro" siempre falla; "fuera" acierta con cualquier otro valor.
        assertEquals(
            BarcoFase.BARCO_PASO_1_PAR_IMPAR,
            engine.reducir(paso3(listOf(carta(6)), racha), BarcoAccion.ResponderPaso3(true)).faseActual,
        )
        assertEquals(
            BarcoFase.BARCO_PASO_4_PALO,
            engine.reducir(paso3(listOf(carta(6)), racha), BarcoAccion.ResponderPaso3(false)).faseActual,
        )
    }

    // ─────────────────────────── Fase del Barco: paso 4 ──────────────────────

    private fun paso4(mazo: List<Carta>) = estadoBarco(
        BarcoFase.BARCO_PASO_4_PALO,
        mazo,
        racha = listOf(carta(3), carta(10), carta(7)),
    )

    @Test
    fun `paso 4 acierto de palo finaliza la ronda`() {
        Palo.entries.forEach { palo ->
            val tras = engine.reducir(paso4(listOf(carta(2, palo))), BarcoAccion.ResponderPaso4(palo))
            assertEquals(BarcoFase.FINALIZADO, tras.faseActual, "palo $palo")
            assertEquals(0, tras.tragosCastigoBarco)
            assertEquals(ResultadoPasoBarco.ACIERTO, tras.ultimoResultadoBarco)
            assertEquals("j1", tras.jugadorEnBarcoId)
        }
    }

    @Test
    fun `paso 4 fallo suma un trago y reinicia al paso 1`() {
        val estado = paso4(listOf(carta(2, Palo.OROS), carta(1)))
            .copy(cartasBarcoReveladas = listOf(carta(4), carta(3), carta(10), carta(7)))

        val tras = engine.reducir(estado, BarcoAccion.ResponderPaso4(Palo.COPAS))

        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, tras.faseActual)
        assertEquals(1, tras.tragosCastigoBarco)
        assertTrue(tras.rachaBarco.isEmpty())
        assertEquals(5, tras.cartasBarcoReveladas.size)
        assertEquals(listOf(carta(3), carta(10), carta(7), carta(2, Palo.OROS)), tras.descarte)
    }

    @Test
    fun `tras finalizar no se acepta ninguna accion de juego`() {
        val fin = engine.reducir(paso4(listOf(carta(2, Palo.OROS))), BarcoAccion.ResponderPaso4(Palo.OROS))
        listOf(
            BarcoAccion.ResponderPaso1(true),
            BarcoAccion.ResponderPaso4(Palo.OROS),
            BarcoAccion.DestaparSiguienteCartaPiramide,
            BarcoAccion.ResolverDesempate,
        ).forEach { accion ->
            assertFailsWith<IllegalStateException> { engine.reducir(fin, accion) }
        }
    }

    // ───────────────────────────── Partida completa ──────────────────────────

    @Test
    fun `ronda completa con fallos y repetida termina en FINALIZADO con el recuento correcto`() {
        val mazo = listOf(
            carta(4), // P1 par ✓
            carta(7), // P2 arriba ✓  (rango 4–7)
            carta(7, Palo.OROS), // P3 repetida → +1, sigue
            carta(12), // P3 dentro ✗ → +1, reinicia
            carta(3), // P1 impar ✓
            carta(1), // P2 abajo ✓ (rango 1–3)
            carta(2), // P3 dentro ✓
            carta(5, Palo.COPAS), // P4 Espadas ✗ → +1, reinicia
            carta(6), // P1 par ✓
            carta(10), // P2 arriba ✓ (6–10)
            carta(11), // P3 fuera ✓
            carta(1, Palo.ESPADAS), // P4 Espadas ✓ → fin
        )
        val acciones = listOf(
            BarcoAccion.ResponderPaso1(true),
            BarcoAccion.ResponderPaso2(true),
            BarcoAccion.ResponderPaso3(true),
            BarcoAccion.ResponderPaso3(true),
            BarcoAccion.ResponderPaso1(false),
            BarcoAccion.ResponderPaso2(false),
            BarcoAccion.ResponderPaso3(true),
            BarcoAccion.ResponderPaso4(Palo.ESPADAS),
            BarcoAccion.ResponderPaso1(true),
            BarcoAccion.ResponderPaso2(true),
            BarcoAccion.ResponderPaso3(false),
            BarcoAccion.ResponderPaso4(Palo.ESPADAS),
        )
        var estado = estadoBarco(BarcoFase.BARCO_PASO_1_PAR_IMPAR, mazo)
        val fasesEsperadas = listOf(
            BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO,
            BarcoFase.BARCO_PASO_3_DENTRO_FUERA,
            BarcoFase.BARCO_PASO_3_DENTRO_FUERA, // repetida
            BarcoFase.BARCO_PASO_1_PAR_IMPAR, // fallo
            BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO,
            BarcoFase.BARCO_PASO_3_DENTRO_FUERA,
            BarcoFase.BARCO_PASO_4_PALO,
            BarcoFase.BARCO_PASO_1_PAR_IMPAR, // fallo
            BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO,
            BarcoFase.BARCO_PASO_3_DENTRO_FUERA,
            BarcoFase.BARCO_PASO_4_PALO,
            BarcoFase.FINALIZADO,
        )

        acciones.forEachIndexed { i, accion ->
            estado = engine.reducir(estado, accion)
            assertEquals(fasesEsperadas[i], estado.faseActual, "tras la acción ${i + 1}: $accion")
        }

        assertEquals(3, estado.tragosCastigoBarco)
        assertEquals(12, estado.cartasBarcoReveladas.size)
        assertEquals(0, estado.barajaRestante.tamano)
        assertEquals(
            listOf(
                MotivoTrago.CARTA_REPETIDA_BARCO,
                MotivoTrago.FALLO_BARCO,
                MotivoTrago.FALLO_BARCO,
            ),
            estado.historialTragos.map { it.motivo },
        )
    }

    @Test
    fun `partida completa desde iniciar hasta el Barco con semilla fija`() {
        val motor = BarcoEngine(Random(99))
        var estado = motor.reducir(
            EstadoBarco.inicial(),
            BarcoAccion.IniciarPartida(ConfiguracionReparto(3, 4, ModoReparto.UN_MAZO), listOf("A", "B", "C")),
        )

        // Recorre la pirámide: cada jugador descarta lo que coincida y reparte a otro.
        repeat(15) {
            estado = motor.reducir(estado, BarcoAccion.DestaparSiguienteCartaPiramide)
            val actual = checkNotNull(estado.cartaPiramideActual)
            estado.jugadores.forEach { jugador ->
                val coincidentes = jugador.cartasEnMano.filter { it.numero == actual.carta.numero }
                if (coincidentes.isNotEmpty()) {
                    estado = motor.reducir(
                        estado,
                        BarcoAccion.DescartarCartasJugador(jugador.id, coincidentes.map { it.id }),
                    )
                    val destino = estado.jugadores.first { it.id != jugador.id }.id
                    estado = motor.reducir(
                        estado,
                        BarcoAccion.RepartirTragos(jugador.id, mapOf(destino to estado.tragosPendientesRepartir)),
                    )
                }
            }
            assertEquals(0, estado.tragosPendientesRepartir)
        }
        estado = motor.reducir(estado, BarcoAccion.DestaparSiguienteCartaPiramide)

        while (estado.faseActual == BarcoFase.DESEMPATE) {
            estado = motor.reducir(estado, BarcoAccion.ResolverDesempate)
        }
        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, estado.faseActual)
        val enBarco = checkNotNull(estado.jugadorEnBarco)
        assertEquals(estado.jugadores.maxOf { it.numeroCartas }, enBarco.numeroCartas)
        // Todas las cartas siguen contabilizadas (40): manos + mazo + descarte.
        val total = estado.jugadores.sumOf { it.numeroCartas } + estado.barajaRestante.tamano + estado.descarte.size
        assertEquals(40, total)
    }

    @Test
    fun `paso del Barco fuera de fase falla`() {
        val estado = estadoBarco(BarcoFase.BARCO_PASO_1_PAR_IMPAR, listOf(carta(4)))
        assertFailsWith<IllegalStateException> { engine.reducir(estado, BarcoAccion.ResponderPaso2(true)) }
        assertFailsWith<IllegalStateException> { engine.reducir(estado, BarcoAccion.ResponderPaso3(true)) }
        assertFailsWith<IllegalStateException> { engine.reducir(estado, BarcoAccion.ResponderPaso4(Palo.OROS)) }
    }

    @Test
    fun `el Barco rebaraja el descarte cuando el mazo se agota`() {
        val estado = estadoBarco(
            BarcoFase.BARCO_PASO_1_PAR_IMPAR,
            mazo = emptyList(),
            descarte = listOf(carta(4), carta(6), carta(2)),
        )
        val tras = engine.reducir(estado, BarcoAccion.ResponderPaso1(true))
        assertEquals(BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO, tras.faseActual)
        assertEquals(2, tras.barajaRestante.tamano)
        assertTrue(tras.descarte.isEmpty())
    }

    @Test
    fun `sin cartas en mazo ni descarte se lanza IllegalStateException`() {
        val estado = estadoBarco(BarcoFase.BARCO_PASO_1_PAR_IMPAR, mazo = emptyList())
        assertFailsWith<IllegalStateException> { engine.reducir(estado, BarcoAccion.ResponderPaso1(true)) }
    }

    @Test
    fun `reducir no muta el estado de entrada en el Barco`() {
        val estado = estadoBarco(BarcoFase.BARCO_PASO_1_PAR_IMPAR, listOf(carta(4), carta(1)))
        val copia = estado.copy()
        engine.reducir(estado, BarcoAccion.ResponderPaso1(false))
        assertEquals(copia, estado)
    }

    @Test
    fun `tragos por fila de CartaPiramide`() {
        assertEquals(listOf(5, 4, 3, 2, 1), (1..5).map { CartaPiramide.tragosDeFila(it) })
        assertFailsWith<IllegalArgumentException> { CartaPiramide.tragosDeFila(0) }
        assertFailsWith<IllegalArgumentException> { CartaPiramide(carta(1), fila = 3, posicion = 3) }
        assertFailsWith<IllegalArgumentException> {
            CartaPiramide(carta(1), fila = 3, posicion = 0, tragosAsignados = 1)
        }
    }

    @Test
    fun `rango de palos Oros mayor que Copas mayor que Espadas mayor que Bastos`() {
        val orden = listOf(Palo.OROS, Palo.COPAS, Palo.ESPADAS, Palo.BASTOS).map { BarcoEngine.rangoPalo(it) }
        assertEquals(orden.sortedDescending(), orden)
        assertEquals(4, orden.toSet().size)
    }
}
