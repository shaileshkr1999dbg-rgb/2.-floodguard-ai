
import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup
} from "react-leaflet";

import "leaflet/dist/leaflet.css";
import "./FloodMap.css";

function FloodMap() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("https://floodguard-ai-api.onrender.com/api/map-data")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Unable to fetch map data");
        }
        return response.json();
      })
      .then((data) => {
        if (!data.success) {
          throw new Error(data.message || "Map data unavailable");
        }
        setLocations(data.locations || []);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const validLocations = locations.filter((location) =>
    Number.isFinite(Number(location.latitude)) &&
    Number.isFinite(Number(location.longitude)) &&
    Number(location.latitude) >= -90 &&
    Number(location.latitude) <= 90 &&
    Number(location.longitude) >= -180 &&
    Number(location.longitude) <= 180
  );

  const floodCount = validLocations.filter(
    (location) => Number(location.floodOccurred) === 1
  ).length;

  const noFloodCount = validLocations.length - floodCount;

  return (
    <div className="flood-map-container">
      <div className="map-header">
        <div>
          <h2>Flood Monitoring Map</h2>
          <p>Geographical view of historical dataset records</p>
        </div>
        <span className="map-status">HISTORICAL DATA</span>
      </div>

      <div className="map-stats">
        <div className="map-stat">
          <h3>{validLocations.length}</h3>
          <p>Total Records</p>
        </div>

        <div className="map-stat">
          <h3>{floodCount}</h3>
          <p>Recorded Flood</p>
        </div>

        <div className="map-stat">
          <h3>{noFloodCount}</h3>
          <p>No Flood Recorded</p>
        </div>
      </div>

      {loading && <p>Loading map data...</p>}

      {error && <p className="map-error">{error}</p>}

      <MapContainer
        center={[22.5, 82]}
        zoom={5}
        scrollWheelZoom={true}
        style={{ height: "450px", width: "100%", borderRadius: "12px" }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {validLocations.map((location, index) => {
          const flooded = Number(location.floodOccurred) === 1;

          return (
            <CircleMarker
              key={index}
              center={[
                Number(location.latitude),
                Number(location.longitude)
              ]}
              radius={6}
              pathOptions={{
                color: flooded ? "#ef4444" : "#22c55e",
                fillColor: flooded ? "#ef4444" : "#22c55e",
                fillOpacity: 0.7
              }}
            >
              <Popup>
                <strong>{location.status}</strong>
                <br />
                Rainfall: {location.rainfall} mm
                <br />
                Water Level: {location.waterLevel} m
                <br />
                River Discharge: {location.riverDischarge} m³/s
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>

      <p className="map-disclaimer">
        Historical dataset records only. These are not live monitoring
        readings or real-time flood warnings.
      </p>
    </div>
  );
}

export default FloodMap;
