package com.example.previa.core.network

import com.example.previa.core.model.Baraja
import com.example.previa.core.model.Carta
import com.example.previa.core.model.DesempateState
import com.example.previa.core.model.Jugador
import com.example.previa.core.model.Palo
import com.example.previa.core.network.model.CartaDto
import com.example.previa.core.network.model.DesempateRemotoDto
import com.example.previa.core.network.model.EstadoSalaPayload
import com.example.previa.core.network.model.JugadorRemotoDto
import com.example.previa.core.network.model.PermisosClienteDto
import com.example.previa.games.barco.domain.BarcoFase
import com.example.previa.games.barco.domain.CartaDesempate
import com.example.previa.games.barco.domain.CartaPiramide
import com.example.previa.games.barco.domain.EstadoBarco
import com.example.previa.games.barco.domain.ResultadoPasoBarco

/** Metadatos remotos de la sala sincronizada que complementan a [EstadoBarco] en la UI. */
data class InfoSalaRemota(
    val codigoSala: String,
    val miJugadorId: String? = null,
    val jugadorActivoId: String? = null,
    val jugadoresRemotos: List<JugadorRemotoDto> = emptyList(),
    val miManoPrivada: List<Carta> = emptyList(),
    val permisosCliente: PermisosClienteDto = PermisosClienteDto(),
)

/** Mapea un [CartaDto] al modelo puro [Carta]. */
fun CartaDto.toDomain(): Carta = Carta(
    id = id,
    numero = numero,
    palo = parsePalo(palo),
)

/** Mapea un [DesempateRemotoDto] al modelo puro [DesempateState]. */
fun DesempateRemotoDto.toDomain(): DesempateState {
    val cartasMapeadas: Map<String, Carta?> = contendientesIds.associateWith { jugadorId ->
        val info = cartasExtraidas[jugadorId]
        when {
            info == null || !info.haSacado -> null
            info.carta != null -> info.carta.toDomain()
            else -> Carta(id = "OCULTA_DESEMPATE_${ronda}_$jugadorId", numero = 1, palo = Palo.OROS)
        }
    }

    return DesempateState(
        contendientesIds = contendientesIds,
        cartasExtraidas = cartasMapeadas,
        ronda = ronda.coerceAtLeast(1),
        perdedorId = perdedorId,
        resuelto = resuelto,
        mensajeResultado = mensajeResultado,
    )
}

/**
 * Mapea el snapshot completo [EstadoSalaPayload] recibido del servidor al [EstadoBarco] local
 * consumido por las pantallas existentes sin perder privacidad de las manos ajenas.
 */
