(function () {
  'use strict';
  var lista = document.getElementById('lista-habitaciones');
  if (!lista) return;

  var M = window.MARGARITA;
  var esc = M.esc;
  var dialogo = document.getElementById('dialogo-reserva');
  var form = document.getElementById('form-reserva');
  var habitaciones = [];
  var promo = null;

  var ICONO_WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.4-.2z"/></svg>';

  function nombre(h) { return h.nombre || String(h.numero); }

  function conDescuento(precio) {
    return promo ? Math.round(precio * (100 - promo.descuento) / 100) : precio;
  }

  function precioHTML(h) {
    if (h.precio == null) return '<p class="price price--consulta">Consulta la tarifa</p>';
    var base = promo
      ? '<s>' + M.dinero(h.precio) + '</s> <strong>' + M.dinero(conDescuento(h.precio)) + '</strong>'
      : 'desde <strong>' + M.dinero(h.precio) + '</strong>';
    var finde = h.precio_fin_semana != null
      ? '<p class="small">Viernes y sábado: ' + M.dinero(conDescuento(h.precio_fin_semana)) + '</p>'
      : '';
    return '<p class="price">' + base + ' <small>MXN por noche</small></p>' + finde;
  }

  function tarjeta(h, i) {
    var titulo = 'Habitación ' + nombre(h);
    var detalles = [h.cama, h.capacidad ? h.capacidad + ' personas' : '', h.vista].filter(Boolean);
    return '<article class="card room-card reveal" data-tipo="' + esc(h.tipo) + '">' +
      '<figure class="media" data-file="' + esc(h.foto || '') + '">' +
        (h.foto ? '<img src="/' + esc(h.foto) + '" alt="' + esc(titulo + ', habitación ' + h.tipo) + '" loading="lazy">' : '') +
        (promo && h.precio != null ? '<span class="badge badge--foto">' + esc(promo.etiqueta || '-' + promo.descuento + '%') + '</span>' : '') +
      '</figure>' +
      '<div class="card-body">' +
        '<p class="eyebrow eyebrow--flush">' + esc(h.tipo) + ' · No. ' + h.numero + '</p>' +
        '<h3>' + esc(titulo) + '</h3>' +
        (h.descripcion ? '<p>' + esc(h.descripcion) + '</p>' : '') +
        '<ul class="room-meta">' + detalles.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
        precioHTML(h) +
        '<button class="btn btn-wa" type="button" data-reservar="' + i + '" aria-label="Reservar la ' + esc(titulo) + '">' + ICONO_WA + 'Reservar</button>' +
      '</div>' +
    '</article>';
  }

  function pintarFiltros() {
    var cont = document.getElementById('filtros-habitaciones');
    var tipos = habitaciones.map(function (h) { return h.tipo; }).filter(function (t, i, a) { return a.indexOf(t) === i; });
    if (tipos.length < 2) { cont.hidden = true; return; }
    cont.innerHTML = '<button class="chip" type="button" data-filtro="todas" aria-pressed="true">Todas</button>' +
      tipos.map(function (t) {
        var ejemplo = habitaciones.filter(function (h) { return h.tipo === t; })[0];
        return '<button class="chip" type="button" data-filtro="' + esc(t) + '" aria-pressed="false">' + esc(t) + (ejemplo.cama ? ' · ' + esc(ejemplo.cama) : '') + '</button>';
      }).join('');
    cont.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filtro]');
      if (!b) return;
      var f = b.getAttribute('data-filtro');
      cont.querySelectorAll('[data-filtro]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      lista.querySelectorAll('.room-card').forEach(function (card) {
        card.hidden = !(f === 'todas' || card.getAttribute('data-tipo') === f);
      });
    });
  }

  M.datos.then(function (d) {
    if (!d || !d.habitaciones.length) {
      lista.innerHTML = '<p class="center">Escríbenos por WhatsApp y te compartimos tarifas y disponibilidad.</p>';
      return;
    }
    habitaciones = d.habitaciones;
    promo = (d.promociones || []).filter(function (p) {
      return p.descuento && (p.aplica === 'habitaciones' || p.aplica === 'todo');
    }).sort(function (a, b) { return b.descuento - a.descuento; })[0] || null;
    lista.innerHTML = habitaciones.map(tarjeta).join('');
    pintarFiltros();
    M.observeReveal(lista);
  });

  if (!dialogo || !form) return;

  var llegada = form.querySelector('[name="llegada"]');
  var salida = form.querySelector('[name="salida"]');
  var huespedes = form.querySelector('[name="huespedes"]');
  var actual = null;

  llegada.min = M.hoyISO();
  llegada.addEventListener('change', function () {
    if (!llegada.value) return;
    var d = new Date(llegada.value + 'T12:00:00');
    d.setDate(d.getDate() + 1);
    salida.min = d.toISOString().slice(0, 10);
    if (!salida.value || salida.value < salida.min) salida.value = salida.min;
  });

  lista.addEventListener('click', function (e) {
    var b = e.target.closest('[data-reservar]');
    if (!b) return;
    actual = habitaciones[Number(b.getAttribute('data-reservar'))];
    document.getElementById('reserva-titulo').textContent = 'Reservar la habitación ' + nombre(actual);
    huespedes.max = actual.capacidad || 4;
    document.getElementById('reserva-status').textContent = '';
    dialogo.showModal();
  });

  dialogo.addEventListener('click', function (e) {
    if (e.target === dialogo || e.target.closest('[data-cerrar]')) dialogo.close();
  });

  function formatoFecha(iso) {
    var p = iso.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var v = function (k) { return (form.elements[k].value || '').trim(); };
    var noches = Math.round((new Date(v('salida')) - new Date(v('llegada'))) / 86400000);
    var lineas = [
      'Hola, quiero reservar la habitación ' + nombre(actual) + ' (' + actual.tipo + ').',
      '',
      '*Llegada:* ' + formatoFecha(v('llegada')),
      '*Salida:* ' + formatoFecha(v('salida')) + ' (' + noches + (noches === 1 ? ' noche)' : ' noches)'),
      '*Huéspedes:* ' + v('huespedes'),
      '*Nombre:* ' + v('nombre'),
      '*Teléfono:* ' + v('telefono')
    ];
    if (promo) lineas.push('*Promoción:* ' + promo.titulo + (promo.codigo ? ' (' + promo.codigo + ')' : ''));
    if (v('mensaje')) lineas.push('', v('mensaje'));

    M.enviarSolicitud({
      tipo: 'reserva',
      nombre: v('nombre'),
      telefono: v('telefono'),
      habitacion: nombre(actual) + ' · ' + actual.tipo,
      llegada: v('llegada'),
      salida: v('salida'),
      huespedes: v('huespedes'),
      mensaje: v('mensaje'),
      sitio_web: v('sitio_web')
    });
    M.abrirWhatsapp(lineas.join('\n'));
    document.getElementById('reserva-status').textContent = 'Listo. Se abrió WhatsApp con tu solicitud; solo presiona "Enviar".';
  });
})();
