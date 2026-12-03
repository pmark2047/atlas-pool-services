'use strict';

const storageKey = 'atlas-demo-orders-v1';
const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const addOns = ['Equipment Checks', 'Water Testing', 'Algae Treatment'];
const weeklyService = 'Weekly Pool Service';
const services = [weeklyService, 'Water Testing', 'Chemicals Only', 'Algae Treatment', 'Equipment Checks'];
const clients = [
  { id: 'hendersons', name: 'The Hendersons', city: 'Lehi', day: 'Tuesday', email: 'hendersons@example.com', phone: '801-555-0101', services: [weeklyService, 'Equipment Checks'] },
  { id: 'parkers', name: 'The Parkers', city: 'American Fork', day: 'Wednesday', email: 'parkers@example.com', phone: '801-555-0102', services: [weeklyService, 'Water Testing'] },
  { id: 'riveras', name: 'The Riveras', city: 'Orem', day: 'Thursday', email: 'riveras@example.com', phone: '801-555-0103', services: [weeklyService, 'Chemicals Only'] },
];
const visits = [
  {
    date: 'Tuesday, August 18',
    tasks: 'Skimmed the surface, brushed the walls, emptied baskets, and tested the water.',
    chemicals: 'Liquid chlorine and pH reducer.',
    notes: 'There was light scale at the waterline. Circulation looked good.',
  },
  {
    date: 'Tuesday, August 11',
    tasks: 'Vacuumed the floor, brushed the steps, emptied baskets, and tested the water.',
    chemicals: 'Liquid chlorine and alkalinity increaser.',
    notes: 'Water cleared after brushing and filtration. Recheck the waterline next visit.',
  },
];
const sampleOrders = [
  { id: 'sample', source: 'client', kind: 'Service request', name: 'The Hendersons', details: 'Please check the light scale on the steps.', status: 'PENDING' },
];
const marketing = document.querySelector('#marketing');
const demo = document.querySelector('#demo');
const leadForm = document.querySelector('#lead-form');
let inMemory = { orders: sampleOrders, addedClients: [], clientEdits: {} };

function readDemoState() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved !== null) {
      const data = JSON.parse(saved);
      // Older demos saved only the order array.
      if (Array.isArray(data)) return { orders: data, addedClients: [], clientEdits: {} };
      const hendersons = data.clientEdits.hendersons;
      if (hendersons?.services.includes('Filter Cleaning')) {
        hendersons.services = [...new Set(hendersons.services.map(service =>
          service === 'Filter Cleaning' ? 'Equipment Checks' : service
        ))];
      }
      return data;
    }
  } catch {
    // Use the current page session if storage is unavailable.
  }
  return inMemory;
}

function saveDemoState(data) {
  inMemory = data;
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
  } catch {
    // The demo still works for this page session if storage is unavailable.
  }
}

function addOrder(fields) {
  const id = globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random();
  const data = readDemoState();
  saveDemoState({ ...data, orders: [{ id, status: 'PENDING', ...fields }, ...data.orders] });
  return id;
}

function text(value = '') {
  const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, character => escapes[character]);
}

function serviceState(orders, includePending = false) {
  const state = { day: 'Tuesday', plan: 'Active', addons: new Set(clients[0].services.slice(1)) };
  for (const order of [...orders].reverse()) {
    if (order.status !== 'CONFIRMED' && !(includePending && order.status === 'PENDING')) continue;
    if (order.change === 'day') state.day = order.value;
    if (order.change === 'plan') state.plan = order.value;
    if (order.change === 'add') state.addons.add(order.value);
    if (order.change === 'remove') state.addons.delete(order.value);
  }
  return state;
}

function metric(label, value, details = '') {
  return `<article class="card metric"><p class="eyebrow">${label}</p><strong>${value}</strong>${details ? `<p>${details}</p>` : ''}</article>`;
}

