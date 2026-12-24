import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MatrixLoader } from "../components/TransitionsUI";
import GitHubMark from "../components/ui/GitHubMark";
import Logo from "../components/ui/Logo";
import { ApiError, type Account } from "../lib/api";
import { finishGitHub, registerWithGitHub, takeFlow } from "../lib/githubLogin";
import { useT } from "../lib/prefs";
import { getAccount, setAccount } from "../lib/session";
import { openAccount, refreshAccount } from "../lib/store";

type State = { kind: "busy" } | { kind: "new"; ticket: string; login: string } | { kind: "error"; key: "gh.cancelled" | "gh.failed"; text?: string };

/** GitHub izin sayfasından dönülen yer. */
export default function GitHubReturnPage() {
  const { t, lang } = useT();
  const navigate = useNavigate();
  const [state, setState] = useState<State>({ kind: "busy" });
  const started = useRef(false);
  const back = getAccount() ? "/kanitlarim" : "/";

  const enter = (account: Account) => {
    setAccount(account);
    openAccount();
    navigate("/kanitlarim", { replace: true });
  };
  const fail = (e: unknown) => setState({ kind: "error", key: "gh.failed", text: e instanceof ApiError ? e.message : "" });

  useEffect(() => {
    document.title = "GitHub · DevMatch";
    if (started.current) return; // Geliştirme kipinde etki iki kez çalışır; kod tek kullanımlıktır.
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    window.history.replaceState(window.history.state, "", "/github");
    const flow = takeFlow();
    const code = params.get("code");
    if (params.get("error") === "access_denied") return setState({ kind: "error", key: "gh.cancelled" });
    if (!flow || !code) return setState({ kind: "error", key: "gh.failed" });
    finishGitHub(flow, code, params.get("state") ?? "")
      .then(async (result) => {
        if ("account" in result) return enter(result.account);
        if ("ticket" in result) return setState({ kind: "new", ...result });
        await refreshAccount(result.linked);
        navigate("/kanitlarim", { replace: true });
      })
      .catch(fail);
  });

  const create = async (ticket: string) => {
    setState({ kind: "busy" });
    try {
      enter(await registerWithGitHub(ticket));
    } catch (e) {
      fail(e);
    }
  };

  return (
    <main className="relative grid min-h-screen place-items-center px-4">
      <div aria-hidden="true" className="backdrop" />
      <div className="glass rise relative w-full max-w-md rounded-[32px] p-8 text-center">
        <div className="flex justify-center"><Logo /></div>
        {state.kind === "busy" && (
          <div role="status" className="mt-8 flex items-center justify-center gap-3 text-sm text-soft">
            <MatrixLoader variant="orbit" />
            <h1>{t("gh.busy")}</h1>
          </div>
        )}
        {state.kind === "new" && (
          <>
            <h1 className="mt-8 text-xl font-semibold tracking-tight text-fg">{t("gh.newTitle", { user: state.login })}</h1>
            <p className="mt-2 text-sm leading-relaxed text-soft">{t("gh.newHint")}</p>
            <button type="button" onClick={() => void create(state.ticket)} className="btn btn-solid mt-7 h-12 w-full text-sm"><GitHubMark />{t("gh.create")}</button>
            <Link to="/" className="btn btn-ghost mt-2.5 h-12 w-full text-sm">{t("gh.haveAccount")}</Link>
            <p className="mt-5 text-[13px] leading-relaxed text-muted">
              {t("prv.signup")} <Link to="/gizlilik" className="text-soft underline underline-offset-2 hover:text-fg">{t("info.privacy")}</Link>
            </p>
          </>
        )}
        {state.kind === "error" && (
          <div role="alert">
            <h1 className="mt-8 text-xl font-semibold tracking-tight text-fg">{t(state.key)}</h1>
            {/* Sunucunun açıklaması yalnızca Türkçedir. */}
            <p className="mt-2 text-sm leading-relaxed text-soft">{(lang === "tr" && state.text) || t("gh.retryHint")}</p>
            <Link to={back} className="btn btn-solid mt-7">{t("gh.back")}</Link>
          </div>
        )}
      </div>
    </main>
  );
}
