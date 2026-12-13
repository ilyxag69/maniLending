(() => {
  const examples = {
    delivery: [
      'Почему на доставку ушло больше?',
      'Ты стал заказывать чаще',
      'В октябре 4 заказа на 4 400 ₽, в ноябре 6 на 6 540 ₽. Средний чек даже снизился с 1 100 до 1 090 ₽',
      'Разница за месяц 2 140 ₽. При таком же среднем чеке четыре заказа обойдутся в 4 360 ₽',
      'Курьер уже знает твой домофон наизусть',
      'В октябре было 4 заказа, в ноябре уже 6. Средний чек стал на 10 ₽ ниже, а за месяц набежало на 2 140 ₽ больше',
      'Вот куда делись деньги. Проверим, что приехало в этих пакетах?'
    ],
    week: [
      'На что я потратил больше всего за неделю?',
      'На продукты ушло 6 300 ₽',
      'Это 54% от всех трат за неделю. Ещё 4 200 ₽ ушло на кафе и 1 200 ₽ на такси',
      'Всего за неделю ты потратил 11 700 ₽',
      'Холодильник победил с отрывом',
      'На продукты ушло 6 300 ₽ из 11 700 ₽. На кафе ещё 4 200 ₽. И только такси решило, что оно на диете, всего 1 200 ₽',
      'Посмотрим, что чаще всего попадало в корзину?'
    ],
    upcoming: [
      'Что спишется до 20 декабря?',
      'Ожидаются два платежа на 2 800 ₽',
      '15 декабря за связь 1 800 ₽, 19 декабря за подписку 1 000 ₽',
      'Если подписку отменил, проверь статус продления. Суммы и даты могут измениться',
      'К твоим деньгам уже выстроилась очередь',
      '15 декабря связь ждёт 1 800 ₽, 19 декабря подписка метит ещё на 1 000 ₽. Итого 2 800 ₽',
      'Проверь, не отменил ли ты продление. Было бы обидно зря кормить подписку'
    ],
    taxi: [
      'Сколько я потратил на такси за неделю?',
      'Три поездки обошлись в 1 200 ₽',
      'В понедельник 350 ₽, в среду 370 ₽, а в пятницу 480 ₽',
      'В среднем одна поездка стоила 400 ₽. Самая дорогая была в пятницу',
      'Пятница уехала с ветерком',
      'В понедельник 350 ₽, в среду 370 ₽, а в пятницу уже 480 ₽. За три поездки набежало 1 200 ₽',
      'В среднем 400 ₽ за поездку. Как насчёт сравнить с прошлой неделей?'
    ],
    trip: [
      'Как накопить 60 000 ₽ на отпуск за полгода?',
      'По 10 000 ₽ в месяц',
      'Если деньги приходят дважды в месяц, можно откладывать по 5 000 ₽ с каждого поступления',
      'Сколько остаётся после обязательных платежей? Подберём посильную сумму',
      'У моря есть план на твою зарплату',
      'Чтобы за полгода собрать 60 000 ₽, нужно откладывать по 10 000 ₽ в месяц. Или по 5 000 ₽ дважды в месяц',
      'А теперь сверим с расходами. В отпуск хочется поехать сытым'
    ]
  };

  const chat = document.querySelector('#tone');
  const thread = document.querySelector('#thread');
  const buttons = [...document.querySelectorAll('[data-topic]')];
  let selected = 'delivery';
  function paint() {
    const row = examples[selected];
    const start = chat.dataset.character === 'fun' ? 4 : 1;
    const message = thread.querySelector('.mani-msg');
    thread.firstElementChild.textContent = row[0];
    [...message.children].forEach((el,i) => el.textContent = row[start + i]);
    chat.querySelector('.source-data').hidden = selected !== 'delivery';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      message.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:245,easing:'ease-out'});
  }
  for(const button of buttons)button.addEventListener('click',()=>{
    selected=button.dataset.topic;
    buttons.forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    paint();
    window.ManiAnalytics?.track('signal_example_open',{action:'demo_'+selected});
  });
  new MutationObserver(paint).observe(chat,{attributes:true,attributeFilter:['data-character']});
  paint();
  })();
// Keep attribution from the common status handler when entering the assistant.
(() => {
  function carrySavedCampaign(link) {
    const url = new URL(link.href);
    if(url.origin !== 'https://webapp.moimani.ai' || window.ManiAnalytics) return;
    const keys=['source','medium','campaign','content','term'];
    if(keys.some(key=>url.searchParams.get('utm_'+key))) return;
    try {
      const touch=JSON.parse(localStorage.getItem('maniAttributionLastV1'));
      if (!touch || touch.source==='direct' || !touch.campaign) return;
      for(const key of keys) {
        if(typeof touch[key]==='string' && touch[key]) url.searchParams.set('utm_'+key, touch[key].slice(0,100));
      }
      link.href=url.href;
    } catch {}
  }
  for(const link of document.querySelectorAll('a[data-product-cta]')){
    carrySavedCampaign(link);
    link.addEventListener('click',()=>carrySavedCampaign(link));
  }
  const button = document.querySelector('[data-early-access="demo_chat"]');
  function toChat() {
    const url = new URL(button.href);
    if (url.origin !== 'https://webapp.moimani.ai' || button.getAttribute('aria-disabled') === 'true') return;
    url.searchParams.set('view','assistant');
    button.href = url.href;
  }
  if(button) {
    toChat();
    button.addEventListener('click',toChat);
  }
})();
