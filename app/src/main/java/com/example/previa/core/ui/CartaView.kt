package com.example.previa.core.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.previa.core.model.Carta
import com.example.previa.core.model.Palo
import com.example.previa.core.ui.theme.PreviaTheme
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** Escalas predefinidas para reutilizar [CartaView] en pirámide, manos y pantalla del Barco. */
enum class TamanoCarta(
    val ancho: Dp,
    val alto: Dp,
    val radioEsquina: Dp,
    val tamanoNumero: TextUnit,
    val tamanoPalo: Dp,
    val tamanoEtiqueta: TextUnit,
) {
    COMPACTA(54.dp, 78.dp, 7.dp, 12.sp, 22.dp, 8.sp),
    MEDIANA(76.dp, 110.dp, 10.dp, 15.sp, 32.dp, 10.sp),
    GRANDE(110.dp, 158.dp, 12.dp, 20.sp, 46.dp, 13.sp),
}

private val FondoAnverso = Color(0xFFFFFDF7)
private val BordeNeutroAnverso = Color(0xFFD5CEC2)
private val FondoReverso = Color(0xFF1A2B4C)
private val AcentoReverso = Color(0xFFD4AF37)
private val TextoOscuroCarta = Color(0xFF231F20)

/**
 * Carta de la baraja española reutilizable (boca arriba o boca abajo).
 *
 * - Usa [Palo.colorArgb] para colorear el símbolo y los acentos del palo.
 * - Soporta [seleccionada] (resaltado fuerte + elevación + indicador) y [resaltada]
 *   (borde acentuado para cartas jugables/coincidentes).
 */
@Composable
fun CartaView(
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
    val forma = RoundedCornerShape(tamano.radioEsquina)
    val descripcion = if (bocaArriba) carta.nombreLegible else "Carta boca abajo"

    val borde = when {
        seleccionada -> BorderStroke(2.5.dp, colorPalo)
        bocaArriba && resaltada -> BorderStroke(2.dp, colorPalo)
        bocaArriba -> BorderStroke(1.dp, BordeNeutroAnverso)
        else -> BorderStroke(1.5.dp, AcentoReverso.copy(alpha = 0.85f))
    }

    val colorFondo = when {
        !bocaArriba -> FondoReverso
        seleccionada -> colorPalo.copy(alpha = 0.12f)
        else -> FondoAnverso
    }

    val elevacion = when {
        seleccionada -> 8.dp
        bocaArriba && resaltada -> 4.dp
        else -> 2.dp
    }

    val clickableModifier = if (onClick != null) {
        Modifier.clickable(enabled = habilitada, onClick = onClick)
    } else {
        Modifier
    }

    Surface(
        modifier = modifier
            .offset(y = if (seleccionada) (-5).dp else 0.dp)
            .size(width = tamano.ancho, height = tamano.alto)
            .clip(forma)
            .then(clickableModifier)
            .semantics { contentDescription = descripcion },
        shape = forma,
        color = if (bocaArriba) FondoAnverso else FondoReverso,
        border = borde,
        shadowElevation = elevacion,
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(colorFondo),
        ) {
            if (bocaArriba) {
                ContenidoAnverso(
                    carta = carta,
                    colorPalo = colorPalo,
                    tamano = tamano,
                    seleccionada = seleccionada,
                )
            } else {
                ContenidoReverso()
            }
        }
    }
}

