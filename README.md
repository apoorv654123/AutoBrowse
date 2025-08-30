# 🤖 AutoBrowse – AI Browser Agent

Demo Video Link: https://youtu.be/gUY67wgBUbI

AutoBrowse is an **AI-powered browser automation agent** built with:
- [Next.js](https://nextjs.org/) (v15, TypeScript)
- [Vercel AI SDK](https://sdk.vercel.ai/)
- [Google Gemini](https://ai.google.dev/)
- [Playwright](https://playwright.dev/)

With AutoBrowse, you only need to provide:
- Your **credentials** (email & password)
- The **website link**

➡️ The AI agent will **open the browser, navigate to the site, automatically locate the login/authentication form, fill in the details, and log you in**.  
All actions are visible step-by-step with screenshots, and the agent plans its next move after every step.

---

## 🚀 Features
- Natural language instruction: *“Go to ui.chaicode.com and log in with my credentials”*
- Tool-calling with Playwright:
  - `openBrowser`
  - `openURL`
  - `takeScreenshot`
  - `clickOnScreen`
  - `sendKeys`
  - `scroll`
  - `doubleClick`
- AI reasoning with **Google Gemini 2.0 Flash**
- Automatic screenshots after every action so the AI can see progress
- Built with **Next.js App Router + TypeScript**

---

## 📦 Installation & Setup

### 1. Clone the repository
```bash
git clone https://github.com/apoorv654123/AutoBrowse.git
cd autobrowse
````

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env.local` file in the project root:

```env
GOOGLE_API_KEY=your_google_gemini_api_key
```

You can get an API key from [Google AI Studio](https://aistudio.google.com/).

### 4. Install Playwright browsers

```bash
npx playwright install
```

### 5. Run the dev server

```bash
npm run dev
```

Now visit: [http://localhost:3000](http://localhost:3000)

---

## 🖥️ Usage

1. Open the web UI at `http://localhost:3000`

2. Enter a natural language prompt like:
    ```
    Go to ui.chaicode.com
    Locate the authentication form
    Fill email = "test@test.com" and password = "123456"
    Click the submit button
    ```

3. The AI agent will:

   * Launch a browser
   * Go to the site
   * Take a screenshot
   * Locate the login form
   * Fill in your credentials
   * Click the submit button
   * Continue until login is complete ✅

<br />

## 📁 Project Structure

```
.
├── app/
│   ├── api/agent/route.ts    # AI Agent API route (tool-calling with Gemini)
│   ├── page.tsx              # Simple frontend UI for sending prompts
├── lib/
│   ├── browser-session.ts    # Create the browser session using Playwright
│   └── tools.ts              # Playwright tools exposed to the agent
├── package.json
├── tsconfig.json
├── README.md
└── .env.local
```

<br />

## ⚡ Example Prompt

```
Go to https://example.com
Fill in email = "myemail@example.com" and password = "mypassword"
Click login button
```

<br />

## 🛡️ Notes

* This project is for **educational/demo purposes**.
* Avoid using it on sites that **disallow automated login** (check their Terms of Service).
* Never commit or share your real credentials in code.
