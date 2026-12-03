package com.example.previa.core.model

/** Jugador de una partida. Inmutable: para cambiar la mano se usa [copy] o los helpers. */
data class Jugador(
    val id: String,
    val nombre: String,
    val cartasEnMano: List<Carta> = emptyList(),
) {
    init {
        require(id.isNotBlank()) { "El id del jugador no puede estar vacío" }
        require(nombre.isNotBlank()) { "El nombre del jugador no puede estar vacío" }
    }

    val numeroCartas: Int get() = cartasEnMano.size

    fun conCartas(cartas: List<Carta>): Jugador = copy(cartasEnMano = cartas)

    /** Devuelve el jugador sin la carta con el [cartaId] indicado. */
    fun sinCarta(cartaId: String): Jugador =
        copy(cartasEnMano = cartasEnMano.filterNot { it.id == cartaId })
}
