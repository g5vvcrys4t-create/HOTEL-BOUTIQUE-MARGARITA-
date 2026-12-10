import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import config from './src/config.js';
import { conectar, cerrar } from './src/db.js';
import * as imagenes from './src/imagenes.js';
import rutasPublicas from './src/rutas-publicas.js';
import rutasAdmin from './src/rutas-admin.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
        frameSrc: ['https://maps.google.com', 'https://www.google.com'],
        formAction: ["'self'"],
        upgradeInsecureRequests: config.produccion ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
  }),
);

app.get('/healthz', (req, res) => res.send('ok'));

app.use('/api', express.json({ limit: '100kb' }));
app.use('/api', rutasPublicas);
app.use('/api/admin', rutasAdmin);
app.use('/api', (req, res) => res.status(404).json({ error: 'No encontrado.' }));

app.get('/img/*ruta', imagenes.servir);

app.use('/admin', (req, res, next) => {
  res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' });
  next();
});

app.use(express.static(config.publico, { extensions: ['html'] }));

app.use((req, res) => {
  res.status(404).sendFile(path.join(config.publico, '404.html'));
});

app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  const mensaje = err.code === 'LIMIT_FILE_SIZE' ? 'La imagen pesa más de 15 MB.' : err.type === 'entity.parse.failed' ? 'Datos inválidos.' : status >= 500 ? 'Ocurrió un error. Intenta de nuevo.' : err.message;
  if (res.headersSent) return next(err);
  res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : status).json({ error: mensaje });
});

const origen = await conectar();
await imagenes.cargar();

const servidor = app.listen(config.puerto, () => {
  console.log(`Margarita Hotel en http://localhost:${config.puerto} (${origen})`);
});

for (const senal of ['SIGTERM', 'SIGINT']) {
  process.on(senal, () => {
    servidor.close(async () => {
      await cerrar();
      process.exit(0);
    });
  });
}
