import path from 'node:path';
import { fileURLToPath } from 'node:url';

const env = process.env;
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export default {
  raiz,
  publico: path.join(raiz, 'public'),
  produccion: env.NODE_ENV === 'production',
  puerto: Number(env.PORT) || 8123,
  zonaHoraria: 'America/Mexico_City',
  db: {
    url: env.DATABASE_URL || '',
    ssl: env.DATABASE_SSL !== 'false',
    carpetaLocal: path.resolve(raiz, env.DATA_DIR || 'data'),
  },
  admin: {
    usuario: env.ADMIN_USER || 'admin',
    password: env.ADMIN_PASSWORD || '',
    secreto: env.SESSION_SECRET || '',
    horasSesion: Number(env.ADMIN_HORAS_SESION) || 12,
  },
};
