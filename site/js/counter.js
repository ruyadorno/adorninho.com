/*
 * The visit counter, as in the game: GoatCounter, which keeps no cookie and nothing about who is
 * visiting. No script of theirs is loaded: a hit is one request to the counter's own address, and
 * it holds a path, the page's title, where the visitor came from, the size of the screen and the
 * tags of a campaign (utm_source, utm_medium, utm_campaign, ref).
 *
 * The same account counts the game at ruyadorno.com, and the counter keeps no domain of its own.
 * So a page is counted under its address with the domain in front ('adorninho.com/'), the way
 * the counter's help has it for more than one site.
 *
 * A page that includes this file is counted when it opens. A page that only sometimes counts
 * (404.html, which counts what it forwards to the game) includes it with data-visit="no" and
 * calls adorninhoCounter.visit() itself.
 *
 * It counts nothing while COUNTER is empty, on a developer's own computer, or for a machine.
 * The address is 'https://<code>.goatcounter.com/count'.
 */
(function () {
  var COUNTER = 'https://adorninho.goatcounter.com/count';
  var script = document.currentScript;
  window.adorninhoCounter = { visit: function () {} };

  var host = location.hostname;
  var real = host !== '' && host !== 'localhost' && !/^(\d+\.){3}\d+$/.test(host) && !/\.local$/.test(host);
  if (!/^https:\/\/[a-z0-9][a-z0-9-]*\.goatcounter\.com\/count$/.test(COUNTER) || !real || navigator.webdriver) return;

  function send(hit) {
    try {
      var q = new URLSearchParams(hit);
      q.set('rnd', Math.random().toString(36).slice(2, 8));
      var url = COUNTER + '?' + q.toString();
      // A press on PLAY leaves the page at once, and only a beacon outlives that.
      if (!navigator.sendBeacon || !navigator.sendBeacon(url)) new Image().src = url;
    } catch (e) {
      // Counting never gets in the way of the page.
    }
  }

  function campaign() {
    var from = new URLSearchParams(location.search);
    var kept = new URLSearchParams();
    ['utm_source', 'utm_medium', 'utm_campaign', 'ref'].forEach(function (key) {
      var value = from.get(key);
      if (value) kept.set(key, value.slice(0, 64));
    });
    return kept.toString();
  }

  function visit() {
    var hit = { p: location.host + location.pathname, t: document.title, s: [screen.width, screen.height, window.devicePixelRatio || 1].join(',') };
    if (document.referrer) hit.r = document.referrer;
    if (campaign()) hit.q = campaign();
    send(hit);
  }

  window.adorninhoCounter.visit = visit;
  if (!script || script.getAttribute('data-visit') !== 'no') visit();

  // Which of the page's buttons sends people to the game: `play-top`, `play-beach`.
  document.addEventListener('click', function (event) {
    var link = event.target instanceof Element ? event.target.closest('[data-count]') : null;
    if (link) send({ p: link.getAttribute('data-count'), e: 'true' });
  });
})();
