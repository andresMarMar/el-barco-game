package com.example.previa.games.barco.presentation

import com.example.previa.core.model.ConfiguracionReparto
import com.example.previa.core.model.ModoReparto
import com.example.previa.core.model.Palo
import com.example.previa.games.barco.domain.BarcoEngine
import com.example.previa.games.barco.domain.BarcoFase
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.TestScope
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.runTest
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertSame
import kotlin.test.assertTrue

@OptIn(ExperimentalCoroutinesApi::class)
class BarcoViewModelTest {

    private val configuracion = ConfiguracionReparto(3, 4, ModoReparto.UN_MAZO)
    private val nombres = listOf("Ana", "Bea", "Carlos")

    private fun crearViewModel(semilla: Int = 42) = BarcoViewModel(BarcoEngine(Random(semilla)))

    private fun BarcoViewModel.iniciada(): BarcoViewModel = also { iniciarPartida(configuracion, nombres) }

    /** Recoge los eventos del ViewModel mientras dura el test. */
    private fun TestScope.recogerEventos(vm: BarcoViewModel): List<BarcoUiEvent> {
        val recogidos = mutableListOf<BarcoUiEvent>()
        backgroundScope.launch(UnconfinedTestDispatcher(testScheduler)) { vm.eventos.toList(recogidos) }
        return recogidos
    }

    // ───────────────────────────── Estado inicial ────────────────────────────

    @Test
    fun `estado inicial sin iniciar y sin error`() {
        val estado = crearViewModel().uiState.value

        assertEquals(BarcoFase.SIN_INICIAR, estado.estadoJuego.faseActual)
        assertEquals(BarcoFase.SIN_INICIAR, estado.faseActual)
        assertNull(estado.mensajeError)
        assertFalse(estado.hayError)
        assertFalse(estado.partidaActiva)
        assertFalse(estado.partidaFinalizada)
        assertFalse(estado.hayTragosPendientes)
        assertFalse(estado.puedeDestapar)
        assertTrue(estado.estadoJuego.jugadores.isEmpty())
    }

    // ────────────────────────────── Flujo feliz ──────────────────────────────

    @Test
    fun `iniciar partida actualiza el uiState`() {
        val vm = crearViewModel()

        vm.iniciarPartida(configuracion, nombres)

        val estado = vm.uiState.value
        assertEquals(BarcoFase.PIRAMIDE, estado.faseActual)
        assertEquals(nombres, estado.estadoJuego.jugadores.map { it.nombre })
        assertEquals(15, estado.estadoJuego.piramide.size)
        assertTrue(estado.partidaActiva)
        assertTrue(estado.puedeDestapar)
        assertNull(estado.mensajeError)
    }

    @Test
    fun `el StateFlow emite el estado inicial y luego el de partida iniciada`() = runTest {
        val vm = crearViewModel()
        val emisiones = mutableListOf<BarcoUiState>()
        backgroundScope.launch(UnconfinedTestDispatcher(testScheduler)) { vm.uiState.toList(emisiones) }

        vm.iniciarPartida(configuracion, nombres)
        vm.destaparSiguienteCartaPiramide()

        assertEquals(
            listOf(BarcoFase.SIN_INICIAR, BarcoFase.PIRAMIDE, BarcoFase.PIRAMIDE),
            emisiones.map { it.faseActual },
        )
        assertEquals(listOf(-1, -1, 0), emisiones.map { it.estadoJuego.indiceCartaPiramideActual })
    }

    @Test
    fun `iniciar con modo y nombres construye la configuracion`() {
        val vm = crearViewModel()

        vm.iniciarPartida(ModoReparto.MULTIMAZO, 5, List(10) { "J$it" })

        assertEquals(BarcoFase.PIRAMIDE, vm.uiState.value.faseActual)
        assertEquals(10, vm.uiState.value.estadoJuego.jugadores.size)
        assertNull(vm.uiState.value.mensajeError)
    }

