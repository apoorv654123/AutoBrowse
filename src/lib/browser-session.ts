import { chromium, type Browser, type Page } from "playwright"

type Session = {
  browser: Browser | null
  page: Page | null
}

declare global {
  // eslint-disable-next-line no-var
  var __playwrightSession: Session | undefined
}

function getSession(): Session {
  if (!globalThis.__playwrightSession) {
    globalThis.__playwrightSession = { browser: null, page: null }
  }
  return globalThis.__playwrightSession
}

export async function ensureBrowser(): Promise<{ browser: Browser; page: Page }> {
  const session = getSession()

  if (!session.browser) {
    session.browser = await chromium.launch({ headless: false })
  }
  if (!session.page) {
    const context = await session.browser.newContext({
      viewport: { width: 1280, height: 700 },
    })
    session.page = await context.newPage()
  }

  return { browser: session.browser, page: session.page }
}

export async function teardown(): Promise<void> {
  const session = getSession()
  try {
    if (session.page) {
      await session.page.context().close()
    }
  } catch {}
  try {
    if (session.browser) {
      await session.browser.close()
    }
  } catch {}

  session.browser = null
  session.page = null
}
