# Временные данные для GitHub Raw

Эти файлы используются для авторизации и загрузки товаров через `fetch` с GitHub Raw.

## users.json

Формат записи:
```json
{
  "hash": "sha256-here",
  "username": "login",
  "displayName": "Display Name"
}
```

### Генерация хэша

Формула: `SHA-256("app-salt-v1:${username}:${password}")`

**В браузере (в консоли DevTools):**
```js
await window.generateUserHash('username', 'password')
```

**В Node.js:**
```js
const crypto = require('crypto');
const hash = crypto.createHash('sha256').update('app-salt-v1:username:password').digest('hex');
console.log(JSON.stringify({ hash, username: 'username', displayName: 'Username' }));
```

После генерации добавьте запись в `tmp/users.json` и запушьте на GitHub.
