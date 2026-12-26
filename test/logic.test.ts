import test from "node:test";
import assert from "node:assert/strict";
import {
  PING_KINDS,
  PIN_TTL_TICKS,
  autoRangeChunks,
  directionArrow,
  formatDimensionName,
  formatDistance,
  formatPingChat,
  formatPingHud,
  formatPingTitle,
  clampTargetLabel,
  entityTargetLabel,
  pinItemName,
  langFromLocale,
  parsePingKind,
  pickActivePing,
  pruneExpiredPings,
  resolveRangeChunks,
} from "../src/logic";
import type { PingRecord } from "../src/logic";

function ping(overrides: Partial<PingRecord> = {}): PingRecord {
  return {
    id: 1,
    kindId: "here",
    senderId: "p1",
    senderName: "Alice",
    dimensionId: "minecraft:overworld",
    x: 10,
    y: 64,
    z: 0,
    createdAt: 100,
    expiresAt: 100 + PIN_TTL_TICKS,
    beacon: true,
    ...overrides,
  };
}

test("5種類の合図と色・優先度が定義されている", () => {
  assert.deepEqual(
    PING_KINDS.map((kind) => kind.id),
    ["here", "gather", "help", "danger", "thanks"]
  );
  const ids = new Set(PING_KINDS.map((kind) => kind.id));
  assert.equal(ids.size, PING_KINDS.length);
  for (const kind of PING_KINDS) {
    assert.ok(kind.label.ja.length > 0);
    assert.ok(kind.label.en.length > 0);
    assert.ok(kind.colorCode.startsWith("§"));
    assert.ok(kind.beamHeight > 0);
    for (const channel of [kind.color.red, kind.color.green, kind.color.blue]) {
      assert.ok(channel >= 0 && channel <= 1);
    }
  }
});

test("入力文字列から合図の種類を引ける（大文字・空白を許容）", () => {
  assert.equal(parsePingKind("here")?.id, "here");
  assert.equal(parsePingKind("  DANGER ")?.id, "danger");
  assert.equal(parsePingKind("unknown"), undefined);
});

test("ロケール判定", () => {
  assert.equal(langFromLocale("ja_JP"), "ja");
  assert.equal(langFromLocale("ja"), "ja");
  assert.equal(langFromLocale("en_US"), "en");
  assert.equal(langFromLocale(undefined), "en");
});

test("ディメンション名の日本語・英語表示", () => {
  assert.equal(formatDimensionName("minecraft:overworld", "ja"), "オーバーワールド");
  assert.equal(formatDimensionName("minecraft:overworld", "en"), "Overworld");
  assert.equal(formatDimensionName("minecraft:nether", "ja"), "ネザー");
  assert.equal(formatDimensionName("minecraft:the_end", "en"), "The End");
});

test("方角矢印: 前後左右と斜め", () => {
  // Looking toward +Z: forward is +Z, right is -X.
  assert.equal(directionArrow(0, 10, 0, 1), "↑");
  assert.equal(directionArrow(0, -10, 0, 1), "↓");
  assert.equal(directionArrow(-10, 0, 0, 1), "→");
  assert.equal(directionArrow(10, 0, 0, 1), "←");
  assert.equal(directionArrow(-10, 10, 0, 1), "↗");
  assert.equal(directionArrow(-10, -10, 0, 1), "↘");
  assert.equal(directionArrow(10, 10, 0, 1), "↖");
  assert.equal(directionArrow(10, -10, 0, 1), "↙");
});

test("方角矢印: 真上を向いていても水平方向を使う・同じ地点は点", () => {
  assert.equal(directionArrow(0, 10, 0, 0), "↑");
  assert.equal(directionArrow(0, 0, 0, 1), "●");
});

test("距離表示", () => {
  assert.equal(formatDistance(0.4), "<1m");
  assert.equal(formatDistance(12.4), "12m");
  assert.equal(formatDistance(1234), "1.2km");
});

test("チャット行に送信者・合図・座標・ディメンションが入る", () => {
  const line = formatPingChat(ping({ kindId: "danger", x: 12.8, y: 70.2, z: -5.9 }), "ja");
  assert.match(line, /\[合図\]/);
  assert.match(line, /Alice/);
  assert.match(line, /危険/);
  assert.match(line, /X 12 \/ Y 70 \/ Z -6/);
  assert.match(line, /オーバーワールド/);
});

