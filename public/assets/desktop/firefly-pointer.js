// Firefly Lantern (Working) by Cursors-4U.com. Original 48px frames and (10, 4) hotspot.
(() => {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const fly = new Image(48, 48);
  fly.alt = '';
  fly.setAttribute('aria-hidden', 'true');
  fly.className = 'firefly-pointer';
  fly.hidden = true;
  fly.fetchPriority = 'low';
  const root = document.documentElement;
  let x, y, frame = 0;
  function hide() {
    cancelAnimationFrame(frame);
    frame = 0;
    x = y = undefined;
    root.classList.remove('fly-in-view');
    fly.hidden = true;
  }
  function move(event) {
    if (event.pointerType !== 'mouse' || !fine.matches || reducedMotion.matches) return hide();
    if (!fly.hasAttribute('src')) {
      if (document.querySelector('.splash-underlay[inert]')) return;
      fly.src = '/assets/desktop/firefly-working.png';
    }
    if (!fly.complete || !fly.naturalWidth) return hide();
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      fly.style.transform = 'translate(' + (x - 10) + 'px,' + (y - 4) + 'px)';
      fly.hidden = false;
      root.classList.add('fly-in-view');
    });
  }
  document.body.append(fly);
  window.addEventListener('pointermove', move, {capture:true, passive:true});
  window.addEventListener('pointerout', e => { if (!e.relatedTarget) hide(); }, true);
  window.addEventListener('pointercancel', hide);
  window.addEventListener('blur', hide);
  document.addEventListener('visibilitychange', hide);
  fine.addEventListener('change', hide);
  reducedMotion.addEventListener('change', hide);
})();
