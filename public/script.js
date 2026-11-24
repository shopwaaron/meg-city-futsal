// Meg City Futsal: small site behaviors. Season status and links are set
// in site.config.mjs at build time, so nothing here depends on the browser.

document.addEventListener('DOMContentLoaded', function () {
  // ── Mobile menu ──
  var btn = document.getElementById('hamburger');
  var menu = document.getElementById('mobileMenu');
  if (btn && menu) {
    btn.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    // Close after choosing a link (matters for same-page #sign-up links)
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        menu.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) {
        menu.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        btn.focus();
      }
    });
  }

  // ── Schedule day tabs (Fridays / Sundays) ──
  document.querySelectorAll('.sched-pill[data-sched]').forEach(function (pill) {
    pill.addEventListener('click', function () {
      var group = pill.closest('.sched-component');
      group.querySelectorAll('.sched-pill').forEach(function (p) {
        var on = p === pill;
        p.classList.toggle('active', on);
        p.setAttribute('aria-pressed', on ? 'true' : 'false');
        var grid = document.getElementById(p.dataset.sched + '-grid');
        if (grid) grid.hidden = !on;
      });
    });
  });
});
