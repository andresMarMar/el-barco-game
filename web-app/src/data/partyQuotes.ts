export type CategoriaFraseFiesta =
  | "trago_individual"
  | "trago_multiple"
  | "hito_5"
  | "hito_10"
  | "entrada_barco";

export const FRASES_TRAGO_INDIVIDUAL: string[] = [
  "Un sorbito náutico para templar el pulso, {jugador}.",
  "¡Salud, {jugador}! Ese trago entra solo.",
  "Uno no hace daño, pero empieza a sumar, {jugador}.",
  "Lubricando la garganta del marinero {jugador}.",
  "¡Trago de cortesía para {jugador}!",
  "{jugador}, bebe un poco que te estás secando.",
  "Un traguito para no perder el ritmo de la taberna.",
  "A tu salud, {jugador}. Ni lo has visto venir.",
  "Agua salada no, pero este trago va directo a {jugador}.",
  "Para calentar motores: fondo suave, {jugador}.",
  "{jugador}, dale un beso a ese vaso.",
  "Que corra el aire y baje ese trago, {jugador}.",
  "¡El capitán ordena: un trago para {jugador}!",
  "Poquito a poco se llena el buche, ¿verdad {jugador}?",
  "Trago preventivo para {jugador}.",
  "¡Trago va! Afina la puntería para la próxima, {jugador}.",
  "Un trago limpio para mantener la compostura.",
  "{jugador}, no mires el vaso con miedo y bebe.",
  "Solo uno, {jugador}. Tienes margen de sobra... de momento.",
  "El mar está picado y ese trago es para ti, {jugador}.",
];

export const FRASES_TRAGO_MULTIPLE: string[] = [
  "¡Combo recibido! Te caen {n} tragos de golpe, {jugador}.",
  "{jugador}, te acaban de llenar el depósito con {n} tragos.",
  "Eso no es un castigo, {jugador}, es un ataque coordinado.",
  "Empieza a tragar, {jugador}, que son {n} seguidos.",
  "¡Artillería pesada! {n} tragos directos al hígado de {jugador}.",
  "{jugador}, pide hielo que se te acumula la faena.",
  "Alguien le tiene muchas ganas a {jugador}... ¡toma {n}!",
  "{jugador}, respira hondo antes de pegarle al vaso.",
  "¡Ronda múltiple! Que rule el vaso de {jugador}.",
  "Te han dejado tiritando: {n} tragazos para ti, {jugador}.",
  "{jugador}, no te quejes y dale ritmo a esos {n} tragos.",
  "Menuda ráfaga te acaba de caer, {jugador}.",
  "¡A remar! {jugador} se tiene que beber {n} del tirón.",
  "{jugador}, vas a necesitar flotador como sigas a este ritmo.",
  "Aviso de temporal: {n} tragos impactando en {jugador}.",
  "{jugador}, la tripulación ha hablado y te toca pagar el pato.",
  "¡Madre mía! {jugador} acaba de recibir un cargamento de {n} tragos.",
  "Prepara el gaznate, {jugador}, que no bajan solos.",
  "{jugador}, te han fusilado a base de tragos.",
  "Menos charla y más trago: tienes {n} pendientes, {jugador}.",
];

export const FRASES_HITO_5_TRAGOS: string[] = [
  "¡5 tragos para {jugador}! El motor ya está caliente.",
  "{jugador} ya empieza a ver las cartas con relieve.",
  "Primer control de alcoholemia superado para {jugador}: ¡5 tragos!",
  "Ojo con {jugador}, que le ha cogido el gusto al vaso.",
  "5 tragos... {jugador} ya no distingue un Rey de copas de un camarero.",
  "Tripulante {jugador} entrando en zona de turbulencias.",
  "¡5 tragos encima! {jugador} empieza a balancearse con las olas.",
  "A este paso, {jugador} patrocina la fiesta esta noche.",
  "{jugador} lleva 5 tragos y sigue diciendo que controla.",
  "¡Alerta en cubierta! {jugador} alcanza el primer escalón de 5.",
  "{jugador} ya camina por la taberna como si hubiera oleaje.",
  "5 tragos para {jugador}. Esto no ha hecho más que empezar.",
  "¿Alguien le ha echado gasolina al vaso de {jugador}? Lleva 5.",
  "{jugador} ya se sabe de memoria el sabor del fondo del vaso.",
  "5 tragos: {jugador} empieza a perder la vergüenza y los reflejos.",
  "¡Cuidado con {jugador}, que va embalado hacia el timón!",
  "El vaso de {jugador} tiene agujero... ¡5 tragos ya!",
  "{jugador} pide pista de aterrizaje tras estos 5 tragos.",
  "Ritmo sabrosón: 5 tragos para el cuerpo de {jugador}.",
  "{jugador} acaba de desbloquear el nivel 'marejadilla' con 5 tragos.",
];

