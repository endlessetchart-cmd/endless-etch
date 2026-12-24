// Endless Etch — batch 43. 48 subjects for 2026-12-23 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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


// ---- batch 43 ----
SUBJ.length=0;MASTER=null;var NOTES43="Batch 43 (Dec 23). Review of Dec 21-22 plays: the Cloud forest ravine Super Sketch held up well (waterfall, palms, boulders all read) and led the carousel; strongest regulars were budgerigars in a cage, shell grotto, barrel sponge, saddle on a rail, naan in a tandoor, gritter lorry, egg timer, pickled onions. Weak: argonaut and assassin bug muddled, virga clouds read as a wall, bougainvillea a scribble, test-your-strength and pond skaters sparse and odd, aphids lost in lattice, wall sconce and taiyaki too thin. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; no side-on walking quadrupeds; spirals not hatched rings; keep small subjects big; open closed loops; whole-area hatch behind many solids fragments into hundreds of strokes; many tiny closed shapes (flowers, spots) are slow; spot patterns as clipped dia42 rows, never one stroke hopping between spots (it draws a web); search history.json by keyword (bread bin, watermill, curling stone, frost window, refuge hut were already taken). Daily Super Sketch: Toymaker's workshop (type 1, interior, no sky); previous two were Advent wreath on the table (type 2) and Cloud forest ravine (type 4).";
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

S('Linzer cookies on a plate',['Jam Windows','Sugar on Top','Raspberry Through Pastry','The Christmas Tin','Seven for the Table'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),py=RR(R,128,136),n=RI(R,6,7);
  var pos=[[-40,9],[2,10],[44,8],[-58,-6],[-19,-10],[21,-9],[60,-5]].slice(0,n);
  pos.forEach(function(p){cookie43(s,sol,R,cx+p[0]+RR(R,-3,3),py+p[1]+RR(R,-1,1),RR(R,17,20),R()<0.55);});
  LY(s,sol,EP(cx,py+2,94,25),0);LY(s,sol,EP(cx,py+3,114,33),0);
  LY(s,sol,arc(cx,py+3,114,33,0.15,PI-0.15).concat(arc(cx,py+14,74,14,PI-0.4,0.4)),2.2,0);
  var jx=cx+f43(R)*RR(R,95,112);jar43(s,sol,jx,py-20,16,40,1.3);LS(s,sol,rows(jx-15,jx+15,py-48,py-24,3.2));
  onTable(s,R,py-22,sol);return s;});
function f43(R){return R()<0.5?-1:1;}

S('Vanilla crescents on a tray',['Dusted While Warm','Rows of New Moons','Almond and Vanilla','Grandmother\'s Tray','Before the Sugar'],function(R){
  var s=[],sol=[],f=f43(R),sx=150+f*RR(R,88,100),sy=RR(R,150,158);
  // a dusting sieve in front
  LY(s,sol,[[sx+f*20,sy-2],[sx+f*58,sy+10],[sx+f*57,sy+15],[sx+f*19,sy+4]],1.2,30);
  var rim=EP(sx,sy,24,10);var m=[];H(m,rim,2.4,35);H(m,rim,2.4,-35);clipIn(s,m,rim,sol.slice());LY(s,sol,rim,0);LY(s,sol,arc(sx,sy,24,10,0,PI).concat(arc(sx,sy+5,24,10,PI,0)),1.4,90);
  var T=[[40,96],[260,96],[286,166],[14,166]];
  for(var rI=3;rI>=0;rI--){var yy=102+rI*15,sc=0.8+rI*0.07,xl=interpLine(T[0],T[3],yy),xr=interpLine(T[1],T[2],yy),nC=RI(R,5,6);
    for(var c=0;c<nC;c++){var cx=xl+12+(c+0.5)*(xr-xl-24)/nC+RR(R,-3,3),a=RR(R,-0.35,0.35);LY(s,sol,cres43(cx,yy+4,13*sc,a,0.75),1.5,a*57);LY(s,sol,translate(cres43(cx,yy+4,13*sc,a,0.75),0,2.5),0);}}
  LY(s,sol,[[48,101],[252,101],[275,160],[25,160]],0);LY(s,sol,T,0);LY(s,sol,[[14,166],[286,166],[286,171],[14,171]],1.4,0);
    onTable(s,R,88,sol);return s;});
function interpLine(a,b,y){return a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);}
function wm43(s,sol,cx,b,h,R){var a=RR(R,0,0.6);
  for(var k=0;k<4;k++){var an=a+k*PI/2,c=Math.cos(an),sn=Math.sin(an),hub=[cx,b-h*0.62],e=[hub[0]+c*h*0.48,hub[1]+sn*h*0.48],n=[-sn*h*0.09,c*h*0.09],m=lerp(hub,e,0.25);
    LY(s,sol,[m,e,[e[0]+n[0],e[1]+n[1]],[m[0]+n[0],m[1]+n[1]]],1.2,an*180/PI);LS(s,sol,[hub,m]);}
  LY(s,sol,EP(cx,b-h*0.62,1.8,1.8),0);LY(s,sol,arc(cx,b-h*0.6,h*0.13,h*0.11,PI,TAU),0);
  LY(s,sol,RP(cx-h*0.05,b-h*0.16,cx+h*0.05,b),1,90);
  LY(s,sol,[[cx-h*0.22,b],[cx-h*0.12,b-h*0.6],[cx+h*0.12,b-h*0.6],[cx+h*0.22,b]],0);}

S('Speculaas mould and biscuits',['Carved in Pear Wood','Windmills to Eat','Pressed and Turned Out','Saint Nicholas Eve','Spice from the Board'],function(R){
  var s=[],sol=[],f=f43(R),by=RR(R,150,156);
  // three biscuits lying in front, each with a windmill pressed in
  for(var i=0;i<3;i++){var bx=150+f*(25+i*42)+RR(R,-3,3),yb=by+12-i*4;wm43(s,sol,bx,yb-5,30,R);LY(s,sol,RP(bx-15,yb-40,bx+15,yb),0);LY(s,sol,[[bx-15,yb],[bx+15,yb],[bx+17,yb+3],[bx-13,yb+3]],0.9,0);}
  // the board standing at the back, three carved hollows
  var x0=150-f*120,x1=150+f*60,bx0=Math.min(x0,x1),bx1=Math.max(x0,x1),top=by-112;
  for(var j=0;j<3;j++){var hx=bx0+22+j*(bx1-bx0-44)/2;wm43(s,sol,hx,by-24,62,R);LY(s,sol,RP(hx-24,by-92,hx+24,by-18),0);LY(s,sol,RP(hx-27,by-95,hx+27,by-15),0);}
  var BD=RP(bx0,top,bx1,by);var g=[];for(var y=top+4;y<by;y+=RR(R,4.5,6))g.push(wave(bx0,bx1,y,0.9,RR(R,25,45),R()*6));clipIn(s,[serp(g)],BD,sol.slice());LY(s,sol,BD,0);
  LY(s,sol,arc(bx0+(bx1-bx0)/2,top,10,8,PI,TAU),0);
  onTable(s,R,by-8,sol);return s;});

S('Egg slicer and eggs',['Nine Even Slices','Wires Up','Lunch Being Made','Yolk in Every Round','Soft Boiled, Firm Boiled'],function(R){
  var s=[],sol=[],f=f43(R),cx=150-f*RR(R,30,45),by=RR(R,160,166);
  // the sliced egg in its cradle and the raised wire frame
  var ex=cx,ey=by-26;for(var k=-3;k<=3;k++){var x=ex+k*7;LS(s,sol,[[x,ey-12+Math.abs(k)*1.2],[x,ey+12-Math.abs(k)*1.2]]);}
  LY(s,sol,EP(ex+3,ey,10,7),1.2,0);LY(s,sol,EP(ex,ey,30,15),0);
  var fx0=cx-40,fx1=cx+40,fy=by-74;var wires=[];for(var x2=fx0+8;x2<fx1-4;x2+=7.5)wires.push([[x2,fy+6],[x2,by-38]]);
  LY(s,sol,[[fx0,by-34],[fx0,fy],[fx1,fy],[fx1,by-34],[fx1-5,by-34],[fx1-5,fy+6],[fx0+5,fy+6],[fx0+5,by-34]],0);
  LY(s,sol,EP(cx,by-28,42,20),0);behind(s,wires,sol);
  LY(s,sol,[[cx-50,by-28]].concat(arc(cx,by-28,50,22,PI,0)).concat([[cx+50,by-28],[cx+50,by-20]]).concat(arc(cx,by-20,50,22,0,PI)).concat([[cx-50,by-20]]),0);
  var side=[[cx-50,by-24]].concat(arc(cx,by-20,50,22,PI,0)).concat([[cx+50,by-24]]);LY(s,sol,[[cx-50,by-20]].concat(arc(cx,by-20,50,22,PI,0)).concat([[cx+50,by-20],[cx+50,by-14]]).concat(arc(cx,by-14,50,22,0,PI)),1.4,90);
  // slices on a plate
  var px=150+f*RR(R,78,92),py=by-6;for(var j=0;j<5;j++){var sx=px-f*28+f*j*13,sy=py-6+(j%2)*2;LY(s,sol,EP(sx,sy-1,5,3.5),1.0,0);LY(s,sol,EP(sx,sy,10,7),0);}
  LY(s,sol,EP(px,py-2,50,14),0);LY(s,sol,EP(px,py,58,17),0);
  // whole eggs in a bowl
  var qx=150+f*RR(R,60,80),qy=by-70;for(var e=0;e<3;e++){var ox=qx+(e-1)*15,oy=qy-8-(e%2)*7;shadeE(s,ox,oy,8,11,1.6,f*30,f,0.4);LY(s,sol,EP(ox,oy,8,11),0);}
  LY(s,sol,[[qx-28,qy-2]].concat(arc(qx,qy-2,28,22,PI,0).reverse()).concat([[qx+28,qy-2]]),2.2,f*40);
  onTable(s,R,by-46,sol);return s;});

S('Pie bird in a pie',['The Blackbird Vents','Steam Through the Beak','Sunday Pie','Golden Crust','Funnel in the Middle'],function(R){
  var s=[],sol=[],cx=150+RR(R,-15,15),cy=RR(R,128,134),rx=RR(R,92,102),ry=34,f=f43(R);
  // steam curls touching the beak, then the blackbird funnel
  var bk=[cx+f*12,cy-58];LS(s,sol,curve([bk,[bk[0]+f*6,bk[1]-12],[bk[0]-f*2,bk[1]-22],[bk[0]+f*8,bk[1]-34],[bk[0]+f*2,bk[1]-48]],6));
  LY(s,sol,[[cx+f*6,cy-58],bk,[cx+f*13,cy-54],[cx+f*6,cy-53]],0);eye(s,cx+f*2,cy-60,1.6);
  var bird=blob([[cx+f*7,cy-56],[cx+f*2,cy-65],[cx-f*6,cy-60],[cx-f*9,cy-40],[cx-f*12,cy-26],[cx+f*12,cy-26],[cx+f*8,cy-42]],5);LY(s,sol,bird,1.1,f*30);
  // fluted crust edge, leaves and slits
  for(var l=0;l<RI(R,3,4);l++){var a=PI*0.15+l*PI*0.25+RR(R,-0.1,0.1),lx=cx+Math.cos(a+PI)*rx*0.55,ly=cy-8+Math.sin(a+PI)*ry*0.4+12;var L=lens([lx-12,ly],[lx+12,ly-3],5);LY(s,sol,L,0);LS(s,sol,[[lx-12,ly],[lx+12,ly-3]]);}
  for(var k=0;k<4;k++){var a2=k*PI/2+0.4;LS(s,sol,[[cx+Math.cos(a2)*rx*0.35,cy-14+Math.sin(a2)*ry*0.3],[cx+Math.cos(a2)*rx*0.5,cy-14+Math.sin(a2)*ry*0.45]]);}
  var edge=scallop(cx,cy,rx,ry,RI(R,26,32),0.05);edge.pop();
  var dome=[[cx-rx*0.9,cy-6]].concat(cubic([cx-rx*0.9,cy-6],[cx-rx*0.6,cy-34],[cx+rx*0.6,cy-34],[cx+rx*0.9,cy-6],24)).concat(arc(cx,cy-6,rx*0.9,ry*0.75,0,PI));
  var sh=[];H(sh,dome,3.4,f*15);clipIn(s,sh,dome,sol.slice());LY(s,sol,dome,0);LY(s,sol,edge,0);
  LY(s,sol,arc(cx,cy,rx*1.04,ry*1.04,0.05,PI-0.05).concat(arc(cx,cy+16,rx*0.85,ry*0.7,PI-0.2,0.2)),2,0);
  // oven glove at one side
  var gx=cx-f*(rx+20),gy=cy+20;LY(s,sol,rot(blob([[gx-14,gy+18],[gx-16,gy-10],[gx-8,gy-22],[gx+4,gy-20],[gx+10,gy-6],[gx+18,gy-12],[gx+22,gy-4],[gx+12,gy+18]],5),gx,gy,f*0.3),2.6,45);
  onTable(s,R,cy-24,sol);return s;});

S('Cookie cutters and dough',['Stars Out of the Sheet','Flour Everywhere','Shapes for the Tree','Second Rolling','Tin Edges'],function(R){
  var s=[],sol=[],f=f43(R),by=RR(R,156,164);
  // star and heart cutters on the board, each with its depth
  var c1=[150+f*RR(R,70,85),by-14],c2=[150+f*RR(R,108,122),by-48];
  var st=leafStar(c1[0],c1[1],22,-PI/2).map(function(p){return [p[0],c1[1]+(p[1]-c1[1])*0.55];});LY(s,sol,st,0);LY(s,sol,translate(st,0,6),1.2,90);
  var ht=heart43(c2[0],c2[1],16,0.55);LY(s,sol,ht,0);LY(s,sol,translate(ht,0,6),1.2,90);
  // rolling pin across the back
  var ry=by-84,rx0=150-f*120,rx1=150+f*40;LY(s,sol,RP(Math.min(rx0,rx1),ry-9,Math.max(rx0,rx1),ry+9),0);var pin=[];H(pin,RP(Math.min(rx0,rx1),ry+2,Math.max(rx0,rx1),ry+9),2,0);behind(s,pin,sol);
  LY(s,sol,RP(Math.min(rx0,rx1)-20,ry-3,Math.min(rx0,rx1),ry+3),1.2,0);LY(s,sol,RP(Math.max(rx0,rx1),ry-3,Math.max(rx0,rx1)+20,ry+3),1.2,0);
  // dough sheet with cut-out holes
  var D=blob([[150-f*130,by-60],[150-f*40,by-70],[150+f*50,by-62],[150+f*60,by-20],[150+f*20,by+4],[150-f*90,by+2],[150-f*138,by-24]],6);
  var holes=[];for(var i=0;i<5;i++){var hx=150-f*(110-i*32)+RR(R,-4,4),hy=by-(i%2?44:20);var hp=i%3===0?leafStar(hx,hy,12,-PI/2).map(function(p){return [p[0],hy+(p[1]-hy)*0.55];}):i%3===1?heart43(hx,hy,10,0.55):[[hx,hy-11],[hx+10,hy+6],[hx+3,hy+6],[hx+3,hy+9],[hx-3,hy+9],[hx-3,hy+6],[hx-10,hy+6]];LY(s,sol,hp,0);holes.push(hp);}
  var tex=[];H(tex,D,RR(R,6,7.5),RR(R,-20,20));behind(s,tex,sol);LY(s,sol,D,0);
  var B=[[14,by-80],[286,by-80],[292,by+14],[8,by+14]];LY(s,sol,B,0);LY(s,sol,[[8,by+14],[292,by+14],[292,by+20],[8,by+20]],1.4,0);
  var gr=[];for(var y=by-74;y<by+12;y+=RR(R,6,8))gr.push(wave(10,290,y,0.7,RR(R,30,50),R()*6));behind(s,[serp(gr)],sol);
  onTable(s,R,by-90,sol);return s;});

S('Cruet set on a tablecloth',['Oil, Vinegar, Salt','Silver Carrier','Bistro Corner','Checked Cloth','Pass the Pepper'],function(R){
  var s=[],sol=[],cx=150+RR(R,-15,15),by=RR(R,152,158);
  function bottle(x,h,w,g,lv){var sp=[[x-3,by-h-14],[x+3,by-h-14],[x+3,by-h-8],[x-3,by-h-8]];LY(s,sol,EP(x,by-h-17,4,4),0);LY(s,sol,sp,1,0);
    var P=[[x-w,by],[x-w,by-h*0.55]].concat(quad([x-w,by-h*0.55],[x-w,by-h*0.8],[x-3,by-h],8)).concat([[x-3,by-h-8],[x+3,by-h-8],[x+3,by-h]]).concat(quad([x+3,by-h],[x+w,by-h*0.8],[x+w,by-h*0.55],8)).concat([[x+w,by]]);
    var lq=[];H(lq,RP(x-w,by-h*lv,x+w,by),g,0);clipIn(s,lq,P,sol.slice());LY(s,sol,P,0);}
  function shaker(x,h,w,dots){LY(s,sol,[[x-w,by-h],[x-w*0.8,by-h-8]].concat(arc(x,by-h-8,w*0.8,6,PI,TAU)).concat([[x+w,by-h]]),dots?0:1.4,90);LY(s,sol,[[x-w,by],[x-w,by-h],[x+w,by-h],[x+w,by]],0);LS(s,sol,zz(x-w+2,x+w-2,by-h*0.6,by-h*0.3,2.5));}
  // frame bars in front
  LY(s,sol,RP(cx-62,by-38,cx+62,by-34),0);LY(s,sol,RP(cx-64,by-4,cx+64,by+2),1.2,0);
  shaker(cx-46,32,9,1);bottle(cx-18,70,13,2.2,0.45);bottle(cx+18,62,13,1.4,0.5);shaker(cx+46,32,9,0);
  LY(s,sol,RP(cx-2,by-110,cx+2,by-34),0);LY(s,sol,EP(cx,by-116,9,7),0);LY(s,sol,RP(cx-64,by-40,cx-60,by),0);LY(s,sol,RP(cx+60,by-40,cx+64,by),0);
  // mustard pot to one side, napkin
  var mx=cx+f43(R)*RR(R,95,110);LY(s,sol,[[mx+12,by-24],[mx+20,by-34]],0);LY(s,sol,arc(mx,by-24,12,8,PI,TAU),1.6,0);cylS(s,sol,mx,by,13,24,0,0);
  var cl=[],g=RR(R,9,11);H(cl,RP(4,by-40,296,196),g,0);H(cl,RP(4,by-40,296,196),g,90);behind(s,cl,sol);behind(s,[[[4,by-40],[296,by-40]]],sol);
  behind(s,[rows(4,296,8,by-46,RR(R,6.5,8))],sol);return s;});

