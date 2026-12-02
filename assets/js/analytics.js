/* Google Analytics 4 with Consent Mode v2.
   - Visitors in the EEA, UK and Switzerland start with analytics cookies off (Google applies this by region)
     and see a small banner. Everyone else is counted normally.
   - Outbound link clicks, scrolls and file downloads come from GA's Enhanced measurement (on by default).
   - Email link clicks are sent as an "email_click" event. */
(function () {
  var GA_ID = 'G-CT3P94QQZY'; // Measurement ID from analytics.google.com
  var KEY = 'consent';        // localStorage: 'granted' | 'denied'
  var EU = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL',
            'PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'];

  if (!/^G-[A-Z0-9]+$/.test(GA_ID) || /^G-X+$/.test(GA_ID)) return; // no ID yet: do nothing
  if (/^(localhost|127\.|192\.168\.)/.test(location.hostname)) return; // don't count local previews

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;

  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}

  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
  gtag('consent', 'default', { analytics_storage: 'denied', region: EU, wait_for_update: 500 });
  if (saved) gtag('consent', 'update', { analytics_storage: saved === 'granted' ? 'granted' : 'denied' });
  gtag('js', new Date());
  gtag('config', GA_ID);

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
  document.head.appendChild(s);

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  // email clicks (GA's own outbound tracking skips mailto: links)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (a) gtag('event', 'email_click', { link_url: a.href.split('?')[0] });
  }, true);

  // consent banner: only for visitors whose clock is set to a European time zone, until they choose
  if (saved) return;
  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  if (!/^(Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe))/.test(tz)) return;

  ready(function () {
    var b = document.createElement('div');
    b.className = 'consent';
    b.setAttribute('role', 'region');
    b.setAttribute('aria-label', 'Cookie choice');
    b.innerHTML = '<p>I use analytics cookies to count visits. Nothing else.</p>' +
      '<div class="consent-btns"><button type="button" data-c="denied">Decline</button>' +
      '<button type="button" data-c="granted" class="yes">Accept</button></div>';
    b.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-c]');
      if (!btn) return;
      var v = btn.getAttribute('data-c');
      try { localStorage.setItem(KEY, v); } catch (e2) {}
      gtag('consent', 'update', { analytics_storage: v });
      b.classList.remove('show');
      setTimeout(function () { b.remove(); }, 400);
    });
    document.body.appendChild(b);
    setTimeout(function () { b.classList.add('show'); }, 1200);
  });
})();