    @Test
    fun `no se emiten eventos cuando la accion es valida`() = runTest {
        val vm = crearViewModel()
        val eventos = recogerEventos(vm)

        vm.iniciarPartida(configuracion, nombres)
        vm.destaparSiguienteCartaPiramide()

        assertTrue(eventos.isEmpty())
    }

    @Test
    fun `descartar y repartir actualiza los tragos pendientes`() {
        val vm = crearViewModel().iniciada()
        var descartado = false

        repeat(15) {
            if (descartado) return@repeat
            vm.destaparSiguienteCartaPiramide()
            val estado = vm.uiState.value.estadoJuego
            val actual = checkNotNull(estado.cartaPiramideActual)
            val jugador = estado.jugadores.firstOrNull { j -> j.cartasEnMano.any { it.numero == actual.carta.numero } }
            if (jugador != null) {
                val ids = jugador.cartasEnMano.filter { it.numero == actual.carta.numero }.map { it.id }
                vm.descartarCartasJugador(jugador.id, ids)

                val conPendientes = vm.uiState.value
                assertTrue(conPendientes.hayTragosPendientes)
                assertFalse(conPendientes.puedeDestapar)
                assertEquals(setOf(jugador.id), conPendientes.jugadoresConTragosPendientes)
                assertEquals(ids.size * actual.tragosAsignados, conPendientes.estadoJuego.tragosPendientesRepartir)

                val destino = estado.jugadores.first { it.id != jugador.id }.id
                vm.repartirTragos(jugador.id, mapOf(destino to conPendientes.estadoJuego.tragosPendientesRepartir))

                val repartido = vm.uiState.value
                assertFalse(repartido.hayTragosPendientes)
                assertTrue(repartido.puedeDestapar)
                assertNull(repartido.mensajeError)
                assertEquals(1, repartido.estadoJuego.historialTragos.size)
                descartado = true
            }
        }
        assertTrue(descartado, "La semilla fija debería producir al menos una coincidencia")
    }

    @Test
    fun `una partida completa llega al Barco y permite responder pasos`() {
        val vm = crearViewModel().iniciada()
        repeat(16) { vm.destaparSiguienteCartaPiramide() }
        while (vm.uiState.value.faseActual == BarcoFase.DESEMPATE) vm.resolverDesempate()

        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, vm.uiState.value.faseActual)
        assertNotNull(vm.uiState.value.estadoJuego.jugadorEnBarcoId)

        vm.responderPaso1(true)

