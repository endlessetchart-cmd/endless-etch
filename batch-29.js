// Endless Etch — batch 29. 48 subjects for 2026-12-09 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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
var NOTES29="Batch 29 (Dec 9). Review of Dec 7-8 plays: strongest were the tulou roundhouse, caravanserai gateway, belvedere, ice cave, sail barge, udu drum, quiver trees and handpan; big simple architecture and round objects keep reading best. The Rainforest stream Super Sketch held its 20 minutes but was busy: rocks, falls and leaves blur at small size. Muddled: bottlebrush, pipefish, giraffe weevil, potoo, feather stars. Sparse or stiff: muntjac, fossa, numbat, kea, windsock. Lessons kept: one line, extras touching; behind()/clipIn(); LY front to back; clipIn hatches need sol holes; attach leaves to branches; scale small creatures up; long slanted hatch over many short strokes; spirals not hatched rings; small closed spots and grass zigzags behind many solids stall the planner (daisy meadow hit 37s until simplified); never call H/hatch with gap 0 (infinite loop). Daily Super Sketch: Farmers' market from above, a view from above (type 3); previous two were Ship's engine room (type 1) and Rainforest stream (type 4).";

// ---- batch 29 chunk A: animals, birds, sea life, insects ----
// small round-bodied bird standing at foot point (x,b), facing f; returns body polygon
function birdS(s,sol,R,x,b,sz,f,o){o=o||{};var by=b-sz*1.2,hc=[x+f*sz*0.95,by-sz*0.75];
  bHead(s,sol,hc,sz*0.48,f>0?(o.bill||0.15):PI-(o.bill||0.15),sz*(o.bl||0.45),sz*0.16);
  var body=blob([[x+f*sz*1.1,by-sz*0.4],[x+f*sz*0.4,by-sz*0.75],[x-f*sz*0.6,by-sz*0.55],[x-f*sz*1.6,by-sz*0.9],[x-f*sz*1.5,by-sz*0.45],[x-f*sz*0.8,by+sz*0.4],[x+f*sz*0.5,by+sz*0.55]],5);
  LY(s,sol,body,0);var wing=blob([[x+f*sz*0.5,by-sz*0.35],[x-f*sz*0.3,by-sz*0.55],[x-f*sz*1.3,by-sz*0.5],[x-f*sz*0.6,by+sz*0.15],[x+f*sz*0.3,by+sz*0.1]],4);
  s.push(poly(wing));H(s,wing,o.wg||sz*0.2,f*35);s.push(arc(x-f*sz*0.4,by,sz*0.55,sz*0.2,0,PI));
  s.push([[x+f*sz*0.1,by+sz*0.5],[x+f*sz*0.2,b],[x+f*sz*0.6,b]]);s.push([[x-f*sz*0.3,by+sz*0.45],[x-f*sz*0.3,b],[x+f*sz*0.05,b]]);return body;}

S('Beaver gnawing a tree',['Night Shift at the Pond','Teeth Before Timber','Almost Through','Chips on the Bank','The Dam Builder'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),tx=150+f*RR(R,40,60),tw=RR(R,13,16),ny=gy-RR(R,16,22);
  // beaver on its haunches facing the trunk
  var bx=tx-f*RR(R,46,54),sc=RR(R,1.0,1.1);
  var hc=[bx+f*24*sc,gy-40*sc];eye(s,hc[0]+f*3*sc,hc[1]-4*sc,1.8*sc);s.push(arc(hc[0]-f*3*sc,hc[1]-10*sc,3*sc,2.5*sc,PI,TAU));
  var teeth=RP(hc[0]+f*11*sc-1.5,hc[1]+3*sc,hc[0]+f*11*sc+1.5,hc[1]+8*sc);LY(s,sol,teeth,0);
  [-1,1,3].forEach(function(w){s.push([[hc[0]+f*12*sc,hc[1]+1*sc],[hc[0]+f*20*sc,hc[1]+w*sc]]);});
  var head=blob([[hc[0]-f*9*sc,hc[1]-8*sc],[hc[0]+f*4*sc,hc[1]-10*sc],[hc[0]+f*13*sc,hc[1]-1*sc],[hc[0]+f*12*sc,hc[1]+5*sc],[hc[0]-f*2*sc,hc[1]+9*sc],[hc[0]-f*10*sc,hc[1]+4*sc]],5);LY(s,sol,head,0);
  limb(s,sol,[[bx+f*10*sc,gy-26*sc],[bx+f*20*sc,gy-30*sc],[tx-f*tw+f*0,ny+4]],3*sc,2.2*sc,0,0);
  limb(s,sol,[[bx+f*6*sc,gy-8*sc],[bx+f*12*sc,gy-3*sc],[bx+f*18*sc,gy-1]],4*sc,3*sc,0,0);
  var body=blob([[bx+f*14*sc,gy-36*sc],[bx-f*4*sc,gy-42*sc],[bx-f*20*sc,gy-26*sc],[bx-f*22*sc,gy-6*sc],[bx-f*6*sc,gy],[bx+f*14*sc,gy-6*sc],[bx+f*18*sc,gy-20*sc]],6);
  LY(s,sol,body,0);clipIn(s,[zz(bx-26*sc,bx+26*sc,gy-44*sc,gy,2.2)],body,[]);
  var tl=[[bx-f*18*sc,gy-4],[bx-f*48*sc,gy-10*sc],[bx-f*56*sc,gy-4*sc],[bx-f*46*sc,gy+1],[bx-f*20*sc,gy]];var T=blob(tl,4);LY(s,sol,T,0);HX(s,[T],2.4,40);HX(s,[T],2.4,-40);
  // the tree, gnawed to an hourglass
  var trunk=[[tx-tw,gy],[tx-tw,ny+7],[tx-tw*0.35,ny],[tx-tw,ny-7],[tx-tw,4],[tx+tw,4],[tx+tw,ny-7],[tx+tw*0.35,ny],[tx+tw,ny+7],[tx+tw,gy]];
  LY(s,sol,trunk,0);clipIn(s,[zz(tx-tw,tx+tw,4,gy,3)],trunk.slice(0,5).concat([[tx-tw*0.2,4],[tx-tw*0.2,gy]]));s.push([[tx-tw*0.35,ny],[tx+tw*0.35,ny]]);
  s.push([[tx-tw-3,gy],[tx-tw*0.6,gy-6],[tx,gy-3],[tx+tw*0.6,gy-7],[tx+tw+3,gy]]);
  for(var i=0;i<RI(R,7,10);i++){var cx=tx+RR(R,-34,34),cw=RR(R,2,4);s.push([[cx-cw,gy+RR(R,3,14)],[cx+cw,gy+RR(R,3,14)]]);}
  // pond behind, far bank with reeds and pines
  var wy=gy-RR(R,22,28);bg.push(waterS(R,4,296,wy,gy-3,4.2,1.1));bg.push([[4,wy],[296,wy]]);bg.push(tufts(4,296,wy,7,R));
  for(var k=0;k<RI(R,4,6);k++)A(bg,pine(RR(R,10,290),wy,RR(R,0.7,1.1)));gnd(bg,R,gy);
  return fin(s,R,bg,sol,wy-2);});

S('Sheepdog herding sheep',['Come By','Low and Steady','The Gather','Eye on the Flock','Toward the Gate'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,172,178),f=sgn(R);
  // dog crouched low, fixing the flock with its eye
  var dx=150-f*RR(R,70,90),o={cx:dx,gy:gy,L:RR(R,40,44),H:RR(R,17,19),leg:RR(R,10,12),f:f,nl:RR(R,8,10),nu:0.15,hl:14,hh:10,lw:2.6,g:2,ear:0.25,bodyG:0};
  var q=Q4(s,sol,R,o);topH(s,q.body,q.top+o.H*0.45,1.8,f*20);H(s,q.head.filter(function(p){return p[0]*f<q.hd[0]*f;}),1.4,80);
  limb(s,sol,[q.tail,[q.tail[0]-f*12,q.tail[1]+6],[q.tail[0]-f*20,q.tail[1]+12]],3.2,1.2,1.6,0);
  // the flock, bunched toward the gate
  var n=RI(R,4,5);for(var i=0;i<n;i++){var sx=150+f*(i*22+RR(R,-6,6))-f*10,sb=gy-RR(R,0,6)+(i%2)*5,sz=RR(R,10,12.5);var B=sheep(s,sol,sx,sb,sz,f);H(s,B.slice(Math.floor(B.length*0.45)),2.6,f*30);}
  // gate and dry stone wall behind
  var gx=150+f*RR(R,100,120),g0=gy-14;var gate=[];for(var b=0;b<5;b++)gate.push([[gx-10,g0-26+b*6],[gx+10,g0-26+b*6]]);gate.push([[gx-10,g0-28],[gx-10,g0+2]]);gate.push([[gx+10,g0-28],[gx+10,g0+2]]);gate.push([[gx-10,g0+2],[gx+10,g0-26]]);
  var W=[];wall(W,R,4,296,g0,RR(R,14,18),9);behind(bg,W,[RP(gx-12,g0-30,gx+12,g0+3)]);A(bg,gate);
  gnd(bg,R,gy-1);hills(bg,R,g0-15,RR(R,22,34),5);
  return fin(s,R,bg,sol,g0-16);});

S('Harp seal pup on the ice',['Whitecoat','First Week on the Floe','Black Eyes, White Fur','Waiting for Mother','Pack Ice Nursery'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,166),f=sgn(R),cx=RR(R,138,162),sc=RR(R,1.25,1.4);
  // big dark eyes, nose, whiskers
  var hc=[cx+f*30*sc,gy-24*sc];
  [-1,1].forEach(function(e){var E=EP(hc[0]+f*1*sc+e*6*sc,hc[1]-3*sc,3.2*sc,3.6*sc);LY(s,sol,E,0.7,0);});
  var nose=blob([[hc[0]+f*1*sc-3*sc,hc[1]+5*sc],[hc[0]+f*1*sc+3*sc,hc[1]+5*sc],[hc[0]+f*1*sc,hc[1]+8*sc]],3);LY(s,sol,nose,0.6,0);
  [-1,1].forEach(function(d){[0,3].forEach(function(w){s.push([[hc[0]+f*sc+d*5*sc,hc[1]+8*sc],[hc[0]+f*sc+d*17*sc,hc[1]+(6+w)*sc]]);});});
  var head=blob([[hc[0]-13*sc,hc[1]+2*sc],[hc[0]-8*sc,hc[1]-11*sc],[hc[0]+8*sc,hc[1]-12*sc],[hc[0]+14*sc,hc[1]+1*sc],[hc[0]+8*sc,hc[1]+12*sc],[hc[0]-8*sc,hc[1]+12*sc]],5);LY(s,sol,head,0);
  // fluffy body with fur tufts, fore flipper and rear flippers
  var fl=blob([[cx+f*14*sc,gy-8*sc],[cx+f*22*sc,gy-2*sc],[cx+f*12*sc,gy],[cx+f*8*sc,gy-4*sc]],4);LY(s,sol,fl,1.2,0);
  var body=blob([[cx+f*24*sc,gy-30*sc],[cx+f*4*sc,gy-34*sc],[cx-f*22*sc,gy-24*sc],[cx-f*38*sc,gy-10*sc],[cx-f*30*sc,gy],[cx+f*10*sc,gy],[cx+f*30*sc,gy-10*sc]],7);LY(s,sol,body,0);
  s.push(furT(body.filter(function(p){return p[1]<gy-14*sc;}),3,2.4));
  var rf=blob([[cx-f*34*sc,gy-8*sc],[cx-f*48*sc,gy-14*sc],[cx-f*52*sc,gy-6*sc],[cx-f*46*sc,gy-1]],4);LY(s,sol,rf,1.4,f*30);
  // soft shadow under the pup
  H(s,[[cx-f*30*sc,gy+1],[cx+f*30*sc,gy+1],[cx+f*20*sc,gy+6],[cx-f*20*sc,gy+6]],1.6,0);
  clipIn(s,[rotateAbout(zz(cx-60*sc,cx+60*sc,gy-40*sc,gy,3.2),cx,gy-15*sc,f*0.5)],body.filter(function(p){return p[1]>gy-18*sc;}),[]);
  var ice=[];ice.push(rows(4,296,gy+2,gy+12,2.6));behind(s,ice,sol);
  // ice floe edge, dark leads of water, far floes and a low sun
  var edge=[];for(var x=4;x<=296;x+=6)edge.push([x,gy+RR(R,14,20)]);bg.push(edge);
  bg.push(waterS(R,4,296,edge[0][1]+6,194,4.6,1));clipIn(bg,[rows(4,296,gy+8,194,9)],poly(edge.concat([[296,gy],[4,gy]])),[]);
  var hy=gy-RR(R,36,44);bg.push([[4,hy],[296,hy]]);
  for(var k=0;k<RI(R,3,4);k++){var fx=RR(R,20,270),fw=RR(R,30,60),P=[[fx,hy],[fx+6,hy-RR(R,6,12)],[fx+fw*0.6,hy-RR(R,8,16)],[fx+fw,hy]];bg.push(P);H(bg,P,2.2,70);}
  bg.push(waterS(R,4,296,hy+5,gy-6,6,0.8));sunH(bg,RR(R,40,260),hy,RR(R,8,12));
  return fin(s,R,bg,sol,hy-1);});

S('Cattle egret on a cow\'s back',['Riding the Grazer','White on Brown','Insect Patrol','The Passenger','Field Partners'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),f=sgn(R),cx=RR(R,140,160);
  var o={cx:cx,gy:gy,L:RR(R,98,106),H:RR(R,44,48),leg:RR(R,34,38),f:f,nl:RR(R,14,17),nu:0.05,hl:26,hh:22,lw:4.2,g:2.4,ear:0.2,bodyG:0};
  var by=gy-o.leg-o.H*0.5,top=by-o.H*0.5;
  // egret standing on the cow's back
  var ex=cx-f*RR(R,6,16),eb=top+1;var ehc=[ex+f*9,eb-28];bHead(s,sol,ehc,3.6,f>0?0.25:PI-0.25,9,1.3);
  var neck=limb(s,sol,[[ex+f*3,eb-12],[ex+f*9,eb-18],[ehc[0]-f*1,ehc[1]+2]],2.6,2,0,0);
  var eb2=blob([[ex+f*7,eb-14],[ex-f*2,eb-18],[ex-f*14,eb-13],[ex-f*18,eb-8],[ex-f*5,eb-6],[ex+f*6,eb-9]],5);LY(s,sol,eb2,0);s.push(arc(ex-f*6,eb-12,8,3,0,PI));
  s.push([[ex,eb-6],[ex+f*1,eb]]);s.push([[ex-f*4,eb-6],[ex-f*5,eb+0.5]]);
  // horns
  var hd=[cx+f*o.L*0.4+f*o.nl*Math.cos(o.nu),top+o.H*0.3-o.nl*Math.sin(o.nu)];
  horn(s,sol,[[hd[0]-f*1,hd[1]-9],[hd[0]-f*6,hd[1]-15],[hd[0]-f*2,hd[1]-21]],2.2,0.8,0,0);
  var q=Q4(s,sol,R,o);
  // patches on the hide and an udder-free steer belly shade
  for(var i=0;i<RI(R,3,4);i++){var px=cx+RR(R,-o.L*0.35,o.L*0.3),py=by+RR(R,-o.H*0.3,o.H*0.2),P=blob([[px-9,py-3],[px-2,py-8],[px+8,py-5],[px+10,py+4],[px,py+8],[px-8,py+5]],4);clipIn(s,[poly(P)].concat(hatch(P,1.6,f*50)),q.body,[]);}
  belly(s,q.body,q.bot-7,2,0);limb(s,sol,[q.tail,[q.tail[0]-f*6,q.tail[1]+18],[q.tail[0]-f*8,q.tail[1]+34]],1.4,1,0,0);
  outdoor(s,R,bg,sol,gy,RR(R,16,26));A(s,[tufts(4,296,gy,5,R)]);return s;});

S('Ptarmigan in winter',['Snow Bird','White Against White','Feathered Feet','Crouched Out of the Wind','Fell Top, January'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,164,170),f=sgn(R),x=RR(R,135,160),sz=RR(R,26,30);
  var by=gy-sz*0.95,hc=[x+f*sz*0.95,by-sz*0.55];
  // red comb, dark eye stripe, small dark bill
  var comb=blob([[hc[0]-f*sz*0.1,hc[1]-sz*0.32],[hc[0]+f*sz*0.25,hc[1]-sz*0.5],[hc[0]+f*sz*0.35,hc[1]-sz*0.28]],3);LY(s,sol,comb,0.8,0);
  s.push([[hc[0]-f*sz*0.15,hc[1]-sz*0.08],[hc[0]+f*sz*0.42,hc[1]-sz*0.04]]);
  bHead(s,sol,hc,sz*0.42,f>0?0.35:PI-0.35,sz*0.2,sz*0.1);
  var body=blob([[x+f*sz*1.05,by-sz*0.2],[x+f*sz*0.5,by-sz*0.6],[x-f*sz*0.5,by-sz*0.62],[x-f*sz*1.25,by-sz*0.3],[x-f*sz*1.35,by+sz*0.05],[x-f*sz*0.8,by+sz*0.55],[x+f*sz*0.4,by+sz*0.65],[x+f*sz*1.0,by+sz*0.25]],6);
  LY(s,sol,body,0);
  // a few dark tail feathers and faint barring on the back (winter plumage keeps a hint)
  var tail=[[x-f*sz*1.2,by-sz*0.2],[x-f*sz*1.6,by-sz*0.1],[x-f*sz*1.25,by+sz*0.1]];LY(s,sol,tail,0.8,0);
  clipIn(s,[scallopRows(x-sz*1.4,x+sz*1.4,by-sz*0.6,by-sz*0.15,sz*0.22,sz*0.14)],body,[]);
  s.push(arc(x-f*sz*0.2,by+sz*0.05,sz*0.7,sz*0.25,0,PI));H(s,body.filter(function(p){return p[1]>by+sz*0.2;}),1.8,f*20);
  // feathered feet half sunk in snow
  [-0.2,0.25].forEach(function(d){var fx=x+f*sz*d;s.push(scallop(fx,gy-sz*0.08,sz*0.14,sz*0.1,6,0.25));});
  // drifts, wind-bent shrub twigs, rocks and a cold sky
  bg.push([[4,gy],[296,gy]]);var dr=[];for(var y=gy+4,d=1;y<194;y+=RR(R,3.6,4.6),d=-d){var w=wave(4,296,y,1.4,RR(R,40,80),R()*6);if(d<0)w.reverse();A(dr,w);}bg.push(dr);
  for(var k=0;k<RI(R,4,6);k++){var tx=RR(R,10,290),th=RR(R,16,34),tw=[[tx,gy],[tx+RR(R,-4,4),gy-th*0.5],[tx+RR(R,-8,8),gy-th]];bg.push(curve(tw,4));for(var j=0;j<3;j++){var p=lerp(tw[0],tw[2],0.3+j*0.22);bg.push([p,[p[0]+sgn(R)*RR(R,5,9),p[1]-RR(R,4,8)]]);}}
  var rk=[];rocks(rk,[],R,RR(R,10,40),RR(R,70,100),gy,RR(R,10,14),2);A(bg,rk);
  peaks(bg,R,gy-6,RR(R,40,60),RI(R,3,4),2.6);
  return fin(s,R,bg,sol,gy-7);});

S('House sparrows at a puddle',['Bath Time','Splash and Squabble','Three in the Rain Water','Gutter Gossip','After the Shower'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174);
  var pc=[150+RR(R,-15,15),gy+12],pw=RR(R,60,70),ph=RR(R,9,12),P=EP(pc[0],pc[1],pw,ph);
  // three sparrows around the puddle, one bathing with splash arcs
  var xs=[pc[0]-pw*0.75,pc[0]+RR(R,-8,8),pc[0]+pw*0.75],fs=[1,sgn(R),-1];
  xs.forEach(function(x,i){var b=i===1?pc[1]+2:gy+RR(R,2,6),sz=RR(R,13,15);var B=birdS(s,sol,R,x,b,sz,fs[i],{wg:2});
    var cap=[[x+fs[i]*sz*0.65,b-sz*2.35],[x+fs[i]*sz*1.25,b-sz*2.4],[x+fs[i]*sz*1.4,b-sz*2.1]];s.push(cap);s.push([[x+fs[i]*sz*1.1,b-sz*1.8],[x+fs[i]*sz*1.2,b-sz*1.45]]);
    if(i===1){[-1,1].forEach(function(d){s.push(arc(x+d*sz*1.8,b-sz*0.4,sz*0.6,sz*0.9,d>0?-PI*0.9:-PI*0.1,d>0?-PI*0.4:-PI*0.6));});}});
  LY(s,sol,P,0);clipIn(s,[waterS(R,4,296,pc[1]-ph,pc[1]+ph,2.6,0.6)],P,sol.slice(0,-1));
  // pavement slabs, kerb and a brick wall with a drainpipe
  var pv=[];pv.push([[4,gy],[296,gy]]);for(var y=gy+8;y<196;y+=RR(R,11,13))pv.push([[4,y],[296,y]]);
  for(var x=RR(R,10,30);x<296;x+=RR(R,34,40))pv.push([[x,gy],[x-12,196]]);behind(s,pv,sol);
  var dp=RR(R,40,260),w=[];w.push(brickS(4,gy-80,296,gy-4,RR(R,15,18),6));behind(w,[],[]);behind(bg,w,[RP(dp-5,4,dp+5,gy)]);
  bg.push(rect(dp-5,4,dp+5,gy-2));H(bg,RP(dp+1,4,dp+5,gy-2),1.6,90);bg.push(rect(dp-8,gy-8,dp+8,gy-2));
  bg.push([[4,gy-4],[296,gy-4]]);bg.push([[4,gy-80],[296,gy-80]]);bg.push(rect(4,gy-84,296,gy-80));
  behind(s,bg,sol);return sky(s,R,gy-85,sol);});

