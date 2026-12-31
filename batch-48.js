// Endless Etch — batch 48. 48 subjects for 2026-12-28 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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



// ---- batch 45 helpers ----
function f45(R){return R()<0.5?-1:1;}
// straight strip from p0 to p1, half-widths w0..w1 (polygon)
function strip45(p0,p1,w0,w1){var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
  return [[p0[0]+nx*w0,p0[1]+ny*w0],[p1[0]+nx*w1,p1[1]+ny*w1],[p1[0]-nx*w1,p1[1]-ny*w1],[p0[0]-nx*w0,p0[1]-ny*w0]];}
// points along a line
function line45(p0,p1,n){var o=[];for(var i=0;i<=n;i++)o.push(lerp(p0,p1,i/n));return o;}
// profile tube along straight axis p0->p1 with half-width function
function prof45(p0,p1,wf,n){return tube(line45(p0,p1,n||24),wf).P;}
// zigzag across a strip from p0 to p1 of half-width w (one stroke), step along axis
function zzA45(p0,p1,w,step){var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy)||1,nx=-dy/L*w,ny=dx/L*w,p=[],k=1;for(var t=0;t<=L;t+=step){var c=[p0[0]+dx*t/L,p0[1]+dy*t/L];p.push([c[0]+nx*k,c[1]+ny*k]);k=-k;}return p;}
// knife: handle from p0 for hl, then blade to p1 (blade half-width w)
function knife45(s,sol,p0,p1,w,hl){var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy),u=[dx/L,dy/L],n=[-u[1],u[0]],hb=[p0[0]+u[0]*hl,p0[1]+u[1]*hl];
  var bl=[[hb[0]+n[0]*w*0.9,hb[1]+n[1]*w*0.9]].concat(quad([hb[0]+n[0]*w,hb[1]+n[1]*w],[p1[0]-u[0]*L*0.25+n[0]*w*1.1,p1[1]-u[1]*L*0.25+n[1]*w*1.1],p1,10)).concat([[hb[0]-n[0]*w*0.4,hb[1]-n[1]*w*0.4]]);
  LY(s,sol,strip45([hb[0]-u[0]*3,hb[1]-u[1]*3],[hb[0]+u[0]*1,hb[1]+u[1]*1],w*1.5,w*1.5),0);
  var H0=strip45(p0,hb,w*0.75,w*0.8);LY(s,sol,H0,1.3,Math.atan2(dy,dx)*57+80);LY(s,sol,bl,0);s.push([[hb[0]+n[0]*w*0.3,hb[1]+n[1]*w*0.3],lerp([hb[0]+n[0]*w*0.3,hb[1]+n[1]*w*0.3],p1,0.85)]);return bl;}
// ellipse rim seen from the side with depth (dish): top ellipse plus front skirt
function dish45(s,sol,cx,y,rx,ry,d,g){var top=EP(cx,y,rx,ry);LY(s,sol,EP(cx,y,rx*0.8,ry*0.8),0);LY(s,sol,top,0);var sk=arc(cx,y,rx,ry,0,PI).concat(arc(cx,y+d,rx*0.86,ry*0.86,PI,0));LY(s,sol,sk,g||0,90);return top;}
// spiral-shaded ball (no hatching cost of closed rings)
function ballS45(s,sol,cx,cy,r,turns){LY(s,sol,EP(cx,cy,r,r),0);s.push(spiral(cx+r*0.15,cy+r*0.15,0.6,r*0.82,turns||3,0));return s;}

// ---- batch 46 ----
SUBJ.length=0;MASTER=null;
// ---- batch 46 helpers ----
function f46(R){return R()<0.5?-1:1;}
// wall and floorboards behind furniture standing on the floor at fy
function room46(s,sol,R,fy){var t=[];floorS(t,R,fy,RI(R,12,16));var k=pick(R,['stripes','diag','panel']),W=[[4,4],[296,4],[296,fy],[4,fy]];
  if(k==='stripes')A(t,hatchEO([W],RR(R,6,7.5),90));else if(k==='diag'){var g=RR(R,9,11);A(t,hatchEO([W],g,40));A(t,hatchEO([W],g,-40));}
  else{t.push([[4,fy-34],[296,fy-34]]);t.push(rows(4,296,RR(R,9,11),fy-38,RR(R,8,10)));t.push(zz(4,296,fy-34,fy,RR(R,9,12)));}
  behind(s,t,sol);return s;}
// outdoor ground + sky
function out46(s,sol,R,gy,bg){bg=bg||[];gnd(bg,R,gy);behind(s,bg,sol);sky(s,R,gy-1,sol);return s;}
// fruit: closed ellipse with crescent shading on one side, clipped
function fruit46(s,sol,cx,cy,rx,ry,g,side,a){var P=EP(cx,cy,rx,ry);var sh=side>0?arc(cx,cy,rx,ry,-PI/2,PI/2).concat(arc(cx+rx*0.1,cy,rx*0.45,ry*0.95,PI/2,-PI/2)):arc(cx,cy,rx,ry,PI/2,1.5*PI).concat(arc(cx-rx*0.1,cy,rx*0.45,ry*0.95,1.5*PI,PI/2));
  clipIn(s,[hatch(sh,g,a||0)],P,sol.slice());LY(s,sol,P,0);return P;}
// a leaf with a midrib and side veins as one zigzag
function leaf46(s,sol,p0,p1,w,g){var L=lens(p0,p1,w);var v=[],n=7;for(var i=1;i<n;i++){var c=lerp(p0,p1,i/n),dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),nx=-dy/l*w*0.8,ny=dx/l*w*0.8,c2=lerp(p0,p1,(i+0.6)/n);v.push(c,[c2[0]+(i%2?nx:-nx),c2[1]+(i%2?ny:-ny)],c);}
  clipIn(s,[[p0].concat(v).concat([p1])],L,sol.slice());if(g)clipIn(s,[hatch(L,g,Math.atan2(p1[1]-p0[1],p1[0]-p0[0])*57+70)],L,sol.slice());LY(s,sol,L,0);return L;}
// sky-only backdrop for branch close-ups: everything open gets sky rows
function air46(s,sol,R){skyFill(s,196,RR(R,6.5,7.5),RR(R,5,6),5,sol);return s;}
// circle-ish knob
function knob46(s,sol,x,y,r,g){var P=EP(x,y,r,r);LY(s,sol,P,g||0,45);return P;}
// one-stroke row of short ticks around an arc (dial scale)
function ticks46(cx,cy,r0,r1,a0,a1,n){var p=[],d=1;for(var i=0;i<=n;i++){var a=a0+(a1-a0)*i/n,c=Math.cos(a),sn=Math.sin(a),q0=[cx+c*r0,cy+sn*r0],q1=[cx+c*(i%5?r1:r1+2),cy+sn*(i%5?r1:r1+2)];if(d>0)p.push(q0,q1);else p.push(q1,q0);d=-d;}return p;}
// strings: parallel lines from p0s to p1s as one zigzag-free set
function strings46(s,sol,a0,a1,b0,b1,n){for(var i=0;i<n;i++){var t=n>1?i/(n-1):0;LS(s,sol,[lerp(a0,a1,t),lerp(b0,b1,t)]);}}
// fiddle-shaped body along axis p0(bottom)->p1(top), half-width profile function
function body46(p0,p1,wf,n){return prof45(p0,p1,wf,n||40);}
var NOTES46="";
// ---- batch 47 ----
SUBJ.length=0;MASTER=null;
// ---- batch 47 chunk A: kitchen, household, toys ----
// small helpers for this batch
function f47(R){return R()<0.5?-1:1;}
// a vertical body of revolution: half-width profile wf(t) t=0 bottom..1 top, from base b up h, centred cx
function rev47(cx,b,h,wf,n){n=n||24;var L=[],Rr=[];for(var i=0;i<=n;i++){var t=i/n,w=wf(t),y=b-h*t;L.push([cx-w,y]);Rr.push([cx+w,y]);}return L.concat(Rr.reverse());}
// shade the right (side>0) or left part of a polygon between fractions of its bbox
function sh47(s,sol,P,side,frac,g,a){var x0=1e9,x1=-1e9;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);});var w=x1-x0;
  if(side>0)shX(s,sol,P,x1-w*frac,x1+1,g,a);else shX(s,sol,P,x0-1,x0+w*frac,g,a);}
function bird47(s,sol,R,x,y,sz,dir,o){o=o||{};var lean=o.lean||0.35,tl=o.tail||1.2,bk=o.beak||0.45;
  var bc=[x-dir*sz*0.15,y-sz*0.95],body=rot(EP(bc[0],bc[1],sz*0.95,sz*0.62),bc[0],bc[1],-dir*lean);
  var hc=[x+dir*sz*0.55,y-sz*1.75],head=EP(hc[0],hc[1],sz*0.42,sz*0.4);
  var eye=EP(hc[0]+dir*sz*0.12,hc[1]-sz*0.06,sz*0.07,sz*0.07);
  var beak=[[hc[0]+dir*sz*0.36,hc[1]-sz*0.1],[hc[0]+dir*sz*(0.38+bk),hc[1]+sz*(o.hook?0.12:0.02)],[hc[0]+dir*sz*0.36,hc[1]+sz*0.12]];
  var wing=rot(lens([bc[0]+dir*sz*0.5,bc[1]-sz*0.25],[bc[0]-dir*sz*0.95,bc[1]+sz*0.35],sz*0.32),bc[0],bc[1],0);
  var t0=[bc[0]-dir*sz*0.8,bc[1]+sz*0.35],tail=[[t0[0]+dir*sz*0.12,t0[1]-sz*0.12],[t0[0]-dir*sz*0.25*tl,t0[1]+sz*1.2*tl],[t0[0]-dir*sz*0.02,t0[1]+sz*1.28*tl],[t0[0]+dir*sz*0.25,t0[1]+sz*0.1]];
  LY(s,sol,eye,0);LY(s,sol,beak,o.dark?0:0,0);if(o.capG)clipIn(s,[hatch(head,o.capG,30)],arc(hc[0],hc[1],sz*0.42,sz*0.4,PI,TAU).concat([hc]),[eye]);
  LY(s,sol,head,0);
  if(o.bars){var bars=[];for(var k=1;k<5;k++){var q=lerp(tail[0],tail[1],k/5),q2=lerp(tail[3],tail[2],k/5);bars.push(q,q2,q);}clipIn(s,[bars],tail,sol.slice());}
  clipIn(s,[hatch(wing,o.wg||1.6,dir*30)],wing,sol.slice());LY(s,sol,wing,0);
  var cut=[];if(o.spots)for(var k2=0;k2<6;k2++)LS(s,sol,EP(bc[0]+RR(R,-sz*0.5,sz*0.4),bc[1]+RR(R,-sz*0.1,sz*0.4),1.2,1.2).concat([[bc[0],bc[1]]].slice(0,0)));
  if(o.breast)clipIn(s,[hatch(body,o.breast,dir*-60)],RP(bc[0]-sz*0.2+dir*sz*0.1,bc[1]-sz,bc[0]+dir*sz*1.2,bc[1]+sz),sol.slice());
  LY(s,sol,body,0);LY(s,sol,tail,o.tg||0,90);
  LS(s,sol,[[x-dir*sz*0.1,y-sz*0.4],[x-dir*sz*0.1,y],[x+dir*sz*0.18,y]]);LS(s,sol,[[x+dir*sz*0.18,y-sz*0.4],[x+dir*sz*0.2,y],[x+dir*sz*0.45,y]]);
  return body;}
function branch47(s,sol,R,p0,p1,w0,w1,g){var P=strip45(p0,p1,w0,w1);clipIn(s,[zzA45(p0,p1,Math.min(w0,w1)*0.8,RR(R,5,8))],P,sol.slice());if(g)clipIn(s,[hatch(P,g,30)],P,sol.slice());LY(s,sol,P,0);return P;}

function jar47(s,sol,R,x,b,w,h,kind){var wf=function(t){return t>0.86?w*0.72:w*(1-0.08*Math.pow(t,3));},body=rev47(x,b,h,wf,14);
  var lid=kind==='cloth'?[[x-w*0.85,b-h-2],[x-w*0.6,b-h-8],[x+w*0.6,b-h-8],[x+w*0.85,b-h-2],[x+w*0.7,b-h+4],[x-w*0.7,b-h+4]]:RP(x-w*0.78,b-h-5,x+w*0.78,b-h+1);
  LY(s,sol,lid,kind==='cloth'?0:1.2,kind==='cloth'?0:90);if(kind==='cloth')LS(s,sol,[[x-w*0.72,b-h+1],[x+w*0.72,b-h+1]]);
  var lab=RR(R,0,1)<0.6,fillY=lab?b-h*0.27:b-h*RR(R,0.45,0.8);
  if(lab){var L=RP(x-w*0.6,b-h*0.55,x+w*0.6,b-h*0.3);LY(s,sol,L,0);LS(s,sol,[[x-w*0.4,b-h*0.43],[x+w*0.4,b-h*0.43]]);}
  var fr=(b-fillY)/h,FP=rev47(x,b-0.6,h*fr-0.6,function(t){return wf(t*fr)-0.6;},8);LS(s,sol,hatch(FP,RR(R,1.6,2.4),RR(R,-50,50))[0]||[[x,b],[x,b-1]]);LS(s,sol,arc(x,fillY,w*0.98,1.6,0,PI));
  LY(s,sol,body,0);return body;}
function crock47(s,sol,R,x,b,w,h){var body=rev47(x,b,h,function(t){return w*(0.82+0.22*Math.sin(t*PI*0.85));},16);
  var rim=EP(x,b-h,w*0.86,3);LY(s,sol,rim,0);LS(s,sol,[[x-w*0.95,b-h*0.72],[x+w*0.95,b-h*0.72]]);sh47(s,sol,body,RR(R,0,1)<0.5?1:-1,0.32,1.8,80);LY(s,sol,body,0);return body;}

// ---- batch 48 ----
SUBJ.length=0;MASTER=null;
var NOTES48="Batch 48 (Dec 28). Review of Dec 26-27 plays: the Cliff village Super Sketch held its 20 minutes well, houses stepping down to the cove; strongest regulars were pele tower, hórreo, cartwheel, valve radio, spice box, inglenook, oscilloscope, tea trolley. Weak: colugo again a shapeless blob, crane fly and pressure ridges cluttered, lithops muddled with the gravel, honesty pods floating, takahe flat. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); keep subjects big; no side-on walking quadrupeds; spirals not hatched rings; tiny closed shapes are slow (a tree of 30 fruit circles took 14 s to plan); zz/rows serpentines beat hatch lines for planner time; anything drawn in front of many solids shatters them; fruit46 with gap 0 hangs; A(t,waterS()) is wrong, push it; search history.json by keyword. Daily Super Sketch: Star fort from above (type 3, view from above: bastions, moat, ravelins, fields); previous two were Cliff village stacked over a cove (type 5) and Farmhouse pantry shelves (type 1).";

// ---- batch 48 chunk A: kitchen, household, toys, instruments, tools ----
function f48(R){return R()<0.5?-1:1;}
// perspective board/tray top: centre, half-width, half-depth (as an ellipse-free quad)
function slab48(cx,cy,w,d,k){k=k||0.18;return [[cx-w,cy+d],[cx-w*(1-k),cy-d],[cx+w*(1-k),cy-d],[cx+w,cy+d]];}
// a dumpling/blob with a pleated seam arc
function seam48(s,sol,cx,cy,r,a,g){var P=rot(EP(cx,cy,r,r*0.72),cx,cy,a);var sm=rot(arc(cx,cy-r*0.1,r*0.8,r*0.5,PI*1.1,PI*1.9),cx,cy,a);var pl=[];for(var i=0;i<0;i++){var q=sm[Math.min(sm.length-1,Math.round(i*(sm.length-1)/4))];pl.push(q,[q[0],q[1]+2],q);}
  LS(s,sol,sm.concat(pl.length?[sm[sm.length-1]]:[]));if(g)clipIn(s,[hatch(P,g,40)],rot(arc(cx,cy,r,r*0.72,0.1,PI*0.9).concat([[cx,cy]]),cx,cy,a),sol.slice());LY(s,sol,P,0);return P;}

S('Pelmeni on a floured board',['Two Hundred by Supper','Little Ears in Rows','Frozen for Winter','Flour to the Elbows','Siberian Sunday'],function(R){
  var s=[],sol=[],f=f48(R),cy=RR(R,128,136),cx=150+f*RR(R,-8,8),w=RR(R,118,126),d=RR(R,32,38);
  // rows of folded dumplings on a board, a glass used as a cutter, rolling pin, the dough sheet with holes cut out
  var nr=3,nc=RI(R,5,6);for(var r=0;r<nr;r++)for(var c=0;c<nc;c++){var t=(r+0.5)/nr,yy=cy-d*0.75+t*d*1.2,ww=w*(0.72+0.2*t),x=cx-ww+((c+0.5)/nc)*ww*1.25-ww*0.05;if(x>cx+w*0.42)continue;seam48(s,sol,x,yy,RR(R,9,10.5)*(0.85+0.2*t),RR(R,-0.4,0.4),r===2?2:0);}
  var sh=[[cx+w*0.48,cy-d*0.6],[cx+w*0.92,cy-d*0.6],[cx+w*0.98,cy+d*0.6],[cx+w*0.42,cy+d*0.6]];
  var holes=[];for(var k=0;k<3;k++){var hx=cx+w*(0.6+0.1*k),hy=cy+RR(R,-8,8);holes.push(EP(hx,hy,7,4));}
  var gl=[cx+w*0.72,cy-d*1.6];LY(s,sol,EP(gl[0],gl[1]-34,12,4),0);LY(s,sol,[[gl[0]-12,gl[1]-34],[gl[0]-10,gl[1]],[gl[0]+10,gl[1]],[gl[0]+12,gl[1]-34]],0);LS(s,sol,[[gl[0]+5,gl[1]-30],[gl[0]+4,gl[1]-4]]);
  holes.forEach(function(H){LY(s,sol,H,0);});clipIn(s,[hatch(sh,3.2,-30)],sh,sol.slice());LY(s,sol,sh,0);
  var rp0=[cx-w*0.95,cy+d+16],rp1=[cx+w*0.4,cy+d+24];LY(s,sol,EP(rp0[0]-8,rp0[1]-0.4,9,3),0);LY(s,sol,strip45(rp0,rp1,7,7),2.2,0);LY(s,sol,strip45([rp1[0]-2,rp1[1]],[rp1[0]+22,rp1[1]+1.4],3,3),1.2,0);
  var B=slab48(cx,cy,w,d);var Bf=[B[0],B[3],[B[3][0],B[3][1]+8],[B[0][0],B[0][1]+8]];LY(s,sol,Bf,1.6,0);
  LS(s,sol,zz(cx-w*0.8,cx+w*0.3,cy-d*0.92,cy-d*0.86,6));LY(s,sol,B,0);
  onT(s,R,cy+d+30,sol);return s;});

S('Kouign-amann on a cooling rack',['Butter in Every Fold','Caramel at the Edges','Douarnenez Morning','Six Still Warm','Crackle When Torn'],function(R){
  var s=[],sol=[],f=f48(R),ry=RR(R,120,128),cx=150+f*RR(R,-6,6);
  // round laminated pastries with folded corners and caramel bottoms on a wire rack, a tin and butter block
  var pos=[[-84,-6],[-28,-10],[28,-8],[84,-6],[-56,18],[0,16],[56,18]];
  pos.forEach(function(q,i){if(i>=RI(R,6,7))return;var x=cx+q[0],y=ry+q[1],r=RR(R,20,23);
    var P=[];for(var k=0;k<4;k++){var a0=k*PI/2+RR(R,-0.1,0.1);A(P,arc(x,y,r,r*0.62,a0,a0+PI/2).map(function(p,j,arr){var t=j/(arr.length-1),bump=Math.sin(t*PI)*3;return [p[0]+(p[0]-x)/r*bump,p[1]+(p[1]-y)/r*bump*0.6];}));}
    var fold=[];for(var k2=0;k2<4;k2++){var a=k2*PI/2+PI/4;fold.push([x,y-r*0.15],[x+Math.cos(a)*r*0.7,y+Math.sin(a)*r*0.45],[x,y-r*0.15]);}
    var top=EP(x,y-r*0.2,r*0.28,r*0.18);LY(s,sol,top,0);LS(s,sol,fold);
    var base=arc(x,y+4,r,r*0.62,0.1,PI-0.1).concat(arc(x,y,r*0.92,r*0.5,PI-0.2,0.2));LY(s,sol,base,1.2,0);LY(s,sol,P,0);if(i%2)shX(s,sol,P,x+f*r*0.4,x+f*r*1.1,2.8,f*35);});
  // the rack: oblong wire frame with cross wires, little feet
  var w=RR(R,128,134),d=34,rk=slab48(cx,ry+4,w,d,0.12);
  var wires=[];var d1=1;for(var t=0.05;t<1;t+=0.075){var a=lerp(rk[0],rk[3],t),b=lerp(rk[1],rk[2],t);wires.push(d1>0?[a,b]:[b,a]);d1=-d1;}
  var ws=[];wires.forEach(function(p){A(ws,p);});behind(s,[ws],sol.slice());LY(s,sol,rk,0);
  [rk[0],rk[3]].forEach(function(p){LY(s,sol,RP(p[0]-2,p[1],p[0]+2,p[1]+8),0);});
  // butter block in paper to one side
  var bx=cx-f*(w+4);box44(s,sol,bx-16,ry+20,bx+14,ry+36,8,0,0);
  onT(s,R,ry+d+16,sol);return s;});

