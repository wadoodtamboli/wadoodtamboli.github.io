/* Portfolio visitor analytics. Metrics are available only in the owner's Google Analytics account. */
(() => {
  'use strict';
  const ID = 'G-32ZQR1Y5NL';
  const KEY = 'portfolio_analytics_consent_v1';
  const host = 'wadoodtamboli.github.io';
  if (location.hostname !== host) return;
  let allowed = false, loaded = false;
  const read = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  const save = value => { try { localStorage.setItem(KEY, value); } catch (_) {} };
  const cleanUrl = value => {
    try { const u = new URL(value); return /^https?:$/.test(u.protocol) ? u.origin + u.pathname : ''; }
    catch (_) { return ''; }
  };
  const enable = () => {
    allowed = true;
    window['ga-disable-' + ID] = false;
    if (loaded) { window.gtag('consent', 'update', {analytics_storage: 'granted'}); return; }
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
    window.gtag('js', new Date());
    window.gtag('config', ID, {
      allow_google_signals:false, allow_ad_personalization_signals:false,
      page_location: cleanUrl(location.href), page_referrer:cleanUrl(document.referrer),
      send_page_view:true
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.append(tag);
  };
  const disable = () => {
    allowed = false;
    window['ga-disable-' + ID] = true;
    if (loaded) window.gtag('consent', 'update', {analytics_storage:'denied'});
    for (const item of document.cookie.split(';')) {
      const name = item.split('=')[0].trim();
      if (/^_ga(?:_|$)/.test(name)) {
        document.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax';
        document.cookie = name + '=; Max-Age=0; Path=/; Domain=' + host + '; SameSite=Lax';
      }
    }
  };
  window.portfolioTrack = (event, params = {}) => {
    if (allowed && loaded && typeof window.gtag === 'function') {
      window.gtag('event', event, {...params, send_to:ID, page_location:cleanUrl(location.href), page_referrer:cleanUrl(document.referrer)});
    }
  };
  const preferPrivate = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  if (read() === 'yes' && !preferPrivate) enable();
  else disable();
  function setup() {
    const style = document.createElement('style');
    style.textContent = '.pa-privacy{font:12px/1.4 Arial,sans-serif!important;letter-spacing:0!important;background:none;color:inherit;text-decoration:underline;border:0;padding:4px 0;cursor:pointer}.pa-notice{position:fixed;z-index:2147483000;bottom:max(16px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(660px,calc(100% - 32px));padding:15px 18px;background:#faf9f6;color:#272321;border:1px solid #d6d0cb;box-shadow:0 4px 24px #16141216;display:flex;gap:15px;align-items:center;font:13px/1.45 Arial,sans-serif}.pa-notice[hidden]{display:none!important}.pa-notice p{margin:0;flex:1}.pa-notice a{color:#80152b;text-decoration:underline}.pa-actions{display:flex;gap:8px;flex-shrink:0}.pa-actions button{font:600 12px/1.3 Arial,sans-serif;cursor:pointer;border:1px solid #80152b;padding:9px 12px;color:#80152b;background:white}.pa-actions button:last-child{background:#80152b;color:white}@media(max-width:600px){.pa-notice{flex-wrap:wrap;gap:10px}.pa-notice p{flex-basis:100%}.pa-actions{margin-left:auto}}';
    document.head.append(style);
    const notice = document.createElement('aside');
    notice.className = 'pa-notice'; notice.hidden = true; notice.setAttribute('aria-label','Analytics privacy preferences');
    notice.innerHTML = '<p>Optional analytics helps me understand how the portfolio is used. Google Analytics measures visits, approximate region, device and site interactions. No names or contact details are collected. <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google privacy policy</a>.</p><div class="pa-actions"><button type="button">Decline</button><button type="button">Allow analytics</button></div>';
    document.body.append(notice);
    const [no, yes] = notice.querySelectorAll('button');
    let modelViewed = false, modelVisible = false;
    const choose = consent => {
      save(consent ? 'yes' : 'no');
      if (consent) { enable(); maybeModelView(); } else disable();
      notice.hidden = true;
    };
    no.onclick = () => choose(false);
    yes.onclick = () => choose(true);
    const settings = document.createElement('button');
    settings.type = 'button'; settings.className = 'pa-privacy';
    settings.textContent = 'Analytics privacy';
    settings.onclick = () => {notice.hidden = !notice.hidden; if (!notice.hidden) no.focus();};
    const footer = document.querySelector('footer');
    if (footer) (footer.querySelector('div') || footer).append(document.createElement('br'), settings);
    if (!read() && !preferPrivate) notice.hidden = false;
    if (preferPrivate) {yes.disabled = true; yes.title = 'Your browser has requested no tracking';}
    const model = document.querySelector('#model');
    function maybeModelView() {
      if (modelVisible && allowed && !modelViewed) {
        modelViewed = true;
        window.portfolioTrack('model_view');
      }
    }
    if (!model) return;
    const observer = new IntersectionObserver(entries => {
      modelVisible = entries.some(e => e.isIntersecting && e.intersectionRatio >= .15);
      maybeModelView();
      if (modelViewed) observer.disconnect();
    }, {threshold:.15});
    observer.observe(model);
    const controlEvents = {textures:'model_textures',perspective:'model_projection',shadows:'model_shadows',azimuth:'model_sun_position',altitude:'model_sun_position',axis:'model_cut_direction',parts:'model_element_filter',floor:'model_floor',cut:'model_cut_position',autospin:'model_auto_rotate'};
    model.addEventListener('change', e => {
      const event = controlEvents[e.target.id];
      if (event) window.portfolioTrack(event);
    });
    model.addEventListener('click', e => {
      if (e.target.closest('#expand')) window.portfolioTrack('model_expand');
    });
    document.addEventListener('click', e => {
      if (e.target.closest('a[href="#request"]')) window.portfolioTrack('pdf_request_open');
      if (e.target.closest('#email')) window.portfolioTrack('pdf_request_email_click');
    }, true);
    model.addEventListener('pointerdown', e => {
      if (e.target.matches('#scene,video') && !model.dataset.analyticsInteracted && allowed) {
        model.dataset.analyticsInteracted = 'true';
        window.portfolioTrack('model_interact');
      }
    }, true);
    model.addEventListener('play', e => {
      if (e.target.tagName === 'VIDEO') window.portfolioTrack('model_animation_start');
    }, true);
    model.addEventListener('ended', e => {
      if (e.target.tagName === 'VIDEO') window.portfolioTrack('model_animation_complete');
    }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setup, {once:true}); else setup();
})();
