package com.example.previa.games.barco.domain

import com.example.previa.core.model.Baraja
import com.example.previa.core.model.Carta
import com.example.previa.core.model.ConfiguracionReparto
import com.example.previa.core.model.DesempateState
import com.example.previa.core.model.Jugador
import com.example.previa.core.model.Palo
import com.example.previa.core.model.registrarCartaDesempate
import kotlin.random.Random

/**
 * Motor de reglas de El Barco: Kotlin puro, sin Android ni UI.
 *
 * [reducir] es un reductor: dado un [EstadoBarco] y una [BarcoAccion] devuelve un estado nuevo
 * sin mutar el original. Es determinista para un [random] con semilla fija (el azar solo
 * interviene al barajar al inicio y al rebarajar el descarte si el mazo se agota).
 *
 * Errores: una acción en una fase incorrecta lanza [IllegalStateException]; una acción con
 * argumentos que incumplen las reglas lanza [IllegalArgumentException].
 */
class BarcoEngine(private val random: Random = Random.Default) {

    // ───────────────────────────── Inicialización ─────────────────────────────

    /**
     * Baraja, monta la pirámide (15 cartas, fila 5 → fila 1) y reparte las cartas por jugador
     * según [configuracion] (1 mazo o multimazo). Los ids de jugador son "j1", "j2", …
     */
    fun iniciar(configuracion: ConfiguracionReparto, nombresJugadores: List<String>): EstadoBarco {
        require(nombresJugadores.size == configuracion.jugadores) {
            "Se esperaban ${configuracion.jugadores} nombres y llegaron ${nombresJugadores.size}"
        }
        require(nombresJugadores.all { it.isNotBlank() }) { "Los nombres no pueden estar vacíos" }

        val barajada = Baraja.crearBarajada(configuracion.mazos, random)
        val robadoPiramide = barajada.robar(CartaPiramide.TOTAL_CARTAS)
        var baraja = robadoPiramide.baraja

        val jugadores = nombresJugadores.mapIndexed { indice, nombre ->
            val robado = baraja.robar(configuracion.cartasPorJugador)
            baraja = robado.baraja
            Jugador(id = "j${indice + 1}", nombre = nombre.trim(), cartasEnMano = robado.cartas)
        }

        return EstadoBarco(
            jugadores = jugadores,
            barajaRestante = baraja,
            piramide = construirPiramide(robadoPiramide.cartas),
            faseActual = BarcoFase.PIRAMIDE,
        )
    }

    // ─────────────────────────────── Reductor ────────────────────────────────

    fun reducir(estado: EstadoBarco, accion: BarcoAccion): EstadoBarco = when (accion) {
        is BarcoAccion.IniciarPartida -> iniciar(accion.configuracion, accion.nombresJugadores)
        BarcoAccion.DestaparSiguienteCartaPiramide -> destapar(estado)
        is BarcoAccion.DescartarCartasJugador -> descartar(estado, accion)
        is BarcoAccion.RepartirTragos -> repartir(estado, accion)
        BarcoAccion.ResolverDesempate -> resolverDesempate(estado)
        is BarcoAccion.SacarCartaDesempate -> sacarCartaDesempate(estado, accion.jugadorId)
        BarcoAccion.ConfirmarFinDesempate -> confirmarFinDesempate(estado)
        is BarcoAccion.ResponderPaso1 -> responderPaso(
            estado,
            BarcoFase.BARCO_PASO_1_PAR_IMPAR,
            BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO,
        ) { carta, _ ->
            if (carta.esPar == accion.eleccionEsPar) ResultadoPasoBarco.ACIERTO else ResultadoPasoBarco.FALLO
        }
        is BarcoAccion.ResponderPaso2 -> responderPaso(
            estado,
            BarcoFase.BARCO_PASO_2_ARRIBA_ABAJO,
            BarcoFase.BARCO_PASO_3_DENTRO_FUERA,
        ) { carta, racha -> evaluarPaso2(carta, racha.last(), accion.eleccionArriba) }
        is BarcoAccion.ResponderPaso3 -> responderPaso(
            estado,
            BarcoFase.BARCO_PASO_3_DENTRO_FUERA,
            BarcoFase.BARCO_PASO_4_PALO,
        ) { carta, racha -> evaluarPaso3(carta, racha, accion.eleccionDentro) }
        is BarcoAccion.ResponderPaso4 -> responderPaso(
            estado,
            BarcoFase.BARCO_PASO_4_PALO,
            BarcoFase.FINALIZADO,
        ) { carta, _ ->
            if (carta.palo == accion.eleccionPalo) ResultadoPasoBarco.ACIERTO else ResultadoPasoBarco.FALLO
        }
    }

