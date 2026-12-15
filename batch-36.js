// Endless Etch — batch 36. 48 subjects for 2026-12-16 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

// ---- batch 36 chunk A: places and machines ----
S('Smock mill on a rise',['Eight Sides, Four Sails','Weatherboard and Wind','Turning to the West','Miller’s Stage','Grinding at Dusk'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,6,22),gy=RR(R,170,176),hb=gy-RR(R,16,20),top=RR(R,72,78),wb=RR(R,30,33),wt=RR(R,16,18),hub=[cx-f*0,top-8];
  LY(s,sol,EP(hub[0],hub[1],4,4),0);var a0=R()*PI/2,L=RR(R,70,78);
  for(var k=0;k<4;k++){var a=a0+k*PI/2;millSail(s,sol,hub,a,L*0.22,L,RR(R,12,14));LS(s,sol,[hub,[hub[0]+Math.cos(a)*L,hub[1]+Math.sin(a)*L]]);}
  var cap=[[cx-wt-5,top]].concat(arc(cx,top,wt+5,15,PI,TAU).slice(1));LY(s,sol,cap,1.5,90);
  var fx=cx-f*(wt+9);LY(s,sol,EP(fx,top-14,7,7),0);var fs=[];for(var i=0;i<6;i++){var b=i*PI/3;fs.push([fx,top-14],[fx+7*Math.cos(b),top-14+7*Math.sin(b)]);}LS(s,sol,fs);LS(s,sol,[[cx,top-6],[fx,top-14]]);
  var sy=top+(hb-top)*RR(R,0.5,0.58),sw=wt+(wb-wt)*(sy-top)/(hb-top);var st=RP(cx-sw-12,sy-2,cx+sw+12,sy+2);LY(s,sol,st,0);LS(s,sol,[[cx-sw-12,sy-2],[cx-sw-12,sy-10],[cx+sw+12,sy-10],[cx+sw+12,sy-2]]);LS(s,sol,zz(cx-sw-12,cx+sw+12,sy-10,sy-2,4));
  LS(s,sol,[[cx-sw-12,sy+2],[cx-sw+2,sy+12]]);LS(s,sol,[[cx+sw+12,sy+2],[cx+sw-2,sy+12]]);
  LY(s,sol,RP(cx-4,sy-24,cx+4,sy-12),0);LY(s,sol,RP(cx-5,hb-16,cx+5,hb),1.2,90);LY(s,sol,RP(cx+f*12-3,top+16,cx+f*12+3,top+24),0);
  var T=[[cx-wb,hb],[cx-wt,top],[cx+wt,top],[cx+wb,hb]];var det=[rows(cx-wb,cx+wb,top+3,hb,3)];det.push([[cx-wb*0.42,hb],[cx-wt*0.42,top]]);det.push([[cx+wb*0.42,hb],[cx+wt*0.42,top]]);
  clipIn(s,det,T);clipIn(s,[zz(cx+f*wb*0.42,cx+f*wb,top,hb,1.8)],T);LY(s,sol,T,0);
  var base=RP(cx-wb-4,hb,cx+wb+4,gy);clipIn(s,[brickS(cx-wb-4,hb,cx+wb+4,gy,8,4)],base);LY(s,sol,base,0);
  var bg=[];gnd(bg,R,gy);var hp=[];for(var x=4;x<=296;x+=6)hp.push([x,gy-6-14*Math.exp(-Math.pow((x-cx)/90,2))]);bg.push(hp);bg.push(tufts(4,296,gy,3,R));hills(bg,R,gy-18,RR(R,10,18),0);
  for(var j=0,n=RI(R,2,3);j<n;j++){var tx=cx+(j%2?-1:1)*RR(R,85,125);if(tx>16&&tx<284)treeR(bg,R,tx,interpY(hp,tx)+2,RR(R,8,11),2.2);}
  return fin2(s,R,bg,sol,gy-24);});

S('Victorian pumping station',['Steam for the Mains','Cathedral of Sewage','Chimney Over the Marsh','Beam Engines Within','Water Works, 1868'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,176),cx=150-f*RR(R,14,26),hx=cx+f*RR(R,92,100),w=RR(R,74,80),eh=RR(R,70,76),ey=gy-eh;
  var ch=[[hx-9,gy],[hx-6,RR(R,20,26)],[hx+6,RR(R,20,26)],[hx+9,gy]];var cy0=ch[1][1];LY(s,sol,RP(hx-9,cy0-5,hx+9,cy0+3),1.2,0);
  clipIn(s,[brickS(hx-10,cy0,hx+10,gy,6,3.4)],ch);clipIn(s,[zz(hx+f*2,hx+f*8,cy0,gy,1.6)],ch);LY(s,sol,ch,0);LY(s,sol,RP(hx-12,gy-26,hx+12,gy),1.4,0);
  var roof=[[cx-w-6,ey],[cx-w+16,ey-26],[cx+w-16,ey-26],[cx+w+6,ey]];var cr=[[cx-w+16,ey-26]];for(var x=cx-w+16;x<cx+w-16;x+=6)cr.push([x,ey-26],[x+1.5,ey-31],[x+3,ey-26]);cr.push([cx+w-16,ey-26]);LS(s,sol,cr);
  var dm=[cx,ey-26];LY(s,sol,[[dm[0]-10,dm[1]],[dm[0]-10,dm[1]-12]].concat(arc(dm[0],dm[1]-12,10,8,PI,TAU).slice(1)).concat([[dm[0]+10,dm[1]]]),0);LS(s,sol,[[dm[0],dm[1]-20],[dm[0],dm[1]-28]]);
  LY(s,sol,roof,0);clipIn(s,[scallopRows(cx-w-10,cx+w+10,ey-24,ey,5,3)],roof);
  var nwin=RI(R,4,5),sp=2*w/nwin;for(var i=0;i<nwin;i++){var wx=cx-w+sp*(i+0.5),A1=archP(wx,ey+eh-12,sp*0.22,eh*0.5);LY(s,sol,A1,0);clipIn(s,[rows(wx-sp*0.3,wx+sp*0.3,ey+12,gy-12,4)],A1);s.push([[wx,ey+eh*0.18],[wx,gy-12]]);}
  var dr=archP(cx,gy,9,18);LY(s,sol,dr,1.2,90);
  var Bd=RP(cx-w,ey,cx+w,gy);clipIn(s,[brickS(cx-w,ey,cx+w,gy,12,6)],Bd);LY(s,sol,Bd,0);LY(s,sol,RP(cx-w-4,ey-4,cx+w+4,ey+2),0);
  var bg=[];gnd(bg,R,gy);bg.push([[4,gy+10],[296,gy+10]]);bg.push(waterS(R,4,296,gy+14,194,5,1));for(var j=0;j<RI(R,2,3);j++){var tx=pick(R,[RR(R,10,30),RR(R,270,290)]);bg.push(poplarS(tx,gy,RR(R,40,60),7));}
  return fin2(s,R,bg,sol,gy-2);});
function poplarS(x,b,h,w){return blob([[x,b-h],[x+w,b-h*0.5],[x+w*0.6,b],[x-w*0.6,b],[x-w,b-h*0.5]],5);}

S('Maypole on a village green',['First of May','Ribbons Plaited Halfway','Crowned with Flowers','Round the Pole','Green at Noon'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-12,12),gy=RR(R,172,178),top=RR(R,16,22),cr=top+RR(R,10,14);
  var crown=EP(cx,cr,18,4.5);LY(s,sol,crown,0);var gar=[];for(var i=0;i<=24;i++){var a=i/24*TAU;gar.push([cx+18*Math.cos(a),cr+4.5*Math.sin(a)+(i%2?3:0)]);}LS(s,sol,gar);
  LY(s,sol,EP(cx,top,4,4),1,0);
  var nr=RI(R,10,13),ends=[];for(var j=0;j<nr;j++){var t=(j+0.5)/nr,ex=cx+(t-0.5)*RR(R,230,260),ey=gy-RR(R,0,6)+Math.abs(t-0.5)*4;ends.push([ex,ey]);}
  ends.forEach(function(e,j){var a=j/nr*TAU,st=[cx+18*Math.cos(a)*0.95,cr+2],mid=[(st[0]+e[0])/2+RR(R,-6,6),(st[1]+e[1])/2+RR(R,6,16)];var c=curve([st,mid,e],8);LS(s,sol,c);LS(s,sol,[[e[0]-2,e[1]],[e[0]+2,e[1]],[e[0],e[1]-3],[e[0]-2,e[1]]]);});
  var pole=RP(cx-2.6,top,cx+2.6,gy);var py=cr+RR(R,28,40),bands=[],d=1;for(var y=py;y<py+RR(R,40,60);y+=5){bands.push([cx-2.6,y],[cx+2.6,y-3],[cx+2.6,y+2],[cx-2.6,y+5]);}LS(s,sol,bands);LY(s,sol,pole,0);
  LY(s,sol,EP(cx,gy,12,3),0);
  var bg=[];gnd(bg,R,gy,RR(R,3.4,4),0);bg.push(tufts(4,296,gy,4,R));var hy=gy-RR(R,26,34);bg.push([[4,hy],[296,hy]]);hills(bg,R,hy-4,RR(R,20,30),3.2);
  var cx2=pick(R,[RR(R,30,70),RR(R,230,270)]);var sp=[[cx2-10,hy],[cx2-10,hy-40],[cx2,hy-70],[cx2+10,hy-40],[cx2+10,hy]];bg.push(sp);H(bg,sp,2.2,90);
  for(var x=8+R()*10;x<292;x+=RR(R,30,40)){if(Math.abs(x-cx2)<22)continue;var sz=RR(R,10,14);treeR(bg,R,x,hy,sz,2);}
  bg.push(flagLine([4,hy-RR(R,40,50)],[cx-24,cr+30],18,8,4));bg.push(flagLine([cx+24,cr+30],[296,hy-RR(R,40,50)],18,8,4));
  return fin2(s,R,bg,sol,hy-1);});

S('Stooks in a stubble field',['Stood to Dry','Harvest Home','Six Sheaves a Stook','Rows to the Hedge','Late August Gold'],function(R){
  var s=[],sol=[],hz=RR(R,78,86),vx=RR(R,110,190),nrow=3;
  for(var r=0;r<nrow;r++){var t=Math.pow((r+1)/nrow,1.6),b=hz+8+(184-hz)*t,sc=0.25+t*0.95,n=Math.round(6-r*1.2+2*(1-t)),gap=290/n;
    for(var i=0;i<n;i++){var x=4+gap*(i+0.5)+RR(R,-4,4);if(x<14||x>286)continue;stook(s,sol,x,b,14*sc,26*sc*RR(R,0.9,1.1),R);}}
  var bg=[];bg.push([[4,hz],[296,hz]]);for(var y=hz+5,d=1;y<196;y+=4+(y-hz)*0.09,d=-d){var c=comb(4,296,y,1+(y-hz)*0.03,4+(y-hz)*0.05);if(d<0)c.reverse();bg.push(c);}
  var hg=[];for(var x=4;x<=296;x+=4)hg.push([x,hz-3-2*Math.abs(Math.sin(x*0.3))]);bg.push(hg);
  for(var j=0;j<RI(R,2,4);j++)treeR(bg,R,RR(R,20,280),hz-2,RR(R,9,14),2.4);hills(bg,R,hz-6,RR(R,10,16),0);
  return fin2(s,R,bg,sol,hz-2);});

S('Cattle grid on a moor road',['Ewes Stay This Side','Rattle Over the Bars','Open Moor Ahead','Single Track, Passing Places','Heather to the Skyline'],function(R){
  var s=[],sol=[],vx=RR(R,120,180),hz=RR(R,82,90),cy=RR(R,150,158),wN=118,wF=3;
  function RX(y,k){var t=(y-hz)/(196-hz);return vx+k*(wF+(wN-wF)*t);}
  var g0=cy,g1=cy+RR(R,22,26),grid=[RX(g0,-1)-6,RX(g0,1)+6];var G=[[RX(g0,-1)-4,g0],[RX(g0,1)+4,g0],[RX(g1,1)+4,g1],[RX(g1,-1)-4,g1]];
  var bars=[],d=1;for(var y=g0+2;y<g1;y+=2.4){if(d>0)bars.push([RX(y,-1)-4,y],[RX(y,1)+4,y]);else bars.push([RX(y,1)+4,y],[RX(y,-1)-4,y]);d=-d;}
  var side=[-1,1];side.forEach(function(k){var px=RX(g0,k)+k*10;var post=RP(px-5,g0-34,px+5,g1-6);LY(s,sol,post,1.6,90);LY(s,sol,EP(px,g0-34,5,2),0);
    var wl=wall(s,R,k<0?4:px+5,k<0?px-5:296,g1-4,RR(R,16,20),8);sol.push(wl.slice(0,-1));});
  var sx=RX(g0-16,1)+RR(R,30,40);LY(s,sol,RP(sx-10,g0-52,sx+10,g0-38),0);s.push(rows(sx-7,sx+7,g0-49,g0-41,3));LY(s,sol,RP(sx-1,g0-38,sx+1,g0-10),0);
  clipIn(s,[bars],G);LY(s,sol,G,0);
  var bg=[];var Lr=[],Rr=[];for(var y=hz;y<=196;y+=4){Lr.push([RX(y,-1),y]);Rr.push([RX(y,1),y]);}bg.push(Lr);bg.push(Rr);
  for(var y2=hz+3,d2=1;y2<196;y2+=2+(y2-hz)*0.07,d2=-d2){if(d2>0)bg.push([[RX(y2,-1),y2],[RX(y2,-1)-(y2-hz)*0.2-30,y2+0.01]]);}
  var road=[],d3=1;for(var y3=hz+3;y3<196;y3+=1.5+(y3-hz)*0.06,d3=-d3){if(y3>g0-3&&y3<g1+3)continue;if(d3>0)road.push([RX(y3,-1),y3],[RX(y3,1),y3]);else road.push([RX(y3,1),y3],[RX(y3,-1),y3]);}bg.push(road);
  var moor=[[4,hz]];for(var x=4;x<=296;x+=4)moor.push([x,hz-8-10*Math.sin(x/70+R())-6*Math.sin(x/23)]);bg.push(moor);
  var hp=moor.concat([[296,196],[4,196]]),field=[];for(var y4=hz-20,d4=1;y4<196;y4+=RR(R,3.5,4.5),d4=-d4){var w=wave(4,296,y4,1.4,RR(R,6,10),R()*6);if(d4<0)w.reverse();field.push(w);}
  var roadP=[[RX(hz,-1),hz],[RX(hz,1),hz],[RX(196,1),196],[RX(196,-1),196]];clipIn(bg,field,hp.slice(0,-2).concat([[296,196],[4,196]]),[roadP]);
  return fin2(s,R,bg,sol,hz-24);});

S('Milestone by a lane',['Three Miles to Market','Cut in 1790','Moss in the Numerals','The Old Coach Road','Halfway Stone'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,30,50),b=RR(R,176,182),w=RR(R,30,34),h=RR(R,78,86),tp=b-h;
  var P=[[cx-w,b],[cx-w,tp+w*0.6]].concat(arc(cx,tp+w*0.6,w,w*0.6,PI,TAU).slice(1)).concat([[cx+w,b]]);
  var face=[];for(var i=0;i<3;i++){var y=tp+28+i*15,lw=w*RR(R,0.45,0.7);face.push([[cx-lw,y],[cx-lw*0.3,y],[cx-lw*0.3,y-7],[cx-lw*0.3,y],[cx+lw*0.2,y],[cx+lw*0.2,y-7],[cx+lw*0.6,y-7],[cx+lw*0.6,y],[cx+lw,y]]);}
  face.push(arc(cx,tp+16,9,6,PI,TAU));face.push([[cx-w+5,tp+w*0.6],[cx-w+5,b-8],[cx+w-5,b-8],[cx+w-5,tp+w*0.6]]);
  clipIn(s,face,P);clipIn(s,[zz(cx+f*w*0.55,cx+f*w,tp,b,1.7)],P);var moss=[];for(var x=cx-w;x<cx+w;x+=3)moss.push([x,b-RR(R,4,10)],[x+1.5,b]);clipIn(s,[moss],P);LY(s,sol,P,0);
  LS(s,sol,tufts(cx-w-14,cx+w+14,b,RR(R,8,12),R));
  var gy=RR(R,128,136),vx=cx-f*RR(R,120,150),bg=[];
  var lane=[[vx-3,gy],[vx+3,gy]],Le=[[vx-3,gy],[vx-f*0-120,196]],Re=[[vx+3,gy],[vx+120,196]];bg.push(Le[0],Le[1]);bg.push([Re[0],Re[1]]);bg.push([Le[0],Le[1]]);
  var ln=[],d=1;for(var y=gy+4;y<196;y+=3+(y-gy)*0.1){var t=(y-gy)/(196-gy),xl=vx-3-117*t,xr=vx+3+117*t;if(d>0)ln.push([xl,y],[xr,y]);else ln.push([xr,y],[xl,y]);d=-d;}bg.push(ln);
  var hedgeL=[];for(var x2=4;x2<=296;x2+=3)hedgeL.push([x2,gy-RR(R,14,22)]);bg.push(hedgeL);clipIn(bg,[rows(4,296,gy-22,gy,2.4)],[[4,gy]].concat(hedgeL).concat([[296,gy]]),[[[vx-10,gy-30],[vx+10,gy-30],[vx+10,gy],[vx-10,gy]]]);
  var gl=[];for(var y2=gy+4,d2=1;y2<196;y2+=RR(R,4,5),d2=-d2){var w2=wave(4,296,y2,1,RR(R,8,14),R()*6);if(d2<0)w2.reverse();gl.push(w2);}clipIn(bg,gl,RP(4,gy,296,196),[[[vx-3,gy],[vx+3,gy],[vx+120,196],[vx-120,196]]]);
  bg.push([[4,gy],[296,gy]]);treeR(bg,R,vx+f*RR(R,30,60),gy-16,RR(R,12,16),2.4);
  return fin2(s,R,bg,sol,gy-24);});

S('Stone horse trough',['Water for the Carters','Erected by Subscription','Granite, Brim Full','Old Market Corner','Drink and Move On'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,14),b=RR(R,172,178),w=RR(R,92,100),h=RR(R,34,40),d=RR(R,12,15);
  var top=b-h,frontP=RP(cx-w,top,cx+w,b),topP=[[cx-w,top],[cx-w+d,top-d*0.6],[cx+w+d,top-d*0.6],[cx+w,top]];
  var inner=[[cx-w+5,top-1],[cx-w+d+3,top-d*0.6+2],[cx+w+d-5,top-d*0.6+2],[cx+w-3,top-1]];clipIn(s,[waterS(R,cx-w,cx+w+d,top-d*0.6+3,top,1.8,0.5)],inner);LY(s,sol,inner,0);
  var px=cx+f*(w-14),pump=[[px-5,top-d*0.3],[px-5,top-60],[px+5,top-60],[px+5,top-d*0.3]];var sp=[[px,top-48],[px-f*16,top-46],[px-f*16,top-42],[px,top-42]];LY(s,sol,sp,0);LY(s,sol,EP(px,top-64,7,5),1.2,0);
  var hd=[[px+f*5,top-52],[px+f*20,top-62],[px+f*22,top-60],[px+f*7,top-48]];LY(s,sol,hd,0);LY(s,sol,pump,1.4,90);LS(s,sol,wave(px-f*16,px-f*16+0.1,top-41,0,1,0).concat([[px-f*16,top-d*0.5]]));
  LY(s,sol,topP,0);var pan=[[cx-w*0.5,top+8],[cx+w*0.5,top+8],[cx+w*0.5,top+22],[cx-w*0.5,top+22]];LY(s,sol,pan,0);s.push([[cx-w*0.42,top+13],[cx+w*0.3,top+13]]);s.push([[cx-w*0.42,top+18],[cx+w*0.1,top+18]]);
  clipIn(s,[hatch(frontP,RR(R,3,3.6),RR(R,60,75))],frontP,[pan]);LY(s,sol,frontP,0);
  var end=[[cx+w,top],[cx+w+d,top-d*0.6],[cx+w+d,b-d*0.6],[cx+w,b]];LY(s,sol,end,1.4,90);
  var wx=cx-f*RR(R,40,70);LY(s,sol,RP(wx-24,RR(R,30,40),wx+24,top-24),0);win(s,wx-20,top-RR(R,86,96),40,58,2);sol.push(RP(wx-20,top-96,wx+20,top-28));LY(s,sol,RP(wx-26,top-30,wx+26,top-24),0);
  var bg=[];cobbles(bg,R,b,[]);A(bg,[brickS(4,4,296,b-2,14,7)]);return behind(s,bg,sol);});

