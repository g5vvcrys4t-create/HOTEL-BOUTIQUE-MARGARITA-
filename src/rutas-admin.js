import express from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import config from './config.js';
import * as auth from './auth.js';
import * as imagenes from './imagenes.js';
import { query, insertar, actualizar } from './db.js';
import { invalidarSitio, hoy } from './rutas-publicas.js';
import {
  RECURSOS, AJUSTES, ESTADOS_SOLICITUD, TIPOS_SOLICITUD, tablaDe, limpiar, limpiarAjustes,
} from './recursos.js';

const router = express.Router();

const subida = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => cb(null, /^image\//.test(file.mimetype)),
});

const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera 15 minutos.' },
});

router.post('/login', limiteLogin, (req, res) => {
  if (!auth.loginDisponible()) {
    return res.status(503).json({ error: 'Falta configurar ADMIN_PASSWORD en el servidor.' });
  }
  if (!auth.credencialesValidas(req.body?.usuario, req.body?.password)) {
    return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
  }
  auth.iniciarSesion(res);
  res.json({ ok: true });
});

router.post('/logout', (req, res) => {
  auth.cerrarSesion(res);
  res.json({ ok: true });
});

router.use(auth.requiereAdmin);
router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'GET') res.on('finish', () => res.statusCode < 400 && invalidarSitio());
  next();
});

router.get('/esquema', (req, res) => {
  res.json({
    usuario: config.admin.usuario,
    recursos: RECURSOS,
    ajustes: AJUSTES,
    estados: ESTADOS_SOLICITUD,
    tipos: TIPOS_SOLICITUD,
  });
});

router.get('/resumen', async (req, res) => {
  const fecha = hoy();
  const [[conteos], recientes] = await Promise.all([
    query(
      `SELECT
         (SELECT COUNT(*)::int FROM solicitudes WHERE estado = 'nueva') AS nuevas,
         (SELECT COUNT(*)::int FROM solicitudes WHERE creado_en > NOW() - INTERVAL '30 days') AS mes,
         (SELECT COUNT(*)::int FROM promociones
           WHERE activa AND (inicio IS NULL OR inicio <= $1) AND (fin IS NULL OR fin >= $1)) AS promociones,
         (SELECT COUNT(*)::int FROM agenda WHERE visible AND fecha >= $1) AS agenda,
         (SELECT COUNT(*)::int FROM habitaciones WHERE visible) AS habitaciones,
         (SELECT COUNT(*)::int FROM habitaciones WHERE visible AND precio IS NULL) AS sin_precio`,
      [fecha],
    ),
    query('SELECT * FROM solicitudes ORDER BY creado_en DESC LIMIT 5'),
  ]);
  res.json({ ...conteos, recientes });
});

router.get('/solicitudes', async (req, res) => {
  const estado = ESTADOS_SOLICITUD.some((e) => e.valor === req.query.estado) ? req.query.estado : null;
  const filas = estado
    ? await query('SELECT * FROM solicitudes WHERE estado = $1 ORDER BY creado_en DESC LIMIT 300', [estado])
    : await query('SELECT * FROM solicitudes ORDER BY creado_en DESC LIMIT 300');
  res.json(filas);
});

router.patch('/solicitudes/:id', async (req, res) => {
  const cambios = {};
  if (req.body?.estado !== undefined) {
    if (!ESTADOS_SOLICITUD.some((e) => e.valor === req.body.estado)) return res.status(400).json({ error: 'Estado inválido.' });
    cambios.estado = req.body.estado;
  }
  if (req.body?.notas !== undefined) cambios.notas = String(req.body.notas).slice(0, 2000);
  if (!Object.keys(cambios).length) return res.status(400).json({ error: 'Nada que guardar.' });
  const fila = await actualizar('solicitudes', Number(req.params.id), cambios);
  if (!fila) return res.status(404).json({ error: 'No existe.' });
  res.json(fila);
});

router.delete('/solicitudes/:id', async (req, res) => {
  await query('DELETE FROM solicitudes WHERE id = $1', [Number(req.params.id)]);
  res.json({ ok: true });
});

router.get('/ajustes', async (req, res) => {
  const filas = await query('SELECT clave, valor FROM ajustes');
  res.json(Object.fromEntries(filas.map((f) => [f.clave, f.valor])));
});

router.put('/ajustes', async (req, res) => {
  const datos = limpiarAjustes(req.body);
  for (const [clave, valor] of Object.entries(datos)) {
    await query(
      'INSERT INTO ajustes (clave, valor) VALUES ($1, $2) ON CONFLICT (clave) DO UPDATE SET valor = EXCLUDED.valor',
      [clave, valor],
    );
  }
  res.json({ ok: true });
});

router.get('/fotos', async (req, res) => {
  const habitaciones = await query('SELECT numero, nombre, foto FROM habitaciones ORDER BY orden, numero');
  res.json(await imagenes.espacios(habitaciones));
});

router.post('/fotos', subida.single('archivo'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Elige una imagen (JPG, PNG o WebP).' });
  const pedida = req.body?.ruta || null;
  if (pedida && !imagenes.rutaValida(pedida)) return res.status(400).json({ error: 'Ruta de imagen inválida.' });
  const ruta = await imagenes.guardar(req.file.buffer, pedida);
  res.status(201).json({ ruta, version: imagenes.version(ruta) });
});

router.delete('/fotos', async (req, res) => {
  const ruta = String(req.query.ruta || '');
  if (!imagenes.rutaValida(ruta)) return res.status(400).json({ error: 'Ruta de imagen inválida.' });
  await imagenes.borrar(ruta);
  res.json({ ok: true });
});

router.param('recurso', (req, res, next, clave) => {
  if (!Object.hasOwn(RECURSOS, clave)) return res.status(404).json({ error: 'Sección no encontrada.' });
  req.tabla = tablaDe(clave);
  next();
});

router.get('/datos/:recurso', async (req, res) => {
  res.json(await query(`SELECT * FROM ${req.tabla} ORDER BY ${RECURSOS[req.params.recurso].ordenSql}`));
});

router.post('/datos/:recurso', async (req, res) => {
  res.status(201).json(await insertar(req.tabla, limpiar(req.params.recurso, req.body)));
});

router.put('/datos/:recurso/:id', async (req, res) => {
  const fila = await actualizar(req.tabla, Number(req.params.id), limpiar(req.params.recurso, req.body));
  if (!fila) return res.status(404).json({ error: 'No existe.' });
  res.json(fila);
});

router.patch('/datos/:recurso/:id', async (req, res) => {
  const campos = RECURSOS[req.params.recurso].campos;
  const permitidos = Object.keys(req.body || {}).filter((k) => campos.some((c) => c.nombre === k));
  if (!permitidos.length) return res.status(400).json({ error: 'Nada que guardar.' });
  const [actual] = await query(`SELECT * FROM ${req.tabla} WHERE id = $1`, [Number(req.params.id)]);
  if (!actual) return res.status(404).json({ error: 'No existe.' });
  const datos = limpiar(req.params.recurso, { ...actual, ...req.body });
  res.json(await actualizar(req.tabla, actual.id, Object.fromEntries(permitidos.map((k) => [k, datos[k]]))));
});

router.delete('/datos/:recurso/:id', async (req, res) => {
  await query(`DELETE FROM ${req.tabla} WHERE id = $1`, [Number(req.params.id)]);
  res.json({ ok: true });
});

export default router;
