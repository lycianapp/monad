import { z } from "zod";
import { hotelConstraints } from "@/data/demo.server";
import { repository } from "@/server/store.server";

const schema = z
  .object({
    minRateCents: z.number().int().min(5_000).max(15_000),
    openingRateCents: z.number().int().min(5_000).max(20_000),
    maxAllotment: z.number().int().min(1).max(1_000),
    minReleaseDays: z.number().int().min(0).max(90),
    minDepositBasisPoints: z.number().int().min(0).max(10_000),
  })
  .strict()
  .refine((value) => value.openingRateCents >= value.minRateCents);

// Local demo access. Authentication and party ownership are a separate milestone.
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!Object.hasOwn(hotelConstraints, id))
    return Response.json({ error: "Unknown hotel" }, { status: 404 });
  return Response.json(
    repository().hotelConstraints(id, hotelConstraints[id]),
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!Object.hasOwn(hotelConstraints, id))
    return Response.json({ error: "Unknown hotel" }, { status: 404 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      {
        error:
          "Enter valid limits. Opening rate must be at least the minimum rate.",
      },
      { status: 400 },
    );
  repository().saveHotelConstraints(id, parsed.data);
  return Response.json({ saved: true });
}
