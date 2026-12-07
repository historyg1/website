"use strict";
const $ = id => document.getElementById(id);
const introToggle = $("intro-toggle");
const motionAllowed = matchMedia("(prefers-reduced-motion: no-preference)");
introToggle.onclick = () => {
  const opening = introToggle.getAttribute("aria-expanded") !== "true";
  introToggle.setAttribute("aria-expanded", String(opening));
  $("intro-details").inert = !opening;
};

function animateHeadline() {
  const heading = document.querySelector(".intro-copy h1");
  const phrases = ["История, которую\nсоздаёшь ты", "Твоя эпоха.\nТвой ход.", "Союзы рождаются\nза столом"];
  heading.setAttribute("aria-label", phrases[0].replace("\n", " "));
  heading.replaceChildren();
  // Reserve the tallest phrase at the current viewport and font size.
  for (const phrase of phrases) {
    const spacer = document.createElement("span");
    spacer.textContent = phrase;
    spacer.className = "headline-spacer";
    spacer.setAttribute("aria-hidden", "true");
    heading.append(spacer);
  }
  const line = document.createElement("span");
  line.setAttribute("aria-hidden", "true");
  heading.append(line);
  let timer;
  function start() {
    clearTimeout(timer);
    line.textContent = phrases[0];
    if (!motionAllowed.matches || document.hidden) return;
    let index = 0, length = phrases[0].length, deleting = true;
    function tick() {
      length += deleting ? -1 : 1;
      line.textContent = phrases[index].slice(0, length);
      let delay = deleting ? 35 : 70;
      if (length === 0) {
        index = (index + 1) % phrases.length;
        deleting = false;
        delay = 240;
      } else if (length === phrases[index].length) {
        deleting = true;
        delay = 3200;
      }
      timer = setTimeout(tick, delay);
    }
    timer = setTimeout(tick, 3200);
  }
  motionAllowed.addEventListener("change", start);
  document.addEventListener("visibilitychange", start);
  start();
}
animateHeadline();
const repo = "https://api.github.com/repos/historyg1/website";
let games = window.schedule, token = "", sha = "", branch = "";
function el(tag, value) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  return node;
}
function button(title, action, primary=false, icon="") {
  const b = el("button", title);
  b.type = "button";
  b.onclick = action;
  if(icon){
    const mark=el("span",icon);
    mark.className="action-icon";
    mark.setAttribute("aria-hidden","true");
    b.prepend(mark);
  }
  if (primary) b.className = "primary";
  return b;
}
function openBox(title) {
  $("heading").textContent = title;
  $("body").replaceChildren();
  $("notice").textContent = "";
  if (!$("modal").open) $("modal").showModal();
}
$("closeModal").onclick = () => $("modal").close();
const modal = $("modal");
function onBackdrop(event) {
  const bounds = modal.getBoundingClientRect();
  return event.target === modal && (event.clientX < bounds.left || event.clientX > bounds.right ||
    event.clientY < bounds.top || event.clientY > bounds.bottom);
}
let pressedOutside = false;
modal.onpointerdown = event => { pressedOutside = onBackdrop(event); };
modal.onclick = event => {
  if (pressedOutside && onBackdrop(event) && !$("closeModal").disabled) modal.close();
  pressedOutside = false;
};
modal.oncancel = event => { if ($("closeModal").disabled) event.preventDefault(); };
function when(g) {
  return new Date(g.date+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"})+" · "+g.time+" · "+g.city;
}
function price(g) {return Number(g.price).toLocaleString("ru-RU")+" ₽";}
function photo(g) {
  const img = el("img"); img.alt = "Иллюстрация к игре «"+g.title+"»";
  img.src = g.photo; return img;
}
function details(g) {
  if (annual) showCalendarPhoto(g);
  openBox(g.title);
  $("body").append(photo(g),el("p",g.description),el("p",when(g)),el("p",price(g)),button("Записаться",()=>signup(g),true));
}
function field(form, caption, name, value="", type="text") {
  const label = el("label",caption);
  const input = el(type==="textarea"?"textarea":"input");
  if(type!=="textarea") input.type = type;
  input.name=name; input.value=value; input.required=true;
  label.append(input); form.append(label); return input;
}
modal.addEventListener("invalid", event => {
  event.preventDefault();
  const input = event.target;
  if (input !== input.form?.querySelector(":invalid")) return;
  const label = input.labels?.[0]?.firstChild?.textContent || "Значение";
  let message = "Проверьте поле «" + label + "».";
  if (input.validity.valueMissing) message = "Заполните поле «" + label + "».";
  else if (input.type === "email") message = "Введите электронную почту, например name@example.ru.";
  else if (input.name === "time") message = "Введите время от 00:00 до 23:59.";
  $("notice").textContent = message;
  input.focus();
}, true);
modal.addEventListener("input", () => { $("notice").textContent = ""; });

function signup(g) {
  location.assign("booking.html?game="+encodeURIComponent(g.id));
}
let annual = false;
let displayedMonth = "";
const defaultPhoto = "photos/catalog-1.jpg";
const calendarImage = document.querySelector(".calendar-photo img");
calendarImage.onload = () => {
  if (motionAllowed.matches) calendarImage.animate([{opacity: 0.45}, {opacity: 1}], 180);
};
function showCalendarPhoto(game) {
  const source = game?.photo || defaultPhoto;
  if (calendarImage.getAttribute("src") !== source) calendarImage.src = source;
}
calendarImage.onerror = () => showCalendarPhoto();
let dateFilter = "";
const monthLabel = new Intl.DateTimeFormat("ru-RU", {month:"long", year:"numeric"});
const pad = number => String(number).padStart(2,"0");
function drawCalendar(events, today) {
  showCalendarPhoto(events.find(game => game.date === dateFilter));
  if (!displayedMonth) {
    const first = events.find(g => g.date >= today) || events[0];
    displayedMonth = (first?.date || today).slice(0,7);
  }
  const [year, month] = displayedMonth.split("-").map(Number);
  const years = new Set([today.slice(0,4), String(year), ...games.map(g => g.date.slice(0,4))]);
  $("year").replaceChildren(...Array.from(years).sort().map(y => new Option(y,y)));
  $("year").value = String(year);
  $("month").replaceChildren(...Array.from({length:12}, (_,i) =>
    new Option(new Date(year,i,1).toLocaleString("ru-RU",{month:"long"}),pad(i+1))));
  $("month").value = pad(month);
  $("fullYear").setAttribute("aria-pressed",String(!dateFilter));
  $("fullMonth").setAttribute("aria-pressed",String(dateFilter===displayedMonth));
  const days = $("days");
  if (days.dataset.month && days.dataset.month !== displayedMonth && motionAllowed.matches) {
    const offsetX = displayedMonth > days.dataset.month ? 10 : -10;
    days.animate([{transform: "translateX("+offsetX+"px)", opacity: 0.6}, {transform: "none", opacity: 1}], {duration: 170, easing: "ease-out"});
  }
  days.dataset.month = displayedMonth;
  days.replaceChildren(...["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(d => el("small",d)));
  const offset = (new Date(year, month-1, 1).getDay()+6)%7;
  for(let i=0;i<offset;i++) days.append(el("span"));
  const dates = new Set(events.map(g => g.date));
  for(let day=1;day<=new Date(year,month,0).getDate();day++){
    const date = displayedMonth+"-"+pad(day);
    const cell = button(day,()=>{dateFilter=date;render();$("days").querySelector('[aria-pressed="true"]').focus();},date===dateFilter);
    cell.setAttribute("aria-pressed",String(date===dateFilter));
    cell.setAttribute("aria-label",date+(dates.has(date)?" — есть игры":""));
    if(dates.has(date)) cell.classList.add("has-games");
    days.append(cell);
  }
}
function render() {
  const chosen=$("city").value;
  $("city").replaceChildren(new Option("Все города",""),...Array.from(new Set(games.map(g=>g.city))).sort().map(c=>new Option(c,c)));
  $("city").value=chosen;
  $("cards").replaceChildren();
  const events = games.filter(g => !$("city").value || g.city === $("city").value)
    .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const now = new Date();
  const today = now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());
  $("calendar").hidden = !annual;
  $("cards").classList.toggle("year-list",annual);
  for(const [id,active] of [["annual",annual],["upcoming",!annual]]){
    $(id).setAttribute("aria-pressed",String(active));
    $(id).classList.toggle("primary",active);
  }
  if(annual) drawCalendar(events,today);
  let lastMonth = "";
  for(const g of events){
    if(annual){
      if(!g.date.startsWith(dateFilter || displayedMonth.slice(0,4))) continue;
      const month = g.date.slice(0,7);
      if(month!==lastMonth) $("cards").append(el("h3",monthLabel.format(new Date(g.date+"T12:00:00"))));
      lastMonth = month;
      const row = el("article");
      const date = new Date(g.date+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"long"});
      row.append(el("small",date+" · "+g.time),el("strong",g.title),el("span",g.city),el("small",price(g)),button("Подробнее",()=>details(g)));
      if(token) row.append(adminButtons(g));
      $("cards").append(row);
      continue;
    }
    if(g.date < today) continue;
    const card=el("article"), actions=el("div");
    actions.className="actions";
    actions.append(button("Подробнее",()=>details(g)),button("Записаться",()=>signup(g),true));
    if(token) actions.append(adminButtons(g));
    card.append(photo(g),el("h2",g.title),el("p",when(g)),el("p",price(g)),actions);
    $("cards").append(card);
  }
  if(!$("cards").childElementCount)$("cards").append(el("p","На выбранные даты игр нет."));
  $("admin").textContent=token?"Выйти":"Администраторам";
  $("editor").replaceChildren();
  if(token)$("editor").append(button("Добавить игру",()=>edit({}),false,"+"));
}
$("city").onchange=()=>{if(!dateFilter) displayedMonth=""; render();};
$("annual").onclick=()=>{annual=true;render();};
$("upcoming").onclick=()=>{annual=false;render();};
$("year").onchange=()=>{displayedMonth=$("year").value+"-"+$("month").value;dateFilter="";render();};
$("month").onchange=()=>{displayedMonth=$("year").value+"-"+$("month").value;dateFilter=displayedMonth;render();};
$("fullYear").onclick=()=>{dateFilter="";render();};
$("fullMonth").onclick=()=>{dateFilter=displayedMonth;render();};
function shiftMonth(step) {
  const [year, month] = displayedMonth.split("-").map(Number);
  const target = new Date(year, month - 1 + step, 1);
  displayedMonth = target.getFullYear() + "-" + pad(target.getMonth() + 1);
  dateFilter = displayedMonth;
  render();
}
$("prevMonth").onclick = () => shiftMonth(-1);
$("nextMonth").onclick = () => shiftMonth(1);
async function api(path,credential,options={}) {
  const r=await fetch(repo+path,{...options,cache:"no-store",headers:{Authorization:"Bearer "+credential,"Content-Type":"application/json"}});
  if(!r.ok)throw Error(r.status===409?"Расписание уже изменилось. Войдите снова и повторите правку.":"GitHub отклонил запрос ("+r.status+"). Проверьте доступ к репозиторию.");
  return r.json();
}
$("admin").onclick=event=>{
  event.preventDefault();
  if(token){token="";render();return;}
  openBox("Вход администратора");
  const form=el("form");
  $("body").append(form);
  const input=field(form,"Пароль","token","","password");
  input.autocomplete="off";
  const submit=el("button","Войти");form.append(submit);
  form.onsubmit=async e=>{
    e.preventDefault();submit.disabled=true;
    try{
      const credential=input.value.trim(), info=await api("",credential);
      if(!info.permissions?.admin)throw Error("Вход доступен администраторам репозитория.");
      const file=await api("/contents/games.js?ref="+encodeURIComponent(info.default_branch),credential);
      const raw=new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0)));
      const data=JSON.parse(raw.trim().replace(/^window\.schedule\s*=\s*/,"").replace(/;$/,""));
      games=data;sha=file.sha;branch=info.default_branch;token=credential;
      input.value="";$("modal").close();render();
    }catch(err){$("notice").textContent=err instanceof TypeError?"Не удалось связаться с сервером. Проверьте интернет-соединение.":err.message;}finally{submit.disabled=false;}
  };
};
async function saveSchedule(buildSchedule) {
    $("body").inert=true;
    $("closeModal").disabled=true;
    try {
      const next = await buildSchedule();
      const content="window.schedule = "+JSON.stringify(next,null,2)+";\n";
      const encoded=btoa(Array.from(new TextEncoder().encode(content),v=>String.fromCharCode(v)).join(""));
      const result=await api("/contents/games.js",token,{method:"PUT",body:JSON.stringify({message:"Обновить расписание игр",content:encoded,branch,sha})});
      sha=result.content.sha;games=next;$("modal").close();render();
    }catch(err){$("notice").textContent=err instanceof TypeError?"Не удалось связаться с сервером. Проверьте интернет-соединение.":err.message;}finally{$("body").inert=false;$("closeModal").disabled=false;}
  }

