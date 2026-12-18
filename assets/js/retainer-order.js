(() => {
  'use strict';
  const root = document.querySelector('[data-retainer-order]');
  if (!root) return;
  const auth = root.querySelector('#retainer-auth');
  const status = root.querySelector('#retainer-status');
  const host = root.querySelector('#retainer-order-host');
  const help = root.querySelector('#retainer-help');
  const availability = root.querySelector('#retainer-unavailable');
  const template = root.querySelector('#retainer-order-template');
  const config = window.BANHALMI_RETAINER_API_ORIGIN;
  let endpoint;
  try {
    const url = new URL(config);
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return;
    if (!window.isSecureContext || typeof window.crypto?.randomUUID !== 'function') return;
    endpoint = url.origin + '/api/retainer';
  } catch {
    return;
  }
  let accessToken = '';
  let phase = 0;
  let pending = null;
  let authController;
  let orderController;
  const copy = key => root.dataset['copy' + key[0].toUpperCase() + key.slice(1)];
  const setStatus = (message = '', state = '', focus = false) => {
    status.dataset.state = state;
    status.textContent = message;
    if (focus) status.focus();
  };
  const error = (key, focus = true) => setStatus(copy(key), 'error', focus);
  const api = async (path, {data, bearer, signal} = {}) => {
    const headers = {Accept: 'application/json'};
    if (data !== undefined) headers['Content-Type'] = 'application/json';
    if (bearer) headers.Authorization = 'Bearer ' + bearer;
    const response = await fetch(endpoint + path, {
      method: data === undefined ? 'GET' : 'POST',
      headers, credentials: 'omit', cache: 'no-store', redirect: 'error',
      referrerPolicy: 'no-referrer', signal,
      body: data === undefined ? undefined : JSON.stringify(data)
    });
    let body;
    try { body = await response.json(); } catch { body = null; }
    return {ok: response.ok, status: response.status, body};
  };
  const viennaMinimum = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Vienna', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date()).map(({type,value}) => [type,value]));
    return new Date(Date.UTC(+p.year,+p.month-1,+p.day+14)).toISOString().slice(0,10);
  };
  const clearPrivate = () => {
    phase++;
    authController?.abort();
    orderController?.abort();
    accessToken = '';
    pending = null;
    host.replaceChildren();
    host.hidden = true;
    auth.reset();
    auth.hidden = false;
    help.hidden = false;
    setStatus();
  };
  const mount = company => {
    host.replaceChildren(template.content.cloneNode(true));
    host.querySelector('[data-company]').textContent = copy('session') + ' ' + company;
    const form = host.querySelector('form');
    form.elements.date.min = viennaMinimum();
    host.querySelector('[data-signout]').addEventListener('click', () => {
      if ([...new FormData(form).values()].some(value => String(value).trim()) && !window.confirm(copy('reply'))) return;
      const bearer = accessToken;
      clearPrivate();
      auth.elements.email.focus();
      const signout = new AbortController();
      const timer = setTimeout(() => signout.abort(), 8000);
      api('/auth/logout', {data: {}, bearer, signal: signout.signal}).catch(() => {}).finally(() => clearTimeout(timer));
    });
    form.addEventListener('submit', event => { submitOrder(event, form); });
    host.hidden = false;
    help.hidden = true;
    auth.hidden = true;
    setStatus();
    host.querySelector('h3').focus();
  };
  auth.addEventListener('submit', async event => {
    event.preventDefault();
    if (auth.hidden || accessToken) return;
    const submit = auth.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    const email = auth.elements.email.value.trim();
    const code = auth.elements.code.value.trim();
    auth.elements.code.value = '';
    if (!/^[A-Za-z0-9_-]{22,128}$/.test(code)) { error('unauthorized'); return; }
    const turn = ++phase;
    authController = new AbortController();
    const timer = setTimeout(() => authController?.abort(),18000);
    submit.disabled = true;
    auth.setAttribute('aria-busy','true');
    setStatus(copy('checking'));
    try {
      const verification = await api('/auth/verify', {data: {email,code}, signal: authController.signal});
      if (turn !== phase) return;
      const token = verification.body?.accessToken;
      if (!verification.ok || typeof token !== 'string' || !/^[A-Za-z0-9._~-]{22,1024}$/.test(token)) {
        error(verification.status >= 500 ? 'offline' : 'unauthorized');return;
      }
      const session = await api('/session', {bearer: token, signal: authController.signal});
      if (turn !== phase) return;
      const company = session.body?.companyName;
      if (!session.ok || session.body?.active !== true || typeof company !== 'string' || !company.trim() || company.length > 250) {
        error(session.status >= 500 ? 'offline' : 'unauthorized');return;
      }
      accessToken = token;
      auth.reset();
      mount(company);
    } catch { if (turn === phase) error('offline'); }
    finally { clearTimeout(timer);submit.disabled=false;auth.removeAttribute('aria-busy'); }
  });
  async function submitOrder(event, form) {
    event.preventDefault();
    if (!accessToken || host.hidden) return;
    const submit = form.querySelector('button[type="submit"]');
    if (submit.disabled) return;
    form.elements.date.min = viennaMinimum();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries([...new FormData(form)].map(([key,value]) => [key, String(value).trim()]));
    data.estimatedHours = Number(data.estimatedHours);
    if (![data.venue,data.agenda,data.deliverables,data.approverName,data.approverRole].every(Boolean)) { error('invalid');return; }
    const fingerprint = JSON.stringify(data);
    if (pending && pending.fingerprint !== fingerprint) { error('conflict');return; }
    if (!pending) pending = {id: window.crypto.randomUUID(), fingerprint};
    const requestId = pending.id;
    const initialText = submit.textContent;
    const turn = phase;
    submit.disabled = true;
    submit.textContent = copy('sending');
    form.setAttribute('aria-busy','true');
    setStatus(copy('sending'));
    orderController = new AbortController();
    const timer = setTimeout(() => orderController?.abort(),18000);
    try {
      const result = await api('/orders', {data:{requestId, ...data},bearer:accessToken,signal:orderController.signal});
      if (turn !== phase) return;
      if (result.status === 401 || result.status === 403) { clearPrivate();error('expired');return; }
      if (result.ok && result.body?.accepted === true && result.body?.requestId === requestId) {
        const supplied = result.body.orderId;
        const id = typeof supplied === 'string' && /^[A-Za-z0-9-]{8,80}$/.test(supplied) ? supplied : requestId;
        form.reset();
        pending = null;
        setStatus(copy('success') + ' ' + copy('reference') + ' ' + id,'success',true);
        return;
      }
      if (result.status === 400 || result.status === 422) { pending=null;error('invalid');return; }
      error(result.status === 409 ? 'conflict' : 'failed');
    } catch { if (turn === phase) error('failed'); }
    finally { clearTimeout(timer);submit.disabled=false;submit.textContent=initialText;form.removeAttribute('aria-busy'); }
  }
  availability.hidden = true;
  auth.hidden = false;
  window.addEventListener('pagehide', clearPrivate);
})();
