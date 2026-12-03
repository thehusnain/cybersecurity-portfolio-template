import type {CSSProperties} from 'react';

type Point = {x: number; y: number};

// Clip against the perpendicular bisector. Neighbouring cells share the same crack.
function closerToSite(polygon: Point[], site: Point, other: Point) {
  const dx = other.x - site.x, dy = other.y - site.y;
  const midX = (site.x + other.x) / 2, midY = (site.y + other.y) / 2;
  const distance = (point: Point) => (point.x - midX) * dx + (point.y - midY) * dy;
  const output: Point[] = [];
  let previous = polygon[polygon.length - 1];
  let before = distance(previous);
  for (const point of polygon) {
    const after = distance(point);
    if ((before < 0) !== (after < 0)) {
      const t = before / (before - after);
      output.push({x: previous.x + t * (point.x - previous.x), y: previous.y + t * (point.y - previous.y)});
    }
    if (after <= 0) output.push(point);
    previous = point;
    before = after;
  }
  return output;
}

export function fractureSplash(width: number, height: number, impact: Point, mark: DOMRect) {
  const columns = Math.min(10, Math.max(4, Math.round(width / 158)));
  const rows = Math.min(9, Math.max(4, Math.round(height / 148)));
  const sites: Point[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      sites.push({x: (col + .1 + .8 * Math.random()) * width / columns,
        y: (row + .1 + .8 * Math.random()) * height / rows});
    }
  }
  // Smaller chips at the point of impact, even for a click close to an edge.
  for (let i = 0; i < 12; i++) {
    sites.push({x: impact.x + (Math.random() * width - impact.x) * .19,
      y: impact.y + (Math.random() * height - impact.y) * .19});
  }
  const frame = [{x: 0, y: 0}, {x: width, y: 0}, {x: width, y: height}, {x: 0, y: height}];
  const diagonal = Math.hypot(width, height);
  return sites.map(site => {
    let polygon = frame;
    for (const other of sites) {
      if (other !== site) polygon = closerToSite(polygon, site, other);
    }
    const xs = polygon.map(p => p.x), ys = polygon.map(p => p.y);
    const left = Math.min(...xs), top = Math.min(...ys);
    const right = Math.max(...xs), bottom = Math.max(...ys);
    const angle = Math.atan2(site.y - impact.y, site.x - impact.x) + (Math.random() - .5) * .65;
    const travel = Math.min(460, diagonal * .36) * (.45 + Math.random());
    return {
      left, top,
      containsMark: left < mark.right && right > mark.left && top < mark.bottom && bottom > mark.top,
      style: {
        left, top, width: right - left, height: bottom - top,
        clipPath: 'polygon(' + polygon.map(p => (p.x - left) + 'px ' + (p.y - top) + 'px').join(',') + ')',
        '--dx': Math.cos(angle) * travel + 'px', '--dy': Math.sin(angle) * travel + 45 + 'px',
        '--spin': (Math.random() - .5) * 82 + 'deg',
        animationDelay: Math.round(Math.hypot(site.x - impact.x, site.y - impact.y) / diagonal * 145) + 'ms',
        animationDuration: Math.round(500 + Math.random() * 180) + 'ms'
      } as CSSProperties
    };
  });
}
