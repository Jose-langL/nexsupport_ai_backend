# Infraestructura, Docker Compose y Variables de Entorno

Este documento guía la ejecución reproducible de los servicios con **Docker Compose** y el manejo seguro de credenciales.

---

## 1. Servicios del stack

1. **`db`** (`postgres:16-alpine` o `mysql:8` según decisión de Etapa 0): base relacional con volumen persistente y carga inicial opcional de scripts SQL.
2. **`qdrant`** (`qdrant/qdrant`): motor vectorial expuesto en puerto interno `6333` (HTTP) / `6334` (gRPC) con volumen persistente.
3. **`n8n`** (`n8nio/n8n`): orquestador de Flujos 1 y 2 en puerto `5678`, conectado a la misma red Docker que `db` y `qdrant`.
4. **`backend`** (Spring Boot): API REST en puerto `8080`, única capa expuesta hacia el Frontend.
5. **`frontend`** (Nginx o servidor estático): sirve HTML/CSS/JS y opcionalmente hace proxy inverso `/api` → `backend:8080`.

> [!IMPORTANT]
> En Docker Compose, los contenedores se comunican usando el **nombre del servicio** (ej. `http://qdrant:6333`, `http://n8n:5678`, `jdbc:postgresql://db:5432/next_support`), nunca `localhost`, ya que `localhost` dentro de un contenedor apunta al propio contenedor.

---

## 2. Plantilla guía para `.env.example`

El equipo debe crear `.env.example` en la raíz con **valores ficticios o de ejemplo**, y añadir `.env` al `.gitignore`.

```dotenv
# === Base de datos relacional ===
DB_HOST=db
DB_PORT=5432
DB_NAME=next_support
DB_USER=next_support_user
DB_PASSWORD=CAMBIAR_EN_ENTORNO_LOCAL

# === Qdrant ===
QDRANT_URL=http://qdrant:6333
QDRANT_COLLECTION=articulos_conocimiento
QDRANT_VECTOR_SIZE=3072

# === Google Gemini (NUNCA subir la clave real al repositorio) ===
GEMINI_API_KEY=REEMPLAZAR_CON_TU_API_KEY
GEMINI_EMBEDDING_MODEL=gemini-embedding-001
GEMINI_CHAT_MODEL=gemini-2.5-flash

# === n8n & RAG ===
N8N_HOST=n8n
N8N_PORT=5678
N8N_WEBHOOK_RAG_URL=http://n8n:5678/webhook/rag-asistente
N8N_WEBHOOK_INDEX_URL=http://n8n:5678/webhook/indexar-articulos
RAG_SIMILARITY_THRESHOLD=0.68
RAG_TOP_K=5
```

---

## 3. Fragmento parcial de `docker-compose.yml` (guía para completar)

```yaml
# ESQUEMA PARCIAL — El equipo debe completar healthchecks, backend, frontend y variables faltantes
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: ${DB_NAME}
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pg_data:/var/lib/postgresql/data
    networks:
      - next_support_net

  qdrant:
    image: qdrant/qdrant:latest
    ports:
      - "6333:6333"
    volumes:
      - qdrant_data:/qdrant/storage
    networks:
      - next_support_net

  n8n:
    image: n8nio/n8n:latest
    ports:
      - "5678:5678"
    environment:
      - GEMINI_API_KEY=${GEMINI_API_KEY}
      - QDRANT_URL=${QDRANT_URL}
      - N8N_BLOCK_ENV_ACCESS_IN_NODE=false
    volumes:
      - n8n_data:/home/node/.n8n
    depends_on:
      - db
      - qdrant
    networks:
      - next_support_net

volumes:
  pg_data:
  qdrant_data:
  n8n_data:

networks:
  next_support_net:
    driver: bridge
```

**Qué debe completar el equipo:**
- Agregar `healthcheck` a `db` y `qdrant` para evitar que Spring Boot o n8n inicien antes de que la base de datos acepte conexiones.
- Agregar los servicios `backend` (con su `Dockerfile`) y `frontend`.
- Verificar que `n8n` pueda leer la variable `GEMINI_API_KEY` en expresiones o configurar credenciales seguras dentro de n8n sin exportar secretos en los archivos JSON del repositorio.
