(() => {
  'use strict';
  const form = document.querySelector('[data-monthly-plan]');
  if (!form) return;
  const fields = form.elements;
  const button = form.querySelector('[type=submit]');
  const note = form.querySelector('[data-plan-note]');
  const fallback = form.querySelector('[data-plan-fallback]');
  const currency = new Intl.NumberFormat(form.dataset.lang, {style:'currency',currency:'EUR'});
  const euros = amount => currency.format(amount);
  const number = name => {
    const field = fields[name];
    // A blank portrait image count keeps the displayed minimum of one; other optional counts default to zero.
    const value = name === 'images' && field.value === '' ? 1 : Number(field.value);
    return field.validity.valid && Number.isInteger(value) ? value : null;
  };
  let prices = null;
  let locked = false;
  const output = (name, value) => {
    form.querySelector('[data-total="'+name+'"]').textContent = Number.isFinite(value) ? euros(value) : '–';
  };
  const names = ['people','images','events','brand','art'];
  function calculations() {
    const hours = number('hours');
    const term = Number(fields.term.value);
    const rate = fields.membership.value === 'member' ? 150 : 200;
    const gross = hours === null ? null : hours * rate;
    const net = gross === null ? null : Math.round(gross / 1.2 * 100) / 100;
    const counts = names.map(number);
    let comparison = null;
    if (prices && !counts.includes(null)) {
      const [people,images,events,brand,art] = counts;
      comparison = (people ? prices.groupSetupLaterRetouching + people *
        (prices.groupPerPersonLaterRetouching + (images - 1) * prices.retouchedImageGroup) : 0)
        + events * prices.eventOneHour + brand * prices.brandFastOneHour + art * prices.fineArtOneHour;
    }
    return {hours,term,rate,gross,net,tax:net === null ? null : gross-net,commit:gross === null ? null : gross*term,compare:comparison};
  }
  function paint() {
    const values = calculations();
    for (const key of ['total','net','tax','commit','compare']) output(key, values[key === 'total' ? 'gross' : key]);
  }
  async function get(url) {
    const response = await fetch(url, {credentials:'omit'});
    if (!response.ok) throw new Error('unavailable');
    return response.json();
  }
  get('/pricing.json').then(data => {
    const p = data.priceComponentsGrossEUR;
    if (p && ['groupSetupLaterRetouching','groupPerPersonLaterRetouching','retouchedImageGroup','eventOneHour','brandFastOneHour','fineArtOneHour'].every(key => Number.isFinite(p[key]) && p[key] > 0)) { prices = p; paint(); }
  }).catch(() => {});
  get('/assets/js/amcham-company-directory.json').then(data => {
    if (!Array.isArray(data.companies)) return;
    const list = document.createElement('datalist');
    list.id = 'company-options';
    for (const name of data.companies) {
      if (typeof name !== 'string' || name.length > 160) continue;
      const option = document.createElement('option');
      option.value = name;
      list.append(option);
    }
    if (!list.children.length) return;
    fields.company.after(list);
    fields.company.setAttribute('list', list.id);
  }).catch(() => {});
  form.addEventListener('input', paint);
  form.addEventListener('change', paint);
  paint();
  // Online delivery uses the existing first-party enquiry gateway and abuse protection.
  // This form requests a proposal only. Browser amounts never authorise, book or bill anything.
  const endpoint = window.BANHALMI_CONFIG?.formEndpoint;
  const verification = window.BANHALMI_FORM_VERIFICATION;
  function show(state) {
    note.textContent = form.dataset['copy'+state];
    if (fallback) fallback.hidden = state !== 'Fail';
  }
  if (!endpoint || !verification) { show('Fail'); return; }
  button.disabled = false;
  function label(name) {
    const field = fields[name];
    return (field.labels?.[0]?.textContent || name).trim();
  }
  function draftLines(figures) {
    const lines = ['company','address','vat','name','membership','hours','term',...names,'notes'].map(key=>{
      const field = fields[key];
      const rawValue = field.tagName === 'SELECT' ? field.selectedOptions[0]?.textContent : field.value.trim();
      const value = key === 'images' && !rawValue && number('people') > 0 ? '1' : rawValue;
      return value ? label(key) + ': ' + value : '';
    }).filter(Boolean);
    for(const [key,value] of Object.entries({total:figures.gross,net:figures.net,tax:figures.tax,commit:figures.commit,compare:figures.compare})) {
      if(value === null) continue;
      const caption = key === 'compare' ? form.dataset.copyCompare : form.querySelector('[data-total="'+key+'"]').previousElementSibling.textContent;
      lines.push(caption + ': ' + euros(value));
    }
    return lines;
  }
  const download = form.querySelector('[data-plan-download]');
  download.disabled = false;
  download.addEventListener('click', () => {
    const figures = calculations();
    if (figures.gross === null) { fields.hours.reportValidity(); return; }
    const rules = Array.from(form.querySelectorAll('.plan-details li'), node => node.textContent);
    const text = [download.dataset.draftLabel, 'BANHALMI Photography · Banhalmi Norbert e.U.',
      document.querySelector('h1').textContent, '', ...draftLines(figures), '', ...rules].join('\n');
    const url = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url; a.download = 'BANHALMI-draft.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (locked || !form.reportValidity() || fields.website.value) return;
    const figures = calculations();
    if (figures.gross === null || ![3,6,12].includes(figures.term)) return;
    const title = document.querySelector('#plan-enquiry').textContent.trim();
    const lines = draftLines(figures);
    const payload = {
      language:form.dataset.lang, pageUrl:location.origin+location.pathname,
      payloadVersion:'banhalmi-contact-v2', formType:'contact', formTitle:'BANHALMI – Monthly photography enquiry',
      category:'Contact', form_type:'contact', name:fields.name.value.trim(), company:fields.company.value.trim(),
      email:fields.email.value.trim(), subject:title, message:lines.join('\n'), privacyAcknowledged:true,
      sendCopy:true, send_copy:'yes', submittedAt:new Date().toISOString()
    };
    locked = true;
    button.disabled = true;
    button.setAttribute('aria-busy','true');
    try {
      show('Verify');
      payload['cf-turnstile-response'] = await verification.token(form,endpoint);
      show('Busy');
      const response = await fetch(endpoint,{method:'POST',credentials:'omit',mode:'cors',
        headers:{'Content-Type':'text/plain;charset=utf-8','Accept':'application/json'},body:JSON.stringify(payload)});
      const result = await response.json();
      if (!response.ok || result.ok !== true || result.adminEmailSent !== true || result.unverified === true) throw new Error('not confirmed');
      show(result.customerEmailSent === true ? 'Received' : 'Partial');
      form.reset();
      paint();
    } catch { show('Fail'); }
    finally { locked = false; button.disabled = false; button.removeAttribute('aria-busy'); note.focus(); }
  });
})();