S('Pony and foal in a paddock',['Mare and Foal','Spring Legs','Close to Her Side','Paddock Morning','Long Legs, Short Mane'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),f=sgn(R),mx=150-f*RR(R,20,34);
  // the foal in front, long-legged, then the pony behind it
  var fp=horse(s,sol,mx+f*RR(R,66,76),gy+2,RR(R,0.78,0.86),f,1.6);
  var mp=horse(s,sol,mx,gy-4,RR(R,1.28,1.38),-f*sgn(R)*-1*f*f,2.2);
  var gr=[];gr.push(tufts(4,296,gy,6,R));behind(s,gr,sol);
  // post-and-rail fence and a field shelter on the hill
  var fy=gy-RR(R,34,40),fen=[];for(var x=RR(R,8,20);x<296;x+=RR(R,40,48)){fen.push(rect(x,fy-26,x+4,fy+4));H(fen,RP(x,fy-26,x+4,fy+4),1.4,90);}
  fen.push(rows(4,296,fy-20,fy-8,6));gnd(bg,R,gy);A(bg,fen);
  var sx=RR(R,30,250),sy=fy-12;bg.push(poly([[sx,sy],[sx,sy-18],[sx+34,sy-24],[sx+34,sy]]));H(bg,[[sx,sy-18],[sx+34,sy-24],[sx+34,sy-20],[sx,sy-14]],1.4,0);H(bg,RP(sx+4,sy-12,sx+30,sy),2,90);
  hills(bg,R,fy-12,RR(R,20,30),5,[RP(sx-1,sy-26,sx+35,sy+1)]);
  return fin(s,R,bg,sol,fy-13);});

S('Kitten with a ball of yarn',['Wool Gathering','Tangled Up','The Big Pounce','Paws in the Strands','Knitting Abandoned'],function(R){
  var s=[],sol=[],fy=RR(R,160,166),f=sgn(R),kx=150-f*RR(R,30,45),sc=RR(R,1.15,1.3);
  // the yarn ball in front of the kitten, wound in crossing arcs, strand trailing off
  var yx=kx+f*RR(R,58,66)*sc,yr=RR(R,15,18),yc=[yx,fy+8-yr];var Y=EP(yc[0],yc[1],yr,yr);LY(s,sol,Y,0);
  for(var i=0;i<5;i++){var a=i*0.6+R()*0.3;clipIn(s,[rotateAbout(arc(yc[0],yc[1]+yr*0.9,yr*1.4,yr*1.1,-PI*0.95,-PI*0.05),yc[0],yc[1],a)],Y,[]);}
  clipIn(s,[rotateAbout(rows(yc[0]-yr,yc[0]+yr,yc[1]-yr,yc[1]+yr,2.2),yc[0],yc[1],0.7)],[[yc[0],yc[1]+yr],[yc[0]+yr,yc[1]],[yc[0]+yr,yc[1]+yr]],[]);
  var str=curve([[yc[0]-f*yr*0.6,yc[1]+yr*0.8],[yx-f*30,fy+14],[kx-f*10,fy+22],[kx-f*60,fy+16],[kx-f*90,fy+26]],8);s.push(str);
  // kitten crouched, one paw raised toward the yarn
  var hc=[kx+f*26*sc,fy-28*sc];
  [-1,1].forEach(function(e){var E=EP(hc[0]+f*2*sc+e*5*sc,hc[1]-1*sc,2.6*sc,3*sc);LY(s,sol,E,0);s.push([[hc[0]+f*2*sc+e*5*sc,hc[1]-3.6*sc],[hc[0]+f*2*sc+e*5*sc,hc[1]+1.6*sc]]);});
  s.push([[hc[0]+f*2*sc-1.5*sc,hc[1]+4*sc],[hc[0]+f*2*sc+1.5*sc,hc[1]+4*sc],[hc[0]+f*2*sc,hc[1]+6*sc],[hc[0]+f*2*sc-1.5*sc,hc[1]+4*sc]]);
  [-1,1].forEach(function(d){[-1,2].forEach(function(w){s.push([[hc[0]+f*2*sc+d*4*sc,hc[1]+6*sc],[hc[0]+f*2*sc+d*16*sc,hc[1]+(5+w)*sc]]);});});
  var head=blob([[hc[0]-12*sc,hc[1]+3*sc],[hc[0]-11*sc,hc[1]-14*sc],[hc[0]-4*sc,hc[1]-9*sc],[hc[0]+4*sc,hc[1]-9*sc],[hc[0]+11*sc,hc[1]-14*sc],[hc[0]+12*sc,hc[1]+3*sc],[hc[0],hc[1]+10*sc]],4);LY(s,sol,head,0);
  HX(s,[[[hc[0]-8*sc,hc[1]-8*sc],[hc[0]-2*sc,hc[1]-8*sc],[hc[0]-5*sc,hc[1]-4*sc]],[[hc[0]+8*sc,hc[1]-8*sc],[hc[0]+2*sc,hc[1]-8*sc],[hc[0]+5*sc,hc[1]-4*sc]]],1.6,90);
  limb(s,sol,[[kx+f*18*sc,fy-12*sc],[kx+f*30*sc,fy-16*sc],[kx+f*38*sc,fy-10*sc]],3*sc,2.4*sc,0,0);
  limb(s,sol,[[kx+f*14*sc,fy-8*sc],[kx+f*20*sc,fy-2*sc],[kx+f*26*sc,fy]],3.2*sc,2.6*sc,0,0);
  var body=blob([[kx+f*20*sc,fy-20*sc],[kx-f*4*sc,fy-26*sc],[kx-f*26*sc,fy-18*sc],[kx-f*30*sc,fy-4*sc],[kx-f*16*sc,fy],[kx+f*8*sc,fy-2*sc]],6);LY(s,sol,body,0);
  clipIn(s,[rotateAbout(zz(kx-40*sc,kx+40*sc,fy-40*sc,fy,6),kx,fy-14*sc,f*0.3)],body,[]);
  limb(s,sol,[[kx-f*26*sc,fy-12*sc],[kx-f*44*sc,fy-22*sc],[kx-f*48*sc,fy-38*sc],[kx-f*42*sc,fy-44*sc]],2.8*sc,2*sc,1.4,0);
  // rug with fringe on the floorboards, knitting basket behind
  var rg=[[4,fy+2],[296,fy+2],[296,fy+30],[4,fy+30]],ru=[];ru.push(poly(rg));ru.push(rows(4,296,fy+8,fy+26,6));ru.push(comb(4,296,fy+34,4,5));behind(s,ru,sol);
  var bx=150+f*RR(R,90,110),bk=[[bx-20,fy-2],[bx-24,fy-30],[bx+24,fy-30],[bx+20,fy-2]],bb=[];bb.push(poly(bk));bb.push(zz(bx-22,bx+22,fy-30,fy-2,3.4));bb.push(arc(bx,fy-30,24,18,PI,TAU));
  bb.push([[bx-6,fy-34],[bx+16,fy-60]]);bb.push([[bx+4,fy-34],[bx-12,fy-58]]);behind(s,bb,sol);sol.push(bk.concat(arc(bx,fy-30,24,18,0,-PI)));
  return room(s,R,fy,sol,'stripes');});

S('Mallard drake on a log',['Green Head, White Collar','Drake at Rest','Morning Preening','The Curl in the Tail','Still Water'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),ly=RR(R,138,146),x=RR(R,135,160),sz=RR(R,30,34),by=ly-sz*0.55-6;
  var hc=[x+f*sz*1.1,by-sz*0.95];
  // glossy dark head with bill, white collar, chestnut breast, curled tail feathers
  eye(s,hc[0]+f*sz*0.08,hc[1]-sz*0.08,sz*0.06);
  var bill=blob([[hc[0]+f*sz*0.25,hc[1]-sz*0.02],[hc[0]+f*sz*0.8,hc[1]+sz*0.08],[hc[0]+f*sz*0.8,hc[1]+sz*0.16],[hc[0]+f*sz*0.25,hc[1]+sz*0.18]],3);LY(s,sol,bill,0);
  var head=EP(hc[0],hc[1],sz*0.33,sz*0.28);LY(s,sol,head,1.1,f*20);
  var neck=[[hc[0]-f*sz*0.22,hc[1]+sz*0.15],[hc[0]+f*sz*0.2,hc[1]+sz*0.15],[x+f*sz*0.9,by-sz*0.2],[x+f*sz*0.45,by-sz*0.25]];LY(s,sol,neck,1.1,f*20);
  s.push([lerp(neck[0],neck[3],0.75),lerp(neck[1],neck[2],0.75)]);s.push([lerp(neck[0],neck[3],0.82),lerp(neck[1],neck[2],0.82)]);
  var curl=spiral(x-f*sz*1.1,by-sz*0.45,1,sz*0.12,1.2,f>0?PI:0);s.push(curl);
  var body=blob([[x+f*sz*1.15,by-sz*0.1],[x+f*sz*0.6,by-sz*0.35],[x-f*sz*0.6,by-sz*0.4],[x-f*sz*1.3,by-sz*0.2],[x-f*sz*1.05,by+sz*0.25],[x,by+sz*0.42],[x+f*sz*0.95,by+sz*0.28]],6);LY(s,sol,body,0);
  var breast=body.filter(function(p){return (p[0]-x)*f>sz*0.45;});H(s,breast,1.6,f*60);
  var wing=blob([[x+f*sz*0.4,by-sz*0.2],[x-f*sz*0.7,by-sz*0.3],[x-f*sz*1.2,by-sz*0.15],[x-f*sz*0.5,by+sz*0.15]],4);s.push(poly(wing));H(s,wing,2.4,f*15);
  s.push([[x-f*sz*0.6,by+sz*0.05],[x-f*sz*0.2,by+sz*0.1]]);
  s.push([[x,by+sz*0.4],[x+f*sz*0.1,ly-6],[x+f*sz*0.4,ly-6]]);
  // the log lying over the shallows, reeds behind, rippled water
  logH(s,sol,RR(R,50,70),ly,RR(R,8,10),RR(R,150,170),3.6);
  var wy=ly-RR(R,18,26);bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,194,RR(R,4.6,5.4),1.2));
  for(var k=0;k<RI(R,8,12);k++){var rx=RR(R,6,294),rh=RR(R,24,50);bg.push([[rx,wy],[rx+RR(R,-3,3),wy-rh]]);if(R()<0.4){bg.push(lens([rx,wy-rh+2],[rx+RR(R,-1,1),wy-rh+14],2.2));}}
  bg.push(tufts(4,296,wy,8,R));
  return fin(s,R,bg,sol,wy-1);});

S('Nanny goat on a stump',['King of the Stump','Beard and Bell','Up Where She Likes','Browsing Height','Yard Goat'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,182),f=sgn(R),cx=RR(R,140,160),st=RR(R,26,32),top=gy-st;
  var o={cx:cx,gy:top,L:RR(R,52,58),H:RR(R,24,27),leg:RR(R,22,25),f:f,nl:RR(R,13,16),nu:RR(R,0.6,0.8),hl:17,hh:11,lw:2.8,g:2.2,ear:0.3,bodyG:0,legs:[0.3,-0.3]};
  var hd=q4hd(o);
  // horns swept back, beard, collar with bell
  horn(s,sol,[[hd[0]-f*1,hd[1]-5],[hd[0]-f*6,hd[1]-13],[hd[0]-f*13,hd[1]-15]],2.2,0.7,0,0);
  var beard=[[hd[0]+f*9,hd[1]+5],[hd[0]+f*6,hd[1]+15],[hd[0]+f*3,hd[1]+5]];LY(s,sol,beard,1,0);
  var bell=EP(hd[0]-f*6,hd[1]+18,2.6,3);LY(s,sol,bell,0.8,0);
  var q=Q4(s,sol,R,o);topH(s,q.body,q.top+o.H*0.35,2.2,f*25);belly(s,q.body,q.bot-5,1.6,0);
  limb(s,sol,[q.tail,[q.tail[0]-f*4,q.tail[1]-6]],2.2,0.8,0,0);
  // stump with rings and bark
  var sw=o.L*0.55+6,sx=cx;var sp=[[sx-sw,gy],[sx-sw+3,top]].concat(arc(sx,top,sw-3,4,PI,0)).concat([[sx+sw,gy]]);LY(s,sol,sp,0);
  s.push(ellipse(sx,top,sw-3,4));s.push(ellipse(sx,top,sw*0.6,2.4));clipIn(s,[zz(sx-sw,sx+sw,top,gy,3.4)],sp,[]);
  s.push([[sx-sw-8,gy],[sx-sw,gy-6]]);s.push([[sx+sw+8,gy],[sx+sw,gy-6]]);
  // farmyard: wattle fence, a shed and hills
  var fy=gy-RR(R,30,36),fen=[];fen.push([[4,fy-18],[296,fy-18]]);fen.push(zz(4,296,fy-24,fy,3));fen.push([[4,fy],[296,fy]]);
  gnd(bg,R,gy);behind(bg,fen,[]);var hx=RR(R,20,240);bg.push(poly([[hx,fy-18],[hx,fy-44],[hx+20,fy-58],[hx+40,fy-44],[hx+40,fy-18]]));bg.push(rect(hx+14,fy-38,hx+26,fy-24));
  hills(bg,R,fy-18,RR(R,16,26),5,[[[hx,fy-18],[hx,fy-44],[hx+20,fy-58],[hx+40,fy-44],[hx+40,fy-18]]]);
  return fin(s,R,bg,sol,fy-19);});

S('Angelfish among sea fans',['Sail-Finned','Reef Diamond','Stripes in the Blue','Gliding Between Fans','Warm Water Angel'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,88,98),sc=RR(R,1.4,1.55);
  // tall disc body with long dorsal and anal fins, vertical stripes
  var body=blob([[cx+f*26*sc,cy],[cx+f*10*sc,cy-18*sc],[cx-f*12*sc,cy-16*sc],[cx-f*22*sc,cy],[cx-f*12*sc,cy+16*sc],[cx+f*10*sc,cy+18*sc]],6);
  eye(s,cx+f*17*sc,cy-3*sc,2.4*sc);s.push(arc(cx+f*24*sc,cy+2*sc,2.5*sc,2*sc,f>0?PI*0.5:PI*0.5,f>0?PI*1.2:-PI*0.2));
  LY(s,sol,body,0);
  [[-6,4.5],[6,3.2],[-16,3]].forEach(function(b){var x0=cx+f*b[0]*sc,w=b[1]*sc,P=RP(x0-w,cy-30*sc,x0+w,cy+30*sc);clipIn(s,[zz(x0-w,x0+w,cy-30*sc,cy+30*sc,1.3)],body,[]);s.push([[x0-w,cy-14*sc],[x0-w,cy+14*sc]]);});
  var df=blob([[cx+f*8*sc,cy-17*sc],[cx-f*4*sc,cy-36*sc],[cx-f*26*sc,cy-50*sc],[cx-f*16*sc,cy-24*sc],[cx-f*12*sc,cy-15*sc]],5);LY(s,sol,df,0);H(s,df,2.2,f*70);
  var af=blob([[cx+f*8*sc,cy+17*sc],[cx-f*4*sc,cy+36*sc],[cx-f*26*sc,cy+50*sc],[cx-f*16*sc,cy+24*sc],[cx-f*12*sc,cy+15*sc]],5);LY(s,sol,af,0);H(s,af,2.2,-f*70);
  var tf=[[cx-f*20*sc,cy-6*sc],[cx-f*32*sc,cy-12*sc],[cx-f*30*sc,cy],[cx-f*32*sc,cy+12*sc],[cx-f*20*sc,cy+6*sc]];LY(s,sol,tf,0);H(s,tf,1.8,90);
  s.push(quad([cx+f*14*sc,cy+10*sc],[cx+f*14*sc,cy+30*sc],[cx+f*4*sc,cy+44*sc],10));
  // sea fans: branching nets rising from the bed, seabed, light rays from above
  var by=RR(R,176,182);
  for(var k=0;k<RI(R,3,4);k++){var fx=RR(R,10,290),fh=RR(R,60,100),fw=fh*RR(R,0.5,0.7),root=[fx,by];
    var tips=[];for(var t=0;t<9;t++){var a=-PI/2+(t-4)*0.2;tips.push([fx+Math.cos(a)*fw*(t%2?0.85:1),by-6+Math.sin(a)*fh*(t%2?0.85:1)]);}
    var br=[root];tips.forEach(function(tp,i){br.push(lerp(root,tp,0.4),tp,lerp(root,tp,0.4));});bg.push(br);
    var outline=[root].concat(tips).concat([root]);clipIn(bg,[rotateAbout(rows(fx-fw,fx+fw,by-fh-8,by,4.6),fx,by-fh/2,0.6),rotateAbout(rows(fx-fw,fx+fw,by-fh-8,by,4.6),fx,by-fh/2,-0.6)],outline,[]);}
  var bed=[];seabed(bed,R,by,0);A(bg,bed);
  behind(s,bg,sol);var w=[];w.push(waterS(R,4,296,6,by-4,RR(R,6.5,7.5),1));behind(s,w,sol.concat(bg.length?[]:[]));return s;});

S('Cricket on a leaf',['Evening Fiddler','Song at Dusk','Long Antennae','The Chirper','Garden Musician'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,98,106),sc=RR(R,1.55,1.7);
  // head with long antennae sweeping back
  var hc=[cx+f*30*sc,cy-2*sc];eye(s,hc[0]+f*2*sc,hc[1]-2*sc,2*sc);
  s.push(curve([[hc[0]+f*4*sc,hc[1]-5*sc],[hc[0]+f*20*sc,hc[1]-30*sc],[hc[0]-f*20*sc,hc[1]-52*sc],[hc[0]-f*80*sc,hc[1]-50*sc]],8));
  s.push(curve([[hc[0]+f*2*sc,hc[1]-6*sc],[hc[0]+f*10*sc,hc[1]-24*sc],[hc[0]-f*30*sc,hc[1]-34*sc],[hc[0]-f*70*sc,hc[1]-28*sc]],8));
  var head=EP(hc[0],hc[1],7*sc,7.5*sc);LY(s,sol,head,1,f*60);
  // legs: big jumping hind leg, four smaller legs
  var hl=[[cx-f*4*sc,cy+2*sc],[cx-f*20*sc,cy-14*sc],[cx-f*36*sc,cy+10*sc]];limb(s,sol,hl.slice(0,2),4.2*sc,2.6*sc,1.2,f*30);limb(s,sol,[hl[1],hl[2]],1.8*sc,1*sc,0,0);
  s.push(spikes(curve([hl[1],hl[2]],6),2,2.2*sc,f));
  [[14,4],[6,6]].forEach(function(l){bugLeg(s,sol,[cx+f*l[0]*sc,cy+5*sc],f*l[1]*sc*2,12*sc,3*sc);});
  // body, folded wings with veins, cerci
  var body=blob([[cx+f*24*sc,cy-6*sc],[cx+f*10*sc,cy-9*sc],[cx-f*22*sc,cy-6*sc],[cx-f*30*sc,cy+1*sc],[cx-f*20*sc,cy+7*sc],[cx+f*20*sc,cy+7*sc]],6);
  var pron=RP(cx+f*12*sc,cy-9*sc,cx+f*24*sc,cy+6*sc);LY(s,sol,[[cx+f*12*sc,cy-9*sc],[cx+f*24*sc,cy-7*sc],[cx+f*24*sc,cy+5*sc],[cx+f*12*sc,cy+6*sc]],1.2,90);
  LY(s,sol,body,0);clipIn(s,[rotateAbout(zz(cx-34*sc,cx+14*sc,cy-12*sc,cy+8*sc,2.2),cx,cy,f*0.5)],[[cx+f*12*sc,cy-9*sc],[cx-f*28*sc,cy-6*sc],[cx-f*28*sc,cy+2*sc],[cx+f*12*sc,cy+2*sc]],[]);
  s.push([[cx+f*10*sc,cy+1*sc],[cx-f*28*sc,cy-1*sc]]);s.push([[cx-f*29*sc,cy+2*sc],[cx-f*40*sc,cy+4*sc]]);s.push([[cx-f*28*sc,cy+5*sc],[cx-f*38*sc,cy+10*sc]]);
  // the leaf beneath, a stem, a second leaf; dusk sky behind
  var l0=[cx-f*110,cy+24],l1=[cx+f*120,cy+6];var L=leafL(s,sol,l0,l1,RR(R,18,22),0);
  for(var v=1;v<7;v++){var p=lerp(l0,l1,v/7);s.push([p,[p[0]+f*10,p[1]-13]]);s.push([p,[p[0]+f*10,p[1]+12]]);}
  clipIn(s,[rotateAbout(rows(cx-130,cx+130,cy+8,cy+40,2.6),cx,cy+20,-0.06*f)],L,sol.slice(0,-1).concat([]));
  var stem=[l0,[l0[0]-f*10,l0[1]+30],[l0[0]-f*4,196]];bg.push(curve(stem,6));
  var L2=lens([l0[0]-f*8,l0[1]+40],[l0[0]+f*70,l0[1]+70],12);bg.push(L2);H(bg,L2,2.4,30);bg.push(tufts(4,296,194,12,R));
  behind(s,bg,sol);return sky(s,R,192,sol);});