S('Ravioli stamp and pasta sheet',['Pressed by Hand','Ricotta and Nutmeg','Crimped Squares','Sunday in Emilia','A Tray for Twelve'],function(R){
  var s=[],sol=[],f=f48(R),cy=RR(R,126,132),cx=150+f*RR(R,-10,0);
  // sheet of pasta with a grid of filled squares, some cut and lifted; a square brass stamp with a turned handle
  var w=RR(R,104,110),d=34,sh=slab48(cx,cy,w,d,0.14);
  var stx=cx+f*(w-6),sty=cy-36;
  var hd=[[stx-18,sty],[stx+18,sty],[stx+22,sty+10],[stx-22,sty+10]];var tw=[[stx-4,sty],[stx-4,sty-14],[stx-8,sty-18],[stx-8,sty-40],[stx-4,sty-48],[stx+4,sty-48],[stx+8,sty-40],[stx+8,sty-18],[stx+4,sty-14],[stx+4,sty]];
  LY(s,sol,EP(stx,sty-52,6,5),0);LY(s,sol,tw,2,90);LY(s,sol,hd,0);LS(s,sol,zz(stx-21,stx+21,sty+8,sty+11,2.4));
  var nr=3,nc=5,cells=[];for(var r=0;r<nr;r++)for(var c=0;c<nc;c++){var u0=c/nc,u1=(c+1)/nc,v0=r/nr,v1=(r+1)/nr;var Q=function(u,v){var a=lerp(sh[1],sh[2],u),b=lerp(sh[0],sh[3],u);return lerp(a,b,v);};
    var P=[Q(u0+0.02,v0+0.03),Q(u1-0.02,v0+0.03),Q(u1-0.02,v1-0.03),Q(u0+0.02,v1-0.03)];cells.push(P);
    var m=lerp(lerp(P[0],P[1],0.5),lerp(P[3],P[2],0.5),0.5);var mound=EP(m[0],m[1],(P[1][0]-P[0][0])*0.28,(P[3][1]-P[0][1])*0.28);
    clipIn(s,[hatch(mound,1.6,30)],mound,sol.slice());LY(s,sol,mound,0);}
  cells.forEach(function(P){LS(s,sol,OP(P));});
  // separate cut ravioli on the board front
  for(var k=0;k<3;k++){var x=cx-w*0.7+k*30,y=cy+d+16,P=RP(x-11,y-8,x+11,y+8);var zzP=[];for(var e=0;e<4;e++){var a=P[e],b=P[(e+1)%4];for(var t=0;t<1;t+=0.125){var q=lerp(a,b,t);zzP.push([q[0]+((t*8)%2?1.2:-1.2)*(e%2?1:0),q[1]+((t*8)%2?1.2:-1.2)*(e%2?0:1)]);}}LY(s,sol,EP(x,y,6,4.5),1.2,45);LY(s,sol,zzP,0);}
  LY(s,sol,sh,0);var bd=slab48(cx,cy+8,w+20,d+16,0.1);LY(s,sol,bd,0);
  onT(s,R,cy+d+30,sol);return s;});

S('Spaetzle press over a pot',['Noodles Through the Holes','Swabian Supper','Dough Falling Like Rain','Steam and Butter','Press and Drop'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-6,6),b=RR(R,166,170),rx=RR(R,56,62),h=RR(R,58,64);
  // big pot on a stove ring, the press: perforated hopper on two long handles resting across the rim, strands falling
  var ty=b-h,hy=ty-30;var hop=[[cx-30,hy-26],[cx+30,hy-26],[cx+26,hy],[cx-26,hy]];
  var plunger=[[cx-26,hy-30],[cx+26,hy-30],[cx+26,hy-36],[cx-26,hy-36]];
  var h1=strip45([cx-26,hy-33],[cx-f*128,hy-60],3,3),h2=strip45([cx+26,hy-14],[cx-f*-124,ty+2],3.4,3.4);
  LY(s,sol,EP(cx-f*130,hy-61,6,4),0);LY(s,sol,h1,0);LY(s,sol,plunger,1.4,0);LY(s,sol,h2,1.4,0);
  for(var x=cx-22;x<=cx+22;x+=5)LS(s,sol,[[x,hy-24],[x,hy-2]].concat(x%2?[]:[]));LY(s,sol,hop,0);
  var st=[];for(var x2=cx-22,d=1;x2<=cx+22;x2+=RR(R,4,5.5),d=-d){var L=[];for(var y=hy;y<=ty-2;y+=3)L.push([x2+1.4*Math.sin(y/3+x2),y]);if(d<0)L.reverse();A(st,L);}LS(s,sol,st);
  // steam and the water surface with spaetzle floating
  for(var k=0;k<3;k++){var sx=cx-rx*0.7+k*rx*0.7;LS(s,sol,steam(sx+(k===1?40:0),ty-2,28,k));}
  var top=EP(cx,ty,rx,rx*0.28);LY(s,sol,EP(cx,ty,rx*0.88,rx*0.22),0);clipIn(s,[waterS(R,cx-rx,cx+rx,ty-rx*0.2,ty+rx*0.2,3,0.6)],EP(cx,ty,rx*0.88,rx*0.22),sol.slice());
  var pot=cylS(s,sol,cx,b,rx,h,0,0);sh47(s,sol,pot,f,0.3,2,90);
  [-1,1].forEach(function(sd){LY(s,sol,RP(cx+sd*rx-(sd>0?0:10),ty+10,cx+sd*rx+(sd>0?10:0),ty+16),0);});
  var ring=EP(cx,b+4,rx+16,7);LY(s,sol,ring,1.6,0);
  room46(s,sol,R,b+14);return s;});

S('Molcajete with salsa',['Volcanic Stone Bowl','Ground, Not Blended','Three Legs, One Pestle','Roasted Tomatoes','Salsa Before Dinner'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-12,0),b=RR(R,150,156),rx=RR(R,56,62),ry=rx*0.3;
  // pitted basalt bowl on three stubby legs, salsa inside, pestle leaning, roasted chiles and tomatoes, tortilla cloth
  var ty=b-46,pes=[[cx+f*10,ty+2],[cx+f*70,ty-58]];
  LY(s,sol,strip45(pes[0],pes[1],12,9),0);clipIn(s,[hatch(strip45(pes[0],pes[1],12,9),1.6,f*-45)],strip45(pes[0],pes[1],12,9),sol.slice());
  var salsa=EP(cx,ty,rx*0.82,ry*0.72);for(var k=0;k<7;k++){var q=[cx+RR(R,-rx*0.6,rx*0.6),ty+RR(R,-ry*0.4,ry*0.4)];LS(s,sol,EP(q[0],q[1],RR(R,3,5),RR(R,1.6,2.4)));}
  clipIn(s,[hatch(salsa,1.8,20)],salsa,sol.slice());LY(s,sol,salsa,0);LY(s,sol,EP(cx,ty,rx,ry),0);
  var bowl=arc(cx,ty,rx,ry,0,PI).reverse().concat([[cx-rx,ty]]);bowl=[[cx-rx,ty]].concat(quad([cx-rx,ty],[cx-rx*0.9,b-6],[cx,b-6],10)).concat(quad([cx,b-6],[cx+rx*0.9,b-6],[cx+rx,ty],10));
  var pits=[];for(var k2=0;k2<14;k2++){var x=cx+RR(R,-rx*0.8,rx*0.8),y=ty+RR(R,8,36);if(Math.abs(x-cx)<rx*(0.95-((y-ty)/46)*0.4))pits.push(EP(x,y,RR(R,1.4,2.4),RR(R,1,1.6)));}pits.forEach(function(P){LS(s,sol,P);});
  sh47(s,sol,bowl,f,0.3,1.8,70);LY(s,sol,bowl,0);
  [-0.6,0,0.6].forEach(function(t){var x=cx+t*rx;LY(s,sol,[[x-9,b-8],[x-7,b+4],[x+7,b+4],[x+9,b-8]],2,90);});
  // tomatoes and chiles beside
  var tx=cx-f*(rx+40);for(var k3=0;k3<2;k3++){var x2=tx-f*k3*30;fruit46(s,sol,x2,b-12-k3*4,15,12,1.8,f,30);LS(s,sol,[[x2,b-24-k3*4],[x2-3,b-29-k3*4],[x2+3,b-28-k3*4]]);}
  var cp=[cx+f*(rx+20),b-4];LY(s,sol,strip45(cp,[cp[0]+f*44,cp[1]-10],7,1),1.6,0);LY(s,sol,strip45([cp[0]+f*6,cp[1]+6],[cp[0]+f*48,cp[1]+2],6,1),0);
  onT(s,R,b+6,sol);return s;});

S('Cezve on hot sand',['Coffee Brewed in Sand','Foam Rising Slowly','Copper and Cardamom','Istanbul Afternoon','Twice to the Rim'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-20,-6),sy=RR(R,132,138);
  // copper tray of hot sand with two long-handled pots buried to the waist, foam rising, small cups and a sugar dish
  var tray=EP(cx,sy,110,26);var trayS=arc(cx,sy,110,26,0,PI).concat(arc(cx,sy+12,104,24,PI,0));
  var pots=[[cx-36,sy-4,22,1],[cx+34,sy+2,18,-1]];
  pots.forEach(function(q){var x=q[0],y=q[1],w=q[2],dir=q[3]*f;var top=y-w*1.9;
    var body=[[x-w*0.7,top],[x-w,y-w*0.6],[x-w*1.02,y],[x+w*1.02,y],[x+w,y-w*0.6],[x+w*0.7,top]];
    var spout=[[x+dir*w*0.6,top],[x+dir*w*0.95,top-6],[x+dir*w*0.8,top+4]];
    var hdl=strip45([x-dir*w*0.85,top+w*0.4],[x-dir*w*3.6,top-w*1.2],2.2,2.6);
    LY(s,sol,EP(x-dir*w*3.7,top-w*1.25,4,3),0);LY(s,sol,hdl,1.2,0);
    var foam=EP(x,top,w*0.68,4);LS(s,sol,scallop(x,top-3,w*0.5,3,5,0.4));LY(s,sol,foam,0);LY(s,sol,spout,0);
    var bands=[[x-w*0.95,y-w*0.9],[x+w*0.95,y-w*0.9]];LS(s,sol,bands);sh47(s,sol,body,dir,0.35,1.6,80);LY(s,sol,body,0);});
  var sand=EP(cx,sy,100,22);clipIn(s,[waterS(R,cx-100,cx+100,sy-22,sy+22,3.4,0.8)],sand,sol.slice());LY(s,sol,sand,0);LY(s,sol,tray,0);LY(s,sol,trayS,2,90);
  // brazier legs
  [-80,0,80].forEach(function(dx){LY(s,sol,[[cx+dx-5,sy+34],[cx+dx-7,sy+52],[cx+dx+7,sy+52],[cx+dx+5,sy+34]],1.6,90);});
  // two small cups on saucers to the side
  var cx2=cx+f*136;[0,1].forEach(function(i){var x=cx2-f*i*0;var y=sy+30-i*34;LY(s,sol,EP(x,y+2,18,4),0);var cup=[[x-9,y-18],[x-7,y],[x+7,y],[x+9,y-18]];LY(s,sol,EP(x,y-18,9,2.4),0);LY(s,sol,cup,0);clipIn(s,[hatch(cup,2.2,90)],RP(x-9,y-12,x+9,y-6),[]);});
  onT(s,R,sy+50,sol);return s;});

S('Proving baskets on a shelf',['Rings in the Crust','Overnight Rise','Cane Coils and Flour','Bakery at Four','Dough Asleep'],function(R){
  var s=[],sol=[],f=f48(R),sy=RR(R,98,104);
  // two shelves of round and oval cane bannetons seen from above, ridged flour rings, one holding dough under linen
  [sy,sy+74].forEach(function(y,row){var n=row?3:4;for(var i=0;i<n;i++){var x=row?60+i*90+RR(R,-4,4):42+i*72+RR(R,-4,4),oval=R()<0.35;var rx=oval?32:26,ryy=oval?13:13;
    var cy=y-16;var top=EP(x,cy,rx,ryy);var side=arc(x,cy,rx,ryy,0,PI).concat(arc(x,y-2,rx*0.92,ryy*0.8,PI,0));
    if(R()<0.3&&row){var lin=[[x-rx-4,cy-2],[x-rx*0.4,cy-ryy-8],[x+rx*0.6,cy-ryy-4],[x+rx+6,cy+4],[x+rx*0.8,y+14],[x+rx*0.5,y+4]];var lb=curve(lin,5);LS(s,sol,zz(x-rx*0.6,x+rx*0.6,cy-6,cy+2,5));LY(s,sol,lb.concat([[x-rx-4,cy-2]]),0);}
    else if(R()<0.5){var dough=EP(x,cy-2,rx*0.82,ryy*0.72);LS(s,sol,arc(x,cy-2,rx*0.5,ryy*0.3,PI*1.1,PI*1.9));LY(s,sol,dough,0);}
    else{var sp=[];for(var k=1;k<=3;k++)A(sp,arc(x,cy,rx*k/3.4,ryy*k/4.4,k%2?0:PI,k%2?TAU:PI*3));LS(s,sol,sp);}
    clipIn(s,[hatch(side,1.8,90)],side,sol.slice());LY(s,sol,top,0);LY(s,sol,side,0);}
    var P=RP(4,y,296,y+6);LY(s,sol,P,1.6,0);[50,250].forEach(function(bx){LY(s,sol,[[bx,y+6],[bx,y+24],[bx+14,y+6]],0);});});
  // flour sack and scraper on the floor
  var fx=150+f*110;var sack=blob([[fx-24,194],[fx-28,170],[fx-14,156],[fx+14,156],[fx+28,170],[fx+24,194]],5);LS(s,sol,[[fx-14,160],[fx-6,154],[fx+6,158],[fx+14,152]]);LY(s,sol,sack,0);
  var t=[];A(t,brickS(4,4,296,196,RR(R,26,32),RR(R,13,15)));behind(s,t,sol);return s;});

S('Tilley lamp on a hook',['Pressure Up, Mantle Lit','Hissing on the Beam','Paraffin Glow','Barn Light','Pump Twelve Times'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-30,-10),by=RR(R,26,30);
  // a pressure lamp hanging from a hook on a beam: hood, glass globe with mantle, fount, pump knob; beam with tools
  var hk=[cx,by+8];var hoop=arc(cx,by+22,10,14,PI*1.1,PI*1.9+PI*0.2);
  var hood=[[cx-30,by+56],[cx-8,by+38],[cx+8,by+38],[cx+30,by+56]];var vent=RP(cx-6,by+30,cx+6,by+38);
  var glb=[[cx-24,by+58],[cx-26,by+76],[cx-22,by+96],[cx+22,by+96],[cx+26,by+76],[cx+24,by+58]];
  var mant=EP(cx,by+76,8,11);var gal=RP(cx-28,by+96,cx+28,by+102);
  var fount=rev47(cx,by+150,48,function(t){return 30*Math.sin(PI*(0.15+0.7*t))+4;},16);
  var pump=[[cx+f*30,by+128],[cx+f*44,by+128],[cx+f*44,by+134],[cx+f*30,by+134]];
  LY(s,sol,mant,1.2,45);var gl=curve([[cx-16,by+64],[cx-19,by+80],[cx-15,by+92]],4);LS(s,sol,gl);LY(s,sol,glb,0);
  LY(s,sol,pump,1,0);LY(s,sol,EP(cx+f*46,by+131,4,5),0);LY(s,sol,gal,1.4,90);sh47(s,sol,fount,f,0.35,1.8,90);LY(s,sol,fount,0);
  LY(s,sol,EP(cx,by+130,14,4),0);LY(s,sol,vent,0);clipIn(s,[hatch(hood,2.2,90)],hood,sol.slice());LY(s,sol,hood,0);LS(s,sol,hoop);LS(s,sol,[[cx,by+8],[cx,by]]);
  // glow rays
  for(var k=0;k<8;k++){var a=PI*(0.15+k*0.1)*(k<4?1:1)+(k<4?PI*0.6:-PI*0.1)-PI*0.35;var a2=k*TAU/8+0.2;var p0=[cx+Math.cos(a2)*34,by+78+Math.sin(a2)*26],p1=[cx+Math.cos(a2)*52,by+78+Math.sin(a2)*40];if(p1[1]<by+30)continue;LS(s,sol,[p0,p1]);}
  // beam with a coil of rope and an axe on hooks
  var beam=RP(4,by-14,296,by);LY(s,sol,beam,0);LS(s,sol,zz(6,294,by-12,by-2,9));
  var rx=cx-f*110;var coil=[];for(var k2=0;k2<4;k2++)A(coil,arc(rx,by+40+k2*2,22-k2,30,PI*0.5,PI*2.5));LS(s,sol,[[rx,by],[rx,by+10]].concat(coil));
  var ax=cx+f*96;LY(s,sol,[[ax-4,by],[ax-4,by+96],[ax+4,by+96],[ax+4,by]],2,90);LY(s,sol,[[ax+4,by+10],[ax+f*26,by+4],[ax+f*30,by+30],[ax+4,by+24]],0);
  var t=[];A(t,planks(4,by,296,196,RR(R,11,13),true).reduce(function(a,b){return a.concat(b);},[]));behind(s,t,sol);return s;});

S('Tangram pieces on a table',['Seven Pieces, One Square','A Cat from Triangles','Puzzle After Tea','Rearranged Again','Parallelogram Left Over'],function(R){
  var s=[],sol=[],f=f48(R),cy=RR(R,104,112),u=RR(R,34,38);
  // the seven pieces laid out as a sitting cat, beside the empty tray they fit into
  var ox=150+f*RR(R,30,46),oy=cy;
  var M2=function(P){return P.map(function(p){return [ox+f*p[0]*u,oy+p[1]*u];});};
  var pieces=[
    M2([[0,0],[2,0],[1,1]]),       // big tri body top
    M2([[0,0],[1,1],[0,2]]),       // big tri body side
    M2([[1,1],[2,0],[2,2]]),       // medium
    M2([[0,2],[1,1],[2,2]]),       // body base
    M2([[0.2,-0.9],[0.8,-0.3],[0.2,0.3],[-0.4,-0.3]]), // square head
    M2([[-0.4,-0.3],[-0.4,-1.0],[0.0,-0.65]]),  // ear
    M2([[0.8,-0.3],[0.8,-1.0],[0.4,-0.65]]),    // ear
    M2([[2,2],[2.6,1.4],[3.4,1.4],[2.8,2]])     // tail parallelogram
  ];
  var gaps=[2.6,3.2,2.2,3.6,1.8,1.4,1.4,2.4],angs=[0,90,45,-45,30,0,0,60];
  pieces.forEach(function(P,i){LY(s,sol,P,gaps[i],angs[i]*f);});
  // the wooden tray with its square recess, lid
  var tx=150-f*86,ty=cy+26;var tr=slab48(tx,ty,50,26,0.15);var rec=slab48(tx,ty,38,18,0.15);LY(s,sol,rec,0);clipIn(s,[hatch(rec,3,0)],rec,sol.slice());
  var trf=[tr[0],tr[3],[tr[3][0],tr[3][1]+8],[tr[0][0],tr[0][1]+8]];LY(s,sol,trf,1.6,90);LY(s,sol,tr,0);
  var lid=rot(RP(tx-44,ty-74,tx+40,ty-40),tx,ty-57,f*-0.2);LS(s,sol,rot(RP(tx-34,ty-68,tx+30,ty-46),tx,ty-57,f*-0.2));LY(s,sol,lid,0);
  onT(s,R,cy+2.4*u+18,sol);return s;});

