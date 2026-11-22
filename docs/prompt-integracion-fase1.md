# FASE1 · Prompt de mantenimiento e integración

Trabaja sobre el repositorio privado existente de FASE1. Conserva los datos de la demo y las decisiones editoriales de ADMIN. Entrega una rama reproducible con el código de la web, las migraciones y sus recursos.

## Fase 1 · Inventariar

Compara la rama local con la rama principal remota. Identifica los cambios pendientes por función y revisa sus archivos nuevos antes de añadirlos a Git. Comprueba que los recursos referenciados por páginas y scripts existen en el checkout. Las credenciales locales, bases de datos y resultados temporales están en rutas excluidas por Git.

## Fase 2 · Revisar la estructura

Sigue un recorrido real desde la página hasta la base de datos. Las rutas y acciones de servidor están en `src/app`, la presentación compartida en `src/components`, y las consultas y reglas competitivas en `src/lib`. Revisa permisos en la acción, integridad en la transacción y visibilidad en la consulta pública. Contrasta `src/db/schema.ts` con las migraciones ordenadas de `drizzle`. Comprueba el worker y la integración de CS2 cuando cambien las transiciones de partido.

Para los anuncios, usa el registro de diseños y el mismo componente en portada y en la previsualización de ADMIN. El registro de patrocinio decide destino, texto, ámbito, orden y vigencia. La siembra de campañas de ejemplo se ejecuta una sola vez en la demo de creadores. Comprueba que editar o retirar una campaña desde ADMIN sigue surtiendo efecto después de reiniciar.

## Fase 3 · Validar desde un entorno limpio

Instala versiones del lockfile con `pnpm install --frozen-lockfile`. Ejecuta `pnpm typecheck`, `pnpm test` y `pnpm build`. Usa las bases desechables de CI para pruebas y migraciones. Ejecuta Playwright contra la instancia de pruebas. Recorre inscripción, check-in, acta y trofeo, verifica los permisos del perfil y visita una noticia enlazada a su torneo.

En la demo local, abre `/#marcas`, cambia entre los tres diseños y comprueba sus enlaces, la pausa, los controles de teclado y el ajuste a móvil. Confirma la presencia de NIMA en `/partners`. Revisa que los ejemplos institucionales estén identificados como propuestas.

## Fase 4 · Integrar en GitHub

Agrupa los cambios por función, revisa el diff y publica la rama. Abre una solicitud de incorporación con el objetivo, el alcance, los pasos para reproducirlo y las comprobaciones realizadas. Espera al resultado de GitHub Actions sobre el último commit. Si falla, reproduce el error, corrige la causa y repite la comprobación. Comunica el enlace de la revisión, el estado de CI y cualquier dependencia externa pendiente. El despliegue público es una operación posterior.

## Material de las campañas de ejemplo

- SocialPro usa la marca de la agencia y lleva al formulario «Únete al roster». [Programa de creadores](https://socialpro.es/para-creadores#aplica)
- La propuesta institucional usa el escudo facilitado y una fotografía de la ciudadela procedente del portal turístico. [Turismo de Melilla](https://www.melillaturismo.com/descubre/melilla-la-vieja/)
- NIMA usa su logotipo y la fotografía «Trofeos Basket» de su portfolio. [Portfolio](https://nima3d.es/) · [Servicio de impresión 3D](https://nima3d.es/impresion-3d)
