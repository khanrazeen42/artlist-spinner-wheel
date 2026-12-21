(() => {
  const SPINNERS = [
    {
      id: "objective",
      items: [
        "Buying your dad a...",
        "Buying your sister a...",
        "Buying your brother a...",
        "Donating a...",
        "Buying yourself a...",
        "Buying your grandma a...",
        "Buying your best friend a...",
        "BUY MOM A...",
      ],
      winner: "BUY MOM A...",
    },
    {
      id: "item",
      items: [
        "Porsche 911",
        "Mercedes G-Wagon",
        "Rolls Royce Ghost",
        "Lamborghini Huracan",
        "Ferrari Roma",
        "Tesla Model X",
        "Aston Martin DB11",
        "McLaren 720S",
        "BMW M4",
      ],
      winner: "BMW M4",
    },
    {
      id: "start",
      items: [
        "-$11,342 in debt",
        "$9,128 to start off",
        "$55.12 to start off",
        "-$800 in debt",
        "$1,204.50 to start off",
        "-$3,450 in debt",
        "$420 to start off",
        "-$67.89 in debt",
        "$28.19",
      ],
      winner: "$28.19",
    },
    {
      id: "duration",
      items: [
        "1 year",
        "2 months",
        "3 weeks",
        "24 hours",
        "7 days",
        "90 days",
        "6 months",
        "14 days",
        "30 days",
      ],
      winner: "30 days",
    },
    {
      id: "payment",
      items: [
        "Equity",
        "Crypto",
        "Stock options",
        "Wire transfer",
        "Check",
        "Gift card",
        "Venmo",
        "PayPal",
        "Cash",
      ],
      winner: "Cash",
    },
  ];

  const LOOPS = 2;

  const stack = document.getElementById("multiStack");
  const spinBtn = document.getElementById("spinBtn");
  const settings = document.getElementById("settings");
  const settingsTab = document.getElementById("settingsTab");
  const settingsPanel = document.getElementById("settingsPanel");
  const categorySelect = document.getElementById("categorySelect");

  let spinning = false;
  let audioCtx = null;
  const reelEls = [];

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

  function playDing() {
    const ctx = ensureAudio();
    const now = ctx.currentTime;
    const notes = [
      { freq: 784, start: 0, dur: 0.11, vol: 0.2 },
      { freq: 1174.66, start: 0.09, dur: 0.22, vol: 0.24 },
    ];

    notes.forEach(({ freq, start, dur, vol }) => {
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overtoneGain = ctx.createGain();
      const t = now + start;

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);

      overtone.type = "sine";
      overtone.frequency.setValueAtTime(freq * 2, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      overtoneGain.gain.setValueAtTime(0.0001, t);
      overtoneGain.gain.exponentialRampToValueAtTime(vol * 0.22, t + 0.008);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.7);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      gain.connect(ctx.destination);
      overtoneGain.connect(ctx.destination);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + dur + 0.02);
      overtone.stop(t + dur + 0.02);
    });
  }

  function itemHeight(reel) {
    const item = reel.querySelector(".reel-item");
    return item ? item.getBoundingClientRect().height : 40;
  }

  function windowHeight(reel) {
    return reel.parentElement.getBoundingClientRect().height;
  }

  function centerOffsetForIndex(reel, index) {
    const h = itemHeight(reel);
    return index * h - (windowHeight(reel) - h) / 2;
  }

  function centerIndexFromY(reel, y) {
    const h = itemHeight(reel);
    const peek = (windowHeight(reel) - h) / 2;
    return Math.round((y + peek) / h);
  }

  function winnerIndexInLoop(spinner, loopIndex) {
    return loopIndex * spinner.items.length + spinner.items.indexOf(spinner.winner);
  }

  function setReelY(reel, y) {
    reel.style.transition = "none";
    reel.style.transform = `translate3d(0, ${-y}px, 0)`;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function buildStrip(spinner, reel) {
    const copies = LOOPS + 2;
    const frag = document.createDocumentFragment();

    for (let c = 0; c < copies; c++) {
      spinner.items.forEach((label) => {
        const item = document.createElement("div");
        item.className = "reel-item";
        item.setAttribute("role", "listitem");
        item.textContent = label;
        if (label === spinner.winner) item.classList.add("winner-item");
        frag.appendChild(item);
      });
    }

    reel.innerHTML = "";
    reel.appendChild(frag);
  }

  function buildStack() {
    stack.innerHTML = "";
    reelEls.length = 0;

    SPINNERS.forEach((spinner, index) => {
      const windowEl = document.createElement("div");
      windowEl.className =
        index === 0
          ? "reel-window reel-window-primary is-revealed"
          : "reel-window is-pending";

      const fadeTop = document.createElement("div");
      fadeTop.className = "reel-fade reel-fade-top";
      fadeTop.setAttribute("aria-hidden", "true");

      const fadeBottom = document.createElement("div");
      fadeBottom.className = "reel-fade reel-fade-bottom";
      fadeBottom.setAttribute("aria-hidden", "true");

      const reel = document.createElement("div");
      reel.className = "reel";
      reel.setAttribute("role", "list");
      reel.dataset.spinnerId = spinner.id;

      windowEl.append(fadeTop, fadeBottom, reel);
      stack.appendChild(windowEl);
      reelEls.push(reel);

      buildStrip(spinner, reel);
      setReelY(reel, centerOffsetForIndex(reel, winnerIndexInLoop(spinner, 0)));
    });
  }

  function resetReels() {
    reelEls.forEach((reel, i) => {
      const windowEl = reel.parentElement;
      if (i === 0) {
        windowEl.classList.remove("is-pending");
        windowEl.classList.add("is-revealed");
      } else {
        windowEl.classList.add("is-pending");
        windowEl.classList.remove("is-revealed");
      }
      setReelY(reel, centerOffsetForIndex(reel, winnerIndexInLoop(SPINNERS[i], 0)));
    });
  }

  function revealReel(reel) {
    const windowEl = reel.parentElement;
    windowEl.classList.remove("is-pending");
    windowEl.classList.add("is-revealed");
  }

  function spinOne(spinner, reel) {
    return new Promise((resolve) => {
      let lastTickIndex = -1;

      revealReel(reel);
      void reel.offsetHeight;

      const startY = centerOffsetForIndex(reel, winnerIndexInLoop(spinner, 0));
      const endY = centerOffsetForIndex(reel, winnerIndexInLoop(spinner, LOOPS));

      setReelY(reel, startY);
      void reel.offsetHeight;

      const duration = 1900 + Math.random() * 350;
      const distance = endY - startY;
      const startTime = performance.now();

      function frame(now) {
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        const eased = easeOutCubic(t);
        const y = startY + distance * eased;

        setReelY(reel, y);

        const centerIndex = centerIndexFromY(reel, y);
        if (centerIndex !== lastTickIndex && t < 1) {
          lastTickIndex = centerIndex;
          const pitch = Math.min(400, (1 - t) * 280);
          playTick(pitch);
        }

        if (t < 1) {
          requestAnimationFrame(frame);
        } else {
          setReelY(reel, endY);
          playDing();
          resolve();
        }
      }

      requestAnimationFrame(frame);
    });
  }

  async function spinAll() {
    if (spinning) return;
    spinning = true;
    ensureAudio();
    spinBtn.disabled = true;
    categorySelect.disabled = true;
    resetReels();

    for (let i = 0; i < SPINNERS.length; i++) {
      await spinOne(SPINNERS[i], reelEls[i]);
    }

    spinning = false;
    spinBtn.disabled = false;
    categorySelect.disabled = false;
  }

  function toggleSettings() {
    const open = settings.classList.toggle("open");
    settingsPanel.hidden = !open;
    settingsTab.setAttribute("aria-expanded", String(open));
  }

  function handleCategoryChange() {
    const value = categorySelect.value;
    if (value === "multi-spinner" || spinning) {
      categorySelect.value = "multi-spinner";
      return;
    }
    const path = window.location.pathname;
    const dir = path.endsWith("/")
      ? path
      : /\.html?$/i.test(path)
        ? path.replace(/\/[^/]*$/, "/")
        : path + "/";
    window.location.href = `${dir}index.html?category=${encodeURIComponent(value)}`;
  }

  buildStack();

  spinBtn.addEventListener("click", spinAll);
  settingsTab.addEventListener("click", toggleSettings);
  categorySelect.addEventListener("change", handleCategoryChange);

  window.addEventListener("resize", () => {
    if (spinning) return;
    SPINNERS.forEach((spinner, i) => {
      setReelY(
        reelEls[i],
        centerOffsetForIndex(reelEls[i], winnerIndexInLoop(spinner, 0))
      );
    });
  });
})();
