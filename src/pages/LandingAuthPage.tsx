// src/pages/LandingAuthPage.tsx
import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, CalendarDays, FileCode2, Layers, Play, RefreshCw, ShieldCheck } from "lucide-react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  DissolveInput,
  InputShake,
  MatrixLoader,
  SlidingTabs,
  SpinningCounter,
  SuccessCheck,
  type InputShakeHandle,
} from "../components/TransitionsUI";
import { useTour } from "../components/shell/TourBar";
import Logo from "../components/ui/Logo";
import { pointerLight } from "../lib/pointerLight";
import { setPrefs, useT } from "../lib/prefs";
import { homeOf, setRole as openSession, useRole } from "../lib/session";
import { useDb } from "../lib/store";
import { tourPath } from "../lib/tour";

const MODULES = [
  { icon: Layers, title: "ld.m1", desc: "ld.m1d" },
  { icon: FileCode2, title: "ld.m2", desc: "ld.m2d" },
  { icon: ShieldCheck, title: "ld.m3", desc: "ld.m3d" },
  { icon: CalendarDays, title: "ld.m4", desc: "ld.m4d" },
] as const;

const PERSONAL_EMAIL_DOMAINS = [
  "gmail.com",
  "hotmail.com",
  "outlook.com",
  "yahoo.com",
  "icloud.com",
  "yandex.com",
  "protonmail.com",
];

