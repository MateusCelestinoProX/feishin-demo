/* ==========================================================================
   FEISHIN MOBILE PRO — BOOT ACELERADO & PERSISTÊNCIA NATIVA
   Executa ANTES de qualquer outro script. Objetivos:
   1. Pré-configuração de preferências e credenciais de sessão rápida.
   2. Desativação de telemetria externa desnecessária.
   3. Preservação estrita do ciclo de vida nativo de XHR e Axios para
      compatibilidade 100% confiável com queries TanStack / Subsonic.
   ========================================================================== */
(function () {
    'use strict';

    // ---- 1. Migração de preferências visuais e inicialização de sessão segura ----
    try {
        window.__FORCE_SHADER_RUNNING__ = true;
        window.__PAUSE_WEBGL_SHADERS__ = false;
        window.__MODAL_OPEN_PAUSE__ = false;
        localStorage.setItem('feishin_shader_eco', 'false');
        if (localStorage.getItem('fs_ui_v2') !== '1') {
            localStorage.setItem('personal_os_shader_dim', '6');
            localStorage.setItem('fs_ui_v2', '1');
        }

        const authStr = localStorage.getItem('store_authentication');
        let authObj = null;
        try {
            authObj = authStr ? JSON.parse(authStr) : null;
        } catch (e) {}

        const demoServerPayload = {
            credential: "u=PortfolioGuest&p=demo123&v=1.16.1&c=feishin-demo&f=json",
            id: "feishin_demo_cloud_v1",
            isAdmin: true,
            name: "Feishin Cloud Demo",
            type: "subsonic",
            url: ".",
            userId: "demo_user_001",
            username: "PortfolioGuest",
            preferRemoteUrl: false,
            version: "1.16.1 (Demo Engine)"
        };
        const legacyServerPayload = Object.assign({}, demoServerPayload, { id: "FsiBb_mTdwLVTb1o_94bm" });

        if (!authObj || !authObj.state) {
            authObj = {
                state: {
                    actions: {},
                    currentServer: demoServerPayload,
                    deviceId: "7LuHDSkII4F8eaRFsTo4e",
                    serverList: {
                        "feishin_demo_cloud_v1": demoServerPayload,
                        "FsiBb_mTdwLVTb1o_94bm": legacyServerPayload
                    }
                },
                version: 2
            };
        } else {
            if (!authObj.state.serverList) authObj.state.serverList = {};
            authObj.state.serverList["feishin_demo_cloud_v1"] = demoServerPayload;
            authObj.state.serverList["FsiBb_mTdwLVTb1o_94bm"] = legacyServerPayload;
            if (!authObj.state.currentServer || !authObj.state.currentServer.id || !authObj.state.serverList[authObj.state.currentServer.id]) {
                authObj.state.currentServer = demoServerPayload;
            }
        }
        localStorage.setItem('store_authentication', JSON.stringify(authObj));
        window.__FEISHIN_DEMO_SERVER__ = demoServerPayload;
    } catch (e) {}

    // ---- 2. Interceptador de Rede Resiliente: Telemetria & Autenticação Offline ----
    const ORIG_FETCH = window.fetch ? window.fetch.bind(window) : null;
    const GITHUB_RELEASE = /(api\.github\.com\/repos\/jeffvli\/feishin)/;
    const BLOCKED = /(umami\.jeffvli\.org)/;

    const SUBSONIC_AUTH_MOCK = {
        "subsonic-response": {
            "status": "ok",
            "version": "1.16.1",
            "type": "navidrome",
            "serverVersion": "0.64.2 (10114574)",
            "openSubsonic": true,
            "user": {
                "username": "PortfolioGuest",
                "scrobblingEnabled": true,
                "adminRole": true,
                "settingsRole": false,
                "downloadRole": true,
                "uploadRole": false,
                "playlistRole": false,
                "coverArtRole": true,
                "commentRole": false,
                "podcastRole": false,
                "streamRole": true,
                "jukeboxRole": false,
                "shareRole": true,
                "videoConversionRole": false,
                "folder": [1]
            },
            "openSubsonicExtensions": [
                { "name": "transcodeOffset", "versions": [1] },
                { "name": "formPost", "versions": [1] },
                { "name": "songLyrics", "versions": [1, 2] },
                { "name": "indexBasedQueue", "versions": [1] },
                { "name": "transcoding", "versions": [1] },
                { "name": "playbackReport", "versions": [1] },
                { "name": "topSongsByArtistId", "versions": [1] }
            ]
        }
    };

    if (ORIG_FETCH) {
        window.fetch = function (input, init) {
            try {
                const urlStr = typeof input === 'string' ? input : (input && input.url) || '';
                if (BLOCKED.test(urlStr)) {
                    return Promise.resolve(new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }));
                }
                if (GITHUB_RELEASE.test(urlStr)) {
                    const releaseObj = {
                        tag_name: "v1.17.0",
                        name: "v1.17.0",
                        published_at: "2026-10-01T00:00:00Z",
                        prerelease: false
                    };
                    const resData = urlStr.includes('/latest') ? releaseObj : [releaseObj];
                    return Promise.resolve(new Response(JSON.stringify(resData), {
                        status: 200,
                        headers: { 'content-type': 'application/json' }
                    }));
                }
                if (/(getUser\.view|ping\.view|getOpenSubsonicExtensions\.view|getLicense\.view)/i.test(urlStr)) {
                    return ORIG_FETCH(input, init).catch(() => {
                        return new Response(JSON.stringify(SUBSONIC_AUTH_MOCK), {
                            status: 200,
                            headers: { 'content-type': 'application/json' }
                        });
                    });
                }
            } catch (e) {}
            return ORIG_FETCH(input, init);
        };
    }

    if (typeof window !== 'undefined' && window.XMLHttpRequest) {
        const OrigXHR = window.XMLHttpRequest;
        function ResilientXHR() {
            const xhr = new OrigXHR();
            let reqUrl = '';
            const origOpen = xhr.open;
            const origSend = xhr.send;

            xhr.open = function (method, url) {
                reqUrl = String(url || '');
                return origOpen.apply(this, arguments);
            };

            xhr.send = function (data) {
                if (GITHUB_RELEASE.test(reqUrl)) {
                    const releaseObj = {
                        tag_name: "v1.17.0",
                        name: "v1.17.0",
                        published_at: "2026-10-01T00:00:00Z",
                        prerelease: false
                    };
                    const resData = reqUrl.includes('/latest') ? releaseObj : [releaseObj];
                    const mockData = JSON.stringify(resData);
                    setTimeout(() => {
                        try { Object.defineProperty(xhr, 'readyState', { value: 4, configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'status', { value: 200, configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'statusText', { value: 'OK', configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'responseText', { value: mockData, configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'response', { value: mockData, configurable: true, writable: true }); } catch (e) {}
                        try { xhr.dispatchEvent(new Event('readystatechange')); } catch (e) {}
                        try { xhr.dispatchEvent(new Event('load')); } catch (e) {}
                        try { xhr.dispatchEvent(new Event('loadend')); } catch (e) {}
                        if (typeof xhr.onreadystatechange === 'function') {
                            try { xhr.onreadystatechange(new Event('readystatechange')); } catch (e) {}
                        }
                        if (typeof xhr.onload === 'function') {
                            try { xhr.onload(new Event('load')); } catch (e) {}
                        }
                        if (typeof xhr.onloadend === 'function') {
                            try { xhr.onloadend(new Event('loadend')); } catch (e) {}
                        }
                    }, 10);
                    return;
                }
                if (BLOCKED.test(reqUrl)) {
                    setTimeout(() => {
                        try { Object.defineProperty(xhr, 'readyState', { value: 4, configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'status', { value: 200, configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'statusText', { value: 'OK', configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'responseText', { value: '{}', configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'response', { value: '{}', configurable: true, writable: true }); } catch (e) {}
                        try { xhr.dispatchEvent(new Event('readystatechange')); } catch (e) {}
                        try { xhr.dispatchEvent(new Event('load')); } catch (e) {}
                        try { xhr.dispatchEvent(new Event('loadend')); } catch (e) {}
                    }, 10);
                    return;
                }
                const isAuthEndpoint = /(getUser\.view|ping\.view|getOpenSubsonicExtensions\.view|getLicense\.view)/i.test(reqUrl);
                if (isAuthEndpoint) {
                    const fulfillMock = () => {
                        const mockData = JSON.stringify(SUBSONIC_AUTH_MOCK);
                        try { Object.defineProperty(xhr, 'readyState', { value: 4, configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'status', { value: 200, configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'statusText', { value: 'OK', configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'responseText', { value: mockData, configurable: true, writable: true }); } catch (e) {}
                        try { Object.defineProperty(xhr, 'response', { value: mockData, configurable: true, writable: true }); } catch (e) {}
                        try { xhr.dispatchEvent(new Event('readystatechange')); } catch (e) {}
                        try { xhr.dispatchEvent(new Event('load')); } catch (e) {}
                        try { xhr.dispatchEvent(new Event('loadend')); } catch (e) {}
                        if (typeof xhr.onreadystatechange === 'function') {
                            try { xhr.onreadystatechange(new Event('readystatechange')); } catch (e) {}
                        }
                        if (typeof xhr.onload === 'function') {
                            try { xhr.onload(new Event('load')); } catch (e) {}
                        }
                        if (typeof xhr.onloadend === 'function') {
                            try { xhr.onloadend(new Event('loadend')); } catch (e) {}
                        }
                    };

                    if (!navigator.onLine) {
                        setTimeout(fulfillMock, 10);
                        return;
                    }

                    xhr.addEventListener('error', function (e) {
                        try { e.stopImmediatePropagation(); } catch (err) {}
                        fulfillMock();
                    }, true);

                    xhr.addEventListener('timeout', function (e) {
                        try { e.stopImmediatePropagation(); } catch (err) {}
                        fulfillMock();
                    }, true);

                    try {
                        return origSend.apply(this, arguments);
                    } catch (e) {
                        fulfillMock();
                        return;
                    }
                }
                return origSend.apply(this, arguments);
            };

            return xhr;
        }
        ResilientXHR.prototype = OrigXHR.prototype;
        window.XMLHttpRequest = ResilientXHR;
    }
    // ---- 3. Plataforma abre 100% zerada na Home e com VOLUME REAL 100% GALAXY ULTRA ----
    try {
        const cleanPlayerState = {
            state: {
                player: {
                    index: -1,
                    num: 1,
                    player1: null,
                    player2: null,
                    playQueue: [],
                    repeat: "none",
                    shuffle: "none",
                    speed: 1,
                    status: "paused",
                    timestamp: 0,
                    transitionType: "gapless",
                    volume: 100
                },
                queue: {
                    default: [],
                    shuffled: [],
                    songs: {}
                }
            },
            version: 0
        };
        localStorage.setItem('store_player', JSON.stringify(cleanPlayerState));

        const rawFs = localStorage.getItem('store_full_screen_player');
        let parsedFs = null;
        try {
            parsedFs = rawFs ? JSON.parse(rawFs) : null;
        } catch (e) {}
        if (!parsedFs || !parsedFs.state) {
            parsedFs = {
                state: {
                    activeTab: 'queue',
                    coverArtSize: 75,
                    dynamicBackground: true,
                    dynamicImageBlur: 6,
                    dynamicIsImage: false,
                    expanded: false,
                    opacity: 25,
                    playerItemAlignment: 'center',
                    titleDisplayType: 'scroll',
                    titleLineCount: 1,
                    useImageAspectRatio: false,
                    visualizerExpanded: false
                },
                version: 5
            };
        } else {
            parsedFs.state.expanded = false;
            if (localStorage.getItem('fs_demo_settings_v35') !== '1' && !parsedFs.state.activeTab) {
                parsedFs.state.activeTab = 'queue';
            }
        }
        localStorage.setItem('store_full_screen_player', JSON.stringify(parsedFs));

        if (typeof indexedDB !== 'undefined') {
            const req = indexedDB.open('keyval-store');
            req.onupgradeneeded = function () {
                try {
                    if (!req.result.objectStoreNames.contains('keyval')) {
                        req.result.createObjectStore('keyval');
                    }
                } catch (e) {}
            };
            req.onsuccess = function () {
                try {
                    const db = req.result;
                    if (!db.objectStoreNames.contains('keyval')) {
                        db.close();
                        indexedDB.deleteDatabase('keyval-store');
                        return;
                    }
                    const tx = db.transaction('keyval', 'readwrite');
                    tx.objectStore('keyval').delete('store_player_queue');
                    tx.objectStore('keyval').delete('player-store');
                    tx.oncomplete = function () { db.close(); };
                    tx.onerror = function () { db.close(); };
                } catch (e) {}
            };
            req.onerror = function () {};
        }

        // Hook universal em HTMLMediaElement: Garante que o volume interno do player nunca seja atenuado abaixo de 1.0 (100%)
        if (typeof HTMLMediaElement !== 'undefined') {
            const origPlay = HTMLMediaElement.prototype.play;
            HTMLMediaElement.prototype.play = function() {
                try {
                    this.volume = 1.0;
                    this.muted = false;
                } catch (e) {}
                return origPlay.apply(this, arguments);
            };
        }



        // ---- 4. Configuração Nativa Desktop (Sidebar, WindowBar, Idioma PT-BR & Fila) ----
        const defaultMacSidebar = [
            { disabled: true, id: 'Now Playing', label: 'Tocando agora', route: '/now-playing' },
            { disabled: true, id: 'Search', label: 'Pesquisar', route: '/search/song' },
            { disabled: true, id: 'Home', label: 'Início', route: '/home' },
            { disabled: false, id: 'Tracks', label: 'Músicas', route: '/library/songs' },
            { disabled: true, id: 'Albums', label: 'Álbuns', route: '/library/albums' },
            { disabled: false, id: 'Artists', label: 'Artistas do álbum', route: '/library/album-artists' },
            { disabled: false, id: 'Artists-all', label: 'Artistas', route: '/library/artists' },
            { disabled: false, id: 'Genres', label: 'Gêneros', route: '/library/genres' },
            { disabled: false, id: 'Folders', label: 'Pastas', route: '/library/folders' },
            { disabled: false, id: 'Playlists', label: 'Playlists', route: '/playlists' },
            { disabled: false, id: 'Favorites', label: 'Favoritos', route: '/favorites' },
            { disabled: true, id: 'Collections', label: 'Coleções', route: '' },
            { disabled: true, id: 'Radio', label: 'Estações de rádio', route: '/radio' },
            { disabled: true, id: 'Settings', label: 'Configurações', route: '/settings' }
        ];

        const defaultPlayerItems = [
            { disabled: false, id: 'title' },
            { disabled: false, id: 'artist' },
            { disabled: false, id: 'album' },
            { disabled: false, id: 'bit_rate' },
            { disabled: false, id: 'codec' },
            { disabled: false, id: 'year' },
            { disabled: false, id: 'genres' },
            { disabled: true, id: 'bit_depth' },
            { disabled: true, id: 'bpm' },
            { disabled: true, id: 'date' },
            { disabled: true, id: 'disc_number' },
            { disabled: true, id: 'release_date' },
            { disabled: true, id: 'release_type' },
            { disabled: true, id: 'release_year' },
            { disabled: true, id: 'sample_rate' },
            { disabled: true, id: 'track_number' }
        ];

        // Limpar cache antigo de store_settings para garantir playerItems, sidebar e idioma PT-BR
        if (localStorage.getItem('fs_demo_settings_v35') !== '1') {
            localStorage.removeItem('store_settings');
            localStorage.setItem('fs_demo_settings_v35', '1');
        }

        const rawSettings = localStorage.getItem('store_settings');
        let settingsObj = null;
        try {
            settingsObj = rawSettings ? JSON.parse(rawSettings) : null;
        } catch(e) {}
        if (!settingsObj || !settingsObj.state || settingsObj.version !== 34) {
            settingsObj = { state: {}, version: 34 };
        }
        if (!settingsObj.state.window) settingsObj.state.window = {};
        settingsObj.state.window.windowBarStyle = 'native';
        settingsObj.state.window.windowBarTrackinfo = true;
        if (!settingsObj.state.general) settingsObj.state.general = {};
        settingsObj.state.general.language = 'pt-BR';
        settingsObj.state.general.confirmQueueChanges = false;
        settingsObj.state.general.sidebarItems = defaultMacSidebar;
        if (!Array.isArray(settingsObj.state.general.playerItems) || settingsObj.state.general.playerItems.every(function (p) { return p && p.disabled; })) {
            settingsObj.state.general.playerItems = defaultPlayerItems;
        }
        localStorage.setItem('store_settings', JSON.stringify(settingsObj));

        // Ensure sidebar is open on desktop macOS and filter sidebar starts collapsed
        const rawApp = localStorage.getItem('store_app');
        let appObj = null;
        try {
            appObj = rawApp ? JSON.parse(rawApp) : null;
        } catch(e) {}
        if (!appObj || !appObj.state) {
            appObj = { state: {}, version: 0 };
        }
        if (!appObj.state.sidebar) appObj.state.sidebar = {};
        appObj.state.sidebar.collapsed = false;
        appObj.state.sidebar.leftWidth = 260;

        // Recolher por padrão o painel de filtros (pageSidebar) para visualização desktop limpa e opcional
        if (!appObj.state.pageSidebar) appObj.state.pageSidebar = {};
        appObj.state.pageSidebar.song = false;
        appObj.state.pageSidebar.album = false;
        appObj.state.pageSidebar.artist = false;
        appObj.state.pageSidebar.albumArtist = false;
        appObj.state.pageSidebar.genre = false;
        appObj.state.pageSidebar.folder = false;
        appObj.state.pageSidebar.playlist = false;
        appObj.version = 5;

        localStorage.setItem('store_app', JSON.stringify(appObj));

        // Força abertura limpa na página de Faixas (Tracks) como verdadeira Home
        if (!sessionStorage.getItem('feishin_session_started') || window.location.hash === '#/home' || window.location.hash === '#' || window.location.hash === '#/') {
            sessionStorage.setItem('feishin_session_started', 'true');
            window.location.hash = '#/library/songs';
        }

        // Propagar navegações pushState/replaceState do React Router para módulos customizados
        if (window.history && !window.history.__feishinPatched) {
            window.history.__feishinPatched = true;
            const notifyRoute = () => {
                queueMicrotask(() => window.dispatchEvent(new CustomEvent('feishin:routechange')));
            };
            const origPush = window.history.pushState;
            const origReplace = window.history.replaceState;
            window.history.pushState = function() {
                const res = origPush.apply(this, arguments);
                notifyRoute();
                return res;
            };
            window.history.replaceState = function() {
                const res = origReplace.apply(this, arguments);
                notifyRoute();
                return res;
            };
        }
    } catch (e) {}

    // ---- 3. Web Audio Context Tracker & Auto-Resume on User Interaction ----
    try {
        const _AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (_AudioCtx) {
            window.__activeAudioContexts = window.__activeAudioContexts || [];
            const WrappedAudioCtx = function(...args) {
                const ctx = new _AudioCtx(...args);
                window.__activeAudioContexts.push(ctx);
                return ctx;
            };
            WrappedAudioCtx.prototype = _AudioCtx.prototype;
            window.AudioContext = WrappedAudioCtx;
            if (window.webkitAudioContext) window.webkitAudioContext = WrappedAudioCtx;

            const resumeAllContexts = () => {
                (window.__activeAudioContexts || []).forEach(ctx => {
                    try {
                        if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
                            ctx.resume().catch(() => {});
                        }
                    } catch (e) {}
                });
            };
            ['click', 'pointerdown', 'keydown', 'touchstart'].forEach(evt => {
                document.addEventListener(evt, resumeAllContexts, { passive: true });
            });
        }
    } catch (e) {}
})();
