# Next Support n8n workflows

These workflows are exported for n8n 2.42.6 and match the backend webhooks. They contain no saved credentials or API keys. After import, assign your own Qdrant and Google Gemini credentials to the nodes that request them.

## Flows

- `Next Support - Flow 1 - Article Indexing.json`: indexes eligible articles from the backend into the Qdrant collection `articulos`; removes stale/ineligible vectors.
- `Next Support - Flow 2 - RAG Assistant.json`: retrieves article chunks from `articulos` and uses the Gemini chat model to return a grounded answer.

## Requirements

- Qdrant collection `articulos`, unnamed dense vector, 3072 dimensions, Cosine distance. The installed Gemini embedding node defaults to `models/gemini-embedding-001` and emits 3072 dimensions.
- Assign Qdrant and Google Gemini credentials after import. Credential identifiers are intentionally omitted.
- Set `NEXSUPPORT_API_BASE_URL` and `NEXSUPPORT_INTERNAL_API_TOKEN` for the n8n main and worker containers.
- Set `QDRANT_URL` and `QDRANT_API_KEY` for the n8n main and worker containers. The index workflow uses these in HTTP nodes to scroll and delete chunks.
- Configure `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` because the HTTP nodes read the container environment at execution time. Only trusted n8n users should be allowed to edit workflows.

Do not add `.env` files, credential exports, API keys, or database URLs to this directory.
