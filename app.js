// Truck Repair Directory - Breakdown Guide (static). Runs in the browser; reads only the small JSON files in ./data.
(function () {
  'use strict';
  var TRD = 'https://truckrepairdirectory.com';
  var D = {};
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var a = function (url, text) { return /^https:\/\//.test(url) ? '<a href="' + esc(url) + '">' + esc(text) + '</a>' : esc(text); };

  // words a driver might type -> our system names (same list as the dataset build)
  var WORDS = [[/tire|flat|blow/, 'tires'], [/air|leak|pressure|glad/, 'air system'], [/brake|abs|chamber/, 'brakes'], [/def|dpf|regen|derate|scr/, 'DEF / DPF / aftertreatment'],
    [/hot|overheat|coolant|radiator/, 'cooling'], [/start|battery|crank|jump/, 'starting and batteries'], [/light|wire|electric|alternator|charg/, 'electrical'],
    [/fuel|gel|injector/, 'fuel system'], [/reefer|cool|temp|thermo|carrier/, 'reefer unit'], [/trans|gear|shift|clutch/, 'transmission and clutch'],
    [/steer/, 'steering'], [/suspension|bag|spring/, 'suspension'], [/seal|hub|bearing/, 'wheel end'], [/tow|stuck|ditch|winch/, 'towing and recovery'],
    [/engine|power|smoke|stall|turbo|belt|oil/, 'engine'], [/door|landing|fifth|kingpin/, 'trailer body and coupling'], [/hydraulic|liftgate/, 'hydraulics']];
  var TELL = {
    'tires': 'Tire size (on the sidewall, e.g. 295/75R22.5), which position (steer, drive, trailer; inside or outside dual), and whether the rim is damaged.',
    'air system': 'Does it build air at all? How fast does it drop? Is the leak on the tractor or the trailer? Low-air warning on?',
    'brakes': 'Which axle, whether a brake is locked or dragging, and any ABS light or blink code.',
    'reefer unit': 'Reefer brand and model (Thermo King / Carrier), the alarm code on the display, the set point and the box temperature, loaded or empty.',
    'DEF / DPF / aftertreatment': 'Which lights are on, the speed limit the truck is in (derate), the fault code (SPN / FMI), and the last regen.',
    'engine': 'Which lights are on (amber or red), any fault code (SPN / FMI), and whether the engine shut down or lost power.',
    'transmission and clutch': 'Transmission make (Eaton, Allison, I-Shift, DT12), the code on the gear display, and whether it goes into gear.',
    'starting and batteries': 'Does it crank, click or do nothing? Lights on the dash? How long the truck sat.'
  };
  var TELL_ALL = 'Exact location (highway, direction, exit or mile marker, or the town), year / make / model, what happened, the lights and codes on the dash, and who approves the repair.';

  function rows() { // decode cases.json into objects
    var C = D.cases, out = [];
    C.rows.forEach(function (r) {
      var o = {};
      C.cols.forEach(function (c, i) { o[c] = (c === 'roadside_fixable') ? r[i] : (r[i] < 0 ? null : C.lut[c][r[i]]); });
      out.push(o);
    });
    return out;
  }
  function count(list) { var m = {}; list.forEach(function (v) { if (v != null) m[v] = (m[v] || 0) + 1; }); return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (x, y) { return y[1] - x[1] || (x[0] < y[0] ? -1 : 1); }); }
  function guess(words) { var w = (words || '').toLowerCase(); for (var i = 0; i < WORDS.length; i++) if (WORDS[i][0].test(w)) return WORDS[i][1]; return null; }
  var norm = function (s) { return String(s).toUpperCase().replace(/\s+/g, ''); };

  // Code search: strip filler words, use a brand word (when given) to filter. "alarm 10", "TK 10", "Carrier 00127", "code 3251", "spn 3251 fmi 0", "fault 12-1".
  var BRANDS = [[/thermo\s*king|\btk\b/, 'reefer', 'Thermo King'], [/carrier|transicold/, 'reefer', 'Carrier'], [/bendix/, 'abs', 'Bendix'], [/wabco/, 'abs', 'WABCO'],
    [/haldex/, 'abs', 'Haldex'], [/eaton|fuller|ultrashift|endurant/, 'trans', 'Eaton'], [/allison/, 'trans', 'Allison'], [/i-?shift|mdrive|volvo|\bmack\b/, 'trans', 'Volvo I-Shift'],
    [/detroit|dt12/, 'trans', 'Detroit']];
  var FILLER = /\b(thermo\s*king|tk|carrier|transicold|bendix|wabco|haldex|eaton|fuller|ultrashift|endurant|allison|i-?shift|mdrive|volvo|mack|detroit|dt12|alarms?|codes?|faults?|spn|fmi|mid|pid|sid|abs|blink|reefer|transmission|trans|engine|number|no\.?|#)\b/g;
  var numEq = function (x, y) { x = norm(x); y = norm(y); if (x === y) return true; return /^\d+$/.test(x) && /^\d+$/.test(y) && parseInt(x, 10) === parseInt(y, 10); };
  function codeLookup(code) {
    var c = (code || '').trim(); if (!c) return '';
    var low = c.toLowerCase(), out = [], K = D.codes, brand = null, only = null;
    BRANDS.some(function (b) { if (b[0].test(low)) { brand = b; return true; } return false; });
    if (/\b(spn|fmi)\b/.test(low)) only = 'fault'; else if (/\b(abs|blink)\b/.test(low)) only = 'abs'; else if (/\balarm/.test(low)) only = 'reefer';
    if (brand) only = brand[1];
    var m = low.match(/\b(mid|pid|sid)\s*#?\s*(\d{1,3})\b/);
    if (m) {
      var k = m[1].toUpperCase();
      K.older.filter(function (r) { return r[0].indexOf(k) === 0 && r[1] === +m[2]; }).slice(0, 4).forEach(function (r) {
        out.push('<li><b>' + esc(r[0] + ' ' + r[1]) + '</b> (' + esc(r[2] || 'any controller') + '): ' + esc(r[3]) + ' ' + a(r[4], 'Full page') + '</li>');
      });
    } else {
      var rest = low.replace(FILLER, ' ').replace(/[:,]/g, ' ').trim().replace(/\s+/g, ' ');
      var first = (rest.match(/^\d{1,6}/) || [null])[0];
      var whole = rest.replace(/\s*-\s*/g, '-');
      if (first && (!only || only === 'fault') && /^\d{1,6}(?:[\s/-]+\d{1,2})?$/.test(rest)) K.fault.filter(function (r) { return r[0] === +first; }).forEach(function (r) {
        out.push('<li><b>J1939 SPN ' + r[0] + ' - ' + esc(r[1]) + '</b> (severity: ' + esc(r[2]) + '): ' + esc(r[3]) + (r[4] ? ' <i>What to do:</i> ' + esc(r[4]) : '') + ' ' + a(r[5], 'Full page') + '</li>');
      });
      if (whole && only !== 'fault') [['abs', 'ABS'], ['trans', 'Transmission'], ['reefer', 'Reefer']].forEach(function (p) {
        if (only && only !== p[0]) return;
        K[p[0]].filter(function (r) { return numEq(r[1], whole) && (!brand || r[0].toLowerCase().indexOf(brand[2].toLowerCase()) === 0); }).slice(0, 6).forEach(function (r) {
          out.push('<li><b>' + p[1] + ' - ' + esc(r[0]) + ' code ' + esc(r[1]) + ':</b> ' + esc(r[2]) + ' ' + a(r[3], 'Full page') + '</li>');
        });
      });
    }
    if (!out.length) return '<p>No code <b>' + esc(c) + '</b> in our tables. Check which system shows it (engine, ABS, transmission or reefer) and try again, or look it up on ' + a(TRD + '/fault-codes/', 'Truck Repair Directory') + '.</p>';
    return '<h3>Code meaning</h3><p>The same number can mean different things on different systems. Pick the one that matches your truck.</p><ul>' + out.slice(0, 10).join('') + '</ul>';
  }

  // ---------- Diagnose: what our real road calls show ----------
  function diagnose(vehicle, words, code) {
    var md = [], sys = guess(words), all = D.rows, q = all, note = '';
    var cm = codeLookup(code); if (cm) md.push(cm);
    if (sys || (vehicle && words)) {
      if (vehicle) q = q.filter(function (r) { return r.vehicle_type === vehicle; });
      if (sys) q = q.filter(function (r) { return r.system === sys; });
      if (!q.length && sys && vehicle) { q = all.filter(function (r) { return r.system === sys; }); note = ' (none for ' + esc(vehicle) + '; showing all vehicle types)'; }
      var known = q.filter(function (r) { return r.roadside_fixable !== null; }), fixed = known.filter(function (r) { return r.roadside_fixable === 1; }).length;
      md.push('<h3>' + esc(sys || 'All systems') + (vehicle ? ' - ' + esc(vehicle) : '') + '</h3>');
      md.push('<p>' + q.length + ' anonymous road calls in our data' + note + '.</p>');
      if (known.length) md.push('<p><b>Fixed at the roadside in ' + fixed + ' of ' + known.length + ' calls with a known outcome</b>' +
        (known.length >= 10 ? ' (' + Math.round(100 * fixed / known.length) + '%)' : ' (under 10 known outcomes, no share shown)') + '. Towed: ' + (known.length - fixed) + '.</p>');
      else md.push('<p>No fixed-or-towed outcome is recorded for these calls yet.</p>');
      var lc = count(q.map(function (r) { return r.likely_cause; })).slice(0, 5);
      if (lc.length) md.push('<p><b>Causes found on the job:</b> ' + lc.map(function (x) { return esc(x[0]) + ' (' + x[1] + ')'; }).join(' · ') + '</p>');
      md.push('<p><b>What to tell the shop:</b> ' + esc((TELL[sys] || '') + ' ' + TELL_ALL) + '</p>');
    } else if (words && !code) {
      md.push('<p>No match for "' + esc(words) + '". Try words like air leak, flat tire, overheating, reefer not cooling, will not start.</p>');
    }
    if (!md.length) md.push('<p>Type a code (for example SPN 3251, ABS 12-1, TK 10) or a few words about the problem.</p>');
    return md.join('\n');
  }

  // ---------- Find truck service: LIVE Truck Repair Directory API (nothing stored) ----------
  var API = TRD + '/api/v1/';
  var ATTR = '<p class="attr">Results from ' + a(TRD + '/', 'Truck Repair Directory') + '</p>';
  function getJSON(url) { return fetch(url).then(function (r) { return r.json().then(function (j) { return {ok: r.ok, j: j}; }, function () { return {ok: false, j: {}}; }); }); }
  function shopCard(s) {
    var tel = String(s.phone || '').replace(/[^0-9+]/g, '');
    var tags = []; if (s.open_now === true) tags.push('open now'); if (s.verified_owner) tags.push('owner verified');
    return '<li class="shop"><b>' + esc(s.name) + '</b><br><span class="mut">' + esc([s.city, s.state].filter(Boolean).join(', ')) +
      (s.distance_mi != null ? ' · ' + esc(s.distance_mi) + ' mi' : '') + (tags.length ? ' · ' + tags.join(' · ') : '') + '</span><br>' +
      (tel.length >= 10 ? '<a class="btn" href="tel:' + esc(tel) + '">Call ' + esc(s.phone) + '</a> ' : '') + a(s.url, 'View listing') + '</li>';
  }
  function findShops(lat, lng, label, svc) {
    var out = $('fout'), name = $('svc').options[$('svc').selectedIndex].text;
    out.innerHTML = '<p>Searching ' + esc(name.toLowerCase()) + ' near ' + esc(label) + '...</p>';
    return getJSON(API + 'shops?lat=' + encodeURIComponent(lat) + '&lng=' + encodeURIComponent(lng) + '&service=' + encodeURIComponent(svc) + '&limit=10').then(function (r) {
      var L = (r.j && r.j.results) || [];   // dispatch_24_7 in the response is not shown
      if (!r.ok) { out.innerHTML = '<p>The search did not answer. Try again in a minute or search on ' + a(TRD + '/', 'truckrepairdirectory.com') + '.</p>'; return; }
      if (!L.length) { out.innerHTML = '<p>No ' + esc(name.toLowerCase()) + ' listed within the search area of ' + esc(label) + '. Try another service or a bigger nearby city.</p>' + ATTR; return; }
      out.innerHTML = '<h3>' + esc(name) + ' near ' + esc(label) + '</h3><ul class="shops">' + L.map(shopCard).join('') + '</ul>' + ATTR;
    });
  }
  function find(q) {
    var out = $('fout'), svc = $('svc').value;
    q = (q || '').trim(); if (!q) return;
    out.innerHTML = '<p>Looking up ' + esc(q) + '...</p>';
    getJSON(API + 'place?q=' + encodeURIComponent(q)).then(function (r) {
      var j = r.j || {};
      if (j.lat != null && j.lng != null && j.type !== 'choose_state') return findShops(j.lat, j.lng, j.label || q, svc);
      if (j.type === 'choose_state' && j.states && j.states.length) {
        out.innerHTML = '<p>' + esc((j.highway || '') + (j.exit ? ' exit ' + j.exit : '')) + ' is in more than one state. Which one?</p><p>' +
          j.states.map(function (s) { return '<button type="button" class="st" data-q="' + esc(q + ' ' + s) + '">' + esc((D.states && D.states[s]) || s) + '</button>'; }).join(' ') + '</p>';
        Array.prototype.forEach.call(out.querySelectorAll('button.st'), function (b) { b.addEventListener('click', function () { $('place').value = b.getAttribute('data-q'); find(b.getAttribute('data-q')); }); });
        return;
      }
      out.innerHTML = '<p>We could not find "' + esc(q) + '". Try "City, ST", a ZIP code, or "I-40 exit 70 TX".</p>';
    }).catch(function () { out.innerHTML = '<p>The search could not be reached. Check the connection, or search on ' + a(TRD + '/', 'truckrepairdirectory.com') + '.</p>'; });
  }

  function opts(sel, list) { list.forEach(function (v) { var o = document.createElement('option'); o.value = v; o.textContent = v; sel.appendChild(o); }); }
  $('ff').addEventListener('submit', function (ev) { ev.preventDefault(); find($('place').value); });
  Promise.all(['cases', 'codes', 'states'].map(function (n) { return fetch('data/' + n + '.json').then(function (r) { return r.json(); }); }))
    .then(function (L) {
      D.cases = L[0]; D.codes = L[1]; D.states = L[2]; D.rows = rows();
      opts($('vt'), D.cases.lut.vehicle_type);
      $('df').addEventListener('submit', function (ev) { ev.preventDefault(); $('dout').innerHTML = diagnose($('vt').value, $('wd').value, $('cd').value); });
      document.body.setAttribute('data-ready', '1');
    })
    .catch(function () { $('dout').innerHTML = '<p>Could not load the code tables. Use ' + a(TRD + '/fault-codes/', 'Truck Repair Directory fault codes') + '.</p>'; });
})();
