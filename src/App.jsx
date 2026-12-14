
import { useState, useEffect } from "react";
import Prediction from "./Prediction";

import FloodMap from "./FloodMap";
import RiskAnalysis from "./RiskAnalysis";
import Alerts from "./Alerts";
import SettingsPage from "./Settings";
import BackendStatus from "./BackendStatus";

import "./App.css";

import {
  LayoutDashboard,
  Map,
  Activity,
  CloudRain,
  Waves,
  AlertTriangle,
  Settings as SettingsIcon,
  Bell,
  Search,
  ArrowUpRight,
  Menu
} from "lucide-react";

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  // Dashboard backend data
  const [dashboardData, setDashboardData] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  // ML prediction states
  const [prediction, setPrediction] = useState(null);
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionError, setPredictionError] = useState("");

  // Fetch historical dataset
  useEffect(() => {
    fetch("https://floodguard-ai-api.onrender.com/api/map-data")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Backend connection failed");
        }
        return response.json();
      })
      .then((data) => {
        if (!data.success) {
          throw new Error(data.message || "Dataset unavailable");
        }

        setDashboardData(data.locations || []);
      })
      .catch((error) => {
        setDashboardError(error.message);
      })
      .finally(() => {
        setDashboardLoading(false);
      });
  }, []);

  // Historical statistics
  const totalRecords = dashboardData.length;

  const floodRecords = dashboardData.filter(
    (item) => Number(item.floodOccurred) === 1
  ).length;

  const noFloodRecords = totalRecords - floodRecords;

  const averageValue = (key) => {
    const values = dashboardData
      .map((item) => Number(item[key]))
      .filter((value) => Number.isFinite(value));

    if (!values.length) return "0.00";

    return (
      values.reduce((sum, value) => sum + value, 0) /
      values.length
    ).toFixed(2);
  };

  const rainfallAverage = averageValue("rainfall");
const waterLevelAverage = averageValue("waterLevel");
const dischargeAverage = averageValue("riverDischarge");

// Actual rainfall values from the backend dataset
const rainfallValues = dashboardData
  .map((item) => Number(item.rainfall))
  .filter((value) => Number.isFinite(value) && value >= 0);

// Divide rainfall values into six ranges for the chart
const rainfallMin = rainfallValues.length
  ? Math.min(...rainfallValues)
  : 0;

const rainfallMax = rainfallValues.length
  ? Math.max(...rainfallValues)
  : 0;

const rainfallBins = Array.from({ length: 6 }, (_, index) => {
  const range = rainfallMax - rainfallMin;
  const lower = rainfallMin + (range * index) / 6;
  const upper = rainfallMin + (range * (index + 1)) / 6;

  const count = rainfallValues.filter((value) =>
    index === 5
      ? value >= lower && value <= upper
      : value >= lower && value < upper
  ).length;

  return {
    label: `${lower.toFixed(0)}–${upper.toFixed(0)}`,
    count
  };
});

