const BASE = import.meta.env.BASE_URL;
export function Icon({ n, cls = '', title }: { n: string; cls?: string; title?: string }) {
  return (<svg className={`mm-ic ${cls}`} aria-hidden={!title} role={title ? 'img' : undefined}>
    {title && <title>{title}</title>}<use href={`${BASE}icons.svg#u-${n}`} /></svg>);
}
const STD: Record<string, string> = { account: '#7f8de1', contact: '#a094ed', opportunity: '#fcb95b', lead: '#f88962', report: '#2ecbbe', dashboard: '#ef6e64', user: '#34becd', setup: '#0176d3', home: '#7f8de1', record: '#5867e8' };
export function Std({ n, size = 28 }: { n: string; size?: number }) {
  return (<span className="mm-std" style={{ background: STD[n] || '#5867e8', width: size, height: size }}>
    <svg style={{ width: size - 6, height: size - 6, fill: '#fff' }} aria-hidden><use href={`${BASE}icons.svg#s-${n}`} /></svg></span>);
}
