'use strict';

// SVG terminal outlines and runway plates, including the common-scale catalog.
function diagram(d,info,runway=false,thumb=false,equal=false){
 let {lines,run,taxi,bridges,stands}=d
 let {min,max,round,abs,sqrt}=Math
 let w=thumb?180:336,h=thumb?104:242
 let all=lines.flat(2)
 if(runway)all=all.concat(run.flatMap(a=>[[a[1],a[2]],[a[3],a[4]]]))
 let xs=all.map(t=>t[0]),ys=all.map(t=>t[1])
 let cx=(max(...xs)+min(...xs))/2,cy=(max(...ys)+min(...ys))/2
 let scale=min((w-(thumb?12:46))/(max(...xs)-min(...xs)),(h-(thumb?12:49))/(max(...ys)-min(...ys)))
 if(thumb&&equal)scale=.026
 let sx=x=>round((w/2+(x-cx)*scale)*10)/10,sy=y=>round((h/2-3-(y-cy)*scale)*10)/10
 let xy=([x,y])=>[sx(x),sy(y)]
 const path=l=>'M'+l.map(t=>xy(t).join(',')).join('L')
 let dark=runway,ink=dark?'#fef6e9':'#182d3b',minor=dark?'#a4bcc8':'#536b72'
 let z='<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+info[1]+(runway?'跑道与滑行道示意图':'航站楼轮廓图')+'" style="display:block;font:12px Arial,sans-serif">'
 if(!thumb){
   z+='<rect width="'+w+'" height="'+h+'" fill="'+(dark?'#111f2b':'#f2f5f4')+'"/>'
   let grid=''
   for(let x=w/2;x<w;x+=26)grid+='M'+x+' 0v'+h+'M'+(w-x)+' 0v'+h
   for(let y=h/2;y<h;y+=26)grid+='M0 '+y+'h'+w+'M0 '+(h-y)+'h'+w
   z+='<path d="'+grid+'" stroke="'+minor+'" opacity=".14" stroke-width=".55"/>'
   z+='<path d="M313 26l-4 13 4-3 4 3z" fill="'+ink+'"/><text x="313" y="21" text-anchor="middle" fill="'+ink+'">N</text>'
 }
 if(runway){
   let [l,m,b,t,paths]=taxi
   let p=paths.map(piece=>path(piece.map(([x,y])=>[l+b*x/511,m+t*y/511]))).join('')
   z+='<path d="'+p+'" stroke="#688798" stroke-width=".85" stroke-linejoin="round" stroke-linecap="round" opacity=".83" fill="none"/>'
   let p2=run.map(([ref,x,y,a,b])=>path([[x,y],[a,b]])).join('')
   z+='<path d="'+p2+'" stroke="#eef3ed" stroke-width="'+max(2.3,scale*54)+'"/><path d="'+p2+'" stroke="#254459" stroke-dasharray="2.2 2.2" stroke-width=".64"/>'
 }else if(!thumb){
   z+='<path d="'+bridges.map(path).join('')+'" fill="none" stroke="#b0bdb8" stroke-width="1.45"/>'
   for(let [x,y] of stands)z+='<circle cx="'+sx(x)+'" cy="'+sy(y)+'" r="1.12" fill="#c4b79f"/>'
 }
 let shades=['#375f6e','#6d9090','#9cab9b','#b98965']
 let letters='ABCD'
 let marks=[]
 let byID=info[10]
 for(let [i,loops] of lines.entries()){
   let pi=byID.indexOf(i)
   let color=thumb?'currentColor':runway?'#ffda39':pi>=0?shades[pi]:'#a5b7b6'
   z+='<path d="'+loops.map(l=>path(l)+'Z').join('')+'" fill-rule="evenodd" fill="'+color+'" stroke="'+(runway||thumb?color:ink)+'" stroke-width="'+(thumb?.4:runway?.42:.7)+'"/>'
   if(!runway&&!thumb&&pi>=0){
     let pts=loops[0].map(xy),xs=pts.map(q=>q[0]),ys=pts.map(q=>q[1])
     let right=max(...xs),bottom=max(...ys),top=min(...ys),best=-Infinity,bestPoint
     for(let y=top+.1;y<bottom;y+=1.25){
       let cuts=[],p=pts[pts.length-1]
       for(let q of pts){
         if((q[1]>y)!==(p[1]>y))cuts.push(q[0]+(p[0]-q[0])*(y-q[1])/(p[1]-q[1]))
         p=q
       }
       cuts.sort((a,b)=>a-b)
       for(let j=0;j<cuts.length-1;j+=2){
         let x=(cuts[j]+cuts[j+1])*.5
         let ymar=min(bottom-y,y-top),wide=(cuts[j+1]-cuts[j])*.5
         let good=min(ymar,wide)*.9+wide*.12+ymar*.045
         for(let [a,b] of marks)if((x-a)**2+(y-b)**2<490)good-=90
         if(good>best){best=good;bestPoint=[round(x),round(y),letters[pi]]}
       }
     }
     if(bestPoint)marks.push(bestPoint)
   }
 }
 for(let [x,y,letter] of marks){
   z+='<circle cx="'+x+'" cy="'+y+'" r="9.25" fill="#ffda39" stroke="#f3f5f3" stroke-width="1.5"/><text text-anchor="middle" font-weight="bold" x="'+x+'" y="'+(y+4)+'" fill="#111f2b">'+letter+'</text>'
 }
 if(!thumb){
   let len=[50,100,200,250,500,1000,2000].filter(a=>a*scale<77).pop()||50
   z+='<path d="M14 220v5h'+(len*scale)+'v-5" fill="none" stroke="'+ink+'" stroke-width="1.4"/><text x="14" y="215" fill="'+ink+'">'+(len>=1000?(len/1000)+' km':len+' m')+'</text>'
 }
 return z+'</svg>'
}
