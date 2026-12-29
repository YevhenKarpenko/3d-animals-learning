// Days are counted in German time, whatever clock the server has.
const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
export function berlin(t = Date.now()) { const p = Object.fromEntries(parts.formatToParts(new Date(t)).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour }; }
export const shift = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const span = (from, to) => { const l = []; for (let d = from; d <= to && l.length < 1000; d = shift(d, 1)) l.push(d); return l; };
