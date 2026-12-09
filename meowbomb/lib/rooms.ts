import { transferOfflineHost, ONLINE_MS } from './room-policy';
import { ROOM_IDLE_MS, roomExpired, ROOM_EXPIRED_MESSAGE } from './room-expiry';
import { createGame, command, settle, view, type Game, type Input } from './game';
export const MAX_SPECTATORS = 20;
export const SPECTATOR_STALE_MS = 2 * 60 * 1000;
export type Seat={id:string;name:string;avatar:string;hash:string;ready:boolean;seen:number};
export type Spectator={id:string;name:string;avatar:string;hash:string;seen:number};
export type Room={code:string;revision:number;host:string;players:Seat[];spectators?:Spectator[];game:Game|null;requests:string[];votes:string[];updated:number};
export async function digest(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(b=>b.toString(16).padStart(2,'0')).join('');}
export function snapshot(r:Room,id:string,now=Date.now()){
 const spectators=(r.spectators??[]).map(({hash:_hash,...s})=>{void _hash;return {...s,connected:now-s.seen<ONLINE_MS};});
 return {
  code:r.code,
  expiresAt:r.updated+ROOM_IDLE_MS,
  revision:r.revision,
  host:r.host,
  playerId:id,
  isSpectator:(r.spectators??[]).some(s=>s.id===id)&&!r.players.some(p=>p.id===id),
  players:r.players.map(({hash:_hash,...p})=>{void _hash;return {...p,connected:now-p.seen<ONLINE_MS};}),
  spectators,
  game:r.game?view(r.game,id):null,
  votes:r.votes
 };
}
export function joinRoom(r:Room,newcomer:{id:string;name:string;avatar:string;hash:string},options:{spectate?:boolean}={},now=Date.now()):'player'|'spectator'{
 if(roomExpired(r.updated,now))throw Error(ROOM_EXPIRED_MESSAGE);
 if(r.game||options.spectate){
  const list=r.spectators??[];
  const active=list.length>=MAX_SPECTATORS?list.filter(s=>now-s.seen<SPECTATOR_STALE_MS):[...list];
  if(active.length>=MAX_SPECTATORS)throw Error('ผู้ชมในห้องเต็มแล้ว (สูงสุด 20 คน)');
  r.spectators=[...active,{id:newcomer.id,name:newcomer.name,avatar:newcomer.avatar,hash:newcomer.hash,seen:now}];
  r.updated=now;
  return 'spectator';
 }
 if(r.players.length>=5)throw Object.assign(Error('ห้องเต็มแล้ว (5/5 คน)'),{code:'ROOM_FULL'});
 r.players.push({id:newcomer.id,name:newcomer.name,avatar:newcomer.avatar,hash:newcomer.hash,ready:false,seen:now});
 if(!r.host||!r.players.some(p=>p.id===r.host))r.host=newcomer.id;
 r.updated=now;
 return 'player';
}
export function mutate(r:Room,id:string,body:{op:string;input?:Input;ready?:boolean},now=Date.now()){
 if(roomExpired(r.updated,now))throw Error(ROOM_EXPIRED_MESSAGE);
 const player=r.players.find(p=>p.id===id);
 const spectator=(r.spectators??[]).find(s=>s.id===id);
 const me=player??spectator;
 if(!me)throw Error('ไม่พบที่นั่ง');
 me.seen=now;r.updated=now;transferOfflineHost(r,now);
 if(r.game)r.game=settle(r.game,now);
 switch(body.op){
 case 'close':if(!player||id!==r.host)throw Error('เฉพาะเจ้าของห้องเท่านั้นที่ปิดห้องได้');break;
 case 'ready':if(!player)throw Error('โหมดผู้ชมไม่สามารถกดพร้อมได้');if(r.game)throw Error('เกมเริ่มแล้ว');player.ready=!!body.ready;break;
 case 'start':{const connected=r.players.filter(p=>now-p.seen<ONLINE_MS);if(!player||id!==r.host||r.game||connected.length<2||!connected.every(p=>p.ready))throw Error('ต้องมีผู้เล่นออนไลน์พร้อม 2–5 คน และเจ้าของห้องเป็นผู้เริ่ม');r.players=connected;r.votes=[];r.game=createGame(r.players);break;}
 case 'action':if(!player)throw Error('โหมดผู้ชมไม่สามารถเล่นไพ่ได้');if(!r.game||!body.input)throw Error('ไม่มีเกม');r.game=command(r.game,id,body.input,now);break;
 case 'replay':if(!player||id!==r.host||r.game?.phase!=='finished')throw Error('ยังเริ่มใหม่ไม่ได้');r.game=null;r.players.forEach(p=>p.ready=false);r.votes=[];break;
 case 'abandon':if(!player)throw Error('โหมดผู้ชมไม่สามารถโหวตยุติรอบได้');if(!r.game)throw Error('ไม่มีเกม');if(!r.votes.includes(id))r.votes.push(id);if(r.votes.length>=2&&r.players.filter(p=>now-p.seen<ONLINE_MS).every(p=>r.votes.includes(p.id))){r.game=null;r.votes=[];r.players.forEach(p=>p.ready=false);}break;
 case 'take_seat':if(player)throw Error('คุณอยู่ในที่นั่งผู้เล่นแล้ว');if(!spectator)throw Error('ไม่พบข้อมูลผู้ชม');if(r.game)throw Error('เกมกำลังดำเนินอยู่ รอรอบถัดไปจึงจะเข้าร่วมเล่นได้');if(r.players.length>=5)throw Error('ที่นั่งผู้เล่นเต็มแล้ว (ครบ 5 คน)');r.spectators=(r.spectators??[]).filter(s=>s.id!==id);r.players.push({id:spectator.id,name:spectator.name,avatar:spectator.avatar,hash:spectator.hash,ready:false,seen:now});if(!r.host||!r.players.some(p=>p.id===r.host))r.host=spectator.id;break;
 case 'to_spectator':if(!player)throw Error('คุณอยู่ในโหมดผู้ชมอยู่แล้ว');if(r.game)throw Error('เกมกำลังดำเนินอยู่ ไม่สามารถสลับเป็นผู้ชมได้');if(r.players.length<=1)throw Error('ต้องมีผู้เล่นในวงอย่างน้อย 1 คน');const activeSpectators=r.spectators??[];if(activeSpectators.length>=MAX_SPECTATORS)throw Error('ผู้ชมในห้องเต็มแล้ว (สูงสุด 20 คน)');r.players=r.players.filter(p=>p.id!==id);if(r.host===id)r.host=r.players[0]?.id??'';r.spectators=[...activeSpectators,{id:player.id,name:player.name,avatar:player.avatar,hash:player.hash,seen:now}];break;
 case 'leave':if(spectator&&!player){r.spectators=(r.spectators??[]).filter(s=>s.id!==id);break;}if(r.game)throw Error('เกมยังดำเนินอยู่ กรุณาโหวตยุติรอบ');r.players=r.players.filter(p=>p.id!==id);if(r.host===id)r.host=r.players[0]?.id??'';break;
 case 'state':break;
 default:throw Error('คำสั่งไม่ถูกต้อง');
 }
 return r;
}
