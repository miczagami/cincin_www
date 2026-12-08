// A game in progress for Mia: two rounds played, round 3 waiting on her guess
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { play, call } from './games.mjs';
const N = JSON.parse(execSync(`PGPASSWORD=cincin psql -h localhost -U cincin cincin -At -q`, { input: `select json_agg(json_build_object('note',note,'genericNote',"genericNote")) from tasting_notes where "bottleId"='seed-penfolds-bin-389-cabernet-shiraz'` }).toString());
const game = await play({ host: 'Mia', bottleId: 'seed-penfolds-bin-389-cabernet-shiraz', noteList: N, players: ['Mia', 'Sam', 'Josh', 'Priya'], rounds: 10, club: false, stopAfter: 1 });
// Josh and Priya have already guessed this round
for (const [p, text] of [['Josh', 'cedar'], ['Priya', 'raspberry']]) await call(p, 'POST', `/games/${game.id}/guess`, { guessText: text }).catch(e => console.error(e.message));
console.log(game.id);
