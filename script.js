const root = document.documentElement;
const themeButtons = document.querySelectorAll("[data-theme-toggle]");

function updateTheme(theme) {
  root.dataset.theme = theme;
  const isDark = theme === "dark";
  themeButtons.forEach((button) => {
    const label = isDark ? "Light" : "Dark";
    button.setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} mode`);
    button.setAttribute("title", `Switch to ${isDark ? "light" : "dark"} mode`);
    const text = button.querySelector(".theme-label");
    if (text) text.textContent = label;
  });
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = isDark ? "#151c19" : "#f7f8f6";
}

const savedTheme = localStorage.getItem("yan-paing-theme");
updateTheme(savedTheme === "dark" ? "dark" : "light");

themeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    updateTheme(theme);
    localStorage.setItem("yan-paing-theme", theme);
  });
});

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});

const filterButtons = document.querySelectorAll("[data-filter]");
const articleCards = document.querySelectorAll("[data-category]");
const emptyState = document.querySelector("[data-empty-state]");
const searchForm = document.querySelector("[data-search-form]");
const searchInput = document.querySelector("[data-search]");
const searchStatus = document.querySelector("[data-search-status]");

if (filterButtons.length) {
  const categoryCounts = { all: articleCards.length };
  articleCards.forEach((card) => {
    categoryCounts[card.dataset.category] = (categoryCounts[card.dataset.category] || 0) + 1;
  });
  document.querySelectorAll("[data-count]").forEach((counter) => {
    counter.textContent = categoryCounts[counter.dataset.count] || 0;
  });

  const params = new URLSearchParams(window.location.search);
  let activeCategory = (params.get("category") || "all").toLowerCase();
  let activeTag = (params.get("tag") || "").trim().toLowerCase();
  const initialFilter = Array.from(filterButtons).find((button) => button.dataset.filter === activeCategory);
  filterButtons.forEach((button) => {
    const isActive = button === initialFilter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });

  function applyFilters() {
    const query = searchInput ? searchInput.value.trim().toLocaleLowerCase() : "";
    let visibleCount = 0;
    articleCards.forEach((card) => {
      const categoryMatches = activeCategory === "all" || card.dataset.category === activeCategory;
      const tags = (card.dataset.tags || "").toLocaleLowerCase();
      const tagMatches = !activeTag || tags.split(/\s+/).includes(activeTag);
      const articleButton = card.querySelector("[data-article]");
      const articleTemplate = articleButton ? document.getElementById(articleButton.dataset.article) : null;
      const fullText = card.dataset.search || (articleTemplate ? articleTemplate.content.textContent : "");
      const searchableText = `${card.textContent} ${tags} ${fullText}`.toLocaleLowerCase();
      const queryMatches = !query || searchableText.includes(query);
      const isVisible = categoryMatches && tagMatches && queryMatches;
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });
    if (emptyState) emptyState.hidden = visibleCount > 0;
    if (searchStatus) {
      const filterDescription = activeTag ? ` tagged ${activeTag}` : activeCategory !== "all" ? ` in ${activeCategory}` : "";
      searchStatus.textContent = `${visibleCount} ${visibleCount === 1 ? "article" : "articles"} found${filterDescription}${query ? ` for “${query}”` : ""}.`;
    }
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.filter;
      activeTag = "";
      filterButtons.forEach((filter) => {
        const isActive = filter === button;
        filter.classList.toggle("is-active", isActive);
        filter.setAttribute("aria-pressed", String(isActive));
      });
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete("tag");
      if (activeCategory === "all") nextUrl.searchParams.delete("category");
      else nextUrl.searchParams.set("category", activeCategory);
      window.history.replaceState({}, "", nextUrl);
      applyFilters();
    });
  });

  if (searchForm) searchForm.addEventListener("submit", (event) => event.preventDefault());
  if (searchInput) searchInput.addEventListener("input", applyFilters);
  applyFilters();
}

const articleModal = document.querySelector("[data-article-modal]");
const modalBody = document.querySelector("[data-modal-body]");

if (articleModal && modalBody) {
  document.querySelectorAll("[data-article]").forEach((button) => {
    button.addEventListener("click", () => {
      const template = document.getElementById(button.dataset.article);
      if (!template) return;
      modalBody.replaceChildren(template.content.cloneNode(true));
      articleModal.showModal();
    });
  });

  document.querySelectorAll("[data-modal-close]").forEach((button) => {
    button.addEventListener("click", () => articleModal.close());
  });

  articleModal.addEventListener("click", (event) => {
    if (event.target === articleModal) articleModal.close();
  });
}