S('Jumping jack puppet',['Pull the String','Arms Up, Legs Out','Painted Pine Clown','Nursery Wall Toy','Jointed with Pins'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-6,6),top=RR(R,24,30);
  // flat wooden clown hanging from a nail, limbs pivoting on pins, string with a bead below
  var arm=RR(R,0.3,0.9),leg=arm*0.7;
  var hat=[[cx-14,top+18],[cx,top-8],[cx+14,top+18]];var head=EP(cx,top+30,15,15);
  var bod=[[cx-20,top+46],[cx+20,top+46],[cx+24,top+100],[cx-24,top+100]];
  var limbP=function(px,py,a,L,w){var q=[px+Math.sin(a)*L,py+Math.cos(a)*L];return strip45([px,py],q,w,w*0.9);};
  var aL=limbP(cx-20,top+54,-(PI*0.55-arm*0.5),50,8),aR=limbP(cx+20,top+54,PI*0.55-arm*0.5,50,8);
  var lL=limbP(cx-12,top+96,-0.25-leg*0.6,60,9),lR=limbP(cx+12,top+96,0.25+leg*0.6,60,9);
  LY(s,sol,EP(cx,top+30,3,3),0);LY(s,sol,EP(cx-6,top+27,2.2,2.2),0);LY(s,sol,EP(cx+6,top+27,2.2,2.2),0);LS(s,sol,arc(cx,top+34,6,4,0.3,PI-0.3));
  var ruff=scallop(cx,top+46,22,6,9,0.6);LY(s,sol,ruff.slice(0,-1),0);
  LY(s,sol,head,0);LY(s,sol,EP(cx,top-8,4,4),0);LY(s,sol,hat,2,f*30);
  [top+62,top+78].forEach(function(y){LY(s,sol,EP(cx,y,3.4,3.4),0);});
  LY(s,sol,bod,0);stripes(s,sol,RP(cx-24,top+46,cx-4,top+100).map(function(p){return p;}).length?bod:bod,3.2,90);
  [aL,aR].forEach(function(P){LY(s,sol,P,0);clipIn(s,[zz(P[0][0]-60,P[0][0]+60,top,top+140,6)],P,sol.slice());});
  [lL,lR].forEach(function(P,i){LY(s,sol,P,2.4,i?45:-45);});[aL[aL.length-1],aR[0]].forEach(function(q){});
  // the string tying the limbs, running down to a bead
  var sy=top+150;LS(s,sol,[[cx-18,top+60],[cx,top+70],[cx+18,top+60],[cx,top+70],[cx,sy]]);LY(s,sol,EP(cx,sy+6,6,6),1.2,0);
  LS(s,sol,[[cx,top-12],[cx,4]]);
  room46(s,sol,R,186);return s;});

S('Push-along duck toy',['Flip-Flap Feet','Down the Hallway','Wooden Waddle','Painted Bill','First Steps Behind It'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,20,34),b=RR(R,168,172);
  // painted wooden duck on two wheels with rubber paddle feet that slap round, a long stick handle ending in a knob
  var sz=RR(R,40,44),wy=b-12;
  var body=blob([[cx-f*sz*1.3,wy-30],[cx-f*sz*1.0,wy-50],[cx,wy-44],[cx+f*sz*0.8,wy-40],[cx+f*sz*1.0,wy-22],[cx,wy-12],[cx-f*sz*0.9,wy-14]],6);
  var tail=[[cx-f*sz*1.2,wy-34],[cx-f*sz*1.7,wy-58],[cx-f*sz*1.05,wy-48]];
  var neck=[[cx+f*sz*0.45,wy-40],[cx+f*sz*0.55,wy-78],[cx+f*sz*0.9,wy-78],[cx+f*sz*0.9,wy-40]];
  var hd=EP(cx+f*sz*0.75,wy-86,20,16);var bill=[[cx+f*sz*1.1,wy-90],[cx+f*sz*1.65,wy-86],[cx+f*sz*1.62,wy-80],[cx+f*sz*1.1,wy-80]];
  var wing=lens([cx+f*sz*0.4,wy-36],[cx-f*sz*0.9,wy-34],12);
  LY(s,sol,EP(cx+f*sz*0.85,wy-90,3,3),0);LY(s,sol,bill,1.2,0);LY(s,sol,EP(cx+f*sz*0.75,wy-104,6,4),0);shX(s,sol,hd,cx+f*sz*0.75+f*6,cx+f*sz*0.75+f*22,1.8,f*40);LY(s,sol,hd,0);LY(s,sol,RP(cx+f*sz*0.45,wy-50,cx+f*sz*0.9,wy-46),0);stripes(s,sol,neck,3,90);LY(s,sol,neck,0);
  clipIn(s,[hatch(wing,2,f*30)],wing,sol.slice());LY(s,sol,wing,0);
  var whl=[cx-f*sz*0.5,wy],whr=[cx+f*sz*0.5,wy];
  [whl,whr].forEach(function(c){LY(s,sol,EP(c[0],c[1],3,3),0);var sp=[];for(var k=0;k<6;k++){var a=k*PI/3;sp.push([c[0],c[1]],[c[0]+11*Math.cos(a),c[1]+11*Math.sin(a)],[c[0],c[1]]);}LS(s,sol,sp);LY(s,sol,EP(c[0],c[1],12,12),0);});
  var bk=[150-f*96,b];box44(s,sol,bk[0]-18,b-34,bk[0]+16,b,10,2.6,45);box44(s,sol,bk[0]+f*40-14,b-24,bk[0]+f*40+12,b,8,0,0);LS(s,sol,[[bk[0]+f*40-8,b-18],[bk[0]+f*40+4,b-6]]);
  var rug=[[cx-110,b+4],[cx+96,b+4],[cx+110,b+18],[cx-124,b+18]];LS(s,sol,zz(cx-116,cx+102,b+6,b+16,7));LY(s,sol,rug,0);
  var ft=[[whl[0],wy],[whl[0]-f*24,wy+10],[whl[0]-f*18,wy+16],[whl[0]-f*4,wy+10]];LY(s,sol,ft,1.4,0);
  stripes(s,sol,body,2.6,f*-20);LY(s,sol,body,0);LY(s,sol,tail,1.6,0);
  // stick handle rising to the hand's height
  var h0=[cx-f*sz*0.2,wy-20],h1=[cx-f*sz*3.2,wy-150];LY(s,sol,EP(h1[0],h1[1],7,7),1.4,45);LY(s,sol,strip45(h0,h1,2.6,2.6),0);
  room46(s,sol,R,b+2);return s;});

S('Book press on a desk',['Glued and Waiting','Turn Until Tight','Bindery Corner','Cast Iron Patience','Spines Squared'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-14,0),ty=RR(R,150,156);
  // cast iron arch frame with a central screw and a spoked wheel, two boards squeezing a stack of new books
  var w=RR(R,62,68),fh=118,top=ty-fh;
  var arch=[[cx-w,ty],[cx-w,top+30]].concat(arc(cx,top+30,w,30,PI,TAU)).concat([[cx+w,ty],[cx+w-12,ty],[cx+w-12,top+32]]).concat(arc(cx,top+32,w-12,20,TAU,PI)).concat([[cx-w+12,top+32],[cx-w+12,ty]]);
  var wh=[cx,top-6];var spk=[];for(var k=0;k<4;k++){var a=k*PI/4;spk.push([[wh[0]-Math.cos(a)*30,wh[1]-Math.sin(a)*8],[wh[0]+Math.cos(a)*30,wh[1]+Math.sin(a)*8]]);}
  spk.forEach(function(p){LY(s,sol,strip45(p[0],p[1],1.6,1.6),0);});[0,2].forEach(function(k){var a=k*PI/4;LY(s,sol,EP(wh[0]+Math.cos(a)*30,wh[1]+Math.sin(a)*8,4,4),1,0);LY(s,sol,EP(wh[0]-Math.cos(a)*30,wh[1]-Math.sin(a)*8,4,4),1,0);});
  var screw=RP(cx-5,top-6,cx+5,ty-60);LY(s,sol,screw,0);LS(s,sol,zz(cx-5,cx+5,top-4,ty-62,2.4).length?(function(){var p=[];for(var y=top;y<ty-62;y+=3)p.push([cx-5,y],[cx+5,y+1.5]);return p;})():[]);
  var plat=RP(cx-w+14,ty-60,cx+w-14,ty-52);LY(s,sol,plat,1.6,0);
  var bks=[];var y=ty-52;for(var i=0;i<RI(R,3,4);i++){var bh=RR(R,8,11);var P=RP(cx-w+18+RR(R,-2,2),y,cx+w-18+RR(R,-2,2),y+bh);bks.push(P);y+=bh;}
  bks.forEach(function(P,i){LY(s,sol,P,0);clipIn(s,[rows(P[0][0]+4,P[1][0],P[0][1]+2,P[2][1]-1,1.8)],RP(P[1][0]-16,P[0][1],P[1][0],P[2][1]),sol.slice());});
  var base=RP(cx-w+14,y,cx+w-14,ty);LY(s,sol,base,1.6,0);
  clipIn(s,[hatch(arch,2.2,f*45)],arch,sol.slice());LY(s,sol,arch,0);LY(s,sol,RP(cx-w-12,ty,cx+w+12,ty+6),0);
  // bone folder and glue pot
  var gx=cx-f*(w+44);cylS(s,sol,gx,ty,14,22,0,0);LY(s,sol,strip45([gx,ty-20],[gx+f*10,ty-50],2.4,1.6),1,0);
  LY(s,sol,strip45([cx+f*(w+20),ty-1],[cx+f*(w+70),ty-4],4,3),0);
  onT(s,R,ty+6,sol);return s;});

// ---- batch 48 chunk B: instruments, tools, machines, vehicles ----
// a long tube along p0->p1 with bands every few units (bamboo nodes, brass ferrules)
function nodes48(s,sol,p0,p1,w,n,g){var P=strip45(p0,p1,w,w);for(var i=1;i<n;i++){var q=lerp(p0,p1,i/n),dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy),nx=-dy/L*(w+1.2),ny=dx/L*(w+1.2);LS(s,sol,[[q[0]-nx,q[1]-ny],[q[0]+nx,q[1]+ny]]);}
  if(g)stripes(s,sol,P,g,Math.atan2(p1[1]-p0[1],p1[0]-p0[0])*180/PI);LY(s,sol,P,0);return P;}
// rug with a border and zigzag field
function rug48(s,sol,R,cx,y,w,d){var P=slab48(cx,y,w,d,0.08),I=slab48(cx,y,w-12,d-6,0.08);LS(s,sol,zz(cx-w+18,cx+w-18,y-d+8,y+d-8,RR(R,8,10)));LY(s,sol,I,0);LS(s,sol,OP(P));sol.push(P);
  var fr=[];for(var x=P[0][0];x<=P[3][0];x+=5)fr.push([x,y+d],[x,y+d+5],[x,y+d]);LS(s,sol,fr);return P;}

S('Shakuhachi on a cloth',['Five Holes, One Breath','Root End of Bamboo','Blowing Zen','Temple Flute','Notched Mouthpiece'],function(R){
  var s=[],sol=[],f=f48(R),cy=RR(R,112,118);
  // a long end-blown bamboo flute lying diagonally on a folded cloth, root knobs at the foot, a brocade bag and a stand
  var p0=[150-f*124,cy+42],p1=[150+f*118,cy-48];
  var fl=strip45(p0,p1,9,7);
  var holes=[0.42,0.5,0.58,0.66,0.8];holes.forEach(function(t){var q=lerp(p0,p1,t);LY(s,sol,EP(q[0],q[1],2.6,2.2),0);});
  var ms=lerp(p0,p1,0.985),notch=[[ms[0]-f*4,ms[1]-4],[ms[0]+f*2,ms[1]+3],[ms[0]+f*6,ms[1]-2]];LS(s,sol,notch);
  for(var i=1;i<7;i++){var q=lerp(p0,p1,i/7);var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy),nx=-dy/L*9.6,ny=dx/L*9.6;LS(s,sol,[[q[0]-nx,q[1]-ny],[q[0]+nx,q[1]+ny]]);}
  shX(s,sol,fl,0,300,1.8,Math.atan2(p1[1]-p0[1],p1[0]-p0[0])*180/PI);var Lw=lens(lerp(p0,p1,0.02),lerp(p0,p1,0.98),2.4);
  var root=[];for(var k=0;k<6;k++){var a=k*PI/3;root.push(EP(p0[0]+Math.cos(a)*7,p0[1]+Math.sin(a)*5,3,2.4));}root.forEach(function(P){LY(s,sol,P,0);});
  LY(s,sol,fl,0);
  // cloth with folds and a tassel bag
  var cl=[[30,cy+30],[110,cy-20],[270,cy-6],[290,cy+56],[150,cy+70],[20,cy+70]];var c2=curve(cl,4);
  var bg2=[150+f*86,cy+38];var bag=blob([[bg2[0]-16,bg2[1]+18],[bg2[0]-18,bg2[1]-14],[bg2[0],bg2[1]-22],[bg2[0]+18,bg2[1]-14],[bg2[0]+16,bg2[1]+18]],5);
  LS(s,sol,[[bg2[0],bg2[1]-22],[bg2[0]+f*10,bg2[1]-34],[bg2[0]+f*14,bg2[1]-22]]);stripes(s,sol,bag,2.4,45);LY(s,sol,bag,0);
  LS(s,sol,curve([[60,cy+6],[140,cy+24],[230,cy+20]],5));LS(s,sol,curve([[50,cy+48],[150,cy+40],[260,cy+46]],5));LY(s,sol,c2.concat([c2[0]]),0);
  onT(s,R,cy+74,sol);return s;});

S('Mbira on a gourd',['Thumbs on the Keys','Bottle Caps Buzzing','Gourd for a Voice','Ancestor Songs','Twenty-Two Tines'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-6,6),cy=RR(R,98,104);
  // a hardwood soundboard with a fan of metal keys over a bridge, rattles on a plate, set inside a big calabash
  var bw=46,bh=58;var board=[[cx-bw,cy-bh*0.7],[cx+bw,cy-bh*0.7],[cx+bw+4,cy+bh],[cx-bw-4,cy+bh]];
  var br=[[cx-bw+6,cy-6],[cx+bw-6,cy-6]];
  var keys=[];var n=RI(R,13,15);for(var i=0;i<n;i++){var t=i/(n-1),x=cx-bw+8+t*(bw*2-16),L=26+18*Math.abs(Math.sin((t-0.5)*PI*0.9+0.2*(i%2)))+(i%2)*4;keys.push(RP(x-1.8,cy-6-L,x+1.8,cy+10));}
  var bar=RP(cx-bw+4,cy+6,cx+bw-4,cy+12);LY(s,sol,bar,1.2,0);[cx-bw*0.6,cx,cx+bw*0.6].forEach(function(x){LY(s,sol,EP(x,cy+9,2,2),0);});
  keys.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,RP(br[0][0],br[0][1]-2,br[1][0],br[1][1]+2),0);
  var caps=[];for(var k=0;k<5;k++){var x=cx-bw*0.7+k*bw*0.35;LY(s,sol,EP(x,cy+bh-14,6,3),0);}
  var hole=EP(cx+f*bw*0.5,cy+bh*0.55,4,4);LY(s,sol,hole,0);
  LY(s,sol,board,0);shX(s,sol,board,f>0?cx+bw-14:cx-bw-4,f>0?cx+bw+4:cx-bw+14,1.8,90);
  // calabash: big round gourd cut open at the front, with burnt-in triangles
  var gd=[cx,cy+40],G=EP(gd[0],gd[1],92,66);var mouth=EP(cx,cy+6,64,24);
  var tri=[];for(var k2=0;k2<9;k2++){var a=PI*0.15+k2*PI*0.0875,p=[gd[0]+Math.cos(a)*80,gd[1]+Math.sin(a)*52];tri.push([[p[0]-5,p[1]-4],[p[0]+5,p[1]-4],[p[0],p[1]+5]]);}
  tri.forEach(function(P){LY(s,sol,P,0);});
  shX(s,sol,G,f>0?gd[0]+40:gd[0]-92,f>0?gd[0]+92:gd[0]-40,1.8,80);LY(s,sol,mouth,0);clipIn(s,[hatch(mouth,2,90)],mouth,sol.slice());LY(s,sol,G,0);
  var ring=EP(cx,cy+104,56,8);LY(s,sol,ring,1.6,0);
  rug48(s,sol,R,150,176,140,14);var t=[];A(t,hatchEO([RP(4,4,296,162)],RR(R,6,7),90));t.push([[4,162],[296,162]]);behind(s,t,sol);return s;});

S('Crwth on a bench',['Six Strings, Two Drones','Bowed Lyre','Welsh Hall Music','Box with a Window','Played Across the Knee'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-20,-8),by=RR(R,140,146);
  // a rectangular bowed lyre propped against a bench: open arms round the fingerboard, flat bridge, round sound holes, bow
  var w=46,h=118,top=by-h-6;var lean=f*0.12;
  var outer=rot(RP(cx-w,top,cx+w,by),cx,by,lean);var win1=rot(RP(cx-w+10,top+8,cx-8,top+46),cx,by,lean),win2=rot(RP(cx+8,top+8,cx+w-10,top+46),cx,by,lean);
  var fb=rot(RP(cx-7,top+4,cx+7,top+70),cx,by,lean);
  var pegs=[];for(var i=0;i<6;i++){var x=cx-26+i*10.4;pegs.push(rot(EP(x,top+3,2.4,2.4),cx,by,lean));}
  var br=rot([[cx-24,by-40],[cx+24,by-40],[cx+20,by-34],[cx-20,by-34]],cx,by,lean);var tp=rot(RP(cx-14,by-12,cx+14,by-6),cx,by,lean);
  var sh1=rot(EP(cx-22,by-56,5,5),cx,by,lean),sh2=rot(EP(cx+22,by-56,5,5),cx,by,lean);
  pegs.forEach(function(P){LY(s,sol,P,0);});
  for(var j=0;j<6;j++){var a=rot([[cx-24+j*9.6,top+4],[cx-12+j*4.8,by-38],[cx-10+j*4,by-9]],cx,by,lean);LS(s,sol,a);}
  LY(s,sol,br,0);LY(s,sol,tp,1.2,0);LY(s,sol,fb,1.4,0);LY(s,sol,sh1,0);LY(s,sol,sh2,0);
  [win1,win2].forEach(function(P){LY(s,sol,P,0);});LY(s,sol,outer,0);shX(s,sol,outer,cx+f*24,cx+f*80,2.6,f*-30);
  // bow lying across the bench
  var b0=[cx+f*40,by+2],b1=[cx+f*150,by-6];LS(s,sol,[[b0[0],b0[1]+4],[b1[0],b1[1]+4]]);LY(s,sol,strip45(b0,b1,1.8,1.4),0);LY(s,sol,RP(b0[0]-4*f,b0[1]-3,b0[0]+6*f,b0[1]+6),1,0);
  // bench: plank top and splayed legs
  var bt=RP(10,by,290,by+10);LY(s,sol,bt,0);
  [40,260].forEach(function(x){LY(s,sol,[[x-6,by+10],[x-16,194],[x-6,194],[x+4,by+10]],2,90);LY(s,sol,[[x+6,by+10],[x+16,194],[x+26,194],[x+14,by+10]],2,90);});
  room46(s,sol,R,186);return s;});

