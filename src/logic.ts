import { ENTITY_NAMES } from "./entity_names";

export type Lang = "ja" | "en";

export type PingKindId = "here" | "gather" | "help" | "danger" | "thanks";

export interface PingColor {
  red: number;
  green: number;
  blue: number;
}

export interface PingKind {
  id: PingKindId;
  label: Record<Lang, string>;
  title: Record<Lang, string>;
  colorCode: string;
  color: PingColor;
  soundId: string;
  soundPitch: number;
  soundVolume: number;
  beamHeight: number;
  priority: number;
}

export interface PingRecord {
  id: number;
  kindId: PingKindId;
  senderId: string;
  senderName: string;
  dimensionId: string;
  x: number;
  y: number;
  z: number;
  createdAt: number;
  expiresAt: number;
  beacon: boolean;
  /** Live entity id when the pin is attached to a mob. */
  targetEntityId?: string;
  /** Custom name tag of the aimed mob, if it has one. */
  targetLabel?: string;
  /** Vanilla entity type id (e.g. minecraft:zombie) for localized mob names. */
  targetTypeId?: string;
}

export const PIN_ID = "signal_pin:pin";
export const PIN_TTL_TICKS = 12 * 20;
export const PIN_COOLDOWN_TICKS = 40;
export const MAX_ACTIVE_PINGS = 16;
export const MAX_NAME_LENGTH = 32;
export const MAX_TARGET_LABEL_LENGTH = 32;
export const MIN_RANGE_CHUNKS = 1;
export const AUTO_RANGE_CHUNK_CAP = 16;
export const MAX_RANGE_CHUNKS = 32;

export const PING_KINDS: readonly PingKind[] = [
  {
    id: "here",
    label: { ja: "ここ見て", en: "Look here" },
    title: { ja: "ここ見て", en: "Look here" },
    colorCode: "§b",
    color: { red: 0.3, green: 0.85, blue: 0.96 },
    soundId: "random.orb",
    soundPitch: 1.25,
    soundVolume: 0.75,
    beamHeight: 18,
    priority: 2,
  },
  {
    id: "gather",
    label: { ja: "集合", en: "Gather" },
    title: { ja: "集合", en: "Gather" },
    colorCode: "§e",
    color: { red: 1.0, green: 0.8, blue: 0.25 },
    soundId: "note.pling",
    soundPitch: 0.85,
    soundVolume: 0.9,
    beamHeight: 24,
    priority: 3,
  },
  {
    id: "help",
    label: { ja: "手伝って", en: "Help" },
    title: { ja: "手伝って", en: "Help!" },
    colorCode: "§a",
    color: { red: 0.35, green: 0.95, blue: 0.5 },
    soundId: "random.orb",
    soundPitch: 0.75,
    soundVolume: 0.9,
    beamHeight: 28,
    priority: 4,
  },
  {
    id: "danger",
    label: { ja: "危険", en: "Danger" },
    title: { ja: "危険", en: "Danger!" },
    colorCode: "§c",
    color: { red: 1.0, green: 0.25, blue: 0.25 },
    soundId: "random.anvil_land",
    soundPitch: 1.25,
    soundVolume: 0.45,
    beamHeight: 32,
    priority: 5,
  },
  {
    id: "thanks",
    label: { ja: "ありがとう", en: "Thanks" },
    title: { ja: "ありがとう", en: "Thanks!" },
    colorCode: "§d",
    color: { red: 1.0, green: 0.55, blue: 0.85 },
    soundId: "random.levelup",
    soundPitch: 1.5,
    soundVolume: 0.45,
    beamHeight: 10,
    priority: 1,
  },
];

export const PING_KIND_BY_ID = new Map<string, PingKind>(
  PING_KINDS.map((kind) => [kind.id, kind])
);

export function langFromLocale(locale: string | undefined): Lang {
  return locale?.toLowerCase().startsWith("ja") ? "ja" : "en";
}

export function parsePingKind(value: string): PingKind | undefined {
  return PING_KIND_BY_ID.get(value.trim().toLowerCase());
}

export function floorNumber(value: number): number {
  return Math.floor(value);
}

export function formatCoords(x: number, y: number, z: number): string {
  return `X ${floorNumber(x)} / Y ${floorNumber(y)} / Z ${floorNumber(z)}`;
}

export function formatDimensionName(dimensionId: string, lang: Lang): string {
  const id = dimensionId.replace(/^minecraft:/, "");
  if (id === "overworld") return lang === "ja" ? "オーバーワールド" : "Overworld";
  if (id === "nether") return lang === "ja" ? "ネザー" : "Nether";
  if (id === "the_end" || id === "end") return lang === "ja" ? "ジ・エンド" : "The End";
  return id;
}

const ARROWS = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"] as const;

/** Target direction relative to the viewer's horizontal view vector. */
export function directionArrow(dx: number, dz: number, viewX: number, viewZ: number): string {
  if (Math.hypot(dx, dz) < 0.75) return "●";
  let vx = viewX;
  let vz = viewZ;
  const len = Math.hypot(vx, vz);
  if (len < 0.001) {
    vx = 0;
    vz = 1;
  } else {
    vx /= len;
    vz /= len;
  }
  const forward = dx * vx + dz * vz;
  const right = -dx * vz + dz * vx;
  const angle = Math.atan2(right, forward);
  const step = Math.PI / 4;
  const index = ((Math.round(angle / step) % 8) + 8) % 8;
  return ARROWS[index] ?? "↑";
}

export function distance3d(dx: number, dy: number, dz: number): number {
  return Math.hypot(dx, dy, dz);
}

export function formatDistance(distance: number): string {
  if (distance < 1) return "<1m";
  if (distance >= 1000) return `${(distance / 1000).toFixed(1)}km`;
  return `${Math.round(distance)}m`;
}

