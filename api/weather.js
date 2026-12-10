/**
 * Proxy serverless (Vercel) vers OpenWeatherMap.
 *
 * La clé API reste côté serveur dans OPENWEATHER_API_KEY, jamais dans le bundle
 * client. Le client appelle /api/weather?endpoint=weather&q=Paris&lang=fr.
 *
 * Variables d'environnement :
 *   OPENWEATHER_API_KEY (obligatoire, côté serveur)
 */

const OWM_BASE = 'https://api.openweathermap.org/data/2.5';
const ALLOWED_ENDPOINTS = new Set(['weather', 'forecast']);
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

function pruneCache(now) {
  for (const [key, entry] of cache.entries()) {
    if (now - entry.at > CACHE_TTL_MS) cache.delete(key);
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Server API key not configured' });
    return;
  }

  const { endpoint, q, lat, lon, lang } = req.query ?? {};
  if (!ALLOWED_ENDPOINTS.has(endpoint)) {
    res.status(400).json({ error: 'Invalid or missing endpoint' });
    return;
  }

  const safeLang = typeof lang === 'string' ? lang : 'fr';
  const hasCity = typeof q === 'string' && q.trim().length > 0;
  const hasCoords = lat != null && lon != null;

  if (!hasCity && !hasCoords) {
    res.status(400).json({ error: 'Missing location (q or lat/lon)' });
    return;
  }

  const params = new URLSearchParams({
    appid: apiKey,
    units: 'metric',
    lang: safeLang.slice(0, 5),
  });
  if (hasCity) {
    params.set('q', q.trim().slice(0, 100));
  } else {
    params.set('lat', String(lat));
    params.set('lon', String(lon));
  }

  const now = Date.now();
  const cacheKey = `${endpoint}:${hasCity ? `q:${params.get('q')}` : `c:${lat},${lon}`}:${safeLang}`;
  const cached = cache.get(cacheKey);
  if (cached && now - cached.at <= CACHE_TTL_MS) {
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=600');
    res.status(200).json(cached.data);
    return;
  }

  try {
    const upstream = await fetch(`${OWM_BASE}/${endpoint}?${params.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    const data = await upstream.json();

    if (!upstream.ok) {
      res.status(upstream.status).json(data);
      return;
    }

    pruneCache(now);
    cache.set(cacheKey, { at: now, data });

    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=600');
    res.status(200).json(data);
  } catch {
    res.status(502).json({ error: 'Weather service unavailable' });
  }
}
