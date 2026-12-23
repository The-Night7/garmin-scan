import { useState } from 'react';
import { today } from '@garmin/shared/dates';
import { bodyEndpoints } from '@garmin/shared/endpoints';
import { Card, DayPicker, RangePicker, Screen } from '../../ui/kit';

export default function Body() {
  const [day, setDay] = useState(today);
  const [days, setDays] = useState(7);
  return (
    <Screen>
      <DayPicker day={day} onChange={setDay} />
      <RangePicker days={days} onChange={setDays} />
      {bodyEndpoints(day, days).map((e) => <Card key={e.title} {...e} />)}
    </Screen>
  );
}
