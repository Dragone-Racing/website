const tabs = [...document.querySelectorAll<HTMLButtonElement>('.tabs button')];
const rows = [...document.querySelectorAll<HTMLTableRowElement>('#ttBody tr')];

tabs.forEach((tab) =>
  tab.addEventListener('click', () => {
    tabs.forEach((other) => {
      other.classList.toggle('on', other === tab);
      other.setAttribute('aria-pressed', String(other === tab));
    });
    const filter = tab.dataset.f;
    rows.forEach((row) => {
      row.hidden =
        filter === 'all' ? row.dataset.all !== '1' : !(row.dataset.g === filter && row.dataset.ingroup === '1');
    });
  }),
);
