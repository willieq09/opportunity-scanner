import { useState } from "react";
import axios from "axios";

function App() {
  const [businessName, setBusinessName] = useState("");
  const [website, setWebsite] = useState("");
  const [problem, setProblem] = useState("");
  const [aiMessage, setAiMessage] = useState("");
  const [email, setEmail] = useState("");

  const [discoverLoading, setDiscoverLoading] = useState(false);
  const [discoveredBusinesses, setDiscoveredBusinesses] = useState([]);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [discoverError, setDiscoverError] = useState(null);

  // Manual message generation
  const generateMessage = async () => {
    try {
      const res = await axios.post("http://localhost:5000/generate", {
        businessName,
        website,
        problem,
      });
      setAiMessage(res.data.message);
    } catch (err) {
      console.error(err);
      alert("Error generating message");
    }
  };

  // Save manual lead
  const saveLead = async () => {
    try {
      await axios.post("http://localhost:5000/leads", {
        businessName,
        website,
        email,
        problem,
        aiMessage,
      });
      alert("Lead saved!");
    } catch (err) {
      console.error(err);
      alert("Error saving lead");
    }
  };

  // Discover CSV leads with live progress
  const discoverLeads = async () => {
    setDiscoverLoading(true);
    setDiscoverError(null);
    setDiscoveredBusinesses([]);
    setProgress({ current: 0, total: 0 });

    try {
      // Ask backend to return one row at a time (simulate progress)
      const res = await axios.get("http://localhost:5000/discover");
      const businesses = res.data.businesses;
      setProgress({ current: 0, total: businesses.length });

      for (let i = 0; i < businesses.length; i++) {
        setDiscoveredBusinesses((prev) => [...prev, businesses[i]]);
        setProgress({ current: i + 1, total: businesses.length });
        // Optional: small delay to make progress visible
        await new Promise((r) => setTimeout(r, 50));
      }
    } catch (err) {
      console.error(err);
      setDiscoverError("Failed to fetch businesses from CSV");
    } finally {
      setDiscoverLoading(false);
    }
  };

  const progressPercent =
    progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0;

  return (
    <div style={{ padding: "40px", fontFamily: "Arial" }}>
      <h1>Opportunity Scanner</h1>

      <h2>Manual Lead Entry</h2>
      <input
        placeholder="Business Name"
        value={businessName}
        onChange={(e) => setBusinessName(e.target.value)}
      />
      <br /><br />

      <input
        placeholder="Website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
      />
      <br /><br />

      <input
        placeholder="Email (optional)"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <br /><br />

      <input
        placeholder="Problem Detected (e.g. No SEO)"
        value={problem}
        onChange={(e) => setProblem(e.target.value)}
      />
      <br /><br />

      <button onClick={generateMessage}>Generate AI Outreach</button>
      <br /><br />

      <p>{aiMessage}</p>
      <button onClick={saveLead}>Save Lead</button>

      <hr style={{ margin: "40px 0" }} />

      <h2>Bulk Discovery from CSV</h2>
      <button onClick={discoverLeads} disabled={discoverLoading}>
        {discoverLoading ? "Discovering..." : "Discover Leads"}
      </button>

      {discoverError && <p style={{ color: "red" }}>{discoverError}</p>}

      {discoverLoading && (
        <div style={{ marginTop: 10 }}>
          <div
            style={{
              width: "100%",
              backgroundColor: "#eee",
              height: "20px",
              borderRadius: "10px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${progressPercent}%`,
                height: "100%",
                backgroundColor: "#4caf50",
                transition: "width 0.2s",
              }}
            />
          </div>
          <p>
            {progress.current} / {progress.total} leads processed ({progressPercent}%)
          </p>
        </div>
      )}

      {discoveredBusinesses.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3>Discovered Leads:</h3>
          <ul>
            {discoveredBusinesses.map((b, idx) => (
              <li key={idx}>
                <strong>{b.businessName}</strong> - {b.website} - {b.email || "No email"} - {b.problem}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default App;