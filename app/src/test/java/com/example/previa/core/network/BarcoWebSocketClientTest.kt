package com.example.previa.core.network

import com.example.previa.core.network.model.CartaDto
import com.example.previa.core.network.model.DesempateRemotoDto
import com.example.previa.core.network.model.ErrorAccionPayload
import com.example.previa.core.network.model.EstadoSalaPayload
import com.example.previa.core.network.model.InfoCartaDesempateDto
import com.example.previa.core.network.model.JugadorRemotoDto
import com.example.previa.core.network.model.PermisosClienteDto
import com.example.previa.core.network.model.SesionSalaPayload
import com.example.previa.core.network.model.SocketMessageType
import com.example.previa.games.barco.domain.BarcoFase
import com.example.previa.games.barco.presentation.BarcoUiEvent
import com.example.previa.games.barco.presentation.BarcoViewModel
import com.example.previa.games.barco.presentation.ModoFuentePartida
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.flow.toList
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.StandardTestDispatcher
import kotlinx.coroutines.test.UnconfinedTestDispatcher
import kotlinx.coroutines.test.advanceTimeBy
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

@OptIn(ExperimentalCoroutinesApi::class)
class BarcoWebSocketClientTest {

    private class FakeWebSocketHandle(
        val url: String,
        val callbacks: WebSocketCallbacks,
    ) : WebSocketHandle {
        val enviados = mutableListOf<String>()
        var cerrado = false
        var cancelado = false

        override fun send(text: String): Boolean {
            if (cerrado || cancelado) return false
            enviados += text
            return true
        }

        override fun close(code: Int, reason: String?): Boolean {
            cerrado = true
            return true
        }

        override fun cancel() {
            cancelado = true
        }

        fun simularApertura() = callbacks.onOpen(this)
        fun simularMensaje(json: String) = callbacks.onMessage(this, json)
        fun simularFallo(mensaje: String) = callbacks.onFailure(this, mensaje)
    }

    private class FakeWebSocketTransport : WebSocketTransport {
        val conexiones = mutableListOf<FakeWebSocketHandle>()

        override fun open(url: String, callbacks: WebSocketCallbacks): WebSocketHandle {
            val handle = FakeWebSocketHandle(url, callbacks)
            conexiones += handle
            return handle
        }

        val ultima: FakeWebSocketHandle get() = conexiones.last()
    }

    @Test
    fun `la configuracion por defecto apunta a produccion WSS en Render`() {
        val transport = FakeWebSocketTransport()
        val client = BarcoWebSocketClient(transport)

        assertEquals("wss://el-barco-ws.onrender.com/ws/barco", DEFAULT_PROD_WS_URL)
        assertEquals(DEFAULT_PROD_WS_URL, EntornoServidorWs.PRODUCCION.urlDefecto)

        client.conectar()
        assertEquals(DEFAULT_PROD_WS_URL, transport.ultima.url)
        assertEquals(EstadoConexionWebSocket.Conectando(DEFAULT_PROD_WS_URL), client.estadoConexion.value)

        client.cerrar()
    }

    @Test
    fun `politica de reconexion aplica exponential backoff con techo maximo`() {
        val politica = PoliticaReconexion(
            retrasoInicialMs = 500L,
            retrasoMaximoMs = 5_000L,
            factorMultiplicador = 2.0,
            maxIntentos = 6,
        )

        assertEquals(500L, politica.calcularRetrasoMs(1))
        assertEquals(1_000L, politica.calcularRetrasoMs(2))
        assertEquals(2_000L, politica.calcularRetrasoMs(3))
        assertEquals(4_000L, politica.calcularRetrasoMs(4))
        assertEquals(5_000L, politica.calcularRetrasoMs(5))
        assertEquals(5_000L, politica.calcularRetrasoMs(6))
    }

