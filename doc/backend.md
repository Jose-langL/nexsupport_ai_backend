# Backend (Spring Boot) — Guía de Arquitectura e Implementación

El backend en **Spring Boot** es el único punto de entrada autorizado desde el Frontend y el orquestador central de reglas de negocio, persistencia relacional y comunicación con **n8n**.

> [!IMPORTANT]
> **Regla arquitectónica:** El Frontend nunca se comunica con n8n, Qdrant ni Gemini. Toda consulta inteligente pasa primero por Spring Boot, que valida la entrada, registra el estado de `ConsultaIA`, invoca el webhook de n8n y verifica las fuentes contra la base de datos relacional.

---

## 1. Estructura de paquetes recomendada

```text
backend/src/main/java/com/nextsupport/
├── config/          # CORS, RestClient/WebClient, OpenAPI/Swagger, properties
├── controller/      # Endpoints REST (Incidentes, Conocimiento, AsistenteIA, Analitica)
├── dto/
│   ├── request/     # DTOs de entrada con Jakarta Validation (@NotBlank, @Min, @Max)
│   └── response/    # DTOs de salida (evitar exponer entidades JPA directamente)
├── entity/          # Entidades JPA + Enums (EstadoIncidente, EstadoConsultaIA, Prioridad)
├── exception/       # GlobalExceptionHandler (@RestControllerAdvice) y excepciones de negocio
├── repository/      # JpaRepository + consultas analíticas / especificaciones
├── client/          # Cliente HTTP hacia webhook de n8n (Flujo 1 y Flujo 2)
└── service/         # Lógica de negocio y reglas de validación
```

---

## 2. Entidades mínimas y relaciones JPA (Sección C.7 y C.9)

El modelo mínimo exige 8 entidades principales:

1. **`Usuario`**: `id`, `nombre`, `correo` (único), `area`.
2. **`Categoria`**: `id`, `nombre` (único), `descripcion`.
3. **`Incidente`**: `id`, `titulo`, `descripcion`, `categoria` (`@ManyToOne`), `prioridad`, `estado`, `fechaCreacion`, `fechaResolucion`, `usuario` (`@ManyToOne`).
4. **`ArticuloConocimiento`**: `id`, `titulo`, `problema`, `sintomas`, `causa`, `solucion`, `fechaCreacion`, `fechaActualizacion`, `activo` (boolean), `verificado` (boolean), `contenidoHash` (opcional recomendado).
5. **`ConsultaIA`**: `id`, `incidente` (`@ManyToOne`), `pregunta`, `fecha`, `estado` (`PENDIENTE`, `RESPONDIDA`, `SIN_RESULTADOS`, `ERROR`).
6. **`RespuestaIA`**: `id`, `consulta` (`@OneToOne` o `@ManyToOne` único), `respuesta`, `fecha`.
7. **`FuenteRespuesta`**: `id`, `respuesta` (`@ManyToOne`), `articulo` (`@ManyToOne`), `similitud` (`Double` o `BigDecimal`).
8. **`Calificacion`**: `id`, `respuesta` (`@ManyToOne` / `@OneToOne`), `puntuacion` (`1..5`), `comentario`, `fecha`.

> **Qué debe completar el equipo:** Definir las anotaciones `@JoinColumn`, restricciones de nulabilidad, enums y cascadas adecuadas en cada entidad, evitando ciclos infinitos de serialización JSON mediante el uso obligatorio de DTOs.

---

## 3. Reglas de negocio críticas a validar en Services

