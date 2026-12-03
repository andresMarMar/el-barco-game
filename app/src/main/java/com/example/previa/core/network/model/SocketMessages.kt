package com.example.previa.core.network.model

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonElement

/** Tipos de mensaje acordados en el contrato JSON del protocolo WebSocket de El Barco. */
object SocketMessageType {
    // Mensajes salientes (cliente -> servidor)
    const val CREAR_SALA = "CREAR_SALA"
    const val UNIRSE_SALA = "UNIRSE_SALA"
    const val RECONECTAR = "RECONECTAR"
    const val INICIAR_PARTIDA = "INICIAR_PARTIDA"
    const val DESTAPAR_CARTA_PIRAMIDE = "DESTAPAR_CARTA_PIRAMIDE"
    const val DESCARTAR_CARTAS = "DESCARTAR_CARTAS"
    const val REPARTIR_TRAGOS = "REPARTIR_TRAGOS"
    const val SACAR_CARTA_DESEMPATE = "SACAR_CARTA_DESEMPATE"
    const val CONFIRMAR_FIN_DESEMPATE = "CONFIRMAR_FIN_DESEMPATE"
    const val RESPONDER_BARCO = "RESPONDER_BARCO"

    // Mensajes entrantes (servidor -> cliente)
    const val SALA_CREADA = "SALA_CREADA"
    const val UNIDO_A_SALA = "UNIDO_A_SALA"
    const val ESTADO_SALA = "ESTADO_SALA"
    const val ESTADO_SALA_ACTUALIZADO = "ESTADO_SALA_ACTUALIZADO"
    const val ERROR_ACCION = "ERROR_ACCION"
}

/** Envoltorio genérico tipado para mensajes WebSocket con discriminador [tipo] y [payload]. */
@Serializable
data class SocketMessage<T>(
    val tipo: String,
    val payload: T,
)

/** Envoltorio intermedio para inspeccionar [tipo] antes de deserializar [payload]. */
@Serializable
data class RawSocketMessage(
    val tipo: String,
    val payload: JsonElement? = null,
)

@Serializable
data class CrearSalaPayload(
    val nombreHost: String,
)

@Serializable
data class UnirseSalaPayload(
    val codigoSala: String,
    val nombreJugador: String,
)

@Serializable
data class ReconectarPayload(
    val codigoSala: String,
    val jugadorId: String,
    val sessionToken: String,
)

@Serializable
data class SesionSalaPayload(
    val codigoSala: String,
    val jugadorId: String,
    val sessionToken: String,
)

@Serializable
data class SacarCartaDesempatePayload(
    val jugadorId: String,
)

@Serializable
data class ConfirmarFinDesempatePayload(
    val confirmar: Boolean = true,
)

@Serializable
data class DescartarCartasPayload(
    val jugadorId: String,
    val idsCartas: List<String>,
)

@Serializable
data class RepartirTragosPayload(
    val origenJugadorId: String,
    val asignaciones: Map<String, Int>,
)

@Serializable
data class ResponderBarcoPayload(
    val paso: Int,
    val eleccionBooleana: Boolean? = null,
    val eleccionPalo: String? = null,
)

@Serializable
data class AccionVaciaPayload(
    val ok: Boolean = true,
)

@Serializable
data class ErrorAccionPayload(
    val codigo: String,
    val mensaje: String,
)

/** Eventos tipados producidos al decodificar tramas entrantes del servidor WebSocket. */
sealed interface EventoRedBarco {
    data class SesionConfirmada(val payload: SesionSalaPayload) : EventoRedBarco
    data class EstadoSalaActualizado(val payload: EstadoSalaPayload) : EventoRedBarco
    data class ErrorServidor(val payload: ErrorAccionPayload) : EventoRedBarco
    data class ErrorProtocolo(val detalle: String) : EventoRedBarco
}
