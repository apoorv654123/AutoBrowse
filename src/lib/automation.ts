import { chromium, type Browser, type Page } from "playwright"

type AutomationResult = {
  logs: string[]
  screenshotBase64?: string
}

function isLikelyEmailName(name: string) {
  return /email|user/i.test(name)
}
function isLikelyPasswordName(name: string) {
  return /pass/i.test(name)
}

export async function runAuthAutomation(params: {
  url: string
  email: string
  password: string
  waitAfterSubmitMs?: number
}): Promise<AutomationResult> {
  const logs: string[] = []
  let browser: Browser | null = null
  let page: Page | null = null

  function log(m: string) {
    logs.push(m)
  }

  try {
    log(`Launching browser...`)
    browser = await chromium.launch({ headless: false })
    const context = await browser.newContext()
    page = await context.newPage()

    log(`Navigating to ${params.url} ...`)
    await page.goto(params.url, { waitUntil: "domcontentloaded", timeout: 45000 })

    // try to find a form that has both email/username and password inputs
    log(`Searching for authentication form...`)
    const forms = await page.$$("form")
    let targetForm: any = null

    for (const form of forms) {
      const inputs = await form.$$(":is(input, textarea)")
      let hasEmailLike = false
      let hasPasswordLike = false

      for (const input of inputs) {
        const type = (await input.getAttribute("type")) || ""
        const name = (await input.getAttribute("name")) || ""
        const id = (await input.getAttribute("id")) || ""
        const placeholder = (await input.getAttribute("placeholder")) || ""

        if (
          type.toLowerCase() === "email" ||
          isLikelyEmailName(name) ||
          isLikelyEmailName(id) ||
          /email/i.test(placeholder) ||
          type.toLowerCase() === "text" // some forms use text for email/username
        ) {
          hasEmailLike = true
        }

        if (type.toLowerCase() === "password" || isLikelyPasswordName(name) || isLikelyPasswordName(id)) {
          hasPasswordLike = true
        }
      }

      if (hasEmailLike && hasPasswordLike) {
        targetForm = form
        break
      }
    }

    if (!targetForm) {
      // fallback: search common selectors globally
      log(`Form not found by scan. Trying global selectors...`)
      targetForm = await page.$("form:has(input[type='password'])")
    }

    if (!targetForm) {
      throw new Error("Could not locate an authentication form on the page.")
    }

    // Fill email
    // Prefer explicit email input, fall back to text that looks like username/email
    const emailLocator =
      (await targetForm.$("input[type='email']")) ||
      (await targetForm.$("input[name*='email' i]")) ||
      (await targetForm.$("input[id*='email' i]")) ||
      (await targetForm.$("input[placeholder*='email' i]")) ||
      (await targetForm.$("input[type='text']"))

    if (!emailLocator) {
      throw new Error("Email/username input not found.")
    }
    log(`Filling email...`)
    await emailLocator.fill(params.email)

    // Fill password
    const passwordLocator =
      (await targetForm.$("input[type='password']")) ||
      (await targetForm.$("input[name*='pass' i]")) ||
      (await targetForm.$("input[id*='pass' i]"))

    if (!passwordLocator) {
      throw new Error("Password input not found.")
    }
    log(`Filling password...`)
    await passwordLocator.fill(params.password)

    // Click submit
    const submitLocator =
      (await targetForm.$("button[type='submit']")) ||
      (await targetForm.$("input[type='submit']")) ||
      (await targetForm.$("button:has-text('Sign in')")) ||
      (await targetForm.$("button:has-text('Log in')")) ||
      (await targetForm.$("button:has-text('Login')")) ||
      (await targetForm.$("button:has-text('Submit')")) ||
      (await targetForm.$("button"))

    if (!submitLocator) {
      throw new Error("Submit button not found.")
    }

    log(`Clicking submit...`)
    await submitLocator.click()

    const waitMs = params.waitAfterSubmitMs ?? 2500
    log(`Waiting ${waitMs}ms for post-submit state...`)
    await page.waitForTimeout(waitMs)

    log(`Capturing screenshot...`)
    const buffer = await page.screenshot({ fullPage: true })
    const screenshotBase64 = buffer.toString("base64")

    log(`Automation complete.`)
    return { logs, screenshotBase64 }
  } catch (err: any) {
    log(`Automation error: ${err.message}`)
    return { logs }
  } finally {
    try {
      await page?.close()
    } catch {}
    try {
      await browser?.close()
    } catch {}
  }
}
