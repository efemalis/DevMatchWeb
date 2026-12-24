const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");
const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** RFC 5545: satır 75 baytı aşamaz; devamı boşlukla başlar. */
function fold(line: string) {
  const parts: string[] = [];
  let part = "";
  let size = 0;
  for (const ch of line) {
    const bytes = new TextEncoder().encode(ch).length;
    if (size + bytes > 74) {
      parts.push(part);
      part = "";
      size = 0;
    }
    part += ch;
    size += bytes;
  }
  return [...parts, part].join("\r\n ");
}

export interface CalendarEvent {
  id: string;
  at: number;
  title: string;
  detail: string;
}

/** Google, Outlook ve Apple takvimlerinin açtığı dosya. Görüşme süresi bilinmediği için bir saat yazılır. */
export const icsOf = ({ id, at, title, detail }: CalendarEvent, now = Date.now()) =>
  [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DevMatch//Web//TR",
    "BEGIN:VEVENT",
    `UID:${escape(id)}@devmatch`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(at)}`,
    `DTEND:${stamp(at + 3_600_000)}`,
    `SUMMARY:${escape(title)}`,
    `DESCRIPTION:${escape(detail)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");

export function downloadIcs(event: CalendarEvent) {
  const url = URL.createObjectURL(new Blob([icsOf(event)], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "mulakat.ics";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
