import { t } from '../i18n.js';

const STORAGE_KEY = 'wd:theme';

const ICONS = {
  light:
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.8"/>' +
    '<path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
    '</svg>',
  dark:
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M20 14.5A8 8 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
    '</svg>',
};

function safeGet() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function safeSet(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // stockage indisponible : on garde uniquement l'état en mémoire
  }
}

export function getTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function updateThemeButton(theme = getTheme()) {
  const button = document.getElementById('themeBtn');
  const icon = document.getElementById('themeIcon');
  if (!button) return;

  const nextTheme = theme === 'dark' ? 'light' : 'dark';
  button.setAttribute('aria-pressed', String(theme === 'dark'));
  button.setAttribute('aria-label', nextTheme === 'dark' ? t('theme.toDark') : t('theme.toLight'));
  button.title = button.getAttribute('aria-label');
  if (icon) icon.innerHTML = theme === 'dark' ? ICONS.dark : ICONS.light;
}

export function applyTheme(theme) {
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  const preferred = theme ?? safeGet() ?? (prefersDark ? 'dark' : 'light');
  const next = preferred === 'dark' ? 'dark' : 'light';

  document.documentElement.dataset.theme = next;
  safeSet(next);
  updateThemeButton(next);
  return next;
}

export function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark';
  return applyTheme(next);
}
