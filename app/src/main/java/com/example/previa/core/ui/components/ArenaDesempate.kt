package com.example.previa.core.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.previa.core.model.Carta
import com.example.previa.core.model.DesempateState
import com.example.previa.core.model.Palo
import com.example.previa.core.model.obtenerDrawableRes
import com.example.previa.core.ui.SimboloPalo
import com.example.previa.core.ui.theme.BorderHighlight
import com.example.previa.core.ui.theme.CrimsonShot
import com.example.previa.core.ui.theme.DeepNavy
import com.example.previa.core.ui.theme.EmeraldWin
import com.example.previa.core.ui.theme.GoldLight
import com.example.previa.core.ui.theme.GoldPirate
import com.example.previa.core.ui.theme.LocalPreviaExtraColors
import com.example.previa.core.ui.theme.PreviaTheme
import com.example.previa.core.ui.theme.SurfaceCard
import com.example.previa.core.ui.theme.TextPrimary
import com.example.previa.core.ui.theme.TextSecondary

/**
 * Arena interactiva para el «Duelo de Desempate» (la carta más alta pierde y bebe).
 *
 * - Muestra a los contrincantes frente a frente con [AnimatedPlayingCard].
 * - Las cartas permanecen boca abajo hasta que todos extraen y `estado.resuelto == true`,
 *   ejecutando entonces un volteo 3D sincronizado.
 * - Al resolverse, resalta la carta perdedora con borde [CrimsonShot] y superpone
 *   [PulsingDrinkBadge].
 */
