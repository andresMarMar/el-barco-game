package com.example.previa.core.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.example.previa.core.network.DEFAULT_LOCAL_WS_URL
import com.example.previa.core.network.DEFAULT_PROD_WS_URL
import com.example.previa.core.network.EntornoServidorWs
import com.example.previa.core.ui.theme.BorderHighlight
import com.example.previa.core.ui.theme.DeepNavy
import com.example.previa.core.ui.theme.GoldLight
import com.example.previa.core.ui.theme.GoldPirate
import com.example.previa.core.ui.theme.LocalPreviaExtraColors
import com.example.previa.core.ui.theme.PreviaTheme
import com.example.previa.core.ui.theme.SurfaceCard
import com.example.previa.core.ui.theme.TextPrimary
import com.example.previa.core.ui.theme.TextSecondary

/** URL WebSocket por defecto (producción WSS en Render). */
const val DEFAULT_BARCO_WS_URL: String = DEFAULT_PROD_WS_URL

private enum class ModoAccesoSala {
    UNIRSE,
    CREAR,
}

/**
 * Diálogo modal temático para crear una sala multijugador remota o unirse mediante código
 * de 4 letras y nombre de jugador.
 */
@Composable
fun UnirseOCrearSalaDialog(
    onCrearSala: (urlServidor: String, nombreHost: String) -> Unit,
    onUnirseSala: (urlServidor: String, codigoSala: String, nombreJugador: String) -> Unit,
    onDismiss: () -> Unit,
    urlInicial: String = DEFAULT_BARCO_WS_URL,
    nombreInicial: String = "",
) {
    val extraColors = LocalPreviaExtraColors.current
    var modo by remember { mutableStateOf(ModoAccesoSala.UNIRSE) }
    var entorno by remember(urlInicial) {
        mutableStateOf(
            if (urlInicial.trim().startsWith("wss://")) {
                EntornoServidorWs.PRODUCCION
            } else {
                EntornoServidorWs.LOCAL_LAN
            },
        )
    }
    var codigoSala by remember { mutableStateOf("") }
    var nombreJugador by remember(nombreInicial) { mutableStateOf(nombreInicial) }
    var urlServidor by remember(urlInicial) { mutableStateOf(urlInicial) }

    val nombreValido = nombreJugador.trim().isNotEmpty()
    val codigoValido = codigoSala.length == 4 && codigoSala.all { it in 'A'..'Z' }
    val urlValida = urlServidor.trim().startsWith("ws://") || urlServidor.trim().startsWith("wss://")
    val puedeConfirmar = nombreValido && urlValida && (modo == ModoAccesoSala.CREAR || codigoValido)

    val textFieldColors = OutlinedTextFieldDefaults.colors(
        focusedTextColor = TextPrimary,
        unfocusedTextColor = TextPrimary,
        focusedContainerColor = DeepNavy.copy(alpha = 0.72f),
        unfocusedContainerColor = DeepNavy.copy(alpha = 0.55f),
        focusedBorderColor = GoldPirate,
        unfocusedBorderColor = BorderHighlight,
        focusedLabelColor = GoldLight,
        unfocusedLabelColor = TextSecondary,
        focusedPlaceholderColor = TextSecondary,
        unfocusedPlaceholderColor = TextSecondary,
        cursorColor = GoldLight,
        errorBorderColor = extraColors.shot,
        errorLabelColor = extraColors.shot,
    )

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = SurfaceCard,
        titleContentColor = GoldLight,
        textContentColor = TextPrimary,
        shape = RoundedCornerShape(20.dp),
        title = {
            Text(
                text = "Sala Online · El Barco",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.ExtraBold,
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    listOf(
                        ModoAccesoSala.UNIRSE to "Unirse a sala",
                        ModoAccesoSala.CREAR to "Crear sala",
                    ).forEach { (opcion, etiqueta) ->
                        val seleccionado = modo == opcion
                        FilterChip(
                            selected = seleccionado,
                            onClick = { modo = opcion },
                            label = { Text(etiqueta, fontWeight = FontWeight.SemiBold) },
                            modifier = Modifier.weight(1f),
                            colors = FilterChipDefaults.filterChipColors(
                                containerColor = DeepNavy.copy(alpha = 0.7f),
                                labelColor = TextPrimary,
                                selectedContainerColor = GoldPirate,
                                selectedLabelColor = DeepNavy,
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                enabled = true,
                                selected = seleccionado,
                                borderColor = BorderHighlight,
                                selectedBorderColor = GoldLight,
                            ),
                        )
                    }
                }

                if (modo == ModoAccesoSala.UNIRSE) {
                    OutlinedTextField(
                        value = codigoSala,
                        onValueChange = { entrada ->
                            codigoSala = entrada
                                .uppercase()
                                .filter { it in 'A'..'Z' }
                                .take(4)
                        },
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true,
                        label = { Text("Código de sala (4 letras)") },
                        placeholder = { Text("Ej. BARC") },
                        isError = codigoSala.isNotEmpty() && !codigoValido,
                        supportingText = {
                            Text(
                                text = "${codigoSala.length} / 4 letras",
                                color = TextSecondary,
                            )
                        },
                        colors = textFieldColors,
                        keyboardOptions = KeyboardOptions(
                            capitalization = KeyboardCapitalization.Characters,
                            imeAction = ImeAction.Next,
                        ),
                    )
                }

                OutlinedTextField(
                    value = nombreJugador,
                    onValueChange = { nombreJugador = it },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    label = { Text("Nombre del jugador") },
                    placeholder = { Text("Ej. Capitán Ana") },
                    colors = textFieldColors,
                    keyboardOptions = KeyboardOptions(
                        capitalization = KeyboardCapitalization.Words,
                        imeAction = ImeAction.Next,
                    ),
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    EntornoServidorWs.entries.forEach { opcionEntorno ->
                        val seleccionado = entorno == opcionEntorno
                        FilterChip(
                            selected = seleccionado,
                            onClick = {
                                entorno = opcionEntorno
                                urlServidor = opcionEntorno.urlDefecto
                            },
                            label = {
                                Text(
                                    text = opcionEntorno.etiqueta,
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                )
                            },
                            modifier = Modifier.weight(1f),
                            colors = FilterChipDefaults.filterChipColors(
                                containerColor = DeepNavy.copy(alpha = 0.7f),
                                labelColor = TextSecondary,
                                selectedContainerColor = extraColors.glow.copy(alpha = 0.24f),
                                selectedLabelColor = GoldLight,
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                enabled = true,
                                selected = seleccionado,
                                borderColor = BorderHighlight,
                                selectedBorderColor = extraColors.glow,
                            ),
                        )
                    }
                }

                OutlinedTextField(
                    value = urlServidor,
                    onValueChange = { urlServidor = it },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    label = { Text("Servidor WebSocket") },
                    placeholder = {
                        Text(
                            if (entorno == EntornoServidorWs.PRODUCCION) {
                                DEFAULT_PROD_WS_URL
                            } else {
                                DEFAULT_LOCAL_WS_URL
                            },
                        )
                    },
                    isError = urlServidor.isNotBlank() && !urlValida,
                    supportingText = {
                        Text(
                            text = if (entorno == EntornoServidorWs.PRODUCCION) {
                                "Servidor en la nube listo por defecto (Render WSS)"
                            } else {
                                "Desarrollo local: usa 10.0.2.2 (emulador) o la IP LAN del PC"
                            },
                            color = TextSecondary,
                        )
                    },
                    colors = textFieldColors,
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                )
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    if (modo == ModoAccesoSala.CREAR) {
                        onCrearSala(urlServidor.trim(), nombreJugador.trim())
                    } else {
                        onUnirseSala(urlServidor.trim(), codigoSala, nombreJugador.trim())
                    }
                },
                enabled = puedeConfirmar,
                colors = ButtonDefaults.buttonColors(
                    containerColor = GoldPirate,
                    contentColor = DeepNavy,
                    disabledContainerColor = BorderHighlight.copy(alpha = 0.5f),
                    disabledContentColor = TextSecondary,
                ),
            ) {
                Text(
                    text = if (modo == ModoAccesoSala.CREAR) "Crear sala" else "Unirse",
                    fontWeight = FontWeight.ExtraBold,
                )
            }
        },
        dismissButton = {
            TextButton(
                onClick = onDismiss,
                border = BorderStroke(1.dp, BorderHighlight.copy(alpha = 0.6f)),
            ) {
                Text("Cancelar", color = TextSecondary)
            }
        },
    )
}

@Preview(showBackground = true)
@Composable
private fun UnirseOCrearSalaDialogPreview() {
    PreviaTheme {
        UnirseOCrearSalaDialog(
            onCrearSala = { _, _ -> },
            onUnirseSala = { _, _, _ -> },
            onDismiss = {},
            nombreInicial = "Ana",
        )
    }
}
