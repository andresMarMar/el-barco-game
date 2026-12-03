package com.example.previa.core.model

import com.example.previa.R

/** Valor centinela devuelto cuando no existe un recurso drawable específico para una carta. */
const val DRAWABLE_CARTA_NO_DISPONIBLE: Int = 0

/**
 * Resuelve el recurso gráfico (`R.drawable.carta_<palo>_<numero>`) correspondiente a esta [Carta]
 * de la baraja española clásica de 40 cartas (1..7, 10 Sota, 11 Caballo, 12 Rey).
 *
 * Devuelve [DRAWABLE_CARTA_NO_DISPONIBLE] (`0`) si no existe asset para esa combinación.
 */
fun Carta.obtenerDrawableRes(): Int = obtenerDrawableResCarta(palo = palo, numero = numero)

/** Nombre de recurso esperado en `res/drawable/` para esta carta (p. ej. `carta_oros_12`). */
fun Carta.obtenerNombreDrawable(): String = "carta_${palo.name.lowercase()}_$numero"

/** Resuelve el `R.drawable` de la baraja española por [palo] y [numero]. */
fun obtenerDrawableResCarta(palo: Palo, numero: Int): Int = when (palo) {
    Palo.OROS -> when (numero) {
        1 -> R.drawable.carta_oros_1
        2 -> R.drawable.carta_oros_2
        3 -> R.drawable.carta_oros_3
        4 -> R.drawable.carta_oros_4
        5 -> R.drawable.carta_oros_5
        6 -> R.drawable.carta_oros_6
        7 -> R.drawable.carta_oros_7
        10 -> R.drawable.carta_oros_10
        11 -> R.drawable.carta_oros_11
        12 -> R.drawable.carta_oros_12
        else -> DRAWABLE_CARTA_NO_DISPONIBLE
    }

    Palo.COPAS -> when (numero) {
        1 -> R.drawable.carta_copas_1
        2 -> R.drawable.carta_copas_2
        3 -> R.drawable.carta_copas_3
        4 -> R.drawable.carta_copas_4
        5 -> R.drawable.carta_copas_5
        6 -> R.drawable.carta_copas_6
        7 -> R.drawable.carta_copas_7
        10 -> R.drawable.carta_copas_10
        11 -> R.drawable.carta_copas_11
        12 -> R.drawable.carta_copas_12
        else -> DRAWABLE_CARTA_NO_DISPONIBLE
    }

    Palo.ESPADAS -> when (numero) {
        1 -> R.drawable.carta_espadas_1
        2 -> R.drawable.carta_espadas_2
        3 -> R.drawable.carta_espadas_3
        4 -> R.drawable.carta_espadas_4
        5 -> R.drawable.carta_espadas_5
        6 -> R.drawable.carta_espadas_6
        7 -> R.drawable.carta_espadas_7
        10 -> R.drawable.carta_espadas_10
        11 -> R.drawable.carta_espadas_11
        12 -> R.drawable.carta_espadas_12
        else -> DRAWABLE_CARTA_NO_DISPONIBLE
    }

    Palo.BASTOS -> when (numero) {
        1 -> R.drawable.carta_bastos_1
        2 -> R.drawable.carta_bastos_2
        3 -> R.drawable.carta_bastos_3
        4 -> R.drawable.carta_bastos_4
        5 -> R.drawable.carta_bastos_5
        6 -> R.drawable.carta_bastos_6
        7 -> R.drawable.carta_bastos_7
        10 -> R.drawable.carta_bastos_10
        11 -> R.drawable.carta_bastos_11
        12 -> R.drawable.carta_bastos_12
        else -> DRAWABLE_CARTA_NO_DISPONIBLE
    }
}
