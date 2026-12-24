import type { RepoFacts, Snapshot } from "../lib/github";

export const repo = (name: string, files: Record<string, string>, extra: Partial<RepoFacts> = {}): RepoFacts => ({
  name,
  branch: "main",
  language: "C#",
  description: "",
  createdAt: Date.UTC(2024, 2, 5),
  pushedAt: Date.UTC(2026, 11, 20),
  commits: 40,
  paths: Object.keys(files),
  files: Object.entries(files).map(([path, text]) => ({ path, text })),
  ...extra,
});

export const snapshot = (...repos: RepoFacts[]): Snapshot => ({ login: "ornek", name: "Örnek Kişi", bio: "", location: "", eligible: repos.length, repos });

export const API = repo("shop-api", {
  "src/Api/Api.csproj": `<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="MediatR" Version="12.2.0" />
    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="8.0.4" />
  </ItemGroup>
</Project>`,
  "docker-compose.yml": `services:
  cache:
    image: redis:7
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: cok-gizli`,
});
