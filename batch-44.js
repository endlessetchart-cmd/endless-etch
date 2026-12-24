// Endless Etch — batch 44. 48 subjects for 2026-12-24 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
// Helpers live inside this closure so etch-core.js stays unchanged; only ETCH_BATCH is defined at top level.
var ETCH_BATCH = (function(){
// ---- batch-local helpers (kept inside this file so etch-core.js stays unchanged) ----
var PI=Math.PI;
function A(s,x){for(var i=0;i<x.length;i++)s.push(x[i]);return s;}
function F(s,P,g,a){s.push(poly(P));if(g)A(s,hatch(P,g,a||0));return s;}
function H(s,P,g,a){A(s,hatch(P,g,a||0));return s;}
function EP(cx,cy,rx,ry){var p=ellipse(cx,cy,rx,ry);p.pop();return p;}
function RR(R,a,b){return a+(b-a)*R();}
function RI(R,a,b){return Math.floor(a+(b-a+1)*R());}
function pick(R,a){return a[Math.floor(R()*a.length)];}
function sgn(R){return R()<0.5?-1:1;}
// crescent shading on one side of an ellipse (side 1 = right, -1 = left)
function shadeE(s,cx,cy,rx,ry,g,a,side,k){k=k==null?0.3:k;side=side||1;
  var P=side>0?arc(cx,cy,rx,ry,-PI/2,PI/2).concat(arc(cx,cy,rx*k,ry,PI/2,-PI/2)):arc(cx,cy,rx,ry,PI/2,1.5*PI).concat(arc(cx,cy,rx*k,ry,1.5*PI,PI/2));
  return H(s,P,g,a);}
// even-odd hatch over several polygons (outer shape plus holes)
function hatchEO(polys,gap,ang){var a=(ang||0)*PI/180,c=Math.cos(-a),sn=Math.sin(-a);
  var PP=polys.map(function(P){return P.map(function(p){return [p[0]*c-p[1]*sn,p[0]*sn+p[1]*c];});});
  var minY=1e9,maxY=-1e9;PP[0].forEach(function(p){minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);});
  var out=[],cur=null,dir=1,row=0;
  for(var y=minY+gap/2;y<maxY;y+=gap){var xs=[];
    PP.forEach(function(P){for(var i=0;i<P.length;i++){var p=P[i],q=P[(i+1)%P.length];if((p[1]<=y&&q[1]>y)||(q[1]<=y&&p[1]>y))xs.push(p[0]+(y-p[1])/(q[1]-p[1])*(q[0]-p[0]));}});
    xs.sort(function(m,n){return m-n;});
    if(xs.length===2){if(!cur){cur=[];out.push(cur);}if(dir>0)cur.push([xs[0],y],[xs[1],y]);else cur.push([xs[1],y],[xs[0],y]);dir=-dir;}
    else{cur=null;for(var j=0;j+1<xs.length;j+=2){if(xs[j+1]-xs[j]<0.8)continue;out.push(row%2?[[xs[j+1],y],[xs[j],y]]:[[xs[j],y],[xs[j+1],y]]);}}
    row++;}
  var ci=Math.cos(a),si=Math.sin(a);
  return out.map(function(st){return st.map(function(p){return [p[0]*ci-p[1]*si,p[0]*si+p[1]*ci];});});}
function HX(s,polys,g,a){return A(s,hatchEO(polys,g,a));}
// serpentine of horizontal rows across [x0,x1] from y0 to y1 (one stroke)
function rows(x0,x1,y0,y1,gap){var p=[],d=1;for(var y=y0;y<=y1+0.01;y+=gap){if(d>0)p.push([x0,y],[x1,y]);else p.push([x1,y],[x0,y]);d=-d;}return p;}
// serpentine of wave rows (water), one stroke
function waterS(R,x0,x1,y0,y1,gap,amp){var p=[],d=1,i=0;for(var y=y0;y<=y1+0.01;y+=gap){var w=wave(x0,x1,y,amp*(0.6+0.5*R()),RR(R,10,22),R()*6);if(d<0)w.reverse();A(p,w);d=-d;i++;}return p;}
// one-stroke brick wall
function brickS(x0,y0,x1,y1,bw,bh){var p=[],row=0,d=1;for(var y=y0;y<y1-0.01;y+=bh){var yb=Math.min(y1,y+bh),off=(row%2)*bw/2,xs=[];for(var x=x0+off+bw;x<x1-1;x+=bw)xs.push(x);
  if(d<0)xs.reverse();p.push(d>0?[x0,y]:[x1,y]);xs.forEach(function(x){p.push([x,y],[x,yb],[x,y]);});p.push(d>0?[x1,y]:[x0,y]);p.push(d>0?[x1,yb]:[x0,yb]);d=-d;row++;}
  p.push(d>0?[x1,y1]:[x0,y1]);return p;}
// one-stroke row of teeth along a baseline: fence pickets, railings, shingles
function comb(x0,x1,y,h,step){var p=[[x0,y]];for(var x=x0+step/2;x<x1;x+=step){p.push([x,y],[x,y-h],[x,y]);}p.push([x1,y]);return p;}
function scallopRows(x0,x1,y0,y1,w,h){var p=[],d=1;for(var y=y0;y<=y1;y+=h){var r=[];for(var x=x0;x+w<=x1+0.01;x+=w)A(r,arc(x+w/2,y,w/2,h*0.9,PI,0));if(d<0)r.reverse();A(p,r);d=-d;}return p;}
// ground band: horizon line plus hatched ground
function ground(s,R,y,g,a){s.push([[4,y],[296,y]]);return H(s,[[4,y],[296,y],[296,196],[4,196]],g||RR(R,3.2,4.2),a==null?RR(R,10,28)*sgn(R):a);}
// perspective furrows/floorboards from a vanishing point above the horizon (one stroke)
function furrows(s,R,y,n,vx){vx=vx==null?RR(R,100,200):vx;var vy=y-RR(R,50,110),t=(y-vy)/(196-vy),p=[];
  for(var i=0;i<=n;i++){var xb=4+i*292/n,xh=vx+(xb-vx)*t;if(i%2)p.push([xb,196],[xh,y]);else p.push([xh,y],[xb,196]);}
  s.push([[4,y],[296,y]]);s.push(p);return s;}
// floor: perspective boards plus cross lines getting wider toward the viewer
function floorS(s,R,y,n){furrows(s,R,y,n);var m=RI(R,5,7),p=[],d=1;for(var j=1;j<=m;j++){var yy=y+(196-y)*Math.pow(j/m,1.5);if(d>0)p.push([4,yy],[296,yy]);else p.push([296,yy],[4,yy]);d=-d;}s.push(p);return s;}
// rolling hills behind: silhouette from edge to edge, hatched lightly
function hills(s,R,y,hmax,g,holes,ang){var pts=[],n=RI(R,2,4),ph=R()*6;for(var x=4;x<=296.1;x+=4){var h=0;for(var k=1;k<=n;k++)h+=Math.sin(x/300*PI*k*1.3+ph*k)/k;pts.push([x,y-hmax*(0.55+0.45*h/1.6)]);}
  pts=pts.map(function(p){return [p[0],Math.min(y,p[1])];});s.push(pts);if(g!==0)HX(s,[pts.concat([[296,y],[4,y]])].concat(holes||[]),g||4,ang||0);return pts;}
// sky bands: horizontal lines from edge to edge, spacing widening upward (one stroke)
function skyS(y0,y1,g0,g1){var p=[],d=1,y=y1,g=g0;while(y>y0){if(d>0)p.push([4,y],[296,y]);else p.push([296,y],[4,y]);d=-d;y-=g;g=Math.min(g1,g*1.25);}return p;}
// a sun on the horizon with rays, attached to the horizon line
function sunH(s,cx,y,r){s.push(arc(cx,y,r,r,PI,TAU));for(var k=1;k<8;k++){var a=PI+k*PI/8;s.push([[cx+(r+3)*Math.cos(a),y+(r+3)*Math.sin(a)],[cx+(r+9)*Math.cos(a),y+(r+9)*Math.sin(a)]]);}return s;}
// round tree: scalloped crown hatched, trunk to ground
function treeR(s,R,x,b,sz,g){var cy=b-sz*1.6,rx=sz,ry=sz*0.85;s.push([[x-2,b],[x-2,cy+ry*0.6],[x+2,cy+ry*0.6],[x+2,b]]);var c=scallop(x,cy,rx,ry,RI(R,7,10),0.12);s.push(c);H(s,c.slice(0,-1),g||2.4,RR(R,30,60));return s;}
function pineT(s,x,b,sz,g){var P=pine(x,b,sz);A(s,P);if(g)for(var i=1;i<P.length;i++)H(s,P[i].slice(0,3),g,0);return s;}
// a 3D box: front face (x,y,w,h) with top and side depth d (side shaded)
function box3(s,x,y,w,h,d,g,side){side=side||1;var dx=d*side,dy=-d*0.6;s.push(rect(x,y,x+w,y+h));
  var top=side>0?[[x,y],[x+dx,y+dy],[x+w+dx,y+dy],[x+w,y]]:[[x+w,y],[x+w+dx,y+dy],[x+dx,y+dy],[x,y]];s.push(top);
  var sx=side>0?x+w:x,sideP=[[sx,y],[sx+dx,y+dy],[sx+dx,y+h+dy],[sx,y+h]];s.push(sideP);if(g)H(s,sideP,g,90);return s;}
// cylinder standing on base y with radius rx, height h; shaded side
function cyl(s,cx,b,rx,h,g,side){var ry=rx*0.28;s.push(ellipse(cx,b-h,rx,ry));s.push([[cx-rx,b-h],[cx-rx,b]].concat(arc(cx,b,rx,ry,PI,0)).concat([[cx+rx,b-h]]));
  if(g){side=side||1;var x0=side>0?cx+rx*0.35:cx-rx,x1=side>0?cx+rx:cx-rx*0.35;H(s,[[x0,b-h+ry*0.6],[x1,b-h+ry*0.6],[x1,b],[x0,b]],g,0);}return s;}
// tabletop scene: wall with wainscot, table edge
function tableS(s,R,y,kind){s.push([[4,y],[296,y]]);var y2=Math.min(194,y+RR(R,7,10));s.push([[4,y2],[296,y2]]);H(s,[[4,y],[296,y],[296,y2],[4,y2]],2,0);
  var p=[],d=1;for(var yy=y2+6;yy<196;yy+=RR(R,5,8)){if(d>0)p.push([4,yy],[296,yy]);else p.push([296,yy],[4,yy]);d=-d;}if(p.length)s.push([[4,y2],[4,p[0][1]]].concat(p));
  var W=[[4,4],[296,4],[296,y],[4,y]],holes=arguments[4]||[];
  if(kind==='stripes')HX(s,[W].concat(holes),RR(R,5.5,7.5),90);
  else if(kind==='tiles'){var g=RR(R,10,13);HX(s,[W].concat(holes),g,0);HX(s,[W].concat(holes),g,90);}
  else if(kind==='diag'){var g2=RR(R,8,10),an=RR(R,35,55);HX(s,[W].concat(holes),g2,an);HX(s,[W].concat(holes),g2,-an);}
  return s;}
// Sky / backdrop fill: rasterize the drawing, flood-fill the open area connected to the top edge,
// then lay horizontal rows through it (stopping at every line), spacing from gTop (top) to gLow (at yLow).
function skyFill(s,yLow,gTop,gLow,yTop){yTop=yTop||5;gTop=Math.min(gTop,7.5);var W=300,Hh=200,G=new Uint8Array(W*Hh);
  function mark(x,y){var xi=Math.round(x),yi=Math.round(y);for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){var X=xi+dx,Y=yi+dy;if(X>=0&&X<W&&Y>=0&&Y<Hh)G[Y*W+X]=1;}}
  s.forEach(function(st){for(var i=0;i<st.length;i++){var a=st[i],b=st[i+1]||a,n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/0.5));for(var k=0;k<=n;k++)mark(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n);}});
  (arguments[5]||[]).forEach(function(P){var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
    for(var yy=Math.max(0,Math.floor(y0));yy<=Math.min(Hh-1,Math.ceil(y1));yy++)for(var xx=Math.max(0,Math.floor(x0));xx<=Math.min(W-1,Math.ceil(x1));xx++)if(pip([xx,yy],P))G[yy*W+xx]=1;});
  var S=new Uint8Array(W*Hh),q=[];for(var x=4;x<=296;x++){var id=4*W+x;if(!G[id]){S[id]=1;q.push(id);}}
  while(q.length){var c=q.pop(),cx=c%W,cy=(c/W)|0;[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var X=cx+d[0],Y=cy+d[1];if(X<4||X>296||Y<4||Y>yLow)return;var j=Y*W+X;if(!S[j]&&!G[j]){S[j]=1;q.push(j);}});}
  var out=[],prev=null,dir=1,y=yLow-gLow*0.6;
  while(y>yTop){var yi=Math.round(y),segs=[],x0=-1;for(var x2=4;x2<=297;x2++){var on=x2<=296&&S[yi*W+x2];if(on&&x0<0)x0=x2;if(!on&&x0>=0){if(x2-1-x0>=4)segs.push([x0+(x0>4?1:0),x2-1-(x2-1<296?1:0)]);x0=-1;}}
    if(segs.length===1&&prev&&Math.abs((dir>0?segs[0][0]:segs[0][1])-prev[prev.length-1][0])<9){var sg=segs[0];if(dir>0)prev.push([sg[0],y],[sg[1],y]);else prev.push([sg[1],y],[sg[0],y]);}
    else{prev=null;segs.forEach(function(sg,i){out.push(dir>0?[[sg[0],y],[sg[1],y]]:[[sg[1],y],[sg[0],y]]);});if(segs.length===1)prev=out[out.length-1];}
    dir=-dir;var t=(yLow-y)/Math.max(1,yLow-yTop);y-=gLow+(gTop-gLow)*t;}
  A(s,out);return s;}
function pip(p,P){var x=p[0],y=p[1],c=false;for(var i=0,j=P.length-1;i<P.length;j=i++){var a=P[i],b=P[j];if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))c=!c;}return c;}
// add background strokes, cutting away every part that falls inside a foreground silhouette
function behind(s,bg,holes){bg.forEach(function(st){var d=[st[0]];for(var i=1;i<st.length;i++){var a=d[d.length-1],b=st[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(var k=1;k<=n;k++)d.push(lerp(a,b,k/n));}
  var run=[];d.forEach(function(p){var inside=false;for(var h=0;h<holes.length;h++)if(pip(p,holes[h])){inside=true;break;}if(inside){if(run.length>1)s.push(run);run=[];}else run.push(p);});if(run.length>1)s.push(run);});return s;}
// wheel: tyre ring shaded, rim, spokes
function wheel(s,cx,cy,r,n,g){s.push(circle(cx,cy,r));s.push(circle(cx,cy,r*0.72));if(g)HX(s,[EP(cx,cy,r,r),EP(cx,cy,r*0.72,r*0.72)],g,30);s.push(circle(cx,cy,r*0.18));
  for(var k=0;k<(n||0);k++){var a=k*TAU/n;s.push([[cx+r*0.18*Math.cos(a),cy+r*0.18*Math.sin(a)],[cx+r*0.72*Math.cos(a),cy+r*0.72*Math.sin(a)]]);}return s;}
// smooth closed blob through points (Catmull-Rom), returns polygon points
function blob(pts,n){n=n||8;var out=[],L=pts.length;for(var i=0;i<L;i++){var p0=pts[(i-1+L)%L],p1=pts[i],p2=pts[(i+1)%L],p3=pts[(i+2)%L];for(var k=0;k<n;k++){var t=k/n,t2=t*t,t3=t2*t;
  out.push([0.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);}}return out;}
// open smooth curve through points
function curve(pts,n){n=n||8;var out=[],L=pts.length;for(var i=0;i<L-1;i++){var p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(L-1,i+2)];for(var k=0;k<n;k++){var t=k/n,t2=t*t,t3=t2*t;
  out.push([0.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);}}out.push(pts[L-1]);return out;}
// map a shape given in local units (origin, scale, mirror)
function M(pts,ox,oy,sc,fx){fx=fx||1;return pts.map(function(p){return [ox+p[0]*sc*fx,oy+p[1]*sc];});}
// underwater: sandy seabed with ripples, rocks and kelp rising from it
function seabed(s,R,y,kelp){var bed=[];for(var x=4;x<=296;x+=4)bed.push([x,y+3*Math.sin(x/31+R()*0.2)+2*Math.sin(x/11)]);s.push(bed);var d=1,rw=[];for(var yy=y+8;yy<196;yy+=5){var w=wave(4,296,yy,1,RR(R,14,24),R()*6);if(d<0)w.reverse();A(rw,w);d=-d;}s.push([[4,bed[0][1]]].concat(rw));
  for(var k=0;k<(kelp||0);k++){var kx=RR(R,10,290),b=interpY(bed,kx),h=RR(R,50,110),pts=[];for(var t=0;t<=8;t++)pts.push([kx+6*Math.sin(t*0.9+k),b-h*t/8]);var c=curve(pts,6);s.push(c);for(var t2=2;t2<8;t2+=2){var p=c[t2*6];s.push(quad(p,[p[0]+10*(t2%4?1:-1),p[1]-6],[p[0]+14*(t2%4?1:-1),p[1]-2]));}}
  return bed;}
function eye(s,x,y,r){s.push(circle(x,y,r));H(s,EP(x,y,r*0.6,r*0.6),0.8,0);return s;}

// ---- batch 3 additions ----
// keep only the parts of background strokes that fall inside poly and outside every hole
function clipIn(s,bg,P,holes){holes=holes||[];bg.forEach(function(st){var d=[st[0]];for(var i=1;i<st.length;i++){var a=d[d.length-1],b=st[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(var k=1;k<=n;k++)d.push(lerp(a,b,k/n));}
  var run=[];d.forEach(function(p){var ok=pip(p,P);for(var h=0;ok&&h<holes.length;h++)if(pip(p,holes[h]))ok=false;if(!ok){if(run.length>1)s.push(run);run=[];}else run.push(p);});if(run.length>1)s.push(run);});return s;}
// battlement line along y from x0 to x1 (one stroke)
function merlons(x0,x1,y,h,step){var p=[[x0,y]];for(var x=x0;x+step<=x1+0.01;x+=step){p.push([x,y-h],[x+step/2,y-h],[x+step/2,y],[x+step,y]);}return p;}
// pointed (gothic) arch opening: base y, half-width w, spring height h
function gothic(cx,b,w,h){var top=b-h-w*1.5;return [[cx-w,b],[cx-w,b-h]].concat(quad([cx-w,b-h],[cx-w,top+w*0.4],[cx,top],12)).concat(quad([cx,top],[cx+w,top+w*0.4],[cx+w,b-h],12)).concat([[cx+w,b]]);}
// round-top arch opening
function archP(cx,b,w,h){return [[cx-w,b],[cx-w,b-h]].concat(arc(cx,b-h,w,w,PI,TAU)).concat([[cx+w,b]]);}
// small bird sitting on a perch line at (x,y), facing dir
function perched(s,x,y,sz,dir){var b=EP(x,y-sz*0.7,sz,sz*0.6);s.push(poly(b));H(s,b,sz*0.25,30);s.push(circle(x+dir*sz*0.9,y-sz*1.35,sz*0.4));s.push([[x-dir*sz,y-sz*0.6],[x-dir*sz*1.8,y-sz*0.2]]);s.push([[x,y-sz*0.1],[x,y]]);return s;}

// ---- batch 4 additions ----
function SOL(s,sol,P){s.push(poly(P));sol.push(P);return P;}
function sky(s,R,gy,sol){return skyFill(s,gy,RR(R,7,8.5),RR(R,4.2,5.2),5,sol||[]);}
function rot(P,cx,cy,a){return rotateAbout(P,cx,cy,a);}
function lens(p0,p1,w){var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy),nx=-dy/L*w,ny=dx/L*w,m=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2];
  return quad(p0,[m[0]+nx,m[1]+ny],p1,10).concat(quad(p1,[m[0]-nx,m[1]-ny],p0,10).slice(1));}

var SUBJ=[];
// ---- batch 5 additions ----
function S(n,t,f){SUBJ.push({name:n,titles:t,build:f});}
function gnd(b,R,gy,g,a){b.push([[4,gy],[296,gy]]);return H(b,[[4,gy],[296,gy],[296,196],[4,196]],g||RR(R,3.4,4.4),a==null?RR(R,10,26)*sgn(R):a);}
function fin(s,R,bg,sol,yl){if(bg.length)behind(s,bg,sol);return sky(s,R,yl,sol);}
function win(s,x,y,w,h,g){s.push(rect(x,y,x+w,y+h));s.push([[x+w/2,y],[x+w/2,y+h]]);s.push([[x,y+h/2],[x+w,y+h/2]]);if(g)H(s,[[x,y],[x+w,y],[x+w,y+h/2],[x,y+h/2]],g,45);return s;}
function RP(x0,y0,x1,y1){return [[x0,y0],[x1,y0],[x1,y1],[x0,y1]];}
function cypress(s,sol,x,b,h,w,g,a){var P=blob([[x,b-h],[x+w*0.6,b-h*0.7],[x+w,b-h*0.3],[x+w*0.4,b-2],[x-w*0.4,b-2],[x-w,b-h*0.3],[x-w*0.6,b-h*0.7]],6);SOL(s,sol,P);H(s,P,g||2,a||60);s.push([[x,b-2],[x,b]]);return P;}
function wall(s,R,x0,x1,y,h,sw){var p=[[x0,y],[x0,y-h]],x=x0;while(x<x1){var w=RR(R,sw*0.7,sw*1.3),nx=Math.min(x1,x+w);p.push([x,y-h-RR(R,0,2)],[nx,y-h-RR(R,0,2)]);x=nx;}p.push([x1,y-h],[x1,y]);s.push(p);
  var rows=Math.max(1,Math.round(h/5)),q=[],d=1;for(var r=1;r<rows;r++){var yy=y-h*r/rows;q.push(d>0?[x0,yy]:[x1,yy]);var xs=[];for(var xx=x0+RR(R,3,sw);xx<x1-2;xx+=RR(R,sw*0.6,sw*1.2))xs.push(xx);if(d<0)xs.reverse();xs.forEach(function(xx){q.push([xx,yy],[xx,yy+h/rows],[xx,yy]);});q.push(d>0?[x1,yy]:[x0,yy]);d=-d;}if(q.length)s.push(q);return p;}


// ---- batch 6 additions ----
// one-stroke vertical zigzag across [x0,x1] between y0 and y1
function zz(x0,x1,y0,y1,step){var p=[],d=1;for(var x=x0;x<=x1+0.01;x+=step){if(d>0)p.push([x,y0],[x,y1]);else p.push([x,y1],[x,y0]);d=-d;}return p;}
// a row of rounded rocks along base b, hatched
function rocks(s,sol,R,x0,x1,b,h,n){var w=(x1-x0)/n;for(var i=0;i<n;i++){var cx=x0+w*(i+0.5)+RR(R,-w*0.15,w*0.15),rw=w*RR(R,0.5,0.7),rh=h*RR(R,0.6,1);
  var P=blob([[cx-rw,b],[cx-rw*0.85,b-rh*0.55],[cx-rw*0.25,b-rh],[cx+rw*0.45,b-rh*0.85],[cx+rw,b-rh*0.3],[cx+rw*0.9,b]],5);SOL(s,sol,P);H(s,P,RR(R,1.8,2.6),RR(R,30,70));}return s;}
// clip a serpentine of water rows into polygon P
function waterIn(s,R,P,y0,y1,gap,holes){clipIn(s,[waterS(R,4,296,y0,y1,gap||RR(R,4.5,5.5),1.1)],P,holes||[]);return s;}
// tall grass tufts along a line (one stroke)
function tufts(x0,x1,y,h,R){var p=[[x0,y]];for(var x=x0;x<x1;x+=RR(R,5,9)){var hh=h*RR(R,0.5,1);p.push([x+1,y-hh],[x+2,y],[x+3.5,y-hh*0.8],[x+4.5,y]);}p.push([x1,y]);return p;}
// mountain range silhouette with snow line; returns polygon
function peaks(s,R,y,hmax,n,g){var pts=[[4,y]],x=4;for(var i=0;i<n;i++){var w=292/n,px=x+w*RR(R,0.35,0.65),ph=y-hmax*RR(R,0.55,1);pts.push([px,ph]);x+=w;pts.push([x,y-hmax*RR(R,0.1,0.35)]);}pts[pts.length-1]=[296,y-hmax*RR(R,0.1,0.3)];pts.push([296,y]);
  s.push(pts.slice(0,-1));for(var j=1;j<pts.length-2;j+=2){var a=pts[j],l=pts[j-1],r=pts[j+1];H(s,[a,[a[0]+(r[0]-a[0])*0.8,a[1]+(r[1]-a[1])*0.8],[a[0]+(r[0]-a[0])*0.3,y]],g||2.4,75);
    s.push([[a[0]+(l[0]-a[0])*0.3,a[1]+(l[1]-a[1])*0.3],[a[0]-2,a[1]+(l[1]-a[1])*0.4],[a[0]+2,a[1]+(r[1]-a[1])*0.25],[a[0]+(r[0]-a[0])*0.3,a[1]+(r[1]-a[1])*0.3]]);}
  return pts;}
// tube: polygon around a spine with half-width wf(t), t = 0..1 along the spine
function tube(sp,wf){var L=[],Rr=[],n=sp.length;for(var i=0;i<n;i++){var a=sp[Math.max(0,i-1)],b=sp[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,w=wf(i/(n-1));
  L.push([sp[i][0]-dy/l*w,sp[i][1]+dx/l*w]);Rr.push([sp[i][0]+dy/l*w,sp[i][1]-dx/l*w]);}return {P:L.concat(Rr.reverse()),L:L,R:Rr};}
// spiky ball in one stroke: zigzag between radius r and r+sp
function spiky(cx,cy,r,sp,n,R){var p=[];for(var i=0;i<=n*2;i++){var a=i/(n*2)*TAU,rr=i%2?r+sp*(0.7+0.5*R()):r;p.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)]);}return p;}
function sand(s,R,y,g){var p=[],d=1;for(var yy=y;yy<196;yy+=g||RR(R,5,7)){var w=wave(4,296,yy,1.2,RR(R,16,28),R()*6);if(d<0)w.reverse();A(p,w);d=-d;}s.push(p);return s;}
function wallK(R){return pick(R,['stripes','tiles','diag']);}

// ---- batch 7 additions ----
function FS(s,sol,P,g,a){SOL(s,sol,P);if(g)H(s,P,g,a||0);return P;}
// one-stroke vertical zigzag following cylinder boards: x = cx - w cos(theta)
function boardsC(cx,w,y0,y1,n){var p=[],d=1;for(var i=1;i<n;i++){var x=cx-w*Math.cos(i*PI/n);if(d>0)p.push([x,y0],[x,y1]);else p.push([x,y1],[x,y0]);d=-d;}return p;}
// leaf-ish star polygon
function leafStar(cx,cy,r,a){var p=[];for(var i=0;i<10;i++){var rr=i%2?r*0.45:r,an=a+i*PI/5;p.push([cx+rr*Math.cos(an),cy+rr*Math.sin(an)]);}return p;}
// a hanging cone of blossoms as one zigzag stroke from (x,y) down length L
function raceme(x,y,L,w0,R){var p=[[x,y]],n=Math.round(L/2.6);for(var i=1;i<=n;i++){var t=i/n,w=w0*(1-t*0.85)*(0.8+0.4*R());p.push([x+(i%2?w:-w),y+L*t]);}p.push([x,y+L]);return p;}
// prayer flags: line from a to b sagging, small flags hanging along it (one stroke)
function flagLine(a,b,sag,n,sz){var c=[(a[0]+b[0])/2,(a[1]+b[1])/2+sag],L=quad(a,c,b,n*4),p=[L[0]];for(var i=1;i<L.length;i++){var q=L[i];if(i%4===2){p.push(q,[q[0],q[1]+sz],[q[0]+sz*0.9,q[1]+sz],[q[0]+sz*0.9,q[1]+0.3],q);}else p.push(q);}return p;}

function legT(s,sol,pts,w0,w1){var t=tube(curve(pts,6),function(u){return w0+(w1-w0)*u;});SOL(s,sol,t.P);s.push(poly(t.P));return t.P;}
function road(s,R,y){s.push([[4,y],[296,y]]);var d=1,p=[];for(var yy=y+5;yy<196;yy+=RR(R,5,7)){if(d>0)p.push([4,yy],[296,yy]);else p.push([296,yy],[4,yy]);d=-d;}s.push([[4,y],[4,y+5]].concat(p));var dash=[];for(var x=10;x<290;x+=24)dash.push([[x,y+12],[x+12,y+12]]);return s;}
// interior: perspective floor plus a wall pattern, both kept behind the solids
function room(s,R,fy,sol,kk){var f=[];floorS(f,R,fy,RI(R,14,18));behind(s,f,sol);var w=[],k=kk||wallK(R),W=RP(4,4,296,fy-8);
  if(k==='stripes')H(w,W,RR(R,6.5,8),90);else if(k==='tiles'){var g=RR(R,12,15);H(w,W,g,0);H(w,W,g,90);}else{var g2=RR(R,10,12),an=RR(R,35,55);H(w,W,g2,an);H(w,W,g2,-an);}
  behind(s,w,sol);behind(s,[[[4,fy-8],[296,fy-8]],[[4,fy-3],[296,fy-3]]],sol);return s;}
function onTable(s,R,ty,sol){var t=[];tableS(t,R,ty,pick(R,['stripes','tiles','diag']));behind(s,t,sol);return s;}
function turned(cx,y0,y1,w){var p=[],n=4,h=(y1-y0)/n;for(var i=0;i<n;i++){var a=y0+i*h;p.push([cx-w,a],[cx-w*0.6,a+h*0.5],[cx-w,a+h]);}var q=[];for(var j=n-1;j>=0;j--){var b=y0+j*h;q.push([cx+w,b+h],[cx+w*0.6,b+h*0.5],[cx+w,b]);}return p.concat(q);}

function onion(cx,b,w,h){var L=cubic([cx-w*0.62,b],[cx-w*1.3,b-h*0.32],[cx-w*0.25,b-h*0.62],[cx,b-h],16),Rr=cubic([cx,b-h],[cx+w*0.25,b-h*0.62],[cx+w*1.3,b-h*0.32],[cx+w*0.62,b],16);return L.concat(Rr.slice(1));}
function crossT(s,x,y,h){s.push([[x,y],[x,y-h]]);s.push([[x-h*0.3,y-h*0.7],[x+h*0.3,y-h*0.7]]);s.push([[x-h*0.22,y-h*0.35],[x+h*0.22,y-h*0.45]]);return s;}
function tyre(s,sol,cx,cy,r,g){var P=EP(cx,cy,r,r);SOL(s,sol,P);s.push(circle(cx,cy,r*0.62));HX(s,[P,EP(cx,cy,r*0.62,r*0.62)],g||1.4,30);s.push(circle(cx,cy,r*0.2));return s;}
function glassE(s,cx,cy,rx,ry){s.push(poly(EP(cx,cy,rx,ry)));return s;}
function bumps(x0,x1,y,h,step){var p=[[x0,y]];for(var x=x0;x+step<=x1+0.01;x+=step)A(p,arc(x+step/2,y,step/2,h,PI,TAU).slice(1));return p;}
function serp(rowsArr){var out=[];rowsArr.forEach(function(r,i){A(out,i%2?r.slice().reverse():r);});return out;}

var MASTER=null;

// ---- batch 9 additions ----
// leaf: lens outline with a midrib (and optional shading on one half)
function leafL(s,sol,p0,p1,w,g){var L=lens(p0,p1,w);SOL(s,sol,L);s.push([p0,p1]);if(g){var m=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),nx=-dy/l*w,ny=dx/l*w;
  H(s,quad(p0,[m[0]+nx,m[1]+ny],p1,10).concat([m]),g,Math.atan2(dy,dx)*180/PI+60);}return L;}
