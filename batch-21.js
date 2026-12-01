// Endless Etch — batch 21. 48 subjects for 2026-12-01 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

S('Ice cream sundae',['Three Scoops, One Spoon','Soda Fountain Afternoon','Cherry on Top','Melting by the Minute','Tall Glass Treat'],function(R){
  var s=[],sol=[],cx=RR(R,130,170),ty=RR(R,170,178),d=sgn(R);
  var sx=cx+d*RR(R,44,56),sp=[[sx-d*4,ty-2],[sx+d*52,ty-12]];var bowlS=EP(sx-d*6,ty-1,7,3.4);LY(s,sol,bowlS,1,0);var hdl=lens(sp[0],sp[1],1.6);LY(s,sol,hdl,0);
  var chy=ty-132+RR(R,-2,2),ch=EP(cx+RR(R,-3,3),chy,5.5,5);LY(s,sol,ch,1,30);s.push(curve([[cx,chy-4],[cx+d*3,chy-12],[cx+d*10,chy-18]],5));
  var wf=rot(RP(cx-d*18-3,ty-146,cx-d*18+3,ty-104),cx-d*18,ty-112,-d*0.3);LY(s,sol,wf,1.3,45);
  var cr=blob([[cx-24,ty-102],[cx-18,ty-112],[cx-8,ty-117],[cx-2,ty-127],[cx+6,ty-118],[cx+16,ty-113],[cx+24,ty-102]],5);LY(s,sol,cr,0);
  s.push(curve([[cx-20,ty-106],[cx,ty-110],[cx+20,ty-106]],5));s.push(curve([[cx-12,ty-114],[cx+2,ty-118],[cx+12,ty-113]],4));
  var rim=ty-80;[[0,-88,RR(R,1.3,1.6),RR(R,20,60)],[-16,-94,0,0],[16,-94,RR(R,2.2,2.8),-40]].forEach(function(q){var P=scallop(cx+q[0],ty+q[1],15,12,RI(R,8,11),0.07);P.pop();P=P.filter(function(p){return p[1]<=rim+2;});LY(s,sol,P,q[2],q[3]);});
  var drips=[];for(var i=0;i<RI(R,4,6);i++){var x=cx-26+i*11+RR(R,-2,2),L=RR(R,6,16);drips.push([[x,rim],[x,rim+L],[x+2,rim+L+2],[x+3,rim+L],[x+3,rim]]);}A(s,drips);
  var bL=cubic([cx-32,rim],[cx-32,rim+24],[cx-12,rim+34],[cx-5,rim+40],14),bR=cubic([cx+5,rim+40],[cx+12,rim+34],[cx+32,rim+24],[cx+32,rim],14),bowl=bL.concat(bR);
  s.push(EP(cx,rim,32,5).concat([[cx+32,rim]]));LY(s,sol,bowl,0);
  clipIn(s,[rows(cx-34,cx+34,rim+12,rim+20,2),wave(cx-34,cx+34,rim+24,1.6,10,R()*6),rows(cx-34,cx+34,rim+28,rim+38,3.2)],bowl);
  s.push([[cx-24,rim+4],[cx-20,rim+20]]);s.push([[cx+22,rim+6],[cx+18,rim+16]]);
  var stem=RP(cx-3,rim+40,cx+3,ty-8);LY(s,sol,stem,0);s.push(turned(cx,rim+42,ty-8,4));var ft=EP(cx,ty-4,24,5);LY(s,sol,ft,0);s.push(EP(cx,ty-6,10,2.4).concat([[cx+10,ty-6]]));
  var nap=[[cx+d*28,ty],[cx+d*70,ty],[cx+d*82,ty-6],[cx+d*40,ty-6]];LY(s,sol,nap,2,d*30);
  return wallT(s,R,ty,sol);});

S('Churros with chocolate',['Dipped and Sugared','Breakfast in Madrid','Ridged and Golden','Midnight Snack Stand','Thick Enough to Stand'],function(R){
  var s=[],sol=[],d=sgn(R),ty=RR(R,166,174),px=RR(R,120,140),py=ty-22,mx=px+d*RR(R,88,100);
  var M1=mug(s,sol,mx,ty-6,20,40,1.1,-d);var sc=EP(mx,ty-4,32,6);LY(s,sol,sc,0);s.push(EP(mx,ty-5,18,3.4).concat([[mx+18,ty-5]]));
  s.push(steam(mx-6,ty-48,26,R()*6));s.push(steam(mx+6,ty-49,20,R()*6));
  var dpa=-d*0.95+(d>0?0:PI),dcx=mx-d*16,dcy=ty-74,ch0=rot(rrect(dcx-26,dcy-4.5,dcx+26,dcy+4.5,4.5),dcx,dcy,d*1.0);LY(s,sol,ch0,0);behind(s,[serp(hatch(ch0,2.4,d*57+90))],sol.slice(0,-1));
  var n=RI(R,5,6);for(var i=0;i<n;i++){var a=RR(R,-0.35,0.35)+(i%2?0.12:-0.12),cy=py-4-i*5.2,L=RR(R,48,62),x0=px-L*Math.cos(a),y0=cy-L*Math.sin(a)*0.6,x1=px+L*Math.cos(a),y1=cy+L*Math.sin(a)*0.6;
    var c=rot(rrect(px-L,cy-4.6,px+L,cy+4.6,4.6),px,cy,a*0.6);LY(s,sol,c,0);behind(s,hatch(c,2.3,Math.atan2(y1-y0,x1-x0)*180/PI+90),sol.slice(0,-1));}
  var pl=EP(px,py+4,74,15);LY(s,sol,pl,0);s.push(EP(px,py+3,58,10).concat([[px+58,py+3]]));
  var pa=[[px-d*70,ty+2],[px-d*20,ty+2],[px-d*16,ty-1],[px-d*66,ty-1]];
  var sb=px-d*RR(R,96,106),bowl=[[sb-16,ty-16]].concat(arc(sb,ty-16,16,14,PI,0).reverse()).concat([[sb+16,ty-16]]);LY(s,sol,EP(sb,ty-16,16,3.6),1.2,0);LY(s,sol,bowl,0);s.push(zz(sb-12,sb+12,ty-12,ty-6,3));var spn=lens([sb+d*4,ty-18],[sb+d*16,ty-40],1.4);LY(s,sol,spn,0);
  return wallT(s,R,ty,sol);});

S('Mooncakes on a plate',['Harvest Moon Sweets','Lotus Paste and Yolk','Pressed in Wooden Moulds','Autumn Festival Plate','Round as the Moon'],function(R){
  var s=[],sol=[],d=sgn(R),ty=RR(R,168,176),cx=RR(R,140,160);
  function cake(x,y,rx,h,cut){var ry=rx*0.38,top=EP(x,y-h,rx,ry);
    if(cut){var Wd=[[x,y-h],[x+d*rx*0.95,y-h+ry*0.3],[x+d*rx*0.95,y+ry*0.3],[x,y]];LY(s,sol,Wd,0);var yk=EP(x+d*rx*0.5,y-h*0.45+ry*0.15,rx*0.22,h*0.28);LY(s,sol,yk,0.9,0);clipIn(s,[rows(x-rx,x+rx,y-h,y+ry,1.6)],Wd,[yk]);}
    var pat=scallop(x,y-h,rx*0.8,ry*0.8,RI(R,10,14),0.08);s.push(pat);s.push(EP(x,y-h,rx*0.42,ry*0.42).concat([[x+rx*0.42,y-h]]));
    for(var k=0;k<6;k++){var a=k*PI/3+0.3;s.push([[x+rx*0.42*Math.cos(a),y-h+ry*0.42*Math.sin(a)],[x+rx*0.7*Math.cos(a),y-h+ry*0.7*Math.sin(a)]]);}
    s.push([[x-rx*0.2,y-h],[x+rx*0.2,y-h]]);s.push([[x,y-h-ry*0.25],[x,y-h+ry*0.25]]);
    LY(s,sol,top,0);var side=[[x-rx,y-h],[x-rx,y]].concat(arc(x,y,rx,ry,PI,0)).concat([[x+rx,y],[x+rx,y-h]]);LY(s,sol,side,0);
    var fl=[];for(var t=0.1;t<1;t+=0.09){var a2=PI-t*PI;fl.push([x+rx*Math.cos(a2),y-h+ry*Math.sin(a2)],[x+rx*Math.cos(a2),y+ry*Math.sin(a2)]);}
    var fl2=[];for(var j=0;j+1<fl.length;j+=2){if((j/2)%2)fl2.push(fl[j+1],fl[j]);else fl2.push(fl[j],fl[j+1]);}behind(s,[fl2],sol.slice(0,-2));}
  cake(cx+d*20,ty-18,30,14,true);cake(cx-d*34,ty-28,26,12,false);cake(cx+d*48,ty-34,22,11,false);
  var pl=EP(cx,ty-18,92,18);LY(s,sol,pl,0);s.push(EP(cx,ty-19,76,13).concat([[cx+76,ty-19]]));
  var tx=cx-d*RR(R,104,114),tc=[[tx-12,ty-26],[tx+12,ty-26],[tx+9,ty-4],[tx-9,ty-4]];LY(s,sol,tc,0);s.push(EP(tx,ty-26,12,3).concat([[tx+12,ty-26]]));H(s,RP(tx-8,ty-20,tx+8,ty-14),1.6,0);s.push(steam(tx,ty-30,22,R()*6));
  return wallT(s,R,ty,sol);});

S('Thermos flask and cup',['Coffee at the Summit','Still Hot at Noon','Trail Lunch','Steam Against the Cold','Halfway Up'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,160,168),fx=RR(R,120,150),fw=17;
  var cx2=fx+d*RR(R,46,56);var cup=[[cx2-14,gy-28],[cx2+14,gy-28],[cx2+11,gy-2],[cx2-11,gy-2]];LY(s,sol,EP(cx2,gy-28,14,3.6),1,0);LY(s,sol,cup,0);H(s,RP(cx2-14,gy-20,cx2+14,gy-14),1.4,0);s.push(steam(cx2-4,gy-32,28,R()*6));s.push(steam(cx2+5,gy-32,20,R()*6+2));
  var stp=RP(fx-7,gy-122,fx+7,gy-112);LY(s,sol,stp,1.2,90);
  var sh=[[fx-fw,gy-96],[fx-fw*0.5,gy-110],[fx+fw*0.5,gy-110],[fx+fw,gy-96]];LY(s,sol,sh,0);
  var bd=rrect(fx-fw,gy-96,fx+fw,gy-2,4);LY(s,sol,bd,0);
  clipIn(s,[rows(fx-fw,fx+fw,gy-80,gy-56,1.8),rows(fx-fw,fx+fw,gy-30,gy-24,1.4)],bd);s.push([[fx-fw,gy-80],[fx+fw,gy-80]]);s.push([[fx-fw,gy-56],[fx+fw,gy-56]]);
  s.push([[fx+d*fw*0.55,gy-92],[fx+d*fw*0.55,gy-60]]);
  var bl=[[fx-d*70,gy+6],[fx+d*90,gy+6],[fx+d*100,gy-10],[fx-d*60,gy-10]];LY(s,sol,bl,0);H(s,bl,4.2,0);H(s,bl,4.2,d*70);
  var rk=blob([[fx-d*90,gy+8],[fx-d*96,gy-12],[fx-d*60,gy-22],[fx+d*40,gy-24],[fx+d*120,gy-18],[fx+d*132,gy+8]],5);LY(s,sol,rk,2.6,d*20);
  peaks(bg,R,gy-14,RR(R,70,90),RI(R,3,4),3);gnd(bg,R,gy+6,RR(R,4,5));
  return fin2(s,R,bg,sol,gy-18);});

S('Blender with fruit',['Morning Smoothie','Pulse Setting','Banana, Berry, Ice','Kitchen Counter Whirl','Before the Noise'],function(R){
  var s=[],sol=[],d=sgn(R),ty=RR(R,168,176),bx=RR(R,135,165);
  var bnx=bx+d*RR(R,56,66),ban=curve([[bnx-26,ty-6],[bnx-10,ty-2],[bnx+14,ty-4],[bnx+30,ty-16]],6);var bt=tube(ban,function(u){return 6*Math.sin(PI*(0.1+0.8*u))+1;});LY(s,sol,bt.P,0);s.push(curve([[bnx-20,ty-6],[bnx,ty-4],[bnx+22,ty-10]],5));
  var bn2=translate(bt.P,d*4,-9);LY(s,sol,bn2,1.8,d*30);
  for(var k=0;k<RI(R,3,4);k++){var sx=bx-d*(52+k*16),sw=blob([[sx-6,ty-12],[sx+6,ty-12],[sx+5,ty-5],[sx,ty],[sx-5,ty-5]],3);LY(s,sol,sw,0);s.push([[sx-4,ty-12],[sx-2,ty-15],[sx,ty-12],[sx+2,ty-15],[sx+4,ty-12]]);for(var q=0;q<3;q++)s.push([[sx-3+q*3,ty-8+q%2*2],[sx-2.5+q*3,ty-7+q%2*2]]);}
  var lid=RP(bx-24,ty-128,bx+24,ty-120);LY(s,sol,lid,1.3,0);var cap=RP(bx-7,ty-134,bx+7,ty-128);LY(s,sol,cap,0);
  var jug=[[bx-24,ty-120],[bx+24,ty-120],[bx+16,ty-50],[bx-16,ty-50]];
  var chunks=[];for(var c=0;c<RI(R,6,8);c++){var cx=bx+RR(R,-12,12),cy=ty-RR(R,56,96),r=RR(R,4,6.5);chunks.push(EP(cx,cy,r,r*0.9));}
  chunks.forEach(function(P){LY(s,sol,P,R()<0.5?1.4:0,R()*90);});
  s.push(zz(bx-10,bx+10,ty-54,ty-50,3));
  LY(s,sol,jug,0);clipIn(s,[rows(bx-30,bx+30,ty-98,ty-52,3.6)],jug,chunks);
  var hd=[[bx+d*24,ty-112],[bx+d*36,ty-110],[bx+d*36,ty-66],[bx+d*18,ty-62]];LY(s,sol,hd,1.6,90);
  for(var m=0;m<5;m++)s.push([[bx-d*22+d*m*1.6,ty-114+m*12],[bx-d*18+d*m*1.6,ty-114+m*12]]);
  var col=RP(bx-20,ty-50,bx+20,ty-42);LY(s,sol,col,1.2,0);
  var base=[[bx-26,ty-42],[bx+26,ty-42],[bx+30,ty],[bx-30,ty]];
  [[-12,0],[0,0],[12,0]].forEach(function(o,i){var b2=EP(bx+o[0],ty-16,4,4);LY(s,sol,b2,i===1?1:0,0);});var dial=RP(bx-16,ty-34,bx+16,ty-26);LY(s,sol,dial,0);
  LY(s,sol,base,2.4,d*35);
  return room(s,R,ty+4,sol,'tiles');});

S('Apple strudel on a board',['Paper-Thin Pastry','Sunday Kaffee','Rolled and Dusted','Grandmother\'s Recipe','Apples, Raisins, Cinnamon'],function(R){
  var s=[],sol=[],d=sgn(R),ty=RR(R,168,176),cx=RR(R,130,150),by=ty-10;
  var sx=cx+d*RR(R,64,72),sl=EP(sx,by-20,16,15);LY(s,sol,sl,0);s.push(spiral(sx,by-20,1.5,13,RR(R,3,3.6),R()*6));
  var ap=cx-d*RR(R,96,108),apl=blob([[ap-16,ty-14],[ap-14,ty-28],[ap-4,ty-32],[ap,ty-29],[ap+4,ty-32],[ap+14,ty-28],[ap+16,ty-14],[ap+8,ty-2],[ap-8,ty-2]],4);
  s.push([[ap,ty-30],[ap+d*2,ty-38]]);var lf=lens([ap+d*2,ty-36],[ap+d*12,ty-42],3);LY(s,sol,lf,0);LY(s,sol,apl,0);shadeE(s,ap,ty-16,15,14,1.6,30,d,0.3);
  var ap2=EP(ap+d*24,ty-8,10,8);LY(s,sol,ap2,0);H(s,[[ap+d*24,ty-16],[ap+d*34,ty-8],[ap+d*24,ty]],1.6,60);
  var kn=lens([cx-d*40,by+6],[cx+d*30,by+2],2.2);LY(s,sol,kn,0);var kh=RP(Math.min(cx-d*40,cx-d*62),by+4,Math.max(cx-d*40,cx-d*62),by+9);LY(s,sol,kh,1.2,0);
  var L0=cx-58,L1=cx+48,top=by-34;var st=[[L0,by]].concat(cubic([L0,by],[L0-6,top],[L0+10,top-4],[L0+20,top-4],10)).concat([[L1-10,top-6]]).concat(cubic([L1-10,top-6],[L1+4,top-4],[L1+6,by-10],[L1,by],10));
  if(d<0)st=st.map(function(p){return [2*cx-10-p[0],p[1]];});
  for(var i=0;i<RI(R,5,6);i++){var x=cx-44+i*17;var sl2=[[x,by-28],[x+8,by-34]];s.push(d>0?sl2:sl2.map(function(p){return [2*cx-10-p[0],p[1]];}));}
  var dust=[];for(var x2=L0+8;x2<L1-8;x2+=4)dust.push([x2,by-30-(x2%8?2:0)]);s.push(d>0?dust:dust.map(function(p){return [2*cx-10-p[0],p[1]];}));
  LY(s,sol,st,0);behind(s,hatch(st.filter(function(p){return p[1]>by-16;}).concat([[L1,by],[L0,by]]),2.2,d*20),sol.slice(0,-1));
  var bd=[[cx-100,by],[cx+90,by],[cx+90,by+8],[cx-100,by+8]];LY(s,sol,bd,0);s.push(rows(cx-98,cx+88,by+2.5,by+6,2.6));var hn=RP(d>0?cx+90:cx-130,by+1,d>0?cx+120:cx-100,by+6);LY(s,sol,hn,0);s.push(EP(d>0?cx+112:cx-108,by+3.5,2.4,1.6));
  var cm=cx+d*RR(R,118,126);mug(s,sol,cm,ty-3,12,22,1.2,d);LY(s,sol,EP(cm,ty-2,20,4),0);s.push(steam(cm,ty-29,20,R()*6));
  return wallT(s,R,ty,sol);});

S('Wax seal on a letter',['Sealed in Red','Signed and Pressed','For Your Eyes Only','Posted by Hand','Under Seal'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,140,160),cy=RR(R,98,108),W=RR(R,74,82),Hh=RR(R,46,52);
  var sr=RR(R,13,15),seal=scallop(cx,cy+6,sr,sr,RI(R,9,12),0.12);seal.pop();
  var em=[];for(var k=0;k<10;k++){var a=k*PI/5-PI/2,r=k%2?sr*0.3:sr*0.62;em.push([cx+r*Math.cos(a),cy+6+r*Math.sin(a)]);}em.push(em[0]);s.push(em);s.push(circle(cx,cy+6,sr*0.78));
  LY(s,sol,seal,2.2,d*45);
  var rb=[[cx-4,cy+18],[cx-9,cy+34],[cx-5,cy+32],[cx-1,cy+36],[cx,cy+19]];LY(s,sol,rb,0);var rb2=rb.map(function(p){return [2*cx-p[0],p[1]];});LY(s,sol,rb2,0);
  var qx=cx+d*W*0.6;var q0=[qx,cy+Hh+18],q1=[qx+d*70,cy-Hh-10];var fth=lens([qx+d*18,cy+Hh-14],q1,8);var vane=[];var n=14;for(var i=1;i<n;i++){var t=i/n,p=lerp([qx+d*18,cy+Hh-14],q1,t),w=8*Math.sin(PI*t);vane.push([p[0]-w*0.7,p[1]-w*0.7*d*-1],[p[0]+w*0.7,p[1]+w*0.7*d*-1]);}
  s.push([q0,q1]);LY(s,sol,fth,0);behind(s,[serp(vane.reduce(function(acc,v,i){if(i%2===0)acc.push([v,vane[i+1]]);return acc;},[]))],sol.slice(0,-1));
  var kx=cx+d*(W+RR(R,30,38)),ky=cy+Hh+4;var cfl=blob([[kx,ky-62],[kx+3,ky-54],[kx,ky-50],[kx-3,ky-54]],3);s.push(poly(cfl));s.push([[kx,ky-50],[kx,ky-46]]);var cdl=RP(kx-5,ky-46,kx+5,ky-12);LY(s,sol,cdl,0);s.push([[kx-5,ky-40],[kx-2,ky-36],[kx-2,ky-30]]);var hold=[[kx-16,ky-8]].concat(arc(kx,ky-8,16,5,PI,0).reverse()).concat([[kx+16,ky-8]]);LY(s,sol,EP(kx,ky-10,7,2),0);LY(s,sol,hold,1.4,0);s.push(arc(kx+d*20,ky-10,5,5,-PI/2,PI/2).map(function(p){return [d>0?p[0]:2*(kx+d*20)-p[0],p[1]];}));
  var wsx=cx-d*10,wst=rot(RP(wsx-3,cy+Hh+20,wsx+3,cy+Hh+52),wsx,cy+Hh+36,d*1.25);LY(s,sol,wst,1,0);
  var ix=cx-d*(W+RR(R,24,32)),iy=cy+Hh+10;var pot=[[ix-14,iy],[ix-16,iy-20],[ix-8,iy-24],[ix+8,iy-24],[ix+16,iy-20],[ix+14,iy]];LY(s,sol,pot,2,d*30);var nk=RP(ix-6,iy-30,ix+6,iy-24);LY(s,sol,nk,0);
  var env=RP(cx-W,cy-Hh,cx+W,cy+Hh);s.push([[cx-W,cy-Hh],[cx,cy+6],[cx+W,cy-Hh]]);s.push([[cx-W,cy+Hh],[cx-W*0.35,cy-4]]);s.push([[cx+W,cy+Hh],[cx+W*0.35,cy-4]]);
  var st=RP(cx+W-24,cy-Hh+6,cx+W-8,cy-Hh+24);if(d<0)st=RP(cx-W+8,cy-Hh+6,cx-W+24,cy-Hh+24);LY(s,sol,st,0);var stx=d>0?cx+W-16:cx-W+16;s.push(zz(stx-6,stx+6,cy-Hh+10,cy-Hh+20,2));
  s.push(wave(cx-W-6,cx-W+38,cy-Hh+10,1.5,6));
  LY(s,sol,env,0);
  var ltr=rot(RP(cx-W-18,cy-Hh+16,cx+W-10,cy+Hh+26),cx,cy,-d*0.08);var lines=[];for(var y=cy-Hh+24;y<cy+Hh+22;y+=6)lines.push(wave(cx-W-14,cx+W-16,y,0.8,4,R()*6));lines=lines.map(function(l){return rotateAbout(l,cx,cy,-d*0.08);});
  LY(s,sol,ltr,0);clipIn(s,[serp(lines)],ltr,sol.slice(0,-1));
  var desk=[];var p=[],dd=1;for(var y2=8;y2<196;y2+=RR(R,6.5,8)){var w=wave(4,296,y2,0.8,RR(R,40,80),R()*6);if(dd<0)w.reverse();A(p,w);dd=-dd;}desk.push(p);behind(s,desk,sol);
  return s;});

