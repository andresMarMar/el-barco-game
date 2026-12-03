package com.example.previa.games.barco.domain

import com.example.previa.core.model.Baraja
import com.example.previa.core.model.Carta
import com.example.previa.core.model.DesempateState
import com.example.previa.core.model.Jugador

/** Motivo por el que se anota un trago en el historial. */
enum class MotivoTrago {
    /** Tragos repartidos al descartar una carta coincidente en la pirámide. */
    REPARTO_PIRAMIDE,

    /** Trago de penalización por perder el duelo de desempate. */
    DESEMPATE,

    /** Fallo en un paso del Barco (reinicia). */
    FALLO_BARCO,

    /** Carta repetida en el paso 3 (bebe pero no reinicia). */
    CARTA_REPETIDA_BARCO,
}

/**
 * Registro de tragos: [origenJugadorId] manda [cantidad] tragos a [destinoJugadorId].
 * El origen es `null` cuando el trago es un castigo del propio juego (fase del Barco).
 */
data class RegistroTrago(
    val origenJugadorId: String?,
    val destinoJugadorId: String,
    val cantidad: Int,
    val motivo: MotivoTrago,
)

/** Carta de desempate sacada por un jugador. */
data class CartaDesempate(
    val jugadorId: String,
    val carta: Carta,
)

/** Resultado de la última respuesta en el Barco (para feedback de la UI). */
enum class ResultadoPasoBarco { ACIERTO, FALLO, REPETIDA }

/** Estado inmutable completo de una partida de El Barco. */
data class EstadoBarco(
    val jugadores: List<Jugador> = emptyList(),
    val barajaRestante: Baraja = Baraja(emptyList()),
    /** Ordenada por levantado: fila 5 (pos. 0..4), fila 4, …, fila 1. */
    val piramide: List<CartaPiramide> = emptyList(),
    /** Índice en [piramide] de la última carta levantada; `-1` si aún no se levantó ninguna. */
    val indiceCartaPiramideActual: Int = -1,
    val faseActual: BarcoFase = BarcoFase.SIN_INICIAR,
    val jugadorEnBarcoId: String? = null,
    /** Historial de todas las cartas que han salido en la fase del Barco. */
    val cartasBarcoReveladas: List<Carta> = emptyList(),
    /** Tragos que cada jugador (id) aún debe repartir tras descartar cartas. */
    val tragosPendientesPorJugador: Map<String, Int> = emptyMap(),
    val historialTragos: List<RegistroTrago> = emptyList(),
    /** Cartas fuera de juego; se rebarajan si el mazo se agota. */
    val descarte: List<Carta> = emptyList(),
    /** Jugadores empatados a cartas que deben sacar carta de desempate. */
    val candidatosDesempate: List<String> = emptyList(),
    /** Cartas sacadas en la última ronda de desempate. */
    val cartasDesempate: List<CartaDesempate> = emptyList(),
    /** Estado interactivo del duelo de desempate activo, o `null` fuera de un duelo. */
    val desempate: DesempateState? = null,
    /** Cartas acertadas en el intento actual del Barco (se vacía al reiniciar). */
    val rachaBarco: List<Carta> = emptyList(),
    /** Tragos de castigo acumulados por el jugador en el Barco. */
    val tragosCastigoBarco: Int = 0,
    val ultimoResultadoBarco: ResultadoPasoBarco? = null,
) {
    /** Total de tragos pendientes de repartir entre todos los jugadores. */
    val tragosPendientesRepartir: Int get() = tragosPendientesPorJugador.values.sum()

    /** Carta de pirámide recién levantada, o `null` si no hay ninguna. */
    val cartaPiramideActual: CartaPiramide?
        get() = piramide.getOrNull(indiceCartaPiramideActual)?.takeIf { it.revelada }

    val jugadorEnBarco: Jugador?
        get() = jugadorEnBarcoId?.let { id -> jugadores.firstOrNull { it.id == id } }

    companion object {
        /** Estado previo al inicio de partida. */
        fun inicial(): EstadoBarco = EstadoBarco()
    }
}
