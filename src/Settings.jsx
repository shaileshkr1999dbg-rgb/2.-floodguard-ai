
import { useEffect, useState } from "react";
import {
  Bell,
  MapPin,
  Shield,
  Save,
  CheckCircle
} from "lucide-react";
import "./Settings.css";

const defaultSettings = {
  notifications: true,
  criticalAlerts: true,
  location: "Bhopal",
  threshold: 100
};

function Settings() {
  const [notifications, setNotifications] = useState(true);
  const [criticalAlerts, setCriticalAlerts] = useState(true);
  const [location, setLocation] = useState("Bhopal");
  const [threshold, setThreshold] = useState(100);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("floodguard-settings");

      if (stored) {
        const settings = {
          ...defaultSettings,
          ...JSON.parse(stored)
        };

        setNotifications(settings.notifications);
        setCriticalAlerts(settings.criticalAlerts);
        setLocation(settings.location);
        setThreshold(settings.threshold);
      }
    } catch {
      console.error("Could not load saved settings.");
    }
  }, []);

  const saveSettings = () => {
    const settings = {
      notifications,
      criticalAlerts,
      location,
      threshold
    };

    try {
      localStorage.setItem(
        "floodguard-settings",
        JSON.stringify(settings)
      );

      setSaved(true);
    } catch {
      alert("Unable to save settings in this browser.");
    }
  };

  return (
    <div className="settings-page">

      <div className="settings-heading">
        <h1>Settings</h1>
        <p>Manage your FloodGuard AI preferences.</p>
      </div>

      <div className="settings-card">

        <div className="settings-section-title">
          <Bell />
          <h2>Notification Preferences</h2>
        </div>

        <div className="setting-row">
          <div>
            <h3>Enable Notifications</h3>
            <p>Enable notification preference.</p>
          </div>

          <input
            type="checkbox"
            checked={notifications}
            onChange={(e) => {
              setNotifications(e.target.checked);
              setSaved(false);
            }}
          />
        </div>

        <div className="setting-row">
          <div>
            <h3>Critical Alerts Only</h3>
            <p>Set preference for critical alerts.</p>
          </div>

          <input
            type="checkbox"
            checked={criticalAlerts}
            onChange={(e) => {
              setCriticalAlerts(e.target.checked);
              setSaved(false);
            }}
          />
        </div>

      </div>

      <div className="settings-card">

        <div className="settings-section-title">
          <MapPin />
          <h2>Monitoring Preferences</h2>
        </div>

        <label>Default Monitoring Location</label>

        <select
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            setSaved(false);
          }}
        >
          <option>Bhopal</option>
          <option>Indore</option>
          <option>Jabalpur</option>
          <option>Gwalior</option>
        </select>

        <label className="threshold-label">
          Rainfall Alert Threshold: {threshold} mm
        </label>

        <input
          className="threshold-slider"
          type="range"
          min="20"
          max="200"
          step="10"
          value={threshold}
          onChange={(e) => {
            setThreshold(Number(e.target.value));
            setSaved(false);
          }}
        />

      </div>

      <div className="settings-card">

        <div className="settings-section-title">
          <Shield />
          <h2>System Information</h2>
        </div>

        <div className="system-info">
          <span>Application</span>
          <strong>FloodGuard AI</strong>
        </div>

        <div className="system-info">
          <span>Version</span>
          <strong>1.0.0</strong>
        </div>

        <div className="system-info">
          <span>Data Mode</span>
          <strong>Historical Dataset</strong>
        </div>

        <div className="system-info">
          <span>Backend</span>
          <strong>Flask API</strong>
        </div>

      </div>

      <button
        className="save-settings"
        onClick={saveSettings}
      >
        <Save size={17} />
        Save Settings
      </button>

      {saved && (
        <p style={{
          color: "#16a34a",
          marginTop: "12px",
          fontSize: "14px"
        }}>
          <CheckCircle
            size={16}
            style={{ verticalAlign: "middle", marginRight: "6px" }}
          />
          Settings saved successfully in this browser.
        </p>
      )}

      <p style={{
        color: "#94a3b8",
        fontSize: "12px",
        marginTop: "12px"
      }}>
        These settings are stored locally in this browser.
        Notification delivery and automatic alert filtering
        are not connected yet.
      </p>

    </div>
  );
}

export default Settings;
