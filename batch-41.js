// Endless Etch — batch 41. 48 subjects for 2026-12-21 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

S('Chamois on a crag',['Hooked Horns, High Ledge','Above the Tree Line','Winter Coat','Sure-Footed','Watching the Col'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-34,-14),gy=RR(R,132,140);
  var C=blob([[4,196],[4,gy+14],[30,gy+4],[70,gy+8],[cx-40,gy+2],[cx-8,gy-4],[cx+40,gy+2],[cx+80,gy-2],[250,gy+16],[296,gy+10],[296,196]],4);
  LY(s,sol,C,RR(R,2.6,3.2),RR(R,55,70));s.push(curve([[cx-60,gy+10],[cx-50,gy+34],[cx-62,gy+58]],5));s.push(curve([[cx+50,gy+8],[cx+64,gy+30],[cx+58,gy+56]],5));
  var by=gy-24,hd=[cx+f*42,by-30];
  // horns
  [-1,1].forEach(function(k){var b0=[hd[0]-f*2+k*3,hd[1]-8];LY(s,sol,tube(curve([b0,[b0[0]+k*1,b0[1]-12],[b0[0]-f*4+k*1,b0[1]-17],[b0[0]-f*8,b0[1]-13]],5),function(u){return 1.6-u*0.9;}).P,0);});
  // ears
  LY(s,sol,lens([hd[0]-f*4,hd[1]-6],[hd[0]-f*14,hd[1]-14],3.2),1.2,30);
  var head=blob([[hd[0]-f*6,hd[1]-8],[hd[0]+f*6,hd[1]-6],[hd[0]+f*16,hd[1]+6],[hd[0]+f*15,hd[1]+11],[hd[0]+f*6,hd[1]+10],[hd[0]-f*8,hd[1]+4]],5);
  eye(s,hd[0]+f*4,hd[1]-1,1.6);clipIn(s,[hatch(lens([hd[0]-f*2,hd[1]-5],[hd[0]+f*15,hd[1]+9],2.6),1,f*40)],head);LY(s,sol,head,0);
  var neck=[[hd[0]-f*8,hd[1]+2],[hd[0]+f*4,hd[1]+8],[cx+f*30,by+4],[cx+f*14,by-10]];LY(s,sol,neck,2,f*-60);
  var body=blob([[cx+f*34,by-6],[cx+f*30,by+12],[cx,by+16],[cx-f*30,by+12],[cx-f*36,by-4],[cx-f*20,by-14],[cx+f*10,by-14]],5);
  LY(s,sol,EP(cx-f*37,by-6,3,4),1,0);LY(s,sol,body,RR(R,1.8,2.2),f*RR(R,20,40));
  [[cx+f*24,0],[cx+f*14,1],[cx-f*20,0],[cx-f*28,1]].forEach(function(l){limb(s,sol,[[l[0],by+8],[l[0]+f*2,by+22],[l[0]+f*(l[1]?4:0),gy+4]],3,1.6,0,0);});
  var bg=[];peaks(bg,R,RR(R,96,106),RR(R,46,62),RI(R,3,4),RR(R,2,2.4));hills(bg,R,RR(R,112,118),RR(R,10,16),3.4);return fin(s,R,bg,sol,95);});

S('Budgerigars in a cage',['Two on the Perch','Chatter at Breakfast','Cere and Scallops','Bell, Mirror, Millet','Parlour Company'],function(R){
  var s=[],sol=[],cx=150+RR(R,-8,8),w=RR(R,60,66),fy=RR(R,158,164),top=RR(R,62,70),ap=RR(R,28,34),py=RR(R,108,116);
  var f=sgn(R);budgie41(s,sol,R,cx-RR(R,20,26),py,RR(R,9,10),f);budgie41(s,sol,R,cx+RR(R,20,26),py,RR(R,8.4,9.4),R()<0.6?-f:f);
  LY(s,sol,RP(cx-w,py,cx+w,py+3),0);
  // mirror and bell
  var mx=cx+f*RR(R,36,44);LY(s,sol,RP(mx-6,top+12,mx+6,top+30),0);s.push([[mx-4,top+28],[mx+3,top+14]]);s.push([[mx,top+12],[mx,top+4]]);
  var cup=cylS(s,sol,cx-f*(w-10),fy-14,7,10,1.6,90);
  LY(s,sol,RP(cx-w-6,fy,cx+w+6,fy+10),1.6,90);LY(s,sol,RP(cx-w-2,fy-4,cx+w+2,fy),0);
  // bars: one stroke up a bar to the apex, down the next
  var bars=[],n=Math.round(2*w/RR(R,6.5,7.5));for(var i=0;i<=n;i++){var x=cx-w+2*w*i/n,up=[[x,fy-4],[x,top]].concat(quad([x,top],[x,ap+(top-ap)*0.1],[cx,ap],10).slice(1));if(i%2)up.reverse();A(bars,up);}
  behind(s,[bars,[[cx-w,top],[cx+w,top]],[[cx-w,top+(fy-top)*0.55],[cx+w,top+(fy-top)*0.55]]],sol.slice());
  behind(s,[circle(cx,ap-5,4.5),[[cx,ap-9.5],[cx,6]]],sol.slice());sol.push(poly([[cx-w,fy],[cx-w,top]].concat(quad([cx-w,top],[cx-w,ap],[cx,ap],10)).concat(quad([cx,ap],[cx+w,ap],[cx+w,top],10)).concat([[cx+w,fy]])));
  wallT(s,R,fy+10,sol);return s;});

S('Tailorbird stitching its nest',['Two Leaves, Sewn','Needle and Thread','Pouch of Green','Spider Silk Stitches','Small Tailor'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-12,12),ty=RR(R,48,58);
  var a=[cx-f*22,ty+4],b=[cx+f*20,ty+8];
  var bx=cx-f*RR(R,40,48),by=ty+RR(R,0,3);sbird41(s,sol,R,bx,by,RR(R,11,12.5),f,RR(R,1.1,1.35),false);
  // front leaf with veins, stitches down its edge
  var L1=lens(a,[cx-f*8,ty+RR(R,120,132)],RR(R,26,30)),mid1=[a,[cx-f*8,ty+126]];
  var st=[],d=1;for(var y=ty+24;y<ty+110;y+=6){var x0=cx+f*RR(R,2,5),x1=cx+f*RR(R,12,16);st.push(d>0?[x0,y]:[x1,y],d>0?[x1,y+3]:[x0,y+3]);d=-d;}
  LS(s,sol,st);
  var veins=[],dv=1;for(var t=0.15;t<0.9;t+=0.1){var c=lerp(mid1[0],mid1[1],t);if(dv>0)veins.push(c,[c[0]-f*20*Math.sin(t*PI),c[1]-6],c,[c[0]+f*16*Math.sin(t*PI),c[1]-6],c);else veins.push(c);dv=-dv;}
  clipIn(s,[veins,mid1],L1);LY(s,sol,L1,0);
  var L2=lens(b,[cx+f*14,ty+RR(R,116,126)],RR(R,24,28));clipIn(s,[hatch(L2,2.2,f*-50)],L2,sol.slice());LY(s,sol,L2,0);
  s.push(fringe(cx-f*6,cx+f*12,ty+22,5,1.8,R));
  bough(s,sol,R,[[4,ty+RR(R,-14,-4)],[cx-f*40,ty],[cx,ty+2],[cx+f*60,ty-4],[296,ty+RR(R,-16,-6)]],5,3,2.2);
  spray(s,sol,R,[cx+f*80,ty-4],RI(R,3,4),f);spray(s,sol,R,[cx-f*100,ty-2],RI(R,2,3),-f);
  rowsBG(s,sol,R);return s;});

S('Meadow pipit on a thistle',['Streaked and Small','Top of the Thistle','Upland Pasture','Song From a Post','Brown on Purple'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,10),hy=RR(R,74,82),gy=RR(R,150,156);
  sbird41(s,sol,R,cx-f*2,hy-14,RR(R,11.5,12.5),f,RR(R,0.15,0.35),true);
  var head=spiky(cx,hy-12,9,7,13,R);LY(s,sol,head,0);
  var br=EP(cx,hy+2,13,10);LY(s,sol,br,0);clipIn(s,[scallopRows(cx-14,cx+14,hy-6,hy+12,4,3)],br);
  var stem=[[cx,hy+12],[cx+f*3,hy+50],[cx-f*2,gy]];LY(s,sol,tube(curve(stem,6),function(u){return 2+u;}).P,0);
  for(var i=0;i<4;i++){var t=0.3+i*0.17,p=lerp([cx,hy+14],[cx,gy],t),d=i%2?1:-1,tip=[p[0]+d*RR(R,22,30),p[1]-RR(R,6,16)];var L=lens(p,tip,5);
    LY(s,sol,spikes(L,4,3,1).length?L:L,1.6,d*40);s.push(spiky((p[0]+tip[0])/2,(p[1]+tip[1])/2,0.5,0,1,R).slice(0,1).concat([[tip[0]+d*3,tip[1]-2]]));}
  var x2=cx+f*RR(R,70,90),h2=RR(R,104,114);LY(s,sol,spiky(x2,h2,6,5,11,R),0);LY(s,sol,EP(x2,h2+9,8,6),1.4,40);LS(s,sol,[[x2,h2+15],[x2-f*4,gy]]);
  var bg=[];return plain2(s,R,bg,sol,gy,RR(R,16,24));});

S('Siskin on alder cones',['Little Green Finch','Seeds From the Cones','Hanging Upside Down','Winter Alder','Black Cap, Yellow Bar'],function(R){
  var s=[],sol=[],f=sgn(R),y0=RR(R,44,56);
  var tw=[[4,y0+RR(R,10,20)],[90,y0],[170,y0+12],[230,y0+4],[296,y0+RR(R,10,24)]];
  var bx=150+f*RR(R,-20,10);sbird41(s,sol,R,bx,interpY(curve(tw,6),bx)+1,RR(R,13,14),f,RR(R,0.3,0.5),true);var twc=curve(tw,6);
  for(var i=0;i<RI(R,4,5);i++){var x=30+i*60+RR(R,-10,10);if(Math.abs(x-bx)<34)x+=f*40;x=Math.max(20,Math.min(280,x));var yb=interpY(twc,x);
    for(var c2=0;c2<RI(R,2,3);c2++){var ex=x+(c2-1)*12+RR(R,-2,2),L=RR(R,14,24),cy=yb+L+10;LS(s,sol,[[x,yb],[ex,cy-10]]);var P=EP(ex,cy,7,10);clipIn(s,[scallopRows(ex-8,ex+8,cy-10,cy+10,3.6,2.8)],P,sol.slice());LY(s,sol,P,0);}}
  bough(s,sol,R,tw,4,2.6,2.2);spray(s,sol,R,[RR(R,40,80),interpY(tw,60)],2,-1);
  var bg=[],gy=RR(R,162,170);gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,24,40),4);return fin2(s,R,bg,sol,gy-3);});

S('Hawkmoth at honeysuckle',['Hovering at Dusk','Long Tongue','Woodbine Nectar','Wings a Blur','Night Visitor'],function(R){
  var s=[],sol=[],f=sgn(R),fx=150+f*RR(R,20,40),fy=RR(R,96,106);
  // flower cluster: tubular blooms radiating from a centre
  var flw=[];for(var i=0;i<RI(R,7,9);i++){var a=-PI/2+(i-4)*0.32+RR(R,-0.08,0.08),L=RR(R,26,34),p0=[fx,fy],tip=[fx+Math.cos(a)*L,fy+Math.sin(a)*L];var T=lens(p0,tip,2.6);
    flw.push(tip);LY(s,sol,arc(tip[0]+Math.cos(a+1.2)*3,tip[1]+Math.sin(a+1.2)*3,4,3,a-1,a+2.4),0);LY(s,sol,T,0);LS(s,sol,[tip,[tip[0]+Math.cos(a-0.6)*8,tip[1]+Math.sin(a-0.6)*8]]);}
  // moth hovering beside, proboscis to a flower
  var mx=fx-f*RR(R,62,72),my=fy-RR(R,4,14),tgt=flw[Math.floor(flw.length/2)];var pr=[mx+f*16,my+2];LS(s,sol,curve([pr,[(pr[0]+tgt[0])/2,my-8],tgt],6));
  var mb=blob([[mx+f*16,my],[mx+f*10,my-6],[mx-f*16,my-5],[mx-f*30,my],[mx-f*16,my+5],[mx+f*10,my+6]],5);eye(s,mx+f*12,my-1,2.4);
  clipIn(s,[zz(mx-32,mx+8,my-7,my+7,3.2)],mb);LY(s,sol,mb,0);
  var fw=[[mx+f*4,my-4],[mx-f*6,my-38],[mx-f*30,my-46],[mx-f*24,my-30],[mx-f*12,my-4]];var hw=[[mx-f*6,my-2],[mx-f*30,my-24],[mx-f*42,my-18],[mx-f*20,my-2]];
  wingV(s,sol,blob(fw,4),[mx,my-4],10);LY(s,sol,blob(hw,4),1.6,f*30);
  LY(s,sol,blob([[mx+f*4,my+4],[mx-f*10,my+26],[mx-f*26,my+28],[mx-f*12,my+6]],4),1.8,f*-40);
  // vine stems and leaves
  var vs=[[fx,fy],[fx+f*14,fy+30],[fx+f*4,fy+62],[fx+f*30,fy+96]];LY(s,sol,tube(curve(vs,6),function(){return 1.8;}).P,0);
  for(var k=0;k<4;k++){var p=curve(vs,6)[6+k*4],d=k%2?1:-1;LY(s,sol,lens(p,[p[0]+d*RR(R,22,28),p[1]+RR(R,-6,6)],7),1.8,d*50);}
  LY(s,sol,tube(curve([[fx+f*30,fy+96],[fx+f*40,fy+120],[fx+f*36,196]],6),function(){return 2.2;}).P,0);
  var bg=[],wy=RR(R,150,158);bg.push(brickS(4,wy,296,196,RR(R,16,20),RR(R,7,8)));bg.push([[4,wy],[296,wy]]);behind(s,bg,sol);return sky2(s,R,wy-1,sol);});

S('Assassin bug on a leaf',['Stalker on the Leaf','Beak Held Ready','Thin Legs, Slow Step','Garden Hunter','On the Midrib'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-12,12),cy=RR(R,96,104),ang=RR(R,-0.15,0.15);
  var bug=[];var h=[cx+f*54,cy-6],th=[cx+f*28,cy-2];
  LS(s,sol,curve([[h[0]+f*8,h[1]],[h[0]+f*14,h[1]+6],[h[0]+f*13,h[1]+12]],4));
  [-1,1].forEach(function(k){LS(s,sol,curve([[h[0]+f*4,h[1]-2],[h[0]+f*18,h[1]-18*k*0.6-12],[h[0]+f*34,h[1]-20+k*6]],4));});
  var head=lens([h[0]-f*8,h[1]+1],[h[0]+f*10,h[1]],3.6);eye(s,h[0],h[1]-2,1.8);LY(s,sol,head,1,0);
  var pro=blob([[th[0]+f*14,th[1]-2],[th[0]+f*4,th[1]-9],[th[0]-f*10,th[1]-8],[th[0]-f*10,th[1]+6],[th[0]+f*12,th[1]+4]],4);LY(s,sol,pro,1.3,f*30);
  var ab=blob([[cx+f*16,cy-6],[cx-f*20,cy-14],[cx-f*48,cy-6],[cx-f*52,cy+4],[cx-f*20,cy+10],[cx+f*16,cy+6]],5);
  clipIn(s,[hatch(ab,1.6,f*20)],RP(cx-60,cy-16,cx+60,cy-1),sol.slice());s.push([[cx+f*14,cy],[cx-f*48,cy-2]]);LY(s,sol,ab,0);
  var legs=[[cx+f*28,1.0],[cx+f*12,0.4],[cx-f*4,-0.4]];legs.forEach(function(l,i){[-1,1].forEach(function(k){var p=[l[0],cy+2*k],kn=[l[0]+f*(18-i*12),cy+k*26],ft=[l[0]+f*(30-i*26),cy+k*44];limb(s,sol,[p,kn,ft],1.6,0.9,0,0);});});
  var L=lens([cx-f*150,cy+30],[cx+f*150,cy-20],RR(R,62,70)).map(function(p){return [Math.max(4,Math.min(296,p[0])),p[1]];});
  var v=[];for(var t=0.08;t<0.95;t+=0.07){var c=lerp([cx-f*146,cy+30],[cx+f*146,cy-20],t);v.push(c,[c[0]+f*34,c[1]-60*Math.sin(t*PI)-6],c,[c[0]+f*34,c[1]+60*Math.sin(t*PI)-6],c);}
  clipIn(s,[v,[[cx-f*146,cy+30],[cx+f*146,cy-20]]],L,sol.slice());clipIn(s,[hatch(L,2.6,f*-40)],RP(4,cy-2,296,200),sol.slice());LY(s,sol,L,0);LY(s,sol,tube(curve([[cx-f*146,cy+30],[cx-f*170,cy+60],[cx-f*160,196]],6),function(){return 2.4;}).P,0);rowsBG(s,sol,R);return s;});

