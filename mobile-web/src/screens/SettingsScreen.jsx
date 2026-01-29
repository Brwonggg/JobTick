import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function SettingsScreen() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState({
    notifications: {
      email: true,
      push: true,
      jobAlerts: true,
      applicationUpdates: true,
      weeklyReport: false,
    },
    privacy: {
      profileVisible: true,
      shareData: false,
    },
    preferences: {
      theme: 'light',
      language: 'en',
      currency: 'SGD',
    },
  });

  const [expanded, setExpanded] = useState({
    preferences: false,
    account: false,
    support: false,
  });

  const toggleSection = (section) => {
    setExpanded(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const handleToggle = (category, setting) => {
    setSettings({
      ...settings,
      [category]: {
        ...settings[category],
        [setting]: !settings[category][setting],
      },
    });
  };

  const handleSelect = (category, setting, value) => {
    setSettings({
      ...settings,
      [category]: {
        ...settings[category],
        [setting]: value,
      },
    });
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('token_type');
    navigate('/login');
  };

  return (
    <div className="screen">
      {/* Notifications - Always Expanded */}
      <div className="card card-compact">
        <div className="card-title-static">Notifications</div>
        <div className="settings-list">
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-label">Email Notifications</div>
              <div className="setting-desc">Receive updates via email</div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.notifications.email}
                onChange={() => handleToggle('notifications', 'email')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-label">Push Notifications</div>
              <div className="setting-desc">Get instant alerts on your device</div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.notifications.push}
                onChange={() => handleToggle('notifications', 'push')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-label">Job Alerts</div>
              <div className="setting-desc">Notify me of new matching jobs</div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.notifications.jobAlerts}
                onChange={() => handleToggle('notifications', 'jobAlerts')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-label">Application Updates</div>
              <div className="setting-desc">Status changes on applications</div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.notifications.applicationUpdates}
                onChange={() => handleToggle('notifications', 'applicationUpdates')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-label">Weekly Report</div>
              <div className="setting-desc">Summary of your job search activity</div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.notifications.weeklyReport}
                onChange={() => handleToggle('notifications', 'weeklyReport')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {/* Privacy - Always Expanded */}
      <div className="card card-compact">
        <div className="card-title-static">Privacy</div>
        <div className="settings-list">
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-label">Profile Visible to Recruiters</div>
              <div className="setting-desc">Let employers discover your profile</div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.privacy.profileVisible}
                onChange={() => handleToggle('privacy', 'profileVisible')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-label">Share Anonymous Data</div>
              <div className="setting-desc">Help improve JobTailor with usage data</div>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.privacy.shareData}
                onChange={() => handleToggle('privacy', 'shareData')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </div>
      </div>

      {/* Preferences */}
      <div className="card card-compact">
        <button className="section-header" onClick={() => toggleSection('preferences')}>
          <span className="card-title">Preferences</span>
          <span className={`chevron ${expanded.preferences ? 'expanded' : ''}`}>›</span>
        </button>
        {expanded.preferences && <div className="settings-list">
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-label">Theme</div>
            </div>
            <select
              className="setting-select"
              value={settings.preferences.theme}
              onChange={(e) => handleSelect('preferences', 'theme', e.target.value)}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System</option>
            </select>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-label">Language</div>
            </div>
            <select
              className="setting-select"
              value={settings.preferences.language}
              onChange={(e) => handleSelect('preferences', 'language', e.target.value)}
            >
              <option value="en">English</option>
              <option value="zh">中文</option>
              <option value="ms">Bahasa Melayu</option>
              <option value="ta">தமிழ்</option>
            </select>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <div className="setting-label">Currency</div>
            </div>
            <select
              className="setting-select"
              value={settings.preferences.currency}
              onChange={(e) => handleSelect('preferences', 'currency', e.target.value)}
            >
              <option value="SGD">SGD ($)</option>
              <option value="USD">USD ($)</option>
              <option value="MYR">MYR (RM)</option>
            </select>
          </div>
        </div>}
      </div>

      {/* Account Actions */}
      <div className="card card-compact">
        <button className="section-header" onClick={() => toggleSection('account')}>
          <span className="card-title">Account</span>
          <span className={`chevron ${expanded.account ? 'expanded' : ''}`}>›</span>
        </button>
        {expanded.account && <div className="settings-list">
          <button className="setting-button" onClick={() => navigate('/profile')}>
            <span>Edit Profile</span>
            <span className="arrow">→</span>
          </button>
          <button className="setting-button">
            <span>Change Password</span>
            <span className="arrow">→</span>
          </button>
          <button className="setting-button">
            <span>Manage Subscription</span>
            <span className="arrow">→</span>
          </button>
          <button className="setting-button">
            <span>Download My Data</span>
            <span className="arrow">→</span>
          </button>
        </div>}
      </div>

      {/* Support */}
      <div className="card card-compact">
        <button className="section-header" onClick={() => toggleSection('support')}>
          <span className="card-title">Support</span>
          <span className={`chevron ${expanded.support ? 'expanded' : ''}`}>›</span>
        </button>
        {expanded.support && <div className="settings-list">
          <button className="setting-button">
            <span>Help Center</span>
            <span className="arrow">→</span>
          </button>
          <button className="setting-button">
            <span>Contact Support</span>
            <span className="arrow">→</span>
          </button>
          <button className="setting-button">
            <span>Report a Bug</span>
            <span className="arrow">→</span>
          </button>
          <button className="setting-button">
            <span>Terms of Service</span>
            <span className="arrow">→</span>
          </button>
          <button className="setting-button">
            <span>Privacy Policy</span>
            <span className="arrow">→</span>
          </button>
        </div>}
      </div>

      {/* Logout */}
      <button
        onClick={handleLogout}
        style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '16px', fontWeight: '600', cursor: 'pointer', padding: '14px 0', marginTop: '8px', width: '100%', textAlign: 'center' }}
      >
        Logout
      </button>
    </div>
  );
}

export default SettingsScreen;
