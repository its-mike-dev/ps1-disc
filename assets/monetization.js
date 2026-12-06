(function () {
  "use strict";

  const PATRON_KEY = "ps1_disc_patron_v1";
  let cfg = null;
  let opts = { assetPrefix: "./assets/", gameName: "DISC-09", onOpen: null, onClose: null };
  let activeCoinId = "evm";
  let overlay = null;
  let openState = false;

  function safeStorageGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeStorageSet(key, val) {
    try { localStorage.setItem(key, val); } catch (e) { /* private mode */ }
  }

  function isPatron() {
    return safeStorageGet(PATRON_KEY) === "1";
  }

  function setPatron(val) {
    safeStorageSet(PATRON_KEY, val ? "1" : "0");
    updatePatronBadges();
  }

  function updatePatronBadges() {
    const patron = isPatron();
    document.querySelectorAll("[data-patron-badge]").forEach(function (el) {
      el.textContent = patron ? "[PATRON DISC]" : "";
      el.style.display = patron ? "inline" : "none";
    });
    document.querySelectorAll("[data-patron-status]").forEach(function (statusEl) {
      statusEl.textContent = patron
        ? "Memory Card: PATRON SEAL ACTIVE (thank you for keeping DISC-09 alive)."
        : "Optional: if you sent a tip, mark your Memory Card as Patron.";
    });
    document.querySelectorAll("[data-patron-btn]").forEach(function (btnEl) {
      btnEl.textContent = patron ? "Patron Seal: ACTIVE" : "I dropped a coin (mark Memory Card)";
    });
  }

  function track(eventPath, title) {
    try {
      const gc = window.goatcounter;
      if (gc && typeof gc.count === "function") {
        gc.count({ path: String(eventPath), title: title || String(eventPath), event: true });
      }
    } catch (e) { /* analytics must never break the page */ }
  }

  function injectAnalytics() {
    const a = (cfg && cfg.analytics) || {};
    const gcCode = typeof a.goatcounterCode === "string" ? a.goatcounterCode.trim() : "";
    if (/^[a-z0-9-]+$/i.test(gcCode) && !document.getElementById("ps1-goatcounter")) {
      const s = document.createElement("script");
      s.id = "ps1-goatcounter";
      s.async = true;
      s.src = "https://gc.zgo.at/count.js";
      s.setAttribute("data-goatcounter", "https://" + gcCode + ".goatcounter.com/count");
      document.head.appendChild(s);
    }
    const cfToken = typeof a.cloudflareToken === "string" ? a.cloudflareToken.trim() : "";
    if (cfToken && !document.getElementById("ps1-cfbeacon")) {
      const s = document.createElement("script");
      s.id = "ps1-cfbeacon";
      s.defer = true;
      s.src = "https://static.cloudflareinsights.com/beacon.min.js";
      s.setAttribute("data-cf-beacon", JSON.stringify({ token: cfToken }));
      document.head.appendChild(s);
    }
  }

  function copyText(text, btn) {
    function done() {
      if (!btn) return;
      const old = btn.textContent;
      btn.textContent = "COPIED";
      setTimeout(function () { btn.textContent = old; }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
    done();
  }

  function injectStyles() {
    if (document.getElementById("ps1-support-css")) return;
    const style = document.createElement("style");
    style.id = "ps1-support-css";
    style.textContent = [
      "#ps1-support-backdrop {",
      "  position:fixed; inset:0; background:rgba(0,0,0,0.58); z-index:9999;",
      "  display:none; align-items:center; justify-content:center; padding:10px;",
      "}",
      "#ps1-support-backdrop.open { display:flex; }",
      ".ps1-win {",
      "  background:#c0c0c0; color:#000; border:3px outset #fff; width:min(540px, 96vw);",
      "  max-height:92vh; overflow-y:auto; font-family:'Times New Roman', Times, serif; font-size:14px;",
      "  box-shadow:4px 4px 0 #000;",
      "}",
      ".ps1-titlebar {",
      "  background:#000080; color:#fff; padding:3px 6px; font-weight:bold;",
      "  display:flex; justify-content:space-between; align-items:center; font-family:Tahoma, Arial, sans-serif; font-size:13px;",
      "}",
      ".ps1-titlebar button {",
      "  background:#c0c0c0; color:#000; border:2px outset #fff; font-weight:bold;",
      "  padding:0 6px; cursor:pointer; font-family:'Courier New', monospace; font-size:12px;",
      "}",
      ".ps1-body { padding:10px; }",
      ".ps1-tabs { margin:6px 0; display:flex; flex-wrap:wrap; gap:4px; }",
      ".ps1-tab {",
      "  background:#d4d0c8; color:#000; border:2px outset #fff; padding:3px 10px;",
      "  cursor:pointer; font-family:'Times New Roman', serif; font-size:14px;",
      "}",
      ".ps1-tab.active { background:#fff; border-style:inset; font-weight:bold; }",
      ".ps1-coin-box {",
      "  background:#d4d0c8; border:2px inset #fff; padding:8px;",
      "  display:flex; flex-wrap:wrap; gap:10px; align-items:center;",
      "}",
      ".ps1-qr-wrap {",
      "  background:#fff; border:2px inset #888; padding:4px; flex:0 0 auto;",
      "}",
      ".ps1-qr-wrap img { display:block; width:140px; height:140px; image-rendering:pixelated; }",
      ".ps1-coin-meta { flex:1 1 220px; min-width:200px; }",
      ".ps1-addr {",
      "  width:100%; box-sizing:border-box; font-family:'Courier New', monospace; font-size:12px;",
      "  background:#fff; border:2px inset #aaa; padding:3px 4px; margin:4px 0;",
      "}",
      ".ps1-btn {",
      "  background:#d4d0c8; color:#000; border:2px outset #fff; padding:2px 8px;",
      "  cursor:pointer; font-family:'Times New Roman', serif; font-size:13px; margin-right:4px;",
      "}",
      ".ps1-btn:active { border-style:inset; }",
      ".ps1-ext-list { margin:6px 0; padding-left:18px; }",
      ".ps1-patron-bar {",
      "  margin-top:8px; padding:6px; background:#d4d0c8; border:2px inset #fff; font-size:13px;",
      "}",
      ".ps1-inline-support {",
      "  background:#d4d0c8; border:2px ridge #fff; padding:8px; margin:8px 0;",
      "}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function activeExternalLinks() {
    if (!cfg || !Array.isArray(cfg.externalLinks)) return [];
    return cfg.externalLinks.filter(function (x) {
      return typeof x.url === "string" && /^https?:\/\//i.test(x.url.trim());
    });
  }

  function renderCoinDetail(box, coin) {
    box.replaceChildren();
    const qrWrap = document.createElement("div");
    qrWrap.className = "ps1-qr-wrap";
    const img = document.createElement("img");
    img.src = opts.assetPrefix + coin.qrFile;
    img.alt = coin.label + " donation QR code";
    qrWrap.appendChild(img);

    const meta = document.createElement("div");
    meta.className = "ps1-coin-meta";

    const title = document.createElement("div");
    const b = document.createElement("b");
    b.textContent = coin.label + " (" + coin.ticker + ")";
    title.appendChild(b);
    meta.appendChild(title);

    const net = document.createElement("div");
    net.style.fontSize = "12px";
    net.style.color = "#333";
    net.textContent = "Networks: " + coin.networks;
    meta.appendChild(net);

    const input = document.createElement("input");
    input.type = "text";
    input.readOnly = true;
    input.className = "ps1-addr";
    input.value = coin.address;
    input.addEventListener("focus", function () { input.select(); });
    meta.appendChild(input);

    const actions = document.createElement("div");
    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "ps1-btn";
    copyBtn.textContent = "Copy address";
    copyBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      copyText(coin.address, copyBtn);
      track("support/copy-" + coin.id, "Copy " + coin.label + " address");
    });
    actions.appendChild(copyBtn);

    if (coin.uri) {
      const link = document.createElement("a");
      link.href = coin.uri;
      link.textContent = "Open wallet app";
      link.style.marginLeft = "6px";
      link.addEventListener("click", function () {
        track("support/uri-" + coin.id, "Open " + coin.label + " wallet");
      });
      actions.appendChild(link);
    }
    meta.appendChild(actions);

    box.appendChild(qrWrap);
    box.appendChild(meta);
  }

  function buildSupportBody(reasonText) {
    const body = document.createElement("div");
    body.className = "ps1-body";

    const intro = document.createElement("p");
    intro.style.margin = "0 0 6px";
    intro.textContent = reasonText || cfg.tagline;
    body.appendChild(intro);

    const ext = activeExternalLinks();
    if (ext.length) {
      const h = document.createElement("b");
      h.textContent = "Direct Support Links:";
      body.appendChild(h);
      const ul = document.createElement("ul");
      ul.className = "ps1-ext-list";
      ext.forEach(function (item) {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = item.url.trim();
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = item.label;
        a.addEventListener("click", function () {
          track("support/ext-" + item.id, "Donate via " + item.label);
        });
        li.appendChild(a);
        if (item.note) {
          li.appendChild(document.createTextNode(" — " + item.note));
        }
        ul.appendChild(li);
      });
      body.appendChild(ul);
    }

    const ch = document.createElement("b");
    ch.textContent = "Crypto Tip Jar (0% platform cut):";
    body.appendChild(ch);

    const tabs = document.createElement("div");
    tabs.className = "ps1-tabs";
    const coinBox = document.createElement("div");
    coinBox.className = "ps1-coin-box";

    function selectCoin(id) {
      activeCoinId = id;
      const coin = cfg.crypto.find(function (c) { return c.id === id; }) || cfg.crypto[0];
      tabs.querySelectorAll("button").forEach(function (btn) {
        btn.classList.toggle("active", btn.dataset.coin === coin.id);
      });
      renderCoinDetail(coinBox, coin);
    }

    cfg.crypto.forEach(function (c) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ps1-tab";
      btn.dataset.coin = c.id;
      btn.textContent = c.label + " (" + c.ticker.split(" ")[0] + ")";
      btn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        selectCoin(c.id);
      });
      tabs.appendChild(btn);
    });

    body.appendChild(tabs);
    body.appendChild(coinBox);
    selectCoin(activeCoinId);

    const patronBar = document.createElement("div");
    patronBar.className = "ps1-patron-bar";
    const pStatus = document.createElement("div");
    pStatus.setAttribute("data-patron-status", "1");
    patronBar.appendChild(pStatus);

    const pBtn = document.createElement("button");
    pBtn.type = "button";
    pBtn.setAttribute("data-patron-btn", "1");
    pBtn.className = "ps1-btn";
    pBtn.style.marginTop = "4px";
    pBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      setPatron(!isPatron());
      if (isPatron()) track("support/patron", "Patron seal activated");
    });
    patronBar.appendChild(pBtn);
    body.appendChild(patronBar);

    return body;
  }

  function ensureModal() {
    if (overlay) return;
    overlay = document.createElement("div");
    overlay.id = "ps1-support-backdrop";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Support DISC-09");

    const win = document.createElement("div");
    win.className = "ps1-win";
    win.addEventListener("click", function (ev) { ev.stopPropagation(); });

    const bar = document.createElement("div");
    bar.className = "ps1-titlebar";
    const title = document.createElement("span");
    title.id = "ps1-modal-title";
    title.textContent = "INSERT COIN // SUPPORT " + (opts.gameName || "DISC-09");
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "X";
    closeBtn.title = "Close (Esc)";
    closeBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      close();
    });
    bar.appendChild(title);
    bar.appendChild(closeBtn);

    const bodySlot = document.createElement("div");
    bodySlot.id = "ps1-modal-body-slot";

    win.appendChild(bar);
    win.appendChild(bodySlot);
    overlay.appendChild(win);

    overlay.addEventListener("click", function () { close(); });
    document.body.appendChild(overlay);

    window.addEventListener("keydown", function (ev) {
      if (openState && ev.code === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        close();
      }
    }, true);
  }

  function open(reasonText) {
    ensureModal();
    const slot = document.getElementById("ps1-modal-body-slot");
    slot.replaceChildren(buildSupportBody(reasonText));
    overlay.classList.add("open");
    openState = true;
    track("support/open", "Support modal open");
    updatePatronBadges();
    if (typeof opts.onOpen === "function") opts.onOpen();
  }

  function close() {
    if (!overlay || !openState) return;
    overlay.classList.remove("open");
    openState = false;
    if (typeof opts.onClose === "function") opts.onClose();
  }

  function renderInlineCard(container) {
    if (!container || !cfg) return;
    container.replaceChildren();
    const wrap = document.createElement("div");
    wrap.className = "ps1-inline-support";
    wrap.appendChild(buildSupportBody(cfg.tagline));
    container.appendChild(wrap);
    updatePatronBadges();
  }

  function init(userOpts) {
    cfg = window.PS1_SUPPORT_CONFIG;
    if (!cfg) return;
    opts = Object.assign({}, opts, userOpts || {});
    injectStyles();
    injectAnalytics();
    document.querySelectorAll("[data-open-support]").forEach(function (el) {
      el.addEventListener("click", function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        open(el.dataset.supportReason || null);
      });
    });
    updatePatronBadges();
  }

  window.PS1Support = {
    init: init,
    open: open,
    close: close,
    isOpen: function () { return openState; },
    isPatron: isPatron,
    renderInlineCard: renderInlineCard,
    track: track
  };
})();
