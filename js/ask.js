// Two-step question form. In GHL this becomes a native multi-step form;
// this script mirrors its behaviour for the static build.
(function () {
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
    var first = null;
    if (!name.value.trim()) {
      setError(name, 'Add your name so Oscar knows who he is meeting.');
      first = first || name;
    } else setError(name, '');
    if (!email.value.trim()) {
      setError(email, 'Add your email so we can send your meeting details.');
      first = first || email;
    } else if (!EMAIL.test(email.value.trim())) {
      setError(email, 'That email looks incomplete. Check for a missing @ or ending.');
      first = first || email;
    } else setError(email, '');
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
      status.textContent = 'Opening the calendar…';
      var first = form.querySelector('input[name="name"]').value.trim().split(/\s+/)[0];
      try { sessionStorage.setItem('ip-first-name', first); } catch (err) {}
      setTimeout(function () {
        window.location.href = 'book.html';
      }, 500);
    });
  });
})();
