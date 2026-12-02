-- Store legacy wall-clock values as UTC while changing these columns to timestamptz.
ALTER TABLE areas
  ALTER COLUMN creado_en TYPE TIMESTAMPTZ(3)
  USING creado_en AT TIME ZONE 'UTC';

ALTER TABLE usuarios
  ALTER COLUMN creado_en TYPE TIMESTAMPTZ(3)
  USING creado_en AT TIME ZONE 'UTC';

-- Repair only the known placeholder hashes used by seed.sql (articulo-01..14).
UPDATE articulos_conocimiento
SET contenido_hash = encode(
  sha256(convert_to(concat_ws('|',
    btrim(titulo), btrim(problema), btrim(sintomas), btrim(causa), btrim(solucion)
  ), 'UTF8')),
  'hex'
)
WHERE id BETWEEN 1 AND 14
  AND contenido_hash = encode(
    sha256(convert_to('articulo-' || lpad(id::text, 2, '0'), 'UTF8')),
    'hex'
  );
