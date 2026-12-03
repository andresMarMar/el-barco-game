package com.example.previa

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Surface
import androidx.compose.ui.Modifier
import com.example.previa.core.navigation.AppNavigation
import com.example.previa.core.ui.theme.PreviaTheme
import com.example.previa.games.barco.ui.BarcoJuego

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            PreviaTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    AppNavigation(juegos = listOf(BarcoJuego.registro))
                }
            }
        }
    }
}
