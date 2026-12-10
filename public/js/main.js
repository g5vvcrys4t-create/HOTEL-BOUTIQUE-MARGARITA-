(function () {
  'use strict';

  var whatsapp = '524441921784';

  function waLink(mensaje) {
    return 'https://wa.me/' + whatsapp + (mensaje ? '?text=' + encodeURIComponent(mensaje) : '');
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function dinero(n) {
    return '$' + Number(n).toLocaleString('es-MX');
  }

  function digitos(t) {
    return String(t || '').replace(/\D/g, '');
  }

  function telefono(t) {
    var d = digitos(t);
    return d.length === 10 ? d.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3') : t;
  }

  function fecha(iso, opciones) {
    return new Date(iso + 'T12:00:00').toLocaleDateString('es-MX', opciones || { day: 'numeric', month: 'long' });
  }

  function hoyISO() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function abrirWhatsapp(mensaje) {
    var url = waLink(mensaje);
    var win = window.open(url, '_blank');
    if (win) { win.opener = null; } else { window.location.href = url; }
  }

  function enviarSolicitud(datos) {
    try {
      fetch('/api/solicitudes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }

  function aplicarWhatsapp(raiz) {
    (raiz || document).querySelectorAll('[data-wa]').forEach(function (a) {
      a.href = waLink(a.getAttribute('data-wa'));
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }

  var datos = fetch('/api/sitio', { headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .catch(function () { return null; });

  window.MARGARITA = {
    datos: datos,
    waLink: waLink,
    esc: esc,
    dinero: dinero,
    fecha: fecha,
    hoyISO: hoyISO,
    abrirWhatsapp: abrirWhatsapp,
    enviarSolicitud: enviarSolicitud,
    aplicarWhatsapp: aplicarWhatsapp
  };

  aplicarWhatsapp();

  var header = document.querySelector('.site-header');
  var toggle = document.querySelector('.nav-toggle');
  function setMenu(open) {
    header.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.classList.toggle('no-scroll', open);
  }
  if (header && toggle) {
    toggle.addEventListener('click', function () { setMenu(!header.classList.contains('nav-open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('nav-open')) { setMenu(false); toggle.focus(); }
    });
    header.querySelectorAll('.main-nav a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    window.matchMedia('(min-width: 1000px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  function onScroll() { if (header) header.classList.toggle('is-solid', window.scrollY > 40); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    window.MARGARITA.observeReveal = function (root) {
      (root || document).querySelectorAll('.reveal:not(.is-visible)').forEach(function (el) { io.observe(el); });
    };
  } else {
    window.MARGARITA.observeReveal = function (root) {
      (root || document).querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
    };
  }
  window.MARGARITA.observeReveal();

  function ponerTexto(el, texto) {
    var nodos = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); });
    if (nodos.length) { nodos[nodos.length - 1].nodeValue = texto; } else { el.appendChild(document.createTextNode(texto)); }
  }

  function aplicarAjustes(a) {
    if (digitos(a.whatsapp).length === 10) {
      whatsapp = '52' + digitos(a.whatsapp);
      aplicarWhatsapp();
    }

    document.querySelectorAll('[data-ajuste]').forEach(function (el) {
      var valor = a[el.getAttribute('data-ajuste')];
      if (valor) el.textContent = valor;
    });

    document.querySelectorAll('[data-opcional]').forEach(function (el) {
      el.hidden = !Array.prototype.some.call(el.querySelectorAll('[data-ajuste]'), function (s) {
        return a[s.getAttribute('data-ajuste')];
      });
    });

    document.querySelectorAll('[data-contacto]').forEach(function (el) {
      var clave = el.getAttribute('data-contacto');
      var valor = a[clave];
      if (!valor) return;
      if (clave === 'correo') {
        el.href = 'mailto:' + valor;
        ponerTexto(el, valor);
        return;
      }
      ponerTexto(el, (el.textContent.indexOf('+52') !== -1 ? '+52 ' : '') + telefono(valor));
      if (clave !== 'whatsapp') el.href = 'tel:+52' + digitos(valor);
    });

    document.querySelectorAll('[data-red]').forEach(function (el) {
      var valor = a[el.getAttribute('data-red')];
      if (valor) { el.href = valor; } else { (el.closest('li') || el).hidden = true; }
    });

    var hero = document.querySelector('.hero-content');
    if (a.aviso && hero) {
      var aviso = document.createElement(a.aviso_enlace ? 'a' : 'p');
      aviso.className = 'aviso-portada';
      aviso.textContent = a.aviso;
      if (a.aviso_enlace) aviso.href = a.aviso_enlace;
      hero.insertBefore(aviso, hero.firstChild);
    }
  }

  function aplica(promo, pagina) {
    return pagina === 'inicio' || promo.aplica === 'todo' || promo.aplica === pagina;
  }

  function promoHTML(p) {
    var vigencia = p.fin ? 'Válida hasta el ' + fecha(p.fin) : '';
    var codigo = p.codigo ? 'Código <strong>' + esc(p.codigo) + '</strong>' : '';
    var meta = [vigencia, codigo].filter(Boolean).join(' · ');
    var mensaje = 'Hola, me interesa la promoción «' + p.titulo + '»' + (p.codigo ? ' (código ' + p.codigo + ')' : '') + '. ';
    return '<article class="card promo reveal">' +
      (p.foto ? '<figure class="media" data-file="' + esc(p.foto) + '"><img src="/' + esc(p.foto) + '" alt="" loading="lazy"></figure>' : '') +
      '<div class="card-body">' +
        (p.etiqueta ? '<span class="badge">' + esc(p.etiqueta) + '</span>' : '') +
        '<h3>' + esc(p.titulo) + '</h3>' +
        (p.descripcion ? '<p>' + esc(p.descripcion) + '</p>' : '') +
        (meta ? '<p class="promo-meta">' + meta + '</p>' : '') +
        '<a class="btn btn-wa" data-wa="' + esc(mensaje) + '" href="' + waLink(mensaje) + '">Quiero esta promoción</a>' +
      '</div></article>';
  }

  function eventoHTML(e) {
    var dia = fecha(e.fecha, { weekday: 'long' });
    var meta = [dia, e.hora, e.lugar].filter(Boolean).join(' · ');
    var mensaje = 'Hola, quiero reservar lugar para «' + e.titulo + '» del ' + fecha(e.fecha) + '. Somos: ';
    return '<article class="card evento reveal">' +
      (e.foto ? '<figure class="media" data-file="' + esc(e.foto) + '"><img src="/' + esc(e.foto) + '" alt="" loading="lazy"></figure>' : '') +
      '<div class="card-body">' +
        '<div class="evento-cabeza">' +
          '<span class="evento-fecha"><strong>' + Number(e.fecha.slice(8, 10)) + '</strong>' + esc(fecha(e.fecha, { month: 'short' }).replace('.', '')) + '</span>' +
          '<p class="eyebrow eyebrow--flush">' + esc(meta) + '</p>' +
        '</div>' +
        '<h3>' + esc(e.titulo) + '</h3>' +
        (e.descripcion ? '<p>' + esc(e.descripcion) + '</p>' : '') +
        '<p class="price">' + (e.precio != null ? '<strong>' + dinero(e.precio) + '</strong> <small>por persona</small>' : '<strong>Entrada libre</strong>') + '</p>' +
        '<a class="btn btn-wa" data-wa="' + esc(mensaje) + '" href="' + waLink(mensaje) + '">Reservar mi lugar</a>' +
      '</div></article>';
  }

  function llenarSeccion(seccion, items, plantilla) {
    var lista = seccion.querySelector('[data-lista]');
    if (!items.length || !lista) return;
    lista.innerHTML = items.map(plantilla).join('');
    seccion.hidden = false;
    aplicarWhatsapp(lista);
    window.MARGARITA.observeReveal(seccion);
  }

  datos.then(function (d) {
    if (!d) return;
    aplicarAjustes(d.ajustes || {});
    document.querySelectorAll('[data-promos]').forEach(function (s) {
      var pagina = s.getAttribute('data-promos');
      llenarSeccion(s, (d.promociones || []).filter(function (p) { return aplica(p, pagina); }), promoHTML);
    });
    document.querySelectorAll('[data-agenda]').forEach(function (s) {
      llenarSeccion(s, d.agenda || [], eventoHTML);
    });
  });
})();
