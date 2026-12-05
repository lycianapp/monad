import { setTimeout } from "node:timers/promises";
import { hotelConstraints } from "@/data/demo.server";
import { agency, hotels } from "@/data/profiles";
import { runRequestSchema, type NegotiationEvent } from "@/domain/negotiation";
import { negotiateConcurrently } from "@/negotiation/engine";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = runRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return Response.json(
      { error: "Room rate must be an integer between 5000 and 15000 cents." },
      { status: 400 },
    );

  const abort = new AbortController();
  const onAbort = () => abort.abort();
  request.signal.addEventListener("abort", onAbort, { once: true });
  if (request.signal.aborted) abort.abort();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: NegotiationEvent) => {
        if (!abort.signal.aborted)
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        const results = await negotiateConcurrently(
          hotels.map((hotel) => ({
            hotelId: hotel.id,
            agencyId: agency.id,
            hotel: hotelConstraints[hotel.id],
            agency: {
              maxRateCents: parsed.data.maxRateCents,
              requestedAllotment: 50,
              maxReleaseDays: 14,
              maxDepositBasisPoints: 2_000,
            },
          })),
          send,
          async () => {
            await setTimeout(450, undefined, { signal: abort.signal });
          },
        );
        results.forEach((result, index) => {
          if (result.status === "rejected")
            send({
              sessionId: `failed-${hotels[index].id}`,
              hotelId: hotels[index].id,
              at: new Date().toISOString(),
              status: "FAILED",
              message:
                "This session failed independently. Start a new run to retry.",
            });
        });
      } finally {
        request.signal.removeEventListener("abort", onAbort);
        if (!abort.signal.aborted) controller.close();
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
