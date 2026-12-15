/*
 * The wedding tools tour as a film, for the home page to frame (scenes/wedding-tour.tsx).
 *
 * The film is a recording of the real tools playing their own script on the sample wedding, in four
 * versions: tour-<light|dark>-<1200|390>.mp4, with the times its fourteen beats begin kept below. This page plays one of them and speaks to the page that frames it:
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
  var width = window.innerWidth < 600 ? 390 : 1200;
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
  var BEATS = {"tour-light-1200":[0.039,0.904,2.287,6.554,9.292,11.853,13.137,15.738,18.003,23.288,28.605,29.92,33.104,38.486],"tour-dark-1200":[0.037,0.904,2.286,6.552,9.338,11.902,13.186,15.804,18.068,23.356,28.672,30.002,33.171,38.587],"tour-light-390":[0.035,1.242,2.941,7.641,10.754,13.04,14.691,17.813,19.325,23.626,28.592,30.372,33.175,37.893],"tour-dark-390":[0.039,1.253,2.952,7.618,10.717,12.984,14.635,17.823,19.359,23.72,28.705,30.483,33.454,38.187]};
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
