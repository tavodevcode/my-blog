-- gusblog — seed local determinista
--
-- Contenido:
--   * 6 autores (auth.users + identities). Password compartida documentada en
--     .env.example (SEED_USER_PASSWORD=gusblog-dev-2026).
--   * Los profiles los crea el trigger handle_new_user a partir de
--     raw_user_meta_data; aquí solo se completan las bios.
--   * 9 topics, 21 posts published + 2 drafts, post_topics, claps y bookmarks.
--   * Covers y avatares: ilustraciones de public/images/.

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Usuarios de auth (el trigger crea sus profiles)
-- ─────────────────────────────────────────────────────────────────────────────

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new,
  email_change_token_current, last_sign_in_at
)
select
  '00000000-0000-0000-0000-000000000000',
  u.id::uuid,
  'authenticated',
  'authenticated',
  u.email,
  extensions.crypt('gusblog-dev-2026', extensions.gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  jsonb_build_object('username', u.username, 'name', u.name, 'avatar_url', u.avatar_url),
  now(), now(), '', '', '', '', '', now()
from (values
  ('11111111-1111-4111-a111-111111111111', 'maya.linde@gusblog.dev', 'mayalinde', 'Maya Linde', '/images/generated-1781140626268.png'),
  ('22222222-2222-4222-a222-222222222222', 'elias.vera@gusblog.dev', 'eliasvera', 'Elías Vera', '/images/generated-1781140662700.png'),
  ('33333333-3333-4333-a333-333333333333', 'juno.kade@gusblog.dev', 'junokade', 'Juno Kade', '/images/generated-1781140662736.png'),
  ('44444444-4444-4444-a444-444444444444', 'iris.okafor@gusblog.dev', 'irisokafor', 'Iris Okafor', '/images/generated-1781140663987.png'),
  ('55555555-5555-4555-a555-555555555555', 'tomas.rey@gusblog.dev', 'tomasrey', 'Tomás Rey', '/images/generated-1781140665306.png'),
  ('66666666-6666-4666-a666-666666666666', 'sara.lowe@gusblog.dev', 'saralowe', 'Sara Lowe', '/images/generated-1781140666323.png')
) as u (id, email, username, name, avatar_url);

insert into auth.identities (
  provider_id, user_id, identity_data, provider,
  last_sign_in_at, created_at, updated_at
)
select
  u.id::text,
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false),
  'email',
  now(), now(), now()
from auth.users u
where u.email like '%@gusblog.dev';

-- Bios (el resto del profile ya lo puso el trigger)
update public.profiles
set bio = b.bio
from (values
  ('mayalinde', 'Ensayista. Escribo sobre ríos, mapas y la memoria de los lugares.'),
  ('eliasvera', 'Cuentista de lo cotidiano. Antes librero, siempre lector.'),
  ('junokade', 'Poeta y caminante urbana. Colecciono esquinas y despedidas.'),
  ('irisokafor', 'Escribo memoir y cartas que nunca envío. Té antes que café.'),
  ('tomasrey', 'Filosofía de bolsillo: preguntas grandes en párrafos pequeños.'),
  ('saralowe', 'Crónica de viaje lenta. Cuadernos llenos de arena.')
) as b (username, bio)
where profiles.username = b.username;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Topics
-- ─────────────────────────────────────────────────────────────────────────────

insert into public.topics (name, slug, description) values
  ('Writing', 'writing', 'El oficio de escribir: hábitos, dudas y revisiones.'),
  ('Poetry', 'poetry', 'Versos, ritmo y la palabra exacta.'),
  ('Fiction', 'fiction', 'Cuentos y mundos inventados.'),
  ('Essays', 'essays', 'Ideas en prosa: el arte de pensar despacio.'),
  ('Nature', 'nature', 'Ríos, bosques y la intemperie.'),
  ('Travel', 'travel', 'Viajes lentos y geografías íntimas.'),
  ('Philosophy', 'philosophy', 'Preguntas grandes en lenguaje llano.'),
  ('Craft', 'craft', 'Herramientas, técnica y proceso creativo.'),
  ('Memoir', 'memoir', 'Memoria personal y cartas al pasado.');

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Posts (21 published + 2 drafts)
-- ─────────────────────────────────────────────────────────────────────────────

