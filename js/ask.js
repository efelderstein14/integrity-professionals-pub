// Two-step question form. In GHL this becomes a native multi-step form;
// this script mirrors its behaviour for the static build.
(function () {
  // GoHighLevel inbound webhook. Paste the URL from the workflow's
  // "Inbound Webhook" trigger here. Left empty, the form still works
  // but sends nothing.
  var WEBHOOK_URL = 'https://services.leadconnectorhq.com/hooks/p025vaOqwal5fshPi0FP/webhook-trigger/e576e31b-64f0-46eb-8da6-0d7d4e57e330';

  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setError(input, message) {
    var field = input.closest('.field');
    var slot = document.getElementById(input.id + '-error');
    if (message) {
      field.setAttribute('data-invalid', '');
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', slot.id);
    } else {
      field.removeAttribute('data-invalid');
      input.removeAttribute('aria-invalid');
    }
    slot.textContent = message || '';
  }

  function checkStepOne(form) {
    var name = form.querySelector('input[name="name"]');
    var email = form.querySelector('input[name="email"]');
    var phone = form.querySelector('input[name="phone"]');
    var first = null;
    if (!name.value.trim()) {
      setError(name, 'Add your name so we know who to ask for.');
      first = first || name;
    } else setError(name, '');
    if (!email.value.trim()) {
      setError(email, 'Add your email so we can follow up.');
      first = first || email;
    } else if (!EMAIL.test(email.value.trim())) {
      setError(email, 'That email looks incomplete. Check for a missing @ or ending.');
      first = first || email;
    } else setError(email, '');
    var digits = phone.value.replace(/\D/g, '');
    if (!digits) {
      setError(phone, 'Add your phone number so we can call you back.');
      first = first || phone;
    } else if (digits.length < 10 || digits.length > 15) {
      setError(phone, 'That number looks incomplete. Include the area code.');
      first = first || phone;
    } else setError(phone, '');
    if (first) first.focus();
    return !first;
  }

  function show(form, step) {
    form.querySelectorAll('[data-step]').forEach(function (fs) {
      fs.hidden = fs.getAttribute('data-step') !== String(step);
    });
    var target = step === 2
      ? form.querySelector('[data-step="2"] .ask__legend')
      : form.querySelector('[data-step="1"] input');
    if (target) target.focus();
  }

  // Sends the answers as a simple form post (no CORS preflight), with
  // keepalive so it survives the page change. Never blocks the visitor:
  // resolves on success, failure or after 1.5 seconds.
  function send(form) {
    if (!WEBHOOK_URL) return Promise.resolve();
    var val = function (sel) {
      var el = form.querySelector(sel);
      return el ? el.value.trim() : '';
    };
    var name = val('input[name="name"]');
    var parts = name.split(/\s+/);
    var data = new URLSearchParams({
      name: name,
      first_name: parts[0] || '',
      last_name: parts.slice(1).join(' '),
      email: val('input[name="email"]'),
      phone: val('input[name="phone"]'),
      headache: val('input[name="headache"]:checked'),
      note: val('[name="note"]'),
      form: form.id,
      page: window.location.href,
      submitted_at: new Date().toISOString()
    });
    var post = fetch(WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      keepalive: true,
      body: data
    }).catch(function () {});
    var timeout = new Promise(function (r) { setTimeout(r, 1500); });
    return Promise.race([post, timeout]);
  }

  document.querySelectorAll('[data-ask]').forEach(function (form) {
    var status = form.querySelector('.ask__status');

    form.querySelector('[data-next]').addEventListener('click', function () {
      if (checkStepOne(form)) show(form, 2);
    });
    form.querySelector('[data-back]').addEventListener('click', function () {
      show(form, 1);
    });
    form.querySelectorAll('[data-step="1"] input').forEach(function (input) {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (checkStepOne(form)) show(form, 2);
        }
      });
      input.addEventListener('input', function () {
        if (input.hasAttribute('aria-invalid')) setError(input, '');
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!checkStepOne(form)) { show(form, 1); return; }
      var btn = form.querySelector('[type="submit"]');
      btn.setAttribute('aria-busy', 'true');
      btn.disabled = true;
      status.textContent = 'One moment…';
      var first = form.querySelector('input[name="name"]').value.trim().split(/\s+/)[0];
      try { sessionStorage.setItem('ip-first-name', first); } catch (err) {}
      send(form).then(function () {
        try { sessionStorage.setItem('ip-ask-sent', '1'); } catch (err) {} // tells the thank-you page to count a Meta Contact
        window.location.href = 'thank-you-question.html';
      });
    });
  });
})();
