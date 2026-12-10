(function () {
  'use strict';
  var tabs = document.getElementById('menu-tabs');
  var panels = document.getElementById('menu-panels');
  if (!tabs || !panels) return;

  var M = window.MARGARITA;
  var esc = M.esc;

  function pintar(menu) {
    tabs.innerHTML = menu.map(function (cat, i) {
      return '<button class="chip" type="button" role="tab" id="tab-' + i + '" aria-controls="panel-' + i + '" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' + esc(cat.nombre) + '</button>';
    }).join('');

    panels.innerHTML = menu.map(function (cat, i) {
      return '<div class="menu-panel" role="tabpanel" id="panel-' + i + '" aria-labelledby="tab-' + i + '"' + (i === 0 ? '' : ' hidden') + '>' +
        (cat.nota ? '<p>' + esc(cat.nota) + '</p>' : '') +
        '<ul class="menu-items">' + cat.platillos.map(function (p) {
          return '<li class="menu-item"><h4>' + esc(p.nombre) + '</h4>' +
            (p.precio != null ? '<span class="menu-price">' + M.dinero(p.precio) + '</span>' : '') +
            (p.descripcion ? '<p>' + esc(p.descripcion) + '</p>' : '') + '</li>';
        }).join('') + '</ul></div>';
    }).join('');

    var botones = tabs.querySelectorAll('[role="tab"]');
    function activar(i) {
      botones.forEach(function (b, j) {
        b.setAttribute('aria-selected', String(i === j));
        b.tabIndex = i === j ? 0 : -1;
        document.getElementById('panel-' + j).hidden = i !== j;
      });
    }
    botones.forEach(function (b, i) {
      b.addEventListener('click', function () { activar(i); });
      b.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowRight') n = (i + 1) % botones.length;
        if (e.key === 'ArrowLeft') n = (i - 1 + botones.length) % botones.length;
        if (n !== null) { e.preventDefault(); activar(n); botones[n].focus(); }
      });
    });
  }

  M.datos.then(function (d) {
    if (d && d.menu.length) {
      pintar(d.menu);
    } else {
      panels.innerHTML = '<p class="center">Pregúntanos por el menú del día por WhatsApp.</p>';
    }
  });
})();
