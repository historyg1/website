"use strict";
// Адрес HTTPS сервиса тестовой оплаты. Пустое значение закрывает приём заказов.
const paymentApi = "";
const params = new URLSearchParams(location.search);
const content = document.querySelector("#checkout");
const title = document.querySelector("main h1");
function node(tag, text) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  return item;
}
function link(text, href) {
  const a = node("a",text); a.href=href; return a;
}
const money = amount => (amount/100).toLocaleString("ru-RU",{style:"currency",currency:"RUB"});
async function request(path,id,body={}) {
  const response=await fetch(paymentApi+path,{method:"POST",cache:"no-store",signal:AbortSignal.timeout(20000),
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+id},body:JSON.stringify(body)});
  if(!response.ok)throw Error(response.status===409?"Расписание изменилось. Выберите игру заново.":"Связаться с сервисом оплаты пока не удалось.");
  return response.json();
}
function booking(game) {
  if(!game){content.append(node("p","Выберите мероприятие в расписании."));return;}
  const summary=node("section"); summary.className="order-summary";
  const amount=Math.round(game.price*100);
  const date=new Date(game.date+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"});
  summary.append(node("h2",game.title),node("p",date+" · "+game.time+" · "+game.city),node("p","1 участник"),node("strong","Итого "+money(amount)));
  const form=node("form"); form.noValidate=true;
  const message=node("p",paymentApi?"Тестовый режим Альфа-Банка. Используйте тестовые данные.":"Онлайн-запись откроется позже. По вопросам участия свяжитесь с организатором.");
  message.setAttribute("role","status");
  function field(caption,type,auto,max){
    const label=node("label",caption),input=node("input");
    input.type=type;input.autocomplete=auto;input.required=true;input.maxLength=max;
    input.disabled=!paymentApi; label.append(input);form.append(label);return input;
  }
  form.append(message);
  const name=field("Имя участника","text","given-name",120);
  const email=field("Электронная почта для подтверждения и чека","email","email",254);
  const terms=node("p","Перед оплатой ознакомьтесь с ");
  terms.append(link("условиями участия","offer.html"),", ",link("правилами оплаты и возврата","payment-info.html")," и ",link("политикой обработки данных","privacy.html"),".");
  const pay=node("button","Перейти к оплате");pay.className="primary";pay.disabled=!paymentApi;
  form.append(terms,pay);
  if(!paymentApi)form.append(link("Написать организатору","mailto:historical.board.game@gmail.com"));
  content.append(summary,form);
  const id=crypto.randomUUID();
  form.onsubmit=async e=>{
    e.preventDefault();
    if(!paymentApi||pay.disabled)return;
    if(!name.value.trim()){message.textContent="Введите имя участника.";name.focus();return;}
    if(!email.validity.valid){message.textContent="Введите действующий адрес электронной почты.";email.focus();return;}
    pay.disabled=true;message.textContent="Создаём заказ…";
    try{
      const data=await request("/orders",id,{game:game.id,name:name.value.trim(),email:email.value.trim(),amount});
      location.assign(data.url);
    }catch(error){message.textContent=error.message.startsWith("Расписание")?error.message:"Не удалось открыть оплату. Попробуйте ещё раз.";pay.disabled=false;}
  };
}
async function result(){
  const id=location.hash.slice(1);
  if(!paymentApi || !/^[0-9a-f-]{36}$/i.test(id)){
    title.textContent="Статус оплаты";content.replaceChildren(node("p","Сведения о платеже недоступны. Страница заказа открывается после перехода из банка."));return;
  }
  content.replaceChildren(node("p","Проверяем платёж в банке…"));
  try{
    const data=await request("/status",id);
    const states={paid:"Оплата прошла успешно",pending:"Ожидаем подтверждения банка",cancelled:"Оплата отменена",declined:"Платёж отклонён",refunded:"Оплата возвращена"};
    title.textContent=states[data.status]||"Статус уточняется";
    content.replaceChildren(node("h2",data.title),node("p","Сумма заказа · "+money(data.amount)));
    if(data.status==="paid")content.append(node("p","Оплата участия подтверждена банком."));
    if(data.status!=="pending")return;
  }catch{title.textContent="Проверка оплаты";content.replaceChildren(node("p","Ответ банка пока недоступен. Повторите проверку перед новой оплатой."));}
  const retry=node("button","Проверить ещё раз");retry.onclick=result;content.append(retry);
}
if(content.dataset.view==="result")result();else booking(window.schedule.find(g=>g.id===params.get("game")));

