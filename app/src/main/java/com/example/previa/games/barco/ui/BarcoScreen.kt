package com.example.previa.games.barco.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.previa.core.model.Carta
import com.example.previa.core.model.DesempateState
import com.example.previa.core.model.Jugador
import com.example.previa.core.model.Palo
import com.example.previa.core.model.obtenerDrawableRes
import com.example.previa.core.navigation.ContextoJuego
import com.example.previa.core.network.EstadoConexionWebSocket
import com.example.previa.core.network.InfoSalaRemota
import com.example.previa.core.ui.GameHostScaffold
import com.example.previa.core.ui.SimboloPalo
import com.example.previa.core.ui.TamanoCarta
import com.example.previa.core.ui.components.AnimatedPirateBackground
import com.example.previa.core.ui.components.AnimatedPlayingCard
import com.example.previa.core.ui.components.ArenaDesempate
import com.example.previa.core.ui.components.PulsingDrinkBadge
import com.example.previa.core.ui.components.UnirseOCrearSalaDialog
import com.example.previa.core.ui.theme.BorderHighlight
import com.example.previa.core.ui.theme.DeepNavy
import com.example.previa.core.ui.theme.GoldLight
import com.example.previa.core.ui.theme.GoldPirate
import com.example.previa.core.ui.theme.LocalPreviaExtraColors
import com.example.previa.core.ui.theme.SurfaceCard
import com.example.previa.core.ui.theme.TextPrimary
import com.example.previa.core.ui.theme.TextSecondary
import com.example.previa.games.barco.domain.BarcoEngine
import com.example.previa.games.barco.domain.BarcoFase
import com.example.previa.games.barco.domain.CartaDesempate
import com.example.previa.games.barco.domain.CartaPiramide
import com.example.previa.games.barco.domain.EstadoBarco
import com.example.previa.games.barco.domain.MotivoTrago
import com.example.previa.games.barco.domain.RegistroTrago
import com.example.previa.games.barco.domain.ResultadoPasoBarco
import com.example.previa.games.barco.presentation.BarcoUiEvent
import com.example.previa.games.barco.presentation.BarcoUiState
import com.example.previa.games.barco.presentation.BarcoViewModel
import kotlinx.coroutines.flow.map

/**
 * Pantalla conectada al [BarcoViewModel] para jugar una partida de El Barco.
 * Sigue UDF: observa [BarcoViewModel.uiState] y [BarcoViewModel.eventos] y delega toda la UI
 * en [BarcoContenido].
 */
@Composable
fun BarcoScreen(
    contexto: ContextoJuego,
    modifier: Modifier = Modifier,
    viewModel: BarcoViewModel = viewModel(),
) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    val mensajesSnackbar = remember(viewModel) {
        viewModel.eventos.map { evento ->
            when (evento) {
                is BarcoUiEvent.MostrarSnackbar -> evento.mensaje
            }
        }
    }

    var mostrarDialogoSalaOnline by remember { mutableStateOf(false) }

    val iniciar = remember(viewModel, contexto.configuracion) {
        {
            viewModel.iniciarPartida(
                modo = contexto.configuracion.modo,
                cartasPorJugador = contexto.configuracion.cartasPorJugador,
                nombresJugadores = contexto.configuracion.nombresJugadores,
            )
        }
    }

    LaunchedEffect(contexto.configuracion) {
        val actual = viewModel.uiState.value
        if (!actual.esModoRemoto && actual.faseActual == BarcoFase.SIN_INICIAR) {
            iniciar()
        }
    }

    AnimatedPirateBackground(modifier = modifier) {
        GameHostScaffold(
            tituloJuego = BarcoJuego.TITULO,
            onVolver = contexto.onVolverAlMenu,
            onVerReglas = contexto.onVerReglas,
            onReiniciar = iniciar,
            mensajesSnackbar = mensajesSnackbar,
            onMensajeConsumido = viewModel::limpiarError,
            confirmarReinicio = uiState.partidaActiva,
            containerColor = Color.Transparent,
            contentColor = TextPrimary,
            topBarContainerColor = DeepNavy.copy(alpha = 0.82f),
            topBarContentColor = TextPrimary,
            topBarActionColor = GoldLight,
        ) { padding ->
            BarcoContenido(
                uiState = uiState,
                onDestapar = viewModel::destaparSiguienteCartaPiramide,
                onDescartar = viewModel::descartarCartasJugador,
                onRepartirTragos = viewModel::repartirTragos,
                onResolverDesempate = viewModel::resolverDesempate,
                onSacarCartaDesempate = viewModel::sacarCartaDesempate,
                onConfirmarFinDesempate = viewModel::confirmarFinDesempate,
                onResponderPaso1 = viewModel::responderPaso1,
                onResponderPaso2 = viewModel::responderPaso2,
                onResponderPaso3 = viewModel::responderPaso3,
                onResponderPaso4 = viewModel::responderPaso4,
                onReiniciar = iniciar,
                onVolverAlMenu = contexto.onVolverAlMenu,
                onAbrirSalaOnline = { mostrarDialogoSalaOnline = true },
                onIniciarPartidaRemota = viewModel::iniciarPartidaRemota,
                onSalirSalaRemota = {
                    viewModel.volverAModoLocal()
                    iniciar()
                },
                modifier = Modifier
                    .fillMaxSize()
                    .padding(padding),
            )
        }
    }

    if (mostrarDialogoSalaOnline) {
        UnirseOCrearSalaDialog(
            nombreInicial = contexto.configuracion.nombresJugadores.firstOrNull().orEmpty(),
            onCrearSala = { url, nombreHost ->
                mostrarDialogoSalaOnline = false
                viewModel.conectarYCrearSala(url, nombreHost)
            },
            onUnirseSala = { url, codigoSala, nombreJugador ->
                mostrarDialogoSalaOnline = false
                viewModel.conectarYUnirseASala(url, codigoSala, nombreJugador)
            },
            onDismiss = { mostrarDialogoSalaOnline = false },
        )
    }
}

