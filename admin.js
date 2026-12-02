const API = location.protocol === 'file:' ? 'http://localhost:3000/api' : '/api';
const rows = document.getElementById('rows');
const select = document.getElementById('category-select');
const panel = document.getElementById('panel');
const denied = document.getElementById('denied');
const status = document.getElementById('admin-status');
const prev = document.getElementById('admin-prev');
const next = document.getElementById('admin-next');
const pageInfo = document.getElementById('admin-page-info');

let page = 1;

async function request(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  if (body) headers['Content-Type'] = 'application/json';

  const response = await fetch(API + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json();
  if (response.status === 401 || response.status === 403) {
    panel.hidden = true;
    denied.hidden = false;
  }
  if (!response.ok) throw new Error(data.error || 'Ошибка сервера');
  return data;
}

function render(items) {
  const template = document.getElementById('product-row');
  rows.replaceChildren(...items.map(product => {
    const row = template.content.cloneNode(true);
    row.querySelector('[data-id]').textContent = product.id;
    row.querySelector('[data-title]').textContent = product.title;
    row.querySelector('[data-category]').textContent = product.category;
    row.querySelector('[name="price"]').value = product.price;
    row.querySelector('[name="stock"]').value = product.stock;

    const save = row.querySelector('.save');
    const remove = row.querySelector('.danger');
    save.addEventListener('click', () => perform(save, async () => {
      const row = save.closest('tr');
      const price = row.querySelector('[name="price"]');
      const stock = row.querySelector('[name="stock"]');
      if (!price.reportValidity() || !stock.reportValidity()) return;
      await request('/products/' + product.id, 'PUT', {
        title: product.title,
        category_id: product.category_id,
        price: price.value,
        stock: stock.value
      });
      await load();
      status.textContent = 'Товар сохранён';
    }));
    remove.addEventListener('click', () => {
      if (!confirm('Удалить товар?')) return;
      perform(remove, async () => {
        await request('/products/' + product.id, 'DELETE');
        await load();
        status.textContent = 'Товар удалён';
      });
    });
    return row;
  }));
}

async function load() {
  const data = await request('/admin/products?' + new URLSearchParams({ page, limit: 20 }));
  page = data.page;
  render(data.items);
  pageInfo.textContent = 'Страница ' + page + ' из ' + data.pages;
  prev.disabled = page <= 1;
  next.disabled = page >= data.pages;
}

async function perform(button, action) {
  button.disabled = true;
  status.textContent = '';
  try {
    await action();
  } catch (error) {
    if (denied.hidden) status.textContent = error.message;
  } finally {
    if (button !== prev && button !== next) button.disabled = false;
  }
}

async function switchPage(change) {
  const previous = page;
  const disabled = [prev.disabled, next.disabled];
  prev.disabled = true;
  next.disabled = true;
  page += change;
  try {
    await load();
  } catch (error) {
    page = previous;
    [prev.disabled, next.disabled] = disabled;
    if (denied.hidden) status.textContent = error.message;
  }
}

prev.addEventListener('click', () => switchPage(-1));
next.addEventListener('click', () => switchPage(1));

const form = document.getElementById('add-form');
form.addEventListener('submit', event => {
  event.preventDefault();
  perform(form.querySelector('button'), async () => {
    await request('/products', 'POST', Object.fromEntries(new FormData(form)));
    form.reset();
    await load();
    status.textContent = 'Товар добавлен';
  });
});

async function init() {
  await load();
  const categories = await request('/categories');
  select.replaceChildren(...categories.map(category => new Option(category.name, category.id)));
  panel.hidden = false;
}

init().catch(error => {
  if (denied.hidden) status.textContent = error.message;
});
