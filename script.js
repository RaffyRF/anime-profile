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
    const el = {
        cover: document.getElementById('meta-cover'),
        status: document.getElementById('meta-status'),
        title: document.getElementById('meta-title'),
        sub: document.getElementById('meta-sub'),
        fill: document.getElementById('meta-fill'),
        pos: document.getElementById('meta-pos'),
        dur: document.getElementById('meta-dur'),
        link: document.getElementById('meta-link')
    };

    let api = null, controller = null, mode = 'wait';
    let pendingUri = '', currentIndex = -1, currentItem = null, lastUri = '', wantPlay = false;
    let shuffleOn = !!SHUFFLE_DEFAULT, queueMode = false, queue = [], qPos = -1, lastTrackId = '';
    let prev = { pos: 0, dur: 0, paused: true, t: 0 };
    let advancing = false, endTimer = 0, retryTimer = 0, playConfirmed = false, loadedAt = 0;
    const cache = {};

    function showMessage(html) { playerEl.innerHTML = '<p class="empty">' + html + '</p>'; }

    if (!SPOTIFY_LIST.length) {
        showMessage('Spotify list are empty.');
        shuffleBtn.hidden = true;
        return;
    }

    // Helper
    function parse(url) {
        try {
            const path = new URL(url).pathname.replace(/^\/intl-[a-z-]+/i, '');
            const m = path.match(/^\/(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)$/);
            if (!m) return null;
            return { kind: m[1], uri: 'spotify:' + m[1] + ':' + m[2], url: 'https://open.spotify.com' + path };
        } catch (e) { return null; }
    }

    function embedUrl(uri) {
        const m = uri.match(/^spotify:([a-z]+):([A-Za-z0-9]+)$/);
        return m ? 'https://open.spotify.com/embed/' + m[1] + '/' + m[2] : '';
    }

    function oembed(url) {
        if (cache[url]) return Promise.resolve(cache[url]);
        return fetch('https://open.spotify.com/oembed?url=' + encodeURIComponent(url))
            .then(r => r.ok ? r.json() : null)
            .then(j => { if (j) cache[url] = j; return j; })
            .catch(() => null);
    }

    function fmt(ms) {
        const s = Math.max(0, Math.floor((ms || 0) / 1000));
        return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
    }

    // Shuffle Queue
    function tracksOf(item) {
        if (item._ids) return item._ids;
        const re = /(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/|spotify:track:)([A-Za-z0-9]{22})/g;
        const ids = new Set();
        let m;
        while ((m = re.exec(item.tracks || ''))) ids.add(m[1]);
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

    function nextTrackId() {
        if (qPos + 1 >= queue.length) {
            queue = shuffled(tracksOf(currentItem));
            if (queue.length > 1 && queue[0] === lastTrackId) {
                [queue[0], queue[queue.length - 1]] = [queue[queue.length - 1], queue[0]];
            }
            qPos = -1;
        }
        qPos++;
        lastTrackId = queue[qPos];
        return lastTrackId;
    }

    // ----- Panel info lagu -----
    function resetProgress() {
        el.fill.style.width = '0';
        el.pos.textContent = '0:00';
        el.dur.textContent = '0:00';
        prev = { pos: 0, dur: 0, paused: true, t: Date.now() };
    }

    function resetMeta(item, p, needTracks) {
        el.status.textContent = 'Ready to play';
        el.title.textContent = item.title;
        el.sub.textContent = needTracks
            ? (item.loadError
                ? 'Track list failed to load (' + item.loadError + '). Check the file name and its upper/lower case.'
                : 'Shuffle need tracks for this playlist (see SPOTIFY_LIST in config.js).')
            : 'Press play to display the song currently playing.';
        el.link.href = p.url;
        el.link.hidden = false;
        el.cover.hidden = true;
        oembed(p.url).then(j => {
            if (currentItem !== item || lastUri || !j) return;
            if (j.thumbnail_url) { el.cover.src = j.thumbnail_url; el.cover.hidden = false; }
        });
    }

    function showTrack(uri) {
        const m = uri.match(/^spotify:(track|episode):([A-Za-z0-9]+)$/);
        if (!m) return;
        const url = 'https://open.spotify.com/' + m[1] + '/' + m[2];
        const from = 'From: ' + currentItem.title + (queueMode ? ' • Shuffled' : '');
        el.link.href = url;
        el.link.hidden = false;
        el.sub.textContent = from;
        oembed(url).then(j => {
            if (lastUri !== uri || !j) return;
            if (j.title) el.title.textContent = j.title;
            el.sub.textContent = (j.author_name ? j.author_name + ' • ' : '') + from;
            if (j.thumbnail_url) { el.cover.src = j.thumbnail_url; el.cover.hidden = false; }
        });
    }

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
            controller.play();
            if (attempt < 6) ensurePlaying(uri, attempt + 1);
        }, attempt === 0 ? 1200 : 2500);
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

        if (queueMode && d.playingURI && d.playingURI !== lastUri && now - loadedAt < 8000) return;

        const pos = d.position || 0;
        const dur = d.duration || prev.dur;
        el.status.textContent = d.isBuffering ? 'Loading...' : (d.isPaused ? 'Paused' : 'Currently playing');
        if (d.duration) {
            el.dur.textContent = fmt(d.duration);
            el.pos.textContent = fmt(d.position);
            el.fill.style.width = Math.min(100, (d.position / d.duration) * 100) + '%';
        }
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

        if (d.playingURI && d.playingURI !== lastUri) {
            lastUri = d.playingURI;
            showTrack(d.playingURI);
        }
    }

    // Player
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

    function createFallback() {
        const p = currentItem && parse(currentItem.url);
        if (!p) return;
        mode = 'fallback';
        queueMode = false;
        playerEl.innerHTML = '';
        const f = document.createElement('iframe');
        f.src = embedUrl(p.uri);
        f.title = 'Spotify';
        f.loading = 'lazy';
        f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
        playerEl.appendChild(f);
        el.sub.textContent = 'Fallback mode: track information and shuffle are unavailable.';
        shuffleBtn.disabled = true;
    }

    function loadUri(uri, autoplay) {
        pendingUri = uri;
        wantPlay = !!autoplay;
        if (mode === 'api' && controller) {
            controller.loadUri(uri);
            if (wantPlay) controller.play();
        } else if (mode === 'wait' && api) {
            createController(uri);
        } else if (mode === 'fallback') {
            createFallback();
        }
    }

    function playTrack(id, autoplay) {
        const uri = 'spotify:track:' + id;
        clearEndTimer();
        clearRetryTimer();
        playConfirmed = false;
        loadedAt = Date.now();
        lastUri = uri;
        resetProgress();
        el.status.textContent = 'Ready to play';
        el.title.textContent = currentItem.title;
        el.cover.hidden = true;
        showTrack(uri);
        loadUri(uri, autoplay);
    }

    function select(i, autoplay, fromToggle) {
        const item = SPOTIFY_LIST[i];
        const p = item && parse(item.url);
        const again = (i === currentIndex) && !fromToggle;

        listEl.querySelectorAll('.track-btn').forEach((b, k) => {
            b.setAttribute('aria-pressed', k === i ? 'true' : 'false');
        });
        if (!p) {
            showMessage('The Spotify link for "' + item.title + '" is invalid. Please update the <code>url</code> in <code>SPOTIFY_LIST</code> in config.js.');
            return;
        }

        currentIndex = i;
        currentItem = item;
        const collection = (p.kind === 'playlist' || p.kind === 'album');
        const ids = collection ? tracksOf(item) : [];
        queueMode = shuffleOn && mode !== 'fallback' && ids.length > 0;

        if (queueMode) {
            if (!again) { queue = []; qPos = -1; } else { autoplay = true; }
            playTrack(nextTrackId(), autoplay);
        } else {
            queue = []; qPos = -1; lastUri = '';
            clearEndTimer();
            clearRetryTimer();
            resetProgress();
            resetMeta(item, p, collection && shuffleOn && !ids.length);
            loadUri(p.uri, autoplay);
        }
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
        select(currentIndex, !prev.paused, true);       // tetap main jika sebelumnya sedang main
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
