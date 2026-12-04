export const AUDIO_MUTED_STORAGE_KEY = "el_barco_audio_muted";
export const AUDIO_VOLUME_STORAGE_KEY = "el_barco_audio_volume";
export const VOLUMEN_AUDIO_POR_DEFECTO = 0.2;

export function leerAudioSilenciadoGuardado(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(AUDIO_MUTED_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function guardarAudioSilenciado(silenciado: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUDIO_MUTED_STORAGE_KEY, silenciado ? "true" : "false");
  } catch {
    // Modo privado estricto en Safari: seguimos solo en memoria.
  }
}

export function leerVolumenAudioGuardado(): number {
  if (typeof window === "undefined") return VOLUMEN_AUDIO_POR_DEFECTO;
  try {
    const raw = window.localStorage.getItem(AUDIO_VOLUME_STORAGE_KEY);
    if (raw === null) return VOLUMEN_AUDIO_POR_DEFECTO;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return VOLUMEN_AUDIO_POR_DEFECTO;
    return Math.max(0, Math.min(1, parsed));
  } catch {
    return VOLUMEN_AUDIO_POR_DEFECTO;
  }
}

export function guardarVolumenAudio(volumen: number): void {
  if (typeof window === "undefined") return;
  try {
    const clamped = Math.max(0, Math.min(1, volumen));
    window.localStorage.setItem(AUDIO_VOLUME_STORAGE_KEY, clamped.toFixed(2));
  } catch {
    // Sin efecto en modo privado estricto.
  }
}

interface AcordeTaberna {
  bajo: number;
  notas: number[];
}

// Progresión cálida en Re Dórico (ambiente náutico / taberna nocturna suave)
const PROGRESION_TABERNA: readonly AcordeTaberna[] = [
  { bajo: 146.83, notas: [220.0, 261.63, 293.66, 349.23] }, // Dm7
  { bajo: 146.83, notas: [220.0, 293.66, 329.63, 349.23] }, // Dm9
  { bajo: 130.81, notas: [196.0, 261.63, 293.66, 329.63] }, // Cadd9
  { bajo: 130.81, notas: [196.0, 246.94, 293.66, 329.63] }, // Cmaj7(9)
  { bajo: 98.0, notas: [196.0, 233.08, 293.66, 349.23] }, // Gm7
  { bajo: 98.0, notas: [196.0, 233.08, 261.63, 293.66] }, // Gm11
  { bajo: 110.0, notas: [220.0, 261.63, 329.63, 392.0] }, // Am7
  { bajo: 110.0, notas: [220.0, 277.18, 329.63, 392.0] }, // A7 -> resuelve a Dm
];

type WindowConWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/**
 * Motor procedural ligero de ambiente náutico / taberna nocturna con Web Audio API.
 * - Cero dependencias externas ni archivos MP3 pesados.
 * - Cumple políticas de autoplay: solo arranca tras interacción real del usuario.
 * - Atenúa suavemente la música mientras habla el narrador TTS (ducking).
 */
class MotorAudioAmbienteTaberna {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oceanSource: AudioBufferSourceNode | null = null;
  private oceanLfo: OscillatorNode | null = null;
  private schedulerId: number | null = null;

  private pasoCompas = 0;
  private desbloqueado = false;
  private reproduciendo = false;

  private permitido = false;
  private silenciado = false;
  private volumen = VOLUMEN_AUDIO_POR_DEFECTO;
  private atenuadoPorVoz = false;

  estaSoportado(): boolean {
    if (typeof window === "undefined") return false;
    const w = window as WindowConWebkitAudio;
    return typeof window.AudioContext === "function" || typeof w.webkitAudioContext === "function";
  }

  estaDesbloqueado(): boolean {
    return this.desbloqueado && this.ctx?.state === "running";
  }

