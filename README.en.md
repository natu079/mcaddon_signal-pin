# Signal Pin

![Signal Pin icon](art/pack_icon_512.png)

Signal Pin is a location-sharing and quick-signal add-on for Minecraft Bedrock Edition (v0.1.5).
Aim at a mob (or the block behind it) and use the **Signal Pin** item to send one of five signals: **Look here**, **Gather**, **Help**, **Danger**, or **Thanks**. Everyone gets a chat message, title alert, sound, a 12-second HUD arrow and distance, and a colored light beam at the pinned target.

## What it adds

| Element | Description |
| --- | --- |
| Signal Pin | Reusable item that sends five kinds of signals. Its item name shows the selected mode |
| Light beam | Colored particle beacon at the pinned target |
| Pin marker | Floating pin-shaped icon in the signal color, visible to all nearby players |
| Direction HUD | Eight-way arrow and distance relative to each viewer |
| Target tracking | Pins on mobs follow the mob for 12 seconds |

## How to use

1. On your first join, you start with **one Signal Pin** in your inventory (no duplicate if you already have one). You can craft another if you lose it.
2. Select the Signal Pin to see the current mode name (e.g. `Signal Pin (Danger)`).
3. Aim the crosshair at a **mob** or a **block**.
4. Use the **Signal Pin** (right-click / use button) to immediately send a pin in the currently selected signal mode — no menu opens.
   - Mob priority: if aiming at a mob, that mob is pinned
   - Otherwise, the hit block location is pinned
   - If nothing is hit within the aim range, no ping is sent and a hint is shown
5. All players receive:
   - a chat line with sender, signal, target mob name (if any), coordinates, and dimension
   - a title alert (can be disabled)
   - a signal-specific sound (can be disabled)
   - a 12-second HUD arrow and distance to the pin (can be disabled)
   - a colored light beam and floating pin marker at the pin (sender can disable)
6. **Sneak + use** opens the signal-mode and notification menu (it does not send a ping).

### Target detection

- Checks along the crosshair up to the **aim range**:
  - Auto: device max render distance × 16 blocks (capped at 16 chunks = 256 blocks)
  - Manual: `/signal_pin:range <chunks>` between 1 and 32 chunks (`0` returns to auto)
- Mob priority: if the crosshair hits a mob, the pin follows that mob for 12 seconds. Mob names are shown in Japanese or English.
  - If the mob dies or unloads, the pin stays at its last known position.
- If no mob is hit, the pin is placed at the hit block location.
- Players are not auto-targeted.

### Signals

| Signal | Color | Purpose | Beam height |
| --- | --- | --- | --- |
| Look here (ここ見て) | Aqua | Mark the aimed spot | 18 |
| Gather (集合) | Yellow | Call everyone over | 24 |
| Help (手伝って) | Green | Ask for help | 28 |
| Danger (危険) | Red | Warn others | 32 |
| Thanks (ありがとう) | Pink | Say thanks | 10 (with hearts) |

- Same dimension: HUD shows arrow and distance. Other dimension: shows "other dimension".
- Pings expire after **12 seconds**; a sender's new ping replaces their previous ping.
- Pins on mobs update their coordinates, beam, marker, and HUD as the mob moves.
- The pin marker and beam are world particles visible to all nearby players, so multiplayer players can see each other's pins.
- Sending has a **2-second** cooldown, and the item also has a 2-second item cooldown to prevent repeat use while holding the use button.
- The HUD is driven by priority: Danger → Help → Gather → Look here → Thanks.

### Settings

Open **Notification and display settings** in the sneak-use menu or run `/signal_pin:settings` to toggle per player:

- Play notification sounds
- Show title alerts
- Show HUD direction and distance
- Spawn a light beam for your own pings

## Commands

| Command | Description |
| --- | --- |
| `/signal_pin:ping` | Open the signal mode menu (selection only) |
| `/signal_pin:send <kind>` | Send the specified signal at the aimed mob/point (`here` / `gather` / `help` / `danger` / `thanks`) |
| `/signal_pin:range <chunks>` | Set aim range in chunks (0 = auto, 1–32) |
| `/signal_pin:settings` | Open settings |

## Recipe

```text
  G
G R G
  I
```

- `G` = Gold Ingot
- `R` = Redstone Dust
- `I` = Iron Ingot

## Localization

Menus, chat, titles, and HUD text automatically follow the player's client language (Japanese / English).

## Requirements

- Minecraft Bedrock **1.26.70+**
- Stable Script API `@minecraft/server` 2.12.0 / `@minecraft/server-ui` 2.4.0
- No experimental features required
- All players need the same add-on (BP/RP) in the world/server

## Build and test

```sh
npm install
npm run build
npm run typecheck
npm test
npm run test:bds
```

Generate art:

```sh
python3 scripts/gen-art.py
```

## Notes

- Pins on mobs follow them while valid; if the mob disappears, the last position is kept. The beam only renders in loaded chunks.
- Active pings are kept in memory and reset when the server restarts.
- When several signals are active, the HUD shows the highest-priority one.
