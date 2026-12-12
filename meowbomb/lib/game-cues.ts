export type ReceivedCardCue={id:string;source:'favor'|'pair'|'triple'|'draw'|'draw_bottom';fromName:string;card:{id:string;type:string}};
export type PendingCue={actorId:string;type:string;targetId?:string;requestedType?:string;attackTurns?:number};
export type TargetedActionCue={key:string;actorName:string;type:string;requestedType?:string;attackTurns?:number;viaNextTurn:boolean};
export type CueGame={phase:string;currentPlayerId:string;turnsOwed:number;players:{id:string;name:string;alive:boolean}[];pending?:PendingCue|null;receivedCard?:ReceivedCardCue|null};
export function newExplosions(previous:CueGame|null,current:CueGame){if(!previous)return [];return current.players.filter(p=>!p.alive&&previous.players.some(old=>old.id===p.id&&old.alive));}
export function beginsMyTurn(previous:CueGame|null,current:CueGame,me:string){return current.phase==='turn'&&current.currentPlayerId===me&&(!previous||previous.currentPlayerId!==me||previous.turnsOwed!==current.turnsOwed);}
export function newBombDefused(previous:CueGame|null,current:CueGame){if(!previous||previous.phase==='insert'||current.phase!=='insert')return null;return current.players.find(p=>p.id===current.currentPlayerId)??null;}
export function newReceivedCard(previous:CueGame|null,current:CueGame){if(!previous||!current.receivedCard)return null;if(previous.receivedCard?.id===current.receivedCard.id)return null;return current.receivedCard;}
export function targetedPlayerId(game:CueGame):string|null{
 if(game.phase!=='response'||!game.pending)return null;
 if(game.pending.targetId)return game.pending.targetId;
 if(game.pending.type==='attack'){
  const idx=game.players.findIndex(p=>p.id===game.currentPlayerId);
  if(idx<0)return null;
  for(let n=1;n<=game.players.length;n++){
   const candidate=game.players[(idx+n)%game.players.length];
   if(candidate.alive)return candidate.id;
  }
 }
 return null;
}
export function newTargetedAction(previous:CueGame|null,current:CueGame,me:string):TargetedActionCue|null{
 if(current.phase!=='response'||!current.pending)return null;
 const targetId=targetedPlayerId(current);
 if(!targetId||targetId!==me||current.pending.actorId===me)return null;
 const prevTargetId=previous?targetedPlayerId(previous):null;
 const samePending=Boolean(
  previous&&
  previous.phase==='response'&&
  previous.pending?.actorId===current.pending.actorId&&
  previous.pending?.type===current.pending.type&&
  prevTargetId===targetId
 );
 if(samePending)return null;
 const actorName=current.players.find(p=>p.id===current.pending!.actorId)?.name??'เพื่อน';
 return {
  key:`${current.pending.actorId}:${current.pending.type}:${targetId}:${current.turnsOwed}`,
  actorName,
  type:current.pending.type,
  requestedType:current.pending.requestedType,
  attackTurns:current.pending.attackTurns,
  viaNextTurn:!current.pending.targetId&&current.pending.type==='attack',
 };
}
