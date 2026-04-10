import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import Papa from "papaparse";
import L from "leaflet";



/* =======================
   DOT ICON (outside component)
======================= */
const createDotIcon = () =>
  L.divIcon({
    className: "dot-icon",
    html: `<div class="dot"></div>`,
  });

export default function MapView() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [year, setYear] = useState(2026);

  /* =======================
     LOAD CSV DATA
  ======================= */
  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetch(
          "http://localhost:3000/data/historical_events_geocoded.csv"
        );
        const csvText = await res.text();

        Papa.parse(csvText, {
          header: true,
          skipEmptyLines: true,
          complete: (result) => {
            const mapped = result.data
              .map((item, index) => {
                const lat = parseFloat(item.latitude);
                const lon = parseFloat(item.longitude);

                if (isNaN(lat) || isNaN(lon)) return null;

                return {
                  id: item["Sl. No"] || index,
                  title: item["Name of Incident"] || "Untitled Event",
                  year: parseInt(item.Year),
                  date: `${item.Date || ""} ${item.Month || ""} ${item.Year || ""}`,
                  country: item.Country || "Unknown",
                  type: item["Type of Event"] || "Unknown",
                  place: item["Place Name"] || "",
                  impact: item.Impact || "",
                  population: item["Affected Population"] || "",
                  responsible:
                    item["Important Person/Group Responsible"] || "",
                  outcome: item.Outcome || "",
                  position: [lat, lon],
                  wikiUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(item["Name of Incident"] || "")}`,
                };
              })
              .filter(Boolean);

            setEvents(mapped);
            setLoading(false);
          },
        });
      } catch (err) {
        console.error("Error loading CSV:", err);
        setLoading(false);
      }
    };

    loadData();
  }, []);

  /* =======================
     FILTER DATA
  ======================= */
  const filteredEvents = events.filter((event) => {
    const matchesSearch = event.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesYear = event.year && event.year <= year;

    return matchesSearch && matchesYear;
  });

  if (loading) return <p>Loading map...</p>;

  /* =======================
     UI
  ======================= */
  return (
    <div style={{ width: "100vw", height: "100vh", margin: 0, padding: 0 }}>
      {/* SEARCH BOX */}
      <div style={styles.searchBox}>
        <input
          type="text"
          placeholder="Search historical events..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.input}
        />
      </div>

      {/* TIMELINE SLIDER */}
      <div style={styles.sliderBox}>
        <label>Year : {year} </label>
        <input
          type="range"
          min="1800"
          max="2026"
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          style={{ width: "250px" }}
        />
      </div>

      {/* MAP */}
      <MapContainer
        center={[20, 0]}
        zoom={3}
        minZoom={2}
  style={{
    position: "fixed",
    top: 0,
    width: "100vw",
    height: "100vh",
    zIndex: 0,
    background: "#003a7b",

  }}>
        <TileLayer
          url="https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png"
          noWrap={true}
        
          
        />

        {/* MARKERS */}
        {filteredEvents.map((event) => (
          <Marker
            key={event.id}
            position={event.position}
            icon={createDotIcon()}
          >
            <Popup>
              <div style={{ maxWidth: "250px" }}>
                <h3 style={{ marginBottom: "6px" }}>
                <a
                href={event.wikiUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  color: "#1a73e8",
                  textDecoration: "none",
                  cursor: "pointer",
                }}
                >
                  {event.title}
                </a>
                </h3>
                <p>
                  <b>Date:</b> {event.date}
                </p>
                <p>
                  <b>Country:</b> {event.country}
                </p>
                <p>
                  <b>Type:</b> {event.type}
                </p>
                <p>
                  <b>Place:</b> {event.place}
                </p>

                <p>
                  <b>Impact:</b> {event.impact}
                </p>
                <p>
                  <b>Affected:</b> {event.population}
                </p>

                <p>
                  <b>Responsible:</b> {event.responsible}
                </p>
                <p>
                  <b>Outcome:</b> {event.outcome}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

/* =======================
   STYLES
======================= */
const styles = {
  searchBox: {
    position: "absolute",
    top: 10,
    left: 50,
    zIndex: 1000,
    background: "white",
    padding: "8px",
    borderRadius: "8px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
  },

  input: {
    width: "250px",
    padding: "8px",
    border: "none",
    outline: "none",
    fontSize: "14px",
  },

  sliderBox: {
    position: "absolute",
    top: 70,
    left: 50,
    zIndex: 1000,
    background: "white",
    padding: "8px",
    borderRadius: "8px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
  },
};