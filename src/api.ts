/** Thin wrapper around the ConvAI service REST API. */

export interface CreatedAgent {
  agent_id: string;
  name: string | null;
}

/**
 * Creates an agent pre-configured with a `set_background_color` client tool.
 * The tool instructs the LLM to call it whenever the user requests a color change.
 */
export async function createAgent(
  baseUrl: string,
  name: string,
  systemPrompt: string,
  firstMessage: string,
): Promise<CreatedAgent> {
  const url = `${baseUrl.replace(/\/$/, "")}/v1/convai/agents/create`;

  const body = {
    name,
    config: {
      agent: {
        first_message: firstMessage,
        language: "en",
        prompt: {
          prompt: systemPrompt,
          tools: [
            {
              type: "client",
              name: "set_background_color",
              description:
                "Changes the background color of the page to the requested color. " +
                "Call this whenever the user asks to change, set, or pick a background color.",
              parameters: {
                type: "object",
                properties: {
                  color: {
                    type: "string",
                    description:
                      "A valid CSS color value, e.g. '#ff6b6b', 'coral', 'rgb(100,200,50)'.",
                  },
                },
                required: ["color"],
              },
              expects_response: true,
            },
          ],
        },
      },
    },
    tags: ["demo"],
  };

  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Create agent failed ${resp.status}: ${text}`);
  }

  return resp.json();
}

/**
 * Fetches a signed WebSocket URL for the given agent.
 * The @elevenlabs/client SDK can connect directly to this URL.
 */
export async function getSignedUrl(
  baseUrl: string,
  agentId: string,
): Promise<string> {
  const url = `${baseUrl.replace(/\/$/, "")}/v1/convai/conversation/get-signed-url?agent_id=${encodeURIComponent(agentId)}`;
  const resp = await fetch(url);

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`get-signed-url failed ${resp.status}: ${text}`);
  }

  const data = await resp.json();
  return data.signed_url as string;
}
