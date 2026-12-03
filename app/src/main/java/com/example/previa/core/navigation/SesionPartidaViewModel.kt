package com.example.previa.core.navigation

import androidx.lifecycle.ViewModel
import com.example.previa.core.model.ConfiguracionPartida
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Pasa la configuración elegida en la pantalla de preparación al juego.
 * Se comparte a nivel de Activity (navegación entre destinos).
 */
class SesionPartidaViewModel : ViewModel() {
    private val _configuracion = MutableStateFlow<ConfiguracionPartida?>(null)
    val configuracion: StateFlow<ConfiguracionPartida?> = _configuracion.asStateFlow()

    fun establecer(configuracion: ConfiguracionPartida) {
        _configuracion.value = configuracion
    }
}
