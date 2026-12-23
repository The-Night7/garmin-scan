// Chemins publiés dans le README du client officiel : github.com/garmin/connect-personal-api-python
import { addDays } from './dates';

export type Kind =
  | 'summary' | 'summaries' | 'steps' | 'stress' | 'battery' | 'heart' | 'sleep' | 'sleepHistory'
  | 'hrv' | 'hrvTrend' | 'vo2' | 'fitnessAge' | 'spo2' | 'zones' | 'weight' | 'hydration' | 'other';
export type Endpoint = { title: string; help: string; icon: string; kind: Kind; path: string };

const ep = (icon: string, title: string, help: string, kind: Kind, path: string): Endpoint =>
  ({ icon, title, help, kind, path });
const range = (end: string, days: number) => ({ start: addDays(end, -(days - 1)), end });

const summaries = (start: string, end: string) =>
  `/usersummary-service/v2/dailysummaries?startDate=${start}&endDate=${end}`;
const battery = (start: string, end: string) =>
  `/wellness-service/wellness/bodyBattery/reports/daily?startDate=${start}&endDate=${end}`;
const heartRate = (day: string) => `/wellness-service/wellness/dailyHeartRate?date=${day}`;
const stress = (start: string, end: string) => `/usersummary-service/stats/stress/daily/${start}/${end}`;

export const dayEndpoints = (day: string): Endpoint[] => [
  ep('📋', 'Ta journée en bref', 'Les chiffres clés du jour choisi.', 'summary', summaries(day, day)),
  ep('🔋', 'Body Battery', "Ton niveau d'énergie, de 0 à 100.", 'battery', battery(day, day)),
  ep('❤️', 'Fréquence cardiaque', 'Battements par minute au fil de la journée.', 'heart', heartRate(day)),
  ep('😮‍💨', 'Stress', '0–25 repos, 26–50 faible, 51–75 moyen, 76–100 élevé.', 'stress', stress(day, day)),
  ep('🧘', 'Activités bien-être', 'Méditation, respiration et autres.', 'other',
    `/wellnessactivity-service/activity/summary/range/${day}/${day}`),
];

export const trendEndpoints = (day: string, days: number): Endpoint[] => {
  const { start, end } = range(day, days);
  return [
    ep('📈', 'Jour après jour', `Évolution sur ${days} jours.`, 'summaries', summaries(start, end)),
    ep('👟', 'Pas', 'Nombre de pas par jour.', 'steps', `/usersummary-service/stats/steps/daily/${start}/${end}`),
    ep('😮‍💨', 'Stress', 'Stress moyen par jour (0 à 100).', 'stress', stress(start, end)),
    ep('🔋', 'Body Battery', 'Énergie rechargée et dépensée par jour.', 'battery', battery(start, end)),
  ];
};

export const sleepEndpoints = (day: string, days: number): Endpoint[] => {
  const { start, end } = range(day, days);
  return [
    ep('🌙', 'Ta nuit', 'Durée, score et phases de la nuit choisie.', 'sleep', `/sleep-service/sleep/dailySleep?date=${day}`),
    ep('🛌', 'Tes dernières nuits', `Sommeil sur ${days} jours.`, 'sleepHistory',
      `/sleep-service/sleep/dailySleepSummariesByDate?startDate=${start}&endDate=${end}`),
  ];
};

export const heartEndpoints = (day: string, days: number): Endpoint[] => {
  const { start, end } = range(day, days);
  return [
    ep('❤️', 'Fréquence cardiaque', 'Battements par minute au fil de la journée.', 'heart', heartRate(day)),
    ep('💓', 'Variabilité cardiaque (VFC)', 'Plus elle est stable, mieux tu récupères.', 'hrv', `/hrv-service/hrv/${day}`),
    ep('📉', 'Tendance VFC', `Moyenne de nuit sur ${days} jours, en ms.`, 'hrvTrend', `/hrv-service/hrv/daily/${start}/${end}`),
    ep('🫁', 'VO2 max', "Capacité d'endurance : plus c'est haut, mieux c'est.", 'vo2',
      `/metrics-service/metrics/maxmet/daily/${start}/${end}`),
    ep('🎂', 'Âge physique', 'Ton âge selon ta condition.', 'fitnessAge', `/fitnessage-service/fitnessage/v2/${day}`),
    ep('🩸', 'SpO2', "Oxygène dans le sang, en %.", 'spo2', `/wellness-service/wellness/daily/spo2acclimation/${day}`),
    ep('🎯', 'Zones cardiaques', "Seuils de tes zones d'effort.", 'zones', '/biometric-service/heartRateZones/v2'),
  ];
};

export const bodyEndpoints = (day: string, days: number): Endpoint[] => {
  const { start, end } = range(day, days);
  return [
    ep('⚖️', 'Poids', `Pesées sur ${days} jours.`, 'weight', `/weight-service/weight/range/${start}/${end}?includeAll=true`),
    ep('🏁', 'Objectif de poids', 'Ton objectif en cours.', 'other', `/goal-service/goal/user/effective/weightgoal/${start}/${end}`),
    ep('💧', 'Hydratation', 'Eau bue par jour.', 'hydration', `/usersummary-service/stats/hydration/daily/${start}/${end}`),
    ep('🍽️', 'Nutrition du jour', 'Repas enregistrés.', 'other', `/nutrition-service/food/logs/${day}`),
    ep('🗓️', 'Cycle menstruel', 'Résumé du cycle.', 'other', `/periodichealth-service/menstrualcycle/summary/${day}`),
    ep('📅', 'Cycle : détail du jour', 'Jour choisi.', 'other',
      `/periodichealth-service/menstrualcycle/dayview/${day}?todayDate=${day}`),
  ];
};

export const PROFILE = ep('👤', 'Profil Garmin', 'Tes réglages de profil.', 'other', '/userprofile-service/userprofile/settings');
export const ACTIVITY_TYPES = ep('🏷️', "Types d'activité", 'Liste Garmin.', 'other', '/activity-service/activity/activityTypes/simple');
export const activitiesPath = (start: number, limit: number) =>
  `/activitylist-service/activities/search/activities?start=${start}&limit=${limit}`;
