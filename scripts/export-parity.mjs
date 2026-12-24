/**
 * DevMatch.Api.Tests için örnek taramaları ve bu projenin onlara verdiği
 * sonucu yazar. API testi, C# tarafının aynı sonucu verdiğini denetler.
 *   npm run export-parity -- <hedef klasör> [ad=yerel git reposu ...]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createServer } from "vite";

const [target = "../DevMatch/DevMatch.Api.Tests/Fixtures", ...locals] = process.argv.slice(2);
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
const { buildProfile } = await vite.ssrLoadModule("/src/lib/profile.ts");
const { hasExt } = await vite.ssrLoadModule("/src/lib/github.ts");
const { pickFiles, isVendored, SKILLS } = await vite.ssrLoadModule("/src/lib/skills.ts");
const { matchJob } = await vite.ssrLoadModule("/src/lib/match.ts");

const NOW = Date.UTC(2026, 11, 24, 9);
const DAY = 86_400_000;
const depth = (p) => p.split("/").length;

function toRepo(name, language, commits, created, pushed, files, description = "") {
  return {
    name, branch: "main", language, description, commits,
    createdAt: NOW - created * DAY, pushedAt: NOW - pushed * DAY,
    paths: Object.keys(files).filter((p) => !isVendored(p)),
    files: Object.entries(files).filter(([, text]) => text !== null).map(([path, text]) => ({ path, text }))
      .sort((a, b) => depth(a.path) - depth(b.path) || a.path.localeCompare(b.path, "en")),
  };
}

/** Diskteki bir git reposunu GitHub'dan gelmiş gibi okur. */
function fromDisk(name, dir) {
  const git = (...args) => execFileSync("git", ["-C", dir, "-c", "core.quotepath=off", ...args], { encoding: "utf8", maxBuffer: 1 << 28 }).trim().split("\n");
  const paths = git("ls-files");
  const source = SKILLS.filter((s) => s.ext).flatMap((s) => paths.filter((p) => hasExt(p, s.ext)).slice(0, 1));
  const wanted = new Set([...pickFiles(paths), ...source]);
  return toRepo(name, "C#", 37, 400, 3, Object.fromEntries(paths.map((p) => [p, wanted.has(p) ? readFileSync(join(dir, p), "utf8") : null])));
}

const deps = (...names) => JSON.stringify({ name: "react", dependencies: Object.fromEntries(names.map((n) => [n, "^1.2.3"])) }, null, 2);
const packages = (...ids) => `<Project Sdk="Microsoft.NET.Sdk.Web">\r\n  <PropertyGroup>\r\n    <TargetFramework>net8.0</TargetFramework>\r\n  </PropertyGroup>\r\n  <ItemGroup>\r\n${ids.map((i) => `    <PackageReference Include="${i}" Version="8.0.1" />`).join("\r\n")}\r\n  </ItemGroup>\r\n</Project>\r\n`;

