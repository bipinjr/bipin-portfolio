# Client area: plan

Status: **waiting for Bipin's approval.** Nothing is built, no hosted database exists, and the live site is unchanged.
The data model is in [data-model.sql](data-model.sql), with its checks in [data-model.test.sql](data-model.test.sql).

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
| The site's build fails | The host keeps serving the last good version. After 15 minutes admin flags it. |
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
6. **Waiting photos are in private storage.** They open through links that expire in minutes, given out after the same check.

## Signing in

**Clients**
- The code is made by the system: 8 characters, without lookalikes such as 0/O and 1/I. It is shown to Bipin **once**. If it is lost, he makes a new one, which also signs that person out everywhere.
- Codes are stored only as scrypt hashes with a separate salt each, plus a secret kept outside the database. The database refuses anything that is not a hash.
- **Five wrong tries on a number locks it for 15 minutes.** There is also a limit of 30 tries an hour per internet address. Tries are counted before the code is checked, so sending many at once does not help.
- An unknown number and a wrong code give the same message in about the same time, so nobody can find out who the clients are.
- A sign-in lasts 30 days, in a cookie that page scripts cannot read.
- Known limit: someone who knows a client's number can lock it on purpose for 15 minutes. Bipin can unlock it in admin.

**Bipin is the only admin.** He signs in with a password he sets himself, plus a code from an authenticator app. There is no sign-up page and no "add admin" button. The account is made by a script he runs once, the database refuses a second one, and the website's own database access cannot add, remove or hand over an admin. The password is hashed the same way as client codes, and wrong tries are limited the same way. Admin opens every client, so it gets a stronger lock than a code alone.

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

## The nine extras

All nine are wanted and now part of the plan.

| Extra | How it works | Good to know |
|---|---|---|
| **Needed from you** | Bipin lists what he is waiting for, such as "Your logo". The client answers or uploads a photo or PDF, and Bipin marks it done. | Files stay private, like waiting photos |
| **WhatsApp login message** | Making a code shows a button that opens WhatsApp with the message written | It has to be at that moment, because a code cannot be read again later. Bipin still presses send. |
| **Before and after, with undo** | Both are shown side by side before approving. Any older version can be published again with one tap. | Undo makes a new version, so nothing is lost. Items added to the site since then stay as they are. It covers words and photos; a layout change is undone in GitHub. |
| **Kannada and Hindi** | A language choice for each person, kept between visits | Bipin or someone fluent should read the translations before launch. What clients type is not translated. |
| **Payments and renewals** | What is quoted, agreed, due and paid, and when each domain and hosting plan renews | A record only. It takes no money, so UPI or bank transfer carries on as now. |
| **Email when a client sends something** | One email to Bipin covering everything waiting from that client, not one for each item | Needs a free Resend account. Alerts are queued, so if email is down they go out later. |
| **Free change limit** | A monthly number for each client. Approved changes count; declined ones do not, and Bipin can excuse any. Both see "3 of 5 used". | Past the limit, admin asks Bipin for a price. Once a change has a price, it cannot go out until the client agrees to it. |
| **Visits and enquiries** | A tiny counter on the client's site, with no cookies. Enquiries are taps on WhatsApp, call, email or the form button. | It counts taps, not messages received. If this site is down, only the counts are missed. That site's privacy page needs a line about it. |
| **I want something new** | The client describes it. Bipin replies with a price, and they agree or not. | It becomes a charge once priced |

## Clients editing their own website

Like Lovable, with one difference: nothing a client does reaches their real site until Bipin approves it. Two ways in, built in this order.

### 1. Click to edit

The client sees their own site inside the dashboard, taps a heading, price or photo, and changes it there. They see it in place straight away. **Send to Bipin** then works exactly as in the steps above.

- It is another way to make the same changes, so the same limits and approval apply, and it costs nothing to run.
- Only listed items respond to a tap. Each is marked in the site's code during preparation.
- The editing script wakes up only inside this dashboard. Visitors to the site never see it.

### 2. Ask for it in words

One box: "Close on Sundays" or "Add a section for bridal work". What happens depends on what is asked.