S('Studio microphone',['Take Seven','Recording Light On','Close to the Grille','Silence in the Booth','Vocal Booth Evening'],function(R){
  var s=[],sol=[],d=sgn(R),mx=RR(R,140,165),my=RR(R,70,80);
  var px=mx-d*RR(R,52,60),py=my+6,pf=EP(px,py,20,26);LY(s,sol,pf,0);clipIn(s,[serp(hatch(pf,3.2,45)),serp(hatch(pf,3.2,-45))],pf);s.push(circle(px,py,22));
  var gn=curve([[px+d*20,py+10],[px+d*34,py+30],[mx-d*6,my+62]],6);s.push(gn);
  var cap=rrect(mx-15,my-36,mx+15,my+30,14);var gr=RP(mx-15,my-30,mx+15,my+2);
  var band=RP(mx-15,my+2,mx+15,my+6);LY(s,sol,band,1,0);
  var grille=[serp(hatch(cap.filter(function(p){return p[1]<=my+2;}),2.2,45)),serp(hatch(cap.filter(function(p){return p[1]<=my+2;}),2.2,-45))];
  LY(s,sol,cap,0);clipIn(s,grille,RP(mx-15,my-40,mx+15,my+2));
  H(s,RP(mx-15,my+6,mx+15,my+28),2.4,0);
  var sm=EP(mx,my+8,30,34);s.push(sm);
  var sp=[];for(var k=0;k<8;k++){var a=k*PI/4+0.4,x0=mx+15*Math.cos(a)*1.02,y0=my+8+30*Math.sin(a)*0.9,x1=mx+30*Math.cos(a),y1=my+8+34*Math.sin(a);var z=[];for(var t=0;t<=6;t++){var p=lerp([x0,y0],[x1,y1],t/6);z.push([p[0]+(t%2?1.8:-1.8)*Math.sin(a),p[1]-(t%2?1.8:-1.8)*Math.cos(a)]);}sp.push(z);}A(s,sp);
  var yk=[[mx-30,my+8],[mx-34,my+50],[mx+34,my+50],[mx+30,my+8]];s.push(yk);
  var ba=[mx,my+50],bb=[mx+d*70,my+92],bc=[mx+d*96,my+40];var arm=tube([ba,bb],function(){return 2.2;});LY(s,sol,arm.P,0);var kn=EP(bb[0],bb[1],5,5);LY(s,sol,kn,1,0);
  var sx=bb[0],stand=tube([[sx,bb[1]],[sx,186]],function(){return 2.4;});LY(s,sol,stand.P,1.2,90);s.push([[sx-30,192],[sx,184],[sx+30,192]]);s.push([[sx,184],[sx+d*10,194]]);
  var cw=EP(bb[0]+d*16,bb[1]-22,6,6);s.push([[bb[0],bb[1]],[bb[0]+d*16,bb[1]-22]]);LY(s,sol,cw,1.2,0);
  var bg=[];var rowsF=[];for(var y=6;y<190;y+=12){var z2=[];for(var x=4;x<=290;x+=12){z2.push([x,y+12],[x+7,y]);}z2.push([296,y+12]);rowsF.push(z2);}behind(s,[serp(rowsF)],sol);behind(s,[[[4,190],[296,190]]],sol);
  return s;});

S('Orrery',['Clockwork Heavens','Brass Planets Turning','The Sun on a Spindle','Model of Everything','Wound by Hand'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,140,160),ty=RR(R,170,176),sy=ty-104;
  var pl=[[RR(R,22,26),2.6,-6],[RR(R,38,44),4,4],[RR(R,56,62),5,-10],[RR(R,76,82),3.4,8],[RR(R,100,108),8,-14],[RR(R,122,128),6.5,0]];
  var ph=R()*TAU;
  pl.forEach(function(q,i){var a=ph+i*2.1+R(),ox=cx+q[0]*Math.cos(a),oy=sy+20+q[2]*0.2+q[0]*0.18*Math.sin(a);var py=oy-q[1]-10-i*2;
    var ball=EP(ox,py,q[1],q[1]);LY(s,sol,ball,i%2?1.2:0,30+i*20);if(i===4){var ring=EP(ox,py,q[1]*1.9,q[1]*0.5);s.push(ring);}if(i===2){var moon=EP(ox+q[1]+5,py-4,1.8,1.8);s.push([[ox+q[1],py-2],[ox+q[1]+3.5,py-3.4]]);s.push(moon);}
    s.push([[ox,py+q[1]],[ox,oy]]);s.push([[ox,oy],[cx,sy+20+i*1.6]]);});
  pl.forEach(function(q,i){var o=EP(cx,sy+20+i*1.6,q[0],q[0]*0.18);behind(s,[o.concat([o[0]])],sol);});
  var sun=EP(cx,sy,16,16);var rays=[];for(var k=0;k<16;k++){var a2=k*PI/8;rays.push([cx+16*Math.cos(a2),sy+16*Math.sin(a2)],[cx+(k%2?20:24)*Math.cos(a2+PI/16),sy+(k%2?20:24)*Math.sin(a2+PI/16)]);}rays.push(rays[0]);s.push(rays);
  LY(s,sol,sun,0);shadeE(s,cx,sy,15,15,1.4,20,d,0.25);
  var col=RP(cx-3,sy+16,cx+3,ty-30);LY(s,sol,col,1.2,90);var gear=scallop(cx,ty-38,12,4,10,0.15);s.push(gear);
  var base=[[cx-34,ty-30],[cx+34,ty-30],[cx+40,ty-18],[cx-40,ty-18]];LY(s,sol,base,2,d*30);[-32,32].forEach(function(o){var lg=[[cx+o-3,ty-18],[cx+o+3,ty-18],[cx+o*1.2+2,ty],[cx+o*1.2-2,ty]];LY(s,sol,lg,0);});
  var crk=[[cx+d*40,ty-24],[cx+d*52,ty-24],[cx+d*52,ty-30]];s.push(crk);
  return wallT(s,R,ty,sol);});

S('Astrolabe',['Brass for Measuring Stars','Reckoning the Hour','Star Map in Metal','Old Navigator','Hung by Its Throne'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,140,160),cy=RR(R,108,114),r=RR(R,66,72);
  var al=rot([[cx-r*0.95,cy-3],[cx+r*0.95,cy-3],[cx+r*0.95,cy+3],[cx-r*0.95,cy+3]],cx,cy,R()*PI);LY(s,sol,al,2.2,0);var pin=EP(cx,cy,4,4);LY(s,sol,pin,0);
  var rete=[];var ra=R()*TAU;for(var k=0;k<7;k++){var a=ra+k*TAU/7,rr=r*RR(R,0.5,0.78);rete.push(curve([[cx+6*Math.cos(a+0.5),cy+6*Math.sin(a+0.5)],[cx+rr*0.6*Math.cos(a+0.25),cy+rr*0.6*Math.sin(a+0.25)],[cx+rr*Math.cos(a),cy+rr*Math.sin(a)]],5));s.push(lens([cx+rr*0.85*Math.cos(a),cy+rr*0.85*Math.sin(a)],[cx+(rr+6)*Math.cos(a),cy+(rr+6)*Math.sin(a)],2.4).concat([[cx+rr*0.85*Math.cos(a),cy+rr*0.85*Math.sin(a)]]));}
  A(s,rete);var ecl=EP(cx+r*0.14,cy-r*0.16,r*0.5,r*0.5);s.push(ecl.concat([ecl[0]]));
  var rings=[];for(var i=1;i<=6;i++){var rr2=r*0.08*i;rings.push(arc(cx,cy+r*0.42-rr2*0.9,rr2*1.7,rr2*1.2,PI,TAU));}behind(s,rings,sol);
  behind(s,[[[cx-r*0.72,cy],[cx+r*0.72,cy]],[[cx,cy-r*0.72],[cx,cy+r*0.72]]],sol);
  s.push(circle(cx,cy,r*0.72));
  var tk=[];for(var j=0;j<=120;j++){var a3=j/120*TAU,o=j%2?r:r-(j%10===0?7:4);tk.push([cx+o*Math.cos(a3),cy+o*Math.sin(a3)]);}s.push(tk);
  var rim=EP(cx,cy,r,r);sol.push(rim);s.push(circle(cx,cy,r-11));
  var th=[[cx-14,cy-r+2],[cx-10,cy-r-12],[cx,cy-r-16],[cx+10,cy-r-12],[cx+14,cy-r+2]];LY(s,sol,th,1.4,90);var ring=EP(cx,cy-r-22,6,6);s.push(circle(cx,cy-r-22,6));
  s.push([[cx,cy-r-28],[cx,8]]);var nail=EP(cx,8,3,3);s.push(circle(cx,8,3));
  var bg=[];for(var x=4;x<296;x+=RR(R,22,30))bg.push([[x,4],[x,196]]);bg.push(serp(planks(4,4,296,196,2.6,false).filter(function(_,i){return i%3===0;})));behind(s,[serp(bg.slice(0,-1)),bg[bg.length-1]],sol);
  return s;});

S('Leather suitcase',['Ready by the Door','Stickers from Everywhere','Third Class Ticket','Strapped Shut','One Last Trip'],function(R){
  var s=[],sol=[],d=sgn(R),fy=RR(R,174,180),cx=RR(R,135,160),W=RR(R,64,72),Hh=RR(R,78,86),top=fy-Hh;
  var hx=cx+d*RR(R,-20,20),hat=[[hx-30,top-4]].concat(cubic([hx-30,top-4],[hx-20,top-8],[hx-18,top-30],[hx-12,top-36],8)).concat(cubic([hx-12,top-36],[hx,top-30],[hx+6,top-38],[hx+16,top-32],8)).concat(cubic([hx+16,top-32],[hx+20,top-20],[hx+22,top-8],[hx+32,top-4],8));LY(s,sol,hat,0);var band=RP(hx-18,top-14,hx+19,top-9);LY(s,sol,band,1.2,0);
  var hdl=[[cx-14,top]].concat(arc(cx,top,14,10,PI,TAU).slice(1)).concat([[cx+14,top]]);s.push(hdl);s.push(arc(cx,top,9,6,PI,TAU));
  [-1,1].forEach(function(k){var sx=cx+k*W*0.55,st=RP(sx-6,top,sx+6,fy);LY(s,sol,RP(sx-8,top+16,sx+8,top+28),0);s.push(RP(sx-4,top+19,sx+4,top+25));LY(s,sol,st,1.6,90);});
  var labs=[];for(var i=0;i<RI(R,3,4);i++){var lx=cx+RR(R,-W*0.85,W*0.85),ly=RR(R,top+34,fy-16);if(Math.abs(Math.abs(lx-cx)-W*0.55)<14)lx+=18;var tp=R();var L=tp<0.4?EP(lx,ly,11,8):rot(RP(lx-12,ly-8,lx+12,ly+8),lx,ly,RR(R,-0.3,0.3));LY(s,sol,L,0);if(tp<0.4)s.push(EP(lx,ly,6,4).concat([[lx+6,ly]]));else{s.push([[lx-8,ly-2],[lx+8,ly-2]]);s.push([[lx-8,ly+2],[lx+4,ly+2]]);}}
  [[cx-W,top],[cx+W,top],[cx-W,fy],[cx+W,fy]].forEach(function(c){var sx=c[0]<cx?1:-1,sy=c[1]<fy?1:-1;var P=[[c[0],c[1]],[c[0]+sx*12,c[1]],[c[0],c[1]+sy*12]];LY(s,sol,P,1,45);});
  var body=rrect(cx-W,top,cx+W,fy,6);LY(s,sol,body,0);s.push([[cx-W,top+12],[cx+W,top+12]]);
  clipIn(s,[serp(hatch(body,3.2,d*15))],body,sol.slice(0,-1));
  var um=cx-d*(W+RR(R,30,40)),umb=tube([[um,fy],[um+d*12,fy-110]],function(u){return 1.5+u*6;});LY(s,sol,umb.P,2,80);s.push(arc(um-d*2,fy+1,6,6,0,PI).concat([[um,fy]]));
  return room(s,R,fy,sol);});

S('Hiking backpack',['Rest at the Switchback','Bedroll and Buckles','Halfway to the Hut','Packed for Three Days','Waiting at the Cairn'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,166,172),cx=RR(R,135,160),top=gy-112;
  var bot=[cx-d*28,gy+4];var bt=[[cx+d*34,gy-62],[cx+d*48,gy-62],[cx+d*48,gy-26],[cx+d*34,gy-26]];LY(s,sol,bt,1.4,90);var btc=RP(Math.min(cx+d*36,cx+d*46),gy-68,Math.max(cx+d*36,cx+d*46),gy-62);LY(s,sol,btc,0);
  var pk=rrect(cx-22,gy-58,cx+22,gy-22,6);LY(s,sol,pk,0);s.push([[cx-22,gy-48],[cx+22,gy-48]]);s.push(zz(cx-20,cx+20,gy-50,gy-46,3));var fl=[[cx-22,gy-58],[cx+22,gy-58],[cx+18,gy-44],[cx-18,gy-44]];
  [-10,10].forEach(function(o){var sp=RP(cx+o-3,top+20,cx+o+3,gy-52);LY(s,sol,sp,0);s.push(RP(cx+o-4,gy-60,cx+o+4,gy-55));});
  var cb=EP(cx+d*30,gy-84,4,6);s.push(circle(cx+d*30,gy-84,5));
  var lid=blob([[cx-36,top+22],[cx-30,top+4],[cx,top-2],[cx+30,top+4],[cx+36,top+22]],5);LY(s,sol,lid,1.6,0);
  var by0=gy-6,bed=RP(cx-44,by0-14,cx+44,by0+4);var ends=EP(cx-d*44,by0-5,6,9);LY(s,sol,ends,0);s.push(spiral(cx-d*44,by0-5,1,5.5,2.5));LY(s,sol,bed,0);s.push(rows(cx-42,cx+42,by0-10,by0,4));
  var body=blob([[cx-38,gy-4],[cx-42,gy-60],[cx-36,top+20],[cx,top+14],[cx+36,top+20],[cx+42,gy-60],[cx+38,gy-4]],5);LY(s,sol,body,0);
  clipIn(s,[serp(hatch(body,2.6,d*70))],RP(cx+d*16,top,cx+d*60,gy),sol.slice(0,-1));
  var pole=tube([[cx-d*58,gy+4],[cx-d*36,top-26]],function(){return 1.6;});LY(s,sol,pole.P,0);s.push(rrect(Math.min(cx-d*39,cx-d*33),top-26,Math.max(cx-d*39,cx-d*33),top-4,2));
  var rk=blob([[cx-80,gy+6],[cx-74,gy-14],[cx-20,gy-22],[cx+40,gy-20],[cx+88,gy-10],[cx+92,gy+6]],5);LY(s,sol,rk,2.6,d*20);
  var cairn=cx+d*RR(R,100,120),cs=[];var y=gy;for(var i=0;i<4;i++){var w=14-i*3,h=7-i;var P=EP(cairn,y-h,w,h);cs.push(P);y-=h*2-1;}cs.forEach(function(P){LY(s,sol,P,1.4,20);});
  peaks(bg,R,gy-10,RR(R,80,100),RI(R,2,4),3);bg.push(curve([[d>0?20:280,gy+20],[150,gy+4],[d>0?280:20,gy-8]],8));gnd(bg,R,gy+6);
  return fin2(s,R,bg,sol,gy-12);});

S('Crowded bookshelf',['Double-Shelved','Spines in the Afternoon','Nothing to Read','Alphabetical, Almost','The Bottom Shelf'],function(R){
  var s=[],sol=[],x0=RR(R,30,46),x1=RR(R,254,270),top=RR(R,22,30),fy=RR(R,180,186),n=3,sh=(fy-top-8)/n;
  var cl=(x0+x1)/2+RR(R,-40,40),ck=EP(cl,top-10,10,10);s.push(circle(cl,top-10,7));s.push([[cl,top-10],[cl,top-15]]);s.push([[cl,top-10],[cl+4,top-8]]);LY(s,sol,ck,0);
  var pp=x0+RR(R,14,30),pot=[[pp-9,top],[pp-7,top-12],[pp+7,top-12],[pp+9,top]];LY(s,sol,pot,1.4,90);for(var l=0;l<5;l++){var a=-PI/2+(l-2)*0.45;s.push(lens([pp,top-12],[pp+20*Math.cos(a),top-12+20*Math.sin(a)],3).concat([[pp,top-12]]));}
  for(var r=0;r<n;r++){var b=top+(r+1)*sh,x=x0+4,y0=top+r*sh+4;
    while(x<x1-8){var t=R();
      if(t<0.12&&x<x1-40){var hgt=RI(R,3,5),ww=RR(R,28,36);for(var k=0;k<hgt;k++){var P=RP(x+RR(R,0,3),b-(k+1)*7,x+ww-RR(R,0,3),b-k*7);LY(s,sol,P,0);}x+=ww+2;}
      else if(t<0.2&&x>x0+20){var w2=RR(R,6,9),h2=sh*RR(R,0.7,0.85),lean=rot(RP(x,b-h2,x+w2,b),x+w2,b,0.35);LY(s,sol,lean,0);x+=w2+10;}
      else{var w=RR(R,9,17),h=sh*RR(R,0.62,0.9),P2=RP(x,b-h,x+w,b),k2=R();LY(s,sol,P2,k2<0.25?2:0,90);if(k2>=0.45){s.push([[x,b-h+4],[x+w,b-h+4]]);s.push([[x,b-5],[x+w,b-5]]);}x+=w+0.6;}}
    var sb=RP(x0,b,x1,b+4);LY(s,sol,sb,0);}
  var cs=RP(x0-6,top-4,x1+6,fy);LY(s,sol,cs,0);
  var sides=[RP(x0-6,top,x0,fy),RP(x1,top,x1+6,fy)];sides.forEach(function(P){H(s,P,1.5,90);});
    return room(s,R,fy,sol,'stripes');});

S('Writing bureau',['Pigeonholes and Letters','The Fall-Front Open','Accounts at Evening','A Key in the Lock','Drawers Full of Years'],function(R){
  var s=[],sol=[],d=sgn(R),fy=RR(R,178,184),cx=RR(R,135,160),W=RR(R,66,72),wy=fy-RR(R,76,82),top=wy-RR(R,62,70);
  var lx=cx+d*W*0.55,lp=[[lx-10,wy-30],[lx+10,wy-30],[lx+5,wy-48],[lx-5,wy-48]];LY(s,sol,lp,1.4,90);s.push([[lx,wy-30],[lx,wy-2]]);var lb=EP(lx,wy-2,9,2.6);LY(s,sol,lb,0);
  var pap=rot(RP(cx-30,wy-4,cx+10,wy+20),cx-10,wy+8,d*0.12);LY(s,sol,pap,0);s.push(serp([wave(cx-26,cx+6,wy+3,0.6,5),wave(cx-26,cx+6,wy+8,0.6,5),wave(cx-26,cx+4,wy+13,0.6,5)]).map(function(p){return rotateAbout([p],cx-10,wy+8,d*0.12)[0];}));
  var pen=lens([cx+d*16,wy+18],[cx+d*44,wy+6],1.4);LY(s,sol,pen,0);
  var flap=RP(cx-W,wy,cx+W,wy+30);LY(s,sol,flap,0);s.push(RP(cx-W+5,wy+5,cx+W-5,wy+25));H(s,RP(cx-W,wy+25,cx+W,wy+30),1.2,0);
  var ph=RP(cx-W+6,top+8,cx+W-6,wy);var cols=6,cw=(2*W-12)/cols;var holes=[];
  for(var c=0;c<cols;c++)for(var r=0;r<2;r++){var x=cx-W+6+c*cw,y=top+8+r*(wy-top-8)/2,hb=RP(x+1.5,y+1.5,x+cw-1.5,y+(wy-top-8)/2-1.5);holes.push(hb);var q=R();if(q<0.45){var e=RP(x+3,y+(wy-top-8)/2-1.5-RR(R,10,18),x+cw-3,y+(wy-top-8)/2-1.5);LY(s,sol,e,0);s.push([[x+3,e[0][1]],[x+cw/2,e[0][1]+5],[x+cw-3,e[0][1]]]);}else if(q<0.65){for(var k=0;k<3;k++){var bb=RP(x+3,y+(wy-top-8)/2-1.5-(k+1)*3,x+cw-4,y+(wy-top-8)/2-1.5-k*3);LY(s,sol,bb,0);}}}
  holes.forEach(function(P){LY(s,sol,P,0);H(s,P,2.4,90);});
  var sideL=[[cx-W,wy+30],[cx-W,top],[cx+W,top],[cx+W,wy+30]];s.push(sideL);var cap=RP(cx-W-4,top-6,cx+W+4,top);LY(s,sol,cap,1.3,0);
  for(var i=0;i<3;i++){var dy=wy+30+i*14,dr=RP(cx-W,dy,cx+W,dy+14);[-W*0.5,W*0.5].forEach(function(o){var kb=EP(cx+o,dy+7,2.6,2.6);LY(s,sol,kb,1,0);});var ks=EP(cx,dy+7,1.4,2.4);LY(s,sol,ks,0);LY(s,sol,dr,0);}
  var by=wy+72,legs=[[cx-W+4,by],[cx+W-4,by]];legs.forEach(function(p){var sg=p[0]<cx?-1:1;var lgP=tube(curve([[p[0],by],[p[0]+sg*6,by+8],[p[0]-sg*2,fy-4],[p[0]+sg*4,fy]],5),function(){return 2.6;});LY(s,sol,lgP.P,0);});
  var apr=[[cx-W,by],[cx+W,by]].concat(arc(cx,by,W*0.5,6,0,PI).map(function(p){return p;})).concat([[cx-W,by]]);s.push(apr);
  var body=RP(cx-W,top,cx+W,by);sol.push(body);
  return room(s,R,fy,sol);});

