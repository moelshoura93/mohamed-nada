(function () {
    'use strict';

    var ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
    var WEDDING_AT = new Date('2027-03-11T16:11:00+02:00').getTime();
    var GROOM_WHATSAPP = '201203557701';

    function toArabicDigits(value, pad) {
        var text = String(value);
        while (text.length < (pad || 2)) { text = '0' + text; }
        return text.replace(/[0-9]/g, function (digit) { return ARABIC_DIGITS[Number(digit)]; });
    }

    var page = document.getElementById('page');
    var splash = document.getElementById('splash');
    var invite = document.getElementById('invite');
    var audio = document.getElementById('music');
    var openButton = document.getElementById('openBtn');
    var soundButtons = Array.prototype.slice.call(document.querySelectorAll('[data-sound]'));
    var soundLabels = Array.prototype.slice.call(document.querySelectorAll('[data-sound-label]'));

    /* every step is isolated: one failure must never stop the invitation from opening */
    function safe(fn) { try { fn(); } catch (error) { /* keep going */ } }

    /* entrance animations start after the first paint, so a slow device never shows a blank page */
    safe(function () {
        var add = function () { if (page) { page.classList.add('is-animated'); } };
        if (typeof requestAnimationFrame === 'function') { requestAnimationFrame(add); } else { setTimeout(add, 0); }
        /* if the first frame never arrives, still mark the page animated */
        setTimeout(add, 1000);
    });

    /* ---------- countdown ---------- */
    var daysOut = document.getElementById('cd-days');
    var hoursOut = document.getElementById('cd-hours');
    var minutesOut = document.getElementById('cd-minutes');
    var secondsOut = document.getElementById('cd-seconds');

    function tick() {
        var left = Math.max(0, WEDDING_AT - Date.now());
        var days = Math.floor(left / 86400000);
        var hours = Math.floor((left % 86400000) / 3600000);
        var minutes = Math.floor((left % 3600000) / 60000);
        var seconds = Math.floor((left % 60000) / 1000);
        daysOut.textContent = toArabicDigits(days, days > 99 ? 3 : 2);
        hoursOut.textContent = toArabicDigits(hours);
        minutesOut.textContent = toArabicDigits(minutes);
        secondsOut.textContent = toArabicDigits(seconds);
    }
    safe(function () { tick(); setInterval(tick, 1000); });

    /* ---------- music ---------- */
    function setPlaying(isPlaying) {
        soundButtons.forEach(function (button) {
            button.classList.toggle('is-playing', isPlaying);
            button.setAttribute('aria-pressed', isPlaying ? 'true' : 'false');
            button.setAttribute('aria-label', isPlaying ? 'كتم الموسيقى' : 'تشغيل الموسيقى');
        });
        soundLabels.forEach(function (label) {
            label.textContent = isPlaying ? 'الموسيقى شغالة' : 'من غير موسيقى';
        });
    }

    function startMusic() {
        safe(function () {
            audio.volume = 0.5;
            if (audio.preload === 'none') { audio.load(); }
            var playing = audio.play();
            if (playing && typeof playing.then === 'function') {
                playing.then(function () { setPlaying(true); }).catch(function () { setPlaying(false); });
            } else {
                setPlaying(true);
            }
        });
    }

    safe(function () {
        audio.addEventListener('play', function () { setPlaying(true); });
        audio.addEventListener('pause', function () { setPlaying(false); });
    });

    safe(function () {
        soundButtons.forEach(function (button) {
            button.addEventListener('click', function () {
                if (audio.paused) { startMusic(); } else { audio.pause(); }
            });
        });
    });

    /* ---------- open the invitation ---------- */
    function openInvite(withMusic) {
        page.classList.remove('is-closed');
        page.classList.add('is-open');
        splash.setAttribute('aria-hidden', 'true');
        if (withMusic) { startMusic(); }
    }

    if (openButton) { openButton.addEventListener('click', function () { openInvite(true); }); }

    /* a direct link to the invitation itself: /#open skips the opening screen */
    safe(function () { if (location.hash === '#open') { openInvite(false); } });

    /* ---------- RSVP ---------- */
    var nameInput = document.getElementById('rsvpName');
    var guestCount = document.getElementById('guestCount');
    var rsvpAction = document.getElementById('rsvpAction');
    var guests = 2;

    function disabledButton(label, kind) {
        var span = document.createElement('span');
        span.className = 'wv-button ' + kind + ' is-disabled';
        span.setAttribute('aria-disabled', 'true');
        span.textContent = label;
        return span;
    }

    function sendButton(label, href, kind) {
        var link = document.createElement('a');
        link.className = 'wv-button ' + kind;
        link.href = href;
        link.target = '_blank';
        link.rel = 'noreferrer';
        link.textContent = label;
        return link;
    }

    function renderRsvp() {
        var guestName = nameInput.value.trim();
        guestCount.textContent = toArabicDigits(guests, 1);
        rsvpAction.innerHTML = '';
        if (!guestName) {
            rsvpAction.appendChild(disabledButton('اكتب اسمك الأول', 'wv-button-solid'));
            return;
        }
        var message = 'أكد حضور: ' + guestName + '\nعدد الأفراد: ' + toArabicDigits(guests, 1);
        rsvpAction.appendChild(sendButton('ابعت التأكيد على واتساب', 'https://wa.me/' + GROOM_WHATSAPP + '?text=' + encodeURIComponent(message), 'wv-button-solid'));
    }

    safe(function () {
        nameInput.addEventListener('input', renderRsvp);
        document.getElementById('guestPlus').addEventListener('click', function () {
            guests = Math.min(10, guests + 1);
            renderRsvp();
        });
        document.getElementById('guestMinus').addEventListener('click', function () {
            guests = Math.max(1, guests - 1);
            renderRsvp();
        });
        renderRsvp();
    });

    /* ---------- congratulation message ---------- */
    var noteInput = document.getElementById('noteText');
    var noteAction = document.getElementById('noteAction');

    function renderNote() {
        var guestName = nameInput.value.trim();
        var note = noteInput.value.trim();
        noteAction.innerHTML = '';
        if (!note) {
            noteAction.appendChild(disabledButton('اكتب تهنئتك الأول', 'wv-button-quiet'));
            return;
        }
        var message = 'تهنئة لمحمد وندى من ' + (guestName || 'ضيف') + ':\n' + note;
        noteAction.appendChild(sendButton('ابعت التهنئة على واتساب', 'https://wa.me/' + GROOM_WHATSAPP + '?text=' + encodeURIComponent(message), 'wv-button-quiet'));
    }

    safe(function () {
        noteInput.addEventListener('input', renderNote);
        nameInput.addEventListener('input', renderNote);
        renderNote();
    });
})();
