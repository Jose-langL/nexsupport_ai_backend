import { app } from './app.js';
import { cerrarConexion } from './config/db.js';
import { env } from './config/env.js';

const server = app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`Next Support API escuchando en http://localhost:${env.PORT}/api`);
  console.log(`Swagger UI: http://localhost:${env.PORT}/api/docs`);
});

let cerrando = false;

async function apagar(senal) {
  if (cerrando) return;
  cerrando = true;
  console.log(`Recibida ${senal}. Cerrando servidor...`);

  const temporizador = setTimeout(() => {
    console.error('Cierre forzado por tiempo de espera.');
    process.exit(1);
  }, 10000);
  temporizador.unref();

  server.close(async () => {
    try {
      await cerrarConexion();
      console.log('Conexion a PostgreSQL cerrada.');
      process.exit(0);
    } catch (error) {
      console.error('Error al cerrar la conexion a PostgreSQL.', error);
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => apagar('SIGINT'));
process.on('SIGTERM', () => apagar('SIGTERM'));

export { server };
