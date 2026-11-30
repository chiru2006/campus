const MAX_STORY_LENGTH = 800;

function formatStoryDate(isoString) {
  if (!isoString) return "";
  const dateObj = new Date(isoString);
  if (Number.isNaN(dateObj.getTime())) return "";
  return dateObj.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function buildStoryCard(item, onReport) {
  const card = document.createElement("article");
  card.className =
    "bg-surface-container-lowest rounded-2xl shadow-sm p-space-lg border border-outline-variant/40 flex flex-col gap-space-sm";

  const header = document.createElement("div");
  header.className = "flex flex-wrap items-center justify-between gap-2";

  const leftBadges = document.createElement("div");
  leftBadges.className = "flex flex-wrap items-center gap-2";

  const unverifiedBadge = document.createElement("span");
  unverifiedBadge.className =
    "px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-label-sm text-label-sm font-bold";
  unverifiedBadge.textContent = "Unverified user story";

  const dateText = document.createElement("span");
  dateText.className = "font-label-sm text-label-sm text-on-surface-variant";
  dateText.textContent = formatStoryDate(item.createdAt);

  leftBadges.appendChild(unverifiedBadge);
  if (dateText.textContent) {
    leftBadges.appendChild(dateText);
  }

  const scamTypeBadge = document.createElement("span");
  scamTypeBadge.className =
    "px-2.5 py-0.5 rounded-full bg-surface-container-high text-primary font-label-sm text-label-sm font-bold";
  scamTypeBadge.textContent = item.scamType || "Other";

  header.appendChild(leftBadges);
  header.appendChild(scamTypeBadge);

  const body = document.createElement("p");
  body.className =
    "font-body-md text-body-md text-on-surface leading-relaxed break-words whitespace-pre-wrap";
  body.textContent = item.text || "";

  const footer = document.createElement("div");
  footer.className =
    "flex items-center justify-between pt-space-xs border-t border-outline-variant/30";

  const reportInfo = document.createElement("span");
  reportInfo.className = "font-label-sm text-label-sm text-on-surface-variant";
  const count = Number(item.reports || 0);
  reportInfo.textContent = count > 0 ? `${count} / 3 reports` : "Public warning";

  const reportBtn = document.createElement("button");
  reportBtn.type = "button";
  reportBtn.className =
    "inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-surface-container text-on-surface-variant hover:text-error hover:bg-error-container/40 font-label-sm text-label-sm transition-colors disabled:opacity-50";

  const icon = document.createElement("span");
  icon.className = "material-symbols-outlined text-[15px]";
  icon.textContent = "flag";

  const label = document.createElement("span");
  label.textContent = "Report";

  reportBtn.appendChild(icon);
  reportBtn.appendChild(label);
  reportBtn.addEventListener("click", () => onReport(item.id, reportBtn, reportInfo, card));

  footer.appendChild(reportInfo);
  footer.appendChild(reportBtn);

  card.appendChild(header);
  card.appendChild(body);
  card.appendChild(footer);

  return card;
}

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("story-form");
  const scamTypeSelect = document.getElementById("story-scam-type");
  const textArea = document.getElementById("story-text");
  const charCounter = document.getElementById("story-char-counter");
  const agreeCheckbox = document.getElementById("story-agree");
  const errorBox = document.getElementById("story-error");
  const successBox = document.getElementById("story-success");
  const submitBtn = document.getElementById("story-submit-btn");
  const submitText = document.getElementById("story-submit-text");
  const storiesList = document.getElementById("stories-list");
  const loadErrorBox = document.getElementById("stories-load-error");

  function showFormError(msg) {
    if (!errorBox) return;
    errorBox.textContent = msg;
    errorBox.classList.remove("hidden");
  }

  function hideFormMessages() {
    if (errorBox) errorBox.classList.add("hidden");
    if (successBox) successBox.classList.add("hidden");
  }

  function updateCounter() {
    if (charCounter && textArea) {
      charCounter.textContent = `${textArea.value.length} / ${MAX_STORY_LENGTH} characters`;
    }
  }

  async function handleReport(storyId, button, infoEl, card) {
    button.disabled = true;
    try {
      const res = await fetch(`/api/stories/${encodeURIComponent(storyId)}/report`, {
        method: "POST",
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || "Unable to report story.");
      }

      if (payload.hidden) {
        card.remove();
        if (storiesList && storiesList.children.length === 0) {
          renderEmptyStories();
        }
      } else {
        infoEl.textContent = `${Number(payload.reports || 1)} / 3 reports`;
        button.disabled = false;
      }
    } catch {
      button.disabled = false;
    }
  }

  function renderEmptyStories() {
    if (!storiesList) return;
    storiesList.textContent = "";
    const empty = document.createElement("p");
    empty.className =
      "bg-surface-container-low rounded-xl p-space-lg font-body-md text-body-md text-on-surface-variant";
    empty.textContent = "No user stories shared yet. Be the first to warn others.";
    storiesList.appendChild(empty);
  }

  function renderStories(stories) {
    if (!storiesList) return;
    storiesList.textContent = "";
    if (!Array.isArray(stories) || stories.length === 0) {
      renderEmptyStories();
      return;
    }
    for (const item of stories) {
      storiesList.appendChild(buildStoryCard(item, handleReport));
    }
  }

  async function loadStories() {
    try {
      const res = await fetch("/api/stories");
      if (!res.ok) throw new Error("Failed to load stories");
      const data = await res.json();
      if (loadErrorBox) loadErrorBox.classList.add("hidden");
      renderStories(data.stories);
    } catch {
      if (loadErrorBox) loadErrorBox.classList.remove("hidden");
    }
  }

  if (textArea) {
    updateCounter();
    textArea.addEventListener("input", () => {
      hideFormMessages();
      updateCounter();
    });
  }

  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      hideFormMessages();

      const scamType = scamTypeSelect ? scamTypeSelect.value : "";
      const text = textArea ? textArea.value.trim() : "";
      const agreed = Boolean(agreeCheckbox && agreeCheckbox.checked);

      if (!text) {
        showFormError("Please write what happened before posting.");
        if (textArea) textArea.focus();
        return;
      }

      if (text.length > MAX_STORY_LENGTH) {
        showFormError(`Story exceeds the ${MAX_STORY_LENGTH}-character limit.`);
        return;
      }

      if (!agreed) {
        showFormError('Please check "I removed personal details and agree this will be public."');
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (submitText) submitText.textContent = "Posting...";

      try {
        const res = await fetch("/api/stories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scamType, text, agreed }),
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload.story) {
          throw new Error(payload.error || "Unable to post your story right now.");
        }

        if (textArea) textArea.value = "";
        if (agreeCheckbox) agreeCheckbox.checked = false;
        updateCounter();

        if (successBox) {
          successBox.textContent =
            "Your story has been posted (personal details masked automatically).";
          successBox.classList.remove("hidden");
        }

        await loadStories();
      } catch (err) {
        showFormError(err.message || "Unable to post your story right now.");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitText) submitText.textContent = "Post Story";
      }
    });
  }

  loadStories();
});