/** Contenido stateless (UDF) de El Barco según la fase activa (modo LOCAL o REMOTO_SALA). */
@Composable
fun BarcoContenido(
    uiState: BarcoUiState,
    onDestapar: () -> Unit,
    onDescartar: (jugadorId: String, idsCartas: List<String>) -> Unit,
    onRepartirTragos: (origenJugadorId: String, asignaciones: Map<String, Int>) -> Unit,
    onResolverDesempate: () -> Unit,
    onResponderPaso1: (Boolean) -> Unit,
    onResponderPaso2: (Boolean) -> Unit,
    onResponderPaso3: (Boolean) -> Unit,
    onResponderPaso4: (Palo) -> Unit,
    onReiniciar: () -> Unit,
    onVolverAlMenu: () -> Unit,
    modifier: Modifier = Modifier,
    onSacarCartaDesempate: (jugadorId: String) -> Unit = {},
    onConfirmarFinDesempate: () -> Unit = onResolverDesempate,
    onAbrirSalaOnline: () -> Unit = {},
    onIniciarPartidaRemota: () -> Unit = {},
    onSalirSalaRemota: () -> Unit = {},
) {
    Column(modifier = modifier) {
        if (uiState.esModoRemoto) {
            BarraSalaRemota(
                estadoConexion = uiState.estadoConexion,
                infoSala = uiState.infoSalaRemota,
                onSalirSala = onSalirSalaRemota,
            )
        }

        val contenidoModifier = Modifier.weight(1f).fillMaxWidth()
        when (uiState.faseActual) {
            BarcoFase.SIN_INICIAR -> FaseSinIniciar(
                uiState = uiState,
                onIniciarPartidaRemota = onIniciarPartidaRemota,
                onSalirSalaRemota = onSalirSalaRemota,
                onVolverAlMenu = onVolverAlMenu,
                modifier = contenidoModifier,
            )

            BarcoFase.PIRAMIDE -> FasePiramide(
                uiState = uiState,
                onDestapar = onDestapar,
                onDescartar = onDescartar,
                onRepartirTragos = onRepartirTragos,
                onAbrirSalaOnline = onAbrirSalaOnline,
                modifier = contenidoModifier,
            )

            BarcoFase.DESEMPATE -> FaseDesempate(
                uiState = uiState,
                onSacarCartaDesempate = onSacarCartaDesempate,
                onConfirmarFinDesempate = onConfirmarFinDesempate,
                modifier = contenidoModifier,
            )

            BarcoFase.BARCO_PASO_1_PAR_IMPAR,
            BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO,
            BarcoFase.BARCO_PASO_3_DENTRO_FUERA,
            BarcoFase.BARCO_PASO_4_PALO,
            -> FaseDelBarco(
                uiState = uiState,
                onResponderPaso1 = onResponderPaso1,
                onResponderPaso2 = onResponderPaso2,
                onResponderPaso3 = onResponderPaso3,
                onResponderPaso4 = onResponderPaso4,
                modifier = contenidoModifier,
            )

            BarcoFase.FINALIZADO -> FaseFinalizado(
                estado = uiState.estadoJuego,
                onReiniciar = onReiniciar,
                onVolverAlMenu = onVolverAlMenu,
                modifier = contenidoModifier,
            )
        }
    }
}

// ─────────────────────────────── SIN INICIAR ─────────────────────────────────

@Composable
private fun FaseSinIniciar(
    uiState: BarcoUiState,
    onIniciarPartidaRemota: () -> Unit,
    onSalirSalaRemota: () -> Unit,
    onVolverAlMenu: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val extraColors = LocalPreviaExtraColors.current
    val mensajeError = uiState.mensajeError

    if (uiState.esModoRemoto) {
        val infoSala = uiState.infoSalaRemota
        Column(
            modifier = modifier
                .verticalScroll(rememberScrollState())
                .padding(20.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(
                text = if (infoSala != null) "Sala ${infoSala.codigoSala}" else "Conectando a sala…",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.ExtraBold,
                color = GoldLight,
            )
            if (infoSala == null) {
                CircularProgressIndicator(color = GoldLight)
                Text(
                    text = "Esperando confirmación del servidor WebSocket…",
                    style = MaterialTheme.typography.bodyMedium,
                    color = TextSecondary,
                    textAlign = TextAlign.Center,
                )
            } else {
                ElevatedCard(modifier = Modifier.fillMaxWidth()) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Text(
                            text = "Jugadores en la sala (${infoSala.jugadoresRemotos.size})",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                        )
                        if (infoSala.jugadoresRemotos.isEmpty()) {
                            Text(
                                text = "Esperando a que se unan jugadores…",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        } else {
                            infoSala.jugadoresRemotos.forEach { jugador ->
                                val rol = if (jugador.esHost) " · Host" else ""
                                val conexion = if (jugador.conectado) "En línea" else "Desconectado"
                                Text(
                                    text = "• ${jugador.nombre}$rol ($conexion)",
                                    style = MaterialTheme.typography.bodyMedium,
                                )
                            }
                        }
                    }
                }

                Button(
                    onClick = onIniciarPartidaRemota,
                    enabled = uiState.puedeAccionarRemoto,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = GoldPirate,
                        contentColor = DeepNavy,
                    ),
                ) {
                    Text(
                        text = if (uiState.puedeAccionarRemoto) {
                            "Iniciar partida online"
                        } else {
                            "Esperando a que el host inicie…"
                        },
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }

            OutlinedButton(
                onClick = onSalirSalaRemota,
                modifier = Modifier.fillMaxWidth(),
                border = BorderStroke(1.dp, GoldLight.copy(alpha = 0.7f)),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
            ) {
                Text("Volver a partida local")
            }
        }
        return
    }

    Box(
        modifier = modifier.padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        if (mensajeError != null) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text(
                    text = mensajeError,
                    style = MaterialTheme.typography.bodyLarge,
                    color = extraColors.shot,
                    textAlign = TextAlign.Center,
                )
                Button(onClick = onVolverAlMenu) {
                    Text("Volver al menú")
                }
            }
        } else {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                CircularProgressIndicator(color = GoldLight)
                Text(
                    text = "Barajando cartas…",
                    style = MaterialTheme.typography.bodyMedium,
                    color = TextPrimary,
                )
            }
        }
    }
}

// ───────────────────────────────── PIRÁMIDE ──────────────────────────────────