S('Darbuka on a rug',['Doum and Tek','Goblet Drum','Inlaid Pearl','Cafe Rhythm','Hand on the Rim'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-30,-14),b=RR(R,160,164);
  // a goblet drum standing on a rug: inlaid diamond pattern round the bowl, tensioned head, a second drum lying beside, finger cymbals
  var h=RR(R,112,118),tw=36;
  var body=rev47(cx,b,h,function(t){return t<0.45?16+8*(0.45-t)/0.45*1.2:16+(tw-16)*Math.sin((t-0.45)/0.55*PI*0.55)*1.04;},26);
  var head=EP(cx,b-h,tw,8);var rim=arc(cx,b-h+5,tw+1,8,0,PI);
  var dia=[];for(var r=0;r<2;r++){var y=b-h+20+r*16;var row=[];for(var k=0;k<7;k++){var x=cx-28+k*9.3+(r%2)*4.6;if(Math.abs(x-cx)>28-r*4)continue;row.push([[x,y-5],[x+4,y],[x,y+5],[x-4,y]]);}row.forEach(function(P){LY(s,sol,P,1,45);});}
  LS(s,sol,arc(cx,b-h+46,tw-6,6,0,PI));LS(s,sol,arc(cx,b-h+10,tw-1,7,0,PI));LS(s,sol,arc(cx,b-20,19,4,0,PI));
  LY(s,sol,head,0);LS(s,sol,rim);sh47(s,sol,body,f,0.3,2,90);LY(s,sol,body,0);
  // second, smaller drum lying on its side
  var lx=cx+f*96,ly=b-14;var lb=rot(rev47(lx,ly+40,62,function(t){return t<0.45?10+5*(0.45-t)/0.45:10+12*Math.sin((t-0.45)/0.55*PI*0.55);},18),lx,ly,f*PI*0.5);
  var lh=rot(EP(lx,ly+40-62,22,5),lx,ly,f*PI*0.5);LY(s,sol,lh,0);stripes(s,sol,lb,2.6,0);LY(s,sol,lb,0);
  // finger cymbals on their loops
  var zx=cx-f*76;[0,1].forEach(function(i){var x=zx-f*i*22;LY(s,sol,EP(x,b-6,10,3),0);LY(s,sol,EP(x,b-9,4,2),1,0);LS(s,sol,[[x,b-11],[x+4,b-20],[x+8,b-12]]);});
  var px=cx-f*70,pf=blob([[px-40,b-24],[px-44,b-62],[px,b-74],[px+44,b-62],[px+40,b-24]],6);LS(s,sol,arc(px,b-56,40,10,0.2,PI-0.2));stripes(s,sol,pf,3,f*70);LY(s,sol,pf,0);
  rug48(s,sol,R,150,b+6,140,16);var t=[];t.push([[4,b-22],[296,b-22]]);var gW=RR(R,9,11);A(t,hatchEO([RP(4,4,296,b-22)],gW,40));A(t,hatchEO([RP(4,4,296,b-22)],gW,-40));behind(s,t,sol);return s;});

S('Ophicleide on a stand',['Keyed Brass Serpent','Band Rotunda, 1850','Nine Keys Down','Before the Tuba','Deep and Woody'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-14,-4),b=RR(R,170,174);
  // tall conical brass tube with big key cups, U-bend at the bottom, crook and mouthpiece curling out at top, standing in a stand
  var bx=cx-f*20,tubeL=[],tubeR=[];
  var bell=rev47(cx+f*18,b-24,120,function(t){return 8+t*t*20;},16);
  var bellTop=EP(cx+f*18,b-144,28,6);
  var back=[[bx-6,b-110],[bx-6,b-26],[bx+6,b-26],[bx+6,b-110]];var ub=[[bx-6,b-26]].concat(arc(cx-f*1,b-26,Math.abs(cx+f*18-bx)/2+8,14,PI,0)).concat([[cx+f*18+10,b-26]]);
  var crook=strip45([bx,b-110],[bx-f*14,b-134],5,4).concat([]);var cr2=strip45([bx-f*14,b-134],[bx+f*10,b-150],4,3);
  var mp=EP(bx+f*14,b-152,4,3);
  var keys=[];for(var k=0;k<6;k++){var y=b-40-k*16,x=cx+f*18+(f>0?-1:1)*(10+k*1.8);keys.push(EP(x,y,6,5));}
  keys.forEach(function(P,i){LY(s,sol,P,1.2,45);var c=[P[0][0]-f*10,P[0][1]-2];LS(s,sol,[[P[0][0]-6,P[0][1]],[c[0]-f*6,c[1]]]);});
  LY(s,sol,bellTop,0);LY(s,sol,EP(cx+f*18,b-144,22,4),0);sh47(s,sol,bell,f,0.3,1.8,90);LY(s,sol,bell,0);
  LY(s,sol,mp,0);LY(s,sol,cr2,0);LY(s,sol,crook,0);stripes(s,sol,back,2,90);LY(s,sol,back,0);LY(s,sol,ub,1.8,0);
  // tripod stand and music on a lectern behind
  var sb=[cx,b];[-1,1].forEach(function(d){LY(s,sol,strip45([cx,b-14],[cx+d*48,b+12],2,2),0);});LY(s,sol,strip45([cx,b-14],[cx,b+14],2,2),0);
  var lx=150-f*96;var lec=[[lx-40,60],[lx+40,60],[lx+34,108],[lx-34,108]];var mu=[];for(var y=68;y<102;y+=6)mu.push([lx-30,y],[lx+30,y],[lx+30,y+0.01]);LS(s,sol,rows(lx-30,lx+30,68,100,6));LY(s,sol,lec,0);LY(s,sol,strip45([lx,108],[lx,190],2,2),0);LY(s,sol,[[lx-30,190],[lx,182],[lx+30,190]],0);
  room46(s,sol,R,b+14);return s;});

S('Bandura on a chair',['Fifty-Five Strings','Kobzar\'s Harp','Steppe Ballad','Treble Strings Fanned','Lute Meets Psaltery'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-6,6),cy=RR(R,104,110);
  // a big asymmetric lute-harp leaning on a chair: oval body with many short treble strings fanned on one side, neck with long bass strings
  var a=-f*0.22;
  var body=rot(blob([[cx-40,cy-30],[cx+6,cy-62],[cx+50,cy-36],[cx+56,cy+20],[cx+20,cy+66],[cx-30,cy+62],[cx-52,cy+16]],6),cx,cy,a);
  var neck=rot(RP(cx-28,cy-118,cx-14,cy-34),cx,cy,a);var head=rot([[cx-32,cy-118],[cx-10,cy-118],[cx-16,cy-132],[cx-30,cy-130]],cx,cy,a);
  var rose=rot(EP(cx-6,cy+6,10,10),cx,cy,a);var br=rot(lens([cx-30,cy+40],[cx+36,cy+44],3),cx,cy,a);
  var bass=[];for(var i=0;i<6;i++){var x0=cx-26+i*2.4;bass.push(rot([[x0,cy-116],[x0+i*1.6,cy+42]],cx,cy,a));}
  var treb=[];for(var j=0;j<12;j++){var t=j/11,pt=[cx+8+t*44,cy-50+t*62],pb=[cx-4+t*36,cy+44-t*2];treb.push(rot([pt,pb],cx,cy,a));}
  LY(s,sol,head,1.4,0);var pegs=[];for(var k=0;k<5;k++){var q=lerp(rot([[cx-30,cy-124]],cx,cy,a)[0],rot([[cx-12,cy-124]],cx,cy,a)[0],k/4);pegs.push(EP(q[0],q[1]-4,1.8,1.8));}pegs.forEach(function(P){LY(s,sol,P,0);});
  bass.forEach(function(L){LS(s,sol,L);});treb.forEach(function(L){LS(s,sol,L);});
  var tp=rot(curve([[cx+8,cy-52],[cx+32,cy-44],[cx+52,cy-14]],5),cx,cy,a);LS(s,sol,tp);
  LY(s,sol,br,0);LY(s,sol,rose,0);LY(s,sol,neck,1.6,0);sh47(s,sol,body,-f,0.28,2,70);LY(s,sol,body,0);
  // chair: back slats and seat
  var chx=cx+f*30;var seat=[[chx-56,cy+62],[chx+56,cy+62],[chx+64,cy+76],[chx-64,cy+76]];LY(s,sol,seat,0);
  [chx-56,chx+52].forEach(function(x){LY(s,sol,RP(x,cy-50,x+6,cy+62),2,90);LY(s,sol,RP(x+(x<chx?-6:6),cy+76,x+(x<chx?0:12),190),2,90);});
  for(var y=cy-46;y<cy+10;y+=18)LY(s,sol,RP(chx-52,y,chx+52,y+6),0);
  room46(s,sol,R,186);return s;});

S('Bow drill and a board',['Friction and Patience','First Wisp of Smoke','Ember in the Notch','Tinder Waiting','Spindle Spinning'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,148,152),cx=150+f*RR(R,-10,0);
  // fireboard pinned on the ground with charred sockets and a notch, spindle held by a bearing block, bow with its looped cord, a tinder nest
  var fb=[[cx-110,gy+8],[cx-100,gy-6],[cx+60,gy-6],[cx+56,gy+8]];var fbs=[[cx-110,gy+8],[cx+56,gy+8],[cx+56,gy+16],[cx-110,gy+16]];
  var sockets=[cx-70,cx-36,cx-2];sockets.forEach(function(x,i){var P=EP(x,gy-1,8,3);LY(s,sol,P,i<2?1:0,0);LY(s,sol,[[x-3,gy+2],[x+3,gy+2],[x+4,gy+16],[x-4,gy+16]],1,90);});
  var sx=cx+24,top=gy-96;var sp=RP(sx-5,top,sx+5,gy-2);
  var blk=rot(RP(sx-20,top-10,sx+20,top+4),sx,top,f*0.1);
  var bow0=[sx-f*90,gy-40],bow1=[sx+f*96,gy-50];var bow=curve([bow0,[sx,gy-70],bow1],8);var bowP=tube(bow,function(){return 2.6;}).P;
  var cord=[[bow0[0],bow0[1]+2],[sx-5,gy-58],[sx+5,gy-52],[sx-5,gy-46],[bow1[0],bow1[1]+2]];
  LY(s,sol,blk,2,0);LY(s,sol,bowP,0);LS(s,sol,cord);LY(s,sol,EP(bow1[0],bow1[1],4,4),0);
  stripes(s,sol,sp,1.8,f*60);LY(s,sol,sp,0);
  for(var k=0;k<3;k++)LS(s,sol,steam(sx+f*14+k*5*f,gy-6,36+k*8,k));
  var nest=[];var nx=cx+f*96;var Ns=EP(nx,gy+2,30,12);for(var k2=0;k2<14;k2++){var a=k2*TAU/14;nest.push([nx+Math.cos(a)*30,gy+2+Math.sin(a)*12],[nx+Math.cos(a+2.4)*24,gy+Math.sin(a+2.4)*9]);}LS(s,sol,nest);LY(s,sol,Ns,0);
  LY(s,sol,fb,0);LY(s,sol,fbs,2,0);clipIn(s,[hatch(fb,4,4)],fb,sol.slice());
  // ground: leaf litter, stones, a log seat
  var lg=[cx-f*130,gy-10];logH(s,sol,lg[0]-30,lg[1],12,60,2);
  out46(s,sol,R,gy+20);return s;});

S('Winnowing basket with grain',['Chaff to the Wind','Toss and Catch','Threshing Day','Grain Settles Back','Basket of Barley'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-8,8),cy=RR(R,112,118);
  // a large shallow scoop-shaped basket tipped toward us, coiled weave, grain heaped inside, chaff blowing off the lip, sacks and a broom
  var w=RR(R,104,110),d=48;
  var outer=[[cx-w,cy+10]].concat(quad([cx-w,cy+10],[cx-w*0.95,cy-d],[cx,cy-d-4],12)).concat(quad([cx,cy-d-4],[cx+w*0.95,cy-d],[cx+w,cy+10],12)).concat(quad([cx+w,cy+10],[cx,cy+d+6],[cx-w,cy+10],12));
  var inner=scaleAbout(outer,cx,cy,0.86);
  var grain=blob([[cx-60,cy+20],[cx-30,cy-6],[cx+20,cy-8],[cx+60,cy+16],[cx+30,cy+34],[cx-40,cy+34]],5);
  var gr=[];for(var y=cy-4;y<cy+34;y+=4)for(var x=cx-56+((y/4)%2)*4;x<cx+58;x+=8)gr.push([x,y],[x+2,y-1.4]);
  var chaff=[];for(var k=0;k<10;k++){var x=cx-w*0.8+k*w*0.18,y=cy+d*0.6+RR(R,4,10);chaff.push([x,y],[x+3,y+4],[x+1,y+8]);}
  LS(s,sol,[[cx-w*0.9,cy+28]].concat(chaff));
  clipIn(s,[gr],grain,sol.slice());LY(s,sol,grain,0);
  var coil=[];for(var r=0.2;r<0.86;r+=0.11)A(coil,scaleAbout(outer,cx,cy,r).slice(0,-1));clipIn(s,[coil],inner,sol.slice());LY(s,sol,inner,0);
  var rim=[];for(var i=0;i<outer.length-1;i+=2){var p=outer[i],q=inner[i];rim.push(p,q,p);}LS(s,sol,rim);LY(s,sol,outer,0);
  // sacks and a broom beside, threshing floor
  var sx=cx-f*(w+20);var sack=blob([[sx-22,186],[sx-26,150],[sx-12,130],[sx+12,130],[sx+26,150],[sx+22,186]],5);LS(s,sol,[[sx-12,134],[sx,126],[sx+12,134]]);stripes(s,sol,sack,3.4,f*20);LY(s,sol,sack,0);
  var br0=[cx+f*(w+16),186],br1=[cx+f*(w-10),40];var head=[[br0[0]-12,186],[br0[0]-4,150],[br0[0]+4,150],[br0[0]+12,186]];LS(s,sol,zz(br0[0]-10,br0[0]+10,154,184,2.6));LY(s,sol,head,0);LY(s,sol,strip45([br0[0],150],br1,2.4,2.2),0);
  out46(s,sol,R,186);return s;});

S('Railway crane on a siding',['Jib Lowered for Travel','Steam Crane, Breakdown Gang','Lifting the Wheelset','Hook and Ballast','Sunday Possession'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,150,154),cx=150-f*RR(R,40,54);
  // steam breakdown crane on its wagon: boxy cab with chimney, counterweight, lattice jib raised over the line, hook and a match wagon
  var wy=gy-20;var deck=RP(cx-64,wy-12,cx+64,wy);LY(s,sol,deck,1.8,0);
  [cx-44,cx-14,cx+16,cx+46].forEach(function(x){wheelL(s,sol,x,wy+8,10,6,0);});
  var cab=RP(cx-42,wy-62,cx+30,wy-12);var roof=[[cx-46,wy-62],[cx-4,wy-72],[cx+34,wy-62]];var cw=RP(cx-f*0-60,wy-46,cx-42,wy-14);
  var ch=RP(cx-30,wy-92,cx-22,wy-70);LY(s,sol,EP(cx-26,wy-94,6,2),0);LY(s,sol,ch,0);LY(s,sol,roof,1.6,0);
  var dw=RP(cx-6,wy-52,cx+18,wy-14);LY(s,sol,dw,0);LS(s,sol,[[cx+6,wy-52],[cx+6,wy-14]]);LY(s,sol,RP(cx-34,wy-52,cx-16,wy-36),0);
  clipIn(s,[hatch(cab,3.2,90)],cab,sol.slice());LY(s,sol,cab,0);LY(s,sol,cw,2,0);
  var j0=[cx+24,wy-16],j1=[cx+f*0+150*(f>0?1:1)-30,wy-122];j1=[cx+f*(f>0?150:150),wy-122];
  if(f<0)j1=[cx+150,wy-122];
  girder(s,sol,j0,j1,10,10);
  var tie=[[cx-10,wy-72],[j1[0]-4,j1[1]+2]];LS(s,sol,tie);
  var hy=j1[1]+60;LS(s,sol,[[j1[0],j1[1]+6],[j1[0],hy]]);LY(s,sol,RP(j1[0]-7,hy,j1[0]+7,hy+12),1.4,0);LS(s,sol,[[j1[0],hy+12]].concat(arc(j1[0]+4,hy+18,5,6,PI,PI*2.4)));
  // track with sleepers, a second siding and buffer stop, telegraph pole
  var tr=[];tr.push([[4,gy-6],[296,gy-6]]);tr.push([[4,gy-2],[296,gy-2]]);var sl=[];for(var x=8,d=1;x<296;x+=10,d=-d)sl.push([x,gy-8],[x-4,gy+2],[x+6,gy+2]);tr.push(sl);behind(s,tr,sol);
  var bs=150+f*126;LY(s,sol,[[bs-10,gy-6],[bs-6,gy-30],[bs+6,gy-30],[bs+10,gy-6]],2,90);LY(s,sol,RP(bs-12,gy-30,bs+12,gy-24),0);
  var bg=[];gnd(bg,R,gy);hills(bg,R,gy-8,RR(R,16,26),5);behind(s,bg,sol);sky(s,R,gy-9,sol);return s;});

S('Trishaw at the kerb',['Waiting for a Fare','Hood Folded Back','Three Wheels, One Rider','Penang Afternoon','Bell on the Handlebar'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,160,164),cx=150+f*RR(R,-6,6);
  // a pedal rickshaw seen side-on: passenger seat with folding hood in front, bicycle half behind, spoked wheels, kerb and shophouse arches
  var r=24,wf=[cx+f*58,gy-r],wb=[cx-f*80,gy-r];
  [wf,wb].forEach(function(c){wheelL(s,sol,c[0],c[1],r,12,0);});
  var seat=[[cx+f*26,gy-60],[cx+f*94,gy-60],[cx+f*96,gy-44],[cx+f*24,gy-44]];var back=[[cx+f*24,gy-44],[cx+f*20,gy-100],[cx+f*34,gy-100],[cx+f*40,gy-60]];
  var hood=[[cx+f*20,gy-100]].concat(quad([cx+f*20,gy-100],[cx+f*40,gy-138],[cx+f*92,gy-118],10)).concat([[cx+f*86,gy-110]]).concat(quad([cx+f*86,gy-110],[cx+f*40,gy-124],[cx+f*32,gy-96],8));
  var ribs=[];for(var k=0;k<3;k++){var t=0.3+k*0.22;ribs.push(lerp([cx+f*24,gy-100],[cx+f*88,gy-114],t));}
  LY(s,sol,hood,0);var bsk=RP(cx+f*36,gy-30,cx+f*84,gy-14);LY(s,sol,bsk,0);stripes(s,sol,bsk,2.4,45);ribs.forEach(function(p){LS(s,sol,[[p[0],p[1]-10],[cx+f*30,gy-98]]);});clipIn(s,[hatch(hood,1.8,f*20)],hood,sol.slice());
  LY(s,sol,seat,1.8,0);LY(s,sol,back,2.4,90);LY(s,sol,[[cx+f*30,gy-44],[cx+f*90,gy-44],[cx+f*96,gy-30],[cx+f*36,gy-30]],0);
  // bicycle frame behind, saddle, handlebars with bell
  var bb=[cx-f*34,gy-28],sd=[cx-f*48,gy-88],hb=[cx-f*90,gy-92];
  LS(s,sol,[[wb[0],wb[1]],bb,sd,[wb[0],wb[1]],hb,[cx-f*40,gy-80],bb,[cx+f*30,gy-40]]);LY(s,sol,EP(sd[0],sd[1]-2,10,3),1,0);LY(s,sol,strip45([hb[0]-f*4,hb[1]],[hb[0]+f*14,hb[1]-6],2,2),0);LY(s,sol,EP(hb[0]+f*8,hb[1]-8,3,3),0);
  LY(s,sol,EP(bb[0],bb[1],7,7),0);LS(s,sol,[[bb[0],bb[1]],[bb[0]+f*6,bb[1]+10],[bb[0]+f*12,bb[1]+10]]);
  // kerb, pavement tiles and a shophouse five-foot way with arches
  var kb=RP(4,gy,296,gy+8);LY(s,sol,kb,0);var pv=[];for(var y=gy+14,d=1;y<196;y+=9,d=-d)pv.push(d>0?[4,y]:[296,y],d>0?[296,y]:[4,y]);behind(s,[pv],sol);
  var t=[];t.push([[4,gy-2],[296,gy-2]]);for(var x=10;x<290;x+=70){var ap=archP(x+35,gy-2,26,60);t.push(ap);A(t,hatchEO([ap],3.2,90));t.push(RP(x+2,gy-64,x+68,gy-2));}t.push([[4,40],[296,40]]);for(var x2=20;x2<290;x2+=46)A(t,[RP(x2,12,x2+26,34)]);t.push(rows(4,296,6,38,8));behind(s,t,sol);
  return s;});