S('Range cooker in a kitchen',['Two Ovens, Five Rings','The Warm Side of the Room','Kettle Coming Up','Cast Iron Heart','Rail for the Tea Towel'],function(R){
  var s=[],sol=[],cx=150+RR(R,-12,12),fy=RR(R,168,174),w=RR(R,74,82),top=fy-108;
  // pans on the hob, kettle with steam
  var kx=cx-w*0.45;LS(s,sol,curve([[kx+16,top-36],[kx+22,top-48],[kx+14,top-58],[kx+22,top-72]],6));LY(s,sol,[[kx+12,top-26],[kx+16,top-36],[kx+19,top-34],[kx+15,top-24]],0);
  LY(s,sol,arc(kx,top-30,13,12,PI,TAU),0);LY(s,sol,[[kx-16,top]].concat(quad([kx-16,top],[kx-18,top-26],[kx,top-28],8)).concat(quad([kx,top-28],[kx+18,top-26],[kx+16,top],8)),1.8,60);
  var px=cx+w*0.4;LY(s,sol,RP(px+18,top-16,px+40,top-13),0);LY(s,sol,RP(px-18,top-22,px+18,top),1.6,90);LY(s,sol,EP(px,top-22,18,4),0);
  LY(s,sol,RP(cx-w-4,top-4,cx+w+4,top+4),1.2,0);LY(s,sol,RP(cx-w-6,top+10,cx+w+6,top+13),0);
  // knobs and doors
  for(var k=0;k<5;k++){var kx2=cx-w+16+k*(2*w-32)/4;LY(s,sol,EP(kx2,top+20,3.5,3.5),1,0);}
  function door(x0,x1,y0,y1){LY(s,sol,RP(x0+10,y0+3,x1-10,y0+6),0);var wn=RP(x0+12,y0+14,x1-12,y1-16);var gl=[];H(gl,wn,2.2,45);clipIn(s,gl,wn,sol.slice());LY(s,sol,wn,0);LY(s,sol,RP(x0,y0,x1,y1),0);}
  door(cx-w+4,cx-4,top+30,fy-12);door(cx+4,cx+w-4,top+30,fy-12);LY(s,sol,RP(cx-w,top+4,cx+w,fy),0);LY(s,sol,RP(cx-w+6,fy-8,cx+w-6,fy),1.2,0);
  // hood and tiled alcove
  LY(s,sol,[[cx-w-10,top-70],[cx+w+10,top-70],[cx+w*0.4,top-100],[cx+w*0.4,4],[cx-w*0.4,4],[cx-w*0.4,top-100]],2.6,90);
  var al=[cx-w-20,top-80,cx+w+20,fy];var tl=[],tg=RR(R,10,12);H(tl,RP(al[0],4,al[2],al[3]),tg,0);H(tl,RP(al[0],4,al[2],al[3]),tg,90);behind(s,tl,sol);
  LY(s,sol,RP(al[0],4,al[2],fy),0);
  // shelf with jars
  var sx=cx+f43(R)*(w+56);for(var j=0;j<3;j++)jar43(s,sol,sx-20+j*20,top-30,7,18-j*2,1);LY(s,sol,RP(sx-34,top-30,sx+34,top-26),0);
  room(s,R,fy,sol,'stripes');return s;});

S('Honey dipper and jar',['Golden Thread','Spoonful for the Tea','Comb and Dipper','Slow Pour','Heather Honey'],function(R){
  var s=[],sol=[],f=f43(R),by=RR(R,152,158),jx=150-f*RR(R,30,45);
  // the dipper held above the jar, honey thread falling into it
  var dh=[jx+f*4,by-104];var thr=[[dh[0],dh[1]+10],[dh[0]+1.5,by-82],[dh[0]-1,by-70],[dh[0],by-60]];LY(s,sol,tube(thr,function(u){return 1.6-u*0.6;}).P,0);
  var hd=[];for(var k=0;k<5;k++)hd.push(EP(dh[0],dh[1]-6+k*4,9-Math.abs(k-2)*1.5,2.6));hd.forEach(function(P){LY(s,sol,P,0);});
  LY(s,sol,tube([[dh[0],dh[1]-14],[dh[0]+f*40,dh[1]-60],[dh[0]+f*52,dh[1]-74]],function(u){return 2.4+u*1.2;}).P,1.4,f*-50);
  // the jar: honey level, lid set aside, cloth top tied
  var w=34,h=64,P=[[jx-w,by]].concat(arc(jx-w+6,by-h+6,6,6,PI,1.5*PI)).concat(arc(jx+w-6,by-h+6,6,6,1.5*PI,TAU)).concat([[jx+w,by]]);
  var hn=[];H(hn,RP(jx-w,by-h*0.7,jx+w,by),2.2,0);var lb=RP(jx-20,by-40,jx+20,by-18);LY(s,sol,lb,0);LS(s,sol,rows(jx-14,jx+14,by-34,by-24,5));clipIn(s,hn,P,sol.slice());LY(s,sol,P,0);
  LY(s,sol,RP(jx-w+4,by-h-6,jx+w-4,by-h+2),0);LY(s,sol,arc(jx,by-h-6,w-4,6,PI,TAU),1.6,0);
  // a slab of honeycomb on a saucer
  var cx=150+f*RR(R,70,90),cy=by-20;var hx=[];for(var r=0;r<3;r++)for(var c=0;c<5;c++){var px=cx-30+c*13+(r%2)*6.5,py=cy-22+r*11;hx.push(poly(hexP(px,py,6.5)).slice(0,-1));}
  hx.forEach(function(Q,i){LY(s,sol,Q,i%3===0?1.4:0,0);});LY(s,sol,[[cx-40,cy-32],[cx+40,cy-32],[cx+40,cy+6],[cx-40,cy+6]],0);LY(s,sol,EP(cx,by-6,56,12),0);LY(s,sol,EP(cx,by-6,40,7),0);
  // a teaspoon and a slice of toast
  knife42(s,sol,jx+f*40,by+8,50,f);
  onTable(s,R,by-44,sol);return s;});

S('Straw star ornaments',['Woven from Wheat','Eight Points, Red Thread','Hung on the Fir','Scandinavian Window','Harvest at Christmas'],function(R){
  var s=[],sol=[];var br=[[4,RR(R,30,40)],[90,RR(R,26,36)],[200,RR(R,34,44)],[296,RR(R,24,34)]],bc=curve(br,10);
  var n=RI(R,3,4),xs=[];for(var i=0;i<n;i++)xs.push(40+(i+0.5)*220/n+RR(R,-10,10));
  xs.forEach(function(x,i){var y0=interpY(bc,x),cy=y0+RR(R,62,100),r=RR(R,26,34),a=RR(R,0,0.4);
    LY(s,sol,EP(x,cy,4,4),1,0);
    for(var k=0;k<16;k++){var an=a+k*PI/8,L=k%2?r*0.62:r,w=k%2?2.4:3.2,e=[x+Math.cos(an)*L,cy+Math.sin(an)*L],c0=[x+Math.cos(an)*5,cy+Math.sin(an)*5],nn=[-Math.sin(an)*w,Math.cos(an)*w];
      LY(s,sol,[[c0[0]+nn[0],c0[1]+nn[1]],[e[0]+nn[0]*0.3,e[1]+nn[1]*0.3],e,[e[0]-nn[0]*0.3,e[1]-nn[1]*0.3],[c0[0]-nn[0],c0[1]-nn[1]]],0);LS(s,sol,[c0,e]);}
    LY(s,sol,spiral(x,cy,2,9,2.5,0),0);LS(s,sol,[[x,cy-r],[x,y0]]);});
  // fir branch with needles
  var nd=[],d=1;for(var j=0;j<bc.length-1;j+=1){var p=bc[j],q=bc[j+1],an2=Math.atan2(q[1]-p[1],q[0]-p[0]);if(j%2)continue;nd.push(p,[p[0]+Math.cos(an2-0.9)*9,p[1]+Math.sin(an2-0.9)*9],p,[p[0]+Math.cos(an2+0.9)*9,p[1]+Math.sin(an2+0.9)*9],p);}
  LS(s,sol,nd);var t=tube(bc,function(u){return 3.2-u;});LY(s,sol,t.P,1.4,0);
  // window frame behind with frost-light sky rows
  var bg=[];bg.push([[4,120],[296,120]]);bg.push([[150,4],[150,196]]);bg.push([[4,196],[296,196]]);var cr=[];H(cr,RP(4,4,296,196),RR(R,6,7.5),RR(R,-8,8));A(bg,cr);behind(s,bg,sol);return s;});

S('Redwing on a hawthorn',['Red Under the Wing','Haws in December','Over from the North','Eyebrow of Cream','Thorn and Berry'],function(R){
  var s=[],sol=[],f=f43(R),bx=150+f*RR(R,-20,10),b=RR(R,104,112);
  // berries clustered by the bird
  for(var c=0;c<3;c++){var cx=bx+f*(50+c*38)*(c%2?-1:1)*0.9,cy=b+RR(R,8,26);for(var k=0;k<RI(R,4,6);k++){var px=cx+RR(R,-8,8),py=cy+RR(R,-6,6);LY(s,sol,EP(px,py,3.6,3.6),1.1,0);LS(s,sol,[[px,py-3.6],[cx,cy-12]]);}LS(s,sol,[[cx,cy-12],[cx+RR(R,-4,4),b-4]]);}
  song43(s,sol,R,bx,b,15,f,{stripe:1,spots:1,ta:0.45});
  // flank patch
  // branches with thorns
  var br=curve([[4,b+18],[80,b+4],[bx,b+2],[220,b-6],[296,b-20]],8),tb=tube(br,function(u){return 4-u*1.5;});
  var th=[];for(var i=4;i<br.length-4;i+=6){var p=br[i];th.push([[p[0],p[1]-3],[p[0]+RR(R,-4,4),p[1]-10]]);}th.forEach(function(t){LS(s,sol,t);});
  LY(s,sol,tb.P,1.4,f*20);var tw=[[60,b+8],[40,b-30],[20,b-50]],tw2=[[240,b-12],[262,b+30],[280,b+60]];LY(s,sol,tube(curve(tw,6),function(){return 1.6;}).P,0);LY(s,sol,tube(curve(tw2,6),function(){return 1.6;}).P,0);
  var bg=[];hills(bg,R,170,RR(R,22,34),5);bg.push([[4,170],[296,170]]);var sn=[];for(var y=176;y<196;y+=6)sn.push(wave(4,296,y,1.2,50,y));A(bg,[serp(sn)]);fin(s,R,bg,sol,168);return s;});

S('Brambling in beech leaves',['Under the Beech','Orange Shoulders','Mast Year','Winter Finch Foraging','Leaf Litter Gold'],function(R){
  var s=[],sol=[],f=f43(R),bx=150+f*RR(R,-25,0),b=RR(R,150,156);
  // nut husks and leaves in front
  for(var i=0;i<2;i++){var hx=RR(R,30,270),hy=b+RR(R,10,34);if(Math.abs(hx-bx)<40)hx+=80*f;var hs=[];for(var k=0;k<4;k++){var a=-PI/2+(k-1.5)*0.5;hs.push([hx,hy],[hx+Math.cos(a)*9,hy+Math.sin(a)*9]);}LY(s,sol,EP(hx,hy+2,6,4),1.2,0);LS(s,sol,hs);}
  song43(s,sol,R,bx,b,17,f,{hg:1.4,bg:1.6,ta:0.35});
  var lv=[];for(var j=0;j<8;j++){var lx=RR(R,10,290),ly=b+RR(R,-6,38),an=RR(R,-PI,PI),L=RR(R,16,24),p0=[lx,ly],p1=[lx+Math.cos(an)*L,ly+Math.sin(an)*L*0.5];if(Math.abs(lx-bx)<30&&ly<b+6)continue;var Lp=lens(p0,p1,L*0.28);LY(s,sol,Lp,R()<0.4?2:0,an*57);LS(s,sol,[p0,p1]);}
  // beech trunk at one side
  var tx=150-f*RR(R,95,110),T=[[tx-22,b+4],[tx-18,4],[tx+18,4],[tx+24,b+4]];var bd=[];for(var y=12;y<b;y+=RR(R,12,20))bd.push(arc(tx,y,20,3,0.2,PI-0.2));clipIn(s,bd,T,sol.slice());var sh=[];H(sh,[[tx+8,4],[tx+18,4],[tx+24,b+4],[tx+10,b+4]],2,90);clipIn(s,sh,T,sol.slice());LY(s,sol,T,0);
  LY(s,sol,[[tx-22,b+4],[tx-40,b+14],[tx-10,b+8],[tx+10,b+8],[tx+44,b+14],[tx+24,b+4]],1.6,0);
  var bg=[];forestBG(s,R,bg,sol,b-24);return s;});

S('Smew on a frozen lake',['White Nun','Lead in the Ice','Black and White Duck','Open Water, Hard Frost','Pair at the Edge'],function(R){
  var s=[],sol=[],f=f43(R),wy=RR(R,132,140),x=150+f*RR(R,-30,-10);
  // drake: white with black mask and back lines
  LY(s,sol,EP(x+f*21*1.15+f*5,wy-21*1.75-2,5,4),1,0);
  duck43(s,sol,R,x,wy,21,f,{crest:1,back:1,bill:0.4});
  var x2=x+f*RR(R,80,95);duck43(s,sol,R,x2,wy+4,16,f,{hg:1.5,ng:2.4,side:3,bill:0.4});
  // the lead of open water inside the ice
  var L=blob([[20,wy-20],[150,wy-28],[280,wy-18],[288,wy+20],[160,wy+30],[12,wy+18]],6);var wv=[];for(var y=wy-16;y<wy+26;y+=4.5)wv.push(wave(4,296,y,0.9,14,y));clipIn(s,[serp(wv)],L,sol.slice());LY(s,sol,L,0);
  // ice with cracks
  var ic=[];for(var y2=wy+30;y2<196;y2+=RR(R,9,13))ic.push([[4,y2],[296,y2]]);for(var c=0;c<5;c++){var cx=RR(R,20,280),cy=RR(R,wy+34,190),cr=[[cx,cy]];for(var k=0;k<4;k++){cx+=RR(R,-14,14);cy+=RR(R,4,10);cr.push([cx,cy]);}ic.push(cr);}behind(s,ic,sol);
  var ic2=[];for(var y3=wy-30;y3>wy-48;y3-=6)ic2.push([[4,y3],[296,y3]]);behind(s,ic2,sol);
  // far shore: reeds and bare trees
  var sy=wy-52;behind(s,[comb(4,296,sy,RR(R,8,12),3)],sol);for(var t=0;t<3;t++){var tx=RR(R,20,280);behind(s,[[[tx,sy],[tx,sy-34]],[[tx,sy-20],[tx-10,sy-32]],[[tx,sy-26],[tx+9,sy-38]]],sol);}
  behind(s,[[[4,sy],[296,sy]]],sol);sky(s,R,sy-2,sol);return s;});

S('Goldeneye on a winter lake',['White Cheek Spot','Diving in the Cold','Ripples After','Lake at Ten Degrees','Bright Eye, Dark Head'],function(R){
  var s=[],sol=[],f=f43(R),wy=RR(R,138,146),x=150+f*RR(R,-20,0);
  duck43(s,sol,R,x,wy,22,f,{hg:1.3,cheek:1,back:1,bill:0.42});
  var x2=x-f*RR(R,78,92);duck43(s,sol,R,x2,wy-12,13,f,{hg:1.6,ng:0,side:2.6,bill:0.42});
  var wv=[];for(var y=wy-20;y<196;y+=RR(R,5,6.5))wv.push(wave(4,296,y,1+(y-wy)*0.02,RR(R,14,26),R()*6));behind(s,[serp(wv)],sol);
  var sy=wy-28;var bg=[];bg.push([[4,sy],[296,sy]]);for(var i=0;i<RI(R,7,10);i++)pineT(bg,RR(R,10,290),sy,RR(R,0.7,1.1),2.4);hills(bg,R,sy-4,RR(R,20,32),5);fin(s,R,bg,sol,sy-3);return s;});

