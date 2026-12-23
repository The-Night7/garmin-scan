import { mapHtml, type Marker } from '@garmin/shared/map';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { colors } from './theme';

export function ActivityMap({ markers, track, height = 360 }: { markers?: Marker[]; track?: [number, number][]; height?: number }) {
  // OpenStreetMap exige une provenance (Referer) : « localhost » ne révèle rien.
  const source = useMemo(() => ({ html: mapHtml({ markers, track }), baseUrl: 'https://localhost/' }), [markers, track]);
  return (
    <View style={{ height, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.tile }}>
      <WebView
        source={source}
        originWhitelist={['*']}
        nestedScrollEnabled
        // La carte est une page locale : elle ne doit naviguer nulle part ailleurs.
        onShouldStartLoadWithRequest={(r) => r.url.startsWith('about:') || r.url.startsWith('data:') || r.url === 'https://localhost/'}
        onMessage={(e) => {
          const id = String(JSON.parse(e.nativeEvent.data).activity);
          if (/^\d+$/.test(id)) router.push(`/activity/${id}`);
        }}
      />
    </View>
  );
}