@Composable
private fun FasePiramide(
    uiState: BarcoUiState,
    onDestapar: () -> Unit,
    onDescartar: (String, List<String>) -> Unit,
    onRepartirTragos: (String, Map<String, Int>) -> Unit,
    onAbrirSalaOnline: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val estado = uiState.estadoJuego
    val cartaActual = estado.cartaPiramideActual
    val jugadores = estado.jugadores

    var jugadorSeleccionadoId by remember(jugadores) {
        mutableStateOf(jugadores.firstOrNull()?.id.orEmpty())
    }
    if (jugadores.none { it.id == jugadorSeleccionadoId } && jugadores.isNotEmpty()) {
        jugadorSeleccionadoId = jugadores.first().id
    }

    var manoVisible by remember { mutableStateOf(true) }
    var idsSeleccionadas by remember { mutableStateOf(emptySet<String>()) }
    var jugadorRepartiendoId by remember { mutableStateOf<String?>(null) }

    // Al cambiar de carta de pirámide o de jugador, limpiamos la selección de cartas a descartar.
    LaunchedEffect(estado.indiceCartaPiramideActual, jugadorSeleccionadoId) {
        idsSeleccionadas = emptySet()
    }

    val jugadorActivo = jugadores.firstOrNull { it.id == jugadorSeleccionadoId }
    val piramideCompleta = estado.indiceCartaPiramideActual >= estado.piramide.lastIndex
    val reveladasCount = (estado.indiceCartaPiramideActual + 1).coerceAtLeast(0)

    Column(
        modifier = modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Barra de estado superior de la pirámide.
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            PildoraInfo(texto = "Pirámide $reveladasCount / ${CartaPiramide.TOTAL_CARTAS}")
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                PildoraInfo(texto = "Mazo: ${estado.barajaRestante.tamano}")
                if (!uiState.esModoRemoto) {
                    OutlinedButton(
                        onClick = onAbrirSalaOnline,
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp),
                        border = BorderStroke(1.dp, GoldPirate),
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = GoldLight),
                    ) {
                        Text(
                            text = "Sala Online",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }
            }
        }

        // Indicador de la carta activa.
        CartaPiramideActualBanner(cartaActual = cartaActual)

        // Disposición triangular de 5 filas (Fila 1 arriba = 5 tragos; Fila 5 abajo = 1 trago).
        TableroPiramide(
            piramide = estado.piramide,
            cartaActual = cartaActual,
        )

        // Alerta de tragos pendientes de repartir.
        if (uiState.hayTragosPendientes) {
            PanelTragosPendientes(
                jugadores = jugadores,
                pendientes = estado.tragosPendientesPorJugador,
                onAbrirReparto = { id -> jugadorRepartiendoId = id },
                puedeRepartirJugador = { id ->
                    !uiState.esModoRemoto ||
                        (uiState.puedeAccionarRemoto && uiState.infoSalaRemota?.miJugadorId == id)
                },
            )
        }

        // Botón principal de avance.
        Button(
            onClick = onDestapar,
            enabled = uiState.puedeDestapar,
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp),
        ) {
            Text(
                text = if (piramideCompleta) {
                    "Cerrar pirámide e ir al Barco"
                } else {
                    "Destapar siguiente carta"
                },
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
            )
        }

        HorizontalDivider(color = BorderHighlight.copy(alpha = 0.55f))

        // En modo remoto mostramos siempre la mano privada del cliente conectado; en local el selector.
        if (uiState.esModoRemoto) {
            val infoSala = uiState.infoSalaRemota
            val miId = infoSala?.miJugadorId
            SeccionManoPrivadaRemota(
                manoPrivada = infoSala?.miManoPrivada.orEmpty(),
                cartaActual = cartaActual,
                puedeAccionar = uiState.puedeAccionarRemoto,
                idsSeleccionadas = idsSeleccionadas,
                onToggleCarta = { cartaId ->
                    idsSeleccionadas = if (cartaId in idsSeleccionadas) {
                        idsSeleccionadas - cartaId
                    } else {
                        idsSeleccionadas + cartaId
                    }
                },
                onDescartarSeleccionadas = {
                    val idPropio = miId ?: return@SeccionManoPrivadaRemota
                    if (idsSeleccionadas.isNotEmpty() && uiState.puedeAccionarRemoto) {
                        onDescartar(idPropio, idsSeleccionadas.toList())
                        idsSeleccionadas = emptySet()
                        jugadorRepartiendoId = idPropio
                    }
                },
            )
        } else {
            SeccionManoJugador(
                jugadores = jugadores,
                jugadorActivo = jugadorActivo,
                cartaActual = cartaActual,
                pendientesPorJugador = estado.tragosPendientesPorJugador,
                manoVisible = manoVisible,
                idsSeleccionadas = idsSeleccionadas,
                onSeleccionarJugador = { jugadorSeleccionadoId = it },
                onToggleManoVisible = { manoVisible = !manoVisible },
                onToggleCarta = { cartaId ->
                    idsSeleccionadas = if (cartaId in idsSeleccionadas) {
                        idsSeleccionadas - cartaId
                    } else {
                        idsSeleccionadas + cartaId
                    }
                },
                onDescartarSeleccionadas = {
                    val activo = jugadorActivo ?: return@SeccionManoJugador
                    if (idsSeleccionadas.isNotEmpty()) {
                        onDescartar(activo.id, idsSeleccionadas.toList())
                        idsSeleccionadas = emptySet()
                        jugadorRepartiendoId = activo.id
                    }
                },
            )
        }

        // Últimos tragos registrados en la mesa.
        if (estado.historialTragos.isNotEmpty()) {
            ResumenHistorialReciente(
                jugadores = jugadores,
                historial = estado.historialTragos.takeLast(5).reversed(),
            )
        }
    }

    // Diálogo de reparto de tragos pendientes.
    val idOrigen = jugadorRepartiendoId
    val pendientesOrigen = idOrigen?.let { estado.tragosPendientesPorJugador[it] } ?: 0
    val origen = idOrigen?.let { id -> jugadores.firstOrNull { it.id == id } }
    if (origen != null && pendientesOrigen > 0) {
        DialogoRepartirTragos(
            origen = origen,
            destinos = jugadores.filter { it.id != origen.id },
            totalTragos = pendientesOrigen,
            onConfirmar = { asignaciones ->
                onRepartirTragos(origen.id, asignaciones)
                jugadorRepartiendoId = null
            },
            onDismiss = { jugadorRepartiendoId = null },
        )
    }
}

@Composable
private fun CartaPiramideActualBanner(cartaActual: CartaPiramide?) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.secondaryContainer,
            contentColor = MaterialTheme.colorScheme.onSecondaryContainer,
        ),
    ) {
        if (cartaActual == null) {
            Text(
                text = "Se destapa de abajo a arriba (Fila 5 → Fila 1). Pulsa «Destapar siguiente carta» para empezar.",
                style = MaterialTheme.typography.bodyMedium,
                modifier = Modifier.padding(14.dp),
            )
        } else {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                CartaBarcoAnimada(
                    carta = cartaActual.carta,
                    bocaArriba = true,
                    tamano = TamanoCarta.COMPACTA,
                )
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(2.dp),
                ) {
                    Text(
                        text = "Fila ${cartaActual.fila}",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = cartaActual.carta.nombreLegible,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Quien tenga un ${cartaActual.carta.nombreValor} (${cartaActual.carta.numero}) puede descartar y repartir.",
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
                PulsingDrinkBadge(drinkCount = cartaActual.tragosAsignados)
            }
        }
    }
}

