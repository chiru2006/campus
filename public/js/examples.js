function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

document.addEventListener("DOMContentLoaded", async () => {
  const grid = document.getElementById("examples-grid");
  const errorBox = document.getElementById("examples-error");
  if (!grid) return;

  try {
    const res = await fetch("/api/wall");
    if (!res.ok) throw new Error("Failed to load wall posts");
    const data = await res.json();
    const posts = Array.isArray(data.posts) ? data.posts : [];

    if (posts.length === 0) {
      grid.innerHTML = `<p class="font-body-md text-body-md text-on-surface-variant">No Scam Wall posts available yet.</p>`;
      return;
    }

    grid.innerHTML = posts
      .map((item) => {
        const signsHtml = Array.isArray(item.warningSigns)
          ? item.warningSigns
              .map(
                (sign) => `
                <li class="flex items-start gap-2 font-body-sm text-body-sm text-on-surface">
                  <span class="material-symbols-outlined text-error text-[16px] shrink-0 mt-0.5">flag</span>
                  <span>${escapeHtml(sign)}</span>
                </li>`
              )
              .join("")
          : "";

        return `
          <article id="example-${escapeHtml(item.id)}" class="scroll-mt-24 bg-surface-container-lowest rounded-2xl shadow-md p-space-lg flex flex-col justify-between gap-space-md border border-outline-variant/40">
            <div class="flex flex-col gap-space-md">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="px-2.5 py-0.5 rounded-full bg-surface-container-high text-primary font-label-sm text-label-sm uppercase tracking-wider">${escapeHtml(item.label || "Team Post")}</span>
                  <span class="font-label-sm text-label-sm text-on-surface-variant">${escapeHtml(item.date || "")}</span>
                </div>
                <span class="px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-label-sm text-label-sm font-bold">${escapeHtml(item.scamType)}</span>
              </div>

              <div class="bg-surface-container-low rounded-xl p-space-md border border-outline-variant/40">
                <span class="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider block mb-1">Sanitized Message</span>
                <p class="font-body-sm text-body-sm text-on-surface leading-relaxed break-words whitespace-pre-wrap">${escapeHtml(item.message)}</p>
              </div>

              <div>
                <span class="font-label-md text-label-md text-on-surface block mb-1.5">Warning Signs</span>
                <ul class="flex flex-col gap-1.5">${signsHtml}</ul>
              </div>

              <div class="bg-emerald-50 border border-emerald-200 rounded-xl p-space-sm flex items-start gap-2">
                <span class="material-symbols-outlined text-emerald-700 text-[18px] shrink-0 mt-0.5">verified_user</span>
                <div>
                  <span class="font-label-sm text-label-sm text-emerald-900 uppercase tracking-wider block">Safe Action</span>
                  <p class="font-body-sm text-body-sm text-emerald-800">${escapeHtml(item.safeAction)}</p>
                </div>
              </div>
            </div>

            <a class="w-full inline-flex items-center justify-center gap-2 px-space-md py-3 rounded-lg bg-primary text-on-primary font-label-lg text-label-lg hover:bg-secondary transition-colors shadow-sm" href="/checker?example=${encodeURIComponent(item.id)}">
              <span class="material-symbols-outlined text-[18px]">manage_search</span>
              <span>Check this message</span>
            </a>
          </article>
        `;
      })
      .join("");
  } catch {
    if (errorBox) errorBox.classList.remove("hidden");
  }
});
