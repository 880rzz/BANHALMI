import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

// Standard Mapbox pixelmatch documented default perceptual threshold and
// anti-alias detection. There is NO region mask, pixel-count allowance, ratio
// allowance, or adaptive threshold. Every meaningful differing pixel fails.
// https://github.com/mapbox/pixelmatch/tree/v7.1.0
export function compareVisualPng(left,right){
  const a=PNG.sync.read(left),b=PNG.sync.read(right);
  if(a.width!==b.width||a.height!==b.height)return {
    equal:false,exactEqual:false,dimensions:[[a.width,a.height],[b.width,b.height]],
    meaningfulPixels:null,exactChangedPixels:null,rawDiff:null,classifiedDiff:null
  };
  const {width,height}=a,raw=new PNG({width,height}),classified=new PNG({width,height});
  let exactChangedPixels=0,maxDelta=0,minX=width,minY=height,maxX=-1,maxY=-1;
  const first=[];
  for(let i=0;i<a.data.length;i+=4){
    let delta=0;for(let k=0;k<4;k++)delta=Math.max(delta,Math.abs(a.data[i+k]-b.data[i+k]));
    if(!delta)continue;
    exactChangedPixels++;maxDelta=Math.max(maxDelta,delta);
    const n=i/4,x=n%width,y=Math.floor(n/width);minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
    // Raw channel delta image is supplementary; alpha-only changes are marked
    // magenta so every nonidentical RGBA pixel remains visible in diagnostics.
    raw.data[i]=Math.abs(a.data[i]-b.data[i]);raw.data[i+1]=Math.abs(a.data[i+1]-b.data[i+1]);raw.data[i+2]=Math.abs(a.data[i+2]-b.data[i+2]);raw.data[i+3]=255;
    if(a.data[i+3]!==b.data[i+3]){raw.data[i]=255;raw.data[i+2]=255;}
    if(first.length<12)first.push({x,y,a:[...a.data.subarray(i,i+4)],b:[...b.data.subarray(i,i+4)]});
  }
  const meaningfulPixels=pixelmatch(a.data,b.data,classified.data,width,height,{threshold:0.1,includeAA:false});
  return {equal:meaningfulPixels===0,exactEqual:exactChangedPixels===0,meaningfulPixels,exactChangedPixels,totalPixels:width*height,maxDelta,bbox:exactChangedPixels?[minX,minY,maxX,maxY]:null,first,
    rawDiff:exactChangedPixels?PNG.sync.write(raw):null,classifiedDiff:exactChangedPixels?PNG.sync.write(classified):null};
}
export function visualMetrics({rawDiff,classifiedDiff,...metrics}){return metrics;}
