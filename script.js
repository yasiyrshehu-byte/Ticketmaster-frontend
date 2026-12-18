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
  const regionNames = typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : { of: code => code };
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
  function storageGet(kind, key) {
    try { return window[kind].getItem(key); } catch (e) { return null; }
  }
  function storageSet(kind, key, value) {
    try {
      window[kind].setItem(key, value);
      return true;
    } catch (e) {
      return false;
    }
  }
  function save() {
    try {
      const serialized = JSON.stringify(state);
      if (!storageSet('localStorage', KEY, serialized)) return false;
      return storageGet('localStorage', KEY) === serialized;
    } catch (e) {
      return false;
    }
  }
  function readSaved() {
    const keys = [KEY, ...LEGACY_KEYS];
    for (const k of keys) {
      try {
        const v = JSON.parse(storageGet('localStorage', k) || '');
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
          ticketType: t.ticketType || t.type || '',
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
                ticketType: x.ticketType || x.type || '',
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

  const THEME_KEY = 'ticketwaves_theme';
  function currentTheme() {
    return storageGet('localStorage', THEME_KEY) === 'dark' ? 'dark' : 'light';
  }
  function applyTheme() {
    const app = el('app');
    if (app) app.classList.toggle('theme-dark', currentTheme() === 'dark');
    const toggle = el('themeToggle');
    if (toggle) {
      toggle.textContent = currentTheme() === 'dark' ? '☀️ Switch to Light Mode' : '🌙 Switch to Dark Mode';
      toggle.setAttribute('aria-pressed', currentTheme() === 'dark' ? 'true' : 'false');
    }
  }
  function toggleTheme() {
    storageSet('localStorage', THEME_KEY, currentTheme() === 'dark' ? 'light' : 'dark');
    applyTheme();
  }
  function themeControl() {
    return '<div class="theme-control"><span><strong>Appearance</strong><small>Choose how TicketWAVES looks</small></span><button id="themeToggle" class="theme-toggle" type="button" onclick="toggleTheme()" aria-pressed="' + (currentTheme() === 'dark' ? 'true' : 'false') + '">' + (currentTheme() === 'dark' ? '☀️ Switch to Light Mode' : '🌙 Switch to Dark Mode') + '</button></div>';
  }

  function route() {
    const r = location.hash.replace(/^#/, '');
    return r || '/my-tickets';
  }
  function go(r) {
    location.hash = r;
  }
  // Country-driven interface translation. The Google Translate website widget
  // translates all visible UI text without requiring a private API key in this public repo.
  const countryLanguages = {
    ES:'es',MX:'es',AR:'es',BO:'es',CL:'es',CO:'es',CR:'es',CU:'es',DO:'es',EC:'es',SV:'es',GQ:'es',GT:'es',HN:'es',NI:'es',PA:'es',PY:'es',PE:'es',UY:'es',VE:'es',
    FR:'fr',BE:'fr',MC:'fr',SN:'fr',CI:'fr',ML:'fr',NE:'fr',BF:'fr',BJ:'fr',TG:'fr',CD:'fr',CG:'fr',GA:'fr',GN:'fr',HT:'fr',LU:'fr',
    DE:'de',AT:'de',LI:'de',CH:'de',
    JP:'ja',CN:'zh-CN',TW:'zh-TW',HK:'zh-TW',SA:'ar',AE:'ar',EG:'ar',QA:'ar',KW:'ar',BH:'ar',OM:'ar',JO:'ar',LB:'ar',IQ:'ar',YE:'ar',MA:'ar',DZ:'ar',TN:'ar',LY:'ar',SD:'ar',
    BR:'pt',PT:'pt',IT:'it',NL:'nl',KR:'ko',RU:'ru',UA:'uk',TR:'tr',IN:'hi',PK:'ur',BD:'bn',TH:'th',VN:'vi',ID:'id',MY:'ms',PH:'tl',IR:'fa',IL:'he',GR:'el',PL:'pl',SE:'sv',NO:'no',DK:'da',FI:'fi',CZ:'cs',RO:'ro',HU:'hu',BG:'bg',HR:'hr',SK:'sk',SI:'sl',IE:'en',GB:'en',US:'en',CA:'en',AU:'en',NZ:'en',ZA:'en',NG:'en',GH:'en',KE:'en',UG:'en',TZ:'sw'
  };
  const translateLanguages = 'af,sq,am,ar,hy,az,eu,be,bn,bs,bg,ca,ceb,zh-CN,zh-TW,co,hr,cs,da,nl,en,eo,et,tl,fi,fr,fy,gl,ka,de,el,gu,ht,ha,haw,he,hi,hmn,hu,is,ig,id,ga,it,ja,jw,kn,kk,km,ko,ku,ky,lo,la,lv,lt,lb,mk,mg,ms,ml,mt,mi,mr,mn,my,ne,no,ny,or,ps,fa,pl,pt,pa,ro,ru,sm,gd,sr,st,sn,sd,si,sk,sl,so,es,su,sw,sv,tg,ta,te,th,tr,uk,ur,uz,vi,cy,xh,yi,yo,zu';
  function selectedLanguage() {
    return countryLanguages[state.country] || 'en';
  }
  function setTranslationCookie(lang) {
    try {
      document.cookie = 'googtrans=/en/' + lang + ';path=/;SameSite=Lax';
    } catch (e) {}
  }
  function syncGoogleTranslation() {
    const lang = selectedLanguage();
    setTranslationCookie(lang);
    const combo = document.querySelector('.goog-te-combo');
    if (combo && combo.value !== lang) {
      combo.value = lang;
      combo.dispatchEvent(new Event('change'));
    } else if (combo && lang !== 'en') {
      combo.dispatchEvent(new Event('change'));
    }
  }
  function queueGoogleTranslation() {
    if (selectedLanguage() === 'en') {
      setTranslationCookie('en');
    }
    window.setTimeout(syncGoogleTranslation, 650);
  }
  window.googleTranslateElementInit = function () {
    try {
      if (!window.google || !google.translate || !google.translate.TranslateElement) return;
      new google.translate.TranslateElement({
        pageLanguage: 'en',
        includedLanguages: translateLanguages,
        autoDisplay: false,
        multilanguagePage: true
      }, 'ticketwaves-google-translate');
      window.setTimeout(syncGoogleTranslation, 900);
    } catch (e) {
      // The app remains fully usable in English if the translation service is unavailable.
    }
  };
  function loadGoogleTranslation() {
    if (!document.getElementById('ticketwaves-google-translate')) {
      const host = document.createElement('div');
      host.id = 'ticketwaves-google-translate';
      host.setAttribute('aria-hidden', 'true');
      host.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);left:-9999px;top:-9999px';
      document.body.appendChild(host);
    }
    setTranslationCookie(selectedLanguage());
    if (!document.querySelector('script[data-ticketwaves-translate]')) {
      const script = document.createElement('script');
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      script.setAttribute('data-ticketwaves-translate', 'true');
      script.onerror = function () {
        // Keep the original interface available when a network or ad-blocking rule blocks translation.
      };
      document.head.appendChild(script);
    } else {
      queueGoogleTranslation();
    }
  }

  // Google Translate injects its own banner and helper frames asynchronously.
  // Keep the translation engine, but continuously suppress all user-facing controls.
  function hideGoogleTranslateInterface() {
    const selectors = [
      'iframe.goog-te-banner-frame',
      '.goog-te-banner-frame',
      '.goog-te-menu-frame',
      '.goog-te-balloon-frame',
      '.goog-te-gadget',
      '.goog-te-gadget-simple',
      '.goog-te-spinner-pos',
      '#goog-gt-tt',
      '.goog-tooltip',
      '.VIpgJd-ZVi9od-ORHb-OEVmcd',
      '.VIpgJd-ZVi9od-l4eHX-hSRGPd',
      '.VIpgJd-ZVi9od-ORHb',
      '.VIpgJd-ZVi9od-aZ2wEe-wOHMyf',
      'body > .skiptranslate',
      '.skiptranslate > iframe'
    ];
    selectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(node => {
        node.style.setProperty('display', 'none', 'important');
        node.style.setProperty('visibility', 'hidden', 'important');
        node.style.setProperty('opacity', '0', 'important');
        node.style.setProperty('pointer-events', 'none', 'important');
        node.style.setProperty('width', '0', 'important');
        node.style.setProperty('height', '0', 'important');
        node.style.setProperty('max-height', '0', 'important');
        if (node.tagName === 'IFRAME') node.setAttribute('aria-hidden', 'true');
      });
    });
    document.documentElement.style.setProperty('top', '0', 'important');
    document.body.style.setProperty('top', '0', 'important');
    document.body.style.setProperty('margin-top', '0', 'important');
    document.body.style.setProperty('position', 'static', 'important');
  }
  function installGoogleTranslateUiGuard() {
    if (window.__ticketwavesTranslateUiGuard) {
      hideGoogleTranslateInterface();
      return;
    }
    window.__ticketwavesTranslateUiGuard = true;
    hideGoogleTranslateInterface();
    const observer = new MutationObserver(() => hideGoogleTranslateInterface());
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });
    window.addEventListener('load', hideGoogleTranslateInterface);
    window.addEventListener('resize', hideGoogleTranslateInterface);
    window.setInterval(hideGoogleTranslateInterface, 700);
  }
  installGoogleTranslateUiGuard();


  function currentCountry() {
    return countries.find(c => c[0] === state.country) || countries[0];
  }
  function dateLabel(d, t) {
    if (!d) return '';
    const x = new Date(d + 'T12:00:00');
    if (Number.isNaN(x.getTime())) return d;
    const locale = ({es:'es',fr:'fr',de:'de',ja:'ja', 'zh-CN':'zh-CN', 'zh-TW':'zh-TW', ar:'ar',pt:'pt',it:'it',nl:'nl',ko:'ko',ru:'ru',uk:'uk',tr:'tr',hi:'hi',ur:'ur',bn:'bn',th:'th',vi:'vi',id:'id',ms:'ms',fa:'fa',he:'he',el:'el',pl:'pl',sv:'sv',no:'no',da:'da',fi:'fi',cs:'cs',ro:'ro',hu:'hu',bg:'bg',hr:'hr',sk:'sk',sl:'sl',sw:'sw'})[selectedLanguage()] || 'en';
    const day = x
      .toLocaleDateString(locale, { weekday: 'short' })
      .toUpperCase();
    const mon = x
      .toLocaleDateString(locale, { month: 'short' })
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
      ['/discover', 'Discover', '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="13.2" cy="13.2" r="9.1" fill="#DCE8F8" stroke="currentColor" stroke-width="2.5"/><path d="m20 20 8 8" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="13.2" cy="13.2" r="4.3" fill="#EAF1FA"/></svg>'],
      ['/for-you', 'For You', '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 27.1 5.1 16.8C-1.2 10.8 7.7 2.3 14 8.1l2 1.9 2-1.9c6.3-5.8 15.2 2.7 8.9 8.7Z" fill="#C8C9CD"/><path d="M16 27.1 5.1 16.8C2.8 14.6 2.5 11.6 4 9.3c2.4-3.6 7.1-3.9 10-.9l2 1.9Z" fill="#AEB0B5"/></svg>'],
      ['/my-tickets', 'My Tickets', '<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false"><g transform="rotate(-11 18 18)"><path d="M12 3.8h17a2 2 0 0 1 2 2v7a3.2 3.2 0 0 0 0 6.4v7a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2v-7a3.2 3.2 0 0 0 0-6.4v-7a2 2 0 0 1 2-2Z" fill="#C8C9CD"/><path d="M7 8.5h17a2 2 0 0 1 2 2v5a3.2 3.2 0 0 0 0 6.4v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a3.2 3.2 0 0 0 0-6.4v-5a2 2 0 0 1 2-2Z" fill="#AEB0B5"/><path d="M12 12v13m4-13v13m4-13v13" stroke="#F4F4F5" stroke-width="1.3" stroke-dasharray="1.8 1.8"/></g></svg>'],
      ['/sell', 'Sell', '<svg viewBox="0 0 36 32" aria-hidden="true" focusable="false"><path d="M5 5.5 29 3l2.5 21L7.5 26.5Z" fill="#C8C9CD"/><path d="M3.5 8 27.5 5.5 30 26.5 6 29Z" fill="#AEB0B5"/><path d="M8 11.5 24 9.8l1.2 12-16 1.7Z" fill="none" stroke="#F4F4F5" stroke-width="1.3"/><circle cx="16.5" cy="17.1" r="4.1" fill="#F4F4F5"/><circle cx="16.5" cy="17.1" r="2.1" fill="#AEB0B5"/><path d="m25.5 6 4-2.5v5.2M6 29l-3 1v-5" fill="none" stroke="#AEB0B5" stroke-width="1.4" stroke-linejoin="round"/></svg>'],
      ['/account', 'Account', '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="10.2" r="6.1" fill="currentColor"/><path d="M4.2 27.8c.4-6.1 5.4-10.2 11.8-10.2s11.4 4.1 11.8 10.2c.1 1-.7 1.8-1.7 1.8H5.9c-1 0-1.8-.8-1.7-1.8Z" fill="currentColor"/></svg>']
    ];
    return (
      '<nav class="bottom-nav" aria-label="Main navigation">' +
      items.map((item, index) =>
        '<button type="button" class="nav-item ' + (item[0] === active ? 'active' : '') +
        '" aria-label="' + item[1] + '" data-route="' + item[0] + '" onclick="go(this.dataset.route)">' +
        '<span class="nav-icon">' + item[2] +
        (index === 4 ? '<span class="nav-notification" aria-label="1 notification">1</span>' : '') +
        '</span><span class="nav-label">' + item[1] + '</span></button>'
      ).join('') +
      '</nav>'
    );
  }
  function countryButton() {
    const country = currentCountry();
    return '<button class="country-picker-trigger" onclick="openCountryPicker()" aria-label="Change country"><span class="country-flag"><span class="country-flag-inner">' +
      country[1] + '</span></span></button>';
  }
  function header(title, back = true) {
    const showCountry = title === 'Discover' || title === 'My Events';
    return (
      '<header class="header ' + (title === '' ? 'event-header' : '') + '"><div class="left">' +
      (back ? '<button class="back" onclick="history.back()">‹</button>' : '') +
      '</div><div class="title">' +
      esc(title) + (showCountry && title !== 'Discover' ? countryButton() : '') +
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
    setTranslationCookie(selectedLanguage());
    closeModal();
    main();
    queueGoogleTranslation();
    toast('Country changed to ' + currentCountry()[2]);
  }
  function render(body, active) {
    applyTheme();
    const ticketDetailPage = route().startsWith('/event/');
    el('app').innerHTML =
      '<div class="app"><div class="shell">' +
      body +
      '</div>' +
      (ticketDetailPage ? '' : bottom(active)) +
      '</div>';
    applyTheme();
    queueGoogleTranslation();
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
        '<div class="map"><iframe loading="lazy" title="Map showing ' + esc(g.venue || 'event venue') + '" src="https://maps.google.com/maps?q=' +
        encodeURIComponent(g.mapQuery || [g.venue, g.location].filter(Boolean).join(', ') || g.eventName) +
        '&output=embed" referrerpolicy="no-referrer-when-downgrade"></iframe></div>' +
        '<a class="directions" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' +
        encodeURIComponent(g.mapQuery || [g.venue, g.location].filter(Boolean).join(', ') || g.eventName) +
        '">Get Directions <span aria-hidden="true">↗</span></a>' +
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
        '<nav class="floating-ticket-actions" aria-label="Ticket actions">' +
        '<button class="ticket-action-item muted" type="button" onclick="openUpgrade(\'' + encodeURIComponent(g.id) + '\')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6.5 10.5 12 5l5.5 5.5"/></svg><span>Upgrade</span></button>' +
        '<button class="ticket-action-item transfer" type="button" onclick="openTransfer(\'' + encodeURIComponent(g.id) + '\')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg><span>Transfer</span></button>' +
        '<button class="ticket-action-item muted" type="button" onclick="startSell(\'' + encodeURIComponent(g.id) + '\')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4.8 9a7.5 7.5 0 0 1 12.7-2L20 12M4 17v-5h5m10.2 3a7.5 7.5 0 0 1-12.7 2L4 12"/></svg><span>Sell</span></button>' +
        '</nav>' +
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
    const tickets = Array.isArray(g.tickets) ? g.tickets : [];
    if (!tickets.length) {
      toast('No individual tickets are attached to this event yet.');
      return;
    }
    const m = el('modal');
    let activeIndex = 0;

    function displayDate(value) {
      if (!value) return '';
      const d = new Date(value + (String(value).length === 10 ? 'T12:00:00' : ''));
      if (Number.isNaN(d.getTime())) return String(value);
      return new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(d);
    }
    function barcodeMarkup(value) {
      const token = String(value || '');
      let seed = 2166136261;
      for (let i = 0; i < token.length; i++) {
        seed ^= token.charCodeAt(i);
        seed = Math.imul(seed, 16777619);
      }
      function random() {
        seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
        return (seed >>> 0) / 4294967296;
      }
      const width = 300, height = 58;
      let shapes = '';
      let x = 20;
      while (x < 280) {
        const barW = random() > .76 ? 3 : (random() > .45 ? 2 : 1);
        const gap = random() > .82 ? 2 : 1;
        if (random() > .13) {
          const y = random() > .86 ? Math.floor(random() * 5) : 0;
          const h = random() > .86 ? height - y - Math.floor(random() * 5) : height;
          shapes += '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + h + '" fill="#080808"/>';
          if (barW > 1 && random() > .78) {
            const cutY = 12 + Math.floor(random() * 30);
            shapes += '<rect x="' + x + '" y="' + cutY + '" width="' + barW + '" height="2" fill="#fff"/>';
          }
        }
        x += barW + gap;
      }
      // Distinctive thick outer guards and fine companion bars.
      shapes += '<rect x="1" y="0" width="7" height="58" fill="#080808"/>';
      shapes += '<rect x="10" y="0" width="2" height="58" fill="#080808"/>';
      shapes += '<rect x="14" y="0" width="2" height="58" fill="#080808"/>';
      shapes += '<rect x="284" y="0" width="7" height="58" fill="#080808"/>';
      shapes += '<rect x="294" y="0" width="2" height="58" fill="#080808"/>';
      shapes += '<rect x="298" y="0" width="1" height="58" fill="#080808"/>';
      return '<svg class="ticket-barcode-art" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" role="img" aria-label="Ticket barcode pattern">' + shapes + '</svg>';
    }
    function render() {
      const t = tickets[activeIndex];
      const eventTitle = g.eventName || g.artistName || 'Your Event';
      const date = displayDate(g.date);
      const time = g.time || '';
      const ticketType = t.ticketType || t.type || g.ticketType || g.extraInfo || 'Standard Ticket';
      const credential = t.barcode || t.credential || t.id || (g.order + '-' + (activeIndex + 1));
      m.innerHTML =
        '<section class="immersive-ticket" aria-label="Ticket ' + (activeIndex + 1) + ' of ' + tickets.length + '">' +
          '<header class="immersive-ticket-header">' +
            '<button class="immersive-ticket-close" type="button" aria-label="Close ticket">×</button>' +
            '<div class="immersive-ticket-heading"><div class="immersive-ticket-event">' + esc(eventTitle) + '</div>' +
            '<div class="immersive-ticket-subtitle">' + esc([date, time].filter(Boolean).join(' • ') + (g.venue ? (date || time ? ' - ' : '') + g.venue : '')) + '</div></div>' +
          '</header>' +
          '<div class="immersive-ticket-scene" style="--ticket-photo:url(&quot;' + esc(g.image || FALLBACK) + '&quot;)">' +
            '<div class="immersive-ticket-shade"></div>' +
            '<div class="immersive-ticket-info">' +
              '<h1>' + esc(ticketType) + '</h1>' +
              '<div class="immersive-ticket-seats">' +
                '<div><span>SEC</span><strong>' + esc(t.section || '—') + '</strong></div>' +
                '<div><span>ROW</span><strong>' + esc(t.row || '—') + '</strong></div>' +
                '<div><span>SEAT</span><strong>' + esc(t.seat || '—') + '</strong></div>' +
              '</div>' +
            '</div>' +
            '<div class="immersive-ticket-code-panel">' +
              '<div class="immersive-ticket-barcode">' + barcodeMarkup(credential) + '<span class="immersive-ticket-beam"></span></div>' +
              '<div class="immersive-ticket-security">Screenshots won’t get you in.</div>' +
            '</div>' +
            '<div class="immersive-ticket-position">' + (activeIndex + 1) + ' of ' + tickets.length + '</div>' +
            (tickets.length > 1 ? '<button class="immersive-ticket-nav immersive-ticket-prev" type="button" aria-label="Previous ticket">‹</button><button class="immersive-ticket-nav immersive-ticket-next" type="button" aria-label="Next ticket">›</button>' : '') +
          '</div>' +
        '</section>';
      m.querySelector('.immersive-ticket-close').addEventListener('click', closeModal);
      const prev = m.querySelector('.immersive-ticket-prev');
      const next = m.querySelector('.immersive-ticket-next');
      if (prev) prev.addEventListener('click', () => { activeIndex = (activeIndex - 1 + tickets.length) % tickets.length; render(); });
      if (next) next.addEventListener('click', () => { activeIndex = (activeIndex + 1) % tickets.length; render(); });
      const scene = m.querySelector('.immersive-ticket-scene');
      let startX = null;
      scene.addEventListener('pointerdown', e => { startX = e.clientX; });
      scene.addEventListener('pointerup', e => {
        if (startX === null) return;
        const delta = e.clientX - startX;
        startX = null;
        if (Math.abs(delta) < 45 || tickets.length < 2) return;
        activeIndex = delta < 0 ? Math.min(tickets.length - 1, activeIndex + 1) : Math.max(0, activeIndex - 1);
        render();
      });
      scene.addEventListener('pointercancel', () => { startX = null; });
    }
    render();
    m.className = 'modal show immersive-ticket-modal';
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
    const note = el('trNote')?.value || '';
    const ticket = g.tickets[idx];
    const m = el('modal');
    m.innerHTML = '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>REVIEW TRANSFER</span><button class="close" onclick="openTransfer(\'' + encodeURIComponent(g.id) + '\')">Back</button></div><div class="sheet-body"><div class="workflow-summary"><strong>' + esc(g.eventName) + '</strong><p>Ticket ' + (idx + 1) + ' · Section ' + esc(ticket.section || '—') + ' · Row ' + esc(ticket.row || '—') + ' · Seat ' + esc(ticket.seat || '—') + '</p><p>Recipient: ' + esc(first + ' ' + last) + '<br>' + esc(email) + '</p>' + (note ? '<p>Note: ' + esc(note) + '</p>' : '') + '</div><p class="workflow-notice">This demo stores a local transfer request only. It does not send a ticket or contact the ticket provider.</p><button class="primary" onclick="confirmTransfer(\'' + encodeURIComponent(g.id) + '\',' + idx + ',\'' + encodeURIComponent(first) + '\',\'' + encodeURIComponent(last) + '\',\'' + encodeURIComponent(email) + '\',\'' + encodeURIComponent(note) + '\')">Save Transfer Request</button></div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }
  function confirmTransfer(id, idx, first, last, email, note) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g || !g.tickets[idx]) return;
    state.transfers = state.transfers.filter(x => !(x.eventId === g.id && x.ticketIndex === idx && x.status === 'pending'));
    state.transfers.push({id:uid('transfer'),eventId:g.id,ticketId:g.tickets[idx].id || '',ticketIndex:idx,firstName:decodeURIComponent(first),lastName:decodeURIComponent(last),email:decodeURIComponent(email),note:decodeURIComponent(note),status:'pending',localOnly:true});
    save();
    closeModal();
    go('/event/' + encodeURIComponent(g.id));
    toast('Local transfer request saved');
  }
  function openUpgrade(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    if (!g) return;
    const m = el('modal');
    m.innerHTML = '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>UPGRADE TICKETS</span><button class="close" onclick="closeModal()">Done</button></div><div class="sheet-body"><div class="workflow-summary"><strong>' + esc(g.eventName) + '</strong><p>' + g.tickets.length + ' ticket(s) in your order</p><p>Current seats: ' + g.tickets.map(t => 'Section ' + esc(t.section || '—') + ', Row ' + esc(t.row || '—') + ', Seat ' + esc(t.seat || '—')).join('<br>') + '</p></div><div class="workflow-notice">Upgrade inventory and price differences must come from your ticket provider. No provider connection is configured for this site, so available seats and prices cannot be verified and no upgrade can be submitted.</div><button class="secondary" onclick="closeModal()">Close</button></div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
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
    const m = el('modal');
    const options = g.tickets.map((t,i) => '<option value="' + i + '">Ticket ' + (i+1) + ' — Section ' + esc(t.section || '—') + ' / Row ' + esc(t.row || '—') + ' / Seat ' + esc(t.seat || '—') + '</option>').join('');
    m.innerHTML = '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>SELL TICKETS</span><button class="close" onclick="closeModal()">Done</button></div><div class="sheet-body"><div class="transfer-row"><label>SELECT TICKET</label><select id="sellTicket" class="select">' + options + '</select></div><div class="transfer-row"><label>ASKING PRICE</label><input id="sellPrice" class="input" type="number" min="0" step="0.01" placeholder="Enter amount"></div><div class="workflow-notice">Marketplace connection is not configured. Fees, payout, eligibility and listing status cannot be verified. You can review your intended price, but this will not publish a listing or sell your ticket.</div><button class="primary" onclick="reviewSale(\'' + encodeURIComponent(g.id) + '\')">Review Price</button></div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
  }
  function reviewSale(id) {
    const g = state.tickets.find(x => x.id === decodeURIComponent(id));
    const idx = Number(el('sellTicket')?.value || 0);
    const price = Number(el('sellPrice')?.value);
    if (!g || !g.tickets[idx] || !Number.isFinite(price) || price <= 0) { toast('Enter a valid asking price'); return; }
    const m = el('modal');
    const t = g.tickets[idx];
    m.innerHTML = '<div class="sheet"><div class="sheet-handle"></div><div class="sheet-head"><span>REVIEW SALE</span><button class="close" onclick="startSell(\'' + encodeURIComponent(g.id) + '\')">Back</button></div><div class="sheet-body"><div class="workflow-summary"><strong>' + esc(g.eventName) + '</strong><p>Ticket ' + (idx+1) + ' · Section ' + esc(t.section || '—') + ' · Row ' + esc(t.row || '—') + ' · Seat ' + esc(t.seat || '—') + '</p><p>Intended asking price: <strong>' + esc(price.toFixed(2)) + '</strong></p><p>Marketplace fees: Not available<br>Estimated payout: Cannot be calculated</p></div><div class="workflow-notice">Review only. No listing has been created and no ticket has been sold.</div><button class="secondary" onclick="closeModal()">Close</button></div></div>';
    m.classList.add('show');
    m.setAttribute('aria-hidden', 'false');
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
    if (storageGet('sessionStorage', FOR_YOU_UNLOCKED_KEY) !== 'true') {
      render(
        header('For You', true) +
          '<main class="content">' + themeControl() + '<section class="for-you-lock">' +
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
        themeControl() +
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
      storageSet('sessionStorage', FOR_YOU_UNLOCKED_KEY, 'true');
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
      const source = new Image();
      source.onload = () => {
        try {
          const maxSide = 1400;
          const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(source.width * scale));
          canvas.height = Math.max(1, Math.round(source.height * scale));
          canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/jpeg', 0.76);
          const p = el('imagePreview');
          if (p) p.innerHTML = '<img src="' + compressed + '" style="width:100%;height:150px;object-fit:cover;border-radius:8px;margin-top:8px">';
          window.__pickedImage = compressed;
        } catch (err) {
          toast('Could not process this image. Please try another one.');
        }
      };
      source.onerror = () => toast('Could not read this image. Please try another one.');
      source.src = reader.result;
    };
    reader.onerror = () => toast('Could not read this image. Please try another one.');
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
    const previousTickets = state.tickets.slice();
    if (id) {
      const d = decodeURIComponent(id);
      const i = state.tickets.findIndex(x => x.id === d);
      if (i < 0) {
        toast('This event could not be found. Your changes were not saved.');
        return;
      }
      state.tickets[i] = Object.assign({ id: d }, data);
    } else {
      state.tickets.push(Object.assign({ id: uid('event') }, data));
    }
    if (!save()) {
      state.tickets = previousTickets;
      toast('Save failed: your browser storage is full or unavailable. Try a smaller image and save again.');
      return;
    }
    window.__pickedImage = null;
    toast('Changes saved');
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

  window.toggleTheme = toggleTheme;
  window.toggleTheme = toggleTheme;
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
  window.confirmTransfer = confirmTransfer;
  window.openUpgrade = openUpgrade;
  window.reviewSale = reviewSale;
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
  loadGoogleTranslation();
  main();
  save();
})();
