// Optional deterministic benchmark. Run with node scripts/faction-check.mjs [difficulty] [map].
import '../simulation.js';
const {init,step,levels,maps,factions}=Rules;
const difficulty=Number(process.argv[2]??1),map=Number(process.argv[3]??0);
if(!levels[difficulty]||!maps[map])throw Error('Use difficulty 0–3 and map 0–2');
const limit=30*60*10;
for(const a of factions.keys())for(const b of factions.keys()){
 if(a===b)continue;
 const s=init({mode:'skirmish',spectate:true,map,count:2,difficulty,funds:5500,cpuFactions:[a,b]});
 while(s.t<limit&&s.winner===null)step(s);
 console.log(JSON.stringify({difficulty,map,a,b,seat:s.winner,winner:s.ps[s.winner]?.f??null,ticks:s.t}))
}
