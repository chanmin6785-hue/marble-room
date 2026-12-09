import {useId} from 'react';
export const CHARACTER_NAMES=['여우','펭귄','곰','고양이'];
export const PLAYER_COLORS=['#ef7672','#59b6fa','#ffd166','#b597f6'];
export function PlayerCharacter({color,character,className=''}:{color:number;character?:number;className?:string}){
 const id=useId().replace(/:/g,'');const n=(((character??color)%4)+4)%4,fur=['#f48a60','#327899','#dfac53','#b499db'][n];
 return <svg viewBox="0 0 64 76" className={'player-character '+className} role="img" aria-label={CHARACTER_NAMES[n]+' 여행자'}>
  <defs><linearGradient id={id} x2=".8" y2="1"><stop stopColor={fur}/><stop offset="1" stopColor={PLAYER_COLORS[n]}/></linearGradient></defs>
  <ellipse cx="32" cy="70" rx="21" ry="4" fill="#092d34" opacity=".2"/>
  <g className="character-body">
   <rect x="43" y="42" width="13" height="22" rx="5" fill="#42695d" stroke="#183e38" strokeWidth="2"/>
   <path d="M22 57v10m20-10v10" stroke="#253f40" strokeWidth="8" strokeLinecap="round"/>
   <path d="m17 45-6 10m36-10 6 10" stroke={fur} strokeWidth="8" strokeLinecap="round"/>
   <rect x="17" y="37" width="30" height="28" rx="13" fill={'url(#'+id+')'} stroke="#253f40" strokeWidth="1.6"/>
   <ellipse cx="32" cy="52" rx="10" ry="11" fill="#fff2d8"/>
   {n===0?<><path d="m10 27 1-23 18 13m6 0L53 4l1 23" fill={fur} stroke="#253f40" strokeWidth="1.6"/><path d="m14 17 1-7 7 8m20 0 7-8 1 7" fill="#704a53"/></>:n===3?<><path d="m10 27 3-23 16 13m6 0L51 4l3 23" fill={fur} stroke="#253f40" strokeWidth="1.6"/><path d="m16 17 1-6 6 8m18 0 6-8 1 6" fill="#dba9c5"/></>:n===2?<><circle cx="15" cy="15" r="10" fill={fur} stroke="#253f40" strokeWidth="1.6"/><circle cx="49" cy="15" r="10" fill={fur} stroke="#253f40" strokeWidth="1.6"/><circle cx="15" cy="15" r="5" fill="#c58c50"/><circle cx="49" cy="15" r="5" fill="#c58c50"/></>:<path d="m27 10 5-8 4 8" fill={fur} stroke="#253f40" strokeWidth="1.5"/>}
   <ellipse cx="32" cy="28" rx="23" ry="22" fill={'url(#'+id+')'} stroke="#253f40" strokeWidth="1.6"/>
   {n===1?<path d="M14 30c0-16 15-20 18-8 5-13 18-6 18 8 0 14-36 14-36 0" fill="#fff6df"/>:<path d="M12 31c4-8 14-5 20 2 7-7 17-10 20-2-2 22-38 22-40 0" fill="#fff2d8"/>}
   <g fill="#263f40"><ellipse cx="23" cy="27" rx="2.4" ry="3.3"/><ellipse cx="41" cy="27" rx="2.4" ry="3.3"/></g>
   <circle cx="22.3" cy="26" r=".8" fill="white"/><circle cx="40.3" cy="26" r=".8" fill="white"/>
   {n===1?<path d="m26 33 6-4 6 4-6 6z" fill="#edb752"/>:<><path d="m28 33 4 4 4-4q-4-4-8 0" fill="#354449"/><path d="M27 39q5 4 10 0" fill="none" stroke="#354449" strokeWidth="1.5" strokeLinecap="round"/></>}
   <ellipse cx="16" cy="33" rx="3.2" ry="2" fill="#ef9a8c" opacity=".65"/><ellipse cx="48" cy="33" rx="3.2" ry="2" fill="#ef9a8c" opacity=".65"/>
   <path d="M18 45q14 7 28 0l-1 7q-14 5-26-1z" fill="#245c55"/><path d="m39 49 6 2-2 12-7-4z" fill="#245c55"/>
  </g>
 </svg>;
}