// spiked outline along a polyline: every few points a short spike outward (normal side d)
function spikes(pts,every,len,d){var p=[];for(var i=0;i<pts.length;i++){p.push(pts[i]);if(i%every===0&&i>0&&i<pts.length-1){var a=pts[i-1],b=pts[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;p.push([pts[i][0]-dy/l*len*d,pts[i][1]+dx/l*len*d],pts[i]);}}return p;}
// fan of lines from apex to points along a base curve, one stroke (zigzag apex-side to base)
function fan(ap,base,step,t){var p=[],d=1;t=t||0.92;for(var i=0;i<base.length;i+=step){var b=base[i],a=lerp(b,ap,t);if(d>0)p.push(b,a);else p.push(a,b);d=-d;}return p;}
// horse silhouette (facing right), origin at hoof line under the middle; sc scale
var HORSE=[[-30,-41],[-10,-43],[12,-42],[22,-47],[30,-57],[38,-65],[44,-67],[52,-57],[53,-52],[49,-50],[42,-54],[34,-46],[30,-36],[28,-26],[29,-14],[31,0],[26,0],[24,-14],[22,-26],[14,-27],[16,-12],[18,0],[13,0],[10,-12],[8,-25],[-16,-25],[-19,-12],[-18,0],[-23,0],[-25,-12],[-25,-22],[-29,-13],[-27,0],[-32,0],[-34,-15],[-35,-30]];
function horse(s,sol,x,b,sc,fx,g){var P=M(HORSE,x,b,sc,fx);SOL(s,sol,P);var mane=[];for(var i=0;i<7;i++){var t=i/6,q=lerp(M([[22,-47]],x,b,sc,fx)[0],M([[42,-66]],x,b,sc,fx)[0],t);mane.push(q,[q[0]-3*sc*fx,q[1]-2*sc]);}s.push(mane);
  s.push(curve(M([[-34,-36],[-40,-28],[-41,-16],[-38,-8]],x,b,sc,fx),5));s.push(circle(x+46*sc*fx,b-60*sc,1.2*sc));
  if(g)H(s,M([[-30,-30],[20,-30],[22,-26],[8,-25],[-16,-25],[-25,-22]],x,b,sc,fx),g,20);H(s,M([[-28,-40],[-10,-42],[-10,-30],[-28,-30]],x,b,sc,fx),g||2,70);return P;}


// ---- batch 10 additions ----
// sheep: woolly scalloped body, dark head, legs; returns body polygon
function sheep(s,sol,x,b,sz,dir){var body=scallop(x,b-sz*1.1,sz*1.25,sz*0.75,14,0.1);body.pop();SOL(s,sol,body);
  var hd=EP(x+dir*sz*1.45,b-sz*1.35,sz*0.42,sz*0.32);FS(s,sol,hd,0.7,0);s.push([[x+dir*sz*1.2,b-sz*1.6],[x+dir*sz*1.05,b-sz*1.85]]);
  [-0.6,-0.25,0.3,0.65].forEach(function(f){s.push([[x+f*sz,b-sz*0.45],[x+f*sz,b]]);});return body;}
// curling vine through points with a few tendrils
function vine(s,pts,R){var c=curve(pts,6);s.push(c);for(var i=8;i<c.length-4;i+=RI(R,14,20)){var p=c[i];s.push(spiral(p[0]+3,p[1]-3,4,0.6,1.6,PI));}return c;}
// heart-shaped leaf polygon pointing direction a
function heartLeaf(cx,cy,r,a){var P=[];for(var i=0;i<=24;i++){var t=i/24*TAU,x=16*Math.pow(Math.sin(t),3),y=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));P.push([x*r/16,y*r/16]);}
  P.pop();return P.map(function(p){var c=Math.cos(a),sn=Math.sin(a);return [cx+p[0]*c-p[1]*sn,cy+p[0]*sn+p[1]*c];});}
function spokeW(s,sol,cx,cy,r,n){var P=EP(cx,cy,r,r);SOL(s,sol,P);s.push(circle(cx,cy,r*0.86));for(var k=0;k<n;k++){var a=k*TAU/n;s.push([[cx+2*Math.cos(a),cy+2*Math.sin(a)],[cx+r*0.86*Math.cos(a),cy+r*0.86*Math.sin(a)]]);}s.push(circle(cx,cy,2.5));return P;}
function cobbles(s,R,y,sol){var c=[];for(var yy=y+5,row=0;yy<196;yy+=RR(R,7,8),row++){var p=[[4,yy]];c.push([[4,yy],[296,yy]]);var xs=[];for(var x=4+(row%2)*7;x<296;x+=RR(R,13,16))xs.push([[x,yy],[x,Math.min(196,yy+5)]]);A(c,xs);}c.push([[4,y],[296,y]]);behind(s,c,sol);return s;}
function facade(s,R,y,sol){var b=[],x=4;while(x<296){var w=RR(R,44,60),h=RR(R,70,100),P=RP(x,y-h,Math.min(296,x+w),y);b.push(poly(P));for(var r=0;r<3;r++)for(var c=0;c<2;c++){var wx=x+8+c*(w/2),wy=y-h+10+r*22;if(wx+8<x+w-2)b.push(rect(wx,wy,wx+8,wy+13));}b.push([[x,y-h+4],[Math.min(296,x+w),y-h+4]]);x+=w;}behind(s,b,sol);return s;}

function legsR(s,sol,xs,y0,y1,w,g){xs.forEach(function(x,i){var P=RP(x-w,y0,x+w,y1);FS(s,sol,P,g&&i%2?g:0,90);});}
function quills(cx,cy,rx,ry,a0,a1,L,n,R){var p=[],d=1;for(var i=0;i<=n;i++){var a=a0+(a1-a0)*i/n,b=[cx+rx*Math.cos(a),cy+ry*Math.sin(a)],e=[cx+(rx+L*(0.6+0.6*R()))*Math.cos(a+0.12),cy+(ry+L*(0.6+0.6*R()))*Math.sin(a+0.12)];if(d>0)p.push(b,e);else p.push(e,b);d=-d;}return p;}
function hexP(cx,cy,r,a){var p=[];for(var i=0;i<6;i++){var an=(a||0)+i*PI/3;p.push([cx+r*Math.cos(an),cy+r*Math.sin(an)]);}return p;}
// ---- batch 12 ----

// ---- batch 12 chunk A: places, landscapes, plants, vehicles ----
// ---- batch 13 additions ----
// ladder from a (foot) to b (top), width w, n rungs; rungs in one zigzag stroke
function ladder(s,a,b,w,n){var dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l*w/2,ny=dx/l*w/2;
  var L0=[a[0]+nx,a[1]+ny],L1=[b[0]+nx,b[1]+ny],R0=[a[0]-nx,a[1]-ny],R1=[b[0]-nx,b[1]-ny];s.push([L0,L1]);s.push([R0,R1]);
  var p=[],d=1;for(var i=1;i<n;i++){var t=i/n,P1=lerp(L0,L1,t),P2=lerp(R0,R1,t);if(d>0)p.push(P1,P2);else p.push(P2,P1);d=-d;}s.push(p);return s;}
// standard outdoor finish: hatched ground, rolling hills, sky rows
function outdoor(s,R,bg,sol,gy,hh){gnd(bg,R,gy);hills(bg,R,gy-2,hh==null?RR(R,18,30):hh,5);return fin(s,R,bg,sol,gy-3);}
// still life on a table with a striped wall (never tiles: they swallow the subject)
function onT(s,R,ty,sol){var t=[];tableS(t,R,ty,'stripes');behind(s,t,sol);return s;}
// a hen facing dir, standing on b
function hen(s,sol,x,b,sz,dir){var P=blob([[x-sz*1.1*dir,b-sz*1.2],[x-sz*0.4*dir,b-sz*0.5],[x+sz*0.6*dir,b-sz*0.55],[x+sz*1.0*dir,b-sz*1.3],[x+sz*0.85*dir,b-sz*1.95],[x+sz*0.45*dir,b-sz*1.6],[x-sz*0.4*dir,b-sz*1.5],[x-sz*1.3*dir,b-sz*2.0]],5);
  SOL(s,sol,P);H(s,[[x-sz*1.1*dir,b-sz*1.2],[x-sz*0.4*dir,b-sz*0.5],[x+sz*0.6*dir,b-sz*0.55],[x+sz*0.7*dir,b-sz*1.0],[x-sz*0.9*dir,b-sz*1.05]],sz*0.28,30);
  s.push([[x+sz*0.95*dir,b-sz*1.75],[x+sz*1.35*dir,b-sz*1.68],[x+sz*0.98*dir,b-sz*1.58]]);s.push([[x+sz*0.7*dir,b-sz*1.95],[x+sz*0.8*dir,b-sz*2.2],[x+sz*0.95*dir,b-sz*1.98]]);
  s.push([[x-sz*0.1,b-sz*0.55],[x-sz*0.1,b],[x+sz*0.2,b]]);s.push([[x+sz*0.3,b-sz*0.55],[x+sz*0.3,b],[x+sz*0.6,b]]);return P;}
// tall pointed column tree (poplar / cypress style) at x on base b; returns outline
function poplar(s,sol,R,x,b,h,w,g){var P=blob([[x,b-h],[x+w*0.55,b-h*0.75],[x+w,b-h*0.4],[x+w*0.8,b-h*0.08],[x,b-h*0.02],[x-w*0.8,b-h*0.08],[x-w,b-h*0.4],[x-w*0.55,b-h*0.75]],6);
  SOL(s,sol,P);H(s,P.filter(function(p){return p[0]>=x-0.5;}).concat([[x,b-h*0.03]]),g||1.8,RR(R,55,75));s.push([[x,b-h*0.02],[x,b]]);return P;}

function beast(s,sol,pts,ox,oy,sc,fx,n){var P=blob(M(pts,ox,oy,sc,fx),n||5);SOL(s,sol,P);return P;}
// shade the lower part of an outline below y (one hatch block)
function belly(s,P,y,g,a){var Q=P.filter(function(p){return p[1]>=y;});if(Q.length>2)H(s,Q,g,a);return s;}
// savanna/plain backdrop: tufts, an acacia, hills
function acacia(bg,x,b,sz){bg.push([[x-1.5,b],[x-1,b-sz*1.6],[x-sz*0.6,b-sz*2.2]]);bg.push([[x+1.5,b],[x+1,b-sz*1.5],[x+sz*0.7,b-sz*2.1]]);
  var c=blob([[x-sz*1.6,b-sz*2.1],[x-sz*0.8,b-sz*2.6],[x+sz*0.6,b-sz*2.7],[x+sz*1.7,b-sz*2.2],[x+sz*0.4,b-sz*1.95],[x-sz*0.6,b-sz*1.95]],5);bg.push(poly(c));H(bg,c,1.8,10);return bg;}
function rrect(x0,y0,x1,y1,r){return arc(x1-r,y0+r,r,r,-PI/2,0).concat(arc(x1-r,y1-r,r,r,0,PI/2)).concat(arc(x0+r,y1-r,r,r,PI/2,PI)).concat(arc(x0+r,y0+r,r,r,PI,1.5*PI));}
// a fruit-like oval with a crease and a shaded crescent
function fruit(s,sol,cx,cy,rx,ry,g,side){var P=EP(cx,cy,rx,ry);SOL(s,sol,P);s.push(quad([cx-rx*0.1,cy-ry],[cx+rx*0.25,cy],[cx-rx*0.05,cy+ry*0.9],8));shadeE(s,cx,cy,rx,ry,g||1.3,70,side||1,0.35);return P;}
function peaksMini(x,y,w){return [[x,y],[x+w*0.3,y-18],[x+w*0.5,y-8],[x+w*0.7,y-22],[x+w,y]];}
function room2(s,R,fy,sol){return room(s,R,fy,sol,'stripes');}
function logEnd(s,sol,cx,cy,rx,ry){var P=EP(cx,cy,rx,ry);SOL(s,sol,P);s.push(spiral(cx,cy,0.8,Math.min(rx,ry)*0.85,Math.max(2,Math.round(rx/3.5)),0).map(function(p){return [cx+(p[0]-cx),cy+(p[1]-cy)*ry/rx];}));return P;}
// horizontal log: body to the right of its end ellipse
function logH(s,sol,x,cy,r,L,g){var body=[[x,cy-r],[x+L,cy-r]].concat(arc(x+L,cy,r*0.45,r,-PI/2,PI/2).slice(1)).concat([[x,cy+r]]);SOL(s,sol,body);var bk=[];for(var y=cy-r+3;y<cy+r;y+=g||4)bk.push(wave(x,x+L,y,0.8,RR2(y),y));clipIn(s,[serp(bk)],body);logEnd(s,sol,x,cy,r*0.45,r);return body;}
function RR2(y){return 10+(Math.abs(Math.sin(y))*10);}


function sideShade(s,P,f,g,a,left){var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  var B=left?RP(x0-2,y0-2,x0+(x1-x0)*f,y1+2):RP(x1-(x1-x0)*f,y0-2,x1+2,y1+2);clipIn(s,hatch(B,g,a),P);return s;}
function stone(R,x0,y0,x1,y1){var cx=(x0+x1)/2,cy=(y0+y1)/2,w=(x1-x0)/2,h=(y1-y0)/2;return blob([[x0,y1],[x0+RR(R,-2,2),cy],[x0+w*0.3,y0+RR(R,0,3)],[cx+w*0.4,y0],[x1+RR(R,-2,2),cy-h*0.3],[x1,y1]],5);}

function scallopOutline(P){var out=[];for(var i=0;i<P.length;i+=3){var a=P[i],b=P[(i+3)%P.length],m=lerp(a,b,0.5),dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;out.push(a,[m[0]+dy/l*1.6,m[1]-dx/l*1.6]);}return out;}

function furT(P,every,len){var p=[],n=P.length;for(var i=0;i<n;i+=every){var a=P[i],b=P[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;p.push(a,[a[0]+dy/l*len,a[1]-dx/l*len],a);}return p;}
function streetBG(s,R,gy,sol){var bg=[];road(bg,R,gy);facade(bg,R,gy-2,sol);behind(s,bg,sol);return sky(s,R,gy-3,sol);}

function gullAt(s,sol,x,b,sz,dir){var P=blob(M([[-24,-30],[-6,-34],[14,-36],[22,-44],[30,-46],[36,-40],[30,-34],[24,-26],[10,-14],[-10,-12],[-30,-22]],x,b-24*sz,sz,dir),5);SOL(s,sol,P);
  var wing=blob(M([[-30,-24],[-8,-32],[10,-30],[6,-20],[-14,-18]],x,b-24*sz,sz,dir),4);s.push(poly(wing));
  var tip=M([[-30,-24],[-40,-22],[-24,-18],[-14,-18]],x,b-24*sz,sz,dir);FS(s,sol,tip,1,0);s.push(M([[36,-40],[46,-39],[36,-37]],x,b-24*sz,sz,dir));eye(s,x+dir*28*sz,b-24*sz-41*sz,1.2);
  s.push(M([[2,-14],[2,0],[-2,0]],x,b-24*sz,sz,dir).concat([[x,b]]));s.push(M([[10,-14],[10,0],[14,0]],x,b-24*sz,sz,dir).concat([[x+dir*12*sz,b]]));return P;}
function quail(s,sol,x,b,sz,dir,adult){var P=blob(M([[-16,-8],[-10,-20],[4,-24],[12,-30],[18,-32],[22,-26],[18,-18],[14,-8],[2,-2],[-12,-3]],x,b,sz,dir),5);SOL(s,sol,P);
  if(adult){s.push(curve(M([[16,-32],[14,-40],[18,-46],[23,-45]],x,b,sz,dir),5));var sc=[];clipIn(s,[scallopRows(x-30*sz,x+30*sz,b-22*sz,b-3,6,4)],P);
    s.push(M([[12,-24],[18,-20],[22,-26]],x,b,sz,dir));}else clipIn(s,hatch(RP(x-20*sz,b-30*sz,x+20*sz,b),2.2,dir*40),P);
  s.push(M([[22,-28],[26,-27],[22,-25]],x,b,sz,dir));eye(s,x+dir*18*sz,b-28*sz,0.9);s.push(M([[2,-2],[2,1],[5,1]],x,b,sz,dir));s.push(M([[-4,-3],[-4,1],[-1,1]],x,b,sz,dir));return P;}
function jarS(s,sol,x,b,w,h,g){var P=[[x-w,b]].concat(arc(x-w+3,b-h+3,3,3,PI,1.5*PI)).concat(arc(x+w-3,b-h+3,3,3,1.5*PI,TAU)).concat([[x+w,b]]);SOL(s,sol,P);var lid=RP(x-w-1,b-h-6,x+w+1,b-h+1);FS(s,sol,lid,g||1.2,90);return P;}
function sideBox(s,sol,x0,y0,x1,y1,d,g){var P=[[x0,y1],[x0,y0],[x0+d,y0-d*0.6],[x1+d,y0-d*0.6],[x1+d,y1-d*0.6],[x1,y1]];SOL(s,sol,P);s.push([[x0,y0],[x1,y0],[x1,y1]]);s.push([[x1,y0],[x1+d,y0-d*0.6]]);H(s,[[x1,y0],[x1+d,y0-d*0.6],[x1+d,y1-d*0.6],[x1,y1]],g||1.6,90);return P;}

function gearP(cx,cy,r,n,th,a0){var p=[];for(var i=0;i<n;i++){var a=a0+i*TAU/n,w=TAU/n;p.push([cx+(r-th)*Math.cos(a),cy+(r-th)*Math.sin(a)],[cx+r*Math.cos(a+w*0.18),cy+r*Math.sin(a+w*0.18)],[cx+r*Math.cos(a+w*0.42),cy+r*Math.sin(a+w*0.42)],[cx+(r-th)*Math.cos(a+w*0.6),cy+(r-th)*Math.sin(a+w*0.6)]);}return p;}
function escP(cx,cy,r,n,a0){var p=[];for(var i=0;i<n;i++){var a=a0+i*TAU/n,w=TAU/n;p.push([cx+r*0.62*Math.cos(a),cy+r*0.62*Math.sin(a)],[cx+r*Math.cos(a+w*0.55),cy+r*Math.sin(a+w*0.55)],[cx+r*0.92*Math.cos(a+w*0.75),cy+r*0.92*Math.sin(a+w*0.75)],[cx+r*0.66*Math.cos(a+w*0.95),cy+r*0.66*Math.sin(a+w*0.95)]);}return p;}
function wheelG(g,cx,cy,r,n,ns,a0,R){var P=gearP(cx,cy,r,n,Math.max(2.2,r*0.07),a0);g.push(poly(P));var ri=r*0.78;g.push(spiral(cx,cy,ri,r-r*0.08-0.6,RR(R,2.2,3),a0));
  if(ns){var hub=r*0.18;for(var k=0;k<ns;k++){var a=a0+k*TAU/ns,b=a+0.35;[-0.09,0.09].forEach(function(o){g.push(quad([cx+hub*Math.cos(a+o*3),cy+hub*Math.sin(a+o*3)],[cx+r*0.5*Math.cos((a+b)/2+o),cy+r*0.5*Math.sin((a+b)/2+o)],[cx+ri*Math.cos(b+o),cy+ri*Math.sin(b+o)],10));});}g.push(circle(cx,cy,hub));}
  else g.push(circle(cx,cy,ri*0.5));g.push(poly(gearP(cx,cy,Math.max(5,r*0.15),8,1.6,a0)));return EP(cx,cy,r,r);}
function jewel(s,cx,cy,r){s.push(circle(cx,cy,r));s.push(circle(cx,cy,r*0.45));H(s,EP(cx,cy,r*0.45,r*0.45),0.8,30);return s;}
function screwS(s,cx,cy,r,a){s.push(circle(cx,cy,r));s.push([[cx-r*0.8*Math.cos(a),cy-r*0.8*Math.sin(a)],[cx+r*0.8*Math.cos(a),cy+r*0.8*Math.sin(a)]]);return s;}


// ---- batch 15 ----
// ---- batch 15 chunk A: places, landscapes, plants ----
// spotted petal recurved: from p0 out along angle a, length L, width w, curling tip
function petalC(s,sol,p0,a,L,w,curl){var d=[Math.cos(a),Math.sin(a)],n=[-d[1],d[0]],tip=[p0[0]+d[0]*L+n[0]*curl,p0[1]+d[1]*L+n[1]*curl];
  var P=quad(p0,[p0[0]+d[0]*L*0.5+n[0]*w,p0[1]+d[1]*L*0.5+n[1]*w],tip,10).concat(quad(tip,[p0[0]+d[0]*L*0.5-n[0]*w,p0[1]+d[1]*L*0.5-n[1]*w],p0,10).slice(1));SOL(s,sol,P);s.push([p0,lerp(p0,tip,0.8)]);return P;}
function conifer(bg,x,b,h,w){var P=[[x-w,b],[x,b-h],[x+w,b]];bg.push(P);H(bg,P,2.2,70);return bg;}


var MASTER=null,NOTES="";

// ---- batch 17 additions ----
// fern frond in one stroke: spine from b0 via c to tip, leaflets in and out along it
function fern(b0,c,tip,L){var sp=quad(b0,c,tip,Math.max(8,Math.round(L/3))),p=[],n=sp.length;for(var i=0;i<n;i++){var q=sp[i],a=sp[Math.max(0,i-1)],bq=sp[Math.min(n-1,i+1)],dx=bq[0]-a[0],dy=bq[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,t=i/(n-1),w=L*0.22*(1-t)+1.2;
  p.push(q);if(i>0&&i<n-1)p.push([q[0]+nx*w+dx/l*w*0.5,q[1]+ny*w+dy/l*w*0.5],q,[q[0]-nx*w+dx/l*w*0.5,q[1]-ny*w+dy/l*w*0.5],q);}return p;}
// forest backdrop: hatched ground, a few trunks, ferns, sky between
function forestBG(s,R,bg,sol,gy){gnd(bg,R,gy);for(var i=0,n=RI(R,3,5);i<n;i++){var x=4+(i+RR(R,0.1,0.7))*280/n,w=RR(R,7,13);bg.push([[x,gy],[x,4]]);bg.push([[x+w,4],[x+w,gy]]);H(bg,RP(x,4,x+w*0.45,gy),2.2,90);}
  for(var j=0,m=RI(R,3,5);j<m;j++){var fx=RR(R,10,290),dd=sgn(R);bg.push(fern([fx,gy],[fx+dd*RR(R,5,20),gy-30],[fx+dd*RR(R,25,45),gy-RR(R,25,40)],40));}
  return fin(s,R,bg,sol,gy-3);}
function savannaBG(s,R,bg,sol,gy){gnd(bg,R,gy);var ax=pick(R,[RR(R,20,60),RR(R,240,280)]);acacia(bg,ax,gy-4,RR(R,10,14));bg.push(tufts(4,296,gy,4,R));hills(bg,R,gy-2,RR(R,12,22),5);return fin(s,R,bg,sol,gy-3);}
function snowBG(s,R,bg,sol,gy){bg.push([[4,gy],[296,gy]]);for(var y=gy+8,d=1;y<194;y+=RR(R,8,11),d=-d){var w=wave(4,296,y,1.5,RR(R,40,70),R()*6);if(d<0)w.reverse();bg.push(w);}
  for(var i=0,n=RI(R,3,5);i<n;i++)pineT(bg,RR(R,10,290),gy-RR(R,0,4),RR(R,0.9,1.4),2.2);hills(bg,R,gy-2,RR(R,16,26),0);return fin(s,R,bg,sol,gy-3);}
function waterBG(s,R,sol,y0,y1){behind(s,[waterS(R,4,296,y0,y1,RR(R,5.5,6.5),1.1)],sol);return s;}
// dried chili pod hanging from p, angle a (radians, 0 = down), length L
function chili(s,sol,p,a,L,w,g){var d=[Math.sin(a),Math.cos(a)],n=[d[1],-d[0]],tip=[p[0]+d[0]*L+n[0]*w*0.8,p[1]+d[1]*L+n[1]*w*0.8];
  var P=quad(p,[p[0]+d[0]*L*0.35+n[0]*w*1.4,p[1]+d[1]*L*0.35+n[1]*w*1.4],tip,8).concat(quad(tip,[p[0]+d[0]*L*0.45-n[0]*w*0.9,p[1]+d[1]*L*0.45-n[1]*w*0.9],p,8).slice(1));SOL(s,sol,P);if(g)H(s,P,g,a*180/PI+20);return P;}
// pea pod opened, with peas inside
function peaPod(s,sol,R,a,b,w,np){var P=lens(a,b,w);SOL(s,sol,P);var dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,r=Math.min(w*0.62,l/(np*2.3));
  s.push(quad(a,[(a[0]+b[0])/2+nx*w*0.3,(a[1]+b[1])/2+ny*w*0.3],b,12));
  for(var i=0;i<np;i++){var t=(i+0.8)/(np+0.6),c=[a[0]+dx*t-nx*r*0.15,a[1]+dy*t-ny*r*0.15],rr=r*RR(R,0.85,1.05);s.push(circle(c[0],c[1],rr));shadeE(s,c[0],c[1],rr,rr,1.5,60,1,0.35);}
  clipIn(s,hatch(quad(a,[(a[0]+b[0])/2-nx*w*1.6,(a[1]+b[1])/2-ny*w*1.6],b,12),1.3,Math.atan2(dy,dx)*180/PI+70),P);return P;}


// ---- batch 18 additions ----
// lighter sky rows than sky(): even spacing, so the subject stays the loudest thing on the screen
function sky2(s,R,yl,sol){skyFill(s,yl,7.5,RR(R,5.8,6.8),5,sol||[]);behind(s,[[[4,yl],[4,6]],[[296,6],[296,yl]]],sol||[]);return s;}
function fin2(s,R,bg,sol,yl){if(bg.length)behind(s,bg,sol);return sky2(s,R,yl,sol);}
function Qf(ox,oy,sc,fx){return function(P){return M(P,ox,oy,sc,fx);};}
// open ground: horizon, sparse wavy rows below (one stroke), tufts, low hills
function plain2(s,R,bg,sol,gy,hh,noTufts){bg.push([[4,gy],[296,gy]]);var p=[],d=1;for(var y=gy+RR(R,5,7);y<195;y+=RR(R,6,8)){var w=wave(4,296,y,0.9,RR(R,30,60),R()*6);if(d<0)w.reverse();A(p,w);d=-d;}bg.push([[4,gy]].concat(p));
  if(!noTufts)bg.push(tufts(4,296,gy,RR(R,3,5),R));if(hh!==0)hills(bg,R,gy-2,hh||RR(R,14,24),RR(R,4,5));return fin2(s,R,bg,sol,gy-3);}
// fringe along the bottom edge of a shape: jagged hair hanging from y between x0 and x1 (one stroke)
function fringe(x0,x1,y,h,step,R){var p=[[x0,y]];for(var x=x0;x<x1;x+=step){p.push([x+step*0.5,y+h*RR(R,0.6,1.1)],[Math.min(x1,x+step),y+RR(R,-1,1)]);}return p;}
// curved horn: a tapering tube along a curve
function horn(s,sol,pts,w0,w1,g,a){var t=tube(curve(pts,8),function(u){return w0+(w1-w0)*u;});SOL(s,sol,t.P);if(g)H(s,t.P,g,a||0);return t.P;}
// cliff/rock face: big blob hatched with crack lines
function crag(s,sol,R,P,g){SOL(s,sol,P);H(s,P,g||2.6,RR(R,55,75));return P;}
// wooden dock planks seen from the side: deck band and posts going into water
function dock(s,sol,R,x0,x1,y,wy){var D=RP(x0,y,x1,y+5);FS(s,sol,D,0);s.push(zz(x0+3,x1-3,y,y+5,RR(R,5,7)));for(var x=x0+6;x<x1;x+=RR(R,26,34)){var P=RP(x-2.5,y+5,x+2.5,wy+6);FS(s,sol,P,1.3,90);}return D;}
// painter's layer, drawn front to back: outline and hatch hidden by everything already in sol, then P joins sol
function OP(P){return P.concat([P[0],P[1]]);}
function LY(s,sol,P,g,a){behind(s,[OP(P)],sol.slice());if(g)behind(s,hatch(P,g,a||0),sol.slice());sol.push(P);return P;}
// same for an open stroke (no solid)
function LS(s,sol,st){behind(s,[st],sol.slice());return st;}
// tapered limb tube through points, layered
function limb(s,sol,pts,w0,w1,g,a){var t=tube(curve(pts,6),function(u){return w0+(w1-w0)*u;});return LY(s,sol,t.P,g,a);}
// skip empty strokes in background lists
var _behind0=behind;behind=function(s,bg,holes){return _behind0(s,bg.filter(function(st){return st&&st.length>1;}),holes);};
var _clipIn0=clipIn;clipIn=function(s,bg,P,holes){return _clipIn0(s,bg.filter(function(st){return st&&st.length>1;}),P,holes);};


var MASTER=null;
// ---- batch 19 additions ----
// leg: tapered limb from the body down to the ground, with a hoof/foot line
function lg(s,sol,x,y0,gy,w,bend,g){var fx=x-bend*0.3;var P=limb(s,sol,[[x,y0],[x+bend,(y0+gy)/2],[fx,gy-1.5]],w,w*0.55,g||0,90);s.push([[fx-w*0.7,gy],[fx+w*0.9,gy]]);return P;}
// hatch only the part of an outline above y (back shading)
function topH(s,P,y,g,a){var Q=P.filter(function(p){return p[1]<=y;});if(Q.length>2)H(s,Q,g,a);return s;}
// round bush blob
function bush(s,sol,R,x,b,w,h,g){var P=scallop(x,b-h*0.5,w,h*0.5,RI(R,7,10),0.1);P.pop();P=P.filter(function(p){return p[1]<=b;});LY(s,sol,P,g||0,RR(R,30,60));return P;}


var MASTER=null;
// ---- batch 20 additions ----
// table still life with a varied wall (stripes, diagonal lattice or wide horizontal boards)
function wallT(s,R,ty,sol){var k=pick(R,['stripes','diag','planks']),t=[];tableS(t,R,ty,k==='planks'?'none':k);if(k==='planks')t.push(rows(4,296,RR(R,8,11),ty-5,RR(R,8.5,10.5)));behind(s,t,sol);return s;}
// sea up to a horizon at wy, sky above
function seaSky(s,R,bg,sol,wy){bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+4,195,RR(R,5.5,6.5),1.1)));return fin2(s,R,bg,sol,wy-1);}
// small shaded spots scattered inside outline P
function spots(s,P,R,n,r,gap){var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  if(gap)clipIn(s,[rows(x0-1,x1+1,y0+gap*0.5,y1,gap)],P);var c=0,tr=0,got=[];while(c<n&&tr<n*30){tr++;var x=RR(R,x0,x1),y=RR(R,y0,y1),rr=r*RR(R,0.7,1.25);if(gap)y=y0+gap*0.5+Math.round((y-y0-gap*0.5)/gap)*gap;
    if(!pip([x,y],P)||!pip([x+rr+1,y],P)||!pip([x-rr-1,y],P)||!pip([x,y+rr+1],P)||!pip([x,y-rr-1],P))continue;
    if(got.some(function(g){return Math.hypot(g[0]-x,g[1]-y)<g[2]+rr+2.5;}))continue;got.push([x,y,rr]);var E=EP(x,y,rr,rr*0.8);s.push(poly(E));H(s,E,0.9,0);c++;}return s;}
// flat beach: straight rows widening toward the viewer, a few pebbles
function sandFlat(bg,R,y){bg.push([[4,y],[296,y]]);var p=[],d=1,yy=y+3,g=2.5;while(yy<195){if(d>0)p.push([4,yy],[296,yy]);else p.push([296,yy],[4,yy]);d=-d;g*=1.28;yy+=g;}bg.push([[4,y]].concat(p));for(var i=0;i<RI(R,4,7);i++){var px=RR(R,10,290),py=RR(R,y+6,192);bg.push(EP(px,py,RR(R,1.5,3),RR(R,1,1.8)).concat([[px+1.5,py]]));}return bg;}
// underwater backdrop: wavy rows from the top down to the bed
function underwater(s,R,sol,bedY){var bg=[];seabed(bg,R,bedY,0);bg.push(waterS(R,4,296,8,bedY-6,RR(R,6.5,7.5),1));behind(s,bg,sol);return s;}

// ---- batch 20 chunk A: animals, vehicles, places ----

var MASTER=null,NOTES21="";
// ---- batch 21 additions ----
// wavy steam rising from (x,y), touching the cup rim
function steam(x,y,h,ph){var p=[];for(var i=0;i<=16;i++){var t=i/16;p.push([x+3*Math.sin(t*TAU*1.3+(ph||0)),y-t*h]);}return p;}
// mug with handle on side dir; returns body polygon
function mug(s,sol,x,y,w,h,g,dir){dir=dir||1;var B=[[x-w,y-h],[x+w,y-h],[x+w*0.9,y],[x-w*0.9,y]];var hd=arc(x+dir*w*1.05,y-h*0.5,w*0.45,h*0.3,-PI/2,PI/2).map(function(p){return [dir>0?p[0]:2*x-p[0],p[1]];});
  var top=EP(x,y-h,w,w*0.25);LY(s,sol,top,g||0,0);LY(s,sol,B,0);s.push(hd);return B;}
// cylinder seen slightly from above: top ellipse, sides, bottom arc
function cylS(s,sol,cx,b,rx,h,g,a){var ry=rx*0.3,top=EP(cx,b-h,rx,ry);LY(s,sol,top,0);var P=[[cx-rx,b-h]].concat(arc(cx,b,rx,ry,PI,0).reverse()).concat([[cx+rx,b-h]]);P=[[cx-rx,b-h],[cx-rx,b]].concat(arc(cx,b,rx,ry,PI,0)).concat([[cx+rx,b],[cx+rx,b-h]]);LY(s,sol,P,g||0,a||0);return P;}
// fluted side: vertical zigzag ribs between two y values across x0..x1
function flutes(x0,x1,y0,y1,step){return zz(x0,x1,y0,y1,step);}

var MASTER=null,NOTES22="";
// ---- batch 22 additions ----
function heartP(cx,cy,r){return heartLeaf(cx,cy,r,0);}
function diamondP(cx,cy,r){return [[cx,cy-r],[cx+r*0.7,cy],[cx,cy+r],[cx-r*0.7,cy]];}
function bil(Q,u,v){var a=lerp(Q[0],Q[1],u),b=lerp(Q[3],Q[2],u);return lerp(a,b,v);}
function serpLines(L){return serp(L);}


// ---- batch 24 ----
// ---- batch 24 chunk A: animals, birds, insects, sea life ----
function P1(Q,x,y){return Q([[x,y]])[0];}
function rowsBG(s,sol,R){behind(s,[rows(4,296,6,196,RR(R,7,8.5))],sol);return s;}
function bough(s,sol,R,pts,w0,w1,g){var t=tube(curve(pts,6),function(u){return w0+(w1-w0)*u;});LY(s,sol,t.P,0);clipIn(s,hatch(t.P,g||2.4,RR(R,-12,12)),t.P);return t.P;}
function spray(s,sol,R,p,n,dir){for(var i=0;i<n;i++){var a=-PI/2+dir*RR(R,0.2,1.4),L=RR(R,12,18),b=[p[0]+RR(R,-4,4),p[1]+RR(R,-3,3)];leafB(s,sol,b,[b[0]+L*Math.cos(a)*dir,b[1]+L*Math.sin(a)],RR(R,3.6,4.6));}}
function leafB(s,sol,p0,p1,w){var L=lens(p0,p1,w);LY(s,sol,L,0);s.push([p0,p1]);return L;}
function wingV(s,sol,P,root,n,g){LY(s,sol,P,0);var c=[0,0];P.forEach(function(p){c[0]+=p[0];c[1]+=p[1];});var v=[],d=1;for(var i=0;i<n;i++){var q=P[Math.floor(i*P.length/n)];if(d>0)v.push(root,q);else v.push(q,root);d=-d;}clipIn(s,[v],P);return P;}

