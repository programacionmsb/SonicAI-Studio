# Memoria compartida del proyecto

Notas de trabajo versionadas, para que cualquier PC que clone el repositorio sepa en
qué punto quedó el desarrollo. Un hecho por archivo.

## Formato

Nombre de archivo en `kebab-case.md`. Cabecera YAML + cuerpo:

```markdown
---
name: slug-en-kebab-case
description: resumen en una línea — sirve para decidir si el archivo es relevante
tipo: proyecto | decision | referencia | preferencia
fecha: AAAA-MM-DD
---

El hecho, en prosa breve. Enlaza notas relacionadas con [[otro-slug]].
```

- `proyecto` — estado del trabajo, objetivos, pendientes que no se deducen del código.
- `decision` — por qué se eligió un enfoque; incluye siempre el motivo.
- `referencia` — enlaces externos, dashboards, tickets.
- `preferencia` — cómo quiere el usuario que se trabaje.

## Reglas

- Fechas **absolutas** (`2026-07-29`), nunca "ayer" o "la semana pasada".
- No dupliques lo que ya dicen el código, `README.md` o el historial de git.
- Si una nota queda obsoleta, corrígela o bórrala — no acumules contradicciones.
- Al añadir o quitar un archivo, actualiza el índice de `CLAUDE.md` (raíz).
- **Repositorio público**: nada de credenciales ni datos personales.
