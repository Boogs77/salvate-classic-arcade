/* Online leaderboard on Cloud Firestore through its REST API (no libraries). */
(function (root) {
'use strict';
const cfg = () => root.LEADERBOARD_CONFIG || {};
const online = () => !!(cfg().projectId && cfg().apiKey);
const base = () => 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg().projectId) + '/databases/(default)/documents';
const key = () => '?key=' + encodeURIComponent(cfg().apiKey);

async function post(url, body) {
  const res = await root.fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error('leaderboard ' + res.status);
  return res.json();
}
/* only the chosen name and the score are sent */
const add = (name, score) => post(base() + '/scores' + key(),
  { fields: { name: { stringValue: name }, score: { integerValue: String(score) } } });
async function top(count = 10) {
  const rows = await post(base() + ':runQuery' + key(), { structuredQuery: {
    from: [{ collectionId: 'scores' }], orderBy: [{ field: { fieldPath: 'score' }, direction: 'DESCENDING' }], limit: count } });
  return rows.filter(r => r.document).map(r => ({
    name: String(r.document.fields.name.stringValue || '').slice(0, 10), score: Number(r.document.fields.score.integerValue) || 0 }));
}

root.Leaderboard = { online, add, top };
})(typeof window != 'undefined' ? window : globalThis);
