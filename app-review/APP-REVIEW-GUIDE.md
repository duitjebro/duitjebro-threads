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

## Step 4. Screen videos (done 24 Dec 2026)
Claude recorded them with the tool in `review/server.mjs`. They are in `app-review/recordings/` on Arman's PC (not on GitHub), 1080p, English captions plus narration:
- `1-threads_basic.mp4`
- `2-threads_keyword_search.mp4`
- `3-threads_manage_mentions.mp4`

Each one starts with the login. The demo reply is a real reply under our own post.

## Step 5. Request the permissions (you, 10 min; copy the text below)
Go to **App Review → Permissions and Features** (or the Threads use case's **Permissions** list). Next to each permission, click **Request advanced access**, then fill in the form.

### threads_basic
**How will your app use this permission?**
> Duit Je Bro (@duit.jebro) is a personal finance and takaful (Islamic insurance) awareness account in Malaysia. This app is used only by our own Threads account; members of the public do not log in to it.
>
> We use threads_basic to connect our own Threads account and to read our own profile (username, name, picture) and our own posts. The app shows them in our tool, so we can check that the right account is connected, see what we have posted, and open each post on Threads. It is also needed for the other Threads permissions we request. We do not collect profile data of other people with this permission.

**Screencast:** upload `1-threads_basic.mp4`.

### threads_keyword_search
**How will your app use this permission?**
> Duit Je Bro (@duit.jebro) is a personal finance and takaful (Islamic insurance) awareness account in Malaysia, run by a licensed takaful agent. This app is used only by our own Threads account; members of the public do not log in to it.
>
> We use threads_keyword_search to find recent public posts where people in Malaysia ask for help with takaful, medical cards or hibah, using search phrases such as "takaful mana bagus" and "nak ambil medical card". For a relevant post, the app reads the post text and the author's username, skips accounts that sell insurance, and publishes a short reply from @duit.jebro that answers the question. When the reply is about takaful it says we are an Etiqa agent. These replies contain no links.
>
> Replies are drafted with AI assistance under fixed rules and published automatically. They are rate limited: at most one reply per post, five per day in total, and only between 9am and 10pm. We store only a log of the posts we replied to (post ID, username, our reply, link), kept for up to 12 months. Anyone can ask us to delete their data or stop replying, as described in our data deletion instructions.

**Screencast:** upload `2-threads_keyword_search.mp4`.

### threads_manage_mentions
**How will your app use this permission?**
> Duit Je Bro (@duit.jebro) is a personal finance and takaful awareness account in Malaysia. This app is used only by our own Threads account.
>
> We use threads_manage_mentions to read public posts that mention @duit.jebro, for example when someone tags us in a question about medical cards or family protection, so we can reply from @duit.jebro and answer them. Replies are drafted with AI assistance under fixed rules and published automatically, at most one reply per mention. We log only the mention ID, username, our reply and link, kept for up to 12 months.

**Screencast:** upload `3-threads_manage_mentions.mp4`.

**Testing instructions (if asked):**
> This is a server-side tool for our own Threads account (@duit.jebro). There is no public login. Each screencast starts with the Threads login and permission screen. The first then shows our profile and posts, the second shows a keyword search, publishing a reply and viewing it on Threads, and the third shows our mentions, the conversation under one, and the same post on Threads.

Click **Submit for review**.

## Step 6. Publish the app (you, 1 min)
If the dashboard says the app must be **Published / Live** before the review, go to **Publish** in the left menu and click **Publish**.

## Step 7. Wait, then tell Claude "check Meta"
You will get an email when the review is done, usually within a few days to 2 weeks, and you can also see the status under **App Review → Requests**. Once the review is approved:
- Claude runs a test search to confirm that strangers' posts now come back.
- With your OK, Claude switches on the "join conversations" job (at most 5 replies a day).

If Meta rejects it, paste the rejection reason to Claude. The usual fixes are a clearer video or a clearer description.