@Composable
private fun ContenidoAnverso(
    carta: Carta,
    colorPalo: Color,
    tamano: TamanoCarta,
    seleccionada: Boolean,
) {
    val relleno = if (tamano == TamanoCarta.COMPACTA) 4.dp else 6.dp
    val colorTextoNumero = if (carta.palo == Palo.OROS) Color(0xFF8C5E00) else colorPalo

    Box(
        modifier = Modifier
            .fillMaxSize()
            .padding(relleno),
    ) {
        // Esquina superior izquierda: valor numérico (clave para par/impar y comparaciones).
        Text(
            text = carta.numero.toString(),
            color = colorTextoNumero,
            fontSize = tamano.tamanoNumero,
            fontWeight = FontWeight.ExtraBold,
            lineHeight = tamano.tamanoNumero,
            modifier = Modifier.align(Alignment.TopStart),
        )

        // Indicador de selección en la esquina superior derecha.
        if (seleccionada) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .size(if (tamano == TamanoCarta.COMPACTA) 14.dp else 18.dp)
                    .clip(CircleShape)
                    .background(colorPalo),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Default.Check,
                    contentDescription = null,
                    tint = Color.White,
                    modifier = Modifier.size(if (tamano == TamanoCarta.COMPACTA) 10.dp else 12.dp),
                )
            }
        }

        // Centro: emblema del palo.
        SimboloPalo(
            palo = carta.palo,
            tint = colorPalo,
            modifier = Modifier
                .align(Alignment.Center)
                .size(tamano.tamanoPalo),
        )

        // Pie: nombre legible (p. ej. "Sota · Oros" o "5 de Copas" en formato compacto).
        val etiquetaPie = if (tamano == TamanoCarta.COMPACTA) {
            carta.palo.nombreUi
        } else {
            "${carta.nombreValor} · ${carta.palo.nombreUi}"
        }
        Text(
            text = etiquetaPie,
            color = TextoOscuroCarta,
            fontSize = tamano.tamanoEtiqueta,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth(),
        )
    }
}

@Composable
private fun ContenidoReverso() {
    Canvas(modifier = Modifier.fillMaxSize()) {
        val margen = size.minDimension * 0.10f
        val anchoInterior = size.width - margen * 2f
        val altoInterior = size.height - margen * 2f

        // Marco ornamental dorado.
        drawRoundRect(
            color = AcentoReverso.copy(alpha = 0.75f),
            topLeft = Offset(margen, margen),
            size = Size(anchoInterior, altoInterior),
            cornerRadius = CornerRadius(margen * 0.6f, margen * 0.6f),
            style = Stroke(width = 1.5.dp.toPx()),
        )

        // Rombo central clásico.
        val cx = size.width / 2f
        val cy = size.height / 2f
        val rx = anchoInterior * 0.28f
        val ry = altoInterior * 0.24f
        val rombo = Path().apply {
            moveTo(cx, cy - ry)
            lineTo(cx + rx, cy)
            lineTo(cx, cy + ry)
            lineTo(cx - rx, cy)
            close()
        }
        drawPath(path = rombo, color = AcentoReverso.copy(alpha = 0.25f))
        drawPath(
            path = rombo,
            color = AcentoReverso.copy(alpha = 0.85f),
            style = Stroke(width = 1.25.dp.toPx()),
        )
        drawCircle(
            color = AcentoReverso,
            radius = size.minDimension * 0.06f,
            center = Offset(cx, cy),
        )
    }
}

/**
 * Icono vectorial dibujado con [Canvas] para cada palo de la baraja española.
 * Reutilizable en [CartaView] y en el selector de palos del Paso 4 de El Barco.
 */
