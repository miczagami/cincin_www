// Rebuilds the screenshot data from a freshly seeded local DB. Local only.
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { play, call } from './games.mjs';
const sql = (q) => execSync(`PGPASSWORD=cincin psql -h localhost -U cincin cincin -At -q`, { input: q }).toString().trim();
const N = JSON.parse(sql(`select json_object_agg(b.id, (select json_agg(json_build_object('note',t.note,'genericNote',t."genericNote")) from tasting_notes t where t."bottleId"=b.id)) from bottles b`));
const FNV = sql(`select id from cellar_clubs where name='Friday Night Vino'`);
const B = { ironbark: 'seed-penfolds-bin-389-cabernet-shiraz', tide: 'seed-cloudy-bay-sauvignon-blanc', salt: 'seed-stone---wood-pacific-ale', rye: 'seed-archie-rose-white-rye', heron: 'seed-tyrrell-s-vat-1-semillon', granite: 'seed-henschke-hill-of-grace', xpa: 'seed-balter-xpa', gully: 'seed-torbreck-runrig' };
const backdate = (gid, ts) => sql(`
 UPDATE games SET "createdAt"='${ts}', "startedAt"='${ts}', "endedAt"=timestamp '${ts}' + interval '40 min', "updatedAt"=timestamp '${ts}' + interval '40 min' WHERE id='${gid}';
 UPDATE rounds SET "createdAt"=timestamp '${ts}' + interval '5 min', "endedAt"=timestamp '${ts}' + interval '30 min' WHERE "gameId"='${gid}';
 UPDATE guesses x SET "createdAt"=r."createdAt" FROM rounds r WHERE r.id=x."roundId" AND r."gameId"='${gid}';
 UPDATE palate_snapshots SET "createdAt"=timestamp '${ts}' + interval '40 min' WHERE "gameId"='${gid}';`);
let gi = 0;
const g = async (k, players, ts, extra = {}) => { const mia = 0.55 + 0.4 * Math.min(1, gi++ / 11); const game = await play({ host: 'Mia', bottleId: B[k], noteList: N[B[k]], players, rounds: 4, clubId: FNV, skills: { Mia: [mia, 0.3 + mia / 3] }, ...extra }); backdate(game.id, ts); return game.id; };

// Second club first (older season), then end it
const club = await call('Mia', 'POST', '/clubs', { name: 'Thursday Tasting Club', seasonType: 'ROLLING', seasonName: 'Spring Season' });
const TTC = club.id || club.club?.id; const code = club.inviteCode || club.club?.inviteCode;
for (const p of ['Josh', 'Priya', 'Tom', 'Lena']) await call(p, 'POST', '/clubs/join', { inviteCode: code });
const t = (k, players, ts, extra = {}) => g(k, players, ts, { clubId: TTC, ...extra });
await t('granite', ['Mia', 'Josh', 'Priya', 'Tom'], '2026-09-04 19:30', { tasteMode: 'ENTHUSIAST' });
await t('tide', ['Mia', 'Lena', 'Priya', 'Josh'], '2026-09-18 19:45');
await t('gully', ['Mia', 'Josh', 'Tom', 'Lena'], '2026-10-02 20:00', { tasteMode: 'ENTHUSIAST' });
await t('rye', ['Mia', 'Priya', 'Lena', 'Josh'], '2026-10-16 19:15');
await t('heron', ['Mia', 'Lena', 'Tom', 'Priya'], '2026-10-23 19:40');
await t('xpa', ['Mia', 'Josh', 'Priya', 'Tom', 'Lena'], '2026-10-30 18:30');
sql(`UPDATE seasons SET "startDate"='2026-09-01 18:00', "createdAt"='2026-09-01 18:00' WHERE "clubId"='${TTC}'; UPDATE cellar_clubs SET "createdAt"='2026-09-01 18:00' WHERE id='${TTC}';`);
const seasons = await call('Mia', 'GET', `/clubs/${TTC}/seasons`);
const ended = (seasons.seasons || seasons).find(s => s.status === 'ACTIVE');
await call('Mia', 'POST', `/clubs/${TTC}/seasons/${ended.id}/end`);

// Friday Night Vino: the current season
const ids = [];
ids.push(await g('tide', ['Mia', 'Sam', 'Josh', 'Priya'], '2026-10-30 19:30'));
ids.push(await g('salt', ['Mia', 'Tom', 'Lena', 'Sam'], '2026-11-06 19:45'));
ids.push(await g('heron', ['Mia', 'Josh', 'Priya', 'Lena'], '2026-11-13 20:00', { tasteMode: 'ENTHUSIAST' }));
ids.push(await g('rye', ['Mia', 'Sam', 'Tom', 'Josh'], '2026-11-20 19:15'));
ids.push(await g('xpa', ['Mia', 'Priya', 'Lena', 'Tom'], '2026-11-27 19:40'));
ids.push(await g('gully', ['Mia', 'Josh', 'Sam', 'Priya', 'Lena'], '2026-12-01 19:30', { tasteMode: 'ENTHUSIAST' }));
ids.push(await g('granite', ['Mia', 'Tom', 'Priya', 'Sam'], '2026-12-04 20:10', { tasteMode: 'ENTHUSIAST' }));
ids.push(await g('ironbark', ['Mia', 'Sam', 'Josh', 'Lena'], '2026-12-06 19:20'));
sql(`UPDATE seasons SET "startDate"='2026-10-27 18:00', "createdAt"='2026-10-27 18:00' WHERE "clubId"='${FNV}'; UPDATE cellar_clubs SET "createdAt"='2026-10-27 18:00' WHERE id='${FNV}'; UPDATE cellar_members SET "joinedAt"='2026-10-27 18:30';`);
fs.writeFileSync(new URL('./ids.json', import.meta.url), JSON.stringify({ FNV, TTC, endedSeason: ended.id, lastGame: ids.at(-1), ids }));
console.log({ FNV, TTC, endedSeason: ended.id, lastGame: ids.at(-1) });
