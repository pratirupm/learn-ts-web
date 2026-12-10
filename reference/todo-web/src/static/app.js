(() => {
  const root = document.documentElement;
  const toggles = document.querySelectorAll("[data-theme-toggle]");
  const meta = document.querySelector('meta[name="theme-color"]');

  const syncTheme = () => {
    const dark = root.classList.contains("dark");
    toggles.forEach((button) => {
      button.setAttribute("aria-pressed", String(dark));
      button.textContent = dark ? "Light" : "Dark";
    });
    if (meta) meta.content = dark ? "#0a0a0a" : "#ffffff";
  };

  toggles.forEach((button) => {
    button.addEventListener("click", () => {
      const dark = !root.classList.contains("dark");
      root.classList.toggle("dark", dark);
      try {
        localStorage.setItem("theme", dark ? "dark" : "light");
      } catch (_) {
        /* storage unavailable */
      }
      syncTheme();
    });
  });

  syncTheme();

  document.querySelectorAll("[data-toggle-password]").forEach((button) => {
    const input = document.getElementById(button.dataset.togglePassword);
    if (!input) return;
    button.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      button.setAttribute("aria-pressed", String(show));
      button.textContent = show ? "Hide" : "Show";
    });
  });

  document.querySelectorAll("[data-copy]").forEach((button) => {
    const target = document.getElementById(button.dataset.copy);
    if (!target || !navigator.clipboard) return;
    const status = document.getElementById(button.dataset.copyStatus || "");
    let timer;
    button.hidden = false;
    button.addEventListener("click", async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        if (status) status.textContent = "Copied.";
        timer = setTimeout(() => {
          if (status) status.textContent = "";
        }, 2500);
      } catch (_) {
        if (status) {
          status.textContent = "Copy failed. Select the token instead.";
        }
        timer = setTimeout(() => {
          if (status) status.textContent = "";
        }, 3500);
      }
    });
  });
})();
