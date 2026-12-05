import { setTimeout } from "node:timers/promises";
import { hotelConstraints } from "@/data/demo.server";
import { agency, hotels } from "@/data/profiles";
import { runRequestSchema, type NegotiationEvent } from "@/domain/negotiation";
import { negotiate } from "@/negotiation/engine";
import { negotiateWithLlm, runtimeConfiguration } from "@/agents/runtime";
import { repository } from "@/server/store.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 150;

export function GET(request: Request) {
  const hotelId = new URL(request.url).searchParams.get("hotelId");
  const runs = repository()
    .runs()
    .map((run) => ({
      ...run,
      events: hotelId
        ? run.events.filter((event) => event.hotelId === hotelId)
        : run.events,
    }));
  return Response.json(
    { runs, runtime: runtimeConfiguration() },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const parsed = runRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return Response.json(
      { error: "Choose a valid rate between €50 and €150 and an agent mode." },
      { status: 400 },
    );
  if (parsed.data.mode === "llm" && !runtimeConfiguration().configured)
    return Response.json(
      {
        error:
          "Add OPENROUTER_API_KEY to .env.local to enable live agents. You can select simulation explicitly to explore the UI.",
      },
      { status: 503 },
    );
  const store = repository();
  let runId: string;
  try {
    runId = store.beginRun(parsed.data.mode);
  } catch {
    return Response.json(
      { error: "A negotiation run is already active. Wait for it to finish." },
      { status: 409 },
    );
  }
  const inputs = hotels.map((hotel) => ({
    hotelId: hotel.id,
    agencyId: agency.id,
    hotel: store.hotelConstraints(hotel.id, hotelConstraints[hotel.id]),
    agency: {
      maxRateCents: parsed.data.maxRateCents,
      requestedAllotment: 50,
      maxReleaseDays: 14,
      maxDepositBasisPoints: 2_000,
    },
  }));
  const encoder = new TextEncoder();
  let disconnected = false;
  const stream = new ReadableStream({
    async start(controller) {
      const lastEvents = new Map<string, NegotiationEvent>();
      const send = (event: NegotiationEvent) => {
        store.append(runId, event);
        lastEvents.set(event.hotelId, event);
        if (!disconnected)
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await Promise.allSettled(
          inputs.map(async (input) => {
            try {
              if (parsed.data.mode === "llm")
                return await negotiateWithLlm(input, send);
              return await negotiate(input, send, async () => {
                await setTimeout(450);
              });
            } catch {
              send({
                sessionId:
                  lastEvents.get(input.hotelId)?.sessionId ??
                  `failed-${input.hotelId}`,
                hotelId: input.hotelId,
                at: new Date().toISOString(),
                status: "FAILED",
                message:
                  "This session failed independently. Start a new run to retry.",
              });
            }
          }),
        );
      } finally {
        store.complete(runId);
        if (!disconnected) controller.close();
      }
    },
    // Local jobs keep persisting history when a viewer leaves its workspace.
    cancel() {
      disconnected = true;
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
      "X-Smart-HC-Run": runId,
    },
  });
}