S('Epergne with fruit',['Centre of the Feast','Glass Horns, Grapes','Tiered for Christmas','Dining Room Lit','Fruit in Four Bowls'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),by=RR(R,160,166);
  function bowl(x,y,w,fr){for(var i=0;i<fr;i++){var gx=x-w*0.6+i*w*1.2/Math.max(1,fr-1),gy=y-6-(i%2)*5;LY(s,sol,EP(gx,gy,5,5),1.4,30);}
    LY(s,sol,[[x-w,y-4]].concat(arc(x,y-4,w,w*0.55,PI,0).reverse()).concat([[x+w,y-4]]),0);LY(s,sol,EP(x,y-4,w,3),0);}
  // central trumpet with fern frond
  LS(s,sol,curve([[cx,by-112],[cx+6,by-128],[cx+2,by-146],[cx+10,by-160]],5));for(var k=0;k<5;k++)LS(s,sol,[[cx+3+k,by-124-k*7],[cx+12+k,by-128-k*7]]);
  LY(s,sol,[[cx-14,by-112],[cx-3,by-60],[cx+3,by-60],[cx+14,by-112]],0);LY(s,sol,EP(cx,by-112,14,4),0);
  bowl(cx-44,by-74,20,4);bowl(cx+44,by-74,20,4);LS(s,sol,[[cx-30,by-74],[cx-4,by-58]]);LS(s,sol,[[cx+30,by-74],[cx+4,by-58]]);
  // grapes hanging, big bowl
  var gp=[];for(var r=0;r<4;r++)for(var c=0;c<4-r;c++)gp.push([cx-60+c*7+r*3.5,by-42+r*6]);gp.forEach(function(p){LY(s,sol,EP(p[0],p[1],3.6,3.6),0);});
  for(var a=0;a<5;a++){var ax=cx-30+a*15,ay=by-52-(a%2)*6;LY(s,sol,EP(ax,ay,8,8),1.6,60);}
  LY(s,sol,[[cx-50,by-44]].concat(arc(cx,by-44,50,22,PI,0).reverse()).concat([[cx+50,by-44]]),0);LY(s,sol,EP(cx,by-44,50,5),0);
  LY(s,sol,[[cx-6,by-22],[cx-4,by-8],[cx-22,by],[cx+22,by],[cx+4,by-8],[cx+6,by-22]],1.2,90);
  // candlesticks either side
  [-1,1].forEach(function(d){var x=cx+d*RR(R,100,115);LY(s,sol,[[x-2,by-84],[x,by-94],[x+2,by-84]],0);LY(s,sol,RP(x-4,by-84,x+4,by-44),0);LY(s,sol,[[x-10,by-44],[x+10,by-44],[x+4,by-38],[x+4,by-8],[x+14,by],[x-14,by],[x-4,by-8],[x-4,by-38]],1.6,90);});
  onTable(s,R,by-14,sol);return s;});

S('Mountain hare in winter white',['White Against White','Ears Tipped Black','Hill Top in January','Sat Out the Wind','Snow Form'],function(R){
  var s=[],sol=[],f=f43(R),x=150+f*RR(R,-15,15),b=RR(R,150,156);
  var hc=[x+f*30,b-52];eye(s,hc[0]+f*7,hc[1]-2,2.4);LY(s,sol,[[hc[0]+f*16,hc[1]+3],[hc[0]+f*13,hc[1]+6],[hc[0]+f*16,hc[1]+7]],0);
  for(var e=0;e<2;e++){var ex=hc[0]-f*(2+e*7),ea=-PI/2-f*(0.25+e*0.25),tip=[ex+Math.cos(ea)*42,hc[1]-6+Math.sin(ea)*42],E=lens([ex,hc[1]-6],tip,6);var tp=lens(lerp([ex,hc[1]-6],tip,0.75),tip,3.6);LY(s,sol,tp,0.9,ea*57);LY(s,sol,E,0);}
  var head=blob([[hc[0]+f*18,hc[1]+4],[hc[0]+f*10,hc[1]-10],[hc[0]-f*8,hc[1]-12],[hc[0]-f*16,hc[1]+2],[hc[0]-f*6,hc[1]+14],[hc[0]+f*10,hc[1]+12]],5);
  for(var w=0;w<3;w++)LS(s,sol,[[hc[0]+f*14,hc[1]+6],[hc[0]+f*(30+w*2),hc[1]+w*4]]);LY(s,sol,head,0);
  LY(s,sol,blob([[x+f*30,b],[x+f*36,b-6],[x+f*24,b-14],[x+f*14,b-6],[x+f*16,b]],4),0);
  var body=blob([[x+f*26,b-42],[x+f*20,b-10],[x-f*4,b],[x-f*42,b-2],[x-f*50,b-24],[x-f*34,b-46],[x+f*4,b-52]],6);
  var fur=[];for(var i=0;i<14;i++){var fx=x-f*RR(R,-14,46),fy=b-RR(R,6,44);fur.push([[fx,fy],[fx-f*5,fy+3]]);}clipIn(s,fur,body,sol.slice());LY(s,sol,body,0);
  LY(s,sol,EP(x-f*50,b-22,6,6),0);
  // tracks, rocks and heather in the snow
  var tr=[];for(var t=0;t<6;t++){var tx=x-f*(70+t*26),ty=b+14+t*3;tr.push([[tx,ty],[tx-f*4,ty+1]],[[tx-f*8,ty-4],[tx-f*12,ty-3]]);}behind(s,tr,sol);
  rocks(s,sol,R,Math.min(150-f*140,150-f*80),Math.max(150-f*140,150-f*80),b+4,24,2);
  var bg=[];snowBG(s,R,bg,sol,b-30);return s;});

function deep43(s,R,sol,g){behind(s,[rows(4,296,6,196,g||RR(R,4.2,5))],sol);return s;}
function ticks43(pts,len,ang){var p=[];pts.forEach(function(q){p.push(q,[q[0]+Math.cos(ang)*len,q[1]+Math.sin(ang)*len],q);});return p;}

S('Agouti with a nut',['Brazil Nut Season','Sat Up to Eat','Floor of the Forest','Long Legs, Short Tail','The Nut Planter'],function(R){
  var s=[],sol=[],f=f43(R),x=150+f*RR(R,-20,5),b=RR(R,158,164);
  var hc=[x+f*36,b-70];LY(s,sol,EP(hc[0]+f*10,hc[1]+20,9,8),1.4,45);
  LY(s,sol,[[hc[0]+f*4,hc[1]+18],[hc[0]+f*8,hc[1]+30],[hc[0]+f*12,hc[1]+30]],0);
  eye(s,hc[0]+f*6,hc[1]-4,2.6);LY(s,sol,[[hc[0]+f*24,hc[1]+4],[hc[0]+f*27,hc[1]+7],[hc[0]+f*24,hc[1]+9]],0);
  LY(s,sol,EP(hc[0]-f*6,hc[1]-14,6,8),0);
  var head=blob([[hc[0]+f*27,hc[1]+6],[hc[0]+f*16,hc[1]-6],[hc[0]-f*2,hc[1]-12],[hc[0]-f*14,hc[1]-2],[hc[0]-f*10,hc[1]+12],[hc[0]+f*14,hc[1]+12]],5);LY(s,sol,head,0);
  LY(s,sol,tube(curve([[x+f*22,b-46],[x+f*30,b-30],[x+f*40,b-14]],5),function(){return 3;}).P,0);
  for(var l=0;l<2;l++){var lx=x-f*(18+l*8);LY(s,sol,[[lx,b-30],[lx-f*4,b],[lx+f*10,b],[lx+f*4,b-30]],0);}
  var body=blob([[x+f*34,b-60],[x+f*28,b-30],[x+f*10,b-14],[x-f*24,b-10],[x-f*42,b-30],[x-f*36,b-56],[x,b-70]],6);
  var fur=[];for(var y=b-66;y<b-12;y+=8)fur.push(wave(x-50,x+40,y,1.2,9,y));clipIn(s,[serp(fur)],body,sol.slice());LY(s,sol,body,0);
  // fallen leaves, roots and the buttress trunk
  for(var i=0;i<3;i++){var lx2=RR(R,10,290),ly=b+RR(R,6,30),an=RR(R,-0.6,0.6),L=RR(R,18,26);if(Math.abs(lx2-x)<50)continue;LY(s,sol,lens([lx2,ly],[lx2+Math.cos(an)*L,ly+Math.sin(an)*L*0.5],L*0.25),0);}
  var tx=150-f*RR(R,95,110);var T=[[tx-24,b-10],[tx-14,4],[tx+14,4],[tx+26,b-10]];
  LY(s,sol,[[tx-20,b-14],[tx-60,b+6],[tx-30,b+6],[tx-8,b-8]],2,60);LY(s,sol,[[tx+20,b-14],[tx+62,b+8],[tx+34,b+8],[tx+8,b-8]],2,-60);
  var bk=[];for(var y2=10;y2<b;y2+=RR(R,11,14))bk.push(wave(tx-30,tx+30,y2,1.2,12,y2));clipIn(s,[serp(bk)],T,sol.slice());LY(s,sol,T,0);
  var bg=[];forestBG(s,R,bg,sol,b-10);return s;});

S('Snow cannon on a slope',['Making Snow at Dusk','Before the Lifts Open','Fan and Mist','Piste in the Making','Cold Enough Tonight'],function(R){
  var s=[],sol=[],f=f43(R),cx=150-f*RR(R,30,45),cy=RR(R,92,100),r=RR(R,30,34);
  // the spray plume, attached to the barrel mouth
  var ms=[cx+f*(r+18),cy-12],pl=[];for(var k=0;k<5;k++){var a=-0.55+k*0.18;pl.push(curve([ms,[ms[0]+f*60,ms[1]-30+k*14+Math.sin(a)*10],[ms[0]+f*130,ms[1]-10+k*24],[ms[0]+f*175,ms[1]+34+k*26]],8));}
  pl.forEach(function(p,i){LS(s,sol,p);});
  for(var j=0;j<RI(R,10,14);j++){var t=pl[RI(R,0,4)],q=t[RI(R,10,t.length-2)];LS(s,sol,[q,[q[0]+f*RR(R,3,6),q[1]+RR(R,2,5)],q]);}
  // fan housing: spiral of blades inside a ring, barrel
  LY(s,sol,spiral(cx,cy,3,r*0.82,RR(R,3.5,4.5),0),0);
  for(var b=0;b<6;b++){var an=b*PI/3;LS(s,sol,[[cx+Math.cos(an)*4,cy+Math.sin(an)*4],[cx+Math.cos(an+0.4)*r*0.8,cy+Math.sin(an+0.4)*r*0.8]]);}
  LY(s,sol,EP(cx,cy,r,r),0);LY(s,sol,EP(cx,cy,r+5,r+5),0);
  var br=[[cx,cy-r-5],[ms[0],ms[1]-8],[ms[0],ms[1]+14],[cx,cy+r+5]];LY(s,sol,br,2.2,90);
  // yoke, mast and sled base
  LY(s,sol,[[cx-4,cy+r+5],[cx-6,cy+r+48],[cx+6,cy+r+48],[cx+4,cy+r+5]],1.2,90);
  var by=cy+r+48;LY(s,sol,[[cx-40,by],[cx+40,by],[cx+46,by+10],[cx-46,by+10]],1.6,0);LS(s,sol,[[cx-46,by+10],[cx-54,by+4]]);
  LY(s,sol,[[cx-30,by],[cx-6,cy+r+20],[cx-2,cy+r+22],[cx-24,by]],0);LY(s,sol,[[cx+30,by],[cx+6,cy+r+20],[cx+2,cy+r+22],[cx+24,by]],0);
  // hose snaking down
  LS(s,sol,curve([[cx+f*40,by+6],[cx+f*70,by+20],[cx+f*40,by+34],[cx+f*90,194]],6));
  // slope, pines, distant pylon
  var sl=[[4,by+4-f*20],[296,by+4+f*20]];var bg=[sl];for(var i=0;i<RI(R,4,6);i++){var px=RR(R,10,290);pineT(bg,px,interpY(sl,px)-RR(R,30,60),RR(R,0.8,1.2),2.2);}
  var sn=[],d=1;for(var y=by+14;y<196;y+=RR(R,8,10)){var w=wave(4,296,y,1.2,50,y);if(d<0)w.reverse();A(sn,w);d=-d;}bg.push(sn);
  var ridge=[];for(var x=4;x<=296;x+=6)ridge.push([x,70+18*Math.sin(x/40+R())+10*Math.sin(x/17)]);bg.push(ridge);var rh=[];H(rh,ridge.concat([[296,by],[4,by]]),5.5,f*30);A(bg,rh);
  fin(s,R,bg,sol,60);return s;});

S('Sea hare on the weed',['Ears Up, Grazing','Ink in Reserve','Slow over the Kelp','Purple in the Shallows','Wings Folded'],function(R){
  var s=[],sol=[],f=f43(R),x=150+f*RR(R,-15,15),y=RR(R,96,104);
  var hd=[x+f*58,y+6];LY(s,sol,lens([hd[0]-f*4,hd[1]-6],[hd[0]+f*6,hd[1]-30],5),0);LY(s,sol,lens([hd[0]-f*12,hd[1]-6],[hd[0]-f*8,hd[1]-30],5),0);
  LY(s,sol,lens([hd[0]+f*6,hd[1]+8],[hd[0]+f*26,hd[1]+14],5),0);LY(s,sol,lens([hd[0]+f*4,hd[1]+10],[hd[0]+f*20,hd[1]+24],4),0);
  var par=blob([[x+f*40,y-16],[x+f*10,y-38],[x-f*30,y-36],[x-f*56,y-16],[x-f*20,y-6],[x+f*20,y-6]],6);
  var mo=[];for(var i=0;i<16;i++){var mx=x+RR(R,-50,40),my=y+RR(R,-34,-8);mo.push([[mx,my],[mx+3,my+2],[mx+1,my+4]]);}clipIn(s,mo,par,sol.slice());LY(s,sol,par,0);
  var body=blob([[hd[0]+f*14,hd[1]+10],[hd[0],hd[1]-8],[x,y-14],[x-f*60,y-4],[x-f*74,y+16],[x-f*40,y+30],[x+f*20,y+30]],6);
  var mo2=[];H(mo2,body,3,f*20);clipIn(s,mo2,body,sol.slice());LY(s,sol,body,0);
  // kelp fronds and stipe the hare rides on
  var st=curve([[150-f*100,196],[150-f*60,150],[150,y+34],[150+f*80,y+20],[150+f*140,y-30]],8);var T=tube(st,function(u){return 6-u*3;});
  for(var k=2;k<st.length-6;k+=9){var p=st[k],ln=lens(p,[p[0]+RR(R,-40,40),p[1]+RR(R,20,46)],RR(R,7,10));LY(s,sol,ln,0);LS(s,sol,[p,lerp(ln[0],ln[Math.floor(ln.length/2)],1)]);}
  LY(s,sol,T.P,1.6,40);
  for(var j=0;j<3;j++){var kx=RR(R,20,280);LY(s,sol,tube(curve([[kx,196],[kx+12,150],[kx-8,100],[kx+10,50]],6),function(){return 3;}).P,0);}
  underwater(s,R,sol,RR(R,176,182));return s;});

S('Spotted eagle ray',['Gliding over Sand','Spots on the Back','Wingbeat, Slow','Ray over the Flats','Shadow Below'],function(R){
  var s=[],sol=[],f=f43(R),cx=150+f*RR(R,-20,10),cy=RR(R,78,88),w=RR(R,92,104),a=f*RR(R,-0.15,0.15);
  var hd=[cx+f*0,cy-30];
  var D=[[cx,cy-26],[cx+w*0.4,cy-12],[cx+w,cy+18],[cx+w*0.3,cy+22],[cx,cy+40],[cx-w*0.3,cy+22],[cx-w,cy+18],[cx-w*0.4,cy-12]];D=blob(D,6);
  var sp=[];for(var yy=cy-12,ri=0;yy<cy+36;yy+=7,ri++){var rw=dia42(cx-w,cx+w,yy,RR(R,9,12),1.8,R);if(ri%2)rw.reverse();sp.push(rw);}clipIn(s,sp,D,[]);
  LY(s,sol,[[cx-8,cy-22],[cx,cy-40],[cx+8,cy-22]],1.2,0);eye(s,cx-7,cy-22,2);eye(s,cx+7,cy-22,2);
  LS(s,sol,[[cx,cy-14],[cx,cy+38]]);LY(s,sol,D,0);
  var tail=curve([[cx,cy+40],[cx+f*14,cy+80],[cx-f*10,cy+120],[cx+f*20,cy+150]],8);LS(s,sol,tail);
  s.forEach(function(){});var S2=[];for(var k=0;k<s.length;k++)S2.push(rotateAbout(s[k],cx,cy,a));s.length=0;A(s,S2);sol=sol.map(function(P){return rotateAbout(P,cx,cy,a);});
  // shadow on the sand, a few rocks and seagrass
  LY(s,sol,EP(cx+f*20,180,w*0.6,6),2,0);
  for(var g=0;g<RI(R,6,8);g++){var gx=RR(R,10,260);LS(s,sol,comb(gx,gx+30,178+RR(R,-3,3),RR(R,8,16),3));}rocks(s,sol,R,8,90,186,30,2);rocks(s,sol,R,210,292,186,26,2);
  underwater(s,R,sol,RR(R,172,178));return s;});

