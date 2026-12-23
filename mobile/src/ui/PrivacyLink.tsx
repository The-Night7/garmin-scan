import { Linking, Text } from 'react-native';
import { s } from './kit';

const URL = 'https://github.com/The-Night7/garmin-scan/blob/main/PRIVACY.md';

export function PrivacyLink() {
  return (
    <Text accessibilityRole="link" style={s.link} onPress={() => Linking.openURL(URL)}>
      Politique de confidentialité
    </Text>
  );
}
