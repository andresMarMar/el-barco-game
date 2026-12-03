package com.example.previa.games.barco.presentation

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.previa.core.model.ConfiguracionReparto
import com.example.previa.core.model.ModoReparto
import com.example.previa.core.model.Palo
import com.example.previa.core.network.BarcoWebSocketClient
import com.example.previa.core.network.EstadoConexionWebSocket
import com.example.previa.core.network.InfoSalaRemota
import com.example.previa.core.network.model.EventoRedBarco
import com.example.previa.core.network.toEstadoBarco
import com.example.previa.core.network.toInfoSalaRemota
import com.example.previa.games.barco.domain.BarcoAccion
import com.example.previa.games.barco.domain.BarcoEngine
import com.example.previa.games.barco.domain.EstadoBarco
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.channels.BufferOverflow
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

/**
 * ViewModel de El Barco con doble fuente de datos:
 * - [ModoFuentePartida.LOCAL]: ejecuta el reductor puro [BarcoEngine] en memoria.
 * - [ModoFuentePartida.REMOTO_SALA]: sincroniza el estado con una sala multijugador vía [BarcoWebSocketClient].
 *
 * Expone [uiState] (`StateFlow`) y [eventos] (`SharedFlow`, un solo consumo) sin lanzar excepciones
 * de reglas hacia la UI.
 */