function statusList(orders) {
  if (!orders.length) return '<p>No requests yet.</p>';
  return orders.map(order => `<article class="row" data-request-id="${text(order.id)}" tabindex="-1">
    <div class="queue-head"><strong>${text(order.kind)}</strong><span class="badge">${text(order.status)}</span></div>
    <p>${text(order.details)}</p>
  </article>`).join('');
}

function clientOverview(orders, state) {
  return `<div class="metrics">
    ${metric('Next visit', state.plan === 'Active' ? text(state.day) : 'No visit scheduled', text(state.plan))}
    ${metric('Free chlorine', '3.0 ppm', 'Last visit reading')}
    ${metric('pH', '7.5', 'Last visit reading')}
  </div><section class="card stack"><h3>Your requests</h3>${statusList(orders)}</section>`;
}

function serviceHistory() {
  return visits.map(visit => `<article class="card stack">
    <h3>${visit.date}</h3>
    <p><strong>Tasks completed</strong><br>${visit.tasks}</p>
    <p><strong>Chemicals added</strong><br>${visit.chemicals}</p>
    <p><strong>Technician notes</strong><br>${visit.notes}</p>
    <div class="visit-photos">
      <figure><img src="assets/pool-before.webp" width="768" height="512" loading="lazy" alt="Illustrative cloudy pool water"><figcaption class="fine">Before · Illustrative</figcaption></figure>
      <figure><img src="assets/pool-after.webp" width="768" height="512" loading="lazy" alt="Illustrative clear pool water"><figcaption class="fine">After · Illustrative</figcaption></figure>
    </div>
  </article>`).join('');
}

function serviceControls(state, orders) {
  const pendingPlan = orders.find(order => order.change === 'plan')?.status === 'PENDING';
  const planPrompt = pendingPlan ? `${text(state.plan)} (pending)` : 'Choose an option';
  return `<article class="card stack">
    <h3>Weekly Pool Service</h3><p>${text(state.plan)} · ${text(state.day)}</p>
    <div class="service-controls">
      <form class="form" data-change="day">
        <label>Preferred visit day<select name="value">${days.map(day => `<option ${day === state.day ? 'selected' : ''}>${day}</option>`).join('')}</select></label>
        <button class="button secondary" type="submit">Request day change</button>
      </form>
      <form class="form" data-change="plan">
        <label>Plan change<select name="value" required><option value="" selected disabled>${planPrompt}</option>${Object.entries({ Active: 'Resume service', Paused: 'Pause service', Canceled: 'Cancel service' }).filter(([value]) => value !== state.plan).map(([value, label]) => `<option value="${value}">${label}</option>`).join('')}</select></label>
        <button class="button secondary" type="submit">Request plan change</button>
      </form>
    </div>
  </article>
  <article class="card stack"><h3>Add-ons</h3>
    ${addOns.map(addon => {
      const active = state.addons.has(addon);
      return `<div class="addon row"><p><strong>${addon}</strong> · ${active ? 'Added' : 'Available'}</p>
        <button class="button secondary" data-addon="${addon}" data-change="${active ? 'remove' : 'add'}" aria-label="${active ? 'Remove' : 'Add'} ${addon}">${active ? 'Remove' : 'Add'}</button></div>`;
    }).join('')}
  </article>`;
}

function requestForm() {
  return `<form class="card form" id="service-request">
    <h3>Request service</h3><p>Tell Brigham what you’d like checked or taken care of.</p>
    <label>What can we help with?<textarea name="details" rows="4" maxlength="500" required></textarea></label>
    <button class="button primary" type="submit">Send Service Request</button>
  </form>`;
}

function ownerOverview(orders, stops, converted) {
  const pending = orders.filter(order => order.status === 'PENDING' && !converted.has(order.id));
  const latest = pending[0];
  const requestType = {
    'Add-on change': 'an equipment change',
    'Visit day change': 'a visit day change',
    'Plan change': 'a plan change',
    'Free water test': 'a free water test',
  }[latest?.kind] ?? 'pool service';
  return `<div class="metrics">
    ${metric('Active clients', stops.length)}
    ${metric('Weekly route stops', stops.length)}
    ${metric('Pending orders', pending.length)}
  </div>${latest ? `<section class="card stack queue-item">
    <p>${text(latest.name)} requested ${requestType}. Open the Order Queue to confirm the latest request.</p>
    <div><a class="button primary" href="#portal/owner/queue">View Requests</a></div>
  </section>` : ''}`;
}

