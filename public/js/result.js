const TIER_STYLES = {
  low: {
    tierAttr: "LOW",
    badgeClass: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    badgeIcon: "verified_user",
    cardClass: "bg-emerald-600 text-white shadow-md",
    boxClass: "bg-emerald-50 border border-emerald-200",
    iconWrapClass: "bg-emerald-600 text-white",
    icon: "check_circle",
    headlineClass: "text-emerald-900",
    summaryClass: "text-emerald-800",
    dotClass: "bg-emerald-600",
    countClass: "bg-emerald-50 text-emerald-800",
  },
  medium: {
    tierAttr: "MEDIUM",
    badgeClass: "bg-amber-50 text-amber-800 border border-amber-200",
    badgeIcon: "warning",
    cardClass: "bg-amber-600 text-white shadow-md",
    boxClass: "bg-amber-50 border border-amber-200",
    iconWrapClass: "bg-amber-600 text-white",
    icon: "warning",
    headlineClass: "text-amber-900",
    summaryClass: "text-amber-800",
    dotClass: "bg-amber-500",
    countClass: "bg-amber-50 text-amber-800",
  },
  high: {
    tierAttr: "HIGH",
    badgeClass: "bg-error-container text-on-error-container",
    badgeIcon: "warning",
    cardClass: "bg-error text-on-error shadow-md",
    boxClass: "bg-error-container/40",
    iconWrapClass: "bg-error text-on-error",
    icon: "gpp_bad",
    headlineClass: "text-on-error-container",
    summaryClass: "text-on-error-container/90",
    dotClass: "bg-error animate-ping",
    countClass: "bg-error/10 text-error",
  },
  unclear: {
    tierAttr: "UNCLEAR",
    badgeClass: "bg-surface-container-high text-on-surface-variant",
    badgeIcon: "help",
    cardClass: "bg-inverse-surface text-inverse-on-surface shadow-md",
    boxClass: "bg-surface-container-low",
    iconWrapClass: "bg-primary text-on-primary",
    icon: "help_outline",
    headlineClass: "text-on-surface",
    summaryClass: "text-on-surface-variant",
    dotClass: "bg-outline",
    countClass: "bg-surface-container text-on-surface-variant",
  },
};

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function showToast(message) {
  const toast = document.getElementById("toastNotification");
  const toastMsg = document.getElementById("toastMessage");
  if (!toast || !toastMsg) return;
  toastMsg.textContent = message;
  toast.classList.remove("hidden");
  toast.classList.add("flex");
  setTimeout(() => {
    toast.classList.add("hidden");
    toast.classList.remove("flex");
  }, 3000);
}

function renderHighlightedMessage(message, warningSigns) {
  if (!Array.isArray(warningSigns) || warningSigns.length === 0) {
    return escapeHtml(message);
  }

  // Only highlight exact quotes that really appear in the message
  const matches = [];
  for (const sign of warningSigns) {
    const quote = typeof sign?.quote === "string" ? sign.quote.trim() : "";
    if (!quote) continue;

    const idx = message.indexOf(quote);
    if (idx === -1) continue;

    const overlaps = matches.some(
      (m) => !(idx + quote.length <= m.start || idx >= m.end)
    );
    if (!overlaps) {
      matches.push({
        start: idx,
        end: idx + quote.length,
        reason: sign.reason || sign.title || "Flagged cue",
        severity: sign.severity || "medium",
      });
    }
  }

  matches.sort((a, b) => a.start - b.start);

  let html = "";
  let cursor = 0;

  for (const match of matches) {
    if (match.start > cursor) {
      html += escapeHtml(message.slice(cursor, match.start));
    }

    let markClass =
      "bg-error-container text-on-error-container font-semibold px-1.5 py-0.5 rounded shadow-sm inline cursor-pointer";
    if (match.severity === "link") {
      markClass =
        "bg-surface-variant text-on-primary-fixed font-mono text-[13px] px-1.5 py-0.5 rounded shadow-sm inline cursor-pointer";
    } else if (match.severity === "medium") {
      markClass =
        "bg-amber-100 text-amber-900 font-semibold px-1.5 py-0.5 rounded shadow-sm inline cursor-pointer";
    }

    html += `<mark class="${markClass}" title="${escapeHtml(match.reason)}">${escapeHtml(
      message.slice(match.start, match.end)
    )}</mark>`;
    cursor = match.end;
  }

  if (cursor < message.length) {
    html += escapeHtml(message.slice(cursor));
  }

  return html;
}