S('Oil lamp on a table',['Wick Turned Low','Reading by Kerosene','Glow Before Electricity','Chimney Glass','The Long Evening'],function(R){
  var s=[],sol=[],d=sgn(R),ty=RR(R,166,172),cx=RR(R,135,160);
  var fl=blob([[cx,ty-104],[cx+4,ty-92],[cx+3,ty-84],[cx-3,ty-84],[cx-4,ty-92]],4);s.push(poly(fl));s.push([[cx,ty-84],[cx,ty-80]]);
  var ch=[[cx-6,ty-138],[cx+6,ty-138]].concat(cubic([cx+6,ty-138],[cx+6,ty-112],[cx+22,ty-104],[cx+18,ty-86],10)).concat([[cx+10,ty-76],[cx-10,ty-76]]).concat(cubic([cx-18,ty-86],[cx-22,ty-104],[cx-6,ty-112],[cx-6,ty-138],10).slice(0));
  ch=[[cx-6,ty-138],[cx+6,ty-138]].concat(cubic([cx+6,ty-138],[cx+6,ty-112],[cx+22,ty-104],[cx+18,ty-86],10)).concat([[cx+10,ty-76],[cx-10,ty-76]]).concat(cubic([cx-18,ty-86],[cx-22,ty-104],[cx-6,ty-112],[cx-6,ty-138],10));
  s.push([[cx-d*12,ty-106],[cx-d*8,ty-92]]);s.push([[cx-d*5,ty-130],[cx-d*4,ty-118]]);LY(s,sol,ch,0);
  var gal=[[cx-14,ty-76],[cx+14,ty-76],[cx+11,ty-68],[cx-11,ty-68]];LY(s,sol,gal,0);s.push(zz(cx-12,cx+12,ty-75,ty-69,2.4));var kn=EP(cx+d*17,ty-70,3,3);LY(s,sol,kn,1,0);s.push([[cx+d*11,ty-70],[cx+d*14,ty-70]]);
  var font=blob([[cx-28,ty-50],[cx-22,ty-64],[cx,ty-68],[cx+22,ty-64],[cx+28,ty-50],[cx+18,ty-40],[cx-18,ty-40]],5);LY(s,sol,font,0);shadeE(s,cx,ty-53,27,13,1.6,20,d,0.3);s.push(curve([[cx-26,ty-54],[cx,ty-58],[cx+26,ty-54]],5));
  var st=[[cx-6,ty-40],[cx+6,ty-40],[cx+4,ty-18],[cx-4,ty-18]];LY(s,sol,st,1.2,90);s.push(turned(cx,ty-38,ty-20,6));var ft=[[cx-22,ty],[cx-16,ty-18],[cx+16,ty-18],[cx+22,ty]];LY(s,sol,ft,0);s.push([[cx-19,ty-9],[cx+19,ty-9]]);
  var bx=cx+d*RR(R,48,58);for(var k=0;k<RI(R,2,3);k++){var B=RP(bx-26+k*2,ty-(k+1)*9,bx+26-k*3,ty-k*9);LY(s,sol,B,k===0?1.6:0,0);if(k>0)s.push(rows(bx-24+k*2,bx+24-k*3,ty-(k+1)*9+2.5,ty-k*9-2,2.4));}
  var gx=bx,gy=ty-RI(R,2,3)*9-4;var sp=[[gx-16,gy],[gx-4,gy]].concat(arc(gx,gy,4,3,PI,TAU)).concat([[gx+4,gy],[gx+16,gy]]);s.push(EP(gx-10,gy,6,4).concat([[gx-4,gy]]));s.push(EP(gx+10,gy,6,4).concat([[gx+16,gy]]));s.push([[gx-16,gy],[gx-26,gy-2]]);
  var mx=cx-d*RR(R,60,72);var mb=RP(mx-12,ty-6,mx+12,ty);LY(s,sol,mb,1.2,0);s.push([[mx+d*12,ty-3],[mx+d*24,ty-8]]);
  var dl=scallop(cx,ty-1,34,5,16,0.12);behind(s,[dl],sol);var fx0=cx-d*RR(R,70,90),fr=RP(fx0-22,ty-150,fx0+22,ty-110);LY(s,sol,fr,0);var fi=RP(fx0-16,ty-144,fx0+16,ty-116);s.push(poly(fi));s.push(wave(fx0-16,fx0+16,ty-128,3,22,R()*6));H(s,RP(fx0-16,ty-144,fx0+16,ty-132),2.4,0);s.push([[fx0-22,ty-150],[fx0,ty-162],[fx0+22,ty-150]]);
  var halo=[];for(var r=34;r<=70;r+=12)halo.push(arc(cx,ty-94,r,r*0.9,PI*1.08,TAU*0.96));behind(s,halo,sol);
  return wallT(s,R,ty,sol);});

S('Wood stove in a cabin',['Pot-Belly Warmth','Split Pine Crackling','Snowed In','Kettle Starting to Sing','The Iron Heart of It'],function(R){
  var s=[],sol=[],d=sgn(R),fy=RR(R,178,184),cx=RR(R,130,150),sy=fy-28;
  var kt=blob([[cx-16,sy-82],[cx-14,sy-96],[cx,sy-100],[cx+14,sy-96],[cx+16,sy-82]],4);s.push(steam(cx+d*24,sy-96,26,R()*6));var sp=[[cx+d*14,sy-88],[cx+d*26,sy-96],[cx+d*26,sy-92],[cx+d*16,sy-84]];LY(s,sol,sp,0);s.push(arc(cx,sy-98,10,10,PI,TAU));LY(s,sol,kt,1.6,d*40);
  var lgs=[];var lx=cx+d*RR(R,64,74);for(var r=0;r<3;r++)for(var c=0;c<4-r;c++){var x=lx+d*(c*14+r*7),y=fy-7-r*12,e=EP(x,y,7,6.5);lgs.push([x,y,e]);}
  lgs.reverse().forEach(function(q){LY(s,sol,q[2],0);s.push(spiral(q[0],q[1],0.8,5,1.6));});
  var dr=archP(cx,sy-12,14,14),dw=archP(cx,sy-16,9,8);var fls=[];for(var f=0;f<3;f++){var fx=cx-6+f*6,fh=RR(R,8,14);fls.push(blob([[fx-3,sy-16],[fx,sy-16-fh],[fx+3,sy-16]],3));}fls.forEach(function(P){s.push(poly(P));});LY(s,sol,dw,0);clipIn(s,[rows(cx-10,cx+10,sy-34,sy-16,2.2)],dw,fls);
  LY(s,sol,dr,0);var hn=RP(cx+d*10,sy-28,cx+d*16,sy-24);LY(s,sol,hn,0);
  var top=RP(cx-30,sy-74,cx+30,sy-66);LY(s,sol,top,1.2,0);var bel=blob([[cx-30,sy-66],[cx-36,sy-40],[cx-32,sy-6],[cx+32,sy-6],[cx+36,sy-40],[cx+30,sy-66]],5);LY(s,sol,bel,0);clipIn(s,[serp(hatch(bel,2.2,90))],RP(cx+d*14,sy-70,cx+d*40,sy));
  s.push(curve([[cx-34,sy-48],[cx,sy-44],[cx+34,sy-48]],5));
  var bs=RP(cx-36,sy-6,cx+36,sy);LY(s,sol,bs,1.2,0);[-28,28].forEach(function(o){var L=[[cx+o-3,sy],[cx+o+3,sy],[cx+o*1.2+3,fy],[cx+o*1.2-3,fy]];LY(s,sol,L,0);});
  var pipe=RP(cx-7,4,cx+7,sy-74);LY(s,sol,pipe,0);for(var y=20;y<sy-80;y+=26)s.push([[cx-7,y],[cx+7,y]]);var dmp=EP(cx,sy-110,7,2.4);s.push(dmp);
  var hearth=[[cx-58,fy],[cx+58,fy],[cx+66,fy+8],[cx-66,fy+8]];LY(s,sol,hearth,0);clipIn(s,[zz(cx-66,cx+66,fy,fy+8,10)],hearth);
  var wall=[];for(var y2=10;y2<fy-4;y2+=RR(R,12,14)){wall.push([[4,y2],[296,y2]]);}behind(s,[serp(wall)],sol);
  var ends=[];for(var y3=16;y3<fy-6;y3+=13)ends.push(EP(10,y3,5,5.5));for(var y4=16;y4<fy-6;y4+=13)ends.push(EP(290,y4,5,5.5));behind(s,ends,sol);var rug=EP(cx,fy+10,90,7);behind(s,[rug,EP(cx,fy+10,78,4.5)],sol);
  var fl2=[];floorS(fl2,R,fy,RI(R,10,14));behind(s,fl2,sol);behind(s,[[[4,fy],[296,fy]]],sol);
  return s;});

// ---- batch 21 chunk B: vehicles, places, structures ----
// lattice strip between two lines (left edge a0->a1, right edge b0->b1): X bracing in one stroke
function lattice(a0,a1,b0,b1,n){var p=[a0];for(var i=0;i<n;i++){var t0=i/n,t1=(i+1)/n,L0=lerp(a0,a1,t0),L1=lerp(a0,a1,t1),R0=lerp(b0,b1,t0),R1=lerp(b0,b1,t1);if(i%2===0)p.push(R1,L1);else p.push(L1,R1);}
  var q=[b0];for(var j=0;j<n;j++){var u1=(j+1)/n,LL=lerp(a0,a1,u1),RR1=lerp(b0,b1,u1);if(j%2===0)q.push(LL,RR1);else q.push(RR1,LL);}return [p,q,[a0,a1],[b0,b1]];}
// simple townhouse block for backdrops: outline, windows, roof line (into bg)
function blockB(bg,x0,x1,b,h,R){bg.push([[x0,b],[x0,b-h],[x1,b-h],[x1,b]]);for(var y=b-h+8;y<b-14;y+=16)for(var x=x0+6;x<x1-10;x+=14)bg.push(rect(x,y,x+7,y+9));return bg;}

S('Tuk-tuk',['Three Wheels, No Hurry','Market Run','Fringe on the Canopy','Horn Before Every Corner','Fare Agreed'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,168,174),cx=RR(R,140,160),Q=Qf(cx,gy,RR(R,1.12,1.2),d);
  tyre(s,sol,Q([[42,-11]])[0][0],Q([[42,-11]])[0][1],11*1.15,1.4);tyre(s,sol,Q([[-44,-11]])[0][0],Q([[-44,-11]])[0][1],12*1.15,1.4);
  var hl=Q(EP(50,-32,3.5,5));LY(s,sol,hl,1,0);var mf=Q([[-34,-14],[-30,-14],[-30,-2],[-34,-2]]);LY(s,sol,mf,1.2,90);
  var ws=Q([[30,-56],[28,-88],[34,-88],[40,-58]]);s.push(Q([[31,-80],[34,-64]]));LY(s,sol,ws,0);
  var hb=Q(curve([[14,-60],[22,-68],[32,-64]],4));s.push(hb);var seat=Q([[-48,-64],[-12,-64],[-12,-58],[-48,-58]]);LY(s,sol,seat,1.6,0);var bk=Q([[-50,-58],[-52,-80],[-46,-80],[-44,-58]]);LY(s,sol,bk,1.6,90);
  var roof=Q(rrect(-70,-98,42,-88,4));LY(s,sol,roof,1.8,0);s.push(Q(zz(-68,40,-88,-83,3.4)));
  [[-68,-88],[-8,-88]].forEach(function(p){s.push(Q([[p[0],p[1]],[p[0],-56]]));});
  var cab=Q([[-6,-14],[-6,-56],[30,-56],[44,-42],[52,-16],[52,-14]]);LY(s,sol,cab,0);clipIn(s,[Q(rows(-6,52,-36,-24,3))],cab);
  var rear=Q(blob([[-64,-14],[-68,-40],[-60,-56],[-8,-56],[-6,-14]],4));LY(s,sol,rear,0);clipIn(s,[serp(hatch(rear,3,d*80))],Q(RP(-70,-56,-40,-14)),[]);s.push(Q([[-60,-30],[-8,-30]]));
  road(bg,R,gy);var x=6;while(x<290){var w=RR(R,40,60),h=RR(R,50,80);blockB(bg,x,Math.min(294,x+w),gy-1,h,R);var aw=[[x+4,gy-30],[Math.min(294,x+w)-4,gy-30]];bg.push(flagLine([x+4,gy-30],[Math.min(294,x+w)-4,gy-30],2,4,5));x+=w+RR(R,4,10);}
  return fin2(s,R,bg,sol,gy-82);});

S('Oil rig at sea',['Flare Over Dark Water','Rotation Crew','Forty Miles Out','Steel on Stilts','North Sea Night Shift'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),wy=RR(R,138,146),cx=RR(R,140,160),dk=wy-RR(R,38,44),x0=cx-62,x1=cx+62;
  var fx=cx-d*96,fl=blob([[fx-d*6,dk-70],[fx-d*2,dk-86],[fx+d*6,dk-96],[fx+d*4,dk-84],[fx+d*10,dk-78],[fx+d*4,dk-68]],3);s.push(poly(fl));
  var fb=lattice([cx-d*40,dk-10],[fx,dk-66],[cx-d*40,dk-2],[fx+d*4,dk-62],8);fb.forEach(function(st){s.push(st);});
  var hp=EP(cx+d*72,dk-22,26,6);LY(s,sol,hp,0);s.push(Q2());function Q2(){var hx=cx+d*72,hy=dk-22;return [[hx-6,hy-2.5],[hx-6,hy+2.5],[hx-6,hy],[hx+6,hy],[hx+6,hy-2.5],[hx+6,hy+2.5]];}
  s.push([[cx+d*50,dk-20],[cx+d*62,dk-6]]);s.push([[cx+d*94,dk-20],[cx+d*70,dk-6]]);
  var dt=[cx-d*14,dk-24],dh=128;var dl=[[dt[0]-18,dt[1]],[dt[0]-3,dt[1]-dh]],dr=[[dt[0]+18,dt[1]],[dt[0]+3,dt[1]-dh]];lattice(dl[0],dl[1],dr[0],dr[1],12).forEach(function(st){s.push(st);});s.push(rect(dt[0]-5,dt[1]-dh-6,dt[0]+5,dt[1]-dh));
  var cr=[cx+d*30,dk-24];s.push([[cr[0],cr[1]],[cr[0],cr[1]-30]]);var bt=[cr[0]+d*70,cr[1]-64];lattice([cr[0],cr[1]-30],bt,[cr[0]+d*2,cr[1]-24],[bt[0]+d*2,bt[1]+3],8).forEach(function(st){s.push(st);});s.push([bt,[bt[0],bt[1]+40]]);s.push([[bt[0]-3,bt[1]+40],[bt[0]+3,bt[1]+40],[bt[0],bt[1]+44],[bt[0]-3,bt[1]+40]]);
  var mods=[[x0+4,30,20],[x0+38,26,30],[x0+68,22,16],[x0+94,26,24]];mods.forEach(function(m,i){var P=RP(m[0],dk-m[2],m[0]+m[1],dk);LY(s,sol,P,i%2?2.2:0,i%2?90:0);if(i%2===0)for(var y=dk-m[2]+5;y<dk-3;y+=7)s.push([[m[0]+3,y],[m[0]+m[1]-3,y]]);});
  var deck=RP(x0,dk,x1,dk+8);LY(s,sol,deck,0);s.push(zz(x0+2,x1-2,dk,dk+8,5));
  var legs=[x0+8,x0+44,x1-44,x1-8];legs.forEach(function(x){var P=RP(x-4,dk+8,x+4,wy+4);LY(s,sol,P,0);});
  for(var i=0;i<3;i++){lattice([legs[i]+4,dk+10],[legs[i]+4,wy-2],[legs[i+1]-4,dk+10],[legs[i+1]-4,wy-2],3).slice(0,2).forEach(function(st){behind(s,[st],sol);});}
  var bx=cx+d*RR(R,96,112),boat=[[bx-24,wy+12],[bx+24,wy+12],[bx+30,wy+2],[bx-28,wy+2]];LY(s,sol,boat,0);var bh=RP(bx-d*20,wy-10,bx-d*4,wy+2);LY(s,sol,bh,1.4,0);s.push(waterS(R,bx-30,bx+30,wy+14,wy+14,6,1));
  return seaSky(s,R,bg,sol,wy);});

S('Satellite over the Earth',['Low Orbit, Morning Side','Ninety Minutes a Lap','Above the Weather','Panels to the Sun','Quiet Up Here'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),sx=RR(R,140,160),sy=RR(R,62,72),ang=RR(R,-0.25,0.25);
  var dsh=[sx-d*4,sy+30];var dish=rot([[dsh[0]-14,dsh[1]+6]].concat(arc(dsh[0],dsh[1]+6,14,8,0,PI)).concat([[dsh[0]-14,dsh[1]+6]]),sx,sy,ang);s.push([rot([[dsh[0],dsh[1]]],sx,sy,ang)[0],rot([[sx,sy+14]],sx,sy,ang)[0]]);LY(s,sol,dish,1.4,0);
  var body=rot(RP(sx-16,sy-16,sx+16,sy+16),sx,sy,ang);LY(s,sol,body,0);clipIn(s,[serp(hatch(body,2.6,30)),zz(sx-18,sx+18,sy-18,sy+18,7).map(function(p){return rotateAbout([p],sx,sy,ang)[0];})],body);
  var ant=rot([[sx+6,sy-16],[sx+10,sy-34]],sx,sy,ang);s.push(ant);
  [-1,1].forEach(function(k){var a0=sx+k*16,a1=sx+k*28;s.push(rot([[a0,sy],[a1,sy]],sx,sy,ang));var pw=rot(RP(Math.min(a1,a1+k*92),sy-14,Math.max(a1,a1+k*92),sy+14),sx,sy,ang);LY(s,sol,pw,0);
    var g=[];for(var x=0;x<=92;x+=11.5)g.push([[a1+k*x,sy-14],[a1+k*x,sy+14]]);g.push([[a1,sy],[a1+k*92,sy]]);clipIn(s,[serp(g.map(function(st){return rot(st,sx,sy,ang);}))],pw);clipIn(s,[serp(hatch(pw,3.4,ang*180/PI+60))],pw);});
  var er=RR(R,420,470),ecy=196+er-RR(R,52,62),ecx=RR(R,120,180);var limb=arc(ecx,ecy,er,er,PI*1.18,PI*1.82);s.push(limb);
  var earth=limb.concat([[296,196],[4,196]]);var cl=[];for(var c=0;c<RI(R,6,8);c++){var cx=RR(R,20,280),cy=interpY(limb,cx)+RR(R,10,30);cl.push(scallop(cx,cy,RR(R,14,26),RR(R,4,7),RI(R,4,6),0.2));}
  var land=blob([[ecx-90,226],[ecx-70,170],[ecx-30,158],[ecx+10,168],[ecx+30,190],[ecx+60,200],[ecx+40,230]],5);cl.forEach(function(P){behind(s,[P],sol);sol.push(P.slice(0,-1));});
  clipIn(s,[serp(hatch(land,2.4,30))],earth,cl);clipIn(s,[waterS(R,4,296,140,196,5,0.8)],earth,cl.concat([land]));behind(s,[land.concat([land[0]])],sol);sol.push(earth);
  var glow=arc(ecx,ecy,er+5,er+5,PI*1.2,PI*1.8);behind(s,[glow],sol);
  var sp=[];for(var y=8;y<150;y+=RR(R,6,7.5)){sp.push([[4,y],[296,y]]);}behind(s,[serp(sp)],sol.concat([arc(ecx,ecy,er+5,er+5,PI,TAU).concat([[296,196],[4,196]])]));
  return s;});