    // ─────────────────────────────── Pirámide ────────────────────────────────

    private fun construirPiramide(cartas: List<Carta>): List<CartaPiramide> {
        require(cartas.size == CartaPiramide.TOTAL_CARTAS) { "La pirámide necesita 15 cartas" }
        val resultado = mutableListOf<CartaPiramide>()
        var siguiente = 0
        for (fila in CartaPiramide.FILAS downTo 1) {
            for (posicion in 0 until fila) {
                resultado += CartaPiramide(carta = cartas[siguiente], fila = fila, posicion = posicion)
                siguiente++
            }
        }
        return resultado
    }

    private fun destapar(estado: EstadoBarco): EstadoBarco {
        exigirFase(estado, BarcoFase.PIRAMIDE)
        check(estado.tragosPendientesRepartir == 0) {
            "Quedan ${estado.tragosPendientesRepartir} tragos por repartir antes de continuar"
        }
        val siguiente = estado.indiceCartaPiramideActual + 1
        if (siguiente > estado.piramide.lastIndex) return cerrarPiramide(estado)

        return estado.copy(
            piramide = estado.piramide.mapIndexed { indice, carta ->
                if (indice == siguiente) carta.copy(revelada = true) else carta
            },
            indiceCartaPiramideActual = siguiente,
        )
    }

    private fun descartar(estado: EstadoBarco, accion: BarcoAccion.DescartarCartasJugador): EstadoBarco {
        exigirFase(estado, BarcoFase.PIRAMIDE)
        val actual = checkNotNull(estado.cartaPiramideActual) { "Aún no se ha levantado ninguna carta" }
        val jugador = buscarJugador(estado, accion.jugadorId)

        require(accion.idsCartas.isNotEmpty()) { "Hay que descartar al menos una carta" }
        require(accion.idsCartas.toSet().size == accion.idsCartas.size) { "Ids de carta repetidos" }

        val cartas = accion.idsCartas.map { id ->
            requireNotNull(jugador.cartasEnMano.firstOrNull { it.id == id }) {
                "${jugador.nombre} no tiene la carta $id"
            }
        }
        require(cartas.all { it.numero == actual.carta.numero }) {
            "Solo se pueden descartar cartas de valor ${actual.carta.numero}"
        }

        val tragos = cartas.size * actual.tragosAsignados
        val ids = accion.idsCartas.toSet()
        val pendientes = estado.tragosPendientesPorJugador[jugador.id] ?: 0

        return estado.copy(
            jugadores = estado.jugadores.map {
                if (it.id == jugador.id) it.copy(cartasEnMano = it.cartasEnMano.filterNot { c -> c.id in ids }) else it
            },
            descarte = estado.descarte + cartas,
            tragosPendientesPorJugador = estado.tragosPendientesPorJugador + (jugador.id to pendientes + tragos),
        )
    }

