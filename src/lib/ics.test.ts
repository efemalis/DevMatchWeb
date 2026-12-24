import { expect, it } from "vitest";
import { icsOf } from "./ics";

it("takvim dosyası UTC saat, kaçışlı metin ve 75 baytı aşmayan satırlar yazar", () => {
  const text = icsOf({ id: "a1", at: Date.UTC(2027, 0, 5, 11, 30), title: "Mülakat: Örnek, A.Ş.", detail: "ğ".repeat(80) }, 0);
  expect(text).toContain("DTSTART:20270105T113000Z\r\nDTEND:20270105T123000Z");
  expect(text).toContain("SUMMARY:Mülakat: Örnek\\, A.Ş.");
  expect(text.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  expect(text.replace(/\r\n /g, "")).toContain("ğ".repeat(80));
});
