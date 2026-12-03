"use strict";

const pets = {
  lituan: {
    name: "栗团",
    caption: "摸摸头，就会开心。",
    action: "摸摸头",
    size: [103, 82],
    idle: [[1, 110], [2, 140], [0, 80]],
    greeting: [[3, 105], [4, 170], [5, 190], [6, 175], [3, 125]],
    hint: "点点栗团，或点击「摸摸头」。",
    target: "抚摸栗团"
  },
  xiaozhen: {
    name: "小榛",
    caption: "酷酷的脸，藏不住的尾巴。",
    action: "看过来",
    size: [112, 54],
    idle: [[1, 100], [2, 570], [1, 100]],
    greeting: [[1, 100], [2, 790], [1, 120]],
    hint: "点桌面任意位置扔球，看小榛追过去。",
    target: "给小榛扔球"
  },
  coral: {
    name: "珊瑚红猫",
    caption: "面无表情，爪子很忙。",
    action: "敲两下",
    size: [460, 435],
    idle: [[3, 125]],
    greeting: [[1, 100], [0, 92], [2, 100], [0, 85], [1, 105]],
    hint: "在输入框里打字，它会跟着节奏敲爪。",
    target: "让珊瑚红猫敲一下"
  }
};

const asset = (pet, demo = false) => "assets/" + pet + (demo ? "-demo" : "") + ".webp";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const sheetCache = new Map();

function loadSheet(pet) {
  if (!sheetCache.has(pet)) {
    const promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = asset(pet, true);
    });
    sheetCache.set(pet, promise);
    promise.catch(() => sheetCache.delete(pet));
  }
  return sheetCache.get(pet);
}

class Sprite {
  constructor(wrapper, initialPet) {
    this.wrapper = wrapper;
    this.poster = wrapper.querySelector("img");
    this.canvas = wrapper.querySelector("canvas");
    this.context = this.canvas.getContext("2d");
    this.run = 0;
    this.select(initialPet);
  }

  select(pet) {
    this.stop();
    this.pet = pet;
    const [width, height] = pets[pet].size;
    this.poster.width = width;
    this.poster.height = height;
    this.poster.src = asset(pet);
    this.canvas.width = width;
    this.canvas.height = height;
    this.wrapper.style.aspectRatio = width + " / " + height;
  }

  stop() {
    this.run++;
    clearTimeout(this.timer);
    this.canvas.hidden = true;
    this.poster.hidden = false;
  }

  async play(frames, held = 0) {
    const serial = ++this.run;
    clearTimeout(this.timer);
    const pet = this.pet;
    let sheet;
    try {
      sheet = await loadSheet(pet);
    } catch {
      if (serial === this.run) this.stop();
      return;
    }
    if (serial !== this.run || !this.context) return;
    const sequence = reducedMotion.matches ? [[frames[0][0], Math.min(held || 210, 650)]] : frames;
    const [w, h] = pets[pet].size;
    const draw = (at) => {
      if (serial !== this.run) return;
      if (at === sequence.length) {
        this.stop();
        return;
      }
      const [frame, duration] = sequence[at];
      this.context.clearRect(0, 0, w, h);
      this.context.drawImage(sheet, frame * w, 0, w, h, 0, 0, w, h);
      this.poster.hidden = true;
      this.canvas.hidden = false;
      this.timer = setTimeout(draw, duration, at + 1);
    };
    draw(0);
  }
}

const hero = document.querySelector(".hero-scene");
const heroSprite = new Sprite(document.querySelector("#hero-actor"), "coral");
const heroPicks = Array.from(document.querySelectorAll("[data-hero]"));
const heroAction = document.querySelector("#hero-action");

function pressed(buttons, field, pet) {
  for (const button of buttons) button.setAttribute("aria-pressed", String(button.dataset[field] === pet));
}

for (const button of heroPicks) {
  button.addEventListener("click", () => {
    const pet = button.dataset.hero;
    if (heroSprite.pet === pet) return;
    hero.dataset.pet = pet;
    heroSprite.select(pet);
    pressed(heroPicks, "hero", pet);
    document.querySelector("#cover-label").textContent = pets[pet].name;
    document.querySelector("#cover-caption").textContent = pets[pet].caption;
    heroAction.firstChild.nodeValue = pets[pet].action + " ";
    heroSprite.wrapper.classList.remove("enter");
    requestAnimationFrame(() => heroSprite.wrapper.classList.add("enter"));
    void heroSprite.play(pets[pet].greeting);
  });
}
heroAction.addEventListener("click", () => void heroSprite.play(pets[heroSprite.pet].greeting));

