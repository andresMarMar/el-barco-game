package com.example.previa.core.navigation

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import com.example.previa.core.model.ConfiguracionPartida
import com.example.previa.core.model.JuegoMeta
import com.example.previa.core.ui.reglas.SeccionReglas

/** Datos y callbacks que el host entrega a la pantalla de un juego. */
@Immutable
data class ContextoJuego(
    val configuracion: ConfiguracionPartida,
    /** Vuelve al catálogo (Home). */
    val onVolverAlMenu: () -> Unit,
    /** Abre la pantalla de reglas del juego. */
    val onVerReglas: () -> Unit,
)

/**
 * Registro de un juego en la app. `core` no conoce a ningún juego concreto: cada módulo
 * `games.*` publica su [JuegoRegistrado] y `MainActivity` los pasa a `AppNavigation`.
 */
@Immutable
class JuegoRegistrado(
    val meta: JuegoMeta,
    val reglas: List<SeccionReglas>,
    val contenido: @Composable (ContextoJuego) -> Unit,
)
