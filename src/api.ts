import { ElevenLabsClient } from "elevenlabs";

export interface CreatedAgent {
  agent_id: string;
  name: string | null;
}

// Stable sentinel ID used to identify "this service's RAG" in the knowledge_base locator.
// The server reads this ID from the stored agent config and routes to searchDatastore.
const KB_LOCATOR_ID = "kangaroo-rag";
const KB_LOCATOR_NAME = "Kangaroo Knowledge Base";

function makeClient(baseUrl: string): ElevenLabsClient {
  return new ElevenLabsClient({
    apiKey: "not-used",
    baseUrl: baseUrl.replace(/\/$/, ""),
  });
}

/**
 * Creates an agent via the ElevenLabs SDK, configured with a knowledge base
 * locator and a set_background_color client tool.
 */
export async function createAgent(
  baseUrl: string,
  name: string,
  systemPrompt: string,
  firstMessage: string,
): Promise<CreatedAgent> {
  const client = makeClient(baseUrl);

  const result = await client.conversationalAi.createAgent({
    name,
    conversation_config: {
      agent: {
        first_message: firstMessage,
        language: "en",
        prompt: {
          prompt: systemPrompt,
          knowledge_base: [
            {
              type: "file",
              id: KB_LOCATOR_ID,
              name: KB_LOCATOR_NAME,
              usage_mode: "auto",
            },
          ],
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
  });

  return { agent_id: result.agent_id, name: name ?? null };
}

/**
 * Fetches a signed WebSocket URL for the given agent via the ElevenLabs SDK.
 */
export async function getSignedUrl(
  baseUrl: string,
  agentId: string,
): Promise<string> {
  const client = makeClient(baseUrl);
  const result = await client.conversationalAi.getSignedUrl({ agent_id: agentId });
  return result.signed_url;
}
