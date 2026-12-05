import { describe, expect, it, vi } from "vitest";
import { FakeToolCallingModel } from "langchain";
import {
  createNegotiationTools,
  proposeOfferSchema,
} from "../src/agents/tools";
import { negotiateWithLlm } from "../src/agents/runtime";
import { NegotiationSession } from "../src/negotiation/session";
import type { NegotiationEvent } from "../src/domain/negotiation";
import type { SessionInput } from "../src/negotiation/engine";

const input: SessionInput = {
  hotelId: "hotel-001",
  agencyId: "agency-001",
  hotel: {
    minRateCents: 7_800,
    openingRateCents: 9_800,
    maxAllotment: 60,
    minReleaseDays: 7,
    minDepositBasisPoints: 1_500,
  },
  agency: {
    maxRateCents: 9_000,
    requestedAllotment: 50,
    maxReleaseDays: 14,
    maxDepositBasisPoints: 2_000,
  },
};
const commercial = {
  roomRateCents: 8_500,
  dailyAllotment: 50,
  releasePeriodDays: 7,
  depositBasisPoints: 1_500,
};

describe("scoped negotiation tools", () => {
  it("exposes only the acting party's constraints and omits private data from audits", async () => {
    const events: NegotiationEvent[] = [];
    const session = new NegotiationSession(input, (event) =>
      events.push(event),
    );
    const hotelTools = createNegotiationTools(session, "hotel");
    const agencyTools = createNegotiationTools(session, "agency");
    const hotelPrivate = await hotelTools[0].invoke({});
    const agencyPrivate = await agencyTools[0].invoke({});
    expect(String(hotelPrivate)).toContain("minRateCents");
    expect(String(hotelPrivate)).not.toContain("maxRateCents");
    expect(String(agencyPrivate)).toContain("maxRateCents");
    expect(String(agencyPrivate)).not.toContain("minRateCents");
    expect(JSON.stringify(events)).not.toContain("minRateCents");
    expect(JSON.stringify(events)).not.toContain("maxRateCents");
    expect(
      proposeOfferSchema.safeParse({
        ...commercial,
        expectedVersion: 0,
        hotelId: "another-hotel",
      }).success,
    ).toBe(false);
  });

  it("blocks invalid terms, double actions, stale versions and self acceptance", () => {
    const session = new NegotiationSession(input, () => {});
    expect(() => session.propose("agency", commercial, 0)).toThrow("turn");
    expect(() =>
      session.propose("hotel", { ...commercial, roomRateCents: 7_000 }, 0),
    ).toThrow("limits");
    session.propose("hotel", commercial, 0);
    expect(() => session.accept("hotel", 1)).toThrow("turn");
    expect(() => session.accept("agency", 0)).toThrow("stale");
    expect(() =>
      session.propose("agency", { ...commercial, roomRateCents: 9_001 }, 1),
    ).toThrow("limits");
    const result = session.accept("agency", 1);
    expect(result.status).toBe("AGREEMENT_REACHED");
    expect(result.agreementHash).toMatch(/^0x[a-f0-9]{64}$/);
    session.recordTool("agency", "get_session_history");
    expect(session.history.at(-1)?.agreementHash).toBe(result.agreementHash);
    expect(() => session.propose("hotel", commercial, 1)).toThrow("no longer");
  });

  it("returns tool validation errors to the model without changing terms", async () => {
    const session = new NegotiationSession(input, () => {});
    const tools = createNegotiationTools(session, "hotel");
    const result = await tools[2].invoke({
      ...commercial,
      roomRateCents: 6_000,
      expectedVersion: 0,
    });
    expect(String(result)).toContain('"ok":false');
    expect(session.currentOffer).toBeUndefined();
    expect(session.nextParty).toBe("hotel");
  });
});

describe("LangChain agent orchestration", () => {
  it("executes actual tool calls with separate party messages", async () => {
    const observed: string[] = [];
    const original = FakeToolCallingModel.prototype._generate;
    const spy = vi
      .spyOn(FakeToolCallingModel.prototype, "_generate")
      .mockImplementation(function (this: FakeToolCallingModel, ...args) {
        observed.push(
          args[0]
            .map((message) =>
              typeof message.content === "string"
                ? message.content
                : JSON.stringify(message.content),
            )
            .join("\n"),
        );
        return original.apply(this, args);
      });
    try {
      const model = new FakeToolCallingModel({
        toolCalls: [
          [{ id: "hotel-constraints", name: "get_own_constraints", args: {} }],
          [
            {
              id: "hotel-offer",
              name: "propose_offer",
              args: { ...commercial, expectedVersion: 0 },
            },
          ],
          [],
          [{ id: "agency-constraints", name: "get_own_constraints", args: {} }],
          [
            {
              id: "agency-accept",
              name: "accept_offer",
              args: { expectedVersion: 1 },
            },
          ],
          [],
        ],
      });
      const events: NegotiationEvent[] = [];
      const result = await negotiateWithLlm(
        input,
        (event) => events.push(event),
        undefined,
        model,
      );
      expect(result.status).toBe("AGREEMENT_REACHED");
      expect(
        events.filter((event) => event.tool).map((event) => event.tool),
      ).toEqual([
        "get_own_constraints",
        "propose_offer",
        "get_own_constraints",
        "accept_offer",
      ]);
      expect(observed.slice(0, 3).join()).not.toContain('"maxRateCents"');
      expect(observed.slice(3).join()).not.toContain('"minRateCents"');
      expect(JSON.stringify(events)).not.toContain("minRateCents");
      expect(JSON.stringify(events)).not.toContain("maxRateCents");
    } finally {
      spy.mockRestore();
    }
  });

  it("fails rather than inventing a result when the model makes no valid tool decision", async () => {
    const result = await negotiateWithLlm(
      input,
      () => {},
      undefined,
      new FakeToolCallingModel(),
    );
    expect(result.status).toBe("FAILED");
    expect(result.agreementHash).toBeUndefined();
  });
});
