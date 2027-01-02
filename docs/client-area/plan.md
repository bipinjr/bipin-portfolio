# Client area: plan

Status: **approved by Bipin and built up to step 7, on made-up data.** No hosted database exists, nothing is merged, and the live site is unchanged.
The data model is in [schema.sql](../../portal/db/schema.sql), with its checks in [schema.test.sql](../../portal/db/schema.test.sql).

## What it is

| Address | Who | What |
|---|---|---|
| `/` and every page today | Everyone | The portfolio, exactly as it is |
| `/client` | Clients | Sign in with phone number and secret code, then their own dashboard and website editor, and nothing else |
| `/client/admin` | Bipin, and no one else | Every client in one place: progress, logins, editable content, changes to approve, money and renewals |

**Done when:** a shop owner can change their opening hours or a photo from their phone without help, Bipin approves it in one tap, and it shows on their real site a few minutes later.

**It has failed if:** a client ever sees another client's data, a change goes out unapproved, or a client's site breaks because this one is down.

## How an approved change reaches the client's real site

Three ways were considered.

| | How | Good | Bad |
|---|---|---|---|
| **A. Save it into the site's own code (chosen)** | Approving commits the new text and photos to that site's GitHub repository. Its host rebuilds it, as with any push. | The client's site never depends on this one. Every change is in git history, so it can be undone. | Takes as long as a build, usually a minute or two. Each site needs one-time preparation. |
| B. The site reads from our database | Visitors' browsers fetch the content on each visit | Instant | If the database is down or paused, every client's site loses its content. Free Supabase projects pause after about a week of low activity. |
| C. The site reads a published file | Approving writes a file to online storage and the site loads it | Fast, works with any host | Still one shared thing that can break every site, and text appears late or is missed by Google |

**A is the choice** because B and C let a problem here break a client's business.

For a site that is not on GitHub, its delivery is set to **manual**: approving shows Bipin exactly what to change, with a "Mark as done" button. So every client can be in admin from day one.

### Step by step

1. The client edits "Opening hours". It is saved as a **draft** that only they see.
2. They press **Send to Bipin**. It becomes **waiting** and is frozen. If they change their mind, a new change replaces it. So what Bipin reads is exactly what gets published.
3. Bipin sees the old and new value side by side, and approves, or declines with a note the client can read.
4. Approving saves a numbered **version**: a full snapshot of that site's content.
5. The server makes one commit in that site's repository, containing `src/content/site.json` and any new photos.
6. The host rebuilds the site. The build also puts the version number in a small public file.
7. The server reads that file. When the number matches, the client sees **On your site**. Until then it says **Approved, going up now**, which is the truth.

### When something goes wrong

| Problem | What happens |
|---|---|
| GitHub is down, or the access key has expired | Marked **failed** in admin with the reason and a "Try again" button. The client's site keeps its current content. |
| The site's build fails | The host keeps serving the last good version. Admin keeps showing it as sent but not on the site. |
| Two approvals close together | Each version contains everything before it, so only the newest goes out, and an older one can never overwrite it. |
| Bipin edited `site.json` by hand | The server compares before writing. If the file is not what it last sent, it stops and asks which to keep. |

### Preparing a site, once

Move the text and photos the client may change into `src/content/site.json`, have the pages read from it, and list those items in admin. Only listed items can be edited, each with its own limits (such as 80 characters, or a wide photo), so a client cannot break their layout.

The commits use a GitHub key limited to the chosen repositories and to file contents only. They are authored as Bipin, which Vercel's free plan also requires for private repositories.

## Keeping clients apart

Each layer holds even if the one above it has a mistake.

1. **The browser never talks to the database.** It only calls our server, and no Supabase key is sent to it.
2. **Identity comes from the sign-in cookie.** The server never accepts a client id from a request.
3. **The database enforces it.** A client request runs under a role that can only see rows belonging to the signed-in client. If the code forgets to filter, the result is still only their own rows.
4. **Rows cannot be mixed up.** Every row carries its client, and paired keys stop it pointing at another client's site, field or photo.
5. **Private columns are not readable** by that role at all: Bipin's notes, repository names, phone numbers, code hashes.
6. **Photos and files are in the database too,** behind the same rules. They open only for the signed-in client they belong to, and for Bipin. There is no separate storage to leak from. Each file can be up to 4 MB, and the browser shrinks photos well below that.