S('Batfish on a reef',['Tall as a Plate','Bands and Long Fins','Drifting at the Drop','Reef Visitor','Round and Banded'],function(R){
  var s=[],sol=[],f=f43(R),cx=150+f*RR(R,-20,10),cy=RR(R,84,92);
  var mouth=[cx+f*34,cy+4];eye(s,cx+f*24,cy-6,3.2);LY(s,sol,[[mouth[0],mouth[1]-3],[mouth[0]+f*6,mouth[1]],[mouth[0],mouth[1]+3]],0);
  var body=blob([[cx+f*36,cy],[cx+f*20,cy-26],[cx-f*10,cy-30],[cx-f*30,cy-14],[cx-f*32,cy+12],[cx-f*8,cy+28],[cx+f*22,cy+22]],6);
  var bands=[];[cx+f*20,cx+f*4,cx-f*14].forEach(function(bx,i){bands.push([[bx-4,cy-34],[bx+4,cy-34],[bx+4,cy+34],[bx-4,cy+34]]);});
  bands.forEach(function(B,i){var h=[];H(h,B,1.2,90);clipIn(s,h,body,sol.slice());});
  var sc=[];for(var y=cy-26;y<cy+26;y+=5)sc.push(wave(cx-34,cx+36,y,1,7,y));clipIn(s,[serp(sc)],body,sol.slice().concat(bands));LY(s,sol,body,0);
  var dor=blob([[cx+f*14,cy-24],[cx-f*4,cy-62],[cx-f*24,cy-90],[cx-f*30,cy-70],[cx-f*30,cy-20]],6),an=blob([[cx+f*10,cy+22],[cx-f*6,cy+60],[cx-f*24,cy+86],[cx-f*30,cy+64],[cx-f*30,cy+14]],6);
  finR(s,sol,dor,[cx,cy-20],12);finR(s,sol,an,[cx,cy+18],12);
  var tl=[[cx-f*30,cy-8],[cx-f*52,cy-18],[cx-f*48,cy],[cx-f*52,cy+18],[cx-f*30,cy+8]];finR(s,sol,tl,[cx-f*30,cy],7);
  // reef below: branching corals and a brain coral
  for(var c=0;c<RI(R,3,4);c++){var bx=RR(R,20,280),by=RR(R,176,186);function br(x,y,a,L,d){if(d>2||L<6)return;var e=[x+Math.cos(a)*L,y+Math.sin(a)*L];LY(s,sol,tube([[x,y],e],function(){return 2.2-d*0.4;}).P,0);br(e[0],e[1],a-0.45,L*0.72,d+1);br(e[0],e[1],a+0.45,L*0.72,d+1);}br(bx,by,-PI/2+RR(R,-0.2,0.2),RR(R,22,30),0);}
  var bc=[150-f*RR(R,90,110),184];LY(s,sol,arc(bc[0],bc[1],30,22,PI,TAU),0);var mz=[];for(var k=0;k<6;k++)mz.push(arc(bc[0],bc[1],28-k*4,20-k*3,PI,TAU));A(s,mz);
  underwater(s,R,sol,RR(R,180,186));return s;});

S('Hatchetfish in the deep',['Silver in the Dark','Eyes Turned Up','Lights Along the Belly','Twilight Zone','Three Small Hatchets'],function(R){
  var s=[],sol=[],f=f43(R);var fish=[[150+f*RR(R,-10,20),RR(R,90,100),1.6],[150-f*RR(R,80,95),RR(R,50,62),1],[150+f*RR(R,90,105),RR(R,140,152),0.9]];
  fish.forEach(function(q){var x=q[0],y=q[1],k=q[2]*30;
    eye(s,x+f*k*0.55,y-k*0.5,k*0.16);LY(s,sol,EP(x+f*k*0.55,y-k*0.5,k*0.24,k*0.24),0);
    var ph=[];for(var i=0;i<8;i++){var t=i/7,px=x+f*k*(0.6-t*1.1),py=y+k*(0.95-0.4*t*t);ph.push([px,py-2],[px,py+2],[px,py-2]);}
    var body=[[x+f*k*0.85,y-k*0.35],[x+f*k*0.2,y-k*0.55],[x-f*k*0.45,y-k*0.35],[x-f*k*0.8,y-k*0.15],[x-f*k*0.8,y+k*0.15],[x-f*k*0.3,y+k*0.55],[x+f*k*0.2,y+k*1.05],[x+f*k*0.75,y+k*0.4]];body=blob(body,5);
    var sh=[];H(sh,body,k*0.09,f*70);clipIn(s,sh,body,sol.slice());LS(s,sol,[[x+f*k*0.2,y-k*0.5],[x+f*k*0.25,y+k*0.95]]);LY(s,sol,body,0);
    var tl=[[x-f*k*0.78,y-k*0.1],[x-f*k*1.2,y-k*0.35],[x-f*k*1.1,y],[x-f*k*1.2,y+k*0.35],[x-f*k*0.78,y+k*0.1]];finR(s,sol,tl,[x-f*k*0.8,y],6);
    LY(s,sol,[[x-f*k*0.4,y-k*0.38],[x-f*k*0.55,y-k*0.62],[x-f*k*0.65,y-k*0.3]],0);});
  // marine snow strands and dark water
  deep43(s,R,sol,RR(R,4.6,5.2));return s;});

S('Comb jelly',['Rows of Moving Light','Glass Walnut','Combs Beating','Drift Without Sting','Lantern of the Sea'],function(R){
  var s=[],sol=[],f=f43(R),cx=150+f*RR(R,-25,0),cy=RR(R,72,82),rx=RR(R,34,40),ry=RR(R,46,52);
  var body=EP(cx,cy,rx,ry);
  for(var k=0;k<8;k++){var t=-1+k*2/7,xs=[];for(var i=0;i<=14;i++){var u=-0.85+i*1.7/14,px=cx+rx*t*Math.sqrt(1-u*u)*0.95,py=cy+ry*u;xs.push([px,py]);}
    var cm=[];xs.forEach(function(p,j){if(j%1===0)cm.push(p,[p[0]+(t>=0?2.5:-2.5),p[1]+1.2],p);});LS(s,sol,cm);}
  LY(s,sol,[[cx-6,cy+ry*0.4],[cx-4,cy-ry*0.6],[cx+4,cy-ry*0.6],[cx+6,cy+ry*0.4]],1.4,90);
  LY(s,sol,body,0);LY(s,sol,EP(cx,cy-ry,5,3),0);
  // two long tentacles with side threads
  [-1,1].forEach(function(d){var t=curve([[cx+d*rx*0.5,cy+ry*0.6],[cx+d*rx*0.9,cy+ry+30],[cx+d*rx*0.2+f*20,cy+ry+70],[cx+d*rx+f*50,cy+ry+100]],8),br=[];t.forEach(function(p,i){if(i%3===0&&i>2){br.push(p,[p[0]+d*RR(R,6,14),p[1]+RR(R,4,10)],p);}else br.push(p);});LS(s,sol,br);});
  deep43(s,R,sol,RR(R,4.2,5));return s;});

S('Portuguese man o\' war',['Sail Before the Wind','Float and Fishing Lines','Blue Bottle Drifting','Above and Below','Gas, Crest and Sting'],function(R){
  var s=[],sol=[],f=f43(R),cx=150+f*RR(R,-20,20),wy=RR(R,86,94);
  // float with crest above the surface
  var fl=blob([[cx+f*48,wy-2],[cx+f*44,wy-18],[cx+f*10,wy-30],[cx-f*40,wy-26],[cx-f*54,wy-8],[cx-f*30,wy+6],[cx+f*20,wy+6]],6);
  var cr=[];for(var i=0;i<9;i++){var x=cx-f*36+f*i*9,h=14+8*Math.sin(i/8*PI);cr.push([x,wy-24-i*0.3],[x+f*4,wy-24-h],[x+f*8,wy-25-i*0.3]);}
  var CR=[[cx-f*38,wy-22]].concat(cr).concat([[cx+f*40,wy-22]]);LY(s,sol,CR,0);var crh=[];for(var j=0;j<9;j++){var xx=cx-f*34+f*j*9;crh.push([[xx,wy-24],[xx+f*4,wy-34]]);}behind(s,crh,sol);
  var fh=[];H(fh,fl,RR(R,3,3.6),f*-20);clipIn(s,fh,fl,sol.slice());LY(s,sol,fl,0);
  // tentacles hanging below in clusters
  for(var t=0;t<RI(R,9,12);t++){var x0=cx+RR(R,-36,36),L=RR(R,50,100),p=[[x0,wy+4]];for(var k=1;k<=10;k++)p.push([x0+Math.sin(k*0.8+t)*RR(R,2,5)-f*k*1.5,wy+4+L*k/10]);var c=curve(p,4),bd=[];c.forEach(function(q,i){bd.push(q);if(i%5===2)bd.push([q[0]+2.5,q[1]],[q[0]-2.5,q[1]],q);});LS(s,sol,bd);}
  for(var m=0;m<RI(R,4,6);m++){var mx=cx+RR(R,-30,30),my=wy+RR(R,10,24);LY(s,sol,EP(mx,my,4,6),1.2,0);}
  // surface and the water above and below
  var bg=[];bg.push(wave(4,296,wy+2,1.4,22,0));var wv=[],d=1;for(var y=wy+10;y<196;y+=RR(R,6.5,8)){var w=wave(4,296,y,1,RR(R,20,34),R()*6);if(d<0)w.reverse();A(wv,w);d=-d;}bg.push(wv);
  fin(s,R,bg,sol,wy-2);return s;});

S('Frogfish on a sponge',['Hands on the Sponge','Lure Out','Lumpy and Patient','Gulp in a Blink','Hidden in Plain Sight'],function(R){
  var s=[],sol=[],f=f43(R),x=150+f*RR(R,-15,10),y=RR(R,96,104);
  // lure on its rod, eye, wide mouth
  var rod=[[x+f*22,y-34],[x+f*34,y-60],[x+f*44,y-62]];LS(s,sol,rod);LY(s,sol,scallop(x+f*48,y-62,5,4,6,0.3).slice(0,-1),0);
  eye(s,x+f*18,y-22,4);LY(s,sol,EP(x+f*18,y-22,6.5,6.5),0);
  LY(s,sol,[[x+f*44,y-6],[x+f*30,y+2],[x+f*14,y+2],[x+f*30,y-8]],1,0);
  // pectoral 'hands' gripping, warty body with spots
  var hand=[[x+f*10,y+20],[x+f*22,y+46],[x+f*34,y+50],[x+f*28,y+42],[x+f*14,y+18]];LY(s,sol,hand,1.6,f*60);
  var hand2=[[x-f*16,y+26],[x-f*10,y+50],[x+f*2,y+54],[x-f*2,y+44],[x-f*4,y+24]];LY(s,sol,hand2,1.6,f*60);
  var body=blob([[x+f*46,y-8],[x+f*30,y-34],[x,y-42],[x-f*34,y-30],[x-f*46,y],[x-f*30,y+30],[x+f*10,y+34],[x+f*40,y+14]],6);body=warty42(body,3,2.6);
  var sp=[];for(var yy=y-34,ri=0;yy<y+30;yy+=8,ri++){var rw=dia42(x-50,x+50,yy,RR(R,8,11),2.2,R);if(ri%2)rw.reverse();sp.push(rw);}clipIn(s,sp,body,sol.slice());
  var dors=[[x-f*6,y-40],[x-f*20,y-54],[x-f*34,y-36]];LY(s,sol,dors,1.4,0);LY(s,sol,body,0);
  var tl=[[x-f*44,y-4],[x-f*70,y-22],[x-f*72,y+18],[x-f*44,y+12]];finR(s,sol,tl,[x-f*44,y+4],8);
  // encrusting sponge mound with oscula
  var sp2=blob([[16,y+70],[60,y+46],[150,y+40],[240,y+48],[290,y+66],[290,196],[10,196]],6);
  for(var k=0;k<5;k++){var ox=RR(R,30,270),oy=RR(R,y+58,y+84);LY(s,sol,EP(ox,oy,7,4),1.2,0);}
  var tex=[];for(var yy=y+50;yy<196;yy+=4.5)tex.push(wave(4,296,yy,1.4,8,yy*0.7));clipIn(s,[serp(tex)],sp2,sol.slice());LY(s,sol,sp2,0);
  underwater(s,R,sol,y+48);return s;});

S('Violin beetle on a bracket fungus',['Flat as a Fiddle','Under the Bark','Shelf Fungus Stage','Thin Enough to Hide','Forest Floor Violin'],function(R){
  var s=[],sol=[],f=f43(R),x=150+f*RR(R,-15,15),y=RR(R,82,90),L=RR(R,64,72);
  // beetle seen from above: head and long neck, violin-shaped wing cases with wide flanges
  var hd=[x,y-L*0.58];eye(s,hd[0]-4,hd[1]-2,1.6);eye(s,hd[0]+4,hd[1]-2,1.6);
  LS(s,sol,curve([[hd[0]-3,hd[1]-8],[hd[0]-12,hd[1]-30],[hd[0]-24,hd[1]-40]],5));LS(s,sol,curve([[hd[0]+3,hd[1]-8],[hd[0]+12,hd[1]-30],[hd[0]+24,hd[1]-40]],5));
  LY(s,sol,EP(hd[0],hd[1],5.5,9),0);LY(s,sol,RP(x-3,y-L*0.5,x+3,y-L*0.25),1,90);
  var vi=[[x,y-L*0.25]];var side=[[x+10,y-L*0.22],[x+26,y-L*0.15],[x+30,y],[x+20,y+L*0.1],[x+30,y+L*0.24],[x+26,y+L*0.36],[x+8,y+L*0.44],[x,y+L*0.45]];
  var Vr=curve([[x,y-L*0.25]].concat(side),5),Vl=Vr.map(function(p){return [2*x-p[0],p[1]];}).reverse();var V=Vr.concat(Vl.slice(1));
  var el=[[x-14,y-L*0.18],[x+14,y-L*0.18],[x+14,y+L*0.36],[x-14,y+L*0.36]];var eh=[];H(eh,el,1.6,90);clipIn(s,eh,V,sol.slice());LS(s,sol,[[x,y-L*0.25],[x,y+L*0.45]]);LY(s,sol,V,0);
  for(var k=0;k<3;k++){var ly=y-L*0.15+k*L*0.2;LS(s,sol,[[x-20,ly],[x-40,ly-6+k*8],[x-46,ly+4+k*6]]);LS(s,sol,[[x+20,ly],[x+40,ly-6+k*8],[x+46,ly+4+k*6]]);}
  // bracket fungus shelves on a log
  var shelves=[[x,y+48,110,26],[150-f*90,y+90,70,18],[150+f*90,y+102,60,16]];
  shelves.forEach(function(q){var P=[[q[0]-q[2],q[1]]].concat(arc(q[0],q[1],q[2],q[3],PI,0).reverse()).concat([[q[0]+q[2],q[1]]]);var rings=[];for(var r=1;r<5;r++)rings.push(arc(q[0],q[1],q[2]*(1-r*0.18),q[3]*(1-r*0.18),0.05,PI-0.05));LY(s,sol,arc(q[0],q[1],q[2],5,0,PI).concat(arc(q[0],q[1],q[2],q[3],PI,0)),0);A(s,[]);clipIn(s,rings,P,sol.slice(0,-1));LY(s,sol,[[q[0]-q[2],q[1]],[q[0]+q[2],q[1]],[q[0]+q[2]-4,q[1]+6],[q[0]-q[2]+4,q[1]+6]],1.4,0);});
  var bk=[];for(var xx=8;xx<296;xx+=RR(R,6,9))bk.push([[xx,4],[xx+RR(R,-3,3),196]]);behind(s,[serp(bk)],sol);return s;});

S('Tortoise beetle on a leaf',['Glass Rim, Gold Dome','A Shield on the Leaf','Holes Already Eaten','Dewdrop Beetle','Clear Edged'],function(R){
  var s=[],sol=[],f=f43(R),x=150+f*RR(R,-15,15),y=RR(R,92,100);
  // the beetle: clear rim, patterned dome
  var dome=EP(x,y,24,20),pat=[];for(var i=0;i<6;i++){var a=i*PI/3+0.3;pat.push(EP(x+Math.cos(a)*11,y+Math.sin(a)*9,4,3));}
  pat.forEach(function(P){LY(s,sol,P,1,0);});LY(s,sol,EP(x,y,5,4),1,0);LS(s,sol,[[x,y-20],[x,y+20]]);
  var sh=[];H(sh,dome,2.4,f*35);clipIn(s,sh,dome,sol.slice());LY(s,sol,dome,0);
  var rim=EP(x,y-2,42,36);LS(s,sol,EP(x,y-2,34,29).concat([[x+34,y-2]]));LY(s,sol,rim,0);
  LY(s,sol,EP(x,y-36,7,5),0);LS(s,sol,[[x-4,y-40],[x-14,y-52]]);LS(s,sol,[[x+4,y-40],[x+14,y-52]]);
  // leaf with veins and chewed holes
  var lf=blob([[150-f*140,y+40],[150-f*60,y-60],[150+f*40,y-84],[150+f*140,y-70],[150+f*120,y+30],[150+f*20,y+80],[150-f*90,y+80]],7);
  var holes=[];for(var k=0;k<RI(R,3,5);k++){var hx=RR(R,60,240),hy=RR(R,30,160);if(Math.hypot(hx-x,hy-y)<60)continue;var hp=blob([[hx-8,hy],[hx-2,hy-7],[hx+7,hy-4],[hx+6,hy+5],[hx-3,hy+7]],4);LY(s,sol,hp,0);holes.push(hp);}
  var mid=[[150-f*140,y+40],[150+f*130,y-66]];var vn=[];for(var t=0.15;t<0.95;t+=0.12){var p=lerp(mid[0],mid[1],t);vn.push([p,[p[0]+f*20,p[1]-50]]);vn.push([p,[p[0]+f*44,p[1]+30]]);}
  var lh=[];H(lh,lf,RR(R,5,6),f*-30);clipIn(s,vn.concat([mid]).concat(lh),lf,sol.slice());LY(s,sol,lf,0);
  var stm=[[150-f*140,y+40],[150-f*160,y+100]];LS(s,sol,stm);
  var bg=[];hills(bg,R,180,30,5);bg.push([[4,180],[296,180]]);var gr=[];H(gr,RP(4,180,296,196),3.5,20);A(bg,gr);fin(s,R,bg,sol,176);return s;});

