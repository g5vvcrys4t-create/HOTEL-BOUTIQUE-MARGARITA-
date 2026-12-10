(function () {
  'use strict';
  var M = window.MARGARITA;
  var esc = M.esc;
  var form = document.getElementById('form-cotizacion');
  var listaEspacios = document.getElementById('lista-espacios');
  var listaPaquetes = document.getElementById('lista-paquetes');

  function espacioHTML(e) {
    var etiquetas = (e.etiquetas || '').split('\n').map(function (t) { return t.trim(); }).filter(Boolean);
    return '<article class="card reveal">' +
      '<figure class="media" data-file="' + esc(e.foto || '') + '">' +
        (e.foto ? '<img src="/' + esc(e.foto) + '" alt="' + esc(e.nombre) + '" loading="lazy">' : '') +
      '</figure>' +
      '<div class="card-body">' +
        '<h3>' + esc(e.nombre) + '</h3>' +
        (e.descripcion ? '<p>' + esc(e.descripcion) + '</p>' : '') +
        (e.capacidad ? '<p class="capacity">Capacidad: <strong>hasta ' + e.capacidad + ' personas</strong></p>' : '') +
        (etiquetas.length ? '<ul class="tags">' + etiquetas.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
      '</div>' +
    '</article>';
  }

  function paqueteHTML(p) {
    var incluye = (p.incluye || '').split('\n').map(function (t) { return t.trim(); }).filter(Boolean);
    return '<article class="card package' + (p.destacado ? ' package--featured' : '') + ' reveal">' +
      '<div class="card-body">' +
        (p.destacado ? '<span class="badge">El más elegido</span>' : '') +
        (p.invitados ? '<p class="eyebrow eyebrow--flush">Hasta ' + p.invitados + ' invitados</p>' : '') +
        '<h3>' + esc(p.nombre) + '</h3>' +
        (p.precio != null
          ? '<p class="price">desde <strong>' + M.dinero(p.precio) + '</strong></p>'
          : '<p class="price price--consulta">Precio a tu medida</p>') +
        (incluye.length ? '<ul class="daisy-list">' + incluye.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '') +
        '<a class="btn btn-primary" href="#cotizar" data-paquete="' + esc(p.nombre) + '">Cotizar este paquete</a>' +
      '</div>' +
    '</article>';
  }

  function llenarSelect(select, nombres) {
    if (!select || !nombres.length) return;
    var primera = select.options[0];
    var ultima = select.getAttribute('data-extra');
    select.innerHTML = '';
    select.appendChild(primera);
    nombres.concat(ultima ? [ultima] : []).forEach(function (n) {
      var o = document.createElement('option');
      o.textContent = n;
      select.appendChild(o);
    });
  }

  M.datos.then(function (d) {
    var espacios = d ? d.espacios : [];
    var paquetes = d ? d.paquetes : [];
    if (listaEspacios) {
      listaEspacios.innerHTML = espacios.map(espacioHTML).join('');
      listaEspacios.closest('section').hidden = !espacios.length;
      M.observeReveal(listaEspacios);
    }
    if (listaPaquetes) {
      listaPaquetes.innerHTML = paquetes.map(paqueteHTML).join('');
      listaPaquetes.closest('section').hidden = !paquetes.length;
      M.observeReveal(listaPaquetes);
    }
    if (form) {
      llenarSelect(form.elements.espacio, espacios.map(function (e) { return e.nombre; }));
      llenarSelect(form.elements.paquete, paquetes.map(function (p) { return p.nombre; }));
    }
  });

  if (!form) return;
  var status = document.getElementById('form-status');

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-paquete]');
    if (btn) form.elements.paquete.value = btn.getAttribute('data-paquete');
  });

  var fecha = form.elements.fecha;
  if (fecha) fecha.min = M.hoyISO();

  function formatoFecha(iso) {
    if (!iso) return '';
    var p = iso.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }

    var v = function (k) { return (form.elements[k].value || '').toString().trim(); };
    var lineas = [
      'Hola, quiero cotizar un evento en Margarita Hotel Boutique & Fonda.',
      '',
      '*Nombre:* ' + v('nombre'),
      '*Teléfono:* ' + v('telefono')
    ];
    if (v('correo')) lineas.push('*Correo:* ' + v('correo'));
    lineas.push('*Tipo de evento:* ' + v('tipo'));
    if (v('fecha')) lineas.push('*Fecha:* ' + formatoFecha(v('fecha')));
    if (v('invitados')) lineas.push('*Invitados:* ' + v('invitados'));
    if (v('espacio')) lineas.push('*Espacio de interés:* ' + v('espacio'));
    if (v('paquete')) lineas.push('*Paquete:* ' + v('paquete'));
    if (v('mensaje')) lineas.push('', '*Mensaje:* ' + v('mensaje'));

    M.enviarSolicitud({
      tipo: 'evento',
      nombre: v('nombre'),
      telefono: v('telefono'),
      correo: v('correo'),
      tipo_evento: v('tipo'),
      fecha: v('fecha'),
      invitados: v('invitados'),
      espacio: v('espacio'),
      paquete: v('paquete'),
      mensaje: v('mensaje'),
      sitio_web: v('sitio_web')
    });
    M.abrirWhatsapp(lineas.join('\n'));
    if (status) status.textContent = 'Listo. Se abrió WhatsApp con tu solicitud; solo presiona "Enviar".';
  });
})();