## Signing in

**Clients**
- The code is made by the system: 8 characters, without lookalikes such as 0/O and 1/I. It is shown to Bipin **once**. If it is lost, Bipin makes a new one, which also signs that person out everywhere.
- Codes are stored only as scrypt hashes with a separate salt each, plus a secret kept outside the database. The database refuses anything that is not a hash.
- **Five wrong tries on a number locks it for 15 minutes.** There is also a limit of 30 tries an hour per internet address. Tries are counted before the code is checked, so sending many at once does not help.
- An unknown number and a wrong code give the same message in about the same time, so nobody can find out who the clients are.
- A sign-in lasts 30 days, in a cookie that page scripts cannot read.
- Known limit: someone who knows a client's number can lock it on purpose for 15 minutes. Bipin can unlock it in admin.

**Bipin is the only admin.** Signing in takes a password plus a code from an authenticator app. There is no sign-up page and no "add admin" button. The account is made once, at `/client/admin`, with the setup code from `connect.sql` (or by `portal/setup.mjs` on a computer), the database refuses a second one, and the website's own database access cannot add, remove or hand over an admin. The password is hashed the same way as client codes, and wrong tries are limited the same way. Admin opens every client, so it gets a stronger lock than a code alone.

## Data model

```
clients ─┬─ client_logins ── sessions        who can sign in
         └─ sites ─┬─ site_stages            Plan, Design, Build, Review, Live
                   ├─ site_updates           short notes from Bipin
                   ├─ site_fields            what this client may edit, and its approved value
                   ├─ photos
                   ├─ changes                draft, waiting, approved / declined
                   ├─ site_versions          a full snapshot for each approval, and whether it is live
                   ├─ needs ── need_files    "needed from you"
                   ├─ work_requests          "I want something new"
                   ├─ site_edits             layout changes made by prompt, each on its own branch
                   ├─ ai_turns               every prompt and its cost
                   └─ renewals · site_stats

clients ──── charges                         quoted, agreed, due, paid
login_tries · admins (one row) · admin_sessions · alerts · hits_seen · activity
```

A business can have several people signing in, and several sites. A phone number belongs to one person at one client.

## The twelve extras

All twelve are wanted and built.

| Extra | How it works | Good to know |
|---|---|---|
| **Needed from you** | Bipin lists what is missing, such as "Your logo". The client answers or uploads a photo or PDF, and Bipin marks it done. | Only that client and Bipin can open the files |
| **WhatsApp login message** | Making a code shows a button that opens WhatsApp with the message written | It has to be at that moment, because a code cannot be read again later. Bipin still presses send. |
| **Before and after, with undo** | Both are shown side by side before approving. Any older version can be published again with one tap. | Undo makes a new version, so nothing is lost. Items added to the site since then stay as they are. It covers words and photos; a layout change is undone in GitHub. |
| **Payments and renewals** | What is quoted, agreed, due and paid, and when each domain and hosting plan renews | A record only. It takes no money, so UPI or bank transfer carries on as now. |
| **Email when a client sends something** | One email to Bipin covering everything waiting from that client, not one for each item | Needs a free Resend account. Alerts are queued, so if email is down they go out later. |
| **Free change limit** | A monthly number for each client. Approved changes count; declined ones do not, and Bipin can excuse any. Both see "3 of 5 used". | Past the limit, admin asks Bipin for a price. Once a change has a price, it cannot go out until the client agrees to it. |
| **Visits and enquiries** | A tiny counter on the client's site, with no cookies. Enquiries are taps on WhatsApp, call, email or the form button. | It counts taps, not messages received. If this site is down, only the counts are missed. That site's privacy page needs a line about it. |
| **I want something new** | The client describes it. Bipin replies with a price, and they agree or not. | It becomes a charge once priced |
| **Quote first** | New work, or a change that needs one, gets a price. The client says yes or no in the dashboard. | The database refuses to approve a priced change before the yes, and refuses to turn an unanswered price into money owed |
| **Site down alert** | Every live site is opened every 15 minutes. If it fails twice in a row, 20 seconds apart, Bipin gets one email, and another when it is back. | It also shows at the top of admin |
| **Renewal reminders** | An email 30 days, 7 days and 1 day before a domain or hosting plan renews | "Renewed for a year" moves the date on |

