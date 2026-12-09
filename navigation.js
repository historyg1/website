(() => {
  const nav = document.querySelector(".site-header nav");
  const links = Array.from(nav.querySelectorAll("a"));
  const mobile = matchMedia("(max-width: 760px)");
  const menu = document.createElement("dialog");
  menu.id = "mobile-menu";
  menu.setAttribute("aria-labelledby", "menu-title");
  menu.innerHTML = '<div class="menu-heading"><h2 id="menu-title">Меню</h2></div>';
  menu.append(nav.cloneNode(true));
  document.body.append(menu);
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "menu-toggle";
  toggle.setAttribute("aria-label", "Открыть меню");
  toggle.setAttribute("aria-haspopup", "dialog");
  toggle.setAttribute("aria-controls", menu.id);
  toggle.setAttribute("aria-expanded", "false");
  toggle.innerHTML = '<span aria-hidden="true"></span>'.repeat(3);
  const slot = document.createElement("div");
  slot.className = "menu-toggle-slot";
  nav.after(slot);
  slot.append(toggle);
  nav.parentElement.classList.add("mobile-menu-ready");
  const heading = menu.querySelector(".menu-heading");
  const alignHeading = () => {
    const header = nav.parentElement.getBoundingClientRect();
    menu.style.paddingTop = Math.max(0, header.top) + "px";
    menu.style.paddingInline = header.left + "px";
    heading.style.width = header.width + "px";
    heading.style.height = header.height + "px";
  };
  const setOpen = open => {
    if (open === menu.open) return;
    // Keep an interrupted icon transition continuous when moving the button.
    const lines = Array.from(toggle.children);
    const before = lines.map(line => {
      const style = getComputedStyle(line);
      return { transform: style.transform, opacity: style.opacity };
    });
    if (open) {
      alignHeading();
      heading.append(toggle);
      menu.showModal();
    } else {
      menu.close();
      slot.append(toggle);
    }
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    if (mobile.matches) toggle.focus({ preventScroll: true });
    if (mobile.matches && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      lines.forEach((line, index) => {
        line.getAnimations().forEach(animation => animation.cancel());
        const style = getComputedStyle(line);
        line.animate([before[index], { transform: style.transform, opacity: style.opacity }],
          { duration: 180, easing: "ease-in-out" });
      });
    }
  };
  toggle.onclick = () => setOpen(!menu.open);
  menu.oncancel = event => { event.preventDefault(); setOpen(false); };
  window.addEventListener("resize", () => {
    if (menu.open && mobile.matches) alignHeading();
    else if (menu.open) setOpen(false);
  });
  window.addEventListener("pagehide", () => setOpen(false));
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