function limbP(pts,w){return tube(curve(pts,5),function(u){return w*(1-u*0.3);}).P;}
function plateS(s,sol,cx,y,w){var P=EP(cx,y,w,w*0.16);LY(s,sol,P,0);s.push(EP(cx,y-0.5,w*0.72,w*0.1).concat([[cx+w*0.72,y-0.5]]));return P;}


// ---- batch 25 additions ----
// generic quadruped in profile, layered front to back. o: cx, gy, L (body length), H (body height), leg, f (facing), nl (neck length), nu (neck angle), hl, hh (head size), lw (leg width), g (hatch gap), ear
function Q4(s,sol,R,o){var f=o.f,cx=o.cx,by=o.gy-o.leg-o.H*0.5,top=by-o.H*0.5,bot=by+o.H*0.5,lw=o.lw||3,g=o.g||2.2;
  var nb=[cx+f*o.L*0.4,top+o.H*0.3],hd=[nb[0]+f*o.nl*Math.cos(o.nu),nb[1]-o.nl*Math.sin(o.nu)],hl=o.hl,hh=o.hh;
  var ex=hd[0]+f*hl*0.25,ey=hd[1]-hh*0.15;LY(s,sol,EP(ex,ey,1.6,1.6),0.6,0);
  var ear=[[hd[0]-f*hl*0.15,hd[1]-hh*0.35],[hd[0]-f*hl*(0.25+(o.ear||0.2)),hd[1]-hh*(0.6+(o.ear||0.2)*2)],[hd[0]+f*hl*0.05,hd[1]-hh*0.45]];LY(s,sol,ear,0);
  var head=blob([[hd[0]-f*hl*0.25,hd[1]-hh*0.45],[hd[0]+f*hl*0.35,hd[1]-hh*0.45],[hd[0]+f*hl*0.95,hd[1]+hh*0.05],[hd[0]+f*hl,hd[1]+hh*0.4],[hd[0]+f*hl*0.3,hd[1]+hh*0.55],[hd[0]-f*hl*0.3,hd[1]+hh*0.3]],5);LY(s,sol,head,0);
  var neck=limb(s,sol,[[nb[0]-f*4,nb[1]+o.H*0.25],lerp(nb,hd,0.5),[hd[0]-f*2,hd[1]+2]],o.H*0.42,hh*0.42,g,f*60);
  var legs=o.legs||[0.36,-0.34];lg(s,sol,cx+f*o.L*legs[0],by+o.H*0.15,o.gy,lw,f*2,g);lg(s,sol,cx+f*o.L*legs[1],by+o.H*0.1,o.gy,lw*1.2,-f*3,g);
  var body=blob([[cx-f*o.L*0.5,by-o.H*0.1],[cx-f*o.L*0.35,top],[cx+f*o.L*0.1,top+o.H*0.05],[cx+f*o.L*0.45,top+o.H*0.08],[cx+f*o.L*0.52,by+o.H*0.2],[cx+f*o.L*0.3,bot],[cx-f*o.L*0.1,bot-o.H*0.08],[cx-f*o.L*0.45,bot]],6);
  LY(s,sol,body,o.bodyG==null?0:o.bodyG,o.bodyA||f*70);
  lg(s,sol,cx+f*(o.L*legs[0]-6),by+o.H*0.15,o.gy-2,lw*0.9,-f*2,1.4);lg(s,sol,cx+f*(o.L*legs[1]-6),by+o.H*0.1,o.gy-2,lw,f*3,1.4);
  return {hd:hd,hl:hl,hh:hh,body:body,head:head,top:top,bot:bot,by:by,tail:[cx-f*o.L*0.48,by-o.H*0.1],eye:[ex,ey]};}
// corkscrew horn from p0 to p1 with n twists (one closed stroke)
function screwHorn(p0,p1,w,n){var L=[],Rr=[],dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,m=40;for(var i=0;i<=m;i++){var t=i/m,c=lerp(p0,p1,t),ww=w*(1-t*0.85),o=Math.sin(t*n*TAU)*ww*0.8;L.push([c[0]+nx*(o+ww),c[1]+ny*(o+ww)]);Rr.push([c[0]+nx*(o-ww),c[1]+ny*(o-ww)]);}return L.concat(Rr.reverse());}
// bands across a tube polygon from tube(): returns strokes joining L[i] to R[i]
function bands(t,every){var out=[];for(var i=every;i<t.L.length-1;i+=every)out.push([t.L[i],t.R[i]]);return out;}
// dunes backdrop: two hatched ridges and sand ripples
function dunesBG(s,R,bg,sol,gy){bg.push([[4,gy],[296,gy]]);sand(bg,R,gy+5,RR(R,5,6.5));hills(bg,R,gy-2,RR(R,26,40),RR(R,3,3.8),[],RR(R,25,40));hills(bg,R,gy-24,RR(R,16,26),0);return fin(s,R,bg,sol,gy-3);}
function birdBody(s,sol,R,o){var f=o.f,c=o.c,rx=o.rx,ry=o.ry,a=o.a||0;var P=rot(EP(c[0],c[1],rx,ry),c[0],c[1],a*f);return P;}
// ---- batch 26 additions ----

// reed stems with a few blades and seed heads, one stroke per stem (background)
function reedBed(bg,R,x0,x1,gy,hmin,hmax,n){for(var i=0;i<n;i++){var x=RR(R,x0,x1),h=RR(R,hmin,hmax),lean=RR(R,-8,8),st=quad([x,gy],[x+lean*0.3,gy-h*0.5],[x+lean,gy-h],10);
  if(R()<0.5){var t=st[st.length-1];st=st.concat(lens(t,[t[0]+lean*0.1,t[1]-RR(R,8,12)],1.6),[t]);}bg.push(st);
  if(R()<0.6){var b=st[Math.floor(st.length*RR(R,0.2,0.5))],d=sgn(R);bg.push(quad(b,[b[0]+d*10,b[1]-12],[b[0]+d*RR(R,14,20),b[1]-RR(R,2,10)],8));}}return bg;}
// bird head: circle with eye, bill polygon pointing angle a, returns head polygon
function bHead(s,sol,c,r,a,bl,bw){var tip=[c[0]+Math.cos(a)*(r+bl),c[1]+Math.sin(a)*(r+bl)],n=[-Math.sin(a),Math.cos(a)];
  var bill=[[c[0]+Math.cos(a)*r*0.6+n[0]*bw,c[1]+Math.sin(a)*r*0.6+n[1]*bw],tip,[c[0]+Math.cos(a)*r*0.6-n[0]*bw,c[1]+Math.sin(a)*r*0.6-n[1]*bw]];LY(s,sol,bill,0);s.push([lerp(bill[0],bill[2],0.5),tip]);
  eye(s,c[0]+Math.cos(a)*r*0.25-n[0]*r*0.1*0,c[1]-r*0.25,Math.max(1,r*0.22));var P=EP(c[0],c[1],r,r);LY(s,sol,P,0);return P;}


// ---- batch 27 additions ----
var MASTER=null,NOTES27="";
// small helper: a jointed insect leg from a body point, knee out, foot down
function bugLeg(s,sol,p,dx,dy,k){var kn=[p[0]+dx*0.55,p[1]+dy*0.2-k],ft=[p[0]+dx,p[1]+dy];limb(s,sol,[p,kn,ft],1.3,0.8,0,0);return ft;}
// feathery frond along a curve: central rachis plus barbs on both sides, one stroke
function plume(pts,w,step){var c=curve(pts,6),p=[],n=c.length;for(var i=0;i<n;i+=step){var a=c[Math.max(0,i-1)],b=c[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l,t=i/(n-1),ww=w*(1-t*0.6);
  p.push(c[i],[c[i][0]+nx*ww+dx/l*ww*0.5,c[i][1]+ny*ww+dy/l*ww*0.5],c[i],[c[i][0]-nx*ww+dx/l*ww*0.5,c[i][1]-ny*ww+dy/l*ww*0.5],c[i]);}p.push(c[n-1]);return p;}



// ---- batch 28 ----
// ---- batch 28 helpers ----
// headpos for Q4 options (same maths as Q4)
function q4hd(o){var by=o.gy-o.leg-o.H*0.5,top=by-o.H*0.5,nb=[o.cx+o.f*o.L*0.4,top+o.H*0.3];return [nb[0]+o.f*o.nl*Math.cos(o.nu),nb[1]-o.nl*Math.sin(o.nu)];}
// barred hatch inside P: short zigzag bands (camouflage)
function bars(s,P,R,gap,ang){var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  var st=[],d=1;for(var y=y0+gap;y<y1;y+=gap){var w=[];for(var x=x0;x<=x1;x+=3)w.push([x,y+(((x-x0)/3)%2?1.4:-1.4)]);if(d<0)w.reverse();A(st,w);d=-d;}clipIn(s,[rotateAbout(st,(x0+x1)/2,(y0+y1)/2,(ang||0)*PI/180)],P);return s;}

// ---- batch 29 ----

// ---- batch 29 chunk A: animals, birds, sea life, insects ----
// small round-bodied bird standing at foot point (x,b), facing f; returns body polygon
function birdS(s,sol,R,x,b,sz,f,o){o=o||{};var by=b-sz*1.2,hc=[x+f*sz*0.95,by-sz*0.75];
  bHead(s,sol,hc,sz*0.48,f>0?(o.bill||0.15):PI-(o.bill||0.15),sz*(o.bl||0.45),sz*0.16);
  var body=blob([[x+f*sz*1.1,by-sz*0.4],[x+f*sz*0.4,by-sz*0.75],[x-f*sz*0.6,by-sz*0.55],[x-f*sz*1.6,by-sz*0.9],[x-f*sz*1.5,by-sz*0.45],[x-f*sz*0.8,by+sz*0.4],[x+f*sz*0.5,by+sz*0.55]],5);
  LY(s,sol,body,0);var wing=blob([[x+f*sz*0.5,by-sz*0.35],[x-f*sz*0.3,by-sz*0.55],[x-f*sz*1.3,by-sz*0.5],[x-f*sz*0.6,by+sz*0.15],[x+f*sz*0.3,by+sz*0.1]],4);
  s.push(poly(wing));H(s,wing,o.wg||sz*0.2,f*35);s.push(arc(x-f*sz*0.4,by,sz*0.55,sz*0.2,0,PI));
  s.push([[x+f*sz*0.1,by+sz*0.5],[x+f*sz*0.2,b],[x+f*sz*0.6,b]]);s.push([[x-f*sz*0.3,by+sz*0.45],[x-f*sz*0.3,b],[x+f*sz*0.05,b]]);return body;}



// ---- batch 30 ----
// ---- batch 30 helpers ----
// squash a stroke vertically about cy (k<1 flattens), for ellipses seen edge-on
function flatY(st,cy,k){return st.map(function(p){return [p[0],cy+(p[1]-cy)*k];});}
// tapered vertical body of revolution: half-widths w[i] at heights y[i] (top to bottom), returns closed polygon points
function lathe(cx,ys,ws){var L=[],Rr=[];for(var i=0;i<ys.length;i++){L.push([cx-ws[i],ys[i]]);Rr.push([cx+ws[i],ys[i]]);}return Rr.concat(L.reverse());}
// simple standing person seen from the side or front: returns body polygon; h = height, b = feet y
function figure(s,sol,x,b,h,f,arm){var hr=h*0.09,hc=[x,b-h+hr];LY(s,sol,EP(hc[0],hc[1],hr,hr),0);
  var tor=[[x-h*0.11,b-h*0.82],[x+h*0.11,b-h*0.82],[x+h*0.1,b-h*0.45],[x-h*0.1,b-h*0.45]];
  if(arm!=null)limb(s,sol,[[x+f*h*0.08,b-h*0.78],[x+f*h*0.2,b-h*0.66],[x+f*h*0.26,b-h*(0.62+arm)]],h*0.035,h*0.03,0,0);
  LY(s,sol,tor,h*0.04,f*60);limb(s,sol,[[x-h*0.05,b-h*0.46],[x-h*0.07,b-h*0.22],[x-h*0.08,b-1]],h*0.045,h*0.035,0,0);limb(s,sol,[[x+h*0.05,b-h*0.46],[x+h*0.06,b-h*0.22],[x+h*0.08,b-1]],h*0.045,h*0.035,0,0);
  limb(s,sol,[[x-f*h*0.08,b-h*0.78],[x-f*h*0.14,b-h*0.62],[x-f*h*0.13,b-h*0.48]],h*0.035,h*0.03,0,0);return tor;}

// ---- batch 31 ----
// ---- batch 31 helpers ----
// bell shape (handbell / cowbell): mouth at b, top at b-h, half-widths w0 (top) w1 (mouth)
function bellP(cx,b,h,w0,w1,flare){flare=flare||3;return [[cx-w0,b-h]].concat(quad([cx-w0,b-h],[cx-w0-1,b-h*0.4],[cx-w1-flare,b],10).slice(1)).concat([[cx+w1+flare,b]]).concat(quad([cx+w1+flare,b],[cx+w0+1,b-h*0.4],[cx+w0,b-h],10).slice(1));}
// round sleigh bell with slot
function jingle(s,sol,cx,cy,r){var P=EP(cx,cy,r,r);LY(s,sol,P,0);s.push([[cx-r*0.7,cy+r*0.15],[cx+r*0.7,cy+r*0.15]]);s.push(EP(cx-r*0.35,cy-r*0.35,r*0.2,r*0.2).concat([[cx-r*0.15,cy-r*0.35]]));shadeE(s,cx,cy,r,r,0.9,0,1,0.2);return P;}
// a framed picture/sign on the wall (filled with rows)
function frameW(s,sol,x0,y0,x1,y1){var P=RP(x0,y0,x1,y1);LY(s,sol,P,0);s.push(rect(x0+3,y0+3,x1-3,y1-3));s.push(rows(x0+5,x1-5,y0+6,y1-5,3));return P;}

// ---- batch 31 chunk B helper ----
function billow(P,k,amp){var c=[0,0];P.forEach(function(p){c[0]+=p[0]/P.length;c[1]+=p[1]/P.length;});var out=[];for(var i=0;i<P.length;i+=k){var a=P[i],b=P[Math.min(P.length-1,i+k)],m=lerp(a,b,0.5),dx=m[0]-c[0],dy=m[1]-c[1],l=Math.hypot(dx,dy)||1;A(out,quad(a,[m[0]+dx/l*amp*2,m[1]+dy/l*amp*2],b,6).slice(out.length?1:0));}return out;}
// ---- batch 32 ----



// ---- batch 32 helpers ----
// holly sprig: two spiky leaves and a berry cluster at p, angle a
function hollyS(s,sol,R,p,a,sz){for(var k=-1;k<=1;k+=2){var an=a+k*0.55,tip=[p[0]+Math.cos(an)*sz,p[1]+Math.sin(an)*sz],L=lens(p,tip,sz*0.28),sp=[];for(var i=0;i<L.length;i+=3){var q=L[i],c=lerp(p,tip,0.5);sp.push([q[0]+(q[0]-c[0])*0.12,q[1]+(q[1]-c[1])*0.12],L[Math.min(L.length-1,i+1)],L[Math.min(L.length-1,i+2)]);}
  LY(s,sol,sp,0);s.push([p,tip]);}for(var b=0;b<3;b++){var bx=p[0]+(b-1)*sz*0.16,by=p[1]-sz*0.08+(b%2)*sz*0.1;LY(s,sol,EP(bx,by,sz*0.1,sz*0.1),sz*0.05,0);}return s;}
// a lump pile (coal, nuts, potatoes): n rounded lumps on base y between x0 and x1
function lumps(s,sol,R,x0,x1,y,n,r,g){for(var i=0;i<n;i++){var t=(i+0.5)/n,x=x0+(x1-x0)*t+RR(R,-2,2),h=Math.sin(t*PI),cy=y-r*0.8-h*r*RR(R,0.6,1.4);var P=blob([[x-r,cy],[x-r*0.3,cy-r*0.8],[x+r*0.6,cy-r*0.7],[x+r,cy+r*0.1],[x+r*0.2,cy+r*0.8],[x-r*0.7,cy+r*0.6]],3);LY(s,sol,P,g||0,RR(R,20,70));}return s;}
// husk-wrapped tamale standing: bottom b, centre x, width w, height h
function tamale(s,sol,x,b,w,h,lean){var P=[[x-w,b],[x-w*0.9,b-h*0.7],[x-w*0.3,b-h],[x+w*0.3,b-h],[x+w*0.9,b-h*0.7],[x+w,b]];P=rot(P,x,b,lean||0);LY(s,sol,P,0);
  var v=rot([[x-w*0.5,b],[x-w*0.3,b-h*0.85],[x,b-h*0.95],[x+w*0.4,b-h*0.8],[x+w*0.55,b]],x,b,lean||0);s.push(v);return P;}


// ---- batch 33 ----
// ---- batch 33 helpers ----
// leaf as a lens with a midrib, layered (midrib hidden by what is in front)
function lf(s,sol,p0,p1,w,g,a){var L=lens(p0,p1,w);behind(s,[[p0,p1]],sol.slice());LY(s,sol,L,g||0,a||0);return L;}
// pinnate leaf in one stroke: leaflet loops on both sides of a rachis from p0 to p1
function pinn(p0,p1,n,L,w){var p=[p0],dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l,nx=-uy,ny=ux;
  for(var i=1;i<=n;i++){var c=lerp(p0,p1,i/(n+0.6));[1,-1].forEach(function(sd){var t=[c[0]+(nx*sd*0.85+ux*0.5)*L,c[1]+(ny*sd*0.85+uy*0.5)*L];A(p,lens(c,t,w||L*0.28));});}
  A(p,lens(p1,[p1[0]+ux*L,p1[1]+uy*L],w||L*0.28));return p;}
// details hidden by objects already in front, then the layered object itself
function DL(s,sol,P,det,g,a){var o=sol.slice();behind(s,det,o);return LY(s,sol,P,g,a);}
// a fish body seen from the side: nose at n, tail root at t, depth d, belly bias; returns {P,top,bot}
function fishP(n,t,d,hump){hump=hump||0.5;var dx=t[0]-n[0],dy=t[1]-n[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=uy,ny=-ux,top=[],bot=[];
  for(var i=0;i<=24;i++){var u=i/24,w=d*Math.pow(Math.sin(Math.min(1,u*1.15)*PI*0.5+(u>0.5?0:0)),0.8)*(1-u*0.55),c=[n[0]+ux*L*u,n[1]+uy*L*u];
    top.push([c[0]+nx*w*(0.5+hump*0.5),c[1]+ny*w*(0.5+hump*0.5)]);bot.push([c[0]-nx*w*(1.5-hump)*0.66,c[1]-ny*w*(1.5-hump)*0.66]);}
  return {P:top.concat(bot.slice().reverse()),top:top,bot:bot};}
// forked tail fin at tail root t pointing away along (ux,uy), size z
function tailF(t,ux,uy,z){var nx=-uy,ny=ux;return [[t[0]+nx*z*0.25,t[1]+ny*z*0.25],[t[0]+ux*z+nx*z*0.75,t[1]+uy*z+ny*z*0.75],[t[0]+ux*z*0.6,t[1]+uy*z*0.6],[t[0]+ux*z-nx*z*0.75,t[1]+uy*z-ny*z*0.75],[t[0]-nx*z*0.25,t[1]-ny*z*0.25]];}
// fan of rays inside a fin polygon from its root point
function rays(P,root,n){var p=[],d=1;for(var i=1;i<n;i++){var q=P[Math.floor(i*(P.length-1)/n)];p.push(root,q);}p.push(root);return p;}
// reed or rush stem with a head, one stroke
function rush(x,b,h,lean){var top=[x+lean,b-h];return [[x,b]].concat(quad([x,b],[x+lean*0.3,b-h*0.5],top,8).slice(1)).concat(lens(top,[top[0]+lean*0.08,top[1]-10],1.8));}
// bottle / vase body of revolution standing at b
function vaseP(cx,b,prof){var L=[],Rr=[];prof.forEach(function(q){L.push([cx-q[1],b-q[0]]);Rr.push([cx+q[1],b-q[0]]);});return L.concat(Rr.reverse());}
// wheel with n spokes and a hub, layered
function wheelL(s,sol,cx,cy,r,n,g){var o=sol.slice(),sp=[];for(var i=0;i<n;i++){var a=i*TAU/n;sp.push([[cx+Math.cos(a)*r*0.2,cy+Math.sin(a)*r*0.2],[cx+Math.cos(a)*r*0.86,cy+Math.sin(a)*r*0.86]]);}
  sp.push(poly(EP(cx,cy,r*0.86,r*0.86)));sp.push(poly(EP(cx,cy,r*0.2,r*0.2)));behind(s,sp,o);var P=EP(cx,cy,r,r);LY(s,sol,P,0);return P;}

SUBJ.length=0;MASTER=null;
// ---- batch 35 ----
// ---- batch 35 helpers ----
// sky above a ground line at gy, ground hatched below
function outdoorG(s,R,sol,gy,bg){bg=bg||[];gnd(bg,R,gy);return fin(s,R,bg,sol,gy);}
// sea below wy, sky above
function seaG(s,R,sol,wy,bg){return seaSky(s,R,bg||[],sol,wy);}
// lattice of diagonal laths inside P (one stroke per direction)
function lattice(s,P,g){var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  var a=[],b=[],d=1;for(var x=x0-(y1-y0);x<x1;x+=g){var l=[[x,y1],[x+(y1-y0),y0]],m=[[x+(y1-y0),y1],[x,y0]];if(d<0){l.reverse();m.reverse();}A(a,l);A(b,m);d=-d;}clipIn(s,[a,b],P);return s;}
// coil of rope seen from above-ish: concentric loops as one spiral plus lay ticks
function coilS(cx,cy,r0,r1,k,turns){var p=[],n=Math.ceil(turns*70);for(var i=0;i<=n;i++){var t=i/n,a=t*turns*TAU,r=r0+(r1-r0)*t;p.push([cx+r*Math.cos(a),cy+r*k*Math.sin(a)]);}return p;}
// ---- batch 36 ----

// ---- batch 36 helpers ----
// let clipIn take a list of hatch() results as well as plain strokes
var _clipIn36=clipIn;clipIn=function(s,bg,P,holes){var out=[];bg.forEach(function(st){if(st&&st.length&&Array.isArray(st[0])&&Array.isArray(st[0][0]))A(out,st);else out.push(st);});return _clipIn36(s,out,P,holes);};
// sail of a windmill: frame along direction a from hub, inner r0..r1, width w on side n; lattice bars as one stroke
function millSail(s,sol,hub,a,r0,r1,w){var d=[Math.cos(a),Math.sin(a)],n=[-d[1],d[0]];function P(r,k){return [hub[0]+d[0]*r+n[0]*w*k,hub[1]+d[1]*r+n[1]*w*k];}
  var F=[P(r0,0),P(r1,0),P(r1,1),P(r0,1)],bars=[],dd=1;for(var r=r0+4;r<r1;r+=4.2){if(dd>0)bars.push(P(r,0),P(r,1));else bars.push(P(r,1),P(r,0));dd=-dd;}
  var o=sol.slice();behind(s,[bars,[P(r0,0.5),P(r1,0.5)]],o);LY(s,sol,F,0);return F;}
// a quad by its four corners, hatched
function QD(s,sol,a,b,c,d,g,ang){return LY(s,sol,[a,b,c,d],g||0,ang||0);}
// perspective point on a receding wall: t along (0 near, 1 far), u up the wall (0 base, 1 top)
function PW(n0,n1,f0,f1,t,u){var b=lerp(n0,f0,t),tp=lerp(n1,f1,t);return lerp(b,tp,u);}
// stook of sheaves: a tent of stalks as one zigzag stroke plus outline
function stook(s,sol,x,b,w,h,R){var top=[x+RR(R,-1,1)*w*0.1,b-h],P=[[x-w,b],[x-w*0.55,b-h*0.55],top,[x+w*0.55,b-h*0.55],[x+w,b]];LY(s,sol,P,0);
  var z=[],d=1,n=Math.max(5,Math.round(w/1.6));for(var i=0;i<=n;i++){var bx=x-w+2*w*i/n,tx=top[0]+(bx-x)*0.18;if(d>0)z.push([bx,b],[tx,b-h*0.85]);else z.push([tx,b-h*0.85],[bx,b]);d=-d;}clipIn(s,[z],P);
  s.push([[x-w*0.5,b-h*0.42],[x+w*0.5,b-h*0.42]]);s.push(fringe(x-w*0.45,x+w*0.45,b-h*0.42,h*0.1,1.6,R));return P;}
// lattice girder between two points (two rails and a zigzag web), width w
function girder(s,sol,a,b,w,step){var dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),nx=-dy/L*w/2,ny=dx/L*w/2;var P=[[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]];
  var z=[],n=Math.max(2,Math.round(L/(step||w*1.2)));for(var i=0;i<=n;i++){var t=i/n,k=i%2?1:-1;z.push([a[0]+dx*t+nx*k,a[1]+dy*t+ny*k]);}var o=sol.slice();behind(s,[z],o);LY(s,sol,P,0);return P;}

// ---- batch 37 ----

// ---- batch 37 helpers ----
SUBJ.length=0;MASTER=null;var NOTES37="";
// cotton reel standing on base b: flanges, top ellipse with hole, wound thread
function reel37(s,sol,R,x,b,w,h){var top=EP(x,b-h,w+4,2.6);LY(s,sol,top,0);s.push(EP(x,b-h,2,1.1).concat([[x+2,b-h]]));
  LY(s,sol,RP(x-w-4,b-h,x+w+4,b-h+4),1.4,90);LY(s,sol,RP(x-w-4,b-4,x+w+4,b),1.4,90);var body=RP(x-w,b-h+4,x+w,b-4);
  clipIn(s,[hatch(body,RR(R,1.2,1.6),RR(R,-10,10))],body,sol.slice());LY(s,sol,body,0);return body;}
// teacup on its saucer, base b, half-width w, handle side dir
function cup37(s,sol,x,b,w,dir){var sc=EP(x,b-1.5,w*1.6,3.2);var bowl=[[x-w,b-w*1.05]].concat(quad([x-w,b-w*1.05],[x-w*0.95,b-2],[x,b-2],10).slice(1)).concat(quad([x,b-2],[x+w*0.95,b-2],[x+w,b-w*1.05],10).slice(1));
  var hd=arc(x+dir*w*1.02,b-w*0.62,w*0.36,w*0.3,-PI/2,PI/2).map(function(p){return [dir>0?p[0]:2*x-p[0],p[1]];});
  LY(s,sol,EP(x,b-w*1.05,w,w*0.22),0);LS(s,sol,hd);LY(s,sol,bowl,0);clipIn(s,[hatch(bowl,1.6,dir*70)],RP(x+dir*w*0.3-w*0.4,b-w*1.1,x+dir*w,b),sol.slice());LY(s,sol,sc,0);return bowl;}
// straight-sided tumbler glass, base b
function glass37(s,sol,R,x,b,w,h,fill){var P=[[x-w,b-h],[x+w,b-h],[x+w*0.86,b],[x-w*0.86,b]];LY(s,sol,EP(x,b-h,w,w*0.22),0);
  if(fill){var y=b-h*fill,L=[[x-w*0.98,y],[x+w*0.98,y],[x+w*0.86,b],[x-w*0.86,b]];clipIn(s,[zz(x-w,x+w,y,b,1.6)],L,sol.slice());s.push([[x-w*0.98,y],[x+w*0.98,y]]);}
  s.push([[x-w*0.6,b-h+3],[x-w*0.55,b-4]]);LY(s,sol,P,0);return P;}
// small parrot (lovebird) perched with feet on (x,b), facing f
function parrot37(s,sol,R,x,b,sz,f){var hc=[x+f*sz*0.35,b-sz*2.05],hr=sz*0.62;
  var beak=[[hc[0]+f*hr*0.7,hc[1]-hr*0.25],[hc[0]+f*(hr+sz*0.55),hc[1]+sz*0.05],[hc[0]+f*hr*0.85,hc[1]+hr*0.55]];LY(s,sol,beak,0);s.push([[hc[0]+f*hr*0.85,hc[1]+sz*0.12],[hc[0]+f*(hr+sz*0.4),hc[1]+sz*0.08]]);
  LY(s,sol,EP(hc[0]+f*hr*0.25,hc[1]-hr*0.15,hr*0.26,hr*0.26),0);s.push(EP(hc[0]+f*hr*0.25,hc[1]-hr*0.15,hr*0.1,hr*0.1).concat([[hc[0]+f*hr*0.25+hr*0.1,hc[1]-hr*0.15]]));
  var head=EP(hc[0],hc[1],hr,hr*0.92);clipIn(s,[hatch(head,1.5,f*40)],RP(hc[0]-hr,hc[1]+hr*0.1,hc[0]+hr,hc[1]+hr),sol.slice());LY(s,sol,head,0);
  var wing=blob([[x+f*sz*0.2,b-sz*1.7],[x-f*sz*0.6,b-sz*1.4],[x-f*sz*1.1,b-sz*0.4],[x-f*sz*0.3,b-sz*0.5],[x+f*sz*0.3,b-sz*1.0]],5);
  clipIn(s,[scallopRows(x-sz*1.3,x+sz*0.5,b-sz*1.7,b-sz*0.4,sz*0.32,sz*0.24)],wing,sol.slice());LY(s,sol,wing,0);
  var tail=[[x-f*sz*0.6,b-sz*0.5],[x-f*sz*1.5,b+sz*0.5],[x-f*sz*1.1,b+sz*0.6],[x-f*sz*0.2,b-sz*0.3]];LY(s,sol,tail,1.2,f*40);
  var body=blob([[x+f*sz*0.6,b-sz*1.9],[x+f*sz*0.8,b-sz*1.0],[x+f*sz*0.3,b-sz*0.15],[x-f*sz*0.5,b-sz*0.3],[x-f*sz*0.7,b-sz*1.4],[x,b-sz*2.1]],5);
  clipIn(s,[hatch(body,2.2,f*-20)],body,sol.slice());LY(s,sol,body,0);
  s.push([[x,b-sz*0.2],[x-f*sz*0.1,b],[x+f*sz*0.3,b]]);s.push([[x+f*sz*0.35,b-sz*0.2],[x+f*sz*0.35,b],[x+f*sz*0.6,b]]);return body;}
// radial tick ring on an arc (one stroke): centre c, radius r, ticks inward of length L (every 3rd longer)
function ticks37(c,r,a0,a1,n,L){var p=[];for(var i=0;i<=n;i++){var a=a0+(a1-a0)*i/n,l=i%3?L:L*1.8,o=[c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)];p.push(o,[c[0]+(r-l)*Math.cos(a),c[1]+(r-l)*Math.sin(a)],o);}return p;}
// hanging rope of zigzag fur under a line: hair fringe from (x0..x1) at y, length L
function hair37(x0,x1,y,L,step,R){var p=[[x0,y]];for(var x=x0;x<x1;x+=step){p.push([x+step*0.3,y+L*RR(R,0.7,1.1)],[x+step,y+RR(R,-1,1)]);}return p;}


// ---- batch 38 ----
SUBJ.length=0;MASTER=null;var NOTES38="";
// ---- batch 38 helpers ----
// shade the part of P between x=xa..xb (or y=ya..yb) with hatch, hidden by what is already in front
function shX(s,sol,P,xa,xb,g,a){clipIn(s,[hatch(RP(Math.min(xa,xb),2,Math.max(xa,xb),198),g,a||0)],P,sol.slice());}
function shY(s,sol,P,ya,yb,g,a){clipIn(s,[hatch(RP(2,Math.min(ya,yb),298,Math.max(ya,yb)),g,a||0)],P,sol.slice());}
// round fruit layered: shade crescent on side, navel tick, outline
function fr38(s,sol,cx,cy,r,g,side){var P=EP(cx,cy,r,r*0.94);clipIn(s,[hatch(EP(cx+side*r*0.55,cy+r*0.15,r*0.75,r),g||1.4,side*60)],P,sol.slice());
  behind(s,[[[cx-r*0.2,cy-r*0.6],[cx-r*0.1,cy-r*0.72],[cx+r*0.05,cy-r*0.62]]],sol.slice());LY(s,sol,P,0);return P;}
// knitted texture: rows of small V's (one stroke) clipped into P
function knit(s,sol,P,x0,x1,y0,y1,w,h){var p=[],d=1;for(var y=y0;y<=y1;y+=h){var r=[];for(var x=x0;x<=x1;x+=w)r.push([x,y],[x+w/2,y+h*0.8]);if(d<0)r.reverse();A(p,r);d=-d;}clipIn(s,[p],P,sol.slice());}
// stripe a tube polygon P with diagonal bands
function stripes(s,sol,P,g,a){clipIn(s,[hatch(P,g,a)],P,sol.slice());}


// ---- batch 39 ----
SUBJ.length=0;MASTER=null;var NOTES39="";
// ---- batch 39 helpers ----
// screw thread zigzag (one stroke) down a column
function thread39(cx,y0,y1,w,step){var p=[],d=1;for(var y=y0;y<=y1;y+=step){p.push([cx+d*w,y]);d=-d;}return p;}
// wicker weave clipped into P: rows plus offset verticals in one serpentine each
function wicker39(s,sol,P,x0,x1,y0,y1,rh,cw){var r=rows(x0,x1,y0,y1,rh),v=[],d=1,row=0;for(var y=y0;y<y1;y+=rh){var xs=[];for(var x=x0+(row%2)*cw/2;x<=x1;x+=cw)xs.push(x);if(d<0)xs.reverse();xs.forEach(function(x){v.push([x,y],[x,Math.min(y1,y+rh)],[x,y]);});d=-d;row++;}
  clipIn(s,[r,v],P,sol.slice());}