function ownerRoster(data, state) {
  const sampleClients = clients.map((client, index) => {
    const edits = data.clientEdits[client.id];
    const defaults = index === 0
      ? { day: state.day, plan: state.plan, services: [weeklyService, ...state.addons] }
      : { day: client.day, plan: 'Active', services: client.services };
    return { ...client, ...defaults, ...edits, services: [...(edits?.services ?? defaults.services)] };
  });
  return [...sampleClients, ...data.addedClients.map(client => ({ ...client, services: [...client.services] }))];
}

function ownerClients(roster) {
  return `<section class="card stack">
    <div class="queue-head"><h3>Sample clients</h3><button class="button primary" data-add-client>Add client</button></div>
    ${roster.map(client => `<article class="row">
      <strong>${text(client.name)}</strong><p>${text(client.city)}</p>
      <p>Plan: ${text(client.services.join(', ') || 'No services selected')} · ${text(client.plan)}</p>
      <p>Visit day: ${text(client.day)}</p>
      <p>${client.email ? `<a href="mailto:${text(encodeURIComponent(client.email).replace('%40', '@'))}">${text(client.email)}</a> · ` : ''}<a href="tel:${text(client.phone.replace(/[^+\d]/g, '').replace(/^(\d{10})$/, '+1$1'))}">${text(client.phone)}</a></p>
      <button class="button secondary edit-client" data-edit-client="${text(client.id)}" aria-label="Edit services and visit day for ${text(client.name)}">Edit services and visit day</button>
    </article>`).join('')}
  </section>`;
}

function weeklyRoute(stops) {
  return `<section class="card stack"><h3>Weekly route</h3>${days.map(day => {
    const visits = stops.filter(client => client.day === day);
    return `<article class="row"><strong>${day}</strong>${visits.length ? visits.map(stop => `<p>${text(stop.name)} · ${text(stop.city)}</p>`).join('') : '<p>No stops scheduled</p>'}</article>`;
  }).join('')}</section>`;
}

function ownerQueue(orders, converted) {
  if (!orders.length) return '<p>No orders yet.</p>';
  return orders.map(order => {
    const added = converted.has(order.id);
    return `<article class="card queue-item" data-order-id="${text(order.id)}">
      <div class="queue-head"><h3>${text(order.kind)}</h3><span class="badge${added ? ' converted' : ''}" tabindex="-1">${added ? 'ADDED AS CLIENT' : text(order.status)}</span></div>
      <p><strong>${text(order.name)}</strong>${order.city ? ` · ${text(order.city)}` : ''}${order.phone ? ` · ${text(order.phone)}` : ''}</p>
      ${order.details ? `<p>${text(order.details)}</p>` : ''}
      ${added ? '' : `<div class="actions queue-actions">
        ${order.status === 'PENDING' ? `<button class="button primary" data-confirm="${text(order.id)}" aria-label="Confirm ${text(order.kind)} for ${text(order.name)}">Confirm request</button>` : ''}
        <button class="button secondary" data-convert-order="${text(order.id)}">Add as client</button>
      </div>`}
      <p class="queue-confirmation" role="status" tabindex="-1"></p>
    </article>`;
  }).join('');
}

