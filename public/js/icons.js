// Chaos Verse — Custom Glowing SVG Vector Console HUD Icons
// Consistent across macOS, Windows, Android, iOS & Xbox Edge (zero uneven OS emoji drift!)

const SVG_PATHS = {
  star: `<path d="M12 1.8l3.09 6.26 6.91 1-5 4.87 1.18 6.88L12 17.55l-6.18 3.26L7 13.93 2 9.06l6.91-1L12 1.8z" fill="#ffe600" stroke="#fff7c2" stroke-width="1.35" stroke-linejoin="round"/><path d="M12 5.4l1.7 3.45 3.8.55-2.75 2.68.65 3.78L12 14.08l-3.4 1.78.65-3.78L6.5 9.4l3.8-.55L12 5.4z" fill="#ffffff" opacity="0.38"/>`,

  flux: `<path d="M13.8 1.6L4.4 13.2h6.1l-1.3 9.2 10.4-12.2h-6.2l.4-8.6z" fill="#00e5ff" stroke="#e0fbff" stroke-width="1.3" stroke-linejoin="round"/><path d="M12.6 5.2L7.8 11.4h4.1l-.7 5.4 4.8-5.9h-3.9l.5-5.7z" fill="#ffffff" opacity="0.45"/>`,

  crown: `<path d="M2.5 18.2L4.2 7.4l4.8 4.4L12 4.6l3 7.2 4.8-4.4 1.7 10.8H2.5z" fill="#ffe600" stroke="#fff7c2" stroke-width="1.3" stroke-linejoin="round"/><rect x="3.5" y="18.2" width="17" height="3" rx="1.4" fill="#f59e0b" stroke="#fff7c2" stroke-width="1"/><circle cx="12" cy="14.2" r="1.5" fill="#00e5ff"/><circle cx="7.4" cy="14.6" r="1.15" fill="#ff2a54"/><circle cx="16.6" cy="14.6" r="1.15" fill="#ff2a54"/>`,

  shield: `<path d="M12 2.2L4 5.6v5.8c0 5.2 3.4 9.5 8 10.8 4.6-1.3 8-5.6 8-10.8V5.6L12 2.2z" fill="#0ea5e9" stroke="#bae6fd" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 5.2L6.5 7.5v3.9c0 3.7 2.2 6.8 5.5 7.9 3.3-1.1 5.5-4.2 5.5-7.9V7.5L12 5.2z" fill="#38bdf8" opacity="0.6"/><path d="M12 5.2v14.1c-3.3-1.1-5.5-4.2-5.5-7.9V7.5L12 5.2z" fill="#ffffff" opacity="0.25"/>`,

  vault: `<rect x="3" y="4" width="18" height="16" rx="3.2" fill="#f59e0b" stroke="#fef08a" stroke-width="1.4"/><rect x="5.5" y="6.5" width="13" height="11" rx="1.8" fill="#78350f" stroke="#fde047" stroke-width="1.1"/><circle cx="12" cy="12" r="3.4" fill="#ffe600" stroke="#ffffff" stroke-width="1.2"/><line x1="12" y1="8.6" x2="12" y2="15.4" stroke="#78350f" stroke-width="1.3"/><line x1="8.6" y1="12" x2="15.4" y2="12" stroke="#78350f" stroke-width="1.3"/><circle cx="12" cy="12" r="1.1" fill="#ffffff"/>`,

  trophy: `<path d="M7 3.2h10v6.2c0 3.1-2.2 5.4-5 5.4s-5-2.3-5-5.4V3.2z" fill="#ffe600" stroke="#fff7c2" stroke-width="1.35" stroke-linejoin="round"/><path d="M7 5.2H3.6c0 3.2 1.4 5.2 3.4 5.5M17 5.2h3.4c0 3.2-1.4 5.2-3.4 5.5" fill="none" stroke="#facc15" stroke-width="1.8" stroke-linecap="round"/><path d="M12 14.8v4.2M8.4 20.6h7.2l-.9-2.2H9.3l-.9 2.2z" fill="#f59e0b" stroke="#fff7c2" stroke-width="1.2" stroke-linejoin="round"/><path d="M12 5.8l.9 1.8 2 .3-1.4 1.4.3 2L12 10.4l-1.8.9.3-2L9.1 7.9l2-.3.9-1.8z" fill="#ffffff" opacity="0.72"/>`,

  dice: `<rect x="3" y="3" width="18" height="18" rx="4.2" fill="#ffffff" stroke="#bae6fd" stroke-width="1.4"/><rect x="4.5" y="4.5" width="15" height="6" rx="2.4" fill="#e0f2fe" opacity="0.7"/><circle cx="8.2" cy="8.2" r="1.7" fill="#0f172a"/><circle cx="15.8" cy="8.2" r="1.7" fill="#0f172a"/><circle cx="12" cy="12" r="1.85" fill="#ff2a54"/><circle cx="8.2" cy="15.8" r="1.7" fill="#0f172a"/><circle cx="15.8" cy="15.8" r="1.7" fill="#0f172a"/>`,

  globe: `<circle cx="12" cy="12" r="9.2" fill="#0369a1" stroke="#e0f7ff" stroke-width="1.4"/><ellipse cx="12" cy="12" rx="4.4" ry="9.1" fill="none" stroke="#7dd3fc" stroke-width="1.3"/><line x1="2.9" y1="12" x2="21.1" y2="12" stroke="#7dd3fc" stroke-width="1.3"/><path d="M4.6 7.5h14.8M4.6 16.5h14.8" stroke="#7dd3fc" stroke-width="1.15" opacity="0.8"/><circle cx="12" cy="12" r="2.1" fill="#00ff9d"/>`,

  arcade: `<rect x="2.2" y="6.2" width="19.6" height="11.6" rx="5.6" fill="#0f172a" stroke="#ffffff" stroke-width="1.5"/><path d="M6.8 9.6v4.8M4.4 12h4.8" stroke="#00e5ff" stroke-width="2.1" stroke-linecap="round"/><circle cx="15.6" cy="10.4" r="1.35" fill="#ffe600"/><circle cx="18.2" cy="12.2" r="1.35" fill="#ff2a54"/><circle cx="15.6" cy="13.9" r="1.35" fill="#00ff9d"/><circle cx="13.2" cy="12.2" r="1.35" fill="#38bdf8"/>`,

  timer: `<circle cx="12" cy="13.2" r="8" fill="#1e293b" stroke="#ffe600" stroke-width="1.6"/><path d="M9.5 2.6h5M12 2.6v2.6M12 13.2V8.8M12 13.2l3.1 2" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="13.2" r="1.4" fill="#ff2a54"/>`,

  flame: `<path d="M12.4 2c.6 3.4-1.8 5.2-1.8 7.5 0 1.4 1 2.4 2.2 2.4 1.6 0 2.5-1.5 2.5-3.4 2.6 2 4.1 4.8 4.1 7.6 0 3.7-3.1 6.3-7.4 6.3S4.6 19.8 4.6 15.8c0-3.8 2.7-7.1 5.6-9.5.9-.8 1.9-2.2 2.2-4.3z" fill="#ff5500" stroke="#ffe600" stroke-width="1.3" stroke-linejoin="round"/><path d="M12 12.6c1.8 1.5 2.8 3.2 2.8 4.9 0 1.9-1.3 3.2-2.8 3.2s-2.8-1.3-2.8-3.2c0-1.6 1-3.3 2.8-4.9z" fill="#ffe600"/>`,

  bot: `<rect x="4" y="6.5" width="16" height="12" rx="4" fill="#334155" stroke="#94a3b8" stroke-width="1.4"/><line x1="12" y1="6.5" x2="12" y2="3" stroke="#00e5ff" stroke-width="1.6" stroke-linecap="round"/><circle cx="12" cy="2.6" r="1.4" fill="#00e5ff"/><circle cx="9.2" cy="12.2" r="1.7" fill="#00e5ff"/><circle cx="14.8" cy="12.2" r="1.7" fill="#00e5ff"/><rect x="8.8" y="15.3" width="6.4" height="1.5" rx="0.75" fill="#e2e8f0"/>`
};

export const ICON_NAMES = Object.keys(SVG_PATHS);

export function cvIcon(name, size = 16, extraClass = '') {
  const inner = SVG_PATHS[name] || SVG_PATHS.star;
  const cls = `cv-ico cv-ico-${name}${extraClass ? ` ${extraClass}` : ''}`;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
}