| | Words and photos already listed | Layout, or something new |
|---|---|---|
| Example | "Change Saturday to 10 to 4" | "Add a gallery under the prices" |
| What the AI may do | Suggest new values for listed items. It writes no code. | Edit a copy of that one site on a separate branch |
| What the client sees | The change in place, to keep or throw away | A private preview link, and they can ask for more |
| Then | Waiting for Bipin, like any change | Bipin looks, fixes what he wants, sets a price, and merges it once the client agrees |
| Estimated AI cost | About 2 US cents a request | About $0.30 to $1.50 a request |

These are estimates at Claude Opus 5.6 prices ($4 per million tokens in, $20 out), not measurements. Claude Sonnet 5.6 costs half as much and may need more fixing. The first tests on a made-up site will give real numbers. **Each client has a monthly limit, starting at $3.** The most a request could cost is set aside before it starts, and a request that could pass the limit is refused.

**Keeping it safe.** What a client types is treated as untrusted, including text copied from elsewhere that tries to give the AI orders.

- The AI works in a throwaway machine that holds a copy of one client's site, with no keys, no other client's files, and almost no internet access.
- It never touches GitHub. Our server checks its work first, and refuses changes to settings, packages, server code or automation. Then our server saves the branch.
- Bipin approves one exact commit. If the branch moves after he looked, he has to look again.
- GitHub cannot limit a key to one branch. So the live branch is protected by our server never writing AI work to it, plus GitHub's own branch protection where the plan includes it.
- Previews must hold none of the client's real keys, because they run code nobody has reviewed yet.

### Which sites can use it

| Site | Form in the dashboard | Click to edit | Words by prompt | Layout by prompt |
|---|---|---|---|---|
| On GitHub, and prepared | Yes | Yes | Yes | Yes |
| Anything else, such as Wix or WordPress | Yes, and Bipin makes the change by hand | No | Yes, and Bipin makes the change by hand | No |

## Look

The portfolio is warm paper, clouds, robots and an italic serif. The client area should feel like a different place: a plain, well-made counter book. The client's own site is the most colourful thing on the screen.

- **Colour:** white page, near-black ink `#16201c`, hairlines `#d8dedb`, one bottle green `#0b5d46` for actions, and marigold `#e3a008` only for "waiting".
- **Type:** Anek Latin, by the Indian foundry Ek Type. It has matching Kannada and Devanagari families.
- **Layout:** phone first, one column, big touch targets. Rows with lines between them, not a grid of cards or a wall of numbers.
- **Motion:** 160 to 220 ms fades and slides, and an edited row settles into its new state. No blur anywhere. Visitors who ask for reduced motion get none.
- **Wording:** plain and specific: "Send to Bipin", "Waiting for Bipin", "On your site".

```
/client, on a phone                     /client/admin, on a laptop
┌──────────────────────────────┐        ┌────────────────┬───────────────────────────────────┐
│ Marigold Tailors    Sign out │        │ To approve   2 │ Marigold Tailors                  │
│ ┌──────────────────────────┐ │        │                │ Opening hours                     │
│ │   picture of their site  │ │        │ Clients        │   now   10 to 6                   │
│ └──────────────────────────┘ │        │  Marigold      │   new   10 to 8                   │
│ marigold.example   Open site │        │  Blue Kite     │   [Approve]   [Decline, with note]│
│                              │        │                │ ───────────────────────────────── │
│ Plan ─ Design ─ BUILD ─ Live │        │ + Add client   │ Main photo                        │
│ "Home page is ready to see"  │        │                │   [now]  →  [new]                 │
│ ──────────────────────────── │        │                │   [Approve]   [Decline, with note]│
│ Opening hours                │        │                │                                   │
│ 10 to 8    Waiting for Bipin │        │                │ Progress · Content · Logins · Site│
│ ──────────────────────────── │        └────────────────┴───────────────────────────────────┘
│ Main photo             Change│
│ ──────────────────────────── │
│ Prices                   Edit│
└──────────────────────────────┘
```

## How it fits this repository