S('Aphids on a rosebud',['Green Fly, Spring','Crowding the Stem','Ant Shepherd','Before It Opens','Sap Season'],function(R){
  var s=[],sol=[],f=sgn(R),bx=150+f*RR(R,10,30),by=RR(R,40,50);
  var stem=[[bx,by+24],[bx-f*10,by+80],[bx-f*30,196]],sc=curve(stem,20);
  for(var i=0;i<RI(R,10,13);i++){var p=sc[3+Math.floor(i*(sc.length-6)/13)],side=i%2?1:-1,a=[p[0]+side*4,p[1]+RR(R,-2,2)];var A2=EP(a[0]+side*2,a[1],3.2,2.2);LY(s,sol,A2,0.9,30);s.push([[a[0]+side*5,a[1]],[a[0]+side*7,a[1]-2]]);}
  // ant
  var ap=sc[22],ax=ap[0]+5;LY(s,sol,EP(ax+1,ap[1]-6,2.2,2),0);LY(s,sol,EP(ax+2,ap[1]+1,1.6,2.4),0);LY(s,sol,EP(ax+1,ap[1]+9,2.8,4),1,0);[-1,1].forEach(function(k){s.push([[ax+1,ap[1]+1],[ax+1+k*6,ap[1]-2],[ax+1+k*8,ap[1]+4]]);});
  var bud=blob([[bx,by-12],[bx+10,by+2],[bx+8,by+20],[bx,by+26],[bx-8,by+20],[bx-10,by+2]],5);
  [-1,1,0].forEach(function(k){LY(s,sol,lens([bx+k*4,by+24],[bx+k*16,by+(k?2:-14)],3.4),0);});
  clipIn(s,[hatch(bud,1.6,40)],RP(bx+2,by-14,bx+12,by+28),sol.slice());s.push(curve([[bx-6,by+16],[bx,by-4],[bx+4,by-10]],4));LY(s,sol,bud,0);
  LY(s,sol,tube(sc,function(u){return 2.2+u*1.2;}).P,0);
  for(var t=0.25;t<0.95;t+=0.16){var q=sc[Math.floor(t*(sc.length-1))],d=t*10%2>1?1:-1;s.push([[q[0]+d*2.4,q[1]],[q[0]+d*6,q[1]-3],[q[0]+d*2.4,q[1]+3]]);}
  [0.42,0.68].forEach(function(t,j){var q=sc[Math.floor(t*(sc.length-1))],d=j?-1:1,st=[q,[q[0]+d*20,q[1]+6],[q[0]+d*42,q[1]+2]];LS(s,sol,st);
    for(var k=0;k<3;k++){var b0=lerp(st[1],st[2],k*0.45),tip=[b0[0]+d*18,b0[1]+(k%2?14:-14)];var LL=lens(b0,tip,7);LY(s,sol,LL,0);clipIn(s,[[b0,tip],hatch(LL,2.4,d*60)].concat([]),LL);}});
  var tg=RR(R,9,10);behind(s,[hatch(RP(4,4,296,196),tg,45),hatch(RP(4,4,296,196),tg,-45),[[4,4],[296,4],[296,196],[4,196],[4,4]]],sol);return s;});

S('Mason bees at a bee hotel',['Mud Doors','Hollow Stems','Spring Tenants','Sealed and Waiting','Garden Lodgings'],function(R){
  var s=[],sol=[],cx=150+RR(R,-14,14),y0=RR(R,40,48),w=RR(R,46,52),h=RR(R,74,82),gy=RR(R,170,176);
  var x0=cx-w,x1=cx+w,y1=y0+h;
  // bees at holes
  var holes=[],gap=RR(R,11.6,12.4);for(var y=y0+10;y<y1-4;y+=gap)for(var x=x0+8+((Math.round((y-y0)/gap))%2)*gap/2;x<x1-4;x+=gap)holes.push([x,y]);
  var nb=RI(R,2,3),used={};for(var i=0;i<nb;i++){var k=Math.floor(R()*holes.length);if(used[k])continue;used[k]=1;var p=holes[k],d=sgn(R);
    var bb=EP(p[0]+d*6,p[1]+1,6,3.6);LY(s,sol,lens([p[0]+d*4,p[1]-2],[p[0]+d*12,p[1]-10],2.6),0);clipIn(s,[zz(p[0]+d*1-6,p[0]+d*11+6,p[1]-4,p[1]+5,1.6)],bb);LY(s,sol,bb,0);LY(s,sol,EP(p[0]-d*1,p[1],3,3),0);s.push([[p[0]-d*3,p[1]-2],[p[0]-d*7,p[1]-6]]);}
  holes.forEach(function(p){var r=gap*0.36;if(R()<0.55){var P=EP(p[0],p[1],r,r);LY(s,sol,P,0.9,RR(R,0,90));}else{var P2=EP(p[0],p[1],r,r);behind(s,[spiral(p[0],p[1],0.3,r,r/1.1,0)],sol.slice());sol.push(P2);}});
  // box with pitched roof, post
  var roof=[[x0-10,y0+2],[cx,y0-24],[x1+10,y0+2],[x1+10,y0+6],[cx,y0-20],[x0-10,y0+6]];LY(s,sol,roof,1.6,0);
  var tri=[[x0,y0],[cx,y0-20],[x1,y0]];LY(s,sol,tri,0);behind(s,[[[cx,y0-14],[cx,y0-1]]],sol.slice());
  LY(s,sol,RP(x0,y0,x1,y1),0);LY(s,sol,RP(x0-4,y0,x0,y1+4),1.3,90);LY(s,sol,RP(x1,y0,x1+4,y1+4),1.3,90);LY(s,sol,RP(x0-4,y1,x1+4,y1+5),0);
  LY(s,sol,RP(cx-5,y1+5,cx+5,gy),1.6,90);
  var bg=[];bg.push(tufts(4,296,gy,RR(R,6,9),R));for(var j=0;j<RI(R,3,4);j++){var fx=RR(R,10,290);if(Math.abs(fx-cx)<w+20)continue;bg.push([[fx,gy],[fx+RR(R,-4,4),gy-RR(R,20,40)]]);bg.push(scallop(fx,gy-38,5,5,6,0.3));}
  return outdoorG(s,R,sol,gy,bg);});

S('Barrel sponge on a reef',['Old as the Reef','Grooved Like Bark','Open to the Current','Cup of the Deep','Divers Pass It'],function(R){
  var s=[],sol=[],cx=150+RR(R,-20,20),b=RR(R,170,176),h=RR(R,104,116),w0=RR(R,36,42),w1=RR(R,56,64),f=sgn(R);
  // small fish passing in front, touching the rim line
  var rim=b-h;var fx=cx+f*RR(R,40,60),fy=rim+RR(R,30,44);var F=fishP([fx+f*16,fy],[fx-f*10,fy],7,0.5);eye(s,fx+f*10,fy-1,1.4);LY(s,sol,F.P,0);LY(s,sol,tailF([fx-f*10,fy],-f,0,6),0);
  var top=EP(cx,rim,w1,10);LY(s,sol,top,0);behind(s,[hatch(EP(cx,rim+1,w1*0.78,6.4),1.2,0)],sol.slice(0,-1));
  var P=[[cx-w1,rim]].concat(curve([[cx-w1,rim],[cx-w1*0.92,rim+h*0.4],[cx-w0,b-6],[cx-w0*0.7,b]],8).slice(1)).concat(curve([[cx+w0*0.7,b],[cx+w0,b-6],[cx+w1*0.92,rim+h*0.4],[cx+w1,rim]],8));
  var rib=[],d=1;for(var y=rim+10;y<b-4;y+=RR(R,6,7)){var wv=wave(cx-w1,cx+w1,y,2.2,RR(R,9,12),y*0.3);if(d<0)wv.reverse();A(rib,wv);d=-d;}
  clipIn(s,[rib],P,sol.slice());clipIn(s,[hatch(P,1.6,f*80)],RP(f>0?cx+w0*0.4:cx-w1,rim,f>0?cx+w1:cx-w0*0.4,b),sol.slice());LY(s,sol,P,0);
  // coral heads and sea fan
  for(var i=0;i<2;i++){var x=i?cx+f*RR(R,90,110):cx-f*RR(R,84,104),r=RR(R,18,26);var C=arc(x,b,r,r*0.8,PI,TAU);LY(s,sol,C,0);clipIn(s,[scallopRows(x-r,x+r,b-r,b,5,3.4)],C,sol.slice(0,-1));}
  var fanx=cx-f*RR(R,60,70),fb=b-4;behind(s,[fan([fanx,fb],arc(fanx,fb-24,30,30,-PI*0.95,-PI*0.05),3,0.98),arc(fanx,fb-24,30,30,-PI*0.95,-PI*0.05)],sol.slice());
  underwater(s,R,sol,b);return s;});

S('Argonaut in open water',['Paper Shell','Drifting Mother','Ribbed and Pale','Floating Cradle','Blue Water Swimmer'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),cy=RR(R,88,98),r=RR(R,44,50);
  // arms trailing below
  for(var i=0;i<6;i++){var x=cx-f*r*0.1+i*f*5-f*10,pts=[[x,cy+r*0.4],[x+f*RR(R,-8,12),cy+r*0.9],[x+f*RR(R,-16,16),cy+r*1.3+i*2],[x+f*RR(R,-24,24),cy+r*1.6]];LY(s,sol,tube(curve(pts,5),function(u){return 2.4*(1-u*0.7);}).P,0);}
  var eyeC=[cx+f*r*0.55,cy+r*0.35];LY(s,sol,EP(eyeC[0],eyeC[1],5,5),0);s.push(EP(eyeC[0],eyeC[1],2,2).concat([[eyeC[0]+2,eyeC[1]]]));
  var head=blob([[cx+f*r*0.1,cy+r*0.2],[cx+f*r*0.7,cy+r*0.15],[cx+f*r*0.85,cy+r*0.5],[cx+f*r*0.4,cy+r*0.65],[cx,cy+r*0.5]],5);LY(s,sol,head,1.4,30);
  // shell: keel spiral with radial ribs and knobbed keel
  var sh=blob([[cx-f*r,cy],[cx-f*r*0.8,cy-r*0.6],[cx,cy-r*0.85],[cx+f*r*0.7,cy-r*0.55],[cx+f*r*0.95,cy+r*0.1],[cx+f*r*0.5,cy+r*0.35],[cx-f*r*0.3,cy+r*0.45]],8);
  var ribs=[],d=1,c=[cx-f*r*0.45,cy-r*0.15];for(var k=0;k<34;k++){var a=-PI*0.6+k/33*PI*1.25,q=[c[0]+f*Math.cos(a)*r*1.9,c[1]+Math.sin(a)*r*1.4];if(d>0)ribs.push(c,q);else ribs.push(q,c);d=-d;}
  clipIn(s,[ribs],sh,sol.slice());s.push(spiral(c[0],c[1],1,r*0.3,2.2,0));
  var keel=[];for(var k2=0;k2<=26;k2++){var a2=PI*0.75+k2/26*PI*1.25,rr=r*0.82;keel.push([cx+f*Math.cos(a2)*rr*1.05,cy-r*0.05+Math.sin(a2)*rr*0.9+(k2%2?2:-1)]);}LS(s,sol,keel);
  LY(s,sol,sh,0);
  behind(s,[waterS(R,4,296,8,194,RR(R,6.5,7.5),1.1)],sol);return s;});

S('Sea lilies on the seabed',['Feathered Crowns','Stalks in the Current','Old Shapes','Garden of Crinoids','Arms Open to Feed'],function(R){
  var s=[],sol=[],bed=RR(R,166,172),n=RI(R,3,4);
  for(var i=0;i<n;i++){var x=30+(i+RR(R,0.2,0.8))*240/n,h=RR(R,80,130)*(i%2?0.8:1),lean=RR(R,-16,16),top=[x+lean,bed-h];
    var crown=top,arms=RI(R,7,8);for(var k=0;k<arms;k++){var a=-PI*0.95+k/(arms-1)*PI*0.9+RR(R,-0.05,0.05),L=RR(R,30,40),tip=[crown[0]+Math.cos(a)*L,crown[1]+Math.sin(a)*L*0.9-6];
      LS(s,sol,plume([crown,[crown[0]+Math.cos(a)*L*0.6,crown[1]+Math.sin(a)*L*0.6-8],tip],5,4));}
    LY(s,sol,EP(crown[0],crown[1]+3,5,4),1,0);
    var st=curve([[crown[0],crown[1]+6],[x+lean*0.4,bed-h*0.5],[x,bed]],8),T=tube(st,function(){return 1.8;});LY(s,sol,T.P,0);
    var seg=[],d=1;for(var j=2;j<st.length-1;j+=2){var p=st[j];if(d>0)seg.push([p[0]-1.8,p[1]],[p[0]+1.8,p[1]]);else seg.push([p[0]+1.8,p[1]],[p[0]-1.8,p[1]]);d=-d;}s.push(seg);
    LY(s,sol,arc(x,bed,7,4,PI,TAU),1,0);}
  for(var k3=0;k3<RI(R,2,3);k3++){rocks(s,sol,R,4,296,bed+3,RR(R,8,12),RI(R,5,7));var sx=RR(R,20,280),sy=bed+RR(R,6,18);var st5=[];for(var a5=0;a5<5;a5++){var an=-PI/2+a5*TAU/5;st5.push([sx+Math.cos(an)*9,sy+Math.sin(an)*6],[sx+Math.cos(an+PI/5)*3.4,sy+Math.sin(an+PI/5)*2.4]);}LY(s,sol,st5,1,40);}
  underwater(s,R,sol,bed);return s;});

S('Polecat peering from a log',['Masked Face','Out of the Hollow','Dusk in the Copse','Bandit Eyes','Nose First'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),cy=gy-RR(R,26,30),lr=RR(R,26,30),lx=f>0?RR(R,120,140):RR(R,160,180);
  var endX=f>0?lx:300-lx;var hc=[endX+f*RR(R,6,10),cy-4];
  // head: wide cheeks, mask band, white muzzle, small round ears
  var i0=s.length,j0=sol.length;
  [-1,1].forEach(function(k){LY(s,sol,arc(hc[0]+k*10,hc[1]-12,5,5,PI,TAU).concat([[hc[0]+k*10+5,hc[1]-12]]),0);});
  var face=blob([[hc[0]-16,hc[1]-6],[hc[0]-8,hc[1]-14],[hc[0]+8,hc[1]-14],[hc[0]+16,hc[1]-6],[hc[0]+10,hc[1]+10],[hc[0],hc[1]+16],[hc[0]-10,hc[1]+10]],5);
  LY(s,sol,EP(hc[0],hc[1]+11,2.6,1.8),1,0);s.push([[hc[0],hc[1]+13],[hc[0]-3,hc[1]+15]]);s.push([[hc[0],hc[1]+13],[hc[0]+3,hc[1]+15]]);
  [-1,1].forEach(function(k){eye(s,hc[0]+k*6.5,hc[1]-1,1.8);});
  var mask=[[hc[0]-16,hc[1]-4],[hc[0]-4,hc[1]-6],[hc[0],hc[1]-3],[hc[0]+4,hc[1]-6],[hc[0]+16,hc[1]-4],[hc[0]+11,hc[1]+5],[hc[0]+3,hc[1]+5],[hc[0],hc[1]+2],[hc[0]-3,hc[1]+5],[hc[0]-11,hc[1]+5]];clipIn(s,[hatch(mask,1.1,20)],face,sol.slice());
  LY(s,sol,face,0);LY(s,sol,[[hc[0]-14,hc[1]+4],[hc[0]-12,hc[1]+20],[hc[0]+12,hc[1]+20],[hc[0]+14,hc[1]+4]],1.4,f*60);
  // paws on the log rim
  [-1,1].forEach(function(k){LY(s,sol,EP(hc[0]+k*10,cy+lr*0.35+2,4.4,3),1,0);});var KS=RR(R,1.5,1.7);for(var q=i0;q<s.length;q++)s[q]=scaleAbout(s[q],hc[0],cy+lr*0.4,KS);for(var q2=j0;q2<sol.length;q2++)sol[q2]=scaleAbout(sol[q2],hc[0],cy+lr*0.4,KS);
  var x1=f>0?lx+150:4,x0=f>0?296:300-lx-150;
  var body=f>0?[[lx,cy-lr],[296,cy-lr],[296,cy+lr],[lx,cy+lr]]:[[4,cy-lr],[300-lx,cy-lr],[300-lx,cy+lr],[4,cy+lr]];
  var endE=EP(endX,cy,lr*0.45,lr);LY(s,sol,endE.map(function(p){return p;}),0);s.push(EP(endX,cy,lr*0.3,lr*0.7).concat([[endX+lr*0.3,cy]]));behind(s,[hatch(EP(endX,cy,lr*0.3,lr*0.7),1.2,0)],sol.slice(0,-1).concat([]));
  var bk=[];for(var y=cy-lr+4;y<cy+lr;y+=RR(R,4.2,5))bk.push(wave(f>0?endX:4,f>0?296:endX,y,0.9,RR(R,12,20),y));clipIn(s,[serp(bk)],body,sol.slice());LY(s,sol,body,0);
  var bg=[];return forestBG(s,R,bg,sol,gy);});