S('Fireflies in a jar',['Summer Lantern','Caught for an Hour','Jar of Lights','Porch at Dusk','Let Them Go at Bedtime'],function(R){
  var s=[],sol=[],bg=[],ry=RR(R,150,156),jx=RR(R,135,160),jw=RR(R,28,32),jh=RR(R,66,72),top=ry-jh;
  // fireflies inside: tiny spiral glows with little bodies
  for(var i=0;i<RI(R,5,7);i++){var fx=jx+RR(R,-jw*0.6,jw*0.6),fy=top+14+RR(R,0,jh-26);s.push(spiral(fx,fy,0.5,3.2,2,R()*6));s.push([[fx+3.2,fy],[fx+6,fy-1.5]]);}
  // mason jar: shoulders, threaded neck, lid with punched holes, ribs, glint
  var jar=[[jx-jw,ry-4]].concat(arc(jx-jw+4,ry-4,4,4,PI,PI/2).reverse()).concat([[jx-jw,ry-4],[jx-jw,top+16],[jx-jw*0.72,top+6],[jx-jw*0.72,top],[jx+jw*0.72,top],[jx+jw*0.72,top+6],[jx+jw,top+16],[jx+jw,ry-4],[jx+jw-4,ry],[jx-jw+4,ry]]);
  var J=[[jx-jw,ry-4],[jx-jw,top+16],[jx-jw*0.72,top+6],[jx-jw*0.72,top],[jx+jw*0.72,top],[jx+jw*0.72,top+6],[jx+jw,top+16],[jx+jw,ry-4],[jx+jw-4,ry],[jx-jw+4,ry]];
  var lid=RP(jx-jw*0.8,top-9,jx+jw*0.8,top);LY(s,sol,lid,1.6,90);s.push(rows(jx-jw*0.72,jx+jw*0.72,top+1.5,top+5,1.8));
  LY(s,sol,J,0);s.push([[jx-jw+4,top+20],[jx-jw+4,ry-10]]);s.push([[jx-jw+8,top+22],[jx-jw+8,top+40]]);
  s.push(arc(jx,ry-10,jw,3,0,PI));
  // grass stems put in the jar for them
  [[-8,0.2],[4,-0.15],[10,0.1]].forEach(function(g){s.push(curve([[jx+g[0],ry-6],[jx+g[0]+g[1]*30,ry-30],[jx+g[0]+g[1]*50,ry-50]],5));});
  // porch rail and boards, balusters, a field and treeline at dusk with more fireflies near the rail
  var rail=[[4,ry],[296,ry],[296,ry+7],[4,ry+7]],rl=[];rl.push(poly(rail));rl.push(rows(4,296,ry+2,ry+5,1.8));
  for(var x=10;x<296;x+=RR(R,15,18)){rl.push(rect(x,ry+7,x+5,196));rl.push(zz(x+2.5,x+5,ry+7,196,1.25));}behind(s,rl,sol);sol.push(rail);
  var gy=ry-RR(R,16,22);bg.push(tufts(4,296,gy,8,R));bg.push(rows(4,296,gy+3,ry-1,3.6));
  for(var k=0;k<RI(R,5,7);k++){var tx=RR(R,10,290),tr=RR(R,12,20);var c=scallop(tx,gy-tr*1.2,tr,tr*0.9,8,0.1);bg.push(c);H(bg,c.slice(0,-1),1.6,RR(R,30,60));}
  behind(s,bg,sol);return sky(s,R,gy-2,sol);});

S('Blue crab in a bushel basket',['Today\'s Catch','Claws Over the Rim','Bay Bounty','Steamer Bound','Dockside Bushel'],function(R){
  var s=[],sol=[],dy=RR(R,166,172),f=sgn(R),bx=150-f*RR(R,30,45),bw=RR(R,40,44),bh=RR(R,52,58),top=dy-bh;
  function crab(cx,cy,sz,a,front){var st=[];var body=blob([[cx-sz*1.6,cy],[cx-sz*0.8,cy-sz*0.55],[cx+sz*0.8,cy-sz*0.55],[cx+sz*1.6,cy],[cx+sz*0.8,cy+sz*0.45],[cx-sz*0.8,cy+sz*0.45]],5);
    [-1,1].forEach(function(d){var c0=[cx+d*sz*0.7,cy-sz*0.3],c1=[cx+d*sz*1.5,cy-sz*1.0],c2=[cx+d*sz*1.1,cy-sz*1.6];limb(st,sol,[c0,c1],sz*0.18,sz*0.15,0,0);
      var claw=[[c1[0],c1[1]],[c2[0]+d*sz*0.4,c2[1]],[c2[0]-d*sz*0.1,c2[1]-sz*0.25],[c1[0]-d*sz*0.15,c1[1]-sz*0.2]];LY(st,sol,claw,sz*0.12,30);
      for(var l=0;l<3;l++){var p=[cx+d*sz*(0.8+l*0.2),cy+sz*0.1],k=[p[0]+d*sz*(0.8+l*0.2),p[1]-sz*0.2+l*sz*0.2],e=[k[0]+d*sz*0.4,k[1]+sz*0.6];st.push([p,k,e]);}
      var pd=[[cx+d*sz*0.9,cy+sz*0.3],[cx+d*sz*1.9,cy+sz*0.6],[cx+d*sz*2.1,cy+sz*0.95],[cx+d*sz*1.6,cy+sz*0.9]];st.push(pd);});
    st=rotateAbout?st:st;var P=body;if(front){eye(st,cx-sz*0.25,cy-sz*0.6,sz*0.12);eye(st,cx+sz*0.25,cy-sz*0.6,sz*0.12);}
    LY(st,sol,P,0);clipIn(st,[zz(cx-sz*1.6,cx+sz*1.6,cy-sz*0.6,cy+sz*0.5,sz*0.18)],P,[]);
    st.forEach(function(x){s.push(a?rotateAbout(x,cx,cy,a):x);});}
  // one crab loose on the dock in front, crabs heaped in the basket
  crab(150+f*RR(R,60,80),dy+12,RR(R,11,13),0,true);
  crab(bx-12,top-6,9,-0.3,true);crab(bx+14,top-10,9.5,0.35,false);crab(bx,top-16,8.5,0.1,true);
  // bushel basket: tapered staves, hoops, handles
  var bk=[[bx-bw*0.8,dy],[bx-bw,top],[bx+bw,top],[bx+bw*0.8,dy]];
  [-1,1].forEach(function(d){s.push(arc(bx+d*bw*0.92,top+8,5,6,d>0?-PI/2:PI/2,d>0?PI/2:PI*1.5));});
  LY(s,sol,bk,0);var stv=[],d2=1;for(var t=0;t<=12;t++){var xt=bx-bw+t*bw/6,xb=bx-bw*0.8+t*bw*0.8/6;if(d2>0)stv.push([xt,top],[xb,dy]);else stv.push([xb,dy],[xt,top]);d2=-d2;}clipIn(s,[stv],bk,[]);
  [0.2,0.55,0.9].forEach(function(t){var y=top+bh*t,w=bw*(1-0.2*t);var hp=RP(bx-w,y-2,bx+w,y+2);s.push(rect(bx-w,y-2,bx+w,y+2));H(s,hp,1.2,0);});
  // dock planks, piling with rope, water and a far shore
  var dk=[];planks(4,dy,296,196,RR(R,6,7)).forEach(function(p){dk.push(p);});for(var x=RR(R,20,40);x<296;x+=RR(R,60,80))dk.push([[x,dy],[x+RR(R,-6,6),196]]);behind(s,dk,sol);
  var px=150+f*RR(R,110,125),pl=RP(px-8,dy-70,px+8,dy),bg=[];LY(s,sol,pl,0);clipIn(s,[zz(px-8,px+8,dy-70,dy,3)],RP(px,dy-70,px+8,dy),[]);s.push(ellipse(px,dy-70,8,2.6));
  for(var r=0;r<3;r++)s.push(arc(px,dy-40+r*4,9,2.4,0,PI));
  var wy=dy-RR(R,40,46);bg.push(waterS(R,4,296,wy+4,dy-2,4.6,1));bg.push([[4,wy],[296,wy]]);hills(bg,R,wy,RR(R,8,14),4);
  return fin(s,R,bg,sol,wy-1);});

// ---- batch 29 chunk B: objects, food, instruments, toys, furniture ----
S('Sad iron on a trivet',['Heated on the Range','Pressing Day','Cast and Heavy','Monday Linen','Resting Hot'],function(R){
  var s=[],sol=[],ty=RR(R,150,156),f=sgn(R),cx=RR(R,130,150);
  // iron: pointed sole plate, rounded body, handle arch
  var w=RR(R,70,76),h=RR(R,30,34),b=ty-8,nose=cx+f*w*0.6,back=cx-f*w*0.5;
  var hd=[[back+f*8,b-h],[back+f*12,b-h-22],[nose-f*18,b-h-22],[nose-f*10,b-h-6]],hp=tube(curve(hd,8),function(){return 3;});LY(s,sol,hp.P,0);
  s.push(rect(back+f*6-3,b-h-6,back+f*6+3,b-h));s.push(rect(nose-f*12-3,b-h-8,nose-f*12+3,b-h));
  var body=[[back,b-4],[back,b-h+6]].concat(quad([back,b-h+6],[back,b-h],[back+f*12,b-h],10)).concat(quad([back+f*12,b-h],[nose-f*8,b-h],[nose,b-4],14));
  LY(s,sol,body,0);clipIn(s,[zz(cx-w,cx+w,b-h-2,b,2.2)],body.filter(function(p){return (p[0]-cx)*f<w*0.1;}).concat([[cx,b-4]]),[]);
  var sole=[[back-f*2,b-4],[nose+f*4,b-4],[nose+f*2,b],[back-f*2,b]];LY(s,sol,sole,1.4,0);
  // ornate trivet: frame with scroll pattern and three feet
  var tw=w*0.75,trv=[[cx-tw,b],[cx+tw,b],[cx+tw,b+4],[cx-tw,b+4]];LY(s,sol,trv,0);
  for(var i=0;i<5;i++){var x=cx-tw+tw*0.2+i*tw*0.4;s.push(spiral(x,b+2,0.4,1.8,1.2,0));}
  [-1,0,1].forEach(function(d){s.push([[cx+d*tw*0.85,b+4],[cx+d*tw*0.9,ty]]);});
  // folded linen stack and a sprinkler bottle beside it
  var lx=cx-f*RR(R,85,95),ln=RP(lx-26,ty-28,lx+26,ty);LY(s,sol,ln,0);s.push(rows(lx-26,lx+26,ty-24,ty-2,3.6));
  var sx=cx+f*RR(R,80,90),bt=[[sx-9,ty],[sx-9,ty-30],[sx-4,ty-36],[sx-4,ty-44],[sx+4,ty-44],[sx+4,ty-36],[sx+9,ty-30],[sx+9,ty]];LY(s,sol,bt,0);s.push(rect(sx-5,ty-50,sx+5,ty-44));H(s,RP(sx+3,ty-28,sx+9,ty-2),1.4,90);
  return onTable(s,R,ty,sol);});

S('Camping stove with a pot',['Coffee at the Trailhead','Blue Flame Breakfast','Water Nearly Boiling','Base Camp Kitchen','Morning on the Ridge'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174),f=sgn(R),cx=RR(R,135,160);
  // the pot with lid and wire bail, steam curls rising from the lid
  var pw=RR(R,26,30),ph=RR(R,24,28),pb=gy-34,pt=pb-ph;
  s.push(curve([[cx-4,pt-8],[cx-9,pt-20],[cx+2,pt-32],[cx-6,pt-46]],6));s.push(curve([[cx+6,pt-8],[cx+12,pt-22],[cx+4,pt-34]],6));
  s.push(arc(cx,pt-6,pw*0.7,10,PI,TAU));
  var lid=[[cx-pw-2,pt],[cx-pw+4,pt-6],[cx+pw-4,pt-6],[cx+pw+2,pt]];LY(s,sol,lid,0);s.push(rect(cx-4,pt-10,cx+4,pt-6));
  var pot=RP(cx-pw,pt,cx+pw,pb);LY(s,sol,pot,0);clipIn(s,[zz(cx+pw*0.3,cx+pw,pt,pb,2)],pot,[]);s.push(rows(cx-pw,cx+pw,pt+6,pt+10,4));
  // burner head with flame tongues, pot supports, fuel canister
  [-1,-0.5,0,0.5,1].forEach(function(d){s.push([[cx+d*pw*0.6,pb+6],[cx+d*pw*0.6+2,pb+1],[cx+d*pw*0.6-1,pb-1]]);});
  var bh=RP(cx-14,pb+6,cx+14,pb+11);LY(s,sol,bh,1.2,0);
  [-1,1].forEach(function(d){s.push([[cx+d*pw*0.95,pb],[cx+d*16,pb+12]]);});
  var can=[[cx-22,gy],[cx-22,pb+18]].concat(arc(cx,pb+18,22,7,PI,TAU)).concat([[cx+22,gy]]);LY(s,sol,can,0);clipIn(s,[zz(cx+8,cx+22,pb+12,gy,2.2)],can,[]);
  s.push([[cx-22,pb+28],[cx+22,pb+28]]);s.push([[cx-22,gy-6],[cx+22,gy-6]]);s.push(rect(cx-6,pb+11,cx+6,pb+18));
  // enamel mug and a log seat, flat rock under the stove
  var mx=cx+f*RR(R,50,60),mg=RP(mx-9,gy-22,mx+9,gy);LY(s,sol,mg,0);s.push(arc(mx+f*9,gy-11,7,7,f>0?-PI/2:PI/2,f>0?PI/2:PI*1.5));s.push(ellipse(mx,gy-22,9,2.4));
  var rk=stone(R,cx-46,gy-4,cx+46,gy+6);LY(s,sol,rk,2.2,30);
  logH(s,sol,cx-f*RR(R,90,110)-30,gy-8,RR(R,9,11),60,3.6);
  // tent and peaks behind
  var tx=cx-f*RR(R,70,90),tn=[[tx-40,gy-6],[tx,gy-56],[tx+40,gy-6]];bg.push(poly(tn));bg.push([[tx,gy-56],[tx+10,gy-6]]);H(bg,[[tx,gy-56],[tx+40,gy-6],[tx+10,gy-6]],2.2,70);bg.push([[tx,gy-56],[tx-4,gy-64]]);
  gnd(bg,R,gy);for(var k=0;k<3;k++)pineT(bg,RR(R,10,290),gy-6,RR(R,0.9,1.3),2.6);peaks(bg,R,gy-6,RR(R,50,70),RI(R,2,3),2.6);
  return fin(s,R,bg,sol,gy-7);});

S('Open umbrella in the rain',['Downpour Shelter','Ribs and Raindrops','Puddle Walk','Under Canvas Sky','The Spare by the Door'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,170,176),f=sgn(R),cx=RR(R,135,160),cy=RR(R,58,66),r=RR(R,62,70),tilt=f*RR(R,0.1,0.2);
  // canopy of scalloped panels, ribs, ferrule, crook handle
  var rim=[];for(var i=0;i<=8;i++){var a=PI+i*PI/8;rim.push([cx+r*Math.cos(a),cy+r*0.55*Math.sin(a)*0+r*0.18]);}
  var top=[cx,cy-r*0.55],can=[];for(var j=0;j<8;j++){var p0=[cx-r+j*r/4,cy+r*0.18],p1=[cx-r+(j+1)*r/4,cy+r*0.18];can=can.concat(quad(p0,[(p0[0]+p1[0])/2,p0[1]-6],p1,6).slice(j?1:0));}
  var dome=can.concat(quad([cx+r,cy+r*0.18],[cx+r*0.9,cy-r*0.5],top,14).slice(1)).concat(quad(top,[cx-r*0.9,cy-r*0.5],[cx-r,cy+r*0.18],14).slice(1));
  var D=rotateAbout(dome,cx,cy+60,tilt);
  var shaft=rotateAbout([[cx,cy+r*0.1],[cx,cy+r*1.45]],cx,cy+60,tilt),hk=rotateAbout(arc(cx-7,cy+r*1.45,7,8,0,PI),cx,cy+60,tilt);
  s.push(shaft);var H1=tube(hk,function(){return 1.8;});LY(s,sol,H1.P,0);
  LY(s,sol,D,0);
  for(var k=0;k<=8;k++){var bp=[cx-r+k*r/4,cy+r*0.18],ctl=[cx-r+k*r/4*1.0,cy-r*0.45+Math.abs(k-4)*r*0.08];s.push(rotateAbout(quad(top,[ (top[0]+bp[0])/2+(bp[0]-cx)*0.25,ctl[1]],bp,10),cx,cy+60,tilt));}
  for(var k2=0;k2<8;k2+=2){var P=rotateAbout([top].concat(quad([cx-r+k2*r/4,cy+r*0.18],[cx-r+k2*r/4+r/8,cy+r*0.18-6],[cx-r+(k2+1)*r/4,cy+r*0.18],6)),cx,cy+60,tilt);H(s,P,2,60);}
  s.push(rotateAbout([[cx,cy-r*0.55],[cx,cy-r*0.72]],cx,cy+60,tilt));
  // rain: slanted dashes everywhere except under the umbrella; puddle rings on the pavement
  var rain=[];for(var y=8;y<gy-4;y+=RR(R,11,13)){var p=[],d=1;for(var x=6+R()*8;x<292;x+=RR(R,13,17)){p.push([x,y],[x-3,y+6]);}rain.push.apply(rain,p.reduce(function(a,q,i){if(i%2===0)a.push([q,p[i+1]]);return a;},[]));}
  var shelter=D.concat([[cx+r,gy],[cx-r,gy]]);behind(bg,rain,[poly(shelter)]);
  for(var m=0;m<RI(R,4,6);m++){var px=RR(R,20,280),py=RR(R,gy+8,190);bg.push(ellipse(px,py,RR(R,8,14),2.4));bg.push(ellipse(px,py,RR(R,3,5),1));}
  var pv=[];pv.push([[4,gy],[296,gy]]);pv.push(rows(4,296,gy+6,194,RR(R,5,7)));A(bg,pv);
  // railings and a lamp post at the back
  var lx=cx-f*RR(R,90,110);bg.push(rect(lx-2,40,lx+2,gy));bg.push(poly([[lx-8,40],[lx+8,40],[lx+5,26],[lx-5,26]]));bg.push(comb(4,296,gy,26,6));bg.push([[4,gy-26],[296,gy-26]]);
  behind(s,bg,sol);return s;});

S('Milking stool and pail',['Five O\'Clock in the Byre','Three Legs, One Bucket','Morning Milk','Barn Corner','Fresh and Foaming'],function(R){
  var s=[],sol=[],fy=RR(R,164,170),f=sgn(R),cx=RR(R,130,150);
  // galvanized pail: tapered body, rolled rim, bail handle, ribs, foam top
  var px=cx+f*RR(R,40,48),pw=RR(R,20,23),ph=RR(R,38,42),pt=fy-ph;
  s.push(arc(px,pt,pw+3,20,PI,TAU));
  var pail=[[px-pw*0.82,fy],[px-pw,pt],[px+pw,pt],[px+pw*0.82,fy]];LY(s,sol,pail,0);s.push(ellipse(px,pt,pw,3.6));s.push(scallop(px,pt,pw*0.85,2.4,10,0.3));
  [0.35,0.75].forEach(function(t){var y=pt+ph*t,w=pw*(1-0.18*t);s.push([[px-w,y],[px+w,y]]);s.push([[px-w,y+2],[px+w,y+2]]);});
  clipIn(s,[zz(px+pw*0.35,px+pw,pt,fy,2)],pail,[]);
  // three-legged stool with a round seat
  var sx=cx-f*RR(R,20,30),sy=fy-RR(R,30,34),sr=RR(R,20,23);
  var seat=[[sx-sr,sy],[sx-sr,sy+5]].concat(arc(sx,sy+5,sr,5,PI,0)).concat([[sx+sr,sy]]);LY(s,sol,seat,1.4,0);var st=ellipse(sx,sy,sr,5);LY(s,sol,st.slice(0,-1),0);
  s.push(ellipse(sx,sy,sr*0.6,3));
  [[-0.75,-1],[0.75,1],[0.1,0.2]].forEach(function(l){var leg=tube([[sx+l[0]*sr,sy+6],[sx+l[0]*sr+l[1]*10,fy]],function(){return 2.2;});LY(s,sol,leg.P,1.2,90);});
  // straw on the floor, a stall partition with a halter on a peg
  var straw=[];for(var i=0;i<RI(R,22,30);i++){var x=RR(R,6,294),y=RR(R,fy+2,194),a=RR(R,-0.6,0.6),l=RR(R,6,12);straw.push([[x,y],[x+l*Math.cos(a),y+l*Math.sin(a)]]);}behind(s,straw,sol);
  var bx=150+f*RR(R,90,110),pt2=[];pt2.push(rect(bx-3,40,bx+3,fy));pt2.push(rows(150+f*80>150?bx:4,150+f*80>150?296:bx,50,fy-6,9));behind(s,pt2,sol);
  var hx=150-f*RR(R,100,115);s.push(rect(hx-2,60,hx+2,64));s.push(arc(hx,74,8,12,-PI/2,PI*1.5));
  return room(s,R,fy,sol,'stripes');});