    @Test
    fun `encola crearSala durante el handshake y reconecta automaticamente con RECONECTAR`() = runTest {
        val dispatcher = StandardTestDispatcher(testScheduler)
        val transport = FakeWebSocketTransport()
        val politica = PoliticaReconexion(retrasoInicialMs = 1_000L, retrasoMaximoMs = 8_000L, maxIntentos = 3)
        val client = BarcoWebSocketClient(transport, politica, dispatcher)

        client.conectar("ws://localhost:8080/ws")
        assertIs<EstadoConexionWebSocket.Conectando>(client.estadoConexion.value)

        // Comando emitido antes de completar el handshake: se encola.
        assertTrue(client.crearSala("Ana"))
        assertTrue(transport.ultima.enviados.isEmpty())

        // Al abrirse el socket, se despacha el mensaje encolado.
        transport.ultima.simularApertura()
        assertIs<EstadoConexionWebSocket.Conectado>(client.estadoConexion.value)
        assertEquals(1, transport.ultima.enviados.size)
        assertTrue(transport.ultima.enviados.first().contains("\"tipo\":\"CREAR_SALA\""))

        // El servidor confirma sesión.
        transport.ultima.simularMensaje(
            codificarMensajeSocket(
                SocketMessageType.SALA_CREADA,
                SesionSalaPayload(codigoSala = "BARC", jugadorId = "j1", sessionToken = "tok-abc"),
                SesionSalaPayload.serializer(),
            ),
        )
        assertEquals("BARC", client.sesionActiva.value?.codigoSala)

        // Caída inesperada -> entra en Reconectando #1 con retraso de 1000ms.
        transport.ultima.simularFallo("Socket reset")
        val reconectando1 = assertIs<EstadoConexionWebSocket.Reconectando>(client.estadoConexion.value)
        assertEquals(1, reconectando1.intento)
        assertEquals(1_000L, reconectando1.retrasoMs)
        assertEquals(1, transport.conexiones.size)

        // Tras 1000ms intenta abrir nueva conexión.
        advanceTimeBy(1_000L)
        runCurrent()
        assertEquals(2, transport.conexiones.size)

        // Al reabrir, reenvía automáticamente RECONECTAR con los datos de sesión.
        transport.ultima.simularApertura()
        assertIs<EstadoConexionWebSocket.Conectado>(client.estadoConexion.value)
        assertEquals(1, transport.ultima.enviados.size)
        val tramaReconexion = transport.ultima.enviados.single()
        assertTrue(tramaReconexion.contains("\"tipo\":\"RECONECTAR\""))
        assertTrue(tramaReconexion.contains("\"codigoSala\":\"BARC\""))
        assertTrue(tramaReconexion.contains("\"jugadorId\":\"j1\""))
        assertTrue(tramaReconexion.contains("\"sessionToken\":\"tok-abc\""))

        client.cerrar()
    }

    @Test
    fun `al superar maxIntentos pasa a Error y desconectar cancela reconexion`() = runTest {
        val dispatcher = StandardTestDispatcher(testScheduler)
        val transport = FakeWebSocketTransport()
        val politica = PoliticaReconexion(retrasoInicialMs = 500L, retrasoMaximoMs = 4_000L, maxIntentos = 2)
        val client = BarcoWebSocketClient(transport, politica, dispatcher)

        client.conectar("ws://localhost:8080/ws")
        transport.ultima.simularFallo("Sin red")
        assertEquals(1, assertIs<EstadoConexionWebSocket.Reconectando>(client.estadoConexion.value).intento)

        advanceTimeBy(500L)
        runCurrent()
        transport.ultima.simularFallo("Sin red 2")
        val rec2 = assertIs<EstadoConexionWebSocket.Reconectando>(client.estadoConexion.value)
        assertEquals(2, rec2.intento)
        assertEquals(1_000L, rec2.retrasoMs)

        advanceTimeBy(1_000L)
        runCurrent()
        transport.ultima.simularFallo("Servidor caído")
        val error = assertIs<EstadoConexionWebSocket.Error>(client.estadoConexion.value)
        assertEquals("Servidor caído", error.mensaje)

        client.desconectar()
        assertEquals(EstadoConexionWebSocket.Desconectado, client.estadoConexion.value)
        client.cerrar()
    }

