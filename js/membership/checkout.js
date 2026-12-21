import { createInvitePanel } from "./invites.js?release=20261221-aeris-v70-accounts";
import { displayLanguage } from "../core/locale.js?release=20261221-aeris-v70-accounts";
import { messages } from "../core/messages.js?release=20261221-aeris-v70-accounts";
import { t, setMessageText } from "../core/i18n.js?release=20261221-aeris-v70-accounts";
import { API_GET_TIMEOUT_MS, STATUS_TIMEOUT_MS } from "../core/config.js?release=20261221-aeris-v70-accounts";
import { responseMessage, fetchWithTimeout, isCanonicalSessionFailure } from "../core/api.js?release=20261221-aeris-v70-accounts";
import { accountSessionHeaders, requestNativeSessionRefresh } from "../core/session.js?release=20261221-aeris-v70-accounts";
import { $, escapeHtml, formatLocalDateTime } from "../core/ui.js?release=20261221-aeris-v70-accounts";
import { prefersReducedMotion, captureFlipSnapshot, playFlipSnapshot } from "../core/motion.js?release=20261221-aeris-v70-accounts";
import { entitlementLabel, membershipLabel } from "./account.js?release=20261221-aeris-v70-accounts";
import {
  MEMBERSHIP_GOALS, MEMBERSHIP_PLAN_ORDER, membershipGoalAllowsPlan, membershipGoalForPlan,
  normalizedMembershipGoal, planDetails as planDetailsModel,
} from "./plans.js?release=20261221-aeris-v70-accounts";
import {
  DEFAULT_PAYMENT_METHODS, normalizedPaymentMethod as normalizedPaymentMethodModel,
  paymentMethodLabel as paymentMethodLabelModel, paymentStatusLabel,
} from "./recharge.js?release=20261221-aeris-v70-accounts";

