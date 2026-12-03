package com.example.previa.core.ui.theme

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.ui.graphics.Color

// Constantes de color temáticas del universo pirata / náutico de Previa.
val DeepNavy = Color(0xFF0A1128)
val DarkSea = Color(0xFF16324F)
val SurfaceCard = Color(0xFF1B2A4A)
val BorderHighlight = Color(0xFF3A506B)
val GoldPirate = Color(0xFFD4AF37)
val GoldLight = Color(0xFFF3D576)
val CrimsonShot = Color(0xFFD62839)
val EmeraldWin = Color(0xFF10B981)
val CyanGlow = Color(0xFF38BDF8)
val TextPrimary = Color(0xFFF8FAFC)
val TextSecondary = Color(0xFFCBD5E1)

private val LightColorScheme = lightColorScheme(
    primary = Color(0xFF9A3412),
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = Color(0xFFFFDBC9),
    onPrimaryContainer = Color(0xFF350F00),
    secondary = Color(0xFF1E4E79),
    onSecondary = Color(0xFFFFFFFF),
    secondaryContainer = Color(0xFFD2E4FA),
    onSecondaryContainer = Color(0xFF001D35),
    tertiary = Color(0xFF7C5800),
    onTertiary = Color(0xFFFFFFFF),
    tertiaryContainer = Color(0xFFFFDEA4),
    onTertiaryContainer = Color(0xFF271900),
    background = Color(0xFFFFFBF7),
    onBackground = Color(0xFF201A17),
    surface = Color(0xFFFFFBF7),
    onSurface = Color(0xFF201A17),
    surfaceVariant = Color(0xFFF3DFD5),
    onSurfaceVariant = Color(0xFF52443D),
    error = Color(0xFFBA1A1A),
    onError = Color(0xFFFFFFFF),
    errorContainer = Color(0xFFFFDAD6),
    onErrorContainer = Color(0xFF410002),
)

private val DarkColorScheme = darkColorScheme(
    primary = Color(0xFFFFB591),
    onPrimary = Color(0xFF571E00),
    primaryContainer = Color(0xFF7A2A06),
    onPrimaryContainer = Color(0xFFFFDBC9),
    secondary = Color(0xFFA0CAFA),
    onSecondary = Color(0xFF003257),
    secondaryContainer = Color(0xFF123F66),
    onSecondaryContainer = Color(0xFFD2E4FA),
    tertiary = Color(0xFFF6BE48),
    onTertiary = Color(0xFF412D00),
    tertiaryContainer = Color(0xFF5E4200),
    onTertiaryContainer = Color(0xFFFFDEA4),
    background = Color(0xFF181210),
    onBackground = Color(0xFFEDE0DA),
    surface = Color(0xFF181210),
    onSurface = Color(0xFFEDE0DA),
    surfaceVariant = Color(0xFF3A2F2A),
    onSurfaceVariant = Color(0xFFD7C2B8),
    error = Color(0xFFFFB4AB),
    onError = Color(0xFF690005),
    errorContainer = Color(0xFF93000A),
    onErrorContainer = Color(0xFFFFDAD6),
)

/** Colores semánticos adicionales propios de los juegos de Previa. */
@Immutable
data class PreviaExtraColors(
    val seaTop: Color,
    val seaBottom: Color,
    val cardBack: Color,
    val cardBorder: Color,
    val shot: Color,
    val win: Color,
    val glow: Color,
)

private val LightPreviaExtraColors = PreviaExtraColors(
    seaTop = Color(0xFF10203E),
    seaBottom = Color(0xFF1E3E62),
    cardBack = SurfaceCard,
    cardBorder = GoldPirate,
    shot = CrimsonShot,
    win = Color(0xFF059669),
    glow = Color(0xFF0284C7),
)

private val DarkPreviaExtraColors = PreviaExtraColors(
    seaTop = DeepNavy,
    seaBottom = DarkSea,
    cardBack = SurfaceCard,
    cardBorder = GoldPirate,
    shot = CrimsonShot,
    win = EmeraldWin,
    glow = CyanGlow,
)

/** CompositionLocal que expone [PreviaExtraColors] en toda la jerarquía Compose. */
val LocalPreviaExtraColors = compositionLocalOf { DarkPreviaExtraColors }

private val ThemeTransitionSpec = tween<Color>(
    durationMillis = 350,
    easing = FastOutSlowInEasing,
)

@Composable
private fun animateThemeColor(targetValue: Color, label: String): Color {
    val animatedColor by animateColorAsState(
        targetValue = targetValue,
        animationSpec = ThemeTransitionSpec,
        label = label,
    )
    return animatedColor
}

