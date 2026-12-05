import {
  createAgent,
  HumanMessage,
  modelCallLimitMiddleware,
  type BaseMessage,
} from "langchain";
import { ChatOpenRouter } from "@langchain/openrouter";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import type { NegotiationEvent, Party } from "../domain/negotiation";
import type { SessionInput } from "../negotiation/engine";
import { NegotiationSession } from "../negotiation/session";
import { agentDefinitions } from "./definitions";
import { createNegotiationTools } from "./tools";

export function runtimeConfiguration() {
  return {
    configured: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    model: process.env.OPENROUTER_MODEL?.trim() || "openai/gpt-4o-mini",
    provider: "OpenRouter",
    framework: "LangChain",
  };
}

export async function negotiateWithLlm(
  input: SessionInput,
  emit: (event: NegotiationEvent) => void,
  signal?: AbortSignal,
  testModel?: BaseChatModel,
) {
  const config = runtimeConfiguration();
  if (!config.configured && !testModel)
    throw new Error("Set OPENROUTER_API_KEY in .env.local to run live agents");
  const session = new NegotiationSession(input, emit);
  const model =
    testModel ??
    new ChatOpenRouter({
      apiKey: process.env.OPENROUTER_API_KEY,
      model: config.model,
      temperature: 0.3,
      maxTokens: 768,
      maxRetries: 1,
      provider: { require_parameters: true },
    });
  const agents = {
    hotel: createAgent({
      model,
      systemPrompt: agentDefinitions.hotel.systemPrompt,
      tools: [...createNegotiationTools(session, "hotel")],
      middleware: [
        modelCallLimitMiddleware({ runLimit: 4, exitBehavior: "error" }),
      ],
    }),
    agency: createAgent({
      model,
      systemPrompt: agentDefinitions.agency.systemPrompt,
      tools: [...createNegotiationTools(session, "agency")],
      middleware: [
        modelCallLimitMiddleware({ runLimit: 4, exitBehavior: "error" }),
      ],
    }),
  };
  // No shared model messages or checkpoints between parties or sessions.
  const messages: Record<Party, BaseMessage[]> = { hotel: [], agency: [] };
  const timeout = AbortSignal.timeout(120_000);
  const runSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  try {
    for (let turn = 0; turn < (input.maxRounds ?? 6) * 2; turn++) {
      runSignal.throwIfAborted();
      const party = session.nextParty;
      const previousVersion = session.currentOffer?.version ?? 0;
      const result = await agents[party].invoke(
        {
          messages: [
            ...messages[party],
            new HumanMessage(
              `Your turn. Shared session state: ${JSON.stringify(session.publicContext())}. Read your limits and make one decision using your tools, then stop.`,
            ),
          ],
        },
        { recursionLimit: 32, signal: runSignal },
      );
      messages[party] = result.messages;
      if (session.status !== "NEGOTIATING") return session.history.at(-1)!;
      if ((session.currentOffer?.version ?? 0) === previousVersion)
        return session.finish(
          "FAILED",
          "The agent did not submit a valid decision within its tool-call budget.",
        );
    }
    return session.finish(
      "EXPIRED",
      "Negotiation round limit reached. No agreement was approved.",
    );
  } catch {
    return session.finish(
      "FAILED",
      runSignal.aborted
        ? "Agent session stopped at its time limit or was cancelled."
        : "OpenRouter agent run failed. Check provider credentials, model tool support and account availability.",
    );
  }
}
