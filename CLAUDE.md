## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Grafos del proyecto (front, back y base de datos)

- **Grafo del front** (este proyecto Angular): `graphify-out/graph.json` de esta carpeta; es el que usa `graphify query` sin `--graph`.
- **Grafo completo** (front + back + base de datos, con relaciones entre capas como servicio Angular → controller → tabla SQL): `C:\Users\matia\source\repos\ApiPanelRodriguezZapata\graphify-out\merged-graph.json`. Úsalo para cualquier pregunta que toque la API o la base de datos: `graphify query "<pregunta>" --graph <esa ruta>`; igual con `path` y `explain`.
- **Grafo del back**: `C:\Users\matia\source\repos\ApiPanelRodriguezZapata\graphify-out\graph.json`.
- El `CLAUDE.md` de la carpeta del back explica qué relaciones agrega el grafo completo y dónde están las decisiones y el plan.
- **Mantenerlo al día** después de cambiar código del front: `graphify update .` en esta carpeta y luego, en la carpeta del back, `& (Get-Content graphify-out\.graphify_python) tools\project-graph.py`. Si cambian plantillas `.html` o documentos, usa `/graphify . --update` en esta carpeta antes del segundo paso.
