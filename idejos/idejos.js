// =============================================
// LAVIJU IDĖJOS — email list form
// Sends one address to Laviju's own Supabase Edge Function
// (supabase/functions/email-signup), which applies the same address check.
// Only the address, this page and the kind of link that opened it are sent.
// The letters' links open this page too, to confirm the address or to leave the
// list. Their secret stands behind the #, which browsers send to nobody, and
// goes to Laviju only when the reader presses the button: programs that open
// every link in a letter change nothing.
// Details: /privacy/#laiskai
// =============================================

(function () {
  'use strict';

  const ENDPOINT = 'https://hfmwcmgoduvhmmjiyteh.supabase.co/functions/v1/email-signup';
  const PAGE = '/idejos/';
  // The same rule as normalizeEmail in supabase/functions/_shared/emailSignup.ts.
  const EMAIL_PATTERN = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@(?=.{4,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,24}$/;
  const MESSAGES = {
    empty: 'Įrašykite savo el. pašto adresą.',
    invalid: 'Patikrinkite el. pašto adresą – atrodo, jame kažko trūksta.',
    limited: 'Per daug bandymų iš šio įrenginio. Pabandykite vėliau.',
    failed: 'Nepavyko išsiųsti. Patikrinkite interneto ryšį ir bandykite dar kartą.',
    sending: 'Siunčiama…',
  };
  const LINKS = {
    confirm: {
      title: 'Ar norite gauti Laviju laiškus?',
      text: 'Paspauskite mygtuką, ir laiškai su idėjomis ateis į jūsų el. paštą.',
      button: 'Taip, noriu laiškų',
      doneTitle: 'Ačiū! Jūsų el. paštas patvirtintas.',
      doneText: 'Kai turėsime naujų idėjų, parašysime.',
    },
    leave: {
      title: 'Nebenorite Laviju laiškų?',
      text: 'Paspauskite mygtuką, ir laiškų nebesiųsime, o jūsų adresą iš sąrašo ištrinsime.',
      button: 'Nebesiųskite laiškų',
      doneTitle: 'Laiškų nebesiųsime.',
      doneText: 'Jūsų adresą iš sąrašo ištrynėme.',
    },
  };
  const EXPIRED = 'Ši nuoroda nebegalioja: ji veikia 30 dienų. Įrašykite el. paštą dar kartą, ir atsiųsime naują.';

  function normalizeEmail(value) {
    const email = String(value || '').trim().toLowerCase();
    if (email.length < 6 || email.length > 254 || email.includes('..')) return null;
    return EMAIL_PATTERN.test(email) ? email : null;
  }

  function hostOf(url) {
    try {
      return new URL(url).hostname.toLowerCase();
    } catch (error) {
      return '';
    }
  }

  // Which kind of link opened the page: a tag the owner added to the link,
  // the referring site, or the click marker a social network appends.
  function sourceHint(location, referrer) {
    let params;
    try {
      params = new URL(location).searchParams;
    } catch (error) {
      params = new URLSearchParams();
    }
    const tag = (params.get('utm_source') || params.get('src') || params.get('ref') || '').toLowerCase();
    if (/insta|^ig$/.test(tag)) return 'instagram';
    if (/facebook|^fb$|^meta$/.test(tag)) return 'facebook';

    const host = hostOf(referrer);
    if (/(^|\.)instagram\.com$/.test(host)) return 'instagram';
    if (/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/.test(host)) return 'facebook';
    if (params.has('igshid') || params.has('igsh')) return 'instagram';
    if (params.has('fbclid')) return 'facebook';
    if (tag || (host && !/(^|\.)laviju\.lt$/.test(host))) return 'other';
    return 'direct';
  }

  // The link of a letter that opened the page, or null.
  function letterLink(hash) {
    const match = /^#(patvirtinti|atsisakyti)=([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(hash || '');
    return match ? { action: match[1].toLowerCase() === 'patvirtinti' ? 'confirm' : 'leave', token: match[2] } : null;
  }

  function bindLink(form) {
    const box = document.querySelector('[data-signup-link]');
    const title = box.querySelector('[data-link-title]');
    const text = box.querySelector('[data-link-text]');
    const button = box.querySelector('[data-link-button]');
    const status = box.querySelector('[data-link-status]');
    const done = document.querySelector('[data-signup-done]');
    let link = null;
    let sending = false;

    function say(message) {
      status.textContent = message || '';
      if (message) status.setAttribute('data-tone', 'error');
      else status.removeAttribute('data-tone');
    }

    // The secret has done its work: it leaves the address bar.
    function forget() {
      link = null;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    function open() {
      const opened = letterLink(window.location.hash);
      if (!opened || sending) return;
      link = opened;
      const words = LINKS[link.action];
      title.textContent = words.title;
      text.textContent = words.text;
      button.textContent = words.button;
      button.hidden = false;
      say('');
      box.removeAttribute('data-done');
      form.hidden = true;
      done.hidden = true;
      box.hidden = false;
    }

    button.addEventListener('click', async () => {
      if (sending || !link) return;
      const { action, token } = link;
      const words = LINKS[action];
      sending = true;
      button.setAttribute('aria-busy', 'true');
      button.textContent = MESSAGES.sending;
      say('');

      let outcome = 'failed';
      try {
        const response = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ [action]: token }),
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        });
        if (response.ok) {
          const answer = await response.json();
          if (answer.status === 'ok' || answer.status === 'expired') outcome = answer.status;
        }
      } catch (error) {
        outcome = 'failed';
      }

      sending = false;
      button.removeAttribute('aria-busy');
      button.textContent = words.button;
      if (outcome === 'failed') return say(MESSAGES.failed);

      forget();
      if (outcome === 'expired') {
        box.hidden = true;
        form.hidden = false;
        const note = form.querySelector('[data-signup-status]');
        note.textContent = EXPIRED;
        note.setAttribute('data-tone', 'error');
        form.querySelector('input[name="email"]').focus();
        return;
      }
      title.textContent = words.doneTitle;
      text.textContent = words.doneText;
      button.hidden = true;
      box.setAttribute('data-done', 'true');
      box.focus();
    });

    window.addEventListener('hashchange', open);
    open();
  }

  function bind(form) {
    const input = form.querySelector('input[name="email"]');
    const trap = form.querySelector('input[name="website"]');
    const button = form.querySelector('button[type="submit"]');
    const label = form.querySelector('[data-signup-label]');
    const status = form.querySelector('[data-signup-status]');
    const done = document.querySelector('[data-signup-done]');
    const source = sourceHint(window.location.href, document.referrer);
    let sending = false;

    function show(message, tone) {
      status.textContent = message || '';
      if (tone) status.setAttribute('data-tone', tone);
      else status.removeAttribute('data-tone');
    }

    function invalid(message) {
      input.setAttribute('aria-invalid', 'true');
      show(message, 'error');
      input.focus();
    }

    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') {
        input.removeAttribute('aria-invalid');
        show('');
      }
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (sending) return;

      const raw = input.value.trim();
      if (!raw) return invalid(MESSAGES.empty);
      const email = normalizeEmail(raw);
      if (!email) return invalid(MESSAGES.invalid);

      sending = true;
      input.removeAttribute('aria-invalid');
      button.setAttribute('aria-busy', 'true');
      label.textContent = MESSAGES.sending;
      show('');

      let outcome = 'failed';
      try {
        const response = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, page: PAGE, source, website: trap ? trap.value : '' }),
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        });
        if (response.ok) outcome = 'ok';
        else if (response.status === 429) outcome = 'limited';
        else if (response.status === 400) outcome = 'invalid';
      } catch (error) {
        outcome = 'failed';
      }

      sending = false;
      button.removeAttribute('aria-busy');
      label.textContent = 'Noriu idėjų';

      if (outcome === 'ok') {
        form.hidden = true;
        done.hidden = false;
        done.focus();
        return;
      }
      if (outcome === 'invalid') return invalid(MESSAGES.invalid);
      show(MESSAGES[outcome], 'error');
    });
  }

  const form = document.querySelector('[data-signup]');
  if (form) {
    bind(form);
    bindLink(form);
  }

  window.__lavijuSignup = { normalizeEmail, sourceHint, letterLink };
})();
