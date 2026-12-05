import { randomUUID } from "node:crypto";
import {
  termsSchema,
  type NegotiationEvent,
  type Offer,
  type Party,
  type SessionStatus,
  type Terms,
} from "../domain/negotiation";
import { agreementHash, type SessionInput } from "./engine";
import { agencyAccepts, assertCurrentOffer, hotelAccepts } from "./validator";

export type CommercialTerms = Pick<
  Terms,
  | "roomRateCents"
  | "dailyAllotment"
  | "releasePeriodDays"
  | "depositBasisPoints"
>;

export class NegotiationSession {
  readonly id = randomUUID();
  readonly history: NegotiationEvent[] = [];
  status: SessionStatus = "NEGOTIATING";
  nextParty: Party = "hotel";
  currentOffer?: Offer;

  constructor(
    readonly input: SessionInput,
    private readonly onEvent: (event: NegotiationEvent) => void,
  ) {
    this.publish("Session started with isolated LangChain agents.");
  }

  private publish(
    message: string,
    extras: Partial<
      Pick<NegotiationEvent, "offer" | "agreementHash" | "actor" | "tool">
    > = {},
  ) {
    const event: NegotiationEvent = {
      sessionId: this.id,
      hotelId: this.input.hotelId,
      at: new Date().toISOString(),
      status: this.status,
      message,
      ...extras,
    };
    this.history.push(event);
    this.onEvent(event);
    return event;
  }

  private assertTurn(party: Party, expectedVersion?: number) {
    if (this.status !== "NEGOTIATING")
      throw new Error("Session is no longer negotiating");
    if (party !== this.nextParty)
      throw new Error("This party has already acted or it is not its turn");
    if (
      expectedVersion !== undefined &&
      expectedVersion !== (this.currentOffer?.version ?? 0)
    )
      throw new Error("Offer version is stale; read the current session state");
  }

  ownConstraints(party: Party) {
    return { ...this.input[party] };
  }

  publicContext() {
    return {
      sessionId: this.id,
      hotelId: this.input.hotelId,
      agencyId: this.input.agencyId,
      roomType: "STANDARD",
      currency: "EUR",
      startDate: "2027-06-01",
      endDate: "2027-09-30",
      status: this.status,
      nextParty: this.nextParty,
      currentOffer: this.currentOffer ?? null,
      offers: this.history
        .filter((event) => event.offer && event.status === "NEGOTIATING")
        .map((event) => event.offer),
    };
  }

  propose(party: Party, commercial: CommercialTerms, expectedVersion: number) {
    this.assertTurn(party, expectedVersion);
    const terms = termsSchema.parse({
      ...commercial,
      hotelId: this.input.hotelId,
      agencyId: this.input.agencyId,
      roomType: "STANDARD",
      currency: "EUR",
      startDate: "2027-06-01",
      endDate: "2027-09-30",
    });
    const valid =
      party === "hotel"
        ? hotelAccepts(terms, this.input.hotel)
        : agencyAccepts(terms, this.input.agency);
    if (!valid)
      throw new Error(
        "Proposed terms exceed your authorized commercial limits",
      );
    this.currentOffer = {
      version: (this.currentOffer?.version ?? 0) + 1,
      party,
      terms,
    };
    this.nextParty = party === "hotel" ? "agency" : "hotel";
    this.publish(
      `${party === "hotel" ? "Hotel" : "Agency"} agent submitted offer v${this.currentOffer.version}.`,
      { offer: this.currentOffer, actor: party },
    );
    return { ok: true, offer: this.currentOffer };
  }

  accept(party: Party, expectedVersion: number) {
    this.assertTurn(party, expectedVersion);
    if (!this.currentOffer || this.currentOffer.party === party)
      throw new Error("Only a counterparty offer can be accepted");
    assertCurrentOffer(this.currentOffer, expectedVersion);
    const ownValid =
      party === "hotel"
        ? hotelAccepts(this.currentOffer.terms, this.input.hotel)
        : agencyAccepts(this.currentOffer.terms, this.input.agency);
    if (!ownValid)
      throw new Error("Current terms exceed your authorized commercial limits");
    if (
      !hotelAccepts(this.currentOffer.terms, this.input.hotel) ||
      !agencyAccepts(this.currentOffer.terms, this.input.agency)
    )
      throw new Error("Agreement validation failed");
    this.status = "AGREEMENT_REACHED";
    return this.publish(
      "Both agents accept the current terms. Bilateral human approval is still required.",
      {
        offer: this.currentOffer,
        agreementHash: agreementHash(this.id, this.currentOffer.terms),
        actor: party,
      },
    );
  }

  reject(party: Party, expectedVersion: number) {
    this.assertTurn(party, expectedVersion);
    this.status = "REJECTED";
    return this.publish(
      `${party === "hotel" ? "Hotel" : "Agency"} agent ended the negotiation.`,
      { actor: party },
    );
  }

  recordTool(party: Party, tool: string) {
    if (this.status !== "NEGOTIATING") return;
    this.publish(
      `${party === "hotel" ? "Hotel" : "Agency"} agent used ${tool}.`,
      { actor: party, tool },
    );
  }

  finish(status: "EXPIRED" | "FAILED", message: string) {
    if (this.status !== "NEGOTIATING") return this.history.at(-1)!;
    this.status = status;
    return this.publish(message);
  }
}
