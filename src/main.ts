import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import {
  CommandPermissionLevel,
  CustomCommandParamType,
  CustomCommandStatus,
  ItemStack,
  MolangVariableMap,
  Player,
  system,
  world,
} from "@minecraft/server";
import type {
  Entity,
  EntityInventoryComponent,
  EntityTypeFamilyComponent,
  Vector3,
} from "@minecraft/server";
import {
  MAX_ACTIVE_PINGS,
  MAX_RANGE_CHUNKS,
  MIN_RANGE_CHUNKS,
  PIN_COOLDOWN_TICKS,
  PIN_ID,
  PIN_TTL_TICKS,
  PING_KINDS,
  PING_KIND_BY_ID,
  clampName,
  clampTargetLabel,
  entityTargetLabel,
  formatPingChat,
  formatPingHud,
  formatPingTitle,
  langFromLocale,
  parsePingKind,
  pickActivePing,
  pinItemName,
  prefix,
  pruneExpiredPings,
  resolveRangeChunks,
} from "./logic";
import type { Lang, PingKind, PingKindId, PingRecord } from "./logic";

const SETTING_KEYS = {
  sound: "signal_pin:sound",
  title: "signal_pin:title",
  hud: "signal_pin:hud",
  beacon: "signal_pin:beacon",
  selectedKind: "signal_pin:last_kind",
  rangeChunks: "signal_pin:range_chunks",
  starterGiven: "signal_pin:starter_given",
} as const;

type SettingKey = "sound" | "title" | "hud" | "beacon";

const KIND_DESCRIPTIONS: Record<PingKindId, Record<Lang, string>> = {
  here: { ja: "狙った場所を知らせる", en: "Mark the spot you are aiming at" },
  gather: { ja: "みんなを呼ぶ", en: "Call everyone over" },
  help: { ja: "助けを求める", en: "Ask for help" },
  danger: { ja: "注意をうながす", en: "Warn of danger" },
  thanks: { ja: "感謝を伝える", en: "Say thanks" },
};

let activePings: PingRecord[] = [];
let nextPingId = 1;
const cooldownUntil = new Map<string, number>();

function langOf(player: Player): Lang {
  try {
    return langFromLocale(player.clientSystemInfo.locale);
  } catch {
    return "en";
  }
}

function tell(player: Player, lang: Lang, message: string): void {
  try {
    player.sendMessage(`${prefix(lang)} ${message}`);
  } catch {
    // ignore
  }
}

function actionBar(player: Player, text: string): void {
  try {
    player.onScreenDisplay.setActionBar(text);
  } catch {
    // ignore
  }
}

function showTitle(player: Player, title: string, subtitle: string): void {
  try {
    player.onScreenDisplay.setTitle(title, {
      fadeInDuration: 4,
      stayDuration: 30,
      fadeOutDuration: 8,
      subtitle,
    });
  } catch {
    // ignore
  }
}

function playSound(player: Player, soundId: string, volume: number, pitch: number): void {
  try {
    player.playSound(soundId, { volume, pitch });
  } catch {
    // ignore
  }
}

function getBoolSetting(player: Player, key: SettingKey): boolean {
  try {
    const value = player.getDynamicProperty(SETTING_KEYS[key]);
    if (typeof value === "boolean") return value;
  } catch {
    // ignore
  }
  return true;
}

function setBoolSetting(player: Player, key: SettingKey, value: boolean): void {
  try {
    player.setDynamicProperty(SETTING_KEYS[key], value);
  } catch {
    // ignore
  }
}

function getSelectedKind(player: Player): PingKind {
  try {
    const value = player.getDynamicProperty(SETTING_KEYS.selectedKind);
    if (typeof value === "string") {
      const kind = PING_KIND_BY_ID.get(value);
      if (kind) return kind;
    }
  } catch {
    // ignore
  }
  return PING_KINDS[0]!;
}

function setSelectedKind(player: Player, kindId: PingKindId): void {
  try {
    player.setDynamicProperty(SETTING_KEYS.selectedKind, kindId);
  } catch {
    // ignore
  }
  const kind = PING_KIND_BY_ID.get(kindId);
  if (kind) updatePinNames(player, kind);
}