@Composable
private fun TableroPiramide(
    piramide: List<CartaPiramide>,
    cartaActual: CartaPiramide?,
) {
    val porFila = remember(piramide) {
        (1..CartaPiramide.FILAS).map { fila ->
            fila to piramide.filter { it.fila == fila }.sortedBy { it.posicion }
        }
    }

    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        porFila.forEach { (fila, cartasFila) ->
            val tragosFila = CartaPiramide.tragosDeFila(fila)
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.Center,
            ) {
                val esFilaActiva = cartaActual?.fila == fila
                Surface(
                    shape = RoundedCornerShape(6.dp),
                    color = if (esFilaActiva) GoldPirate else SurfaceCard.copy(alpha = 0.9f),
                    contentColor = if (esFilaActiva) DeepNavy else TextSecondary,
                    border = BorderStroke(
                        width = 1.dp,
                        color = if (esFilaActiva) GoldLight else BorderHighlight,
                    ),
                    modifier = Modifier.padding(end = 6.dp),
                ) {
                    Text(
                        text = "×$tragosFila",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.padding(horizontal = 5.dp, vertical = 2.dp),
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                    cartasFila.forEach { cartaPiramide ->
                        CartaBarcoAnimada(
                            carta = cartaPiramide.carta,
                            bocaArriba = cartaPiramide.revelada,
                            seleccionada = cartaPiramide == cartaActual,
                            tamano = TamanoCarta.COMPACTA,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun PanelTragosPendientes(
    jugadores: List<Jugador>,
    pendientes: Map<String, Int>,
    onAbrirReparto: (String) -> Unit,
    puedeRepartirJugador: (String) -> Boolean = { true },
) {
    val extraColors = LocalPreviaExtraColors.current
    Card(
        modifier = Modifier.fillMaxWidth(),
        border = BorderStroke(1.5.dp, extraColors.shot.copy(alpha = 0.75f)),
        colors = CardDefaults.cardColors(
            containerColor = MaterialTheme.colorScheme.tertiaryContainer,
            contentColor = MaterialTheme.colorScheme.onTertiaryContainer,
        ),
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text(
                text = "Tragos pendientes de repartir",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
            )
            pendientes.forEach { (jugadorId, cantidad) ->
                val nombre = jugadores.firstOrNull { it.id == jugadorId }?.nombre ?: jugadorId
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = nombre,
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f),
                    )
                    PulsingDrinkBadge(drinkCount = cantidad)
                    FilledTonalButton(
                        onClick = { onAbrirReparto(jugadorId) },
                        enabled = puedeRepartirJugador(jugadorId),
                    ) {
                        Text("Repartir")
                    }
                }
            }
        }
    }
}

@Composable
private fun SeccionManoJugador(
    jugadores: List<Jugador>,
    jugadorActivo: Jugador?,
    cartaActual: CartaPiramide?,
    pendientesPorJugador: Map<String, Int>,
    manoVisible: Boolean,
    idsSeleccionadas: Set<String>,
    onSeleccionarJugador: (String) -> Unit,
    onToggleManoVisible: () -> Unit,
    onToggleCarta: (String) -> Unit,
    onDescartarSeleccionadas: () -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Text(
            text = "Manos de jugadores",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.SemiBold,
            color = TextPrimary,
        )

        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(jugadores, key = { it.id }) { jugador ->
                val tieneCoincidencia = cartaActual != null &&
                    jugador.cartasEnMano.any { it.numero == cartaActual.carta.numero }
                val tienePendientes = (pendientesPorJugador[jugador.id] ?: 0) > 0
                val sufijo = when {
                    tienePendientes -> " · Repartir"
                    tieneCoincidencia -> " · ★"
                    else -> ""
                }
                val estaSeleccionado = jugador.id == jugadorActivo?.id
                FilterChip(
                    selected = estaSeleccionado,
                    onClick = { onSeleccionarJugador(jugador.id) },
                    label = { Text("${jugador.nombre} (${jugador.numeroCartas})$sufijo") },
                    colors = FilterChipDefaults.filterChipColors(
                        containerColor = SurfaceCard.copy(alpha = 0.85f),
                        labelColor = TextPrimary,
                        selectedContainerColor = GoldPirate,
                        selectedLabelColor = DeepNavy,
                    ),
                    border = FilterChipDefaults.filterChipBorder(
                        enabled = true,
                        selected = estaSeleccionado,
                        borderColor = BorderHighlight,
                        selectedBorderColor = GoldLight,
                    ),
                )
            }
        }

        if (jugadorActivo != null) {
            OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                Column(
                    modifier = Modifier.padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = "Mano de ${jugadorActivo.nombre}",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                        )
                        TextButton(onClick = onToggleManoVisible) {
                            Text(if (manoVisible) "Ocultar cartas" else "Ver cartas")
                        }
                    }

                    if (jugadorActivo.cartasEnMano.isEmpty()) {
                        Text(
                            text = "¡Sin cartas en mano! Se libra del Barco salvo empate a 0.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    } else {
                        val coincidentes = if (cartaActual != null) {
                            jugadorActivo.cartasEnMano.filter { it.numero == cartaActual.carta.numero }
                        } else {
                            emptyList()
                        }

                        LazyRow(
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            contentPadding = PaddingValues(vertical = 6.dp),
                        ) {
                            items(jugadorActivo.cartasEnMano, key = { it.id }) { carta ->
                                val coincide = cartaActual != null && carta.numero == cartaActual.carta.numero
                                CartaBarcoAnimada(
                                    carta = carta,
                                    bocaArriba = manoVisible,
                                    seleccionada = manoVisible && carta.id in idsSeleccionadas,
                                    resaltada = manoVisible && coincide,
                                    tamano = TamanoCarta.MEDIANA,
                                    habilitada = manoVisible && coincide,
                                    onClick = if (manoVisible && coincide) {
                                        { onToggleCarta(carta.id) }
                                    } else {
                                        null
                                    },
                                )
                            }
                        }

                        val textoAyuda = when {
                            !manoVisible -> "Pulsa «Ver cartas» cuando ${jugadorActivo.nombre} tenga el móvil."
                            cartaActual == null -> "Destapa una carta de la pirámide para poder descartar."
                            coincidentes.isEmpty() ->
                                "Sin coincidencias con ${cartaActual.carta.nombreValor} (${cartaActual.carta.numero})."
                            else ->
                                "Toca las cartas resaltadas (${cartaActual.carta.nombreValor}) para echarlas."
                        }
                        Text(
                            text = textoAyuda,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )

                        if (idsSeleccionadas.isNotEmpty() && cartaActual != null) {
                            val totalTragos = idsSeleccionadas.size * cartaActual.tragosAsignados
                            Button(
                                onClick = onDescartarSeleccionadas,
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text(
                                    "Descartar (${idsSeleccionadas.size}) · Repartir $totalTragos " +
                                        if (totalTragos == 1) "trago" else "tragos",
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun DialogoRepartirTragos(
    origen: Jugador,
    destinos: List<Jugador>,
    totalTragos: Int,
    onConfirmar: (Map<String, Int>) -> Unit,
    onDismiss: () -> Unit,
) {
    var asignaciones by remember(origen.id, totalTragos) {
        mutableStateOf(destinos.associate { it.id to 0 })
    }
    val asignados = asignaciones.values.sum()
    val restantes = totalTragos - asignados

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("${origen.nombre} reparte $totalTragos") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = if (restantes == 0) {
                        "Todos los tragos están asignados."
                    } else {
                        "Faltan $restantes ${if (restantes == 1) "trago" else "tragos"} por repartir."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.SemiBold,
                    color = if (restantes == 0) {
                        MaterialTheme.colorScheme.primary
                    } else {
                        MaterialTheme.colorScheme.onSurface
                    },
                )
                destinos.forEach { destino ->
                    val actual = asignaciones[destino.id] ?: 0
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            text = destino.nombre,
                            style = MaterialTheme.typography.bodyLarge,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f),
                        )
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            TextButton(
                                onClick = {
                                    if (actual > 0) {
                                        asignaciones = asignaciones + (destino.id to actual - 1)
                                    }
                                },
                                enabled = actual > 0,
                            ) {
                                Text("−")
                            }
                            Text(
                                text = actual.toString(),
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.width(24.dp),
                                textAlign = TextAlign.Center,
                            )
                            TextButton(
                                onClick = {
                                    if (restantes > 0) {
                                        asignaciones = asignaciones + (destino.id to actual + 1)
                                    }
                                },
                                enabled = restantes > 0,
                            ) {
                                Text("+")
                            }
                            if (restantes > 0) {
                                TextButton(
                                    onClick = {
                                        asignaciones = asignaciones + (destino.id to actual + restantes)
                                    },
                                ) {
                                    Text("Todo")
                                }
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = { onConfirmar(asignaciones.filterValues { it > 0 }) },
                enabled = restantes == 0,
            ) {
                Text("Confirmar")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Luego")
            }
        },
    )
}

@Composable
private fun ResumenHistorialReciente(
    jugadores: List<Jugador>,
    historial: List<RegistroTrago>,
) {
    val nombresPorId = remember(jugadores) { jugadores.associate { it.id to it.nombre } }
    OutlinedCard(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Text(
                text = "Últimos tragos",
                style = MaterialTheme.typography.labelLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            historial.forEach { registro ->
                val origen = registro.origenJugadorId?.let { nombresPorId[it] ?: it } ?: "El Barco"
                val destino = nombresPorId[registro.destinoJugadorId] ?: registro.destinoJugadorId
                val unidad = if (registro.cantidad == 1) "trago" else "tragos"
                Text(
                    text = "$origen → $destino: ${registro.cantidad} $unidad",
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }
    }
}

// ──────────────────────────────── DESEMPATE ──────────────────────────────────

@Composable
private fun FaseDesempate(
    uiState: BarcoUiState,
    onSacarCartaDesempate: (jugadorId: String) -> Unit,
    onConfirmarFinDesempate: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val estado = uiState.estadoJuego
    val duelo = estado.desempate ?: DesempateState.iniciar(estado.candidatosDesempate)
    val nombresPorId = remember(estado.jugadores) {
        estado.jugadores.associate { it.id to it.nombre }
    }
    val candidatos = duelo.contendientesIds.mapNotNull { id ->
        estado.jugadores.firstOrNull { it.id == id }
    }
    val cartasMax = candidatos.firstOrNull()?.numeroCartas ?: 0

    Column(
        modifier = modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = "Empate a $cartasMax ${if (cartasMax == 1) "carta" else "cartas"} al cerrar la pirámide. " +
                "Quien saque la carta más alta bebe y va al Barco.",
            style = MaterialTheme.typography.bodyMedium,
            color = TextSecondary,
            textAlign = TextAlign.Center,
        )

        ArenaDesempate(
            estado = duelo,
            nombresPorId = nombresPorId,
            onSacarCarta = onSacarCartaDesempate,
            onConfirmarFin = onConfirmarFinDesempate,
            tragosPenalizacion = BarcoEngine.TRAGOS_PENALIZACION_DESEMPATE,
            textoBotonContinuar = "Ir al Barco",
            jugadorLocalId = if (uiState.esModoRemoto) uiState.infoSalaRemota?.miJugadorId else null,
            puedeSacarOverride = if (uiState.esModoRemoto) {
                uiState.infoSalaRemota?.permisosCliente?.debeSacarDesempate ?: false
            } else {
                null
            },
            puedeConfirmarFin = uiState.puedeAccionarRemoto,
        )

        if (!duelo.resuelto && estado.cartasDesempate.isNotEmpty()) {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.tertiaryContainer,
                ),
            ) {
                Column(
                    modifier = Modifier.padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = "Ronda anterior empatada:",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                    )
                    ListaCartasDesempate(
                        jugadores = estado.jugadores,
                        cartasDesempate = estado.cartasDesempate,
                    )
                }
            }
        }

        ElevatedCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text(
                    text = "Jugadores en el duelo",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                )
                candidatos.forEach { jugador ->
                    Text(
                        text = "• ${jugador.nombre} (${jugador.numeroCartas} ${if (jugador.numeroCartas == 1) "carta" else "cartas"})",
                        style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
        }

        if (uiState.esModoRemoto && uiState.infoSalaRemota?.miManoPrivada?.isNotEmpty() == true) {
            SeccionManoPrivadaRemota(
                manoPrivada = uiState.infoSalaRemota.miManoPrivada,
                cartaActual = null,
                puedeAccionar = false,
                idsSeleccionadas = emptySet(),
                onToggleCarta = {},
                onDescartarSeleccionadas = {},
            )
        }
    }
}

@Composable
private fun ListaCartasDesempate(
    jugadores: List<Jugador>,
    cartasDesempate: List<CartaDesempate>,
    ganadorId: String? = null,
) {
    LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        items(cartasDesempate, key = { "${it.jugadorId}_${it.carta.id}" }) { item ->
            val nombre = jugadores.firstOrNull { it.id == item.jugadorId }?.nombre ?: item.jugadorId
            val esPerdedor = item.jugadorId == ganadorId
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                CartaBarcoAnimada(
                    carta = item.carta,
                    bocaArriba = true,
                    seleccionada = esPerdedor,
                    tamano = TamanoCarta.COMPACTA,
                )
                Text(
                    text = nombre,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = if (esPerdedor) FontWeight.Bold else FontWeight.Normal,
                )
            }
        }
    }
}

// ────────────────────────────── FASE DEL BARCO ───────────────────────────────

@Composable
private fun FaseDelBarco(
    uiState: BarcoUiState,
    onResponderPaso1: (Boolean) -> Unit,
    onResponderPaso2: (Boolean) -> Unit,
    onResponderPaso3: (Boolean) -> Unit,
    onResponderPaso4: (Palo) -> Unit,
    modifier: Modifier = Modifier,
) {
    val estado = uiState.estadoJuego
    val jugador = estado.jugadorEnBarco
    val pasoActual = when (estado.faseActual) {
        BarcoFase.BARCO_PASO_1_PAR_IMPAR -> 1
        BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO -> 2
        BarcoFase.BARCO_PASO_3_DENTRO_FUERA -> 3
        BarcoFase.BARCO_PASO_4_PALO -> 4
        else -> 1
    }

    Column(
        modifier = modifier
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // Cabecera con jugador en el Barco y contador de castigo.
        ElevatedCard(modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "EN EL BARCO",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = jugador?.nombre ?: "Jugador",
                        style = MaterialTheme.typography.headlineSmall,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(
                        text = "Mazo: ${estado.barajaRestante.tamano} cartas",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }

                PulsingDrinkBadge(drinkCount = estado.tragosCastigoBarco)
            }
        }

        // Indicador de progreso de los 4 pasos.
        BarraPasosBarco(pasoActual = pasoActual)

        // Si acabamos de salir de un desempate, mostramos las cartas que lo decidieron.
        if (estado.cartasBarcoReveladas.isEmpty() && estado.cartasDesempate.isNotEmpty()) {
            OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                Column(
                    modifier = Modifier.padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = "Resultado del desempate: ${jugador?.nombre ?: ""} va al Barco",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.SemiBold,
                    )
                    ListaCartasDesempate(
                        jugadores = estado.jugadores,
                        cartasDesempate = estado.cartasDesempate,
                        ganadorId = estado.jugadorEnBarcoId,
                    )
                }
            }
        }

        // Feedback del último turno del Barco.
        val ultimaCarta = estado.cartasBarcoReveladas.lastOrNull()
        val resultado = estado.ultimoResultadoBarco
        if (ultimaCarta != null && resultado != null) {
            BannerResultadoBarco(carta = ultimaCarta, resultado = resultado)
        }

        // Racha actual (los 4 huecos del intento).
        RachaBarcoSlots(
            racha = estado.rachaBarco,
            pasoActual = pasoActual,
        )

        // Panel interactivo según el paso activo.
        PanelControlesBarco(
            estado = estado,
            habilitado = uiState.puedeAccionarRemoto,
            onResponderPaso1 = onResponderPaso1,
            onResponderPaso2 = onResponderPaso2,
            onResponderPaso3 = onResponderPaso3,
            onResponderPaso4 = onResponderPaso4,
        )

        if (uiState.esModoRemoto && uiState.infoSalaRemota?.miManoPrivada?.isNotEmpty() == true) {
            SeccionManoPrivadaRemota(
                manoPrivada = uiState.infoSalaRemota.miManoPrivada,
                cartaActual = null,
                puedeAccionar = false,
                idsSeleccionadas = emptySet(),
                onToggleCarta = {},
                onDescartarSeleccionadas = {},
            )
        }

        // Historial completo de cartas reveladas durante el Barco.
        if (estado.cartasBarcoReveladas.isNotEmpty()) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "Historial del Barco (${estado.cartasBarcoReveladas.size} cartas)",
                    style = MaterialTheme.typography.labelLarge,
                    color = TextSecondary,
                )
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    val totalReveladas = estado.cartasBarcoReveladas.size
                    itemsIndexed(
                        items = estado.cartasBarcoReveladas.reversed(),
                        key = { indiceInvertido, carta ->
                            "${totalReveladas - 1 - indiceInvertido}_${carta.id}"
                        },
                    ) { _, carta ->
                        CartaBarcoAnimada(
                            carta = carta,
                            bocaArriba = true,
                            tamano = TamanoCarta.COMPACTA,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun BarraPasosBarco(pasoActual: Int) {
    val extraColors = LocalPreviaExtraColors.current
    val etiquetas = listOf("1. Par/Impar", "2. ↑ / ↓", "3. ↔", "4. Palo")
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        etiquetas.forEachIndexed { indice, texto ->
            val numero = indice + 1
            val colorFondo = when {
                numero < pasoActual -> extraColors.win
                numero == pasoActual -> GoldPirate
                else -> SurfaceCard.copy(alpha = 0.85f)
            }
            val colorTexto = when {
                numero < pasoActual -> TextPrimary
                numero == pasoActual -> DeepNavy
                else -> TextSecondary
            }
            Surface(
                modifier = Modifier.weight(1f),
                shape = RoundedCornerShape(8.dp),
                color = colorFondo,
                contentColor = colorTexto,
                border = if (numero > pasoActual) {
                    BorderStroke(1.dp, BorderHighlight.copy(alpha = 0.7f))
                } else {
                    null
                },
            ) {
                Text(
                    text = texto,
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = if (numero == pasoActual) FontWeight.Bold else FontWeight.Medium,
                    textAlign = TextAlign.Center,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.padding(vertical = 8.dp, horizontal = 4.dp),
                )
            }
        }
    }
}

@Composable
private fun BannerResultadoBarco(
    carta: Carta,
    resultado: ResultadoPasoBarco,
) {
    val extraColors = LocalPreviaExtraColors.current
    val (colorBorde, texto, muestraInsigniaTrago) = when (resultado) {
        ResultadoPasoBarco.ACIERTO -> Triple(
            extraColors.win,
            "¡Acierto! Salió ${carta.nombreLegible}.",
            false,
        )

        ResultadoPasoBarco.FALLO -> Triple(
            extraColors.shot,
            "¡Fallaste con ${carta.nombreLegible}! Bebes 1 trago y vuelves al Paso 1.",
            true,
        )

        ResultadoPasoBarco.REPETIDA -> Triple(
            GoldPirate,
            "¡Carta repetida (${carta.nombreLegible})! Bebes 1 trago pero NO reinicias: sigues en el Paso 3.",
            true,
        )
    }

    Card(
        modifier = Modifier.fillMaxWidth(),
        border = BorderStroke(1.5.dp, colorBorde),
        colors = CardDefaults.cardColors(
            containerColor = SurfaceCard.copy(alpha = 0.94f),
            contentColor = TextPrimary,
        ),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = texto,
                style = MaterialTheme.typography.bodyMedium,
                fontWeight = FontWeight.SemiBold,
                modifier = Modifier.weight(1f),
            )
            if (muestraInsigniaTrago) {
                PulsingDrinkBadge(drinkCount = 1)
            }
        }
    }
}

