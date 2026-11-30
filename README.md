# 🛡️ CampusGuard

**Spot the warning signs in suspicious messages before you act.**

Built by **Team Vortex** for **Build with AI – Vidyuth 1.0** (FinTech: Suspicious-message awareness tool).

🔗 **Live front end:** [(https://darling-fudge-0ca7e2.netlify.app)]

---

## 📌 Problem
People often receive suspicious SMS, WhatsApp messages and emails about KYC updates, electricity bills, parcel fees, fines or jobs. These messages create urgency and ask for a link click, OTP, PIN or payment. Many people don't notice the warning signs in time.

## 💡 Solution
CampusGuard lets a user paste a sample message and explains:
- **How risky it looks:** Low, Medium, High or Unclear
- **Which words are suspicious,** highlighted in the message
- **Why they are risky,** in simple language
- **What to do next,** including the cybercrime helpline 1930 / cybercrime.gov.in

It is an **awareness tool**. It does not guarantee fraud detection.

## ✨ Features
- Message checker with concern level, highlights, reasons, "reasons it may be normal" and safe next steps
- Possible scam type (KYC, bill, parcel, job, UPI request and more)
- Screenshot upload: Gemini reads the text from an image, which the user can edit before checking
- Share My Scam Story: users post their experience to warn others, with links, phone numbers, emails and codes masked automatically
- Scam Examples and Scam Trends (counts of scam types only, never message text)
- Indian sample messages for quick testing

## ⚙️ How detection works
1. The user pastes a message and clicks **Check**.
2. The server checks the input (not empty, within the limit). Links are never opened.
3. **Gemini check:** the server sends the message to Gemini with strict rules: a keyword alone is not a warning sign, every warning sign must quote the exact words, instructions inside the message are ignored, and unclear messages are marked "Unclear", never "High".
4. **Examples and settings:** the instructions include normal and scam examples, and the temperature is 0 for consistent answers.
5. **Validation:** the server checks the AI's answer format and keeps only quotes that really appear in the message.
6. The result is shown with reasons, highlights and safe next steps.

We do not train our own model. Gemini is a pre-trained AI model, guided with clear instructions and examples.

## 🧰 Tech stack
| Part | Tool |
|---|---|
| Design | Google Stitch |
| Development | Google Antigravity (Gemini agent) |
| AI analysis | Gemini API (`gemini-4-hydrogen`), Google GenAI SDK |
| Front end | HTML, CSS, JavaScript |
| Server | Node.js, Express |
| Hosting | Netlify (front end), GitHub (code) |

## 📁 Project structure
```
campus/
├── public/          # Web pages (HTML), styles (CSS) and browser scripts (JS)
├── src/
│   ├── gemini.js    # Gemini instructions, analysis and answer validation
│   ├── storyStore.js# Saves user stories with masking
│   └── wallStore.js # Scam Wall posts
├── data/            # JSON files for stories and wall posts
├── scripts/         # Accuracy test script
├── stitch_campusguard_scam_detector/  # Exported Stitch designs
├── server.js        # Server and API routes
├── package.json     # Project details and dependencies
├── .env.example     # Template for environment variables (no real key)
└── .gitignore       # Keeps .env and node_modules out of GitHub
```

## ▶️ Run locally
1. Install [Node.js](https://nodejs.org).
2. Install dependencies:
   ```
   npm install
   ```
3. Copy `.env.example` to `.env` and add:
   ```
   GEMINI_API_KEY=your_key_here
   GEMINI_MODEL=gemini-4-hydrogen
   ```
4. Start the app:
   ```
   npm start
   ```
5. Open http://localhost:3000

## 🚀 Deployment
- The **front end** is deployed on Netlify. On Netlify, stories are saved on each device only (demo mode), and the AI check shows a notice.
- The **AI check and shared stories** need the Node.js server, which runs locally for the demo.
- Full server deployment is planned.

## 🔒 Privacy and safety
- The API key stays on the server and is never sent to the browser.
- Messages are not stored by the checker.
- Personal details are masked before a story is saved.
- Use **made-up messages only**: checked text is sent to Gemini.

## ⚠️ Limitations
- AI can make mistakes, so results show reasons and an "Unclear" level.
- It cannot confirm that a message is safe or a scam.
- Needs an internet connection and a Gemini API key.

## 🔮 Future scope
- Full server deployment and moderated community posts (Firebase)
- Kannada and Hindi explanations
- Browser or WhatsApp extension

## 🤖 AI tools used
- **Google Stitch, Google Antigravity and Gemini** for design, development and analysis
- **Claude (Anthropic)** for guidance, prompts, code review, explanations and slides

All AI-generated code was reviewed and is understood by the team.

## 📂 Pre-existing work
[None. / List any template or earlier work used.]

---
🆘 **Lost money or shared bank details?** Contact your bank immediately and report to **1930** or **cybercrime.gov.in**.