S('Bucket and mop',['Spring Cleaning','Mop Day','Wet Floor','After the Party','The Janitor\'s Corner'],function(R){
  var s=[],sol=[],fy=RR(R,164,170),f=sgn(R),cx=RR(R,135,155);
  // mop leaning on the wall, strands splayed on the floor
  var mx=cx+f*RR(R,10,16),top=[mx+f*RR(R,40,50),18],foot=[mx,fy-26];
  var hdl=tube([top,foot],function(){return 2;});LY(s,sol,hdl.P,0);
  var ferr=RP(foot[0]-6,foot[1]-4,foot[0]+6,foot[1]+4);LY(s,sol,ferr,1.2,0);
  var mp=[];for(var i=0;i<14;i++){var t=i/13,ex=foot[0]-22+t*44,ey=fy-RR(R,0,2);mp.push(curve([[foot[0]-5+t*10,foot[1]+4],[foot[0]-10+t*20+RR(R,-3,3),fy-12],[ex,ey]],4));}
  var mpP=[[foot[0]-6,foot[1]+4],[foot[0]+6,foot[1]+4],[foot[0]+24,fy],[foot[0]-24,fy]];mp.forEach(function(m){s.push(m);});sol.push(mpP);
  // mop bucket with wringer, wheels, handle
  var bx=cx-f*RR(R,42,52),bw=RR(R,30,34),bt=fy-RR(R,42,46);
  var wr=[[bx-bw*0.5,bt],[bx-bw*0.5,bt-14],[bx+bw*0.2,bt-14],[bx+bw*0.2,bt]];LY(s,sol,wr,1.4,90);s.push(tube([[bx+bw*0.2,bt-10],[bx+bw*0.7,bt-34]],function(){return 1.6;}).P);
  var bk=[[bx-bw,fy-6],[bx-bw-3,bt],[bx+bw+3,bt],[bx+bw,fy-6]];LY(s,sol,bk,0);s.push([[bx-bw-3,bt+4],[bx+bw+3,bt+4]]);
  clipIn(s,[zz(bx+bw*0.3,bx+bw+3,bt,fy,2)],bk,[]);
  [-1,1].forEach(function(d){var W=EP(bx+d*bw*0.75,fy-3,3,3);LY(s,sol,W,1,0);});
  s.push(arc(bx,bt+2,bw,12,PI,TAU));
  // wet patch, a caution sign-shaped A-frame (blank), tiles
  var wp=[];for(var k=0;k<3;k++)wp.push(ellipse(cx+f*RR(R,50,70),fy+12+k*3,RR(R,20,34)-k*6,2.6-k*0.5));behind(s,wp,sol);
  var ax=150+f*RR(R,100,112),af=[[ax-14,fy],[ax-6,fy-42],[ax+6,fy-42],[ax+14,fy]];LY(s,sol,af,0);s.push(poly([[ax,fy-34],[ax-7,fy-20],[ax+7,fy-20]]));s.push([[ax,fy-30],[ax,fy-25]]);
  var fl=[],g=RR(R,13,16);for(var x=4;x<296;x+=g)fl.push([[x,fy],[x+(x-150)*0.3,196]]);fl.push(rows(4,296,fy+8,194,8));behind(s,fl,sol);
  var w=[],tg=RR(R,11,13);w.push(rows(4,296,10,fy-2,tg));w.push(zz(4,296,8,fy,tg));behind(s,w,sol);return s;});

S('Wind chimes on a porch',['Tuned to the Breeze','Hollow Notes','Porch Music','Afternoon Air','Six Tubes Swinging'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,135,160),ty=RR(R,30,36);
  // hanging ring, tubes at varied lengths, striker and sail
  var n=6,rr=RR(R,24,28),tubes=[];var ring=[[cx-rr-4,ty],[cx+rr+4,ty],[cx+rr+4,ty+5],[cx-rr-4,ty+5]];LY(s,sol,ring,1.4,0);
  s.push([[cx,ty],[cx,10]]);[-1,1].forEach(function(d){s.push([[cx+d*rr,ty],[cx,ty-12]]);});
  for(var i=0;i<n;i++){var x=cx-rr+i*rr*2/(n-1),L=RR(R,44,90)-Math.abs(i-2.5)*6,sw=RR(R,-0.08,0.08),t0=[x,ty+12],t1=[x+Math.sin(sw)*L,ty+12+L];
    s.push([[x,ty+5],t0]);var T=tube([t0,t1],function(){return 3;});LY(s,sol,T.P,0);clipIn(s,[zz(x,x+4,t0[1],t1[1],1.4)],T.P,[]);s.push(ellipse(t1[0],t1[1],3,1));}
  var sy=ty+RR(R,60,70);s.push([[cx,ty+5],[cx,sy-4]]);var st=EP(cx,sy,10,3);LY(s,sol,st,0);s.push([[cx,sy+3],[cx,sy+30]]);
  var sail=[[cx-8,sy+30],[cx+8,sy+30],[cx+6,sy+54],[cx,sy+60],[cx-6,sy+54]];LY(s,sol,sail,2,30);
  // porch: beam with hook, posts, railing, a rocking chair, garden beyond
  var beam=RP(4,4,296,12);LY(s,sol,beam,2,0);
  var px=[RR(R,16,26),RR(R,274,284)];px.forEach(function(x){var P=RP(x-6,12,x+6,196);LY(s,sol,P,0);clipIn(s,[zz(x+1,x+6,12,196,2)],P,[]);});
  var ry=RR(R,150,156),rl=[];rl.push(rect(4,ry,296,ry+6));rl.push(comb(4,296,196,196-ry-6,9));behind(s,rl,sol);
  var rc=cx+f*RR(R,70,90),chair=[];chair.push(rect(rc-14,ry-60,rc+14,ry-28));chair.push(zz(rc-14,rc+14,ry-60,ry-28,5));chair.push([[rc-16,ry-28],[rc+16,ry-28]]);behind(s,chair,sol);
  var gy=ry-RR(R,30,40);bg.push(tufts(4,296,gy,6,R));for(var k=0;k<RI(R,3,5);k++){treeR(bg,R,RR(R,40,260),gy,RR(R,14,22),2.6);}hills(bg,R,gy,RR(R,10,18),4);
  behind(s,bg,sol);return sky(s,R,gy-1,sol);});

S('Muffins on a cooling rack',['Fresh from the Tin','Blueberry Morning','Six Domes','Wire Rack, Warm Kitchen','Baker\'s Dozen Minus Seven'],function(R){
  var s=[],sol=[],ty=RR(R,152,158),f=sgn(R);
  // six muffins in two rows on a wire rack, domed tops with berries, pleated cases
  var rx0=RR(R,60,74),rx1=rx0+RR(R,160,172),ry=ty-8;
  var pos=[];for(var r=0;r<2;r++)for(var c=0;c<3;c++)pos.push([rx0+18+c*(rx1-rx0-36)/2+(r?f*14:0),ry-(r?14:0)]);
  pos.reverse().forEach(function(p,i){var w=RR(R,18,21),h=RR(R,18,21);var top=[[p[0]-w-3,p[1]-h]].concat(scallop(p[0],p[1]-h,w+3,RR(R,12,15),9,0.06).slice(17,34)).concat([[p[0]+w+3,p[1]-h]]);
    var dome=arc(p[0],p[1]-h,w+4,RR(R,13,15),PI,TAU);var D=dome.concat([[p[0]+w+4,p[1]-h+2],[p[0]-w-4,p[1]-h+2]]);
    for(var b=0;b<RI(R,3,5);b++){var bx=p[0]+RR(R,-w*0.6,w*0.6),by=p[1]-h-RR(R,2,9);s.push(spiral(bx,by,0.3,2,1.3,R()*6));}
    LY(s,sol,D,0);var cs=[[p[0]-w,p[1]-h+2],[p[0]+w,p[1]-h+2],[p[0]+w*0.8,p[1]],[p[0]-w*0.8,p[1]]];LY(s,sol,cs,0);clipIn(s,[zz(p[0]-w,p[0]+w,p[1]-h+2,p[1],2.4)],cs,[]);
    clipIn(s,[rows(p[0]-w-4,p[0]+w+4,p[1]-h-14,p[1]-h,2.6)],D.filter(function(q){return (q[0]-p[0])*f>w*0.2||q[1]>p[1]-h-1;}).concat([[p[0]+f*w*0.2,p[1]-h-14]]),[]);});
  // the rack: grid of wires on little feet
  var rk=[];rk.push(rect(rx0,ry-18,rx1,ry));for(var x=rx0+6;x<rx1;x+=6)rk.push([[x,ry],[x+6,ry-18]]);[rx0+4,rx1-4].forEach(function(x){rk.push([[x,ry],[x,ty]]);});behind(s,rk,sol);
  // muffin tin and oven mitt beside
  var mx=rx1+f*0>0?RR(R,250,262):RR(R,250,262),mt=[];var mi=[[mx-22,ty],[mx-22,ty-30],[mx-8,ty-40],[mx+8,ty-34],[mx+20,ty-12],[mx+16,ty]];LY(s,sol,mi,2.2,40);s.push(arc(mx-10,ty-36,4,4,PI,TAU));
  var tx=RR(R,14,30);var tin=RP(tx,ty-8,tx+40,ty);LY(s,sol,tin,0);for(var k=0;k<3;k++)s.push(arc(tx+8+k*12,ty-8,5,4,0,PI));
  return onTable(s,R,ty,sol);});

S('Pumpkin pie with a slice cut',['Thanksgiving Leftovers','One Slice Gone','Crimped Crust','Spice and Cream','The Second Helping'],function(R){
  var s=[],sol=[],ty=RR(R,156,162),f=sgn(R),cx=RR(R,135,155),cy=ty-26,rx=RR(R,72,80),ry=RR(R,26,30),a0=f>0?-0.25:PI-0.6,a1=a0+0.85;
  // the cut slice on a plate in front, with a dollop of cream
  var sx=cx+f*RR(R,40,52),sy=ty+16,sp=[[sx-f*30,sy],[sx+f*24,sy-12],[sx+f*24,sy-4],[sx-f*30,sy+8]];
  var plate=EP(sx-f*2,sy+2,40,10);var cr=scallop(sx+f*2,sy-10,9,6,8,0.2);LY(s,sol,cr.slice(0,-1),0);s.push(spiral(sx+f*2,sy-12,1,6,1.5,0));
  var crust=[[sx+f*24,sy-14],[sx+f*28,sy-12],[sx+f*28,sy-2],[sx+f*24,sy-4]];LY(s,sol,crust,1,90);
  LY(s,sol,[[sx-f*30,sy],[sx+f*24,sy-12],[sx+f*24,sy-4],[sx-f*30,sy+8]],1.6,f*10);LY(s,sol,[[sx-f*30,sy],[sx+f*24,sy-12],[sx+f*20,sy-14],[sx-f*30,sy-2]],0);
  LY(s,sol,plate,0);s.push(ellipse(sx-f*2,sy+2,30,7));
  // the pie in its dish: crimped edge ring, filling surface, the cut wedge showing the inside
  var fill=EP(cx,cy,rx*0.86,ry*0.8),cut=[[cx,cy]].concat(arc(cx,cy,rx*0.86,ry*0.8,a0,a1));
  var cutFace=[[cx,cy],[cx,cy+10]].concat(arc(cx,cy+10,rx*0.86,ry*0.8,a0,a0+0.01)).concat(arc(cx,cy,rx*0.86,ry*0.8,a0,a0+0.01));
  s.push([[cx,cy],[cx,cy+12]]);H(s,[[cx,cy],[cx,cy+12],arc(cx,cy+12,rx*0.86,ry*0.8,a1,a1)[0],arc(cx,cy,rx*0.86,ry*0.8,a1,a1)[0]],1.4,90);
  var rim=scallop(cx,cy,rx,ry,26,0.06);rim.pop();
  var dish=[[cx-rx,cy],[cx-rx+6,cy+20]].concat(arc(cx,cy+20,rx-6,ry*0.9,PI,0)).concat([[cx+rx,cy]]);
  LY(s,sol,cut,0);sol.pop();
  var F=fill.filter(function(p){var a=Math.atan2((p[1]-cy)/ry,(p[0]-cx)/rx);var aa=((a-a0)%(TAU)+TAU)%TAU;return aa>a1-a0;});
  s.push(poly(fill));clipIn(s,[rows(cx-rx,cx+rx,cy-ry,cy+ry,3)],fill,[cut.concat([[cx,cy]])]);
  s.push(rim.concat([rim[0]]));sol.push(rim);LY(s,sol,dish,0);clipIn(s,[zz(cx-rx,cx+rx,cy,cy+40,2.6)],dish,[]);
  // pie server and a cinnamon stick bundle
  var kx=cx-f*RR(R,100,110),kn=[[kx,ty-4],[kx+f*30,ty-14],[kx+f*36,ty-8],[kx+f*6,ty+2]];LY(s,sol,kn,0);s.push(rect(kx-f*30,ty-2,kx,ty+4));
  return onTable(s,R,ty,sol);});

S('Stollen on a board',['Christmas Loaf','Snowfall of Sugar','Marzipan Heart','Advent Bake','Folded and Dusted'],function(R){
  var s=[],sol=[],ty=RR(R,150,156),f=sgn(R),cx=RR(R,130,150),L=RR(R,90,100),h=RR(R,28,32);
  // the loaf: folded long shape, a cut end showing fruit and the marzipan roll, sugar dusting
  var top=ty-h-8,ex=cx+f*L*0.5;
  var face=EP(ex,ty-8-h*0.5,9,h*0.55);var mz=EP(ex,ty-8-h*0.45,4,4);
  LY(s,sol,face,0);s.push(poly(mz));for(var k=0;k<RI(R,6,8);k++){var a=R()*TAU,r=RR(R,5,7);s.push(spiral(ex+Math.cos(a)*r*0.9,ty-8-h*0.5+Math.sin(a)*r*1.5,0.3,1.4,1.2,0));}
  var loaf=blob([[cx-f*L*0.5,ty-8],[cx-f*L*0.55,ty-18],[cx-f*L*0.3,top],[cx+f*L*0.1,top-2],[cx+f*L*0.48,top+2],[ex,ty-8]],8);LY(s,sol,loaf,0);
  s.push(curve([[cx-f*L*0.45,ty-20],[cx-f*L*0.1,ty-28],[cx+f*L*0.3,ty-26],[ex-f*4,ty-22]],8));
  for(var d=0;d<RI(R,30,40);d++){var x=cx+RR(R,-L*0.45,L*0.42),y=top+RR(R,2,14);s.push([[x,y],[x+1.2,y+0.8]]);}
  clipIn(s,[rows(cx-L,cx+L,ty-22,ty-8,2.2)],loaf,[]);
  // a few slices cut and laid down, a sieve of sugar, the bread board with handle
  for(var i=0;i<3;i++){var sx=ex+f*(18+i*12),sl=EP(sx,ty-12-i,5,h*0.45);LY(s,sol,sl,0);s.push(ellipse(sx,ty-12-i,2,2));}
  var bw=L*0.9,board=[[cx-bw,ty-8],[cx+bw,ty-8],[cx+bw,ty],[cx-bw,ty]];LY(s,sol,board,0);s.push(rows(cx-bw,cx+bw,ty-6,ty-2,2));
  var hx=cx+f*(bw+14);s.push(arc(hx,ty-4,14,4,0,TAU));
  var sv=cx-f*RR(R,110,118),sieve=EP(sv,ty-22,16,5);LY(s,sol,sieve,0);var bowl=arc(sv,ty-22,16,14,0,PI);s.push(bowl);clipIn(s,[rotateAbout(rows(sv-16,sv+16,ty-22,ty-8,2.4),sv,ty-15,0.7),rotateAbout(rows(sv-16,sv+16,ty-22,ty-8,2.4),sv,ty-15,-0.7)],bowl.concat([bowl[0]]),[]);
  s.push([[sv+f*16,ty-22],[sv+f*34,ty-28]]);
  // sprig of fir and a candle
  var fx=cx+f*RR(R,95,110);s.push(spikes(curve([[fx-20,ty-2],[fx,ty-10],[fx+20,ty-6]],8),2,5,1));var cd=RP(fx-4,ty-40,fx+4,ty-6);LY(s,sol,cd,0);s.push(lens([fx,ty-40],[fx,ty-52],3));
  return onTable(s,R,ty,sol);});

S('Gingerbread men on a tray',['Icing Buttons','Out of the Oven','Run, Run','Spiced Batch','Smiles in Sugar'],function(R){
  var s=[],sol=[],ty=RR(R,158,164),f=sgn(R);
  // baking tray in perspective with a row of figures; each with icing zigzags, buttons, smile
  var tx0=RR(R,30,40),tx1=RR(R,260,270),tt=ty-RR(R,62,70);
  function man(cx,cy,sc,a){var st=[];var P=[];var pts=[[0,-20],[6,-18],[7,-13],[4,-9],[14,-8],[16,-4],[6,-2],[7,4],[12,16],[8,19],[0,10],[-8,19],[-12,16],[-7,4],[-6,-2],[-16,-4],[-14,-8],[-4,-9],[-7,-13],[-6,-18]];
    P=blob(pts.map(function(p){return [cx+p[0]*sc,cy+p[1]*sc];}),3);P=rotateAbout(P,cx,cy,a);
    var dec=[];dec.push(rotateAbout(arc(cx,cy-14*sc,3*sc,2*sc,0.3,PI-0.3),cx,cy,a));[-2.5,2.5].forEach(function(d){dec.push(rotateAbout(circle(cx+d*sc,cy-16*sc,0.7*sc),cx,cy,a));});
    [-3,1,5].forEach(function(y){dec.push(rotateAbout(circle(cx,cy+y*sc,1*sc),cx,cy,a));});
    [-1,1].forEach(function(d){var z=[];for(var i=0;i<5;i++)z.push([cx+d*(8+i*1.4)*sc,cy+(-7+(i%2?2:0))*sc]);dec.push(rotateAbout(z,cx,cy,a));var z2=[];for(var j=0;j<4;j++)z2.push([cx+d*(8+(j%2?1.6:0))*sc,cy+(10+j*1.6)*sc]);dec.push(rotateAbout(z2,cx,cy,a));});
    dec.forEach(function(d){s.push(d);});LY(s,sol,P,0);clipIn(s,[rotateAbout(rows(cx-20*sc,cx+20*sc,cy-22*sc,cy+22*sc,3.4),cx,cy,0.6)],P,[]);}
  var n=RI(R,4,5);for(var r=0;r<2;r++)for(var i=0;i<(r?n-1:n);i++){var cx=tx0+34+(i+(r?0.5:0))*(tx1-tx0-68)/(n-1),cy=r?tt+24:tt+48;man(cx,cy,r?RR(R,1.15,1.25):RR(R,1.3,1.4),RR(R,-0.25,0.25));}
  // tray rim and handles; parchment edge; cookie cutter and rolling pin
  var tr=[[tx0,ty],[tx0+18,tt],[tx1-18,tt],[tx1,ty]];s.push(poly(tr));s.push(poly([[tx0+5,ty-4],[tx0+21,tt+4],[tx1-21,tt+4],[tx1-5,ty-4]]));sol.push(tr);
  var cc=tx1+f*0>0?0:0,ck=150-f*RR(R,120,128);var cut=blob([[ck,ty+10],[ck+6,ty+4],[ck+12,ty+10],[ck+6,ty+16]],3);s.push(poly(cut));
  return onTable(s,R,ty,sol);});

S('Autoharp',['Chord Bars','Folk Zither','Strum and Press','Thirty-Six Strings','Porch Accompaniment'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),f=sgn(R),cx=RR(R,140,158),cy=RR(R,98,106),a=f*RR(R,0.12,0.2);
  // body outline: wide trapezoid with the angled top, sound hole, strings, chord bars and buttons, tuning pins
  var B=[[-90,40],[90,40],[90,-12],[40,-46],[-90,-46]].map(function(p){return [cx+p[0],cy+p[1]];});
  var bars=[];for(var i=0;i<6;i++){var x=cx-10+i*9;var bar=RP(x,cy-40,x+6,cy+34);bars.push(bar);}
  var ROT=function(P){return rotateAbout(P,cx,cy,a);};
  bars.forEach(function(b,i){LY(s,sol,ROT(b),0);for(var k=0;k<3;k++){var by=cy-30+k*26+(i%2)*8;LY(s,sol,ROT(RP(b[0][0]+0.5,by,b[0][0]+5.5,by+6)),1.2,0);}});
  var hole=ROT(EP(cx-48,cy-2,14,14));LY(s,sol,hole,0);s.push(ROT(circle(cx-48,cy-2,17)));
  var str=[],d=1;for(var y=cy-40;y<=cy+34;y+=2.6){var xr=y<cy-12?cx+40+(y-(cy-46))*50/34:cx+86;if(d>0)str.push([cx-84,y],[xr-4,y]);else str.push([xr-4,y],[cx-84,y]);d=-d;}
  clipIn(s,[ROT(str)],ROT(poly(B)),sol.slice());
  var pins=[];for(var y2=cy-42;y2<=cy+36;y2+=5)pins.push([cx-88,y2],[cx-84,y2],[cx-88,y2]);s.push(ROT(pins));
  LY(s,sol,ROT(B),0);var side=ROT([[cx-90,cy+40],[cx+90,cy+40],[cx+90,cy+46],[cx-90,cy+46]]);LY(s,sol,side,1.6,0);
  // felt cloth on the table, a tuning key and picks
  var kx=cx+f*RR(R,110,120);var key=[[kx-3,ty-2],[kx-3,ty-20],[kx+3,ty-20],[kx+3,ty-2]];LY(s,sol,key,1.2,90);s.push(rect(kx-8,ty-26,kx+8,ty-20));
  [0,1].forEach(function(i){var px=cx-f*(110+i*14);s.push(poly(blob([[px,ty-4],[px+5,ty-10],[px+10,ty-4],[px+5,ty+2]],3)));});
  return onTable(s,R,ty,sol);});