S('Drinking fountain in a park',['Cup on a Chain','Temperance, 1879','Cast Iron and Lions','Park Gate Refreshment','Press the Button'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,20),b=RR(R,176,182);
  var ys=[b-150,b-140,b-132,b-120,b-104,b-98,b-90,b-70,b-60,b-56,b-46,b-14,b-8,b],ws=[3,10,14,14,6,5,22,26,18,8,7,12,22,22];
  var lan=EP(cx,b-160,6,8);LY(s,sol,lan,1,90);LS(s,sol,[[cx,b-168],[cx,b-174]]);
  var bowl=[[cx-30,b-76],[cx+30,b-76],[cx+22,b-62],[cx-22,b-62]];LY(s,sol,bowl,1.4,0);LY(s,sol,EP(cx,b-76,30,4),0);
  var ch=[];for(var i=0;i<10;i++)ch.push([cx+f*(18+i*0.6),b-74+i*3],[cx+f*(19.5+i*0.6),b-72.5+i*3]);LS(s,sol,ch);LY(s,sol,EP(cx+f*24,b-44,4,5),1,0);
  var col=lathe(cx,ys.slice(0,7),ws.slice(0,7));LY(s,sol,col,0);clipIn(s,[zz(cx+f*2,cx+f*14,b-150,b-90,1.6)],col);
  var hd=EP(cx,b-112,7,7);LY(s,sol,hd,0);s.push(arc(cx,b-110,4,3,0,PI));s.push([[cx-3,b-115],[cx-2,b-114]]);s.push([[cx+3,b-115],[cx+2,b-114]]);
  var ped=lathe(cx,ys.slice(7),ws.slice(7));clipIn(s,[zz(cx+f*3,cx+f*20,b-60,b,1.7)],ped);LY(s,sol,ped,0);
  LY(s,sol,RP(cx-30,b-6,cx+30,b),0);
  var bg=[];var gy=b-RR(R,40,50);bg.push([[4,gy],[296,gy]]);var path=[[cx-36,b],[cx-8,gy],[cx+8,gy],[cx+36,b]];bg.push(path);
  var gl=[];for(var y=gy+5,d=1;y<196;y+=RR(R,5,6),d=-d){var w=wave(4,296,y,1,RR(R,14,22),R()*6);if(d<0)w.reverse();gl.push(w);}clipIn(bg,gl,RP(4,gy,296,196),[[[cx-40,196],[cx-8,gy],[cx+8,gy],[cx+40,196]]]);
  var rl=[[4,gy-14],[296,gy-14]];bg.push(rl);bg.push([[4,gy-3],[296,gy-3]]);var sp=[[4,gy-3]];for(var x=4;x<296;x+=5)sp.push([x,gy-3],[x,gy-17],[x+1,gy-19],[x+2,gy-17],[x+2,gy-3]);bg.push(sp);
  for(var j=0;j<RI(R,3,4);j++)treeR(bg,R,RR(R,16,284),gy-14,RR(R,14,20),2.4);
  return fin2(s,R,bg,sol,gy-14);});

S('Salt pans by the sea',['White Harvest','Raked at Low Sun','Brine to Crystal','Heaps Along the Bund','Sea Turned to Salt'],function(R){
  var s=[],sol=[],vx=RR(R,110,190),hz=RR(R,72,80);
  function gx(x0,y){var t=(y-hz)/(196-hz);return vx+(x0-vx)*t;}
  var cols=[-420,-260,-130,-20,90,210,350,520],rowsY=[hz+6,hz+12,hz+22,hz+38,hz+64,hz+104,196];
  var heaps=[];for(var r=1;r<rowsY.length-1;r++){var y=rowsY[r],t=(y-hz)/(196-hz);for(var c=0;c<cols.length;c++){if(R()<0.45)continue;var x=gx(cols[c],y)+RR(R,10,30)*t;if(x<10||x>290)continue;heaps.push([x,y,t]);}}
  heaps.sort(function(a,b){return b[1]-a[1];});heaps.forEach(function(q){var w=6+q[2]*26,h=4+q[2]*20,P=[[q[0]-w,q[1]],[q[0]-w*0.2,q[1]-h],[q[0]+w*0.25,q[1]-h*0.95],[q[0]+w,q[1]]];LY(s,sol,P,0);clipIn(s,[zz(q[0],q[0]+w,q[1]-h,q[1],1.4+q[2])],P);});
  var rk=[RR(R,40,90),RR(R,150,170)];LS(s,sol,[[rk[0],rk[1]],[rk[0]+50,rk[1]-60]]);LY(s,sol,RP(rk[0]-14,rk[1],rk[0]+14,rk[1]+4),0);LS(s,sol,comb(rk[0]-13,rk[0]+13,rk[1]+9,5,3));
  var bg=[];bg.push([[4,hz],[296,hz]]);bg.push(waterS(R,4,296,hz-22,hz-4,4.5,0.8));bg.push([[4,hz-24],[296,hz-24]]);
  rowsY.forEach(function(y){bg.push([[4,y],[296,y]]);bg.push([[4,y+1.5],[296,y+1.5]]);});cols.forEach(function(c){bg.push([[vx+(c-vx)*0.05,hz+1],[gx(c,196),196]]);});
  for(var r2=0;r2<rowsY.length-1;r2++){var ya=rowsY[r2]+2,yb=rowsY[r2+1];for(var y2=ya+(yb-ya)*0.35;y2<yb-1;y2+=Math.max(2,(yb-ya)*0.3))bg.push([[4,y2],[296,y2]]);}
  return fin2(s,R,bg,sol,hz-25);});

S('Pithead winding gear',['Shift Change at Six','Two Wheels Turning','Cage at the Bottom','Headframe Against the Sky','Coal Town Skyline'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-36,-20),gy=RR(R,176,180),top=RR(R,34,40),wr=RR(R,17,19);
  var w1=[cx-wr-3,top],w2=[cx+wr+3,top];[w1,w2].forEach(function(c){var P=EP(c[0],c[1],wr,wr);LY(s,sol,EP(c[0],c[1],3,3),0);var sp=[];for(var i=0;i<8;i++){var a=i*PI/4+R()*0.3;sp.push([c[0],c[1]],[c[0]+wr*0.85*Math.cos(a),c[1]+wr*0.85*Math.sin(a)]);}LS(s,sol,sp);s.push(circle(c[0],c[1],wr*0.86));LY(s,sol,P,0);});
  var ehx=cx+f*RR(R,82,92),eh=RR(R,50,56);
  LS(s,sol,[[w1[0],top-wr],[ehx-f*10,gy-eh+12]]);LS(s,sol,[[w2[0],top-wr],[ehx-f*6,gy-eh+16]]);
  LY(s,sol,RP(cx-wr*2-6,top+wr-2,cx+wr*2+6,top+wr+4),1.3,0);
  var legA=[cx-wr*2,top+wr+4],legB=[cx+wr*2,top+wr+4];girder(s,sol,legA,[cx-wr*2-14,gy],8,9);girder(s,sol,legB,[cx+wr*2+14,gy],8,9);
  girder(s,sol,[cx-wr*2-7,top+wr+44],[cx+wr*2+7,top+wr+44],6,8);var bk=[cx+f*(wr*2+4),top+wr+6];girder(s,sol,bk,[cx+f*(wr*2+60),gy],7,9);
  LS(s,sol,[[w1[0]+wr,top],[w1[0]+wr,gy-30]]);LS(s,sol,[[w2[0]-wr,top],[w2[0]-wr,gy-36]]);LY(s,sol,RP(cx-6,gy-36,cx+6,gy-18),1.2,0);
  var E=RP(ehx-34,gy-eh,ehx+34,gy);var ro=[[ehx-38,gy-eh],[ehx,gy-eh-18],[ehx+38,gy-eh]];LY(s,sol,ro,1.6,f*30);
  for(var i=0;i<3;i++){var wx=ehx-22+i*22;var A1=archP(wx,gy-10,5,18);LY(s,sol,A1,1.2,90);}clipIn(s,[brickS(ehx-34,gy-eh,ehx+34,gy,8,4)],E);LY(s,sol,E,0);
  var bg=[];gnd(bg,R,gy,RR(R,3.6,4.4),0);var hx=cx-f*RR(R,70,100),heap=[[hx-80,gy],[hx-20,gy-RR(R,50,60)],[hx+10,gy-RR(R,52,62)],[hx+70,gy]];bg.push(heap);H(bg,heap,2.4,f*-60);
  var rl=[];for(var x=4;x<296;x+=8)rl.push([[x,gy+6],[x+5,gy+6]]);
  return fin2(s,R,bg,sol,gy-1);});

S('Steam shovel in a quarry',['Bucket Full of Limestone','Dipper Arm Out','Coal-Fired Digger','Cutting the Third Bench','Quarry Floor, 1912'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150-f*RR(R,30,44),gy=RR(R,168,174),bw=RR(R,46,52),bh=RR(R,32,36),by=gy-24;
  var bm0=[cx+f*bw*0.7,by-bh*0.3],bm1=[cx+f*(bw+64),by-bh-RR(R,44,54)];var dp=[bm1[0]-f*RR(R,6,16),bm1[1]+RR(R,48,58)];
  var bk=[[dp[0]-f*4,dp[1]-10],[dp[0]+f*16,dp[1]-12],[dp[0]+f*20,dp[1]+8],[dp[0]+f*12,dp[1]+14],[dp[0]-f*4,dp[1]+8]];LY(s,sol,bk,1.2,90);LS(s,sol,comb(dp[0]-f*2,dp[0]+f*14,dp[1]+16,3,3));
  LS(s,sol,[bm1,[dp[0]+f*16,dp[1]-12]]);girder(s,sol,[cx+f*bw*0.2,by-bh*0.5],dp,6,7);girder(s,sol,bm0,bm1,9,10);LY(s,sol,EP(bm1[0],bm1[1],5,5),0);
  var ch=RP(cx-f*bw*0.5-4,by-bh-34,cx-f*bw*0.5+4,by-bh);LY(s,sol,RP(cx-f*bw*0.5-6,by-bh-38,cx-f*bw*0.5+6,by-bh-34),0);LY(s,sol,ch,1.2,90);
  var cab=RP(cx-bw,by-bh,cx+bw,by);var ro=[[cx-bw-4,by-bh],[cx-bw+4,by-bh-8],[cx+bw-4,by-bh-8],[cx+bw+4,by-bh]];LY(s,sol,ro,1.4,0);
  var boil=cyl([],cx-f*bw*0.5,by-4,10,bh-8);clipIn(s,boil,cab);LY(s,sol,RP(cx+f*bw*0.3-7,by-bh+8,cx+f*bw*0.3+7,by-bh+22),0);clipIn(s,[rows(cx-bw,cx+bw,by-bh+4,by-2,5)],cab,[RP(cx-f*bw*0.5-12,by-bh,cx-f*bw*0.5+12,by)]);LY(s,sol,cab,0);
  var tr=[[cx-bw-6,by+4]].concat(arc(cx-bw+4,gy-10,10,10,1.5*PI,0.5*PI).reverse()).concat(arc(cx+bw-4,gy-10,10,10,-0.5*PI,0.5*PI)).concat([[cx-bw+4,gy]]);LY(s,sol,RP(cx-bw*0.6,by,cx+bw*0.6,by+4),0);
  var tz=[];for(var x=cx-bw;x<cx+bw;x+=5)tz.push([x,by+4],[x+2.5,gy]);LS(s,sol,tz);for(var i=0;i<4;i++)LY(s,sol,EP(cx-bw+6+i*(2*bw-12)/3,gy-10,5,5),0);LY(s,sol,[[cx-bw-4,gy-20],[cx+bw+4,gy-20],[cx+bw+4,gy],[cx-bw-4,gy]],0);
  var bg=[];gnd(bg,R,gy,RR(R,4,5),0);var t1=gy-RR(R,40,48),t2=t1-RR(R,36,42),t3=t2-RR(R,30,36);
  [[t1,gy-4],[t2,t1-4],[t3,t2-4]].forEach(function(q,i){var x0=4+i*RR(R,0,20);bg.push([[x0,q[0]],[296,q[0]]]);bg.push([[x0,q[0]],[x0+6,q[1]]]);H(bg,[[x0,q[0]],[296,q[0]],[296,q[1]],[x0+6,q[1]]],RR(R,5.5,6.5),f*RR(R,60,80));});
  return fin2(s,R,bg,sol,t3);});

S('Bunting over a lane',['Fête on Saturday','Flags Across the Street','Coronation Leftovers','Windows Open, Flags Out','Village Day'],function(R){
  var s=[],sol=[],vx=RR(R,130,170),vy=RR(R,96,104);
  var L0=[4,180],L1=[4,24],F0=[vx-20,vy+10],F1=[vx-20,vy-30],R0=[296,180],R1=[296,24],G0=[vx+20,vy+10],G1=[vx+20,vy-30];
  var nb=RI(R,4,5),ts=[0.08,0.3,0.5,0.66,0.8].slice(0,nb);ts.forEach(function(t){var a=PW(L0,L1,F0,F1,t,RR(R,0.72,0.82)),b=PW(R0,R1,G0,G1,t+RR(R,-0.04,0.04),RR(R,0.72,0.82));var sz=8*(1-t*0.85);LS(s,sol,flagLine(a,b,22*(1-t*0.8),Math.round(10-t*5),sz));});
  function side(n0,n1,f0,f1,dir){var hs=[0,0.22,0.42,0.6,0.74,0.86,1];for(var i=0;i<hs.length-1;i++){var t0=hs[i],t1=hs[i+1],uT=RR(R,0.9,1);
      var P=[PW(n0,n1,f0,f1,t0,0),PW(n0,n1,f0,f1,t0,uT),PW(n0,n1,f0,f1,t1,uT),PW(n0,n1,f0,f1,t1,0)];
      var o=sol.slice(),det=[];[0.25,0.7].forEach(function(u){[0.3,0.62].forEach(function(v){var a=lerp(PW(n0,n1,f0,f1,t0+(t1-t0)*v,u-0.12),PW(n0,n1,f0,f1,t0+(t1-t0)*v,u-0.12),0),q=[PW(n0,n1,f0,f1,t0+(t1-t0)*(v-0.12),u-0.12),PW(n0,n1,f0,f1,t0+(t1-t0)*(v+0.12),u-0.12),PW(n0,n1,f0,f1,t0+(t1-t0)*(v+0.12),u+0.1),PW(n0,n1,f0,f1,t0+(t1-t0)*(v-0.12),u+0.1)];det.push(poly(q));H(det,q,1.6,45);});});
      det.push([PW(n0,n1,f0,f1,t0,0.5),PW(n0,n1,f0,f1,t1,0.5)]);behind(s,det,o);LY(s,sol,P,0);}}
  side(L0,L1,F0,F1,1);side(R0,R1,G0,G1,-1);
  var bg=[];bg.push([L0,F0]);bg.push([R0,G0]);bg.push([F0,G0]);var rd=[],d=1;for(var y=vy+14;y<196;y+=3+(y-vy)*0.08){var t=(y-vy-10)/(180-vy-10),xl=F0[0]+(L0[0]-F0[0])*t,xr=G0[0]+(R0[0]-G0[0])*t;if(d>0)rd.push([xl,y],[xr,y]);else rd.push([xr,y],[xl,y]);d=-d;}bg.push(rd);
  bg.push([[4,184],[296,184]]);H(bg,RP(4,184,296,196),2.4,0);
  return fin2(s,R,bg,sol,vy+10);});

// ---- batch 36 chunk B: things in the house and street ----
S('Cast-iron manhole cover',['Waterworks, 1931','Grid of Raised Squares','Round Lid, Square Setts','Lift Here','Under the Street'],function(R){
  var s=[],sol=[],cx=150+RR(R,-20,20),cy=100+RR(R,-6,6),r=RR(R,82,88),a0=R()*PI;
  var k1=[cx+Math.cos(a0)*r*0.55,cy+Math.sin(a0)*r*0.55],k2=[cx-Math.cos(a0)*r*0.55,cy-Math.sin(a0)*r*0.55];[k1,k2].forEach(function(k){var P=rot(RP(k[0]-7,k[1]-2.5,k[0]+7,k[1]+2.5),k[0],k[1],a0+PI/2);LY(s,sol,P,0.9,0);});
  var inner=EP(cx,cy,r*0.68,r*0.68);LY(s,sol,EP(cx,cy,r*0.14,r*0.14),0);s.push(circle(cx,cy,r*0.08));
  var g=RR(R,5,5.6),gr=[];for(var x=cx-r;x<cx+r;x+=g)for(var y=cy-r;y<cy+r;y+=g){}clipIn(s,[rows(cx-r,cx+r,cy-r,cy+r,g),serpV(cx-r,cx+r,cy-r,cy+r,g)],inner,sol.slice());
  LY(s,sol,inner,0);var band=[];for(var i=0;i<40;i++){var a=i/40*TAU,b=a+0.09;band.push([cx+Math.cos(a)*r*0.72,cy+Math.sin(a)*r*0.72],[cx+Math.cos(a)*r*0.84,cy+Math.sin(a)*r*0.84],[cx+Math.cos(b)*r*0.84,cy+Math.sin(b)*r*0.84],[cx+Math.cos(b)*r*0.72,cy+Math.sin(b)*r*0.72]);}LS(s,sol,band);
  LY(s,sol,EP(cx,cy,r*0.88,r*0.88),0);var outer=EP(cx,cy,r,r);LY(s,sol,outer,0);clipIn(s,[spiral(cx,cy,r*0.89,r*0.99,4)],outer);
  var lv=RI(R,2,3);for(var j=0;j<lv;j++){var la=R()*TAU,lr=r*RR(R,1.05,1.3),p0=[cx+Math.cos(la)*lr,cy+Math.sin(la)*lr*0.9],an=R()*TAU,p1=[p0[0]+Math.cos(an)*16,p0[1]+Math.sin(an)*16];if(p1[0]<8||p1[0]>292||p1[1]<8||p1[1]>192||p0[1]<8||p0[1]>192)continue;var L=lens(p0,p1,5);LY(s,sol,L,0);s.push([p0,p1]);}
  var bg=[],sh=RR(R,15,18),sw=RR(R,24,30),row=0;for(var y2=4;y2<196;y2+=sh,row++){bg.push([[4,y2],[296,y2]]);for(var x2=4+(row%2)*sw/2;x2<296;x2+=sw)bg.push([[x2,y2],[x2,Math.min(196,y2+sh)]]);}
  var o=sol.slice();o.push(EP(cx,cy,r+4,r+4));behind(s,bg,o);s.push(circle(cx,cy,r+4));return s;});
function serpV(x0,x1,y0,y1,g){var p=[],d=1;for(var x=x0;x<=x1;x+=g){if(d>0)p.push([x,y0],[x,y1]);else p.push([x,y1],[x,y0]);d=-d;}return p;}

