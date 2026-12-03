package com.example.previa.core.network.model

import kotlinx.serialization.Serializable

/** Estado sincronizado de una sala multijugador remota enviado por el servidor. */
@Serializable
data class EstadoSalaPayload(
    val codigoSala: String,
    val fase: String,
    val jugadorActivoId: String? = null,
    val jugadores: List<JugadorRemotoDto> = emptyList(),
    val tableroPiramide: TableroPiramideDto? = null,
    val tableroBarco: TableroBarcoDto? = null,
    val desempate: DesempateRemotoDto? = null,
    val miManoPrivada: List<CartaDto> = emptyList(),
    val permisosCliente: PermisosClienteDto = PermisosClienteDto(),
    val miJugadorId: String? = null,
    val sessionToken: String? = null,
    val cartasRestantesMazo: Int = 0,
    val tragosPendientesPorJugador: Map<String, Int> = emptyMap(),
)

@Serializable
data class JugadorRemotoDto(
    val id: String,
    val nombre: String,
    val esHost: Boolean = false,
    val conectado: Boolean = true,
    val tragosTotales: Int = 0,
    val cantidadCartasMano: Int = 0,
)

@Serializable
data class CartaDto(
    val id: String,
    val numero: Int,
    val palo: String,
)

@Serializable
data class CartaPiramideDto(
    val carta: CartaDto? = null,
    val fila: Int,
    val posicion: Int,
    val revelada: Boolean = false,
    val tragosAsignados: Int = 6 - fila,
)

@Serializable
data class TableroPiramideDto(
    val cartas: List<CartaPiramideDto> = emptyList(),
    val indiceCartaActual: Int = -1,
)

@Serializable
data class TableroBarcoDto(
    val jugadorEnBarcoId: String? = null,
    val rachaBarco: List<CartaDto> = emptyList(),
    val cartasBarcoReveladas: List<CartaDto> = emptyList(),
    val tragosCastigoBarco: Int = 0,
    val ultimoResultadoBarco: String? = null,
)

@Serializable
data class InfoCartaDesempateDto(
    val haSacado: Boolean = false,
    val carta: CartaDto? = null,
)

@Serializable
data class DesempateRemotoDto(
    val contendientesIds: List<String>,
    val ronda: Int = 1,
    val resuelto: Boolean = false,
    val perdedorId: String? = null,
    val mensajeResultado: String? = null,
    val cartasExtraidas: Map<String, InfoCartaDesempateDto> = emptyMap(),
)

@Serializable
data class PermisosClienteDto(
    val puedoAccionar: Boolean = false,
    val debeSacarDesempate: Boolean = false,
)
