import { createPlanPostHandler } from "@/lib/ai/plan-handler";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export const POST = createPlanPostHandler();
