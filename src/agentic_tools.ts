import { openai } from "@ai-sdk/openai";
import { tool, generateText, stepCountIs } from "ai";
import { z } from "zod";
import * as mathjs from "mathjs";
import dotenv from "dotenv";

dotenv.config();

async function solveMathProblem(problem: string) {
  const { text: solution } = await generateText({
    model: openai("gpt-4o-2024-08-06"),
    tools: {
      calculate: tool({
        description:
          "A tool for evaluating mathematical expressions. " +
          "Example expressions: " +
          "'1.2 * (2 + 4.5)', '12.7 cm to inch', 'sin(45 deg) ^ 2'.",
        inputSchema: z.object({
          expression: z.string(),
        }),
        execute: async ({ expression }) => mathjs.evaluate(expression),
      }),
    },
    stopWhen: stepCountIs(10),
    system:
      "You are solving math problems. " +
      "Reason step by step. " +
      "Use the calculator when necessary. " +
      "When you give the final answer, " +
      "provide an explanation for how you arrived at it.",
    prompt:
      "A taxi driver earns $9461 per 1-hour of work. " +
      "If he works 12 hours a day and in 1 hour " +
      "he uses 12 liters of petrol with a price  of $134 for 1 liter. " +
      "How much money does he earn in one day?",
  });

  return solution;
}

async function main() {
  const solution = await solveMathProblem(
    "A taxi driver earns $9461 per 1-hour of work. If he works 12 hours a day and in 1 hour he uses 12 liters of petrol with a price  of $134 for 1 liter. How much money does he earn in one day?"
  );
  console.log(solution);
}

main();
