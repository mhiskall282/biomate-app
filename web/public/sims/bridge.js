// BioMate lab bridge.
// The labs were written for an Android WebView that exposed `BioMateInterface` and `Android`.
// In the PWA they run in a same-origin iframe; this shim forwards those calls to the host page
// with postMessage, and delivers host replies (AI explanations, save confirmations) back to the lab.
(function () {
  'use strict';
  var METHODS = ['onStateChanged', 'onPrediction', 'onMitosisComplete', 'saveTrial', 'explainTrial'];
  var standalone = window.parent === window;

  function send(method, args) {
    if (standalone) return;
    var safeArgs = [];
    for (var i = 0; i < args.length; i++) {
      var a = args[i];
      safeArgs.push(typeof a === 'string' || typeof a === 'number' || typeof a === 'boolean' ? a : String(a));
    }
    window.parent.postMessage({ source: 'biomate-lab', method: method, args: safeArgs }, window.location.origin);
  }

  var api = {};
  METHODS.forEach(function (m) {
    api[m] = function () {
      send(m, Array.prototype.slice.call(arguments));
    };
  });
  // Only expose the bridge when embedded in the BioMate app, so standalone pages keep their fallbacks.
  if (!standalone) {
    window.BioMateInterface = api;
    window.Android = api;
  }

  window.addEventListener('message', function (event) {
    if (event.origin !== window.location.origin || event.source !== window.parent) return;
    var data = event.data || {};
    if (data.source !== 'biomate-host') return;
    if (data.type === 'aiExplanation' && typeof window.setAIExplanation === 'function') {
      window.setAIExplanation(String(data.text));
    }
    if (data.type === 'trialSaved' && typeof window.onBioMateTrialSaved === 'function') {
      window.onBioMateTrialSaved(Boolean(data.ok));
    }
  });
})();
