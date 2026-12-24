import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ChartNoAxesColumn,
  ChartNoAxesCombined,
  Columns3,
  FileCheck2,
  LogOut,
  MessageCircle,
  Plus,
  Search,
  Send,
  Settings,
  UserSearch,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link, NavLink, useLocation, useSearchParams } from "react-router-dom";
import type { MessageKey } from "../../lib/i18n";
import { useT } from "../../lib/prefs";
import { isCompanyJob, useDb } from "../../lib/store";
import type { Role } from "../../types";
import Logo from "../ui/Logo";
import type { ShellDialog } from "./Shell";

export interface NavProps {
  role: Role;
  unread: number;
  unreadMessages: number;
  onOpen: (dialog: ShellDialog) => void;
  onSearch: () => void;
  onLogout: () => void;
}

interface Item {
  to: string;
  label: MessageKey;
  icon: LucideIcon;
  /** Alt menüye sığmaz; telefonda ilgili sayfadaki bağlantıdan açılır. */
  wide?: boolean;
}

export const NAV: Record<Role, Item[]> = {
  company: [
    { to: "/adaylar", label: "nav.candidates", icon: Users },
    { to: "/yetenek", label: "nav.talent", icon: UserSearch, wide: true },
    { to: "/pano", label: "nav.board", icon: Columns3 },
    { to: "/mesajlar", label: "nav.messages", icon: MessageCircle },
    { to: "/takvim", label: "nav.calendar", icon: CalendarDays },
    { to: "/ozet", label: "nav.overview", icon: ChartNoAxesColumn },
  ],
  candidate: [
    { to: "/ilanlar", label: "nav.jobs", icon: BriefcaseBusiness },
    { to: "/piyasa", label: "nav.market", icon: ChartNoAxesCombined, wide: true },
    { to: "/kanitlarim", label: "nav.evidence", icon: FileCheck2 },
    { to: "/basvurular", label: "nav.applications", icon: Send },
    { to: "/mesajlar", label: "nav.messages", icon: MessageCircle },
    { to: "/takvim", label: "nav.calendar", icon: CalendarDays },
  ],
};

const JOB_PAGES = ["/adaylar", "/pano", "/ozet"];

/** İlan seçimi adreste durur; üç şirket sayfası arasında geçince korunur. */
export function useJobFilter() {
  const [params, setParams] = useSearchParams();
  const { jobs } = useDb();
  const companyJobs = jobs.filter(isCompanyJob);
  const job = companyJobs.find((j) => j.id === params.get("job"));
  const pick = (id: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (id) next.set("job", id);
      else next.delete("job");
      return next;
    });
  return { job, companyJobs, pick };
}

function Glow() {
  return <span className="absolute left-0 h-6 w-[3px] rounded-r-full bg-fg shadow-[0_0_22px_5px_var(--glow)]" />;
}

function BellButton({ unread, onOpen }: NavProps) {
  const { t } = useT();
  return (
    <button
      type="button"
      onClick={() => onOpen("notifications")}
      aria-label={unread ? t("nt.unread", { n: unread }) : t("nt.title")}
      className="btn btn-ghost btn-icon relative"
    >
      <Bell className="h-4 w-4" />
      {unread > 0 && (
        <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-(--solid) px-1 text-[11px] font-semibold text-(--on-solid) tabular-nums">
          {unread}
        </span>
      )}
    </button>
  );
}

function Count({ n }: { n: number }) {
  const { t } = useT();
  if (n === 0) return null;
  return (
    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-(--solid) px-1.5 text-[11px] font-semibold text-(--on-solid) tabular-nums">
      {n}
      <span className="sr-only"> {t("msg.unread")}</span>
    </span>
  );
}

const rowClass = "relative flex h-11 w-full cursor-pointer items-center gap-3.5 px-7 text-left text-sm transition";

