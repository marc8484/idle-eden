# ⚔ Idle Eden

🎮 **[Play Now](https://marc8484.github.io/idle-eden/)**

A browser-based Realm vs Realm idle RPG inspired by classic fantasy MMORPGs.

Idle Eden combines idle progression, character development, crafting, boss encounters, and large-scale realm warfare into a persistent fantasy world where players compete for realm dominance.

## Code structure

The HTML loads gameplay data followed by the scripts in `js/`. Each system has
its own file; `ui.js` contains presentation helpers, while `game.js` holds
shared state and starts the game. These are classic browser scripts sharing
global state, so keep `game.js` last and preserve the script order in
`index.html`.

---

## 🎮 Features

### Character Progression
- Multiple playable realms
- 37 unique classes
- Leveling and Realm Rank advancement
- Active class abilities with cooldowns
- Character statistics and progression tracking

### Combat
- Automated idle combat
- Active abilities
- Optional manual strikes deal 40% of normal base power at most once every five seconds; they are unavailable during an arena match
- Choose one level-unlocked support companion for a small PvE damage, defense, or healing bonus; companions do not affect arena combat
- Recent rare encounters, notable loot, and objective completions appear as clickable session-only battle moments; rewards are still awarded automatically
- Select destinations on the Albion region map and travel to unlocked zones; all other zones remain available through the Frontier Codex
- Frontier enemies
- Named realm champions
- Boss encounters

### Realm Warfare
- Realm vs Realm battles
- Keep ownership and control
- Realm Points (RP)
- 8v8v8 arena combat
- Realm dominance bonuses

### Equipment & Loot
- Weapon, Helm, Chest, Ring, Cloak, and Boots slots
- Multiple rarity tiers:
  - Common
  - Uncommon
  - Rare
  - Epic
  - Legendary
  - Artifact
- Procedurally generated names, quality, and appearance variants
- Named unique finds recorded account-wide
- Unique items are protected from auto-salvage

### Account Progression
- Adventurer's Journey provides 100 character objectives and one account-wide finale, completed by covering all 100 objectives across the roster. Objectives can be completed in any order; select a character to claim their rewards. Existing verifiable progress is credited, while newly tracked actions start counting when the Journey is added.
- Journey objectives award Standing, Gold, and achievement score. Milestones at 10, 25, 50, 75, and 100 character objectives unlock account-wide titles and cosmetics. Exploration, collection, guild-level, and elite-raid objectives use shared account progress.
- Bestiary records first account/character kills, kill milestones, rare and named variants, locations, and observed drops
- Explore landmarks in zones unlocked by your character roster
- Complete each zone's account-wide combat, champion, exploration, quest, and rare-item goals for Standing, achievement score, milestone XP, and a small capped bonus. Champions always drop a rare unique item.
- Realm Standing ranks unlock account-wide titles and cosmetics
- Charted-zone and completed-zone collection sets award titles, cosmetics, Standing, milestone XP, and modest capped bonuses at 25, 100, and 446 zones
- Daily rotating objectives and collection completion
- Guild levels, achievements, contributions, and small bonuses
- Account progress is included in local saves and optional cloud backups
- Guild progression is currently local to the contributing account, not shared with other members
- Progression pacing has not yet been calibrated to the 8–12 week target; the existing level and Mastery gates can take substantially longer.

### Boss Content
- Frontier Boss: Pilzpower
- Guaranteed epic rewards
- Boss statistics and tracking

### Crafting
- Mining
- Foraging
- Herbalism
- Gemcrafting
- Potions and resource management

### Statistics
Track:
- Lifetime Kills
- Boss Kills
- PvP Kills
- Highest Damage
- Artifacts Found
- Gold Earned
- Realm Points Earned
- Hours Played

### Online Features
- Firebase Integration
- Cloud Saves
- Google Authentication
- Multiplayer expansion in development

### Discord Achievement Notifications (test only)
For local testing, open **Settings**, enter a Discord webhook URL, and use **Test Discord connection**. Newly unlocked achievements are posted while the page remains open. The test button sends a single connection-test message; no other gameplay events are sent.

This temporary integration sends directly from the browser. The webhook URL is held only in the current page and is not saved, but it can be inspected by browser users. Do not include a live webhook URL in source code or use this direct integration in a public release. A Firebase Cloud Function is planned for the secure production integration.

---

## 🚀 Play Online

GitHub Pages deployment:

**[Play Idle Eden](YOUR_GITHUB_PAGES_URL_HERE)**

---

## 🛣 Roadmap

### Planned Features

- Shared guild progression across members
- Live Realm Chat
- Persistent War Map
- Twitch / Streamer Mode
- Observer Dashboard
- Cooperative Dungeons
- World Bosses
- Steam Release

---

## 📖 Wiki

Visit the Wiki for:

- Class information
- Realm guides
- Crafting recipes
- Boss guides
- Patch notes
- Development roadmap

---

## 📜 Inspiration

Idle Eden is inspired by the realm warfare, progression systems, and community-driven gameplay of classic MMORPGs while being designed as a modern idle RPG experience.

---

## 👨‍💻 Developer

Created and maintained by Marc-André Laflamme.

Idle Eden is an active project under ongoing development.
