const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s) => String(s ?? '').replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, '\\n');

/** Download a calendar invite (times in UTC, so each phone shows its own local time). */
export function downloadIcs({ id, title, description, start, end }) {
  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//OurWindow//EN',
    'BEGIN:VEVENT',
    `UID:${id}@ourwindow`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(description)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'ourwindow-date.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