S('Brass letterbox in a door',['Second Post','Flap Up, Letters In','Polished on Fridays','Number Twelve','Bills and a Postcard'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-8,8),ly=RR(R,96,104),lw=RR(R,46,52),lh=RR(R,15,17);
  var env=rot(RP(cx-20,ly-lh*0.2-22,cx+22,ly+2),cx,ly,RR(R,-0.12,0.12));var sl=RP(cx-lw*0.75,ly-lh*0.28,cx+lw*0.75,ly+lh*0.28);
  var o=sol.slice();var ed=[[lerp(env[0],env[3],0.1),lerp(env[1],env[2],0.1)]];ed.push([env[0],lerp(env[0],env[1],0.5),env[1]]);ed.push(rows(cx-12,cx+10,ly-18,ly-8,3));clipIn(s,ed,env,[]);
  LY(s,sol,env.filter(function(p,i){return true;}),0);
  var flap=[[cx-lw*0.78,ly-lh*0.32],[cx+lw*0.78,ly-lh*0.32],[cx+lw*0.74,ly-lh*0.32-10],[cx-lw*0.74,ly-lh*0.32-10]];LY(s,sol,flap,1,0);
  LY(s,sol,sl,1.2,0);var plate=rrect(cx-lw,ly-lh,cx+lw,ly+lh,4);clipIn(s,[zz(cx+f*lw*0.55,cx+f*lw,ly-lh,ly+lh,1.4)],plate,[sl]);LY(s,sol,plate,0);s.push(rrect(cx-lw+3,ly-lh+3,cx+lw-3,ly+lh-3,3).concat([[cx+lw-6,ly-lh+3]]));
  [[cx-lw+6,ly],[cx+lw-6,ly]].forEach(function(p){LY(s,sol,EP(p[0],p[1],2,2),0);});
  var kn=[cx+f*RR(R,10,30),ly+RR(R,46,56)];LY(s,sol,EP(kn[0],kn[1],9,9),0);s.push(circle(kn[0],kn[1],5));LY(s,sol,EP(kn[0],kn[1]+20,5,9),1,0);LY(s,sol,EP(kn[0],kn[1]+20,8,12),0);
  var nx=cx-f*RR(R,0,10),ny=ly-RR(R,58,66);LY(s,sol,rrect(nx-14,ny-14,nx+14,ny+14,3),0);s.push([[nx-4,ny-8],[nx,ny-10],[nx,ny+8]]);s.push([[nx-4,ny+8],[nx+4,ny+8]]);s.push([[nx+5,ny-6],[nx+9,ny-9],[nx+12,ny-6],[nx+5,ny+8],[nx+13,ny+8]]);
  var bg=[],pw=RR(R,70,80),x0=cx-pw*1.6,x1=cx+pw*1.6;[[4,ly-lh-12,x0+4],[x1-4,ly-lh-12,296]].forEach(function(){});
  var pan=[RP(cx-pw,12,cx+pw,ly-lh-12),RP(cx-pw,ly+lh+12,cx+pw,188)];pan.forEach(function(P){bg.push(poly(P));var q=P.map(function(p,i){return [p[0]+(i===0||i===3?6:-6),p[1]+(i<2?6:-6)];});bg.push(poly(q));bg.push([P[0],q[0]]);bg.push([P[1],q[1]]);bg.push([P[2],q[2]]);bg.push([P[3],q[3]]);H(bg,[P[0],P[1],q[1],q[0]],1.6,0);H(bg,[P[1],P[2],q[2],q[1]],1.6,90);});
  var grain=[],d=1;for(var x=6;x<296;x+=RR(R,5,7)){var w=[];for(var y=4;y<=196;y+=6)w.push([x+1.2*Math.sin(y/20+x),y]);if(d<0)w.reverse();A(grain,w);d=-d;}var o2=sol.slice();pan.forEach(function(P){o2.push(P);});behind(bg,[],[]);
  var all=[];A(all,bg);behind(s,all,sol);var o3=sol.slice();A(o3,pan);behind(s,[grain],o3);
  LS(s,sol,[[cx-pw-20,4],[cx-pw-20,196]]);LS(s,sol,[[cx+pw+20,4],[cx+pw+20,196]]);return s;});

S('Mooring bollards on a quay',['Made Fast Fore and Aft','Iron Mushrooms','Two Turns and a Hitch','Ropes to the Coaster','Low Water at the Wall'],function(R){
  var s=[],sol=[],f=sgn(R),qy=RR(R,124,132),bs=[];var n=RI(R,2,3);for(var i=0;i<n;i++)bs.push([150+f*(-80+i*RR(R,70,80))+RR(R,-6,6),qy+RR(R,26,40)-i*8]);bs.sort(function(a,b){return b[1]-a[1];});
  bs.forEach(function(b,i){var sc=0.8+0.3*(b[1]-qy)/40,w=13*sc,h=30*sc;var rope=curve([[b[0]-w*0.7,b[1]-h*0.72],[b[0]+f*w*1.6,b[1]-h*0.95],[b[0]+f*(60+i*30),qy-RR(R,30,40)],[f>0?300:0,qy-RR(R,60,80)]],6);LS(s,sol,[[b[0]-w*0.9,b[1]-h*0.7],[b[0]+w*0.9,b[1]-h*0.62],[b[0]+w*0.9,b[1]-h*0.74],[b[0]-w*0.9,b[1]-h*0.82]]);
    var tl=tube(rope,function(){return 1.8;});LY(s,sol,tl.P,0);var cap=EP(b[0],b[1]-h,w*1.3,w*0.42);LY(s,sol,cap,0);
    var body=[[b[0]-w*1.1,b[1]],[b[0]-w*0.8,b[1]-h*0.3],[b[0]-w,b[1]-h]].concat(arc(b[0],b[1]-h,w,w*0.35,PI,0).reverse().slice(1)).concat([[b[0]+w*0.8,b[1]-h*0.3],[b[0]+w*1.1,b[1]]]);
    body=[[b[0]-w*1.1,b[1]],[b[0]-w*0.75,b[1]-h*0.35],[b[0]-w,b[1]-h],[b[0]+w,b[1]-h],[b[0]+w*0.75,b[1]-h*0.35],[b[0]+w*1.1,b[1]]];LY(s,sol,body,0);clipIn(s,[zz(b[0]+w*0.2,b[0]+w*1.1,b[1]-h,b[1],1.5)],body);s.push(arc(b[0],b[1],w*1.1,w*0.3,0,PI));});
  var hx=f>0?296:4,hull=[[hx,qy-110],[hx-f*44,qy-104],[hx-f*54,qy-86],[hx-f*52,qy-54],[hx,qy-50]];LY(s,sol,hull,0);clipIn(s,[rows(hx-f*60,hx,qy-100,qy-52,4)],hull);LS(s,sol,[[hx-f*50,qy-80],[hx,qy-80]]);
  var bg=[];bg.push([[4,qy],[296,qy]]);bg.push([[4,qy+5],[296,qy+5]]);for(var x=4;x<296;x+=RR(R,18,26))bg.push([[x,qy],[x,qy+5]]);
  var pv=[],row=0;for(var y=qy+5;y<196;y+=6+(y-qy)*0.1,row++){pv.push([[4,y],[296,y]]);for(var x2=4+(row%2)*8;x2<296;x2+=16+(y-qy)*0.2)pv.push([[x2,y],[x2,y+5+(y-qy)*0.1]]);}A(bg,pv);
  bg.push([[4,qy-30],[296,qy-30]]);bg.push(waterS(R,4,296,qy-26,qy-4,4.5,0.8));var hb=[];hb.push([[4,qy-30]]);
  var far=[];for(var x3=4;x3<296;x3+=RR(R,20,34)){var hh=RR(R,6,16);far.push([x3,qy-30],[x3,qy-30-hh],[x3+RR(R,14,24),qy-30-hh],[x3+RR(R,14,24),qy-30]);}bg.push(far);
  return fin2(s,R,bg,sol,qy-31);});

S('Copper saucepans on a rack',['Graded by Size','Hung Bright','Tin-Lined, Five of Them','Above the Range','Kitchen Gallery'],function(R){
  var s=[],sol=[],f=sgn(R),ry=RR(R,34,40),n=RI(R,4,5),x0=RR(R,30,44),x1=300-x0,ty=RR(R,168,174);
  var sp=(x1-x0)/n;for(var i=0;i<n;i++){var cx=x0+sp*(i+0.5)+RR(R,-3,3),k=f>0?i:n-1-i,rw=13+k*3.6,ph=9+k*2.6,hl=RR(R,24,30),top=ry+10+hl;
    var hook=[[cx,ry],[cx,ry+4]].concat(arc(cx+2,ry+7,2,3,PI,TAU*0.75));LS(s,sol,hook);var hd=[[cx-2,ry+10],[cx+2,ry+10],[cx+2.5,top],[cx-2.5,top]];LY(s,sol,hd,0);LY(s,sol,EP(cx,ry+13,1.2,1.2),0);
    var rim=[[cx-rw-2,top],[cx+rw+2,top],[cx+rw+2,top+3],[cx-rw-2,top+3]];LY(s,sol,rim,0);var body=[[cx-rw,top+3],[cx+rw,top+3],[cx+rw,top+3+ph*2.4],[cx-rw,top+3+ph*2.4]];
    clipIn(s,[zz(cx+rw*0.3,cx+rw,top+3,top+3+ph*2.4,1.4),zz(cx-rw*0.8,cx-rw*0.55,top+3,top+3+ph*2.4,1.3)],body);s.push(arc(cx,top+3+ph*2.4,rw,2.5,0,PI));LY(s,sol,body,0);}
  var rail=RP(14,ry-2,286,ry+2);LY(s,sol,rail,0);LY(s,sol,EP(14,ry,4,4),0);LY(s,sol,EP(286,ry,4,4),0);
  var lx=pick(R,[24,276]);LY(s,sol,EP(lx,ty-20,9,5),1,0);LS(s,sol,[[lx,ty-25],[lx+f*20,ty-64]]);
  var bg=[];tableS(bg,R,ty,'tiles');return behind(s,bg,sol);});

S('Meat mincer on a table',['Clamped to the Edge','Turn the Handle','Sunday Leftovers','Cast Iron, Number Eight','Coarse Plate'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150-f*RR(R,10,20),ty=RR(R,120,126),by=ty-RR(R,24,30);
  var hp=[[cx-30,by-58],[cx+30,by-58],[cx+12,by-28],[cx-12,by-28]];var meat=blob([[cx-22,by-58],[cx-10,by-68],[cx+6,by-66],[cx+20,by-60]],4);LY(s,sol,[[cx-27,by-58],[cx+27,by-58],[cx+27,by-55],[cx-27,by-55]],0);
  clipIn(s,[zz(cx+4,cx+28,by-58,by-28,1.5)],hp);LY(s,sol,hp,0);var mt=[[cx-24,by-58]].concat(arc(cx,by-58,24,10,PI,TAU).slice(1));LY(s,sol,mt,0);s.push(spiral(cx,by-62,0.5,6,2));
  var ox=cx-f*48,plate=EP(ox,by,6,15);LY(s,sol,EP(ox,by,2.5,4),0);LY(s,sol,plate,0);var str=[];for(var i=0;i<7;i++){var y0=by-10+i*3.3;str.push([ox,y0],[ox-f*4,y0+2],[ox-f*3,y0+12+RR(R,0,8)],[ox-f*1,y0+18+RR(R,0,10)],[ox,y0]);}LS(s,sol,str);
  var bodyP=[[ox,by-14],[cx+f*14,by-16],[cx+f*20,by-10],[cx+f*20,by+10],[cx+f*14,by+16],[ox,by+14]];if(f<0)bodyP=bodyP.map(function(p){return p;});
  var cr=[cx+f*30,by];var arm=[[cr[0],cr[1]],[cr[0]+f*4,cr[1]-34]];var knob=EP(cr[0]+f*4+f*14,cr[1]-34,10,4.5);LY(s,sol,knob,1.2,90);LY(s,sol,tube([arm[1],[cr[0]+f*4+f*6,cr[1]-34]],function(){return 2;}).P,0);LY(s,sol,tube(arm,function(){return 3;}).P,0);LY(s,sol,EP(cr[0],cr[1],5,5),0);
  clipIn(s,[rows(cx-60,cx+60,by-14,by+14,3.2)],bodyP);LY(s,sol,bodyP,0);
  var clamp=[[cx-10,by+12],[cx+10,by+12],[cx+8,ty],[cx-8,ty]];LY(s,sol,clamp,1.3,90);var cu=[[cx-6,ty+9],[cx+6,ty+9],[cx+6,ty+20],[cx-6,ty+20]];LY(s,sol,cu,0);LS(s,sol,[[cx,ty+20],[cx,ty+34]]);LY(s,sol,RP(cx-10,ty+34,cx+10,ty+38),0);LS(s,sol,[[cx-8,ty+9],[cx-8,ty],[cx+8,ty],[cx+8,ty+9]]);
  var bw=ox-f*2,bwl=EP(bw,ty-4,26,6);var bb=[[bw-26,ty-4]].concat(arc(bw,ty-4,26,18,PI,0).reverse()).concat([[bw+26,ty-4]]);bb=[[bw-26,ty-4]].concat(arc(bw,ty-4,26,16,PI,0).slice().reverse());
  var B=[[bw-26,ty-4],[bw+26,ty-4],[bw+18,ty+10],[bw-18,ty+10]];LY(s,sol,EP(bw,ty-4,26,5),0);clipIn(s,[zz(bw+6,bw+22,ty-4,ty+10,1.5)],B);LY(s,sol,B,0);
  var bg=[];tableS(bg,R,ty+10,pick(R,['stripes','diag']));return behind(s,bg,sol);});

S('Fire screen by the hearth',['Embroidered Peacock Guard','Shielding the Faces','Coals Settling','Parlour, Late Evening','Tapestry on a Pole'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,182),mcx=150-f*RR(R,24,36),mw=RR(R,84,92),mh=RR(R,118,128),mt=fy-mh;
  var scx=mcx+f*RR(R,64,74),sw=RR(R,26,30),st=fy-RR(R,108,118),sb=fy-RR(R,46,52);var pole=RP(scx-1.6,st-14,scx+1.6,fy-6);
  LY(s,sol,EP(scx,st-16,3,3),0);var pan=[[scx-sw,st],[scx+sw,st],[scx+sw,sb-8]].concat(arc(scx,sb-8,sw,8,0,PI).slice(1));LY(s,sol,pan,0);
  var em=[];var fc=[scx,st+(sb-st)*0.5];em.push(poly(EP(fc[0],fc[1],sw*0.62,(sb-st)*0.32)));for(var i=0;i<5;i++){var a=-PI/2+(i-2)*0.45;em.push([[fc[0],fc[1]+4],[fc[0]+Math.cos(a)*sw*0.5,fc[1]+Math.sin(a)*(sb-st)*0.28]]);}em.push(spiral(fc[0],fc[1]+4,0.5,5,2));
  clipIn(s,em,pan);clipIn(s,[hatch(pan,1.8,45)],pan,[EP(fc[0],fc[1],sw*0.62,(sb-st)*0.32)]);s.push(rrect(scx-sw+3,st+3,scx+sw-3,sb-6,2).concat([[scx+sw-5,st+3]]));
  LY(s,sol,pole,0);var ft=[[scx,fy-8],[scx-16,fy],[scx-14,fy],[scx,fy-5],[scx+14,fy],[scx+16,fy],[scx,fy-8]];LS(s,sol,ft);
  var ox=mcx-mw*0.48,oy=mt+30,ow=mw*0.48,oh=mh-38;var fire=[];for(var j=0;j<5;j++){var x=mcx-24+j*12,h=RR(R,18,30);fire.push([x-6,fy-26],[x-3,fy-26-h*0.5],[x+RR(R,-2,2),fy-26-h],[x+3,fy-26-h*0.4],[x+6,fy-26]);}
  var gr=[[mcx-30,fy-26],[mcx+30,fy-26],[mcx+26,fy-10],[mcx-26,fy-10]];clipIn(s,[rows(mcx-30,mcx+30,fy-24,fy-10,3)],gr);LY(s,sol,gr,0);LS(s,sol,fire);LS(s,sol,zz(mcx-26,mcx+26,fy-26,fy-14,3));
  var fen=[[mcx-mw*0.8,fy-6],[mcx+mw*0.8,fy-6],[mcx+mw*0.8,fy],[mcx-mw*0.8,fy]];LY(s,sol,fen,1.2,0);
  var tx=mcx-f*(mw*0.62);LS(s,sol,[[tx,fy-6],[tx,fy-50]]);LY(s,sol,EP(tx,fy-52,3,3),0);LS(s,sol,[[tx-4,fy-6],[tx-6,fy-44]]);LS(s,sol,[[tx+4,fy-6],[tx+7,fy-42]]);
  var open=[[ox,fy],[ox,oy+16]].concat(arc(mcx,oy+16,ow,16,PI,TAU).slice(1)).concat([[ox+2*ow,fy]]);LY(s,sol,open,0);clipIn(s,[brickS(ox,oy,ox+2*ow,fy,9,4.5)],open,[RP(mcx-34,fy-40,mcx+34,fy)]);
  var shelf=RP(mcx-mw-8,mt-6,mcx+mw+8,mt);LY(s,sol,shelf,1.2,0);var clk=[mcx,mt-20];LY(s,sol,EP(clk[0],clk[1],10,10),0);s.push([[clk[0],clk[1]],[clk[0],clk[1]-6]]);s.push([[clk[0],clk[1]],[clk[0]+4,clk[1]+2]]);LY(s,sol,RP(mcx-14,mt-10,mcx+14,mt-6),0);
  [mcx-mw*0.7,mcx+mw*0.7].forEach(function(x){LY(s,sol,[[x-6,mt-6],[x-4,mt-30],[x+4,mt-30],[x+6,mt-6]],1.2,90);});
  var surround=RP(mcx-mw,mt,mcx+mw,fy);clipIn(s,[zz(mcx-mw,mcx-mw+10,mt,fy,1.8),zz(mcx+mw-10,mcx+mw,mt,fy,1.8),rows(mcx-mw,mcx+mw,mt+4,oy+4,3.5)],surround,[open]);LY(s,sol,surround,0);
  return room(s,R,fy,sol,'stripes');});

S('Paper planes on a desk',['Folded During Maths','Nose Down, Ready','Three Designs Tested','The Long Glider','Launched from the Desk'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,138,146);
  function plane(cx,cy,sc,a,fl){var T=function(P){return rot(M(P,cx,cy,sc,fl),cx,cy,a);};var w1=T([[-30,0],[24,-2],[-24,-14]]),w2=T([[-30,0],[24,-2],[-14,10]]),keel=T([[-30,0],[24,-2],[-26,6]]);
    LY(s,sol,w1,0);s.push(T([[-28,-4],[20,-3]]));LY(s,sol,keel,0.9*sc+0.6,0);LY(s,sol,w2,0);return w1;}
  var p1=[150+f*RR(R,-60,-40),ty+20],p2=[150+f*RR(R,30,50),ty+30];plane(p1[0],p1[1],RR(R,1.4,1.6),RR(R,-0.1,0.1),f);plane(p2[0],p2[1],RR(R,1.1,1.3),RR(R,-0.25,-0.1),-f);
  var px=150-f*RR(R,90,110),pp=[[px-30,ty+44],[px+30,ty+40],[px+36,ty+60],[px-24,ty+66]];var ln=[];for(var i=1;i<5;i++)ln.push([lerp(pp[0],pp[3],i/5),lerp(pp[1],pp[2],i/5)]);var o=sol.slice();behind(s,ln,o);LY(s,sol,pp,0);
  var pc=[150+f*RR(R,0,20),ty+52];LY(s,sol,rot([[pc[0]-34,pc[1]-2],[pc[0]+24,pc[1]-2],[pc[0]+32,pc[1]],[pc[0]+24,pc[1]+2],[pc[0]-34,pc[1]+2]],pc[0],pc[1],0.15),1,0);
  var lx=150+f*RR(R,90,110),lb=ty+10;LY(s,sol,EP(lx,lb,16,4),0);LS(s,sol,[[lx,lb],[lx+f*20,lb-46],[lx,lb-80]]);var sh=[[lx-f*0,lb-80],[lx-f*26,lb-66],[lx-f*14,lb-56],[lx+f*8,lb-74]];LY(s,sol,sh,1.4,f*45);
  var p3=[150+f*RR(R,-10,10),ty-RR(R,56,66)];var lineUp=curve([[lx-f*12,lb-60],[p3[0]+f*30,p3[1]-10],[p3[0]+f*8,p3[1]-4]],6);plane(p3[0],p3[1],RR(R,1,1.2),RR(R,-0.35,-0.2),-f);
  var bg=[];tableS(bg,R,ty,'none');var wx=150-f*RR(R,40,60);var W=RP(wx-50,18,wx+50,ty-14);bg.push(poly(W));bg.push([[wx,18],[wx,ty-14]]);bg.push([[wx-50,(18+ty-14)/2],[wx+50,(18+ty-14)/2]]);bg.push(RP(wx-56,ty-14,wx+56,ty-10).concat([[wx-56,ty-14]]));
  var wl=[];H(wl,RP(4,4,296,ty-1),RR(R,6.5,7.5),90);var o2=sol.slice();o2.push(RP(wx-56,14,wx+56,ty-10));behind(s,wl,o2);clipIn(s,[hatch(W,4,30)],W,sol);return behind(s,bg,sol);});

