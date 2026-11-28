/**
 * Spotter backend: Google Apps Script web app bound to a private Google Sheet.
 *
 * POST (text/plain JSON): {events:[...], backup?:{uid, secret, state}}
 *   -> appends new events to sheet "events" (deduped by id), upserts the backup row.
 * GET ?action=events&key=TEAM_KEY            -> JSON array of all events (team dashboard).
 * GET ?action=restore&uid=SP-XXXX&secret=... -> {ok:true, state} when uid + secret match.
 *
 * TEAM_KEY lives in Script Properties (Project Settings -> Script properties), never in code.
 * Deploy as: Execute as "Me", Who has access "Anyone".
 */

var EVENTS_SHEET = 'events';
var BACKUPS_SHEET = 'backups';
var EVENT_HEADERS = ['received_at', 'id', 'uid', 'ts', 'type', 'props_json', 'tz'];
var BACKUP_HEADERS = ['uid', 'secret_sha256', 'updated_at', 'state_json'];

var MAX_BODY_BYTES = 200 * 1024;
var MAX_EVENTS = 500;
var MAX_PROPS_CHARS = 8000;
var MAX_CELL_CHARS = 49000;          // Google Sheets hard limit is 50,000 chars per cell
var DEDUPE_SCAN_ROWS = 20000;        // how many recent rows to scan for duplicate ids
var CACHE_TTL_SEC = 21600;           // 6 h, CacheService maximum

var UID_RE = /^SP-[0-9A-Z]{4,8}$/;
var ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{5,63}$/; // first char alphanumeric: never looks like a formula
var TYPE_RE = /^[a-z_]{2,40}$/;
var TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/;
var TZ_RE = /^([A-Za-z][A-Za-z0-9_\/+:-]{0,63})?$/; // IANA names like Europe/Kyiv
var SECRET_RE = /^[A-Za-z0-9_-]{8,128}$/;    // app sends 8 chars from a 32-letter alphabet (40 bits)

// Abuse limits. Anyone who knows the public /exec URL can POST, so cap how fast the sheet can grow
// and how many restore guesses one uid can take. Normal test traffic stays far below these.
var RATE_WINDOW_SEC = 600;           // 10-minute buckets
var MAX_EVENTS_PER_WINDOW = 1500;    // across all clients
var MAX_BACKUPS_PER_WINDOW = 300;    // backup writes across all clients
var MAX_RESTORE_FAILS = 10;          // wrong-secret attempts per uid per 6 h, then restore is refused

// ---------- entry points ----------

function doPost(e) {
  try {
    var body = (e && e.postData && typeof e.postData.contents === 'string') ? e.postData.contents : '';
    if (!body) return json_({ ok: false, error: 'empty_body' });
    if (Utilities.newBlob(body).getBytes().length > MAX_BODY_BYTES) return json_({ ok: false, error: 'body_too_large' });

    var data;
    try { data = JSON.parse(body); } catch (err) { return json_({ ok: false, error: 'bad_json' }); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return json_({ ok: false, error: 'bad_shape' });

    var events = data.events === undefined ? [] : data.events;
    if (!Array.isArray(events)) return json_({ ok: false, error: 'events_not_array' });
    if (events.length > MAX_EVENTS) return json_({ ok: false, error: 'too_many_events', max: MAX_EVENTS });

    var valid = [];
    var rejected = 0;
    for (var i = 0; i < events.length; i++) {
      var ev = validateEvent_(events[i]);
      if (ev) valid.push(ev); else rejected++;
    }

    var result = { ok: true, received: events.length, rejected: rejected, appended: 0, duplicates: 0 };

    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return json_({ ok: false, error: 'busy' });
    try {
      // ok:false makes the app keep its queue and retry later (ids are deduped, so retries are safe).
      if (!takeQuota_('ev', valid.length, MAX_EVENTS_PER_WINDOW)) return json_({ ok: false, error: 'rate_limited' });
      if (data.backup !== undefined && !takeQuota_('bk', 1, MAX_BACKUPS_PER_WINDOW)) return json_({ ok: false, error: 'rate_limited' });
      var stats = appendEvents_(valid);
      result.appended = stats.appended;
      result.duplicates = stats.duplicates;
      if (data.backup !== undefined) result.backup = upsertBackup_(data.backup);
    } finally {
      lock.releaseLock();
    }
    return json_(result);
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server_error' });
  }
}

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    if (p.action === 'events') {
      var teamKey = PropertiesService.getScriptProperties().getProperty('TEAM_KEY');
      if (!teamKey) return json_({ ok: false, error: 'team_key_not_set' });
      if (typeof p.key !== 'string' || !safeEquals_(p.key, teamKey)) return json_({ ok: false, error: 'unauthorized' });
      return json_(readEvents_());
    }
    if (p.action === 'restore') {
      if (!UID_RE.test(String(p.uid || '')) || !SECRET_RE.test(String(p.secret || ''))) return json_({ ok: false, error: 'not_found' });
      var cache = CacheService.getScriptCache();
      var failKey = 'rf:' + p.uid;
      var fails = parseInt(cache.get(failKey) || '0', 10);
      if (fails >= MAX_RESTORE_FAILS) return json_({ ok: false, error: 'not_found' });
      var row = findBackupRow_(p.uid);
      // Same error for "no such uid" and "wrong secret", so uids cannot be probed.
      if (!row || !safeEquals_(sha256_(p.secret), row.hash)) {
        cache.put(failKey, String(fails + 1), CACHE_TTL_SEC);
        return json_({ ok: false, error: 'not_found' });
      }
      var state;
      try { state = JSON.parse(row.stateJson); } catch (err) { return json_({ ok: false, error: 'corrupt_backup' }); }
      return json_({ ok: true, state: state });
    }
    return json_({ ok: true, service: 'spotter' });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server_error' });
  }
}

