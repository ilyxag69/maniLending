(() => {
  const tabs = Array.from(document.querySelectorAll('.paths .switch button'));
  const demo = document.querySelector('.paths .sample');
  const apply = document.getElementById('apply');
  const balance = document.getElementById('balance');
  function select(id) {
    for (const tab of tabs) {
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      tab.setAttribute('aria-pressed', String(panel.id === id));
      panel.hidden = panel.id !== id;
    }
  }
  for (const tab of tabs) tab.addEventListener('click', () => select(tab.getAttribute('aria-controls')));
  function anchor(hash) {
    if (hash === '#security') select('bank');
    if (hash === '#budget') select('cash');
  }
  anchor(location.hash);
  window.addEventListener('hashchange', () => anchor(location.hash));
  document.querySelectorAll('a[href="/#security"]').forEach(a => a.addEventListener('click', () => anchor(a.hash)));
  apply.addEventListener('click', () => {
    const spent = demo.classList.toggle('spent');
    balance.previousElementSibling.textContent = spent ? 'Осталось наличными' : 'Наличные';
    balance.textContent = spent ? '4 410 ₽' : '5 000 ₽';
    apply.textContent = spent ? 'Повторить пример' : 'Учесть наличными';
  });
})();