S('Upright piano with a lamp',['Practice Hour','Parlor Upright','Scales Before Supper','Lid Up, Lamp On','Family Piano'],function(R){
  var s=[],sol=[],fy=RR(R,170,176),f=sgn(R),cx=RR(R,140,156),w=RR(R,92,100),top=RR(R,46,52);
  // lamp on top with shade, music book open on the stand, candle brackets
  var lx=cx+f*w*0.55,ly=top;var shade=[[lx-16,ly-22],[lx+16,ly-22],[lx+10,ly-40],[lx-10,ly-40]];LY(s,sol,shade,2,90);s.push([[lx,ly-22],[lx,ly-6]]);var lb=[[lx-9,ly],[lx-6,ly-6],[lx+6,ly-6],[lx+9,ly]];LY(s,sol,lb,0);
  var fr=cx-f*w*0.45,ph=[[fr-12,ly],[fr-12,ly-22],[fr+12,ly-22],[fr+12,ly]];LY(s,sol,ph,0);s.push(rect(fr-8,ly-18,fr+8,ly-4));H(s,RP(fr-8,ly-18,fr+8,ly-4),1.6,45);
  var bk=[[cx-26,top+42],[cx,top+38],[cx+26,top+42],[cx+26,top+66],[cx,top+62],[cx-26,top+66]];LY(s,sol,bk,0);s.push([[cx,top+38],[cx,top+62]]);
  for(var r=0;r<4;r++){[-1,1].forEach(function(d){s.push([[cx+d*5,top+45+r*5],[cx+d*22,top+46+r*5]]);});}
  // case: top lid, upper panel with carved arches, key bed, keys, lower panel, legs, pedals
  var lid=RP(cx-w-4,top,cx+w+4,top+6);LY(s,sol,lid,1.4,0);
  var kb=top+76,keys=RP(cx-w+6,kb,cx+w-6,kb+12),kbP=RP(cx-w,kb-4,cx+w,kb);
  var bl=[],d2=1;for(var k=0;k<52;k++){var x=cx-w+8+k*(2*w-16)/52;if([1,2,4,5,6].indexOf(k%7)>=0){bl.push([[x-1.2,kb],[x-1.2,kb+7],[x+1.2,kb+7],[x+1.2,kb]]);}}
  bl.forEach(function(b){s.push(b);H(s,b,0.8,90);});s.push(zz(cx-w+6,cx+w-6,kb,kb+12,(2*w-12)/52));LY(s,sol,keys,0);LY(s,sol,kbP,1.4,0);
  var up=RP(cx-w,top+6,cx+w,kb-4);LY(s,sol,up,0);[-1,1].forEach(function(d){var A2=archP(cx+d*w*0.55,kb-12,w*0.25,30);s.push(A2);clipIn(s,[zz(cx-w,cx+w,top+10,kb-8,4.6)],A2.concat([A2[0]]),[]);});
  var lo=RP(cx-w,kb+12,cx+w,fy-6);LY(s,sol,lo,0);s.push(rect(cx-w*0.8,kb+20,cx+w*0.8,fy-14));clipIn(s,[rows(cx-w,cx+w,kb+14,fy-6,5)],lo,[RP(cx-w*0.8,kb+20,cx+w*0.8,fy-14)]);
  [-1,1].forEach(function(d){var leg=RP(cx+d*w*0.95-4,kb+12,cx+d*w*0.95+4,fy);s.push(rect(leg[0][0],leg[0][1],leg[2][0],leg[2][1]));});
  [-8,0,8].forEach(function(dx){s.push([[cx+dx-2,fy-2],[cx+dx,fy-8],[cx+dx+2,fy-2]]);});
  // bench in front
  var bx=cx-f*10,bench=RP(bx-46,fy-34,bx+46,fy-28);LY(s,sol,bench,1.4,0);[-1,1].forEach(function(d){LY(s,sol,RP(bx+d*40-2,fy-28,bx+d*40+2,fy+2),0);});
  return room(s,R,fy,sol);});

S('Church bell in its frame',['Bronze Voice','Rung for Sunday','The Old Bell','Waiting for the Rope','Belfry Timber'],function(R){
  var s=[],sol=[],gy=RR(R,174,180),f=sgn(R),cx=RR(R,140,158),bt=RR(R,52,60),bh=RR(R,64,70),bw=RR(R,40,44);
  // bell: crown, waist flaring to the lip, bands, clapper inside the mouth
  var lip=bt+bh,P=[[cx-bw,lip]].concat(curve([[cx-bw,lip],[cx-bw*0.82,lip-10],[cx-bw*0.6,lip-30],[cx-bw*0.55,bt+12],[cx-bw*0.4,bt]],6).slice(1)).concat([[cx+bw*0.4,bt]]).concat(curve([[cx+bw*0.4,bt],[cx+bw*0.55,bt+12],[cx+bw*0.6,lip-30],[cx+bw*0.82,lip-10],[cx+bw,lip]],6).slice(1));
  var mouth=EP(cx,lip,bw,6);s.push(poly(mouth));var cl=EP(cx+f*4,lip+4,5,5);LY(s,sol,cl,1,0);s.push([[cx,lip-2],[cx+f*4,lip]]);
  LY(s,sol,P,0);clipIn(s,[zz(cx+bw*0.15,cx+bw,bt,lip,2.2)],P,[]);
  [bt+10,lip-30,lip-10,lip-6].forEach(function(y){var w=bw*(0.5+0.5*(y-bt)/bh);s.push([[cx-w*0.95,y],[cx+w*0.95,y]]);});
  var crown=RP(cx-12,bt-10,cx+12,bt);LY(s,sol,crown,1.4,90);s.push(arc(cx,bt-10,8,6,PI,TAU));
  // headstock and wheel with rope, oak frame with braces, bolts
  var hs=RP(cx-bw-6,bt-22,cx+bw+6,bt-10);LY(s,sol,hs,2,0);
  var wr=RR(R,46,52),wc=[cx-f*(bw+20),bt-16];s.push(arc(wc[0],wc[1],wr,wr,-PI*0.3,PI*0.9));s.push(arc(wc[0],wc[1],wr-5,wr-5,-PI*0.3,PI*0.9));for(var sp=0;sp<5;sp++){var a=-PI*0.2+sp*0.25*PI;s.push([wc,[wc[0]+(wr-5)*Math.cos(a),wc[1]+(wr-5)*Math.sin(a)]]);}
  s.push([[wc[0]+wr*Math.cos(PI*0.9),wc[1]+wr*Math.sin(PI*0.9)],[wc[0]+wr*Math.cos(PI*0.9),gy]]);
  var fr=[],fx0=cx-bw-30,fx1=cx+bw+30;[fx0,fx1].forEach(function(x){fr.push(rect(x-6,bt-30,x+6,gy));fr.push(zz(x-6,x+6,bt-30,gy,3));});fr.push(rect(fx0-10,bt-36,fx1+10,bt-30));fr.push(rows(fx0-10,fx1+10,bt-35,bt-31,2));
  fr.push([[fx0,gy-40],[fx0+40,gy]]);fr.push([[fx1,gy-40],[fx1-40,gy]]);fr.push(rect(fx0-14,gy-8,fx1+14,gy));behind(s,fr,sol);
  // belfry: louvred openings in a stone wall, floor boards
  var w=[];w.push(rows(4,296,gy,196,4));[RR(R,24,40),RR(R,260,276)].forEach(function(x){var A2=archP(x,gy-30,16,50);w.push(A2);w.push(rows(x-16,x+16,gy-80,gy-30,7));});
  w.push(brickS(4,6,296,gy,RR(R,22,26),9));behind(s,w,sol);return s;});

S('Toy ark with animals',['Two by Two','Painted Pine Ark','Rain on the Nursery','All Aboard','Gangplank Parade'],function(R){
  var s=[],sol=[],fy=RR(R,166,172),f=sgn(R),cx=RR(R,140,156);
  // animals on the gangplank: elephant, giraffe, a pair of ducks
  var gx0=cx-f*70,gx1=cx-f*140,gp=[[gx0,fy-40],[gx1,fy]];
  function ani(x,b,k){var s0=s.length,o0=sol.length;if(k===0){var P=blob([[x-12,b-4],[x-12,b-18],[x-2,b-24],[x+10,b-22],[x+16,b-14],[x+18,b-2],[x+14,b-2],[x+12,b-8],[x-6,b-8],[x-8,b]],3);LY(s,sol,P,1.6,30);s.push(arc(x+12,b-18,4,5,0,TAU));}
    else if(k===1){var G=[[x-8,b],[x-8,b-14],[x+4,b-16],[x+6,b-40],[x+12,b-40],[x+10,b-14],[x+8,b]];LY(s,sol,G,0);for(var i=0;i<4;i++)s.push(circle(x+2+(i%2)*4,b-12-i*7,1.5));}
    else{var D=blob([[x-7,b-6],[x+2,b-6],[x+5,b-12],[x+9,b-11],[x+6,b-3],[x-5,b]],3);LY(s,sol,D,1.2,0);}
    for(var i2=s0;i2<s.length;i2++)s[i2]=scaleAbout(s[i2],x,b,1.6);for(var j2=o0;j2<sol.length;j2++)sol[j2]=scaleAbout(sol[j2],x,b,1.6);}
  [0.2,0.45,0.7,0.85].forEach(function(t,i){var p=lerp(gp[0],gp[1],t);ani(p[0],p[1]-3,i<2?i:2);});
  var plank=[[gx0,fy-40],[gx1,fy],[gx1,fy+4],[gx0,fy-36]];LY(s,sol,plank,0);s.push(comb(Math.min(gx0,gx1),Math.max(gx0,gx1),fy+30,0,8));
  // ark: house on a hull, windows with animal heads, roof planks
  var hw=RR(R,78,84),hull=[[cx-hw-14,fy-50],[cx+hw+14,fy-50],[cx+hw,fy-8],[cx-hw,fy-8]];
  var hx=cx+f*10,house=RP(hx-44,fy-90,hx+44,fy-50),roof=[[hx-52,fy-90],[hx,fy-118],[hx+52,fy-90]];
  for(var w=0;w<3;w++){var wx=hx-30+w*30,W=RP(wx-7,fy-82,wx+7,fy-66);s.push(rect(W[0][0],W[0][1],W[2][0],W[2][1]));s.push(arc(wx,fy-70,4,4,PI,TAU));}
  LY(s,sol,house,0);LY(s,sol,roof,2.2,f*35);
  LY(s,sol,hull,0);var hp=[],dd=1;for(var y=fy-44;y<fy-8;y+=6){hp.push(dd>0?[cx-hw-14,y]:[cx+hw+14,y],dd>0?[cx+hw+14,y]:[cx-hw-14,y]);dd=-dd;}clipIn(s,[hp],hull,[]);
  [-1,1].forEach(function(d){var wh=EP(cx+d*hw*0.6,fy-4,6,6);LY(s,sol,wh,1.6,0);});
  // a toy shelf and nursery wall behind
  return room(s,R,fy,sol);});

S('Hopscotch on the pavement',['Chalk Squares','One, Two, Skip','Pebble Toss','Sidewalk Summer','Ten and Home'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160);
  // perspective chalk grid from near (bottom) to far (top), numbers as tally marks, a pebble, a chalk stick
  var vy=-60,near=196,far=RR(R,76,84),hw0=RR(R,36,40);
  function px(x,y){var t=(y-vy)/(near-vy);return cx+(x)*t;}
  var rowsY=[];for(var i=0;i<=7;i++){var t=i/7;rowsY.push(near-(near-far)*Math.pow(t,0.9));}
  var pat=[1,1,2,1,2,1,2];var g=[];
  for(var r=0;r<7;r++){var y0=rowsY[r],y1=rowsY[r+1];var w=pat[r]===2?hw0*2:hw0;
    var q=[[px(-w,y0),y0],[px(w,y0),y0],[px(w,y1),y1],[px(-w,y1),y1]];g.push(poly(q));if(pat[r]===2)g.push([[px(0,y0),y0],[px(0,y1),y1]]);
    var cells=pat[r]===2?[-w/2,w/2]:[0],cnt=r*1.5+1;cells.forEach(function(c,ci){var n=Math.min(9,r+1+ci+(r>2?1:0)),yy=(y0+y1)/2,sc=(yy-vy)/(near-vy);for(var k=0;k<Math.min(n,5);k++){var xx=px(c,yy)+(k-2)*3.4*sc;g.push([[xx,yy-5*sc],[xx,yy+5*sc]]);}});}
  var home=arc(cx,rowsY[7],px(hw0*1.6,rowsY[7])-cx,14,PI,TAU);g.push(home);
  var pb=lerp([px(0,rowsY[3]),rowsY[3]],[px(0,rowsY[4]),rowsY[4]],0.5);var peb=blob([[pb[0]-5,pb[1]],[pb[0],pb[1]-4],[pb[0]+6,pb[1]-1],[pb[0]+2,pb[1]+3]],3);LY(s,sol,peb,0.8,0);
  var ck=[[cx+f*80,180],[cx+f*96,172]],CK=tube(ck,function(){return 2.4;});LY(s,sol,CK.P,0);
  g.forEach(function(st){s.push(st);});
  // paving slabs in perspective, kerb, garden wall and hedge, sky
  var pv=[];for(var k2=-6;k2<=6;k2++){var x0=k2*40;pv.push([[cx+x0*(far-vy)/(near-vy)*1.6,far-30],[cx+x0*1.6,near]]);}for(var y=far-28;y<196;y+=(y-vy)*0.06)pv.push([[4,y],[296,y]]);
  behind(s,pv,[poly(home.concat([[px(-hw0*2,rowsY[2]),rowsY[2]],[px(hw0*2,rowsY[2]),rowsY[2]]]))].concat(sol));
  var wy=far-30,W=[];W.push(brickS(4,wy-26,296,wy,16,6.5));W.push([[4,wy-26],[296,wy-26]]);var hedge=[];for(var x=4;x<296;x+=12)A(hedge,arc(x+6,wy-26,6,8,PI,TAU));W.push(hedge);
  clipIn(W,[zz(4,296,wy-34,wy-26,2.6)],[[4,wy-26]].concat(hedge).concat([[296,wy-26]]),[]);behind(s,W,sol);
  return sky(s,R,wy-35,sol);});

S('Wooden toy truck with blocks',['Load of Blocks','Pull-Along Hauler','Nursery Delivery','Pine and Paint','Beep Beep'],function(R){
  var s=[],sol=[],fy=RR(R,164,170),f=sgn(R),cx=RR(R,140,156);
  // blocks in the bed and stacked beside, letters suggested by simple shapes
  var bx=cx-f*20,by=fy-46;function blk(x,y,w,k){var P=RP(x,y-w,x+w,y);LY(s,sol,P,0);if(k===0)s.push(circle(x+w/2,y-w/2,w*0.28));else if(k===1)s.push(poly([[x+w/2,y-w*0.8],[x+w*0.2,y-w*0.2],[x+w*0.8,y-w*0.2]]));else H(s,RP(x+3,y-w+3,x+w-3,y-3),2,45);return P;}
  blk(bx-18,by,16,0);blk(bx-2,by,16,1);blk(bx+14-8,by-16,16,2);
  // truck: cab, bed, wheels, axles, pull cord
  var cab=[[cx+f*30,fy-24],[cx+f*30,fy-64],[cx+f*54,fy-64],[cx+f*66,fy-44],[cx+f*72,fy-44],[cx+f*72,fy-24]];
  var win=[[cx+f*36,fy-58],[cx+f*50,fy-58],[cx+f*58,fy-46],[cx+f*36,fy-46]];s.push(poly(win));
  [-1,1].forEach(function(d){});
  [cx-f*40,cx+f*46].forEach(function(x){var W=EP(x,fy-10,11,11);LY(s,sol,W,0);s.push(circle(x,fy-10,4));clipIn(s,[spiral(x,fy-10,5,10,3,0)],W,[]);});
  LY(s,sol,cab,0);clipIn(s,[zz(cx-80,cx+80,fy-66,fy-22,3)],cab,[win]);
  var bed=RP(cx-f*70>cx?cx:cx-70,fy-46,cx-f*70>cx?cx+70:cx,fy-24);bed=f>0?RP(cx-70,fy-46,cx+30,fy-24):RP(cx-30,fy-46,cx+70,fy-24);LY(s,sol,bed,0);s.push(rows(bed[0][0],bed[1][0],fy-40,fy-28,6));
  var ch=RP(cx-74,fy-24,cx+74,fy-16);LY(s,sol,ch,1.4,0);
  s.push(curve([[cx+f*74,fy-20],[cx+f*96,fy-4],[cx+f*124,fy+4],[cx+f*130,fy+18]],6));var kn=EP(cx+f*130,fy+22,3,4);LY(s,sol,kn,0);
  // a few loose blocks on the rug, rug fringe
  [[cx-f*100,fy+14,18,0],[cx-f*80,fy+18,14,1]].forEach(function(b){blk(b[0],b[1],b[2],b[3]);});
  var ru=[];ru.push(rect(20,fy-2,280,fy+30));ru.push(rows(20,280,fy+4,fy+26,5));ru.push(comb(20,280,fy+34,4,5));behind(s,ru,sol);
  return room(s,R,fy,sol);});

S('Bar cart with glasses',['Cocktail Hour','Two Tiers, Brass Rail','Ice and Lemon','The Host\'s Trolley','Old Fashioned Evening'],function(R){
  var s=[],sol=[],fy=RR(R,170,176),f=sgn(R),cx=RR(R,140,156),w=RR(R,72,78),t1=fy-RR(R,92,98),t2=fy-RR(R,40,44);
  // top tier: decanter, two tumblers, a shaker, a lemon; lower tier: bottles and an ice bucket
  function glass(x,b,h,ww){var G=[[x-ww,b],[x-ww*1.15,b-h],[x+ww*1.15,b-h],[x+ww,b]];s.push(ellipse(x,b-h,ww*1.15,1.6));s.push([[x-ww*1.05,b-h*0.45],[x+ww*1.05,b-h*0.45]]);LY(s,sol,G,0);H(s,[[x-ww,b],[x-ww*1.05,b-h*0.45],[x+ww*1.05,b-h*0.45],[x+ww,b]],1.4,60);}
  var dx=cx-f*w*0.45,dec=[[dx-14,t1],[dx-16,t1-14],[dx-12,t1-26],[dx-4,t1-30],[dx-4,t1-40],[dx+4,t1-40],[dx+4,t1-30],[dx+12,t1-26],[dx+16,t1-14],[dx+14,t1]];
  s.push(EP(dx,t1-46,5,5).concat([EP(dx,t1-46,5,5)[0]]));LY(s,sol,dec,0);clipIn(s,[zz(dx-16,dx+16,t1-20,t1,2)],dec,[]);s.push([[dx-15,t1-20],[dx+15,t1-20]]);
  glass(cx-f*4,t1,14,8);glass(cx+f*16,t1,14,8);
  var sx=cx+f*w*0.6,sh=[[sx-8,t1],[sx-10,t1-30],[sx-5,t1-36],[sx+5,t1-36],[sx+10,t1-30],[sx+8,t1]];LY(s,sol,sh,0);clipIn(s,[zz(sx+2,sx+10,t1-36,t1,1.6)],sh,[]);s.push(rect(sx-3,t1-42,sx+3,t1-36));
  var lm=EP(cx+f*w*0.3,t1-5,6,5);LY(s,sol,lm,1.4,30);
  [[-0.6,46],[-0.35,38],[0.0,42]].forEach(function(b){var x=cx+f*b[0]*w,h=b[1],B=[[x-7,t2],[x-7,t2-h*0.6],[x-3,t2-h*0.75],[x-3,t2-h],[x+3,t2-h],[x+3,t2-h*0.75],[x+7,t2-h*0.6],[x+7,t2]];LY(s,sol,B,0);s.push(rect(x-6,t2-h*0.45,x+6,t2-h*0.2));H(s,[[x+2,t2-h*0.6],[x+7,t2-h*0.6],[x+7,t2],[x+2,t2]],1.4,90);});
  var ib=cx+f*w*0.5,ice=[[ib-16,t2],[ib-18,t2-28],[ib+18,t2-28],[ib+16,t2]];s.push(arc(ib,t2-28,18,12,PI,TAU));LY(s,sol,ice,0);s.push(rows(ib-17,ib+17,t2-22,t2-4,6));
  // cart: two trays with rails, frame, big wheel and a caster, handle
  [t1,t2].forEach(function(y){var tr=RP(cx-w,y,cx+w,y+6);LY(s,sol,tr,1.6,0);s.push([[cx-w,y-8],[cx+w,y-8]]);});
  [-1,1].forEach(function(d){var p=RP(cx+d*w-2,t1-8,cx+d*w+2,fy-12);LY(s,sol,p,0);});
  s.push(arc(cx+f*(w+6),t1-8,8,8,-PI/2,PI/2));
  var W=EP(cx-f*w,fy-14,14,14);LY(s,sol,W,0);s.push(circle(cx-f*w,fy-14,9));for(var k=0;k<6;k++){var a=k*PI/3;s.push([[cx-f*w,fy-14],[cx-f*w+9*Math.cos(a),fy-14+9*Math.sin(a)]]);}
  s.push(circle(cx+f*w,fy-5,4));
  return room(s,R,fy,sol);});

