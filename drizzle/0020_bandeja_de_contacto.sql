ALTER TABLE "partner_inquiries" ADD COLUMN "topic" text DEFAULT 'patrocinio' NOT NULL;--> statement-breakpoint
ALTER TABLE "partner_inquiries" ADD COLUMN "handled_at" timestamp with time zone;
--> statement-breakpoint
INSERT INTO support_faq(question,answer,source,published) VALUES
('¿Cómo gano puntos en Recompensas?', 'La visita diaria suma 1 punto personal. Una serie oficial como titular suma 2, la primera de cada torneo añade 5, cada victoria añade 3 y ganar la final de la edición cerrada añade 15. Los clubes tienen saldo propio.', '/recompensas',true),
('¿Dónde solicito un canje?', 'En Mi saldo y canjes elige el artículo y la cuenta personal o del club. Verás las unidades disponibles y el estado de entrega. Si organización cancela el canje, se devuelve el saldo.', '/cuenta/kekos',true),
('¿Dónde envío feedback?', 'En Contacto selecciona Feedback y describe la página, qué intentabas hacer y qué ocurrió. Si el partido está en juego, abre el reporte desde su sala.', '/contacto?tipo=feedback',true),
('¿Cómo puedo colaborar con organización?', 'En Trabaja con nosotros presenta tu área de interés y experiencia. Basta con un alias, correo y mensaje para el primer contacto.', '/contacto?tipo=trabajo',true);
