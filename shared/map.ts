// Page de carte autonome (Leaflet), affichée dans une iframe (web) ou une WebView (mobile).
import { LEAFLET_CSS, LEAFLET_JS } from './leaflet';

export type Marker = { id: string; lat: number; lon: number; title: string; sub: string; color: string };

// Les noms d'activités sont du texte libre : « < » est échappé pour ne jamais sortir du script.
const safe = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

export function mapHtml({ markers = [], track = [] }: { markers?: Marker[]; track?: [number, number][] }): string {
  return `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>${LEAFLET_CSS}
html,body,#m{margin:0;height:100%;background:#0b0f14;font-family:system-ui,sans-serif}
.pop b{display:block;margin-bottom:2px}.pop button{margin-top:6px;border:0;border-radius:6px;padding:6px 10px;background:#3fb6ff;font-weight:700}
</style></head><body><div id="m"></div><script>${LEAFLET_JS}</script><script>
var markers=${safe(markers)},track=${safe(track)};
var map=L.map('m',{preferCanvas:true});
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',attribution:'© OpenStreetMap'}).addTo(map);
var bounds=[];
function send(id){var m=JSON.stringify({activity:id});if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(m);else parent.postMessage(m,'*')}
markers.forEach(function(k){
  var box=document.createElement('div');box.className='pop';
  var t=document.createElement('b');t.textContent=k.title;var s=document.createElement('div');s.textContent=k.sub;
  var b=document.createElement('button');b.textContent='Ouvrir';b.onclick=function(){send(k.id)};
  box.append(t,s,b);
  L.circleMarker([k.lat,k.lon],{radius:8,color:'#0b0f14',weight:2,fillColor:k.color,fillOpacity:.95}).bindPopup(box).addTo(map);
  bounds.push([k.lat,k.lon]);
});
if(track.length){
  L.polyline(track,{color:'#e11d48',weight:4}).addTo(map);
  [[track[0],'#22c55e'],[track[track.length-1],'#111827']].forEach(function(p){L.circleMarker(p[0],{radius:7,color:'#fff',weight:2,fillColor:p[1],fillOpacity:1}).addTo(map)});
  bounds=track;
}
if(bounds.length)map.fitBounds(bounds,{padding:[30,30],maxZoom:15});else map.setView([46.6,2.4],5);
</script></body></html>`;
}
