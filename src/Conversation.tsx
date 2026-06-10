import { useCallback, useEffect, useRef, useState } from "react";
import { Conversation as ElevenLabsConversation, VoiceConversation } from "@elevenlabs/client";
import { getSignedUrl } from "./api";
import type { TranscriptEntry } from "./types";

interface Props {
  baseUrl: string;
  agentId: string;
  onBackgroundChange: (color: string) => void;
}

type Status = "idle" | "connecting" | "active" | "error";

// Explicitly call play() on every <audio> element the SDK may have appended.
// Chrome does not reliably honour `audio.autoplay = true` for programmatically
// assigned MediaStream srcObjects — an explicit play() call from a user-gesture
// chain is required.
function resumeAllAudioElements() {
  document.querySelectorAll("audio").forEach((el) => {
    if (el.paused) {
      el.play().catch((err) => {
        console.warn("[ConvAI] audio.play() failed:", err);
      });
    }
  });
}

export default function Conversation({ baseUrl, agentId, onBackgroundChange }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const conversationRef = useRef<VoiceConversation | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll transcript
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  function addEntry(entry: Omit<TranscriptEntry, "id">) {
    setTranscript((prev) => [
      ...prev,
      { ...entry, id: Math.random().toString(36).slice(2) },
    ]);
  }

  const startConversation = useCallback(async () => {
    if (!baseUrl || !agentId) {
      setError("Set the service URL and agent ID first.");
      return;
    }
    setError(null);
    setStatus("connecting");

    // Explicitly request mic before connecting so we can show a clear message.
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      setError(
        "Microphone access was denied. " +
          "Click the 🔒 icon in your browser's address bar and allow microphone access, then try again.",
      );
      setStatus("error");
      return;
    }

    try {
      const signedUrl = await getSignedUrl(baseUrl, agentId);

      const conv = await ElevenLabsConversation.startSession({
        signedUrl,

        clientTools: {
          set_background_color: ({ color }: { color: string }) => {
            onBackgroundChange(color);
            addEntry({
              role: "event",
              text: `Background changed to "${color}"`,
              color,
            });
            return `Background color set to ${color}`;
          },
        },

        onConnect: () => {
          setStatus("active");
          addEntry({ role: "event", text: "Connected" });
          // Chrome does not reliably autoplay <audio> with a MediaStream srcObject.
          // Force-play every audio element the SDK appended to the DOM.
          resumeAllAudioElements();
          // Re-try a second time in case the SDK appends the element slightly after onConnect.
          setTimeout(resumeAllAudioElements, 200);
        },

        onDebug: (info: unknown) => {
          console.log("[ElevenLabs SDK]", JSON.stringify(info));
        },

        onDisconnect: () => {
          setStatus("idle");
          addEntry({ role: "event", text: "Disconnected" });
          conversationRef.current = null;
        },

        onError: (msg: string) => {
          setError(msg);
          setStatus("error");
        },

        onMessage: ({ message, source }: { message: string; source: string }) => {
          addEntry({
            role: source === "user" ? "user" : "agent",
            text: message,
          });
        },

        onModeChange: ({ mode }: { mode: string }) => {
          addEntry({ role: "event", text: `Mode: ${mode}` });
          // Mute the microphone while the bot is speaking so the bot's own audio
          // played through speakers cannot reach the server's Silero VAD and
          // trigger spurious InterruptionFrames that cut audio mid-word.
          conversationRef.current?.setMicMuted(mode === "speaking");
        },
      }) as VoiceConversation;

      conversationRef.current = conv;
    } catch (e) {
      setError((e as Error).message);
      setStatus("error");
    }
  }, [baseUrl, agentId, onBackgroundChange]);

  async function endConversation() {
    await conversationRef.current?.endSession();
    conversationRef.current = null;
    setStatus("idle");
  }

  const statusLabel: Record<Status, string> = {
    idle: "Idle",
    connecting: "Connecting…",
    active: "Live",
    error: "Error",
  };

  const dotClass: Record<Status, string> = {
    idle: "idle",
    connecting: "loading",
    active: "active",
    error: "error",
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2>Conversation</h2>
        <div className="controls">
          <span className="status-label">
            <span className={`status-dot ${dotClass[status]}`} />
            {statusLabel[status]}
          </span>
          {status === "idle" || status === "error" ? (
            <button
              className="btn btn-primary"
              onClick={startConversation}
              disabled={!agentId || (status !== "idle" && status !== "error")}
            >
              Start
            </button>
          ) : (
            <button
              className="btn btn-danger"
              onClick={endConversation}
              disabled={status === "connecting"}
            >
              End
            </button>
          )}
        </div>
      </div>

      {!agentId && (
        <div style={{ padding: "12px 24px" }}>
          <div className="error-box" style={{ borderColor: "var(--yellow)", color: "#fde68a", background: "rgba(245,158,11,0.1)" }}>
            Create an agent first, or paste an existing agent ID above.
          </div>
        </div>
      )}

      {error && (
        <div style={{ padding: "8px 24px 0" }}>
          <div className="error-box">{error}</div>
        </div>
      )}

      {transcript.length === 0 ? (
        <div className="transcript-empty">
          <div className="icon">🎙️</div>
          <div>Start a conversation to see the transcript</div>
        </div>
      ) : (
        <div className="transcript">
          {transcript.map((entry) => (
            <div key={entry.id} className={`message ${entry.role}`}>
              <div className="message-bubble">
                {entry.text}
                {entry.color && (
                  <span
                    className="color-swatch"
                    style={{ background: entry.color }}
                  />
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
}
