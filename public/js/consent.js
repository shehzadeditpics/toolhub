// Cookie consent API -> Google Consent Mode v2
(function () {
  var KEY = 'tw_consent_v1';
  function set(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    if (typeof gtag === 'function') {
      gtag('consent', 'update', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
    }
  }
  window.SiteConsent = {
    grant: function () { set('granted'); },
    deny: function () { set('denied'); },
    hasDecided: function () {
      try { var v = localStorage.getItem(KEY); return v === 'granted' || v === 'denied'; } catch (e) { return false; }
    }
  };
})();
