package com.example.previa.core.network

import com.example.previa.core.model.Palo
import com.example.previa.core.network.model.AccionVaciaPayload
import com.example.previa.core.network.model.ConfirmarFinDesempatePayload
import com.example.previa.core.network.model.CrearSalaPayload
import com.example.previa.core.network.model.DescartarCartasPayload
import com.example.previa.core.network.model.EstadoSalaPayload
import com.example.previa.core.network.model.EventoRedBarco
import com.example.previa.core.network.model.ReconectarPayload
import com.example.previa.core.network.model.RepartirTragosPayload
import com.example.previa.core.network.model.ResponderBarcoPayload
import com.example.previa.core.network.model.SacarCartaDesempatePayload
import com.example.previa.core.network.model.SesionSalaPayload
import com.example.previa.core.network.model.SocketMessageType
import com.example.previa.core.network.model.UnirseSalaPayload
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.KSerializer
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import okhttp3.WebSocket
import okhttp3.WebSocketListener
import java.util.concurrent.TimeUnit
import kotlin.math.min
import kotlin.math.pow

/** URL WebSocket de producción (WSS sobre TLS, p. ej. Render). */
const val DEFAULT_PROD_WS_URL: String = "wss://el-barco-ws.onrender.com/ws/barco"

/** URL WebSocket local por defecto (emulador Android -> localhost del PC o IP LAN). */
const val DEFAULT_LOCAL_WS_URL: String = "ws://10.0.2.2:8080/ws/barco"

/** Perfiles de servidor seleccionables en tiempo de ejecución sin recompilar. */
enum class EntornoServidorWs(
    val etiqueta: String,
    val urlDefecto: String,
) {
    PRODUCCION(etiqueta = "Nube (WSS)", urlDefecto = DEFAULT_PROD_WS_URL),
    LOCAL_LAN(etiqueta = "Red local (WS)", urlDefecto = DEFAULT_LOCAL_WS_URL),
}

/** Estado observable de la conexión WebSocket multijugador. */
sealed interface EstadoConexionWebSocket {
    data object Desconectado : EstadoConexionWebSocket
    data class Conectando(val url: String) : EstadoConexionWebSocket
    data class Conectado(val url: String) : EstadoConexionWebSocket
    data class Reconectando(val intento: Int, val retrasoMs: Long) : EstadoConexionWebSocket
    data class Error(val mensaje: String) : EstadoConexionWebSocket
}

/** Política de reconexión automática con retroceso exponencial (exponential backoff). */
data class PoliticaReconexion(
    val retrasoInicialMs: Long = 1_000L,
    val retrasoMaximoMs: Long = 30_000L,
    val factorMultiplicador: Double = 2.0,
    val maxIntentos: Int = 8,
) {
    init {
        require(retrasoInicialMs > 0L) { "retrasoInicialMs debe ser positivo" }
        require(retrasoMaximoMs >= retrasoInicialMs) { "retrasoMaximoMs debe ser >= retrasoInicialMs" }
        require(factorMultiplicador >= 1.0) { "factorMultiplicador debe ser >= 1.0" }
        require(maxIntentos >= 0) { "maxIntentos no puede ser negativo" }
    }

    /** Calcula la espera en milisegundos para [intento] (1-based), acotada a [retrasoMaximoMs]. */
    fun calcularRetrasoMs(intento: Int): Long {
        require(intento >= 1) { "intento debe ser >= 1" }
        val exponencial = retrasoInicialMs * factorMultiplicador.pow((intento - 1).toDouble())
        return min(exponencial.toLong(), retrasoMaximoMs)
    }
}

/** Conexión WebSocket mínima para desacoplar [BarcoWebSocketClient] de OkHttp en tests. */
interface WebSocketHandle {
    fun send(text: String): Boolean
    fun close(code: Int, reason: String?): Boolean
    fun cancel()
}

/** Callbacks de ciclo de vida de una conexión WebSocket subyacente. */
interface WebSocketCallbacks {
    fun onOpen(handle: WebSocketHandle)
    fun onMessage(handle: WebSocketHandle, text: String)
    fun onClosed(handle: WebSocketHandle, code: Int, reason: String)
    fun onFailure(handle: WebSocketHandle, message: String)
}

/** Fábrica de conexiones WebSocket (por defecto implementada sobre [OkHttpClient]). */
fun interface WebSocketTransport {
    fun open(url: String, callbacks: WebSocketCallbacks): WebSocketHandle
}

