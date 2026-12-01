/**
 * ============================================================================
 * CYN EARN — FIREBASE REALTIME DATABASE + DEMO SYNC ENGINE (firebase-db.js)
 * ============================================================================
 * - Firebase কনফিগার করা থাকলে আসল Firebase Realtime Database ব্যবহার করবে।
 * - Firebase কনফিগার না করা থাকলে (প্রিভিউ বা লোকাল টেস্টের সময়) স্বয়ংক্রিয়ভাবে
 *   LocalStorage + BroadcastChannel সিঙ্ক ব্যবহার করবে যেন সব ফিচার টেস্ট করা যায়।
 * ============================================================================
 */

(function () {
  const STORAGE_KEY = "cynearn_shared_db_v1";
  const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("cynearn_realtime_sync") : null;

  function todayKey() {
    const d = new Date();
    return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
  }

  function roundUsdt(val) {
    return Math.round((Number(val) || 0) * 1000000) / 1000000;
  }

  function getInitialSeedData() {
    const cfg = window.APP_CONFIG || {};
    const def = cfg.DEFAULTS || {};
    const tg = cfg.TELEGRAM || {};
    const ads = cfg.ADS_DEFAULT || {};

    return {
      settings: {
        appName: cfg.APP_NAME || "CYN Earn",
        appHandle: cfg.APP_HANDLE || "cynearn",
        currency: cfg.CURRENCY || "USDT",
        botToken: (tg.BOT_TOKEN && !tg.BOT_TOKEN.includes("YOUR_TELEGRAM")) ? tg.BOT_TOKEN : "",
        botUsername: tg.BOT_USERNAME || "cynearnbot",
        miniAppShortname: tg.MINI_APP_SHORTNAME || "",
        adminChatId: tg.ADMIN_CHAT_ID || "",
        paymentChannelId: tg.PAYMENT_CHANNEL_ID || "",
        sendWelcomeMessage: tg.SEND_WELCOME_MESSAGE !== false,
        supportUrl: tg.SUPPORT_URL || "https://t.me/cynearn_support",
        communityUrl: tg.COMMUNITY_URL || "https://t.me/cynearn_official",
        welcomeBonus: def.welcomeBonus ?? 0.002,
        sponsoredAdReward: def.sponsoredAdReward ?? 0.002,
        instantOfferReward: def.instantOfferReward ?? 0.0015,
        dailyAdQuota: def.dailyAdQuota ?? 20,
        adCooldownSec: def.adCooldownSec ?? 5,
        referralBonus: def.referralBonus ?? 0.02,
        referralCommissionPercent: def.referralCommissionPercent ?? 10,
        minWithdrawUsdt: def.minWithdrawUsdt ?? 10.0,
        withdrawFeeUsdt: def.withdrawFeeUsdt ?? 0.0,
        monetagZoneId: ads.monetagZoneId || "",
        adsgramBlockId: ads.adsgramBlockId || "",
        gigapubId: ads.gigapubId || "",
        sponsoredDirectUrl: ads.sponsoredDirectUrl || "https://telegram.org",
        instantOfferDirectUrl: ads.instantOfferDirectUrl || "https://ton.org",
        watchDurationSec: ads.watchDurationSec || 6,
        sponsoredTitle: "Sponsored Banner Ad",
        sponsoredDesc: "View the sponsored ad to earn instant USDT credit",
        instantTitle: "Instant Partner Offer",
        instantDesc: "Explore partner offer for quick USDT reward",
        dailyGiftRewards: [0.002, 0.004, 0.006, 0.008, 0.01, 0.015, 0.025],
        withdrawNetworks: [
          { id: "trc20", name: "TRON (TRC20)", short: "TRC20", min: 10.0, fee: 0.0, placeholder: "Enter TRON (TRC20) Address (Starts with T...)", active: true },
          { id: "bep20", name: "BNB Smart Chain (BEP20)", short: "BEP20", min: 5.0, fee: 0.0, placeholder: "Enter BEP20 Wallet Address (Starts with 0x...)", active: true },
          { id: "ton", name: "TON Network", short: "TON", min: 5.0, fee: 0.0, placeholder: "Enter TON Wallet Address (UQ... or EQ...)", active: true },
          { id: "binance", name: "Binance Pay UID", short: "Binance UID", min: 2.0, fee: 0.0, placeholder: "Enter your Binance UID (e.g. 512849201)", active: true }
        ],
        welcomeMessageTemplate: "🎉 <b>Welcome to {appName}, {name}!</b>\n\n💵 Earn free <b>USDT</b> daily by watching sponsored ads, completing social tasks & inviting friends!\n\n🎁 Welcome Bonus: <b>+{welcomeBonus} USDT</b> credited!\n🔗 Your Referral Link:\n{refLink}"
      },
      tasks: {
        task_sammy: {
          id: "task_sammy",
          title: "Sammy Channel",
          platform: "telegram",
          verifyType: "telegram_bot", // 'telegram_bot' | 'auto_timer' | 'manual_review'
          url: "https://t.me/telegram",
          channelId: "@telegram",
          reward: 0.03,
          totalSlots: 1500,
          remaining: 1500,
          active: true,
          order: 1,
          createdAt: Date.now() - 86400000
        },
        task_sponsor: {
          id: "task_sponsor",
          title: "Official Sponsor",
          platform: "telegram",
          verifyType: "telegram_bot",
          url: "https://t.me/durov",
          channelId: "@durov",
          reward: 0.10,
          totalSlots: 10000,
          remaining: 9998,
          active: true,
          order: 2,
          createdAt: Date.now() - 72000000
        },
        task_x_follow: {
          id: "task_x_follow",
          title: "Follow X account",
          platform: "x",
          verifyType: "manual_review",
          url: "https://x.com/telegram",
          channelId: "",
          reward: 0.03,
          totalSlots: 9600,
          remaining: 9590,
          active: true,
          order: 3,
          createdAt: Date.now() - 50000000
        },
        task_yt_sub: {
          id: "task_yt_sub",
          title: "Subscribe Official YouTube",
          platform: "youtube",
          verifyType: "auto_timer",
          url: "https://youtube.com",
          channelId: "",
          reward: 0.025,
          totalSlots: 5000,
          remaining: 4812,
          active: true,
          order: 4,
          createdAt: Date.now() - 30000000
        }
      },
      competition: {
        active: true,
        title: "1000$ Weekly Referral Sprint",
        totalPrize: "1,000.00",
        endsAt: Date.now() + (4 * 86400 + 19 * 3600 + 18 * 60) * 1000,
        prize1: "$400",
        prize2: "$200",
        prize3: "$150",
        extraTiersText: "+47 more prize tiers",
        featuredLeaders: [
          { uid: "ld_1", name: "Raymond.eth", verified: true, invites: 693, prize: "400 USDT", avatarSeed: "R", badge: "gold" },
          { uid: "ld_2", name: "WISDOM💯", verified: true, invites: 484, prize: "200 USDT", avatarSeed: "W", badge: "silver" },
          { uid: "ld_3", name: "RAZIM AHMED", verified: true, invites: 418, prize: "150 USDT", avatarSeed: "A", badge: "bronze" },
          { uid: "ld_4", name: "Sajjad", verified: false, invites: 265, prize: "100 USDT", avatarSeed: "S", badge: "" },
          { uid: "ld_5", name: "CryptoKing_BD", verified: false, invites: 192, prize: "50 USDT", avatarSeed: "C", badge: "" },
          { uid: "ld_6", name: "Tanvir_Official", verified: false, invites: 140, prize: "25 USDT", avatarSeed: "T", badge: "" }
        ],
        history: [
          { title: "Weekly Sprint #11", winner: "Alex_TON", invites: 612, pool: "1,000.00 USDT", endedDate: "2026-11-24" },
          { title: "Weekly Sprint #10", winner: "Mahmud_Crypto", invites: 540, pool: "1,000.00 USDT", endedDate: "2026-11-17" }
        ]
      },
      promoCodes: {
        CYNEARN2026: {
          code: "CYNEARN2026",
          reward: 0.05,
          maxUses: 500,
          usedCount: 12,
          active: true,
          createdAt: Date.now() - 86400000
        },
        FREEUSDT: {
          code: "FREEUSDT",
          reward: 0.02,
          maxUses: 1000,
          usedCount: 84,
          active: true,
          createdAt: Date.now() - 40000000
        }
      },
      alerts: {
        al_1: {
          id: "al_1",
          title: "🔥 $1,000 Weekly Referral Sprint is LIVE!",
          body: "Invite active friends to climb the leaderboard and win up to 400 USDT every week.",
          createdAt: Date.now() - 7200000
        },
        al_2: {
          id: "al_2",
          title: "🎁 Use Promo Code: CYNEARN2026",
          body: "Redeem code CYNEARN2026 in the Promo section for an instant +0.05 USDT bonus!",
          createdAt: Date.now() - 36000000
        }
      },
      users: {},
      userTasks: {},
      taskSubmissions: {},
      withdrawals: {},
      transactions: {},
      referrals: {},
      promoClaims: {}
    };
  }

  const DB = {
    mode: "local", // 'firebase' | 'local'
    fbApp: null,
    fbDb: null,
    localListeners: [],

    isConfiguredFirebase() {
      const fc = (window.APP_CONFIG && window.APP_CONFIG.FIREBASE_CONFIG) || {};
      return Boolean(
        fc.apiKey &&
        fc.databaseURL &&
        !fc.apiKey.includes("YOUR_FIREBASE") &&
        !fc.databaseURL.includes("YOUR_PROJECT_ID")
      );
    },

    async init() {
      if (this.isConfiguredFirebase() && window.firebase) {
        try {
          if (!window.firebase.apps.length) {
            this.fbApp = window.firebase.initializeApp(window.APP_CONFIG.FIREBASE_CONFIG);
          } else {
            this.fbApp = window.firebase.app();
          }
          this.fbDb = window.firebase.database();
          this.mode = "firebase";

          // Ensure initial settings/seed exist on first run
          const snap = await this.fbDb.ref("settings").once("value");
          if (!snap.exists()) {
            const seed = getInitialSeedData();
            await this.fbDb.ref().update({
              settings: seed.settings,
              tasks: seed.tasks,
              competition: seed.competition,
              promoCodes: seed.promoCodes,
              alerts: seed.alerts
            });
          }
          return { mode: "firebase" };
        } catch (err) {
          console.warn("Firebase connection fallback to local demo mode:", err);
        }
      }

      // LocalStorage + BroadcastChannel mode
      this.mode = "local";
      this._ensureLocalSeed();

      window.addEventListener("storage", (e) => {
        if (e.key === STORAGE_KEY) this._notifyLocalListeners();
      });
      if (channel) {
        channel.onmessage = () => this._notifyLocalListeners();
      }
      return { mode: "local" };
    },

    _ensureLocalSeed() {
      let raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = getInitialSeedData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      } else {
        try {
          const parsed = JSON.parse(raw);
          const seed = getInitialSeedData();
          if (!parsed.settings) parsed.settings = seed.settings;
          if (!parsed.tasks) parsed.tasks = seed.tasks;
          if (!parsed.competition) parsed.competition = seed.competition;
          if (!parsed.promoCodes) parsed.promoCodes = seed.promoCodes;
          if (!parsed.alerts) parsed.alerts = seed.alerts;
          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        } catch (_) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(getInitialSeedData()));
        }
      }
    },

    _readLocal() {
      this._ensureLocalSeed();
      return JSON.parse(localStorage.getItem(STORAGE_KEY));
    },

    _writeLocal(data) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      if (channel) channel.postMessage({ updatedAt: Date.now() });
      this._notifyLocalListeners();
    },

    _notifyLocalListeners() {
      const data = this._readLocal();
      this.localListeners.forEach((fn) => {
        try {
          fn(data);
        } catch (e) {
          console.error(e);
        }
      });
    },

    async getSettings() {
      if (this.mode === "firebase") {
        const s = await this.fbDb.ref("settings").once("value");
        return s.val() || getInitialSeedData().settings;
      }
      return this._readLocal().settings;
    },

    async getOrCreateUser(tgUser, startParam) {
      const uid = String(tgUser.id);
      const settings = await this.getSettings();
      const welcomeBonus = roundUsdt(settings.welcomeBonus ?? 0.002);
      const today = todayKey();

      if (this.mode === "firebase") {
        const userRef = this.fbDb.ref("users/" + uid);
        const snap = await userRef.once("value");
        if (snap.exists()) {
          const u = snap.val();
          const updates = {
            firstName: tgUser.first_name || u.firstName || "User",
            lastName: tgUser.last_name || "",
            username: tgUser.username || u.username || "",
            photoUrl: tgUser.photo_url || u.photoUrl || "",
            lastSeenAt: Date.now()
          };
          if (u.adDateKey !== today) {
            updates.adDateKey = today;
            updates.adsWatchedToday = 0;
            updates.adEarnedToday = 0;
          }
          await userRef.update(updates);
          return { user: { ...u, ...updates }, isNewUser: false, referrerId: null };
        }

        // Register brand new user
        let validReferrer = null;
        if (startParam && String(startParam) !== uid) {
          const refSnap = await this.fbDb.ref("users/" + String(startParam)).once("value");
          if (refSnap.exists()) validReferrer = String(startParam);
        }

        const newUser = {
          id: uid,
          firstName: tgUser.first_name || "User",
          lastName: tgUser.last_name || "",
          username: tgUser.username || "",
          photoUrl: tgUser.photo_url || "",
          balance: welcomeBonus,
          totalEarned: welcomeBonus,
          taskEarned: 0,
          referralEarned: 0,
          adDateKey: today,
          adsWatchedToday: 0,
          adEarnedToday: 0,
          lastAdAt: 0,
          invitesCount: 0,
          pendingInvitesCount: 0,
          referredBy: validReferrer || "",
          referralActivated: false,
          dailyStreak: 0,
          lastDailyClaimAt: 0,
          banned: false,
          welcomeSent: false,
          createdAt: Date.now(),
          lastSeenAt: Date.now()
        };

        await userRef.set(newUser);

        if (welcomeBonus > 0) {
          await this._addTransactionFirebase(uid, {
            type: "bonus",
            title: "Welcome Bonus",
            amount: welcomeBonus,
            status: "completed"
          });
        }

        if (validReferrer) {
          await this.fbDb.ref(`referrals/${validReferrer}/${uid}`).set({
            uid,
            name: (newUser.firstName + " " + newUser.lastName).trim(),
            username: newUser.username,
            status: "pending",
            earnedForReferrer: 0,
            joinedAt: Date.now()
          });
          await this.fbDb.ref(`users/${validReferrer}/pendingInvitesCount`).transaction((c) => (c || 0) + 1);
        }

        return { user: newUser, isNewUser: true, referrerId: validReferrer };
      }

      // Local Mode
      const db = this._readLocal();
      if (db.users[uid]) {
        const u = db.users[uid];
        u.firstName = tgUser.first_name || u.firstName || "User";
        u.lastName = tgUser.last_name || "";
        u.username = tgUser.username || u.username || "";
        u.photoUrl = tgUser.photo_url || u.photoUrl || "";
        u.lastSeenAt = Date.now();
        if (u.adDateKey !== today) {
          u.adDateKey = today;
          u.adsWatchedToday = 0;
          u.adEarnedToday = 0;
        }
        this._writeLocal(db);
        return { user: u, isNewUser: false, referrerId: null };
      }

      let validReferrer = null;
      if (startParam && String(startParam) !== uid && db.users[String(startParam)]) {
        validReferrer = String(startParam);
      }

      const newUser = {
        id: uid,
        firstName: tgUser.first_name || "JUNAYED",
        lastName: tgUser.last_name || "",
        username: tgUser.username || "junayeds35",
        photoUrl: tgUser.photo_url || "",
        balance: welcomeBonus,
        totalEarned: welcomeBonus,
        taskEarned: 0,
        referralEarned: 0,
        adDateKey: today,
        adsWatchedToday: 0,
        adEarnedToday: 0,
        lastAdAt: 0,
        invitesCount: 0,
        pendingInvitesCount: 0,
        referredBy: validReferrer || "",
        referralActivated: false,
        dailyStreak: 0,
        lastDailyClaimAt: 0,
        banned: false,
        welcomeSent: false,
        createdAt: Date.now(),
        lastSeenAt: Date.now()
      };
      db.users[uid] = newUser;

      // Seed 1 'In Review' demo task on local default user so Tasks tab matches Screenshot 5 out-of-the-box
      if (uid === "7180835255" && !db.userTasks[uid]) {
        db.userTasks[uid] = {};
      }

      if (welcomeBonus > 0) {
        if (!db.transactions[uid]) db.transactions[uid] = {};
        const txId = "tx_" + Date.now();
        db.transactions[uid][txId] = {
          id: txId,
          type: "bonus",
          title: "Welcome Bonus",
          amount: welcomeBonus,
          status: "completed",
          createdAt: Date.now()
        };
      }

      if (validReferrer) {
        if (!db.referrals[validReferrer]) db.referrals[validReferrer] = {};
        db.referrals[validReferrer][uid] = {
          uid,
          name: (newUser.firstName + " " + newUser.lastName).trim(),
          username: newUser.username,
          status: "pending",
          earnedForReferrer: 0,
          joinedAt: Date.now()
        };
        db.users[validReferrer].pendingInvitesCount = (db.users[validReferrer].pendingInvitesCount || 0) + 1;
      }

      this._writeLocal(db);
      return { user: newUser, isNewUser: true, referrerId: validReferrer };
    },

    async markWelcomeSent(uid) {
      if (this.mode === "firebase") {
        await this.fbDb.ref(`users/${uid}/welcomeSent`).set(true);
      } else {
        const db = this._readLocal();
        if (db.users[uid]) {
          db.users[uid].welcomeSent = true;
          this._writeLocal(db);
        }
      }
    },

    subscribeAll(uid, onUpdate) {
      if (this.mode === "firebase") {
        const state = {
          user: null,
          settings: getInitialSeedData().settings,
          tasks: {},
          userTasks: {},
          competition: getInitialSeedData().competition,
          alerts: {},
          transactions: {},
          referrals: {},
          allUsers: {}
        };
        const emit = () => {
          if (state.user) onUpdate({ ...state });
        };

        this.fbDb.ref(`users/${uid}`).on("value", (s) => { state.user = s.val(); emit(); });
        this.fbDb.ref("settings").on("value", (s) => { if (s.exists()) state.settings = s.val(); emit(); });
        this.fbDb.ref("tasks").on("value", (s) => { state.tasks = s.val() || {}; emit(); });
        this.fbDb.ref(`userTasks/${uid}`).on("value", (s) => { state.userTasks = s.val() || {}; emit(); });
        this.fbDb.ref("competition").on("value", (s) => { if (s.exists()) state.competition = s.val(); emit(); });
        this.fbDb.ref("alerts").on("value", (s) => { state.alerts = s.val() || {}; emit(); });
        this.fbDb.ref(`transactions/${uid}`).on("value", (s) => { state.transactions = s.val() || {}; emit(); });
        this.fbDb.ref(`referrals/${uid}`).on("value", (s) => { state.referrals = s.val() || {}; emit(); });
        this.fbDb.ref("users").limitToLast(100).on("value", (s) => { state.allUsers = s.val() || {}; emit(); });
        return;
      }

      const buildLocalState = (db) => ({
        user: db.users[uid] || null,
        settings: db.settings || getInitialSeedData().settings,
        tasks: db.tasks || {},
        userTasks: (db.userTasks && db.userTasks[uid]) || {},
        competition: db.competition || getInitialSeedData().competition,
        alerts: db.alerts || {},
        transactions: (db.transactions && db.transactions[uid]) || {},
        referrals: (db.referrals && db.referrals[uid]) || {},
        allUsers: db.users || {}
      });

      const listener = (db) => onUpdate(buildLocalState(db));
      this.localListeners.push(listener);
      listener(this._readLocal());
    },

    async _addTransactionFirebase(uid, tx) {
      const txId = "tx_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
      const record = { id: txId, createdAt: Date.now(), ...tx };
      await this.fbDb.ref(`transactions/${uid}/${txId}`).set(record);
      return record;
    },

    async _processReferralReward(uid, baseEarning, settings) {
      const refBonus = roundUsdt(settings.referralBonus ?? 0.02);
      const commPct = Number(settings.referralCommissionPercent ?? 10);
      const commAmount = commPct > 0 ? roundUsdt((baseEarning * commPct) / 100) : 0;

      if (this.mode === "firebase") {
        const uSnap = await this.fbDb.ref(`users/${uid}`).once("value");
        const u = uSnap.val();
        if (!u || !u.referredBy) return null;

        const refUid = u.referredBy;
        const refUserSnap = await this.fbDb.ref(`users/${refUid}`).once("value");
        if (!refUserSnap.exists()) return null;

        let totalToReferrer = commAmount;
        let justActivated = false;

        if (!u.referralActivated) {
          justActivated = true;
          totalToReferrer = roundUsdt(totalToReferrer + refBonus);
          await this.fbDb.ref(`users/${uid}/referralActivated`).set(true);
          await this.fbDb.ref(`users/${refUid}/invitesCount`).transaction((c) => (c || 0) + 1);
          await this.fbDb.ref(`users/${refUid}/pendingInvitesCount`).transaction((c) => Math.max(0, (c || 1) - 1));
          await this.fbDb.ref(`referrals/${refUid}/${uid}/status`).set("active");
        }

        if (totalToReferrer > 0) {
          await this.fbDb.ref(`users/${refUid}/balance`).transaction((b) => roundUsdt((b || 0) + totalToReferrer));
          await this.fbDb.ref(`users/${refUid}/totalEarned`).transaction((t) => roundUsdt((t || 0) + totalToReferrer));
          await this.fbDb.ref(`users/${refUid}/referralEarned`).transaction((r) => roundUsdt((r || 0) + totalToReferrer));
          await this.fbDb.ref(`referrals/${refUid}/${uid}/earnedForReferrer`).transaction((e) => roundUsdt((e || 0) + totalToReferrer));
          await this._addTransactionFirebase(refUid, {
            type: "referral",
            title: justActivated ? `Active Invite Bonus (${u.firstName})` : `Invite Commission (${u.firstName})`,
            amount: totalToReferrer,
            status: "completed"
          });
        }
        return { refUid, justActivated, totalToReferrer };
      }

      // Local mode
      const db = this._readLocal();
      const u = db.users[uid];
      if (!u || !u.referredBy || !db.users[u.referredBy]) return null;
      const refUid = u.referredBy;
      const refUser = db.users[refUid];

      let totalToReferrer = commAmount;
      let justActivated = false;
      if (!u.referralActivated) {
        justActivated = true;
        totalToReferrer = roundUsdt(totalToReferrer + refBonus);
        u.referralActivated = true;
        refUser.invitesCount = (refUser.invitesCount || 0) + 1;
        refUser.pendingInvitesCount = Math.max(0, (refUser.pendingInvitesCount || 1) - 1);
        if (db.referrals[refUid] && db.referrals[refUid][uid]) {
          db.referrals[refUid][uid].status = "active";
        }
      }

      if (totalToReferrer > 0) {
        refUser.balance = roundUsdt((refUser.balance || 0) + totalToReferrer);
        refUser.totalEarned = roundUsdt((refUser.totalEarned || 0) + totalToReferrer);
        refUser.referralEarned = roundUsdt((refUser.referralEarned || 0) + totalToReferrer);
        if (db.referrals[refUid] && db.referrals[refUid][uid]) {
          db.referrals[refUid][uid].earnedForReferrer = roundUsdt((db.referrals[refUid][uid].earnedForReferrer || 0) + totalToReferrer);
        }
        if (!db.transactions[refUid]) db.transactions[refUid] = {};
        const txId = "tx_" + Date.now() + "_ref";
        db.transactions[refUid][txId] = {
          id: txId,
          type: "referral",
          title: justActivated ? `Active Invite Bonus (${u.firstName})` : `Invite Commission (${u.firstName})`,
          amount: totalToReferrer,
          status: "completed",
          createdAt: Date.now()
        };
      }
      this._writeLocal(db);
      return { refUid, justActivated, totalToReferrer };
    },

    async claimAdReward(uid, adType) {
      const settings = await this.getSettings();
      const today = todayKey();
      const quota = Number(settings.dailyAdQuota ?? 20);
      const cooldownMs = Number(settings.adCooldownSec ?? 5) * 1000;
      const reward = roundUsdt(
        adType === "instant"
          ? (settings.instantOfferReward ?? 0.0015)
          : (settings.sponsoredAdReward ?? 0.002)
      );

      if (this.mode === "firebase") {
        const uRef = this.fbDb.ref(`users/${uid}`);
        const snap = await uRef.once("value");
        const u = snap.val();
        if (!u) throw new Error("User not found");
        if (u.banned) throw new Error("Account suspended");

        const watched = u.adDateKey === today ? (u.adsWatchedToday || 0) : 0;
        const earnedToday = u.adDateKey === today ? (u.adEarnedToday || 0) : 0;

        if (watched >= quota) throw new Error("Daily ad quota reached! Come back at 00:00 UTC.");
        if (Date.now() - (u.lastAdAt || 0) < cooldownMs - 500) {
          throw new Error("Please wait for cooldown to finish.");
        }

        await uRef.update({
          adDateKey: today,
          adsWatchedToday: watched + 1,
          adEarnedToday: roundUsdt(earnedToday + reward),
          balance: roundUsdt((u.balance || 0) + reward),
          totalEarned: roundUsdt((u.totalEarned || 0) + reward),
          lastAdAt: Date.now()
        });

        await this._addTransactionFirebase(uid, {
          type: "ad",
          title: adType === "instant" ? "Watch & Earn (Instant Offer)" : "Watch & Earn (Sponsored Ad)",
          amount: reward,
          status: "completed"
        });

        await this._processReferralReward(uid, reward, settings);
        return { reward, watched: watched + 1, quota };
      }

      const db = this._readLocal();
      const u = db.users[uid];
      if (!u) throw new Error("User not found");
      if (u.banned) throw new Error("Account suspended");

      const watched = u.adDateKey === today ? (u.adsWatchedToday || 0) : 0;
      const earnedToday = u.adDateKey === today ? (u.adEarnedToday || 0) : 0;
      if (watched >= quota) throw new Error("Daily ad quota reached! Resets at 00:00.");
      if (Date.now() - (u.lastAdAt || 0) < cooldownMs - 500) {
        throw new Error("Please wait for cooldown.");
      }

      u.adDateKey = today;
      u.adsWatchedToday = watched + 1;
      u.adEarnedToday = roundUsdt(earnedToday + reward);
      u.balance = roundUsdt((u.balance || 0) + reward);
      u.totalEarned = roundUsdt((u.totalEarned || 0) + reward);
      u.lastAdAt = Date.now();

      if (!db.transactions[uid]) db.transactions[uid] = {};
      const txId = "tx_" + Date.now();
      db.transactions[uid][txId] = {
        id: txId,
        type: "ad",
        title: adType === "instant" ? "Watch & Earn (Instant Offer)" : "Watch & Earn (Sponsored Ad)",
        amount: reward,
        status: "completed",
        createdAt: Date.now()
      };
      this._writeLocal(db);
      await this._processReferralReward(uid, reward, settings);
      return { reward, watched: watched + 1, quota };
    },

    async completeOrSubmitTask(uid, task, mode, proofText) {
      const settings = await this.getSettings();
      const reward = roundUsdt(task.reward || 0);

      if (this.mode === "firebase") {
        const utRef = this.fbDb.ref(`userTasks/${uid}/${task.id}`);
        const existing = await utRef.once("value");
        if (existing.exists() && (existing.val().status === "completed" || existing.val().status === "review")) {
          throw new Error("Task already submitted or completed!");
        }

        if (mode === "review") {
          const subId = "sub_" + Date.now() + "_" + uid;
          const uSnap = await this.fbDb.ref(`users/${uid}`).once("value");
          const u = uSnap.val() || {};
          await utRef.set({
            taskId: task.id,
            title: task.title,
            reward,
            status: "review",
            proof: proofText || "",
            submittedAt: Date.now()
          });
          await this.fbDb.ref(`taskSubmissions/${subId}`).set({
            id: subId,
            uid,
            userName: u.firstName || "User",
            username: u.username || "",
            taskId: task.id,
            taskTitle: task.title,
            reward,
            proof: proofText || "",
            status: "pending",
            createdAt: Date.now()
          });
          return { status: "review", reward };
        }

        // Instant completion
        await utRef.set({
          taskId: task.id,
          title: task.title,
          reward,
          status: "completed",
          completedAt: Date.now()
        });
        await this.fbDb.ref(`tasks/${task.id}/remaining`).transaction((r) => Math.max(0, (r ?? 100) - 1));
        await this.fbDb.ref(`users/${uid}/balance`).transaction((b) => roundUsdt((b || 0) + reward));
        await this.fbDb.ref(`users/${uid}/totalEarned`).transaction((t) => roundUsdt((t || 0) + reward));
        await this.fbDb.ref(`users/${uid}/taskEarned`).transaction((te) => roundUsdt((te || 0) + reward));
        await this._addTransactionFirebase(uid, {
          type: "task",
          title: `Task: ${task.title}`,
          amount: reward,
          status: "completed"
        });
        await this._processReferralReward(uid, reward, settings);
        return { status: "completed", reward };
      }

      // Local Mode
      const db = this._readLocal();
      if (!db.userTasks[uid]) db.userTasks[uid] = {};
      const existing = db.userTasks[uid][task.id];
      if (existing && (existing.status === "completed" || existing.status === "review")) {
        throw new Error("Task already submitted or completed!");
      }

      if (mode === "review") {
        const subId = "sub_" + Date.now();
        const u = db.users[uid] || {};
        db.userTasks[uid][task.id] = {
          taskId: task.id,
          title: task.title,
          reward,
          status: "review",
          proof: proofText || "",
          submittedAt: Date.now()
        };
        if (!db.taskSubmissions) db.taskSubmissions = {};
        db.taskSubmissions[subId] = {
          id: subId,
          uid,
          userName: u.firstName || "User",
          username: u.username || "",
          taskId: task.id,
          taskTitle: task.title,
          reward,
          proof: proofText || "",
          status: "pending",
          createdAt: Date.now()
        };
        this._writeLocal(db);
        return { status: "review", reward };
      }

      db.userTasks[uid][task.id] = {
        taskId: task.id,
        title: task.title,
        reward,
        status: "completed",
        completedAt: Date.now()
      };
      if (db.tasks[task.id]) {
        db.tasks[task.id].remaining = Math.max(0, (db.tasks[task.id].remaining || 1) - 1);
      }
      const u = db.users[uid];
      u.balance = roundUsdt((u.balance || 0) + reward);
      u.totalEarned = roundUsdt((u.totalEarned || 0) + reward);
      u.taskEarned = roundUsdt((u.taskEarned || 0) + reward);

      if (!db.transactions[uid]) db.transactions[uid] = {};
      const txId = "tx_" + Date.now();
      db.transactions[uid][txId] = {
        id: txId,
        type: "task",
        title: `Task: ${task.title}`,
        amount: reward,
        status: "completed",
        createdAt: Date.now()
      };
      this._writeLocal(db);
      await this._processReferralReward(uid, reward, settings);
      return { status: "completed", reward };
    },

    async claimDailyGift(uid) {
      const settings = await this.getSettings();
      const rewards = settings.dailyGiftRewards || [0.002, 0.004, 0.006, 0.008, 0.01, 0.015, 0.025];
      const DAY_MS = 24 * 3600 * 1000;

      if (this.mode === "firebase") {
        const uRef = this.fbDb.ref(`users/${uid}`);
        const snap = await uRef.once("value");
        const u = snap.val();
        if (!u) throw new Error("User not found");
        const elapsed = Date.now() - (u.lastDailyClaimAt || 0);
        if (elapsed < DAY_MS) {
          const hrsLeft = Math.ceil((DAY_MS - elapsed) / 3600000);
          throw new Error(`Already claimed! Next gift in ~${hrsLeft}h.`);
        }
        const resetStreak = elapsed > DAY_MS * 2.5;
        const nextStreak = resetStreak ? 1 : ((u.dailyStreak || 0) % 7) + 1;
        const reward = roundUsdt(rewards[nextStreak - 1] || 0.002);

        await uRef.update({
          dailyStreak: nextStreak,
          lastDailyClaimAt: Date.now(),
          balance: roundUsdt((u.balance || 0) + reward),
          totalEarned: roundUsdt((u.totalEarned || 0) + reward)
        });
        await this._addTransactionFirebase(uid, {
          type: "bonus",
          title: `Daily Gift (Day ${nextStreak})`,
          amount: reward,
          status: "completed"
        });
        return { day: nextStreak, reward };
      }

      const db = this._readLocal();
      const u = db.users[uid];
      const elapsed = Date.now() - (u.lastDailyClaimAt || 0);
      if (elapsed < DAY_MS) {
        const hrsLeft = Math.ceil((DAY_MS - elapsed) / 3600000);
        throw new Error(`Already claimed! Next gift in ~${hrsLeft}h.`);
      }
      const resetStreak = elapsed > DAY_MS * 2.5;
      const nextStreak = resetStreak ? 1 : ((u.dailyStreak || 0) % 7) + 1;
      const reward = roundUsdt(rewards[nextStreak - 1] || 0.002);

      u.dailyStreak = nextStreak;
      u.lastDailyClaimAt = Date.now();
      u.balance = roundUsdt((u.balance || 0) + reward);
      u.totalEarned = roundUsdt((u.totalEarned || 0) + reward);

      if (!db.transactions[uid]) db.transactions[uid] = {};
      const txId = "tx_" + Date.now();
      db.transactions[uid][txId] = {
        id: txId,
        type: "bonus",
        title: `Daily Gift (Day ${nextStreak})`,
        amount: reward,
        status: "completed",
        createdAt: Date.now()
      };
      this._writeLocal(db);
      return { day: nextStreak, reward };
    },

    async redeemPromo(uid, rawCode) {
      const code = String(rawCode || "").trim().toUpperCase();
      if (!code) throw new Error("Please enter a promo code.");

      if (this.mode === "firebase") {
        const pRef = this.fbDb.ref(`promoCodes/${code}`);
        const pSnap = await pRef.once("value");
        if (!pSnap.exists()) throw new Error("Invalid promo code!");
        const promo = pSnap.val();
        if (!promo.active) throw new Error("This promo code has expired.");
        if ((promo.usedCount || 0) >= (promo.maxUses || 1)) throw new Error("Promo code limit reached!");

        const claimRef = this.fbDb.ref(`promoClaims/${code}/${uid}`);
        const cSnap = await claimRef.once("value");
        if (cSnap.exists()) throw new Error("You have already redeemed this code!");

        const reward = roundUsdt(promo.reward || 0);
        await claimRef.set(Date.now());
        await pRef.child("usedCount").transaction((c) => (c || 0) + 1);
        await this.fbDb.ref(`users/${uid}/balance`).transaction((b) => roundUsdt((b || 0) + reward));
        await this.fbDb.ref(`users/${uid}/totalEarned`).transaction((t) => roundUsdt((t || 0) + reward));
        await this._addTransactionFirebase(uid, {
          type: "promo",
          title: `Promo Code (${code})`,
          amount: reward,
          status: "completed"
        });
        return { code, reward };
      }

      const db = this._readLocal();
      const promo = db.promoCodes && db.promoCodes[code];
      if (!promo) throw new Error("Invalid promo code!");
      if (!promo.active) throw new Error("This promo code has expired.");
      if ((promo.usedCount || 0) >= (promo.maxUses || 1)) throw new Error("Promo code limit reached!");
      if (!db.promoClaims) db.promoClaims = {};
      if (!db.promoClaims[code]) db.promoClaims[code] = {};
      if (db.promoClaims[code][uid]) throw new Error("You have already redeemed this code!");

      const reward = roundUsdt(promo.reward || 0);
      db.promoClaims[code][uid] = Date.now();
      promo.usedCount = (promo.usedCount || 0) + 1;
      const u = db.users[uid];
      u.balance = roundUsdt((u.balance || 0) + reward);
      u.totalEarned = roundUsdt((u.totalEarned || 0) + reward);

      if (!db.transactions[uid]) db.transactions[uid] = {};
      const txId = "tx_" + Date.now();
      db.transactions[uid][txId] = {
        id: txId,
        type: "promo",
        title: `Promo Code (${code})`,
        amount: reward,
        status: "completed",
        createdAt: Date.now()
      };
      this._writeLocal(db);
      return { code, reward };
    },

    async createWithdrawal(uid, { networkId, networkName, amount, fee, address }) {
      const amt = roundUsdt(amount);
      const netFee = roundUsdt(fee || 0);
      const netReceive = roundUsdt(Math.max(0, amt - netFee));
      const wdId = "WD" + Date.now().toString().slice(-7);

      if (this.mode === "firebase") {
        const uRef = this.fbDb.ref(`users/${uid}`);
        const snap = await uRef.once("value");
        const u = snap.val();
        if (!u) throw new Error("User not found");
        if (u.banned) throw new Error("Your account is restricted.");
        if ((u.balance || 0) < amt) throw new Error("Insufficient USDT balance!");

        await uRef.child("balance").set(roundUsdt((u.balance || 0) - amt));

        const txRecord = await this._addTransactionFirebase(uid, {
          type: "withdraw",
          title: `Withdraw USDT (${networkName})`,
          amount: -amt,
          address,
          withdrawalId: wdId,
          status: "pending"
        });

        const wdRecord = {
          id: wdId,
          txId: txRecord.id,
          uid,
          userName: ((u.firstName || "") + " " + (u.lastName || "")).trim() || "User",
          username: u.username || "",
          amount: amt,
          fee: netFee,
          netAmount: netReceive,
          networkId,
          networkName,
          address: String(address).trim(),
          userInvites: u.invitesCount || 0,
          userTotalEarned: u.totalEarned || 0,
          status: "pending",
          createdAt: Date.now()
        };

        await this.fbDb.ref(`withdrawals/${wdId}`).set(wdRecord);
        return wdRecord;
      }

      // Local Mode
      const db = this._readLocal();
      const u = db.users[uid];
      if (!u) throw new Error("User not found");
      if (u.banned) throw new Error("Your account is restricted.");
      if ((u.balance || 0) < amt) throw new Error("Insufficient USDT balance!");

      u.balance = roundUsdt((u.balance || 0) - amt);
      if (!db.transactions[uid]) db.transactions[uid] = {};
      const txId = "tx_" + Date.now();
      db.transactions[uid][txId] = {
        id: txId,
        type: "withdraw",
        title: `Withdraw USDT (${networkName})`,
        amount: -amt,
        address,
        withdrawalId: wdId,
        status: "pending",
        createdAt: Date.now()
      };

      const wdRecord = {
        id: wdId,
        txId,
        uid,
        userName: ((u.firstName || "") + " " + (u.lastName || "")).trim() || "User",
        username: u.username || "",
        amount: amt,
        fee: netFee,
        netAmount: netReceive,
        networkId,
        networkName,
        address: String(address).trim(),
        userInvites: u.invitesCount || 0,
        userTotalEarned: u.totalEarned || 0,
        status: "pending",
        createdAt: Date.now()
      };
      if (!db.withdrawals) db.withdrawals = {};
      db.withdrawals[wdId] = wdRecord;
      this._writeLocal(db);
      return wdRecord;
    }
  };

  window.CynDB = DB;
})();