class BarcoViewModel(
    private val engine: BarcoEngine = BarcoEngine(),
    private val webSocketClientInyectado: BarcoWebSocketClient? = null,
    private val scopeRedExterno: CoroutineScope? = null,
) : ViewModel() {

    private val _uiState = MutableStateFlow(BarcoUiState())
    val uiState: StateFlow<BarcoUiState> = _uiState.asStateFlow()

    private val _eventos = MutableSharedFlow<BarcoUiEvent>(
        extraBufferCapacity = EVENT_BUFFER,
        onBufferOverflow = BufferOverflow.DROP_OLDEST,
    )
    val eventos: SharedFlow<BarcoUiEvent> = _eventos.asSharedFlow()

    private var webSocketClientInterno: BarcoWebSocketClient? = null
    private var jobEstadoConexion: Job? = null
    private var jobEventosRed: Job? = null
    private var miJugadorRemotoId: String? = null

    // ────────────────────────── Modo multijugador remoto ──────────────────────

    /** Conecta al servidor WebSocket en [url] y crea una sala nueva con [nombreHost]. */
    fun conectarYCrearSala(url: String, nombreHost: String) {
        val nombreLimpio = nombreHost.trim()
        if (nombreLimpio.isEmpty()) {
            notificarError("Escribe tu nombre para crear la sala")
            return
        }
        val cliente = activarModoRemoto(url) ?: return
        cliente.crearSala(nombreLimpio)
    }

    /** Conecta al servidor WebSocket en [url] y solicita unirse a la sala [codigoSala]. */
    fun conectarYUnirseASala(url: String, codigoSala: String, nombreJugador: String) {
        val codigoLimpio = codigoSala.trim().uppercase()
        val nombreLimpio = nombreJugador.trim()
        if (codigoLimpio.length != 4 || !codigoLimpio.all { it in 'A'..'Z' }) {
            notificarError("El código de sala debe tener exactamente 4 letras")
            return
        }
        if (nombreLimpio.isEmpty()) {
            notificarError("Escribe tu nombre para unirte a la sala")
            return
        }
        val cliente = activarModoRemoto(url) ?: return
        cliente.unirseASala(codigoLimpio, nombreLimpio)
    }

    /** Inicia la partida desde el lobby remoto (solo si el cliente tiene permiso). */
    fun iniciarPartidaRemota() {
        val actual = _uiState.value
        if (!actual.esModoRemoto) return
        if (!actual.puedeAccionarRemoto) {
            notificarError(MENSAJE_SIN_PERMISO)
            return
        }
        enviarPorSocket { it.iniciarPartidaRemota() }
    }

    /** Desconecta la sala remota y devuelve el ViewModel al modo local en memoria. */
    fun volverAModoLocal() {
        detenerEscuchaRemota()
        clienteWebSocketActivo()?.desconectar()
        miJugadorRemotoId = null
        _uiState.update {
            it.copy(
                estadoJuego = EstadoBarco.inicial(),
                modoFuente = ModoFuentePartida.LOCAL,
                estadoConexion = EstadoConexionWebSocket.Desconectado,
                infoSalaRemota = null,
                mensajeError = null,
            )
        }
    }

    // ──────────────────────────── Acciones de partida ────────────────────────

    fun iniciarPartida(configuracion: ConfiguracionReparto, nombresJugadores: List<String>) {
        if (_uiState.value.esModoRemoto) {
            volverAModoLocal()
        }
        despacharLocal(BarcoAccion.IniciarPartida(configuracion, nombresJugadores))
    }

    /**
     * Variante que construye la [ConfiguracionReparto] a partir de los nombres (un jugador por
     * nombre), de modo que una combinación inválida (p. ej. 7 jugadores con 1 mazo) se informa
     * como error en lugar de lanzar excepción.
     */
    fun iniciarPartida(modo: ModoReparto, cartasPorJugador: Int, nombresJugadores: List<String>) {
        val configuracion = try {
            ConfiguracionReparto(nombresJugadores.size, cartasPorJugador, modo)
        } catch (e: IllegalArgumentException) {
            notificarError(mensajeDe(e))
            return
        }
        iniciarPartida(configuracion, nombresJugadores)
    }

    fun destaparSiguienteCartaPiramide() {
        if (_uiState.value.esModoRemoto) {
            if (!_uiState.value.puedeAccionarRemoto) {
                notificarError(MENSAJE_SIN_PERMISO)
                return
            }
            enviarPorSocket { it.destaparSiguienteCartaPiramide() }
        } else {
            despacharLocal(BarcoAccion.DestaparSiguienteCartaPiramide)
        }
    }

    fun descartarCartasJugador(jugadorId: String, idsCartas: List<String>) {
        if (_uiState.value.esModoRemoto) {
            if (!_uiState.value.puedeAccionarRemoto) {
                notificarError(MENSAJE_SIN_PERMISO)
                return
            }
            enviarPorSocket { it.descartarCartasJugador(jugadorId, idsCartas) }
        } else {
            despacharLocal(BarcoAccion.DescartarCartasJugador(jugadorId, idsCartas))
        }
    }

    fun repartirTragos(origenJugadorId: String, asignaciones: Map<String, Int>) {
        if (_uiState.value.esModoRemoto) {
            if (!_uiState.value.puedeAccionarRemoto) {
                notificarError(MENSAJE_SIN_PERMISO)
                return
            }
            enviarPorSocket { it.repartirTragos(origenJugadorId, asignaciones) }
        } else {
            despacharLocal(BarcoAccion.RepartirTragos(origenJugadorId, asignaciones))
        }
    }

    fun resolverDesempate() {
        if (_uiState.value.esModoRemoto) {
            notificarError("En sala remota cada contendiente debe sacar su propia carta")
        } else {
            despacharLocal(BarcoAccion.ResolverDesempate)
        }
    }

    fun sacarCartaDesempate(jugadorId: String) {
        if (_uiState.value.esModoRemoto) {
            if (!_uiState.value.puedeSacarDesempateRemoto) {
                notificarError("Aún no es tu turno para sacar carta en el desempate")
                return
            }
            val idEfectivo = miJugadorRemotoId ?: jugadorId
            enviarPorSocket { it.sacarCartaDesempate(idEfectivo) }
        } else {
            despacharLocal(BarcoAccion.SacarCartaDesempate(jugadorId))
        }
    }

    fun confirmarFinDesempate() {
        if (_uiState.value.esModoRemoto) {
            if (!_uiState.value.puedeAccionarRemoto) {
                notificarError(MENSAJE_SIN_PERMISO)
                return
            }
            enviarPorSocket { it.confirmarFinDesempate() }
        } else {
            despacharLocal(BarcoAccion.ConfirmarFinDesempate)
        }
    }

    fun responderPaso1(eleccionEsPar: Boolean) {
        if (_uiState.value.esModoRemoto) {
            if (!_uiState.value.puedeAccionarRemoto) {
                notificarError(MENSAJE_SIN_PERMISO)
                return
            }
            enviarPorSocket { it.responderPasoBarco(paso = 1, eleccionBooleana = eleccionEsPar) }
        } else {
            despacharLocal(BarcoAccion.ResponderPaso1(eleccionEsPar))
        }
    }

    fun responderPaso2(eleccionArriba: Boolean) {
        if (_uiState.value.esModoRemoto) {
            if (!_uiState.value.puedeAccionarRemoto) {
                notificarError(MENSAJE_SIN_PERMISO)
                return
            }
            enviarPorSocket { it.responderPasoBarco(paso = 2, eleccionBooleana = eleccionArriba) }
        } else {
            despacharLocal(BarcoAccion.ResponderPaso2(eleccionArriba))
        }
    }

    fun responderPaso3(eleccionDentro: Boolean) {
        if (_uiState.value.esModoRemoto) {
            if (!_uiState.value.puedeAccionarRemoto) {
                notificarError(MENSAJE_SIN_PERMISO)
                return
            }
            enviarPorSocket { it.responderPasoBarco(paso = 3, eleccionBooleana = eleccionDentro) }
        } else {
            despacharLocal(BarcoAccion.ResponderPaso3(eleccionDentro))
        }
    }

    fun responderPaso4(eleccionPalo: Palo) {
        if (_uiState.value.esModoRemoto) {
            if (!_uiState.value.puedeAccionarRemoto) {
                notificarError(MENSAJE_SIN_PERMISO)
                return
            }
            enviarPorSocket { it.responderPasoBarco(paso = 4, eleccionPalo = eleccionPalo) }
        } else {
            despacharLocal(BarcoAccion.ResponderPaso4(eleccionPalo))
        }
    }

    /** Descarta el mensaje de error actual sin tocar el estado del juego. */
    fun limpiarError() {
        _uiState.update { if (it.mensajeError == null) it else it.copy(mensajeError = null) }
    }

    override fun onCleared() {
        detenerEscuchaRemota()
        webSocketClientInterno?.cerrar()
        webSocketClientInterno = null
        super.onCleared()
    }

    // ─────────────────────────── Soporte interno ─────────────────────────────

    private fun activarModoRemoto(url: String): BarcoWebSocketClient? {
        val urlLimpia = url.trim()
        if (urlLimpia.isEmpty()) {
            notificarError("Indica una URL de servidor WebSocket válida")
            return null
        }

        val cliente = obtenerOCrearClienteWebSocket()
        miJugadorRemotoId = null
        _uiState.update {
            it.copy(
                estadoJuego = EstadoBarco.inicial(),
                modoFuente = ModoFuentePartida.REMOTO_SALA,
                infoSalaRemota = null,
                mensajeError = null,
            )
        }
        iniciarEscuchaRemota(cliente)
        return try {
            cliente.conectar(urlLimpia)
            cliente
        } catch (e: IllegalArgumentException) {
            notificarError(mensajeDe(e))
            null
        }
    }

    private fun obtenerOCrearClienteWebSocket(): BarcoWebSocketClient =
        webSocketClientInyectado ?: webSocketClientInterno ?: BarcoWebSocketClient().also {
            webSocketClientInterno = it
        }

    private fun clienteWebSocketActivo(): BarcoWebSocketClient? =
        webSocketClientInyectado ?: webSocketClientInterno

    private fun iniciarEscuchaRemota(cliente: BarcoWebSocketClient) {
        detenerEscuchaRemota()
        val scope = scopeRedExterno ?: viewModelScope

        jobEstadoConexion = scope.launch {
            cliente.estadoConexion.collect { conexion ->
                _uiState.update { actual ->
                    if (!actual.esModoRemoto) actual else actual.copy(estadoConexion = conexion)
                }
                if (conexion is EstadoConexionWebSocket.Error) {
                    notificarError(conexion.mensaje)
                }
            }
        }

        jobEventosRed = scope.launch {
            cliente.eventos.collect { evento ->
                when (evento) {
                    is EventoRedBarco.SesionConfirmada -> {
                        miJugadorRemotoId = evento.payload.jugadorId
                        _uiState.update { actual ->
                            val infoActual = actual.infoSalaRemota ?: InfoSalaRemota(
                                codigoSala = evento.payload.codigoSala,
                                miJugadorId = evento.payload.jugadorId,
                            )
                            actual.copy(
                                infoSalaRemota = infoActual.copy(
                                    codigoSala = evento.payload.codigoSala,
                                    miJugadorId = evento.payload.jugadorId,
                                ),
                                mensajeError = null,
                            )
                        }
                    }

                    is EventoRedBarco.EstadoSalaActualizado -> {
                        val payload = evento.payload
                        val jugadorLocal = payload.miJugadorId ?: miJugadorRemotoId
                        if (payload.miJugadorId != null) {
                            miJugadorRemotoId = payload.miJugadorId
                        }
                        val estadoMapeado = payload.toEstadoBarco(jugadorLocalIdFallback = jugadorLocal)
                        val infoRemota = payload.toInfoSalaRemota(jugadorLocalIdFallback = jugadorLocal)
                        _uiState.update { actual ->
                            actual.copy(
                                estadoJuego = estadoMapeado,
                                infoSalaRemota = infoRemota,
                                mensajeError = null,
                            )
                        }
                    }

                    is EventoRedBarco.ErrorServidor -> {
                        notificarError("${evento.payload.codigo}: ${evento.payload.mensaje}")
                    }

                    is EventoRedBarco.ErrorProtocolo -> {
                        notificarError(evento.detalle)
                    }
                }
            }
        }
    }

    private fun detenerEscuchaRemota() {
        jobEstadoConexion?.cancel()
        jobEstadoConexion = null
        jobEventosRed?.cancel()
        jobEventosRed = null
    }

    private fun enviarPorSocket(envio: (BarcoWebSocketClient) -> Boolean) {
        val cliente = clienteWebSocketActivo()
        if (cliente == null || !envio(cliente)) {
            notificarError("No hay conexión activa con la sala remota")
        }
    }

    private fun despacharLocal(accion: BarcoAccion) {
        var error: String? = null
        _uiState.update { actual ->
            error = null
            try {
                actual.copy(estadoJuego = engine.reducir(actual.estadoJuego, accion), mensajeError = null)
            } catch (e: IllegalStateException) {
                error = mensajeDe(e)
                actual.copy(mensajeError = error)
            } catch (e: IllegalArgumentException) {
                error = mensajeDe(e)
                actual.copy(mensajeError = error)
            }
        }
        error?.let { _eventos.tryEmit(BarcoUiEvent.MostrarSnackbar(it)) }
    }

    private fun notificarError(mensaje: String) {
        _uiState.update { it.copy(mensajeError = mensaje) }
        _eventos.tryEmit(BarcoUiEvent.MostrarSnackbar(mensaje))
    }

    private fun mensajeDe(e: RuntimeException): String = e.message ?: MENSAJE_POR_DEFECTO

    private companion object {
        const val EVENT_BUFFER = 8
        const val MENSAJE_POR_DEFECTO = "Acción no válida"
        const val MENSAJE_SIN_PERMISO = "Espera tu turno para realizar esta acción"
    }
}
