/**
 * Icônes météo locales (SVG inline) mappées sur les codes OpenWeatherMap.
 * Aucune dépendance réseau : les icônes restent disponibles même si le CDN
 * d'OpenWeatherMap est inaccessible.
 */

const wrap = (inner) =>
  `<svg class="weather-icon" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${inner}</svg>`;

const SUN =
  '<circle cx="32" cy="32" r="10"/>' +
  '<path d="M32 8v6M32 50v6M8 32h6M50 32h6M15 15l4.2 4.2M44.8 44.8 49 49M49 15l-4.2 4.2M19.2 44.8 15 49"/>';

const MOON = '<path d="M42 38A16 16 0 0 1 26 18a16 16 0 1 0 16 20Z"/>';

const SUN_SMALL =
  '<circle cx="23" cy="23" r="7"/>' +
  '<path d="M23 9v4M23 33v4M9 23h4M33 23h4M13 13l3 3M30 30l3 3M33 13l-3 3M16 30l-3 3"/>';

const MOON_SMALL = '<path d="M44 28A10 10 0 0 1 34 17a11 11 0 1 0 10 11Z"/>';

const CLOUD =
  '<path d="M22 47h22a8 8 0 0 0 .7-15.97A13 13 0 0 0 19.8 28.9 8.5 8.5 0 0 0 22 47Z"/>';

const CLOUD_BACK =
  '<path d="M31 33h16a7 7 0 0 0 .6-13.98A11 11 0 0 0 26 21a7.4 7.4 0 0 0 5 12Z" opacity="0.5"/>';

const RAIN = '<path d="M24 52l-2 5M33 52l-2 5M42 52l-2 5"/>';

const THUNDER = '<path d="M34 42l-7 11h6l-3 8 10-13h-6l3-6Z"/>';

const SNOW = '<path d="M24 53v6M21 56h6M33 53v6M30 56h6M42 53v6M39 56h6"/>';

const MIST = '<path d="M14 25h36M10 33h44M16 41h32M12 49h40"/>';

export function getWeatherIcon(code = '01d') {
  const key = String(code);
  const family = key.slice(0, 2);
  const night = key.endsWith('n');

  switch (family) {
    case '01':
      return wrap(night ? MOON : SUN);
    case '02':
      return wrap((night ? MOON_SMALL : SUN_SMALL) + CLOUD);
    case '03':
      return wrap(CLOUD);
    case '04':
      return wrap(CLOUD_BACK + CLOUD);
    case '09':
      return wrap(CLOUD + RAIN);
    case '10':
      return wrap((night ? MOON_SMALL : SUN_SMALL) + CLOUD + RAIN);
    case '11':
      return wrap(CLOUD + THUNDER);
    case '13':
      return wrap(CLOUD + SNOW);
    case '50':
      return wrap(MIST);
    default:
      return wrap(CLOUD);
  }
}
