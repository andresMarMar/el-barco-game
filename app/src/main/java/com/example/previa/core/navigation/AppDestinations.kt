package com.example.previa.core.navigation

/** Nombre del argumento de navegación que identifica el juego. */
const val ARG_JUEGO_ID: String = "juegoId"

/**
 * Destinos de la app. Cada destino expone su [ruta] concreta; los destinos con argumentos
 * exponen además el `PATRON` registrado en el `NavHost`.
 */
sealed interface AppDestination {
    val ruta: String

    /** Catálogo general de juegos. */
    data object Home : AppDestination {
        override val ruta: String = "home"
    }

    /** Selección de jugadores, modo de baraja y cartas por jugador. */
    data class ConfiguracionJugadores(val juegoId: String) : AppDestination {
        override val ruta: String get() = "configuracion/$juegoId"

        companion object {
            const val PATRON: String = "configuracion/{$ARG_JUEGO_ID}"
        }
    }

    /** Contenedor que renderiza la pantalla del juego. */
    data class JuegoHost(val juegoId: String) : AppDestination {
        override val ruta: String get() = "juego/$juegoId"

        companion object {
            const val PATRON: String = "juego/{$ARG_JUEGO_ID}"
        }
    }

    /** Reglas detalladas de un juego. */
    data class Reglas(val juegoId: String) : AppDestination {
        override val ruta: String get() = "reglas/$juegoId"

        companion object {
            const val PATRON: String = "reglas/{$ARG_JUEGO_ID}"
        }
    }
}
