import { BrowserRouter, Route, Routes } from "react-router-dom";
import Shell, { Only } from "./components/shell/Shell";
import AccuracyPage from "./pages/AccuracyPage";
import ApplicationsPage from "./pages/ApplicationsPage";
import BoardPage from "./pages/BoardPage";
import CalendarPage from "./pages/CalendarPage";
import CandidatePage from "./pages/CandidatePage";
import CandidatesPage from "./pages/CandidatesPage";
import GitHubReturnPage from "./pages/GitHubReturnPage";
import JobPage from "./pages/JobPage";
import JobsPage from "./pages/JobsPage";
import LandingAuthPage from "./pages/LandingAuthPage";
import MarketPage from "./pages/MarketPage";
import MessagesPage from "./pages/MessagesPage";
import MyEvidencePage from "./pages/MyEvidencePage";
import NotFoundPage from "./pages/NotFoundPage";
import OverviewPage from "./pages/OverviewPage";
import PrivacyPage from "./pages/PrivacyPage";
import PublicProfilePage from "./pages/PublicProfilePage";
import TailoredCvPage from "./pages/TailoredCvPage";
import TalentPage from "./pages/TalentPage";
import TalentProfilePage from "./pages/TalentProfilePage";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingAuthPage />} />
        <Route path="/github" element={<GitHubReturnPage />} />
        <Route path="/dogruluk" element={<AccuracyPage />} />
        <Route path="/gizlilik" element={<PrivacyPage />} />
        <Route path="/p/:id" element={<PublicProfilePage />} />
        <Route path="/ilanlar/:id/cv" element={<TailoredCvPage />} />
        <Route element={<Shell />}>
          <Route element={<Only role="company" />}>
            <Route path="/adaylar" element={<CandidatesPage />} />
            <Route path="/adaylar/:id" element={<CandidatePage />} />
            <Route path="/yetenek" element={<TalentPage />} />
            <Route path="/yetenek/:id" element={<TalentProfilePage />} />
            <Route path="/pano" element={<BoardPage />} />
            <Route path="/ozet" element={<OverviewPage />} />
          </Route>
          <Route element={<Only role="candidate" />}>
            <Route path="/ilanlar" element={<JobsPage />} />
            <Route path="/ilanlar/:id" element={<JobPage />} />
            <Route path="/piyasa" element={<MarketPage />} />
            <Route path="/kanitlarim" element={<MyEvidencePage />} />
            <Route path="/basvurular" element={<ApplicationsPage />} />
          </Route>
          <Route path="/takvim" element={<CalendarPage />} />
          <Route path="/mesajlar" element={<MessagesPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
