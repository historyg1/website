(() => {
  const nav = document.querySelector(".site-header nav");
  const links = Array.from(nav.querySelectorAll("a"));
  const current = links.findIndex(link => link.hasAttribute("aria-current"));
  if (current < 0) return;
  const select = index => nav.style.setProperty("--tab", index);
  select(current);
  nav.classList.add("sliding-nav");
  let timer;
  nav.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    event.preventDefault();
    clearTimeout(timer);
    select(links.indexOf(link));
    timer = setTimeout(() => location.assign(link.href), 185);
  });
  window.addEventListener("pagehide", () => clearTimeout(timer));
  window.addEventListener("pageshow", () => select(current));
})();
