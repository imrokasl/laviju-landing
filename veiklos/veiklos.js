// laviju.lt/veiklos/: the area filter on the list, and on a sheet's own page
// (/veiklos/<rinkinys>/) the pages to swipe or step through. Nothing is stored or sent.
(function () {
  'use strict';

  // ---------- The list: filter by area ----------
  var cards = Array.prototype.slice.call(document.querySelectorAll('#vk-grid .vk-card'));
  var filters = Array.prototype.slice.call(document.querySelectorAll('[data-vk-filter]'));

  // A sheet for every area ("visos") shows under each filter.
  function matches(card, area) {
    var own = card.getAttribute('data-sritis');
    return area === 'visos' || own === area || own === 'visos';
  }

  filters.forEach(function (button) {
    var area = button.getAttribute('data-vk-filter');
    var count = button.querySelector('[data-vk-count]');
    if (count) count.textContent = String(cards.filter(function (card) { return matches(card, area); }).length);
    button.addEventListener('click', function () {
      filters.forEach(function (other) { other.setAttribute('aria-pressed', String(other === button)); });
      cards.forEach(function (card) { card.hidden = !matches(card, area); });
    });
  });

  // The page pictures have no "save image" menu: the sheets come with Laviju+.
  document.addEventListener('contextmenu', function (event) {
    if (event.target.closest('.vk-viewer img, .vk-card img, .vk-line img')) event.preventDefault();
  });

  // ---------- "Spausdinti" ----------
  // On a computer the PDF loads in a hidden frame and the print window opens
  // straight away. Phones and tablets show a PDF in their own viewer, which
  // has a print button, so there (and if anything fails) the link just opens it.
  var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  document.addEventListener('click', function (event) {
    var link = event.target.closest('[data-vk-print]');
    if (!link || coarse || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    printPdf(link);
  });

  function printPdf(link) {
    var old = document.getElementById('vk-print-frame');
    if (old) old.parentNode.removeChild(old);
    var frame = document.createElement('iframe');
    frame.id = 'vk-print-frame';
    frame.title = 'Spausdinamas lapas';
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0.01;pointer-events:none';
    link.setAttribute('aria-busy', 'true');
    var finished = false;
    function finish(ok) {
      if (finished) return;
      finished = true;
      link.removeAttribute('aria-busy');
      if (!ok) window.location.href = link.href;
    }
    var giveUp = window.setTimeout(function () { finish(false); }, 15000);
    frame.addEventListener('load', function () {
      // The browser's PDF viewer needs a moment after loading before it can print.
      window.setTimeout(function () {
        window.clearTimeout(giveUp);
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
          finish(true);
        } catch (error) {
          finish(false);
        }
      }, 500);
    });
    frame.src = link.href;
    document.body.appendChild(frame);
  }

  // Older links to laviju.lt/veiklos/#lapas-<slug> lead to that sheet's page.
  var hash = /^#lapas-([a-z0-9-]+)$/.exec(window.location.hash);
  if (hash && document.querySelector('#vk-grid [data-slug="' + hash[1] + '"]')) {
    window.location.replace('/veiklos/' + hash[1] + '/');
    return;
  }

  // ---------- A sheet's page: its pages one at a time ----------
  var viewer = document.querySelector('[data-vk-viewer]');
  if (!viewer) return;
  var track = viewer.querySelector('[data-vk-track]');
  var pages = track ? Array.prototype.slice.call(track.children) : [];
  if (pages.length < 2) return;

  var thumbs = Array.prototype.slice.call(viewer.querySelectorAll('[data-vk-go]'));
  var prev = viewer.querySelector('[data-vk-step="-1"]');
  var next = viewer.querySelector('[data-vk-step="1"]');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var current = 0;

  function mark(index) {
    current = index;
    thumbs.forEach(function (thumb, i) {
      if (i === index) thumb.setAttribute('aria-current', 'true');
      else thumb.removeAttribute('aria-current');
    });
    if (prev) prev.disabled = index === 0;
    if (next) next.disabled = index === pages.length - 1;
  }

  function show(index) {
    var to = Math.max(0, Math.min(pages.length - 1, index));
    track.scrollTo({ left: pages[to].offsetLeft, behavior: calm ? 'auto' : 'smooth' });
    mark(to);
  }

  thumbs.forEach(function (thumb) {
    thumb.addEventListener('click', function () { show(Number(thumb.getAttribute('data-vk-go'))); });
  });
  [prev, next].forEach(function (button) {
    if (!button) return;
    button.addEventListener('click', function () { show(current + Number(button.getAttribute('data-vk-step'))); });
  });

  // A swipe or a scroll moves the marks along with it.
  var settle = 0;
  track.addEventListener('scroll', function () {
    window.clearTimeout(settle);
    settle = window.setTimeout(function () {
      var index = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (index !== current) mark(Math.max(0, Math.min(pages.length - 1, index)));
    }, 80);
  }, { passive: true });

  track.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
  });
})();
