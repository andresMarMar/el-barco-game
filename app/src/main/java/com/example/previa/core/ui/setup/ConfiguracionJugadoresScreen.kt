package com.example.previa.core.ui.setup

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.example.previa.core.model.ConfiguracionPartida
import com.example.previa.core.model.ConfiguracionReparto
import com.example.previa.core.model.JuegoMeta
import com.example.previa.core.model.ModoReparto
import com.example.previa.core.ui.components.AnimatedPirateBackground
import com.example.previa.core.ui.theme.BorderHighlight
import com.example.previa.core.ui.theme.DeepNavy
import com.example.previa.core.ui.theme.GoldLight
import com.example.previa.core.ui.theme.GoldPirate
import com.example.previa.core.ui.theme.LocalPreviaExtraColors
import com.example.previa.core.ui.theme.PreviaTheme
import com.example.previa.core.ui.theme.SurfaceCard
import com.example.previa.core.ui.theme.TextPrimary
import com.example.previa.core.ui.theme.TextSecondary

/**
 * Pantalla de preparación de partida: gestiona la lista de jugadores (añadir, eliminar y
 * reordenar), las cartas por jugador (4 o 5) y el modo de baraja (1 mazo clásico frente a
 * multimazo automático), respetando las reglas de [ConfiguracionReparto].
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ConfiguracionJugadoresScreen(
    juego: JuegoMeta,
    configuracionInicial: ConfiguracionPartida?,
    onVolver: () -> Unit,
    onVerReglas: () -> Unit,
    onEmpezarPartida: (ConfiguracionPartida) -> Unit,
    modifier: Modifier = Modifier,
) {
    var nombres by remember(configuracionInicial) {
        mutableStateOf(configuracionInicial?.nombresJugadores ?: emptyList())
    }
    var nuevoNombre by remember { mutableStateOf("") }
    var errorNombre by remember { mutableStateOf<String?>(null) }
    var cartasPorJugador by remember(configuracionInicial) {
        mutableIntStateOf(
            configuracionInicial?.cartasPorJugador
                ?.takeIf { it in ConfiguracionReparto.CARTAS_PERMITIDAS }
                ?: ConfiguracionReparto.CARTAS_PERMITIDAS.first(),
        )
    }
    var modo by remember(configuracionInicial) {
        mutableStateOf(configuracionInicial?.modo ?: ModoReparto.UN_MAZO)
    }

    val minJugadores = maxOf(juego.minJugadores, ConfiguracionReparto.MIN_JUGADORES)
    val maxMultimazo = minOf(juego.maxJugadores, ConfiguracionReparto.MAX_JUGADORES)
    val maxUnMazo = minOf(juego.maxJugadores, ConfiguracionReparto.maxJugadoresUnMazo(cartasPorJugador))
    val maxActual = if (modo == ModoReparto.UN_MAZO) maxUnMazo else maxMultimazo

    val puedeAnadirMas = nombres.size < maxActual
    val excesoJugadores = nombres.size > maxActual
    val puedeEmpezar = nombres.size in minJugadores..maxActual
    val mazosCalculados = if (modo == ModoReparto.UN_MAZO) {
        1
    } else {
        ConfiguracionReparto.mazosNecesarios(
            jugadores = nombres.size.coerceAtLeast(minJugadores),
            cartasPorJugador = cartasPorJugador,
        )
    }

    fun anadirJugador() {
        val limpio = nuevoNombre.trim()
        when {
            !puedeAnadirMas -> Unit
            limpio.isEmpty() -> errorNombre = "Escribe un nombre"
            nombres.any { it.equals(limpio, ignoreCase = true) } ->
                errorNombre = "Ya existe un jugador llamado «$limpio»"
            else -> {
                nombres = nombres + limpio
                nuevoNombre = ""
                errorNombre = null
            }
        }
    }

    fun moverJugador(desde: Int, hasta: Int) {
        if (hasta !in nombres.indices) return
        val mutable = nombres.toMutableList()
        val elemento = mutable.removeAt(desde)
        mutable.add(hasta, elemento)
        nombres = mutable
    }

    val extraColors = LocalPreviaExtraColors.current

    AnimatedPirateBackground(modifier = modifier) {
        Scaffold(
            containerColor = Color.Transparent,
            contentColor = TextPrimary,
            topBar = {
                TopAppBar(
                    title = { Text("Configurar · ${juego.titulo}") },
                    navigationIcon = {
                        IconButton(onClick = onVolver) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Volver")
                        }
                    },
                    actions = {
                        IconButton(onClick = onVerReglas) {
                            Icon(Icons.Default.Info, contentDescription = "Ver reglas")
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = DeepNavy.copy(alpha = 0.82f),
                        titleContentColor = TextPrimary,
                        navigationIconContentColor = GoldLight,
                        actionIconContentColor = GoldLight,
                    ),
                )
            },
            bottomBar = {
                Surface(tonalElevation = 3.dp) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        if (nombres.size < minJugadores) {
                            Text(
                                text = "Añade al menos $minJugadores jugadores para empezar.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        } else if (excesoJugadores) {
                            Text(
                                text = "Sobran ${nombres.size - maxActual} jugador(es) para el modo actual.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.error,
                            )
                        }
                        Button(
                            onClick = {
                                onEmpezarPartida(
                                    ConfiguracionPartida(
                                        nombresJugadores = nombres,
                                        modo = modo,
                                        cartasPorJugador = cartasPorJugador,
                                    ),
                                )
                            },
                            enabled = puedeEmpezar,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text("Empezar Partida")
                        }
                    }
                }
            },
        ) { padding ->
            LazyColumn(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                item(key = "cartas_por_jugador") {
                    SeccionCartasPorJugador(
                        seleccionadas = cartasPorJugador,
                        onSeleccionar = { cartasPorJugador = it },
                    )
                }

                item(key = "modo_baraja") {
                    SeccionModoBaraja(
                        modo = modo,
                        cartasPorJugador = cartasPorJugador,
                        maxUnMazo = maxUnMazo,
                        maxMultimazo = maxMultimazo,
                        mazosCalculados = mazosCalculados,
                        onCambiarModo = { modo = it },
                    )
                }

                item(key = "input_jugadores") {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "Jugadores",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = TextPrimary,
                            )
                            Text(
                                text = "${nombres.size} / $maxActual",
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = if (excesoJugadores) {
                                    extraColors.shot
                                } else {
                                    GoldLight
                                },
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.Top,
                        ) {
                            OutlinedTextField(
                                value = nuevoNombre,
                                onValueChange = {
                                    nuevoNombre = it
                                    if (errorNombre != null) errorNombre = null
                                },
                                modifier = Modifier.weight(1f),
                                enabled = puedeAnadirMas,
                                singleLine = true,
                                label = { Text("Nombre del jugador") },
                                placeholder = { Text("Ej. Lucía") },
                                isError = errorNombre != null,
                                supportingText = errorNombre?.let { msg -> { Text(msg) } },
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedTextColor = TextPrimary,
                                    unfocusedTextColor = TextPrimary,
                                    disabledTextColor = TextSecondary.copy(alpha = 0.6f),
                                    focusedContainerColor = SurfaceCard.copy(alpha = 0.72f),
                                    unfocusedContainerColor = SurfaceCard.copy(alpha = 0.55f),
                                    disabledContainerColor = SurfaceCard.copy(alpha = 0.35f),
                                    focusedBorderColor = GoldPirate,
                                    unfocusedBorderColor = BorderHighlight,
                                    disabledBorderColor = BorderHighlight.copy(alpha = 0.5f),
                                    focusedLabelColor = GoldLight,
                                    unfocusedLabelColor = TextSecondary,
                                    disabledLabelColor = TextSecondary.copy(alpha = 0.6f),
                                    focusedPlaceholderColor = TextSecondary,
                                    unfocusedPlaceholderColor = TextSecondary,
                                    cursorColor = GoldLight,
                                    errorBorderColor = extraColors.shot,
                                    errorLabelColor = extraColors.shot,
                                    errorSupportingTextColor = GoldLight,
                                ),
                                keyboardOptions = KeyboardOptions(
                                    capitalization = KeyboardCapitalization.Words,
                                    imeAction = ImeAction.Done,
                                ),
                                keyboardActions = KeyboardActions(onDone = { anadirJugador() }),
                            )
                            Spacer(Modifier.width(8.dp))
                            FilledTonalIconButton(
                                onClick = ::anadirJugador,
                                enabled = puedeAnadirMas && nuevoNombre.isNotBlank(),
                                modifier = Modifier.padding(top = 8.dp),
                            ) {
                                Icon(Icons.Default.Add, contentDescription = "Añadir jugador")
                            }
                        }

                        if (!puedeAnadirMas) {
                            AvisoLimiteJugadores(
                                esError = excesoJugadores,
                                texto = when {
                                    excesoJugadores ->
                                        "Tienes ${nombres.size} jugadores, pero con 1 mazo y $cartasPorJugador cartas el máximo es $maxUnMazo. Elimina ${nombres.size - maxUnMazo} o activa múltiples barajas."
                                    modo == ModoReparto.UN_MAZO ->
                                        "Límite de baraja clásica alcanzado: con 1 mazo (40 cartas) y $cartasPorJugador cartas por jugador caben hasta $maxUnMazo jugadores. Activa múltiples barajas para jugar hasta $maxMultimazo."
                                    else ->
                                        "Se ha alcanzado el máximo de $maxMultimazo jugadores."
                                },
                            )
                        }
                    }
                }

                if (nombres.isEmpty()) {
                    item(key = "lista_vacia") {
                        OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                text = "Todavía no hay jugadores. Añade al menos $minJugadores para empezar.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(16.dp),
                            )
                        }
                    }
                } else {
                    itemsIndexed(
                        items = nombres,
                        key = { _, nombre -> nombre },
                    ) { indice, nombre ->
                        FilaJugadorConfig(
                            posicion = indice + 1,
                            nombre = nombre,
                            puedeSubir = indice > 0,
                            puedeBajar = indice < nombres.lastIndex,
                            excedeLimite = indice >= maxActual,
                            onSubir = { moverJugador(indice, indice - 1) },
                            onBajar = { moverJugador(indice, indice + 1) },
                            onEliminar = { nombres = nombres.filterIndexed { i, _ -> i != indice } },
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun SeccionCartasPorJugador(
    seleccionadas: Int,
    onSeleccionar: (Int) -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(
            text = "Cartas por jugador",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold,
            color = TextPrimary,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            ConfiguracionReparto.CARTAS_PERMITIDAS.forEach { cantidad ->
                val estaSeleccionada = seleccionadas == cantidad
                FilterChip(
                    selected = estaSeleccionada,
                    onClick = { onSeleccionar(cantidad) },
                    label = { Text("$cantidad cartas") },
                    colors = FilterChipDefaults.filterChipColors(
                        containerColor = SurfaceCard.copy(alpha = 0.82f),
                        labelColor = TextPrimary,
                        selectedContainerColor = GoldPirate,
                        selectedLabelColor = DeepNavy,
                    ),
                    border = FilterChipDefaults.filterChipBorder(
                        enabled = true,
                        selected = estaSeleccionada,
                        borderColor = BorderHighlight,
                        selectedBorderColor = GoldLight,
                    ),
                )
            }
        }
    }
}

@Composable
private fun SeccionModoBaraja(
    modo: ModoReparto,
    cartasPorJugador: Int,
    maxUnMazo: Int,
    maxMultimazo: Int,
    mazosCalculados: Int,
    onCambiarModo: (ModoReparto) -> Unit,
) {
    val multimazoActivo = modo == ModoReparto.MULTIMAZO
    Card(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(
                modifier = Modifier
                    .weight(1f)
                    .padding(end = 12.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Text(
                    text = if (multimazoActivo) {
                        "Permitir múltiples barajas"
                    } else {
                        "Baraja clásica (1 mazo)"
                    },
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.SemiBold,
                )
                Text(
                    text = if (multimazoActivo) {
                        "Admite hasta $maxMultimazo jugadores. Usará $mazosCalculados " +
                            "${if (mazosCalculados == 1) "mazo" else "mazos"} " +
                            "(${mazosCalculados * ConfiguracionReparto.CARTAS_BARAJA} cartas) automáticamente."
                    } else {
                        "Una baraja de 40 cartas. Con $cartasPorJugador cartas por jugador " +
                            "el límite es $maxUnMazo jugadores (la pirámide usa 15)."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Switch(
                checked = multimazoActivo,
                onCheckedChange = { activo ->
                    onCambiarModo(if (activo) ModoReparto.MULTIMAZO else ModoReparto.UN_MAZO)
                },
            )
        }
    }
}

@Composable
private fun AvisoLimiteJugadores(
    esError: Boolean,
    texto: String,
) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(
            containerColor = if (esError) {
                MaterialTheme.colorScheme.errorContainer
            } else {
                MaterialTheme.colorScheme.secondaryContainer
            },
            contentColor = if (esError) {
                MaterialTheme.colorScheme.onErrorContainer
            } else {
                MaterialTheme.colorScheme.onSecondaryContainer
            },
        ),
    ) {
        Text(
            text = texto,
            style = MaterialTheme.typography.bodySmall,
            modifier = Modifier.padding(12.dp),
        )
    }
}

@Composable
private fun FilaJugadorConfig(
    posicion: Int,
    nombre: String,
    puedeSubir: Boolean,
    puedeBajar: Boolean,
    excedeLimite: Boolean,
    onSubir: () -> Unit,
    onBajar: () -> Unit,
    onEliminar: () -> Unit,
) {
    val colores = if (excedeLimite) {
        CardDefaults.outlinedCardColors(
            containerColor = MaterialTheme.colorScheme.errorContainer.copy(alpha = 0.4f),
        )
    } else {
        CardDefaults.outlinedCardColors()
    }
    OutlinedCard(
        modifier = Modifier.fillMaxWidth(),
        colors = colores,
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 14.dp, end = 4.dp, top = 4.dp, bottom = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "$posicion.",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier.width(28.dp),
            )
            Text(
                text = nombre,
                style = MaterialTheme.typography.bodyLarge,
                modifier = Modifier.weight(1f),
            )
            IconButton(onClick = onSubir, enabled = puedeSubir) {
                Icon(Icons.Default.KeyboardArrowUp, contentDescription = "Subir a $nombre")
            }
            IconButton(onClick = onBajar, enabled = puedeBajar) {
                Icon(Icons.Default.KeyboardArrowDown, contentDescription = "Bajar a $nombre")
            }
            IconButton(onClick = onEliminar) {
                Icon(Icons.Default.Delete, contentDescription = "Eliminar a $nombre")
            }
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun ConfiguracionJugadoresScreenPreview() {
    PreviaTheme {
        ConfiguracionJugadoresScreen(
            juego = JuegoMeta(
                id = "barco",
                titulo = "El Barco",
                descripcion = "Pirámide y 4 pruebas seguidas.",
                minJugadores = 2,
                maxJugadores = 10,
                rutaNavegacion = "juego/barco",
            ),
            configuracionInicial = ConfiguracionPartida(
                nombresJugadores = listOf("Ana", "Carlos", "Lucía"),
                modo = ModoReparto.UN_MAZO,
                cartasPorJugador = 4,
            ),
            onVolver = {},
            onVerReglas = {},
            onEmpezarPartida = {},
        )
    }
}
