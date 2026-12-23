// Chemins publiés dans le README du client officiel : github.com/garmin/connect-personal-api-python
import { addDays } from './dates';

export type Endpoint = { title: string; path: string };
const range = (end: string, days: number) => ({ start: addDays(end, -(days - 1)), end });

export const dayEndpoints = (day: string): Endpoint[] => [
  { title: 'Résumé du jour', path: `/usersummary-service/v2/dailysummaries?startDate=${day}&endDate=${day}` },
  { title: 'Body Battery', path: `/wellness-service/wellness/bodyBattery/reports/daily?startDate=${day}&endDate=${day}` },
  { title: 'Fréquence cardiaque', path: `/wellness-service/wellness/dailyHeartRate?date=${day}` },
  { title: 'Stress', path: `/usersummary-service/stats/stress/daily/${day}/${day}` },
  { title: 'Activités bien-être', path: `/wellnessactivity-service/activity/summary/range/${day}/${day}` },
];

export const trendEndpoints = (day: string, days: number): Endpoint[] => {
  const { start, end } = range(day, days);
  return [
    { title: 'Résumés quotidiens', path: `/usersummary-service/v2/dailysummaries?startDate=${start}&endDate=${end}` },
    { title: 'Pas', path: `/usersummary-service/stats/steps/daily/${start}/${end}` },
    { title: 'Stress', path: `/usersummary-service/stats/stress/daily/${start}/${end}` },
    { title: 'Body Battery', path: `/wellness-service/wellness/bodyBattery/reports/daily?startDate=${start}&endDate=${end}` },
  ];
};

export const sleepEndpoints = (day: string, days: number): Endpoint[] => {
  const { start, end } = range(day, days);
  return [
    { title: 'Nuit', path: `/sleep-service/sleep/dailySleep?date=${day}` },
    { title: 'Historique du sommeil', path: `/sleep-service/sleep/dailySleepSummariesByDate?startDate=${start}&endDate=${end}` },
  ];
};

export const heartEndpoints = (day: string, days: number): Endpoint[] => {
  const { start, end } = range(day, days);
  return [
    { title: 'Fréquence cardiaque', path: `/wellness-service/wellness/dailyHeartRate?date=${day}` },
    { title: 'VFC (HRV) de la nuit', path: `/hrv-service/hrv/${day}` },
    { title: 'Tendance VFC', path: `/hrv-service/hrv/daily/${start}/${end}` },
    { title: 'VO2 max', path: `/metrics-service/metrics/maxmet/daily/${start}/${end}` },
    { title: 'Âge physique', path: `/fitnessage-service/fitnessage/v2/${day}` },
    { title: 'SpO2', path: `/wellness-service/wellness/daily/spo2acclimation/${day}` },
    { title: 'Zones cardiaques', path: '/biometric-service/heartRateZones/v2' },
  ];
};

export const bodyEndpoints = (day: string, days: number): Endpoint[] => {
  const { start, end } = range(day, days);
  return [
    { title: 'Poids', path: `/weight-service/weight/range/${start}/${end}?includeAll=true` },
    { title: 'Objectifs de poids', path: `/goal-service/goal/user/effective/weightgoal/${start}/${end}` },
    { title: 'Hydratation', path: `/usersummary-service/stats/hydration/daily/${start}/${end}` },
    { title: 'Nutrition du jour', path: `/nutrition-service/food/logs/${day}` },
    { title: 'Cycle menstruel', path: `/periodichealth-service/menstrualcycle/summary/${day}` },
    { title: 'Cycle : détail du jour', path: `/periodichealth-service/menstrualcycle/dayview/${day}?todayDate=${day}` },
  ];
};

export const PROFILE: Endpoint = { title: 'Profil Garmin', path: '/userprofile-service/userprofile/settings' };
export const ACTIVITY_TYPES: Endpoint = { title: "Types d'activité", path: '/activity-service/activity/activityTypes/simple' };
export const activitiesPath = (start: number, limit: number) =>
  `/activitylist-service/activities/search/activities?start=${start}&limit=${limit}`;
