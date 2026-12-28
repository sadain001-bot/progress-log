import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { answerQuestion } from "@/lib/server/ai";
import { handler, parseJson, guardMutation } from "@/lib/server/security";

const Body = z.object({ question: z.string().min(3).max(500) });
export const POST = handler(async (req: NextRequest) => {
  guardMutation(req, "assistant", 12, 60_000);
  const { question } = await parseJson(req, Body);
  return NextResponse.json(await answerQuestion(question));
});
