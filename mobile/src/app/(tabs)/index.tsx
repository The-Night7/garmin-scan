import { useState } from 'react';
import { today } from '@garmin/shared/dates';
import { dayEndpoints } from '@garmin/shared/endpoints';
import { Brief } from '../../ui/BodyMap';
import { Card, DayPicker, Screen } from '../../ui/kit';

export default function Today() {
  const [day, setDay] = useState(today);
  return (
    <Screen>
      <DayPicker day={day} onChange={setDay} />
      <Brief day={day} />
      {dayEndpoints(day).map((e) => <Card key={e.title} {...e} />)}
    </Screen>
  );
}
