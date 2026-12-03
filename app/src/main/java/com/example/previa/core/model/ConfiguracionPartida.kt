package com.example.previa.core.model

/**
 * Configuración elegida en la pantalla de preparación y consumida por el juego.
 * No se valida aquí: cada juego valida al iniciar (p. ej. `ConfiguracionReparto` en El Barco).
 */
data class ConfiguracionPartida(
    val nombresJugadores: List<String>,
    val modo: ModoReparto,
    val cartasPorJugador: Int,
)
