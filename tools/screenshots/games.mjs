// Plays real games through the local API, for screenshots only.
const API = 'http://localhost:4000/api';
const CLUB_DEFAULT = process.env.CLUB;
const tokens = {};
async function call(who, method, path, body) {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(tokens[who] && { authorization: 'Bearer ' + tokens[who] }) }, body: body && JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${who} ${method} ${path} → ${r.status} ${JSON.stringify(j)}`);
  return j;
}
const emails = { Mia: 'host@test.com', Sam: 'player2@test.com', Josh: 'player3@test.com', Priya: 'player4@test.com', Tom: 'tom@test.com', Lena: 'lena@test.com' };
for (const [n, e] of Object.entries(emails)) tokens[n] = (await call(null, 'POST', '/auth/login', { email: e, password: 'TestPass1' })).accessToken;

const WRONG = ['raspberry', 'lemon', 'toffee', 'green apple', 'mint', 'strawberry', 'butter', 'coconut'];
// skill: chance of a correct guess; spec: chance a correct guess is the specific note
const SKILL = { Mia: [0.88, 0.6], Sam: [0.72, 0.35], Josh: [0.85, 0.5], Priya: [0.9, 0.65], Tom: [0.7, 0.4], Lena: [0.8, 0.5] };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export async function play({ host, bottleId, noteList, players, rounds = 5, club = true, tasteMode = 'CASUAL', stopAfter, clubId = CLUB_DEFAULT, visibility, skills = {} }) {
  const game = await call(host, 'POST', '/games', { bottleId, multiplayerType: 'MULTI_DEVICE', maxRounds: rounds, roundTimerSecs: 60, tasteMode, optOutTiming: 'ANY_MOMENT', ...(club && { cellarClubId: clubId }), ...(visibility && { visibility }) });
  for (const p of players) if (p !== host) await call(p, 'POST', '/games/join', { gameCode: game.gameCode });
  await call(host, 'POST', `/games/${game.id}/start`);
  const claimed = new Set();
  for (let r = 1; r <= rounds; r++) {
    if (stopAfter && r > stopAfter) return game;
    for (const p of players) {
      const [skill, spec] = skills[p] || SKILL[p];
      const open = noteList.filter(n => !claimed.has(n.note));
      if (!open.length) break;
      let text;
      if (open.length && rnd() < skill) { const n = open[Math.floor(rnd() * open.length)]; text = rnd() < spec ? n.note : n.genericNote; }
      else text = WRONG[Math.floor(rnd() * WRONG.length)];
      const res = await call(p, 'POST', `/games/${game.id}/guess`, { guessText: text });
      if (res.matchedNote) claimed.add(res.matchedNote.note);
    }
    const adv = await call(host, 'POST', `/games/${game.id}/advance`);
    if (adv.endedNow || adv.status === 'COMPLETED') break;
  }
  const st = await call(host, 'GET', `/games/${game.id}/state`);
  if (st.status !== 'COMPLETED' && st.game?.status !== 'COMPLETED') await call(host, 'POST', `/games/${game.id}/end`).catch(e => console.log('end:', e.message));
  if (club) await call(host, 'POST', `/clubs/${clubId}/games/${game.id}/approve`).catch(e => console.log('approve:', e.message));
  return game;
}
export { call, tokens };
