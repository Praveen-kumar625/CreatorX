# Changelog

> Release notes for CreatorX, written for the people who use it. The app
> shows these notes on the "What's new" page, newest first.
>
> **Format for maintainers**: each release is `## YYYY-MM-DD — title`,
> followed by bullets grouped under `### Added`, `### Changed`,
> `### Fixed`, or `### Removed`. Every bullet must fit on ONE line: the
> parser in `server/changelog.js` reads one line per bullet and drops any
> wrapped continuation lines, so a wrapped bullet would appear cut off.

---

## 2026-05-01 — Safer accounts and steadier pages

### Added

- **Clearer dialogs**: pop-up dialogs now place your keyboard focus in the right spot when they open and return it to where you were when they close.

### Changed

- **Clearer error messages**: errors are now short and plain, without technical details that do not help you.
- **Stronger browser protection**: extra security protections are now switched on for every page.
- **Stronger password protection**: new passwords are stored with stronger protection, and your current password keeps working as before.
- **Safer image downloads**: images in Content Studio now download only from trusted hosts, so a bad link cannot send you somewhere unsafe.

### Fixed

- **Workspaces stay separate**: one workspace can no longer see another workspace's contacts or creators, even by accident.
- **Background lookups cannot crash the app**: a failed creator lookup running in the background can no longer bring CreatorX down.
- **Invitation links are protected**: invitation links are stored in a protected form, so they cannot be read back from the database.
- **Invite codes respect their limit**: an invite code can no longer be used more times than allowed, even if two people redeem it at the same moment.
- **Faster campaigns list**: the campaigns page loads faster, especially when you have many campaigns.

---

## 2026-04-30 — Faster pages and smoother forms

### Added

- **Steady under load**: CreatorX now stays fast and reliable even when many people are using it at the same time.
- **Clearer forms**: every form field is labelled properly, which helps screen readers, keyboard users, and anyone filling in a long form.

---

## 2026-04-28 — Creator profiles load again, and a "What's new" page

### Added

- **Retry one profile**: any creator profile that failed to load now has its own "Retry" button.
- **Retry all failed profiles**: one button re-queues every failed creator profile in your workspace.
- **"What's new" page**: you can now read these release notes inside CreatorX, with a badge in the sidebar when there is something new.
- **Quick jump to release notes**: the Cmd-K search (Ctrl-K on Windows and Linux) can take you straight to "What's new".

### Changed

- **Honest status light**: the status indicator on the creator database now shows correctly whenever a lookup provider is ready to use.

### Fixed

- **Adding a creator by link works again**: creator profiles that were stuck showing an error now load properly.

---

## 2026-04-27 — Easier sign-up, creator discovery, and reviews

### Added

- **Invite-code sign-up**: an admin can share a simple code that lets you create your account and join a workspace.
- **Forgot password**: you can now reset a forgotten password with a secure link sent to your email, valid for one hour.
- **Guided first steps**: new users get a short five-step tour, and you can replay it any time from the account menu.
- **Better on phones**: on small screens the sidebar tucks away behind a menu button so your work gets the full width.
- **Smarter first page**: after signing in, new users land where they can start their first campaign and returning users land on their pipeline.
- **Show or hide your password**: every password field now has a show/hide button so you can check what you typed.
- **Creator discovery**: one page to find creators on YouTube, Instagram, TikTok, X, and Reddit, with results you can review before adding them.
- **Act on discovery results**: add selected creators to a campaign, save them to your creator database, or export them as a spreadsheet file.
- **Reviews dashboard**: see reviews from Steam, the App Store, and Google Play in one place, grouped as positive, neutral, or negative.
- **One-click review summary**: turn a reviews summary into a ready-to-run task with one button.
- **Comments arrive on their own**: if your workspace is connected to Instagram or TikTok, new comments on your posts are pulled into your inbox automatically.
- **Search from anywhere**: press Cmd-K (Ctrl-K on Windows and Linux) to jump to any page, creator, contact, or campaign.
- **Faster repeat lookups**: looking up the same creator again within seven days is instant and does not use extra lookup allowance.
- **Fair lookup limits**: each workspace has its own daily lookup limit, so one workspace cannot use up everyone's allowance.
- **Stuck lookups time out**: a creator lookup that hangs is marked as timed out after 60 minutes instead of waiting forever.
- **Errors are recorded**: when something goes wrong, CreatorX records it so the problem can be found and fixed faster.
- **Admin view of lookup runs**: platform admins can see every creator lookup run and clear any that are stuck.

### Changed

- **Sign-up is easier to find**: "Sign up with invite code" is now a clear, full-width button on the sign-in page.
- **No more missing-workspace dead end**: if your account ever ends up without a workspace, CreatorX creates one for you instead of leaving you stuck.
- **Paste a link, get the comments**: you can pull comments from any Instagram or TikTok link straight into your inbox.
- **Work arrives pre-filled**: other pages can open the Agents page with the task already filled in for you.
- **Lookups use what you connected**: Instagram and TikTok lookups now work with whichever lookup provider your workspace has connected.

### Fixed

- **First admin gets admin access**: the first admin account is now given admin access correctly when it is created.

---

## How this file is updated

When a new version of CreatorX is released:

1. Add a new entry at the top with the date and a short, plain title.
2. Group each change under Added, Changed, Fixed, or Removed.
3. Write one bullet per change, in plain words, on a single line — never wrap a bullet onto a second line.
4. Describe what changed for the user, not how it was built.