@Composable
private fun animateColorScheme(target: ColorScheme): ColorScheme = target.copy(
    primary = animateThemeColor(target.primary, "primary"),
    onPrimary = animateThemeColor(target.onPrimary, "onPrimary"),
    primaryContainer = animateThemeColor(target.primaryContainer, "primaryContainer"),
    onPrimaryContainer = animateThemeColor(target.onPrimaryContainer, "onPrimaryContainer"),
    inversePrimary = animateThemeColor(target.inversePrimary, "inversePrimary"),
    secondary = animateThemeColor(target.secondary, "secondary"),
    onSecondary = animateThemeColor(target.onSecondary, "onSecondary"),
    secondaryContainer = animateThemeColor(target.secondaryContainer, "secondaryContainer"),
    onSecondaryContainer = animateThemeColor(target.onSecondaryContainer, "onSecondaryContainer"),
    tertiary = animateThemeColor(target.tertiary, "tertiary"),
    onTertiary = animateThemeColor(target.onTertiary, "onTertiary"),
    tertiaryContainer = animateThemeColor(target.tertiaryContainer, "tertiaryContainer"),
    onTertiaryContainer = animateThemeColor(target.onTertiaryContainer, "onTertiaryContainer"),
    background = animateThemeColor(target.background, "background"),
    onBackground = animateThemeColor(target.onBackground, "onBackground"),
    surface = animateThemeColor(target.surface, "surface"),
    onSurface = animateThemeColor(target.onSurface, "onSurface"),
    surfaceVariant = animateThemeColor(target.surfaceVariant, "surfaceVariant"),
    onSurfaceVariant = animateThemeColor(target.onSurfaceVariant, "onSurfaceVariant"),
    surfaceTint = animateThemeColor(target.surfaceTint, "surfaceTint"),
    inverseSurface = animateThemeColor(target.inverseSurface, "inverseSurface"),
    inverseOnSurface = animateThemeColor(target.inverseOnSurface, "inverseOnSurface"),
    error = animateThemeColor(target.error, "error"),
    onError = animateThemeColor(target.onError, "onError"),
    errorContainer = animateThemeColor(target.errorContainer, "errorContainer"),
    onErrorContainer = animateThemeColor(target.onErrorContainer, "onErrorContainer"),
    outline = animateThemeColor(target.outline, "outline"),
    outlineVariant = animateThemeColor(target.outlineVariant, "outlineVariant"),
    scrim = animateThemeColor(target.scrim, "scrim"),
    surfaceBright = animateThemeColor(target.surfaceBright, "surfaceBright"),
    surfaceDim = animateThemeColor(target.surfaceDim, "surfaceDim"),
    surfaceContainer = animateThemeColor(target.surfaceContainer, "surfaceContainer"),
    surfaceContainerHigh = animateThemeColor(target.surfaceContainerHigh, "surfaceContainerHigh"),
    surfaceContainerHighest = animateThemeColor(target.surfaceContainerHighest, "surfaceContainerHighest"),
    surfaceContainerLow = animateThemeColor(target.surfaceContainerLow, "surfaceContainerLow"),
    surfaceContainerLowest = animateThemeColor(target.surfaceContainerLowest, "surfaceContainerLowest"),
)

@Composable
private fun animateExtraColors(target: PreviaExtraColors): PreviaExtraColors = PreviaExtraColors(
    seaTop = animateThemeColor(target.seaTop, "seaTop"),
    seaBottom = animateThemeColor(target.seaBottom, "seaBottom"),
    cardBack = animateThemeColor(target.cardBack, "cardBack"),
    cardBorder = animateThemeColor(target.cardBorder, "cardBorder"),
    shot = animateThemeColor(target.shot, "shot"),
    win = animateThemeColor(target.win, "win"),
    glow = animateThemeColor(target.glow, "glow"),
)

/** Tema Material 3 de la aplicación con transiciones suaves entre modo claro y oscuro. */
@Composable
fun PreviaTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    val targetColorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
    val targetExtraColors = if (darkTheme) DarkPreviaExtraColors else LightPreviaExtraColors

    val animatedColorScheme = animateColorScheme(targetColorScheme)
    val animatedExtraColors = animateExtraColors(targetExtraColors)

    CompositionLocalProvider(LocalPreviaExtraColors provides animatedExtraColors) {
        MaterialTheme(
            colorScheme = animatedColorScheme,
            content = content,
        )
    }
}
