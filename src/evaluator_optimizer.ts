import { generateObject, generateText } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

async function translateWithFeedback(text: string, targetLanguage: string) {
  let currentTranslation = "";
  let iteration = 0;
  const MAX_ITERATIONS = 3;

  // Initial translation

  const { text: initialTranslation } = await generateText({
    model: openai("gpt-4o-mini"),
    system: "You are an expert literary translator.",
    prompt: `Translate the following text to ${targetLanguage}, keeping the same tone and cultural nuances:
      ${text}
    `,
  });

  currentTranslation = initialTranslation;

  while (iteration < MAX_ITERATIONS) {
    const { object: evaluation } = await generateObject({
      model: openai("gpt-4o"),
      schema: z.object({
        qualityScore: z.number().min(1).max(10),
        preservesTone: z.boolean(),
        preservesNuance: z.boolean(),
        culturallyAccurate: z.boolean(),
        specificIssues: z.array(z.string()),
        improvementSuggestions: z.array(z.string()),
      }),
      system: "You are an expert in evaluating literary translations.",
      prompt: `Evaluate this translation:

      Original: ${text}
      Translation: ${currentTranslation}

      Consider:
      1. Overall quality
      2. Preservation of tone
      3. Preservation of nuance
      4. Cultural accuracy`,
    });

    if (
      evaluation.qualityScore >= 8 &&
      evaluation.preservesTone &&
      evaluation.preservesNuance &&
      evaluation.culturallyAccurate
    ) {
      break;
    }

    // Generate improved translation based on feedback
    const { text: improvedTranslation } = await generateText({
      model: openai("gpt-4o-mini"),
      system: "You are an expert literary translator.",
      prompt: `
        Improve the following translation based on the feedback:

       ${evaluation.specificIssues.join("\n")}
       ${evaluation.improvementSuggestions.join("\n")}

       Original: ${text}
       Current Translation: ${currentTranslation}
        
      `,
    });

    currentTranslation = improvedTranslation;
    iteration++;
  }

  return {
    finalTranslation: currentTranslation,
    iterations: iteration,
  };
}

async function main() {
  const text = `
  The cat sat on the mat.
`;

  const { finalTranslation, iterations } = await translateWithFeedback(
    text,
    "Spanish"
  );

  console.log("Final Translation:", finalTranslation);
  console.log("Iterations:", iterations);
}

main();