    private fun repartir(estado: EstadoBarco, accion: BarcoAccion.RepartirTragos): EstadoBarco {
        exigirFase(estado, BarcoFase.PIRAMIDE)
        buscarJugador(estado, accion.origenJugadorId)
        val pendientes = estado.tragosPendientesPorJugador[accion.origenJugadorId] ?: 0
        check(pendientes > 0) { "El jugador ${accion.origenJugadorId} no tiene tragos por repartir" }

        require(accion.asignaciones.isNotEmpty()) { "Hay que repartir los tragos entre algún jugador" }
        require(accion.asignaciones.values.all { it > 0 }) { "Cada asignación debe ser positiva" }
        accion.asignaciones.keys.forEach { destino ->
            buscarJugador(estado, destino)
            require(destino != accion.origenJugadorId) { "No se puede repartir tragos a uno mismo" }
        }
        require(accion.asignaciones.values.sum() == pendientes) {
            "Hay que repartir exactamente $pendientes tragos (asignados ${accion.asignaciones.values.sum()})"
        }

        return estado.copy(
            tragosPendientesPorJugador = estado.tragosPendientesPorJugador - accion.origenJugadorId,
            historialTragos = estado.historialTragos + accion.asignaciones.map { (destino, cantidad) ->
                RegistroTrago(accion.origenJugadorId, destino, cantidad, MotivoTrago.REPARTO_PIRAMIDE)
            },
        )
    }

    /** Pirámide completa: el jugador con más cartas va al Barco; si hay empate, desempate. */
    private fun cerrarPiramide(estado: EstadoBarco): EstadoBarco {
        val base = estado.copy(descarte = estado.descarte + estado.piramide.map { it.carta })
        val maximo = base.jugadores.maxOf { it.numeroCartas }
        val candidatos = base.jugadores.filter { it.numeroCartas == maximo }.map { it.id }

        return if (candidatos.size == 1) {
            base.copy(
                faseActual = BarcoFase.BARCO_PASO_1_PAR_IMPAR,
                jugadorEnBarcoId = candidatos.single(),
                candidatosDesempate = emptyList(),
                desempate = null,
            )
        } else {
            base.copy(
                faseActual = BarcoFase.DESEMPATE,
                candidatosDesempate = candidatos,
                desempate = DesempateState.iniciar(candidatos),
            )
        }
    }

    // ────────────────────────────── Desempate ────────────────────────────────

    private fun resolverDesempate(estado: EstadoBarco): EstadoBarco {
        exigirFase(estado, BarcoFase.DESEMPATE)
        var actual = estado
        val sacadas = mutableListOf<CartaDesempate>()
        for (jugadorId in estado.candidatosDesempate) {
            val (carta, siguiente) = robarCarta(actual)
            actual = siguiente
            sacadas += CartaDesempate(jugadorId, carta)
        }

        val mejor = sacadas.maxWith(COMPARADOR_DESEMPATE)
        val ganadores = sacadas.filter { COMPARADOR_DESEMPATE.compare(it, mejor) == 0 }
        val conCartas = actual.copy(
            descarte = actual.descarte + sacadas.map { it.carta },
            cartasDesempate = sacadas,
        )

        return if (ganadores.size == 1) {
            conCartas.copy(
                faseActual = BarcoFase.BARCO_PASO_1_PAR_IMPAR,
                jugadorEnBarcoId = ganadores.single().jugadorId,
                candidatosDesempate = emptyList(),
                desempate = null,
            )
        } else {
            // Empate total (mismo valor y palo, posible con multimazo): repiten solo los empatados.
            val nuevosCandidatos = ganadores.map { it.jugadorId }
            conCartas.copy(
                candidatosDesempate = nuevosCandidatos,
                desempate = conCartas.desempate?.let {
                    DesempateState.iniciar(nuevosCandidatos, ronda = it.ronda + 1)
                },
            )
        }
    }

