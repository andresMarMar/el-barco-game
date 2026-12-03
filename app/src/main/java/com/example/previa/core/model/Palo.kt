package com.example.previa.core.model

/**
 * Palos de la baraja española.
 *
 * [colorArgb] es un color ARGB (0xAARRGGBB) almacenado como [Long] para mantener
 * este módulo en Kotlin puro; la capa UI lo convierte a `Color(colorArgb)` de Compose.
 */
enum class Palo(
    val nombreUi: String,
    val colorArgb: Long,
) {
    BASTOS(nombreUi = "Bastos", colorArgb = 0xFF2E7D32),
    COPAS(nombreUi = "Copas", colorArgb = 0xFFC62828),
    ESPADAS(nombreUi = "Espadas", colorArgb = 0xFF1565C0),
    OROS(nombreUi = "Oros", colorArgb = 0xFFF9A825),
}
