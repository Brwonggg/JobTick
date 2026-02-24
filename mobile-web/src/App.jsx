import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import AuthScreen from './screens/AuthScreen';
import HomeScreen from './screens/HomeScreen';
import SearchScreen from './screens/SearchScreen';
import ProfileScreen from './screens/ProfileScreen';
import AnalyticsScreen from './screens/AnalyticsScreen';
import ApplyScreen from './screens/ApplyScreen';
import LandingPage from './screens/LandingPage';
import TopNav from './components/TopNav';
import AuthGuard from './components/AuthGuard';
import './styles/App.css';

function App() {
  return (
    <Router>
      <div className="app-container">
        <TopNav />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthScreen />} />
          <Route path="/register" element={<AuthScreen />} />
          <Route path="/home" element={<AuthGuard><HomeScreen /></AuthGuard>} />
          <Route path="/search" element={<AuthGuard><SearchScreen /></AuthGuard>} />
          <Route path="/profile" element={<AuthGuard><ProfileScreen /></AuthGuard>} />
          <Route path="/analytics" element={<AuthGuard><AnalyticsScreen /></AuthGuard>} />
          <Route path="/apply/:jobId" element={<AuthGuard><ApplyScreen /></AuthGuard>} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
