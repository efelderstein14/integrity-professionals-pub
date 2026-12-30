// "Where is your business leaking money?" quiz (quiz.html).
// To change a question or a result, edit the QUESTIONS list below.
(function () {
  // GoHighLevel inbound webhook for QUIZ leads. Paste the URL from the quiz
  // workflow's "Inbound Webhook" trigger here. Use a separate workflow from
  // the one in ask.js, so quiz leads get the checklist email.
  // While this is empty, the live site will not accept quiz leads.
  var WEBHOOK_URL = 'https://services.leadconnectorhq.com/hooks/p025vaOqwal5fshPi0FP/webhook-trigger/yWRxPaQUQyXDY7ZmkofC';

  // "Yes" is the good answer. "No" and "Not sure" both count as a place to check.
  var QUESTIONS = [
    { area: 'Software & subscriptions',
      ask: 'Have you reviewed your software subscriptions in the last 6 months?',
      why: 'Look for tools you pay for twice, seats nobody uses and renewals that slipped past.',
      note: 'still using this?' },
    { area: 'Merchant & bank fees',
      ask: 'Do you know what rate you pay to process cards?',
      why: 'Compare the rate on your latest statement with the one you signed up for.',
      note: 'rate still right?' },
    { area: 'Vendor pricing',
      ask: 'Have you compared prices from your main vendors in the last year?',
      why: 'Prices can rise quietly. Your biggest contracts are the ones worth a second quote.',
      note: 'when did this go up?' },
    { area: 'Late fees & interest',
      ask: 'Did you get through the last 3 months without paying late fees or card interest?',
      why: 'These often come from timing, not a lack of cash, so they can be some of the easiest to stop.',
      note: 'why late?' },
    { area: 'Billing & collections',
      ask: 'Has all the work you finished last month been invoiced?',
      why: 'Finished work that never gets billed is money you already earned.',
      note: 'invoiced yet?' },
    { area: 'Cash timing',
      ask: 'Do you know which weeks cash will be tight over the next 3 months?',
      why: 'Seeing a tight week early gives you time to move a payment or chase an invoice.',
      note: 'move this date?' }
  ];

  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var $ = function (sel) { return document.querySelector(sel); };
  var play = $('#quiz-play'), results = $('#quiz-results'), panel = $('[data-quiz-panel]');
  var question = $('#quiz-question'), back = $('[data-quiz-back]');
  var buttons = document.querySelectorAll('[data-answer]');
  var form = $('#quiz-form'), status = form.querySelector('.ask__status');
  var answers = [], current = 0;

  function gaps() {
    return QUESTIONS.filter(function (q, i) { return answers[i] !== 'Yes'; });
  }

  function showQuestion(i, moveFocus) {
    current = i;
    $('#quiz-progress').textContent = 'Question ' + (i + 1) + ' of ' + QUESTIONS.length;
    $('[data-quiz-bar]').style.width = ((i + 1) / QUESTIONS.length * 100) + '%';
    question.textContent = QUESTIONS[i].ask;
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-answer') === answers[i]));
    });
    back.hidden = i === 0;
    if (moveFocus) question.focus({ preventScroll: true });
  }

  function showResults() {
    var found = gaps(), n = found.length;
    $('#quiz-headline').textContent =
      n === 0 ? 'Nothing obvious is leaking.' :
      n === 1 ? '1 place worth checking.' :
      n + ' places worth checking.';
    $('#quiz-summary').textContent =
      n === 0 ? 'You answered yes to all six, so you keep a close eye on your numbers. The checklist can help you keep it that way.' :
      n <= 2 ? "You're watching most of your numbers. Here's where savings could still be hiding." :
      "That doesn't mean you're losing money in all of them. It means they're worth a look, because these are the spots where savings tend to hide.";
    var list = $('#quiz-gaps');
    list.textContent = '';
    list.hidden = n === 0;
    found.forEach(function (q) {
      var row = document.createElement('div');
      row.className = 'ledger__row';
      row.setAttribute('role', 'listitem');
      [['ledger__name', q.area], ['ledger__what', q.why], ['ledger__note', q.note]].forEach(function (part) {
        var span = document.createElement('span');
        span.className = part[0];
        span.textContent = part[1];
        if (part[0] === 'ledger__note') span.setAttribute('aria-hidden', 'true');
        row.appendChild(span);
      });
      list.appendChild(row);
    });
    play.hidden = true;
    results.hidden = false;
    window.scrollTo(0, 0);
    $('#quiz-headline').focus({ preventScroll: true });
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      answers[current] = b.getAttribute('data-answer');
      if (current < QUESTIONS.length - 1) showQuestion(current + 1, true);
      else showResults();
    });
  });
  back.addEventListener('click', function () { showQuestion(current - 1, true); });
  $('[data-quiz-restart]').addEventListener('click', function () {
    results.hidden = true;
    play.hidden = false;
    window.scrollTo(0, 0);
    showQuestion(0, true);
  });

  function setError(input, message) {
    var slot = document.getElementById(input.id + '-error');
    input.closest('.field').toggleAttribute('data-invalid', !!message);
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', slot.id);
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
    slot.textContent = message;
  }

  function check() {
    var name = form.elements.name, email = form.elements.email, value = email.value.trim();
    setError(name, name.value.trim() ? '' : 'Add your first name.');
    setError(email, !value ? 'Add your email so we can send the checklist.' :
      EMAIL.test(value) ? '' : 'That email looks incomplete. Check for a missing @ or ending.');
    var bad = form.querySelector('[aria-invalid]');
    if (bad) bad.focus();
    return !bad;
  }

  function send() {
    var found = gaps(), params = new URLSearchParams(window.location.search);
    var data = new URLSearchParams({
      first_name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      quiz_gap_count: String(found.length),
      quiz_gaps: found.map(function (q) { return q.area; }).join(', ') || 'None',
      quiz_answers: QUESTIONS.map(function (q, i) { return q.area + ': ' + answers[i]; }).join(' | '),
      form: 'savings-quiz',
      utm_source: params.get('utm_source') || '',
      utm_campaign: params.get('utm_campaign') || '',
      utm_content: params.get('utm_content') || '',
      page: window.location.href,
      submitted_at: new Date().toISOString()
    });
    // Simple form post, like ask.js. The browser can't read GHL's reply, so
    // this catches a failed connection but not a workflow that is switched off.
    return fetch(WEBHOOK_URL, { method: 'POST', mode: 'no-cors', keepalive: true, body: data });
  }

  form.querySelectorAll('input').forEach(function (input) {
    input.addEventListener('input', function () {
      if (input.hasAttribute('aria-invalid')) setError(input, '');
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!check()) return;
    var btn = form.querySelector('[type="submit"]');
    var live = /(^|\.)integrityprofessionals\.biz$/.test(window.location.hostname);
    var problem = "That didn't go through. Please try again, or call 843-670-0867.";
    if (!WEBHOOK_URL && live) { status.textContent = problem; return; }
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    status.textContent = 'One moment…';
    (WEBHOOK_URL ? send() : Promise.resolve()).then(function () {
      try { sessionStorage.setItem('ip-first-name', form.elements.name.value.trim()); } catch (err) {}
      try { sessionStorage.setItem('ip-quiz-sent', '1'); } catch (err) {} // tells the thank-you page to count a Meta Lead
      window.location.href = 'thank-you-quiz.html';
    }).catch(function () {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
      status.textContent = problem;
    });
  });

  panel.hidden = false;
  showQuestion(0, false);
})();
