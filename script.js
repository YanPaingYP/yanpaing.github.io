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
  if (themeColor) themeColor.content = isDark ? "#20231f" : "#f6f5f0";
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

if (filterButtons.length) {
  const categoryCounts = { all: articleCards.length };
  articleCards.forEach((card) => {
    categoryCounts[card.dataset.category] = (categoryCounts[card.dataset.category] || 0) + 1;
  });
  document.querySelectorAll("[data-count]").forEach((counter) => {
    counter.textContent = categoryCounts[counter.dataset.count] || 0;
  });

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const category = button.dataset.filter;
      let visibleCount = 0;
      filterButtons.forEach((filter) => {
        const isActive = filter === button;
        filter.classList.toggle("is-active", isActive);
        filter.setAttribute("aria-pressed", String(isActive));
      });
      articleCards.forEach((card) => {
        const isVisible = category === "all" || card.dataset.category === category;
        card.hidden = !isVisible;
        if (isVisible) visibleCount += 1;
      });
      if (emptyState) emptyState.hidden = visibleCount > 0;
    });
  });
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
