import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import AuthScreen from './screens/AuthScreen';
import HomeScreen from './screens/HomeScreen';
import ProfileScreen from './screens/ProfileScreen';
import AnalyticsScreen from './screens/AnalyticsScreen';
import ApplyScreen from './screens/ApplyScreen';
import TemplatesScreen from './screens/TemplatesScreen';
import ResourcesScreen from './screens/ResourcesScreen';
import DailyActionsScreen from './screens/DailyActionsScreen';
import LandingPage from './screens/LandingPage';
import TopNav from './components/TopNav';
import AuthGuard from './components/AuthGuard';
import './styles/App.css';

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
          <Route path="/apply/:jobId" element={<AuthGuard><ApplyScreen /></AuthGuard>} />
        </Routes>
      </div>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppLayout />
    </Router>
  );
}

export default App;
