import { useEffect, useRef, useState } from "react";
import AgentSetup from "./AgentSetup";
import Conversation from "./Conversation";

const STORAGE_KEY_URL = "convai_base_url";

const URL_PRESETS = [
  "http://localhost:8000",
  "https://agent-service-469870707735.australia-southeast1.run.app",
];

export default function App() {
  const [baseUrl, setBaseUrl] = useState(
    () => localStorage.getItem(STORAGE_KEY_URL) ?? "http://localhost:8000",
  );
  const [agentId, setAgentId] = useState("");
  const [bgColor, setBgColor] = useState<string | null>(null);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_URL, baseUrl);
  }, [baseUrl]);

  // Apply background color to body via CSS variable
  useEffect(() => {
    if (bgColor) {
      document.body.style.setProperty("--page-bg", bgColor);
    } else {
      document.body.style.removeProperty("--page-bg");
    }
  }, [bgColor]);

  function handleAgentCreated(id: string) {
    setAgentId(id);
  }

  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="app">
      <header>
        <h1>ConvAI Demo</h1>
        <span className="badge">@elevenlabs/client</span>

        {/* URL config */}
        <div className="field" style={{ flexDirection: "row", alignItems: "center", gap: 6, marginLeft: "auto" }}>
          <label style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap" }}>
            Service URL
          </label>
          <select
            value={URL_PRESETS.includes(baseUrl) ? baseUrl : "custom"}
            onChange={(e) => {
              if (e.target.value !== "custom") setBaseUrl(e.target.value);
            }}
            style={{
              background: "var(--surface2)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              color: "var(--text)",
              padding: "5px 8px",
              fontSize: 13,
              outline: "none",
              cursor: "pointer",
            }}
          >
            <option value="http://localhost:8000">localhost:8000</option>
            <option value="https://agent-service-469870707735.australia-southeast1.run.app">GCP</option>
            <option value="custom">custom…</option>
          </select>
          <input
            ref={inputRef}
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            style={{
              background: "var(--surface2)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              color: "var(--text)",
              padding: "5px 10px",
              fontSize: 13,
              fontFamily: "ui-monospace, monospace",
              outline: "none",
              width: 240,
            }}
            placeholder="http://localhost:8000"
          />
        </div>

        {/* Agent ID override */}
        <div className="field" style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <label style={{ fontSize: 12, color: "var(--muted)", whiteSpace: "nowrap" }}>
            Agent ID
          </label>
          <input
            value={agentId}
            onChange={(e) => setAgentId(e.target.value)}
            style={{
              background: "var(--surface2)",
              border: "1px solid var(--border)",
              borderRadius: 6,
              color: "var(--text)",
              padding: "5px 10px",
              fontSize: 13,
              fontFamily: "ui-monospace, monospace",
              outline: "none",
              width: 240,
            }}
            placeholder="paste or create below"
          />
        </div>

        {bgColor && (
          <button
            className="btn btn-secondary"
            style={{ fontSize: 12, padding: "5px 10px" }}
            onClick={() => setBgColor(null)}
          >
            Reset BG
          </button>
        )}
      </header>

      <div className="main-grid">
        <AgentSetup baseUrl={baseUrl} onAgentCreated={handleAgentCreated} />
        <Conversation
          baseUrl={baseUrl}
          agentId={agentId}
          onBackgroundChange={setBgColor}
        />
      </div>
    </div>
  );
}
