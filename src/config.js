const env = import.meta.env ?? {};
const hasOpenWeather = Boolean(
  env.VITE_OPENWEATHER_API_KEY || env.VITE_WEATHER_API_KEY || env.VITE_WEATHER_PROXY_URL,
);

export const config = {
  apiKey: env.VITE_OPENWEATHER_API_KEY ?? env.VITE_WEATHER_API_KEY ?? '',
  proxyUrl: env.VITE_WEATHER_PROXY_URL ?? '',
  provider: env.VITE_WEATHER_PROVIDER ?? (hasOpenWeather ? 'openweathermap' : 'open-meteo'),
  defaultLang: 'fr',
  cacheTtlMs: 10 * 60 * 1000,
  requestTimeoutMs: 10 * 1000,
};