fun EstadoSalaPayload.toEstadoBarco(jugadorLocalIdFallback: String? = null): EstadoBarco {
    val jugadorLocalId = miJugadorId ?: jugadorLocalIdFallback
    val manoPrivadaDominio = miManoPrivada.map { it.toDomain() }

    val jugadoresDominio = jugadores.map { remoto ->
        val cartasJugador = if (jugadorLocalId != null && remoto.id == jugadorLocalId) {
            manoPrivadaDominio
        } else {
            List(remoto.cantidadCartasMano.coerceAtLeast(0)) { idx ->
                Carta(id = "OCULTA_${remoto.id}_$idx", numero = 1, palo = Palo.OROS)
            }
        }
        Jugador(
            id = remoto.id,
            nombre = remoto.nombre,
            cartasEnMano = cartasJugador,
        )
    }

    val piramideDominio = tableroPiramide?.cartas.orEmpty().map { dto ->
        val carta = dto.carta?.toDomain()
            ?: Carta(id = "OCULTA_F${dto.fila}_P${dto.posicion}", numero = 1, palo = Palo.OROS)
        CartaPiramide(
            carta = carta,
            fila = dto.fila,
            posicion = dto.posicion,
            revelada = dto.revelada,
            tragosAsignados = dto.tragosAsignados,
        )
    }

    val desempateDominio = desempate?.takeIf { it.contendientesIds.size >= 2 }?.toDomain()
    val cartasDesempateDominio = desempate?.cartasExtraidas.orEmpty().mapNotNull { (jugadorId, info) ->
        info.carta?.let { CartaDesempate(jugadorId = jugadorId, carta = it.toDomain()) }
    }

    val cartasMazoPlaceholder = List(cartasRestantesMazo.coerceAtLeast(0)) { idx ->
        Carta(id = "MAZO_REMOTO_$idx", numero = 1, palo = Palo.OROS)
    }

    return EstadoBarco(
        jugadores = jugadoresDominio,
        barajaRestante = Baraja(cartasMazoPlaceholder),
        piramide = piramideDominio,
        indiceCartaPiramideActual = tableroPiramide?.indiceCartaActual ?: -1,
        faseActual = parseBarcoFase(fase),
        jugadorEnBarcoId = tableroBarco?.jugadorEnBarcoId,
        cartasBarcoReveladas = tableroBarco?.cartasBarcoReveladas.orEmpty().map { it.toDomain() },
        tragosPendientesPorJugador = tragosPendientesPorJugador,
        candidatosDesempate = desempate?.contendientesIds.orEmpty(),
        cartasDesempate = cartasDesempateDominio,
        desempate = desempateDominio,
        rachaBarco = tableroBarco?.rachaBarco.orEmpty().map { it.toDomain() },
        tragosCastigoBarco = tableroBarco?.tragosCastigoBarco ?: 0,
        ultimoResultadoBarco = tableroBarco?.ultimoResultadoBarco?.let(::parseResultadoPasoBarco),
    )
}

/** Extrae [InfoSalaRemota] para controlar permisos de UI y mano privada del cliente conectado. */
fun EstadoSalaPayload.toInfoSalaRemota(jugadorLocalIdFallback: String? = null): InfoSalaRemota =
    InfoSalaRemota(
        codigoSala = codigoSala,
        miJugadorId = miJugadorId ?: jugadorLocalIdFallback,
        jugadorActivoId = jugadorActivoId,
        jugadoresRemotos = jugadores,
        miManoPrivada = miManoPrivada.map { it.toDomain() },
        permisosCliente = permisosCliente,
    )

private fun parsePalo(valor: String): Palo = when (valor.trim().uppercase()) {
    "OROS", "ORO" -> Palo.OROS
    "COPAS", "COPA" -> Palo.COPAS
    "ESPADAS", "ESPADA" -> Palo.ESPADAS
    "BASTOS", "BASTO" -> Palo.BASTOS
    else -> throw IllegalArgumentException("Palo desconocido en DTO de red: $valor")
}

private fun parseBarcoFase(valor: String): BarcoFase = when (valor.trim().uppercase()) {
    "SIN_INICIAR", "LOBBY", "ESPERANDO_JUGADORES" -> BarcoFase.SIN_INICIAR
    "PIRAMIDE" -> BarcoFase.PIRAMIDE
    "DESEMPATE" -> BarcoFase.DESEMPATE
    "BARCO_PASO_1_PAR_IMPAR", "PASO_1" -> BarcoFase.BARCO_PASO_1_PAR_IMPAR
    "BARCO_PASO_2_ARRIBA_ABAJO", "PASO_2" -> BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO
    "BARCO_PASO_3_DENTRO_FUERA", "PASO_3" -> BarcoFase.BARCO_PASO_3_DENTRO_FUERA
    "BARCO_PASO_4_PALO", "PASO_4" -> BarcoFase.BARCO_PASO_4_PALO
    "FINALIZADO" -> BarcoFase.FINALIZADO
    else -> BarcoFase.SIN_INICIAR
}

private fun parseResultadoPasoBarco(valor: String): ResultadoPasoBarco? = when (valor.trim().uppercase()) {
    "ACIERTO" -> ResultadoPasoBarco.ACIERTO
    "FALLO" -> ResultadoPasoBarco.FALLO
    "REPETIDA" -> ResultadoPasoBarco.REPETIDA
    else -> null
}