insert into public.posts (author_id, title, slug, excerpt, content, cover_image, status, published_at) values
(
  (select id from public.profiles where username = 'mayalinde'),
  'El río recuerda',
  'el-rio-recuerda',
  $$Un río no olvida su cauce antiguo. Nosotros tampoco, aunque finjamos lo contrario.$$,
  $$Hay un mapa de 1932 donde el río pasaba por el centro del pueblo. Hoy pasa medio kilómetro al este, pero cuando llueve fuerte, el agua vuelve a buscar la calle mayor como quien busca una casa de la infancia.

Los ingenieros lo llaman llanura de inundación. Mi abuela lo llamaba memoria. Decía que el agua no se equivoca: simplemente recuerda mejor que nosotros.

Escribo esto desde la orilla nueva, que ya tiene cuarenta años y todavía huele a provisional. Quizá todos los cauces lo sean. Quizá escribir no sea más que dejar constancia del cauce viejo antes de que alguien lo asfalte.$$,
  '/images/generated-1781129325239.png',
  'published',
  '2026-01-05T09:00:00Z'
),
(
  (select id from public.profiles where username = 'eliasvera'),
  'La librería de los martes',
  'la-libreria-de-los-martes',
  $$Una librería que solo abre los martes y un librero que jura que es suficiente.$$,
  $$La librería de Anselmo abre los martes de cinco a ocho. El resto de la semana, dice, los libros descansan. Al principio el barrio lo tomó por excéntrico; ahora los martes hay cola.

Dentro no hay novedades ni superventas. Hay libros que Anselmo ha leído, uno por uno, y de cada uno puede decirte por qué está ahí. Si le preguntas por un título que no tiene, sonríe: «No lo he leído todavía. Vuelva el martes que viene».

Una vez le pregunté si no perdía dinero abriendo tan poco. Me miró por encima de las gafas y respondió que perder dinero era abrir todos los días un sitio en el que no creías. Cerré la puerta despacio, como se cierran las frases buenas.$$,
  '/images/generated-1781129398113.png',
  'published',
  '2026-01-12T09:00:00Z'
),
(
  (select id from public.profiles where username = 'junokade'),
  'Esquinas',
  'esquinas',
  $$Tres poemas breves sobre los lugares donde la ciudad cambia de opinión.$$,
  $$Una esquina es el sitio exacto donde la ciudad cambia de opinión. Lo aprendí caminando: el barrio entero puede ser otro según el lado por el que dobles.

He empezado a coleccionarlas. La esquina del kiosco que ya no existe pero sigue oliendo a tinta. La del semáforo lento, donde la gente aprende a esperar. La de la panadería, que a las seis de la mañana es el centro del mundo.

Estos tres poemas son eso: esquinas. Dóblalas despacio. No se sabe nunca qué barrio empieza al otro lado de un verso.$$,
  '/images/generated-1781129399738.png',
  'published',
  '2026-01-19T09:00:00Z'
),
(
  (select id from public.profiles where username = 'irisokafor'),
  'Cartas que no envié',
  'cartas-que-no-envie',
  $$Guardo una caja con cartas sin sello. Esta es la primera que dejo leer.$$,
  $$En el armario hay una caja de zapatos con veintitrés cartas. Ninguna llegó a tener sello. Las escribí todas de verdad, con destinatario y fecha, y luego las guardé como quien guarda una piedra del camino: por si acaso, sin saber de qué.

La más vieja es para mi padre y empieza con una disculpa que ya no recuerdo si era necesaria. La más nueva es de hace dos meses y no diré para quién es. Releerlas es raro: la que escribió la mayoría de esas cartas ya no soy yo, pero firma con mi nombre.

Hoy publico la primera. No por valentía: por higiene. Una carta sin enviar pesa el doble cada año, y la caja ya no cierra.$$,
  '/images/generated-1781129414088.png',
  'published',
  '2026-01-26T09:00:00Z'
),
(
  (select id from public.profiles where username = 'mayalinde'),
  'Mapas que mienten un poco',
  'mapas-que-mienten-un-poco',
  $$Todo mapa elige qué contar. Esa elección es una forma suave de mentira.$$,
  $$Mi mapa favorito del mundo cuelga en la cocina y está mal. Groenlandia parece un continente, África parece modesta. Lo sé desde niña y aun así no lo descuelgo, porque ese error me enseñó más geografía que diez atlas corregidos.

Todo mapa miente un poco: aplana lo redondo, recorta lo que no cabe, pinta fronteras donde solo hay hierba. No es un defecto; es el precio de contar algo. Quien dibuja un mapa decide qué merece tinta, igual que quien escribe una página.

Por eso desconfío de los mapas perfectos y de las historias sin costuras. Prefiero los que confiesan su escala en una esquina, en letra pequeña, como quien admite: esto es solo una versión.$$,
  '/images/generated-1781129420275.png',
  'published',
  '2026-02-02T09:00:00Z'
),
(
  (select id from public.profiles where username = 'eliasvera'),
  'Tres clientes y un paraguas',
  'tres-clientes-y-un-paraguas',
  $$Un cuento sobre el objeto perdido más encontrado de todas las librerías.$$,
  $$El paraguas llevaba tres inviernos en el paragüero de la librería. Negro, mango de madera, una inicial borrosa que podía ser una M o una N. Anselmo se negaba a tirarlo: «Los paraguas vuelven», decía, «solo hay que darles tiempo».

El primer cliente que lo reclamó lo describió mal y se fue sin él. La segunda lo miró largo rato y confesó que el suyo era azul, pero que este le recordaba a alguien. El tercero no dijo nada: lo cogió, lo abrió dentro de la tienda —mala suerte, gritó alguien— y se rio como se ríen los que regresan.

Resultó que la inicial era una eme de Manuel, que se había mudado a otra ciudad y volvía solo a veces. Se llevó el paraguas y dejó, a cambio, un libro suyo de hace años. Anselmo lo puso en la estantería de los martes. Los objetos perdidos, al final, solo son historias esperando turno.$$,
  '/images/generated-1781129450344.png',
  'published',
  '2026-02-09T09:00:00Z'
),
(
  (select id from public.profiles where username = 'tomasrey'),
  'Preguntas de bolsillo',
  'preguntas-de-bolsillo',
  $$Llevo años guardando preguntas pequeñas para emergencias grandes.$$,
  $$Hay preguntas demasiado grandes para llevarlas encima. ¿Qué sentido tiene todo? pesa como una maleta. Por eso llevo preguntas de bolsillo: caben en cualquier paseo y se pueden sacar sin avisar.

¿Qué harías hoy si nadie fuera a enterarse? ¿A quién imitas cuando crees ser tú? ¿Qué cosa buena dejaste de hacer solo porque nadie te la pidió? No tienen respuesta definitiva, y ahí está su gracia: son preguntas de uso diario, no de examen.

La filosofía empezó así, sospecho: alguien caminando con una pregunta pequeña en el bolsillo, dándole vueltas como a una moneda. Los sistemas vinieron después, con sus pasillos y sus mayúsculas. Yo prefiero la moneda.$$,
  '/images/generated-1781129450615.png',
  'published',
  '2026-02-16T09:00:00Z'
),
(
  (select id from public.profiles where username = 'junokade'),
  'Poemas para leer de pie',
  'poemas-para-leer-de-pie',
  $$Poesía de andén y de cola del pan: versos que caben en una espera.$$,
  $$Hay poemas de butaca y poemas de andén. Los primeros piden lámpara, manta, tiempo por delante. Los segundos se leen de pie, entre dos estaciones, con una mano en la barra y el corazón en otra parte.

Yo escribo de los segundos. Versos del tamaño de una espera: lo que tarda el semáforo, lo que tarda el pan, lo que tarda en llegar quien dijo que ya venía. Si el poema dura más que la espera, sobra poema. Si dura menos, sobra espera, y eso ya no es culpa mía.

Aquí van cinco. Léelos de pie, por favor. Sentados mienten un poco, como los mapas.$$,
  '/images/generated-1781129450758.png',
  'published',
  '2026-02-23T09:00:00Z'
),
(
  (select id from public.profiles where username = 'saralowe'),
  'Arena en los cuadernos',
  'arena-en-los-cuadernos',
  $$Todos mis cuadernos de viaje guardan arena. Es mi forma de citar las fuentes.$$,
  $$Abro el cuaderno de 2019 y cae arena de una playa cuyo nombre apunté mal. Abro el de 2022 y aparece arena gris de un volcán que sí recuerdo, porque ese día decidí que viajar rápido era otra forma de no viajar.

La arena es mi bibliografía. Cada grano cita una orilla, una espera de ferry, una conversación con alguien cuyo idioma no hablaba pero cuya risa entendí perfectamente. Las fotos mienten más: posan. La arena no sabe posar.

Por eso escribo crónica lenta: porque la arena tarda en entrar en un cuaderno. Hay que sentarse, apoyar la libreta en la rodilla, dejar que el viento haga su parte del trabajo. Lo demás —el itinerario, los monumentos, el wifi— es equipaje.$$,
  '/images/generated-1781129451196.png',
  'published',
  '2026-02-27T09:00:00Z'
),
(
  (select id from public.profiles where username = 'irisokafor'),
  'La cocina de mi abuela',
  'la-cocina-de-mi-abuela',
  $$Las recetas que no se apuntan son las que mejor se heredan.$$,
  $$Mi abuela no medía: escuchaba. El arroz estaba listo cuando sonaba de cierta manera, el guiso pedía agua con un suspiro concreto. Su cocina era un idioma tonal y yo nunca pasé del nivel básico.

Cuando murió buscamos el cuaderno de recetas que toda familia supone que existe. No había cuaderno. Había una cocina entera afinada a su oído: la sartén buena, la cuchara torcida de revolver siempre hacia el mismo lado, la mancha de azafrán en la pared como una firma.

Ahora cocino su arroz de memoria y me sale distinto, claro. Pero a veces, con suerte, suena parecido. La herencia no es la receta: es seguir escuchando.$$,
  '/images/generated-1781129452825.png',
  'published',
  '2026-03-02T09:00:00Z'
),
(
  (select id from public.profiles where username = 'mayalinde'),
  'Elogio de la orilla',
  'elogio-de-la-orilla',
  $$Ni agua ni tierra: la orilla es el único país donde se puede pensar.$$,
  $$La orilla no es agua ni tierra: es el acuerdo provisional entre las dos. Cambia con cada ola y sin embargo siempre está. Me parece el único territorio honesto que conozco.

Pensar también es cosa de orillas. Las certezas son tierra adentro, secas y bien valladas; el delirio es mar abierto. Lo interesante pasa en la franja húmeda donde las ideas todavía no saben si quedarse, donde cada ola deja algo y se lleva algo.

Por eso desconfío de quien piensa siempre en seco. Hay que mojarse los pies de vez en cuando, aceptar que el límite se mueve, que la marca de ayer hoy está bajo el agua. La orilla enseña eso sin dar discursos: solo hay que quedarse un rato de pie, mirando.$$,
  '/images/generated-1781129453009.png',
  'published',
  '2026-03-14T09:00:00Z'
),
(
  (select id from public.profiles where username = 'tomasrey'),
  'El arte de no saber',
  'el-arte-de-no-saber',
  $$«No lo sé» es la frase más infravalorada del idioma. Defensa breve de la duda.$$,
  $$«No lo sé» es una frase en peligro de extinción. La hemos sustituido por opiniones rápidas, que son al pensamiento lo que la comida rápida a la cocina: llenan, pero no alimentan.

No saber, bien practicado, es un arte. Requiere resistir la urgencia de tener postura antes que pregunta. Requiere aguantar la pequeña vergüenza de quedarse callado mientras todos opinan. A cambio ofrece algo raro: espacio. Donde no hay respuesta todavía, cabe de todo.

Sócrates hizo carrera con esto, y no le fue mal hasta el final, que es otro tema. Yo propongo una versión doméstica: un «no lo sé» al día, dicho en voz alta, sin disculparse. Es gimnasia. Al principio duele; después, despeja.$$,
  '/images/generated-1781129469888.png',
  'published',
  '2026-03-23T09:00:00Z'
),
(
  (select id from public.profiles where username = 'eliasvera'),
  'El inventario de las cosas perdidas',
  'el-inventario-de-las-cosas-perdidas',
  $$Un cuento-catálogo: todo lo que se pierde acaba en alguna parte, y esa parte tiene encargado.$$,
  $$Imagina una oficina donde se archiva todo lo perdido: llaves, guantes sueltos, nombres que tenías en la punta de la lengua, tardes enteras de agosto. El encargado se llama Bruno y lleva manguitos, porque lo perdido mancha de polvo y de nostalgia.

Bruno lo cataloga todo con una caligrafía minuciosa. Sección 12: paraguas (ver subapartado: librerías). Sección 31: canciones que sonaban en una radio que ya no existe. Sección 44, la más grande: cosas que se perdieron por no decirlas a tiempo.

El reglamento permite recuperar un objeto por persona y por vida. La gente cree que vendrá por las llaves o por el reloj del padre. Casi todos, al llegar al mostrador, piden la tarde de agosto. Bruno asiente sin juzgar, sella el formulario y dice lo de siempre: cuídela mejor esta vez.$$,
  '/images/generated-1781129471838.png',
  'published',
  '2026-03-30T09:00:00Z'
),
(
  (select id from public.profiles where username = 'junokade'),
  'La ciudad a las seis',
  'la-ciudad-a-las-seis',
  $$A las seis de la mañana la ciudad ensaya sin público. Crónica en verso libre.$$,
  $$A las seis de la mañana la ciudad todavía no actúa: ensaya. Los panaderos afinan los hornos, los autobuses recorren rutas vacías como actores marcando posiciones, y la luz prueba distintas intensidades sobre los tejados hasta dar con la buena.

Caminar a esa hora es colarse en el ensayo general. Nadie posa. El quiosquero bosteza sin taparse la boca, la corredora saluda con la mano y no con la marca de sus zapatillas, el camión del reparto canta mal y nadie lo multa.

Escribí esta crónica en verso libre porque la prosa madruga peor. A las seis, las frases largas todavía duermen; quedan las cortas, que son las sinceras.$$,
  '/images/generated-1781129510542.png',
  'published',
  '2026-04-02T09:00:00Z'
),
(
  (select id from public.profiles where username = 'irisokafor'),
  'El té de las cinco menos cuarto',
  'el-te-de-las-cinco-menos-cuarto',
  $$Mi madre ponía el agua a las cinco menos cuarto. La puntualidad también es un cariño.$$,
  $$En casa el té no era a las cinco: era a las cinco menos cuarto, que es cuando mi madre ponía el agua. Ese cuarto de hora de margen era su manera de decir que lo importante no se improvisa.

El ritual completo duraba poco: la tetera azul, dos tazas que no hacían juego, el azucarero que había sobrevivido a tres mudanzas y a una guerra que ella mencionaba poco. Pero el cuarto de hora previo lo sostenía todo, como esos silencios que sostienen una conversación.

Ahora vivo en otra zona horaria y bebo café, por traición o por prisa. Aun así, algunos días, a las cinco menos cuarto exactas me descubro mirando el reloj. El cuerpo guarda las puntualidades del cariño mucho después de perder la tetera.$$,
  '/images/generated-1781129558550.png',
  'published',
  '2026-04-13T09:00:00Z'
),
(
  (select id from public.profiles where username = 'mayalinde'),
  'La memoria de los lugares',
  'la-memoria-de-los-lugares',
  $$Los lugares nos recuerdan mejor que las personas. Ensayo sobre volver.$$,
  $$Volví al patio del colegio veinte años después y el patio me reconoció antes que yo a él. Lo digo en serio: hay una memoria de los lugares que no depende de nosotros, una forma en que un sitio guarda la postura exacta de quien fuimos en él.

La neurología tendrá su explicación: contexto, hipocampo, claves espaciales. La acepto y no me alcanza. No explica por qué la escalera de la casa de mi infancia sigue midiendo mis pasos, por qué ciertos portales me devuelven una edad como quien devuelve un abrigo olvidado.

Quizá por eso escribimos sobre lugares: para repartir la custodia de la memoria. Que algo quede archivado en la página por si el sitio desaparece, y algo en el sitio por si la página se pierde. Entre los dos, con suerte, nos recuerdan entero.$$,
  '/images/generated-1781129559907.png',
  'published',
  '2026-04-21T09:00:00Z'
),
(
  (select id from public.profiles where username = 'eliasvera'),
  'Cómo termina un cuento',
  'como-termina-un-cuento',
  $$Un final no se escribe: se encuentra. Notas de taller sobre terminar historias.$$,
  $$Llevo años dando un pequeño taller de cuento y siempre llegamos igual al último día: con veinte comienzos brillantes y ningún final. Empezar es un talento común; terminar es un oficio raro.

El error habitual es buscar el final como quien busca una salida de emergencia: cualquier puerta con tal de salir. Pero un final no es una salida, es una desembocadura. El cuento entero es el cauce, y si el cauce está bien trazado, el final no se inventa: se encuentra, esperando río abajo, casi siempre más cerca de lo previsto.

Mi único truco verificable: cuando creas que faltan dos páginas, prueba a cortar en la frase que acabas de escribir. Siete de cada diez veces el cuento ya había terminado y tú seguías hablando. A los cuentos, como a las visitas, hay que saber acompañarlos a la puerta.$$,
  '/images/generated-1781129561216.png',
  'published',
  '2026-05-06T09:00:00Z'
),
(
  (select id from public.profiles where username = 'tomasrey'),
  'Despacio también es una dirección',
  'despacio-tambien-es-una-direccion',
  $$Contra el culto a la velocidad: la lentitud no es retraso, es otra ruta.$$,
  $$Mi navegador ofrece tres rutas: la rápida, la corta y una tercera que llama «alternativa», con un gris de disculpa. Nadie diseña una opción que diga «la lenta», y sin embargo es la única que he tomado a propósito alguna vez.

Confundimos despacio con tarde. Tarde es no llegar a tiempo; despacio es decidir qué cuenta como llegar. El que pasea no es un corredor averiado, igual que el que piensa no es un opinador con lag. Son actividades distintas que comparten carretera, para desgracia de ambos.

No propongo abolir la prisa: propongo degradarla de religión a herramienta. Correr cuando algo lo merece, que es menos veces de las que parece. El resto del tiempo, despacio. No como renuncia, sino como rumbo: hay cosas que solo aparecen por la ruta gris.$$,
  '/images/generated-1781129667390.png',
  'published',
  '2026-05-11T09:00:00Z'
),
(
  (select id from public.profiles where username = 'junokade'),
  'Sobre el ritmo',
  'sobre-el-ritmo',
  $$El ritmo no se enseña: se contagia. Apuntes de oficio para poetas de andén.$$,
  $$Me preguntan a veces cómo se aprende el ritmo, y la respuesta honesta es decepcionante: no se aprende, se contagia. Se pega como un acento al vivir un tiempo dentro de los poemas correctos, leídos en voz alta, a ser posible caminando.

El metrónomo del verso no está en las sílabas, está en el cuerpo. Por eso recomiendo leer poesía de pie y con zapatos cómodos: el endecasílabo es, entre otras cosas, una forma de andar. Quien escande sentado escribe versos con las piernas dormidas, y se nota.

Apunte final de taller: si dudas entre dos palabras que significan lo mismo, camina el verso con cada una. Una de las dos te hará tropezar. La otra es la tuya.$$,
  '/images/generated-1781130656186.png',
  'published',
  '2026-05-18T09:00:00Z'
),
(
  (select id from public.profiles where username = 'irisokafor'),
  'Aprender a irse',
  'aprender-a-irse',
  $$Nadie nos enseña a despedirnos bien. Memoria de todas mis partidas.$$,
  $$La primera vez que me fui de un país metí en la maleta cosas absurdas: un cenicero de un bar que cerró, tres piedras, un periódico del día. Ahora sé que no estaba empacando objetos: estaba empacando pruebas. Pruebas de que aquello había existido y yo dentro.

Con los años he mejorado la técnica y empeorado la teoría. Hago maletas ligeras y despedidas largas, que es exactamente lo contrario de lo que recomiendan los manuales. Pero los manuales los escribe gente que confunde irse con cambiar de sitio.

Irse, bien hecho, es un género propio de la memoria: hay que elegir qué se queda, qué viene, y qué se deja en custodia de los que se quedan. Todavía no domino la tercera parte. Por eso escribo: el que publica, en el fondo, está dejando cosas en custodia.$$,
  '/images/generated-1781130658310.png',
  'published',
  '2026-05-25T09:00:00Z'
),
(
  (select id from public.profiles where username = 'saralowe'),
  'Doce horas en un tren nocturno',
  'doce-horas-en-un-tren-nocturno',
  $$Crónica de un vagón compartido: el tren nocturno es el último salón común del mundo.$$,
  $$El tren salió a las 21:40 con once minutos de retraso, que en la liturgia del nocturno equivale a puntualidad. Compartí cabina con una violinista, un agrónomo jubilado y una señora que pelaba mandarinas con una precisión de relojera y las repartía sin preguntar.

Nadie miró el teléfono más de lo imprescindible, porque el nocturno impone su propia etiqueta: aquí se conversa o se mira por la ventana, que son dos formas del mismo viaje. El agrónomo explicó la diferencia entre secano y regadío con una pasión que ya quisieran muchos poetas. La violinista no tocó, pero contó por qué había dejado de hacerlo, y aquello fue un concierto.

Dormí a ratos, mecida por ese traqueteo que es lo más parecido que ha inventado la técnica a ser cargado en brazos. Al amanecer, la señora de las mandarinas me despertó tocándome el hombro: «Mire», dijo. Y tenía razón: había que mirar.$$,
  '/images/generated-1781130700460.png',
  'published',
  '2026-06-01T09:00:00Z'
),
(
  (select id from public.profiles where username = 'junokade'),
  'Borrador: poemas del puerto',
  'borrador-poemas-del-puerto',
  $$Serie en progreso sobre grúas, gaviotas y horarios de marea.$$,
  $$[Notas de trabajo] El puerto como sala de espera de los barcos. Grúas = garzas industriales. Revisar el poema de la niebla: le sobra un adjetivo, probablemente «espesa».

Idea: los contenedores apilados como estrofas. Cada color, una rima. Preguntar a Sara por el nombre del faro del que me habló.

Pendiente: caminar el verso final del poema dos. Ahora mismo tropieza.$$,
  '/images/generated-1781130702708.png',
  'draft',
  null
),
(
  (select id from public.profiles where username = 'saralowe'),
  'Borrador: el mapa de los faros',
  'borrador-el-mapa-de-los-faros',
  $$Proyecto de crónica: visitar los siete faros que mi abuelo marcó en un mapa.$$,
  $$[Borrador] Mi abuelo marcó siete faros en un mapa de carreteras de 1981. Nunca supimos si los visitó o si eran una promesa. Plan: visitarlos todos, en orden, y averiguar qué se ve desde cada uno.

Faro 1: confirmado, se puede subir. Faro 2: privado, buscar al farero jubilado (¿el primo de Marta?). Faros 3-7: pendientes.

Nota: llevar el mapa original. La arena va en el cuaderno, como siempre.$$,
  '/images/generated-1781133764458.png',
  'draft',
  null
);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. post_topics
-- ─────────────────────────────────────────────────────────────────────────────

