# Guía de Control de Versiones, Ramas y `AI_USAGE.md`

La trazabilidad y participación individual son criterios obligatorios de evaluación (Sección C.13 y C.14). **Un repositorio con pocos commits masivos al final invalida la trazabilidad del proceso.**

---

## 1. Estrategia de ramas

```text
main        ──●────────────────────────●────────  (Solo versiones estables / hitos validados)
               \                      /
develop     ────●──●────●────●────●──●──────────  (Rama de integración continua)
                 \  \  /    /    /
feature/*         ●──●     /    /                 (Nuevas funcionalidades por etapa)
fix/*                     ●────●                  (Corrección de errores detectados en pruebas)
docs/*                             ●              (Documentación, informes, AI_USAGE.md)
```

### Reglas de ramas
- **`main`:** Nunca se hace commit directo. Recibe merges vía Pull Request desde `develop` al cerrar hitos principales o en la entrega final.
- **`develop`:** Rama de integración donde convergen las funcionalidades probadas.
- **`feature/<etapa>-<tema>`:** Una rama por funcionalidad acotada (ej. `feature/etapa-2-api-incidentes`, `feature/etapa-3-n8n-indexacion`).
- **`fix/<tema>`:** Correcciones derivadas de pruebas fallidas (ej. `fix/rag-validacion-articulo-inactivo`).
- **`docs/<tema>`:** Actualización de diagramas, informes analíticos, evidencias y `AI_USAGE.md`.

---

## 2. Convención de commits (Conventional Commits)

Usar mensajes claros en español o inglés (consistente en todo el equipo) siguiendo el formato:

`<tipo>(<alcance>): <descripción breve en imperativo>`

Tipos permitidos:
- `feat`: nueva funcionalidad (`feat(backend): agrega filtro por fechas en incidentes`)
- `fix`: corrección de error (`fix(n8n): valida estado activo en BD antes de responder`)
- `docs`: documentación (`docs(analitica): documenta SQL e interpretación de KPIs`)
- `chore`: configuración, Docker, `.env.example` (`chore(infra): configura servicio qdrant en compose`)
- `test`: pruebas y evidencias (`test(qa): registra evidencias de pruebas funcionales 1-5`)
- `refactor`: mejora interna sin cambiar comportamiento

### Buenas prácticas de participación individual
- Cada integrante debe trabajar en sus propias ramas y realizar **commits pequeños y frecuentes** asociados a tareas reales.
- Los Pull Requests deben incluir: descripción breve del cambio, qué prueba se ejecutó y checklist de que no incluye secretos.
- Evitar commits genéricos como `"cambios"`, `"fix"`, `"avance"` o `"proyecto final"`.

---

## 3. Guía para mantener `AI_USAGE.md` (en la raíz del repositorio)

El entregable `AI_USAGE.md` debe existir **en la raíz del repositorio** desde la Etapa 0 y actualizarse al cerrar cada etapa.

### Estructura recomendada para `AI_USAGE.md`

El equipo debe crear el archivo `/AI_USAGE.md` con estas secciones y registrar únicamente uso real y verificable:

1. **Herramientas de IA utilizadas:** nombre de cada herramienta/modelo (ej. asistente de código, modelo usado para redacción o diseño) y su rol en el proyecto.
2. **Registro por etapa:** tabla con Fecha/Etapa, Integrante, Componente asistido, Qué sugirió la IA y **Qué revisó, corrigió o rechazó el equipo**.
3. **Decisiones técnicas apoyadas por IA:** justificación de decisiones (ej. estructura de índices SQL, manejo de `task_type` en Gemini, calibración de umbral) explicando cómo se verificaron técnicamente.
4. **Declaración de verificación:** confirmación de que todo código, consulta SQL y flujo fue probado manualmente por el equipo.

> [!CAUTION]
> Nunca pegues claves de API, tokens ni fragmentos de `.env` reales dentro de `AI_USAGE.md` ni en mensajes de commit.
