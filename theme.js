(() => {
  const KEY = "spinner-theme";
  const THEMES = ["dark", "light", "blue", "red"];
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll("[data-theme-option]")];

  function applyTheme(theme) {
    const next = THEMES.includes(theme) ? theme : "dark";
    root.setAttribute("data-theme", next);
    root.classList.toggle("light", next === "light");
    localStorage.setItem(KEY, next);
    buttons.forEach((button) => {
      const active = button.dataset.themeOption === next;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  const saved = localStorage.getItem(KEY);
  applyTheme(saved === "light" || saved === "blue" || saved === "red" ? saved : "dark");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      applyTheme(button.dataset.themeOption);
    });
  });
})();