test("タイトルは合図ごとの表示になる", () => {
  const title = formatPingTitle(ping({ kindId: "help" }), "en");
  assert.equal(title.title, "§aHelp!");
  assert.match(title.subtitle, /Alice/);
  assert.match(title.subtitle, /10, 64, 0/);
});

test("モブ対象のラベルがチャット・タイトル・HUDに入る", () => {
  const target = ping({ kindId: "danger", targetTypeId: "minecraft:zombie" });
  const chat = formatPingChat(target, "ja");
  assert.match(chat, /\[ゾンビ\]/);
  assert.match(chat, /危険/);
  const title = formatPingTitle(target, "ja");
  assert.match(title.subtitle, /\[ゾンビ\]/);
  const hud = formatPingHud(
    target,
    { dimensionId: "minecraft:overworld", x: 0, y: 64, z: 0, viewX: 0, viewZ: 1 },
    "en"
  );
  assert.match(hud, /\[Zombie\]/);
});

test("モブ名はカスタム名を優先し、なければ言語別の和名になる", () => {
  assert.equal(entityTargetLabel(undefined, "minecraft:zombie", "ja"), "ゾンビ");
  assert.equal(entityTargetLabel(undefined, "minecraft:zombie", "en"), "Zombie");
  assert.equal(entityTargetLabel("ボス", "minecraft:zombie", "en"), "ボス");
  assert.equal(entityTargetLabel(undefined, "minecraft:unknown_mob", "ja"), "unknown mob");
});

test("合図ピンのアイテム名に現在のモードが入る", () => {
  const danger = PING_KINDS.find((k) => k.id === "danger")!;
  assert.equal(pinItemName(danger, "ja"), "合図ピン（危険）");
  assert.equal(pinItemName(danger, "en"), "Signal Pin (Danger)");
});

test("ターゲットラベルは32文字に切り詰める", () => {
  assert.equal(clampTargetLabel("  zombie  "), "zombie");
  assert.equal(clampTargetLabel("a".repeat(40)).length, 32);
});

test("HUDは同じディメンションでは矢印と距離、違う場合はその旨を表示", () => {
  const p = ping({ kindId: "gather", x: 100, y: 64, z: 0 });
  const same = formatPingHud(
    p,
    { dimensionId: "minecraft:overworld", x: 0, y: 64, z: 0, viewX: 0, viewZ: 1 },
    "ja"
  );
  assert.match(same, /集合/);
  assert.match(same, /←/); // facing +Z (south), east (+X) is to the left
  assert.match(same, /100m/);

  const other = formatPingHud(
    p,
    { dimensionId: "minecraft:nether", x: 0, y: 64, z: 0, viewX: 0, viewZ: 1 },
    "en"
  );
  assert.match(other, /other dimension/);
});

test("自動距離は端末の最大描画距離を使い、最大16チャンクに収める", () => {
  assert.equal(autoRangeChunks(undefined), 16);
  assert.equal(autoRangeChunks(8), 8);
  assert.equal(autoRangeChunks(12.8), 12);
  assert.equal(autoRangeChunks(32), 16);
  assert.equal(autoRangeChunks(0), 16);
  assert.equal(autoRangeChunks(-5), 16);
});

test("手動距離は1〜32チャンク、未設定なら自動に戻る", () => {
  assert.equal(resolveRangeChunks(undefined, 10), 10);
  assert.equal(resolveRangeChunks(10, 8), 10);
  assert.equal(resolveRangeChunks(64, 8), 32);
  assert.equal(resolveRangeChunks(5.9, 8), 5);
  assert.equal(resolveRangeChunks(0, 8), 8);
});

test("期限切れの合図は消え、優先度の高い合図が選ばれる", () => {
  const now = 1000;
  const expired = ping({ id: 1, createdAt: 100, expiresAt: 900, kindId: "danger" });
  const here = ping({ id: 2, kindId: "here", createdAt: 950, expiresAt: 1200 });
  const help = ping({ id: 3, kindId: "help", createdAt: 940, expiresAt: 1200 });
  const thanks = ping({ id: 4, kindId: "thanks", createdAt: 990, expiresAt: 1200 });

  const active = pruneExpiredPings([expired, here, help, thanks], now);
  assert.deepEqual(
    active.map((p) => p.id),
    [2, 3, 4]
  );
  assert.equal(pickActivePing(active, now)?.id, 3);

  const expires = pickActivePing([expired], now);
  assert.equal(expires, undefined);
});