function generateRandomCode(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export default function LandingAuthPage() {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const session = useRole();
  const tour = useTour();
  const db = useDb();
  useEffect(() => {
    document.title = "DevMatch";
  }, []);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<"company" | "candidate">("company");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [extraField, setExtraField] = useState("");

  // Bot Koruması (Spinning Counter)
  const [securityCode, setSecurityCode] = useState<string>(() => generateRandomCode());
  const [userCodeInput, setUserCodeInput] = useState<string>("");

  const [emailErrorText, setEmailErrorText] = useState("");
  const [passwordErrorText, setPasswordErrorText] = useState("");

  const emailShakeRef = useRef<InputShakeHandle>(null);
  const passwordShakeRef = useRef<InputShakeHandle>(null);
  const captchaShakeRef = useRef<InputShakeHandle>(null);

  const [authStatus, setAuthStatus] = useState<"idle" | "verifying" | "success">("idle");

  const refreshSecurityCode = () => {
    setSecurityCode(generateRandomCode());
    setUserCodeInput("");
    captchaShakeRef.current?.cancel();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (authStatus !== "idle") return;

    const cleanEmail = email.trim().toLowerCase();
    const isValidFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

    // 1. E-POSTA FORMAT KONTROLÜ
    if (!isValidFormat) {
      setEmailErrorText(t("au.errEmail"));
      emailShakeRef.current?.trigger();
      return;
    }

    // 2. ŞİRKET YETKİLİSİ DOMAIN KONTROLÜ
    const domain = cleanEmail.split("@")[1];
    if (role === "company" && PERSONAL_EMAIL_DOMAINS.includes(domain)) {
      setEmailErrorText(t("au.errDomain", { domain }));
      emailShakeRef.current?.trigger();
      return;
    }

    // 3. ŞİFRE KONTROLÜ
    if (password.length < 6) {
      setPasswordErrorText(t("au.errPassword"));
      passwordShakeRef.current?.trigger();
      return;
    }

    // 4. BOT DOĞRULAMA KODU KONTROLÜ
    if (userCodeInput.trim() !== securityCode) {
      captchaShakeRef.current?.trigger();
      setSecurityCode(generateRandomCode());
      setUserCodeInput("");
      return;
    }

    // 5. TÜM KONTROLLER GEÇTİ -> ANİMASYONU OYNAT VE 2. SAYFAYA (MainPage) GEÇ!
    setAuthStatus("verifying");
    window.setTimeout(() => {
      setAuthStatus("success");
      window.setTimeout(() => {
        enter();
      }, 700);
    }, 900);
  };

  const handleForgot = () => {
    // TODO: DevMatch.Api bağlanınca sıfırlama isteği gönderilecek.
    setEmailErrorText(
      email.includes("@")
        ? t("au.forgotSoon")
        : t("au.forgotFirst")
    );
    emailShakeRef.current?.trigger();
  };

  const enter = () => {
    openSession(role);
    navigate(homeOf(role), { replace: true });
  };

  const isLogin = mode === "login";
  const switchMode = () => {
    setMode(isLogin ? "register" : "login");
    refreshSecurityCode();
  };

  if (session) return <Navigate to={tourPath(db.tour, session) ?? homeOf(session)} replace />;

  return (
    <main className="relative min-h-screen overflow-x-clip bg-ink">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-screen overflow-hidden">
        <div className="beam left-[78%]" />
        <div className="beam left-[94%] !w-[190px] opacity-80" />
      </div>

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-2">
          <a href="#mimari" className="hidden px-4 text-sm text-soft transition hover:text-fg sm:block">
            {t("au.how")}
          </a>
          <button type="button" onClick={() => setPrefs({ lang: lang === "tr" ? "en" : "tr" })} aria-label={`${lang === "tr" ? "EN" : "TR"}: ${t("cmd.lang")}`} className="btn btn-ghost btn-icon">
            {lang === "tr" ? "EN" : "TR"}
          </button>
          <button type="button" onClick={switchMode} className="btn btn-ghost">
            {t(isLogin ? "au.register" : "au.login")}
          </button>
        </nav>
      </header>

      <section id="auth" className="relative flex flex-col items-center px-4 pb-28">
        <p
          aria-hidden="true"
          className="metal pointer-events-none select-none whitespace-nowrap px-4 pt-[0.12em] text-center text-[21vw] font-medium leading-none tracking-[-0.055em] sm:text-[17vw] xl:text-[250px]"
        >
          {t(isLogin ? "au.login" : "au.register")}
        </p>

        <div
          {...pointerLight}
          className="glass rise z-10 -mt-[5vw] w-full max-w-[420px] rounded-[36px] p-7 sm:p-8 xl:-mt-[112px]"
        >
          <h1 className="text-center text-[26px] font-semibold tracking-tight text-fg">
            {t(isLogin ? "au.welcome" : "au.create")}
          </h1>
          <p className="mt-1.5 text-center text-sm text-soft">
            {t(role === "company" ? "au.leadCompany" : "au.leadDev")}
          </p>

          <div className="mb-5 mt-5">
            <SlidingTabs
              activeTab={role}
              onChange={(nextRole) => {
                setRole(nextRole);
                emailShakeRef.current?.cancel();
                passwordShakeRef.current?.cancel();
                refreshSecurityCode();
              }}
              tabs={[
                { id: "company", label: t("au.company") },
                { id: "candidate", label: t("au.dev") },
              ]}
            />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-1">
            {!isLogin && (
              <div className="t-input !mb-6">
                <DissolveInput
                  value={extraField}
                  onChange={setExtraField}
                  placeholder={t(role === "company" ? "au.companyName" : "au.githubName")}
                />
              </div>
            )}

            <InputShake ref={emailShakeRef} message={emailErrorText}>
              <DissolveInput
                type="email"
                value={email}
                onChange={setEmail}
                placeholder={t(role === "company" ? "au.workEmail" : "au.email")}
              />
            </InputShake>

            <InputShake ref={passwordShakeRef} message={passwordErrorText}>
              <DissolveInput type="password" value={password} onChange={setPassword} placeholder={t("au.password")} />
            </InputShake>

            <InputShake ref={captchaShakeRef} message={t("au.errCode")}>
              <div className="flex items-center gap-2 pl-4 pr-1.5">
                <span className="text-lg font-medium tracking-[0.12em] text-fg">
                  <SpinningCounter value={securityCode} />
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={userCodeInput}
                  onChange={(e) => setUserCodeInput(e.target.value.replace(/\D/g, ""))}
                  placeholder={t("au.code")}
                  aria-label={t("au.codeLabel")}
                  className="min-w-0 flex-1 bg-transparent px-2 py-3 text-sm text-fg outline-none placeholder:text-muted"
                />
                <button
                  type="button"
                  onClick={refreshSecurityCode}
                  aria-label={t("au.codeRefresh")}
                  className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-full text-muted transition hover:bg-tint/10 hover:text-fg"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </InputShake>

            <button type="submit" disabled={authStatus !== "idle"} className="btn btn-solid h-12 w-full text-sm">
              {authStatus === "idle" && (
                <>
                  {t(isLogin ? "au.login" : "au.create")}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
              {authStatus === "verifying" && (
                <>
                  <span className="invert"><MatrixLoader variant="orbit" /></span>
                  {t("au.checking")}
                </>
              )}
              {authStatus === "success" && (
                <>
                  <SuccessCheck show />
                  {t("au.ok")}
                </>
              )}
            </button>

            <div className="flex items-center gap-4 py-3 text-[13px] text-muted">
              <hr className="hairline flex-1" />
              {t("au.or")}
              <hr className="hairline flex-1" />
            </div>

            <button type="button" onClick={enter} className="btn btn-ghost h-12 w-full text-sm">
              <svg aria-hidden="true" className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
              </svg>
              {t("au.github")}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-between text-[13px] text-muted">
            <button type="button" onClick={switchMode} className="cursor-pointer transition hover:text-fg">
              {t(isLogin ? "au.noAccount" : "au.hasAccount")}{" "}
              <span className="font-medium text-fg">{t(isLogin ? "au.register" : "au.login")}</span>
            </button>
            {isLogin && (
              <button type="button" onClick={handleForgot} className="cursor-pointer transition hover:text-fg">
                {t("au.forgot")}
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="relative -mt-16 flex justify-center px-4 pb-16">
        <button type="button" onClick={tour.start} className="btn btn-ghost h-11">
          <Play className="h-4 w-4" />
          {t("tour.watch")}
        </button>
      </div>

      <section id="mimari" className="relative mx-auto max-w-6xl px-4 pb-28 pt-16 sm:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 right-[-22vw] aspect-[8/5] w-[1250px] bg-(image:--art) bg-cover [mask-image:radial-gradient(closest-side,#000_62%,transparent)]"
        />
        <div {...pointerLight} className="glass rounded-[36px] p-7 sm:p-12">
          <h2 className="max-w-2xl text-3xl font-medium leading-[1.12] tracking-[-0.03em] text-fg sm:text-5xl">
            {t("ld.headline")}
          </h2>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-soft">
            {t("ld.body")}
          </p>
          <hr className="hairline my-10" />
          <div className="grid gap-x-12 gap-y-9 sm:grid-cols-2">
            {MODULES.map(({ title, icon: Icon, desc }) => (
              <div key={title} className="flex gap-5">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-fg" strokeWidth={1.6} />
                <div>
                  <h3 className="text-base font-medium text-fg">{t(title)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-soft">{t(desc)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