S('Pedal boats on a lake',['Paddling in Circles','Summer Rental, Hourly','Swan and Sister','Lake Afternoon','Feet Doing the Work'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),wy=RR(R,108,116);
  function boat(cx,cy,sc,dir,swan){var Q=Qf(cx,cy,sc,dir);
    if(swan){var nk=tube(curve(Q([[20,-10],[30,-24],[26,-44],[34,-52],[42,-48]]),6),function(u){return 4-u*1.6;});var hd=Q(EP(38,-50,6,4.5));LY(s,sol,hd,0);s.push(Q([[43,-50],[50,-47],[43,-46]]));LY(s,sol,nk.P,0);}
    var cn=Q([[-22,-44],[16,-44],[20,-38],[-26,-38]]);LY(s,sol,cn,2,0);s.push(Q([[-20,-38],[-20,-14]]));s.push(Q([[14,-38],[14,-14]]));
    var st=Q([[-12,-26],[4,-26],[4,-14],[-12,-14]]);LY(s,sol,st,1.4,90);
    var wh=Q([[-32,-4]].concat(arc(-20,-4,12,14,PI,TAU).slice(1)).concat([[-8,-4]]));LY(s,sol,wh,0);clipIn(s,[Q(zz(-32,-8,-18,-4,3))],wh);
    var hull=Q(blob([[-40,0],[-42,-12],[-30,-16],[20,-16],[32,-12],[30,0],[0,4]],4));LY(s,sol,hull,0);clipIn(s,[Q(rows(-44,34,-8,4,2.6))],hull);
    s.push(Q(wave(-48,40,4,1.2,10)));}
  var c1=RR(R,90,120),c2=c1+RR(R,100,130);boat(c1,wy+52,RR(R,1.1,1.2),d,true);boat(c2,wy+30,RR(R,0.8,0.9),-d,R()<0.4);
  var dkx=d>0?220:4,dk=[[dkx,wy+8],[dkx+76,wy+8]];var dP=RP(dkx,wy+4,dkx+76,wy+10);LY(s,sol,dP,0);s.push(zz(dkx+2,dkx+74,wy+4,wy+10,6));for(var x=dkx+6;x<dkx+76;x+=22){var p=RP(x-2,wy+10,x+2,wy+26);LY(s,sol,p,1,90);}
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,6,7),1));
  var tr=[];for(var i=0;i<RI(R,5,7);i++){var tx=RR(R,10,290);treeR(tr,R,tx,wy-1,RR(R,9,14),2.6);}A(bg,tr);hills(bg,R,wy-2,RR(R,22,34),4.5);
  return fin2(s,R,bg,sol,wy-1);});

S('Chair swing ride',['Flying Chairs','Fairground Orbit','Feet Off the Ground','Round Above the Crowd','Wave Swinger at Dusk'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),cx=RR(R,138,162),cy=RR(R,52,58),ph=R()*TAU;
  var tip=[cx,cy-42];s.push([[cx,cy-42],[cx,cy-50]]);var fl=[[cx,cy-50],[cx+10,cy-47],[cx,cy-44]];s.push(fl);
  var can=[[cx-62,cy]].concat([[cx,cy-42]]).concat([[cx+62,cy]]);var sc=scallop(cx,cy,62,7,16,0.12);
  var chairs=[];for(var i=0;i<10;i++){var a=ph+i*TAU/10,ca=Math.cos(a),sa=Math.sin(a),x0=cx+56*ca,y0=cy+4+6*sa,x1=cx+110*ca,y1=cy+66+16*sa;chairs.push({a:a,sa:sa,x0:x0,y0:y0,x1:x1,y1:y1});}
  chairs.sort(function(p,q){return q.sa-p.sa;});
  chairs.forEach(function(c){if(c.sa<0)return;var ch=[[c.x1-6,c.y1],[c.x1-6,c.y1+8],[c.x1+6,c.y1+8],[c.x1+6,c.y1],[c.x1+6,c.y1-6]];LY(s,sol,ch,1.4,0);var ft=[[c.x1-2,c.y1+8],[c.x1-1,c.y1+16],[c.x1+3,c.y1+16]];s.push(ft);s.push([[c.x0-2,c.y0],[c.x1-5,c.y1]]);s.push([[c.x0+2,c.y0],[c.x1+5,c.y1-2]]);});
  var tw=[[cx-9,cy+8],[cx+9,cy+8],[cx+13,gy-30],[cx-13,gy-30]];
  var crown=RP(cx-56,cy,cx+56,cy+10);LY(s,sol,crown,1.6,0);var top=poly([[cx-62,cy],[cx,cy-42],[cx+62,cy]]).slice(0,-1);s.push(sc);for(var k=-4;k<=4;k++)s.push([[cx,cy-42],[cx+k*15,cy]]);LY(s,sol,top,0);
  LY(s,sol,tw,0);clipIn(s,[serp(hatch(tw,2.4,90))],RP(cx,cy,cx+20,gy));for(var y=cy+20;y<gy-34;y+=20)s.push([[cx-11,y],[cx+11,y]]);
  chairs.forEach(function(c){if(c.sa>=0)return;var ch=[[c.x1-5,c.y1],[c.x1-5,c.y1+7],[c.x1+5,c.y1+7],[c.x1+5,c.y1]];LY(s,sol,ch,0);behind(s,[[[c.x0,c.y0],[c.x1,c.y1]]],sol);});
  var base=[[cx-40,gy],[cx-30,gy-30],[cx+30,gy-30],[cx+40,gy]];LY(s,sol,base,0);s.push(zz(cx-36,cx+36,gy-28,gy-2,6));
  var fn=[];for(var x=8;x<292;x+=10)fn.push([x,gy-8],[x,gy-14],[x+10,gy-14],[x+10,gy-8]);bg.push([[4,gy-8]].concat(fn));bg.push([[4,gy-11],[296,gy-11]]);
  return plain2(s,R,bg,sol,gy,0,true);});

S('Laundromat',['Spin Cycle Sunday','Quarters and Patience','Warm Socks Waiting','Fluff and Fold','Ten Minutes Left'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),d=sgn(R),n=RI(R,4,5),W=40,x0=150-n*W/2;
  var bs=x0+RR(R,10,40)*(d>0?1:0)+(d<0?(n-2)*W:0),bk=[[bs-18,fy],[bs-22,fy-26],[bs+22,fy-26],[bs+18,fy]];var cl=scallop(bs,fy-28,20,6,6,0.25);cl.pop();cl=cl.filter(function(p){return p[1]<=fy-26;});LY(s,sol,cl,0);LY(s,sol,bk,0);clipIn(s,[zz(bs-24,bs+24,fy-26,fy,4)],bk);
  var ch=150+d*RR(R,96,110),chP=[[ch-12,fy],[ch-12,fy-24],[ch+12,fy-24],[ch+12,fy]];var seat=RP(ch-14,fy-26,ch+14,fy-22);LY(s,sol,seat,1.2,0);var back=RP(ch+d*10,fy-50,ch+d*14,fy-26);LY(s,sol,back,0);s.push([[ch-12,fy-22],[ch-12,fy]]);s.push([[ch+12,fy-22],[ch+12,fy]]);
  for(var i=0;i<n;i++){var x=x0+i*W,top=fy-44;var dr=EP(x+W/2,top+24,12,12);var cl2=spiral(x+W/2,top+24,1,10,RR(R,1.6,2.4),R()*6);s.push(cl2);LY(s,sol,dr,0);s.push(circle(x+W/2,top+24,15));var panel=RP(x+4,top+3,x+W-4,top+8);LY(s,sol,panel,0);s.push(EP(x+W-9,top+5.5,1.6,1.6));
    var wm=RP(x+1,top,x+W-1,fy-2);LY(s,sol,wm,0);var ty2=top-6,dry=RP(x+1,ty2-46,x+W-1,ty2);var dd=EP(x+W/2,ty2-22,13,13);var cl3=[];for(var k=0;k<3;k++)cl3.push(curve([[x+W/2-9,ty2-28+k*6],[x+W/2,ty2-24+k*6],[x+W/2+9,ty2-28+k*6]],4));cl3.forEach(function(c){behind(s,[c],sol);});LY(s,sol,dd,0);LY(s,sol,EP(x+W/2,ty2-22,16,16),2.8,40);LY(s,sol,dry,0);var lbl=RP(x+6,ty2-44,x+W-6,ty2-40);LY(s,sol,lbl,1.2,0);
    var gap=RP(x+1,ty2,x+W-1,top);LY(s,sol,gap,1.6,0);}
  var sg=RP(x0+10,10,x0+n*W-10,24);LY(s,sol,sg,0);s.push(zz(x0+16,x0+n*W-16,13,21,5));
  return room(s,R,fy,sol,'tiles');});

S('Old country gas station',['Fill It Up','Last Pumps for Forty Miles','Route Through Nowhere','Ding of the Bell Hose','Closed on Sundays'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,170,176),bx=150-d*RR(R,30,46);
  [-1,1].forEach(function(k,i){var px=150+d*RR(R,30,40)+k*24,glb=EP(px,gy-84,9,9);LY(s,sol,glb,0);s.push(EP(px,gy-84,5,5).concat([[px+5,gy-84]]));var nk=RP(px-3,gy-75,px+3,gy-70);LY(s,sol,nk,0);
    var bd=rrect(px-12,gy-70,px+12,gy-2,4);var win=RP(px-7,gy-62,px+7,gy-48);LY(s,sol,win,0);s.push([[px,gy-62],[px,gy-55]]);s.push(arc(px,gy-55,5,3,PI,TAU));var hs=curve([[px+k*12,gy-40],[px+k*22,gy-30],[px+k*20,gy-6],[px+k*16,gy-4]],5);s.push(hs);LY(s,sol,bd,0);H(s,RP(px-12,gy-40,px+12,gy-2),2.4,90);});
  var isl=RP(150+d*35-44,gy-2,150+d*35+44,gy+3);LY(s,sol,isl,1.2,0);
  var cp=[[bx-70,gy-104],[bx+150,gy-104],[bx+150,gy-96],[bx-70,gy-96]];if(d<0)cp=[[bx-150,gy-104],[bx+70,gy-104],[bx+70,gy-96],[bx-150,gy-96]];LY(s,sol,cp,0);s.push(zz(cp[0][0]+2,cp[1][0]-2,gy-104,gy-96,6));
  [cp[0][0]+6,cp[1][0]-6].forEach(function(x){var P=RP(x-2,gy-96,x+2,gy);LY(s,sol,P,0);});
  var sh=RP(bx-58,gy-84,bx+40,gy);if(d<0)sh=RP(bx-40,gy-84,bx+58,gy);var dr=RP(bx-10,gy-60,bx+10,gy);LY(s,sol,dr,0);s.push(RP(bx-6,gy-56,bx+6,gy-34));var wn=RP(sh[0][0]+8,gy-60,sh[0][0]+34,gy-30);if(d<0)wn=RP(sh[1][0]-34,gy-60,sh[1][0]-8,gy-30);LY(s,sol,wn,0);s.push([[wn[0][0],gy-45],[wn[1][0],gy-45]]);s.push([[(wn[0][0]+wn[1][0])/2,gy-60],[(wn[0][0]+wn[1][0])/2,gy-30]]);
  LY(s,sol,sh,0);clipIn(s,[serp(planks(sh[0][0],gy-84,sh[1][0],gy,5,false))],sh,sol.slice(0,-1));
  var cn=[];for(var r=0;r<3;r++)for(var c=0;c<3-r;c++){var x=(d>0?sh[1][0]+12:sh[0][0]-40)+c*10+r*5,P=RP(x,gy-(r+1)*9,x+8,gy-r*9);cn.push(P);}cn.forEach(function(P){LY(s,sol,P,1.6,90);});
  var px2=d>0?sh[0][0]-26:sh[1][0]+26;var sgn2=EP(px2,gy-120,16,16);LY(s,sol,sgn2,0);s.push(circle(px2,gy-120,12));s.push(RP(px2-8,gy-124,px2+8,gy-116));var pole=RP(px2-2,gy-104,px2+2,gy);LY(s,sol,pole,1.2,90);
  road(bg,R,gy+3);plain2(s,R,bg,sol,gy+2,RR(R,14,22),true);return s;});

S('Flower shop front',['Buckets on the Pavement','Stems by the Bunch','Saturday Blooms','Florist, Early Start','Window Full of Spring'],function(R){
  var s=[],sol=[],fy=RR(R,180,186),d=sgn(R),x0=RR(R,40,54),x1=300-x0,top=RR(R,26,34),ay=top+36;
  var tiers=[[fy-2,0],[fy-26,1],[fy-50,2]];var stx=150+d*RR(R,30,46);
  tiers.forEach(function(t){var n=4-t[1],w=n*20;for(var i=0;i<n;i++){var bx=stx-w/2+10+i*20,b=t[0];var bk=[[bx-8,b],[bx-9,b-14],[bx+9,b-14],[bx+8,b]];var fl=scallop(bx,b-22,10,9,RI(R,6,9),0.2);fl.pop();var lev=fl.filter(function(p){return p[1]<=b-14;});LY(s,sol,lev,R()<0.5?1.6:0,R()*180);for(var k=0;k<3;k++)s.push(circle(bx-5+k*5,b-24+(k%2)*4,1.6));LY(s,sol,bk,0);s.push([[bx-9,b-10],[bx+9,b-10]]);}
    var sh=RP(stx-w/2-4,t[0],stx+w/2+4,t[0]+4);LY(s,sol,sh,1,0);});
  [stx-44,stx+44].forEach(function(x){s.push([[x,fy-46],[x,fy]]);});
  var hb=[x0+20,x1-20];hb.forEach(function(x){s.push([[x,ay+6],[x,ay+18]]);var bsk=[[x-12,ay+18]].concat(arc(x,ay+18,12,10,0,PI)).concat([[x-12,ay+18]]);var tr=scallop(x,ay+16,15,6,7,0.2);s.push(tr);LY(s,sol,bsk,1.6,30);for(var k=0;k<3;k++)s.push(curve([[x-8+k*8,ay+28],[x-10+k*8,ay+38],[x-6+k*8,ay+44]],3));});
  var aw=[[x0,ay]];for(var x=x0;x<x1;x+=14)A(aw,arc(x+7,ay,7,5,PI,0).reverse());var awP=[[x0-4,ay],[x0+10,top+14],[x1-10,top+14],[x1+4,ay]];s.push(aw);LY(s,sol,awP,0);var str=[];for(var x2=x0;x2<x1;x2+=14)str.push([[x2+3,top+14],[x2,ay]]);clipIn(s,[serp(str.filter(function(_,i){return i%2===0;}).map(function(st){return st;}))].concat(str.filter(function(_,i){return i%2===0;}).map(function(st){return hatch([st[0],[st[0][0]+14,st[0][1]],[st[1][0]+14,st[1][1]],st[1]],1.6,0)[0]||st;})),awP);
  var sg=RP(x0,top,x1,top+14);LY(s,sol,sg,0);s.push(rows(x0+20,x1-20,top+4,top+10,3));
  var dx=d>0?x0+14:x1-46,door=RP(dx,ay+8,dx+32,fy);LY(s,sol,door,0);s.push(RP(dx+5,ay+14,dx+27,fy-30));s.push(EP(dx+(d>0?26:6),fy-36,1.6,1.6));
  var win=d>0?RP(dx+44,ay+8,x1-8,fy-30):RP(x0+8,ay+8,dx-12,fy-30);LY(s,sol,win,0);clipIn(s,[serp(hatch(win,7,60))],win,sol.slice(0,-1));var sill=d>0?RP(dx+40,fy-30,x1-4,fy-24):RP(x0+4,fy-30,dx-8,fy-24);LY(s,sol,sill,1.2,0);
  var front=RP(x0,top,x1,fy);sol.push(front);
  var w=[];A(w,[brickS(4,4,296,fy,RR(R,16,20),RR(R,8,9))]);behind(s,w,sol);var pv=[];floorS(pv,R,fy,RI(R,10,14));behind(s,pv,sol);
  return s;});

S('Weir on a river',['Water Over the Sill','Millrace Roar','Where the River Steps Down','Foam and Stone','The Old Mill Weir'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),wy=RR(R,104,110),fy=wy+RR(R,28,34);
  var foam=[];for(var x=4;x<296;x+=RR(R,10,16))foam.push(scallop(x+6,fy+4,8,3.4,4,0.3));
  var mx=d>0?RR(R,200,220):RR(R,30,50),mw=64,mill=RP(mx,wy-60,mx+mw,wy+4);var roof=[[mx-6,wy-60],[mx+mw/2,wy-86],[mx+mw+6,wy-60]];LY(s,sol,roof,2.6,d*20);
  var mwin=[];for(var r=0;r<2;r++)for(var c=0;c<3;c++){var W2=RP(mx+8+c*18,wy-50+r*24,mx+18+c*18,wy-36+r*24);mwin.push(W2);}mwin.forEach(function(P){LY(s,sol,P,1.4,90);});
  var whx=d>0?mx-14:mx+mw+14;var wh=EP(whx,wy-6,22,22);var sp=[];for(var k=0;k<8;k++){var a=k*PI/4;sp.push([[whx,wy-6],[whx+22*Math.cos(a),wy-6+22*Math.sin(a)]]);}A(s,sp);s.push(circle(whx,wy-6,16));LY(s,sol,wh,0);
  LY(s,sol,mill,0);clipIn(s,[brickS(mx,wy-60,mx+mw,wy+4,12,7)],mill,sol.slice(0,-1));
  foam.forEach(function(P){LY(s,sol,P.slice(0,-1),0);});
  var curtain=[];for(var x2=4;x2<=296;x2+=3.2)curtain.push([x2,wy+2],[x2+RR(R,-1,1),fy]);var cur=[];for(var j=0;j+1<curtain.length;j+=2){if((j/2)%2)cur.push(curtain[j+1],curtain[j]);else cur.push(curtain[j],curtain[j+1]);}
  var sill=RP(4,wy-2,296,wy+2);LY(s,sol,sill,0);behind(s,[cur],sol);
  var low=waterS(R,4,296,fy+10,195,RR(R,5.5,6.5),1.4);behind(s,[low],sol);
  bg.push([[4,wy-2],[296,wy-2]]);bg.push(waterS(R,4,296,wy-26,wy-6,4.5,0.8));bg.push([[4,wy-30],[296,wy-30]]);
  var tr=[];for(var i=0;i<RI(R,4,6);i++)treeR(tr,R,RR(R,10,290),wy-30,RR(R,10,15),2.6);A(bg,tr);
  return fin2(s,R,bg,sol,wy-31);});

S('Minaret',['Call at First Light','Balcony of the Muezzin','Tall Over the Rooftops','Tiles and Sandstone','Above the Old Quarter'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,174,180),mx=150+d*RR(R,28,44),w=RR(R,11,13);
  var fin=[[mx,10],[mx,22]];s.push(fin);s.push(circle(mx,16,3));var cone=[[mx-w,58],[mx,24],[mx+w,58]];LY(s,sol,cone,2.4,d*70);
  var gal2=RP(mx-w-6,62,mx+w+6,66);LY(s,sol,gal2,1.2,0);var arch2=[];for(var k=0;k<3;k++){var ax=mx-w+3+k*(2*w-6)/2;arch2.push(archP(ax,78,2.6,4));}arch2.forEach(function(P){LY(s,sol,P,1,90);});var lan=RP(mx-w,58,mx+w,82);LY(s,sol,lan,0);
  var bal=RP(mx-w-8,82,mx+w+8,88);LY(s,sol,bal,0);s.push(zz(mx-w-7,mx+w+7,82,88,3));var cbl=[[mx-w-8,88],[mx-w,96],[mx+w,96],[mx+w+8,88]];LY(s,sol,cbl,1.4,0);
  var bal2=RP(mx-w-6,128,mx+w+6,133);LY(s,sol,bal2,0);s.push(zz(mx-w-5,mx+w+5,128,133,3));var cb2=[[mx-w-6,133],[mx-w,139],[mx+w,139],[mx+w+6,133]];LY(s,sol,cb2,1.4,0);
  var sh=RP(mx-w,96,mx+w,gy);LY(s,sol,sh,0);clipIn(s,[serp(hatch(RP(mx-w,96,mx+w,gy),2.4,90).length?[[mx+d*w*0.3,96],[mx+d*w*0.3,gy]]:[]),brickS(mx-w,140,mx+w,gy,8,6)],sh,sol.slice(0,-1));clipIn(s,[serp(hatch(RP(mx+d*w*0.3,96,mx+d*w,gy),2.2,90))],sh,sol.slice(0,-1));
  var wn=archP(mx,118,3.4,8);LY(s,sol,wn,1,90);
  var dx=mx-d*RR(R,82,96),dr=RR(R,40,46),db=gy-56;var dome=arc(dx,db,dr,dr*1.05,PI,TAU);var dm=[[dx-dr,db]].concat(dome.slice(1));s.push([[dx,db-dr*1.05],[dx,db-dr*1.05-12]]);s.push(circle(dx,db-dr*1.05-14,2.4));LY(s,sol,dm,0);clipIn(s,[serp(hatch(dm,2.6,d*-60))],RP(dx+d*10,db-60,dx+d*60,db));
  var drum=RP(dx-dr-4,db,dx+dr+4,db+8);LY(s,sol,drum,1.2,0);var hall=RP(dx-dr-26,db+8,dx+dr+26,gy);var arcs=[];for(var k2=0;k2<5;k2++){var ax2=dx-dr-14+k2*(2*dr+28)/4;arcs.push(archP(ax2,gy,7,26));}arcs.forEach(function(P){LY(s,sol,P,2,90);});LY(s,sol,hall,0);s.push(merlons(dx-dr-26,dx+dr+26,db+8,4,6));
  var px=d>0?RR(R,250,270):RR(R,30,50),pT=[];var trunk=tube(curve([[px,gy],[px+3,gy-40],[px-2,gy-80]],5),function(u){return 3-u;});LY(s,sol,trunk.P,1.6,0);for(var f=0;f<7;f++){var a=-PI/2+(f-3)*0.5;s.push(curve([[px-2,gy-80],[px-2+16*Math.cos(a),gy-80+12*Math.sin(a)-6],[px-2+30*Math.cos(a),gy-80+22*Math.sin(a)+6]],4));}
  sandFlat(bg,R,gy);var roofs=[];for(var x=6;x<294;x+=RR(R,24,34)){var h=RR(R,20,36);roofs.push([[x,gy],[x,gy-h],[x+RR(R,18,28),gy-h],[x+RR(R,18,28),gy]]);}A(bg,roofs);
  return fin2(s,R,bg,sol,gy-1);});

