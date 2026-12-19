(() => {
  "use strict";
  const farm = window.FARM;
  const $ = sel => document.querySelector(sel);
  const all = sel => [...document.querySelectorAll(sel)];
  const items = farm.products.filter(p => !p.hidden);
  const byId = new Map(items.map(p => [p.id, p]));
  const money = n => n.toLocaleString("ru-RU") + " ₽";
  const esc = v => String(v ?? "").replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  const user = value => String(value || "").trim().replace(/^(https?:\/\/)?t\.me\/|^@/i,"").replace(/\/$/,"");
  const handle = user(farm.telegram);
  const channel = user(farm.channel);
  const demo = "Иллюстрации созданы с помощью ИИ. Цены ориентировочные.";
  const notice = "Наличие и оттенки уточняйте перед заказом.";
  const icons = {
    tg: '<path fill="currentColor" stroke="none" d="M21.94 3.14c.85-.32 1.48.32 1.23 1.5l-3.54 16.7c-.24 1.15-.95 1.42-1.91.86l-5.38-3.97-2.6 2.5c-.28.28-.52.52-1.06.52l.38-5.49L19.1 6.69c.44-.38-.09-.59-.69-.2L6 14.3.66 12.62c-1.16-.37-1.18-1.16.24-1.72Z"/>',
    heart: '<path d="M12 21S2 15 2 8.6C2 3.2 8.8 1.2 12 6c3.2-4.8 10-2.8 10 2.6C22 15 12 21 12 21Z"/>',
    bag:'<path d="M4.6 7.5h14.8l1.2 12a2 2 0 0 1-2 2.1H5.4a2 2 0 0 1-2-2.1zM8.5 9V6a3.5 3.5 0 0 1 7 0v3"/>',
    down:'<path d="m5 9 7 7 7-7"/>',
    sort:'<path d="M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4"/>',
    x:'<path d="M6 6l12 12M6 18 18 6"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',
    minus:'<path d="M5 12h14"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    search:'<circle cx="10.6" cy="10.6" r="7.5"/><path d="m16 16 5 5"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    chat:'<path d="M4 17a9 9 0 1 1 4 3l-5 1Z"/><path d="M8 11h.2M12 11h.2M16 11h.2" stroke-width="2.5"/>'
  };
  const icon = key => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>';
  all("[data-icon]").forEach(el => el.innerHTML = icon(el.dataset.icon));
  all("[data-farm]").forEach(el => el.textContent = farm.name);
  document.title = farm.name + " — цветочная ферма";
  $("#info").textContent = (farm.demo ? demo + " " : "") + notice;

  const tg = window.Telegram?.WebApp;
  const inTelegram = tg && tg.platform !== "unknown" && tg.initData !== undefined;
  const back = inTelegram && tg.isVersionAtLeast("6.1") ? tg.BackButton : null;
  const key = "flowerfarm:" + handle + ":v1";
  let saved = {};
  try {saved = JSON.parse(localStorage.getItem(key)) || {}} catch {}
  const qty = n => Math.min(999,Math.max(0,parseInt(n,10)||0));
  const favorites = new Set(items.filter(p=>saved.fav?.includes?.(p.id)).map(p=>p.id));
  const cart = new Map(items.map(p=>[p.id,qty(saved.cart?.[p.id])]).filter(([,n])=>n));
  let comment = "", color = "", view = "", current = null, amount = 1;
  const dialog = $("dialog"), panel = $("#panel");
  const colors = {"Розовые":"#efa8b9","Белые":"#fff","Персиковые":"#ffbd91","Бордовые":"#8c2846","Сиреневые":"#c0a3de","Жёлтые":"#f5cb4e"};
  const palette = new Set(items.flatMap(p=>p.colors || []));
  const order = [...Object.keys(colors).filter(c=>palette.has(c)), ...[...palette].filter(c=>!Object.hasOwn(colors,c))];
  $("#filters").innerHTML = ["",...order].map(c=>`<button data-action="filter" data-color="${esc(c)}" aria-pressed="${!c}">${c?'<span class="dot" style="background:'+(colors[c]||'#e3dcd4')+'"></span>':''}${esc(c || "Все цветы")}</button>`).join("");
  const price = p => `<div class="price">${money(p.price)} <small>/ стебель</small></div>`;
  const heart = p => `<button class="heart" data-action="heart" data-id="${esc(p.id)}" aria-label="Избранное, ${esc(p.name)}" aria-pressed="${favorites.has(p.id)}">${icon("heart")}</button>`;
  const step = (p,n,detail=false) => `<div class="step"><button data-action="${detail?"less":"minus"}" data-id="${esc(p.id)}" aria-label="Уменьшить количество, ${esc(p.name)}" ${detail&&n<=1?"disabled":""}>${icon("minus")}</button><span>${n}</span><button data-action="${detail?"more":"plus"}" data-id="${esc(p.id)}" aria-label="Увеличить количество, ${esc(p.name)}" ${n>=999?"disabled":""}>${icon("plus")}</button></div>`;
  const controls = p => cart.has(p.id) ? step(p,cart.get(p.id)) : `<button class="plus" data-action="plus" data-id="${esc(p.id)}" aria-label="В корзину, ${esc(p.name)}">${icon("plus")}</button>`;
  const card = p => `<article class="card">
    <button class="picture" data-action="detail" data-id="${esc(p.id)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy"></button>
    ${heart(p)}<div class="row"><div><h3><button data-action="detail" data-id="${esc(p.id)}">${esc(p.name)}</button></h3>${price(p)}</div>${controls(p)}</div></article>`;
  const normalize = s => s.toLowerCase().replaceAll("ё","е").trim();
  function render(){
    const query=normalize($("#query").value);
    let list=items.filter(p=>(!color||p.colors?.includes(color)) && normalize([p.name,...(p.colors||[])].join(" ")).includes(query));
    const sort=$("#sort").value;
    if(sort==="name") list.sort((a,b)=>a.name.localeCompare(b.name,"ru"));
    if(sort==="asc"||sort==="desc") list.sort((a,b)=>(a.price-b.price)*(sort==="asc"?1:-1));
    $("#sorting").textContent=$("#sort").selectedOptions[0].text;
    $(".sort").style.color=sort==="default"?"":"var(--wine)";
    all("#filters button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.color===color)));
    $("#items").innerHTML=list.map(card).join("") || `<div class="empty"><p>${items.length?"Таких цветов не нашлось":"Каталог обновляется"}</p><button class="secondary" data-action="${items.length?"reset":"contact"}">${items.length?"Сбросить фильтры":"Контакты"}</button></div>`;
    const count=[...cart.values()].reduce((a,b)=>a+b,0);
    all(".qty").forEach(el=>{el.textContent=count;el.classList.toggle("zero",!count)});
    all(".favnum").forEach(el=>{el.hidden=!favorites.size;el.textContent=favorites.size});
  }
  function save(){
    try {localStorage.setItem(key,JSON.stringify({fav:[...favorites],cart:Object.fromEntries(cart)}))}catch{}
    render();
  }
  const total = ()=>[...cart].reduce((sum,[id,n])=>sum+byId.get(id).price*n,0);
  function message(){
    const lines=[...cart].map(([id,n])=>{const p=byId.get(id);return "• "+p.name+" — "+n+" шт. × "+money(p.price)});
    return ["Здравствуйте! Подскажите, пожалуйста, есть ли в наличии эти цветы?",...lines,"Предварительная сумма — "+money(total()),comment.trim()].filter(Boolean).join("\n");
  }
  function write(text=""){
    if(!handle){openView("contact");return}
    const url="https://t.me/"+encodeURIComponent(handle)+(text?"?text="+encodeURIComponent(text):"");
    if(inTelegram && tg.isVersionAtLeast("6.1")) tg.openTelegramLink(url);
    else window.open(url,"_blank","noopener,noreferrer");
  }
  const title = s=>'<h2 id="modal-title">'+esc(s)+'</h2>';
  const cta = (action,label) => `<button class="primary" data-action="${action}">${icon("tg")}${esc(label)}</button>`;
  const empty = text => `<div class="empty"><p>${text}</p><button class="secondary" data-action="catalog">Перейти в каталог</button></div>`;
  function entries(isCart){
    return (isCart?[...cart.keys()]:[...favorites]).map(id=>{
      const p=byId.get(id);
      return `<div class="entry"><button data-action="detail" data-id="${esc(id)}"><img src="${esc(p.image)}" alt="${esc(p.name)}"></button><div>
      <div class="row"><strong>${esc(p.name)}</strong>${isCart?`<button data-action="remove" data-id="${esc(id)}" aria-label="Убрать из корзины, ${esc(p.name)}">${icon("x")}</button>`:heart(p)}</div>
      <div class="row"><span>${money(p.price*(isCart?cart.get(id):1))}</span>${controls(p)}</div></div></div>`;
    }).join("");
  }
  function contents(){
    if(view==="about")return title("О ферме")+ `<p>Я ${esc(farm.owner)}. На небольшой ферме «${esc(farm.name)}» в Подмосковье я выращиваю сезонные цветы для садовых букетов.</p><p>Мне нравится, когда цветы дома появляются без особого повода. Можно выбрать несколько стеблей для любимой вазы или подобрать целый букет по оттенкам.</p><p class="muted">${notice}</p><button class="primary" data-action="contact">Контакты фермы ${icon("arrow")}</button>`;
    if(view==="contact")return title("Контакты")+ `<div class="contact"><img src="flower.svg" alt=""><h3>${esc(farm.owner)}</h3><p>Цветочная ферма «${esc(farm.name)}»<br>${esc(farm.location)}</p>
      ${farm.pickup?`<p>${esc(farm.pickup)}</p>`:""}
      ${farm.phone?`<a href="tel:${farm.phone.replace(/[^+0-9]/g,"")}">${esc(farm.phone)}</a>`:""}
      ${channel?`<a href="https://t.me/${encodeURIComponent(channel)}" target="_blank" rel="noopener">Канал @${esc(channel)}</a>`:""}
      ${handle?`<p class="muted">Уточните наличие цветов и договоритесь о получении заказа в Telegram.</p>${cta("write","@"+handle)}`:""}</div>`;
    if(view==="detail"){
      const p=current;
      return `<img class="detail" src="${esc(p.image)}" alt="${esc(p.name)}">${heart(p)}${title(p.name)}${price(p)}<p>${esc(p.description)}</p><p class="muted">${farm.demo?demo+" ":""}${notice}</p><div class="actions">${step(p,amount,true)}<button class="primary" data-action="add">${cart.has(p.id)?"Обновить":"В корзину"} · ${money(p.price*amount)}</button></div>`;
    }
    if(view==="favorites") return title("Избранное")+(favorites.size?entries(false)+'<button class="primary" data-action="cart">Перейти в корзину</button>':empty("Нажмите на сердечко, чтобы сохранить любимые цветы."));
    if(view==="cart")return title("Корзина")+(cart.size ? entries(true)+`<div class="row total"><span>Итого</span><strong>${money(total())}</strong></div>
      <label>Пожелания к заказу<textarea maxlength="300" rows="2" placeholder="Например, оттенок и желаемая дата" id="comment">${esc(comment)}</textarea></label>
      <p class="muted">Наличие и итоговую стоимость подтвердит ферма. ${handle?"В Telegram откроется черновик. Проверьте его и нажмите «Отправить».":""}</p>
      ${handle?cta("send","Написать в Telegram"):'<button class="primary" data-action="contact">Контакты</button>'}
      <button class="secondary" data-action="copy">Скопировать заявку</button><div id="copyresult" role="status"></div>`:empty("В корзине пока нет цветов. Добавьте их с помощью кнопки «+»."));
    return "";
  }
  const history=[];
  function paint(){
    const scroll=dialog.scrollTop;
    panel.innerHTML='<button data-action="back" class="close" aria-label="Закрыть">'+icon("x")+'</button>'+contents();
    dialog.scrollTop=scroll;
  }
  function openView(next,p){
    if(view && view!==next)history.push(view);
    view=next;
    if(next==="detail"){current=p;amount=cart.get(p.id)||1}
    paint();
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    back?.show();
  }
  function close(){
    view="";history.length=0;dialog.close();back?.hide();
  }
  function goBack(){
    if(!history.length)return close();
    view=history.pop();paint();dialog.scrollTop=0;
  }
  dialog.addEventListener("cancel",e=>{e.preventDefault();goBack()});
  dialog.addEventListener("click",e=>{if(e.target===dialog)close()});
  back?.onClick(goBack);
  function setQty(p,n){
    const value=qty(n);
    if(value)cart.set(p.id,value);else cart.delete(p.id);
    if(!cart.size)comment="";
    save();
    $("#live").textContent=p.name+" в корзине — "+value;
    if(view)paint();
  }
  $("#query").addEventListener("input",render);
  $("#sort").addEventListener("change",render);
  panel.addEventListener("input",e=>{if(e.target.id==="comment")comment=e.target.value});
  document.addEventListener("click",async e=>{
    const b=e.target.closest("[data-action]");
    if(!b)return;
    const action=b.dataset.action, p=byId.get(b.dataset.id);
    switch(action){
      case "home":case "catalog":
        close();
        if(action==="home")window.scrollTo(0,0);
        else $("#catalog").scrollIntoView();
        break;
      case "search":
        $("#searchbox").hidden=!$("#searchbox").hidden;
        $(".options button").setAttribute("aria-expanded",String(!$("#searchbox").hidden));
        if(!$("#searchbox").hidden)$("#query").focus();
        else{$("#query").value="";render()}break;
      case "reset":$("#query").value="";$("#filters").scrollLeft=0;
      case "filter":color=b.dataset.color||"";render();break;
      case "write":write();break;
      case "send":write(message());break;
      case "copy":{
        const result=$("#copyresult"),text=message();
        try{await navigator.clipboard.writeText(text);result.textContent="Заявка скопирована"}
        catch{result.innerHTML='<textarea readonly rows="6" aria-label="Текст заявки">'+esc(text)+'</textarea>';result.firstChild.select()}
        break;
      }
      case "back":goBack();break;
      case "heart":
        if(favorites.has(p.id))favorites.delete(p.id);else favorites.add(p.id);
        save();if(view)paint();break;
      case "more":case "less":amount=Math.max(1,qty(amount+(action==="more"?1:-1)));paint();break;
      case "add":setQty(current,amount);goBack();break;
      case "plus":case "minus":setQty(p,(cart.get(p.id)||0)+(action==="plus"?1:-1));break;
      case "remove":setQty(p,0);break;
      case "detail":case "about":case "contact":case "cart":case "favorites":openView(action,p);break;
    }
  });
  render();
  if(inTelegram){tg.ready();tg.expand()}
})();