function renderWarningSigns(signs, countBadgeClass) {
  const container = document.getElementById("warning-signs-list");
  const countEl = document.getElementById("warning-signs-count");
  if (!container || !countEl) return;

  countEl.className = `px-space-sm py-1 rounded font-label-md text-label-md font-bold ${countBadgeClass}`;
  countEl.textContent = `${signs.length} ${signs.length === 1 ? "Flag" : "Flags"}`;

  if (signs.length === 0) {
    container.innerHTML = `
      <div class="bg-surface-container-low p-space-md rounded-lg flex items-start gap-space-sm">
        <div class="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined text-[22px]">check_circle</span>
        </div>
        <div class="flex flex-col">
          <span class="font-headline-sm text-[16px] text-on-background">No Obvious Warning Signs Detected</span>
          <p class="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
            No clear phishing or coercion indicators were found, though automated checks cannot guarantee a message is safe. Always verify unexpected requests independently.
          </p>
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = signs
    .map((sign, index) => {
      let iconWrap = "bg-error-container text-on-error-container";
      let iconName = "warning";
      if (sign.severity === "medium") {
        iconWrap = "bg-amber-100 text-amber-800";
        iconName = "flag";
      } else if (sign.severity === "link") {
        iconWrap = "bg-surface-variant text-primary";
        iconName = "link_off";
      } else if (sign.severity === "info") {
        iconWrap = "bg-surface-container-high text-primary";
        iconName = "info";
      }

      const quoteBlock = sign.quote
        ? `<span class="mt-1 inline-block w-fit max-w-full px-2 py-0.5 rounded bg-surface-container-highest text-on-surface font-mono text-[12px] break-words">“${escapeHtml(
            sign.quote
          )}”</span>`
        : "";

      return `
        <div class="bg-surface-container-low p-space-md rounded-lg flex items-start gap-space-sm hover:bg-surface-container transition-colors">
          <div class="w-10 h-10 rounded-lg ${iconWrap} flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-[22px]">${iconName}</span>
          </div>
          <div class="flex flex-col min-w-0">
            <span class="font-headline-sm text-[16px] text-on-background">${index + 1}. ${escapeHtml(sign.title)}</span>
            ${quoteBlock}
            <p class="font-body-sm text-body-sm text-on-surface-variant mt-1">${escapeHtml(sign.reason)}</p>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderReasonsItMayBeNormal(reasons) {
  const card = document.getElementById("normal-reasons-card");
  const list = document.getElementById("normal-reasons-list");
  if (!card || !list) return;

  const items = Array.isArray(reasons) ? reasons.filter((r) => typeof r === "string" && r.trim()) : [];
  if (items.length === 0) {
    list.innerHTML = `<li class="text-on-surface-variant">No clear normal-message indicators were identified.</li>`;
    return;
  }

  list.innerHTML = items
    .map(
      (reason) => `
      <li class="flex items-start gap-2 bg-surface-container-low p-space-sm rounded-lg text-on-surface">
        <span class="material-symbols-outlined text-tertiary-container text-[18px] shrink-0 mt-0.5">check_circle</span>
        <span>${escapeHtml(reason)}</span>
      </li>`
    )
    .join("");
}

function renderNextSteps(steps) {
  const container = document.getElementById("next-steps-list");
  if (!container) return;

  const list =
    steps.length > 0
      ? steps
      : [
          {
            title: "Verify through official channels",
            description:
              "Confirm any request directly with your bank app, university office, or official website.",
            priority: "standard",
          },
        ];

  container.innerHTML = list
    .map((step, index) => {
      const badgeClass =
        step.priority === "urgent"
          ? "bg-error text-on-error"
          : "bg-primary text-on-primary";

      return `
        <div class="flex items-start gap-space-xs p-space-sm rounded-lg bg-surface-container-low">
          <span class="w-6 h-6 rounded-full ${badgeClass} flex items-center justify-center text-label-sm font-label-sm shrink-0 mt-0.5">${index + 1}</span>
          <div class="flex flex-col">
            <span class="font-label-md text-label-md text-on-surface">${escapeHtml(step.title)}</span>
            <p class="font-body-sm text-body-sm text-on-surface-variant">${escapeHtml(step.description)}</p>
          </div>
        </div>
      `;
    })
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  const emptyState = document.getElementById("empty-state");
  const resultContent = document.getElementById("result-content");

  let stored = null;
  try {
    const raw = sessionStorage.getItem("campusguard_last_result");
    if (raw) stored = JSON.parse(raw);
  } catch {
    stored = null;
  }

  if (!stored || !stored.analysis || !stored.message) {
    if (emptyState) emptyState.classList.remove("hidden");
    return;
  }

  const { message, analysis, checkedAt } = stored;
  const rawLevel =
    typeof analysis.concernLevel === "string"
      ? analysis.concernLevel.toLowerCase()
      : "unclear";
  const level = TIER_STYLES[rawLevel] ? rawLevel : "unclear";
  const style = TIER_STYLES[level];

  if (resultContent) resultContent.classList.remove("hidden");

  // Meta bar
  const dot = document.getElementById("meta-status-dot");
  const statusText = document.getElementById("meta-status-text");
  const timestampEl = document.getElementById("meta-timestamp");
  if (dot) dot.className = `w-2 h-2 rounded-full ${style.dotClass}`;
  if (statusText) statusText.textContent = "Analysis Complete";
  if (timestampEl) {
    const dateObj = checkedAt ? new Date(checkedAt) : new Date();
    timestampEl.textContent = dateObj.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // Header & badge
  const categoryEl = document.getElementById("result-category");
  if (categoryEl) categoryEl.textContent = analysis.category || "Message Analysis";

  const scamTypeEl = document.getElementById("result-scam-type");
  if (scamTypeEl) scamTypeEl.textContent = analysis.likelyScamType || "Other/Unclear";

  const targetGoalEl = document.getElementById("result-target-goal");
  if (targetGoalEl) targetGoalEl.textContent = analysis.targetGoal || "Unclear";

  const badgeEl = document.getElementById("threat-badge");
  const badgeIconEl = document.getElementById("threat-badge-icon");
  const badgeTextEl = document.getElementById("threat-badge-text");
  if (badgeEl) {
    badgeEl.className = `flex items-center gap-space-xs px-space-md py-1.5 rounded-full font-label-lg text-label-lg shadow-sm ${style.badgeClass}`;
  }
  if (badgeIconEl) badgeIconEl.textContent = style.badgeIcon;
  if (badgeTextEl) {
    badgeTextEl.textContent = analysis.threatBadge || `${style.tierAttr} CONCERN`;
  }

  // 4-tier matrix highlight
  document.querySelectorAll("[data-tier]").forEach((card) => {
    const tier = card.getAttribute("data-tier");
    if (tier === style.tierAttr) {
      card.className = `flex flex-col items-center justify-center py-2 px-space-xs rounded text-center ${style.cardClass}`;
    } else {
      card.className =
        "flex flex-col items-center justify-center py-2 px-space-xs rounded bg-surface-container-lowest opacity-50 text-center text-on-surface-variant";
    }
  });

  // Verdict summary box
  const verdictBox = document.getElementById("verdict-box");
  const verdictIconWrap = document.getElementById("verdict-icon-wrap");
  const verdictIcon = document.getElementById("verdict-icon");
  const verdictHeadline = document.getElementById("verdict-headline");
  const verdictSummary = document.getElementById("verdict-summary");

  if (verdictBox) {
    verdictBox.className = `p-space-md rounded-lg flex items-start gap-space-sm ${style.boxClass}`;
  }
  if (verdictIconWrap) {
    verdictIconWrap.className = `w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${style.iconWrapClass}`;
  }
  if (verdictIcon) verdictIcon.textContent = style.icon;
  if (verdictHeadline) {
    verdictHeadline.className = `font-label-lg text-label-lg font-bold ${style.headlineClass}`;
    verdictHeadline.textContent = analysis.verdictHeadline || "Analysis Complete";
  }
  if (verdictSummary) {
    verdictSummary.className = `font-body-sm text-body-sm mt-0.5 ${style.summaryClass}`;
    verdictSummary.textContent = analysis.verdictSummary || "";
  }

  // Analyzed message with safe highlights (only verified quotes)
  const messageBox = document.getElementById("analyzed-message-box");
  if (messageBox) {
    messageBox.innerHTML = renderHighlightedMessage(
      message,
      analysis.warningSigns
    );
  }

  // Warning signs, normal reasons & next steps
  renderWarningSigns(analysis.warningSigns || [], style.countClass);
  renderReasonsItMayBeNormal(analysis.reasonsItMayBeNormal || []);
  renderNextSteps(analysis.nextSteps || []);

  // "This result seems wrong" button (no storage, static message only)
  const wrongBtn = document.getElementById("wrongResultBtn");
  const wrongAck = document.getElementById("wrongResultAck");
  if (wrongBtn && wrongAck) {
    wrongBtn.addEventListener("click", () => {
      wrongAck.textContent = "Thanks. AI can make mistakes; verify through official sources.";
      wrongAck.classList.remove("hidden");
    });
  }

  // Copy & share buttons
  const copyBtn = document.getElementById("copySummaryBtn");
  const shareBtn = document.getElementById("shareAdvisoryBtn");

  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      const summaryText = `CampusGuard Analysis Summary [${analysis.threatBadge}]\nCategory: ${analysis.category}\nVerdict: ${analysis.verdictHeadline}\nSummary: ${analysis.verdictSummary}`;
      navigator.clipboard
        .writeText(summaryText)
        .then(() => showToast("Analysis summary copied to clipboard!"))
        .catch(() => showToast("Unable to copy automatically."));
    });
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", () => {
      const shareText = `CampusGuard Check [${analysis.threatBadge}]: ${analysis.verdictHeadline}`;
      if (navigator.share) {
        navigator
          .share({
            title: "CampusGuard Student Cyber Advisory",
            text: shareText,
            url: window.location.origin,
          })
          .catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard
          .writeText(shareText)
          .then(() => showToast("Alert summary copied to clipboard!"))
          .catch(() => showToast("Sharing is not supported in this browser."));
      }
    });
  }
});