S('Hilltop fort',['Walls Above the Valley','Four Towers, One Gate','Held for Centuries','The Long Climb Up','Watch From the Ramparts'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,135,165),wb=RR(R,96,104),W=RR(R,86,96);
  var fl=[[cx-W+8,wb-74],[cx-W+8,wb-90],[cx-W+24,wb-86],[cx-W+8,wb-82]];s.push(fl.map(function(p){return [d>0?p[0]:2*cx-p[0],p[1]];}));
  var tws=[[cx-W,wb-60,14],[cx+W,wb-52,13],[cx-W*0.35,wb-40,10],[cx+W*0.35,wb-40,10]];
  [tws[2],tws[3]].forEach(function(t){var P=RP(t[0]-t[2],t[1],t[0]+t[2],wb);LY(s,sol,P,0);s.push(merlons(t[0]-t[2],t[0]+t[2],t[1],4,t[2]/2.5));H(s,RP(t[0]+t[2]*0.3,t[1],t[0]+t[2],wb),2.2,90);});
  var gate=archP(cx,wb,9,12);LY(s,sol,gate,0);clipIn(s,[zz(cx-9,cx+9,wb-22,wb,3),rows(cx-9,cx+9,wb-20,wb,4)],gate);
  [tws[0],tws[1]].forEach(function(t){var P=RP(t[0]-t[2],t[1],t[0]+t[2],wb+6);LY(s,sol,P,0);s.push(merlons(t[0]-t[2]-2,t[0]+t[2]+2,t[1],5,t[2]/2.2));s.push(archP(t[0],t[1]+20,2,5));clipIn(s,[brickS(t[0]-t[2],t[1]+4,t[0]+t[2],wb+6,12,8)],P,sol.slice(0,-1));});
  var wall=RP(cx-W,wb-26,cx+W,wb+2);LY(s,sol,wall,0);s.push(merlons(cx-W,cx+W,wb-26,4,7));clipIn(s,[brickS(cx-W,wb-22,cx+W,wb+2,20,8)],wall,sol.slice(0,-1));
  var hill=[[4,196],[4,wb+40],[cx-W-40,wb+14],[cx-W,wb+2],[cx+W,wb+4],[cx+W+40,wb+18],[296,wb+46],[296,196]];var hb=blob(hill.slice(1,-1),5);var hillP=[[4,196]].concat(hb.filter(function(p){return p[0]>=4&&p[0]<=296;})).concat([[296,196]]);
  var path=[];var px=cx,py=wb+2;for(var k=0;k<4;k++){var nx=cx+(k%2?-1:1)*RR(R,40,70),ny=py+RR(R,18,24);path.push(curve([[px,py],[(px+nx)/2,py+4],[nx,ny]],5));px=nx;py=ny;}path.push([[px,py],[px+d*20,196]]);
  path.forEach(function(st){s.push(st);});
  var bs=[];for(var b=0;b<RI(R,3,5);b++)bush(bs,[],R,RR(R,20,280),RR(R,wb+50,186),RR(R,8,12),RR(R,8,12),2.4);behind(s,bs,sol);
  LY(s,sol,hillP.slice(0,-1),0);clipIn(s,[serp(hatch(hillP,4.6,d*25))],hillP,sol.slice(0,-1));
  hills(bg,R,wb+40,RR(R,30,44),0);
  return fin2(s,R,bg,sol,wb+20);});

S('Electricity pylon in a field',['Humming Overhead','Lines to the Horizon','Steel Giant in Barley','Current Across the County','Birds on the Wire'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,170,176),px=RR(R,130,170),top=RR(R,16,22),bw=RR(R,26,30);
  var arms=[[top+24,40],[top+52,52],[top+80,46]];var tw=0.3;
  var tipY=top;s.push([[px-3,tipY],[px,tipY-8],[px+3,tipY]]);
  var segY=[top,top+24,top+52,top+80,gy];var wAt=function(y){return 4+(y-top)/(gy-top)*bw;};
  for(var i=0;i<4;i++){var y0=segY[i],y1=segY[i+1];lattice([px-wAt(y0),y0],[px-wAt(y1),y1],[px+wAt(y0),y0],[px+wAt(y1),y1],i<3?3:8).forEach(function(st){s.push(st);});}
  var wires=[];arms.forEach(function(a,i){var y=a[0],L=a[1];s.push([[px-L,y],[px+L,y],[px+L-6,y-6],[px-L+6,y-6],[px-L,y]]);[-1,1].forEach(function(k){var ix=px+k*(L-4);var ins=[[ix,y],[ix,y+5],[ix-2,y+5],[ix+2,y+5],[ix,y+5],[ix,y+10]];s.push(ins);var far=k*d>0?[296,y+RR(R,30,40)]:[4,y+RR(R,24,36)];var mid=[(ix+far[0])/2,(y+10+far[1])/2+RR(R,8,14)];var wr=quad([ix,y+10],mid,far,24);s.push(wr);wires.push(wr);});});
  var w0=wires[RI(R,0,wires.length-1)];for(var b=0;b<RI(R,2,4);b++){var p=w0[RI(R,6,18)];perched(s,p[0],p[1],RR(R,2.6,3.2),R()<0.5?1:-1);}
  var p2x=d>0?RR(R,30,60):RR(R,240,270),p2=0.42,ptop=gy-70;s.push([[p2x-10,gy-8],[p2x-2,ptop],[p2x+2,ptop],[p2x+10,gy-8]]);s.push(zz(p2x-8,p2x+8,ptop+4,gy-10,4));s.push([[p2x-16,ptop+8],[p2x+16,ptop+8]]);s.push([[p2x-12,ptop+20],[p2x+12,ptop+20]]);
  var rows2=[];var vx=RR(R,100,200),vy=gy-RR(R,60,90);for(var k=-24;k<=24;k++){var bx=150+k*12;rows2.push([[vx+(bx-vx)*((gy+4-vy)/(196-vy)),gy+4],[bx,196]]);}behind(s,[serp(rows2)],sol);
  bg.push([[4,gy+4],[296,gy+4]]);bg.push(grass(4,296,gy+4,RR(R,6,9),3,R));for(var hb=0;hb<RI(R,3,4);hb++){var hx=RR(R,20,280),hy=RR(R,gy+16,188);if(Math.abs(hx-px)<40)hx+=80;var bale=EP(hx,hy,9,7);bg.push(bale.concat([bale[0]]));A(bg,[spiral(hx,hy,1,6,2)]);}for(var b2=0;b2<RI(R,5,7);b2++)bush(s,sol,R,RR(R,8,292),gy+4,RR(R,10,16),RR(R,8,12),2.2);hills(bg,R,gy,RR(R,16,26),4.5);
  return fin2(s,R,bg,sol,gy-2);});

S('Solar farm',['Rows Facing South','Harvesting Noon','Glass in the Meadow','Quiet Power','Sheep Between the Panels'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),hz=RR(R,96,104),vx=RR(R,120,180),vy=hz-RR(R,40,60);
  function px(x,y){return vx+(x-vx)*(y-vy)/(196-vy);}
  var rowsD=[[190,36],[150,22],[126,13]];
  if(R()<0.8){var sx=RR(R,70,230),sy=RR(R,172,178);var sh=blob([[sx-12,sy],[sx-14,sy-10],[sx-4,sy-15],[sx+10,sy-14],[sx+14,sy-6],[sx+10,sy]],4);var hd=EP(sx+d*17,sy-12,4,3.4);LY(s,sol,hd,1,0);s.push(scallop(sx,sy-8,10,5,6,0.2));LY(s,sol,sh,0);[-8,-3,4,9].forEach(function(o){s.push([[sx+o,sy],[sx+o,sy+6]]);});}
  rowsD.forEach(function(r,i){var yb=r[0]-r[1]*0.35,yt=r[0]-r[1],x0=4,x1=296,P=[[x0,yb],[x1,yb],[x1,yt],[x0,yt]];
    var legs=[];for(var x=20;x<296;x+=40-i*10)legs.push([[x,yb],[x,r[0]]]);behind(s,legs,sol);
    var cells=[];var n=Math.round(14+i*8);for(var k=0;k<=n;k++){var xb=4+k*292/n;cells.push([[xb,yb],[xb+(xb-vx)*0.06,yt]]);}
    LY(s,sol,P,0);clipIn(s,[serp(cells),serp(hatch(P,i===0?3:2.4,0))],P,sol.slice(0,-1));s.push([[4,(yb+yt)/2],[296,(yb+yt)/2]]);});
  bg.push([[4,hz],[296,hz]]);bg.push(grass(4,296,hz,3,4,R));for(var y=hz+8;y<196;y+=RR(R,8,11))bg.push(wave(4,296,y,0.8,40,R()*6));sunH(bg,d>0?RR(R,220,260):RR(R,40,80),hz-2,12);hills(bg,R,hz,RR(R,14,22),4.5);
  return fin2(s,R,bg,sol,hz-1);});

S('Cinema ticket booth',['Two for the Late Show','Velvet Rope Evening','Box Office Glow','Admit One','Matinee Queue'],function(R){
  var s=[],sol=[],fy=RR(R,178,184),cx=RR(R,138,162),d=sgn(R);
  [-1,1].forEach(function(k){var sx=cx+k*RR(R,60,70),post=RP(sx-2,fy-40,sx+2,fy-4);var kn=EP(sx,fy-42,3.4,3.4);LY(s,sol,kn,1,0);LY(s,sol,post,1,90);var bs=EP(sx,fy-2,8,2.4);LY(s,sol,bs,0);var rp=quad([sx-k*2,fy-38],[sx-k*24,fy-24],[sx-k*48,fy-38],12);s.push(tube(rp,function(){return 1.6;}).P.concat([rp[0]]));});
  var kn2=RP(cx-36,fy-96,cx+36,fy);var win=[[cx-24,fy-50],[cx-24,fy-78]].concat(arc(cx,fy-78,24,12,PI,TAU).slice(1)).concat([[cx+24,fy-50]]);var slot=RP(cx-10,fy-52,cx+10,fy-48);LY(s,sol,slot,1,0);
  s.push([[cx-d*16,fy-84],[cx-d*8,fy-66]]);s.push([[cx-d*10,fy-88],[cx-d*4,fy-78]]);LY(s,sol,win,0);var ctr=RP(cx-30,fy-50,cx+30,fy-44);LY(s,sol,ctr,1.3,0);
  var dome=[[cx-36,fy-96]].concat(arc(cx,fy-96,36,22,PI,TAU).slice(1)).concat([[cx+36,fy-96]]);LY(s,sol,dome,0);clipIn(s,[serp(hatch(dome,4,90))],dome);s.push([[cx,fy-118],[cx,fy-126]]);s.push(circle(cx,fy-128,2.4));
  LY(s,sol,kn2,0);clipIn(s,[zz(cx-36,cx+36,fy-38,fy-4,4)],kn2,sol.slice(0,-1));s.push([[cx-36,fy-40],[cx+36,fy-40]]);
  [-1,1].forEach(function(k){var px=cx+k*RR(R,96,108),fr=RP(px-24,fy-118,px+24,fy-46);var inner=RP(px-18,fy-112,px+18,fy-52);LY(s,sol,fr,0);s.push(poly(inner));var t=R();if(t<0.5){s.push(circle(px,fy-94,10));s.push([[px-14,fy-70],[px+14,fy-70]]);s.push([[px-10,fy-64],[px+10,fy-64]]);}else{s.push([[px-16,fy-60],[px-4,fy-96],[px+6,fy-76],[px+16,fy-102]]);s.push([[px-12,fy-58],[px+12,fy-58]]);}H(s,RP(px-24,fy-46,px+24,fy-42),1.4,0);});
  var mq=RP(16,10,284,34);LY(s,sol,mq,0);s.push(rows(40,260,16,28,4));var bulbs=[];for(var x=20;x<=280;x+=10){bulbs.push([x,34],[x,37],[x+5,37],[x+5,34]);}s.push([[16,34]].concat(bulbs));
  return room(s,R,fy,sol,'stripes');});

S('Ski lodge in the pines',['Après-Ski Smoke','A-Frame Under Snow','Boots by the Door','Last Run Done','Woodsmoke and Powder'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,158,166),cx=RR(R,135,160),W=RR(R,64,72),ap=gy-RR(R,104,112);
  var ch=cx+d*W*0.4,smk=curve([[ch,ap+18],[ch+d*6,ap],[ch-d*4,ap-14],[ch+d*10,ap-28]],5);s.push(smk);var chm=RP(ch-6,ap+18,ch+6,ap+44);LY(s,sol,chm,0);clipIn(s,[brickS(ch-6,ap+18,ch+6,ap+44,6,4)],chm);
  var sk=cx-d*(W+RR(R,14,22));[0,6].forEach(function(o){var P=rot(RP(sk+o-1.6,gy-60,sk+o+1.6,gy+2),sk+o,gy,-d*0.12);LY(s,sol,P,0);});var pl=rot([[sk+14,gy-52],[sk+14,gy+2]],sk+14,gy,-d*0.1);s.push(pl);
  var bal=RP(cx-W*0.55,gy-48,cx+W*0.55,gy-44);LY(s,sol,bal,0);s.push(zz(cx-W*0.55,cx+W*0.55,gy-44,gy-32,4));s.push([[cx-W*0.55,gy-32],[cx+W*0.55,gy-32]]);
  var win=[[cx-W*0.5,gy-32],[cx,ap+26],[cx+W*0.5,gy-32]];var g=[];for(var x=cx-W*0.5;x<=cx+W*0.5;x+=W*0.125)g.push([[x,gy-32],[x,ap+26+Math.abs(x-cx)*((gy-32-ap-26)/(W*0.5))]]);LY(s,sol,poly(win).slice(0,-1),0);clipIn(s,[serp(g),serp(hatch(win,12,0))],win);
  var dr=RP(cx-8,gy-30,cx+8,gy);LY(s,sol,dr,1.6,90);
  var snow=[[cx-W-6,gy-24]].concat(scallop(cx,ap+2,8,4,4,0.2).slice(0,6)).concat([]);var roofL=[[cx-W-8,gy-18],[cx,ap-4],[cx+W+8,gy-18],[cx+W,gy-12],[cx,ap+12],[cx-W,gy-12]];
  var sn=blob([[cx-W-10,gy-18],[cx-W*0.5,(gy+ap)/2-14],[cx,ap-10],[cx+W*0.5,(gy+ap)/2-14],[cx+W+10,gy-18],[cx+W+6,gy-14],[cx,ap-2],[cx-W-6,gy-14]],4);LY(s,sol,sn,0);
  LY(s,sol,roofL,0);clipIn(s,[serp(hatch(roofL,2.4,d*60))],roofL,sol.slice(0,-1));
  var walls=[[cx-W,gy],[cx-W,gy-12],[cx,ap+12],[cx+W,gy-12],[cx+W,gy]];LY(s,sol,walls,0);clipIn(s,[serp(planks(cx-W,ap,cx+W,gy,7,true))],walls,sol.slice(0,-1));
  var tr=[];A(bg,tr);
  peaks(bg,R,gy-30,RR(R,50,70),RI(R,2,3),0);
  return snowBG(s,R,bg,sol,gy);});

S('Billiard table',['Break Shot','Chalk on the Cue','Felt Under the Lamp','Eight Ball, Corner Pocket','Smoke and Green Baize'],function(R){
  var s=[],sol=[],fy=RR(R,178,184),cx=RR(R,140,160),d=sgn(R),ty=fy-RR(R,56,62),tw=RR(R,108,116),bw=RR(R,124,132),tf=ty-RR(R,34,40);
  var ly=RR(R,26,32);var shade=[[cx-60,ly+14],[cx-50,ly],[cx+50,ly],[cx+60,ly+14]];s.push([[cx-40,4],[cx-40,ly]]);s.push([[cx+40,4],[cx+40,ly]]);LY(s,sol,shade,2.2,0);var cone=[];for(var k=-2;k<=2;k++)cone.push([[cx+k*36,ly+14],[cx+k*60,tf-4]]);
  var cue=lens([cx-d*130,ty+8],[cx+d*30,tf+10],2);LY(s,sol,cue,0);H(s,lens([cx-d*130,ty+8],[cx-d*70,ty-6],2.2),1.2,0);
  var rk=[];var rx=cx+d*36,ry=tf+12;for(var r=0;r<4;r++)for(var c=0;c<=r;c++){var bx=rx+d*r*7.4,by=ry-r*3.6+c*7.2;rk.push([bx,by]);}rk.forEach(function(p,i){var b=EP(p[0],p[1],3.4,3);LY(s,sol,b,i%3===1?0.9:0,0);if(i%3===2)s.push(circle(p[0],p[1],1.2));});
  var cb=EP(cx-d*44,ty-12,3.4,3);LY(s,sol,cb,0);
  var felt=[[cx-tw,ty],[cx-tw*0.8,tf],[cx+tw*0.8,tf],[cx+tw,ty]];var pockets=[[cx-tw,ty],[cx+tw,ty],[cx-tw*0.8,tf],[cx+tw*0.8,tf],[cx-tw*0.9,(ty+tf)/2],[cx+tw*0.9,(ty+tf)/2]];pockets.slice(0,4).forEach(function(p){var P=EP(p[0],p[1],4.4,3);LY(s,sol,P,0.9,0);});
  s.push([[cx-tw*0.6,tf+4],[cx-tw*0.65,ty-4]]);var spot=EP(cx-d*tw*0.4,(ty+tf)/2,1,1);
  LY(s,sol,felt,0);clipIn(s,[serp(hatch(felt,3.6,0))],felt,sol.slice(0,-1));
  var rail=[[cx-bw,ty+2],[cx-tw*0.86,tf-6],[cx+tw*0.86,tf-6],[cx+bw,ty+2],[cx+bw,ty+12],[cx-bw,ty+12]];LY(s,sol,rail,0);
  var skirt=RP(cx-bw+4,ty+12,cx+bw-4,ty+26);LY(s,sol,skirt,0);s.push(zz(cx-bw+6,cx+bw-6,ty+14,ty+24,8));
  [cx-bw+14,cx-bw*0.3,cx+bw*0.3,cx+bw-14].forEach(function(x){var P=[[x-6,ty+26],[x+6,ty+26],[x+4,fy-2],[x-4,fy-2]];LY(s,sol,P,0);s.push(turned(x,ty+30,fy-8,6));var ft=RP(x-7,fy-4,x+7,fy);LY(s,sol,ft,1,0);});
  behind(s,cone,sol);var rk2=d>0?RP(250,40,284,120):RP(16,40,50,120);LY(s,sol,rk2,0);for(var i=0;i<6;i++){var x2=rk2[0][0]+4+i*5;s.push([[x2,44],[x2,116]]);}
  return room(s,R,fy,sol);});

// ---- batch 21 chunk C: animals, plants, weather, games ----
// leaf with midrib and veins (one outline + one vein stroke), optional hatch on one half
function leafV(s,sol,p0,p1,w,g){var L=lens(p0,p1,w);LY(s,sol,L,0);var dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,v=[p0];for(var i=1;i<5;i++){var m=lerp(p0,p1,i/5.5);v.push(m,[m[0]+nx*w*0.7+dx/l*w*0.5,m[1]+ny*w*0.7+dy/l*w*0.5],m);}v.push(p1);behind(s,[v],sol.slice(0,-1));
  if(g)behind(s,hatch(quad(p0,[(p0[0]+p1[0])/2-nx*w*1.6,(p0[1]+p1[1])/2-ny*w*1.6],p1,10).concat([p0]),g,Math.atan2(dy,dx)*180/PI+70),sol.slice(0,-1));return L;}
// branch tube from points
function branchT(s,sol,pts,w0,w1,g){var t=tube(curve(pts,6),function(u){return w0+(w1-w0)*u;});LY(s,sol,t.P,g||0,70);return t.P;}

S('Fennec fox',['Ears for the Desert Night','Small Fox, Big Listening','Sand-Coloured Sentry','Dusk on the Erg','Hearing Beetles Underground'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,172,178),cx=RR(R,140,160),Q=Qf(cx,gy,RR(R,1.12,1.2),d);
  [[-5,-78],[13,-78]].forEach(function(e){var E=Q(lens([e[0]-3.4,e[1]],[e[0]+3.4,e[1]-1],1.8));LY(s,sol,E,0.7,0);s.push(Q([[e[0]+(e[0]<4?1:-1)*1,e[1]+2],[e[0]+(e[0]<4?3:-3)*1,e[1]+10]]));});var ns=Q(EP(4,-58,2.8,2.2));LY(s,sol,ns,0.8,0);s.push(Q([[4,-56],[4,-53],[0,-51]]));s.push(Q([[4,-53],[8,-51]]));
  s.push(Q([[8,-56],[24,-60]]));s.push(Q([[8,-55],[24,-53]]));s.push(Q([[0,-56],[-16,-60]]));s.push(Q([[0,-55],[-16,-53]]));
  var eL=Q([[-16,-82],[-40,-128],[-30,-132],[-2,-90]]),eR=Q([[10,-90],[34,-134],[42,-126],[24,-80]]);var iL=Q([[-14,-88],[-33,-122],[-8,-92]]),iR=Q([[14,-92],[35,-124],[21,-84]]);
  [iL,iR].forEach(function(P){LY(s,sol,P,1.6,70);});LY(s,sol,blob(eL,3),0);LY(s,sol,blob(eR,3),0);
  var hd=blob(Q([[-18,-80],[-10,-92],[4,-94],[18,-92],[26,-80],[16,-68],[7,-56],[4,-54],[1,-56],[-8,-68]]),4);LY(s,sol,hd,0);var ruff=Q([[-14,-66],[-10,-60],[-6,-64],[-2,-56],[4,-60],[10,-56],[14,-64],[18,-60],[22,-68]]);behind(s,[ruff],sol);
  [[-8,0],[10,0]].forEach(function(f){var P=Q(EP(f[0],-3,6,3));LY(s,sol,P,0);s.push(Q([[f[0]-2,-4],[f[0]-2,-1]]));s.push(Q([[f[0]+2,-4],[f[0]+2,-1]]));});
  var fl=limb(s,sol,Q([[-6,-40],[-8,-20],[-8,-4]]),4,3,0);var fr=limb(s,sol,Q([[10,-40],[11,-20],[10,-4]]),4,3,0);
  var tail=tube(curve(Q([[-26,-10],[-36,-4],[-20,2],[20,2],[36,-2]]),6),function(u){return 3+5*Math.sin(PI*u*0.9);});LY(s,sol,tail.P,0);var tp=Q(EP(36,-2,6,4));LY(s,sol,tp,1.2,0);
  var bd=blob(Q([[-30,-6],[-34,-30],[-20,-50],[0,-56],[16,-50],[22,-30],[18,-6]]),5);LY(s,sol,bd,0);clipIn(s,[serp(hatch(bd,2.4,d*60))],Q(RP(-40,-60,-14,0)));s.push(curve(Q([[-6,-50],[2,-44],[12,-50]]),4));
  var dunes=[];for(var k=0;k<3;k++){var y=gy-20-k*16,a=RR(R,8,16);dunes.push(curve([[4,y+a*0.5],[RR(R,60,120),y-a],[RR(R,160,220),y+a*0.4],[296,y-a*0.6]],8));}A(bg,dunes);bg.push(serp(hatch([[4,gy],[4,gy-24],[100,gy-30],[200,gy-22],[296,gy-28],[296,gy]],3.6,d*15)));
  bg.push([[4,gy],[296,gy]]);var rp=[];for(var y2=gy+6;y2<195;y2+=RR(R,6,8))rp.push(wave(4,296,y2,1.6,RR(R,14,22),R()*6));bg.push(serp(rp));
  return fin2(s,R,bg,sol,gy-52);});