@Composable
fun ArenaDesempate(
    estado: DesempateState,
    nombresPorId: Map<String, String>,
    onSacarCarta: (jugadorId: String) -> Unit,
    onConfirmarFin: () -> Unit,
    modifier: Modifier = Modifier,
    tragosPenalizacion: Int = 1,
    textoBotonContinuar: String = "Continuar partida",
    jugadorLocalId: String? = null,
    puedeSacarOverride: Boolean? = null,
    puedeConfirmarFin: Boolean = true,
) {
    val extraColors = LocalPreviaExtraColors.current
    val esModoRemoto = jugadorLocalId != null || puedeSacarOverride != null
    val turnoJugadorId = if (esModoRemoto) {
        jugadorLocalId ?: estado.siguienteJugadorEnSacarId
    } else {
        estado.siguienteJugadorEnSacarId
    }
    val turnoJugadorNombre = turnoJugadorId?.let { nombresPorId[it] ?: it }
    val puedeSacar = if (puedeSacarOverride != null) {
        !estado.resuelto && puedeSacarOverride && turnoJugadorId != null
    } else {
        !estado.resuelto && turnoJugadorId != null && estado.cartasExtraidas[turnoJugadorId] == null
    }

    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        border = BorderStroke(1.5.dp, GoldPirate.copy(alpha = 0.8f)),
        colors = CardDefaults.cardColors(
            containerColor = SurfaceCard.copy(alpha = 0.94f),
            contentColor = TextPrimary,
        ),
        elevation = CardDefaults.cardElevation(defaultElevation = 8.dp),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 18.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            // Cabecera temática del duelo
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        text = "DUELO DE DESEMPATE",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.ExtraBold,
                        letterSpacing = 1.sp,
                        color = GoldLight,
                        textAlign = TextAlign.Center,
                    )
                    if (estado.ronda > 1) {
                        Surface(
                            shape = RoundedCornerShape(50),
                            color = GoldPirate,
                            contentColor = DeepNavy,
                        ) {
                            Text(
                                text = "Ronda ${estado.ronda}",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.ExtraBold,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp),
                            )
                        }
                    }
                }

                Text(
                    text = "La carta más alta pierde (bebe)",
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Medium,
                    color = TextSecondary,
                    textAlign = TextAlign.Center,
                )
            }

            // Aviso de empate exacto al iniciar nueva ronda
            if (!estado.resuelto && estado.mensajeResultado != null) {
                Surface(
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                    color = DeepNavy.copy(alpha = 0.85f),
                    border = BorderStroke(1.dp, GoldPirate),
                ) {
                    Text(
                        text = estado.mensajeResultado,
                        style = MaterialTheme.typography.bodySmall,
                        fontWeight = FontWeight.SemiBold,
                        color = GoldLight,
                        textAlign = TextAlign.Center,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                    )
                }
            }

            // Zona central: contrincantes frente a frente en Row
            if (estado.contendientesIds.size == 2) {
                val idIzq = estado.contendientesIds[0]
                val idDer = estado.contendientesIds[1]
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.Top,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    TarjetaContrincanteDesempate(
                        nombre = nombresPorId[idIzq] ?: idIzq,
                        carta = estado.cartasExtraidas[idIzq],
                        esTurnoActual = !estado.resuelto && turnoJugadorId == idIzq,
                        dueloResuelto = estado.resuelto,
                        esPerdedor = estado.resuelto && estado.perdedorId == idIzq,
                        tragosPenalizacion = tragosPenalizacion,
                        modifier = Modifier.weight(1f),
                    )

                    Surface(
                        modifier = Modifier
                            .padding(top = 64.dp)
                            .size(34.dp),
                        shape = CircleShape,
                        color = DeepNavy,
                        border = BorderStroke(1.5.dp, GoldPirate),
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Text(
                                text = "VS",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.ExtraBold,
                                color = GoldLight,
                            )
                        }
                    }

                    TarjetaContrincanteDesempate(
                        nombre = nombresPorId[idDer] ?: idDer,
                        carta = estado.cartasExtraidas[idDer],
                        esTurnoActual = !estado.resuelto && turnoJugadorId == idDer,
                        dueloResuelto = estado.resuelto,
                        esPerdedor = estado.resuelto && estado.perdedorId == idDer,
                        tragosPenalizacion = tragosPenalizacion,
                        modifier = Modifier.weight(1f),
                    )
                }
            } else {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(12.dp, Alignment.CenterHorizontally),
                    verticalAlignment = Alignment.Top,
                ) {
                    estado.contendientesIds.forEach { jugadorId ->
                        TarjetaContrincanteDesempate(
                            nombre = nombresPorId[jugadorId] ?: jugadorId,
                            carta = estado.cartasExtraidas[jugadorId],
                            esTurnoActual = !estado.resuelto && turnoJugadorId == jugadorId,
                            dueloResuelto = estado.resuelto,
                            esPerdedor = estado.resuelto && estado.perdedorId == jugadorId,
                            tragosPenalizacion = tragosPenalizacion,
                            modifier = Modifier.width(126.dp),
                        )
                    }
                }
            }

            // Zona de control inferior
            if (estado.resuelto) {
                estado.mensajeResultado?.let { mensaje ->
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                        color = DeepNavy.copy(alpha = 0.85f),
                        border = BorderStroke(1.5.dp, extraColors.shot),
                    ) {
                        Text(
                            text = mensaje,
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Bold,
                            color = TextPrimary,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                        )
                    }
                }

                Button(
                    onClick = onConfirmarFin,
                    enabled = puedeConfirmarFin,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(54.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = GoldPirate,
                        contentColor = DeepNavy,
                        disabledContainerColor = BorderHighlight.copy(alpha = 0.45f),
                        disabledContentColor = TextSecondary,
                    ),
                ) {
                    Text(
                        text = if (puedeConfirmarFin) {
                            textoBotonContinuar.uppercase()
                        } else {
                            "ESPERANDO AL HOST..."
                        },
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.ExtraBold,
                        letterSpacing = 0.8.sp,
                    )
                }
            } else {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    val textoTurno = when {
                        esModoRemoto && puedeSacar ->
                            "¡Tu turno! Pulsa para sacar tu carta"
                        esModoRemoto ->
                            "Esperando a los demás contrincantes..."
                        turnoJugadorNombre != null ->
                            "Turno de $turnoJugadorNombre · Pulsa para sacar"
                        else -> null
                    }
                    if (textoTurno != null) {
                        Surface(
                            shape = RoundedCornerShape(50),
                            color = DeepNavy.copy(alpha = 0.85f),
                            border = BorderStroke(1.dp, extraColors.glow.copy(alpha = 0.8f)),
                        ) {
                            Text(
                                text = textoTurno,
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = GoldLight,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 6.dp),
                            )
                        }
                    }

                    Button(
                        onClick = { turnoJugadorId?.let(onSacarCarta) },
                        enabled = puedeSacar,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(56.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = GoldPirate,
                            contentColor = DeepNavy,
                            disabledContainerColor = BorderHighlight.copy(alpha = 0.45f),
                            disabledContentColor = TextSecondary,
                        ),
                    ) {
                        Text(
                            text = "SACAR CARTA",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 1.sp,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun TarjetaContrincanteDesempate(
    nombre: String,
    carta: Carta?,
    esTurnoActual: Boolean,
    dueloResuelto: Boolean,
    esPerdedor: Boolean,
    tragosPenalizacion: Int,
    modifier: Modifier = Modifier,
) {
    val extraColors = LocalPreviaExtraColors.current
    val cartaLista = carta != null
    val cartaRevelada = dueloResuelto && carta != null

    val textoEstado = when {
        dueloResuelto && esPerdedor -> "¡Pierde y bebe!"
        dueloResuelto -> "A salvo"
        cartaLista -> "¡Carta lista!"
        else -> "Esperando carta..."
    }

    val colorEstado = when {
        dueloResuelto && esPerdedor -> CrimsonShot
        dueloResuelto -> EmeraldWin
        cartaLista -> GoldLight
        esTurnoActual -> extraColors.glow
        else -> TextSecondary
    }

    val bordeContenedor = when {
        dueloResuelto && esPerdedor -> BorderStroke(1.5.dp, CrimsonShot)
        esTurnoActual -> BorderStroke(1.5.dp, GoldPirate)
        else -> BorderStroke(1.dp, BorderHighlight.copy(alpha = 0.6f))
    }

    val colorPalo = carta?.let { Color(it.palo.colorArgb) }
    val colorValor = carta?.let {
        if (it.palo == Palo.OROS) Color(0xFF8C5E00) else Color(it.palo.colorArgb)
    }

    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(14.dp),
        color = DeepNavy.copy(alpha = 0.65f),
        border = bordeContenedor,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 8.dp, vertical = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text(
                text = nombre,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.ExtraBold,
                color = if (esPerdedor) GoldLight else TextPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                textAlign = TextAlign.Center,
            )

            Text(
                text = textoEstado,
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = colorEstado,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                textAlign = TextAlign.Center,
            )

            Spacer(modifier = Modifier.height(2.dp))

            Box(
                modifier = Modifier.padding(bottom = if (esPerdedor) 14.dp else 2.dp),
                contentAlignment = Alignment.Center,
            ) {
                AnimatedPlayingCard(
                    value = carta?.numero?.toString() ?: "?",
                    suit = carta?.palo?.nombreUi ?: "",
                    isRedSuit = carta?.palo == Palo.COPAS,
                    isFaceUp = cartaRevelada,
                    modifier = Modifier.size(width = 86.dp, height = 124.dp),
                    drawableRes = carta?.takeIf { cartaRevelada }?.obtenerDrawableRes(),
                    paloFallback = carta?.palo,
                    isSelected = esPerdedor,
                    isHighlighted = cartaLista && !dueloResuelto,
                    suitColor = colorPalo,
                    valueColor = colorValor,
                    borderColor = if (esPerdedor) CrimsonShot else null,
                    footerText = carta?.let { "${it.nombreValor} · ${it.palo.nombreUi}" } ?: "",
                    centerContent = carta?.let { c ->
                        {
                            SimboloPalo(
                                palo = c.palo,
                                tint = Color(c.palo.colorArgb),
                                modifier = Modifier.size(34.dp),
                            )
                        }
                    },
                )

                if (esPerdedor) {
                    PulsingDrinkBadge(
                        drinkCount = tragosPenalizacion,
                        modifier = Modifier
                            .align(Alignment.BottomCenter)
                            .offset(y = 14.dp),
                    )
                }
            }
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun ArenaDesempateEnCursoPreview() {
    PreviaTheme {
        AnimatedPirateBackground {
            Box(modifier = Modifier.padding(16.dp)) {
                ArenaDesempate(
                    estado = DesempateState(
                        contendientesIds = listOf("j1", "j2"),
                        cartasExtraidas = mapOf(
                            "j1" to Carta("OROS_7", 7, Palo.OROS),
                            "j2" to null,
                        ),
                        ronda = 2,
                        mensajeResultado = "¡Empate a 5 (5)! Ronda 2: volved a sacar carta.",
                    ),
                    nombresPorId = mapOf("j1" to "Ana", "j2" to "Carlos"),
                    onSacarCarta = {},
                    onConfirmarFin = {},
                )
            }
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun ArenaDesempateResueltoPreview() {
    PreviaTheme {
        AnimatedPirateBackground {
            Box(modifier = Modifier.padding(16.dp)) {
                ArenaDesempate(
                    estado = DesempateState(
                        contendientesIds = listOf("j1", "j2"),
                        cartasExtraidas = mapOf(
                            "j1" to Carta("COPAS_4", 4, Palo.COPAS),
                            "j2" to Carta("ESPADAS_12", 12, Palo.ESPADAS),
                        ),
                        ronda = 1,
                        perdedorId = "j2",
                        resuelto = true,
                        mensajeResultado = "Carlos pierde con Rey de Espadas y bebe.",
                    ),
                    nombresPorId = mapOf("j1" to "Ana", "j2" to "Carlos"),
                    onSacarCarta = {},
                    onConfirmarFin = {},
                    textoBotonContinuar = "Ir al Barco",
                )
            }
        }
    }
}