function openClientForm(button) {
  const data = readDemoState();
  const { convertOrder, editClient } = button.dataset;
  const order = data.orders.find(entry => entry.id === convertOrder);
  const client = ownerRoster(data, serviceState(data.orders)).find(entry => entry.id === editClient);
  const contact = order?.source === 'client' ? clients.find(entry => entry.name === order.name) : null;
  const fields = { ...contact, ...order };
  const dialog = demo.querySelector('#client-dialog');
  const cityOptions = leadForm.elements.city.innerHTML;
  dialog.innerHTML = `<form class="form" id="owner-client-form">
    <h3 id="client-form-title">${client ? 'Edit services and visit day' : order ? 'Add as client' : 'Add client'}</h3>
    ${client ? `<p>${text(client.name)}</p>` : `<div class="form-contact">
      <label>Name<input name="name" autocomplete="name" maxlength="80" value="${text(fields.name)}" required autofocus></label>
      <label>City<select name="city" autocomplete="address-level2" required>${cityOptions}</select></label>
      <label>Phone<input name="phone" type="tel" autocomplete="tel" maxlength="40" value="${text(fields.phone)}" required></label>
      <label>Email (optional)<input name="email" type="email" autocomplete="email" value="${text(fields.email)}"></label>
    </div>`}
    <fieldset class="client-services"><legend>Services</legend>
      ${services.map(service => `<label><input type="checkbox" name="services" value="${service}" ${client?.services.includes(service) ? 'checked' : ''}>${service}</label>`).join('')}
    </fieldset>
    <label>Visit day<select name="day" required><option value="">Choose a day</option>${days.map(day => `<option>${day}</option>`).join('')}</select></label>
    <div class="actions"><button class="button primary" type="submit">${client ? 'Save changes' : 'Save client'}</button>
      <button class="button secondary" type="button" data-close-client-form>Cancel</button></div>
  </form>`;
  const form = dialog.querySelector('form');
  if (order) form.dataset.convertOrder = order.id;
  if (client) form.dataset.editClient = client.id;
  if (form.elements.city) form.elements.city.value = fields.city ?? '';
  form.elements.day.value = client?.day ?? '';
  dialog.showModal();
}

function saveClient(form, fields) {
  const data = { ...readDemoState() };
  const { convertOrder, editClient } = form.dataset;
  // FormData.getAll returns a fresh array for the client being saved.
  const changes = { services: fields.getAll('services'), day: fields.get('day') };
  let clientId = editClient;
  if (editClient) {
    if (clients.some(client => client.id === editClient)) {
      data.clientEdits = { ...data.clientEdits, [editClient]: changes };
    } else {
      data.addedClients = data.addedClients.map(client => client.id === editClient ? { ...client, ...changes } : client);
    }
  } else {
    for (const name of ['name', 'phone']) {
      if (fields.get(name).trim()) continue;
      form.elements[name].setCustomValidity(`Enter a ${name}.`);
      form.reportValidity();
      return;
    }
    if (convertOrder && data.addedClients.some(client => client.orderId === convertOrder)) {
      form.closest('dialog').close();
      renderDemo();
      return;
    }
    clientId = globalThis.crypto?.randomUUID?.() ?? String(Date.now()) + Math.random();
    data.addedClients = [...data.addedClients, {
      id: clientId,
      orderId: convertOrder,
      name: fields.get('name').trim(),
      city: fields.get('city'),
      phone: fields.get('phone').trim(),
      email: fields.get('email').trim(),
      plan: 'Active',
      ...changes,
    }];
  }
  saveDemoState(data);
  form.closest('dialog').close();
  renderDemo();
  const target = convertOrder
    ? `[data-order-id="${CSS.escape(convertOrder)}"] .badge`
    : `[data-edit-client="${CSS.escape(clientId)}"]`;
  demo.querySelector(target)?.focus();
}

function requestDetails(orders) {
  if (!orders.length) return '';
  return `<section class="card stack request-details"><h3>Submitted requests</h3>${statusList(orders)}</section>`;
}

const clientTabs = { overview: 'Overview', history: 'Service History', services: 'My Services', request: 'Request Service' };
const ownerTabs = { overview: 'Overview', clients: 'Clients', route: 'Weekly Route', queue: 'Order Queue' };