    private fun sacarCartaDesempate(estado: EstadoBarco, jugadorId: String): EstadoBarco {
        exigirFase(estado, BarcoFase.DESEMPATE)
        val dueloActual = estado.desempate ?: DesempateState.iniciar(estado.candidatosDesempate)
        check(!dueloActual.resuelto) { "El duelo de desempate ya está resuelto; confirma para continuar" }
        require(jugadorId in dueloActual.contendientesIds) {
            "El jugador $jugadorId no participa en este desempate"
        }
        check(dueloActual.cartasExtraidas[jugadorId] == null) {
            "El jugador $jugadorId ya sacó su carta en la ronda ${dueloActual.ronda}"
        }

        val (carta, trasRobo) = robarCarta(estado)
        val nombresPorId = trasRobo.jugadores.associate { it.id to it.nombre }
        val cartasConNueva = dueloActual.cartasExtraidas + (jugadorId to carta)
        val rondaCompleta = dueloActual.contendientesIds.all { cartasConNueva[it] != null }
        val nuevoDuelo = registrarCartaDesempate(
            estado = dueloActual,
            jugadorId = jugadorId,
            carta = carta,
            nombresPorId = nombresPorId,
        )

        if (!rondaCompleta) {
            return trasRobo.copy(desempate = nuevoDuelo)
        }

        val cartasRonda = dueloActual.contendientesIds.map { id ->
            CartaDesempate(id, checkNotNull(cartasConNueva[id]))
        }

        return if (nuevoDuelo.resuelto) {
            trasRobo.copy(
                desempate = nuevoDuelo,
                cartasDesempate = cartasRonda,
            )
        } else {
            trasRobo.copy(
                desempate = nuevoDuelo,
                candidatosDesempate = nuevoDuelo.contendientesIds,
                cartasDesempate = cartasRonda,
                descarte = trasRobo.descarte + cartasRonda.map { it.carta },
            )
        }
    }

    private fun confirmarFinDesempate(estado: EstadoBarco): EstadoBarco {
        exigirFase(estado, BarcoFase.DESEMPATE)
        val duelo = checkNotNull(estado.desempate) { "No hay un duelo de desempate activo" }
        check(duelo.resuelto && duelo.perdedorId != null) {
            "El duelo de desempate todavía no está resuelto"
        }

        val perdedorId = duelo.perdedorId
        val cartasDuelo = duelo.cartasExtraidas.values.filterNotNull()

        return estado.copy(
            faseActual = BarcoFase.BARCO_PASO_1_PAR_IMPAR,
            jugadorEnBarcoId = perdedorId,
            candidatosDesempate = emptyList(),
            desempate = null,
            descarte = estado.descarte + cartasDuelo,
            historialTragos = estado.historialTragos + RegistroTrago(
                origenJugadorId = null,
                destinoJugadorId = perdedorId,
                cantidad = TRAGOS_PENALIZACION_DESEMPATE,
                motivo = MotivoTrago.DESEMPATE,
            ),
        )
    }

    // ─────────────────────────────── El Barco ────────────────────────────────

    private fun evaluarPaso2(carta: Carta, previa: Carta, eleccionArriba: Boolean): ResultadoPasoBarco = when {
        carta.numero == previa.numero -> ResultadoPasoBarco.FALLO
        (carta.numero > previa.numero) == eleccionArriba -> ResultadoPasoBarco.ACIERTO
        else -> ResultadoPasoBarco.FALLO
    }

    private fun evaluarPaso3(carta: Carta, racha: List<Carta>, eleccionDentro: Boolean): ResultadoPasoBarco {
        val extremoBajo = racha.minOf { it.numero }
        val extremoAlto = racha.maxOf { it.numero }
        if (carta.numero == extremoBajo || carta.numero == extremoAlto) return ResultadoPasoBarco.REPETIDA
        val dentro = carta.numero > extremoBajo && carta.numero < extremoAlto
        return if (dentro == eleccionDentro) ResultadoPasoBarco.ACIERTO else ResultadoPasoBarco.FALLO
    }