S('Reed boat on a lake',['Bundles Lashed Tight','Totora Prow','Floating Island Morning','Paddle and Reed','High Lake Light'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,122,128),cx=150+f*RR(R,-10,10);
  // a boat built from bound reed bundles with upswept prow and stern, bindings, a reed shelter on a floating island behind
  var L=96,top=wy-30;
  var up=function(x,amp){var u=(x-cx)/L;return Math.pow(Math.abs(u),2.6)*amp;};
  var topC=[],botC=[];for(var x=cx-L;x<=cx+L+0.01;x+=6){topC.push([x,top+6-up(x,44)]);botC.push([x,wy+6-up(x,30)]);}
  var tipL=[cx-L-6,top-44],tipR=[cx+L+8,top-50];
  var hull=[tipL].concat(topC).concat([tipR]).concat(botC.slice().reverse());
  var binds=[];for(var k=0;k<9;k++){var t=k/8,x=cx-L*0.85+t*L*1.75;var yt=top+6-up(x,44),yb=wy+6-up(x,30);binds.push([x,yt],[x+2,yb],[x+4,yt]);}
  var lay=[];for(var r2=1;r2<4;r2++){var c=[];for(var t2=0;t2<=1.001;t2+=0.05){var x=cx-L*0.95+t2*L*1.95,y=top+8+r2*7-Math.pow(Math.abs(t2-0.5)*2,2.2)*30*(1-r2*0.18);c.push([x,y]);}lay.push(c);}
  // paddle leaning in
  LY(s,sol,strip45([cx+f*20,top-40],[cx+f*54,wy+14],2,2),0);LY(s,sol,lens([cx+f*50,wy+2],[cx+f*60,wy+24],5),1.2,0);
  LS(s,sol,binds);lay.forEach(function(c){LS(s,sol,c);});LY(s,sol,hull,0);
  // ripples and reflections
  var rf=[];for(var k2=0;k2<4;k2++)rf.push(wave(cx-L*0.7+k2*8,cx+L*0.7-k2*8,wy+14+k2*6,1,10,k2));rf.forEach(function(w){LS(s,sol,w);});
  // floating reed island with an A-frame hut
  var ix=150-f*96,iy=wy-6;var isl=[[ix-56,iy],[ix+56,iy],[ix+50,iy+6],[ix-50,iy+6]];LY(s,sol,isl,3,0);
  var hut=[[ix-24,iy],[ix,iy-46],[ix+24,iy]];LY(s,sol,RP(ix-6,iy-18,ix+6,iy),0);stripes(s,sol,hut,3,90);LY(s,sol,hut,0);
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+6,195,RR(R,6,7),1)));peaks(bg,R,wy-2,RR(R,34,46),3,4);behind(s,bg,sol);sky(s,R,wy-3,sol);return s;});

S('Quffa on a river',['Round as a Basket','Tigris Ferry','Bitumen and Wicker','Spinning Downstream','Pole and Coracle'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,108,114),cx=150+f*RR(R,-14,0);
  // a big round pitch-coated basket boat seen from a bank, sacks and melons aboard, a long pole, palms and a mud-brick bank
  var rx=84,ry=26,cy=wy+18;
  var rim=EP(cx,cy-24,rx,ry),inside=EP(cx,cy-24,rx-6,ry-4);
  var hull=arc(cx,cy-24,rx,ry,0,PI).concat(arc(cx,cy+8,rx*0.92,ry*0.9,PI,0));
  var cargo=[[-40,-30],[-6,-34],[30,-30]];cargo.forEach(function(q,i){var x=cx+q[0],y=cy+q[1];if(i===1){fruit46(s,sol,x,y-4,16,13,2,f,20);fruit46(s,sol,x+20,y+2,14,11,2.4,-f,20);}else{var sk=blob([[x-16,y+6],[x-18,y-14],[x,y-22],[x+18,y-14],[x+16,y+6]],5);stripes(s,sol,sk,3,40);LY(s,sol,sk,0);}});
  var pole=[[cx+f*50,cy-10],[cx+f*110,cy-150]];LY(s,sol,strip45(pole[0],pole[1],2,1.6),0);
  LY(s,sol,inside,0);var weave=[];for(var k=0;k<20;k++){var a=PI*0.05+k*PI*0.045;weave.push([cx+Math.cos(a)*rx,cy-24+Math.sin(a)*ry],[cx+Math.cos(a)*rx*0.92,cy+8+Math.sin(a)*ry*0.9],[cx+Math.cos(a+0.02)*rx,cy-24+Math.sin(a+0.02)*ry]);}
  LY(s,sol,rim,0);clipIn(s,[hatch(hull,1.6,0)],hull,sol.slice());LS(s,sol,weave);LY(s,sol,hull,0);
  for(var k2=0;k2<4;k2++)LS(s,sol,wave(cx-rx-10+k2*12,cx+rx+10-k2*12,cy+18+k2*6,1.2,12,k2));
  // far bank: mud-brick wall and two date palms
  var bk=wy-2;var bg=[];bg.push([[4,bk],[296,bk]]);var wl=[[4,bk],[4,bk-18],[296,bk-18],[296,bk]];bg.push(brickS(4,bk-18,296,bk,16,6));
  [150-f*110,150+f*120].forEach(function(px,i){var h=60+i*10,top=[px+8,bk-18-h];var tr=[[px-3,bk-18],[top[0]-2,top[1]],[top[0]+2,top[1]],[px+3,bk-18]];bg.push(tr);for(var k3=0;k3<7;k3++){var a=PI*1.05+k3*PI*0.15;bg.push(quad(top,[top[0]+Math.cos(a)*20,top[1]+Math.sin(a)*20-8],[top[0]+Math.cos(a)*36,top[1]+Math.sin(a)*30],8));}});
  bg.push([[4,wy]].concat(waterS(R,4,296,wy+4,195,RR(R,6.5,7.5),1)));behind(s,bg,sol);sky(s,R,bk-19,sol);return s;});

S('Umiak on a beach',['Skin Boat Hauled Up','Walrus Hide Hull','Spring Whaling Camp','Frame and Lashing','Ice Off the Point'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,140,146),cx=150+f*RR(R,-10,10);
  // open skin boat on the shingle, turned slightly toward us: flared sides, ribs and thwarts showing, paddles, drying racks and floe ice offshore
  var L=118,top=gy-44;
  var gun=[[cx-L,top-6]].concat(quad([cx-L,top-6],[cx,top+16],[cx+L,top-12],14));
  var gun2=[[cx+L,top-12]].concat(quad([cx+L,top-12],[cx,top+4],[cx-L,top-6],14));
  var hull=[[cx-L,top-6]].concat(quad([cx-L,top-6],[cx-L*0.7,gy+4],[cx,gy+4],12)).concat(quad([cx,gy+4],[cx+L*0.7,gy+4],[cx+L,top-12],12)).concat(gun2.slice(1));
  var ribs=[];for(var k=1;k<10;k++){var t=k/10,x=cx-L+t*2*L;var yt=interpY(gun,x),yi=interpY(gun2,x);ribs.push([x,yi],[x+2,yt],[x+4,yi]);}
  var th=[];for(var k2=0;k2<3;k2++){var x=cx-L*0.5+k2*L*0.5;th.push(RP(x-4,interpY(gun2,x)-1,x+4,interpY(gun,x)+1));}
  th.forEach(function(P){LY(s,sol,P,0);});LS(s,sol,ribs);
  var pd=[[cx+f*40,top+4],[cx+f*70,top-34]];LY(s,sol,strip45(pd[0],pd[1],1.6,1.6),0);LY(s,sol,lens(pd[1],[pd[1][0]+f*14,pd[1][1]-18],5),0);
  var lash=[];for(var k3=0;k3<12;k3++){var x=cx-L*0.9+k3*L*0.165;var y=interpY(gun,x);lash.push([x,y],[x+3,y+4],[x+6,y]);}LS(s,sol,lash);
  clipIn(s,[hatch(hull,2.6,f*15)],hull,sol.slice());LY(s,sol,hull,0);
  // drying rack with skins, stones
  var rk=150-f*100;LY(s,sol,[[rk-34,gy-4],[rk-30,gy-70],[rk-26,gy-4]],0);LY(s,sol,[[rk+26,gy-4],[rk+30,gy-70],[rk+34,gy-4]],0);LY(s,sol,RP(rk-34,gy-72,rk+34,gy-68),0);
  var hide=[[rk-22,gy-68],[rk+20,gy-68],[rk+16,gy-30],[rk-18,gy-34]];stripes(s,sol,hide,2.6,80);LY(s,sol,hide,0);
  var bg=[];bg.push([[4,gy],[296,gy]]);sand(bg,R,gy+6,RR(R,6,7));var sy=gy-26;bg.push([[4,sy],[296,sy]]);bg.push(waterS(R,4,296,sy+5,gy-3,5,0.8));
  for(var k4=0;k4<3;k4++){var fx=40+k4*100+RR(R,-10,10);bg.push([[fx-24,sy],[fx-18,sy-8],[fx+16,sy-10],[fx+26,sy]]);}
  behind(s,bg,sol);sky(s,R,sy-1,sol);return s;});

S('Xebec under sail',['Lateen Rigged','Three Masts Raked','Barbary Coast Wind','Overhanging Stern','Fast in Light Air'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,138,144),cx=150+f*RR(R,-8,8);
  // a slim three-masted Mediterranean ship: long beakhead, overhanging stern, big triangular lateen sails on angled yards
  var L=112,dk=wy-20;
  var hull=[[cx-f*L,dk-8],[cx-f*(L-14),wy+4],[cx+f*(L-26),wy+4],[cx+f*(L+16),dk-4],[cx+f*(L+34),dk-10],[cx+f*(L+10),dk],[cx-f*(L-6),dk]];
  var masts=[[-70,-72],[-6,-92],[66,-76]];
  masts.forEach(function(m,i){var mx=cx+f*m[0],mt=dk+m[1];var y0=[mx-f*46,mt+20],y1=[mx+f*40,mt-12];
    var sail=[y0].concat(quad(y0,lerp(y0,y1,0.5).map(function(v,j){return v+(j?18:f*16);}),y1,10)).concat([[mx+f*30,dk-14]]);
    var sl=[];for(var k=1;k<5;k++)sl.push(lerp(y0,y1,k/5),lerp(sail[sail.length-1],y1,k/5*0.3));
    clipIn(s,[hatch(sail,2.6,f*-55)],sail,sol.slice());LY(s,sol,sail,0);LY(s,sol,strip45(y0,y1,1.4,1.2),0);LY(s,sol,RP(mx-2,mt,mx+2,dk),0);
    LS(s,sol,[[mx,mt],[mx+f*(i===2?40:-40),dk-4]]);});
  var bow=[[cx+f*(L+10),dk-4],[cx+f*(L+70),dk-26]];LY(s,sol,strip45(bow[0],bow[1],1.4,1),0);
  var ports=[];for(var k2=0;k2<7;k2++){var x=cx-f*70+f*k2*24;ports.push(RP(x-3,dk+3,x+3,dk+8));}ports.forEach(function(P){LY(s,sol,P,0);});
  var oars=[];for(var k3=0;k3<0;k3++){}
  shY(s,sol,hull,dk+6,wy+8,2.2,0);LY(s,sol,hull,0);
  // wake and a far headland
  LS(s,sol,wave(cx-f*L-f*60,cx-f*L,wy+8,1.4,10,0));
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+5,195,RR(R,5.5,6.5),1.1)));hills(bg,R,wy-2,RR(R,14,22),4.5);behind(s,bg,sol);sky(s,R,wy-3,sol);return s;});

// ---- batch 48 chunk C: animals, plants, places, weather ----
// broad leaf with midrib and side veins (one stroke), filled outline
function bigLeaf48(s,sol,p0,p1,w,g,veins){var L=lens(p0,p1,w);var v=[p0];var n=veins||6,dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
  for(var i=1;i<n;i++){var c=lerp(p0,p1,i/n),c2=lerp(p0,p1,Math.min(1,(i+0.7)/n)),k=Math.sin(PI*i/n)*w*0.4;v.push(c,[c2[0]+nx*k,c2[1]+ny*k],c,[c2[0]-nx*k,c2[1]-ny*k],c);}v.push(p1);
  LS(s,sol,v);if(g)clipIn(s,[hatch(L,g,Math.atan2(dy,dx)*180/PI+60)],L,sol.slice());LY(s,sol,L,0);return L;}
// six jointed insect legs from a body centre
function legs48(s,sol,c,w,h,sp,dir){var out=[];for(var i=0;i<3;i++){var x=c[0]+(i-1)*w*0.5;[-1,1].forEach(function(sd){var k=[x+sd*w*0.3,c[1]+sd*h*0.9],e=[x+sd*w*0.25+(i-1)*sp,c[1]+sd*h*1.9];LS(s,sol,[[x,c[1]],k,e]);});}}

S('Glass frog on a leaf',['See-Through Belly','Cloud Forest Night','Hanging Over the Stream','Green Bones','Eggs Below the Leaf'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-6,6),cy=RR(R,94,100);
  // small translucent frog flattened on a big leaf, eyes forward, toes splayed with pads; organs faintly visible; egg clutch and drips
  var bd=EP(cx,cy,34,22);var hd=EP(cx+f*30,cy-4,20,16);
  var eL=EP(cx+f*36,cy-16,7,7),eR=EP(cx+f*44,cy-6,7,7);
  [eL,eR].forEach(function(E){var c=E[0];LY(s,sol,EP(E[0][0]-7,E[0][1],3,3),0);LY(s,sol,E,1,0);});
  var heart=EP(cx+f*6,cy+4,6,5),gut=blob([[cx-16,cy+2],[cx-4,cy-8],[cx+4,cy+2],[cx-6,cy+12]],4);LY(s,sol,heart,1.2,45);LS(s,sol,OP(gut));
  var legs=[[cx+f*16,cy+18,cx+f*30,cy+36],[cx+f*18,cy-18,cx+f*34,cy-34],[cx-f*24,cy+14,cx-f*46,cy+30],[cx-f*24,cy-14,cx-f*48,cy-26]];
  legs.forEach(function(q){var k=[(q[0]+q[2])/2+f*6,(q[1]+q[3])/2];LY(s,sol,strip45([q[0],q[1]],k,4,3),0);LY(s,sol,strip45(k,[q[2],q[3]],3,2.4),0);for(var t=-1;t<=1;t++){var e=[q[2]+t*6+(q[2]-k[0])*0.3,q[3]+(q[3]-k[1])*0.4+t*2];LS(s,sol,[[q[2],q[3]],e]);LY(s,sol,EP(e[0],e[1],2.2,2.2),0);}});
  LY(s,sol,hd,0);clipIn(s,[hatch(bd,3.2,f*30)],RP(cx-34,cy-22,cx+34,cy-6),sol.slice());LY(s,sol,bd,0);
  // the leaf, its drip tip hanging over a stream; eggs under another leaf
  var lf0=[150-f*140,cy+60],lf1=[150+f*130,cy+20];bigLeaf48(s,sol,lf0,lf1,56,0,7);
  var l2=[[150+f*80,cy-70],[150+f*140,cy-40]];var L2=lens([150+f*40,4],[150+f*150,cy-40],22);var eggs=[];for(var k2=0;k2<6;k2++){var q=lerp([150+f*80,30],[150+f*130,cy-48],k2/6);LY(s,sol,EP(q[0]+f*6,q[1]+6,4,4),0);}LY(s,sol,L2,2.2,40);
  var t=[];t.push(waterS(R,4,296,cy+86,196,RR(R,5.5,6.5),1));t.push([[4,cy+80],[296,cy+80]]);A(t,hatchEO([RP(4,4,296,cy+80)],RR(R,6,7),90));behind(s,t,sol);return s;});

S('Thorn bugs on a twig',['Spines That Are Not','Pretend Prickles','Family on the Stem','Sap Drinkers','Rose Thorn Disguise'],function(R){
  var s=[],sol=[],f=f48(R),y0=RR(R,118,126);
  // a row of treehoppers whose backs rise into thorn-shaped horns, lined up along a twig like prickles; a leaf and a ladybird-free bud
  var p0=[4,y0+18],p1=[296,y0-14];LY(s,sol,strip45(p0,p1,6,4),0);
  var n=RI(R,5,6);for(var i=0;i<n;i++){var t=0.12+i*0.15+RR(R,-0.02,0.02),c=lerp(p0,p1,t),dir=i%2?f:f;var sz=RR(R,14,18)*(i===n-1?0.7:1);
    var back=[[c[0]-dir*sz*1.2,c[1]-4],[c[0]-dir*sz*0.4,c[1]-sz*0.7],[c[0]+dir*sz*0.2,c[1]-sz*2.3],[c[0]+dir*sz*0.55,c[1]-sz*0.8],[c[0]+dir*sz*1.1,c[1]-5],[c[0]+dir*sz*1.15,c[1]+1],[c[0]-dir*sz*1.25,c[1]+1]];
    var eye=EP(c[0]+dir*sz*1.0,c[1]-3,2,2);LY(s,sol,eye,0);
    var stripe=[[c[0]-dir*sz*0.3,c[1]-sz*0.6],[c[0]+dir*sz*0.15,c[1]-sz*2],[c[0]+dir*sz*0.3,c[1]-sz*0.7]];LY(s,sol,stripe,1,0);
    clipIn(s,[hatch(back,1.8,dir*50)],RP(c[0]-sz*2,c[1]-sz*0.5,c[0]+sz*2,c[1]+2),sol.slice());LY(s,sol,back,0);
    LS(s,sol,[[c[0]-dir*sz*0.6,c[1]],[c[0]-dir*sz*0.8,c[1]+6]]);LS(s,sol,[[c[0]+dir*sz*0.6,c[1]],[c[0]+dir*sz*0.8,c[1]+6]]);}
  // leaves on side shoots and a real thorn or two for comparison
  var b1=lerp(p0,p1,0.04);bigLeaf48(s,sol,[b1[0]+20,b1[1]],[b1[0]+90,b1[1]+62],18,2.4,5);var b2=lerp(p0,p1,0.9);bigLeaf48(s,sol,b2,[b2[0]-30,b2[1]-70],16,0,5);
  [0.95,0.06].forEach(function(t){var c=lerp(p0,p1,t);LY(s,sol,[[c[0]-4,c[1]+4],[c[0]+2,c[1]+20],[c[0]+5,c[1]+4]],0);});
  var t=[];A(t,hatchEO([RP(4,4,296,196)],RR(R,6,7),RR(R,80,100)));behind(s,t,sol);return s;});

S('Peacock spider on a leaf',['Fan Raised, Legs Up','Courtship Dance','Three Millimetres of Show','Waving Third Legs','Big Eyes Forward'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-10,10),cy=RR(R,108,114);
  // a tiny jumping spider shown huge: patterned fan flap raised over its back, third legs up, big front eyes, on a leaf edge
  var fan=[[cx-56,cy-8]].concat(arc(cx,cy-12,58,48,PI,TAU)).concat([[cx+56,cy-8]]);
  var rings=[];for(var k=1;k<4;k++)rings.push(arc(cx,cy-12,58*k/4,48*k/4,PI*1.02,TAU*0.99));
  var spots=[[-30,-34],[0,-44],[30,-34]];
  var ceph=EP(cx,cy+24,24,18);var eyes=[[-10,26],[10,26],[-20,20],[20,20]];
  eyes.forEach(function(q,i){var r=i<2?6:3.4;LY(s,sol,EP(cx+q[0],cy+q[1],r,r),i<2?1:0,0);});
  var legs=[[[-20,22],[-60,4],[-80,-40]],[[20,22],[60,4],[80,-40]],[[-20,30],[-64,40],[-90,70]],[[20,30],[64,40],[90,70]],[[-14,36],[-40,60],[-50,84]],[[14,36],[40,60],[50,84]]];
  legs.forEach(function(L){var P=L.map(function(q){return [cx+q[0],cy+q[1]];});LY(s,sol,strip45(P[0],P[1],3.4,3),0);LY(s,sol,strip45(P[1],P[2],3,2),0);var hb=[];for(var t=0.2;t<1;t+=0.2){var q=lerp(P[1],P[2],t);hb.push(q,[q[0]+3,q[1]-3],q);}LS(s,sol,hb);});
  clipIn(s,[hatch(ceph,2,90)],ceph,sol.slice());LY(s,sol,ceph,0);
  spots.forEach(function(q){var c=[cx+q[0],cy+q[1]];LY(s,sol,EP(c[0],c[1],7,5),1.2,0);LY(s,sol,EP(c[0],c[1],11,8),0);});
  rings.forEach(function(r){LS(s,sol,r);});clipIn(s,[hatch(fan,2.4,f*20)],arc(cx,cy-12,58,48,PI,PI*1.5).concat([[cx,cy-12]]),sol.slice());LY(s,sol,fan,0);
  var lf=bigLeaf48(s,sol,[4,cy+110],[296,cy+50],46,0,6);
  var t=[];A(t,hatchEO([RP(4,4,296,196)],RR(R,6,7),90));behind(s,t,sol);return s;});