    @Test
    fun `BarcoViewModel en modo REMOTO_SALA sincroniza estado respeta permisos y vuelve a local`() =
        runTest(UnconfinedTestDispatcher()) {
            val dispatcher = UnconfinedTestDispatcher(testScheduler)
            val transport = FakeWebSocketTransport()
            val client = BarcoWebSocketClient(transport, dispatcher = dispatcher)
            val vm = BarcoViewModel(webSocketClientInyectado = client, scopeRedExterno = backgroundScope)

            val eventos = mutableListOf<BarcoUiEvent>()
            backgroundScope.launch(dispatcher) { vm.eventos.toList(eventos) }

            vm.conectarYUnirseASala("ws://localhost:8080/ws", "barc", "Carlos")
            assertEquals(ModoFuentePartida.REMOTO_SALA, vm.uiState.value.modoFuente)
            assertTrue(vm.uiState.value.esModoRemoto)

            transport.ultima.simularApertura()
            assertTrue(transport.ultima.enviados.last().contains("\"codigoSala\":\"BARC\""))

            // El servidor envía ESTADO_SALA en fase DESEMPATE donde j2 debe sacar carta.
            val estadoDesempateRemoto = EstadoSalaPayload(
                codigoSala = "BARC",
                fase = "DESEMPATE",
                jugadorActivoId = "j2",
                miJugadorId = "j2",
                sessionToken = "tok-2",
                jugadores = listOf(
                    JugadorRemotoDto("j1", "Ana", esHost = true, conectado = true, tragosTotales = 1, cantidadCartasMano = 2),
                    JugadorRemotoDto("j2", "Carlos", esHost = false, conectado = true, tragosTotales = 0, cantidadCartasMano = 2),
                ),
                desempate = DesempateRemotoDto(
                    contendientesIds = listOf("j1", "j2"),
                    ronda = 1,
                    resuelto = false,
                    cartasExtraidas = mapOf(
                        "j1" to InfoCartaDesempateDto(haSacado = true, carta = null),
                        "j2" to InfoCartaDesempateDto(haSacado = false, carta = null),
                    ),
                ),
                miManoPrivada = listOf(CartaDto("OROS_7", 7, "OROS")),
                permisosCliente = PermisosClienteDto(puedoAccionar = false, debeSacarDesempate = true),
            )
            transport.ultima.simularMensaje(
                codificarMensajeSocket(SocketMessageType.ESTADO_SALA, estadoDesempateRemoto, EstadoSalaPayload.serializer()),
            )

            val uiRemota = vm.uiState.value
            assertEquals(BarcoFase.DESEMPATE, uiRemota.faseActual)
            assertEquals("BARC", uiRemota.infoSalaRemota?.codigoSala)
            assertEquals(1, uiRemota.infoSalaRemota?.miManoPrivada?.size)
            assertFalse(uiRemota.puedeAccionarRemoto)
            assertTrue(uiRemota.puedeSacarDesempateRemoto)
            assertNotNull(uiRemota.desempateActivo)

            // Sin permiso puedoAccionar: confirmarFinDesempate se bloquea localmente y emite snackbar.
            val enviadosAntes = transport.ultima.enviados.size
            vm.confirmarFinDesempate()
            assertEquals(enviadosAntes, transport.ultima.enviados.size)
            assertEquals(1, eventos.size)

            // Con permiso debeSacarDesempate: sacarCartaDesempate se envía al socket.
            vm.sacarCartaDesempate("j2")
            assertEquals(enviadosAntes + 1, transport.ultima.enviados.size)
            assertTrue(transport.ultima.enviados.last().contains("\"tipo\":\"SACAR_CARTA_DESEMPATE\""))

            // Error del servidor se refleja en snackbar.
            transport.ultima.simularMensaje(
                codificarMensajeSocket(
                    SocketMessageType.ERROR_ACCION,
                    ErrorAccionPayload("SALA_LLENA", "La sala alcanzó el límite"),
                    ErrorAccionPayload.serializer(),
                ),
            )
            assertEquals(2, eventos.size)
            assertTrue(vm.uiState.value.mensajeError?.contains("SALA_LLENA") == true)

            // Volver a modo local desconecta y limpia metadatos remotos.
            vm.volverAModoLocal()
            assertEquals(ModoFuentePartida.LOCAL, vm.uiState.value.modoFuente)
            assertFalse(vm.uiState.value.esModoRemoto)
            assertNull(vm.uiState.value.infoSalaRemota)
            assertEquals(EstadoConexionWebSocket.Desconectado, vm.uiState.value.estadoConexion)

            client.cerrar()
        }
}
