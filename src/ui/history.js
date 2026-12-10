const STORAGE_KEY = 'wd:history';
const MAX_ITEMS = 6;

export function getRecentCities() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string').slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

export function addRecentCity(city) {
  const name = String(city ?? '').trim();
  if (!name) return getRecentCities();

  const list = getRecentCities().filter((item) => item.toLowerCase() !== name.toLowerCase());
  list.unshift(name);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_ITEMS)));
  } catch {
    // stockage indisponible
  }
  return getRecentCities();
}

export function clearRecentCities() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // stockage indisponible
  }
}
