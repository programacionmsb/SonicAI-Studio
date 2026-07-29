---
name: sincronizacion-memoria-entre-pcs
description: El proyecto se desarrolla desde dos PCs; las notas van versionadas en el repo porque la memoria de Claude Code es local a cada máquina.
tipo: decision
fecha: 2026-07-29
---

SonicAI Studio se desarrolla desde **dos equipos distintos**, y en cada uno corre una
sesión de Claude Code independiente.

El 2026-07-29 se intentó pasar el contexto de una PC a la otra pidiéndole a Claude que
"subiera la memoria". No llegó nada: la memoria de Claude Code vive en
`~/.claude/projects/<slug>/memory/`, **fuera del directorio del repositorio**, así que
ningún `git add` la incluye. Las notas se quedaron en el disco de la máquina origen.

Por eso el contexto que deba cruzar de una PC a otra se guarda en `.claude/memory/`
—dentro del repo, versionado— y se indexa en `CLAUDE.md` de la raíz, que es el archivo
que Claude Code carga automáticamente al abrir el proyecto. Un directorio suelto no se
lee solo; el índice en `CLAUDE.md` es lo que lo hace visible.

Flujo: `git pull` al empezar, y commit de la nota al cerrar algo relevante. Ver el
formato en [[readme-memoria]].