let heroVisible = false;
if ("IntersectionObserver" in window) {
  let firstLook = true;
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    if (!heroVisible || !firstLook) return;
    firstLook = false;
    if (!reducedMotion.matches) {
      setTimeout(() => {
        if (heroVisible && !document.hidden && heroSprite.pet === "coral" && heroSprite.canvas.hidden) {
          void heroSprite.play(pets.coral.greeting);
        }
      }, 750);
    }
  }, { threshold: .25 }).observe(hero);
}
setInterval(() => {
  if (heroVisible && !document.hidden && !reducedMotion.matches && heroSprite.canvas.hidden) {
    void heroSprite.play(pets[heroSprite.pet].idle);
  }
}, 4800);

hero.addEventListener("pointermove", (event) => {
  if (reducedMotion.matches || event.pointerType !== "mouse") return;
  const rect = hero.getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  hero.style.setProperty("--actor-x", (x - .5) * 15 + "px");
  hero.style.setProperty("--actor-y", (y - .5) * 10 + "px");
  hero.style.setProperty("--light-x", x * 100 + "%");
  hero.style.setProperty("--light-y", y * 100 + "%");
});
hero.addEventListener("pointerleave", () => {
  for (const property of ["--actor-x", "--actor-y", "--light-x", "--light-y"]) hero.style.removeProperty(property);
});

const desk = document.querySelector("#demo-desk");
const demoSprite = new Sprite(document.querySelector("#demo-actor"), "lituan");
const demoPicks = Array.from(document.querySelectorAll("[data-play]"));
const demoControls = Array.from(document.querySelectorAll("[data-controls]"));
const target = document.querySelector("#demo-target");
const hint = document.querySelector("#demo-hint");
const ball = document.querySelector("#ball");
const field = document.querySelector("#type-field");
let petPosition = [50, 53];
let ballTimer;
let typingDemo = [];
let lastPaw = 0;
let nextPaw = 1;

function cancelTypingDemo() {
  typingDemo.forEach(clearTimeout);
  typingDemo = [];
}

function demoSelect(pet) {
  if (demoSprite.pet === pet) return;
  cancelTypingDemo();
  clearTimeout(ballTimer);
  ball.hidden = true;
  field.value = "";
  demoSprite.select(pet);
  desk.dataset.pet = pet;
  pressed(demoPicks, "play", pet);
  for (const group of demoControls) group.hidden = group.dataset.controls !== pet;
  document.querySelector("#type-area").hidden = pet !== "coral";
  document.querySelector("#demo-name").textContent = pets[pet].name;
  target.setAttribute("aria-label", pets[pet].target);
  for (const property of ["--pet-left", "--pet-top", "--travel-time", "--facing"]) desk.style.removeProperty(property);
  petPosition = [50, 53];
  hint.textContent = pets[pet].hint;
}

for (const button of demoPicks) button.addEventListener("click", () => demoSelect(button.dataset.play));
for (const link of document.querySelectorAll("[data-try]")) {
  link.addEventListener("click", () => demoSelect(link.dataset.try));
}

function petLituan() {
  if (demoSprite.pet !== "lituan") return;
  void demoSprite.play(pets.lituan.greeting);
  hint.textContent = "栗团开心地眯了眯眼。";
}
document.querySelector("#pet-lituan").addEventListener("click", petLituan);

