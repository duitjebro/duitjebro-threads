# Meta App Review: step by step

**Goal:** advanced access for `threads_keyword_search`, so the bot can find strangers' posts, and for `threads_manage_mentions`, so it sees every mention of @duit.jebro, not only testers'.
Your other permissions (posting and replies on your own account) already work and need no review.

Do the steps in order. Each one says who does it.

---

## Step 1. Put the privacy pages online (you, 3 min)
1. Open app.netlify.com, then your **duitjebro** site, then the **Deploys** tab.
2. Drag the whole `app-review/netlify-deploy` folder onto the box that says "drag and drop your site output folder here".
   - The folder holds your current live page, unchanged, plus `privacy.html` and `data-deletion.html`. Your landing page stays exactly as it is now.
3. Check that these two links open:
   - https://duitjebro.netlify.app/privacy.html
   - https://duitjebro.netlify.app/data-deletion.html

## Step 2. App settings (you, 5 min)
In developers.facebook.com, go to **My Apps**, open your app, then **App settings → Basic**:

| Field | What to enter |
|---|---|
| App icon | Your Duit Je Bro logo or profile picture: square, 512–1024 px, PNG or JPG |
| Privacy Policy URL | `https://duitjebro.netlify.app/privacy.html` |
| User data deletion | choose "Data deletion instructions URL", then enter `https://duitjebro.netlify.app/data-deletion.html` |
| Category | Business and Pages (or Utility if that is not listed) |
| Contact email | your email |

Click **Save changes**.

In the Threads use case **Settings** (where you set the redirect URL before), put the same data-deletion link in **Delete callback URL**. Keep `https://duitjebro.netlify.app/` in Redirect and Uninstall.

## Step 3. Business verification (you, only if the dashboard asks)
If App Review shows "Business verification required", follow its link. Use your SSM registration or your agency details, and have an IC and a business document ready. Meta usually takes 1–5 working days. If the dashboard does not ask for it, skip this step.

## Step 4. Record one screen video (you, about 5 min); Claude cuts it into three
Run `node review/server.mjs`, open http://127.0.0.1:5178 in Chrome (full window, other tabs closed), record with **Windows key + Alt + R**. No voice. Do not show a terminal, the app secret or the token. Do NOT remove the app from Threads settings: that would stop the live bot.
1. **Account** tab: wait 3 seconds on the permission list, click **Log in with Threads**, wait 3 seconds, click Continue/Allow. When the website opens, go back to http://127.0.0.1:5178 and click **Load my account**. Scroll slowly.
2. **Keyword search** tab: type `medical card`, click **Search public posts**. On a normal post of ours click **View conversation**, type a reply, click **Publish reply**, wait for "Reply published", click **View**.
3. **Mentions** tab: click **Load mentions**, then **View conversation** on the first one, then **open on Threads**.
4. Stop. The file lands in Videos/Captures. Claude adds English captions, hides the login code in the address bar, and makes three clips: threads_basic, threads_keyword_search, threads_manage_mentions. Each clip starts with the login.

## Step 5. Request the permissions (you, 10 min; copy the text below)
Go to **App Review → Permissions and Features** (or the Threads use case's **Permissions** list). Next to each permission, click **Request advanced access**, then fill in the form.

### threads_keyword_search
**How will your app use this permission?**
> Duit Je Bro (@duit.jebro) is a personal finance and takaful (Islamic insurance) awareness account in Malaysia, run by a licensed takaful agent. This app is used only by our own Threads account; members of the public do not log in to it.
>
> We use threads_keyword_search to find recent public posts where people in Malaysia ask for help with takaful, medical cards or hibah, using search phrases such as "takaful mana bagus" and "nak ambil medical card". For a relevant post, the app reads the post text and the author's username, skips accounts that sell insurance, and publishes a short reply from @duit.jebro that answers the question. When the reply is about takaful it says we are an Etiqa agent. These replies contain no links.
>
> Replies are drafted with AI assistance under fixed rules and published automatically. They are rate limited: at most one reply per post, five per day in total, and only between 9am and 10pm. We store only a log of the posts we replied to (post ID, username, our reply, link), kept for up to 12 months. Anyone can ask us to delete their data or stop replying, as described in our data deletion instructions.

**Screencast:** upload Video 1.

### threads_manage_mentions
**How will your app use this permission?**
> Duit Je Bro (@duit.jebro) is a personal finance and takaful awareness account in Malaysia. This app is used only by our own Threads account.
>
> We use threads_manage_mentions to read public posts that mention @duit.jebro, for example when someone tags us in a question about medical cards or family protection, so we can reply from @duit.jebro and answer them. Replies are drafted with AI assistance under fixed rules and published automatically, at most one reply per mention. We log only the mention ID, username, our reply and link, kept for up to 12 months.

**Screencast:** upload Video 2.

**Testing instructions (if asked):**
> This is a server-side tool for our own Threads account (@duit.jebro). There is no public login. The screencasts show the full flow: Threads login and permission screen, then the keyword search or mentions list, then publishing a reply and viewing it on Threads.

Click **Submit for review**.

## Step 6. Publish the app (you, 1 min)
If the dashboard says the app must be **Published / Live** before the review, go to **Publish** in the left menu and click **Publish**.

## Step 7. Wait, then tell Claude "check Meta"
You will get an email when the review is done, usually within a few days to 2 weeks, and you can also see the status under **App Review → Requests**. Once the review is approved:
- Claude runs a test search to confirm that strangers' posts now come back.
- With your OK, Claude switches on the "join conversations" job (at most 5 replies a day).

If Meta rejects it, paste the rejection reason to Claude. The usual fixes are a clearer video or a clearer description.
