const SAMPLE_MESSAGES = {
  1: "Dear Customer, your bank account will be blocked tonight at 11:30 PM because your PAN KYC is incomplete. Update immediately using http://kyc-verify-bank-in.example/update to avoid permanent freeze.",
  2: "URGENT ELECTRICITY NOTICE: Your hostel/home power supply will be disconnected in 2 hours due to unpaid last month bill. Call our officer immediately at +91-90000-00001 and download the bill update APK to pay Rs. 12.",
  3: "India Post Update: Your campus parcel IN88421099 could not be delivered due to incomplete address and unpaid customs handling fee of Rs. 49. Pay now at https://indiapost-fee-clear.example/pay within 12 hours or item will be returned.",
  4: "Part-time student job alert! Earn Rs. 3,000 to 5,000 per day rating maps and liking videos from your hostel room. Zero experience needed. Message our HR on Telegram and pay Rs. 499 refundable ID registration fee via UPI to start today.",
  5: "Congratulations! You won Rs. 12,500 Student Cashback Reward. A UPI collect request has been sent to your app. Open your UPI app, tap Approve, and enter your 6-digit UPI PIN within 10 minutes to receive the money.",
  6: "Hi, reminder from Central Library: The book 'Operating System Concepts' is due for return by Friday 5:00 PM. You can renew it at the library counter or through the official campus library portal.",
};

const INACTIVE_PILL_CLASS =
  "sample-pill flex items-center gap-2 px-space-md py-2 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high active:scale-95 transition-all text-left font-label-md text-label-md shadow-sm";
const ACTIVE_PILL_CLASS =
  "sample-pill flex items-center gap-2 px-space-md py-2 rounded-lg bg-primary-container text-on-primary active:scale-95 transition-all text-left font-label-md text-label-md shadow-sm";

function updateCharCounter(length) {
  const counter = document.getElementById("char-counter");
  const statusChip = document.getElementById("input-status-chip");

  if (counter) {
    counter.textContent = `${length} / 3000 characters`;
  }

  if (statusChip) {
    const label = statusChip.querySelector("span:last-child");
    if (length > 0) {
      statusChip.className =
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-semibold uppercase tracking-wider text-[10px]";
      if (label) label.textContent = "Message Ready";
    } else {
      statusChip.className =
        "inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-semibold uppercase tracking-wider text-[10px]";
      if (label) label.textContent = "Ready for Check";
    }
  }
}

function showError(message) {
  const banner = document.getElementById("error-banner");
  const textEl = document.getElementById("error-banner-text");
  if (!banner || !textEl) return;
  textEl.textContent = message;
  banner.classList.remove("hidden");
}

function hideError() {
  const banner = document.getElementById("error-banner");
  if (banner) banner.classList.add("hidden");
}

function setActivePill(selectedId) {
  for (let i = 1; i <= 6; i++) {
    const btn = document.getElementById(`sample-btn-${i}`);
    if (!btn) continue;
    const icon = btn.querySelector(".material-symbols-outlined");
    if (i === selectedId) {
      btn.className = ACTIVE_PILL_CLASS;
      if (icon) {
        icon.textContent = "check_circle";
        icon.className = "material-symbols-outlined text-[16px] text-surface-variant ml-auto shrink-0";
      }
    } else {
      btn.className = INACTIVE_PILL_CLASS;
      if (icon) {
        icon.textContent = "north_east";
        icon.className = "material-symbols-outlined text-[16px] text-on-surface-variant ml-auto shrink-0";
      }
    }
  }
}

const MAX_SCREENSHOT_BYTES = 4 * 1024 * 1024;

function getValidatedImageMimeType(file) {
  if (!file) return null;
  const rawType = String(file.type || "").toLowerCase().trim();
  if (rawType === "image/png") return "image/png";
  if (rawType === "image/jpeg" || rawType === "image/jpg") return "image/jpeg";
  if (!rawType) {
    const name = String(file.name || "").toLowerCase();
    if (name.endsWith(".png")) return "image/png";
    if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  }
  return null;
}

function showExtractBanner(message) {
  const banner = document.getElementById("extract-banner");
  const textEl = document.getElementById("extract-banner-text");
  if (!banner || !textEl) return;
  textEl.textContent = message;
  banner.classList.remove("hidden");
}

function hideExtractBanner() {
  const banner = document.getElementById("extract-banner");
  if (banner) banner.classList.add("hidden");
}

function setExtractLoadingState(isLoading) {
  const input = document.getElementById("screenshot-input");
  const label = document.getElementById("screenshot-upload-label");
  const icon = document.getElementById("screenshot-upload-icon");
  const text = document.getElementById("screenshot-upload-text");
  const analyzeBtn = document.getElementById("analyze-cta");

  if (input) input.disabled = isLoading;
  if (analyzeBtn) analyzeBtn.disabled = isLoading;
  if (label) {
    label.classList.toggle("opacity-60", isLoading);
    label.classList.toggle("pointer-events-none", isLoading);
  }
  if (icon && text) {
    if (isLoading) {
      text.textContent = "Reading text...";
      icon.textContent = "autorenew";
      icon.classList.add("animate-spin");
    } else {
      text.textContent = "Choose Screenshot";
      icon.textContent = "upload_file";
      icon.classList.remove("animate-spin");
    }
  }
}

