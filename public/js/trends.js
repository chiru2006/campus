function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

document.addEventListener("DOMContentLoaded", async () => {
  const container = document.getElementById("scam-trends-list");
  const errorEl = document.getElementById("scam-trends-error");
  if (!container) return;

  try {
    const res = await fetch("/api/trends");
    if (!res.ok) throw new Error("Failed to load trends");
    const data = await res.json();
    const trends = Array.isArray(data.trends) ? data.trends : [];

    container.innerHTML = trends
      .map((item) => {
        const countBadgeClass =
          item.count > 0
            ? "bg-error-container text-on-error-container"
            : "bg-surface-container text-on-surface-variant";

        const dateLabel = item.lastDate
          ? `Last seen: ${escapeHtml(item.lastDate)}`
          : "No High results recorded yet";

        return `
          <div class="bg-surface-container-low rounded-xl p-space-md flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm border border-outline-variant/40">
            <div class="flex flex-col gap-0.5">
              <div class="flex items-center gap-2">
                <span class="font-label-lg text-label-lg text-on-surface font-bold">${escapeHtml(item.type)}</span>
                <span class="px-2 py-0.5 rounded-full font-label-sm text-label-sm font-bold ${countBadgeClass}">${Number(item.count)}</span>
              </div>
              <span class="font-body-sm text-body-sm text-on-surface-variant">${dateLabel}</span>
            </div>
            <a class="inline-flex items-center gap-1 px-space-md py-1.5 rounded-lg bg-surface-container-lowest text-primary hover:bg-surface-container-high font-label-md text-label-md shadow-sm transition-colors w-fit" href="${escapeHtml(item.exampleUrl)}">
              <span>View made-up example</span>
              <span class="material-symbols-outlined text-[16px]">arrow_forward</span>
            </a>
          </div>
        `;
      })
      .join("");
  } catch {
    if (errorEl) errorEl.classList.remove("hidden");
  }
});
