package com.example.previa.games.barco.domain

import com.example.previa.core.model.Carta

/**
 * Carta de la pirámide.
 *
 * - [fila]: 1 (cima, 1 carta) a 5 (base, 5 cartas).
 * - [posicion]: índice 0-based dentro de la fila (`0 until fila`).
 * - [tragosAsignados]: 1 trago en fila 5, 2 en fila 4, 3 en fila 3, 4 en fila 2 y 5 en fila 1.
 */
data class CartaPiramide(
    val carta: Carta,
    val fila: Int,
    val posicion: Int,
    val revelada: Boolean = false,
    val tragosAsignados: Int = tragosDeFila(fila),
) {
    init {
        require(fila in 1..FILAS) { "Fila fuera de rango (1..$FILAS): $fila" }
        require(posicion in 0 until fila) { "Posición $posicion fuera de rango para la fila $fila" }
        require(tragosAsignados == tragosDeFila(fila)) {
            "La fila $fila vale ${tragosDeFila(fila)} tragos, no $tragosAsignados"
        }
    }

    companion object {
        const val FILAS: Int = 5

        /** Total de cartas de la pirámide (5+4+3+2+1). */
        const val TOTAL_CARTAS: Int = 15

        /** Tragos por carta de una fila: `6 − fila`. */
        fun tragosDeFila(fila: Int): Int {
            require(fila in 1..FILAS) { "Fila fuera de rango (1..$FILAS): $fila" }
            return FILAS + 1 - fila
        }
    }
}