- `/client` and `/client/admin` are two separate small apps with their own HTML and styles. The portfolio's bundle does not grow, and its styles cannot leak either way.
- One server function under `/api` handles everything. `vercel.json` gets three rules above the existing catch-all.
- Both areas are marked `noindex` and stay out of the sitemap. The portfolio does not link to them.
- Photos are shrunk in the browser before upload. The server re-encodes them on approval, which also removes the location data phones add.
- PRs #19 and #20 are still open. This work starts from `main` and only overlaps #19 in `vercel.json` (its catch-all rule changes) and possibly `package.json`, so they can merge in any order with a small fix there. `index.html` is not touched.

## Hosting

- **Supabase:** one **new** project in Mumbai, used for nothing else. The free plan allows two running projects. An earlier attempt to create one was refused for being at that limit, but on 1 January 2027 the account showed only one running, so a place looks open. The limit also counts projects in any other organisation Bipin owns, which may not show here, so only trying will settle it. If it is refused, nothing is paused: Bipin chooses between pausing a project himself, a paid plan, or another Postgres host.
- **Until then:** the build runs on a local Postgres with a local folder for photos. Nothing in the data model needs Supabase, so the host can be chosen late. The hosted preview can show the pages, but signing in there needs a hosted database.
- **Staying awake:** a small daily job tidies expired sessions, which also creates some activity. Supabase does not promise that prevents a pause. If it does pause, clients cannot sign in until it is resumed, but their sites are not affected.
- **Testing:** made-up clients only, with numbers that cannot exist. They are deleted before launch. After launch, previews use a separate copy of the tables with their own database roles, never the real ones.
- **Backups:** the free plan has none to rely on, so the daily job will also save an encrypted export.

## Order of work

Steps 1 to 7 can be shown as screenshots and recordings until the hosted database exists, which can happen at any point. Nothing merges to `main` without Bipin's yes.

1. Local database and the server function, so building can start before the hosting choice
2. Sign-in for clients and for admin, with the limits tested
3. Admin: add a client, logins with the WhatsApp message, progress, editable content
4. Client dashboard: progress, editing, photos, sending, in three languages
5. Approving and publishing with before, after and undo, proven end to end on a made-up demo site
6. Needed from you, something new, payments and renewals, free changes, email alerts, visits
7. Click to edit
8. Hosted database created, the same checks run there, and the preview link working in full
9. Full check on phones, keyboard and slow connections, and an attempt to break in as another client
10. Bipin's yes, test data deleted, launch, then the first real site connected
11. Editing by prompt, words first and then layout, with its own preview and its own yes

Prompt editing comes after launch on purpose. It is the riskiest part and the only one with a running cost, and everything else is useful without it.

## What is needed from Bipin, and when

| What | Needed for | Cost |
|---|---|---|
| A hosted database | Step 8 | Free if Supabase has a place open |
| A Resend account and key | Emails in step 6 going out for real | Free for this use. Without a domain it can only email the account's own address, which is enough here. |
| A GitHub key for the chosen repositories | Publishing to real sites, step 10 | Free |
| A Claude API key with a spending limit | Step 11 | Pay as used, estimates above. Separate from a Claude subscription. |
| Somewhere to run the AI's work (Vercel Sandbox) | Step 11, layout only | 5 hours of processor time a month on the free plan. On Pro, about 1 to 11 US cents a run in Vercel's own examples. |

Everything before its step is built and tested without it. Keys go into the host's settings, never into chat or this repository.

## Bipin decides

1. **This plan**, mainly publishing through GitHub, and prompt editing coming after launch.
2. **The new Supabase project.** If a place is open, it uses the last one, so another paused project could not be resumed while both are running.
3. **Vercel's plan, before launch.** The free plan is for personal, non-commercial use, and Vercel can pause sites that break that. A client area for paid work counts as commercial, as do client sites hosted on the same account. Pro is $20 a month. The preview can be built and reviewed before deciding.
4. **One sentence on the portfolio's Privacy page.** It says the site uses no cookies, which stops being true once `/client` sets a sign-in cookie. It is the only portfolio change proposed, and it waits for a yes.
5. **Before step 11 only:** which Claude model, and each client's monthly limit.