S('Fennel in flower',['Umbels in August','Yellow Parasols','Feathered Leaves','Aniseed Air','Tall in the Border'],function(R){
  var s=[],sol=[],gy=RR(R,178,184),n=RI(R,3,5);
  for(var i=0;i<n;i++){var x=40+(i+RR(R,0.2,0.8))*220/n,ty=RR(R,30,70),c=[x+RR(R,-10,10),ty],rays=RI(R,8,10),rr=RR(R,22,30);
    var um=[c];for(var k=0;k<rays;k++){var a=-PI+0.2+k/(rays-1)*(PI-0.4),u=[c[0]+Math.cos(a)*rr,c[1]+Math.sin(a)*rr*0.55-6],r2=RR(R,5,7);
      um.push(u);for(var j=0;j<7;j++){var b2=-PI+0.3+j/6*(PI-0.6);um.push([u[0]+Math.cos(b2)*r2,u[1]+Math.sin(b2)*r2],u);}um.push(c);}
    LS(s,sol,um);
    var st=[c,[x+RR(R,-6,6),(ty+gy)/2],[x,gy]];LY(s,sol,tube(curve(st,6),function(u){return 1.6+u*1.4;}).P,0);
    for(var l=0;l<RI(R,2,3);l++){var p=lerp(st[1],st[2],0.2+l*0.3),d2=l%2?1:-1;LS(s,sol,plume([p,[p[0]+d2*18,p[1]-12],[p[0]+d2*34,p[1]-6]],7,2));}}
  var bg=[];var fy=gy-RR(R,40,50);bg.push(comb(4,296,gy,gy-fy,RR(R,9,11)));bg.push([[4,fy+6],[296,fy+6]]);bg.push([[4,fy+26],[296,fy+26]]);
  return outdoorG(s,R,sol,gy,bg);});

S('Vanilla orchid on a vine',['Pods to Come','One Morning Bloom','Climbing the Trunk','Green Beans Hanging','Hand-Pollinated'],function(R){
  var s=[],sol=[],f=sgn(R),tx=150-f*RR(R,30,50),tw=RR(R,26,32);
  var v=[];for(var y=196;y>4;y-=18)v.push([tx+f*tw*0.2+Math.sin(y/26)*tw*1.4,y]);var vc=curve(v,6);
  // flowers
  for(var i=0;i<RI(R,2,3);i++){var p=vc[Math.floor(vc.length*(0.25+i*0.25))],fc=[p[0]+f*RR(R,34,46),p[1]-RR(R,6,16)];
    LS(s,sol,[p,fc]);var lip=blob([[fc[0],fc[1]-5],[fc[0]+f*12,fc[1]-6],[fc[0]+f*16,fc[1]+2],[fc[0]+f*10,fc[1]+8],[fc[0],fc[1]+5]],4);LY(s,sol,lip,0);clipIn(s,[hatch(lip,1.4,f*30)],RP(fc[0]-20,fc[1],fc[0]+20,fc[1]+10));s.push(arc(fc[0]+f*12,fc[1]+1,3,2.4,0,PI));
    for(var k=0;k<5;k++){var a=-PI/2+(k-2)*0.62+(f<0?PI:0)*0,tip=[fc[0]+Math.cos(a+(f>0?0.3:-0.3))*26,fc[1]+Math.sin(a)*22];LY(s,sol,lens(fc,tip,4.4),0);s.push([fc,lerp(fc,tip,0.8)]);}}
  // pods
  var pp=vc[Math.floor(vc.length*0.62)];for(var j=0;j<RI(R,3,5);j++){var s0=[pp[0]+f*4+j*f*5,pp[1]+2];LY(s,sol,tube(curve([s0,[s0[0]+f*2,s0[1]+20],[s0[0]-f*2,s0[1]+RR(R,38,48)]],5),function(u){return 2.2*(1-u*0.4);}).P,1,90);}
  // thick leaves alternate
  for(var t=0.1;t<0.95;t+=0.12){var q=vc[Math.floor(t*(vc.length-1))],d=Math.round(t*8)%2?1:-1,L=lens(q,[q[0]+d*RR(R,30,38),q[1]-RR(R,4,12)],RR(R,8,10));LY(s,sol,L,0);s.push([q,lerp(q,[q[0]+d*34,q[1]-8],0.9)]);}
  LY(s,sol,tube(vc,function(){return 2.4;}).P,0);
  var T=RP(tx-tw,4,tx+tw,196);var bk=[],dd=1;for(var x=tx-tw+3;x<tx+tw;x+=RR(R,4.5,5.5)){var w=[];for(var y2=4;y2<=196;y2+=4)w.push([x+1.2*Math.sin(y2/9+x),y2]);if(dd<0)w.reverse();A(bk,w);dd=-dd;}
  clipIn(s,[bk],T,sol.slice());LY(s,sol,T,0);
  var bg=[];
  bg.push(rows(4,296,6,196,RR(R,7,8.5)));behind(s,bg,sol);return s;});

S('Flax in bloom',['Blue for a Morning','Linen Field','Five Petals Each','Slender Stems','Petals Gone by Noon'],function(R){
  var s=[],sol=[],gy=RR(R,108,118);
  var fl=[];for(var i=0;i<RI(R,8,10);i++){var x=RR(R,16,284),y=RR(R,40,gy+30);fl.push([x,y]);}
  fl.sort(function(a,b){return b[1]-a[1];});
  fl.forEach(function(c,i){var r=RR(R,9,13)*(0.7+0.4*(c[1]/150));var P=[];for(var k=0;k<5;k++){var a=k*TAU/5+R();A(P,arc(c[0]+Math.cos(a)*r*0.55,c[1]+Math.sin(a)*r*0.55*0.85,r*0.5,r*0.45*0.85,a-1.6,a+1.6));}
    LY(s,sol,EP(c[0],c[1],2.2,2),1,0);var vn=[],d=1;for(var k2=0;k2<10;k2++){var a2=k2*TAU/10;if(d>0)vn.push(c,[c[0]+Math.cos(a2)*r*0.85,c[1]+Math.sin(a2)*r*0.75]);else vn.push([c[0]+Math.cos(a2)*r*0.85,c[1]+Math.sin(a2)*r*0.75],c);d=-d;}
    clipIn(s,[vn],P,sol.slice());LY(s,sol,P,0);
    LS(s,sol,curve([[c[0],c[1]+r*0.5],[c[0]+RR(R,-6,6),(c[1]+196)/2],[c[0]+RR(R,-10,10),196]],6));
    var b=[c[0]+RR(R,-3,3),c[1]+RR(R,16,30)];LS(s,sol,[[b[0],b[1]],[b[0]+sgn(R)*10,b[1]-6]]);});
  var bg=[];bg.push([[4,gy],[296,gy]]);var p=[],d3=1;for(var y=gy+5;y<196;y+=RR(R,5,6.5)){var w=[];for(var x=4;x<=296;x+=4)w.push([x,y+(x%8?-1.2:1.2)]);if(d3<0)w.reverse();A(p,w);d3=-d3;}bg.push(p);
  hills(bg,R,gy-2,RR(R,12,22),4);return fin2(s,R,bg,sol,gy-3);});


// ---- batch 41 chunk B: plants, kitchen and objects ----
// one-stroke burst of rays from c, angles a0..a1, length L (with small jitter), as a mop head
function burst41(R,c,a0,a1,n,L,ry){var p=[c];for(var i=0;i<n;i++){var a=a0+(a1-a0)*i/(n-1),l=L*RR(R,0.8,1.1);p.push([c[0]+Math.cos(a)*l,c[1]+Math.sin(a)*l*(ry||1)],c);}return p;}
// five-petal pinwheel flower (frangipani style) at c, radius r, rotation a
function pinwheel41(s,sol,c,r,a,dir){var o=sol.slice(),st=[circle(c[0],c[1],r*0.18)];for(var k=0;k<5;k++){var t=a+k*TAU/5,b=[c[0]+Math.cos(t)*r*0.15,c[1]+Math.sin(t)*r*0.15],tip=[c[0]+Math.cos(t+dir*0.5)*r,c[1]+Math.sin(t+dir*0.5)*r];
  st.push(quad(b,[c[0]+Math.cos(t-dir*0.3)*r*1.05,c[1]+Math.sin(t-dir*0.3)*r*1.05],tip,8).concat(quad(tip,[c[0]+Math.cos(t+dir*0.6)*r*0.45,c[1]+Math.sin(t+dir*0.6)*r*0.45],b,6).slice(1)));}
  behind(s,st.map(function(p){return p.concat([p[1]]);}),o);sol.push(EP(c[0],c[1],r*0.98,r*0.98));}
// round leaf with veins from an off-centre point (nasturtium)
function shield41(s,sol,c,r){var P=EP(c[0],c[1],r,r*0.9),h=[c[0]+r*0.1,c[1]+r*0.05],v=[h];for(var k=0;k<9;k++){var a=k*TAU/9;v.push([c[0]+Math.cos(a)*r*0.96,c[1]+Math.sin(a)*r*0.86],h);}clipIn(s,[v],P,sol.slice());LY(s,sol,P,0);return P;}

S('Papyrus by a river',['Heads Like Brooms','Reeds of the Delta','Paper Before Paper','Green Fireworks','Wind on the Water'],function(R){
  var s=[],sol=[],wy=RR(R,138,146),n=RI(R,5,7);
  for(var i=0;i<n;i++){var x=20+(i+RR(R,0.1,0.9))*260/n,h=RR(R,90,124),lean=RR(R,-14,14),hd=[x+lean,wy-h];
    LS(s,sol,burst41(R,hd,-PI*0.98,-PI*0.02,RI(R,15,19),RR(R,24,32),0.85));LS(s,sol,burst41(R,hd,PI*0.05,PI*0.95,7,RR(R,12,16),0.6));
    LY(s,sol,[[hd[0]-3,hd[1]],[hd[0]+3,hd[1]],[hd[0]+1,hd[1]+8],[hd[0]-1,hd[1]+8]],0);
    LY(s,sol,tube(curve([[hd[0],hd[1]+8],[x+lean*0.4,wy-h*0.4],[x,wy+RR(R,4,10)]],6),function(u){return 1.2+u*0.8;}).P,0);}
  var bk=[[4,wy+16],[60,wy+8],[130,wy+14],[200,wy+6],[296,wy+12],[296,196],[4,196]];LY(s,sol,bk,RR(R,3,3.6),RR(R,10,25));
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,196,RR(R,5,6),1));bg.push(rush(RR(R,20,60),wy,30,0.2));hills(bg,R,wy-1,RR(R,8,14),0);
  return fin2(s,R,bg,sol,wy-2);});

S('Horsetails by a ditch',['Jointed Stems','Older Than Trees','Whorls and Collars','Ditch in June','Bottle-Brush Green'],function(R){
  var s=[],sol=[],gy=RR(R,150,156),n=RI(R,5,6);
  for(var i=0;i<n;i++){var x=24+(i+RR(R,0.15,0.85))*252/n,h=RR(R,90,130),lean=RR(R,-8,8),top=[x+lean,gy-h],fert=R()<0.3;
    var st=curve([top,[x+lean*0.5,gy-h*0.5],[x,gy]],10);LY(s,sol,tube(st,function(u){return 1.4+u*1.0;}).P,0);
    var col=[],d=1;for(var j=5;j<st.length-4;j+=5){var p=st[j],L=fert?0:RR(R,10,18)*(1-j/st.length*0.4);if(d>0)col.push([p[0]-2.6,p[1]],[p[0]+2.6,p[1]]);else col.push([p[0]+2.6,p[1]],[p[0]-2.6,p[1]]);d=-d;
      if(L){var w=[p],m=4;for(var k=0;k<m;k++){var a=PI*0.15+k/(m-1)*PI*0.7;w.push([p[0]-Math.cos(a)*L*1.3,p[1]+Math.sin(a)*L*0.5+4],p);}w.push([p[0],p[1]+1.5]);LS(s,sol,w);}}
    s.push(col);if(fert){var cn=EP(top[0],top[1]-6,3.4,8);clipIn(s,[scallopRows(top[0]-4,top[0]+4,top[1]-14,top[1]+2,2.6,2)],cn);LY(s,sol,cn,0);}}
  var dy=gy+RR(R,14,18),D=[[4,dy],[296,dy],[296,196],[4,196]];var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(tufts(4,296,gy,RR(R,4,7),R));
  bg.push(rows(4,296,gy+3,dy-3,3.2));bg.push([[4,dy],[296,dy]]);bg.push(waterS(R,4,296,dy+4,196,RR(R,5,6),0.9));hills(bg,R,gy-2,RR(R,10,18),4);
  return fin2(s,R,bg,sol,gy-3);});

S('Frangipani branch',['Five Petals, Spun','Temple Tree','Scent After Rain','Waxy and White','Pinwheels in a Cluster'],function(R){
  var s=[],sol=[],f=sgn(R),b0=[f>0?4:296,RR(R,150,170)],fk=[150-f*RR(R,0,20),RR(R,104,114)];
  var tips=[[150+f*RR(R,40,70),RR(R,56,66)],[150-f*RR(R,40,70),RR(R,40,54)],[150+f*RR(R,100,120),RR(R,90,100)]];
  tips.forEach(function(t,i){var n=3;for(var k=0;k<n;k++){var a=-PI/2+(k-(n-1)/2)*0.9+RR(R,-0.1,0.1),c=[t[0]+Math.cos(a)*RR(R,18,26),t[1]+Math.sin(a)*RR(R,12,20)];pinwheel41(s,sol,c,RR(R,14,17),R()*TAU,f);}
    for(var k2=0;k2<RI(R,4,5);k2++){var a2=PI*0.1+k2*0.55*sgn(R)+(i%2?PI*0.4:0),tip=[t[0]+Math.cos(a2)*RR(R,40,52),t[1]+Math.sin(a2)*RR(R,26,36)+10];var L=lens([t[0],t[1]+6],tip,RR(R,8,10));
      var b0=[t[0],t[1]+6],v=[b0];for(var q=1;q<6;q++){var m=lerp(b0,tip,q/6.5),m2=lerp(b0,tip,q/6.5+0.1),nx=-(tip[1]-b0[1])*0.12,ny=(tip[0]-b0[0])*0.12;v.push(m,[m2[0]+nx,m2[1]+ny],m,[m2[0]-nx,m2[1]-ny],m);}v.push(tip);LY(s,sol,L,0);behind(s,[v],sol.slice(0,-1));}});
  [[b0,fk],[fk,tips[0]],[fk,tips[1]],[lerp(b0,fk,0.5),tips[2]]].forEach(function(seg,i){var m=lerp(seg[0],seg[1],0.5);bough(s,sol,R,[seg[0],[m[0]+RR(R,-8,8),m[1]+RR(R,-8,8)],[seg[1][0],seg[1][1]+6]],i?5:7,i?3.4:5,2.4);});
  rowsBG(s,sol,R);return s;});

