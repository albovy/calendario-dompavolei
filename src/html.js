// Página HTML con los partidos («Salidas desde Os Remedios»: lista, vista mensual, clasificaciones,
// filtros, imprimir): la plantilla (plantilla.html) con los datos dentro, en JSON, y el escudo del club.
// Los datos nacieron como traducción de New-Html de calendario-voley.ps1; desde septiembre de 2026 llevan
// también resultados, clasificaciones y el mensaje para el grupo de WhatsApp, que el .ps1 no tiene, y la
// plantilla es otra (el diseño nuevo; la del .ps1 y su traducción se retiraron).

import { readFileSync } from 'node:fs';
import { idPartido } from './manuales.js';
import { conHora } from './partidos.js';
import { aEntero, aviso, claveSinCaja, fmt, hora, ordenarUnicos, txt } from './util.js';
import { mensajesWhatsApp } from './whatsapp.js';

// La plantilla, con __TITULO__ y __DATOS__. Sin CR: aunque Git la saque con CRLF en Windows, la página
// sale igual que en GitHub Actions.
const PLANTILLA = readFileSync(new URL('./plantilla.html', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const ESTADOS = new Map([['confirmada', 'c'], ['provisional', 'p'], ['sinhora', 'h'], ['pendiente', 'x']]);

// Dirección donde se publica el .ics (config.json > calendario_publicado): la página enlaza con esa
// carpeta para suscribirse. Como -match de PowerShell: sin distinguir mayúsculas, "." no incluye el
// salto de línea y "$" admite un salto de línea al final.
const RE_PUBLICADA = /^(https?:\/\/[^\n]+\/)([^/]+\.ics)(?=\n?$)/i;

// Barra invertida, construida por partes a propósito (ver más abajo).
const BARRA = String.fromCharCode(92);

// ConvertTo-Json de PowerShell 7 (Newtonsoft) también escapa NEL, LS y PS (U+0085, U+2028, U+2029).
const RE_SEPARADORES = new RegExp(`[${String.fromCharCode(0x85, 0x2028, 0x2029)}]`, 'g');

// Lo que WebUtility.HtmlEncode pone en lugar de un sustituto (surrogate) suelto: U+FFFD.
const CARACTER_SUSTITUTO = String.fromCharCode(0xFFFD);

const ENTIDADES = new Map([['<', '&lt;'], ['>', '&gt;'], ['"', '&quot;'], ["'", '&#39;'], ['&', '&amp;']]);

// Como WebUtility.HtmlEncode de .NET (el de PowerShell 7): < > " ' & con su entidad, los caracteres
// del 160 al 255 y los de fuera del plano básico (emojis) como "&#número;", y un sustituto suelto
// como U+FFFD.
export function codificarHtml(valor) {
  let r = '';
  for (const c of txt(valor)) {
    const codigo = c.codePointAt(0);
    if (ENTIDADES.has(c)) r += ENTIDADES.get(c);
    else if ((codigo >= 160 && codigo <= 255) || codigo > 0xFFFF) r += `&#${codigo};`;
    else if (codigo >= 0xD800 && codigo <= 0xDFFF) r += CARACTER_SUSTITUTO;
    else r += c;
  }
  return r;
}

function datosPabellones(partidos, pabellones) {
  // Dirección y municipio de cada pabellón (para el correo de "Pedir bus"). La caché no distingue
  // mayúsculas, como el @{} del .ps1 (claveSinCaja).
  if (!pabellones) return {};
  const entradas = [];
  for (const n of ordenarUnicos(partidos.map((p) => p.pabellon).filter((n) => n))) {
    const k = claveSinCaja(pabellones, n);
    const e = Object.hasOwn(pabellones, k) ? pabellones[k] : null;
    if (e && e.lat != null) entradas.push([n, { dir: txt(e.direccion), mun: txt(e.municipio) }]);
  }
  // fromEntries y no pabs[n] = ...: así también vale un pabellón que se llame "__proto__".
  return Object.fromEntries(entradas);
}

// Los datos de la página (el JSON de <script id="datos">), sin el escudo (lo añade crearHtml).
// generado: { pared, utc } (o directamente el Date de pared). datosDe: Date de pared de los datos si no son de ahora
// (se usa lo guardado), o null: es lo que la página dice en «actualizados el». caduca: Date de
// pared a partir de la cual la página avisa de que los datos están viejos, o null (ver actualizarFederacion).
// salidas: el de configSalidas o null. pabellones: la caché de resolverPabellones o null. pedirBus: el de configPedirBus o null.
// clasificaciones: las de clasificaciones() de resultados.js. edicion: el de configEdicion (manuales.js) o null.
// insta: el de prepararInstagram (instagram.js) o null.
function datosPagina({ partidos, equipos, nombreClub, nombreCorto, temporada, ics, xlsx, generado, datosDe = null, caduca = null, urlPublicada,
  salidas, pabellones, pedirBus, duracion, clasificaciones = [], edicion = null, insta = null }) {
  const pared = generado instanceof Date ? generado : generado.pared;
  const bus = pedirBus ? { ...pedirBus, dur: aEntero(duracion) } : null;
  const pub = RE_PUBLICADA.exec(txt(urlPublicada));
  // Mensaje para el grupo de WhatsApp de las familias (en el primer partido del día de cada equipo).
  const mensajes = mensajesWhatsApp(partidos, { salidas, pedirBus, duracion: aEntero(duracion) || 120, pabellones, hoy: pared });
  // El de un partido de prueba avisa, por si se manda sin querer al grupo de verdad.
  const mensajeDe = (p) => {
    const m = mensajes.get(p) ?? '';
    return p.demo && m ? `🧪 *PRUEBA*: este partido no es real.\n\n${m}` : m;
  };
  const datos = {
    club: txt(nombreClub),
    corto: txt(nombreCorto),
    temporada: txt(temporada),
    generado: fmt(datosDe ?? pared, 'dd/MM/yyyy HH:mm'),
    copia: Boolean(datosDe),
    caduca: caduca ? `${fmt(caduca, 'yyyy-MM-dd')}T${fmt(caduca, 'HH:mm')}` : '',
    ics: txt(ics),
    xlsx: txt(xlsx),
    pub: pub ? { base: pub[1], ics: pub[2] } : null,
    // vel: la velocidad del bus (km/h) si el viaje sale de los km; red: a qué minutos se redondea la salida.
    sal: salidas ? { origen: salidas.origen, cal: salidas.calentamiento, vel: salidas.velocidadBus ?? null, red: salidas.redondeo } : null,
    bus,
    // Cambiar salidas desde la web («Modo entrenador»): el repositorio, el workflow que publica y su rama.
    // cifrada: la llave cifrada con la contraseña de los entrenadores (sin la contraseña no sirve de nada).
    edicion: edicion ? { repo: edicion.repo, workflow: edicion.workflow, rama: edicion.rama, ...(edicion.cifrada ? { cifrada: edicion.cifrada } : {}) } : null,
    // Botón «Instagram» del modo entrenador: los logos del patrocinador (pat) y la versión de arte.js (v), o null.
    insta: insta ? { pat: insta.patrocinadores.map((x) => ({ logo: x.logo, nombre: x.nombre })), v: insta.v } : null,
    pabs: datosPabellones(partidos, pabellones),
    equipos: equipos.map((e) => ({
      n: e.nombre, cat: e.categoria, ck: e.claveCategoria, ics: e.ics, np: e.partidos.length,
    })),
    partidos: partidos.map((p) => ({
      f: fmt(p.fecha, 'yyyy-MM-dd'),
      h: conHora(p) ? fmt(p.fecha, 'HH:mm') : '',
      e: ESTADOS.get(p.estado),
      cat: p.categoria,
      ck: p.claveCategoria,
      comp: p.competicion,
      l: p.local,
      v: p.visitante,
      lo: Boolean(p.esLocal),
      vo: Boolean(p.esVisitante),
      pab: p.pabellon,
      cond: p.condicion,
      s: hora(p.salida),
      ca: p.segundo ? '' : hora(p.calentamiento),
      vj: p.viajeMin != null && !p.segundo ? aEntero(p.viajeMin) : 0,
      casa: Boolean(p.enCasa),
      seg: Boolean(p.segundo),
      sp: p.salidaPrimero ? hora(p.salidaPrimero.salida) : '',
      mun: txt(p.municipio),
      r: p.resultado ? { m: p.resultado.marcador, s: p.resultado.sets } : null,
      wa: mensajeDe(p),
      // Partido de prueba (demo.js): la página solo lo enseña con «?demo» en la dirección.
      ...(p.demo ? { dm: 1 } : {}),
      // id: los 8 primeros caracteres del UID (para cambiar la hora desde la web); sm: hora puesta a mano (la
      // salida, fuera, o el calentamiento, en casa).
      ...(p.uid ? { id: idPartido(p) } : {}),
      ...(p.horaManual ? { sm: 1 } : {}),
    })),
    clas: clasificaciones.map((c) => ({
      eq: c.equipo,
      comp: c.competicion,
      g: c.grupo,
      url: c.url,
      act: c.actualizado ? fmt(c.actualizado, 'dd/MM HH:mm') : '',
      filas: c.filas.map((f) => ({ p: f.pos, n: f.equipo, pt: f.pt, pj: f.pj, pg: f.pg, pp: f.pp, sf: f.sf, sc: f.sc, o: Boolean(f.nuestro) })),
    })),
  };
  return datos;
}

// Lo de la app instalable en la cabecera de la página (__APP__): el manifiesto, el icono de la pestaña y,
// si lo hay, el de la pantalla de inicio del iPhone. app: { nombre, appleIcono } o null (sin app: nada).
function cabeceraApp(app) {
  if (!app) return '';
  return [
    '<link rel="manifest" href="manifest.webmanifest">',
    '<link rel="icon" type="image/png" sizes="192x192" href="iconos/192.png">',
    ...(app.appleIcono ? ['<link rel="apple-touch-icon" href="iconos/apple-touch-icon.png">'] : []),
    `<meta name="apple-mobile-web-app-title" content="${codificarHtml(app.nombre)}">`,
  ].join('\n');
}

// La plantilla con el título, lo de la app y los datos dentro.
function rellenarPlantilla(plantilla, datos, { nombreClub, temporada, app }) {
  // Como ConvertTo-Json: lo que falta sale como null (JSON.stringify quitaría la propiedad).
  let json = JSON.stringify(datos, (_clave, valor) => (valor === undefined ? null : valor));
  json = json.replace(RE_SEPARADORES, (c) => `${BARRA}u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  // Dentro de <script> no puede aparecer "</script>" ni "<!--": cada "<" se escribe con su escape JSON
  // (barra invertida + u003c). Se construye por partes a propósito para que ningún editor lo convierta en "<".
  json = json.split('<').join(`${BARRA}u003c`);
  if (json.includes('<')) throw new Error('Error interno: quedan "<" sin escapar en los datos de la página.');
  const valores = {
    TITULO: codificarHtml(`Partidos · ${txt(nombreClub)} · ${txt(temporada)}`),
    APP: cabeceraApp(app),
    DATOS: json,
  };
  // De una pasada y con función: lo que se mete no se vuelve a mirar (un "__DATOS__" en un nombre se queda
  // como está) y un "$&" o "$'" en los textos no se interpreta.
  return plantilla.replace(/__(TITULO|APP|DATOS)__/g, (_m, clave) => valores[clave]);
}

// El escudo del club (escudo.png) como data URI, para que la página no dependa de otro archivo; '' si
// no hay ruta o no existe (la página enseña entonces solo el nombre del club).
function escudoDataUri(ruta) {
  if (!ruta) return '';
  try {
    return `data:image/png;base64,${readFileSync(ruta).toString('base64')}`;
  } catch (e) {
    if (e.code !== 'ENOENT') aviso(`No se pudo leer el escudo (${e.message}); la página sale sin él.`);
    return '';
  }
}

// La página (calendario.html, la portada en la web). Opciones: las de datosPagina más rutaEscudo, el
// escudo.png del club (main.js usa el de la carpeta de config.json), y app, { nombre, appleIcono } si junto
// a la página van el manifiesto, los iconos y sw.js (ver prepararApp en main.js). "escudo" y "app" van los
// últimos en los datos.
export function crearHtml({ rutaEscudo = '', app = null, ...opciones }) {
  const datos = { ...datosPagina(opciones), escudo: escudoDataUri(rutaEscudo), app: Boolean(app) };
  return rellenarPlantilla(PLANTILLA, datos, { ...opciones, app });
}
