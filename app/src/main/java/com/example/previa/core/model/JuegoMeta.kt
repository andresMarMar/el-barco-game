package com.example.previa.core.model

/** Metadatos de un juego para mostrarlo en el Hub y navegar hacia él. */
data class JuegoMeta(
    val id: String,
    val titulo: String,
    val descripcion: String,
    val minJugadores: Int,
    val maxJugadores: Int,
    val rutaNavegacion: String,
) {
    init {
        require(id.isNotBlank()) { "El id del juego no puede estar vacío" }
        require(minJugadores >= 1) { "minJugadores debe ser >= 1: $minJugadores" }
        require(maxJugadores >= minJugadores) {
            "maxJugadores ($maxJugadores) debe ser >= minJugadores ($minJugadores)"
        }
        require(rutaNavegacion.isNotBlank()) { "La ruta de navegación no puede estar vacía" }
    }

    fun admiteJugadores(cantidad: Int): Boolean = cantidad in minJugadores..maxJugadores
}
