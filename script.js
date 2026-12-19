(() => {
  const CATEGORIES = {
    "side-hustles": {
      items: [
        "Cold Calling Businesses",
        "Drop Shipping",
        "Amazon FBA",
        "Freelance Graphic Design",
        "Uber / DoorDash",
        "Print on Demand",
        "Stock Photography",
        "Affiliate Marketing",
        "Flipping Thrifts",
        "Online Tutoring",
        "Crypto Trading",
        "YouTube Reviews",
        "Lawn Care Business",
        "Social Media Managing",
        "Handmade Etsy Shop",
        "Coloring Books",
        "AI Roblox Videos",
      ],
      showTitle: true,
      fixedWinner: null,
    },
    "expensive-items": {
      items: [
        "Private Jet",
        "Yacht",
        "Tesla Model S",
        "Penthouse Apartment",
        "Rolex Daytona",
        "Lamborghini Aventador",
        "Ferrari 488",
        "Luxury Watch Collection",
        "Island Villa",
        "Helicopter",
        "Diamond Necklace",
        "Superyacht",
        "BMW M4",
      ],
      showTitle: false,
      fixedWinner: "BMW M4",
    },
  };

  const ITEM_H = () =>
    parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue("--item-h")
    ) || 72;
  const VISIBLE = 5;
  const LOOPS = 6;

  const reel = document.getElementById("reel");
  const spinBtn = document.getElementById("spinBtn");
  const brand = document.getElementById("brand");
  const settings = document.getElementById("settings");
  const settingsTab = document.getElementById("settingsTab");
  const settingsPanel = document.getElementById("settingsPanel");
  const categorySelect = document.getElementById("categorySelect");
  const landingSelect = document.getElementById("landingSelect");
  const landingField = document.getElementById("landingField");
  const resultPopup = document.getElementById("resultPopup");
  const popupName = document.getElementById("popupName");
  const popupClose = document.getElementById("popupClose");

  let spinning = false;
  let audioCtx = null;
  let lastTickIndex = -1;
  let currentItems = CATEGORIES["side-hustles"].items;
  let currentWinner = "AI Roblox Videos";

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playTick(pitchBoost = 0) {
    const ctx = ensureAudio();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "square";
    osc.frequency.setValueAtTime(880 + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(420 + pitchBoost * 0.4, now + 0.045);

    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 4;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  }

  function playWin() {
    const ctx = ensureAudio();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + i * 0.12;

      osc.type = i === notes.length - 1 ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });

    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = "sine";
    shimmer.frequency.setValueAtTime(1400, now + 0.45);
    shimmer.frequency.exponentialRampToValueAtTime(2200, now + 1.1);
    shimmerGain.gain.setValueAtTime(0.0001, now + 0.45);
    shimmerGain.gain.exponentialRampToValueAtTime(0.12, now + 0.55);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    shimmer.start(now + 0.45);
    shimmer.stop(now + 1.2);
  }

  function getWinner() {
    const category = CATEGORIES[categorySelect.value];
    if (category.fixedWinner) return category.fixedWinner;
    return landingSelect.value;
  }

  function siteUrl(file) {
    const path = window.location.pathname;
    const dir = path.endsWith("/")
      ? path
      : /\.html?$/i.test(path)
        ? path.replace(/\/[^/]*$/, "/")
        : path + "/";
    return dir + file;
  }

  function applySettings() {
    if (categorySelect.value === "multi-spinner") {
      window.location.href = siteUrl("multi.html");
      return;
    }

    const category = CATEGORIES[categorySelect.value];
    currentItems = category.items;
    currentWinner = getWinner();

    brand.hidden = !category.showTitle;
    landingField.hidden = Boolean(category.fixedWinner);

    buildStrip();
    setReelY(centerOffsetForIndex(winnerIndexInLoop(0)), false);
  }

  function buildStrip() {
    const copies = LOOPS + 2;
    const frag = document.createDocumentFragment();

    for (let c = 0; c < copies; c++) {
      currentItems.forEach((label) => {
        const item = document.createElement("div");
        item.className = "reel-item";
        item.setAttribute("role", "listitem");
        item.textContent = label;
        if (label === currentWinner) item.classList.add("winner-item");
        frag.appendChild(item);
      });
    }

    reel.innerHTML = "";
    reel.appendChild(frag);
  }

  function centerOffsetForIndex(index) {
    const h = ITEM_H();
    const midSlot = Math.floor(VISIBLE / 2);
    return index * h - midSlot * h;
  }

  function winnerIndexInLoop(loopIndex) {
    return loopIndex * currentItems.length + currentItems.indexOf(currentWinner);
  }

  function setReelY(y, animate = false) {
    if (!animate) {
      reel.style.transition = "none";
    }
    reel.style.transform = `translate3d(0, ${-y}px, 0)`;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function spin() {
    if (spinning) return;
    spinning = true;
    ensureAudio();

    spinBtn.disabled = true;
    categorySelect.disabled = true;
    landingSelect.disabled = true;
    lastTickIndex = -1;
    currentWinner = getWinner();
    buildStrip();

    const h = ITEM_H();
    const startY = centerOffsetForIndex(winnerIndexInLoop(0));
    const endIndex = winnerIndexInLoop(LOOPS);
    const endY = centerOffsetForIndex(endIndex);

    setReelY(startY, false);
    void reel.offsetHeight;

    const duration = 5200 + Math.random() * 900;
    const distance = endY - startY;
    const startTime = performance.now();

    function frame(now) {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = easeOutCubic(t);
      const y = startY + distance * eased;

      setReelY(y, false);

      const centerIndex = Math.round(y / h + Math.floor(VISIBLE / 2));
      if (centerIndex !== lastTickIndex && t < 1) {
        lastTickIndex = centerIndex;
        const pitch = Math.min(400, (1 - t) * 280);
        playTick(pitch);
      }

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        setReelY(endY, false);
        finishSpin();
      }
    }

    requestAnimationFrame(frame);
  }

  function showResultPopup(name) {
    popupName.textContent = name;
    resultPopup.hidden = false;
  }

  function hideResultPopup() {
    resultPopup.hidden = true;
  }

  function finishSpin() {
    spinning = false;
    spinBtn.disabled = false;
    categorySelect.disabled = false;
    landingSelect.disabled = false;
    playWin();
    showResultPopup(currentWinner);
  }

  function toggleSettings() {
    const open = settings.classList.toggle("open");
    settingsPanel.hidden = !open;
    settingsTab.setAttribute("aria-expanded", String(open));
  }

  const requestedCategory = new URLSearchParams(window.location.search).get(
    "category"
  );
  if (requestedCategory && CATEGORIES[requestedCategory]) {
    categorySelect.value = requestedCategory;
  }

  applySettings();

  spinBtn.addEventListener("click", spin);
  popupClose.addEventListener("click", hideResultPopup);
  resultPopup.addEventListener("click", (event) => {
    if (event.target === resultPopup) hideResultPopup();
  });
  settingsTab.addEventListener("click", toggleSettings);
  categorySelect.addEventListener("change", () => {
    if (!spinning) applySettings();
  });
  landingSelect.addEventListener("change", () => {
    if (!spinning) applySettings();
  });

  window.addEventListener("resize", () => {
    if (spinning) return;
    setReelY(centerOffsetForIndex(winnerIndexInLoop(0)), false);
  });
})();
