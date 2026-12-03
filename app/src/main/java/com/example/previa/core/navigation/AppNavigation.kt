package com.example.previa.core.navigation

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.example.previa.core.ui.home.HomeScreen
import com.example.previa.core.ui.reglas.ReglasScreen
import com.example.previa.core.ui.setup.ConfiguracionJugadoresScreen

/**
 * Grafo de navegación central de la app.
 *
 * Conecta `Home`, `ConfiguracionJugadores`, `JuegoHost` y `Reglas` a partir de la lista de
 * [JuegoRegistrado] inyectada desde la raíz, manteniendo `core` desacoplado de cada juego.
 */
@Composable
fun AppNavigation(
    juegos: List<JuegoRegistrado>,
    modifier: Modifier = Modifier,
    navController: NavHostController = rememberNavController(),
    sesionViewModel: SesionPartidaViewModel = viewModel(),
) {
    val juegosPorId = remember(juegos) { juegos.associateBy { it.meta.id } }

    NavHost(
        navController = navController,
        startDestination = AppDestination.Home.ruta,
        modifier = modifier,
    ) {
        composable(route = AppDestination.Home.ruta) {
            HomeScreen(
                juegos = remember(juegos) { juegos.map { it.meta } },
                onIniciarJuego = { juegoId ->
                    navController.navigate(AppDestination.ConfiguracionJugadores(juegoId).ruta) {
                        launchSingleTop = true
                    }
                },
                onVerReglas = { juegoId ->
                    navController.navigate(AppDestination.Reglas(juegoId).ruta) {
                        launchSingleTop = true
                    }
                },
            )
        }

        composable(
            route = AppDestination.ConfiguracionJugadores.PATRON,
            arguments = listOf(navArgument(ARG_JUEGO_ID) { type = NavType.StringType }),
        ) { entry ->
            val juegoId = entry.arguments?.getString(ARG_JUEGO_ID)
            val juego = juegoId?.let { juegosPorId[it] }
            val configuracionPrevia by sesionViewModel.configuracion.collectAsStateWithLifecycle()

            if (juego == null) {
                PantallaDestinoNoDisponible(
                    mensaje = "No se encontró el juego solicitado.",
                    onVolverAlMenu = {
                        navController.popBackStack(AppDestination.Home.ruta, inclusive = false)
                    },
                )
            } else {
                ConfiguracionJugadoresScreen(
                    juego = juego.meta,
                    configuracionInicial = configuracionPrevia,
                    onVolver = { navController.popBackStack() },
                    onVerReglas = {
                        navController.navigate(AppDestination.Reglas(juego.meta.id).ruta) {
                            launchSingleTop = true
                        }
                    },
                    onEmpezarPartida = { configuracion ->
                        sesionViewModel.establecer(configuracion)
                        navController.navigate(AppDestination.JuegoHost(juego.meta.id).ruta) {
                            launchSingleTop = true
                        }
                    },
                )
            }
        }

        composable(
            route = AppDestination.JuegoHost.PATRON,
            arguments = listOf(navArgument(ARG_JUEGO_ID) { type = NavType.StringType }),
        ) { entry ->
            val juegoId = entry.arguments?.getString(ARG_JUEGO_ID)
            val juego = juegoId?.let { juegosPorId[it] }
            val configuracion by sesionViewModel.configuracion.collectAsStateWithLifecycle()
            val configActual = configuracion

            if (juego == null || configActual == null) {
                PantallaDestinoNoDisponible(
                    mensaje = "Configura primero los jugadores para iniciar la partida.",
                    onVolverAlMenu = {
                        navController.popBackStack(AppDestination.Home.ruta, inclusive = false)
                    },
                )
            } else {
                val contexto = ContextoJuego(
                    configuracion = configActual,
                    onVolverAlMenu = {
                        navController.popBackStack(AppDestination.Home.ruta, inclusive = false)
                    },
                    onVerReglas = {
                        navController.navigate(AppDestination.Reglas(juego.meta.id).ruta) {
                            launchSingleTop = true
                        }
                    },
                )
                juego.contenido(contexto)
            }
        }

        composable(
            route = AppDestination.Reglas.PATRON,
            arguments = listOf(navArgument(ARG_JUEGO_ID) { type = NavType.StringType }),
        ) { entry ->
            val juegoId = entry.arguments?.getString(ARG_JUEGO_ID)
            val juego = juegoId?.let { juegosPorId[it] }

            if (juego == null) {
                PantallaDestinoNoDisponible(
                    mensaje = "No se encontraron las reglas solicitadas.",
                    onVolverAlMenu = {
                        navController.popBackStack(AppDestination.Home.ruta, inclusive = false)
                    },
                )
            } else {
                ReglasScreen(
                    titulo = juego.meta.titulo,
                    secciones = juego.reglas,
                    onVolver = { navController.popBackStack() },
                )
            }
        }
    }
}

@Composable
private fun PantallaDestinoNoDisponible(
    mensaje: String,
    onVolverAlMenu: () -> Unit,
) {
    Surface(modifier = Modifier.fillMaxSize()) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp, Alignment.CenterVertically),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(text = mensaje, style = MaterialTheme.typography.titleMedium)
            Button(onClick = onVolverAlMenu) {
                Text("Volver al menú")
            }
        }
    }
}
