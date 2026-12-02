const API = location.protocol === 'file:' ? 'http://localhost:3000/api' : '/api';
let products = [];
const cart = [];
let page = 1;
let pages = 1;

const catalog = document.getElementById('catalog');
const cartCount = document.getElementById('cart-count');
const cartSum = document.getElementById('cart-sum');
const searchInput = document.getElementById('search');
const categorySelect = document.getElementById('category');
const sortSelect = document.getElementById('sort');
const cardTemplate = document.getElementById('product-card');
const pageInfo = document.getElementById('page-info');
const prevButton = document.getElementById('prev');
const nextButton = document.getElementById('next');
let catalogRequest = 0;
let searchTimer;

function renderProducts() {
  const cards = products.map(product => {
    const card = cardTemplate.content.cloneNode(true);
    card.querySelector('.category').textContent = product.category;
    card.querySelector('h3').textContent = product.title;
    card.querySelector('.price').textContent = Number(product.price).toLocaleString('ru-RU') + ' ₽';
    card.querySelector('.stock').textContent = 'В наличии: ' + product.stock + ' шт.';
    const button = card.querySelector('button');
    button.dataset.id = product.id;
    button.disabled = Number(product.stock) <= 0;
    return card;
  });
  catalog.replaceChildren(...cards);
}

function renderCart() {
  cartCount.textContent = cart.length;
  cartSum.textContent = cart
    .reduce((sum, p) => sum + Number(p.price), 0)
    .toLocaleString('ru-RU');
}

function groupCart() {
  const counts = {};
  cart.forEach(p => { counts[p.id] = (counts[p.id] || 0) + 1; });
  return Object.entries(counts).map(([id, quantity]) => ({ id: Number(id), quantity }));
}

catalog.addEventListener('click', e => {
  if (e.target.tagName !== 'BUTTON') return;
  const product = products.find(p => p.id === Number(e.target.dataset.id));
  if (!product) return;
  const inCart = cart.filter(p => p.id === product.id).length;
  if (inCart >= product.stock) {
    alert('Больше нет в наличии');
    return;
  }
  cart.push(product);
  renderCart();
});

// ---------- Каталог с фильтрами и страницами ----------
async function loadCatalog() {
  clearTimeout(searchTimer);
  const request = ++catalogRequest;
  prevButton.disabled = true;
  nextButton.disabled = true;
  const params = new URLSearchParams({ page, limit: 8 });
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
  if (categorySelect.value) params.set('category', categorySelect.value);
  if (sortSelect.value) params.set('sort', sortSelect.value);
  try {
    const response = await fetch(API + '/catalog?' + params);
    if (!response.ok) throw new Error('Ошибка сервера: ' + response.status);
    const data = await response.json();
    if (request !== catalogRequest) return;
    products = data.items;
    page = data.page;
    pages = data.pages;
    renderProducts();
    if (products.length === 0) catalog.innerHTML = '<p>Ничего не найдено</p>';
    pageInfo.textContent = 'Страница ' + page + ' из ' + pages;
    prevButton.disabled = page <= 1;
    nextButton.disabled = page >= pages;
  } catch (err) {
    if (request !== catalogRequest) return;
    products = [];
    pageInfo.textContent = '';
    catalog.innerHTML = '<p>Не удалось загрузить товары. Запущен ли сервер?</p>';
    console.error(err);
  }
}

async function loadCategories() {
  try {
    const response = await fetch(API + '/categories');
    if (!response.ok) throw new Error('Ошибка сервера: ' + response.status);
    const list = await response.json();
    categorySelect.append(...list.map(category => new Option(category.name, category.id)));
  } catch (err) {
    categorySelect.options[0].text = 'Категории недоступны';
    categorySelect.disabled = true;
    console.error(err);
  }
}

function resetAndLoad() {
  page = 1;
  loadCatalog();
}

searchInput.addEventListener('input', () => {
  catalogRequest++;
  prevButton.disabled = true;
  nextButton.disabled = true;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(resetAndLoad, 300);
});
categorySelect.addEventListener('change', resetAndLoad);
sortSelect.addEventListener('change', resetAndLoad);
prevButton.addEventListener('click', () => { page--; loadCatalog(); });
nextButton.addEventListener('click', () => { page++; loadCatalog(); });

async function checkout() {
  const token = localStorage.getItem('token');
  if (!token) return alert('Сначала войдите или зарегистрируйтесь');
  if (cart.length === 0) return alert('Корзина пуста');
  try {
    const response = await fetch(API + '/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ items: groupCart() })
    });
    const data = await response.json();
    if (response.status === 401) {
      logout();
      throw new Error('Сессия истекла, войдите снова');
    }
    if (!response.ok) throw new Error(data.error || 'Ошибка оформления заказа');
    alert('Заказ №' + data.orderId + ' оформлен. Сумма: ' + Number(data.total).toLocaleString('ru-RU') + ' ₽');
    cart.length = 0;
    renderCart();
    await loadCatalog();
  } catch (err) {
    alert(err.message);
  }
}

// ---------- Вход и регистрация ----------
function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  updateAuthUI();
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  updateAuthUI();
}

function updateAuthUI() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  document.getElementById('auth-guest').hidden = !!user;
  document.getElementById('auth-user').hidden = !user;
  document.getElementById('admin-link').hidden = user?.role !== 'admin';
  if (user) document.getElementById('user-email').textContent = user.email;
}

async function sendAuth(path) {
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const response = await fetch(API + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Ошибка');
  return data;
}

async function login() {
  try {
    const data = await sendAuth('/login');
    saveAuth(data.token, data.user);
  } catch (err) {
    alert(err.message);
  }
}

async function register() {
  try {
    await sendAuth('/register');
    await login();
  } catch (err) {
    alert(err.message);
  }
}

document.getElementById('checkout').addEventListener('click', checkout);
document.getElementById('login-btn').addEventListener('click', login);
document.getElementById('register-btn').addEventListener('click', register);
document.getElementById('logout-btn').addEventListener('click', logout);

updateAuthUI();
loadCategories();
loadCatalog();
