/* =====================================================================
   script.js — Raffy's Anime Profile
   1. Adaptive header
   2. Entrance animation
   3. Gallery
   4. Spotify player (config.js)
   ===================================================================== */

// Adaptive Header
(function () {
    const header = document.getElementById('site-header');
    const links = [...header.querySelectorAll('.menu a')];
    const sections = [...document.querySelectorAll('.sec')];

    function setActive(id) {
        header.setAttribute('data-theme', id);
        links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
    }

    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-45% 0px -54% 0px' });
    sections.forEach(s => observer.observe(s));
})();


// Entrance Animation
(function () {
    const root = document.documentElement;
    let lastId = '', lastTime = 0;

    function play(block) {
        block.classList.remove('pre');
        void block.offsetWidth;
        block.classList.add('animate');
    }

    function replay(section) {
        const block = section && section.querySelector('.block');
        if (!block) return;
        block.classList.remove('animate');
        block.classList.add('pre');
        clearTimeout(block._timer);
        let done = false;
        const go = () => { if (done) return; done = true; play(block); };
        window.addEventListener('scrollend', go, { once: true });
        block._timer = setTimeout(go, 600);
    }

    function sectionById(id) {
        const section = document.getElementById(id);
        return section && section.classList.contains('sec') ? section : null;
    }

    const first = document.getElementById(root.getAttribute('data-boot'));
    const firstBlock = first && first.querySelector('.block');
    if (firstBlock) firstBlock.classList.add('animate');
    root.removeAttribute('data-boot');

    document.querySelectorAll('a[href^="#"]').forEach(a => {
        a.addEventListener('click', () => {
            const id = a.getAttribute('href').slice(1);
            const section = sectionById(id);
            if (!section) return;
            lastId = id;
            lastTime = Date.now();
            replay(section);
        });
    });

    window.addEventListener('hashchange', () => {
        const id = location.hash.slice(1);
        if (id === lastId && Date.now() - lastTime < 800) return;
        const section = sectionById(id);
        if (section) replay(section);
    });
})();


