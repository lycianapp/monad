import { z } from "zod";

export const termsSchema = z
  .object({
    hotelId: z.string().min(1),
    agencyId: z.string().min(1),
    roomType: z.literal("STANDARD"),
    startDate: z.iso.date(),
    endDate: z.iso.date(),
    roomRateCents: z.number().int().positive().max(1_000_000),
    currency: z.literal("EUR"),
    dailyAllotment: z.number().int().positive().max(1_000),
    releasePeriodDays: z.number().int().min(0).max(90),
    depositBasisPoints: z.number().int().min(0).max(10_000),
  })
  .strict()
  .refine((terms) => terms.endDate >= terms.startDate, {
    message: "End date must be on or after start date",
  });

export type Terms = z.infer<typeof termsSchema>;
export type Party = "hotel" | "agency";
export type SessionStatus =
  "NEGOTIATING" | "AGREEMENT_REACHED" | "REJECTED" | "EXPIRED" | "FAILED";

export type Offer = {
  version: number;
  party: Party;
  terms: Terms;
};

export type NegotiationEvent = {
  sessionId: string;
  hotelId: string;
  at: string;
  status: SessionStatus;
  message: string;
  offer?: Offer;
  agreementHash?: string;
  actor?: Party;
  tool?: string;
};

export const runRequestSchema = z
  .object({
    maxRateCents: z.number().int().min(5_000).max(15_000),
    mode: z.enum(["llm", "simulation"]).default("llm"),
  })
  .strict();

export type HotelProfile = {
  id: string;
  name: string;
  location: string;
  category: string;
};
