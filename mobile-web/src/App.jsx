import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { createContext, useState } from 'react';
import { useAction } from 'convex/react';
import { api } from '../convex/_generated/api';
import AuthScreen from './screens/AuthScreen';
import HomeScreen from './screens/HomeScreen';
import ProfileScreen from './screens/ProfileScreen';
import AnalyticsScreen from './screens/AnalyticsScreen';
import ApplyScreen from './screens/ApplyScreen';
import TemplatesScreen from './screens/TemplatesScreen';
import ResourcesScreen from './screens/ResourcesScreen';
import DailyActionsScreen from './screens/DailyActionsScreen';
import InterviewPrepScreen from './screens/InterviewPrepScreen';
import LandingPage from './screens/LandingPage';
import TopNav from './components/TopNav';
import AuthGuard from './components/AuthGuard';
import './styles/App.css';

export const TailoringContext = createContext(null);

function TailoringProvider({ children }) {
  const tailorResume = useAction(api.resumes.tailor);
  const [tailoring, setTailoring] = useState(false);
  const [tailorResult, setTailorResult] = useState(null);
  const [originalResumeData, setOriginalResumeData] = useState(null);

  const startTailor = async (resumeId, jobUrl, resumeData) => {
    setOriginalResumeData(resumeData);
    setTailoring(true);
    setTailorResult(null);
    try {
      const result = await tailorResume({ resumeId, jobUrl, tailoringLevel: 'rewrite' });
      setTailorResult(result);
    } catch (err) {
      alert(err.message || 'Tailoring failed. Please try again.');
    } finally {
      setTailoring(false);
    }
  };

  const clearTailorResult = () => { setTailorResult(null); setOriginalResumeData(null); };

  return (
    <TailoringContext.Provider value={{ tailoring, tailorResult, originalResumeData, startTailor, clearTailorResult }}>
      {children}
    </TailoringContext.Provider>
  );
}

function AppLayout() {
  const location = useLocation();
  const hideSidebar = ['/', '/login', '/register'].includes(location.pathname);

  return (
    <div className="app-container">
      <TopNav />
      <div className={hideSidebar ? '' : 'app-content'}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthScreen />} />
          <Route path="/register" element={<AuthScreen />} />
          <Route path="/home" element={<AuthGuard><HomeScreen /></AuthGuard>} />
          <Route path="/daily" element={<AuthGuard><DailyActionsScreen /></AuthGuard>} />
          <Route path="/profile" element={<AuthGuard><ProfileScreen /></AuthGuard>} />
          <Route path="/analytics" element={<AuthGuard><AnalyticsScreen /></AuthGuard>} />
          <Route path="/templates" element={<AuthGuard><TemplatesScreen /></AuthGuard>} />
          <Route path="/resources" element={<AuthGuard><ResourcesScreen /></AuthGuard>} />
          <Route path="/interview-prep" element={<AuthGuard><InterviewPrepScreen /></AuthGuard>} />
          <Route path="/apply/:jobId" element={<AuthGuard><ApplyScreen /></AuthGuard>} />
        </Routes>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <TailoringProvider>
        <AppLayout />
      </TailoringProvider>
    </Router>
  );
}

export default App;
