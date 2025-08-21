import { generateObject } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

async function implementFeature(featureRequest: string) {

  const { object: featureImplementation } = await generateObject({
    model: openai("o3-mini"),
    schema: z.object({
      files: z.array(
        z.object({
          purpose: z.string(),
          filepath: z.string(),
          changeType: z.enum(["create", "update", "delete"]),
        })
      ),
      estimatedComplexity: z.enum(["low", "medium", "high"]),
    }),
    system:
      "You are a senior software architect planning feature implementations.",
    prompt: `
    Analyze the following feature request and generate a plan for implementing it.
    ${featureRequest}
    `,
  });

  const fileChanges = await Promise.all(
    featureImplementation.files.map(async (file) => {
      const workerSystemPrompt = {
        create: `
        You are an expert at implementing new files following best practices and project patterns.
        `,
        update: `
        You are an expert at modifying existing code while maintaining consistency and avoiding regressions.
        `,
        delete: `
        You are an expert at safely removing code while ensuring no breaking changes.
        `,
      }[file.changeType];


      const { object: fileChange } = await generateObject({
        model: openai("gpt-4o"),
        schema: z.object({
          explanation: z.string(),
          code: z.string(),
        }),
        system: workerSystemPrompt,
        prompt: `
        Implement the changes for ${file.filepath} to support:
    
        ${file.purpose}

        Consider the overall feature request:
        ${featureRequest}
        `,
      });

      return {
        file,
        implementation: fileChange,
      }

    })
  )

  return {
    plan: featureImplementation,
    changes: fileChanges,
  }
}

async function main() {
  const featureRequest = `
  As a user, I want to be able to search for products by name.
  `;

  const { plan, changes } = await implementFeature(featureRequest);
  console.log(plan, changes);
}

main();
