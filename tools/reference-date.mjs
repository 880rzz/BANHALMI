// Calendar validation only; chronology and the default open archive year are separate.
export function referenceDate(x){
 if(typeof x!=='string'||!/^\d{4}(?:-\d\d(?:-\d\d)?)?$/.test(x))return null;
 const year=Number(x.slice(0,4));if(year<1900)return null;
 const whole=x.length===10?x:x.length===7?x+'-01':x+'-01-01';
 try{if(new Date(whole+'T00:00:00Z').toISOString().slice(0,10)!==whole)return null;}catch{return null;}
 return x;
}
