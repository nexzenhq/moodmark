(() => {
  const stored = localStorage.getItem("moodmark_dark");
  const dark =
    stored === null
      ? matchMedia("(prefers-color-scheme: dark)").matches
      : stored === "true";
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
})();