@Composable
private fun RachaBarcoSlots(
    racha: List<Carta>,
    pasoActual: Int,
) {
    val extraColors = LocalPreviaExtraColors.current
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        for (indice in 0 until 4) {
            val carta = racha.getOrNull(indice)
            if (carta != null) {
                var revelada by remember(carta.id) { mutableStateOf(false) }
                LaunchedEffect(carta.id) {
                    revelada = true
                }
                CartaBarcoAnimada(
                    carta = carta,
                    bocaArriba = revelada,
                    resaltada = true,
                    tamano = TamanoCarta.MEDIANA,
                )
            } else {
                val activo = indice + 1 == pasoActual
                Surface(
                    modifier = Modifier.size(
                        width = TamanoCarta.MEDIANA.ancho,
                        height = TamanoCarta.MEDIANA.alto,
                    ),
                    shape = RoundedCornerShape(TamanoCarta.MEDIANA.radioEsquina),
                    color = if (activo) {
                        SurfaceCard.copy(alpha = 0.92f)
                    } else {
                        SurfaceCard.copy(alpha = 0.55f)
                    },
                    border = BorderStroke(
                        width = if (activo) 2.dp else 1.dp,
                        color = if (activo) {
                            extraColors.glow
                        } else {
                            BorderHighlight.copy(alpha = 0.7f)
                        },
                    ),
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Text(
                            text = if (activo) "?" else "P${indice + 1}",
                            style = if (activo) {
                                MaterialTheme.typography.headlineMedium
                            } else {
                                MaterialTheme.typography.labelLarge
                            },
                            fontWeight = FontWeight.Bold,
                            color = if (activo) GoldLight else TextSecondary,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun PanelControlesBarco(
    estado: EstadoBarco,
    habilitado: Boolean,
    onResponderPaso1: (Boolean) -> Unit,
    onResponderPaso2: (Boolean) -> Unit,
    onResponderPaso3: (Boolean) -> Unit,
    onResponderPaso4: (Palo) -> Unit,
) {
    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            if (!habilitado) {
                Text(
                    text = "Observando el turno de ${estado.jugadorEnBarco?.nombre ?: "otro jugador"}…",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.SemiBold,
                    color = MaterialTheme.colorScheme.primary,
                )
            }
            when (estado.faseActual) {
                BarcoFase.BARCO_PASO_1_PAR_IMPAR -> {
                    Text(
                        text = "Paso 1 · ¿PAR o IMPAR?",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Pares: 2, 4, 6, Sota (10), Rey (12) · Impares: As (1), 3, 5, 7, Caballo (11).",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        BotonDecisionBarco(
                            texto = "PAR",
                            onClick = { onResponderPaso1(true) },
                            modifier = Modifier.weight(1f),
                            habilitado = habilitado,
                        )
                        BotonDecisionBarco(
                            texto = "IMPAR",
                            onClick = { onResponderPaso1(false) },
                            modifier = Modifier.weight(1f),
                            secundario = true,
                            habilitado = habilitado,
                        )
                    }
                }

                BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO -> {
                    val previa = estado.rachaBarco.lastOrNull()
                    Text(
                        text = if (previa != null) {
                            "Paso 2 · ¿ARRIBA o ABAJO del ${previa.nombreValor} (${previa.numero})?"
                        } else {
                            "Paso 2 · ¿ARRIBA o ABAJO?"
                        },
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Si sale el mismo número, bebes 1 trago y reinicias al Paso 1.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        BotonDecisionBarco(
                            texto = "ARRIBA ↑",
                            onClick = { onResponderPaso2(true) },
                            modifier = Modifier.weight(1f),
                            habilitado = habilitado,
                        )
                        BotonDecisionBarco(
                            texto = "ABAJO ↓",
                            onClick = { onResponderPaso2(false) },
                            modifier = Modifier.weight(1f),
                            secundario = true,
                            habilitado = habilitado,
                        )
                    }
                }

                BarcoFase.BARCO_PASO_3_DENTRO_FUERA -> {
                    val minVal = estado.rachaBarco.minOfOrNull { it.numero } ?: 1
                    val maxVal = estado.rachaBarco.maxOfOrNull { it.numero } ?: 12
                    Text(
                        text = "Paso 3 · ¿DENTRO o FUERA entre $minVal y $maxVal?",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Rango estricto ($minVal–$maxVal). Si sale $minVal o $maxVal: bebes 1 trago pero NO reinicias.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        BotonDecisionBarco(
                            texto = "DENTRO",
                            onClick = { onResponderPaso3(true) },
                            modifier = Modifier.weight(1f),
                            habilitado = habilitado,
                        )
                        BotonDecisionBarco(
                            texto = "FUERA",
                            onClick = { onResponderPaso3(false) },
                            modifier = Modifier.weight(1f),
                            secundario = true,
                            habilitado = habilitado,
                        )
                    }
                }

                BarcoFase.BARCO_PASO_4_PALO -> {
                    Text(
                        text = "Paso 4 · ¡Última prueba! Adivina el PALO",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = "Si aciertas sales del Barco. Si fallas bebes y vuelves al Paso 1.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    val filasPalos = Palo.entries.chunked(2)
                    filasPalos.forEach { par ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            par.forEach { palo ->
                                BotonPaloBarco(
                                    palo = palo,
                                    onClick = { onResponderPaso4(palo) },
                                    modifier = Modifier.weight(1f),
                                    habilitado = habilitado,
                                )
                            }
                        }
                    }
                }

                else -> Unit
            }
        }
    }
}

@Composable
private fun BotonDecisionBarco(
    texto: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    secundario: Boolean = false,
    habilitado: Boolean = true,
) {
    val colores = if (secundario) {
        ButtonDefaults.buttonColors(
            containerColor = MaterialTheme.colorScheme.secondary,
            contentColor = MaterialTheme.colorScheme.onSecondary,
        )
    } else {
        ButtonDefaults.buttonColors()
    }
    Button(
        onClick = onClick,
        enabled = habilitado,
        colors = colores,
        shape = RoundedCornerShape(14.dp),
        modifier = modifier.height(64.dp),
    ) {
        Text(
            text = texto,
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.ExtraBold,
        )
    }
}

@Composable
private fun BotonPaloBarco(
    palo: Palo,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    habilitado: Boolean = true,
) {
    val colorPalo = Color(palo.colorArgb)
    OutlinedButton(
        onClick = onClick,
        enabled = habilitado,
        modifier = modifier.height(68.dp),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(2.dp, colorPalo),
        colors = ButtonDefaults.outlinedButtonColors(
            containerColor = colorPalo.copy(alpha = 0.10f),
        ),
    ) {
        SimboloPalo(
            palo = palo,
            tint = colorPalo,
            modifier = Modifier.size(26.dp),
        )
        Spacer(Modifier.width(8.dp))
        Text(
            text = palo.nombreUi,
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.Bold,
            color = MaterialTheme.colorScheme.onSurface,
        )
    }
}

// ─────────────────────────────── FINALIZADO ──────────────────────────────────

@Composable
private fun FaseFinalizado(
    estado: EstadoBarco,
    onReiniciar: () -> Unit,
    onVolverAlMenu: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val jugadorBarco = estado.jugadorEnBarco
    val tragosRecibidosPorJugador = remember(estado.jugadores, estado.historialTragos) {
        estado.jugadores.map { jugador ->
            val piramide = estado.historialTragos
                .filter { it.destinoJugadorId == jugador.id && it.motivo == MotivoTrago.REPARTO_PIRAMIDE }
                .sumOf { it.cantidad }
            val barco = estado.historialTragos
                .filter { it.destinoJugadorId == jugador.id && it.motivo != MotivoTrago.REPARTO_PIRAMIDE }
                .sumOf { it.cantidad }
            Triple(jugador.nombre, piramide, barco)
        }.sortedByDescending { (_, piramide, barco) -> piramide + barco }
    }

    Column(
        modifier = modifier
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = "¡${jugadorBarco?.nombre ?: "Jugador"} sobrevivió al Barco!",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.ExtraBold,
            color = GoldLight,
            textAlign = TextAlign.Center,
        )
        Text(
            text = "Racha ganadora de 4 aciertos seguidos:",
            style = MaterialTheme.typography.bodyMedium,
            color = TextSecondary,
        )

        Row(
            horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
            modifier = Modifier.fillMaxWidth(),
        ) {
            estado.rachaBarco.forEach { carta ->
                CartaBarcoAnimada(
                    carta = carta,
                    bocaArriba = true,
                    resaltada = true,
                    tamano = TamanoCarta.COMPACTA,
                )
            }
        }

        ElevatedCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Resumen de la ronda",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                    )
                    if (estado.tragosCastigoBarco > 0) {
                        PulsingDrinkBadge(drinkCount = estado.tragosCastigoBarco)
                    }
                }
                Text(
                    text = "• Tragos de castigo en el Barco: ${estado.tragosCastigoBarco}",
                    style = MaterialTheme.typography.bodyMedium,
                )
                Text(
                    text = "• Cartas sacadas en el Barco: ${estado.cartasBarcoReveladas.size}",
                    style = MaterialTheme.typography.bodyMedium,
                )
                if (tragosRecibidosPorJugador.isNotEmpty()) {
                    HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp))
                    Text(
                        text = "Tragos recibidos por jugador",
                        style = MaterialTheme.typography.labelLarge,
                        color = MaterialTheme.colorScheme.primary,
                    )
                    tragosRecibidosPorJugador.forEach { (nombre, piramide, barco) ->
                        val total = piramide + barco
                        Text(
                            text = "$nombre: $total (Pirámide $piramide · Barco $barco)",
                            style = MaterialTheme.typography.bodyMedium,
                        )
                    }
                }
            }
        }

        Button(
            onClick = onReiniciar,
            modifier = Modifier
                .fillMaxWidth()
                .height(52.dp),
        ) {
            Text(
                text = "Jugar otra ronda",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
            )
        }

        OutlinedButton(
            onClick = onVolverAlMenu,
            modifier = Modifier.fillMaxWidth(),
            border = BorderStroke(1.dp, GoldLight.copy(alpha = 0.7f)),
            colors = ButtonDefaults.outlinedButtonColors(contentColor = TextPrimary),
        ) {
            Text("Volver al menú")
        }
    }
}