## Clients editing their own website

Like Lovable, with one difference: nothing a client does reaches their real site until Bipin approves it. Two ways in, built in this order.

### 1. Click to edit

The client sees their own site inside the dashboard, taps a heading, price or photo, and changes it there. They see it in place straight away. **Send to Bipin** then works exactly as in the steps above.

- It is another way to make the same changes, so the same limits and approval apply, and it costs nothing to run.
- Only listed items respond to a tap. Each is marked in the site's code during preparation.
- The editing script wakes up only inside this dashboard. Visitors to the site never see it.

### 2. Ask for it in words

**Built so far: words.** The box is on "My website"; what comes back is checked like anything typed by hand and saved as drafts for the client to send.

One box: "Close on Sundays" or "Add a section for bridal work". What happens depends on what is asked.

| | Words and photos already listed | Layout, or something new |
|---|---|---|
| Example | "Change Saturday to 10 to 4" | "Add a gallery under the prices" |
| What the AI may do | Suggest new values for listed items. It writes no code. | Edit a copy of that one site on a separate branch |
| What the client sees | The change in place, to keep or throw away | A private preview link, and they can ask for more |
| Then | Waiting for Bipin, like any change | Bipin looks, fixes it if needed, sets a price, and merges it once the client agrees |
| Estimated AI cost | About 2 US cents a request | About $0.30 to $1.50 a request |

These are estimates at Claude Opus 5.6 prices ($4 per million tokens in, $20 out), not measurements. Claude Sonnet 5.6 costs half as much and may need more fixing. The first tests on a made-up site will give real numbers. **Each client has a monthly limit, starting at $3.** The most a request could cost is set aside before it starts, and a request that could pass the limit is refused.

**Keeping it safe.** What a client types is treated as untrusted, including text copied from elsewhere that tries to give the AI orders.

- The AI works in a throwaway machine that holds a copy of one client's site, with no keys, no other client's files, and almost no internet access.
- It never touches GitHub. Our server checks its work first, and refuses changes to settings, packages, server code or automation. Then our server saves the branch.
- Bipin approves one exact commit. If the branch moves after that look, it has to be looked at again.
- GitHub cannot limit a key to one branch. So the live branch is protected by our server never writing AI work to it, plus GitHub's own branch protection where the plan includes it.
- Previews must hold none of the client's real keys, because they run code nobody has reviewed yet.

### Which sites can use it

| Site | Form in the dashboard | Click to edit | Words by prompt | Layout by prompt |
|---|---|---|---|---|
| On GitHub, and prepared | Yes | Yes | Yes | Yes |
| Anything else, such as Wix or WordPress | Yes, and Bipin makes the change by hand | No | Yes, and Bipin makes the change by hand | No |

## Look

The client area looks like the rest of the portfolio: the same paper and cream cards, the same ink and terracotta, Onest with an italic serif accent, round buttons, and the hosts' speech bubbles. English only.

| Part | Place on the island | Host |
|---|---|---|
| Home | Arrival Plaza, with a pin for every part | Jr |
| My website | Foundry | Bolt |
| Progress | Summit | Scout |
| Needed from you | Clock tower | Lofi |
| Visitors | Lighthouse | Echo |
| Payments | Sky Harbour | Juno |
| Ask for more | Glasshouse | Dash |

- **The island is the home page's sharp film,** moving. Moving between places slides it; it is never zoomed while scrolling, and nothing is blurred.
- **Home opens with what the client has to do next,** then one card for each part. A card opens into its page, and Back returns to the same place.
- **Signing in:** the island stays put while the page scrolls. At each step a path lights up to a place, its host speaks, and a small example shows the thing happening: words being changed, steps ticking off, a bill turning to Paid, a change going live.
- **Phone:** the island on top or behind, a bar under the thumb, editing in a sheet. **Computer:** the portfolio's top menu, with the list and editor side by side.
- **Saved but not sent** shows a Send bar everywhere, the tap editor included.
- People who ask their phone for less motion get a still picture.

### Where the videos go

There are six places for a view of the island. Until a video arrives, the three that exist show the home page's island.