S('Antlion pit in the sand',['Funnel Trap','Grains Slipping','Jaws at the Bottom','Under the Eaves','An Ant Too Close'],function(R){
  var s=[],sol=[],f=f43(R),cx=150+f*RR(R,-10,10),cy=RR(R,128,134),rx=RR(R,74,84),ry=RR(R,26,30);
  // jaws peeking at the bottom
  var bot=[cx,cy+8];LY(s,sol,[[bot[0]-2,bot[1]],[bot[0]-10,bot[1]-10],[bot[0]-6,bot[1]-12],[bot[0]+1,bot[1]-3]],0);LY(s,sol,[[bot[0]+2,bot[1]],[bot[0]+10,bot[1]-10],[bot[0]+6,bot[1]-12],[bot[0]-1,bot[1]-3]],0);
  // the ant slipping down the side
  var ax=cx+f*rx*0.55,ay=cy-ry*0.2;LY(s,sol,EP(ax+f*9,ay-3,3.5,3),0);LY(s,sol,EP(ax,ay,4,3),0);LY(s,sol,EP(ax-f*10,ay+3,6,4),1,0);
  for(var l=-1;l<=1;l++)LS(s,sol,[[ax+l*3,ay+2],[ax+l*7,ay+8]]);LS(s,sol,[[ax+f*11,ay-5],[ax+f*16,ay-11]]);
  // concentric slope lines converging to the bottom (one spiral)
  var sp=[];for(var i=0;i<=300;i++){var t=i/300,a=t*TAU*7,r=1-t;sp.push([cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r+8*t]);}
  var radial=[];for(var k=0;k<14;k++){var a2=k/14*TAU;radial.push([[cx+Math.cos(a2)*rx,cy+Math.sin(a2)*ry],[cx+Math.cos(a2)*rx*0.2,cy+Math.sin(a2)*ry*0.2+6]]);}
  var P=EP(cx,cy,rx,ry);clipIn(s,[sp].concat(radial.slice(0,7)),P,sol.slice());LY(s,sol,P,0);
  // dry sand with ripples, a few pebbles, the wall base and eaves above
  for(var p=0;p<RI(R,4,6);p++){var px=RR(R,15,285),py=RR(R,cy+ry+8,190);if(Math.abs(px-cx)<rx)continue;LY(s,sol,EP(px,py,RR(R,5,9),RR(R,3,5)),1.6,30);}
  var sn=[],d=1;for(var y=cy-ry-6;y<196;y+=RR(R,5.5,7)){var w=wave(4,296,y,0.8,RR(R,18,30),R()*6);if(d<0)w.reverse();A(sn,w);d=-d;}behind(s,[sn],sol);
  var wy=cy-ry-14;LY(s,sol,RP(4,wy,296,wy+6),1.4,0);behind(s,[brickS(4,22,296,wy,RR(R,22,28),RR(R,9,11))],sol);LY(s,sol,RP(4,4,296,22),2.2,0);return s;});

S('Mole cricket at its burrow',['Shovels for Hands','Night Digger','Under the Lawn','Burrow Singer','Velvet and Spade'],function(R){
  var s=[],sol=[],f=f43(R),x=150+f*RR(R,-15,0),y=RR(R,112,120);
  // the cricket, side view facing f: big spade forelegs, velvet pronotum, wings and long cerci
  var hc=[x+f*44,y-4];eye(s,hc[0]+f*4,hc[1]-4,1.8);LS(s,sol,curve([[hc[0]+f*8,hc[1]-6],[hc[0]+f*26,hc[1]-20],[hc[0]+f*40,hc[1]-16]],5));
  var sp=[[x+f*36,y+6],[x+f*54,y+14],[x+f*62,y+10],[x+f*66,y+18],[x+f*58,y+22],[x+f*62,y+26],[x+f*48,y+24],[x+f*30,y+12]];LY(s,sol,sp,1.2,f*30);
  LY(s,sol,EP(hc[0],hc[1],9,8),0);
  var pr=blob([[x+f*36,y-12],[x+f*14,y-16],[x+f*6,y-2],[x+f*12,y+10],[x+f*36,y+8]],5);var ph=[];H(ph,pr,1.8,f*20);clipIn(s,ph,pr,sol.slice());LY(s,sol,pr,0);
  var wg=[[x+f*8,y-12],[x-f*40,y-10],[x-f*46,y-4],[x+f*6,y]];LY(s,sol,wg,0);LS(s,sol,[[x,y-8],[x-f*38,y-6]]);
  var ab=blob([[x+f*8,y-8],[x-f*30,y-10],[x-f*48,y-2],[x-f*40,y+10],[x+f*6,y+10]],5);var bh=[];for(var r=0;r<5;r++){var xx=x-f*(r*9);bh.push([[xx,y-8],[xx-f*2,y+10]]);}clipIn(s,bh,ab,sol.slice());LY(s,sol,ab,0);
  LS(s,sol,[[x-f*46,y],[x-f*68,y-8]]);LS(s,sol,[[x-f*44,y+4],[x-f*66,y+10]]);
  LS(s,sol,[[x-f*10,y+10],[x-f*24,y+24],[x-f*40,y+26]]);LS(s,sol,[[x-f*26,y+8],[x-f*44,y+22],[x-f*60,y+22]]);LS(s,sol,[[x+f*6,y+10],[x,y+24],[x-f*10,y+26]]);
  // the burrow mouth in the soil, grass and roots
  var bm=EP(150+f*96,y+18,22,12);LY(s,sol,EP(150+f*96,y+20,14,7),1,0);LY(s,sol,bm,0);
  var gy=y+28;LS(s,sol,grass(4,296,gy,RR(R,14,22),4,R));
  var so=[];for(var yy=gy+6;yy<196;yy+=6){so.push(wave(4,296,yy,1.4,RR(R,10,18),yy));}var rt=[];for(var k=0;k<6;k++){var rx=RR(R,10,290);rt.push(curve([[rx,gy],[rx+RR(R,-10,10),gy+20],[rx+RR(R,-14,14),gy+50]],5));}
  behind(s,[serp(so)].concat(rt),sol);var bg=[];hills(bg,R,gy-8,RR(R,14,20),5);bg.push([[4,gy],[296,gy]]);fin(s,R,bg,sol,gy-8);return s;});

S('Caddisfly larva in its case',['House of Pebbles','Carried Home','Stream Bed Builder','Head Out, Legs Out','Silk and Gravel'],function(R){
  var s=[],sol=[],f=f43(R),x=150+f*RR(R,-10,10),y=RR(R,118,124),L=RR(R,120,140);
  // head and legs out of the front end
  var hx=x+f*L*0.5;eye(s,hx+f*14,y-4,1.6);LY(s,sol,EP(hx+f*12,y-2,9,7),1.4,f*40);
  for(var l=0;l<3;l++){var lx=hx+f*(2-l*4);LS(s,sol,[[lx,y+2],[lx+f*10,y+10],[lx+f*14,y+18]]);}
  // the case: a tube of pebbles and bits of stick
  var C=[[x-f*L*0.5,y-8],[hx,y-14],[hx,y+12],[x-f*L*0.5,y+6]];
  var cs=[];for(var i=0;i<26;i++){var px=x-f*L*0.45+f*i*L*0.036,py=y+((i%3)-1)*7;cs.push(EP(px,py,RR(R,3.5,5.5),RR(R,2.8,4)));}
  cs.forEach(function(P){LY(s,sol,P,R()<0.3?1.2:0,30);});var st2=[[x-f*L*0.2,y-12],[x+f*L*0.2,y-15],[x+f*L*0.2,y-11],[x-f*L*0.2,y-8]];LY(s,sol,st2,1,0);
  LY(s,sol,C,0);
  // stream bed: pebbles, a sunken twig, water lines above
  for(var k=0;k<RI(R,7,9);k++){var px2=RR(R,10,290),py2=RR(R,y+24,190);LY(s,sol,EP(px2,py2,RR(R,8,16),RR(R,5,9)),R()<0.5?2.2:0,RR(R,0,60));}
  LY(s,sol,tube([[150-f*140,y+36],[150+f*20,y+28]],function(){return 4;}).P,1.6,0);
  var bed=[];for(var yy=y+20;yy<196;yy+=5)bed.push(wave(4,296,yy,0.8,22,yy));behind(s,[serp(bed)],sol);
  var wv=[];for(var y2=8;y2<y+12;y2+=RR(R,6.5,8))wv.push(wave(4,296,y2,1.6,RR(R,26,40),y2));behind(s,[serp(wv)],sol);return s;});

S('Glasswing butterfly',['Windows for Wings','See Through Flight','Lantana Stop','Clear Panes, Dark Frame','Almost Not There'],function(R){
  var s=[],sol=[],f=f43(R),x=150+f*RR(R,-20,0),y=RR(R,70,78);
  // body, head, antennae
  LS(s,sol,curve([[x,y-14],[x+f*10,y-38],[x+f*22,y-48]],5));LS(s,sol,curve([[x+f*2,y-14],[x+f*18,y-34],[x+f*30,y-38]],5));
  LY(s,sol,EP(x,y-12,4,4),0);LY(s,sol,[[x-3,y-8],[x-2,y+34],[x+2,y+34],[x+3,y-8]],1,90);
  // wings: dark borders and veins around clear panes
  function wing(P,root,n){var vein=[];for(var k=0;k<n;k++){var q=P[Math.floor((k+0.5)/n*P.length)];vein.push([root,lerp(root,q,0.9)]);}
    var inner=P.map(function(p){return lerp(root,p,0.8);});var band=[];HX(band,[P,inner],2.2,40);clipIn(s,band.concat(vein),P,sol.slice());LS(s,sol,OP(inner));LY(s,sol,P,0);}
  var fw=blob([[x+3,y-6],[x+f*62,y-60],[x+f*92,y-50],[x+f*70,y+2],[x+4,y+6]],6),hw=blob([[x+3,y+6],[x+f*62,y+10],[x+f*60,y+52],[x+f*20,y+48],[x+2,y+20]],6);
  if(f<0){var t=fw;}wing(fw,[x,y],6);wing(hw,[x,y+8],5);
  var fw2=fw.map(function(p){return [2*x-p[0]+f*0,p[1]];}),hw2=hw.map(function(p){return [2*x-p[0],p[1]];});wing(fw2.map(function(p){return [x+(p[0]-x)*0.5,p[1]];}),[x,y],4);wing(hw2.map(function(p){return [x+(p[0]-x)*0.5,p[1]];}),[x,y+8],3);
  // flower cluster it sits on, leaves, stems
  var fc=[x,y+48];for(var i=0;i<6;i++){var a=i*TAU/6,px=fc[0]+Math.cos(a)*15,py=fc[1]+Math.sin(a)*8+6;LY(s,sol,scallop(px,py,7,6,4,0.25).slice(0,-1),0);}LY(s,sol,EP(fc[0],fc[1]+6,8,5),1,0);
  var stem=curve([[fc[0],fc[1]+14],[fc[0]-f*10,130],[fc[0]+f*6,196]],6);LY(s,sol,tube(stem,function(){return 2;}).P,0);
  for(var j=0;j<3;j++){var p=stem[3+j*4];var e=[p[0]+(j%2?1:-1)*RR(R,40,52),p[1]+RR(R,-10,10)];LY(s,sol,lens(p,e,10),2.4,30);LS(s,sol,[p,e]);}
  var bg=[];for(var k=0;k<4;k++){var bx=RR(R,10,290);bg.push(tube(curve([[bx,196],[bx+10,150],[bx-6,110]],5),function(){return 1.6;}).P);}
  bg.push([[4,170],[296,170]]);hills(bg,R,170,RR(R,20,30),5);fin(s,R,bg,sol,168);return s;});

function fl43(s,sol,x,y,r){var P=scallop(x,y,r,r,5,0.45);P.pop();LY(s,sol,P,0);return P;}

S('Skunk cabbage by a stream',['Hoods Before the Leaves','First Thing in the Swamp','Yellow Lanterns','Spring Mud','Cowls by the Water'],function(R){
  var s=[],sol=[],f=f43(R),wy=RR(R,150,156);
  // spathes: wrapped hoods with the spadix inside
  var xs=[150+f*RR(R,-20,0),150-f*RR(R,60,75),150+f*RR(R,60,80)];
  xs.forEach(function(x,i){var b=wy-RR(R,0,6),h=RR(R,62,76)*(i?0.8:1),w=h*0.32;
    LY(s,sol,EP(x+w*0.1,b-h*0.42,w*0.32,h*0.16),1.2,0);
    var op=blob([[x+w*0.5,b-h*0.2],[x,b-h*0.62],[x-w*0.35,b-h*0.35],[x-w*0.1,b-h*0.2]],4);LY(s,sol,op,0);
    var hood=[[x-w*0.7,b]].concat(curve([[x-w*0.7,b],[x-w*0.9,b-h*0.5],[x-w*0.2,b-h*0.95],[x+w*0.4,b-h*1.05],[x+w*0.3,b-h*0.75],[x+w*0.85,b-h*0.4],[x+w*0.6,b]],6));
    var st=[];for(var k=0;k<4;k++){var xx=x-w*0.5+k*w*0.33;st.push(curve([[xx,b],[xx-w*0.1,b-h*0.5],[xx+w*0.2,b-h*0.9]],4));}clipIn(s,st,hood,sol.slice());LY(s,sol,hood,0);});
  // big paddle leaves unfurling behind
  for(var j=0;j<3;j++){var lx=RR(R,30,270),lb=wy-4,an=-PI/2+RR(R,-0.7,0.7),L=RR(R,60,90),tip=[lx+Math.cos(an)*L,lb+Math.sin(an)*L];var Lp=lens([lx,lb],tip,L*0.28);LY(s,sol,Lp,0);LS(s,sol,[[lx,lb],tip]);var vn=[];for(var t=0.3;t<0.9;t+=0.25){var p=lerp([lx,lb],tip,t);vn.push([p,[p[0]+L*0.18,p[1]-L*0.08]],[p,[p[0]-L*0.18,p[1]-L*0.08]]);}clipIn(s,vn,Lp,sol.slice(0,-1));}
  // the stream in front and mossy bank
  LY(s,sol,[[4,wy]].concat(wave(4,296,wy,1.5,40,0)).concat([[296,wy+6],[4,wy+6]]),1.6,0);
  var wv=[];for(var y=wy+12;y<196;y+=RR(R,5.5,7))wv.push(wave(4,296,y,1.2,RR(R,16,28),R()*6));behind(s,[serp(wv)],sol);
  var bg=[];bg.push([[4,wy-2],[296,wy-2]]);for(var t=0;t<3;t++){var tx=RR(R,10,280);bg.push(rect(tx,10,tx+RR(R,8,12),wy-2));}hills(bg,R,wy-2,RR(R,26,36),5);fin(s,R,bg,sol,wy-4);return s;});

S('Horse chestnut in flower',['Candles in May','Upright and White','Five Fingers, Seven','Shade for the Green','Blossom Spires'],function(R){
  var s=[],sol=[],f=f43(R);
  function candle(x,b,h,a){var c=[x,b],tip=[x+Math.sin(a)*h,b-Math.cos(a)*h],n=6;for(var i=n-1;i>=0;i--){var t=(i+0.5)/n,p=lerp(c,tip,t),w=h*0.24*(1-t*0.75);var row=[];for(var k=-1;k<=1;k+=2){var q=[p[0]+k*w*0.45,p[1]];row.push(scallop(q[0],q[1],w*0.42+1,w*0.42+1,5,0.35));}row.forEach(function(P){P.pop();LY(s,sol,P,0);});}LS(s,sol,[c,tip]);}
  function palm(cx,cy,r,a0){var n=RI(R,5,7);for(var i=0;i<n;i++){var a=a0+(i-(n-1)/2)*0.48,L=r*(1-Math.abs(i-(n-1)/2)*0.12),tip=[cx+Math.cos(a)*L,cy+Math.sin(a)*L],Lp=lens([cx,cy],tip,L*0.2);LY(s,sol,Lp,0);
    var vn=[];for(var t=0.25;t<0.95;t+=0.2){var p=lerp([cx,cy],tip,t);vn.push([p,[p[0]+Math.cos(a-0.8)*L*0.15,p[1]+Math.sin(a-0.8)*L*0.15]]);}clipIn(s,vn.concat([[[cx,cy],tip]]),Lp,sol.slice(0,-1));}}
  var br=curve([[150-f*150,170],[150-f*80,140],[150,120],[150+f*80,110],[150+f*150,80]],8);
  candle(150-f*80,138,RR(R,60,70),f*RR(R,-0.2,0.05));candle(150+f*10,118,RR(R,64,74),f*RR(R,-0.1,0.15));candle(150+f*100,104,RR(R,52,60),f*RR(R,0,0.25));
  palm(150-f*30,132,RR(R,46,54),PI/2+f*0.2);palm(150+f*60,114,RR(R,42,50),PI/2-f*0.1);palm(150-f*120,152,RR(R,38,44),-PI/2-f*0.6);
  LY(s,sol,tube(br,function(u){return 6-u*3;}).P,1.6,f*30);
  var bg=[];bg.push([[4,188],[296,188]]);hills(bg,R,188,RR(R,16,24),5);fin(s,R,bg,sol,186);return s;});

