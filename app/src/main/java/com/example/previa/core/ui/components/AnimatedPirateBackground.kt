package com.example.previa.core.ui.components

import androidx.compose.animation.animateColor
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.tooling.preview.Preview
import com.example.previa.core.ui.theme.DarkSea
import com.example.previa.core.ui.theme.DeepNavy
import com.example.previa.core.ui.theme.PreviaTheme
import com.example.previa.core.ui.theme.TextPrimary

/**
 * Contenedor con fondo de gradiente vertical náutico animado en bucle entre [DeepNavy] y [DarkSea].
 */
@Composable
fun AnimatedPirateBackground(
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit,
) {
    val infiniteTransition = rememberInfiniteTransition(label = "PirateSeaBackgroundTransition")

    val topColor by infiniteTransition.animateColor(
        initialValue = DeepNavy,
        targetValue = DarkSea,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 4500, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "PirateSeaTopColor",
    )

    val bottomColor by infiniteTransition.animateColor(
        initialValue = DarkSea,
        targetValue = DeepNavy,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 4500, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "PirateSeaBottomColor",
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(
                brush = Brush.verticalGradient(
                    colors = listOf(topColor, bottomColor),
                ),
            ),
        content = content,
    )
}

@Preview(showBackground = true)
@Composable
private fun AnimatedPirateBackgroundPreview() {
    PreviaTheme {
        AnimatedPirateBackground {
            Text(
                text = "Previa · Mar Nocturno",
                color = TextPrimary,
                modifier = Modifier.align(Alignment.Center),
            )
        }
    }
}
