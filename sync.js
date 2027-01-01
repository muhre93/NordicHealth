// Valgfri synkronisering med Google-login. Uden udfyldt firebase-config.js gør filen ingenting.
import config from './firebase-config.js';
import { flatten, unflatten, merge3, sameFlat } from './merge.js';

const SDK = 'https://www.gstatic.com/firebasejs/12.12.1/';
const NH = window.NH;
const META = NH.STORAGE_KEY + '_sync';       // { uid, base }
const archiveKey = uid => NH.STORAGE_KEY + '_konto_' + uid;
const FLAG = NH.STORAGE_KEY + '_login';
const $ = id => document.getElementById(id);
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const defaults = () => flatten(NH.defaultState());

const isStandalone = matchMedia('(display-mode: standalone)').matches;
const needsChrome = isStandalone && /android/i.test(navigator.userAgent);
const fromApp = /[?&]login=app\b/.test(location.search);

let fb = null, loading = null, user = null, unsub = null, timer = null, running = null, again = false;

function load() {
  return loading ||= (async () => {
    const [app, auth, fs] = await Promise.all(['app', 'auth', 'firestore'].map(n => import(`${SDK}firebase-${n}.js`)));
    const a = app.initializeApp(config);
    fb = { auth, fs, A: auth.getAuth(a), db: fs.getFirestore(a) };
    auth.onAuthStateChanged(fb.A, onUser);
  })().catch(e => { loading = null; throw e; });
}

const ref = uid => fb.fs.doc(fb.db, 'users', uid);

function status(text) { $('sync-status').textContent = text; }

function onUser(u) {
  unsub?.(); unsub = null;
  user = u;
  $('account-out').style.display = u ? 'none' : 'block';
  $('account-in').style.display = u ? 'block' : 'none';
  $('storage-text').textContent = u ? 'Dine data gemmes på enheden og på din Google-konto i skyen.' : 'Alle data gemmes kun på denne enhed.';
  $('reset-cloud-text').textContent = u ? ' – også i skyen og på dine andre enheder' : '';
  if (!u) { localStorage.removeItem(FLAG); return; }
  write(FLAG, 1);
  $('account-email').textContent = u.email || u.displayName || 'Logget ind';

  const meta = read(META);
  if (meta?.uid !== u.uid) {
    if (meta?.uid) {
      // En anden konto var i brug på enheden: læg dens data til side, så de ikke blandes sammen
      write(archiveKey(meta.uid), { state: NH.get(), base: meta.base });
      const mine = read(archiveKey(u.uid));
      NH.replace(mine ? NH.normalizeState(mine.state) : NH.defaultState());
      write(META, { uid: u.uid, base: mine?.base || defaults() });
      localStorage.removeItem(archiveKey(u.uid));
    } else {
      write(META, { uid: u.uid, base: defaults() });
    }
  } else if (NH.wasEmpty()) {
    // Telefonens data er væk: hent fra skyen i stedet for at tolke det som "slet alt"
    write(META, { uid: u.uid, base: defaults() });
  }

  unsub = fb.fs.onSnapshot(ref(u.uid), snap => {
    if (!snap.metadata.hasPendingWrites && !snap.metadata.fromCache) schedule(0);
  }, () => status('Kunne ikke hente fra skyen'));
  schedule(0);
}

function schedule(ms) {
  if (!user) return;
  clearTimeout(timer);
  timer = setTimeout(() => syncNow().catch(() => {}), ms);
}

function syncNow() {
  if (running) { again = true; return running; }
  running = doSync().finally(() => {
    running = null;
    if (again) { again = false; schedule(300); }
  });
  return running;
}

async function doSync() {
  const uid = user?.uid;
  if (!uid) return;
  if (!navigator.onLine) { status('Offline – synkroniserer, når der er net'); throw new Error('offline'); }
  status('Synkroniserer…');
  try {
    const base = read(META).base;
    const local = flatten(NH.get());
    const merged = await fb.fs.runTransaction(fb.db, async tx => {
      const snap = await tx.get(ref(uid));
      const remote = snap.exists() ? flatten(NH.normalizeState(JSON.parse(snap.data().data))) : null;
      const m = remote ? merge3(base, local, remote) : local;
      if (!remote || !sameFlat(m, remote)) {
        tx.set(ref(uid), { data: JSON.stringify(unflatten(m, NH.defaultState())), updatedAt: fb.fs.serverTimestamp() });
      }
      return m;
    });
    if (user?.uid !== uid) return;
    // Der kan være tastet noget, mens vi ventede på nettet
    const now = flatten(NH.get());
    const next = merge3(local, now, merged);
    const ok = sameFlat(next, now) || NH.replace(unflatten(next, NH.defaultState()));
    if (!ok) { status('Der er ikke plads på enheden'); return; }
    write(META, { uid, base: merged });
    if (!sameFlat(next, merged)) again = true;
    status('Synkroniseret kl. ' + new Date().toLocaleTimeString('da-DK', { hour: '2-digit', minute: '2-digit' }));
  } catch (e) {
    status(e.code === 'permission-denied' ? 'Skyen afviste adgang – tjek Firestore-reglerne' : 'Ikke synkroniseret – prøver igen senere');
    throw e;
  }
}

async function login() {
  if (needsChrome) {
    const u = new URL(location.origin + location.pathname + '?login=app');
    $('chrome-login-link').href = `intent://${u.host}${u.pathname}${u.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(u.href)};end`;
    $('chrome-login').style.display = 'block';
    return;
  }
  try {
    if (!fb) await load();
    const p = new fb.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    await fb.auth.signInWithPopup(fb.A, p);
    NH.toast(fromApp ? 'Logget ind – gå nu tilbage til appen' : 'Logget ind');
  } catch (e) {
    const c = e.code || '';
    if (c.includes('popup-closed') || c.includes('cancelled-popup')) return;
    NH.toast(c.includes('popup-blocked') ? 'Tillad pop op-vinduer, og prøv igen'
      : c.includes('unauthorized-domain') ? 'Adressen er ikke godkendt i Firebase' : 'Login mislykkedes – tjek nettet');
  }
}

async function logout(clear) {
  try {
    if (clear) {
      // Fjern kun noget herfra, når det med sikkerhed ligger i skyen
      clearTimeout(timer);
      if (running) await running;
      await syncNow();
      if (!sameFlat(flatten(NH.get()), read(META).base)) throw new Error('ikke synkroniseret');
    }
    await fb.auth.signOut(fb.A);
    if (clear) {
      NH.replace(NH.defaultState());
      localStorage.removeItem(NH.STORAGE_KEY);
      localStorage.removeItem(META);
    }
    NH.toast(clear ? 'Logget ud – data er fjernet fra enheden' : 'Logget ud');
  } catch {
    NH.toast(clear ? 'Ikke synkroniseret endnu – intet er fjernet' : 'Kunne ikke logge ud');
  }
}

if (config) {
  $('account-box').style.display = 'block';
  $('google-login-btn').addEventListener('click', login);
  $('logout-btn').addEventListener('click', () => logout(false));
  $('logout-clear-btn').addEventListener('click', () => logout(true));
  const quiet = () => load().catch(() => {});
  window.NHSync = { changed: () => schedule(1500), prepare: quiet };
  addEventListener('online', () => fb ? schedule(0) : localStorage.getItem(FLAG) && quiet());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (user) schedule(0);
    else if (needsChrome && $('chrome-login').style.display === 'block') location.reload(); // lige logget ind i Chrome
  });
  if (localStorage.getItem(FLAG) || fromApp) quiet();
  if (fromApp) $('open-backup-btn').click();
}
