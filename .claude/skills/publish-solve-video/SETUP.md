# One-time YouTube API setup

The user does the console steps in their own browser, signed in to the Google account that owns the channel. Walk them through it one step at a time, and never type their credentials yourself.

1. In [Google Cloud console](https://console.cloud.google.com/), create a project (any name, e.g. `aoc-youtube`).
2. In **APIs & Services → Library**, find **YouTube Data API v3** and enable it.
3. Under **Google Auth Platform**, set up the consent screen: user type **External**, the user's own email as support and contact.
4. Under **Audience**, either add the channel's account as a **Test user**, or fill in the required fields on **Branding** (app name, support email, developer contact) and **Publish app** to **In production**. In Testing, the login expires after 7 days and has to be redone. Either way, at sign-in Google warns "Google hasn't verified this app" and the user picks Continue.
5. Under **Clients**, create an OAuth client of type **Desktop app**. Download its JSON and save it as `~\.agents\state\aoc-youtube\client_secret.json`.
6. From the repo root, run `npx tsx scripts/youtube.ts login`. It opens the browser. The user signs in with the channel's account and allows access, then `token.json` is saved beside the secret.

If a later run fails with `invalid_grant`, the token was revoked or expired: run `login` again.
