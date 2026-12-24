import type { CodeSnippet } from "../types";

type Template = Omit<CodeSnippet, "repo">;

/** Örnek kanıt dosyaları. API bağlanınca bunların yerini tarama sonucu alacak. */
const FILES = {
  csproj: {
    path: "src/Api/Api.csproj",
    start: 1,
    hits: [1, 4, 9, 10],
    code: `<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net8.0</TargetFramework>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference Include="MediatR" Version="12.2.0" />
    <PackageReference Include="Microsoft.EntityFrameworkCore" Version="8.0.4" />
  </ItemGroup>
</Project>`,
  },
  controller: {
    path: "src/Api/Controllers/AccountsController.cs",
    start: 8,
    hits: [8, 9, 10, 14],
    code: `[ApiController]
[Authorize(Roles = "Member")]
[Route("api/accounts")]
public class AccountsController(ISender sender) : ControllerBase
{
    // Sahiplik istemciden gelen id'ye değil, token'a dayanır.
    private Guid UserId => Guid.Parse(User.FindFirstValue("sub")!);

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
        => Ok(await sender.Send(new ListAccounts(UserId), ct));
}`,
  },
  cqrs: {
    path: "src/Application/Transfers/CreateTransfer.cs",
    start: 5,
    hits: [5, 8, 9],
    code: `public record CreateTransfer(Guid From, Guid To, decimal Amount)
    : IRequest<Result<Guid>>;

public class CreateTransferHandler(AppDbContext db)
    : IRequestHandler<CreateTransfer, Result<Guid>>
{
    public async Task<Result<Guid>> Handle(CreateTransfer cmd, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(ct);`,
  },
  npgsql: {
    path: "src/Api/Program.cs",
    start: 12,
    hits: [14, 15],
    code: `var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Main")));

builder.Services.AddControllers();`,
  },
  sqlserver: {
    path: "db/migrations/003_stock_movements.sql",
    start: 1,
    hits: [1, 3, 9],
    code: `CREATE TABLE dbo.StockMovements (
    Id         UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
    ProductId  INT NOT NULL REFERENCES dbo.Products(Id),
    Quantity   INT NOT NULL,
    CreatedAt  DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

CREATE INDEX IX_StockMovements_Product
    ON dbo.StockMovements (ProductId, CreatedAt DESC);`,
  },
  docker: {
    path: "Dockerfile",
    start: 1,
    hits: [1, 4, 6],
    code: `FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish src/Api -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:8.0
WORKDIR /app
COPY --from=build /app .
ENTRYPOINT ["dotnet", "Api.dll"]`,
  },
  dockerGo: {
    path: "Dockerfile",
    start: 1,
    hits: [1, 4, 6],
    code: `FROM golang:1.22 AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /ingest ./cmd/ingest

FROM gcr.io/distroless/static
COPY --from=build /ingest /ingest
ENTRYPOINT ["/ingest"]`,
  },
  compose: {
    path: "docker-compose.yml",
    start: 1,
    hits: [2, 3],
    code: `services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    ports:
      - "5432:5432"`,
  },
  redis: {
    path: "src/Infrastructure/DependencyInjection.cs",
    start: 21,
    hits: [21, 22],
    code: `services.AddStackExchangeRedisCache(options =>
    options.Configuration = config["Redis:Connection"]);

services.AddScoped<IWalletCache, WalletCache>();`,
  },
  actions: {
    path: ".github/workflows/ci.yml",
    start: 1,
    hits: [3, 9, 10],
    code: `name: ci
on:
  push: { branches: [main] }
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: dotnet test
      - run: docker build -t api .`,
  },
  react: {
    path: "package.json",
    start: 11,
    hits: [12, 13, 17],
    code: `  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.24.0"
  },
  "devDependencies": {
    "typescript": "^5.5.2",
    "vite": "^5.3.1"
  }`,
  },
  component: {
    path: "src/features/tours/TourList.tsx",
    start: 6,
    hits: [6, 7],
    code: `export function TourList({ artistId }: { artistId: string }) {
  const { data, isPending } = useQuery(toursQuery(artistId));

  if (isPending) return <ListSkeleton rows={6} />;
  return (
    <ul className="divide-y">
      {data.map((tour) => <TourRow key={tour.id} tour={tour} />)}
    </ul>
  );
}`,
  },
  pubspec: {
    path: "pubspec.yaml",
    start: 6,
    hits: [10, 11, 12],
    code: `environment:
  sdk: ">=3.4.0 <4.0.0"

dependencies:
  flutter:
    sdk: flutter
  flutter_riverpod: ^2.5.1
  dio: ^5.4.3`,
  },
  next: {
    path: "package.json",
    start: 8,
    hits: [9],
    code: `  "dependencies": {
    "next": "14.2.4",
    "react": "18.3.1",
    "tailwindcss": "3.4.4"
  }`,
  },
  html: {
    path: "index.html",
    start: 1,
    hits: [4, 9],
    code: `<!doctype html>
<html lang="tr">
<head>
  <link rel="stylesheet" href="style.css">
  <title>Yapılacaklar</title>
</head>
<body>
  <ul id="todos"></ul>
  <script src="app.js"></script>
</body>
</html>`,
  },
  gomod: {
    path: "go.mod",
    start: 1,
    hits: [3, 6, 7],
    code: `module github.com/ornek/ingest

go 1.22

require (
	github.com/jackc/pgx/v5 v5.6.0
	github.com/segmentio/kafka-go v0.4.47
)`,
  },
  k8s: {
    path: "deploy/api.yaml",
    start: 1,
    hits: [1, 2, 6],
    code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ingest-api
spec:
  replicas: 3
  selector:
    matchLabels: { app: ingest-api }`,
  },
  xunit: {
    path: "tests/Api.Tests/TransferTests.cs",
    start: 10,
    hits: [10, 17],
    code: `[Fact]
public async Task Transfer_fails_when_balance_is_low()
{
    var account = await SeedAccount(balance: 50);

    var result = await Send(new CreateTransfer(account.Id, Other, 80));

    Assert.Equal("insufficient_funds", result.Error);
}`,
  },
} satisfies Record<string, Template>;

export type SnippetKey = keyof typeof FILES;

export const snippet = (key: SnippetKey, repo: string): CodeSnippet => ({ repo, ...FILES[key] });