S('Marmot on a rock',['Whistle Before the Hawk','Alpine Lookout','Standing Guard','Sun on the Scree','Fat for the Winter'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),rx=RR(R,130,160),ry=RR(R,128,136),Q=Qf(rx,ry,RR(R,1.15,1.25),d);
  eye(s,Q([[8,-76]])[0][0],Q([[8,-76]])[0][1],1.8);var ns=Q(EP(17,-70,2,1.6));LY(s,sol,ns,0.6,0);s.push(Q([[17,-68],[15,-64],[12,-64]]));s.push(Q([[18,-68],[26,-70]]));s.push(Q([[18,-67],[26,-65]]));
  var er=Q(EP(-2,-84,3.6,3));LY(s,sol,er,1,0);var hd=blob(Q([[-6,-78],[-4,-86],[6,-90],[16,-84],[20,-72],[12,-62],[0,-62],[-6,-68]]),4);LY(s,sol,hd,0);clipIn(s,[serp(hatch(hd,1.8,0))],Q(RP(-8,-92,14,-80)));
  var pw=limb(s,sol,Q([[0,-52],[10,-46],[14,-50]]),3,2.4,0);var pw2=limb(s,sol,Q([[-2,-48],[8,-42],[12,-44]]),3,2.4,0);
  var ft=Q(EP(6,-2,8,3));LY(s,sol,ft,0);
  var tl=tube(curve(Q([[-14,-14],[-26,-8],[-34,-2]]),5),function(u){return 4-u*1.5;});LY(s,sol,tl.P,1.6,40);
  var bd=blob(Q([[-14,-60],[-2,-64],[10,-58],[16,-36],[14,-12],[4,0],[-12,-2],[-20,-20],[-20,-44]]),5);LY(s,sol,bd,0);clipIn(s,[serp(hatch(bd,2.2,d*50))],Q(RP(-24,-66,-4,4)));
  var fur=[];for(var k=0;k<5;k++)fur.push(Q([[-4+k*3,-50+k*8],[0+k*3,-46+k*8]]));A(s,fur);
  var rk=blob([[rx-70,ry+60],[rx-60,ry+10],[rx-20,ry-2],[rx+30,ry+2],[rx+66,ry+20],[rx+76,ry+60]],5).filter(function(p){return p[1]<=196;});rk=rk.concat([[rx+76,196],[rx-70,196]]);LY(s,sol,rk,0);clipIn(s,[serp(hatch(rk,3,d*-30))],rk,sol.slice(0,-1));s.push(curve([[rx-40,ry+20],[rx-20,ry+34],[rx-26,ry+56]],4));
  var sc=[];for(var i=0;i<RI(R,6,9);i++){var sx=RR(R,10,290),sy=RR(R,170,190);if(Math.abs(sx-rx)<70)continue;sc.push(poly([[sx-6,sy],[sx-3,sy-5],[sx+4,sy-4],[sx+7,sy]]));}A(bg,sc);
  bg.push([[4,168],[296,168]]);peaks(bg,R,150,RR(R,90,110),RI(R,2,3),3.2);gnd(bg,R,168,4.6);
  return fin2(s,R,bg,sol,150);});

S('Gannets on a sea stack',['Colony on the Ledges','White Birds, Grey Rock','Wind Off the Atlantic','Every Ledge Taken','Plunge Divers at Rest'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),wy=RR(R,150,158),cx=RR(R,130,170),top=RR(R,38,48);
  function gannet(x,y,sc,dir){var Q=Qf(x,y,sc,dir);var bk=Q([[10,-20],[20,-17],[10,-16]]);s.push(bk);eye(s,Q([[7,-19]])[0][0],Q([[7,-19]])[0][1],0.8);var hd=Q(EP(5,-18,5,4));LY(s,sol,hd,1.2,0);
    var tl=Q([[-12,-6],[-20,-2],[-12,-3]]);LY(s,sol,tl,1,0);var wg=blob(Q([[-12,-12],[0,-12],[4,-8],[-14,-4]]),3);LY(s,sol,wg,0);var wt=Q([[-16,-9],[-20,-6],[-14,-6]]);s.push(wt);var bd=blob(Q([[-12,-6],[-8,-14],[4,-16],[8,-10],[2,-2],[-8,-2]]),4);LY(s,sol,bd,0);s.push(Q([[-2,-2],[-2,0]]));s.push(Q([[2,-2],[2,0]]));}
  var stack=[[cx-46,wy+4],[cx-50,wy-40],[cx-40,top+50],[cx-44,top+20],[cx-30,top],[cx+20,top-4],[cx+36,top+16],[cx+34,top+60],[cx+48,wy-30],[cx+52,wy+4]];
  var ledges=[top,top+40,top+80];var birds=[];ledges.forEach(function(y,i){var x0=interpY([[0,0]],0);var w=48-i*0;var lx0=cx-38+i*2,lx1=cx+34-i*2;for(var x=lx0+8;x<lx1-6;x+=RR(R,22,28))birds.push([x,y-1,R()<0.5?1:-1]);});
  birds.forEach(function(b){gannet(b[0],b[1],RR(R,0.85,1),b[2]);});
  ledges.slice(1).forEach(function(y){var L=[[cx-40,y],[cx+38,y],[cx+36,y+3],[cx-38,y+3]];LY(s,sol,L,0);});
  var st=blob(stack,5);LY(s,sol,st,0);clipIn(s,[serp(hatch(st,3,90))],st,sol.slice(0,-1));
  var dv=cx+d*RR(R,80,100);var dvb=[[dv,wy-50],[dv+2,wy-36],[dv,wy-6]];var dbd=lens([dv,wy-50],[dv,wy-10],3.6);LY(s,sol,dbd,0);s.push([[dv,wy-10],[dv,wy-4]]);s.push([[dv-6,wy-44],[dv,wy-30],[dv+6,wy-44]]);s.push(scallop(dv,wy+1,8,2.6,6,0.4));
  var r2=d>0?[[24,wy+4],[30,wy-30],[50,wy-38],[66,wy+4]]:[[234,wy+4],[250,wy-36],[270,wy-30],[276,wy+4]];var st2=blob(r2,4);LY(s,sol,st2,2.4,70);
  var foam=[];for(var x=cx-60;x<cx+60;x+=10)foam.push(arc(x+5,wy+4,5,2.4,PI,TAU));behind(s,[[[cx-60,wy+4]].concat(foam.reduce(function(a,b){return a.concat(b);},[]))],sol);
  return seaSky(s,R,bg,sol,wy);});

S('Jay at a bird feeder',['Bold at the Feeder','Crest Up, Seeds Down','Garden Visitor','Blue Bars on the Wing','Breakfast in the Frost'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),fx=RR(R,140,160),fy0=RR(R,52,60);
  var jx=fx+d*22,jy=fy0+88,Q=Qf(jx,jy,RR(R,1.25,1.35),d);
  var bk=Q([[22,-34],[31,-31],[22,-28]]);LY(s,sol,bk,0.8,0);eye(s,Q([[16,-34]])[0][0],Q([[16,-34]])[0][1],1.6);var mk=Q([[12,-30],[20,-26],[16,-22]]);LY(s,sol,mk,0.8,0);
  var cr=Q([[6,-38],[4,-46],[10,-42],[12,-40]]);LY(s,sol,cr,1.2,30);var hd=blob(Q([[4,-30],[6,-40],[16,-42],[24,-34],[20,-24],[10,-22]]),4);LY(s,sol,hd,0);clipIn(s,[Q(serp(hatch(RP(4,-44,14,-36),1.4,0)))],hd);
  var wb=[];for(var k=0;k<4;k++)wb.push(Q([[-6+k*3,-20],[-2+k*3,-10]]));var wg=blob(Q([[-14,-24],[2,-24],[6,-14],[-4,-6],[-24,0]]),4);LY(s,sol,Q(RP(-8,-22,6,-10)),0);clipIn(s,[Q(zz(-8,6,-22,-10,2))],Q(RP(-8,-22,6,-10)));LY(s,sol,wg,0);clipIn(s,[serp(hatch(wg,2,d*30))],Q(RP(-30,-14,0,4)));
  var tl=Q([[-20,-4],[-38,8],[-34,12],[-16,2]]);LY(s,sol,tl,1.2,d*-30);
  var bd=blob(Q([[-18,-8],[-10,-24],[6,-28],[18,-22],[16,-8],[4,0],[-10,2]]),4);LY(s,sol,bd,0);
  s.push(Q([[2,0],[2,6]]));s.push(Q([[6,-1],[6,6]]));
  var per=RP(fx-30,jy+6,fx+30,jy+9);LY(s,sol,per,0);
  var cap=[[fx-14,fy0+12],[fx,fy0],[fx+14,fy0+12]];LY(s,sol,cap,2,0);var tube1=RP(fx-10,fy0+12,fx+10,jy+16);var ports=[];for(var p=0;p<3;p++){var py=fy0+30+p*24;ports.push(EP(fx+(p%2?6:-6),py,3,3));}
  var seeds=[];for(var y=fy0+16;y<jy+14;y+=3.2){var row=[];for(var x=fx-9;x<fx+9;x+=3.6)row.push([x+(y%2?1.8:0),y]);seeds.push(row);}
  ports.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,tube1,0);clipIn(s,[serp(seeds.map(function(r){return zz(r[0][0],r[r.length-1][0],r[0][1]-1,r[0][1]+1,1.8);}))],tube1,ports);
  var tray=RP(fx-14,jy+16,fx+14,jy+20);LY(s,sol,tray,1.2,0);
  var hook=[[fx,fy0],[fx,fy0-8]].concat(arc(fx+4,fy0-8,4,4,PI,TAU));s.push(hook);
  var br=branchT(s,sol,d>0?[[4,fy0-22],[80,fy0-10],[fx+10,fy0-6],[230,fy0-16],[290,fy0-30]]:[[296,fy0-22],[220,fy0-10],[fx-10,fy0-6],[70,fy0-16],[10,fy0-30]],5,2.4,1.8);
  var tw=[];for(var i=0;i<4;i++){var tx=RR(R,20,280),ty=interpY(d>0?[[4,fy0-22],[80,fy0-10],[fx+10,fy0-6],[230,fy0-16],[290,fy0-30]]:[[10,fy0-30],[70,fy0-16],[fx-10,fy0-6],[220,fy0-10],[296,fy0-22]],tx);tw.push([[tx,ty],[tx+RR(R,-12,12),ty-RR(R,10,18)]]);}A(s,tw);
  var bs=[];for(var b=0;b<4;b++)bush(bs,[],R,RR(R,10,290),196,RR(R,24,34),RR(R,24,34),2.6);behind(s,bs,sol);
  return sky2(s,R,196,sol);});

S('Sturgeon',['Older Than Dinosaurs','Armoured River Giant','Bottom of the Volga','Scutes and Barbels','Slow Cruise Upstream'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,140,160),cy=RR(R,100,110),Q=Qf(cx,cy,RR(R,1.05,1.12),d);
  eye(s,Q([[94,-6]])[0][0],Q([[94,-6]])[0][1],1.8);[[100,10],[104,10],[108,9]].forEach(function(b){s.push(Q([[b[0],b[1]],[b[0]-1,b[1]+7]]));});
  var gill=Q(curve([[82,-12],[78,0],[82,12]],4));s.push(gill);
  var scutes=[];for(var i=0;i<12;i++){var x=70-i*12,y=-15+Math.abs(i-4)*0.3;scutes.push(Q([[x-4,y],[x,y-3],[x+4,y],[x,y+3],[x-4,y]]));}scutes.forEach(function(P){LY(s,sol,P.slice(0,-1),0);});
  var sides=[];for(var j=0;j<10;j++){var x2=64-j*12;sides.push(Q([[x2-3,4],[x2,2],[x2+3,4],[x2,6],[x2-3,4]]));}sides.forEach(function(P){LY(s,sol,P.slice(0,-1),0);});
  var pec=Q([[66,10],[56,26],[50,24],[58,10]]);LY(s,sol,pec,1.4,60);var pel=Q([[-10,14],[-20,24],[-24,20],[-16,12]]);LY(s,sol,pel,1.4,60);var dor=Q([[-50,-14],[-62,-30],[-70,-26],[-66,-12]]);LY(s,sol,dor,1.4,60);var anal=Q([[-52,12],[-62,24],[-68,20],[-62,10]]);LY(s,sol,anal,1.4,60);
  var tail=Q([[-96,-4],[-130,-40],[-124,-14],[-118,2],[-122,10],[-104,6]]);LY(s,sol,tail,0);clipIn(s,[serp(hatch(tail,2.2,d*60))],tail);
  var body=blob(Q([[118,6],[110,-2],[96,-12],[60,-20],[0,-22],[-60,-16],[-98,-6],[-100,4],[-60,12],[0,16],[60,16],[96,12]]),5);LY(s,sol,body,0);clipIn(s,[serp(hatch(body,2.2,0))],Q(RP(-110,-26,120,-8)),sol.slice(0,-1));s.push(Q(curve([[90,0],[40,2],[-20,0],[-90,0]],6)));
  var bed=RR(R,170,178),bg=[];seabed(bg,R,bed,0);var rk=[];rocks(rk,[],R,10,290,bed+2,RR(R,10,16),RI(R,4,6));A(bg,rk);for(var w=0;w<RI(R,4,6);w++){var wx=RR(R,10,290);bg.push(curve([[wx,bed],[wx+RR(R,-6,6),bed-10],[wx+RR(R,-6,6),bed-18]],4));}
  bg.push(waterS(R,4,296,8,bed-6,RR(R,7,8),1));behind(s,bg,sol);
  return s;});

S('Abalone shell',['Mother of Pearl','Ear of the Sea','Tide Line Treasure','Nine Small Windows','Inside the Rainbow'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),cy=RR(R,104,112),rx=RR(R,92,100),ry=RR(R,60,66),a=RR(R,-0.15,0.15);
  var outer=rot(blob([[cx-rx,cy+10],[cx-rx*0.8,cy-ry*0.8],[cx-rx*0.1,cy-ry],[cx+rx*0.7,cy-ry*0.7],[cx+rx,cy-ry*0.1],[cx+rx*0.8,cy+ry*0.7],[cx+rx*0.1,cy+ry],[cx-rx*0.6,cy+ry*0.8]],6),cx,cy,a);
  var sx=cx-d*rx*0.55,sy=cy+ry*0.2;var sw=[];for(var k=1;k<=6;k++){var f=k/6;sw.push(rot(arc(sx+d*rx*0.5*f,sy-ry*0.2*f,rx*0.15+rx*1.2*f,ry*0.2+ry*1.05*f,d>0?PI*0.6:-PI*0.6+PI,d>0?PI*2.1:PI*0.9+PI*-0.6),cx,cy,a));}
  var holes=[];var hx0=cx+d*rx*0.2,hy0=cy-ry*0.9;for(var h=0;h<8;h++){var t=h/7,x=cx-d*(rx*0.75*t-rx*0.25),y=cy-ry*(0.88-1.4*t*t*0.4)-ry*0.05;var hp=rot([[0,0]],0,0,0);holes.push(rot(EP(cx+d*(rx*(0.55-t*1.3)),cy-ry*(0.78-0.25*t*t*3)+ (t>0.6?ry*(t-0.6)*1.5:0),3.6-t*1.4,2.8-t*1),cx,cy,a));}
  holes=[];for(var h2=0;h2<8;h2++){var an=(d>0?-PI*0.85:-PI*0.15)+d*h2*0.13,hr=6-h2*0.45;holes.push(rot(EP(cx+rx*0.84*Math.cos(an),cy+ry*0.8*Math.sin(an),hr,hr*0.8),cx,cy,a));}holes.forEach(function(P,i){LY(s,sol,P,i<5?1.2:0,0);s.push(P.concat([P[0]]));});
  var lip=rot(blob([[cx-rx*0.85,cy+12],[cx-rx*0.7,cy-ry*0.6],[cx,cy-ry*0.74],[cx+rx*0.82,cy-ry*0.05],[cx+rx*0.6,cy+ry*0.6],[cx-rx*0.4,cy+ry*0.7]],6),cx,cy,a);
  LY(s,sol,lip,0);clipIn(s,sw,lip,[]);
  var oR=rot(scallop(cx,cy,rx*1.02,ry*1.02,RI(R,14,18),0.03),cx,cy,a);LY(s,sol,outer,0);behind(s,[oR],sol.slice(0,-1));clipIn(s,[serp(hatch(outer,2.4,d*-30))],outer,sol.slice(0,-1));
  var pb=[];for(var p=0;p<RI(R,4,6);p++){var px=RR(R,10,290),py=RR(R,176,192);if(Math.abs(px-cx)<rx)continue;pb.push(EP(px,py,RR(R,3,6),RR(R,2,3.4)));}pb.forEach(function(P){LY(s,sol,P,1.4,30);});
  sandFlat(bg,R,RR(R,150,160));bg.push(waterS(R,4,296,120,146,4.6,1));bg.push([[4,116],[296,116]]);
  return fin2(s,R,bg,sol,116);});

S('Hornet\'s nest in a tree',['Paper Lantern of Wasps','Built from Chewed Wood','Do Not Disturb','Late Summer Hum','Grey Swirls on a Limb'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),top=RR(R,46,54),H2=RR(R,104,112),W=RR(R,44,50);
  function hornet(x,y,a){var P=rot(lens([x-6,y],[x+6,y],2.2),x,y,a);LY(s,sol,P,0);var hd=EP(x+6.5*Math.cos(a),y+6.5*Math.sin(a),2,2);LY(s,sol,hd,1,0);clipIn(s,[rot(zz(x-4,x+4,y-3,y+3,1.6),x,y,a)],P);var w=rot([[x-1,y-1],[x-6,y-8],[x+2,y-2]],x,y,a);s.push(w);}
  var nest=blob([[cx-W*0.6,top+6],[cx-W,top+H2*0.4],[cx-W*0.8,top+H2*0.8],[cx-6,top+H2],[cx+6,top+H2],[cx+W*0.8,top+H2*0.8],[cx+W,top+H2*0.4],[cx+W*0.6,top+6]],6);
  var hole=EP(cx,top+H2-8,7,4);
  var bnd=[];for(var k=1;k<10;k++){var y=top+k*H2/10,ph=R()*6;bnd.push(curve([[cx-W*1.1,y+4],[cx-W*0.4,y-2+3*Math.sin(ph)],[cx+W*0.4,y+3],[cx+W*1.1,y-2]],6));}
  var hs=[];for(var i=0;i<RI(R,3,4);i++){var t=RR(R,0.15,0.85),side=R()<0.5?-1:1;var yy=top+t*H2,xx=cx+side*W*Math.sin(PI*Math.min(0.95,t*1.1))*0.95;hs.push([xx,yy,RR(R,-1,1)]);}hs.push([cx+3,top+H2+2,PI/2]);
  hs.forEach(function(h){hornet(h[0],h[1],h[2]);});
  LY(s,sol,hole,1,0);LY(s,sol,nest,0);clipIn(s,[serp(bnd)],nest,sol.slice(0,-2).concat([hole]));var shd=[];hatch(nest,1.9,d*70).forEach(function(st){A(shd,[st]);});clipIn(s,[serp(shd)],nest,sol.slice(0,-2).concat([hole,RP(cx-d*W*2,top-10,cx+d*W*0.15,top+H2+10)]));
  var bpts=d>0?[[4,top-6],[70,top-10],[cx,top+2],[220,top-18],[296,top-30]]:[[296,top-6],[230,top-10],[cx,top+2],[80,top-18],[4,top-30]];var br=branchT(s,sol,bpts,6,3,1.8);
  for(var l=0;l<RI(R,9,12);l++){var lx=RR(R,10,290);if(Math.abs(lx-cx)<W)continue;var ly=interpY(d>0?bpts:bpts.slice().reverse(),lx);leafV(s,sol,[lx,ly],[lx+RR(R,-20,20),ly+RR(R,18,28)],RR(R,6,8),R()<0.4?1.8:0);}
  var bs=[];for(var b=0;b<RI(R,4,6);b++)bush(bs,[],R,RR(R,10,290),196,RR(R,18,30),RR(R,26,40),2.6);behind(s,bs,sol);
  return sky2(s,R,196,sol);});

