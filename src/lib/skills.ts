/**
 * Teknoloji sözlüğü: bir teknolojinin CV'de nasıl geçtiğini ve hangi proje
 * dosyasının onu kanıtladığını söyler. Tarama tamamen bu kurallara dayanır;
 * aynı dosyalar her zaman aynı sonucu verir. README hiçbir kuralda yer almaz.
 */
export interface Rule {
  file: RegExp;
  /** Yoksa dosyanın varlığı yeter. */
  line?: RegExp;
  /** Dolaylı iz: tek başına "Kısmen doğrulandı" sayılır. */
  weak?: boolean;
}

export interface Skill {
  name: string;
  cv: RegExp;
  /** İlanda serbest yazılabilecek diğer adlar (küçük harf). */
  aliases?: string[];
  /** Kaynak dosya uzantıları; yalnızca diller için. */
  ext?: string[];
  rules: Rule[];
  /** Geliştiriciye gösterilen, kanıt sayılacak dosya. */
  proof: string;
}

const PKG = /(^|\/)package\.json$/;
const PROJ = /\.(cs|fs|vb)proj$|(^|\/)Directory\.(Packages|Build)\.props$/i;
const PUB = /(^|\/)pubspec\.yaml$/;
const PY = /(^|\/)(requirements[\w.-]*\.txt|pyproject\.toml|Pipfile|setup\.py)$/;
const GO = /(^|\/)go\.mod$/;
const JVM = /(^|\/)(pom\.xml|build\.gradle(\.kts)?|libs\.versions\.toml)$/;
const GEM = /(^|\/)Gemfile$|\.gemspec$/;
const PHP = /(^|\/)composer\.json$/;
const RUST = /(^|\/)Cargo\.toml$/;
export const DOCKERFILE = /(^|\/)([\w-]+\.)?Dockerfile(\.[\w-]+)?$/i;
export const COMPOSE = /(^|\/)(docker-)?compose([.-][\w.-]+)?\.ya?ml$/;
export const CI = /^\.github\/workflows\/[^/]+\.ya?ml$|^\.gitlab-ci\.yml$|^azure-pipelines\.yml$|^Jenkinsfile$/;
/** Test kodu yazılmış dosya; Flutter şablonunun hazır testi sayılmaz. */
const TEST_FILE = /(?<!(^|\/)widget)_tests?\.(go|dart|py|rs|rb|exs|cpp|cc)$|(^|\/)tests\/[^/]+\.rs$|(^|\/)__tests__\/.+\.[cm]?[jt]sx?$|(^|\/)test_[^/]+\.py$|\.(test|spec)\.[cm]?[jt]sx?$|(Test|Tests|Spec)\.(cs|java|kt|swift|php)$|_spec\.rb$/;
const SQL = /\.sql$/i;
const YAML = /\.ya?ml$/;
const TF = /\.tf$/;

