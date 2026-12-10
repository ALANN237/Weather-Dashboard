import { getLang, t } from '../i18n.js';
import { formatCityClock, formatCityDateTime } from '../utils/datetime.js';
import { getWeatherIcon } from '../utils/weatherIcons.js';

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

export function renderCurrent(model) {
  if (!model?.city || !model?.current) return;

  const { city, current } = model;
  const place = city.country ? `${city.name}, ${city.country}` : city.name;

  setText('placeName', place);
  setText('localTime', formatCityDateTime(current.dt, city.timezone, getLang()));

  const icon = document.getElementById('weatherIcon');
  if (icon) icon.innerHTML = getWeatherIcon(current.icon);

  setText('tempValue', String(Math.round(current.temp)));
  setText('condition', current.description || '—');
  setText('feelsLike', `${t('metrics.feelsLike')} ${Math.round(current.feelsLike)} °C`);
  setText('humidity', current.humidity != null ? `${current.humidity} %` : '—');
  setText('wind', `${current.wind_kmh} ${t('units.kmh')}`);
  setText('pressure', current.pressure != null ? `${current.pressure} ${t('units.hpa')}` : '—');
  setText('visibility', current.visibility_km != null ? `${current.visibility_km} ${t('units.km')}` : '—');
  setText('sunrise', formatCityClock(current.sunrise, city.timezone, getLang()));
  setText('sunset', formatCityClock(current.sunset, city.timezone, getLang()));

  const section = document.getElementById('weatherSection');
  if (section) section.hidden = false;
}
