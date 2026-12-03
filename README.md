# 🏴‍☠️ El Barco — Multiplayer Drinking Card Game

Juego de cartas y previa en tiempo real basado en la **baraja española clásica de 40 cartas** (Oros, Copas, Espadas y Bastos; del `1` al `7` y figuras `10` Sota, `11` Caballo, `12` Rey).  
El repositorio está organizado como un **monorepo multiplataforma** que conecta un cliente nativo **Android (Jetpack Compose)**, un servidor autoritativo **WebSocket (Node.js + TypeScript)** y una **PWA web móvil (React + Vite + Tailwind CSS)** lista para iPhone (Safari) y Android (Chrome).

---

## Arquitectura del Monorepo

```text
el-barco-game/
├── app/            # Cliente nativo Android (Kotlin, Jetpack Compose, Material 3, OkHttp WS)
├── web-server/     # Servidor autoritativo WebSocket en tiempo real (Node.js, TypeScript, ws)
├── web-app/        # Cliente web móvil PWA (React, TypeScript, Vite, Tailwind CSS)
└── render.yaml     # Blueprint de despliegue gratuito para el backend en Render
```

---

## Stack Tecnológico

| Módulo | Tecnologías principales | Rol |
| :--- | :--- | :--- |
| **`app/` (Android)** | Kotlin 2.0, Jetpack Compose, Material 3, Navigation, Coroutines/Flow, OkHttp WebSocket, Kotlinx Serialization | App nativa en modo **Local** (1 móvil) y **Sala Online** (WSS/WS) con las 40 cartas vectoriales de baraja española. |
| **`web-server/` (Backend)** | Node.js 20+, TypeScript estricto, `ws`, Vitest, Dockerfile multi-stage (`node:22-alpine`) | Gestión de salas por código de 4 letras, barajado autoritativo en servidor, privacidad de manos y reconexión con `sessionToken`. |
| **`web-app/` (PWA)** | React 18, TypeScript, Vite 6, Tailwind CSS, `qrcode.react`, `lucide-react` | Experiencia móvil multiplataforma (iOS Safari / Android Chrome) instalable como PWA, con volteo 3D, QR y hápticos. |
| **Infraestructura** | Render (`render.yaml` / `Dockerfile` + `/health`) y Vercel (`web-app/vercel.json`) | Despliegue gratuito HTTPS/WSS listo para producción. |

---

## Mecánicas Principales

- **Baraja española tradicional de 40 cartas**: palos **Oros, Copas, Espadas y Bastos** con pintas tradicionales en el marco y figuras **Sota (10), Caballo (11) y Rey (12)** (omitiendo 8 y 9; soporte multimazo automático para hasta 10 jugadores).
- **La Pirámide (5 filas)**: 15 cartas destapadas de abajo a arriba (Fila 5 = 1 trago hasta Fila 1 = 5 tragos). Quien tenga coincidencia numérica en su mano privada descarta y reparte tragos.
- **Arena de Desempate**: ante empate al cerrar la pirámide, los contendientes se enfrentan cara a cara. Quien saque la **carta con mayor valor numérico pierde y bebe** (con volteo 3D sincronizado, resaltado carmesí e insignia pulsante). En caso de empate exacto de valor numérico, se incrementa la `ronda`, se limpian las cartas y se repite el duelo.
- **Las 4 Pruebas de El Barco**: racha de 4 aciertos consecutivos (**1. Par/Impar**, **2. Arriba/Abajo**, **3. Dentro/Fuera** con regla de carta repetida sin reinicio, **4. Palo**).
- **Privacidad y permisos en tiempo real**: el servidor mantiene el mazo oculto y envía a cada cliente su propia `miManoPrivada` y sus `permisosCliente` (`puedoAccionar`, `debeSacarDesempate`).
- **Acceso rápido con QR (`?room=XXXX`)**: la sala de espera genera un código QR con enlace directo que autocompleta el código de 4 letras al abrirse en el móvil, además de guardar sesión para reconexión automática.

---

## Arranque en Local

### 1. Servidor WebSocket (`web-server/`)

```bash
cd web-server
npm install
npm test        # Ejecuta los tests unitarios del motor y desempate (Vitest)
npm run dev     # Arranca en ws://localhost:8080/ws/barco y muestra la IP LAN
```

Compilación y arranque de producción:

```bash
npm run build
npm start       # Ejecuta node dist/index.js (puerto dinámico process.env.PORT || 8080)
```

Endpoint de salud disponible en `GET /health`.

### 2. Aplicación Web Móvil PWA (`web-app/`)

```bash
cd web-app
npm install
npm run dev     # Expone la web en http://localhost:5173 y en la IP LAN (--host)
```

Para producción (Vercel / Cloudflare Pages), configura la variable de entorno documentada en `web-app/.env.example`:

```env
VITE_WS_URL=wss://<tu-servicio-render>.onrender.com/ws/barco
```

Build de producción:

```bash
npm run build
```

### 3. Aplicación Nativa Android (`app/`)

Requiere **JDK 21** (p. ej. Temurin 21) y Android SDK 35 (`compileSdk = 35`, `minSdk = 24`):

```powershell
# Desde la raíz del proyecto (Windows PowerShell)
.\gradlew.bat :app:testDebugUnitTest
.\gradlew.bat :app:assembleDebug
```

En la pantalla **Sala Online** de la app Android puedes alternar en tiempo real entre **Nube (WSS)** y **Red local (WS)** sin recompilar.

---

## Pruebas en Red Local (iPhone / Android)

1. Arranca `web-server` (`npm run dev`, puerto `8080`) y `web-app` (`npm run dev`, puerto `5173`) en el mismo equipo.
2. Conecta los teléfonos a la misma red Wi-Fi y abre `http://<IP_LAN_DEL_PC>:5173` en Safari (iPhone) o Chrome (Android).
3. Crea una sala desde un dispositivo y escanea el **código QR** desde el resto de móviles para unirse directamente.
