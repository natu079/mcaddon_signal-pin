# Signal Pin

![Signal Pin icon](art/pack_icon_512.png)

Signal Pin is a location-sharing and quick-signal add-on for Minecraft Bedrock Edition (v0.1.1).
Use the **Signal Pin** item to send one of five signals: **Look here**, **Gather**, **Help**, **Danger**, or **Thanks**. Everyone gets a chat message, title alert, sound, a 12-second HUD arrow and distance, and a colored light beam at the sender's location.

## What it adds

| Element | Description |
| --- | --- |
| Signal Pin | Reusable item that sends five kinds of signals |
| Light beam | Colored particle beacon at the pinged location |
| Direction HUD | Eight-way arrow and distance relative to each viewer |

## How to use

1. On your first join, you start with **one Signal Pin** in your inventory (no duplicate if you already have one). You can craft another if you lose it.
2. Use the **Signal Pin** (right-click / use button).
3. Choose a signal from the menu.
4. All players receive:
   - a chat line with sender, signal, coordinates, and dimension
   - a title alert (can be disabled)
   - a signal-specific sound (can be disabled)
   - a 12-second HUD arrow and distance to the ping (can be disabled)
   - a colored light beam at the location (sender can disable)
5. **Sneak + use** to resend your last signal without opening the menu.

### Signals

| Signal | Color | Purpose | Beam height |
| --- | --- | --- | --- |
| Look here (ここ見て) | Aqua | Show your current location | 18 |
| Gather (集合) | Yellow | Call everyone over | 24 |
| Help (手伝って) | Green | Ask for help | 28 |
| Danger (危険) | Red | Warn others | 32 |
| Thanks (ありがとう) | Pink | Say thanks | 10 (with hearts) |

- Same dimension: HUD shows arrow and distance. Other dimension: shows "other dimension".
- Pings expire after **12 seconds**; a sender's new ping replaces their previous ping.
- Sending has a **2-second** cooldown.
- The HUD is driven by priority: Danger → Help → Gather → Look here → Thanks.

### Settings

Open **Settings** in the pin menu or run `/signal_pin:settings` to toggle per player:

- Play notification sounds
- Show title alerts
- Show HUD direction and distance
- Spawn a light beam for your own pings

## Commands

| Command | Description |
| --- | --- |
| `/signal_pin:ping` | Open the signal menu |
| `/signal_pin:send <kind>` | Send a signal (`here` / `gather` / `help` / `danger` / `thanks`) |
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

- The ping shares the sender's position at the time of sending. The beam only renders in loaded chunks.
- Active pings are kept in memory and reset when the server restarts.
- When several signals are active, the HUD shows the highest-priority one.