S('Piano stool and sheet music',['Wound Up Two Turns','Scales Before Breakfast','Grade Four Pieces','Waiting for the Pupil','Velvet Top, Claw Feet'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,20,40),fy=RR(R,182,186),sy=RR(R,108,116);
  var mus=[[cx-26,sy-14],[cx+22,sy-18],[cx+30,sy-6],[cx-18,sy-2]];var bars=[];for(var k=0;k<4;k++){var a=lerp(mus[0],mus[3],0.15+k*0.22),b=lerp(mus[1],mus[2],0.15+k*0.22);bars.push([a,b]);}var o=sol.slice();behind(s,bars,o);LY(s,sol,mus,0);
  var top=EP(cx,sy,40,10);LY(s,sol,top,0);var cush=[[cx-40,sy],[cx+40,sy],[cx+38,sy+10]].concat(arc(cx,sy+10,38,9,0,PI).slice(1));clipIn(s,[hatch(cush,1.8,0)],cush);LY(s,sol,cush,0);
  var sc=[];for(var y=sy+20;y<sy+44;y+=3)sc.push([cx-5,y],[cx+5,y+1.5]);var scr=RP(cx-5,sy+18,cx+5,sy+44);LS(s,sol,sc);LY(s,sol,scr,0);LY(s,sol,EP(cx,sy+46,16,4),0);
  var leg=[[cx,sy+48],[cx-f*0,fy-26]];var col=lathe(cx,[sy+48,sy+56,fy-40,fy-26],[10,7,9,6]);LY(s,sol,col,0);clipIn(s,[zz(cx+3,cx+9,sy+48,fy-26,1.5)],col);
  [-1,0,1].forEach(function(k){var e=[cx+k*36,fy-2+(k===0?4:0)],P=limb(s,sol,[[cx,fy-30],[cx+k*18,fy-20],e],4,2.5,0,0);LY(s,sol,EP(e[0],e[1],4,3),1,0);});
  var px=cx-f*RR(R,120,140),pb=RP(px-80,60,px+80,fy);var kb=[px-80,96];var keys=[];for(var x=px-80;x<px+80;x+=6)keys.push([[x,100],[x,118]]);var blk=[];for(var x2=px-77;x2<px+80;x2+=6){if(((x2-px+77)/6|0)%7===2||((x2-px+77)/6|0)%7===6)continue;blk.push(RP(x2+1,100,x2+4,110));}
  var o2=sol.slice();behind(s,keys,o2);blk.forEach(function(P){var t=[];LY(t,[],P,0.8,0);behind(s,t,o2);});LY(s,sol,RP(px-84,96,px+84,100),0);LY(s,sol,RP(px-84,118,px+84,128),1.4,0);
  LY(s,sol,[[px-84,128],[px+84,128],[px+84,fy],[px-84,fy]],0);clipIn(s,[rows(px-84,px+84,132,fy-4,5)],[[px-84,128],[px+84,128],[px+84,fy],[px-84,fy]]);
  LY(s,sol,RP(px-84,30,px+84,96),0);var stand=[[px-40,60],[px+40,60],[px+44,86],[px-44,86]];
  return room(s,R,fy,sol,'diag');});

S('Card table set for bridge',['North Deals','Four Hands, Thirteen Each','Rubber at the Club','Green Baize, Lamp Low','No Trumps'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),cy=RR(R,116,122),tw=RR(R,118,124),th=RR(R,34,38);
  var top=[[cx-tw,cy+th],[cx-tw*0.72,cy-th],[cx+tw*0.72,cy-th],[cx+tw,cy+th]];
  function card(x,y,a,face){var P=rot(RP(x-6,y-8.5,x+6,y+8.5),x,y,a);LY(s,sol,P.map(function(p){return [p[0],cy+(p[1]-cy)*0.75];}),face?0:1.7,45);return P;}
  var hands=[[cx,cy+th*0.8,0],[cx-tw*0.62,cy,PI/2],[cx,cy-th*0.85,PI],[cx+tw*0.62,cy,-PI/2]];hands.forEach(function(h,i){var n=i===0?RI(R,6,8):RI(R,3,4);for(var k=n-1;k>=0;k--){var a=h[2]+(k-(n-1)/2)*0.14;card(h[0]+Math.sin(a)*4,h[1]-Math.cos(a)*4+(i===0?0:0),a,i===0);}});
  for(var t=0;t<4;t++)card(cx+(t-1.5)*14,cy+RR(R,-4,4),RR(R,-0.3,0.3),true);
  var pad=[cx+f*tw*0.4,cy+th*0.5];LY(s,sol,rot(RP(pad[0]-10,pad[1]-6,pad[0]+10,pad[1]+6),pad[0],pad[1],0.2),0);LS(s,sol,[[pad[0]-6,pad[1]-2],[pad[0]+6,pad[1]]]);LS(s,sol,[[pad[0],pad[1]-6],[pad[0],pad[1]+6]]);
  clipIn(s,[hatch(top,RR(R,2.6,3),RR(R,15,30)*sgn(R))],top,sol.slice());LY(s,sol,top,0);var ed=[[cx-tw,cy+th],[cx+tw,cy+th],[cx+tw,cy+th+6],[cx-tw,cy+th+6]];LY(s,sol,ed,1.2,0);
  [[cx-tw+8,1],[cx+tw-8,1],[cx-tw*0.7,0.6],[cx+tw*0.7,0.6]].forEach(function(l){LY(s,sol,RP(l[0]-2.5,cy+th+6,l[0]+2.5,cy+th+6+50*l[1]),0);});
  var lx=cx,ly=RR(R,18,26);LY(s,sol,[[lx-30,ly+26],[lx-18,ly],[lx+18,ly],[lx+30,ly+26]],1.6,90);LS(s,sol,[[lx,ly],[lx,4]]);
  return room(s,R,cy+th+40,sol,pick(R,['stripes','tiles']));});

S('Blanket chest',['Foot of the Bed','Cedar and Wool','Folded for Winter','Grandmother’s Quilt on Top','Iron Handles, Pine Lid'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,14),b=RR(R,178,182),w=RR(R,86,94),h=RR(R,54,60),d=RR(R,16,20),top=b-h;
  var bl=[[cx-w*0.8,top-d*0.6-2],[cx+w*0.7,top-d*0.6-2],[cx+w*0.76,top-d*0.6-16],[cx-w*0.74,top-d*0.6-16]];var st=[];for(var y=top-d*0.6-14;y<top-d*0.6;y+=3.2)st.push([[cx-w,y],[cx+w,y]]);clipIn(s,st,bl);LY(s,sol,bl,0);
  var fold=[[cx+w*0.7,top-d*0.6-2],[cx+w*0.72,top+10],[cx+w*0.62,top+12],[cx+w*0.6,top-d*0.6]];LY(s,sol,fold,1.2,90);
  var lid=[[cx-w,top],[cx-w+d,top-d*0.6],[cx+w+d,top-d*0.6],[cx+w,top]];LY(s,sol,lid,0);clipIn(s,[rows(cx-w,cx+w+d,top-d*0.6+3,top,3)],lid);LY(s,sol,RP(cx-w-2,top,cx+w+2,top+5),0);
  var fr=RP(cx-w,top+5,cx+w,b-6);var pans=[RP(cx-w+8,top+12,cx-6,b-14),RP(cx+6,top+12,cx+w-8,b-14)];pans.forEach(function(P){LY(s,sol,P,0);s.push(rect(P[0][0]+4,P[0][1]+4,P[2][0]-4,P[2][1]-4));clipIn(s,[zz(P[0][0]+4,P[2][0]-4,P[0][1]+4,P[2][1]-4,4)],P);});
  [cx-w*0.5,cx+w*0.5].forEach(function(x){LS(s,sol,arc(x,top+14,6,5,0,PI));});LY(s,sol,EP(cx,top+12,3,4),0);LY(s,sol,fr,0);
  var sd=[[cx+w,top+5],[cx+w+d,top-d*0.6+5],[cx+w+d,b-6-d*0.6],[cx+w,b-6]];LY(s,sol,sd,1.4,90);LS(s,sol,arc(cx+w+d/2,top+26,4,6,-PI/2,PI/2));
  LY(s,sol,RP(cx-w-2,b-6,cx+w+2,b),1.2,0);[cx-w+4,cx+w-4].forEach(function(x){LY(s,sol,[[x-6,b],[x+6,b],[x+4,b+4],[x-4,b+4]],0);});
  var bed=RP(cx-w-20,40,cx+w+20,top-20);var bd=[];for(var x=cx-w-14;x<cx+w+20;x+=12)bd.push([[x,48],[x,top-20]]);bd.push(arc(cx,48,w+20,30,PI,TAU));bd.push([[cx-w-20,top-36],[cx+w+20,top-36]]);
  var o=sol.slice();behind(s,bd,o);var qu=[[cx-w-30,top-36],[cx+w+30,top-36],[cx+w+34,top-18],[cx-w-34,top-18]];LY(s,sol,qu,0);clipIn(s,[hatch(qu,4,45)],qu);
  LY(s,sol,RP(cx-w-28,40,cx-w-20,top-18),1.2,90);LY(s,sol,RP(cx+w+20,40,cx+w+28,top-18),1.2,90);LY(s,sol,EP(cx-w-24,38,6,4),0);LY(s,sol,EP(cx+w+24,38,6,4),0);
  return room(s,R,b+4,sol,pick(R,['stripes','diag']));});

S('Plant stand with a fern',['Boston Fern, Spilling','Bay Window Jungle','Fronds to the Floor','Tripod and Terracotta','Damp and Happy'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,20),fy=RR(R,182,186),py=RR(R,92,98);
  var nf=RI(R,12,15);for(var i=0;i<nf;i++){var a=-PI/2+(i/(nf-1)-0.5)*RR(R,2.9,3.2),L=RR(R,80,104),dr=Math.cos(a)>0?1:-1;var b0=[cx+Math.cos(a)*8,py-10],mid=[cx+Math.cos(a)*L*0.7,py-10+Math.sin(a)*L*0.55],tip=[cx+Math.cos(a)*L*1.05,py-10+Math.sin(a)*L*0.2+Math.max(0,Math.abs(Math.cos(a))-0.4)*L*0.9];
    LS(s,sol,fern(b0,mid,tip,RR(R,40,50)));}
  var pot=[[cx-22,py-10],[cx+22,py-10],[cx+17,py+16],[cx-17,py+16]];LY(s,sol,RP(cx-24,py-12,cx+24,py-6),0);clipIn(s,[zz(cx+6,cx+22,py-6,py+16,1.6)],pot);LY(s,sol,pot,0);
  var ring=EP(cx,py+18,26,5);LY(s,sol,ring,0);var mid2=EP(cx,py+60,18,4);LY(s,sol,mid2,0);
  [-1,0,1].forEach(function(k){var a=[cx+k*24,py+18],b=[cx+k*30,fy-2],m=[cx+k*20,py+60];LY(s,sol,limbP([a,m,[cx+k*28,fy-30],b],2.4),0);s.push(spiral(b[0]+k*4,fy-4,0.5,4,1.2));});
  var wx=cx-f*RR(R,80,96);var W=RP(wx-50,12,wx+50,fy-60);var wb=[];wb.push(poly(W));wb.push([[wx,12],[wx,fy-60]]);wb.push([[wx-50,70],[wx+50,70]]);wb.push(RP(wx-58,fy-60,wx+58,fy-54).concat([[wx-58,fy-60]]));
  var cur=[];cur.push(curve([[wx-62,10],[wx-56,60],[wx-64,120],[wx-58,fy-40]],6));cur.push(curve([[wx+62,10],[wx+58,60],[wx+66,120],[wx+60,fy-40]],6));A(wb,cur);
  var tr=[];treeR(tr,R,wx+RR(R,-20,20),fy-62,RR(R,14,18),3);clipIn(s,tr,W,sol.slice());behind(s,wb,sol);var o=sol.slice();o.push(RP(wx-58,12,wx+58,fy-54));
  return room(s,R,fy,o,'stripes');});

S('Library steps by the shelves',['Top Shelf, Third Volume','Mahogany on Castors','Dust on the Classics','Reach for the Atlas','Quiet in the Stacks'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,182,186),sx=150+f*RR(R,30,60),sh=RR(R,78,86);
  var x0=sx-f*30,pts=[[x0,fy-6]],tr=[];for(var k=0;k<3;k++){var y=fy-6-(k+1)*sh/3,xa=x0+f*k*18,xb=x0+f*(k+1)*18;pts.push([xa,y],[xb,y]);tr.push(RP(Math.min(xa,xb)-1,y-4,Math.max(xa,xb)+(k===2?1:1),y));}pts.push([x0+f*54,fy-6]);
  var post=RP(x0+f*52-2,fy-sh-40,x0+f*52+2,fy-sh);LY(s,sol,RP(x0+f*40-2,fy-sh-42,x0+f*54+2,fy-sh-38),0);LY(s,sol,post,0);tr.reverse().forEach(function(P){LY(s,sol,P,0);});
  clipIn(s,[hatch(pts,2.2,f*60)],pts);LY(s,sol,pts,0);[x0+f*6,x0+f*48].forEach(function(x){LY(s,sol,EP(x,fy-3,3,3),0);});
  var bk=[RP(sx+f*0-10,fy-sh-8,sx+10,fy-sh)];
  var bg=[],sx0=4,sx1=296,shelf=[30,68,106,144];var cs=[];shelf.forEach(function(y){cs.push([[4,y],[296,y]]);cs.push([[4,y+3],[296,y+3]]);});
  var books=[];for(var r=0;r<shelf.length;r++){var y0=r?shelf[r-1]+3:8,y1=shelf[r];var x=6,p=[[x,y1]];while(x<292){var bw=RR(R,3,7),bh=(y1-y0)*RR(R,0.62,0.95);if(R()<0.06){x+=RR(R,6,14);p.push([x,y1]);continue;}p.push([x,y1-bh],[x+bw,y1-bh],[x+bw,y1]);if(R()<0.25)p.push([x+bw*0.5,y1],[x+bw*0.5,y1-bh]);x+=bw;}books.push(p);}
  var up=[];for(var x2=4;x2<=296;x2+=73)up.push(RP(x2-2,8,x2+2,fy-24));A(cs,books);cs.push([[4,fy-24],[296,fy-24]]);H(cs,RP(4,fy-24,296,fy-12),2,0);
  var o=sol.slice();behind(s,cs,o);up.forEach(function(P){behind(s,[poly(P)],o);});
  var fl=[];floorS(fl,R,fy,RI(R,12,16));behind(s,fl,sol);return s;});

S("Captain's chair at a desk",['Swivel and Lean Back','Ledger Open','Bentwood Arm Rail','Harbourmaster’s Office','Pens in the Tray'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,182,186),cx=150+f*RR(R,30,46),sy=RR(R,122,128);
  var rail=[[cx-38,sy-30]].concat(arc(cx,sy-30,38,12,PI,TAU).slice(1));var rt=tube(rail.concat([]),function(){return 2.6;});LY(s,sol,rt.P,0);
  var sp=[];for(var i=0;i<9;i++){var a=PI+i*PI/8,x=cx+38*Math.cos(a)*0.9,y=sy-30+12*Math.sin(a)*0.9;sp.push([[x,y],[cx+(x-cx)*0.85,sy-2]]);}var o=sol.slice();
  var seat=EP(cx,sy,40,10);var sf=[[cx-40,sy],[cx+40,sy],[cx+40,sy+6]].concat(arc(cx,sy+6,40,9,0,PI).slice(1));sp.forEach(function(L){LS(s,sol,L);});LY(s,sol,seat,0);clipIn(s,[rows(cx-40,cx+40,sy-8,sy+8,2.6)],seat);LY(s,sol,sf,1.3,0);
  var ax=[cx-40,sy-26],bx=[cx+40,sy-26];LS(s,sol,[[cx-38,sy-28],[cx-40,sy]]);LS(s,sol,[[cx+38,sy-28],[cx+40,sy]]);
  LY(s,sol,RP(cx-4,sy+15,cx+4,sy+36),1.2,90);LY(s,sol,EP(cx,sy+38,10,3),0);[-1,-0.35,0.35,1].forEach(function(k){var e=[cx+k*40,fy-4];LY(s,sol,limbP([[cx,sy+40],[cx+k*24,sy+50],e],2.2),0);LY(s,sol,EP(e[0],e[1],4,3),0);});
  var dx=cx-f*RR(R,110,126),dt=RR(R,108,114),dw=RR(R,74,80);var bk=[[dx-26,dt-2],[dx+30,dt-4],[dx+32,dt-12],[dx-24,dt-10]];var o2=sol.slice();behind(s,[[lerp(bk[0],bk[3],0.5),lerp(bk[1],bk[2],0.5)],[[dx+3,dt-3],[dx+3,dt-11]]],o2);LY(s,sol,bk,0);
  var ink=[dx+f*48,dt-6];LY(s,sol,RP(ink[0]-6,dt-12,ink[0]+6,dt),1.2,0);LS(s,sol,[[ink[0],dt-12],[ink[0]+f*8,dt-34]]);
  var lamp=[dx-f*52,dt];LY(s,sol,[[lamp[0]-14,dt-40],[lamp[0]+14,dt-40],[lamp[0]+18,dt-28],[lamp[0]-18,dt-28]],1.4,90);LS(s,sol,[[lamp[0],dt-28],[lamp[0],dt]]);LY(s,sol,EP(lamp[0],dt-1,10,2.5),0);
  LY(s,sol,RP(dx-dw-4,dt,dx+dw+4,dt+6),1.2,0);var ped=[RP(dx-dw,dt+6,dx-dw+44,fy),RP(dx+dw-44,dt+6,dx+dw,fy)];ped.forEach(function(P){LY(s,sol,P,0);for(var k=1;k<4;k++){var y=dt+6+k*(fy-dt-6)/4;s.push([[P[0][0],y],[P[1][0],y]]);s.push(RP((P[0][0]+P[1][0])/2-5,y-8,(P[0][0]+P[1][0])/2+5,y-6).concat([[(P[0][0]+P[1][0])/2-5,y-8]]));}});
  LY(s,sol,RP(dx-dw+44,dt+6,dx+dw-44,dt+20),0);
  return room(s,R,fy,sol,pick(R,['stripes','tiles']));});

S('Bibimbap in a stone bowl',['Egg on Top, Stir Well','Crust at the Bottom','Five Colours Round','Sizzling Dolsot','Spoon and Chopsticks'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-16,-6),cy=RR(R,98,104),r=RR(R,66,70),ri=r*0.86;
  var eg=EP(cx+RR(R,-4,4),cy+RR(R,-4,4),15,13);var ew=blob([[cx-24,cy],[cx-16,cy-18],[cx+4,cy-22],[cx+22,cy-10],[cx+20,cy+12],[cx,cy+20],[cx-18,cy+14]],5);LY(s,sol,eg,1.1,30);LY(s,sol,ew,0);
  var nseg=6,a0=R()*TAU;for(var k=0;k<nseg;k++){var a=a0+k*TAU/nseg,b=a+TAU/nseg;var P=[[cx+Math.cos(a)*26,cy+Math.sin(a)*24]].concat(arc(cx,cy,ri,ri,a,b)).concat([[cx+Math.cos(b)*26,cy+Math.sin(b)*24]]);
    var m=(a+b)/2,c=[cx+Math.cos(m)*ri*0.62,cy+Math.sin(m)*ri*0.62],fill=[],kind=k%nseg;
    if(kind===0){for(var i=0;i<14;i++){var t=RR(R,-0.4,0.4);fill.push([c[0]+Math.cos(m+PI/2)*t*30-Math.cos(m)*14,c[1]+Math.sin(m+PI/2)*t*30-Math.sin(m)*14],[c[0]+Math.cos(m+PI/2)*t*30+Math.cos(m)*16,c[1]+Math.sin(m+PI/2)*t*30+Math.sin(m)*16]);}}
    else if(kind===1){for(var j=0;j<10;j++){var p=[c[0]+RR(R,-14,14),c[1]+RR(R,-12,12)];fill.push(p);fill.push(spiral(p[0],p[1],0.4,3,1.2)[0]);}fill=[fill].concat([]);fill=fill[0];}
    else if(kind===2){fill=hatch(P,2,m*180/PI+90);fill=[].concat.apply([],fill);}
    else if(kind===3){for(var j2=0;j2<12;j2++){var p2=[c[0]+RR(R,-14,14),c[1]+RR(R,-12,12)],aa=R()*TAU;fill.push(p2,[p2[0]+Math.cos(aa)*12,p2[1]+Math.sin(aa)*12],[p2[0]+Math.cos(aa)*14+2,p2[1]+Math.sin(aa)*14-2]);}}
    else if(kind===4){for(var j3=0;j3<5;j3++){var p3=[c[0]+RR(R,-12,12),c[1]+RR(R,-10,10)];A(fill,arc(p3[0],p3[1],6,5,PI,TAU));fill.push([p3[0]+6,p3[1]],[p3[0]-6,p3[1]]);}}
    else{fill=scallopRows(c[0]-20,c[0]+20,c[1]-16,c[1]+16,5,3);}
    clipIn(s,[fill],P,sol.slice());LY(s,sol,P,0);}
  LY(s,sol,EP(cx,cy,ri,ri),0);var rim=EP(cx,cy,r,r);LY(s,sol,rim,0);clipIn(s,[spiral(cx,cy,ri+1,r-1,3)],rim);
  var tray=EP(cx,cy+6,r+14,r+10);LY(s,sol,tray,0);clipIn(s,[hatch(tray,2.4,0)],tray);
  var sp=[cx+f*(r+40),cy];LY(s,sol,[[sp[0]-4,cy-60],[sp[0]+4,cy-60],[sp[0]+3,cy+20],[sp[0]-3,cy+20]],0);LY(s,sol,EP(sp[0],cy+36,9,15),0);
  LY(s,sol,[[sp[0]+f*16,cy-70],[sp[0]+f*19,cy-70],[sp[0]+f*18,cy+60],[sp[0]+f*17,cy+60]],0);LY(s,sol,[[sp[0]+f*24,cy-70],[sp[0]+f*27,cy-70],[sp[0]+f*26,cy+60],[sp[0]+f*25,cy+60]],0);
  var kim=[cx-f*(r+46),cy+40];var kb=EP(kim[0],kim[1],22,20);LY(s,sol,kb,0);clipIn(s,[scallopRows(kim[0]-22,kim[0]+22,kim[1]-18,kim[1]+18,6,4)],EP(kim[0],kim[1],18,16));s.push(circle(kim[0],kim[1],18));
  var bg=[];var g=[],d=1;for(var y=6;y<196;y+=RR(R,7,8.5)){var w=wave(4,296,y,1,RR(R,30,70),R()*6);if(d<0)w.reverse();A(g,w);d=-d;}bg.push(g);for(var y2=40;y2<196;y2+=48)bg.push([[4,y2],[296,y2]]);return behind(s,bg,sol);});

