/*
 * The wedding tools tour as a film, for the home page to frame (scenes/wedding-tour.tsx).
 *
 * The film is a recording of the real tools playing their own script on the sample wedding, in four
 * versions: tour-<light|dark>-<1440|390>.mp4, with the times its fourteen beats begin kept below. This page plays one of them and speaks to the page that frames it:
 *
 *   it says   { type: "wedding-tour", event: "ready" | "beat" | "playing" | "paused" | "ended", beat, total, tool }
 *   it hears  { type: "wedding-tour", command: "play" | "pause" | "replay" | "seek", tool? }
 *
 * A seek lands on the chapter's first picture and waits there; the framing page says play.
 * Only the page that frames it, on this same site, is listened to or spoken to.
 */
(function () {
  "use strict";
  if (window.parent === window) return;
  var q = new URLSearchParams(location.search);
  var theme = q.get("theme") === "dark" ? "dark" : "light";
  var width = window.innerWidth < 600 ? 390 : 1440;
  var slow = Number(q.get("slow"));
  var base = "tour-" + theme + "-" + width;
  var video = document.getElementById("film");
  var TOTAL = 14;
  var FIRST = { guests: 1, money: 7, seating: 11 };
  var toolOf = function (beat) { return beat >= 11 ? "seating" : beat >= 7 ? "money" : "guests"; };

  var starts = null; // seconds at which beats 1..14 begin
  var shown = 0; // the last beat said
  var again = false; // say the beat on show once more when play resumes (after a seek)
  var raf = 0;
  var ready = false;

  function say(event, beat, error) {
    var b = Math.max(1, beat || shown || 1);
    var message = { type: "wedding-tour", event: event, beat: beat || shown || 0, total: TOTAL, tool: toolOf(b) };
    if (error) message.error = true;
    window.parent.postMessage(message, location.origin);
  }
  function beatAt(t) {
    var n = 1;
    for (var i = 0; i < starts.length; i++) if (t + 0.02 >= starts[i]) n = i + 1;
    return n;
  }
  function tick() {
    raf = 0;
    if (video.paused || video.ended) return;
    var n = beatAt(video.currentTime);
    if (n !== shown || again) {
      shown = n;
      again = false;
      say("beat", n);
    }
    raf = requestAnimationFrame(tick);
  }
  function play() {
    if (!ready) return;
    if (video.ended) video.currentTime = 0;
    var p = video.play();
    if (p && p.catch) p.catch(function () { say("paused"); });
  }

  video.addEventListener("playing", function () {
    if (shown && !again) say("playing");
    if (!raf) raf = requestAnimationFrame(tick);
  });
  video.addEventListener("pause", function () {
    if (!video.ended && !seeking) say("paused");
  });
  video.addEventListener("ended", function () {
    shown = TOTAL;
    say("ended", TOTAL);
  });
  video.addEventListener("error", function () { say("ready", 0, true); });

  var seeking = false;
  function seekTo(beat, then) {
    seeking = true;
    video.pause();
    var done = function () {
      video.removeEventListener("seeked", done);
      seeking = false;
      then();
    };
    video.addEventListener("seeked", done);
    video.currentTime = Math.max(0, starts[beat - 1]);
  }

  window.addEventListener("message", function (e) {
    if (e.source !== window.parent || e.origin !== location.origin) return;
    var d = e.data;
    if (!d || typeof d !== "object" || d.type !== "wedding-tour" || !ready) return;
    if (d.command === "play") play();
    else if (d.command === "pause") video.pause();
    else if (d.command === "replay") {
      seekTo(1, function () {
        shown = 0;
        again = true;
        play();
      });
    } else if (d.command === "seek") {
      var first = FIRST[d.tool];
      if (!first) return;
      seekTo(first, function () {
        shown = first;
        again = true;
        say("paused", first);
      });
    }
  });

  // When each of the fourteen beats begins in each film, in seconds (measured as it was recorded).
  var BEATS = {"tour-light-1440":[0.072,0.935,2.35,6.784,9.562,11.865,13.167,15.804,18.081,23.402,28.702,30.032,33.268,38.7],"tour-light-390":[0.067,1.286,3.033,7.716,10.813,13.132,14.783,17.936,19.434,23.735,28.7,30.481,33.387,38.509],"tour-dark-1440":[0.082,0.942,2.341,6.776,9.546,11.84,13.123,15.758,18.039,23.349,28.629,29.941,33.176,38.625],"tour-dark-390":[0.062,1.275,3.005,7.706,10.803,13.122,14.773,17.933,19.424,23.741,28.707,30.487,33.395,38.478]};
  starts = BEATS[base];
  if (!starts || starts.length !== TOTAL) return say("ready", 0, true);
  var go = function () {
    if (ready) return;
    ready = true;
    if (slow > 1) video.playbackRate = Math.max(0.1, 1 / slow);
    say("ready", 0);
  };
  video.addEventListener("loadeddata", go);
  video.src = base + ".mp4";
  video.load();
  if (video.readyState >= 2) go();
})();
