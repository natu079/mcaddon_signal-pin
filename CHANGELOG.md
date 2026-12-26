# Changelog

## v1.0.0 (2026-12-26)

First full release.

### Added
- Pins are placed at the aimed mob (mob priority) or the hit block location instead of the sender's position
- Mobs pinned by a signal are tracked for 12 seconds; if the mob disappears, the last position is kept
- Floating pin-shaped marker particle in the signal color, visible to all nearby players
- Localized mob names in chat, titles, HUD, and sender feedback (Japanese / English)
- Item name shows the current signal mode (e.g. `合図ピン（危険）` / `Signal Pin (Danger)`)
- `/signal_pin:range <chunks>` command (0 = auto, 1-32 chunks)
- Automatic aim range based on device max render distance (capped at 16 chunks / 256 blocks)

### Changed
- Normal use immediately sends the selected signal without opening a menu
- Sneak + use opens the mode and settings menu (does not send a pin)
- Current-location ping removed
- HUD and beacon target the pinned mob/point
- Localization expanded to entity names

### Fixed
- Holding the use button no longer repeatedly sends signals (2-second item cooldown added)

## v0.1.4 (2026-12-26)

- Added mode names to the Signal Pin item
- Added localized mob names
- Added item cooldown to suppress held repeat use

## v0.1.3 (2026-12-26)

- Aimed pins at mobs or block locations instead of the sender's position
- Sneak-use mode menu; normal use sends immediately

## v0.1.2 (2026-12-23)

- Pixel-art logo and item icon refinements
- Players receive a Signal Pin on first join

## v0.1.1 (2026-12-23)

- Added pixel-art logo and starter pin distribution

## v0.1.0 (2026-12-23)

- Initial release: five signals, HUD, beacon beam, settings, commands