/** Implementación real sobre OkHttp WebSockets con ping periódico keep-alive. */
class OkHttpWebSocketTransport(
    private val client: OkHttpClient = defaultOkHttpClient(),
) : WebSocketTransport {

    override fun open(url: String, callbacks: WebSocketCallbacks): WebSocketHandle {
        val request = Request.Builder().url(url).build()
        lateinit var handle: WebSocketHandle

        val webSocket = client.newWebSocket(
            request,
            object : WebSocketListener() {
                override fun onOpen(webSocket: WebSocket, response: Response) {
                    callbacks.onOpen(handle)
                }

                override fun onMessage(webSocket: WebSocket, text: String) {
                    callbacks.onMessage(handle, text)
                }

                override fun onClosed(webSocket: WebSocket, code: Int, reason: String) {
                    callbacks.onClosed(handle, code, reason)
                }

                override fun onFailure(webSocket: WebSocket, t: Throwable, response: Response?) {
                    callbacks.onFailure(handle, t.message ?: "Error de conexión WebSocket")
                }
            },
        )

        handle = object : WebSocketHandle {
            override fun send(text: String): Boolean = webSocket.send(text)
            override fun close(code: Int, reason: String?): Boolean = webSocket.close(code, reason)
            override fun cancel() = webSocket.cancel()
        }
        return handle
    }

    companion object {
        fun defaultOkHttpClient(): OkHttpClient = OkHttpClient.Builder()
            .pingInterval(20, TimeUnit.SECONDS)
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(0, TimeUnit.MILLISECONDS)
            .build()
    }
}

/**
 * Cliente WebSocket en tiempo real para salas multijugador de El Barco.
 *
 * - Gestiona el ciclo de vida mediante Coroutines, [StateFlow] y [SharedFlow].
 * - Aplica reconexión automática con exponential backoff ([PoliticaReconexion]) ante caídas
 *   de red y reenvía automáticamente [ReconectarPayload] si existe sesión activa.
 * - Encola comandos iniciales enviados durante el handshake (`Conectando`) y los despacha
 *   al abrirse el socket.
 */
