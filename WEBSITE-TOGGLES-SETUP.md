# Orlong Website Toggles — Setup & Release Guide

## What this adds

Moderator HQ now has a **Website Toggles** section for progressive public releases.

- A top-level switch controls an entire website experience.
- Child switches control individual parts inside that experience.
- A disabled parent hides every child, even if a child's own switch is still ON.
- Turning a parent back ON restores the child switches to their previous individual settings.
- Turning features OFF never deletes cards, reader accounts, trades, event records, chapters or other saved content.
- The Reading Room is the protected core experience and cannot be switched OFF.
- New public page routes are blocked until they are registered in the feature manager.

The initial release configuration is **Reading Room only**. Explore Eden is OFF, but its child switches are prepared and ON, so enabling Explore Eden reveals the complete collectible experience in one action.

## 1. Install the database migration

1. Open the [Orlong Supabase SQL Editor](https://supabase.com/dashboard/project/kqfwtzrfqsfampqfzoal/sql/new).
2. Open [stage-9a-progressive-feature-releases.sql](https://github.com/orlonguniverse/orlonguniverse.github.io/blob/main/supabase/stage-9a-progressive-feature-releases.sql).
3. Copy the entire SQL file.
4. Paste it into a new Supabase SQL query and press **Run**.
5. Refresh Moderator HQ with **Ctrl + Shift + R**.

This creates the feature registry and three moderator/public RPC functions. It does not modify manuscript content or reader-owned data.

## 2. Where to find the switches

1. Open [Moderator Headquarters](https://orlonguniverse.github.io/moderator/).
2. Sign in with your moderator account.
3. Open **WEBSITE TOGGLES**.
4. Use the switches to control whole groups or individual child features.

The status beside each child indicates whether it is effectively visible. A child may be switched ON but remain hidden while its parent group is OFF.

## 3. Initial release layout

### The Reading Room — protected core

Always enabled. Its child switches can still be managed individually:

- Chapter directory & contents
- Reader accounts & profiles
- Reader statistics & progress
- Chapter comments & reactions
- Companion references
- Reading soundtrack & audio
- Reader achievements & rewards
- Reader feedback & interests

### Home & welcome page — OFF

Children are ready to be managed separately:

- Welcome hero
- Featured book section
- First visit guide
- Discover more cards
- Creator & universe section

### Book Collection — OFF

The public book catalogue.

### Explore Eden — OFF

Its child switches are prepared and ON, so enabling the parent reveals:

- Collectible Cards & My Collection
- Collection Progress
- Trading Post & Wanted Board
- Marketplace & Daily Exchange
- Mystery Packs & Vault
- Collector Notifications
- Eden Archive
- Card reveal animations

### Early Access Programme — OFF

A separate, independent switch for the private `/early-access/` page, its invited-reader missions and the founding-reader testing experience. Turning this OFF blocks the Early Access page; it does not delete invitation codes or revoke permissions already granted to reader accounts. Turn it ON when you are ready to reopen the programme.

### Other public experiences — OFF

- Events & announcements
- Community hub
- Easter eggs & discoveries
- Site-wide soundtrack
- Website extras & interactive features, including announcements and banners

Private Moderator HQ and the Writing Studio remain governed by their existing moderator/invitation permissions; they are not public release destinations.

## 4. Releasing Collectible Cards

When you are ready for the first reveal:

1. Open **WEBSITE TOGGLES**.
2. Find **Explore Eden**.
3. Switch its parent toggle ON.
4. Save is automatic; the change is stored immediately.
5. Open the public site in a fresh tab or refresh it.

The complete Explore Eden experience becomes available, including the archive, collection, trading, marketplace, Mystery Packs, notifications and card reveal animations. You can turn any child switch OFF if you want to stage those parts separately.

## 5. Adding future ideas

You can add future feature switches from the bottom of the Website Toggles panel.

1. Give the feature a unique lowercase ID, for example `explore-eden.creature-codex`.
2. Give it a reader-facing name and a short description.
3. Choose an existing parent group to place it inside a chunk, or leave the parent blank to create a new top-level group.
4. If it has its own page, enter its route path, for example `/creature-codex/`.
5. Press **ADD FEATURE SWITCH**. New features are created OFF by default.

For an individual module inside an existing page, add this attribute to the element that contains the whole module:

```html
data-site-feature="explore-eden.creature-codex"
```

For a new public page, include the shared `site-nav.js` script and register the page route in its feature switch. Unregistered public HTML routes are blocked by default until they are added to the registry. This prevents a newly added page from accidentally becoming public before its release switch exists.

Use the most specific route possible. For example, register `/new-area/` for an entire section and `/new-area/special.html` for a separate child page.

## 6. Important behaviour and limitations

- Page access is checked on every page load. Readers who already have a page open may need to refresh before a newly switched-off feature disappears.
- The gate hides unreleased pages and modules and blocks normal direct URL visits. It is a progressive-release control, not a substitute for database security. Existing public Supabase endpoints and public assets may still be queried directly by a technically advanced visitor. Private reader and manuscript data must continue to rely on the existing Supabase RLS and access checks.
- A feature switch does not pause scheduled chapter releases or change card release dates. Those controls continue to work independently.
- The feature registry is public-read so the website can determine which experiences are released. Only moderators can change or create feature records through the RPCs.
- If the feature registry cannot be reached, the site uses launch-safe defaults: the Reading Room remains available and known unreleased public destinations remain blocked.

## 7. Quick acceptance test

- [ ] Reading Room opens normally.
- [ ] Home page shows the unreleased screen and its return-to-Reading-Room link.
- [ ] Explore Eden direct URL shows the unreleased screen.
- [ ] Book Collection and Events direct URLs show the unreleased screen.
- [ ] Moderator HQ displays Website Toggles.
- [ ] Reading Room's core switch is disabled.
- [ ] Enabling Explore Eden reveals its full child experience.
- [ ] Turning off only Mystery Packs hides the Mystery Vault while leaving the other Explore Eden sections available.
- [ ] Turning Explore Eden OFF blocks its page again.
- [ ] A newly created feature appears OFF and can be placed inside a group.
