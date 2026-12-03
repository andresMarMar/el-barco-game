package com.example.previa.core.model

/**
 * Carta de la baraja española de 40 cartas.
 *
 * Valores válidos de [numero]: 1..7, 10 (Sota), 11 (Caballo) y 12 (Rey).
 */
data class Carta(
    val id: String,
    val numero: Int,
    val palo: Palo,
) {
    init {
        require(id.isNotBlank()) { "El id de la carta no puede estar vacío" }
        require(numero in NUMEROS_VALIDOS) {
            "Número de carta inválido: $numero (válidos: $NUMEROS_VALIDOS)"
        }
    }

    /** `true` si el valor numérico de la carta es par (Sota=10 y Rey=12 son pares; Caballo=11 impar). */
    val esPar: Boolean get() = numero % 2 == 0

    /** `true` para Sota (10), Caballo (11) y Rey (12). */
    val esFigura: Boolean get() = numero in FIGURAS

    /** Nombre de la carta sin palo: "As", "2".."7", "Sota", "Caballo" o "Rey". */
    val nombreValor: String
        get() = when (numero) {
            1 -> "As"
            10 -> "Sota"
            11 -> "Caballo"
            12 -> "Rey"
            else -> numero.toString()
        }

    /** Nombre legible, p. ej. "5 de Copas" o "Rey de Oros". */
    val nombreLegible: String get() = "$nombreValor de ${palo.nombreUi}"

    companion object {
        val NUMEROS_VALIDOS: List<Int> = listOf(1, 2, 3, 4, 5, 6, 7, 10, 11, 12)
        val FIGURAS: Set<Int> = setOf(10, 11, 12)
    }
}
