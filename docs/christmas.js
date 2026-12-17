/* ======================================================================
   CHRISTMAS
   Everything festive on the site is controlled from this one file:
   the falling snow, Miner Willy's Santa hat and the snowy CRASH logo.
   ====================================================================== */
(function () {

    /* ---------- THE MAIN SWITCH ----------
       "auto" = festive in December only (leave it on this)
       "on"   = festive now, whatever the date (handy for testing)
       "off"  = no Christmas at all                                    */
    var CHRISTMAS = "auto";

    /* ---------- SNOW SETTINGS - safe to change ---------- */
    var FLAKES_DESKTOP = 80;    /* Number of flakes on a computer screen */
    var FLAKES_MOBILE  = 35;    /* Number of flakes on a phone (900px wide or less) */
    var SMALLEST       = 2;     /* Smallest flake, in pixels across */
    var LARGEST        = 5;     /* Largest flake, in pixels across */
    var FALL_SPEED     = 40;    /* How fast the snow falls - bigger is faster */
    var SWAY           = 20;    /* How far flakes drift from side to side */
    var BRIGHTNESS     = 0.75;  /* 0 is invisible, 1 is solid */
    var COLOUR         = "#ffffff";  /* Flake colour - white. #b0d0ff is a pale icy blue */
    var SOFTNESS       = 1;     /* 0 is a crisp dot, 1 is very soft and hazy */
    /* ---------------------------------------------------- */

    var festive = CHRISTMAS === "on" ||
                  (CHRISTMAS === "auto" && new Date().getMonth() === 11);   /* 11 = December, JavaScript counts from 0 */
    if (!festive) return;

    /* ==================================================================
       PICTURES
       Any image with a data-christmas="..." on it swaps to that picture.
       If the festive picture needs showing at a different height, add
       data-christmas-height="..." as well. For example:

         <img src="willy1r.gif" height="44"
              data-christmas="willy1r_santa.gif" data-christmas-height="50">

       To make another picture festive, add those to its <img> and make
       sure this file is loaded at the bottom of that page. No changes
       are needed here.
       ================================================================== */
    var pictures = document.querySelectorAll("img[data-christmas]");
    for (var p = 0; p < pictures.length; p++) {
        var img = pictures[p];
        img.src = img.getAttribute("data-christmas");
        if (img.getAttribute("data-christmas-height")) {
            img.setAttribute("height", img.getAttribute("data-christmas-height"));
        }
    }

    /* ==================================================================
       FALLING SNOW
       Only on the main wrapper pages (the ones holding the frames), so
       there is one sheet of snow over the whole window. Clicks pass
       straight through it. Visitors who have turned animations off on
       their device see no snow.
       ================================================================== */
    if (!document.querySelector("iframe.zxsa-bottom")) return;

    if (window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var canvas = document.createElement("canvas");
    var pen = canvas.getContext && canvas.getContext("2d");
    if (!pen || !window.requestAnimationFrame) return;     /* Very old browser */

    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%;" +
                           "pointer-events:none; z-index:2000;";
    document.body.appendChild(canvas);

    var width = 0;
    var height = 0;
    var flakes = [];
    var last = null;

    /* One soft-edged flake is drawn here, out of sight, then stamped onto
       the screen over and over at different sizes */
    var stamp = document.createElement("canvas");
    stamp.width = stamp.height = 64;
    var ink = stamp.getContext("2d");
    var fade = ink.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, "rgba(255, 255, 255, 1)");
    fade.addColorStop(Math.max(0, Math.min(0.95, 1 - SOFTNESS)), "rgba(255, 255, 255, 1)");
    fade.addColorStop(1, "rgba(255, 255, 255, 0)");
    ink.fillStyle = fade;
    ink.fillRect(0, 0, 64, 64);
    ink.globalCompositeOperation = "source-in";      /* Now tint it */
    ink.fillStyle = COLOUR;
    ink.fillRect(0, 0, 64, 64);

    function between(low, high) {
        return low + Math.random() * (high - low);
    }

    function newFlake() {
        var size = between(SMALLEST, LARGEST);
        return {
            x: between(0, width),
            y: between(0, height),
            radius: size / 2,
            /* Bigger flakes look nearer, so they fall a little faster */
            speed: FALL_SPEED * (0.5 + size / LARGEST),
            phase: between(0, Math.PI * 2)      /* So they do not sway in step */
        };
    }

    /* Match the sheet to the window, and have the right number of flakes */
    function resize() {
        var oldWidth = width;
        var oldHeight = height;
        var sharp = window.devicePixelRatio || 1;

        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = width * sharp;
        canvas.height = height * sharp;
        pen.setTransform(sharp, 0, 0, sharp, 0, 0);

        /* Spread the existing flakes over the new window size */
        for (var i = 0; i < flakes.length; i++) {
            if (oldWidth) flakes[i].x *= width / oldWidth;
            if (oldHeight) flakes[i].y *= height / oldHeight;
        }

        var wanted = window.innerWidth <= 900 ? FLAKES_MOBILE : FLAKES_DESKTOP;
        while (flakes.length < wanted) flakes.push(newFlake());
        flakes.length = wanted;
    }

    function draw(now) {
        /* Seconds since the last picture. Capped so the snow does not leap
           after the visitor has been away on another tab */
        var seconds = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
        last = now;

        pen.clearRect(0, 0, width, height);
        pen.globalAlpha = BRIGHTNESS;

        for (var i = 0; i < flakes.length; i++) {
            var flake = flakes[i];

            flake.y += flake.speed * seconds;
            flake.phase += seconds;

            if (flake.y > height + flake.radius) {      /* Off the bottom: */
                flake.y = -flake.radius;                /* start again at the top */
                flake.x = between(0, width);
            }

            /* Soft edges look smaller, so draw a little bigger to make up */
            var reach = flake.radius * (1 + SOFTNESS);
            pen.drawImage(stamp, flake.x + Math.sin(flake.phase) * SWAY - reach,
                          flake.y - reach, reach * 2, reach * 2);
        }

        window.requestAnimationFrame(draw);
    }

    resize();
    window.addEventListener("resize", resize);
    window.requestAnimationFrame(draw);

})();
