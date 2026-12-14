
import { useEffect, useState } from "react";

function BackendStatus() {
  const [status, setStatus] = useState("Checking...");

  useEffect(() => {
    fetch("https://floodguard-ai-api.onrender.com/api/health")
      .then((response) => response.json())
      .then((data) => {
        setStatus(data.status);
      })
      .catch(() => {
        setStatus("Disconnected");
      });
  }, []);

  return (
    <div style={{
      padding: "15px",
      margin: "15px 0",
      background: "#111e32",
      border: "1px solid #24344b",
      borderRadius: "10px",
      color: "#e2e8f0"
    }}>
      <h3>Backend Connection</h3>
      <p>
        Flask Status:{" "}
        <strong style={{
          color: status === "Running" ? "#4ade80" : "#f87171"
        }}>
          {status}
        </strong>
      </p>
    </div>
  );
}

export default BackendStatus;