@Composable
fun SimboloPalo(
    palo: Palo,
    modifier: Modifier = Modifier,
    tint: Color = Color(palo.colorArgb),
) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val cx = w / 2f
        val cy = h / 2f
        val trazo = (size.minDimension * 0.09f).coerceAtLeast(1.5f)

        when (palo) {
            Palo.OROS -> {
                val radioExt = size.minDimension * 0.42f
                val radioInt = size.minDimension * 0.25f
                drawCircle(color = tint, radius = radioExt, center = Offset(cx, cy))
                drawCircle(
                    color = FondoAnverso,
                    radius = radioInt,
                    center = Offset(cx, cy),
                    style = Stroke(width = trazo * 0.7f),
                )
                for (i in 0 until 8) {
                    val angulo = i * (PI / 4.0)
                    val x1 = cx + (radioInt * 0.35f) * cos(angulo).toFloat()
                    val y1 = cy + (radioInt * 0.35f) * sin(angulo).toFloat()
                    val x2 = cx + (radioInt * 0.85f) * cos(angulo).toFloat()
                    val y2 = cy + (radioInt * 0.85f) * sin(angulo).toFloat()
                    drawLine(
                        color = FondoAnverso,
                        start = Offset(x1, y1),
                        end = Offset(x2, y2),
                        strokeWidth = trazo * 0.65f,
                        cap = StrokeCap.Round,
                    )
                }
            }

            Palo.COPAS -> {
                // Cáliz: copa superior, tallo central y base.
                val copa = Path().apply {
                    moveTo(w * 0.18f, h * 0.14f)
                    lineTo(w * 0.82f, h * 0.14f)
                    cubicTo(w * 0.82f, h * 0.56f, w * 0.58f, h * 0.60f, cx, h * 0.62f)
                    cubicTo(w * 0.42f, h * 0.60f, w * 0.18f, h * 0.56f, w * 0.18f, h * 0.14f)
                    close()
                }
                drawPath(path = copa, color = tint)
                drawLine(
                    color = tint,
                    start = Offset(cx, h * 0.58f),
                    end = Offset(cx, h * 0.84f),
                    strokeWidth = trazo * 1.4f,
                    cap = StrokeCap.Round,
                )
                drawLine(
                    color = tint,
                    start = Offset(w * 0.26f, h * 0.86f),
                    end = Offset(w * 0.74f, h * 0.86f),
                    strokeWidth = trazo * 1.5f,
                    cap = StrokeCap.Round,
                )
            }

            Palo.ESPADAS -> {
                // Hoja puntiaguda, guarda horizontal y empuñadura.
                val hoja = Path().apply {
                    moveTo(cx, h * 0.08f)
                    lineTo(w * 0.62f, h * 0.24f)
                    lineTo(w * 0.56f, h * 0.68f)
                    lineTo(w * 0.44f, h * 0.68f)
                    lineTo(w * 0.38f, h * 0.24f)
                    close()
                }
                drawPath(path = hoja, color = tint)
                drawLine(
                    color = tint,
                    start = Offset(w * 0.20f, h * 0.68f),
                    end = Offset(w * 0.80f, h * 0.68f),
                    strokeWidth = trazo * 1.4f,
                    cap = StrokeCap.Round,
                )
                drawLine(
                    color = tint,
                    start = Offset(cx, h * 0.68f),
                    end = Offset(cx, h * 0.88f),
                    strokeWidth = trazo * 1.25f,
                    cap = StrokeCap.Round,
                )
                drawCircle(
                    color = tint,
                    radius = trazo * 0.95f,
                    center = Offset(cx, h * 0.90f),
                )
            }

            Palo.BASTOS -> {
                // Garrote estilizado con dos brotes laterales.
                val maza = Path().apply {
                    moveTo(w * 0.36f, h * 0.14f)
                    cubicTo(w * 0.36f, h * 0.06f, w * 0.64f, h * 0.06f, w * 0.64f, h * 0.14f)
                    lineTo(w * 0.58f, h * 0.88f)
                    cubicTo(w * 0.58f, h * 0.94f, w * 0.42f, h * 0.94f, w * 0.42f, h * 0.88f)
                    close()
                }
                drawPath(path = maza, color = tint)
                drawCircle(color = tint, radius = w * 0.11f, center = Offset(w * 0.30f, h * 0.34f))
                drawCircle(color = tint, radius = w * 0.11f, center = Offset(w * 0.70f, h * 0.54f))
            }
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun CartaViewPreview() {
    PreviaTheme {
        Row(
            modifier = Modifier.padding(12.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            CartaView(
                carta = Carta("OROS_12", 12, Palo.OROS),
                bocaArriba = true,
                seleccionada = true,
            )
            CartaView(
                carta = Carta("COPAS_5", 5, Palo.COPAS),
                bocaArriba = true,
                resaltada = true,
            )
            CartaView(
                carta = Carta("ESPADAS_1", 1, Palo.ESPADAS),
                bocaArriba = false,
            )
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                CartaView(
                    carta = Carta("BASTOS_10", 10, Palo.BASTOS),
                    bocaArriba = true,
                    tamano = TamanoCarta.COMPACTA,
                )
            }
        }
    }
}