S('Bougainvillea over a doorway',['Paper Flowers','Magenta Arch','Siesta Door','Whitewash and Blossom','The Blue Door Shut'],function(R){
  var s=[],sol=[],cx=150+RR(R,-30,30),gy=RR(R,176,182),dw=RR(R,26,30),dh=RR(R,82,92),wt=RR(R,48,58);
  var arch=[[cx-dw,gy]].concat(arc(cx,gy-dh,dw,dw*0.9,PI,TAU)).concat([[cx+dw,gy]]);
  // flowering mass over the top of the arch and down one side
  var side=sgn(R),pts=[[-dw-40,-dh+10],[-dw-24,-dh-dw-18],[0,-dh-dw-34],[dw+30,-dh-dw-18],[dw+46,-dh+18],[dw+38,-44],[dw+32,0],[dw+6,0],[dw+8,-dh+8],[dw*0.6,-dh-dw*0.75],[0,-dh-dw-4],[-dw*0.7,-dh-dw*0.72],[-dw-6,-dh+2],[-dw-22,-dh+22]].map(function(p){return [cx+side*p[0]+RR(R,-3,3),gy+p[1]+RR(R,-3,3)];});
  var M=blob(pts,4);M=billow(M,4,2.2);
  var br=[];for(var i=0;i<110;i++){var x=RR(R,cx-dw-48,cx+dw+48),y=RR(R,gy-dh-dw*1.8,gy);if(!pip([x,y],M))continue;br.push([x-2.2,y+1.4],[x,y-2.4],[x+2.2,y+1.4],[x-2.2,y+1.4]);}
  clipIn(s,[br],M);clipIn(s,[hatch(M,3.2,RR(R,30,60))],M);LY(s,sol,M,0);
  LS(s,sol,curve([[cx+side*(dw+8),gy],[cx+side*(dw+16),gy-30],[cx+side*(dw+10),gy-60]],5));
  // door planks, step, wall
  LY(s,sol,RP(cx-dw-6,gy,cx+dw+6,gy+5),0);
  clipIn(s,[zz(cx-dw,cx+dw,gy-dh-dw,gy,RR(R,6,7))],arch,sol.slice());LY(s,sol,EP(cx+dw*0.55,gy-dh*0.45,1.6,1.6),0);LY(s,sol,arch,0);
  var reveal=[[cx-dw-5,gy]].concat(arc(cx,gy-dh,dw+5,(dw+5)*0.9,PI,TAU)).concat([[cx+dw+5,gy]]);LY(s,sol,reveal,0);
  var W=RP(4,wt,296,gy);behind(s,[[[4,wt],[296,wt]],brickS(4,wt+RR(R,40,60),296,gy,RR(R,22,28),RR(R,9,11))],sol.slice());
  for(var w2=0;w2<2;w2++){var wx=w2?cx+RR(R,70,90):cx-RR(R,70,90);if(wx<30||wx>270)continue;var wy=gy-dh-RR(R,0,10);LY(s,sol,RP(wx-12,wy,wx+12,wy+24),0);behind(s,[zz(wx-12,wx+12,wy,wy+24,4)],sol.slice(0,-1));}
  sol.push(W);var bg=[];gnd(bg,R,gy+5);return fin2(s,R,bg,sol,wt-1);});

S('Nasturtiums on a wall',['Shields and Trumpets','Spilling Over','Orange on Old Brick','Peppery Leaves','Late Summer Tumble'],function(R){
  var s=[],sol=[],wt=RR(R,84,94),gy=RR(R,180,186);
  var lv=[];for(var i=0;i<RI(R,12,15);i++){var x=RR(R,14,286),y=wt+RR(R,-26,40)*(R()<0.6?1:0.5)+(Math.abs(x-150)<70?RR(R,0,40):0);lv.push([x,Math.min(gy-14,y)]);}
  lv.sort(function(a,b){return b[1]-a[1];});
  var fl=[];for(var j=0;j<RI(R,5,7);j++){var c=lv[Math.floor(R()*lv.length)];fl.push([c[0]+RR(R,-14,14),c[1]-RR(R,8,14)]);}
  fl.forEach(function(c){var a=RR(R,-0.6,0.6),P=[];for(var k=0;k<5;k++){var t=a+k*TAU/5;A(P,arc(c[0]+Math.cos(t)*5,c[1]+Math.sin(t)*4.5,5.2,4.6,t-1.4,t+1.4));}LY(s,sol,EP(c[0],c[1],1.8,1.8),0);clipIn(s,[hatch(EP(c[0],c[1],7,7),1.6,40)],P);LY(s,sol,P,0);
    LS(s,sol,[[c[0]+6,c[1]-2],[c[0]+12,c[1]-8],[c[0]+15,c[1]-6]]);});
  lv.forEach(function(c){var r=RR(R,9,14);shield41(s,sol,c,r);LS(s,sol,[[c[0]+r*0.1,c[1]+r*0.05],[c[0]+RR(R,-10,10),Math.min(gy,c[1]+r+RR(R,6,14))]]);});
  LY(s,sol,RP(4,wt-6,296,wt),1.4,0);var W=RP(4,wt,296,gy);behind(s,[brickS(4,wt,296,gy,RR(R,20,24),RR(R,8,9)),[[4,gy],[296,gy]]],sol.slice());sol.push(W);
  var bg=[];hills(bg,R,wt-7,RR(R,16,26),4);return fin2(s,R,bg,sol,wt-8);});

S('Edelweiss on a rock',['Woolly Stars','Above the Pasture','Grey-White and Small','High Cleft','Alpine Badge'],function(R){
  var s=[],sol=[],cx=150+RR(R,-20,20),ry=RR(R,128,136);
  var n=RI(R,3,4);for(var i=0;i<n;i++){var c=[cx+(i-(n-1)/2)*RR(R,42,52),ry-RR(R,40,64)+(i%2)*14],r=RR(R,18,22),m=RI(R,7,9);
    LY(s,sol,EP(c[0],c[1],r*0.28,r*0.28),0);s.push(spiral(c[0],c[1],0.5,r*0.22,2,0));
    for(var k=0;k<m;k++){var a=k*TAU/m+R()*0.3,tip=[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r*0.85];var L=lens([c[0]+Math.cos(a)*r*0.25,c[1]+Math.sin(a)*r*0.22],tip,r*0.18);LY(s,sol,L,0);}
    LY(s,sol,tube(curve([[c[0],c[1]+r*0.3],[c[0]+RR(R,-6,6),(c[1]+ry)/2],[cx+RR(R,-10,10),ry+4]],6),function(){return 1.4;}).P,0);
    for(var l=0;l<2;l++){var p=[c[0]+RR(R,-4,4),c[1]+r+12+l*10],d=l?1:-1;LY(s,sol,lens(p,[p[0]+d*16,p[1]-6],3),1,d*40);}}
  var rk=blob([[4,196],[4,ry+20],[60,ry+4],[cx-30,ry-4],[cx+40,ry+2],[230,ry-8],[296,ry+10],[296,196]],4);LY(s,sol,rk,RR(R,2.6,3),RR(R,50,70));
  s.push(curve([[cx-70,ry+6],[cx-62,ry+30],[cx-74,ry+60]],5));s.push(curve([[cx+80,ry+2],[cx+70,ry+26],[cx+86,ry+58]],5));
  var bg=[];peaks(bg,R,RR(R,90,100),RR(R,40,56),RI(R,3,4),2.2);hills(bg,R,ry-2,RR(R,16,24),3.6);return fin(s,R,bg,sol,90);});

S('Ratatouille in a baking dish',['Slices in a Spiral','Courgette, Aubergine, Tomato','Provence Supper','Out of the Oven','Overlapping Rounds'],function(R){
  var s=[],sol=[],cx=150+RR(R,-14,14),cy=RR(R,108,116),rx=RR(R,84,92),ry=rx*0.42,ty=cy+ry+16;
  // spoon resting across the rim
  var sp=[cx+rx*0.5,cy-ry*0.3];LY(s,sol,EP(sp[0],sp[1],10,6),1.4,20);LY(s,sol,tube([[sp[0]+8,sp[1]-3],[sp[0]+60,sp[1]-24]],function(u){return 2.2-u*0.4;}).P,1.6,60);
  // rings of slices
  var rings=[[0.78,RI(R,14,16)],[0.5,RI(R,10,12)],[0.22,5]];rings.forEach(function(rg,ri){for(var k=0;k<rg[1];k++){var a=k/rg[1]*TAU+ri*0.3,c=[cx+Math.cos(a)*rx*rg[0]*0.92,cy+Math.sin(a)*ry*rg[0]*0.92],r=RR(R,8,10);
    var P=EP(c[0],c[1],r,r*0.55);var kind=(k+ri)%3;if(kind===0)clipIn(s,[hatch(P,1.4,30)],RP(c[0]-r,c[1]-r,c[0]+r,c[1]-r*0.1),sol.slice());else if(kind===1)s.push(EP(c[0],c[1],r*0.6,r*0.32).concat([[c[0]+r*0.6,c[1]]]));else s.push([[c[0]-r*0.5,c[1]],[c[0]+r*0.5,c[1]]]);LY(s,sol,P,0);}});
  var rim=EP(cx,cy,rx,ry);LY(s,sol,EP(cx,cy,rx-6,ry-4),0);sol.pop();var side=[[cx-rx,cy]].concat(arc(cx,cy+12,rx,ry,PI,0).reverse().reverse()).concat([[cx+rx,cy]]);
  side=[[cx-rx,cy],[cx-rx+3,cy+12]].concat(arc(cx,cy+12,rx-3,ry,PI,0)).concat([[cx+rx,cy]]);LY(s,sol,rim,0);LY(s,sol,side,1.6,90);
  [-1,1].forEach(function(k){LY(s,sol,arc(cx+k*rx,cy+2,12,6,k>0?-PI/2:PI/2,k>0?PI/2:PI*1.5),0);});
  plateS(s,sol,cx+rx*0.2,ty+4,0.1);sol.pop();wallT(s,R,ty,sol);return s;});

S('Kugelhopf on a plate',['Fluted Crown','Sunday Ring','Almonds on the Ridges','Sugar Like Snow','Alsace Morning'],function(R){
  var s=[],sol=[],cx=150+RR(R,-16,16),ty=RR(R,156,162),pw=RR(R,72,80),py=ty-10,ch=RR(R,62,70),w0=RR(R,58,64),w1=RR(R,34,38);
  var top=py-ch;var n=RI(R,13,15);
  // ridges: curved flutes from base to the top ring, one stroke
  var fl=[],d=1;for(var i=1;i<n;i++){var t=i/n,xb=cx-w0*Math.cos(t*PI),xt=cx-w1*Math.cos(t*PI)*1.05;var c=quad([xb,py-4],[xb+(xb-cx)*0.12,py-ch*0.55],[xt,top+6],8);if(d<0)c.reverse();A(fl,c);d=-d;}
  var body=[[cx-w0,py-4]].concat(quad([cx-w0,py-4],[cx-w0*1.1,py-ch*0.5],[cx-w1,top+4],10).slice(1)).concat(arc(cx,top+4,w1,7,PI,TAU).slice(1)).concat(quad([cx+w1,top+4],[cx+w0*1.1,py-ch*0.5],[cx+w0,py-4],10).slice(1));
  // almonds on the crest, hole in the middle
  for(var k=0;k<7;k++){var a=PI+k/6*PI,p=[cx+Math.cos(a)*w1*0.8,top+4+Math.sin(a)*5];LY(s,sol,EP(p[0],p[1]-1,3,1.8),0);}
  LY(s,sol,EP(cx,top+3,9,3.4),1,0);clipIn(s,[fl],body,sol.slice());clipIn(s,[hatch(body,1.8,70)],RP(cx+w0*0.35,top,cx+w0+6,py),sol.slice());LY(s,sol,body,0);
  LY(s,sol,EP(cx,py-2,w0+6,5),0);var pl=EP(cx,py+2,pw,9);LY(s,sol,pl,0);s.push(EP(cx,py+1,pw*0.75,6).concat([[cx+pw*0.75,py+1]]));
  LY(s,sol,[[cx-14,py+10],[cx+14,py+10],[cx+20,ty],[cx-20,ty]],1.6,90);
  var kx=cx+RR(R,90,110)*sgn(R);LY(s,sol,[[kx-30,ty-4],[kx+30,ty-12],[kx+31,ty-9],[kx-29,ty-1]],0);
  wallT(s,R,ty,sol);return s;});

S('Naan in a tandoor',['Slapped to the Wall','Clay Oven, Glowing','Bread From the Fire','Blistered and Hot','Charcoal Below'],function(R){
  var s=[],sol=[],cx=150+RR(R,-30,0),gy=RR(R,170,176),w=RR(R,52,58),h=RR(R,86,96),top=gy-h,f=sgn(R);
  // rod and stack of naan
  var nx=cx+f*RR(R,96,110);for(var i=0;i<RI(R,3,4);i++){var y=gy-6-i*6,P=blob([[nx-30,y],[nx-16,y-6],[nx+20,y-5],[nx+34,y-1],[nx+18,y+3],[nx-18,y+3]],4);LY(s,sol,P,0);spots(s,P,R,3,1.6,0);}
  LY(s,sol,tube([[cx-f*20,top-50],[cx+f*10,top+40]],function(){return 1.4;}).P,0);LY(s,sol,tube([[cx-f*24,top-56],[cx-f*20,top-50]],function(){return 3;}).P,1,0);
  // mouth with naan inside on the far wall
  var mouth=EP(cx,top,w*0.62,10);var nn=blob([[cx-16,top-2],[cx,top-7],[cx+16,top-3],[cx+6,top+4],[cx-10,top+4]],4);
  LY(s,sol,nn,1.2,30);clipIn(s,[hatch(mouth,1.2,0)],mouth,sol.slice());LY(s,sol,mouth,0);
  var body=[[cx-w*0.62,top]].concat(quad([cx-w*0.62,top],[cx-w*1.25,top+h*0.45],[cx-w,gy],10).slice(1)).concat([[cx+w,gy]]).concat(quad([cx+w,gy],[cx+w*1.25,top+h*0.45],[cx+w*0.62,top],10).slice(1));
  var bands=[],d=1;for(var y2=top+12;y2<gy;y2+=RR(R,12,14)){if(d>0)bands.push([cx-w*1.3,y2],[cx+w*1.3,y2]);else bands.push([cx+w*1.3,y2],[cx-w*1.3,y2]);d=-d;}
  clipIn(s,[bands],body,sol.slice());clipIn(s,[hatch(body,1.8,f*70)],RP(f>0?cx+w*0.3:cx-w*1.3,top,f>0?cx+w*1.3:cx-w*0.3,gy),sol.slice());LY(s,sol,body,0);
  var ash=arc(cx,gy-14,w*0.3,10,PI,TAU);LY(s,sol,ash.concat([ash[0]]),1.2,90);
  var bg=[];bg.push(brickS(4,4,296,gy-24,RR(R,22,26),RR(R,10,12)));bg.push([[4,gy-24],[296,gy-24]]);floorS(bg,R,gy,RI(R,12,16));behind(s,bg,sol);return s;});

S('Dosa on a griddle',['Crisp and Rolled','Thin as Paper','Breakfast at the Stall','Chutney Waiting','Iron and Batter'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),cy=RR(R,110,118),rx=RR(R,96,104),ry=rx*0.36,ty=cy+ry+20,f=sgn(R);
  // rolled dosa cone across the griddle
  var a=[cx-f*rx*0.7,cy+4],b=[cx+f*rx*0.75,cy-10];var cone=[[a[0],a[1]-3],[b[0],b[1]-16],[b[0]+f*6,b[1]],[a[0],a[1]+3]];
  var sp=[],d=1;for(var t=0.08;t<1;t+=0.07){var p=lerp(a,b,t),hh=3+13*t;sp.push(d>0?[p[0],p[1]-hh]:[p[0],p[1]+hh*0.1],d>0?[p[0]+f*4,p[1]+hh*0.1]:[p[0]+f*4,p[1]-hh]);d=-d;}
  clipIn(s,[sp],cone);LY(s,sol,cone,0);LY(s,sol,EP(b[0]+f*3,b[1]-8,5,9),1.2,0);
  // ladle in a bowl of batter beside, chutney bowls in front
  var bx=cx-f*(rx+20),by=ty-4;LY(s,sol,tube([[bx,by-22],[bx-f*30,by-60]],function(){return 1.6;}).P,0);LY(s,sol,EP(bx,by-20,9,3),0);var bw=[[bx-18,by-20],[bx+18,by-20],[bx+14,by],[bx-14,by]];LY(s,sol,bw,1.6,90);
  for(var k=0;k<3;k++){var x=cx+(k-1)*RR(R,40,46),y=ty+RR(R,10,16),r=RR(R,12,15);LY(s,sol,EP(x,y-6,r,4),0);LY(s,sol,[[x-r,y-6]].concat(arc(x,y-6,r,r*0.6,PI,0).reverse()).concat([[x+r,y-6]]),1.4,k*40);}
  // griddle
  var G=EP(cx,cy,rx,ry);clipIn(s,[hatch(G,2.2,0)],G,sol.slice());LY(s,sol,G,0);LY(s,sol,[[cx-rx,cy],[cx-rx+2,cy+7]].concat(arc(cx,cy+7,rx-2,ry,PI,0)).concat([[cx+rx,cy]]),1.4,90);
  [-1,1].forEach(function(k){LY(s,sol,arc(cx+k*rx*1.02,cy,10,5,k>0?-PI/2:PI/2,k>0?PI/2:PI*1.5),0);});
  wallT(s,R,ty,sol);return s;});