S('Weevil on an acorn',['The Long Snout','Drilling for Breakfast','Small Beetle, Big Nut','Oak Floor Close-Up','Autumn Tenant'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),ax=RR(R,130,160),ay=RR(R,120,128),Q=Qf(ax,ay,1,d);
  var wx=0,wy=-58;var W=Qf(ax-d*30,ay-4,RR(R,1.35,1.45),d);
  [[-6,6],[4,6],[14,4]].forEach(function(l,i){s.push(W([[l[0],l[1]],[l[0]-6+i*6,l[1]+12],[l[0]-10+i*8,l[1]+18]]));});
  var sn=W(curve([[22,-10],[36,-6],[48,4],[54,16]],5));var snt=tube(sn,function(u){return 2.6-u;});LY(s,sol,snt.P,1,0);s.push(W([[38,-6],[44,-16],[48,-22]]));s.push(W([[44,-16],[50,-18]]));
  var hd=W(EP(20,-12,7,6));LY(s,sol,hd,1.6,30);eye(s,W([[20,-14]])[0][0],W([[20,-14]])[0][1],1.6);
  var th=blob(W([[4,-18],[14,-20],[18,-8],[10,0],[2,-2]]),4);LY(s,sol,th,0);clipIn(s,[serp(hatch(th,1.6,0))],th);
  var el=blob(W([[4,-18],[-12,-24],[-34,-18],[-42,-6],[-34,4],[-10,6],[4,0]]),5);LY(s,sol,el,0);var ridges=[];for(var k=0;k<5;k++)ridges.push(W(curve([[2,-14+k*4],[-18,-18+k*4.4],[-38,-10+k*3]],5)));clipIn(s,ridges,el);clipIn(s,[serp(hatch(el,2.2,d*40))],W(RP(-46,-6,6,8)),[]);
  var hole=EP(Q([[d>0?52:52,-46]])[0][0],ay-46,2,2);
  var cap=blob(Q([[-40,-38],[-34,-56],[0,-64],[34,-56],[40,-38],[0,-30]]),5);s.push(Q([[0,-64],[2,-74]]));LY(s,sol,cap,0);clipIn(s,[serp(hatch(cap,3,45)),serp(hatch(cap,3,-45))],cap,sol.slice(0,-1));
  var nut=blob(Q([[-36,-36],[-38,-6],[-24,24],[0,38],[24,24],[38,-6],[36,-36]]),6);LY(s,sol,nut,0);clipIn(s,[serp(hatch(nut,2,d*20))],Q(RP(14,-40,44,40)),sol.slice(0,-1));s.push(Q(curve([[-20,-30],[-26,0],[-14,22]],4)));
  var lv=[];var L1=leafV(s,sol,[ax-d*30,ay+40],[ax-d*110,ay+20],22,2.2);
  var L2=leafV(s,sol,[ax+d*30,ay+44],[ax+d*120,ay+60],20,0);var a2x=ax+d*RR(R,86,100),a2=EP(a2x,ay+40,16,12);LY(s,sol,a2,0);var c2=[[a2x+d*8,ay+28]].concat(arc(a2x+d*12,ay+36,12,10,-PI*0.9,PI*0.1));LY(s,sol,blob([[a2x+d*2,ay+28],[a2x+d*14,ay+24],[a2x+d*24,ay+34],[a2x+d*18,ay+42]],3),2.2,45);
  var floor=[];for(var y=ay+30;y<196;y+=RR(R,5,7))floor.push(wave(4,296,y,1.4,RR(R,10,18),R()*6));behind(s,[serp(floor)],sol);
  var bk=[];for(var x=4;x<296;x+=RR(R,10,16))bk.push([[x,6],[x+RR(R,-4,4),ay+28]]);behind(s,[serp(bk)],sol);behind(s,[[[4,ay+28],[296,ay+28]]],sol);
  return s;});

S('Poppy field',['Red Across the Meadow','Paper Petals in June','Wild After the Rain','Field Edge, Late Light','Scarlet and Barley'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),hz=RR(R,104,112);
  function poppy(x,y,r,open){var c=EP(x,y-r*0.1,r*0.28,r*0.22);LY(s,sol,c,0.8,0);s.push(circle(x,y-r*0.1,r*0.4));
    var pts=[];for(var k=0;k<4;k++){var a=-PI/2+k*PI/2+0.4;pts.push(scallop(x+r*0.4*Math.cos(a),y+r*0.3*Math.sin(a),r*0.7,r*0.55,4,0.12));}
    pts.forEach(function(P,i){P.pop();LY(s,sol,P,i%2?1.8:0,30+i*40);});}
  var stems=[];var big=[[RR(R,50,80),RR(R,96,110),26],[RR(R,140,170),RR(R,70,86),30],[RR(R,220,260),RR(R,104,118),22]];
  big.forEach(function(p){poppy(p[0],p[1],p[2]);});
  big.forEach(function(p){var st=curve([[p[0],p[1]+p[2]*0.6],[p[0]+RR(R,-8,8),(p[1]+196)/2],[p[0]+RR(R,-6,6),196]],6);var sp=tube(st,function(){return 1.2;});LY(s,sol,sp.P,0);});
  for(var b=0;b<RI(R,3,4);b++){var bx=RR(R,20,280),by=RR(R,110,150);var bud=lens([bx,by],[bx,by-12],4);LY(s,sol,bud,1.6,90);s.push(curve([[bx,by],[bx+RR(R,-14,14),by+30],[bx,196]],5));}
  
  var smalls=[];var y=hz+8,gp=4;while(y<190){var row=[];for(var x=4;x<296;x+=gp*2.5){row.push([x,y],[x+gp*0.6,y-gp*0.7],[x+gp*1.2,y]);}smalls.push(row);gp*=1.22;y+=gp*1.4;}behind(s,[serp(smalls)],sol);
  bg.push([[4,hz],[296,hz]]);var tr=[];for(var t=0;t<RI(R,3,5);t++)treeR(tr,R,RR(R,10,290),hz-1,RR(R,8,13),2.6);A(bg,tr);hills(bg,R,hz-2,RR(R,18,30),4.5);
  return fin2(s,R,bg,sol,hz-1);});

S('Lemon tree in a pot',['Courtyard Citrus','Sour Fruit, Sweet Smell','Terracotta and Gold','Winter Indoors, Summer Out','Three Lemons Ripe'],function(R){
  var s=[],sol=[],d=sgn(R),fy=RR(R,178,184),cx=RR(R,135,160),pt=fy-RR(R,44,50),cr=pt-RR(R,64,72);
  var lem=[];for(var i=0;i<RI(R,6,9);i++){var a=R()*TAU,r=RR(R,10,48);lem.push([cx+r*Math.cos(a)*1.2,cr+r*Math.sin(a)*0.8+6]);}
  lem.forEach(function(p){var L=lens([p[0]-10,p[1]],[p[0]+10,p[1]+2],7.5);LY(s,sol,L,0);clipIn(s,[serp(hatch(L,1.6,30))],RP(p[0]+2,p[1]-9,p[0]+12,p[1]+10));});
  var lvs=[];for(var k=0;k<RI(R,16,22);k++){var a2=R()*TAU,r2=RR(R,20,62),lx=cx+r2*Math.cos(a2)*1.15,ly=cr+r2*Math.sin(a2)*0.75,an=a2+RR(R,-0.6,0.6);var L2=lens([lx,ly],[lx+10*Math.cos(an),ly+10*Math.sin(an)],3.4);LY(s,sol,L2,R()<0.3?1.2:0,an*180/PI+90);s.push([[lx,ly],[lx+10*Math.cos(an),ly+10*Math.sin(an)]]);}
  var cro=scallop(cx,cr,74,52,RI(R,12,16),0.1);cro.pop();LY(s,sol,cro,0);clipIn(s,[serp(hatch(cro,5.4,d*40))],cro,sol.slice(0,-1));
  var tr=tube(curve([[cx,pt],[cx+d*4,pt-24],[cx-d*2,cr+30]],5),function(u){return 3.6-u*1.4;});LY(s,sol,tr.P,1.6,90);s.push([[cx-d*1,pt-30],[cx-d*16,cr+36]]);
  var rim=RP(cx-34,pt,cx+34,pt+8);LY(s,sol,rim,0);s.push(zz(cx-32,cx+32,pt+1,pt+7,6));var pot=[[cx-30,pt+8],[cx+30,pt+8],[cx+22,fy],[cx-22,fy]];LY(s,sol,pot,0);clipIn(s,[serp(hatch(pot,2.4,d*70))],RP(cx+d*8,pt,cx+d*40,fy),[]);s.push(curve([[cx-26,pt+22],[cx,pt+26],[cx+26,pt+22]],5));
  var fl=lem.length&&R()<0.8?lens([cx+d*46,fy-2],[cx+d*60,fy],5):null;if(fl){LY(s,sol,fl,0);clipIn(s,[serp(hatch(fl,1.8,30))],fl);}
  var tiles=[];floorS(tiles,R,fy,RI(R,10,14));behind(s,tiles,sol);var wl=[];A(wl,[brickS(4,4,296,fy-2,RR(R,22,28),RR(R,10,12))]);behind(s,wl,sol);behind(s,[[[4,fy],[296,fy]]],sol);
  return s;});

S('Lychees on a branch',['Rough Red Shells','Summer in Guangdong','Peeled and Pearly','A Bunch Before Breakfast','Fruit of the Orchard'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,135,160),cy=RR(R,104,112);
  var stem=d>0?[[4,24],[60,34],[cx-10,cy-50],[cx,cy-30]]:[[296,24],[240,34],[cx+10,cy-50],[cx,cy-30]];
  var fr=[];var n=RI(R,7,9);for(var i=0;i<n;i++){var a=-PI/2+(i/(n-1)-0.5)*2.4,r=RR(R,22,42);fr.push([cx+r*Math.cos(a+PI)*0+RR(R,-40,40)*0+Math.cos(a+PI/2)*r*1.2,cy+Math.sin(a+PI/2)*r*0.9+RR(R,-4,4),RR(R,10,12)]);}
  fr.sort(function(p,q){return q[1]-p[1];});
  var pl=[cx+d*RR(R,70,86),cy+RR(R,54,62)];var sd=EP(pl[0],pl[1]-12,5,7);LY(s,sol,sd,1.2,0);var fl=EP(pl[0],pl[1]-10,14,15);LY(s,sol,fl,0);s.push(curve([[pl[0]-8,pl[1]-20],[pl[0]-10,pl[1]-8],[pl[0]-6,pl[1]+2]],4));
  var sh=[];for(var k=0;k<3;k++){var a2=PI*0.2+k*0.6;sh.push(arc(pl[0],pl[1]-10,16,17,a2,a2+0.5));}var shell=scallop(pl[0]+d*22,pl[1],12,6,8,0.25);shell.pop();LY(s,sol,shell,1.4,40);
  var plate=EP(pl[0]-d*6,pl[1]+6,40,7);LY(s,sol,plate,0);
  fr.forEach(function(f){s.push([[cx,cy-30],[f[0],f[1]-f[2]]]);});
  fr.forEach(function(f){var P=scallop(f[0],f[1],f[2],f[2]*1.05,RI(R,10,13),0.08);P.pop();LY(s,sol,P,0);var tx=[];for(var yy=f[1]-f[2]+3;yy<f[1]+f[2]-2;yy+=3.6){var w=Math.sqrt(Math.max(0,f[2]*f[2]-(yy-f[1])*(yy-f[1])))*0.9;tx.push(zz(f[0]-w,f[0]+w,yy-1,yy+1,2.4));}clipIn(s,[serp(tx)],RP(f[0]-f[2],f[1]-f[2],f[0]+d*f[2]*0.4,f[1]+f[2]),[]);});
  var br=branchT(s,sol,stem,4,2,0);for(var l=0;l<RI(R,3,4);l++){var p=curve(stem,6)[RI(R,4,14)];leafV(s,sol,p,[p[0]+RR(R,-50,50),p[1]+RR(R,-20,24)],RR(R,8,10),R()<0.5?2:0);}
  var cloth=[];for(var y=pl[1]+10;y<196;y+=RR(R,6,8))cloth.push([[4,y],[296,y]]);var cl2=[];for(var x=4;x<296;x+=RR(R,26,34))cl2.push([[x,pl[1]+10],[x,196]]);behind(s,[serp(cloth),serp(cl2)],sol);behind(s,[[[4,pl[1]+10],[296,pl[1]+10]]],sol);
  var wl=[];for(var y2=6;y2<pl[1]+8;y2+=RR(R,7,9))wl.push([[4,y2],[296,y2]]);behind(s,[serp(wl)],sol);
  return s;});

S('Quince on a branch',['Golden and Fuzzy','Too Hard to Eat Raw','October Fruit','Scent of the Larder','Ripening on the Bough'],function(R){
  var s=[],sol=[],d=sgn(R);
  var bpts=d>0?[[4,30],[80,40],[160,36],[240,52],[296,48]]:[[296,30],[220,40],[140,36],[60,52],[4,48]];var bc=curve(bpts,8);
  var q=[];var n=3;for(var i=0;i<n;i++){var p=bc[Math.round((0.2+i*0.3)*(bc.length-1))];q.push([p[0],p[1]+RR(R,44,56),RR(R,28,33)]);}
  q.forEach(function(f){var x=f[0],y=f[1],r=f[2];var body=blob([[x-r*0.5,y-r*1.1],[x-r*0.9,y-r*0.4],[x-r,y+r*0.3],[x-r*0.6,y+r*0.9],[x,y+r],[x+r*0.6,y+r*0.9],[x+r,y+r*0.3],[x+r*0.8,y-r*0.4],[x+r*0.4,y-r*1.1],[x,y-r*1.2]],5);
    var bt=scallop(x,y+r*0.92,4,2,5,0.4);LY(s,sol,bt.slice(0,-1),0);var fz=[];for(var k=0;k<RI(R,4,6);k++){var fx=x+RR(R,-r*0.6,r*0.6),fyy=y+RR(R,-r*0.6,r*0.6);fz.push(scallop(fx,fyy,RR(R,3,5),RR(R,2,4),5,0.3));}
    LY(s,sol,body,0);clipIn(s,[serp(hatch(body,2.2,d*50))],RP(x+d*r*0.15,y-r*1.4,x+d*r*1.2,y+r*1.2),[]);s.push(curve([[x-r*0.5,y-r*0.6],[x-r*0.7,y],[x-r*0.5,y+r*0.6]],4));s.push([[x,y-r*1.2],[x+RR(R,-3,3),y-r*1.2-RR(R,30,40)+r*0.3]]);});
  for(var l=0;l<RI(R,9,11);l++){var p2=bc[RI(R,2,bc.length-3)];var tip=[p2[0]+RR(R,-46,46),p2[1]+RR(R,-26,40)];leafV(s,sol,p2,tip,RR(R,9,12),R()<0.4?2:0);}
  var br=branchT(s,sol,bpts,7,4,2);
  var tw=curve([bc[Math.round(bc.length*0.6)],[bc[Math.round(bc.length*0.6)][0]+d*20,bc[Math.round(bc.length*0.6)][1]-30],[bc[Math.round(bc.length*0.6)][0]+d*24,8]],5);s.push(tw);
  var bg=[];hills(bg,R,170,RR(R,24,40),4.5);var tr=[];for(var t=0;t<RI(R,3,5);t++)treeR(tr,R,RR(R,10,290),170,RR(R,10,14),2.8);A(bg,tr);gnd(bg,R,170,5);
  return fin2(s,R,bg,sol,169);});

S('Washing line in a gale',['Sheets Trying to Fly','Wind Day Laundry','Pegs Holding On','Monday, Blustery','Dry in an Hour'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,170,176),p0=RR(R,24,36),p1=300-p0,ly=RR(R,52,60);
  var line=quad([p0,ly],[150,ly+RR(R,10,16)],[p1,ly],30);
  var items=[];var x=p0+14;while(x<p1-30){var w=RR(R,22,46);items.push([x,w,pick(R,['sheet','shirt','sock','towel'])]);x+=w+RR(R,6,12);}
  items.forEach(function(it){var xa=it[0],xb=it[0]+it[1],ya=interpY(line,xa),yb=interpY(line,xb),blow=d*RR(R,14,24),h=it[2]==='sheet'?RR(R,48,60):it[2]==='shirt'?36:it[2]==='towel'?30:16;
    var P;if(it[2]==='shirt'){P=[[xa,ya],[xa-6+blow*0.2,ya+10],[xa+4+blow*0.4,ya+10],[xa+6+blow*0.9,ya+h],[xb+blow,yb+h-4],[xb-2+blow*0.4,yb+10],[xb+6+blow*0.3,yb+12],[xb,yb]];}
    else if(it[2]==='sock'){xb=xa+10;yb=interpY(line,xb);P=[[xa,ya],[xa+blow*0.6,ya+h-4],[xa+blow*0.6+8,ya+h],[xa+blow*0.6+10,ya+h-4],[xb,yb]];}
    else{P=[[xa,ya]].concat(curve([[xa,ya],[xa+blow*0.5,ya+h*0.5],[xa+blow,ya+h]],5).slice(1)).concat(curve([[xa+blow,ya+h],[(xa+xb)/2+blow,ya+h+RR(R,-6,6)],[xb+blow,yb+h-4]],5).slice(1)).concat(curve([[xb+blow,yb+h-4],[xb+blow*0.5,yb+h*0.5],[xb,yb]],5).slice(1));}
    var pg=[[xa,ya-3],[xa,ya+4]];s.push(pg);s.push([[xb,yb-3],[xb,yb+4]]);LY(s,sol,P,it[2]==='towel'?2.4:it[2]==='sock'?1.4:0,it[2]==='towel'?90:0);if(it[2]==='shirt'){s.push([[xa+(xb-xa)/2+blow*0.2,ya+2],[xa+(xb-xa)/2+blow*0.8,ya+h-2]]);}if(it[2]==='sheet')clipIn(s,[serp(hatch(P,3.6,90-d*20))],P);});
  s.push(line);[p0,p1].forEach(function(px){var P=RP(px-3,ly-8,px+3,gy);LY(s,sol,P,1.4,90);s.push([[px-10,ly-6],[px+10,ly-6]]);});
  var bskt=[[150+d*70-20,gy],[150+d*70-24,gy-18],[150+d*70+24,gy-18],[150+d*70+20,gy]];LY(s,sol,bskt,0);clipIn(s,[zz(150+d*70-24,150+d*70+24,gy-18,gy,4)],bskt);
  var tx=d>0?RR(R,250,280):RR(R,20,50),tr=[];var tk=tube(curve([[tx,gy],[tx-d*2,gy-30],[tx+d*10,gy-60]],5),function(u){return 4-u*2;});LY(s,sol,tk.P,1.6,90);var cn=blob([[tx+d*10,gy-110],[tx+d*40,gy-90],[tx+d*44,gy-60],[tx+d*20,gy-50],[tx-d*14,gy-60],[tx-d*16,gy-88]],5);LY(s,sol,cn,0);clipIn(s,[serp(hatch(cn,3,d*20))],cn,sol.slice(0,-1));
  var wl=[];for(var y=20;y<gy-40;y+=RR(R,26,34)){var x0=RR(R,4,120),x1=x0+RR(R,60,100);wl.push(curve([[x0,y],[x0+(x1-x0)*0.5,y-3],[x1,y+2]],6));}
  var clouds=[];for(var c=0;c<3;c++){var cx=RR(R,30,270),cy=RR(R,14,36);clouds.push(scallop(cx,cy,RR(R,26,40),RR(R,7,10),RI(R,5,7),0.2));}
  bg.push([[4,gy],[296,gy]]);var gr=[];for(var gx=4;gx<296;gx+=5)gr.push([gx,gy],[gx+d*4,gy-RR(R,4,8)],[gx+3,gy]);bg.push(gr);for(var y2=gy+6;y2<195;y2+=RR(R,6,8))bg.push([[4,y2],[296,y2]]);
  hills(bg,R,gy-1,RR(R,20,30),4);var hd=[];for(var hx=4;hx<296;hx+=RR(R,26,40))bush(hd,[],R,hx,gy,RR(R,14,20),RR(R,10,14),2.6);A(bg,hd);behind(s,bg,sol);clouds.forEach(function(P){behind(s,[P],sol);sol.push(P.slice(0,-1));});behind(s,[serp(wl)],sol);
  return s;});