export function Sidebar(p: NavProps) {
  const { t } = useT();
  const { pathname } = useLocation();
  const { job, companyJobs } = useJobFilter();
  const { t: text } = useT();
  const target = JOB_PAGES.includes(pathname) ? pathname : "/adaylar";
  const query = job ? `?job=${job.id}` : "";

  return (
    <aside className="glass no-print fixed bottom-5 left-5 top-5 z-30 hidden w-[264px] flex-col overflow-hidden rounded-[30px] pb-4 pt-6 lg:flex">
      <div className="flex items-center justify-between pl-7 pr-5">
        <Logo />
        <BellButton {...p} />
      </div>
      <hr className="hairline mx-7 mb-4 mt-5 shrink-0" />
      <nav aria-label={t("nav.main")}>
        {NAV[p.role].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={JOB_PAGES.includes(to) ? to + query : to}
            className={({ isActive }) => `${rowClass} ${isActive ? "font-medium text-fg" : "text-muted hover:text-fg"}`}
          >
            {({ isActive }) => (
              <>
                {isActive && <Glow />}
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.7} />
                <span className="flex-1">{t(label)}</span>
                {to === "/mesajlar" && <Count n={p.unreadMessages} />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {p.role === "company" && (
        <>
          <hr className="hairline mx-7 my-4 shrink-0" />
          <div className="mb-1 flex items-center justify-between pl-7 pr-5">
            <span className="text-[13px] text-faint">{t("nav.jobList")}</span>
            <button type="button" onClick={() => p.onOpen("job")} aria-label={t("nav.newJob")} className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-muted transition hover:bg-tint/10 hover:text-fg">
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
            {[{ id: "", title: t("nav.allJobs"), closed: false }, ...companyJobs].map((j) => {
              const active = (job?.id ?? "") === j.id && JOB_PAGES.includes(pathname);
              return (
                <Link
                  key={j.id}
                  to={j.id ? `${target}?job=${j.id}` : target}
                  aria-current={active ? "true" : undefined}
                  className={`block truncate px-7 py-2 text-sm transition ${active ? "font-medium text-fg" : "text-muted hover:text-fg"}`}
                >
                  {j.title}
                  {j.closed && <span className="text-faint"> ({text("job.closed")})</span>}
                </Link>
              );
            })}
          </div>
        </>
      )}

      <div className="mt-auto">
        <hr className="hairline mx-7 my-3" />
        <button type="button" onClick={p.onSearch} className={`${rowClass} text-muted hover:text-fg`}>
          <Search className="h-[18px] w-[18px]" strokeWidth={1.7} />
          <span className="flex-1">{t("cmd.title")}</span>
          <kbd className="font-sans text-xs text-faint">Ctrl K</kbd>
        </button>
        <button type="button" onClick={() => p.onOpen("settings")} className={`${rowClass} text-muted hover:text-fg`}>
          <Settings className="h-[18px] w-[18px]" strokeWidth={1.7} />
          {t("nav.settings")}
        </button>
        <button type="button" onClick={p.onLogout} className={`${rowClass} text-muted hover:text-fg`}>
          <LogOut className="h-[18px] w-[18px]" strokeWidth={1.7} />
          {t("nav.logout")}
        </button>
      </div>
    </aside>
  );
}

/** Telefon ve tablette kenar menüsünün yerini tutar. */
export function MobileNav(p: NavProps) {
  const { t } = useT();
  return (
    <>
      <header className="no-print flex items-center justify-between lg:hidden">
        <Logo />
        <div className="flex gap-2">
          <BellButton {...p} />
          <button type="button" onClick={() => p.onOpen("settings")} aria-label={t("nav.settings")} className="btn btn-ghost btn-icon">
            <Settings className="h-4 w-4" />
          </button>
          <button type="button" onClick={p.onLogout} aria-label={t("nav.logout")} className="btn btn-ghost btn-icon">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>
      <nav aria-label={t("nav.main")} className="glass glass-deep no-print fixed inset-x-3 bottom-3 z-40 flex rounded-[26px] p-1.5 lg:hidden">
        {NAV[p.role].filter((n) => !n.wide).map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[20px] text-[11px] transition ${isActive ? "bg-tint/[0.12] text-fg" : "text-muted"}`
            }
          >
            <Icon className="h-[18px] w-[18px]" />
            <span className="max-w-full truncate px-0.5">{t(label)}</span>
            {to === "/mesajlar" && p.unreadMessages > 0 && <span className="absolute right-1/2 top-0.5 -mr-6"><Count n={p.unreadMessages} /></span>}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

/** Kenar menüsünün görünmediği ekranlarda ilan seçimi. */
export function MobileJobSelect() {
  const { t } = useT();
  const { job, companyJobs, pick } = useJobFilter();
  return (
    <select
      value={job?.id ?? ""}
      onChange={(e) => pick(e.target.value)}
      aria-label={t("cand.pickJob")}
      className="select mt-6 !h-11 w-full !px-4 !text-sm lg:hidden"
    >
      <option value="">{t("nav.allJobs")}</option>
      {companyJobs.map((j) => (
        <option key={j.id} value={j.id}>{j.title}{j.closed ? ` (${t("job.closed")})` : ""}</option>
      ))}
    </select>
  );
}