function setLoadingState(isLoading) {
  const ctaBtn = document.getElementById("analyze-cta");
  const ctaText = document.getElementById("cta-text");
  const ctaIcon = document.getElementById("cta-icon");

  if (!ctaBtn || !ctaText || !ctaIcon) return;

  ctaBtn.disabled = isLoading;
  if (isLoading) {
    ctaText.textContent = "Checking Message...";
    ctaIcon.textContent = "autorenew";
    ctaIcon.classList.add("animate-spin");
  } else {
    ctaText.textContent = "Check Message";
    ctaIcon.textContent = "manage_search";
    ctaIcon.classList.remove("animate-spin");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const textarea = document.getElementById("message-input");
  const pasteBtn = document.getElementById("paste-btn");
  const clearBtn = document.getElementById("clear-btn");
  const analyzeBtn = document.getElementById("analyze-cta");
  const screenshotInput = document.getElementById("screenshot-input");
  const screenshotStatus = document.getElementById("screenshot-status-text");

  if (textarea) {
    const params = new URLSearchParams(window.location.search);
    const exampleId = Number(params.get("example"));
    if (exampleId) {
      try {
        const res = await fetch("/api/wall");
        if (res.ok) {
          const data = await res.json();
          const posts = Array.isArray(data.posts) ? data.posts : [];
          const match = posts.find((item) => Number(item.id) === exampleId);
          if (match && typeof match.message === "string") {
            textarea.value = match.message.slice(0, 3000);
          }
        }
      } catch {
        // Ignore prefill errors and leave textarea as-is
      }
    }

    updateCharCounter(textarea.value.length);
    textarea.addEventListener("input", () => {
      hideError();
      updateCharCounter(textarea.value.length);
      setActivePill(null);
    });
  }

  document.querySelectorAll("[data-sample]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sampleId = Number(btn.getAttribute("data-sample"));
      if (!textarea) return;
      textarea.value = SAMPLE_MESSAGES[sampleId] || "";
      hideError();
      hideExtractBanner();
      if (screenshotStatus) screenshotStatus.classList.add("hidden");
      updateCharCounter(textarea.value.length);
      setActivePill(sampleId);
    });
  });

  if (clearBtn && textarea) {
    clearBtn.addEventListener("click", () => {
      textarea.value = "";
      hideError();
      hideExtractBanner();
      if (screenshotStatus) screenshotStatus.classList.add("hidden");
      updateCharCounter(0);
      setActivePill(null);
      textarea.focus();
    });
  }

  if (pasteBtn && textarea) {
    pasteBtn.addEventListener("click", async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.readText) {
          const text = await navigator.clipboard.readText();
          textarea.value = text.slice(0, 3000);
          hideError();
          hideExtractBanner();
          updateCharCounter(textarea.value.length);
          setActivePill(null);
        } else {
          showError("Clipboard permission unavailable. Please press Ctrl+V or Cmd+V directly in the box.");
        }
      } catch {
        showError("Clipboard access was blocked by the browser. Please paste manually with Ctrl+V.");
      }
    });
  }

  if (screenshotInput && textarea) {
    screenshotInput.addEventListener("change", async () => {
      const file = screenshotInput.files && screenshotInput.files[0];
      if (!file) return;

      hideError();
      hideExtractBanner();

      const mimeType = getValidatedImageMimeType(file);
      if (!mimeType) {
        showError("Invalid file type. Please upload a PNG or JPG screenshot.");
        screenshotInput.value = "";
        return;
      }

      if (file.size <= 0) {
        showError("The selected screenshot file is empty.");
        screenshotInput.value = "";
        return;
      }

      if (file.size > MAX_SCREENSHOT_BYTES) {
        showError("Screenshot exceeds the 4 MB size limit. Please choose a smaller PNG or JPG.");
        screenshotInput.value = "";
        return;
      }

      setExtractLoadingState(true);
      if (screenshotStatus) {
        screenshotStatus.textContent = "Reading text from screenshot...";
        screenshotStatus.classList.remove("hidden");
      }

      try {
        const res = await fetch("/api/extract-text", {
          method: "POST",
          headers: { "Content-Type": mimeType },
          body: file,
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            payload.error || "Unable to read text from the screenshot right now."
          );
        }

        const extracted =
          typeof payload.extractedText === "string" ? payload.extractedText.trim() : "";
        if (!extracted) {
          throw new Error(
            "No text was found in that screenshot. Please try a clearer PNG or JPG, or paste the text manually."
          );
        }

        textarea.value = extracted.slice(0, 3000);
        updateCharCounter(textarea.value.length);
        setActivePill(null);
        showExtractBanner(
          payload.truncated
            ? "Text extracted from screenshot and trimmed to 3000 characters. Review or edit above, then click Check Message."
            : "Text extracted from screenshot. Review or edit above, then click Check Message."
        );
        if (screenshotStatus) {
          screenshotStatus.textContent = "Text loaded into editor";
        }
        textarea.focus();
      } catch (err) {
        showError(
          err.message || "Network error while reading text from the screenshot."
        );
        if (screenshotStatus) {
          screenshotStatus.classList.add("hidden");
        }
      } finally {
        setExtractLoadingState(false);
        screenshotInput.value = "";
      }
    });
  }

  if (analyzeBtn && textarea) {
    analyzeBtn.addEventListener("click", async () => {
      const message = textarea.value.trim();
      hideError();

      if (!message) {
        showError("Please paste or enter a message before running a check.");
        textarea.focus();
        return;
      }

      if (message.length > 3000) {
        showError("Message exceeds the 3000-character limit.");
        return;
      }

      setLoadingState(true);
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message }),
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok || !payload.analysis) {
          throw new Error(payload.error || "Unable to analyze the message right now.");
        }

        sessionStorage.setItem(
          "campusguard_last_result",
          JSON.stringify({
            message,
            analysis: payload.analysis,
            checkedAt: new Date().toISOString(),
          })
        );

        window.location.href = "/result";
      } catch (err) {
        showError(err.message || "Network error while checking the message.");
        setLoadingState(false);
      }
    });
  }
});
