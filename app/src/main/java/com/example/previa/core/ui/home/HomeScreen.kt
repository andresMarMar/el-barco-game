package com.example.previa.core.ui.home

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.example.previa.core.model.JuegoMeta
import com.example.previa.core.ui.components.AnimatedPirateBackground
import com.example.previa.core.ui.theme.DeepNavy
import com.example.previa.core.ui.theme.GoldLight
import com.example.previa.core.ui.theme.PreviaTheme
import com.example.previa.core.ui.theme.TextPrimary
import com.example.previa.core.ui.theme.TextSecondary

/** Tarjeta informativa para juegos futuros que aún no están disponibles. */
@Immutable
data class JuegoProximamente(
    val id: String,
    val titulo: String,
    val descripcion: String,
    val jugadoresTexto: String,
)

private val JuegosProximamenteDefecto: List<JuegoProximamente> = listOf(
    JuegoProximamente(
        id = "mentiroso",
        titulo = "Mentiroso",
        descripcion = "Descarta cartas boca abajo y descubre quién está faroleando en la mesa.",
        jugadoresTexto = "3–8 jugadores",
    ),
    JuegoProximamente(
        id = "la_bomba",
        titulo = "La Bomba",
        descripcion = "Responde rápido a la categoría antes de que pase la cuenta atrás.",
        jugadoresTexto = "3–12 jugadores",
    ),
)

/** Catálogo principal de juegos (Hub). */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    juegos: List<JuegoMeta>,
    onIniciarJuego: (String) -> Unit,
    onVerReglas: (String) -> Unit,
    modifier: Modifier = Modifier,
    juegosProximamente: List<JuegoProximamente> = JuegosProximamenteDefecto,
) {
    AnimatedPirateBackground(modifier = modifier) {
        Scaffold(
            containerColor = Color.Transparent,
            contentColor = TextPrimary,
            topBar = {
                TopAppBar(
                    title = {
                        Text(
                            text = "Previa",
                            fontWeight = FontWeight.Bold,
                        )
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = DeepNavy.copy(alpha = 0.82f),
                        titleContentColor = GoldLight,
                    ),
                )
            },
        ) { padding ->
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                item(key = "cabecera") {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "Juegos de cartas y previa",
                            style = MaterialTheme.typography.headlineSmall,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary,
                        )
                        Text(
                            text = "Elige un juego para configurar la mesa y empezar la ronda.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = TextSecondary,
                        )
                    }
                }

                if (juegos.isNotEmpty()) {
                    item(key = "seccion_disponibles") {
                        Text(
                            text = "Disponibles",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = GoldLight,
                        )
                    }

                    items(juegos, key = { it.id }) { juego ->
                        TarjetaJuegoActivo(
                            juego = juego,
                            onIniciar = { onIniciarJuego(juego.id) },
                            onVerReglas = { onVerReglas(juego.id) },
                        )
                    }
                }

                if (juegosProximamente.isNotEmpty()) {
                    item(key = "seccion_proximamente") {
                        Text(
                            text = "Próximamente",
                            style = MaterialTheme.typography.labelLarge,
                            color = TextSecondary,
                            modifier = Modifier.padding(top = 6.dp),
                        )
                    }

                    items(juegosProximamente, key = { it.id }) { futuro ->
                        TarjetaJuegoProximamente(juego = futuro)
                    }
                }
            }
        }
    }
}

@Composable
private fun TarjetaJuegoActivo(
    juego: JuegoMeta,
    onIniciar: () -> Unit,
    onVerReglas: () -> Unit,
) {
    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = juego.titulo,
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold,
                )
                EtiquetaEstado(
                    texto = "${juego.minJugadores}–${juego.maxJugadores} jugadores",
                    containerColor = MaterialTheme.colorScheme.primaryContainer,
                    contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                )
            }

            Text(
                text = juego.descripcion,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 4.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Button(
                    onClick = onIniciar,
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(
                        imageVector = Icons.Default.PlayArrow,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(Modifier.width(6.dp))
                    Text("Empezar")
                }

                OutlinedButton(onClick = onVerReglas) {
                    Text("Reglas")
                }
            }
        }
    }
}

@Composable
private fun TarjetaJuegoProximamente(juego: JuegoProximamente) {
    OutlinedCard(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(
                        imageVector = Icons.Default.Lock,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(18.dp),
                    )
                    Text(
                        text = juego.titulo,
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                EtiquetaEstado(
                    texto = "Próximamente",
                    containerColor = MaterialTheme.colorScheme.surfaceVariant,
                    contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Text(
                text = juego.descripcion,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Text(
                text = juego.jugadoresTexto,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun EtiquetaEstado(
    texto: String,
    containerColor: Color,
    contentColor: Color,
) {
    Surface(
        color = containerColor,
        contentColor = contentColor,
        shape = MaterialTheme.shapes.small,
    ) {
        Text(
            text = texto,
            style = MaterialTheme.typography.labelMedium,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
        )
    }
}

@Preview(showBackground = true)
@Composable
private fun HomeScreenPreview() {
    PreviaTheme {
        HomeScreen(
            juegos = listOf(
                JuegoMeta(
                    id = "barco",
                    titulo = "El Barco",
                    descripcion = "Pirámide de 5 filas con baraja española y 4 pruebas seguidas para salir del Barco.",
                    minJugadores = 2,
                    maxJugadores = 10,
                    rutaNavegacion = "juego/barco",
                ),
            ),
            onIniciarJuego = {},
            onVerReglas = {},
        )
    }
}
