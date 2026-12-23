import { useState } from 'react';
import { today } from '@garmin/shared/dates';
import { Text } from 'react-native';
import { BodyMap } from '../../ui/BodyMap';
import { DayPicker, RangePicker, Screen, s } from '../../ui/kit';

export default function Body() {
  const [day, setDay] = useState(today);
  const [days, setDays] = useState(7);
  return (
    <Screen>
      <DayPicker day={day} onChange={setDay} />
      <RangePicker days={days} onChange={setDays} />
      <Text style={[s.status, { textAlign: 'center' }]}>Touche une étiquette pour voir le détail.</Text>
      <BodyMap day={day} days={days} />
    </Screen>
  );
}
