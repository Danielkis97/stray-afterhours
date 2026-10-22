import "./style.css";
import {
  STRAYS,
  UPGRADES,
  type Stray,
  type Snapshot,
  type Phase,
  type UpgradeId,
} from "./model";
import { StrayWallet } from "./wallet";
import type { Game } from "./game";

const icon = (name: string) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({ arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>', pause: '<path d="M8 5v14M16 5v14"/>', sound: '<path d="M11 5 5 9H2v6h3l6 4V5Zm5 3a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>', wallet: '<path d="M3 6h16v14H3zM3 6l13-3v3m0 6h5v5h-5z"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', dash: '<path d="m12 3-8 11h8l-1 7 9-12h-8l1-6M2 8h4M2 18h4"/>', nova: '<circle cx="12" cy="12" r="6"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>', full: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4m0 3v.1"/>' } as Record<string, string>)[name] ?? ""}</svg>`;

const escape = (v: string) =>
  v.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
let best = 0;
try {
  best = Math.max(
    0,
    Number(localStorage.getItem("stray-afterhours-endless-best-v1")) || 0,
  );
} catch {
  /* private browsing */
}
let selected: Stray = STRAYS[0],
  game: Game | undefined,
  last: Snapshot | undefined,
  walletBusy = false,
  walletJob = 0;
const wallet = new StrayWallet();

document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
  <canvas id="world" aria-label="Stray Afterhours 3D game arena"></canvas><div class="vignette"></div>
  <header class="topbar"><button class="brand" id="brand" aria-label="Stray Afterhours home"><img src="/brand/society-wordmark.webp" alt="Stray Society"/><span class="brand-sub">AFTERHOURS</span></button><span class="playtest">LOCAL PLAYTEST <i></i></span><div class="top-actions"><button class="icon-button" id="help" aria-label="How to play">${icon("help")}</button><button class="icon-button" id="sound" aria-label="Mute sound" aria-pressed="false">${icon("sound")}</button><button class="wallet-button" id="wallet-button">${icon("wallet")}<span>Connect wallet</span></button></div></header>
  <main id="lobby" class="lobby"><section class="intro"><span class="eyebrow"><i></i> A STRAY SOCIETY ROGUELITE</span><h1>AFTER<br>HOURS<span>.</span></h1><div id="mobile-showcase" aria-hidden="true"></div><p>The city’s asleep. <br>The rooftops aren’t.</p><button class="primary start-button" id="start" disabled><span id="start-label">Loading the rooftops…</span>${icon("arrow")}</button><div class="run-facts"><span>ENDLESS SURVIVAL</span><span>EVOLVING BUILDS</span><span>ONE LIFE.</span></div></section>
  <section class="loadout" aria-label="Choose your Stray"><div class="loadout-top"><span class="eyebrow">YOUR RUN STARTS HERE</span><span class="sample-tag" id="skin-source">TEST STRAY</span></div><div class="selected-stray"><img id="selected-image" src="/strays/cat.webp" alt="Selected Stray"/><div><span id="skin-species">CAT / QUICK FEET</span><h2 id="skin-name">The alley cat</h2></div></div><p id="skin-description">Quick feet. Nine lives would be overkill.</p><div class="species-picks">${STRAYS.map((s, i) => `<button class="species-pick ${i === 0 ? "selected" : ""}" data-stray="${s.id}" aria-label="Choose ${s.name}" aria-pressed="${i === 0}"><img src="${s.image}" alt=""/><span>${s.species}</span></button>`).join("")}</div><button id="owned-open" class="text-button">Play with your own NFT ${icon("arrow")}</button><span class="loadout-note">Same rooftops. Your Stray.</span></section>
  <footer class="lobby-footer"><div class="desktop-controls"><span><kbd>W A S D</kbd> Move</span><span><kbd>SPACE</kbd> Dash</span><span><kbd>Q</kbd> Shockwave</span><span>Attacks aim automatically</span></div><span id="best-label">${best ? `PERSONAL BEST ${best.toLocaleString()}` : "YOUR FIRST RUN IS WAITING"}</span></footer></main>
  <section class="hud hidden" id="hud" aria-label="Run status"><div class="player-status"><img id="hud-image" src="/strays/cat.webp" alt="Your Stray"/><div><div class="health-label"><b id="hud-name">ALLEY CAT</b><span id="health-label">100 / 100</span></div><div class="health-track"><i id="health-fill"></i></div><div class="player-sub"><span>LEVEL <b id="level">1</b></span><span><b id="kills">0</b> TAKEDOWNS</span></div></div></div><div class="wave-status"><span id="wave-label">THREAT 01 / ∞</span><b id="clock">00:00</b><div class="xp-track"><i id="xp-fill"></i></div></div><button class="icon-button pause-button" id="pause" aria-label="Pause run">${icon("pause")}</button><div class="boss-status hidden" id="boss-status"><span>THE ROOFTOP WARDEN</span><div><i id="boss-health"></i></div></div><div class="build-tray" id="build-tray"></div><div class="ability-controls"><button class="ability" id="dash" aria-label="Dash"><span class="cooldown" id="dash-cooldown"></span>${icon("dash")}<span>DASH <kbd>SPACE</kbd></span></button><button class="ability" id="nova" aria-label="Shockwave"><span class="cooldown" id="nova-cooldown"></span>${icon("nova")}<span>SHOCKWAVE <kbd>Q</kbd></span></button></div><div class="joystick" id="joystick" aria-label="Movement joystick" role="application"><div class="joystick-ring"></div><span id="joystick-knob"></span></div><div class="game-tip" id="game-tip">KEEP MOVING. COLLECT THE BLUE SCRAPS.</div></section>
  <div id="toast" class="toast hidden" role="status"></div>
  <dialog id="modal" class="modal"></dialog>
`;
const $ = <E extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id)! as E;
const modal = $<HTMLDialogElement>("modal");
let toastTimer: ReturnType<typeof setTimeout>;
function toast(message: string) {
  $("toast").textContent = message;
  $("toast").classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.add("hidden"), 5000);
}
function showModal(html: string, label: string, closeable = false) {
  modal.innerHTML = `${closeable ? `<button class="icon-button modal-close" id="modal-close" aria-label="Close dialog">${icon("close")}</button>` : ""}${html}`;
  modal.setAttribute("aria-label", label);
  if (!modal.open) modal.showModal();
  if (closeable)
    $("modal-close").onclick = () => {
      modal.close();
      if (last?.phase === "paused") openPause();
    };
}
function select(stray: Stray) {
  selected = stray;
  game?.select(stray);
  $<HTMLImageElement>("selected-image").src = stray.image;
  $<HTMLImageElement>("hud-image").src = stray.image;
  for (const id of ["selected-image", "hud-image"])
    $<HTMLImageElement>(id).onerror = () => {
      $<HTMLImageElement>(id).onerror = null;
      $<HTMLImageElement>(id).src = "/strays/cat.webp";
    };
  $("skin-name").textContent = stray.name;
  $("hud-name").textContent = stray.name;
  $("skin-species").textContent =
    `${stray.species.toUpperCase()} / ${stray.species === "frog" || stray.species === "bear" ? "TOUGH SKIN" : stray.species === "robot" ? "HEAVY HITTER" : "QUICK FEET"}`;
  $("skin-source").textContent = stray.owned ? "YOUR NFT" : "TEST STRAY";
  $("skin-description").textContent = stray.description;
  document
    .querySelectorAll<HTMLButtonElement>("[data-stray]")
    .forEach((button) => {
      const active = button.dataset.stray === stray.id;
      button.classList.toggle("selected", active);
      button.setAttribute("aria-pressed", String(active));
    });
}
document
  .querySelectorAll<HTMLButtonElement>("[data-stray]")
  .forEach(
    (button) =>
      (button.onclick = () =>
        select(STRAYS.find((s) => s.id === button.dataset.stray)!)),
  );
function start() {
  if (!game) return;
  modal.close();
  document.activeElement instanceof HTMLElement &&
    document.activeElement.blur();
  game.start();
}
$("start").onclick = start;
$("pause").onclick = () => game?.pause();
$("dash").onclick = () => game?.dash();
$("nova").onclick = () => game?.nova();
$("brand").onclick = () => {
  if (game && last?.phase === "playing") game.pause();
};
function toggleSound() {
  if (!game) return;
  const enabled = game.sound.toggle();
  $("sound").classList.toggle("muted", !enabled);
  $("sound").setAttribute("aria-pressed", String(!enabled));
  $("sound").setAttribute(
    "aria-label",
    enabled ? "Mute sound" : "Enable sound",
  );
  const pauseSound = document.getElementById("pause-sound");
  if (pauseSound) pauseSound.textContent = enabled ? "Sound: on" : "Sound: off";
}
$("sound").onclick = toggleSound;
function help() {
  if (last?.phase === "playing") game?.pause();
  showModal(
    `<span class="eyebrow">WELCOME TO THE ROOFTOPS</span><h2>Stay moving.<br>Stay Stray.</h2><p>Survive an endless night. New threats arrive every 30 seconds and a Warden every two minutes. Collect blue scraps to level up, unlock orbit drones and chain lightning, and combine upgrades. Green drops restore health.</p><div class="help-grid"><div><kbd>W A S D / ARROWS</kbd><b>Move</b><span>Or use the thumbstick on touchscreens.</span></div><div><kbd>SPACE / SHIFT</kbd><b>Dash</b><span>Slip through danger. You’re briefly invulnerable.</span></div><div><kbd>Q</kbd><b>Shockwave</b><span>Clear space when the swarm gets close.</span></div><div><kbd>AUTO AIM</kbd><b>Keep your distance</b><span>Your weapon targets the nearest enemy.</span></div></div><p class="muted-copy">Runs and your personal best are stored on this device. No entry fee, transactions or wallet signatures.</p><button class="primary" id="help-done">Got it ${icon("arrow")}</button>`,
    "How to play",
    true,
  );
  $("help-done").onclick = () => {
    modal.close();
    if (last?.phase === "paused") openPause();
  };
}
$("help").onclick = help;
function openPause() {
  showModal(
    `<span class="eyebrow">TAKE A BREATHER</span><h2>The city<br>can wait.</h2><p>Your run is paused. Take your time.</p><button class="primary wide" id="resume">Back to the rooftops ${icon("arrow")}</button><div class="two-actions"><button class="secondary" id="restart">Restart run</button><button class="text-button" id="back-home">Leave run</button></div><div class="pause-options"><button class="text-button" id="pause-sound">Sound: ${game?.sound.enabled ? "on" : "off"}</button><button class="text-button" id="pause-help">Controls</button></div>`,
    "Run paused",
  );
  $("resume").onclick = () => {
    modal.close();
    game?.pause();
  };
  $("restart").onclick = start;
  $("back-home").onclick = () => {
    modal.close();
    game?.lobby();
  };
  $("pause-sound").onclick = toggleSound;
  $("pause-help").onclick = help;
}
function onPhase(phase: Phase) {
  $("lobby").classList.toggle("hidden", phase !== "lobby");
  $("hud").classList.toggle("hidden", phase === "lobby");
  document.body.dataset.phase = phase;
  if (phase === "playing" || phase === "lobby") modal.close();
  if (phase === "paused") openPause();
  if (phase === "upgrade" && game) {
    showModal(
      `<span class="eyebrow">LEVEL ${last?.level ?? 2} / PICK ONE UPGRADE</span><h2>Make it yours.</h2><p>The swarm can wait. Your next move is a choice.</p><div class="upgrade-grid">${game
        .getChoices()
        .map(
          (u) =>
            `<button class="upgrade-choice" data-upgrade="${u.id}"><span class="upgrade-icon">${u.icon}</span><small>${(last?.upgrades[u.id] ?? 0) ? `RANK ${(last?.upgrades[u.id] ?? 0) + 1} / UPGRADE` : u.tag}</small><h3>${u.name}</h3><p>${u.id === "orbit" && last?.upgrades.orbit ? "Add one orbit drone and +9 damage to each drone." : u.id === "arc" && last?.upgrades.arc ? "Add a chain target and +18 lightning damage." : u.description}</p><span class="choose-label">TAKE UPGRADE ${icon("arrow")}</span></button>`,
        )
        .join("")}</div>`,
      "Choose an upgrade",
    );
    modal
      .querySelectorAll<HTMLButtonElement>("[data-upgrade]")
      .forEach(
        (button) =>
          (button.onclick = () =>
            game?.chooseUpgrade(button.dataset.upgrade as UpgradeId)),
      );
  }
  if (phase === "defeat" && last) {
    const record = last.score > best;
    best = Math.max(best, last.score);
    try {
      localStorage.setItem("stray-afterhours-endless-best-v1", String(best));
    } catch {
      /* storage optional */
    }
    $("best-label").textContent = `PERSONAL BEST ${best.toLocaleString()}`;
    showModal(
      `<span class="eyebrow">ANOTHER NIGHT. ANOTHER SHOT.</span><h2>Not your<br>last life.</h2><p>Threat ${last.wave}. ${last.wardens} Warden${last.wardens === 1 ? "" : "s"} down. A different build is another way through the night.</p><div class="run-report"><div><span>RUN SCORE ${record ? "· NEW BEST" : ""}</span><b>${last.score.toLocaleString()}</b></div><div><span>TAKEDOWNS</span><b>${last.kills}</b></div><div><span>SURVIVED</span><b>${formatTime(last.time)}</b></div></div><div class="result-build">${
        Object.entries(last.upgrades)
          .map(
            ([id, n]) =>
              `<span>${UPGRADES.find((u) => u.id === id)?.name} ×${n}</span>`,
          )
          .join("") || "A fresh build is waiting."
      }</div><button class="primary wide" id="run-again">One more run ${icon("arrow")}</button><button class="text-button wide" id="change-stray">Choose another Stray</button>`,
      "Run over",
    );
    $("run-again").onclick = start;
    $("change-stray").onclick = () => {
      modal.close();
      game?.lobby();
    };
  }
  document.querySelector<HTMLElement>(".topbar")!.inert = phase !== "lobby";
}
const formatTime = (seconds: number) =>
  `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0")}`;
let previousBuild = "";
function update(s: Snapshot) {
  last = s;
  $("health-label").textContent = `${Math.ceil(s.hp)} / ${s.maxHp}`;
  $("health-fill").style.width = `${Math.max(0, (s.hp / s.maxHp) * 100)}%`;
  $("health-fill").classList.toggle("low", s.hp / s.maxHp < 0.3);
  $("level").textContent = String(s.level);
  $("kills").textContent = String(s.kills);
  $("clock").textContent = formatTime(s.time);
  $("wave-label").textContent =
    s.bossHp !== null
      ? "WARDEN INBOUND"
      : `THREAT ${String(s.wave).padStart(2, "0")} / ∞`;
  $("xp-fill").style.width = `${(s.xp / s.needed) * 100}%`;
  $("dash-cooldown").style.transform = `scaleY(${s.dash})`;
  $("nova-cooldown").style.transform = `scaleY(${s.nova})`;
  $("dash").setAttribute("aria-disabled", String(s.dash > 0));
  $("nova").setAttribute("aria-disabled", String(s.nova > 0));
  $("boss-status").classList.toggle("hidden", s.bossHp === null);
  $("boss-health").style.width = `${((s.bossHp ?? 0) / s.bossMaxHp) * 100}%`;
  $("game-tip").classList.toggle("hidden", s.time > 12);
  const build = JSON.stringify(s.upgrades);
  if (build !== previousBuild) {
    previousBuild = build;
    $("build-tray").innerHTML = Object.entries(s.upgrades)
      .map(
        ([id, n]) =>
          `<span title="${UPGRADES.find((u) => u.id === id)?.name}"><i>${UPGRADES.find((u) => u.id === id)?.icon}</i><b>${n}</b></span>`,
      )
      .join("");
  }
}
modal.addEventListener("cancel", (event) => {
  event.preventDefault();
  if (last?.phase === "paused") {
    modal.close();
    game?.pause();
  } else if (last?.phase === "lobby") modal.close();
});

function walletContent(message = "", error = false) {
  const address = wallet.address;
  showModal(
    `<span class="eyebrow">STRAY SOCIETY / ROBINHOOD CHAIN</span><h2>Bring your Stray.</h2><p>Connect your wallet and choose a Stray you own. Your NFT stays in your wallet.</p><div class="wallet-state"><span class="wallet-dot ${address ? "connected" : ""}"></span><b>${address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "Wallet not connected"}</b><small>${address ? "Robinhood Chain · 4663" : "Browser wallet required"}</small></div><div id="wallet-message" class="wallet-message ${error ? "error" : ""}" role="status">${escape(message)}</div><div id="owned-grid" class="owned-grid"></div><button class="primary wide" id="connect-action" ${walletBusy ? "disabled" : ""}>${walletBusy ? "Checking your Strays…" : address ? "Load my Strays" : "Connect wallet"} ${icon("wallet")}</button>${address ? '<button class="text-button wide" id="disconnect">Disconnect</button>' : ""}<p class="muted-copy">Read-only ownership check. No transaction, signature or approval to move NFTs. No NFT yet? Test Strays are ready to play.</p><button class="text-button wide" id="wallet-demo">Continue with a test Stray ${icon("arrow")}</button>`,
    "Choose your NFT",
    true,
  );
  $("connect-action").onclick = () => void connectWallet();
  $("wallet-demo").onclick = () => modal.close();
  if (address)
    $("disconnect").onclick = () => {
      wallet.disconnect();
      walletContent(
        "Disconnected. Your wallet permissions can be managed in your wallet app.",
      );
    };
}
async function connectWallet() {
  if (walletBusy) return;
  walletBusy = true;
  const job = ++walletJob;
  walletContent();
  try {
    if (!wallet.address) await wallet.connect();
    if (job !== walletJob) return;
    $("wallet-button").querySelector("span")!.textContent =
      `${wallet.address!.slice(0, 6)}…${wallet.address!.slice(-4)}`;
    const strays = await wallet.owned((n) => {
      if (modal.open && $("wallet-message"))
        $("wallet-message").textContent =
          `Checking collection ownership… ${n} / 1888`;
    });
    if (job !== walletJob) return;
    walletBusy = false;
    walletContent(
      strays.length
        ? `${strays.length} owned Stray${strays.length > 1 ? "s" : ""}. Pick your runner.`
        : "No Stray NFTs found in this wallet. You can play with a test Stray.",
    );
    const grid = $("owned-grid");
    for (const stray of strays) {
      const button = document.createElement("button");
      button.className = "owned-stray";
      const img = document.createElement("img");
      img.src = stray.image;
      img.alt = "";
      img.onerror = () => {
        img.onerror = null;
        img.src = "/strays/cat.webp";
      };
      const name = document.createElement("span");
      name.textContent = stray.name;
      button.append(img, name);
      button.onclick = () => {
        select(stray);
        modal.close();
        toast(`${stray.name} is ready.`);
      };
      grid.append(button);
    }
  } catch (error) {
    if (job !== walletJob) return;
    walletBusy = false;
    const e = error as {
      code?: number;
      shortMessage?: string;
      message?: string;
    };
    walletContent(
      e.code === 4001
        ? "Connection cancelled. You can still play with a test Stray."
        : (
            e.shortMessage ??
            e.message ??
            "Could not load your Strays. Try again."
          ).slice(0, 250),
      true,
    );
  }
}
function openWallet() {
  if (last?.phase === "playing") {
    game?.pause();
    return;
  }
  walletContent();
}
$("wallet-button").onclick = openWallet;
$("owned-open").onclick = openWallet;
function cancelLookup() {
  walletJob++;
  walletBusy = false;
  wallet.cancelLookup();
}
modal.addEventListener("close", () => {
  if (walletBusy && modal.getAttribute("aria-label") === "Choose your NFT")
    cancelLookup();
});
wallet.onChange = () => {
  cancelLookup();
  $("wallet-button").querySelector("span")!.textContent = "Connect wallet";
  if (selected.owned) {
    game?.lobby();
    select(STRAYS[0]);
  }
  if (modal.open && modal.getAttribute("aria-label") === "Choose your NFT")
    walletContent("Wallet account or network changed. Connect again.");
};

// Pointer capture keeps the thumbstick working when a finger slides outside its ring.
const joystick = $("joystick");
let pointer: number | null = null;
function joystickMove(event: PointerEvent) {
  if (event.pointerId !== pointer) return;
  const r = joystick.getBoundingClientRect(),
    x = (event.clientX - r.left - r.width / 2) / 40,
    y = (event.clientY - r.top - r.height / 2) / 40,
    d = Math.max(1, Math.hypot(x, y));
  game?.setMove(x / d, y / d);
  $("joystick-knob").style.transform =
    `translate(${(x / d) * 30}px,${(y / d) * 30}px)`;
}
joystick.onpointerdown = (event) => {
  pointer = event.pointerId;
  joystick.setPointerCapture(pointer);
  joystickMove(event);
};
joystick.onpointermove = joystickMove;
function releaseJoystick() {
  pointer = null;
  game?.setMove(0, 0);
  $("joystick-knob").style.transform = "";
}
joystick.onpointerup = releaseJoystick;
joystick.onpointercancel = releaseJoystick;
joystick.onlostpointercapture = releaseJoystick;

async function boot() {
  try {
    await document.fonts.ready;
    const { Game } = await import("./game");
    game = await Game.create($<HTMLCanvasElement>("world"), update);
    game.onPhase = onPhase;
    game.onEvent = toast;
    select(selected);
    document.body.dataset.phase = "lobby";
    $("start-label").textContent = "Start a run";
    $<HTMLButtonElement>("start").disabled = false;
    $("world").dataset.physics = "wasm";
    document.body.classList.add("ready");
    if (import.meta.env.DEV)
      (window as unknown as { __STRAY_GAME__: Game }).__STRAY_GAME__ = game;
  } catch (error) {
    $("start-label").textContent = "Game could not start";
    toast(
      "3D graphics could not start. Try a recent browser with hardware acceleration enabled.",
    );
    console.error(error);
  }
}
void boot();