// simple book spine: rect with two bands
function book39(s,sol,R,x,b,w,h,lean){var P=RP(x,b-h,x+w,b);if(lean)P=rot(P,x+(lean>0?w:0),b,lean);LY(s,sol,P,0);
  var c=sol.slice(0,-1);var y1=b-h*RR(R,0.12,0.2),y2=b-h*RR(R,0.75,0.85);behind(s,[rot([[x,y1],[x+w,y1]],x+(lean>0?w:0),b,lean||0),rot([[x,y2],[x+w,y2]],x+(lean>0?w:0),b,lean||0)],c);
  if(R()<0.5)clipIn(s,[hatch(P,RR(R,1.4,2),RR(R,-60,60))],P,c);return P;}
// small round pin head on a pin (line + tiny loop)
function pin39(s,p,a,L){var q=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L];s.push([p,q].concat(circle(q[0],q[1],1.5)));return s;}

// ---- batch 39 chunk A: home, kitchen and tools ----


// ---- batch 40 ----
SUBJ.length=0;MASTER=null;var NOTES40="";
// ---- batch 40 helpers ----
// accept nested stroke lists (e.g. [hatch(P)]) in behind/clipIn: flatten to a plain list of strokes
function flat40(bg){var o=[];(function rec(x){if(!x||!x.length)return;if(typeof x[0][0]==='number')o.push(x);else for(var i=0;i<x.length;i++)rec(x[i]);})(bg);return o;}
var beh0=behind,clip0=clipIn;behind=function(s,bg,h){return beh0(s,flat40(bg),h||[]);};clipIn=function(s,bg,P,h){return clip0(s,flat40(bg),P,h);};
// dry-stone wall from x0..x1 between top y0 and bottom y1, stones layered as blobs (returns wall outline)
function stoneWall40(s,sol,R,x0,x1,y0,y1,g){var rh=(y1-y0)/RI(R,3,4),y=y0,row=0;
  while(y<y1-1){var x=x0-(row%2)*RR(R,4,10);while(x<x1){var w=RR(R,14,24),cx=x+w/2,cy=y+rh/2,rx=w/2,ry=rh/2;
      var P=blob([[cx-rx,cy],[cx-rx*0.6,cy-ry],[cx+rx*0.5,cy-ry*0.95],[cx+rx,cy-ry*0.1],[cx+rx*0.6,cy+ry],[cx-rx*0.5,cy+ry*0.95]],3);
      P=P.map(function(p){return [Math.max(x0,Math.min(x1,p[0])),p[1]];});LY(s,sol,P,R()<0.45?(g||1.6):0,RR(R,20,70));x+=w;}
    y+=rh;row++;}
  var W=RP(x0,y0-rh*0.4,x1,y1);sol.push(W);return W;}
// fish fin rays in one stroke: from root to each point of edge
function finR(s,sol,P,root,n){LY(s,sol,P,0);clipIn(s,[rays(P,root,n)],P,sol.slice(0,-1));return P;}
// long flowing fin: blob through points, with rays
function flowFin(s,sol,pts,root,n){var P=blob(pts,5);return finR(s,sol,P,root,n);}
// plain sky of rows behind everything in sol
function rowsSky(s,R,sol,y0,y1,g){behind(s,[rows(4,296,y0,y1,g||RR(R,6.5,8))],sol);return s;}


// ---- batch 41 ----
SUBJ.length=0;MASTER=null;var NOTES41="";
// ---- batch 41 helpers ----
// budgerigar perched with feet on (x,b), facing f, size sz
function budgie41(s,sol,R,x,b,sz,f){var hc=[x+f*sz*0.35,b-sz*3.0],r=sz*0.8;
  var bk=[[hc[0]+f*r*0.75,hc[1]-r*0.15],[hc[0]+f*(r+sz*0.45),hc[1]+r*0.3],[hc[0]+f*r*0.7,hc[1]+r*0.55]];LY(s,sol,bk,0);
  LY(s,sol,EP(hc[0]+f*r*0.75,hc[1]-r*0.3,r*0.22,r*0.16),0);eye(s,hc[0]+f*r*0.3,hc[1]-r*0.1,r*0.2);
  var head=EP(hc[0],hc[1],r,r*0.95);clipIn(s,[scallopRows(hc[0]-r,hc[0]+r,hc[1]-r*0.2,hc[1]+r,sz*0.45,sz*0.3)],RP(hc[0]-r,hc[1]+r*0.05,hc[0]-f*r*0.1,hc[1]+r),sol.slice());LY(s,sol,head,0);
  var wing=blob([[x+f*sz*0.3,b-sz*2.3],[x-f*sz*0.6,b-sz*2.0],[x-f*sz*1.0,b-sz*0.6],[x-f*sz*0.2,b-sz*0.4],[x+f*sz*0.4,b-sz*1.4]],5);
  clipIn(s,[scallopRows(x-sz*1.4,x+sz*0.8,b-sz*2.4,b-sz*0.3,sz*0.5,sz*0.36)],wing,sol.slice());LY(s,sol,wing,0);
  var body=blob([[x+f*sz*0.9,b-sz*2.4],[x+f*sz*1.0,b-sz*1.2],[x+f*sz*0.4,b-sz*0.1],[x-f*sz*0.6,b-sz*0.2],[x-f*sz*0.8,b-sz*1.6],[x,b-sz*2.6]],5);
  LY(s,sol,body,sz*0.36,f*-30);LY(s,sol,tube(curve([[x-f*sz*0.4,b-sz*0.4],[x-f*sz*0.9,b+sz*1.4],[x-f*sz*1.5,b+sz*3.2]],5),function(u){return sz*0.32*(1-u*0.5);}).P,sz*0.3,f*60);
  s.push([[x+f*sz*0.1,b-sz*0.2],[x,b],[x+f*sz*0.4,b+sz*0.3]]);s.push([[x+f*sz*0.4,b-sz*0.2],[x+f*sz*0.4,b],[x+f*sz*0.7,b+sz*0.3]]);return body;}
// small songbird with long tail held at angle ta (radians from horizontal behind), streaked breast
function sbird41(s,sol,R,x,b,sz,f,ta,streak){var hc=[x+f*sz*0.9,b-sz*2.2];bHead(s,sol,hc,sz*0.55,f>0?0.1:PI-0.1,sz*0.7,sz*0.14);
  var body=blob([[x+f*sz*1.3,b-sz*1.6],[x+f*sz*0.9,b-sz*0.5],[x,b-sz*0.2],[x-f*sz*1.2,b-sz*0.9],[x-f*sz*0.8,b-sz*1.8],[x+f*sz*0.4,b-sz*2.1]],5);
  var wing=blob([[x+f*sz*0.6,b-sz*1.7],[x-f*sz*0.6,b-sz*1.8],[x-f*sz*1.5,b-sz*1.0],[x-f*sz*0.3,b-sz*0.8]],4);
  wingV(s,sol,wing,[x+f*sz*0.6,b-sz*1.4],7);
  if(streak){var st=[],d=1;for(var i=0;i<6;i++){var px=x+f*sz*(0.9-i*0.25),py=b-sz*(1.3-((i%3)*0.3));st.push([px,py],[px-f*sz*0.1,py+sz*0.35],[px,py]);}clipIn(s,[st],body,sol.slice());}
  LY(s,sol,body,0);var te=[x-f*sz*1.0-Math.cos(ta)*f*sz*2.6,b-sz*1.1-Math.sin(ta)*sz*2.6];
  LY(s,sol,tube([[x-f*sz*0.9,b-sz*1.1],lerp([x-f*sz*0.9,b-sz*1.1],te,0.5),te],function(u){return sz*0.32;}).P,sz*0.3,0);
  s.push([[x+f*sz*0.1,b-sz*0.3],[x,b],[x+f*sz*0.5,b]]);s.push([[x-f*sz*0.3,b-sz*0.3],[x-f*sz*0.3,b],[x+f*sz*0.1,b]]);return body;}
// streaked tile / honeycomb of round holes for bee hotel: small spiral dots in one block
function dotHole41(s,cx,cy,r){s.push(spiral(cx,cy,0.4,r,Math.max(1.5,r/1.2),0));return s;}



// ---- batch 42 additions ----
// row of small diamonds along a line (clove heads, studs, rivets) in one stroke
function dia42(x0,x1,y,step,sz,R){var p=[[x0,y]];for(var x=x0+step/2;x<x1;x+=step){var j=R?RR(R,-0.6,0.6):0;p.push([x-sz,y+j],[x,y-sz+j],[x+sz,y+j],[x,y+sz+j],[x-sz,y+j]);}p.push([x1,y]);return p;}
// warty fruit outline: blob with small bumps along it
function warty42(P,every,h){var out=[];for(var i=0;i<P.length;i++){var a=P[i];out.push(a);if(i%every===0&&i+1<P.length){var b=P[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;out.push([a[0]+dx/2-dy/l*h,a[1]+dy/2+dx/l*h]);}}return out;}
// rounded-ish cupcake swirl: stacked shrinking arcs as one stroke
function swirl42(cx,b,w,h,n){var p=[],d=1;for(var i=0;i<n;i++){var t=i/n,ww=w*(1-t*0.75),y=b-h*t;var a=arc(cx,y,ww,h/n*0.9,PI,TAU);if(d<0)a.reverse();A(p,a);d=-d;}p.push([cx,b-h-2]);return p;}
// a tabletop plank board seen from the front
function board42(s,sol,x0,x1,y,h){var P=[[x0,y],[x1,y],[x1-3,y+h],[x0+3,y+h]];LY(s,sol,P,0);behind(s,[[[x0+3,y+h*0.45],[x1-3,y+h*0.45]]],sol.slice(0,-1));return P;}
// knife lying on a surface
function knife42(s,sol,x,y,L,f){var bl=[[x,y],[x+f*L*0.6,y-1],[x+f*L*0.62,y+3.5],[x,y+3]];LY(s,sol,bl,0);var hd=RP(Math.min(x,x-f*L*0.38),y-0.5,Math.max(x,x-f*L*0.38),y+3.8);LY(s,sol,hd,1.2,90);return s;}


// ---- batch 43 helpers ----
function heart43(cx,cy,r,sy){var p=[];for(var i=0;i<40;i++){var t=i/40*TAU,x=16*Math.pow(Math.sin(t),3),y=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));p.push([cx+x*r/16,cy+y*r/16*(sy||1)]);}return p;}
function cookie43(s,sol,R,cx,cy,r,heart){var w=heart?heart43(cx,cy,r*0.3,0.5):EP(cx,cy,r*0.3,r*0.15);LY(s,sol,w,0.9,0);
  var top=scallop(cx,cy,r,r*0.48,RI(R,9,12),0.08);top.pop();LY(s,sol,top,0);
  LY(s,sol,arc(cx,cy,r*1.06,r*0.5,0,PI).concat(arc(cx,cy+3.2,r*1.06,r*0.5,PI,0)),1.2,90);return top;}
// crescent opening upward, half-width r, rotated by a, squashed by sy
function cres43(cx,cy,r,a,sy){var P=quad([-r,0],[0,r*1.25],[r,0],10).concat(quad([r,0],[0,r*0.45],[-r,0],10).slice(1));P.pop();
  return P.map(function(p){var x=p[0]*Math.cos(a)-p[1]*Math.sin(a),y=p[0]*Math.sin(a)+p[1]*Math.cos(a);return [cx+x,cy+y*sy];});}
// songbird perched with feet on y=b, facing f; o: {hg head hatch gap, bg breast hatch gap, stripe, ta tail angle}
function song43(s,sol,R,x,b,sz,f,o){o=o||{};var hc=[x+f*sz*0.95,b-sz*2.3],r=sz*0.55,tip=[hc[0]+f*(r+sz*0.5),hc[1]+sz*0.08];
  LY(s,sol,[[hc[0]+f*r*0.6,hc[1]-sz*0.14],tip,[hc[0]+f*r*0.6,hc[1]+sz*0.14]],0);eye(s,hc[0]+f*r*0.3,hc[1]-r*0.15,Math.max(1,r*0.2));
  if(o.stripe)LS(s,sol,arc(hc[0]+f*r*0.25,hc[1]-r*0.1,r*0.75,r*0.5,PI*1.1,PI*1.9));
  var H0=EP(hc[0],hc[1],r,r);LY(s,sol,H0,o.hg||0,f*20);
  var wing=blob([[x+f*sz*0.6,b-sz*1.75],[x-f*sz*0.6,b-sz*1.85],[x-f*sz*1.6,b-sz*1.0],[x-f*sz*0.4,b-sz*0.75],[x+f*sz*0.35,b-sz*1.15]],4);
  LY(s,sol,wing,sz*0.2,f*30);for(var k=0;k<3;k++){var yy=b-sz*(1.0+k*0.2);LS(s,sol,[[x-f*sz*(0.2+k*0.3),yy-sz*0.4],[x-f*sz*(0.9+k*0.25),yy]]);}
  var body=blob([[x+f*sz*1.35,b-sz*1.6],[x+f*sz*0.95,b-sz*0.55],[x,b-sz*0.25],[x-f*sz*1.25,b-sz*0.9],[x-f*sz*0.8,b-sz*1.85],[x+f*sz*0.4,b-sz*2.15]],5);
  if(o.bg){var hb=[];H(hb,RP(x-sz*0.2*f-sz,b-sz*1.9,x+f*sz*1.5,b-sz*0.2),o.bg,f*-25);clipIn(s,hb,body,sol.slice());}
  if(o.spots){var sp=[];for(var i=0;i<7;i++){var px=x+f*sz*(1.05-i*0.17),py=b-sz*(1.45-(i%3)*0.27);sp.push([px,py],[px-f*sz*0.08,py+sz*0.22],[px,py]);}clipIn(s,[sp],body,sol.slice());}
  LY(s,sol,body,0);var ta=o.ta==null?0.5:o.ta,te=[x-f*sz*1.0-Math.cos(ta)*f*sz*2.4,b-sz*1.05+Math.sin(ta)*sz*2.4];
  LY(s,sol,tube([[x-f*sz*0.9,b-sz*1.1],lerp([x-f*sz*0.9,b-sz*1.1],te,0.5),te],function(){return sz*0.32;}).P,sz*0.3,0);
  LS(s,sol,[[x+f*sz*0.15,b-sz*0.35],[x+f*sz*0.25,b],[x+f*sz*0.65,b]]);LS(s,sol,[[x-f*sz*0.25,b-sz*0.35],[x-f*sz*0.25,b],[x+f*sz*0.1,b]]);return body;}
// duck floating with waterline wy; o: {hg head hatch, crest, cheek, back hatch gap, bill long}
function duck43(s,sol,R,x,wy,sz,f,o){o=o||{};var hc=[x+f*sz*1.15,wy-sz*1.75],r=sz*0.5,bl=o.bill||0.55;
  var bill=[[hc[0]+f*r*0.75,hc[1]-sz*0.12],[hc[0]+f*(r+sz*bl),hc[1]+sz*0.12],[hc[0]+f*(r+sz*bl*0.9),hc[1]+sz*0.26],[hc[0]+f*r*0.7,hc[1]+sz*0.22]];LY(s,sol,bill,0);
  eye(s,hc[0]+f*r*0.25,hc[1]-r*0.1,Math.max(1,r*0.17));
  if(o.cheek)LY(s,sol,EP(hc[0]+f*r*0.35,hc[1]+r*0.45,r*0.28,r*0.22),0);
  var hp=o.crest?blob([[hc[0]+f*r,hc[1]],[hc[0]+f*r*0.2,hc[1]-r*1.1],[hc[0]-f*r*1.4,hc[1]-r*0.7],[hc[0]-f*r*0.9,hc[1]+r*0.4],[hc[0]+f*r*0.3,hc[1]+r*0.95]],5):EP(hc[0],hc[1],r,r*0.95);
  LY(s,sol,hp,o.hg||0,f*25);
  var neck=[[hc[0]-f*r*0.6,hc[1]+r*0.6],[x+f*sz*0.35,wy-sz*0.85],[x+f*sz*1.25,wy-sz*0.55],[hc[0]+f*r*0.55,hc[1]+r*0.7]];LY(s,sol,neck,o.ng||0,f*25);
  var body=blob([[x+f*sz*1.35,wy-sz*0.35],[x+f*sz*0.7,wy-sz*0.95],[x-f*sz*0.6,wy-sz*0.95],[x-f*sz*1.7,wy-sz*0.75],[x-f*sz*1.5,wy-sz*0.2],[x-f*sz*0.2,wy+sz*0.12],[x+f*sz*1.0,wy+sz*0.02]],5);
  if(o.back){var bk=[];for(var k=0;k<4;k++){var yy=wy-sz*(0.85-k*0.13);bk.push([[x+f*sz*0.6,yy],[x-f*sz*1.5,yy+sz*0.15]]);}clipIn(s,bk,body,sol.slice());}
  if(o.side){var sd=[];H(sd,RP(x-sz*1.6,wy-sz*0.55,x+sz*1.6,wy+sz*0.2),o.side,f*15);clipIn(s,sd,body,sol.slice());}
  LY(s,sol,body,0);var rf=[],d=1;for(var j=0;j<4;j++){var yy2=wy+3+j*3.2,w=wave(x-sz*1.6+j*3,x+sz*1.4-j*3,yy2,0.7,7,j);if(d<0)w.reverse();A(rf,w);d=-d;}LS(s,sol,rf);return body;}
function jar43(s,sol,x,b,w,h,g){var lid=RP(x-w*0.8,b-h-5,x+w*0.8,b-h+1);LY(s,sol,lid,g||1.2,90);var P=[[x-w,b]].concat(arc(x-w+4,b-h+5,4,5,PI,1.5*PI)).concat(arc(x+w-4,b-h+5,4,5,1.5*PI,TAU)).concat([[x+w,b]]);LY(s,sol,P,0);return P;}


// ---- batch 44 ----
SUBJ.length=0;MASTER=null;var NOTES44="Batch 44 (Dec 24). Review of Dec 22-23 plays: the Advent wreath Super Sketch held its 20 minutes but its zigzag greenery crowded the candles; strongest regulars were quartz cluster, spice stall in a souk, skaters on a frozen canal, agate slice, gritter lorry, ice cream maker, gondola lift, cheese dome. Weak: pond skaters and comb jelly lost in water rows, bearded vulture read as a gull, horned lizard tiny on its rock, metal detector and seed tray muddled, bitter melon hard to read; too many subjects sat small against full-frame background rows. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); keep subjects big; no side-on walking quadrupeds; spirals not hatched rings; tiny closed shapes are slow; one zz zigzag beats many hatch lines; a zigzag clipped around small holes (chimneys) shatters into dozens of strokes, so clip to the outline only and draw the holes on top; search history.json by keyword. Daily Super Sketch: Christmas market from above (type 3, view from above, no sky); previous two were Toymaker's workshop (type 1) and Advent wreath on the table (type 2).";
// ---- batch 44 helpers ----
function f44(R){return R()<0.5?-1:1;}
// rotated ellipse (open, for LY)
function rE44(cx,cy,rx,ry,a){return EP(0,0,rx,ry).map(function(p){var c=Math.cos(a),sn=Math.sin(a);return [cx+p[0]*c-p[1]*sn,cy+p[0]*sn+p[1]*c];});}
// candle with flame: bottom b, centre x
function candle44(s,sol,x,b,w,h,g){var fl=[[x,b-h-12],[x+3,b-h-5],[x,b-h-1],[x-3,b-h-5]];LY(s,sol,fl,0);LS(s,sol,[[x,b-h-1],[x,b-h+1]]);var P=RP(x-w,b-h,x+w,b);LY(s,sol,P,g||0,90);return P;}
// a chain of paper links along a curve
function links44(s,sol,pts,sz){var c=curve(pts,10),L=0,acc=0,out=[];for(var i=1;i<c.length;i++){var d=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);acc+=d;if(acc>=sz*1.6){acc=0;var a=Math.atan2(c[i][1]-c[i-1][1],c[i][0]-c[i-1][0]);out.push([c[i],a]);}}
  out.forEach(function(q,k){var P=k%2?rE44(q[0][0],q[0][1],sz,sz*0.28,q[1]):rE44(q[0][0],q[0][1],sz,sz*0.62,q[1]);LY(s,sol,P,k%3===0?1.1:0,q[1]*57+60);});return c;}
// wooden coin / disc seen at an angle with foil ridges
function coin44(s,sol,cx,cy,r,g){var P=EP(cx,cy,r,r*0.42);LY(s,sol,P,0);var rim=[[cx-r,cy],[cx-r,cy+3]].concat(arc(cx,cy+3,r,r*0.42,PI,0)).concat([[cx+r,cy]]);LY(s,sol,rim,g||1,90);LS(s,sol,arc(cx,cy,r*0.72,r*0.3,0,TAU));return P;}
// generic box seen front-on with right side
function box44(s,sol,x0,y0,x1,y1,d,g,a){var top=[[x0,y0],[x0+d,y0-d*0.6],[x1+d,y0-d*0.6],[x1,y0]],side=[[x1,y0],[x1+d,y0-d*0.6],[x1+d,y1-d*0.6],[x1,y1]];LY(s,sol,RP(x0,y0,x1,y1),g||0,a||0);LY(s,sol,top,0);LY(s,sol,side,1.4,90);}
// tree with a spreading crown of scallops (hatched), trunk to b
function crown44(s,sol,R,cx,cy,rx,ry,g,a){var P=scallop(cx,cy,rx,ry,RI(R,10,14),0.09);P.pop();var sh=[];H(sh,P.filter(function(p){return p[1]>cy-ry*0.2;}),g,a);clipIn(s,sh,P,sol.slice());LY(s,sol,P,0);return P;}
// recursive branching from p at angle a, length L
function branch44(out,p,a,L,depth,R,spread){if(depth<=0||L<3)return;var q=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L];out.push([p,q]);var n=2;for(var i=0;i<n;i++){branch44(out,q,a+(i?1:-1)*spread*(0.7+0.6*R()),L*RR(R,0.62,0.78),depth-1,R,spread);}}
// tuft of grass as one zigzag stroke
function tuft44(x,b,w,h,R){var p=[[x-w,b]],n=Math.round(w/1.6);for(var i=0;i<=n;i++){var xx=x-w+i*2*w/n;p.push([xx+RR(R,-2,2),b-h*RR(R,0.5,1)],[xx+w/n,b]);}return p;}
// rough rock face as hatched blob
function rock44(s,sol,R,cx,cy,rx,ry,g,a){var P=blob([[cx-rx,cy+ry*0.6],[cx-rx*0.8,cy-ry*0.4],[cx-rx*0.2,cy-ry],[cx+rx*0.6,cy-ry*0.8],[cx+rx,cy],[cx+rx*0.7,cy+ry*0.7],[cx,cy+ry]],4);LY(s,sol,P,g||0,a||RR(R,20,60));return P;}

// ---- batch 44 chunk A: Christmas Eve objects and interiors ----
S('Paper chains across a ceiling',['Glued at the Kitchen Table','Red, Green, Gold','Swags to the Light','Made on a Wet Saturday','Under the Paper Bell'],function(R){
  var s=[],sol=[],f=f44(R),cx=150+f*RR(R,-12,12),cy=RR(R,40,48);
  // honeycomb paper bell under the ceiling rose
  var bell=bellP(cx,cy+52,40,14,22,4);var hc=[];for(var y=cy+16;y<cy+52;y+=4.5)hc.push(wave(cx-30,cx+30,y,1.4,6,y));clipIn(s,[serp(hc)],bell,sol.slice());LY(s,sol,bell,0);
  LY(s,sol,EP(cx,cy+12,5,4),0);LS(s,sol,[[cx,cy+8],[cx,14]]);LY(s,sol,EP(cx,14,16,4),1.2,0);
  // chains from the corners and walls to the rose
  var ends=[[6,12],[294,12],[6,RR(R,70,90)],[294,RR(R,70,90)]];
  ends.forEach(function(e,i){var m=lerp(e,[cx,18],0.5);links44(s,sol,[e,[m[0],m[1]+RR(R,26,40)],[cx+(e[0]<cx?-8:8),18]],RR(R,4.2,5));});
  // wall with window and a picture, picture rail, skirting
  var wx=150-f*RR(R,90,100);LY(s,sol,RP(wx-28,104,wx+28,160),0);LS(s,sol,[[wx,104],[wx,160]]);LS(s,sol,[[wx-28,132],[wx+28,132]]);var sn=[];H(sn,RP(wx-28,104,wx+28,160),5,0);clipIn(s,sn,RP(wx-28,104,wx+28,160),sol.slice());
  LY(s,sol,RP(wx-34,160,wx+34,166),0);
  var px=150+f*RR(R,85,100);LY(s,sol,RP(px-22,110,px+22,140),0);LY(s,sol,[[px-16,134],[px-4,118],[px+6,130],[px+12,122],[px+18,134]],1.2,45);LS(s,sol,[[px-10,110],[px,100],[px+10,110]]);
  behind(s,[[[4,96],[296,96]]],sol);behind(s,[[[4,8],[296,8]],[[4,14],[296,14]]],sol);
  room(s,R,RR(R,178,184),sol,'tiles');return s;});

S('Dreidel and chocolate coins',['Spin for the Pot','Gelt on the Table','Four Sides, One Turn','Who Gets the Gold','Eighth Night'],function(R){
  var s=[],sol=[],f=f44(R),ty=RR(R,150,156),dx=150+f*RR(R,-40,-20),lean=f*RR(R,0.12,0.22);
  // coins: a little heap and a few strays
  var cs=[[dx+f*70,ty+14,11],[dx+f*92,ty+10,10],[dx+f*80,ty+2,10],[dx+f*110,ty+20,9],[dx-f*58,ty+22,10],[dx+f*124,ty+4,9]];
  cs.forEach(function(c){coin44(s,sol,c[0],c[1],c[2],1);});
  // standing coin on edge
  var ex=dx+f*140;LY(s,sol,EP(ex,ty-10,5,12),0);LY(s,sol,EP(ex+f*2,ty-10,5,12),1,90);
  // the dreidel: square body, handle, point, a letter on each face
  var bw=30,bh=42,top=ty-62;var body=rot([[dx-bw,top],[dx+bw*0.5,top],[dx+bw*0.5,top+bh],[dx-bw,top+bh]],dx,ty,lean),side=rot([[dx+bw*0.5,top],[dx+bw,top-6],[dx+bw,top+bh-6],[dx+bw*0.5,top+bh]],dx,ty,lean);
  var pt=rot([[dx-bw,top+bh],[dx+bw*0.5,top+bh],[dx+bw,top+bh-6],[dx,ty]],dx,ty,lean),lid=rot([[dx-bw,top],[dx-bw*0.5,top-6],[dx+bw,top-6],[dx+bw*0.5,top]],dx,ty,lean);
  var hd=rot([[dx-3,top-3],[dx-3,top-26],[dx+3,top-26],[dx+3,top-3]],dx,ty,lean);LY(s,sol,hd,1,90);
  var gl=rot([[dx-18,top+10],[dx-4,top+10],[dx-4,top+32],[dx-18,top+32],[dx-18,top+26]],dx,ty,lean);LS(s,sol,gl);LS(s,sol,rot([[dx-11,top+16],[dx-11,top+32]],dx,ty,lean));
  LY(s,sol,lid,0);LY(s,sol,side,1.4,90);LY(s,sol,body,0);LY(s,sol,pt,1.6,30);
  // motion lines at the tip
  LS(s,sol,arc(dx,ty,16,4,0.3,PI-0.3));
  // menorah candles behind
  for(var c=0;c<3;c++)candle44(s,sol,150-f*(90-c*16),ty-50,3,30-c*4,0);LY(s,sol,RP(150-f*104,ty-50,150-f*44,ty-44).map(function(p){return [Math.min(p[0],Math.max(p[0],p[0])),p[1]];}),0);
  LY(s,sol,EP(150-f*74,ty-4,26,4),0);LS(s,sol,[[150-f*74,ty-44],[150-f*74,ty-4]]);
  onTable(s,R,ty,sol);return s;});

S('Bilboquet on the table',['Catch on the Third Try','Turned Beech','String and Spike','Flick of the Wrist','Toy from the Fair'],function(R){
  var s=[],sol=[],f=f44(R),ty=RR(R,166,172),hx=150+f*RR(R,-60,-40),ang=-f*RR(R,0.25,0.45);
  // ball mid-flight with its hole
  var bx=150+f*RR(R,60,80),by=RR(R,46,62),br=19;LY(s,sol,EP(bx-f*6,by+5,4,4),0);var ball=EP(bx,by,br,br);shadeE(s,bx,by,br,br,1.4,60,-f,0.32);LY(s,sol,ball,0);
  var bands=[];bands.push(arc(bx,by,br*0.95,br*0.35,0,PI));clipIn(s,bands,ball);
  // the toy: cup on a handle, spike end
  var cupC=[hx,ty-96];var cup=rot([[hx-22,ty-96]].concat(arc(hx,ty-96,22,6,PI,0)).concat([[hx+22,ty-96],[hx+12,ty-74],[hx-12,ty-74]]),hx,ty-40,ang);
  var rimE=rot(EP(hx,ty-96,22,6),hx,ty-40,ang);LY(s,sol,rimE,0);var inner=rot(EP(hx,ty-95,16,3.6),hx,ty-40,ang);LY(s,sol,inner,1,0);
  LY(s,sol,cup,1.6,90);var hd=rot(turned(hx,ty-74,ty-14,6),hx,ty-40,ang);LY(s,sol,hd,0);var sp=rot([[hx-4,ty-14],[hx,ty+2],[hx+4,ty-14]],hx,ty-40,ang);LY(s,sol,sp,0);
  // the string loops from the waist to the ball
  var wst=rot([[hx+6,ty-56]],hx,ty-40,ang)[0];LS(s,sol,curve([wst,[wst[0]+f*40,wst[1]+30],[bx-f*30,by+60],[bx-f*12,by+18],[bx-f*4,by+br]],8));
  // second toy lying on the table: spinning top
  var tx=150+f*RR(R,80,100);LY(s,sol,[[tx-20,ty-4],[tx+20,ty-4],[tx+4,ty+8],[tx-4,ty+8]],1.4,0);LY(s,sol,EP(tx,ty-4,20,5),0);LY(s,sol,RP(tx-2,ty-20,tx+2,ty-8),0);
  onTable(s,R,ty,sol);return s;});

S('Paper fortune teller',['Pick a Colour','Open, Shut, Open','Four Corners, Eight Fates','Playground Oracle','Folded in Maths'],function(R){
  var s=[],sol=[],f=f44(R),ty=RR(R,168,174),cx=150+f*RR(R,-35,-15),cy=RR(R,92,100),r=RR(R,52,58);
  // seen from above-front: four peaked pockets around a centre
  var pk=[];for(var i=0;i<4;i++){var a=-PI/2+i*PI/2+PI/4;pk.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r*0.82]);}
  var mid=[[cx,cy-r*0.58],[cx+r*0.58,cy],[cx,cy+r*0.58],[cx-r*0.58,cy]];
  for(var i=0;i<4;i++){var a0=mid[i],a1=mid[(i+1)%4],P=[[cx,cy],a0,pk[i],a1];var flap=[[cx,cy],a0,pk[i]];
    LY(s,sol,flap,i%2?1.6:0,i*45);LY(s,sol,P,i%2?0:1.4,i*45+90);
    // number dots on the outside flaps
    var c=lerp(lerp(a0,a1,0.5),pk[i],0.45);for(var k=0;k<=i;k++)LY(s,sol,EP(c[0]+(k-i/2)*5,c[1],1.6,1.6),0);}
  LY(s,sol,[[cx-3,cy-3],[cx+3,cy-3],[cx+3,cy+3],[cx-3,cy+3]],0);
  // pencil and a sheet of squared paper
  var px=150+f*RR(R,70,90);LY(s,sol,[[px-48,ty+8],[px+30,ty-10],[px+33,ty-4],[px-45,ty+14]],0);LY(s,sol,[[px+30,ty-10],[px+44,ty-10],[px+33,ty-4]],1,0);
  var sh=[[px-54,ty-30],[px+40,ty-40],[px+48,ty+4],[px-46,ty+14]];var gd=[];H(gd,sh,7,-6);H(gd,sh,7,84);clipIn(s,gd,sh,sol.slice());LY(s,sol,sh,0);
  // scissors
  var sx=150-f*RR(R,95,105);LY(s,sol,EP(sx,ty-6,8,5),0);LY(s,sol,EP(sx+14,ty-2,8,5),0);LY(s,sol,[[sx+6,ty-10],[sx+f*0+40,ty-40],[sx+12,ty-6]],0);LY(s,sol,[[sx+12,ty-8],[sx+46,ty-30],[sx+18,ty-2]],0);
  onTable(s,R,ty,sol);return s;});

