package com.example.previa.games.barco.presentation

import com.example.previa.core.model.DesempateState
import com.example.previa.core.network.EstadoConexionWebSocket
import com.example.previa.core.network.InfoSalaRemota
import com.example.previa.games.barco.domain.BarcoFase
import com.example.previa.games.barco.domain.EstadoBarco

/** Origen de datos de la partida de El Barco: motor local en memoria o sala remota WebSocket. */
enum class ModoFuentePartida {
    LOCAL,
    REMOTO_SALA,
}

/**
 * Estado continuo de la pantalla de El Barco. Inmutable.
 *
 * @property estadoJuego último [EstadoBarco] válido (producido por el motor local o sincronizado por red).
 * @property mensajeError error de regla o servidor pendiente de mostrar; `null` si no hay ninguno.
 * @property modoFuente indica si la partida corre en modo [ModoFuentePartida.LOCAL] o [ModoFuentePartida.REMOTO_SALA].
 * @property estadoConexion estado actual del socket en modo remoto.
 * @property infoSalaRemota metadatos de la sala remota (código, mano privada y permisos del cliente).
 */
data class BarcoUiState(
    val estadoJuego: EstadoBarco = EstadoBarco.inicial(),
    val mensajeError: String? = null,
    val modoFuente: ModoFuentePartida = ModoFuentePartida.LOCAL,
    val estadoConexion: EstadoConexionWebSocket = EstadoConexionWebSocket.Desconectado,
    val infoSalaRemota: InfoSalaRemota? = null,
) {
    val faseActual: BarcoFase get() = estadoJuego.faseActual

    /** `true` si la partida está conectada a una sala multijugador remota. */
    val esModoRemoto: Boolean get() = modoFuente == ModoFuentePartida.REMOTO_SALA

    /** `true` si el cliente actual tiene permiso para ejecutar acciones generales del turno. */
    val puedeAccionarRemoto: Boolean
        get() = !esModoRemoto || (infoSalaRemota?.permisosCliente?.puedoAccionar == true)

    /** `true` si el cliente actual tiene permiso para pulsar «SACAR CARTA» en el desempate. */
    val puedeSacarDesempateRemoto: Boolean
        get() = !esModoRemoto || (infoSalaRemota?.permisosCliente?.debeSacarDesempate == true)

    /** `true` si la partida está en curso (iniciada y no finalizada). */
    val partidaActiva: Boolean
        get() = faseActual != BarcoFase.SIN_INICIAR && faseActual != BarcoFase.FINALIZADO

    val partidaFinalizada: Boolean get() = faseActual == BarcoFase.FINALIZADO

    /** `true` si algún jugador debe repartir tragos antes de levantar la siguiente carta. */
    val hayTragosPendientes: Boolean get() = estadoJuego.tragosPendientesRepartir > 0

    /** Ids de los jugadores que tienen tragos por repartir. */
    val jugadoresConTragosPendientes: Set<String>
        get() = estadoJuego.tragosPendientesPorJugador.filterValues { it > 0 }.keys

    /** `true` si se puede levantar la siguiente carta (o cerrar la pirámide). */
    val puedeDestapar: Boolean
        get() = faseActual == BarcoFase.PIRAMIDE && !hayTragosPendientes && puedeAccionarRemoto

    /** Estado del duelo de desempate activo si la partida está en [BarcoFase.DESEMPATE]. */
    val desempateActivo: DesempateState? get() = estadoJuego.desempate

    val hayError: Boolean get() = mensajeError != null
}