class BarcoWebSocketClient(
    private val transport: WebSocketTransport = OkHttpWebSocketTransport(),
    private val politicaReconexion: PoliticaReconexion = PoliticaReconexion(),
    dispatcher: CoroutineDispatcher = Dispatchers.IO,
) {
    private val scope = CoroutineScope(SupervisorJob() + dispatcher)
    private val lock = Any()

    private val _estadoConexion = MutableStateFlow<EstadoConexionWebSocket>(EstadoConexionWebSocket.Desconectado)
    val estadoConexion: StateFlow<EstadoConexionWebSocket> = _estadoConexion.asStateFlow()

    private val _ultimoEstadoSala = MutableStateFlow<EstadoSalaPayload?>(null)
    val ultimoEstadoSala: StateFlow<EstadoSalaPayload?> = _ultimoEstadoSala.asStateFlow()

    private val _sesionActiva = MutableStateFlow<SesionSalaPayload?>(null)
    val sesionActiva: StateFlow<SesionSalaPayload?> = _sesionActiva.asStateFlow()

    private val _eventos = MutableSharedFlow<EventoRedBarco>(extraBufferCapacity = EVENT_BUFFER)
    val eventos: SharedFlow<EventoRedBarco> = _eventos.asSharedFlow()

    private var urlActual: String? = null
    private var socketActivo: WebSocketHandle? = null
    private var desconexionManual: Boolean = false
    private var intentosReconexion: Int = 0
    private var jobReconexion: Job? = null
    private val colaPendientes: ArrayDeque<String> = ArrayDeque()

    /** Abre una conexión WebSocket hacia [url] (por defecto producción [DEFAULT_PROD_WS_URL]). */
    fun conectar(url: String = DEFAULT_PROD_WS_URL) {
        val urlLimpia = url.trim()
        require(urlLimpia.isNotEmpty()) { "La URL del servidor WebSocket no puede estar vacía" }

        synchronized(lock) {
            jobReconexion?.cancel()
            jobReconexion = null
            socketActivo?.cancel()
            socketActivo = null
            desconexionManual = false
            intentosReconexion = 0
            urlActual = urlLimpia
            abrirConexionLocked(urlLimpia, esReconexion = false)
        }
    }

    /** Cierra voluntariamente la conexión y desactiva cualquier reconexión pendiente. */
    fun desconectar() {
        synchronized(lock) {
            desconexionManual = true
            jobReconexion?.cancel()
            jobReconexion = null
            colaPendientes.clear()
            socketActivo?.close(NORMAL_CLOSURE_CODE, "Desconexión solicitada por el cliente")
            socketActivo = null
            intentosReconexion = 0
            _sesionActiva.value = null
            _ultimoEstadoSala.value = null
            _estadoConexion.value = EstadoConexionWebSocket.Desconectado
        }
    }

    /** Envía la solicitud de creación de sala para [nombre] como host. */
    fun crearSala(nombre: String): Boolean = enviarTipado(
        tipo = SocketMessageType.CREAR_SALA,
        payload = CrearSalaPayload(nombreHost = nombre.trim()),
        serializer = CrearSalaPayload.serializer(),
    )

    /** Envía la solicitud para unirse a [codigo] (4 letras) con [nombre]. */
    fun unirseASala(codigo: String, nombre: String): Boolean = enviarTipado(
        tipo = SocketMessageType.UNIRSE_SALA,
        payload = UnirseSalaPayload(
            codigoSala = codigo.trim().uppercase(),
            nombreJugador = nombre.trim(),
        ),
        serializer = UnirseSalaPayload.serializer(),
    )

    /** Solicita retomar una sesión existente tras reconexión. */
    fun reconectar(codigoSala: String, jugadorId: String, sessionToken: String): Boolean = enviarTipado(
        tipo = SocketMessageType.RECONECTAR,
        payload = ReconectarPayload(
            codigoSala = codigoSala.trim().uppercase(),
            jugadorId = jugadorId,
            sessionToken = sessionToken,
        ),
        serializer = ReconectarPayload.serializer(),
    )

    /** Solicita iniciar la partida desde el lobby remoto (host). */
    fun iniciarPartidaRemota(): Boolean = enviarTipado(
        tipo = SocketMessageType.INICIAR_PARTIDA,
        payload = AccionVaciaPayload(),
        serializer = AccionVaciaPayload.serializer(),
    )

    /** Solicita destapar la siguiente carta de la pirámide en la sala remota. */
    fun destaparSiguienteCartaPiramide(): Boolean = enviarTipado(
        tipo = SocketMessageType.DESTAPAR_CARTA_PIRAMIDE,
        payload = AccionVaciaPayload(),
        serializer = AccionVaciaPayload.serializer(),
    )

    /** Envía el descarte de cartas del jugador conectado. */
    fun descartarCartasJugador(jugadorId: String, idsCartas: List<String>): Boolean = enviarTipado(
        tipo = SocketMessageType.DESCARTAR_CARTAS,
        payload = DescartarCartasPayload(jugadorId = jugadorId, idsCartas = idsCartas),
        serializer = DescartarCartasPayload.serializer(),
    )

    /** Envía el reparto de tragos pendientes hacia otros jugadores de la sala. */
    fun repartirTragos(origenJugadorId: String, asignaciones: Map<String, Int>): Boolean = enviarTipado(
        tipo = SocketMessageType.REPARTIR_TRAGOS,
        payload = RepartirTragosPayload(origenJugadorId = origenJugadorId, asignaciones = asignaciones),
        serializer = RepartirTragosPayload.serializer(),
    )

    /** Solicita extraer la carta del duelo de desempate para [jugadorId]. */
    fun sacarCartaDesempate(jugadorId: String): Boolean = enviarTipado(
        tipo = SocketMessageType.SACAR_CARTA_DESEMPATE,
        payload = SacarCartaDesempatePayload(jugadorId = jugadorId),
        serializer = SacarCartaDesempatePayload.serializer(),
    )

    /** Confirma la finalización del duelo de desempate resuelto para continuar la partida. */
    fun confirmarFinDesempate(): Boolean = enviarTipado(
        tipo = SocketMessageType.CONFIRMAR_FIN_DESEMPATE,
        payload = ConfirmarFinDesempatePayload(),
        serializer = ConfirmarFinDesempatePayload.serializer(),
    )

    /** Envía la respuesta del paso [paso] (1..4) en la fase del Barco. */
    fun responderPasoBarco(
        paso: Int,
        eleccionBooleana: Boolean? = null,
        eleccionPalo: Palo? = null,
    ): Boolean = enviarTipado(
        tipo = SocketMessageType.RESPONDER_BARCO,
        payload = ResponderBarcoPayload(
            paso = paso,
            eleccionBooleana = eleccionBooleana,
            eleccionPalo = eleccionPalo?.name,
        ),
        serializer = ResponderBarcoPayload.serializer(),
    )

    /** Libera coroutines y cierra cualquier socket abierto al destruir el ViewModel. */
    fun cerrar() {
        desconectar()
        scope.cancel()
    }

    private fun <T> enviarTipado(
        tipo: String,
        payload: T,
        serializer: KSerializer<T>,
    ): Boolean {
        val trama = codificarMensajeSocket(tipo = tipo, payload = payload, payloadSerializer = serializer)
        synchronized(lock) {
            val conectado = _estadoConexion.value is EstadoConexionWebSocket.Conectado
            val socket = socketActivo
            return if (conectado && socket != null) {
                socket.send(trama)
            } else if (!desconexionManual && urlActual != null) {
                colaPendientes.addLast(trama)
                true
            } else {
                false
            }
        }
    }

    private fun abrirConexionLocked(url: String, esReconexion: Boolean) {
        if (!esReconexion) {
            _estadoConexion.value = EstadoConexionWebSocket.Conectando(url)
        }
        val callbacks = object : WebSocketCallbacks {
            override fun onOpen(handle: WebSocketHandle) {
                manejarApertura(handle, url, esReconexion)
            }

            override fun onMessage(handle: WebSocketHandle, text: String) {
                manejarMensaje(handle, text)
            }

            override fun onClosed(handle: WebSocketHandle, code: Int, reason: String) {
                manejarCierre(handle, code, reason)
            }

            override fun onFailure(handle: WebSocketHandle, message: String) {
                manejarFallo(handle, message)
            }
        }
        socketActivo = transport.open(url, callbacks)
    }

    private fun manejarApertura(handle: WebSocketHandle, url: String, esReconexion: Boolean) {
        val mensajesAEnviar = mutableListOf<String>()
        synchronized(lock) {
            if (handle !== socketActivo || desconexionManual) return
            intentosReconexion = 0
            _estadoConexion.value = EstadoConexionWebSocket.Conectado(url)

            if (esReconexion) {
                _sesionActiva.value?.let { sesion ->
                    mensajesAEnviar += codificarMensajeSocket(
                        tipo = SocketMessageType.RECONECTAR,
                        payload = ReconectarPayload(
                            codigoSala = sesion.codigoSala,
                            jugadorId = sesion.jugadorId,
                            sessionToken = sesion.sessionToken,
                        ),
                        payloadSerializer = ReconectarPayload.serializer(),
                    )
                }
            }
            while (colaPendientes.isNotEmpty()) {
                mensajesAEnviar += colaPendientes.removeFirst()
            }
        }
        mensajesAEnviar.forEach { handle.send(it) }
    }

    private fun manejarMensaje(handle: WebSocketHandle, texto: String) {
        synchronized(lock) {
            if (handle !== socketActivo) return
        }
        val evento = decodificarEventoSocket(texto)
        when (evento) {
            is EventoRedBarco.SesionConfirmada -> {
                _sesionActiva.value = evento.payload
            }

            is EventoRedBarco.EstadoSalaActualizado -> {
                _ultimoEstadoSala.value = evento.payload
                val miId = evento.payload.miJugadorId
                val token = evento.payload.sessionToken
                if (miId != null && token != null) {
                    _sesionActiva.value = SesionSalaPayload(
                        codigoSala = evento.payload.codigoSala,
                        jugadorId = miId,
                        sessionToken = token,
                    )
                }
            }

            is EventoRedBarco.ErrorServidor,
            is EventoRedBarco.ErrorProtocolo,
            -> Unit
        }
        _eventos.tryEmit(evento)
    }

    private fun manejarCierre(handle: WebSocketHandle, code: Int, reason: String) {
        synchronized(lock) {
            if (handle !== socketActivo) return
            socketActivo = null
            if (desconexionManual || code == NORMAL_CLOSURE_CODE) {
                _estadoConexion.value = EstadoConexionWebSocket.Desconectado
            } else {
                programarReconexionLocked(reason.ifBlank { "Conexión cerrada ($code)" })
            }
        }
    }

    private fun manejarFallo(handle: WebSocketHandle, message: String) {
        synchronized(lock) {
            if (handle !== socketActivo) return
            socketActivo = null
            if (desconexionManual) {
                _estadoConexion.value = EstadoConexionWebSocket.Desconectado
            } else {
                programarReconexionLocked(message)
            }
        }
    }

    private fun programarReconexionLocked(motivo: String) {
        val url = urlActual
        if (url == null || intentosReconexion >= politicaReconexion.maxIntentos) {
            _estadoConexion.value = EstadoConexionWebSocket.Error(motivo)
            return
        }

        intentosReconexion += 1
        val intentoActual = intentosReconexion
        val retrasoMs = politicaReconexion.calcularRetrasoMs(intentoActual)
        _estadoConexion.value = EstadoConexionWebSocket.Reconectando(
            intento = intentoActual,
            retrasoMs = retrasoMs,
        )

        jobReconexion?.cancel()
        jobReconexion = scope.launch {
            delay(retrasoMs)
            synchronized(lock) {
                if (!desconexionManual && urlActual == url) {
                    abrirConexionLocked(url, esReconexion = true)
                }
            }
        }
    }

    private companion object {
        const val NORMAL_CLOSURE_CODE = 1000
        const val EVENT_BUFFER = 32
    }
}
