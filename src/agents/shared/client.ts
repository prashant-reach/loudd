import Anthropic from "@anthropic-ai/sdk";

/**
 * LLM transport for every Loudd agent.
 *
 * The provider is chosen by env; the request shape is identical either way
 * (Anthropic Messages API), so agents never care which one is active:
 *
 *   • Anthropic API (default) — set ANTHROPIC_API_KEY.
 *   • Amazon Bedrock — set AWS_BEARER_TOKEN_BEDROCK (a Bedrock API key) and
 *     optionally BEDROCK_REGION. Uses the bedrock-runtime InvokeModel endpoint
 *     with cross-region inference-profile IDs (e.g. us.anthropic.<model>).
 *
 * If both are set, LLM_PROVIDER=anthropic|bedrock decides (default: anthropic).
 * Model IDs are normalized to the active provider, so the same MODEL_HEAVY /
 * MODEL_LIGHT values work on both.
 */

const bedrockKey =
  process.env.AWS_BEARER_TOKEN_BEDROCK || process.env.BEDROCK_API_KEY || "";
const anthropicKey = process.env.ANTHROPIC_API_KEY || "";
const requestedProvider = (process.env.LLM_PROVIDER || "").toLowerCase();

export const llmProvider: "anthropic" | "bedrock" | "none" =
  requestedProvider === "bedrock" && bedrockKey
    ? "bedrock"
    : requestedProvider === "anthropic" && anthropicKey
      ? "anthropic"
      : anthropicKey
        ? "anthropic"
        : bedrockKey
          ? "bedrock"
          : "none";
const useBedrock = llmProvider === "bedrock";

const bedrockRegion =
  process.env.BEDROCK_REGION || process.env.AWS_REGION || "us-east-1";

if (llmProvider === "none") {
  console.warn(
    "[loudd] No LLM credentials set (ANTHROPIC_API_KEY or AWS_BEARER_TOKEN_BEDROCK). Agent calls will fail until one is set.",
  );
}

export const anthropic = new Anthropic({ apiKey: anthropicKey, maxRetries: 3 });

// Use `||` (not `??`) so an empty-string env var (common on hosting dashboards)
// falls back to the default instead of sending model:"".
export const models = {
  heavy: process.env.MODEL_HEAVY || "claude-opus-5-5",
  light: process.env.MODEL_LIGHT || "claude-sonnet-5-5",
};

const PROFILE_RE = /^(us|eu|apac|us-gov|global)\.anthropic\./;

/** Adapt a model id to the active provider (Bedrock profile id <-> bare Anthropic id). */
function normalizeModelId(model: string): string {
  if (useBedrock) {
    if (PROFILE_RE.test(model)) return model; // already a profile id
    const bare = model.replace(/^anthropic\./, "");
    return `us.anthropic.${bare}`; // claude-opus-5 -> us.anthropic.claude-opus-5
  }
  // Direct Anthropic: strip any inference-profile / anthropic. prefix.
  return model.replace(PROFILE_RE, "").replace(/^anthropic\./, "");
}

/**
 * `temperature` is rejected (HTTP 400 "temperature is deprecated for this model") by
 * the newer reasoning models — the 5-family and opus 4.7/4.8. Verified on Bedrock:
 * opus-5 rejects it, sonnet-4-6 accepts it. We strip it for the rejecters.
 */
function modelAcceptsTemperature(model: string): boolean {
  const m = model.toLowerCase();
  const noTemp = [
    "opus-5",
    "opus-4-7",
    "opus-4.7",
    "opus-4-8",
    "opus-4.8",
    "sonnet-5",
    "fable-5",
    "mythos-5",
  ];
  return !noTemp.some((x) => m.includes(x));
}

type MessagesBody = Anthropic.Messages.MessageCreateParamsNonStreaming;

/**
 * Single dispatch point for every agent call. Normalizes the model id, strips
 * temperature where unsupported, and sends through Bedrock (bearer token) or the
 * Anthropic SDK. Returns the standard Anthropic Message either way — Bedrock
 * InvokeModel responds with the same JSON shape.
 */
export async function createMessage(
  body: MessagesBody,
): Promise<Anthropic.Messages.Message> {
  const model = normalizeModelId(body.model);
  const safeBody: MessagesBody = { ...body, model };
  if (safeBody.temperature !== undefined && !modelAcceptsTemperature(model)) {
    delete safeBody.temperature;
  }

  if (!useBedrock) {
    return anthropic.messages.create(safeBody);
  }

  const { model: bedrockModel, ...rest } = safeBody;
  const url = `https://bedrock-runtime.${bedrockRegion}.amazonaws.com/model/${encodeURIComponent(
    bedrockModel,
  )}/invoke`;
  return bedrockInvoke(url, { anthropic_version: "bedrock-2023-05-31", ...rest });
}

async function bedrockInvoke(
  url: string,
  body: Record<string, unknown>,
): Promise<Anthropic.Messages.Message> {
  const maxAttempts = 4;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${bedrockKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
        cache: "no-store",
      });
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxAttempts) {
        await sleep(backoffMs(attempt));
        continue;
      }
      throw lastError;
    }

    if (res.ok) {
      return (await res.json()) as Anthropic.Messages.Message;
    }

    const detail = await res.text().catch(() => "");
    // Retry on throttling (429) and transient server errors (5xx incl. 529).
    const retryable = res.status === 429 || res.status >= 500;
    if (retryable && attempt < maxAttempts) {
      lastError = new Error(`Bedrock ${res.status}: ${detail}`);
      await sleep(backoffMs(attempt));
      continue;
    }
    throw new Error(`Bedrock InvokeModel failed (${res.status}): ${detail}`);
  }

  throw lastError ?? new Error("Bedrock InvokeModel failed");
}

function backoffMs(attempt: number): number {
  // 0.5s, 1s, 2s, ... plus a little jitter to avoid a thundering herd.
  return 500 * 2 ** (attempt - 1) + Math.floor(Math.random() * 250);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function callStructured<T>(opts: {
  model: string;
  system: string;
  userMessage: string;
  toolName: string;
  toolDescription: string;
  schema: Record<string, unknown>;
  maxTokens?: number;
  temperature?: number;
}): Promise<T> {
  const response = await createMessage({
    model: opts.model,
    max_tokens: opts.maxTokens ?? 4096,
    temperature: opts.temperature ?? 0.7,
    system: opts.system,
    tools: [
      {
        name: opts.toolName,
        description: opts.toolDescription,
        input_schema: opts.schema as Anthropic.Tool.InputSchema,
      },
    ],
    tool_choice: { type: "tool", name: opts.toolName },
    messages: [{ role: "user", content: opts.userMessage }],
  });

  const toolUse = response.content.find((c) => c.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error(
      `Agent did not return a tool_use block. Got: ${JSON.stringify(response.content)}`,
    );
  }
  return toolUse.input as T;
}

export async function callText(opts: {
  model: string;
  system: string;
  userMessage: string;
  maxTokens?: number;
  temperature?: number;
}): Promise<string> {
  const response = await createMessage({
    model: opts.model,
    max_tokens: opts.maxTokens ?? 4096,
    temperature: opts.temperature ?? 0.7,
    system: opts.system,
    messages: [{ role: "user", content: opts.userMessage }],
  });

  const text = response.content.find((c) => c.type === "text");
  if (!text || text.type !== "text") {
    throw new Error("Agent did not return a text block.");
  }
  return text.text;
}