        assertNull(vm.uiState.value.mensajeError)
        assertEquals(1, vm.uiState.value.estadoJuego.cartasBarcoReveladas.size)
    }

    @Test
    fun `duelo de desempate desde el ViewModel ejecuta extracciones por turno y confirma paso al Barco`() {
        val vm = crearViewModel(semilla = 42).iniciada()
        // Sin descartes todos quedan con 4 cartas -> empate garantizado al cerrar la pirámide.
        repeat(16) { vm.destaparSiguienteCartaPiramide() }

        assertEquals(BarcoFase.DESEMPATE, vm.uiState.value.faseActual)
        val dueloInicial = assertNotNull(vm.uiState.value.desempateActivo)
        assertFalse(dueloInicial.resuelto)

        var iteraciones = 0
        while (vm.uiState.value.desempateActivo?.resuelto == false && iteraciones < 30) {
            val siguiente = assertNotNull(vm.uiState.value.desempateActivo?.siguienteJugadorEnSacarId)
            vm.sacarCartaDesempate(siguiente)
            assertNull(vm.uiState.value.mensajeError)
            iteraciones++
        }

        val dueloResuelto = assertNotNull(vm.uiState.value.desempateActivo)
        assertTrue(dueloResuelto.resuelto)
        val perdedorId = assertNotNull(dueloResuelto.perdedorId)

        vm.confirmarFinDesempate()

        assertEquals(BarcoFase.BARCO_PASO_1_PAR_IMPAR, vm.uiState.value.faseActual)
        assertEquals(perdedorId, vm.uiState.value.estadoJuego.jugadorEnBarcoId)
        assertNull(vm.uiState.value.desempateActivo)
        assertNull(vm.uiState.value.mensajeError)
    }

    @Test
    fun `sacarCartaDesempate y confirmarFinDesempate fuera de fase son errores controlados`() {
        val vm = crearViewModel().iniciada()
        val antes = vm.uiState.value.estadoJuego

        vm.sacarCartaDesempate("j1")
        assertNotNull(vm.uiState.value.mensajeError)
        assertSame(antes, vm.uiState.value.estadoJuego)

        vm.limpiarError()
        vm.confirmarFinDesempate()
        assertNotNull(vm.uiState.value.mensajeError)
        assertSame(antes, vm.uiState.value.estadoJuego)
    }

    // ───────────────────────── Errores de las reglas ─────────────────────────

    @Test
    fun `accion en fase incorrecta pone mensajeError emite evento y conserva el estado`() = runTest {
        val vm = crearViewModel().iniciada()
        val antes = vm.uiState.value.estadoJuego
        val eventos = recogerEventos(vm)

        vm.responderPaso1(true) // IllegalStateException: estamos en PIRAMIDE

        val estado = vm.uiState.value
        assertSame(antes, estado.estadoJuego)
        val mensaje = assertNotNull(estado.mensajeError)
        assertTrue(estado.hayError)
        assertEquals(listOf<BarcoUiEvent>(BarcoUiEvent.MostrarSnackbar(mensaje)), eventos)
    }

    @Test
    fun `descartar antes de levantar carta no crashea`() = runTest {
        val vm = crearViewModel().iniciada()
        val eventos = recogerEventos(vm)
        val mano = vm.uiState.value.estadoJuego.jugadores.first().cartasEnMano.first()

        vm.descartarCartasJugador("j1", listOf(mano.id))

        assertNotNull(vm.uiState.value.mensajeError)
        assertEquals(1, eventos.size)
        assertEquals(BarcoFase.PIRAMIDE, vm.uiState.value.faseActual)
    }

    @Test
    fun `descartar carta invalida es IllegalArgumentException controlada`() = runTest {
        val vm = crearViewModel().iniciada()
        vm.destaparSiguienteCartaPiramide()
        val antes = vm.uiState.value.estadoJuego
        val eventos = recogerEventos(vm)

        vm.descartarCartasJugador("j1", listOf("NO_EXISTE"))
        vm.descartarCartasJugador("zz", listOf("BASTOS_1"))

        assertSame(antes, vm.uiState.value.estadoJuego)
        assertNotNull(vm.uiState.value.mensajeError)
        assertEquals(2, eventos.size)
        assertTrue(eventos.all { it is BarcoUiEvent.MostrarSnackbar })
    }

    @Test
    fun `repartir sin tragos pendientes es error controlado`() {
        val vm = crearViewModel().iniciada()
        vm.destaparSiguienteCartaPiramide()

        vm.repartirTragos("j1", mapOf("j2" to 1))

        assertNotNull(vm.uiState.value.mensajeError)
        assertEquals(BarcoFase.PIRAMIDE, vm.uiState.value.faseActual)
    }

    @Test
    fun `resolver desempate y pasos del Barco fuera de fase son errores controlados`() {
        val vm = crearViewModel().iniciada()
        val antes = vm.uiState.value.estadoJuego

        val acciones = listOf<() -> Unit>(
            { vm.resolverDesempate() },
            { vm.responderPaso2(true) },
            { vm.responderPaso3(false) },
            { vm.responderPaso4(Palo.OROS) },
        )
        acciones.forEach { accion ->
            vm.limpiarError()
            accion()
            assertNotNull(vm.uiState.value.mensajeError)
            assertSame(antes, vm.uiState.value.estadoJuego)
        }
    }

    @Test
    fun `acciones sin partida iniciada son errores controlados`() {
        val vm = crearViewModel()

        vm.destaparSiguienteCartaPiramide()

        assertNotNull(vm.uiState.value.mensajeError)
        assertEquals(BarcoFase.SIN_INICIAR, vm.uiState.value.faseActual)
    }

    @Test
    fun `iniciar con nombres invalidos informa el error y no inicia`() = runTest {
        val vm = crearViewModel()
        val eventos = recogerEventos(vm)

        vm.iniciarPartida(configuracion, listOf("Ana", "Bea")) // faltan nombres
        vm.iniciarPartida(configuracion, listOf("Ana", " ", "Carlos")) // nombre vacío

        assertEquals(BarcoFase.SIN_INICIAR, vm.uiState.value.faseActual)
        assertNotNull(vm.uiState.value.mensajeError)
        assertEquals(2, eventos.size)
    }

    @Test
    fun `iniciar con configuracion imposible informa el error`() = runTest {
        val vm = crearViewModel()
        val eventos = recogerEventos(vm)

        // 7 jugadores con 1 mazo no caben.
        vm.iniciarPartida(ModoReparto.UN_MAZO, 4, List(7) { "J$it" })
        assertEquals(BarcoFase.SIN_INICIAR, vm.uiState.value.faseActual)
        assertNotNull(vm.uiState.value.mensajeError)

        // 1 jugador y cartas inválidas.
        vm.iniciarPartida(ModoReparto.MULTIMAZO, 4, listOf("Solo"))
        vm.iniciarPartida(ModoReparto.MULTIMAZO, 3, listOf("A", "B"))
        assertEquals(3, eventos.size)
        assertEquals(BarcoFase.SIN_INICIAR, vm.uiState.value.faseActual)
    }

    // ───────────────────── Limpieza y recuperación de errores ────────────────

    @Test
    fun `limpiar error borra el mensaje sin tocar el estado de juego`() {
        val vm = crearViewModel().iniciada()
        vm.responderPaso1(true)
        val conError = vm.uiState.value
        assertNotNull(conError.mensajeError)

        vm.limpiarError()

        assertNull(vm.uiState.value.mensajeError)
        assertSame(conError.estadoJuego, vm.uiState.value.estadoJuego)
    }

    @Test
    fun `limpiar error sin error no cambia el estado`() {
        val vm = crearViewModel().iniciada()
        val antes = vm.uiState.value
        vm.limpiarError()
        assertSame(antes, vm.uiState.value)
    }

    @Test
    fun `una accion valida posterior limpia el mensajeError`() {
        val vm = crearViewModel().iniciada()
        vm.responderPaso1(true)
        assertNotNull(vm.uiState.value.mensajeError)

        vm.destaparSiguienteCartaPiramide()

        assertNull(vm.uiState.value.mensajeError)
        assertEquals(0, vm.uiState.value.estadoJuego.indiceCartaPiramideActual)
    }

    @Test
    fun `un error tras progresar conserva el ultimo estado valido`() {
        val vm = crearViewModel().iniciada()
        vm.destaparSiguienteCartaPiramide()
        vm.destaparSiguienteCartaPiramide()
        val valido = vm.uiState.value.estadoJuego

        vm.responderPaso4(Palo.COPAS)

        assertSame(valido, vm.uiState.value.estadoJuego)
        assertEquals(1, vm.uiState.value.estadoJuego.indiceCartaPiramideActual)
        assertNotNull(vm.uiState.value.mensajeError)
    }

    @Test
    fun `iniciar de nuevo reinicia la partida y limpia el error`() {
        val vm = crearViewModel().iniciada()
        vm.destaparSiguienteCartaPiramide()
        vm.responderPaso1(true)

        vm.iniciarPartida(configuracion, nombres)

        assertNull(vm.uiState.value.mensajeError)
        assertEquals(-1, vm.uiState.value.estadoJuego.indiceCartaPiramideActual)
    }
}