| Slot | Shown on | State |
|---|---|---|
| `client-login` | `/client` sign-in | Ready, using the home page's island |
| `client-dashboard` | Top of the client's home | Ready, using the home page's island |
| `admin` | `/client/admin` | Ready, using the home page's island |
| `services`, `products`, `other-pages` | Portfolio pages | Not built. They change the portfolio, so they wait for the videos and a yes. |

To add one: put a silent, looping 16:9 mp4 of about 2 MB and a still of its first moment in `public/video/places/`, named after the slot, then change that slot's line in `portal/ui/pictures.ts`. Bigger files can be sent as they are, and Claude shrinks them.
- **Wording:** plain and specific: "Send to Bipin", "Waiting for Bipin", "On your site".

## How it fits this repository

- `/client` and `/client/admin` are two separate small apps with their own HTML and styles. The portfolio's stylesheet is byte for byte the same as before, and its code only gains a split: React now sits in a file both can share.
- One server function under `/api` handles everything. `vercel.json` gets two rules above the existing catch-all.
- Both areas are marked `noindex` and stay out of the sitemap. The portfolio does not link to them.
- Photos are redrawn smaller in the browser before upload, which also removes the location data phones add. The server checks that each file really is a photo.
- PRs #19 and #20 are still open. This work starts from `main` and only overlaps #19 in `vercel.json` (its catch-all rule changes) and possibly `package.json`, so they can merge in any order with a small fix there. `index.html` is not touched.

## Hosting

- **Supabase:** a free project of its own, `client-area`, in Mumbai, used for nothing else. The tables, rules and roles are loaded, and `schema.test.sql` passed there inside a rolled-back transaction. Supabase's security advisor reports nothing.
- **Connecting it:** Bipin runs `portal/db/connect.sql` once in Supabase's SQL editor. It makes the passwords and the server secret inside his own database and shows them once; three go into Vercel for Preview, and the fourth is a one-day setup code for creating the admin at `/client/admin`. No secret passes through chat or this repository, and no computer is needed.
- **Demo:** a preview without those three settings runs the same code on a Postgres in the server's memory, with two made-up clients. Vercel runs several servers at once, so they pass the made-up rows to each other through its cache (`portal/server/shared.ts`). Each push to the preview starts the made-up data afresh. It can never run on the live site, where the client area says it is not open yet until a real database is connected.
- **Regular jobs:** one address does everything that runs on a clock: looking at sites, reminders, emails that did not go out, tidying up. Vercel Schedules can call it every 15 minutes on the free plan. The schedule is added at step 8. It also keeps the database active, though Supabase does not promise that prevents a pause. If it does pause, clients cannot sign in until it is resumed, but their sites are not affected.
- **Testing:** made-up clients only, with numbers that cannot exist, until Bipin's yes to launch.
- **Backups:** the free plan has none to rely on, so an encrypted export has to be added at step 8. **Not built yet.**

## Order of work

**Steps 1 to 7 are done.** Nothing merges to `main` without Bipin's yes.

1. Local database and the server function, so building can start before the hosting choice
2. Sign-in for clients and for admin, with the limits tested
3. Admin: add a client, logins with the WhatsApp message, progress, editable content
4. Client dashboard: progress, editing, photos, sending. Later redesigned twice: the second time in the portfolio's own look, in English.
5. Approving and publishing with before, after and undo, proven end to end on a made-up demo site
6. Needed from you, something new, payments and renewals, free changes, email alerts, visits
7. Click to edit
8. Hosted database created and checked (done). Still to do: connect the preview, the 15-minute schedule and the backup
9. Full check on phones, keyboard and slow connections, and an attempt to break in as another client
10. Bipin's yes, test data deleted, launch, then the first real site connected
11. Editing by prompt. Words are built and tested against a stand-in, and stay off until a Claude key is set. Layout is not built: it needs the throwaway machine described above.

Editing words by prompt was brought forward at Bipin's request. It only ever writes unsent drafts. Layout by prompt still comes after launch: it is the riskiest part.

## Checking it