S('Taiyaki on a rack',['Fish of Batter','Bean Paste Inside','Warm From the Iron','Three Swim Left','Street Snack'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),ry=RR(R,126,134),f=sgn(R);
  for(var i=0;i<3;i++){var x=cx+(i-1)*RR(R,66,72),y=ry-RR(R,18,24)-(i%2)*8,L=RR(R,30,34);var n=[x+f*L,y],tl=[x-f*L*0.7,y+RR(R,-2,2)];
    var F=fishP(n,tl,RR(R,17,19),0.55);eye(s,n[0]-f*9,y-4,2.4);s.push(arc(n[0]-f*4,y+3,4,3,f>0?0.2:PI-1.6,f>0?1.6:PI-0.2));s.push(arc(n[0]-f*15,y,5,10,f>0?PI*0.6:-PI*0.4,f>0?PI*1.4:PI*0.4));
    clipIn(s,[scallopRows(x-L*1.2,x+L*0.2,y-18,y+18,6,4.5)],F.P,sol.slice());LY(s,sol,F.P,0);var T=tailF(tl,-f,0,16);clipIn(s,[fan(tl,T,2,0.9)],T);LY(s,sol,T,0);
    }
  // wire rack and its legs
  var R0=[[cx-120,ry],[cx+120,ry],[cx+114,ry+12],[cx-114,ry+12]];var g=[],d=1;for(var x2=cx-116;x2<cx+118;x2+=8){if(d>0)g.push([x2,ry],[x2-2,ry+12]);else g.push([x2-2,ry+12],[x2,ry]);d=-d;}clipIn(s,[g,[[cx-118,ry+6],[cx+118,ry+6]]],R0,sol.slice());LY(s,sol,R0,0);
  [-1,1].forEach(function(k){LY(s,sol,RP(cx+k*108-2,ry+12,cx+k*108+2,ry+22),0);});
  var ty=ry+22;  wallT(s,R,ty,sol);return s;});

S('Flan on a plate',['Caramel Running','Wobble Test','Custard and Burnt Sugar','After the Paella','Turned Out Whole'],function(R){
  var s=[],sol=[],cx=150+RR(R,-20,10),ty=RR(R,160,166),py=ty-12,w0=RR(R,52,58),w1=RR(R,38,42),h=RR(R,40,46),f=sgn(R);
  var top=py-h;
  // spoon and ramekin
  var sx=cx+f*RR(R,86,96);LY(s,sol,EP(sx,py+2,7,4),0);LY(s,sol,tube([[sx+f*5,py+2],[sx+f*44,py+8]],function(){return 1.6;}).P,0);
  var rk=cx-f*RR(R,92,102);LY(s,sol,EP(rk,ty-28,17,5),0);LY(s,sol,[[rk-17,ty-28],[rk+17,ty-28],[rk+15,ty-2],[rk-15,ty-2]],0);behind(s,[zz(rk-17,rk+17,ty-26,ty-3,3)],sol.slice(0,-1));
  // caramel: top ellipse dark, drips down the side, pool on plate
  var T=EP(cx,top,w1,6);LY(s,sol,T,1,0);
  var drips=[[cx-w1,top]];for(var k=0;k<=8;k++){var t=k/8,x=cx-w1+2*w1*t;drips.push([x,top+RR(R,6,16)*Math.sin(t*PI)+4]);}drips.push([cx+w1,top]);
  var D=drips.concat(arc(cx,top,w1,6,0,PI));LY(s,sol,D,1.1,30);
  var body=[[cx-w1,top],[cx+w1,top],[cx+w0,py],[cx-w0,py]];clipIn(s,[hatch(body,2.4,f*80)],RP(f>0?cx+w0*0.4:cx-w0,top,f>0?cx+w0:cx-w0*0.4,py),sol.slice());LY(s,sol,body,0);
  var pool=blob([[cx-w0-14,py],[cx-w0,py-3],[cx+w0,py-3],[cx+w0+16,py],[cx+w0,py+4],[cx-w0,py+4]],4);LY(s,sol,pool,1,0);
  plateS(s,sol,cx,py+2,RR(R,82,90));wallT(s,R,ty,sol);return s;});

S('Egg timer and eggs',['Three Minutes Exactly','Soft for Soldiers','Sand Running Out','Breakfast Clock','Two in Cups'],function(R){
  var s=[],sol=[],cx=150+RR(R,-14,14),ty=RR(R,160,166),f=sgn(R);
  // egg timer: two glass bulbs in a turned frame
  var tx=cx-f*RR(R,40,50),h=RR(R,76,84),tb=ty-6,tt=tb-h;LY(s,sol,RP(tx-24,tt-6,tx+24,tt),1.4,90);LY(s,sol,RP(tx-24,tb,tx+24,tb+6),1.4,90);
  [-1,1].forEach(function(k){var p=tx+k*20;LY(s,sol,lathe(p,[tt,tt+10,tt+h*0.5,tb-10,tb],[2,3,2.2,3,2]),0);});
  var g=[[tx-15,tt]].concat(curve([[tx-15,tt],[tx-12,tt+h*0.3],[tx-2,tt+h*0.5],[tx-12,tb-h*0.3],[tx-15,tb]],6).slice(1)).concat(curve([[tx+15,tb],[tx+12,tb-h*0.3],[tx+2,tt+h*0.5],[tx+12,tt+h*0.3],[tx+15,tt]],6));
  var sand=[[tx-14,tb],[tx+14,tb],[tx+8,tb-12],[tx,tb-16],[tx-8,tb-12]];LY(s,sol,sand,1,0);LY(s,sol,[[tx-8,tt+h*0.32],[tx+8,tt+h*0.32],[tx+1,tt+h*0.48],[tx-1,tt+h*0.48]],1,0);s.push([[tx,tt+h*0.48],[tx,tb-16]]);LY(s,sol,g,0);
  // two egg cups with eggs, toast soldiers
  for(var i=0;i<2;i++){var ex=cx+f*(RR(R,20,30)+i*RR(R,44,50)),eb=ty-26;var egg=EP(ex,eb-14,13,17);var cut=i===0&&R()<0.6;
    if(cut){LY(s,sol,EP(ex,eb-18,10,3),0);LY(s,sol,EP(ex,eb-18,5,1.6),1,0);LY(s,sol,[[ex-12,eb-18]].concat(arc(ex,eb-14,13,17,PI*1.1,PI*1.9+PI*0)).slice(0,1).concat(arc(ex,eb-14,13,17,0.1,PI*0.9)).concat([[ex+12,eb-18]]),0);}
    else LY(s,sol,egg,0);
    var cup=[[ex-15,eb-6],[ex+15,eb-6],[ex+11,eb+4],[ex+6,eb+8],[ex+8,ty-2],[ex+14,ty],[ex-14,ty],[ex-8,ty-2],[ex-6,eb+8],[ex-11,eb+4]];LY(s,sol,cup,1.6,f*70);}
  var sx=cx+f*RR(R,112,124);for(var k=0;k<3;k++){var P=rot(RP(sx-4,ty-34,sx+4,ty),sx,ty,f*(0.1+k*0.18));LY(s,sol,P,0);behind(s,[hatch(P,1.6,f*30)],sol.slice(0,-1));}
  wallT(s,R,ty,sol);return s;});

S('Cake tins on a cooling rack',['Sponges Turned Out','Bake Sale Eve','Two Rounds, One Loaf','Still Warm','Before the Icing'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),ry=RR(R,140,146),f=sgn(R);
  // two sponges turned out on the rack, empty tins beside, loaf tin behind
  for(var i=0;i<2;i++){var x=cx+(i?1:-1)*RR(R,44,50),h=RR(R,22,26),r=RR(R,36,40);var top=EP(x,ry-h,r,9);LY(s,sol,top,0);
    var sd=[[x-r,ry-h],[x-r,ry]].concat(arc(x,ry,r,9,PI,0)).concat([[x+r,ry],[x+r,ry-h]]);var cr=[];for(var y=ry-h+4;y<ry;y+=3.6)cr.push(wave(x-r,x+r,y,0.8,6,y));clipIn(s,[serp(cr)],sd,sol.slice());LY(s,sol,sd,0);}
  var tx=cx+f*RR(R,112,122);LY(s,sol,EP(tx,ry-30,24,6),0);LY(s,sol,EP(tx,ry-30,20,4.6),0);sol.pop();LY(s,sol,[[tx-24,ry-30],[tx-24,ry-4]].concat(arc(tx,ry-4,24,6,PI,0)).concat([[tx+24,ry-4],[tx+24,ry-30]]),1.6,90);
  var lx=cx-f*RR(R,10,20),lt=ry-46;LY(s,sol,[[lx-50,lt],[lx+50,lt],[lx+44,lt+30],[lx-44,lt+30]],0);behind(s,[hatch([[lx-50,lt],[lx+50,lt],[lx+44,lt+30],[lx-44,lt+30]],2.2,0)],sol.slice(0,-1));LY(s,sol,[[lx-50,lt],[lx-54,lt-3],[lx+54,lt-3],[lx+50,lt]],0);
  // rack: grid ellipse-ish rectangle in perspective
  var RK=[[cx-110,ry-2],[cx+110,ry-2],[cx+118,ry+12],[cx-118,ry+12]];var gg=[],d=1;for(var x2=cx-112;x2<cx+116;x2+=7){if(d>0)gg.push([x2,ry-2],[x2+(x2-cx)*0.07,ry+12]);else gg.push([x2+(x2-cx)*0.07,ry+12],[x2,ry-2]);d=-d;}
  clipIn(s,[gg,[[cx-114,ry+5],[cx+114,ry+5]]],RK,sol.slice());LY(s,sol,RK,0);[-1,1].forEach(function(k){LY(s,sol,RP(cx+k*112-2,ry+12,cx+k*112+2,ry+20),0);});
  var ty=ry+20;var mx=cx-f*RR(R,110,124);var mitt=blob([[mx-12,ty-2],[mx-14,ty-28],[mx-4,ty-34],[mx+8,ty-30],[mx+14,ty-36],[mx+20,ty-30],[mx+14,ty-2]],4);LY(s,sol,mitt,0);behind(s,[rows(mx-16,mx+22,ty-34,ty-2,3.4)],sol.slice(0,-1));
  wallT(s,R,ty,sol);return s;});

S('Pan pipes on a cloth',['Breath Across Reeds','Graduated Tubes','Mountain Tune','Bound With Cord','Twelve Notes'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),cy=RR(R,90,100),n=RI(R,10,12),f=sgn(R),ang=f*RR(R,0.12,0.22);
  var tw=RR(R,8.6,9.4),x0=cx-n*tw/2,top=cy-36,i0=s.length,j0=sol.length;
  for(var i=0;i<n;i++){var x=x0+i*tw,h=RR(R,0,2)+28+i*7*(f>0?1:1);var P=[[x,top],[x+tw,top],[x+tw,top+h],[x,top+h]];LY(s,sol,EP(x+tw/2,top,tw/2,2.2),0);LY(s,sol,P,0);
    s.push([[x+tw*0.7,top+4],[x+tw*0.7,top+h-3]]);var nodes=[],y=top+14;while(y<top+h-4){nodes.push(y);y+=RR(R,18,26);}nodes.forEach(function(y2){s.push([[x,y2],[x+tw,y2]]);});}
  var bandY=[top+10,top+22];bandY.forEach(function(y){LY(s,sol,RP(x0-2,y,x0+n*tw+2,y+4),1,90);});
  var cross=[],d=1;for(var k=0;k<=n;k++){var x=x0+k*tw;if(d>0)cross.push([x,bandY[0]],[x,bandY[1]+4]);else cross.push([x,bandY[1]+4],[x,bandY[0]]);d=-d;}s.push(cross);
  for(var q=i0;q<s.length;q++)s[q]=rotateAbout(s[q],cx,cy,ang);for(var q2=j0;q2<sol.length;q2++)sol[q2]=rotateAbout(sol[q2],cx,cy,ang);
  // woven cloth with stripes and fringe, on a table
  var ty=RR(R,150,156),C=[[24,ty-6],[276,ty-6],[288,196],[12,196]];var st=[],dd=1;for(var y3=ty-2;y3<196;y3+=RR(R,3,6)){if(dd>0)st.push([10,y3],[290,y3]);else st.push([290,y3],[10,y3]);dd=-dd;}
  clipIn(s,[st,zz(14,286,ty-6,196,RR(R,14,18))],C,sol.slice());LY(s,sol,C,0);wallT(s,R,ty-6,sol);return s;});

S('Saddle on a fence rail',['Tack Left to Air','Stirrups Hanging','Leather in the Sun','After the Ride','Paddock Rail'],function(R){
  var s=[],sol=[],cx=150+RR(R,-20,20),ry=RR(R,96,104),gy=RR(R,168,176),f=sgn(R);
  // stirrups and leathers on both sides
  [-1,1].forEach(function(k){var sx=cx+k*RR(R,22,28),top=ry+10,bot=ry+RR(R,52,62);LY(s,sol,RP(sx-2,top,sx+2,bot-8),0);var St=[[sx-8,bot]].concat(arc(sx,bot-8,8,9,PI,TAU)).concat([[sx+8,bot],[sx+9,bot+3],[sx-9,bot+3]]);LY(s,sol,St,0);s.push(arc(sx,bot-8,5,6,PI,TAU));});
  // girth hanging
  LY(s,sol,[[cx-6,ry+14],[cx+6,ry+14],[cx+8,ry+40],[cx-4,ry+44]],1.4,90);
  // saddle: seat curve, pommel, cantle, flap
  var seat=blob([[cx-f*52,ry-6],[cx-f*44,ry-24],[cx-f*30,ry-10],[cx,ry-6],[cx+f*30,ry-14],[cx+f*46,ry-28],[cx+f*54,ry-12],[cx+f*40,ry+6],[cx-f*40,ry+6]],6);
  var flap=blob([[cx-f*34,ry],[cx+f*34,ry],[cx+f*40,ry+30],[cx+f*20,ry+42],[cx-f*24,ry+42],[cx-f*40,ry+30]],5);
  clipIn(s,[hatch(seat,1.8,f*20)],seat,sol.slice());s.push(curve([[cx-f*38,ry-12],[cx,ry-2],[cx+f*36,ry-16]],6));LY(s,sol,seat,0);
  var stch=[];for(var t=0;t<1;t+=0.04){var p=[cx-f*30+f*60*t,ry+36-Math.sin(t*PI)*4];stch.push(p,[p[0]+f*1.2,p[1]]);}clipIn(s,[stch,hatch(flap,2.6,f*-70)],flap,sol.slice());LY(s,sol,flap,0);
  // fence: rails and posts, one-stroke
  var bg=[],p1=cx-RR(R,100,120),p2=cx+RR(R,96,120);[p1,p2].forEach(function(px){if(px>8&&px<292){LY(s,sol,RP(px-5,ry-20,px+5,gy),2,90);}});
  LY(s,sol,RP(4,ry,296,ry+8),1.6,0);LY(s,sol,RP(4,ry+38,296,ry+46),1.6,0);
  // bridle on the post
  var bx=(p1>8?p1:p2);LS(s,sol,curve([[bx,ry-14],[bx+12,ry+10],[bx+8,ry+34],[bx-6,ry+40],[bx-10,ry+16],[bx,ry-14]],6));
  plain2(s,R,bg,sol,gy,RR(R,14,22));return s;});


