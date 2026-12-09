/**
 * components/map/pinLabels.js
 *
 * Where each pin's name label goes. Shared by the DM editor and the public map so
 * both lay names out the same way.
 *
 * Each label keeps its pin's x; y is nudged so labels that share horizontal space
 * don't overlap (auto-declutter). `labelBase` is where it would sit with no
 * neighbours, so a caller can draw a leader line when it was pushed away.
 */
import { pctToSvg, isRegion } from './geometry';
import { pinSize, pinLabelStyle } from './pinIcons';

export function layoutPinLabels(locations, iw, ih) {
  const arr = locations.filter((l) => !isRegion(l)).map((loc) => {
    const { x, y } = pctToSvg(loc.x, loc.y, iw, ih);
    const fmt = pinLabelStyle(loc.size_type);
    const text = fmt.upper ? (loc.name || '').toUpperCase() : (loc.name || '');
    // Label box ≈ the parchment plate, so de-cluttering keeps plates from overlapping.
    const w = text.length * fmt.fontSize * (fmt.upper ? 0.82 : 0.62) + fmt.fontSize;
    const h = fmt.fontSize * 1.7;
    const labelBase = y + pinSize(loc.icon_scale, loc.size_type) / 2 + 6 + fmt.fontSize; // baseline just below the icon
    return { loc, x, y, fmt, text, w, h, labelBase, labelY: labelBase };
  });
  // Vertical separation pass (x fixed → labels stay under their pins).
  for (let iter = 0; iter < 80; iter++) {
    let moved = false;
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        const a = arr[i], b = arr[j];
        if (Math.abs(a.x - b.x) >= (a.w + b.w) / 2) continue; // no horizontal overlap
        const dy = b.labelY - a.labelY;
        const minGap = (a.h + b.h) / 2 + 2;
        if (Math.abs(dy) >= minGap) continue;
        const push = (minGap - Math.abs(dy)) / 2 + 0.1;
        if (dy >= 0) { a.labelY -= push; b.labelY += push; }
        else { a.labelY += push; b.labelY -= push; }
        moved = true;
      }
    }
    if (!moved) break;
  }
  return arr;
}

/** A pin's name is always on the map when players can see the location (or it has
 *  no campaign location, which the public map also shows). Only a location the DM
 *  has hidden keeps its name to hover, in the editor. */
export const labelAlwaysShown = (loc) => loc.location_is_public !== false;
