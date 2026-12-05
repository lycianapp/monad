import { describe, expect, it } from "vitest";
import {
  termsSchema,
  type NegotiationEvent,
  type Terms,
} from "../src/domain/negotiation";
import {
  agreementHash,
  canonicalAgreement,
  negotiate,
  negotiateConcurrently,
  type SessionInput,
} from "../src/negotiation/engine";
import {
  agencyAccepts,
  assertCurrentOffer,
  hotelAccepts,
} from "../src/negotiation/validator";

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

const terms: Terms = {
  hotelId: "hotel-001",
  agencyId: "agency-001",
  roomType: "STANDARD",
  startDate: "2027-06-01",
  endDate: "2027-09-30",
  currency: "EUR",
  roomRateCents: 8_500,
  dailyAllotment: 50,
  releasePeriodDays: 7,
  depositBasisPoints: 1_500,
};

describe("commercial guardrails", () => {
  it("validates integer money, actual dates, date ordering and deposit bounds", () => {
    for (const patch of [
      { roomRateCents: 85.5 },
      { roomRateCents: -1 },
      { startDate: "2027-02-30" },
      { endDate: "2027-05-01" },
      { depositBasisPoints: 10_001 },
      { dailyAllotment: 0 },
    ])
      expect(termsSchema.safeParse({ ...terms, ...patch }).success).toBe(false);
  });

  it("rejects every agency and hotel limit violation", () => {
    expect(agencyAccepts(terms, input.agency)).toBe(true);
    expect(hotelAccepts(terms, input.hotel)).toBe(true);
    for (const patch of [
      { roomRateCents: 9_001 },
      { dailyAllotment: 49 },
      { releasePeriodDays: 15 },
      { depositBasisPoints: 2_001 },
    ])
      expect(agencyAccepts({ ...terms, ...patch }, input.agency)).toBe(false);
    for (const patch of [
      { roomRateCents: 7_799 },
      { dailyAllotment: 61 },
      { releasePeriodDays: 6 },
      { depositBasisPoints: 1_499 },
    ])
      expect(hotelAccepts({ ...terms, ...patch }, input.hotel)).toBe(false);
  });

  it("refuses acceptance of an earlier offer version", () => {
    expect(() =>
      assertCurrentOffer({ version: 3, party: "hotel", terms }, 2),
    ).toThrow("outdated");
    expect(() =>
      assertCurrentOffer({ version: 3, party: "hotel", terms }, 3),
    ).not.toThrow();
  });
});

describe("negotiation lifecycle", () => {
  it("agrees only within both private limits, with monotonically versioned offers", async () => {
    const events: NegotiationEvent[] = [];
    const result = await negotiate(input, (event) => events.push(event));
    expect(result.status).toBe("AGREEMENT_REACHED");
    expect(hotelAccepts(result.offer!.terms, input.hotel)).toBe(true);
    expect(agencyAccepts(result.offer!.terms, input.agency)).toBe(true);
    const offers = events
      .filter((event) => event.status === "NEGOTIATING" && event.offer)
      .map((event) => event.offer!);
    expect(offers.map((offer) => offer.version)).toEqual(
      offers.map((_, index) => index + 1),
    );
    expect(JSON.stringify(events)).not.toContain("minRateCents");
    expect(JSON.stringify(events)).not.toContain("maxRateCents");
    expect(result.agreementHash).toMatch(/^0x[a-f0-9]{64}$/);
  });

  it.each([
    {
      hotel: { ...input.hotel, minRateCents: 9_800, openingRateCents: 11_800 },
    },
    { hotel: { ...input.hotel, maxAllotment: 49 } },
    { hotel: { ...input.hotel, minReleaseDays: 15 } },
    { hotel: { ...input.hotel, minDepositBasisPoints: 2_001 } },
  ])(
    "expires when the parties have incompatible constraints: %j",
    async (patch) => {
      const result = await negotiate({ ...input, ...patch }, () => {});
      expect(result.status).toBe("EXPIRED");
      expect(result.agreementHash).toBeUndefined();
    },
  );

  it("starts independent sessions concurrently and isolates a failed session", async () => {
    const events: NegotiationEvent[] = [];
    let release: () => void = () => {};
    const barrier = new Promise<void>((resolve) => {
      release = resolve;
    });
    const execution = negotiateConcurrently(
      [
        input,
        { ...input, hotelId: "hotel-002" },
        { ...input, hotelId: "hotel-003", maxRounds: 0 },
      ],
      (event) => events.push(event),
      () => barrier,
    );
    expect(events.filter((event) => !event.offer)).toHaveLength(2);
    expect(new Set(events.map((event) => event.sessionId)).size).toBe(2);
    release();
    const results = await execution;
    expect(results.map((result) => result.status)).toEqual([
      "fulfilled",
      "fulfilled",
      "rejected",
    ]);
    expect(
      new Set(
        events
          .filter((event) => event.status === "AGREEMENT_REACHED")
          .map((event) => event.hotelId),
      ),
    ).toEqual(new Set(["hotel-001", "hotel-002"]));
  });
});

describe("agreement commitments", () => {
  it("ignores input key ordering and binds every term and session identity", () => {
    const reordered = Object.fromEntries(
      Object.entries(terms).reverse(),
    ) as Terms;
    expect(canonicalAgreement("session-a", reordered)).toBe(
      canonicalAgreement("session-a", terms),
    );
    expect(agreementHash("session-a", reordered)).toBe(
      agreementHash("session-a", terms),
    );
    expect(agreementHash("session-b", terms)).not.toBe(
      agreementHash("session-a", terms),
    );
    expect(
      agreementHash("session-a", { ...terms, roomRateCents: 8_501 }),
    ).not.toBe(agreementHash("session-a", terms));
  });
});