// ---- batch 41 chunk C: harbour, fair, places and weather ----
// mesh of diamonds clipped into P (two one-stroke serpentines)
function mesh41(s,sol,P,g){var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  var a=[],b=[],d=1,H=y1-y0;for(var x=x0-H;x<x1;x+=g){var l=[[x,y1],[x+H,y0]],m=[[x+H,y1],[x,y0]];if(d<0){l.reverse();m.reverse();}A(a,l);A(b,m);d=-d;}clipIn(s,[a,b],P,sol.slice());return s;}
// glass ball with a highlight, netted
function gball41(s,sol,c,r,g){var P=EP(c[0],c[1],r,r);LY(s,sol,arc(c[0]-r*0.35,c[1]-r*0.35,r*0.35,r*0.3,PI*1.05,PI*1.7),0);mesh41(s,sol,P,g);LY(s,sol,P,0);return P;}

S("Ship's figurehead",['Lion at the Bow','Carved to Face the Sea','Under the Bowsprit','Gilt and Salt','Leading the Way'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,150,158),bx=150+f*RR(R,40,60);
  var hc=[bx+f*10,RR(R,84,92)];
  // lion head: muzzle, eye, mane of scallop rings
  LY(s,sol,[[hc[0]+f*10,hc[1]+4],[hc[0]+f*22,hc[1]+6],[hc[0]+f*22,hc[1]+14],[hc[0]+f*10,hc[1]+16]],1.2,0);
  LY(s,sol,EP(hc[0]+f*4,hc[1]-4,2.4,2),0);s.push([[hc[0]+f*22,hc[1]+10],[hc[0]+f*14,hc[1]+12]]);
  var face=EP(hc[0]+f*6,hc[1]+4,15,17);LY(s,sol,face,0);
  for(var r=24;r<=40;r+=8){var m=scallop(hc[0]-f*2,hc[1]+4,r,r*0.95,14,0.12);m.pop();LY(s,sol,m,r>30?1.6:0,f*40);}
  // body: scrolled trailboards down to the stem
  var tb=[[hc[0]-f*20,hc[1]+30],[hc[0]+f*18,hc[1]+40],[hc[0]+f*14,wy-30],[hc[0]-f*30,wy-24]];LY(s,sol,tb,0);s.push(spiral(hc[0]-f*4,wy-40,1,8,2,0));behind(s,[spiral(hc[0]+f*6,hc[1]+50,1,6,1.6,0)],sol.slice(0,-1));
  // bowsprit and stays
  var bs=[[hc[0]-f*40,hc[1]-30],[f>0?296:4,RR(R,20,34)]];LY(s,sol,tube(bs,function(u){return 4-u*1.6;}).P,1.6,f*-20);
  LS(s,sol,[bs[1],[hc[0]+f*10,wy-4]]);LS(s,sol,[lerp(bs[0],bs[1],0.6),[hc[0]+f*24,wy-8]]);
  // hull: bow curve and planks
  var H=[[f>0?4:296,hc[1]-46],[hc[0]-f*44,hc[1]-44]].concat(curve([[hc[0]-f*44,hc[1]-44],[hc[0]-f*16,hc[1]+20],[hc[0]-f*20,wy+6]],8).slice(1)).concat([[f>0?4:296,wy+6]]);
  var pl=[],d=1;for(var y=hc[1]-40;y<wy+6;y+=RR(R,7,8)){if(d>0)pl.push([f>0?4:296,y],[hc[0],y]);else pl.push([hc[0],y],[f>0?4:296,y]);d=-d;}
  clipIn(s,[pl,hatch(RP(4,wy-30,296,wy+6),2,0)],H,sol.slice());LY(s,sol,H,0);
  for(var k=0;k<3;k++){var px=hc[0]-f*(70+k*44);if(px>8&&px<292)LY(s,sol,EP(px,hc[1]-10,6,6),1,0);}
  var bg=[];return seaSky(s,R,bg,sol,wy);});

S('Rope ladder down a hull',['Climb Aboard','Tarred Hemp, Oak Rungs','Pilot Coming Up','Side of the Ship','Swell at the Foot'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,160,166),top=RR(R,22,30),lx=150+f*RR(R,-10,20);
  // dinghy at the foot
  var bx=lx+f*RR(R,10,30),by=wy-2;var boat=[[bx-48,by-12],[bx+48,by-12],[bx+36,by+6],[bx-40,by+6]];LY(s,sol,[[bx-48,by-12],[bx+48,by-12],[bx+48,by-15],[bx-48,by-15]],0);LY(s,sol,boat,0);behind(s,[rows(bx-46,bx+46,by-9,by+4,3.6)],sol.slice(0,-1));
  LY(s,sol,tube([[bx+f*20,by-14],[bx+f*60,by-40]],function(){return 1.6;}).P,0);
  // ladder: two ropes and rungs
  var sway=RR(R,-8,8),L1=curve([[lx-12,top],[lx-12+sway,(top+wy)/2],[lx-10+sway*1.6,by-16]],8),L2=curve([[lx+12,top],[lx+12+sway,(top+wy)/2],[lx+14+sway*1.6,by-16]],8);
  for(var i=2;i<L1.length-1;i+=2){var a=L1[i],b=L2[i];LY(s,sol,[[a[0]-2,a[1]-1.6],[b[0]+2,b[1]-1.6],[b[0]+2,b[1]+1.6],[a[0]-2,a[1]+1.6]],0);}
  LS(s,sol,L1);LS(s,sol,L2);
  // hull: plates with rivets, portholes, rail
  var H=RP(4,top,296,wy);LY(s,sol,RP(4,top-6,296,top),1.4,0);
  for(var k=0;k<RI(R,3,4);k++){var px=40+k*80+RR(R,-10,10);if(Math.abs(px-lx)<30)continue;LY(s,sol,EP(px,top+30,8,8),0);s.push(EP(px,top+30,5,5).concat([[px+5,top+30]]));}
  var pl=[];for(var y=top+14;y<wy;y+=RR(R,22,26))pl.push([[4,y],[296,y]]);var rv=[],d=1;for(var x=24;x<296;x+=RR(R,40,46)){if(d>0)rv.push([x,top],[x,wy]);else rv.push([x,wy],[x,top]);d=-d;}
  clipIn(s,pl.concat([rv,hatch(RP(4,top,296,wy),RR(R,8.5,9.5),f*12)]),H,sol.slice());LY(s,sol,H,0);
  var bg=[];bg.push(waterS(R,4,296,wy+4,196,RR(R,5,6),1.1));bg.push([[4,wy],[296,wy]]);behind(s,bg,sol);return sky2(s,R,top-7,sol);});

S('Windbreak on a beach',['Striped Shelter','Sandy Sandwiches','Out of the Wind','Deckchair Optional','August Bank'],function(R){
  var s=[],sol=[],gy=RR(R,150,158),wy=RR(R,98,106),f=sgn(R),cx=150+f*RR(R,-20,10);
  // bucket and spade in front
  var bx=cx+f*RR(R,70,90),bb=gy+RR(R,22,28);LY(s,sol,EP(bx,bb-24,14,4),0);LY(s,sol,[[bx-14,bb-24],[bx+14,bb-24],[bx+10,bb],[bx-10,bb]],0);behind(s,[zz(bx-13,bx+13,bb-22,bb-1,4)],sol.slice(0,-1));
  LY(s,sol,tube([[bx+f*22,bb+2],[bx+f*30,bb-40]],function(){return 1.4;}).P,0);LY(s,sol,[[bx+f*16,bb+2],[bx+f*28,bb+2],[bx+f*26,bb+14],[bx+f*20,bb+14]],0);
  // towel
  var tw=[[cx-f*60,gy+30],[cx+f*20,gy+24],[cx+f*36,gy+40],[cx-f*48,gy+48]];clipIn(s,[zz(Math.min(cx-f*60,cx+f*36),Math.max(cx-f*60,cx+f*36),gy+22,gy+50,6)],tw,sol.slice());LY(s,sol,tw,0);
  // windbreak: panels in a gentle arc with poles
  var n=RI(R,5,6),pts=[];for(var i=0;i<=n;i++){var t=i/n,x=cx-100+200*t,y=gy+8-Math.sin(t*PI)*14;pts.push([x,y]);}
  for(var j=0;j<n;j++){var a=pts[j],b=pts[j+1],h1=RR(R,44,50),P=[[a[0],a[1]-h1],[b[0],b[1]-h1],[b[0],b[1]],[a[0],a[1]]];var st=(j%2)?hatch(P,2,90):[];if(st.length)clipIn(s,[st],P,sol.slice());LY(s,sol,P,0);}
  pts.forEach(function(p){LY(s,sol,RP(p[0]-1.5,p[1]-56,p[0]+1.5,p[1]+6),0);});
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,gy-10,RR(R,5,6),1));
  var surf=[];for(var x=4;x<=296;x+=3)surf.push([x,gy-8+Math.sin(x/9)*1.4]);bg.push(surf);sand(bg,R,gy,RR(R,6,8));return fin2(s,R,bg,sol,wy-1);});

S('Billycan over a campfire',['Tea at Dusk','Smoke and Gum Leaves','Boil Up','Swag Rolled Out','Coals Glowing'],function(R){
  var s=[],sol=[],cx=150+RR(R,-20,20),gy=RR(R,160,166),f=sgn(R);
  var top=[cx,RR(R,30,40)],cy=RR(R,98,106);
  // can on its wire handle
  var cw=RR(R,16,18),ch=RR(R,24,28);LS(s,sol,[top,[cx,cy-ch-14]]);LS(s,sol,arc(cx,cy-ch,cw,14,PI,TAU));
  for(var k=0;k<2;k++)LS(s,sol,steam(cx-6+k*10,cy-ch-6,30,k*2));
  cylS(s,sol,cx,cy,cw,ch,1.8,f*80);
  // flames below the can
  var fl=[[cx-30,gy-6]];for(var i=0;i<=6;i++){var x=cx-30+i*10;fl.push([x+5,gy-RR(R,26,46)],[x+10,gy-10]);}LY(s,sol,fl,0);
  // tripod of sticks
  [[cx-50,gy+4],[cx+48,gy+6],[cx+f*10,gy+16]].forEach(function(b){LY(s,sol,tube([b,[top[0]+(b[0]-cx)*0.05,top[1]-6]],function(u){return 2.4-u*1.2;}).P,0);});
  // crossed logs and ring of stones
  LY(s,sol,rot(RP(cx-46,gy-4,cx+46,gy+4),cx,gy,0.12),1.6,80);LY(s,sol,rot(RP(cx-46,gy-4,cx+46,gy+4),cx,gy,-0.14),1.6,-80);
  for(var j=0;j<7;j++){var a=PI*0.05+j/6*PI*0.9,p=[cx+Math.cos(a)*62,gy+4+Math.sin(a)*14];LY(s,sol,blob([[p[0]-8,p[1]],[p[0]-5,p[1]-6],[p[0]+5,p[1]-6],[p[0]+8,p[1]],[p[0]+5,p[1]+4],[p[0]-5,p[1]+4]],3),1.4,40);}
  // swag roll and gum trees
  var sx=cx-f*RR(R,100,110);LY(s,sol,RP(sx-24,gy-14,sx+24,gy+4),0);behind(s,[rows(sx-24,sx+24,gy-10,gy+2,3)],sol.slice(0,-1));LY(s,sol,EP(sx+f*24,gy-5,4,9),0);
  var bg=[];for(var t=0;t<2;t++){var tx=t?RR(R,250,286):RR(R,14,50);bg.push([[tx,gy],[tx+RR(R,-6,6),gy-70]]);bg.push(scallop(tx,gy-82,26,14,8,0.2));H(bg,scallop(tx,gy-82,26,14,8,0.2),3,40);}
  return plain2(s,R,bg,sol,gy,RR(R,12,20),true);});

S('Pile driver on a quay',['Thump at the Quayside','Drop Hammer','New Piles, Old Harbour','Steam and Timber','Driving Down'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,148,154),qx=150+f*RR(R,10,30),tx=150-f*RR(R,30,50),top=RR(R,14,20);
  // hammer partway down the leaders, pile below
  var hy=RR(R,60,90);LY(s,sol,RP(tx-9,hy,tx+9,hy+22),1.6,90);LS(s,sol,[[tx,hy],[tx,top+6]]);
  LY(s,sol,RP(tx-5,hy+22,tx+5,wy+40),1.6,90);
  // leaders (lattice tower) and back stay
  girder(s,sol,[tx-14,wy+2],[tx-14,top],6,8);girder(s,sol,[tx+14,wy+2],[tx+14,top],6,8);LY(s,sol,RP(tx-20,top-6,tx+20,top),0);LY(s,sol,EP(tx,top-3,4,4),0);
  girder(s,sol,[tx+f*14,top+10],[tx+f*70,wy+2],5,8);
  // winch house on the deck
  var wx=tx+f*RR(R,40,50);LY(s,sol,RP(wx-18,wy-34,wx+18,wy-2),0);behind(s,[zz(wx-18,wx+18,wy-34,wy-2,4)],sol.slice(0,-1));LY(s,sol,RP(wx-3,wy-52,wx+3,wy-34),0);
  for(var k=0;k<2;k++)LS(s,sol,steam(wx+k*4-2,wy-54,24,k*2));
  // staging deck and row of finished piles
  LY(s,sol,RP(tx-60,wy-2,tx+80,wy+4).map(function(p){return [Math.max(4,Math.min(296,p[0])),p[1]];}),1.4,0);
  for(var x=tx+f*90;x>4&&x<296;x+=f*RR(R,16,20))LY(s,sol,RP(x-3,wy-RR(R,6,14),x+3,196),1.4,90);
  // quay wall on the other side
  var Q=f>0?RP(4,wy-30,tx-70,196):RP(tx+70,wy-30,296,196);if(Q[1][0]-Q[0][0]>20){behind(s,[brickS(Q[0][0],wy-30,Q[1][0],196,RR(R,18,22),RR(R,8,9))],sol.slice());LY(s,sol,Q,0);LY(s,sol,EP((Q[0][0]+Q[1][0])/2,wy-34,5,4),0);}
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,196,RR(R,5.5,6.5),1.1));hills(bg,R,wy-1,RR(R,8,14),0);return fin2(s,R,bg,sol,wy-2);});

S('Crochet hook and yarn',['Granny Square Begun','Loop by Loop','Wool and a Hook','Evening Work','Third Round'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),ty=RR(R,150,156),f=sgn(R);
  // granny square: concentric clusters as loops
  var gx=cx+f*RR(R,30,50),gy=ty-34,gw=RR(R,40,44),G=rot(RP(gx-gw,gy-gw*0.45,gx+gw,gy+gw*0.45),gx,gy,f*0.08);
  var lp=[];for(var r=0.2;r<1;r+=0.22){var n=Math.round(8+r*24);for(var k=0;k<n;k++){var t=k/n,ang=t*TAU,px=gx+Math.cos(ang)*gw*r,py=gy+Math.sin(ang)*gw*0.45*r;lp.push([px,py],[px+2,py-2.6],[px+4,py]);}}
  clipIn(s,[lp],G);LY(s,sol,G,0);
  // hook lying across, with yarn loop
  var h0=[gx-f*gw*0.4,gy-gw*0.2],h1=[h0[0]-f*110,h0[1]-RR(R,40,56)];LY(s,sol,tube([h0,h1],function(u){return u<0.5?1.4:2.2;}).P,1.2,0);LY(s,sol,arc(h0[0]+f*2,h0[1],3,2.6,-PI/2,PI/2),0);
  // yarn ball with crossing windings, strand to the square
  var bx=cx-f*RR(R,70,84),by=ty-RR(R,28,32),br=RR(R,26,30);LS(s,sol,curve([[bx+f*br*0.8,by+br*0.4],[(bx+gx)/2,ty-4],[gx-f*gw,gy+6]],8));
  var B=EP(bx,by,br,br);var w=[];for(var k2=0;k2<10;k2++){var a=k2*0.31;A(w,rotateAbout(arc(bx,by,br*1.02,br*0.32,0,TAU),bx,by,a));}clipIn(s,[w],B,sol.slice());LY(s,sol,B,0);
  // second ball behind
  var b2=[bx-f*30,by-14];var B2=EP(b2[0],b2[1],18,18);clipIn(s,[hatch(B2,1.8,60)],B2,sol.slice());LY(s,sol,B2,0);
  wallT(s,R,ty,sol);return s;});

