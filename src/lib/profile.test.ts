import { describe, expect, it } from "vitest";
import { API, repo, snapshot } from "../test/fixtures";
import { matchCriteria } from "./match";
import { activityScore, archSignals, buildProfile, findEvidence } from "./profile";
import { findSkill, isVendored, pickFiles } from "./skills";

const NOW = Date.UTC(2026, 11, 24);
const evidence = (skill: string, ...repos: Parameters<typeof snapshot>) => findEvidence(findSkill(skill)!, snapshot(...repos));

describe("dosyadan kanıt", () => {
  it("bağımlılık satırını doğrudan kanıt sayar ve satır numarasını verir", () => {
    const found = evidence("CQRS", API);
    expect(found.status).toBe("verified");
    expect(found.snippets[0]).toMatchObject({ repo: "shop-api", path: "src/Api/Api.csproj", hits: [6] });
    expect(found.snippets[0].url).toBe("https://github.com/ornek/shop-api/blob/main/src/Api/Api.csproj#L6");
  });
  it("yalnızca compose dosyasında geçen Docker ve Redis kısmi kalır", () => {
    expect(evidence("Docker", API).status).toBe("partial");
    expect(evidence("Redis", API).status).toBe("partial");
  });
  it("karşılığı olmayanı eksik sayar", () => expect(evidence("Kubernetes", API)).toEqual({ status: "missing", snippets: [], repos: [] }));
  it("README'yi, yorum satırını ve benzer paket adını kanıt saymaz", () => {
    const r = repo("x", { "README.md": "FROM node\nflask", "requirements.txt": "# flask\nflask-cors==4.0", "package.json": `{ "name": "react", "dependencies": { "react-icons": "^5.0.0" } }` });
    for (const s of ["Docker", "Flask", "React"]) expect(evidence(s, r).status).toBe("missing");
  });
  it("parçada şifre değerini göstermez", () => {
    expect(evidence("Redis", API).snippets[0].code).not.toContain("cok-gizli");
  });
  it("bir dil için en az üç kaynak dosya ister", () => {
    const py = (n: number) => repo("p", Object.fromEntries(Array.from({ length: n }, (_, i) => [`a${i}.py`, "print()"])));
    expect(evidence("Python", py(2)).status).toBe("partial");
    expect(evidence("Python", py(3)).status).toBe("verified");
  });
});

describe("profil", () => {
  const cv = [
    { text: ".NET ve Kubernetes ile servis", skills: [".NET", "Kubernetes"] },
    { text: "Kapalı kaynak Kafka hattı", skills: ["Kafka"], closed: true },
    { text: "GraphQL", skills: ["GraphQL"] },
    { text: "Ekibe liderlik ettim", skills: [] },
  ];
  const me = buildProfile(snapshot(API), cv, NOW);

  it("dört durumu ayırır", () => expect(me.claims.map((c) => c.status)).toEqual(["partial", "unverifiable", "missing", "unverifiable"]));
  it("birleşik iddiada her teknolojiyi kendi durumuyla puanlar", () => {
    expect(matchCriteria(me, ["ASP.NET Core", "k8s"]).map((c) => c.status)).toEqual(["verified", "missing"]);
  });
  it("CV'de olmayıp kodda görüleni ayrı listeler ve ilana sayar", () => {
    expect(me.extra!.map((c) => c.text)).toContain("CQRS");
    expect(matchCriteria(me, ["PostgreSQL"])[0].status).toBe("verified");
  });
  it("CV yoksa koddakileri asıl liste yapar", () => {
    const bare = buildProfile(snapshot(API), [], NOW);
    expect(bare.extra).toEqual([]);
    expect(bare.claims.map((c) => c.text)).toContain("C#");
  });
  it("aynı girdiye her zaman aynı sonucu verir", () => expect(buildProfile(snapshot(API), cv, NOW)).toEqual(me));
});

it("Flutter şablonunun hazır testini test saymaz", () => {
  expect(archSignals([repo("m", { "pubspec.yaml": "", "test/widget_test.dart": "" })])).toEqual(["manifest"]);
  expect(archSignals([repo("m", { "pubspec.yaml": "", "test/cart_test.dart": "" })])).toContain("tests");
});

it("aktifliği tazelik ve commit sayısından hesaplar", () => {
  expect(activityScore(2, 400)).toBe(100);
  expect(activityScore(60, 40)).toBe(35);
  expect(activityScore(400, 0)).toBe(0);
});

it("okunacak dosyaları seçerken bağımlılık klasörlerini ve .env'i atlar", () => {
  expect(pickFiles(["node_modules/a/package.json", ".env", "README.md", "web/package.json", "package.json", "src/bin/Debug/x.csproj"])).toEqual(["package.json", "web/package.json"]);
});

it("Flutter'ın kendi yazdığı dosyalar Swift, Kotlin veya C++ kanıtı sayılmaz", () => {
  const made = [
    "m/android/app/build.gradle.kts", "m/android/settings.gradle.kts", "m/android/app/src/main/kotlin/com/example/m/MainActivity.kt", "ios/Runner/AppDelegate.swift",
    "ios/RunnerTests/RunnerTests.swift", "macos/Flutter/GeneratedPluginRegistrant.swift", "windows/runner/main.cpp", "linux/CMakeLists.txt",
  ];
  expect(made.filter((p) => !isVendored(p))).toEqual([]);
  const own = ["ios/Runner/Odeme.swift", "android/app/src/main/kotlin/com/example/m/Kamera.kt", "app/src/main/java/com/ornek/MainActivity.java", "src/main.cpp", "build.gradle.kts"];
  expect(own.filter(isVendored)).toEqual([]);
});

describe("katkı payı", () => {
  const py = (name: string, authors?: { own: number; others: number; unknown: number }) => repo(name, { "requirements.txt": "flask==3.0", "a.py": "x", "b.py": "x", "c.py": "x", "tests/test_a.py": "x" }, { language: "Python", authors });

  it("neredeyse tamamı başkasının olan repo tam kanıt sayılmaz", () => {
    const r = py("kopya", { own: 1, others: 99, unknown: 0 });
    expect(evidence("Flask", r).status).toBe("partial");
    expect(evidence("Python", r).status).toBe("partial");
    expect(buildProfile(snapshot(r), [], NOW).archScore).toBe(0);
  });
  it("ekip projesi, sahibi belirsiz commit ve bilinmeyen pay ceza almaz", () => {
    for (const a of [{ own: 20, others: 80, unknown: 0 }, { own: 0, others: 2, unknown: 60 }, undefined]) expect(evidence("Flask", py("ekip", a)).status).toBe("verified");
  });
  it("kişinin kendi reposu varsa kanıt oradan gösterilir", () => {
    const found = evidence("Python", py("kopya", { own: 0, others: 50, unknown: 0 }), py("benim", { own: 9, others: 0, unknown: 0 }));
    expect(found).toMatchObject({ status: "verified", repos: ["benim"] });
    expect(found.snippets[0].repo).toBe("benim");
  });
});
