// Публичные настройки подставляются в копию сайта при публикации.
const token = 'phc_vrvt8bojmBroiKzFfQjcvuVRH6XSfj4HRzLHbCByaYse';
const host = 'https://us.i.posthog.com';
const pages = {'/': 'home', '/timer/': 'timer', '/yin-yoga-timer/': 'yin'};
const consentKey = 'yb.analytics';
const visitKey = 'yb.visit';
const lifetime = 30 * 60 * 1000;

function source() {
  if (!document.referrer) return 'direct';
  const ref = new URL(document.referrer);
  if (ref.origin === location.origin) return 'internal';
  if (/^(www\.)?google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/.test(ref.hostname)) return 'google';
  if (/(^|\.)(bing\.com|duckduckgo\.com|yahoo\.com|yandex\.ru)$/.test(ref.hostname)) return 'search';
  return 'referral';
}

function device() {
  if (/iPhone/.test(navigator.userAgent)) return 'iphone';
  if (/iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ipad';
  return /Android/.test(navigator.userAgent) ? 'android' : 'other';
}

function visit(page) {
  let current;
  try {
    current = JSON.parse(sessionStorage.getItem(visitKey));
  } catch {
    // Повреждённую запись заменяем новым визитом.
  }
  const now = Date.now();
  if (!current || now - current.last >= lifetime || now < current.last) {
    current = {id: crypto.randomUUID(), entry: page, source: source()};
  }
  current.last = now;
  sessionStorage.setItem(visitKey, JSON.stringify(current));
  return current;
}

function track(event, extra = {}) {
  try {
    if (localStorage.getItem(consentKey) !== 'yes') return;
    const page = pages[location.pathname];
    const current = visit(page);
    const payload = {
      api_key: token, event, distinct_id: current.id, timestamp: new Date(current.last).toISOString(),
      properties: {
        website: 'yogabell.app', page, entry_page: current.entry, entry_source: current.source,
        device_family: device(), ...extra,
        $process_person_profile: false, $geoip_disable: true, $ip: '127.0.0.1'
      }
    };
    // Не задерживаем переход в магазин, не передаём адрес страницы и cookies.
    fetch(host + '/i/v0/e/', {
      method: 'POST', body: JSON.stringify(payload), keepalive: true,
      credentials: 'omit', referrerPolicy: 'no-referrer'
    }).catch(() => {});
  } catch {
    // Ошибки хранилища и сети не должны влиять на таймер и навигацию.
  }
}

function setup() {
  if (location.origin !== 'https://yogabell.app' || !pages[location.pathname]
      || !token.startsWith('phc_') || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  const panel = document.querySelector('#analytics');
  const settings = document.querySelector('#analytics-settings');
  const choice = localStorage.getItem(consentKey);
  let editing = false;
  const show = () => {
    editing = true;
    panel.hidden = false;
    panel.querySelector('button').focus();
  };
  settings.hidden = false;
  settings.addEventListener('click', show);
  panel.addEventListener('click', e => {
    const value = e.target.dataset.choice;
    if (!value) return;
    try {
      const wasEnabled = localStorage.getItem(consentKey) === 'yes';
      localStorage.setItem(consentKey, value);
      if (value === 'no') sessionStorage.removeItem(visitKey);
      if (!wasEnabled && value === 'yes') track('website_page_viewed');
    } finally {
      panel.hidden = true;
      if (editing) settings.focus();
      editing = false;
    }
  });
  window.addEventListener('storage', e => {
    if (e.key !== consentKey && e.key !== null) return;
    panel.hidden = Boolean(e.newValue);
    if (e.newValue !== 'yes') sessionStorage.removeItem(visitKey);
  });
  panel.hidden = Boolean(choice);
  track('website_page_viewed');
  document.addEventListener('timer-started', () => track('website_timer_started'));
  function storeClick(e) {
    const link = e.target.closest('a[data-store]');
    if (link) track('app_store_clicked', {placement: link.dataset.store});
  }
  document.addEventListener('click', storeClick);
  document.addEventListener('auxclick', e => { if (e.button === 1) storeClick(e); });
}

try {
  setup();
} catch {
  // При запрете доступа к хранилищу оставляем аналитику выключенной.
}
