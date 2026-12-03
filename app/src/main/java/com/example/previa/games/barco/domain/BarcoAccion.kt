package com.example.previa.games.barco.domain

import com.example.previa.core.model.ConfiguracionReparto
import com.example.previa.core.model.Palo

/** Acciones que el motor ([BarcoEngine.reducir]) sabe procesar. */
sealed class BarcoAccion {

    /** Crea una partida nueva (válida desde cualquier fase). */
    data class IniciarPartida(
        val configuracion: ConfiguracionReparto,
        val nombresJugadores: List<String>,
    ) : BarcoAccion()

    /**
     * Levanta la siguiente carta de la pirámide. Si ya están todas levantadas y no quedan
     * tragos por repartir, cierra la pirámide y decide el Barco (o el desempate).
     */
    data object DestaparSiguienteCartaPiramide : BarcoAccion()

    /** El jugador echa cartas cuyo valor coincide con la carta de pirámide levantada. */
    data class DescartarCartasJugador(
        val jugadorId: String,
        val idsCartas: List<String>,
    ) : BarcoAccion()

    /** Reparte (dividiendo si quiere) todos los tragos pendientes de [origenJugadorId]. */
    data class RepartirTragos(
        val origenJugadorId: String,
        val asignaciones: Map<String, Int>,
    ) : BarcoAccion()

    /** Cada candidato saca una carta; la más alta (valor y luego palo) va al Barco. */
    data object ResolverDesempate : BarcoAccion()

    /** Extrae una carta para [jugadorId] dentro del duelo de desempate activo. */
    data class SacarCartaDesempate(val jugadorId: String) : BarcoAccion()

    /** Confirma el fin del duelo de desempate resuelto y continúa la partida hacia El Barco. */
    data object ConfirmarFinDesempate : BarcoAccion()

    data class ResponderPaso1(val eleccionEsPar: Boolean) : BarcoAccion()

    data class ResponderPaso2(val eleccionArriba: Boolean) : BarcoAccion()

    data class ResponderPaso3(val eleccionDentro: Boolean) : BarcoAccion()

    data class ResponderPaso4(val eleccionPalo: Palo) : BarcoAccion()
}