S('Winter jasmine on a gate',['Yellow in January','Over the Five-Bar','Flowers on Bare Stems','Cold Brightness','Spilling at the Post'],function(R){
  var s=[],sol=[],f=f43(R),gy=RR(R,160,166),gx0=RR(R,60,80),gx1=RR(R,220,240),gt=gy-70;
  // arching jasmine sprays with small five-petal flowers
  for(var k=0;k<RI(R,3,4);k++){var x0=gx0+RR(R,-20,10),c=curve([[x0,gt-6],[x0+RR(R,20,50),gt-RR(R,40,60)],[x0+RR(R,60,120),gt-RR(R,10,30)],[x0+RR(R,90,160),gt+RR(R,10,40)]],8);
    for(var i=4;i<c.length;i+=RI(R,6,8)){fl43(s,sol,c[i][0],c[i][1]-2,RR(R,3.6,4.4));}LY(s,sol,tube(c,function(){return 1;}).P,0);}
  // the gate: five bars and a brace, hinge post and latch post
  var bars=[];for(var b=0;b<5;b++){var y=gt+6+b*12;bars.push([[gx0,y],[gx1,y],[gx1,y+4],[gx0,y+4]]);}bars.forEach(function(P){LY(s,sol,P,1.4,0);});
  LY(s,sol,[[gx0+4,gy-6],[gx1-6,gt+8],[gx1-6,gt+14],[gx0+10,gy-6]],1.4,-25);LY(s,sol,RP(gx0+(gx1-gx0)*0.5-2,gt+6,gx0+(gx1-gx0)*0.5+2,gy-6),0);
  LY(s,sol,RP(gx0-14,gt-16,gx0,gy),2,90);LY(s,sol,RP(gx1,gt-10,gx1+14,gy),2,90);LY(s,sol,[[gx0-16,gt-16],[gx0-7,gt-24],[gx0+2,gt-16]],0);
  // brick walls each side, snowy ground, sky
  behind(s,[brickS(4,gt+10,gx0-14,gy,RR(R,18,22),RR(R,8,10)),brickS(gx1+14,gt+10,296,gy,RR(R,18,22),RR(R,8,10))],sol);behind(s,[[[4,gt+10],[gx0-14,gt+10]],[[gx1+14,gt+10],[296,gt+10]]],sol);
  var bg=[];bg.push([[4,gy],[296,gy]]);var sn=[],d=1;for(var y2=gy+8;y2<196;y2+=RR(R,7,9)){var w=wave(4,296,y2,1.2,60,y2);if(d<0)w.reverse();A(sn,w);d=-d;}bg.push(sn);
  for(var t=0;t<2;t++)treeR(bg,R,RR(R,20,280),gy-6,RR(R,14,20),3.2);fin(s,R,bg,sol,gy-2);return s;});

S('Clavichord',['Quiet Keys','Painted Lid','For Practice by Candle','Tangents and Strings','Bach at Home'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),fy=RR(R,170,176),top=fy-82,w=RR(R,102,112);
  // keyboard and keys
  var kb=[cx-w+10,top+6,cx-w*0.15,top+22];var keys=[];for(var x=kb[0]+5;x<kb[2];x+=5)keys.push([[x,kb[1]+16],[x,kb[3]]]);var bk=[];for(var x2=kb[0]+7;x2<kb[2]-4;x2+=10)bk.push([[x2,kb[1]],[x2+3,kb[1]],[x2+3,kb[1]+10],[x2,kb[1]+10]]);
  bk.forEach(function(P){LY(s,sol,P,0.9,90);});behind(s,keys,sol);LY(s,sol,RP(kb[0],kb[1],kb[2],kb[3]),0);
  // strings across the soundboard
  var sb=[[kb[2]+2,top+4],[cx+w-6,top+4],[cx+w-6,top+22],[kb[2]+2,top+22]];LS(s,sol,rows(kb[2]+4,cx+w-8,top+7,top+21,2.8));LY(s,sol,sb,0);
  // case, open lid with a painted landscape, stand
  LY(s,sol,[[cx-w,top],[cx+w,top],[cx+w,top+30],[cx-w,top+30]],0);LY(s,sol,[[cx-w,top+24],[cx+w,top+24],[cx+w,top+30],[cx-w,top+30]],1.2,0);
  var lid=[[cx-w,top],[cx-w+14,top-60],[cx+w-14,top-60],[cx+w,top]];var art=[];var hz=top-24;art.push(wave(cx-w+10,cx+w-10,hz,4,70,0));for(var t=0;t<3;t++){var tx=cx-w+40+t*70;treeR(art,R,tx,hz+2,7,2);}
  var sk=[];H(sk,[[cx-w+8,top-6],[cx-w+18,top-54],[cx+w-18,top-54],[cx+w-8,top-6]],3,0);clipIn(s,art,lid,sol.slice());LS(s,sol,OP([[cx-w+8,top-6],[cx-w+18,top-54],[cx+w-18,top-54],[cx+w-8,top-6]]));LY(s,sol,lid,0);
  var legs=[cx-w+12,cx-w*0.3,cx+w*0.3,cx+w-12];legs.forEach(function(x){LY(s,sol,RP(x-3,top+30,x+3,fy),0);});LY(s,sol,RP(cx-w+8,fy-26,cx+w-8,fy-22),1.2,0);
  // candlestick and a stool
  LY(s,sol,[[cx-w+22,top-2],[cx-w+24,top-14],[cx-w+26,top-2]],0);
  var sx=cx-RR(R,10,30);LY(s,sol,RP(sx-30,fy-38,sx+30,fy-32),1.2,0);LY(s,sol,RP(sx-26,fy-32,sx-22,fy),0);LY(s,sol,RP(sx+22,fy-32,sx+26,fy),0);
  room(s,R,fy,sol);return s;});

S('Serpent horn on a stand',['Bass of the Village Band','Wood Wrapped in Leather','Three Bends Down','Church Gallery Music','Before the Tuba'],function(R){
  var s=[],sol=[],f=f43(R),cx=150+f*RR(R,-25,-5),fy=RR(R,172,176);
  // the serpent: an S-shaped tapering tube with finger holes and a brass crook
  var sp=curve([[cx+f*20,fy-28],[cx-f*30,fy-46],[cx-f*20,fy-80],[cx+f*36,fy-92],[cx+f*40,fy-126],[cx-f*10,fy-140],[cx-f*20,fy-158]],8);
  var T=tube(sp,function(u){return 9-u*6;});for(var h=0;h<6;h++){var p=sp[14+h*3];LY(s,sol,EP(p[0],p[1],2.2,1.8),1,0);}
  var ring=[];for(var i=4;i<sp.length;i+=7){var a=sp[i],b=sp[i+1]||sp[i];var dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,w=9-i/sp.length*6;ring.push([[a[0]-dy/l*w,a[1]+dx/l*w],[a[0]+dy/l*w,a[1]-dx/l*w]]);}
  clipIn(s,ring,T.P,sol.slice());var sh=[];H(sh,T.P,2,f*60);clipIn(s,sh,T.P,sol.slice());LY(s,sol,T.P,0);
  var bell=[[cx+f*16,fy-36],[cx+f*36,fy-12],[cx+f*40,fy-28],[cx+f*24,fy-22]];LY(s,sol,EP(cx+f*36,fy-20,8,10),1,0);
  var cr=curve([[cx-f*20,fy-158],[cx-f*30,fy-170],[cx-f*48,fy-172],[cx-f*58,fy-164]],5);LY(s,sol,tube(cr,function(){return 1.6;}).P,0);LY(s,sol,[[cx-f*58,fy-160],[cx-f*62,fy-170],[cx-f*56,fy-168]],0);
  // stand: cradle arms and tripod
  LY(s,sol,[[cx-f*4,fy-50],[cx+f*4,fy-50],[cx+f*4,fy-6],[cx-f*4,fy-6]],1.2,90);LS(s,sol,[[cx,fy-6],[cx-30,fy]]);LS(s,sol,[[cx,fy-6],[cx+30,fy]]);LS(s,sol,[[cx,fy-6],[cx+6,fy+4]]);
  // music stand with a page
  var mx=cx+f*RR(R,95,110);LY(s,sol,[[mx-28,fy-120],[mx+28,fy-120],[mx+32,fy-86],[mx-32,fy-86]],0);LS(s,sol,rows(mx-24,mx+24,fy-114,fy-92,4.5));LY(s,sol,RP(mx-2,fy-86,mx+2,fy-6),0);LS(s,sol,[[mx,fy-6],[mx-22,fy]]);LS(s,sol,[[mx,fy-6],[mx+22,fy]]);
  room(s,R,fy,sol,'stripes');return s;});

S('Flugelhorn on a stand',['Softer than a Trumpet','Brass at Rest','Before the Ballad','Three Valves, Wide Bell','Waiting for the Solo'],function(R){
  var s=[],sol=[],f=f43(R),cx=150+f*RR(R,-15,5),fy=RR(R,170,176);
  // bell pointing up on its stand, valves, tubing loop, mouthpiece
  var bc=[cx,fy-128];LY(s,sol,EP(bc[0],bc[1],30,8),0);LY(s,sol,EP(bc[0],bc[1],22,5),1.6,0);
  var bell=[[bc[0]-30,bc[1]]].concat(quad([bc[0]-30,bc[1]],[bc[0]-8,bc[1]+12],[bc[0]-6,bc[1]+64],10)).concat([[bc[0]+6,bc[1]+64]]).concat(quad([bc[0]+6,bc[1]+64],[bc[0]+8,bc[1]+12],[bc[0]+30,bc[1]],10));
  var hl=[];H(hl,bell,2.2,90);clipIn(s,hl,[[bc[0]+4,bc[1]],[bc[0]+30,bc[1]],[bc[0]+6,bc[1]+64]],sol.slice());LY(s,sol,bell,0);
  var vx=cx+f*24;for(var v=0;v<3;v++){var y=fy-96+v*0;var x=vx+f*v*9;LY(s,sol,RP(x-3,fy-108,x+3,fy-104),1,0);LY(s,sol,RP(x-1.5,fy-116,x+1.5,fy-108),0);LY(s,sol,RP(x-3.5,fy-104,x+3.5,fy-72),0);}
  var loop=curve([[bc[0]+6,fy-66],[cx+f*20,fy-60],[cx+f*54,fy-62],[cx+f*58,fy-84],[cx+f*40,fy-90]],6);LY(s,sol,tube(loop,function(){return 2.6;}).P,0);
  var lp=curve([[vx,fy-104],[vx+f*20,fy-112],[vx+f*44,fy-108],[vx+f*60,fy-112]],6);LY(s,sol,tube(lp,function(){return 2.2;}).P,0);LY(s,sol,[[vx+f*60,fy-108],[vx+f*72,fy-112],[vx+f*72,fy-104]],1,0);
  // stand: cone peg and folding legs
  LY(s,sol,RP(cx-3,fy-62,cx+3,fy-14),1.2,90);LS(s,sol,[[cx,fy-16],[cx-34,fy]]);LS(s,sol,[[cx,fy-16],[cx+34,fy]]);LS(s,sol,[[cx,fy-16],[cx+8,fy+4]]);
  // a chair with sheet music and the stage curtain
  var chx=cx-f*RR(R,90,100);LY(s,sol,RP(chx-26,fy-56,chx+26,fy-50),1.2,0);LY(s,sol,RP(chx-24,fy-118,chx-20,fy),0);LY(s,sol,RP(chx+20,fy-50,chx+24,fy),0);LY(s,sol,[[chx-18,fy-62],[chx+16,fy-60],[chx+14,fy-56],[chx-18,fy-56]],0);
  LY(s,sol,RP(chx-24,fy-118,chx+4,fy-110),1,0);
  var cu=[],d=1;for(var x2=8;x2<296;x2+=RR(R,7,9)){var w=[];for(var y2=4;y2<=fy-8;y2+=6)w.push([x2+2*Math.sin(y2/18+x2),y2]);if(d<0)w.reverse();A(cu,w);d=-d;}behind(s,[cu],sol);
  var fl=[];floorS(fl,R,fy,RI(R,14,18));behind(s,fl,sol);behind(s,[[[4,fy-8],[296,fy-8]]],sol);return s;});

S('Rack railway up a mountain',['One in Four','Cog and Rack','Climbing to the Summit','Pushed from Below','Switchback Morning'],function(R){
  var s=[],sol=[],f=f43(R),a=f*RR(R,0.32,0.4),ca=Math.cos(a),sa=Math.sin(a);
  function L(u,v){return [150+u*ca-v*sa,118+u*sa+v*ca];}
  // the train: a tilted car with windows, pushed by a small engine
  function car(u0,len,h){var P=[L(u0,0),L(u0+len,0),L(u0+len,-h),L(u0,-h)];var ws=[];for(var k=0;k<4;k++){var w0=u0+6+k*(len-12)/4,w1=w0+(len-12)/4-4;ws.push([L(w0,-h*0.45),L(w1,-h*0.45),L(w1,-h*0.85),L(w0,-h*0.85)]);}ws.forEach(function(W){LY(s,sol,W,1.6,a*57+45);});
    LY(s,sol,[L(u0-2,-h),L(u0+len+2,-h),L(u0+len-4,-h-6),L(u0+4,-h-6)],1.2,a*57);LY(s,sol,P,0);[0.2,0.8].forEach(function(t){var c=L(u0+len*t,4);LY(s,sol,EP(c[0],c[1],5,5),1.2,0);});}
  car(-60,64,30);car(8,48,26);
  // track with rack rail and sleepers
  LS(s,sol,[L(-200,8),L(220,8)]);var rk=[];for(var u=-200;u<220;u+=4)rk.push(L(u,12),L(u+2,14),L(u+4,12));LS(s,sol,rk);
  var sl=[];for(var u2=-200;u2<220;u2+=10)sl.push([L(u2,8),L(u2,20)]);LS(s,sol,[L(-200,20),L(220,20)]);sl.forEach(function(t){LS(s,sol,t);});
  // embankment under the track, mountain slopes, peaks
  var em=[L(-220,20),L(240,20),L(240,120),L(-220,120)];LY(s,sol,em,RR(R,4.5,5.5),f*45);
  var bg=[];var pk=[[4,110],[60,40],[110,80],[170,26],[230,70],[296,44]];bg.push(pk);var sn=[];pk.forEach(function(p,i){if(i&&p[1]<60)sn.push([[p[0]-14,p[1]+16],[p[0],p[1]],[p[0]+14,p[1]+16]]);});A(bg,sn);
  var ph=[];H(ph,pk.concat([[296,196],[4,196]]),5,-f*30);A(bg,ph);for(var t=0;t<4;t++)pineT(bg,RR(R,10,290),RR(R,150,190),RR(R,0.7,1),2.2);
  fin(s,R,bg,sol,60);return s;});

S('Gondola lift over the pines',['Cabins Passing','Up Through the Mist','Cable and Pylon','Over the Treetops','Eight Minutes to the Top'],function(R){
  var s=[],sol=[],f=f43(R),y0=RR(R,40,50),y1=RR(R,96,106);
  var c1=[[4,f>0?y1:y0],[296,f>0?y0:y1]],c2=translate(c1,0,10);
  function cab(x){var cy=interpY(c1,x),hb=[x,cy+2];LS(s,sol,[[x-6,cy],[x+6,cy]]);LY(s,sol,RP(x-2,cy,x+2,cy+20),0);
    var box=[[x-18,cy+22],[x+18,cy+22],[x+20,cy+56],[x-20,cy+56]];var ws=[[x-14,cy+26],[x+14,cy+26],[x+15,cy+40],[x-15,cy+40]];var wl=[];H(wl,ws,2,45);clipIn(s,wl,ws,sol.slice());LS(s,sol,[[x,cy+26],[x,cy+40]]);LY(s,sol,ws,0);
    LY(s,sol,[[x-20,cy+50],[x+20,cy+50],[x+20,cy+56],[x-20,cy+56]],1.2,0);LY(s,sol,box,0);LY(s,sol,arc(x,cy+22,18,6,PI,TAU),0);}
  cab(150-f*RR(R,60,80));cab(150+f*RR(R,40,60));
  LS(s,sol,c1[0].concat([]).length?[c1[0],c1[1]]:[]);LS(s,sol,[c2[0],c2[1]]);
  // pylon: lattice tower with cross arm and sheaves
  var px=150+f*RR(R,5,20),py=interpY(c1,px);LY(s,sol,RP(px-26,py-4,px+26,py+2),1.2,0);LY(s,sol,EP(px-20,py+2,3,3),0);LY(s,sol,EP(px+20,py+2,3,3),0);
  var tw=[[px-6,py+2],[px+6,py+2],[px+16,196],[px-16,196]];var lt=[],d=1;for(var y=py+6;y<196;y+=10){var w0=6+(y-py)/(196-py)*10;lt.push(d>0?[px-w0,y]:[px+w0,y]);lt.push(d>0?[px+w0,y+10]:[px-w0,y+10]);d=-d;}clipIn(s,[lt],tw,sol.slice());LY(s,sol,tw,0);
  // pines on the slope below, peaks behind
  var bg=[],sl=[[4,f>0?150:130],[296,f>0?130:150]];for(var i=0;i<RI(R,9,12);i++){var tx=RR(R,8,292);pineT(bg,tx,interpY(sl,tx)+RR(R,10,40),RR(R,0.9,1.4),2.2);}bg.push(sl);
  var pk=[];for(var x=4;x<=296;x+=8)pk.push([x,80+20*Math.sin(x/37)+10*Math.sin(x/13)]);bg.push(pk);var ph=[];H(ph,pk.concat([[296,140],[4,140]]),6,25);A(bg,ph);fin(s,R,bg,sol,70);return s;});