function renderDemo(moveFocus = false) {
  const [root, role, requested] = location.hash.slice(1).split('/');
  const inPortal = root === 'portal';
  marketing.hidden = inPortal;
  demo.hidden = !inPortal;
  if (!inPortal) {
    if (moveFocus) {
      const target = document.getElementById(root || 'home');
      target?.scrollIntoView();
    }
    return;
  }

  if (role !== 'client' && role !== 'owner') {
    demo.innerHTML = `<div class="section-heading"><p class="eyebrow">Atlas Pool Service</p><h1 id="demo-title" tabindex="-1">Demo portal</h1><p>Choose a sample login to explore the customer or owner experience. Requests stay in this browser.</p></div>
      <div class="actions"><a class="button primary" href="#portal/client">Enter as the Hendersons</a><a class="button secondary" href="#portal/owner">Enter as Brigham</a></div>`;
  } else {
    const owner = role === 'owner';
    const tabs = owner ? ownerTabs : clientTabs;
    const tab = Object.hasOwn(tabs, requested) ? requested : 'overview';
    const data = readDemoState();
    const { orders } = data;
    const state = serviceState(orders);
    const clientOrders = orders.filter(order => order.source === 'client');
    const roster = owner ? ownerRoster(data, state) : [];
    const stops = roster.filter(client => client.plan === 'Active');
    const converted = new Set(data.addedClients.map(client => client.orderId));
    const views = owner
      ? { overview: () => ownerOverview(orders, stops, converted), clients: () => ownerClients(roster), route: () => weeklyRoute(stops), queue: () => ownerQueue(orders, converted) }
      : {
          overview: () => clientOverview(clientOrders, state),
          history: serviceHistory,
          services: () => serviceControls(serviceState(clientOrders, true), clientOrders) + requestDetails(clientOrders.filter(order => order.change)),
          request: () => requestForm() + requestDetails(clientOrders.filter(order => !order.change)),
        };
    demo.innerHTML = `<div class="demo-header"><div><p class="eyebrow">${owner ? 'Owner dashboard' : 'Client portal'} · Sample data</p>
      <h1 id="demo-title" tabindex="-1">${owner ? 'Brigham Nelson' : 'The Hendersons'}</h1></div><a class="button secondary" href="#portal">Switch demo login</a></div>
      <nav class="demo-nav" aria-label="${owner ? 'Owner dashboard' : 'Client portal'}">
        ${Object.entries(tabs).map(([key, label]) => `<a class="button secondary" href="#portal/${role}/${key}"${key === tab ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
      </nav>
      <div class="demo-content" aria-label="${tabs[tab]}">${views[tab]()}</div>
      ${owner ? '<dialog class="card client-dialog" id="client-dialog" aria-labelledby="client-form-title"></dialog>' : ''}`;
  }

  if (moveFocus) {
    window.scrollTo(0, 0);
    demo.querySelector('#demo-title').focus({ preventScroll: true });
  }
}

function submitClient(kind, details, extra = {}) {
  const submittedOrderId = addOrder({ source: 'client', name: 'The Hendersons', kind, details, ...extra });
  renderDemo();
  demo.querySelector(`.request-details [data-request-id="${CSS.escape(submittedOrderId)}"]`)?.focus();
}

leadForm.addEventListener('submit', event => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(leadForm));
  addOrder({ ...fields, source: 'public', kind: 'Free water test' });
  leadForm.reset();
  leadForm.querySelector('.message').textContent = 'Thanks! Your free water test request was added to Brigham’s demo queue.';
});

demo.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  if (form.id === 'owner-client-form') {
    saveClient(form, data);
    return;
  }
  if (form.id === 'service-request') {
    const details = data.get('details').trim();
    if (!details) {
      form.elements.details.setCustomValidity('Enter a short description of your request.');
      form.reportValidity();
      return;
    }
    submitClient('Service request', details);
    return;
  }
  const change = form.dataset.change;
  const value = data.get('value');
  if (change === 'day') submitClient('Visit day change', `Preferred visit day: ${value}.`, { change, value });
  if (change === 'plan') submitClient('Plan change', `Requested plan status: ${value}.`, { change, value });
});

demo.addEventListener('input', event => {
  if (event.target.matches('[name=details], #owner-client-form [name=name], #owner-client-form [name=phone]')) event.target.setCustomValidity('');
});

demo.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.matches('[data-add-client], [data-convert-order], [data-edit-client]')) {
    openClientForm(button);
    return;
  }
  if (button.hasAttribute('data-close-client-form')) {
    button.closest('dialog').close();
    return;
  }
  const { addon, change, confirm } = button.dataset;
  if (addon) submitClient('Add-on change', `${change === 'add' ? 'Add' : 'Remove'} ${addon}.`, { change, value: addon });
  if (confirm) {
    const data = readDemoState();
    const order = data.orders.find(entry => entry.id === confirm);
    if (order?.status !== 'PENDING' || data.addedClients.some(client => client.orderId === confirm)) return;
    const edits = data.clientEdits.hendersons;
    if (order.source === 'client' && edits) {
      if (order.change === 'day') edits.day = order.value;
      if (order.change === 'add') edits.services = [...new Set([...edits.services, order.value])];
      if (order.change === 'remove') edits.services = edits.services.filter(service => service !== order.value);
    }
    data.orders = data.orders.map(entry => entry.id === confirm ? { ...entry, status: 'CONFIRMED' } : entry);
    saveDemoState(data);
    const item = button.closest('.queue-item');
    const status = item.querySelector('.queue-confirmation');
    item.querySelector('.badge').textContent = 'CONFIRMED';
    status.textContent = 'Request marked CONFIRMED.';
    status.focus({ preventScroll: true });
    button.remove();
  }
});

const range = document.querySelector('#comparison-range');
range.addEventListener('input', () => range.parentElement.style.setProperty('--position', `${range.value}%`));

document.addEventListener('click', event => {
  if (event.target.closest('.button, .phone') && !matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.(12);
});
window.addEventListener('hashchange', () => {
  renderDemo(true);
});
window.addEventListener('storage', event => {
  if ((event.key === storageKey || event.key === null) && !demo.hidden && !demo.querySelector('dialog[open]')) renderDemo();
});

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const heroPhoto = marketing.querySelector('.hero-photo');
let scrollFrame = 0;

function updateHeroPhoto() {
  scrollFrame = 0;
  if (motionPreference.matches || marketing.hidden) return;

  const frame = heroPhoto.parentElement.getBoundingClientRect();
  const scrolled = Math.min(frame.height, Math.max(0, -frame.top));
  const offset = scrolled * .1;
  heroPhoto.style.setProperty('--photo-offset', `${offset}px`);
}

function scheduleHeroPhoto() {
  if (!scrollFrame && !motionPreference.matches && !marketing.hidden) {
    scrollFrame = requestAnimationFrame(updateHeroPhoto);
  }
}

function syncMotionPreference() {
  if (motionPreference.matches) {
    cancelAnimationFrame(scrollFrame);
    scrollFrame = 0;
    heroPhoto.style.removeProperty('--photo-offset');
  } else {
    scheduleHeroPhoto();
  }
}

renderDemo(Boolean(location.hash.startsWith('#portal')));
syncMotionPreference();
motionPreference.addEventListener('change', syncMotionPreference);
window.addEventListener('scroll', scheduleHeroPhoto, { passive: true });
window.addEventListener('hashchange', scheduleHeroPhoto);
window.addEventListener('resize', scheduleHeroPhoto);

const viewportEffects = new IntersectionObserver(entries => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;

    viewportEffects.unobserve(target);
    if (!motionPreference.matches) target.classList.add('entered-view');
  }
}, { threshold: .18 });

marketing.querySelectorAll(':scope > section:not(.hero), :scope > .trust').forEach(section => {
  viewportEffects.observe(section);
});
viewportEffects.observe(range.parentElement);

function dismissSliderHint() {
  viewportEffects.unobserve(range.parentElement);
  range.parentElement.classList.remove('entered-view');
}

range.addEventListener('pointerdown', dismissSliderHint, { once: true });
range.addEventListener('focus', dismissSliderHint, { once: true });