// ---------- validation ----------

/** Returns a clean event or null. Only plain data is kept; nothing is ever evaluated. */
function validateEvent_(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (typeof raw.id !== 'string' || !ID_RE.test(raw.id)) return null;
  if (typeof raw.uid !== 'string' || !UID_RE.test(raw.uid)) return null;
  if (typeof raw.type !== 'string' || !TYPE_RE.test(raw.type)) return null;
  if (typeof raw.ts !== 'string' || !TS_RE.test(raw.ts) || isNaN(Date.parse(raw.ts))) return null;
  var tz = raw.tz === undefined ? '' : raw.tz;
  if (typeof tz !== 'string' || !TZ_RE.test(tz)) return null;
  var props = raw.props === undefined ? {} : raw.props;
  if (!props || typeof props !== 'object' || Array.isArray(props)) return null;
  var propsJson = JSON.stringify(props);
  if (propsJson.length > MAX_PROPS_CHARS) return null;
  return { id: raw.id, uid: raw.uid, ts: raw.ts, type: raw.type, propsJson: propsJson, tz: tz };
}

// ---------- events sheet ----------

function appendEvents_(events) {
  if (!events.length) return { appended: 0, duplicates: 0 };
  var sheet = getSheet_(EVENTS_SHEET, EVENT_HEADERS);
  var cache = CacheService.getScriptCache();

  // 1) fast check in cache, 2) fall back to recent rows of the id column
  var cacheKeys = events.map(function (ev) { return 'id:' + ev.id; });
  var cached = cache.getAll(cacheKeys) || {};
  var known = {};
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var first = Math.max(2, lastRow - DEDUPE_SCAN_ROWS + 1);
    var ids = sheet.getRange(first, 2, lastRow - first + 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) known[ids[i][0]] = true;
  }

  var now = new Date().toISOString();
  var rows = [];
  var duplicates = 0;
  var newCache = {};
  for (var j = 0; j < events.length; j++) {
    var ev = events[j];
    if (cached['id:' + ev.id] || known[ev.id]) { duplicates++; continue; }
    known[ev.id] = true; // dedupe inside the same batch too
    rows.push([now, ev.id, ev.uid, ev.ts, ev.type, cellText_(ev.propsJson), cellText_(ev.tz)]);
    newCache['id:' + ev.id] = '1';
  }
  if (rows.length) {
    var start = sheet.getLastRow() + 1;
    var need = start + rows.length - 1 - sheet.getMaxRows();
    if (need > 0) sheet.insertRowsAfter(sheet.getMaxRows(), need + 500);
    sheet.getRange(start, 1, rows.length, EVENT_HEADERS.length).setNumberFormat('@').setValues(rows);
    cache.putAll(newCache, CACHE_TTL_SEC);
  }
  return { appended: rows.length, duplicates: duplicates };
}

function readEvents_() {
  var sheet = getSheet_(EVENTS_SHEET, EVENT_HEADERS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, EVENT_HEADERS.length).getDisplayValues();
  var out = [];
  for (var i = 0; i < values.length; i++) {
    var r = values[i];
    var props = {};
    try { props = JSON.parse(r[5] || '{}'); } catch (err) { props = {}; }
    out.push({ received_at: r[0], id: r[1], uid: r[2], ts: r[3], type: r[4], props: props, tz: r[6], v: 1 });
  }
  return out;
}

// ---------- backups sheet ----------