// ---- batch 36 chunk C: toys, tools, instruments, creatures, plants and weather ----
S('Badminton racket and shuttlecock',['Feathers and Cork','Garden Net at Six','Service Over','Sixteen Goose Feathers','Strung Tight'],function(R){
  var s=[],sol=[],f=sgn(R),hc=[150+f*RR(R,30,50),RR(R,80,90)],a=f*RR(R,0.5,0.7),rx=RR(R,30,33),ry=RR(R,38,42);
  var sh=[150-f*RR(R,60,80),RR(R,150,158)],sa=f*RR(R,-0.5,-0.2);function T(P){return rot(P,sh[0],sh[1],sa);}
  var cork=T([[sh[0]-9,sh[1]+4]].concat(arc(sh[0],sh[1]+4,9,12,0,PI).reverse()).concat([[sh[0]+9,sh[1]+4]]));var sk=T([[sh[0]-9,sh[1]+2],[sh[0]+9,sh[1]+2],[sh[0]+24,sh[1]-40],[sh[0]-24,sh[1]-40]]);
  LY(s,sol,cork,1.2,0);var fl=[];for(var i=0;i<9;i++){var t=i/8;fl.push(lerp([sh[0]-9,sh[1]+2],[sh[0]+9,sh[1]+2],t),lerp([sh[0]-24,sh[1]-40],[sh[0]+24,sh[1]-40],t));}clipIn(s,[T(fl)],sk);s.push(T(scallop(sh[0],sh[1]-40,24,4,16,0.25).filter(function(p){return true;})));LY(s,sol,sk,0);s.push(T([[sh[0]-16,sh[1]-18],[sh[0]+16,sh[1]-18]]));
  var head=rot(EP(hc[0],hc[1],rx,ry),hc[0],hc[1],a),inner=rot(EP(hc[0],hc[1],rx-4,ry-4),hc[0],hc[1],a);
  var dir=[Math.sin(-a),Math.cos(-a)];dir=[-Math.sin(a),Math.cos(a)];var th=[hc[0]+dir[0]*ry,hc[1]+dir[1]*ry],sb=[th[0]+dir[0]*20,th[1]+dir[1]*20],gp=[sb[0]+dir[0]*70,sb[1]+dir[1]*70],ge=[gp[0]+dir[0]*36,gp[1]+dir[1]*36];
  var grip=tube([gp,ge],function(){return 5;});LY(s,sol,grip.P,0);var wr=[];for(var k=0;k<11;k++){var p=lerp(gp,ge,k/10);wr.push([p[0]-dir[1]*5,p[1]+dir[0]*5],[p[0]+dir[1]*5+dir[0]*3,p[1]-dir[0]*5+dir[1]*3]);}clipIn(s,[wr],grip.P);
  LY(s,sol,tube([th,gp],function(u){return 1.6;}).P,0);LY(s,sol,[th,[th[0]-dir[1]*9+dir[0]*-6,th[1]+dir[0]*9-dir[1]*6],sb,[th[0]+dir[1]*9-dir[0]*6,th[1]-dir[0]*9-dir[1]*6]],0);
  var str=[rows(hc[0]-50,hc[0]+50,hc[1]-50,hc[1]+50,3.4),serpV(hc[0]-50,hc[0]+50,hc[1]-50,hc[1]+50,3.4)].map(function(st){return rot(st,hc[0],hc[1],a);});clipIn(s,str,inner);LY(s,sol,inner,0);LY(s,sol,head,0);clipIn(s,[spiral(hc[0],hc[1],1,1,1)],head);
  var gy=RR(R,112,120),bg=[];gnd(bg,R,gy,RR(R,4,4.6),0);bg.push(tufts(4,296,gy,3,R));var ny=gy-RR(R,40,46);bg.push([[4,ny],[296,ny]]);bg.push([[4,ny+3],[296,ny+3]]);var net=[];H(net,RP(4,ny+3,296,gy-10),3.6,0);H(net,RP(4,ny+3,296,gy-10),3.6,90);A(bg,net);
  [RR(R,20,40),RR(R,260,280)].forEach(function(x){bg.push([[x,ny-4],[x,gy+2]]);});return fin2(s,R,bg,sol,ny-4);});

S('Jacks and a rubber ball',['Onesies, Twosies','Six Points Each','Bounce and Grab','Front Step Game','Scattered on the Boards'],function(R){
  var s=[],sol=[],bc=[RR(R,180,230),RR(R,56,70)],br=RR(R,22,26);var ball=EP(bc[0],bc[1],br,br);LY(s,sol,ball,0);shadeE(s,bc[0],bc[1],br,br,1.6,40,1,0.25);s.push(arc(bc[0],bc[1],br*0.7,br*0.7,PI*1.1,PI*1.4));
  var n=RI(R,6,8),pos=[];var tries=0;while(pos.length<n&&tries<200){tries++;var p=[RR(R,30,270),RR(R,70,175)];if(Math.hypot(p[0]-bc[0],p[1]-bc[1])<br+30)continue;if(pos.some(function(q){return Math.hypot(q[0]-p[0],q[1]-p[1])<44;}))continue;pos.push(p);}
  pos.forEach(function(p){var sz=RR(R,16,20),a=R()*PI,ax=[[Math.cos(a),Math.sin(a)*0.8],[Math.cos(a+PI/3+0.2),Math.sin(a+PI/3+0.2)*0.8],[0.15,-1]];
    var ends=[];ax.forEach(function(d,i){var L=sz*(i===2?0.7:1);ends.push([p[0]+d[0]*L,p[1]+d[1]*L],[p[0]-d[0]*L,p[1]-d[1]*L*(i===2?0.2:1)]);});
    ends.forEach(function(e){LY(s,sol,EP(e[0],e[1],2.6,2.6),1,0);});for(var i=0;i<3;i++){LY(s,sol,tube([ends[i*2],ends[i*2+1]],function(){return 1.3;}).P,0);}
    s.push(arc(p[0],p[1]+sz*0.5,sz*0.8,sz*0.18,0,PI));});
  var line=curve([[RR(R,10,40),RR(R,180,190)],[RR(R,80,120),RR(R,150,170)],[RR(R,180,220),RR(R,182,190)],[RR(R,260,290),RR(R,160,175)]],8);LS(s,sol,line);
  var bg=[],bw=RR(R,22,28),d=1,pl=[];for(var y=4;y<196;y+=bw){pl.push([[4,y],[296,y]]);var g=[];for(var x=4+R()*60;x<296;x+=RR(R,60,110))pl.push([[x,y],[x,y+bw]]);for(var y2=y+5;y2<y+bw-2;y2+=RR(R,6,8)){var w=wave(4,296,y2,0.8,RR(R,40,90),R()*6);if(d<0)w.reverse();A(g,w);d=-d;}pl.push(g);}A(bg,pl);
  return behind(s,bg,sol);});

S('Cornet on a music stand',['Band Practice, Tuesday','Three Valves and a Bell','Second Cornet Part','Silver-Plated','Brass Band Bandroom'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-30,-16),cy=RR(R,128,136);
  var bell=[[cx+f*40,cy-8],[cx+f*60,cy-10],[cx+f*78,cy-20],[cx+f*80,cy+20],[cx+f*62,cy+6],[cx+f*40,cy+2]];LY(s,sol,EP(cx+f*79,cy,4,20),0);clipIn(s,[zz(cx+f*44,cx+f*78,cy-20,cy+20,1.6)],bell);LY(s,sol,bell,0);
  [0,1,2].forEach(function(i){var vx=cx-f*8+f*i*11;LY(s,sol,EP(vx,cy-34,4.5,1.6),0);LY(s,sol,RP(vx-1.4,cy-33,vx+1.4,cy-24),0);var v=RP(vx-4,cy-24,vx+4,cy+12);LY(s,sol,v,0);clipIn(s,[zz(vx+f*1,vx+f*4,cy-24,cy+12,1.2)],v);LY(s,sol,RP(vx-4.5,cy+12,vx+4.5,cy+16),0);});
  var loop1=[[cx+f*40,cy-4],[cx-f*20,cy-4],[cx-f*30,cy-2],[cx-f*34,cy+8],[cx-f*30,cy+18],[cx-f*14,cy+20],[cx+f*30,cy+20],[cx+f*36,cy+26],[cx+f*30,cy+32],[cx-f*4,cy+32]];LY(s,sol,tube(curve(loop1,5),function(){return 2.4;}).P,0);
  var mp=curve([[cx-f*16,cy-4],[cx-f*40,cy-8],[cx-f*58,cy-12]],6);LY(s,sol,tube(mp,function(u){return 2.4-u*0.8;}).P,0);LY(s,sol,EP(cx-f*62,cy-12,3,5),0);
  var sy=cy+44,stool=EP(cx,sy,56,10);LY(s,sol,stool,0);clipIn(s,[rows(cx-56,cx+56,sy-8,sy+8,2.4)],stool);LY(s,sol,[[cx-56,sy],[cx+56,sy],[cx+56,sy+5],[cx-56,sy+5]],0);[-1,1].forEach(function(k){LY(s,sol,RP(cx+k*44-3,sy+5,cx+k*44+3,196),1,90);});
  var mx=cx+f*RR(R,90,110),desk=[[mx-50,40],[mx+50,40],[mx+44,96],[mx-44,96]];var mus=[];for(var k=0;k<5;k++){var y=50+k*9;mus.push(wave(mx-40,mx+40,y,0.01,10,0));for(var j=0;j<5;j++){var nx=mx-36+j*15+RR(R,-3,3),ny=y+RR(R,-3,3);mus.push(EP(nx,ny,1.6,1.2).concat([[nx+1.6,ny],[nx+1.6,ny-6]]));}}
  var o=sol.slice();clipIn(s,mus,desk,o);LY(s,sol,desk,0);LY(s,sol,RP(mx-46,96,mx+46,100),0);LS(s,sol,[[mx,100],[mx,180]]);LS(s,sol,[[mx,170],[mx-26,192]]);LS(s,sol,[[mx,170],[mx+26,192]]);LS(s,sol,[[mx,170],[mx+4,194]]);
  return room(s,R,RR(R,180,184),sol,'diag');});

S('Spinet by a window',['Quills Pluck the Strings','Wing-Shaped, Walnut','Morning Practice','Lid Propped Open','A Pavane by Candle'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,182,186),cx=150+f*RR(R,6,20),ty=RR(R,112,118),w=RR(R,110,118);
  var top=[[cx-w,ty],[cx+w,ty],[cx+w*0.4,ty-30],[cx-w*0.8,ty-36]];if(f<0)top=top.map(function(p){return [2*cx-p[0],p[1]];});
  var lid=[top[3],top[2],[top[2][0]-f*16,ty-74],[top[3][0]+f*8,ty-78]];LY(s,sol,lid,0);var pa=[];for(var i=0;i<5;i++)pa.push(lerp(lid[0],lid[3],0.2+i*0.15),lerp(lid[1],lid[2],0.2+i*0.15));clipIn(s,[pa],lid);LS(s,sol,[lerp(top[3],top[2],0.6),lerp(lid[3],lid[2],0.65)]);
  var str=[];for(var k=0;k<14;k++){var t=k/13;str.push(lerp(lerp(top[0],top[3],0.25),lerp(top[1],top[2],0.1),t),lerp(lerp(top[0],top[3],0.9),lerp(top[1],top[2],0.9),t));}clipIn(s,[str],top);LY(s,sol,top,0);
  var kb=RP(cx-w*0.5,ty,cx+w*0.5,ty+12);var keys=[];for(var x=cx-w*0.5;x<cx+w*0.5;x+=4.4)keys.push([x,ty],[x,ty+12],[x+2.2,ty+12],[x+2.2,ty+5],[x+4.4,ty+5],[x+4.4,ty+12],[x+4.4,ty]);clipIn(s,[zz(cx-w*0.5,cx+w*0.5,ty,ty+12,4.4)],kb);LY(s,sol,kb,0);
  var case_=[[cx-w,ty],[cx+w,ty],[cx+w,ty+22],[cx-w,ty+22]];clipIn(s,[rows(cx-w,cx+w,ty+14,ty+22,2.6)],case_,[kb]);LY(s,sol,case_,0);
  [cx-w+8,cx+w-8,cx-w*0.2].forEach(function(x){LY(s,sol,turned(x,ty+22,fy-4,4),0);LY(s,sol,EP(x,fy-2,5,2.5),0);});LY(s,sol,RP(cx-w+8,fy-30,cx+w-8,fy-27),0);
  var sx=cx-f*RR(R,10,30);var bench=RP(sx-34,ty+30,sx+34,ty+36);LY(s,sol,bench,1.2,0);[sx-30,sx+30].forEach(function(x){LY(s,sol,RP(x-2,ty+36,x+2,fy),0);});
  var wx=cx-f*RR(R,60,90),W=RP(wx-46,14,wx+46,ty-14);var wb=[poly(W),[[wx,14],[wx,ty-14]],[[wx-46,60],[wx+46,60]]];var tr=[];hills(tr,R,ty-40,24,3);clipIn(s,tr,W,sol.slice());wb.push(curve([[wx-58,8],[wx-52,60],[wx-60,ty-10]],6));wb.push(curve([[wx+58,8],[wx+54,60],[wx+62,ty-10]],6));
  behind(s,wb,sol);var o=sol.slice();o.push(RP(wx-62,8,wx+62,ty-10));return room(s,R,fy,o,'stripes');});

S('G-clamps on a workbench',['Glue Up, Leave Overnight','Three Clamps Tight','Edge Joint Drying','Squeeze-Out','Bench Morning'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,120,126),bx=150+f*RR(R,-10,10),bw=RR(R,104,112);
  var n=RI(R,2,3),cl=[];for(var i=0;i<n;i++)cl.push(bx-bw*0.65+i*(bw*1.3/(n-1))+RR(R,-6,6));
  cl.forEach(function(x){var tp=ty-58,bt=ty-6,C=[[x-6,tp],[x+18,tp],[x+18,tp+8],[x+4,tp+8],[x+4,bt-8],[x+18,bt-8],[x+18,bt],[x-6,bt]];
    var scr=RP(x+11,bt-30,x+15,tp+60);var tb=RP(x+3,tp+60,x+23,tp+64);LY(s,sol,tb,0);LY(s,sol,EP(x+13,tp+58,4,2),0);var th=[];for(var y=bt-28;y<tp+58;y+=2.4)th.push([x+11,y],[x+15,y+1.2]);LS(s,sol,th);LY(s,sol,scr,0);LY(s,sol,EP(x+13,bt-30,6,2),0);
    clipIn(s,[zz(x-6,x+4,tp,bt,1.6)],C);LY(s,sol,C,0);});
  var b1=RP(bx-bw,ty-50,bx+bw,ty-30),b2=RP(bx-bw,ty-30,bx+bw,ty-10);[b1,b2].forEach(function(P,j){var gr=[];for(var y=P[0][1]+3;y<P[2][1]-1;y+=3.4)gr.push(wave(bx-bw,bx+bw,y,0.8,RR(R,30,60),R()*6));clipIn(s,[serp(gr)],P,sol.slice());LY(s,sol,P,0);});
  var sq=[];for(var x2=bx-bw;x2<bx+bw;x2+=RR(R,8,14))sq.push([x2,ty-30],[x2+3,ty-27+RR(R,0,2)],[x2+6,ty-30]);LS(s,sol,sq);
  var ts=[bx-f*bw-24,ty];LY(s,sol,[[ts[0]-12,ty],[ts[0]+12,ty],[ts[0]+8,ty-28],[ts[0]-8,ty-28]],1.4,90);LY(s,sol,EP(ts[0],ty-28,8,2.5),0);
  LY(s,sol,RP(4,ty,296,ty+10),0);clipIn(s,[rows(4,296,ty+2,ty+10,2.6)],RP(4,ty,296,ty+10));
  var legs=[RP(20,ty+10,32,196),RP(268,ty+10,280,196)];legs.forEach(function(P){LY(s,sol,P,1.8,90);});LY(s,sol,RP(20,170,280,176),0);
  var bg=[],pb=RP(30,14,270,ty-64);bg.push(rows(30,270,20,ty-66,10));bg.push(poly(pb));
  var tools=[[70,30,'saw'],[150,26,'ham'],[220,28,'sq']];tools.forEach(function(t){if(t[2]==='ham'){bg.push(RP(t[0]-14,t[1],t[0]+14,t[1]+8).concat([[t[0]-14,t[1]]]));bg.push(RP(t[0]-2,t[1]+8,t[0]+2,t[1]+44).concat([[t[0]-2,t[1]+8]]));}else if(t[2]==='sq'){bg.push([[t[0],t[1]],[t[0],t[1]+44],[t[0]+30,t[1]+44],[t[0]+30,t[1]+38],[t[0]+6,t[1]+38],[t[0]+6,t[1]],[t[0],t[1]]]);}else{bg.push([[t[0]-30,t[1]+30],[t[0]+18,t[1]+4],[t[0]+24,t[1]+14],[t[0]-26,t[1]+38],[t[0]-30,t[1]+30]]);}});
  var o=sol.slice();behind(s,bg,o);var wl=[];H(wl,RP(4,4,296,ty-2),RR(R,7,8),90);o.push(pb);behind(s,wl,o);return s;});