insert into public.post_topics (post_id, topic_id)
select p.id, t.id
from (values
  ('el-rio-recuerda', 'nature'),
  ('el-rio-recuerda', 'essays'),
  ('la-libreria-de-los-martes', 'fiction'),
  ('esquinas', 'poetry'),
  ('cartas-que-no-envie', 'memoir'),
  ('mapas-que-mienten-un-poco', 'essays'),
  ('mapas-que-mienten-un-poco', 'travel'),
  ('tres-clientes-y-un-paraguas', 'fiction'),
  ('preguntas-de-bolsillo', 'philosophy'),
  ('poemas-para-leer-de-pie', 'poetry'),
  ('arena-en-los-cuadernos', 'travel'),
  ('la-cocina-de-mi-abuela', 'memoir'),
  ('elogio-de-la-orilla', 'nature'),
  ('el-arte-de-no-saber', 'philosophy'),
  ('el-arte-de-no-saber', 'essays'),
  ('el-inventario-de-las-cosas-perdidas', 'fiction'),
  ('el-inventario-de-las-cosas-perdidas', 'memoir'),
  ('la-ciudad-a-las-seis', 'poetry'),
  ('la-ciudad-a-las-seis', 'essays'),
  ('el-te-de-las-cinco-menos-cuarto', 'memoir'),
  ('el-te-de-las-cinco-menos-cuarto', 'essays'),
  ('la-memoria-de-los-lugares', 'essays'),
  ('la-memoria-de-los-lugares', 'memoir'),
  ('como-termina-un-cuento', 'writing'),
  ('como-termina-un-cuento', 'craft'),
  ('despacio-tambien-es-una-direccion', 'philosophy'),
  ('sobre-el-ritmo', 'poetry'),
  ('sobre-el-ritmo', 'craft'),
  ('aprender-a-irse', 'memoir'),
  ('aprender-a-irse', 'travel'),
  ('doce-horas-en-un-tren-nocturno', 'travel'),
  ('doce-horas-en-un-tren-nocturno', 'essays')
) as m (post_slug, topic_slug)
join public.posts p on p.slug = m.post_slug
join public.topics t on t.slug = m.topic_slug;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Claps y bookmarks de ejemplo
-- ─────────────────────────────────────────────────────────────────────────────

insert into public.claps (post_id, user_id, count)
select p.id, u.id, m.clap_count
from (values
  ('el-rio-recuerda', 'eliasvera', 12),
  ('el-rio-recuerda', 'junokade', 5),
  ('la-libreria-de-los-martes', 'mayalinde', 8),
  ('esquinas', 'irisokafor', 20),
  ('preguntas-de-bolsillo', 'saralowe', 4),
  ('doce-horas-en-un-tren-nocturno', 'tomasrey', 3)
) as m (post_slug, username, clap_count)
join public.posts p on p.slug = m.post_slug
join public.profiles u on u.username = m.username;

insert into public.bookmarks (post_id, user_id)
select p.id, u.id
from (values
  ('esquinas', 'mayalinde'),
  ('preguntas-de-bolsillo', 'eliasvera'),
  ('el-rio-recuerda', 'saralowe'),
  ('como-termina-un-cuento', 'junokade')
) as m (post_slug, username)
join public.posts p on p.slug = m.post_slug
join public.profiles u on u.username = m.username;