// Flip Animation
(function () {
    const stage = document.getElementById('gallery-stage');
    if (!stage) return;

    const cards = [...stage.querySelectorAll('.gallery-card')];
    const hits = [...stage.querySelectorAll('.gallery-hit')];
    const videos = [...stage.querySelectorAll('video')];
    const soundBtns = [...stage.querySelectorAll('.gallery-sound')];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let current = 0;

    function showVideoError(video, text) {
        const box = video.parentNode;
        if (box.querySelector('.gallery-error')) return;
        const p = document.createElement('p');
        p.className = 'gallery-error';
        p.textContent = text;
        box.appendChild(p);
        console.warn('[Gallery] ' + video.getAttribute('src') + ' -> ' + text);
    }

    function diagnose(video) {
        const src = video.getAttribute('src');
        fetch(src, { method: 'HEAD' }).then(r => {
            if (!r.ok) {
                showVideoError(video, 'HTTP ' + r.status + ': "' + src + '" not found. Check the folder/file name and its upper/lower case.');
                return;
            }
            const size = parseInt(r.headers.get('content-length') || '0', 10);
            showVideoError(video, size && size < 2000
                ? 'The file is only ' + size + ' bytes (probably a Git LFS pointer, not the real video).'
                : 'The file exists but cannot be decoded by this browser (check the codec: VP8/VP9/AV1).');
        }).catch(() => showVideoError(video, 'Could not load "' + src + '".'));
    }

    videos.forEach(v => {
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        const play = () => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
        v.addEventListener('error', () => diagnose(v));
        v.addEventListener('loadeddata', play);
        play();
    });

    function setSound(btn, on) {
        const v = btn.closest('.gallery-card').querySelector('video');
        v.muted = !on;
        if (on) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.textContent = on ? '🔊 On' : '🔇 Off';
        btn.setAttribute('aria-label', (on ? 'Mute ' : 'Unmute ') + v.getAttribute('aria-label'));
    }

    soundBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const turnOn = btn.getAttribute('aria-pressed') !== 'true';
            if (turnOn) soundBtns.forEach(other => { if (other !== btn) setSound(other, false); });
            setSound(btn, turnOn);
        });
    });

    function pauseYouTube(card) {
        const frame = card.querySelector('iframe');
        if (frame && frame.contentWindow) {
            frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: '' }), '*');
        }
    }

    function select(i) {
        if (i < 0 || i === current) return;

        cards.forEach(c => c.getAnimations().forEach(a => a.cancel()));
        const first = cards.map(c => c.getBoundingClientRect());

        pauseYouTube(cards[current]);
        current = i;
        cards.forEach((c, k) => c.classList.toggle('is-main', k === i));
        if (reduceMotion.matches) return;

        cards.forEach((c, k) => {
            const last = c.getBoundingClientRect();
            const dx = first[k].left - last.left, dy = first[k].top - last.top;
            const sx = first[k].width / last.width, sy = first[k].height / last.height;
            if (!dx && !dy && sx === 1 && sy === 1) return;
            c.animate([
                { transformOrigin: 'top left', transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` },
                { transformOrigin: 'top left', transform: 'none' }
            ], { duration: 550, easing: 'cubic-bezier(.2, .7, .2, 1)' });
        });
    }

    hits.forEach(btn => {
        btn.addEventListener('click', () => {
            select(cards.findIndex(c => c.id === btn.getAttribute('data-target')));
        });
    });
})();


// Spotify Player
function initSpotifyPlayer() {
    const listEl = document.getElementById('playlist');
    const playerEl = document.getElementById('player');
    const shuffleBtn = document.getElementById('shuffle');
    const trackListEl = document.getElementById('tracklist');
    const trackHeadEl = document.getElementById('tracklist-head');
    const noteEl = document.querySelector('#music .note');
    if (!listEl || !playerEl || !shuffleBtn || !trackListEl || !trackHeadEl) return;

    let api = null, controller = null, fallbackFrame = null, mode = 'wait';
    let pendingUri = '', currentIndex = -1, currentItem = null, wantPlay = false;
    let shuffleOn = !!SHUFFLE_DEFAULT, queueMode = false, queue = [], qPos = -1, lastTrackId = '', lastUri = '';
    let prev = { pos: 0, dur: 0, paused: true, t: 0 };
    let lastEvt = null;
    let advancing = false, endTimer = 0, retryTimer = 0, playConfirmed = false, loadedAt = 0, listToken = 0;
    let blockedUntil = 0, titleQueue = [], titleRunning = false, titleTimer = 0, titleObserver = null, saveTimer = 0;
    const TITLE_KEY = 'spotifyTrackTitles';
    let titleStore = {};                          // track id -> title, remembered between visits (fewer requests)
    try { titleStore = JSON.parse(localStorage.getItem(TITLE_KEY) || '{}') || {}; } catch (e) { titleStore = {}; }
    const cache = {};

    function showMessage(html) { playerEl.innerHTML = '<p class="empty">' + html + '</p>'; }

    if (!SPOTIFY_LIST.length) {
        showMessage('Spotify list are empty.');
        shuffleBtn.hidden = true;
        return;
    }
    showMessage('Loading Spotify player...');

    // Helper
    function embedUrl(uri) {
        const m = uri.match(/^spotify:([a-z]+):([A-Za-z0-9]+)$/);
        return m ? 'https://open.spotify.com/embed/' + m[1] + '/' + m[2] : '';
    }

    function oembed(url) {
        if (cache[url]) return Promise.resolve(cache[url]);
        return fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(url))
            .then(r => {
                if (r.status === 429) { blockedUntil = Date.now() + 60000; return null; }   // Too Many Requests: stop asking for a minute
                return r.ok ? r.json() : null;
            })
            .then(j => { if (j) cache[url] = j; return j; })
            .catch(() => null);
    }

    // Track list (from the .txt file) and queue
    function tracksOf(item) {
        if (item._ids) return item._ids;
        const re = /(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/|spotify:track:)([A-Za-z0-9]{22})/g;
        const ids = new Set();
        let m;
        const source = (item.tracks || '') + '\n' + (item.url || '');   // a single track link in `url` = a one-song list
        while ((m = re.exec(source))) ids.add(m[1]);
        item._ids = [...ids];
        return item._ids;
    }

    function shuffled(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    // Shuffle OFF = file order, shuffle ON = random order. Called when the queue runs out.
    function nextTrackId() {
        if (qPos + 1 >= queue.length) {
            const ids = tracksOf(currentItem);
            queue = shuffleOn ? shuffled(ids) : ids.slice();
            if (shuffleOn && queue.length > 1 && queue[0] === lastTrackId) {
                [queue[0], queue[queue.length - 1]] = [queue[queue.length - 1], queue[0]];
            }
            qPos = -1;
        }
        qPos++;
        lastTrackId = queue[qPos];
        return lastTrackId;
    }

    // Re-plan the upcoming songs around the song that is playing now (used by manual pick and the shuffle button)
    function rebuildQueue() {
        if (!currentItem || !lastTrackId) return;
        const ids = tracksOf(currentItem);
        if (shuffleOn) { queue = [lastTrackId].concat(shuffled(ids.filter(x => x !== lastTrackId))); qPos = 0; }
        else { queue = ids.slice(); qPos = Math.max(0, ids.indexOf(lastTrackId)); }
    }

    function renderTracklist(item, ids) {
        listToken++;
        trackListEl.innerHTML = '';
        trackListEl.scrollTop = 0;
        trackHeadEl.textContent = ids.length ? item.title + ' \u2022 ' + ids.length + (ids.length === 1 ? ' track' : ' tracks') : item.title;
        if (!ids.length) {
            const li = document.createElement('li');
            li.className = 'tracklist-empty';
            li.textContent = item.loadError
                ? 'Track list failed to load (' + item.loadError + '). Check the file name and its upper/lower case.'
                : 'No Spotify track links found in this playlist file.';
            trackListEl.appendChild(li);
            return;
        }
        ids.forEach((id, n) => {
            const li = document.createElement('li');
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'track-row';
            b.dataset.id = id;
            b.innerHTML = '<span class="track-num"></span><span class="track-name"></span>';
            b.querySelector('.track-num').textContent = n + 1;
            b.querySelector('.track-name').textContent = 'Track ' + (n + 1);
            b.addEventListener('click', () => pickTrack(id));
            li.appendChild(b);
            trackListEl.appendChild(li);
        });
        fillTitles();
    }

    // Titles: remembered titles first (no network), then only the rows that are on screen,
    // one request at a time with a short pause. After an HTTP 429 everything waits a minute.
    function setTitle(row, title) { row.querySelector('.track-name').textContent = title; }

    function saveTitlesLater() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
            try { localStorage.setItem(TITLE_KEY, JSON.stringify(titleStore)); } catch (e) {}
        }, 1000);
    }

    function pumpTitles(token) {
        if (titleRunning || token !== listToken) return;
        titleRunning = true;
        const next = () => {
            if (token !== listToken) return;
            if (!titleQueue.length) { titleRunning = false; return; }
            const wait = blockedUntil - Date.now();
            if (wait > 0) { titleTimer = setTimeout(next, wait + 200); return; }
            const row = titleQueue.shift();
            oembed('https://open.spotify.com/track/' + row.dataset.id).then(j => {
                if (token !== listToken) return;
                if (j && j.title) { setTitle(row, j.title); titleStore[row.dataset.id] = j.title; saveTitlesLater(); }
                else if (blockedUntil > Date.now()) titleQueue.unshift(row);   // rate limited: retry after the pause
                titleTimer = setTimeout(next, 250);
            });
        };
        next();
    }

    function fillTitles() {
        const token = listToken;
        clearTimeout(titleTimer);
        titleRunning = false;
        titleQueue = [];
        if (titleObserver) { titleObserver.disconnect(); titleObserver = null; }

        const missing = [];
        trackListEl.querySelectorAll('.track-row').forEach(row => {
            const t = titleStore[row.dataset.id];
            if (t) setTitle(row, t); else missing.push(row);
        });
        if (!missing.length) return;

        if (!('IntersectionObserver' in window)) {
            titleQueue = missing.slice(0, 15);
            pumpTitles(token);
            return;
        }
        titleObserver = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;
                titleObserver.unobserve(e.target);
                titleQueue.push(e.target);
            });
            pumpTitles(token);
        }, { root: trackListEl, rootMargin: '80px 0px' });
        missing.forEach(row => titleObserver.observe(row));
    }

    function markTrack(id) {
        trackListEl.querySelectorAll('.track-row').forEach(b => {
            const on = b.dataset.id === id;
            b.classList.toggle('is-current', on);
            if (!on) { b.removeAttribute('aria-current'); return; }
            b.setAttribute('aria-current', 'true');
            const top = b.offsetTop, bottom = top + b.offsetHeight; // scroll only inside the list
            if (top < trackListEl.scrollTop) trackListEl.scrollTop = Math.max(0, top - 4);
            else if (bottom > trackListEl.scrollTop + trackListEl.clientHeight) trackListEl.scrollTop = bottom - trackListEl.clientHeight + 4;
        });
    }

    function pickTrack(id) {
        if (!currentItem || tracksOf(currentItem).indexOf(id) < 0) return;
        lastTrackId = id;
        rebuildQueue();
        playTrack(id, true);
        ensurePlaying('spotify:track:' + id);
    }

    // Auto-advance to the next song
    function clearEndTimer() { clearTimeout(endTimer); endTimer = 0; }
    function clearRetryTimer() { clearTimeout(retryTimer); retryTimer = 0; }

    function armEndTimer(pos, dur) {
        clearEndTimer();
        const uri = lastUri;
        endTimer = setTimeout(() => {
            endTimer = 0;
            if (queueMode && lastUri === uri) advanceQueue();
        }, Math.max(0, dur - pos) + 1500);
    }

    function ensurePlaying(uri, attempt = 0) {
        clearRetryTimer();
        retryTimer = setTimeout(() => {
            retryTimer = 0;
            if (!queueMode || lastUri !== uri || playConfirmed || !controller) return;
            const st = lastEvt;
            const idle = !st || (st.paused && !st.buffering && st.pos < 1500);
            if (idle) controller.play();
            if (attempt < 3) ensurePlaying(uri, attempt + 1);
        }, attempt === 0 ? 3000 : 4000);
    }

    function advanceQueue() {
        if (advancing || !queueMode) return;
        advancing = true;
        clearEndTimer();
        setTimeout(() => { advancing = false; }, 2000);
        const id = nextTrackId();
        playTrack(id, true);
        ensurePlaying('spotify:track:' + id);
    }

    function onUpdate(e) {
        const d = (e && e.data) || {};
        const now = Date.now();

        // Ignore stale events from the previous song right after loading a new one
        if (queueMode && d.playingURI && d.playingURI !== lastUri && now - loadedAt < 8000) return;

        const pos = d.position || 0;
        const dur = d.duration || prev.dur;
        lastEvt = { paused: !!d.isPaused, buffering: !!d.isBuffering, pos };
        if (queueMode && !d.isPaused && pos > 0) playConfirmed = true;
        if (queueMode && !d.isPaused && !d.isBuffering) playConfirmed = true;

        const est = prev.pos + (prev.paused ? 0 : now - prev.t);
        const atEdge = pos <= 1000 || pos >= dur - 2500;
        const ended = d.isPaused && dur && !prev.paused && (est >= dur - 1500 || (est >= dur - 6000 && atEdge));
        if (queueMode && !advancing && ended) {
            advanceQueue();
            return;
        }

        prev = { pos, dur, paused: !!d.isPaused, t: now };
        if (queueMode && !d.isPaused && !d.isBuffering && d.duration) armEndTimer(pos, d.duration);
        else clearEndTimer();
    }

    // Spotify embed
    function createController(uri) {
        mode = 'api';
        playerEl.innerHTML = '';
        const holder = document.createElement('div');
        playerEl.appendChild(holder);
        api.createController(holder, { uri, width: '100%', height: 352 }, c => {
            controller = c;
            if (pendingUri && pendingUri !== uri) c.loadUri(pendingUri);
            c.addListener('playback_update', onUpdate);
            c.addListener('ready', () => { if (wantPlay) { wantPlay = false; c.play(); } });
            if (wantPlay) { wantPlay = false; c.play(); }
        });
    }

    // If the Spotify iFrame API cannot be loaded: a plain embed, clicking a song still works but there is no autoplay / next song
    function createFallback() {
        if (!pendingUri) return;
        mode = 'fallback';
        queueMode = false;
        playerEl.innerHTML = '';
        fallbackFrame = document.createElement('iframe');
        fallbackFrame.src = embedUrl(pendingUri);
        fallbackFrame.title = 'Spotify';
        fallbackFrame.loading = 'lazy';
        fallbackFrame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
        playerEl.appendChild(fallbackFrame);
        shuffleBtn.disabled = true;
        if (noteEl) noteEl.textContent = 'Fallback mode: the Spotify player API could not be loaded, so autoplay and next song are unavailable. Press play on the player.';
    }

    function loadUri(uri, autoplay) {
        pendingUri = uri;
        wantPlay = !!autoplay;
        if (mode === 'api' && controller) {
            controller.loadUri(uri);
            if (wantPlay) controller.play();
        } else if (mode === 'wait' && api) {
            createController(uri);
        } else if (mode === 'fallback' && fallbackFrame) {
            fallbackFrame.src = embedUrl(uri);
        }
    }

    function playTrack(id, autoplay) {
        const uri = 'spotify:track:' + id;
        clearEndTimer();
        clearRetryTimer();
        playConfirmed = false;
        lastEvt = null;
        loadedAt = Date.now();
        lastUri = uri;
        lastTrackId = id;
        prev = { pos: 0, dur: 0, paused: true, t: Date.now() };
        markTrack(id);
        loadUri(uri, autoplay);
    }

    function select(i, autoplay) {
        const item = SPOTIFY_LIST[i];
        if (!item || i === currentIndex) return;

        currentIndex = i;
        currentItem = item;
        listEl.querySelectorAll('.track-btn').forEach((b, k) => {
            b.setAttribute('aria-pressed', k === i ? 'true' : 'false');
        });

        const ids = tracksOf(item);
        renderTracklist(item, ids);
        queue = []; qPos = -1; lastTrackId = '';
        clearEndTimer();
        clearRetryTimer();
        if (!ids.length) { queueMode = false; return; }

        queueMode = mode !== 'fallback';
        playTrack(nextTrackId(), autoplay); 
    }

    // Setup
    function paintToggle() {
        shuffleBtn.setAttribute('aria-pressed', shuffleOn ? 'true' : 'false');
        shuffleBtn.textContent = 'Shuffle: ' + (shuffleOn ? 'ON' : 'OFF');
    }

    SPOTIFY_LIST.forEach((item, i) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'track-btn';
        btn.textContent = item.title;
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', () => select(i, false));
        li.appendChild(btn);
        listEl.appendChild(li);
    });

    paintToggle();
    shuffleBtn.addEventListener('click', () => {
        shuffleOn = !shuffleOn;
        paintToggle();
        rebuildQueue(); // the current song keeps playing; only the upcoming order changes
    });

    window.onSpotifyIframeApiReady = IFrameAPI => {
        api = IFrameAPI;
        if (mode === 'wait' && pendingUri) createController(pendingUri);
    };
    const script = document.createElement('script');
    script.src = 'https://open.spotify.com/embed/iframe-api/v1';
    script.async = true;
    document.body.appendChild(script);

    setTimeout(() => { if (mode === 'wait' && pendingUri) createFallback(); }, 6000);

    select(0, false);
}
Promise.all(SPOTIFY_LIST.filter(item => item.file).map(item =>
    fetch(item.file)
        .then(response => {
            if (!response.ok) throw new Error('HTTP ' + response.status + ' for "' + item.file + '"');
            return response.text();
        })
        .then(text => { item.tracks = text; })
        .catch(error => {
            item.loadError = error.message;
            console.error('Failed to get tracks:', error);
        })
)).then(initSpotifyPlayer);
