import {bindArchive} from './archive-scroll';

export function createCertificateRing(panel: HTMLElement, onCenter: (index: number) => void) {
  const cards = Array.from(panel.querySelectorAll<HTMLButtonElement>('.cert-ring-card'));
  let previous = -1;
  return bindArchive(panel.closest<HTMLElement>('.archive-track')!, cards.length, position => {
    const active = Math.round(position);
    const width = panel.clientWidth;
    const spacing = Math.min(width * .66, 440);
    cards.forEach((card, index) => {
      const offset = index - position;
      const distance = Math.abs(offset);
      card.style.visibility = distance > 2.6 ? 'hidden' : 'visible';
      card.tabIndex = index === active ? 0 : -1;
      card.setAttribute('aria-hidden', String(distance > 2.6));
      if (distance > 2.6) return;
      const angle = Math.max(-1.42, Math.min(1.42, offset * .62));
      const x = Math.sin(angle) * spacing / Math.sin(.62);
      const z = (Math.cos(angle) - 1) * spacing * 1.7;
      card.style.transform = 'translate3d(' + x + 'px,0,' + z + 'px) rotateY(' + (-angle * 48) + 'deg)';
      card.style.opacity = String(Math.max(0,1 - distance * .30));
    });
    if (active !== previous) { previous = active; onCenter(active); }
  });
}