S('Letter scale with parcels',['Weighed for Postage','Brass Pointer','Second Class','String and Brown Paper','Ounces Exactly'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),ty=RR(R,156,162),f=sgn(R);
  // envelope leaning and stamps
  var ex=cx+f*RR(R,80,96);var E=rot(RP(ex-30,ty-40,ex+30,ty),ex,ty,f*0.12);LY(s,sol,rot(RP(ex+12,ty-36,ex+24,ty-24),ex,ty,f*0.12),0);LY(s,sol,E,0);behind(s,[rot([[ex-30,ty-40],[ex,ty-20],[ex+30,ty-40]],ex,ty,f*0.12)],sol.slice(0,-1));
  // parcels tied with string
  var px=cx-f*RR(R,84,96);LY(s,sol,[[px-34,ty-30],[px+34,ty-30],[px+34,ty],[px-34,ty]],0);behind(s,[[[px,ty-30],[px,ty]],[[px-34,ty-15],[px+34,ty-15]],[[px-34,ty-30],[px-28,ty-36],[px+40,ty-36],[px+34,ty-30]],[[px+34,ty],[px+40,ty-6],[px+40,ty-36]]],sol.slice(0,-1));
  LY(s,sol,arc(px,ty-33,6,4,PI,TAU),0);LY(s,sol,[[px-26,ty-60],[px+22,ty-60],[px+22,ty-36],[px-26,ty-36]],1.8,45);
  // scale: pan on a stem, curved dial with ticks, pointer, base
  var py=RR(R,56,62);LY(s,sol,EP(cx,py,30,5),0);LY(s,sol,[[cx-30,py],[cx+30,py],[cx+24,py+6],[cx-24,py+6]],0);
  var parc=[[cx-18,py-22],[cx+16,py-24],[cx+18,py-2],[cx-16,py]];LY(s,sol,parc,0);behind(s,[[[cx,py-23],[cx+1,py-1]]],sol.slice(0,-1));
  var dc=[cx,py+52];LY(s,sol,tube([[dc[0],dc[1]],[dc[0]+f*20,dc[1]-28]],function(){return 1.2;}).P,0);LY(s,sol,EP(dc[0],dc[1],4,4),1,0);
  var dial=arc(dc[0],dc[1],40,40,-PI*0.9,-PI*0.1);s.push(ticks37(dc,40,-PI*0.9,-PI*0.1,24,4));LY(s,sol,dial.concat(arc(dc[0],dc[1],30,30,-PI*0.1,-PI*0.9)),0);
  LY(s,sol,RP(cx-3,py+6,cx+3,dc[1]),1.2,90);
  var base=[[cx-46,ty-14],[cx+46,ty-14],[cx+52,ty],[cx-52,ty]];LY(s,sol,base,1.8,0);LY(s,sol,[[cx-12,dc[1]],[cx+12,dc[1]],[cx+18,ty-14],[cx-18,ty-14]],0);
  wallT(s,R,ty,sol);return s;});

S('Wall sconce with candles',['Two Flames, One Bracket','Hallway After Dark','Drips on the Pan','Scrolled Iron','Before the Wires'],function(R){
  var s=[],sol=[],cx=150+RR(R,-14,14),cy=RR(R,98,106);
  // candles and flames
  [-1,1].forEach(function(k){var x=cx+k*RR(R,40,46),b=cy-6,h=RR(R,32,42);LY(s,sol,lens([x,b-h-4],[x,b-h-22],4.6),0);LS(s,sol,[[x,b-h],[x,b-h-5]]);
    LY(s,sol,RP(x-5,b-h,x+5,b),0);LY(s,sol,[[x-5,b-h+2],[x-7,b-h+10],[x-6,b-h+12],[x-5,b-h+6]],0);LY(s,sol,EP(x,b,14,3.6),1.2,0);LY(s,sol,[[x-6,b],[x+6,b],[x+3,b+8],[x-3,b+8]],0);
    LY(s,sol,tube(curve([[x,b+8],[x-k*4,b+24],[cx+k*12,b+30],[cx,b+28]],6),function(){return 1.6;}).P,0);s.push(spiral(x-k*6,b+24,1,6,1.5,k>0?0:PI));});
  // back plate with scrolls
  var bp=[[cx-10,cy-60],[cx+10,cy-60],[cx+14,cy-30],[cx+8,cy+40],[cx,cy+50],[cx-8,cy+40],[cx-14,cy-30]];
  [-1,1].forEach(function(k){behind(s,[spiral(cx+k*20,cy+34,1,8,1.6,k>0?PI:0),spiral(cx+k*18,cy-48,1,6,1.4,0)],sol.slice());});
  LY(s,sol,bp,0);behind(s,[rows(cx-14,cx+14,cy-56,cy+44,4)],sol.slice(0,-1));
  var wy=RR(R,148,154);[-1,1].forEach(function(k){var fx=cx+k*RR(R,96,110);if(fx>40&&fx<260){var F=RP(fx-26,cy-50,fx+26,cy+20);LY(s,sol,RP(fx-20,cy-44,fx+20,cy+14),0);clipIn(s,[hatch(RP(fx-20,cy-44,fx+20,cy+14),2.6,k*50)],RP(fx-20,cy-44,fx+20,cy+14));LY(s,sol,F,0);behind(s,[[[fx-26,cy-50],[fx-20,cy-44]],[[fx+26,cy+20],[fx+20,cy+14]],[[fx-8,cy-50],[fx,cy-62],[fx+8,cy-50]]],sol.slice(0,-1));}});
var bg=[];bg.push([[4,wy],[296,wy]]);bg.push([[4,wy+4],[296,wy+4]]);bg.push(zz(4,296,wy+4,196,RR(R,24,30)));
  var tg=RR(R,10,12);H(bg,RP(4,4,296,wy),tg,45);H(bg,RP(4,4,296,wy),tg,-45);behind(s,bg,sol);return s;});

S('Coconut shy at a fair',['Three Balls a Go','Roll Up','Hairy Prizes','Knock One Off','Saturday Fete'],function(R){
  var s=[],sol=[],gy=RR(R,166,172),aw=RR(R,40,48),f=sgn(R);
  // balls bucket front
  var bx=150+f*RR(R,90,110);LY(s,sol,[[bx-16,gy-26],[bx+16,gy-26],[bx+12,gy],[bx-12,gy]],1.6,90);for(var b=0;b<3;b++)LY(s,sol,EP(bx-8+b*8,gy-28,4.6,4.6),0);
  // posts with cups and coconuts
  var n=RI(R,5,6);for(var i=0;i<n;i++){var x=60+i*180/(n-1),ht=gy-RR(R,48,62);var co=blob([[x-9,ht-6],[x-6,ht-17],[x+5,ht-18],[x+10,ht-8],[x+6,ht-1],[x-6,ht-1]],4);
    if(R()<0.85){clipIn(s,[hatch(co,1.3,RR(R,30,80))],co,sol.slice());LY(s,sol,co,0);}
    LY(s,sol,[[x-6,ht],[x+6,ht],[x+4,ht+6],[x-4,ht+6]],0);LY(s,sol,RP(x-2,ht+6,x+2,gy),0);}
  // rope barrier
  LS(s,sol,[[30,gy-22],[150,gy-14],[270,gy-22]]);[30,270].forEach(function(x){LY(s,sol,RP(x-2,gy-26,x+2,gy),0);});
  // stall: striped awning, back cloth, sign
  var A2=[[14,aw],[286,aw],[292,aw+16],[8,aw+16]];var st=[],d=1;for(var x2=14;x2<290;x2+=12){if(d>0)st.push([x2,aw],[x2-3,aw+16]);else st.push([x2-3,aw+16],[x2,aw]);d=-d;}clipIn(s,[hatch(A2,1.6,90)].concat([st]),A2,sol.slice());
  var sc=[];for(var x3=8;x3<292;x3+=12)A(sc,arc(x3+6,aw+16,6,4,PI,0));LY(s,sol,A2,0);s.push(sc);
  var sign=RP(100,aw-24,200,aw-4);LY(s,sol,sign,0);behind(s,[zz(108,192,aw-20,aw-8,5)],sol.slice(0,-1));
  [14,286].forEach(function(x){LY(s,sol,RP(x-3,aw,x+3,gy),1.2,90);});
  behind(s,[zz(18,282,aw+20,gy-40,RR(R,9,11)),[[18,gy-40],[282,gy-40]]],sol.slice());sol.push(RP(14,aw,286,gy-40));
  var bg=[];gnd(bg,R,gy);bg.push(flagLine([4,RR(R,14,20)],[296,RR(R,14,20)],10,12,6));return fin2(s,R,bg,sol,gy-1);});

S('Test-your-strength machine',['Ring the Bell','Mallet and Puck','Halfway Is Fair','Strongman Stall','Top Mark Wins'],function(R){
  var s=[],sol=[],cx=150+RR(R,-30,0),gy=RR(R,170,176),top=RR(R,22,28),f=sgn(R);
  // bell and puck
  LY(s,sol,bellP(cx,top+18,16,6,11,4),0);var py=RR(R,70,130);LY(s,sol,RP(cx-6,py,cx+6,py+8),1.2,0);
  // tower: board with marks
  var B=RP(cx-12,top+18,cx+12,gy-12);var mk=[],d=1;for(var y=top+28;y<gy-16;y+=8){var L=((y-top)/8)%3<1?12:7;if(d>0)mk.push([cx-12,y],[cx-12+L,y]);else mk.push([cx-12+L,y],[cx-12,y]);d=-d;mk.push(d>0?[cx-12,y+8]:[cx-12+L,y+8]);}
  clipIn(s,[mk,[[cx+4,top+18],[cx+4,gy-12]]],B,sol.slice());LY(s,sol,B,0);[-1,1].forEach(function(k){LY(s,sol,RP(cx+k*16-2,top+12,cx+k*16+2,gy-12),0);});
  // lever pad at the foot, base
  LY(s,sol,[[cx-26,gy-12],[cx+26,gy-12],[cx+30,gy],[cx-30,gy]],1.6,0);LY(s,sol,rot(RP(cx+f*4,gy-20,cx+f*34,gy-14),cx,gy-14,f*0.15),0);
  // mallet leaning
  var mx=cx+f*RR(R,56,66);LY(s,sol,rot(RP(mx-14,gy-82,mx+14,gy-66),mx,gy,f*0.18),1.6,90);LY(s,sol,rot(RP(mx-2,gy-66,mx+2,gy),mx,gy,f*0.18),0);
  // painted sign
  var sx=cx-f*RR(R,70,80);LY(s,sol,RP(sx-30,top+40,sx+30,top+80),0);behind(s,[zz(sx-24,sx+24,top+46,top+74,6)],sol.slice(0,-1));LY(s,sol,RP(sx-2,top+80,sx+2,gy),0);
  var tx=150-f*RR(R,10,30),tn=[[tx-110,gy],[tx-110,gy-60],[tx,gy-110],[tx+110,gy-60],[tx+110,gy]];var bg=[];bg.push(poly(tn));bg.push(zz(tx-110,tx+110,gy-60,gy,RR(R,6,7)));H(bg,[[tx-110,gy-60],[tx,gy-110],[tx+110,gy-60]],RR(R,3,3.6),90);
  gnd(bg,R,gy);bg.push(flagLine([4,RR(R,10,16)],[296,RR(R,30,40)],14,12,6));return fin2(s,R,bg,sol,gy-2);});

S('Shell grotto',['Walls of Shell','Underground Mosaic','Cockles and Mussels in Rows','Candlelit Passage','Mystery Under the Garden'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),fy=RR(R,178,184),aw=RR(R,40,46),ah=RR(R,94,104);
  // far arch opening, dark
  var far=[[cx-aw*0.45,fy-30]].concat(arc(cx,fy-30-ah*0.32,aw*0.45,aw*0.4,PI,TAU)).concat([[cx+aw*0.45,fy-30]]);LY(s,sol,far,1.4,0);
  // near arch frame with scallops along it
  var near=[[cx-aw,fy]].concat(arc(cx,fy-ah,aw,aw*0.9,PI,TAU)).concat([[cx+aw,fy]]);
  var tun=[],d=1;for(var t=0;t<=1;t+=0.08){var a=PI+t*PI,o=[cx+Math.cos(a)*aw,fy-ah+Math.sin(a)*aw*0.9],i=[cx+Math.cos(a)*aw*0.45,fy-30-ah*0.32+Math.sin(a)*aw*0.4];if(d>0)tun.push(o,i);else tun.push(i,o);d=-d;}
  tun.push([cx+aw*0.45,fy-30],[cx+aw,fy]);clipIn(s,[tun,[[cx-aw,fy],[cx-aw*0.45,fy-30]],[[cx+aw,fy],[cx+aw*0.45,fy-30]]],near.concat([[cx-aw,fy]]),sol.slice());
  var sc2=[];for(var k=0;k<=18;k++){var a2=PI+k/18*PI;sc2.push([cx+Math.cos(a2)*(aw+6),fy-ah+Math.sin(a2)*(aw*0.9+6)]);}var sc3=[];for(var k2=0;k2<sc2.length-1;k2++)A(sc3,arc((sc2[k2][0]+sc2[k2+1][0])/2,(sc2[k2][1]+sc2[k2+1][1])/2,4.4,4.4,0,TAU));LS(s,sol,sc3);
  LY(s,sol,near,0);sol.push(near.concat([[cx-aw-8,fy],[cx-aw-8,fy-ah-aw]]).slice(0,0).concat(near));
  // mosaic: rosettes and spirals on both walls
  var wall=[];for(var j=0;j<RI(R,16,20);j++){var x=RR(R,14,286),y=RR(R,18,fy-24);if(Math.abs(x-cx)<aw+18)continue;var r=RR(R,10,16),pet=[];for(var q=0;q<10;q++){var b=q*TAU/10;A(pet,arc(x+Math.cos(b)*r*0.6,y+Math.sin(b)*r*0.6,r*0.4,r*0.4,b-1.4,b+1.4));}wall.push(pet);wall.push(spiral(x,y,0.5,r*0.25,2,0));}
  wall.push(scallopRows(4,296,10,fy-6,RR(R,8,9),RR(R,9,11)));
  var bg=[];bg.push([[4,fy],[296,fy]]);floorS(bg,R,fy,RI(R,8,10));behind(s,wall.concat(bg),sol);return s;});

S('Fernery in a glasshouse',['Under Glass, Damp','Victorian Ferns','Fronds Uncurling','Iron Ribs, Green Lace','Tree Ferns Indoors'],function(R){
  var s=[],sol=[],fy=RR(R,170,176),ax=150,f=sgn(R);
  // tree ferns: trunks with crowns of arching fronds
  var n=RI(R,2,3);for(var i=0;i<n;i++){var x=n===2?(i?220:80)+RR(R,-14,14):60+i*90+RR(R,-10,10),h=RR(R,80,110),c=[x,fy-h];
    for(var k=0;k<RI(R,6,7);k++){var a=-PI+0.25+k/6*(PI-0.5),L=RR(R,44,58),tip=[c[0]+Math.cos(a)*L,c[1]+Math.sin(a)*L*0.4+L*0.3];LS(s,sol,plume([c,[c[0]+Math.cos(a)*L*0.55,c[1]-L*0.28],tip],7,2));}
    var T=RP(x-6,fy-h,x+6,fy);clipIn(s,[scallopRows(x-6,x+6,fy-h,fy,4,3)],T,sol.slice());LY(s,sol,T,0);}
  // potted ferns along the path
  for(var j=0;j<2;j++){var px=j?RR(R,250,280):RR(R,20,50),pb=fy+RR(R,8,14);for(var k2=0;k2<4;k2++){var b=-PI*0.9+k2*0.55;LS(s,sol,plume([[px,pb-20],[px+Math.cos(b)*14,pb-30],[px+Math.cos(b)*28,pb-20+Math.sin(b)*-4]],5,2));}
    LY(s,sol,[[px-12,pb-20],[px+12,pb-20],[px+9,pb],[px-9,pb]],1.6,90);}
  // glazing: radial ribs of the roof and vertical bars of the walls
  var rr=[],d=1,cy=fy-60;for(var t=0;t<=1;t+=1/14){var a2=PI+t*PI,o=[ax+Math.cos(a2)*146,cy+Math.sin(a2)*56];if(d>0)rr.push([ax,cy-4],o);else rr.push(o,[ax,cy-4]);d=-d;}
  var arcs=[arc(ax,cy,146,56,PI,TAU),arc(ax,cy,100,40,PI,TAU),arc(ax,cy,54,22,PI,TAU)];var wb=zz(4,296,cy,fy,RR(R,18,22));
  var bg=[rr,wb,[[4,cy],[296,cy]],[[4,cy+40],[296,cy+40]]].concat(arcs);bg.push([[4,fy],[296,fy]]);floorS(bg,R,fy,RI(R,10,12));behind(s,bg,sol);return s;});

