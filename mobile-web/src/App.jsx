import * as Sentry from "@sentry/react";
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AuthenticateWithRedirectCallback } from '@clerk/clerk-react';
import { createContext, useState, Component } from 'react';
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
import SettingsScreen from './screens/SettingsScreen';
import JobDetailScreen from './screens/JobDetailScreen';
import LandingPage from './screens/LandingPage';
import TopNav from './components/TopNav';
import BottomNav from './components/BottomNav';
import UpgradeBanner from './components/UpgradeBanner';
import AuthGuard from './components/AuthGuard';
import { ErrorToastProvider, cleanErrorMessage } from './hooks/useErrorToast';
import './styles/App.css';

export const TailoringContext = createContext(null);
export const JobAddingContext = createContext(null);

function TailoringProvider({ children }) {
  const tailorResume = useAction(api.resumes.tailor);
  const [tailoring, setTailoring] = useState(false);
  const [tailorResult, setTailorResult] = useState(null);
  const [tailorError, setTailorError] = useState(null);
  const [originalResumeData, setOriginalResumeData] = useState(null);

  const startTailor = async (resumeId, jobUrl, resumeData) => {
    setOriginalResumeData(resumeData);
    setTailoring(true);
    setTailorResult(null);
    setTailorError(null);
    try {
      const result = await tailorResume({ resumeId, jobUrl, tailoringLevel: 'rewrite' });
      setTailorResult(result);
    } catch (err) {
      const msg = cleanErrorMessage(err.message) || 'Tailoring failed. Please try again.';
      setTailorError(msg.toLowerCase().includes('rate') || msg.toLowerCase().includes('too many')
        ? 'You\'re tailoring too quickly. Please wait a moment and try again.'
        : msg);
    } finally {
      setTailoring(false);
    }
  };

  const clearTailorResult = () => { setTailorResult(null); setOriginalResumeData(null); setTailorError(null); };

  return (
    <TailoringContext.Provider value={{ tailoring, tailorResult, tailorError, originalResumeData, startTailor, clearTailorResult }}>
      {children}
    </TailoringContext.Provider>
  );
}

function JobAddingProvider({ children }) {
  const addFromUrl = useAction(api.jobActions.addFromUrl);
  const [addingJob, setAddingJob] = useState(false);
  const [addJobError, setAddJobError] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  const handleAddFromUrl = async () => {
    if (!linkUrl.trim()) return;
    setAddingJob(true);
    setAddJobError('');
    try {
      await addFromUrl({ url: linkUrl.trim() });
      setLinkUrl('');
    } catch (err) {
      const msg = cleanErrorMessage(err.message) || 'Failed to add job';
      setAddJobError(msg.toLowerCase().includes('rate') || msg.toLowerCase().includes('too many')
        ? 'You\'re adding jobs too quickly. Please wait a moment and try again.'
        : msg);
    } finally {
      setAddingJob(false);
    }
  };

  return (
    <JobAddingContext.Provider value={{ addingJob, addJobError, setAddJobError, linkUrl, setLinkUrl, handleAddFromUrl }}>
      {children}
    </JobAddingContext.Provider>
  );
}

function AppLayout() {
  const location = useLocation();
  const hideSidebar = ['/', '/login', '/register', '/sso-callback'].includes(location.pathname);

  return (
    <div className="app-container">
      <TopNav />
      {!hideSidebar && <UpgradeBanner />}
      <div className={hideSidebar ? '' : 'app-content'}>
        <ErrorBoundary key={location.pathname}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<AuthScreen />} />
            <Route path="/register" element={<AuthScreen />} />
            <Route path="/sso-callback" element={<AuthenticateWithRedirectCallback />} />
            <Route path="/home" element={<AuthGuard><HomeScreen /></AuthGuard>} />
            <Route path="/daily" element={<AuthGuard><DailyActionsScreen /></AuthGuard>} />
            <Route path="/profile" element={<AuthGuard><ProfileScreen /></AuthGuard>} />
            <Route path="/analytics" element={<AuthGuard><AnalyticsScreen /></AuthGuard>} />
            <Route path="/templates" element={<AuthGuard><TemplatesScreen /></AuthGuard>} />
            <Route path="/resources" element={<AuthGuard><ResourcesScreen /></AuthGuard>} />
            <Route path="/interview-prep" element={<AuthGuard><InterviewPrepScreen /></AuthGuard>} />
            <Route path="/settings" element={<AuthGuard><SettingsScreen /></AuthGuard>} />
            <Route path="/job/:jobId" element={<AuthGuard><JobDetailScreen /></AuthGuard>} />
            <Route path="/apply/:jobId" element={<AuthGuard><ApplyScreen /></AuthGuard>} />
          </Routes>
        </ErrorBoundary>
      </div>
      <BottomNav />
    </div>
  );
}

class ErrorBoundary extends Component {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error) { return { hasError: true, error }; }
  componentDidCatch(err, errorInfo) {
    console.error('App error:', err);
    Sentry.captureException(err, { contexts: { react: { componentStack: errorInfo?.componentStack } } });
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '12px', padding: '24px' }}>
          <p style={{ fontSize: '16px', color: '#555' }}>Something went wrong.</p>
          {this.state.error && (
            <p style={{ fontSize: '13px', color: '#999', maxWidth: '400px', textAlign: 'center', wordBreak: 'break-word' }}>
              {this.state.error.message}
            </p>
          )}
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => this.setState({ hasError: false, error: null })} style={{ padding: '8px 20px', borderRadius: '6px', border: '1px solid #ddd', background: '#fff', color: '#333', cursor: 'pointer' }}>
              Try Again
            </button>
            <button onClick={() => window.location.reload()} style={{ padding: '8px 20px', borderRadius: '6px', border: 'none', background: '#3B82F6', color: '#fff', cursor: 'pointer' }}>
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <Router>
      <ErrorToastProvider>
        <TailoringProvider>
          <JobAddingProvider>
            <AppLayout />
          </JobAddingProvider>
        </TailoringProvider>
      </ErrorToastProvider>
    </Router>
  );
}

export default App;