1. **Descripción/pregunta vacía (Prueba #7):** Antes de crear o ejecutar el flujo inteligente, validar que la descripción o pregunta no sea nula ni vacía (`StringUtils.hasText(...)`). Si es inválida, lanzar `400 Bad Request` sin invocar a n8n ni a Gemini.
2. **Validación de artículos activos y verificados (Prueba #6):** Aunque n8n consulte a Qdrant, Spring Boot debe verificar que cada `articuloId` devuelto exista en `ArticuloConocimiento` y cumpla `activo == true && verificado == true`. Si un artículo fue desactivado tras la última indexación, debe filtrarse; si no quedan fuentes válidas, registrar `ConsultaIA` como `SIN_RESULTADOS`.
3. **Ciclo de estados de `ConsultaIA` (Sección C.9):**
   - Guardar primero `ConsultaIA` con estado `PENDIENTE`.
   - Si n8n devuelve fuentes válidas y respuesta generada → guardar `RespuestaIA` + `FuenteRespuesta` y actualizar a `RESPONDIDA`.
   - Si n8n o el filtro relacional indican ausencia de fuentes sobre el umbral → actualizar a `SIN_RESULTADOS` (informar explícitamente al usuario, **sin inventar solución**).
   - Si falla la red, timeout o error 5xx/429 de n8n/Gemini (Prueba #8) → actualizar a `ERROR` y devolver un mensaje controlado al Frontend.

---

## 4. Fragmento parcial de guía (Service de consulta RAG)

Este esquema parcial ilustra el flujo de control que el equipo debe completar (no es código listo para compilar):

```java
// ESQUEMA PARCIAL — Completar inyección, mapeo de DTOs y manejo transaccional
public AsistenciaRagResponse consultarAsistente(AsistenciaRagRequest request) {
    if (request.descripcion() == null || request.descripcion().isBlank()) {
        throw new IllegalArgumentException("La descripción no puede estar vacía.");
    }

    Incidente incidente = incidenteRepository.findById(request.incidenteId())
        .orElseThrow(() -> new EntityNotFoundException("Incidente no encontrado"));

    ConsultaIA consulta = consultaRepository.save(
        ConsultaIA.crearPendiente(incidente, request.descripcion())
    );

    try {
        N8nRagResponse n8nResp = n8nClient.ejecutarFlujoRag(
            request.descripcion(), similarityThreshold
        );

        // Validar fuentes contra la base relacional (fuente de verdad)
        List<FuenteValida> fuentesValidas = filtrarFuentesActivasYVerificadas(n8nResp.fuentes());

        if (fuentesValidas.isEmpty()) {
            consulta.marcarSinResultados();
            consultaRepository.save(consulta);
            return AsistenciaRagResponse.sinResultados(consulta.getId());
        }

        // TODO (Equipo): Persistir RespuestaIA, FuenteRespuesta, actualizar consulta a RESPONDIDA
        // y retornar DTO con solución sugerida, pasos, fuentes y similitudes.
        return mapearRespuestaExitosa(consulta, n8nResp, fuentesValidas);
    } catch (Exception ex) {
        consulta.marcarError();
        consultaRepository.save(consulta);
        throw new ServicioIaNoDisponibleException("No fue posible completar la asistencia IA", ex);
    }
}
```

**Qué debe completar el equipo:**
- Configurar `timeout` razonable en `RestClient` / `WebClient` (ej. 15–30 s) para detectar caídas o demoras de Gemini/n8n.
- Implementar `filtrarFuentesActivasYVerificadas(...)` consultando `ArticuloConocimientoRepository`.
- Implementar los endpoints de calificación (`POST /api/respuestas/{id}/calificaciones` con validación `@Min(1) @Max(5)`) e historial por incidente (`GET /api/incidentes/{id}/asistencias`).

---

## 5. Contratos API recomendados (resumen)

| Módulo | Endpoints sugeridos | Requerimiento |
|---|---|---|
| Incidentes | `POST /api/incidentes`, `GET /api/incidentes?fechaInicio=&fechaFin=&categoriaId=&prioridad=&estado=`, `PATCH /api/incidentes/{id}/estado` | RF01 |
| Conocimiento | `POST /api/articulos`, `PUT /api/articulos/{id}`, `PATCH /api/articulos/{id}/estado`, `POST /api/articulos/reindexar` | RF02, RF03 |
| Asistente RAG | `POST /api/asistente/consultar`, `GET /api/incidentes/{id}/asistencias`, `POST /api/respuestas/{id}/calificaciones` | RF04, RF05, RF08 |
| Analítica | `GET /api/analitica/resumen`, `GET /api/analitica/tendencia-semanal`, `GET /api/analitica/por-categoria` | RF06, RF07 |

---

## 6. Documentación y evidencias requeridas

- Habilitar **Swagger / OpenAPI** (`springdoc-openapi-starter-webmvc-ui`) únicamente para documentación y prueba controlada de endpoints.
- Exportar la colección de **Postman** con ejemplos de éxito y de error (descripción vacía, sin resultados, fallo simulado) en `docs/testing/` o carpeta de evidencias acordada.
- Las configuraciones sensibles (`spring.datasource.*`, `n8n.webhook.url`, `rag.similarity-threshold`) deben leerse desde variables de entorno en `application.yml` / `application.properties`.