  /** Debe invocarse desde un gesto de usuario (clic, toque o tecla) para cumplir autoplay. */
  desbloquearPorInteraccion(): boolean {
    if (!this.estaSoportado()) return false;
    this.desbloqueado = true;

    if (!this.permitido || this.silenciado || this.volumen <= 0) {
      return this.estaDesbloqueado();
    }

    this.asegurarContexto();
    if (!this.ctx) return false;

    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {
        // El navegador aún no permite audio; se reintentará en el siguiente gesto.
      });
    }

    this.sincronizarReproduccion();
    return this.estaDesbloqueado();
  }

  configurarEstado(opts: {
    permitido: boolean;
    silenciado: boolean;
    volumen: number;
  }): void {
    this.permitido = opts.permitido;
    this.silenciado = opts.silenciado;
    this.volumen = Math.max(0, Math.min(1, opts.volumen));

    if (!this.permitido || this.silenciado || this.volumen <= 0) {
      this.actualizarGananciaMaestro(0);
      this.detenerScheduler();
      if (this.ctx && this.ctx.state === "running" && (!this.permitido || this.silenciado)) {
        void this.ctx.suspend().catch(() => {
          // Sin efecto.
        });
      }
      this.reproduciendo = false;
      return;
    }

    if (this.desbloqueado) {
      this.asegurarContexto();
      if (this.ctx && this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {
          // Esperará al siguiente gesto de usuario.
        });
      }
      this.sincronizarReproduccion();
    }
  }

  atenuarPorVoz(activo: boolean): void {
    this.atenuadoPorVoz = activo;
    if (this.permitido && !this.silenciado && this.volumen > 0) {
      this.actualizarGananciaMaestro(this.calcularGananciaObjetivo());
    }
  }

  detenerCompletamente(): void {
    this.permitido = false;
    this.reproduciendo = false;
    this.detenerScheduler();
    this.actualizarGananciaMaestro(0);
    if (this.ctx && this.ctx.state === "running") {
      void this.ctx.suspend().catch(() => {
        // Sin efecto.
      });
    }
  }

  private calcularGananciaObjetivo(): number {
    if (!this.permitido || this.silenciado || this.volumen <= 0) return 0;
    const factorDucking = this.atenuadoPorVoz ? 0.32 : 1;
    // Escalado logarítmico suave para que 20% sea cálido y discreto
    return Math.min(0.65, this.volumen * 0.65 * factorDucking);
  }

  private actualizarGananciaMaestro(objetivo: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ahora = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(objetivo, ahora, 0.08);
  }

  private asegurarContexto(): void {
    if (this.ctx || !this.estaSoportado()) return;
    try {
      const w = window as WindowConWebkitAudio;
      const Ctor = window.AudioContext ?? w.webkitAudioContext;
      if (!Ctor) return;

      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.iniciarOleajeNocturno(ctx, master);
    } catch {
      this.ctx = null;
      this.masterGain = null;
    }
  }

  /** Capa sutil de brisa marina y oleaje nocturno filtrada en graves. */
  private iniciarOleajeNocturno(ctx: AudioContext, destino: GainNode): void {
    try {
      const duracionSeg = 4;
      const bufferSize = ctx.sampleRate * duracionSeg;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      let ultimo = 0;
      for (let i = 0; i < bufferSize; i++) {
        const blanco = Math.random() * 2 - 1;
        // Ruido marrón suave para oleaje cálido
        ultimo = (ultimo + 0.025 * blanco) / 1.025;
        data[i] = ultimo * 2.2;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filtro = ctx.createBiquadFilter();
      filtro.type = "lowpass";
      filtro.frequency.value = 260;
      filtro.Q.value = 0.7;

      const gainOlas = ctx.createGain();
      gainOlas.gain.value = 0.14;

      // LFO muy lento (~11s por ola)
      const lfo = ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.09;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.05;

      lfo.connect(lfoGain);
      lfoGain.connect(gainOlas.gain);

      source.connect(filtro);
      filtro.connect(gainOlas);
      gainOlas.connect(destino);

      source.start();
      lfo.start();

      this.oceanSource = source;
      this.oceanLfo = lfo;
    } catch {
      // Si falla la capa de oleaje, la música sigue funcionando con los acordes.
    }
  }

  private sincronizarReproduccion(): void {
    if (!this.ctx || !this.masterGain) return;
    this.actualizarGananciaMaestro(this.calcularGananciaObjetivo());

    if (this.reproduciendo) return;
    this.reproduciendo = true;

    // Dispara el primer compás suavemente y programa el bucle cada 1.7s
    this.tocarCompasActual();
    this.detenerScheduler();
    this.schedulerId = window.setInterval(() => {
      if (!this.reproduciendo || !this.ctx || this.ctx.state !== "running") return;
      this.tocarCompasActual();
    }, 1700);
  }

  private detenerScheduler(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private tocarCompasActual(): void {
    if (!this.ctx || !this.masterGain) return;
    const acorde = PROGRESION_TABERNA[this.pasoCompas % PROGRESION_TABERNA.length];
    this.pasoCompas = (this.pasoCompas + 1) % PROGRESION_TABERNA.length;

    const ahora = this.ctx.currentTime + 0.04;

    // Bajo suave tipo contrabajo/laúd grave
    this.tocarNotaCalida(acorde.bajo, ahora, 1.55, 0.18, "sine", 420);

    // Arpegio náutico suave de 4 notas escalonadas en el compás
    acorde.notas.forEach((freq, idx) => {
      const inicio = ahora + idx * 0.36;
      const ganancia = idx === 0 ? 0.1 : 0.075;
      this.tocarNotaCalida(freq, inicio, 1.25, ganancia, "triangle", 1050);
    });
  }

  private tocarNotaCalida(
    frecuencia: number,
    inicio: number,
    duracion: number,
    picoGanancia: number,
    tipoOnda: OscillatorType,
    corteFiltroHz: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filtro = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = tipoOnda;
    osc.frequency.setValueAtTime(frecuencia, inicio);

    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(corteFiltroHz, inicio);
    filtro.Q.value = 0.6;

    env.gain.setValueAtTime(0.0001, inicio);
    env.gain.linearRampToValueAtTime(picoGanancia, inicio + 0.12);
    env.gain.exponentialRampToValueAtTime(0.0001, inicio + duracion);

    osc.connect(filtro);
    filtro.connect(env);
    env.connect(this.masterGain);

    osc.start(inicio);
    osc.stop(inicio + duracion + 0.05);
  }

  destruir(): void {
    this.detenerCompletamente();
    try {
      this.oceanSource?.stop();
      this.oceanLfo?.stop();
      void this.ctx?.close();
    } catch {
      // Sin efecto.
    }
    this.oceanSource = null;
    this.oceanLfo = null;
    this.ctx = null;
    this.masterGain = null;
  }
}

export const audioAmbienteTaberna = new MotorAudioAmbienteTaberna();
