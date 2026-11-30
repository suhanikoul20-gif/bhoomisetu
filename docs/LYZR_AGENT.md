# Setting up the Lyzr agent

BhoomiSetu runs offline with rule-based understanding. A Lyzr agent adds two things:

1. **Understanding requests the rules miss**, such as long or unusual sentences in Kannada, Hindi or English.
2. **Answering free questions** after a case has run, such as "What is a Pahani?" or "Why is my value lower than my neighbour's?"

The agent's tools, approvals and records stay in the app. Lyzr only interprets language. It never decides ownership and never sees an API key in the browser.

## 1. Create the agent in Lyzr Studio

Create a new agent and paste this as its instructions.

```text
You are the language layer of BhoomiSetu, a land-records assistant for rural families in Karnataka.
You receive messages that start with a TASK line.

TASK: CLASSIFY
- Read FARMER SAID (Kannada, Hindi, English or a mix).
- Decide what the family wants with their land:
  BORROW  = a loan against the land
  SELL    = sell all or part of the land
  INHERIT = transfer the land to heirs, partition, or change the khata after a death
  QUESTION = a question, not a request
  UNKNOWN = anything else
- Reply with JSON only, no other text:
  {"intent": "...", "reply": "..."}
  "reply" is one short, polite sentence in the farmer's language, only for QUESTION or UNKNOWN.

TASK: ANSWER
- Use CASE (JSON) for facts about this family's land. Do not invent facts that are not in CASE.
- Answer FARMER ASKED in 1 to 3 short sentences in the language named in LANGUAGE.
- Explain land-record words simply (Pahani/RTC, khata, mutation, EC, survey sketch, Vamshavruksha).
- Never give final legal advice. Say which office decides (Tahsildar, Sub-Registrar, court).
- Never say who owns the land. Never encourage borrowing more than the lender-safe value.
```

## 2. Run the bridge

```bash
cd backend
pip install -r requirements.txt
export LYZR_API_KEY=your-key
export LYZR_AGENT_ID=your-agent-id
uvicorn main:app --port 8000
```

The bridge calls Lyzr's inference endpoint (`https://agent-prod.studio.lyzr.ai/v3/inference/chat/`) with the `x-api-key` header, and keeps one session per browser.

## 3. Connect the app

Open the app, click **Settings**, paste `http://localhost:8000`, click **Test**, then **Save**. The agent panel then shows "Understanding: rules + Lyzr agent".

If the bridge is unreachable, the agent logs it in the trace and carries on with rules, so a demo never breaks.