export function prefix(lang: Lang): string {
  return lang === "ja" ? "§b[合図]§r" : "§b[Signal]§r";
}

export function formatPingChat(ping: PingRecord, lang: Lang): string {
  const kind = PING_KIND_BY_ID.get(ping.kindId);
  if (!kind) return "";
  const label = kind.label[lang];
  const dim = formatDimensionName(ping.dimensionId, lang);
  const targetName = targetLabelFor(ping, lang);
  const target = targetName ? `§f[${targetName}]§r ` : "";
  return (
    `${prefix(lang)} §e${ping.senderName}§r: ` +
    `${kind.colorCode}${label}§r ${target}§7@ ${formatCoords(ping.x, ping.y, ping.z)} (${dim})`
  );
}

export function formatPingTitle(ping: PingRecord, lang: Lang): { title: string; subtitle: string } {
  const kind = PING_KIND_BY_ID.get(ping.kindId);
  if (!kind) return { title: prefix(lang), subtitle: ping.senderName };
  const targetName = targetLabelFor(ping, lang);
  const target = targetName ? `§f[${targetName}]§r ` : "";
  return {
    title: `${kind.colorCode}${kind.title[lang]}`,
    subtitle: `§e${ping.senderName}§r ${target}§7@ ${floorNumber(ping.x)}, ${floorNumber(ping.y)}, ${floorNumber(ping.z)}`,
  };
}

export interface ViewerPosition {
  dimensionId: string;
  x: number;
  y: number;
  z: number;
  viewX: number;
  viewZ: number;
}

export function formatPingHud(ping: PingRecord, viewer: ViewerPosition, lang: Lang): string {
  const kind = PING_KIND_BY_ID.get(ping.kindId);
  if (!kind) return "";
  const label = kind.label[lang];
  const targetName = targetLabelFor(ping, lang);
  const target = targetName ? ` §f[${targetName}]§r` : "";
  const head =
    `${prefix(lang)} §e${ping.senderName}§r ` +
    `${kind.colorCode}${label}§r${target}`;
  if (ping.dimensionId !== viewer.dimensionId) {
    return `${head} §7(${lang === "ja" ? "別ディメンション" : "other dimension"})`;
  }
  const dx = ping.x - viewer.x;
  const dy = ping.y - viewer.y;
  const dz = ping.z - viewer.z;
  const distance = distance3d(dx, dy, dz);
  if (distance < 1) {
    return `${head} §a${lang === "ja" ? "ここ" : "here"}`;
  }
  const arrow = directionArrow(dx, dz, viewer.viewX, viewer.viewZ);
  return `${head} §f${arrow} §e${formatDistance(distance)}`;
}

export function pickActivePing(pings: readonly PingRecord[], now: number): PingRecord | undefined {
  let best: PingRecord | undefined;
  for (const ping of pings) {
    if (ping.expiresAt <= now) continue;
    if (!best) {
      best = ping;
      continue;
    }
    const a = PING_KIND_BY_ID.get(ping.kindId)?.priority ?? 0;
    const b = PING_KIND_BY_ID.get(best.kindId)?.priority ?? 0;
    if (a > b || (a === b && ping.createdAt > best.createdAt)) best = ping;
  }
  return best;
}

export function pruneExpiredPings(pings: readonly PingRecord[], now: number): PingRecord[] {
  return pings.filter((ping) => ping.expiresAt > now);
}

export function clampName(name: string): string {
  const trimmed = name.trim();
  return trimmed.length > MAX_NAME_LENGTH ? trimmed.slice(0, MAX_NAME_LENGTH) : trimmed;
}

export function autoRangeChunks(maxRenderDistance: number | undefined): number {
  if (
    typeof maxRenderDistance !== "number" ||
    !Number.isFinite(maxRenderDistance) ||
    maxRenderDistance <= 0
  ) {
    return AUTO_RANGE_CHUNK_CAP;
  }
  return Math.max(
    MIN_RANGE_CHUNKS,
    Math.min(AUTO_RANGE_CHUNK_CAP, Math.floor(maxRenderDistance))
  );
}

export function resolveRangeChunks(
  customChunks: number | undefined,
  maxRenderDistance: number | undefined
): number {
  if (
    typeof customChunks === "number" &&
    Number.isFinite(customChunks) &&
    customChunks >= MIN_RANGE_CHUNKS
  ) {
    return Math.max(
      MIN_RANGE_CHUNKS,
      Math.min(MAX_RANGE_CHUNKS, Math.floor(customChunks))
    );
  }
  return autoRangeChunks(maxRenderDistance);
}

export function clampTargetLabel(label: string): string {
  const trimmed = label.trim();
  return trimmed.length > MAX_TARGET_LABEL_LENGTH
    ? trimmed.slice(0, MAX_TARGET_LABEL_LENGTH)
    : trimmed;
}

export function entityTargetLabel(
  customLabel: string | undefined,
  typeId: string | undefined,
  lang: Lang
): string | undefined {
  if (customLabel) return customLabel;
  if (!typeId) return undefined;
  const short = typeId.replace(/^minecraft:/, "");
  const names = ENTITY_NAMES[short];
  if (names) return names[lang];
  return clampTargetLabel(short.replace(/_/g, " "));
}

export function targetLabelFor(ping: PingRecord, lang: Lang): string | undefined {
  return entityTargetLabel(ping.targetLabel, ping.targetTypeId, lang);
}

export function pinItemName(kind: PingKind, lang: Lang): string {
  return lang === "ja"
    ? `合図ピン（${kind.label.ja}）`
    : `Signal Pin (${kind.label.en})`;
}
