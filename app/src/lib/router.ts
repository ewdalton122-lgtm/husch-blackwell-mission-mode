import { useEffect, useState } from 'react';
import { track } from './telemetry';

export type Route = { path: string; parts: string[]; q: URLSearchParams };
function parse(): Route {
  const h = location.hash.replace(/^#/, '') || '/welcome';
  const [path, qs] = h.split('?');
  return { path, parts: path.split('/').filter(Boolean), q: new URLSearchParams(qs || '') };
}
export function go(to: string) {
  if (location.hash.replace(/^#/, '') === to) return;
  location.hash = to;
}
export function useRoute(): Route {
  const [r, setR] = useState(parse());
  useEffect(() => {
    const f = () => { const n = parse(); setR(n); if (n.parts[0] !== 'welcome') sessionStorage.setItem('mm_last', n.path + (n.q.toString() ? '?' + n.q.toString() : '')); track('page_view', { page: n.path }); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f);
  }, []);
  return r;
}
