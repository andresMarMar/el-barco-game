package com.example.previa.games.barco.ui

import com.example.previa.core.model.ConfiguracionReparto
import com.example.previa.core.model.JuegoMeta
import com.example.previa.core.navigation.AppDestination
import com.example.previa.core.navigation.JuegoRegistrado
import com.example.previa.core.ui.reglas.SeccionReglas

/** Registro modular de «El Barco» para integrarlo en el Hub y en `AppNavigation`. */
object BarcoJuego {
    const val ID: String = "barco"
    const val TITULO: String = "El Barco"

    val meta: JuegoMeta = JuegoMeta(
        id = ID,
        titulo = TITULO,
        descripcion = "Pirámide de 5 filas con baraja española y 4 pruebas seguidas para salir del Barco.",
        minJugadores = ConfiguracionReparto.MIN_JUGADORES,
        maxJugadores = ConfiguracionReparto.MAX_JUGADORES,
        rutaNavegacion = AppDestination.JuegoHost(ID).ruta,
    )

    val reglas: List<SeccionReglas> = listOf(
        SeccionReglas(
            titulo = "Baraja y configuración",
            lineas = listOf(
                "• Baraja española de 40 cartas: Bastos, Copas, Espadas y Oros.",
                "• Valores: As (1), 2 a 7, Sota (10), Caballo (11) y Rey (12).",
                "• Se reparten 4 o 5 cartas por jugador (configurable).",
                "• 1 mazo clásico: máximo 6 jugadores con 4 cartas o 5 con 5 cartas.",
                "• Multimazo automático: de 2 a 10 jugadores combinando mazos automáticamente.",
            ),
        ),
        SeccionReglas(
            titulo = "La Pirámide (5 filas)",
            lineas = listOf(
                "• Se colocan 15 cartas boca abajo en 5 filas: Fila 5 (5 cartas = 1 trago), Fila 4 (4 = 2 tragos), Fila 3 (3 = 3 tragos), Fila 2 (2 = 4 tragos) y Fila 1 (1 = 5 tragos).",
                "• Se destapa de abajo a arriba (de la Fila 5 a la Fila 1).",
                "• Quien tenga una carta del mismo valor puede echarla y repartir N tragos entre los demás jugadores (se pueden dividir).",
            ),
        ),
        SeccionReglas(
            titulo = "Quién va al Barco y desempate",
            lineas = listOf(
                "• Al terminar la pirámide, va al Barco quien tenga más cartas en la mano.",
                "• Si hay empate en número de cartas, cada jugador empatado roba una carta de la baraja: la más alta va al Barco.",
                "• Si coincide el valor, desempata el palo: Oros > Copas > Espadas > Bastos.",
            ),
        ),
        SeccionReglas(
            titulo = "Las 4 pruebas del Barco",
            lineas = listOf(
                "• Hay que acertar 4 pruebas seguidas. Si fallas, bebes 1 trago y reinicias en el Paso 1.",
                "1) Par o impar (por valor numérico: Sota=10 y Rey=12 son pares; Caballo=11 es impar).",
                "2) Arriba o abajo respecto a la carta anterior. Si sale el mismo valor, bebes y reinicias.",
                "3) Dentro o fuera del rango estricto de las dos cartas anteriores. Regla especial: si sale una carta repetida (mismo valor que alguno de los dos extremos), bebes 1 trago pero NO reinicias y sigues en el Paso 3.",
                "4) Palo (Bastos, Copas, Espadas u Oros). Si aciertas, termina la ronda.",
            ),
        ),
    )

    val registro: JuegoRegistrado = JuegoRegistrado(
        meta = meta,
        reglas = reglas,
        contenido = { contexto -> BarcoScreen(contexto = contexto) },
    )
}
