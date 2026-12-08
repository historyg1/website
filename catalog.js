(() => {
  const byId = id => document.getElementById(id);
  const dialog = byId("catalog-dialog");
  const body = byId("catalog-body");
  const notice = byId("catalog-notice");
  const close = byId("closeModal");
  let entries = window.epochCatalog;
  let session = null;

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function button(label, action, className) {
    const control = node("button", label, className);
    control.type = "button";
    control.onclick = action;
    return control;
  }

  function render() {
    byId("epochs").replaceChildren();
    byId("camps").replaceChildren();
    byId("catalog-tools").replaceChildren();
    byId("admin").textContent = session ? "Выйти из админки" : "Администраторам";
    if (session) byId("catalog-tools").append(button("+ Добавить игру", () => edit()));
    for (const game of [...entries].sort((a,b) => a.order - b.order)) {
      const card = node("article", undefined, "epoch-card");
      const image = node("img");
      image.src = game.image;
      image.alt = "";
      image.loading = "lazy";
      const copy = node("div");
      copy.append(node("span", game.era + " · " + game.period, "epoch-period"), node("h2", game.title), node("p", game.summary));
      const tags = node("ul");
      tags.setAttribute("aria-label","Рекомендации");
      tags.append(node("li", game.grade), node("li", game.age), node("li", game.players + " человек"));
      const details = button("Подробнее", () => showGame(game));
      details.setAttribute("aria-label", "Подробнее об игре «" + game.title + "»");
      details.setAttribute("aria-haspopup", "dialog");
      const footer = node("div", undefined, "epoch-footer");
      footer.append(tags, details);
      card.append(image, copy);
      if (session) {
        const actions = node("div", undefined, "actions");
        actions.append(button("Редактировать", () => edit(game)), button("Удалить", () => confirmDelete(game), "danger"));
        card.append(actions);
      }
      card.append(footer);
      byId(game.kind === "camp" ? "camps" : "epochs").append(card);
    }
  }

  function showGame(game) {
    open(game.title);
    body.append(node("p", game.details));
    const panel = node("section", undefined, "epoch-session");
    panel.append(node("h3", "Ближайшая дата"));
    const titleKey = title => title.trim().toLocaleLowerCase("ru").replace(/\s+/g, " ");
    const start = event => Date.parse(event.date + "T" + event.time + ":00+03:00");
    const now = Date.now();
    const next = window.schedule
      .filter(event => titleKey(event.title) === titleKey(game.title) && start(event) >= now)
      .sort((a, b) => start(a) - start(b))[0];
    if (next) {
      const day = new Date(start(next)).toLocaleDateString("ru-RU", {
        day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Moscow"
      });
      const price = Number(next.price).toLocaleString("ru-RU") + " ₽";
      panel.append(node("p", [day, next.time, next.city, price].join(" · ")));
      const signup = node("a", "Записаться", "btn primary");
      signup.href = "booking.html?game=" + encodeURIComponent(next.id);
      panel.append(signup);
    } else {
      panel.append(node("p", "Ближайшая дата пока не назначена."));
    }
    body.append(panel);
  }

  function open(title) {
    byId("catalog-heading").textContent = title;
    notice.textContent = "";
    body.replaceChildren();
    if (!dialog.open) dialog.showModal();
  }
  close.onclick = () => dialog.close();
  dialog.oncancel = event => { if (close.disabled) event.preventDefault(); };
  function outside(event) {
    const r = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom);
  }
  let startedOutside = false;
  dialog.onpointerdown = event => { startedOutside = outside(event); };
  dialog.onclick = event => { if (!close.disabled && startedOutside && outside(event)) dialog.close(); };

  function field(form, label, key, value, type = "text") {
    const wrapper = node("label",label);
    const input = node(type === "textarea" ? "textarea" : "input");
    if (type !== "textarea") input.type = type;
    input.name = key;
    input.required = true;
    input.value = value ?? "";
    wrapper.append(input);
    form.append(wrapper);
    return input;
  }

  async function run(action) {
    if (close.disabled) return;
    body.inert = close.disabled = true;
    notice.textContent = "";
    try {
      await action();
      dialog.close();
      render();
    } catch (err) {
      notice.textContent = err instanceof TypeError ? "Не удалось связаться с GitHub. Проверьте соединение." : err.message;
    } finally {
      body.inert = close.disabled = false;
    }
  }

  async function api(path, token, options) {
    const response = await fetch("https://api.github.com/repos/historyg1/website" + path, {
      ...options, cache: "no-store", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }
    });
    if (!response.ok) throw Error(response.status === 409 ? "Каталог изменился. Войдите снова, чтобы получить свежую версию." : "GitHub отклонил запрос (" + response.status + "). Проверьте доступ к репозиторию.");
    return response.json();
  }

  byId("admin").onclick = event => {
    event.preventDefault();
    if (session) { session = null; render(); return; }
    open("Вход администратора");
    const form = node("form");
    const input = field(form,"Токен GitHub","token","","password");
    input.autocomplete = "off";
    form.append(node("button","Войти"));
    body.append(form);
    input.focus();
    form.onsubmit = event => {
      event.preventDefault();
      run(async () => {
        const token = input.value.trim();
        const info = await api("", token);
        if (!info.permissions?.admin) throw Error("Вход доступен администраторам репозитория.");
        const branch = info.default_branch;
        const file = await api("/contents/catalog-data.js?ref=" + encodeURIComponent(branch),token);
        const raw = new TextDecoder().decode(Uint8Array.from(atob(file.content), c => c.charCodeAt(0)));
        entries = JSON.parse(raw.trim().replace(/^window\.epochCatalog\s*=\s*/, "").replace(/;$/, ""));
        session = {token, branch, sha: file.sha};
        input.value = "";
      });
    };
  };

  function save(next) {
    return run(async () => {
      const bytes = new TextEncoder().encode("window.epochCatalog = " + JSON.stringify(next,null,2) + ";\n");
      const content = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(""));
      const result = await api("/contents/catalog-data.js",session.token,{method:"PUT",body:JSON.stringify({
        message:"Обновить каталог игр",branch:session.branch,sha:session.sha,content
      })});
      session.sha = result.content.sha;
      entries = next;
    });
  }

  function confirmDelete(game) {
    open("Подтвердите");
    body.append(node("p","Вы точно хотите удалить «" + game.title + "» из каталога?"));
    const actions = node("div",undefined,"actions");
    const cancel = button("Отменить", () => dialog.close());
    actions.append(button("Удалить", () => save(entries.filter(item => item.id !== game.id)), "danger"),cancel);
    body.append(actions);
    cancel.focus();
  }

  function edit(game) {
    open(game ? "Редактировать игру" : "Добавить игру");
    const form = node("form");
    field(form,"Название","title",game?.title);
    const label = node("label","Раздел");
    const kind = node("select");
    kind.name = "kind";
    kind.add(new Option("Исторические эпохи","era"));
    kind.add(new Option("Лагерь","camp"));
    kind.value = game?.kind || "era";
    label.append(kind);
    form.append(label);
    field(form,"Порядок в каталоге","order",game?.order ?? Math.max(0,...entries.map(item => item.order)) + 10,"number");
    field(form,"Эпоха","era",game?.era);
    field(form,"Период","period",game?.period);
    field(form,"Краткое описание","summary",game?.summary,"textarea");
    field(form,"Подробнее об игре","details",game?.details,"textarea");
    field(form,"Классы","grade",game?.grade);
    field(form,"Возраст","age",game?.age);
    field(form,"Число участников, например 15–30","players",game?.players);
    const image = field(form,"Иллюстрация — путь в photos/ или ссылка HTTPS","image",game?.image);
    form.append(node("button","Сохранить"));
    body.append(form);
    form.onsubmit = event => {
      event.preventDefault();
      const item = Object.fromEntries(new FormData(form));
      for (const key of Object.keys(item)) item[key] = item[key].trim();
      if (Object.values(item).includes("")) { notice.textContent = "Заполните все поля."; return; }
      if (!/^(https:\/\/|photos\/)/.test(item.image)) { notice.textContent = "Укажите путь в photos/ или ссылку HTTPS."; image.focus(); return; }
      item.order = Number(item.order);
      item.id = game?.id || crypto.randomUUID();
      save(game ? entries.map(old => old.id === item.id ? item : old) : [...entries,item]);
    };
  }

  dialog.addEventListener("invalid", event => {
    event.preventDefault();
    if (event.target === event.target.form?.querySelector(":invalid")) {
      notice.textContent = "Проверьте поле «" + event.target.labels[0].firstChild.textContent + "».";
      event.target.focus();
    }
  }, true);
  render();
})();
