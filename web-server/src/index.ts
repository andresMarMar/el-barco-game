import os from "node:os";
import { createBarcoServer } from "./server.js";

const PORT = Number(process.env.PORT ?? 8080);
const HOST = process.env.HOST ?? "0.0.0.0";

const { httpServer, close } = createBarcoServer();

function obtenerIpsLan(): string[] {
  const interfaces = os.networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === "IPv4" && !info.internal) {
        ips.push(info.address);
      }
    }
  }
  return ips;
}

httpServer.listen(PORT, HOST, () => {
  console.log(`El Barco WebSocket Server escuchando en http://${HOST}:${PORT} (WS: /ws/barco, salud: /health)`);
  if (process.env.NODE_ENV !== "production") {
    for (const ip of obtenerIpsLan()) {
      console.log(`  LAN: ws://${ip}:${PORT}/ws/barco`);
    }
  }
});

let cerrando = false;
function apagarGraceful(senal: string): void {
  if (cerrando) return;
  cerrando = true;
  console.log(`Recibida señal ${senal}, cerrando servidor WebSocket…`);
  close()
    .then(() => process.exit(0))
    .catch((err: unknown) => {
      console.error("Error cerrando el servidor:", err);
      process.exit(1);
    });
}

process.on("SIGTERM", () => apagarGraceful("SIGTERM"));
process.on("SIGINT", () => apagarGraceful("SIGINT"));