function updatePinNames(player: Player, kind: PingKind = getSelectedKind(player)): void {
  const name = pinItemName(kind, langOf(player));
  try {
    const inventory = player.getComponent(
      "minecraft:inventory"
    ) as EntityInventoryComponent | undefined;
    const container = inventory?.container;
    if (!container) return;
    for (let index = 0; index < container.size; index++) {
      const item = container.getItem(index);
      if (!item || item.typeId !== PIN_ID) continue;
      if (item.nameTag === name) continue;
      item.nameTag = name;
      container.setItem(index, item);
    }
  } catch {
    // ignore
  }
}

interface TargetHit {
  entity?: Entity;
  location: Vector3;
  label?: string;
  typeId?: string;
}

function isMobEntity(entity: Entity): boolean {
  try {
    const families = entity.getComponent(
      "minecraft:type_family"
    ) as EntityTypeFamilyComponent | undefined;
    return families?.hasTypeFamily("mob") === true;
  } catch {
    return false;
  }
}

function customEntityLabel(entity: Entity): string | undefined {
  const custom = entity.nameTag?.trim();
  return custom ? clampTargetLabel(custom) : undefined;
}

/** Find the mob at the crosshair, or the block/location behind it. */
function resolveAimedTarget(
  player: Player,
  maxDistance: number
): TargetHit | undefined {
  let eye: Vector3 = player.location;
  try {
    eye = player.getHeadLocation();
  } catch {
    // use player location
  }

  let mobHits: Array<{ entity: Entity; distance: number }> = [];
  try {
    mobHits = player
      .getEntitiesFromViewDirection({ maxDistance })
      .filter((hit) => isMobEntity(hit.entity))
      .map((hit) => ({ entity: hit.entity, distance: hit.distance }))
      .sort((a, b) => a.distance - b.distance);
  } catch {
    // Raycast unavailable; fall through to block raycast.
  }

  let blockLocation: Vector3 | undefined;
  try {
    const hit = player.getBlockFromViewDirection({ maxDistance });
    if (hit) {
      blockLocation = {
        x: hit.block.location.x + hit.faceLocation.x,
        y: hit.block.location.y + hit.faceLocation.y,
        z: hit.block.location.z + hit.faceLocation.z,
      };
    }
  } catch {
    // ignore
  }

  const blockDistance = blockLocation
    ? Math.hypot(
        blockLocation.x - eye.x,
        blockLocation.y - eye.y,
        blockLocation.z - eye.z
      )
    : Number.POSITIVE_INFINITY;
  const mob = mobHits[0];

  if (mob && mob.distance <= blockDistance + 0.05) {
    const loc = mob.entity.location;
    return {
      entity: mob.entity,
      location: { x: loc.x, y: loc.y, z: loc.z },
      label: customEntityLabel(mob.entity),
      typeId: mob.entity.typeId,
    };
  }
  if (blockLocation) return { location: blockLocation };
  return undefined;
}

function refreshTrackedTargets(): void {
  for (const ping of activePings) {
    if (!ping.targetEntityId) continue;
    let entity: Entity | undefined;
    try {
      entity = world.getEntity(ping.targetEntityId);
    } catch {
      entity = undefined;
    }
    if (entity?.isValid) {
      const loc = entity.location;
      ping.x = loc.x;
      ping.y = loc.y;
      ping.z = loc.z;
      ping.dimensionId = entity.dimension.id;
    } else {
      // Keep the last known position as a fixed point.
      ping.targetEntityId = undefined;
    }
  }
}