S('Mitre box and tenon saw',['Forty-Five Degrees','Picture Frame Corner','Brass Back, Beech Box','Cut on the Line','Sawdust Below'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),mx=150-f*RR(R,10,24),mw=RR(R,82,90),mh=RR(R,30,34),md=RR(R,22,26);
  var ba=-f*RR(R,0.12,0.2),sp=[mx+f*8,ty-mh-4];function T(P){return rot(P,sp[0],sp[1],ba);}
  var blade=T([[sp[0]-f*70,sp[1]-26],[sp[0]+f*60,sp[1]-26],[sp[0]+f*60,sp[1]+4],[sp[0]-f*70,sp[1]+4]]);var back=T(RP(sp[0]-70,sp[1]-30,sp[0]+60,sp[1]-24).map(function(p){return [f>0?p[0]:2*sp[0]-p[0],p[1]];}));
  var h0=T([[sp[0]-f*70,sp[1]-30]])[0],hd=T([[sp[0]-f*70,sp[1]-36],[sp[0]-f*104,sp[1]-44],[sp[0]-f*112,sp[1]-30],[sp[0]-f*108,sp[1]+6],[sp[0]-f*90,sp[1]+14],[sp[0]-f*70,sp[1]+12]]);
  var hole=T(blob([[sp[0]-f*80,sp[1]-24],[sp[0]-f*98,sp[1]-30],[sp[0]-f*102,sp[1]-12],[sp[0]-f*92,sp[1]+2],[sp[0]-f*82,sp[1]-4]],4));LY(s,sol,hole,0);clipIn(s,[hatch(hd,1.6,f*30)],hd,[hole]);LY(s,sol,hd,0);
  [0.3,0.6].forEach(function(t){var p=lerp(T([[sp[0]-f*104,sp[1]-30]])[0],T([[sp[0]-f*80,sp[1]+8]])[0],t);LY(s,sol,EP(p[0],p[1],2,2),0);});
  LY(s,sol,back,1.1,0);var teeth=[];for(var x=-70;x<60;x+=2.4)teeth.push([sp[0]+f*x,sp[1]+4],[sp[0]+f*(x+1.2),sp[1]+6.5]);LS(s,sol,T(teeth));LY(s,sol,blade,0);
  var mould=[[mx-mw-40,ty-mh+6],[mx+mw+40,ty-mh+6],[mx+mw+40,ty-mh+14],[mx-mw-40,ty-mh+14]];LY(s,sol,mould,0);clipIn(s,[rows(mx-mw-40,mx+mw+40,ty-mh+8,ty-mh+14,2.2)],mould);LY(s,sol,[[mx-mw-40,ty-mh+6],[mx-mw-40-8,ty-mh+1],[mx-mw-40-8,ty-mh+9],[mx-mw-40,ty-mh+14]],0);
  var fr=RP(mx-mw,ty-mh,mx+mw,ty);var sl=[];[-0.5,0,0.5].forEach(function(t){var x=mx+t*mw;sl.push([[x-2,ty-mh],[x-2+(t?t*14:0),ty-mh+16]]);});clipIn(s,sl.concat([rows(mx-mw,mx+mw,ty-mh+20,ty,4)]),fr);LY(s,sol,fr,0);
  var tp=[[mx-mw,ty-mh],[mx-mw+md,ty-mh-md*0.5],[mx+mw+md,ty-mh-md*0.5],[mx+mw,ty-mh]];LY(s,sol,tp,0);var sd=[[mx+mw,ty-mh],[mx+mw+md,ty-mh-md*0.5],[mx+mw+md,ty-md*0.5],[mx+mw,ty]];LY(s,sol,sd,1.4,90);
  var dust=[];for(var i=0;i<16;i++){var dx=mx+RR(R,-mw,mw),dy=ty+RR(R,2,14);dust.push([dx,dy],[dx+1.5,dy-0.6]);}LS(s,sol,dust);var pen=[mx+f*mw*0.7,ty+18];LY(s,sol,[[pen[0]-30,pen[1]],[pen[0]+24,pen[1]-3],[pen[0]+30,pen[1]-1],[pen[0]+24,pen[1]+1],[pen[0]-30,pen[1]+3]],1,0);
  var bg=[];tableS(bg,R,ty-6,pick(R,['stripes','diag']));return behind(s,bg,sol);});

S('Guinea pigs in a hutch',['Wheek at the Fridge Door','Two in the Straw','Dandelion Leaves','Rosette and Tortoiseshell','Teatime in the Garden'],function(R){
  var s=[],sol=[],f=sgn(R),hx=150+f*RR(R,10,30),gy=RR(R,176,180),hw=RR(R,92,100),hb=gy-RR(R,30,36),ht=hb-RR(R,70,78);
  function gp(x,b,sz,dir){var P=blob([[x-sz*1.3*dir,b-sz*0.2],[x-sz*1.3*dir,b-sz*0.8],[x-sz*0.6*dir,b-sz*1.2],[x+sz*0.4*dir,b-sz*1.15],[x+sz*1.2*dir,b-sz*0.8],[x+sz*1.45*dir,b-sz*0.35],[x+sz*1.1*dir,b],[x-sz*0.9*dir,b]],5);
    LY(s,sol,EP(x+sz*1.2*dir,b-sz*0.55,1.4,1.4),0);LY(s,sol,EP(x+sz*0.75*dir,b-sz*0.75,2.2,2.2),1,0);LY(s,sol,[[x+sz*0.4*dir,b-sz*1.1],[x+sz*0.3*dir,b-sz*1.45],[x+sz*0.05*dir,b-sz*1.15]],0);
    var patch=blob([[x-sz*0.2*dir,b-sz*1.15],[x-sz*1.0*dir,b-sz*0.9],[x-sz*1.1*dir,b-sz*0.3],[x-sz*0.3*dir,b-sz*0.5]],3);clipIn(s,[hatch(patch,1.4,40)],P);s.push(scallopOutline(patch.slice(0,patch.length)));LY(s,sol,P,0);s.push(furT(P.slice(0,Math.floor(P.length*0.5)),3,1.6));return P;}
  var g1=[hx-f*hw*0.4,gy+RR(R,4,8)];gp(g1[0],g1[1]+0,RR(R,22,25),-f);var lf2=[];for(var i=0;i<3;i++){var b=[g1[0]-f*RR(R,30,44),g1[1]],a=-PI/2+(i-1)*0.6;lf(s,sol,b,[b[0]+Math.cos(a)*18,b[1]+Math.sin(a)*14],4,0,0);}
  var door=RP(hx-hw+8,ht+8,hx+4,hb-6),g2=[hx-hw*0.45,hb-6];var mesh=[rows(hx-hw+8,hx+4,ht+8,hb-6,4),serpV(hx-hw+8,hx+4,ht+8,hb-6,4)];var o=sol.slice();
  clipIn(s,mesh,door,o);LY(s,sol,door,0);var gs=[];var tg=[];var tmp=[],ts=[];LY(tmp,ts,[[0,0],[1,0],[1,1]],0);
  var inner=[];(function(){var ss=[],so=[];var P=blob([[g2[0]-18,g2[1]],[g2[0]-18,g2[1]-12],[g2[0]-6,g2[1]-18],[g2[0]+12,g2[1]-16],[g2[0]+20,g2[1]-6],[g2[0]+16,g2[1]]],5);ss.push(poly(P));H(ss,P,2,30);ss.push(circle(g2[0]+12,g2[1]-10,1.6));ss.push(fringe(g2[0]-30,g2[0]+30,g2[1],-5,2,R));clipIn(s,ss,door,o);})();
  var rp=RP(hx+8,ht+8,hx+hw-8,hb-6);LY(s,sol,rp,0);clipIn(s,[zz(hx+8,hx+hw-8,ht+8,hb-6,5)],rp);
  var body=RP(hx-hw,ht,hx+hw,hb);LY(s,sol,body,0);var roof=[[hx-hw-8,ht],[hx-hw-4,ht-14],[hx+hw+4,ht-24],[hx+hw+8,ht-10]];LY(s,sol,roof,1.8,f*10);
  [hx-hw+6,hx+hw-6].forEach(function(x){LY(s,sol,RP(x-4,hb,x+4,gy),1.4,90);});
  var bg=[];gnd(bg,R,gy,RR(R,3.8,4.4),RR(R,-6,6));bg.push(tufts(4,296,gy,4,R));var fy=gy-RR(R,60,70);var fen=[];for(var x=4;x<296;x+=RR(R,10,12))fen.push([x,gy],[x,fy],[x+2,fy-4],[x+4,fy],[x+4,gy]);bg.push(fen);bg.push([[4,fy+10],[296,fy+10]]);bg.push([[4,gy-14],[296,gy-14]]);
  return fin2(s,R,bg,sol,fy-4);});

S('Crested tit on a pine twig',['Punk in the Pines','Speckled Crest Up','Caledonian Forest','Needles and a Cone','Small, Loud, Busy'],function(R){
  var s=[],sol=[],f=sgn(R),x=150+f*RR(R,-10,10),b=RR(R,108,116),sz=RR(R,23,26);
  var cr=[];var hc=[x+f*sz*0.95,b-sz*1.2-sz*0.75];for(var i=0;i<7;i++){var t=i/6,p=[hc[0]-f*sz*0.5+f*t*sz*0.7,hc[1]-sz*0.3];cr.push(p,[p[0]-f*4,p[1]-sz*0.8+t*sz*0.5]);}LS(s,sol,cr);
  var body=birdS(s,sol,R,x,b,sz,f,{bl:0.35,wg:2.6});clipIn(s,[[[hc[0]-f*2,hc[1]+2],[hc[0]+f*sz*0.35,hc[1]+sz*0.25],[hc[0]+f*sz*0.1,hc[1]+sz*0.5],[hc[0]-f*sz*0.4,hc[1]+sz*0.55]]],EP(hc[0],hc[1],sz*0.5,sz*0.5));
  var bx0=150-f*150,tw=curve([[bx0,b+6],[x-f*20,b+2],[x+f*30,b+4],[x+f*110,b-12]],8);bough(s,sol,R,tw,4,2,2);
  var nd=[];for(var k=6;k<tw.length-2;k+=3){var p2=tw[k],n=RI(R,3,4);for(var j=0;j<n;j++){var a=-PI/2+RR(R,-1.4,1.4),L=RR(R,12,18);nd.push(p2,[p2[0]+Math.cos(a)*L,p2[1]+Math.sin(a)*L+(a>-PI/2?6:0)],p2);}}var o=sol.slice();behind(s,[nd],o);
  var cx2=x-f*RR(R,50,70),cy2=b+30;var cone=blob([[cx2-10,b+6],[cx2+10,b+6],[cx2+12,b+26],[cx2,b+44],[cx2-12,b+26]],5);LY(s,sol,cone,0);clipIn(s,[scallopRows(cx2-14,cx2+14,b+10,b+44,5,3)],cone);
  var bg=[],d=1;for(var i2=0;i2<RI(R,4,6);i2++){var tx=RR(R,10,290),w=RR(R,7,14);bg.push([[tx,4],[tx,196]]);bg.push([[tx+w,4],[tx+w,196]]);bg.push(zz(tx,tx+w,4,196,RR(R,6,9)));}
  for(var j2=0;j2<3;j2++){var by=RR(R,20,190),bx=RR(R,10,280);bg.push([[bx,by],[bx+RR(R,30,60)*sgn(R),by-RR(R,4,12)]]);}
  var o2=sol.slice();behind(s,bg,o2);var mist=[];H(mist,RP(4,4,296,196),RR(R,6.5,7.5),0);var tr=[];bg.forEach(function(st){if(st.length===2)tr.push(st);});return behind(s,mist,o2);});

S('Turnstones on the tideline',['Flipping Wrack','Tortoiseshell Backs','Low Water Gang','Orange Legs, Busy','Wrack and Pebbles'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,146,152),n=RI(R,3,4);
  var xs=[];for(var i=0;i<n;i++)xs.push(40+i*(220/(n-1))+RR(R,-10,10));xs.forEach(function(x,i){var b=gy+RR(R,4,20),sz=RR(R,16,19),dir=R()<0.7?f:-f;
    var body=birdS(s,sol,R,x,b,sz,dir,{bl:0.3,wg:1.9});var pat=[[x+dir*sz*0.6,b-sz*1.6],[x+dir*sz*0.2,b-sz*1.2],[x+dir*sz*1.0,b-sz*1.0]];LS(s,sol,pat);});
  var wr=[];for(var x=4;x<296;x+=RR(R,6,10)){var y=gy+RR(R,22,28);wr.push([x,y],[x+2,y-RR(R,3,7)],[x+4,y+1],[x+6,y-RR(R,2,5)]);}LS(s,sol,wr);
  for(var j=0;j<RI(R,6,9);j++){var px=RR(R,10,290),py=RR(R,gy+30,190),r=RR(R,4,9);LY(s,sol,EP(px,py,r,r*0.6),R()<0.5?1.4:0,40);}
  var rk=[];rocks(rk,[],R,4,296,gy+4,RR(R,16,24),RI(R,5,7));var o=sol.slice();behind(s,rk,o);
  var bg=[];sandFlat(bg,R,gy+28);bg.push([[4,gy-30],[296,gy-30]]);bg.push(waterS(R,4,296,gy-26,gy+2,4.5,1));
  var hl=[];hills(hl,R,gy-32,RR(R,10,18),0);A(bg,hl);return fin2(s,R,bg,sol,gy-34);});

S('Blue-footed booby',['Show Me Your Feet','Courtship Strut','Galápagos Rock','Bright Blue, Webbed','Dagger Bill'],function(R){
  var s=[],sol=[],f=sgn(R),x=150+f*RR(R,-20,0),gy=RR(R,168,174),H0=RR(R,110,118);
  var ft=[[x-26,gy],[x+26,gy]];ft.forEach(function(p,i){var dir=i?1:-1,W=[[p[0]-14,gy],[p[0]-8,gy-6],[p[0]-2,gy-8],[p[0]+4,gy-6],[p[0]+14,gy],[p[0]+8,gy+3],[p[0],gy+1],[p[0]-8,gy+3]];LY(s,sol,W,0);s.push([[p[0],gy-8],[p[0]-10,gy],[p[0],gy-8],[p[0],gy+1],[p[0],gy-8],[p[0]+10,gy]]);});
  [-14,14].forEach(function(k){LY(s,sol,RP(x+k-3,gy-30,x+k+3,gy-7),0);});
  var hy=gy-H0,head=EP(x+f*6,hy,15,13);var bill=[[x+f*14,hy-4],[x+f*58,hy+6],[x+f*16,hy+8]];LY(s,sol,bill,0);s.push([[x+f*16,hy+3],[x+f*52,hy+6]]);LY(s,sol,EP(x+f*10,hy-3,3,3),1,0);
  clipIn(s,[hatch(head,1.6,f*30)],head,sol.slice());LY(s,sol,head,0);var neck=[[x-10,hy+8],[x+18,hy+8],[x+20,hy+40],[x-16,hy+40]];clipIn(s,[hatch(neck,1.8,f*30)],neck);LY(s,sol,neck,0);
  var bod=blob([[x-34,gy-30],[x-38,gy-60],[x-26,hy+40],[x+26,hy+40],[x+36,gy-60],[x+30,gy-30],[x,gy-22]],5);var wing=blob([[x-f*36,hy+46],[x-f*10,hy+44],[x+f*8,gy-50],[x-f*20,gy-26],[x-f*52,gy-14],[x-f*44,gy-40]],5);
  clipIn(s,[scallopRows(x-60,x+10,hy+46,gy-14,6,3)],wing);LY(s,sol,wing,0);LY(s,sol,bod,0);
  var bg=[],rk=[[4,gy-10],[60,gy-18],[140,gy-12],[230,gy-20],[296,gy-8],[296,196],[4,196]];bg.push(rk.slice(0,5));H(bg,rk,RR(R,3,3.6),RR(R,25,40));
  var guano=[];for(var i=0;i<20;i++){var gx=RR(R,10,290),gy2=RR(R,gy,192);guano.push(EP(gx,gy2,RR(R,1,2.5),1).concat([[gx+1,gy2]]));}
  return seaG(s,R,sol,RR(R,100,110),bg);});

S('Shield bug on a leaf',['Green Armour','Hawthorn Shieldbug','Six Legs, One Shield','Stink and Shine','Close Up, Late Summer'],function(R){
  var s=[],sol=[],cx=150+RR(R,-16,16),cy=RR(R,90,96),a=RR(R,-0.4,0.4),sc=RR(R,1.55,1.7);function T(P){return rot(M(P,cx,cy,sc,1),cx,cy,a);}
  var sh=T([[0,-30],[22,-24],[30,-6],[24,24],[0,50],[-24,24],[-30,-6],[-22,-24]]);var pro=T([[-24,-24],[24,-24],[30,-8],[-30,-8]]);var scut=T([[-16,-6],[16,-6],[0,34]]);
  var hd=T([[-8,-30],[8,-30],[6,-42],[-6,-42]]);var ant=[T([[-4,-42],[-12,-58],[-22,-70],[-26,-84]]),T([[4,-42],[12,-58],[22,-70],[26,-84]])];ant.forEach(function(A1){LS(s,sol,A1);});
  var legs=[[-26,-14,-46,-10,-54,-30],[-28,4,-50,10,-60,-2],[-22,22,-44,40,-52,56],[26,-14,46,-10,54,-30],[28,4,50,10,60,-2],[22,22,44,40,52,56]];legs.forEach(function(l){LS(s,sol,T([[l[0],l[1]],[l[2],l[3]],[l[4],l[5]]]));});
  LY(s,sol,hd,1,90);clipIn(s,[hatch(scut,1.6,a*57+90)],scut);LY(s,sol,scut,0);clipIn(s,[hatch(pro,2.2,0)],pro);LY(s,sol,pro,0);
  var memb=T([[-18,26],[18,26],[0,50]]);clipIn(s,[hatch(memb,1.2,30)],memb);var dots=[];for(var i=0;i<14;i++){var p=T([[RR(R,-24,24),RR(R,-6,24)]])[0];dots.push(EP(p[0],p[1],0.8,0.8).concat([[p[0]+0.8,p[1]]]));}clipIn(s,dots,sh,[scut]);clipIn(s,[hatch(sh,2.4,a*57+20)],sh,[scut,pro,memb]);LY(s,sol,sh,0);
  var lf0=[RR(R,10,30),RR(R,170,190)],lf1=[RR(R,270,292),RR(R,10,30)],lw=RR(R,92,100);var L=lens(lf0,lf1,lw);var vein=[lf0,lf1];var o=sol.slice();
  var vs=[];for(var t=0.14;t<0.9;t+=0.15){var p=lerp(lf0,lf1,t),dx=lf1[0]-lf0[0],dy=lf1[1]-lf0[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,w=lw*Math.sin(t*PI)*0.9;vs.push(curve([p,[p[0]+nx*w*0.5+dx/l*14,p[1]+ny*w*0.5+dy/l*14],[p[0]+nx*w+dx/l*30,p[1]+ny*w+dy/l*30]],5));vs.push(curve([p,[p[0]-nx*w*0.5+dx/l*14,p[1]-ny*w*0.5+dy/l*14],[p[0]-nx*w+dx/l*30,p[1]-ny*w+dy/l*30]],5));}
  vs.push(vein);clipIn(s,vs,L,o);var sha=[];clipIn(s,[hatch(L,RR(R,6.5,7.5),RR(R,20,70))],L,o);LY(s,sol,L,0);
  var bg=[];H(bg,RP(4,4,296,196),RR(R,9,10),0);return behind(s,bg,sol);});

S('Bush cricket on a stem',['Long Antennae','Speckled Bush Cricket','Night Song in the Hedge','Hind Legs Folded','Sword-Tailed'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-6,6),cy=RR(R,98,104);
  var stem=curve([[150-f*RR(R,140,146),cy+70],[cx-f*40,cy+30],[cx+f*20,cy+24],[cx+f*146,cy-10]],8);
  var hd=[cx+f*46,cy-6];var ant=curve([[hd[0]+f*6,hd[1]-8],[hd[0]+f*30,hd[1]-50],[hd[0]-f*20,hd[1]-90],[hd[0]-f*120,hd[1]-96]],8);LS(s,sol,ant);var ant2=curve([[hd[0]+f*8,hd[1]-6],[hd[0]+f*50,hd[1]-40],[hd[0]+f*80,hd[1]-80],[hd[0]+f*90,hd[1]-92]],8);LS(s,sol,ant2);
  var head=EP(hd[0],hd[1],11,13);LY(s,sol,EP(hd[0]+f*2,hd[1]-4,3,3),1,0);s.push(curve([[hd[0]+f*6,hd[1]+8],[hd[0]+f*4,hd[1]+14]],2));LY(s,sol,head,0);
  var pr=[[hd[0]-f*8,hd[1]-10],[hd[0]-f*34,hd[1]-12],[hd[0]-f*36,hd[1]+12],[hd[0]-f*6,hd[1]+12]];LY(s,sol,pr,0);clipIn(s,[zz(hd[0]-f*34,hd[0]-f*8,hd[1]-12,hd[1]+12,3)],pr);
  var hl=[[cx-f*4,cy+2],[cx-f*56,cy-38],[cx-f*64,cy-34],[cx-f*10,cy+10]];var tib=[[cx-f*58,cy-36],[cx-f*20,cy+22]];LS(s,sol,tib);LY(s,sol,hl,0);clipIn(s,[hatch(hl,1.8,f*-35)],hl);
  var body=blob([[cx+f*16,cy-8],[cx-f*20,cy-10],[cx-f*58,cy-6],[cx-f*72,cy+2],[cx-f*56,cy+12],[cx-f*10,cy+12],[cx+f*16,cy+10]],5);var ov=curve([[cx-f*64,cy+6],[cx-f*90,cy+2],[cx-f*110,cy-10]],5);LY(s,sol,tube(ov,function(u){return 2.4*(1-u*0.6);}).P,0);
  clipIn(s,[rows(cx-90,cx+30,cy-8,cy+12,3)],body);LY(s,sol,body,0);
  [[cx+f*20,cy+8,cx+f*30,cy+22],[cx+f*4,cy+10,cx+f*2,cy+24],[cx-f*14,cy+10,cx-f*26,cy+24]].forEach(function(l){LS(s,sol,[[l[0],l[1]],[l[2],l[3]],[l[2]+f*4,l[3]+2]]);});
  bough(s,sol,R,stem,3,2.2,1.8);var lv=[];for(var k=0;k<4;k++){var p=stem[RI(R,8,stem.length-8)],a=-PI/2+RR(R,-1.2,1.2);lf(s,sol,p,[p[0]+Math.cos(a)*40,p[1]+Math.sin(a)*40],6,1.8,a*57+60);}
  var bg=[];for(var i=0;i<RI(R,9,12);i++){var x=RR(R,8,292),h=RR(R,90,180);bg.push(curve([[x,196],[x+RR(R,-10,10),196-h*0.5],[x+RR(R,-30,30),196-h]],5));}var o=sol.slice();behind(s,bg,o);var mi=[];H(mi,RP(4,4,296,196),RR(R,6.5,7.5),0);return behind(s,mi,o);});