const VERSION = String.raw`\s*:\s*"(?:[\^~<>=*\dvx]|latest|next|workspace:|npm:|file:|git|http)`;
const npm = (names: string): Rule => ({ file: PKG, line: new RegExp(`"(?:${names})"${VERSION}`) });
const nuget = (ids: string): Rule => ({ file: PROJ, line: new RegExp(`<Package(?:Reference|Version)\\s[^>]*(?:Include|Update)="(?:${ids})`, "i") });
const pub = (names: string): Rule => ({ file: PUB, line: new RegExp(`^\\s+(?:${names})\\s*:`) });
const py = (names: string): Rule => ({ file: PY, line: new RegExp(`(?:^|["'])\\s*(?:${names})(?=[\\s=<>~!\\[;,"']|$)`, "i") });
/** Başka bir paketin getirdiği ("// indirect") bağımlılık kişinin kullandığı teknoloji değildir. */
const go = (path: string): Rule => ({ file: GO, line: new RegExp(`^(?!.*//\\s*indirect).*(?:${path})`) });
const jvm = (id: string): Rule => ({ file: JVM, line: new RegExp(id) });
/** Servisin kendisi docker-compose'da veya testler için iş akışında çalıştırılıyor. */
const image = (name: string): Rule => ({ file: new RegExp(`${COMPOSE.source}|${CI.source}`), line: new RegExp(`image:\\s*["']?(?:[\\w.-]+/)*(?:${name})\\b`), weak: true });
const gem = (names: string): Rule => ({ file: GEM, line: new RegExp(`^\\s*(?:gem|\\w+\\.add_(?:runtime_|development_)?dependency)[\\s(]+["'](?:${names})["']`) });
const composer = (names: string): Rule => ({ file: PHP, line: new RegExp(`"(?:${names})"\\s*:`) });
const cargo = (names: string): Rule => ({ file: RUST, line: new RegExp(`^(?:${names})\\s*=`) });
/** Rust'ta sürücü çoğu zaman diesel veya sqlx'in özelliği olarak açılır. */
const cargoDb = (db: string): Rule => ({ file: RUST, line: new RegExp(`^(?:diesel|sqlx|sea-orm)\\s*=.*"(?:sqlx-)?(?:${db})"|"(?:diesel|sqlx|sea-orm)/(?:sqlx-)?(?:${db})"`) });
const spm = (names: string): Rule => ({ file: /(^|\/)Package\.swift$/, line: new RegExp(`url:\\s*"[^"]*(?:${names})`) });
const prisma = (provider: string): Rule => ({ file: /\.prisma$/, line: new RegExp(`^\\s*provider\\s*=\\s*"${provider}"`) });
const weak = (r: Rule): Rule => ({ ...r, weak: true });

/** Türkçe harfleri de sınır sayar: "Reactive" veya "NoSQL" yanlış eşleşmez. */
const word = (source: string, flags = "iu") => new RegExp(`(?<![\\p{L}\\d])(?:${source})(?![\\p{L}\\d+#])`, flags);

