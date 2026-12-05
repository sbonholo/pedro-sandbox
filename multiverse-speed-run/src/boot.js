/* Boot guard: friendly error toast and a watchdog in case the game module cannot load. */
(function () {
  var lastShown = 0;
  window.__toast = function (msg, kind, ms) {
    var box = document.getElementById('toasts');
    if (!box) return;
    while (box.children.length > 2) box.removeChild(box.firstChild);
    var t = document.createElement('div');
    t.className = 'toast ' + (kind || '');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 400); }, ms || 3200);
  };
  function oops(e) {
    try { console.error('[Multiverse Speed Run]', e && (e.error || e.reason || e.message || e)); } catch (_) {}
    var now = Date.now();
    if (now - lastShown < 8000) return;
    lastShown = now;
    window.__msrErrors = (window.__msrErrors || 0) + 1;
    if (window.__msrBooted) window.__toast('Oops, something glitched. If the game is stuck, reload the page.', 'err', 6000);
  }
  window.addEventListener('error', oops);
  window.addEventListener('unhandledrejection', oops);
  setTimeout(function () {
    if (window.__msrBooted) return;
    var b = document.getElementById('bootmsg');
    if (b && !b.dataset.fixed) b.textContent = 'The game could not start. Check your connection, then reload the page.';
  }, 12000);
})();
