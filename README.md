# Интернет-магазин

Учебное приложение на HTML, CSS, JavaScript, Node.js, Express и MySQL.

- Каталог с поиском по названию, фильтром по категории, сортировкой по цене и пагинацией.
- Корзина и оформление заказа в транзакции с проверкой остатков.
- Регистрация и вход с bcrypt и JWT.
- Управление товарами для пользователей с ролью `admin`.

## Запуск с нуля

Нужны Node.js 20 или новее, npm и MySQL 8. Выполняйте команды из корня проекта, если не указано иначе.

### 1. Восстановите учебную базу

Создайте пустую базу `shop_db` и импортируйте [резервную копию](shop_db_backup.sql). В ней пять таблиц, две категории, 18 тестовых товаров и составной индекс каталога. Таблицы пользователей и заказов пусты.

```bash
mysql -u root -p -e "CREATE DATABASE shop_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -u root -p shop_db < shop_db_backup.sql
```

В MySQL Workbench можно выполнить `CREATE DATABASE`, открыть `shop_db_backup.sql` и выполнить его после команды `USE shop_db;`. Этот способ также подходит для Windows PowerShell, где перенаправление через `<` не поддерживается.

Если у вас уже есть учебная `shop_db`, используйте её или восстановите резервную копию в отдельную пустую базу и укажите её имя в `DB_NAME`.

### 2. Создайте пользователя приложения

Выполните SQL под администратором MySQL. Замените текст пароля на свой и при необходимости подставьте имя базы, выбранное на предыдущем шаге.

```sql
CREATE USER 'shop_app'@'localhost' IDENTIFIED BY 'ЗАМЕНИТЕ_НА_СВОЙ_ПАРОЛЬ';
GRANT SELECT ON shop_db.categories TO 'shop_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON shop_db.products TO 'shop_app'@'localhost';
GRANT SELECT, INSERT ON shop_db.users TO 'shop_app'@'localhost';
GRANT INSERT ON shop_db.orders TO 'shop_app'@'localhost';
GRANT INSERT ON shop_db.order_items TO 'shop_app'@'localhost';
```

### 3. Запустите сайт

Скопируйте `server/.env.example` в `server/.env`. Заполните `DB_PASSWORD` паролем пользователя `shop_app` и задайте собственный случайный `JWT_SECRET`. Его можно сгенерировать командой `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

```bash
cd server
npm ci
npm start
```

Откройте [http://localhost:3000/](http://localhost:3000/). Если изменили `PORT`, используйте указанный порт.

### 4. Назначьте администратора

Зарегистрируйте через сайт отдельную учётную запись. В Workbench выполните команду под администратором MySQL, подставив её email:

```sql
UPDATE shop_db.users SET role = 'admin' WHERE email = 'admin@example.test';
```

Выйдите из учётной записи и войдите снова. В шапке появится ссылка «Управление товарами». Обычная регистрация создаёт пользователя с ролью `customer`.

## Резервное копирование

Пример создания собственной копии и проверки восстановления из корня проекта. Восстанавливайте в новую пустую базу. Расширение `.local.sql` исключает личную копию из Git.

```bash
mysqldump -u root -p --single-transaction --routines --triggers --no-tablespaces --set-gtid-purged=OFF --result-file=shop_db.local.sql shop_db
mysql -u root -p -e "CREATE DATABASE shop_copy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
mysql -u root -p shop_copy < shop_db.local.sql
mysql -u root -p -e "SELECT COUNT(*) FROM shop_db.products; SELECT COUNT(*) FROM shop_copy.products"
```

Для эксперимента с 5000 товарами запустите [скрипт заполнения шага 10](sql/step10-seed.sql) однократно в учебной базе. У [сравнения EXPLAIN](sql/step10-explain.sql) первый запрос рассчитан на схему до создания составного индекса. В поставляемой копии индекс уже есть.

## Автор

Кушманов Ярослав Алексеевич, ВЕБ-25-1
