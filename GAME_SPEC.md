# GAME_SPEC — App modular de juegos de cartas y previa

App Android (Kotlin + Jetpack Compose) con un Hub de juegos independientes.
Primer juego: **El Barco**. Paquete base: `com.example.previa`.

---

## 1. El Barco — Reglas

### 1.1 Baraja
- Baraja española de **40 cartas**: 4 palos (Bastos, Copas, Espadas, Oros) × 10 valores.
- Valores: `1` (As), `2`–`7`, `10` (Sota), `11` (Caballo), `12` (Rey). No existen 8 ni 9.
- Orden para comparar = valor numérico (`1 < 2 < … < 7 < 10 < 11 < 12`).
- Paridad: se usa el valor numérico (Sota=10 par, Caballo=11 impar, Rey=12 par).

### 1.2 Configuración
| Parámetro | Valores |
|---|---|
| Jugadores | 2 a 10 |
| Cartas por jugador | 4 o 5 (configurable) |

#### Modos de reparto (selección del usuario)
La pirámide usa 15 cartas, así que con una baraja quedan 25 para repartir. Por eso existen **dos modos**,
modelados por `ModoReparto` y validados por `ConfiguracionReparto` (`core.model`):

| Modo | Mazos | Jugadores admitidos | Regla |
|---|---|---|---|
| **1 mazo (clásico)** `UN_MAZO` | 1 (40 cartas) | 4 cartas → **2 a 6**; 5 cartas → **2 a 5** | Exige `jugadores × cartas ≤ 25`; si no, la configuración se rechaza |
| **Multimazo automático** `MULTIMAZO` | calculado | **2 a 10** | `mazos = ceil((15 + jugadores × cartas + 10) / 40)` |

- En multimazo, `10` es la reserva mínima de cartas para la fase del Barco. Ejemplos: 2 jug. × 4 → 1 mazo;
  6 × 4 → 2 mazos; 10 × 5 → 2 mazos.
- Los mazos se combinan con ids únicos: `COPAS_5` (mazo 1), `COPAS_5_M2` (mazo 2), etc. (`Baraja.crear(mazos = n)`).
- En ambos modos, si la baraja se agota (p. ej. 6 × 4 con 1 mazo deja 1 carta) durante el desempate o la fase
  del Barco, se **rebaraja el descarte** (cartas echadas y pirámide ya revelada).
- La UI debe ofrecer el selector de modo y deshabilitar/avisar de las combinaciones inválidas en `UN_MAZO`.

### 1.3 Preparación
1. Se baraja y se reparte `N` cartas (4 o 5) boca arriba **solo para su dueño** a cada jugador.
2. Se colocan **15 cartas boca abajo** formando una pirámide de 5 filas.

### 1.4 Pirámide
| Fila | Cartas | Tragos por carta |
|---|---|---|
| 5 (base) | 5 | 1 |
| 4 | 4 | 2 |
| 3 | 3 | 3 |
| 2 | 2 | 4 |
| 1 (cima) | 1 | 5 |

### 1.5 Dinámica de levantado
- Se levantan las cartas **de abajo a arriba** (fila 5 → fila 1), una a una.
- Al levantar una carta, **cada jugador que tenga en mano una carta del mismo valor** (el palo no importa)
  puede echarla (se descarta de su mano) y **reparte `N` tragos** (N = tragos de la fila).
- Un jugador con varias cartas coincidentes puede echarlas todas; cada una reparte `N` tragos.
- Los tragos pueden **repartirse entre varios jugadores** (p. ej. 4 tragos = 2+2, o 3+1).
  Se puede repartir a uno mismo solo si no hay otros jugadores (no aplica con ≥2).
- No hay obligación de echar carta (estrategia), pero la mano restante cuenta al final.

### 1.6 Fin de pirámide: selección del Barco
- Va al **Barco** el jugador con **más cartas en mano**.
- **Empate** en número de cartas: cada jugador empatado recibe una carta de desempate robada de la baraja;
  **la más alta (valor numérico) va al Barco**. Si hay empate de valor, se repite entre los empatados
  (en ese caso, se desempata por orden de palo: Oros > Copas > Espadas > Bastos).

### 1.7 Fase del Barco
El jugador del Barco debe acertar **4 pruebas seguidas**. Cada prueba roba una carta de la baraja.
**Si falla: bebe 1 trago y reinicia en el paso 1** (salvo excepción indicada).

1. **Par o impar** — Predice la paridad de la carta. Acierto → paso 2.
2. **Arriba o abajo** respecto a la carta del paso 1.
   - Carta mayor = "arriba"; menor = "abajo".
   - **Igual valor → falla: bebe y reinicia.**
3. **Dentro o fuera** del rango formado por las dos cartas anteriores (mín–máx).
   - **Dentro:** estrictamente entre mín y máx. **Fuera:** estrictamente menor que mín o mayor que máx.
   - **Carta repetida** (mismo valor que alguna de las dos anteriores): **bebe pero NO reinicia**;
     se descarta y se vuelve a robar para el paso 3.
   - Predicción incorrecta (no repetida) → bebe y reinicia.
   - Si las dos anteriores son iguales, el rango es vacío: "dentro" siempre falla.
