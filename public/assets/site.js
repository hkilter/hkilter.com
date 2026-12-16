// hkilter.com: the little the pages do in the browser.
// 1. The Light Paper / Dark Lab button, remembered between visits.
// 2. The language and topic filters on lists of writing.
// 3. The contents index marks the section being read.
(function () {
  var root = document.documentElement;

  // 1. Theme -----------------------------------------------------------------
  var KEY = 'hkilter-theme';
  var btn = document.getElementById('toggle-theme-btn');
  var systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var isDark = function () {
    var t = root.getAttribute('data-theme');
    if (t) return t === 'dark';
    return !!(systemDark && systemDark.matches);
  };
  var show = function () {
    if (!btn) return;
    var dark = isDark();
    btn.textContent = dark ? 'LIGHT PAPER' : 'DARK LAB';
    btn.setAttribute('aria-pressed', String(dark));
  };
  if (btn) {
    btn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      show();
    });
  }
  if (systemDark && systemDark.addEventListener) systemDark.addEventListener('change', show);
  show();

  // 2. Filters on lists of writing -------------------------------------------
  document.querySelectorAll('[data-post-list]').forEach(function (list) {
    var buttons = list.querySelectorAll('[data-filter]');
    var items = list.querySelectorAll('.post-item');
    var years = list.querySelectorAll('.year-group');
    var count = list.querySelector('.filter-count');
    var apply = function (f) {
      var n = 0;
      items.forEach(function (li) {
        var ok = f === 'all' ||
          (f.indexOf('lang:') === 0 && li.getAttribute('data-lang') === f.slice(5)) ||
          (f.indexOf('tag:') === 0 && (li.getAttribute('data-tags') || '').split('|').indexOf(f.slice(4)) !== -1);
        li.hidden = !ok;
        if (ok) n++;
      });
      years.forEach(function (y) { y.hidden = !y.querySelector('.post-item:not([hidden])'); });
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filter') === f)); });
      if (count) count.textContent = f === 'all' ? '' : 'SHOWING ' + n + ' OF ' + items.length;
    };
    buttons.forEach(function (b) {
      b.addEventListener('click', function () { apply(b.getAttribute('data-filter')); });
    });
  });

  // 3. Contents index follows the reader --------------------------------------
  var links = Array.prototype.slice.call(document.querySelectorAll('.index-list a[href^="#"]'));
  var targets = links.map(function (a) { return document.getElementById(decodeURIComponent(a.hash.slice(1))); });
  if (links.length && 'IntersectionObserver' in window) {
    var seen = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
      var current = targets.filter(function (t) { return t && seen.get(t); })[0];
      if (!current) return;
      links.forEach(function (a, i) {
        if (targets[i] === current) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }, { rootMargin: '0px 0px -65% 0px' });
    targets.forEach(function (t) { if (t) io.observe(t); });
  }
})();