function upsertBackup_(backup) {
  if (!backup || typeof backup !== 'object' || Array.isArray(backup)) return 'invalid';
  if (typeof backup.uid !== 'string' || !UID_RE.test(backup.uid)) return 'invalid';
  if (typeof backup.secret !== 'string' || !SECRET_RE.test(backup.secret)) return 'invalid';
  if (!backup.state || typeof backup.state !== 'object' || Array.isArray(backup.state)) return 'invalid';
  var stateJson = JSON.stringify(backup.state);
  if (stateJson.length > MAX_CELL_CHARS) return 'too_large';

  var hash = sha256_(backup.secret);
  var sheet = getSheet_(BACKUPS_SHEET, BACKUP_HEADERS);
  var row = findBackupRow_(backup.uid);
  var now = new Date().toISOString();
  if (row) {
    // Only the holder of the original secret may overwrite a backup.
    if (!safeEquals_(hash, row.hash)) return 'forbidden';
    sheet.getRange(row.rowIndex, 3, 1, 2).setValues([[now, cellText_(stateJson)]]);
    return 'updated';
  }
  sheet.appendRow([backup.uid, hash, now, cellText_(stateJson)]);
  return 'created';
}

function findBackupRow_(uid) {
  var sheet = getSheet_(BACKUPS_SHEET, BACKUP_HEADERS);
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  var finder = sheet.getRange(2, 1, lastRow - 1, 1).createTextFinder(uid).matchEntireCell(true).matchCase(true);
  var cell = finder.findNext();
  if (!cell) return null;
  var r = sheet.getRange(cell.getRow(), 1, 1, BACKUP_HEADERS.length).getDisplayValues()[0];
  return { rowIndex: cell.getRow(), hash: r[1], stateJson: r[3] };
}

// ---------- helpers ----------

/** Fixed-window counter in CacheService. Call while holding the script lock. Returns false when over the cap. */
function takeQuota_(name, amount, max) {
  if (!amount) return true;
  var cache = CacheService.getScriptCache();
  var key = 'q:' + name + ':' + Math.floor(Date.now() / (RATE_WINDOW_SEC * 1000));
  var used = parseInt(cache.get(key) || '0', 10);
  if (used + amount > max) return false;
  cache.put(key, String(used + amount), RATE_WINDOW_SEC * 2);
  return true;
}

function getSheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    initSheet_(sheet, headers);
  }
  return sheet;
}

function initSheet_(sheet, headers) {
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  // Plain text everywhere, so user-supplied strings are never parsed as numbers, dates or formulas.
  sheet.getRange(1, 1, sheet.getMaxRows(), headers.length).setNumberFormat('@');
}

/** Leading = + - @ would make Sheets treat the value as a formula; the ' prefix is stripped on read. */
function cellText_(s) {
  s = String(s);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function sha256_(s) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

/** Constant-time comparison so response timing does not reveal how many characters matched. */
function safeEquals_(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ---------- one-off setup and manual test ----------

/** Run once from the editor: creates both sheets with headers and makes sure TEAM_KEY exists. */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  [[EVENTS_SHEET, EVENT_HEADERS], [BACKUPS_SHEET, BACKUP_HEADERS]].forEach(function (pair) {
    var sheet = ss.getSheetByName(pair[0]) || ss.insertSheet(pair[0]);
    if (sheet.getLastRow() === 0) initSheet_(sheet, pair[1]);
  });
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('TEAM_KEY')) {
    var key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
    props.setProperty('TEAM_KEY', key);
    Logger.log('TEAM_KEY was empty, generated one. See Project Settings -> Script properties.');
  } else {
    Logger.log('TEAM_KEY is set.');
  }
  Logger.log('Setup done: sheets "%s" and "%s" are ready.', EVENTS_SHEET, BACKUPS_SHEET);
}

/** Sends two fake events (one duplicated) and a backup through doPost, then logs the result. */
function testInsert() {
  var id = 'test_' + Date.now();
  var ev = { id: id, uid: 'SP-TEST', ts: new Date().toISOString(), type: 'app_open', props: { standalone: false }, v: 1, tz: 'Europe/Kyiv' };
  var payload = {
    events: [ev, ev],
    backup: { uid: 'SP-TEST', secret: 'test-secret-0123456789', state: { hello: 'world' } }
  };
  var res = doPost({ postData: { contents: JSON.stringify(payload), type: 'text/plain' } });
  Logger.log(res.getContent()); // expect appended:1, duplicates:1
  var restore = doGet({ parameter: { action: 'restore', uid: 'SP-TEST', secret: 'test-secret-0123456789' } });
  Logger.log(restore.getContent()); // expect {"ok":true,"state":{"hello":"world"}}
}