S('Flower stall on a corner',['Buckets of Tulips','Saturday Bunches','Corner of the Square','Wrapped in Paper','Stall Under the Awning'],function(R){
  var s=[],sol=[],f=f43(R),cx=150+f*RR(R,-15,5),gy=RR(R,170,176);
  // buckets of flowers on tiered staging
  for(var t=0;t<2;t++){var ty=gy-12-t*34,n=4;for(var i=0;i<n;i++){var bx=cx-75+i*50+t*6+RR(R,-3,3);
    var bunch=RI(R,3,4),kind=(i+t)%3;for(var k=0;k<bunch;k++){var fx=bx-12+k*24/(bunch-1),fy=ty-40-RR(R,0,10)-(k%2)*6;LS(s,sol,[[fx,fy],[bx+(fx-bx)*0.3,ty-18]]);
      if(kind===0)LY(s,sol,[[fx-4,fy+4],[fx-4,fy-4],[fx-2,fy-1],[fx,fy-5],[fx+2,fy-1],[fx+4,fy-4],[fx+4,fy+4]],0);else if(kind===1)fl43(s,sol,fx,fy,5);else LY(s,sol,EP(fx,fy,4,4),1.2,30);}
    LY(s,sol,[[bx-14,ty-20],[bx+14,ty-20],[bx+11,ty],[bx-11,ty]],1.6,90);}LY(s,sol,RP(cx-95+t*6,ty,cx+105+t*6,ty+4),1.2,0);}
  // striped awning and its frame
  var ay=gy-120;var aw=[[cx-110,ay],[cx+116,ay],[cx+124,ay+22],[cx-118,ay+22]];var stp=[],d0=1;for(var x=cx-108;x<cx+120;x+=8){stp.push(d0>0?[x,ay]:[x+8,ay+22]);stp.push(d0>0?[x+8,ay+22]:[x,ay]);d0=-d0;}clipIn(s,[zz(cx-110,cx+124,ay,ay+22,8)],aw,sol.slice());
  LY(s,sol,scallop(cx+3,ay+22,121,6,14,0.2).filter(function(p){return p[1]>=ay+22;}),0);LY(s,sol,aw,0);
  LY(s,sol,RP(cx-112,ay+22,cx-108,gy),0);LY(s,sol,RP(cx+114,ay+22,cx+118,gy),0);
  // the building corner behind
  behind(s,[brickS(4,ay-30,296,gy,RR(R,24,28),RR(R,12,14))],sol);behind(s,[[[4,gy],[296,gy]],rows(4,296,gy+6,196,6)],sol);LY(s,sol,RP(4,ay-38,296,ay-30),1.4,0);behind(s,[rows(4,296,6,ay-40,6)],sol);return s;});

S('Pack ice at sea',['Floes to the Horizon','Leads of Black Water','Sun Low, Ice High','Pressure Ridge','Polar Afternoon'],function(R){
  var s=[],sol=[],hz=RR(R,62,70);
  // floes in perspective: near ones big with a lit top and a shaded edge
  var rowsY=[178,140,108,86],floes=[];rowsY.forEach(function(y,ri){var sc=(y-hz)/(178-hz),n=2+Math.floor(ri*0.8);for(var i=0;i<n;i++){var w=RR(R,0.6,1)*300/n,x=(i+RR(R,0.1,0.4))*300/n,h=RR(R,14,24)*sc+3;floes.push([x,y,w*0.45,h*0.45,sc]);}});
  floes.forEach(function(q){var x=q[0],y=q[1],w=q[2],h=q[3],sc=q[4];var top=blob([[x-w,y],[x-w*0.6,y-h],[x+w*0.3,y-h*1.1],[x+w,y-h*0.2],[x+w*0.5,y+h*0.6],[x-w*0.4,y+h*0.5]],4);
    var edge=top.filter(function(p){return p[1]>=y-h*0.2;});var side=edge.concat(translate(edge,0,3+sc*6).reverse());LY(s,sol,top,0);LY(s,sol,side,sc>0.4?1.6:0,0);
    if(sc>0.6&&R()<0.5){var rx=x+RR(R,-w*0.4,w*0.4),ry=y-h*0.4;LY(s,sol,[[rx-12,ry],[rx-4,ry-8],[rx+2,ry-4],[rx+10,ry-9],[rx+14,ry]],1.4,30);}});
  var wv=[];for(var y=hz+3;y<196;y+=RR(R,4.5,6))wv.push(wave(4,296,y,0.6,RR(R,10,18),y));behind(s,[serp(wv)],sol);
  behind(s,[[[4,hz],[296,hz]]],sol);var sx=RR(R,60,240);sunH(s,sx,hz,RR(R,12,16));sky(s,R,hz-1,sol);return s;});

S('Sinkhole in a field',['The Field Gave Way','Overnight Hollow','Fence to Nowhere','Chalk Underneath','Rim of the Drop'],function(R){
  var s=[],sol=[],f=f43(R),cx=150+f*RR(R,-15,15),cy=RR(R,132,140),rx=RR(R,86,96),ry=RR(R,28,32);
  // fence posts sagging into the hole on their wire
  var fp=[];for(var i=0;i<7;i++){var x=cx-f*140+f*i*32,y=cy-ry-6+Math.max(0,24-Math.abs(x-cx)*0.25);fp.push([x,y]);LY(s,sol,RP(x-2,y-20,x+2,y),1,90);}LS(s,sol,curve(fp.map(function(p){return [p[0],p[1]-14];}),5));LS(s,sol,curve(fp.map(function(p){return [p[0],p[1]-6];}),5));
  // the hole: far wall with strata, dark bottom, near lip
  var far=arc(cx,cy,rx,ry,PI,TAU),bot=EP(cx,cy+16,rx*0.55,ry*0.4);LY(s,sol,bot,1.4,0);
  var wall=far.concat(arc(cx,cy+16,rx*0.55,ry*0.4,0,PI).reverse()).concat([[cx-rx,cy]]);var str=[];for(var k=1;k<6;k++)str.push(arc(cx,cy+k*3,rx*(1-k*0.08),ry*(1-k*0.1),PI,TAU));var wh=[];H(wh,wall,3,75);clipIn(s,str.concat(wh),wall,sol.slice());
  LY(s,sol,arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+16,rx*0.55,ry*0.4,PI,0).reverse()),2.4,0);LY(s,sol,EP(cx,cy,rx,ry),0);
  // a tree leaning over the rim
  var tx=cx+f*rx*0.7,tb=cy-ry*0.6;LY(s,sol,tube([[tx,tb],[tx-f*10,tb-40],[tx-f*24,tb-70]],function(u){return 4-u*2;}).P,1.6,90);bush(s,sol,R,tx-f*26,tb-62,30,40,2.6);
  // furrowed field and sky
  var bg=[];var gy=cy-ry-26;furrows(bg,R,gy,RI(R,22,28));hills(bg,R,gy-1,RR(R,12,20),5);fin(s,R,bg,sol,gy-2);return s;});

S('Peat cutting on a bog',['Banks Cut by Hand','Drying in Stacks','Turf for the Winter','Bog Cotton Blowing','Spade in the Bank'],function(R){
  var s=[],sol=[],f=f43(R),by=RR(R,120,128);
  // the cut bank face, stepped, with the turf top and spade
  var sx=150+f*RR(R,20,40);LY(s,sol,[[sx-3,by-30],[sx+3,by-30],[sx+3,by+30],[sx-3,by+30]],0);LY(s,sol,[[sx-10,by-34],[sx+10,by-34],[sx+10,by-30],[sx-10,by-30]],0);LY(s,sol,[[sx-6,by+30],[sx+8,by+30],[sx+8,by+52],[sx-6,by+52]],1.2,90);
  var face=[[4,by],[296,by],[296,by+52],[4,by+52]];var fh=[];for(var y=by+4;y<by+52;y+=4)fh.push(wave(4,296,y,0.8,30,y));var blk=[];for(var x=14;x<296;x+=22)blk.push([[x,by],[x,by+26]]);clipIn(s,[serp(fh)].concat(blk),face,sol.slice());LY(s,sol,face,0);
  LY(s,sol,[[4,by],[296,by],[296,by-6],[4,by-6]],1.4,0);LS(s,sol,grass(4,296,by-6,RR(R,6,10),4,R));
  // stacks of peats drying on the bog top
  for(var k=0;k<RI(R,3,4);k++){var px=40+k*75+RR(R,-10,10),pb=by-14;if(Math.abs(px-sx)<24)px+=40;for(var r=0;r<3;r++){for(var c=0;c<3-r;c++){var bx=px-12+c*9+r*4.5,yy=pb-r*7;LY(s,sol,RP(bx,yy-7,bx+8,yy),R()<0.5?1.4:0,90);}}}
  // bog cotton tufts and the cut floor below
  for(var j=0;j<RI(R,8,11);j++){var cx=RR(R,10,290),cy=by+RR(R,60,70);LS(s,sol,[[cx,cy+10],[cx,cy]]);LY(s,sol,scallop(cx,cy-4,4,5,6,0.3).slice(0,-1),0);}
  var fl=[],d=1;for(var y2=by+58;y2<196;y2+=RR(R,6,8)){var w=wave(4,296,y2,1,40,y2);if(d<0)w.reverse();A(fl,w);d=-d;}behind(s,[[[4,by+52]].concat(fl)],sol);
  var bg=[];bg.push([[4,by-6],[296,by-6]]);hills(bg,R,by-7,RR(R,24,36),5);fin(s,R,bg,sol,by-8);return s;});

S('Ha-ha in parkland',['The Hidden Wall','Sheep Kept Out, View Kept','Lawn Meets Pasture','Ditch Below the Terrace','Unbroken Prospect'],function(R){
  var s=[],sol=[],f=f43(R),wy=RR(R,128,134);
  // sheep grazing beyond the ditch
  for(var i=0;i<RI(R,2,3);i++){var x=RR(R,40,260),y=wy-RR(R,14,26);var b=EP(x,y,14,8);var wl=[];for(var k=0;k<3;k++)wl.push(wave(x-14,x+14,y-4+k*4,1.2,6,k));clipIn(s,[serp(wl)],b,sol.slice());var dir=R()<0.5?-1:1;LY(s,sol,EP(x+dir*16,y+2,5,4),1.2,0);LY(s,sol,b,0);LS(s,sol,[[x-8,y+7],[x-8,y+14]]);LS(s,sol,[[x+8,y+7],[x+8,y+14]]);}
  // the ha-ha: retaining wall face of stone and the ditch beyond the lawn
  var wf=[[4,wy],[296,wy],[296,wy+24],[4,wy+24]];behind(s,[],sol);var st=wall(s,R,4,296,wy+24,24,RR(R,14,20));
  LY(s,sol,[[4,wy+24],[296,wy+24],[296,wy+30],[4,wy+30]],1.2,0);
  var lw=[],d=1;for(var y=wy+36;y<196;y+=RR(R,7,9)){if(d>0)lw.push([4,y],[296,y]);else lw.push([296,y],[4,y]);d=-d;}behind(s,[lw],sol);
  // parkland: big round trees and a distant house
  var bg=[];bg.push([[4,wy-30],[296,wy-30]]);var pg=[];H(pg,RP(4,wy-30,296,wy),RR(R,5,6),0);A(bg,pg);
  for(var t=0;t<RI(R,2,3);t++)treeR(bg,R,RR(R,20,280),wy-30,RR(R,20,28),2.4);
  var hx=150-f*RR(R,40,70),hb=wy-30;bg.push(rect(hx-40,hb-34,hx+40,hb));bg.push([[hx-46,hb-34],[hx,hb-52],[hx+46,hb-34]]);for(var w=0;w<4;w++){var wx=hx-32+w*18;bg.push(rect(wx,hb-26,wx+8,hb-12));}
  fin(s,R,bg,sol,wy-31);return s;});

S('Bike rack in the snow',['Locked Up for the Night','Hoops Under Snow','Station Forecourt','Nobody Rode Today','Two Left Behind'],function(R){
  var s=[],sol=[],f=f43(R),gy=RR(R,164,170);
  // two bikes locked to the hoops, side view
  function bike(x,dir){var r=20,w1=[x-dir*30,gy-r],w2=[x+dir*30,gy-r];
    [w1,w2].forEach(function(c){LY(s,sol,arc(c[0],c[1]-1,r+1,r+1,PI*1.25,PI*1.75),1,0);var sp=[];for(var k=0;k<8;k++){var a=k*PI/4;sp.push([[c[0],c[1]],[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r]]);}clipIn(s,sp,EP(c[0],c[1],r,r),sol.slice());LY(s,sol,EP(c[0],c[1],r,r),0);});
    var bb=[x-dir*2,gy-r],seat=[x-dir*10,gy-r-34],head=[x+dir*22,gy-r-36];LS(s,sol,[w1,bb,seat,w1]);LS(s,sol,[bb,head,w2]);LS(s,sol,[seat,head]);
    LY(s,sol,[[seat[0]-8,seat[1]-4],[seat[0]+8,seat[1]-4],[seat[0]+6,seat[1]],[seat[0]-6,seat[1]]],1.2,0);LS(s,sol,[head,[head[0]-dir*4,head[1]-8],[head[0]+dir*8,head[1]-10]]);
    LY(s,sol,[[seat[0]-9,seat[1]-4],[seat[0],seat[1]-9],[seat[0]+9,seat[1]-4]],0);}
  bike(150-f*RR(R,50,60),f);bike(150+f*RR(R,55,65),-f);
  // the row of Sheffield hoops with snow caps
  for(var i=0;i<5;i++){var hx=30+i*60,P=[[hx-16,gy]].concat(arc(hx,gy-40,16,14,PI,TAU)).concat([[hx+16,gy]]),cap=arc(hx,gy-42,18,16,PI*1.1,PI*1.9).concat(arc(hx,gy-40,16,14,PI*1.9,PI*1.1));LY(s,sol,cap,0);LY(s,sol,tube(P,function(){return 1.8;}).P,0);}
  // lamp post, snow ground, brick station wall
  var lx=150+f*RR(R,120,130);LY(s,sol,[[lx-8,40],[lx+8,40],[lx+5,50],[lx-5,50]],1.4,90);LY(s,sol,arc(lx,40,8,6,PI,TAU),0);LY(s,sol,RP(lx-2,50,lx+2,gy),0);
  var sn=[],d=1;for(var y=gy+6;y<196;y+=RR(R,7,9)){var w=wave(4,296,y,1.4,50,y);if(d<0)w.reverse();A(sn,w);d=-d;}behind(s,[[[4,gy],[296,gy]],sn],sol);
  behind(s,[brickS(4,30,296,gy,RR(R,20,24),RR(R,9,11))],sol);LY(s,sol,RP(4,22,296,30),1.2,0);behind(s,[rows(4,296,6,20,5)],sol);return s;});

S('Machair in flower',['Flowers to the Shore','Island Summer','Clover and Daisies','Behind the Dunes','White Sand, Blue Strait'],function(R){
  var s=[],sol=[],gy=RR(R,110,118);
  // daisies, clover heads and buttercups thick in the turf, nearest biggest
  for(var r=0;r<5;r++){var y=196-r*16-RR(R,0,4),sz=6-r*0.9,n=6+r*2;for(var i=0;i<n;i++){var x=(i+RR(R,0.1,0.9))*292/n+4,kind=RI(R,0,2);LS(s,sol,[[x,y],[x+RR(R,-2,2),y-sz*2.4]]);var hy=y-sz*2.4;
    if(kind===0){var P=scallop(x,hy,sz,sz*0.8,8,0.35);P.pop();LY(s,sol,EP(x,hy,sz*0.3,sz*0.25),0.8,0);LY(s,sol,P,0);}else if(kind===1)LY(s,sol,EP(x,hy,sz*0.6,sz*0.8),1,60);else{var P2=scallop(x,hy,sz*0.8,sz*0.7,5,0.3);P2.pop();LY(s,sol,P2,0);}}}
  // grass texture, dunes with marram, the sea strait and an island
  var gr=[];for(var yy=gy+8;yy<196;yy+=6)gr.push(wave(4,296,yy,1,RR(R,30,50),yy));behind(s,[serp(gr)],sol);
  var du=[];for(var x2=4;x2<=296;x2+=6)du.push([x2,gy-10-10*Math.abs(Math.sin(x2/40+1))]);du.push([296,gy],[4,gy]);LY(s,sol,du,0);var mr=[];for(var k=0;k<8;k++){var mx=RR(R,10,290),my=interpY(du,mx);mr.push([[mx,my],[mx-5,my-10]],[[mx,my],[mx+4,my-11]]);}behind(s,mr,sol);
  var bg=[];var sy=gy-26;bg.push([[4,sy],[296,sy]]);var wv=[];for(var y2=sy+4;y2<gy;y2+=4)wv.push(wave(4,296,y2,0.6,14,y2));bg.push(serp(wv));var ix=RR(R,40,260);bg.push(arc(ix,sy,RR(R,40,60),RR(R,12,18),PI,TAU));
  fin(s,R,bg,sol,sy-1);return s;});