S('Musical saw and bow',['The Singing Blade','Bent to an S','Ghost in the Steel','Tuned by the Knee','A Carpenter\'s Encore'],function(R){
  var s=[],sol=[],f=f44(R),fy=RR(R,180,184),cx=150+f*RR(R,-10,10);
  // bow drawn across the blade
  var b0=[cx-f*90,RR(R,30,40)],b1=[cx+f*40,RR(R,128,136)];LY(s,sol,[b0,[b0[0]+f*6,b0[1]-4],b1,[b1[0]-f*4,b1[1]+4]],0);var hair=[lerp(b0,b1,0.04),lerp(b0,b1,0.96)];LS(s,sol,[[hair[0][0]+f*6,hair[0][1]+6],[hair[1][0]+f*6,hair[1][1]+6]]);
  LY(s,sol,rot(RP(b1[0]-6,b1[1]-4,b1[0]+8,b1[1]+6),b1[0],b1[1],0.6),1.2,0);
  // the blade in an S between handle (knees) and the player's hand
  var top=[cx+f*20,RR(R,28,36)],bot=[cx-f*6,fy-60];var spine=cubic(bot,[cx+f*60,fy-90],[cx-f*40,70],top,30);
  var w=function(u){return 13-u*9;};var t=tube(spine,w);var teeth=[];for(var i=1;i<spine.length-1;i++){var p=t.P[i];teeth.push(p,[p[0]-f*2,p[1]+2]);}
  LS(s,sol,teeth);LY(s,sol,t.P,0);var hl=[];spine.forEach(function(p,i){if(i%3===0)hl.push(p);});LS(s,sol,hl);
  // tip held by a little clamp
  LY(s,sol,RP(top[0]-6,top[1]-8,top[0]+6,top[1]),1,90);
  // wooden handle down at the chair
  var hd=blob([[bot[0]-16,bot[1]],[bot[0]+16,bot[1]],[bot[0]+20,bot[1]+28],[bot[0]+6,bot[1]+36],[bot[0]-14,bot[1]+30]],4);var hole=EP(bot[0]+2,bot[1]+16,8,5);LY(s,sol,hole,0);LY(s,sol,hd,1.6,f*30);
  // chair seat and legs
  LY(s,sol,RP(cx-70,fy-30,cx+70,fy-22),1.4,0);[[cx-64,1],[cx+60,1],[cx-50,0],[cx+46,0]].forEach(function(l){LY(s,sol,RP(l[0],fy-22,l[0]+6,fy-l[1]*4),0);});
  LY(s,sol,[[cx-f*70,fy-30],[cx-f*70,fy-110],[cx-f*62,fy-110],[cx-f*62,fy-30]],0);for(var k=0;k<3;k++)LS(s,sol,[[cx-f*70,fy-96+k*20],[cx-f*62,fy-96+k*20]]);
  // music stand
  var mx=150-f*RR(R,90,100);LY(s,sol,[[mx-30,70],[mx+30,66],[mx+30,104],[mx-30,108]],0);var ln=[];for(var y=76;y<104;y+=6)ln.push(wave(mx-26,mx+26,y,0.6,6,y));clipIn(s,[serp(ln)],[[mx-30,70],[mx+30,66],[mx+30,104],[mx-30,108]],sol.slice());
  LS(s,sol,[[mx,106],[mx,fy-4]]);LS(s,sol,[[mx-20,fy],[mx,fy-14],[mx+20,fy]]);
  room(s,R,fy,sol,'stripes');return s;});

S('Christingle orange',['Light of the World','Four Sticks, Four Seasons','Red Ribbon Round','Candle in the Peel','Children\'s Service'],function(R){
  var s=[],sol=[],f=f44(R),ty=RR(R,166,172),cx=150+f*RR(R,-15,15),cy=ty-48,r=40;
  // flame and candle
  candle44(s,sol,cx,cy-r*0.9,5,40,1.2);
  // the four cocktail sticks with sweets and raisins
  [[-1,0.9],[-0.35,1.2],[0.35,1.2],[1,0.9]].forEach(function(q,i){var a=-PI/2+q[0]*0.9,base=[cx+Math.cos(a)*r*0.75,cy+Math.sin(a)*r*0.7],tip=[base[0]+Math.cos(a)*34*q[1],base[1]+Math.sin(a)*30*q[1]];
    LS(s,sol,[base,tip]);for(var k=1;k<=3;k++){var p=lerp(base,tip,k/3.2);LY(s,sol,rE44(p[0],p[1],4.5,3.4,a),k%2?1:0,0);}});
  // the ribbon round the middle
  var rb=[[cx-r,cy-2]].concat(arc(cx,cy-2,r,r*0.28,PI,0)).concat([[cx+r,cy+6]]).concat(arc(cx,cy+6,r,r*0.28,0,PI));LY(s,sol,rb,1.2,90);
  // orange with peel dimples
  var O=EP(cx,cy,r,r*0.95);var dim=[];for(var y=cy-r+6;y<cy+r;y+=7)for(var x=cx-r+6+((y/7)%2)*3;x<cx+r;x+=9)dim.push([[x,y],[x+1.2,y+1.2]]);clipIn(s,dim,O,sol.slice());shadeE(s,cx,cy,r,r*0.95,1.5,60,f,0.3);LY(s,sol,O,0);
  // foil collar under the candle
  LY(s,sol,scallop(cx,cy-r*0.9,9,3,8,0.2).slice(0,-1),0);
  // plate and a second christingle behind
  LY(s,sol,EP(cx,ty-4,70,10),0);LY(s,sol,EP(cx,ty-4,56,7),0);
  var c2=150-f*RR(R,95,105);candle44(s,sol,c2,ty-70,3.5,26,0);LY(s,sol,EP(c2,ty-38,28,27),1.8,60);LY(s,sol,EP(c2,ty-4,36,6),0);
  // hymn sheet
  var hx=150+f*RR(R,90,105);var hs=[[hx-26,ty-60],[hx+22,ty-66],[hx+26,ty],[hx-22,ty+4]];var tl=[];for(var y=ty-52;y<ty-4;y+=6)tl.push([[hx-18,y],[hx+16,y-3]]);clipIn(s,[serp(tl)],hs,sol.slice());LY(s,sol,hs,0);
  onTable(s,R,ty,sol);return s;});

S('Menorah in a window',['Eight Nights Lit','Shamash in the Middle','For Passers-By','Light on the Sill','Snow Outside, Flame Inside'],function(R){
  var s=[],sol=[],f=f44(R),sy=RR(R,150,156),cx=150+f*RR(R,-8,8);
  // nine candles: centre higher
  var n=RI(R,5,9);for(var i=0;i<9;i++){var x=cx-96+i*24,hy=i===4?sy-110:sy-86,lit=i===4||(i<4?4-i:i-4)<=n/2;
    if(lit){var fl=[[x,hy-24],[x+3,hy-17],[x,hy-13],[x-3,hy-17]];LY(s,sol,fl,0);}LY(s,sol,RP(x-3,hy-12,x+3,hy),i%2?1:0,90);LY(s,sol,EP(x,hy+2,6,2),0);}
  // the arms
  for(var k=0;k<4;k++){var w=96-k*24,dy=sy-84,bt=sy-42+k*0;LS(s,sol,[[cx-w,dy],[cx-w,dy+6]].concat(arc(cx,dy+6,w,36-k*6,PI,0)).concat([[cx+w,dy]]));}
  LY(s,sol,RP(cx-4,sy-108,cx+4,sy-14),1.2,90);LY(s,sol,[[cx-24,sy],[cx-10,sy-14],[cx+10,sy-14],[cx+24,sy]],1.4,0);
  // window sill, frame, panes with snow falling outside and roofs
  LY(s,sol,RP(4,sy,296,sy+10),1.6,0);LY(s,sol,RP(20,sy+10,280,sy+18),0);
  var fr=[];fr.push(rect(20,10,280,sy));fr.push([[150,10],[150,sy]]);fr.push([[20,82],[280,82]]);behind(s,fr,sol);
  var out=[];var ry=RR(R,120,130);out.push([[20,ry],[60,ry-26],[100,ry],[140,ry-30],[190,ry],[230,ry-24],[280,ry]]);H(out,[[20,ry],[60,ry-26],[100,ry],[20,ry+40]],3,60);
  for(var j=0;j<4;j++){var wx=40+j*66;out.push(rect(wx,ry+6,wx+12,ry+20));}
  out.push(rows(20,280,ry+24,sy-2,5));behind(s,out,sol);
  var flakes=[];for(var y=18;y<ry-24;y+=12){var row=[];for(var x=28+(y%24);x<276;x+=22)row.push([x,y],[x+3,y+3],[x,y+6],[x-3,y+3],[x,y]);flakes.push(row);}clipIn(s,[serp(flakes)],RP(20,10,280,ry-30),sol.slice());
  // curtains
  behind(s,[zz(4,18,4,sy,4),zz(282,296,4,sy,4)],sol);return s;});

S('Kransekake tower',['Eighteen Rings of Almond','Flags on Top','New Year Tower','Break from the Bottom','Icing in Zigzags'],function(R){
  var s=[],sol=[],f=f44(R),ty=RR(R,170,176),cx=150+f*RR(R,-20,0),n=RI(R,11,12),h=RR(R,9,9.8);
  // flags and topper
  var topY=ty-14-n*h;LS(s,sol,[[cx,topY],[cx,topY-26]]);LY(s,sol,[[cx,topY-26],[cx+f*18,topY-21],[cx,topY-16]],1,0);
  for(var k=0;k<2;k++){var fx=cx+(k?1:-1)*20,fy=topY+30;LS(s,sol,[[fx,fy],[fx+(k?1:-1)*6,fy-24]]);LY(s,sol,[[fx+(k?1:-1)*6,fy-24],[fx+(k?1:-1)*20,fy-20],[fx+(k?1:-1)*6,fy-16]],0);}
  // rings from top down; each ring an oval band with zigzag icing
  for(var i=0;i<n;i++){var y=topY+i*h,w=10+i*(64/n);var band=[[cx-w,y]].concat(arc(cx,y,w,3,PI,0)).concat([[cx+w,y+h]]).concat(arc(cx,y+h,w,3,0,PI));
    var ic=[];var st=Math.max(3,w/6);for(var x=cx-w+1,d=0;x<cx+w-1;x+=st,d++)ic.push([x,y+(d%2?h*0.75:h*0.25)]);LS(s,sol,ic);LY(s,sol,band,i%2?1.2:0,90);}
  // cracker bonbons on ribbons beside
  for(var b=0;b<2;b++){var bx=cx+f*(96+b*34),by=ty-30-b*20;LY(s,sol,[[bx-20,by-6],[bx-12,by-3],[bx+12,by-3],[bx+20,by-6],[bx+20,by+6],[bx+12,by+3],[bx-12,by+3],[bx-20,by+6]],1.2,90);}
  // stand and table
  LY(s,sol,EP(cx,ty-12,84,9),0);LY(s,sol,[[cx-20,ty-6],[cx+20,ty-6],[cx+30,ty],[cx-30,ty]],1.4,0);
  var gx=cx-f*110;for(var g=0;g<2;g++){var x=gx+g*26*f;LY(s,sol,[[x-10,ty-46],[x+10,ty-46],[x+6,ty-26],[x-6,ty-26]],0);LS(s,sol,[[x,ty-26],[x,ty-6]]);LY(s,sol,EP(x,ty-4,9,2.5),0);LY(s,sol,[[x-8,ty-38],[x+8,ty-38],[x+6,ty-28],[x-6,ty-28]],1,0);}
  onTable(s,R,ty,sol);return s;});

S('Christmas cards on a string',['Season\'s Greetings, Pegged','Strung Over the Fire','Cards from Far Away','Robin, Tree, Star','Hung in a Row'],function(R){
  var s=[],sol=[],f=f44(R),my=RR(R,136,142);
  // three strings sagging across the wall
  var ys=[RR(R,26,32),RR(R,70,76)];ys.forEach(function(y0,j){var line=quad([4,y0],[150,y0+RR(R,18,26)],[296,y0],30);var cards=[];
    for(var i=0;i<6;i++){var x=24+i*48+RR(R,-4,4),y=interpY(line,x)+2,w=RR(R,15,19),h=RR(R,26,32),tilt=RR(R,-0.12,0.12),k=(i+j*3)%5;
      var C=rot(RP(x-w,y,x+w,y+h),x,y,tilt),d=[];
      if(k===0){d.push([[x-8,y+h-6],[x,y+8],[x+8,y+h-6],[x-8,y+h-6]]);H(d,[[x-8,y+h-6],[x,y+8],[x+8,y+h-6]],1.6,70);}
      else if(k===1){d.push(leafStar(x,y+h/2,9,-PI/2).concat([leafStar(x,y+h/2,9,-PI/2)[0]]));}
      else if(k===2){d.push(bellP(x,y+h-6,14,4,8,2).concat([[x-4,y+h-20]]));d.push(EP(x,y+h-4,2,2));}
      else if(k===3){d.push(EP(x,y+h/2,8,7));H(d,EP(x,y+h/2+3,7,4),1.2,0);d.push([[x+7,y+h/2-3],[x+12,y+h/2-1],[x+7,y+h/2]]);}
      else{var sf=[];for(var a=0;a<6;a++){var an=a*PI/3;sf.push([x,y+h/2],[x+Math.cos(an)*9,y+h/2+Math.sin(an)*9]);}d.push(sf);}
      d=d.map(function(st){return rot(st,x,y,tilt);});clipIn(s,d,C,sol.slice());LY(s,sol,C,0);LY(s,sol,rot(RP(x-2,y-4,x+2,y+4),x,y,tilt),0);}
    LS(s,sol,line);});
  // mantelpiece with candles and a clock, fireplace below
  LY(s,sol,RP(14,my,286,my+8),1.4,0);LY(s,sol,RP(24,my+8,276,my+14),0);
  var cx=150+f*RR(R,-60,-40);LY(s,sol,arc(cx,my-30,16,16,PI,TAU).concat([[cx+16,my],[cx-16,my]]),0);LY(s,sol,EP(cx,my-28,10,10),0);LS(s,sol,[[cx,my-28],[cx,my-35],[cx,my-28],[cx+5,my-26]]);
  candle44(s,sol,150+f*60,my,4,30,1);candle44(s,sol,150+f*80,my,4,22,0);
  var fp=[[60,196],[60,my+14],[240,my+14],[240,196]];LS(s,sol,fp);var op=[[96,196],[96,my+44]].concat(arc(150,my+44,54,20,PI,TAU)).concat([[204,196]]);LY(s,sol,op,0);
  behind(s,[rows(4,296,6,my-2,RR(R,7,8))],sol);return s;});

S('Wrapping paper and ribbon',['The Night Before','Sellotape and Scissors','Not Looking','One Last Present','Curled with a Blade'],function(R){
  var s=[],sol=[],f=f44(R),ty=RR(R,168,174),bx=150+f*RR(R,-20,0);
  // bow on the box
  var bt=ty-70;for(var k=0;k<2;k++){var sg=k?1:-1;LY(s,sol,[[bx,bt],[bx+sg*26,bt-18],[bx+sg*30,bt-4],[bx+sg*8,bt+2]],1.2,sg*30);}
  LY(s,sol,EP(bx,bt-1,6,5),0);LS(s,sol,spiral(bx+f*30,bt+20,1,7,2.2,0));LS(s,sol,spiral(bx-f*26,bt+26,1,6,2,1));
  // the box with ribbons
  var x0=bx-48,x1=bx+40,y0=bt+4,d=18;LY(s,sol,RP(bx-5,y0,bx+5,ty),1,90);LY(s,sol,[[x0,y0+30],[x1,y0+30],[x1,y0+38],[x0,y0+38]],1,0);
  var pat=[];for(var y=y0+6;y<ty;y+=12)for(var x=x0+6+((y-y0)/12%2)*8;x<x1-4;x+=16)pat.push(leafStar(x,y,4,-PI/2).concat([leafStar(x,y,4,-PI/2)[0]]));clipIn(s,pat,RP(x0,y0,x1,ty),sol.slice());
  box44(s,sol,x0,y0,x1,ty,d,0);
  // unrolled paper and the roll
  var rx=150-f*RR(R,90,100),ry=ty-8;var sheet=[[rx-40,ry+8],[rx+46,ry+2],[rx+50,ry+18],[rx-36,ry+24]];LY(s,sol,EP(rx-40,ry+16,6,8),0);LY(s,sol,[[rx-40,ry+8],[rx-40,ry+24],[rx-110,ry+30],[rx-110,ry+14]].map(function(p){return [Math.max(6,p[0]),p[1]];}),0);
  var sp=[];for(var x=rx-34;x<rx+44;x+=10)sp.push(EP(x,ry+14,2.2,2.2));clipIn(s,sp,sheet,sol.slice());LY(s,sol,sheet,0);
  // scissors and tape
  var sx=150+f*RR(R,90,100);LY(s,sol,EP(sx-12,ty+6,8,5),0);LY(s,sol,EP(sx+6,ty+10,8,5),0);LY(s,sol,[[sx-6,ty+2],[sx+40,ty-14],[sx+2,ty+8]],0);LY(s,sol,[[sx+2,ty+4],[sx+44,ty-6],[sx+8,ty+8]],0);
  LY(s,sol,EP(sx+10,ty-28,14,14),0);LY(s,sol,EP(sx+10,ty-28,7,7),1,0);LY(s,sol,[[sx+24,ty-28],[sx+30,ty-20],[sx+20,ty-14]],0);
  // gift tag
  LY(s,sol,[[bx+44,bt+40],[bx+60,bt+34],[bx+68,bt+46],[bx+52,bt+52]],0);LS(s,sol,[[bx+44,bt+40],[bx+40,y0+34]]);
  onTable(s,R,ty,sol);return s;});

S('Pine garland on a banister',['Swags Up the Stairs','Ribbon Every Third Post','Smell of the Forest Indoors','Up to Bed','Hall at Christmas'],function(R){
  var s=[],sol=[],f=f44(R);
  // the handrail rises across the frame
  var y0=RR(R,150,158),y1=RR(R,40,50),x0=f>0?10:290,x1=f>0?290:10;function rail(x){return y0+(y1-y0)*(x-x0)/(x1-x0);}
  // swags of garland between posts with bows and baubles
  var posts=[];for(var i=0;i<6;i++)posts.push(x0+(x1-x0)*(i+0.5)/6);
  for(var i=0;i<posts.length-1;i++){var a=[posts[i],rail(posts[i])+6],b=[posts[i+1],rail(posts[i+1])+6],m=lerp(a,b,0.5);var sw=quad(a,[m[0],m[1]+40],b,20);var t=tube(sw,function(u){return 7;});
    var nd=[];for(var k=0;k<sw.length;k+=1){var p=sw[k];nd.push(p,[p[0]+RR(R,-6,6),p[1]+RR(R,-7,7)]);}LS(s,sol,nd);LY(s,sol,t.P,0);
    if(i%2===0){var bp=[m[0],m[1]+26];LY(s,sol,EP(bp[0],bp[1]+16,7,7),1.2,45);LS(s,sol,[[bp[0],bp[1]],[bp[0],bp[1]+9]]);}
    LY(s,sol,[[a[0],a[1]],[a[0]-10,a[1]-8],[a[0]-10,a[1]+6]],1,0);LY(s,sol,[[a[0],a[1]],[a[0]+10,a[1]-8],[a[0]+10,a[1]+6]],1,0);LS(s,sol,[[a[0],a[1]],[a[0]-4,a[1]+22]]);}
  // rail, balusters, string and steps
  var rl=[[x0,rail(x0)-6],[x1,rail(x1)-6],[x1,rail(x1)+4],[x0,rail(x0)+4]];LY(s,sol,rl,1.6,0);
  var bal=[],d=1;for(var x=Math.min(x0,x1)+6;x<Math.max(x0,x1);x+=12){var top=rail(x)+4,bot=top+60;if(d>0)bal.push([x,top],[x,bot],[x+4,bot],[x+4,top]);else bal.push([x+4,top],[x+4,bot],[x,bot],[x,top]);d=-d;}LS(s,sol,bal);
  var st=[],sx=x0;for(var k=0;k<10;k++){var xx=x0+(x1-x0)*k/10,xn=x0+(x1-x0)*(k+1)/10,y=rail(xx)+64;st.push([xx,y],[xn,y],[xn,rail(xn)+64]);}LS(s,sol,st);
  var nw=[[x0,y0+64],[x0,196]];LY(s,sol,RP(Math.min(x0,x0+f*14),rail(x0)-30,Math.max(x0,x0+f*14),196),1.6,90);LY(s,sol,EP(x0+f*7,rail(x0)-34,10,6),0);
  // wall with a picture rail and frame
  var px=150-f*RR(R,40,60);LY(s,sol,RP(px-24,18,px+24,52),0);LY(s,sol,RP(px-18,24,px+18,46),1.6,45);
  behind(s,[rows(4,296,6,196,RR(R,9,11))],sol);return s;});

S('Fire irons by the grate',['Poker, Tongs and Brush','Coals Banked for Night','Brass on the Hearth','Stir It Up','Christmas Eve Fire'],function(R){
  var s=[],sol=[],f=f44(R),hy=RR(R,166,172),gx=150-f*RR(R,20,30),ix=150+f*RR(R,90,100);
  // stand of irons: brush, shovel, tongs, poker hung from a T
  LY(s,sol,EP(ix,hy-6,24,6),1.2,0);LS(s,sol,[[ix,hy-6],[ix,hy-120]]);LY(s,sol,EP(ix,hy-124,5,5),0);LY(s,sol,RP(ix-20,hy-112,ix+20,hy-108),0);
  [[-16,'brush'],[-6,'shovel'],[6,'tongs'],[16,'poker']].forEach(function(t){var x=ix+t[0];LS(s,sol,[[x,hy-108],[x,hy-24]]);LY(s,sol,EP(x,hy-104,2.5,3),0);
    if(t[1]==='brush'){var br=[[x-7,hy-24],[x+7,hy-24],[x+6,hy-8],[x-6,hy-8]];LY(s,sol,br,0);LS(s,sol,zz(x-5,x+5,hy-22,hy-9,2));}
    else if(t[1]==='shovel')LY(s,sol,[[x-8,hy-26],[x+8,hy-26],[x+7,hy-10],[x-7,hy-10]],1.2,0);
    else if(t[1]==='tongs')LS(s,sol,[[x,hy-30],[x-4,hy-10],[x,hy-12],[x+4,hy-10],[x,hy-30]]);
    else LS(s,sol,[[x,hy-24],[x,hy-12],[x+5,hy-16]]);});
  // the grate: basket of coals with flames, firedogs
  var gw=58,gb=hy-14;var fl=[];for(var k=0;k<5;k++){var x=gx-40+k*20,h=RR(R,30,52);fl.push([x-8,gb-28],[x-4,gb-28-h*0.6],[x,gb-28-h],[x+3,gb-28-h*0.5],[x+8,gb-28]);}LY(s,sol,fl,0);
  lumps(s,sol,R,gx-gw+6,gx+gw-6,gb-20,7,9,1.4);
  var bk=[[gx-gw,gb-30],[gx+gw,gb-30],[gx+gw-6,gb],[gx-gw+6,gb]];var bars=[];for(var x=gx-gw+6;x<gx+gw;x+=8)bars.push([[x,gb-30],[x,gb]]);clipIn(s,bars,bk,sol.slice());LY(s,sol,bk,0);
  LY(s,sol,RP(gx-gw-6,gb,gx-gw+2,hy),0);LY(s,sol,RP(gx+gw-2,gb,gx+gw+6,hy),0);
  // fireplace surround, tiles, hearth
  var op=[[gx-80,hy],[gx-80,60]].concat(arc(gx,60,80,26,PI,TAU)).concat([[gx+80,hy]]);LY(s,sol,op,0);var ins=[];H(ins,op,4,90);
  var sur=[[gx-110,hy],[gx-110,34],[gx+110,34],[gx+110,hy]];var tiles=[];for(var y=40;y<hy;y+=12){tiles.push([[gx-110,y],[gx-80,y]]);tiles.push([[gx+80,y],[gx+110,y]]);}clipIn(s,tiles,sur,sol.slice());clipIn(s,ins,op,sol.slice());LY(s,sol,sur,0);
  LY(s,sol,RP(gx-124,24,gx+124,34),1.4,0);
  LY(s,sol,[[4,hy],[296,hy],[296,hy+8],[4,hy+8]],0);
  room(s,R,RR(R,186,190),sol,'diag');return s;});

S('Yule goat of straw',['Bound with Red Ribbon','Under the Tree','Straw from the Harvest','Midwinter Goat','Horns in a Curl'],function(R){
  var s=[],sol=[],f=f44(R),fy=RR(R,176,182),gx=150+f*RR(R,-20,0),b=fy-6,sz=RR(R,1.05,1.15);
  function bundle(P,ang,ribs){var st=[];H(st,P,2.9,ang);clipIn(s,ribs,P,sol.slice());clipIn(s,st,P,sol.slice());LY(s,sol,P,0);}
  // head with curled horns, ears, straw beard
  var hx=gx+f*70*sz,hy=b-118*sz;LS(s,sol,spiral(hx-f*8,hy-22,2,12*sz,1.6,f>0?PI:0));LS(s,sol,spiral(hx+f*4,hy-24,2,11*sz,1.6,f>0?PI:0));
  LY(s,sol,[[hx-f*10,hy-6],[hx-f*30,hy-14],[hx-f*14,hy+2]],0);
  var beard=[];for(var k=0;k<5;k++)beard.push([[hx+f*(8+k*2),hy+12],[hx+f*(4+k*3),hy+30]]);beard.forEach(function(st){LS(s,sol,st);});
  var head=[[hx-f*12,hy-10],[hx+f*10,hy-12],[hx+f*30,hy+6],[hx+f*26,hy+14],[hx-f*6,hy+12]];bundle(head,f*15,[[[hx+f*2,hy-12],[hx+f*2,hy+12]]]);
  // neck and body bundles tied with ribbon bands
  var neck=[[hx-f*12,hy+8],[hx+f*2,hy+10],[gx+f*46*sz,b-74*sz],[gx+f*24*sz,b-78*sz]];var nr=[];for(var k=0;k<2;k++){var p=lerp([hx-f*4,hy+10],[gx+f*36*sz,b-76*sz],0.3+k*0.4);nr.push([[p[0]-12,p[1]-4],[p[0]+12,p[1]+4]]);}bundle(neck,f*-60,nr);
  var body=[[gx-f*60*sz,b-90*sz],[gx+f*46*sz,b-90*sz],[gx+f*52*sz,b-62*sz],[gx-f*56*sz,b-60*sz]];var rb=[];for(var k=0;k<4;k++){var x=gx+f*(-40+k*28)*sz,P=[[x-5,b-92*sz],[x+5,b-92*sz],[x+5,b-58*sz],[x-5,b-58*sz]];rb.push(P.concat([P[0]]));H(rb,P,1.2,0);}
  bundle(body,0,rb);
  // tail tuft
  LS(s,sol,[[gx-f*58*sz,b-86*sz],[gx-f*76*sz,b-100*sz],[gx-f*60*sz,b-82*sz],[gx-f*78*sz,b-92*sz]]);
  // four legs splayed, each banded
  [[-44,-10],[-28,-4],[26,4],[40,12]].forEach(function(q){var top=[gx+f*q[0]*sz,b-62*sz],ft=[gx+f*(q[0]+q[1])*sz,b];var t=tube([top,lerp(top,ft,0.5),ft],function(){return 5*sz;});var bd=[];for(var k=1;k<3;k++){var p=lerp(top,ft,k/3);bd.push([[p[0]-7,p[1]],[p[0]+7,p[1]]]);}bundle(t.P,90,bd);});
  // presents and a fir branch on the floor around it
  var px=150-f*RR(R,100,110);box44(s,sol,px-26,fy-40,px+16,fy-4,12,1.8,45);LS(s,sol,[[px-5,fy-40],[px-5,fy-4]]);LS(s,sol,[[px-26,fy-22],[px+16,fy-22]]);
  var qx=150+f*RR(R,105,115);box44(s,sol,qx-18,fy-26,qx+12,fy-2,9,0);LS(s,sol,[[qx-3,fy-26],[qx-3,fy-2]]);
  var br=curve([[qx-40,fy+8],[qx,fy+4],[qx+40,fy+10]],8),nd=[];br.forEach(function(p,i){nd.push(p,[p[0]+RR(R,-6,6),p[1]-8],p,[p[0]+RR(R,-6,6),p[1]+6]);});LS(s,sol,nd);
  // rug and room
  var rug=EP(gx,fy+6,120,10);var rh=[];H(rh,rug,3,0);clipIn(s,rh,rug,sol.slice());LY(s,sol,rug,0);
  room(s,R,fy,sol,'stripes');return s;});

S('Christmas tree farm',['Pick Your Own Fir','Netted and Tied','Rows on the Hill','Saw and Sledge','Twelve Years Growing'],function(R){
  var s=[],sol=[],f=f44(R),gy=RR(R,176,182);
  // netting funnel with a tree coming out, bundled trees stacked
  var nx=150+f*RR(R,70,90);var fun=[[nx-22,gy-50],[nx+22,gy-56],[nx+14,gy-30],[nx-14,gy-28]];var nt=[];H(nt,fun,3,40);H(nt,fun,3,-40);clipIn(s,nt,fun,sol.slice());LY(s,sol,fun,0);LY(s,sol,RP(nx-18,gy-28,nx+18,gy),1.4,90);
  for(var b=0;b<4;b++){var bx=nx-f*(40+b*14),P=[[bx-30*f,gy-4-b*2],[bx+30*f,gy-16-b*2],[bx+30*f,gy-4-b*2],[bx-30*f,gy+4-b*2]];var nh=[];H(nh,P,2.6,f*70);clipIn(s,nh,P,sol.slice());LY(s,sol,P,0);}
  // big trees in front rows, smaller behind (rows recede)
  var rowsY=[gy-2,gy-42,gy-70],sz=[1.6,1.05,0.7];
  rowsY.forEach(function(y,r){var n=Math.round(4+r*2),sp=280/n;for(var i=0;i<n;i++){var x=10+sp*(i+0.5)+RR(R,-sp*0.15,sp*0.15);if(r===0&&Math.abs(x-nx)<60)continue;var h=48*sz[r]*RR(R,0.85,1.1),w=h*0.38;
    var T=[[x-w,y],[x-w*0.6,y-h*0.35],[x-w*0.75,y-h*0.35],[x-w*0.35,y-h*0.7],[x-w*0.5,y-h*0.7],[x,y-h],[x+w*0.5,y-h*0.7],[x+w*0.35,y-h*0.7],[x+w*0.75,y-h*0.35],[x+w*0.6,y-h*0.35],[x+w,y]];
    LY(s,sol,T,r<2?2.6:0,f*60);if(r===0)LY(s,sol,RP(x-3,y,x+3,y+6),0);}
    behind(s,[[[4,y],[296,y]]],sol);});
  // sledge and bow saw
  var sx=150-f*RR(R,90,110);LY(s,sol,[[sx-30,gy+4],[sx+30,gy+4],[sx+38,gy-2]],0);LY(s,sol,RP(sx-30,gy-10,sx+26,gy-4),1.2,0);LS(s,sol,[[sx-24,gy-4],[sx-24,gy+4]]);LS(s,sol,[[sx+20,gy-4],[sx+20,gy+4]]);
  LY(s,sol,[[sx-20,gy-10],[sx-6,gy-34],[sx+22,gy-10]],0);
  var bg=[];hills(bg,R,gy-76,RR(R,10,18),5);fin(s,R,bg,sol,gy-78);behind(s,[rows(4,296,gy+6,196,6)],sol);return s;});

S('Hay tedder in a field',['Spun to Dry','Second Cut, Third Day','Tines in a Ring','Shaken Out','Before the Baler'],function(R){
  var s=[],sol=[],f=f44(R),gy=RR(R,128,134);
  // tractor small at one side pulling the tedder across
  var tx=150-f*RR(R,95,105),tb=gy+40;LY(s,sol,EP(tx-f*14,tb-18,18,18),1.6,45);LY(s,sol,EP(tx-f*14,tb-18,7,7),0);LY(s,sol,EP(tx+f*26,tb-10,10,10),1.2,45);
  LY(s,sol,[[tx-f*30,tb-36],[tx-f*30,tb-70],[tx+f*2,tb-70],[tx+f*2,tb-36]],0);LS(s,sol,[[tx-f*14,tb-70],[tx-f*14,tb-36]]);LY(s,sol,[[tx-f*36,tb-34],[tx+f*40,tb-34],[tx+f*40,tb-18],[tx-f*36,tb-18]],1.4,0);LY(s,sol,RP(tx+f*30-3,tb-46,tx+f*30+3,tb-34),0);
  // the tedder: frame bar with four rotors of spring tines
  var bx0=tx-f*40,bx1=150+f*120;LY(s,sol,[[tx-f*36,tb-24],[bx0,tb-28]],0);var by=tb-26;LY(s,sol,RP(Math.min(bx0,bx1),by-3,Math.max(bx0,bx1),by+3),1,0);
  for(var i=0;i<4;i++){var rx=bx0+(bx1-bx0)*(i+0.5)/4,ry=by+20,r=22;var tn=[];for(var k=0;k<6;k++){var a=k*PI/3+i*0.4;var q=[rx+Math.cos(a)*r,ry+Math.sin(a)*r*0.4];tn.push([rx,ry],q,[q[0],q[1]+10],q,[rx,ry]);}
    LS(s,sol,tn);LY(s,sol,EP(rx,ry,5,3),0);LS(s,sol,[[rx,ry],[rx,by]]);LY(s,sol,EP(rx,ry+20,5,5),0);
    // hay flung up behind each rotor
    var hy=[];for(var k=0;k<8;k++){var a=-PI*0.9+k*0.25,L=RR(R,10,22);hy.push([rx-f*4,ry-4],[rx-f*4+Math.cos(a)*L*f,ry-4+Math.sin(a)*L]);}LS(s,sol,hy);}
  // swathes of cut grass in rows
  var sw=[];for(var y=gy+60;y<194;y+=9){sw.push(wave(4,296,y,1.6,7,y));}behind(s,[serp(sw)],sol);
  var bg=[];bg.push([[4,gy],[296,gy]]);var hd=[];for(var x=8;x<296;x+=RR(R,30,50)){bg.push(scallop(x+14,gy-8,16,8,6,0.1).filter(function(p){return p[1]<=gy;}));}
  furrows(bg,R,gy,RI(R,14,18));fin(s,R,bg,sol,gy-1);return s;});

