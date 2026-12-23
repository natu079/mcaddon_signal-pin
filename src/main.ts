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
import type { EntityInventoryComponent, Vector3 } from "@minecraft/server";
import {
  MAX_ACTIVE_PINGS,
  PIN_COOLDOWN_TICKS,
  PIN_ID,
  PIN_TTL_TICKS,
  PING_KINDS,
  PING_KIND_BY_ID,
  clampName,
  formatPingChat,
  formatPingHud,
  formatPingTitle,
  langFromLocale,
  parsePingKind,
  pickActivePing,
  prefix,
  pruneExpiredPings,
} from "./logic";
import type { Lang, PingKind, PingKindId, PingRecord } from "./logic";

const SETTING_KEYS = {
  sound: "signal_pin:sound",
  title: "signal_pin:title",
  hud: "signal_pin:hud",
  beacon: "signal_pin:beacon",
  lastKind: "signal_pin:last_kind",
  starterGiven: "signal_pin:starter_given",
} as const;

type SettingKey = "sound" | "title" | "hud" | "beacon";

const KIND_DESCRIPTIONS: Record<PingKindId, Record<Lang, string>> = {
  here: { ja: "今いる場所を知らせる", en: "Show where you are" },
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

function getLastKind(player: Player): PingKind | undefined {
  try {
    const value = player.getDynamicProperty(SETTING_KEYS.lastKind);
    if (typeof value === "string") return PING_KIND_BY_ID.get(value);
  } catch {
    // ignore
  }
  return undefined;
}

function setLastKind(player: Player, kindId: PingKindId): void {
  try {
    player.setDynamicProperty(SETTING_KEYS.lastKind, kindId);
  } catch {
    // ignore
  }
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

  const location = player.location;
  const beacon = getBoolSetting(player, "beacon");
  const record: PingRecord = {
    id: nextPingId++,
    kindId: kind.id,
    senderId: player.id,
    senderName: clampName(player.name) || "Player",
    dimensionId: player.dimension.id,
    x: location.x,
    y: location.y,
    z: location.z,
    createdAt: now,
    expiresAt: now + PIN_TTL_TICKS,
    beacon,
  };

  activePings = pruneExpiredPings(activePings, now).filter(
    (ping) => ping.senderId !== player.id
  );
  activePings.push(record);
  if (activePings.length > MAX_ACTIVE_PINGS) {
    activePings = activePings.slice(-MAX_ACTIVE_PINGS);
  }

  cooldownUntil.set(player.id, now + PIN_COOLDOWN_TICKS);
  setLastKind(player, kind.id);

  for (const target of world.getPlayers()) {
    const targetLang = langOf(target);
    try {
      target.sendMessage(formatPingChat(record, targetLang));
    } catch {
      // ignore
    }

    if (target.id === player.id) {
      if (getBoolSetting(target, "sound")) {
        playSound(target, "random.click", 0.45, 1.25);
      }
      continue;
    }

    if (getBoolSetting(target, "sound")) {
      playSound(target, kind.soundId, kind.soundVolume, kind.soundPitch);
    }
    if (getBoolSetting(target, "title")) {
      const title = formatPingTitle(record, targetLang);
      showTitle(target, title.title, title.subtitle);
    }
  }

  actionBar(
    player,
    lang === "ja"
      ? `§b[合図]§r §a${kind.label.ja}§r を送りました`
      : `§b[Signal]§r §a${kind.label.en}§r sent`
  );
  console.log(
    `[signal-pin] ${record.senderName} -> ${kind.id} ` +
      `@ ${Math.floor(record.x)}, ${Math.floor(record.y)}, ${Math.floor(record.z)}`
  );
}

function openPinMenu(player: Player): void {
  const lang = langOf(player);
  const form = new ActionFormData()
    .title(lang === "ja" ? "合図ピン" : "Signal Pin")
    .body(
      lang === "ja"
        ? "送りたい合図を選んでください。\n受け取った人は12秒間、画面の矢印と距離で場所を確認できます。"
        : "Choose a signal to send.\nEveryone sees its direction and distance on screen for 12 seconds."
    );

  for (const kind of PING_KINDS) {
    form.button(
      `${kind.colorCode}${kind.label[lang]}§r  §7${KIND_DESCRIPTIONS[kind.id][lang]}`
    );
  }
  form.button(lang === "ja" ? "§8設定" : "§8Settings");

  form
    .show(player)
    .then((response) => {
      if (response.canceled) return;
      const index = response.selection ?? -1;
      if (index < 0) return;
      if (index < PING_KINDS.length) {
        const kind = PING_KINDS[index];
        if (kind) sendPing(player, kind);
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
    const last = getLastKind(player);
    if (last) {
      sendPing(player, last);
      return;
    }
  }
  openPinMenu(player);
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
  if (!hasNearbyViewer(ping, 144)) return;

  let dimension;
  try {
    dimension = world.getDimension(ping.dimensionId);
  } catch {
    return;
  }

  const molang = new MolangVariableMap();
  molang.setColorRGB("variable.color", kind.color);
  const baseX = ping.x;
  const baseY = Math.floor(ping.y) + 1;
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
  if (!event.initialSpawn) return;
  const player = event.player;
  system.run(() => giveStarterPin(player));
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
      description: "Open the Signal Pin menu",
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
      description: "Send a signal: here, gather, help, danger, or thanks",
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