function confirmRemoval(game, cancelAction) {
  openBox("Подтвердите");
  const actions = el("div");
  actions.className = "actions";
  const remove = button("Удалить", () => saveSchedule(() => games.filter(item => item.id !== game.id)));
  remove.className = "danger";
  const cancel = button("Отменить", cancelAction);
  actions.append(remove, cancel);
  $("body").append(el("p","Вы точно хотите удалить «"+game.title+"» из общего расписания?"), actions);
  cancel.focus();
}
function adminButtons(game) {
  const remove = button("Удалить", () => confirmRemoval(game, () => modal.close()));
  remove.className = "danger";
  const controls = el("div");
  controls.className = "admin-actions";
  controls.append(button("Редактировать", () => edit(game), false, "✎"), remove);
  return controls;
}
function edit(g){
  openBox(g.id?"Изменить игру":"Добавить игру");
  const form=el("form");$("body").append(form);
  let photoFile=null;
  const photoStatus=el("p","Можно выбрать фото с устройства или перетащить файл сюда.");
  photoStatus.className="upload-status";

  for(const [key,label,type] of [["title","Название"],["date","Дата","date"],["time","Время","text"],["city","Город"],["price","Цена в рублях","number"],["photo","Путь к фото или ссылка HTTPS"],["description","Описание","textarea"]]){
    if(key==="city"){
      const labelElement=el("label","Город");
      const citySelect=el("select");
      citySelect.name="city";citySelect.required=true;
      const cities=new Set(["Москва","Санкт-Петербург",...games.map(game=>game.city).filter(Boolean)]);
      citySelect.replaceChildren(...Array.from(cities).sort((a,b)=>a.localeCompare(b,"ru")).map(city=>new Option(city,city)));
      citySelect.value=g.city||"Москва";
      labelElement.append(citySelect);
      const newCity=el("input");
      newCity.placeholder="Название города";
      newCity.name="city";
      newCity.required=true;
      newCity.pattern=".*\\S.*";
      newCity.disabled=true;
      const toggle=button("Добавить новый город",()=>{
        const adding=newCity.disabled;
        newCity.disabled=!adding;
        citySelect.disabled=adding;
        if(adding) citySelect.replaceWith(newCity);
        else newCity.replaceWith(citySelect);
        toggle.textContent=adding?"Выбрать из списка":"Добавить новый город";
        (adding?newCity:citySelect).focus();
      });
      form.append(labelElement,toggle);
      continue;
    }
    const input=field(form,label,key,g[key]??"",type);
    if(key==="time"){
      input.placeholder="ЧЧ:ММ";
      input.inputMode="numeric";
      input.maxLength=5;
      input.oninput=event=>{
        const before=input.value.slice(0,input.selectionStart).replace(/\D/g,"").length;
        const digits=input.value.replace(/\D/g,"").slice(0,4);
        const separator=digits.length>2 || (digits.length===2 && !event.inputType?.startsWith("delete"));
        input.value=digits.slice(0,2)+(separator?":":"")+digits.slice(2);
        const caret=Math.min(input.value.length,before+(separator && before>=2?1:0));
        input.setSelectionRange(caret,caret);
      };
      input.pattern="([01][0-9]|2[0-3]):[0-5][0-9]";
      input.title="Введите время в формате 24 часа, например 18:30";
    }
    if(key==="price")input.min=0;
    if(key==="photo"){

      input.placeholder="Можно указать готовый путь или загрузить фото ниже";
      const uploadLabel=el("label","Выбрать фото с устройства");
      uploadLabel.className="upload-label";
      const upload=el("input");
      upload.type="file";upload.accept="image/jpeg,image/png,image/webp,image/gif";
      upload.className="upload-input";upload.setAttribute("aria-label","Выбрать фото");
      uploadLabel.append(upload);
      uploadLabel.tabIndex=0;
      uploadLabel.setAttribute("role","button");
      uploadLabel.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();upload.click();}};
      upload.tabIndex=-1;
      form.append(uploadLabel,photoStatus);
      const selectFile=file=>{
        if(!file)return;
        if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){
          photoStatus.textContent="Выберите изображение JPG, PNG, WebP или GIF.";return;
        }
        if(file.size>8*1024*1024){photoStatus.textContent="Размер фото должен быть до 8 МБ.";return;}
        photoFile=file;
        input.required=false;
        photoStatus.textContent="Готово к загрузке: "+file.name;
        const preview=el("img");preview.className="upload-preview";preview.alt="Предпросмотр фото";
        preview.src=URL.createObjectURL(file);
        const previous=form.querySelector(".upload-preview");if(previous){URL.revokeObjectURL(previous.src);previous.remove();}
        photoStatus.after(preview);
      };
      upload.onchange=()=>selectFile(upload.files[0]);
      for(const zone of [input,uploadLabel]) {
      zone.addEventListener("dragover",event=>{event.preventDefault();zone.classList.add("is-dragging");});
      zone.addEventListener("dragleave",()=>zone.classList.remove("is-dragging"));
      zone.addEventListener("drop",event=>{
        event.preventDefault();zone.classList.remove("is-dragging");
        selectFile(event.dataTransfer.files[0]);
      });
      }
    }
  }
  form.append(el("button",g.id?"Сохранить расписание":"Создать расписание"));
  form.onsubmit=e=>{
    e.preventDefault();
    const item={...Object.fromEntries(new FormData(form)),id:g.id||crypto.randomUUID()};
    item.price=Number(item.price);
    item.city=item.city.trim();
    const knownCity=["Москва","Санкт-Петербург",...games.map(game=>game.city)].find(city=>city.localeCompare(item.city,"ru",{sensitivity:"accent"})===0);
    if(knownCity) item.city=knownCity;
    if(photoFile)item.photo="";
    saveSchedule(async () => {
      let next = g.id ? games.map(old => old.id === g.id ? item : old) : [...games,item];
      if(photoFile){
        photoStatus.textContent="Загружаю фото в репозиторий…";
        const extension={ "image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif" }[photoFile.type];
        const path="photos/uploads/"+Date.now()+"-"+crypto.randomUUID()+"."+extension;
        const bytes=new Uint8Array(await photoFile.arrayBuffer());
        const encodedPhoto=btoa(Array.from(bytes,value=>String.fromCharCode(value)).join(""));
        await api("/contents/"+path,token,{method:"PUT",body:JSON.stringify({message:"Добавить фото игры",content:encodedPhoto,branch})});
        next=next.map(item=>item.id===g.id||(!g.id&&item.id===next[next.length-1].id)?{...item,photo:path}:item);
      }
      return next;
    });
  };
  if(g.id){
    const remove = button("Удалить игру",()=>confirmRemoval(g,()=>{
      openBox("Изменить игру");
      $("body").append(form);
      remove.focus();
    }));
    remove.className = "danger";
    form.append(remove);
  }
}
render();
if (location.hash === "#admin") $("admin").click();