const wide = [
  toRepo("servis", "C#", 214, 700, 2, {
    "src/Api/Api.csproj": packages("Microsoft.EntityFrameworkCore.SqlServer", "MediatR", "StackExchange.Redis", "Confluent.Kafka", "Microsoft.AspNetCore.Authentication.JwtBearer", "MongoDB.Driver"),
    "src/Domain/Domain.csproj": packages("Npgsql.EntityFrameworkCore.PostgreSQL"),
    "tests/Api.Tests/Api.Tests.csproj": packages("xunit"),
    "src/Api/Program.cs": "// giriş noktası\nvar builder = WebApplication.CreateBuilder(args);\nvar apiKey = \"cok-gizli\";\nstring ConnectionString = \"Server=.;Password=1\";\n\n\n",
    "src/Api/İlanController.cs": null,
    "src/Api/Migrations/001_Init.cs": null,
    "Dockerfile": "# yorum\nFROM mcr.microsoft.com/dotnet/aspnet:8.0\nENV API_TOKEN=abc123\nCOPY . .\n",
    "docker-compose.yml": "services:\n  db:\n    image: \"postgres:16\"\n    environment:\n      POSTGRES_PASSWORD: gizli\n  mq:\n    image: rabbitmq:3\n  cache:\n    image: docker.io/library/redis:7\n",
    ".github/workflows/ci.yml": "name: ci\njobs:\n  build:\n    steps:\n      - uses: actions/checkout@v4\n      - run: dotnet test\n",
    "db/001_tablolar.sql": "-- CREATE TABLE eski\nCREATE TABLE Ilanlar (Id int);\ncreate index IX on Ilanlar(Id);\nSELECT 1",
    "deploy/api.yaml": "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: api\n",
    "infra/main.tf": "provider \"aws\" {\n  secret_key = \"x\"\n}\nresource \"azurerm_resource_group\" \"rg\" {}\n",
    "README.md": "flask, FROM node, react-native",
  }, "Türkçe açıklama"),
  toRepo("vitrin", "TypeScript", 91, 300, 40, {
    "package.json": deps("next", "react", "tailwindcss", "@reduxjs/toolkit", "@apollo/client", "react-icons", "pg", "vitest", "@aws-sdk/client-s3"),
    "tsconfig.json": "{ \"compilerOptions\": {} }",
    "app/(auth)/giriş/page.tsx": "export default function Page() {\n  const token = 'abc'\n  return null\n}\n",
    "app/[id]/page.tsx": null, "app/layout.tsx": null, "app/a b/page.tsx": null,
    "src/components/x.tsx": null, "src/lib/y.ts": null, "src/hooks/z.ts": null, "src/pages/q.ts": null,
    "public/index.html": "<!-- yorum -->\n<html></html>\n",
    "node_modules/express/package.json": deps("express"),
  }),
  toRepo("sunucu", "JavaScript", 12, 90, 89, {
    "package.json": deps("express", "mongoose", "ioredis", "jsonwebtoken", "socket.io").replace("^1.2.3", "workspace:*"),
    "Dockerfile": "FROM node:20-alpine\nRUN npm ci\n",
    "index.js": "const x = require('express')\n// password: gizli değil\n",
    "schema.graphql": "type Query { a: Int }\n",
  }),
  toRepo("mobil", "Dart", 60, 500, 120, {
    "pubspec.yaml": "name: mobil\nenvironment:\n  sdk: ^3.5.0\ndependencies:\n  flutter:\n    sdk: flutter\n  sqflite: ^2.3.0\n  firebase_core: ^3.0.0\ndev_dependencies:\n  flutter_test:\n    sdk: flutter\n",
    "lib/main.dart": "import 'package:flutter/material.dart';\nvoid main() {}\n", "lib/a.dart": null, "lib/b.dart": null,
    "test/widget_test.dart": null,
  }),
  toRepo("analiz", "Python", 4, 1200, 200, {
    "requirements.txt": "# django\nDjango>=5.0\nflask-cors==4\npandas\nscikit-learn[alldeps]\ntorch ; python_version > '3.9'\npsycopg2-binary\nboto3\n",
    "a.py": "SECRET_KEY = 'x'\nprint('ı İ i I')\n", "b.py": null,
    "notebooks/x.ipynb": null,
  }),
  toRepo("arac", "Go", 0, 20, 10, {
    "go.mod": "module x\n\nrequire (\n\tgithub.com/segmentio/kafka-go v0.4\n\tgithub.com/jackc/pgx/v5 v5.5\n\tgithub.com/golang-jwt/jwt/v5 v5\n)\n",
    "cmd/main.go": "package main\n", "internal/a/a.go": null, "internal/b/b_test.go": null,
  }),
  toRepo("eski", "Java", 0, 2000, 900, {
    "pom.xml": "<project>\n  <parent><groupId>org.springframework.boot</groupId></parent>\n  <artifactId>mysql-connector-j</artifactId>\n  <artifactId>junit-jupiter</artifactId>\n</project>\n",
    "src/main/java/App.java": `class App {\n  String uzun = "${"a".repeat(260)}";\n}\n`,
  }),
  toRepo("sablon", "HTML", 3, 50, 50, { "index.html": "<html></html>", "stil.css": "a{}", "oyun/ProjectSettings/ProjectVersion.txt": "m_EditorVersion: 6000.0.1f1", "CMakeLists.txt": "project(x)", "a.cpp": "#include <x>\nint main(){}", "Cargo.toml": "[package]", "composer.json": "{ \"require\": { \"laravel/framework\": \"^11\" } }", "Gemfile": "gem 'rails'" }),
];

const cv = [
  { text: "ASP.NET Core ile JWT korumalı servis", skills: ["C#", ".NET", "JWT"] },
  { text: "Kubernetes ve GraphQL", skills: ["Kubernetes", "GraphQL"] },
  { text: "Kapalı kaynak Swift uygulaması", skills: ["Swift"], closed: true },
  { text: "Elixir yok, Angular var", skills: ["Angular"] },
  { text: "5 kişilik ekibe liderlik ettim", skills: [] },
];
const jobs = [
  { stack: ["asp.net core", "K8s", "Elixir"], weights: { lang: 45, arch: 30, act: 25 } },
  { stack: ["React", "typescript", "sql server", "Swift"], weights: { lang: 60, arch: 20, act: 20 } },
  { stack: [], weights: { lang: 0, arch: 0, act: 0 } },
];

const cases = [
  ["genis", wide], ["genis-cv", wide, cv], ["tek", wide.slice(1, 2), cv], ["python", wide.slice(4, 5)],
  ["paylar", wide.map((r, i) => ({ ...r, authors: [{ own: 200, others: 9, unknown: 5 }, { own: 3, others: 97, unknown: 0 }, undefined, { own: 0, others: 9, unknown: 1 }, { own: 1, others: 8, unknown: 1 }][i] })), cv],
  ["baskasinin", wide.slice(0, 1).map((r) => ({ ...r, authors: { own: 0, others: 50, unknown: 0 } }))],
  ...locals.flatMap((arg) => {
    const [name, dir] = arg.split("=");
    const repo = fromDisk(name, resolve(dir));
    return [[name, [repo]], [`${name}-cv`, [repo], cv]];
  }),
];
mkdirSync(resolve(target), { recursive: true });
for (const [name, repos, claims = []] of cases) {
  const snapshot = { login: "ornek", name: "Örnek Kişi", bio: "", location: "İzmir", eligible: repos.length, repos };
  const report = buildProfile(snapshot, claims, NOW);
  const data = { now: NOW, snapshot, claims, picks: repos.map((r) => pickFiles(r.paths)), report, jobs: jobs.map((j) => ({ ...j, score: matchJob(report, j).score })) };
  writeFileSync(join(resolve(target), `${name}.json`), `${JSON.stringify(data, null, 1)}\n`);
  console.log(`${name}: ${report.claims.length} iddia, ${report.extra.length} ek, mimari ${report.archScore}, aktiflik ${report.actScore}`);
}
await vite.close();
