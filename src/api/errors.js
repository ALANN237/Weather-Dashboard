/**
 * Erreur métier partagée par les fournisseurs météo.
 * `code` est utilisé par l'UI pour choisir le message localisé.
 */
export class WeatherError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'WeatherError';
    this.code = code;
  }
}