const maxRainfallCount = Math.max(
  1,
  ...rainfallBins.map((bin) => bin.count)
);

  const floodShare = totalRecords
    ? ((floodRecords / totalRecords) * 100).toFixed(1)
    : "0.0";

  // Run ML prediction using backend sample
  const runPrediction = async () => {
    try {
      setPredictionLoading(true);
      setPredictionError("");
      setPrediction(null);

      const sampleResponse = await fetch(
        "https://floodguard-ai-api.onrender.com/api/sample"
      );

      if (!sampleResponse.ok) {
        throw new Error("Could not load sample data.");
      }

      const sampleData = await sampleResponse.json();

      const response = await fetch(
        "https://floodguard-ai-api.onrender.com/api/predict",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(sampleData.features)
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error || "Prediction failed."
        );
      }

      setPrediction(result);

    } catch (error) {
      setPredictionError(error.message);
    } finally {
      setPredictionLoading(false);
    }
  };

  // Dashboard statistics
  const stats = [
    {
      title: "Average Rainfall",
      value: `${rainfallAverage} mm`,
      icon: CloudRain,
      status: "Historical average",
      color: "blue"
    },
    {
      title: "Average Water Level",
      value: `${waterLevelAverage} m`,
      icon: Waves,
      status: "Historical average",
      color: "cyan"
    },
    {
      title: "Recorded Flood Share",
      value: `${floodShare}%`,
      icon: AlertTriangle,
      status: `${floodRecords} recorded flood cases`,
      color: "orange"
    },
    {
      title: "Total Records",
      value: totalRecords,
      icon: Bell,
      status: `${noFloodRecords} without recorded flood`,
      color: "purple"
    }
  ];

  return (
    <div className="app-container">

      {/* Sidebar */}
      <aside className="sidebar">

        <div className="logo">
          <div className="logo-icon">
            <Waves size={25} />
          </div>
          <h2>FloodGuard<span>AI</span></h2>
        </div>

        <p className="menu-heading">MAIN MENU</p>

        <nav>
          <a
            className={`nav-item ${
              activePage === "Dashboard" ? "active" : ""
            }`}
            onClick={() => setActivePage("Dashboard")}
          >
            <LayoutDashboard size={19} />
            Dashboard
          </a>

          <a
            className={`nav-item ${
              activePage === "Flood Map" ? "active" : ""
            }`}
            onClick={() => setActivePage("Flood Map")}
          >
            <Map size={19} />
            Flood Map
          </a>

          <a
            className={`nav-item ${
              activePage === "Risk Analysis" ? "active" : ""
            }`}
            onClick={() => setActivePage("Risk Analysis")}
          >
            <Activity size={19} />
            Risk Analysis
          </a>
                    <a
            className={`nav-item ${
              activePage === "AI Prediction" ? "active" : ""
            }`}
            onClick={() => setActivePage("AI Prediction")}
          >
            <Activity size={19} />
            AI Prediction
          </a>

          <a
            className={`nav-item ${
              activePage === "Alerts" ? "active" : ""
            }`}
            onClick={() => setActivePage("Alerts")}
          >
            <Bell size={19} />
            Alerts
          </a>
        </nav>

        <div className="sidebar-bottom">

          <a
            className={`nav-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => setActivePage("Settings")}
          >
            <SettingsIcon size={19} />
            Settings
          </a>

          <div className="system-status">
            <span className="status-dot"></span>
            System Operational
          </div>

        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {activePage === "AI Prediction" ? (
  <Prediction />

) : activePage === "Flood Map" ? (
  <FloodMap />
        ) : activePage === "Risk Analysis" ? (
          <RiskAnalysis />

        ) : activePage === "Alerts" ? (
          <Alerts />

        ) : activePage === "Settings" ? (
          <SettingsPage />

        ) : (

          <>

            {/* Topbar */}
            <header className="topbar">

              <div>
                <p className="welcome-text">
                  Welcome back
                </p>
                <h1>Flood Monitoring Dashboard</h1>
              </div>

              <div className="topbar-actions">

                <button className="icon-button">
                  <Search size={20} />
                </button>

                <button className="icon-button notification-button">
                  <Bell size={20} />
                  <span></span>
                </button>

                <div className="profile">
                  <div className="avatar">SK</div>
                  <div>
                    <strong>Admin</strong>
                    <small>Administrator</small>
                  </div>
                </div>

              </div>
            </header>

            {/* Backend Status */}
            <BackendStatus />

            {dashboardError && (
              <p style={{
                color: "#ef4444",
                padding: "10px"
              }}>
                Dashboard Error: {dashboardError}
              </p>
            )}

            {/* Historical Dataset Status */}
            <section className="location-bar">

              <div>
                <span className="live-dot"></span>

                <strong>HISTORICAL DATA</strong>

                <span className="location-text">
                  Dataset-based monitoring analysis
                </span>
              </div>

              <span className="updated-text">
                {dashboardLoading
                  ? "Loading data..."
                  : "Backend data connected"}
              </span>

            </section>

            {/* ML Model Prediction */}
            <section
              className="panel"
              style={{
                marginBottom: "24px",
                padding: "24px"
              }}
            >

              <div className="panel-header">

                <div>
                  <h3>AI Flood Classification</h3>
                  <p>
                    Prediction generated by the trained
                    machine learning model
                  </p>
                </div>

                <button
                  className="period-button"
                  onClick={runPrediction}
                  disabled={predictionLoading}
                >
                  {predictionLoading
                    ? "Analyzing..."
                    : "Run ML Prediction"}
                </button>

              </div>

              {predictionError && (
                <p style={{
                  color: "#ef4444",
                  marginTop: "15px"
                }}>
                  {predictionError}
                </p>
              )}

              {prediction && (
                <div style={{ marginTop: "20px" }}>

                  <h2 style={{ fontSize: "28px" }}>
                    {prediction.prediction}
                  </h2>

                  <p style={{ marginTop: "6px" }}>
                    Model classification result
                  </p>

                  <div style={{ marginTop: "18px" }}>

                    {Object.entries(
                      prediction.probabilities || {}
                    ).map(([label, value]) => (

                      <div
                        key={label}
                        style={{ marginBottom: "14px" }}
                      >

                        <div style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginBottom: "6px"
                        }}>
                          <strong>{label}</strong>
                          <strong>{value}%</strong>
                        </div>

                        <div style={{
                          background: "#e5e7eb",
                          height: "10px",
                          borderRadius: "10px",
                          overflow: "hidden"
                        }}>

                          <div style={{
                            width: `${value}%`,
                            height: "100%",
                            background: "#0891b2",
                            borderRadius: "10px"
                          }} />

                        </div>

                      </div>
                    ))}

                  </div>

                  <p style={{
                    fontSize: "13px",
                    marginTop: "16px"
                  }}>
                    {prediction.task}
                  </p>

                  <p style={{
                    fontSize: "12px",
                    color: "#d97706",
                    marginTop: "8px"
                  }}>
                    {prediction.warning}
                  </p>

                </div>
              )}

              {!prediction && !predictionError && (
                <p style={{ marginTop: "15px" }}>
                  Click Run ML Prediction to analyze an
                  example dataset record.
                </p>
              )}

            </section>

            {/* Statistics */}
            <section className="stats-grid">

              {stats.map((item, index) => {

                const Icon = item.icon;

                return (
                  <div className="stat-card" key={index}>

                    <div className="stat-top">

                      <div>
                        <p>{item.title}</p>
                        <h2>
                          {dashboardLoading
                            ? "..."
                            : item.value}
                        </h2>
                      </div>

                      <div className={`stat-icon ${item.color}`}>
                        <Icon size={23} />
                      </div>

                    </div>

                    <div className="stat-bottom">
                      <span className="stat-status">
                        {item.status}
                      </span>
                    </div>

                  </div>
                );
              })}

            </section>

           
{/* Charts Section */}
<section className="dashboard-grid">

  {/* Actual Rainfall Distribution */}
  <div className="panel rainfall-panel">

    <div className="panel-header">
      <div>
        <h3>Rainfall Distribution</h3>
        <p>
          Distribution of rainfall across historical dataset records
        </p>
      </div>

      <button className="period-button">
        Historical Data
      </button>
    </div>

    {dashboardLoading ? (
      <p>Loading rainfall data...</p>
    ) : rainfallValues.length === 0 ? (
      <p>No rainfall data available.</p>
    ) : (
      <div style={{
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "space-around",
        height: "220px",
        gap: "12px",
        padding: "20px 5px 5px"
      }}>

        {rainfallBins.map((bin, index) => (
          <div
            key={index}
            style={{
              flex: 1,
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              alignItems: "center",
              gap: "8px"
            }}
          >

            <strong style={{
              fontSize: "12px",
              color: "#22d3ee"
            }}>
              {bin.count}
            </strong>

            <div style={{
              width: "75%",
              height: `${Math.max(
                3,
                (bin.count / maxRainfallCount) * 150
              )}px`,
              background: "linear-gradient(180deg, #22d3ee, #0891b2)",
              borderRadius: "6px 6px 0 0",
              transition: "height 0.3s ease"
            }} />

            <span style={{
              fontSize: "10px",
              color: "#94a3b8",
              textAlign: "center"
            }}>
              {bin.label}
            </span>

          </div>
        ))}

      </div>
    )}

    <div style={{
      display: "flex",
      justifyContent: "space-between",
      marginTop: "15px",
      fontSize: "13px"
    }}>
      <span>Average Rainfall</span>
      <strong>{rainfallAverage} mm</strong>
    </div>

    <p style={{
      fontSize: "12px",
      marginTop: "12px",
      color: "#94a3b8"
    }}>
      Each bar represents the number of dataset records
      within a rainfall range. This is historical data,
      not a daily rainfall forecast.
    </p>

  </div>

  {/* Historical Flood Outcomes */}
  <div className="panel risk-panel">

    <div className="panel-header">
      <div>
        <h3>Historical Flood Outcomes</h3>
        <p>
          Share of records labelled as flood
        </p>
      </div>
    </div>

    <div className="risk-circle">

      <div className="risk-inner">
        <h2>
          {dashboardLoading ? "..." : `${floodShare}%`}
        </h2>
        <span>Recorded Flood Share</span>
      </div>

    </div>

    <div className="risk-description">
      <span className="risk-indicator"></span>
      <p>
        {floodRecords} of {totalRecords} historical
        records have a flood outcome.
      </p>
    </div>

    <div style={{
      marginTop: "20px",
      padding: "15px",
      borderRadius: "10px",
      background: "rgba(34, 211, 238, 0.08)"
    }}>
      <p style={{
        fontSize: "13px",
        color: "#94a3b8"
      }}>
        Average River Discharge
      </p>

      <h2 style={{
        marginTop: "8px",
        fontSize: "25px"
      }}>
        {dashboardLoading ? "..." : dischargeAverage}
      </h2>

      <span style={{
        fontSize: "12px",
        color: "#94a3b8"
      }}>
        Dataset average
      </span>
    </div>

  </div>

</section>


            {/* Recent Alerts */}
            <section className="panel alerts-panel">

              <div className="panel-header">

                <div>
                  <h3>Recent Alerts</h3>
                  <p>
                    System information and dataset notices
                  </p>
                </div>

                <button
                  className="view-all"
                  onClick={() => setActivePage("Alerts")}
                >
                  View all <ArrowUpRight size={16} />
                </button>

              </div>

              <div className="alert-row">

                <div className="alert-icon high">
                  <AlertTriangle size={20} />
                </div>

                <div className="alert-info">
                  <strong>Historical flood records available</strong>
                  <p>
                    {floodRecords} records have a recorded flood outcome.
                  </p>
                </div>

                <span className="alert-tag high-tag">
                  Dataset
                </span>

              </div>

              <div className="alert-row">

                <div className="alert-icon medium">
                  <CloudRain size={20} />
                </div>

                <div className="alert-info">
                  <strong>Historical dataset loaded</strong>
                  <p>
                    {totalRecords} geographical records are available.
                  </p>
                </div>

                <span className="alert-tag medium-tag">
                  Data
                </span>

              </div>

              <div className="alert-row">

                <div className="alert-icon safe">
                  <Activity size={20} />
                </div>

                <div className="alert-info">
                  <strong>Backend connection</strong>
                  <p>
                    {dashboardError
                      ? "Backend connection needs attention."
                      : "Dataset API connection status."}
                  </p>
                </div>

                <span className="alert-tag safe-tag">
                  {dashboardError ? "Error" : "System"}
                </span>

              </div>

            </section>

            <footer>
              FloodGuard AI © 2026 | Intelligent Flood Classification System
            </footer>

          </>

        )}

      </main>

    </div>
  );
}

export default App;
