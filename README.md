# Calendario de partidos de Dompavolei

Partidos de todos los equipos de **DOMPAVOLEI** (voleibol, Galicia), sacados de las páginas de sus grupos
en la web de resultados de la [Federación Galega de Voleibol](https://volei.gal/competiciones/). La página se
vuelve a publicar cada hora (de 8:00 a 23:00); desde el 26/11/2026 GitHub no llega a la federación y los datos se
ponen al día desde otra conexión (ver «De dónde salen los partidos»).

- **Página con los partidos:** https://albovy.github.io/calendario-dompavolei/
- **Calendario para suscribirse** (Google Calendar, iPhone, Outlook):
  `https://albovy.github.io/calendario-dompavolei/calendario.ics`
  (en la página hay un botón «Suscribirse» y los enlaces de cada equipo)

## Cómo funciona

`src/main.js` (Node.js 20 o posterior, sin dependencias) lee los partidos de los grupos de la
federación apuntados en `config.json`, se queda con los del club indicado allí (ID 206572580) y genera la
página (plantilla `src/plantilla.html`, con el escudo del club, `escudo.png`, dentro), el `.ics`, un Excel y un `.ics` por equipo. La tarea `.github/workflows/calendario.yml`
lo ejecuta y publica el resultado en GitHub Pages. La carpeta `historial` guarda la lista de partidos cada vez que la federación cambia algo (su historial de cambios muestra qué cambió y cuándo).

Cada partido empieza en el calendario a la **hora de salida en bus desde Os Remedios** (partido − 1 h de calentamiento − viaje en bus: los km por carretera a 100 km/h, al alza; la salida, siempre a la hora en punto o a la media) o, en casa, a la hora de calentamiento. La hora del partido nunca se mueve: fuera, el calentamiento empieza al llegar (salida + viaje), así que lo que se gana al redondear la salida es calentamiento (y lo que se pierde si la salida es más tarde). También son «en casa» los partidos en cualquier pabellón de los municipios de `municipios_casa` (`config.json`, `salidas`; aquí Ourense, que la federación escribe también «Orense»): se va sin bus y el evento empieza a la hora de calentamiento. Solo cuentan los pabellones a menos de 15 km del club: así, si la dirección que da la federación trae la provincia donde iría el municipio, un pabellón de otra localidad a más de 15 km no se queda sin su salida en bus (uno más cercano sí saldría «en casa»: se corrige como se explica abajo). Los partidos que aún no tienen hora ya salen «en casa» si se juegan en uno de esos pabellones. Los tiempos de viaje se guardan en `pabellones.json` (el sitio de un pabellón nuevo sale de la página de su grupo; lo ya guardado no se toca y se puede corregir a mano) y se pueden fijar a mano en `config.json`. Los partidos del club de la temporada anterior (para los equipos que aún no juegan y para agosto) se guardan una vez, al cambiar de temporada, en `temporada-anterior.json`.

Para ajustar qué es «en casa»: el municipio de un pabellón es su `municipio` de `pabellones.json` (sale de la
dirección que da la federación: lo que sigue al código postal) y tiene que ser, entero, uno de los nombres de
`municipios_casa`, sin contar mayúsculas ni tildes. Si de la dirección no sale (la federación la da a veces
con el código postal al final), el pabellón se queda sin municipio y sale como de fuera: cuando está a menos
de 15 km del club, la publicación lo avisa en su registro («Sin municipio en pabellones.json…») y se arregla
escribiéndoselo ahí a mano; igual se corrige uno que traiga otra cosa en su lugar (la provincia, la
parroquia). Un tiempo puesto a mano en `tiempos_viaje_minutos` (`config.json`; por el nombre del pabellón o
una parte: `"O Pompeo": 15`) manda sobre el municipio: con él, un pabellón de Ourense sigue saliendo con bus
(y con 0 minutos, cualquiera es «en casa»). Sin `municipios_casa`, o con la lista vacía, solo es «en casa» el
pabellón del club (lo que esté a menos de 1 km); lo que no sea un nombre (dos en un mismo texto, por ejemplo)
se ignora con un aviso.

En los partidos ya jugados salen el **resultado** y los sets, y la pestaña **Clasificación** enseña la tabla
del grupo de cada equipo. Salen de las mismas páginas de los grupos, sin más descargas; la clasificación
solo se pide cuando cambian los partidos del grupo (después de todas las páginas: si falla, se enseña la
guardada y se vuelve a pedir en la próxima ejecución). Todo se guarda en `resultados.json`. Nunca se
descargan actas ni plantillas.

En los partidos por jugar, los botones **Copiar** y **WhatsApp** preparan un mensaje para el grupo de las
familias: día, salida y lugar, pabellón con mapa, calentamiento, partidos y vuelta aproximada.

### De dónde salen los partidos: los grupos de la federación

Desde el 06/11/2026 la federación no deja a los programas descargar su agenda (la «Agenda calendario» de
volei.gal, que tenía todos los partidos de Galicia: da 403). Los partidos salen de la página pública de cada
grupo en su web de resultados, la misma que enseña volei.gal: equipos y club, día y hora, pabellón con su
dirección y su mapa, estado, resultado y sets. Al leer los datos (cada hora, si GitHub llega a la federación) se
piden las de los grupos sin terminar (los terminados no se vuelven a pedir, salvo el repaso de las fases que se
explica abajo), con al menos 1,5 s entre una y otra y con el User-Agent de siempre del programa
(`calendario-voley/1.0`); nunca actas, previos, plantillas ni nada bajo `/json/`, y sin seguir redirecciones. Si la federación falla o dice que no, se sigue con lo guardado en
`resultados.json`, y la página dice de cuándo es («actualizados el»); si no hay nada guardado, da error y la web se
queda como estaba. A las 48 horas de leer los datos, la página avisa de que puede haber cambios y, una vez al día, la
ejecución de las 8 acaba en rojo después de publicar, para que GitHub mande un correo. Ese correo solo le llega al
dueño de la llave con la que cron-job.org lanza la publicación, si tiene activados los avisos (en GitHub, **Settings** ›
**Notifications** › **Actions**): hay que comprobar que llega, porque del 30/11 al 15/12/2026 hubo 26 ejecuciones en
rojo y nadie se enteró. `resultados.json` solo se reescribe (y el workflow solo lo sube) cuando cambia algo de la federación; si
solo cambia la hora de consulta, como mucho cada 12 horas, así que esas 48 horas pueden quedarse en 36.

**Desde el 26/11/2026 las máquinas de GitHub no consiguen conectar con la federación** (solo llegaron tres ejecuciones,
el 30/11). No depende de la máquina: el 15/12/2026 se probaron 18 de 9 tipos y no conectó ninguna; desde una conexión
de casa va bien. Cuando no conecta, se publica lo guardado (opción `--sin-conexion`), también las horas que pongan los
entrenadores. Para poner los datos al día desde un ordenador que sí llegue:

```
git switch main
git pull
node src/main.js --salida web --nombre-base calendario --historial historial/partidos.txt
git add config.json resultados.json pabellones.json temporada-anterior.json historial/partidos.txt
git commit -m "Datos de la federación al día"
git push
```

El cambio que se sube lanza la publicación. Si el programa ha avisado con «! No se pudo actualizar…» o «! No se pudo
mirar…», la federación ha fallado y falta algo por leer (o todo): hay que repetirlo más tarde o desde otra conexión. Si no
ha fallado nada y `git commit` dice «nothing to commit», la federación no ha cambiado nada y lo guardado es reciente: no
hay nada que subir. Si `git push` se rechaza, mientras tanto ha entrado otro cambio (la hora de un entrenador, por
ejemplo): `git pull --rebase` y otra vez `git push`.

Desde el 16/11/2026 esas páginas mandan (302) a la web nueva de iSquad, la «BETA» (`/maqueta/`), que saca los
datos de `/json/` y por eso no sirve al programa. La propia web deja volver a la «Versión clásica» (el botón de
arriba; en la dirección, `clasica=1`): el programa pide las páginas así y recibe las de siempre. Los enlaces de
la página a la clasificación van sin `clasica=1`, así que a quien los abre la federación lo lleva a su web nueva.
**Si la federación retira la versión clásica**, el programa avisará al leer los datos («respuesta 302 Found, que lleva a
/maqueta/…») y seguirá con lo guardado: entonces solo quedará pedirle permiso para leer sus datos de otra forma.

Si la federación da un pabellón sin coordenadas (pasó con el I.E.S. AS LAGOAS: su mapa busca la dirección),
sus partidos salen «sin tiempo de viaje», con un aviso (y no «en casa», aunque el pabellón sea de Ourense). Se
arregla a mano en `pabellones.json`, poniéndole `municipio`, `direccion`, `lat` y `lon` (el viaje lo calcula el
programa en la ejecución siguiente; con las coordenadas, si su `municipio` es Ourense ya sale «en casa»), o con
un tiempo fijo en `config.json` (`salidas` › `tiempos_viaje_minutos`).

**Al empezar cada temporada hay que apuntar los grupos** de los equipos del club en `config.json`:

```json
"federacion": { "grupos": [{ "equipo": "DOMPAVOLEI SM1", "grupo": "3857", "competicion": "1516" }] }
```

`grupo` y `competicion` son el `id=` y el `id_competicion=` de la dirección de la página clásica del grupo
(`.../competicion.php?...&id=3857&...&id_competicion=1516`). Para verla desde la web nueva de la federación:
con el grupo abierto, el botón **Versión clásica** (arriba) abre esa página y los dos números están en su
dirección. En la dirección de la web nueva son `id=` (el grupo) y, cuando aparece, `comp=` (la competición):
`…&comp=1516&id=3857`. `equipo` solo sale en los mensajes. Se pueden apuntar antes de que la federación publique su
calendario: mientras un grupo no tenga partidos, sale un aviso. Mientras GitHub no llegue a la federación, después de
tocar los grupos hay que leer los datos desde otro ordenador y subirlo todo junto (los pasos de arriba): de un grupo que
no se ha leído nunca no salen los partidos, y la publicación lo avisa. Desde octubre, si el club no tiene ningún
partido en los grupos apuntados, la publicación da error (no se publica la temporada anterior en su lugar).

Las fases siguientes de esas competiciones (la segunda fase, por ejemplo) se encuentran solas: la página de un
grupo lista los demás con sus equipos, y los grupos nuevos del club se piden en la misma ejecución. Como la
federación los reparte cuando ya ha acabado la fase anterior, cuando el club ha terminado todos sus grupos de
una competición se vuelve a mirar la página del último al leer los datos (como mucho, una vez al día), durante 60 días
desde su último partido.

Para quitar una competición (o un grupo apuntado por error), se quitan de `config.json` todos sus grupos: en la
ejecución siguiente se olvidan sus partidos y los de las fases que encontró el programa. Mientras quede en
`config.json` algún grupo de esa competición, sus otros grupos con el club se siguen leyendo, como fases suyas.
Si la federación quita una de esas fases, al cabo de 48 horas el programa lo avisa al leer los datos y dice cuál es: se borra
a mano su entrada de `grupos` en `resultados.json`.

Lo que se pierde respecto a la agenda:

- **El aviso de horario provisional.** La página no dice si una hora está confirmada: con hora (o ya jugado)
  se da por confirmada, y sin hora sale «Fecha y hora por confirmar». Un partido aplazado o suspendido sale
  también así, en su día, hasta que la federación le pone la fecha nueva; si le quita la fecha, no sale (con
  un aviso) hasta que la tenga, como con la agenda.
- **`--club`, `--listar-clubs` y `--temporada` se limitan a lo apuntado.** Por el nombre, `--club` solo
  encuentra los clubs que juegan con el de `config.json`, y de cualquier club solo salen sus partidos en los
  grupos de `config.json`; `--listar-clubs` enseña esos clubs (y el listado oficial, sin partidos). `--club`
  por el nombre y `--listar-clubs` no guardan `resultados.json` ni, si la federación falla, le vuelven a pedir
  nada en esa ejecución.
  `--temporada`, `--desde` y `--hasta` solo valen dentro de la temporada en curso.
- **Los equipos o las competiciones nuevas** (un equipo nuevo del club, una copa) no aparecen solos: hay que
  apuntar su grupo en `config.json`.

### Instalar como app

La página se puede instalar en el móvil como una app: queda con el escudo en la pantalla de inicio (y en
el cajón de apps de Android) y se abre sin la barra del navegador. En el móvil sale un aviso bajo la barra,
que se puede cerrar; también está en **+ Calendario › Instalar como app**:

- **Android (Chrome):** botón **Instalar** del aviso, o menú ⋮ › «Instalar y crear acceso directo» › «Instalar».
- **iPhone (Safari):** Compartir (en iOS 26, primero «…») › «Añadir a pantalla de inicio» › «Añadir».
  La app del iPhone no comparte lo guardado con Safari: los equipos elegidos se eligen otra vez una vez.

Sin cobertura (en un pabellón, por ejemplo), la app enseña la última copia que vio, con un aviso
«Sin conexión» y la fecha de los datos; con cobertura siempre trae la página recién publicada, y al volver
a la app tras más de 30 minutos se pone al día sola.

Lo hacen `manifest.webmanifest`, los iconos (`iconos/`, junto a `config.json`; salen del escudo) y el
service worker `src/sw.js`, que `src/main.js` deja junto a la página si hay iconos. `sw.js` no debe cambiar
entre publicaciones ni de nombre. Para retirarlo (borrar `sw.js` no basta: los móviles se quedarían con el
que tienen), se cambia `src/sw.js` por este, que se borra a sí mismo y sus copias la siguiente vez que se abra
la página, y en `src/plantilla.html` se quita el `navigator.serviceWorker.register(...)`. Los iconos se quedan:
sin ellos no se publica `sw.js`.

```js
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const prefijo = 'calendario' + new URL(self.registration.scope).pathname + ':';
  for (const n of await caches.keys()) if (n.startsWith(prefijo)) await caches.delete(n);
  await self.registration.unregister();
  for (const v of await self.clients.matchAll({ type: 'window' })) v.navigate(v.url);
})()));
```

### Cambiar la salida del bus o el calentamiento desde la página

Los entrenadores pueden cambiar desde la propia página la **salida del bus** de un partido de fuera o el
**calentamiento** de uno en casa, con la marca «puesta a mano». La hora del partido nunca cambia: lo que gana o
pierde tiempo es el calentamiento (fuera empieza al llegar: salida + viaje; mientras se elige la hora, la
página dice cuánto queda). En 2 o 3 minutos sale en la página, en el mensaje de WhatsApp y en el correo de
«Pedir bus»; los calendarios suscritos, cuando su aplicación los vuelve a leer.

1. **La llave** (una, la crea el dueño del repositorio): en GitHub, foto de perfil › **Settings** › **Developer
   settings** › **Personal access tokens** › **Fine-grained tokens** › **Generate new token**. Nombre (p. ej.
   «Salidas del bus»), caducidad (p. ej. hasta el final de la temporada), **Repository access: Only select
   repositories** › `calendario-dompavolei`, y en **Permissions** › **Repository permissions** › **Actions:
   Read and write** (nada más). Se copia (empieza por `github_pat_`) y se guarda en un sitio seguro.
2. **La contraseña de los entrenadores** (para no repartir la llave): el dueño abre **+ Calendario › Modo
   entrenador**, pega la llave y **Activar**; en **Contraseña para los entrenadores**, **Sugerir** y **Crear**
   (la contraseña tiene que ser la del botón, al azar: una pensada, aunque sea larga, se puede adivinar). La página da un texto: la llave cifrada con esa contraseña. Ese texto
   va en `config.json` › `edicion` › `cifrada` (no es secreto sin la contraseña: va en la página pública). La
   contraseña se pasa a los entrenadores por privado. Ya creada, los entrenadores no ven ese apartado; el dueño
   (si entró con la llave) lo abre con «Cambiar la contraseña de los entrenadores».
3. **Cada entrenador**, una vez: **+ Calendario › Modo entrenador**, escribe la contraseña y **Activar** (la
   página descifra la llave en su navegador, la comprueba con GitHub y la recuerda). La llave tal cual también
   vale. Si la llave caduca o se cambia, al guardar la página la olvida y pide la contraseña otra vez.
4. En cada partido por jugar sale **Cambiar salida** (fuera) o **Cambiar calentamiento** (en casa): se pone la
   hora (antes del partido) y **Guardar**. Si la hora está puesta a mano, **Volver a la calculada** la quita.
   «✓ Enviado» quiere decir que GitHub lo ha recibido; si a los pocos minutos no aparece en la web, mira la
   pestaña **Actions** › **Cambiar hora a mano**.

Lo guarda la tarea `.github/workflows/salida.yml` (la lanza la página con la llave) en
`salidas-manuales.json`, y lanza la publicación. Vale el último cambio de cada partido (los de un mismo partido
van en fila); la hora puede ser cualquiera antes del partido (no solo en punto o y media); el 2.º partido del
día va con el 1.º. Si la federación cambia después la fecha u hora del partido, o pasa a jugarse en casa o
fuera (también cuando es por un cambio en `municipios_casa` o en el municipio de su pabellón), o a ser el 2.º
del día, la hora a mano deja de valer (vuelve la calculada y la publicación lo avisa en su registro): se pone
otra si hace falta. El historial de cambios de `salidas-manuales.json` dice qué se cambió y cuándo.

Con la llave se pueden lanzar, parar, repetir, desactivar y borrar las ejecuciones de las tareas de este
repositorio (publicar y cambiar horas), y poner cualquier hora a cualquier partido; no se puede tocar el
código ni los archivos. Todo sale a nombre del dueño de la cuenta. Si la llave o la contraseña se filtran, o
un entrenador deja el club, se borra la llave en la misma página de GitHub (**Delete**), se crea otra y una
contraseña nueva (paso 2), y se cambia `cifrada`: cambiar solo la contraseña no basta, porque los navegadores
que ya entraron recuerdan la llave (aunque al cambiar `cifrada` olvidan la que sacaron de la anterior). La
contraseña es al azar (la da «Sugerir», ~79 bits): la llave cifrada es pública (también en el historial del
repositorio) y una pensada se podría adivinar probando con un ordenador, aunque cada prueba cueste 600 000
vueltas de PBKDF2. La llave se
guarda en el navegador de cada entrenador, para esta dirección (`albovy.github.io`): las otras páginas que se
publiquen en esa misma dirección podrían leerla, así que ahí solo deben ir páginas propias. Sin `edicion` en
`config.json`, la página no ofrece cambiar horas.

### Imágenes para Instagram

En el modo entrenador, los partidos con resultado (no los derbis) y los que están por jugar con día y hora
confirmados tienen un botón **Instagram**. Al pulsarlo se elige **Historia** (1080×1920) o **Publicación**
(1080×1350). La imagen se hace en el momento en el propio móvil: victoria, derrota («SEGUIMOS») o próximo
partido, con el escudo y el rosa del equipo. Sale en pequeño con **Publicar en Instagram**, que abre la app con
la imagen (desde el menú de compartir del móvil) y espera a que se confirme allí, y **Descargar**, por si se
quiere retocar antes. Nada se publica sin confirmarlo en Instagram. No lleva fotos ni nombres de jugadoras.

La dibuja `src/arte.js`, que se publica junto a la página solo si hay modo entrenador (`edicion` en
`config.json`). La página lo descarga al pulsar el botón por primera vez, así que las familias no lo descargan.

El patrocinador del club sale en la imagen del próximo partido. Se pone en `config.json`:

```json
"instagram": { "patrocinadores": [{ "logo": "patrocinadores/logo.png", "nombre": "Nombre del patrocinador" }] }
```

El logo va en la carpeta `patrocinadores/`, junto a `config.json`, en PNG (mejor con fondo transparente) o JPG (no
WebP: los iPhone con iOS 13 o anterior no lo leen), con un nombre de archivo sin acentos ni espacios. Como mucho
4 patrocinadores. Sin patrocinador, en su lugar sale «¡VAMOS, DOMPA!»; si un logo no carga, la página avisa. Con
`"instagram": false` se quita el botón. En los derbis no hay botón (uno de los nuestros saldría como rival). Si la
imagen tarda más de 20 s (una wifi sin internet), se avisa; mientras se prepara, se puede cancelar. Desde el navegador de dentro de una app en Android (al abrir el enlace en Instagram o Facebook) no se puede guardar ni publicar la imagen: la página lo dice y ofrece abrirla en Chrome.

Para volver a publicar a mano: pestaña **Actions** › **Calendario Dompavolei** › **Run workflow** (si GitHub no llega a la
federación, no trae datos nuevos: ver «De dónde salen los partidos»).

Para hacer cambios (desde la carpeta del repositorio, con [Node.js](https://nodejs.org/) instalado):

- **Probar:** `npm test` (no necesita conexión a internet).
- **Generar en local:** `node src/main.js` (deja los archivos en la carpeta `calendario`). Las
  opciones, como `--desde 2026-11-01` o `--club`, están explicadas al principio de `src/main.js`.

`calendario-voley.ps1` es la versión anterior, en PowerShell: ya no se usa y se guarda solo como
referencia. `node test/paridad/comparar.mjs` compara lo que generan las dos versiones (necesita PowerShell y descarga de la federación; las opciones, como `--temporada 2025-26`, están explicadas al principio del archivo; desde el 06/11/2026 no se puede usar: el .ps1 descarga la agenda, que da 403). Desde que el título y el detalle de los eventos del `.ics` se acortaron (septiembre de 2026), esa comparación marca diferencias en los `.ics`. De la página solo compara los datos (sin lo que el `.ps1` no tiene: nombre corto, escudo, resultados, clasificaciones y mensaje de WhatsApp): la plantilla es otra desde septiembre de 2026. El Excel debe salir igual, salvo el municipio de los partidos que aún no tienen hora: desde que también se sabe si esos son en casa (septiembre de 2026), la versión en JavaScript busca sus pabellones (y los guarda en `pabellones.json`) y el .ps1 no. Y desde octubre de 2026 el calentamiento de los partidos de fuera empieza al llegar (salida + viaje) y se pueden poner horas a mano: el calentamiento (en la página y en el Excel) ya no coincide con el del .ps1, que es siempre 1 h antes del partido, y la comparación de la página no lo mira.