S('Shingle spit with a fishing hut',['Black Hut on the Stones','Spit into the Tide','Nets Drying','Boat Turned Over','Longshore Drift'],function(R){
  var s=[],sol=[],f=f43(R),hx=150-f*RR(R,40,60),hb=RR(R,120,126);
  // upturned boat, net posts with drooping net
  var bx=hx+f*RR(R,70,85),bb=hb+18;LY(s,sol,[[bx-36,bb]].concat(quad([bx-36,bb],[bx,bb-30],[bx+36,bb],12)),0);var pl=[];for(var k=1;k<4;k++)pl.push(quad([bx-36+k*4,bb],[bx,bb-30+k*7],[bx+36-k*4,bb],10));clipIn(s,pl,[[bx-36,bb]].concat(quad([bx-36,bb],[bx,bb-30],[bx+36,bb],12)),sol.slice(0,-1));
  var np=[hx-f*70,hx-f*110];np.forEach(function(x){LY(s,sol,RP(x-1.5,hb-30,x+1.5,hb+10),0);});var net=[];for(var t=0;t<=10;t++){var x=np[0]+(np[1]-np[0])*t/10;net.push([x,hb-28+Math.sin(t/10*PI)*12],[x,hb+6],[x,hb-28+Math.sin(t/10*PI)*12]);}LS(s,sol,net);
  // the tarred hut: planked walls, pitched roof, door, stove pipe
  LY(s,sol,RP(hx-8,hb-40,hx+8,hb-12),1.2,90);LY(s,sol,RP(hx+14,hb-64,hx+18,hb-46),0);
  LY(s,sol,[[hx-36,hb-40],[hx,hb-62],[hx+36,hb-40]],1.2,f*30);var wl=RP(hx-32,hb-40,hx+32,hb);var pk=[];for(var y=hb-36;y<hb;y+=4)pk.push([[hx-32,y],[hx+32,y]]);var dk=[];H(dk,wl,1.6,90);clipIn(s,pk.concat(dk),wl,sol.slice());LY(s,sol,wl,0);
  // the spit: shingle band curving out to sea, sea on both sides
  var top=curve([[150-f*150,hb+4],[150,hb-6],[150+f*100,hb-20],[150+f*150,hb-34]],8),bot=curve([[150+f*150,hb-26],[150+f*90,hb+6],[150,hb+40],[150-f*150,hb+56]],8);
  var sp=top.concat(bot);var pb=[];for(var y2=hb-30;y2<hb+56;y2+=4.5){var row=scallopRows(4,296,y2,y2,RR(R,4,6),2.4);pb.push(row);}clipIn(s,pb,sp,sol.slice());LY(s,sol,sp,0);
  var wv=[];for(var y3=hb-34;y3<196;y3+=RR(R,5.5,7))wv.push(wave(4,296,y3,1,RR(R,18,28),y3));behind(s,[serp(wv)],sol);
  var hz=hb-40;behind(s,[[[4,hz],[296,hz]]],sol);sky(s,R,hz-1,sol);return s;});

S('Cheese dome on a board',['Under Glass','Wedge, Rind and Holes','After Dinner Board','Kept from the Flies','Cheese Course'],function(R){
  var s=[],sol=[],f=f43(R),cx=150-f*RR(R,25,40),by=RR(R,150,156);
  // grapes and a knife on the board in front
  var gx=cx+f*RR(R,100,112);for(var r=0;r<3;r++)for(var c=0;c<4-r;c++){LY(s,sol,EP(gx-12+c*8+r*4,by-6-r*7,4.5,4.5),R()<0.3?1.2:0,30);}LS(s,sol,[[gx,by-26],[gx+4,by-32]]);
  knife42(s,sol,cx+f*30,by+4,60,f);
  // the wedge with holes under the glass dome
  var wx=cx,wb=by-6;var holes=[[wx-14,wb-16,4],[wx+4,wb-10,3],[wx+16,wb-22,3.4]];holes.forEach(function(h){LY(s,sol,EP(h[0],h[1],h[2],h[2]*0.8),1,0);});
  var front=[[wx-34,wb],[wx+30,wb],[wx+30,wb-30],[wx-34,wb-14]];var top=[[wx-34,wb-14],[wx+30,wb-30],[wx+40,wb-38],[wx-20,wb-22]];var side=[[wx+30,wb],[wx+40,wb-8],[wx+40,wb-38],[wx+30,wb-30]];
  LY(s,sol,front,0);LY(s,sol,top,0);LY(s,sol,side,1.6,90);LY(s,sol,[[wx-34,wb],[wx-34,wb-14],[wx-36,wb-14],[wx-36,wb]],0);
  // a round cheese behind
  LY(s,sol,EP(wx-20,wb-30,24,7),0);LY(s,sol,[[wx-44,wb-30],[wx-44,wb-10],[wx+4,wb-10],[wx+4,wb-30]],2.2,90);
  // the glass dome with highlight and knob
  var dr=62,dome=[[cx-dr,by-4]].concat(arc(cx,by-4,dr,dr*1.1,PI,TAU)).concat([[cx+dr,by-4]]);LS(s,sol,arc(cx,by-4,dr*0.8,dr*0.9,PI*1.15,PI*1.4));
  LY(s,sol,EP(cx,by-4-dr*1.1-6,7,6),1.2,0);LS(s,sol,OP(dome));LY(s,sol,EP(cx,by-4,dr,8),0);
  // the board
  var B=[[cx-dr-14,by-6],[cx+f*150+f*-10>cx?cx+dr+100:cx+dr+20,by-6],[cx+dr+104,by+14],[cx-dr-18,by+14]];B=[[Math.min(cx-dr-14,gx-60),by-6],[Math.max(cx+dr+14,gx+30),by-6],[Math.max(cx+dr+18,gx+34),by+14],[Math.min(cx-dr-18,gx-64),by+14]];
  var gr=[];for(var y=by-2;y<by+14;y+=3.5)gr.push([[B[0][0],y],[B[1][0],y]]);clipIn(s,gr,B,sol.slice());LY(s,sol,B,0);
  onTable(s,R,by-30,sol);return s;});

// ---- batch 43 master: an interior with no sky (type 1) ----
MASTER={name:'Toymaker\'s workshop',titles:['The Night Before Christmas','Paint Still Drying','Shelves of Small Things','Shavings on the Floor','Last Orders for the Sleigh','Workbench by Lamplight'],build:function(R){
  var s=[],sol=[],f=f43(R),fy=RR(R,180,184),bt=RR(R,128,134);
  // rocking horse in front, on its bow rockers
  var hx=150-f*RR(R,82,92),rb=fy-4;
  var hd=[hx+f*38,rb-74];eye(s,hd[0]+f*4,hd[1]-2,2);
  var head=blob([[hd[0]+f*16,hd[1]+8],[hd[0]+f*10,hd[1]-6],[hd[0]-f*4,hd[1]-12],[hd[0]-f*14,hd[1]-2],[hd[0]-f*10,hd[1]+14],[hd[0]+f*6,hd[1]+14]],5);
  LY(s,sol,[[hd[0]-f*6,hd[1]-12],[hd[0]-f*2,hd[1]-22],[hd[0]+f*2,hd[1]-11]],0);
  var mane=[];for(var k=0;k<6;k++){var mx=hd[0]-f*(10+k*4),my=hd[1]-6+k*6;mane.push([mx,my],[mx-f*8,my+2],[mx,my+3]);}LS(s,sol,mane);
  LY(s,sol,[[hd[0]+f*10,hd[1]+2],[hd[0]-f*4,hd[1]+4],[hd[0]-f*10,hd[1]+20],[hd[0]+f*2,hd[1]+10]],0);LY(s,sol,head,0);
  var sd=[[hx-f*8,rb-52],[hx+f*14,rb-52],[hx+f*16,rb-40],[hx-f*10,rb-40]];LY(s,sol,sd,1.2,0);LS(s,sol,[[hx+f*4,rb-40],[hx+f*4,rb-26],[hx+f*8,rb-26]]);
  var body=blob([[hx+f*30,rb-58],[hx+f*28,rb-40],[hx,rb-36],[hx-f*30,rb-40],[hx-f*34,rb-54],[hx,rb-56]],5);
  var dap=[];for(var d=0;d<3;d++){var dx=hx-f*24+f*d*12,dy=rb-50+(d%2)*5;dap.push([dx,dy],[dx+3,dy+2],[dx,dy+4],[dx-3,dy+2],[dx,dy]);}clipIn(s,[dap],body,sol.slice());LY(s,sol,body,0);
  LY(s,sol,tube([[hx-f*32,rb-52],[hx-f*46,rb-40],[hx-f*48,rb-24]],function(){return 3;}).P,1.2,f*60);
  [[hx+f*20,1],[hx+f*10,-1],[hx-f*16,1],[hx-f*24,-1]].forEach(function(q){LY(s,sol,tube([[q[0],rb-40],[q[0]+q[1]*f*8,rb-18]],function(){return 2.4;}).P,0);});
  var rk=quad([hx-60,rb-20],[hx,rb+8],[hx+60,rb-20],16);LY(s,sol,tube(rk,function(){return 2.6;}).P,1.2,0);LS(s,sol,[[hx-f*24+f*8,rb-18],[hx,rb-8],[hx+f*18,rb-18]]);
  // toy train on the floor
  var tx=150+f*RR(R,78,92),tb=fy-2;
  LY(s,sol,[[tx+f*24,tb-36],[tx+f*30,tb-36],[tx+f*30,tb-28],[tx+f*24,tb-28]],1,90);LY(s,sol,RP(Math.min(tx-f*4,tx+f*14),tb-40,Math.max(tx-f*4,tx+f*14),tb-34),0);
  [[tx-f*20,8],[tx+f*6,6],[tx+f*24,6],[tx-f*60,6],[tx-f*42,6]].forEach(function(w){LY(s,sol,EP(w[0],tb-w[1],w[1],w[1]),0);LS(s,sol,[[w[0],tb-w[1]],[w[0]+w[1]*0.7,tb-w[1]*1.6]]);});
  LY(s,sol,RP(Math.min(tx-f*28,tx-f*6),tb-46,Math.max(tx-f*28,tx-f*6),tb-14),1.6,90);LY(s,sol,RP(Math.min(tx-f*32,tx-f*2),tb-50,Math.max(tx-f*32,tx-f*2),tb-46),0);
  LY(s,sol,[[tx-f*6,tb-14],[tx+f*32,tb-14],[tx+f*32,tb-30],[tx-f*6,tb-30]],0);
  LY(s,sol,RP(Math.min(tx-f*72,tx-f*34),tb-34,Math.max(tx-f*72,tx-f*34),tb-12),0);LS(s,sol,[[tx-f*34,tb-14],[tx-f*28,tb-14]]);LY(s,sol,RP(Math.min(tx-f*66,tx-f*40),tb-30,Math.max(tx-f*66,tx-f*40),tb-22),1.2,90);
  // on the bench: mallet, chisel, curled shavings, a half-painted boat, the vise
  var by=bt;LY(s,sol,RP(150-f*10,by-8,150+f*10,by),1.4,90);LY(s,sol,[[150+f*10,by-4],[150+f*40,by-5],[150+f*40,by-3]],0);
  LY(s,sol,RP(Math.min(150-f*34,150-f*18),by-18,Math.max(150-f*34,150-f*18),by-4),1.6,0);LY(s,sol,[[150-f*26,by-4],[150-f*28,by],[150-f*24,by]],0);
  for(var c=0;c<2;c++){var cx=150+f*(54+c*14),cy=by-5;LY(s,sol,spiral(cx,cy,1,5,1.5,c),0);}
  var bx=150-f*RR(R,50,60);LY(s,sol,RP(bx-2,by-34,bx+2,by-12),0);LY(s,sol,[[bx+2,by-32],[bx+18*f,by-16],[bx+2,by-16]].map(function(p){return [p[0],p[1]];}),1.4,90);
  LY(s,sol,[[bx-24,by-12],[bx+24,by-12],[bx+16,by],[bx-16,by]],2,0);
  var vx=150+f*RR(R,104,112);LY(s,sol,RP(Math.min(vx,vx+f*20),by-16,Math.max(vx,vx+f*20),by+10),1.4,90);LS(s,sol,[[vx+f*20,by-4],[vx+f*34,by-4]]);LY(s,sol,EP(vx+f*36,by-4,2.5,2.5),0);
  // the bench: top, apron, legs, shelf of offcuts
  LY(s,sol,RP(24,by,276,by+8),0);LS(s,sol,[[26,by+4],[274,by+4]]);LY(s,sol,RP(28,by+8,272,by+20),2.4,0);var bl=[[34,by+20],[48,by+20],[48,fy],[34,fy]],br=[[252,by+20],[266,by+20],[266,fy],[252,fy]];LY(s,sol,bl,0);LY(s,sol,br,0);
  LY(s,sol,RP(40,fy-22,260,fy-18),0);for(var o=0;o<3;o++){var ox=80+o*50;LY(s,sol,RP(ox,fy-30-(o%2)*4,ox+20,fy-22),0);}behind(s,hatch(RP(48,by+20,252,fy-22),RR(R,4,5),RR(R,30,50)),sol);
  // lamp hanging over the bench
  var lx=150+f*RR(R,10,30);LY(s,sol,[[lx-20,56],[lx+20,56],[lx+8,40],[lx-8,40]],1.6,0);LY(s,sol,arc(lx,56,8,6,0,PI),0);LS(s,sol,[[lx,40],[lx,14]]);
  // marionettes hanging from the beam
  [150+f*RR(R,60,70),150+f*RR(R,96,106)].forEach(function(px,i){var py=60+i*8;LY(s,sol,EP(px,py,6,6),0);LY(s,sol,[[px-8,py+6],[px+8,py+6],[px+6,py+28],[px-6,py+28]],1.4,90);
    LS(s,sol,[[px-8,py+8],[px-14,py+22]]);LS(s,sol,[[px+8,py+8],[px+14,py+22]]);LS(s,sol,[[px-4,py+28],[px-6,py+46]]);LS(s,sol,[[px+4,py+28],[px+6,py+46]]);
    LY(s,sol,RP(px-12,py-30,px+12,py-27),0);LS(s,sol,[[px,py-6],[px,py-27]]);LS(s,sol,[[px-14,py+22],[px-12,py-27]]);LS(s,sol,[[px+14,py+22],[px+12,py-27]]);LS(s,sol,[[px,py-30],[px,14]]);});
  // the shelves of finished toys
  function shelf(y,x0,x1){var x=x0+6;while(x<x1-18){var t=RI(R,0,4),w;
      if(t===0){w=RR(R,22,26);var bw=w/2;LY(s,sol,RP(x,y-bw,x+bw-1,y),1.4,45);LY(s,sol,RP(x+bw,y-bw,x+w,y),0);LY(s,sol,RP(x+bw*0.5,y-bw*2,x+bw*1.5,y-bw),0);}
      else if(t===1){w=RR(R,16,20);LY(s,sol,[[x,y-8],[x+w*0.5,y],[x+w,y-8]],0);LY(s,sol,arc(x+w*0.5,y-8,w*0.5,w*0.6,PI,TAU),0);LS(s,sol,[[x+w*0.5,y-8-w*0.6],[x+w*0.5,y]]);LY(s,sol,RP(x+w*0.5-1,y-8-w*0.6-6,x+w*0.5+1,y-8-w*0.6),0);}
      else if(t===2){w=RR(R,18,22);LY(s,sol,EP(x+w/2,y-20,w/2,3),0);LY(s,sol,[[x,y-20],[x,y-2],[x+w,y-2],[x+w,y-20]],0);LS(s,sol,zz(x+1,x+w-1,y-18,y-4,4));}
      else if(t===3){w=RR(R,26,32);LY(s,sol,[[x+w*0.4,y-30],[x+w*0.45,y-30],[x+w*0.45,y-10],[x+w*0.85,y-12],[x+w*0.4,y-10]],1.2,90);LY(s,sol,[[x,y-10],[x+w,y-10],[x+w*0.8,y],[x+w*0.15,y]],2.4,0);}
      else{w=RR(R,14,18);for(var n=2;n>=0;n--){var nx=x+w/2+(n-1)*w*0.7;}LY(s,sol,EP(x+w/2,y-20,w*0.32,w*0.3),0);LY(s,sol,blob([[x+w/2,y-26],[x+w,y-14],[x+w*0.85,y],[x+w*0.15,y],[x,y-14]],4),0);}
      x+=w+RR(R,12,18);}
    LY(s,sol,RP(x0,y,x1,y+4),0);LY(s,sol,[[x0+10,y+4],[x0+10,y+14],[x0+20,y+4]],0);LY(s,sol,[[x1-10,y+4],[x1-10,y+14],[x1-20,y+4]],0);}
  shelf(48,14,286);shelf(92,14,150-f*0>0?286:286);
  // saws hanging on the wall under the shelves
  for(var w2=0;w2<3;w2++){var sx=40+w2*26;var saw=[[sx,104],[sx+10,104],[sx+16,124],[sx,124]];if(f<0)saw=saw.map(function(p){return [300-p[0],p[1]];});LY(s,sol,saw,0);}
  // ceiling beam, plank wall, floorboards
  LY(s,sol,RP(4,6,296,14),1.8,0);
  var wl=[],d2=1;for(var x2=10;x2<296;x2+=RR(R,15,18)){if(d2>0)wl.push([x2,14],[x2,fy-8]);else wl.push([x2,fy-8],[x2,14]);d2=-d2;}behind(s,[wl],sol);behind(s,[[[4,fy-8],[296,fy-8]]],sol);
  var fl=[];floorS(fl,R,fy-8,RI(R,14,16));behind(s,fl,sol);
    return s;}};


return {number:43,startedOn:"2026-12-23",notes:NOTES43,master:MASTER||undefined,subjects:SUBJ};
})();
