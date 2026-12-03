package com.example.previa.core.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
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
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.previa.R
import com.example.previa.core.model.DRAWABLE_CARTA_NO_DISPONIBLE
import com.example.previa.core.model.Palo
import com.example.previa.core.ui.SimboloPalo
import com.example.previa.core.ui.theme.BorderHighlight
import com.example.previa.core.ui.theme.DeepNavy
import com.example.previa.core.ui.theme.GoldLight
import com.example.previa.core.ui.theme.GoldPirate
import com.example.previa.core.ui.theme.LocalPreviaExtraColors
import com.example.previa.core.ui.theme.PreviaTheme
import com.example.previa.core.ui.theme.TextPrimary

private val CardFrontBackground = Color(0xFFFFFDF7)

/**
 * Carta interactiva con volteo 3D en el eje Y (`600 ms`, [FastOutSlowInEasing]).
 *
 * - Reverso oscuro con marco dorado de temática náutica/pirata.
 * - Anverso con corrección de espejo (`rotationY = 180f`) que renderiza la ilustración clásica
 *   de la baraja española mediante [drawableRes], o un fallback visual de alta visibilidad
 *   (borde interior, números en las esquinas y símbolo del palo) si no hay recurso asignado.
 * - Soporta [borderColor] opcional para resaltar cartas especiales (p. ej. perdedor en desempates).
 */
@Composable
fun AnimatedPlayingCard(
    value: String,
    suit: String,
    isRedSuit: Boolean,
    isFaceUp: Boolean,
    modifier: Modifier = Modifier,
    drawableRes: Int? = null,
    paloFallback: Palo? = null,
    isSelected: Boolean = false,
    isHighlighted: Boolean = false,
    compact: Boolean = false,
    suitColor: Color? = null,
    valueColor: Color? = null,
    borderColor: Color? = null,
    footerText: String = suit,
    enabled: Boolean = true,
    onClick: (() -> Unit)? = null,
    centerContent: (@Composable () -> Unit)? = null,
) {
    val extraColors = LocalPreviaExtraColors.current
    val resolvedSuitColor = suitColor ?: if (isRedSuit) extraColors.shot else DeepNavy
    val resolvedValueColor = valueColor ?: resolvedSuitColor

    val rotation by animateFloatAsState(
        targetValue = if (isFaceUp) 180f else 0f,
        animationSpec = tween(
            durationMillis = 600,
            easing = FastOutSlowInEasing,
        ),
        label = "AnimatedPlayingCardRotationY",
    )

    val liftOffset by animateDpAsState(
        targetValue = if (isSelected && isFaceUp) (-5).dp else 0.dp,
        animationSpec = tween(
            durationMillis = 200,
            easing = FastOutSlowInEasing,
        ),
        label = "AnimatedPlayingCardLift",
    )

    val showingFront = rotation > 90f
    val cornerRadius = if (compact) 7.dp else 10.dp
    val shape = RoundedCornerShape(cornerRadius)
    val description = if (isFaceUp) "$value de $suit" else "Carta boca abajo"

    val borderStroke = when {
        !showingFront -> BorderStroke(1.5.dp, extraColors.cardBorder)
        borderColor != null -> BorderStroke(2.5.dp, borderColor)
        isSelected -> BorderStroke(2.5.dp, GoldPirate)
        isHighlighted -> BorderStroke(2.dp, resolvedSuitColor)
        else -> BorderStroke(1.dp, BorderHighlight.copy(alpha = 0.45f))
    }

    val shadowElevation = when {
        showingFront && isSelected -> 8.dp
        showingFront && isHighlighted -> 5.dp
        else -> 3.dp
    }

    val clickableModifier = if (onClick != null) {
        Modifier.clickable(enabled = enabled, onClick = onClick)
    } else {
        Modifier
    }

    Surface(
        modifier = modifier
            .defaultMinSize(
                minWidth = if (compact) 54.dp else 76.dp,
                minHeight = if (compact) 78.dp else 110.dp,
            )
            .offset(y = liftOffset)
            .graphicsLayer {
                rotationY = rotation
                cameraDistance = 12f * density
            }
            .clip(shape)
            .then(clickableModifier)
            .semantics { contentDescription = description },
        shape = shape,
        color = if (showingFront) CardFrontBackground else extraColors.cardBack,
        border = borderStroke,
        shadowElevation = shadowElevation,
    ) {
        if (showingFront) {
            val frontModifier = Modifier
                .fillMaxSize()
                .graphicsLayer { rotationY = 180f }

            if (drawableRes != null && drawableRes != DRAWABLE_CARTA_NO_DISPONIBLE) {
                PlayingCardDrawableFront(
                    drawableRes = drawableRes,
                    description = description,
                    shape = shape,
                    isSelected = isSelected,
                    compact = compact,
                    modifier = frontModifier,
                )
            } else {
                CartaEspanolaFallbackFront(
                    value = value,
                    suit = suit,
                    footerText = footerText,
                    suitColor = resolvedSuitColor,
                    valueColor = resolvedValueColor,
                    paloFallback = paloFallback,
                    isSelected = isSelected,
                    compact = compact,
                    centerContent = centerContent,
                    modifier = frontModifier,
                )
            }
        } else {
            PlayingCardBack(
                backColor = extraColors.cardBack,
                borderGold = extraColors.cardBorder,
                modifier = Modifier.fillMaxSize(),
            )
        }
    }
}

