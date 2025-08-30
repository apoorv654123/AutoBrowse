// Browser tools implemented with Playwright and designed for AI SDK tool-calling.

import { ensureBrowser } from "./browser-session"

async function snap(): Promise<string> {
  const { page } = await ensureBrowser()
  const buf = await page.screenshot({ fullPage: true })
  return Buffer.from(buf).toString("base64")
}

export const browserTools = {
  openBrowser: async () => {
     const {page} = await ensureBrowser()
    await page.goto("https://www.google.com", { waitUntil: "domcontentloaded", timeout: 1000 })
    const screenshotBase64 = await snap()
    return {
      ok: true,
      message: "Browser launched and page ready.",
      screenshotBase64,
    }
  },

  openURL: async (args: { url: string }) => {
    const { page } = await ensureBrowser()
    await page.goto(args.url, { waitUntil: "domcontentloaded", timeout: 2000 })
    await page.waitForLoadState("networkidle").catch(() => {})
    const screenshotBase64 = await snap()
    return { ok: true, message: `Opened URL: ${args.url}`, screenshotBase64 }
  },

  takeScreenshot: async () => {
    const screenshotBase64 = await snap()
    return { ok: true, message: "Screenshot captured.", screenshotBase64 }
  },

  clickOnScreen: async (args: { selector?: string; x?: number; y?: number }) => {
    const { page } = await ensureBrowser()
    if (args.selector) {
      await page.click(args.selector, { timeout: 1000 })
    } else if (typeof args.x === "number" && typeof args.y === "number") {
      await page.mouse.click(args.x, args.y)
    } else {
      throw new Error("clickOnScreen: Provide selector or x/y coordinates")
    }
    const screenshotBase64 = await snap()
    return { ok: true, message: "Clicked.", screenshotBase64 }
  },

  doubleClick: async (args: { selector?: string; x?: number; y?: number }) => {
    const { page } = await ensureBrowser()
    if (args.selector) {
      await page.dblclick(args.selector, { timeout: 1000 })
    } else if (typeof args.x === "number" && typeof args.y === "number") {
      await page.mouse.dblclick(args.x, args.y)
    } else {
      throw new Error("doubleClick: Provide selector or x/y coordinates")
    }
    const screenshotBase64 = await snap()
    return { ok: true, message: "Double clicked.", screenshotBase64 }
  },

  sendKeys: async (args: { selector: string; text: string; clear?: boolean }) => {
    const { page } = await ensureBrowser()
    const locator = page.locator(args.selector).first()
    await locator.waitFor({ state: "visible", timeout: 1000 })
    if (args.clear) {
      await locator.fill("")
    }
    await locator.type(args.text, { delay: 20 })
    const screenshotBase64 = await snap()
    return { ok: true, message: `Typed into ${args.selector}`, screenshotBase64 }
  },

  scroll: async (args: { x?: number; y?: number; to?: "top" | "bottom" }) => {
    const { page } = await ensureBrowser()
    if (args.to === "top") {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }))
    } else if (args.to === "bottom") {
      await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }))
    } else {
      const y = args.y ?? 300
      await page.mouse.wheel(0, y)
      if (args.x) {
        await page.evaluate((dx) => window.scrollBy({ left: dx }), args.x)
      }
    }
    await new Promise((r) => setTimeout(r, 300))
    const screenshotBase64 = await snap()
    return { ok: true, message: "Scrolled.", screenshotBase64 }
  },
}