export const SKILLS: Skill[] = [
  // .NET
  { name: "C#", cv: word("C#|C Sharp|CSharp"), ext: ["cs"], rules: [{ file: /\.csproj$/i }], proof: ".csproj" },
  {
    name: ".NET", cv: /(?<![\p{L}\d])(?:ASP\.NET|\.NET|dotnet)(?![\p{L}])/iu, aliases: ["asp.net core", "asp.net", "dotnet", ".net core"],
    rules: [{ file: PROJ, line: /<TargetFrameworks?>|Sdk="Microsoft\.NET/ }, weak({ file: DOCKERFILE, line: /mcr\.microsoft\.com\/dotnet/ })], proof: ".csproj",
  },
  { name: "Entity Framework", cv: word("Entity Framework(?: Core)?|EF Core"), aliases: ["ef core", "entity framework core"], rules: [nuget("Microsoft\\.EntityFrameworkCore|EntityFramework\"|Npgsql\\.EntityFrameworkCore")], proof: ".csproj: Microsoft.EntityFrameworkCore" },
  { name: "CQRS", cv: word("CQRS|MediatR"), aliases: ["mediatr"], rules: [nuget("MediatR"), npm("@nestjs/cqrs")], proof: ".csproj: MediatR" },
  { name: "SignalR", cv: word("SignalR"), rules: [nuget("Microsoft\\.AspNetCore\\.SignalR"), npm("@microsoft/signalr")], proof: ".csproj: SignalR" },

  // Web
  { name: "JavaScript", cv: word("JavaScript|JS|ES6"), aliases: ["js"], ext: ["js", "jsx", "mjs", "cjs"], rules: [], proof: "*.js" },
  { name: "TypeScript", cv: word("TypeScript"), aliases: ["ts"], ext: ["ts", "tsx"], rules: [npm("typescript"), { file: /(^|\/)tsconfig\.json$/ }], proof: "tsconfig.json" },
  { name: "HTML/CSS", cv: word("HTML5?|CSS3?|SCSS|Sass"), aliases: ["html", "css", "html5", "css3"], ext: ["html", "css", "scss"], rules: [], proof: "*.html" },
  { name: "React", cv: word("React(?:\\.?js)?(?! Native)"), aliases: ["react.js", "reactjs"], rules: [npm("react")], proof: "package.json: react" },
  { name: "Next.js", cv: word("Next\\.?js"), aliases: ["nextjs"], rules: [npm("next")], proof: "package.json: next" },
  { name: "Vue", cv: word("Vue(?:\\.?js)?|Nuxt(?:\\.?js)?"), aliases: ["vue.js", "vuejs"], rules: [npm("vue|nuxt")], proof: "package.json: vue" },
  { name: "Angular", cv: word("Angular(?:JS)?"), rules: [npm("@angular/core")], proof: "package.json: @angular/core" },
  { name: "Svelte", cv: word("Svelte(?:Kit)?"), rules: [npm("svelte|@sveltejs/kit")], proof: "package.json: svelte" },
  { name: "Tailwind CSS", cv: word("Tailwind(?:\\s?CSS)?"), aliases: ["tailwind", "tailwindcss"], rules: [npm("tailwindcss")], proof: "package.json: tailwindcss" },
  { name: "Redux", cv: word("Redux"), rules: [npm("redux|@reduxjs/toolkit")], proof: "package.json: @reduxjs/toolkit" },
  { name: "Node.js", cv: word("Node(?:\\.?js)?"), aliases: ["node", "nodejs"], rules: [npm("express|fastify|koa|@nestjs/core|hono|@hapi/hapi|electron"), weak(npm("nodemon|ts-node|tsx")), weak({ file: /\.[cm]?[jt]s$/, line: /(?:from\s+|require\(|import\()["'](?:node:\w|(?:fs|path|http|child_process)["'])/ }), weak({ file: DOCKERFILE, line: /^FROM\s+(?:[\w./-]+\/)?node[:\s]/i })], proof: "package.json: express" },
  { name: "Express", cv: word("Express(?:\\.?js)?", "u"), aliases: ["express.js", "expressjs"], rules: [npm("express")], proof: "package.json: express" },
  { name: "NestJS", cv: word("Nest\\.?js"), aliases: ["nest.js"], rules: [npm("@nestjs/core")], proof: "package.json: @nestjs/core" },
  { name: "GraphQL", cv: word("GraphQL"), rules: [npm("graphql|@apollo/server|@apollo/client|apollo-server"), nuget("HotChocolate|GraphQL"), pub("graphql(?:_flutter)?"), py("graphene|strawberry-graphql|ariadne"), go("99designs/gqlgen"), { file: /\.(graphql|gql)$/ }], proof: "*.graphql" },

  // Mobil ve oyun
  { name: "Flutter", cv: word("Flutter"), rules: [{ file: PUB, line: /^\s+(?:flutter\s*:\s*$|sdk:\s*flutter)/ }], proof: "pubspec.yaml: flutter" },
  { name: "Dart", cv: word("Dart", "u"), ext: ["dart"], rules: [{ file: PUB, line: /^\s+sdk:\s*["']?[\^>=<\d]/ }], proof: "pubspec.yaml" },
  { name: "React Native", cv: word("React Native|Expo", "u"), rules: [npm("react-native|expo")], proof: "package.json: react-native" },
  { name: "Kotlin", cv: word("Kotlin"), ext: ["kt", "kts"], rules: [jvm("org\\.jetbrains\\.kotlin|kotlin\\(\"")], proof: "build.gradle.kts" },
  { name: "Swift", cv: word("Swift(?:UI)?", "u"), aliases: ["swiftui"], ext: ["swift"], rules: [{ file: /(^|\/)Package\.swift$/ }], proof: "Package.swift" },
  { name: "Unity", cv: word("Unity(?:\\s?3D)?", "u"), rules: [{ file: /(^|\/)ProjectSettings\/ProjectVersion\.txt$/ }], proof: "ProjectSettings/ProjectVersion.txt" },

  // Python
  { name: "Python", cv: word("Python"), ext: ["py"], rules: [{ file: PY }], proof: "requirements.txt" },
  { name: "Django", cv: word("Django"), rules: [py("django")], proof: "requirements.txt: django" },
  { name: "Flask", cv: word("Flask"), rules: [py("flask")], proof: "requirements.txt: flask" },
  { name: "FastAPI", cv: word("FastAPI"), rules: [py("fastapi")], proof: "requirements.txt: fastapi" },
  { name: "Pandas", cv: word("Pandas|NumPy"), aliases: ["numpy"], rules: [py("pandas|numpy")], proof: "requirements.txt: pandas" },
  { name: "PyTorch", cv: word("PyTorch"), rules: [py("torch")], proof: "requirements.txt: torch" },
  { name: "TensorFlow", cv: word("TensorFlow|Keras"), aliases: ["keras"], rules: [py("tensorflow|keras")], proof: "requirements.txt: tensorflow" },
  { name: "scikit-learn", cv: word("scikit-?learn|sklearn"), aliases: ["sklearn"], rules: [py("scikit-learn")], proof: "requirements.txt: scikit-learn" },

  // Diğer diller
  { name: "Java", cv: word("Java"), ext: ["java"], rules: [weak({ file: /(^|\/)pom\.xml$/ }), weak({ file: JVM, line: /(?:id\s*\(?|plugin:\s*)["']java(?:-library)?["']|^\s*`?java(?:-library)?`?\s*$/ })], proof: "pom.xml" },
  { name: "Spring Boot", cv: word("Spring (?:Boot|Framework|MVC|Security|Cloud)"), aliases: ["spring"], rules: [jvm("org\\.springframework")], proof: "pom.xml: spring-boot" },
  { name: "Go", cv: /(?<![\p{L}\d])(?:Go(?! to\b)|Golang)(?![\p{L}\d])/u, aliases: ["golang"], ext: ["go"], rules: [{ file: GO }], proof: "go.mod" },
  { name: "Rust", cv: word("Rust", "u"), ext: ["rs"], rules: [{ file: RUST }], proof: "Cargo.toml" },
  { name: "PHP", cv: word("PHP"), ext: ["php"], rules: [{ file: PHP }], proof: "composer.json" },
  { name: "Laravel", cv: word("Laravel"), rules: [composer("laravel/framework|illuminate/[\\w-]+")], proof: "composer.json: laravel/framework" },
  { name: "Ruby", cv: word("Ruby(?: on Rails)?|Rails"), aliases: ["rails", "ruby on rails"], ext: ["rb"], rules: [{ file: GEM }], proof: "Gemfile" },
  { name: "C++", cv: word("C\\+\\+"), ext: ["cpp", "cc", "cxx", "hpp"], rules: [weak({ file: /(^|\/)CMakeLists\.txt$/, line: /CXX|\.(?:cpp|cc|cxx)\b/ })], proof: "*.cpp" },

  // Veri
  {
    name: "SQL", cv: word("(?:MS\\s?|T-?|Microsoft )?SQL(?: Server)?|MSSQL"), aliases: ["ms sql server", "sql server", "mssql", "t-sql"],
    rules: [
      { file: SQL, line: /^\s*(?:CREATE\s+(?:TABLE|INDEX|VIEW|PROC)|SELECT\s|INSERT\s+INTO|ALTER\s+TABLE)/i },
      nuget("Microsoft\\.EntityFrameworkCore\\.SqlServer|Microsoft\\.Data\\.SqlClient|Dapper"),
      weak(nuget("Npgsql|Microsoft\\.EntityFrameworkCore")), weak(npm("pg|mysql2?|mssql|@prisma/client|typeorm|sequelize|knex")), weak(py("psycopg2?(?:-binary)?|sqlalchemy|pymysql")),
      weak(jvm("postgresql|mysql-connector|spring-boot-starter-data-jpa")), weak(go("jackc/pgx|lib/pq|gorm\\.io")), image("mcr\\.microsoft\\.com/mssql|mssql|postgres|mysql|mariadb"),
    ],
    proof: "*.sql",
  },
  { name: "PostgreSQL", cv: word("Postgre(?:s|SQL)"), aliases: ["postgres"], rules: [nuget("Npgsql"), npm("pg|postgres"), py("psycopg2?(?:-binary)?|asyncpg"), jvm("org\\.postgresql"), go("jackc/pgx|lib/pq"), gem("pg"), cargo("postgres|tokio-postgres"), cargoDb("postgres"), prisma("postgresql"), image("postgres|postgis")], proof: ".csproj: Npgsql" },
  { name: "MySQL", cv: word("MySQL|MariaDB"), aliases: ["mariadb"], rules: [nuget("Pomelo\\.EntityFrameworkCore\\.MySql|MySql"), npm("mysql2?"), py("pymysql|mysqlclient|mysql-connector-python|aiomysql|asyncmy"), jvm("mysql-connector"), go("go-sql-driver/mysql"), gem("mysql2"), cargo("mysql|mysql_async"), cargoDb("mysql"), prisma("mysql"), image("mysql|mariadb")], proof: "package.json: mysql2" },
  { name: "SQLite", cv: word("SQLite"), rules: [nuget("Microsoft\\.(?:EntityFrameworkCore|Data)\\.Sqlite"), npm("sqlite3|better-sqlite3"), pub("sqflite|drift|sqlite3"), go("go-sqlite3|modernc\\.org/sqlite|glebarez/sqlite|gorm\\.io/driver/sqlite"), gem("sqlite3"), cargo("rusqlite|libsqlite3-sys"), cargoDb("sqlite"), jvm("sqlite-jdbc|androidx\\.(?:room|sqlite)|app\\.cash\\.sqldelight"), spm("SQLite\\.swift|GRDB\\.swift"), prisma("sqlite")], proof: "pubspec.yaml: sqflite" },
  { name: "MongoDB", cv: word("Mongo(?:DB|ose)?"), aliases: ["mongo"], rules: [nuget("MongoDB\\."), npm("mongodb|mongoose"), py("pymongo|motor"), go("mongodb\\.org/mongo-driver|mongodb/mongo-go-driver"), jvm("mongodb"), gem("mongoid|mongo"), composer("mongodb/mongodb"), cargo("mongodb"), prisma("mongodb"), image("mongo")], proof: "package.json: mongoose" },
  { name: "Redis", cv: word("Redis"), rules: [nuget("StackExchange\\.Redis|Microsoft\\.Extensions\\.Caching\\.StackExchangeRedis"), npm("redis|ioredis"), py("redis|aioredis|django-redis"), go("redis/go-redis|go-redis/redis|redis/rueidis|gomodule/redigo"), jvm("spring-boot-starter-data-redis|jedis"), gem("redis"), composer("predis/predis|ext-redis"), cargo("redis|fred|deadpool-redis"), image("redis")], proof: "package.json: ioredis" },
  { name: "Firebase", cv: word("Fire(?:base|store)"), aliases: ["firestore"], rules: [npm("firebase|firebase-admin"), pub("firebase_core|cloud_firestore"), nuget("FirebaseAdmin"), jvm("com\\.google\\.firebase"), py("firebase-admin")], proof: "pubspec.yaml: firebase_core" },
  { name: "RabbitMQ", cv: word("RabbitMQ"), rules: [nuget("RabbitMQ\\.Client|MassTransit\\.RabbitMQ"), npm("amqplib|amqp-connection-manager"), py("pika|aio-pika"), go("rabbitmq/amqp091-go"), jvm("spring-boot-starter-amqp|amqp-client"), cargo("lapin"), composer("php-amqplib/php-amqplib"), gem("bunny"), image("rabbitmq")], proof: ".csproj: RabbitMQ.Client" },
  { name: "Kafka", cv: word("(?:Apache )?Kafka"), aliases: ["apache kafka"], rules: [nuget("Confluent\\.Kafka"), npm("kafkajs|node-rdkafka|@confluentinc/kafka-javascript"), py("kafka-python|confluent-kafka|aiokafka"), go("segmentio/kafka-go|IBM/sarama|Shopify/sarama|twmb/franz-go|confluent-kafka-go"), jvm("kafka"), cargo("rdkafka"), gem("ruby-kafka|rdkafka"), image("kafka|cp-kafka")], proof: "go.mod: kafka-go" },

  // Altyapı
  { name: "Docker", cv: word("Docker(?:[ -]Compose|ize)?"), rules: [{ file: DOCKERFILE, line: /^\s*FROM\s/i }, weak({ file: COMPOSE }), weak(npm("dockerode|testcontainers|@testcontainers/[\\w-]+")), weak(py("docker|testcontainers")), weak(go("docker/(?:docker|cli|go-connections)|testcontainers/testcontainers-go")), weak(jvm("org\\.testcontainers")), weak(nuget("Docker\\.DotNet|Testcontainers"))], proof: "Dockerfile" },
  { name: "Kubernetes", cv: word("Kubernetes|K8s|Helm", "iu"), aliases: ["k8s", "helm"], rules: [{ file: YAML, line: /^kind:\s*(?:Deployment|StatefulSet|DaemonSet|Service|Ingress)\b/ }, { file: /(^|\/)Chart\.yaml$/ }], proof: "deploy/*.yaml: kind: Deployment" },
  { name: "Terraform", cv: word("Terraform"), rules: [{ file: TF }], proof: "main.tf" },
  { name: "CI/CD", cv: word("CI ?/ ?CD|GitHub Actions|GitLab CI|Jenkins|Azure DevOps"), aliases: ["github actions", "ci"], rules: [{ file: CI, line: /^\s*(?:-\s+)?(?:(?:run|script|stage|task)\b|uses:(?!\s*actions\/(?:stale|labeler|first-interaction|checkout)\b))/ }], proof: ".github/workflows/*.yml" },
  { name: "AWS", cv: word("AWS|Amazon Web Services", "u"), rules: [nuget("AWSSDK\\."), npm("aws-sdk|@aws-sdk/[\\w-]+|aws-cdk-lib"), py("boto3"), go("aws/aws-sdk-go"), { file: TF, line: /"aws(?:_\w+)?"/ }], proof: "package.json: @aws-sdk" },
  { name: "Azure", cv: word("Azure(?! DevOps)"), rules: [nuget("Azure\\.|Microsoft\\.Azure"), npm("@azure/[\\w-]+"), py("azure-[\\w-]+"), { file: TF, line: /"azurerm(?:_\w+)?"/ }], proof: ".csproj: Azure.*" },
  { name: "JWT", cv: word("JWT|JSON Web Token"), rules: [nuget("Microsoft\\.AspNetCore\\.Authentication\\.JwtBearer|System\\.IdentityModel\\.Tokens\\.Jwt"), npm("jsonwebtoken|@nestjs/jwt|jose"), py("pyjwt|python-jose|djangorestframework-simplejwt"), jvm("jjwt"), go("golang-jwt/jwt"), gem("jwt"), composer("lcobucci/jwt|firebase/php-jwt"), cargo("jsonwebtoken")], proof: ".csproj: JwtBearer" },
  { name: "Test", cv: word("(?:unit|birim|entegrasyon|integration|e2e)[ -]?test\\p{L}*|xUnit|NUnit|Jest|Vitest|pytest|JUnit|Cypress|Playwright"), aliases: ["xunit", "jest", "vitest", "pytest", "junit", "unit test"], rules: [nuget("xunit|NUnit|MSTest"), npm("jest|vitest|mocha|cypress|@playwright/test|@testing-library/\\w+"), py("pytest"), jvm("junit"), gem("rspec|rspec-rails|minitest"), composer("phpunit/phpunit|pestphp/pest"), { file: TEST_FILE, line: /\b(?:assert|expect|test|it|describe|should)/i }, { file: /(^|\/)CMakeLists\.txt$/, line: /^\s*(?:enable_testing|add_test|gtest_discover_tests|catch_discover_tests)\s*\(/i }, weak(pub("flutter_test"))], proof: "package.json: vitest" },
];

const lower = (s: string) => s.trim().toLocaleLowerCase("en");
const BY_NAME = new Map(SKILLS.flatMap((s) => [s.name, ...(s.aliases ?? [])].map((n) => [lower(n), s] as const)));

export const findSkill = (name: string) => BY_NAME.get(lower(name));
/** İlanda veya CV'de serbest yazılan adı sözlükteki adla eşler. */
export const canonical = (name: string) => findSkill(name)?.name ?? name.trim();

/**
 * İndirilen veya araçların ürettiği dosyalar kanıt sayılmaz. TEMPLATE, "flutter create" komutunun
 * yazdığı dosyalardır: o projede Swift, Kotlin veya C++ yazıldığını göstermez, sonradan eklenen dosyalar ise sayılır.
 */
const DOWNLOADED = /(^|\/)(node_modules|vendor|dist|build|bin|obj|out|target|\.next|\.dart_tool|Pods|packages\/[^/]+\.\d[^/]*|venv|\.venv|site-packages|__pycache__|third_party|Library)\//;
const TEMPLATE = [
  /(^|\/)(ios|macos)\/(Runner|Flutter)\/(AppDelegate|SceneDelegate|MainFlutterWindow|GeneratedPluginRegistrant)\.swift$/,
  /(^|\/)(ios|macos)\/RunnerTests\/RunnerTests\.swift$/,
  /(^|\/)(windows|linux)\/((runner|flutter)\/|CMakeLists\.txt$)/,
  /(^|\/)android\/(app\/)?(build|settings)\.gradle(\.kts)?$/,
  /(^|\/)android\/app\/src\/main\/(kotlin|java)\/(.+\/)?MainActivity\.(kt|java)$/,
];
export const VENDORED = new RegExp([DOWNLOADED, ...TEMPLATE].map((r) => r.source).join("|"));
export const isVendored = (path: string) => VENDORED.test(path);

/** Okunacak dosyalar: [kalıp, repo başına en çok kaç tane]. Kök dizine yakın olan önce gelir. */
export const PICKS: [RegExp, number][] = [
  [PROJ, 7], [PKG, 4], [PUB, 2], [PY, 3], [GO, 2], [JVM, 4], [GEM, 2], [PHP, 2], [RUST, 4],
  [DOCKERFILE, 2], [COMPOSE, 3], [CI, 3], [SQL, 2], [TF, 1],
  [/(^|\/)(k8s|kubernetes|deploy(ments?)?|helm|manifests?)\/.*\.ya?ml$/, 2],
  [/(^|\/)(tsconfig\.json|Chart\.yaml|CMakeLists\.txt|Package\.swift|ProjectSettings\/ProjectVersion\.txt)$/, 1],
  [/\.(graphql|gql)$/, 1], [TEST_FILE, 1], [/\.prisma$/, 1],
];

const depth = (path: string) => path.split("/").length;

export function pickFiles(paths: string[], max = 22): string[] {
  const own = paths.filter((p) => !isVendored(p)).sort((a, b) => depth(a) - depth(b) || a.localeCompare(b, "en"));
  const out = new Set<string>();
  for (const [pattern, limit] of PICKS) for (const p of own.filter((x) => pattern.test(x)).slice(0, limit)) out.add(p);
  return [...out].slice(0, max);
}
