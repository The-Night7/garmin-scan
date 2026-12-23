import { mapHtml, type Marker } from '@garmin/shared/map';
import { useEffect, useMemo, useRef } from 'react';

export function MapFrame({ markers, track }: { markers?: Marker[]; track?: [number, number][] }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const html = useMemo(() => mapHtml({ markers, track }), [markers, track]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const id = String(JSON.parse(event.data).activity);
      if (/^\d+$/.test(id)) location.hash = `#/activity/${id}`;
    };
    addEventListener('message', onMessage);
    return () => removeEventListener('message', onMessage);
  }, []);

  return <iframe ref={frame} className="map" title="Carte" sandbox="allow-scripts" srcDoc={html} />;
}