    /**
     * Roba una carta y aplica el resultado:
     * - ACIERTO: la carta entra en la racha y se avanza a [siguiente].
     * - FALLO: 1 trago de castigo y reinicio al paso 1 (el historial se conserva).
     * - REPETIDA (solo paso 3): 1 trago, se queda en el paso 3 con la racha intacta.
     */
    private fun responderPaso(
        estado: EstadoBarco,
        fase: BarcoFase,
        siguiente: BarcoFase,
        evaluar: (Carta, List<Carta>) -> ResultadoPasoBarco,
    ): EstadoBarco {
        exigirFase(estado, fase)
        val barcoId = checkNotNull(estado.jugadorEnBarcoId) { "No hay jugador en el Barco" }
        val (carta, tras) = robarCarta(estado)
        val resultado = evaluar(carta, tras.rachaBarco)
        val conHistorial = tras.copy(
            cartasBarcoReveladas = tras.cartasBarcoReveladas + carta,
            ultimoResultadoBarco = resultado,
        )

        return when (resultado) {
            ResultadoPasoBarco.ACIERTO -> conHistorial.copy(
                rachaBarco = conHistorial.rachaBarco + carta,
                faseActual = siguiente,
            )
            ResultadoPasoBarco.REPETIDA -> conTragoDeCastigo(
                conHistorial.copy(descarte = conHistorial.descarte + carta),
                barcoId,
                MotivoTrago.CARTA_REPETIDA_BARCO,
            )
            ResultadoPasoBarco.FALLO -> conTragoDeCastigo(
                conHistorial.copy(
                    descarte = conHistorial.descarte + conHistorial.rachaBarco + carta,
                    rachaBarco = emptyList(),
                    faseActual = BarcoFase.BARCO_PASO_1_PAR_IMPAR,
                ),
                barcoId,
                MotivoTrago.FALLO_BARCO,
            )
        }
    }

    private fun conTragoDeCastigo(estado: EstadoBarco, barcoId: String, motivo: MotivoTrago): EstadoBarco =
        estado.copy(
            tragosCastigoBarco = estado.tragosCastigoBarco + 1,
            historialTragos = estado.historialTragos + RegistroTrago(null, barcoId, 1, motivo),
        )

    // ─────────────────────────────── Utilidades ──────────────────────────────

    /** Roba una carta; si el mazo está vacío, rebaraja el descarte. */
    private fun robarCarta(estado: EstadoBarco): Pair<Carta, EstadoBarco> {
        val listo = if (estado.barajaRestante.estaVacia) {
            estado.copy(barajaRestante = Baraja(estado.descarte).barajar(random), descarte = emptyList())
        } else {
            estado
        }
        check(!listo.barajaRestante.estaVacia) { "No quedan cartas en el mazo ni en el descarte" }
        val robado = listo.barajaRestante.robar(1)
        return robado.cartas.single() to listo.copy(barajaRestante = robado.baraja)
    }

    private fun exigirFase(estado: EstadoBarco, esperada: BarcoFase) {
        check(estado.faseActual == esperada) {
            "Acción no válida en la fase ${estado.faseActual} (se esperaba $esperada)"
        }
    }

    private fun buscarJugador(estado: EstadoBarco, id: String): Jugador =
        requireNotNull(estado.jugadores.firstOrNull { it.id == id }) { "Jugador desconocido: $id" }

    companion object {
        /** Penalización estándar por perder el duelo de desempate. */
        const val TRAGOS_PENALIZACION_DESEMPATE: Int = 1

        /** Orden de palos para desempatar: Oros > Copas > Espadas > Bastos. */
        fun rangoPalo(palo: Palo): Int = when (palo) {
            Palo.OROS -> 4
            Palo.COPAS -> 3
            Palo.ESPADAS -> 2
            Palo.BASTOS -> 1
        }

        private val COMPARADOR_DESEMPATE: Comparator<CartaDesempate> =
            compareBy<CartaDesempate>({ it.carta.numero }, { rangoPalo(it.carta.palo) })
    }
}