S('Amphibious bus at a slipway',['Road Then River','Splashdown','Tour by Land and Water','Wheels Up, Prop Down','Hold On to Your Hats'],function(R){
  var s=[],sol=[],f=f44(R),wy=RR(R,130,136),bx=150+f*RR(R,-10,10),lean=-f*RR(R,0.06,0.1);
  // bow wave
  var bw=[];for(var k=0;k<4;k++)bw.push(arc(bx+f*86,wy+2,18+k*8,5+k*2,f>0?-PI*0.5:PI*0.5,f>0?PI*0.5:PI*1.5));bw.forEach(function(st){LS(s,sol,st);});
  // the hull-bodied bus nosing into water
  var B=rot([[bx-f*96,wy-6],[bx-f*96,wy-62],[bx+f*60,wy-62],[bx+f*84,wy-50],[bx+f*96,wy-20],[bx+f*80,wy+6],[bx-f*80,wy+8]],bx,wy,lean);
  var wins=[];for(var i=0;i<6;i++){var x=bx-f*84+f*i*24;wins.push(rot(RP(Math.min(x,x+f*18),wy-56,Math.max(x,x+f*18),wy-38),bx,wy,lean));}
  wins.forEach(function(W){LY(s,sol,W,1.4,45);});LY(s,sol,rot([[bx+f*66,wy-56],[bx+f*82,wy-46],[bx+f*82,wy-34],[bx+f*66,wy-34]],bx,wy,lean),1.4,45);
  LS(s,sol,rot([[bx-f*96,wy-30],[bx+f*92,wy-30]],bx,wy,lean));LS(s,sol,rot([[bx-f*96,wy-24],[bx+f*94,wy-24]],bx,wy,lean));
  var wh=rot([[bx+f*50,wy]],bx,wy,lean)[0];LY(s,sol,arc(wh[0],wh[1],13,13,PI,TAU),1.2,45);
  // rail on top, life ring
  LS(s,sol,rot([[bx-f*90,wy-62],[bx-f*90,wy-72],[bx+f*54,wy-72],[bx+f*54,wy-62]],bx,wy,lean));LY(s,sol,rot(EP(bx-f*70,wy-16,7,7),bx,wy,lean),1.2,0);
  var hl=[];H(hl,rot([[bx-f*96,wy-24],[bx+f*94,wy-24],[bx+f*80,wy+6],[bx-f*80,wy+8]],bx,wy,lean),2.4,0);clipIn(s,hl,B,sol.slice());LY(s,sol,B,0);
  // slipway ramp behind, bollard, sign
  var sx=150-f*RR(R,110,120);LY(s,sol,[[sx-40,wy-10],[sx+40,wy+20],[sx+40,wy+30],[sx-40,wy]].map(function(p){return [Math.max(6,Math.min(294,p[0])),p[1]];}),2.2,f*30);
  LY(s,sol,[[sx,wy-50],[sx,wy-20]],0);LY(s,sol,RP(sx-14,wy-70,sx+14,wy-50),1.4,0);
  // far bank with trees
  var bg=[];var bk=wy-30;bg.push([[4,bk],[296,bk]]);for(var x=20;x<296;x+=RR(R,30,46))bg.push(scallop(x,bk-12,14,12,7,0.1).filter(function(p){return p[1]<=bk;}));H(bg,RP(4,bk-4,296,bk),2,0);
  bg.push(waterS(R,4,296,wy+8,195,RR(R,5.5,6.5),1.1));bg.push([[4,wy],[296,wy]]);behind(s,bg,sol);fin2(s,R,[],sol,bk-2);return s;});

// ---- batch 44 chunk B: birds, sea life, small creatures ----
S('Kittiwakes on a cliff ledge',['Mewing at the Ledge','Nests on a Shelf of Rock','Black Wingtips, Black Feet','Spray Below','Colony at Dawn'],function(R){
  var s=[],sol=[],f=f44(R);
  // three ledges stepping down; birds on nests on each
  var L=[[RR(R,56,62),f>0?60:20,f>0?280:240],[RR(R,104,110),f>0?20:60,f>0?240:280],[RR(R,150,156),f>0?80:30,f>0?296:220]];
  L.forEach(function(l,i){var y=l[0],n=i===1?3:2;for(var k=0;k<n;k++){var x=l[1]+(l[2]-l[1])*(k+0.5)/n+RR(R,-8,8),dir=(k+i)%2?1:-1,sz=RR(R,0.62,0.72);
      gullAt(s,sol,x,y-4,sz,dir);var nest=[[x-16,y],[x-14,y-6],[x+14,y-6],[x+16,y]];LY(s,sol,nest,1.2,30);}
    var ld=[[l[1],y],[l[2],y],[l[2]-6,y+10],[l[1]+4,y+8]];LY(s,sol,ld,1.6,0);
    var lw=[];for(var x=l[1];x<l[2];x+=6)lw.push([x,y+10],[x+3,y+14+R()*4]);LS(s,sol,lw);});
  // the cliff face: strata and cracks
  var face=[];for(var y=14;y<196;y+=RR(R,10,14)){var ln=[];for(var x=4;x<=296;x+=RR(R,10,22))ln.push([Math.min(296,x),y+RR(R,-3,3)]);ln.push([296,y]);face.push(ln);}var cr=[];for(var i=0;i<8;i++){var x=RR(R,10,290),y=RR(R,10,180);cr.push([[x,y],[x+RR(R,-6,6),y+RR(R,8,16)],[x+RR(R,-8,8),y+RR(R,18,26)]]);}
  behind(s,[serp(face)].concat(cr),sol);return s;});

S('Arctic skua on a tussock',['Pirate of the Moor','Two Long Tail Spikes','Watching the Terns','Dark Phase','Wind on the Tundra'],function(R){
  var s=[],sol=[],f=f44(R),x=150+f*RR(R,-20,10),b=RR(R,132,138),sz=RR(R,26,30);
  // head, hooked bill
  var hc=[x+f*sz*1.0,b-sz*2.2];eye(s,hc[0]+f*sz*0.22,hc[1]-sz*0.08,2);
  LY(s,sol,[[hc[0]+f*sz*0.4,hc[1]-sz*0.05],[hc[0]+f*sz*1.05,hc[1]+sz*0.02],[hc[0]+f*sz*1.0,hc[1]+sz*0.16],[hc[0]+f*sz*0.4,hc[1]+sz*0.2]],0);
  var cap=[];H(cap,RP(hc[0]-sz*0.6,hc[1]-sz*0.6,hc[0]+sz*0.6,hc[1]-sz*0.05),1.2,0);var H0=EP(hc[0],hc[1],sz*0.48,sz*0.44);clipIn(s,cap,H0,sol.slice());LY(s,sol,H0,0);
  // body and wing, dark above, pale below
  var wing=blob([[x+f*sz*0.6,b-sz*1.7],[x-f*sz*0.5,b-sz*1.9],[x-f*sz*2.4,b-sz*1.35],[x-f*sz*0.6,b-sz*0.95],[x+f*sz*0.4,b-sz*1.2]],4);LY(s,sol,wing,1.1,f*25);
  var body=blob([[x+f*sz*1.3,b-sz*1.7],[x+f*sz*0.9,b-sz*0.6],[x,b-sz*0.4],[x-f*sz*1.6,b-sz*1.0],[x-f*sz*0.6,b-sz*1.9],[x+f*sz*0.6,b-sz*2.1]],5);var bb=[];H(bb,RP(x-sz*2,b-sz*1.4,x+sz*2,b-sz*0.3),2.4,f*-20);clipIn(s,bb,body,sol.slice());LY(s,sol,body,0);
  LY(s,sol,[[x-f*sz*1.6,b-sz*1.25],[x-f*sz*3.6,b-sz*1.05],[x-f*sz*1.6,b-sz*1.1]],0);
  LS(s,sol,[[x+f*sz*0.1,b-sz*0.45],[x+f*sz*0.2,b],[x+f*sz*0.55,b]]);LS(s,sol,[[x-f*sz*0.3,b-sz*0.5],[x-f*sz*0.3,b],[x,b]]);
  // tussock of grass and moss
  var tk=blob([[x-56,b+4],[x-40,b-6],[x+40,b-8],[x+60,b+4],[x+50,b+24],[x-50,b+24]],4);LS(s,sol,tuft44(x,b-2,56,18,R));LY(s,sol,tk,1.8,40);
  // cotton grass and moor
  for(var i=0;i<6;i++){var cx=RR(R,10,290);if(Math.abs(cx-x)<70)continue;var ch=RR(R,30,50),cb=RR(R,170,190);LS(s,sol,[[cx,cb],[cx+2,cb-ch]]);LY(s,sol,EP(cx+2,cb-ch-4,4,5),0);}
  var bg=[];plain2(s,R,bg,sol,b+20);hills(bg,R,b-10,RR(R,22,34),4);fin(s,R,bg,sol,b-12);return s;});

S('Merganser on a river',['Sawbill','Crest in the Current','Diving for Trout','Green Head, Red Bill','Fast Water'],function(R){
  var s=[],sol=[],f=f44(R),wy=RR(R,128,134),x=150+f*RR(R,-20,0);
  duck43(s,sol,R,x,wy,26,f,{crest:1,hg:1.2,ng:0,side:1.6,bill:0.95});
  // female behind
  duck43(s,sol,R,x-f*94,wy-14,17,f,{crest:1,hg:2.2,back:1,bill:0.9});
  // boulders and rapids
  for(var i=0;i<3;i++){var rx=150+f*RR(R,60,130)*(i%2?1:0.6),ry=wy+RR(R,10,40);rock44(s,sol,R,rx,ry,RR(R,14,22),RR(R,8,12),1.8);LS(s,sol,arc(rx,ry+8,26,6,0,PI));}
  var bk=wy-34;var bg=[];bg.push([[4,bk],[296,bk]]);for(var x2=10;x2<296;x2+=RR(R,26,40))bg.push(scallop(x2,bk-14,14,14,7,0.1).filter(function(p){return p[1]<=bk;}));H(bg,RP(4,bk-6,296,bk),2,0);
  bg.push(waterS(R,4,296,bk+6,195,RR(R,5.5,6.5),1.4));behind(s,bg,sol);fin2(s,R,[],sol,bk-2);return s;});

S('Teal on a winter pond',['Green Flash','Smallest of Ducks','Edge of the Ice','Whistling at Dusk','Pair in the Reeds'],function(R){
  var s=[],sol=[],f=f44(R),wy=RR(R,138,146),x=150+f*RR(R,-30,-10);
  // drake: chestnut head with green eye-patch, cream tail patch
  LY(s,sol,rE44(x+f*26*1.15,wy-26*1.78,8,4,f*0.3),1.2,0);
  duck43(s,sol,R,x,wy,24,f,{hg:2.4,side:1.4,bill:0.5});
  duck43(s,sol,R,x+f*90,wy+16,18,-f,{hg:2.6,back:1,bill:0.5});
  // ice edge with cracks and reeds at the back
  var ie=[[4,wy-22],[60,wy-18],[110,wy-24],[170,wy-20],[230,wy-26],[296,wy-22]];var ice=ie.concat([[296,wy-50],[4,wy-50]]);var cr=[];for(var i=0;i<6;i++){var cx=RR(R,10,290);cr.push([[cx,wy-48],[cx+RR(R,-10,10),wy-34],[cx+RR(R,-12,12),wy-22]]);}clipIn(s,cr,ice,sol.slice());LS(s,sol,ie);
  var bg=[];reedBed(bg,R,4,296,wy-50,40,80,RI(R,40,54));behind(s,bg,sol);behind(s,[waterS(R,4,296,wy-14,195,RR(R,6,7),1)],sol);fin2(s,R,[],sol,wy-52);return s;});

S('Water boatman under the surface',['Rowing Upside Down','Silver with Air','Pond Oarsman','Ceiling of Water','Two Long Paddles'],function(R){
  var s=[],sol=[],f=f44(R),cx=150+f*RR(R,-20,0),cy=RR(R,92,100);
  // short front legs and middle legs in front
  [-1,1].forEach(function(sd){LS(s,sol,[[cx+f*34,cy+sd*14],[cx+f*54,cy+sd*30],[cx+f*66,cy+sd*26]]);LS(s,sol,[[cx+f*14,cy+sd*20],[cx+f*22,cy+sd*42],[cx+f*36,cy+sd*48]]);});
  // head with big eyes, then the boat-shaped body with wing cases and silver air film
  LY(s,sol,EP(cx+f*50,cy-11,8,7),1,0);LY(s,sol,EP(cx+f*50,cy+11,8,7),1,0);LY(s,sol,EP(cx+f*48,cy,10,18),0);
  var body=blob([[cx+f*42,cy],[cx+f*30,cy-22],[cx-f*20,cy-24],[cx-f*58,cy-10],[cx-f*64,cy],[cx-f*58,cy+10],[cx-f*20,cy+24],[cx+f*30,cy+22]],5);
  var det=[[[cx+f*26,cy],[cx-f*62,cy]],[[cx+f*26,cy-20],[cx+f*26,cy+20]],arc(cx-f*10,cy,52,22,-PI*0.8,-PI*0.2),arc(cx-f*10,cy,52,22,PI*0.2,PI*0.8)];var sh=[];H(sh,body.filter(function(p){return p[1]>cy;}),1.8,f*25);
  clipIn(s,det.concat(sh),body,sol.slice());LY(s,sol,body,0);LS(s,sol,arc(cx-f*6,cy,58,30,PI*0.15,PI*0.85));
  // long hairy oar legs behind the body
  [-1,1].forEach(function(sd){var root=[cx-f*4,cy+sd*14],k=[cx-f*34,cy+sd*56],tip=[cx-f*96,cy+sd*64];var t=tube(curve([root,k,tip],6),function(u){return 3.4-u*1;});
    var hr=[];for(var i=2;i<t.P.length/2;i+=2){var p=t.P[i];hr.push(p,[p[0]-f*5,p[1]+sd*7]);}LS(s,sol,hr);LY(s,sol,t.P,0);});
  // surface film above with dimples and floating leaf, pondweed below, bubbles touching the weed
  var sy=RR(R,20,26);LS(s,sol,[[4,sy],[296,sy]]);for(var i=0;i<5;i++){var dx=RR(R,20,280);LS(s,sol,arc(dx,sy,10,3,0,PI));}
  var lfp=[[200,sy],[240,sy-2],[260,sy+2],[220,sy+4]];LY(s,sol,lfp,0);
  var wd=[];for(var i=0;i<6;i++){var x=14+i*54+RR(R,-10,10),pts=[[x,196],[x+RR(R,-10,10),150],[x+RR(R,-14,14),110]];var c=curve(pts,6);wd.push(fern(c[0],c[Math.floor(c.length/2)],c[c.length-1],86));}
  behind(s,wd,sol);behind(s,[waterS(R,4,296,sy+6,196,RR(R,7,8),0.8)],sol);behind(s,[rows(4,296,6,sy-2,4)],sol);return s;});

S('Spiny lobster in a crevice',['Antennae First','Night Forager','Painted Crayfish','Out of the Ledge','Armour and Whips'],function(R){
  var s=[],sol=[],f=f44(R),hx=150+f*RR(R,0,20),hy=RR(R,108,116);
  // long spiny antennae sweeping forward
  for(var k=0;k<2;k++){var sd=k?1:-1,an=curve([[hx+f*10,hy+sd*4],[hx+f*80,hy+sd*30-30],[hx+f*140,hy+sd*20-60]],10);var t=tube(an,function(u){return 3.2-u*2.4;});var sp=[];for(var i=1;i<an.length-1;i+=3){var p=an[i];sp.push(p,[p[0]-f*2,p[1]-3],p);}LS(s,sol,sp);LY(s,sol,t.P,0);}
  LS(s,sol,[[hx+f*20,hy-2],[hx+f*50,hy-14],[hx+f*60,hy-10]]);LS(s,sol,[[hx+f*20,hy+2],[hx+f*54,hy+6],[hx+f*62,hy+2]]);
  // legs
  for(var i=0;i<4;i++){var lx=hx-f*(10+i*12);LS(s,sol,[[lx,hy+14],[lx+f*8,hy+30],[lx+f*2,hy+42]]);}
  // carapace with spines and eyes
  var cp=[[hx+f*16,hy-14],[hx-f*44,hy-18],[hx-f*48,hy+16],[hx+f*16,hy+16]];var sp2=[];for(var x=0;x<6;x++){var px=hx+f*(10-x*10);sp2.push([[px,hy-16],[px+f*2,hy-22]]);}sp2.forEach(function(st){LS(s,sol,st);});
  var tb=[];for(var i=0;i<7;i++)tb.push(EP(hx-f*(36-i*7),hy-2+(i%2)*6,1.6,1.6));clipIn(s,tb,cp,sol.slice());LY(s,sol,cp,1.4,f*70);
  LY(s,sol,[[hx+f*16,hy-12],[hx+f*26,hy-20],[hx+f*30,hy-14],[hx+f*16,hy-4]],0);
  // segmented tail curling down
  for(var i=0;i<5;i++){var x0=hx-f*(48+i*14),seg=[[x0,hy-14+i*2],[x0-f*14,hy-12+i*3],[x0-f*14,hy+18-i*1],[x0,hy+16]];LY(s,sol,seg,i%2?1.6:0,90);}
  var tx=hx-f*118;LY(s,sol,[[tx,hy-6],[tx-f*24,hy-16],[tx-f*28,hy+8],[tx-f*24,hy+28],[tx,hy+20]],1.2,f*60);
  // crevice: rock above and below with sponges
  var up=blob([[4,4],[296,4],[296,hy-50],[200,hy-36],[120,hy-44],[40,hy-30],[4,hy-40]],4);var dn=blob([[4,196],[296,196],[296,hy+60],[200,hy+44],[110,hy+54],[30,hy+40],[4,hy+52]],4);
  LY(s,sol,EP(f>0?250:50,hy+48,12,8),0);LY(s,sol,EP(f>0?220:80,hy+52,8,6),0);
  var hu=[];H(hu,up,4.6,30);clipIn(s,hu,up,sol.slice());LY(s,sol,up,0);var hd=[];H(hd,dn,4.6,-30);clipIn(s,hd,dn,sol.slice());LY(s,sol,dn,0);
  behind(s,[waterS(R,4,296,8,192,RR(R,7,8),1)],sol);return s;});

S('Basket star on a sea fan',['Arms Like Roots','Netting the Current','Night Feeder','Gorgon\'s Head','Tangle on the Fan'],function(R){
  var s=[],sol=[],f=f44(R),cx=150+f*RR(R,-20,10),cy=RR(R,70,80);
  // five arms branching again and again into a curled basket
  var br=[];for(var k=0;k<5;k++){var a=-PI/2+k*TAU/5+RR(R,-0.15,0.15);branch44(br,[cx+Math.cos(a)*12,cy+Math.sin(a)*12],a,RR(R,30,34),5,R,0.45);}
  br.forEach(function(seg,i){LS(s,sol,seg);if(i<15){var d=seg[1][0]-seg[0][0],e=seg[1][1]-seg[0][1],l=Math.hypot(d,e)||1;LS(s,sol,[[seg[0][0]+e/l*2,seg[0][1]-d/l*2],[seg[1][0]+e/l*1.5,seg[1][1]-d/l*1.5]]);}});
  for(var i=0;i<br.length;i++){if(i%4===0){var q=br[i][1];LS(s,sol,spiral(q[0],q[1],0.5,3,1,i));}}
  LY(s,sol,leafStar(cx,cy,12,0),0);LY(s,sol,EP(cx,cy,14,14),1.2,45);
  // the sea fan: lattice fan on a stalk
  var fan=blob([[150-f*20,186],[30,120],[20,40],[150,14],[280,40],[270,120],[150+f*20,186]],5);var lt=[];H(lt,fan,14,60);H(lt,fan,14,-60);
  var vn=[];for(var k=0;k<9;k++){var a=-PI*0.95+k*PI*0.9/8;vn.push([[150,186],[150+Math.cos(a)*150,186+Math.sin(a)*170]]);}clipIn(s,vn,fan,sol.slice());clipIn(s,lt,fan,sol.slice());LS(s,sol,fan.concat([fan[0]]));
  LY(s,sol,RP(144,180,156,196),1.2,90);
  var bg=[];seabed(bg,R,188,0);behind(s,bg,sol);behind(s,[waterS(R,4,296,6,182,8,1)],sol);return s;});

S('Sea squirts on a rock',['Two Siphons Each','Glass Barrels','Filtering the Tide','Cluster on the Pier Leg','Tunicates'],function(R){
  var s=[],sol=[],f=f44(R),by=RR(R,150,156),n=RI(R,6,8);
  var pos=[];for(var i=0;i<n;i++)pos.push([40+i*220/(n-1)+RR(R,-8,8),by-RR(R,0,24)]);pos.sort(function(a,b){return b[1]-a[1];});
  pos.forEach(function(p,i){var w=RR(R,13,18),h=RR(R,40,62),lean=RR(R,-0.25,0.25),x=p[0],b=p[1]+10;
    var body=rot([[x-w,b],[x-w*1.1,b-h*0.5],[x-w*0.8,b-h],[x+w*0.8,b-h],[x+w*1.1,b-h*0.5],[x+w,b]],x,b,lean);
    var s1=rot(EP(x-w*0.35,b-h-4,w*0.35,3),x,b,lean),s2=rot(EP(x+w*0.5,b-h*0.7,3,w*0.3),x,b,lean);
    var tube1=rot([[x-w*0.65,b-h],[x-w*0.65,b-h-4],[x-w*0.05,b-h-4],[x-w*0.05,b-h]],x,b,lean);LY(s,sol,s1,0);LY(s,sol,tube1,0);LY(s,sol,s2,0);
    var gut=rot(blob([[x-w*0.4,b-h*0.2],[x-w*0.2,b-h*0.55],[x+w*0.3,b-h*0.5],[x+w*0.35,b-h*0.2]],4),x,b,lean);LY(s,sol,gut,1.2,45);
    var st=rot(rows(x-w*0.9,x+w*0.9,b-h*0.85,b-h*0.6,3),x,b,lean);clipIn(s,[st],body,sol.slice());LY(s,sol,body,0);});
  // rock and weed
  var rk=blob([[4,by+8],[60,by-4],[150,by-10],[240,by-6],[296,by+6],[296,196],[4,196]],4);var rh=[];H(rh,rk,3.4,25);clipIn(s,rh,rk,sol.slice());LY(s,sol,rk,0);
  for(var j=0;j<3;j++){var wx=RR(R,20,280);LS(s,sol,wave(wx,wx+2,by,0,1,0).concat(curve([[wx,by],[wx+RR(R,-20,20),by-60],[wx+RR(R,-30,30),by-110]],6)));}
  behind(s,[waterS(R,4,296,6,by-6,RR(R,7,8),1)],sol);return s;});

S('Blenny in its hole',['Eyebrows Up','Head Out, Tail In','Landlord of the Rock','Peering from the Pier','Tidepool Lookout'],function(R){
  var s=[],sol=[],f=f44(R),cx=150+f*RR(R,-14,14),cy=RR(R,92,100),r=RR(R,40,46);
  // the fish's face filling the hole: big eyes high, cirri, wide mouth
  var hole=EP(cx,cy,r*1.15,r*0.95);
  var ey=cy-r*0.35;[[-1],[1]].forEach(function(q){var ex=cx+q[0]*r*0.42;LY(s,sol,EP(ex,ey,r*0.24,r*0.24),0);LY(s,sol,EP(ex,ey,r*0.11,r*0.11),0.9,0);
    var ci=[[ex,ey-r*0.24],[ex-r*0.06,ey-r*0.5],[ex,ey-r*0.38],[ex+r*0.08,ey-r*0.56],[ex+r*0.06,ey-r*0.3]];LY(s,sol,ci,0);});
  var mouth=arc(cx,cy+r*0.25,r*0.42,r*0.18,0.1,PI-0.1);LS(s,sol,mouth);LS(s,sol,[[cx-r*0.4,cy+r*0.3],[cx-r*0.5,cy+r*0.26]]);
  var face=blob([[cx-r*0.95,cy+r*0.9],[cx-r*0.9,cy-r*0.1],[cx-r*0.5,cy-r*0.7],[cx+r*0.5,cy-r*0.7],[cx+r*0.9,cy-r*0.1],[cx+r*0.95,cy+r*0.9]],5);
  var bars=[];for(var k=0;k<4;k++){var y=cy+r*(0.05+k*0.2);bars.push([[cx-r,y],[cx-r*0.55,y+r*0.05]]);bars.push([[cx+r*0.55,y+r*0.05],[cx+r,y]]);}var dots=[];for(var k=0;k<8;k++)dots.push(EP(cx+RR(R,-r*0.6,r*0.6),cy+RR(R,0,r*0.7),1.4,1.4));
  clipIn(s,bars.concat(dots),face,sol.slice());clipIn(s,[face.concat([face[0]])],hole,sol.slice());sol.push(face);
  // hole rim and the rock around: barnacles and limpets
  LS(s,sol,hole.concat([hole[0]]));var rim=[];H(rim,EP(cx,cy,r*1.15,r*0.95),2,60);clipIn(s,rim,EP(cx,cy,r*1.15,r*0.95),sol.slice());
  sol.push(hole);
  for(var i=0;i<12;i++){var bx=RR(R,10,290),byy=RR(R,10,190);if(Math.hypot((bx-cx)/1.4,byy-cy)<r*1.3)continue;var rr=RR(R,5,10);
    if(i%3)LY(s,sol,[[bx-rr,byy+rr*0.6],[bx-rr*0.4,byy-rr*0.6],[bx+rr*0.4,byy-rr*0.6],[bx+rr,byy+rr*0.6]],0),LS(s,sol,[[bx-rr*0.3,byy-rr*0.6],[bx,byy],[bx+rr*0.3,byy-rr*0.6]]);
    else LY(s,sol,EP(bx,byy,rr,rr*0.7),0),LS(s,sol,spiral(bx,byy,0.5,rr*0.7,1.5,0));}
  var rk=[];H(rk,RP(4,4,296,196),4,35);behind(s,rk,sol);return s;});

S('Chiton on a rock',['Eight Plates of Armour','Clamped to the Rock','Coat-of-Mail Shell','Low Tide Grazer','Girdle and Valves'],function(R){
  var s=[],sol=[],f=f44(R),cx=150+f*RR(R,-14,14),cy=RR(R,96,104),a=f*RR(R,-0.25,-0.05),L=104,W=52;
  // eight overlapping valves inside a bristly girdle
  var body=rot(EP(cx,cy,L*0.86,W*0.78),cx,cy,a);var segs=[];for(var i=1;i<8;i++){var x=cx-L*0.86+i*L*0.215;segs.push(arc(x,cy,9,W*0.8,-PI/2,PI/2));}
  segs=segs.map(function(st){return rot(st.map(function(p){return [cx+(p[0]-cx)*f,p[1]];}),cx,cy,a);});var ridge=rot([[cx-L*0.8,cy],[cx+L*0.8,cy]],cx,cy,a);
  var hl=[];H(hl,rot(RP(cx-L,cy+W*0.25,cx+L,cy+W),cx,cy,a),1.8,f*30);clipIn(s,segs.concat([ridge]).concat(hl),body,sol.slice());LY(s,sol,body,0);
  var gird=rot(EP(cx,cy,L,W),cx,cy,a);var br=[];for(var k=0;k<60;k++){var t=k/60*TAU;br.push([cx+Math.cos(t)*L*0.9,cy+Math.sin(t)*W*0.84],[cx+Math.cos(t+0.03)*L*0.99,cy+Math.sin(t+0.03)*W*0.98]);}clipIn(s,[rot(br,cx,cy,a)],gird,sol.slice());LY(s,sol,gird,0);
  // limpets, barnacles and wrack around it
  for(var i=0;i<7;i++){var bx=RR(R,14,286),by=RR(R,14,186);if(Math.hypot((bx-cx)/1.6,by-cy)<W*1.3)continue;var r=RR(R,7,12);
    if(i%2){LY(s,sol,EP(bx,by,r,r*0.8),0);LS(s,sol,spiral(bx,by,0.6,r*0.7,1.6,0).map(function(p){return [p[0],by+(p[1]-by)*0.8];}));}else{LY(s,sol,[[bx-r,by+r*0.5],[bx-r*0.4,by-r*0.6],[bx+r*0.4,by-r*0.6],[bx+r,by+r*0.5]],0);LS(s,sol,[[bx-r*0.35,by-r*0.6],[bx,by],[bx+r*0.35,by-r*0.6]]);}}
  var wx=150-f*RR(R,100,115);for(var k=0;k<3;k++)LY(s,sol,blob([[wx,196],[wx+k*10-12,140],[wx+k*14-6,90+k*10],[wx+k*8+4,140],[wx+8,196]],4),k===1?2:0,80);
  // the rock: cracks and pitted texture
  var rk=[];for(var y=8;y<196;y+=RR(R,6,8)){var ln=[];for(var x=4;x<=296;x+=RR(R,8,18))ln.push([Math.min(296,x),y+RR(R,-2,2)]);ln.push([296,y]);rk.push(ln);}behind(s,[serp(rk)],sol);return s;});

S('Scorpionfly on a leaf',['Tail Like a Scorpion','Spotted Wings','Long-Beaked Visitor','Harmless Sting','Nettle Bed in June'],function(R){
  var s=[],sol=[],f=f44(R),cx=150+f*RR(R,-14,14),cy=RR(R,92,100);
  // spotted wings held flat
  [[-1],[1]].forEach(function(q){var sd=q[0],wing=[[cx+f*12,cy+sd*4],[cx-f*20,cy+sd*40],[cx-f*84,cy+sd*42],[cx-f*96,cy+sd*28],[cx-f*40,cy+sd*10]];
    var sp=[];for(var k=0;k<5;k++)sp.push(EP(cx-f*(18+k*16),cy+sd*(22+(k%2)*8),4,3.4));var vn=[[cx+f*8,cy+sd*6],[cx-f*90,cy+sd*32]];clipIn(s,sp.concat([vn]),wing,sol.slice());LY(s,sol,wing,0);});
  // head with long beak, eyes, antennae
  LY(s,sol,[[cx+f*28,cy-6],[cx+f*60,cy+12],[cx+f*56,cy+16],[cx+f*26,cy+6]],1,0);LY(s,sol,EP(cx+f*24,cy,9,9),0);LY(s,sol,EP(cx+f*26,cy-4,4,4),0.9,0);
  LS(s,sol,curve([[cx+f*26,cy-8],[cx+f*40,cy-40],[cx+f*70,cy-56]],6));LS(s,sol,curve([[cx+f*22,cy-8],[cx+f*28,cy-44],[cx+f*48,cy-66]],6));
  // thorax and the up-curled tail with its bulb
  LY(s,sol,EP(cx+f*6,cy,12,9),1.4,90);var tail=curve([[cx-f*6,cy],[cx-f*40,cy-4],[cx-f*70,cy-30],[cx-f*58,cy-58],[cx-f*40,cy-60]],8);var tt=tube(tail,function(u){return 7-u*3.2;});
  var rings=[];for(var i=2;i<tail.length-2;i+=3){var p=tail[i],q=tail[i+1],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1;rings.push([[p[0]-dy/l*7,p[1]+dx/l*7],[p[0]+dy/l*7,p[1]-dx/l*7]]);}clipIn(s,rings,tt.P,sol.slice());
  LY(s,sol,EP(cx-f*38,cy-62,7,6),1.2,0);LY(s,sol,[[cx-f*32,cy-64],[cx-f*24,cy-72],[cx-f*30,cy-60]],0);LY(s,sol,tt.P,0);
  // legs
  for(var i=0;i<3;i++){LS(s,sol,[[cx+f*(10-i*8),cy+6],[cx+f*(14-i*10),cy+26],[cx+f*(8-i*12),cy+36]]);}
  // the leaf: big, veined, with a bite out
  var lp=[[10,cy+50],[60,cy+20],[160,cy+10],[260,cy+26],[294,cy+46],[250,cy+80],[150,cy+92],[60,cy+82]];var leaf=blob(lp,6);var vv=[];vv.push(curve([[10,cy+50],[150,cy+52],[294,cy+46]],8));for(var k=0;k<7;k++){var x=40+k*36;vv.push([[x,cy+51],[x+22,cy+24+(k%2)*4]]);vv.push([[x,cy+51],[x+22,cy+80]]);}
  clipIn(s,vv,leaf,sol.slice());LY(s,sol,leaf,0);
  var bg=[];var lv2=blob([[4,4],[90,10],[120,50],[60,70],[4,60]],5);bg.push(lv2.concat([lv2[0]]));H(bg,lv2,3,50);var lv3=blob([[296,4],[210,8],[200,40],[296,56]],5);bg.push(lv3.concat([lv3[0]]));H(bg,lv3,3,-50);
  bg.push(rows(4,296,cy+96,196,6));behind(s,bg,sol);behind(s,[rows(4,296,6,196,RR(R,9,11))],sol);return s;});

