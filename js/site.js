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

  function setupForm() {
    var form = document.getElementById("baseline-form");
    if (!form) return;
    var status = document.getElementById("baseline-status");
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
      var href = "mailto:greg@basewaves.com?subject=" + encodeURIComponent("Baseline request from " + name) + "&body=" + encodeURIComponent(body);
      status.hidden = false;
      status.className = "ea-form-status";
      status.textContent = "Your email app should open with this Baseline request addressed to greg@basewaves.com. If it does not, write to that address and include the same details.";
      window.location.href = href;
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
