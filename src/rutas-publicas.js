import express from 'express';
import rateLimit from 'express-rate-limit';
import config from './config.js';
import { query, insertar } from './db.js';
import { TIPOS_SOLICITUD } from './recursos.js';

const router = express.Router();

const DETALLE = ['habitacion', 'llegada', 'salida', 'huespedes', 'tipo_evento', 'fecha', 'invitados', 'espacio', 'paquete', 'mensaje'];

let cache = null;

export const invalidarSitio = () => {
  cache = null;
};

export const hoy = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: config.zonaHoraria }).format(new Date());

async function armarSitio() {
  const fecha = hoy();
  const [ajustes, habitaciones, promociones, agenda, paquetes, espacios, categorias, platillos] = await Promise.all([
    query('SELECT clave, valor FROM ajustes'),
    query('SELECT * FROM habitaciones WHERE visible ORDER BY orden, numero'),
    query(
      `SELECT * FROM promociones
        WHERE activa AND (inicio IS NULL OR inicio <= $1) AND (fin IS NULL OR fin >= $1)
        ORDER BY orden, id DESC`,
      [fecha],
    ),
    query('SELECT * FROM agenda WHERE visible AND fecha >= $1 ORDER BY fecha, orden LIMIT 12', [fecha]),
    query('SELECT * FROM paquetes WHERE visible ORDER BY orden, id'),
    query('SELECT * FROM espacios WHERE visible ORDER BY orden, id'),
    query('SELECT * FROM menu_categorias ORDER BY orden, id'),
    query('SELECT * FROM platillos WHERE disponible ORDER BY orden, id'),
  ]);
  const quitar = ({ visible, orden, activa, disponible, ...resto }) => resto;
  return {
    ajustes: Object.fromEntries(ajustes.map((a) => [a.clave, a.valor])),
    habitaciones: habitaciones.map(quitar),
    promociones: promociones.map(quitar),
    agenda: agenda.map(quitar),
    paquetes: paquetes.map(quitar),
    espacios: espacios.map(quitar),
    menu: categorias
      .map((c) => ({
        nombre: c.nombre,
        nota: c.nota,
        platillos: platillos.filter((p) => p.categoria_id === c.id).map(({ nombre, descripcion, precio }) => ({ nombre, descripcion, precio })),
      }))
      .filter((c) => c.platillos.length),
  };
}

router.get('/sitio', async (req, res) => {
  const fecha = hoy();
  if (!cache || cache.fecha !== fecha) cache = { fecha, datos: await armarSitio() };
  res.set('Cache-Control', 'no-cache').json(cache.datos);
});

const limiteSolicitudes = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Recibimos varias solicitudes seguidas. Escríbenos directo por WhatsApp.' },
});

const texto = (v, max) => String(v ?? '').trim().slice(0, max);

router.post('/solicitudes', limiteSolicitudes, async (req, res) => {
  const b = req.body || {};
  if (b.sitio_web) return res.status(201).json({ ok: true });

  const tipo = texto(b.tipo, 20);
  const nombre = texto(b.nombre, 120);
  const telefono = texto(b.telefono, 20).replace(/[^\d+]/g, '');
  const correo = texto(b.correo, 160);

  if (!TIPOS_SOLICITUD.some((t) => t.valor === tipo)) return res.status(400).json({ error: 'Tipo de solicitud inválido.' });
  if (nombre.length < 2) return res.status(400).json({ error: 'Escribe tu nombre.' });
  if (telefono.replace(/\D/g, '').length < 10) return res.status(400).json({ error: 'Escribe un teléfono de 10 dígitos.' });
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return res.status(400).json({ error: 'Revisa tu correo.' });

  const detalle = {};
  for (const clave of DETALLE) {
    const valor = texto(b[clave], clave === 'mensaje' ? 1000 : 120);
    if (valor) detalle[clave] = valor;
  }

  await insertar('solicitudes', { tipo, nombre, telefono, correo: correo || null, detalle: JSON.stringify(detalle) });
  res.status(201).json({ ok: true });
});

export default router;