S('Click beetle on a stem',['Flip and Snap','Long and Ridged','Up the Grass Blade','Spring in the Back','Midsummer Meadow'],function(R){
  var s=[],sol=[],f=f44(R),cx=150+f*RR(R,-6,6),cy=RR(R,96,102),a=f*RR(R,-0.55,-0.4);
  // the stem it climbs
  var st=[[cx+f*10,196],[cx+f*4,120],[cx-f*10,40],[cx-f*14,4]];var stem=tube(curve(st,8),function(){return 4;});
  // beetle: long ridged elytra, pronotum with sharp back corners, head and antennae
  var L=74,W=20;function T(P){return rot(P,cx,cy,a);}
  [[-1],[1]].forEach(function(q){var sd=q[0];for(var i=0;i<3;i++){var x=cx+L*(0.38-i*0.24);LS(s,sol,T([[x,cy+sd*W*0.8],[x+10,cy+sd*W*1.5],[x+4,cy+sd*W*2.0]]));}
    LS(s,sol,T(curve([[cx+L*1.04,cy+sd*5],[cx+L*1.3,cy+sd*16],[cx+L*1.45,cy+sd*12]],6)));});
  var hd=T(EP(cx+L*1.0,cy,9,8));LY(s,sol,hd,1.2,0);
  var pr=T([[cx+L*0.92,cy-W*0.7],[cx+L*0.5,cy-W*1.1],[cx+L*0.48,cy+W*1.1],[cx+L*0.92,cy+W*0.7]]);LY(s,sol,pr,1.4,90);
  var ely=T([[cx+L*0.48,cy-W],[cx-L*0.2,cy-W*1.05],[cx-L*0.9,cy-W*0.4],[cx-L*0.95,cy],[cx-L*0.9,cy+W*0.4],[cx-L*0.2,cy+W*1.05],[cx+L*0.48,cy+W]]);
  var rd=[];for(var k=-3;k<=3;k++)rd.push(T([[cx+L*0.46,cy+k*W*0.28],[cx-L*0.88,cy+k*W*0.12]]));clipIn(s,rd,ely,sol.slice());LY(s,sol,ely,0);
  LY(s,sol,stem.P,0);
  // grass blades and a flower head
  var gr=[];for(var i=0;i<14;i++){var x=RR(R,8,292);if(Math.abs(x-cx)<40)continue;var h=RR(R,60,150),c=curve([[x,196],[x+RR(R,-10,10),196-h*0.6],[x+RR(R,-30,30),196-h]],6);var t2=tube(c,function(u){return 3*(1-u)+0.4;});gr.push(t2.P.concat([t2.P[0]]));}
  var fx=150-f*RR(R,90,110),fy=RR(R,40,60);LY(s,sol,EP(fx,fy,14,10),1.2,0);for(var k=0;k<12;k++){var an=k*TAU/12;LY(s,sol,[[fx+Math.cos(an)*14,fy+Math.sin(an)*10],[fx+Math.cos(an)*30,fy+Math.sin(an)*22],[fx+Math.cos(an+0.2)*14,fy+Math.sin(an+0.2)*10]],0);}LS(s,sol,[[fx,fy+12],[fx+f*10,196]]);
  behind(s,gr,sol);behind(s,[rows(4,296,6,196,RR(R,9,11))],sol);return s;});

S('Firecrest in a spruce',['Flame on the Crown','Smallest in the Wood','Needle Gleaner','Bold Eyestripe','Winter Visitor'],function(R){
  var s=[],sol=[],f=f44(R),bx=150+f*RR(R,-20,0),b=RR(R,118,124),sz=20;
  // crown stripe
  var hc=[bx+f*sz*0.95,b-sz*2.3];LY(s,sol,[[hc[0]-f*sz*0.6,hc[1]-sz*0.3],[hc[0]+f*sz*0.1,hc[1]-sz*0.62],[hc[0]+f*sz*0.4,hc[1]-sz*0.45],[hc[0]-f*sz*0.3,hc[1]-sz*0.2]],1,0);
  song43(s,sol,R,bx,b,sz,f,{stripe:1,hg:0,bg:2.2,ta:0.5});
  // spruce sprays: combs of needles along twigs
  var tw=[[[4,b+4],[bx-f*20,b+2],[bx+f*60,b-8],[296,b-30]],[[4,b-80],[90,b-66],[180,b-90],[296,b-110]],[[4,b+60],[120,b+46],[220,b+64],[296,b+52]]];
  tw.forEach(function(pts,j){if(f<0)pts=pts.map(function(p){return [300-p[0],p[1]];});var c=curve(pts,10);var nd=[],d=1;for(var i=0;i<c.length;i++){var p=c[i],L=RR(R,7,11);nd.push(p,[p[0]-4,p[1]-L],p,[p[0]+4,p[1]+L]);}LS(s,sol,nd);LY(s,sol,tube(c,function(){return 2;}).P,0);
    if(j===1){var cx=c[Math.floor(c.length*0.6)];var cone=[[cx[0]-7,cx[1]+2],[cx[0]-8,cx[1]+30],[cx[0],cx[1]+38],[cx[0]+8,cx[1]+30],[cx[0]+7,cx[1]+2]];var sc=[];for(var y=cx[1]+6;y<cx[1]+34;y+=4)sc.push(arc(cx[0],y,7,3,0,PI));clipIn(s,sc,cone,sol.slice());LY(s,sol,cone,0);}});
  var bg=[];for(var i=0;i<4;i++){var x=20+i*86+RR(R,-10,10);conifer(bg,x,196,RR(R,120,180),RR(R,24,34));}behind(s,bg,sol);return s;});

S('Little auk on the ice',['Dovekie','Black Back, White Belly','Ice Floe Rest','Small and Stubby','Arctic Swell'],function(R){
  var s=[],sol=[],f=f44(R),x=150+f*RR(R,-20,0),b=RR(R,120,126),sz=34;
  // upright chubby auk: black head and back, white belly, stubby bill
  var hc=[x+f*sz*0.35,b-sz*2.25];var head=EP(hc[0],hc[1],sz*0.55,sz*0.5);LY(s,sol,EP(hc[0]+f*sz*0.22,hc[1]-sz*0.1,2.4,2.4),0);LY(s,sol,[[hc[0]+f*sz*0.48,hc[1]-sz*0.05],[hc[0]+f*sz*0.8,hc[1]+sz*0.06],[hc[0]+f*sz*0.48,hc[1]+sz*0.16]],0);
  var hh=[];H(hh,head,1.2,0);clipIn(s,hh,head,sol.slice());LY(s,sol,head,0);
  var body=blob([[x+f*sz*0.6,b-sz*1.9],[x+f*sz*0.8,b-sz*0.9],[x+f*sz*0.3,b-sz*0.1],[x-f*sz*0.5,b-sz*0.1],[x-f*sz*0.95,b-sz*0.7],[x-f*sz*0.7,b-sz*1.7],[x,b-sz*2.0]],5);
  var bk=[];H(bk,body.filter(function(p){return (p[0]-x)*f<sz*0.15;}).concat([[x+f*sz*0.1,b-sz*2.0]]),1.2,f*30);clipIn(s,bk,body,sol.slice());
  var wg=blob([[x-f*sz*0.1,b-sz*1.6],[x-f*sz*0.6,b-sz*1.4],[x-f*sz*0.9,b-sz*0.4],[x-f*sz*0.4,b-sz*0.8]],4);LY(s,sol,wg,0);LY(s,sol,body,0);
  LY(s,sol,[[x,b-sz*0.12],[x+f*sz*0.3,b+2],[x-f*sz*0.1,b+2]],1,0);
  // a second one asleep further back
  var x2=150-f*RR(R,85,100),b2=b+8;var b2p=blob([[x2-22,b2],[x2-26,b2-22],[x2-6,b2-38],[x2+18,b2-30],[x2+24,b2-8],[x2+10,b2]],4);var h2=[];H(h2,b2p.slice(0,3),1.4,20);clipIn(s,h2,b2p,sol.slice());LY(s,sol,b2p,0);
  // the floe: slab with snow edge, cracks, sea all around
  var floe=[[20,b+2],[110,b-4],[200,b],[280,b+4],[270,b+26],[150,b+32],[30,b+26]];var fl=[];H(fl,[[20,b+12],[280,b+12],[270,b+26],[150,b+32],[30,b+26]],2.6,0);clipIn(s,fl,floe,sol.slice());LY(s,sol,floe,0);
  for(var i=0;i<3;i++){var ix=RR(R,20,280),iy=RR(R,b+46,186);LY(s,sol,[[ix-24,iy],[ix-10,iy-6],[ix+18,iy-4],[ix+26,iy+2],[ix,iy+6]],1.4,0);}
  var bg=[];peaks(bg,R,b-40,RR(R,26,40),RI(R,3,5),3);seaSky(s,R,bg,sol,b-40);return s;});

S('Black grouse at the lek',['Lyre Tail Fanned','Dawn Display','Bubbling on the Moor','White Under, Black Over','Red Combs Raised'],function(R){
  var s=[],sol=[],f=f44(R),x=150+f*RR(R,-14,6),b=RR(R,144,150),sz=30;
  // lyre-shaped tail outer feathers curling outwards
  var tb=[x-f*sz*1.1,b-sz*1.4];[[-1],[1]].forEach(function(q){var sd=q[0];var c=curve([tb,[tb[0]-f*sz*0.6,tb[1]-sz*0.8+sd*sz*0.4],[tb[0]-f*sz*1.0,tb[1]-sz*1.6+sd*sz*0.9],[tb[0]-f*sz*0.6+sd*f*sz*0.6,tb[1]-sz*2.0+sd*sz*0.6]],8);var t=tube(c,function(u){return 5-u*2;});LY(s,sol,t.P,1.2,f*45);});
  // white undertail fan
  var fan=[];for(var k=0;k<9;k++){var a=-PI*0.95+k*PI*0.12;fan.push([tb[0]-f*Math.cos(a)*sz*0.2,tb[1]],[tb[0]+f*Math.cos(a)*sz*1.0,tb[1]+Math.sin(a)*sz*0.9]);}LS(s,sol,fan);
  var fp=scallop(tb[0],tb[1]-sz*0.3,sz*0.9,sz*0.7,9,0.12);fp.pop();LY(s,sol,fp.filter(function(p){return p[1]<tb[1]+2;}),0);
  // head with red comb (hatched), bill
  var hc=[x+f*sz*1.0,b-sz*1.6];LY(s,sol,[[hc[0]-f*sz*0.1,hc[1]-sz*0.35],[hc[0]+f*sz*0.35,hc[1]-sz*0.5],[hc[0]+f*sz*0.4,hc[1]-sz*0.25],[hc[0],hc[1]-sz*0.15]],1,0);
  eye(s,hc[0]+f*sz*0.2,hc[1]-sz*0.1,2);LY(s,sol,[[hc[0]+f*sz*0.35,hc[1]-sz*0.05],[hc[0]+f*sz*0.6,hc[1]+sz*0.1],[hc[0]+f*sz*0.35,hc[1]+sz*0.15]],0);
  var H0=EP(hc[0],hc[1],sz*0.42,sz*0.38);var hh=[];H(hh,H0,1.3,0);clipIn(s,hh,H0,sol.slice());LY(s,sol,H0,0);
  // body: dark, wing bar white
  var body=blob([[x+f*sz*1.2,b-sz*1.3],[x+f*sz*0.8,b-sz*0.5],[x-f*sz*0.6,b-sz*0.4],[x-f*sz*1.3,b-sz*1.2],[x-f*sz*0.6,b-sz*1.7],[x+f*sz*0.6,b-sz*1.7]],5);
  var bar=[[x-f*sz*0.6,b-sz*1.0],[x+f*sz*0.4,b-sz*1.05],[x+f*sz*0.4,b-sz*0.9],[x-f*sz*0.6,b-sz*0.85]];LY(s,sol,bar,0);var bh=[];H(bh,body,1.3,f*20);clipIn(s,bh,body,sol.slice());LY(s,sol,body,0);
  LS(s,sol,[[x,b-sz*0.45],[x+f*sz*0.1,b],[x+f*sz*0.4,b]]);LS(s,sol,[[x-f*sz*0.3,b-sz*0.45],[x-f*sz*0.3,b],[x,b]]);
  // rival far off, displaying too
  var x2=150-f*RR(R,100,110),b2=b-40;var r2=blob([[x2-16,b2],[x2-20,b2-14],[x2+14,b2-16],[x2+18,b2-4]],4);LY(s,sol,r2,1.4,0);LY(s,sol,scallop(x2-f*16,b2-18,12,8,7,0.12).slice(0,-1).filter(function(p){return p[1]<b2-12;}),0);
  // moor grass and heather
  var hd=[];for(var i=0;i<10;i++){var hx=RR(R,10,290);hd.push(tuft44(hx,RR(R,b+10,190),RR(R,10,18),RR(R,8,14),R));}hd.forEach(function(st){LS(s,sol,st);});
  var bg=[];plain2(s,R,bg,sol,b-30);hills(bg,R,b-30,RR(R,14,24),4);fin(s,R,bg,sol,b-32);return s;});

S('Shelduck on the mudflat',['Chestnut Belt','Knob on the Bill','Sifting the Ooze','Low Tide Pair','Pied and Bold'],function(R){
  var s=[],sol=[],f=f44(R),b=RR(R,140,146),x=150+f*RR(R,-20,0),sz=24;
  // standing shelduck: dark head, red bill with knob, chestnut chest band, pale body, dark wing stripe
  var hc=[x+f*sz*1.25,b-sz*2.7];LY(s,sol,[[hc[0]+f*sz*0.35,hc[1]-sz*0.2],[hc[0]+f*sz*0.55,hc[1]-sz*0.42],[hc[0]+f*sz*0.7,hc[1]-sz*0.2],[hc[0]+f*sz*1.1,hc[1]+sz*0.1],[hc[0]+f*sz*0.4,hc[1]+sz*0.15]],0);
  eye(s,hc[0]+f*sz*0.1,hc[1]-sz*0.12,1.8);var H0=EP(hc[0],hc[1],sz*0.45,sz*0.42);var hh=[];H(hh,H0,1.2,0);clipIn(s,hh,H0,sol.slice());LY(s,sol,H0,0);
  var nk=[[hc[0]-f*sz*0.3,hc[1]+sz*0.3],[x+f*sz*0.6,b-sz*1.6],[x+f*sz*1.3,b-sz*1.5],[hc[0]+f*sz*0.3,hc[1]+sz*0.35]];var nh=[];H(nh,nk,1.3,0);clipIn(s,nh,nk,sol.slice());LY(s,sol,nk,0);
  var band=[[x+f*sz*0.3,b-sz*1.6],[x+f*sz*1.3,b-sz*1.5],[x+f*sz*1.3,b-sz*1.15],[x+f*sz*0.3,b-sz*1.25]];LY(s,sol,band,1.4,f*60);
  var body=blob([[x+f*sz*1.4,b-sz*1.2],[x+f*sz*0.9,b-sz*0.55],[x-f*sz*0.6,b-sz*0.55],[x-f*sz*1.7,b-sz*1.05],[x-f*sz*0.9,b-sz*1.6],[x+f*sz*0.6,b-sz*1.65]],5);
  var ws=[[x-f*sz*1.6,b-sz*1.1],[x+f*sz*0.2,b-sz*1.4],[x+f*sz*0.2,b-sz*1.2],[x-f*sz*1.5,b-sz*0.95]];LY(s,sol,ws,1.2,0);LY(s,sol,body,0);
  LS(s,sol,[[x,b-sz*0.6],[x+f*sz*0.1,b],[x+f*sz*0.45,b]]);LS(s,sol,[[x-f*sz*0.4,b-sz*0.6],[x-f*sz*0.4,b],[x-f*sz*0.05,b]]);
  // footprints and worm casts
  for(var i=0;i<5;i++){var px=x-f*(40+i*20),py=b+8+(i%2)*6;LS(s,sol,[[px-4,py+3],[px,py],[px+4,py+3],[px,py],[px,py+5]]);}
  for(var i=0;i<6;i++){var wx=RR(R,10,290),wy=RR(R,b+16,190);LS(s,sol,spiral(wx,wy,0.5,4,1.6,0));}
  // channels in the mud, distant sea wall
  var mud=[];for(var y=b-10;y<196;y+=RR(R,6,8))mud.push(wave(4,296,y,1.2,RR(R,40,70),y));var ch=[];ch.push(curve([[4,b+30],[100,b+20],[200,b+40],[296,b+28]],8));ch.push(curve([[4,b+36],[100,b+26],[200,b+46],[296,b+34]],8));
  behind(s,ch,sol);behind(s,[serp(mud)],sol);var bg=[];bg.push([[4,b-14],[296,b-14]]);H(bg,RP(4,b-20,296,b-14),2,0);fin(s,R,bg,sol,b-20);return s;});

// ---- batch 44 chunk C: plants, trees, places and weather ----
S('Tree fern in a gully',['Older Than the Hills','Fronds Unfurling','Wet Gully Light','Shaggy Trunk','Under the Canopy'],function(R){
  var s=[],sol=[],f=f44(R),tx=150+f*RR(R,-20,10),top=RR(R,62,70),gb=RR(R,170,176);
  // fiddleheads at the crown
  LS(s,sol,spiral(tx+f*6,top-14,1,7,1.6,0));LS(s,sol,spiral(tx-f*10,top-10,1,6,1.5,2));
  // fronds radiating and arching from the crown
  var n=RI(R,9,11);for(var i=0;i<n;i++){var a=-PI+0.15+i*(PI-0.3)/(n-1)+RR(R,-0.06,0.06),L=RR(R,90,120),tip=[tx+Math.cos(a)*L,top+Math.sin(a)*L*0.45+Math.abs(Math.cos(a))*L*0.55],c=[tx+Math.cos(a)*L*0.5,top+Math.sin(a)*L*0.7];
    LS(s,sol,fern([tx,top],c,tip,Math.max(26,L*0.55)));}
  // shaggy trunk with old frond bases
  var T=[[tx-11,gb],[tx-9,top],[tx+9,top],[tx+12,gb]];var sh=[];for(var y=top+6;y<gb;y+=7)sh.push([[tx-11,y],[tx-4,y+5],[tx+3,y],[tx+11,y+5]]);clipIn(s,sh,T,sol.slice());LY(s,sol,T,0);
  // gully: rock walls both sides, stream at the foot, mossy boulders
  var st=[];for(var y=gb+6;y<196;y+=6)st.push(wave(60,240,y,1.2,12,y));LS(s,sol,serp(st));
  lumps(s,sol,R,20,110,gb+10,3,12,1.6);lumps(s,sol,R,190,280,gb+12,3,11,1.6);
  var L1=blob([[4,4],[70,4],[60,80],[80,150],[40,gb+6],[4,gb+6]],4),R1=blob([[296,4],[230,4],[240,70],[220,140],[260,gb+6],[296,gb+6]],4);var hL=[];H(hL,L1,4.2,70);clipIn(s,hL,L1,sol.slice());LY(s,sol,L1,0);var hR=[];H(hR,R1,4.2,-70);clipIn(s,hR,R1,sol.slice());LY(s,sol,R1,0);
  var bg=[];for(var i=0;i<3;i++){var x=90+i*60;bg.push(fern([x,gb],[x+RR(R,-10,10),gb-40],[x+RR(R,-30,30),gb-70],40));}behind(s,bg,sol);behind(s,[rows(4,296,6,gb,RR(R,10,11.5))],sol);return s;});

S('Kentia palm in a pot',['Parlour Palm','Arching Fronds','Hotel Lobby Corner','Conservatory Light','Green All Winter'],function(R){
  var s=[],sol=[],f=f44(R),cx=150+f*RR(R,-10,10),py=RR(R,128,134);
  // stiff pinnate fronds radiating from the crown
  var n=RI(R,9,11);for(var i=0;i<n;i++){var a=-PI+0.1+i*(PI-0.2)/(n-1)+RR(R,-0.05,0.05),L=RR(R,88,112),tip=[cx+Math.cos(a)*L*1.2,py-14+Math.sin(a)*L*0.85+Math.abs(Math.cos(a))*28],c=lerp([cx,py-16],tip,0.5);c=[c[0],c[1]-14];
    var sp=quad([cx,py-16],c,tip,18),p=[];for(var k=1;k<sp.length;k++){var q=sp[k],dx=sp[k][0]-sp[k-1][0],dy=sp[k][1]-sp[k-1][1],l=Math.hypot(dx,dy)||1,w=14*(1-k/sp.length)+3;p.push(q,[q[0]-dy/l*w+dx/l*w*0.7,q[1]+dx/l*w+dy/l*w*0.7],q,[q[0]+dy/l*w+dx/l*w*0.7,q[1]-dx/l*w+dy/l*w*0.7],q);}LS(s,sol,[[cx,py-16]].concat(p));}
  // the scaly trunk (pineapple pattern) above the pot rim
  var T=[[cx-22,py+6],[cx-20,py-20],[cx+20,py-20],[cx+22,py+6]];var dm=[];H(dm,T,4,90);clipIn(s,dm,T,sol.slice());LY(s,sol,T,0);
  // terracotta pot with rim
  var pot=[[cx-40,py+10],[cx+40,py+10],[cx+30,py+60],[cx-30,py+60]];var ph=[];H(ph,pot.slice(1,3).concat([[cx+10,py+60],[cx+16,py+10]]),1.8,80);clipIn(s,ph,pot,sol.slice());LY(s,sol,pot,0);LY(s,sol,RP(cx-46,py-2,cx+46,py+10),1.4,0);
  LY(s,sol,EP(cx,py+62,44,5),0);
  // watering can and a smaller pot
  var wx=150-f*RR(R,95,110);LY(s,sol,[[wx-20,py+60],[wx-20,py+24],[wx+20,py+24],[wx+20,py+60]],2,90);LY(s,sol,[[wx+20,py+44],[wx+52*1,py+14],[wx+56,py+18],[wx+22,py+52]].map(function(p){return [wx+(p[0]-wx)*f*-1*-1,p[1]];}),0);LS(s,sol,arc(wx,py+24,16,16,PI,TAU));
  var sx=150+f*RR(R,95,110);LY(s,sol,[[sx-16,py+40],[sx+16,py+40],[sx+12,py+62],[sx-12,py+62]],1.6,80);LY(s,sol,RP(sx-18,py+34,sx+18,py+40),0);for(var k=0;k<4;k++)LS(s,sol,[[sx,py+34],[sx+(k-1.5)*10,py+12-(k%2)*8]]);
  // conservatory: window grid behind, tiled floor
  var g=[];for(var x=4;x<=296;x+=36)g.push([[x,4],[x,py+30]]);g.push([[4,py+30],[296,py+30]]);for(var y=20;y<py+30;y+=40)g.push([[4,y],[296,y]]);behind(s,g,sol);
  var fl=[];floorS(fl,R,py+62,RI(R,12,14));behind(s,fl,sol);return s;});

S('Ferryman\'s cottage on a river',['Ring for the Ferry','Bell on the Landing','Across for a Penny','Roses by the River','Waiting on the Far Bank'],function(R){
  var s=[],sol=[],f=f44(R),gy=RR(R,128,134),cx=150-f*RR(R,50,60);
  // the ferry punt at the landing stage, chain across the river, bell on a post
  var lx=150+f*RR(R,60,75),py=gy+58;var punt=[[lx-50,py-6],[lx+50,py-6],[lx+44,py+6],[lx-44,py+6]];var pp=[];for(var x=lx-40;x<lx+44;x+=8)pp.push([[x,py-6],[x,py+6]]);clipIn(s,pp,punt,sol.slice());LY(s,sol,punt,0);LS(s,sol,[[lx-50,py-6],[lx-50,py-14],[lx+50,py-14],[lx+50,py-6]]);
  LS(s,sol,[[lx-60,py-10],[4,py-14]]);LS(s,sol,[[lx+60,py-10],[296,py-6]]);LY(s,sol,RP(lx-70,gy+2,lx-50,gy+50),2,0);
  var bp=lx-f*80;LY(s,sol,RP(bp-3,gy-40,bp+3,gy+4),0);LY(s,sol,RP(bp-3,gy-44,bp+18*f-3*f,gy-40).map(function(p){return p;}),0);LY(s,sol,bellP(bp+f*14,gy-26,12,4,7,2),1.2,90);
  // cottage: hipped roof, chimneys, door, bay window, porch
  var w=78,h=56,top=gy-h;var roof=[[cx-w-6,top],[cx-w+28,top-34],[cx+w-28,top-34],[cx+w+6,top]];var tl=[];for(var y=top-30;y<top;y+=5)tl.push([[cx-w,y],[cx+w,y]]);clipIn(s,tl,roof,sol.slice());
  LY(s,sol,RP(cx+f*30-6,top-50,cx+f*30+6,top-26),0);LY(s,sol,RP(cx-f*30-6,top-48,cx-f*30+6,top-26),0);LY(s,sol,roof,0);
  win(s,cx-f*48,top+12,22,18,0);win(s,cx+f*28,top+12,22,18,0);LY(s,sol,RP(cx-10,gy-34,cx+10,gy),1.4,90);LY(s,sol,[[cx-18,gy-34],[cx,gy-46],[cx+18,gy-34]],0);
  var wl=[];A(wl,brickS(cx-w,top,cx+w,gy,12,6));clipIn(s,[wl],RP(cx-w,top,cx+w,gy),sol.slice());LY(s,sol,RP(cx-w,top,cx+w,gy),0);
  // rose bushes and fence
  for(var i=0;i<3;i++){var bx=cx-w+20+i*58;bush(s,sol,R,bx,gy+4,16,20,2);}LS(s,sol,comb(cx-w-10,cx+w+10,gy+8,10,8));
  // canal water and towpath
  var bg=[];bg.push([[4,gy+4],[296,gy+4]]);bg.push(waterS(R,4,296,gy+52,195,RR(R,6,7),1));bg.push([[4,gy+48],[296,gy+48]]);H(bg,RP(4,gy+8,296,gy+48),3.6,f*20);
  hills(bg,R,gy-4,RR(R,20,30),5);fin(s,R,bg,sol,gy-6);return s;});

S('Holm oak by a wall',['Evergreen in December','Dark Dome of Leaves','Shade on the Bench','Old Garden Wall','Holly-Leaved Oak'],function(R){
  var s=[],sol=[],f=f44(R),tx=150+f*RR(R,-20,10),gy=RR(R,160,166);
  // bench under the tree
  var bx=tx+f*RR(R,50,60);LY(s,sol,RP(bx-30,gy-20,bx+30,gy-16),0);LY(s,sol,RP(bx-30,gy-36,bx+30,gy-26),1.2,0);LS(s,sol,[[bx-26,gy-16],[bx-26,gy]]);LS(s,sol,[[bx+26,gy-16],[bx+26,gy]]);
  // trunk, branches, dense crown in lobes
  var T=[[tx-14,gy],[tx-10,gy-60],[tx-30,gy-90],[tx-22,gy-92],[tx,gy-70],[tx+20,gy-96],[tx+28,gy-92],[tx+10,gy-60],[tx+16,gy]];var bk=[];for(var y=gy-58;y<gy;y+=6)bk.push(wave(tx-14,tx+16,y,1,6,y));clipIn(s,bk,T,sol.slice());LY(s,sol,T,1.8,f*80);
  var lobes=[[tx,gy-126,84,52],[tx-74,gy-104,40,30],[tx+76,gy-100,42,30]];lobes.forEach(function(l){crown44(s,sol,R,l[0],l[1],l[2],l[3],2.6,f*40);});
  // the wall with coping and a gate
  var wy=gy-34;var wb=[];A(wb,brickS(4,wy,296,gy,22,8));clipIn(s,[wb],RP(4,wy,296,gy),sol.slice());LY(s,sol,RP(4,wy,296,gy),0);LY(s,sol,RP(4,wy-6,296,wy),1.4,0);
  var bg=[];gnd(bg,R,gy);fin(s,R,bg,sol,gy-1);return s;});

S('Sweet chestnut with twisted bark',['Spiral Grain','Four Hundred Winters','Husks Underfoot','Corkscrew Trunk','Parkland Giant'],function(R){
  var s=[],sol=[],f=f44(R),tx=150+f*RR(R,-10,10),gy=RR(R,172,178);
  // husks on the ground
  for(var i=0;i<5;i++){var hx=RR(R,20,280),hy=gy+RR(R,6,18);if(Math.abs(hx-tx)<50)continue;LY(s,sol,EP(hx,hy,6,4),0);LS(s,sol,spikes(arc(hx,hy,7,5,PI,TAU),2,3,1));}
  // massive trunk with spiral ridges
  var w0=48,w1=30,top=gy-96;var T=[[tx-w0-10,gy],[tx-w0,gy-20],[tx-w1,top],[tx+w1,top],[tx+w0,gy-20],[tx+w0+12,gy]];
  var rg=[];for(var k=-6;k<=8;k++){var x0=tx+k*12;rg.push(curve([[x0,gy],[x0+f*20,gy-40],[x0+f*40,gy-80],[x0+f*52,top]],8));}clipIn(s,[serp(rg)],T,sol.slice());var sd=[];H(sd,[[tx+w1*0.4,top],[tx+w1,top],[tx+w0,gy-20],[tx+w0+12,gy],[tx+w0*0.5,gy]],2.2,80);clipIn(s,sd,T,sol.slice());LY(s,sol,T,0);
  // big bare limbs spreading and forking
  var br=[];[[-1,-2.5],[-1,-2.0],[1,-0.7],[1,-1.15],[-1,-1.6]].forEach(function(q,i){var a=q[1]+RR(R,-0.1,0.1),p=[tx+q[0]*w1*0.7,top+6];branch44(br,p,a,RR(R,38,48),5,R,0.38);});
  br.forEach(function(sg,i){var d=sg[1][0]-sg[0][0],e=sg[1][1]-sg[0][1],l=Math.hypot(d,e)||1,w=Math.max(0.6,l*0.12);if(l>16)LY(s,sol,[[sg[0][0]-e/l*w,sg[0][1]+d/l*w],[sg[1][0]-e/l*w*0.7,sg[1][1]+d/l*w*0.7],[sg[1][0]+e/l*w*0.7,sg[1][1]-d/l*w*0.7],[sg[0][0]+e/l*w,sg[0][1]-d/l*w]],0);else LS(s,sol,sg);});
  // parkland: distant trees, ground
  var bg=[];gnd(bg,R,gy);for(var i=0;i<4;i++){var x=RR(R,10,290);if(Math.abs(x-tx)<90)continue;bg.push(scallop(x,gy-24,16,14,7,0.1).filter(function(p){return p[1]<=gy-12;}));bg.push([[x,gy-12],[x,gy]]);}fin(s,R,bg,sol,gy-1);return s;});

S('Hornbeam hedge in winter',['Brown Leaves Kept','Clipped Arch','To the Kitchen Garden','Rustle in the Frost','Green Again by May'],function(R){
  var s=[],sol=[],f=f44(R),gy=RR(R,166,172),hy=RR(R,52,60),ax=150+f*RR(R,-30,30);
  // path through the arch, gate
  var path=[[ax-24,gy],[ax+24,gy],[ax+60,196],[ax-60,196]];var ph=[];for(var y=gy+6;y<196;y+=6)ph.push([[ax-60,y],[ax+60,y]]);clipIn(s,ph,path,sol.slice());LS(s,sol,[[ax-24,gy],[ax-60,196]]);LS(s,sol,[[ax+24,gy],[ax+60,196]]);
  var gate=RP(ax-20,gy-50,ax+20,gy);var gb=[];for(var x=ax-16;x<ax+20;x+=6)gb.push([[x,gy-50],[x,gy]]);gb.push([[ax-20,gy-26],[ax+20,gy-26]]);clipIn(s,gb,gate,sol.slice());LY(s,sol,gate,0);
  // the hedge: clipped block with arched opening, kept dry leaves as little zigzags
  var arch=[[ax-30,gy],[ax-30,gy-60]].concat(arc(ax,gy-60,30,30,PI,TAU)).concat([[ax+30,gy]]);var beyond=[];beyond.push(rows(ax-30,ax+30,gy-90,gy,6));clipIn(s,beyond,arch.slice(0,-1).concat([[ax+30,gy],[ax-30,gy]]),sol.slice());LY(s,sol,arch,0);
  var hedge=[[4,gy],[4,hy],[296,hy],[296,gy]];var lv=[];for(var y=hy+5;y<gy;y+=7){var row=[];for(var x=6+((y/7)%2)*5;x<294;x+=10)row.push([x,y],[x+3,y-3],[x+6,y],[x+3,y+2]);lv.push(row);}clipIn(s,lv,hedge,sol.slice());LY(s,sol,hedge,0);
  LS(s,sol,[[4,hy+4],[296,hy+4]]);
  // topiary ball finials and a robin on top
  [[ax-50,1],[ax+50,1]].forEach(function(p){LY(s,sol,EP(p[0],hy-14,12,12),2,45);LY(s,sol,RP(p[0]-4,hy-4,p[0]+4,hy),0);});
  var rx=150-f*RR(R,90,110);song43(s,sol,R,rx,hy,8,f,{bg:1.6});
  var bg=[];gnd(bg,R,gy);fin(s,R,bg,sol,hy-1);return s;});

S('Guelder rose berries',['Glass Beads in the Hedge','Translucent Red','Maple-Shaped Leaves','Winter Larder','Hedgerow in December'],function(R){
  var s=[],sol=[],f=f44(R);
  // three drooping clusters of glossy berries with highlights
  var cl=[[150+f*RR(R,-20,0),RR(R,90,100),1],[150-f*RR(R,80,95),RR(R,60,70),0.8],[150+f*RR(R,80,95),RR(R,120,130),0.85]];
  cl.forEach(function(c){var x=c[0],y=c[1],k=c[2],n=RI(R,9,12),stems=[];for(var i=0;i<n;i++){var a=-PI/2+RR(R,-1.2,1.2),d=RR(R,10,26)*k,bx=x+Math.cos(a)*d*1.2,by=y+24*k+Math.abs(Math.sin(a))*d*0.6+RR(R,0,14)*k,r=RR(R,5,6.5)*k;
      LY(s,sol,arc(bx-r*0.3,by-r*0.3,r*0.4,r*0.4,PI,PI*1.6),0);var B=EP(bx,by,r,r);shadeE(s,bx,by,r,r,1,70,1,0.3);LY(s,sol,B,0);stems.push([[bx,by-r],[x,y]]);}
    stems.forEach(function(st){LS(s,sol,st);});});
  // three-lobed leaves, some turned
  for(var i=0;i<6;i++){var lx=RR(R,20,280),ly=RR(R,20,180),sz=RR(R,20,28),a=RR(R,0,TAU);var P=[];for(var k=0;k<=36;k++){var t=k/36*TAU,r=sz*(0.6+0.4*Math.abs(Math.cos(t*1.5)));P.push([lx+Math.cos(t+a)*r,ly+Math.sin(t+a)*r]);}P.pop();
    var vn=[];for(var k=0;k<3;k++){var an=a+k*TAU/3;vn.push([[lx,ly],[lx+Math.cos(an)*sz,ly+Math.sin(an)*sz]]);}clipIn(s,vn,P,sol.slice());LY(s,sol,P,i%3===0?2:0,RR(R,20,70));}
  // twigs
  var tw=[[[4,40],[80,60],[150,70],[220,90],[296,110]],[[150,70],[170,30],[190,4]]];if(f<0)tw=tw.map(function(t){return t.map(function(p){return [300-p[0],p[1]];});});tw.forEach(function(t){LY(s,sol,tube(curve(t,8),function(u){return 3-u*1.2;}).P,1.2,60);});
  behind(s,[rows(4,296,6,196,RR(R,7.5,9))],sol);return s;});

