import { GROCERY_TYPE_CODES } from './grocery-types';
import {
  JOIN_LANGUAGE_OPTIONS,
  JOIN_LANGUAGE_STORE_KEY,
  JOIN_MESSAGES,
} from './join-page-i18n';

const GROCERY_TYPES = GROCERY_TYPE_CODES;

export function joinPageHtml(token: string): string {
  const typeOptions = GROCERY_TYPES.map(
    (code) =>
      `<option value="${escapeHtml(code)}">${escapeHtml(JOIN_MESSAGES.en[`grocery.${code}` as keyof typeof JOIN_MESSAGES.en])}</option>`,
  ).join('');
  const languageOptions = JOIN_LANGUAGE_OPTIONS.map(
    (option) =>
      `<button type="button" class="lang-option" data-locale="${escapeHtml(option.locale)}" aria-pressed="false"><span>${escapeHtml(option.nativeName)}</span><span class="lang-check" aria-hidden="true">✓</span></button>`,
  ).join('');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Baiol list</title>
    <style>
      :root { color-scheme: dark; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: sans-serif; background: #121212; color: #fff; }
      header { padding: 16px; border-bottom: 1px solid #282828; background: #181818; }
      .header-row { display: flex; justify-content: space-between; gap: 16px; align-items: flex-start; }
      .header-copy { min-width: 0; flex: 1; }
      .status { font-weight: 800; font-size: 13px; letter-spacing: 0.4px; }
      .status.online { color: #1AADEA; }
      .status.offline { color: #B3B3B3; }
      .status.deleted { color: #F3727F; }
      .detail { color: #B3B3B3; margin: 4px 0 0; font-size: 14px; }
      main { max-width: 720px; margin: 0 auto; padding: 20px 16px 48px; }
      h1 { margin: 0 0 8px; font-size: 28px; }
      .muted { color: #B3B3B3; }
      .card { background: #181818; border: 1px solid #282828; border-radius: 16px; padding: 16px; margin-top: 16px; }
      .row { display: flex; gap: 12px; align-items: flex-start; padding: 12px 0; border-bottom: 1px solid #282828; }
      .row:last-child { border-bottom: 0; }
      .row.checked .name { text-decoration: line-through; color: #B3B3B3; }
      .grow { flex: 1; min-width: 0; }
      .name { font-weight: 700; }
      .meta { color: #B3B3B3; font-size: 13px; margin-top: 4px; }
      label { display: block; color: #B3B3B3; font-size: 12px; font-weight: 700; margin: 10px 0 6px; }
      input:not([type="checkbox"]), select, textarea { width: 100%; background: #2A2A2A; color: #fff; border: 0; border-radius: 10px; padding: 12px; font: inherit; }
      input[type="checkbox"] { width: 18px; height: 18px; margin-top: 3px; flex: 0 0 auto; }
      button { border: 0; border-radius: 10px; padding: 12px 16px; font: inherit; font-weight: 700; cursor: pointer; }
      button.primary { background: #1AADEA; color: #fff; width: 100%; margin-top: 12px; }
      button.ghost { background: #282828; color: #fff; }
      button.danger { background: transparent; color: #F3727F; }
      .lang { margin: 0; min-width: 148px; background: #2A2A2A; color: #fff; border-radius: 10px; padding: 10px 12px; text-align: left; }
      .lang span { display: block; color: #B3B3B3; font-size: 12px; font-weight: 700; }
      .lang strong { display: block; margin-top: 4px; font-size: 16px; }
      .sheet { position: fixed; inset: 0; z-index: 20; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,0.72); }
      .sheet.hidden { display: none; }
      .sheet-card { width: 100%; max-width: 480px; background: #121212; border-radius: 12px; padding: 20px; }
      .sheet-card h2 { margin: 0 0 8px; font-size: 32px; letter-spacing: -0.8px; }
      .sheet-card p { margin: 0 0 20px; color: #B3B3B3; font-size: 16px; line-height: 22px; }
      .lang-options { display: flex; flex-direction: column; gap: 8px; }
      .lang-option { display: flex; align-items: center; justify-content: space-between; width: 100%; margin: 0; padding: 16px; border-radius: 8px; background: #181818; color: #fff; font-size: 18px; font-weight: 700; text-align: left; }
      .lang-option:hover, .lang-option.selected { background: #282828; }
      .lang-check { color: #1AADEA; font-size: 22px; line-height: 1; visibility: hidden; }
      .lang-option.selected .lang-check { visibility: visible; }
      .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
      .people { color: #B3B3B3; font-size: 13px; margin-top: 8px; }
      .hidden { display: none; }
      .total { margin-top: 12px; font-weight: 700; }
    </style>
  </head>
  <body>
    <header>
      <div class="header-row">
        <div class="header-copy">
          <div id="status" class="status offline">OFFLINE</div>
          <p id="status-detail" class="detail">The host is offline. Keep this page open; the list returns when the host opens Baiol.</p>
          <p id="people" class="people"></p>
        </div>
        <button type="button" class="lang" id="language-open" aria-haspopup="dialog" aria-expanded="false" aria-controls="language-sheet">
          <span id="language-label">Language</span>
          <strong id="language-current">English</strong>
        </button>
      </div>
    </header>
    <div id="language-sheet" class="sheet hidden" role="dialog" aria-modal="true" aria-labelledby="language-sheet-title">
      <div class="sheet-card">
        <h2 id="language-sheet-title">Language</h2>
        <p id="language-sheet-hint">Baiol always opens in the language you choose here.</p>
        <div class="lang-options" id="language-options">${languageOptions}</div>
      </div>
    </div>
    <main>
      <h1 id="list-name">Shared list</h1>
      <p id="list-description" class="muted"></p>
      <div id="rename-box" class="card hidden">
        <label for="rename-input" id="rename-label">List name</label>
        <input id="rename-input" maxlength="120" />
        <div class="actions">
          <button class="primary" id="rename-save" type="button">Save name</button>
        </div>
      </div>
      <div id="items" class="card"></div>
      <p id="total" class="total"></p>
      <form id="edit-form" class="card hidden">
        <strong id="edit-title">Update item</strong>
        <label for="edit-name" id="edit-name-label">Name</label>
        <input id="edit-name" maxlength="120" required />
        <label for="edit-amount" id="edit-amount-label">Amount</label>
        <input id="edit-amount" maxlength="80" />
        <label for="edit-price" id="edit-price-label">Price</label>
        <input id="edit-price" inputmode="decimal" />
        <label for="edit-type" id="edit-type-label">Type</label>
        <select id="edit-type">
          <option value="">No type</option>
          ${typeOptions}
        </select>
        <label for="edit-description" id="edit-description-label">Description</label>
        <textarea id="edit-description" maxlength="500" rows="2"></textarea>
        <div class="actions">
          <button class="primary" id="edit-save" type="submit">Save</button>
          <button class="ghost" id="edit-cancel" type="button">Cancel</button>
        </div>
      </form>
      <form id="add-form" class="card hidden">
        <strong id="add-title">Add item</strong>
        <label for="item-name" id="item-name-label">Name</label>
        <input id="item-name" maxlength="120" required />
        <label for="item-amount" id="item-amount-label">Amount</label>
        <input id="item-amount" maxlength="80" />
        <label for="item-price" id="item-price-label">Price</label>
        <input id="item-price" inputmode="decimal" />
        <label for="item-type" id="item-type-label">Type</label>
        <select id="item-type">
          <option value="">No type</option>
          ${typeOptions}
        </select>
        <label for="item-description" id="item-description-label">Description</label>
        <textarea id="item-description" maxlength="500" rows="2"></textarea>
        <button class="primary" id="add-submit" type="submit">Add item</button>
      </form>
      <p id="page-error" class="muted"></p>
    </main>
    <script src="/socket.io/socket.io.js"></script>
    <script>
      const token = ${embedJson(token)};
      const catalogs = ${embedJson(JOIN_MESSAGES)};
      const groceryCodes = ${embedJson(GROCERY_TYPES)};
      const languageStoreKey = ${embedJson(JOIN_LANGUAGE_STORE_KEY)};
      const moneyLocales = { en: 'en-US', pt: 'pt-BR', es: 'es' };
      const htmlLangs = { en: 'en', pt: 'pt-BR', es: 'es' };
      const errorKeys = {
        'List not found': 'errorListNotFound',
        'Item not found': 'errorItemNotFound',
        'Name required': 'errorNameRequired',
        'The host deleted this list.': 'errorHostDeleted',
        'The host is offline. Open Baiol on the host device.': 'errorHostOffline',
        'Unknown request': 'errorUnknownRequest',
        'Only the host can delete this list.': 'errorHostOnlyDelete',
        'Unknown grocery type': 'errorUnknownGroceryType',
        'This list already has the maximum number of items.': 'errorListItemLimit',
        'Too many requests. Wait a moment and try again.': 'errorTooManyRequests',
      };
      const statusEl = document.getElementById('status');
      const detailEl = document.getElementById('status-detail');
      const peopleEl = document.getElementById('people');
      const nameEl = document.getElementById('list-name');
      const descriptionEl = document.getElementById('list-description');
      const itemsEl = document.getElementById('items');
      const totalEl = document.getElementById('total');
      const addForm = document.getElementById('add-form');
      const editForm = document.getElementById('edit-form');
      let editingId = null;
      const renameBox = document.getElementById('rename-box');
      const renameInput = document.getElementById('rename-input');
      const errorEl = document.getElementById('page-error');
      const languageOpen = document.getElementById('language-open');
      const languageSheet = document.getElementById('language-sheet');
      const languageOptions = document.getElementById('language-options');
      const languageNames = ${embedJson(
        Object.fromEntries(JOIN_LANGUAGE_OPTIONS.map((option) => [option.locale, option.nativeName])),
      )};
      let list = null;
      let status = 'offline';
      let people = [];
      let locale = detectLocale();

      function detectLocale() {
        try {
          const saved = localStorage.getItem(languageStoreKey);
          if (saved === 'en' || saved === 'pt' || saved === 'es') return saved;
        } catch (error) {}
        const code = String(navigator.language || 'en').toLowerCase();
        if (code.indexOf('pt') === 0) return 'pt';
        if (code.indexOf('es') === 0) return 'es';
        return 'en';
      }

      function t(key, vars) {
        const table = catalogs[locale] || catalogs.en;
        let text = table[key] || catalogs.en[key] || key;
        if (!vars) return text;
        return text.replace(/\\{(\\w+)\\}/g, function (_, name) {
          return vars[name] === undefined ? '{' + name + '}' : String(vars[name]);
        });
      }

      function translateError(message) {
        if (!message) return t('requestFailed');
        const mapped = errorKeys[message];
        if (mapped) return t(mapped);
        const failed = /^Request failed \\((\\d+)\\)$/.exec(message);
        if (failed) return t('errorRequestFailed', { status: failed[1] });
        return message;
      }

      function translatePresenceName(name) {
        const trimmed = String(name || '').trim();
        if (trimmed === 'Host') return t('host');
        const guest = /^Guest\\s+(.+)$/i.exec(trimmed);
        if (guest) return t('guestNamed', { code: guest[1] });
        return trimmed;
      }

      function groceryTypeName(item) {
        const code = item && item.grocery_type && item.grocery_type.code;
        if (code && catalogs.en['grocery.' + code]) return t('grocery.' + code);
        return (item && item.grocery_type && item.grocery_type.name) || '';
      }

      function guestIdentity() {
        let id = localStorage.getItem('baiol.guestId');
        if (!id) {
          id = 'guest-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
          localStorage.setItem('baiol.guestId', id);
        }
        const short = id.replace('guest-', '').slice(0, 4).toUpperCase();
        return { guestId: id, displayName: 'Guest ' + short };
      }

      function money(value, currency) {
        try {
          return new Intl.NumberFormat(moneyLocales[locale] || undefined, { style: 'currency', currency: currency || 'BRL' }).format(Number(value) || 0);
        } catch (error) {
          return String(value || 0);
        }
      }

      function fillTypeOptions(selectId) {
        const select = document.getElementById(selectId || 'item-type');
        const current = select.value;
        select.replaceChildren();
        const empty = document.createElement('option');
        empty.value = '';
        empty.textContent = t('noType');
        select.appendChild(empty);
        for (const code of groceryCodes) {
          const option = document.createElement('option');
          option.value = code;
          option.textContent = t('grocery.' + code);
          select.appendChild(option);
        }
        select.value = current;
      }

      function setLanguageOpen(open) {
        languageSheet.classList.toggle('hidden', !open);
        languageOpen.setAttribute('aria-expanded', open ? 'true' : 'false');
      }

      function applyLanguageOptions() {
        document.getElementById('language-current').textContent = languageNames[locale] || languageNames.en;
        for (const button of languageOptions.querySelectorAll('[data-locale]')) {
          const selected = button.getAttribute('data-locale') === locale;
          button.classList.toggle('selected', selected);
          button.setAttribute('aria-pressed', selected ? 'true' : 'false');
        }
      }

      function applyChrome() {
        document.documentElement.lang = htmlLangs[locale] || 'en';
        document.getElementById('language-label').textContent = t('language');
        document.getElementById('language-sheet-title').textContent = t('language');
        document.getElementById('language-sheet-hint').textContent = t('languageSavedHint');
        applyLanguageOptions();
        document.getElementById('rename-label').textContent = t('listName');
        document.getElementById('rename-save').textContent = t('saveName');
        document.getElementById('add-title').textContent = t('addItem');
        document.getElementById('item-name-label').textContent = t('name');
        document.getElementById('item-amount-label').textContent = t('amount');
        document.getElementById('item-price-label').textContent = t('price');
        document.getElementById('item-type-label').textContent = t('type');
        document.getElementById('item-description-label').textContent = t('description');
        document.getElementById('add-submit').textContent = t('addItem');
        document.getElementById('edit-title').textContent = t('updateItem');
        document.getElementById('edit-name-label').textContent = t('name');
        document.getElementById('edit-amount-label').textContent = t('amount');
        document.getElementById('edit-price-label').textContent = t('price');
        document.getElementById('edit-type-label').textContent = t('type');
        document.getElementById('edit-description-label').textContent = t('description');
        document.getElementById('edit-save').textContent = t('save');
        document.getElementById('edit-cancel').textContent = t('cancel');
        fillTypeOptions('item-type');
        fillTypeOptions('edit-type');
        setStatus(status);
        renderPeople();
        render();
      }

      function setStatus(next) {
        status = next;
        statusEl.className = 'status ' + next;
        const label = next === 'deleted' ? t('guestDeleted') : next === 'offline' ? t('guestOffline') : t('guestOnline');
        statusEl.textContent = label.toUpperCase();
        if (next === 'deleted') {
          detailEl.textContent = t('guestDeletedMessage');
        } else if (next === 'offline') {
          detailEl.textContent = t('guestOfflineMessage');
        } else {
          detailEl.textContent = t('hostOnlineDetail');
        }
        const canEdit = next === 'online';
        addForm.classList.toggle('hidden', !canEdit);
        renameBox.classList.toggle('hidden', !canEdit);
        if (!canEdit) {
          editForm.classList.add('hidden');
          editingId = null;
        }
        if (next === 'deleted') {
          list = null;
        }
        itemsEl.classList.toggle('hidden', next === 'deleted');
        totalEl.classList.toggle('hidden', next === 'deleted');
      }

      function renderPeople() {
        peopleEl.textContent = people.map(translatePresenceName).filter(Boolean).join(' · ');
      }

      function render() {
        if (!list) {
          itemsEl.innerHTML = '';
          totalEl.textContent = '';
          nameEl.textContent = t('sharedList');
          document.title = t('sharedList');
          return;
        }
        nameEl.textContent = list.name || t('sharedList');
        descriptionEl.textContent = list.description || '';
        renameInput.value = list.name || '';
        document.title = (list.name || t('sharedList'));
        itemsEl.replaceChildren();
        const items = Array.isArray(list.items) ? list.items : [];
        if (!items.length) {
          const empty = document.createElement('p');
          empty.className = 'muted';
          empty.textContent = t('emptyItems');
          itemsEl.appendChild(empty);
        }
        let total = 0;
        for (const item of items) {
          total += Number(item.price) || 0;
          const row = document.createElement('div');
          row.className = 'row' + (item.checked ? ' checked' : '');
          const check = document.createElement('input');
          check.type = 'checkbox';
          check.checked = Boolean(item.checked);
          check.disabled = status !== 'online';
          check.setAttribute('aria-label', item.checked ? t('markStillNeeded', { name: item.name }) : t('markBought', { name: item.name }));
          check.addEventListener('change', () => updateItem(item.id, { checked: check.checked }));
          const grow = document.createElement('div');
          grow.className = 'grow';
          const name = document.createElement('div');
          name.className = 'name';
          name.textContent = item.name || '';
          const meta = document.createElement('div');
          meta.className = 'meta';
          const bits = [item.amount, groceryTypeName(item), money(item.price, list.currency)].filter(Boolean);
          meta.textContent = bits.join(' · ');
          grow.appendChild(name);
          if (item.description) {
            const desc = document.createElement('div');
            desc.className = 'meta';
            desc.textContent = item.description;
            grow.appendChild(desc);
          }
          grow.appendChild(meta);
          row.appendChild(check);
          row.appendChild(grow);
          if (status === 'online') {
            const actions = document.createElement('div');
            actions.className = 'actions';
            const edit = document.createElement('button');
            edit.type = 'button';
            edit.className = 'ghost';
            edit.textContent = t('edit');
            edit.addEventListener('click', () => startEdit(item));
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'danger';
            remove.textContent = t('delete');
            remove.addEventListener('click', () => deleteItem(item.id, item.name));
            actions.appendChild(edit);
            actions.appendChild(remove);
            row.appendChild(actions);
          }
          itemsEl.appendChild(row);
        }
        totalEl.textContent = items.length ? t('total') + ' ' + money(total, list.currency) : '';
      }

      function mutationKey() {
        if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
        return 'm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
      }

      async function api(path, init) {
        const headers = new Headers(init && init.headers);
        headers.set('Accept', 'application/json');
        if (init && init.body) headers.set('Content-Type', 'application/json');
        if (init && init.method && init.method !== 'GET') {
          headers.set('Idempotency-Key', init.idempotencyKey || mutationKey());
        }
        const response = await fetch(path, Object.assign({}, init, { headers }));
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          const error = new Error(translateError(body.message || body.error || t('requestFailed')));
          error.status = body.status;
          error.httpStatus = response.status;
          throw error;
        }
        return body;
      }

      async function refresh() {
        errorEl.textContent = '';
        try {
          const next = await api('/shared/' + encodeURIComponent(token) + '/status');
          setStatus(next.status || 'offline');
          if (next.status === 'deleted') {
            list = null;
            render();
            return;
          }
          if (next.status !== 'online') {
            render();
            return;
          }
          list = await api('/shared/' + encodeURIComponent(token));
          setStatus('online');
          render();
        } catch (error) {
          if (error.status === 'deleted' || error.httpStatus === 410) {
            setStatus('deleted');
            list = null;
            render();
            return;
          }
          setStatus('offline');
          render();
        }
      }

      async function updateItem(itemId, patch) {
        try {
          list = await api('/shared/' + encodeURIComponent(token) + '/items/' + encodeURIComponent(itemId), {
            method: 'PATCH',
            body: JSON.stringify(patch),
          });
          render();
        } catch (error) {
          errorEl.textContent = error.message;
          await refresh();
        }
      }

      async function deleteItem(itemId, name) {
        if (!confirm(t('removeItemMessage', { name: name }))) return;
        try {
          await api('/shared/' + encodeURIComponent(token) + '/items/' + encodeURIComponent(itemId), { method: 'DELETE' });
          await refresh();
        } catch (error) {
          errorEl.textContent = error.message;
        }
      }

      function startEdit(item) {
        editingId = item.id;
        document.getElementById('edit-name').value = item.name || '';
        document.getElementById('edit-amount').value = item.amount || '';
        document.getElementById('edit-price').value = String(item.price || 0);
        document.getElementById('edit-description').value = item.description || '';
        fillTypeOptions('edit-type');
        document.getElementById('edit-type').value = (item.grocery_type && item.grocery_type.code) || '';
        editForm.classList.remove('hidden');
      }

      function stopEdit() {
        editingId = null;
        editForm.classList.add('hidden');
      }

      addForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const name = document.getElementById('item-name').value.trim();
        if (!name) return;
        try {
          list = await api('/shared/' + encodeURIComponent(token) + '/items', {
            method: 'POST',
            body: JSON.stringify({
              name: name,
              amount: document.getElementById('item-amount').value,
              price: Number(document.getElementById('item-price').value) || 0,
              grocery_type_code: document.getElementById('item-type').value || null,
              description: document.getElementById('item-description').value,
            }),
          });
          addForm.reset();
          fillTypeOptions('item-type');
          render();
        } catch (error) {
          errorEl.textContent = error.message;
          await refresh();
        }
      });

      editForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!editingId) return;
        const name = document.getElementById('edit-name').value.trim();
        if (!name) return;
        try {
          list = await api('/shared/' + encodeURIComponent(token) + '/items/' + encodeURIComponent(editingId), {
            method: 'PATCH',
            body: JSON.stringify({
              name: name,
              amount: document.getElementById('edit-amount').value,
              price: Number(document.getElementById('edit-price').value) || 0,
              grocery_type_code: document.getElementById('edit-type').value || null,
              description: document.getElementById('edit-description').value,
            }),
          });
          stopEdit();
          render();
        } catch (error) {
          errorEl.textContent = error.message;
          await refresh();
        }
      });
      document.getElementById('edit-cancel').addEventListener('click', stopEdit);

      document.getElementById('rename-save').addEventListener('click', async () => {
        const name = renameInput.value.trim();
        if (!name) return;
        try {
          list = await api('/shared/' + encodeURIComponent(token), {
            method: 'PATCH',
            body: JSON.stringify({ name: name }),
          });
          render();
        } catch (error) {
          errorEl.textContent = error.message;
          await refresh();
        }
      });

      languageOpen.addEventListener('click', () => setLanguageOpen(true));
      languageSheet.addEventListener('click', (event) => {
        if (event.target === languageSheet) setLanguageOpen(false);
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setLanguageOpen(false);
      });
      languageOptions.addEventListener('click', (event) => {
        const button = event.target.closest('[data-locale]');
        if (!button) return;
        const next = button.getAttribute('data-locale');
        if (next !== 'en' && next !== 'pt' && next !== 'es') return;
        locale = next;
        try {
          localStorage.setItem(languageStoreKey, locale);
        } catch (error) {}
        applyChrome();
        setLanguageOpen(false);
      });

      const guest = guestIdentity();
      const socket = io({
        auth: { role: 'guest', shareToken: token, guestId: guest.guestId, displayName: guest.displayName },
      });
      socket.on('list.status', (payload) => {
        if (payload && payload.token && payload.token !== token) return;
        if (payload && payload.status) {
          setStatus(payload.status);
          if (payload.status === 'online') void refresh();
          else {
            if (payload.status === 'deleted') list = null;
            render();
          }
        }
      });
      socket.on('list.updated', (payload) => {
        if (payload && payload.token && payload.token !== token) return;
        if (payload && payload.list) {
          list = payload.list;
          setStatus('online');
          render();
        } else {
          void refresh();
        }
      });
      socket.on('presence', (payload) => {
        if (payload && payload.token && payload.token !== token) return;
        const users = (payload && payload.users) || [];
        people = users.map((user) => user.display_name).filter(Boolean);
        renderPeople();
      });

      applyChrome();
      void refresh();
      setInterval(() => {
        if (status !== 'online') void refresh();
      }, 2500);
    </script>
  </body>
</html>`;
}

function embedJson(value: unknown): string {
  return JSON.stringify(value).replaceAll('<', '\\u003c');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
