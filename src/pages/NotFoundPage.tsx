import { Link } from "react-router-dom";
import { Empty } from "../components/ui/PageHead";
import { useT } from "../lib/prefs";

export default function NotFoundPage() {
  const { t } = useT();
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div aria-hidden="true" className="backdrop" />
      <div className="relative w-full max-w-lg">
        <Empty title={t("nf.title")}><Link to="/" className="btn btn-solid">{t("nf.home")}</Link></Empty>
      </div>
    </main>
  );
}
