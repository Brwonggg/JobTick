import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LoginScreen from './screens/LoginScreen';
import RegisterScreen from './screens/RegisterScreen';
import HomeScreen from './screens/HomeScreen';
import SearchScreen from './screens/SearchScreen';
import ProfileScreen from './screens/ProfileScreen';
import AnalyticsScreen from './screens/AnalyticsScreen';
import ApplyScreen from './screens/ApplyScreen';
import LandingPage from './screens/LandingPage';
import TopNav from './components/TopNav';
import './styles/App.css';

function App() {
  return (
    <Router>
      <div className="app-container">
        <TopNav />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/register" element={<RegisterScreen />} />
          <Route path="/home" element={<HomeScreen />} />
          <Route path="/search" element={<SearchScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="/analytics" element={<AnalyticsScreen />} />
          <Route path="/apply/:jobId" element={<ApplyScreen />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