import { checkoutBalance } from './wallet.js?release=20261221-aeris-v70-accounts';
export function createCheckout(host) {
  const {
    state, clearSession, accountEntitlements, accountMembershipSummary, isSuperAdmin, isAdmin,
    applyAccount, renderAccountMembershipTab, closeModal, showAuth, showMembership, api, apiGet,
  } = host;
  let selectedMembershipGoal = "";
  let selectedRechargePlan = "";
  let currentPaymentOrder = null;
  let membershipPlans = [];
  let showAllMembershipPlans = false;
  const MEMBERSHIP_VIEWS = Object.freeze({ PLANS: "plans", CHECKOUT: "checkout", ORDERS: "orders" });
  const MEMBERSHIP_CARD_FAMILIES = Object.freeze([
    {
      id: "single",
      section: "recommended",
      get title() { return t('plans.single'); },
      get subtitle() { return t('plans.singleHint'); },
      defaultPlan: "trial_single_language",
      variants: [
        { get label() { return t('plans.one'); }, planCode: "trial_single_language" },
        { get label() { return t('userAdmin.notifications'); }, planCode: "notification_archive_access" },
        { get label() { return t('search.finance'); }, planCode: "finance_monthly" },
      ],
    },
    {
      id: "tools",
      section: "recommended",
      get title() { return t('plans.tools'); },
      get subtitle() { return t('plans.toolsHint'); },
      defaultPlan: "tools_monthly",
      variants: [],
    },
    {
      id: "bilingual",
      section: "extra",
      get title() { return t('plans.dual'); },
      get subtitle() { return t('plans.dualHint'); },
      defaultPlan: "dual_language_monthly",
      variants: [
        { get label() { return t('plans.monthly'); }, planCode: "dual_language_monthly" },
      ],
    },
    {
      id: "all",
      section: "recommended",
      get title() { return t('plans.full'); },
      get subtitle() { return t('plans.fullHint'); },
      defaultPlan: "all_access_monthly",
      recommended: true,
      variants: [
        { get label() { return t('plans.monthly'); }, planCode: "all_access_monthly" },
      ],
    },
  ]);
  const membershipCardSelections = {
    single: "trial_single_language",
    tools: "tools_monthly",
    bilingual: "dual_language_monthly",
    all: "all_access_monthly",
  };
  const expandedCardDetailsFamilies = new Set();
  let membershipViewState = MEMBERSHIP_VIEWS.PLANS;
  let membershipOrderHistory = [];
  let membershipOrderHistoryLoaded = false;
  let membershipOrderHistoryError = "";
  let paymentMethods = [];
  let cycles = [];
  let operations = [];
  let gifts = [];
  let reviewedCode = "";
  let submitting = false;

  function hasPermanentAccess() {
    return state.account?.memberships?.some(m => m.plan_code === "all_access_lifetime");
  }

  const showInvites = createInvitePanel(host);
  function updateCycles(data) {
    if ('invitation' in data || !Object.keys(data).length) showInvites(data.invitation);
    cycles = data.subscriptions || [];
    operations = data.operations || [];
    gifts = data.gifts || [];
    renderCycles();
  }

  function renderCycles() {
    const box = $("membershipCycles");
    if (!box) return;
    const rows = cycles.filter(row => row.enabled || Date.parse(row.due) > Date.now());
    const orders = operations.filter(o => o.kind !== "direct" || o.credited || o.state === "pending");
    $("membershipRenewals").classList.toggle("hidden", !rows.length && !orders.length && !gifts.length);
    $("membershipGifts").innerHTML = gifts.length ? `<h3>${t("member.history")}</h3>` + gifts.map(g => {
      const language = g.language ? " · " + t(g.language === "english" ? "nav.english" : "nav.japanese") : "";
      const period = g.status === "cancelled" ? t("checkout.closed") : formatLocalDateTime(g.starts_at) + " – " + formatLocalDateTime(g.expires_at);
      return `<p>${escapeHtml(formatLocalDateTime(g.redeemed))} · ${escapeHtml(membershipLabel(g.plan) + language)}
        · ${t("member.duration", {days:g.days})}<br>${escapeHtml(period)}</p>`;
    }).join("") : "";
    box.innerHTML = rows.map(row => {
      const language = row.language ? " · " + t(row.language === "english" ? "nav.english" : "nav.japanese") : "";
      return `<div class="membership-action"><span>${escapeHtml(membershipLabel(row.plan) + language)}
        · ${escapeHtml(formatLocalDateTime(row.due))} · ${t(row.enabled ? "member.on" : "member.ended")}</span>
        <button type="button" class="button-secondary" data-renew="${escapeHtml(row.membership_id)}"
        ${hasPermanentAccess() ? "disabled" : ""}>${t(row.enabled ? "member.stop" : "member.start")}</button></div>`;
    }).join("") + orders.map(o => {
      const status = t(o.state === "applied" ? "checkout.enabled" : o.state === "pending" ? "member.pending" : "member.declined");
      const credit = o.credited ? " · " + t("member.refund") + " " + o.credited / 1e6 + " CNY" : "";
      return `<div class="membership-action"><span>${escapeHtml(formatLocalDateTime(o.created))} · ${escapeHtml(membershipLabel(o.plan))}
        · ${o.amount / 1e6} CNY · ${escapeHtml(status + credit)}</span></div>`;
    }).join("");
  }

  $("membershipCycles")?.addEventListener("click", async event => {
    const button = event.target.closest("[data-renew]");
    const row = cycles.find(s => s.membership_id === button?.dataset.renew);
    if (!row || button.disabled) return;
    const account = state.account;
    button.disabled = true;
    const output = $("membershipCycleStatus");
    output.textContent = t("checkout.processing");
    try {
      const result = await api("/api/membership/renewal", { membership_id: row.membership_id, enabled: !row.enabled });
      if (state.account?.id !== account.id) return;
      updateCycles(result);
      setMessageText(output, row.enabled ? "member.ended" : "member.on");
    } catch (error) {
      output.textContent = error.message;
      button.disabled = false;
    }
  });

  function resetGift() {
    reviewedCode = "";
    setMessageText($("membershipRedeem").querySelector("button"), "member.preview");
    setMessageText($("membershipRedeemResult"), "");
  }
  $("membershipCode")?.addEventListener("input", resetGift);
  $("membershipRedeem")?.addEventListener("submit", async event => {
    event.preventDefault();
    const field = $("membershipCode");
    const output = $("membershipRedeemResult");
    const button = event.currentTarget.querySelector("button");
    const accountId = state.account?.id;
    if (button.disabled || !accountId) return;
    button.disabled = true;
    output.textContent = t("checkout.processing");
    try {
      const code = field.value.trim();
      if (!reviewedCode || code !== reviewedCode) {
        const gift = await api("/api/membership/gift-preview", { code });
        if (field.value.trim() !== code || state.account?.id !== accountId) return;
        reviewedCode = code;
        const language = gift.language ? " · " + t(gift.language === "english" ? "nav.english" : "nav.japanese") : "";
        output.textContent = [membershipLabel(gift.plan) + language, t("member.duration", {days:gift.days}),
          planConciseFeaturesFor({code:gift.plan})[0], t("member.giftTerms")].join(" · ");
        setMessageText(button, "member.redeem");
        return;
      }
      await api("/api/membership/redeem", { code });
      if (state.account?.id !== accountId) return;
      field.value = "";
      resetGift();
      setMessageText(output, "member.redeemed");
      await refreshMembership(accountId);
    } catch (error) {
      output.textContent = error.message;
    } finally { button.disabled = false; }
  });

  async function refreshMembership(accountId) {
    const me = await apiGet("/api/me");
    if (state.account?.id !== accountId || me?.account?.id !== accountId) return;
    applyAccount(me.account);
    renderMembershipPlans();
    await refreshOrderHistory();
  }
  let selectedPaymentMethod = "";
  let paymentQrObjectUrl = "";
  let paymentQrController = null;
  let membershipPlansPromise = null;
  let membershipModalLoadSequence = 0;
  let membershipModalController = null;

  const reviewedPlanNames = {
    legacy_all_monthly: 'plans.monthlyLegacy',
    legacy_all_lifetime: 'plans.lifetimeLegacy',
    all_access_lifetime: 'userAdmin.lifetime',
    all_access_monthly: 'userAdmin.all',
    japanese_lifetime: 'userAdmin.lifetimeDual',
    dual_language_monthly: 'userAdmin.dual',
    tools_monthly: 'userAdmin.tools',
    finance_monthly: 'userAdmin.finance',
    notification_archive_access: 'userAdmin.notifications',
    trial_single_language: 'userAdmin.single',
  };
  function planDisplayName(code, original) {
    const key = Object.hasOwn(reviewedPlanNames,code) && reviewedPlanNames[code];
    return key && messages[key][0]===original ? t(key) : original || membershipLabel(code);
  }
  function planDescription(item) {
    const key = 'planDescription.'+item.code;
    return Object.hasOwn(messages,key) && MEMBERSHIP_PLAN_ORDER.includes(item.code) ? t(key) : item.description || '';
  }

  function planDetails(plan) {
    return planDetailsModel(membershipPlans, plan);
  }

  function membershipGoalForCurrentContext() {
    if (location.pathname.startsWith("/finance")) return "finance";
    if (location.pathname.startsWith("/tools")) return "tools";
    if (host.currentProject === "english" || state.quizLanguage === "english") return "english";
    if (host.currentProject === "japanese" || state.quizLanguage === "japanese") return "japanese";
    return "";
  }

  function updateMembershipPurchaseSummary() {
    const wallet = selectedPaymentMethod === "wallet";
    checkoutBalance($("membershipWalletBalance"),state,apiGet,wallet ? membershipPlans.find(p=>p.code===selectedRechargePlan) : null);
    setMessageText($("submitRechargeBtn"), wallet ? "member.walletPay" : "billing.create");
    setMessageText(document.querySelector("#membershipModal .gpt-checkout-review-tip"), wallet ? "member.available" : "billing.activation");
    $("membershipUpgradeNote").classList.toggle("hidden", selectedRechargePlan !== "all_access_monthly");
    const summary = $("purchaseSummary");
    if (!summary) return;
    if (!selectedRechargePlan) {
      summary.innerHTML = `<div class="checkout-summary-total"><span>${escapeHtml(t('billing.due'))}</span><strong>${escapeHtml(t('checkout.choosePlan'))}</strong></div>`;
      return;
    }
    const item = membershipPlans.find((candidate) => candidate.code === selectedRechargePlan);
    const [name, priceText] = planDetails(selectedRechargePlan);
    const priceDisplay = item ? `${Number(item.price).toFixed(2)} ${item.currency || "CNY"}` : priceText;
    const periodLabel = item?.lifetime ? t('checkout.lifetime') : t('member.cycle');
    const method = normalizedPaymentMethod(selectedPaymentMethod);
    summary.innerHTML = `<div class="checkout-summary-line"><span>${escapeHtml(t('checkout.chosen'))}</span><span>${escapeHtml(planDisplayName(selectedRechargePlan,name))}</span></div>
    <div class="checkout-summary-line"><span>${escapeHtml(t('checkout.cycle'))}</span><span>${escapeHtml(periodLabel)}</span></div>
    <div class="checkout-summary-line"><span>${escapeHtml(t('billing.payment'))}</span><span>${escapeHtml(method ? paymentMethodLabel(method) : t('checkout.payChoice'))}</span></div>
    <div class="checkout-summary-total"><span>${escapeHtml(t('billing.due'))}</span><strong>${escapeHtml(priceDisplay)}</strong></div>`;
  }

  function normalizedPaymentMethod(value) {
    return normalizedPaymentMethodModel(value, paymentMethods);
  }

  function paymentMethodLabel(value) {
    return paymentMethodLabelModel(value, paymentMethods);
  }

  function syncRechargeSubmitState() {
    const submitBtn = $("submitRechargeBtn");
    if (!submitBtn) return;
    const hasActiveOrder = Boolean(currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status));
    const agreed = Boolean($("paymentAgreementCheckbox")?.checked);
    submitBtn.disabled = submitting || hasPermanentAccess() || hasActiveOrder || !selectedRechargePlan || !selectedPaymentMethod || !agreed;
  }

  function renderPaymentMethods() {
    const list = $("paymentMethodList");
    if (!list) return;
    const methods = paymentMethods.length ? paymentMethods : DEFAULT_PAYMENT_METHODS;
    selectedPaymentMethod = normalizedPaymentMethod(selectedPaymentMethod);
    list.innerHTML = methods.map((item) => `<label class="gpt-payment-method-card ${item.code === selectedPaymentMethod ? "selected" : ""}">
    <input type="radio" name="paymentMethod" value="${escapeHtml(item.code)}" ${item.code === selectedPaymentMethod ? "checked" : ""} />
    <span class="gpt-payment-method-title">${escapeHtml(paymentMethodLabel(item.code))}</span>
  </label>`).join("");
    list.querySelectorAll('input[name="paymentMethod"]').forEach((input) => {
      input.addEventListener("change", () => {
        selectedPaymentMethod = normalizedPaymentMethod(input.value);
        list.querySelectorAll(".gpt-payment-method-card").forEach((card) => {
          card.classList.toggle("selected", Boolean(card.querySelector("input:checked")));
        });
        updateMembershipPurchaseSummary();
        syncRechargeSubmitState();
        if (selectedPaymentMethod === "wallet") setMessageText($("rechargeMessage"), "");
        else if (selectedPaymentMethod) setMessageText($('rechargeMessage'),'checkout.selected',()=>({method:paymentMethodLabel(selectedPaymentMethod)}));
        else setMessageText($('rechargeMessage'),'checkout.choose');
      });
    });
  }

  const MEMBERSHIP_VIEW_PANELS = Object.freeze({
    plans: "membershipPlansView",
    checkout: "membershipCheckoutView",
    orders: "membershipOrdersView",
  });

  function planCardFamilyForCode(planCode) {
    return MEMBERSHIP_CARD_FAMILIES.find((family) =>
      family.defaultPlan === planCode || family.variants.some((v) => v.planCode === planCode),
    ) || null;
  }

  function planConciseFeaturesFor(item) {
    if (!item) return [];
    const summaryMap = {
      trial_single_language: [
        t('plans.singleCourse'),
        t('plans.study'),
        t('plans.singleLimit'),
      ],
      notification_archive_access: [
        t('plans.archive'),
        t('plans.snapshots'),
        t('plans.androidOnly'),
      ],
      finance_monthly: [
        t('plans.ledger'),
        t('plans.reports'),
        t('plans.financeLimit'),
      ],
      tools_monthly: [
        t('plans.toolAccess'),
        t('plans.presets'),
        t('plans.toolLimit'),
      ],
      dual_language_monthly: [
        t('plans.dualStudy'),
        t('plans.dualReview'),
        t('plans.dualLimit'),
      ],
      japanese_lifetime: [
        t('plans.dualLifetime'),
        t('plans.dualHistory'),
        t('plans.dualExcluded'),
      ],
      all_access_monthly: [
        t('plans.allStudy'),
        t('plans.allTools'),
        t('plans.allFinance'),
      ],
      all_access_lifetime: [
        t('plans.lifetime'),
        t('plans.lifetimeArchive'),
        t('plans.lifetimeFuture'),
      ],
    };
    if (summaryMap[item.code]) return summaryMap[item.code];
    const entitlements = Array.isArray(item.entitlements) ? item.entitlements : [];
    return entitlements.slice(0, 4).map((code) => entitlementLabel(code));
  }

  function planFullEntitlementsFor(item) {
    if (!item) return [];
    const curatedFullMap = {
      trial_single_language: [
        t('plans.chooseOne'),
        t('plans.oneMonth'),
        t('plans.excluded'),
      ],
      notification_archive_access: [
        t('plans.archiveDetails'),
        t('plans.archiveMonth'),
        t('plans.archiveLimit'),
      ],
      finance_monthly: [
        t('plans.financeDetails'),
        t('plans.budget'),
        t('plans.financeExcluded'),
      ],
      tools_monthly: [
        t('plans.toolDetails'),
        t('plans.transfer'),
        t('plans.toolsExcluded'),
      ],
      dual_language_monthly: [
        t('plans.dualDetails'),
        t('plans.smartReview'),
        t('plans.dualExcludedMonth'),
      ],
      japanese_lifetime: [
        t('plans.dualForever'),
        t('plans.renewal'),
        t('plans.excluded'),
      ],
      all_access_monthly: [
        t('plans.combo'),
        t('plans.files'),
        t('plans.comboMonth'),
      ],
      all_access_lifetime: [
        t('plans.comboLife'),
        t('plans.comboArchive'),
        t('plans.future'),
      ],
    };
    if (curatedFullMap[item.code]) return curatedFullMap[item.code];
    const entitlements = Array.isArray(item.entitlements) ? item.entitlements.map((code) => entitlementLabel(code)) : [];
    if (item.description && !entitlements.includes(item.description)) entitlements.push(item.description);
    return entitlements;
  }

  function renderCheckoutVariants() {
    const field = $("checkoutVariantField");
    const list = $("checkoutVariantList");
    if (!field || !list) return;
    const family = planCardFamilyForCode(selectedRechargePlan);
    if (!family || family.variants.length < 2) {
      field.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    const hasActiveOrder = Boolean(currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status));
    field.classList.remove("hidden");
    list.innerHTML = family.variants.map((variant) => {
      const planItem = membershipPlans.find((p) => p.code === variant.planCode);
      const priceSuffix = planItem ? ` (${planItem.price} ${planItem.currency})` : "";
      const active = variant.planCode === selectedRechargePlan;
      return `<button class="gpt-checkout-variant-btn ${active ? "active" : ""}" type="button" data-checkout-variant="${escapeHtml(variant.planCode)}" aria-pressed="${active}" ${hasActiveOrder ? "disabled" : ""}>${escapeHtml(variant.label + priceSuffix)}</button>`;
    }).join("");
    list.querySelectorAll("[data-checkout-variant]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (hasActiveOrder) return;
        const nextCode = btn.dataset.checkoutVariant;
        membershipCardSelections[family.id] = nextCode;
        selectedRechargePlan = nextCode;
        selectedMembershipGoal = membershipGoalForPlan(nextCode, $("trialLanguageSelect")?.value);
        $("trialLanguageField")?.classList.toggle("hidden", nextCode !== "trial_single_language");
        if ($("trialLanguageSelect")) $("trialLanguageSelect").disabled = nextCode !== "trial_single_language";
        renderCheckoutVariants();
        renderSelectedCheckoutPlanCard();
        updateMembershipPurchaseSummary();
        syncRechargeSubmitState();
      });
    });
  }

  function renderSelectedCheckoutPlanCard() {
    const card = $("membershipSelectedPlanCard");
    if (!card) return;
    const item = membershipPlans.find((candidate) => candidate.code === selectedRechargePlan);
    if (!item) {
      card.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.select'))}</p>`;
      return;
    }
    const activeMemberships = Array.isArray(state.account?.memberships) ? state.account.memberships : [];
    const ownedRecord = activeMemberships.find((m) => m.plan_code === item.code) || null;
    const owned = Boolean(ownedRecord);
    const cycle = item.lifetime ? t('checkout.lifetime') : item.duration_months ? '/ ' + t('member.cycle') : t('checkout.oneMonth');
    const features = planConciseFeaturesFor(item);
    const checkSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';
    card.innerHTML = `<div class="plan-card-header">
    <div class="plan-option-head"><h2>${escapeHtml(planDisplayName(item.code,item.name))}</h2>${owned ? `<span class="plan-option-badges"><em class="plan-badge-owned">${ownedRecord?.is_lifetime ? t('plans.ownedPermanent') : t('plans.owned')}</em></span>` : ""}</div>
    <p class="plan-card-tagline">${escapeHtml(planDescription(item))}</p>
  </div>
  <div class="plan-price-row">
    <strong class="plan-price-value">${escapeHtml(item.price)} ${escapeHtml(item.currency)}</strong>
    <span class="plan-price-cycle">${escapeHtml(cycle)}</span>
  </div>
  <div class="gpt-checkout-features-block">
    <p class="gpt-checkout-features-title">${escapeHtml(t('checkout.benefits'))}</p>
    <ul class="plan-features-list">${features.map((label) => `<li>${checkSvg}<span>${escapeHtml(label)}</span></li>`).join("")}</ul>
  </div>`;
  }

  function setMembershipView(view) {
    const previousView = membershipViewState;
    const target = Object.values(MEMBERSHIP_VIEWS).includes(view) ? view : MEMBERSHIP_VIEWS.PLANS;
    membershipViewState = target;
    const modal = $("membershipModal");
    if (modal) modal.dataset.membershipView = target;

    Object.entries(MEMBERSHIP_VIEW_PANELS).forEach(([key, panelId]) => {
      const panel = $(panelId);
      if (!panel) return;
      const active = key === target;
      panel.classList.toggle("hidden", !active);
      panel.hidden = !active;
    });
    if (previousView !== target && typeof window !== "undefined") {
      try { window.scrollTo(0, 0); } catch {}
    }

    const hasPending = currentPaymentOrder?.status === "pending_payment";
    const hasReview = ["user_paid", "processing"].includes(currentPaymentOrder?.status);

    const tabPlans = $("membershipTabPlans");
    const tabOrders = $("membershipTabOrders");
    if (tabPlans) {
      tabPlans.classList.toggle("active", target === MEMBERSHIP_VIEWS.PLANS);
      tabPlans.setAttribute("aria-selected", String(target === MEMBERSHIP_VIEWS.PLANS));
    }
    if (tabOrders) {
      tabOrders.classList.toggle("active", target === MEMBERSHIP_VIEWS.ORDERS);
      tabOrders.setAttribute("aria-selected", String(target === MEMBERSHIP_VIEWS.ORDERS));
      setMessageText(tabOrders,'billing.orders');
    }

    const configurator = $("membershipCheckoutConfigurator");
    const backBtn = $("membershipBackToPlansBtn");
    const stepLabel = $("membershipCheckoutStepLabel");
    if (configurator) {
      const showConfigurator = target === MEMBERSHIP_VIEWS.CHECKOUT && !hasPending && !hasReview;
      configurator.classList.toggle("hidden", !showConfigurator);
      configurator.hidden = !showConfigurator;
    }
    if (backBtn) {
      const hideBack = Boolean(hasPending || hasReview);
      backBtn.classList.toggle("hidden", hideBack);
      backBtn.hidden = hideBack;
    }
    if (stepLabel) {
      setMessageText(stepLabel,hasPending?'checkout.locked':'billing.confirm');
    }

    const orderBox = $("paymentOrderBox");
    const reviewBanner = $("membershipReviewBanner");
    const actionCard = $("paymentOrderActionCard");
    if (orderBox) {
      const showOrderInCheckout = target === MEMBERSHIP_VIEWS.CHECKOUT && hasPending;
      const showOrderInOrders = target === MEMBERSHIP_VIEWS.ORDERS && Boolean(currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status));
      const showOrderBox = showOrderInCheckout || showOrderInOrders;
      orderBox.classList.toggle("hidden", !showOrderBox);
      const inReviewMode = showOrderBox && hasReview;
      orderBox.dataset.orderMode = inReviewMode ? "review" : "qr";
      if (reviewBanner) {
        reviewBanner.classList.toggle("hidden", !inReviewMode);
        reviewBanner.hidden = !inReviewMode;
      }
      if (actionCard) {
        actionCard.classList.toggle("hidden", inReviewMode);
        actionCard.hidden = inReviewMode;
      }
    }
    if (target === MEMBERSHIP_VIEWS.CHECKOUT) {
      renderCheckoutVariants();
      renderSelectedCheckoutPlanCard();
      updateMembershipPurchaseSummary();
      syncRechargeSubmitState();
    }
    return target;
  }

  function renderMembershipCurrentSummary() {
    renderCycles();
    const box = $("membershipCurrentSummary");
    if (!box) return;
    const account = state.account;
    if (!account) {
      box.innerHTML = "";
      return;
    }
    const summary = accountMembershipSummary(account);
    const memberships = Array.isArray(account.memberships) ? account.memberships : [];
    const entitlements = [...accountEntitlements(account)];
    const roleLabel = isSuperAdmin(account) ? t('plans.siteOwner') : isAdmin(account) ? t('search.administrator') : t('home.basic');
    const planHeadline = summary.active ? (membershipLabel(summary.code, summary.name || summary.label || t('global.subscribed'))) : t('checkout.standard');
    const stackedHtml = memberships.length
      ? memberships.map((item) => {
        const expiry = item.is_lifetime ? t('home.lifetime') : formatLocalDateTime(item.expires_at, t('ideas.unknown'));
        return `<span class="membership-summary-chip">${escapeHtml(planDisplayName(item.plan_code,item.plan_name))} · ${escapeHtml(expiry)}</span>`;
      }).join("")
      : `<span class="membership-summary-chip muted">${escapeHtml(t('checkout.noPaid'))}</span>`;
    const entitlementHtml = entitlements.length
      ? entitlements.map((code) => `<span class="membership-entitlement-tag">${escapeHtml(entitlementLabel(code))}</span>`).join("")
      : `<span class="membership-entitlement-tag muted">${escapeHtml(t('checkout.only'))}</span>`;
    let openAlertHtml = "";
    if (currentPaymentOrder?.status === "pending_payment") {
      openAlertHtml = `<div class="membership-summary-order-alert"><span>${escapeHtml(t('checkout.pending',{id:currentPaymentOrder.order_number||'-'}))}</span><button class="button-secondary" type="button" data-jump-membership-view="checkout">${escapeHtml(t('checkout.continue'))}</button></div>`;
    } else if (["user_paid", "processing"].includes(currentPaymentOrder?.status)) {
      openAlertHtml = `<div class="membership-summary-order-alert"><span>${escapeHtml(t('checkout.review',{id:currentPaymentOrder.order_number||'-'}))}</span></div>`;
    }
    box.innerHTML = `<div class="membership-summary-top">
    <div><strong>${escapeHtml(t('checkout.status'))}${escapeHtml(planHeadline)}</strong><p class="meta-line">${escapeHtml(t('checkout.identity'))}${escapeHtml(roleLabel)}${escapeHtml(t('checkout.stacked'))}${summary.permanent ? t('checkout.forever') : ""}</p></div>
    <span class="status-badge">${escapeHtml(summary.permanent ? t('checkout.permanentMember') : summary.active ? t('checkout.active') : t('checkout.basic'))}</span>
  </div>
  <div class="membership-summary-chips">${stackedHtml}</div>
  <div class="membership-entitlement-row">${entitlementHtml}</div>
  ${openAlertHtml}`;
  }

  function setMembershipStepperStage() {
    // Three independent view states replaced the top stepper; kept as safe no-op for internal callers.
  }

  function setPaymentControlsLocked(locked) {
    document.querySelectorAll('input[name="paymentMethod"]').forEach((input) => {
      input.disabled = locked;
    });
    $("membershipAutoRenew").disabled = locked;
    if ($("paymentAgreementCheckbox")) {
      $("paymentAgreementCheckbox").disabled = locked;
    }
    if ($("trialLanguageSelect")) {
      $("trialLanguageSelect").disabled = locked;
    }
  }

  function releasePaymentQr() {
    if (paymentQrController) {
      paymentQrController.abort();
      paymentQrController = null;
    }
    if (paymentQrObjectUrl) {
      URL.revokeObjectURL(paymentQrObjectUrl);
      paymentQrObjectUrl = "";
    }
    const image = $("paymentQrImage");
    if (image) image.removeAttribute("src");
    const wrap = $("paymentQrWrap");
    if (wrap) {
      wrap.classList.add("hidden");
      delete wrap.dataset.qrState;
    }
    if ($("paymentQrMessage")) {
      $("paymentQrMessage").textContent = "";
      delete $("paymentQrMessage").dataset.state;
    }
  }

  function waitForImageReady(image, signal, timeoutMs = 4000) {
    if (image.complete && image.naturalWidth > 0) return Promise.resolve();
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (error) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        image.removeEventListener("load", handleLoad);
        image.removeEventListener("error", handleError);
        signal?.removeEventListener("abort", handleAbort);
        if (error) reject(error);
        else resolve();
      };
      const handleLoad = () => finish();
      const handleError = () => finish(new Error(t('checkout.decode')));
      const handleAbort = () => {
        const error = new Error(t('connection.abort'));
        error.name = "AbortError";
        finish(error);
      };
      const timer = window.setTimeout(() => finish(new Error(t('checkout.timeout'))), timeoutMs);
      image.addEventListener("load", handleLoad, { once: true });
      image.addEventListener("error", handleError, { once: true });
      signal?.addEventListener("abort", handleAbort, { once: true });
      if (signal?.aborted) {
        handleAbort();
        return;
      }
      if (typeof image.decode === "function") {
        image.decode().then(handleLoad).catch(() => {
          if (image.complete && image.naturalWidth > 0) handleLoad();
        });
      }
    });
  }

  async function loadPaymentQr(record, modalSequence = membershipModalLoadSequence) {
    releasePaymentQr();
    if (!record?.id || record.status !== "pending_payment") return;
    if (!normalizedPaymentMethod(record.payment_method)) {
      $("rechargeMessage").textContent = t('checkout.invalid');
      return;
    }
    if ($("membershipModal")?.classList.contains("hidden")) return;
    const wrap = $("paymentQrWrap");
    const image = $("paymentQrImage");
    const message = $("paymentQrMessage");
    wrap.classList.remove("hidden");
    wrap.dataset.qrState = "loading";
    image.classList.add("hidden");
    message.dataset.state = "loading";
    message.textContent = t('checkout.qrLoading');
    const controller = new AbortController();
    paymentQrController = controller;
    try {
      const response = await fetchWithTimeout(
        `/api/recharge/qr?request_id=${encodeURIComponent(record.id)}`,
        {
          method: "GET",
          cache: "no-store",
          credentials: "same-origin",
          headers: accountSessionHeaders(state.session),
          controller,
        },
        API_GET_TIMEOUT_MS,
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        if (isCanonicalSessionFailure(data)) {
          if (requestNativeSessionRefresh(data.code)) return;
          clearSession();
          showAuth(responseMessage(data,'/api/recharge/qr') || t('connection.expired'), { replace: true });
          return;
        }
        throw new Error(responseMessage(data,'/api/recharge/qr') || t('checkout.qrError'));
      }
      const contentType = response.headers.get("Content-Type") || "";
      if (!contentType.startsWith("image/png")) throw new Error(t('checkout.format'));
      const blob = await response.blob();
      if (!blob.size || blob.size > 3 * 1024 * 1024) throw new Error(t('checkout.size'));
      if (currentPaymentOrder?.id !== record.id || controller.signal.aborted || modalSequence !== membershipModalLoadSequence) return;
      paymentQrObjectUrl = URL.createObjectURL(blob);
      image.src = paymentQrObjectUrl;
      await waitForImageReady(image, controller.signal);
      if (currentPaymentOrder?.id !== record.id || controller.signal.aborted || modalSequence !== membershipModalLoadSequence) return;
      image.classList.remove("hidden");
      wrap.dataset.qrState = "ready";
      message.dataset.state = "ready";
      message.textContent = t('checkout.beforePay');
    } catch (error) {
      if (error.name !== "AbortError" && modalSequence === membershipModalLoadSequence) {
        wrap.dataset.qrState = "error";
        message.dataset.state = "error";
        message.textContent = t('checkout.warning',{reason:error.message||t('checkout.noQr')});
      }
    } finally {
      if (paymentQrController === controller) paymentQrController = null;
    }
  }

  function renderMembershipGoals() {
    // Retained as a safe compatibility no-op: the 7-purpose filter UI was replaced by GPT Pro card switchers.
  }

  function resetRechargeOrderUi() {
    setMessageText($('submitRechargeBtn'),'billing.create');
    $("confirmPaymentBtn").classList.add("hidden");
    $("cancelPaymentOrderBtn").classList.add("hidden");
    $("paymentOrderBox").classList.add("hidden");
    if ($("paymentOrderExpiry")) $("paymentOrderExpiry").textContent = "-";
    if ($("paymentOrderTimeline")) $("paymentOrderTimeline").innerHTML = "";
  }

  function syncPlanGridSiblingHeight(gridEl, openingBeforeOpen = false) {
    if (!gridEl) return;
    const openCount = gridEl.querySelectorAll(":scope > .plan-card:not([data-flip-exiting]) .plan-full-details[open]").length;
    if (!openingBeforeOpen && openCount === 0) {
      gridEl.style.removeProperty("--plan-sibling-min-height");
      return;
    }
    if (openingBeforeOpen && openCount > 0) return;
    gridEl.style.removeProperty("--plan-sibling-min-height");
    const closedHeights = [...gridEl.querySelectorAll(":scope > .plan-card:not([data-flip-exiting])")]
      .filter((card) => !card.querySelector(".plan-full-details[open]"))
      .map((card) => card.getBoundingClientRect().height)
      .filter((h) => h > 0);
    const targetHeight = closedHeights.length ? Math.round(Math.max(...closedHeights)) : 0;
    if (targetHeight > 0) gridEl.style.setProperty("--plan-sibling-min-height", `${targetHeight}px`);
  }

  function animatePlanDetailsToggle(detailsEl, shouldOpen) {
    if (!detailsEl) return;
    const bodyEl = detailsEl.querySelector(".plan-full-details-body");
    const gridEl = detailsEl.closest(".plan-grid-recommended");
    const familyId = detailsEl.dataset.detailsFamily || "";
    if (familyId) {
      if (shouldOpen) expandedCardDetailsFamilies.add(familyId);
      else expandedCardDetailsFamilies.delete(familyId);
    }
    if (shouldOpen) syncPlanGridSiblingHeight(gridEl, true);
    if (!bodyEl || prefersReducedMotion() || typeof bodyEl.animate !== "function") {
      detailsEl.open = shouldOpen;
      if (!shouldOpen) syncPlanGridSiblingHeight(gridEl, false);
      return;
    }
    if (detailsEl._aerisAnim) {
      try { detailsEl._aerisAnim.cancel(); } catch (_) {}
      detailsEl._aerisAnim = null;
    }
    if (shouldOpen) {
      detailsEl.open = true;
      const targetHeight = bodyEl.scrollHeight;
      bodyEl.style.overflow = "clip";
      const anim = bodyEl.animate(
        [{ height: "0px", opacity: 0 }, { height: `${targetHeight}px`, opacity: 1 }],
        { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" },
      );
      detailsEl._aerisAnim = anim;
      const done = () => {
        if (detailsEl._aerisAnim !== anim) return;
        detailsEl._aerisAnim = null;
        bodyEl.style.overflow = "";
      };
      anim.finished.then(done, done);
    } else {
      const startHeight = bodyEl.offsetHeight;
      bodyEl.style.overflow = "clip";
      const anim = bodyEl.animate(
        [{ height: `${startHeight}px`, opacity: 1 }, { height: "0px", opacity: 0 }],
        { duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" },
      );
      detailsEl._aerisAnim = anim;
      const finishClose = () => {
        if (detailsEl._aerisAnim !== anim) return;
        detailsEl._aerisAnim = null;
        detailsEl.open = false;
        bodyEl.style.overflow = "";
        syncPlanGridSiblingHeight(gridEl, false);
      };
      const abortClose = () => {
        if (detailsEl._aerisAnim !== anim) return;
        detailsEl._aerisAnim = null;
        bodyEl.style.overflow = "";
      };
      anim.finished.then(finishClose, abortClose);
    }
  }

  function renderCardDynamicBody(card, family, item, activeMemberships, options = {}) {
    if (!card || !family || !item) return;
    const PLAN_OWNERSHIP_ALIASES = {
      dual_language_lifetime: "japanese_lifetime",
      legacy_all_lifetime: "all_access_lifetime",
    };
    const ownedRecord = activeMemberships.find(
      (candidate) => (PLAN_OWNERSHIP_ALIASES[candidate.plan_code] || candidate.plan_code) === item.code
    ) || null;
    const owned = Boolean(ownedRecord);
    const checkSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';
    const chevronSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>';
    const cycleLabel = item.lifetime ? t('plans.permanentPayment') : item.duration_months ? '/ ' + t('member.cycle') : t('global.monthly');
    const taglineMap = {
      trial_single_language: t('plans.monthlyTrial'),
      notification_archive_access: t('plans.archive'),
      finance_monthly: t('plans.financeShared'),
      tools_monthly: t('plans.toolsShare'),
      dual_language_monthly: t('plans.dualPractice'),
      japanese_lifetime: t('plans.dualOnce'),
      all_access_monthly: t('plans.allFeatures'),
      all_access_lifetime: t('plans.forever'),
    };
    const tagline = taglineMap[item.code] || family.subtitle;
    const ctaText = owned ? (item.lifetime ? t('plans.current') : t('plans.renew')) : t('plans.choose');
    const features = planConciseFeaturesFor(item);
    const fullEntitlements = planFullEntitlementsFor(item);
    const selectedLang = $("trialLanguageSelect")?.value === "japanese" ? "japanese" : "english";
    const detailsWasOpen = expandedCardDetailsFamilies.has(family.id);

    card.dataset.plan = item.code;
    card.dataset.planCard = item.code;
    card.dataset.owned = owned ? "true" : "false";
    card.classList.toggle("is-owned", owned);
    card.classList.remove("selected");

    const badgeSlot = card.querySelector("[data-plan-badges]");
    if (badgeSlot) {
      const badges = [
        owned ? `<em class="plan-badge-owned">${ownedRecord?.is_lifetime ? t('plans.ownedPermanent') : t('plans.owned')}</em>` : "",
        family.recommended && !owned ? `<em class="plan-badge-recommended">${escapeHtml(t('plans.recommended'))}</em>` : "",
        item.code === "notification_archive_access" ? `<em class="plan-badge-platform">${escapeHtml(t('plans.native'))}</em>` : "",
      ].filter(Boolean).join("");
      badgeSlot.innerHTML = badges;
    }

    const bodyEl = card.querySelector("[data-plan-body]");
    if (!bodyEl) return;
    const langPickerHtml = item.code === "trial_single_language"
      ? `<div class="plan-card-lang-row" role="group" aria-label="${escapeHtml(t('plans.pick'))}">
        <span class="plan-card-lang-label">${escapeHtml(t('userAdmin.language'))}</span>
        <div class="plan-card-lang-pills" data-lang-index="${selectedLang === "japanese" ? "1" : "0"}">
          <span class="plan-lang-thumb" aria-hidden="true"></span>
          <button type="button" class="plan-lang-chip ${selectedLang === "english" ? "active" : ""}" data-card-lang="english" aria-pressed="${selectedLang === "english"}">${escapeHtml(t('nav.english'))}</button>
          <button type="button" class="plan-lang-chip ${selectedLang === "japanese" ? "active" : ""}" data-card-lang="japanese" aria-pressed="${selectedLang === "japanese"}">${escapeHtml(t('nav.japanese'))}</button>
        </div>
      </div>`
      : "";

    bodyEl.innerHTML = `<p class="plan-card-tagline">${escapeHtml(tagline)}</p>
    <button class="primary plan-buy-btn" data-plan-buy="${escapeHtml(item.code)}" type="button">${escapeHtml(ctaText)}</button>
    <div class="plan-price-row">
      <strong class="plan-price-value">${escapeHtml(item.price)} ${escapeHtml(item.currency)}</strong>
      <span class="plan-price-cycle">${escapeHtml(cycleLabel)}</span>
    </div>
    <div class="plan-features-block">
      ${langPickerHtml}
      <ul class="plan-features-list">${features.map((label) => `<li>${checkSvg}<span>${escapeHtml(label)}</span></li>`).join("")}</ul>
      <details class="plan-full-details" data-details-family="${escapeHtml(family.id)}" ${detailsWasOpen ? "open" : ""}>
        <summary><span>${escapeHtml(t('plans.details'))}</span>${chevronSvg}</summary>
        <div class="plan-full-details-body">
          ${fullEntitlements.length ? `<ul class="plan-features-list plan-full-features-list">${fullEntitlements.map((label) => `<li>${checkSvg}<span>${escapeHtml(label)}</span></li>`).join("")}</ul>` : ""}
        </div>
      </details>
    </div>`;

    if (options.animateSwap) {
      bodyEl.classList.remove("is-updating");
      void bodyEl.offsetWidth;
      bodyEl.classList.add("is-updating");
    }

    const detailsEl = bodyEl.querySelector(".plan-full-details");
    const summaryEl = detailsEl?.querySelector("summary");
    if (summaryEl && detailsEl) {
      summaryEl.addEventListener("click", (event) => {
        event.preventDefault();
        animatePlanDetailsToggle(detailsEl, !detailsEl.open);
      });
      detailsEl.addEventListener("toggle", () => {
        if (detailsEl.open) expandedCardDetailsFamilies.add(family.id);
        else expandedCardDetailsFamilies.delete(family.id);
      });
    }

    bodyEl.querySelectorAll("[data-plan-buy]").forEach((btn) => {
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        selectRechargePlan(btn.dataset.planBuy);
      });
    });
    bodyEl.querySelectorAll("[data-card-lang]").forEach((btn) => {
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        const lang = btn.dataset.cardLang === "japanese" ? "japanese" : "english";
        if ($("trialLanguageSelect")) $("trialLanguageSelect").value = lang;
        const pillsEl = bodyEl.querySelector(".plan-card-lang-pills");
        if (pillsEl) pillsEl.dataset.langIndex = lang === "japanese" ? "1" : "0";
        bodyEl.querySelectorAll("[data-card-lang]").forEach((chip) => {
          const active = chip.dataset.cardLang === lang;
          chip.classList.toggle("active", active);
          chip.setAttribute("aria-pressed", String(active));
        });
      });
    });
  }

  function buildMembershipFamilyCard(family, plansByCode, activeMemberships) {
    const availableVariants = family.variants.filter((v) => plansByCode.has(v.planCode));
    const chosenCode = membershipCardSelections[family.id] || family.defaultPlan;
    const item = plansByCode.get(chosenCode)
      || plansByCode.get(family.defaultPlan)
      || (availableVariants[0] && plansByCode.get(availableVariants[0].planCode))
      || null;
    if (!item) return null;
    membershipCardSelections[family.id] = item.code;
    const activeIdx = Math.max(0, availableVariants.findIndex((v) => v.planCode === item.code));
    const article = document.createElement("article");
    article.className = `plan-option plan-card${family.recommended ? " is-featured" : ""}`;
    article.dataset.cardFamily = family.id;
    article.dataset.flipKey = family.id;

    const switcherHtml = availableVariants.length > 1
      ? `<div class="plan-variant-switch" role="group" aria-label="${escapeHtml(t('plans.variant',{title:family.title}))}" data-variant-count="${availableVariants.length}" data-variant-index="${activeIdx}">
        <span class="plan-variant-thumb" aria-hidden="true"></span>
        ${availableVariants.map((variant) => `<button class="plan-variant-btn ${variant.planCode === item.code ? "active" : ""}" type="button" data-card-variant="${escapeHtml(variant.planCode)}" aria-pressed="${variant.planCode === item.code}">${escapeHtml(variant.label)}</button>`).join("")}
      </div>`
      : `<span class="plan-single-mode-pill">${escapeHtml(availableVariants[0]?.label || t('plans.month'))}</span>`;

    article.innerHTML = `<div class="plan-card-top">
      <div class="plan-card-title-wrap">
        <h3>${escapeHtml(family.title)}</h3>
        <span class="plan-option-badges" data-plan-badges></span>
      </div>
      ${switcherHtml}
    </div>
    <div class="plan-card-body" data-plan-body></div>`;

    renderCardDynamicBody(article, family, item, activeMemberships);

    article.querySelectorAll("[data-card-variant]").forEach((btn, idx) => {
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        const nextCode = btn.dataset.cardVariant;
        const nextPlan = plansByCode.get(nextCode);
        if (!nextPlan) return;
        membershipCardSelections[family.id] = nextCode;
        const switchEl = article.querySelector(".plan-variant-switch");
        if (switchEl) switchEl.dataset.variantIndex = String(idx);
        article.querySelectorAll("[data-card-variant]").forEach((candidate) => {
          const active = candidate.dataset.cardVariant === nextCode;
          candidate.classList.toggle("active", active);
          candidate.setAttribute("aria-pressed", String(active));
        });
        renderCardDynamicBody(article, family, nextPlan, activeMemberships, { animateSwap: true });
      });
    });

    article.addEventListener("click", (event) => {
      if (event.target.closest("button, details, summary, input, select")) return;
      const activeCode = article.dataset.plan;
      if (activeCode) selectRechargePlan(activeCode);
    });
    return article;
  }

  function renderMembershipPlans(options = {}) {
    const gridEl = $("membershipRecommendedPlanList");
    const stepSection = $("membershipPlanStep");
    const showingAll = Boolean(showAllMembershipPlans);
    const previousScope = stepSection?.dataset.plansScope || "recommended";

    const permanent = Boolean(hasPermanentAccess());
    stepSection?.classList.toggle("hidden", permanent);
    $("membershipPermanent").classList.toggle("hidden", !permanent);
    $("membershipPolicy").classList.toggle("hidden", permanent);
    $("membershipRedeem").classList.toggle("hidden", permanent);
    if (permanent) return;
    const showAllBtn = $("membershipShowAllPlansBtn");
    if (showAllBtn) {
      showAllBtn.setAttribute("aria-expanded", String(showingAll));
      showAllBtn.textContent = showingAll ? t('global.less') : t('home.allPlans');
    }

    if (gridEl) {
      if (membershipPlans.length) {
        gridEl.querySelectorAll("[data-flip-exiting]").forEach((node) => node.remove());
        const animateLayout = Boolean(options.animateLayout && previousScope !== (showingAll ? "all" : "recommended") && gridEl.querySelector(":scope > .plan-card"));
        const beforeSnapshot = animateLayout
          ? captureFlipSnapshot(gridEl, { selector: ":scope > .plan-card:not([data-flip-exiting])", getKey: (el) => el.dataset.flipKey || el.dataset.cardFamily })
          : null;
        const gridRect = animateLayout ? gridEl.getBoundingClientRect() : null;
        const existingByFamily = new Map(
          [...gridEl.querySelectorAll(":scope > .plan-card:not([data-flip-exiting])")].map((el) => [el.dataset.cardFamily, el])
        );
        const plansByCode = new Map(membershipPlans.map((item) => [item.code, item]));
        const activeMemberships = Array.isArray(state.account?.memberships) ? state.account.memberships : [];
        const visibleFamilies = MEMBERSHIP_CARD_FAMILIES.filter((family) => showingAll || family.section !== "extra");

        // If collapsing back from 4 -> 3 cards, detach exiting bilingual card cleanly at its current rect for smooth fade
        let exitingCard = null;
        if (animateLayout && !showingAll && existingByFamily.has("bilingual") && beforeSnapshot?.has("bilingual") && gridRect) {
          exitingCard = existingByFamily.get("bilingual");
          const first = beforeSnapshot.get("bilingual").rect;
          exitingCard.dataset.flipExiting = "true";
          exitingCard.setAttribute("aria-hidden", "true");
          exitingCard.style.position = "absolute";
          exitingCard.style.left = `${(first.left - gridRect.left).toFixed(2)}px`;
          exitingCard.style.top = `${(first.top - gridRect.top).toFixed(2)}px`;
          exitingCard.style.width = `${first.width.toFixed(2)}px`;
          exitingCard.style.height = `${first.height.toFixed(2)}px`;
          exitingCard.style.pointerEvents = "none";
          exitingCard.style.zIndex = "0";
        }

        if (stepSection) stepSection.dataset.plansScope = showingAll ? "all" : "recommended";

        // Remove loading notice, non-visible cards, and any prior nodes on non-FLIP re-renders
        const keptNodes = new Set();
        if (animateLayout) {
          if (exitingCard) keptNodes.add(exitingCard);
          for (const family of visibleFamilies) {
            const existing = existingByFamily.get(family.id);
            if (existing) keptNodes.add(existing);
          }
        }
        [...gridEl.children].forEach((child) => {
          if (!keptNodes.has(child)) child.remove();
        });

        for (const family of visibleFamilies) {
          const reused = animateLayout ? existingByFamily.get(family.id) : null;
          if (reused) {
            gridEl.append(reused);
          } else {
            const card = buildMembershipFamilyCard(family, plansByCode, activeMemberships);
            if (card) gridEl.append(card);
          }
        }
        syncPlanGridSiblingHeight(gridEl, false);

        if (animateLayout && beforeSnapshot) {
          if (exitingCard && typeof exitingCard.animate === "function" && !prefersReducedMotion()) {
            const exitAnim = exitingCard.animate(
              [{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.95)" }],
              { duration: 200, easing: "cubic-bezier(0.2, 0, 0, 1)", fill: "forwards" },
            );
            exitAnim.finished.then(() => exitingCard.remove(), () => exitingCard.remove());
          } else if (exitingCard) {
            exitingCard.remove();
          }
          playFlipSnapshot(gridEl, beforeSnapshot, {
            selector: ":scope > .plan-card:not([data-flip-exiting])",
            getKey: (el) => el.dataset.flipKey || el.dataset.cardFamily,
            duration: 360,
            scale: true,
            animateEnter: true,
          });
        }
        $("membershipPlanRecovery")?.classList.add("hidden");
      } else if (!membershipPlansPromise) {
        gridEl.innerHTML = "";
      }
    } else if (stepSection) {
      stepSection.dataset.plansScope = showingAll ? "all" : "recommended";
    }

    const singleLanguage = selectedRechargePlan === "trial_single_language";
    $("trialLanguageField")?.classList.toggle("hidden", !singleLanguage);
    if ($("trialLanguageSelect")) {
      $("trialLanguageSelect").required = singleLanguage;
    }
    $("paymentMethodField")?.classList.toggle("hidden", !selectedRechargePlan);
    renderPaymentMethods();
    renderCheckoutVariants();
    renderSelectedCheckoutPlanCard();
    updateMembershipPurchaseSummary();
    const orderLocked = Boolean(currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status));
    setPaymentControlsLocked(orderLocked);
    syncRechargeSubmitState();
  }

  function selectMembershipGoal(goal, options = {}) {
    const normalized = normalizedMembershipGoal(goal);
    if (!options.preserveOrder) {
      releasePaymentQr();
      currentPaymentOrder = null;
      selectedPaymentMethod = "";
      resetRechargeOrderUi();
    }
    selectedMembershipGoal = normalized;
    if (normalized === "finance") membershipCardSelections.single = "finance_monthly";
    else if (normalized === "notifications") membershipCardSelections.single = "notification_archive_access";
    else if (normalized === "english" || normalized === "japanese") membershipCardSelections.single = "trial_single_language";
    const trialLanguage = MEMBERSHIP_GOALS[normalized]?.trialLanguage;
    if (trialLanguage && $("trialLanguageSelect")) $("trialLanguageSelect").value = trialLanguage;
    if (!options.preservePlan || !membershipGoalAllowsPlan(normalized, selectedRechargePlan)) {
      selectedRechargePlan = "";
    }
    renderMembershipGoals();
    renderMembershipPlans();
    if (!options.preserveOrder) $("rechargeMessage").textContent = "";
  }

  function showMembershipPlanRecovery(message) {
    if (!membershipPlans.length) {
      if ($("membershipRecommendedPlanList")) $("membershipRecommendedPlanList").innerHTML = "";
    }
    $("membershipPlanError").textContent = message || t('billing.error');
    $("membershipPlanRecovery").classList.remove("hidden");
  }

  async function loadMembershipPlans(force = false, options = {}) {
    if (membershipPlans.length && !force) {
      renderMembershipPlans();
      return membershipPlans;
    }
    if (membershipPlansPromise) return membershipPlansPromise;
    const list = $("membershipPlanList");
    const recommendedList = $("membershipRecommendedPlanList");
    list?.setAttribute("aria-busy", "true");
    if (!membershipPlans.length && recommendedList) recommendedList.innerHTML = `<p class="plan-loading">${escapeHtml(t('checkout.plans'))}</p>`;
    $("membershipPlanRecovery")?.classList.add("hidden");

    membershipPlansPromise = (async () => {
      const data = await host.requestJsonGet("/api/membership/plans", {
        timeoutMs: STATUS_TIMEOUT_MS,
        controller: options.controller,
      });
      if (!Array.isArray(data.plans) || !data.plans.length) throw new Error(t('checkout.none'));
      paymentMethods = Array.isArray(data.payment_methods) ? data.payment_methods.filter((item) => ["wechat", "alipay"].includes(item.code)) : [];
      if (data.wallet_enabled === true) paymentMethods.push({code:"wallet"});
      $("membershipWalletOff").classList.toggle("hidden", data.wallet_enabled === true);
      const rank = (code) => {
        const index = MEMBERSHIP_PLAN_ORDER.indexOf(code);
        return index < 0 ? MEMBERSHIP_PLAN_ORDER.length : index;
      };
      membershipPlans = data.plans.filter(item => MEMBERSHIP_PLAN_ORDER.includes(item.code) && !item.lifetime).sort((left, right) => rank(left.code) - rank(right.code));
      renderMembershipPlans();
      return membershipPlans;
    })().catch((error) => {
      if (error?.name !== "AbortError") {
        showMembershipPlanRecovery(t('checkout.retry',{error:error.message}));
      }
      throw error;
    }).finally(() => {
      list?.setAttribute("aria-busy", "false");
      membershipPlansPromise = null;
    });
    return membershipPlansPromise;
  }

  async function reloadMembershipPlans() {
    const button = $("retryMembershipPlansBtn");
    button.disabled = true;
    $("rechargeMessage").textContent = t('checkout.loadingPlans');
    try {
      await loadMembershipPlans(true);
      selectRechargePlan("");
      $("rechargeMessage").textContent = selectedMembershipGoal
        ? t('checkout.reloaded')
        : t('checkout.refresh');
    } catch (error) {
      $("rechargeMessage").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }

  // Legacy business callers still use this name; visibility and routing have a
  // single owner. The loader below must never reveal a second primary page.
  function openMembershipModal(options = {}) {
    return showMembership(true, options);
  }

  function renderMembershipOrderHistory() {
    const section = $("membershipOrderHistory");
    const list = $("membershipOrderHistoryList");
    if (!section || !list) return;
    if (!state.session || !state.account) {
      section.classList.add("hidden");
      return;
    }
    section.classList.remove("hidden");
    if (membershipOrderHistoryError) {
      list.innerHTML = `<p class="meta-line">${escapeHtml(membershipOrderHistoryError)}</p>`;
      return;
    }
    if (!membershipOrderHistoryLoaded) {
      list.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.orderHistory'))}</p>`;
      return;
    }
    if (!membershipOrderHistory.length) {
      list.innerHTML = `<p class="meta-line">${escapeHtml(t('checkout.historyEmpty'))}</p>`;
      return;
    }
    list.innerHTML = membershipOrderHistory.slice(0, 10).map((item) => {
      const amount = `${(Number(item.amount_cents || 0) / 100).toFixed(2)} ${item.currency || "CNY"}`;
      const method = paymentMethodLabel(item.payment_method) || item.payment_method || "-";
      const planName = planDisplayName(item.plan_code,item.plan_name);
      const created = formatLocalDateTime(item.created_at, "-");
      const statusText = paymentStatusLabel(item.status);
      const actionBtn = item.status === "pending_payment"
        ? `<button class="button-ghost" type="button" data-jump-membership-view="checkout">${escapeHtml(t('checkout.continue'))}</button>`
        : ["user_paid", "processing"].includes(item.status)
          ? `<button class="button-ghost" type="button" data-jump-membership-view="orders">${escapeHtml(t('checkout.reviewing'))}</button>`
          : "";
      return `<div class="membership-history-row" data-order-status="${escapeHtml(item.status || "")}">
      <div class="membership-history-main"><strong>${escapeHtml(planName)}</strong><span>${escapeHtml(t('checkout.order'))}${escapeHtml(item.order_number || "-")} · ${escapeHtml(method)} · ${escapeHtml(created)}</span></div>
      <div class="membership-history-side"><strong>${escapeHtml(amount)}</strong><span class="status-badge">${escapeHtml(statusText)}</span>${actionBtn}</div>
    </div>`;
    }).join("");
  }

  function renderPaymentOrderTimeline(record) {
    const box = $("paymentOrderTimeline");
    if (!box) return;
    if (!record) {
      box.innerHTML = "";
      return;
    }
    const status = String(record.status || "");
    const terminalState = status === "rejected" ? "rejected" : ["cancelled", "expired"].includes(status) ? "cancelled" : "";
    const createdDone = Boolean(record.created_at || record.id);
    const paidDone = ["user_paid", "processing", "approved"].includes(status);
    const reviewDone = status === "approved";
    const steps = [
      { label: t('checkout.create'), detail: formatLocalDateTime(record.created_at, t('checkout.created')), state: createdDone ? "done" : "pending" },
      { label: t('checkout.scan'), detail: paidDone ? t('checkout.informed') : terminalState ? paymentStatusLabel(status) : t('checkout.after'), state: paidDone ? "done" : status === "pending_payment" ? "active" : "cancelled" },
      { label: t('checkout.admin'), detail: status === "approved" ? t('checkout.received') : status === "processing" ? t('checkout.processing') : status === "rejected" ? t('checkout.declined') : status === "user_paid" ? t('checkout.waiting') : t('checkout.later'), state: reviewDone ? "done" : status === "rejected" ? "rejected" : ["user_paid", "processing"].includes(status) ? "active" : "pending" },
      { label: t('checkout.activation'), detail: status === "approved" ? t('checkout.enabled') : t('checkout.once'), state: reviewDone ? "done" : status === "rejected" ? "rejected" : "pending" },
    ];
    box.innerHTML = `<ol class="payment-timeline-list">${steps.map((step) => `<li class="payment-timeline-item is-${escapeHtml(step.state)}"><strong>${escapeHtml(step.label)}</strong><span>${escapeHtml(step.detail)}</span></li>`).join("")}</ol>`;
  }

  async function loadMembershipWorkspace(options = {}) {
    if (!state.session || !state.account) {
      showAuth(t('checkout.login'), { path: "/login" });
      return;
    }
    membershipModalController?.abort();
    const controller = new AbortController();
    membershipModalController = controller;
    const sequence = ++membershipModalLoadSequence;
    updateCycles({});
    $("membershipAutoRenew").checked = true;
    $("membershipCode").value = "";
    resetGift();
    $("membershipCycleStatus").textContent = "";
    releasePaymentQr();
    currentPaymentOrder = null;
    selectedRechargePlan = "";
    selectedPaymentMethod = "";
    showAllMembershipPlans = false;
    expandedCardDetailsFamilies.clear();
    if ($("paymentAgreementCheckbox")) $("paymentAgreementCheckbox").checked = false;
    selectedMembershipGoal = normalizedMembershipGoal(options.goal);
    if (selectedMembershipGoal === "finance") membershipCardSelections.single = "finance_monthly";
    else if (selectedMembershipGoal === "notifications") membershipCardSelections.single = "notification_archive_access";
    else if (selectedMembershipGoal === "english" || selectedMembershipGoal === "japanese") membershipCardSelections.single = "trial_single_language";
    const initialLang = MEMBERSHIP_GOALS[selectedMembershipGoal]?.trialLanguage;
    if (initialLang && $("trialLanguageSelect")) $("trialLanguageSelect").value = initialLang;
    resetRechargeOrderUi();
    setMembershipView(options.view === "orders" ? MEMBERSHIP_VIEWS.ORDERS : MEMBERSHIP_VIEWS.PLANS);
    renderMembershipCurrentSummary();
    renderMembershipGoals();
    renderMembershipPlans();
    renderMembershipOrderHistory();
    $("rechargeMessage").textContent = t('checkout.loadingOrders');
    let openOrder = null;
    const loadErrors = [];
    const [plansResult, ordersResult] = await Promise.allSettled([
      loadMembershipPlans(options.forcePlans === true, { controller }),
      apiGet("/api/recharge/mine", { controller }),
    ]);
    if (sequence !== membershipModalLoadSequence) return membershipPlans;
    if (plansResult.status === "rejected" && plansResult.reason?.name !== "AbortError") {
      loadErrors.push(plansResult.reason?.message || t('checkout.failed'));
    }
    if (ordersResult.status === "fulfilled") {
      updateCycles(ordersResult.value);
      membershipOrderHistory = Array.isArray(ordersResult.value.requests) ? ordersResult.value.requests : [];
      membershipOrderHistoryLoaded = true;
      membershipOrderHistoryError = "";
      const restoredOrder = membershipOrderHistory.find((item) => ["pending_payment", "user_paid", "processing"].includes(item.status)) || null;
      if (restoredOrder && normalizedPaymentMethod(restoredOrder.payment_method)) {
        openOrder = restoredOrder;
      } else if (restoredOrder) {
        loadErrors.push(t('checkout.old'));
      }
    } else if (ordersResult.reason?.name !== "AbortError") {
      membershipOrderHistoryError = ordersResult.reason?.message || t('checkout.orderError');
      loadErrors.push(membershipOrderHistoryError);
    }
    renderMembershipOrderHistory();
    renderAccountMembershipTab();
    if (!state.session || !state.account) {
      closeModal("membershipModal", true);
      return;
    }
    if (currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status)) {
      return membershipPlans;
    }
    if (openOrder) {
      // Direct /recharge always allows browsing Plans first even if an open/review order exists; switch view only if requested explicitly.
      renderPaymentOrder(openOrder, { preserveView: options.view !== "orders" && options.view !== "checkout" });
      $("rechargeMessage").textContent = options.view === "orders"
        ? ({
          pending_payment: t('checkout.payOrCancel'),
          user_paid: t('checkout.notice'),
          processing: t('checkout.check'),
        }[openOrder.status] || "")
        : "";
    } else if (loadErrors.length) {
      $("rechargeMessage").textContent = t('checkout.partial',{errors:[...new Set(loadErrors)].join(displayLanguage()==='en'?' / ':'；')});
    } else {
      $("rechargeMessage").textContent = "";
    }
    renderMembershipCurrentSummary();
    return membershipPlans;
  }

  function selectRechargePlan(plan, options = {}) {
    const planCode = String(plan || "").trim();
    if (planCode && currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status) && !options.preserveOrder) {
      if (currentPaymentOrder.status === "pending_payment") {
        renderPaymentOrder(currentPaymentOrder);
        $("rechargeMessage").textContent = t('checkout.existing');
      } else {
        renderPaymentOrder(currentPaymentOrder, { preserveView: false });
        $("rechargeMessage").textContent = t('checkout.pendingReview');
      }
      return;
    }
    if (planCode) {
      const family = planCardFamilyForCode(planCode);
      if (family) membershipCardSelections[family.id] = planCode;
      selectedMembershipGoal = membershipGoalForPlan(planCode, $("trialLanguageSelect")?.value);
    }
    if (!options.preserveOrder) releasePaymentQr();
    if (!options.preserveOrder && planCode !== selectedRechargePlan) {
      selectedPaymentMethod = "";
      if ($("paymentAgreementCheckbox")) $("paymentAgreementCheckbox").checked = false;
    }
    selectedRechargePlan = planCode;
    if (!options.preserveOrder) {
      currentPaymentOrder = null;
      resetRechargeOrderUi();
    }
    renderMembershipGoals();
    renderMembershipPlans();
    if (planCode && !options.preserveOrder) {
      setMembershipView(MEMBERSHIP_VIEWS.CHECKOUT);
    } else if (!planCode && !options.preserveOrder) {
      setMembershipView(MEMBERSHIP_VIEWS.PLANS);
    }
    if (!options.preserveOrder) $("rechargeMessage").textContent = "";
  }

  function renderPaymentOrder(record, options = {}) {
    if (!record) return;
    const orderPaymentMethod = normalizedPaymentMethod(record.payment_method);
    if (!orderPaymentMethod) {
      releasePaymentQr();
      currentPaymentOrder = null;
      selectedPaymentMethod = "";
      resetRechargeOrderUi();
      renderMembershipPlans();
      setMembershipView(MEMBERSHIP_VIEWS.PLANS);
      $("rechargeMessage").textContent = t('checkout.legacy');
      return;
    }
    currentPaymentOrder = record;
    const preserveBrowseView = Boolean(options.preserveView && membershipViewState === MEMBERSHIP_VIEWS.PLANS);
    const orderFamily = planCardFamilyForCode(record.plan_code);
    if (orderFamily && !preserveBrowseView) membershipCardSelections[orderFamily.id] = record.plan_code;
    selectedMembershipGoal = membershipGoalForPlan(record.plan_code, record.trial_language);
    selectedRechargePlan = record.plan_code;
    selectedPaymentMethod = orderPaymentMethod;
    renderMembershipGoals();
    if (!preserveBrowseView) renderMembershipPlans();
    const isActiveOrder = ["pending_payment", "user_paid", "processing"].includes(record.status);
    setPaymentControlsLocked(isActiveOrder);
    const plan = membershipPlans.find((item) => item.code === record.plan_code);
    $("paymentUsername").textContent = record.username || state.account?.username || "-";
    $("paymentPlan").textContent = planDisplayName(record.plan_code,record.plan_name || plan?.name);
    const languageLabel = { english: t('nav.english'), japanese: t('nav.japanese') }[record.trial_language] || "";
    $("paymentLanguageTerm").classList.toggle("hidden", !languageLabel);
    $("paymentLanguage").classList.toggle("hidden", !languageLabel);
    $("paymentLanguage").textContent = languageLabel || "-";
    if (languageLabel && !preserveBrowseView) $("trialLanguageSelect").value = record.trial_language;
    $("paymentMethod").textContent = paymentMethodLabel(orderPaymentMethod);
    $("paymentAmount").textContent = `${(Number(record.amount_cents || 0) / 100).toFixed(2)} ${record.currency || "CNY"}`;
    $("paymentOrderNumber").textContent = record.order_number || "-";
    $("paymentNote").textContent = record.payment_note || "-";
    $("paymentStatus").textContent = paymentStatusLabel(record.status);
    if ($("paymentOrderExpiry")) {
      $("paymentOrderExpiry").textContent = record.expires_at
        ? `${formatLocalDateTime(record.expires_at, t('checkout.valid'))}${record.status === "expired" ? t('checkout.expired') : ""}`
        : t('checkout.deadline');
    }
    if ($("membershipReviewBadge")) $("membershipReviewBadge").textContent = paymentStatusLabel(record.status);
    if ($("membershipReviewHeading")) {
      $("membershipReviewHeading").textContent = record.status === "processing"
        ? t('checkout.adminChecking')
        : t('billing.submitted');
    }
    renderPaymentOrderTimeline(record);
    $("paymentQrLabel").textContent = t('checkout.use',{method:paymentMethodLabel(orderPaymentMethod)});
    $("confirmPaymentBtn").classList.toggle("hidden", record.status !== "pending_payment");
    $("cancelPaymentOrderBtn").classList.toggle("hidden", record.status !== "pending_payment");
    setMessageText($('submitRechargeBtn'),{
      pending_payment:'checkout.orderLocked',
      user_paid:'billing.waiting',
      processing:'checkout.reviewer',
    }[record.status] || 'billing.create');
    $("submitRechargeBtn").disabled = isActiveOrder;

    if (options.preserveView && membershipViewState === MEMBERSHIP_VIEWS.PLANS) {
      setMembershipView(MEMBERSHIP_VIEWS.PLANS);
    } else if (record.status === "pending_payment") {
      setMembershipView(MEMBERSHIP_VIEWS.CHECKOUT);
      loadPaymentQr(record, membershipModalLoadSequence);
    } else if (["user_paid", "processing"].includes(record.status)) {
      releasePaymentQr();
      setMembershipView(MEMBERSHIP_VIEWS.ORDERS);
    } else {
      releasePaymentQr();
      currentPaymentOrder = null;
      setPaymentControlsLocked(false);
      setMembershipView(MEMBERSHIP_VIEWS.ORDERS);
    }
    renderMembershipCurrentSummary();
  }

  async function refreshOrderHistory() {
    const button = $("refreshOrderHistoryBtn");
    const reviewButton = $("refreshReviewOrderBtn");
    if (button) button.disabled = true;
    if (reviewButton) reviewButton.disabled = true;
    try {
      const userId = state.account?.id;
      const data = await apiGet("/api/recharge/mine");
      if (state.account?.id !== userId) return;
      updateCycles(data);
      membershipOrderHistory = Array.isArray(data.requests) ? data.requests : [];
      membershipOrderHistoryLoaded = true;
      membershipOrderHistoryError = "";
      if (currentPaymentOrder?.id) {
        const updated = membershipOrderHistory.find((item) => item.id === currentPaymentOrder.id);
        if (updated) {
          if (updated.status === "approved") {
            currentPaymentOrder = null;
            try {
              const me = await apiGet("/api/me");
              if (me?.account) applyAccount(me.account);
            } catch {}
            setPaymentControlsLocked(false);
            setMembershipView("orders");
            $("rechargeMessage").textContent = t('checkout.granted');
          } else {
            renderPaymentOrder(updated);
          }
        }
      }
      renderMembershipOrderHistory();
      renderMembershipCurrentSummary();
      renderAccountMembershipTab();
    } catch (error) {
      membershipOrderHistoryError = error?.message || t('checkout.reloadError');
      renderMembershipOrderHistory();
    } finally {
      if (button) button.disabled = false;
      if (reviewButton) reviewButton.disabled = false;
    }
  }

  async function refreshPaymentOrder() {
    const button = $("refreshPaymentOrderBtn");
    if (button) button.disabled = true;
    try {
      await refreshOrderHistory();
      if (currentPaymentOrder) {
        $("rechargeMessage").textContent = t('checkout.refreshed',{status:paymentStatusLabel(currentPaymentOrder.status)});
      }
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function submitRechargeRequest() {
    if (!state.account || !state.session) {
      closeModal("membershipModal", true);
      showAuth(t('checkout.signIn'), { path: "/login", replace: true });
      return;
    }
    if (submitting || hasPermanentAccess()) return;
    const button = $("submitRechargeBtn");
    if (currentPaymentOrder && ["pending_payment", "user_paid", "processing"].includes(currentPaymentOrder.status)) return;
    if (!selectedRechargePlan) {
      $("rechargeMessage").textContent = t('checkout.choosePlan');
      return;
    }
    if (!$("paymentAgreementCheckbox")?.checked) {
      $("rechargeMessage").textContent = t('checkout.terms');
      $("paymentAgreementCheckbox")?.focus();
      return;
    }
    const paymentMethod = normalizedPaymentMethod(selectedPaymentMethod);
    if (!paymentMethod) {
      $("rechargeMessage").textContent = t('checkout.choose');
      $("paymentMethodField")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return;
    }
    submitting = true;
    button.disabled = true;
    const accountId = state.account.id;
    const input = { plan: selectedRechargePlan, auto_renew: $("membershipAutoRenew").checked,
      trial_language: selectedRechargePlan === "trial_single_language" ? $("trialLanguageSelect").value : "" };
    const keyName = ["membership", accountId, input.plan, input.trial_language].join(":");
    setPaymentControlsLocked(true);
    try {
      if (paymentMethod === "wallet") {
        const key = sessionStorage.getItem(keyName) || crypto.randomUUID();
        sessionStorage.setItem(keyName, key);
        await api("/api/membership/purchase", { ...input, key, expected_cents: membershipPlans.find(p=>p.code===input.plan)?.price_cents });
        sessionStorage.removeItem(keyName);
        if (state.account?.id !== accountId) return;
        selectedRechargePlan = "";
        $("paymentAgreementCheckbox").checked = false;
        setMembershipView("orders");
        await refreshMembership(accountId);
        setMessageText($("membershipCycleStatus"), "checkout.enabled");
        return;
      }
      const data = await api("/api/recharge/request", { ...input, payment_method: paymentMethod });
      if (state.account?.id !== accountId) return;
      if (normalizedPaymentMethod(data.request?.payment_method) !== paymentMethod) {
        throw new Error(t('checkout.methodError'));
      }
      renderPaymentOrder(data.request);
      void refreshOrderHistory();
      $("rechargeMessage").textContent = data.created
        ? t('checkout.qr')
        : t('checkout.restored');
    } catch (error) {
      if (["membership_insufficient","membership_review"].includes(error.code)) sessionStorage.removeItem(keyName);
      $("rechargeMessage").textContent = error.message;
    } finally {
      submitting = false;
      setPaymentControlsLocked(Boolean(currentPaymentOrder));
      syncRechargeSubmitState();
    }
  }

  async function cancelRechargeOrder() {
    if (!currentPaymentOrder?.id || currentPaymentOrder.status !== "pending_payment") return;
    const button = $("cancelPaymentOrderBtn");
    button.disabled = true;
    try {
      await api("/api/recharge/cancel", { request_id: currentPaymentOrder.id });
      const retainedPlan = currentPaymentOrder.plan_code;
      const retainedGoal = membershipGoalAllowsPlan(selectedMembershipGoal, retainedPlan)
        ? selectedMembershipGoal
        : membershipGoalForPlan(retainedPlan, currentPaymentOrder.trial_language);
      releasePaymentQr();
      currentPaymentOrder = null;
      selectedMembershipGoal = retainedGoal;
      selectRechargePlan(retainedPlan);
      void refreshOrderHistory();
      $("rechargeMessage").textContent = t('checkout.cancelled');
    } catch (error) {
      $("rechargeMessage").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }

  async function confirmRechargePayment() {
    if (!currentPaymentOrder?.id || currentPaymentOrder.status !== "pending_payment") return;
    if (!normalizedPaymentMethod(currentPaymentOrder.payment_method)) {
      $("rechargeMessage").textContent = t('journey.method');
      return;
    }
    const button = $("confirmPaymentBtn");
    button.disabled = true;
    try {
      const data = await api("/api/recharge/confirm", { request_id: currentPaymentOrder.id });
      renderPaymentOrder(data.request);
      void refreshOrderHistory();
      $("rechargeMessage").textContent = t('ops.notified');
    } catch (error) {
      $("rechargeMessage").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }

  async function loadAccountMembershipOrders() {
    if (!state.session || !state.account) return;
    try {
      const data = await apiGet("/api/recharge/mine");
      membershipOrderHistory = Array.isArray(data.requests) ? data.requests : [];
      membershipOrderHistoryLoaded = true;
      membershipOrderHistoryError = "";
    } catch (error) {
      membershipOrderHistoryError = error?.message || t('checkout.ordersError');
    }
    renderAccountMembershipTab();
  }

  function cancelWorkspaceLoad() {
    membershipModalLoadSequence += 1;
    membershipModalController?.abort();
    membershipModalController = null;
    releasePaymentQr();
  }

  function toggleAllPlans() {
    showAllMembershipPlans = !showAllMembershipPlans;
    renderMembershipPlans({ animateLayout: true });
  }

  return {
    loadAccountMembershipOrders, cancelWorkspaceLoad, toggleAllPlans,
    MEMBERSHIP_VIEWS, planDisplayName, membershipGoalForCurrentContext,
    updateMembershipPurchaseSummary, paymentMethodLabel, syncRechargeSubmitState,
    renderCheckoutVariants, renderSelectedCheckoutPlanCard, setMembershipView,
    renderMembershipCurrentSummary, releasePaymentQr, renderMembershipPlans,
    selectMembershipGoal, loadMembershipPlans, reloadMembershipPlans, openMembershipModal,
    renderMembershipOrderHistory, renderPaymentOrderTimeline, loadMembershipWorkspace,
    selectRechargePlan, renderPaymentOrder, refreshOrderHistory, refreshPaymentOrder,
    submitRechargeRequest, cancelRechargeOrder, confirmRechargePayment,
    get selectedMembershipGoal() { return selectedMembershipGoal; },
    get currentPaymentOrder() { return currentPaymentOrder; },
    get membershipPlans() { return membershipPlans; },
    get membershipViewState() { return membershipViewState; },
    get membershipOrderHistory() { return membershipOrderHistory; },
    get membershipOrderHistoryLoaded() { return membershipOrderHistoryLoaded; },
    get membershipOrderHistoryError() { return membershipOrderHistoryError; },
    get selectedPaymentMethod() { return selectedPaymentMethod; },
    get paymentQrObjectUrl() { return paymentQrObjectUrl; },
  };
}