@Composable
private fun CartaBarcoAnimada(
    carta: Carta,
    bocaArriba: Boolean,
    modifier: Modifier = Modifier,
    seleccionada: Boolean = false,
    resaltada: Boolean = false,
    tamano: TamanoCarta = TamanoCarta.MEDIANA,
    habilitada: Boolean = true,
    onClick: (() -> Unit)? = null,
) {
    val colorPalo = Color(carta.palo.colorArgb)
    val colorNumero = if (carta.palo == Palo.OROS) Color(0xFF8C5E00) else colorPalo
    val esCompacta = tamano == TamanoCarta.COMPACTA
    val etiquetaPie = if (esCompacta) {
        carta.palo.nombreUi
    } else {
        "${carta.nombreValor} · ${carta.palo.nombreUi}"
    }

    AnimatedPlayingCard(
        value = carta.numero.toString(),
        suit = carta.palo.nombreUi,
        isRedSuit = carta.palo == Palo.COPAS,
        isFaceUp = bocaArriba,
        modifier = modifier.size(width = tamano.ancho, height = tamano.alto),
        drawableRes = carta.obtenerDrawableRes(),
        paloFallback = carta.palo,
        isSelected = seleccionada,
        isHighlighted = resaltada,
        compact = esCompacta,
        suitColor = colorPalo,
        valueColor = colorNumero,
        footerText = etiquetaPie,
        enabled = habilitada,
        onClick = onClick,
        centerContent = {
            SimboloPalo(
                palo = carta.palo,
                tint = colorPalo,
                modifier = Modifier.size(tamano.tamanoPalo),
            )
        },
    )
}

