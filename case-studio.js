(()=>{
'use strict';
const TAU=Math.PI*2, lerp=(a,b,u)=>a+(b-a)*u, sat=x=>Math.max(0,Math.min(1,x)), smooth=x=>{x=sat(x);return x*x*(3-2*x)}, ramp=(x,a,b)=>smooth((x-a)/(b-a));
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((v,k,i)=>v+k*b[i],0),unit=a=>a.map(v=>v/Math.hypot(...a)),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],blend=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const color=(r,g,b,a=1)=>`rgba(${r|0},${g|0},${b|0},${a})`;
function render(canvas,kind,t,photo,orbit=0){
 const ctx=canvas.getContext('2d'),w=960,h=540;
 ctx.save();ctx.scale(canvas.width/w,canvas.height/h);let bg=ctx.createLinearGradient(0,0,0,h);
 const jade=kind==='jade';bg.addColorStop(0,jade?'#172d31':'#262032');bg.addColorStop(1,jade?'#061218':'#0c1522');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 let eye,target,lens=655;
 if(jade){const angle=.09+.54*Math.sin(t*.26);eye=[4.1*Math.sin(angle),2.1+.42*Math.cos(t*.42),6.25*Math.cos(angle)];target=[0,1.43,0];lens=830;}
 else {
  const ext=[4.9*Math.cos(t*.17),6.8,5.8+Math.sin(t*.2)],plan=[.08,9,.22];
  const a=[-2.05,1.85,2.83],b=[2.05,1.8,2.83],A=[.98,1.55,0],B=[-.98,1.50,0];
  if(t<6){eye=blend(ext,plan,ramp(t,3.3,5.8));target=[0,.45,0];}
  else if(t<10){eye=blend(plan,a,ramp(t,6,7.7));target=blend([0,.45,0],A,ramp(t,6,7.7));}
  else if(t<13.4){eye=b;target=B;}else{eye=blend(b,[3.8,3.8,5.4],ramp(t,13.4,16));target=blend(B,[0,.85,0],ramp(t,13.4,16));}
 }
 if(orbit){let dx=eye[0]-target[0],dz=eye[2]-target[2];eye=[target[0]+dx*Math.cos(orbit)+dz*Math.sin(orbit),eye[1],target[2]+dz*Math.cos(orbit)-dx*Math.sin(orbit)];}
 const f=unit(sub(target,eye)),right=unit(cross(f,[0,1,0])),up=cross(right,f),queue=[];
 function proj(v){let d=sub(v,eye),z=dot(d,f);return [w/2+lens*dot(d,right)/z,h*.51-lens*dot(d,up)/z,z];}
 function drawShape(pts,fill,stroke,width=1,closed=true){
  let p=pts.map(proj);if(p.some(v=>v[2]<.13))return;queue.push({z:p.reduce((a,v)=>a+v[2],0)/p.length,draw(){ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(closed)ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}});
 }
 function line(a,b,c,width=1){drawShape([a,b],null,c,width,false)}
 function box(x,y,z,dx,dy,dz,c){const pts=[];for(const Y of [y,y+dy])for(const [X,Z] of [[-1,-1],[1,-1],[1,1],[-1,1]])pts.push([x+X*dx/2,Y,z+Z*dz/2]);[[0,1,2,3],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]].forEach((face,i)=>drawShape(face.map(j=>pts[j]),color(...c.map(v=>v*[.45,.74,.63,.85,.75,1][i])),null))}
 function ring(cx,cy,cz,levels,pal,n=20){for(let k=1;k<levels.length;k++)for(let j=0;j<n;j++){const a=j*TAU/n,b=(j+1)*TAU/n;const pt=(q,l)=>[cx+levels[l][1]*Math.cos(q),cy+levels[l][0],cz+levels[l][1]*Math.sin(q)];const shade=.78+.19*Math.cos(a-1.5);drawShape([pt(a,k-1),pt(b,k-1),pt(b,k),pt(a,k)],color(...pal.map(v=>v*shade)),null)}}
 function rod(a,b,r,c){let d=unit(sub(b,a)),v=unit(cross(d,Math.abs(d[1])>.95?[1,0,0]:[0,1,0])),u=cross(d,v);let at=(p,j)=>p.map((n,i)=>n+r*(v[i]*Math.cos(j*TAU/8)+u[i]*Math.sin(j*TAU/8)));for(let j=0;j<8;j++)drawShape([at(a,j),at(b,j),at(b,j+1),at(a,j+1)],color(...c.map(n=>n*(.8+.16*Math.sin(j)))),null)}
 function tag(v,text,c){let [x,y,z]=proj(v);if(z<.2)return;queue.push({z:z-.03,draw(){ctx.font='bold 15px Menlo, monospace';ctx.fillStyle=c;ctx.fillText(text,x,y)}})}
 function flush(){queue.sort((a,b)=>b.z-a.z).forEach(s=>s.draw());queue.length=0}
 for(let i=-8;i<=8;i++){line([i,-.03,-6],[i,-.03,5],'#203945');line([-7,-.03,i],[7,-.03,i],'#203945');}
 if(jade){
  // A bevelled, perforated jade disc, built as two watertight semicircular solids.
  const split=.78*ramp(t,4.2,8)*(1-ramp(t,12,15)),tilt=.32+.64*ramp(t,2,6)-.58*ramp(t,10,15),cs=Math.cos(tilt),sn=Math.sin(tilt);
  const profile=[[1.17,.11],[1.22,.065],[1.22,-.07],[1.16,-.13],[.39,-.13],[.34,-.075],[.34,.07],[.39,.11]];
  function point(r,a,z,s){let x=r*Math.cos(a)+s*split,y=r*Math.sin(a);return [x*cs+z*sn,1.66+y,z*cs-x*sn]}
  for(let half=0;half<2;half++){let sign=half? -1:1,start=-Math.PI/2+half*Math.PI;
   for(let j=0;j<52;j++){let a=start+j*Math.PI/52,b=start+(j+1)*Math.PI/52;for(let k=0;k<8;k++){
    let [r,z]=profile[k],[r1,z1]=profile[(k+1)%8];let vein=(Math.sin(a*6+.65*Math.sin(a*9))+.5*Math.sin(a*17))*10,lum=(k===7?1:k===0?.95:.68)+.17*Math.cos(a-.76);
    let c=color((95+vein)*lum,(184+vein)*lum,(154+vein)*lum);
    drawShape([point(r,a,z,sign),point(r,b,z,sign),point(r1,b,z1,sign),point(r1,a,z1,sign)],c,c,.55);
   }}
   for(const a of [start,start+Math.PI])drawShape(profile.map(([r,z])=>point(r,a,z,sign)),'#c5d9af','#e5ebc5',.65);
   for(let k=0;k<4;k++){let pts=[];for(let j=0;j<=80;j++){let a=start+j*Math.PI/80;pts.push(point(.55+.15*k+.024*Math.sin(11*a+k),a,.12,sign))}drawShape(pts,null,'rgba(220,248,204,.52)',1,false)}
  }
  if(t>5&&t<14){const alpha=.85*ramp(t,5,6)*(1-ramp(t,13,14));const c=color(205,233,209,alpha);line([-1.56,.12,.35],[1.56,.12,.35],c);for(const x of [-1.56,1.56])line([x,.07,.35],[x,.17,.35],c);tag([-.26,.16,.35],'A — A',c)}
  const blade=1-ramp(t,8.3,10);if(t>3&&blade>.01){let y=3.2-2.92*ramp(t,3.2,7.5);line([0,y,.25],[0,y,-.85],'#fff5bf',3);line([0,.12,0],[0,3.3,0],color(251,194,107,.6*blade),1)}
  for(let j=0;j<64;j++){let a=j*TAU/64,b=(j+.62)*TAU/64;line([2.12*Math.cos(a),.02,2.12*Math.sin(a)],[2.12*Math.cos(b),.02,2.12*Math.sin(b)],'#668f89',1)}
 }else{
  // An open architectural set. Both reverse-angle cameras stay on the audience side of the dialogue axis.
  box(0,-.12,0,5.2,.14,3.9,[91,66,52]);box(0,0,-1.88,5.2,2.4,.10,[65,49,59]);box(0,2.27,-1.78,5.25,.1,.16,[163,111,66]);
  for(let j=0;j<13;j++)box(-2.46+j*.41,.02,-1.79,.026,2.24,.04,[126,84,61]);
  for(let i=0;i<2;i++){box(.05,.76+i*.70,-1.58,3.45,.065,.32,[137,95,64]);for(let j=0;j<7;j++){let x=-1.3+j*.43;ring(x,.80+i*.70,-1.57,[[0,.068],[.19,.068],[.22,.035],[.31,.032]],[96+12*j,118,111],8)}}
  box(0,.65,0,1.5,.09,.86,[184,126,75]);for(let x of [-.57,.57])for(let z of [-.32,.32])box(x,.02,z,.075,.65,.075,[123,77,57]);
  function actor(side){const x=side*1.18,col=side===1?[211,194,162]:[62,122,121],skin=[194,142,110];let lift=side===1?ramp(t,7,8.8)*(1-ramp(t,9,10)):ramp(t,10,11.3)*(1-ramp(t,12.4,13.7));
   box(x,.43,0,.62,.10,.56,[130,86,57]);ring(x,.48,0,[[0,.25],[.34,.29],[.70,.32],[.83,.16]],col,14);
   ring(x,1.31,0,[[0,.10],[.1,.21],[.36,.23],[.46,.14]],skin,14);
   ring(x,1.6,0,[[0,.23],[.16,.24],[.21,.17],[.23,.04]],side===1?[47,42,44]:[49,48,46],14);
   const fx=x-side*.155;
   for(const sideZ of [-1,1]){const zz=sideZ*.132;rod([fx,1.57,zz],[fx-side*.04,1.57,zz+.023],.020,[33,40,37]);rod([fx,1.61,zz],[fx-side*.055,1.608,zz+.019],.012,[57,48,43]);}
   rod([x-side*.19,1.56,0],[x-side*.246,1.49,0],.033,skin);rod([x-side*.18,1.45,.05],[x-side*.18,1.45,-.05],.011,[124,82,73]);
   for(const sz of [-1,1])rod([x-side*.13,1.28,sz*.115],[x-side*.275,1.09,0],.026,side===1?[244,224,188]:[103,169,157]);
   const palm=[x-side*(.46-.19*lift),.88+.54*lift,.18];const elbow=[x-side*.19,.82+.06*lift,.33];rod([x,1.20,.2],elbow,.13,col);rod(elbow,palm,.093,col);ring(...palm,[[0,.07],[.11,.074],[.14,.04]],skin,10);
   ring(palm[0]-.04*side,palm[1]+.04,palm[2],[[0,.054],[.14,.084],[.15,.072]],[214,177,120],12);
   rod([x,1.12,-.18],[x-side*.30,.79,-.22],.12,col);box(x-side*.12,.23,.12,.18,.24,.19,[70,59,56]);}
  actor(-1);actor(1);
  ring(.10,.74,-.12,[[0,.13],[.05,.15],[.16,.12],[.18,.10],[.19,.055],[.21,.04]],[125,74,48],16);
  rod([.14,.83,-.14],[.31,.91,-.16],.04,[157,95,59]);ring(-2.05,0,-.89,[[0,.22],[.08,.22],[.11,.035],[1.59,.035],[1.63,.35],[1.99,.2],[2,.02]],[216,171,106]);
  const diagram=t<7.2?1-ramp(t,6,7.2):ramp(t,14.3,16);
  if(diagram>.02){line([-1.8,.10,0],[1.8,.10,0],color(246,190,102,diagram),2);for(let side of [-1,1]){const x=side*1.96,z=1.50,goal=-side*1.18,c=side===-1?[97,227,213]:[244,179,98];box(x,.04,z,.24,.13,.24,c);tag([x,.28,z],side===-1?'CAM A':'CAM B',color(...c,diagram));drawShape([[x,.09,z],[goal-.34,.09,0],[goal+.34,.09,0]],color(...c,.15*diagram),color(...c,.95*diagram),1.4);}}
 }
 flush();
 // The classroom photograph is the opening exposure, dissolving into its spatial reconstruction.
 const exposure=1-ramp(t,.45,2.8);if(exposure>0&&photo?.naturalWidth){ctx.globalAlpha=exposure;let zoom=1+.20*ramp(t,0,2.8),ratio=Math.max(w/photo.width,h/photo.height)*zoom,dw=photo.width*ratio,dh=photo.height*ratio;ctx.drawImage(photo,(w-dw)*(jade?.35:.63),(h-dh)*.48,dw,dh);ctx.globalAlpha=1}
 let vign=ctx.createRadialGradient(480,248,175,480,250,590);vign.addColorStop(0,'transparent');vign.addColorStop(1,'rgba(3,9,14,.42)');ctx.fillStyle=vign;ctx.fillRect(0,0,w,h);ctx.restore();
}
window.drawCaseStudy=render;
})();
