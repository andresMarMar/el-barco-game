package com.example.previa.core.ui.reglas

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.example.previa.core.ui.components.AnimatedPirateBackground
import com.example.previa.core.ui.theme.DeepNavy
import com.example.previa.core.ui.theme.GoldLight
import com.example.previa.core.ui.theme.TextPrimary

/** Bloque de texto de las reglas: un título y varios párrafos/viñetas. */
@Immutable
data class SeccionReglas(
    val titulo: String,
    val lineas: List<String>,
)

/** Pantalla informativa con las reglas detalladas de un juego. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ReglasScreen(
    titulo: String,
    secciones: List<SeccionReglas>,
    onVolver: () -> Unit,
    modifier: Modifier = Modifier,
) {
    AnimatedPirateBackground(modifier = modifier) {
        Scaffold(
            containerColor = Color.Transparent,
            contentColor = TextPrimary,
            topBar = {
                TopAppBar(
                    title = { Text("Reglas · $titulo") },
                    navigationIcon = {
                        IconButton(onClick = onVolver) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Volver")
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = DeepNavy.copy(alpha = 0.82f),
                        titleContentColor = TextPrimary,
                        navigationIconContentColor = GoldLight,
                    ),
                )
            },
        ) { padding ->
            LazyColumn(
                modifier = Modifier.padding(padding),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                items(secciones, key = { it.titulo }) { seccion ->
                    Card(modifier = Modifier.fillMaxWidth()) {
                        Column(
                            modifier = Modifier.padding(16.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Text(seccion.titulo, style = MaterialTheme.typography.titleMedium)
                            seccion.lineas.forEach { linea ->
                                Text(linea, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                }
            }
        }
    }
}
