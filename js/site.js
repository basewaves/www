(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phoneMq = window.matchMedia("(max-width: 600px)");

  function phone() {
    return phoneMq.matches;
  }

  function sourcesFor(name) {
    var suffix = phone() ? "-phone" : "";
    return {
      webm: "/media/flagship/" + name + suffix + ".webm",
      mp4: "/media/flagship/" + name + suffix + ".mp4"
    };
  }

  function attachLoop(video) {
    if (reduced) {
      video.remove();
      return;
    }
    var name = video.getAttribute("data-loop");
    var src = sourcesFor(name);
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    var webm = document.createElement("source");
    webm.src = src.webm;
    webm.type = "video/webm";
    var mp4 = document.createElement("source");
    mp4.src = src.mp4;
    mp4.type = "video/mp4";
    video.appendChild(webm);
    video.appendChild(mp4);
    video.load();
    var play = video.play();
    if (play && play.catch) play.catch(function () {});
    video.addEventListener("playing", function () {
      var hero = video.closest(".ea-hero-img");
      if (hero) hero.classList.add("is-playing");
      var frame = video.closest(".ea-ws-frame");
      if (frame) frame.classList.add("is-playing");
    });
  }

  function setupMedia() {
    var hero = document.querySelector("video[data-loop='hero']");
    if (hero) {
      if (reduced) hero.remove();
      else {
        var startHero = function () { attachLoop(hero); };
        if ("requestIdleCallback" in window) requestIdleCallback(startHero, { timeout: 1200 });
        else setTimeout(startHero, 200);
      }
    }

    var lazy = document.querySelectorAll("video[data-loop]:not([data-loop='hero'])");
    if (!lazy.length) return;
    if (reduced) {
      lazy.forEach(function (v) { v.remove(); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        attachLoop(entry.target);
        io.unobserve(entry.target);
      });
    }, { rootMargin: "200px" });
    lazy.forEach(function (v) { io.observe(v); });
  }

  function setupMenu() {
    var btn = document.querySelector(".ea-menu-btn");
    var nav = document.querySelector(".ea-nav");
    if (!btn || !nav) return;
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  function fieldValue(form, name) {
    var el = form.elements.namedItem(name);
    if (!el) return "";
    if (el instanceof RadioNodeList) return el.value || "";
    return (el.value || "").trim();
  }

  function mailtoHref(name, email, phoneNum, place, note, times) {
    var body = [
      "Baseline request",
      "",
      "Name: " + name,
      "Email: " + email,
      "Phone: " + (phoneNum || "(not given)"),
      "Where: " + place,
      "Preferred times: " + times,
      "",
      "What is going on:",
      note
    ].join("\n");
    return "mailto:greg@basewaves.com?subject=" + encodeURIComponent("New Baseline request: " + name) + "&body=" + encodeURIComponent(body);
  }

  function setupForm() {
    var form = document.getElementById("baseline-form");
    if (!form) return;
    var status = document.getElementById("baseline-status");
    var submit = form.querySelector('button[type="submit"]');
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = fieldValue(form, "name");
      var email = fieldValue(form, "email");
      var phoneNum = fieldValue(form, "phone");
      var place = fieldValue(form, "place");
      var note = fieldValue(form, "note");
      var times = fieldValue(form, "times");
      var errors = [];
      if (!name) errors.push("Please add your name.");
      if (!email || email.indexOf("@") < 1) errors.push("Please add an email Greg can reply to.");
      if (!place) errors.push("Please choose in person in Austin or remote.");
      if (!note) errors.push("Please share a short note about what is going on for you.");
      if (!times) errors.push("Please share preferred times.");
      if (errors.length) {
        status.hidden = false;
        status.className = "ea-form-status ea-form-error";
        status.textContent = errors.join(" ");
        return;
      }

      var fallback = mailtoHref(name, email, phoneNum, place, note, times);
      if (submit) submit.disabled = true;
      status.hidden = false;
      status.className = "ea-form-status";
      status.textContent = "Sending your Baseline request…";

      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          access_key: "e6364fe4-f11a-447e-bc1e-ee7231b74ad3",
          subject: "New Baseline request: " + name,
          from_name: "BASEWAVES website",
          replyto: email,
          email: email,
          name: name,
          phone: phoneNum || "(not given)",
          place: place,
          times: times,
          note: note,
          botcheck: false
        })
      }).then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        });
      }).then(function (result) {
        if (result.ok && result.data && result.data.success) {
          status.className = "ea-form-status";
          status.textContent = "Thank you. Your Baseline request is with Greg. He will reply to the email you entered.";
          form.reset();
          return;
        }
        throw new Error((result.data && result.data.message) || "Web3Forms did not accept the request.");
      }).catch(function () {
        status.className = "ea-form-status ea-form-error";
        status.textContent = "The request could not be sent from this page. Your email app should open with the same details addressed to greg@basewaves.com. If it does not, write to that address directly.";
        window.location.href = fallback;
      }).then(function () {
        if (submit) submit.disabled = false;
      });
    });
  }

  function boot() {
    setupMedia();
    setupMenu();
    setupForm();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
