#!/usr/bin/env node
/**
 * Script ligero de Keep-Alive para evitar que el backend gratuito en Render
 * entre en suspensión (spin-down) durante sesiones activas de El Barco.
 *
 * Uso:
 *   node ping-cron.js           # Hace GET inmediato y repite cada 10 minutos
 *   node ping-cron.js --once    # Hace un único GET (ideal para cron / GitHub Actions)
 *
 * Variables de entorno opcionales:
 *   HEALTH_URL        URL del endpoint de salud (defecto: https://el-barco-ws.onrender.com/health)
 *   PING_INTERVAL_MS  Intervalo en ms (defecto: 600000 = 10 minutos)
 *   PING_TIMEOUT_MS   Timeout HTTP en ms (defecto: 15000 = 15 segundos)
 */

const HEALTH_URL = process.env.HEALTH_URL ?? "https://el-barco-ws.onrender.com/health";
const PING_INTERVAL_MS = Number(process.env.PING_INTERVAL_MS ?? 10 * 60 * 1000);
const PING_TIMEOUT_MS = Number(process.env.PING_TIMEOUT_MS ?? 15_000);
const RUN_ONCE = process.argv.includes("--once");

async function pingHealth() {
  const inicio = Date.now();
  const timestamp = new Date().toISOString();

  try {
    const response = await fetch(HEALTH_URL, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "el-barco-keep-alive/1.0",
      },
      signal: AbortSignal.timeout(PING_TIMEOUT_MS),
    });

    const latenciaMs = Date.now() - inicio;
    const cuerpo = await response.text();

    if (!response.ok) {
      console.error(
        `[${timestamp}] WARN GET ${HEALTH_URL} -> HTTP ${response.status} (${latenciaMs} ms): ${cuerpo.slice(0, 200)}`,
      );
      return false;
    }

    console.log(
      `[${timestamp}] OK GET ${HEALTH_URL} -> HTTP ${response.status} (${latenciaMs} ms) ${cuerpo.trim()}`,
    );
    return true;
  } catch (error) {
    const latenciaMs = Date.now() - inicio;
    const detalle = error instanceof Error ? error.message : String(error);
    console.error(`[${timestamp}] ERROR GET ${HEALTH_URL} (${latenciaMs} ms): ${detalle}`);
    return false;
  }
}

if (RUN_ONCE) {
  const ok = await pingHealth();
  process.exit(ok ? 0 : 1);
}

console.log(
  `Keep-alive iniciado para ${HEALTH_URL} cada ${Math.round(PING_INTERVAL_MS / 1000)}s (Ctrl+C para detener).`,
);

await pingHealth();

const timer = setInterval(() => {
  void pingHealth();
}, PING_INTERVAL_MS);

function detener(senal) {
  console.log(`Recibida señal ${senal}. Deteniendo keep-alive...`);
  clearInterval(timer);
  process.exit(0);
}

process.on("SIGINT", () => detener("SIGINT"));
process.on("SIGTERM", () => detener("SIGTERM"));
