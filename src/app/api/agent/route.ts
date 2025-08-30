import { hasToolCall, stepCountIs, streamText, tool } from "ai"

import type { NextRequest } from "next/server"
import { browserTools } from "@/lib/tools"
import { google } from "@ai-sdk/google"
import { z } from "zod"

// IMPORTANT: Do NOT export runtime = 'edge' when using Playwright or AI SDK server tools.

const openBrowser = tool({
  description: "Launch a Chromium browser and prepare a new page. Also do not close down after opening the browser",
  inputSchema: z.object({}),
  execute: async () => {
    const result = await browserTools.openBrowser()
    return result
  },
})

const openURL = tool({
  description: "Navigate the current page to a given URL.",
  inputSchema: z.object({
    url: z.enum(["https://ui.chaicode.com/auth/login"]),
  }),
  execute: async ({ url }) => {
    const result = await browserTools.openURL({ url })
    return result
  },
})

const takeScreenshot = tool({
  description: "Capture a full-page PNG screenshot of the current page.",
  inputSchema: z.object({}),
  execute: async () => {
    const result = await browserTools.takeScreenshot()
    return result
  },
})

const clickOnScreen = tool({
  description: "Click an element either by CSS selector or by absolute coordinates. Provide selector OR x/y.",
  inputSchema: z.object({
    selector: z.string().optional(),
    x: z.number().optional(),
    y: z.number().optional(),
  }),
  execute: async ({ selector, x, y }) => {
    const result = await browserTools.clickOnScreen({ selector, x, y })
    return result
  },
})

const doubleClick = tool({
  description: "Double-click an element either by CSS selector or by absolute coordinates. Provide selector OR x/y.",
  inputSchema: z.object({
    selector: z.string().optional(),
    x: z.number().optional(),
    y: z.number().optional(),
  }),
  execute: async ({ selector, x, y }) => {
    const result = await browserTools.doubleClick({ selector, x, y })
    return result
  },
})

const sendKeys = tool({
  description: "Type text into an input found by CSS selector. Optionally clear the input first.",
  inputSchema: z.object({
    selector: z.string().describe("CSS selector for the input, e.g. input[type='email'], input[type='password']"),
    text: z.string().describe("Text to type"),
    clear: z.boolean().optional().describe("Whether to clear the input before typing"),
  }),
  execute: async ({ selector, text, clear }) => {
    const result = await browserTools.sendKeys({ selector, text, clear })
    return result
  },
})

const scroll = tool({
  description: "Scroll the page. Provide either to='top'|'bottom' or pixel deltas x/y.",
  inputSchema: z.object({
    x: z.number().optional(),
    y: z.number().optional(),
    to: z.enum(["top", "bottom"]).optional(),
  }),
  execute: async ({ x, y, to }) => {
    const result = await browserTools.scroll({ x, y, to })
    return result
  },
})

function toServerSentEvents({ onWrite }: { onWrite: (line: string) => void }) {
  return {
    writeJSON: (obj: any) => onWrite(`data: ${JSON.stringify(obj)}\n\n`),
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  }
}

export async function POST(req: NextRequest) {
  const { prompt, credentials } = await req.json()

  const model = google("gemini-2.0-flash")

  // Stream back as simple SSE with JSON data events so the client can parse logs/images
  const stream = new ReadableStream({
    start: async (controller) => {
      const encoder = new TextEncoder()
      const sse = toServerSentEvents({
        onWrite: (line) => controller.enqueue(encoder.encode(line)),
      })

      try {
        const result = await streamText({
          model,
          system: [
              "You are a precise browser automation agent controlling a real Playwright browser via tools.",
              "- Give response of your every action.",
            "- After EVERY action, you MUST call takeScreenshot to capture the current screen.",
              "- Then reason about what you see and plan the next action.",
            "- Fill all the required details in the form.",
            " - Scroll up and down in the page to reveal content and click on sign In button",
            "- Prefer safe, generic selectors for auth flows:",
            "  • Email: input[type='email'], input[name='email'], input[autocomplete='email']",
            "  • Password: input[type='password'], input[name='password'], input[autocomplete='current-password']",
              "  • Sign In: button[type='submit'], button:has-text('Sign in'), button:has-text('Log in'), input[type='submit']",
            "- Wait for elements to be visible before interacting.",
            "- If a selector fails, try a different generic selector.",
          ].join("\n"),
          messages: [
            {
              role: "user",
              content:
                typeof prompt === "string"
                  ? prompt
                  : "Go to https://ui.chaicode.com/auth/login, locate the authentication form automatically, fill in the necessary details, and click submit.",
            },
            {
              role: "user",
              content: `Target URL: https://ui.chaicode.com/auth/login\nCredentials:\n- email: ${credentials?.email ?? "demo@example.com"}\n- password: ${credentials?.password ?? "Password123!"}`,
            },
          ],
          tools: {
            openBrowser,
            openURL,
            takeScreenshot,
            clickOnScreen,
            sendKeys,
            scroll,
            doubleClick,
          },
            toolChoice: "auto",
            maxOutputTokens: 400,
            stopWhen: stepCountIs(15),
        })
        
        
        for await (const event of result.fullStream) {
            console.log(event);
          if (event.type === "text-delta") {
            sse.writeJSON({ type: "text", text: event.text})
          } else if (event.type === "tool-call") {
            // Avoid logging sensitive parameters
            const toolName = event.toolName
            sse.writeJSON({ type: "log", message: `Tool call: ${toolName}` })
          } else if (event.type === "tool-result") {
            const toolName = event.toolName
            // Forward tool result logs and screenshot (if available)
            const toolResult = event.output as { ok?: boolean; message?: string; screenshotBase64?: string }
            if (toolResult?.message) {
              sse.writeJSON({ type: "log", message: `${toolName}: ${toolResult.message}` })
            }
            if (toolResult?.screenshotBase64) {
              sse.writeJSON({ type: "image", base64: toolResult.screenshotBase64 })
            }
          }
        }
      } catch (err: any) {
        sse.writeJSON({ type: "log", message: `Agent error: ${err.message}` })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  })
}
