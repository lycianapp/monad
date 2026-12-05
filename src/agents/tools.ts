import { tool } from "langchain";
import { z } from "zod";
import type { Party } from "../domain/negotiation";
import type { NegotiationSession } from "../negotiation/session";

export const proposeOfferSchema = z
  .object({
    expectedVersion: z.number().int().min(0),
    roomRateCents: z.number().int().positive().max(1_000_000),
    dailyAllotment: z.number().int().positive().max(1_000),
    releasePeriodDays: z.number().int().min(0).max(90),
    depositBasisPoints: z.number().int().min(0).max(10_000),
  })
  .strict();
const versionSchema = z
  .object({ expectedVersion: z.number().int().positive() })
  .strict();

export function createNegotiationTools(
  session: NegotiationSession,
  party: Party,
) {
  function execute(name: string, action: () => unknown) {
    // Audit only the tool name. Private inputs and tool outputs stay with this agent.
    session.recordTool(party, name);
    try {
      return JSON.stringify(action());
    } catch (cause) {
      return JSON.stringify({
        ok: false,
        error:
          cause instanceof Error ? cause.message : "Tool validation failed",
      });
    }
  }

  return [
    tool(
      () => execute("get_own_constraints", () => session.ownConstraints(party)),
      {
        name: "get_own_constraints",
        description:
          "Read only your own party's private commercial limits. Never disclose them to the counterparty.",
        schema: z.object({}).strict(),
      },
    ),
    tool(() => execute("get_session_history", () => session.publicContext()), {
      name: "get_session_history",
      description:
        "Read this session's shared offers, immutable contract scope, current offer version and whose turn it is.",
      schema: z.object({}).strict(),
    }),
    tool(
      ({ expectedVersion, ...terms }) =>
        execute("propose_offer", () =>
          session.propose(party, terms, expectedVersion),
        ),
      {
        name: "propose_offer",
        description:
          "Submit one offer or counteroffer within your own limits. This consumes your turn. Use the latest expectedVersion, or 0 for the first offer.",
        schema: proposeOfferSchema,
      },
    ),
    tool(
      ({ expectedVersion }) =>
        execute("accept_offer", () => session.accept(party, expectedVersion)),
      {
        name: "accept_offer",
        description:
          "Accept the latest counterparty offer, only if all terms satisfy your limits. Human approval is still required.",
        schema: versionSchema,
      },
    ),
    tool(
      ({ expectedVersion }) =>
        execute("reject_negotiation", () =>
          session.reject(party, expectedVersion),
        ),
      {
        name: "reject_negotiation",
        description:
          "End this negotiation if agreement is not commercially viable. Use the current offer version, or 0 when no offer exists.",
        schema: z.object({ expectedVersion: z.number().int().min(0) }).strict(),
      },
    ),
  ] as const;
}
