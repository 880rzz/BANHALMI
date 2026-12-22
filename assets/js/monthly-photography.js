(() => {
  'use strict';
  const form = document.querySelector('[data-monthly-plan]');
  if (!form) return;
  const fields = form.elements;
  const button = form.querySelector('[type=submit]');
  const note = form.querySelector('[data-plan-note]');
  const fallback = form.querySelector('[data-plan-fallback]');
  const currency = new Intl.NumberFormat(form.dataset.lang, {style:'currency',currency:'EUR'});
  const runningGross = form.querySelector('[data-plan-running-gross]');
  const euros = amount => currency.format(amount);
  const number = name => {
    const field = fields[name];
    // A blank portrait image count keeps the displayed minimum of one; other optional counts default to zero.
    const value = name === 'images' && field.value === '' ? 1 : Number(field.value);
    return field.validity.valid && Number.isInteger(value) ? value : null;
  };
  let prices = null;
  let locked = false;
  const showAmount = (node, value) => {
    if (!node) return;
    const label = Number.isFinite(value) ? euros(value) : '–';
    if (node.textContent !== label) node.textContent = label;
  };
  const output = (name, value) => showAmount(form.querySelector('[data-total="'+name+'"]'), value);
  const names = ['people','images','events','brand'];
  function calculations() {
    const pending = fields.hours.value === '' && !fields.hours.validity.badInput;
    const hours = number('hours');
    const requestedTerm = Number(fields.term.value);
    const term = [3,6,12].includes(requestedTerm) ? requestedTerm : null;
    const rate = fields.membership.value === 'member' ? 150 : 200;
    const gross = hours === null ? null : hours * rate;
    const net = gross === null ? null : Math.round(gross / 1.2 * 100) / 100;
    const counts = names.map(number);
    let comparison = null;
    if (!counts.includes(null)) {
      const [people,images,events,brand] = counts;
      if (!(people || events || brand)) comparison = 0;
      else if (prices) {
        comparison = (people ? prices.groupSetupLaterRetouching + people *
          (prices.groupPerPersonLaterRetouching + (images - 1) * prices.retouchedImageGroup) : 0)
          + events * prices.eventOneHour + brand * prices.brandFastOneHour;
      }
    }
    return {pending,hours,term,rate,gross,net,tax:net === null ? null : gross-net,commit:gross === null || term === null ? null : gross*term,compare:comparison};
  }
  function paint() {
    const values = calculations();
    for (const key of ['total','net','tax','commit']) output(key, values.pending ? 0 : values[key === 'total' ? 'gross' : key]);
    output('compare', values.compare);
    showAmount(runningGross, values.pending ? 0 : values.gross);
  }
  async function get(url) {
    const response = await fetch(url, {credentials:'omit'});
    if (!response.ok) throw new Error('unavailable');
    return response.json();
  }
  get('/pricing.json').then(data => {
    const p = data.priceComponentsGrossEUR;
    if (p && ['groupSetupLaterRetouching','groupPerPersonLaterRetouching','retouchedImageGroup','eventOneHour','brandFastOneHour'].every(key => Number.isFinite(p[key]) && p[key] > 0)) { prices = p; paint(); }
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
  const priceFields = new Set(['hours','term','membership',...names]);
  function refreshEstimate(event) {
    if (priceFields.has(event.target.name)) paint();
  }
  form.addEventListener('input', refreshEstimate);
  form.addEventListener('change', refreshEstimate);
  form.addEventListener('reset', () => queueMicrotask(paint));
  paint();
  // Online delivery uses the existing first-party enquiry gateway and abuse protection.
  // This form requests a proposal only. Browser amounts never authorise, book or bill anything.
  const endpoint = window.BANHALMI_CONFIG?.formEndpoint;
  const verification = window.BANHALMI_FORM_VERIFICATION;
  function show(state) {
    note.textContent = state === 'RateLimit' ? verification.rateLimitMessage(form) : form.dataset['copy'+state];
    if (fallback) fallback.hidden = state !== 'Fail' && state !== 'RateLimit';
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
      if(value === null || (key === 'compare' && value === 0)) continue;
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
    if (figures.term === null) return;
    const invalidCount = names.find(name => number(name) === null);
    if (invalidCount) { fields[invalidCount].reportValidity(); return; }
    const rules = Array.from(form.querySelectorAll('.plan-details li'), node => node.textContent);
    const text = [download.dataset.draftLabel, 'BANHALMI Photography · Banhalmi Norbert e.U.',
      document.querySelector('h1').textContent, '', ...draftLines(figures), '', ...rules].join('\n');
    const url = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'}));
    const a = document.createElement('a');
    a.href = url; a.download = 'BANHALMI-draft.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  // The form's privacy checkbox is not analytics permission. Check the
  // optional analytics consent at delivery time and send no form fields.
  function trackVerifiedMonthlyLead() {
    try {
      if (window.BANHALMI_ANALYTICS?.hasConsent?.() !== true || typeof window.gtag !== 'function') return;
      const locale = ({en:'en', hu:'hu', 'de-AT':'de'})[form.dataset.lang];
      if (!locale) return;
      window.gtag('event', 'generate_lead', {
        lead_type: 'monthly_enquiry',
        form_language: locale,
        event_category: 'monthly_enquiry',
        event_label: locale + '_monthly'
      });
    } catch { /* Analytics must not alter a successful enquiry. */ }
  }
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
      const result = await response.json().catch(() => null);
      if (verification.isRateLimited?.(response.status, result)) { show('RateLimit'); return; }
      if (!response.ok || !result || result.ok !== true || result.adminEmailSent !== true || result.unverified === true) throw new Error('not confirmed');
      show(result.customerEmailSent === true ? 'Received' : 'Partial');
      trackVerifiedMonthlyLead();
      form.reset();
      paint();
    } catch { show('Fail'); }
    finally { locked = false; button.disabled = false; button.removeAttribute('aria-busy'); note.focus(); }
  });
})();
