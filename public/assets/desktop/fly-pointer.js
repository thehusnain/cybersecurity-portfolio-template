// The head marks the click position. The browser's fly stays visible until the overlay is ready.
(() => {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const fly = new Image(46, 46);
  fly.alt = '';
  fly.setAttribute('aria-hidden', 'true');
  fly.className = 'housefly-pointer';
  fly.hidden = true;
  fly.src = '/assets/desktop/housefly.svg';
  const root = document.documentElement;
  let x, y, heading = 0, frame = 0;
  function hide() {
    cancelAnimationFrame(frame);
    frame = 0;
    x = y = undefined;
    root.classList.remove('fly-in-view');
    fly.hidden = true;
  }
  function move(event) {
    if (event.pointerType !== 'mouse' || !fine.matches || reducedMotion.matches ||
        !fly.complete || !fly.naturalWidth) return hide();
    const dx = event.clientX - x, dy = event.clientY - y;
    if (Math.hypot(dx, dy) > 2) heading = Math.atan2(dy, dx) + Math.PI / 2;
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      fly.style.transform = 'translate(' + (x - 23) + 'px,' + (y - 8) + 'px) rotate(' + heading + 'rad)';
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