// ---- batch 29 chunk C: vehicles, places, plants and landscapes ----
S('Cable ferry across a river',['Wire Across the Water','Chain Ferry Crossing','Hauled to the Far Bank','Two Cars and a Bicycle','River Shuttle'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),wy=RR(R,112,118),cx=RR(R,135,160);
  // flat deck ferry with a little wheelhouse, ramps up, a car aboard, railings
  var dk=wy+RR(R,22,26),L=RR(R,84,92);
  var car=blob([[cx-30,dk-4],[cx-30,dk-14],[cx-18,dk-16],[cx-10,dk-26],[cx+12,dk-26],[cx+20,dk-16],[cx+30,dk-14],[cx+30,dk-4]],3);
  [-18,18].forEach(function(d){var W=EP(cx+d,dk-4,5,5);LY(s,sol,W,1.2,0);});s.push(poly([[cx-8,dk-24],[cx+10,dk-24],[cx+16,dk-16],[cx-14,dk-16]]));s.push([[cx+1,dk-24],[cx+1,dk-16]]);
  LY(s,sol,car,0);H(s,car.filter(function(p){return p[1]>dk-16;}),2,0);
  var wh=cx+f*(L-18),whP=RP(wh-12,dk-40,wh+12,dk-4);s.push(rect(wh-8,dk-34,wh+8,dk-24));LY(s,sol,[[wh-14,dk-40],[wh+14,dk-40],[wh+14,dk-44],[wh-14,dk-44]],1.4,0);LY(s,sol,whP,0);clipIn(s,[zz(wh+4,wh+12,dk-40,dk-4,2)],whP,[]);
  s.push(comb(cx-L,cx+L,dk-4,10,8));s.push([[cx-L,dk-14],[cx+L,dk-14]]);
  var deck=[[cx-L-14,dk-8],[cx+L+14,dk-8],[cx+L,dk+6],[cx-L,dk+6]];LY(s,sol,deck,0);s.push(rows(cx-L,cx+L,dk-4,dk+4,3));
  [-1,1].forEach(function(d){var rp=[[cx+d*(L+14),dk-8],[cx+d*(L+30),dk-24],[cx+d*(L+33),dk-22],[cx+d*(L+16),dk-4]];LY(s,sol,rp,1.6,0);});
  // the guide cable dipping into the water at both banks, pulley posts on the deck
  var cy=dk-30;s.push([[4,wy+4],[cx-L+6,cy],[cx+L-6,cy],[296,wy+4]]);[-1,1].forEach(function(d){s.push(rect(cx+d*(L-6)-2,cy,cx+d*(L-6)+2,dk-8));});
  // river with ripples and reflection, wooded far bank with a landing and a house, near bank reeds
  var wt=[];wt.push(waterS(R,4,296,wy+4,194,RR(R,4.4,5.2),1.2));behind(s,wt,sol);
  bg.push([[4,wy],[296,wy]]);var lx=RR(R,30,60),hx=RR(R,220,260);
  bg.push(poly([[hx-20,wy-2],[hx-20,wy-30],[hx,wy-44],[hx+20,wy-30],[hx+20,wy-2]]));bg.push(rect(hx-6,wy-22,hx+6,wy-10));H(bg,[[hx,wy-44],[hx+20,wy-30],[hx+20,wy-2],[hx+8,wy-2],[hx+8,wy-36]],2,90);
  for(var k=0;k<RI(R,5,7);k++){var tx=RR(R,8,292);if(Math.abs(tx-hx)<30)continue;treeR(bg,R,tx,wy-1,RR(R,10,16),2.4);}
  hills(bg,R,wy-2,RR(R,24,34),5,[[[hx-21,wy-1],[hx-21,wy-31],[hx,wy-45],[hx+21,wy-31],[hx+21,wy-1]]]);
  return fin(s,R,bg,sol,wy-3);});

S('Fuel tanker truck',['Long Haul, Full Load','Highway Barrel','Diesel at Dawn','Twelve Wheels West','Rest Stop'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,166),f=sgn(R),cx=RR(R,140,156);
  // cab with sleeper, grille, stacks, windows; tank trailer with bands, ladder, hose box
  var cab0=cx+f*60,cw=f;var wh=[cx+f*96,cx+f*58,cx+f*46,cx-f*70,cx-f*86,cx-f*102];
  wh.forEach(function(x){var W=EP(x,gy-10,10,10);LY(s,sol,W,0);s.push(circle(x,gy-10,5));HX(s,[W,EP(x,gy-10,5,5)],1.6,30);});
  var cab=[[cab0,gy-18],[cab0,gy-74],[cab0+f*20,gy-74],[cab0+f*30,gy-58],[cab0+f*48,gy-50],[cab0+f*50,gy-18]];
  var win=[[cab0+f*22,gy-70],[cab0+f*28,gy-58],[cab0+f*40,gy-54],[cab0+f*22,gy-54]];s.push(poly(win));H(s,win,2,45);s.push(rect(cab0+f*4,gy-66,cab0+f*16,gy-48));
  var gr=[[cab0+f*44,gy-48],[cab0+f*50,gy-48],[cab0+f*50,gy-24],[cab0+f*44,gy-24]];LY(s,sol,gr,1.4,0);
  var st=RP(cab0-f*4-2,gy-96,cab0-f*4+2,gy-40);LY(s,sol,st,0);
  LY(s,sol,cab,0);clipIn(s,[zz(cab0-60,cab0+60,gy-74,gy-18,3)],cab,[win,RP(cab0+f*4,gy-66,cab0+f*16,gy-48)].map(function(P){return P;}));
  var tl=cx-f*110,tr=cx+f*52,tk=[[Math.min(tl,tr),gy-24]].concat(arc(Math.min(tl,tr),gy-48,8,24,PI/2,PI*1.5)).concat([[Math.max(tl,tr),gy-72]]).concat(arc(Math.max(tl,tr),gy-48,8,24,-PI/2,PI/2));
  var lad=[];for(var y=gy-70;y<gy-26;y+=6)lad.push([[cx-f*20,y],[cx-f*10,y]]);lad.forEach(function(l){s.push(l);});s.push([[cx-f*20,gy-72],[cx-f*20,gy-24]]);s.push([[cx-f*10,gy-72],[cx-f*10,gy-24]]);
  LY(s,sol,tk,0);clipIn(s,[rows(cx-130,cx+70,gy-36,gy-26,2.2)],tk,[]);[-80,-50,10,40].forEach(function(d){s.push([[cx+f*d,gy-72],[cx+f*d,gy-24]]);});
  var ch=[[cx-f*110,gy-24],[cab0+f*50,gy-24],[cab0+f*50,gy-18],[cx-f*110,gy-18]];LY(s,sol,ch,1.2,0);
  // road with dashes, verge posts, power lines, desert buttes
  var rd=[];road(rd,R,gy);behind(s,rd,sol);
  for(var p=RR(R,10,30);p<296;p+=RR(R,70,90)){bg.push(rect(p-1.5,gy-90,p+1.5,gy));bg.push([[p-10,gy-84],[p+10,gy-84]]);}
  bg.push(curve([[4,gy-80],[60,gy-74],[150,gy-80],[240,gy-74],[296,gy-80]],6));
  var mb=[];for(var b=0;b<2;b++){var bx=RR(R,30,250),bw=RR(R,40,60),bh=RR(R,30,46),P=[[bx-bw,gy],[bx-bw*0.6,gy-bh],[bx+bw*0.6,gy-bh],[bx+bw,gy]];bg.push(P);H(bg,P.slice(1,3).concat([[bx+bw,gy]]),2.6,70);}
  return fin(s,R,bg,sol,gy-1);});

S('Paraglider over a valley',['Riding the Thermal','Wing over the Fields','Soaring Above the River','Quiet Flight','Launch from the Ridge'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,130,170),cy=RR(R,30,40),ww=RR(R,74,82);
  // the wing: arched canopy divided into cells, alternate cells shaded
  var top=arc(cx,cy+30,ww,30,PI*1.05,PI*1.95),bot=arc(cx,cy+40,ww*0.9,26,PI*1.95,PI*1.05);var W=top.concat(bot);
  var cells=14;for(var i=0;i<cells;i++){var a0=PI*1.05+i*(0.9*PI)/cells,a1=a0+0.9*PI/cells;var C=[[cx+ww*Math.cos(a0),cy+30+30*Math.sin(a0)],[cx+ww*Math.cos(a1),cy+30+30*Math.sin(a1)],[cx+ww*0.9*Math.cos(a1),cy+40+26*Math.sin(a1)],[cx+ww*0.9*Math.cos(a0),cy+40+26*Math.sin(a0)]];s.push([C[0],C[3]]);if(i%2)H(s,C,1.6,90);}
  // lines fanning to the pilot in the harness
  var px=cx+f*RR(R,-6,6),py=cy+RR(R,92,100);
  var pil=blob([[px-6,py-12],[px+6,py-12],[px+8,py+4],[px+12,py+10],[px-10,py+10],[px-8,py+2]],3);var hd=EP(px,py-17,4.5,4.5);LY(s,sol,hd,1,30);LY(s,sol,pil,1.6,f*30);
  for(var j=0;j<=6;j++){var a=PI*1.1+j*0.8*PI/6,ap=[cx+ww*0.9*Math.cos(a),cy+40+26*Math.sin(a)];s.push([ap,[px+(j<3?-5:5),py-10]]);}
  LY(s,sol,W,0);
  // valley below: river winding through fields, hedgerows, a village, ridges on each side
  var vy=RR(R,120,128);var rv=[];for(var y=vy;y<=196;y+=6)rv.push([150+40*Math.sin((y-vy)/22+R()*0.2)*((y-vy)/70+0.3),y]);
  var rvL=rv.map(function(p,i){return [p[0]-(3+i*0.9),p[1]];}),rvR=rv.map(function(p,i){return [p[0]+(3+i*0.9),p[1]];});bg.push(rvL);bg.push(rvR);clipIn(bg,[waterS(R,4,296,vy,196,3,0.6)],rvL.concat(rvR.slice().reverse()),[]);
  var riverP=rvL.concat(rvR.slice().reverse());
  var fl=[];for(var y2=vy+8;y2<196;y2+=RR(R,12,18)){fl.push(curve([[4,y2],[100,y2+RR(R,-4,4)],[200,y2+RR(R,-4,4)],[296,y2]],5));}
  for(var x=RR(R,20,40);x<296;x+=RR(R,40,60))fl.push([[x,vy],[x+(x-150)*0.4,196]]);
  var fh=[];for(var k=0;k<6;k++){var fx=RR(R,10,280),fy=RR(R,vy+10,190),P=RP(fx,fy,fx+RR(R,20,34),fy+RR(R,8,12));fh.push(P);}
  fh.forEach(function(P,i){if(i%2)fl.push.apply(fl,hatch(P,2.2,i%3?45:-45));});behind(bg,fl,[riverP]);
  var rl=[[4,vy],[40,vy-34],[80,vy-46],[112,vy-20],[140,vy]],rr2=[[160,vy],[200,vy-28],[240,vy-56],[270,vy-44],[296,vy-50],[296,vy]];bg.push(rl);bg.push(rr2);H(bg,rl,2.6,60);H(bg,rr2,2.6,-60);
  bg.push([[4,vy],[296,vy]]);
  for(var t=0;t<4;t++){var hx=RR(R,30,270),hy=RR(R,vy+16,vy+50);bg.push(poly([[hx,hy],[hx,hy-6],[hx+4,hy-10],[hx+8,hy-6],[hx+8,hy]]));}
  behind(s,bg,sol);return sky(s,R,vy-2,sol);});

S('Paddleboarder on a calm bay',['Glass Water','Standing Stroke','Dawn Paddle','Across the Cove','Balance'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),wy=RR(R,118,124),cx=RR(R,135,160),by=wy+RR(R,26,32);
  // paddler standing, paddle blade in the water, board with deck pad; reflection below
  var hp=[cx,by-6],sc=RR(R,1.05,1.15);
  var hd=EP(cx+f*2*sc,by-78*sc,5*sc,5.5*sc);LY(s,sol,hd,0);s.push(arc(cx+f*2*sc,by-80*sc,6*sc,4*sc,PI,TAU));
  var pad=[[cx+f*22*sc,by-74*sc],[cx-f*12*sc,by+14]],P=tube(pad,function(){return 1.4;});LY(s,sol,P.P,0);var bl=lens([cx-f*9*sc,by+4],[cx-f*14*sc,by+20],4);LY(s,sol,bl,1,0);
  limb(s,sol,[[cx+f*0,by-62*sc],[cx+f*12*sc,by-56*sc],[cx+f*20*sc,by-68*sc]],2.4*sc,2*sc,0,0);limb(s,sol,[[cx-f*2*sc,by-62*sc],[cx-f*4*sc,by-44*sc],[cx-f*6*sc,by-28*sc]],2.4*sc,2*sc,0,0);
  var torso=blob([[cx-f*6*sc,by-70*sc],[cx+f*6*sc,by-70*sc],[cx+f*7*sc,by-44*sc],[cx-f*7*sc,by-44*sc]],3);LY(s,sol,torso,1.6,f*30);
  [[-4,-2],[4,6]].forEach(function(l){limb(s,sol,[[cx+f*l[0]*sc,by-44*sc],[cx+f*(l[0]+l[1]*0.5)*sc,by-24*sc],[cx+f*l[1]*sc,by-7]],3.2*sc,2.4*sc,0,0);});
  var board=blob([[cx-f*70,by-2],[cx+f*60,by-4],[cx+f*76,by-1],[cx+f*60,by+3],[cx-f*70,by+3]],4);LY(s,sol,board,0);H(s,RP(cx-20,by-3,cx+20,by+2),1.2,0);
  var rip=[];for(var k=0;k<4;k++)rip.push(arc(cx-f*12*sc,by+18,8+k*7,2+k*1.2,0,TAU));behind(s,rip,sol);
  // reflection of the paddler as broken dashes
  var rf=[],ry=by+6;for(var y=ry;y<ry+50;y+=3){var w=Math.max(2,10-(y-ry)*0.12);rf.push([[cx-w+RR(R,-2,2),y],[cx+w+RR(R,-2,2),y]]);}behind(s,rf,sol);
  // still bay: long calm lines, a headland with pines and a lighthouse, moored dinghy
  var wt=[];for(var y2=wy+4;y2<196;y2+=RR(R,4,6)){var x0=RR(R,4,40),x1=RR(R,260,296);wt.push([[x0,y2],[x1,y2]]);}behind(s,wt,sol);
  bg.push([[4,wy],[296,wy]]);var hx=f>0?RR(R,200,240):RR(R,60,100),hl=[[hx-90,wy],[hx-60,wy-18],[hx,wy-30],[hx+60,wy-22],[hx+90,wy]];bg.push(curve(hl,6));H(bg,curve(hl,6),2.4,30);
  for(var t=0;t<5;t++)pineT(bg,hx-50+t*24,wy-20+Math.abs(t-2)*4,RR(R,0.6,0.8),0);
  var lx=hx+f*60,lt=[[lx-4,wy-18],[lx-3,wy-44],[lx+3,wy-44],[lx+4,wy-18]];bg.push(poly(lt));bg.push(rect(lx-4,wy-50,lx+4,wy-44));bg.push([[lx-5,wy-50],[lx,wy-55],[lx+5,wy-50]]);
  var dx=cx-f*RR(R,90,110),dn=[[dx-16,wy+14],[dx+16,wy+14],[dx+12,wy+20],[dx-12,wy+20]];bg.push(poly(dn));bg.push([[dx,wy+14],[dx,wy-6]]);
  return fin(s,R,bg,sol,wy-1);});

S('Drive-in movie screen',['Double Feature','Intermission Lights','Speakers on Posts','Summer Night Picture','Row Six, Center'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,148,154);
  // parked cars from behind in rows, speaker posts between them
  function carB(x,b,sc){var P=blob([[x-24*sc,b],[x-25*sc,b-12*sc],[x-17*sc,b-14*sc],[x-12*sc,b-24*sc],[x+12*sc,b-24*sc],[x+17*sc,b-14*sc],[x+25*sc,b-12*sc],[x+24*sc,b]],3);
    var wn=[[x-10*sc,b-22*sc],[x+10*sc,b-22*sc],[x+14*sc,b-15*sc],[x-14*sc,b-15*sc]];s.push(poly(wn));[-1,1].forEach(function(d){s.push(rect(x+d*18*sc-3*sc,b-10*sc,x+d*18*sc+3*sc,b-6*sc));});s.push(rect(x-8*sc,b-8*sc,x+8*sc,b-4*sc));
    LY(s,sol,P,0);clipIn(s,[rows(x-26*sc,x+26*sc,b-14*sc,b,2.2)],P,[RP(x-21*sc,b-10*sc,x-15*sc,b-6*sc),RP(x+15*sc,b-10*sc,x+21*sc,b-6*sc)]);}
  var near=192,mid=172;for(var i=0;i<3;i++)carB(50+i*100+RR(R,-6,6),near,1.3);for(var j=0;j<4;j++){var x=40+j*74+RR(R,-6,6);carB(x,mid,0.95);}
  for(var k=0;k<6;k++){var px=50+k*48;var P=RP(px-1.2,mid-30,px+1.2,mid-4);LY(s,sol,P,0);s.push(rect(px-4,mid-34,px+4,mid-29));}
  // big screen on its frame with a picture: mountains and a moon on screen
  var sx0=RR(R,70,90),sx1=sx0+RR(R,130,140),st=RR(R,28,34),sb=gy-40;
  var scr=RP(sx0,st,sx1,sb);s.push(poly(scr));var pic=[];peaks(pic,R,sb-8,(sb-st)*0.55,3,2.6);pic.push(circle(sx0+(sx1-sx0)*0.75,st+16,8));clipIn(s,pic,scr,sol.slice());
  sol.push(scr);var fr=[];[sx0+16,sx1-16].forEach(function(x){fr.push(rect(x-3,sb,x+3,gy));});fr.push(zz(sx0+20,sx1-20,sb,gy,10));behind(s,fr,sol);
  // gravel lot lines, snack bar, tree line, starry dusk
  var lot=[];lot.push([[4,gy],[296,gy]]);lot.push(rows(4,296,gy+4,196,RR(R,4,5)));behind(s,lot,sol);
  var bx=RR(R,10,40),sn=RP(bx,gy-22,bx+40,gy);bg.push(poly(sn));bg.push(rect(bx+6,gy-16,bx+34,gy-8));bg.push(zz(bx,bx+40,gy-26,gy-22,4));
  for(var t=0;t<RI(R,6,9);t++){var tx=RR(R,10,290);bg.push(scallop(tx,gy-14,RR(R,10,14),RR(R,8,12),8,0.1));}
  behind(s,bg,sol);return sky(s,R,gy-2,sol);});

S('Motel with a neon sign',['Vacancy','Route Stop Lodging','Twelve Rooms and a Pool','Neon at Nightfall','Check-In at Nine'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,158,164),f=sgn(R);
  // tall roadside sign: arrow shape with star burst, bulbs along the arrow, on two poles
  var sx=150+f*RR(R,90,104),sy=RR(R,30,36);
  var star=[];for(var i=0;i<16;i++){var a=i*TAU/16,r=i%2?5:12;star.push([sx+r*Math.cos(a),sy-8+r*Math.sin(a)]);}LY(s,sol,star,0);
  var arr=[[sx-24,sy+6],[sx+16,sy+6],[sx+16,sy],[sx+30,sy+16],[sx+16,sy+32],[sx+16,sy+26],[sx-24,sy+26]].map(function(p){return [sx+(p[0]-sx)*f,p[1]];});
  for(var b=0;b<6;b++){var bp=[sx+f*(-20+b*7),sy+16];s.push(circle(bp[0],bp[1],1.6));}LY(s,sol,arr,0);
  var box=RP(sx-26,sy+34,sx+26,sy+62);LY(s,sol,box,0);s.push(rect(sx-20,sy+40,sx+20,sy+56));H(s,RP(sx-20,sy+40,sx+20,sy+56),2,0);
  [-10,10].forEach(function(d){var P=RP(sx+d-2,sy+62,sx+d+2,gy);LY(s,sol,P,1.2,90);});
  // two-storey motel block: doors, windows with AC units, balcony railing, stair
  var mx0=150-f*140,mx1=150+f*60,x0=Math.min(mx0,mx1),x1=Math.max(mx0,mx1),mid=gy-34,top=gy-70;
  var bl=RP(x0,top,x1,gy);var room=[],n=6;
  for(var r=0;r<2;r++)for(var k=0;k<n;k++){var dx=x0+12+k*(x1-x0-24)/n,y=r?mid:gy;room.push(rect(dx,y-26,dx+10,y));room.push(rect(dx+16,y-22,dx+30,y-12));room.push(rect(dx+18,y-10,dx+28,y-6));}
  var bal=[];bal.push(rect(x0,mid-2,x1,mid+2));bal.push(comb(x0,x1,mid-2,10,5));bal.push([[x0,mid-12],[x1,mid-12]]);
  var stp=f>0?x1:x0,stair=[[stp,gy],[stp+f*24,mid]],st=[];for(var t=0;t<8;t++){var p=lerp(stair[0],stair[1],t/8);st.push([p,[p[0]+f*8,p[1]]]);}
  room.concat(bal).concat(st).concat([stair]).forEach(function(q){s.push(q);});
  LY(s,sol,bl,0);s.push(rect(x0-4,top-6,x1+4,top));H(s,RP(x0-4,top-6,x1+4,top),1.6,0);
  clipIn(s,[rows(x0,x1,top+4,gy,6)],bl,room.filter(function(q){return q.length===5;}).map(function(q){return q.slice(0,4);}));
  // parking lot with lines, a car, palm trees, sunset sky
  var lot=[];lot.push([[4,gy],[296,gy]]);for(var p=x0+10;p<x1;p+=22)lot.push([[p,gy+4],[p-10,196]]);lot.push(rows(4,296,gy+30,196,6));behind(s,lot,sol);
  for(var q=0;q<2;q++){var px=150+f*RR(R,30,60)+q*f*30,pb=gy;bg.push(curve([[px,pb],[px+3,pb-40],[px+6,pb-80]],6));for(var lf=0;lf<6;lf++){var a2=-PI*0.9+lf*0.36;bg.push(quad([px+6,pb-80],[px+6+Math.cos(a2)*14,pb-80+Math.sin(a2)*14-6],[px+6+Math.cos(a2)*26,pb-80+Math.sin(a2)*26+8],8));}}
  bg.push([[4,gy-4],[296,gy-4]]);sunH(bg,RR(R,40,260),gy-4,RR(R,14,18));
  return fin(s,R,bg,sol,gy-5);});

