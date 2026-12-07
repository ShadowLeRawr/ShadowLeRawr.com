# ShadowLeRawr.com

Link-in-bio site for ShadowLeRawr, hosted on Cloudflare Pages (static, no build step).
Theme: **Ember Den** — based on [ardacarofficial/links-website](https://github.com/ardacarofficial/links-website).

## Editing links
Open `index.html`. Every link is one block like this — copy/paste it and change the parts:

```html
<a class="link" href="https://example.com" target="_blank" rel="noopener nofollow">
  <span class="link_icon">🔥</span>
  <span class="link_text"><b>Name</b><small>@handle or note</small></span>
  <span class="link_arrow" aria-hidden="true">➜</span>
</a>
```

Add `link--wide` to the class to make a button span the full width.

## Changing colours / wallpaper
All colours and wallpaper paths are at the top of `css/style.css` under `:root`.

## Fun stuff
- Click the avatar for a boop. Click it 5 times fast for FIRE MODE.
- Fury (Shadow's hellhound) watches from above the card. The walls have ears: his ears follow your cursor, perk up near links, and pin back on the NSFW tab until you confirm 18+.
- Type `rawr` anywhere on the page.
- Tabs can be linked directly: `/#sfw`, `/#nsfw`, `/#other`.
- The NSFW tab asks for 18+ confirmation EVERY time it is opened (state law). Nothing is stored: no cookies, no local/session storage.
- Fury growls (with sound) when someone opens the NSFW tab. The growl is synthesized in `js/main.js` (`playGrowl`), no audio file.

## Shock the Dragon page (`/shock/`)
`shock/index.html` lists the Ko-fi shock tiers ($3 Zap, $5 Jolt, $10 Big Shock); each button goes to ko-fi.com/thatgaydragon.
The home page links to it from the SFW tab. To change names, prices or wording, edit the `CONFIG` block near the
bottom of `shock/index.html`. **Keep the amounts the same as** the Ko-fi tiers in Streamer.bot (StreamBOT control panel)
and the suggested amounts on Ko-fi (Settings → Payment → Tip settings). The page only shows prices; Streamer.bot
decides what fires. The local test version with fake-donation buttons is `D:\ClaudeProjects\StreamBOT\PiShockEasy\viewer.html`.

## Cloudflare Pages settings
Framework preset: **None** · Build command: *(empty)* · Output directory: `/`