S('Village lane under snow',['First Snow on the Lane','Lamplight and Drifts','Nobody Out Yet','Roofs Gone White','Footprints to the Door'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,150,158);
  function cottage(x0,x1,b,h,big){var w=x1-x0,mx=(x0+x1)/2,ap=b-h-w*0.38;var ch=RP(mx+w*0.18,ap+w*0.1-14,mx+w*0.18+10,ap+w*0.2);s.push(curve([[mx+w*0.18+5,ap+w*0.1-16],[mx+w*0.18+12,ap-4],[mx+w*0.18+4,ap-18],[mx+w*0.18+14,ap-30]],5));var cs=blob([[mx+w*0.18-2,ap+w*0.1-14],[mx+w*0.18+5,ap+w*0.1-19],[mx+w*0.18+12,ap+w*0.1-14]],3);LY(s,sol,cs,0);LY(s,sol,ch,0);clipIn(s,[brickS(ch[0][0],ch[0][1],ch[1][0],ch[2][1],5,4)],ch);
    var snow=blob([[x0-8,b-h+2],[x0-4,b-h-6],[mx,ap-8],[x1+4,b-h-6],[x1+8,b-h+2],[x1-2,b-h-2],[mx,ap+4],[x0+2,b-h-2]],4);LY(s,sol,snow,0);var roof=[[x0-6,b-h],[mx,ap],[x1+6,b-h]];LY(s,sol,roof,0);clipIn(s,[serp(hatch(roof,2.2,60))],roof,sol.slice(0,-1));
    var dw=big?18:12,door=archP(mx,b,dw/2,big?28:18);LY(s,sol,door,1.6,90);var hood=blob([[mx-dw/2-4,b-(big?36:24)],[mx,b-(big?42:28)],[mx+dw/2+4,b-(big?36:24)]],3);LY(s,sol,hood,0);
    [[x0+w*0.2,b-h*0.55],[x1-w*0.2,b-h*0.55]].forEach(function(c){var ww=big?14:9,hh=big?16:11,W2=RP(c[0]-ww,c[1]-hh,c[0]+ww,c[1]+hh);var sill=blob([[c[0]-ww-3,c[1]+hh],[c[0],c[1]+hh-3],[c[0]+ww+3,c[1]+hh],[c[0],c[1]+hh+2]],3);LY(s,sol,sill,0);s.push([[c[0],c[1]-hh],[c[0],c[1]+hh]]);s.push([[c[0]-ww,c[1]],[c[0]+ww,c[1]]]);LY(s,sol,W2,0);var gl=[];for(var r=ww+4;r<ww+14;r+=5)gl.push(arc(c[0],c[1],r,r*0.9,PI*1.1,PI*1.9));behind(s,gl,sol);});
    var face=RP(x0,b-h,x1,b);LY(s,sol,face,0);clipIn(s,[brickS(x0,b-h,x1,b,big?18:12,big?9:6)],face,sol.slice(0,-1));var dr=blob([[x0-6,b+2],[x0+w*0.3,b-6],[x1,b-4],[x1+8,b+2]],3);behind(s,[dr],sol);}
  var lx=150+d*RR(R,6,20),lb=gy+RR(R,26,32);var lamp=[[lx-6,lb-80],[lx+6,lb-80],[lx+4,lb-68],[lx-4,lb-68]];var snl=blob([[lx-9,lb-80],[lx,lb-88],[lx+9,lb-80]],3);LY(s,sol,snl,0);LY(s,sol,lamp,0);s.push([[lx,lb-80],[lx,lb-68]]);var post=RP(lx-2,lb-68,lx+2,lb);LY(s,sol,post,1.2,90);var gl2=[];for(var r2=12;r2<=26;r2+=7)gl2.push(arc(lx,lb-74,r2,r2,PI*1.15,PI*1.85));A(s,gl2);
  if(d>0){cottage(8,104,gy+20,58,true);cottage(208,272,gy-8,38,false);}else{cottage(196,292,gy+20,58,true);cottage(28,92,gy-8,38,false);}
  var fp=[];for(var k=0;k<9;k++){var t=k/8,x=150-d*20+(d*70)*t*t+(k%2?5:-5)*(1-t*0.5),y=196-4-t*(196-gy-10);fp.push(EP(x,y,3.4-t*1.8,1.8-t*0.9));}fp.forEach(function(P){LY(s,sol,P,0);});
  var fn=[];for(var x2=d>0?110:20;x2<(d>0?280:190);x2+=12){fn.push([[x2,gy+14],[x2,gy-4]]);}fn.forEach(function(st){var cap=[[st[1][0]-2.4,st[1][1]],[st[1][0],st[1][1]-3],[st[1][0]+2.4,st[1][1]]];s.push(cap);});behind(s,fn.concat([[[d>0?110:20,gy+2],[d>0?280:190,gy+2]],[[d>0?110:20,gy+8],[d>0?280:190,gy+8]]]),sol);
  var tr=[];for(var p=0;p<RI(R,3,4);p++)pineT(tr,RR(R,20,280),gy-RR(R,4,10),RR(R,1,1.4),0);A(bg,tr);hills(bg,R,gy-6,RR(R,18,26),0);
  bg.push([[4,gy+14],[296,gy+14]]);for(var y=gy+22,dd=1;y<194;y+=RR(R,9,12),dd=-dd){var w=wave(4,296,y,1.4,RR(R,40,70),R()*6);if(dd<0)w.reverse();bg.push(w);}
  return fin2(s,R,bg,sol,gy-8);});

S('Croquet on the lawn',['Through the Hoop','Striped Lawn, Long Shadows','Garden Party Game','Mallet and Peg','Roquet!'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),hz=RR(R,92,100);
  var hoops=[[RR(R,80,110),hz+20,6],[RR(R,180,210),hz+34,9],[RR(R,100,130),hz+58,13],[RR(R,200,230),hz+84,18]];
  var balls=[[hoops[3][0]-d*30,hz+96,8,0],[hoops[2][0]+d*24,hz+66,6,1.4],[hoops[1][0]-d*16,hz+40,4.5,0.9],[hoops[3][0]+d*40,hz+90,7.5,2.2]];balls.forEach(function(b){var P=EP(b[0],b[1],b[2],b[2]*0.92);LY(s,sol,P,b[3],30);if(b[3]===0)s.push(arc(b[0],b[1],b[2]*0.6,b[2]*0.5,PI*1.2,PI*1.8));});
  var mx=hoops[3][0]-d*70,ml=[[mx,hz+100],[mx+d*28,hz+30]];var sh=tube(ml,function(){return 1.8;});var head=rot(rrect(mx-14,hz+96,mx+14,hz+106,4),mx,hz+101,d*0.1);LY(s,sol,head,0);clipIn(s,[zz(mx-10,mx+10,hz+96,hz+106,4)],head);LY(s,sol,sh.P,0);
  hoops.forEach(function(h){var x=h[0],y=h[1],w=h[2];var P=[[x-w,y]].concat(arc(x,y-w*1.4,w,w,PI,TAU)).concat([[x+w,y]]);s.push(P);s.push(arc(x,y,w*0.6,w*0.15,0,PI));});
  var pg=[150+d*RR(R,60,80),hz+12];var peg=RP(pg[0]-2.4,pg[1]-30,pg[0]+2.4,pg[1]);LY(s,sol,peg,0);for(var k=0;k<5;k++)H(s,RP(pg[0]-2.4,pg[1]-30+k*6,pg[0]+2.4,pg[1]-27+k*6),1,0);s.push(circle(pg[0],pg[1]-32,2.6));
  var strip=[];var vx=RR(R,120,180),vy=hz-RR(R,40,60);for(var k2=-10;k2<=10;k2++){var bx=150+k2*30,tx=vx+(bx-vx)*((hz-vy)/(196-vy));var P2=[[tx,hz],[tx+30*((hz-vy)/(196-vy)),hz],[bx+30,196],[bx,196]];if(k2%2===0)strip.push(P2);}
  var sk=[];strip.forEach(function(P){A(sk,hatch(P,4.6,0));});behind(s,[serp(sk)],sol);
  var hedge=[[4,hz],[4,hz-24]];for(var x=4;x<296;x+=RR(R,10,16))A(hedge,arc(x+6,hz-24,6,4,PI,TAU));hedge.push([296,hz-24],[296,hz]);var hP=hedge.concat([[4,hz]]);behind(s,[hP],sol);sol.push(hedge);clipIn(s,[serp(hatch(hedge,2.8,d*50))],hedge,[]);
  var tr=[];treeR(tr,R,d>0?RR(R,30,60):RR(R,240,270),hz-24,RR(R,16,20),2.6);behind(s,tr,sol);
  return sky2(s,R,hz-24,sol.concat([RP(4,hz-24,296,196)]));});

S('Archery target and bow',['Gold at Seventy Metres','Three in the Red','Field Archery Morning','Nocked and Drawn','Straw Boss'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,174,180),tx=RR(R,135,160),ty=RR(R,86,94),r=RR(R,52,58);
  var arrows=[];for(var i=0;i<RI(R,3,4);i++){var a=R()*TAU,rr=RR(R,0,r*0.5),hx=tx+rr*Math.cos(a),hy=ty+rr*Math.sin(a)*0.95,dx=d*RR(R,20,30),dy=RR(R,4,12);arrows.push([hx,hy,hx+dx,hy+dy]);}
  arrows.forEach(function(A2){var sh=[[A2[0],A2[1]],[A2[2],A2[3]]];var ux=(A2[2]-A2[0]),uy=(A2[3]-A2[1]),l=Math.hypot(ux,uy);ux/=l;uy/=l;var e=[A2[2],A2[3]];var f1=[[e[0]-ux*8,e[1]-uy*8],[e[0]+uy*4-ux*2,e[1]-ux*4-uy*2],[e[0],e[1]]],f2=[[e[0]-ux*8,e[1]-uy*8],[e[0]-uy*4-ux*2,e[1]+ux*4-uy*2],[e[0],e[1]]];LY(s,sol,f1,1,0);LY(s,sol,f2,1,0);s.push(sh);});
  var bands=[1,0.8,0.6,0.4,0.2];bands.forEach(function(f,i){});
  var face=EP(tx,ty,r,r*0.95);var rings=[];for(var k=1;k<5;k++)rings.push(EP(tx,ty,r*k/5,r*k/5*0.95));rings.reverse();
  rings.forEach(function(P,i){LY(s,sol,P,0);});
  clipIn(s,[serp(hatch(rings[3],1.4,0))],rings[3],[]);clipIn(s,[serp(hatch(rings[1],3,45))],rings[1],[rings[2],rings[3]]);clipIn(s,[serp(hatch(face,3.2,90))],face,[rings[0]]);
  s.push(circle(tx,ty,r*0.95));LY(s,sol,face,0);
  var boss=EP(tx,ty,r+8,r*0.95+8);LY(s,sol,boss,0);clipIn(s,[spiral(tx,ty,r+1,r+7,3)],boss,[face]);
  var lg=[[tx-r*0.6,ty+r*0.5,tx-r*1.1,gy],[tx+r*0.6,ty+r*0.5,tx+r*1.1,gy],[tx,ty+r*0.4,tx+d*r*0.2,gy-2]];lg.forEach(function(L){var P=tube([[L[0],L[1]],[L[2],L[3]]],function(){return 2.2;});behind(s,[P.P.concat([P.P[0]])],sol);sol.push(P.P);});
  var bx=tx+d*RR(R,96,110),bow=curve([[bx-d*4,gy-110],[bx+d*14,gy-70],[bx+d*16,gy-50],[bx+d*14,gy-30],[bx-d*2,gy]],8);var bt=tube(bow,function(u){return 1+1.4*Math.sin(PI*u);});LY(s,sol,bt.P,0);s.push([[bx-d*4,gy-110],[bx-d*2,gy]]);var grip=RP(bx+d*12,gy-62,bx+d*18,gy-46);LY(s,sol,grip,1,0);
  var qx=tx-d*RR(R,96,110),qv=rot(RP(qx-8,gy-60,qx+8,gy),qx,gy,-d*0.15);for(var q=0;q<4;q++){var ax=qx-6+q*4+d*q,ay=gy-66-q*3;s.push(rotateAbout([[ax,ay],[ax,gy-56]],qx,gy,-d*0.15));s.push(rotateAbout([[ax-2,ay],[ax,ay-6],[ax+2,ay]],qx,gy,-d*0.15));}LY(s,sol,qv,2,90);
  return plain2(s,R,bg,sol,gy,RR(R,16,26));});

// ---- batch 21 Daily Super Sketch: a cloister seen from directly above (type 3) ----
MASTER={name:'Monastery cloister from above',titles:['Bird\'s-Eye Cloister','Four Walks and a Fountain','The Garth at Noon','Roof Tiles and Box Hedges','Seen from the Bell Tower'],build:function(R){
  var s=[],sol=[],d=sgn(R);
  function X(x){return d>0?x:300-x;}
  function XP(P){return P.map(function(p){return [X(p[0]),p[1]];});}
  function LYX(P,g,a){return LY(s,sol,XP(P),g,a==null?0:(d>0?a:-a));}
  function SX(st){s.push(XP(st));}
  // --- cloister geometry ---
  var x0=RR(R,84,90),y0=RR(R,16,20),S2=RR(R,150,156),x1=x0+S2,y1=y0+S2,rw=RR(R,20,23),ix0=x0+rw,iy0=y0+rw,ix1=x1-rw,iy1=y1-rw,cx=(x0+x1)/2,cy=(y0+y1)/2;
  // trees in the garth (front-most: canopy tops)
  var q=[[ (ix0+cx)/2-2,(iy0+cy)/2-2],[(cx+ix1)/2+2,(iy0+cy)/2-2],[(ix0+cx)/2-2,(cy+iy1)/2+2],[(cx+ix1)/2+2,(cy+iy1)/2+2]];
  var trees=[];q.forEach(function(p,i){if(i===3&&R()<0.4)return;var r=RR(R,11,14),c=scallop(p[0],p[1],r,r,RI(R,9,12),0.1);c.pop();trees.push([p,r,c]);});
  trees.forEach(function(t){var p=t[0],r=t[1];LYX(t[2],0);var cr=arc(p[0],p[1],r*0.9,r*0.9,-PI*0.1,PI*0.9).concat(arc(p[0]-3,p[1]-3,r*0.7,r*0.7,PI*0.9,-PI*0.1));behind(s,[serp(hatch(XP(cr),1.6,40))],sol.slice(0,-1));SX(spiral(p[0],p[1],1,r*0.55,1.4,R()*6));});
  // shadows of trees on the lawn
  trees.forEach(function(t){var p=t[0],r=t[1];var sh=EP(p[0]+r*0.6,p[1]+r*0.5,r,r*0.9);behind(s,[serp(hatch(XP(sh),1.8,-40))],sol);});
  // fountain
  var oct=[];for(var k=0;k<8;k++){var a=k*PI/4+PI/8;oct.push([cx+13*Math.cos(a),cy+13*Math.sin(a)]);}
  var jet=EP(cx,cy,2.2,2.2);LYX(jet,0.8,0);var rip=[];for(var rr=4;rr<10;rr+=2.5)rip.push(circle(cx,cy,rr));rip.forEach(function(c){behind(s,[XP(c)],sol);});
  var rim2=oct.map(function(p){return [cx+(p[0]-cx)*0.8,cy+(p[1]-cy)*0.8];});SX(poly(rim2));LYX(oct,0);
  var ring=EP(cx,cy,22,22);behind(s,[XP(circle(cx,cy,22)),XP(circle(cx,cy,26))],sol);sol.push(XP(EP(cx,cy,26,26)));
  // cross paths, hedges and lawns
  var pw=RR(R,4,5);var hedges=[];
  [[ix0+4,iy0+4,cx-pw,cy-pw],[cx+pw,iy0+4,ix1-4,cy-pw],[ix0+4,cy+pw,cx-pw,iy1-4],[cx+pw,cy+pw,ix1-4,iy1-4]].forEach(function(b,i){var P=RP(b[0],b[1],b[2],b[3]);hedges.push(P);
    var hz=[];var inner=RP(b[0]+3,b[1]+3,b[2]-3,b[3]-3);behind(s,[XP(poly(P)),XP(poly(inner))],sol);
    var lawn=hatch(inner,3.2,i%2?60:-60);behind(s,[serp(lawn.map(function(st){return XP(st);}))],sol);});
  // gravel walks: zigzag texture in the four walks around the garth
  var walk=[];walk.push(zz(ix0+2,ix1-2,iy0+1,iy0+3.6,3));walk.push(zz(ix0+2,ix1-2,iy1-3.6,iy1-1,3));behind(s,walk.map(XP),sol);
  // arcade: column bases seen from above along the inner edge, joined by a sill line
  var st=(ix1-ix0)/10,cT=merlons(ix0,ix1,iy0+1.8,1.8,st),cB=merlons(ix0,ix1,iy1+1.8,1.8,st).map(function(p){return [p[0],2*iy1-p[1]];}),cL=merlons(iy0,iy1,ix0+1.8,1.8,st).map(function(p){return [p[1],p[0]];}),cR=merlons(iy0,iy1,ix1-1.8,1.8,st).map(function(p){return [2*ix1-p[1]-(ix1-1.8)*0+0,p[0]];});
  cR=merlons(iy0,iy1,0,1.8,st).map(function(p){return [ix1-1.8-p[1],p[0]];});cL=merlons(iy0,iy1,0,1.8,st).map(function(p){return [ix0+1.8+p[1],p[0]];});cT=merlons(ix0,ix1,0,1.8,st).map(function(p){return [p[0],iy0+1.8+p[1]];});cB=merlons(ix0,ix1,0,1.8,st).map(function(p){return [p[0],iy1-1.8-p[1]];});
  behind(s,[cT,cB,cL,cR].map(XP),sol);behind(s,[XP(rect(ix0,iy0,ix1,iy1))],sol);sol.push(XP(RP(ix0-2,iy0-2,ix1+2,iy1+2)));
  // --- roof ring: four hipped slopes with tile rows ---
  var mid=rw*0.5,rT=[[x0,y0],[x1,y0],[ix1,iy0],[ix0,iy0]],rB=[[x0,y1],[x1,y1],[ix1,iy1],[ix0,iy1]],rL=[[x0,y0],[ix0,iy0],[ix0,iy1],[x0,y1]],rRr=[[x1,y0],[ix1,iy0],[ix1,iy1],[x1,y1]];
  var ridge=RP(x0+mid,y0+mid,x1-mid,y1-mid);
  [[rT,90],[rB,90],[rL,0],[rRr,0]].forEach(function(r){LYX(r[0],0);});
  var tiles=[];[[rT,90],[rB,90],[rL,0],[rRr,0]].forEach(function(r){A(tiles,[serp(hatch(r[0],2.2,r[1]).map(XP))]);});
  A(s,tiles);SX(poly(ridge));
  // --- chapter house bump on the outer side, and the church along one side ---
  var nx0=RR(R,16,22),nx1=nx0+RR(R,50,56),ny0=RR(R,24,30),ny1=RR(R,188,192),nm=(nx0+nx1)/2;
  var apse=[[nx0,ny0+2]].concat(arc(nm,ny0+2,(nx1-nx0)/2,RR(R,16,20),PI,TAU).slice(1)).concat([[nx1,ny0+2]]);
  var tw=RR(R,40,44),tx0=nm-tw/2,ty1=ny1,ty0=ty1-tw;var tower=RP(tx0,ty0,tx0+tw,ty1);LYX(tower,0);[[tx0,ty0],[tx0+tw,ty0],[tx0+tw,ty1],[tx0,ty1]].forEach(function(p){SX([p,[nm,(ty0+ty1)/2]]);});
  clipIn(s,[serp(hatch([[tx0,ty0],[tx0+tw,ty0],[nm,(ty0+ty1)/2]],2.2,0).map(XP)),serp(hatch([[tx0+tw,ty0],[tx0+tw,ty1],[nm,(ty0+ty1)/2]],2.2,90).map(XP))],XP(tower));
  var trY=RR(R,74,82),tr=[[nx0-14,trY],[nx1+14,trY],[nx1+14,trY+26],[nx0-14,trY+26]];
  var nave=[[nx0,ny0+2],[nx1,ny0+2],[nx1,ty0],[nx0,ty0]];
  LYX(tr,0);clipIn(s,[serp(hatch([[nx0-14,trY],[nx1+14,trY],[nx1+14,trY+13],[nx0-14,trY+13]],2.4,90).map(XP))],XP(tr));SX([[nx0-14,trY+13],[nx1+14,trY+13]]);
  LYX(nave,0);clipIn(s,[serp(hatch(RP(nx0,ny0,nm,ty0),2.6,0).map(XP)),serp(hatch(RP(nm,ny0,nx1,ty0),5.2,0).map(XP))],XP(nave),sol.slice(0,-1));SX([[nm,ny0+2],[nm,ty0]]);
  LYX(apse,0);clipIn(s,[serp(hatch(apse,3,90).map(XP))],XP(apse));
  // connecting walk from the church to the cloister
  var cw=RP(nx1,cy-6,x0,cy+6);LYX(cw,0);clipIn(s,[zz(nx1,x0,cy-6,cy+6,4).map(function(p){return [X(p[0]),p[1]];})],XP(cw));
  // --- kitchen garden beds and a well on the far side ---
  var gx0=x1+RR(R,10,14),gx1=294,beds=[];var by=RR(R,12,16);while(by<150){var bh=RR(R,20,28);beds.push(RP(gx0,by,gx1,by+bh));by+=bh+RR(R,6,8);}
  beds.forEach(function(B,i){LYX(B,0);var b0=B[0],b2=B[2];var rowsB=i%2?zz(b0[0]+3,b2[0]-3,b0[1]+3,b2[1]-3,4):rows(b0[0]+3,b2[0]-3,b0[1]+4,b2[1]-3,4.5);clipIn(s,[XP(rowsB)],XP(B));});
  var wx=(gx0+gx1)/2,wy=RR(R,170,176),wl=EP(wx,wy,9,9);LYX(wl,0);SX(circle(wx,wy,6));behind(s,[serp(hatch(XP(EP(wx,wy,6,6)),1.2,0))],sol.slice(0,-1));SX([[wx-12,wy],[wx+12,wy]]);
  // orchard crowns in the corner and a lane
  for(var o=0;o<RI(R,3,4);o++){var ox=x0+12+o*RR(R,34,40),oy=y1+RR(R,10,14);if(oy>192)break;var oc=scallop(ox,oy,9,7,8,0.12);oc.pop();oc=oc.filter(function(p){return p[1]<196;});LYX(oc,1.8,30);}
  var ln=[];var lx=x1+RR(R,2,6);ln.push([[lx,4],[lx,196]]);ln.push([[lx+5,4],[lx+5,196]]);behind(s,ln.map(XP),sol);
  // ground everywhere else: field furrows
  var fur=[];for(var y2=6;y2<196;y2+=RR(R,7,8))fur.push([[4,y2],[296,y2]]);behind(s,[serp(fur)],sol);
  return s;}};

NOTES21="Batch 21 (Dec 1). Review of Nov 29-30 plays: strongest were objects and buildings - railway tunnel, circus big top, backgammon board, alarm clock, barn owl, dahlias, cork oak, cobbled alley, tennis racket, espresso machine, pontoon bridge. Weak: four-legged mammals in side view (pronghorn, elk, wildebeest, water buffalo) read as boxes on tube legs; mandrill and toad faces muddled; marbles in a ring too small and sparse; snowshoes floated with no setting; icicles left a big empty box. Lessons kept: one line, extras touching; behind()/clipIn(); LY front to back; merge tiny strokes (planner time grows with stroke count squared) and never clipIn a serpentine against a hole it crosses; spots on light rows; sand as straight rows; vary still-life walls. New: front-facing or sitting poses beat side-view quadrupeds; give small objects a setting. Daily Super Sketch: Monastery cloister from above, a view from above (type 3); previous two were Baker's kitchen at dawn (type 1) and Redwood grove (type 4).";

return {number:21,startedOn:"2026-12-01",notes:NOTES21,master:MASTER||undefined,subjects:SUBJ};
})();