S('Village pub with a hanging sign',['The Swan at the Corner','Last Orders','Low Beams, Warm Fire','Sign Creaking in the Wind','Benches Outside'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174),f=sgn(R),cx=RR(R,135,155);
  // hanging sign on a bracket: board with a swan picture
  var bx=cx+f*RR(R,78,88),br=gy-96;s.push([[bx-f*30,br],[bx+f*6,br]]);s.push([[bx-f*30,br+14],[bx-f*6,br]]);
  var sg=RP(bx-12,br+8,bx+12,br+38);[-8,8].forEach(function(d){s.push([[bx+d,br],[bx+d,br+8]]);});
  var sw=blob([[bx-8,br+30],[bx+6,br+30],[bx+8,br+25],[bx+2,br+26],[bx,br+18],[bx+3,br+14],[bx-1,br+13],[bx-3,br+20],[bx-6,br+26]],3);s.push(poly(sw));s.push(wave(bx-10,bx+10,br+33,0.8,6,0));
  LY(s,sol,sg,0);s.push(rect(bx-10,br+10,bx+10,br+36));
  // the building: white walls, timber frame, bay window, door with lamp, tiled roof with chimneys
  var x0=cx-110,x1=cx+70,eave=gy-74,ridge=eave-RR(R,32,38);
  var win=[];[x0+20,x0+60,x1-40].forEach(function(x,i){var W=i===1?RP(x-16,gy-46,x+16,gy-16):RP(x-11,gy-46,x+11,gy-22);win.push(W);var U=RP(x-11,eave+10,x+11,eave+30);win.push(U);});
  var dx=x1-80,door=archP(dx,gy,9,22);win.forEach(function(W){s.push(poly(W));s.push(rows(W[0][0],W[1][0],W[0][1]+6,W[2][1]-2,6));s.push([[(W[0][0]+W[1][0])/2,W[0][1]],[(W[0][0]+W[1][0])/2,W[2][1]]]);});
  s.push(door);H(s,door.slice(0,-1),2,90);s.push(arc(dx+14,gy-34,3,3,0,TAU));s.push([[dx+14,gy-31],[dx+14,gy-26]]);
  var wall=RP(x0,eave,x1,gy),beams=[];[x0+40,x0+90,x1-40].forEach(function(x){beams.push([[x,eave],[x,gy]]);});beams.push([[x0,eave+36],[x1,eave+36]]);beams.push([[x0+40,eave],[x0+90,eave+36]]);beams.push([[x0+90,eave],[x0+40,eave+36]]);
  clipIn(s,beams,wall,win.concat([door]));LY(s,sol,wall,0);
  var roof=[[x0-8,eave],[x0+14,ridge],[x1-14,ridge],[x1+8,eave]];[[x0+30,8],[x1-34,10]].forEach(function(c){var P=RP(c[0]-c[1]/2,ridge-18,c[0]+c[1]/2,ridge+4);LY(s,sol,P,0);s.push(rect(c[0]-c[1]/2-2,ridge-22,c[0]+c[1]/2+2,ridge-18));H(s,P,1.6,90);});
  LY(s,sol,roof,0);clipIn(s,[scallopRows(x0-10,x1+10,ridge+2,eave,7,5)],roof,[]);
  // picnic bench in front, cobbles, hills
  var pb=cx-f*RR(R,30,40),bench=[];bench.push(rect(pb-30,gy+8,pb+30,gy+12));bench.push([[pb-24,gy+12],[pb-28,gy+24]]);bench.push([[pb+24,gy+12],[pb+28,gy+24]]);bench.push([[pb-34,gy+18],[pb+34,gy+18]]);
  bench.forEach(function(q){s.push(q);});cobbles(s,R,gy,sol);
  for(var t=0;t<3;t++)treeR(bg,R,RR(R,10,290),gy-1,RR(R,14,20),2.4);hills(bg,R,gy-2,RR(R,20,30),5);
  return fin(s,R,bg,sol,gy-3);});

S('General store with a porch',['Feed, Seed and Sundries','Porch Sitters','Open Since Before Paving','Crossroads Store','Penny Candy'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,140,156);
  // false-front facade with a blank sign board, two big windows with goods, screen door, porch posts, barrels
  var x0=cx-92,x1=cx+92,top=gy-RR(R,104,112),pt=gy-RR(R,56,62);
  [-1,1].forEach(function(d){var bx=cx+d*RR(R,104,112),B=[[bx-11,gy],[bx-12,gy-24],[bx+12,gy-24],[bx+11,gy]];s.push(ellipse(bx,gy-24,12,3));LY(s,sol,B,0);[gy-6,gy-18].forEach(function(y){s.push([[bx-12,y],[bx+12,y]]);});H(s,[[bx+3,gy-24],[bx+12,gy-24],[bx+11,gy],[bx+3,gy]],1.6,90);});
  var bench=RP(cx-80,gy-18,cx-36,gy-14);LY(s,sol,bench,1,0);s.push([[cx-76,gy-14],[cx-76,gy]]);s.push([[cx-40,gy-14],[cx-40,gy]]);
  var posts=[x0+6,cx-30,cx+30,x1-6];posts.forEach(function(x){LY(s,sol,RP(x-3,pt,x+3,gy-4),0);});
  var aw=[[x0-6,pt],[x1+6,pt],[x1+2,pt-10],[x0-2,pt-10]];LY(s,sol,aw,0);clipIn(s,[zz(x0-6,x1+6,pt-10,pt,4)],aw,[]);
  var porch=RP(x0-6,gy-4,x1+6,gy);LY(s,sol,porch,1.4,0);[x0+24,x1-24].forEach(function(x){});
  var deck=[];deck.push(rows(x0-6,x1+6,gy-3,gy-1,2));
  var win=[RP(x0+14,gy-50,cx-20,gy-12),RP(cx+20,gy-50,x1-14,gy-12)],door=RP(cx-12,gy-52,cx+12,gy-4);
  win.forEach(function(W){s.push(poly(W));for(var sh=0;sh<3;sh++){var y=W[0][1]+10+sh*12;s.push([[W[0][0],y],[W[1][0],y]]);for(var j=W[0][0]+6;j<W[1][0]-4;j+=RR(R,7,10))s.push(rect(j,y-6,j+4,y));}});
  s.push(poly(door));s.push(rect(cx-9,gy-48,cx+9,gy-28));clipIn(s,[rotateAbout(rows(cx-9,cx+9,gy-48,gy-28,2),cx,gy-38,0.8),rotateAbout(rows(cx-9,cx+9,gy-48,gy-28,2),cx,gy-38,-0.8)],RP(cx-9,gy-48,cx+9,gy-28),[]);
  var face=[[x0,gy],[x0,top+10],[cx-30,top+10],[cx-30,top],[cx+30,top],[cx+30,top+10],[x1,top+10],[x1,gy]];
  var sign=RP(cx-60,top+16,cx+60,pt-16);s.push(poly(sign));s.push(rect(cx-54,top+20,cx+54,pt-20));
  clipIn(s,[rows(x0,x1,top,gy,5.6)],face,win.concat([door,sign]));LY(s,sol,face,0);
  // dirt road with ruts, hitching rail, a windpump and fields
  var rd=[];rd.push([[4,gy],[296,gy]]);for(var y=gy+5;y<196;y+=RR(R,5,7))rd.push(wave(4,296,y,0.8,RR(R,30,60),R()*6));behind(s,rd,sol);
  var hr=cx+f*RR(R,120,132),rail=[];rail.push(rect(hr-18,gy-16,hr+18,gy-13));rail.push([[hr-16,gy-13],[hr-16,gy+4]]);rail.push([[hr+16,gy-13],[hr+16,gy+4]]);behind(s,rail,sol);
  var wx=cx-f*RR(R,120,130);bg.push([[wx-8,gy],[wx,gy-70],[wx+8,gy]]);bg.push([[wx-5,gy-30],[wx+5,gy-30]]);for(var b=0;b<8;b++){var a=b*PI/4;bg.push([[wx,gy-74],[wx+12*Math.cos(a),gy-74+12*Math.sin(a)]]);}bg.push(circle(wx,gy-74,12));
  gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,10,18),4);return fin(s,R,bg,sol,gy-3);});

S('Hanok house',['Curved Eaves','Courtyard of Clay Tile','Paper Doors','Under the Persimmon','Hanok Afternoon'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,140,156),hw=RR(R,96,104);
  // roof of curved tiles sweeping up at the corners, ridge with raised ends
  var eave=gy-RR(R,62,68),ridge=eave-RR(R,34,40);
  var roofTop=curve([[cx-hw*0.62,ridge+4],[cx-hw*0.3,ridge+1],[cx,ridge],[cx+hw*0.3,ridge+1],[cx+hw*0.62,ridge+4]],6);
  var lf=[[cx-hw*0.62,ridge+4],[cx-hw*0.9,eave-6],[cx-hw-14,eave-14]],rt=[[cx+hw*0.62,ridge+4],[cx+hw*0.9,eave-6],[cx+hw+14,eave-14]];
  var eaveLine=curve([[cx-hw-14,eave-14],[cx-hw*0.7,eave+2],[cx,eave+4],[cx+hw*0.7,eave+2],[cx+hw+14,eave-14]],8);
  var roof=curve(lf,6).reverse().concat(roofTop).concat(curve(rt,6)).concat(eaveLine.slice().reverse());
  var rg=RP(cx-hw*0.66,ridge-6,cx+hw*0.66,ridge+4);rg=[[cx-hw*0.7,ridge-10],[cx-hw*0.62,ridge-2],[cx+hw*0.62,ridge-2],[cx+hw*0.7,ridge-10],[cx+hw*0.62,ridge+4],[cx-hw*0.62,ridge+4]];LY(s,sol,rg,1.4,0);
  LY(s,sol,roof,0);var tl=[],d=1;for(var x=cx-hw-10;x<=cx+hw+10;x+=5.6){var yt=x<cx-hw*0.62?interpY(curve(lf,6),x):x>cx+hw*0.62?interpY(curve(rt,6),x):interpY(roofTop,x),yb=interpY(eaveLine,x);if(d>0)tl.push([x,yt],[x,yb]);else tl.push([x,yb],[x,yt]);d=-d;}clipIn(s,[tl],roof,[]);
  s.push(scallop(cx,eave+3,hw,1.5,40,0.6).slice(0,0));
  // wooden frame with lattice paper doors, raised wooden floor, stone base, steps
  var x0=cx-hw*0.8,x1=cx+hw*0.8,bt=gy-20;var cols=[];for(var i=0;i<=4;i++)cols.push(x0+i*(x1-x0)/4);
  cols.forEach(function(x){LY(s,sol,RP(x-3,eave+4,x+3,bt),0);});
  for(var j=0;j<4;j++){var a=cols[j]+4,b=cols[j+1]-4,P=RP(a,eave+10,b,bt-6);s.push(poly(P));var lat=[];lat.push(rows(a,b,eave+16,bt-10,6));lat.push(zz(a,b,eave+10,bt-6,6));clipIn(s,lat,P,[]);}
  var fl=RP(x0-10,bt,x1+10,bt+5);LY(s,sol,fl,1.4,0);var base=RP(x0-12,bt+5,x1+12,gy);LY(s,sol,base,0);s.push(brickS(x0-12,bt+5,x1+12,gy,14,5));
  var sx=cx+f*20,step=[];for(var k=0;k<3;k++)step.push(rect(sx-16+k*2,gy+k*4,sx+16-k*2,gy+4+k*4));step.forEach(function(q){s.push(q);});
  // courtyard: persimmon tree with fruit, clay jars, wall with tile cap
  var tx=cx+f*RR(R,110,124),tr=[];tr.push(curve([[tx,gy],[tx-4,gy-40],[tx+6,gy-70]],6));tr.push(curve([[tx-2,gy-46],[tx-24,gy-70]],4));tr.push(curve([[tx+2,gy-56],[tx+22,gy-80]],4));
  var cr=scallop(tx,gy-86,30,24,9,0.12);tr.push(cr);for(var p=0;p<7;p++)tr.push(circle(tx+RR(R,-22,22),gy-86+RR(R,-14,16),2.6));H(tr,cr.slice(0,-1),2.4,45);
  var jx=cx-f*RR(R,112,124);[0,1,2].forEach(function(i){var J=blob([[jx+i*14-6,gy],[jx+i*14-9,gy-10],[jx+i*14-5,gy-18],[jx+i*14+5,gy-18],[jx+i*14+9,gy-10],[jx+i*14+6,gy]],3);LY(s,sol,J,1.6,30);});
  var wl=[];var wy=gy-RR(R,24,30);wl.push(rect(4,wy,296,gy));wl.push(scallopRows(4,296,wy-6,wy,6,4));wl.push(brickS(4,wy,296,gy,18,6));behind(bg,wl,[]);A(bg,tr);gnd(bg,R,gy);
  peaks(bg,R,wy-4,RR(R,30,44),RI(R,3,4),2.6);return fin(s,R,bg,sol,wy-5);});

S('Orangery',['Glass and Citrus','Winter Garden','Tubs of Oranges','Tall Sash Windows','Under the Lantern Roof'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174),f=sgn(R),cx=RR(R,140,156),hw=RR(R,108,116);
  // potted orange trees in front on the terrace
  [-0.7,0,0.7].forEach(function(d,i){var x=cx+d*hw*0.9+RR(R,-4,4),tb=RP(x-12,gy-22,x+12,gy+2);var cr=scallop(x,gy-48,18,16,9,0.12);
    for(var k=0;k<5;k++)s.push(circle(x+RR(R,-12,12),gy-48+RR(R,-8,10),2.4));LY(s,sol,cr.slice(0,-1),2.2,45);s.push([[x,gy-34],[x,gy-22]]);LY(s,sol,tb,0);s.push(rows(x-12,x+12,gy-18,gy-2,8));s.push([[x-12,gy-22],[x+12,gy-22]]);});
  // facade: pilasters, tall arched windows with glazing bars, parapet, glass lantern roof
  var x0=cx-hw,x1=cx+hw,top=gy-RR(R,92,98),win=[];
  for(var i=0;i<5;i++){var wx=x0+22+i*(x1-x0-44)/4,W=archP(wx,gy-4,14,58);win.push(W);}
  win.forEach(function(W){s.push(W);var gb=[];gb.push(rows(W[0][0],W[3][0],gy-62,gy-8,10));gb.push([[W[0][0]+14,gy-80],[W[0][0]+14,gy-4]]);clipIn(s,gb,W.concat([W[0]]),[]);});
  var fac=RP(x0,top,x1,gy);clipIn(s,[brickS(x0,top+8,x1,gy,RR(R,18,22),7)],fac,win.map(function(W){return W;}));LY(s,sol,fac,0);
  var par=RP(x0-6,top-12,x1+6,top);LY(s,sol,par,0);s.push(comb(x0-6,x1+6,top-2,8,6));s.push(rect(x0-8,top-16,x1+8,top-12));
  var ln=[[cx-hw*0.6,top-16],[cx-hw*0.3,top-48],[cx+hw*0.3,top-48],[cx+hw*0.6,top-16]];LY(s,sol,ln,0);var gl=[];for(var x=cx-hw*0.55;x<cx+hw*0.55;x+=9)gl.push([[x,top-16],[cx+(x-cx)*0.5,top-48]]);gl.forEach(function(q){s.push(q);});
  s.push(rect(cx-10,top-56,cx+10,top-48));s.push([[cx,top-56],[cx,top-66]]);
  // gravel terrace, clipped box hedges, lawn and trees
  var tr=[];tr.push([[4,gy],[296,gy]]);tr.push(rows(4,296,gy+4,196,RR(R,4,5)));behind(s,tr,sol);
  for(var t=0;t<RI(R,3,4);t++)treeR(bg,R,RR(R,10,290),gy-1,RR(R,16,24),2.6);
  return fin(s,R,bg,sol,gy-1);});

S('Wreath on a front door',['Welcome, December','Evergreen Ring','Ribbon and Pine Cones','Red Door, Green Wreath','Knock Twice'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),cx=RR(R,140,156),f=sgn(R);
  // wreath: ring of needle sprays, cones and berries, ribbon bow at the bottom
  var wy=RR(R,70,78),wr=RR(R,30,34);
  var bow=[[cx,wy+wr],[cx-16,wy+wr-8],[cx-18,wy+wr+6],[cx,wy+wr],[cx+16,wy+wr-8],[cx+18,wy+wr+6],[cx,wy+wr]];var bowP=blob([[cx-18,wy+wr-8],[cx+18,wy+wr-8],[cx+18,wy+wr+8],[cx-18,wy+wr+8]],2);
  s.push(bow);s.push([[cx-2,wy+wr+2],[cx-10,wy+wr+26]]);s.push([[cx+2,wy+wr+2],[cx+10,wy+wr+26]]);H(s,[[cx-16,wy+wr-8],[cx-18,wy+wr+6],[cx,wy+wr]],1.4,30);H(s,[[cx+16,wy+wr-8],[cx+18,wy+wr+6],[cx,wy+wr]],1.4,-30);sol.push(bow.slice(0,6));
  for(var k=0;k<RI(R,4,6);k++){var a=-PI/2+RR(R,-1.6,1.6),p=[cx+wr*Math.cos(a),wy+wr*Math.sin(a)];var C=EP(p[0],p[1],3.4,5);LY(s,sol,rotateAbout(C,p[0],p[1],a),0);s.push(rotateAbout(zz(p[0]-3,p[0]+3,p[1]-4,p[1]+4,1.6),p[0],p[1],a));}
  for(var b=0;b<RI(R,8,12);b++){var a2=R()*TAU,r2=wr+RR(R,-5,5);s.push(circle(cx+r2*Math.cos(a2),wy+r2*Math.sin(a2),1.6));}
  var nd=[],n=90;for(var i=0;i<=n;i++){var t=i/n*TAU,rr=wr+(i%2?9:-9)*RR(R,0.7,1);nd.push([cx+rr*Math.cos(t),wy+rr*Math.sin(t)]);}s.push(nd);
  var ring=EP(cx,wy,wr+10,wr+10),hole=EP(cx,wy,wr-10,wr-10);sol.push(ring);
  s.push([[cx,wy-wr-10],[cx,wy-wr-20]]);
  // panelled door with knocker plate, side lights, step, brick wall, lantern
  var dw=RR(R,48,52),door=RP(cx-dw,24,cx+dw,fy-6);
  var pan=[RP(cx-dw+8,32,cx-4,wy-wr-14),RP(cx+4,32,cx+dw-8,wy-wr-14),RP(cx-dw+8,wy+wr+30,cx-4,fy-14),RP(cx+4,wy+wr+30,cx+dw-8,fy-14)];
  pan.forEach(function(P){s.push(poly(P));s.push(rect(P[0][0]+3,P[0][1]+3,P[2][0]-3,P[2][1]-3));});
  s.push(circle(cx+f*(dw-10),wy+wr+12,3));
  behind(s,[zz(cx-dw,cx+dw,24,fy-6,3.2)],sol.concat(pan));LY(s,sol,door,0);
  var fr=[[cx-dw-6,fy-6],[cx-dw-6,18],[cx+dw+6,18],[cx+dw+6,fy-6]];s.push(fr);s.push(rect(cx-dw-10,12,cx+dw+10,18));
  [-1,1].forEach(function(d){var sl=RP(cx+d*(dw+14)-8,30,cx+d*(dw+14)+8,fy-10);s.push(poly(sl));s.push(rows(sl[0][0],sl[1][0],40,fy-14,14));s.push([[cx+d*(dw+14),30],[cx+d*(dw+14),fy-10]]);sol.push(sl);});
  var lx=cx+f*(dw+44),lan=[[lx-8,60],[lx+8,60],[lx+6,84],[lx-6,84]];LY(s,sol,lan,0);s.push([[lx,60],[lx,52],[lx-f*10,52]]);s.push(rect(lx-10,84,lx+10,88));s.push(lens([lx,80],[lx,68],2.4));
  var step=RP(cx-dw-16,fy-6,cx+dw+16,fy);LY(s,sol,step,1.4,0);s.push(rect(cx-dw-24,fy,cx+dw+24,fy+6));
  var w=[];w.push(brickS(4,4,296,fy,RR(R,18,22),7));w.push(rows(4,296,fy+8,196,4));behind(s,w,sol.concat([RP(cx-dw-12,10,cx+dw+12,fy+7)]));return s;});

S('Poinsettia in a pot',['Holiday Red','Star of Bracts','Windowsill Christmas','Leaves Like Flames','December Bloom'],function(R){
  var s=[],sol=[],ty=RR(R,158,164),f=sgn(R),cx=RR(R,140,156);
  // bracts: pointed leaves radiating in two layers, yellow flower buds at the centres
  var cy=ty-RR(R,70,78);function bract(c,a,L,w,g){var p1=[c[0]+L*Math.cos(a),c[1]+L*Math.sin(a)];var P=lens(c,p1,w);LY(s,sol,P,g,a*180/PI+60);s.push([c,p1]);for(var v=1;v<3;v++){var q=lerp(c,p1,v/3);s.push([q,[q[0]+Math.cos(a+0.7)*w*0.7,q[1]+Math.sin(a+0.7)*w*0.7]]);}}
  var centres=[[cx,cy],[cx-f*34,cy+14],[cx+f*36,cy+10]];
  centres.forEach(function(c,ci){for(var k=0;k<5;k++)s.push(circle(c[0]+RR(R,-3,3),c[1]+RR(R,-3,3),1.4));
    var n=ci?6:8,L=ci?RR(R,24,28):RR(R,32,36);for(var i=0;i<n;i++){var a=i*TAU/n+R()*0.2;bract(c,a,L,L*0.28,ci?0:2.2);}
    for(var j=0;j<n-2;j++){var a2=(j+0.5)*TAU/(n-2)+R()*0.2;bract(c,a2,L*1.25,L*0.32,0);}});
  // green leaves underneath and stems into the pot
  for(var g=0;g<6;g++){var a3=PI*0.15+g*PI*0.14,c2=[cx,ty-34];var p2=[c2[0]+48*Math.cos(a3)*(g%2?1:-1)*-1,c2[1]-RR(R,4,14)];leafL(s,sol,c2,[cx+(g-2.5)*22,ty-RR(R,30,44)],RR(R,7,9),1.8);}
  // foil-wrapped pot with crinkles and a bow, saucer
  var pt=ty-34,pw=RR(R,30,34),pot=[[cx-pw*0.75,ty-4],[cx-pw-6,pt-4],[cx-pw*0.4,pt],[cx,pt-6],[cx+pw*0.4,pt],[cx+pw+6,pt-4],[cx+pw*0.75,ty-4]];LY(s,sol,pot,0);
  var cz=[];for(var k2=0;k2<8;k2++){var x=cx-pw*0.8+k2*pw*0.23;cz.push([[x,pt+2],[x+RR(R,-3,3),ty-6]]);}clipIn(s,cz,pot,[]);clipIn(s,[zz(cx+pw*0.2,cx+pw+6,pt-6,ty,2.2)],pot,[]);
  var sc=RP(cx-pw,ty-4,cx+pw,ty);LY(s,sol,sc,1.2,0);
  // window behind: frame, glazing bars, snow on the sill outside
  var wx0=cx-RR(R,96,104),wx1=cx+RR(R,96,104),wt=22,wb=ty-10,win=[];win.push(rect(wx0,wt,wx1,wb));win.push([[cx,wt],[cx,wb]]);win.push([[wx0,(wt+wb)/2],[wx1,(wt+wb)/2]]);
  var snow=[];for(var t=0;t<14;t++){var sx=RR(R,wx0+6,wx1-6),sy=RR(R,wt+6,wb-30);snow.push([[sx-1.5,sy],[sx+1.5,sy]]);snow.push([[sx,sy-1.5],[sx,sy+1.5]]);}
  win.push(scallop((wx0+wx1)/2,wb-6,(wx1-wx0)/2-4,5,12,0.2));behind(s,win.concat(snow),sol);sol.push(RP(wx0,wt,wx1,wb));
  return onTable(s,R,ty,sol);});