S('Glass floats in a fishing net',['Green Glass Buoys','Net Shed Wall','Washed Up, Hung Up','Five Bubbles','Old Gear'],function(R){
  var s=[],sol=[],cx=150+RR(R,-14,14),top=RR(R,30,40),f=sgn(R);
  var balls=[[cx-30,top+40,24],[cx+22,top+34,20],[cx-6,top+82,22],[cx+44,top+78,16],[cx-52,top+88,15]];
  balls.forEach(function(b){gball41(s,sol,[b[0]+RR(R,-3,3),b[1]+RR(R,-3,3)],b[2],RR(R,5,6));});
  // net bag gathered at the hook, rope coil below
  LS(s,sol,[[cx-60,top+80],[cx-6,top-10],[cx+60,top+70]]);LS(s,sol,[[cx-6,top-10],[cx-6,top-20]]);LY(s,sol,arc(cx-6,top-24,4,4,0,PI*1.6),0);
  var rcx=cx+f*RR(R,90,100),rcy=RR(R,150,156);LY(s,sol,EP(rcx,rcy,30,10),0);s.push(spiral(rcx,rcy,2,28,4,0).map(function(p){return [p[0],rcy+(p[1]-rcy)*0.34];}));
  // weathered planks
  var gy=RR(R,176,182),pl=[],d=1;for(var x=4;x<=296;x+=RR(R,15,18)){if(d>0)pl.push([x,4],[x,gy]);else pl.push([x,gy],[x,4]);d=-d;}
  var grain=[];for(var x3=4,q=0;x3<290;x3+=16,q++)if(q%2)A(grain,hatch(RP(x3,4,x3+16,gy),RR(R,3,3.6),RR(R,60,75)));
  var bg=[pl].concat(grain);bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+4,196,4));behind(s,bg,sol);return s;});

S('Virga over the desert',['Rain That Never Lands','Streaks in Dry Air','Mesa Waiting','Afternoon Build-Up','Falling Short'],function(R){
  var s=[],sol=[],gy=RR(R,140,148),cb=RR(R,66,76);
  // cloud base with streamers hanging, never reaching the mesas
  var cl=[];for(var x=4;x<=296;x+=3)cl.push([x,cb+Math.sin(x/17)*3]);var C=[[4,8]].concat(cl).concat([[296,8]]);
  var vg=[],d=1;for(var x2=RR(R,20,40);x2<280;x2+=RR(R,4,6)){var L=RR(R,14,40)*(0.6+0.4*Math.sin(x2/40));var y0=cb+Math.sin(x2/17)*3,c=curve([[x2,y0],[x2+4,y0+L*0.5],[x2+10,y0+L]],3);if(d<0)c.reverse();A(vg,c);d=-d;}LS(s,sol,vg);
  var tp=[],x4=4,ct=cb-RR(R,34,44);while(x4<296){var w=RR(R,24,40),x5=Math.min(296,x4+w);A(tp,arc((x4+x5)/2,ct+RR(R,-4,6),(x5-x4)/2,RR(R,10,18),PI,TAU));x4=x5;}
  C=[[4,cb]].concat(tp).concat(cl.slice().reverse());clipIn(s,[rows(4,296,ct-14,cb+4,3.4)],C);LY(s,sol,C,0);
  // mesas and butte with layered ledges
  var m1=[[4,gy],[4,gy-40],[60,gy-42],[70,gy-30],[78,gy]],mx=RR(R,150,190),m2=[[mx-40,gy],[mx-30,gy-26],[mx-24,gy-54],[mx+24,gy-54],[mx+30,gy-26],[mx+40,gy]],m3=[[250,gy],[256,gy-34],[296,gy-36],[296,gy]];
  [m2,m1,m3].forEach(function(M){var y0=Math.min.apply(null,M.map(function(p){return p[1];}));clipIn(s,[hatch(M,2.4,70),rows(4,296,y0+8,gy,8)],M,sol.slice());LY(s,sol,M,0);});
  // scrub and desert floor
  var bg=[];for(var j=0;j<RI(R,6,9);j++){var sx=RR(R,10,290),sy=gy+RR(R,8,40);bg.push(scallop(sx,sy-4,7,4,6,0.3));}
  bg.push([[4,gy],[296,gy]]);sand(bg,R,gy+5,RR(R,5,7));behind(s,bg,sol);skyFill(s,gy-1,7,5,cb+2,sol);return s;});

S('Blizzard over a fence line',['Whiteout','Posts Into Nothing','Driven Snow','Drifts by the Wire','Hold On to the Fence'],function(R){
  var s=[],sol=[],gy=RR(R,128,136),f=sgn(R),vx=150+f*RR(R,40,80);
  // fence posts receding with wires
  var n=RI(R,7,9),posts=[];for(var i=0;i<n;i++){var t=Math.pow(i/(n-1),1.6),x=(f>0?20:280)+(vx-(f>0?20:280))*t,b=196-(196-gy)*t-2,h=58*(1-t*0.8);posts.push([x,b,h]);}
  posts.forEach(function(p){var w=3*(p[2]/58)+0.6;LY(s,sol,RP(p[0]-w,p[1]-p[2],p[0]+w,p[1]),p[2]>20?1.2:0,90);var dr=arc(p[0]-f*6,p[1],p[2]*0.5+4,p[2]*0.14+2,PI,TAU);LY(s,sol,dr,0);});
  [0.35,0.7,0.95].forEach(function(u){var w=posts.map(function(p){return [p[0],p[1]-p[2]*u];});LS(s,sol,w);});
  // bent tree
  var tx=150-f*RR(R,60,90),tb=gy+6;LY(s,sol,tube(curve([[tx,tb],[tx+f*4,tb-30],[tx+f*20,tb-52]],6),function(u){return 3-u*1.6;}).P,0);
  for(var k=0;k<5;k++){var p0=[tx+f*(4+k*3),tb-20-k*7];LS(s,sol,[p0,[p0[0]+f*RR(R,16,26),p0[1]+RR(R,-6,4)]]);}
  // driven snow: long diagonal streaks over everything (one stroke each band)
  var sn=[],d=1;for(var y=-120;y<200;y+=RR(R,5,7)){var a=[4,y],b=[296,y+f*80*0+90];if(d<0){var tmp=a;a=b;b=tmp;}var seg=[];for(var q=0;q<=20;q++){var pt=lerp(a,b,q/20);seg.push([pt[0],pt[1]+(q%2?1.2:-1.2)]);}A(sn,seg);d=-d;}
  var bg=[];bg.push([[4,gy],[296,gy]]);for(var y2=gy+6;y2<196;y2+=RR(R,8,12))bg.push(wave(4,296,y2,1.4,RR(R,40,70),y2));
  behind(s,bg,sol);var frame=RP(4,4,296,196);clipIn(s,[f>0?sn:sn.map(function(p){return [300-p[0],p[1]];})],frame,sol.slice());return s;});

S('Puffballs in a meadow',['Smoke When Pressed','Moons in the Grass','Autumn Pasture','Giant Puffball','One Has Burst'],function(R){
  var s=[],sol=[],gy=RR(R,118,126),n=RI(R,4,5);
  var pb=[];for(var i=0;i<n;i++){var x=40+(i+RR(R,0.1,0.9))*220/n,y=gy+RR(R,22,60),r=RR(R,12,18)*(0.6+y/200);pb.push([x,y,r]);}
  pb.sort(function(a,b){return b[1]-a[1];});
  pb.forEach(function(p,i){var x=p[0],y=p[1],r=p[2];var P=blob([[x-r,y],[x-r*0.95,y-r*0.9],[x,y-r*1.5],[x+r*0.95,y-r*0.9],[x+r,y],[x+r*0.5,y+r*0.2],[x-r*0.5,y+r*0.2]],6);
    s.push(tufts(x-r*1.4,x+r*1.4,y+r*0.2,r*0.45,R));
    if(i===pb.length-1){var cl=[];for(var k=0;k<5;k++)cl.push(spiral(x+RR(R,-8,8),y-r*1.5-10-k*10,0.5,RR(R,5,8),1.6,k));LS(s,sol,[[x,y-r*1.5]].concat(A([],cl[0])));for(var k2=1;k2<5;k2++)LS(s,sol,[cl[k2-1][cl[k2-1].length-1]].concat(cl[k2]));LY(s,sol,EP(x,y-r*1.45,r*0.25,r*0.12),0.8,0);}
    clipIn(s,[hatch(P,1.6,60)],RP(x+r*0.3,y-r*1.6,x+r*1.2,y+r),sol.slice());LY(s,sol,P,0);});
  var bg=[];bg.push(tufts(4,296,gy,RR(R,4,6),R));for(var y=gy+8;y<196;y+=RR(R,9,12))bg.push(tufts(4,296,y,RR(R,3,5),R));
  return plain2(s,R,bg,sol,gy,RR(R,16,26),true);});


// ---- batch 41 master: a natural scene, no buildings (type 4) ----
MASTER={name:'Cloud forest ravine',titles:['Where the Mist Lives','Falls Behind the Ferns','Moss on Everything','Wet Season Gorge','Bromeliads Above the Pool','Green Ravine, White Water'],build:function(R){
  var s=[],sol=[],f=sgn(R),fx=150+f*RR(R,6,20),ft=RR(R,62,70),pool=RR(R,150,156);
  // foreground mossy trunk at one edge with a branch across the top, bromeliads and hanging moss
  var tx=f>0?RR(R,18,26):300-RR(R,18,26),tw=RR(R,13,16);
  var br=[[tx,RR(R,30,40)],[tx+f*70,RR(R,18,26)],[tx+f*150,RR(R,24,32)],[tx+f*210,RR(R,8,14)]];var brc=curve(br,8);
  [0.35,0.62].forEach(function(t,i){var c=brc[Math.floor(t*(brc.length-1))],n=RI(R,6,7);for(var k=0;k<n;k++){var a=-PI*0.95+k/(n-1)*PI*0.9,L=RR(R,14,20)*(k%2?0.8:1);LY(s,sol,lens([c[0],c[1]-2],[c[0]+Math.cos(a)*L,c[1]-2+Math.sin(a)*L*0.9],3.2),0);}
    if(!i)LY(s,sol,lens([c[0],c[1]-4],[c[0]+2,c[1]-26],3.4),1.2,0);});
  var hm=[];for(var t2=0.2;t2<0.95;t2+=0.3){var c2=brc[Math.floor(t2*(brc.length-1))];hm.push(fringe(c2[0]-8,c2[0]+8,c2[1]+4,RR(R,14,30),2.2,R));}hm.forEach(function(h){LS(s,sol,h);});
  bough(s,sol,R,br,6,3.4,2.4);
  var T=[[tx-tw,196],[tx-tw*0.8,4],[tx+tw*0.8,4],[tx+tw,196]];var bk=[],d=1;for(var x=tx-tw+3;x<tx+tw;x+=4){var w=[];for(var y=4;y<=196;y+=5)w.push([x+1.4*Math.sin(y/8+x),y]);if(d<0)w.reverse();A(bk,w);d=-d;}
  clipIn(s,[bk],T,sol.slice());LY(s,sol,T,0);LS(s,sol,fringe(tx-tw,tx+tw,RR(R,60,70),20,2,R));
  // tree ferns in the middle ground on both banks
  [[fx-f*RR(R,70,84),pool-6,RR(R,70,84)],[fx+f*RR(R,80,96),pool-2,RR(R,56,66)]].forEach(function(tf){var x=tf[0],b=tf[1],h=tf[2],c=[x,b-h];
    for(var k=0;k<7;k++){var a=-PI+0.2+k/6*(PI-0.4),L=RR(R,38,50),tip=[c[0]+Math.cos(a)*L,c[1]+Math.sin(a)*L*0.35+L*0.35];LS(s,sol,plume([c,[c[0]+Math.cos(a)*L*0.55,c[1]-L*0.3],tip],7,3));}
    var TT=RP(x-5,b-h,x+5,b);clipIn(s,[scallopRows(x-5,x+5,b-h,b,4,3)],TT,sol.slice());LY(s,sol,TT,0);});
  // boulders in the stream
  for(var r=0;r<RI(R,4,5);r++){var rx=RR(R,40,260),ry=RR(R,166,186),rw=RR(R,14,24);LY(s,sol,blob([[rx-rw,ry],[rx-rw*0.7,ry-rw*0.5],[rx+rw*0.4,ry-rw*0.55],[rx+rw,ry-rw*0.1],[rx+rw*0.6,ry+4],[rx-rw*0.6,ry+4]],4),2,RR(R,30,70));}
  // spray at the foot of the falls and the pool
  var sp=scallop(fx,pool-6,30,9,9,0.3);sp.pop();sp=sp.filter(function(p){return p[1]<=pool+2;});LY(s,sol,sp,0);
  var PL=[[4,pool]].concat(wave(4,296,pool,1.6,40,0).slice(1)).concat([[296,196],[4,196]]);clipIn(s,[waterS(R,4,296,pool+5,196,RR(R,5.5,6.5),1.2)],PL,sol.slice());LY(s,sol,[[4,pool],[296,pool]],0);sol.pop();sol.push(PL);
  // the waterfall: streaks down a slot between the walls
  var FW=[[fx-14,ft],[fx+12,ft],[fx+22,pool-6],[fx-24,pool-6]];var st=[],dd=1;for(var x2=fx-24;x2<fx+24;x2+=RR(R,3.2,3.8)){var c3=[[x2*0.5+fx*0.5,ft],[x2+RR(R,-1,1),(ft+pool)/2],[x2+(x2-fx)*0.1,pool-6]];var cc=curve(c3,6);if(dd<0)cc.reverse();A(st,cc);dd=-dd;}
  clipIn(s,[st],FW,sol.slice());LY(s,sol,FW,0);
  // ravine walls: big hatched crags with ledges and crack lines, mossy lips
  var LW=[[4,pool],[4,ft-26],[50,ft-30],[fx-60,ft-12],[fx-16,ft],[fx-26,pool-6],[fx-70,pool-4]],RW=[[296,pool],[296,ft-34],[244,ft-30],[fx+60,ft-16],[fx+14,ft],[fx+24,pool-6],[fx+80,pool-2]];
  [LW,RW].forEach(function(W,i){var cr=[];for(var k=0;k<2;k++){var y=RR(R,ft+10,pool-14),xa=i?RR(R,fx+40,280):RR(R,20,fx-40);cr.push(curve([[xa,y],[xa+RR(R,-10,10),y+12],[xa+RR(R,-6,6),y+26]],4));}
    var ld=[];for(var y3=ft+RR(R,14,20);y3<pool-8;y3+=RR(R,28,34))ld.push(wave(i?fx:4,i?296:fx,y3,1.6,RR(R,20,34),y3));
    clipIn(s,cr.concat(ld).concat([hatch(W,RR(R,5,5.6),i?RR(R,55,70):RR(R,-70,-55))]),W,sol.slice());LY(s,sol,W,0);});

  // distant ridges in the gap above the falls, with mist bands
  var bg=[];var rd=[];for(var x4=4;x4<=296;x4+=4)rd.push([x4,ft-30-RR(R,0,3)-22*Math.abs(Math.sin(x4/50))]);bg.push(rd);H(bg,rd.filter(function(p){return Math.abs(p[0]-fx)<80;}).concat([[fx+78,ft+4],[fx-78,ft+4]]),3,15);
  for(var m=0;m<2;m++)bg.push(wave(4,296,ft-36-m*8,2,RR(R,40,70),m));
  behind(s,bg,sol);return skyFill(s,ft-40,7.5,7.5,5,sol);}};

NOTES41="Batch 41 (Dec 21). Review of Dec 19-20 plays: the Bell foundry Super Sketch held its 20 minutes (brick hall, bell, furnace, floor all readable); strongest regulars were ancient yew, gasholder, copper pans, bookends, sloop, fish kettle, telephone box, calliope, cake stand, tea strainer. Weak: python (zigzag coils unreadable), locust and firefly lost in diagonal rows, rhododendron and courgette leaves read as stars, skylark and peahen too small or odd, carpet sweeper confusing, cacao tree had floating leaves. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; no side-on walking quadrupeds; join small marks into one stroke; spirals not hatched rings; keep small subjects big. New: closed loops (stroke ending where it starts) make the planner very slow, so open them by one point; whole-area hatch behind many solids fragments into hundreds of strokes; search history.json by keyword, not exact name (hot spring terraces, windpump, toy sailboat already exist). Daily Super Sketch: Cloud forest ravine (type 4, natural scene, no buildings); previous two were Forest canopy from below (type 3) and Bell foundry casting floor (type 1).";
return {number:41,startedOn:"2026-12-21",notes:NOTES41,master:MASTER||undefined,subjects:SUBJ};
})();
