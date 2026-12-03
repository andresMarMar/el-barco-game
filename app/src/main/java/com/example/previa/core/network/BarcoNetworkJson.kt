package com.example.previa.core.network

import com.example.previa.core.network.model.ErrorAccionPayload
import com.example.previa.core.network.model.EstadoSalaPayload
import com.example.previa.core.network.model.EventoRedBarco
import com.example.previa.core.network.model.RawSocketMessage
import com.example.previa.core.network.model.SesionSalaPayload
import com.example.previa.core.network.model.SocketMessage
import com.example.previa.core.network.model.SocketMessageType
import kotlinx.serialization.KSerializer
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json

/** Configuración JSON compartida para serializar y deserializar tramas WebSocket. */
val BarcoNetworkJson: Json = Json {
    ignoreUnknownKeys = true
    encodeDefaults = true
}

/** Codifica un mensaje saliente tipado [SocketMessage] en texto JSON. */
fun <T> codificarMensajeSocket(
    tipo: String,
    payload: T,
    payloadSerializer: KSerializer<T>,
    json: Json = BarcoNetworkJson,
): String = json.encodeToString(
    serializer = SocketMessage.serializer(payloadSerializer),
    value = SocketMessage(tipo = tipo, payload = payload),
)

/** Decodifica una trama JSON recibida del servidor en un [EventoRedBarco] tipado. */
fun decodificarEventoSocket(
    textoJson: String,
    json: Json = BarcoNetworkJson,
): EventoRedBarco {
    val raw = try {
        json.decodeFromString(RawSocketMessage.serializer(), textoJson)
    } catch (e: SerializationException) {
        return EventoRedBarco.ErrorProtocolo("Trama JSON inválida: ${e.message ?: "formato desconocido"}")
    } catch (e: IllegalArgumentException) {
        return EventoRedBarco.ErrorProtocolo("Trama JSON inválida: ${e.message ?: "formato desconocido"}")
    }

    val payloadElement = raw.payload
        ?: return EventoRedBarco.ErrorProtocolo("Mensaje '${raw.tipo}' recibido sin payload")

    return try {
        when (raw.tipo) {
            SocketMessageType.ESTADO_SALA,
            SocketMessageType.ESTADO_SALA_ACTUALIZADO,
            -> EventoRedBarco.EstadoSalaActualizado(
                json.decodeFromJsonElement(EstadoSalaPayload.serializer(), payloadElement),
            )

            SocketMessageType.SALA_CREADA,
            SocketMessageType.UNIDO_A_SALA,
            -> EventoRedBarco.SesionConfirmada(
                json.decodeFromJsonElement(SesionSalaPayload.serializer(), payloadElement),
            )

            SocketMessageType.ERROR_ACCION -> EventoRedBarco.ErrorServidor(
                json.decodeFromJsonElement(ErrorAccionPayload.serializer(), payloadElement),
            )

            else -> EventoRedBarco.ErrorProtocolo("Tipo de mensaje no soportado: ${raw.tipo}")
        }
    } catch (e: SerializationException) {
        EventoRedBarco.ErrorProtocolo("Payload inválido para '${raw.tipo}': ${e.message ?: "error de esquema"}")
    } catch (e: IllegalArgumentException) {
        EventoRedBarco.ErrorProtocolo("Payload inválido para '${raw.tipo}': ${e.message ?: "datos inválidos"}")
    }
}