@Composable
private fun BarraSalaRemota(
    estadoConexion: EstadoConexionWebSocket,
    infoSala: InfoSalaRemota?,
    onSalirSala: () -> Unit,
) {
    val extraColors = LocalPreviaExtraColors.current
    val (textoEstado, colorEstado) = when (estadoConexion) {
        is EstadoConexionWebSocket.Conectado -> "Conectado" to extraColors.win
        is EstadoConexionWebSocket.Conectando -> "Conectando…" to GoldLight
        is EstadoConexionWebSocket.Reconectando -> "Reconectando #${estadoConexion.intento}…" to GoldLight
        is EstadoConexionWebSocket.Error -> "Error de red" to extraColors.shot
        EstadoConexionWebSocket.Desconectado -> "Desconectado" to TextSecondary
    }

    Surface(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 6.dp),
        shape = RoundedCornerShape(14.dp),
        color = SurfaceCard.copy(alpha = 0.92f),
        border = BorderStroke(1.dp, GoldPirate.copy(alpha = 0.65f)),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 10.dp),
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
                    Text(
                        text = infoSala?.let { "SALA ${it.codigoSala}" } ?: "SALA ONLINE",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = GoldLight,
                    )
                    Surface(
                        shape = RoundedCornerShape(50),
                        color = DeepNavy,
                        border = BorderStroke(1.dp, colorEstado),
                    ) {
                        Text(
                            text = textoEstado,
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = colorEstado,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 2.dp),
                        )
                    }
                }
                TextButton(
                    onClick = onSalirSala,
                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                ) {
                    Text("Salir", color = TextSecondary, style = MaterialTheme.typography.labelMedium)
                }
            }

            if (infoSala != null && infoSala.jugadoresRemotos.isNotEmpty()) {
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(infoSala.jugadoresRemotos, key = { it.id }) { jugador ->
                        val esActivo = jugador.id == infoSala.jugadorActivoId
                        val esYo = jugador.id == infoSala.miJugadorId
                        val sufijoHost = if (jugador.esHost) " ★" else ""
                        val sufijoYo = if (esYo) " (Tú)" else ""
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = if (esActivo) GoldPirate else DeepNavy.copy(alpha = 0.8f),
                            contentColor = if (esActivo) DeepNavy else TextPrimary,
                            border = BorderStroke(
                                width = 1.dp,
                                color = if (jugador.conectado) BorderHighlight else extraColors.shot,
                            ),
                        ) {
                            Text(
                                text = "${jugador.nombre}$sufijoHost$sufijoYo · ${jugador.cantidadCartasMano}c · ${jugador.tragosTotales}t",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.SemiBold,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SeccionManoPrivadaRemota(
    manoPrivada: List<Carta>,
    cartaActual: CartaPiramide?,
    puedeAccionar: Boolean,
    idsSeleccionadas: Set<String>,
    onToggleCarta: (String) -> Unit,
    onDescartarSeleccionadas: () -> Unit,
) {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "Mi mano privada (${manoPrivada.size})",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = GoldLight,
            )
            if (puedeAccionar) {
                Surface(
                    shape = RoundedCornerShape(50),
                    color = GoldPirate,
                    contentColor = DeepNavy,
                ) {
                    Text(
                        text = "Tu turno",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.ExtraBold,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp),
                    )
                }
            }
        }

        OutlinedCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                if (manoPrivada.isEmpty()) {
                    Text(
                        text = "No tienes cartas en mano.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                } else {
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        contentPadding = PaddingValues(vertical = 6.dp),
                    ) {
                        items(manoPrivada, key = { it.id }) { carta ->
                            val coincide = cartaActual != null && carta.numero == cartaActual.carta.numero
                            val habilitada = puedeAccionar && coincide
                            CartaBarcoAnimada(
                                carta = carta,
                                bocaArriba = true,
                                seleccionada = habilitada && carta.id in idsSeleccionadas,
                                resaltada = coincide,
                                tamano = TamanoCarta.MEDIANA,
                                habilitada = habilitada,
                                onClick = if (habilitada) {
                                    { onToggleCarta(carta.id) }
                                } else {
                                    null
                                },
                            )
                        }
                    }

                    if (idsSeleccionadas.isNotEmpty() && cartaActual != null && puedeAccionar) {
                        val totalTragos = idsSeleccionadas.size * cartaActual.tragosAsignados
                        Button(
                            onClick = onDescartarSeleccionadas,
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(
                                "Descartar (${idsSeleccionadas.size}) · Repartir $totalTragos " +
                                    if (totalTragos == 1) "trago" else "tragos",
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PildoraInfo(texto: String) {
    Surface(
        shape = MaterialTheme.shapes.small,
        color = SurfaceCard.copy(alpha = 0.88f),
        contentColor = TextPrimary,
        border = BorderStroke(1.dp, BorderHighlight),
    ) {
        Text(
            text = texto,
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.SemiBold,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
        )
    }
}
