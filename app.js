/**
 * ============================================================================
 * CYN EARN — MAIN USER PANEL APPLICATION CONTROLLER (app.js)
 * ============================================================================
 */

(function () {
  const state = {
    currentScreen: "home",
    hideBalance: localStorage.getItem("cynearn_hide_bal") === "1",
    adMode: "sponsored", // 'sponsored' | 'instant'
    isWatchingAd: false,
    cooldownTimer: null,
    taskTab: "available", // 'available' | 'review' | 'completed'
    startedTasks: {}, // taskId -> { state: 'ready_verify' | 'counting', secLeft: 0 }
    pendingProofTask: null,
    inviteTab: "active", // 'active' | 'pending'
    compTab: "live", // 'live' | 'history'
    historyTab: "all", // 'all' | 'earn' | 'withdraw'
    uid: null,
    data: null
  };

  function fmtUsdt(num, minDec = 3) {
    const n = Number(num) || 0;
    if (Math.abs(n) >= 10 && Number.isInteger(n * 100)) return n.toFixed(2);
    const fixed4 = n.toFixed(4);
    if (fixed4.endsWith("0")) return n.toFixed(minDec);
    return fixed4;
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let toastTimeout = null;
  function showToast(msg) {
    const box = document.getElementById("toastBox");
    if (!box) return;
    box.textContent = msg;
    box.classList.add("show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => box.classList.remove("show"), 2800);
  }

  function renderAvatar(el, user) {
    if (!el || !user) return;
    if (user.photoUrl) {
      el.innerHTML = `<img src="${escapeHtml(user.photoUrl)}" alt="avatar" />`;
    } else {
      const initial = (user.firstName || "U").trim().charAt(0).toUpperCase();
      el.textContent = initial;
    }
  }

  function platformIconSvg(platform) {
    const p = (platform || "telegram").toLowerCase();
    if (p === "telegram") {
      return `<div class="platform-icon tg-ico">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>
      </div>`;
    }
    if (p === "x" || p === "twitter") {
      return `<div class="platform-icon x-ico">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
      </div>`;
    }
    if (p === "youtube") {
      return `<div class="platform-icon yt-ico">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.5 31.5 0 0 0 0 12a31.5 31.5 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.5 31.5 0 0 0 24 12a31.5 31.5 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z"/></svg>
      </div>`;
    }
    return `<div class="platform-icon web-ico">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>
    </div>`;
  }

  const App = {
    async init() {
      window.CynTelegram.initWebAppTheme();
      await window.CynDB.init();

      const tgInfo = window.CynTelegram.getTelegramUserAndRef();
      state.uid = tgInfo.user.id;

      const reg = await window.CynDB.getOrCreateUser(tgInfo.user, tgInfo.startParam);
      const settings = await window.CynDB.getSettings();

      // Send Welcome / Start message to Telegram chat on first join (when Bot Token is configured)
      if ((reg.isNewUser || !reg.user.welcomeSent) && settings.sendWelcomeMessage !== false) {
        const sent = await window.CynTelegram.sendJoinMessages({
          user: reg.user,
          referrerId: reg.referrerId,
          settings
        });
        if (sent) {
          await window.CynDB.markWelcomeSent(state.uid);
        }
      }

      // Eye button listener
      const eyeBtn = document.getElementById("toggleBalanceBtn");
      if (eyeBtn) {
        eyeBtn.addEventListener("click", () => {
          state.hideBalance = !state.hideBalance;
          localStorage.setItem("cynearn_hide_bal", state.hideBalance ? "1" : "0");
          this.renderAll();
        });
      }

      // Subscribe to real-time updates
      window.CynDB.subscribeAll(state.uid, (liveData) => {
        state.data = liveData;
        this.populateWithdrawNetworks();
        this.renderAll();
      });

      // Live ticker for cooldown & competition timer
      setInterval(() => {
        if (!state.data) return;
        if (state.currentScreen === "watch") this.renderWatchScreen();
        if (state.currentScreen === "competition") this.renderCompetitionTimer();
      }, 1000);
    },

    navigate(screenName) {
      window.CynTelegram.haptic("light");
      state.currentScreen = screenName;

      document.querySelectorAll(".screen").forEach((el) => el.classList.remove("active"));
      const target = document.getElementById("screen-" + screenName);
      if (target) target.classList.add("active");

      // Highlight bottom nav
      const navMap = { home: "nav-home", tasks: "nav-tasks", invite: "nav-invite", account: "nav-account" };
      document.querySelectorAll(".nav-item").forEach((el) => el.classList.remove("active"));
      if (navMap[screenName]) {
        const navBtn = document.getElementById(navMap[screenName]);
        if (navBtn) navBtn.classList.add("active");
      }

      window.scrollTo({ top: 0, behavior: "smooth" });
      this.renderAll();
    },

    renderAll() {
      if (!state.data || !state.data.user) return;
      const { user, settings } = state.data;
      const currency = settings.currency || "USDT";
      const appName = settings.appName || "CYN Earn";
      const appHandle = settings.appHandle || "cynearn";
      const refLink = window.CynTelegram.buildReferralLink(user.id, settings);

      document.title = `${appName} — Earn ${currency}`;
      document.querySelectorAll(".currency-lbl").forEach((el) => { el.textContent = currency; });

      // Header & Profile fields
      const displayName = ((user.firstName || "") + " " + (user.lastName || "")).trim() || "USER";
      document.getElementById("homeUserName").textContent = displayName.toUpperCase();
      document.getElementById("invTopName").textContent = displayName.toUpperCase();
      document.getElementById("accName").textContent = displayName.toUpperCase();
      document.getElementById("homeBrandHandle").textContent = appHandle;
      document.getElementById("accWatermark").textContent = appHandle.toUpperCase();
      document.getElementById("accUsername").textContent = user.username ? `@${user.username}` : "Telegram User";
      document.getElementById("accUid").textContent = `#${user.id}`;

      renderAvatar(document.getElementById("homeAvatar"), user);
      renderAvatar(document.getElementById("invTopAvatar"), user);
      renderAvatar(document.getElementById("invCtaAvatar"), user);
      renderAvatar(document.getElementById("accBigAvatar"), user);

      // Balances
      const balStr = state.hideBalance ? "••••••" : fmtUsdt(user.balance);
      const earnedStr = state.hideBalance ? "••••••" : fmtUsdt(user.totalEarned);
      document.getElementById("homeBalanceVal").textContent = balStr;
      document.getElementById("homeTotalEarnedSub").textContent = `Total earned ${earnedStr} ${currency}`;
      document.getElementById("accAvailBal").textContent = fmtUsdt(user.balance);
      document.getElementById("accTotalEarned").textContent = fmtUsdt(user.totalEarned);
      document.getElementById("wdAvailText").textContent = `${fmtUsdt(user.balance)} ${currency}`;

      // Referral Links
      document.getElementById("homeInviteUrl").textContent = refLink;
      document.getElementById("inviteFullUrl").textContent = refLink;

      this.renderWatchScreen();
      this.renderTasksScreen();
      this.renderInviteScreen();
      this.renderCompetitionScreen();
      this.renderLeaderboardScreen();
      this.renderDailyScreen();
      this.renderHistoryScreen();
      this.renderAlertsScreen();
      this.updateWithdrawSummary();
    },

    /* ------------------- WATCH & EARN ------------------- */
    switchAdMode(mode) {
      if (state.isWatchingAd) return;
      state.adMode = mode;
      document.getElementById("tabModeSponsored").classList.toggle("active", mode === "sponsored");
      document.getElementById("tabModeInstant").classList.toggle("active", mode === "instant");
      this.renderWatchScreen();
    },

    renderWatchScreen() {
      const { user, settings } = state.data;
      const currency = settings.currency || "USDT";
      const spRw = Number(settings.sponsoredAdReward ?? 0.002);
      const inRw = Number(settings.instantOfferReward ?? 0.0015);
      const activeRw = state.adMode === "instant" ? inRw : spRw;
      const quota = Math.max(1, Number(settings.dailyAdQuota ?? 20));
      const watched = Number(user.adsWatchedToday || 0);
      const left = Math.max(0, quota - watched);
      const cooldownSec = Number(settings.adCooldownSec ?? 5);
      const elapsedSec = Math.floor((Date.now() - (user.lastAdAt || 0)) / 1000);
      const cdRemaining = Math.max(0, cooldownSec - elapsedSec);

      document.getElementById("watchTodayAmt").textContent = `+${fmtUsdt(user.adEarnedToday || 0, 2)} ${currency}`;
      document.getElementById("lblSponsoredRw").textContent = `+${fmtUsdt(spRw)}`;
      document.getElementById("lblInstantRw").textContent = `+${fmtUsdt(inRw, 4)}`;
      document.getElementById("watchRewardPill").textContent = `+${fmtUsdt(activeRw, state.adMode === "instant" ? 4 : 3)} ${currency}`;

      document.getElementById("watchCardTitle").textContent =
        state.adMode === "instant"
          ? (settings.instantTitle || "Instant Partner Offer")
          : (settings.sponsoredTitle || "Sponsored Banner Ad");

      document.getElementById("watchCardDesc").textContent =
        state.adMode === "instant"
          ? (settings.instantDesc || "Explore partner offer for quick USDT credit")
          : (settings.sponsoredDesc || "View the sponsored ad to earn instant USDT credit");

      const statusEl = document.getElementById("watchStatusText");
      const playBtn = document.getElementById("playAdBtn");
      if (!state.isWatchingAd) {
        if (left <= 0) {
          statusEl.textContent = "QUOTA REACHED";
          playBtn.disabled = true;
        } else if (cdRemaining > 0) {
          statusEl.textContent = `COOLDOWN ${cdRemaining}S`;
          playBtn.disabled = true;
        } else {
          statusEl.textContent = "READY TO CLAIM";
          playBtn.disabled = false;
        }
        document.getElementById("playAdIconWrap").innerHTML =
          `<svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><polygon points="8 5 19 12 8 19 8 5"></polygon></svg>`;
      }

      document.getElementById("quotaCountText").textContent = `${watched} / ${quota}`;
      document.getElementById("quotaLeftText").textContent = `${left} left`;
      document.getElementById("quotaFooterText").textContent = `${cooldownSec}s cooldown · Resets 00:00`;

      // Render 20 vertical bars
      const barCount = Math.min(30, quota);
      const barsEl = document.getElementById("quotaBarsContainer");
      barsEl.style.gridTemplateColumns = `repeat(${barCount}, 1fr)`;
      let barsHtml = "";
      for (let i = 0; i < barCount; i++) {
        barsHtml += `<div class="quota-bar-seg ${i < watched ? "filled" : ""}"></div>`;
      }
      barsEl.innerHTML = barsHtml;
    },

    async handleWatchAd() {
      if (state.isWatchingAd || !state.data) return;
      const { user, settings } = state.data;
      const quota = Number(settings.dailyAdQuota ?? 20);
      if ((user.adsWatchedToday || 0) >= quota) {
        return showToast("Daily quota reached! Come back after 00:00.");
      }

      const cooldownSec = Number(settings.adCooldownSec ?? 5);
      const cdRemaining = Math.max(0, cooldownSec - Math.floor((Date.now() - (user.lastAdAt || 0)) / 1000));
      if (cdRemaining > 0) {
        return showToast(`Please wait ${cdRemaining}s cooldown.`);
      }

      state.isWatchingAd = true;
      const playBtn = document.getElementById("playAdBtn");
      const statusEl = document.getElementById("watchStatusText");
      const iconWrap = document.getElementById("playAdIconWrap");
      playBtn.classList.add("watching");
      statusEl.textContent = "WATCHING AD...";

      try {
        await window.CynAds.showAd({
          mode: state.adMode,
          settings,
          onProgressTick: (secLeft) => {
            statusEl.textContent = `WATCHING · ${secLeft}S`;
            iconWrap.innerHTML = `<span style="font-size:22px;font-weight:800">${secLeft}s</span>`;
          }
        });

        const res = await window.CynDB.claimAdReward(state.uid, state.adMode);
        window.CynTelegram.haptic("success");
        showToast(`+${fmtUsdt(res.reward, 4)} USDT credited!`);
      } catch (err) {
        window.CynTelegram.haptic("error");
        showToast(err.message || "Ad viewing cancelled.");
      } finally {
        state.isWatchingAd = false;
        playBtn.classList.remove("watching");
        this.renderWatchScreen();
      }
    },

    /* ------------------- TASKS & CHANNEL VERIFY ------------------- */
    switchTaskTab(tab) {
      state.taskTab = tab;
      document.getElementById("taskTabAvail").classList.toggle("active", tab === "available");
      document.getElementById("taskTabReview").classList.toggle("active", tab === "review");
      document.getElementById("taskTabDone").classList.toggle("active", tab === "completed");
      this.renderTasksScreen();
    },

    renderTasksScreen() {
      const { user, tasks, userTasks, settings } = state.data;
      const currency = settings.currency || "USDT";
      const allTasks = Object.values(tasks || {})
        .filter((t) => t && t.active !== false)
        .sort((a, b) => (a.order || 99) - (b.order || 99));

      let availList = [];
      let reviewList = [];
      let doneList = [];

      allTasks.forEach((t) => {
        const ut = userTasks && userTasks[t.id];
        if (ut && ut.status === "completed") {
          doneList.push(t);
        } else if (ut && ut.status === "review") {
          reviewList.push(t);
        } else if ((t.remaining ?? 1) > 0) {
          availList.push(t);
        }
      });

      document.getElementById("tasksActiveBadge").textContent = `${availList.length} Active`;
      document.getElementById("tasksTotalEarnedVal").textContent = fmtUsdt(user.taskEarned || 0, 2);
      document.getElementById("tStatAvail").textContent = availList.length;
      document.getElementById("tStatReview").textContent = reviewList.length;
      document.getElementById("tStatDone").textContent = doneList.length;

      const listToRender =
        state.taskTab === "review" ? reviewList : state.taskTab === "completed" ? doneList : availList;

      const container = document.getElementById("tasksListContainer");
      if (!listToRender.length) {
        container.innerHTML = `<div class="empty-box">
          <h4>No ${state.taskTab} tasks</h4>
          <p>${state.taskTab === "available" ? "All active tasks completed! Check back soon for new sponsor tasks." : "Nothing here right now."}</p>
        </div>`;
        return;
      }

      container.innerHTML = listToRender.map((t) => {
        let btnHtml = "";
        if (state.taskTab === "review") {
          btnHtml = `<span class="task-action-btn review-badge">Pending</span>`;
        } else if (state.taskTab === "completed") {
          btnHtml = `<span class="task-action-btn done-badge">Claimed ✓</span>`;
        } else {
          const st = state.startedTasks[t.id];
          if (st && st.status === "counting") {
            btnHtml = `<button class="task-action-btn verify-mode" disabled>${st.sec}s...</button>`;
          } else if (st && st.status === "ready") {
            const label = t.verifyType === "telegram_bot" ? "Verify ✓" : t.verifyType === "manual_review" ? "Submit" : "Claim ✓";
            btnHtml = `<button class="task-action-btn verify-mode" onclick="App.verifyOrClaimTask('${escapeHtml(t.id)}')">${label}</button>`;
          } else {
            btnHtml = `<button class="task-action-btn" onclick="App.startTask('${escapeHtml(t.id)}')">Start</button>`;
          }
        }

        return `<div class="task-card">
          <div class="task-left">
            ${platformIconSvg(t.platform)}
            <div style="min-width:0">
              <div class="task-title">${escapeHtml(t.title)}</div>
              <div class="task-meta">
                <span class="rw">+${fmtUsdt(t.reward, 2)} ${currency}</span> · ${t.remaining ?? 0} left
              </div>
            </div>
          </div>
          ${btnHtml}
        </div>`;
      }).join("");
    },

    startTask(taskId) {
      const task = state.data && state.data.tasks && state.data.tasks[taskId];
      if (!task) return;

      window.CynTelegram.haptic("light");
      window.CynTelegram.openLinkSmart(task.url);

      if (task.verifyType === "auto_timer") {
        state.startedTasks[taskId] = { status: "counting", sec: 6 };
        this.renderTasksScreen();
        const timer = setInterval(() => {
          const cur = state.startedTasks[taskId];
          if (!cur) return clearInterval(timer);
          cur.sec -= 1;
          if (cur.sec <= 0) {
            cur.status = "ready";
            clearInterval(timer);
          }
          this.renderTasksScreen();
        }, 1000);
      } else {
        state.startedTasks[taskId] = { status: "ready" };
        this.renderTasksScreen();
        if (task.verifyType === "telegram_bot") {
          showToast("Join the channel, then tap Verify ✓");
        }
      }
    },

    async verifyOrClaimTask(taskId) {
      const task = state.data && state.data.tasks && state.data.tasks[taskId];
      if (!task) return;

      if (task.verifyType === "manual_review") {
        state.pendingProofTask = task;
        document.getElementById("proofModalTitle").textContent = `Verify: ${task.title}`;
        document.getElementById("proofTextInput").value = "";
        document.getElementById("proofModal").classList.add("open");
        return;
      }

      if (task.verifyType === "telegram_bot") {
        showToast("Checking Telegram channel membership...");
        const check = await window.CynTelegram.verifyChannelJoin(task, state.uid, state.data.settings);
        if (!check.joined) {
          window.CynTelegram.haptic("error");
          return showToast(check.message || "Please join the channel first!");
        }
      }

      try {
        const res = await window.CynDB.completeOrSubmitTask(state.uid, task, "instant");
        delete state.startedTasks[taskId];
        window.CynTelegram.haptic("success");
        showToast(`+${fmtUsdt(res.reward, 2)} USDT Task Reward Claimed!`);
      } catch (err) {
        showToast(err.message || "Could not complete task.");
      }
    },

    closeProofModal() {
      state.pendingProofTask = null;
      document.getElementById("proofModal").classList.remove("open");
    },

    async confirmProofSubmit() {
      const task = state.pendingProofTask;
      if (!task) return;
      const proof = document.getElementById("proofTextInput").value.trim();
      if (!proof) return showToast("Please enter your @username or proof link!");

      try {
        await window.CynDB.completeOrSubmitTask(state.uid, task, "review", proof);
        delete state.startedTasks[task.id];
        this.closeProofModal();
        window.CynTelegram.haptic("success");
        showToast("Submitted for Admin review!");
      } catch (err) {
        showToast(err.message || "Submission error.");
      }
    },

    /* ------------------- INVITE SCREEN ------------------- */
    switchInviteTab(tab) {
      state.inviteTab = tab;
      document.getElementById("invTabActive").classList.toggle("active", tab === "active");
      document.getElementById("invTabPending").classList.toggle("active", tab === "pending");
      this.renderInviteScreen();
    },

    renderInviteScreen() {
      const { user, referrals, settings } = state.data;
      const appName = settings.appName || "Cynearn";
      const refBonus = fmtUsdt(settings.referralBonus ?? 0.02, 2);
      const commPct = Number(settings.referralCommissionPercent ?? 10);

      document.getElementById("invCountVal").textContent = user.invitesCount || 0;
      document.getElementById("invEarnedVal").textContent = fmtUsdt(user.referralEarned || 0, 2);
      document.getElementById("inviteCtaHeading").textContent = `Invite to ${appName}`;
      document.getElementById("inviteCtaSub").textContent =
        `Share your personal invite link to bring people to ${appName}. Earn +${refBonus} USDT per active friend + ${commPct}% commission!`;

      const refList = Object.values(referrals || {}).sort((a, b) => (b.joinedAt || 0) - (a.joinedAt || 0));
      const filtered = refList.filter((r) =>
        state.inviteTab === "pending" ? r.status === "pending" : r.status === "active"
      );

      const box = document.getElementById("invitedListContainer");
      if (!filtered.length) {
        box.innerHTML = `<div class="empty-box">
          <div class="empty-ico">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"></path><circle cx="10" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path></svg>
          </div>
          <h4>No ${state.inviteTab} invites yet</h4>
          <p>Invited friends become active here once they complete tasks and become active users</p>
        </div>`;
        return;
      }

      box.innerHTML = `<div class="list-stack">` + filtered.map((r) => `
        <div class="list-item-card">
          <div>
            <div style="font-weight:700;font-size:14px">${escapeHtml(r.name || "User")}</div>
            <div style="font-size:12px;color:var(--text-secondary)">${r.username ? "@" + escapeHtml(r.username) : "#" + escapeHtml(r.uid)}</div>
          </div>
          <div style="text-align:right">
            <div class="tx-amt pos">+${fmtUsdt(r.earnedForReferrer || 0, 3)} USDT</div>
            <span class="status-pill ${r.status === "active" ? "completed" : "pending"}">${escapeHtml(r.status)}</span>
          </div>
        </div>
      `).join("") + `</div>`;
    },

    copyRefLink() {
      if (!state.data) return;
      const link = window.CynTelegram.buildReferralLink(state.data.user.id, state.data.settings);
      navigator.clipboard.writeText(link).then(() => {
        window.CynTelegram.haptic("success");
        showToast("Invite link copied!");
      }).catch(() => showToast(link));
    },

    shareRefLink() {
      if (!state.data) return;
      const link = window.CynTelegram.buildReferralLink(state.data.user.id, state.data.settings);
      window.CynTelegram.shareInviteOnTelegram(link, state.data.settings.appName);
    },

    copyUid() {
      if (!state.data) return;
      navigator.clipboard.writeText(state.data.user.id).then(() => showToast("User ID copied!"));
    },

    /* ------------------- WITHDRAW USDT ------------------- */
    populateWithdrawNetworks() {
      const sel = document.getElementById("withdrawNetworkSelect");
      if (!sel || !state.data) return;
      const nets = (state.data.settings.withdrawNetworks || []).filter((n) => n.active !== false);
      const prevVal = sel.value;
      sel.innerHTML = nets.map((n) => `<option value="${escapeHtml(n.id)}">Network: ${escapeHtml(n.name)}</option>`).join("");
      if (prevVal && nets.some((n) => n.id === prevVal)) sel.value = prevVal;
      this.onNetworkChange();
    },

    getSelectedNetwork() {
      const sel = document.getElementById("withdrawNetworkSelect");
      const nets = (state.data && state.data.settings.withdrawNetworks) || [];
      return nets.find((n) => n.id === (sel && sel.value)) || nets[0] || {
        id: "trc20",
        name: "TRON (TRC20)",
        min: 10,
        fee: 0,
        placeholder: "Enter TRON (TRC20) Address"
      };
    },

    onNetworkChange() {
      const net = this.getSelectedNetwork();
      const addrInput = document.getElementById("wdAddressInput");
      if (addrInput) addrInput.placeholder = net.placeholder || `Enter ${net.name} Address`;
      this.updateWithdrawSummary();
    },

    setWithdrawQuick(val) {
      if (!state.data) return;
      const net = this.getSelectedNetwork();
      const inp = document.getElementById("wdAmountInput");
      if (val === "min") inp.value = Number(net.min || 10);
      else if (val === "max") inp.value = Number(state.data.user.balance || 0);
      else inp.value = Number(val);
      this.updateWithdrawSummary();
    },

    updateWithdrawSummary() {
      const net = this.getSelectedNetwork();
      const rawAmt = Number(document.getElementById("wdAmountInput").value || 0);
      const fee = Number(net.fee || 0);
      const netRecv = Math.max(0, rawAmt - fee);

      document.getElementById("wdMinInfo").textContent = `${Number(net.min || 10).toFixed(2)} USDT`;
      document.getElementById("wdFeeInfo").textContent = `${fee.toFixed(2)} USDT`;
      document.getElementById("wdNetReceiveInfo").textContent = `${fmtUsdt(netRecv, 2)} USDT`;
    },

    async submitWithdrawal() {
      if (!state.data) return;
      const net = this.getSelectedNetwork();
      const amt = Number(document.getElementById("wdAmountInput").value || 0);
      const address = document.getElementById("wdAddressInput").value.trim();
      const minAmt = Number(net.min || state.data.settings.minWithdrawUsdt || 10);

      if (!amt || amt <= 0) return showToast("Enter a valid USDT amount!");
      if (amt < minAmt) return showToast(`Minimum withdrawal for ${net.short || net.name} is ${minAmt} USDT!`);
      if (amt > Number(state.data.user.balance || 0)) return showToast("Insufficient available USDT balance!");
      if (!address || address.length < 5) return showToast("Please enter a valid destination address or UID!");

      const btn = document.getElementById("submitWithdrawBtn");
      btn.disabled = true;
      btn.textContent = "Processing...";

      try {
        const wdRecord = await window.CynDB.createWithdrawal(state.uid, {
          networkId: net.id,
          networkName: net.name,
          amount: amt,
          fee: Number(net.fee || 0),
          address
        });

        // Send Telegram Bot chat messages to User & Admin
        await window.CynTelegram.sendWithdrawalNotifications(wdRecord, state.data.settings);

        document.getElementById("wdAmountInput").value = "";
        document.getElementById("wdAddressInput").value = "";
        window.CynTelegram.haptic("success");
        showToast("Withdrawal requested! Details sent to Telegram chat.");
        this.navigate("history");
      } catch (err) {
        window.CynTelegram.haptic("error");
        showToast(err.message || "Withdrawal failed.");
      } finally {
        btn.disabled = false;
        btn.textContent = "Request Withdrawal";
      }
    },

    /* ------------------- COMPETITION & LEADERBOARD ------------------- */
    switchCompTab(tab) {
      state.compTab = tab;
      document.getElementById("compTabLive").classList.toggle("active", tab === "live");
      document.getElementById("compTabHist").classList.toggle("active", tab === "history");
      document.getElementById("compLiveView").style.display = tab === "live" ? "block" : "none";
      document.getElementById("compHistoryView").style.display = tab === "history" ? "block" : "none";
    },

    renderCompetitionTimer() {
      const comp = state.data && state.data.competition;
      const el = document.getElementById("compEndsPill");
      if (!comp || !el) return;
      const diff = Math.max(0, (comp.endsAt || 0) - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      el.textContent = diff > 0 ? `Ends in ${d}d ${h}h ${m}m` : "Ended";
    },

    renderCompetitionScreen() {
      const { user, competition, allUsers } = state.data;
      if (!competition) return;
      this.renderCompetitionTimer();

      document.getElementById("compTitleSub").textContent = competition.title || "1000$ Weekly Referral Sprint";
      document.getElementById("compTotalPool").textContent = competition.totalPrize || "1,000.00";
      document.getElementById("compPrize1").textContent = competition.prize1 || "$400";
      document.getElementById("compPrize2").textContent = competition.prize2 || "$200";
      document.getElementById("compPrize3").textContent = competition.prize3 || "$150";
      document.getElementById("compExtraTiers").textContent = competition.extraTiersText || "+47 more prize tiers";
      document.getElementById("compYourInvites").textContent = `${user.invitesCount || 0} active invites`;

      // Combine real users with invites > 0 + featured leaders
      const mergedMap = new Map();
      (competition.featuredLeaders || []).forEach((f) => {
        mergedMap.set(f.uid, { ...f });
      });
      Object.values(allUsers || {}).forEach((u) => {
        if ((u.invitesCount || 0) > 0) {
          mergedMap.set(u.id, {
            uid: u.id,
            name: ((u.firstName || "") + " " + (u.lastName || "")).trim() || "User",
            invites: u.invitesCount || 0,
            prize: "",
            avatarSeed: (u.firstName || "U").charAt(0).toUpperCase()
          });
        }
      });

      const ranked = Array.from(mergedMap.values()).sort((a, b) => (b.invites || 0) - (a.invites || 0));
      const myIdx = ranked.findIndex((r) => r.uid === user.id);
      document.getElementById("compYourRank").textContent = myIdx >= 0 ? `#${myIdx + 1}` : "—";

      const p1 = ranked[0] || { name: "—", invites: 0, prize: competition.prize1 || "400 USDT", avatarSeed: "1" };
      const p2 = ranked[1] || { name: "—", invites: 0, prize: competition.prize2 || "200 USDT", avatarSeed: "2" };
      const p3 = ranked[2] || { name: "—", invites: 0, prize: competition.prize3 || "150 USDT", avatarSeed: "3" };

      document.getElementById("compPodiumContainer").innerHTML = `
        <div class="podium-item second">
          <div class="podium-avatar-ring">${escapeHtml(p2.avatarSeed || p2.name.charAt(0))}<div class="rank-diamond"><span>2</span></div></div>
          <div class="podium-name">${escapeHtml(p2.name)}</div>
          <div class="podium-invites">${p2.invites} invites</div>
          <div class="podium-prize">${escapeHtml(p2.prize || "200 USDT")}</div>
        </div>
        <div class="podium-item first">
          <div class="podium-avatar-ring">${escapeHtml(p1.avatarSeed || p1.name.charAt(0))}<div class="rank-diamond"><span>1</span></div></div>
          <div class="podium-name">${escapeHtml(p1.name)}</div>
          <div class="podium-invites">${p1.invites} invites</div>
          <div class="podium-prize">${escapeHtml(p1.prize || "400 USDT")}</div>
        </div>
        <div class="podium-item third">
          <div class="podium-avatar-ring">${escapeHtml(p3.avatarSeed || p3.name.charAt(0))}<div class="rank-diamond"><span>3</span></div></div>
          <div class="podium-name">${escapeHtml(p3.name)}</div>
          <div class="podium-invites">${p3.invites} invites</div>
          <div class="podium-prize">${escapeHtml(p3.prize || "150 USDT")}</div>
        </div>
      `;

      document.getElementById("compRestList").innerHTML = ranked.slice(3, 12).map((r, i) => `
        <div class="list-item-card">
          <div style="display:flex;align-items:center;gap:12px">
            <span style="width:26px;font-weight:800;color:var(--text-secondary)">#${i + 4}</span>
            <div>
              <div style="font-weight:700;font-size:14px">${escapeHtml(r.name)}</div>
              <div style="font-size:12px;color:var(--text-secondary)">${r.invites} active invites</div>
            </div>
          </div>
          <div style="color:var(--accent);font-weight:700;font-size:13px">${escapeHtml(r.prize || "Prize Tier")}</div>
        </div>
      `).join("");

      document.getElementById("compHistoryList").innerHTML = (competition.history || []).map((h) => `
        <div class="list-item-card">
          <div>
            <div style="font-weight:700;font-size:14px">${escapeHtml(h.title)}</div>
            <div style="font-size:12px;color:var(--text-secondary)">Winner: ${escapeHtml(h.winner)} (${h.invites} invites)</div>
          </div>
          <div style="text-align:right">
            <div style="color:var(--accent);font-weight:700;font-size:13px">${escapeHtml(h.pool)}</div>
            <div style="font-size:11px;color:var(--text-muted)">${escapeHtml(h.endedDate)}</div>
          </div>
        </div>
      `).join("");
    },

    renderLeaderboardScreen() {
      const { allUsers } = state.data;
      const usersArr = Object.values(allUsers || {})
        .sort((a, b) => (b.totalEarned || 0) - (a.totalEarned || 0))
        .slice(0, 25);

      const el = document.getElementById("leaderboardContainer");
      el.innerHTML = usersArr.map((u, idx) => `
        <div class="list-item-card">
          <div style="display:flex;align-items:center;gap:12px">
            <span style="width:26px;font-weight:800;color:${idx < 3 ? "var(--gold)" : "var(--text-secondary)"}">#${idx + 1}</span>
            <div>
              <div style="font-weight:700;font-size:14px">${escapeHtml(u.firstName || "User")}</div>
              <div style="font-size:12px;color:var(--text-secondary)">${u.invitesCount || 0} invites</div>
            </div>
          </div>
          <div class="tx-amt pos">${fmtUsdt(u.totalEarned || 0)} USDT</div>
        </div>
      `).join("");
    },

    /* ------------------- DAILY GIFT & PROMO ------------------- */
    renderDailyScreen() {
      const { user, settings } = state.data;
      const rewards = settings.dailyGiftRewards || [0.002, 0.004, 0.006, 0.008, 0.01, 0.015, 0.025];
      const streak = user.dailyStreak || 0;
      const canClaim = Date.now() - (user.lastDailyClaimAt || 0) >= 24 * 3600 * 1000;

      const grid = document.getElementById("dailyStreakGrid");
      grid.innerHTML = rewards.slice(0, 7).map((rw, idx) => {
        const dayNum = idx + 1;
        const isClaimed = !canClaim && dayNum <= streak;
        const isCurrent = canClaim && dayNum === ((streak % 7) + 1);
        return `<div class="streak-day ${dayNum === 7 ? "day-7" : ""} ${isClaimed ? "claimed" : ""} ${isCurrent ? "current" : ""}">
          <div class="d-lbl">Day ${dayNum}</div>
          <div class="d-val">+${fmtUsdt(rw)}</div>
        </div>`;
      }).join("");

      const btn = document.getElementById("claimDailyBtn");
      btn.disabled = !canClaim;
      btn.textContent = canClaim ? "Claim Today's Gift" : "Already Claimed Today ✓";
    },

    async handleClaimDaily() {
      try {
        const res = await window.CynDB.claimDailyGift(state.uid);
        window.CynTelegram.haptic("success");
        showToast(`Day ${res.day} Gift: +${fmtUsdt(res.reward)} USDT!`);
      } catch (err) {
        showToast(err.message);
      }
    },

    async handleRedeemPromo() {
      const inp = document.getElementById("promoCodeInput");
      try {
        const res = await window.CynDB.redeemPromo(state.uid, inp.value);
        inp.value = "";
        window.CynTelegram.haptic("success");
        showToast(`Code ${res.code} Redeemed: +${fmtUsdt(res.reward)} USDT!`);
      } catch (err) {
        window.CynTelegram.haptic("error");
        showToast(err.message);
      }
    },

    /* ------------------- HISTORY & ALERTS ------------------- */
    switchHistoryTab(tab) {
      state.historyTab = tab;
      document.getElementById("histTabAll").classList.toggle("active", tab === "all");
      document.getElementById("histTabEarn").classList.toggle("active", tab === "earn");
      document.getElementById("histTabWd").classList.toggle("active", tab === "withdraw");
      this.renderHistoryScreen();
    },

    renderHistoryScreen() {
      const txs = Object.values(state.data.transactions || {})
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      const filtered = txs.filter((t) => {
        if (state.historyTab === "withdraw") return t.type === "withdraw";
        if (state.historyTab === "earn") return t.type !== "withdraw";
        return true;
      });

      const el = document.getElementById("historyListContainer");
      if (!filtered.length) {
        el.innerHTML = `<div class="empty-box"><h4>No transactions yet</h4><p>Your USDT earnings and withdrawals will appear here.</p></div>`;
        return;
      }

      el.innerHTML = filtered.map((t) => {
        const isPos = Number(t.amount) >= 0;
        const dt = new Date(t.createdAt || Date.now()).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
        return `<div class="list-item-card">
          <div>
            <div style="font-weight:700;font-size:13.5px;margin-bottom:3px">${escapeHtml(t.title)}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${dt}</div>
          </div>
          <div style="text-align:right">
            <div class="tx-amt ${isPos ? "pos" : "neg"}">${isPos ? "+" : ""}${fmtUsdt(t.amount)} USDT</div>
            <span class="status-pill ${escapeHtml(t.status || "completed")}">${escapeHtml(t.status || "completed")}</span>
          </div>
        </div>`;
      }).join("");
    },

    renderAlertsScreen() {
      const alerts = Object.values(state.data.alerts || {})
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const el = document.getElementById("alertsListContainer");
      if (!alerts.length) {
        el.innerHTML = `<div class="empty-box"><h4>No alerts</h4><p>Official updates will appear here.</p></div>`;
        return;
      }
      el.innerHTML = alerts.map((a) => `
        <div class="list-item-card" style="display:block">
          <div style="font-weight:700;font-size:14.5px;margin-bottom:5px;color:var(--accent)">${escapeHtml(a.title)}</div>
          <div style="font-size:13px;color:#d6e4e4;line-height:1.45;margin-bottom:6px">${escapeHtml(a.body)}</div>
          <div style="font-size:11px;color:var(--text-muted)">${new Date(a.createdAt || Date.now()).toLocaleString()}</div>
        </div>
      `).join("");
    },

    openSupport() {
      const url = (state.data && state.data.settings.supportUrl) || "https://t.me/telegram";
      window.CynTelegram.openLinkSmart(url);
    },

    openCommunity() {
      const url = (state.data && state.data.settings.communityUrl) || "https://t.me/telegram";
      window.CynTelegram.openLinkSmart(url);
    }
  };

  window.App = App;
  document.addEventListener("DOMContentLoaded", () => App.init());
})();
