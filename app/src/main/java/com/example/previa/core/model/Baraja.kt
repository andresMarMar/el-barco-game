package com.example.previa.core.model

import kotlin.random.Random

/** Resultado inmutable de robar cartas: las cartas robadas y la baraja restante. */
data class ResultadoRobo(
    val cartas: List<Carta>,
    val baraja: Baraja,
)

/**
 * Baraja inmutable. Todas las operaciones son puras y devuelven una nueva instancia.
 *
 * El tope de la baraja es el primer elemento de [cartas].
 */
data class Baraja(
    val cartas: List<Carta>,
) {
    val tamano: Int get() = cartas.size
    val estaVacia: Boolean get() = cartas.isEmpty()

    /** Devuelve una nueva baraja mezclada. Se puede inyectar [random] para tests deterministas. */
    fun barajar(random: Random = Random.Default): Baraja = Baraja(cartas.shuffled(random))

    /**
     * Roba [cantidad] cartas del tope.
     *
     * @throws IllegalArgumentException si [cantidad] es negativa o mayor que [tamano].
     */
    fun robar(cantidad: Int): ResultadoRobo {
        require(cantidad >= 0) { "La cantidad a robar no puede ser negativa: $cantidad" }
        require(cantidad <= cartas.size) {
            "No hay suficientes cartas: pedidas $cantidad, disponibles ${cartas.size}"
        }
        return ResultadoRobo(
            cartas = cartas.take(cantidad),
            baraja = Baraja(cartas.drop(cantidad)),
        )
    }

    companion object {
        /**
         * Crea la baraja ordenada de 40 cartas (4 palos x 10 valores).
         *
         * Con [mazos] > 1 se combinan varios mazos (necesario para partidas grandes);
         * los ids siguen siendo únicos: "COPAS_5" (mazo 1), "COPAS_5_M2" (mazo 2), etc.
         */
        fun crear(mazos: Int = 1): Baraja {
            require(mazos >= 1) { "Debe haber al menos un mazo: $mazos" }
            val cartas = (1..mazos).flatMap { mazo ->
                Palo.entries.flatMap { palo ->
                    Carta.NUMEROS_VALIDOS.map { numero ->
                        val sufijo = if (mazo == 1) "" else "_M$mazo"
                        Carta(id = "${palo.name}_$numero$sufijo", numero = numero, palo = palo)
                    }
                }
            }
            return Baraja(cartas)
        }

        /** Atajo: baraja de 40 cartas ya mezclada. */
        fun crearBarajada(mazos: Int = 1, random: Random = Random.Default): Baraja =
            crear(mazos).barajar(random)
    }
}
