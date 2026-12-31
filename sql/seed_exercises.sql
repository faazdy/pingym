-- Catálogo inicial de ejercicios globales (sin creador ni gimnasio), visibles para todos.
-- Puede ejecutarse varias veces: solo inserta los nombres que aún no existen como
-- ejercicio global, sin distinguir mayúsculas. No modifica ni borra filas.
--
-- Cómo ejecutarlo:
--   Supabase: pegar el archivo completo en el SQL Editor y ejecutarlo.
--   Docker:   se ejecuta solo al crear un volumen nuevo, después de init.sql.
--             En una base ya creada (desde bash, no PowerShell):
--             docker exec -i <contenedor> psql -U <usuario> -d <base> < sql/seed_exercises.sql

SET client_encoding = 'UTF8';

INSERT INTO exercises (name, muscle_group, description)
SELECT catalog.name, catalog.muscle_group, catalog.description
FROM (VALUES
  -- Pecho
  ('Press de banca con barra', 'Pecho', 'Tumbado en el banco, baja la barra hasta el pecho y empújala hasta extender los brazos.'),
  ('Press inclinado con mancuernas', 'Pecho', 'En un banco inclinado, empuja las mancuernas hacia arriba y bájalas con control.'),
  ('Aperturas con mancuernas', 'Pecho', 'Tumbado, abre los brazos con los codos algo flexionados y vuelve a juntarlos sobre el pecho.'),
  ('Cruce de poleas', 'Pecho', 'De pie entre las poleas, junta las manos delante del pecho sin bloquear los codos.'),
  ('Flexiones', 'Pecho', 'Con el cuerpo alineado, baja el pecho hacia el suelo y empuja hasta extender los brazos.'),
  ('Fondos en paralelas', 'Pecho', 'Inclina un poco el torso, baja flexionando los codos y sube sin encoger los hombros.'),

  -- Espalda
  ('Dominadas', 'Espalda', 'Colgado de la barra, sube hasta superarla con la barbilla y desciende con control.'),
  ('Jalón al pecho', 'Espalda', 'Sentado en la polea alta, lleva la barra hacia el pecho juntando las escápulas.'),
  ('Remo con barra', 'Espalda', 'Con el torso inclinado y la espalda recta, lleva la barra hacia el abdomen.'),
  ('Remo con mancuerna a una mano', 'Espalda', 'Apoyado en un banco, sube la mancuerna hacia la cadera con el codo pegado al cuerpo.'),
  ('Remo sentado en polea baja', 'Espalda', 'Sentado con la espalda recta, tira del agarre hacia el abdomen juntando las escápulas.'),
  ('Peso muerto', 'Espalda', 'Con la espalda neutra, levanta la barra desde el suelo extendiendo caderas y rodillas.'),

  -- Hombros
  ('Press militar con barra', 'Hombros', 'De pie, empuja la barra desde los hombros hasta arriba sin arquear la zona lumbar.'),
  ('Press de hombros con mancuernas', 'Hombros', 'Sentado, sube las mancuernas sobre la cabeza y bájalas hasta la altura de las orejas.'),
  ('Elevaciones laterales', 'Hombros', 'Eleva las mancuernas hacia los lados hasta la altura de los hombros y baja despacio.'),
  ('Elevaciones frontales', 'Hombros', 'Sube las mancuernas al frente hasta la altura de los hombros sin balancear el cuerpo.'),
  ('Pájaros con mancuernas', 'Hombros', 'Con el torso inclinado, abre los brazos hacia los lados juntando las escápulas.'),

  -- Bíceps
  ('Curl con barra', 'Bíceps', 'Con los codos pegados al torso, sube la barra flexionando los brazos y baja con control.'),
  ('Curl alterno con mancuernas', 'Bíceps', 'Sube una mancuerna cada vez girando la palma hacia arriba, sin mover el codo.'),
  ('Curl martillo', 'Bíceps', 'Flexiona los codos con las palmas enfrentadas y los brazos pegados al cuerpo.'),
  ('Curl concentrado', 'Bíceps', 'Sentado, apoya el codo en el muslo y sube la mancuerna lentamente.'),
  ('Curl en polea baja', 'Bíceps', 'De pie frente a la polea, flexiona los codos sin desplazarlos hacia delante.'),

  -- Tríceps
  ('Extensión de tríceps en polea', 'Tríceps', 'Con los codos fijos a los costados, extiende los brazos hacia abajo y vuelve despacio.'),
  ('Press francés', 'Tríceps', 'Tumbado, baja la barra hacia la frente flexionando solo los codos y extiende.'),
  ('Extensión sobre la cabeza con mancuerna', 'Tríceps', 'Sujeta la mancuerna tras la nuca y extiende los codos hacia arriba.'),
  ('Fondos en banco', 'Tríceps', 'Con las manos en el borde del banco, baja la cadera flexionando los codos y empuja.'),
  ('Flexiones diamante', 'Tríceps', 'Haz una flexión con las manos juntas bajo el pecho y los codos cerca del cuerpo.'),

  -- Piernas
  ('Sentadilla con barra', 'Piernas', 'Con la barra sobre los trapecios, baja la cadera manteniendo la espalda recta y sube.'),
  ('Prensa de piernas', 'Piernas', 'Empuja la plataforma sin bloquear las rodillas y regresa de forma controlada.'),
  ('Zancadas', 'Piernas', 'Da un paso amplio, baja hasta flexionar ambas rodillas y vuelve a la posición inicial.'),
  ('Peso muerto rumano', 'Piernas', 'Lleva la cadera hacia atrás con las rodillas semiflexionadas y sube apretando los glúteos.'),
  ('Extensión de cuádriceps', 'Piernas', 'Sentado en la máquina, extiende las rodillas y baja el peso lentamente.'),
  ('Curl femoral', 'Piernas', 'En la máquina, flexiona las rodillas llevando los talones hacia los glúteos.'),
  ('Puente de glúteos', 'Piernas', 'Tumbado boca arriba, eleva la cadera apretando los glúteos y baja con control.'),

  -- Gemelos
  ('Elevación de talones de pie', 'Gemelos', 'De pie, sube sobre las puntas, haz una pausa y baja los talones despacio.'),
  ('Elevación de talones sentado', 'Gemelos', 'Sentado con peso sobre las rodillas, eleva los talones y bájalos por completo.'),
  ('Elevación de talones en prensa', 'Gemelos', 'Con las puntas en el borde de la plataforma, empuja extendiendo los tobillos.'),

  -- Abdomen
  ('Plancha', 'Abdomen', 'Apoyado en antebrazos y puntas, mantén el cuerpo recto con el abdomen contraído.'),
  ('Plancha lateral', 'Abdomen', 'Apoyado en un antebrazo, eleva la cadera y mantén el cuerpo en línea.'),
  ('Crunch abdominal', 'Abdomen', 'Tumbado, despega los hombros del suelo contrayendo el abdomen sin tirar del cuello.'),
  ('Elevación de piernas', 'Abdomen', 'Tumbado, sube las piernas y bájalas sin despegar la zona lumbar del suelo.'),
  ('Giros rusos', 'Abdomen', 'Sentado con el torso inclinado atrás, gira el tronco de un lado al otro.'),

  -- Funcional
  ('Burpees', 'Funcional', 'Baja a posición de flexión, regresa a cuclillas y salta con los brazos arriba.'),
  ('Swing con pesa rusa', 'Funcional', 'Impulsa la pesa hasta la altura del pecho con un empuje de cadera y la espalda recta.'),
  ('Paseo del granjero', 'Funcional', 'Camina erguido cargando un peso pesado en cada mano.'),
  ('Salto al cajón', 'Funcional', 'Salta sobre el cajón, aterriza suave con las rodillas flexionadas y baja caminando.'),
  ('Sentadilla con lanzamiento de balón', 'Funcional', 'Haz una sentadilla con el balón al pecho y, al subir, lánzalo contra la pared.'),

  -- Cardio
  ('Trote en cinta', 'Cardio', 'Corre a un ritmo constante con el torso erguido y pisadas suaves.'),
  ('Bicicleta estática', 'Cardio', 'Pedalea a ritmo sostenido con el sillín ajustado a la altura de la cadera.'),
  ('Elíptica', 'Cardio', 'Mueve piernas y brazos de forma fluida manteniendo la espalda recta.'),
  ('Remo en máquina', 'Cardio', 'Empuja primero con las piernas, inclina el torso y tira del agarre hacia el abdomen.'),
  ('Saltar la cuerda', 'Cardio', 'Salta sobre las puntas con saltos cortos y gira la cuerda con las muñecas.'),
  ('Saltos de tijera', 'Cardio', 'Salta abriendo piernas y brazos a la vez y vuelve a cerrarlos.')
) AS catalog (name, muscle_group, description)
WHERE NOT EXISTS (
  SELECT 1
  FROM exercises AS existing
  WHERE existing.created_by IS NULL
    AND existing.gym_id IS NULL
    AND lower(existing.name) = lower(catalog.name)
);
