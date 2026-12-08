export type RNG=(n:number)=>number;
const UINT32_RANGE=2**32;
export function acceptedRange(n:number){
 if(!Number.isSafeInteger(n)||n<1||n>UINT32_RANGE)throw new RangeError('Invalid random range');
 return Math.floor(UINT32_RANGE/n)*n;
}
const cryptoWord=()=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];};
// Reject the short tail rather than biasing the smaller remainders with `% n`.
export function uniformBelow(n:number,nextWord:()=>number=cryptoWord){
 const limit=acceptedRange(n);let word:number;
 do{word=nextWord();if(!Number.isInteger(word)||word<0||word>=UINT32_RANGE)throw new RangeError('Invalid random word');}while(word>=limit);
 return word%n;
}
export const secureRandom:RNG=n=>uniformBelow(n);
// Two fresh independent uniform draws: P(a,b) = (1/6) * (1/6) = 1/36.
// No player, balance, property, previous roll, or animation enters this function.
export const rollDice=(rng:RNG=secureRandom)=>[rng(6)+1,rng(6)+1];
