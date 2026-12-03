package com.example.previa.games.barco.domain

/** Fases de la máquina de estados de El Barco. */
enum class BarcoFase {
    /** Estado previo a `IniciarPartida`. */
    SIN_INICIAR,

    /** Revelando la pirámide de fila 5 a fila 1. */
    PIRAMIDE,

    /** Empate en número de cartas al cerrar la pirámide; se resuelve con carta de desempate. */
    DESEMPATE,

    /** Adivinar par o impar. */
    BARCO_PASO_1_PAR_IMPAR,

    /** Adivinar arriba o abajo respecto a la carta previa (igual = fallo). */
    BARCO_PASO_2_ARRIBA_ABAJO,

    /**
     * Adivinar dentro/fuera del intervalo estricto de las dos previas.
     * Si el valor coincide con alguna de las dos: bebe pero NO reinicia.
     */
    BARCO_PASO_3_DENTRO_FUERA,

    /** Adivinar el palo. Acierto = fin de la ronda. */
    BARCO_PASO_4_PALO,

    /** Ronda terminada. */
    FINALIZADO,
    ;

    /** `true` si la fase es uno de los cuatro pasos del Barco. */
    val esPasoDelBarco: Boolean
        get() = when (this) {
            BARCO_PASO_1_PAR_IMPAR,
            BARCO_PASO_2_ARRIBA_ABAJO,
            BARCO_PASO_3_DENTRO_FUERA,
            BARCO_PASO_4_PALO,
            -> true
            else -> false
        }
}
