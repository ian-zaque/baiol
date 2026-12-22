const GROCERY_TYPES = [
  ['meat', 'Meat'],
  ['protein', 'Protein'],
  ['dairy', 'Dairy'],
  ['bakery', 'Bakery'],
  ['fruits', 'Fruits'],
  ['vegetables', 'Vegetables'],
  ['grains', 'Grains'],
  ['canned_foods', 'Canned Foods'],
  ['condiments', 'Condiments'],
  ['snacks', 'Snacks'],
  ['beverages', 'Beverages'],
  ['household', 'Household'],
  ['personal_care', 'Personal Care'],
  ['other', 'Other'],
] as const;

export function joinPageHtml(token: string): string {
  const typeOptions = GROCERY_TYPES.map(
    ([code, name]) =>
      `<option value="${escapeHtml(code)}">${escapeHtml(name)}</option>`,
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
      .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px; }
      .people { color: #B3B3B3; font-size: 13px; margin-top: 8px; }
      .hidden { display: none; }
      .total { margin-top: 12px; font-weight: 700; }
    </style>
  </head>
  <body>
    <header>
      <div id="status" class="status offline">OFFLINE</div>
      <p id="status-detail" class="detail">The host is offline. Keep this page open; the list returns when the host opens Baiol.</p>
      <p id="people" class="people"></p>
    </header>
    <main>
      <h1 id="list-name">Shared list</h1>
      <p id="list-description" class="muted"></p>
      <div id="rename-box" class="card hidden">
        <label for="rename-input">List name</label>
        <input id="rename-input" maxlength="120" />
        <div class="actions">
          <button class="primary" id="rename-save" type="button">Save name</button>
        </div>
      </div>
      <div id="items" class="card"></div>
      <p id="total" class="total"></p>
      <form id="add-form" class="card hidden">
        <strong>Add item</strong>
        <label for="item-name">Name</label>
        <input id="item-name" maxlength="120" required />
        <label for="item-amount">Amount</label>
        <input id="item-amount" maxlength="80" />
        <label for="item-price">Price</label>
        <input id="item-price" inputmode="decimal" />
        <label for="item-type">Type</label>
        <select id="item-type">
          <option value="">No type</option>
          ${typeOptions}
        </select>
        <label for="item-description">Description</label>
        <textarea id="item-description" maxlength="500" rows="2"></textarea>
        <button class="primary" type="submit">Add item</button>
      </form>
      <p id="page-error" class="muted"></p>
    </main>
    <script src="/socket.io/socket.io.js"></script>
    <script>
      const token = ${JSON.stringify(token).replaceAll('<', '\\u003c')};
      const statusEl = document.getElementById('status');
      const detailEl = document.getElementById('status-detail');
      const peopleEl = document.getElementById('people');
      const nameEl = document.getElementById('list-name');
      const descriptionEl = document.getElementById('list-description');
      const itemsEl = document.getElementById('items');
      const totalEl = document.getElementById('total');
      const addForm = document.getElementById('add-form');
      const renameBox = document.getElementById('rename-box');
      const renameInput = document.getElementById('rename-input');
      const errorEl = document.getElementById('page-error');
      let list = null;
      let status = 'offline';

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
          return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'BRL' }).format(Number(value) || 0);
        } catch (error) {
          return String(value || 0);
        }
      }

      function setStatus(next) {
        status = next;
        statusEl.className = 'status ' + next;
        statusEl.textContent = next.toUpperCase();
        if (next === 'deleted') {
          detailEl.textContent = 'The host deleted this list.';
        } else if (next === 'offline') {
          detailEl.textContent = 'The host is offline. Keep this page open; the list returns when the host opens Baiol.';
        } else {
          detailEl.textContent = 'You can add, edit, and check items while the host has Baiol open.';
        }
        const canEdit = next === 'online';
        addForm.classList.toggle('hidden', !canEdit);
        renameBox.classList.toggle('hidden', !canEdit);
      }

      function render() {
        if (!list) {
          itemsEl.innerHTML = '';
          totalEl.textContent = '';
          return;
        }
        nameEl.textContent = list.name || 'Shared list';
        descriptionEl.textContent = list.description || '';
        renameInput.value = list.name || '';
        document.title = (list.name || 'Baiol list');
        itemsEl.replaceChildren();
        const items = Array.isArray(list.items) ? list.items : [];
        if (!items.length) {
          const empty = document.createElement('p');
          empty.className = 'muted';
          empty.textContent = 'No items yet.';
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
          check.setAttribute('aria-label', item.checked ? 'Mark ' + item.name + ' as still needed' : 'Mark ' + item.name + ' as bought');
          check.addEventListener('change', () => updateItem(item.id, { checked: check.checked }));
          const grow = document.createElement('div');
          grow.className = 'grow';
          const name = document.createElement('div');
          name.className = 'name';
          name.textContent = item.name || '';
          const meta = document.createElement('div');
          meta.className = 'meta';
          const bits = [item.amount, item.grocery_type && item.grocery_type.name, money(item.price, list.currency)].filter(Boolean);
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
            edit.textContent = 'Edit';
            edit.addEventListener('click', () => editItem(item));
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'danger';
            remove.textContent = 'Delete';
            remove.addEventListener('click', () => deleteItem(item.id, item.name));
            actions.appendChild(edit);
            actions.appendChild(remove);
            row.appendChild(actions);
          }
          itemsEl.appendChild(row);
        }
        totalEl.textContent = items.length ? 'Total ' + money(total, list.currency) : '';
      }

      async function api(path, init) {
        const headers = new Headers(init && init.headers);
        headers.set('Accept', 'application/json');
        if (init && init.body) headers.set('Content-Type', 'application/json');
        const response = await fetch(path, Object.assign({}, init, { headers }));
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          const error = new Error(body.message || body.error || 'Request failed');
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
        if (!confirm('Remove ' + name + ' from this list?')) return;
        try {
          await api('/shared/' + encodeURIComponent(token) + '/items/' + encodeURIComponent(itemId), { method: 'DELETE' });
          await refresh();
        } catch (error) {
          errorEl.textContent = error.message;
        }
      }

      async function editItem(item) {
        const name = prompt('Item name', item.name || '');
        if (name == null) return;
        const amount = prompt('Amount', item.amount || '');
        if (amount == null) return;
        const price = prompt('Price', String(item.price || 0));
        if (price == null) return;
        await updateItem(item.id, {
          name: name.trim() || item.name,
          amount: amount,
          price: Number(price) || 0,
        });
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
          render();
        } catch (error) {
          errorEl.textContent = error.message;
        }
      });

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
        }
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
          else render();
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
        peopleEl.textContent = users.map((user) => user.display_name).filter(Boolean).join(' · ');
      });

      void refresh();
    </script>
  </body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
