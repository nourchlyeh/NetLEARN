import { streamOpenAI } from "@/lib/ai/openai-provider";
import { createTutorHandler, getTutorConfig } from "@/lib/ai/tutor-server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const POST = createTutorHandler(streamOpenAI, () => getTutorConfig(process.env));
