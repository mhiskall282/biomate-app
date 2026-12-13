# Add API keys (Integrations)

**For:** anyone whose role includes **"Add, test, switch off and remove AI and service API keys"** (`integrations.manage`). Only the built-in **Super administrator** role has it at first.

BioMate's smart features use three outside services. Each needs an API key: a long secret code that tells the service your school is allowed to use it, and who pays.

| Service | What it switches on in BioMate | Cost |
|---|---|---|
| **OpenAI** | AI tutor, topic quizzes, "Explain with AI" for lab results, specimen identification from photos | Pay as you go; prepaid credit |
| **Khaya (GhanaNLP)** | Translation into Twi, Fante, Ewe, Ga, Dagbani, Gurene and Kusaal | Free plan with a small monthly quota; paid plans |
| **YouTube Data API** | Video suggestions on topic pages | Free, within Google's daily quota |

Everything else (topics, labs, 3D models, progress, glossary) works with no keys at all.

> Provider websites change their menus from time to time. If a button below has moved, look for the same words (Billing, API keys, Credentials) on the provider's site.

## How it works

- Paste a key in **Admin → Integrations**. The feature switches on for everyone immediately, with no restart.
- **Test connection** makes one small, real call to the service and tells you in plain words whether the key works.
- Keys are stored **encrypted** on the server (AES-256-GCM). After saving, nobody can see the key again, not even you. BioMate shows only its last 4 characters so you can recognise it.
- **Switch off** stops a service without deleting its key, for example to pause AI spending.
- Every change and test is written to the **audit log**. The key itself never is.
- If the server operator also set a key as an environment variable (`OPENAI_API_KEY` and so on), a key saved in the dashboard takes priority. Remove the dashboard key to go back to the environment one.

> If the page says "This server can't store keys from the dashboard yet", the person who runs the server must set `SETTINGS_ENCRYPTION_KEY` first (see [the operator steps](#for-the-server-operator-encryption-key)).

---

## 1. OpenAI (AI tutor, quizzes, identification)

**You need:** an email address and a payment card for credit.

1. Go to <https://platform.openai.com/signup> and create an account (or sign in).
2. **Add credit:** open **Settings → Billing** (<https://platform.openai.com/settings/organization/billing>) and add prepaid credit. Without credit, the key is accepted but every answer fails, and BioMate tells learners the service "has run out of credit".
3. **Set a budget** so a busy term can't surprise you: in **Settings → Limits**, set a monthly budget and an email alert.
4. **Create a project for BioMate** (recommended): **Settings → Projects → Create project**, name it "BioMate". A separate project keeps BioMate's usage and limits apart from anything else.
5. **Create the key:** open <https://platform.openai.com/api-keys>, choose **Create new secret key**, pick the BioMate project, name it (for example "BioMate server"), and use **All** permissions (or Restricted with **Model capabilities: Write**). Copy the key; OpenAI shows it only once.
6. In BioMate, open **Admin → Integrations → OpenAI**:
   1. Paste the key into **API key**.
   2. Select **Test this key**. You should see "✓ Connected. The key works and the model … answered."
   3. Select **Save key**. The status changes to **On · key ending …**.
7. **Model:** leave the default unless your account can't use it. The test then reports "this account can't use the model". In that case, enter a model your OpenAI project allows and select **Save model**.

**Controls in BioMate:** set **AI requests per learner per day** in **Admin → Settings**. 0 turns AI off for everyone; the server operator also sets a server-wide daily cap.

## 2. Khaya (translation into Ghanaian languages)

1. Open <https://khaya.ai/pricing> and choose the plan you want. The developer sign-up is at <https://app.khaya.ai/signup>.
2. Sign up and confirm your email.
3. In the Khaya app, open the **API Keys** page and **create a key**. Copy it.
4. In BioMate, open **Admin → Integrations → Khaya (GhanaNLP)**. Paste the key and select **Test this key**: a working key shows the Twi translation of "Hello". Then select **Save key**.

Check the plan's monthly quota on the pricing page. When it runs out, translation shows "has run out of credit" until it resets or you upgrade. For enterprise plans, Khaya lists the contact `subscriptions@khaya.ai`.

## 3. YouTube Data API (video suggestions)

**You need:** a Google account.

1. Open the Google Cloud console: <https://console.cloud.google.com/>. If asked, accept the terms and **create a project** (for example "BioMate").
2. **Enable the API:** open <https://console.cloud.google.com/apis/library/youtube.googleapis.com>, check the BioMate project is selected at the top, and select **Enable**.
3. **Create the key:** go to **APIs & Services → Credentials → Create credentials → API key**. Copy it.
4. **Restrict the key** (strongly recommended): on the key's page, under **API restrictions**, choose **Restrict key** and tick only **YouTube Data API v3**. Save. If your server has a fixed public IP address, you can also add it under **Application restrictions → IP addresses**.
5. In BioMate, open **Admin → Integrations → YouTube Data API**. Paste the key, select **Test this key**, then **Save key**.

The free quota is 10,000 units a day; each new search costs 100 units. BioMate caches results for 24 hours so the same topic doesn't use quota twice.

---

## What the test results mean

| Message starts with | Meaning | What to do |
|---|---|---|
| ✓ Connected | The key works | Save it (if you haven't) |
| No API key is set | Nothing to test | Paste a key first |
| This service is switched off | It's paused | Select **Switch on** |
| The service rejected this API key | Wrong, incomplete, revoked or expired key | Copy it again, without spaces; create a new key if needed |
| …has no credit left / quota is used up | The account can't pay for calls | Add credit (OpenAI), upgrade the plan (Khaya), or wait for the daily reset (YouTube) |
| The key works, but this account can't use the model | OpenAI project has no access to that model | Choose another model under **Model** |
| "YouTube Data API v3" is not enabled | Key is fine, API is off in that Google project | Step 2 of the YouTube section |
| …is rate limiting this key | Too many calls just now | Wait a minute and test again |
| Couldn't reach the service | The server can't reach the internet, or the service is down | Ask the server operator to check the connection and firewall |
| Stored key cannot be read | The server's encryption key changed | Paste the key again (and tell the operator) |

## Keeping keys safe

- Never send keys by chat or email, or put them in documents or screenshots. Paste them straight from the provider's page into BioMate.
- Give `integrations.manage` to as few people as possible. The **Administrator** starter role deliberately doesn't include it.
- **Rotate** keys (create a new one, save it, then delete the old one at the provider) every 90 days, when someone with access leaves, or immediately if a key may have leaked. See [runbooks/key-rotation.md](../../runbooks/key-rotation.md).
- Use provider budgets and alerts. BioMate's daily limits are a second line of defence, not the only one.

## For the server operator: encryption key

Keys saved in the dashboard are encrypted with `SETTINGS_ENCRYPTION_KEY`. It is required in production and when using `DATABASE_URL`.

```bash
# Generate once (Bash on the server, or PowerShell with node installed):
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

- Put it in the server's secret store or `backend/.env` (mode 600), then restart BioMate.
- **Back it up separately from the database.** Without it, saved keys can't be decrypted, and administrators must enter them again. Nothing else is lost.
- For a single machine using the embedded database in development, BioMate creates `data/settings-encryption.key` automatically and logs a warning.
