'use strict';

// Rasterize a terminal height field, then shade roofs, facades, bridges and the apron.
function diorama(airport,angle,pitch,W,H,fast=false,night=false){
 const {sin,cos,min,max,round,abs,floor,ceil,sqrt,hypot,PI,atan2}=Math
 const rad=PI/180,c=cos(angle*rad),s=sin(angle*rad),rise=sin(pitch*rad),slant=cos(pitch*rad)
 const {id,lines,stands,bridges}=airport
 const all=lines.flat(2).concat(stands)
 let x0=1e7,x1=-1e7,y0=1e7,y1=-1e7
 for(let [x,y] of all){
   let X=x*c-y*s,Y=-x*s-y*c
   x0=min(X,x0);x1=max(X,x1);y0=min(Y,y0);y1=max(Y,y1)
 }
 let u=Math.max(1,Math.pow(Math.max(x1-x0,y1-y0)/920,.75))
 let scale=min(.91*W/(x1-x0+110),.87*H/((y1-y0+110)*rise+48*slant*u))
 let L=W,F=ceil(H/rise)+2,ox=(W-scale*(x0+x1))*.5,oy=(F-scale*(y0+y1))*.5+slant*19*u*scale/rise
 const xy=(x,y)=>[ox+(c*x-s*y)*scale,oy+(-s*x-c*y)*scale]
 const n=L*F,unit=scale*u
 const ht=new Float32Array(n),mat=new Uint8Array(n),area=new Uint8Array(n)
 function poly(loops,height,material,index=0){
   let edges=[],bot=F,top=0
   for(let loop of loops){
     let a=loop[loop.length-1]
     for(let b of loop){
       if(a[1]!==b[1]){
         let l=a[1]<b[1]?a:b,r=l===a?b:a
         bot=min(bot,l[1]);top=max(top,r[1])
         edges.push([l[0],l[1],r[1],(r[0]-l[0])/(r[1]-l[1])])
       }
       a=b
     }
   }
   let zz=height*scale
   for(let y=max(0,ceil(bot));y<min(F,top);y++){
     let spans=[]
     for(let j=0;j<edges.length;j++){let e=edges[j];if(y>=e[1]&&y<e[2])spans.push(e[0]+(y-e[1])*e[3])}
     spans.sort((a,b)=>a-b)
     for(let j=0;j<spans.length-1;j+=2){
       let end=min(L,ceil(spans[j+1]))+y*L
       for(let k=max(0,ceil(spans[j]))+y*L;k<end;k++){
         if(ht[k]>zz)continue
         ht[k]=zz;mat[k]=material
         if(index)area[k]=index
       }
     }
   }
 }
 function beam(ax,ay,bx,by,w,h,m){
   let dx=bx-ax,dy=by-ay,z=w*.5/(hypot(dx,dy)||1),A=dx*z,B=dy*z
   poly([[xy(ax-B,ay+A),xy(ax+B,ay-A),xy(bx+B,by-A),xy(bx-B,by+A)]],h,m)
 }
 if(id==='ZSSS'){
   for(let [,X,Y,X2,Y2] of airport.run){
      beam(X,Y,X2,Y2,60,.032,15)
      let x=X2-X,y=Y2-Y
      for(let j=0;j<63;j++)beam(X+x*j/63,Y+y*j/63,X+x*(j+.5)/63,Y+y*(j+.5)/63,4,.065,16)
   }
 }
 const base=Array(lines.length+1).fill(0)
 for(let i=0;i<lines.length;i++){
   let h=id==='RJCC'?[26,23,15][i]:id==='EDDH'?[16,25,24,14][i]:id==='KORD'?(i===1||i===2||i===3||i===14?27:17):id==='ZSPD'?(i>1?18:27):id==='RKSI'&&i===1?15:24
   base[i+1]=h*u
   poly(lines[i].map(l=>l.map(q=>xy(...q))),h*u,1,i+1)
 }
 const dist=new Float32Array(n)
 for(let i=0;i<n;i++){
   if(!area[i])continue
   let j=area[i]
   dist[i]=min(j===area[i-1]?dist[i-1]+1:.5,j===area[i-L]?dist[i-L]+1:.5,j===area[i-L-1]?dist[i-L-1]+1.414:.707,j===area[i-L+1]?dist[i-L+1]+1.414:.707)
 }
 for(let i=n-1;i>=0;i--){
   let j=area[i];if(!j)continue
   let d=dist[i]=min(dist[i],j===area[i+1]?dist[i+1]+1:.5,j===area[i+L]?dist[i+L]+1:.5,j===area[i+L+1]?dist[i+L+1]+1.414:.707,j===area[i+L-1]?dist[i+L-1]+1.414:.707)
   let m=d/scale
   if(m>2&&m<3.55)mat[i]=2
   if(m>8){ht[i]+=unit*2.3;mat[i]=3}
   if(m>13&&m<16)mat[i]=4
   if(m>21){ht[i]+=unit*(2+min((m-21)*.18,5));mat[i]=5}
   if(m>32&&m<38){mat[i]=4;ht[i]+=.7*unit}
   if(m>46){ht[i]+=unit*2;mat[i]=6}
   if(m<1.4)ht[i]+=unit*1.1
 }
 for(let path of bridges){
   for(let j=1;j<path.length;j++)beam(...path[j-1],...path[j],4.9,6*u,7)
 }
 for(let j=0;j<stands.length;j++){
   let [x,y,q]=stands[j]
   let a=q*rad
   if(id==='RJCC')a=x<0&&y<260?-173*rad:atan2(y-38,x-85)
   let ca=cos(a),sa=sin(a)
   const pos=(i,k)=>[x+i*ca-k*sa,y+i*sa+k*ca]
   const shape=(pts,h,m)=>poly([pts.map(q=>xy(...pos(...q)))],h,m)
   const line=(x0,y0,x1,y1,w,h,m)=>beam(...pos(x0,y0),...pos(x1,y1),w,h,m)
   let wing=(j%4===0)?1.06:.86
   if(!fast){
     line(-19,0,49,0,1,.01,9)
     line(-20,-4,-20,4,1,.01,9)
     for(let k of [-1,1])line(-17,24*k,22,24*k,.66,.012,10)
   }
   if(bridges.length<3){
     let reach=0
     for(let d=24;d<111;d+=3){
       let [X,Y]=xy(...pos(-d,0))
       if(area[round(X)+round(Y)*L]){reach=d;break}
     }
     if(reach>22){
       line(-reach-1,0,-21,5,4.6,6.2*u,7)
       line(-21,5,-15,3,4.1,5.6*u,7)
     }
   }
   if(j%5===1||j%7===3)continue
   for(let side of [1,-1]){
     let d=side*wing
     shape([[-4,1*d],[5,19*d],[7.2,20*d],[4.7,3*d],[7,1*d]],4.2,11)
     shape([[12,1*d],[18,7*d],[20,7*d],[17,1*d]],5.6,11)
     line(-3,6.1*d,2,6.1*d,2.9,3.6,12)
     line(-3,6.1*d,-1,6.1*d,2.8,4.25,14)
   }
   shape([[-22,0],[-21,-1.5],[-18,-2.5],[11,-2.5],[21,0],[11,2.5],[-18,2.5],[-21,1.5]],6.1,11)
   line(-19,0,13,0,2.2,6.8,11)
   line(13,0,19,0,1.9,10.4,j%3?12:13)
 }

 function blur(src,r){
   let a=new Float32Array(n),b=new Float32Array(n),u=1/(2*r+1)
   for(let y=0;y<F;y++){
     let v=0,l=y*L
     for(let x=-r;x<L;x++){if(x+r<L)v+=src[l+x+r];if(x>r)v-=src[l+x-r-1];if(x>=0)a[l+x]=v*u}
   }
   for(let x=0;x<L;x++){
     let v=0
     for(let y=-r;y<F;y++){if(y+r<F)v+=a[x+(y+r)*L];if(y>r)v-=a[x+(y-r-1)*L];if(y>=0)b[x+y*L]=v*u}
   }
   return b
 }
 let dark=new Float32Array(n),baseOcc=new Float32Array(n)
 for(let i=0;i<n;i++){
   if(ht[i]<1)continue
   let h=ht[i],ox=round(h*.84),oy=round(h*.66)
   baseOcc[i]=1
   for(let k=0;k<5;k++)dark[i+round(ox*k/4)+L*round(oy*k/4)]=1
 }
 let soft=blur(dark,max(1,round(2.3*unit))),occ=blur(baseOcc,max(1,round(4.5*unit)))
 let wide=fast?occ:blur(blur(baseOcc,max(1,round(13*unit))),max(1,round(15*unit)))
 const out=new Uint8ClampedArray(W*H*4)
 let seed=392
 const clipping=z=>min(1,max(0,z))
 const screen=(H-F*rise)/2
 let U=max(.34,unit),d0=Math.max(1,round(U*1.6)),d1=Math.max(1,round(U*4))
 const c2=cos((angle-7.5)*rad),s2=sin((angle-7.5)*rad)
 let roof=[0,246,196,240,144,251,236,214,214,226,201,255,119,246,87]
 for(let y=0,i=0;y<F;y++){
   let top=y*rise+screen
   for(let x=0;x<W;x++,i++){
     let h=ht[i],k=mat[i],here=round(top-h*slant),last=round(top+rise-ht[i+L]*slant)
     if(here===last||here>=H||last<0)continue
     let front=ht[i+L]<h,flat=area[i],isSky=flat&&k===4
     let ax=(x-ox)*c2-(y-oy)*s2,ay=(x-ox)*s2+(y-oy)*c2
     seed=(Math.imul(seed,1664525)+1013904223)>>>0
     let noise=((seed>>>8)/16777216-.5)
     let t=0,rr=0,gg=0,bb=0
     if(h<.1*scale){
       let shade=.19*soft[i]+.075*dark[i]+.28*occ[i]+.255*wide[i]
       let grain=noise*3.8,grid=clipping(1.05-abs(ax-56*unit*round(ax/(56*unit))))+clipping(1.05-abs(ay-56*unit*round(ay/(56*unit))))
       let q=clipping(1.25-((x-W*.5)/W)**2*3-((y-F*.5)/F)**2*3)
       let v=grain-(6.8*grid+1)*q
       rr=246+v-shade*196;gg=244+v-shade*170;bb=237+v-shade*136
       if(k===15){rr-=34;gg-=31;bb-=25}
       if(night){
         let a=28+v*.72+q*9-shade*36
         rr=a*.50;gg=a+4;bb=a*1.28+14
         if(k===15){rr=12;gg=24;bb=42}
         if(k===16){rr=207;gg=200;bb=156}
       }
       if(k===9||k===10){if(night){rr+=32;gg+=42;bb+=67}
       
         rr-=k===10?18:8;gg-=k===10?17:32;bb-=k===10?14:65
       }
     }else{
       let edge=(ht[i-d0]||0)-h,back=(ht[i-d0*L]||0)-h,near=(ht[i+d0]||0)-h
       let shade=.74*clipping(edge/U)+.47*clipping(back/U)+.23*clipping(((ht[i-d1-d1*L]||0)-h)/U)
       let inc=clipping(-edge/U)*6+clipping(-back/U)*6-clipping(-near/U)*11
       let a=roof[k]+inc-shade*36
       if(flat){
         let ridge=clipping(1.3-abs(ax-6.7*unit*round(ax/(6.7*unit))))
         let seam=clipping(1.05-abs(ay-19*unit*round(ay/(19*unit))))
         a-=ridge*(isSky?38:13)+seam*(isSky?12:8)+noise*4
         if(k===6)a+=sin(ax/(unit*3.2))*10
       }
       rr=a;gg=a+1;bb=a-3
       if(k===4||k===2||k===7){rr=a-14;gg=a+9;bb=a+17}
       if(k===11){rr=255;gg=255;bb=253}
       if(k===12||k===14){rr=64;gg=107;bb=126}
       if(k===13){rr=237;gg=147;bb=56}
       if(night){
         if(k===4){rr=229+noise*20;gg=168+noise*29;bb=112+noise*24}
         else if(k===11){rr=175;gg=199;bb=216}
         else if(k===13){rr=245;gg=137;bb=54}
         else if(k===7){rr=57;gg=92;bb=118}
         else{rr=rr*.53-54;gg=gg*.55-23;bb=bb*.57+6}
       }
     }
     if(here>=0){
       let o=(here*L+x)*4;out[o]=rr;out[o+1]=gg;out[o+2]=bb;out[o+3]=255
     }
     if(front&&last>here+1){
       let grad=(dist[i-L-d0]||0)-(dist[i-L+d0]||0),fs=clipping(.5+grad/max(1,U*4))
       let line=clipping(1.22-abs(x-5.5*U*round(x/(5.5*U))))
       let stripe=sin(1.7*floor(x/(6.3*U))+area[i]*5+floor(y/(9*U))*2)
       let zfactor=1/max(.0001,slant*h)
       for(let l=max(0,here+1);l<min(H,last);l++){
         let o=(l*L+x)*4,z=1-(l-here)*zfactor
         let R,G,B
         if(flat){
           let deep=z<.12||z>.9||abs(z-.56)<.058||abs(z-.29)<.032
           let a=38*fs+10*stripe+42*z
           if(deep){
             let v=(z>.9?166:96)+a*.76
             R=v;G=v+6;B=v+8
           }else if(stripe>.72&&z<.51){
             R=236-line*87;G=165+z*78-line*22;B=81+z*117+line*4
           }else{
             R=22+a+line*68;G=55+a+line*58;B=66+a+line*52
           }
           let sh=clipping((l-here)/(1.1*U))*(.71+.29*clipping(z*4))
           R*=sh;G*=sh;B*=sh
           if(night){
             if(!deep&&stripe>-.38){
               R=233-line*77+stripe*39;G=165-line*50+stripe*43;B=85-line*11+stripe*25
             }else{R*=.17;G*=.29;B*=.41}
           }
         }else if(k===7){R=123;G=147;B=151}
         else if(k>=11){R=k===11?183:rr*.84;G=k===11?199:gg*.84;B=k===11?204:bb*.84}
         else {R=145;G=151;B=148}
         if(night&&!flat){R*=.38;G*=.56;B*=.66}
         out[o]=R;out[o+1]=G;out[o+2]=B;out[o+3]=255
       }
     }
   }
 }
 if(night&&!fast){
   const blur1D=(arr,w,h,d,a)=>{
     let buf=new Float32Array(arr.length)
     for(let b=0;b<arr.length;b+=a===1?w:1){
        if(a!==1&&b>=w)break
        let sum=0,edge=a===1?w:h
        for(let j=-d;j<edge;j++){
          if(j+d<edge)sum+=arr[b+(j+d)*a]
          if(j>d)sum-=arr[b+(j-d-1)*a]
          if(j>=0)buf[b+j*a]=sum/(2*d+1)
        }
     }
     return buf
   }
   let light=new Float32Array(W*H)
   for(let j=0;j<W*H;j++)light[j]=max(0,out[4*j]-184)*2.9
   for(let r of [max(2,round(W*.0045)),max(4,round(W*.012))]){
     light=blur1D(blur1D(light,W,H,r,1),W,H,r,W)
     for(let j=0;j<light.length;j++){out[4*j]+=light[j]*.61;out[4*j+1]+=light[j]*.28;out[4*j+2]+=light[j]*.1}
   }
 }
 return out
}
