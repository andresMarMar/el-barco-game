package com.example.previa.games.barco.presentation

/** Efectos puntuales de un solo consumo (no forman parte del estado continuo). */
sealed interface BarcoUiEvent {

    /** Muestra un mensaje breve (p. ej. un error de regla) en un Snackbar. */
    data class MostrarSnackbar(val mensaje: String) : BarcoUiEvent
}
