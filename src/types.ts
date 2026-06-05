export interface AgentConfig {
  name: string;
  systemPrompt: string;
  firstMessage: string;
}

export interface TranscriptEntry {
  id: string;
  role: "user" | "agent" | "event";
  text: string;
  color?: string; // set when a background-color tool call happened
}
