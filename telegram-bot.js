/**
 * ============================================================================
 * CYN EARN — TELEGRAM WEBAPP + BOT API INTEGRATION (telegram-bot.js)
 * ============================================================================
 * GitHub Pages থেকে সরাসরি CORS-safe পদ্ধতিতে (URLSearchParams POST) কাজ করে:
 * ১. নতুন ইউজার জয়েন করলে বটে অটোমেটিক Welcome / Start মেসেজ পাঠায়
 * ২. টেলিগ্রাম চ্যানেল/গ্রুপ জয়েন টাস্ক রিয়েলটাইমে getChatMember দিয়ে যাচাই করে
 * ৩. উইথড্র করলে ইউজারের চ্যাটে এবং এডমিনের চ্যাটে সাথে সাথে মেসেজ পাঠায়
 * ============================================================================
 */

(function () {
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

  function initWebAppTheme() {
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      if (tg.setHeaderColor) tg.setHeaderColor("#070e0e");
      if (tg.setBackgroundColor) tg.setBackgroundColor("#070e0e");
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
    } catch (e) {
      console.warn("Telegram WebApp init warning:", e);
    }
  }

  function getActiveBotToken(settings) {
    const cfgToken = window.APP_CONFIG && window.APP_CONFIG.TELEGRAM && window.APP_CONFIG.TELEGRAM.BOT_TOKEN;
    if (cfgToken && !cfgToken.includes("YOUR_TELEGRAM_BOT_TOKEN") && cfgToken.includes(":")) {
      return cfgToken.trim();
    }
    if (settings && settings.botToken && !settings.botToken.includes("YOUR_TELEGRAM") && settings.botToken.includes(":")) {
      return settings.botToken.trim();
    }
    return "";
  }

  function getTelegramUserAndRef() {
    const urlParams = new URLSearchParams(window.location.search);
    const urlRef = urlParams.get("startapp") || urlParams.get("tgWebAppStartParam") || urlParams.get("ref") || "";

    if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.id) {
      const u = tg.initDataUnsafe.user;
      const startParam = tg.initDataUnsafe.start_param || urlRef || "";
      return {
        isRealTelegram: true,
        user: {
          id: String(u.id),
          first_name: u.first_name || "User",
          last_name: u.last_name || "",
          username: u.username || "",
          photo_url: u.photo_url || ""
        },
        startParam: String(startParam)
      };
    }

    // Browser Preview / Demo User (Matches Screenshot Profile)
    let savedDemoUid = sessionStorage.getItem("cynearn_preview_uid");
    if (urlParams.get("demo_uid")) {
      savedDemoUid = urlParams.get("demo_uid");
      sessionStorage.setItem("cynearn_preview_uid", savedDemoUid);
    }
    const uid = savedDemoUid || "7180835255";
    return {
      isRealTelegram: false,
      user: {
        id: uid,
        first_name: uid === "7180835255" ? "JUNAYED" : "User_" + uid.slice(-4),
        last_name: "",
        username: uid === "7180835255" ? "junayeds35" : "user_" + uid.slice(-4),
        photo_url: ""
      },
      startParam: String(urlRef)
    };
  }

  function buildReferralLink(uid, settings) {
    const cfgTg = (window.APP_CONFIG && window.APP_CONFIG.TELEGRAM) || {};
    const botUsername = ((settings && settings.botUsername) || cfgTg.BOT_USERNAME || "cynearnbot").replace(/^@/, "").trim();
    const shortName = ((settings && settings.miniAppShortname) || cfgTg.MINI_APP_SHORTNAME || "").replace(/\//g, "").trim();

    if (shortName) {
      return `https://t.me/${botUsername}/${shortName}?startapp=${uid}`;
    }
    return `https://t.me/${botUsername}?startapp=${uid}`;
  }

  /**
   * CORS-Safe Telegram Bot API Request
   * Uses application/x-www-form-urlencoded (URLSearchParams) so browsers NEVER
   * send an OPTIONS preflight request, working directly from GitHub Pages!
   */
  async function callBotApi(token, method, params) {
    if (!token) return { ok: false, description: "No Bot Token configured" };
    try {
      const formBody = new URLSearchParams();
      Object.keys(params || {}).forEach((key) => {
        if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
          const val = typeof params[key] === "object" ? JSON.stringify(params[key]) : String(params[key]);
          formBody.append(key, val);
        }
      });

      const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: "POST",
        body: formBody
      });
      return await res.json();
    } catch (err) {
      console.warn(`Telegram Bot API (${method}) error:`, err);
      return { ok: false, description: err.message || "Network error" };
    }
  }

  /**
   * যেকোনো চ্যানেল লিংক বা ইউজারনেমকে সঠিক chat_id ফরম্যাটে রূপান্তর করে:
   * - "https://t.me/sammychannel" -> "@sammychannel"
   * - "sammychannel"              -> "@sammychannel"
   * - "-100192837465"             -> "-100192837465"
   */
  function normalizeChannelId(rawInput, fallbackUrl) {
    let str = String(rawInput || fallbackUrl || "").trim();
    if (!str) return "";
    if (/^-?\d+$/.test(str)) return str; // Numeric chat ID (-100...)
    if (str.startsWith("@")) return str;

    // Extract from https://t.me/channel_username
    const match = str.match(/(?:https?:\/\/)?t\.me\/([a-zA-Z0-9_]{4,})/i);
    if (match && match[1] && !["joinchat", "addlist", "share"].includes(match[1].toLowerCase())) {
      return "@" + match[1];
    }
    if (/^[a-zA-Z0-9_]{4,}$/.test(str)) {
      return "@" + str;
    }
    return "";
  }

  /**
   * ১. নতুন ইউজার জয়েন করলে বটে অটোমেটিক স্টার্ট/ওয়েলকাম মেসেজ এবং রেফারারকে নোটিফিকেশন পাঠায়
   */
  async function sendJoinMessages({ user, referrerId, settings }) {
    const token = getActiveBotToken(settings);
    if (!token) return false;

    const appName = (settings && settings.appName) || "CYN Earn";
    const refLink = buildReferralLink(user.id, settings);
    const welcomeBonus = Number((settings && settings.welcomeBonus) ?? 0.002).toFixed(3);
    const communityUrl = (settings && settings.communityUrl) || (window.APP_CONFIG.TELEGRAM && window.APP_CONFIG.TELEGRAM.COMMUNITY_URL) || "";

    let text = (settings && settings.welcomeMessageTemplate) ||
      "🎉 <b>Welcome to {appName}, {name}!</b>\n\n💵 Earn free <b>USDT</b> daily by watching sponsored ads, completing tasks & inviting friends!\n\n🎁 Welcome Bonus: <b>+{welcomeBonus} USDT</b>\n🔗 Your Invite Link:\n<code>{refLink}</code>";

    text = text
      .replace(/\{appName\}/g, appName)
      .replace(/\{name\}/g, escapeHtml(user.firstName || "Friend"))
      .replace(/\{welcomeBonus\}/g, welcomeBonus)
      .replace(/\{refLink\}/g, refLink);

    const inlineKeyboard = [
      [{ text: `🚀 Open ${appName}`, url: refLink.split("?")[0] }]
    ];
    if (communityUrl && communityUrl.startsWith("http")) {
      inlineKeyboard.push([{ text: "📢 Join Official Channel", url: communityUrl }]);
    }

    const res = await callBotApi(token, "sendMessage", {
      chat_id: user.id,
      text,
      parse_mode: "HTML",
      disable_web_page_preview: "true",
      reply_markup: { inline_keyboard: inlineKeyboard }
    });

    // Notify referrer if invited
    if (referrerId) {
      const uname = user.username ? `@${user.username}` : escapeHtml(user.firstName || "A friend");
      const refBonus = Number((settings && settings.referralBonus) ?? 0.02).toFixed(3);
      await callBotApi(token, "sendMessage", {
        chat_id: referrerId,
        text: `👥 <b>New Referral Joined!</b>\n\n👤 <b>${uname}</b> joined via your invite link.\n💡 Once they complete 1 task or watch an ad, they become an <b>Active Invite</b> and you earn <b>+${refBonus} USDT</b>!`,
        parse_mode: "HTML"
      });
    }

    return Boolean(res && res.ok);
  }

  /**
   * ২. টেলিগ্রাম চ্যানেল/গ্রুপ জয়েন টাস্ক যাচাই (getChatMember)
   * বটকে ওই চ্যানেলে Admin হিসেবে যুক্ত রাখলে শতভাগ নির্ভুলভাবে চেক করবে।
   */
  async function verifyChannelJoin(task, userId, settings) {
    const token = getActiveBotToken(settings);
    const chatId = normalizeChannelId(task.channelId, task.url);

    // যদি এখনো টোকেন কনফিগার করা না থাকে (প্রিভিউ/ডেমো মোড)
    if (!token) {
      return {
        ok: true,
        joined: true,
        demo: true,
        message: "Verified (Preview Mode — Add BOT_TOKEN in config.js for live Telegram check)"
      };
    }

    if (!chatId) {
      return {
        ok: false,
        joined: false,
        message: "এই টাস্কে সঠিক চ্যানেল ইউজারনেম (@channel) সেট করা হয়নি।"
      };
    }

    const resp = await callBotApi(token, "getChatMember", {
      chat_id: chatId,
      user_id: userId
    });

    if (!resp || !resp.ok) {
      const desc = (resp && resp.description) || "";
      if (desc.toLowerCase().includes("chat not found") || desc.toLowerCase().includes("member list is inaccessible")) {
        return {
          ok: false,
          joined: false,
          message: "চ্যানেল যাচাই করা যাচ্ছে না! এডমিনকে বলুন বটটিকে চ্যানেলে Admin করতে।"
        };
      }
      return {
        ok: false,
        joined: false,
        message: "আপনি এখনো চ্যানেলে জয়েন করেননি! আগে চ্যানেলে জয়েন করে তারপর Verify বাটনে ক্লিক করুন।"
      };
    }

    const status = resp.result && resp.result.status;
    const isMember =
      status === "creator" ||
      status === "administrator" ||
      status === "member" ||
      (status === "restricted" && resp.result.is_member === true);

    if (isMember) {
      return { ok: true, joined: true, message: "✅ চ্যানেল জয়েন ভেরিফাই সফল হয়েছে!" };
    }

    return {
      ok: false,
      joined: false,
      message: "❌ আপনি এখনো চ্যানেলে জয়েন করেননি! জয়েন করে আবার Verify চাপুন।"
    };
  }

  /**
   * ৩. উইথড্র রিকোয়েস্ট সাবমিট করলে ইউজার চ্যাটে ও এডমিন চ্যাটে মেসেজ পাঠানো
   */
  async function sendWithdrawalNotifications(wdRecord, settings) {
    const token = getActiveBotToken(settings);
    if (!token) return { ok: false, reason: "no_token" };

    const appName = (settings && settings.appName) || "CYN Earn";
    const cfgTg = (window.APP_CONFIG && window.APP_CONFIG.TELEGRAM) || {};
    const adminChatId = (settings && settings.adminChatId) || cfgTg.ADMIN_CHAT_ID || "";
    const paymentChannelId = (settings && settings.paymentChannelId) || cfgTg.PAYMENT_CHANNEL_ID || "";

    // ১) ইউজারের টেলিগ্রাম চ্যাটে কনফার্মেশন মেসেজ
    const userMsg =
      `📤 <b>Withdrawal Request Submitted!</b>\n\n` +
      `🆔 <b>Order ID:</b> <code>#${wdRecord.id}</code>\n` +
      `💵 <b>Amount:</b> <b>${Number(wdRecord.amount).toFixed(3)} USDT</b>\n` +
      `🌐 <b>Network:</b> ${escapeHtml(wdRecord.networkName)}\n` +
      `🏦 <b>Address / UID:</b> <code>${escapeHtml(wdRecord.address)}</code>\n` +
      `📌 <b>Status:</b> ⏳ Pending Review\n\n` +
      `<i>You will receive another message here as soon as Admin processes your payout.</i>`;

    await callBotApi(token, "sendMessage", {
      chat_id: wdRecord.uid,
      text: userMsg,
      parse_mode: "HTML"
    });

    // ২) এডমিনের টেলিগ্রাম চ্যাটে বিস্তারিত অ্যালার্ট মেসেজ
    const uname = wdRecord.username ? `@${wdRecord.username}` : "No username";
    const adminMsg =
      `🔔 <b>New Withdrawal Request — ${escapeHtml(appName)}</b>\n\n` +
      `🆔 <b>ID:</b> <code>#${wdRecord.id}</code>\n` +
      `👤 <b>User:</b> ${escapeHtml(wdRecord.userName)} (${uname})\n` +
      `🔢 <b>UID:</b> <code>${wdRecord.uid}</code>\n` +
      `💰 <b>Amount:</b> <b>${Number(wdRecord.amount).toFixed(3)} USDT</b> (Net: ${Number(wdRecord.netAmount).toFixed(3)} USDT)\n` +
      `🌐 <b>Network:</b> ${escapeHtml(wdRecord.networkName)}\n` +
      `📋 <b>Wallet / UID:</b>\n<code>${escapeHtml(wdRecord.address)}</code>\n\n` +
      `📊 <b>User Stats:</b> Invites: ${wdRecord.userInvites || 0} | Total Earned: ${Number(wdRecord.userTotalEarned || 0).toFixed(3)} USDT\n` +
      `⚡ <i>Open Admin Panel to Approve or Reject this request.</i>`;

    if (adminChatId) {
      await callBotApi(token, "sendMessage", {
        chat_id: adminChatId,
        text: adminMsg,
        parse_mode: "HTML"
      });
    }

    // ৩) পেমেন্ট চ্যানেল সেট করা থাকলে পেন্ডিং রিকোয়েস্ট আপডেট (ঐচ্ছিক)
    if (paymentChannelId) {
      const maskedAddr = wdRecord.address.length > 8
        ? wdRecord.address.slice(0, 4) + "****" + wdRecord.address.slice(-4)
        : "****";
      await callBotApi(token, "sendMessage", {
        chat_id: paymentChannelId,
        text:
          `🆕 <b>New Withdrawal Request</b>\n` +
          `👤 User: <b>${escapeHtml(wdRecord.userName)}</b>\n` +
          `💵 Amount: <b>${Number(wdRecord.amount).toFixed(3)} USDT</b> (${escapeHtml(wdRecord.networkName)})\n` +
          `🏦 Wallet: <code>${escapeHtml(maskedAddr)}</code>\n` +
          `⏳ Status: <b>Processing...</b>`,
        parse_mode: "HTML"
      });
    }

    return { ok: true };
  }

  function openLinkSmart(url) {
    if (!url) return;
    if (tg) {
      if (/^https?:\/\/t\.me\//i.test(url)) {
        tg.openTelegramLink(url);
        return;
      }
      if (tg.openLink) {
        tg.openLink(url);
        return;
      }
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function shareInviteOnTelegram(refLink, appName) {
    const shareText = `🔥 Join ${appName || "CYN Earn"} & earn free USDT daily by watching ads, completing tasks & inviting friends!`;
    const tgShareUrl = `https://t.me/share/url?url=${encodeURIComponent(refLink)}&text=${encodeURIComponent(shareText)}`;
    if (tg && tg.openTelegramLink) {
      tg.openTelegramLink(tgShareUrl);
    } else if (navigator.share) {
      navigator.share({ title: appName || "CYN Earn", text: shareText, url: refLink }).catch(() => {});
    } else {
      window.open(tgShareUrl, "_blank", "noopener,noreferrer");
    }
  }

  function haptic(type) {
    if (!tg || !tg.HapticFeedback) return;
    try {
      if (type === "success" || type === "error" || type === "warning") {
        tg.HapticFeedback.notificationOccurred(type);
      } else {
        tg.HapticFeedback.impactOccurred(type || "light");
      }
    } catch (_) {}
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  window.CynTelegram = {
    initWebAppTheme,
    getTelegramUserAndRef,
    buildReferralLink,
    sendJoinMessages,
    verifyChannelJoin,
    sendWithdrawalNotifications,
    openLinkSmart,
    shareInviteOnTelegram,
    haptic,
    getActiveBotToken
  };
})();
