package com.example.previa.core.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.example.previa.core.ui.theme.BorderHighlight
import com.example.previa.core.ui.theme.DeepNavy
import com.example.previa.core.ui.theme.GoldLight
import com.example.previa.core.ui.theme.LocalPreviaExtraColors
import com.example.previa.core.ui.theme.PreviaTheme
import com.example.previa.core.ui.theme.SurfaceCard
import com.example.previa.core.ui.theme.TextPrimary
import com.example.previa.core.ui.theme.TextSecondary

/**
 * Insignia con animación de pulso continuo (`scale` de `1f` a `1.12f`) para resaltar
 * tragos pendientes o acumulados ([drinkCount]).
 */
@Composable
fun PulsingDrinkBadge(
    drinkCount: Int,
    modifier: Modifier = Modifier,
    label: String? = null,
) {
    val extraColors = LocalPreviaExtraColors.current
    val infiniteTransition = rememberInfiniteTransition(label = "DrinkBadgePulseTransition")
    val pulseScale by infiniteTransition.animateFloat(
        initialValue = 1f,
        targetValue = 1.12f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 700, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "DrinkBadgePulseScale",
    )

    val hasDrinks = drinkCount > 0
    val effectiveScale = if (hasDrinks) pulseScale else 1f
    val unitText = label ?: if (drinkCount == 1) "trago" else "tragos"

    Surface(
        modifier = modifier
            .padding(horizontal = 4.dp, vertical = 2.dp)
            .scale(effectiveScale)
            .semantics { contentDescription = "$drinkCount $unitText" },
        shape = RoundedCornerShape(50),
        color = if (hasDrinks) extraColors.shot else SurfaceCard,
        contentColor = if (hasDrinks) TextPrimary else TextSecondary,
        border = BorderStroke(
            width = if (hasDrinks) 1.5.dp else 1.dp,
            color = if (hasDrinks) GoldLight else BorderHighlight,
        ),
        shadowElevation = if (hasDrinks) 6.dp else 1.dp,
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 5.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Box(
                modifier = Modifier
                    .defaultMinSize(minWidth = 22.dp, minHeight = 22.dp)
                    .clip(CircleShape)
                    .background(if (hasDrinks) GoldLight else BorderHighlight.copy(alpha = 0.55f))
                    .padding(horizontal = 5.dp, vertical = 1.dp),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = drinkCount.toString(),
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.ExtraBold,
                    color = if (hasDrinks) DeepNavy else TextPrimary,
                )
            }
            Text(
                text = unitText,
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Bold,
            )
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun PulsingDrinkBadgePreview() {
    PreviaTheme {
        Row(
            modifier = Modifier.padding(12.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            PulsingDrinkBadge(drinkCount = 3)
            PulsingDrinkBadge(drinkCount = 1)
            PulsingDrinkBadge(drinkCount = 0)
        }
    }
}
