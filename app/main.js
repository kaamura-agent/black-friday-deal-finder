// DealCheck app logic: renders the deals in data.js, wires the
// search box, category chips, store and discount filters and the
// sort order, and routes between the grid (#/) and a deal page
// (#/deal/<id>). Plain browser JavaScript, no network, no library.
(function () {
  "use strict";

  var VERDICTS = {
    strong: { label: "STRONG DEAL", rank: 0 },
    good: { label: "GOOD PRICE", rank: 1 },
    modest: { label: "MODEST CUT", rank: 2 }
  };

  var state = { q: "", cat: "", store: "", minoff: 0, sort: "off" };
  var deals = window.DEALS.slice();

  function offPct(d) {
    return Math.round((1 - d.price / d.usual) * 100);
  }
  function money(n) {
    return "$" + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function matches(d) {
    if (state.cat && d.category !== state.cat) return false;
    if (state.store && d.store !== state.store) return false;
    if (offPct(d) < state.minoff) return false;
    if (state.q) {
      var hay = (d.name + " " + d.blurb + " " + d.category + " " + d.store).toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
    }
    return true;
  }

  function sorted(list) {
    var by = {
      off: function (a, b) { return offPct(b) - offPct(a); },
      save: function (a, b) { return (b.usual - b.price) - (a.usual - a.price); },
      price: function (a, b) { return a.price - b.price; },
      verdict: function (a, b) {
        return VERDICTS[a.verdict].rank - VERDICTS[b.verdict].rank || offPct(b) - offPct(a);
      }
    };
    return list.sort(by[state.sort]);
  }

  function cardHtml(d) {
    return '<article class="card" data-id="' + d.id + '" tabindex="0" role="link" aria-label="' + esc(d.name) + '">' +
      '<div class="top"><span class="store">' + esc(d.store) + " · " + esc(d.category) + '</span>' +
      '<span class="off">−' + offPct(d) + '%</span></div>' +
      "<h3>" + esc(d.name) + "</h3>" +
      '<p class="blurb">' + esc(d.blurb) + "</p>" +
      '<div class="prices"><span class="price">' + money(d.price) + '</span>' +
      '<span class="usual">' + money(d.usual) + '</span></div>' +
      '<span class="save">You save ' + money(d.usual - d.price) + "</span>" +
      '<span><span class="pill ' + d.verdict + '">' + VERDICTS[d.verdict].label + "</span></span>" +
      '<p class="why">' + esc(d.why) + "</p>" +
      '<p class="meta">Checked ' + esc(d.checked) + " · " + esc(d.source) + "</p>" +
      '<span class="go">See the check →</span>' +
      "</article>";
  }

  function renderGrid() {
    var list = sorted(deals.filter(matches));
    el("grid").innerHTML = list.map(cardHtml).join("");
    el("grid").hidden = false;
    el("detail").hidden = true;
    el("controls").style.display = "";
    el("empty").hidden = list.length > 0;
    el("count").textContent = list.length + " of " + deals.length + " checked deals";
    Array.prototype.forEach.call(document.querySelectorAll(".card"), function (card) {
      function go() { location.hash = "#/deal/" + card.getAttribute("data-id"); }
      card.addEventListener("click", go);
      card.addEventListener("keydown", function (ev) { if (ev.key === "Enter") go(); });
    });
  }

  function renderDetail(id) {
    var d = null;
    deals.forEach(function (x) { if (x.id === id) d = x; });
    if (!d) { location.hash = "#/"; return; }
    el("grid").hidden = true;
    el("empty").hidden = true;
    el("controls").style.display = "none";
    el("count").textContent = "";
    var box = el("detail");
    box.hidden = false;
    box.innerHTML =
      '<a class="back" href="#/">← All deals</a>' +
      '<div class="top" style="margin-top:14px"><span class="store">' + esc(d.store) + " · " + esc(d.category) + '</span>' +
      '<span class="off">−' + offPct(d) + '%</span></div>' +
      "<h2>" + esc(d.name) + "</h2>" +
      '<p class="blurb">' + esc(d.blurb) + "</p>" +
      '<div class="prices"><span class="price">' + money(d.price) + '</span>' +
      '<span class="usual">' + money(d.usual) + '</span>' +
      '<span class="save">You save ' + money(d.usual - d.price) + "</span></div>" +
      '<p><span class="pill ' + d.verdict + '">' + VERDICTS[d.verdict].label + "</span></p>" +
      '<p class="why">' + esc(d.why) + "</p>" +
      "<dl>" +
      "<dt>Sale price</dt><dd>" + money(d.price) + "</dd>" +
      "<dt>Usual price</dt><dd>" + money(d.usual) + "</dd>" +
      "<dt>Discount</dt><dd>" + offPct(d) + "% (" + money(d.usual - d.price) + " off)</dd>" +
      "<dt>Store</dt><dd>" + esc(d.store) + "</dd>" +
      "<dt>Checked</dt><dd>" + esc(d.checked) + "</dd>" +
      "<dt>Source</dt><dd>" + esc(d.source) + "</dd>" +
      "</dl>" +
      '<a class="cta" href="' + d.url + '" target="_blank" rel="noopener">View at ' + esc(d.store) + " →</a>";
    window.scrollTo(0, 0);
  }

  function route() {
    var m = location.hash.match(/^#\/deal\/(.+)$/);
    if (m) renderDetail(m[1]); else renderGrid();
  }

  function buildControls() {
    var cats = [];
    deals.forEach(function (d) { if (cats.indexOf(d.category) === -1) cats.push(d.category); });
    var chips = ['<button class="chip" data-cat="" aria-pressed="true">All</button>'];
    cats.forEach(function (c) {
      chips.push('<button class="chip" data-cat="' + esc(c) + '" aria-pressed="false">' + esc(c) + "</button>");
    });
    el("chips").innerHTML = chips.join("");
    Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (chip) {
      chip.addEventListener("click", function () {
        state.cat = chip.getAttribute("data-cat");
        Array.prototype.forEach.call(document.querySelectorAll(".chip"), function (c) {
          c.setAttribute("aria-pressed", c === chip ? "true" : "false");
        });
        renderGrid();
      });
    });

    var stores = [];
    deals.forEach(function (d) { if (stores.indexOf(d.store) === -1) stores.push(d.store); });
    stores.sort();
    stores.forEach(function (s) {
      var opt = document.createElement("option");
      opt.value = s; opt.textContent = s;
      el("store").appendChild(opt);
    });

    el("q").addEventListener("input", function () { state.q = el("q").value.trim(); renderGrid(); });
    el("store").addEventListener("change", function () { state.store = el("store").value; renderGrid(); });
    el("minoff").addEventListener("change", function () { state.minoff = Number(el("minoff").value); renderGrid(); });
    el("sort").addEventListener("change", function () { state.sort = el("sort").value; renderGrid(); });
  }

  buildControls();
  window.addEventListener("hashchange", route);
  // Escape goes back to the grid from a deal page; "/" focuses search.
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && location.hash.indexOf("#/deal/") === 0) {
      location.hash = "#/";
    }
    if (ev.key === "/" && document.activeElement !== el("q") &&
        location.hash.indexOf("#/deal/") !== 0) {
      ev.preventDefault();
      el("q").focus();
    }
  });
  route();
})();