S('Wintersweet on a branch',['Scent on Bare Wood','Waxy Yellow Bells','January Perfume','Before the Leaves','Purple Hearts Inside'],function(R){
  var s=[],sol=[],f=f44(R);
  // bare twigs; small waxy flowers hanging along them
  var tw=[];var main=curve([[4,RR(R,150,170)],[90,RR(R,120,130)],[180,RR(R,80,95)],[296,RR(R,40,60)]],10);tw.push(main);
  for(var k=0;k<4;k++){var p=main[Math.floor(main.length*(0.18+k*0.2))];tw.push(curve([p,[p[0]+RR(R,10,30),p[1]-RR(R,30,50)],[p[0]+RR(R,20,50),p[1]-RR(R,60,90)]],8));tw.push(curve([p,[p[0]+RR(R,10,30),p[1]+RR(R,20,30)],[p[0]+RR(R,30,60),p[1]+RR(R,30,50)]],8));}
  if(f<0)tw=tw.map(function(t){return t.map(function(p){return [300-p[0],p[1]];});});
  tw.forEach(function(t,j){for(var i=4;i<t.length-2;i+=RI(R,6,9)){var p=t[i],fx=p[0]+RR(R,-3,3),fy=p[1]+4;
      LY(s,sol,EP(fx,fy+9,2.4,2),0);LY(s,sol,bellP(fx,fy+8,11,3,6,1.5),0);LS(s,sol,[[fx,fy-3],[fx-3,fy+6]]);LS(s,sol,[[fx,fy-3],[fx+3,fy+6]]);LS(s,sol,[[fx,fy-4],p]);}});
  tw.forEach(function(t,j){LY(s,sol,tube(t,function(u){return (j?2.2:4)*(1-u*0.5);}).P,j?0:1.4,70);});
  // a garden wall behind and a second branch out of focus
  var bg=[];A(bg,bricks(4,110,296,196,30,12));behind(s,bg,sol);behind(s,[rows(4,296,6,108,RR(R,8,9))],sol);return s;});

S('Ropewalk by the harbor',['Quarter Mile of Rope','Three Strands, One Twist','Long Shed, Low Roof','Walking Backwards','Hemp for the Fleet'],function(R){
  var s=[],sol=[],f=f44(R),gy=RR(R,160,166);
  // the long shed receding: roof, wall with small windows
  var vx=150+f*RR(R,90,110),vy=RR(R,80,90),nx=150-f*140;function P(x,y){return lerp([x,y],[vx,vy],0);}
  var near=nx,farx=vx-f*6;var rT=[[near,gy-110],[farx,vy-6]],rB=[[near,gy-80],[farx,vy+2]],wB=[[near,gy],[farx,vy+14]];
  var roof=[rT[0],rT[1],rB[1],rB[0]];var tl=[];for(var k=1;k<12;k++){var t=Math.pow(k/12,0.7);tl.push([lerp(rT[0],rT[1],t),lerp(rB[0],rB[1],t)]);}clipIn(s,tl,roof,sol.slice());LY(s,sol,roof,0);
  var wall=[rB[0],rB[1],wB[1],wB[0]];for(var k=0;k<7;k++){var t=Math.pow(k/7,0.7),a=lerp(rB[0],rB[1],t+0.03),b=lerp(wB[0],wB[1],t+0.03),wh=(b[1]-a[1]);var W=[[a[0],a[1]+wh*0.2],[a[0]+f*wh*0.15,a[1]+wh*0.22],[a[0]+f*wh*0.15,a[1]+wh*0.45],[a[0],a[1]+wh*0.45]];LY(s,sol,W,0);}
  var wp=[];for(var k=0;k<20;k++){var t=Math.pow(k/20,0.8);wp.push([lerp(rB[0],rB[1],t),lerp(wB[0],wB[1],t)]);}clipIn(s,[serp(wp)],wall,sol.slice());LY(s,sol,wall,0);
  // the twisting jack in front: wheel with three hooks, strands running off to the vanishing point
  var jx=150-f*RR(R,30,50),jy=gy-50;var hooks=[[jx,jy-12],[jx-10,jy+8],[jx+10,jy+8]];hooks.forEach(function(h){LS(s,sol,[h,[vx,vy+20]]);LY(s,sol,EP(h[0],h[1],2.5,2.5),0);});
  var wh=EP(jx,jy,24,24);LS(s,sol,circle(jx,jy,18));for(var k=0;k<6;k++){var a=k*PI/3;LS(s,sol,[[jx,jy],[jx+Math.cos(a)*18,jy+Math.sin(a)*18]]);}LY(s,sol,wh,0);LS(s,sol,[[jx+20,jy-14],[jx+34,jy-26],[jx+40,jy-22]]);
  LY(s,sol,[[jx-20,gy],[jx-8,jy+20],[jx+8,jy+20],[jx+20,gy]],1.6,90);
  // finished coils of rope on the ground
  for(var i=0;i<2;i++){var cx=150+f*(30+i*40),cy=gy+14+i*6;LY(s,sol,EP(cx,cy,20,7),0);LS(s,sol,spiral(cx,cy,2,18,4,0).map(function(p){return [p[0],cy+(p[1]-cy)*0.35];}));}
  // harbor masts beyond the shed end
  var bg=[];for(var i=0;i<3;i++){var mx=vx+f*(14+i*18);bg.push([[mx,vy+14],[mx,vy-60+i*10]]);bg.push([[mx-8,vy-40+i*10],[mx+8,vy-40+i*10]]);}bg.push([[4,gy],[296,gy]]);H(bg,RP(4,gy,296,196),RR(R,4,5),f*15);fin(s,R,bg,sol,gy-1);return s;});

S('Net loft on a quay',['Black Tarred Planks','Nets Hung to Dry','Three Storeys of Sheds','Floats and Ropes','Shingle Hard'],function(R){
  var s=[],sol=[],f=f44(R),gy=RR(R,160,166);
  // boat drawn up on the shingle in front
  var bx=150+f*RR(R,70,90),by=gy+20;var hull=[[bx-50,by-16],[bx+50,by-22],[bx+40,by],[bx-36,by+2]];var hp=[];for(var y=by-14;y<by;y+=4)hp.push([[bx-50,y],[bx+50,y-4]]);clipIn(s,hp,hull,sol.slice());LY(s,sol,hull,0);LS(s,sol,[[bx,by-20],[bx-4,by-60]]);
  // net hung on a pole with floats
  var nx=150-f*RR(R,95,105);LS(s,sol,[[nx-24,gy],[nx-24,gy-80]]);LS(s,sol,[[nx+24,gy],[nx+24,gy-80]]);LS(s,sol,[[nx-30,gy-80],[nx+30,gy-80]]);
  var net=[[nx-22,gy-80],[nx+22,gy-80],[nx+18,gy-10],[nx-18,gy-14]];var nh=[];H(nh,net,4,45);H(nh,net,4,-45);clipIn(s,nh,net,sol.slice());LY(s,sol,net,0);for(var k=0;k<4;k++)LY(s,sol,EP(nx-16+k*11,gy-80,3.5,3.5),1,0);
  // the tall narrow black sheds (three)
  for(var i=0;i<3;i++){var x=60+i*72+RR(R,-4,4),w=RR(R,26,30),h=RR(R,108,124),top=gy-h;
    var body=RP(x-w,top,x+w,gy);var pl=[];for(var px=x-w+4;px<x+w;px+=4)pl.push([[px,top],[px,gy]]);
    var roof=[[x-w-4,top],[x,top-20],[x+w+4,top]];LY(s,sol,roof,1.6,f*30);
    LY(s,sol,RP(x-8,gy-36,x+8,gy),0);LY(s,sol,RP(x-8,top+12,x+8,top+36),0);LS(s,sol,[[x,top+12],[x,top+36]]);LY(s,sol,RP(x-6,gy-76,x+6,gy-58),0);
    clipIn(s,pl,body,sol.slice());LY(s,sol,body,0);}
  // shingle and harbor water behind
  var bg=[];bg.push([[4,gy],[296,gy]]);for(var y=gy+6;y<196;y+=6){var row=[];for(var x=4;x<296;x+=8)row.push([x,y],[x+4,y-2]);row.push([296,y]);bg.push(row);}
  bg.push([[4,gy-40],[296,gy-40]]);bg.push(waterS(R,4,296,gy-36,gy-2,5,1));fin(s,R,bg,sol,gy-42);return s;});

S('Hayloft door with a hoist',['Up Goes the Bale','Pulley Under the Eaves','Loft Full by Autumn','Pitch Fork and Rope','Barn Gable'],function(R){
  var s=[],sol=[],f=f44(R),gy=RR(R,176,180),cx=150+f*RR(R,-10,10);
  // bale on the rope
  var by=RR(R,92,104),bx=cx;LS(s,sol,[[bx,by-14],[bx,46]]);LS(s,sol,[[bx-12,by-14],[bx,by-24],[bx+12,by-14]]);var bale=RP(bx-24,by-14,bx+24,by+16);var st=[];for(var y=by-12;y<by+16;y+=3)st.push(wave(bx-24,bx+24,y,1,5,y));clipIn(s,[serp(st)],bale,sol.slice());LY(s,sol,bale,0);
  LS(s,sol,[[bx-8,by-14],[bx-8,by+16]]);LS(s,sol,[[bx+8,by-14],[bx+8,by+16]]);
  // hoist beam with pulley wheel
  LY(s,sol,EP(bx,42,6,6),0);LS(s,sol,circle(bx,42,3));LY(s,sol,RP(cx-50,30,bx+8,36),1.2,0);LS(s,sol,[[bx-6,42],[cx-30,60],[cx-30,gy-40]]);
  // the loft door open, with hay inside
  var dx0=cx-30,dx1=cx+30,dy0=50,dy1=104;var hy=[];for(var y=70;y<dy1;y+=5)hy.push(wave(dx0,dx1,y,2,5,y));clipIn(s,[serp(hy)],RP(dx0,dy0,dx1,dy1),sol.slice());LY(s,sol,RP(dx0,dy0,dx1,dy1),0);
  var door=[[dx1,dy0],[dx1+f*0+24,dy0+6],[dx1+24,dy1-4],[dx1,dy1]];LY(s,sol,door,2,90);
  // the gable: weatherboarding, ridge, big doors below, cart wheel
  var gab=[[cx-110,gy],[cx-110,96],[cx,14],[cx+110,96],[cx+110,gy]];var wb=[];for(var y=20;y<gy;y+=8)wb.push([[cx-110,y],[cx+110,y]]);
  var bd=RP(cx-44,gy-70,cx+44,gy);var bh=[];H(bh,bd,8,90);bh.push([[cx-44,gy-70],[cx,gy-35]]);bh.push([[cx+44,gy-70],[cx,gy-35]]);clipIn(s,bh,bd,sol.slice());LY(s,sol,bd,0);
  var wx=cx+f*RR(R,74,84);wheel(s,wx,gy-20,20,8,0);sol.push(EP(wx,gy-20,20,20));
  clipIn(s,wb,gab,sol.slice());LY(s,sol,gab,0);LY(s,sol,[[cx-118,100],[cx,16],[cx+118,100],[cx+118,106],[cx,22],[cx-118,106]],0);
  var bg=[];gnd(bg,R,gy);bg.push(tuft44(30,gy,20,12,R));bg.push(tuft44(270,gy,20,12,R));fin(s,R,bg,sol,gy-1);return s;});

S('Peat stack by a croft',['Fuel for the Winter','Herringbone of Turf','Smoke from the Thatch','Roped Against the Wind','Hebridean Byre'],function(R){
  var s=[],sol=[],f=f44(R),gy=RR(R,150,156),hx=150-f*RR(R,40,60);
  // peat stack: rounded heap built in herringbone layers
  var px=150+f*RR(R,70,90),pw=62,ph=56;var heap=blob([[px-pw,gy],[px-pw*0.9,gy-ph*0.6],[px-pw*0.4,gy-ph],[px+pw*0.4,gy-ph],[px+pw*0.9,gy-ph*0.6],[px+pw,gy]],5);
  var hb=[];for(var y=gy-ph+4,r=0;y<gy;y+=8,r++){var row=[];for(var x=px-pw;x<px+pw;x+=8)row.push([x,y+((x/8+r)%2?7:0)]);hb.push(row);}clipIn(s,[serp(hb)],heap,sol.slice());LY(s,sol,heap,0);
  // creel of peats leaning on it
  LY(s,sol,[[px-pw-20,gy],[px-pw-24,gy-30],[px-pw+4,gy-30],[px-pw,gy]],0);LS(s,sol,zz(px-pw-22,px-pw+2,gy-28,gy-2,4));
  // the blackhouse: low stone walls, thatch roped and weighted with stones
  var w=86,wh=36,top=gy-wh;var th=blob([[hx-w-6,top+4],[hx-w+10,top-34],[hx+w-10,top-34],[hx+w+6,top+4]],4);var ro=[];for(var x=hx-w+6;x<hx+w;x+=12)ro.push([[x,top-34],[x+(x<hx?-6:6),top+4]]);ro.push(wave(hx-w,hx+w,top-18,1,10,0));
  for(var k=0;k<6;k++){var sx=hx-w+8+k*(2*w-16)/5;LY(s,sol,EP(sx,top+8,5,4),1,0);LS(s,sol,[[sx,top+4],[sx,top-6]]);}
  LY(s,sol,RP(hx+f*30-4,top-46,hx+f*30+4,top-30),0);LS(s,sol,curve([[hx+f*30,top-46],[hx+f*36,top-60],[hx+f*28,top-74],[hx+f*40,top-90]],6));
  clipIn(s,ro,th,sol.slice());LY(s,sol,th,0);
  LY(s,sol,RP(hx-10,gy-26,hx+10,gy),1.6,90);win(s,hx-f*44,top+8,14,12,0);
  stoneWall40(s,sol,R,hx-w,hx+w,top+4,gy,1.6);
  // machair, fence posts, sea beyond
  var bg=[];for(var x=10;x<296;x+=30)bg.push([[x,gy+18],[x,gy+2]]);bg.push([[4,gy+10],[296,gy+10]]);gnd(bg,R,gy);bg.push(waterS(R,4,296,gy-36,gy-4,5,1));bg.push([[4,gy-38],[296,gy-38]]);fin(s,R,bg,sol,gy-40);return s;});

S('Holy well in a hollow',['Rags on the Thorn','Water for a Wish','Steps Worn Smooth','Old Saint\'s Spring','Clootie Tree'],function(R){
  var s=[],sol=[],f=f44(R),gy=RR(R,150,156),wx=150-f*RR(R,20,30);
  // stone well-head: low arch over a pool, with steps
  var pool=EP(wx,gy+14,40,9);var ripple=[];for(var k=1;k<4;k++)ripple.push(EP(wx,gy+14,k*10,k*2.2).concat([[wx+k*10,gy+14]]));clipIn(s,ripple,pool,sol.slice());LY(s,sol,pool,0);
  for(var k=0;k<3;k++)LY(s,sol,RP(wx-46-k*6,gy+24+k*7,wx+46+k*6,gy+30+k*7),0);
  var arch=[[wx-46,gy+12],[wx-46,gy-40]].concat(arc(wx,gy-40,46,36,PI,TAU)).concat([[wx+46,gy-40],[wx+46,gy+12],[wx+30,gy+12],[wx+30,gy-40]]).concat(arc(wx,gy-40,30,24,0,-PI).reverse().reverse()).concat([[wx-30,gy-40],[wx-30,gy+12]]);
  var vs=[];for(var k=0;k<9;k++){var a=PI+k*PI/8;vs.push([[wx+Math.cos(a)*30,gy-40+Math.sin(a)*24],[wx+Math.cos(a)*46,gy-40+Math.sin(a)*36]]);}var hb=[];A(hb,brickS(wx-46,gy-40,wx+46,gy+12,12,8));clipIn(s,vs.concat([hb]),arch,sol.slice());LY(s,sol,arch,0);
  var inside=[];H(inside,[[wx-30,gy+12],[wx-30,gy-40]].concat(arc(wx,gy-40,30,24,PI,TAU)).concat([[wx+30,gy+12]]),3,90);behind(s,inside,sol);
  LY(s,sol,[[wx-3,gy-84],[wx-3,gy-96],[wx-10,gy-96],[wx-10,gy-100],[wx-3,gy-100],[wx-3,gy-106],[wx+3,gy-106],[wx+3,gy-100],[wx+10,gy-100],[wx+10,gy-96],[wx+3,gy-96],[wx+3,gy-84]],0);
  // the hawthorn hung with rags
  var tx=150+f*RR(R,80,95);var br=[];branch44(br,[tx,gy],-PI/2,40,5,R,0.5);br.forEach(function(sg,i){LS(s,sol,sg);if(i>6&&i%3===0){var q=sg[1];LY(s,sol,[[q[0],q[1]],[q[0]+3,q[1]+2],[q[0]+1,q[1]+16],[q[0]-2,q[1]+14]],i%2?1:0,90);}});
  LY(s,sol,[[tx-6,gy],[tx-4,gy-40],[tx+4,gy-40],[tx+6,gy]],1.6,90);
  // ferns and the hollow's banks
  for(var i=0;i<4;i++){var fx=RR(R,10,290);if(Math.abs(fx-wx)<60)continue;LS(s,sol,fern([fx,gy+4],[fx+RR(R,-14,14),gy-20],[fx+RR(R,-30,30),gy-40],34));}
  var bg=[];var bank=[[4,gy-60],[60,gy-20],[240,gy-24],[296,gy-70]];bg.push(curve(bank,8));H(bg,[[4,gy-60],[60,gy-20],[240,gy-24],[296,gy-70],[296,196],[4,196]],RR(R,4.2,5),f*25);fin(s,R,bg,sol,gy-70);return s;});

S('Butter cross in a market town',['Eight Pillars, One Roof','Market Day Shelter','Where the Butter Was Sold','Lantern on the Roof','Saturday in the Square'],function(R){
  var s=[],sol=[],f=f44(R),gy=RR(R,166,170),cx=150+f*RR(R,-10,10);
  // the octagonal open building: pillars, cornice, pyramidal roof with lantern and cross
  var w=84,ph=60,top=gy-12-ph;LY(s,sol,RP(cx-w-6,gy-12,cx+w+6,gy),1.6,0);LY(s,sol,RP(cx-w+6,gy-18,cx+w-6,gy-12),0);
  var xs=[-1,-0.55,-0.15,0.2,0.6,1];xs.forEach(function(t,i){var x=cx+t*(w-8);LY(s,sol,RP(x-5,top+6,x+5,gy-18),i%2?0:1.4,90);LY(s,sol,RP(x-8,gy-24,x+8,gy-18),0);LY(s,sol,RP(x-8,top,x+8,top+6),0);});
  var inner=[];H(inner,RP(cx-w,top+6,cx+w,gy-18),5,0);behind(s,inner,sol);
  LY(s,sol,RP(cx-w-8,top-12,cx+w+8,top),1.4,0);LY(s,sol,merlons(cx-w-8,cx+w+8,top-12,4,8),0);
  var roof=[[cx-w-4,top-12],[cx-14,top-68],[cx+14,top-68],[cx+w+4,top-12]];var rt=[];for(var k=-6;k<=6;k++)rt.push([[cx+k*14,top-12],[cx+k*2,top-68]]);clipIn(s,rt,roof,sol.slice());
  var lan=RP(cx-12,top-92,cx+12,top-68);LY(s,sol,[[cx-14,top-92],[cx,top-104],[cx+14,top-92]],0);LS(s,sol,[[cx,top-104],[cx,top-118]]);LS(s,sol,[[cx-5,top-113],[cx+5,top-113]]);
  LY(s,sol,EP(cx,top-80,5,7),0);LY(s,sol,lan,0);LY(s,sol,roof,0);
  // townhouses around the square behind
  var bg=[];var x=4;while(x<296){var bw=RR(R,40,54),bh=RR(R,90,120),bt=gy-bh;bg.push(rect(x,bt,Math.min(296,x+bw),gy));bg.push([[x,bt],[x+bw/2,bt-14],[x+bw,bt]]);for(var r=0;r<2;r++)for(var c=0;c<2;c++){var wx=x+8+c*(bw/2),wy=bt+12+r*28;if(wx+10<x+bw)bg.push(rect(wx,wy,wx+10,wy+16));}bg.push(rect(x+bw/2-6,gy-22,x+bw/2+6,gy));x+=bw;}
  behind(s,bg,sol);cobbles(s,R,gy,sol);sky2(s,R,gy-122,sol);return s;});

S('Sun halo over the birches',['Ring Round the Sun','Halo at Twenty-Two Degrees','Ice in the Air','Hard Frost Coming','Diamond Dust'],function(R){
  var s=[],sol=[],f=f44(R),sx=150+f*RR(R,-10,10),sy=RR(R,76,84),hr=RR(R,70,76);
  // sun low with rays, halo ring, parhelia either side with tails, upper tangent arc
  var sun=EP(sx,sy,10,10);LY(s,sol,sun,0);var ry=[];for(var k=0;k<12;k++){var a=k*PI/6;ry.push([sx+Math.cos(a)*13,sy+Math.sin(a)*13],[sx+Math.cos(a)*22,sy+Math.sin(a)*22],[sx+Math.cos(a)*13,sy+Math.sin(a)*13]);}LS(s,sol,ry);
  LS(s,sol,arc(sx,sy,hr,hr,PI*0.92,PI*2.08));LS(s,sol,arc(sx,sy,hr+4,hr+4,PI*1.1,PI*1.9));
  LS(s,sol,arc(sx,sy-hr-4,40,10,PI*1.05,PI*1.95));
  // parhelic circle faint through the sun
  LS(s,sol,[[4,sy],[sx-hr-44,sy]]);LS(s,sol,[[sx+hr+44,sy],[296,sy]]);
  // snowfield: fence posts receding, drift ridges, a line of birches
  var gy=RR(R,150,156);for(var i=0;i<9;i++){var t=i/8,x=lerp([20,196],[sx+f*90,gy],Math.pow(t,0.7));var h=34*(1-t*0.75);LY(s,sol,RP(x[0]-2*(1-t*0.6),x[1]-h,x[0]+2*(1-t*0.6),x[1]),0);if(i<8){var n=lerp([20,196],[sx+f*90,gy],Math.pow((i+1)/8,0.7));LS(s,sol,[[x[0],x[1]-h*0.7],[n[0],n[1]-34*(1-(i+1)/8*0.75)*0.7]]);}}
  for(var i=0;i<6;i++){var bx=150-f*(40+i*18),bb=gy;LS(s,sol,[[bx,bb],[bx,bb-RR(R,40,60)]]);LS(s,sol,[[bx,bb-20],[bx-f*10,bb-34]]);for(var k=0;k<3;k++)LS(s,sol,[[bx-1,bb-10-k*12],[bx+1,bb-12-k*12]]);}
  var bg=[];snowBG(s,R,bg,sol,gy);hills(bg,R,gy,RR(R,10,16),0);behind(s,bg,sol);
  var sk=[];var d=1;for(var y=10;y<gy-14;y+=RR(R,9,11)){if(d>0)sk.push([4,y],[296,y]);else sk.push([296,y],[4,y]);d=-d;}behind(s,[sk],sol.concat([EP(sx,sy,hr+30,hr+30)]));behind(s,[[[4,gy-14],[4,10]],[[296,10],[296,gy-14]]],sol);return s;});

S('Parasol pine on a headland',['Umbrella in the Wind','Flat Top, Bare Trunk','Above the Cove','Pine Nuts for Christmas','Mediterranean Point'],function(R){
  var s=[],sol=[],f=f44(R),tx=150+f*RR(R,-30,-10),gy=RR(R,128,134),ct=RR(R,34,42);
  // flat-topped canopy in layered lobes
  var cw=RR(R,108,124);var lobes=[[tx+f*10,ct+10,cw,20],[tx-f*40,ct+24,cw*0.5,14],[tx+f*60,ct+26,cw*0.45,14]];
  lobes.forEach(function(l){var P=scallop(l[0],l[1],l[2],l[3],RI(R,14,18),0.1);P.pop();var sh=[];H(sh,P.filter(function(p){return p[1]>l[1]-2;}),2,f*30);clipIn(s,sh,P,sol.slice());LY(s,sol,P,0);});
  // tall leaning trunk forking into the canopy
  var tb=[tx-f*20,gy],tm=[tx+f*0,ct+80],L=[tx-f*40,ct+28],Rr=[tx+f*40,ct+26];[[tb,tm,10,6],[tm,L,6,3],[tm,Rr,6,3],[tm,[tx+f*4,ct+18],5,3]].forEach(function(q){var t=tube([q[0],lerp(q[0],q[1],0.5),q[1]],function(u){return q[2]+(q[3]-q[2])*u;});var bk=[];H(bk,t.P,3,10);clipIn(s,bk,t.P,sol.slice());LY(s,sol,t.P,0);});
  // headland: cliff dropping to the sea, rocks below, path and a bench
  var bx=tx+f*RR(R,60,70);LY(s,sol,RP(bx-20,gy-14,bx+20,gy-10),0);LS(s,sol,[[bx-16,gy-10],[bx-16,gy]]);LS(s,sol,[[bx+16,gy-10],[bx+16,gy]]);LY(s,sol,RP(bx-20,gy-26,bx+20,gy-20),0);
  var cx=f>0?230:70;var cliff=f>0?[[4,gy],[cx,gy],[cx+10,gy+30],[cx+30,gy+50],[cx+40,196],[4,196]]:[[296,gy],[cx,gy],[cx-10,gy+30],[cx-30,gy+50],[cx-40,196],[296,196]];
  var ch=[];H(ch,cliff,RR(R,3.6,4.4),f*35);clipIn(s,ch,cliff,sol.slice());LS(s,sol,cliff.concat([cliff[0]]));sol.push(cliff);
  lumps(s,sol,R,f>0?244:16,f>0?290:56,184,3,8,1.4);
  var bg=[];bg.push(waterS(R,4,296,gy+6,196,RR(R,6,7),1.2));bg.push([[4,gy+2],[296,gy+2]]);behind(s,bg,sol);sky2(s,R,gy+1,sol);return s;});

// ---- batch 44 master: a view from above (type 3) ----
MASTER={name:'Christmas market from above',titles:['Seen from the Church Tower','Roofs, Stalls and a Star','Christmas Eve, Looking Down','The Square at Dusk','Mulled Wine Below','A Carousel in the Snow'],build:function(R){
  var s=[],sol=[],f=f44(R),y0=RR(R,38,42),y1=RR(R,158,162);
  // the big tree seen from above: star on top, rings of branches, baubles, lights spiralling out
  var tx=150+f*RR(R,14,24),ty=100+RR(R,-4,4),tr=RR(R,34,38);
  LY(s,sol,leafStar(tx,ty,7,-PI/2),0);
  var bb=[];for(var k=0;k<6;k++){var a=k*TAU/6+R()*0.3,r=tr*RR(R,0.4,0.85);bb.push([tx+Math.cos(a)*r,ty+Math.sin(a)*r]);}bb.forEach(function(p){LY(s,sol,EP(p[0],p[1],2.4,2.4),0);});
  LS(s,sol,spiral(tx,ty,9,tr*0.92,3,R()*6));
  var rings=[];for(var k=1;k<=3;k++){var P=scallop(tx,ty,tr*k/3,tr*k/3,8+k*4,0.12);rings.push(P);}rings.forEach(function(P,i){if(i<2)LS(s,sol,P);});var outer=rings[2].slice(0,-1);var nd=[];for(var k=0;k<18;k++){var a=k*TAU/18;nd.push([tx+Math.cos(a)*tr*0.4,ty+Math.sin(a)*tr*0.4],[tx+Math.cos(a+0.05)*tr*1.02,ty+Math.sin(a+0.05)*tr*1.02]);}clipIn(s,[nd],outer,sol.slice());LY(s,sol,outer,0);
  // light strings from the tree out to the stalls (sagging seen from above = straight with drops)
  var anchors=[[30,y0+30],[110,y0+30],[190,y0+30],[270,y0+30],[30,y1-30],[110,y1-30],[190,y1-30],[270,y1-30]];
  anchors.forEach(function(a,i){var c=lerp([tx,ty],a,0.5);LS(s,sol,quad([tx+(a[0]-tx)*0.36,ty+(a[1]-ty)*0.36],[c[0]+4,c[1]+6],a,14));});
  // the carousel from above: striped conical roof, pennant at the top, horses peeking out round the rim
  var cx=150-f*RR(R,84,92),cy=100,cr=RR(R,27,29);
  LY(s,sol,[[cx,cy],[cx+f*12,cy-4],[cx,cy-6]],0);
  var cone=EP(cx,cy,cr,cr);var seg=[];for(var k=0;k<16;k++){var a=k*TAU/16;seg.push([[cx,cy],[cx+Math.cos(a)*cr,cy+Math.sin(a)*cr]]);}var hs=[];for(var k=0;k<16;k+=2){var a0=k*TAU/16,a1=(k+1)*TAU/16,z=[];for(var r=3,j=0;r<cr;r+=2.2,j++){var a=j%2?a1:a0;z.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}hs.push(z);}
  clipIn(s,seg.concat(hs),cone,sol.slice());LY(s,sol,cone,0);var rim=scallop(cx,cy,cr+5,cr+5,16,0.08);rim.pop();
  var hz=[];for(var k=0;k<6;k++){var a=k*TAU/6+0.2;var hx=cx+Math.cos(a)*(cr+9),hy=cy+Math.sin(a)*(cr+9);hz.push(rE44(hx,hy,5,2.2,a+PI/2));}hz.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,rim,0);LS(s,sol,circle(cx,cy,cr+11));
  // fountain basin with a frozen rim, between tree and the far stalls
  var fx=150+f*RR(R,94,104),fyy=100+RR(R,-6,6);var oc=[];for(var k=0;k<8;k++){var a=k*PI/4+PI/8;oc.push([fx+Math.cos(a)*18,fyy+Math.sin(a)*18]);}var ic=oc.map(function(p){return lerp(p,[fx,fyy],0.25);});
  LY(s,sol,EP(fx,fyy,4,4),0);var ih=[];H(ih,ic,3,f*30);clipIn(s,ih,ic,sol.slice());LY(s,sol,ic,0);LY(s,sol,oc,0);
  // two rows of stalls along the square: pitched roofs seen from above, ridge, shaded half, scalloped awning to the square
  function stall(x,y,w,d,dir){var roof=RP(x,y,x+w,y+d);var sh=[dir<0?zz(x+1,x+w-1,y+1,y+d/2,2.4):zz(x+1,x+w-1,y+d/2,y+d-1,2.4)];LS(s,sol,sh[0]);LS(s,sol,[[x,y+d/2],[x+w,y+d/2]]);
    var aw=[],ay=dir>0?y+d:y;for(var k=0;k<w;k+=6)A(aw,arc(x+k+3,ay,3,3*dir,PI,0).map(function(p){return [p[0],ay+(p[1]-ay)*-1*dir*-1];}));LS(s,sol,[[x,ay]].concat(aw).concat([[x+w,ay]]));LY(s,sol,roof,0);
    // counter and a few customers (heads seen from above) in front of it
    for(var k=0;k<RI(R,0,2);k++){var px=x+RR(R,6,w-6),py=ay+dir*RR(R,9,13);LY(s,sol,[[px-5,py],[px,py-3.5],[px+5,py],[px,py+3.5]],1,0);}}
  var n=6,sw=(292-8)/n;for(var i=0;i<n;i++){var x=8+i*sw+2;stall(x,y0+2,sw-6,22,1);stall(x,y1-24,sw-6,22,-1);}
  // terraced roofs at the top and bottom edges: tiles, ridges, chimneys, a dormer or two
  function terrace(yA,yB,up){var lo=Math.min(yA,yB),hi=Math.max(yA,yB),mid=(lo+hi)/2,x=4,walls=[],chs=[];
    while(x<296){var w=RR(R,40,58),xe=Math.min(296,x+w);chs.push(x+w*RR(R,0.25,0.4));if(xe<296)walls.push([[xe,lo],[xe,hi]]);x=xe;}
    var P=RP(4,lo,296,hi);clipIn(s,[zz(5,295,lo,mid,3.2),zz(5,295,mid,hi,5.5)].concat(walls),P,[]);LS(s,sol,[[4,mid],[296,mid]]);
    chs.forEach(function(cxh){LY(s,sol,RP(cxh,mid-5,cxh+10,mid+5),0);LS(s,sol,[[cxh+5,mid-5],[cxh+5,mid+5]]);});LY(s,sol,P,0);}
  terrace(4,y0-4,true);terrace(y1+4,196,false);
  // the cobbled square underneath everything, with footprints in the snow
  var cb=rows(4,296,y0+1,y1-1,11);behind(s,[cb],sol);
  behind(s,[[[4,y0-3],[296,y0-3]],[[4,y1+3],[296,y1+3]]],sol);return s;}};

return {number:44,startedOn:"2026-12-24",notes:NOTES44,master:MASTER||undefined,subjects:SUBJ};
})();
