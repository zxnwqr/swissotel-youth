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

  /* Текущий раздел в меню */
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
  var targets = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });

  function markSection() {
    var current = -1;
    targets.forEach(function (el, i) { if (el.getBoundingClientRect().top < window.innerHeight * .4) current = i; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = targets.length - 1;
    links.forEach(function (a, i) {
      if (i === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  /* Движение при прокрутке */
  var root = document.documentElement;
  var motion = root.classList.contains('motion');
  var pending = [];
  var drifting = [];
  var heroImg = document.querySelector('.hero__img');
  var youthMain = document.querySelector('.youth__main');
  var wide = window.matchMedia('(min-width: 960px)');

  function all(selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); }
  function prepare(selector, name) {
    all(selector).forEach(function (el) { el.classList.add(name); pending.push(el); });
  }

  /* Делит заголовок на буквы, для скринридера остаётся цельный текст */
  function splitLetters(el) {
    var index = 0;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 1) return walk(child);
        if (child.nodeType !== 3) return;
        var out = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { out.appendChild(document.createTextNode(' ')); return; }
          var word = document.createElement('i');
          word.className = 'w';
          word.setAttribute('aria-hidden', 'true');
          Array.from(part).forEach(function (letter) {
            var c = document.createElement('i');
            c.className = 'c';
            c.style.setProperty('--i', index++);
            c.textContent = letter;
            word.appendChild(c);
          });
          out.appendChild(word);
        });
        node.replaceChild(out, child);
      });
    })(el);
  }

  function reveal() {
    var line = window.innerHeight * .88;
    var end = window.innerHeight + window.scrollY >= root.scrollHeight - 2;
    pending = pending.filter(function (el) {
      if (!end && el.getBoundingClientRect().top > line) return true;
      el.classList.add('is-in');
      return false;
    });
  }

  function drift() {
    var vh = window.innerHeight;
    /* сначала все замеры, потом все записи */
    var shifts = drifting.map(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return null;
      var p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
      return Math.max(-1, Math.min(1, p)) * -4.5;
    });
    var open = Math.max(0, Math.min(1, (vh - youthMain.getBoundingClientRect().top) / (vh * .75)));
    shifts.forEach(function (shift, i) {
      if (shift !== null) drifting[i].style.setProperty('--shift', shift.toFixed(2) + '%');
    });
    youthMain.style.setProperty('--in-x', ((1 - open) * 22).toFixed(2) + '%');
    youthMain.style.setProperty('--in-y', ((1 - open) * 12).toFixed(2) + '%');
    heroImg.style.setProperty('--shift', wide.matches ? Math.min(window.scrollY, vh) * .18 + 'px' : '0px');
  }

  var ready = false;
  var queued = false;
  function frame() {
    queued = false;
    markSection();
    if (motion && ready) { reveal(); drift(); }
  }
  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  }

  if (motion) {
    var titles = '.hero__title, main h2:not(.trio h2), .way h3';
    all(titles).forEach(splitLetters);
    prepare(titles, 'letters');
    prepare('.ph:not(.youth__main)', 'wipe');
    prepare('.trio h2, .trio p, .about__text p, .service h3, .service p, .youth__tag, .youth__name, .way p, .events__tag, .events__list li, .social__tag, .social__nets, .social__ideas li, .faq details, .contact__grid > div', 'rise');
    prepare('.hash', 'sweep');
    drifting = all('.about__ph, .youth__main, .way__ph--day, .way__ph--amb, .events__ph');
    drifting.forEach(function (el) { el.classList.add('drift'); });
    /* соседи в ряду появляются по очереди */
    ['.trio__item', '.service', '.social__ideas li'].forEach(function (selector) {
      all(selector).forEach(function (el, i) {
        el.style.setProperty('--d', (selector === '.service' ? (i < 2 ? i : i - 2) : i) * .12 + 's');
      });
    });
    window.addEventListener('beforeprint', function () {
      pending.forEach(function (el) { el.classList.add('is-in'); });
      pending = [];
      youthMain.style.setProperty('--in-x', '0%');
      youthMain.style.setProperty('--in-y', '0%');
    });
  }

  function start() { ready = true; queue(); }

  /* Заставка со счётчиком: ждёт главное фото, но не дольше 3 секунд. Клик или клавиша пропускают */
  function playIntro() {
    var intro = document.querySelector('.intro');
    var count = document.querySelector('.intro__count');
    var began = performance.now();
    var loaded = false;
    var done = false;
    var onLoad = function () { loaded = true; };
    heroImg.decode().then(onLoad, onLoad);

    function leave() {
      if (done) return;
      done = true;
      document.removeEventListener('keydown', leave);
      intro.classList.add('is-leaving');
      root.classList.remove('intro-on');
      setTimeout(start, 350);
      setTimeout(function () { intro.remove(); }, 1300);
    }
    (function tick() {
      if (done) return;
      var time = performance.now() - began;
      var p = Math.min(1, time / 1700);
      if (!loaded && time < 3000) p = Math.min(p, .9);
      count.textContent = Math.round(p * 100);
      if (p < 1) requestAnimationFrame(tick);
      else setTimeout(leave, 200);
    })();
    intro.addEventListener('click', leave);
    document.addEventListener('keydown', leave);
  }

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  queue();
  if (root.classList.contains('intro-on')) playIntro();
  else start();
})();
