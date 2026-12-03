package com.example.previa.core.model

/** Estrategia de reparto cuando la baraja no alcanza para todos los jugadores. */
enum class ModoReparto(val nombreUi: String) {
    /** Una sola baraja de 40 cartas; limita el número de jugadores. */
    UN_MAZO("1 mazo (clásico)"),

    /** Combina automáticamente los mazos necesarios; admite 2 a 10 jugadores. */
    MULTIMAZO("Multimazo automático"),
}

/**
 * Configuración de reparto de El Barco. Inmutable y validada en construcción.
 *
 * - [UN_MAZO][ModoReparto.UN_MAZO]: exige `jugadores × cartasPorJugador ≤ 25`
 *   (40 − 15 de la pirámide), es decir, máx. 6 jugadores con 4 cartas y 5 con 5 cartas.
 * - [MULTIMAZO][ModoReparto.MULTIMAZO]: calcula los mazos necesarios para repartir,
 *   montar la pirámide y dejar una reserva para la fase del Barco.
 */
data class ConfiguracionReparto(
    val jugadores: Int,
    val cartasPorJugador: Int,
    val modo: ModoReparto,
) {
    init {
        require(jugadores in MIN_JUGADORES..MAX_JUGADORES) {
            "Jugadores fuera de rango ($MIN_JUGADORES..$MAX_JUGADORES): $jugadores"
        }
        require(cartasPorJugador in CARTAS_PERMITIDAS) {
            "Cartas por jugador inválido (permitidos: $CARTAS_PERMITIDAS): $cartasPorJugador"
        }
        require(modo != ModoReparto.UN_MAZO || cartasRepartidas <= CARTAS_DISPONIBLES_UN_MAZO) {
            "Con 1 mazo el máximo para $cartasPorJugador cartas es " +
                "${maxJugadoresUnMazo(cartasPorJugador)} jugadores (pedidos: $jugadores)"
        }
    }

    /** Total de cartas que se reparten a las manos. */
    val cartasRepartidas: Int get() = jugadores * cartasPorJugador

    /** Número de mazos de 40 cartas que usa esta configuración. */
    val mazos: Int
        get() = when (modo) {
            ModoReparto.UN_MAZO -> 1
            ModoReparto.MULTIMAZO -> mazosNecesarios(jugadores, cartasPorJugador)
        }

    companion object {
        const val MIN_JUGADORES: Int = 2
        const val MAX_JUGADORES: Int = 10
        val CARTAS_PERMITIDAS: List<Int> = listOf(4, 5)

        const val CARTAS_BARAJA: Int = 40
        const val CARTAS_PIRAMIDE: Int = 15

        /** Cartas mínimas que debe quedar en el mazo para la fase del Barco (solo multimazo). */
        const val RESERVA_BARCO: Int = 10

        /** Cartas disponibles para repartir con 1 mazo (40 − pirámide). */
        const val CARTAS_DISPONIBLES_UN_MAZO: Int = CARTAS_BARAJA - CARTAS_PIRAMIDE

        /** Máximo de jugadores con 1 mazo: 6 con 4 cartas, 5 con 5 cartas. */
        fun maxJugadoresUnMazo(cartasPorJugador: Int): Int {
            require(cartasPorJugador in CARTAS_PERMITIDAS) {
                "Cartas por jugador inválido (permitidos: $CARTAS_PERMITIDAS): $cartasPorJugador"
            }
            return minOf(MAX_JUGADORES, CARTAS_DISPONIBLES_UN_MAZO / cartasPorJugador)
        }

        /** Mazos necesarios en modo multimazo: `ceil((15 + jugadores × cartas + reserva) / 40)`. */
        fun mazosNecesarios(jugadores: Int, cartasPorJugador: Int): Int {
            require(jugadores >= 1) { "Jugadores inválidos: $jugadores" }
            require(cartasPorJugador >= 1) { "Cartas por jugador inválidas: $cartasPorJugador" }
            val total = CARTAS_PIRAMIDE + jugadores * cartasPorJugador + RESERVA_BARCO
            return (total + CARTAS_BARAJA - 1) / CARTAS_BARAJA
        }
    }
}