function throwBall(x, y) {
  if (demoSprite.pet !== "xiaozhen") return;
  const width = desk.clientWidth;
  const height = desk.clientHeight;
  const margin = (target.offsetWidth / (2 * width)) * 100 + 4;
  const dest = [Math.max(margin, Math.min(100 - margin, x)), Math.max(20, Math.min(80, y))];
  const distance = Math.hypot((dest[0] - petPosition[0]) * width, (dest[1] - petPosition[1]) * height) / 100;
  const duration = reducedMotion.matches ? 70 : Math.min(950, Math.max(360, distance * 4.4));
  const direction = dest[0] < petPosition[0] ? -1 : 1;
  ball.style.left = dest[0] + "%";
  ball.style.top = dest[1] + "%";
  ball.hidden = false;
  desk.style.setProperty("--travel-time", duration + "ms");
  desk.style.setProperty("--pet-left", (dest[0] - 2 * direction) + "%");
  desk.style.setProperty("--pet-top", dest[1] + "%");
  desk.style.setProperty("--facing", String(-direction));
  petPosition = [dest[0] - 2 * direction, dest[1]];
  const steps = Math.max(4, Math.floor(duration / 85));
  void demoSprite.play(Array.from({ length: steps }, (_, i) => [3 + (i % 4), duration / steps]), duration);
  hint.textContent = "小榛追着球跑过去了。";
  clearTimeout(ballTimer);
  ballTimer = setTimeout(() => {
    ball.hidden = true;
    hint.textContent = "追到了。再扔一次？";
    void demoSprite.play(pets.xiaozhen.greeting);
  }, duration + 125);
}

function tossFromButton() {
  throwBall(petPosition[0] < 57 ? 79 : 22, petPosition[1] > 53 ? 34 : 68);
}
document.querySelector("#throw-ball").addEventListener("click", tossFromButton);
desk.addEventListener("click", (event) => {
  if (demoSprite.pet !== "xiaozhen" || event.target.closest("button")) return;
  const rect = desk.getBoundingClientRect();
  throwBall((event.clientX - rect.left) * 100 / rect.width, (event.clientY - rect.top) * 100 / rect.height);
});

function tapPaw() {
  if (demoSprite.pet !== "coral") return;
  const now = performance.now();
  if (now - lastPaw < 165) return;
  lastPaw = now;
  const frame = nextPaw;
  nextPaw = nextPaw === 1 ? 2 : 1;
  void demoSprite.play([[frame, 76], [frame === 1 ? 5 : 6, 48], [0, 26]]);
}

target.addEventListener("click", () => {
  if (demoSprite.pet === "lituan") petLituan();
  else if (demoSprite.pet === "xiaozhen") tossFromButton();
  else tapPaw();
});

field.addEventListener("keydown", (event) => {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
  if (["Tab", "Shift", "Control", "Alt", "Meta", "Escape", "CapsLock"].includes(event.key)) return;
  cancelTypingDemo();
  tapPaw();
});
field.addEventListener("blur", () => { field.value = ""; });
document.querySelector("#typing-demo").addEventListener("click", () => {
  cancelTypingDemo();
  hint.textContent = "珊瑚红猫开始敲爪，你也可以在输入框里试试。";
  typingDemo = [0, 300, 605, 780, 955].map((delay) => setTimeout(tapPaw, delay));
});

async function checkRelease() {
  const repository = "MichaelHong/desktop-pet-hub";
  try {
    const response = await fetch("https://api.github.com/repos/" + repository + "/releases/latest", {
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!response.ok) return;
    const release = await response.json();
    if (release.draft || release.prerelease || !Array.isArray(release.assets) ||
        typeof release.tag_name !== "string") return;
    const version = release.tag_name.replace(/^v/, "");
    if (!/^\d+\.\d+\.\d+$/.test(version)) return;
    for (const [platform, suffix, label] of [
      ["windows", "Windows-x64.exe", "Windows"],
      ["macos", "macOS-universal.zip", "macOS"],
    ]) {
      const asset = release.assets.find(item => item.name === "DesktopPetHub-" + version + "-" + suffix &&
        item.browser_download_url === "https://github.com/" + repository + "/releases/download/" + release.tag_name + "/" + item.name);
      if (!asset) continue;
      const panel = document.querySelector('[data-platform="' + platform + '"]');
      const status = panel.querySelector(".release-state");
      status.classList.add("ready");
      status.lastChild.textContent = " " + release.tag_name + " 已发布";
      const link = panel.querySelector("a");
      link.href = asset.browser_download_url;
      link.firstChild.nodeValue = "下载 " + label + " 版 ";
    }
  } catch {
    // The release page link still works if the GitHub API is unavailable.
  }
}
void checkRelease();
