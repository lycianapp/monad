import { createHash, randomUUID } from "node:crypto";
import { AgencyAgent } from "../agents/agency-agent";
import { HotelAgent } from "../agents/hotel-agent";
import {
  termsSchema,
  type NegotiationEvent,
  type Offer,
  type Terms,
} from "../domain/negotiation";
import {
  agencyAccepts,
  assertCurrentOffer,
  hotelAccepts,
  type AgencyConstraints,
  type HotelConstraints,
} from "./validator";

export type SessionInput = {
  hotelId: string;
  agencyId: string;
  hotel: HotelConstraints;
  agency: AgencyConstraints;
  maxRounds?: number;
};

export function canonicalAgreement(sessionId: string, terms: Terms): string {
  const validated = termsSchema.parse(terms);
  // Explicit field order and integer monetary units make serialization stable.
  return JSON.stringify({ schemaVersion: 1, sessionId, terms: validated });
}

export function agreementHash(sessionId: string, terms: Terms): string {
  return `0x${createHash("sha256").update(canonicalAgreement(sessionId, terms)).digest("hex")}`;
}

export async function negotiate(
  input: SessionInput,
  emit: (event: NegotiationEvent) => void,
  pause: () => Promise<void> = () => Promise.resolve(),
): Promise<NegotiationEvent> {
  const maxRounds = input.maxRounds ?? 6;
  if (!Number.isInteger(maxRounds) || maxRounds < 1 || maxRounds > 20)
    throw new Error("Invalid round limit");
  const sessionId = randomUUID();
  const hotel = new HotelAgent(input.hotel);
  const agency = new AgencyAgent(input.agency);
  let version = 0;
  let current: Offer | undefined;

  function event(
    status: NegotiationEvent["status"],
    message: string,
    offer?: Offer,
  ): NegotiationEvent {
    const result: NegotiationEvent = {
      sessionId,
      hotelId: input.hotelId,
      at: new Date().toISOString(),
      status,
      message,
      ...(offer ? { offer } : {}),
    };
    emit(result);
    return result;
  }

  function accept(offer: Offer): NegotiationEvent {
    if (!current) throw new Error("No current offer");
    assertCurrentOffer(current, offer.version);
    if (
      !hotelAccepts(offer.terms, input.hotel) ||
      !agencyAccepts(offer.terms, input.agency)
    ) {
      throw new Error("Agreement exceeds authorized commercial limits");
    }
    const result: NegotiationEvent = {
      sessionId,
      hotelId: input.hotelId,
      at: new Date().toISOString(),
      status: "AGREEMENT_REACHED",
      message:
        "Both simulated agents accept these terms. Human approval is still required.",
      offer,
      agreementHash: agreementHash(sessionId, offer.terms),
    };
    emit(result);
    return result;
  }

  const base: Terms = termsSchema.parse({
    hotelId: input.hotelId,
    agencyId: input.agencyId,
    roomType: "STANDARD",
    startDate: "2027-06-01",
    endDate: "2027-09-30",
    roomRateCents: 7_000,
    currency: "EUR",
    dailyAllotment: input.agency.requestedAllotment,
    releasePeriodDays: 7,
    depositBasisPoints: 1_500,
  });

  event(
    "NEGOTIATING",
    "Independent session started. Commercial constraints remain server-side.",
  );
  for (let round = 1; round <= maxRounds; round++) {
    await pause();
    current = {
      version: ++version,
      party: "hotel",
      terms: termsSchema.parse(hotel.propose(base, round)),
    };
    if (!hotel.accepts(current.terms))
      throw new Error("Hotel proposed terms outside its limits");
    event(
      "NEGOTIATING",
      `Round ${round}: hotel proposes commercial terms.`,
      current,
    );
    if (agency.accepts(current.terms)) return accept(current);

    await pause();
    current = {
      version: ++version,
      party: "agency",
      terms: termsSchema.parse(agency.propose(current.terms, round)),
    };
    if (!agency.accepts(current.terms))
      throw new Error("Agency proposed terms outside its limits");
    event(
      "NEGOTIATING",
      `Round ${round}: agency counters within its authorized limits.`,
      current,
    );
    if (hotel.accepts(current.terms)) return accept(current);
  }

  return event(
    "EXPIRED",
    "Round limit reached without mutually acceptable terms.",
  );
}

export async function negotiateConcurrently(
  inputs: SessionInput[],
  emit: (event: NegotiationEvent) => void,
  pause?: () => Promise<void>,
) {
  return Promise.allSettled(
    inputs.map((input) => negotiate(input, emit, pause)),
  );
}
