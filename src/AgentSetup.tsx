import { useState } from "react";
import { createAgent } from "./api";

interface Props {
  baseUrl: string;
  onAgentCreated: (agentId: string) => void;
}

const DEFAULT_PROMPT = `You are a friendly voice assistant with a fun superpower:
you can change the background color of the page.

When the user asks you to change the background to any color,
call the set_background_color tool with a valid CSS color value.
Confirm what you did after calling it. Keep responses short and conversational.`;

const DEFAULT_FIRST_MESSAGE =
  "Hey! I'm your assistant. Ask me to change the background color to anything you like!";

export default function AgentSetup({ baseUrl, onAgentCreated }: Props) {
  const [name, setName] = useState("Color Demo Agent");
  const [systemPrompt, setSystemPrompt] = useState(DEFAULT_PROMPT.trim());
  const [firstMessage, setFirstMessage] = useState(DEFAULT_FIRST_MESSAGE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);

  async function handleCreate() {
    if (!baseUrl) {
      setError("Set the service URL in the header first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const agent = await createAgent(baseUrl, name, systemPrompt, firstMessage);
      setCreatedId(agent.agent_id);
      onAgentCreated(agent.agent_id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h2>Agent Setup</h2>
      </div>

      <div className="sidebar-body">
        <p style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.5 }}>
          Create an agent on the service. It will be pre-configured with a{" "}
          <code
            style={{
              fontSize: 11,
              background: "var(--surface2)",
              padding: "1px 5px",
              borderRadius: 3,
            }}
          >
            set_background_color
          </code>{" "}
          client tool.
        </p>

        <div className="field">
          <label>Agent name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="My agent"
          />
        </div>

        <div className="field">
          <label>System prompt</label>
          <textarea
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            style={{ minHeight: 130 }}
          />
        </div>

        <div className="field">
          <label>First message</label>
          <textarea
            value={firstMessage}
            onChange={(e) => setFirstMessage(e.target.value)}
          />
        </div>

        {error && <div className="error-box">{error}</div>}

        <button
          className="btn btn-primary btn-full"
          onClick={handleCreate}
          disabled={loading || !name.trim()}
        >
          {loading ? "Creating…" : "Create Agent"}
        </button>

        {createdId && (
          <div className="agent-id-box">
            <span className="label">Agent created</span>
            <span className="id">{createdId}</span>
            <span className="hint" style={{ fontSize: 11, color: "var(--muted)" }}>
              Agent ID copied to conversation panel.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