S('Cuckoo on a fence post',['Two Notes Across the Valley','April Arrival','Barred Like a Hawk','Calling from the Post','Heard Before Seen'],function(R){
  var s=[],sol=[],f=sgn(R),x=150+f*RR(R,-14,0),py=RR(R,104,110),sz=RR(R,28,31);
  var tail=[[x-f*sz*1.2,py-sz*1.2],[x-f*sz*3.2,py-sz*0.2],[x-f*sz*3.1,py+sz*0.3],[x-f*sz*1.0,py-sz*0.6]];LY(s,sol,tail,0);var tsp=[];for(var i=0;i<5;i++){var p=lerp([x-f*sz*1.4,py-sz*0.9],[x-f*sz*2.9,py],i/4);tsp.push(EP(p[0],p[1],1.4,1.4).concat([[p[0]+1.4,p[1]]]));}clipIn(s,tsp,tail);
  var hc=[x+f*sz*1.1,py-sz*2.1];var bill=[[hc[0]+f*sz*0.35,hc[1]-2],[hc[0]+f*sz*1.0,hc[1]+1],[hc[0]+f*sz*0.35,hc[1]+5]];LY(s,sol,bill,0);LY(s,sol,EP(hc[0]+f*sz*0.1,hc[1]-2,2.6,2.6),1,0);
  var head=EP(hc[0],hc[1],sz*0.45,sz*0.42);clipIn(s,[hatch(head,2,0)],head,sol.slice());LY(s,sol,head,0);
  var body=blob([[x+f*sz*1.3,py-sz*1.6],[x+f*sz*0.6,py-sz*2.1],[x-f*sz*0.8,py-sz*1.6],[x-f*sz*1.5,py-sz*0.9],[x-f*sz*0.6,py-sz*0.2],[x+f*sz*0.6,py-sz*0.2],[x+f*sz*1.3,py-sz*0.8]],5);
  var wing=blob([[x+f*sz*0.6,py-sz*1.7],[x-f*sz*0.6,py-sz*1.6],[x-f*sz*1.9,py-sz*0.6],[x-f*sz*0.4,py-sz*0.6]],4);LY(s,sol,wing,0);clipIn(s,[hatch(wing,1.6,f*20)],wing);
  var bars=[];for(var y=py-sz*1.4;y<py-sz*0.2;y+=3.2)bars.push(wave(x-sz*1.6,x+sz*1.6,y,0.8,6,y));clipIn(s,[serp(bars)],body,sol.slice());LY(s,sol,body,0);
  LS(s,sol,[[x,py-sz*0.3],[x-2,py]]);LS(s,sol,[[x+f*8,py-sz*0.3],[x+f*6,py]]);
  var post=RP(x-12,py,x+12,196);LY(s,sol,EP(x,py,12,3),0);clipIn(s,[zz(x+f*2,x+f*12,py,196,1.8)],post);LY(s,sol,post,0);
  var gy=RR(R,160,166),bg=[];gnd(bg,R,gy);var wires=[gy-50,gy-26];wires.forEach(function(y){bg.push(curve([[4,y+4],[x,y],[296,y+4]],6));});
  for(var x2=x-140;x2<300;x2+=70){if(Math.abs(x2-x)<20)continue;if(x2>8&&x2<292)bg.push(RP(x2-4,gy-60,x2+4,gy).concat([[x2-4,gy-60]]));}hills(bg,R,gy-2,RR(R,24,34),3.2);
  return fin2(s,R,bg,sol,gy-4);});

S('Peony in full bloom',['Heavy-Headed in June','Ruffled to the Middle','Ants on the Bud','Petals by the Hundred','Bowl of Pink'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,0),cy=RR(R,80,88),r=RR(R,52,56);
  var core=scallop(cx,cy-r*0.1,r*0.28,r*0.22,9,0.25);core.pop();LY(s,sol,core,0);clipIn(s,[spiral(cx,cy-r*0.1,0.5,r*0.22,3)],core);
  for(var k=1;k<=4;k++){var rr=r*(0.28+k*0.18),P=scallop(cx,cy-r*0.1+k*2,rr,rr*0.78,RI(R,7,10)+k,0.14+k*0.02);P.pop();var ins=[];for(var i=0;i<RI(R,5,8);i++){var a=R()*TAU;ins.push(arc(cx+Math.cos(a)*rr*0.5,cy+Math.sin(a)*rr*0.4,rr*0.4,rr*0.2,a-0.6,a+0.6));}clipIn(s,ins,P,sol.slice());if(k>=3)clipIn(s,[hatch(P,k===4?2.4:3.2,f*50)],P,sol.slice());LY(s,sol,P,0);}
  var bud=[cx-f*r*1.4,cy+r*0.3];LY(s,sol,EP(bud[0],bud[1],14,16),0);clipIn(s,[hatch(EP(bud[0],bud[1],14,16),2,40)],EP(bud[0],bud[1],14,16));
  var stem=curve([[cx,cy+r*0.6],[cx+f*6,cy+r*1.4],[cx-f*4,196]],6);var st2=curve([[bud[0],bud[1]+14],[bud[0]+f*10,cy+r*1.4],[cx-f*4,180]],6);LS(s,sol,st2);LY(s,sol,tube(stem,function(){return 2.2;}).P,0);
  var lv=[[cx-f*4,150,-1],[cx-f*4,168,1],[cx,130,1],[cx,175,-1],[cx-f*30,160,-1]];lv.forEach(function(q){var a=q[2]>0?RR(R,-0.6,-0.1):PI+RR(R,0.1,0.6),L=RR(R,44,56),p1=[q[0]+Math.cos(a)*L,q[1]+Math.sin(a)*L*0.7];var P=lens([q[0],q[1]],p1,RR(R,9,11));LY(s,sol,P,2,a*57+70);s.push([[q[0],q[1]],p1]);var m=lerp([q[0],q[1]],p1,0.5);s.push([m,[m[0]+Math.cos(a+0.6)*8,m[1]+Math.sin(a+0.6)*8]]);});
  var bg=[];gnd(bg,R,178,RR(R,4,5),0);for(var i2=0;i2<RI(R,3,5);i2++)bush(bg,[],R,RR(R,10,290),178,RR(R,20,30),RR(R,30,50),2.6);var wl=wall([],R,4,296,140,24,10);bg.push(wl);return fin2(s,R,bg,sol,116);});

S('Avalanche below the peaks',['Slab Release','White Wave Down','The Cornice Gave Way','Powder Cloud','Valley Holds Its Breath'],function(R){
  var s=[],sol=[],f=sgn(R),hz=RR(R,128,136);
  var sx=150+f*RR(R,-10,20),cl=[];var pts=[[sx-f*80,hz+6],[sx-f*90,hz-24],[sx-f*70,hz-44],[sx-f*40,hz-50],[sx-f*20,hz-72],[sx+f*10,hz-74],[sx+f*20,hz-56],[sx+f*44,hz-40],[sx+f*54,hz-14],[sx+f*46,hz+6]];
  var cloud=scallopOutline(blob(pts,6));var CP=blob(pts,6);LY(s,sol,CP,0);s.push(scallopOutline(CP));clipIn(s,[hatch(CP,2.2,f*-20)],CP.filter(function(q){return q[1]>hz-26;}).concat([]).length>3?CP:CP,[blob(pts.map(function(q){return [q[0],q[1]-16];}),6)]);var inner=[];for(var i=0;i<6;i++){var c=[sx+RR(R,-40,30),hz+RR(R,-50,-4)];inner.push(arc(c[0],c[1],RR(R,10,16),RR(R,6,10),PI*1.1,PI*1.9));}clipIn(s,inner,CP);
  var pk0=[];var pk=peaks(pk0,R,hz,RR(R,96,112),RI(R,3,4),2.6);var o=sol.slice();behind(s,pk0,o);var flow=[[sx-f*40,hz-50],[sx+f*20,hz-60],[sx+f*60,20],[sx+f*30,24]];var fz=[];for(var j=0;j<8;j++)fz.push(lerp(flow[0],flow[3],j/7),lerp(flow[1],flow[2],j/7));clipIn(s,[fz],pk.concat([[296,hz],[4,hz]]),o);pk=pk.concat([[296,hz],[4,hz]]);
  var bg=[];bg.push([[4,hz],[296,hz]]);var sn=[],d=1;for(var y=hz+5;y<196;y+=RR(R,4.5,6),d=-d){var w=wave(4,296,y,1.2,RR(R,50,80),R()*6);if(d<0)w.reverse();sn.push(w);}A(bg,sn);
  for(var p=0;p<RI(R,9,12);p++)pineT(bg,RR(R,10,290),RR(R,hz+16,190),RR(R,0.9,1.5),1.8);
  return fin2(s,R,bg,sol.concat([pk]),hz);});

S('Whirlpool in a strait',['The Pull at Mid-Flood','Strait Water Turning','Eye of the Tide','Fishermen Keep Clear','Spinning Sea'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),cy=RR(R,118,126),rx=RR(R,96,104),k=0.36;
  var sp=spiral(cx,cy,2,rx,RR(R,9,10),R()*TAU).map(function(p){return [p[0],cy+(p[1]-cy)*k];});var eye=EP(cx,cy,10,4);LY(s,sol,eye,1,0);LS(s,sol,sp);
  var foam=[];for(var i=0;i<26;i++){var a=i/26*TAU,r=rx*RR(R,0.6,1);foam.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r*k]);}var bt=[cx+f*rx*0.9,cy-rx*k*0.6];
  var boat=[[bt[0]-14,bt[1]],[bt[0]+14,bt[1]],[bt[0]+10,bt[1]+5],[bt[0]-10,bt[1]+5]];LY(s,sol,boat,1,0);LS(s,sol,[[bt[0],bt[1]],[bt[0],bt[1]-22]]);LY(s,sol,[[bt[0]+1,bt[1]-21],[bt[0]+1,bt[1]-3],[bt[0]+12,bt[1]-3]],0);
  var cL=[[4,60],[40,66],[70,90],[60,130],[30,170],[4,190]],cR=[[296,50],[250,58],[226,80],[236,120],[262,160],[296,176]];if(f<0){var t=cL;cL=cR.map(function(p){return [300-p[0],p[1]];});cR=t.map(function(p){return [300-p[0],p[1]];});}
  [cL,cR].forEach(function(C){var full=C.concat([[C[0][0],C[C.length-1][1]]]);LS(s,sol,C);clipIn(s,[hatch(full,RR(R,2.6,3.2),RR(R,60,80))],full);var cr=[];for(var i2=1;i2<C.length-1;i2++)cr.push([C[i2],[C[0][0]+(C[i2][0]-C[0][0])*0.3,C[i2][1]+RR(R,-6,6)]]);clipIn(s,cr,full);sol.push(full);});
  var fl=[];for(var j=0;j<4;j++){var a1=R()*TAU;fl.push(arc(cx,cy,rx*RR(R,1.02,1.12),rx*k*RR(R,1.02,1.12),a1,a1+RR(R,0.8,1.6)));}fl.forEach(function(st){LS(s,sol,st);});
  var bg=[];bg.push([[4,56],[296,56]]);var w=[];for(var y=60;y<196;y+=RR(R,5,6)){var ww=wave(4,296,y,1.1,RR(R,12,20),R()*6);w.push(ww);}bg.push(serp(w));var wh=EP(cx,cy,rx+6,(rx+6)*k);var o=sol.slice();o.push(wh);behind(s,bg,o);
  var hl=[];hills(hl,R,56,RR(R,14,22),0);behind(s,hl,sol);return sky2(s,R,54,sol);});

S('Tidal bore up a river',['The Wave Comes Upstream','Spring Tide Surge','Bank to Bank','River Running Backwards','Watchers on the Bank'],function(R){
  var s=[],sol=[],vx=RR(R,130,170),hz=RR(R,78,86);
  function bank(y,k){var t=(y-hz)/(196-hz);return vx+k*(6+150*t);}
  var by=RR(R,132,142),crest=[];for(var x=bank(by,-1)-10;x<=bank(by,1)+10;x+=3)crest.push([x,by-RR(R,2,5)]);var face=crest.concat([[bank(by,1)+10,by+10],[bank(by,-1)-10,by+10]]);
  var fz=[];for(var x2=bank(by,-1)-10;x2<bank(by,1)+10;x2+=RR(R,5,8))fz.push(arc(x2+3,by+1,3,3,PI,TAU));clipIn(s,[hatch(face,3.4,75)],face);var curl=[];for(var x5=bank(by,-1)-8;x5<bank(by,1)+8;x5+=RR(R,7,10))A(curl,arc(x5+4,by-2,4.5,4,PI,TAU*0.95));LS(s,sol,curl);LY(s,sol,face,0);var fm=[];for(var x6=bank(by,-1);x6<bank(by,1);x6+=RR(R,9,14))fm.push(EP(x6,by+14+RR(R,0,6),RR(R,3,6),1.4).concat([[x6+3,by+14]]));fm.forEach(function(e){LS(s,sol,e);});
  var wbk=[];for(var y=hz;y<196;y+=2){}var L=[],Rt=[];for(var y2=hz;y2<=196;y2+=4){L.push([bank(y2,-1),y2]);Rt.push([bank(y2,1),y2]);}
  var LB=[[4,hz-4]].concat(L).concat([[4,196]]),RB=[[296,hz-4]].concat(Rt).concat([[296,196]]);[LB,RB].forEach(function(P){LS(s,sol,P.slice(1,-1));clipIn(s,[hatch(P,RR(R,4,5),RR(R,10,30)*sgn(R))],P);sol.push(P);});
  var tr=[];for(var i=0;i<RI(R,5,7);i++){var side=i%2?1:-1,y3=RR(R,hz-2,hz+30),x3=side<0?RR(R,10,bank(y3,-1)-20):RR(R,bank(y3,1)+20,290);if(x3<10||x3>290)continue;treeR(tr,R,x3,y3,RR(R,6,10)+(y3-hz)*0.12,2.2);}behind(s,tr,[]);
  var bg=[],w=[];for(var y4=hz+2;y4<196;y4+=2+(y4-hz)*0.05){if(Math.abs(y4-by)<8)continue;w.push([[bank(y4,-1),y4],[bank(y4,1),y4]]);}bg.push(serp(w));var hl=[];hills(hl,R,hz-2,RR(R,12,20),3.4);A(bg,hl);
  return fin2(s,R,bg,sol,hz-4);});

S('Conkers in their cases',['Split Open, Polished','First of the Autumn','On a String by Monday','Mahogany Shine','Under the Chestnut'],function(R){
  var s=[],sol=[],n=RI(R,3,4),pos=[[RR(R,70,100),RR(R,110,130)],[RR(R,150,180),RR(R,130,150)],[RR(R,220,250),RR(R,100,120)],[RR(R,120,150),RR(R,70,90)]].slice(0,n);
  pos.forEach(function(p,i){var r=RR(R,18,22),cs=i%2===0;if(cs){var cn=[p[0]+RR(R,-6,6),p[1]-4];var nut=EP(cn[0],cn[1],r*0.8,r*0.72);LY(s,sol,nut,0);s.push(arc(cn[0]+r*0.1,cn[1]+r*0.2,r*0.4,r*0.25,0.2,2.6));clipIn(s,[hatch(nut,1.3,40)],nut,[EP(cn[0]-r*0.25,cn[1]-r*0.25,r*0.2,r*0.15),EP(cn[0]+r*0.1,cn[1]+r*0.2,r*0.42,r*0.27)]);
      var shell=[];var h1=arc(p[0],p[1],r*1.3,r*1.15,PI*0.75,PI*1.65),h2=arc(p[0],p[1]+4,r*1.3,r*1.15,-PI*0.4,PI*0.55);[h1,h2].forEach(function(h){var sp=[];for(var k=0;k<h.length;k+=2){var q=h[k],a=Math.atan2(q[1]-p[1],q[0]-p[0]);sp.push(q,[q[0]+Math.cos(a)*6,q[1]+Math.sin(a)*6],q);}LS(s,sol,sp);var P=h.concat(arc(p[0],p[1],r*0.95,r*0.85,Math.atan2(h[h.length-1][1]-p[1],h[h.length-1][0]-p[0]),Math.atan2(h[0][1]-p[1],h[0][0]-p[0])-TAU*0));LY(s,sol,h.concat(h.slice().reverse().map(function(q){return [p[0]+(q[0]-p[0])*0.8,p[1]+(q[1]-p[1])*0.8];})),1.6,60);});}
    else{var nut2=EP(p[0],p[1],r,r*0.9);LY(s,sol,nut2,0);clipIn(s,[hatch(nut2,1.3,40)],nut2,[EP(p[0]-r*0.3,p[1]-r*0.3,r*0.25,r*0.18),EP(p[0]+r*0.1,p[1]+r*0.25,r*0.5,r*0.3)]);s.push(arc(p[0]+r*0.1,p[1]+r*0.25,r*0.5,r*0.3,0,TAU));}});
  var lc=[RR(R,40,80),RR(R,40,60)];for(var k=0;k<7;k++){var a=-PI*0.95+k*PI*0.3+RR(R,-0.08,0.08),L=k===3?70:k===2||k===4?60:k===1||k===5?46:30;var tip=[lc[0]+Math.cos(a)*L*1.3,lc[1]+Math.sin(a)*L*0.9+40];var lp=lens(lc.map(function(v,i){return i?v+40:v;}),tip,L*0.2);LY(s,sol,lp,0);s.push([[lc[0],lc[1]+40],tip]);}
  var bg=[],d=1,g=[];for(var y=6;y<196;y+=RR(R,5,6)){var w=wave(4,296,y,1.5,RR(R,10,18),R()*6);if(d<0)w.reverse();A(g,w);d=-d;}bg.push(g);
  return behind(s,bg,sol);});

