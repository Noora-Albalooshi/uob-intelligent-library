(function () {
  "use strict";
  var C = window.SITE_CONFIG || {};
  var doc = document.documentElement;
  doc.classList.remove("no-js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header: scroll state + mobile menu ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() { if (header) header.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  var toggle = document.querySelector(".menu-toggle");
  var mnav = document.getElementById("mobile-nav");
  if (toggle && mnav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      toggle.setAttribute("aria-label", open ? "Open menu" : "Close menu");
      mnav.classList.toggle("open", !open);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && mnav.classList.contains("open")) { toggle.click(); toggle.focus(); }
    });
  }

  /* ---------- Config placeholders ---------- */
  function ph(text) { var s = document.createElement("span"); s.className = "placeholder"; s.textContent = text; return s; }
  document.querySelectorAll("[data-email]").forEach(function (el) {
    if (C.email) {
      var a = document.createElement("a"); a.href = "mailto:" + C.email; a.textContent = C.email; el.replaceChildren(a);
    } else { el.replaceChildren(ph("email@your-domain — to be added")); }
  });
  document.querySelectorAll("[data-domain]").forEach(function (el) {
    el.textContent = C.domain ? C.domain : "your-domain";
  });
  document.querySelectorAll("[data-linkedin]").forEach(function (el) {
    var url = (C.linkedin || {})[el.getAttribute("data-linkedin")];
    if (url) { el.setAttribute("href", url); el.classList.remove("pending"); el.removeAttribute("aria-disabled"); el.querySelector(".lbl").textContent = "LinkedIn"; }
    else { el.removeAttribute("href"); el.setAttribute("aria-disabled", "true"); }
  });
  var yr = document.querySelectorAll("[data-year]");
  yr.forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else { reveals.forEach(function (el) { el.classList.add("in"); }); }

  /* ---------- Count-up numbers ---------- */
  var nums = document.querySelectorAll("[data-count]");
  function fmt(n) { return n.toLocaleString("en-US"); }
  function run(el) {
    var target = parseInt(el.getAttribute("data-count"), 10), suffix = el.getAttribute("data-suffix") || "";
    if (reduce) { el.textContent = fmt(target) + suffix; return; }
    var t0 = null, dur = 1600;
    function step(t) { if (!t0) t0 = t; var p = Math.min((t - t0) / dur, 1); var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(Math.round(target * e)) + suffix; if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var nio = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { run(en.target); nio.unobserve(en.target); } }); }, { threshold: 0.4 });
    nums.forEach(function (el) { nio.observe(el); });
  } else { nums.forEach(run); }

  /* ---------- Search-tabs demo (cycles the four search options) ---------- */
  document.querySelectorAll("[data-tabs-demo]").forEach(function (box) {
    var tabs = box.querySelectorAll(".tabs-demo span"), q = box.querySelector(".q");
    var queries = JSON.parse(box.getAttribute("data-tabs-demo"));
    var i = 0;
    function show() { tabs.forEach(function (t, k) { t.classList.toggle("on", k === i); }); if (q) q.textContent = queries[i]; }
    show(); if (reduce) return;
    setInterval(function () { i = (i + 1) % tabs.length; show(); }, 2600);
  });

  /* ---------- Chat illustration plays once when visible ---------- */
  document.querySelectorAll("[data-chat]").forEach(function (chat) {
    var steps = chat.querySelectorAll(".step");
    function play() { steps.forEach(function (s, k) { setTimeout(function () { s.classList.add("show");
      var t = chat.querySelector(".typing"); if (t) t.style.display = (k === steps.length - 2) ? "inline-flex" : "none"; }, reduce ? 0 : 500 + k * 900); }); }
    if ("IntersectionObserver" in window) {
      var cio = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { play(); cio.disconnect(); } }, { threshold: 0.3 });
      cio.observe(chat);
    } else { play(); }
  });

  /* ---------- Accessible tabs (Features page) ---------- */
  document.querySelectorAll("[role=tablist]").forEach(function (list) {
    var tabs = Array.prototype.slice.call(list.querySelectorAll("[role=tab]"));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
        var p = document.getElementById(t.getAttribute("aria-controls")); if (p) p.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, n = null;
        if (k === "ArrowDown" || k === "ArrowRight") n = tabs[(i + 1) % tabs.length];
        if (k === "ArrowUp" || k === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (k === "Home") n = tabs[0]; if (k === "End") n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); select(n, true); }
      });
    });
  });

  /* ---------- Library film behind the home hero: plays in view, pauses out of view ---------- */
  (function () {
    var film = document.querySelector("[data-film]");
    if (!film) return;
    var video = film.querySelector("video"), toggle = film.querySelector(".film-toggle");
    var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var loaded = false, inView = true, manual = null;
    function load() {
      if (loaded) return; loaded = true;
      video.addEventListener("playing", function () { video.classList.add("is-ready"); }, { once: true });
      var conn = navigator.connection || {};
      var small = window.innerWidth < 900 || conn.saveData || /(^|-)2g$/.test(conn.effectiveType || "");
      video.src = film.getAttribute(small ? "data-src-sd" : "data-src"); video.load();
    }
    function update() {
      var wants = manual === false ? false : manual === true ? (inView && !document.hidden) : (inView && !document.hidden && !motion.matches);
      if (wants) { load(); var p = video.play(); if (p && p.catch) p.catch(function () {}); }
      else if (!video.paused) video.pause();
      film.classList.toggle("is-paused", !wants);
      toggle.setAttribute("aria-label", wants ? "Pause the background film" : "Play the background film");
    }
    toggle.hidden = false;
    toggle.addEventListener("click", function () { manual = video.paused; update(); });
    document.addEventListener("visibilitychange", update);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { inView = e.isIntersecting; update(); }); }, { threshold: 0.15 }).observe(film);
    } else { update(); }
  })();

  /* ---------- Scrollable page preview: hide the hint once the visitor scrolls it ---------- */
  document.querySelectorAll(".frame-scroll").forEach(function (el) {
    el.addEventListener("scroll", function () { el.classList.toggle("is-scrolled", el.scrollTop > 24); }, { passive: true });
  });

  /* ---------- Demo video ---------- */
  var vs = document.querySelector("[data-video]");
  if (vs) {
    var d = C.demo || {};
    var btn = vs.querySelector(".play"), status = vs.querySelector("[data-video-status]");
    var has = !!(d.youtubeId || d.videoFile);
    if (!has) {
      if (btn) btn.hidden = true;
      if (status) status.textContent = "Demo video coming soon";
    } else {
      if (status) status.textContent = "Demo video · 1:56";
      btn.addEventListener("click", function () {
        var el;
        if (d.youtubeId) {
          el = document.createElement("iframe");
          el.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(d.youtubeId) + "?autoplay=1&rel=0&cc_load_policy=1";
          el.title = "UOB Intelligent Library System demo video";
          el.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
          el.allowFullscreen = true;
        } else {
          el = document.createElement("video"); el.src = d.videoFile; el.controls = true; el.autoplay = true; el.playsInline = true; el.setAttribute("aria-label", "UOB Intelligent Library System demo video");
        }
        vs.querySelector(".video-poster").remove(); vs.appendChild(el);
      });
    }
  }
  document.querySelectorAll("[data-live]").forEach(function (el) {
    var url = (C.demo || {}).liveUrl;
    if (url) { el.hidden = false; el.querySelector("a").href = url; }
  });
  document.querySelectorAll("[data-live-state]").forEach(function (el) {
    if ((C.demo || {}).liveUrl) { el.textContent = "Available"; el.className = "tag tag-blue state"; }
  });
  document.querySelectorAll("[data-video-state]").forEach(function (el) {
    var d = C.demo || {};
    if (d.youtubeId || d.videoFile) { el.textContent = "Available"; el.className = "tag tag-blue state"; }
  });

  /* ---------- Contact form ---------- */
  var form = document.getElementById("contact-form");
  if (form) {
    var msg = document.getElementById("form-msg");
    var ta = form.querySelector("#message"), counter = form.querySelector("#message-count");
    if (ta && counter) ta.addEventListener("input", function () { counter.textContent = ta.value.length + " / 2000"; });

    var rules = {
      name: function (v) { return v.trim().length >= 2 ? "" : "Enter your full name (at least 2 characters)."; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Enter an email address like name@example.com."; },
      topic: function (v) { return v ? "" : "Choose what your message is about."; },
      message: function (v) { var l = v.trim().length; return l < 20 ? "Write at least 20 characters so we can help." : (l > 2000 ? "Keep your message under 2,000 characters." : ""); },
      consent: function (_, el) { return el.checked ? "" : "Tick the box so we can reply to you."; }
    };
    function check(el) {
      var fn = rules[el.name]; if (!fn) return true;
      var err = fn(el.value, el), box = document.getElementById(el.id + "-err");
      el.setAttribute("aria-invalid", err ? "true" : "false");
      if (box) { box.textContent = err; box.classList.toggle("show", !!err); }
      return !err;
    }
    Object.keys(rules).forEach(function (n) {
      var el = form.elements[n]; if (!el) return;
      el.addEventListener("blur", function () { if (el.value || el.type === "checkbox") check(el); });
      el.addEventListener("input", function () { if (el.getAttribute("aria-invalid") === "true") check(el); });
      el.addEventListener("change", function () { if (el.getAttribute("aria-invalid") === "true") check(el); });
    });
    function show(type, title, text) { msg.className = "msg show " + type; msg.innerHTML = ""; var s = document.createElement("strong"); s.textContent = title; msg.appendChild(s); msg.appendChild(document.createTextNode(text)); msg.focus(); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var firstBad = null;
      Object.keys(rules).forEach(function (n) { var el = form.elements[n]; if (el && !check(el) && !firstBad) firstBad = el; });
      if (firstBad) { show("bad", "Please fix the highlighted fields.", " Each field explains what is needed."); firstBad.focus(); return; }
      if (form.elements["company_website"].value) return; // spam trap

      var data = { name: form.name.value.trim(), email: form.email.value.trim(), organisation: form.organisation.value.trim(), topic: form.topic.value, message: form.message.value.trim() };
      var submit = form.querySelector("[type=submit]");

      if (C.formEndpoint) {
        submit.disabled = true; submit.textContent = "Sending…";
        fetch(C.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw new Error(r.status); form.reset(); if (counter) counter.textContent = "0 / 2000";
            show("ok", "Thank you — your message has been sent.", " The team will reply to " + data.email + "."); })
          .catch(function () { show("bad", "Your message could not be sent.", " Please try again in a moment" + (C.email ? ", or email " + C.email + " directly." : ".")); })
          .finally(function () { submit.disabled = false; submit.textContent = "Send message"; });
      } else if (C.email) {
        var body = "Name: " + data.name + "\nEmail: " + data.email + (data.organisation ? "\nOrganisation: " + data.organisation : "") + "\n\n" + data.message;
        window.location.href = "mailto:" + C.email + "?subject=" + encodeURIComponent("[" + data.topic + "] Message from " + data.name) + "&body=" + encodeURIComponent(body);
        show("info", "Your email app should open now.", " Press Send there to deliver your message.");
      } else {
        show("info", "The contact form isn't connected yet.", " The project email address will be added soon. Please check back shortly.");
      }
    });
  }
})();