function getMaxRenderDistance(player: Player): number | undefined {
  try {
    const value = player.clientSystemInfo.maxRenderDistance;
    return typeof value === "number" && Number.isFinite(value)
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}

function getCustomRangeChunks(player: Player): number | undefined {
  try {
    const value = player.getDynamicProperty(SETTING_KEYS.rangeChunks);
    if (typeof value === "number" && Number.isFinite(value) && value >= MIN_RANGE_CHUNKS) {
      return Math.floor(value);
    }
  } catch {
    // ignore
  }
  return undefined;
}

interface RangeDetails {
  chunks: number;
  blocks: number;
  customChunks?: number;
  maxRenderDistance?: number;
}

function getRangeDetails(player: Player): RangeDetails {
  const maxRenderDistance = getMaxRenderDistance(player);
  const customChunks = getCustomRangeChunks(player);
  const chunks = resolveRangeChunks(customChunks, maxRenderDistance);
  return { chunks, blocks: chunks * 16, customChunks, maxRenderDistance };
}

function cooldownRemainingMs(player: Player): number {
  const until = cooldownUntil.get(player.id);
  if (until === undefined) return 0;
  return Math.max(0, until - system.currentTick);
}

function sendPing(player: Player, kind: PingKind): void {
  const lang = langOf(player);
  const now = system.currentTick;
  const remaining = cooldownRemainingMs(player);
  if (remaining > 0) {
    const seconds = Math.max(1, Math.ceil(remaining / 20));
    actionBar(
      player,
      lang === "ja"
        ? `§7合図ピンはあと ${seconds} 秒待ってね`
        : `§7Signal Pin is cooling down (${seconds}s)`
    );
    return;
  }

  const range = getRangeDetails(player);
  const target = resolveAimedTarget(player, range.blocks);
  if (!target) {
    actionBar(
      player,
      lang === "ja"
        ? `§7モブかブロックに照準を合わせてね（届く距離 ${range.blocks}ブロック）`
        : `§7Aim at a mob or block (range ${range.blocks} blocks)`
    );
    return;
  }

  const beacon = getBoolSetting(player, "beacon");
  const record: PingRecord = {
    id: nextPingId++,
    kindId: kind.id,
    senderId: player.id,
    senderName: clampName(player.name) || "Player",
    dimensionId: player.dimension.id,
    x: target.location.x,
    y: target.location.y,
    z: target.location.z,
    createdAt: now,
    expiresAt: now + PIN_TTL_TICKS,
    beacon,
    targetEntityId: target.entity?.id,
    targetLabel: target.label,
    targetTypeId: target.typeId,
  };

  activePings = pruneExpiredPings(activePings, now).filter(
    (ping) => ping.senderId !== player.id
  );
  activePings.push(record);
  if (activePings.length > MAX_ACTIVE_PINGS) {
    activePings = activePings.slice(-MAX_ACTIVE_PINGS);
  }

  cooldownUntil.set(player.id, now + PIN_COOLDOWN_TICKS);
  setSelectedKind(player, kind.id);

  for (const targetPlayer of world.getPlayers()) {
    const targetLang = langOf(targetPlayer);
    try {
      targetPlayer.sendMessage(formatPingChat(record, targetLang));
    } catch {
      // ignore
    }

    if (targetPlayer.id === player.id) {
      if (getBoolSetting(targetPlayer, "sound")) {
        playSound(targetPlayer, "random.click", 0.45, 1.25);
      }
      continue;
    }

    if (getBoolSetting(targetPlayer, "sound")) {
      playSound(targetPlayer, kind.soundId, kind.soundVolume, kind.soundPitch);
    }
    if (getBoolSetting(targetPlayer, "title")) {
      const title = formatPingTitle(record, targetLang);
      showTitle(targetPlayer, title.title, title.subtitle);
    }
  }

  const targetText =
    entityTargetLabel(record.targetLabel, record.targetTypeId, lang) ??
    (lang === "ja" ? "照準先" : "aimed spot");
  actionBar(
    player,
    lang === "ja"
      ? `§b[合図]§r §a${kind.label.ja}§r を ${targetText} に送りました`
      : `§b[Signal]§r §a${kind.label.en}§r sent to ${targetText}`
  );
  console.log(
    `[signal-pin] ${record.senderName} -> ${kind.id} ` +
      `@ ${targetText} (${Math.floor(record.x)}, ${Math.floor(record.y)}, ${Math.floor(record.z)})`
  );
}

function openPinMenu(player: Player): void {
  const lang = langOf(player);
  const current = getSelectedKind(player);
  const range = getRangeDetails(player);
  const rangeMode =
    range.customChunks !== undefined
      ? lang === "ja"
        ? `手動 ${range.chunks}チャンク`
        : `manual ${range.chunks} chunks`
      : lang === "ja"
        ? `自動 ${range.chunks}チャンク`
        : `auto ${range.chunks} chunks`;
  const rangeLine =
    lang === "ja"
      ? `狙える距離: ${range.blocks}ブロック（${rangeMode}）`
      : `Aim range: ${range.blocks} blocks (${rangeMode})`;
  const form = new ActionFormData()
    .title(lang === "ja" ? "合図ピンのモード" : "Signal Pin mode")
    .body(
      lang === "ja"
        ? `送信する合図を選んでください。\n現在: ${current.colorCode}${current.label.ja}§r\n${rangeLine}\n\n通常使用で、狙ったモブ（いなければ照準先の地点）にすぐピンを刺します。`
        : `Choose the signal mode to send.\nCurrent: ${current.colorCode}${current.label.en}§r\n${rangeLine}\n\nNormal use immediately pins the aimed mob (or the aimed point if no mob).`
    );

  for (const kind of PING_KINDS) {
    const mark = kind.id === current.id ? "§a● " : "§7○ ";
    form.button(
      `${mark}${kind.colorCode}${kind.label[lang]}§r  §7${KIND_DESCRIPTIONS[kind.id][lang]}`
    );
  }
  form.button(lang === "ja" ? "§8通知・表示の設定" : "§8Notification and display settings");

  form
    .show(player)
    .then((response) => {
      if (response.canceled) return;
      const index = response.selection ?? -1;
      if (index < 0) return;
      if (index < PING_KINDS.length) {
        const kind = PING_KINDS[index];
        if (kind) {
          setSelectedKind(player, kind.id);
          actionBar(
            player,
            lang === "ja"
              ? `§a合図モードを ${kind.colorCode}${kind.label.ja}§a に変更しました`
              : `§aSignal mode set to ${kind.colorCode}${kind.label.en}§a`
          );
        }
      } else {
        system.run(() => openSettings(player));
      }
    })
    .catch(() => {
      // Player is busy or disconnected.
    });
}

function openSettings(player: Player): void {
  const lang = langOf(player);
  const form = new ModalFormData()
    .title(lang === "ja" ? "合図ピンの設定" : "Signal Pin settings")
    .toggle(
      lang === "ja" ? "通知音を鳴らす" : "Play notification sounds",
      { defaultValue: getBoolSetting(player, "sound") }
    )
    .toggle(
      lang === "ja" ? "タイトルを表示" : "Show title alerts",
      { defaultValue: getBoolSetting(player, "title") }
    )
    .toggle(
      lang === "ja" ? "HUD（方向・距離）を表示" : "Show HUD direction and distance",
      { defaultValue: getBoolSetting(player, "hud") }
    )
    .toggle(
      lang === "ja" ? "自分の合図に光柱を出す" : "Spawn a light beam for my pings",
      { defaultValue: getBoolSetting(player, "beacon") }
    )
    .submitButton(lang === "ja" ? "保存" : "Save");

  form
    .show(player)
    .then((response) => {
      if (response.canceled) return;
      const values = response.formValues;
      if (!values) return;
      setBoolSetting(player, "sound", typeof values[0] === "boolean" ? values[0] : true);
      setBoolSetting(player, "title", typeof values[1] === "boolean" ? values[1] : true);
      setBoolSetting(player, "hud", typeof values[2] === "boolean" ? values[2] : true);
      setBoolSetting(player, "beacon", typeof values[3] === "boolean" ? values[3] : true);
      actionBar(
        player,
        lang === "ja" ? "§a合図ピンの設定を保存しました" : "§aSignal Pin settings saved"
      );
    })
    .catch(() => {
      // Player is busy or disconnected.
    });
}


function hasPinInInventory(player: Player): boolean {
  try {
    const inventory = player.getComponent(
      "minecraft:inventory"
    ) as EntityInventoryComponent | undefined;
    const container = inventory?.container;
    if (!container) return false;
    for (let index = 0; index < container.size; index++) {
      if (container.getItem(index)?.typeId === PIN_ID) return true;
    }
  } catch {
    // ignore
  }
  return false;
}

function giveStarterPin(player: Player): void {
  const lang = langOf(player);
  try {
    if (player.getDynamicProperty(SETTING_KEYS.starterGiven) === true) return;
    player.setDynamicProperty(SETTING_KEYS.starterGiven, true);

    if (hasPinInInventory(player)) return;

    const inventory = player.getComponent(
      "minecraft:inventory"
    ) as EntityInventoryComponent | undefined;
    const container = inventory?.container;
    if (!container) return;

    const item = new ItemStack(PIN_ID, 1);
    const leftover = container.addItem(item);
    if (leftover) {
      player.dimension.spawnItem(item, player.location);
    }
    tell(
      player,
      lang,
      lang === "ja"
        ? "合図ピンが最初から持ち物に入っています。使ってみてね。"
        : "A Signal Pin has been added to your starting inventory."
    );
  } catch (error) {
    console.warn(`[signal-pin] failed to give starter pin: ${String(error)}`);
  }
}

function handlePinUse(player: Player): void {
  if (player.isSneaking) {
    openPinMenu(player);
    return;
  }
  sendPing(player, getSelectedKind(player));
}

function hasNearbyViewer(ping: PingRecord, radius: number): boolean {
  for (const player of world.getPlayers()) {
    if (player.dimension.id !== ping.dimensionId) continue;
    const dx = player.location.x - ping.x;
    const dy = player.location.y - ping.y;
    const dz = player.location.z - ping.z;
    if (Math.hypot(dx, dy, dz) <= radius) return true;
  }
  return false;
}

function spawnBeacon(ping: PingRecord): void {
  const kind = PING_KIND_BY_ID.get(ping.kindId);
  if (!kind) return;
  if (!hasNearbyViewer(ping, 256)) return;

  let dimension;
  try {
    dimension = world.getDimension(ping.dimensionId);
  } catch {
    return;
  }

  const molang = new MolangVariableMap();
  molang.setColorRGB("variable.color", kind.color);
  const baseX = ping.x;
  const baseY = ping.y + 0.05;
  const baseZ = ping.z;
  const topY = baseY + kind.beamHeight;

  try {
    for (let y = baseY; y <= topY; y += 2) {
      dimension.spawnParticle(
        "signal_pin:beam_spark",
        { x: baseX, y, z: baseZ },
        molang
      );
    }
  } catch {
    // Chunk may be unloaded; the next tick will try again if it loads.
  }

  // Floating pin icon visible to all nearby players.
  try {
    const markerY =
      ping.y + 2.15 + Math.sin(system.currentTick * 0.18 + ping.id) * 0.12;
    dimension.spawnParticle(
      "signal_pin:pin_marker",
      { x: baseX, y: markerY, z: baseZ },
      molang
    );
  } catch {
    // ignore
  }

  // A small ground ring helps locate the exact spot.
  const ringCount = 8;
  const isRingFrame = system.currentTick % 8 < 4;
  if (isRingFrame) {
    try {
      for (let i = 0; i < ringCount; i++) {
        const angle = (Math.PI * 2 * i) / ringCount;
        dimension.spawnParticle(
          "signal_pin:beam_spark",
          {
            x: baseX + Math.cos(angle) * 0.9,
            y: baseY + 0.1,
            z: baseZ + Math.sin(angle) * 0.9,
          },
          molang
        );
      }
    } catch {
      // ignore
    }
  }

  if (kind.id === "thanks") {
    try {
      for (let i = 0; i < 4; i++) {
        dimension.spawnParticle("minecraft:heart_particle", {
          x: baseX + (Math.random() - 0.5) * 1.4,
          y: baseY + 0.6 + Math.random() * 1.8,
          z: baseZ + (Math.random() - 0.5) * 1.4,
        });
      }
    } catch {
      // ignore
    }
  }
}

function updatePings(): void {
  const now = system.currentTick;
  activePings = pruneExpiredPings(activePings, now);
  if (activePings.length === 0) return;
  refreshTrackedTargets();

  const fallbackView: Vector3 = { x: 0, y: 0, z: 1 };

  for (const player of world.getPlayers()) {
    if (getBoolSetting(player, "hud")) {
      const ping = pickActivePing(activePings, now);
      if (ping) {
        let view = fallbackView;
        try {
          view = player.getViewDirection();
        } catch {
          // use fallback
        }
        const line = formatPingHud(
          ping,
          {
            dimensionId: player.dimension.id,
            x: player.location.x,
            y: player.location.y,
            z: player.location.z,
            viewX: view.x,
            viewZ: view.z,
          },
          langOf(player)
        );
        if (line) actionBar(player, line);
      }
    }
  }

  for (const ping of activePings) {
    if (ping.beacon) spawnBeacon(ping);
  }
}

world.afterEvents.worldLoad.subscribe(() => {
  activePings = [];
  cooldownUntil.clear();
  console.log("[signal-pin] loaded");
});

world.afterEvents.playerSpawn.subscribe((event) => {
  const player = event.player;
  const initialSpawn = event.initialSpawn;
  system.run(() => {
    if (initialSpawn) giveStarterPin(player);
    updatePinNames(player);
  });
});

world.afterEvents.playerHotbarSelectedSlotChange.subscribe((event) => {
  if (event.itemStack?.typeId !== PIN_ID) return;
  const player = event.player;
  system.run(() => {
    const kind = getSelectedKind(player);
    updatePinNames(player, kind);
    actionBar(player, `§b${pinItemName(kind, langOf(player))}§r`);
  });
});

world.afterEvents.itemUse.subscribe((event) => {
  if (event.itemStack?.typeId !== PIN_ID) return;
  const player = event.source;
  if (!(player instanceof Player)) return;
  system.run(() => handlePinUse(player));
});

system.beforeEvents.startup.subscribe((event) => {
  const registry = event.customCommandRegistry;

  registry.registerCommand(
    {
      name: "signal_pin:ping",
      description: "Open the Signal Pin mode menu",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },
    (origin) => {
      const player = origin.sourceEntity;
      if (!(player instanceof Player)) {
        return {
          status: CustomCommandStatus.Failure,
          message: "This command can only be run by a player.",
        };
      }
      system.run(() => openPinMenu(player));
      return { status: CustomCommandStatus.Success };
    }
  );

  registry.registerCommand(
    {
      name: "signal_pin:send",
      description: "Send a signal at the aimed mob or point: here, gather, help, danger, or thanks",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
      mandatoryParameters: [{ name: "kind", type: CustomCommandParamType.String }],
    },
    (origin, kindRaw) => {
      const player = origin.sourceEntity;
      if (!(player instanceof Player)) {
        return {
          status: CustomCommandStatus.Failure,
          message: "This command can only be run by a player.",
        };
      }
      const kind = parsePingKind(String(kindRaw ?? ""));
      if (!kind) {
        return {
          status: CustomCommandStatus.Failure,
          message: "Unknown signal. Use: here, gather, help, danger, thanks",
        };
      }
      system.run(() => sendPing(player, kind));
      return { status: CustomCommandStatus.Success };
    }
  );

  registry.registerCommand(
    {
      name: "signal_pin:range",
      description: "Set aim range in chunks (0 = auto, 1-32 = manual)",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
      mandatoryParameters: [{ name: "chunks", type: CustomCommandParamType.Integer }],
    },
    (origin, chunksRaw) => {
      const player = origin.sourceEntity;
      if (!(player instanceof Player)) {
        return {
          status: CustomCommandStatus.Failure,
          message: "This command can only be run by a player.",
        };
      }
      const value = Number(chunksRaw);
      if (
        !Number.isFinite(value) ||
        value < 0 ||
        value > MAX_RANGE_CHUNKS ||
        Math.floor(value) !== value
      ) {
        return {
          status: CustomCommandStatus.Failure,
          message: `Use 0 (auto) or ${MIN_RANGE_CHUNKS}-${MAX_RANGE_CHUNKS} chunks.`,
        };
      }
      system.run(() => {
        try {
          if (value === 0) {
            player.setDynamicProperty(SETTING_KEYS.rangeChunks, undefined);
          } else {
            player.setDynamicProperty(SETTING_KEYS.rangeChunks, value);
          }
        } catch {
          // ignore
        }
        const range = getRangeDetails(player);
        const lang = langOf(player);
        actionBar(
          player,
          lang === "ja"
            ? `§a狙える距離を ${range.blocks}ブロック（${range.chunks}チャンク）に設定しました`
            : `§aAim range set to ${range.blocks} blocks (${range.chunks} chunks)`
        );
      });
      return { status: CustomCommandStatus.Success };
    }
  );

  registry.registerCommand(
    {
      name: "signal_pin:settings",
      description: "Open Signal Pin settings",
      permissionLevel: CommandPermissionLevel.Any,
      cheatsRequired: false,
    },
    (origin) => {
      const player = origin.sourceEntity;
      if (!(player instanceof Player)) {
        return {
          status: CustomCommandStatus.Failure,
          message: "This command can only be run by a player.",
        };
      }
      system.run(() => openSettings(player));
      return { status: CustomCommandStatus.Success };
    }
  );
});

system.runInterval(updatePings, 4);