S('Gooseberries on a bush',['Hairy and Striped','Mind the Thorns','Fool for July','Picked Into a Colander','Green Lanterns'],function(R){
  var s=[],sol=[],f=sgn(R),br=curve([[150-f*150,RR(R,60,80)],[150-f*60,RR(R,74,84)],[150+f*20,RR(R,66,76)],[150+f*146,RR(R,40,56)]],8);
  var nb=RI(R,6,8),idx=[];for(var i=0;i<nb;i++)idx.push(Math.floor(6+i*(br.length-14)/(nb-1)));idx.forEach(function(k,i){var p=br[k],L=RR(R,14,28),c=[p[0]+RR(R,-6,6),p[1]+L+16],rx=RR(R,13,16),ry=rx*RR(R,1.15,1.3);
    LS(s,sol,[[p[0],p[1]],[c[0],c[1]-ry]]);var B=EP(c[0],c[1],rx,ry);var st=[];for(var j=-2;j<=2;j++){st.push(arc(c[0]+j*rx*0.32,c[1],Math.abs(j)*rx*0.22+0.6,ry*0.95,-PI/2,PI/2).map(function(q){return [c[0]+j*rx*0.38+(q[0]-c[0]-j*rx*0.32)*(j<0?-1:1),q[1]];}));}
    clipIn(s,st,B,sol.slice());shadeE(s,c[0],c[1],rx,ry,2.6,70,f,0.5);LY(s,sol,B,0);s.push(fringe(c[0]-3,c[0]+3,c[1]+ry,3,1.5,R));});
  var lv=RI(R,3,4);for(var j2=0;j2<lv;j2++){var q=br[RI(R,4,br.length-5)],a=-PI/2+RR(R,-1,1),c2=[q[0]+Math.cos(a)*24,q[1]+Math.sin(a)*22];var leaf=scallop(c2[0],c2[1],RR(R,14,18),RR(R,12,15),5,0.3);leaf.pop();LY(s,sol,leaf,0);s.push([[q[0],q[1]],c2]);for(var v=0;v<3;v++){var aa=a-0.8+v*0.8;s.push([c2,[c2[0]+Math.cos(aa)*12,c2[1]+Math.sin(aa)*10]]);}}
  var tb=tube(br,function(u){return 4-u*2.4;});var th=[];for(var k2=4;k2<br.length-3;k2+=RI(R,5,8)){var pp=br[k2];th.push([[pp[0],pp[1]-3],[pp[0]+RR(R,-3,3),pp[1]-10]]);}th.forEach(function(t){LS(s,sol,t);});LY(s,sol,tb.P,0);clipIn(s,[hatch(tb.P,1.6,80)],tb.P);
  var bg=[];gnd(bg,R,RR(R,172,178));var cl=[RR(R,40,80),168];var col=[[cl[0]-34,cl[1]-24],[cl[0]+34,cl[1]-24],[cl[0]+26,cl[1]],[cl[0]-26,cl[1]]];bg.push(poly(col));bg.push(EP(cl[0],cl[1]-24,34,6).concat([[cl[0]+34,cl[1]-24]]));
  for(var h=0;h<12;h++)bg.push(EP(cl[0]-20+(h%6)*8,cl[1]-16+Math.floor(h/6)*8,1.6,1.6).concat([[cl[0]-18.4+(h%6)*8,cl[1]-16+Math.floor(h/6)*8]]));
  var wl=[];H(wl,RP(4,4,296,166),RR(R,8,9),RR(R,-10,10));A(bg,[]);var o=sol.slice();behind(s,bg,o);o.push(col);return behind(s,wl,o);});

S('Sea holly in the dunes',['Steel-Blue and Spiny','Thistle of the Strand','Marram and Holly','Wind Off the Sea','Bracts Like Stars'],function(R){
  var s=[],sol=[],f=sgn(R),n=RI(R,3,4),hs=[];for(var i=0;i<n;i++)hs.push([150+f*(-80+i*(160/(n-1)))+RR(R,-10,10),RR(R,50,90)]);
  hs.forEach(function(h,i){var r=RR(R,13,16);var bracts=[];for(var k=0;k<9;k++){var a=k*TAU/9+R()*0.2,L=r*RR(R,2,2.5),p0=[h[0]+Math.cos(a)*r*0.8,h[1]+r*0.6+Math.sin(a)*r*0.4],p1=[h[0]+Math.cos(a)*L,h[1]+r*0.6+Math.sin(a)*L*0.45];bracts.push(p0,lerp(p0,p1,0.35),[p0[0]+Math.cos(a+0.3)*L*0.55,p0[1]+Math.sin(a+0.3)*L*0.3],p1,[p0[0]+Math.cos(a-0.3)*L*0.55,p0[1]+Math.sin(a-0.3)*L*0.3],p0);}
    var hd=blob([[h[0],h[1]-r*1.1],[h[0]+r*0.8,h[1]-r*0.3],[h[0]+r*0.7,h[1]+r*0.7],[h[0]-r*0.7,h[1]+r*0.7],[h[0]-r*0.8,h[1]-r*0.3]],5);LY(s,sol,hd,0);clipIn(s,[scallopRows(h[0]-r,h[0]+r,h[1]-r,h[1]+r,3,2)],hd);LS(s,sol,bracts);
    var stem=curve([[h[0],h[1]+r],[h[0]+RR(R,-10,10),h[1]+60],[150+f*RR(R,-6,6),170]],6);LY(s,sol,tube(stem,function(){return 1.8;}).P,0);});
  for(var j=0;j<RI(R,3,4);j++){var b=[150+RR(R,-50,50),RR(R,166,174)],a=-PI/2+RR(R,-1.2,1.2),L=RR(R,30,46),tip=[b[0]+Math.cos(a)*L,b[1]+Math.sin(a)*L*0.8];var lp=lens(b,tip,RR(R,7,9));LY(s,sol,lp,0);s.push(spikes(lp,4,3,1));}
  var bg=[],gy=RR(R,170,176);var dn=[[4,gy-20]];for(var x=4;x<=296;x+=4)dn.push([x,gy-20-24*Math.max(0,Math.sin((x+R()*0)/300*PI*1.4+0.4))]);bg.push(dn);
  var mm=[];for(var x2=4;x2<296;x2+=RR(R,7,11)){var y=interpY(dn,x2);mm.push([x2,y],[x2+RR(R,-6,6),y-RR(R,10,24)],[x2+2,y]);}bg.push(mm);bg.push([[4,gy],[296,gy]]);H(bg,[[4,gy],[296,gy],[296,196],[4,196]],RR(R,5,6),RR(R,-8,8));
  var sd=dn.concat([[296,gy],[4,gy]]);H(bg,sd,RR(R,6,7),0);return seaG(s,R,sol,RR(R,110,118),bg);});

S('Wave-cut platform at low tide',['Ledges at Low Water','The Sea’s Floor Exposed','Strata to the Horizon','Pools in the Bedding','Cliff Retreating'],function(R){
  var s=[],sol=[],f=sgn(R),hz=RR(R,92,98),cl=f>0?[[4,8],[RR(R,90,110),14],[RR(R,120,140),hz+4],[4,hz+20]]:[[296,8],[300-RR(R,90,110),14],[300-RR(R,120,140),hz+4],[296,hz+20]];
  LY(s,sol,cl,0);var str=[];for(var y=14;y<hz+20;y+=RR(R,6,9))str.push(wave(4,296,y,1,RR(R,30,60),R()*6));clipIn(s,[serp(str)],cl);clipIn(s,[hatch(cl,RR(R,3,3.6),f*70)],cl);
  var np=RI(R,4,6);for(var i=0;i<np;i++){var c=[RR(R,30,270),RR(R,hz+30,186)],t=(c[1]-hz)/(196-hz),rx=RR(R,14,28)*(0.5+t),ry=rx*0.28;var P=blob([[c[0]-rx,c[1]],[c[0]-rx*0.4,c[1]-ry],[c[0]+rx*0.5,c[1]-ry*0.9],[c[0]+rx,c[1]+ry*0.1],[c[0]+rx*0.3,c[1]+ry],[c[0]-rx*0.6,c[1]+ry*0.8]],5);LY(s,sol,P,0);clipIn(s,[rows(c[0]-rx,c[0]+rx,c[1]-ry,c[1]+ry,1.8)],P);}
  var bg=[],vx=f>0?RR(R,200,240):RR(R,60,100);var led=[];for(var y2=hz+4,k=0;y2<196;y2+=2.5+(y2-hz)*0.1,k++){var pts=[],off=R()*40;for(var x=4;x<=296;x+=RR(R,14,30)){pts.push([x,y2+RR(R,-1,1)*(1+(y2-hz)*0.03)]);}pts.push([296,y2]);if(k%2)pts.reverse();A(led,pts);}bg.push(led);
  var cr=[];for(var j=0;j<RI(R,6,9);j++){var y3=RR(R,hz+8,190);var x0=RR(R,10,250);cr.push([[x0,y3],[x0+RR(R,10,40),y3+RR(R,4,14)]]);}A(bg,cr);
  bg.push([[4,hz],[296,hz]]);bg.push(waterS(R,4,296,hz-18,hz-3,4.5,0.8));bg.push([[4,hz-20],[296,hz-20]]);return fin2(s,R,bg,sol,hz-21);});

S('Steam lorry with sacks',['Flour to the Bakery','Coke-Fired, Five Tons','Chain Drive, Solid Tyres','Up the Brewery Hill','Twelve Miles an Hour'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-8,8),gy=RR(R,170,176),wr=RR(R,19,21),fx=cx+f*RR(R,66,72),rx=cx-f*RR(R,64,70),deck=gy-wr*2-6;
  [fx,rx].forEach(function(x){wheelL(s,sol,x,gy-wr,wr,12,0);LY(s,sol,EP(x,gy-wr,wr+3,wr+3),0);});
  var chain=[[cx-f*4,gy-wr-6],[rx+f*4,gy-wr-4]];LS(s,sol,zz(Math.min(chain[0][0],chain[1][0]),Math.max(chain[0][0],chain[1][0]),gy-wr-7,gy-wr-3,3));
  var cab=fx-f*6,ch=RP(cab+f*14-4,deck-96,cab+f*14+4,deck-46);LY(s,sol,RP(cab+f*14-6,deck-100,cab+f*14+6,deck-96),0);LY(s,sol,ch,1.2,90);
  var roof=[[cab-f*40,deck-60],[cab+f*30,deck-60],[cab+f*30,deck-55],[cab-f*40,deck-55]];LY(s,sol,roof,1.2,0);[cab-f*38,cab+f*26].forEach(function(x){LS(s,sol,[[x,deck-55],[x,deck]]);});
  var boil=[[cab+f*2,deck-46],[cab+f*26,deck-46],[cab+f*26,deck+4],[cab+f*2,deck+4]];LY(s,sol,boil,0);clipIn(s,[zz(cab+f*16,cab+f*26,deck-46,deck+4,1.6)],boil);s.push([[cab+f*2,deck-30],[cab+f*26,deck-30]]);s.push([[cab+f*2,deck-12],[cab+f*26,deck-12]]);
  var nsk=RI(R,5,7),bx0=cab-f*44,bx1=rx-f*34;for(var r2=0;r2<2;r2++)for(var i=0;i<nsk-r2;i++){var t=(i+0.5+r2*0.5)/nsk,x=bx0+(bx1-bx0)*t,y=deck-2-r2*15;var sk=blob([[x-9,y],[x-10,y-10],[x-5,y-15],[x+5,y-15],[x+10,y-10],[x+9,y]],4);LY(s,sol,sk,0);s.push([[x-4,y-15],[x,y-18],[x+4,y-15]]);s.push([[x-6,y-8],[x+5,y-9]]);}
  var bed=[[cab-f*42,deck],[rx-f*38,deck],[rx-f*38,deck+10],[cab-f*42,deck+10]];LY(s,sol,bed,0);clipIn(s,[zz(Math.min(cab-f*42,rx-f*38),Math.max(cab-f*42,rx-f*38),deck,deck+10,5)],bed);
  LY(s,sol,[[cab-f*42,deck-22],[cab-f*44,deck-22],[cab-f*44,deck],[cab-f*42,deck]],0);LY(s,sol,[[rx-f*36,deck-18],[rx-f*38,deck-18],[rx-f*38,deck],[rx-f*36,deck]],0);
  var fr=[[fx+f*wr+4,deck+10],[rx-f*wr-10,deck+10],[rx-f*wr-10,deck+16],[fx+f*wr+4,deck+16]];LY(s,sol,fr,1.2,0);
  var sm=[];var sx=cab+f*14,sy=deck-100;for(var k=0;k<5;k++){sm.push([sx-f*k*18,sy-k*6]);}var cl=[];sm.forEach(function(p,k){var r=6+k*3;A(cl,arc(p[0],p[1]-r*0.3,r,r*0.7,PI*0.9,TAU*1.05));});LS(s,sol,cl);
  var bg=[];road(bg,R,gy);var hy=gy-RR(R,40,50);bg.push([[4,hy],[296,hy]]);hills(bg,R,hy-2,RR(R,16,26),3.6);for(var j=0;j<RI(R,3,5);j++)treeR(bg,R,RR(R,10,290),hy,RR(R,9,13),2.4);
  return fin2(s,R,bg,sol,hy-2);});

// ---- batch 36 Daily Super Sketch: a natural scene with no buildings (type 4) ----
MASTER={name:'Limestone gorge from the riverbed',titles:['Between the Walls','Where the Gorge Bends','Strata and Spray','The River Cut This','Dipper Below the Falls','A Strip of Sky'],build:function(R){
  var s=[],sol=[],f=sgn(R),vx=150+f*RR(R,6,22),vy=RR(R,92,98);
  // river banks widening toward the viewer
  function bk(y,k){var t=(y-vy)/(196-vy);return vx+k*(7+t*(k*f>0?150:118))+f*Math.sin(t*3.2)*18*t;}
  var LB=[],RB=[];for(var y=vy;y<=196.01;y+=4){LB.push([bk(y,-1),y]);RB.push([bk(y,1),y]);}
  var river=LB.concat(RB.slice().reverse());
  // foreground boulders, front to back, and a dipper on the nearest
  var bs=[[vx-f*RR(R,40,60),RR(R,176,184),RR(R,34,40),RR(R,20,24)],[vx+f*RR(R,50,70),RR(R,160,168),RR(R,24,28),RR(R,14,17)],[vx-f*RR(R,0,14),RR(R,140,146),RR(R,15,18),RR(R,9,11)],[vx+f*RR(R,4,16),RR(R,118,124),RR(R,8,10),RR(R,5,6)]];
  var d0=bs[0];birdS(s,sol,R,d0[0]+f*6,d0[1]-d0[3]*0.85,RR(R,7.5,8.5),f,{bl:0.3,wg:1.5});
  bs.forEach(function(b){var P=blob([[b[0]-b[2],b[1]],[b[0]-b[2]*0.8,b[1]-b[3]*0.6],[b[0]-b[2]*0.2,b[1]-b[3]],[b[0]+b[2]*0.5,b[1]-b[3]*0.9],[b[0]+b[2],b[1]-b[3]*0.3],[b[0]+b[2]*0.9,b[1]+b[3]*0.1]],5);
    LY(s,sol,P,0);clipIn(s,[hatch(P,Math.max(1.6,b[3]*0.1),f*RR(R,40,60))],P.filter(function(p,i){return true;}),[EP(b[0]-f*b[2]*0.3,b[1]-b[3]*0.55,b[2]*0.4,b[3]*0.3)]);
    LS(s,sol,wave(b[0]-b[2]-6,b[0]+b[2]+6,b[1]+2,0.8,6,R()*6));});
  // the falls at the bend
  var fw=RR(R,9,12),ft=vy-RR(R,34,40),falls=[[vx-fw,ft],[vx+fw,ft],[vx+fw+3,vy],[vx-fw-3,vy]];LY(s,sol,[[vx-fw-14,vy-2],[vx+fw+14,vy-2],[vx+fw+16,vy+4],[vx-fw-16,vy+4]],0);
  var fz=[],dd=1;for(var x=vx-fw;x<=vx+fw;x+=1.6){if(dd>0)fz.push([x,ft],[x+(x-vx)*0.2,vy-1]);else fz.push([x+(x-vx)*0.2,vy-1],[x,ft]);dd=-dd;}clipIn(s,[fz],falls);LY(s,sol,falls,0);
  LS(s,sol,scallop(vx,vy+1,fw+12,3,10,0.5).filter(function(p){return p[1]<=vy+2;}));
  // ferns and an overhanging rowan on the rims
  var ferns=[];for(var i=0;i<3;i++){var k=i%2?1:-1,yy=RR(R,vy+20,186),bx=bk(yy,k)+k*RR(R,4,14);ferns.push(fern([bx,yy],[bx+k*14,yy-16],[bx-k*RR(R,10,26),yy-RR(R,26,36)],RR(R,22,30)));}ferns.forEach(function(st){LS(s,sol,st);});
  // rims: jagged tops of the two walls and the back wall
  var lim=[[4,RR(R,14,24)]],rim=[[296,RR(R,10,20)]],eL=vx-RR(R,22,30),eR=vx+RR(R,22,30),eY=ft-RR(R,24,32);
  for(var t=0.12;t<1;t+=0.12){lim.push([4+(eL-4)*t+RR(R,-3,3),lim[0][1]+(eY-lim[0][1])*t+RR(R,-6,6)]);rim.push([296+(eR-296)*t+RR(R,-3,3),rim[0][1]+(eY-rim[0][1])*t+RR(R,-6,6)]);}lim.push([eL,eY]);rim.push([eR,eY]);
  var tb=f>0?lim:rim,tk=f>0?1:-1,tp=tb[RI(R,2,4)];var br=curve([tp,[tp[0]+tk*30,tp[1]+8],[tp[0]+tk*64,tp[1]+18],[tp[0]+tk*90,tp[1]+34]],6);bough(s,sol,R,br,3.4,1.4,1.6);
  for(var j=10;j<br.length-2;j+=10)spray(s,sol,R,br[j],3,tk);
  
  // walls: bedding planes, joints, shadow
  var LW=[[4,lim[0][1]]].concat(lim).concat([[bk(vy,-1),vy]]).concat(LB.slice(1)).concat([[4,196]]);
  var RW=[[296,rim[0][1]]].concat(rim).concat([[bk(vy,1),vy]]).concat(RB.slice(1)).concat([[296,196]]);
  var BW=[[eL,eY],[eR,eY],[bk(vy,1),vy],[vx+fw+16,vy-2],[vx-fw-16,vy-2],[bk(vy,-1),vy]];
  function strata(W,x0,x1,y0,y1,dark){var xe=x0<vx?4:296,ln=[],dk=1,yy=6;while(yy<196){var a=[xe,yy],b=[vx,vy-26+(yy-vy)*0.12];var seg=[],n=RI(R,3,5);for(var q=0;q<=n;q++){var t=q/n;seg.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+RR(R,-1.2,1.2)]);}if(dk<0)seg.reverse();A(ln,seg);dk=-dk;yy+=RR(R,5,8);}
    var jt=[];for(var n2=0;n2<RI(R,6,8);n2++){var jx=RR(R,x0,x1),jy=RR(R,y0,y1-20);jt.push([[jx,jy],[jx+RR(R,-2,2),jy+RR(R,12,30)]]);}
    var o=sol.slice();clipIn(s,[ln].concat(jt),W,o);if(dark){clipIn(s,[zz(x0,x1,4,196,RR(R,5,5.6))],W,o);}}
  LS(s,sol,lim);LS(s,sol,rim);
  strata(f>0?LW:RW,f>0?4:vx,f>0?vx:296,10,196,true);strata(f>0?RW:LW,f>0?vx:4,f>0?296:vx,10,196,false);
  var o2=sol.slice();clipIn(s,[rows(eL,eR,eY+4,vy-2,4)],BW,o2.concat([LW,RW]));LS(s,sol,BW.concat([BW[0]]));
  sol.push(LW);sol.push(RW);sol.push(BW);
  // river: rows widening toward the viewer, broken by boulders
  var rw=[],y3=vy+3,gp=1.5;while(y3<196){rw.push([[4,y3],[296,y3]]);gp*=1.14;y3+=gp;}var rip=[];for(var q2=0;q2<RI(R,6,9);q2++){var ry=RR(R,vy+10,190),rxx=bk(ry,-1)+(bk(ry,1)-bk(ry,-1))*RR(R,0.1,0.9),rl=4+(ry-vy)*0.2;rip.push(arc(rxx,ry,rl,rl*0.25,0.2,PI-0.2));}clipIn(s,[serp(rw)].concat(rip),river,sol.slice(0,0).concat(bs.map(function(b){return EP(b[0],b[1]-b[3]*0.4,b[2]+2,b[3]*0.7);})));
  LS(s,sol,LB);LS(s,sol,RB);
  // a strip of sky between the rims
  return skyFill(s,eY+2,7,5,5,sol);}};

return {number:36,startedOn:"2026-12-16",notes:"Batch 36 (Dec 16). Review of Dec 14-15 plays: strongest were the grand piano Super Sketch (held its 20 minutes), station clock, folding fan, espalier pear, jackdaws on a chimney, snipe in the marsh, sun shower, bow saw and log pile, little egret, kissing gate. Weak: transporter bridge and hot chestnut cart under 300s; dice cup, origami crane, message in a bottle, soapbox cart thin and muddled; tree kangaroo read as a bear; newt and caiman lost in water rows; mutoscope, lace pillow, marlin tangled. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; no side-on walking quadrupeds; join small marks into one stroke; spirals not hatched rings; never hatch with gap 0; plain rows() behind busy clusters; keep small subjects big. New: clipIn(s,[hatch(...)]) silently dropped hatching (now flattened by a wrapper); lines converging on a vanishing point read as walls far better than wavy strata. Daily Super Sketch: Limestone gorge from the riverbed, walls, falls, boulders and a dipper, no buildings (type 4); previous two were Inside a grand piano (type 2) and Cooper's workshop (type 1).",master:MASTER||undefined,subjects:SUBJ};
})();
