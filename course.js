(() => {
  const lessons = [...document.querySelectorAll(".lesson[data-title]")];
  const toc = document.querySelector("#toc-nav");
  const searchInput = document.querySelector("#course-search");
  const searchStatus = document.querySelector("#search-status");
  const clearSearch = document.querySelector("#clear-search");
  const topProgress = document.querySelector("#top-progress");
  const ring = document.querySelector("#progress-ring");
  const progressCopy = document.querySelector("#progress-copy");
  const storageKey = `course-progress:${document.body.dataset.course || document.title}`;
  let completed = new Set();

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (Array.isArray(saved)) {
      completed = new Set(saved.filter((id) => lessons.some((lesson) => lesson.id === id)));
    }
  } catch {
    completed = new Set();
  }

  lessons.forEach((lesson, index) => {
    const title = lesson.dataset.title;
    const link = document.createElement("a");
    link.href = `#${lesson.id}`;
    link.dataset.target = lesson.id;
    link.innerHTML = `
      <span class="toc-index">${String(index + 1).padStart(2, "0")}</span>
      <span>${title}</span>
      <span class="toc-done" aria-hidden="true">✓</span>
    `;
    toc.appendChild(link);
  });

  const tocLinks = [...toc.querySelectorAll("a")];

  function save() {
    localStorage.setItem(storageKey, JSON.stringify([...completed]));
  }

  function renderProgress() {
    const percent = Math.round((completed.size / lessons.length) * 100);
    ring.style.background = `conic-gradient(var(--teal) ${percent}%, #d5e8e7 ${percent}%)`;
    ring.dataset.percent = `${percent}%`;
    progressCopy.textContent = `已完成 ${completed.size} / ${lessons.length} 节`;

    document.querySelectorAll(".complete-toggle").forEach((button) => {
      const done = completed.has(button.dataset.complete);
      button.classList.toggle("done", done);
      button.setAttribute("aria-pressed", String(done));
      button.textContent = done ? "✓ 已完成" : "○ 标记完成";
    });

    tocLinks.forEach((link) => {
      link.classList.toggle("done", completed.has(link.dataset.target));
    });
  }

  document.querySelectorAll(".complete-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const id = button.dataset.complete;
      if (completed.has(id)) {
        completed.delete(id);
      } else {
        completed.add(id);
      }
      save();
      renderProgress();
    });
  });

  document.querySelectorAll(".copy-button").forEach((button) => {
    button.addEventListener("click", async () => {
      const shell = button.closest(".code-shell");
      const code = shell.querySelector("code").innerText;
      const original = button.textContent;
      try {
        await navigator.clipboard.writeText(code);
        button.textContent = "已复制";
      } catch {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(shell.querySelector("code"));
        selection.removeAllRanges();
        selection.addRange(range);
        button.textContent = "按 Ctrl+C";
      }
      window.setTimeout(() => {
        button.textContent = original;
      }, 1500);
    });
  });

  if (searchInput) {
    const applySearch = () => {
      const query = searchInput.value.trim().toLowerCase();
      if (!query) {
        lessons.forEach((lesson) => {
          lesson.hidden = false;
          lesson.querySelector(".lesson-card")?.classList.remove("match");
        });
        searchStatus.classList.remove("visible");
        return;
      }

      let count = 0;
      lessons.forEach((lesson) => {
        const matched = lesson.textContent.toLowerCase().includes(query);
        lesson.hidden = !matched;
        lesson.querySelector(".lesson-card")?.classList.toggle("match", matched);
        if (matched) count += 1;
      });

      searchStatus.classList.add("visible");
      searchStatus.textContent = count
        ? `找到 ${count} 个相关章节。按 Esc 清除搜索。`
        : "没有找到相关内容，请尝试更短的关键词。";
    };

    searchInput.addEventListener("input", applySearch);
    searchInput.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        searchInput.value = "";
        applySearch();
      }
    });
    clearSearch?.addEventListener("click", () => {
      searchInput.value = "";
      applySearch();
      searchInput.focus();
    });
  }

  const observer = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
    if (!visible.length) return;
    tocLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.target === visible[0].target.id);
    });
  }, {
    rootMargin: "-18% 0px -58% 0px",
    threshold: [0.05, 0.2, 0.5]
  });

  lessons.forEach((lesson) => observer.observe(lesson));

  function updateReadingProgress() {
    const total = document.documentElement.scrollHeight - window.innerHeight;
    topProgress.style.width = `${total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0}%`;
  }

  window.addEventListener("scroll", updateReadingProgress, { passive: true });
  window.addEventListener("resize", updateReadingProgress);
  renderProgress();
  updateReadingProgress();
})();
