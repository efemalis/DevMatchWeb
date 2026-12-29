// src/pages/LandingAuthPage.tsx
import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Compass, Play, RefreshCw } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  DissolveInput,
  InputShake,
  MatrixLoader,
  SlidingTabs,
  SpinningCounter,
  SuccessCheck,
  type InputShakeHandle,
} from "../components/TransitionsUI";
import LandingTour from "../components/shell/LandingTour";
import ProofExample from "../components/shell/ProofExample";
import { useTour } from "../components/shell/TourBar";
import { InfoLinks } from "../components/ui/PlainPage";
import GitHubMark from "../components/ui/GitHubMark";
import Logo from "../components/ui/Logo";
import { ApiError, login, register } from "../lib/api";
import { startGitHub } from "../lib/githubLogin";
import { frostLight } from "../lib/pointerLight";
import { setPrefs, useT } from "../lib/prefs";
import { homeOf, setAccount, setRole as openSession, useRole } from "../lib/session";
import { openAccount, useDb } from "../lib/store";
import { tourPath } from "../lib/tour";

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
  const [name, setName] = useState("");
  const [github, setGithub] = useState("");
  const [serverError, setServerError] = useState<"acc.authOffline" | "acc.authFailed" | "acc.tooMany" | null>(null);

  // Bot Koruması (Spinning Counter)
  const [securityCode, setSecurityCode] = useState<string>(() => generateRandomCode());
  const [userCodeInput, setUserCodeInput] = useState<string>("");

  const [emailErrorText, setEmailErrorText] = useState("");
  const [passwordErrorText, setPasswordErrorText] = useState("");

  const nameShakeRef = useRef<InputShakeHandle>(null);
  const emailShakeRef = useRef<InputShakeHandle>(null);
  const passwordShakeRef = useRef<InputShakeHandle>(null);
  const captchaShakeRef = useRef<InputShakeHandle>(null);

  const [githubBusy, setGithubBusy] = useState(false);
  const [githubError, setGithubError] = useState("");
  const [authStatus, setAuthStatus] = useState<"idle" | "verifying" | "success">("idle");

  const refreshSecurityCode = () => {
    setSecurityCode(generateRandomCode());
    setUserCodeInput("");
    captchaShakeRef.current?.cancel();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authStatus !== "idle") return;
    setServerError(null);
    if (!isLogin && name.trim().length < 2) return nameShakeRef.current?.trigger();

    const cleanEmail = email.trim().toLowerCase();
    const isValidFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

    // 1. E-POSTA FORMAT KONTROLÜ
    if (!isValidFormat) {
      setEmailErrorText(t("au.errEmail"));
      emailShakeRef.current?.trigger();
      return;
    }

    // 2. ŞİRKET YETKİLİSİ DOMAIN KONTROLÜ (yalnızca kayıtta; mobilde açılmış hesaplar girebilir)
    const domain = cleanEmail.split("@")[1];
    if (!isLogin && role === "company" && PERSONAL_EMAIL_DOMAINS.includes(domain)) {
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

    // 5. TÜM KONTROLLER GEÇTİ -> SUNUCUYA SOR, SONRA HESABIN ANA SAYFASINA GEÇ
    setAuthStatus("verifying");
    try {
      const account = isLogin
        ? await login(cleanEmail, password)
        : await register({ name: name.trim(), email: cleanEmail, password, role, github: role === "candidate" ? github.trim().replace(/^@/, "") : "" });
      setAuthStatus("success");
      window.setTimeout(() => {
        // Hangi sekme seçili olursa olsun hesabın kendi rolü geçerlidir.
        setAccount(account);
        openAccount();
        navigate(homeOf(account.role), { replace: true });
      }, 700);
    } catch (error) {
      setAuthStatus("idle");
      const status = error instanceof ApiError ? error.status : -1;
      if (status === 401) {
        setPasswordErrorText(t("acc.wrong"));
        passwordShakeRef.current?.trigger();
      } else if (status === 409 && !isLogin) {
        setEmailErrorText(t("acc.exists"));
        emailShakeRef.current?.trigger();
      } else setServerError(status === 0 ? "acc.authOffline" : status === 429 ? "acc.tooMany" : "acc.authFailed");
    }
  };

  const withGitHub = async () => {
    setGithubError("");
    setGithubBusy(true);
    try {
      await startGitHub(isLogin ? "login" : "register");
    } catch (error) {
      // Sunucunun açıklaması yalnızca Türkçedir.
      const known = error instanceof ApiError ? error : null;
      setGithubError(known?.status === 0 ? t("acc.authOffline") : (lang === "tr" && known?.message) || t("gh.failed"));
      setGithubBusy(false);
    }
  };

  const handleForgot = () => {
    // TODO: API'de şifre sıfırlama ucu yok; eklenince istek buradan gönderilecek.
    setEmailErrorText(
      email.includes("@")
        ? t("au.forgotSoon")
        : t("au.forgotFirst")
    );
    emailShakeRef.current?.trigger();
  };

  /** Hesap açmadan, bu tarayıcıdaki örnek verilerle gezer. */
  const enterSample = () => {
    openSession(role);
    navigate(homeOf(role), { replace: true });
  };

  const isLogin = mode === "login";
  const switchMode = () => {
    setMode(isLogin ? "register" : "login");
    setServerError(null);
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

      <section id="auth" {...frostLight} className="relative flex flex-col items-center px-4 pb-28">
        <p
          aria-hidden="true"
          className="metal enter-title pointer-events-none select-none whitespace-nowrap px-4 pb-[0.12em] pt-[0.16em] text-center text-[18vw] font-medium leading-none tracking-[-0.05em] sm:text-[16vw] xl:text-[230px]"
        >
          {t(isLogin ? "au.bigLogin" : "au.bigRegister")}
        </p>

        <div
          className="glass glass-frost enter-card z-10 mt-1 w-full max-w-[420px] rounded-[36px] p-7 sm:-mt-[6vw] sm:p-8 sm:pt-[7vw] xl:-mt-[92px] xl:pt-[86px]"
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
              <InputShake ref={nameShakeRef} message={t("acc.errName")}>
                <DissolveInput value={name} onChange={setName} placeholder={t(role === "company" ? "au.companyName" : "acc.fullName")} />
              </InputShake>
            )}
            {!isLogin && role === "candidate" && (
              <div className="t-input !mb-6">
                <DissolveInput value={github} onChange={setGithub} placeholder={t("au.githubName")} />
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

            {!isLogin && (
              <p className="pt-3 text-center text-[13px] leading-relaxed text-muted">
                {t("prv.signup")} <Link to="/gizlilik" className="text-soft underline underline-offset-2 hover:text-fg">{t("info.privacy")}</Link>
              </p>
            )}
            {serverError && <p role="alert" className="pt-3 text-center text-[13px] leading-relaxed text-(--danger)">{t(serverError)}</p>}

            <div className="flex items-center gap-4 py-3 text-[13px] text-muted">
              <hr className="hairline flex-1" />
              {t("au.or")}
              <hr className="hairline flex-1" />
            </div>

            {role === "candidate" && (
              <>
                <button type="button" onClick={withGitHub} disabled={githubBusy || authStatus !== "idle"} className="btn btn-ghost mb-2.5 h-12 w-full text-sm">
                  <GitHubMark />
                  {t(githubBusy ? "gh.opening" : isLogin ? "gh.login" : "gh.register")}
                </button>
                {githubError && <p role="alert" className="pb-3 text-center text-[13px] leading-relaxed text-(--danger)">{githubError}</p>}
              </>
            )}
            <button type="button" onClick={enterSample} disabled={authStatus !== "idle"} className="btn btn-ghost h-12 w-full text-sm">
              <Compass className="h-4 w-4" />
              {t("acc.sample")}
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

        <ProofExample className="enter-side z-10 mt-5 w-full max-w-[420px] xl:absolute xl:left-[calc(50%+238px)] xl:top-[372px] xl:mt-0 xl:w-[340px]" />
      </section>

      <div className="relative z-10 -mt-16 flex justify-center px-4 pb-16">
        <button type="button" onClick={tour.start} className="btn btn-ghost h-11">
          <Play className="h-4 w-4" />
          {t("tour.watch")}
        </button>
      </div>

      <section id="mimari" className="relative mx-auto max-w-6xl px-4 pb-28 pt-16 sm:px-8">
        <div
          aria-hidden="true"
          className="fan pointer-events-none absolute -top-[210px] right-[-24vw] w-[940px]"
        />
        <LandingTour />
        <InfoLinks className="relative mt-20 justify-center" />
      </section>
    </main>
  );
}
