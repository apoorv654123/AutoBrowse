"use client"

import type React from "react"
import { useState } from "react"

export default function HomePage() {
  const [prompt, setPrompt] = useState(
    "Go to https://ui.chaicode.com/auth/login, locate the authentication form automatically, fill in the necessary details with the provided credentials, and click the submit button."
  );
  const [email, setEmail] = useState("demo@example.com")
  const [password, setPassword] = useState("Password123!")
  const [running, setRunning] = useState(false)
  const [logs, setLogs] = useState<string[]>([])
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [resultText, setResultText] = useState("")

  async function runAgent(e: React.FormEvent) {
    e.preventDefault()
    setRunning(true)
    setLogs([])
    setImageUrl(null)
    setResultText("")

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          credentials: { email, password },
        }),
      })

      if (!res.ok || !res.body) {
        throw new Error("Failed to start agent.")
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()

      // Simple event-stream-like reader to parse JSON lines emitted from API
      let fullText = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })

        // Expect lines prefixed with "event:" and "data:" (basic protocol)
        const lines = chunk
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
        for (const line of lines) {
          if (line.startsWith("data:")) {
            const json = line.slice(5).trim()
            try {
              const evt = JSON.parse(json)
              if (evt.type === "text") {
                fullText += evt.text
                setResultText((prev) => prev + evt.text)
              } else if (evt.type === "log") {
                setLogs((prev) => [...prev, evt.message])
              } else if (evt.type === "image") {
                setImageUrl(`data:image/png;base64,${evt.base64}`)
              }
            } catch {
              // ignore malformed lines
            }
          }
        }
      }
    } catch (err: any) {
      setLogs((prev) => [...prev, `Error: ${err.message}`])
    } finally {
      setRunning(false)
    }
  }

  return (
    <main className="mx-auto max-w-xl p-6 space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-pretty">Browser Automation Agent</h1>
        <p className="text-sm text-muted-foreground">
          Uses Playwright + Vercel AI SDK (Google Gemini) with tool-calling to automate a sign-in flow.
        </p>
      </header>

      <form onSubmit={runAgent} className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium">Instruction Prompt</label>
          <textarea
            className="w-full rounded-md border p-3 text-sm"
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Default prompt: Go to ui.chaicode.com, find the auth form, fill and submit.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-sm font-medium">Email</label>
            <input
              type="email"
              className="w-full rounded-md border p-2 text-sm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="demo@example.com"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium">Password</label>
            <input
              type="password"
              className="w-full rounded-md border p-2 text-sm"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password123!"
              required
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={running}
          className="inline-flex items-center rounded-md bg-black px-4 py-2 text-white disabled:opacity-50"
        >
          {running ? "Running..." : "Run Agent"}
        </button>
      </form>

      {resultText && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Agent Response</h2>
          <div className="rounded-md border p-3 text-sm whitespace-pre-wrap">{resultText}</div>
        </section>
      )}

      {logs.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Logs</h2>
          <ul className="rounded-md border p-3 text-sm space-y-1">
            {logs.map((l, i) => (
              <li key={i}>• {l}</li>
            ))}
          </ul>
        </section>
      )}

      {imageUrl && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Screenshot</h2>
          <img
            src={imageUrl || "/placeholder.svg"}
            alt="Post-submission screenshot"
            className="w-full rounded-md border"
          />
        </section>
      )}
    </main>
  )
}
