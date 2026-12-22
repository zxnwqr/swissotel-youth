(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Мобильное меню */
  var burger = document.querySelector('.burger');
  var nav = document.querySelector('.nav');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
  }
  function isOpen() { return nav.classList.contains('is-open'); }

  burger.addEventListener('click', function () { setMenu(!isOpen()); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) { setMenu(false); burger.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (isOpen() && !e.target.closest('.header')) setMenu(false);
  });

  /* FAQ: плавное раскрытие поверх обычного <details> */
  document.querySelectorAll('.faq details').forEach(function (item) {
    var summary = item.querySelector('summary');
    var anim = null;

    summary.addEventListener('click', function (e) {
      if (reduced.matches || !item.animate) return;
      e.preventDefault();

      var from = item.offsetHeight;
      var opening = !item.open || item.classList.contains('is-closing');
      if (anim) anim.cancel();
      item.classList.toggle('is-closing', !opening);
      if (opening) item.open = true;

      var border = item.offsetHeight - item.clientHeight;
      var to = opening ? item.offsetHeight : summary.offsetHeight + border;
      anim = item.animate({ height: [from + 'px', to + 'px'] }, { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
      anim.onfinish = function () {
        if (!opening) item.open = false;
        item.classList.remove('is-closing');
        anim = null;
      };
    });
  });

  /* Копирование хештега */
  var hash = document.querySelector('.hash');
  var note = document.querySelector('.copied');
  var timer;

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.appendChild(area);
    area.select();
    var ok = document.execCommand('copy');
    area.remove();
    hash.focus({ preventScroll: true });
    return ok;
  }
  function showCopied() {
    clearTimeout(timer);
    note.textContent = 'Скопировано';
    note.classList.add('is-on');
    timer = setTimeout(function () {
      note.classList.remove('is-on');
      note.textContent = '';
    }, 2000);
  }

  hash.addEventListener('click', function () {
    var text = hash.dataset.copy;
    var fallback = function () { if (legacyCopy(text)) showCopied(); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(showCopied, fallback);
    } else {
      fallback();
    }
  });
})();