export const FRASES_HITO_10_TRAGOS: string[] = [
  "¡10 TRAGOS! ¡Alguien que le esconda el vaso a {jugador}!",
  "{jugador} solicitando rescate marítimo urgente tras 10 tragos.",
  "A este paso {jugador} se bebe hasta el agua de los floreros.",
  "¡Alerta roja! {jugador} va directo a gobernar el fondo marino.",
  "10 tragos... Si {jugador} sobrevive a esto, lo coronamos capitán.",
  "El hígado de {jugador} acaba de abandonar el grupo de WhatsApp.",
  "¡Pasadle un cubo a {jugador} que el barco se le hunde!",
  "{jugador} ya no juega a las cartas, juega a mantenerse en pie.",
  "10 tragazos. {jugador} ya ve 8 cartas en vez de 4.",
  "¡Parada técnica! {jugador} va camino de batir el récord Guinness.",
  "10 tragos en el cuerpo... {jugador} ya habla con acento pirata.",
  "Emergencia en la taberna: {jugador} necesita asistencia médica o más hielo.",
  "¡Que alguien le quite las llaves del barco a {jugador} por favor!",
  "{jugador} lleva 10 tragos y todavía cree que va ganando.",
  "El barco no se hunde, lo está hundiendo {jugador} a tragos.",
  "10 tragos acumulados: {jugador} ya está en modo piloto automático.",
  "Por favor, que un alma caritativa le dé un vaso de agua a {jugador}.",
  "{jugador} acaba de pagar la hipoteca del dueño de la taberna con 10 tragos.",
  "¡10 tragos! {jugador} ya no sabe si juega a El Barco o al parchís.",
  "Leyenda viva de la cubierta: {jugador} cruza la barrera de los 10.",
];

export const FRASES_ENTRADA_BARCO: string[] = [
  "¡A REMAR! {jugador} se sube al barco sin billete de vuelta.",
  "La tripulación te abandona a tu suerte, {jugador}. ¡Al barco!",
  "{jugador}, te ha tocado el premio gordo: ¡Las 4 Pruebas!",
  "Bienvenido a bordo del dolor, marinero {jugador}.",
  "Todo el mundo a mirar: {jugador} se enfrenta a El Barco.",
  "{jugador}, o tienes puntería divina o sales en ambulancia.",
  "¡Subiendo la pasarela! {jugador} tiene cita con el destino.",
  "Que empiece el show: {jugador} contra las 4 pruebas.",
  "{jugador}, reza lo que sepas antes de tirar la primera carta.",
  "El Barco tiene hambre y ha elegido a {jugador} para cenar.",
  "4 aciertos seguidos o condenado al fondo del mar, {jugador}.",
  "{jugador}, la suerte te ha dado la espalda por completo.",
  "Hora de pagar las deudas con la taberna: ¡{jugador} al barco!",
  "No hay escapatoria, {jugador}. Empieza a rezar por los pares y los impares.",
  "El timón está roto y el capitán castigado es {jugador}.",
  "Silencio en la sala: {jugador} se la juega en Las 4 Pruebas.",
  "A ver cuántas rondas duras en El Barco, {jugador}...",
  "{jugador}, prepárate para beber hasta que aciertes las 4.",
  "¡Castigado al mástil mayor! Buena suerte en El Barco, {jugador}.",
  "El peor final posible para una gran partida: ¡{jugador} al Barco!",
];

const ultimoIndicePorPool = new WeakMap<string[], number>();
const bolsasPorPool = new WeakMap<string[], number[]>();

function siguienteIndiceSinRepetir(lista: string[]): number {
  if (lista.length === 0) return -1;
  if (lista.length === 1) return 0;

  let bolsa = bolsasPorPool.get(lista);
  if (!bolsa || bolsa.length === 0) {
    bolsa = Array.from({ length: lista.length }, (_, i) => i);
    for (let i = bolsa.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bolsa[i], bolsa[j]] = [bolsa[j], bolsa[i]];
    }
    const ultimo = ultimoIndicePorPool.get(lista);
    if (ultimo !== undefined && bolsa[bolsa.length - 1] === ultimo && bolsa.length > 1) {
      const swapIdx = Math.floor(Math.random() * (bolsa.length - 1));
      [bolsa[bolsa.length - 1], bolsa[swapIdx]] = [bolsa[swapIdx], bolsa[bolsa.length - 1]];
    }
    bolsasPorPool.set(lista, bolsa);
  }

  const elegido = bolsa.pop()!;
  ultimoIndicePorPool.set(lista, elegido);
  return elegido;
}

export function obtenerFraseAleatoria(lista: string[], jugador: string, n?: number): string {
  const idx = siguienteIndiceSinRepetir(lista);
  if (idx < 0) return "";
  return lista[idx].replace(/{jugador}/g, jugador).replace(/{n}/g, String(n ?? 1));
}

export function obtenerFrasePorCategoria(
  categoria: CategoriaFraseFiesta,
  jugador: string,
  n?: number,
): string {
  switch (categoria) {
    case "trago_individual":
      return obtenerFraseAleatoria(FRASES_TRAGO_INDIVIDUAL, jugador, n);
    case "trago_multiple":
      return obtenerFraseAleatoria(FRASES_TRAGO_MULTIPLE, jugador, n);
    case "hito_5":
      return obtenerFraseAleatoria(FRASES_HITO_5_TRAGOS, jugador, n);
    case "hito_10":
      return obtenerFraseAleatoria(FRASES_HITO_10_TRAGOS, jugador, n);
    case "entrada_barco":
      return obtenerFraseAleatoria(FRASES_ENTRADA_BARCO, jugador, n);
  }
}
