package com.example.previa.core.network

import com.example.previa.core.model.Palo
import com.example.previa.core.network.model.CartaDto
import com.example.previa.core.network.model.CartaPiramideDto
import com.example.previa.core.network.model.ConfirmarFinDesempatePayload
import com.example.previa.core.network.model.CrearSalaPayload
import com.example.previa.core.network.model.DescartarCartasPayload
import com.example.previa.core.network.model.DesempateRemotoDto
import com.example.previa.core.network.model.ErrorAccionPayload
import com.example.previa.core.network.model.EstadoSalaPayload
import com.example.previa.core.network.model.EventoRedBarco
import com.example.previa.core.network.model.InfoCartaDesempateDto
import com.example.previa.core.network.model.JugadorRemotoDto
import com.example.previa.core.network.model.PermisosClienteDto
import com.example.previa.core.network.model.ReconectarPayload
import com.example.previa.core.network.model.RepartirTragosPayload
import com.example.previa.core.network.model.ResponderBarcoPayload
import com.example.previa.core.network.model.SacarCartaDesempatePayload
import com.example.previa.core.network.model.SesionSalaPayload
import com.example.previa.core.network.model.SocketMessage
import com.example.previa.core.network.model.SocketMessageType
import com.example.previa.core.network.model.TableroBarcoDto
import com.example.previa.core.network.model.TableroPiramideDto
import com.example.previa.core.network.model.UnirseSalaPayload
import com.example.previa.games.barco.domain.BarcoFase
import com.example.previa.games.barco.domain.ResultadoPasoBarco
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class BarcoNetworkSerializationAndMappingTest {

    @Test
    fun `serializacion de mensajes salientes de sala y juego respeta el contrato JSON`() {
        val crearJson = codificarMensajeSocket(
            SocketMessageType.CREAR_SALA,
            CrearSalaPayload(nombreHost = "Ana"),
            CrearSalaPayload.serializer(),
        )
        val crearMsg = BarcoNetworkJson.decodeFromString(
            SocketMessage.serializer(CrearSalaPayload.serializer()),
            crearJson,
        )
        assertEquals(SocketMessageType.CREAR_SALA, crearMsg.tipo)
        assertEquals("Ana", crearMsg.payload.nombreHost)

        val unirseJson = codificarMensajeSocket(
            SocketMessageType.UNIRSE_SALA,
            UnirseSalaPayload(codigoSala = "BARC", nombreJugador = "Carlos"),
            UnirseSalaPayload.serializer(),
        )
        val unirseMsg = BarcoNetworkJson.decodeFromString(
            SocketMessage.serializer(UnirseSalaPayload.serializer()),
            unirseJson,
        )
        assertEquals("BARC", unirseMsg.payload.codigoSala)
        assertEquals("Carlos", unirseMsg.payload.nombreJugador)

        val reconectarJson = codificarMensajeSocket(
            SocketMessageType.RECONECTAR,
            ReconectarPayload(codigoSala = "BARC", jugadorId = "j2", sessionToken = "tok-123"),
            ReconectarPayload.serializer(),
        )
        val reconectarMsg = BarcoNetworkJson.decodeFromString(
            SocketMessage.serializer(ReconectarPayload.serializer()),
            reconectarJson,
        )
        assertEquals(ReconectarPayload("BARC", "j2", "tok-123"), reconectarMsg.payload)

        val sacarJson = codificarMensajeSocket(
            SocketMessageType.SACAR_CARTA_DESEMPATE,
            SacarCartaDesempatePayload(jugadorId = "j2"),
            SacarCartaDesempatePayload.serializer(),
        )
        assertTrue(sacarJson.contains("\"tipo\":\"SACAR_CARTA_DESEMPATE\""))
        assertTrue(sacarJson.contains("\"jugadorId\":\"j2\""))

        val confirmarJson = codificarMensajeSocket(
            SocketMessageType.CONFIRMAR_FIN_DESEMPATE,
            ConfirmarFinDesempatePayload(),
            ConfirmarFinDesempatePayload.serializer(),
        )
        assertTrue(confirmarJson.contains("\"tipo\":\"CONFIRMAR_FIN_DESEMPATE\""))

        val descartarJson = codificarMensajeSocket(
            SocketMessageType.DESCARTAR_CARTAS,
            DescartarCartasPayload(jugadorId = "j1", idsCartas = listOf("OROS_5")),
            DescartarCartasPayload.serializer(),
        )
        assertTrue(descartarJson.contains("\"OROS_5\""))

        val repartirJson = codificarMensajeSocket(
            SocketMessageType.REPARTIR_TRAGOS,
            RepartirTragosPayload(origenJugadorId = "j1", asignaciones = mapOf("j2" to 2)),
            RepartirTragosPayload.serializer(),
        )
        assertTrue(repartirJson.contains("\"j2\":2"))

        val responderJson = codificarMensajeSocket(
            SocketMessageType.RESPONDER_BARCO,
            ResponderBarcoPayload(paso = 4, eleccionPalo = "COPAS"),
            ResponderBarcoPayload.serializer(),
        )
        assertTrue(responderJson.contains("\"eleccionPalo\":\"COPAS\""))
    }

    @Test
    fun `decodificacion de ESTADO_SALA completo y mapeo a EstadoBarco y DesempateState`() {
        val payload = EstadoSalaPayload(
            codigoSala = "NAVE",
            fase = "DESEMPATE",
            jugadorActivoId = "j1",
            miJugadorId = "j1",
            sessionToken = "sec-xyz",
            cartasRestantesMazo = 14,
            jugadores = listOf(
                JugadorRemotoDto("j1", "Ana", esHost = true, conectado = true, tragosTotales = 2, cantidadCartasMano = 2),
                JugadorRemotoDto("j2", "Bea", esHost = false, conectado = true, tragosTotales = 3, cantidadCartasMano = 2),
            ),
            tableroPiramide = TableroPiramideDto(
                cartas = listOf(
                    CartaPiramideDto(
                        carta = CartaDto("COPAS_7", 7, "COPAS"),
                        fila = 5,
                        posicion = 0,
                        revelada = true,
                        tragosAsignados = 1,
                    ),
                    CartaPiramideDto(
                        carta = null,
                        fila = 5,
                        posicion = 1,
                        revelada = false,
                        tragosAsignados = 1,
                    ),
                ),
                indiceCartaActual = 0,
            ),
            tableroBarco = TableroBarcoDto(
                jugadorEnBarcoId = "j2",
                rachaBarco = listOf(CartaDto("OROS_4", 4, "OROS")),
                cartasBarcoReveladas = listOf(CartaDto("OROS_4", 4, "OROS")),
                tragosCastigoBarco = 1,
                ultimoResultadoBarco = "ACIERTO",
            ),
            desempate = DesempateRemotoDto(
                contendientesIds = listOf("j1", "j2"),
                ronda = 2,
                resuelto = true,
                perdedorId = "j2",
                mensajeResultado = "Bea pierde con Rey de Espadas y bebe.",
                cartasExtraidas = mapOf(
                    "j1" to InfoCartaDesempateDto(haSacado = true, carta = CartaDto("BASTOS_3", 3, "BASTOS")),
                    "j2" to InfoCartaDesempateDto(haSacado = true, carta = CartaDto("ESPADAS_12", 12, "ESPADAS")),
                ),
            ),
            miManoPrivada = listOf(
                CartaDto("OROS_1", 1, "OROS"),
                CartaDto("COPAS_10", 10, "COPAS"),
            ),
            permisosCliente = PermisosClienteDto(puedoAccionar = true, debeSacarDesempate = false),
        )

        val trama = codificarMensajeSocket(
            SocketMessageType.ESTADO_SALA,
            payload,
            EstadoSalaPayload.serializer(),
        )
        val evento = decodificarEventoSocket(trama)
        val actualizado = assertIs<EventoRedBarco.EstadoSalaActualizado>(evento)

        val estadoBarco = actualizado.payload.toEstadoBarco()
        assertEquals(BarcoFase.DESEMPATE, estadoBarco.faseActual)
        assertEquals(14, estadoBarco.barajaRestante.tamano)
        assertEquals(2, estadoBarco.piramide.size)
        assertTrue(estadoBarco.piramide[0].revelada)
        assertFalse(estadoBarco.piramide[1].revelada)
        assertEquals(7, estadoBarco.piramide[0].carta.numero)
        assertEquals(Palo.COPAS, estadoBarco.piramide[0].carta.palo)

        // Mano privada visible para el cliente local y oculta (pero con conteo exacto) para rivales
        val ana = estadoBarco.jugadores.first { it.id == "j1" }
        val bea = estadoBarco.jugadores.first { it.id == "j2" }
        assertEquals(listOf("OROS_1", "COPAS_10"), ana.cartasEnMano.map { it.id })
        assertEquals(2, bea.numeroCartas)
        assertTrue(bea.cartasEnMano.all { it.id.startsWith("OCULTA_j2_") })

        // Mapeo de tablero del Barco
        assertEquals("j2", estadoBarco.jugadorEnBarcoId)
        assertEquals(1, estadoBarco.rachaBarco.size)
        assertEquals(1, estadoBarco.tragosCastigoBarco)
        assertEquals(ResultadoPasoBarco.ACIERTO, estadoBarco.ultimoResultadoBarco)

        // Mapeo de ArenaDesempate
        val duelo = assertNotNull(estadoBarco.desempate)
        assertEquals(2, duelo.ronda)
        assertTrue(duelo.resuelto)
        assertEquals("j2", duelo.perdedorId)
        assertEquals(3, duelo.cartasExtraidas["j1"]?.numero)
        assertEquals(12, duelo.cartasExtraidas["j2"]?.numero)

        // InfoSalaRemota y permisos
        val infoSala = actualizado.payload.toInfoSalaRemota()
        assertEquals("NAVE", infoSala.codigoSala)
        assertEquals("j1", infoSala.miJugadorId)
        assertTrue(infoSala.permisosCliente.puedoAccionar)
        assertFalse(infoSala.permisosCliente.debeSacarDesempate)
        assertEquals(2, infoSala.miManoPrivada.size)
    }

    @Test
    fun `mapeo de desempate en curso conserva carta oculta para quien ya saco y null para pendiente`() {
        val remoto = DesempateRemotoDto(
            contendientesIds = listOf("j1", "j2"),
            ronda = 1,
            resuelto = false,
            cartasExtraidas = mapOf(
                "j1" to InfoCartaDesempateDto(haSacado = true, carta = null),
                "j2" to InfoCartaDesempateDto(haSacado = false, carta = null),
            ),
        )

        val dominio = remoto.toDomain()
        assertFalse(dominio.resuelto)
        assertNull(dominio.perdedorId)
        assertNotNull(dominio.cartasExtraidas["j1"])
        assertNull(dominio.cartasExtraidas["j2"])
        assertEquals("j2", dominio.siguienteJugadorEnSacarId)
    }

    @Test
    fun `decodificacion de SALA_CREADA ERROR_ACCION y errores de protocolo`() {
        val sesionJson = codificarMensajeSocket(
            SocketMessageType.SALA_CREADA,
            SesionSalaPayload("PIRB", "j1", "token-99"),
            SesionSalaPayload.serializer(),
        )
        val sesionEvento = assertIs<EventoRedBarco.SesionConfirmada>(decodificarEventoSocket(sesionJson))
        assertEquals("PIRB", sesionEvento.payload.codigoSala)
        assertEquals("token-99", sesionEvento.payload.sessionToken)

        val errorJson = codificarMensajeSocket(
            SocketMessageType.ERROR_ACCION,
            ErrorAccionPayload("NO_ES_TU_TURNO", "Debes esperar al jugador activo"),
            ErrorAccionPayload.serializer(),
        )
        val errorEvento = assertIs<EventoRedBarco.ErrorServidor>(decodificarEventoSocket(errorJson))
        assertEquals("NO_ES_TU_TURNO", errorEvento.payload.codigo)
        assertEquals("Debes esperar al jugador activo", errorEvento.payload.mensaje)

        assertIs<EventoRedBarco.ErrorProtocolo>(decodificarEventoSocket("{json roto"))
        assertIs<EventoRedBarco.ErrorProtocolo>(decodificarEventoSocket("""{"tipo":"DESCONOCIDO","payload":{}}"""))
        assertIs<EventoRedBarco.ErrorProtocolo>(decodificarEventoSocket("""{"tipo":"ESTADO_SALA"}"""))
    }
}