4. **Palo** — Predice Bastos, Copas, Espadas u Oros. Si acierta, **finaliza la ronda** (el Barco se salva).
   Si falla, bebe y reinicia.

---

## 2. Arquitectura técnica

### 2.1 Paquetes
```
com.example.previa
├── core
│   ├── model        # Kotlin puro (sin Android): Palo, Carta, Baraja, Jugador, JuegoMeta
│   ├── navigation   # Rutas, NavHost del Hub, registro de juegos
│   └── ui           # Tema, componentes Compose reutilizables (carta, botones, diálogos)
└── games
    └── barco        # Feature autocontenida: state, intent, effect, viewmodel, reglas, screens
```
Cada juego futuro vive en `games.<nombre>` y se registra en el Hub mediante un `JuegoMeta`.
`games.*` depende de `core.*`; `core.*` **nunca** depende de `games.*`; los juegos no se conocen entre sí.

### 2.2 Patrón MVI / MVVM
- **`UiState`**: `data class` inmutable (solo `val`, colecciones `List`/`Map`/`Set` de solo lectura).
- **`Intent`/`Event`**: `sealed interface` con las acciones del usuario.
- **`Effect`**: eventos de una sola vez (navegación, snackbars) vía `SharedFlow`/`Channel`.
- **`ViewModel`**: expone `StateFlow<UiState>` (`MutableStateFlow` privado) y `onIntent(intent)`;
  los cambios usan `state.update { it.copy(...) }`.
- **Reglas de juego** en funciones/clases puras (sin Android) para testearlas con JUnit.
- La UI Compose observa con `collectAsStateWithLifecycle()` y es *stateless* (state hoisting).
- Inmutabilidad estricta: ninguna mutación in-place; las operaciones devuelven nuevas instancias.

### 2.3 Modelos (`core.model`)
| Clase | Descripción |
|---|---|
| `Palo` | Enum BASTOS, COPAS, ESPADAS, OROS + `nombreUi` + `colorArgb` (Long, sin dependencia de Compose) |
| `Carta` | `id`, `numero`, `palo`; `esPar`, `esFigura`, `nombreLegible` ("5 de Copas") |
| `Baraja` | Inmutable; `crear()`, `barajar()`, `robar(cantidad)` → `ResultadoRobo(cartas, baraja)` |
| `Jugador` | `id`, `nombre`, `cartasEnMano` |
| `JuegoMeta` | `id`, `titulo`, `descripcion`, `minJugadores`, `maxJugadores`, `rutaNavegacion` |
| `ModoReparto` | Enum `UN_MAZO` / `MULTIMAZO` + `nombreUi` |
| `ConfiguracionReparto` | `jugadores`, `cartasPorJugador`, `modo`; valida límites; expone `mazos`, `cartasRepartidas`, `maxJugadoresUnMazo()`, `mazosNecesarios()` |

### 2.4 Build y tests
- Gradle Kotlin DSL + version catalog (`gradle/libs.versions.toml`): AGP 8.7.3, Kotlin 2.0.21, Compose BOM 2024.12.01.
- `compileSdk/targetSdk = 35`, `minSdk = 24`, JVM 17, `allWarningsAsErrors = true`.
- Tests unitarios JVM (JUnit 4 + `kotlin-test`) en `app/src/test/java/com/example/previa/core/model/`.

### 2.5 Motor de reglas (`games.barco.domain`)
- `BarcoEngine(random)`: `iniciar(config, nombres)` y reductor puro `reducir(estado, accion): EstadoBarco`.
- Fases: `SIN_INICIAR → PIRAMIDE → (DESEMPATE) → BARCO_PASO_1..4 → FINALIZADO`.
- Pirámide: cada `DestaparSiguienteCartaPiramide` levanta una carta (fila 5 → 1). Tras levantar, los jugadores
  descartan cartas del mismo valor (`tragos = cartas × tragosDeFila`) y reparten **todos** sus tragos de una vez
  (se pueden dividir; no a uno mismo). No se puede levantar otra carta con tragos pendientes.
- **Cierre de pirámide:** con las 15 cartas levantadas y sin tragos pendientes, un `DestaparSiguienteCartaPiramide`
  adicional cierra la fase: va al Barco quien tenga más cartas; si hay empate pasa a `DESEMPATE`.
- Desempate: cada candidato roba una carta; gana la más alta (valor y luego palo Oros > Copas > Espadas > Bastos).
  Empate total (mismo valor y palo, multimazo) repite solo entre los empatados.
- Barco: acierto avanza; fallo = +1 trago y vuelta al paso 1 (historial conservado); paso 3 con valor igual a un extremo
  = +1 trago, **se queda en el paso 3** con la racha intacta; paso 4 acertado = `FINALIZADO`.
- Si el mazo se agota se rebaraja el descarte. Acciones en fase incorrecta lanzan `IllegalStateException`;
  argumentos inválidos lanzan `IllegalArgumentException`.