- `npm run test:portal` runs the whole server on the in-memory database: sign-in limits, one client trying to reach another's data, approving, prices, reminders.
- With `CLIENT_DB_URL`, `ADMIN_DB_URL` and `OWNER_DB_URL` pointing at a **throwaway** database, it also tests publishing and emails against stand-ins for GitHub and Resend.
- `portal/db/schema.test.sql` tests the database rules alone.
- `npm run dev` opens the demo at `/client` and `/client/admin`.

## Server settings

| Name | What |
|---|---|
| `CLIENT_DB_URL`, `ADMIN_DB_URL`, `PORTAL_SECRET` | From `portal/db/connect.sql` |
| `ANTHROPIC_API_KEY` | The "say what to change" box. Without it the box is not shown. |
| `PUBLISH_GITHUB_TOKEN`, `PUBLISH_NAME`, `PUBLISH_EMAIL` | Sending changes to client sites |
| `RESEND_API_KEY`, `ALERT_EMAIL` | Alert emails |
| `PORTAL_URL`, `CRON_SECRET` | The address used in emails, and the key for the regular jobs |

## What is needed from Bipin, and when

| What | Needed for | Cost |
|---|---|---|
| Run `connect.sql` and copy three values into Vercel | Step 8 | Free |
| A Resend account and key | Emails in step 6 going out for real | Free for this use. Without a domain it can only email the account's own address, which is enough here. |
| A GitHub key for the chosen repositories | Publishing to real sites, step 10 | Free |
| A Claude API key with a spending limit | Words by prompt | Pay as used, estimates above. Separate from a Claude subscription. |
| Somewhere to run the AI's work (Vercel Sandbox) | Step 11, layout only | 5 hours of processor time a month on the free plan. On Pro, about 1 to 11 US cents a run in Vercel's own examples. |

Everything before its step is built and tested without it. Keys go into the host's settings, never into chat or this repository.

## Bipin decides

1. **Vercel's plan, before launch.** The free plan is for personal, non-commercial use, and Vercel can pause sites that break that. A client area for paid work counts as commercial, as do client sites hosted on the same account. Pro is $20 a month. The preview can be built and reviewed before deciding.
2. **One sentence on the portfolio's Privacy page.** It says the site uses no cookies, which stops being true once `/client` sets a sign-in cookie. It is the only portfolio change proposed, and it waits for a yes.
3. **The box's model and limit.** It uses Claude Opus 5.6 with a $3 monthly limit for each client. The client's words and listed items are sent to Anthropic, which the sentence on the Privacy page should say too.

## Invoices

- Made in admin from an agreed, due or paid amount. The client opens them under Payments and saves them as a PDF from the print button. A paid one also gives a receipt.
- Numbered in one unbroken series for each financial year, April to March (`2026-27/001`).
- Once made, an invoice cannot be edited or removed. A wrong one is cancelled and a new one takes a new number.
- Titled "Invoice", with no GST line. The GST setting in the database is held off until Bipin registers.
- Business details, PAN and payment details are typed in admin under "My invoice details". Never put real ones in this repository.

## Around the dashboard

- **First visit.** Jr walks a new client round the six places once on each phone. It is remembered on the phone only.
- **Add to phone.** `/client` has its own web manifest, so it opens from the home screen like an app.
- **Counter poster.** A QR code of the site's address, made in the browser, to print.
- **Last 30 days.** Visits, calls and changes done, as one picture to share or save.
- **Launch day.** For two weeks after the Live step is done: fireworks and a card to share.
- **Festival offers.** An item of kind `offer` (words, from, until). It is a change like any other, so it waits for approval. A site shows it with `<p data-offer data-from data-to hidden>` and the site kit keeps it hidden outside the dates.
- **Reviews.** One per client, after launch. It is public only if the client allowed it and Bipin approved it, through `portal.public_reviews()`. Nobody can edit a client's words. On a preview the portfolio labels them as made-up examples.
- **Before and after.** After Bipin approves, the client's home shows what was there and what is there now, with fireworks, until they tap Got it. The device remembers that.
- **The island's clock.** Morning, day, sunset and night follow the viewer's own clock, with windows and lamps lit at night. `?time=night` shows one on purpose.
- **WhatsApp.** Bipin types a number under My details; clients get a button that opens a chat. Left empty, it uses the number already on the portfolio. `portal.whatsapp()` gives a client that number and nothing else of his details.
- **Phone home.** Places sit two across.
