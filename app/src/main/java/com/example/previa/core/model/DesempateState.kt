package com.example.previa.core.model

/**
 * Estado inmutable de un «Duelo de Desempate» por carta más alta.
 *
 * Regla estricta:
 * - Cada contendiente extrae una carta.
 * - Quien saque la carta con mayor valor numérico ([Carta.numero]) pierde y bebe ([perdedorId]).
 * - Si los contendientes empatan con el mismo valor numérico más alto, no hay perdedor:
 *   se incrementa [ronda], se limpian las cartas extraídas (`null`) y el duelo se reinicia.
 */
data class DesempateState(
    val contendientesIds: List<String>,
    val cartasExtraidas: Map<String, Carta?>,
    val ronda: Int = 1,
    val perdedorId: String? = null,
    val resuelto: Boolean = false,
    val mensajeResultado: String? = null,
) {
    init {
        require(contendientesIds.size >= 2) {
            "Un duelo de desempate requiere al menos 2 contendientes"
        }
        require(contendientesIds.distinct().size == contendientesIds.size) {
            "No puede haber contendientes repetidos en el desempate"
        }
        require(ronda >= 1) { "La ronda debe ser al menos 1" }
    }

    /** Primer contendiente pendiente de extraer carta en la ronda actual, o `null` si ya sacaron todos o está resuelto. */
    val siguienteJugadorEnSacarId: String?
        get() = if (resuelto) null else contendientesIds.firstOrNull { cartasExtraidas[it] == null }

    /** `true` si todos los contendientes han extraído su carta en la ronda actual. */
    val todosHanSacado: Boolean
        get() = contendientesIds.all { cartasExtraidas[it] != null }

    companion object {
        /** Crea el estado inicial de un duelo con todos los contendientes pendientes de sacar carta. */
        fun iniciar(
            contendientesIds: List<String>,
            ronda: Int = 1,
        ): DesempateState = DesempateState(
            contendientesIds = contendientesIds,
            cartasExtraidas = contendientesIds.associateWith { null },
            ronda = ronda,
        )
    }
}

/**
 * Función pura que registra la extracción de [carta] para [jugadorId] y, cuando todos los
 * contendientes han extraído su carta, resuelve la ronda mediante [resolverDesempate].
 */
fun registrarCartaDesempate(
    estado: DesempateState,
    jugadorId: String,
    carta: Carta,
    nombresPorId: Map<String, String> = emptyMap(),
): DesempateState {
    check(!estado.resuelto) { "El duelo de desempate ya está resuelto" }
    require(jugadorId in estado.contendientesIds) {
        "El jugador $jugadorId no participa en este duelo de desempate"
    }
    check(estado.cartasExtraidas[jugadorId] == null) {
        "El jugador $jugadorId ya ha sacado carta en la ronda ${estado.ronda}"
    }

    val actualizado = estado.copy(
        cartasExtraidas = estado.cartasExtraidas + (jugadorId to carta),
        mensajeResultado = null,
    )
    return if (actualizado.todosHanSacado) {
        resolverDesempate(actualizado, nombresPorId)
    } else {
        actualizado
    }
}

/**
 * Función pura de resolución del duelo de desempate.
 *
 * - Si falta algún contendiente por sacar carta, devuelve [estado] sin resolver.
 * - Si hay un único jugador con el valor numérico más alto ([Carta.numero]), queda marcado
 *   como [DesempateState.perdedorId] con `resuelto = true`.
 * - Si existe empate en el valor numérico más alto, se incrementa [DesempateState.ronda],
 *   se limpian las cartas extraídas a `null` y el duelo continúa sin perdedor.
 */
fun resolverDesempate(
    estado: DesempateState,
    nombresPorId: Map<String, String> = emptyMap(),
): DesempateState {
    if (estado.resuelto || !estado.todosHanSacado) {
        return estado
    }

    val cartasPorContendiente = estado.contendientesIds.associateWith { id ->
        checkNotNull(estado.cartasExtraidas[id]) { "Falta la carta del contendiente $id" }
    }

    val valorMaximo = cartasPorContendiente.values.maxOf { it.numero }
    val empatadosEnMaximo = estado.contendientesIds.filter { id ->
        cartasPorContendiente.getValue(id).numero == valorMaximo
    }

    return if (empatadosEnMaximo.size == 1) {
        val perdedorId = empatadosEnMaximo.single()
        val cartaPerdedora = cartasPorContendiente.getValue(perdedorId)
        val nombrePerdedor = nombresPorId[perdedorId] ?: perdedorId
        estado.copy(
            perdedorId = perdedorId,
            resuelto = true,
            mensajeResultado = "$nombrePerdedor pierde con ${cartaPerdedora.nombreLegible} y bebe.",
        )
    } else {
        val siguienteRonda = estado.ronda + 1
        val nombreValor = cartasPorContendiente.getValue(empatadosEnMaximo.first()).nombreValor
        estado.copy(
            contendientesIds = empatadosEnMaximo,
            cartasExtraidas = empatadosEnMaximo.associateWith { null },
            ronda = siguienteRonda,
            perdedorId = null,
            resuelto = false,
            mensajeResultado = "¡Empate a $nombreValor ($valorMaximo)! Ronda $siguienteRonda: volved a sacar carta.",
        )
    }
}
