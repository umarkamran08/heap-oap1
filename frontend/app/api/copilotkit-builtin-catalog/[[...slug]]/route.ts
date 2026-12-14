// HARNESS: Built-in Agent host for the owner's Standard catalog share (owner 2026-12-14)
// HARNESS: whole file. Doc: docs.copilotkit.ai/generative-ui/components (Built-in Agent, the docs' default
// HARNESS: framework) › Try it › "Add the runtime and an agent", React tab, app/api/copilotkit/[[...slug]]/route.ts.
// HARNESS: Serves the 10 per-component Standard catalog pages (Code ... TextField); this repo's own agent is
// HARNESS: OpenAI Agents (Python), so the Built-in Agent runs here, on the repo's frontend port (3090).
import { chat } from "@tanstack/ai";
import { openaiText } from "@tanstack/ai-openai";
import {
  BuiltInAgent,
  convertInputToTanStackAI,
  CopilotRuntime,
  createCopilotRuntimeHandler,
  InMemoryAgentRunner,
} from "@copilotkit/runtime/v2";

const agent = new BuiltInAgent({
  type: "tanstack",
  factory: ({ input, abortController }) => {
    const { messages, systemPrompts, tools } = convertInputToTanStackAI(input);
    return chat({
      adapter: openaiText("gpt-6-luna"),
      messages,
      systemPrompts: [
        "You are a helpful assistant. When a visual answer helps, render it with generative UI.",
        ...systemPrompts,
      ],
      tools,
      abortController,
      threadId: input.threadId, // HARNESS: Components and surfaces doc omits threadId ("chat() needs a threadId"), level-3 obvious fix so the component pages can be tested
    });
  },
});

const runtime = new CopilotRuntime({
  agents: { default: agent },
  runner: new InMemoryAgentRunner(),
});

const handler = createCopilotRuntimeHandler({ runtime, basePath: "/api/copilotkit-builtin-catalog" }); // HARNESS: doc's basePath is "/api/copilotkit", which serves this repo's OpenAI Agents quickstart

export const GET = handler;
export const POST = handler;
