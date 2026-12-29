fetch('/content.json').then(r => r.json()).then(data => {
  document.querySelectorAll('[data-cms]').forEach(el => {
    if (data[el.dataset.cms]) el.textContent = data[el.dataset.cms];
  });
});