S('Orchid bee at a flower',['Emerald Flier','Gathering Perfume','Tongue Longer Than Its Body','Metallic Hum','Rainforest Courier'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-30,-20),cy=RR(R,80,86);
  // a shiny bee hovering, long tongue folded beneath, hind legs swollen, at a hanging orchid with a lip pouch
  var th=EP(cx,cy,18,16),ab=rot(EP(cx-f*28,cy+8,24,16),cx-f*28,cy+8,f*0.3),hd=EP(cx+f*20,cy+2,11,12);
  var eye=EP(cx+f*24,cy-2,5,7);LY(s,sol,eye,1,0);
  var tongue=[[cx+f*26,cy+12],[cx+f*14,cy+34],[cx-f*10,cy+40]];LS(s,sol,tongue);
  LY(s,sol,hd,0);
  var w1=lens([cx-f*2,cy-12],[cx-f*48,cy-48],14),w2=lens([cx+f*2,cy-12],[cx-f*22,cy-56],12);[w1,w2].forEach(function(W){LS(s,sol,[W[0],W[Math.floor(W.length/2)]]);LY(s,sol,W,0);});
  var hl=strip45([cx-f*10,cy+12],[cx-f*30,cy+40],4,9),hl2=strip45([cx-f*30,cy+40],[cx-f*42,cy+56],3,2);LY(s,sol,hl2,0);LY(s,sol,hl,1.4,0);
  [[cx+f*6,cy+14,cx+f*14,cy+32],[cx,cy+15,cx,cy+34]].forEach(function(q){LS(s,sol,[[q[0],q[1]],[q[2],q[3]],[q[2]+f*4,q[3]+4]]);});
  LY(s,sol,th,1.6,45);var bands=[];for(var k=0;k<4;k++){var c=lerp([cx-f*12,cy+4],[cx-f*46,cy+14],k/4+0.12);bands.push([c[0]-f*2,c[1]-15],[c[0]+f*2,c[1]+15],[c[0]-f*2,c[1]-15]);}clipIn(s,[bands],ab,sol.slice());shX(s,sol,ab,f>0?cx-60:cx+10,f>0?cx-10:cx+60,2,f*-30);LY(s,sol,ab,0);
  // the orchid: drooping stem with flowers, sepals spread, a pouched lip
  var sx=150+f*96,stem=curve([[sx-f*30,4],[sx,40],[sx+f*10,80],[sx-f*6,130]],6);LS(s,sol,stem);
  [[sx,64,1],[sx-f*14,130,0.8]].forEach(function(q){var x=q[0],y=q[1],k=q[2];for(var p=0;p<5;p++){var a=-PI/2+p*TAU/5;LY(s,sol,lens([x,y],[x+Math.cos(a)*34*k,y+Math.sin(a)*30*k],8*k),0);}var lip=blob([[x-12*k,y+4],[x,y-6*k],[x+12*k,y+4],[x+10*k,y+26*k],[x-10*k,y+26*k]],5);stripes(s,sol,lip,1.8,0);LY(s,sol,lip,0);});
  var lv=[[150-f*130,196],[150-f*40,150]];bigLeaf48(s,sol,lv[0],lv[1],20,2.4,6);bigLeaf48(s,sol,[150-f*100,196],[150-f*150,110],16,0,5);
  var t=[];A(t,hatchEO([RP(4,4,296,196)],RR(R,6,7),90));behind(s,t,sol);return s;});

S('Tardigrade on moss',['Water Bear, Magnified','Eight Stubby Legs','Survives Almost Anything','Drop of Dew World','Claws on Every Foot'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-8,8),cy=RR(R,92,98);
  // a plump segmented microscopic animal ambling over moss fronds, stubby legs with claws, tube mouth; a microscope circle frames it
  var segs=[];var n=5;for(var i=0;i<n;i++){var x=cx-f*72+f*i*34,ry=34-Math.abs(i-1.8)*3;segs.push(EP(x,cy,22,ry));}
  var head=EP(cx+f*96,cy+2,22,24);var mouth=EP(cx+f*116,cy+6,5,5);
  var legx=[0,1,2,3];legx.forEach(function(i){var x=cx-f*62+f*i*42,top=cy+24;var lg=[[x-8,top],[x-9,top+22],[x+9,top+22],[x+8,top]];LY(s,sol,lg,0);for(var c=-1;c<=1;c++)LS(s,sol,[[x+c*5,top+22],[x+c*7+f*3,top+30],[x+c*7+f*6,top+28]]);});
  LY(s,sol,mouth,0);LY(s,sol,EP(cx+f*104,cy-8,2.4,2.4),0);LY(s,sol,head,0);
  for(var j=n-1;j>=0;j--){var P=segs[j];if(j%2)clipIn(s,[hatch(P,2.4,f*-60)],P,sol.slice());var dots=[];for(var d=0;d<3;d++){var q=[P[0][0]-22+12+d*10,cy-14+d*6];}LY(s,sol,P,0);}
  // moss: fronds with tiny leaves along curved stems
  var moss=[];for(var k=0;k<9;k++){var x0=10+k*34+RR(R,-6,6);var st=curve([[x0,196],[x0+RR(R,-10,10),170],[x0+RR(R,-14,14),cy+44+RR(R,-6,10)]],5);moss.push(st);for(var t=2;t<st.length-1;t+=2){var q=st[t];moss.push([q,[q[0]-6,q[1]-4]],[q,[q[0]+6,q[1]-4]]);}}
  behind(s,moss,sol);
  var ring=circle(150,100,96);var t=[];A(t,hatchEO([RP(4,4,296,196),EP(150,100,96,96)],RR(R,3,3.6),45));t.push(ring);behind(s,t,sol);
  return s;});

S('Penduline tit at its nest',['Felted Purse','Woven from Willow Down','Doorway Spout','Hanging Over the Marsh','Builder at Work'],function(R){
  var s=[],sol=[],f=f48(R),nx=150+f*RR(R,-46,-34),ny=RR(R,96,104);
  // a pear-shaped felted nest hanging from a willow twig tip, with a tube entrance; the masked little bird clinging to the spout
  var nest=blob([[nx,ny-60],[nx+26,ny-40],[nx+40,ny],[nx+34,ny+44],[nx,ny+60],[nx-34,ny+44],[nx-40,ny],[nx-26,ny-40]],6);
  var spout=[[nx+f*20,ny-12],[nx+f*46,ny-20],[nx+f*50,ny-8],[nx+f*24,ny+2]];var hole=EP(nx+f*48,ny-14,3,6);
  var bx=nx+f*76,by=ny+6;bird47(s,sol,R,bx,by,24,-f,{lean:-0.5,tail:1.2,beak:0.25,capG:0,breast:2,wg:1.4});
  var mask=lens([bx-f*4,by-42],[bx-f*24,by-42],4);LY(s,sol,mask,0);
  LY(s,sol,hole,1,0);LY(s,sol,spout,0);
  clipIn(s,[zz(nx-40,nx+40,ny-60,ny+60,5)],nest,sol.slice());
  shX(s,sol,nest,f>0?nx-40:nx+16,f>0?nx-16:nx+40,2.2,80);LY(s,sol,nest,0);
  // the willow twig with catkins and narrow leaves, reeds below
  var tw=curve([[150-f*150,30],[nx-f*30,34],[nx,ny-60]],8);LY(s,sol,tube(tw,function(u){return 3-u*1.6;}).P,0);
  var tw2=curve([[nx-f*20,36],[nx+f*60,40],[150+f*146,24]],6);LS(s,sol,tw2);
  for(var k2=0;k2<7;k2++){var q=tw2[Math.min(tw2.length-1,2+k2*2)];LY(s,sol,lens(q,[q[0]+f*RR(R,4,10),q[1]+RR(R,18,26)],3.4),0);}
  for(var k3=0;k3<4;k3++){var q2=tw[2+k3*3];LY(s,sol,lens(q2,[q2[0]-f*8,q2[1]+22],3),1.2,0);}
  var bg=[];reedBed(bg,R,4,296,196,40,90,18);bg.push(waterS(R,4,296,170,196,5,0.8));behind(s,bg,sol);sky(s,R,169,sol);return s;});

S('Sunbittern with wings spread',['Two Eyes on the Wings','Startle Display','Riverbank Warning','Sunset Pattern','Feathers Like a Mask'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-6,6),gy=RR(R,170,174);
  // heron-like bird facing us with both wings fanned up, each showing a big eye-spot of bars and bands; long neck, dagger bill, river stones
  var bx=cx,by=gy-40;
  var body=EP(bx,by-14,22,28);var nk=strip45([bx,by-34],[bx+f*6,by-80],7,6);var hd=EP(bx+f*8,by-86,10,9);var bill=[[bx+f*14,by-90],[bx+f*50,by-84],[bx+f*14,by-82]];
  var stripe=lens([bx+f*2,by-92],[bx+f*14,by-82],2);
  var wing=function(sd){var root=[bx+sd*12,by-30];var tip=[bx+sd*128,by-112],P=[root,[bx+sd*40,by-118],[bx+sd*92,by-136],tip,[bx+sd*136,by-60],[bx+sd*100,by-24],[bx+sd*50,by-6]];var W=blob(P,5);
    var sp=EP(bx+sd*86,by-80,26,20),sp2=EP(bx+sd*86,by-80,14,10),sp3=EP(bx+sd*86,by-80,6,5);
    var bars=[];for(var k=0;k<6;k++){var a=-PI*0.95+k*0.18;bars.push(root,[root[0]+sd*Math.cos(a)*-130,root[1]+Math.sin(a)*120],root);}
    LY(s,sol,sp3,1,0);LY(s,sol,sp2,0);clipIn(s,[hatch(sp,1.8,sd*45)],sp,sol.slice());LY(s,sol,sp,0);
    var feath=[];for(var k2=0;k2<8;k2++){var a2=-PI*0.75+k2*0.17;var q=[root[0]+sd*Math.cos(a2+PI)*-120,root[1]+Math.sin(a2+PI)*-118];}
    clipIn(s,[rows(Math.min(root[0],tip[0])-20,Math.max(root[0],tip[0])+20,by-60,by,4)],W,sol.slice());LY(s,sol,W,0);};
  LY(s,sol,EP(bx+f*10,by-88,2,2),0);LY(s,sol,stripe,0);LY(s,sol,bill,1,0);LY(s,sol,hd,1.8,30);LY(s,sol,nk,0);stripes(s,sol,body,2.4,90);LY(s,sol,body,0);
  [-1,1].forEach(function(sd){LY(s,sol,strip45([bx+sd*6,by+12],[bx+sd*10,gy],2,2),0);LS(s,sol,[[bx+sd*10,gy],[bx+sd*20,gy+2]]);});
  wing(-1);wing(1);
  var bg=[];rocks(bg,[],R,4,296,gy+10,18,6);bg.push([[4,gy],[296,gy]]);bg.push(waterS(R,4,296,gy+4,196,5,0.8));reedBed(bg,R,4,296,gy,30,70,10);behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Mangosteen halves on a plate',['Queen of Fruits','Purple Rind, White Segments','Six Petals Underneath','Market in Bangkok','Sticky Fingers'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-8,8),py=RR(R,150,156);
  // whole mangosteens with their green crowns, one twisted open to show the white segments in thick purple rind, on a plate
  var opn=[cx+f*10,py-30];var rind=EP(opn[0],opn[1],38,22),flesh=EP(opn[0],opn[1]-2,26,14);
  var segs=[];for(var k=0;k<6;k++){var a=k*TAU/6;segs.push([opn[0],opn[1]-2],[opn[0]+Math.cos(a)*26,opn[1]-2+Math.sin(a)*14],[opn[0],opn[1]-2]);}LS(s,sol,segs);
  var sp=[];for(var k2=0;k2<6;k2++){var a2=k2*TAU/6+0.5;sp.push(lens([opn[0]+Math.cos(a2)*8,opn[1]-2+Math.sin(a2)*4],[opn[0]+Math.cos(a2)*22,opn[1]-2+Math.sin(a2)*11],5));}sp.forEach(function(P){LS(s,sol,OP(P));});
  LY(s,sol,flesh,0);var rindS=arc(opn[0],opn[1],38,22,0,PI).concat(arc(opn[0],opn[1]+12,36,22,PI,0));LY(s,sol,rind,0);LY(s,sol,rindS,1.4,0);
  var top=[opn[0]-f*70,py-44];var whole=[[opn[0]-f*70,py-36],[opn[0]+f*68,py-42],[opn[0]-f*30,py-10]];
  whole.forEach(function(q,i){var x=q[0],y=q[1],r=RR(R,22,26);var cap=[];for(var p=0;p<5;p++){var a=-PI/2+(p-2)*0.55;cap.push(lens([x,y-r+6],[x+Math.sin(a)*18,y-r+6+Math.cos(a)*-10+10],5));}
    LY(s,sol,EP(x,y-r-2,3,4),0);LY(s,sol,RP(x-1.4,y-r-10,x+1.4,y-r-2),0);cap.forEach(function(P){LY(s,sol,P,1.4,0);});fruit46(s,sol,x,y,r,r*0.92,1.6,f,40);});
  plateS(s,sol,cx,py,110);
  var kn=[cx+f*96,py+14];knife42(s,sol,kn[0],kn[1],80,f);
  onT(s,R,py+14,sol);return s;});

S('Jabuticaba on a trunk',['Fruit on the Bark','Grapes Growing on Wood','Brazilian Backyard','Pick Before the Birds','Purple Polka Dots'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-10,10);
  // a smooth mottled trunk and forked limbs covered directly with round dark fruits, a few white flowers, a basket below
  var tr=[[cx-34,196],[cx-26,120],[cx-60,40],[cx-50,4],[cx-30,4],[cx-12,70],[cx+8,70],[cx+40,4],[cx+62,4],[cx+28,120],[cx+34,196]];var T=blob(tr,4).filter(function(p){return p[1]<=197;});
  var fr=[];for(var k=0;k<22;k++){var y=RR(R,10,180),x;if(y<70&&R()<0.5)x=cx-40+(70-y)*-0.25+RR(R,-10,10);else if(y<70)x=cx+28+(70-y)*0.35+RR(R,-10,10);else x=cx+RR(R,-30,30);fr.push([x,y]);}
  fr.sort(function(a,b){return a[1]-b[1];});
  fr.forEach(function(q,i){var r=RR(R,5,7);var P=EP(q[0],q[1],r,r);LY(s,sol,P,i%3?0:1.6,45);});
  var patches=[];for(var k2=0;k2<8;k2++){var x=cx+RR(R,-26,26),y=RR(R,90,190);patches.push(blob([[x-8,y-4],[x,y-8],[x+8,y-2],[x+2,y+8]],3));}patches.forEach(function(P){LS(s,sol,OP(P));});
  shX(s,sol,T,f>0?cx+10:cx-70,f>0?cx+70:cx-10,2.4,80);LY(s,sol,T,0);
  var bx=150-f*100,bb=186;var bk=[[bx-40,bb-34],[bx+40,bb-34],[bx+32,bb],[bx-32,bb]];for(var k3=0;k3<5;k3++)LY(s,sol,EP(bx-24+k3*12,bb-36,5,4),1.4,45);wicker39(s,sol,bk,bx-40,bx+40,bb-34,bb,6,10);LY(s,sol,bk,0);
  var bg=[];bg.push([[4,186],[296,186]]);A(bg,hatchEO([RP(4,186,296,196)],3,20));for(var k4=0;k4<8;k4++){var lx=RR(R,4,296),ly=RR(R,8,60);bg.push(lens([lx,ly],[lx+RR(R,-26,26),ly+RR(R,-8,14)],5));}behind(s,bg,sol);sky(s,R,185,sol);return s;});

S('Boojum tree in the desert',['Upside-Down Carrot','Cirio of Baja','Taller Than the Saguaro','Leafless After Rain','Strange Candle'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,166,170);
  // two tall tapering columnar trunks bristling with short twigs, one bending at the top, among cardon cacti and rocks
  var trees=[[150+f*RR(R,-10,10),150,0.25],[150-f*90,110,-0.5]];
  trees.forEach(function(q,i){var x=q[0],h=q[1],bend=q[2]*f;var pts=[[x,gy],[x+bend*6,gy-h*0.5],[x+bend*20,gy-h*0.85],[x+bend*44,gy-h]];var c=curve(pts,8);
    var T=tube(c,function(u){return (i?11:16)*(1-u*0.85)+1;}).P;
    var tw=[];for(var k=2;k<c.length-1;k+=1){var p=c[k],sd=k%2?1:-1,w=(i?11:16)*(1-k/c.length*0.85)+1;tw.push([p[0]+sd*w,p[1]],[p[0]+sd*(w+RR(R,5,9)),p[1]-RR(R,2,6)],[p[0]+sd*w,p[1]]);}
    LS(s,sol,tw);clipIn(s,[hatch(T,2.2,80)],RP(x+(f>0?2:-30),4,x+(f>0?30:-2),196),sol.slice());LY(s,sol,T,0);});
  // a cardon cactus with arms, rocks, low shrubs
  var cx=150+f*104,cb=gy+2;var col=function(x,y0,y1,w){return [[x-w,y1]].concat(arc(x,y0,w,w,PI,TAU)).concat([[x+w,y1]]);};
  var mainC=col(cx,gy-90,cb,9),arm1=[[cx+9,gy-40],[cx+24,gy-40]].concat(arc(cx+28,gy-64,6,6,PI*1.0,TAU)).concat([[cx+34,gy-34],[cx+9,gy-28]]);
  [arm1,mainC].forEach(function(P){LY(s,sol,P,0);clipIn(s,[rows(cx-12,cx+40,gy-96,cb,0.01+9999)],P,[]);});
  for(var r=-1;r<=1;r++)LS(s,sol,[[cx+r*4,gy-90],[cx+r*4,cb]]);
  var bg=[];rocks(bg,[],R,4,296,gy+18,14,5);gnd(bg,R,gy);hills(bg,R,gy-4,RR(R,20,34),4.5);behind(s,bg,sol);sky(s,R,gy-5,sol);return s;});

S('Agapanthus by a path',['Blue Globes Nodding','Lily of the Nile','Summer Border','Fireworks on Stalks','Gravel and Strappy Leaves'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,150,156);
  // tall stalks topped with round umbels of trumpet florets above clumps of strap leaves, a gravel path curving past, a garden wall
  var heads=[[150-f*70,46,1],[150+f*10,30,1.1],[150+f*80,58,0.9]];
  heads.forEach(function(q){var x=q[0],y=q[1],k=q[2];var fl=[];var n=9;for(var i=0;i<n;i++){var a=-PI*0.95+i*PI*1.9/(n-1)+RR(R,-0.08,0.08),L=RR(R,22,30)*k;var e=[x+Math.cos(a)*L,y+Math.sin(a)*L*0.9];fl.push([x,y],e,[e[0]+Math.cos(a+0.4)*6,e[1]+Math.sin(a+0.4)*6],[e[0]+Math.cos(a-0.4)*6,e[1]+Math.sin(a-0.4)*6],e,[x,y]);}
    LS(s,sol,fl);LY(s,sol,EP(x,y,3,3),0);LY(s,sol,strip45([x,y+2],[x+RR(R,-6,6),gy-6],1.8,2.4),0);});
  for(var c=0;c<3;c++){var x=heads[c][0];var lv=[];for(var j=0;j<6;j++){var a=-PI/2+(j-2.5)*0.32,L=RR(R,40,60);lv.push(lens([x,gy],[x+Math.cos(a)*L*1.4,gy+Math.sin(a)*L*0.9+12],4));}lv.forEach(function(P,j){LY(s,sol,P,0);});}
  var path=[[4,196]].concat(quad([4,196],[150,gy+8],[296,gy+16],10)).concat([[296,196]]);var gr=[];for(var y=gy+20,d=1;y<196;y+=6,d=-d){var w=wave(4,296,y,0.8,6,R()*6);if(d<0)w.reverse();A(gr,w);}clipIn(s,[gr],path,sol.slice());LS(s,sol,quad([4,196],[150,gy+8],[296,gy+16],10));
  var bg=[];bg.push([[4,gy],[296,gy]]);A(bg,[brickS(4,gy-60,296,gy,RR(R,22,26),10)]);bg.push(merlons(4,296,gy-60,6,14));behind(s,bg,sol);sky(s,R,gy-67,sol);return s;});

