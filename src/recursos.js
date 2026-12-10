const visible = { nombre: 'visible', etiqueta: 'Visible en el sitio', tipo: 'booleano', defecto: true };
const orden = { nombre: 'orden', etiqueta: 'Orden', tipo: 'entero', defecto: 0, ayuda: 'Los números menores aparecen primero.' };

export const APLICA = [
  { valor: 'todo', etiqueta: 'Todo el hotel' },
  { valor: 'habitaciones', etiqueta: 'Habitaciones' },
  { valor: 'fonda', etiqueta: 'Fonda' },
  { valor: 'eventos', etiqueta: 'Eventos' },
];

export const RECURSOS = {
  habitaciones: {
    titulo: 'Habitaciones',
    singular: 'habitación',
    ordenSql: 'orden, numero',
    columnas: ['numero', 'nombre', 'tipo', 'precio', 'visible'],
    campos: [
      { nombre: 'numero', etiqueta: 'Número', tipo: 'entero', requerido: true },
      { nombre: 'nombre', etiqueta: 'Nombre de la flor', tipo: 'texto', ayuda: 'Si lo dejas vacío se muestra el número.' },
      { nombre: 'tipo', etiqueta: 'Tipo', tipo: 'texto', requerido: true, defecto: 'Deluxe' },
      { nombre: 'cama', etiqueta: 'Camas', tipo: 'texto', defecto: '1 cama king size' },
      { nombre: 'capacidad', etiqueta: 'Personas', tipo: 'entero', defecto: 2 },
      { nombre: 'vista', etiqueta: 'Vista', tipo: 'texto', defecto: 'Vista a la ciudad' },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto_largo' },
      { nombre: 'precio', etiqueta: 'Precio por noche', tipo: 'dinero', ayuda: 'Vacío muestra “Consulta la tarifa”.' },
      { nombre: 'precio_fin_semana', etiqueta: 'Precio viernes y sábado', tipo: 'dinero' },
      { nombre: 'foto', etiqueta: 'Foto', tipo: 'imagen' },
      visible,
      orden,
    ],
  },
  promociones: {
    titulo: 'Promociones',
    singular: 'promoción',
    ordenSql: 'orden, id DESC',
    columnas: ['titulo', 'aplica', 'descuento', 'fin', 'activa'],
    campos: [
      { nombre: 'titulo', etiqueta: 'Título', tipo: 'texto', requerido: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto_largo' },
      { nombre: 'etiqueta', etiqueta: 'Etiqueta destacada', tipo: 'texto', ayuda: 'Ej. 2x1, 15% de descuento, Noche gratis.' },
      { nombre: 'aplica', etiqueta: 'Aplica a', tipo: 'opcion', opciones: APLICA, defecto: 'todo' },
      { nombre: 'descuento', etiqueta: 'Descuento en tarifas (%)', tipo: 'entero', min: 0, max: 90, ayuda: 'Solo para habitaciones: tacha el precio y muestra el precio con descuento.' },
      { nombre: 'codigo', etiqueta: 'Código', tipo: 'texto' },
      { nombre: 'inicio', etiqueta: 'Válida desde', tipo: 'fecha' },
      { nombre: 'fin', etiqueta: 'Válida hasta', tipo: 'fecha', ayuda: 'Al pasar esta fecha se oculta sola.' },
      { nombre: 'foto', etiqueta: 'Imagen', tipo: 'imagen' },
      { nombre: 'activa', etiqueta: 'Activa', tipo: 'booleano', defecto: true },
      orden,
    ],
  },
  agenda: {
    titulo: 'Agenda de eventos',
    singular: 'evento',
    ordenSql: 'fecha, orden',
    columnas: ['fecha', 'titulo', 'hora', 'precio', 'visible'],
    campos: [
      { nombre: 'titulo', etiqueta: 'Nombre del evento', tipo: 'texto', requerido: true },
      { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'fecha', requerido: true },
      { nombre: 'hora', etiqueta: 'Hora', tipo: 'texto', ayuda: 'Ej. 20:00 h' },
      { nombre: 'lugar', etiqueta: 'Lugar', tipo: 'texto', defecto: 'Terraza Alcatraz' },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto_largo' },
      { nombre: 'precio', etiqueta: 'Precio por persona', tipo: 'dinero', ayuda: 'Vacío muestra “Entrada libre”.' },
      { nombre: 'foto', etiqueta: 'Imagen', tipo: 'imagen' },
      visible,
      orden,
    ],
  },
  paquetes: {
    titulo: 'Paquetes de eventos',
    singular: 'paquete',
    ordenSql: 'orden, id',
    columnas: ['nombre', 'invitados', 'precio', 'destacado', 'visible'],
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
      { nombre: 'invitados', etiqueta: 'Hasta cuántos invitados', tipo: 'entero' },
      { nombre: 'precio', etiqueta: 'Precio desde', tipo: 'dinero' },
      { nombre: 'incluye', etiqueta: 'Qué incluye', tipo: 'lineas', ayuda: 'Un elemento por renglón.' },
      { nombre: 'destacado', etiqueta: 'Marcar como “El más elegido”', tipo: 'booleano', defecto: false },
      visible,
      orden,
    ],
  },
  espacios: {
    titulo: 'Espacios para eventos',
    singular: 'espacio',
    ordenSql: 'orden, id',
    columnas: ['nombre', 'capacidad', 'visible'],
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto_largo' },
      { nombre: 'capacidad', etiqueta: 'Capacidad (personas)', tipo: 'entero' },
      { nombre: 'etiquetas', etiqueta: 'Ideal para', tipo: 'lineas', ayuda: 'Un uso por renglón: Ceremonias, Banquetes…' },
      { nombre: 'foto', etiqueta: 'Foto', tipo: 'imagen' },
      visible,
      orden,
    ],
  },
  categorias: {
    titulo: 'Categorías del menú',
    singular: 'categoría',
    tabla: 'menu_categorias',
    ordenSql: 'orden, id',
    columnas: ['nombre', 'nota', 'orden'],
    campos: [
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
      { nombre: 'nota', etiqueta: 'Nota', tipo: 'texto', ayuda: 'Ej. De 8:00 a 11:30.' },
      orden,
    ],
  },
  platillos: {
    titulo: 'Platillos',
    singular: 'platillo',
    ordenSql: 'categoria_id, orden, id',
    columnas: ['nombre', 'categoria_id', 'precio', 'disponible'],
    campos: [
      { nombre: 'categoria_id', etiqueta: 'Categoría', tipo: 'referencia', recurso: 'categorias', requerido: true },
      { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
      { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto_largo' },
      { nombre: 'precio', etiqueta: 'Precio', tipo: 'dinero' },
      { nombre: 'disponible', etiqueta: 'Disponible', tipo: 'booleano', defecto: true },
      orden,
    ],
  },
};

export const AJUSTES = [
  {
    grupo: 'Contacto',
    campos: [
      { clave: 'whatsapp', etiqueta: 'WhatsApp', tipo: 'telefono', defecto: '4441921784', ayuda: '10 dígitos. Aquí llegan reservaciones y cotizaciones.' },
      { clave: 'telefono_reservas', etiqueta: 'Teléfono de reservaciones', tipo: 'telefono', defecto: '4441391191' },
      { clave: 'telefono', etiqueta: 'Otro teléfono', tipo: 'telefono', defecto: '4441005483' },
      { clave: 'correo', etiqueta: 'Correo', tipo: 'texto', defecto: 'hotelboutiqueslp@gmail.com' },
      { clave: 'horario_atencion', etiqueta: 'Horario de atención', tipo: 'texto', defecto: 'todos los días, 9:00 a 19:00' },
    ],
  },
  {
    grupo: 'Hospedaje',
    campos: [
      { clave: 'checkin', etiqueta: 'Check-in desde', tipo: 'texto', defecto: '15:00' },
      { clave: 'checkout', etiqueta: 'Check-out hasta', tipo: 'texto', defecto: '12:00' },
    ],
  },
  {
    grupo: 'Fonda',
    campos: [
      { clave: 'desayuno_horario', etiqueta: 'Horario de desayuno', tipo: 'texto', defecto: '8:00 a 11:30' },
      { clave: 'desayuno_detalle', etiqueta: 'Tipo de desayuno', tipo: 'texto', defecto: 'Desayunos tradicionales y pan de la casa.' },
      { clave: 'desayuno_precio', etiqueta: 'Precio del desayuno', tipo: 'texto', defecto: '' },
      { clave: 'comida_horario', etiqueta: 'Horario de comida', tipo: 'texto', defecto: '' },
      { clave: 'cena_horario', etiqueta: 'Horario de cena', tipo: 'texto', defecto: '' },
      { clave: 'musica_dias', etiqueta: 'Días de música en vivo', tipo: 'texto', defecto: '' },
    ],
  },
  {
    grupo: 'Redes sociales',
    campos: [
      { clave: 'facebook', etiqueta: 'Facebook', tipo: 'url', defecto: 'https://www.facebook.com/hotelboutiquemargarita/' },
      { clave: 'instagram', etiqueta: 'Instagram', tipo: 'url', defecto: 'https://www.instagram.com/hotelboutiquemargarita/' },
    ],
  },
  {
    grupo: 'Aviso en portada',
    descripcion: 'Un mensaje corto que aparece arriba del título en todas las páginas. Déjalo vacío para ocultarlo.',
    campos: [
      { clave: 'aviso', etiqueta: 'Texto del aviso', tipo: 'texto', defecto: '' },
      { clave: 'aviso_enlace', etiqueta: 'Enlace del aviso', tipo: 'texto', defecto: '', ayuda: 'Opcional. Ej. habitaciones.html o eventos.html#cotizar' },
    ],
  },
];

export const ESTADOS_SOLICITUD = [
  { valor: 'nueva', etiqueta: 'Nueva' },
  { valor: 'contactada', etiqueta: 'Contactada' },
  { valor: 'confirmada', etiqueta: 'Confirmada' },
  { valor: 'cancelada', etiqueta: 'Cancelada' },
];

export const TIPOS_SOLICITUD = [
  { valor: 'reserva', etiqueta: 'Reservación' },
  { valor: 'evento', etiqueta: 'Cotización de evento' },
];

export const tablaDe = (clave) => RECURSOS[clave].tabla || clave;

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function error(mensaje) {
  const e = new Error(mensaje);
  e.status = 400;
  return e;
}

function convertir(campo, crudo) {
  const vacio = crudo === undefined || crudo === null || String(crudo).trim() === '';
  if (campo.tipo === 'booleano') return crudo === true || crudo === 'true' || crudo === 'on';
  if (vacio) {
    if (campo.requerido) throw error(`Falta: ${campo.etiqueta}.`);
    return null;
  }
  const texto = String(crudo).trim();
  switch (campo.tipo) {
    case 'entero':
    case 'dinero':
    case 'referencia': {
      const n = Number(texto.replace(/[$,\s]/g, ''));
      if (!Number.isFinite(n)) throw error(`${campo.etiqueta}: escribe un número.`);
      const entero = Math.round(n);
      if (campo.tipo === 'dinero' && entero < 0) throw error(`${campo.etiqueta}: no puede ser negativo.`);
      if (campo.min != null && entero < campo.min) throw error(`${campo.etiqueta}: mínimo ${campo.min}.`);
      if (campo.max != null && entero > campo.max) throw error(`${campo.etiqueta}: máximo ${campo.max}.`);
      return entero;
    }
    case 'fecha':
      if (!FECHA.test(texto)) throw error(`${campo.etiqueta}: fecha inválida.`);
      return texto;
    case 'opcion':
      if (!campo.opciones.some((o) => o.valor === texto)) throw error(`${campo.etiqueta}: opción inválida.`);
      return texto;
    case 'imagen':
      if (!/^img\/[\w./-]+$/.test(texto) || texto.includes('..')) throw error(`${campo.etiqueta}: ruta inválida.`);
      return texto;
    case 'texto_largo':
    case 'lineas':
      return texto.slice(0, 4000);
    default:
      return texto.slice(0, 300);
  }
}

export function limpiar(clave, cuerpo) {
  const datos = {};
  for (const campo of RECURSOS[clave].campos) {
    datos[campo.nombre] = convertir(campo, cuerpo?.[campo.nombre]);
  }
  if (datos.inicio && datos.fin && datos.inicio > datos.fin) throw error('La fecha final debe ser posterior a la inicial.');
  return datos;
}

export function limpiarAjustes(cuerpo) {
  const datos = {};
  for (const grupo of AJUSTES) {
    for (const campo of grupo.campos) {
      if (!(campo.clave in (cuerpo || {}))) continue;
      let valor = String(cuerpo[campo.clave] ?? '').trim().slice(0, 300);
      if (campo.tipo === 'telefono' && valor) {
        valor = valor.replace(/\D/g, '').replace(/^52(?=\d{10}$)/, '');
        if (valor.length !== 10) throw error(`${campo.etiqueta}: escribe 10 dígitos.`);
      }
      if (campo.tipo === 'url' && valor && !/^https:\/\/\S+$/.test(valor)) throw error(`${campo.etiqueta}: debe empezar con https://`);
      datos[campo.clave] = valor;
    }
  }
  return datos;
}
