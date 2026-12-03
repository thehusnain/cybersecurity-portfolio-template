// A sticky gallery occupies its natural height plus one stretch of document per record.
export function bindArchive(track: HTMLElement, count: number, render: (position: number) => void) {
  const stage = track.querySelector<HTMLElement>('.archive-stage')!;
  const wall = stage.querySelector<HTMLElement>('[data-archive-wall]')!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const signal = new AbortController();
  const options = {signal: signal.signal};
  const limit = (n: number) => Math.max(0, Math.min(count - 1, n));
  let frame = 0, step = 1, stickyTop = 0, position = 0;
  let drag: {id: number; x: number; y: number; start: number} | null = null;
  let dragging = false, suppressUntil = 0, lastPose = NaN;

  function start() { return track.getBoundingClientRect().top + scrollY - stickyTop; }
  function paint() {
    frame = 0;
    position = limit((scrollY - start()) / step);
    const lower = Math.floor(position);
    const phase = Math.max(0, Math.min(1, (position - lower - .20) / .60));
    const pose = reduce.matches ? Math.round(position) : lower + phase * phase * (3 - 2 * phase);
    if (pose !== lastPose) { render(pose); lastPose = pose; }
    stage.style.setProperty('--archive-progress', String(count > 1 ? position / (count - 1) : 1));
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(paint); }
  function measure() {
    lastPose = NaN;
    stickyTop = Math.min(0, innerHeight - stage.offsetHeight);
    stage.style.top = stickyTop + 'px';
    step = (track.offsetHeight - stage.offsetHeight) / Math.max(1, count - 1) || 1;
    paint();
  }
  function go(index: number) {
    const top = start() + limit(index) * step;
    window.dispatchEvent(new CustomEvent('portfolio:scroll-to', {detail: {top, immediate: true}}));
    paint();
  }
  wall.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    drag = {id: e.pointerId, x: e.clientX, y: e.clientY, start: position};
  }, options);
  wall.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!dragging && (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y))) return;
    dragging = true;
    wall.setPointerCapture(e.pointerId);
    go(drag.start - dx / Math.max(95, wall.clientWidth * .18));
  }, options);
  function release(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return;
    if (dragging) { suppressUntil = performance.now() + 250; go(Math.round(position)); }
    if (wall.hasPointerCapture(e.pointerId)) wall.releasePointerCapture(e.pointerId);
    drag = null; dragging = false;
  }
  window.addEventListener('pointerup', release, options);
  window.addEventListener('pointercancel', release, options);
  wall.addEventListener('click', e => {
    if (performance.now() < suppressUntil) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, {...options,capture:true});
  stage.addEventListener('keydown', e => {
    if (e.target instanceof HTMLSelectElement || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); go(Math.round(position) + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  }, options);
  const observer = new ResizeObserver(measure);
  observer.observe(stage); observer.observe(track); observer.observe(document.body);
  window.addEventListener('scroll', schedule, {...options,passive:true});
  window.addEventListener('resize', measure, options);
  reduce.addEventListener('change', measure, options);
  measure();
  return {go, dispose() { signal.abort(); observer.disconnect(); cancelAnimationFrame(frame); }};
}
