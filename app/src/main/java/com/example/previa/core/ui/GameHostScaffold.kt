package com.example.previa.core.ui

import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.contentColorFor
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.style.TextOverflow
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.emptyFlow

/**
 * Scaffold reutilizable para cualquier juego de la app.
 *
 * Incluye `TopAppBar` (volver, título del juego, reglas y reinicio) y `SnackbarHost`
 * conectado al flujo de mensajes de un solo consumo del ViewModel activo.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GameHostScaffold(
    tituloJuego: String,
    onVolver: () -> Unit,
    onVerReglas: () -> Unit,
    onReiniciar: () -> Unit,
    modifier: Modifier = Modifier,
    mensajesSnackbar: Flow<String> = emptyFlow(),
    onMensajeConsumido: () -> Unit = {},
    confirmarReinicio: Boolean = true,
    bottomBar: @Composable () -> Unit = {},
    containerColor: Color = MaterialTheme.colorScheme.background,
    contentColor: Color = contentColorFor(containerColor),
    topBarContainerColor: Color = MaterialTheme.colorScheme.surface,
    topBarContentColor: Color = MaterialTheme.colorScheme.onSurface,
    topBarActionColor: Color = topBarContentColor,
    content: @Composable (PaddingValues) -> Unit,
) {
    val snackbarHostState = remember { SnackbarHostState() }
    var mostrarDialogoReinicio by remember { mutableStateOf(false) }

    LaunchedEffect(mensajesSnackbar) {
        mensajesSnackbar.collectLatest { mensaje ->
            snackbarHostState.showSnackbar(
                message = mensaje,
                withDismissAction = true,
            )
            onMensajeConsumido()
        }
    }

    Scaffold(
        modifier = modifier,
        containerColor = containerColor,
        contentColor = contentColor,
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = tituloJuego,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                },
                navigationIcon = {
                    IconButton(onClick = onVolver) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = "Volver al menú",
                        )
                    }
                },
                actions = {
                    IconButton(onClick = onVerReglas) {
                        Icon(
                            imageVector = Icons.Default.Info,
                            contentDescription = "Ver reglas",
                        )
                    }
                    IconButton(
                        onClick = {
                            if (confirmarReinicio) {
                                mostrarDialogoReinicio = true
                            } else {
                                onReiniciar()
                            }
                        },
                    ) {
                        Icon(
                            imageVector = Icons.Default.Refresh,
                            contentDescription = "Reiniciar partida",
                        )
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = topBarContainerColor,
                    titleContentColor = topBarContentColor,
                    navigationIconContentColor = topBarActionColor,
                    actionIconContentColor = topBarActionColor,
                ),
            )
        },
        snackbarHost = { SnackbarHost(hostState = snackbarHostState) },
        bottomBar = bottomBar,
        content = content,
    )

    if (mostrarDialogoReinicio) {
        AlertDialog(
            onDismissRequest = { mostrarDialogoReinicio = false },
            title = { Text("¿Reiniciar partida?") },
            text = { Text("Se barajará de nuevo y se perderá el progreso actual.") },
            confirmButton = {
                TextButton(
                    onClick = {
                        mostrarDialogoReinicio = false
                        onReiniciar()
                    },
                ) {
                    Text("Reiniciar")
                }
            },
            dismissButton = {
                TextButton(onClick = { mostrarDialogoReinicio = false }) {
                    Text("Cancelar")
                }
            },
        )
    }
}
