UPDATE support_faq SET answer='La capitanía confirma desde Mi equipo dentro del plazo. Al cerrar inscripciones se congela la convocatoria de cinco titulares y hasta dos suplentes. En los torneos con alineación obligatoria se eligen cinco para cada partido.' WHERE question='¿Quién hace el check-in?';
--> statement-breakpoint
INSERT INTO support_faq(question,answer,source,published) VALUES
('¿Dónde descargo el media kit para OBS?', 'En Media kit puedes descargar el marcador transparente, la pantalla de espera y la marca. La guía indica cómo montar las escenas.', '/media-kit',true),
('¿Cómo hago el veto de mapas en CS2?', 'Abre el partido desde el cuadro. La capitanía local empieza y ambas alternan vetos o elecciones según el BO. El último mapa es el decisivo.', '/counter-strike-2/torneos',true),
('¿Cómo acordamos la fecha de la jornada?', 'Durante los siete días anteriores a la fecha por defecto, abre el partido y marca los días disponibles. La primera coincidencia fija la hora. Sin acuerdo se mantiene la del calendario.', '/sobre-nosotros',true),
('¿Cuántos suplentes puedo convocar?', 'Cada club inscribe cinco titulares y hasta dos suplentes de ese juego. En la sala, la capitanía puede elegir los cinco del partido entre los siete convocados.', '/equipo',true),
('¿Dónde veo la retransmisión oficial en directo?', 'Abre la ficha del torneo y pulsa el canal en Retransmisión oficial. Solo aparece mientras la emisión esté anunciada como activa.', '/creadores',true),
('¿Cómo verifico mi canal de creador?', 'Desde Creadores presenta tu canal y tu propuesta. Organización revisa el canal y, tras aprobarlo, puedes crear el torneo.', '/creadores',true),
('¿Cómo solicito entrar en un club?', 'En Clubes abre la ficha y usa Solicita entrar en el club. La capitanía recibe tu presentación y correo de respuesta.', '/clubes',true);
