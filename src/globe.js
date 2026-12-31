'use strict';

// Precompute the orthographic projection and reuse the pixel buffer while the Earth rotates.
function makeGlobe(data,W,H){
 const {PI,sin,cos,asin,atan2,floor,round,sqrt,max,min,pow,abs,exp}=Math
 const D=PI/180,X=4320,Y=1500,q=X/360,N=X*Y,L=W*H,R=.94*W
 let land=new Uint8Array(N),lights=new Uint8Array(N)
 for(let ring of data[0]){
    let pts=ring.map(([x,y])=>[(180+x/50)*q,(90-y/50)*q])
    let p=pts[pts.length-1],cuts=[]
    for(let t of pts){
      let a=p[1]<t[1]?p:t,b=a===p?t:p
      for(let j=max(0,Math.ceil(a[1]));j<min(Y,b[1]);j++){
        if(!cuts[j])cuts[j]=[]
        cuts[j].push(a[0]+(j-a[1])*(b[0]-a[0])/(b[1]-a[1]))
      }
      p=t
    }
    for(let j=0;j<cuts.length;j++){
      if(!cuts[j])continue
      let a=cuts[j].sort((a,b)=>a-b)
      for(let t=0;t+1<a.length;t+=2)land.fill(1,j*X+Math.max(0,round(a[t])),j*X+Math.min(X,round(a[t+1])))
    }
 }
 let seed=394
 function rng(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 for(let [lo,la,size] of data[1]){
    let x=round((180+lo/10)*q),y=round((90-la/10)*q)
    for(let i=0;i<18*size;i++){
      let a=rng()*PI*2,r=pow(rng(),2)*(size*2.3+6)
      let k=round(x+r*cos(a))*1+round(y+r*sin(a))*X
      if(!land[k])continue
      let v=round((.24+.76*rng())*(1-.45*r/(size*2.3+6))*215)
      lights[k]=max(lights[k],v)
      if(v>55)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        let ix=k+dy*X+dx
        lights[ix]=max(lights[ix],v/(2+dx*dx+dy*dy))
      }
    }
 }
 for(let i=X;i<N-X;i++)if(land[i]===1&&(!land[i+1]||!land[i-1]||!land[i-X]||!land[i+X]))land[i]=2
 const lat0=40*D,sl=sin(lat0),cl=cos(lat0)
 const loc=new Int32Array(L),depth=new Uint8Array(L),grain=new Uint8Array(L),base=new Uint8Array(L)
 const result=new Uint8ClampedArray(L*4)
 for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++){
   let u=(x-W*.5)/R,v=(H*.5-y)/R,w=sqrt(1-u*u-v*v)
   let la=asin(sl*w+cl*v)/D,lo=atan2(u,w*cl-v*sl)/D
   loc[i]=round((90-la)*q)*X+round((180+lo)*q)
   let line=abs(la-round(la/10)*10)
   depth[i]=max(0,1-line*12)*15
   grain[i]=rng()*4
   base[i]=round(14*exp(-((x/W-.81)**2)*11-((y/H)**2)*4)+31*pow(1-w,1.12)+4*(1-y/H))
   result[i*4+3]=255
 }
 function draw(longitude){
   let off=round(longitude*q)
   for(let i=0;i<L;i++){
     let ix=loc[i],col=(ix%X+off+X*2)%X
     ix=ix-ix%X+col
     let mask=land[ix],t=base[i],v=lights[ix],shine=grain[i]+depth[i]+(col%120===0?13:0)+(mask===2?19:0)
     let n=i*4
     result[n]=8+(mask?24:0)+t*.7+shine+v*1.45
     result[n+1]=26+(mask?34:0)+t*1.12+shine+v*.92
     result[n+2]=43+(mask?32:0)+t*1.59+shine+v*.32
   }
   return result
 }
 function point(lon,lat,meridian){
   let a=(lon-meridian)*D,b=lat*D
   let x=cos(b)*sin(a),y=cl*sin(b)-sl*cos(b)*cos(a),z=sl*sin(b)+cl*cos(b)*cos(a)
   return [W*.5+x*R,H*.5-y*R,z>0]
 }
 return {draw,point}
}

// Keep city labels separate and connect them to their projected coordinates.
function placeLabels(src,w,h){
 const used=[],marks=[],lines=[]
 for(let item of src){
   let {x,y,bw,bh,k}=item
   let prefer=[6,7].includes(k)
   let best=null,cost=Infinity
   for(let offset of [0,42,86,132,175])for(let side of [prefer,!prefer]){
    let x0=side?x-11-bw-offset:x+11+offset
    if(x0<3||x0+bw>w-3)continue
    let top=bh*.5+2,bottom=h-top
    let opts=[Math.max(top,Math.min(bottom,y)),top,bottom]
    for(let o of used)opts.push(o.y-(o.bh+bh)*.5-4,o.y+(o.bh+bh)*.5+4)
    for(let b of opts){
       if(b<top||b>bottom)continue
       let score=offset*1.8+Math.abs(b-y)+(side===prefer?0:8)
       for(let o of used)if(x0<o.x+o.bw+4&&x0+bw+4>o.x&&Math.abs(o.y-b)<(bh+o.bh)*.5+3)score+=10000
       for(let o of src)if(o!==item&&o.x>x0-5&&o.x<x0+bw+5&&Math.abs(o.y-b)<bh/2+5)score+=45
       if(score<cost){cost=score;best={x:x0,y:b,bw,bh,side,k}}
    }
   }
   if(!best||cost>9999)continue
   used.push(best)
   let tip=best.side?best.x+bw:best.x
   lines.push([x,y,tip,best.y])
   marks.push([item.k,best.x,best.y])
 }
 return {marks,lines}
}
