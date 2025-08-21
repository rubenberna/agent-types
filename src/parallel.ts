import { openai } from "@ai-sdk/openai";
import { generateText, generateObject } from "ai";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

async function parallelCodeReview(code:string) {
  const model = openai('gpt-4o')

  const [securityReview, performanceReview, maintainabilityReview] =
    await Promise.all([

      generateObject({
        model,
        schema: z.object({
          vulnerabilities: z.array(z.string()),
          riskLevel: z.enum(["low", "medium", "high"]),
          suggestions: z.array(z.string()),
        }),
        system:
          "You are an expert in code security. Focus on identifying security vulnerabilities, injection risks, and authentication issues.",
        prompt: `Review this code:
        ${code}`,
      }),

      generateObject({
        model,
        schema: z.object({
          issues: z.array(z.string()),
          impact: z.enum(["low", "medium", "high"]),
          optimizations: z.array(z.string()),
        }),
        system:
          "You are an expert in code performance. Focus on identifying performance bottlenecks, memory leaks, and optimization opportunities.",
        prompt: `Review this code:
        ${code}`,
      }),

      generateObject({
        model,
        schema: z.object({
          concerns: z.array(z.string()),
          qualityScore: z.number().min(1).max(10),
          recommendations: z.array(z.string()),
        }),
        system: "You are an expert in code quality. Focus on code structure, readability, and adherence to best practices.",
        prompt: `Review this code:
        ${code}`,
      }),
    ]);

    const reviews = [
      { ...securityReview.object, type: "security" },
      { ...performanceReview.object, type: "performance" },
      { ...maintainabilityReview.object, type: "maintainability" },
    ];

   const {text: summary} = await generateText({
    model,
    system: "You are a technical lead summarizing multiple code reviews.",
    prompt: `Synthesize these code review results into a concise summary with key actions:
    ${JSON.stringify(reviews, null, 2)}`,
   })

   return {reviews, summary}
}

async function main() {
  const code = `
  function add(a, b) {
    return a + b;
  }
  `
  const { reviews, summary } = await parallelCodeReview(code);
  console.log(reviews);
  console.log(summary);
}

main();