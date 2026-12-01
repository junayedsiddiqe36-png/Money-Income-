/**
 * ============================================================================
 * CYN EARN — MULTI AD NETWORK ENGINE (ads.js)
 * ============================================================================
 * Supports:
 * 1. Monetag Rewarded Interstitial / Popup (Zone ID from config.js or Admin)
 * 2. Adsgram Rewarded Video / Interstitial (Block ID from config.js or Admin)
 * 3. Direct Link / Custom Sponsored Ad Modal with Anti-Skip Countdown Timer
 * ============================================================================
 */

(function () {
  const loadedMonetagZones = new Set();
  let adsgramScriptLoaded = false;

  function ensureMonetagSdk(zoneId) {
    return new Promise((resolve) => {
      if (!zoneId) return resolve(false);
      const fnName = "show_" + zoneId;
      if (typeof window[fnName] === "function") return resolve(true);

      if (loadedMonetagZones.has(zoneId)) {
        setTimeout(() => resolve(typeof window[fnName] === "function"), 1200);
        return;
      }

      loadedMonetagZones.add(zoneId);
      const s = document.createElement("script");
      s.src = "https://libtl.com/sdk.js";
      s.setAttribute("data-zone", String(zoneId));
      s.setAttribute("data-sdk", fnName);
      s.async = true;
      s.onload = () => setTimeout(() => resolve(typeof window[fnName] === "function"), 400);
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  function ensureAdsgramSdk() {
    return new Promise((resolve) => {
      if (window.Adsgram) return resolve(true);
      if (adsgramScriptLoaded) {
        setTimeout(() => resolve(Boolean(window.Adsgram)), 1000);
        return;
      }
      adsgramScriptLoaded = true;
      const s = document.createElement("script");
      s.src = "https://sad.adsgram.ai/js/sad.min.js";
      s.async = true;
      s.onload = () => resolve(Boolean(window.Adsgram));
      s.onerror = () => resolve(false);
      document.head.appendChild(s);
    });
  }

  async function showAd({ mode, settings, onProgressTick }) {
    const monetagZone = String((settings && settings.monetagZoneId) || "").trim();
    const adsgramBlock = String((settings && settings.adsgramBlockId) || "").trim();
    const durationSec = Math.max(3, Number((settings && settings.watchDurationSec) || 6));

    // Mode 'sponsored': Prefer Monetag first, then Adsgram, then Direct/Timer Ad
    if (mode === "sponsored" && monetagZone) {
      const ready = await ensureMonetagSdk(monetagZone);
      const fn = window["show_" + monetagZone];
      if (ready && typeof fn === "function") {
        await fn();
        return { provider: "monetag" };
      }
    }

    // Mode 'instant' (or fallback if Monetag not set): Try Adsgram first, then Monetag, then Direct Link
    if (adsgramBlock && (mode === "instant" || !monetagZone)) {
      const ready = await ensureAdsgramSdk();
      if (ready && window.Adsgram) {
        const AdController = window.Adsgram.init({ blockId: adsgramBlock });
        await AdController.show();
        return { provider: "adsgram" };
      }
    }

    if (mode === "instant" && monetagZone) {
      const ready = await ensureMonetagSdk(monetagZone);
      const fn = window["show_" + monetagZone];
      if (ready && typeof fn === "function") {
        await fn();
        return { provider: "monetag" };
      }
    }

    // Direct Link / Custom Sponsored Banner Timer Flow
    const directUrl = mode === "instant"
      ? (settings && settings.instantOfferDirectUrl) || ""
      : (settings && settings.sponsoredDirectUrl) || "";

    if (directUrl && directUrl.startsWith("http") && settings && settings.openDirectLinkOnWatch) {
      window.CynTelegram.openLinkSmart(directUrl);
    }

    await new Promise((resolve) => {
      let remaining = durationSec;
      if (onProgressTick) onProgressTick(remaining, durationSec);
      const timer = setInterval(() => {
        remaining -= 1;
        if (onProgressTick) onProgressTick(Math.max(0, remaining), durationSec);
        if (remaining <= 0) {
          clearInterval(timer);
          resolve();
        }
      }, 1000);
    });

    return { provider: "direct_timer" };
  }

  window.CynAds = {
    showAd
  };
})();
