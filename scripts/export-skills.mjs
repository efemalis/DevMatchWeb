/**
 * Teknoloji sözlüğünü DevMatch.Api'nin okuduğu JSON'a yazar. Sözlük tek yerde
 * (src/lib/skills.ts) durur; değiştirince yeniden çalıştır:
 *   npm run export-skills -- <DevMatch.Api klasörü>
 */
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { CI, COMPOSE, DOCKERFILE, PICKS, SKILLS, VENDORED } from "../src/lib/skills.ts";

/** JS kalıbını .NET'te aynı eşleşmeyi verecek hale çevirir: \d ve \w yalnızca ASCII, $ yalnızca metin sonu. */
function toNet({ source, flags }) {
  let out = "";
  let inClass = false;
  for (let i = 0; i < source.length; i++) {
    const two = source.slice(i, i + 2);
    if (two === "\\d") out += inClass ? "0-9" : "[0-9]";
    else if (two === "\\w") out += inClass ? "a-zA-Z0-9_" : "[a-zA-Z0-9_]";
    else if (source[i] === "\\") out += two;
    else {
      if (source[i] === "[") inClass = true;
      if (source[i] === "]") inClass = false;
      out += source[i] === "$" && !inClass ? "\\z" : source[i];
      continue;
    }
    i++;
  }
  return { re: out, i: flags.includes("i") || undefined };
}

const order = SKILLS.map((s) => s.name).sort((a, b) => a.localeCompare(b, "en"));
const data = {
  skills: SKILLS.map(({ name, aliases, ext, rules }) => ({
    name,
    order: order.indexOf(name),
    aliases,
    ext,
    rules: rules.map((r) => ({ file: toNet(r.file), line: r.line && toNet(r.line), weak: r.weak })),
  })),
  picks: PICKS.map(([file, max]) => ({ file: toNet(file), max })),
  vendored: toNet(VENDORED),
  ci: toNet(CI),
  dockerfile: toNet(DOCKERFILE),
  compose: toNet(COMPOSE),
};

const target = join(resolve(process.argv[2] ?? "../DevMatch/DevMatch.Api"), "Services/Evidence/skills.json");
writeFileSync(target, `${JSON.stringify(data, null, 1)}\n`);
console.log(`${SKILLS.length} teknoloji yazıldı: ${target}`);
