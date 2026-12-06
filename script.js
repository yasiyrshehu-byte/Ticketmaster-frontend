(function () {
  'use strict';

  const KEY = 'ticketwaves_state_v10';
  const FOR_YOU_PASSCODE = '2027$';
  const FOR_YOU_UNLOCKED_KEY = 'ticketwaves_for_you_unlocked';
  const LEGACY_KEYS = [
    'ticketwaves_state_v9',
    'ticketwaves_state_v8',
    'ticketwaves_state_v7',
    'ticketwaves_state_v6',
  ];
  const FALLBACK =
    'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&q=85';

  const defaultState = {
    country: 'US',
    tickets: [
      {
        id: 'demo',
        eventName: 'Your Event',
        artistName: 'Artist / Performer',
        venue: 'Your Venue',
        location: 'City, Country',
        date: '2026-12-12',
        time: '20:00',
        image: FALLBACK,
        mapQuery: 'Your Venue, City, Country',
        order: 'ORDER-000001',
        extraInfo: 'Mobile Ticket',
        tickets: [
          {
            id: 'seat-1',
            section: 'A1',
            row: '1',
            seat: '1',
            barcode: '000000000001',
          },
        ],
      },
    ],
    transfers: [],
    profile: { firstName: '', lastName: '', email: '' },
  };

  const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
  const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
  const flagFor = code =>
    String.fromCodePoint(...code.toUpperCase().split('').map(c => 127397 + c.charCodeAt(0)));
  const countries = countryCodes
    .map(code => [code, flagFor(code), regionNames.of(code) || code])
    .sort((a, b) => a[2].localeCompare(b[2]));

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }
  function uid(p) {
    return (
      p +
      '-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2, 8)
    );
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(
      /[&<>"']/g,
      c =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c]
    );
  }
  function el(id) {
    return document.getElementById(id);
  }
  function q(s) {
    return document.querySelector(s);
  }
  function qa(s) {
    return [...document.querySelectorAll(s)];
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }
  function readSaved() {
    const keys = [KEY, ...LEGACY_KEYS];
    for (const k of keys) {
      try {
        const v = JSON.parse(localStorage.getItem(k) || '');
        if (v && typeof v === 'object') {
          if (Array.isArray(v.tickets)) return normalize(v);
        }
      } catch (e) {}
    }
    return clone(defaultState);
  }
  function normalize(v) {
    const s = clone(defaultState);
    s.country = v.country || 'US';
    s.tickets = Array.isArray(v.tickets)
      ? v.tickets.map(t => ({
          id: t.id || uid('event'),
          eventName: t.eventName || 'Your Event',
          artistName: t.artistName || '',
          venue: t.venue || 'Your Venue',
          location: t.location || '',
          date: t.date || '',
          time: t.time || '',
          image: t.image || t.eventImage || FALLBACK,
          mapQuery: t.mapQuery || t.venue || '',
          order: t.order || t.orderNumber || 'ORDER-000001',
          extraInfo: t.extraInfo || 'Mobile Ticket',
          tickets: Array.isArray(t.tickets)
            ? t.tickets.map(x => ({
                id: x.id || uid('seat'),
                section: x.section || '',
                row: x.row || '',
                seat: x.seat || '',
                barcode: x.barcode || uid('code'),
              }))
            : [],
        }))
      : clone(defaultState.tickets);
    s.transfers = Array.isArray(v.transfers) ? v.transfers : [];
    s.profile = Object.assign(
      {},
      clone(defaultState.profile),
      v.profile || v.user || {}
    );
    return s;
  }
  let state = readSaved();

  function route() {
    const r = location.hash.replace(/^#/, '');
    return r || '/my-tickets';
  }
  function go(r) {
    location.hash = r;
  }
  function currentCountry() {
    return countries.find(c => c[0] === state.country) || countries[0];
  }
  function dateLabel(d, t) {
    if (!d) return '';
    const x = new Date(d + 'T12:00:00');
    if (Number.isNaN(x.getTime())) return d;
    const day = x
      .toLocaleDateString(undefined, { weekday: 'short' })
      .toUpperCase();
    const mon = x
      .toLocaleDateString(undefined, { month: 'short' })
      .toUpperCase();
    return (
      day +
      ' · ' +
      mon +
      ' ' +
      x.getDate() +
      ', ' +
      x.getFullYear() +
      (t ? ' • ' + timeLabel(t) : '')
    );
  }
  function timeLabel(t) {
    if (!t) return '';
    const [hh, mm] = String(t).split(':').concat('00').slice(0, 2);
    let h = Number(hh);
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + mm + ' ' + ap;
  }
  function img(url) {
    return url || FALLBACK;
  }
  function ticketGlyph() {
    return '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M3 11V4h7M22 4h7v7M29 21v7h-7M10 28H3v-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/><path d="M11 9v14M15 9v14M19 9v14M23 9v14" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  }
  function stackedTicketGlyph() {
    return '<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false"><path d="M9 4 28 1.5 33 27 14 30.5Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="miter"/><path d="m13 9 13-1.7M14 13l13-1.7M16 17l10-1.3" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square"/><path d="M4 9 23 6.5 28 32 9 34.5Z" fill="#242424" stroke="currentColor" stroke-width="2.1" stroke-linejoin="miter"/><path d="m9 15 12-1.6M10 19l12-1.6M11 23l12-1.6" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square"/></svg>';
  }

  function bottom(active) {
    const items = [
      ['/discover', '⌕', 'Discover'],
      ['/for-you', '♥', 'For You'],
      ['/my-tickets', '◇', 'My Tickets'],
      ['/sell', '$', 'Sell'],
      ['/account', '●', 'Account'],
    ];
    return (
      '<nav class="bottom-nav">' +
      items
        .map(
          i =>
            '<button class="nav-item ' +            (i[0] === active ? 'active' : '') +
            '" onclick="go(\'' +
            i[0] +
            '\')"><span class="nav-icon">' +
            i[1] +
            '</span><span class="nav-label">' +
            i[2] +
            '</span></button>'
        )
        .join('') +
      '</nav>'
    );
  }
  function countryButton() {
    const country = currentCountry();
    return '<button class="country-picker-trigger" onclick="openCountryPicker()" aria-label="Change country"><span class="country-flag">' +
      country[1] + '</span></button>';
  }
  function header(title, back = true) {
    const showCountry = title === 'Discover' || title === 'My Events';
    return (
      '<header class="header ' + (title === '' ? 'event-header' : '') + '"><div class="left">' +
      (back ? '<button class="back" onclick="history.back()">‹</button>' : '') +
      '</div><div class="title">' +
      esc(title) + (showCountry ? countryButton() : '') +
      '</div><div class="right">' +
      (title === 'My Events' ? '<button class="help" onclick="showHelp()">Help</button>' :
        title === 'Discover' ? countryButton() : '<button class="help" onclick="showHelp()">Help</button>') +
      '</div></header>'
    );
  }
  function openCountryPicker() {
    const m = el('modal');
    m.innerHTML = '<div class="sheet country-sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Choose your country</span><button class="close" onclick="closeModal()">Done</button></div><div class="country-search-wrap"><input id="countrySearch" class="input" placeholder="Search countries" autocomplete="off"></div><div class="country-list" id="countryList">' + countryRows('') + '</div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
    el('countrySearch').addEventListener('input', e => {
      el('countryList').innerHTML = countryRows(e.target.value);
    });
  }
  function countryRows(query) {
    const q = String(query || '').trim().toLowerCase();
    return countries.filter(c => !q || c[2].toLowerCase().includes(q) || c[0].toLowerCase() === q)
      .map(c => '<button class="country-option ' + (c[0] === state.country ? 'selected' : '') +
        '" onclick="selectCountry(\'' + c[0] + '\')"><span class="country-option-flag">' + c[1] +
        '</span><span>' + esc(c[2]) + '</span><span class="country-code">' + c[0] + '</span></button>').join('');
  }
  function selectCountry(code) {
    if (!countries.some(c => c[0] === code)) return;
    state.country = code;
    save();
    closeModal();
    main();
    toast('Country changed to ' + currentCountry()[2]);
  }
  function render(body, active) {
    el('app').innerHTML =
      '<div class="app"><div class="shell">' +
      body +
      '</div>' +
      bottom(active) +
      '</div>';
  }
  function showHelp() {
    alert('Need help? Use For You to edit your event and tickets.');
  }
  function toast(text) {
    const x = document.createElement('div');
    x.className = 'toast';
    x.textContent = text;
    document.body.appendChild(x);
    setTimeout(() => x.remove(), 2200);
  }

  function myTickets() {
    const upcoming = state.tickets.filter(
      t => new Date((t.date || '9999-12-31') + 'T23:59:59') >= new Date()
    );
    const past = state.tickets.filter(t => !upcoming.includes(t));
    return render(
      header('My Events', false) +
        '<div class="subnav"><button class="subtab active">UPCOMING (' +
        upcoming.length +
        ')</button><button class="subtab" onclick="showPast()">PAST (' +
        past.length +
        ')</button></div>' +
        '<div class="event-list">' +
        (upcoming.length
          ? upcoming.map(eventCard).join('')
          : '<div class="empty"><h2>No upcoming events</h2><p>Add one from For You.</p></div>') +
        '</div>',
      '/my-tickets'
    );
  }
  function showPast() {
    const past = state.tickets.filter(
      t => new Date((t.date || '1900-01-01') + 'T23:59:59') < new Date()
    );
    render(
      header('My Events', false) +
        '<div class="subnav"><button class="subtab" onclick="myTickets()">UPCOMING (' +
        state.tickets.filter(
          t => new Date((t.date || '9999-12-31') + 'T23:59:59') >= new Date()
        ).length +
        ')</button><button class="subtab active">PAST (' +
        past.length +
        ')</button></div>' +
        '<div class="event-list">' +
        (past.length
          ? past.map(eventCard).join('')
          : '<div class="empty"><h2>No past events</h2><p>Your past events will appear here.</p></div>') +
        '</div>',
      '/my-tickets'
    );
  }
  function eventCard(g) {
    return (
      '<article class="event-card">' +
      '<img src="' +
      esc(img(g.image)) +
      '" alt="">' +
      (new Date((g.date || '1900-01-01') + 'T23:59:59') < new Date() ? '<div class="badge">PAST EVENT</div>' : '') +
      '<div class="shade"></div>' +
      '<div class="event-copy">' +
      '<div class="event-date">' +
      esc(dateLabel(g.date, g.time)) +
      '</div>' +
      '<div class="event-title">' +
      esc(g.eventName) +
      '</div>' +
      '<div class="event-venue">' +
      esc(g.venue) +
      (g.location ? ' • ' + esc(g.location) : '') +
      '</div>' +
      '</div>' +
      '<button class="view-button" onclick="go(\'/event/' +
      encodeURIComponent(g.id) +
      '\')"><span class="small-icon">' +
      ticketGlyph() +
      '</span>View Tickets</button>' +
      '</article>'
    );
  }

  function eventPage(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) {
      go('/my-tickets');
      return;
    }
    const count = g.tickets.length;
    return render(
      header('', true) +
        '<main class="content">' +
        '<section class="hero">' +
        '<img src="' +
        esc(img(g.image)) +
        '" alt="">' +
        '<div class="hero-shade"></div>' +
        '<div class="hero-info">' +
        '<div class="hero-date-tab"><span>' +
        esc(dateLabel(g.date, g.time)) +
        '</span></div>' +
        '<div class="hero-main-content">' +
        '<div class="hero-name">' +
        esc(g.eventName) +
        '</div>' +
        '<div class="hero-meta">' +
        esc(g.venue) +
        (g.location ? ' • ' + esc(g.location) : '') +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="hero-count">' +
        stackedTicketGlyph() +
        ' x' +
        count +
        '</div>' +
        '</section>' +
        '<div class="ticket-action"><button onclick="viewTickets(\'' +
        encodeURIComponent(g.id) +
        '\')"><span class="ticket-scan-icon">' + ticketGlyph() + '</span><span>View Tickets</span></button></div>' +
        '<div class="event-tabs"><button class="event-tab active" onclick="document.querySelector(\'.order\').scrollIntoView({behavior:\'smooth\'})">Tickets</button><button class="event-tab" onclick="document.querySelector(\'.extras\').scrollIntoView({behavior:\'smooth\'})">Extras</button></div>' +
        '<section class="order">' +
        '<div class="order-head"><div><div class="order-num">Order #' +
        esc(g.order) +
        '</div><div class="order-sub">x' +
        count +
        ' Ticket' +
        (count === 1 ? '' : 's') +
        '</div></div><button class="dots" onclick="eventMenu(\'' +
        encodeURIComponent(g.id) +
        '\')">⋮</button></div>' +
        g.tickets.map((t, i) => ticketCard(g, t, i)).join('') +
        '<div class="more-options">MORE OPTIONS</div>' +
        '<div class="map"><iframe loading="lazy" title="Map" src="https://www.openstreetmap.org/export/embed.html?bbox=-79.43%2C43.63%2C-79.32%2C43.72&layer=mapnik"></iframe></div>' +
        '<div class="map-actions">' +
        '<button onclick="toast(\'Upgrade options\')">↥ Upgrade</button>' +
        '<button onclick="openTransfer(\'' +
        encodeURIComponent(g.id) +        '\')">↗ Transfer</button>' +
        '<button onclick="startSell(\'' +
        encodeURIComponent(g.id) +
        '\')">⟳ Sell</button>' +
        '</div>' +
        '<a class="directions" target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=' +
        encodeURIComponent(
          g.mapQuery || g.venue + ' ' + g.location || 'venue'
        ) +
        '">Get Directions</a>' +
        '</section>' +
        '<section class="extras">' +
        '<h2>EXTRAS</h2>' +
        '<div class="got-card">' +
        '<div class="got-visual"><img src="' +
        esc(img(g.image)) +
        '" alt=""><div class="got-word">YOU GOT<br>TICKETS!</div></div>' +
        '<div class="share"><h3>Post on Social Media</h3><p>Build hype for the event, and share that you got tickets with your friends and family.</p><button onclick="shareEvent(\'' +
        encodeURIComponent(g.id) +
        '\')">Share You’re Going ↗</button></div>' +
        '</div>' +
        '</section>' +
        '</main>',
      '/my-tickets'
    );
  }
  function ticketCard(g, t, i) {
    const p = state.transfers.find(
      x => x.eventId === g.id && x.ticketIndex === i && x.status === 'pending'
    );
    return (
      '<div class="ticket-card"><div class="ticket-head">' +
      esc(g.extraInfo || 'TICKET') +
      '</div>' +
      '<div class="seats"><div><div class="seat-label">SECTION</div><div class="seat-value">' +
      esc(t.section || '—') +
      '</div></div>' +
      '<div><div class="seat-label">ROW</div><div class="seat-value">' +
      esc(t.row || '—') +
      '</div></div>' +
      '<div><div class="seat-label">SEAT</div><div class="seat-value">' +
      esc(t.seat || '—') +
      '</div></div></div>' +
      (p
        ? '<div class="pending"><span>↗ Transfer Pending: ' +
          esc(p.firstName + ' ' + p.lastName) +
          '</span><button onclick="cancelTransfer(\'' +
          encodeURIComponent(g.id) +
          "'," +
          i +
          ')">Cancel</button></div>'
        : '') +
      '</div>'
    );
  }

  function viewTickets(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    const cards = g.tickets
      .map(
        (t, i) =>
          '<div class="entry-card"><div class="entry-blue">' +
          '<div class="entry-name">' +
          esc(g.eventName) +
          '</div>' +
          '<div class="entry-grid"><div><span>SEC</span><strong>' +
          esc(t.section || '—') +
          '</strong></div><div><span>ROW</span><strong>' +
          esc(t.row || '—') +
          '</strong></div><div><span>SEAT</span><strong>' +
          esc(t.seat || '—') +
          '</strong></div></div>' +
          '<div class="entry-venue">' +
          esc(g.venue) +
          (g.location ? ' • ' + esc(g.location) : '') +
          '</div>' +
          '</div><div class="barcode"></div><div class="barcode-number">' +
          esc(t.barcode || g.order || '') +
          '</div><button class="wallet" onclick="toast(\'Wallet action ready to connect\')">Add to Wallet</button><div class="qr-note">Entry code appears only in View Tickets.</div></div>'
      )
      .join('');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>' +
      g.tickets.length +
      ' Ticket' +
      (g.tickets.length === 1 ? '' : 's') +
      '</span><button class="close" onclick="closeModal()">Done</button></div><div class="entry-wrap">' +
      cards +
      '</div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    const m = el('modal');
    m.className = 'modal';
    m.innerHTML = '';
    m.setAttribute('aria-hidden', 'true');
  }
  function eventMenu(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Event Options</span><button class="close" onclick="closeModal()">Close</button></div><div class="sheet-body"><button class="primary" onclick="editEvent(\'' +
      encodeURIComponent(g.id) +
      '\');closeModal()">Edit Event</button><button class="secondary" onclick="deleteEvent(\'' +
      encodeURIComponent(g.id) +
      '\')">Delete Event</button></div></div>';
    m.classList.add('show');
  }
  function deleteEvent(id) {
    const d = decodeURIComponent(id);
    if (!confirm('Delete this event?')) return;
    state.tickets = state.tickets.filter(t => t.id !== d);
    save();
    closeModal();
    go('/my-tickets');
  }
  function shareEvent(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const text = 'I got tickets for ' + g.eventName + '!';
    if (navigator.share) {
      navigator.share({ title: g.eventName, text }).catch(() => {});
    } else {
      navigator.clipboard
        ?.writeText(text)
        .then(() => toast('Share text copied'));
    }
  }

  function openTransfer(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    const options = g.tickets
      .map(
        (t, i) =>
          '<option value="' +
          i +
          '">Ticket ' +
          (i + 1) +
          ' — Section ' +
          esc(t.section || '—') +
          ' / Row ' +
          esc(t.row || '—') +
          ' / Seat ' +
          esc(t.seat || '—') +
          '</option>'
      )
      .join('');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>TRANSFER TICKETS</span><button class="close" onclick="closeModal()">Done</button></div>' +
      '<div class="sheet-body"><div class="transfer-row"><label>SELECT TICKET</label><select id="trTicket" class="select">' +
      options +
      '</select></div>' +
      '<div class="transfer-row"><label>FIRST NAME*</label><input id="trFirst" class="input" placeholder="Enter First Name"></div>' +
      '<div class="transfer-row"><label>LAST NAME*</label><input id="trLast" class="input" placeholder="Enter Last Name"></div>' +
      '<div class="transfer-row"><label>EMAIL*</label><input id="trEmail" class="input" type="email" placeholder="Enter Email Address"></div>' +
      '<div class="transfer-row"><label>NOTE</label><textarea id="trNote" class="textarea" placeholder="Add a note"></textarea></div></div>' +
      '<div class="transfer-actions"><button class="back-btn" onclick="closeModal()">Back</button><button id="forwardBtn" class="forward-btn" onclick="submitTransfer(\'' +
      encodeURIComponent(g.id) +
      '\')">Forward Ticket</button></div></div>';
    m.classList.add('show');
    ['trFirst', 'trLast', 'trEmail'].forEach(x =>
      el(x).addEventListener('input', transferReady)
    );
    transferReady();
  }
  function transferReady() {
    const ok =
      el('trFirst')?.value.trim() &&
      el('trLast')?.value.trim() &&
      el('trEmail')?.value.trim();
    el('forwardBtn')?.classList.toggle('ready', !!ok);
  }
  function submitTransfer(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const first = el('trFirst')?.value.trim(),
      last = el('trLast')?.value.trim(),
      email = el('trEmail')?.value.trim(),
      idx = Number(el('trTicket')?.value || 0);
    if (!first || !last || !email) {
      toast('Complete the required fields');
      return;
    }
    state.transfers = state.transfers.filter(
      x =>
        !(x.eventId === g.id && x.ticketIndex === idx && x.status === 'pending')
    );
    state.transfers.push({
      id: uid('transfer'),
      eventId: g.id,
      ticketId: g.tickets[idx]?.id || '',
      ticketIndex: idx,
      firstName: first,
      lastName: last,      email,
      note: el('trNote')?.value || '',
      status: 'pending',
    });
    save();
    closeModal();
    go('/event/' + encodeURIComponent(g.id));
    toast('Transfer Pending');
  }
  function cancelTransfer(id, i) {
    const d = decodeURIComponent(id);
    state.transfers = state.transfers.filter(
      x => !(x.eventId === d && x.ticketIndex === i && x.status === 'pending')
    );
    save();
    eventPage(d);
  }
  function startSell(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    toast('Sell flow ready for connection');
  }

  function discover() {
    render(
      '<div class="discover-page">' +
        '<header class="discover-top"><div class="discover-brand">ticketmaster</div>' + countryButton() + '</header>' +
        '<div class="discover-filters"><button class="filter-choice" onclick="toast(\'Choose a location\')"><span class="filter-symbol">♧</span><span><small>LOCATION</small><strong>Los Angeles, CA</strong></span><b>×</b></button>' +
        '<button class="filter-choice date-choice" onclick="toast(\'Date filters\')"><span class="filter-symbol">▦</span><span><small>DATES</small><strong>All Dates</strong></span><b>›</b></button></div>' +
        '<div class="discover-search"><label>SEARCH</label><div><input class="search" id="discoverSearch" placeholder="Artist, Event or Venue"><span>⌕</span></div></div>' +
        '<div class="category-strip"><button>Concerts</button><button>Sports</button><button>Arts, Theater & Comedy</button><button>Family</button></div>' +
        '<main class="discover-feed">' +
          '<section class="feature-event"><img src="https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1200&q=85" alt="Live concert"><div class="feature-copy"><small>BE THERE FOR THE FINAL BIG TEN CHAMPIONS...</small><h1>UCLA vs Indiana</h1></div></section>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=500&q=85" alt="Rock concert"><div><small>ROCK</small><strong>U2</strong></div></div>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1580748141549-71748dbe0f2b?w=500&q=85" alt="Hockey"><div><small>HOCKEY</small><strong>Anaheim Ducks</strong></div></div>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&q=85" alt="Live event"><div><small>MAKE IT UNFORGETTABLE — GO VIP</small><strong>Cavetown</strong></div></div>' +
          '<section class="feed-section"><h2>RECENTLY VIEWED</h2><button class="recent-pill" onclick="toast(\'Recently viewed events\')">●　BTS　　×</button></section>' +
          '<section class="feed-section"><h2>POPULAR NEAR YOU <a href="#/discover">See All</a></h2><img class="wide-promo" src="https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1000&q=85" alt="Concert audience"><small>POP</small><strong>U2</strong></section>' +
          '<section class="feed-section"><h2>SPORTS <a href="#/discover">See All</a></h2><div class="blue-promo">LOS ANGELES<br><b>CHARGERS</b></div><strong>Los Angeles Chargers</strong></section>' +
          '<section class="feed-section"><h2>ARTS, THEATER & COMEDY <a href="#/discover">See All</a></h2><div class="dark-promo">LIVE ON STAGE</div></section>' +
          '<section class="feed-section"><h2>DISCOVER MORE</h2><p>Find live music, sports, theater and unforgettable experiences.</p></section>' +
        '</main></div>',
      '/discover'
    );
    const box = el('discoverSearch');
    if (box) box.addEventListener('keydown', event => {
      if (event.key === 'Enter') toast('Searching events');
    });
  }
  function forYou(editId) {
    if (sessionStorage.getItem(FOR_YOU_UNLOCKED_KEY) !== 'true') {
      render(
        header('For You', true) +
          '<main class="content"><section class="for-you-lock">' +
          '<div class="for-you-lock-mark">🔒</div>' +
          '<h1>For You</h1><p>Enter your passcode to continue.</p>' +
          '<form class="for-you-lock-form" onsubmit="unlockForYou(event)">' +
          '<label for="forYouPasscode">Passcode</label>' +
          '<input id="forYouPasscode" class="input" type="password" inputmode="text" autocomplete="current-password" placeholder="Enter passcode" required>' +
          '<button class="primary" type="submit">Continue</button>' +
          '</form></section></main>',
        '/for-you'
      );
      return;
    }
    const editing = editId
      ? state.tickets.find(t => t.id === decodeURIComponent(editId))
      : null;
    let g = editing || {
      eventName: '',
      artistName: '',
      venue: '',
      location: '',
      date: '',
      time: '',
      image: '',
      mapQuery: '',
      order: '',
      extraInfo: 'Mobile Ticket',
      tickets: [
        { id: uid('seat'), section: '', row: '', seat: '', barcode: '' },
      ],
    };
    render(
      header(editing ? 'Edit Event' : 'For You', true) +
        '<form class="form" onsubmit="saveEvent(event,\'' +
        (editing ? encodeURIComponent(editing.id) : '') +
        '\')">' +
        '<div class="field"><label>Event Name</label><input id="fName" class="input" required value="' +
        esc(g.eventName) +
        '"></div>' +
        '<div class="field"><label>Artist / Performer</label><input id="fArtist" class="input" value="' +
        esc(g.artistName) +
        '"></div>' +
        '<div class="field"><label>Venue</label><input id="fVenue" class="input" value="' +
        esc(g.venue) +
        '"></div>' +
        '<div class="field"><label>Location</label><input id="fLocation" class="input" value="' +
        esc(g.location) +
        '"></div>' +
        '<div class="field"><label>Date</label><input id="fDate" class="input" type="date" value="' +
        esc(g.date) +
        '"></div>' +
        '<div class="field"><label>Time</label><input id="fTime" class="input" type="time" value="' +
        esc(g.time) +
        '"></div>' +
        '<div class="field"><label>Map Search</label><input id="fMap" class="input" value="' +
        esc(g.mapQuery) +
        '" placeholder="Venue, city, country"></div>' +
        '<div class="field"><label>Order Number</label><input id="fOrder" class="input" value="' +
        esc(g.order) +
        '"></div>' +
        '<div class="field"><label>Ticket Label</label><input id="fExtra" class="input" value="' +
        esc(g.extraInfo) +
        '"></div>' +
        '<div class="field"><label>Event Image</label><input id="fImageFile" class="file-input" type="file" accept="image/*" onchange="previewImage(event)"><input id="fImage" class="input" placeholder="Or paste image URL" value="' +
        (g.image && g.image.startsWith('data:') ? '' : esc(g.image)) +
        '"><div id="imagePreview"></div></div>' +
        '<div class="field"><label>Tickets / Seats</label><div id="seatEditors">' +
        g.tickets.map(seatEditor).join('') +
        '</div><button type="button" class="secondary" onclick="addSeat()">+ Add Another Ticket</button></div>' +
        '<button class="primary" type="submit">' +
        (editing ? 'Save Changes' : 'Add Event / Tickets') +
        '</button>' +
        (editing
          ? '<button type="button" class="secondary" onclick="deleteEventFromForm(\'' +
            encodeURIComponent(editing.id) +
            '\')">Delete Event</button>'
          : '') +
        '</form>',
      '/for-you'
    );
  }
  function unlockForYou(event) {
    event.preventDefault();
    const entered = el('forYouPasscode')?.value || '';
    if (entered === FOR_YOU_PASSCODE) {
      sessionStorage.setItem(FOR_YOU_UNLOCKED_KEY, 'true');
      main();
    } else {
      toast('Incorrect passcode');
      el('forYouPasscode')?.select();
    }
  }
  function seatEditor(t) {
    return (
      '<div class="seat-editor" data-seat="' +
      esc(t.id) +
      '"><button type="button" class="remove" onclick="this.parentElement.remove()">Remove</button>' +
      '<div class="field"><label>Section</label><input class="input sec" value="' +
      esc(t.section) +
      '"></div>' +
      '<div class="field"><label>Row</label><input class="input row" value="' +
      esc(t.row) +
      '"></div>' +
      '<div class="field"><label>Seat</label><input class="input seat" value="' +
      esc(t.seat) +
      '"></div>' +
      '<div class="field"><label>Barcode / Entry Code</label><input class="input code" value="' +
      esc(t.barcode) +
      '"></div></div>'
    );
  }
  function addSeat() {
    const w = el('seatEditors');
    if (w)
      w.insertAdjacentHTML(
        'beforeend',
        seatEditor({
          id: uid('seat'),
          section: '',
          row: '',
          seat: '',
          barcode: '',
        })
      );
  }
  function previewImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const p = el('imagePreview');
      if (p)
        p.innerHTML =
          '<img src="' +
          reader.result +
          '" style="width:100%;height:150px;object-fit:cover;border-radius:8px;margin-top:8px">';
      window.__pickedImage = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function saveEvent(e, id) {
    e.preventDefault();
    const seats = qa('.seat-editor').map(x => ({
      id: x.dataset.seat || uid('seat'),
      section: x.querySelector('.sec')?.value.trim() || '',
      row: x.querySelector('.row')?.value.trim() || '',
      seat: x.querySelector('.seat')?.value.trim() || '',
      barcode: x.querySelector('.code')?.value.trim() || '',
    }));
    let image = window.__pickedImage || el('fImage')?.value.trim() || '';
    const data = {
      eventName: el('fName').value.trim(),
      artistName: el('fArtist').value.trim(),
      venue: el('fVenue').value.trim(),
      location: el('fLocation').value.trim(),
      date: el('fDate').value,
      time: el('fTime').value,
      mapQuery: el('fMap').value.trim(),
      order: el('fOrder').value.trim() || 'ORDER-000001',
      extraInfo: el('fExtra').value.trim() || 'Mobile Ticket',
      image: image || FALLBACK,
      tickets: seats.length
        ? seats
        : [
            {
              id: uid('seat'),
              section: '',
              row: '',
              seat: '',
              barcode: uid('code'),
            },
          ],
    };
    if (id) {      const d = decodeURIComponent(id),
        i = state.tickets.findIndex(x => x.id === d);
      if (i >= 0) state.tickets[i] = Object.assign({ id: d }, data);
    } else state.tickets.push(Object.assign({ id: uid('event') }, data));
    window.__pickedImage = null;
    save();
    go('/my-tickets');
  }
  function editEvent(id) {
    go('/for-you/edit/' + id);
  }
  function deleteEventFromForm(id) {
    if (confirm('Delete this event?')) deleteEvent(id);
  }
  function account() {
    const name = [state.profile.firstName, state.profile.lastName].filter(Boolean).join(' ') || 'Your Account';
    const email = state.profile.email || 'Add your email address';
    render(
      '<header class="account-top"><div class="account-heading">Account</div><div class="account-profile"><h1>' +
        esc(name) + '</h1><p>' + esc(email) + '</p></div></header>' +
      '<main class="account-content">' +
        '<section class="account-section"><h2>Notifications</h2>' +
          '<button class="account-row" onclick="toast(\'You have no new notifications\')"><span class="row-icon">✉</span><span>My Notifications</span><i class="notification-count">1</i><b>›</b></button>' +
          '<div class="account-row"><span class="row-icon">♧</span><span>Receive Notifications?</span><label class="switch"><input type="checkbox" checked><span></span></label></div>' +
        '</section>' +
        '<section class="account-section"><h2>Location Settings</h2>' +
          '<button class="account-row" onclick="editLocation()"><span class="row-icon">♧</span><span>My Location</span><em>Los Angeles, CA</em><b class="edit-mark">♢</b></button>' +
          '<button class="account-row" onclick="openCountryPicker()"><span class="row-icon country-mini">' + currentCountry()[1] + '</span><span>My Country</span><em>' + esc(currentCountry()[2]) + '</em><b class="edit-mark">♢</b></button>' +
          '<div class="account-row"><span class="row-icon">➤</span><span>Location Based Content</span><label class="switch"><input type="checkbox"><span></span></label></div>' +
        '</section>' +
        '<section class="account-section"><h2>Preferences</h2>' +
          '<button class="account-row" onclick="toast(\'Your favorites will appear here\')"><span class="row-icon">♡</span><span>My Favorites</span><b>›</b></button>' +
          '<button class="account-row" onclick="editProfile()"><span class="row-icon">♢</span><span>Edit Details</span><b>›</b></button>' +
          '<button class="account-row" onclick="toast(\'Security settings\')"><span class="row-icon">☑</span><span>Security</span><b>›</b></button>' +
        '</section>' +
      '</main>',
      '/account'
    );
  }
  function editLocation() {
    const value = prompt('Enter your city and region', 'Los Angeles, CA');
    if (value && value.trim()) {
      const row = document.querySelector('.account-section:nth-of-type(2) .account-row');
      if (row) row.querySelector('em').textContent = value.trim();
    }
  }
  function editProfile() {
    const m = el('modal');
    m.innerHTML = '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Edit Details</span><button class="close" onclick="closeModal()">Done</button></div><div class="sheet-body"><div class="field"><label>First Name</label><input class="input" id="pFirst" value="' + esc(state.profile.firstName) + '"></div><div class="field"><label>Last Name</label><input class="input" id="pLast" value="' + esc(state.profile.lastName) + '"></div><div class="field"><label>Email</label><input class="input" id="pEmail" type="email" value="' + esc(state.profile.email) + '"></div><button class="primary" onclick="saveProfile()">Save Details</button></div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }
  function saveProfile() {
    state.profile.firstName = el('pFirst').value.trim();
    state.profile.lastName = el('pLast').value.trim();
    state.profile.email = el('pEmail').value.trim();
    save();
    closeModal();
    account();
    toast('Profile saved');
  }
  function sellPage() {
    render(
      header('Sell', false) +
        '<main class="content"><div class="section"><h1>Sell Tickets</h1><p>Choose an event from My Events to continue a sale.</p></div></main>',
      '/sell'
    );
  }

  function main() {
    const r = route();
    if (r === '/discover') return discover();
    if (r === '/for-you') return forYou();
    if (r === '/account') return account();
    if (r === '/sell') return sellPage();
    if (r.startsWith('/for-you/edit/'))
      return forYou(r.slice('/for-you/edit/'.length));
    if (r.startsWith('/event/')) return eventPage(r.slice('/event/'.length));
    return myTickets();
  }

  window.openCountryPicker = openCountryPicker;
  window.selectCountry = selectCountry;
  window.editLocation = editLocation;
  window.editProfile = editProfile;
  window.go = go;
  window.myTickets = myTickets;
  window.showPast = showPast;
  window.viewTickets = viewTickets;
  window.closeModal = closeModal;
  window.eventMenu = eventMenu;
  window.deleteEvent = deleteEvent;
  window.shareEvent = shareEvent;
  window.openTransfer = openTransfer;
  window.transferReady = transferReady;
  window.submitTransfer = submitTransfer;
  window.cancelTransfer = cancelTransfer;
  window.startSell = startSell;
  window.discover = discover;
  window.forYou = forYou;
  window.addSeat = addSeat;
  window.previewImage = previewImage;
  window.saveEvent = saveEvent;
  window.editEvent = editEvent;
  window.deleteEventFromForm = deleteEventFromForm;
  window.unlockForYou = unlockForYou;
  window.account = account;
  window.saveProfile = saveProfile;
  window.sellPage = sellPage;
  window.showHelp = showHelp;

  window.addEventListener('hashchange', main);
  document.addEventListener('DOMContentLoaded', main);
  main();
  save();
})();
;
  const FOR_YOU_UNLOCKED_KEY = 'ticketwaves_for_you_unlocked';
  const LEGACY_KEYS = [
    'ticketwaves_state_v9',
    'ticketwaves_state_v8',
    'ticketwaves_state_v7',
    'ticketwaves_state_v6',
  ];
  const FALLBACK =
    'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&q=85';

  const defaultState = {
    country: 'US',
    tickets: [
      {
        id: 'demo',
        eventName: 'Your Event',
        artistName: 'Artist / Performer',
        venue: 'Your Venue',
        location: 'City, Country',
        date: '2026-12-12',
        time: '20:00',
        image: FALLBACK,
        mapQuery: 'Your Venue, City, Country',
        order: 'ORDER-000001',
        extraInfo: 'Mobile Ticket',
        tickets: [
          {
            id: 'seat-1',
            section: 'A1',
            row: '1',
            seat: '1',
            barcode: '000000000001',
          },
        ],
      },
    ],
    transfers: [],
    profile: { firstName: '', lastName: '', email: '' },
  };

  const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
  const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
  const flagFor = code =>
    String.fromCodePoint(...code.toUpperCase().split('').map(c => 127397 + c.charCodeAt(0)));
  const countries = countryCodes
    .map(code => [code, flagFor(code), regionNames.of(code) || code])
    .sort((a, b) => a[2].localeCompare(b[2]));

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }
  function uid(p) {
    return (
      p +
      '-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2, 8)
    );
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(
      /[&<>"']/g,
      c =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c]
    );
  }
  function el(id) {
    return document.getElementById(id);
  }
  function q(s) {
    return document.querySelector(s);
  }
  function qa(s) {
    return [...document.querySelectorAll(s)];
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }
  function readSaved() {
    const keys = [KEY, ...LEGACY_KEYS];
    for (const k of keys) {
      try {
        const v = JSON.parse(localStorage.getItem(k) || '');
        if (v && typeof v === 'object') {
          if (Array.isArray(v.tickets)) return normalize(v);
        }
      } catch (e) {}
    }
    return clone(defaultState);
  }
  function normalize(v) {
    const s = clone(defaultState);
    s.country = v.country || 'US';
    s.tickets = Array.isArray(v.tickets)
      ? v.tickets.map(t => ({
          id: t.id || uid('event'),
          eventName: t.eventName || 'Your Event',
          artistName: t.artistName || '',
          venue: t.venue || 'Your Venue',
          location: t.location || '',
          date: t.date || '',
          time: t.time || '',
          image: t.image || t.eventImage || FALLBACK,
          mapQuery: t.mapQuery || t.venue || '',
          order: t.order || t.orderNumber || 'ORDER-000001',
          extraInfo: t.extraInfo || 'Mobile Ticket',
          tickets: Array.isArray(t.tickets)
            ? t.tickets.map(x => ({
                id: x.id || uid('seat'),
                section: x.section || '',
                row: x.row || '',
                seat: x.seat || '',
                barcode: x.barcode || uid('code'),
              }))
            : [],
        }))
      : clone(defaultState.tickets);
    s.transfers = Array.isArray(v.transfers) ? v.transfers : [];
    s.profile = Object.assign(
      {},
      clone(defaultState.profile),
      v.profile || v.user || {}
    );
    return s;
  }
  let state = readSaved();

  function route() {
    const r = location.hash.replace(/^#/, '');
    return r || '/my-tickets';
  }
  function go(r) {
    location.hash = r;
  }
  function currentCountry() {
    return countries.find(c => c[0] === state.country) || countries[0];
  }
  function dateLabel(d, t) {
    if (!d) return '';
    const x = new Date(d + 'T12:00:00');
    if (Number.isNaN(x.getTime())) return d;
    const day = x
      .toLocaleDateString(undefined, { weekday: 'short' })
      .toUpperCase();
    const mon = x
      .toLocaleDateString(undefined, { month: 'short' })
      .toUpperCase();
    return (
      day +
      ' · ' +
      mon +
      ' ' +
      x.getDate() +
      ', ' +
      x.getFullYear() +
      (t ? ' • ' + timeLabel(t) : '')
    );
  }
  function timeLabel(t) {
    if (!t) return '';
    const [hh, mm] = String(t).split(':').concat('00').slice(0, 2);
    let h = Number(hh);
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + mm + ' ' + ap;
  }
  function img(url) {
    return url || FALLBACK;
  }
  function ticketGlyph() {
    return '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M3 11V4h7M22 4h7v7M29 21v7h-7M10 28H3v-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/><path d="M11 9v14M15 9v14M19 9v14M23 9v14" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  }
  function stackedTicketGlyph() {
    return '<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false"><path d="M9 4 28 1.5 33 27 14 30.5Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="miter"/><path d="m13 9 13-1.7M14 13l13-1.7M16 17l10-1.3" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square"/><path d="M4 9 23 6.5 28 32 9 34.5Z" fill="#242424" stroke="currentColor" stroke-width="2.1" stroke-linejoin="miter"/><path d="m9 15 12-1.6M10 19l12-1.6M11 23l12-1.6" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square"/></svg>';
  }

  function bottom(active) {
    const items = [
      ['/discover', '⌕', 'Discover'],
      ['/for-you', '♥', 'For You'],
      ['/my-tickets', '◇', 'My Tickets'],
      ['/sell', '$', 'Sell'],
      ['/account', '●', 'Account'],
    ];
    return (
      '<nav class="bottom-nav">' +
      items
        .map(
          i =>
            '<button class="nav-item ' +            (i[0] === active ? 'active' : '') +
            '" onclick="go(\'' +
            i[0] +
            '\')"><span class="nav-icon">' +
            i[1] +
            '</span><span class="nav-label">' +
            i[2] +
            '</span></button>'
        )
        .join('') +
      '</nav>'
    );
  }
  function countryButton() {
    const country = currentCountry();
    return '<button class="country-picker-trigger" onclick="openCountryPicker()" aria-label="Change country"><span class="country-flag">' +
      country[1] + '</span></button>';
  }
  function header(title, back = true) {
    const showCountry = title === 'Discover' || title === 'My Events';
    return (
      '<header class="header ' + (title === '' ? 'event-header' : '') + '"><div class="left">' +
      (back ? '<button class="back" onclick="history.back()">‹</button>' : '') +
      '</div><div class="title">' +
      esc(title) + (showCountry ? countryButton() : '') +
      '</div><div class="right">' +
      (title === 'My Events' ? '<button class="help" onclick="showHelp()">Help</button>' :
        title === 'Discover' ? countryButton() : '<button class="help" onclick="showHelp()">Help</button>') +
      '</div></header>'
    );
  }
  function openCountryPicker() {
    const m = el('modal');
    m.innerHTML = '<div class="sheet country-sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Choose your country</span><button class="close" onclick="closeModal()">Done</button></div><div class="country-search-wrap"><input id="countrySearch" class="input" placeholder="Search countries" autocomplete="off"></div><div class="country-list" id="countryList">' + countryRows('') + '</div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
    el('countrySearch').addEventListener('input', e => {
      el('countryList').innerHTML = countryRows(e.target.value);
    });
  }
  function countryRows(query) {
    const q = String(query || '').trim().toLowerCase();
    return countries.filter(c => !q || c[2].toLowerCase().includes(q) || c[0].toLowerCase() === q)
      .map(c => '<button class="country-option ' + (c[0] === state.country ? 'selected' : '') +
        '" onclick="selectCountry(\'' + c[0] + '\')"><span class="country-option-flag">' + c[1] +
        '</span><span>' + esc(c[2]) + '</span><span class="country-code">' + c[0] + '</span></button>').join('');
  }
  function selectCountry(code) {
    if (!countries.some(c => c[0] === code)) return;
    state.country = code;
    save();
    closeModal();
    main();
    toast('Country changed to ' + currentCountry()[2]);
  }
  function render(body, active) {
    el('app').innerHTML =
      '<div class="app"><div class="shell">' +
      body +
      '</div>' +
      bottom(active) +
      '</div>';
  }
  function showHelp() {
    alert('Need help? Use For You to edit your event and tickets.');
  }
  function toast(text) {
    const x = document.createElement('div');
    x.className = 'toast';
    x.textContent = text;
    document.body.appendChild(x);
    setTimeout(() => x.remove(), 2200);
  }

  function myTickets() {
    const upcoming = state.tickets.filter(
      t => new Date((t.date || '9999-12-31') + 'T23:59:59') >= new Date()
    );
    const past = state.tickets.filter(t => !upcoming.includes(t));
    return render(
      header('My Events', false) +
        '<div class="subnav"><button class="subtab active">UPCOMING (' +
        upcoming.length +
        ')</button><button class="subtab" onclick="showPast()">PAST (' +
        past.length +
        ')</button></div>' +
        '<div class="event-list">' +
        (upcoming.length
          ? upcoming.map(eventCard).join('')
          : '<div class="empty"><h2>No upcoming events</h2><p>Add one from For You.</p></div>') +
        '</div>',
      '/my-tickets'
    );
  }
  function showPast() {
    const past = state.tickets.filter(
      t => new Date((t.date || '1900-01-01') + 'T23:59:59') < new Date()
    );
    render(
      header('My Events', false) +
        '<div class="subnav"><button class="subtab" onclick="myTickets()">UPCOMING (' +
        state.tickets.filter(
          t => new Date((t.date || '9999-12-31') + 'T23:59:59') >= new Date()
        ).length +
        ')</button><button class="subtab active">PAST (' +
        past.length +
        ')</button></div>' +
        '<div class="event-list">' +
        (past.length
          ? past.map(eventCard).join('')
          : '<div class="empty"><h2>No past events</h2><p>Your past events will appear here.</p></div>') +
        '</div>',
      '/my-tickets'
    );
  }
  function eventCard(g) {
    return (
      '<article class="event-card">' +
      '<img src="' +
      esc(img(g.image)) +
      '" alt="">' +
      (new Date((g.date || '1900-01-01') + 'T23:59:59') < new Date() ? '<div class="badge">PAST EVENT</div>' : '') +
      '<div class="shade"></div>' +
      '<div class="event-copy">' +
      '<div class="event-date">' +
      esc(dateLabel(g.date, g.time)) +
      '</div>' +
      '<div class="event-title">' +
      esc(g.eventName) +
      '</div>' +
      '<div class="event-venue">' +
      esc(g.venue) +
      (g.location ? ' • ' + esc(g.location) : '') +
      '</div>' +
      '</div>' +
      '<button class="view-button" onclick="go(\'/event/' +
      encodeURIComponent(g.id) +
      '\')"><span class="small-icon">' +
      ticketGlyph() +
      '</span>View Tickets</button>' +
      '</article>'
    );
  }

  function eventPage(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) {
      go('/my-tickets');
      return;
    }
    const count = g.tickets.length;
    return render(
      header('', true) +
        '<main class="content">' +
        '<section class="hero">' +
        '<img src="' +
        esc(img(g.image)) +
        '" alt="">' +
        '<div class="hero-shade"></div>' +
        '<div class="hero-info">' +
        '<div class="hero-date-tab"><span>' +
        esc(dateLabel(g.date, g.time)) +
        '</span></div>' +
        '<div class="hero-main-content">' +
        '<div class="hero-name">' +
        esc(g.eventName) +
        '</div>' +
        '<div class="hero-meta">' +
        esc(g.venue) +
        (g.location ? ' • ' + esc(g.location) : '') +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="hero-count">' +
        stackedTicketGlyph() +
        ' x' +
        count +
        '</div>' +
        '</section>' +
        '<div class="ticket-action"><button onclick="viewTickets(\'' +
        encodeURIComponent(g.id) +
        '\')"><span class="ticket-scan-icon">' + ticketGlyph() + '</span><span>View Tickets</span></button></div>' +
        '<div class="event-tabs"><button class="event-tab active" onclick="document.querySelector(\'.order\').scrollIntoView({behavior:\'smooth\'})">Tickets</button><button class="event-tab" onclick="document.querySelector(\'.extras\').scrollIntoView({behavior:\'smooth\'})">Extras</button></div>' +
        '<section class="order">' +
        '<div class="order-head"><div><div class="order-num">Order #' +
        esc(g.order) +
        '</div><div class="order-sub">x' +
        count +
        ' Ticket' +
        (count === 1 ? '' : 's') +
        '</div></div><button class="dots" onclick="eventMenu(\'' +
        encodeURIComponent(g.id) +
        '\')">⋮</button></div>' +
        g.tickets.map((t, i) => ticketCard(g, t, i)).join('') +
        '<div class="more-options">MORE OPTIONS</div>' +
        '<div class="map"><iframe loading="lazy" title="Map" src="https://www.openstreetmap.org/export/embed.html?bbox=-79.43%2C43.63%2C-79.32%2C43.72&layer=mapnik"></iframe></div>' +
        '<div class="map-actions">' +
        '<button onclick="toast(\'Upgrade options\')">↥ Upgrade</button>' +
        '<button onclick="openTransfer(\'' +
        encodeURIComponent(g.id) +        '\')">↗ Transfer</button>' +
        '<button onclick="startSell(\'' +
        encodeURIComponent(g.id) +
        '\')">⟳ Sell</button>' +
        '</div>' +
        '<a class="directions" target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=' +
        encodeURIComponent(
          g.mapQuery || g.venue + ' ' + g.location || 'venue'
        ) +
        '">Get Directions</a>' +
        '</section>' +
        '<section class="extras">' +
        '<h2>EXTRAS</h2>' +
        '<div class="got-card">' +
        '<div class="got-visual"><img src="' +
        esc(img(g.image)) +
        '" alt=""><div class="got-word">YOU GOT<br>TICKETS!</div></div>' +
        '<div class="share"><h3>Post on Social Media</h3><p>Build hype for the event, and share that you got tickets with your friends and family.</p><button onclick="shareEvent(\'' +
        encodeURIComponent(g.id) +
        '\')">Share You’re Going ↗</button></div>' +
        '</div>' +
        '</section>' +
        '</main>',
      '/my-tickets'
    );
  }
  function ticketCard(g, t, i) {
    const p = state.transfers.find(
      x => x.eventId === g.id && x.ticketIndex === i && x.status === 'pending'
    );
    return (
      '<div class="ticket-card"><div class="ticket-head">' +
      esc(g.extraInfo || 'TICKET') +
      '</div>' +
      '<div class="seats"><div><div class="seat-label">SECTION</div><div class="seat-value">' +
      esc(t.section || '—') +
      '</div></div>' +
      '<div><div class="seat-label">ROW</div><div class="seat-value">' +
      esc(t.row || '—') +
      '</div></div>' +
      '<div><div class="seat-label">SEAT</div><div class="seat-value">' +
      esc(t.seat || '—') +
      '</div></div></div>' +
      (p
        ? '<div class="pending"><span>↗ Transfer Pending: ' +
          esc(p.firstName + ' ' + p.lastName) +
          '</span><button onclick="cancelTransfer(\'' +
          encodeURIComponent(g.id) +
          "'," +
          i +
          ')">Cancel</button></div>'
        : '') +
      '</div>'
    );
  }

  function viewTickets(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    const cards = g.tickets
      .map(
        (t, i) =>
          '<div class="entry-card"><div class="entry-blue">' +
          '<div class="entry-name">' +
          esc(g.eventName) +
          '</div>' +
          '<div class="entry-grid"><div><span>SEC</span><strong>' +
          esc(t.section || '—') +
          '</strong></div><div><span>ROW</span><strong>' +
          esc(t.row || '—') +
          '</strong></div><div><span>SEAT</span><strong>' +
          esc(t.seat || '—') +
          '</strong></div></div>' +
          '<div class="entry-venue">' +
          esc(g.venue) +
          (g.location ? ' • ' + esc(g.location) : '') +
          '</div>' +
          '</div><div class="barcode"></div><div class="barcode-number">' +
          esc(t.barcode || g.order || '') +
          '</div><button class="wallet" onclick="toast(\'Wallet action ready to connect\')">Add to Wallet</button><div class="qr-note">Entry code appears only in View Tickets.</div></div>'
      )
      .join('');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>' +
      g.tickets.length +
      ' Ticket' +
      (g.tickets.length === 1 ? '' : 's') +
      '</span><button class="close" onclick="closeModal()">Done</button></div><div class="entry-wrap">' +
      cards +
      '</div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    const m = el('modal');
    m.className = 'modal';
    m.innerHTML = '';
    m.setAttribute('aria-hidden', 'true');
  }
  function eventMenu(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Event Options</span><button class="close" onclick="closeModal()">Close</button></div><div class="sheet-body"><button class="primary" onclick="editEvent(\'' +
      encodeURIComponent(g.id) +
      '\');closeModal()">Edit Event</button><button class="secondary" onclick="deleteEvent(\'' +
      encodeURIComponent(g.id) +
      '\')">Delete Event</button></div></div>';
    m.classList.add('show');
  }
  function deleteEvent(id) {
    const d = decodeURIComponent(id);
    if (!confirm('Delete this event?')) return;
    state.tickets = state.tickets.filter(t => t.id !== d);
    save();
    closeModal();
    go('/my-tickets');
  }
  function shareEvent(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const text = 'I got tickets for ' + g.eventName + '!';
    if (navigator.share) {
      navigator.share({ title: g.eventName, text }).catch(() => {});
    } else {
      navigator.clipboard
        ?.writeText(text)
        .then(() => toast('Share text copied'));
    }
  }

  function openTransfer(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    const options = g.tickets
      .map(
        (t, i) =>
          '<option value="' +
          i +
          '">Ticket ' +
          (i + 1) +
          ' — Section ' +
          esc(t.section || '—') +
          ' / Row ' +
          esc(t.row || '—') +
          ' / Seat ' +
          esc(t.seat || '—') +
          '</option>'
      )
      .join('');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>TRANSFER TICKETS</span><button class="close" onclick="closeModal()">Done</button></div>' +
      '<div class="sheet-body"><div class="transfer-row"><label>SELECT TICKET</label><select id="trTicket" class="select">' +
      options +
      '</select></div>' +
      '<div class="transfer-row"><label>FIRST NAME*</label><input id="trFirst" class="input" placeholder="Enter First Name"></div>' +
      '<div class="transfer-row"><label>LAST NAME*</label><input id="trLast" class="input" placeholder="Enter Last Name"></div>' +
      '<div class="transfer-row"><label>EMAIL*</label><input id="trEmail" class="input" type="email" placeholder="Enter Email Address"></div>' +
      '<div class="transfer-row"><label>NOTE</label><textarea id="trNote" class="textarea" placeholder="Add a note"></textarea></div></div>' +
      '<div class="transfer-actions"><button class="back-btn" onclick="closeModal()">Back</button><button id="forwardBtn" class="forward-btn" onclick="submitTransfer(\'' +
      encodeURIComponent(g.id) +
      '\')">Forward Ticket</button></div></div>';
    m.classList.add('show');
    ['trFirst', 'trLast', 'trEmail'].forEach(x =>
      el(x).addEventListener('input', transferReady)
    );
    transferReady();
  }
  function transferReady() {
    const ok =
      el('trFirst')?.value.trim() &&
      el('trLast')?.value.trim() &&
      el('trEmail')?.value.trim();
    el('forwardBtn')?.classList.toggle('ready', !!ok);
  }
  function submitTransfer(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const first = el('trFirst')?.value.trim(),
      last = el('trLast')?.value.trim(),
      email = el('trEmail')?.value.trim(),
      idx = Number(el('trTicket')?.value || 0);
    if (!first || !last || !email) {
      toast('Complete the required fields');
      return;
    }
    state.transfers = state.transfers.filter(
      x =>
        !(x.eventId === g.id && x.ticketIndex === idx && x.status === 'pending')
    );
    state.transfers.push({
      id: uid('transfer'),
      eventId: g.id,
      ticketId: g.tickets[idx]?.id || '',
      ticketIndex: idx,
      firstName: first,
      lastName: last,      email,
      note: el('trNote')?.value || '',
      status: 'pending',
    });
    save();
    closeModal();
    go('/event/' + encodeURIComponent(g.id));
    toast('Transfer Pending');
  }
  function cancelTransfer(id, i) {
    const d = decodeURIComponent(id);
    state.transfers = state.transfers.filter(
      x => !(x.eventId === d && x.ticketIndex === i && x.status === 'pending')
    );
    save();
    eventPage(d);
  }
  function startSell(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    toast('Sell flow ready for connection');
  }

  function discover() {
    render(
      '<div class="discover-page">' +
        '<header class="discover-top"><div class="discover-brand">ticketmaster</div>' + countryButton() + '</header>' +
        '<div class="discover-filters"><button class="filter-choice" onclick="toast(\'Choose a location\')"><span class="filter-symbol">♧</span><span><small>LOCATION</small><strong>Los Angeles, CA</strong></span><b>×</b></button>' +
        '<button class="filter-choice date-choice" onclick="toast(\'Date filters\')"><span class="filter-symbol">▦</span><span><small>DATES</small><strong>All Dates</strong></span><b>›</b></button></div>' +
        '<div class="discover-search"><label>SEARCH</label><div><input class="search" id="discoverSearch" placeholder="Artist, Event or Venue"><span>⌕</span></div></div>' +
        '<div class="category-strip"><button>Concerts</button><button>Sports</button><button>Arts, Theater & Comedy</button><button>Family</button></div>' +
        '<main class="discover-feed">' +
          '<section class="feature-event"><img src="https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1200&q=85" alt="Live concert"><div class="feature-copy"><small>BE THERE FOR THE FINAL BIG TEN CHAMPIONS...</small><h1>UCLA vs Indiana</h1></div></section>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=500&q=85" alt="Rock concert"><div><small>ROCK</small><strong>U2</strong></div></div>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1580748141549-71748dbe0f2b?w=500&q=85" alt="Hockey"><div><small>HOCKEY</small><strong>Anaheim Ducks</strong></div></div>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&q=85" alt="Live event"><div><small>MAKE IT UNFORGETTABLE — GO VIP</small><strong>Cavetown</strong></div></div>' +
          '<section class="feed-section"><h2>RECENTLY VIEWED</h2><button class="recent-pill" onclick="toast(\'Recently viewed events\')">●　BTS　　×</button></section>' +
          '<section class="feed-section"><h2>POPULAR NEAR YOU <a href="#/discover">See All</a></h2><img class="wide-promo" src="https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1000&q=85" alt="Concert audience"><small>POP</small><strong>U2</strong></section>' +
          '<section class="feed-section"><h2>SPORTS <a href="#/discover">See All</a></h2><div class="blue-promo">LOS ANGELES<br><b>CHARGERS</b></div><strong>Los Angeles Chargers</strong></section>' +
          '<section class="feed-section"><h2>ARTS, THEATER & COMEDY <a href="#/discover">See All</a></h2><div class="dark-promo">LIVE ON STAGE</div></section>' +
          '<section class="feed-section"><h2>DISCOVER MORE</h2><p>Find live music, sports, theater and unforgettable experiences.</p></section>' +
        '</main></div>',
      '/discover'
    );
    const box = el('discoverSearch');
    if (box) box.addEventListener('keydown', event => {
      if (event.key === 'Enter') toast('Searching events');
    });
  }
  function forYou(editId) {
    const editing = editId
      ? state.tickets.find(t => t.id === decodeURIComponent(editId))
      : null;
    let g = editing || {
      eventName: '',
      artistName: '',
      venue: '',
      location: '',
      date: '',
      time: '',
      image: '',
      mapQuery: '',
      order: '',
      extraInfo: 'Mobile Ticket',
      tickets: [
        { id: uid('seat'), section: '', row: '', seat: '', barcode: '' },
      ],
    };
    render(
      header(editing ? 'Edit Event' : 'For You', true) +
        '<form class="form" onsubmit="saveEvent(event,\'' +
        (editing ? encodeURIComponent(editing.id) : '') +
        '\')">' +
        '<div class="field"><label>Event Name</label><input id="fName" class="input" required value="' +
        esc(g.eventName) +
        '"></div>' +
        '<div class="field"><label>Artist / Performer</label><input id="fArtist" class="input" value="' +
        esc(g.artistName) +
        '"></div>' +
        '<div class="field"><label>Venue</label><input id="fVenue" class="input" value="' +
        esc(g.venue) +
        '"></div>' +
        '<div class="field"><label>Location</label><input id="fLocation" class="input" value="' +
        esc(g.location) +
        '"></div>' +
        '<div class="field"><label>Date</label><input id="fDate" class="input" type="date" value="' +
        esc(g.date) +
        '"></div>' +
        '<div class="field"><label>Time</label><input id="fTime" class="input" type="time" value="' +
        esc(g.time) +
        '"></div>' +
        '<div class="field"><label>Map Search</label><input id="fMap" class="input" value="' +
        esc(g.mapQuery) +
        '" placeholder="Venue, city, country"></div>' +
        '<div class="field"><label>Order Number</label><input id="fOrder" class="input" value="' +
        esc(g.order) +
        '"></div>' +
        '<div class="field"><label>Ticket Label</label><input id="fExtra" class="input" value="' +
        esc(g.extraInfo) +
        '"></div>' +
        '<div class="field"><label>Event Image</label><input id="fImageFile" class="file-input" type="file" accept="image/*" onchange="previewImage(event)"><input id="fImage" class="input" placeholder="Or paste image URL" value="' +
        (g.image && g.image.startsWith('data:') ? '' : esc(g.image)) +
        '"><div id="imagePreview"></div></div>' +
        '<div class="field"><label>Tickets / Seats</label><div id="seatEditors">' +
        g.tickets.map(seatEditor).join('') +
        '</div><button type="button" class="secondary" onclick="addSeat()">+ Add Another Ticket</button></div>' +
        '<button class="primary" type="submit">' +
        (editing ? 'Save Changes' : 'Add Event / Tickets') +
        '</button>' +
        (editing
          ? '<button type="button" class="secondary" onclick="deleteEventFromForm(\'' +
            encodeURIComponent(editing.id) +
            '\')">Delete Event</button>'
          : '') +
        '</form>',
      '/for-you'
    );
  }
  function seatEditor(t) {
    return (
      '<div class="seat-editor" data-seat="' +
      esc(t.id) +
      '"><button type="button" class="remove" onclick="this.parentElement.remove()">Remove</button>' +
      '<div class="field"><label>Section</label><input class="input sec" value="' +
      esc(t.section) +
      '"></div>' +
      '<div class="field"><label>Row</label><input class="input row" value="' +
      esc(t.row) +
      '"></div>' +
      '<div class="field"><label>Seat</label><input class="input seat" value="' +
      esc(t.seat) +
      '"></div>' +
      '<div class="field"><label>Barcode / Entry Code</label><input class="input code" value="' +
      esc(t.barcode) +
      '"></div></div>'
    );
  }
  function addSeat() {
    const w = el('seatEditors');
    if (w)
      w.insertAdjacentHTML(
        'beforeend',
        seatEditor({
          id: uid('seat'),
          section: '',
          row: '',
          seat: '',
          barcode: '',
        })
      );
  }
  function previewImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const p = el('imagePreview');
      if (p)
        p.innerHTML =
          '<img src="' +
          reader.result +
          '" style="width:100%;height:150px;object-fit:cover;border-radius:8px;margin-top:8px">';
      window.__pickedImage = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function saveEvent(e, id) {
    e.preventDefault();
    const seats = qa('.seat-editor').map(x => ({
      id: x.dataset.seat || uid('seat'),
      section: x.querySelector('.sec')?.value.trim() || '',
      row: x.querySelector('.row')?.value.trim() || '',
      seat: x.querySelector('.seat')?.value.trim() || '',
      barcode: x.querySelector('.code')?.value.trim() || '',
    }));
    let image = window.__pickedImage || el('fImage')?.value.trim() || '';
    const data = {
      eventName: el('fName').value.trim(),
      artistName: el('fArtist').value.trim(),
      venue: el('fVenue').value.trim(),
      location: el('fLocation').value.trim(),
      date: el('fDate').value,
      time: el('fTime').value,
      mapQuery: el('fMap').value.trim(),
      order: el('fOrder').value.trim() || 'ORDER-000001',
      extraInfo: el('fExtra').value.trim() || 'Mobile Ticket',
      image: image || FALLBACK,
      tickets: seats.length
        ? seats
        : [
            {
              id: uid('seat'),
              section: '',
              row: '',
              seat: '',
              barcode: uid('code'),
            },
          ],
    };
    if (id) {      const d = decodeURIComponent(id),
        i = state.tickets.findIndex(x => x.id === d);
      if (i >= 0) state.tickets[i] = Object.assign({ id: d }, data);
    } else state.tickets.push(Object.assign({ id: uid('event') }, data));
    window.__pickedImage = null;
    save();
    go('/my-tickets');
  }
  function editEvent(id) {
    go('/for-you/edit/' + id);
  }
  function deleteEventFromForm(id) {
    if (confirm('Delete this event?')) deleteEvent(id);
  }
  function account() {
    const name = [state.profile.firstName, state.profile.lastName].filter(Boolean).join(' ') || 'Your Account';
    const email = state.profile.email || 'Add your email address';
    render(
      '<header class="account-top"><div class="account-heading">Account</div><div class="account-profile"><h1>' +
        esc(name) + '</h1><p>' + esc(email) + '</p></div></header>' +
      '<main class="account-content">' +
        '<section class="account-section"><h2>Notifications</h2>' +
          '<button class="account-row" onclick="toast(\'You have no new notifications\')"><span class="row-icon">✉</span><span>My Notifications</span><i class="notification-count">1</i><b>›</b></button>' +
          '<div class="account-row"><span class="row-icon">♧</span><span>Receive Notifications?</span><label class="switch"><input type="checkbox" checked><span></span></label></div>' +
        '</section>' +
        '<section class="account-section"><h2>Location Settings</h2>' +
          '<button class="account-row" onclick="editLocation()"><span class="row-icon">♧</span><span>My Location</span><em>Los Angeles, CA</em><b class="edit-mark">♢</b></button>' +
          '<button class="account-row" onclick="openCountryPicker()"><span class="row-icon country-mini">' + currentCountry()[1] + '</span><span>My Country</span><em>' + esc(currentCountry()[2]) + '</em><b class="edit-mark">♢</b></button>' +
          '<div class="account-row"><span class="row-icon">➤</span><span>Location Based Content</span><label class="switch"><input type="checkbox"><span></span></label></div>' +
        '</section>' +
        '<section class="account-section"><h2>Preferences</h2>' +
          '<button class="account-row" onclick="toast(\'Your favorites will appear here\')"><span class="row-icon">♡</span><span>My Favorites</span><b>›</b></button>' +
          '<button class="account-row" onclick="editProfile()"><span class="row-icon">♢</span><span>Edit Details</span><b>›</b></button>' +
          '<button class="account-row" onclick="toast(\'Security settings\')"><span class="row-icon">☑</span><span>Security</span><b>›</b></button>' +
        '</section>' +
      '</main>',
      '/account'
    );
  }
  function editLocation() {
    const value = prompt('Enter your city and region', 'Los Angeles, CA');
    if (value && value.trim()) {
      const row = document.querySelector('.account-section:nth-of-type(2) .account-row');
      if (row) row.querySelector('em').textContent = value.trim();
    }
  }
  function editProfile() {
    const m = el('modal');
    m.innerHTML = '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Edit Details</span><button class="close" onclick="closeModal()">Done</button></div><div class="sheet-body"><div class="field"><label>First Name</label><input class="input" id="pFirst" value="' + esc(state.profile.firstName) + '"></div><div class="field"><label>Last Name</label><input class="input" id="pLast" value="' + esc(state.profile.lastName) + '"></div><div class="field"><label>Email</label><input class="input" id="pEmail" type="email" value="' + esc(state.profile.email) + '"></div><button class="primary" onclick="saveProfile()">Save Details</button></div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }
  function saveProfile() {
    state.profile.firstName = el('pFirst').value.trim();
    state.profile.lastName = el('pLast').value.trim();
    state.profile.email = el('pEmail').value.trim();
    save();
    closeModal();
    account();
    toast('Profile saved');
  }
  function sellPage() {
    render(
      header('Sell', false) +
        '<main class="content"><div class="section"><h1>Sell Tickets</h1><p>Choose an event from My Events to continue a sale.</p></div></main>',
      '/sell'
    );
  }

  function main() {
    const r = route();
    if (r === '/discover') return discover();
    if (r === '/for-you') return forYou();
    if (r === '/account') return account();
    if (r === '/sell') return sellPage();
    if (r.startsWith('/for-you/edit/'))
      return forYou(r.slice('/for-you/edit/'.length));
    if (r.startsWith('/event/')) return eventPage(r.slice('/event/'.length));
    return myTickets();
  }

  window.openCountryPicker = openCountryPicker;
  window.selectCountry = selectCountry;
  window.editLocation = editLocation;
  window.editProfile = editProfile;
  window.go = go;
  window.myTickets = myTickets;
  window.showPast = showPast;
  window.viewTickets = viewTickets;
  window.closeModal = closeModal;
  window.eventMenu = eventMenu;
  window.deleteEvent = deleteEvent;
  window.shareEvent = shareEvent;
  window.openTransfer = openTransfer;
  window.transferReady = transferReady;
  window.submitTransfer = submitTransfer;
  window.cancelTransfer = cancelTransfer;
  window.startSell = startSell;
  window.discover = discover;
  window.forYou = forYou;
  window.addSeat = addSeat;
  window.previewImage = previewImage;
  window.saveEvent = saveEvent;
  window.editEvent = editEvent;
  window.deleteEventFromForm = deleteEventFromForm;
  window.account = account;
  window.saveProfile = saveProfile;
  window.sellPage = sellPage;
  window.showHelp = showHelp;

  window.addEventListener('hashchange', main);
  document.addEventListener('DOMContentLoaded', main);
  main();
  save();
})();
;
  const FOR_YOU_UNLOCKED_KEY = 'ticketwaves_for_you_unlocked';
  const LEGACY_KEYS = [
    'ticketwaves_state_v9',
    'ticketwaves_state_v8',
    'ticketwaves_state_v7',
    'ticketwaves_state_v6',
  ];
  const FALLBACK =
    'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&q=85';

  const defaultState = {
    country: 'US',
    tickets: [
      {
        id: 'demo',
        eventName: 'Your Event',
        artistName: 'Artist / Performer',
        venue: 'Your Venue',
        location: 'City, Country',
        date: '2026-12-12',
        time: '20:00',
        image: FALLBACK,
        mapQuery: 'Your Venue, City, Country',
        order: 'ORDER-000001',
        extraInfo: 'Mobile Ticket',
        tickets: [
          {
            id: 'seat-1',
            section: 'A1',
            row: '1',
            seat: '1',
            barcode: '000000000001',
          },
        ],
      },
    ],
    transfers: [],
    profile: { firstName: '', lastName: '', email: '' },
  };

  const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
  const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
  const flagFor = code =>
    String.fromCodePoint(...code.toUpperCase().split('').map(c => 127397 + c.charCodeAt(0)));
  const countries = countryCodes
    .map(code => [code, flagFor(code), regionNames.of(code) || code])
    .sort((a, b) => a[2].localeCompare(b[2]));

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }
  function uid(p) {
    return (
      p +
      '-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2, 8)
    );
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(
      /[&<>"']/g,
      c =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c]
    );
  }
  function el(id) {
    return document.getElementById(id);
  }
  function q(s) {
    return document.querySelector(s);
  }
  function qa(s) {
    return [...document.querySelectorAll(s)];
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }
  function readSaved() {
    const keys = [KEY, ...LEGACY_KEYS];
    for (const k of keys) {
      try {
        const v = JSON.parse(localStorage.getItem(k) || '');
        if (v && typeof v === 'object') {
          if (Array.isArray(v.tickets)) return normalize(v);
        }
      } catch (e) {}
    }
    return clone(defaultState);
  }
  function normalize(v) {
    const s = clone(defaultState);
    s.country = v.country || 'US';
    s.tickets = Array.isArray(v.tickets)
      ? v.tickets.map(t => ({
          id: t.id || uid('event'),
          eventName: t.eventName || 'Your Event',
          artistName: t.artistName || '',
          venue: t.venue || 'Your Venue',
          location: t.location || '',
          date: t.date || '',
          time: t.time || '',
          image: t.image || t.eventImage || FALLBACK,
          mapQuery: t.mapQuery || t.venue || '',
          order: t.order || t.orderNumber || 'ORDER-000001',
          extraInfo: t.extraInfo || 'Mobile Ticket',
          tickets: Array.isArray(t.tickets)
            ? t.tickets.map(x => ({
                id: x.id || uid('seat'),
                section: x.section || '',
                row: x.row || '',
                seat: x.seat || '',
                barcode: x.barcode || uid('code'),
              }))
            : [],
        }))
      : clone(defaultState.tickets);
    s.transfers = Array.isArray(v.transfers) ? v.transfers : [];
    s.profile = Object.assign(
      {},
      clone(defaultState.profile),
      v.profile || v.user || {}
    );
    return s;
  }
  let state = readSaved();

  function route() {
    const r = location.hash.replace(/^#/, '');
    return r || '/my-tickets';
  }
  function go(r) {
    location.hash = r;
  }
  function currentCountry() {
    return countries.find(c => c[0] === state.country) || countries[0];
  }
  function dateLabel(d, t) {
    if (!d) return '';
    const x = new Date(d + 'T12:00:00');
    if (Number.isNaN(x.getTime())) return d;
    const day = x
      .toLocaleDateString(undefined, { weekday: 'short' })
      .toUpperCase();
    const mon = x
      .toLocaleDateString(undefined, { month: 'short' })
      .toUpperCase();
    return (
      day +
      ' · ' +
      mon +
      ' ' +
      x.getDate() +
      ', ' +
      x.getFullYear() +
      (t ? ' • ' + timeLabel(t) : '')
    );
  }
  function timeLabel(t) {
    if (!t) return '';
    const [hh, mm] = String(t).split(':').concat('00').slice(0, 2);
    let h = Number(hh);
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + mm + ' ' + ap;
  }
  function img(url) {
    return url || FALLBACK;
  }
  function ticketGlyph() {
    return '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M3 11V4h7M22 4h7v7M29 21v7h-7M10 28H3v-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/><path d="M11 9v14M15 9v14M19 9v14M23 9v14" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  }
  function stackedTicketGlyph() {
    return '<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false"><path d="M9 4 28 1.5 33 27 14 30.5Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="miter"/><path d="m13 9 13-1.7M14 13l13-1.7M16 17l10-1.3" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square"/><path d="M4 9 23 6.5 28 32 9 34.5Z" fill="#242424" stroke="currentColor" stroke-width="2.1" stroke-linejoin="miter"/><path d="m9 15 12-1.6M10 19l12-1.6M11 23l12-1.6" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square"/></svg>';
  }

  function bottom(active) {
    const items = [
      ['/discover', '⌕', 'Discover'],
      ['/for-you', '♥', 'For You'],
      ['/my-tickets', '◇', 'My Tickets'],
      ['/sell', '$', 'Sell'],
      ['/account', '●', 'Account'],
    ];
    return (
      '<nav class="bottom-nav">' +
      items
        .map(
          i =>
            '<button class="nav-item ' +            (i[0] === active ? 'active' : '') +
            '" onclick="go(\'' +
            i[0] +
            '\')"><span class="nav-icon">' +
            i[1] +
            '</span><span class="nav-label">' +
            i[2] +
            '</span></button>'
        )
        .join('') +
      '</nav>'
    );
  }
  function countryButton() {
    const country = currentCountry();
    return '<button class="country-picker-trigger" onclick="openCountryPicker()" aria-label="Change country"><span class="country-flag">' +
      country[1] + '</span></button>';
  }
  function header(title, back = true) {
    const showCountry = title === 'Discover' || title === 'My Events';
    return (
      '<header class="header ' + (title === '' ? 'event-header' : '') + '"><div class="left">' +
      (back ? '<button class="back" onclick="history.back()">‹</button>' : '') +
      '</div><div class="title">' +
      esc(title) + (showCountry ? countryButton() : '') +
      '</div><div class="right">' +
      (title === 'My Events' ? '<button class="help" onclick="showHelp()">Help</button>' :
        title === 'Discover' ? countryButton() : '<button class="help" onclick="showHelp()">Help</button>') +
      '</div></header>'
    );
  }
  function openCountryPicker() {
    const m = el('modal');
    m.innerHTML = '<div class="sheet country-sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Choose your country</span><button class="close" onclick="closeModal()">Done</button></div><div class="country-search-wrap"><input id="countrySearch" class="input" placeholder="Search countries" autocomplete="off"></div><div class="country-list" id="countryList">' + countryRows('') + '</div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
    el('countrySearch').addEventListener('input', e => {
      el('countryList').innerHTML = countryRows(e.target.value);
    });
  }
  function countryRows(query) {
    const q = String(query || '').trim().toLowerCase();
    return countries.filter(c => !q || c[2].toLowerCase().includes(q) || c[0].toLowerCase() === q)
      .map(c => '<button class="country-option ' + (c[0] === state.country ? 'selected' : '') +
        '" onclick="selectCountry(\'' + c[0] + '\')"><span class="country-option-flag">' + c[1] +
        '</span><span>' + esc(c[2]) + '</span><span class="country-code">' + c[0] + '</span></button>').join('');
  }
  function selectCountry(code) {
    if (!countries.some(c => c[0] === code)) return;
    state.country = code;
    save();
    closeModal();
    main();
    toast('Country changed to ' + currentCountry()[2]);
  }
  function render(body, active) {
    el('app').innerHTML =
      '<div class="app"><div class="shell">' +
      body +
      '</div>' +
      bottom(active) +
      '</div>';
  }
  function showHelp() {
    alert('Need help? Use For You to edit your event and tickets.');
  }
  function toast(text) {
    const x = document.createElement('div');
    x.className = 'toast';
    x.textContent = text;
    document.body.appendChild(x);
    setTimeout(() => x.remove(), 2200);
  }

  function myTickets() {
    const upcoming = state.tickets.filter(
      t => new Date((t.date || '9999-12-31') + 'T23:59:59') >= new Date()
    );
    const past = state.tickets.filter(t => !upcoming.includes(t));
    return render(
      header('My Events', false) +
        '<div class="subnav"><button class="subtab active">UPCOMING (' +
        upcoming.length +
        ')</button><button class="subtab" onclick="showPast()">PAST (' +
        past.length +
        ')</button></div>' +
        '<div class="event-list">' +
        (upcoming.length
          ? upcoming.map(eventCard).join('')
          : '<div class="empty"><h2>No upcoming events</h2><p>Add one from For You.</p></div>') +
        '</div>',
      '/my-tickets'
    );
  }
  function showPast() {
    const past = state.tickets.filter(
      t => new Date((t.date || '1900-01-01') + 'T23:59:59') < new Date()
    );
    render(
      header('My Events', false) +
        '<div class="subnav"><button class="subtab" onclick="myTickets()">UPCOMING (' +
        state.tickets.filter(
          t => new Date((t.date || '9999-12-31') + 'T23:59:59') >= new Date()
        ).length +
        ')</button><button class="subtab active">PAST (' +
        past.length +
        ')</button></div>' +
        '<div class="event-list">' +
        (past.length
          ? past.map(eventCard).join('')
          : '<div class="empty"><h2>No past events</h2><p>Your past events will appear here.</p></div>') +
        '</div>',
      '/my-tickets'
    );
  }
  function eventCard(g) {
    return (
      '<article class="event-card">' +
      '<img src="' +
      esc(img(g.image)) +
      '" alt="">' +
      (new Date((g.date || '1900-01-01') + 'T23:59:59') < new Date() ? '<div class="badge">PAST EVENT</div>' : '') +
      '<div class="shade"></div>' +
      '<div class="event-copy">' +
      '<div class="event-date">' +
      esc(dateLabel(g.date, g.time)) +
      '</div>' +
      '<div class="event-title">' +
      esc(g.eventName) +
      '</div>' +
      '<div class="event-venue">' +
      esc(g.venue) +
      (g.location ? ' • ' + esc(g.location) : '') +
      '</div>' +
      '</div>' +
      '<button class="view-button" onclick="go(\'/event/' +
      encodeURIComponent(g.id) +
      '\')"><span class="small-icon">' +
      ticketGlyph() +
      '</span>View Tickets</button>' +
      '</article>'
    );
  }

  function eventPage(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) {
      go('/my-tickets');
      return;
    }
    const count = g.tickets.length;
    return render(
      header('', true) +
        '<main class="content">' +
        '<section class="hero">' +
        '<img src="' +
        esc(img(g.image)) +
        '" alt="">' +
        '<div class="hero-shade"></div>' +
        '<div class="hero-info">' +
        '<div class="hero-date-tab"><span>' +
        esc(dateLabel(g.date, g.time)) +
        '</span></div>' +
        '<div class="hero-main-content">' +
        '<div class="hero-name">' +
        esc(g.eventName) +
        '</div>' +
        '<div class="hero-meta">' +
        esc(g.venue) +
        (g.location ? ' • ' + esc(g.location) : '') +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="hero-count">' +
        stackedTicketGlyph() +
        ' x' +
        count +
        '</div>' +
        '</section>' +
        '<div class="ticket-action"><button onclick="viewTickets(\'' +
        encodeURIComponent(g.id) +
        '\')"><span class="ticket-scan-icon">' + ticketGlyph() + '</span><span>View Tickets</span></button></div>' +
        '<div class="event-tabs"><button class="event-tab active" onclick="document.querySelector(\'.order\').scrollIntoView({behavior:\'smooth\'})">Tickets</button><button class="event-tab" onclick="document.querySelector(\'.extras\').scrollIntoView({behavior:\'smooth\'})">Extras</button></div>' +
        '<section class="order">' +
        '<div class="order-head"><div><div class="order-num">Order #' +
        esc(g.order) +
        '</div><div class="order-sub">x' +
        count +
        ' Ticket' +
        (count === 1 ? '' : 's') +
        '</div></div><button class="dots" onclick="eventMenu(\'' +
        encodeURIComponent(g.id) +
        '\')">⋮</button></div>' +
        g.tickets.map((t, i) => ticketCard(g, t, i)).join('') +
        '<div class="more-options">MORE OPTIONS</div>' +
        '<div class="map"><iframe loading="lazy" title="Map" src="https://www.openstreetmap.org/export/embed.html?bbox=-79.43%2C43.63%2C-79.32%2C43.72&layer=mapnik"></iframe></div>' +
        '<div class="map-actions">' +
        '<button onclick="toast(\'Upgrade options\')">↥ Upgrade</button>' +
        '<button onclick="openTransfer(\'' +
        encodeURIComponent(g.id) +        '\')">↗ Transfer</button>' +
        '<button onclick="startSell(\'' +
        encodeURIComponent(g.id) +
        '\')">⟳ Sell</button>' +
        '</div>' +
        '<a class="directions" target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=' +
        encodeURIComponent(
          g.mapQuery || g.venue + ' ' + g.location || 'venue'
        ) +
        '">Get Directions</a>' +
        '</section>' +
        '<section class="extras">' +
        '<h2>EXTRAS</h2>' +
        '<div class="got-card">' +
        '<div class="got-visual"><img src="' +
        esc(img(g.image)) +
        '" alt=""><div class="got-word">YOU GOT<br>TICKETS!</div></div>' +
        '<div class="share"><h3>Post on Social Media</h3><p>Build hype for the event, and share that you got tickets with your friends and family.</p><button onclick="shareEvent(\'' +
        encodeURIComponent(g.id) +
        '\')">Share You’re Going ↗</button></div>' +
        '</div>' +
        '</section>' +
        '</main>',
      '/my-tickets'
    );
  }
  function ticketCard(g, t, i) {
    const p = state.transfers.find(
      x => x.eventId === g.id && x.ticketIndex === i && x.status === 'pending'
    );
    return (
      '<div class="ticket-card"><div class="ticket-head">' +
      esc(g.extraInfo || 'TICKET') +
      '</div>' +
      '<div class="seats"><div><div class="seat-label">SECTION</div><div class="seat-value">' +
      esc(t.section || '—') +
      '</div></div>' +
      '<div><div class="seat-label">ROW</div><div class="seat-value">' +
      esc(t.row || '—') +
      '</div></div>' +
      '<div><div class="seat-label">SEAT</div><div class="seat-value">' +
      esc(t.seat || '—') +
      '</div></div></div>' +
      (p
        ? '<div class="pending"><span>↗ Transfer Pending: ' +
          esc(p.firstName + ' ' + p.lastName) +
          '</span><button onclick="cancelTransfer(\'' +
          encodeURIComponent(g.id) +
          "'," +
          i +
          ')">Cancel</button></div>'
        : '') +
      '</div>'
    );
  }

  function viewTickets(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    const cards = g.tickets
      .map(
        (t, i) =>
          '<div class="entry-card"><div class="entry-blue">' +
          '<div class="entry-name">' +
          esc(g.eventName) +
          '</div>' +
          '<div class="entry-grid"><div><span>SEC</span><strong>' +
          esc(t.section || '—') +
          '</strong></div><div><span>ROW</span><strong>' +
          esc(t.row || '—') +
          '</strong></div><div><span>SEAT</span><strong>' +
          esc(t.seat || '—') +
          '</strong></div></div>' +
          '<div class="entry-venue">' +
          esc(g.venue) +
          (g.location ? ' • ' + esc(g.location) : '') +
          '</div>' +
          '</div><div class="barcode"></div><div class="barcode-number">' +
          esc(t.barcode || g.order || '') +
          '</div><button class="wallet" onclick="toast(\'Wallet action ready to connect\')">Add to Wallet</button><div class="qr-note">Entry code appears only in View Tickets.</div></div>'
      )
      .join('');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>' +
      g.tickets.length +
      ' Ticket' +
      (g.tickets.length === 1 ? '' : 's') +
      '</span><button class="close" onclick="closeModal()">Done</button></div><div class="entry-wrap">' +
      cards +
      '</div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    const m = el('modal');
    m.className = 'modal';
    m.innerHTML = '';
    m.setAttribute('aria-hidden', 'true');
  }
  function eventMenu(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Event Options</span><button class="close" onclick="closeModal()">Close</button></div><div class="sheet-body"><button class="primary" onclick="editEvent(\'' +
      encodeURIComponent(g.id) +
      '\');closeModal()">Edit Event</button><button class="secondary" onclick="deleteEvent(\'' +
      encodeURIComponent(g.id) +
      '\')">Delete Event</button></div></div>';
    m.classList.add('show');
  }
  function deleteEvent(id) {
    const d = decodeURIComponent(id);
    if (!confirm('Delete this event?')) return;
    state.tickets = state.tickets.filter(t => t.id !== d);
    save();
    closeModal();
    go('/my-tickets');
  }
  function shareEvent(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const text = 'I got tickets for ' + g.eventName + '!';
    if (navigator.share) {
      navigator.share({ title: g.eventName, text }).catch(() => {});
    } else {
      navigator.clipboard
        ?.writeText(text)
        .then(() => toast('Share text copied'));
    }
  }

  function openTransfer(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    const options = g.tickets
      .map(
        (t, i) =>
          '<option value="' +
          i +
          '">Ticket ' +
          (i + 1) +
          ' — Section ' +
          esc(t.section || '—') +
          ' / Row ' +
          esc(t.row || '—') +
          ' / Seat ' +
          esc(t.seat || '—') +
          '</option>'
      )
      .join('');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>TRANSFER TICKETS</span><button class="close" onclick="closeModal()">Done</button></div>' +
      '<div class="sheet-body"><div class="transfer-row"><label>SELECT TICKET</label><select id="trTicket" class="select">' +
      options +
      '</select></div>' +
      '<div class="transfer-row"><label>FIRST NAME*</label><input id="trFirst" class="input" placeholder="Enter First Name"></div>' +
      '<div class="transfer-row"><label>LAST NAME*</label><input id="trLast" class="input" placeholder="Enter Last Name"></div>' +
      '<div class="transfer-row"><label>EMAIL*</label><input id="trEmail" class="input" type="email" placeholder="Enter Email Address"></div>' +
      '<div class="transfer-row"><label>NOTE</label><textarea id="trNote" class="textarea" placeholder="Add a note"></textarea></div></div>' +
      '<div class="transfer-actions"><button class="back-btn" onclick="closeModal()">Back</button><button id="forwardBtn" class="forward-btn" onclick="submitTransfer(\'' +
      encodeURIComponent(g.id) +
      '\')">Forward Ticket</button></div></div>';
    m.classList.add('show');
    ['trFirst', 'trLast', 'trEmail'].forEach(x =>
      el(x).addEventListener('input', transferReady)
    );
    transferReady();
  }
  function transferReady() {
    const ok =
      el('trFirst')?.value.trim() &&
      el('trLast')?.value.trim() &&
      el('trEmail')?.value.trim();
    el('forwardBtn')?.classList.toggle('ready', !!ok);
  }
  function submitTransfer(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const first = el('trFirst')?.value.trim(),
      last = el('trLast')?.value.trim(),
      email = el('trEmail')?.value.trim(),
      idx = Number(el('trTicket')?.value || 0);
    if (!first || !last || !email) {
      toast('Complete the required fields');
      return;
    }
    state.transfers = state.transfers.filter(
      x =>
        !(x.eventId === g.id && x.ticketIndex === idx && x.status === 'pending')
    );
    state.transfers.push({
      id: uid('transfer'),
      eventId: g.id,
      ticketId: g.tickets[idx]?.id || '',
      ticketIndex: idx,
      firstName: first,
      lastName: last,      email,
      note: el('trNote')?.value || '',
      status: 'pending',
    });
    save();
    closeModal();
    go('/event/' + encodeURIComponent(g.id));
    toast('Transfer Pending');
  }
  function cancelTransfer(id, i) {
    const d = decodeURIComponent(id);
    state.transfers = state.transfers.filter(
      x => !(x.eventId === d && x.ticketIndex === i && x.status === 'pending')
    );
    save();
    eventPage(d);
  }
  function startSell(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    toast('Sell flow ready for connection');
  }

  function discover() {
    render(
      '<div class="discover-page">' +
        '<header class="discover-top"><div class="discover-brand">ticketmaster</div>' + countryButton() + '</header>' +
        '<div class="discover-filters"><button class="filter-choice" onclick="toast(\'Choose a location\')"><span class="filter-symbol">♧</span><span><small>LOCATION</small><strong>Los Angeles, CA</strong></span><b>×</b></button>' +
        '<button class="filter-choice date-choice" onclick="toast(\'Date filters\')"><span class="filter-symbol">▦</span><span><small>DATES</small><strong>All Dates</strong></span><b>›</b></button></div>' +
        '<div class="discover-search"><label>SEARCH</label><div><input class="search" id="discoverSearch" placeholder="Artist, Event or Venue"><span>⌕</span></div></div>' +
        '<div class="category-strip"><button>Concerts</button><button>Sports</button><button>Arts, Theater & Comedy</button><button>Family</button></div>' +
        '<main class="discover-feed">' +
          '<section class="feature-event"><img src="https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1200&q=85" alt="Live concert"><div class="feature-copy"><small>BE THERE FOR THE FINAL BIG TEN CHAMPIONS...</small><h1>UCLA vs Indiana</h1></div></section>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=500&q=85" alt="Rock concert"><div><small>ROCK</small><strong>U2</strong></div></div>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1580748141549-71748dbe0f2b?w=500&q=85" alt="Hockey"><div><small>HOCKEY</small><strong>Anaheim Ducks</strong></div></div>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&q=85" alt="Live event"><div><small>MAKE IT UNFORGETTABLE — GO VIP</small><strong>Cavetown</strong></div></div>' +
          '<section class="feed-section"><h2>RECENTLY VIEWED</h2><button class="recent-pill" onclick="toast(\'Recently viewed events\')">●　BTS　　×</button></section>' +
          '<section class="feed-section"><h2>POPULAR NEAR YOU <a href="#/discover">See All</a></h2><img class="wide-promo" src="https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1000&q=85" alt="Concert audience"><small>POP</small><strong>U2</strong></section>' +
          '<section class="feed-section"><h2>SPORTS <a href="#/discover">See All</a></h2><div class="blue-promo">LOS ANGELES<br><b>CHARGERS</b></div><strong>Los Angeles Chargers</strong></section>' +
          '<section class="feed-section"><h2>ARTS, THEATER & COMEDY <a href="#/discover">See All</a></h2><div class="dark-promo">LIVE ON STAGE</div></section>' +
          '<section class="feed-section"><h2>DISCOVER MORE</h2><p>Find live music, sports, theater and unforgettable experiences.</p></section>' +
        '</main></div>',
      '/discover'
    );
    const box = el('discoverSearch');
    if (box) box.addEventListener('keydown', event => {
      if (event.key === 'Enter') toast('Searching events');
    });
  }
  function forYou(editId) {
    if (sessionStorage.getItem(FOR_YOU_UNLOCKED_KEY) !== 'true') {
      render(
        header('For You', true) +
          '<main class="content"><section class="for-you-lock">' +
          '<div class="for-you-lock-mark">🔒</div>' +
          '<h1>For You</h1><p>Enter your passcode to continue.</p>' +
          '<form class="for-you-lock-form" onsubmit="unlockForYou(event)">' +
          '<label for="forYouPasscode">Passcode</label>' +
          '<input id="forYouPasscode" class="input" type="password" inputmode="text" autocomplete="current-password" placeholder="Enter passcode" required>' +
          '<button class="primary" type="submit">Continue</button>' +
          '</form></section></main>',
        '/for-you'
      );
      return;
    }
    const editing = editId
      ? state.tickets.find(t => t.id === decodeURIComponent(editId))
      : null;
    let g = editing || {
      eventName: '',
      artistName: '',
      venue: '',
      location: '',
      date: '',
      time: '',
      image: '',
      mapQuery: '',
      order: '',
      extraInfo: 'Mobile Ticket',
      tickets: [
        { id: uid('seat'), section: '', row: '', seat: '', barcode: '' },
      ],
    };
    render(
      header(editing ? 'Edit Event' : 'For You', true) +
        '<form class="form" onsubmit="saveEvent(event,\'' +
        (editing ? encodeURIComponent(editing.id) : '') +
        '\')">' +
        '<div class="field"><label>Event Name</label><input id="fName" class="input" required value="' +
        esc(g.eventName) +
        '"></div>' +
        '<div class="field"><label>Artist / Performer</label><input id="fArtist" class="input" value="' +
        esc(g.artistName) +
        '"></div>' +
        '<div class="field"><label>Venue</label><input id="fVenue" class="input" value="' +
        esc(g.venue) +
        '"></div>' +
        '<div class="field"><label>Location</label><input id="fLocation" class="input" value="' +
        esc(g.location) +
        '"></div>' +
        '<div class="field"><label>Date</label><input id="fDate" class="input" type="date" value="' +
        esc(g.date) +
        '"></div>' +
        '<div class="field"><label>Time</label><input id="fTime" class="input" type="time" value="' +
        esc(g.time) +
        '"></div>' +
        '<div class="field"><label>Map Search</label><input id="fMap" class="input" value="' +
        esc(g.mapQuery) +
        '" placeholder="Venue, city, country"></div>' +
        '<div class="field"><label>Order Number</label><input id="fOrder" class="input" value="' +
        esc(g.order) +
        '"></div>' +
        '<div class="field"><label>Ticket Label</label><input id="fExtra" class="input" value="' +
        esc(g.extraInfo) +
        '"></div>' +
        '<div class="field"><label>Event Image</label><input id="fImageFile" class="file-input" type="file" accept="image/*" onchange="previewImage(event)"><input id="fImage" class="input" placeholder="Or paste image URL" value="' +
        (g.image && g.image.startsWith('data:') ? '' : esc(g.image)) +
        '"><div id="imagePreview"></div></div>' +
        '<div class="field"><label>Tickets / Seats</label><div id="seatEditors">' +
        g.tickets.map(seatEditor).join('') +
        '</div><button type="button" class="secondary" onclick="addSeat()">+ Add Another Ticket</button></div>' +
        '<button class="primary" type="submit">' +
        (editing ? 'Save Changes' : 'Add Event / Tickets') +
        '</button>' +
        (editing
          ? '<button type="button" class="secondary" onclick="deleteEventFromForm(\'' +
            encodeURIComponent(editing.id) +
            '\')">Delete Event</button>'
          : '') +
        '</form>',
      '/for-you'
    );
  }
  function unlockForYou(event) {
    event.preventDefault();
    const entered = el('forYouPasscode')?.value || '';
    if (entered === FOR_YOU_PASSCODE) {
      sessionStorage.setItem(FOR_YOU_UNLOCKED_KEY, 'true');
      main();
    } else {
      toast('Incorrect passcode');
      el('forYouPasscode')?.select();
    }
  }
  function seatEditor(t) {
    return (
      '<div class="seat-editor" data-seat="' +
      esc(t.id) +
      '"><button type="button" class="remove" onclick="this.parentElement.remove()">Remove</button>' +
      '<div class="field"><label>Section</label><input class="input sec" value="' +
      esc(t.section) +
      '"></div>' +
      '<div class="field"><label>Row</label><input class="input row" value="' +
      esc(t.row) +
      '"></div>' +
      '<div class="field"><label>Seat</label><input class="input seat" value="' +
      esc(t.seat) +
      '"></div>' +
      '<div class="field"><label>Barcode / Entry Code</label><input class="input code" value="' +
      esc(t.barcode) +
      '"></div></div>'
    );
  }
  function addSeat() {
    const w = el('seatEditors');
    if (w)
      w.insertAdjacentHTML(
        'beforeend',
        seatEditor({
          id: uid('seat'),
          section: '',
          row: '',
          seat: '',
          barcode: '',
        })
      );
  }
  function previewImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const p = el('imagePreview');
      if (p)
        p.innerHTML =
          '<img src="' +
          reader.result +
          '" style="width:100%;height:150px;object-fit:cover;border-radius:8px;margin-top:8px">';
      window.__pickedImage = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function saveEvent(e, id) {
    e.preventDefault();
    const seats = qa('.seat-editor').map(x => ({
      id: x.dataset.seat || uid('seat'),
      section: x.querySelector('.sec')?.value.trim() || '',
      row: x.querySelector('.row')?.value.trim() || '',
      seat: x.querySelector('.seat')?.value.trim() || '',
      barcode: x.querySelector('.code')?.value.trim() || '',
    }));
    let image = window.__pickedImage || el('fImage')?.value.trim() || '';
    const data = {
      eventName: el('fName').value.trim(),
      artistName: el('fArtist').value.trim(),
      venue: el('fVenue').value.trim(),
      location: el('fLocation').value.trim(),
      date: el('fDate').value,
      time: el('fTime').value,
      mapQuery: el('fMap').value.trim(),
      order: el('fOrder').value.trim() || 'ORDER-000001',
      extraInfo: el('fExtra').value.trim() || 'Mobile Ticket',
      image: image || FALLBACK,
      tickets: seats.length
        ? seats
        : [
            {
              id: uid('seat'),
              section: '',
              row: '',
              seat: '',
              barcode: uid('code'),
            },
          ],
    };
    if (id) {      const d = decodeURIComponent(id),
        i = state.tickets.findIndex(x => x.id === d);
      if (i >= 0) state.tickets[i] = Object.assign({ id: d }, data);
    } else state.tickets.push(Object.assign({ id: uid('event') }, data));
    window.__pickedImage = null;
    save();
    go('/my-tickets');
  }
  function editEvent(id) {
    go('/for-you/edit/' + id);
  }
  function deleteEventFromForm(id) {
    if (confirm('Delete this event?')) deleteEvent(id);
  }
  function account() {
    const name = [state.profile.firstName, state.profile.lastName].filter(Boolean).join(' ') || 'Your Account';
    const email = state.profile.email || 'Add your email address';
    render(
      '<header class="account-top"><div class="account-heading">Account</div><div class="account-profile"><h1>' +
        esc(name) + '</h1><p>' + esc(email) + '</p></div></header>' +
      '<main class="account-content">' +
        '<section class="account-section"><h2>Notifications</h2>' +
          '<button class="account-row" onclick="toast(\'You have no new notifications\')"><span class="row-icon">✉</span><span>My Notifications</span><i class="notification-count">1</i><b>›</b></button>' +
          '<div class="account-row"><span class="row-icon">♧</span><span>Receive Notifications?</span><label class="switch"><input type="checkbox" checked><span></span></label></div>' +
        '</section>' +
        '<section class="account-section"><h2>Location Settings</h2>' +
          '<button class="account-row" onclick="editLocation()"><span class="row-icon">♧</span><span>My Location</span><em>Los Angeles, CA</em><b class="edit-mark">♢</b></button>' +
          '<button class="account-row" onclick="openCountryPicker()"><span class="row-icon country-mini">' + currentCountry()[1] + '</span><span>My Country</span><em>' + esc(currentCountry()[2]) + '</em><b class="edit-mark">♢</b></button>' +
          '<div class="account-row"><span class="row-icon">➤</span><span>Location Based Content</span><label class="switch"><input type="checkbox"><span></span></label></div>' +
        '</section>' +
        '<section class="account-section"><h2>Preferences</h2>' +
          '<button class="account-row" onclick="toast(\'Your favorites will appear here\')"><span class="row-icon">♡</span><span>My Favorites</span><b>›</b></button>' +
          '<button class="account-row" onclick="editProfile()"><span class="row-icon">♢</span><span>Edit Details</span><b>›</b></button>' +
          '<button class="account-row" onclick="toast(\'Security settings\')"><span class="row-icon">☑</span><span>Security</span><b>›</b></button>' +
        '</section>' +
      '</main>',
      '/account'
    );
  }
  function editLocation() {
    const value = prompt('Enter your city and region', 'Los Angeles, CA');
    if (value && value.trim()) {
      const row = document.querySelector('.account-section:nth-of-type(2) .account-row');
      if (row) row.querySelector('em').textContent = value.trim();
    }
  }
  function editProfile() {
    const m = el('modal');
    m.innerHTML = '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Edit Details</span><button class="close" onclick="closeModal()">Done</button></div><div class="sheet-body"><div class="field"><label>First Name</label><input class="input" id="pFirst" value="' + esc(state.profile.firstName) + '"></div><div class="field"><label>Last Name</label><input class="input" id="pLast" value="' + esc(state.profile.lastName) + '"></div><div class="field"><label>Email</label><input class="input" id="pEmail" type="email" value="' + esc(state.profile.email) + '"></div><button class="primary" onclick="saveProfile()">Save Details</button></div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }
  function saveProfile() {
    state.profile.firstName = el('pFirst').value.trim();
    state.profile.lastName = el('pLast').value.trim();
    state.profile.email = el('pEmail').value.trim();
    save();
    closeModal();
    account();
    toast('Profile saved');
  }
  function sellPage() {
    render(
      header('Sell', false) +
        '<main class="content"><div class="section"><h1>Sell Tickets</h1><p>Choose an event from My Events to continue a sale.</p></div></main>',
      '/sell'
    );
  }

  function main() {
    const r = route();
    if (r === '/discover') return discover();
    if (r === '/for-you') return forYou();
    if (r === '/account') return account();
    if (r === '/sell') return sellPage();
    if (r.startsWith('/for-you/edit/'))
      return forYou(r.slice('/for-you/edit/'.length));
    if (r.startsWith('/event/')) return eventPage(r.slice('/event/'.length));
    return myTickets();
  }

  window.openCountryPicker = openCountryPicker;
  window.selectCountry = selectCountry;
  window.editLocation = editLocation;
  window.editProfile = editProfile;
  window.go = go;
  window.myTickets = myTickets;
  window.showPast = showPast;
  window.viewTickets = viewTickets;
  window.closeModal = closeModal;
  window.eventMenu = eventMenu;
  window.deleteEvent = deleteEvent;
  window.shareEvent = shareEvent;
  window.openTransfer = openTransfer;
  window.transferReady = transferReady;
  window.submitTransfer = submitTransfer;
  window.cancelTransfer = cancelTransfer;
  window.startSell = startSell;
  window.discover = discover;
  window.forYou = forYou;
  window.addSeat = addSeat;
  window.previewImage = previewImage;
  window.saveEvent = saveEvent;
  window.editEvent = editEvent;
  window.deleteEventFromForm = deleteEventFromForm;
  window.unlockForYou = unlockForYou;
  window.account = account;
  window.saveProfile = saveProfile;
  window.sellPage = sellPage;
  window.showHelp = showHelp;

  window.addEventListener('hashchange', main);
  document.addEventListener('DOMContentLoaded', main);
  main();
  save();
})();
;
  const FOR_YOU_UNLOCKED_KEY = 'ticketwaves_for_you_unlocked';
  const LEGACY_KEYS = [
    'ticketwaves_state_v9',
    'ticketwaves_state_v8',
    'ticketwaves_state_v7',
    'ticketwaves_state_v6',
  ];
  const FALLBACK =
    'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&q=85';

  const defaultState = {
    country: 'US',
    tickets: [
      {
        id: 'demo',
        eventName: 'Your Event',
        artistName: 'Artist / Performer',
        venue: 'Your Venue',
        location: 'City, Country',
        date: '2026-12-12',
        time: '20:00',
        image: FALLBACK,
        mapQuery: 'Your Venue, City, Country',
        order: 'ORDER-000001',
        extraInfo: 'Mobile Ticket',
        tickets: [
          {
            id: 'seat-1',
            section: 'A1',
            row: '1',
            seat: '1',
            barcode: '000000000001',
          },
        ],
      },
    ],
    transfers: [],
    profile: { firstName: '', lastName: '', email: '' },
  };

  const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
  const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
  const flagFor = code =>
    String.fromCodePoint(...code.toUpperCase().split('').map(c => 127397 + c.charCodeAt(0)));
  const countries = countryCodes
    .map(code => [code, flagFor(code), regionNames.of(code) || code])
    .sort((a, b) => a[2].localeCompare(b[2]));

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }
  function uid(p) {
    return (
      p +
      '-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2, 8)
    );
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(
      /[&<>"']/g,
      c =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[c]
    );
  }
  function el(id) {
    return document.getElementById(id);
  }
  function q(s) {
    return document.querySelector(s);
  }
  function qa(s) {
    return [...document.querySelectorAll(s)];
  }
  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
  }
  function readSaved() {
    const keys = [KEY, ...LEGACY_KEYS];
    for (const k of keys) {
      try {
        const v = JSON.parse(localStorage.getItem(k) || '');
        if (v && typeof v === 'object') {
          if (Array.isArray(v.tickets)) return normalize(v);
        }
      } catch (e) {}
    }
    return clone(defaultState);
  }
  function normalize(v) {
    const s = clone(defaultState);
    s.country = v.country || 'US';
    s.tickets = Array.isArray(v.tickets)
      ? v.tickets.map(t => ({
          id: t.id || uid('event'),
          eventName: t.eventName || 'Your Event',
          artistName: t.artistName || '',
          venue: t.venue || 'Your Venue',
          location: t.location || '',
          date: t.date || '',
          time: t.time || '',
          image: t.image || t.eventImage || FALLBACK,
          mapQuery: t.mapQuery || t.venue || '',
          order: t.order || t.orderNumber || 'ORDER-000001',
          extraInfo: t.extraInfo || 'Mobile Ticket',
          tickets: Array.isArray(t.tickets)
            ? t.tickets.map(x => ({
                id: x.id || uid('seat'),
                section: x.section || '',
                row: x.row || '',
                seat: x.seat || '',
                barcode: x.barcode || uid('code'),
              }))
            : [],
        }))
      : clone(defaultState.tickets);
    s.transfers = Array.isArray(v.transfers) ? v.transfers : [];
    s.profile = Object.assign(
      {},
      clone(defaultState.profile),
      v.profile || v.user || {}
    );
    return s;
  }
  let state = readSaved();

  function route() {
    const r = location.hash.replace(/^#/, '');
    return r || '/my-tickets';
  }
  function go(r) {
    location.hash = r;
  }
  function currentCountry() {
    return countries.find(c => c[0] === state.country) || countries[0];
  }
  function dateLabel(d, t) {
    if (!d) return '';
    const x = new Date(d + 'T12:00:00');
    if (Number.isNaN(x.getTime())) return d;
    const day = x
      .toLocaleDateString(undefined, { weekday: 'short' })
      .toUpperCase();
    const mon = x
      .toLocaleDateString(undefined, { month: 'short' })
      .toUpperCase();
    return (
      day +
      ' · ' +
      mon +
      ' ' +
      x.getDate() +
      ', ' +
      x.getFullYear() +
      (t ? ' • ' + timeLabel(t) : '')
    );
  }
  function timeLabel(t) {
    if (!t) return '';
    const [hh, mm] = String(t).split(':').concat('00').slice(0, 2);
    let h = Number(hh);
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + mm + ' ' + ap;
  }
  function img(url) {
    return url || FALLBACK;
  }
  function ticketGlyph() {
    return '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M3 11V4h7M22 4h7v7M29 21v7h-7M10 28H3v-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square"/><path d="M11 9v14M15 9v14M19 9v14M23 9v14" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  }
  function stackedTicketGlyph() {
    return '<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false"><path d="M9 4 28 1.5 33 27 14 30.5Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="miter"/><path d="m13 9 13-1.7M14 13l13-1.7M16 17l10-1.3" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square"/><path d="M4 9 23 6.5 28 32 9 34.5Z" fill="#242424" stroke="currentColor" stroke-width="2.1" stroke-linejoin="miter"/><path d="m9 15 12-1.6M10 19l12-1.6M11 23l12-1.6" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="square"/></svg>';
  }

  function bottom(active) {
    const items = [
      ['/discover', '⌕', 'Discover'],
      ['/for-you', '♥', 'For You'],
      ['/my-tickets', '◇', 'My Tickets'],
      ['/sell', '$', 'Sell'],
      ['/account', '●', 'Account'],
    ];
    return (
      '<nav class="bottom-nav">' +
      items
        .map(
          i =>
            '<button class="nav-item ' +            (i[0] === active ? 'active' : '') +
            '" onclick="go(\'' +
            i[0] +
            '\')"><span class="nav-icon">' +
            i[1] +
            '</span><span class="nav-label">' +
            i[2] +
            '</span></button>'
        )
        .join('') +
      '</nav>'
    );
  }
  function countryButton() {
    const country = currentCountry();
    return '<button class="country-picker-trigger" onclick="openCountryPicker()" aria-label="Change country"><span class="country-flag">' +
      country[1] + '</span></button>';
  }
  function header(title, back = true) {
    const showCountry = title === 'Discover' || title === 'My Events';
    return (
      '<header class="header ' + (title === '' ? 'event-header' : '') + '"><div class="left">' +
      (back ? '<button class="back" onclick="history.back()">‹</button>' : '') +
      '</div><div class="title">' +
      esc(title) + (showCountry ? countryButton() : '') +
      '</div><div class="right">' +
      (title === 'My Events' ? '<button class="help" onclick="showHelp()">Help</button>' :
        title === 'Discover' ? countryButton() : '<button class="help" onclick="showHelp()">Help</button>') +
      '</div></header>'
    );
  }
  function openCountryPicker() {
    const m = el('modal');
    m.innerHTML = '<div class="sheet country-sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Choose your country</span><button class="close" onclick="closeModal()">Done</button></div><div class="country-search-wrap"><input id="countrySearch" class="input" placeholder="Search countries" autocomplete="off"></div><div class="country-list" id="countryList">' + countryRows('') + '</div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
    el('countrySearch').addEventListener('input', e => {
      el('countryList').innerHTML = countryRows(e.target.value);
    });
  }
  function countryRows(query) {
    const q = String(query || '').trim().toLowerCase();
    return countries.filter(c => !q || c[2].toLowerCase().includes(q) || c[0].toLowerCase() === q)
      .map(c => '<button class="country-option ' + (c[0] === state.country ? 'selected' : '') +
        '" onclick="selectCountry(\'' + c[0] + '\')"><span class="country-option-flag">' + c[1] +
        '</span><span>' + esc(c[2]) + '</span><span class="country-code">' + c[0] + '</span></button>').join('');
  }
  function selectCountry(code) {
    if (!countries.some(c => c[0] === code)) return;
    state.country = code;
    save();
    closeModal();
    main();
    toast('Country changed to ' + currentCountry()[2]);
  }
  function render(body, active) {
    el('app').innerHTML =
      '<div class="app"><div class="shell">' +
      body +
      '</div>' +
      bottom(active) +
      '</div>';
  }
  function showHelp() {
    alert('Need help? Use For You to edit your event and tickets.');
  }
  function toast(text) {
    const x = document.createElement('div');
    x.className = 'toast';
    x.textContent = text;
    document.body.appendChild(x);
    setTimeout(() => x.remove(), 2200);
  }

  function myTickets() {
    const upcoming = state.tickets.filter(
      t => new Date((t.date || '9999-12-31') + 'T23:59:59') >= new Date()
    );
    const past = state.tickets.filter(t => !upcoming.includes(t));
    return render(
      header('My Events', false) +
        '<div class="subnav"><button class="subtab active">UPCOMING (' +
        upcoming.length +
        ')</button><button class="subtab" onclick="showPast()">PAST (' +
        past.length +
        ')</button></div>' +
        '<div class="event-list">' +
        (upcoming.length
          ? upcoming.map(eventCard).join('')
          : '<div class="empty"><h2>No upcoming events</h2><p>Add one from For You.</p></div>') +
        '</div>',
      '/my-tickets'
    );
  }
  function showPast() {
    const past = state.tickets.filter(
      t => new Date((t.date || '1900-01-01') + 'T23:59:59') < new Date()
    );
    render(
      header('My Events', false) +
        '<div class="subnav"><button class="subtab" onclick="myTickets()">UPCOMING (' +
        state.tickets.filter(
          t => new Date((t.date || '9999-12-31') + 'T23:59:59') >= new Date()
        ).length +
        ')</button><button class="subtab active">PAST (' +
        past.length +
        ')</button></div>' +
        '<div class="event-list">' +
        (past.length
          ? past.map(eventCard).join('')
          : '<div class="empty"><h2>No past events</h2><p>Your past events will appear here.</p></div>') +
        '</div>',
      '/my-tickets'
    );
  }
  function eventCard(g) {
    return (
      '<article class="event-card">' +
      '<img src="' +
      esc(img(g.image)) +
      '" alt="">' +
      (new Date((g.date || '1900-01-01') + 'T23:59:59') < new Date() ? '<div class="badge">PAST EVENT</div>' : '') +
      '<div class="shade"></div>' +
      '<div class="event-copy">' +
      '<div class="event-date">' +
      esc(dateLabel(g.date, g.time)) +
      '</div>' +
      '<div class="event-title">' +
      esc(g.eventName) +
      '</div>' +
      '<div class="event-venue">' +
      esc(g.venue) +
      (g.location ? ' • ' + esc(g.location) : '') +
      '</div>' +
      '</div>' +
      '<button class="view-button" onclick="go(\'/event/' +
      encodeURIComponent(g.id) +
      '\')"><span class="small-icon">' +
      ticketGlyph() +
      '</span>View Tickets</button>' +
      '</article>'
    );
  }

  function eventPage(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) {
      go('/my-tickets');
      return;
    }
    const count = g.tickets.length;
    return render(
      header('', true) +
        '<main class="content">' +
        '<section class="hero">' +
        '<img src="' +
        esc(img(g.image)) +
        '" alt="">' +
        '<div class="hero-shade"></div>' +
        '<div class="hero-info">' +
        '<div class="hero-date-tab"><span>' +
        esc(dateLabel(g.date, g.time)) +
        '</span></div>' +
        '<div class="hero-main-content">' +
        '<div class="hero-name">' +
        esc(g.eventName) +
        '</div>' +
        '<div class="hero-meta">' +
        esc(g.venue) +
        (g.location ? ' • ' + esc(g.location) : '') +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="hero-count">' +
        stackedTicketGlyph() +
        ' x' +
        count +
        '</div>' +
        '</section>' +
        '<div class="ticket-action"><button onclick="viewTickets(\'' +
        encodeURIComponent(g.id) +
        '\')"><span class="ticket-scan-icon">' + ticketGlyph() + '</span><span>View Tickets</span></button></div>' +
        '<div class="event-tabs"><button class="event-tab active" onclick="document.querySelector(\'.order\').scrollIntoView({behavior:\'smooth\'})">Tickets</button><button class="event-tab" onclick="document.querySelector(\'.extras\').scrollIntoView({behavior:\'smooth\'})">Extras</button></div>' +
        '<section class="order">' +
        '<div class="order-head"><div><div class="order-num">Order #' +
        esc(g.order) +
        '</div><div class="order-sub">x' +
        count +
        ' Ticket' +
        (count === 1 ? '' : 's') +
        '</div></div><button class="dots" onclick="eventMenu(\'' +
        encodeURIComponent(g.id) +
        '\')">⋮</button></div>' +
        g.tickets.map((t, i) => ticketCard(g, t, i)).join('') +
        '<div class="more-options">MORE OPTIONS</div>' +
        '<div class="map"><iframe loading="lazy" title="Map" src="https://www.openstreetmap.org/export/embed.html?bbox=-79.43%2C43.63%2C-79.32%2C43.72&layer=mapnik"></iframe></div>' +
        '<div class="map-actions">' +
        '<button onclick="toast(\'Upgrade options\')">↥ Upgrade</button>' +
        '<button onclick="openTransfer(\'' +
        encodeURIComponent(g.id) +        '\')">↗ Transfer</button>' +
        '<button onclick="startSell(\'' +
        encodeURIComponent(g.id) +
        '\')">⟳ Sell</button>' +
        '</div>' +
        '<a class="directions" target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=' +
        encodeURIComponent(
          g.mapQuery || g.venue + ' ' + g.location || 'venue'
        ) +
        '">Get Directions</a>' +
        '</section>' +
        '<section class="extras">' +
        '<h2>EXTRAS</h2>' +
        '<div class="got-card">' +
        '<div class="got-visual"><img src="' +
        esc(img(g.image)) +
        '" alt=""><div class="got-word">YOU GOT<br>TICKETS!</div></div>' +
        '<div class="share"><h3>Post on Social Media</h3><p>Build hype for the event, and share that you got tickets with your friends and family.</p><button onclick="shareEvent(\'' +
        encodeURIComponent(g.id) +
        '\')">Share You’re Going ↗</button></div>' +
        '</div>' +
        '</section>' +
        '</main>',
      '/my-tickets'
    );
  }
  function ticketCard(g, t, i) {
    const p = state.transfers.find(
      x => x.eventId === g.id && x.ticketIndex === i && x.status === 'pending'
    );
    return (
      '<div class="ticket-card"><div class="ticket-head">' +
      esc(g.extraInfo || 'TICKET') +
      '</div>' +
      '<div class="seats"><div><div class="seat-label">SECTION</div><div class="seat-value">' +
      esc(t.section || '—') +
      '</div></div>' +
      '<div><div class="seat-label">ROW</div><div class="seat-value">' +
      esc(t.row || '—') +
      '</div></div>' +
      '<div><div class="seat-label">SEAT</div><div class="seat-value">' +
      esc(t.seat || '—') +
      '</div></div></div>' +
      (p
        ? '<div class="pending"><span>↗ Transfer Pending: ' +
          esc(p.firstName + ' ' + p.lastName) +
          '</span><button onclick="cancelTransfer(\'' +
          encodeURIComponent(g.id) +
          "'," +
          i +
          ')">Cancel</button></div>'
        : '') +
      '</div>'
    );
  }

  function viewTickets(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    const cards = g.tickets
      .map(
        (t, i) =>
          '<div class="entry-card"><div class="entry-blue">' +
          '<div class="entry-name">' +
          esc(g.eventName) +
          '</div>' +
          '<div class="entry-grid"><div><span>SEC</span><strong>' +
          esc(t.section || '—') +
          '</strong></div><div><span>ROW</span><strong>' +
          esc(t.row || '—') +
          '</strong></div><div><span>SEAT</span><strong>' +
          esc(t.seat || '—') +
          '</strong></div></div>' +
          '<div class="entry-venue">' +
          esc(g.venue) +
          (g.location ? ' • ' + esc(g.location) : '') +
          '</div>' +
          '</div><div class="barcode"></div><div class="barcode-number">' +
          esc(t.barcode || g.order || '') +
          '</div><button class="wallet" onclick="toast(\'Wallet action ready to connect\')">Add to Wallet</button><div class="qr-note">Entry code appears only in View Tickets.</div></div>'
      )
      .join('');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>' +
      g.tickets.length +
      ' Ticket' +
      (g.tickets.length === 1 ? '' : 's') +
      '</span><button class="close" onclick="closeModal()">Done</button></div><div class="entry-wrap">' +
      cards +
      '</div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    const m = el('modal');
    m.className = 'modal';
    m.innerHTML = '';
    m.setAttribute('aria-hidden', 'true');
  }
  function eventMenu(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Event Options</span><button class="close" onclick="closeModal()">Close</button></div><div class="sheet-body"><button class="primary" onclick="editEvent(\'' +
      encodeURIComponent(g.id) +
      '\');closeModal()">Edit Event</button><button class="secondary" onclick="deleteEvent(\'' +
      encodeURIComponent(g.id) +
      '\')">Delete Event</button></div></div>';
    m.classList.add('show');
  }
  function deleteEvent(id) {
    const d = decodeURIComponent(id);
    if (!confirm('Delete this event?')) return;
    state.tickets = state.tickets.filter(t => t.id !== d);
    save();
    closeModal();
    go('/my-tickets');
  }
  function shareEvent(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const text = 'I got tickets for ' + g.eventName + '!';
    if (navigator.share) {
      navigator.share({ title: g.eventName, text }).catch(() => {});
    } else {
      navigator.clipboard
        ?.writeText(text)
        .then(() => toast('Share text copied'));
    }
  }

  function openTransfer(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    const options = g.tickets
      .map(
        (t, i) =>
          '<option value="' +
          i +
          '">Ticket ' +
          (i + 1) +
          ' — Section ' +
          esc(t.section || '—') +
          ' / Row ' +
          esc(t.row || '—') +
          ' / Seat ' +
          esc(t.seat || '—') +
          '</option>'
      )
      .join('');
    m.innerHTML =
      '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>TRANSFER TICKETS</span><button class="close" onclick="closeModal()">Done</button></div>' +
      '<div class="sheet-body"><div class="transfer-row"><label>SELECT TICKET</label><select id="trTicket" class="select">' +
      options +
      '</select></div>' +
      '<div class="transfer-row"><label>FIRST NAME*</label><input id="trFirst" class="input" placeholder="Enter First Name"></div>' +
      '<div class="transfer-row"><label>LAST NAME*</label><input id="trLast" class="input" placeholder="Enter Last Name"></div>' +
      '<div class="transfer-row"><label>EMAIL*</label><input id="trEmail" class="input" type="email" placeholder="Enter Email Address"></div>' +
      '<div class="transfer-row"><label>NOTE</label><textarea id="trNote" class="textarea" placeholder="Add a note"></textarea></div></div>' +
      '<div class="transfer-actions"><button class="back-btn" onclick="closeModal()">Back</button><button id="forwardBtn" class="forward-btn" onclick="submitTransfer(\'' +
      encodeURIComponent(g.id) +
      '\')">Forward Ticket</button></div></div>';
    m.classList.add('show');
    ['trFirst', 'trLast', 'trEmail'].forEach(x =>
      el(x).addEventListener('input', transferReady)
    );
    transferReady();
  }
  function transferReady() {
    const ok =
      el('trFirst')?.value.trim() &&
      el('trLast')?.value.trim() &&
      el('trEmail')?.value.trim();
    el('forwardBtn')?.classList.toggle('ready', !!ok);
  }
  function submitTransfer(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const first = el('trFirst')?.value.trim(),
      last = el('trLast')?.value.trim(),
      email = el('trEmail')?.value.trim(),
      idx = Number(el('trTicket')?.value || 0);
    if (!first || !last || !email) {
      toast('Complete the required fields');
      return;
    }
    state.transfers = state.transfers.filter(
      x =>
        !(x.eventId === g.id && x.ticketIndex === idx && x.status === 'pending')
    );
    state.transfers.push({
      id: uid('transfer'),
      eventId: g.id,
      ticketId: g.tickets[idx]?.id || '',
      ticketIndex: idx,
      firstName: first,
      lastName: last,      email,
      note: el('trNote')?.value || '',
      status: 'pending',
    });
    save();
    closeModal();
    go('/event/' + encodeURIComponent(g.id));
    toast('Transfer Pending');
  }
  function cancelTransfer(id, i) {
    const d = decodeURIComponent(id);
    state.transfers = state.transfers.filter(
      x => !(x.eventId === d && x.ticketIndex === i && x.status === 'pending')
    );
    save();
    eventPage(d);
  }
  function startSell(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    toast('Sell flow ready for connection');
  }

  function discover() {
    render(
      '<div class="discover-page">' +
        '<header class="discover-top"><div class="discover-brand">ticketmaster</div>' + countryButton() + '</header>' +
        '<div class="discover-filters"><button class="filter-choice" onclick="toast(\'Choose a location\')"><span class="filter-symbol">♧</span><span><small>LOCATION</small><strong>Los Angeles, CA</strong></span><b>×</b></button>' +
        '<button class="filter-choice date-choice" onclick="toast(\'Date filters\')"><span class="filter-symbol">▦</span><span><small>DATES</small><strong>All Dates</strong></span><b>›</b></button></div>' +
        '<div class="discover-search"><label>SEARCH</label><div><input class="search" id="discoverSearch" placeholder="Artist, Event or Venue"><span>⌕</span></div></div>' +
        '<div class="category-strip"><button>Concerts</button><button>Sports</button><button>Arts, Theater & Comedy</button><button>Family</button></div>' +
        '<main class="discover-feed">' +
          '<section class="feature-event"><img src="https://images.unsplash.com/photo-1506157786151-b8491531f063?w=1200&q=85" alt="Live concert"><div class="feature-copy"><small>BE THERE FOR THE FINAL BIG TEN CHAMPIONS...</small><h1>UCLA vs Indiana</h1></div></section>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=500&q=85" alt="Rock concert"><div><small>ROCK</small><strong>U2</strong></div></div>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1580748141549-71748dbe0f2b?w=500&q=85" alt="Hockey"><div><small>HOCKEY</small><strong>Anaheim Ducks</strong></div></div>' +
          '<div class="discover-row"><img src="https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=500&q=85" alt="Live event"><div><small>MAKE IT UNFORGETTABLE — GO VIP</small><strong>Cavetown</strong></div></div>' +
          '<section class="feed-section"><h2>RECENTLY VIEWED</h2><button class="recent-pill" onclick="toast(\'Recently viewed events\')">●　BTS　　×</button></section>' +
          '<section class="feed-section"><h2>POPULAR NEAR YOU <a href="#/discover">See All</a></h2><img class="wide-promo" src="https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1000&q=85" alt="Concert audience"><small>POP</small><strong>U2</strong></section>' +
          '<section class="feed-section"><h2>SPORTS <a href="#/discover">See All</a></h2><div class="blue-promo">LOS ANGELES<br><b>CHARGERS</b></div><strong>Los Angeles Chargers</strong></section>' +
          '<section class="feed-section"><h2>ARTS, THEATER & COMEDY <a href="#/discover">See All</a></h2><div class="dark-promo">LIVE ON STAGE</div></section>' +
          '<section class="feed-section"><h2>DISCOVER MORE</h2><p>Find live music, sports, theater and unforgettable experiences.</p></section>' +
        '</main></div>',
      '/discover'
    );
    const box = el('discoverSearch');
    if (box) box.addEventListener('keydown', event => {
      if (event.key === 'Enter') toast('Searching events');
    });
  }
  function forYou(editId) {
    const editing = editId
      ? state.tickets.find(t => t.id === decodeURIComponent(editId))
      : null;
    let g = editing || {
      eventName: '',
      artistName: '',
      venue: '',
      location: '',
      date: '',
      time: '',
      image: '',
      mapQuery: '',
      order: '',
      extraInfo: 'Mobile Ticket',
      tickets: [
        { id: uid('seat'), section: '', row: '', seat: '', barcode: '' },
      ],
    };
    render(
      header(editing ? 'Edit Event' : 'For You', true) +
        '<form class="form" onsubmit="saveEvent(event,\'' +
        (editing ? encodeURIComponent(editing.id) : '') +
        '\')">' +
        '<div class="field"><label>Event Name</label><input id="fName" class="input" required value="' +
        esc(g.eventName) +
        '"></div>' +
        '<div class="field"><label>Artist / Performer</label><input id="fArtist" class="input" value="' +
        esc(g.artistName) +
        '"></div>' +
        '<div class="field"><label>Venue</label><input id="fVenue" class="input" value="' +
        esc(g.venue) +
        '"></div>' +
        '<div class="field"><label>Location</label><input id="fLocation" class="input" value="' +
        esc(g.location) +
        '"></div>' +
        '<div class="field"><label>Date</label><input id="fDate" class="input" type="date" value="' +
        esc(g.date) +
        '"></div>' +
        '<div class="field"><label>Time</label><input id="fTime" class="input" type="time" value="' +
        esc(g.time) +
        '"></div>' +
        '<div class="field"><label>Map Search</label><input id="fMap" class="input" value="' +
        esc(g.mapQuery) +
        '" placeholder="Venue, city, country"></div>' +
        '<div class="field"><label>Order Number</label><input id="fOrder" class="input" value="' +
        esc(g.order) +
        '"></div>' +
        '<div class="field"><label>Ticket Label</label><input id="fExtra" class="input" value="' +
        esc(g.extraInfo) +
        '"></div>' +
        '<div class="field"><label>Event Image</label><input id="fImageFile" class="file-input" type="file" accept="image/*" onchange="previewImage(event)"><input id="fImage" class="input" placeholder="Or paste image URL" value="' +
        (g.image && g.image.startsWith('data:') ? '' : esc(g.image)) +
        '"><div id="imagePreview"></div></div>' +
        '<div class="field"><label>Tickets / Seats</label><div id="seatEditors">' +
        g.tickets.map(seatEditor).join('') +
        '</div><button type="button" class="secondary" onclick="addSeat()">+ Add Another Ticket</button></div>' +
        '<button class="primary" type="submit">' +
        (editing ? 'Save Changes' : 'Add Event / Tickets') +
        '</button>' +
        (editing
          ? '<button type="button" class="secondary" onclick="deleteEventFromForm(\'' +
            encodeURIComponent(editing.id) +
            '\')">Delete Event</button>'
          : '') +
        '</form>',
      '/for-you'
    );
  }
  function seatEditor(t) {
    return (
      '<div class="seat-editor" data-seat="' +
      esc(t.id) +
      '"><button type="button" class="remove" onclick="this.parentElement.remove()">Remove</button>' +
      '<div class="field"><label>Section</label><input class="input sec" value="' +
      esc(t.section) +
      '"></div>' +
      '<div class="field"><label>Row</label><input class="input row" value="' +
      esc(t.row) +
      '"></div>' +
      '<div class="field"><label>Seat</label><input class="input seat" value="' +
      esc(t.seat) +
      '"></div>' +
      '<div class="field"><label>Barcode / Entry Code</label><input class="input code" value="' +
      esc(t.barcode) +
      '"></div></div>'
    );
  }
  function addSeat() {
    const w = el('seatEditors');
    if (w)
      w.insertAdjacentHTML(
        'beforeend',
        seatEditor({
          id: uid('seat'),
          section: '',
          row: '',
          seat: '',
          barcode: '',
        })
      );
  }
  function previewImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const p = el('imagePreview');
      if (p)
        p.innerHTML =
          '<img src="' +
          reader.result +
          '" style="width:100%;height:150px;object-fit:cover;border-radius:8px;margin-top:8px">';
      window.__pickedImage = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function saveEvent(e, id) {
    e.preventDefault();
    const seats = qa('.seat-editor').map(x => ({
      id: x.dataset.seat || uid('seat'),
      section: x.querySelector('.sec')?.value.trim() || '',
      row: x.querySelector('.row')?.value.trim() || '',
      seat: x.querySelector('.seat')?.value.trim() || '',
      barcode: x.querySelector('.code')?.value.trim() || '',
    }));
    let image = window.__pickedImage || el('fImage')?.value.trim() || '';
    const data = {
      eventName: el('fName').value.trim(),
      artistName: el('fArtist').value.trim(),
      venue: el('fVenue').value.trim(),
      location: el('fLocation').value.trim(),
      date: el('fDate').value,
      time: el('fTime').value,
      mapQuery: el('fMap').value.trim(),
      order: el('fOrder').value.trim() || 'ORDER-000001',
      extraInfo: el('fExtra').value.trim() || 'Mobile Ticket',
      image: image || FALLBACK,
      tickets: seats.length
        ? seats
        : [
            {
              id: uid('seat'),
              section: '',
              row: '',
              seat: '',
              barcode: uid('code'),
            },
          ],
    };
    if (id) {      const d = decodeURIComponent(id),
        i = state.tickets.findIndex(x => x.id === d);
      if (i >= 0) state.tickets[i] = Object.assign({ id: d }, data);
    } else state.tickets.push(Object.assign({ id: uid('event') }, data));
    window.__pickedImage = null;
    save();
    go('/my-tickets');
  }
  function editEvent(id) {
    go('/for-you/edit/' + id);
  }
  function deleteEventFromForm(id) {
    if (confirm('Delete this event?')) deleteEvent(id);
  }
  function account() {
    const name = [state.profile.firstName, state.profile.lastName].filter(Boolean).join(' ') || 'Your Account';
    const email = state.profile.email || 'Add your email address';
    render(
      '<header class="account-top"><div class="account-heading">Account</div><div class="account-profile"><h1>' +
        esc(name) + '</h1><p>' + esc(email) + '</p></div></header>' +
      '<main class="account-content">' +
        '<section class="account-section"><h2>Notifications</h2>' +
          '<button class="account-row" onclick="toast(\'You have no new notifications\')"><span class="row-icon">✉</span><span>My Notifications</span><i class="notification-count">1</i><b>›</b></button>' +
          '<div class="account-row"><span class="row-icon">♧</span><span>Receive Notifications?</span><label class="switch"><input type="checkbox" checked><span></span></label></div>' +
        '</section>' +
        '<section class="account-section"><h2>Location Settings</h2>' +
          '<button class="account-row" onclick="editLocation()"><span class="row-icon">♧</span><span>My Location</span><em>Los Angeles, CA</em><b class="edit-mark">♢</b></button>' +
          '<button class="account-row" onclick="openCountryPicker()"><span class="row-icon country-mini">' + currentCountry()[1] + '</span><span>My Country</span><em>' + esc(currentCountry()[2]) + '</em><b class="edit-mark">♢</b></button>' +
          '<div class="account-row"><span class="row-icon">➤</span><span>Location Based Content</span><label class="switch"><input type="checkbox"><span></span></label></div>' +
        '</section>' +
        '<section class="account-section"><h2>Preferences</h2>' +
          '<button class="account-row" onclick="toast(\'Your favorites will appear here\')"><span class="row-icon">♡</span><span>My Favorites</span><b>›</b></button>' +
          '<button class="account-row" onclick="editProfile()"><span class="row-icon">♢</span><span>Edit Details</span><b>›</b></button>' +
          '<button class="account-row" onclick="toast(\'Security settings\')"><span class="row-icon">☑</span><span>Security</span><b>›</b></button>' +
        '</section>' +
      '</main>',
      '/account'
    );
  }
  function editLocation() {
    const value = prompt('Enter your city and region', 'Los Angeles, CA');
    if (value && value.trim()) {
      const row = document.querySelector('.account-section:nth-of-type(2) .account-row');
      if (row) row.querySelector('em').textContent = value.trim();
    }
  }
  function editProfile() {
    const m = el('modal');
    m.innerHTML = '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>Edit Details</span><button class="close" onclick="closeModal()">Done</button></div><div class="sheet-body"><div class="field"><label>First Name</label><input class="input" id="pFirst" value="' + esc(state.profile.firstName) + '"></div><div class="field"><label>Last Name</label><input class="input" id="pLast" value="' + esc(state.profile.lastName) + '"></div><div class="field"><label>Email</label><input class="input" id="pEmail" type="email" value="' + esc(state.profile.email) + '"></div><button class="primary" onclick="saveProfile()">Save Details</button></div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }
  function saveProfile() {
    state.profile.firstName = el('pFirst').value.trim();
    state.profile.lastName = el('pLast').value.trim();
    state.profile.email = el('pEmail').value.trim();
    save();
    closeModal();
    account();
    toast('Profile saved');
  }
  function sellPage() {
    render(
      header('Sell', false) +
        '<main class="content"><div class="section"><h1>Sell Tickets</h1><p>Choose an event from My Events to continue a sale.</p></div></main>',
      '/sell'
    );
  }

  function main() {
    const r = route();
    if (r === '/discover') return discover();
    if (r === '/for-you') return forYou();
    if (r === '/account') return account();
    if (r === '/sell') return sellPage();
    if (r.startsWith('/for-you/edit/'))
      return forYou(r.slice('/for-you/edit/'.length));
    if (r.startsWith('/event/')) return eventPage(r.slice('/event/'.length));
    return myTickets();
  }

  window.openCountryPicker = openCountryPicker;
  window.selectCountry = selectCountry;
  window.editLocation = editLocation;
  window.editProfile = editProfile;
  window.go = go;
  window.myTickets = myTickets;
  window.showPast = showPast;
  window.viewTickets = viewTickets;
  window.closeModal = closeModal;
  window.eventMenu = eventMenu;
  window.deleteEvent = deleteEvent;
  window.shareEvent = shareEvent;
  window.openTransfer = openTransfer;
  window.transferReady = transferReady;
  window.submitTransfer = submitTransfer;
  window.cancelTransfer = cancelTransfer;
  window.startSell = startSell;
  window.discover = discover;
  window.forYou = forYou;
  window.addSeat = addSeat;
  window.previewImage = previewImage;
  window.saveEvent = saveEvent;
  window.editEvent = editEvent;
  window.deleteEventFromForm = deleteEventFromForm;
  window.account = account;
  window.saveProfile = saveProfile;
  window.sellPage = sellPage;
  window.showHelp = showHelp;

  window.addEventListener('hashchange', main);
  document.addEventListener('DOMContentLoaded', main);
  main();
  save();
})();
