/**
 * Proxy de tuiles météo OpenWeatherMap.
 *
 * Évite d'exposer la clé API dans les URL de tuiles côté navigateur.
 * Le client appelle : /api/tiles?layer=temp_new&z=6&x=32&y=22
 *
 * Variables d'environnement :
 *   OPENWEATHER_API_KEY (obligatoire, côté serveur)
 */

const UPSTREAM = 'https://tile.openweathermap.org/map';
const ALLOWED_LAYERS = new Set([
  'clouds_new',
  'precipitation_new',
  'pressure_new',
  'wind_new',
  'temp_new',
]);

function parseTile(value, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > max) return null;
  return number;
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).end();
    return;
  }

  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Server API key not configured' });
    return;
  }

  const { layer, z, x, y } = req.query ?? {};
  if (!ALLOWED_LAYERS.has(layer)) {
    res.status(400).json({ error: 'Invalid layer' });
    return;
  }

  const zoom = parseTile(z, 19);
  if (zoom == null) {
    res.status(400).json({ error: 'Invalid zoom' });
    return;
  }

  const limit = 2 ** zoom - 1;
  const tileX = parseTile(x, limit);
  const tileY = parseTile(y, limit);
  if (tileX == null || tileY == null) {
    res.status(400).json({ error: 'Invalid tile coordinates' });
    return;
  }

  try {
    const upstream = await fetch(`${UPSTREAM}/${layer}/${zoom}/${tileX}/${tileY}.png?appid=${apiKey}`);
    if (!upstream.ok) {
      res.status(upstream.status).end();
      return;
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/png');
    res.setHeader(
      'Cache-Control',
      'public, max-age=600, s-maxage=1800, stale-while-revalidate=86400',
    );
    res.status(200).send(buffer);
  } catch {
    res.status(502).end();
  }
}