S('Clivia in a pot',['Orange Trumpets','Shade Lover','Windowsill Bloom','Fat Strap Leaves','Late Winter Flowering'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-10,10),ty=RR(R,166,170);
  // a glazed pot with a fan of thick arching strap leaves and a stout stalk holding a ball of trumpet flowers
  var hx=cx+f*6,hy=RR(R,46,52);
  var fls=[];for(var i=0;i<9;i++){var a=-PI*0.9+i*PI*0.85/4*(i<5?1:1)*0.45+(i>=5?PI*0.2:0);var a2=-PI+i*PI/8;var e=[hx+Math.cos(a2)*30,hy+Math.sin(a2)*24+8];fls.push(e);}
  fls.forEach(function(e,i){var ang=Math.atan2(e[1]-hy,e[0]-hx);var tr=[[hx+Math.cos(ang)*6,hy+Math.sin(ang)*6],[e[0]+Math.cos(ang+0.5)*10,e[1]+Math.sin(ang+0.5)*10],[e[0]+Math.cos(ang)*14,e[1]+Math.sin(ang)*14],[e[0]+Math.cos(ang-0.5)*10,e[1]+Math.sin(ang-0.5)*10]];LY(s,sol,tr,i%2?1.6:0,ang*180/PI+90);});
  LY(s,sol,strip45([hx,hy],[cx,ty-60],4,6),0);
  var lv=[];for(var j=0;j<9;j++){var sd=j%2?1:-1,t=Math.floor(j/2)/4,L=RR(R,70,96)*(1-t*0.3);var base=[cx+sd*4,ty-58],tip=[cx+sd*(30+t*90),ty-58-L*(0.9-t*0.6)];var mid=[(base[0]+tip[0])/2-sd*10,(base[1]+tip[1])/2-26];var c=curve([base,mid,tip],8);lv.push(tube(c,function(u){return 7*(1-u*0.6);}).P);}
  lv.forEach(function(P,j){LY(s,sol,P,j%3===0?2:0,30);});
  var pot=rev47(cx,ty,58,function(t){return 34+t*10;},10);var rim=RP(cx-48,ty-64,cx+48,ty-56);LY(s,sol,rim,0);stripes(s,sol,pot,3.2,f*30);LY(s,sol,pot,0);
  LY(s,sol,EP(cx,ty+3,40,4),0);
  var w=[];var x0=150-f*120;w.push(RP(x0-30,20,x0+30,ty-30));w.push([[x0,20],[x0,ty-30]]);w.push([[x0-30,(20+ty-30)/2],[x0+30,(20+ty-30)/2]]);behind(s,w,sol);sol.push(RP(x0-30,20,x0+30,ty-30));
  onT(s,R,ty+4,sol);return s;});

S('Pitaya on a cactus',['Dragon Fruit Ripening','Climbing Cactus','Scales of Pink','Night Bloomer\'s Fruit','Hanging from the Post'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,176,180),px=150+f*RR(R,-10,10);
  // a concrete post with a ring frame at the top, three-ribbed cactus stems spilling over it, fruits with flame-like scales hanging off them
  var post=RP(px-8,70,px+8,gy);var ring=EP(px,70,52,10);
  var stems=[[-1,0.2],[1,0.1],[-1,0.9],[1,0.8],[-0.2,1.2]];
  var fruits=[];stems.forEach(function(q,i){var sd=q[0],ln=q[1];var pts=[[px+sd*10,70],[px+sd*50,60-ln*10],[px+sd*80,90+ln*30],[px+sd*(90+ln*10),130+ln*30]];var c=curve(pts,6);var T=tube(c,function(u){return 6;}).P;
    var rib=c;LS(s,sol,rib.concat([]));fruits.push(c[Math.min(c.length-1,Math.round(c.length*0.6))]);LY(s,sol,T,i%2?0:1.8,60);});
  fruits.slice(0,3).forEach(function(q,i){var x=q[0]+(q[0]>px?6:-6),y=q[1]+18;var F=EP(x,y,15,19);var sc=[];for(var k=0;k<6;k++){var a=-PI/2+k*TAU/6+0.3;var b=[x+Math.cos(a)*12,y+Math.sin(a)*16];sc.push(lens(b,[b[0]+Math.cos(a)*10,b[1]+Math.sin(a)*12-6],3));}
    sc.forEach(function(P){LY(s,sol,P,0);});clipIn(s,[hatch(F,2,40)],F,sol.slice());LY(s,sol,F,0);LS(s,sol,[[x,y-18],q]);});
  LY(s,sol,ring,0);stripes(s,sol,post,2.6,90);LY(s,sol,post,0);
  var bg=[];gnd(bg,R,gy);for(var k2=0;k2<3;k2++){var x=[40,150,260][k2]+(k2===1?f*0:0);if(Math.abs(x-px)<60)continue;bg.push(RP(x-5,100,x+5,gy));bg.push(arc(x,100,32,6,0,TAU));}hills(bg,R,gy-6,RR(R,12,20),5);behind(s,bg,sol);sky(s,R,gy-7,sol);return s;});

S('Lavoir in a village',['Washing at the Spring','Roof Over the Basin','Monday Linen','Water Through Stone','Gossip Under Tiles'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,160,164),cx=150+f*RR(R,-8,8);
  // an open-sided public wash house: tiled roof on timber posts over a long stone basin with sloping scrubbing stones, a spout, linen on a line
  var w=118,top=gy-110,ey=gy-58;
  var roof=[[cx-w-14,ey],[cx-w+20,top],[cx+w-20,top],[cx+w+14,ey]];var eave=RP(cx-w-14,ey,cx+w+14,ey+6);
  var posts=[cx-w+4,cx-w*0.33,cx+w*0.33,cx+w-4];
  var basin=RP(cx-w+14,gy-24,cx+w-14,gy);var water=RP(cx-w+20,gy-20,cx+w-20,gy-14);
  var slab=[];for(var k=0;k<5;k++){var x=cx-w+22+k*(w*2-44)/5;slab.push([[x,gy-24],[x+6,gy-34],[x+(w*2-44)/5-4,gy-34],[x+(w*2-44)/5-2,gy-24]]);}
  slab.forEach(function(P){LY(s,sol,P,1.6,0);});LY(s,sol,water,0);clipIn(s,[waterS(R,cx-w+20,cx+w-20,gy-19,gy-15,2,0.4)],water,[]);clipIn(s,[brickS(cx-w+14,gy-24,cx+w-14,gy,20,8)],basin,sol.slice());LY(s,sol,basin,0);
  var sp=[cx-f*(w-24),gy-60];LY(s,sol,RP(sp[0]-10,gy-70,sp[0]+10,gy-24),2,90);LY(s,sol,strip45([sp[0],gy-56],[sp[0]+f*14,gy-56],2,2),0);LS(s,sol,[[sp[0]+f*14,gy-54],[sp[0]+f*15,gy-30]]);
  posts.forEach(function(x){LY(s,sol,RP(x-4,ey+6,x+4,gy-24),0);LY(s,sol,[[x-4,ey+18],[x-14,ey+6],[x+14,ey+6],[x+4,ey+18]],0);});
  LY(s,sol,eave,0);clipIn(s,[scallopRows(cx-w-14,cx+w+14,top+2,ey,10,6)],roof,sol.slice());LY(s,sol,roof,0);
  // washing line with sheets to one side, village houses behind
  var lx=cx+f*(w+20);var ln=[[cx+f*(w-10),ey+10],[lx+f*40,ey+4]];LS(s,sol,ln);
  var sh=[[lx-10,ey+8],[lx+14,ey+7],[lx+16,ey+46],[lx-8,ey+48]];stripes(s,sol,sh,3,0);LY(s,sol,sh,0);
  var bg=[];gnd(bg,R,gy);[[-130,-70],[60,-80],[130,-60]].forEach(function(q){var x=150+q[0],h=-q[1];bg.push([[x-28,gy-8],[x-28,gy-h],[x,gy-h-24],[x+28,gy-h],[x+28,gy-8]]);bg.push(RP(x-8,gy-h+10,x+8,gy-h+26));});behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Cliff dwellings in a canyon',['Rooms Under the Overhang','Ladders Between Ledges','Sandstone Alcove','Ancient Masonry','Shadow and Stone'],function(R){
  var s=[],sol=[],f=f48(R),ay=RR(R,60,66);
  // a deep alcove in the canyon wall sheltering stone-built rooms and a round tower, T-shaped doors, ladders; striped rock above and below
  var alc=[[20,150]].concat(quad([20,150],[40,ay-40],[150,ay-30],12)).concat(quad([150,ay-30],[262,ay-40],[280,150],12));
  var rooms=[];var x=36;while(x<258){var w=RR(R,26,40),h=RR(R,26,46),b=150-RR(R,0,8);if(x+w>264)break;rooms.push([x,b-h,x+w,b]);x+=w+RR(R,-2,4);}
  var tw=[150+f*RR(R,30,60),150];var tower=[[tw[0]-14,tw[1]]].concat([[tw[0]-14,tw[1]-60]]).concat(arc(tw[0],tw[1]-60,14,4,PI,TAU)).concat([[tw[0]+14,tw[1]]]);
  LY(s,sol,RP(tw[0]-4,tw[1]-42,tw[0]+4,tw[1]-32),1,0);clipIn(s,[brickS(tw[0]-14,tw[1]-60,tw[0]+14,tw[1],7,5)],tower,[]);LY(s,sol,tower,0);
  rooms.forEach(function(q,i){var P=RP(q[0],q[1],q[2],q[3]);if(i%2){var dx=(q[0]+q[2])/2,dy=q[3]-6;var door=[[dx-3,dy],[dx-3,dy-8],[dx-7,dy-8],[dx-7,dy-16],[dx+7,dy-16],[dx+7,dy-8],[dx+3,dy-8],[dx+3,dy]];LY(s,sol,door,1,0);}
    else LY(s,sol,RP((q[0]+q[2])/2-4,q[1]+8,(q[0]+q[2])/2+4,q[1]+14),1,0);clipIn(s,[brickS(q[0],q[1],q[2],q[3],9,6)],P,sol.slice());LY(s,sol,P,0);
    for(var v=0;v<3;v++){var bx=q[0]+6+v*((q[2]-q[0]-12)/2);LS(s,sol,[[bx,q[1]+2],[bx,q[1]-3]]);}});
  var ld=[150-f*70,150];ladder(s,[ld[0],150],[ld[0]+f*10,196],10,6);
  var shadow=[];var sw=alc.slice();clipIn(s,[hatch(alc,2,0)],[[20,150]].concat(quad([20,150],[40,ay-40],[150,ay-30],12)).concat(quad([150,ay-30],[262,ay-40],[280,150],12)).map(function(p){return [p[0],Math.min(p[1],ay+10)];}),sol.slice());
  LS(s,sol,OP(alc));sol.push(alc);
  var rk=[];for(var y=8,d=1;y<196;y+=RR(R,6,9),d=-d){var w2=wave(4,296,y,1.6,RR(R,40,80),R()*6);if(d<0)w2.reverse();rk.push(w2);}rk.push([[4,150],[296,150]]);behind(s,rk,sol);return s;});

S('Machiya townhouse',['Lattice to the Street','Kyoto Frontage','Eel\'s Bed House','Noren in the Doorway','Tiles and Cedar'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,168,172),cx=150+f*RR(R,-6,6);
  // a narrow two-storey wooden town house: tiled pent roof between storeys, fine vertical lattice screens, a doorway curtain, a bench, lantern
  var w=104,top=gy-150,mid=gy-80;
  var up=RP(cx-w+8,top+16,cx+w-8,mid-14);var upw=RP(cx-w*0.6,top+28,cx+w*0.6,mid-24);
  var pent=[[cx-w-12,mid],[cx-w+4,mid-16],[cx+w-4,mid-16],[cx+w+12,mid]];var roof=[[cx-w-16,top+16],[cx-w,top],[cx+w,top],[cx+w+16,top+16]];
  var lat=RP(cx-w+6,mid+6,cx+w*0.15,gy-10);var door=RP(cx+w*0.25,mid+6,cx+w-6,gy);
  var noren=[];for(var k=0;k<3;k++){var x0=cx+w*0.25+k*(w*0.75-6)/3;noren.push(RP(x0+1,mid+8,x0+(w*0.75-6)/3-1,mid+40));}
  noren.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,EP((noren[1][0][0]+noren[1][1][0])/2,mid+24,5,5),0);
  clipIn(s,[hatch(door,2.2,90)],door,sol.slice());LY(s,sol,door,0);
  LS(s,sol,zz(cx-w+8,cx+w*0.15-2,mid+8,gy-12,3).length?(function(){var p=[];for(var x=cx-w+9,d=1;x<cx+w*0.15-1;x+=4.6,d=-d)p.push(d>0?[x,mid+7]:[x,gy-11],d>0?[x,gy-11]:[x,mid+7]);return p;})():[]);LY(s,sol,lat,0);
  var bench=RP(cx-w+4,gy-22,cx-w*0.2,gy-16);LY(s,sol,bench,0);
  LS(s,sol,(function(){var p=[];for(var x=cx-w*0.6+2,d=1;x<cx+w*0.6-1;x+=6,d=-d)p.push(d>0?[x,top+29]:[x,mid-25],d>0?[x,mid-25]:[x,top+29]);return p;})());LY(s,sol,upw,0);
  clipIn(s,[scallopRows(cx-w-12,cx+w+12,mid-14,mid,8,5)],pent,sol.slice());LY(s,sol,pent,0);clipIn(s,[hatch(up,4.2,90)],up,sol.slice());LY(s,sol,up,0);
  clipIn(s,[scallopRows(cx-w-16,cx+w+16,top+2,top+16,8,5)],roof,sol.slice());LY(s,sol,roof,0);
  var lx=cx-f*(w+20);LY(s,sol,EP(lx,mid+10,10,14),0);LS(s,sol,[[lx,mid-4],[lx,mid-30],[cx-f*w,mid-30]]);
  // neighbouring houses' edges and the street gutter
  var bg=[];bg.push(RP(4,top+30,cx-w-16,gy));bg.push(RP(cx+w+16,top+40,296,gy));
  bg.push([[4,gy],[296,gy]]);A(bg,hatchEO([RP(4,gy,296,196)],3.6,10));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Dacha with a garden',['Weekend in the Country','Carved Window Frames','Cucumbers and Currants','Samovar on the Porch','Birch Fence'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,148,152),cx=150+f*RR(R,30,46);
  // small wooden country house with carved window surrounds, steep roof, porch; vegetable beds with stakes, a picket fence, birches
  var w=58,top=gy-70;var walls=RP(cx-w,top,cx+w,gy);var roof=[[cx-w-10,top],[cx,top-50],[cx+w+10,top]];
  var wins=[[cx-30,top+18],[cx+30,top+18]];
  wins.forEach(function(q){var x=q[0],y=q[1];var fr=[[x-14,y+30],[x-14,y],[x,y-10],[x+14,y],[x+14,y+30]];LY(s,sol,RP(x-9,y+2,x+9,y+26),0);LS(s,sol,[[x,y+2],[x,y+26]]);LS(s,sol,[[x-9,y+12],[x+9,y+12]]);LY(s,sol,fr,0);LS(s,sol,zz(x-14,x+14,y+30,y+34,3.5));});
  var gw=EP(cx,top-22,8,8);LY(s,sol,gw,0);LS(s,sol,[[cx-8,top-22],[cx+8,top-22]]);
  clipIn(s,[hatch(roof,2.6,f*30)],roof,sol.slice());LY(s,sol,roof,0);clipIn(s,[rows(cx-w,cx+w,top+4,gy,6)],walls,sol.slice());LY(s,sol,walls,0);
  var por=[cx-f*(w+30),gy];LY(s,sol,[[por[0]-26,gy-46],[por[0]+26,gy-46],[por[0]+30,gy-40],[por[0]-30,gy-40]],1.6,0);[por[0]-24,por[0]+24].forEach(function(x){LY(s,sol,RP(x-2,gy-40,x+2,gy),0);});LY(s,sol,RP(por[0]-26,gy-14,por[0]+26,gy-10),0);
  // beds with stakes and leaves, fence
  var beds=[];for(var b=0;b<3;b++){var y=gy+12+b*12,x0=20,x1=170;if(f<0){x0=130;x1=280;}var bd=[[x0,y],[x1,y],[x1+6,y+6],[x0-6,y+6]];LY(s,sol,bd,b%2?0:2.4,0);for(var k=0;k<6;k++){var x=x0+10+k*(x1-x0-20)/5;LS(s,sol,[[x,y],[x,y-16],[x+6,y-20]]);}}
  var fence=comb(4,296,gy-2,22,9);LS(s,sol,fence);LS(s,sol,[[4,gy-14],[296,gy-14]]);
  var bg=[];[150-f*120,150-f*90].forEach(function(x,i){var h=110+i*20;bg.push(RP(x-3,gy-h,x+3,gy));for(var y=gy-h+10;y<gy;y+=14)bg.push([[x-3,y],[x+3,y+2]]);bg.push(scallop(x,gy-h+6,22,20,7,0.3));});
  gnd(bg,R,gy+40);behind(s,bg,sol);sky(s,R,gy-3,sol);return s;});

S('Crannog on a loch',['Island Built by Hand','Causeway of Piles','Thatch Above the Water','Iron Age Homestead','Mist Off the Hills'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,120,126),cx=150+f*RR(R,-10,10);
  // a round thatched house on a timber platform raised on piles in a loch, palisade and a walkway to the shore, a dugout canoe tied up
  var pf=wy-6,rx=62;var plat=[[cx-rx-16,pf],[cx+rx+16,pf],[cx+rx+10,pf+8],[cx-rx-10,pf+8]];
  var hut=[[cx-48,pf]].concat([[cx-48,pf-26]]).concat([[cx,pf-88]]).concat([[cx+48,pf-26],[cx+48,pf]]);var thatch=[[cx-56,pf-24],[cx,pf-90],[cx+56,pf-24]];
  var door=archP(cx+f*6,pf,9,12);LY(s,sol,door,1.6,90);
  var th=[];for(var k=0;k<5;k++){var y=pf-30-k*12;var hw=(y-(pf-90))*0.85;th.push(wave(cx-hw,cx+hw,y,1.2,6,k));}th.forEach(function(w){LS(s,sol,w);});
  clipIn(s,[hatch(thatch,2.4,f*70)],thatch,sol.slice());LY(s,sol,thatch,0);clipIn(s,[hatch(RP(cx-48,pf-26,cx+48,pf),3,90)],RP(cx-48,pf-26,cx+48,pf),sol.slice());LY(s,sol,hut,0);
  var pal=comb(cx-rx-14,cx+rx+14,pf,14,6);LS(s,sol,pal);LY(s,sol,plat,1.6,0);
  var piles=[];for(var x=cx-rx-8;x<=cx+rx+8;x+=10)piles.push([[x,pf+8],[x,wy+20]]);piles.forEach(function(p){LS(s,sol,p);});
  var wk=[[cx+f*(rx+14),pf+2],[150+f*150,pf+14]];LY(s,sol,strip45(wk[0],wk[1],2.4,2.4),0);for(var t=0.2;t<1;t+=0.2){var q=lerp(wk[0],wk[1],t);LS(s,sol,[[q[0],q[1]],[q[0],q[1]+16]]);}
  var cn=[cx-f*(rx+10),wy+16];LY(s,sol,[[cn[0]-30,cn[1]-4],[cn[0]+30,cn[1]-4],[cn[0]+22,cn[1]+4],[cn[0]-22,cn[1]+4]],2,0);LS(s,sol,[[cn[0]+f*30,cn[1]-4],[cx-f*rx,pf+8]]);
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+5,195,RR(R,6,7),1)));peaks(bg,R,wy-1,RR(R,40,56),3,4.2);behind(s,bg,sol);sky(s,R,wy-2,sol);return s;});

