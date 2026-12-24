import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { ME } from "../../data/candidates";
import { useAllJobs } from "../../lib/externalJobs";
import { useMatchNotices } from "../../lib/matchNotices";
import { usePrefs, useT, setPrefs } from "../../lib/prefs";
import { SCAN_MS } from "../../lib/scan";
import { syncScan } from "../../lib/scanRunner";
import { getAccount, homeOf, setRole, useRole } from "../../lib/session";
import { actions, findCandidate, isCompanyJob, noticesOf, signOut, useDb, useSync } from "../../lib/store";
import { tourPath } from "../../lib/tour";
import type { Role } from "../../types";
import CommandPalette, { type Command } from "../match/CommandPalette";
import JobFormDialog from "../match/JobFormDialog";
import { Connecting, SyncNotice } from "./AccountStatus";
import { MobileNav, NAV, Sidebar } from "./Navigation";
import NotificationsDialog from "./NotificationsDialog";
import SettingsDialog from "./SettingsDialog";
import TourBar, { useTour } from "./TourBar";

export type ShellDialog = "job" | "settings" | "notifications" | null;
export interface ShellContext {
  /** Kimlik verilirse o ilan düzenlenir. */
  openJobForm: (jobId?: string) => void;
}

export default function Shell() {
  const role = useRole();
  const { account } = useDb();
  const { ready } = useSync();
  if (!role) return <Navigate to="/" replace />;
  if (account && !ready) return <Connecting />;
  return <Frame key={role} role={role} />;
}

/** Yalnızca verilen role açık sayfalar; diğer rol kendi ana sayfasına döner. */
export function Only({ role }: { role: Role }) {
  const current = useRole();
  const context = useShellOutlet();
  const { tour } = useDb();
  if (current === role) return <Outlet context={context} />;
  return <Navigate to={current ? (tourPath(tour, current) ?? homeOf(current)) : "/"} replace />;
}

export const useShellOutlet = () => useOutletContext<ShellContext>();

function Frame({ role }: { role: Role }) {
  const { t, lang } = useT();
  const { theme } = usePrefs();
  const db = useDb();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [dialog, setDialog] = useState<ShellDialog>(null);
  const [editId, setEditId] = useState<string>();
  const { jobs: allJobs } = useAllJobs();
  useMatchNotices();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const tour = useTour();
  const mainRef = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

  // Sayfa değişince ekran okuyucu ve klavye yeni içeriğin başından devam eder.
  useEffect(() => {
    window.scrollTo(0, 0);
    if (lastPath.current !== pathname) mainRef.current?.focus({ preventScroll: true });
    lastPath.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Tarama hangi sayfada olursa olsun sürer; örnek taramanın süresi dolunca tamamlanır.
  const { scan } = db;
  useEffect(() => {
    syncScan(db.account ? null : scan); // Hesapta taramayı sunucu yapar.
    if (!scan || scan.live || scan.done) return;
    const timer = window.setTimeout(actions.finishScan, Math.max(0, scan.startedAt + SCAN_MS - Date.now()) + 20);
    return () => window.clearTimeout(timer);
  }, [scan, db.account]);

  const logout = () => {
    if (getAccount()) signOut();
    else setRole(null);
    navigate("/");
  };

  const command = (label: string, action: () => void): Command => ({
    label,
    run: () => {
      setPaletteOpen(false);
      setDialog(null);
      action();
    },
  });
  const commands = (): Command[] => [
    ...NAV[role].map((n) => command(t(n.label), () => navigate(n.to))),
    ...(role === "company"
      ? [
          command(t("nav.newJob"), () => setDialog("job")),
          ...[...new Set(db.applications.filter((a) => isCompanyJob(db.jobs.find((j) => j.id === a.jobId))).map((a) => a.candidateId))].map((id) =>
            command(findCandidate(db, id)?.name ?? id, () => navigate(`/adaylar/${id}`))
          ),
        ]
      : allJobs.filter((j) => !j.closed).map((j) => command(`${j.title} · ${j.company}`, () => navigate(`/ilanlar/${j.id}`)))),
    db.tour ? command(t("tour.exit"), tour.end) : command(t("tour.start"), tour.start),
    command(t("cmd.theme"), () => setPrefs({ theme: theme === "dark" ? "light" : "dark" })),
    command(t("cmd.lang"), () => setPrefs({ lang: lang === "tr" ? "en" : "tr" })),
    command(t("nav.settings"), () => setDialog("settings")),
  ];

  const nav = {
    role,
    unread: noticesOf(db, role, allJobs).filter((n) => !n.read).length,
    unreadMessages: db.messages.filter((m) => {
      if (m.read || m.from === role) return false;
      const app = db.applications.find((a) => a.id === m.appId);
      return role === "candidate" ? app?.candidateId === ME : isCompanyJob(db.jobs.find((j) => j.id === app?.jobId));
    }).length,
    onOpen: setDialog,
    onSearch: () => setPaletteOpen(true),
    onLogout: logout,
  };

  const editing = db.jobs.find((j) => j.id === editId);
  return (
    <div className="min-h-screen">
      <button type="button" onClick={() => mainRef.current?.focus()} className="btn btn-solid fixed left-5 top-5 z-[70] -translate-y-24 focus:translate-y-0">{t("nav.skip")}</button>
      <div aria-hidden="true" className="backdrop" />
      <Sidebar {...nav} />
      <div className={`relative max-w-[1920px] px-4 pt-5 sm:px-6 lg:pl-[324px] lg:pr-10 lg:pt-12 ${db.tour ? "pb-[360px] lg:pb-[230px]" : "pb-32 lg:pb-16"}`}>
        <MobileNav {...nav} />
        <main ref={mainRef} tabIndex={-1} className="mt-10 outline-none lg:mt-0">
          <Outlet context={{ openJobForm: (id) => (id ? setEditId(id) : setDialog("job")) } satisfies ShellContext} />
        </main>
      </div>

      <SyncNotice />
      {db.tour && <TourBar step={db.tour.step} />}
      {dialog === "settings" && (
        <SettingsDialog
          onClose={() => setDialog(null)}
          onTour={
            db.tour
              ? undefined
              : () => {
                  setDialog(null);
                  tour.start();
                }
          }
        />
      )}
      {dialog === "notifications" && <NotificationsDialog role={role} onClose={() => setDialog(null)} />}
      {role === "company" && <JobFormDialog open={dialog === "job"} onClose={() => setDialog(null)} onPublished={(id) => navigate(`/adaylar?job=${id}`)} />}
      {editing && <JobFormDialog key={editing.id} open job={editing} onClose={() => setEditId(undefined)} />}
      {paletteOpen && <CommandPalette commands={commands()} onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}
