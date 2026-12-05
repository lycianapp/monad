import { repository } from "@/server/store.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  try {
    repository().runs();
    return Response.json({ status: "ok", storage: "sqlite" });
  } catch {
    return Response.json(
      { status: "error", storage: "unavailable" },
      { status: 503 },
    );
  }
}