S('Nuraghe on a hillside',['Tower of Dry Stone','Bronze Age Sentinel','Sardinian Hill','Corbelled Inside','Cork Oaks Around'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,160,166),cx=150+f*RR(R,-14,14);
  // a truncated conical tower of huge rough stones with a low doorway and lintel, ruined side towers, cork oaks and wild olive scrub
  var b=gy-6,h=118,w0=64,w1=40;var tower=[[cx-w0,b],[cx-w1,b-h],[cx+w1,b-h],[cx+w0,b]];
  var door=[[cx-9,b],[cx-9,b-24],[cx+9,b-24],[cx+9,b]];var lint=RP(cx-16,b-30,cx+16,b-24);
  var stones=[];var row=0;for(var y=b;y>b-h+2;y-=RR(R,11,14),row++){var hw=w0-(b-y)/h*(w0-w1);var x=cx-hw+(row%2)*10,p=[[cx-hw,y]];while(x<cx+hw){x+=RR(R,14,22);p.push([Math.min(x,cx+hw),y],[Math.min(x,cx+hw),y-RR(R,10,13)],[Math.min(x,cx+hw),y]);}stones.push(p);}
  LY(s,sol,door,0);clipIn(s,[hatch(door,1.6,90)],door,[]);LY(s,sol,lint,1.2,0);
  clipIn(s,stones,tower,sol.slice());shX(s,sol,tower,f>0?cx+w0*0.45:cx-w0,f>0?cx+w0:cx-w0*0.45,2.6,80);LY(s,sol,tower,0);
  var st=[[cx-w0-50,b],[cx-w0-46,b-40],[cx-w0-20,b-46],[cx-w0,b-30]];LY(s,sol,st,0);clipIn(s,[hatch(st,4,10)],st,sol.slice());var st2=[[cx+w0,b-22],[cx+w0+28,b-34],[cx+w0+44,b-20],[cx+w0+50,b]];LY(s,sol,st2,0);clipIn(s,[hatch(st2,4,-10)],st2,sol.slice());
  // cork oaks: twisted trunk, rounded crown
  [150-f*120,150+f*124].forEach(function(x,i){var tb=gy+4,tt=gy-44-i*8;var tr=[[x-6,tb],[x-4,tt],[x+4,tt],[x+6,tb]];var cr=scallop(x,tt-20,34,22,8,0.25);cr.pop();LY(s,sol,cr,2.4,40);LY(s,sol,tr,1.4,90);});
  var bg=[];gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,26,40),4.6);behind(s,bg,sol);sky(s,R,gy-3,sol);return s;});

S('Nacreous clouds over snow',['Mother-of-Pearl Sky','Polar Stratosphere','After Sunset Glow','Iridescent Ribbons','Cold Enough to Shine'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,138,144);
  // layered lens-shaped iridescent clouds high above a snowfield, banded with fine contour lines, a snow-laden hut and fence posts
  var cl=[[150-f*40,40,110,16],[150+f*60,72,90,12],[150-f*80,96,70,9]];
  cl.forEach(function(q){var x=q[0],y=q[1],w=q[2],hh=q[3];var P=lens([x-w,y+4],[x+w,y-4],hh);for(var k=1;k<4;k++){var P2=lens([x-w*(1-k*0.22),y+4-k],[x+w*(1-k*0.2),y-4-k*0.5],hh*(1-k*0.25));LS(s,sol,OP(P2));}clipIn(s,[hatch(P,2.2,-2)],lens([x-w,y+4],[x+w*0.2,y],hh),sol.slice());LY(s,sol,P,0);});
  var hx=150+f*90;var hut=[[hx-26,gy+4],[hx-26,gy-20],[hx,gy-40],[hx+26,gy-20],[hx+26,gy+4]];var snow=[[hx-32,gy-18],[hx,gy-44],[hx+32,gy-18],[hx+26,gy-14],[hx,gy-36],[hx-26,gy-14]];LY(s,sol,snow,0);LY(s,sol,RP(hx-6,gy-12,hx+6,gy+4),1.2,90);clipIn(s,[rows(hx-26,hx+26,gy-18,gy+4,4)],hut,sol.slice());LY(s,sol,hut,0);
  var fp=[];for(var k2=0;k2<6;k2++){var x=20+k2*30*(f>0?1:1);if(Math.abs(x-hx)<40)continue;LY(s,sol,RP(x-2,gy+10-k2,x+2,gy+24-k2),0);LY(s,sol,EP(x,gy+10-k2,4,2),0);}
  var bg=[];snowBG(s,R,bg,sol,gy+8);return s;});

S('Light pillars over a town',['Ice in the Air','Columns of Lamplight','Minus Thirty at Night','Streetlights Reaching Up','Frozen Shimmer'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,150,156);
  // tall vertical beams rising from each street lamp into a dark sky full of ice crystals, over a row of snowy roofs
  var lamps=[];for(var k=0;k<6;k++){lamps.push(30+k*48+RR(R,-6,6));}
  var houses=[];var x=4;while(x<290){var w=RR(R,36,52),h=RR(R,26,46);houses.push([x,w,h]);x+=w+RR(R,0,6);}
  houses.forEach(function(q){var x0=q[0],w=q[1],h=q[2],top=gy-h;var P=[[x0,gy],[x0,top],[x0+w/2,top-18],[x0+w,top],[x0+w,gy]];LY(s,sol,RP(x0+w/2-5,top+8,x0+w/2+5,top+18),1.2,0);LY(s,sol,[[x0-2,top+2],[x0+w/2,top-20],[x0+w+2,top+2],[x0+w,top+5],[x0+w/2,top-15],[x0,top+5]],0);LY(s,sol,P,4,90);});
  lamps.forEach(function(lx,i){var top=RR(R,8,30),b=gy-60-RR(R,0,20);var beam=[[lx-3,b],[lx-2,top],[lx+2,top],[lx+3,b]];behind(s,[OP(beam)],sol.slice());sol.push(beam);LS(s,sol,[[lx,b],[lx,b+4]]);});
  var t=[];A(t,hatchEO([RP(4,4,296,gy)],RR(R,4.4,5),90-8));behind(s,t,sol);
  var g=[];snowBG(s,R,g,sol,gy+6);return s;});

S('Sun dogs over a frozen field',['Three Suns at Noon','Halo and Parhelia','Arctic Mock Suns','Diamond Dust Morning','Ring Round the Sun'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,140,146),sx=150+f*RR(R,-10,10),sy=RR(R,64,70);
  // the low sun with a 22-degree halo ring and bright mock suns on either side, a parhelic arc, fence and a lone spruce below
  var r=56;var halo=circle(sx,sy,r),halo2=circle(sx,sy,r+5);
  var sun=EP(sx,sy,11,11);var rays=[];for(var k=0;k<12;k++){var a=k*TAU/12;rays.push([sx+Math.cos(a)*14,sy+Math.sin(a)*14],[sx+Math.cos(a)*22,sy+Math.sin(a)*22],[sx+Math.cos(a)*14,sy+Math.sin(a)*14]);}
  LY(s,sol,sun,1.4,0);LS(s,sol,rays);
  [-1,1].forEach(function(sd){var d=[sx+sd*(r+2),sy];var dog=lens([d[0]-sd*4,d[1]-10],[d[0]+sd*4,d[1]+10],5);LY(s,sol,dog,1,0);LS(s,sol,[[d[0]+sd*6,sy],[d[0]+sd*34,sy+2]]);});
  LS(s,sol,halo);LS(s,sol,halo2);LS(s,sol,[[4,sy+2],[sx-r-40,sy+2]]);LS(s,sol,[[sx+r+40,sy+2],[296,sy+2]]);LS(s,sol,arc(sx,sy-r-8,46,12,PI*1.1,PI*1.9));
  sol.push(EP(sx,sy,r+6,r+6));
  var sp=150-f*110;var tree=pine(sp,gy+6,60);A(s,[]);var pt=[];A(pt,tree);behind(s,pt,sol);
  var fence=[];for(var x=4;x<296;x+=24){fence.push([[x,gy+16],[x,gy-6]]);}fence.push([[4,gy+2],[296,gy+2]]);behind(s,fence,sol);
  var bg=[];snowBG(s,R,bg,sol,gy+4);return s;});

// ---- batch 48 master: a view from above (type 3): a star fort seen from the air ----
MASTER={name:'Star fort from above',titles:['Five Points and a Moat','Bastions from the Air','Geometry of a Siege','Garrison Town, Overhead','Ravelins in the Water','Map of a Fortress'],build:function(R){
  var s=[],sol=[],c=[150+RR(R,-4,4),102+RR(R,-1,1)],rot0=-PI/2+RR(R,-0.12,0.12),Rv=RR(R,54,57),Rt=Rv*1.42;
  var V=[],D=[];for(var i=0;i<5;i++){var a=rot0+i*TAU/5;D.push([Math.cos(a),Math.sin(a)]);V.push([c[0]+Math.cos(a)*Rv,c[1]+Math.sin(a)*Rv]);}
  var star=[];for(var i2=0;i2<5;i2++){var v=V[i2],pv=V[(i2+4)%5],nv=V[(i2+1)%5],d=D[i2];
    var s1=lerp(v,pv,0.3),s2=lerp(v,nv,0.3),o=function(p){var dx=p[0]-c[0],dy=p[1]-c[1],l=Math.hypot(dx,dy);return [p[0]+dx/l*9,p[1]+dy/l*9];};
    star.push(s1,o(s1),[c[0]+d[0]*Rt,c[1]+d[1]*Rt],o(s2),s2);}
  var inner=scaleAbout(star,c[0],c[1],0.84);var moat=[];for(var i3=0;i3<5;i3++){var d3=D[i3];moat.push([c[0]+d3[0]*Rt*1.13,c[1]+d3[1]*Rt*1.13]);var m3=lerp(V[i3],V[(i3+1)%5],0.5),dx3=m3[0]-c[0],dy3=m3[1]-c[1],l3=Math.hypot(dx3,dy3);moat.push([m3[0]+dx3/l3*36,m3[1]+dy3/l3*36]);}
  var glac=scaleAbout(moat,c[0],c[1],1.06);
  // ---- inside the walls: parade ground, barrack blocks round it, a chapel, a well, rows of trees, magazine ----
  var pg=RP(c[0]-22,c[1]-14,c[0]+22,c[1]+14);
  var well=EP(c[0],c[1],4,4);LY(s,sol,well,0);LS(s,sol,[[c[0]-22,c[1]],[c[0]-4,c[1]]]);LS(s,sol,[[c[0]+4,c[1]],[c[0]+22,c[1]]]);LS(s,sol,[[c[0],c[1]-14],[c[0],c[1]-4]]);LS(s,sol,[[c[0],c[1]+4],[c[0],c[1]+14]]);LY(s,sol,pg,0);
  var blocks=[[c[0]-26,c[1]-30,c[0]+26,c[1]-20,0],[c[0]-26,c[1]+20,c[0]+26,c[1]+30,0],[c[0]-38,c[1]-16,c[0]-28,c[1]+16,1],[c[0]+28,c[1]-16,c[0]+38,c[1]+16,1]];
  blocks.forEach(function(q){var P=RP(q[0],q[1],q[2],q[3]);var half=q[4]?RP(q[0],q[1],(q[0]+q[2])/2,q[3]):RP(q[0],q[1],q[2],(q[1]+q[3])/2);clipIn(s,[q[4]?rows(half[0][0],half[1][0],half[0][1],half[2][1],1.8):zz(half[0][0],half[1][0],half[0][1],half[2][1],1.8)],half,[]);
    if(q[4])LS(s,sol,[[(q[0]+q[2])/2,q[1]],[(q[0]+q[2])/2,q[3]]]);else LS(s,sol,[[q[0],(q[1]+q[3])/2],[q[2],(q[1]+q[3])/2]]);LY(s,sol,P,0);});
  // chapel: cross-shaped roof plan with a tower square
  var ch=[c[0]+RR(R,-6,6),c[1]-42];var cr=[[ch[0]-4,ch[1]-8],[ch[0]+4,ch[1]-8],[ch[0]+4,ch[1]-3],[ch[0]+10,ch[1]-3],[ch[0]+10,ch[1]+3],[ch[0]+4,ch[1]+3],[ch[0]+4,ch[1]+8],[ch[0]-4,ch[1]+8],[ch[0]-4,ch[1]+3],[ch[0]-10,ch[1]+3],[ch[0]-10,ch[1]-3],[ch[0]-4,ch[1]-3]];
  LS(s,sol,[[ch[0],ch[1]-8],[ch[0],ch[1]+8]]);LS(s,sol,[[ch[0]-10,ch[1]],[ch[0]+10,ch[1]]]);LY(s,sol,cr,0);
  // powder magazine and storehouses in the bastion throats
  for(var b=0;b<5;b++){var p=lerp(c,V[b],0.78),d2=D[b],tn=[-d2[1],d2[0]];var w=6,h=4;var P=[[p[0]+tn[0]*w-d2[0]*h,p[1]+tn[1]*w-d2[1]*h],[p[0]-tn[0]*w-d2[0]*h,p[1]-tn[1]*w-d2[1]*h],[p[0]-tn[0]*w+d2[0]*h,p[1]-tn[1]*w+d2[1]*h],[p[0]+tn[0]*w+d2[0]*h,p[1]+tn[1]*w+d2[1]*h]];LY(s,sol,P,0);
    // gun positions along the bastion faces: little notches
    }
  // trees lining the inner road: a ring of small round crowns
  var trees=[];for(var k=0;k<10;k++){var a=rot0+PI/5+k*TAU/10,rr=Rv*0.58;trees.push(EP(c[0]+Math.cos(a)*rr,c[1]+Math.sin(a)*rr,3.4,3.4));}trees.filter(function(_,k){return k%2;}).forEach(function(P){LY(s,sol,P,0);});
  // the inner court surface: fine rows; the rampart walk between inner and outer line: banded slope
  
  LS(s,sol,OP(inner));sol.push(inner);
  var ramp=[];for(var t=0.875;t<1;t+=0.04)ramp.push(OP(scaleAbout(star,c[0],c[1],t)));behind(s,ramp,sol);
  LS(s,sol,OP(star));sol.push(star);
  // ---- the gate: a road leading out across the moat on a bridge, through a ravelin ----
  var gi=0,best=-1e9;for(var g=0;g<5;g++){var m=lerp(V[g],V[(g+1)%5],0.5);if(m[1]>best){best=m[1];gi=g;}}
  var rav=[];for(var r2=0;r2<5;r2++){var m2=lerp(V[r2],V[(r2+1)%5],0.5),dx=m2[0]-c[0],dy=m2[1]-c[1],l=Math.hypot(dx,dy),u=[dx/l,dy/l],tn2=[-u[1],u[0]];
    var base=[m2[0]+u[0]*9,m2[1]+u[1]*9];var T=[[base[0]+tn2[0]*20,base[1]+tn2[1]*20],[base[0]+u[0]*21,base[1]+u[1]*21],[base[0]-tn2[0]*20,base[1]-tn2[1]*20]];rav.push(T);}
  var gm=lerp(V[gi],V[(gi+1)%5],0.5),gu=[(gm[0]-c[0]),(gm[1]-c[1])],gl=Math.hypot(gu[0],gu[1]);gu=[gu[0]/gl,gu[1]/gl];var gt=[-gu[1],gu[0]];
  var road=[[gm[0]+gt[0]*4,gm[1]+gt[1]*4],[gm[0]+gt[0]*4+gu[0]*200,gm[1]+gt[1]*4+gu[1]*200],[gm[0]-gt[0]*4+gu[0]*200,gm[1]-gt[1]*4+gu[1]*200],[gm[0]-gt[0]*4,gm[1]-gt[1]*4]];
  var planksB=[];for(var q2=10;q2<40;q2+=2.4){var a1=[gm[0]+gu[0]*q2+gt[0]*4,gm[1]+gu[1]*q2+gt[1]*4],b1=[gm[0]+gu[0]*q2-gt[0]*4,gm[1]+gu[1]*q2-gt[1]*4];planksB.push(q2%4.8<2.4?a1:b1,q2%4.8<2.4?b1:a1);}
  LS(s,sol,planksB);
  rav.forEach(function(T,i){var Ti=scaleAbout(T,(T[0][0]+T[1][0]+T[2][0])/3,(T[0][1]+T[1][1]+T[2][1])/3,0.72);LS(s,sol,OP(Ti));var bx0=Math.min(T[0][0],T[1][0],T[2][0]),bx1=Math.max(T[0][0],T[1][0],T[2][0]),by0=Math.min(T[0][1],T[1][1],T[2][1]),by1=Math.max(T[0][1],T[1][1],T[2][1]);clipIn(s,[zz(bx0,bx1,by0,by1,2.6)],T,i===gi?[road]:[]);});
  rav.forEach(function(T){sol.push(T);});behind(s,[OP(road)],sol.slice().concat(rav.filter(function(_,i){return i!==gi;})));sol.push(road);
  rav.forEach(function(T){LS(s,sol,OP(T));});
  // ---- the moat: water rows between the wall and the counterscarp ----
  var wr=[];for(var t3=0.8;t3<0.985;t3+=0.035){var ring=scaleAbout(moat,c[0],c[1],t3);var wv=[];for(var k4=0;k4<ring.length;k4++){var a4=ring[k4],b4=ring[(k4+1)%ring.length];for(var u4=0;u4<1;u4+=0.125){var q4=lerp(a4,b4,u4);wv.push([q4[0],q4[1]+0.7*Math.sin((k4*8+u4*8)*1.7+t3*20)]);}}wv.push(wv[0]);wr.push(wv);}behind(s,wr,sol.slice());LS(s,sol,OP(moat));sol.push(moat);
  // glacis: a smooth band with radial grass strokes
  var moat2=scaleAbout(moat,c[0],c[1],1.008),glac2=scaleAbout(moat,c[0],c[1],1.052);var gr=[];for(var k2=0;k2<glac.length;k2++){var p0=moat2[k2],p1=glac2[k2];for(var t2=0.1;t2<1;t2+=0.2)gr.push(lerp(p0,moat2[(k2+1)%moat2.length],t2),lerp(p1,glac2[(k2+1)%glac2.length],t2),lerp(p0,moat2[(k2+1)%moat2.length],t2+0.05));}
  behind(s,[gr],sol.slice());LS(s,sol,OP(glac));sol.push(glac);
  // ---- the countryside: hedged fields with furrows at different angles, a farm, a stream ----
  var corners=[[4,4,150,100,RR(R,20,40)],[150,4,296,100,RR(R,-60,-30)],[4,100,150,196,RR(R,-20,10)],[150,100,296,196,RR(R,60,80)]];
  var fl=[];corners.forEach(function(q,i){var P=RP(q[0],q[1],q[2],q[3]);A(fl,hatchEO([P],RR(R,3.3,3.8),q[4]));});
  fl.push(wave(4,296,100,1.8,7,0));fl.push([[4,100],[296,100]]);var hv=[];for(var y5=4;y5<=196;y5+=3.5)hv.push([150+1.8*Math.sin(y5/1.1),y5]);fl.push(hv);fl.push([[150,4],[150,196]]);
  // a winding stream across one corner and a farmstead with a yard
  var sx=R()<0.5?30:270;var st=curve([[sx,4],[sx+(sx<150?20:-20),50],[sx+(sx<150?-6:6),110],[sx+(sx<150?30:-30),196]],8);
  var stw=tube(st,function(){return 3;}).P;
  var fx=sx<150?262:38,fy=R()<0.5?28:172;var farm=[RP(fx-14,fy-6,fx+14,fy+6),RP(fx-14,fy+8,fx-4,fy+20)];
  farm.forEach(function(P){LS(s,sol,OP(P));});clipIn(s,[hatch(farm[0],1.6,0)],RP(fx-14,fy-6,fx+14,fy),[]);sol.push(farm[0],farm[1]);
  var fx2=300-fx,fy2=200-fy;var farm2=RP(fx2-10,fy2-14,fx2+10,fy2+14);LS(s,sol,OP(farm2));clipIn(s,[rows(fx2-10,fx2,fy2-14,fy2+14,1.8)],farm2,[]);sol.push(farm2);
  behind(s,fl,sol.slice());
  s.push([[4,4],[296,4],[296,196],[4,196],[4,4]]);
  return s;}};

return {number:48,startedOn:"2026-12-28",notes:(typeof NOTES48!=="undefined"?NOTES48:""),master:MASTER,subjects:SUBJ};
})();
