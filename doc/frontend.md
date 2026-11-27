# Frontend (HTML, CSS, JavaScript) — Guía de Interfaz y Consumo de API

El Frontend provee los formularios operativos, la consola de asistencia RAG y el dashboard analítico interactivo usando **HTML, CSS y JavaScript**.

> [!CAUTION]
> **Prohibición estricta:** El código JavaScript del navegador **NUNCA** debe contener URLs de n8n, Qdrant ni Google Gemini, ni mucho menos claves de API. Toda petición debe dirigirse exclusivamente a los endpoints REST de **Spring Boot** (`/api/...`).

---

## 1. Estructura sugerida de archivos

```text
frontend/
├── index.html              # Navegación principal / Dashboard o vista inicial
├── incidentes.html         # Gestión y filtrado de incidentes (RF01)
├── conocimiento.html       # Gestión de artículos y activación/verificación (RF02)
├── asistente.html          # Consulta semántica, respuesta RAG, historial y calificación (RF04, RF05, RF08)
├── css/
│   └── styles.css          # Estilos base responsivos y accesibles
└── js/
    ├── api.js              # Wrapper fetch hacia Spring Boot + manejo uniforme de errores HTTP
    ├── incidentes.js       # Lógica de registro, filtros y cambio de estado
    ├── conocimiento.js     # CRUD de artículos y toggle activo/verificado
    ├── asistente.js        # Envío de consulta, renderizado de fuentes/similitud y calificación 1–5
    └── dashboard.js        # Filtros y renderizado de gráficos JS con datos reales del backend
```

---

## 2. Requisitos funcionales por vista

### A. Gestión de Incidentes (RF01)
- Formulario de alta: `titulo`, `descripcion`, `categoriaId`, `prioridad`, `usuarioId`.
- Tabla filtrable por rango de fechas, categoría, prioridad y estado.
- Acción para actualizar estado (al pasar a `RESUELTO`/`CERRADO`, reflejar fecha de resolución calculada en backend).

### B. Base de Conocimiento (RF02)
- Formulario estructurado: `titulo`, `problema`, `sintomas`, `causa`, `solucion`.
- Controles claros para marcar si el artículo está **verificado** y **activo**.
- Al desactivar un artículo, la interfaz debe reflejar su estado inactivo y no permitir que figure como fuente activa (ver Prueba #6).

### C. Asistente RAG, Historial y Evaluación (RF04, RF05, RF08)
- Validación previa en UI (deshabilitar o advertir si la descripción está vacía) **sin reemplazar la validación obligatoria del backend** (Prueba #7).
- Renderizado diferenciado según el `estado` devuelto por Spring Boot:
  - `RESPONDIDA`: mostrar solución sugerida, pasos numerados, tarjetas de fuentes consultadas (título del artículo + porcentaje/puntaje de similitud) y widget de calificación **1 a 5** + comentario opcional.
  - `SIN_RESULTADOS`: mostrar aviso explícito indicando que no existen artículos suficientemente relevantes para fundamentar una respuesta.
  - `ERROR`: mostrar mensaje amigable de indisponibilidad temporal del servicio de asistencia sin exponer trazas técnicas sensibles.
- Panel de historial por incidente mostrando fecha, pregunta, estado y respuestas anteriores con su calificación.

### D. Dashboard Analítico (RF06, RF07)
- Filtros interactivos: `fechaInicio`, `fechaFin`, `categoriaId`, `prioridad`.
- Tarjetas KPI y gráficos JS (por ejemplo con **Chart.js** vía CDN o local) alimentados 100% por `/api/analitica/...`.
- **Prohibido** calcular o simular cifras en el frontend o mediante IA; cada filtro debe volver a consultar al backend SQL.

---

## 3. Fragmento parcial de guía (`js/api.js` y renderizado RAG)

```javascript
// FRAGMENTO PARCIAL — El equipo debe completar las funciones por vista y manejo de UI
const API_BASE_URL = "/api"; // Ajustar según proxy o puerto local de Spring Boot

async function apiFetch(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.message || `Error HTTP ${response.status}`);
  }
  return response.json();
}

// Ejemplo parcial para invocar el asistente (NUNCA llama a n8n/Gemini directamente)
async function consultarAsistente(incidenteId, descripcion) {
  if (!descripcion || !descripcion.trim()) {
    throw new Error("Ingresa una descripción antes de consultar al asistente.");
  }
  return apiFetch("/asistente/consultar", {
    method: "POST",
    body: JSON.stringify({ incidenteId, descripcion: descripcion.trim() }),
  });
}
```

**Qué debe completar el equipo:**
- Conectar `renderizarRespuestaRag(data)` diferenciando los estados `RESPONDIDA`, `SIN_RESULTADOS` y `ERROR`.
- Implementar la actualización dinámica de gráficos en `dashboard.js` destruyendo o actualizando la instancia previa del gráfico al cambiar filtros.
- Verificar en la pestaña **Network** de DevTools del navegador que todas las llamadas salgan únicamente hacia el origen del backend Spring Boot.
