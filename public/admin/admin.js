(function () {
  'use strict';

  const $ = (sel, raiz = document) => raiz.querySelector(sel);
  const $$ = (sel, raiz = document) => Array.from(raiz.querySelectorAll(sel));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dinero = (n) => (n == null ? '—' : '$' + Number(n).toLocaleString('es-MX'));
  const fechaCorta = (iso) => (iso ? new Date(iso + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
  const fechaHora = (ts) => new Date(ts).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
  const digitos = (t) => String(t || '').replace(/\D/g, '');
  const telefono = (t) => {
    const d = digitos(t).slice(-10);
    return d.length === 10 ? d.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3') : t || '';
  };
  const whatsapp = (t, texto) => {
    const d = digitos(t);
    return 'https://wa.me/' + (d.length === 10 ? '52' + d : d) + (texto ? '?text=' + encodeURIComponent(texto) : '');
  };
  const hoy = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  };
  const pastilla = (texto, tono) => `<span class="pastilla${tono ? ' pastilla--' + tono : ''}">${esc(texto)}</span>`;
  const ICONO_FOTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 8"/></svg>';

  const estado = { esquema: null, cache: {}, version: Date.now() };
  let vista = $('#vista');

  async function api(metodo, url, cuerpo) {
    const opciones = { method: metodo, headers: {}, credentials: 'same-origin' };
    if (cuerpo instanceof FormData) opciones.body = cuerpo;
    else if (cuerpo !== undefined) {
      opciones.headers['Content-Type'] = 'application/json';
      opciones.body = JSON.stringify(cuerpo);
    }
    let r;
    try {
      r = await fetch('/api/admin' + url, opciones);
    } catch {
      throw new Error('Sin conexión. Revisa tu internet.');
    }
    const datos = await r.json().catch(() => ({}));
    if (r.status === 401 && url !== '/login') {
      mostrarLogin();
      throw new Error(datos.error || 'Tu sesión terminó.');
    }
    if (!r.ok) throw new Error(datos.error || 'Ocurrió un error.');
    return datos;
  }

  function avisar(texto, tipo) {
    const el = document.createElement('div');
    el.className = 'aviso' + (tipo === 'error' ? ' aviso--error' : '');
    el.textContent = texto;
    $('#avisos').append(el);
    setTimeout(() => el.remove(), tipo === 'error' ? 5000 : 2800);
  }

  const fallo = (e) => avisar(e.message, 'error');

  const urlFoto = (ruta) => (ruta ? '/' + ruta + '?v=' + estado.version : '');

  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img.tagName !== 'IMG' || !img.hasAttribute('data-foto')) return;
    const vacio = document.createElement('span');
    vacio.className = img.className + ' fila-foto--vacia';
    vacio.innerHTML = ICONO_FOTO;
    img.replaceWith(vacio);
  }, true);

  function mostrarLogin() {
    $('#app').hidden = true;
    $('#login').hidden = false;
    if ($('#editor').open) $('#editor').close();
    $('#form-login [name="usuario"]').focus();
  }

  $('#form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const boton = $('button', form);
    $('#login-error').textContent = '';
    boton.disabled = true;
    try {
      await api('POST', '/login', { usuario: form.usuario.value.trim(), password: form.password.value });
      form.password.value = '';
      await iniciar();
    } catch (err) {
      $('#login-error').textContent = err.message;
    } finally {
      boton.disabled = false;
    }
  });

  $('#salir').addEventListener('click', async () => {
    await api('POST', '/logout').catch(() => {});
    mostrarLogin();
  });

  const menu = $('#menu');
  function abrirMenu(abrir) {
    menu.classList.toggle('abierto', abrir);
    $('#velo').hidden = !abrir;
    $('#abrir-menu').setAttribute('aria-expanded', String(abrir));
    document.body.classList.toggle('sin-scroll', abrir);
  }
  $('#abrir-menu').addEventListener('click', () => abrirMenu(true));
  $('#velo').addEventListener('click', () => abrirMenu(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('abierto')) abrirMenu(false);
  });

  async function actualizarContador() {
    try {
      const r = await api('GET', '/resumen');
      const c = $('#contador-nuevas');
      c.textContent = r.nuevas;
      c.hidden = !r.nuevas;
      return r;
    } catch {
      return null;
    }
  }

  const etiquetaDe = (lista, valor) => (lista.find((o) => o.valor === valor) || {}).etiqueta || valor;

  function estadoPromo(p) {
    const f = hoy();
    if (!p.activa) return ['Pausada', ''];
    if (p.fin && p.fin < f) return ['Vencida', ''];
    if (p.inicio && p.inicio > f) return ['Programada', 'ambar'];
    return ['Activa', 'verde'];
  }

  function vigencia(p) {
    if (p.inicio && p.fin) return `${fechaCorta(p.inicio)} – ${fechaCorta(p.fin)}`;
    if (p.fin) return `Hasta ${fechaCorta(p.fin)}`;
    if (p.inicio) return `Desde ${fechaCorta(p.inicio)}`;
    return 'Sin fecha de fin';
  }

  const FILAS = {
    habitaciones: (h) => ({
      titulo: `Habitación ${h.nombre || h.numero}` + (h.nombre ? ` <small>· No. ${h.numero}</small>` : ''),
      datos: [esc(h.tipo), esc(h.cama), h.precio_fin_semana != null ? `Vie y sáb ${dinero(h.precio_fin_semana)}` : '', h.precio == null ? pastilla('Sin precio', 'ambar') : ''],
      rapido: 'precio',
      interruptor: 'visible',
    }),
    promociones: (p) => {
      const [texto, tono] = estadoPromo(p);
      return {
        titulo: esc(p.titulo),
        datos: [pastilla(texto, tono), esc(etiquetaDe(estado.esquema.recursos.promociones.campos.find((c) => c.nombre === 'aplica').opciones, p.aplica)), p.descuento ? `${p.descuento}% en tarifas` : '', esc(vigencia(p))],
        interruptor: 'activa',
      };
    },
    agenda: (a) => ({
      titulo: esc(a.titulo),
      datos: [esc(fechaCorta(a.fecha)), esc(a.hora), esc(a.lugar), a.precio != null ? dinero(a.precio) : 'Entrada libre'],
      interruptor: 'visible',
    }),
    paquetes: (p) => ({
      titulo: esc(p.nombre),
      datos: [p.invitados ? `Hasta ${p.invitados} invitados` : '', p.destacado ? pastilla('El más elegido', 'vino') : '', p.precio == null ? pastilla('Sin precio', 'ambar') : ''],
      rapido: 'precio',
      interruptor: 'visible',
    }),
    espacios: (e) => ({
      titulo: esc(e.nombre),
      datos: [e.capacidad ? `${e.capacidad} personas` : pastilla('Sin capacidad', 'ambar')],
      interruptor: 'visible',
    }),
    categorias: (c) => ({ titulo: esc(c.nombre), datos: [esc(c.nota)] }),
    platillos: (p) => ({
      titulo: esc(p.nombre),
      datos: [esc(p.descripcion)],
      rapido: 'precio',
      interruptor: 'disponible',
    }),
  };

  function filaHTML(clave, item) {
    const def = estado.esquema.recursos[clave];
    const conFoto = def.campos.some((c) => c.tipo === 'imagen');
    const f = FILAS[clave](item);
    const campoInterruptor = f.interruptor && def.campos.find((c) => c.nombre === f.interruptor);
    return `<article class="fila${conFoto ? '' : ' fila--sin-foto'}" data-id="${item.id}">
      ${conFoto ? (item.foto ? `<img class="fila-foto" data-foto src="${esc(urlFoto(item.foto))}" alt="" loading="lazy">` : `<span class="fila-foto fila-foto--vacia">${ICONO_FOTO}</span>`) : ''}
      <div class="fila-titulo">${f.titulo}</div>
      <div class="fila-datos">${f.datos.filter(Boolean).map((d) => `<span>${d}</span>`).join('')}</div>
      <div class="fila-acciones">
        ${f.rapido ? `<label class="moneda precio-rapido"><input inputmode="numeric" data-rapido="${f.rapido}" value="${item[f.rapido] ?? ''}" placeholder="Precio" aria-label="Precio de ${esc(item.nombre || item.titulo || item.numero)}"></label>` : ''}
        ${campoInterruptor ? `<label class="interruptor"><input type="checkbox" data-interruptor="${f.interruptor}"${item[f.interruptor] ? ' checked' : ''}><i></i>${esc(campoInterruptor.etiqueta.replace(' en el sitio', ''))}</label>` : ''}
        <button class="boton boton--claro boton--chico" type="button" data-editar>Editar</button>
      </div>
    </article>`;
  }

  async function cargar(clave) {
    estado.cache[clave] = await api('GET', '/datos/' + clave);
    return estado.cache[clave];
  }

  function conectarFilas(contenedor, clave, recargar) {
    contenedor.addEventListener('click', (e) => {
      const boton = e.target.closest('[data-editar]');
      if (!boton) return;
      const id = Number(boton.closest('[data-id]').dataset.id);
      abrirEditor(clave, estado.cache[clave].find((x) => x.id === id), recargar);
    });
    contenedor.addEventListener('change', async (e) => {
      const fila = e.target.closest('[data-id]');
      if (!fila) return;
      const id = Number(fila.dataset.id);
      const campo = e.target.dataset.rapido || e.target.dataset.interruptor;
      if (!campo) return;
      const valor = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      try {
        const actualizado = await api('PATCH', `/datos/${clave}/${id}`, { [campo]: valor });
        const lista = estado.cache[clave];
        lista[lista.findIndex((x) => x.id === id)] = actualizado;
        if (e.target.dataset.rapido) e.target.value = actualizado[campo] ?? '';
        avisar(e.target.dataset.rapido ? 'Precio guardado' : valor ? 'Visible en el sitio' : 'Oculto del sitio');
      } catch (err) {
        fallo(err);
        recargar();
      }
    });
  }

  function cabeza(titulo, texto, acciones) {
    return `<header class="cabeza"><div><h1>${esc(titulo)}</h1>${texto ? `<p>${texto}</p>` : ''}</div>${acciones ? `<div class="cabeza-acciones">${acciones}</div>` : ''}</header>`;
  }

  const AGRUPAR = {
    habitaciones: (items) => {
      const tipos = [...new Set(items.map((h) => h.tipo))];
      return tipos.map((t) => [t, items.filter((h) => h.tipo === t)]);
    },
    promociones: (items) => [
      ['Activas', items.filter((p) => estadoPromo(p)[0] === 'Activa')],
      ['Programadas', items.filter((p) => estadoPromo(p)[0] === 'Programada')],
      ['Pausadas y vencidas', items.filter((p) => ['Pausada', 'Vencida'].includes(estadoPromo(p)[0]))],
    ],
    agenda: (items) => [
      ['Próximos', items.filter((a) => a.fecha >= hoy())],
      ['Pasados', items.filter((a) => a.fecha < hoy()).reverse()],
    ],
  };

  const TEXTOS = {
    habitaciones: 'Cambia el precio directo en la lista y se guarda solo. Con “Editar” cambias nombre, descripción y foto.',
    promociones: 'Las promociones activas aparecen en Inicio y en la página a la que aplican. Se ocultan solas al vencer.',
    agenda: 'Noches de música, cenas especiales, catas… Aparecen en Inicio y en Bodas y eventos hasta que pasa la fecha.',
    paquetes: 'Los paquetes de la página Bodas y eventos. También aparecen en el formulario de cotización.',
    espacios: 'Los espacios que se muestran en Bodas y eventos y en el formulario de cotización.',
  };

  const VACIOS = {
    promociones: ['Aún no hay promociones', 'Crea la primera: 2x1 entre semana, descuento por temporada, paquete romántico…'],
    agenda: ['Aún no hay eventos en la agenda', 'Agrega una noche de trova, una cena maridaje o cualquier evento abierto al público.'],
  };

  function listaHTML(clave, items) {
    if (!items.length) {
      const [t, d] = VACIOS[clave] || ['Sin registros', 'Agrega el primero con el botón de arriba.'];
      return `<div class="tarjeta vacio"><strong>${esc(t)}</strong>${esc(d)}</div>`;
    }
    const grupos = AGRUPAR[clave] ? AGRUPAR[clave](items).filter(([, l]) => l.length) : [[null, items]];
    return grupos.map(([titulo, lista]) =>
      (titulo && grupos.length > 1 ? `<h2 class="grupo-titulo">${esc(titulo)} · ${lista.length}</h2>` : '') +
      `<div class="lista">${lista.map((i) => filaHTML(clave, i)).join('')}</div>`).join('');
  }

  async function vistaRecurso(clave) {
    const def = estado.esquema.recursos[clave];
    await cargar(clave);
    vista.innerHTML =
      cabeza(def.titulo, TEXTOS[clave], `<button class="boton boton--primario" type="button" id="agregar">+ Agregar ${esc(def.singular)}</button>`) +
      (clave === 'habitaciones' ? herramientaPrecios() : '') +
      '<div id="contenido-lista"></div>';
    const contenedor = $('#contenido-lista');
    const pintar = () => { contenedor.innerHTML = listaHTML(clave, estado.cache[clave]); };
    const recargar = async () => { await cargar(clave); pintar(); };
    pintar();
    conectarFilas(contenedor, clave, recargar);
    $('#agregar').addEventListener('click', () => abrirEditor(clave, null, recargar));
    if (clave === 'habitaciones') conectarHerramientaPrecios(recargar);
  }

  function herramientaPrecios() {
    const tipos = [...new Set(estado.cache.habitaciones.map((h) => h.tipo))];
    return `<form class="tarjeta herramienta" id="herramienta-precios">
      <h2>Cambiar precio a varias habitaciones</h2>
      <div class="herramienta-campos">
        <label class="campo"><span>Tipo</span><select name="tipo">${tipos.map((t) => `<option>${esc(t)}</option>`).join('')}</select></label>
        <label class="campo"><span>Precio a cambiar</span><select name="campo"><option value="precio">Precio por noche</option><option value="precio_fin_semana">Precio viernes y sábado</option></select></label>
        <label class="campo"><span>Nuevo precio</span><span class="moneda"><input name="valor" inputmode="numeric" placeholder="Vacío = quitar"></span></label>
        <button class="boton boton--primario" type="submit">Aplicar</button>
      </div>
    </form>`;
  }

  function conectarHerramientaPrecios(recargar) {
    $('#herramienta-precios').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const habitaciones = estado.cache.habitaciones.filter((h) => h.tipo === f.tipo.value);
      const texto = f.valor.value.trim() ? dinero(Number(f.valor.value.replace(/[$,\s]/g, ''))) : 'sin precio';
      if (!confirm(`¿Poner ${texto} a las ${habitaciones.length} habitaciones ${f.tipo.value}?`)) return;
      const boton = $('button', f);
      boton.disabled = true;
      try {
        for (const h of habitaciones) await api('PATCH', `/datos/habitaciones/${h.id}`, { [f.campo.value]: f.valor.value });
        avisar(`${habitaciones.length} habitaciones actualizadas`);
        f.valor.value = '';
        await recargar();
      } catch (err) {
        fallo(err);
      } finally {
        boton.disabled = false;
      }
    });
  }

  async function vistaMenu() {
    await Promise.all([cargar('categorias'), cargar('platillos')]);
    vista.innerHTML =
      cabeza('Menú de la Fonda', 'Agrega platillos, cambia precios y apaga lo que se terminó. Lo que marques “No disponible” se oculta del sitio.',
        '<button class="boton boton--claro" type="button" id="agregar-categoria">+ Categoría</button><button class="boton boton--primario" type="button" id="agregar-platillo">+ Platillo</button>') +
      '<div id="lista-platillos"></div><h2 class="subtitulo">Categorías</h2><div id="lista-categorias"></div>';

    const platillos = $('#lista-platillos');
    const categorias = $('#lista-categorias');
    const pintar = () => {
      const cats = estado.cache.categorias;
      platillos.innerHTML = cats.length
        ? cats.map((c) => {
          const lista = estado.cache.platillos.filter((p) => p.categoria_id === c.id);
          return `<h2 class="grupo-titulo">${esc(c.nombre)} · ${lista.length}</h2>` +
            (lista.length ? `<div class="lista">${lista.map((p) => filaHTML('platillos', p)).join('')}</div>` : '<div class="tarjeta vacio">Sin platillos en esta categoría.</div>');
        }).join('')
        : '<div class="tarjeta vacio"><strong>Primero crea una categoría</strong>Por ejemplo: Desayunos, Platos fuertes, Bar.</div>';
      categorias.innerHTML = listaHTML('categorias', cats);
    };
    const recargar = async () => {
      await Promise.all([cargar('categorias'), cargar('platillos')]);
      pintar();
    };
    pintar();
    conectarFilas(platillos, 'platillos', recargar);
    conectarFilas(categorias, 'categorias', recargar);
    $('#agregar-platillo').addEventListener('click', () => {
      if (!estado.cache.categorias.length) return avisar('Primero crea una categoría', 'error');
      abrirEditor('platillos', null, recargar);
    });
    $('#agregar-categoria').addEventListener('click', () => abrirEditor('categorias', null, recargar));
  }

  const DETALLE = {
    habitacion: 'Habitación',
    llegada: 'Llegada',
    salida: 'Salida',
    huespedes: 'Huéspedes',
    tipo_evento: 'Tipo de evento',
    fecha: 'Fecha del evento',
    invitados: 'Invitados',
    espacio: 'Espacio',
    paquete: 'Paquete',
    mensaje: 'Mensaje',
  };

  const TONO_ESTADO = { nueva: 'vino', contactada: 'ambar', confirmada: 'verde', cancelada: '' };

  function formatearDetalle(clave, valor) {
    return /^\d{4}-\d{2}-\d{2}$/.test(valor) && ['llegada', 'salida', 'fecha'].includes(clave) ? fechaCorta(valor) : valor;
  }

  function solicitudHTML(s) {
    const { estados, tipos } = estado.esquema;
    const filas = [
      ['Teléfono', telefono(s.telefono)],
      s.correo ? ['Correo', s.correo] : null,
      ...Object.keys(DETALLE).filter((k) => s.detalle?.[k]).map((k) => [DETALLE[k], formatearDetalle(k, s.detalle[k])]),
    ].filter(Boolean);
    const saludo = `Hola ${s.nombre.split(' ')[0]}, te escribimos de Margarita Hotel Boutique & Fonda sobre tu solicitud.`;
    return `<article class="tarjeta solicitud${s.estado === 'nueva' ? ' solicitud--nueva' : ''}" data-id="${s.id}">
      <div class="solicitud-cabeza">
        <h3>${esc(s.nombre)}</h3>
        ${pastilla(etiquetaDe(tipos, s.tipo), 'vino')}
        ${pastilla(etiquetaDe(estados, s.estado), TONO_ESTADO[s.estado])}
        <time datetime="${esc(s.creado_en)}">${esc(fechaHora(s.creado_en))}</time>
      </div>
      <dl>${filas.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      <div class="atajos">
        <a class="boton boton--wa boton--chico" href="${esc(whatsapp(s.telefono, saludo))}" target="_blank" rel="noopener">Responder por WhatsApp</a>
        <a class="boton boton--claro boton--chico" href="tel:+52${esc(digitos(s.telefono).slice(-10))}">Llamar</a>
        ${s.correo ? `<a class="boton boton--claro boton--chico" href="mailto:${esc(s.correo)}">Correo</a>` : ''}
      </div>
      <div class="solicitud-acciones">
        <label class="campo"><span>Estado</span><select data-estado>${estados.map((e) => `<option value="${e.valor}"${e.valor === s.estado ? ' selected' : ''}>${esc(e.etiqueta)}</option>`).join('')}</select></label>
        <label class="campo"><span>Notas internas</span><textarea data-notas rows="1" placeholder="Ej. Se le mandó cotización el martes">${esc(s.notas)}</textarea></label>
        <button class="boton boton--texto boton--chico" type="button" data-borrar>Eliminar</button>
      </div>
    </article>`;
  }

  async function vistaSolicitudes() {
    const { estados } = estado.esquema;
    let filtro = sessionStorage.getItem('filtro-solicitudes') || 'nueva';
    vista.innerHTML =
      cabeza('Solicitudes', 'Reservaciones y cotizaciones que llegan desde el sitio. También te llegan por WhatsApp; aquí llevas el seguimiento.') +
      `<div class="filtros" role="group" aria-label="Filtrar por estado">
        <button class="chip" type="button" data-filtro="">Todas</button>
        ${estados.map((e) => `<button class="chip" type="button" data-filtro="${e.valor}">${esc(e.etiqueta)}s</button>`).join('')}
      </div><div class="lista" id="lista-solicitudes"><p class="cargando">Cargando…</p></div>`;
    const lista = $('#lista-solicitudes');

    async function pintar() {
      $$('[data-filtro]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === filtro)));
      const datos = await api('GET', '/solicitudes' + (filtro ? '?estado=' + filtro : ''));
      estado.cache.solicitudes = datos;
      lista.innerHTML = datos.length
        ? datos.map(solicitudHTML).join('')
        : `<div class="tarjeta vacio"><strong>Nada por aquí</strong>${filtro === 'nueva' ? 'No hay solicitudes nuevas. ¡Todo al día!' : 'No hay solicitudes con este estado.'}</div>`;
    }

    $('.filtros').addEventListener('click', (e) => {
      const b = e.target.closest('[data-filtro]');
      if (!b) return;
      filtro = b.dataset.filtro;
      sessionStorage.setItem('filtro-solicitudes', filtro);
      pintar().catch(fallo);
    });

    lista.addEventListener('change', async (e) => {
      const tarjeta = e.target.closest('[data-id]');
      if (!tarjeta) return;
      const id = tarjeta.dataset.id;
      try {
        if (e.target.matches('[data-estado]')) {
          await api('PATCH', '/solicitudes/' + id, { estado: e.target.value });
          avisar('Estado actualizado');
          actualizarContador();
          await pintar();
        } else if (e.target.matches('[data-notas]')) {
          await api('PATCH', '/solicitudes/' + id, { notas: e.target.value });
          avisar('Nota guardada');
        }
      } catch (err) {
        fallo(err);
      }
    });

    lista.addEventListener('click', async (e) => {
      if (!e.target.matches('[data-borrar]')) return;
      if (!confirm('¿Eliminar esta solicitud? No se puede deshacer.')) return;
      try {
        await api('DELETE', '/solicitudes/' + e.target.closest('[data-id]').dataset.id);
        avisar('Solicitud eliminada');
        actualizarContador();
        await pintar();
      } catch (err) {
        fallo(err);
      }
    });

    await pintar();
  }

  async function vistaResumen() {
    const r = await actualizarContador();
    if (!r) throw new Error('No se pudo cargar el resumen.');
    const hora = new Date().getHours();
    const saludo = hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches';
    const stat = (n, texto, vistaDestino, alerta) =>
      `<a class="tarjeta stat${alerta ? ' stat--alerta' : ''}" href="#${vistaDestino}"><strong>${n}</strong><span>${esc(texto)}</span></a>`;
    vista.innerHTML =
      cabeza(saludo, 'Esto es lo que está pasando en Margarita.') +
      `<div class="stats">
        ${stat(r.nuevas, r.nuevas === 1 ? 'Solicitud nueva' : 'Solicitudes nuevas', 'solicitudes', r.nuevas > 0)}
        ${stat(r.promociones, r.promociones === 1 ? 'Promoción activa' : 'Promociones activas', 'promociones')}
        ${stat(r.agenda, r.agenda === 1 ? 'Evento próximo' : 'Eventos próximos', 'agenda')}
        ${r.sin_precio ? stat(r.sin_precio, 'Habitaciones sin precio', 'habitaciones', true) : stat(r.mes, 'Solicitudes en 30 días', 'solicitudes')}
      </div>
      <div class="atajos">
        <a class="boton boton--primario" href="#habitaciones">Cambiar precios</a>
        <a class="boton boton--claro" href="#promociones" data-nuevo="promociones">+ Promoción</a>
        <a class="boton boton--claro" href="#agenda" data-nuevo="agenda">+ Evento en agenda</a>
        <a class="boton boton--claro" href="#fotos">Cambiar fotos</a>
      </div>
      <h2 class="subtitulo">Últimas solicitudes</h2>
      <div class="lista">${r.recientes.length ? r.recientes.map(solicitudHTML).join('') : '<div class="tarjeta vacio"><strong>Aún no llegan solicitudes</strong>Cuando alguien pida reservación o cotización desde el sitio, aparecerá aquí.</div>'}</div>`;

    $$('[data-nuevo]', vista).forEach((a) => a.addEventListener('click', () => sessionStorage.setItem('abrir-nuevo', a.dataset.nuevo)));
    $$('.solicitud-acciones', vista).forEach((el) => el.remove());
  }

  async function vistaFotos() {
    async function pintar() {
      const fotos = await api('GET', '/fotos');
      const paginas = [...new Set(fotos.map((f) => f.pagina))];
      vista.innerHTML =
        cabeza('Fotos del sitio', 'Cambia cualquier foto del sitio. Se ajusta sola al tamaño correcto; usa fotos horizontales y bien iluminadas.') +
        paginas.map((p) => `<h2 class="grupo-titulo">${esc(p)}</h2><div class="fotos">${fotos.filter((f) => f.pagina === p).map(fotoHTML).join('')}</div>`).join('');
    }
    await pintar();

    vista.addEventListener('change', async (e) => {
      if (!e.target.matches('input[type="file"]') || !e.target.files[0]) return;
      const tarjeta = e.target.closest('[data-ruta]');
      const etiqueta = e.target.closest('.archivo');
      const cuerpo = new FormData();
      cuerpo.append('ruta', tarjeta.dataset.ruta);
      cuerpo.append('archivo', e.target.files[0]);
      etiqueta.firstChild.textContent = 'Subiendo… ';
      try {
        await api('POST', '/fotos', cuerpo);
        estado.version = Date.now();
        avisar('Foto actualizada');
        await pintar();
      } catch (err) {
        fallo(err);
        etiqueta.firstChild.textContent = 'Cambiar foto ';
      }
    });
    vista.addEventListener('click', async (e) => {
      if (!e.target.matches('[data-restaurar]')) return;
      const ruta = e.target.closest('[data-ruta]').dataset.ruta;
      if (!confirm('¿Quitar la foto que subiste y volver a la original?')) return;
      try {
        await api('DELETE', '/fotos?ruta=' + encodeURIComponent(ruta));
        estado.version = Date.now();
        avisar('Foto restaurada');
        await pintar();
      } catch (err) {
        fallo(err);
      }
    });
  }

  function fotoHTML(f) {
    const hay = f.personalizada || f.original;
    const marca = f.personalizada ? pastilla('Subida por ti', 'verde') : f.original ? pastilla('Original', '') : pastilla('Falta foto', 'ambar');
    return `<article class="tarjeta foto" data-ruta="${esc(f.ruta)}">
      <div class="foto-img">${hay ? `<img data-foto class="foto-miniatura" src="${esc(urlFoto(f.ruta))}" alt="" loading="lazy">` : ICONO_FOTO}</div>
      <div class="foto-cuerpo">
        <div>${marca}</div>
        <p>${esc(f.descripcion)}</p>
        <code>${esc(f.ruta)}</code>
        <div class="foto-acciones">
          <label class="boton boton--claro boton--chico archivo">Cambiar foto <input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Cambiar ${esc(f.descripcion)}"></label>
          ${f.personalizada && f.original ? '<button class="boton boton--texto boton--chico" type="button" data-restaurar>Restaurar</button>' : ''}
        </div>
      </div>
    </article>`;
  }

  async function vistaAjustes() {
    const valores = await api('GET', '/ajustes');
    const control = (c) => {
      const v = c.tipo === 'telefono' ? telefono(valores[c.clave]) : valores[c.clave] || '';
      const tipo = c.tipo === 'telefono' ? 'tel' : c.tipo === 'url' ? 'url' : 'text';
      return `<label class="campo"><span>${esc(c.etiqueta)}</span><input name="${c.clave}" type="${tipo}"${c.tipo === 'telefono' ? ' inputmode="numeric"' : ''} value="${esc(v)}">${c.ayuda ? `<small>${esc(c.ayuda)}</small>` : ''}</label>`;
    };
    vista.innerHTML =
      cabeza('Datos del hotel', 'Teléfonos, horarios y redes que aparecen en todo el sitio.') +
      `<form class="ajustes" id="form-ajustes" novalidate>
        ${estado.esquema.ajustes.map((g) => `<fieldset class="tarjeta"><legend>${esc(g.grupo)}</legend>${g.descripcion ? `<p class="ayuda-grupo">${esc(g.descripcion)}</p>` : ''}<div class="ajustes-campos">${g.campos.map(control).join('')}</div></fieldset>`).join('')}
        <div class="guardar-fijo"><button class="boton boton--primario" type="submit">Guardar cambios</button></div>
      </form>`;
    $('#form-ajustes').addEventListener('submit', async (e) => {
      e.preventDefault();
      const boton = $('button[type="submit"]', e.currentTarget);
      boton.disabled = true;
      try {
        await api('PUT', '/ajustes', Object.fromEntries(new FormData(e.currentTarget)));
        avisar('Datos guardados');
      } catch (err) {
        fallo(err);
      } finally {
        boton.disabled = false;
      }
    });
  }

  const editor = $('#editor');
  const editorForm = $('#editor-form');
  let edicion = null;

  function campoHTML(c, valor) {
    const id = 'c-' + c.nombre;
    const ayuda = c.ayuda ? `<small>${esc(c.ayuda)}</small>` : '';
    const req = c.requerido ? ' required' : '';
    const ancho = ['texto_largo', 'lineas', 'imagen'].includes(c.tipo) ? ' campo--ancho' : '';
    const etiqueta = `<span>${esc(c.etiqueta)}${c.requerido ? ' *' : ''}</span>`;
    const v = valor ?? '';
    switch (c.tipo) {
      case 'booleano':
        return `<div class="campo"><label class="interruptor"><input type="checkbox" name="${c.nombre}"${valor ? ' checked' : ''}><i></i>${esc(c.etiqueta)}</label>${ayuda}</div>`;
      case 'texto_largo':
      case 'lineas':
        return `<label class="campo${ancho}" for="${id}">${etiqueta}<textarea id="${id}" name="${c.nombre}" rows="${c.tipo === 'lineas' ? 5 : 3}"${req}>${esc(v)}</textarea>${ayuda}</label>`;
      case 'entero':
        return `<label class="campo" for="${id}">${etiqueta}<input id="${id}" name="${c.nombre}" type="number" step="1" inputmode="numeric"${c.min != null ? ` min="${c.min}"` : ''}${c.max != null ? ` max="${c.max}"` : ''} value="${esc(v)}"${req}>${ayuda}</label>`;
      case 'dinero':
        return `<label class="campo" for="${id}">${etiqueta}<span class="moneda"><input id="${id}" name="${c.nombre}" inputmode="numeric" value="${esc(v)}"${req}></span>${ayuda}</label>`;
      case 'fecha':
        return `<label class="campo" for="${id}">${etiqueta}<input id="${id}" name="${c.nombre}" type="date" value="${esc(v)}"${req}>${ayuda}</label>`;
      case 'opcion':
        return `<label class="campo" for="${id}">${etiqueta}<select id="${id}" name="${c.nombre}">${c.opciones.map((o) => `<option value="${esc(o.valor)}"${o.valor === v ? ' selected' : ''}>${esc(o.etiqueta)}</option>`).join('')}</select>${ayuda}</label>`;
      case 'referencia':
        return `<label class="campo" for="${id}">${etiqueta}<select id="${id}" name="${c.nombre}"${req}>${(estado.cache[c.recurso] || []).map((o) => `<option value="${o.id}"${o.id === valor ? ' selected' : ''}>${esc(o.nombre)}</option>`).join('')}</select>${ayuda}</label>`;
      case 'imagen':
        return `<div class="campo campo--ancho" data-imagen="${c.nombre}">
          <span class="campo-etiqueta">${esc(c.etiqueta)}</span>
          <div class="imagen-campo">
            <div class="imagen-vista"></div>
            <div class="imagen-botones">
              <label class="boton boton--claro boton--chico archivo">Subir foto <input type="file" accept="image/jpeg,image/png,image/webp"></label>
              <button class="boton boton--texto boton--chico" type="button" data-quitar-imagen>Quitar</button>
            </div>
          </div>
          <input type="hidden" name="${c.nombre}" value="${esc(v)}">
        </div>`;
      default:
        return `<label class="campo${ancho}" for="${id}">${etiqueta}<input id="${id}" name="${c.nombre}" maxlength="300" value="${esc(v)}"${req}>${ayuda}</label>`;
    }
  }

  function pintarImagen(bloque) {
    const ruta = $('input[type="hidden"]', bloque).value;
    $('.imagen-vista', bloque).style.backgroundImage = ruta ? `url("${urlFoto(ruta)}")` : '';
    $('[data-quitar-imagen]', bloque).hidden = !ruta;
  }

  function abrirEditor(clave, item, despues) {
    const def = estado.esquema.recursos[clave];
    edicion = { clave, item, despues };
    $('#editor-titulo').textContent = item ? `Editar ${def.singular}` : `Nueva ${def.singular}`.replace(/^Nueva (paquete|espacio|evento|platillo)/, 'Nuevo $1');
    $('#editor-error').textContent = '';
    $('#editor-campos').innerHTML = def.campos.map((c) => campoHTML(c, item ? item[c.nombre] : c.defecto)).join('');
    $$('[data-imagen]', editorForm).forEach(pintarImagen);
    $('#editor-borrar').hidden = !item;
    editor.showModal();
    const primero = $('input:not([type="hidden"]):not([type="checkbox"]), textarea, select', editorForm);
    if (primero && window.matchMedia('(min-width: 700px)').matches) primero.focus();
  }

  editorForm.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-imagen] input[type="file"]') || !e.target.files[0]) return;
    const bloque = e.target.closest('[data-imagen]');
    const oculto = $('input[type="hidden"]', bloque);
    const etiqueta = e.target.closest('.archivo');
    const cuerpo = new FormData();
    if (oculto.value) cuerpo.append('ruta', oculto.value);
    cuerpo.append('archivo', e.target.files[0]);
    etiqueta.firstChild.textContent = 'Subiendo… ';
    try {
      const r = await api('POST', '/fotos', cuerpo);
      oculto.value = r.ruta;
      estado.version = Date.now();
      pintarImagen(bloque);
    } catch (err) {
      $('#editor-error').textContent = err.message;
    } finally {
      etiqueta.firstChild.textContent = 'Subir foto ';
      e.target.value = '';
    }
  });

  editorForm.addEventListener('click', (e) => {
    if (!e.target.matches('[data-quitar-imagen]')) return;
    const bloque = e.target.closest('[data-imagen]');
    $('input[type="hidden"]', bloque).value = '';
    pintarImagen(bloque);
  });

  editorForm.addEventListener('submit', async (e) => {
    if (e.submitter?.value !== 'guardar') return;
    e.preventDefault();
    if (!editorForm.checkValidity()) {
      editorForm.reportValidity();
      return;
    }
    const { clave, item, despues } = edicion;
    const cuerpo = {};
    for (const c of estado.esquema.recursos[clave].campos) {
      const el = editorForm.elements[c.nombre];
      cuerpo[c.nombre] = c.tipo === 'booleano' ? el.checked : el.value;
    }
    e.submitter.disabled = true;
    try {
      if (item) await api('PUT', `/datos/${clave}/${item.id}`, cuerpo);
      else await api('POST', `/datos/${clave}`, cuerpo);
      editor.close();
      avisar('Guardado');
      await despues();
    } catch (err) {
      $('#editor-error').textContent = err.message;
    } finally {
      e.submitter.disabled = false;
    }
  });

  $('#editor-borrar').addEventListener('click', async () => {
    const { clave, item, despues } = edicion;
    const def = estado.esquema.recursos[clave];
    const aviso = clave === 'categorias' ? ' También se borrarán sus platillos.' : '';
    if (!confirm(`¿Eliminar esta ${def.singular}? No se puede deshacer.${aviso}`.replace(/esta (paquete|espacio|evento|platillo)/, 'este $1'))) return;
    try {
      await api('DELETE', `/datos/${clave}/${item.id}`);
      editor.close();
      avisar('Eliminado');
      await despues();
    } catch (err) {
      $('#editor-error').textContent = err.message;
    }
  });

  const VISTAS = {
    resumen: ['Resumen', vistaResumen],
    solicitudes: ['Solicitudes', vistaSolicitudes],
    habitaciones: ['Habitaciones y precios', () => vistaRecurso('habitaciones')],
    promociones: ['Promociones', () => vistaRecurso('promociones')],
    agenda: ['Agenda de eventos', () => vistaRecurso('agenda')],
    paquetes: ['Paquetes', () => vistaRecurso('paquetes')],
    espacios: ['Espacios', () => vistaRecurso('espacios')],
    'menu-fonda': ['Menú', vistaMenu],
    fotos: ['Fotos', vistaFotos],
    ajustes: ['Datos del hotel', vistaAjustes],
  };

  async function enrutar() {
    const nombre = Object.hasOwn(VISTAS, location.hash.slice(1)) ? location.hash.slice(1) : 'resumen';
    const [titulo, render] = VISTAS[nombre];
    $$('[data-vista]').forEach((a) => (a.dataset.vista === nombre ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    $('#barra-titulo').textContent = titulo;
    document.title = `${titulo} | Margarita Admin`;
    abrirMenu(false);
    const nueva = vista.cloneNode(false);
    vista.replaceWith(nueva);
    vista = nueva;
    nueva.innerHTML = '<p class="cargando">Cargando…</p>';
    try {
      await render();
      const pendiente = sessionStorage.getItem('abrir-nuevo');
      if (pendiente === nombre) {
        sessionStorage.removeItem('abrir-nuevo');
        $('#agregar')?.click();
      }
    } catch (err) {
      if ($('#app').hidden) return;
      nueva.innerHTML = `<div class="tarjeta vacio"><strong>No se pudo cargar</strong>${esc(err.message)}</div>`;
    }
    window.scrollTo(0, 0);
  }

  async function iniciar() {
    estado.esquema = await api('GET', '/esquema');
    $('#login').hidden = true;
    $('#app').hidden = false;
    actualizarContador();
    await enrutar();
  }

  window.addEventListener('hashchange', enrutar);
  iniciar().catch(() => {});
})();