S('Larch in autumn',['Gold Needles','The Deciduous Conifer','Yellow on the Hillside','Before the Needles Fall','Late October Larch'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,172,178),f=sgn(R),cx=RR(R,140,160),h=RR(R,140,152);
  // straight trunk, tiers of drooping branches with tufted needle clusters, light shading
  var top=gy-h;var trunk=[[cx-5,gy],[cx-1,top],[cx+1,top],[cx+5,gy]];
  var tiers=RI(R,9,11),br=[];for(var i=0;i<tiers;i++){var t=(i+0.5)/tiers,y=top+8+t*(h-26),w=10+t*58*RR(R,0.85,1.1);
    [-1,1].forEach(function(d){var p0=[cx,y],p1=[cx+d*w*0.55,y+6],p2=[cx+d*w,y+14+t*6];var c=curve([p0,p1,p2],6);br.push(c);
      for(var k=2;k<c.length;k+=4){var q=c[k];br.push([[q[0],q[1]],[q[0]-2,q[1]+5],[q[0],q[1]],[q[0]+2,q[1]+5],[q[0],q[1]],[q[0]+d*1,q[1]+6]]);}});}
  LY(s,sol,trunk,1.2,90);br.forEach(function(b){s.push(b);});
  var crown=[[cx,top-4],[cx+f*0.01,top]];var cr=[[cx,top-2]];for(var j=0;j<=tiers;j++){var tt=j/tiers;cr.push([cx+(14+tt*62),top+10+tt*(h-14)]);}cr.push([cx,gy-8]);for(var j2=tiers;j2>=0;j2--){var tt2=j2/tiers;cr.push([cx-(14+tt2*62),top+10+tt2*(h-14)]);}
  clipIn(s,[rotateAbout(rows(cx-80,cx+80,top,gy,4.6),cx,(top+gy)/2,f*0.35)],cr.filter(function(p){return (p[0]-cx)*f>=-2;}).concat([[cx,gy-8]]),[]);sol.push(cr);
  // fallen needles around the base, a fence, dark spruces behind and a hillside
  var gn=[];for(var n=0;n<40;n++){var x=cx+RR(R,-70,70),y=gy+RR(R,2,14);gn.push([[x,y],[x+RR(R,-2,2),y+1.6]]);}behind(s,gn,sol);
  for(var k2=0;k2<RI(R,4,6);k2++){var px=RR(R,10,290);if(Math.abs(px-cx)<60)continue;pineT(bg,px,gy-RR(R,20,30),RR(R,1,1.4),2.4);}
  var fen=[];fen.push(comb(4,296,gy-4,14,12));fen.push([[4,gy-14],[296,gy-14]]);fen.push([[4,gy-9],[296,gy-9]]);A(bg,fen);
  gnd(bg,R,gy);hills(bg,R,gy-20,RR(R,30,46),5);return fin(s,R,bg,sol,gy-21);});

S('Heather moorland',['Purple Moor','Grouse Country','Bracken and Ling','Wind over the Heather','Cairn on the Skyline'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),gy=RR(R,108,116);
  // foreground heather clumps: domed mounds of tiny upright flower spikes, a peat path winding away
  var path=[];for(var y=196;y>gy;y-=4){var t=(196-y)/(196-gy);path.push([150+f*60*Math.sin(t*3)+f*(1-t)*30,y]);}
  var pL=path.map(function(p,i){var w=26*(1-i/path.length)+2;return [p[0]-w,p[1]];}),pR=path.map(function(p,i){var w=26*(1-i/path.length)+2;return [p[0]+w,p[1]];});
  s.push(pL);s.push(pR);clipIn(s,[rows(4,296,gy,196,3.6)],pL.concat(pR.slice().reverse()),[]);var PP=pL.concat(pR.slice().reverse());sol.push(PP);
  for(var c=0;c<RI(R,9,12);c++){var cx=RR(R,10,290),cy=RR(R,gy+30,192),rw=RR(R,16,30)*(cy-gy)/80,rh=rw*0.6;var dome=arc(cx,cy,rw,rh,PI,TAU);
    var sp=[[cx-rw,cy]];for(var x=cx-rw;x<cx+rw;x+=2.4){var yt=cy-rh*Math.sqrt(Math.max(0,1-Math.pow((x-cx)/rw,2)));sp.push([x,yt+1],[x+0.6,yt-3],[x+1.2,yt+1]);}sp.push([cx+rw,cy]);
    var P=dome.concat([[cx+rw,cy]]);behind(s,[sp],sol);behind(s,hatch(P,1.8,f*30),sol);sol.push(P);}
  // a stone cairn on the near rise, grouse butts, rolling moor in layers, distant tor
  var kx=150-f*RR(R,70,90),ky=gy+18,cairn=[];for(var r=0;r<5;r++){var w=14-r*2.4;cairn.push(blob([[kx-w,ky-r*6],[kx-w+2,ky-r*6-6],[kx+w-2,ky-r*6-6],[kx+w,ky-r*6]],3));}
  cairn.forEach(function(C){LY(s,sol,C,1.6,30);});
  var layers=[gy+40,gy+20,gy];layers.forEach(function(y,i){var pts=[];for(var x=4;x<=296;x+=6)pts.push([x,y-6*Math.sin(x/(40+i*20)+i)-4]);bg.push(pts);var P=pts.concat([[296,y+20],[4,y+20]]);A(bg,hatch(P,2.2+i*0.8,i%2?20:-20));});
  var tx=RR(R,60,240),tor=[[tx-30,gy-2],[tx-20,gy-14],[tx-8,gy-16],[tx-6,gy-24],[tx+6,gy-24],[tx+10,gy-14],[tx+30,gy-2]];bg.push(tor);H(bg,tor,1.8,70);
  behind(s,bg,sol);return sky(s,R,gy-3,sol);});

S('River bend in a canyon',['The Horseshoe','Looking Down the Bend','Red Walls, Green Water','Meander in Stone','Rim at Sundown'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,112,122);
  // a horseshoe meander: river ring around a central butte, seen from the rim
  var rx=RR(R,90,100),ry=RR(R,42,48),rw=RR(R,10,13);
  var outer=arc(cx,cy,rx+rw,ry+rw*0.6,-PI*0.05,PI*1.05+PI*0.0),inner=arc(cx,cy,rx-rw,ry-rw*0.6,-PI*0.05,PI*1.05);
  var oA=arc(cx,cy,rx+rw,ry+rw*0.6,PI,TAU*1.0+0.0);
  var river=arc(cx,cy,rx+rw,ry+rw*0.6,PI*0.95,TAU*1.02).concat(arc(cx,cy,rx-rw,ry-rw*0.6,TAU*1.02,PI*0.95));
  var butte=arc(cx,cy,rx-rw,ry-rw*0.6,PI*0.95,TAU*1.02).concat([[cx+rx-rw,cy+30],[cx-rx+rw,cy+30]]);
  var but=blob([[cx-rx*0.55,cy+4],[cx-rx*0.45,cy-ry*0.35],[cx-rx*0.1,cy-ry*0.5],[cx+rx*0.3,cy-ry*0.45],[cx+rx*0.55,cy-ry*0.1],[cx+rx*0.5,cy+8]],5);
  LY(s,sol,but,0);clipIn(s,[rows(cx-rx,cx+rx,cy-ry,cy+10,3.2)],but,[]);s.push(curve([[cx-rx*0.5,cy-6],[cx,cy-ry*0.3],[cx+rx*0.5,cy-4]],6));
  s.push(river.slice(0,Math.floor(river.length/2)));s.push(river.slice(Math.floor(river.length/2)));clipIn(s,[waterS(R,4,296,cy-ry-rw,cy+12,2.6,0.6)],river,[but]);
  // canyon walls stepping down in strata toward the viewer, the near rim at the bottom
  var walls=[];for(var k=0;k<5;k++){var y=cy+14+k*14,pts=[];for(var x=4;x<=296;x+=8)pts.push([x,y+4*Math.sin(x/23+k)+(Math.abs(x-cx)<rx+rw?-(rx+rw-Math.abs(x-cx))*0.12:0)]);walls.push(pts);A(walls,hatch(pts.concat([[296,y+12],[4,y+12]]),3+k*0.4,k%2?15:-15));}
  var rim=[[4,196],[4,176],[40,170],[90,174],[110,168],[296,172],[296,196]];LY(s,sol,rim,2.6,f*30);
  behind(s,walls,sol);
  // far plateau with mesas, strata lines on the far wall
  var fy=cy-ry-rw-4;bg.push([[4,fy],[296,fy]]);for(var m=0;m<2;m++){var mx=RR(R,30,260),mw=RR(R,20,34),mh=RR(R,14,24),M=[[mx-mw,fy],[mx-mw*0.7,fy-mh],[mx+mw*0.7,fy-mh],[mx+mw,fy]];bg.push(M);H(bg,M,2.2,80);}
  for(var y2=fy+4;y2<cy;y2+=5)bg.push(wave(4,296,y2,0.6,30,y2));
  behind(s,bg,sol);return sky(s,R,fy-1,sol);});

S('Daisies in a meadow',['Field of Eyes','Day\'s Eye','Petals and Grass','June Meadow','White on Green'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),gy=RR(R,118,126);
  // large daisies in front: ring of petals, hatched disc, stems with leaves; smaller ones behind
  function daisy(x,y,r,big){var disc=EP(x,y,r*0.32,r*0.28);LY(s,sol,disc,big?1.1:1.6,0);var n=big?18:12,P=[];for(var i=0;i<n;i++){var a=i*TAU/n,a1=(i+0.5)*TAU/n,a2=(i+1)*TAU/n;P.push([x+r*0.32*Math.cos(a),y+r*0.28*Math.sin(a)]);P.push([x+r*Math.cos(a1-0.08),y+r*0.85*Math.sin(a1-0.08)],[x+r*Math.cos(a1+0.08),y+r*0.85*Math.sin(a1+0.08)]);}
    LY(s,sol,P,0);if(big)for(var i2=0;i2<n;i2+=2){var a3=(i2+0.5)*TAU/n;s.push([[x+r*0.36*Math.cos(a3),y+r*0.3*Math.sin(a3)],[x+r*0.8*Math.cos(a3),y+r*0.68*Math.sin(a3)]]);}var stem=curve([[x,y+r*0.3],[x+RR(R,-6,6),y+(196-y)*0.5],[x+RR(R,-4,4),196]],6);s.push(stem);
    if(big){var lp=stem[Math.floor(stem.length*0.6)];leafL(s,sol,lp,[lp[0]+sgn(R)*22,lp[1]-10],5,1.6);}}
  var big=[[RR(R,60,90),RR(R,70,86),RR(R,26,30)],[RR(R,150,170),RR(R,56,70),RR(R,30,34)],[RR(R,220,250),RR(R,84,100),RR(R,24,28)]];
  big.forEach(function(d){daisy(d[0],d[1],d[2],true);});
  for(var k=0;k<RI(R,5,6);k++){daisy(RR(R,10,290),RR(R,gy+6,gy+30),RR(R,7,10),false);}
  // grass blades in a few long zigzag strokes, buttercups, hedge and oak beyond
  var gr=[];for(var row=0;row<3;row++){var y=gy+24+row*24,p=[[4,y]];for(var x=4;x<296;x+=RR(R,6,8)){var hh=RR(R,8,18);p.push([x+1,y-hh],[x+2.5,y]);}gr.push(p);}behind(s,gr,sol);
  bg.push([[4,gy],[296,gy]]);var hd=[];for(var x2=4;x2<296;x2+=14)A(hd,arc(x2+7,gy,7,9,PI,TAU));bg.push(hd);A(bg,hatch([[4,gy]].concat(hd).concat([[296,gy]]),2.2,60));
  treeR(bg,R,RR(R,40,260),gy-6,RR(R,22,28),2.4);hills(bg,R,gy-8,RR(R,14,22),5);
  behind(s,bg,sol);return sky(s,R,gy-9,sol);});

S('Rowan with berries',['Mountain Ash','Clusters for the Thrushes','Scarlet in September','Feather Leaves','Hedge-Row Rowan'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),gy=RR(R,174,180);
  // a close branch: pinnate leaves and heavy berry clusters, a thrush perched
  var br=curve([[cx-f*150,40],[cx-f*60,64],[cx+f*20,72],[cx+f*120,96],[cx+f*150,92]],8),B=tube(br,function(u){return 3.6-u*2;});LY(s,sol,B.P,1.2,90);
  var th=br[Math.floor(br.length*0.35)];perched(s,th[0]-f*4,th[1]-2,RR(R,7,8),-f);
  for(var c=0;c<3;c++){var p=br[Math.floor(br.length*(0.5+c*0.15))],stalks=[],cl=[p[0]+RR(R,-6,6),p[1]+RR(R,22,30)];s.push([p,cl]);
    for(var k=0;k<RI(R,8,10);k++){var a=R()*TAU,r=RR(R,0,14),q=[cl[0]+r*Math.cos(a),cl[1]+r*0.7*Math.sin(a)+6];s.push([cl,q]);s.push(spiral(q[0],q[1],0.8,4.2,1.6,R()*6));}}
  for(var l=0;l<5;l++){var p2=br[Math.floor(br.length*(0.15+l*0.18))],d=l%2?-1:1,tip=[p2[0]+f*RR(R,20,34),p2[1]+d*RR(R,30,46)],rach=curve([p2,lerp(p2,tip,0.5),tip],6);s.push(rach);
    for(var j=1;j<7;j++){var q2=lerp(p2,tip,j/7);[-1,1].forEach(function(e){var L=lens(q2,[q2[0]+e*10,q2[1]-d*4+e*2],2.8);LY(s,sol,L,1,30);});}LY(s,sol,lens(tip,[tip[0]+f*6,tip[1]+d*6],2.4),0);}
  // the rowan's trunk far off on the hillside, a stone wall, field, mountains
  var W=[];wall(W,R,4,296,gy,RR(R,10,14),8);A(bg,W);gnd(bg,R,gy);peaks(bg,R,gy-14,RR(R,40,60),RI(R,3,4),2.6);
  return fin(s,R,bg,sol,gy-15);});

// ---- batch 29 Daily Super Sketch: a view from above (type 3) ----
MASTER={name:'Farmers\' market from above',titles:['Saturday from the Rooftop','Awnings in Rows','Aisle of Shoppers','Market Day, Overhead','Stripes, Crates and Hats'],build:function(R){
  var s=[],sol=[],bg=[];
  // shoppers in the aisle: head, shoulders, arms with baskets; a few umbrellas
  function person(x,y,a,bag){var s0=s.length,o0=sol.length;var P=rotateAbout(EP(x,y,7,4.2),x,y,a);var hd=EP(x,y,2.8,2.8);LY(s,sol,hd,0.9,0);LY(s,sol,P,0);
    clipIn(s,[rotateAbout(zz(x-8,x+8,y-5,y+5,1.8),x,y,a)],P,[hd]);if(bag){var b=rotateAbout(RP(x+5,y+3,x+11,y+8),x,y,a);LY(s,sol,b,0);s.push(rotateAbout(zz(x+5,x+11,y+3,y+8,1.5),x,y,a));}
    for(var i2=s0;i2<s.length;i2++)s[i2]=scaleAbout(s[i2],x,y,1.35);for(var j2=o0;j2<sol.length;j2++)sol[j2]=scaleAbout(sol[j2],x,y,1.35);}
  function umb(x,y,r){var U=EP(x,y,r,r);s.push(circle(x,y,1.2));for(var k=0;k<8;k++){var a=k*TAU/8;s.push([[x,y],[x+r*Math.cos(a),y+r*Math.sin(a)]]);}for(var k2=0;k2<8;k2+=2){var a0=k2*TAU/8,a1=a0+TAU/8;H(s,[[x,y],[x+r*Math.cos(a0),y+r*Math.sin(a0)],[x+r*Math.cos(a1),y+r*Math.sin(a1)]],1.4,a0*180/PI+90);}LY(s,sol,U,0);}
  var ay0=RR(R,78,84),ay1=RR(R,114,120);
  var np=RI(R,10,12);for(var i=0;i<np;i++){var x=10+i*(280/np)+RR(R,-6,6),y=RR(R,ay0+8,ay1-8);if(R()<0.22)umb(x,y,RR(R,9,11));else person(x,y,RR(R,-1.2,1.2)+(R()<0.5?PI/2:0),R()<0.4);}
  // a dog on a lead beside one shopper, a pram from above
  var dx=RR(R,60,240),dyy=(ay0+ay1)/2;var dog=blob([[dx,dyy-2],[dx+10,dyy-3],[dx+14,dyy],[dx+10,dyy+3],[dx,dyy+2]],3);LY(s,sol,dog,1,0);s.push(curve([[dx+14,dyy],[dx+20,dyy-6],[dx+26,dyy-4]],4));
  // stalls: two rows of awnings, striped, each with produce crates poking out toward the aisle
  function stall(x0,y0,w,h,front,kind){var aw=RP(x0,y0,x0+w,y0+h);var crates=[],cy=front>0?y0+h:y0-10;
    for(var c=0;c<RI(R,2,3);c++){var cx0=x0+4+c*(w-8)/3,cw=(w-8)/3-3,C=RP(cx0,cy,cx0+cw,cy+10);crates.push(C);}
    crates.forEach(function(C,ci){var k=(kind+ci)%3;s.push(poly(C));if(k===0)clipIn(s,[scallopRows(C[0][0],C[1][0],C[0][1]+3,C[2][1],4,2.6)],C,[]);
      else if(k===1){for(var q=0;q<3;q++)s.push(spiral(C[0][0]+4+q*((C[1][0]-C[0][0]-8)/2),C[0][1]+5,0.4,2.6,1.4,q));}else{s.push(zz(C[0][0],C[1][0],C[0][1],C[2][1],2.2));}sol.push(C);});
    LY(s,sol,aw,0);var sw=RR(R,5,6.5),st=[[x0,y0]],j=0,top=true;for(var x=x0;x<x0+w-0.1;x+=sw,j++){var xe=Math.min(x0+w,x+sw);
      if(j%2===0){for(var xx=x;xx<=xe+0.01;xx+=1.7){top=!top;st.push([Math.min(xx,xe),top?y0:y0+h]);}}else{st.push([xe,top?y0:y0+h]);}}
    s.push(st);
    var sc=[];for(var x3=x0;x3<x0+w;x3+=sw)A(sc,arc(x3+sw/2,front>0?y0+h:y0,sw/2,2.4,front>0?0:PI,front>0?PI:TAU));s.push(sc);
    s.push([[x0,y0+h/2],[x0+w,y0+h/2]]);}
  var n=RI(R,4,5),w=(288-(n-1)*8)/n;
  for(var t=0;t<n;t++){var x0=6+t*(w+8),h1=RR(R,34,40);stall(x0,ay0-12-h1,w,h1,1,t);stall(x0+RR(R,-3,3),ay1+12,w,RR(R,34,40),-1,t+1);}
  // trees from above at the ends of the rows, bicycles in a rack, a van behind the top row
  [[RR(R,14,30),RR(R,10,20)],[RR(R,270,286),RR(R,178,190)]].forEach(function(p){var cr=scallop(p[0],p[1],RR(R,16,20),RR(R,16,20),10,0.14);LY(s,sol,cr.slice(0,-1),0);s.push(spiral(p[0],p[1],2,13,3.2,R()*6));});
  var bx=RR(R,110,170),by=RR(R,180,186);for(var b=0;b<3;b++){var x=bx+b*12;s.push([[x,by-12],[x,by+8]]);s.push([[x-3,by-2],[x+3,by-2]]);}s.push([[bx-6,by],[bx+42,by]]);
  // paving: big square slabs as the backdrop, a drain grate, kerb lines
  var pv=[],g=RR(R,14,16);pv.push(rows(4,296,6,194,g));pv.push(zz(4,296,4,196,g));A(bg,pv);
  behind(s,bg,sol);
  return s;}};


return {number:29,startedOn:"2026-12-09",notes:NOTES29,master:MASTER||undefined,subjects:SUBJ};
})();