@Composable
private fun PlayingCardDrawableFront(
    drawableRes: Int,
    description: String,
    shape: RoundedCornerShape,
    isSelected: Boolean,
    compact: Boolean,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier = modifier.background(CardFrontBackground),
    ) {
        Image(
            painter = painterResource(id = drawableRes),
            contentDescription = description,
            contentScale = ContentScale.Fit,
            modifier = Modifier
                .fillMaxSize()
                .clip(shape),
        )

        if (isSelected) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(GoldPirate.copy(alpha = 0.14f)),
            )
            SelectedCheckBadge(
                compact = compact,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(if (compact) 3.dp else 5.dp),
            )
        }
    }
}

/**
 * Fallback visual limpio de alta visibilidad para cartas sin recurso gráfico específico:
 * marco interior, número en ambas esquinas y símbolo tradicional del palo centrado.
 */
@Composable
fun CartaEspanolaFallbackFront(
    value: String,
    suit: String,
    footerText: String,
    suitColor: Color,
    valueColor: Color,
    modifier: Modifier = Modifier,
    paloFallback: Palo? = null,
    isSelected: Boolean = false,
    compact: Boolean = false,
    centerContent: (@Composable () -> Unit)? = null,
) {
    val innerPadding = if (compact) 4.dp else 6.dp
    val valueFontSize = if (compact) 12.sp else 15.sp
    val labelFontSize = if (compact) 8.sp else 10.sp
    val centerFontSize = if (compact) 18.sp else 26.sp
    val overlayColor = if (isSelected) suitColor.copy(alpha = 0.12f) else CardFrontBackground
    val innerBorderShape = RoundedCornerShape(if (compact) 4.dp else 6.dp)

    Box(
        modifier = modifier
            .background(overlayColor)
            .padding(if (compact) 2.dp else 3.dp)
            .border(
                width = 1.dp,
                color = suitColor.copy(alpha = 0.45f),
                shape = innerBorderShape,
            )
            .padding(innerPadding),
    ) {
        Text(
            text = value,
            color = valueColor,
            fontSize = valueFontSize,
            fontWeight = FontWeight.ExtraBold,
            lineHeight = valueFontSize,
            modifier = Modifier.align(Alignment.TopStart),
        )

        if (isSelected) {
            SelectedCheckBadge(
                compact = compact,
                modifier = Modifier.align(Alignment.TopEnd),
            )
        } else {
            Text(
                text = value,
                color = valueColor.copy(alpha = 0.85f),
                fontSize = if (compact) 10.sp else 12.sp,
                fontWeight = FontWeight.Bold,
                lineHeight = if (compact) 10.sp else 12.sp,
                modifier = Modifier.align(Alignment.BottomEnd),
            )
        }

        Box(modifier = Modifier.align(Alignment.Center)) {
            when {
                centerContent != null -> centerContent()
                paloFallback != null -> SimboloPalo(
                    palo = paloFallback,
                    tint = suitColor,
                    modifier = Modifier.size(if (compact) 22.dp else 32.dp),
                )
                else -> Text(
                    text = suit,
                    color = suitColor,
                    fontSize = centerFontSize,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1,
                )
            }
        }

        Text(
            text = footerText,
            color = DeepNavy,
            fontSize = labelFontSize,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(end = if (isSelected) 0.dp else 12.dp),
        )
    }
}

@Composable
private fun SelectedCheckBadge(
    compact: Boolean,
    modifier: Modifier = Modifier,
) {
    Box(
        modifier = modifier
            .size(if (compact) 14.dp else 18.dp)
            .clip(CircleShape)
            .background(GoldPirate),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = Icons.Default.Check,
            contentDescription = null,
            tint = TextPrimary,
            modifier = Modifier.size(if (compact) 10.dp else 12.dp),
        )
    }
}

@Composable
private fun PlayingCardBack(
    backColor: Color,
    borderGold: Color,
    modifier: Modifier = Modifier,
) {
    Canvas(
        modifier = modifier.background(backColor),
    ) {
        val margin = size.minDimension * 0.10f
        val innerWidth = size.width - margin * 2f
        val innerHeight = size.height - margin * 2f

        drawRoundRect(
            color = borderGold.copy(alpha = 0.80f),
            topLeft = Offset(margin, margin),
            size = Size(innerWidth, innerHeight),
            cornerRadius = CornerRadius(margin * 0.6f, margin * 0.6f),
            style = Stroke(width = 1.5.dp.toPx()),
        )

        val cx = size.width / 2f
        val cy = size.height / 2f
        val rx = innerWidth * 0.28f
        val ry = innerHeight * 0.24f
        val diamond = Path().apply {
            moveTo(cx, cy - ry)
            lineTo(cx + rx, cy)
            lineTo(cx, cy + ry)
            lineTo(cx - rx, cy)
            close()
        }
        drawPath(path = diamond, color = borderGold.copy(alpha = 0.22f))
        drawPath(
            path = diamond,
            color = GoldLight.copy(alpha = 0.88f),
            style = Stroke(width = 1.25.dp.toPx()),
        )
        drawCircle(
            color = GoldLight,
            radius = size.minDimension * 0.06f,
            center = Offset(cx, cy),
        )
    }
}

@Preview(showBackground = true)
@Composable
private fun AnimatedPlayingCardPreview() {
    PreviaTheme {
        Row(
            modifier = Modifier.padding(12.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            AnimatedPlayingCard(
                value = "12",
                suit = "Oros",
                isRedSuit = false,
                isFaceUp = true,
                drawableRes = R.drawable.carta_oros_12,
                isSelected = true,
            )
            AnimatedPlayingCard(
                value = "1",
                suit = "Copas",
                isRedSuit = true,
                isFaceUp = true,
                drawableRes = R.drawable.carta_copas_1,
                isHighlighted = true,
            )
            AnimatedPlayingCard(
                value = "11",
                suit = "Espadas",
                isRedSuit = false,
                isFaceUp = false,
                drawableRes = R.drawable.carta_espadas_11,
            )
        }
    }
}
