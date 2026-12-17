// Endless Etch — batch 37. 48 subjects for 2026-12-17 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

// ---- batch 37 chunk A: things in the house ----
S('Thimble and cotton reels',['Mending by Lamplight','Silk, Cotton, Linen','Pricked Finger Saved','The Mending Basket','Three Spools Left'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,148,154),tx=150+f*RR(R,-14,4),th=RR(R,42,48),tw=RR(R,19,22);
  var nx=tx+f*RR(R,30,40),nd=[[nx,ty+5],[nx+f*42,ty+2]],ne=lerp(nd[0],nd[1],0.92);LY(s,sol,lens(nd[0],nd[1],1.3),0);s.push(EP(ne[0],ne[1],1.6,0.8).concat([[ne[0]+1.6,ne[1]]]));
  var band=RP(tx-tw-1,ty-7,tx+tw+1,ty),T=[[tx-tw,ty-7],[tx-tw*0.84,ty-th]].concat(arc(tx,ty-th,tw*0.84,tw*0.62,PI,TAU).slice(1)).concat([[tx+tw,ty-7]]);
  LY(s,sol,band,1.4,0);var sh=f>0?RP(tx+tw*0.4,ty-th-tw,tx+tw+2,ty):RP(tx-tw-2,ty-th-tw,tx-tw*0.4,ty);
  clipIn(s,[hatch(sh,1.3,80)],T,sol.slice());clipIn(s,[scallopRows(tx-tw,tx+tw,ty-th-tw*0.6,ty-9,3.4,2.8)],T,sol.slice());LY(s,sol,T,0);
  var r1=tx-f*RR(R,58,66),r2=tx+f*RR(R,74,86),r3=tx-f*RR(R,100,110);
  var b1=reel37(s,sol,R,r1,ty,RR(R,12,14),RR(R,48,54));reel37(s,sol,R,r2,ty,RR(R,14,16),RR(R,56,62));reel37(s,sol,R,r3,ty-RR(R,0,2),RR(R,11,13),RR(R,40,46));
  LS(s,sol,curve([[r1+f*12,ty-24],[r1+f*30,ty-6],[ne[0]-f*20,ty+12],ne],8));LS(s,sol,curve([ne,[ne[0]+f*16,ty+14],[ne[0]+f*20,ty+30],[ne[0]+f*10,192]],8));
  var mx=r2-f*RR(R,0,6),coil=spiral(mx,0,1.5,13,RR(R,4.5,5.5)).map(function(p){return [p[0],ty+12+p[1]*0.42];});LY(s,sol,EP(mx,ty+12,13.6,5.9),0);s.push(coil);
  var tl=[[mx-f*12,ty+12],[mx-f*48,ty+18],[mx-f*48,ty+21],[mx-f*12,ty+15]];LY(s,sol,tl,1.2,90);
  return onTable(s,R,ty,sol);});

S('Copper bed warmer',['Coals Before Bedtime','Pierced Copper Lid','Warming the Sheets','Long Handle, Cold Room','Hung by the Bed'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,182,186),pc=[150-f*RR(R,30,46),fy-RR(R,40,46)],pr=RR(R,28,31),ht=[pc[0]+f*RR(R,40,60),RR(R,12,18)];
  var lid=EP(pc[0],pc[1],pr*0.82,pr*0.82);s.push(spiral(pc[0],pc[1],2,pr*0.74,4));var holes=[];for(var i=0;i<8;i++){var a=i*TAU/8+R()*0.2;holes.push(leafStar(pc[0]+Math.cos(a)*pr*0.5,pc[1]+Math.sin(a)*pr*0.5,3.4,a));}holes.forEach(function(h){s.push(poly(h));});
  var rays8=[];for(var j=0;j<8;j++){var a2=j*TAU/8+PI/8;rays8.push(pc,[pc[0]+Math.cos(a2)*pr*0.8,pc[1]+Math.sin(a2)*pr*0.8]);}s.push(rays8);LY(s,sol,lid,0);
  var rim=EP(pc[0],pc[1],pr,pr);clipIn(s,[spiral(pc[0],pc[1],pr*0.82,pr,2.5)],rim,sol.slice());LY(s,sol,rim,0);
  var hd=tube([[pc[0]+f*pr*0.6,pc[1]-pr*0.75],ht],function(u){return 2.8+u*0.8;});LY(s,sol,hd.P,0);clipIn(s,[hatch(hd.P,1.6,30)],hd.P);
  var kn=tube([lerp([pc[0]+f*pr*0.6,pc[1]-pr*0.75],ht,0.72),ht],function(u){return 4.2;});LY(s,sol,kn.P,1.2,0);LY(s,sol,EP(ht[0],ht[1]-3,3,3),0);
  var bx=150+f*RR(R,40,56),bt=RR(R,96,104),be=f>0?296:4;
  var q=f>0?RP(bx,bt,296,fy):RP(4,bt,bx,fy);var pil=blob([[bx+f*14,bt-2],[bx+f*20,bt-20],[bx+f*80,bt-22],[bx+f*90,bt-4]],5);
  var post=f>0?RP(bx-7,bt-46,bx,fy):RP(bx,bt-46,bx+7,fy);LY(s,sol,EP(bx+(f>0?-3.5:3.5),bt-49,5,4),0);LY(s,sol,post,1.3,90);
  var qd=[];for(var y=bt+10;y<fy;y+=14)qd.push([[bx,y],[be,y]]);for(var x=bx+f*14;f>0?x<296:x>4;x+=f*14)qd.push([[x,bt],[x,fy]]);
  var chk=[];for(var yy=bt;yy<fy-2;yy+=14)for(var xx=bx;f>0?xx<294:xx>6;xx+=f*28){var c0=xx+(((yy-bt)/14)%2?f*14:0);chk.push(f>0?RP(c0,yy,Math.min(296,c0+14),Math.min(fy,yy+14)):RP(Math.max(4,c0-14),yy,c0,Math.min(fy,yy+14)));}
  var o=sol.slice();behind(s,qd,o);chk.forEach(function(P){behind(s,hatch(P,1.8,45),o);});LY(s,sol,q,0);LY(s,sol,pil,0);
  var hb=f>0?RP(bx,bt-60,296,bt):RP(4,bt-60,bx,bt);var o2=sol.slice();behind(s,[zz(Math.min(bx,be),Math.max(bx,be),bt-60,bt,9)],o2);LY(s,sol,hb,0);
  return room(s,R,fy,sol);});

S('Pot-bellied stove in a cabin',['Banked Up for the Night','Cast Iron Belly','Draught Open','Snowed In, Warm Inside','Ash Pan Full'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,180,184),cx=150+f*RR(R,-30,-14),by=fy-RR(R,54,58),rx=RR(R,34,37),ry=RR(R,30,33);
  var rug=EP(cx+f*10,fy+7,62,6);LY(s,sol,rug,0);clipIn(s,[coilS(cx+f*10,fy+7,2,60,0.1,7)],rug);
  [-1,0.0,1].forEach(function(k){LY(s,sol,limbP([[cx+k*rx*0.6,fy-18],[cx+k*rx*0.8,fy-6],[cx+k*rx*0.95,fy]],2.6),0);});
  var door=rrect(cx-14,by-12,cx+14,by+14,4);clipIn(s,[zz(cx-12,cx+12,by-6,by+12,3)],door);s.push(poly(EP(cx,by-8,9,2.4)));LY(s,sol,door,0);LY(s,sol,EP(cx+f*18,by+1,2.5,2.5),0);
  var bel=EP(cx,by,rx,ry);clipIn(s,[hatch(f>0?RP(cx+rx*0.35,by-ry,cx+rx+1,by+ry):RP(cx-rx-1,by-ry,cx-rx*0.35,by+ry),1.5,85)],bel,sol.slice());LY(s,sol,bel,0);
  LY(s,sol,RP(cx-rx*0.9,fy-24,cx+rx*0.9,fy-16),1.4,0);LY(s,sol,[[cx-rx*0.7,by+ry-4],[cx+rx*0.7,by+ry-4],[cx+rx*0.9,fy-24],[cx-rx*0.9,fy-24]],0);
  var ct=by-ry-8;LY(s,sol,RP(cx-rx*0.75,ct,cx+rx*0.75,ct+5),1.2,0);LY(s,sol,[[cx-rx*0.6,ct+5],[cx+rx*0.6,ct+5],[cx+rx*0.7,by-ry+6],[cx-rx*0.7,by-ry+6]],0);
  var pot=[cx+f*12,ct];LY(s,sol,RP(pot[0]-9,ct-16,pot[0]+9,ct),1.6,90);LY(s,sol,EP(pot[0],ct-16,10,2.4),0);LS(s,sol,arc(pot[0],ct-16,9,8,PI,TAU));
  var fl=RP(cx-7,4,cx+7,ct);var jn=[];for(var y=ct-30;y>8;y-=30)jn.push([[cx-7,y],[cx+7,y]],[[cx-7,y-3],[cx+7,y-3]]);clipIn(s,jn,fl,sol.slice());LY(s,sol,fl,0);
  var wb=cx+f*RR(R,84,96),wt=fy-RR(R,34,38),box=[[wb-30,wt],[wb+30,wt],[wb+30,fy],[wb-30,fy]];
  var logs=[];for(var i=0;i<5;i++){var lx=wb-22+i*11+RR(R,-1,1),ly=wt-RR(R,4,8);logs.push([lx,ly]);}logs.forEach(function(p){LY(s,sol,EP(p[0],p[1],5.6,5.6),0);s.push(spiral(p[0],p[1],0.6,4.6,2.2));});
  for(var j=0;j<3;j++){var lx2=wb-16+j*12,ly2=wt-15;LY(s,sol,EP(lx2,ly2,5.4,5.4),0);s.push(spiral(lx2,ly2,0.6,4.4,2));}
  LY(s,sol,box,0);clipIn(s,[rows(wb-30,wb+30,wt+6,fy-2,7)],box);
  var bg=[];floorS(bg,R,fy,RI(R,12,15));var lw=rows(4,296,6,fy-8,RR(R,10.5,11.5)),sh=rows(4,296,13,fy-8,RR(R,10.5,11.5));bg.push(lw);bg.push(sh);
  for(var k2=0;k2<3;k2++){var nx=RR(R,10,290);bg.push([[nx,6],[nx,fy-8]]);}behind(s,bg,sol);return s;});

S('Skeleton key in a lock',['Turned Twice','Box Lock, Old Door','Iron and Oak','Who Has the Other Key','Back Door, 1890'],function(R){
  var s=[],sol=[],f=sgn(R),lx=150-f*RR(R,40,56),ly=RR(R,78,86),lw=RR(R,46,52),lh=RR(R,60,66);
  var kc=[lx+f*8,ly+lh*0.55],bow=scallop(kc[0],kc[1]+20,13,13,3,0.35);bow.pop();LY(s,sol,EP(kc[0],kc[1]+20,5,5),0);clipIn(s,[hatch(bow,1.2,30)],bow,sol.slice());LY(s,sol,bow,0);
  LY(s,sol,RP(kc[0]-3,kc[1],kc[0]+3,kc[1]+8),1,90);var kh=[[kc[0]-4,kc[1]-6]].concat(arc(kc[0],kc[1]-6,4,4,PI,TAU).slice(1)).concat([[kc[0]+4,kc[1]-6],[kc[0]+6,kc[1]+6],[kc[0]-6,kc[1]+6]]);LY(s,sol,kh,0);
  var esc=rrect(kc[0]-11,kc[1]-16,kc[0]+11,kc[1]+12,5);LY(s,sol,esc,0);
  var lock=RP(lx-lw,ly,lx+lw,ly+lh);var sc=[[lx-lw+6,ly+6],[lx+lw-6,ly+6],[lx-lw+6,ly+lh-6],[lx+lw-6,ly+lh-6]];sc.forEach(function(p){LY(s,sol,EP(p[0],p[1],2.6,2.6),0);s.push([[p[0]-2,p[1]],[p[0]+2,p[1]]]);});
  clipIn(s,[hatch(lock,RR(R,2.4,2.8),f*20)],lock,sol.slice());LY(s,sol,lock,0);
  var kn=[lx+f*(lw+30),ly+lh*0.45];LY(s,sol,EP(kn[0],kn[1],11,11),0);s.push(spiral(kn[0],kn[1],1,10,3));LY(s,sol,EP(kn[0],kn[1],18,18),1.6,f*30);
  var hx=lx+f*(lw+70),hy=RR(R,40,48),key2=[];LY(s,sol,EP(hx,hy,2.4,2.4),0);var rg=EP(hx,hy+14,10,10);LS(s,sol,[[hx,hy],[hx,hy+4]]);LY(s,sol,EP(hx,hy+14,5,5),0);LY(s,sol,rg,1.2,45);
  var sh=RP(hx-2.4,hy+24,hx+2.4,hy+96);LY(s,sol,[[hx+2.4,hy+80],[hx+f*14,hy+80],[hx+f*14,hy+84],[hx+f*9,hy+84],[hx+f*9,hy+88],[hx+f*14,hy+88],[hx+f*14,hy+96],[hx+2.4,hy+96]],1.1,0);LY(s,sol,sh,0);
  var bg=[],door=RP(4,4,296,196),pl=[],gx=4;while(gx<296){gx+=RR(R,34,44);if(gx<294)pl.push([[gx,4],[gx,196]]);}
  var gr=[];for(var x=8;x<296;x+=RR(R,5,8)){var w=[];for(var y=4;y<=196;y+=4)w.push([x+1.4*Math.sin(y/RR(R,14,22)+x),y]);gr.push(w);}A(bg,pl);bg.push(serp(gr));
  var st=RR(R,150,160);bg.push(RP(4,st,296,st+14));behind(s,hatch(RP(4,st,296,st+14),1.6,0),sol.slice());
  behind(s,bg,sol);return s;});

S('School satchel on a peg',['Homework Inside','First Day of Term','Two Buckles, One Flap','Hung Up at Four','Conkers in the Pocket'],function(R){
  var s=[],sol=[],f=sgn(R),py=RR(R,46,52),px=150+f*RR(R,-36,-24),sb=RR(R,96,104),sw=RR(R,44,50),sh=RR(R,58,64);
  var top=sb,bot=sb+sh,fl=blob([[px-sw-1,top],[px+sw+1,top],[px+sw+1,top+sh*0.55],[px+sw*0.6,top+sh*0.66],[px-sw*0.6,top+sh*0.66],[px-sw-1,top+sh*0.55]],3);
  [-0.5,0.5].forEach(function(k){var bx=px+k*sw;var st=RP(bx-4,top+sh*0.3,bx+4,top+sh*0.82);var bk=RP(bx-6,top+sh*0.6,bx+6,top+sh*0.72);LY(s,sol,bk,0);s.push([[bx,top+sh*0.6],[bx,top+sh*0.72]]);LY(s,sol,st,1.3,90);});
  var stch=[];for(var x=px-sw+3;x<px+sw-3;x+=4)stch.push([[x,top+sh*0.55-3],[x+2,top+sh*0.55-3]]);var o=sol.slice();clipIn(s,[serp(stch)],fl,o);
  clipIn(s,[hatch(fl,RR(R,3,3.6),f*60)],fl,sol.slice());LY(s,sol,fl,0);var body=rrect(px-sw,top,px+sw,bot,6);clipIn(s,[hatch(body,1.6,f*30)],RP(px-sw,top+sh*0.6,px+sw,bot),sol.slice());LY(s,sol,body,0);
  LY(s,sol,limbP([[px-12,top],[px-8,top-10],[px+8,top-10],[px+12,top]],1.8),0);
  LS(s,sol,curve([[px-sw+4,top+2],[px-sw*0.6,py+10],[px-2,py+2]],6));LS(s,sol,curve([[px+sw-4,top+2],[px+sw*0.6,py+10],[px+2,py+2]],6));
  var pegs=[px,px+f*RR(R,88,100),px-f*RR(R,88,96)];var rail=RP(4,py-6,296,py+4);
  pegs.forEach(function(x){LY(s,sol,EP(x,py-1,4.5,4.5),0);});
  var sx=pegs[1],sc=[[sx-12,py+2],[sx+12,py+2],[sx+18,py+120],[sx+2,py+118],[sx-4,py+40],[sx-10,py+110],[sx-24,py+112]];
  var sp=[];for(var y=py+14;y<py+120;y+=12)sp.push([[sx-30,y],[sx+30,y+2]]);clipIn(s,[serp(sp)],sc,sol.slice());LY(s,sol,sc,0);LS(s,sol,fringe(sx+2,sx+18,py+119,6,2,R));LS(s,sol,fringe(sx-24,sx-10,py+111,6,2,R));
  var cx2=pegs[2];var cap=blob([[cx2-16,py+20],[cx2-14,py+4],[cx2,py-2],[cx2+16,py+6],[cx2+18,py+20]],5);LY(s,sol,[[cx2-18,py+20],[cx2+30*-f+0,py+24],[cx2+18,py+20]],0);clipIn(s,[hatch(cap,2,45)],cap,sol.slice());LY(s,sol,cap,0);
  LY(s,sol,rail,1.4,0);var bg=[],dy=RR(R,128,134);bg.push(RP(4,dy-4,296,dy));bg.push(zz(4,296,dy,192,RR(R,8,10)));bg.push(hatch(RP(4,4,296,dy-4),RR(R,7.5,8.5),RR(R,40,60)));
  bg.push(RP(4,188,296,196));behind(s,[].concat(bg.slice(0,2),bg[2],bg.slice(3)),sol);return s;});

S('Tripod shoe last on a bench',['Three Sizes of Foot','Heel, Sole, Tacks','The Cobbler’s Anvil','Resoled by Friday','Iron Foot Upturned'],function(R){
  var s=[],sol=[],f=sgn(R),by=RR(R,160,166),cx=150+f*RR(R,-20,-6),hub=[cx,by-RR(R,62,68)];
  function last(c,a,L){var d=[Math.cos(a),Math.sin(a)],n=[-d[1],d[0]];function P(u,v){return [c[0]+d[0]*u+n[0]*v,c[1]+d[1]*u+n[1]*v];}return blob([P(0,-L*0.34),P(L*0.45,-L*0.4),P(L*0.95,-L*0.2),P(L,0.06*L),P(L*0.5,L*0.12),P(0,L*0.14),P(-L*0.08,-L*0.1)],5);}
  var up=[hub[0],hub[1]-30],ls=last([up[0]-f*22,up[1]-4],f>0?0:PI,48);
  var shoe=blob([[up[0]-f*26,up[1]-6],[up[0]-f*22,up[1]-18],[up[0]+f*8,up[1]-20],[up[0]+f*28,up[1]-14],[up[0]+f*24,up[1]-4]],5);
  var lace=[];for(var i=0;i<5;i++){var x=up[0]-f*16+f*i*6;lace.push([x,up[1]-19],[x+f*3,up[1]-15]);}LS(s,sol,lace);clipIn(s,[hatch(shoe,1.8,f*20)],shoe,sol.slice());LY(s,sol,shoe,0);
  LY(s,sol,ls,0);LY(s,sol,tube([hub,up],function(){return 3;}).P,1.3,90);
  var lA=last([hub[0]+f*30,hub[1]+8],f>0?0.35:PI-0.35,40),lB=last([hub[0]-f*28,hub[1]+10],f>0?PI-0.3:0.3,36);
  [lA,lB].forEach(function(P){clipIn(s,[hatch(P,2,f*70)],P,sol.slice());LY(s,sol,P,0);});
  LY(s,sol,tube([[hub[0]-f*24,hub[1]+8],[hub[0]+f*28,hub[1]+6]],function(){return 3;}).P,0);LY(s,sol,EP(hub[0],hub[1]+2,6,6),1,0);
  LY(s,sol,tube([[hub[0],hub[1]+6],[cx,by-8]],function(u){return 3+u*1.5;}).P,1.3,90);LY(s,sol,[[cx-22,by],[cx-8,by-10],[cx+8,by-10],[cx+22,by]],1.6,0);
  var hm=cx+f*RR(R,70,80);LY(s,sol,[[hm-f*30,by-4],[hm+f*20,by-6],[hm+f*20,by-2],[hm-f*30,by]],1.4,0);LY(s,sol,EP(hm+f*24,by-6,6,6),0);LY(s,sol,RP(hm+f*20,by-10,hm+f*30,by-2),1,90);
  var tin=cx-f*RR(R,72,84);LY(s,sol,EP(tin,by-14,12,3),0);LY(s,sol,RP(tin-12,by-14,tin+12,by),1.4,90);
  var so=[[tin-f*40,by+6],[tin-f*6,by+5],[tin-f*2,by+10],[tin-f*42,by+10]];LY(s,sol,so,0);
  var bg=[];tableS(bg,R,by,'none');for(var j=0;j<6;j++){var ax=RR(R,20,280),ay=RR(R,14,30);bg.push([[ax-40,ay+10],[ax+40,ay+10]]);bg.push([[ax-6,ay+10],[ax-6,ay+40]]);bg.push(RP(ax-8,ay+40,ax-4,ay+70));}
  bg.push(rows(4,296,8,by-4,RR(R,9,10.5)));behind(s,bg,sol);return s;});

S('Boot scraper by a door',['Wipe Your Feet','Iron Scrolls','Back from the Field','Mud Stays Outside','The Front Step'],function(R){
  var s=[],sol=[],f=sgn(R),sy=RR(R,170,174),sx=150+f*RR(R,56,72),sw=RR(R,22,26),sh=RR(R,30,34);
  var sc=[[sx-sw,sy],[sx-sw,sy-sh],[sx+sw,sy-sh],[sx+sw,sy]];s.push([[sx-sw,sy-sh*0.45],[sx+sw,sy-sh*0.45]]);LY(s,sol,RP(sx-sw,sy-sh*0.45-1.5,sx+sw,sy-sh*0.45+1.5),0);
  s.push(spiral(sx-sw+6,sy-sh-6,0.8,6,1.6,0));s.push(spiral(sx+sw-6,sy-sh-6,0.8,6,1.6,PI));LS(s,sol,sc);LS(s,sol,[[sx-sw+4,sy-sh],[sx-sw+4,sy]]);LS(s,sol,[[sx+sw-4,sy-sh],[sx+sw-4,sy]]);
  var bt=[sx-f*RR(R,54,62),sy-RR(R,0,2)];var boot=[[bt[0]-12,bt[1]-52],[bt[0]+8,bt[1]-52],[bt[0]+9,bt[1]-14],[bt[0]+30,bt[1]-8],[bt[0]+31,bt[1]],[bt[0]-12,bt[1]]];boot=boot.map(function(p){return [f>0?p[0]:2*bt[0]-p[0],p[1]];});
  clipIn(s,[hatch(boot,1.6,40)],RP(bt[0]-40,bt[1]-20,bt[0]+40,bt[1]),sol.slice());clipIn(s,[hatch(boot,3.4,-30)],boot,sol.slice());LY(s,sol,boot,0);
  var dx=150-f*RR(R,30,44),dw=RR(R,48,52),dt=RR(R,18,24),dbase=sy-14;var mat=[[dx-dw+4,dbase+2],[dx+dw-4,dbase+2],[dx+dw+4,sy+10],[dx-dw-4,sy+10]];LY(s,sol,mat,0);clipIn(s,[zz(dx-dw-4,dx+dw+4,dbase+2,sy+10,1.8)],mat);
  var door=RP(dx-dw,dt,dx+dw,dbase);var pans=[RP(dx-dw+8,dt+10,dx-4,dt+70),RP(dx+4,dt+10,dx+dw-8,dt+70),RP(dx-dw+8,dt+80,dx-4,dbase-10),RP(dx+4,dt+80,dx+dw-8,dbase-10)];
  LY(s,sol,EP(dx+f*(dw-10),dt+76,3,3),0);var lb=RP(dx-14,dt+74,dx+14,dt+80);LY(s,sol,lb,0);pans.forEach(function(P){LY(s,sol,P,0);var I=RP(P[0][0]+3,P[0][1]+3,P[2][0]-3,P[2][1]-3);s.push(poly(I));});
  var ins=RP(dx-dw,dt,dx+dw,dbase);clipIn(s,[hatch(ins,2.4,90)],ins,sol.slice());LY(s,sol,door,0);var fr=RP(dx-dw-6,dt-8,dx+dw+6,dbase);LY(s,sol,fr,0);
  var st1=RP(dx-dw-14,dbase,dx+dw+14,sy-4);LY(s,sol,st1,1.4,0);var bg=[],st2=[[4,sy-4],[296,sy-4]];bg.push(st2);bg.push(rows(4,296,sy,195,RR(R,3.8,4.6)));
  bg.push(brickS(4,4,296,sy-4,RR(R,18,22),RR(R,7,8)));behind(s,bg,sol);return s;});

S('Safety razor and shaving mug',['Lather and Steel','Before the Train','Badger Bristle','Mirror Fogged Over','Sunday Morning Shave'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,152,158),mx=150+f*RR(R,-30,-16),mw=RR(R,24,27),mh=RR(R,40,44);
  var brx=mx-f*6,bt=ty-mh-RR(R,26,32),bh=[[brx-7,ty-mh+6],[brx+7,ty-mh+6],[brx+9,ty-mh-14],[brx-9,ty-mh-14]];
  var bri=blob([[brx-10,ty-mh-14],[brx-16,bt+14],[brx-10,bt],[brx,bt-4],[brx+10,bt],[brx+16,bt+14],[brx+10,ty-mh-14]],5);clipIn(s,[zz(brx-17,brx+17,bt-4,ty-mh-12,1.6)],bri);LY(s,sol,bri,0);LY(s,sol,bh,1.4,0);
  var foam=scallop(mx,ty-mh,mw,4,12,0.4);foam.pop();LY(s,sol,foam.filter(function(p){return p[1]<=ty-mh+1;}).concat([[mx-mw,ty-mh+1]]),0);
  var mug=[[mx-mw,ty-mh],[mx+mw,ty-mh],[mx+mw*0.94,ty],[mx-mw*0.94,ty]];var hd=arc(mx+f*mw*1.0,ty-mh*0.5,mw*0.42,mh*0.3,-PI/2,PI/2).map(function(p){return [f>0?p[0]:2*mx-p[0],p[1]];});LS(s,sol,hd);
  var band=[[mx-mw*0.98,ty-mh*0.62],[mx+mw*0.98,ty-mh*0.62],[mx+mw*0.97,ty-mh*0.5],[mx-mw*0.97,ty-mh*0.5]];LY(s,sol,band,1.2,0);clipIn(s,[hatch(mug,1.6,f*80)],f>0?RP(mx+mw*0.45,ty-mh,mx+mw,ty):RP(mx-mw,ty-mh,mx-mw*0.45,ty),sol.slice());LY(s,sol,mug,0);
  var rx=mx+f*RR(R,66,76),st=RP(rx-14,ty-6,rx+14,ty);var hdl=RP(rx-3,ty-60,rx+3,ty-6);var head=RP(rx-18,ty-70,rx+18,ty-62);var gd=RP(rx-16,ty-66,rx+16,ty-63);
  LY(s,sol,head,0);s.push(comb(rx-18,rx+18,ty-62,2,2.6));LY(s,sol,RP(rx-5,ty-62,rx+5,ty-59),0);clipIn(s,[zz(rx-3,rx+3,ty-56,ty-10,1.4)],hdl);LY(s,sol,hdl,0);LY(s,sol,st,1.2,0);
  var sd=mx-f*RR(R,64,72);var dish=[[sd-24,ty-8],[sd+24,ty-8],[sd+18,ty],[sd-18,ty]];var soap=rrect(sd-15,ty-17,sd+15,ty-8,3);LY(s,sol,soap,0);s.push([[sd-9,ty-13],[sd+9,ty-13]]);LY(s,sol,dish,1.3,0);
  var mr=[150+f*RR(R,-6,6),ty-RR(R,100,106)],mR=RR(R,40,44);LY(s,sol,EP(mr[0],mr[1],mR*0.84,mR*0.84),0);s.push([[mr[0]-mR*0.4,mr[1]-mR*0.2],[mr[0]-mR*0.1,mr[1]-mR*0.5]]);var mf=EP(mr[0],mr[1],mR,mR);clipIn(s,[spiral(mr[0],mr[1],mR*0.84,mR,3)],mf,sol.slice());LY(s,sol,mf,0);LS(s,sol,[[mr[0],mr[1]-mR],[mr[0]-14,6],[mr[0]+14,6],[mr[0],mr[1]-mR]]);
  return onTable(s,R,ty,sol);});

S('Set square and protractor',['Ninety, Sixty, Thirty','Drawing Office','Measure Twice','Angles on Tracing Paper','Construction Lines'],function(R){
  var s=[],sol=[],f=sgn(R),pc=[150+f*RR(R,30,46),RR(R,128,136)],pr=RR(R,46,50),pa=RR(R,-0.12,0.12);
  var pen=[[pc[0]-f*120,RR(R,170,178)],[pc[0]-f*10,RR(R,182,186)]];var pn=lens(pen[0],pen[1],0.1);var pb=tube(pen,function(){return 3;}).P;
  LY(s,sol,[[pen[1][0],pen[1][1]],[pen[1][0]+f*10,pen[1][1]+0.6],[pen[1][0],pen[1][1]+0.0]],0);clipIn(s,[hatch(pb,2,0)],pb,sol.slice());LY(s,sol,pb,0);
  var outer=rot([[pc[0]-pr,pc[1]]].concat(arc(pc[0],pc[1],pr,pr,PI,TAU).slice(1)),pc[0],pc[1],pa),inner=rot([[pc[0]-pr*0.62,pc[1]]].concat(arc(pc[0],pc[1],pr*0.62,pr*0.62,PI,TAU).slice(1)),pc[0],pc[1],pa);
  s.push(rot(ticks37(pc,pr,PI,TAU,36,3),pc[0],pc[1],pa));s.push(rot([[pc[0]-pr*0.62,pc[1]],[pc[0]+pr*0.62,pc[1]]],pc[0],pc[1],pa));s.push(rot([[pc[0],pc[1]],[pc[0],pc[1]-pr*0.62]],pc[0],pc[1],pa));
  LY(s,sol,poly(inner).slice(0,-1),0);LY(s,sol,outer,0);
  var sq=[[150-f*RR(R,110,120),RR(R,150,156)]];var A0=sq[0],A1=[A0[0]+f*RR(R,140,150),A0[1]-RR(R,6,10)],A2=[A0[0]+f*14,A0[1]-RR(R,120,128)];var cen=[(A0[0]+A1[0]+A2[0])/3,(A0[1]+A1[1]+A2[1])/3];
  var In=[A0,A1,A2].map(function(p){return lerp(cen,p,0.5);});s.push(poly(In));var mk=[];for(var t=0.06;t<0.95;t+=0.03){var p=lerp(A0,A1,t),q=lerp(A0,A2,t*0.98);mk.push(p,[p[0],p[1]-(Math.round(t*33)%5?2:4)],p);}s.push(mk);
  var ring=[A0,A1,A2];HX(s,[ring,In],2.2,f*60);LY(s,sol,ring,0);
  var con=[];con.push(arc(A1[0]-f*10,A1[1]-50,40,40,PI*0.8,PI*1.7));con.push([[A2[0],A2[1]],[pc[0]+f*40,pc[1]-pr-4]]);con.push([[A0[0]-f*6,A0[1]+8],[pc[0]+f*pr,pc[1]+8]]);behind(s,con,sol.slice());
  var paper=rot(RP(30,18,270,190),150,104,RR(R,-0.04,0.04));var bg=[];bg.push(poly(paper));var board=RP(4,4,296,196);var o=sol.slice();o.push(paper);behind(s,[hatch(board,RR(R,4,4.6),RR(R,20,40))].reduce(function(a,b){return a.concat(b);},[]),o);
  behind(s,bg,sol);var tsq=RP(4,8,296,14);behind(s,hatch(tsq,1.6,0).concat([poly(tsq)]),sol);return s;});

S('Vinyl record and sleeve',['Side Two, Track One','Needle Down','Crate Digging','Thirty-Three and a Third','Sleeve Notes'],function(R){
  var s=[],sol=[],f=sgn(R),sy=RR(R,176,180),rc=[150+f*RR(R,16,30),sy-RR(R,64,68)],rr=RR(R,62,66),sl=RR(R,124,130),sx=rc[0]-f*RR(R,44,54);
  LY(s,sol,EP(rc[0],rc[1],1.6,1.6),0);var lab=EP(rc[0],rc[1],rr*0.3,rr*0.3);s.push(spiral(rc[0],rc[1],3,rr*0.12,1.5));clipIn(s,[hatch(lab,1.8,f*30)],EP(rc[0],rc[1],rr*0.3,rr*0.3),[EP(rc[0],rc[1],rr*0.14,rr*0.14)]);LY(s,sol,lab,0);
  var disc=EP(rc[0],rc[1],rr,rr);s.push(spiral(rc[0],rc[1],rr*0.33,rr*0.97,RR(R,16,18)));var gl=[[rc[0]-rr*0.6,rc[1]-rr*0.5],[rc[0]-rr*0.2,rc[1]-rr*0.85]];LY(s,sol,disc,0);
  var S0=[[sx-sl/2,sy-sl],[sx+sl/2,sy-sl],[sx+sl/2,sy],[sx-sl/2,sy]];var pat=[];for(var k=1;k<6;k++){var c=sl*0.08*k;pat.push(poly(RP(sx-sl/2+c,sy-sl+c,sx+sl/2-c,sy-c)));}
  var o=sol.slice();clipIn(s,pat,S0,o);clipIn(s,hatch(RP(sx-sl/2+sl*0.08,sy-sl+sl*0.08,sx+sl/2-sl*0.08,sy-sl*0.08),2.2,f*45),S0,o.concat([RP(sx-sl/2+sl*0.16,sy-sl+sl*0.16,sx+sl/2-sl*0.16,sy-sl*0.16)]));LY(s,sol,S0,0);
  var cr=RP(4,sy-RR(R,90,96),296,sy);var sp=[],x=8;while(x<292){var w=RR(R,2.5,5);sp.push([x,cr[0][1]-RR(R,4,30)]);x+=w;}var spines=[];sp.forEach(function(p,i){spines.push(i%2?[[p[0],sy-1],[p[0],p[1]]]:[[p[0],p[1]],[p[0],sy-1]]);});
  var tops=[];sp.forEach(function(p,i){tops.push(p,[sp[i+1]?sp[i+1][0]:p[0],p[1]]);});var bg=[];bg.push(serp(spines.map(function(a){return a;})));bg.push(tops);bg.push(RP(4,sy,296,sy+8));
  bg.push(hatch(RP(4,sy,296,sy+8),1.6,0));bg.push(rows(4,296,sy+12,195,4));bg.push(zz(4,296,6,cr[0][1]-34,RR(R,6,7)));behind(s,[].concat(bg.slice(0,3),bg[3],bg.slice(4)),sol);return s;});

S('Cafetière on a tray',['Four Minutes, Then Press','Plunger Up','Two Cups Poured','Grounds Settling','Slow Breakfast'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),cx=150-f*RR(R,24,36),cw=RR(R,22,25),ch=RR(R,76,82);
  var knob=EP(cx,ty-ch-22,6,5);LY(s,sol,knob,1,0);LS(s,sol,[[cx,ty-ch-17],[cx,ty-ch*0.38]]);LY(s,sol,EP(cx,ty-ch-10,cw+2,3),0);LY(s,sol,RP(cx-cw-2,ty-ch-10,cx+cw+2,ty-ch-4),1.3,0);
  LY(s,sol,[[cx-f*cw,ty-ch+2],[cx-f*(cw+8),ty-ch-4],[cx-f*cw,ty-ch+8]],0);
  var hd=[[cx+f*cw,ty-ch+10],[cx+f*(cw+16),ty-ch+12],[cx+f*(cw+18),ty-24],[cx+f*cw,ty-20],[cx+f*cw,ty-28],[cx+f*(cw+10),ty-30],[cx+f*(cw+9),ty-ch+20],[cx+f*cw,ty-ch+18]];LY(s,sol,hd,1.4,90);
  [0.15,0.55,0.95].forEach(function(t){var y=ty-ch+ch*t*0.96;LY(s,sol,RP(cx-cw-1,y-2,cx+cw+1,y+2),0);});
  var gl=RP(cx-cw,ty-ch-4,cx+cw,ty-4),cf=RP(cx-cw,ty-ch*0.38,cx+cw,ty-4);s.push(EP(cx,ty-ch*0.38,cw,2));clipIn(s,[hatch(cf,1.3,0)],cf,sol.slice());s.push([[cx-cw*0.6,ty-ch+6],[cx-cw*0.6,ty-ch*0.45]]);LY(s,sol,gl,0);
  LY(s,sol,[[cx-cw-4,ty-4],[cx+cw+4,ty-4],[cx+cw+2,ty],[cx-cw-2,ty]],1,0);
  var c1=cup37(s,sol,cx+f*RR(R,62,70),ty+2,RR(R,13,15),f);var c2=cup37(s,sol,cx+f*RR(R,104,112),ty-4,RR(R,12,14),-f);
  var tray=[[cx-cw-40*1,ty+8]];tray=[[Math.min(cx-f*60,cx+f*140),ty-10],[Math.max(cx-f*60,cx+f*140),ty-10],[Math.max(cx-f*60,cx+f*140)+8,ty+8],[Math.min(cx-f*60,cx+f*140)-8,ty+8]];LY(s,sol,tray,0);var tf=[[tray[3][0],ty+8],[tray[2][0],ty+8],[tray[2][0],ty+12],[tray[3][0],ty+12]];LY(s,sol,tf,1.2,0);
  clipIn(s,[hatch(tray,2.2,0)],tray,sol.slice());return onTable(s,R,ty+12,sol);});

S('Preserving jars of pickles',['Put Up in August','Dill and Garlic','Vinegar and Brine','Larder Shelf','Sealed with Wire'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,158,164),xs=[150-f*RR(R,74,82),150+f*RR(R,-4,4),150+f*RR(R,74,82)],ws=[RR(R,26,28),RR(R,30,32),RR(R,24,26)],hs=[RR(R,82,88),RR(R,96,102),RR(R,70,76)];
  [1,0,2].forEach(function(i){var x=xs[i],w=ws[i],h=hs[i],top=ty-h;
    var lid=EP(x,top-4,w*0.86,5);LY(s,sol,lid,0);LS(s,sol,[[x-w*0.86,top-4],[x-w*0.86,top+4],[x+w*0.86,top+4],[x+w*0.86,top-4]]);
    LS(s,sol,[[x-w*0.6,top-8],[x-w*0.66,top+14],[x+w*0.66,top+14],[x+w*0.6,top-8]]);
    var jar=[[x-w*0.8,top+4]].concat(arc(x-w+6,top+16,6,10,-PI/2,PI).slice(0)).concat([[x-w,ty-6]]).concat(arc(x,ty-6,w,6,PI,0).reverse().reverse().slice(0)).concat([[x+w,top+16]]).concat(arc(x+w-6,top+16,6,10,0,-PI/2)).concat([[x+w*0.8,top+4]]);
    jar=[[x-w*0.8,top+4],[x-w,top+18],[x-w,ty-4],[x-w*0.8,ty],[x+w*0.8,ty],[x+w,ty-4],[x+w,top+18],[x+w*0.8,top+4]];
    var fill=[],lvl=top+RR(R,18,24);
    if(i===0){fill.push(scallopRows(x-w,x+w,lvl+8,ty-4,9,7));}
    else if(i===1){for(var y2=ty-6;y2>lvl;y2-=8.5){for(var x2=x-w+4;x2<x+w-6;x2+=9){var a=RR(R,1.2,1.9);fill.push(lens([x2,y2+8],[x2+6*Math.cos(a)*0.4,y2-14],3.2));}}}
    else{fill.push(waterS(R,x-w,x+w,lvl+5,ty-4,5,2));}
    var o=sol.slice();clipIn(s,fill,jar,o);clipIn(s,[[[x-w,lvl],[x+w,lvl]]],jar,o);clipIn(s,[[[x-w*0.6,top+22],[x-w*0.62,ty-10]]],jar,o);
    var lab=RP(x-w*0.6,ty-h*0.45,x+w*0.6,ty-h*0.25);if(i!==1){LY(s,sol,lab,0);s.push([[x-w*0.4,ty-h*0.37],[x+w*0.4,ty-h*0.37]]);}
    LY(s,sol,jar,0);});
  var gx=150+f*RR(R,40,48);var gk=lens([gx-16,ty-2],[gx+18,ty-5],4.5);LY(s,sol,gk,0);
  return wallT(s,R,ty,sol);});

S('Biscuit tin and a glass of milk',['Lid Off, One Each','Custard Creams','After School','Shortbread Fingers','The Tin on the Top Shelf'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,154,160),tx=150-f*RR(R,14,24),tr=RR(R,46,50),th=RR(R,32,36),ry=tr*0.32;
  var lx=tx-f*RR(R,74,82),lr=RR(R,40,44),lc=[lx,ty-lr*0.98];var lid=EP(lc[0],lc[1],lr*0.42,lr);LY(s,sol,EP(lc[0]+f*2,lc[1],lr*0.3,lr*0.8),0);s.push(scallop(lc[0]+f*2,lc[1],lr*0.24,lr*0.66,10,0.12));
  clipIn(s,[hatch(lid,1.8,0)],lid,sol.slice());LY(s,sol,lid,0);LY(s,sol,[[lc[0]-lr*0.42,lc[1]],[lc[0]-lr*0.42-f*6,lc[1]],[lc[0]-lr*0.42-f*6,ty],[lc[0]-lr*0.42,ty]].map(function(p){return p;}),0);
  var gx=tx+f*RR(R,84,92);glass37(s,sol,R,gx,ty,RR(R,14,16),RR(R,50,56),0.8);
  var bs=[];for(var i=0;i<7;i++){var a=i/7*TAU+R(),r=tr*RR(R,0.15,0.62),c=[tx+Math.cos(a)*r,ty-th+Math.sin(a)*r*0.32-4];bs.push(c);}
  bs.sort(function(a,b){return b[1]-a[1];});bs.forEach(function(c,i){if(i%2){var P=rrect(c[0]-11,c[1]-3.5,c[0]+11,c[1]+3.5,2);LY(s,sol,P,0);s.push([[c[0]-8,c[1]],[c[0]+8,c[1]]]);}else{var E=EP(c[0],c[1]-1,9,4);LY(s,sol,E,0);s.push(scallop(c[0],c[1]-1,6,2.6,8,0.2));}});
  var rim=EP(tx,ty-th,tr,ry);var inn=EP(tx,ty-th,tr-3,ry-1.5);clipIn(s,[hatch(inn,2.6,0)],inn,sol.slice());LY(s,sol,rim,0);
  var side=[[tx-tr,ty-th],[tx-tr,ty]].concat(arc(tx,ty,tr,ry,PI,0).reverse()).concat([[tx+tr,ty-th]]);side=[[tx-tr,ty-th],[tx-tr,ty]].concat(arc(tx,ty,tr,ry,PI,0).slice(1)).concat([[tx+tr,ty-th]]);
  side=[[tx-tr,ty-th],[tx-tr,ty-ry]].concat(arc(tx,ty-ry,tr,ry,PI,0).reverse().length?arc(tx,ty-ry,tr,ry,0,PI).reverse():[]).concat([[tx+tr,ty-ry],[tx+tr,ty-th]]);
  var band=[];for(var k=0;k<5;k++){var yy=ty-th+6+k*5;band.push(arc(tx,yy,tr,ry,0,PI));}var o=sol.slice();clipIn(s,[serp(band)],side,o);
  var pl=[];for(var j=0;j<10;j++){var a2=j/10*PI;pl.push(EP(tx+Math.cos(a2)*tr*0.92,ty-th*0.45+Math.sin(a2)*ry,3,3).concat([[tx+Math.cos(a2)*tr*0.92+3,ty-th*0.45+Math.sin(a2)*ry]]));}clipIn(s,pl,side,o);LY(s,sol,side,0);
  return onTable(s,R,ty,sol);});

S('Quiche on a cooling rack',['One Slice Gone','Leek and Gruyère','Fluted Edge','Out of the Oven','Short Crust, Set Middle'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,148,154),cx=150+f*RR(R,-16,0),cy=ty-RR(R,22,26),qr=RR(R,72,78),qy=qr*0.34;
  var cut0=-PI/2+f*RR(R,0.1,0.3),cut1=cut0+f*0.8;
  var sv=[[cx+f*qr*0.3,cy-qy*0.1],[cx+f*qr*1.1,cy-qy*1.6],[cx+f*qr*1.25,cy-qy*1.5],[cx+f*qr*0.42,cy+qy*0.05]];LY(s,sol,sv,1.2,f*30);
  var filling=EP(cx,cy,qr-6,qy-2.2);var dots=[];for(var i=0;i<22;i++){var a=R()*TAU,r=Math.sqrt(R())*0.85;var p=[cx+Math.cos(a)*(qr-6)*r,cy+Math.sin(a)*(qy-2)*r];dots.push(poly(EP(p[0],p[1],RR(R,2.4,4),RR(R,1,1.6))));}
  var wedge=[[cx,cy]].concat(arc(cx,cy,qr+2,qy+1,Math.min(cut0,cut1),Math.max(cut0,cut1)));var o=sol.slice();o.push(wedge);
  clipIn(s,dots,filling,o);clipIn(s,[scallop(cx,cy,qr,qy,40,0.05)],EP(cx,cy,qr+4,qy+4),[wedge]);
  var ws=[[cx,cy],[cx,cy+10]];s.push(ws);var e0=[cx+Math.cos(cut0)*qr,cy+Math.sin(cut0)*qy],e1=[cx+Math.cos(cut1)*qr,cy+Math.sin(cut1)*qy];s.push([[cx,cy],e0,[e0[0],e0[1]+10],[cx,cy+10]]);s.push([[cx,cy],e1,[e1[0],e1[1]+10],[cx,cy+10]]);
  var sideP=[[cx-qr,cy]].concat(arc(cx,cy+10,qr,qy,PI,0).reverse().length?arc(cx,cy+10,qr,qy,0,PI).reverse():[]).concat([[cx+qr,cy]]);
  var fl=[];for(var a3=0.1;a3<PI;a3+=0.12){var x=cx+Math.cos(a3)*qr,y=cy+Math.sin(a3)*qy;fl.push([x,y],[x,y+10]);}clipIn(s,[fl],sideP.concat(arc(cx,cy,qr,qy,0,PI)),o);
  LY(s,sol,EP(cx,cy,qr,qy),0);LY(s,sol,sideP,0);
  var rk=[[cx-qr-20,cy+qy+6],[cx+qr+20,cy+qy+6],[cx+qr+34,ty],[cx-qr-34,ty]];var gr=[];for(var t=0;t<=1.001;t+=0.07)gr.push([lerp(rk[0],rk[3],t),lerp(rk[1],rk[2],t)]);var wv=[];for(var u=0;u<=1.001;u+=0.045)wv.push([lerp(rk[0],rk[1],u),lerp(rk[3],rk[2],u)]);
  clipIn(s,[serp(gr),serp(wv)],rk,sol.slice());LY(s,sol,rk,0);[0,1].forEach(function(k){var p=lerp(rk[3],rk[2],k?0.95:0.05);LY(s,sol,RP(p[0]-2,ty,p[0]+2,ty+4),0);});
  var gl=cx-f*RR(R,110,118),glove=blob([[gl-14,ty+2],[gl-18,ty-30],[gl-4,ty-44],[gl+12,ty-36],[gl+16,ty-14],[gl+18,ty+2]],5);LY(s,sol,glove,0);clipIn(s,[scallopRows(gl-20,gl+20,ty-44,ty,5,4)],glove);
  return onTable(s,R,ty+4,sol);});

S('Bread bin with a loaf',['Fresh This Morning','Roll-Top Bin','Heel of the Loaf','Three Slices Cut','Tea and Toast Soon'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,156,162),bx=150-f*RR(R,40,54),bw=RR(R,62,68),bh=RR(R,70,76);
  var lx=bx+f*RR(R,62,74),board=[[lx-56,ty-6],[lx+60,ty-6],[lx+66,ty],[lx-62,ty]];
  var kn=[[lx+f*40,ty-10],[lx+f*96,ty-16],[lx+f*96,ty-12],[lx+f*40,ty-6]];var kh=RP(Math.min(lx+f*96,lx+f*126),ty-16,Math.max(lx+f*96,lx+f*126),ty-10);LY(s,sol,kh,1.2,90);LY(s,sol,kn,0);s.push(comb(Math.min(lx+f*42,lx+f*94),Math.max(lx+f*42,lx+f*94),ty-7,1.5,3));
  var sl=[];for(var i=0;i<3;i++){var x=lx+f*(4+i*7);var P=[[x,ty-6],[x,ty-40+i*2],[x+f*5,ty-42+i*2],[x+f*6,ty-6]];sl.push(P);}sl.reverse().forEach(function(P){LY(s,sol,P,0);});
  var loaf=blob([[lx-44,ty-6],[lx-48,ty-30],[lx-30,ty-46],[lx,ty-48],[lx+f*0,ty-6]].map(function(p){return [f>0?p[0]:2*lx-p[0],p[1]];}),5);
  var cr=[];for(var k=0;k<4;k++){var x2=lx-f*(10+k*10);cr.push(lens([x2+f*3,ty-44],[x2-f*6,ty-34],2.2));}clipIn(s,cr,loaf,sol.slice());clipIn(s,[hatch(loaf,2.2,f*40)],RP(lx-60,ty-26,lx+60,ty-6),sol.slice());LY(s,sol,loaf,0);LY(s,sol,board,1.6,0);
  var top=ty-bh,bin=[[bx-bw,ty],[bx-bw,top+22]].concat(quad([bx-bw,top+22],[bx-bw,top],[bx-bw+22,top],10).slice(1)).concat([[bx+bw-22,top]]).concat(quad([bx+bw-22,top],[bx+bw,top],[bx+bw,top+22],10).slice(1)).concat([[bx+bw,ty]]);
  var op=top+RR(R,26,32);var mouth=RP(bx-bw+6,op,bx+bw-6,ty-6);var ls=blob([[bx-bw+10,ty-6],[bx-bw+14,op+12],[bx,op+6],[bx+bw-14,op+12],[bx+bw-10,ty-6]],4);
  var o=sol.slice();clipIn(s,[hatch(ls,2.4,f*30)],ls,o);var oo=o.concat([ls]);clipIn(s,[rows(bx-bw+6,bx+bw-6,op+2,ty-7,3)],mouth,oo);LY(s,sol,ls,0);LY(s,sol,mouth,0);
  LY(s,sol,EP(bx,op-6,7,2.4),0);var tam=[];for(var y=top+6;y<op;y+=4)tam.push([[bx-bw,y],[bx+bw,y]]);clipIn(s,[serp(tam)],bin,sol.slice());LY(s,sol,bin,0);
  return onTable(s,R,ty,sol);});

S('Sugar bowl and tongs',['One Lump or Two','Silver Claws','On the Lace Doily','Afternoon Service','Cubes Stacked High'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),bx=150-f*RR(R,10,22),bw=RR(R,38,42),bh=RR(R,36,40);
  var tg=[[bx+f*RR(R,60,66),ty+8],[bx-f*10,ty-bh-30]];var t1=[[tg[0][0],tg[0][1]],[tg[0][0]-f*2,tg[0][1]-4],[tg[1][0]+f*4,tg[1][1]],[tg[1][0],tg[1][1]+4]];
  var arm1=tube([tg[0],[tg[1][0]+f*6,tg[1][1]]],function(u){return 1.6;}),arm2=tube([[tg[0][0]+f*2,tg[0][1]-1],[tg[1][0]+f*16,tg[1][1]+4]],function(u){return 1.6;});LY(s,sol,arm1.P,0);LY(s,sol,arm2.P,0);
  LY(s,sol,leafStar(tg[1][0]+f*4,tg[1][1],4,0),0);LY(s,sol,leafStar(tg[1][0]+f*17,tg[1][1]+5,4,0.3),0);LY(s,sol,arc(tg[0][0],tg[0][1],4,3,0,TAU),0);
  var cubes=[];for(var i=0;i<6;i++){var c=[bx+RR(R,-bw*0.6,bw*0.6),ty-bh-RR(R,2,14)];cubes.push(c);}cubes.sort(function(a,b){return b[1]-a[1];});
  cubes.forEach(function(c){var z=RR(R,6,7.5),P=[[c[0]-z,c[1]],[c[0]+z,c[1]],[c[0]+z,c[1]-z],[c[0]-z,c[1]-z]],T=[[c[0]-z,c[1]-z],[c[0]+z,c[1]-z],[c[0]+z+3,c[1]-z-3],[c[0]-z+3,c[1]-z-3]],Sd=[[c[0]+z,c[1]],[c[0]+z+3,c[1]-3],[c[0]+z+3,c[1]-z-3],[c[0]+z,c[1]-z]];
    LY(s,sol,T,0);LY(s,sol,Sd,1,90);LY(s,sol,P,0);});
  var rim=EP(bx,ty-bh,bw,bw*0.24);var bowl=[[bx-bw,ty-bh]].concat(cubic([bx-bw,ty-bh],[bx-bw,ty-6],[bx-bw*0.4,ty-8],[bx-bw*0.3,ty-8],10).slice(1)).concat([[bx+bw*0.3,ty-8]]).concat(cubic([bx+bw*0.3,ty-8],[bx+bw*0.4,ty-8],[bx+bw,ty-6],[bx+bw,ty-bh],10).slice(1));
  var o=sol.slice();clipIn(s,[hatch(rim,2.2,0)],rim,o);LY(s,sol,rim,0);[-1,1].forEach(function(k){LS(s,sol,arc(bx+k*(bw+5),ty-bh+10,7,9,k>0?-PI/2:PI/2,k>0?PI/2:1.5*PI));});
  clipIn(s,[hatch(bowl,1.6,f*80)],f>0?RP(bx+bw*0.4,ty-bh,bx+bw+2,ty):RP(bx-bw-2,ty-bh,bx-bw*0.4,ty),sol.slice());clipIn(s,[scallop(bx,ty-bh*0.55,bw*0.82,3,14,0.6).filter(function(p,i,a){return true;})],bowl,sol.slice());LY(s,sol,bowl,0);LY(s,sol,[[bx-bw*0.34,ty-8],[bx+bw*0.34,ty-8],[bx+bw*0.42,ty],[bx-bw*0.42,ty]],1.2,0);
  var lid=[bx-f*RR(R,74,82),ty];var LD=EP(lid[0],lid[1]-24,8,24);LY(s,sol,EP(lid[0]-f*8,lid[1]-24,3,5),0);LY(s,sol,LD,1.6,90);
  var dl=EP(bx,ty+6,bw*2.1,10);var holes=[];for(var j=0;j<14;j++){var a=j/14*TAU;holes.push(poly(EP(bx+Math.cos(a)*bw*1.7,ty+6+Math.sin(a)*7.6,3,1.4)));}clipIn(s,holes,dl,sol.slice());var de=scallop(bx,ty+6,bw*2.1,10,30,0.05);LY(s,sol,de.slice(0,-1),0);
  return onTable(s,R,ty+4,sol);});

// ---- batch 37 chunk B: kitchen, leisure, machines, places ----
S('Citrus squeezer and oranges',['Fresh Squeezed','Seville in January','Ridged Glass Cone','Pips in the Saucer','Breakfast Juice'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,152,158),jx=150-f*RR(R,18,30),jw=RR(R,40,44);
  var hc=[jx+f*RR(R,70,80),ty-15],hr=RR(R,17,19);var hal=EP(hc[0],hc[1],hr,hr*0.55);var seg=[];for(var i=0;i<10;i++){var a=i*TAU/10;seg.push(hc,[hc[0]+Math.cos(a)*hr*0.8,hc[1]+Math.sin(a)*hr*0.44]);}s.push(seg);s.push(poly(EP(hc[0],hc[1],hr*0.82,hr*0.46)));LY(s,sol,hal,0);
  var hs=[[hc[0]-hr,hc[1]],[hc[0]+hr,hc[1]],[hc[0]+hr*0.8,ty],[hc[0]-hr*0.8,ty]];LY(s,sol,hs,1.4,90);
  var ors=[[hc[0]+f*RR(R,40,46),ty-RR(R,19,21),RR(R,19,21)],[hc[0]+f*RR(R,18,24),ty-RR(R,44,50),RR(R,17,19)]];
  ors.forEach(function(o){var P=EP(o[0],o[1],o[2],o[2]);var dots=[];for(var k=0;k<16;k++){var a=R()*TAU,r=Math.sqrt(R())*o[2]*0.8;dots.push(EP(o[0]+Math.cos(a)*r,o[1]+Math.sin(a)*r,0.7,0.7).concat([[o[0]+Math.cos(a)*r+0.7,o[1]+Math.sin(a)*r]]));}
    var sh=[[o[0]+f*o[2]*0.2,o[1]-o[2]],[o[0]+f*o[2]*1.2,o[1]-o[2]],[o[0]+f*o[2]*1.2,o[1]+o[2]],[o[0]+f*o[2]*0.2,o[1]+o[2]]];var oo=sol.slice();clipIn(s,dots,P,oo);clipIn(s,[hatch(sh,1.5,f*70)],P,oo);LY(s,sol,P,0);LS(s,sol,[[o[0],o[1]-o[2]],[o[0]+2,o[1]-o[2]-4]]);});
  var lf=lens([ors[1][0],ors[1][1]-ors[1][2]-3],[ors[1][0]+f*24,ors[1][1]-ors[1][2]-14],6);LY(s,sol,lf,0);
  var cone=[[jx-14,ty-58],[jx,ty-82],[jx+14,ty-58]];var rid=[];for(var t=0.1;t<0.95;t+=0.11){var b=lerp(cone[0],cone[2],t);rid.push(cone[1],b);}rid.push(cone[1]);s.push(rid);LY(s,sol,cone,0);
  var dish=[[jx-jw,ty-58],[jx+jw,ty-58],[jx+jw*0.75,ty-38],[jx-jw*0.75,ty-38]];LY(s,sol,EP(jx,ty-58,jw,5),0);var sp=[[jx-f*jw,ty-56],[jx-f*(jw+12),ty-60],[jx-f*(jw+2),ty-50]];LY(s,sol,sp,0);clipIn(s,[hatch(dish,2,0)],dish,sol.slice());LY(s,sol,dish,0);
  var jug=[[jx-jw*0.7,ty-38],[jx+jw*0.7,ty-38],[jx+jw*0.76,ty],[jx-jw*0.76,ty]];var hd=arc(jx+f*jw*0.8,ty-20,10,13,-PI/2,PI/2).map(function(p){return [f>0?p[0]:2*jx-p[0],p[1]];});LS(s,sol,hd);
  var juice=[[jx-jw*0.72,ty-26],[jx+jw*0.72,ty-26],[jx+jw*0.76,ty],[jx-jw*0.76,ty]];clipIn(s,[zz(jx-jw,jx+jw,ty-26,ty,1.8)],juice,sol.slice());s.push([[jx-jw*0.72,ty-26],[jx+jw*0.72,ty-26]]);LY(s,sol,jug,0);
  var kn=jx-f*RR(R,70,80);LY(s,sol,[[kn-f*34,ty-3],[kn+f*20,ty-6],[kn+f*20,ty-3],[kn-f*34,ty]],1.2,0);LY(s,sol,RP(Math.min(kn+f*20,kn+f*46),ty-7,Math.max(kn+f*20,kn+f*46),ty-2),1.2,90);
  return onTable(s,R,ty,sol);});

S('Knife block on a counter',['Five Handles','Mise en Place','Sharpened Sunday','Carrots, Rounds','The Cook’s Corner'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,154,160),bx=150-f*RR(R,50,62),bw=RR(R,30,34),bh=RR(R,64,70),lean=f*RR(R,16,22);
  var bd=[[150+f*RR(R,-10,0),ty-8]];var cb=[bd[0][0]-f*10,ty];var board=rrect(Math.min(cb[0],cb[0]+f*150),ty-10,Math.max(cb[0],cb[0]+f*150),ty,3);
  var veg=[];for(var i=0;i<6;i++){var c=[cb[0]+f*(18+i*9),ty-12];veg.push(c);}veg.forEach(function(c){LY(s,sol,EP(c[0],c[1],4.2,2.6),0);});
  var car=tube([[cb[0]+f*76,ty-14],[cb[0]+f*126,ty-18]],function(u){return 5-u*3.6;});LY(s,sol,car.P,0);clipIn(s,[zz(Math.min(cb[0]+f*76,cb[0]+f*126),Math.max(cb[0]+f*76,cb[0]+f*126),ty-24,ty-8,5)],car.P);
  var tc=[cb[0]+f*136,ty-24];var tom=EP(tc[0],tc[1],14,13);LY(s,sol,leafStar(tc[0],tc[1]-12,5,0.3),0);clipIn(s,[hatch(tom,1.8,f*60)],RP(tc[0]+f*4-6,tc[1]-14,tc[0]+f*14+6,tc[1]+14),sol.slice());LY(s,sol,tom,0);
  var kn=[[cb[0]+f*30,ty-12],[cb[0]+f*96,ty-30]];var bl=[[kn[0][0],kn[0][1]],[kn[1][0],kn[1][1]],[kn[1][0]-f*4,kn[1][1]+8],[kn[0][0],kn[0][1]+4]];
  LY(s,sol,board,0);clipIn(s,[hatch(board,2.4,0)],board,sol.slice());
  var base=[[bx-bw,ty],[bx+bw,ty],[bx+bw+lean,ty-bh],[bx-bw+lean,ty-bh]];var top=[[bx-bw+lean,ty-bh],[bx+bw+lean,ty-bh],[bx+bw+lean+8,ty-bh-8],[bx-bw+lean+8,ty-bh-8]];
  var hs=[];for(var k=0;k<5;k++){var u=(k+0.5)/5,p=lerp(top[0],top[1],u),q=[p[0]+4,p[1]-4];var L=RR(R,26,34),dx=lean/bh*L*1.2;var H0=[[q[0]-4,q[1]],[q[0]+4,q[1]],[q[0]+4+dx,q[1]-L],[q[0]-4+dx,q[1]-L]];hs.push(H0);}
  hs.forEach(function(H0){LY(s,sol,EP((H0[2][0]+H0[3][0])/2,H0[2][1],4,1.6),0);var mid=lerp(H0[0],H0[3],0.5),mid2=lerp(H0[1],H0[2],0.5);s.push([lerp(mid,mid2,0.5),[lerp(mid,mid2,0.5)[0],lerp(mid,mid2,0.5)[1]+0.1]]);LY(s,sol,H0,1.4,90);});
  LY(s,sol,top,0);var sl=[];for(var j=0;j<5;j++){var u2=(j+0.5)/5;sl.push([lerp(top[0],top[1],u2),lerp(top[3],top[2],u2)]);}s.push(serp(sl));
  clipIn(s,[hatch(base,2.2,f*-20)],base,sol.slice());LY(s,sol,base,0);var sd=[[bx+bw,ty],[bx+bw+8,ty-8],[bx+bw+lean+8,ty-bh-8],[bx+bw+lean,ty-bh]];if(f<0)sd=[[bx-bw,ty],[bx-bw-8,ty-8],[bx-bw+lean-8,ty-bh-8],[bx-bw+lean,ty-bh]];LY(s,sol,sd,1.4,90);
  var hb=bx-f*RR(R,40,50);LY(s,sol,tube(curve([[hb,ty],[hb-f*4,ty-24],[hb+f*6,ty-44]],4),function(){return 1.2;}).P,0);[0,1,2,3].forEach(function(k){var p=[hb-f*1+f*k*2,ty-12-k*9];LY(s,sol,lens(p,[p[0]-f*14,p[1]-8],3.4),0);});
  return onTable(s,R,ty,sol);});

S('Sardines in a tin',['Key Rolled Back','Five in Oil','Packed Like Sardines','Lunch on the Quay','Silver Sides'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,22,30),cy=RR(R,100,106),tw=RR(R,62,66),th=RR(R,40,42),a=RR(R,-0.08,0.08);
  function T(P){return rot(P,cx,cy,a);}
  var roll=T([[cx+f*tw,cy-th],[cx+f*tw,cy+th]]);var rc=lerp(roll[0],roll[1],0.5);var key=T(RP(cx+f*(tw+4),cy-4,cx+f*(tw+34),cy+4));var kr=EP(cx+f*(tw+44),cy,10,8);LY(s,sol,EP(cx+f*(tw+44),cy,5,3.6),0);LY(s,sol,kr,1.2,0);LY(s,sol,key,0);
  var rl=T(RP(cx+f*(tw-6)-6,cy-th-4,cx+f*(tw-6)+6,cy+th+4));LY(s,sol,rl,0);clipIn(s,[spiral(cx+f*(tw-6),cy-th+2,0.5,5,2),hatch(rl,2.4,0)].reduce(function(a,b){return a.concat(Array.isArray(b[0][0])?b:[b]);},[]),rl);
  var fish=[];var n=5;for(var i=0;i<n;i++){var y=cy-th+8+(2*th-16)*(i+0.5)/n,dir=i%2?1:-1;var nose=[cx+dir*(tw-14),y],tail=[cx-dir*(tw-16),y];fish.push({P:T(fishP(nose,tail,10.5,0.5).P.concat(tailF(tail,-dir,0,7))),n:nose,t:tail,d:dir,y:y});}
  fish.forEach(function(F){var o=sol.slice();clipIn(s,[T(wave(Math.min(F.n[0],F.t[0])+4,Math.max(F.n[0],F.t[0])-4,F.y+1,1.2,5,0)),T(zz(Math.min(F.n[0],F.t[0])+14,Math.max(F.n[0],F.t[0])-10,F.y-8,F.y-1,2.2))],F.P,o);var e=T([[F.n[0]-F.d*7,F.y-1.5]])[0];LY(s,sol,EP(e[0],e[1],1.6,1.6),0);var g=T(arc(F.n[0]-F.d*12,F.y,3,6,F.d>0?PI/2:-PI/2,F.d>0?1.5*PI:PI/2))[0]?T(arc(F.n[0]-F.d*12,F.y,3,6,F.d>0?PI*0.6:-PI*0.4,F.d>0?PI*1.4:PI*0.4)):[];s.push(g);LY(s,sol,F.P,0);});
  var inn=T(rrect(cx-tw+6,cy-th+4,cx+tw-6,cy+th-4,10)),oil=T(rrect(cx-tw+6,cy-th+4,cx+tw-6,cy+th-4,10));LY(s,sol,inn,0);
  var tin=T(rrect(cx-tw,cy-th,cx+tw,cy+th,14));LY(s,sol,tin,0);var tside=T([[cx-tw,cy+th-6],[cx+tw,cy+th-6],[cx+tw,cy+th+6],[cx-tw,cy+th+6]]);LY(s,sol,T(rrect(cx-tw,cy+th-12,cx+tw,cy+th+8,10)),1.4,0);
  var lc=[cx-f*(tw+44),cy+RR(R,34,42)];var lem=[[lc[0]-18,lc[1]+6]].concat(arc(lc[0],lc[1]+6,18,14,PI,TAU).slice(1));var lp=[];for(var k=1;k<5;k++){var aa=PI+k*PI/5;lp.push([lc[0],lc[1]+6],[lc[0]+Math.cos(aa)*15,lc[1]+6+Math.sin(aa)*11]);}lp.push([lc[0],lc[1]+6]);s.push(lp);LY(s,sol,lem,0);
  var br=[cx-f*(tw+44),cy-RR(R,24,30)];var bread=blob([[br[0]-26,br[1]+18],[br[0]-28,br[1]-10],[br[0]-14,br[1]-24],[br[0]+14,br[1]-24],[br[0]+28,br[1]-10],[br[0]+26,br[1]+18]],5);var cr=blob([[br[0]-22,br[1]+14],[br[0]-23,br[1]-8],[br[0]-11,br[1]-19],[br[0]+11,br[1]-19],[br[0]+23,br[1]-8],[br[0]+22,br[1]+14]],5);
  var holes=[];for(var j=0;j<9;j++)holes.push(poly(EP(br[0]+RR(R,-16,16),br[1]+RR(R,-12,10),RR(R,1,2),RR(R,0.8,1.6))));clipIn(s,holes,cr,sol.slice());LY(s,sol,cr,0);LY(s,sol,bread,0);
  var pl=EP(cx-f*44,cy+4,130,84);var o2=sol.slice();clipIn(s,[scallop(cx-f*44,cy+4,120,78,60,0.02)],pl,o2);LY(s,sol,pl,0);
  var bg=[];H(bg,RP(4,4,296,196),RR(R,4.5,5.5),RR(R,30,60));return behind(s,bg,sol);});

S('Soda siphon and glasses',['Splash of Soda','Wire Mesh Bottle','Fizz on Demand','Cocktail Hour','Pull the Lever'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,156,162),sx=150-f*RR(R,24,34),sw=RR(R,22,24),sh=RR(R,92,98);
  var g1=glass37(s,sol,R,sx+f*RR(R,56,62),ty,RR(R,15,17),RR(R,40,44),0.6),g2=glass37(s,sol,R,sx+f*RR(R,96,104),ty-4,RR(R,13,15),RR(R,48,52),0.7);
  [g1,g2].forEach(function(P,i){var c=lerp(P[0],P[2],0.5);var cube=RP(c[0]-5,c[1]-8,c[0]+5,c[1]+2);s.push(poly(rot(cube,c[0],c[1],0.4+i)));});
  var top=ty-sh,head=[[sx-10,top],[sx+10,top],[sx+12,top-14],[sx-6,top-26],[sx-12,top-14]];var spout=[[sx-f*8,top-10],[sx-f*36,top-4],[sx-f*36,top+1],[sx-f*8,top-3]];LY(s,sol,spout,0);
  var lev=[[sx+f*2,top-24],[sx+f*24,top-34],[sx+f*26,top-30],[sx+f*4,top-20]];LY(s,sol,lev,1.2,0);LY(s,sol,head,0);clipIn(s,[hatch(head,1.6,f*60)],head,sol.slice());
  LY(s,sol,RP(sx-sw*0.6,top,sx+sw*0.6,top+8),1.2,90);var bot=[[sx-sw*0.6,top+8]].concat(quad([sx-sw*0.6,top+8],[sx-sw,top+12],[sx-sw,top+26],8).slice(1)).concat([[sx-sw,ty-4],[sx-sw+4,ty],[sx+sw-4,ty],[sx+sw,ty-4],[sx+sw,top+26]]).concat(quad([sx+sw,top+26],[sx+sw,top+12],[sx+sw*0.6,top+8],8).slice(1));
  var mesh=hatch(bot,4.2,45).concat(hatch(bot,4.2,-45));clipIn(s,mesh,bot,sol.slice());LY(s,sol,bot,0);
  var tray=EP(sx+f*40,ty+4,110,8);LY(s,sol,tray,0);clipIn(s,[spiral(sx+f*40,ty+4,0,8,1).length?coilS(sx+f*40,ty+4,10,104,0.07,4):[]],tray,sol.slice());
  var bg=[];var bt=ty-RR(R,64,70);for(var i=0;i<7;i++){var bx=RR(R,10,290),bw=RR(R,7,10),bh2=RR(R,30,48),P=[[bx-bw,ty-8],[bx-bw,ty-8-bh2*0.7],[bx-3,ty-8-bh2*0.82],[bx-3,ty-8-bh2],[bx+3,ty-8-bh2],[bx+3,ty-8-bh2*0.82],[bx+bw,ty-8-bh2*0.7],[bx+bw,ty-8]];bg.push(P);}
  var o=sol.slice();bg.forEach(function(P){behind(s,[P],o);o.push(P);});behind(s,[[[4,ty-8],[296,ty-8]]],sol.concat(bg));wallT(s,R,ty+4,sol.concat(bg));behind(s,hatch(RP(4,4,296,ty-8),RR(R,9,10),RR(R,30,60)),sol.concat(bg));return s;});

S('Pewter tankard on a bar',['Last Orders','Hinged Lid, Thumb Up','Quart of Ale','Polished Behind the Bar','The Regular’s Mug'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,140,146),tx=150-f*RR(R,6,18),tw=RR(R,28,31),th=RR(R,60,64);
  var lid=[[tx-tw-2,ty-th],[tx+tw+2,ty-th],[tx+tw-4,ty-th-8],[tx-tw+4,ty-th-8]];var th2=[[tx+f*(tw+2),ty-th-4],[tx+f*(tw+14),ty-th-16],[tx+f*(tw+18),ty-th-12],[tx+f*(tw+6),ty-th]];
  LY(s,sol,th2,1.2,0);LY(s,sol,EP(tx,ty-th-9,6,2),0);LY(s,sol,lid,1.6,0);
  var hd=tube(curve([[tx+f*tw,ty-th+6],[tx+f*(tw+20),ty-th+8],[tx+f*(tw+22),ty-26],[tx+f*tw,ty-12]],6),function(){return 3.4;});LY(s,sol,hd.P,0);clipIn(s,[hatch(hd.P,1.6,0)],hd.P);
  var body=[[tx-tw,ty-th],[tx+tw,ty-th],[tx+tw*1.1,ty-4],[tx-tw*1.1,ty-4]];var rings=[ty-th+8,ty-th+12,ty-14,ty-10];var rg=[];rings.forEach(function(y,i){rg.push(i%2?[[tx+tw*1.2,y],[tx-tw*1.2,y]]:[[tx-tw*1.2,y],[tx+tw*1.2,y]]);});
  var o=sol.slice();clipIn(s,[serp(rg)],body,o);clipIn(s,[hatch(body,1.4,90)],f>0?RP(tx+tw*0.5,ty-th,tx+tw*1.2,ty):RP(tx-tw*1.2,ty-th,tx-tw*0.5,ty),o);clipIn(s,[[[tx-f*tw*0.55,ty-th+16],[tx-f*tw*0.58,ty-18]]],body,o);LY(s,sol,body,0);
  LY(s,sol,RP(tx-tw*1.12,ty-4,tx+tw*1.12,ty),1.2,0);var mat=RP(tx-tw*1.5,ty,tx+tw*1.5,ty+3);LY(s,sol,mat,0);
  var gx=tx-f*RR(R,90,100);glass37(s,sol,R,gx,ty,13,46,0.85);LY(s,sol,scallop(gx,ty-46,13,3,8,0.4).filter(function(p){return p[1]<=ty-45;}).concat([[gx-13,ty-45]]),0);
  var rail=tube([[4,ty+28],[296,ty+28]],function(){return 3.2;}).P;LY(s,sol,rail,0);clipIn(s,[hatch(rail,1.6,0)],rail);[60,150,240].forEach(function(x){LY(s,sol,RP(x-3,ty+31,x+3,ty+40),0);});
  var bar=RP(4,ty,296,ty+10);LY(s,sol,bar,1.6,0);var front=RP(4,ty+10,296,196);var pn=[];for(var x=4;x<296;x+=48)pn.push(poly(RP(x+6,ty+18,x+42,190)));var o2=sol.slice();clipIn(s,pn,front,o2);clipIn(s,[zz(4,296,ty+10,196,8)],front,o2.concat(pn.map(function(p){return p.slice(0,4);})));
  var sh1=ty-RR(R,66,72),sh2=sh1-RR(R,46,52),bg=[];[sh1,sh2].forEach(function(y,k){bg.push(RP(4,y,296,y+4));var x=10+R()*10;while(x<286){var w=RR(R,6,9),h=RR(R,26,38),b=y;if(R()<0.8)bg.push([[x-w,b],[x-w,b-h*0.6],[x-2,b-h*0.78],[x-2,b-h],[x+2,b-h],[x+2,b-h*0.78],[x+w,b-h*0.6],[x+w,b]]);x+=w*2+RR(R,3,8);}});
  var mir=RP(4,6,296,ty);var o3=sol.slice();bg.forEach(function(P){behind(s,[P],o3);o3.push(P);});behind(s,[rows(4,296,8,ty-2,RR(R,6.5,7.5))],o3);return s;});

S('Tuning fork on a resonator box',['Concert A','Four Hundred and Forty','Struck and Ringing','Physics Bench','Sympathetic Hum'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,158,164),bx=150-f*RR(R,20,32),bw=RR(R,54,60),bh=RR(R,30,34),dp=RR(R,12,15);
  var fx=bx+f*RR(R,-6,6),ft=ty-bh-dp*0.6;var stem=RP(fx-2.5,ft-24,fx+2.5,ft);var U=[[fx-8,ft-96],[fx-8,ft-36]].concat(arc(fx,ft-36,8,10,PI,0).reverse().length?arc(fx,ft-36,8,10,PI,0).slice(0).reverse().reverse():[]).concat([[fx+8,ft-36],[fx+8,ft-96]]);
  U=[[fx-8,ft-100],[fx-8,ft-36]].concat(arc(fx,ft-36,8,10,PI,0)).concat([[fx+8,ft-100]]);
  var tine=tube(U,function(){return 2.4;});LY(s,sol,tine.P,1.2,90);LY(s,sol,stem,0);LY(s,sol,EP(fx,ft,6,2),0);
  var mx=bx+f*RR(R,82,92),mal=[[mx-f*30,ty-4],[mx+f*20,ty-46]];var mh=tube(mal,function(){return 1.8;});var mb=EP(mal[1][0]+f*6,mal[1][1]-5,11,8);LY(s,sol,mb,1.6,f*50);LY(s,sol,mh.P,0);
  var fr=[[bx-bw,ty-bh],[bx+bw,ty-bh],[bx+bw,ty],[bx-bw,ty]],tp=[[bx-bw,ty-bh],[bx+bw,ty-bh],[bx+bw+f*0+dp*0.6,ty-bh-dp*0.6],[bx-bw+dp*0.6,ty-bh-dp*0.6]],sd=[[bx+bw,ty],[bx+bw+dp*0.6,ty-dp*0.6],[bx+bw+dp*0.6,ty-bh-dp*0.6],[bx+bw,ty-bh]];
  var mouth=rrect(bx-bw+10,ty-bh+8,bx-bw+40,ty-6,4);mouth=f>0?rrect(bx-bw+8,ty-bh+8,bx-bw+34,ty-6,4):rrect(bx+bw-34,ty-bh+8,bx+bw-8,ty-6,4);
  var o=sol.slice();clipIn(s,[hatch(mouth,1.2,0)],mouth,o);LY(s,sol,mouth,0);var gr=[];for(var y=ty-bh+4;y<ty-2;y+=4)gr.push(wave(bx-bw,bx+bw,y,0.8,RR(R,18,30),R()*6));clipIn(s,[serp(gr)],fr,sol.slice());LY(s,sol,fr,0);LY(s,sol,tp,0);LY(s,sol,sd,1.4,90);
  var f2=bx-f*RR(R,78,88);var small=[[f2-f*30,ty-3],[f2+f*6,ty-3]];LY(s,sol,tube(small,function(){return 1.4;}).P,0);LY(s,sol,tube([[f2+f*6,ty-5.5],[f2+f*30,ty-6]],function(){return 1.2;}).P,0);LY(s,sol,tube([[f2+f*6,ty-0.5],[f2+f*30,ty-0.5]],function(){return 1.2;}).P,0);
  var pap=[[f2-f*48,ty-1],[f2+f*8,ty-1],[f2+f*12,ty+6],[f2-f*44,ty+6]];LY(s,sol,pap,0);var st=[];for(var k=0;k<5;k++){var yy=ty+0.5+k*1.2;st.push([f2-f*44,yy],[f2+f*8,yy]);}
  return wallT(s,R,ty,sol);});

S('Baseball glove and ball',['Bottom of the Ninth','Oiled for Spring','Webbed Pocket','Catch and Release','Sandlot Afternoon'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,166,172),gx=150-f*RR(R,10,24),gs=RR(R,1.05,1.15);
  var bc=[gx+f*RR(R,6,12),gy-RR(R,58,64)*gs],br=RR(R,15,17);var ball=EP(bc[0],bc[1],br,br);s.push(arc(bc[0]-br*1.35,bc[1],br,br*0.95,-0.9,0.9));s.push(arc(bc[0]+br*1.35,bc[1],br,br*0.95,PI-0.9,PI+0.9));
  var st=[];[-1,1].forEach(function(k){for(var a=-0.75;a<=0.75;a+=0.25){var c=[bc[0]+k*br*1.35,bc[1]],r=br,ang=k>0?PI-a:a;var p=[c[0]+Math.cos(ang)*r,c[1]+Math.sin(ang)*r];st.push([[p[0]-1.6,p[1]-1.2],[p[0]+1.6,p[1]+1.2]]);}});st.forEach(function(x){s.push(x);});LY(s,sol,ball,0);
  function G(x,y){return [gx+f*x*gs,gy+y*gs];}
  var fingers=[];for(var i=0;i<4;i++){var bx=-20+i*15,ty0=-112+Math.abs(i-1.3)*7;fingers.push([G(bx-7.5,-40),G(bx-7.5,ty0+8)].concat(arc(G(bx,ty0+8)[0],G(bx,ty0+8)[1],7.5*gs,9*gs,PI,TAU).slice(1)).concat([G(bx+7.5,ty0+8),G(bx+7.5,-40)]));}
  var thumb=blob([G(-30,-30),G(-52,-50),G(-64,-78),G(-52,-90),G(-38,-64),G(-22,-44)],5);
  var web=[G(-30,-46),G(-48,-80),G(-27,-100),G(-24,-60)];var wl=hatch(web,3,f*40).concat(hatch(web,3,-f*50));clipIn(s,wl,web,sol.slice());LY(s,sol,web,0);
  var lace=[];fingers.forEach(function(P,i){var t=P[Math.floor(P.length*0.5)];lace.push(t,[t[0]+f*4,t[1]+6]);});LS(s,sol,lace);
  fingers.slice().reverse().forEach(function(P,i){var o=sol.slice();clipIn(s,[hatch(P,3.4,f*80)],P,o);LY(s,sol,P,0);});
  var palm=blob([G(-30,-40),G(36,-48),G(42,-10),G(20,6),G(-20,6),G(-36,-12)],5);var pk=blob([G(-14,-38),G(24,-42),G(26,-16),G(-12,-12)],4);LY(s,sol,thumb,0);clipIn(s,[hatch(thumb,2.2,f*20)],thumb,sol.slice());
  var o2=sol.slice();clipIn(s,[hatch(pk,1.6,f*30)],pk,o2);LY(s,sol,pk,0);clipIn(s,[hatch(palm,3.6,-f*30)],palm,sol.slice());LY(s,sol,palm,0);LY(s,sol,rrect(gx-26*gs,gy-2,gx+26*gs,gy+8,4),1.4,0);
  var bat=[[150+f*RR(R,74,84),gy+6],[150+f*RR(R,100,110),RR(R,26,34)]];var bt=tube(bat,function(u){return 2.4+u*u*6;});LY(s,sol,EP(bat[0][0],bat[0][1]+1,4,2),0);clipIn(s,[hatch(bt.P,2.4,f*20)],bt.P,sol.slice());LY(s,sol,bt.P,0);
  var bg=[];bg.push(tufts(4,296,gy+2,8,R));gnd(bg,R,gy+2);var fn=[];for(var x=8;x<296;x+=RR(R,26,30))fn.push([[x,gy-60],[x,gy-4]]);bg.push(serp(fn));bg.push(rows(4,296,gy-58,gy-6,RR(R,6,7)));
  return fin(s,R,bg,sol,gy-62);});

S('Bucket and spade on the sand',['Low Tide Engineering','Moat Diggers','Seaside, Late August','Turret Number Four','Sand in Everything'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,176,182),bx=150-f*RR(R,24,36),bw=RR(R,26,28),bh=RR(R,44,48),wy=RR(R,96,102);
  var bt=gy-bh;var hdl=arc(bx,bt+2,bw*1.1,bw*0.9,PI+0.2,TAU-0.2);LS(s,sol,hdl);LY(s,sol,EP(bx,bt,bw,bw*0.26),0);var bk=[[bx-bw,bt],[bx+bw,bt],[bx+bw*0.8,gy],[bx-bw*0.8,gy]];
  var bnd=wave(bx-bw,bx+bw,bt+bh*0.45,2.2,14,R()*6),b2=wave(bx-bw,bx+bw,bt+bh*0.6,2.2,14,1);var o=sol.slice();clipIn(s,[bnd,b2],bk,o);clipIn(s,[zz(bx-bw,bx+bw,bt+bh*0.48,bt+bh*0.58,2.4)],bk,o);
  clipIn(s,[hatch(bk,1.6,f*80)],f>0?RP(bx+bw*0.4,bt,bx+bw,gy):RP(bx-bw,bt,bx-bw*0.4,gy),o);LY(s,sol,bk,0);
  var sx=bx+f*RR(R,44,52),sb=[[sx-14,gy-2],[sx+14,gy-2],[sx+12,gy-34],[sx,gy-40],[sx-12,gy-34]];var sh=RP(sx-2.5,gy-110,sx+2.5,gy-38);var hg=EP(sx,gy-116,9,5);LY(s,sol,hg,0);LY(s,sol,sh,1.2,90);LY(s,sol,sb,0);s.push([[sx,gy-38],[sx,gy-8]]);
  var cx=bx-f*RR(R,64,72),cw=RR(R,30,32),cs=[[cx-cw,gy],[cx-cw*0.8,gy-30],[cx+cw*0.8,gy-30],[cx+cw,gy]];var tow=[[cx-12,gy-30],[cx-10,gy-48],[cx+10,gy-48],[cx+12,gy-30]];
  LS(s,sol,merlons(cx-10,cx+10,gy-48,4,5));var fl=[[cx,gy-52],[cx,gy-70],[cx-f*12,gy-66],[cx,gy-62]];LY(s,sol,fl,1.2,90);LS(s,sol,[[cx,gy-48],[cx,gy-52]]);LY(s,sol,tow,0);clipIn(s,[rows(cx-12,cx+12,gy-46,gy-31,3)],tow);
  LS(s,sol,merlons(cx-cw*0.8,cx+cw*0.8,gy-30,4,6));clipIn(s,[hatch(cs,2.4,f*30)],cs,sol.slice());LY(s,sol,cs,0);LY(s,sol,archP(cx,gy,6,6),0);
  var shl=[sx+f*36,gy-3];LY(s,sol,[[shl[0]-10,shl[1]+2]].concat(arc(shl[0],shl[1]+2,10,9,PI,TAU).slice(1)),0);s.push([[shl[0],shl[1]+2],[shl[0]-8,shl[1]-4],[shl[0],shl[1]+2],[shl[0]-3,shl[1]-8],[shl[0],shl[1]+2],[shl[0]+3,shl[1]-8],[shl[0],shl[1]+2],[shl[0]+8,shl[1]-4]]);
  var bg=[];bg.push([[4,gy],[296,gy]]);var sd=[],d=1;for(var y=gy+3,g=2.6;y<195;g*=1.22,y+=g){if(d>0)sd.push([4,y],[296,y]);else sd.push([296,y],[4,y]);d=-d;}bg.push(sd);
  var we=[[4,wy+24]];for(var x=4;x<=296;x+=6)we.push([x,wy+24+3*Math.sin(x/14)]);bg.push(we);var sand=[[4,wy+26],[296,wy+26],[296,gy],[4,gy]];A(bg,hatch(sand,RR(R,5,6),f*8));
  return seaG(s,R,sol,wy,bg);});

S('Snorkel mask and flippers',['Ready to Go In','Jetty, Mid-Morning','Fins and a Mask','Warm Planks','Reef Below the Pier'],function(R){
  var s=[],sol=[],f=sgn(R),dy=RR(R,72,80),vx=150+f*RR(R,-20,20);
  var mc=[150-f*RR(R,30,44),RR(R,132,140)];var lens0=rrect(mc[0]-28,mc[1]-16,mc[0]+28,mc[1]+12,8);var fr=rrect(mc[0]-34,mc[1]-21,mc[0]+34,mc[1]+17,11);var nose=[[mc[0]-8,mc[1]+12],[mc[0],mc[1]+24],[mc[0]+8,mc[1]+12]];
  s.push([[mc[0]-18,mc[1]-10],[mc[0]-8,mc[1]-14]]);s.push([[mc[0]-20,mc[1]-4],[mc[0]-4,mc[1]-12]]);LY(s,sol,lens0,0);LY(s,sol,nose,0);clipIn(s,[hatch(fr,1.6,0)],fr,sol.slice());LY(s,sol,fr,0);
  var strap=curve([[mc[0]-34,mc[1]-4],[mc[0]-60,mc[1]-20],[mc[0]-40,mc[1]-44],[mc[0]+40,mc[1]-44],[mc[0]+60,mc[1]-20],[mc[0]+34,mc[1]-4]],6);LY(s,sol,tube(strap,function(){return 3;}).P,0);
  var sn=curve([[mc[0]+f*38,mc[1]+30],[mc[0]+f*48,mc[1]+18],[mc[0]+f*52,mc[1]-30],[mc[0]+f*56,mc[1]-80]],6);var snt=tube(sn,function(){return 3.2;});LY(s,sol,RP(mc[0]+f*30-6,mc[1]+28,mc[0]+f*30+6,mc[1]+36),0);clipIn(s,[zz(mc[0]+f*48-6,mc[0]+f*60+6,mc[1]-80,mc[1]-64,2)],snt.P);LY(s,sol,snt.P,0);
  var fc=[150+f*RR(R,60,72),RR(R,150,158)];[0,1].forEach(function(k){var o=[fc[0]+f*k*34,fc[1]-k*6],L=RR(R,90,98);var tip=[o[0]+f*20,o[1]-L],P=blob([[o[0]-16,o[1]],[o[0]-20,o[1]-30],[tip[0]-20,tip[1]+4],[tip[0],tip[1]-4],[tip[0]+20,tip[1]+6],[o[0]+20,o[1]-30],[o[0]+16,o[1]]],4);
    var pocket=EP(o[0],o[1]-14,12,14);var rib=[];for(var t=0.25;t<0.95;t+=0.18)rib.push(lerp([o[0],o[1]-28],tip,t));var oo=sol.slice();LY(s,sol,pocket,1.4,0);clipIn(s,[[[o[0]-14,o[1]-30],[tip[0]-12,tip[1]+6]],[[o[0]+14,o[1]-30],[tip[0]+12,tip[1]+6]],[[o[0],o[1]-28],tip]],P,oo);clipIn(s,[hatch(P,3.2,f*10)],P,oo.concat([pocket]));LY(s,sol,P,0);});
  var tw=[150-f*120,170];var towel=[[tw[0]-40,tw[1]+20],[tw[0]+40,tw[1]+14],[tw[0]+44,tw[1]-6],[tw[0]-36,tw[1]-2]];var ts=[];for(var j=0;j<5;j++){var u=(j+0.5)/5;ts.push(lerp(lerp(towel[0],towel[3],u),lerp(towel[1],towel[2],u),0));}
  var stripes=[];for(var k2=1;k2<5;k2++){var u2=k2/5;stripes.push([lerp(towel[0],towel[1],u2),lerp(towel[3],towel[2],u2)]);}clipIn(s,[serp(stripes)].concat(hatch(RP(tw[0]-10,tw[1]-10,tw[0]+10,tw[1]+20),1.6,90)),towel,sol.slice());LY(s,sol,towel,0);
  var bg=[];var pl=[],dd=1;for(var i=-9;i<=9;i++){var x0=vx+i*16,x1=vx+i*52;if(dd>0)pl.push([x0,dy],[x1,196]);else pl.push([x1,196],[x0,dy]);dd=-dd;}clipIn(bg,[pl],RP(4,dy,296,196));
  var cr=[],y=dy+6,g=6;while(y<196){cr.push([[4,y],[296,y]]);g*=1.3;y+=g;}var nails=[];cr.forEach(function(c){bg.push(c);});bg.push([[4,dy],[296,dy]]);
  return seaG(s,R,sol,RR(R,30,36),bg);});

S('Sun hat on a garden chair',['Brim Against the Glare','Left on the Lawn','June, Half Past Four','Straw and Ribbon','Shade for Later'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,176,180),cx=150+f*RR(R,-14,0),sy=RR(R,124,130),cw=RR(R,48,52);
  var hc=[cx-f*RR(R,0,8),sy-6],hr=RR(R,46,50);var crown=[[hc[0]-20,hc[1]-2]].concat(arc(hc[0],hc[1]-14,20,16,PI,TAU).slice(1)).concat([[hc[0]+20,hc[1]-2]]);
  var bow=[[hc[0]+f*16,hc[1]-6],[hc[0]+f*30,hc[1]-14],[hc[0]+f*30,hc[1]-2],[hc[0]+f*16,hc[1]-6],[hc[0]+f*28,hc[1]+12],[hc[0]+f*22,hc[1]+14]];LY(s,sol,bow.slice(0,4),0);LS(s,sol,bow.slice(3));
  var rib=[[hc[0]-20,hc[1]-10],[hc[0]+20,hc[1]-10],[hc[0]+20,hc[1]-3],[hc[0]-20,hc[1]-3]];LY(s,sol,rib,1.2,0);clipIn(s,[scallopRows(hc[0]-22,hc[0]+22,hc[1]-30,hc[1]-10,5,3)],crown,sol.slice());LY(s,sol,crown,0);
  var brim=EP(hc[0],hc[1],hr,hr*0.28);var wv=[];for(var r=8;r<hr;r+=5)wv.push(scallop(hc[0],hc[1],r+20>hr?hr-1:r+20,(r+20>hr?hr-1:r+20)*0.28,24,0.04));clipIn(s,wv,brim,sol.slice());LY(s,sol,brim,0);
  var back=[[cx-cw,sy-4],[cx-cw,sy-70],[cx+cw,sy-70],[cx+cw,sy-4]];var sl=[];for(var k=0;k<5;k++){var y=sy-66+k*12;sl.push(poly(RP(cx-cw+4,y,cx+cw-4,y+8)));}
  var seat=[[cx-cw-4,sy],[cx+cw+4,sy],[cx+cw+12,sy+16],[cx-cw-12,sy+16]];var ss=[];for(var j=1;j<5;j++){ss.push([lerp(seat[0],seat[3],j/5),lerp(seat[1],seat[2],j/5)]);}var o=sol.slice();clipIn(s,[serp(ss)],seat,o);LY(s,sol,seat,0);
  [[cx-cw-10,sy+16,cx-cw-16,gy],[cx+cw+10,sy+16,cx+cw+16,gy],[cx-cw+4,sy+16,cx-cw+10,gy-8],[cx+cw-4,sy+16,cx+cw-10,gy-8]].forEach(function(l){LY(s,sol,tube([[l[0],l[1]],[l[2],l[3]]],function(){return 2.4;}).P,0);});
  [[cx-cw-8,sy-30],[cx+cw+8,sy-30]].forEach(function(a,i){var arm=RP(a[0]-6,a[1],a[0]+6,a[1]+5);LY(s,sol,arm,1.2,0);LY(s,sol,RP(a[0]-2,a[1]+5,a[0]+2,sy),0);});
  var o2=sol.slice();sl.forEach(function(P){behind(s,[P],o2);behind(s,hatch(P,2.6,0),o2);});LY(s,sol,back,0);
  var bg=[];bg.push(tufts(4,296,gy,6,R));gnd(bg,R,gy);var hy=gy-RR(R,40,48),hd=[];for(var x=4;x<296;x+=RR(R,20,30))hd.push(x);var hp=[[4,gy-2]];hd.forEach(function(x){A(hp,arc(x+12,hy,13,RR(R,8,12),PI,TAU));});hp.push([296,hy],[296,gy-2]);bg.push(hp);
  var hz=[[4,gy-2]].concat(hp.slice(1,-1)).concat([[296,gy-2]]);A(bg,hatch(hz.concat([[296,gy-2],[4,gy-2]]),RR(R,2.6,3),RR(R,50,70)));var tx=150-f*RR(R,90,110);treeR(bg,R,tx,hy+4,RR(R,26,30),2.6);return fin(s,R,bg,sol,hy-20);});

S('Candy floss stall',['Pink Cloud on a Stick','Fairground Sugar','Spun While You Wait','Half Past Eight at the Fair','Sticky Fingers'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,182,186),cx=150+f*RR(R,-16,0),ct=RR(R,110,116),cw=RR(R,70,76);
  var bowl=[[cx-38,ct-8],[cx+38,ct-8],[cx+30,ct+12],[cx-30,ct+12]];var fl=blob([[cx-30,ct-8],[cx-34,ct-24],[cx-14,ct-36],[cx+10,ct-38],[cx+32,ct-26],[cx+30,ct-8]],5);
  var stk=[[cx+f*8,ct-30],[cx+f*20,ct-74]];var pf=blob([[stk[1][0]-18,stk[1][1]+6],[stk[1][0]-20,stk[1][1]-14],[stk[1][0]-4,stk[1][1]-26],[stk[1][0]+16,stk[1][1]-20],[stk[1][0]+20,stk[1][1]+2],[stk[1][0]+4,stk[1][1]+12]],5);
  clipIn(s,[spiral(stk[1][0],stk[1][1]-6,1,20,4)],pf,sol.slice());LY(s,sol,pf,0);LS(s,sol,stk);clipIn(s,[spiral(cx,ct-20,1,34,4).map(function(p){return [p[0],ct-20+(p[1]-ct+20)*0.5];})],fl,sol.slice());LY(s,sol,fl,0);
  LY(s,sol,EP(cx,ct-8,38,6),0);clipIn(s,[hatch(bowl,2,f*60)],bowl,sol.slice());LY(s,sol,bowl,0);
  var rk=cx-f*RR(R,54,62);var rack=RP(rk-12,ct-60,rk+12,ct);for(var i=0;i<3;i++){var y=ct-56+i*20,p=[rk+(i%2?6:-6),y],q=[p[0]+(i%2?14:-14),y-20];var P=blob([[q[0]-12,q[1]+6],[q[0]-12,q[1]-10],[q[0],q[1]-16],[q[0]+12,q[1]-8],[q[0]+12,q[1]+6],[q[0],q[1]+10]],4);clipIn(s,[spiral(q[0],q[1]-2,1,13,3)],P,sol.slice());LY(s,sol,P,0);LS(s,sol,[p,q]);}
  LY(s,sol,rack,1.6,90);
  var cart=RP(cx-cw,ct+12,cx+cw,gy-20);var pn=[RP(cx-cw+8,ct+20,cx-6,gy-28),RP(cx+6,ct+20,cx+cw-8,gy-28)];[cx-cw+20,cx+cw-20].forEach(function(x){var w=EP(x,gy-12,12,12);LY(s,sol,EP(x,gy-12,3,3),0);var sp=[];for(var k=0;k<8;k++){var a=k*PI/4;sp.push([x,gy-12],[x+Math.cos(a)*11,gy-12+Math.sin(a)*11]);}s.push(sp);LY(s,sol,w,0);});
  var o=sol.slice();pn.forEach(function(P){clipIn(s,[poly(P)],cart,o);clipIn(s,[zz(P[0][0],P[1][0],P[0][1],P[2][1],5)],P,o);});LY(s,sol,cart,0);LY(s,sol,RP(cx-cw-4,ct+8,cx+cw+4,ct+12),1.2,0);
  var at=RR(R,30,36),aw=[[cx-cw-14,at+24],[cx-cw,at],[cx+cw,at],[cx+cw+14,at+24]];var val=[[cx-cw-14,at+24]];for(var x=cx-cw-14;x<cx+cw+14;x+=14)A(val,arc(x+7,at+24,7,6,PI,0).reverse().length?arc(x+7,at+24,7,6,0,PI).reverse():[]);
  LS(s,sol,val);var st=[];for(var j=0;j<10;j++){var u=j/10,u2=(j+0.5)/10;st.push(poly([lerp(aw[1],aw[2],u),lerp(aw[1],aw[2],u2),lerp(aw[0],aw[3],u2),lerp(aw[0],aw[3],u)]));}var o2=sol.slice();st.forEach(function(P,i){if(i%2)behind(s,hatch(P,1.6,90),o2);});LY(s,sol,aw,0);
  [cx-cw+2,cx+cw-2].forEach(function(x){LY(s,sol,RP(x-2,at+24,x+2,ct+8),0);});LY(s,sol,RP(cx-34,at-16,cx+34,at),1.2,0);LS(s,sol,[[cx,at-16],[cx,at]]);
  var bg=[];bg.push(flagLine([4,RR(R,20,28)],[296,RR(R,16,24)],RR(R,18,26),12,7));gnd(bg,R,gy);A(bg,[[[4,gy-50],[296,gy-50]]]);var fr=[];for(var x2=20;x2<296;x2+=34)fr.push(arc(x2,gy-50,16,18,PI,TAU));bg.push(serp(fr));bg.push(zz(4,296,gy-48,gy-2,RR(R,5,6)));A(bg,hatch(RP(4,4,296,gy-68),RR(R,7,8),RR(R,20,40)));
  return fin(s,R,bg,sol,gy-50);});

S('Anemometer on a mast',['Three Cups Spinning','Weather Station','Force Five Rising','Instrument Garden','Wind Logged Hourly'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,174,178),mx=150+f*RR(R,30,44),mt=RR(R,46,52);
  var cups=[];for(var i=0;i<3;i++){var a=R()*0.4+i*TAU/3,e=[mx+Math.cos(a)*30,mt+Math.sin(a)*7];cups.push({a:a,e:e});}cups.sort(function(p,q){return q.e[1]-p.e[1];});
  cups.forEach(function(c){var dir=Math.sin(c.a)>0?1:-1,cp=[[c.e[0]-8,c.e[1]-7]].concat(arc(c.e[0],c.e[1]-7,8,8,PI,TAU).reverse().length?arc(c.e[0],c.e[1]-7,8,9,0,PI):[]);cp=[[c.e[0]-8,c.e[1]-6]].concat(arc(c.e[0],c.e[1]-6,8,9,PI,0).map(function(p){return [p[0],2*(c.e[1]-6)-p[1]];}).slice(1)).concat([[c.e[0]+8,c.e[1]-6]]);
    LY(s,sol,EP(c.e[0],c.e[1]-6,8,2.4),0);LY(s,sol,cp,1.4,90);LS(s,sol,[[mx,mt],c.e]);});LY(s,sol,EP(mx,mt,4,3),0);
  var vy=mt+18,vane=[[mx-40,vy-2],[mx+30,vy-2],[mx+30,vy+2],[mx-40,vy+2]];var arr=[[mx+30,vy-7],[mx+44,vy],[mx+30,vy+7]],tail=[[mx-40,vy-2],[mx-56,vy-14],[mx-52,vy],[mx-56,vy+14],[mx-40,vy+2]];LY(s,sol,arr,0);LY(s,sol,tail,1.4,90);LY(s,sol,vane,0);
  var mast=RP(mx-2.5,mt,mx+2.5,gy);var stays=[[mx,mt+30],[mx-f*50,gy]];LS(s,sol,[[mx,mt+30],[mx-40,gy]]);LS(s,sol,[[mx,mt+30],[mx+40,gy]]);LY(s,sol,mast,0);
  var sx=150-f*RR(R,50,64),sw=RR(R,30,34),st=gy-RR(R,82,88),sb=st+RR(R,46,50);var roof=[[sx-sw-6,st],[sx,st-14],[sx+sw+6,st]];LY(s,sol,roof,1.6,0);var box=RP(sx-sw,st,sx+sw,sb);
  var lv=[];for(var y=st+4;y<sb-2;y+=4)lv.push([[sx-sw+3,y],[sx-sw*0.1,y+3]],[[sx+sw*0.1,y],[sx+sw-3,y+3]]);clipIn(s,[serp(lv.filter(function(a,i){return i%2===0;})),serp(lv.filter(function(a,i){return i%2;}))],box,sol.slice());s.push([[sx,st],[sx,sb]]);LY(s,sol,box,0);
  [-1,1].forEach(function(k){LY(s,sol,RP(sx+k*(sw-6)-2,sb,sx+k*(sw-6)+2,gy),0);});var rg=[sx+f*RR(R,56,64),gy];LY(s,sol,EP(rg[0],gy-24,8,2.4),0);LY(s,sol,RP(rg[0]-8,gy-24,rg[0]+8,gy),1.6,90);
  var bg=[];bg.push(tufts(4,296,gy,6,R));gnd(bg,R,gy);var fc=[[4,gy-18],[296,gy-18]],fp=[];for(var x=10;x<296;x+=RR(R,22,26))fp.push([[x,gy-24],[x,gy]]);bg.push(fc);bg.push([[4,gy-10],[296,gy-10]]);bg.push(serp(fp));hills(bg,R,gy-24,RR(R,20,30),5);
  return fin(s,R,bg,sol,gy-30);});

S('Clipper ship under full sail',['Running Before the Trades','Tea Race Home','Royals Set','Ninety Days to London','Every Stitch of Canvas'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,148,154),hx=150+f*RR(R,-10,4),hl=RR(R,104,112);
  function X(x){return hx+f*x;}
  var hull=[[X(-hl),wy-14],[X(hl*0.7),wy-12],[X(hl+18),wy-22],[X(hl*0.85),wy+4],[X(-hl+8),wy+4]];var stripe=[[X(-hl+2),wy-8],[X(hl*0.78),wy-7]];
  var ports=[];for(var x=-hl+10;x<hl*0.7;x+=10)ports.push(poly(RP(Math.min(X(x),X(x+5)),wy-9.5,Math.max(X(x),X(x+5)),wy-5.5)));
  var masts=[X(-hl*0.55),X(-hl*0.02),X(hl*0.5)],mh=[RR(R,118,124),RR(R,132,138),RR(R,120,126)];
  var sails=[];masts.forEach(function(m,i){var top=wy-14-mh[i],yy=wy-24,w0=[34,40,34][i];for(var k=0;k<5;k++){var h=[26,22,19,15,11][k],w=w0*(1-k*0.13),y1=yy-h;var P=[[m-w,yy],[m+w,yy],[m+w*0.92,y1],[m-w*0.92,y1]];var bel=billow(P,1,0)?P:P;sails.push({P:[[m-w,yy]].concat(quad([m-w,yy],[m,yy+5],[m+w,yy],8).slice(1)).concat([[m+w*0.92,y1]]).concat(quad([m+w*0.92,y1],[m,y1+3],[m-w*0.92,y1],8).slice(1)),m:m,y:yy,w:w});yy=y1-2;if(yy<top+4)break;}});
  var jib=[[X(hl+18),wy-22],[X(hl+40),wy-30]];var jibs=[[jib[1],[X(hl*0.5+2),wy-120],[X(hl*0.52),wy-30]],[jib[1],[X(hl*0.5+2),wy-96],[X(hl*0.62),wy-28]]];
  var o=sol.slice();sails.forEach(function(S1){var sh=f>0?[[S1.m+S1.w*0.3,S1.y-40],[S1.m+S1.w*1.2,S1.y-40],[S1.m+S1.w*1.2,S1.y+8],[S1.m+S1.w*0.3,S1.y+8]]:[[S1.m-S1.w*1.2,S1.y-40],[S1.m-S1.w*0.3,S1.y-40],[S1.m-S1.w*0.3,S1.y+8],[S1.m-S1.w*1.2,S1.y+8]];clipIn(s,[hatch(sh,2,90)],S1.P,o);s.push(S1.P.concat([S1.P[0]]));o.push(S1.P);});sol.push.apply(sol,sails.map(function(a){return a.P;}));
  jibs.forEach(function(J){var oo=sol.slice();behind(s,[poly(J)],oo);sol.push(J);});
  masts.forEach(function(m,i){LS(s,sol,[[m,wy-14],[m,wy-14-mh[i]]]);LS(s,sol,[[m,wy-14-mh[i]],[m,wy-20-mh[i]],[m+f*10,wy-17-mh[i]],[m,wy-14-mh[i]]]);});
  LS(s,sol,[jib[0],jib[1]]);LS(s,sol,[[masts[0],wy-14-mh[0]],[X(-hl-4),wy-16]]);[0,1,2].forEach(function(i){LS(s,sol,[[masts[i],wy-14-mh[i]],[masts[i]-f*24,wy-14]]);LS(s,sol,[[masts[i],wy-14-mh[i]],[masts[i]+f*22,wy-14]]);});
  var oh=sol.slice();clipIn(s,ports,hull,oh);clipIn(s,[stripe,[[X(-hl+4),wy-4],[X(hl*0.8),wy-3]]],hull,oh);clipIn(s,[hatch(hull,1.4,0)],RP(4,wy-4,296,wy+6),oh);LY(s,sol,hull,0);
  var wk=[];for(var k2=0;k2<4;k2++){var y=wy+6+k2*4;wk.push(wave(Math.min(X(hl+10),X(hl*0.2)),Math.max(X(hl+10),X(hl*0.2)),y,1.6,8,k2));}var bow=[[X(hl+10),wy+2],[X(hl+30),wy+12],[X(hl+60),wy+18]];LS(s,sol,bow);wk.forEach(function(w){LS(s,sol,w);});
  var bg=[];bg.push([[4,wy+2],[296,wy+2]]);bg.push(waterS(R,4,296,wy+8,195,RR(R,5,6),1.4));return fin2(s,R,bg,sol,wy+1);});

S('Dodgem cars',['Sparks Off the Ceiling','Bumper to Bumper','Ride Again for a Token','Neon and Rubber','Steering Wheel, No Brakes'],function(R){
  var s=[],sol=[],f=sgn(R),cy=RR(R,30,36),fy=RR(R,96,104);
  function car(c,sc,dir,num){var w=40*sc,h=24*sc,b=c[1];var bump=rrect(c[0]-w-6*sc,b-12*sc,c[0]+w+6*sc,b,6*sc);var body=[[c[0]-w,b-12*sc],[c[0]-w*0.8,b-h],[c[0]+w*0.3,b-h],[c[0]+w*0.5,b-h*1.3],[c[0]+w,b-h*1.3],[c[0]+w,b-12*sc]].map(function(p){return [dir>0?p[0]:2*c[0]-p[0],p[1]];});
    var pole=[c[0]-dir*w*0.85,b-h*1.3];var wh=[c[0]+dir*w*0.05,b-h-6*sc];LS(s,sol,[pole,[pole[0],cy]]);LS(s,sol,[[pole[0]-3,cy+3],[pole[0],cy],[pole[0]+3,cy+3]]);LY(s,sol,EP(wh[0],wh[1],7*sc,2.6*sc),0);LS(s,sol,[wh,[wh[0]+dir*6*sc,b-h+2]]);
    var seat=[[c[0]-dir*w*0.2,b-h],[c[0]-dir*w*0.25,b-h*1.9],[c[0]-dir*w*0.65,b-h*1.9],[c[0]-dir*w*0.7,b-h]];LY(s,sol,seat,2,90);
    var nm=EP(c[0]+dir*w*0.6,b-h*0.7,6*sc,5*sc);LY(s,sol,nm,0);s.push(spiral(c[0]+dir*w*0.6,b-h*0.7,0.5,3.4*sc,1.4));clipIn(s,[hatch(body,2.4*1,dir*30)],body,sol.slice());LY(s,sol,body,0);clipIn(s,[hatch(bump,1.5,0)],bump,sol.slice());LY(s,sol,bump,0);}
  car([150+f*RR(R,30,46),RR(R,176,182)],1.35,-f,7);car([150-f*RR(R,70,84),RR(R,150,156)],1.05,f,3);car([150+f*RR(R,94,106),RR(R,128,132)],0.8,f,11);
  var fl=[],vx=150+f*RR(R,-30,30),d=1;for(var i=-10;i<=10;i++){var x0=vx+i*18,x1=vx+i*46;if(d>0)fl.push([x0,fy],[x1,196]);else fl.push([x1,196],[x0,fy]);d=-d;}var bg=[];clipIn(bg,[fl],RP(4,fy,296,196));var y=fy+4,g=5;var rw=[];while(y<196){rw.push([[4,y],[296,y]]);g*=1.25;y+=g;}bg.push(serp(rw));
  bg.push([[4,fy],[296,fy]]);bg.push(RP(4,fy-14,296,fy));var bul=[];for(var x=12;x<296;x+=16)bul.push(EP(x,fy-7,3,3).concat([[x+3,fy-7]]));A(bg,bul);
  var mesh=RP(4,6,296,cy);A(bg,hatch(mesh,5,30));A(bg,hatch(mesh,5,-30));bg.push([[4,cy],[296,cy]]);bg.push(zz(4,296,cy,fy-14,RR(R,6,7)));behind(s,bg,sol);return s;});

S('Canal lock gates',['Waiting for the Level','Balance Beams Out','Paddles Wound Up','Narrow Lock, Long Pound','Towpath in Spring'],function(R){
  var s=[],sol=[],f=sgn(R),vx=150+f*RR(R,-10,10),vy=RR(R,84,90),gy=vy+RR(R,18,22);
  var ww=RR(R,64,70),wl=vy+RR(R,40,46);
  var gl=[[vx-ww,gy+28],[vx,gy+40]],gr=[[vx+ww,gy+28],[vx,gy+40]];
  var gate=function(a,b,k){var P=[[a[0],a[1]-40],[b[0],b[1]-40],[b[0],b[1]+22],[a[0],a[1]+22]];var o=sol.slice();clipIn(s,[serp([[lerp(P[0],P[1],0),lerp(P[3],P[2],0)]].concat([0.25,0.5,0.75].map(function(t){return [lerp(P[0],P[3],t),lerp(P[1],P[2],t)];})))],P,o);clipIn(s,[[lerp(P[0],P[1],0.5),lerp(P[3],P[2],0.5)],[P[0],P[2]]],P,o);LY(s,sol,P,0);
    var bm=tube([[a[0],a[1]-42],[a[0]+k*90,a[1]-50+30]],function(){return 3.4;});LY(s,sol,bm.P,0);clipIn(s,[hatch(bm.P,1.6,0)],bm.P);LY(s,sol,RP(a[0]-4,a[1]-60,a[0]+4,a[1]-40),1.2,90);};
  gate(gl[0],gl[1],-1);gate(gr[0],gr[1],1);
  var pg=[vx+f*(ww+22),gy+4];LY(s,sol,EP(pg[0],pg[1]-26,6,6),0);s.push(spiral(pg[0],pg[1]-26,0.5,5,2));LY(s,sol,RP(pg[0]-4,pg[1]-20,pg[0]+4,pg[1]+10),1.2,90);LY(s,sol,[[pg[0]+f*6,pg[1]-26],[pg[0]+f*20,pg[1]-34],[pg[0]+f*22,pg[1]-31],[pg[0]+f*8,pg[1]-23]],0);
  var bl=[vx-f*(ww+30),gy+30];LY(s,sol,EP(bl[0],bl[1]-12,9,3),0);LY(s,sol,RP(bl[0]-8,bl[1]-12,bl[0]+8,bl[1]),1.6,90);
  var chamber=[[vx-ww,gy+28],[vx+ww,gy+28],[vx+18,vy],[vx-18,vy]];var water=[[vx-ww*0.95,wl+40],[vx+ww*0.95,wl+40],[vx+16,vy+8],[vx-16,vy+8]];
  var wL=[[4,gy-6],[vx-ww,gy+28],[vx-18,vy],[4,vy-6]],wR=[[296,gy-6],[vx+ww,gy+28],[vx+18,vy],[296,vy-6]];
  var bk=[];for(var t=0;t<1;t+=0.12){var a=lerp([vx-ww,gy+28],[vx-18,vy],t),b=lerp([vx+ww,gy+28],[vx+18,vy],t),dy=(1-t)*12+2;bk.push([[a[0],a[1]],[a[0],a[1]+dy+10]]);bk.push([[b[0],b[1]],[b[0],b[1]+dy+10]]);}
  var inner=[[vx-ww,gy+28],[vx-ww,gy+80],[vx+ww,gy+80],[vx+ww,gy+28],[vx+18,vy],[vx+18,vy+8],[vx-18,vy+8],[vx-18,vy]];
  var wr=[],yy=vy+10,gp=1.6;while(yy<196){wr.push(wave(4,296,yy,0.6+gp*0.15,RR(R,12,20),R()*6));gp*=1.12;yy+=gp;}var o=sol.slice();clipIn(s,[serp(wr)],[[vx-ww*0.95,196],[vx+ww*0.95,196],[vx+16,vy+8],[vx-16,vy+8]],o);
  var brk=[];var yb=vy+12,gb=2;while(yb<196){brk.push([[4,yb],[296,yb]]);gb*=1.15;yb+=gb;}clipIn(s,[serp(brk)],[[vx-ww,196],[vx-ww*0.95,196],[vx-16,vy+8],[vx-18,vy+8]],o);clipIn(s,[serp(brk)],[[vx+ww,196],[vx+ww*0.95,196],[vx+16,vy+8],[vx+18,vy+8]],o);
  LS(s,sol,[[vx-ww*0.95,196],[vx-16,vy+8]]);LS(s,sol,[[vx+ww*0.95,196],[vx+16,vy+8]]);LS(s,sol,[[vx-ww,196],[vx-18,vy]]);LS(s,sol,[[vx+ww,196],[vx+18,vy]]);
  var cop=[[vx-ww-10,196],[vx-22,vy-2],[vx-18,vy]];LS(s,sol,cop);LS(s,sol,[[vx+ww+10,196],[vx+22,vy-2],[vx+18,vy]]);
  var bg=[];var tp=[[4,vy-4],[vx-22,vy-2],[vx-ww-10,196],[4,196]],tp2=[[296,vy-4],[vx+22,vy-2],[vx+ww+10,196],[296,196]];A(bg,hatch(tp,RR(R,4,4.8),f*-20));A(bg,hatch(tp2,RR(R,4,4.8),f*20));
  bg.push([[4,vy-4],[296,vy-4]]);var hg=[];for(var x=4;x<296;x+=RR(R,18,26))A(hg,arc(x+10,vy-4,10,RR(R,6,12),PI,TAU));bg.push([[4,vy-4]].concat(hg));var tre=150-f*RR(R,70,90);treeR(bg,R,tre,vy-6,RR(R,18,22),2.4);
  return fin(s,R,bg,sol,vy-14);});

S('Rock pool on the shore',['Left by the Tide','Anemones Open','Barnacle Ledge','Peering In','Small Kingdom'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,44,50),pc=[150+f*RR(R,-14,6),RR(R,128,134)],pw=RR(R,104,112),ph=RR(R,44,48);
  var pool=blob([[pc[0]-pw,pc[1]],[pc[0]-pw*0.7,pc[1]-ph],[pc[0],pc[1]-ph*1.1],[pc[0]+pw*0.75,pc[1]-ph*0.9],[pc[0]+pw,pc[1]+ph*0.1],[pc[0]+pw*0.6,pc[1]+ph],[pc[0]-pw*0.5,pc[1]+ph*0.95]],6);
  var cr=[pc[0]+f*RR(R,20,34),pc[1]+RR(R,6,14)];var crab=EP(cr[0],cr[1],12,8);var legs=[];[-1,1].forEach(function(k){for(var i=0;i<3;i++){legs.push([[cr[0]+k*9,cr[1]+1+i*2],[cr[0]+k*17,cr[1]-2+i*4],[cr[0]+k*21,cr[1]+6+i*3]]);}});legs.forEach(function(L){LS(s,sol,L);});
  [-1,1].forEach(function(k){LY(s,sol,EP(cr[0]+k*16,cr[1]-10,5,3.4),0);LS(s,sol,[[cr[0]+k*8,cr[1]-5],[cr[0]+k*14,cr[1]-8]]);});clipIn(s,[hatch(crab,1.6,30)],crab,sol.slice());LY(s,sol,crab,0);
  var an=[];for(var j=0;j<4;j++){var a=R()*TAU,r=RR(R,0.35,0.75),c=[pc[0]+Math.cos(a)*pw*r*0.9,pc[1]+Math.sin(a)*ph*r*0.8];an.push(c);}an.forEach(function(c){var tent=spiky(c[0],c[1],5,7,12,R);LY(s,sol,tent,0);LY(s,sol,EP(c[0],c[1],4,4),1,0);});
  var wd=[];for(var k=0;k<3;k++){var b=[pc[0]-f*pw*RR(R,0.2,0.7),pc[1]+ph*RR(R,0.2,0.6)];wd.push(curve([b,[b[0]+f*8,b[1]-14],[b[0]-f*4,b[1]-28],[b[0]+f*10,b[1]-40]],6));}wd.forEach(function(w){var t=tube(w,function(u){return 2.6*(1-u*0.6);});LY(s,sol,t.P,0);});
  var peb=[];for(var p=0;p<5;p++){var c2=[pc[0]+RR(R,-0.8,0.8)*pw,pc[1]+RR(R,0.1,0.8)*ph];peb.push(poly(EP(c2[0],c2[1],RR(R,3,6),RR(R,2,3.4))));}var o=sol.slice();clipIn(s,peb,pool,o);
  var rip=[],yy=pc[1]-ph*1.2,d=1;while(yy<pc[1]+ph*1.1){rip.push(wave(pc[0]-pw-4,pc[0]+pw+4,yy,1,RR(R,14,22),R()*6));yy+=RR(R,5.5,6.5);}clipIn(s,[serp(rip)],pool,o.concat(peb.map(function(P){return P.slice(0,-1);})));LY(s,sol,pool,0);
  var rim=blob([[pc[0]-pw-22,pc[1]+4],[pc[0]-pw*0.8,pc[1]-ph-18],[pc[0],pc[1]-ph*1.1-16],[pc[0]+pw*0.8,pc[1]-ph-14],[pc[0]+pw+24,pc[1]],[pc[0]+pw*0.7,pc[1]+ph+20],[pc[0]-pw*0.6,pc[1]+ph+18]],6);
  var mus=[];for(var m=0;m<6;m++){var t2=m/6*TAU*0.45+PI*0.1,c3=[pc[0]+Math.cos(t2)*(pw+10),pc[1]+Math.sin(t2)*(ph+9)];mus.push(lens([c3[0]-5,c3[1]],[c3[0]+5,c3[1]-3],2.6));}mus.forEach(function(M){LY(s,sol,M,1,30);});
  var barn=[];for(var b2=0;b2<0;b2++){var t3=PI+b2/10*PI*0.9,c4=[pc[0]+Math.cos(t3)*(pw+12),pc[1]+Math.sin(t3)*(ph+10)];barn.push(spiky(c4[0],c4[1],1.6,1.6,5,R));}var o2=sol.slice();clipIn(s,barn,rim,o2);clipIn(s,[hatch(rim,RR(R,2.6,3),f*50)],rim,o2.concat(barn.map(function(P){return P;})));LY(s,sol,rim,0);
  var bg=[];var rk=[[4,wy+12],[60,wy+6],[110,wy+14],[190,wy+8],[250,wy+14],[296,wy+8],[296,196],[4,196]];bg.push(rk.slice(0,6));A(bg,hatch(rk,RR(R,5.5,6.5),f*-30));
  return seaG(s,R,sol,wy,bg);});

// ---- batch 37 chunk C: landscapes, buildings, plants and creatures ----
S('Tepui above the jungle',['Island in the Sky','Table Mountain, Cloud Skirt','Falls Off the Edge','Older Than the Forest','Lost World Morning'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,10),tt=RR(R,36,42),tb=RR(R,124,130),w0=RR(R,92,100),w1=w0+RR(R,14,20);
  var can=[];var cy=RR(R,166,172);var cl=[[4,196],[4,cy]];for(var x=4;x<296;x+=RR(R,16,24)){A(cl,arc(x+10,cy,11,RR(R,8,13),PI,TAU).slice(1));}cl.push([296,cy],[296,196]);
  var cn=[];for(var r=0;r<3;r++){var y=cy+8+r*9;for(var x2=8+r*7;x2<296;x2+=18)cn.push(arc(x2,y,8,6,PI,TAU));}var o=sol.slice();clipIn(s,[serp(cn)],cl,o);clipIn(s,hatch(cl,RR(R,3.6,4.2),f*40),cl,o);LY(s,sol,cl.slice(1,-1).concat([[296,196],[4,196]]),0);
  var cb=tb+RR(R,6,10);var cloud=[[4,cb+10]];for(var x3=4;x3<296;x3+=RR(R,22,30))A(cloud,arc(x3+13,cb,14,RR(R,8,12),PI,TAU).slice(1));cloud.push([296,cb+10]);var cP=cloud.concat([[296,cb+16],[4,cb+16]]);LY(s,sol,cP,0);
  var fx=cx+f*RR(R,10,30),fall=RP(fx-3,tt+2,fx+3,tb+10);var fz=zz(fx-3,fx+3,tt+2,tb+8,1.3);clipIn(s,[fz],fall,sol.slice());LY(s,sol,fall,0);
  var mesa=[[cx-w1,tb+10],[cx-w0-6,tt+30],[cx-w0,tt+4],[cx-w0*0.4,tt],[cx+w0*0.3,tt+2],[cx+w0,tt+6],[cx+w0+6,tt+28],[cx+w1,tb+10]];
  var cliff=[];for(var x4=cx-w1;x4<cx+w1;x4+=RR(R,4.6,5.6))cliff.push([[x4,tt+4],[x4+RR(R,-3,3),tb+10]]);var sh=f>0?[[cx+w0*0.2,tt],[cx+w1+4,tt],[cx+w1+4,tb+10],[cx+w0*0.2,tb+10]]:[[cx-w1-4,tt],[cx-w0*0.2,tt],[cx-w0*0.2,tb+10],[cx-w1-4,tb+10]];
  var o2=sol.slice();clipIn(s,[serp(cliff)],mesa,o2);clipIn(s,hatch(sh,2.6,f*20),mesa,o2);var led=[];for(var k=0;k<3;k++){var ly=tt+20+k*24;led.push(wave(cx-w0-6,cx+w0+6,ly,1.6,12,k));}clipIn(s,led,mesa,o2);
  var top=[];for(var x5=cx-w0;x5<cx+w0;x5+=RR(R,6,9))top.push(arc(x5+3,tt+2,4,3,PI,TAU));clipIn(s,[serp(top)],RP(cx-w0,tt-6,cx+w0,tt+4),sol.slice());LY(s,sol,mesa,0);
  var bg=[];var far=[[4,tb+8],[60,tb-10],[120,tb+2],[200,tb-16],[296,tb-2],[296,cb],[4,cb]];bg.push(far.slice(0,5));A(bg,hatch(far,3,0));return fin(s,R,bg,sol,tb+4);});

S('Mountain tarn in a cirque',['Corrie Lake, Still','Snow Patch in July','Scree to the Water','Bowl of Peaks','Cold Swim at Noon'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,116,122),lw=RR(R,110,120),lc=150+f*RR(R,-10,10),ly=RR(R,138,144);
  var bs=[[150-f*RR(R,90,110),RR(R,184,188),RR(R,30,34),RR(R,20,24)],[150+f*RR(R,60,80),RR(R,190,194),RR(R,24,28),RR(R,16,18)]];bs.forEach(function(b){var P=blob([[b[0]-b[2],b[1]],[b[0]-b[2]*0.8,b[1]-b[3]*0.7],[b[0]-b[2]*0.1,b[1]-b[3]],[b[0]+b[2]*0.6,b[1]-b[3]*0.8],[b[0]+b[2],b[1]-b[3]*0.2],[b[0]+b[2]*0.9,b[1]+2]],5);LY(s,sol,P,RR(R,1.8,2.2),f*50);});
  var tf=[];for(var i=0;i<6;i++){var x=RR(R,10,290),y=RR(R,170,194);tf.push(tufts(x-12,x+12,y,7,R));}tf.forEach(function(t){LS(s,sol,t);});
  var lake=blob([[lc-lw,ly],[lc-lw*0.6,ly-16],[lc,ly-20],[lc+lw*0.7,ly-14],[lc+lw,ly+2],[lc+lw*0.5,ly+18],[lc-lw*0.5,ly+16]],6);
  var rf=[],yy=ly-18;while(yy<ly+20){rf.push([[lc-lw-6,yy],[lc+lw+6,yy]]);yy+=RR(R,2.6,3.4);}var o=sol.slice();clipIn(s,[serp(rf.map(function(r,i){return i%3===1?[[r[0][0],r[0][1]],[lc-20,r[0][1]]]:r;}))],lake,o);LY(s,sol,lake,0);
  var sh=[[4,196],[4,wy+10],[lc-lw*0.6,ly-16],[lc,ly-20],[lc+lw*0.7,ly-14],[296,wy+8],[296,196]];var scr=[];for(var k=0;k<70;k++){var p=[RR(R,6,294),RR(R,wy+4,194)];scr.push(lens(p,[p[0]+RR(R,2,4),p[1]+RR(R,-1,1)],1));}
  var o2=sol.slice();clipIn(s,hatch(sh,RR(R,5.2,6),f*-25),sh,o2);LS(s,sol,sh.slice(1,-1));
  var rg=[[4,wy+10]],n=7;for(var j=0;j<=n;j++){var t=j/n,x2=4+292*t,h=Math.pow(Math.abs(t-0.5)*2,0.7)*RR(R,70,90)+RR(R,10,24);rg.push([x2,wy-h]);if(j<n)rg.push([x2+292/n/2,wy-h*RR(R,0.6,0.85)+10]);}rg.push([296,wy+8]);
  var wall=rg.concat([[lc+lw*0.7,ly-14],[lc,ly-20],[lc-lw*0.6,ly-16]]);var gul=[];for(var g=1;g<rg.length-1;g++){var pk=rg[g];gul.push([[pk[0],pk[1]],[pk[0]+(lc-pk[0])*0.5+RR(R,-6,6),pk[1]+(wy-pk[1])*0.9]]);}
  var snow=[];for(var q=0;q<0;q++){var sp=rg[2+q*2];snow.push(blob([[sp[0]-10,sp[1]+18],[sp[0],sp[1]+10],[sp[0]+12,sp[1]+16],[sp[0]+6,sp[1]+26],[sp[0]-6,sp[1]+28]],4));}
  var o3=sol.slice();snow.forEach(function(P){behind(s,[poly(P)],o3);});clipIn(s,gul.concat(hatch(wall,RR(R,3.2,3.6),f*70)),wall,o3.concat(snow));LS(s,sol,rg);sol.push(wall);
  return skyFill(s,wy+6,7.5,6,5,sol);});

S('Marram grass on a dune ridge',['Holding the Dune','Wind Combed','Sand Fence, Seaward','Salt in the Blades','Over the Top to the Sea'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,84,90);
  var ridge=[];for(var x=4;x<=296;x+=4)ridge.push([x,RR(R,0,0)+118-28*Math.sin((x-40)/260*PI*f+(f<0?PI:0))*0.9+6*Math.sin(x/37)]);
  var clumps=[];for(var i=0;i<5;i++){var cx=20+i*62+RR(R,-10,10),b=interpY(ridge,cx)+RR(R,2,10);clumps.push([cx,b]);}var near=[[150-f*RR(R,60,80),RR(R,178,186)],[150+f*RR(R,70,90),RR(R,186,192)]];
  near.concat(clumps).forEach(function(c,j){var big=j<2,n=big?RI(R,12,15):RI(R,7,9),L=big?RR(R,70,90):RR(R,30,40);for(var k=0;k<n;k++){var a=-PI/2+f*RR(R,-0.15,0.8)+(k-n/2)*0.09,len=L*RR(R,0.6,1.1),tip=[c[0]+Math.cos(a)*len,c[1]+Math.sin(a)*len],mid=[c[0]+Math.cos(a)*len*0.5+f*len*0.12,c[1]+Math.sin(a)*len*0.5];
    var bl=quad(c,mid,tip,10);LS(s,sol,bl.concat(quad(tip,[mid[0]+2.2,mid[1]],[c[0]+2.4,c[1]],10).slice(1)));}LS(s,sol,[[c[0]-8,c[1]],[c[0]+10,c[1]]]);});
  var fn=[],fx=150+f*RR(R,-20,20);for(var p=0;p<9;p++){var x2=fx-80+p*20,b2=interpY(ridge,x2)+RR(R,30,46);fn.push([x2,b2]);}fn.forEach(function(q){LY(s,sol,RP(q[0]-1.6,q[1]-24,q[0]+1.6,q[1]),0);});LS(s,sol,fn.map(function(q){return [q[0],q[1]-20];}));LS(s,sol,fn.map(function(q){return [q[0],q[1]-10];}));
  var dune=ridge.concat([[296,196],[4,196]]);var o=sol.slice();clipIn(s,hatch(dune,RR(R,4,4.6),f*6),dune,o);LS(s,sol,ridge);sol.push(dune);
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+3,130,RR(R,4.6,5.4),1));return fin2(s,R,bg,sol,wy-1);});

S('Sundog over a frozen field',['Mock Suns at Minus Ten','Halo at Sunrise','Two False Suns','Ice in the Air','Hoar on Every Post'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,128,134),sx=150+f*RR(R,-14,14),sr=RR(R,9,10),hr=RR(R,62,68),sy=gy-RR(R,20,26);
  var tr=[150-f*RR(R,90,110),gy+RR(R,10,14)];var trunk=tube([[tr[0],tr[1]],[tr[0]+f*2,tr[1]-40]],function(u){return 3.4-u*1.6;});LY(s,sol,trunk.P,1.2,90);
  function br(p,a,L,d){if(d>3||L<6)return;var e=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L];LS(s,sol,[p,e]);br(e,a-RR(R,0.3,0.6),L*0.68,d+1);br(e,a+RR(R,0.3,0.6),L*0.68,d+1);}br([tr[0]+f*2,tr[1]-40],-PI/2,RR(R,22,26),0);
  var posts=[];for(var i=0;i<8;i++){var t=i/7,x=150+f*(10+t*120),y=gy+6+t*48;posts.push([x,y,2+t*2.4,8+t*22]);}posts.forEach(function(p){LY(s,sol,RP(p[0]-p[2],p[1]-p[3],p[0]+p[2],p[1]),0);LS(s,sol,scallop(p[0],p[1]-p[3],p[2]+1,1.6,4,0.4).filter(function(q){return q[1]<=p[1]-p[3]+0.5;}));});
  LS(s,sol,posts.map(function(p){return [p[0],p[1]-p[3]*0.7];}));LS(s,sol,posts.map(function(p){return [p[0],p[1]-p[3]*0.35];}));
  var sun=EP(sx,sy,sr,sr);LY(s,sol,EP(sx,sy,sr*0.5,sr*0.5),0);LY(s,sol,sun,0);var rays=[];for(var k=0;k<12;k++){var a=k*TAU/12;rays.push([sx+Math.cos(a)*(sr+2),sy+Math.sin(a)*(sr+2)],[sx+Math.cos(a)*(sr+7),sy+Math.sin(a)*(sr+7)],[sx+Math.cos(a+TAU/24)*(sr+2),sy+Math.sin(a+TAU/24)*(sr+2)]);}LS(s,sol,rays.filter(function(p){return p[1]<gy;}));
  var halo=arc(sx,sy,hr,hr,PI+Math.asin(Math.min(0.99,(gy-sy)/hr)),TAU-Math.asin(Math.min(0.99,(gy-sy)/hr)));halo=arc(sx,sy,hr,hr,PI-Math.asin((gy-sy)/hr),TAU+Math.asin((gy-sy)/hr));LS(s,sol,halo);LS(s,sol,arc(sx,sy,hr+3,hr+3,PI*1.1,PI*1.9));
  [-1,1].forEach(function(k){var d=[sx+k*hr,sy];var dg=lens([d[0]-k*2,d[1]-5],[d[0]-k*2,d[1]+6],4);LY(s,sol,dg,1,0);LS(s,sol,[[d[0]+k*2,d[1]],[d[0]+k*20,d[1]+1]]);});
  LS(s,sol,arc(sx,sy-hr-2,hr*0.6,hr*0.18,PI*1.15,PI*1.85).map(function(p){return [p[0],2*(sy-hr)-p[1]+4];}));
  var bg=[];bg.push([[4,gy],[296,gy]]);var fw=[],vx=sx,d2=1;for(var j=-12;j<=12;j++){var x0=vx+j*10,x1=vx+j*60;if(d2>0)fw.push([x0,gy],[x1,196]);else fw.push([x1,196],[x0,gy]);d2=-d2;}clipIn(bg,[fw],RP(4,gy,296,196));
  var hl=[[4,gy-2],[80,gy-12],[160,gy-6],[230,gy-14],[296,gy-4]];bg.push(hl);A(bg,hatch(hl.concat([[296,gy],[4,gy]]),2,0));
  return fin(s,R,bg,sol,gy-3);});

S('Garden summerhouse',['Tea in the Summerhouse','Eight Sides, Open Doors','Rambling Rose Corner','Shade by the Lawn','Deckchairs Stored Inside'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,174),cx=150+f*RR(R,-10,10),hw=RR(R,52,56),wt=gy-RR(R,64,70),rt=wt-RR(R,46,52);
  var st=[RP(cx-34,gy-6,cx+34,gy),RP(cx-28,gy-12,cx+28,gy-6)];st.forEach(function(P){LY(s,sol,P,1.4,0);});
  var dr=[cx-18,cx+18],dt=wt+8,db=gy-12;var lD=[[dr[0]-f*0,dt],[dr[0],db],[dr[0]-16,db+4],[dr[0]-16,dt-4]],rD=[[dr[1],dt],[dr[1],db],[dr[1]+16,db+4],[dr[1]+16,dt-4]];
  [lD,rD].forEach(function(P){var o=sol.slice();var pn=[];for(var t=0.1;t<0.95;t+=0.22){pn.push([lerp(P[0],P[3],0.15),lerp(P[1],P[2],0.15)].map(function(p,i){return lerp(lerp(P[0],P[1],t),lerp(P[3],P[2],t),i?0.85:0.15);}));}clipIn(s,pn,P,o);LY(s,sol,P,0);});
  var ins=RP(dr[0],dt,dr[1],db);var chair=[[cx-8,db],[cx-4,db-24],[cx+8,db-24],[cx+10,db]];var o2=sol.slice();clipIn(s,[poly(chair),hatch(chair,2,30)].reduce(function(a,b){return a.concat(Array.isArray(b[0][0])?b:[b]);},[]),ins,o2);clipIn(s,[zz(dr[0],dr[1],dt,db,2.4)],ins,o2.concat([chair]));LY(s,sol,ins,0);
  var sides=[[cx-hw,wt],[cx-hw*0.55,wt-6],[cx+hw*0.55,wt-6],[cx+hw,wt]];var front=RP(cx-hw*0.55,wt,cx+hw*0.55,gy-12),L=[[cx-hw,wt+2],[cx-hw*0.55,wt],[cx-hw*0.55,gy-12],[cx-hw,gy-14]],Rt=[[cx+hw,wt+2],[cx+hw*0.55,wt],[cx+hw*0.55,gy-12],[cx+hw,gy-14]];
  [L,Rt].forEach(function(P,k){var w=[lerp(P[0],P[1],0.2),lerp(P[0],P[1],0.8),lerp(P[3],P[2],0.8),lerp(P[3],P[2],0.2)].map(function(p,i){return [p[0],i<2?p[1]+10:p[1]-40];});var o=sol.slice();clipIn(s,[poly(w),[lerp(w[0],w[1],0.5),lerp(w[3],w[2],0.5)],[lerp(w[0],w[3],0.5),lerp(w[1],w[2],0.5)]],P,o);clipIn(s,[zz(P[0][0],P[1][0],wt,gy-12,3)].map(function(z){return z;}),P,o.concat([w]));LY(s,sol,P,0);});
  var o3=sol.slice();clipIn(s,[zz(cx-hw*0.55,cx+hw*0.55,wt,gy-12,3)],front,o3);LY(s,sol,front,0);
  var fin0=[[cx,rt-12],[cx,rt]];LS(s,sol,fin0);LY(s,sol,EP(cx,rt-14,3,3),0);var roof=[[cx-hw-8,wt+2],[cx,rt],[cx+hw+8,wt+2]];var sh=[];for(var r=0;r<8;r++){var t=(r+1)/9,a=lerp([cx,rt],[cx-hw-8,wt+2],t),b=lerp([cx,rt],[cx+hw+8,wt+2],t);var row=[];for(var u=0;u<=1.001;u+=1/Math.max(3,Math.round(8*t)))A(row,arc(lerp(a,b,u)[0],lerp(a,b,u)[1],3,2.2,0,PI));sh.push(row);}
  clipIn(s,[serp(sh)],roof,sol.slice());LY(s,sol,roof,0);LY(s,sol,RP(cx-hw-8,wt+2,cx+hw+8,wt+6),1.4,0);
  var rose=[cx-f*(hw+10),gy];var rv=curve([[rose[0],gy],[rose[0]+f*4,gy-30],[rose[0]-f*4,wt+10],[rose[0]+f*16,wt]],6);LS(s,sol,rv);for(var q=1;q<4;q++){var p=rv[q*5];LY(s,sol,EP(p[0],p[1],4,4),0);s.push(spiral(p[0],p[1],0.4,3,1.6));lf(s,sol,p,[p[0]-f*10,p[1]+4],3);}
  var bg=[];bg.push(tufts(4,296,gy,5,R));gnd(bg,R,gy,RR(R,4,4.8));var bd=[];var hy=gy-RR(R,26,32);for(var x=4;x<296;x+=RR(R,18,26))A(bd,arc(x+10,hy,11,RR(R,7,11),PI,TAU));bg.push([[4,gy]].concat([[4,hy]],bd,[[296,hy],[296,gy]]));A(bg,hatch([[4,hy],[296,hy],[296,gy],[4,gy]],RR(R,2.6,3),60));
  [-1,1].forEach(function(k){var tx=cx+k*RR(R,110,124);poplar(bg,[],R,tx,hy+2,RR(R,70,84),RR(R,14,18),2.4);});return fin(s,R,bg,sol,hy-10);});

S('Victorian conservatory',['Palms Under Glass','Cresting and Finials','Orangery Afternoon','Fern House','Rain on the Panes'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,178,182),cx=150+f*RR(R,6,18),cw=RR(R,84,90),ww=gy-RR(R,22,26),et=ww-RR(R,64,70),rt=et-RR(R,30,34);
  var dw=RP(cx-cw,ww,cx+cw,gy);var o=sol.slice();clipIn(s,[brickS(cx-cw,ww,cx+cw,gy,12,6)],dw,o);LY(s,sol,dw,0);LY(s,sol,RP(cx-cw-3,ww-3,cx+cw+3,ww),1.2,0);
  var palm=[cx-f*20,ww];var pot=[[palm[0]-10,ww],[palm[0]+10,ww],[palm[0]+12,ww-12],[palm[0]-12,ww-12]];var fr=[];for(var k=0;k<7;k++){var a=-PI/2+(k-3)*0.42,L=RR(R,34,44),e=[palm[0]+Math.cos(a)*L,ww-30+Math.sin(a)*L*0.8];fr.push(quad([palm[0],ww-30],[palm[0]+Math.cos(a)*L*0.5,ww-30+Math.sin(a)*L*0.4-8],e,10));}
  var fern=[cx+f*40,ww];var fe=[];for(var j=0;j<5;j++){var a2=-PI/2+(j-2)*0.5;fe.push(quad([fern[0],ww-14],[fern[0]+Math.cos(a2)*14,ww-24],[fern[0]+Math.cos(a2)*26,ww-14+Math.sin(a2)*16],8));}
  var gl=[[cx-cw,ww],[cx-cw,et],[cx+cw,et],[cx+cw,ww]];var inside=[poly(pot),[[palm[0],ww-12],[palm[0],ww-30]]].concat(fr).concat(fe).concat([[[fern[0]-8,ww],[fern[0]+8,ww],[fern[0]+6,ww-14],[fern[0]-6,ww-14],[fern[0]-8,ww]]]);
  var bars=[];var n=RI(R,9,11);for(var i=1;i<n;i++){var x=cx-cw+2*cw*i/n;bars.push([[x,ww],[x,et]]);}var tr=[[cx-cw,ww-26],[cx+cw,ww-26]];var o2=sol.slice();clipIn(s,inside,gl,o2);clipIn(s,[serp(bars)],gl,o2);clipIn(s,[tr],gl,o2);
  var arcs=[];for(var i2=0;i2<n;i2++){var x0=cx-cw+2*cw*i2/n,x1=cx-cw+2*cw*(i2+1)/n;arcs.push(arc((x0+x1)/2,et+6,(x1-x0)/2,5,PI,TAU));}clipIn(s,[serp(arcs)],gl,o2);LY(s,sol,gl,0);
  var roof=[[cx-cw-4,et],[cx-cw*0.75,rt],[cx+cw*0.75,rt],[cx+cw+4,et]];var rb=[];for(var i3=0;i3<=n;i3++){var t=i3/n;rb.push([lerp([cx-cw-4,et],[cx+cw+4,et],t),lerp([cx-cw*0.75,rt],[cx+cw*0.75,rt],t)]);}var o3=sol.slice();clipIn(s,[serp(rb)],roof,o3);LY(s,sol,roof,0);
  var cr=[];for(var x2=cx-cw*0.75;x2<=cx+cw*0.75;x2+=8){cr.push([x2,rt],[x2,rt-6],[x2+2,rt-8],[x2+4,rt-6],[x2+4,rt]);}LS(s,sol,cr);[cx-cw*0.75,cx+cw*0.75].forEach(function(x){LS(s,sol,[[x,rt],[x,rt-16]]);LY(s,sol,EP(x,rt-18,3,3),0);});
  var hx=f>0?4:296,hw=cx-f*cw;var house=f>0?RP(4,10,cx-cw,gy):RP(cx+cw,10,296,gy);var hb=[];var o4=sol.slice();clipIn(s,[brickS(Math.min(hw,hx),10,Math.max(hw,hx),gy,16,7)],house,o4);
  var wn=f>0?RP(14,40,cx-cw-14,100):RP(cx+cw+14,40,286,100);clipIn(s,[poly(wn)],house,o4);LY(s,sol,house,0);
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,5,R));return fin(s,R,bg,sol,gy-6);});

S('Okra plant in flower',['Lady’s Fingers','Yellow Bloom, Dark Eye','Pods Pointing Up','Hot Summer Bed','Picked Every Other Day'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,172,176),sx=150+f*RR(R,-14,0),top=RR(R,26,32);
  var stem=curve([[sx,gy],[sx+f*4,gy-60],[sx-f*2,top+40],[sx+f*2,top]],6);var stP=tube(stem,function(u){return 3.6-u*2;}).P;
  var fc=[sx+f*RR(R,40,50),RR(R,70,78)],fr=RR(R,28,32);var pet=[];for(var i=0;i<5;i++){var a=i*TAU/5+R()*0.3;pet.push(blob([[fc[0]+Math.cos(a-0.5)*fr*0.2,fc[1]+Math.sin(a-0.5)*fr*0.2],[fc[0]+Math.cos(a-0.4)*fr,fc[1]+Math.sin(a-0.4)*fr*0.9],[fc[0]+Math.cos(a)*fr*1.05,fc[1]+Math.sin(a)*fr*0.95],[fc[0]+Math.cos(a+0.4)*fr,fc[1]+Math.sin(a+0.4)*fr*0.9],[fc[0]+Math.cos(a+0.5)*fr*0.2,fc[1]+Math.sin(a+0.5)*fr*0.2]],4));}
  var eye=EP(fc[0],fc[1],fr*0.28,fr*0.26);LY(s,sol,EP(fc[0],fc[1],3,3),0);LY(s,sol,eye,1.2,0);var o=sol.slice();pet.forEach(function(P,i){var vein=[];for(var k=-2;k<=2;k++){var a=Math.atan2(P[Math.floor(P.length/2)][1]-fc[1],P[Math.floor(P.length/2)][0]-fc[0])+k*0.12;vein.push(fc,[fc[0]+Math.cos(a)*fr,fc[1]+Math.sin(a)*fr*0.9]);}clipIn(s,[vein],P,o);LY(s,sol,P,0);o=sol.slice();});
  LS(s,sol,curve([[fc[0]-f*fr*0.6,fc[1]+fr*0.5],[sx+f*16,fc[1]+30],[sx+f*2,fc[1]+40]],5));
  var pods=[];for(var j=0;j<4;j++){var b=lerp(stem[0],stem[stem.length-1],0.25+j*0.17),dir=j%2?1:-1,base=[b[0]+dir*4,b[1]],tip=[base[0]+dir*RR(R,10,16),base[1]-RR(R,34,42)];pods.push({b:base,t:tip,d:dir});}
  pods.forEach(function(p){var P=lens(p.b,p.t,4.4);var rid=[[p.b,p.t],[lerp(p.b,p.t,0).map(function(v,i){return v+(i?0:-2*p.d);}),p.t]];clipIn(s,rid,P,sol.slice());LY(s,sol,P,0);LY(s,sol,leafStar(p.b[0],p.b[1],3,0),0);});
  var lvs=[];for(var k2=0;k2<4;k2++){var b2=lerp(stem[0],stem[stem.length-1],0.12+k2*0.2),dir2=k2%2?-1:1,c=[b2[0]+dir2*RR(R,30,40),b2[1]-RR(R,4,12)],r=RR(R,18,24);var P2=[];for(var q=0;q<=40;q++){var a3=q/40*TAU,rr=r*(0.72+0.28*Math.cos(a3*5));P2.push([c[0]+rr*Math.cos(a3),c[1]+rr*Math.sin(a3)*0.85]);}lvs.push({P:P2,c:c,b:b2});}
  lvs.forEach(function(L){var vn=[];for(var v=0;v<5;v++){var a4=v*TAU/5;vn.push([L.c[0],L.c[1]],[L.c[0]+Math.cos(a4)*16,L.c[1]+Math.sin(a4)*13]);}clipIn(s,[vn],L.P,sol.slice());clipIn(s,hatch(L.P,2.4,f*40),L.P,sol.slice().concat([]));LY(s,sol,L.P,0);LS(s,sol,[L.b,L.c]);});
  LY(s,sol,stP,0);var stk=RP(sx-f*14-1.6,top+10,sx-f*14+1.6,gy+6);LY(s,sol,stk,0);[0.3,0.6].forEach(function(t){var y=gy-(gy-top)*t;LS(s,sol,[[sx-f*14,y],[sx,y-2],[sx-f*14,y+3]]);});
  var bg=[];bg.push([[4,gy],[296,gy]]);var fw=[];for(var r2=0;r2<5;r2++){var y2=gy+4+r2*5;fw.push(wave(4,296,y2,1.4,RR(R,10,16),r2));}bg.push(serp(fw));var fn=[];for(var x=4;x<296;x+=14)fn.push([[x,gy-46],[x,gy]]);bg.push(serp(fn));bg.push([[4,gy-46],[296,gy-46]]);bg.push([[4,gy-24],[296,gy-24]]);
  return fin(s,R,bg,sol,gy-48);});

S('Bulldog on a doorstep',['Guarding the Step','Jowls and a Frown','Waiting for the Postman','Brindle, Stout, Patient','Sit. Stay. Stayed.'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,176,180),cx=150+f*RR(R,-16,0),hy=RR(R,70,76),hw=RR(R,38,42);
  var nose=EP(cx,hy+8,9,6);LY(s,sol,nose,1,0);[-1,1].forEach(function(k){LY(s,sol,EP(cx+k*18,hy-6,5,4.5),0);s.push(EP(cx+k*18,hy-6,2,2).concat([[cx+k*18+2,hy-6]]));});
  var mouth=[[cx-22,hy+24]].concat(quad([cx-22,hy+24],[cx,hy+34],[cx+22,hy+24],10).slice(1));LS(s,sol,mouth);LS(s,sol,[[cx,hy+14],[cx,hy+24]]);var teeth=[];[-12,-6,6,12].forEach(function(x){teeth.push([[cx+x-1.6,hy+25],[cx+x,hy+21],[cx+x+1.6,hy+25]]);});teeth.forEach(function(t){LS(s,sol,t);});
  var jowl=[[cx-hw,hy+10]].concat(quad([cx-hw,hy+10],[cx-hw*0.9,hy+40],[cx,hy+38],10).slice(1)).concat(quad([cx,hy+38],[cx+hw*0.9,hy+40],[cx+hw,hy+10],10).slice(1));LS(s,sol,jowl);
  var wr=[];for(var k=0;k<3;k++){var y=hy-16-k*5;wr.push(arc(cx,y+16,16-k*2,6,PI*1.1,PI*1.9));}wr.forEach(function(w){LS(s,sol,w);});LS(s,sol,arc(cx-24,hy+4,10,10,PI*0.6,PI*1.3));LS(s,sol,arc(cx+24,hy+4,10,10,-PI*0.3,PI*0.4));
  var ears=[[[cx-hw+4,hy-20],[cx-hw-14,hy-32],[cx-hw-10,hy-12]],[[cx+hw-4,hy-20],[cx+hw+14,hy-32],[cx+hw+10,hy-12]]];ears.forEach(function(E){LY(s,sol,E,1.6,30);});
  var head=blob([[cx-hw,hy+10],[cx-hw-2,hy-16],[cx-hw*0.6,hy-30],[cx,hy-33],[cx+hw*0.6,hy-30],[cx+hw+2,hy-16],[cx+hw,hy+10],[cx,hy+40]],5);var pat=blob([[cx+f*6,hy-30],[cx+f*hw*0.8,hy-26],[cx+f*hw,hy+6],[cx+f*hw*0.5,hy+10],[cx+f*14,hy-12]],4);var o=sol.slice();clipIn(s,hatch(pat,1.8,f*40),pat,o);LY(s,sol,head,0);
  var col=[[cx-hw*0.9,hy+38],[cx+hw*0.9,hy+38],[cx+hw*0.95,hy+46],[cx-hw*0.95,hy+46]];LY(s,sol,EP(cx,hy+52,5,5),0);LY(s,sol,col,1.2,0);
  [-1,1].forEach(function(k){var lg=[[cx+k*18,hy+50],[cx+k*30,hy+50],[cx+k*32,gy-8],[cx+k*14,gy-8]];var paw=EP(cx+k*23,gy-5,12,5);LY(s,sol,paw,0);s.push([[cx+k*19,gy-8],[cx+k*19,gy-3]]);s.push([[cx+k*27,gy-8],[cx+k*27,gy-3]]);LY(s,sol,lg,0);});
  var body=blob([[cx-hw*1.3,gy-6],[cx-hw*1.5,hy+60],[cx-hw*0.9,hy+40],[cx+hw*0.9,hy+40],[cx+hw*1.5,hy+60],[cx+hw*1.3,gy-6]],5);var chest=[[cx-14,hy+48],[cx+14,hy+48],[cx+10,gy-14],[cx-10,gy-14]];var o2=sol.slice();clipIn(s,[zz(cx-10,cx+10,hy+50,gy-16,3)],chest,o2);clipIn(s,hatch(body,2.4,f*-60),[[cx+f*20,hy+40],[cx+f*hw*1.6,hy+40],[cx+f*hw*1.6,gy],[cx+f*20,gy]],o2);LY(s,sol,body,0);
  var dx=150-f*RR(R,0,8),dw=RR(R,62,68);var step=[[4,gy],[296,gy]];var bg=[];bg.push(RP(dx-dw-10,gy-12,dx+dw+10,gy));A(bg,hatch(RP(dx-dw-10,gy-12,dx+dw+10,gy),1.8,0));bg.push(rows(4,296,gy+4,195,4));
  var door=RP(dx-dw,6,dx+dw,gy-12);bg.push(door);var pn=[RP(dx-dw+10,16,dx-6,70),RP(dx+6,16,dx+dw-10,70),RP(dx-dw+10,80,dx-6,gy-22),RP(dx+6,80,dx+dw-10,gy-22)];pn.forEach(function(P){bg.push(poly(P));});A(bg,hatch(door,RR(R,4.4,5),90));
  bg.push(brickS(4,4,dx-dw,gy-12,18,7));bg.push(brickS(dx+dw,4,296,gy-12,18,7));behind(s,bg,sol);return s;});

S('Galago on a branch',['Bushbaby at Dusk','All Eyes','Ears Turning','Night Leaper','Gum Tree Supper'],function(R){
  var s=[],sol=[],f=sgn(R),bx=150+f*RR(R,-6,8),hy=RR(R,70,76),hr=RR(R,20,22);
  [-1,1].forEach(function(k){var c=[bx+k*9,hy-2];LY(s,sol,EP(c[0],c[1],3,4),0);var E=EP(c[0],c[1],8.5,8.5);LY(s,sol,E,0);clipIn(s,[spiral(c[0],c[1],3,8,2.2)],E,[EP(c[0],c[1],3,4)]);});LY(s,sol,EP(bx,hy+9,3,2),1,0);s.push([[bx,hy+11],[bx,hy+14],[bx-4,hy+16]]);s.push([[bx,hy+14],[bx+4,hy+16]]);
  [-1,1].forEach(function(k){var ear=EP(bx+k*hr*0.95,hy-hr*0.9,hr*0.55,hr*0.7);var ie=EP(bx+k*hr*0.95,hy-hr*0.85,hr*0.32,hr*0.48);LY(s,sol,ie,0);s.push(arc(bx+k*hr*0.95,hy-hr*0.8,hr*0.2,hr*0.32,0,PI));LY(s,sol,ear,0);});
  var head=EP(bx,hy,hr,hr*0.92);var o=sol.slice();clipIn(s,hatch(head,2.2,f*30),[[bx+f*4,hy-hr],[bx+f*hr*1.2,hy-hr],[bx+f*hr*1.2,hy+hr],[bx+f*4,hy+hr]],o);LY(s,sol,head,0);
  var brn=[150-f*RR(R,140,146),RR(R,180,190)],bt=[150+f*RR(R,140,146),RR(R,20,30)];var bp=curve([brn,[bx-f*30,hy+80],[bx+f*20,hy+40],bt],6);var bT=tube(bp,function(u){return 9-u*4;});
  var hands=[];[[-1,hy+38],[1,hy+52]].forEach(function(h){var p=[bx+h[0]*16,h[1]];hands.push(p);});hands.forEach(function(p){var hd=blob([[p[0]-5,p[1]-6],[p[0]+5,p[1]-6],[p[0]+7,p[1]+4],[p[0]-7,p[1]+4]],3);LY(s,sol,hd,0);s.push([[p[0]-3,p[1]+4],[p[0]-4,p[1]+8]]);s.push([[p[0]+3,p[1]+4],[p[0]+4,p[1]+8]]);});
  var arms=[[[bx-10,hy+20],[bx-16,hy+34]],[[bx+10,hy+20],[bx+16,hy+48]]];arms.forEach(function(a){LY(s,sol,tube(a,function(){return 4;}).P,0);});
  var foot=[bx-f*8,hy+92];LY(s,sol,blob([[foot[0]-8,foot[1]-6],[foot[0]+8,foot[1]-6],[foot[0]+10,foot[1]+4],[foot[0]-10,foot[1]+4]],3),0);
  var body=blob([[bx-14,hy+16],[bx+14,hy+16],[bx+22,hy+50],[bx+14,hy+86],[bx-14,hy+90],[bx-22,hy+56]],5);var fur=[];for(var y=hy+20;y<hy+90;y+=4)fur.push(fringe(bx-22,bx+22,y,2.4,3,R));var o2=sol.slice();clipIn(s,[serp(fur)],body,o2);LY(s,sol,body,0);
  var tail=curve([[bx-f*10,hy+86],[bx-f*30,hy+110],[bx-f*26,hy+140],[bx-f*40,190]],6);var tT=tube(tail,function(u){return 4+u*3;});clipIn(s,[zz(Math.min(bx-f*50,bx-f*4),Math.max(bx-f*50,bx-f*4),hy+84,192,2.2)],tT.P,sol.slice());LY(s,sol,tT.P,0);
  var o3=sol.slice();clipIn(s,hatch(bT.P,2,f*20),bT.P,o3);LY(s,sol,bT.P,0);for(var j=0;j<3;j++){var p2=bp[Math.floor((0.15+j*0.32)*(bp.length-1))];spray(s,sol,R,p2,3,j%2?1:-1);}
  var mc=[bx+f*RR(R,70,84),RR(R,46,54)];var bg=[];bg.push(circle(mc[0],mc[1],RR(R,28,32)));bg.push(spiral(mc[0],mc[1],2,26,6));A(bg,hatch(RP(4,4,296,196),RR(R,4.6,5.2),RR(R,-10,10)).filter(function(st){return true;}));
  var o4=sol.slice();o4.push(EP(mc[0],mc[1],30,30));behind(s,bg.slice(2),o4);behind(s,bg.slice(0,2),sol);return s;});

S('Hamerkop by its nest',['Hammerhead at Home','Ten Thousand Sticks','Crest and Bill','The Shadow Bird','Domed House in a Fork'],function(R){
  var s=[],sol=[],f=sgn(R),by=RR(R,118,124),bx=150+f*RR(R,30,44);
  var hc=[bx+f*6,by-56];var bill=[[hc[0]+f*8,hc[1]-3],[hc[0]+f*38,hc[1]+4],[hc[0]+f*8,hc[1]+7]];LY(s,sol,bill,0);s.push([[hc[0]+f*10,hc[1]+2],[hc[0]+f*34,hc[1]+4]]);
  var crest=[[hc[0]-f*4,hc[1]-10],[hc[0]-f*36,hc[1]-4],[hc[0]-f*6,hc[1]+4]];LY(s,sol,EP(hc[0]+f*3,hc[1]-2,2.4,2.4),0);var head=EP(hc[0],hc[1],11,10);var o=sol.slice();clipIn(s,hatch(head,1.6,f*30),head,o);LY(s,sol,head,0);LY(s,sol,crest,1.4,f*10);
  var neck=tube([[hc[0],hc[1]+6],[bx,by-30]],function(){return 6;});var o1=sol.slice();clipIn(s,hatch(neck.P,1.8,f*30),neck.P,o1);LY(s,sol,neck.P,0);
  var body=blob([[bx+f*16,by-34],[bx-f*12,by-38],[bx-f*36,by-20],[bx-f*42,by-6],[bx-f*24,by-4],[bx+f*14,by-14]],5);var wg=blob([[bx+f*8,by-32],[bx-f*20,by-34],[bx-f*44,by-10],[bx-f*16,by-12]],4);var o2=sol.slice();clipIn(s,[scallopRows(bx-46,bx+20,by-36,by-8,6,4)],wg,o2);LY(s,sol,wg,0);clipIn(s,hatch(body,1.8,f*-20),body,sol.slice());LY(s,sol,body,0);
  [-1,1].forEach(function(k){LS(s,sol,[[bx+k*6,by-8],[bx+k*6+f*2,by+2],[bx+k*6+f*8,by+2]]);});
  var nc=[150-f*RR(R,50,64),by-RR(R,30,36)],nr=RR(R,52,58),nh=RR(R,42,46);var nest=blob([[nc[0]-nr,nc[1]+nh*0.7],[nc[0]-nr*0.9,nc[1]-nh*0.2],[nc[0]-nr*0.4,nc[1]-nh],[nc[0]+nr*0.4,nc[1]-nh*0.95],[nc[0]+nr*0.95,nc[1]-nh*0.1],[nc[0]+nr,nc[1]+nh*0.7]],6);
  var ent=[nc[0]+f*nr*0.4,nc[1]+nh*0.3];var hole=EP(ent[0],ent[1],9,8);LY(s,sol,hole,1.2,0);var st=[];for(var i=0;i<60;i++){var p=[nc[0]+RR(R,-1,1)*nr,nc[1]+RR(R,-1,0.8)*nh],a=RR(R,-0.6,0.6)+(i%2?0:PI/2),L=RR(R,10,22);st.push([[p[0]-Math.cos(a)*L/2,p[1]-Math.sin(a)*L/2],[p[0]+Math.cos(a)*L/2,p[1]+Math.sin(a)*L/2]]);}
  var o3=sol.slice();clipIn(s,[serp(st)],nest,o3);LY(s,sol,nest,0);
  var br=[[4,by+RR(R,4,8)],[150,by],[296,by-RR(R,8,14)]];var bT=tube(curve(br,6),function(u){return 5.5-u*1.5;});clipIn(s,hatch(bT.P,2,f*10),bT.P,sol.slice());LY(s,sol,bT.P,0);var trk=[[nc[0]-14,196],[nc[0]-10,by+4],[nc[0]+10,by+4],[nc[0]+18,196]];LY(s,sol,trk,0);clipIn(s,[zz(nc[0]-14,nc[0]+18,by+4,196,4)],trk);
  var bg=[];var wy=RR(R,150,156);bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1));var rd=[];for(var x=8;x<296;x+=RR(R,8,14))rd.push(rush(x,wy,RR(R,16,28),RR(R,-4,4)));A(bg,rd);
  return fin2(s,R,bg,sol,wy-1);});

S('Anhinga drying its wings',['Snakebird at Rest','Wings Out to the Sun','Cypress Swamp','Dagger and Fan','After the Dive'],function(R){
  var s=[],sol=[],f=sgn(R),py=RR(R,124,130),cx=150+f*RR(R,-6,6),wy=RR(R,150,156);
  var neck=curve([[cx,py-30],[cx+f*10,py-48],[cx-f*8,py-64],[cx+f*4,py-84]],6);var hc=neck[neck.length-1];var bill=[[hc[0]+f*4,hc[1]-2],[hc[0]+f*30,hc[1]+3],[hc[0]+f*4,hc[1]+3]];LY(s,sol,bill,0);LY(s,sol,EP(hc[0]+f*1,hc[1]-1,1.8,1.8),0);LY(s,sol,EP(hc[0],hc[1],6,5),0);
  var nk=tube(neck,function(u){return 4.4-u*1.4;});clipIn(s,hatch(nk.P,1.4,30),nk.P,sol.slice());LY(s,sol,nk.P,0);
  [-1,1].forEach(function(k){var sh=[cx+k*8,py-28];var W=blob([sh,[cx+k*40,py-56],[cx+k*78,py-62],[cx+k*102,py-44],[cx+k*96,py-14],[cx+k*70,py+6],[cx+k*30,py-6]],5);
    var rows2=[];for(var r=0;r<4;r++){var t=r/4;rows2.push(curve([[cx+k*(16+t*6),py-30+t*30],[cx+k*(50+t*10),py-50+t*44],[cx+k*(92-t*20),py-40+t*44]],5));}
    var fe=[];for(var q=0;q<12;q++){var a=-PI/2+k*(0.3+q*0.12),b=[cx+k*46,py-24];fe.push(b,[b[0]+Math.cos(a)*56*k*k,b[1]+Math.sin(a)*40]);}
    var o=sol.slice();clipIn(s,rows2,W,o);clipIn(s,[scallopRows(cx+(k>0?8:-100),cx+(k>0?100:-8),py-60,py-30,6,4)],W,o);clipIn(s,hatch(W,2.4,k*70),[[cx+k*20,py-30],[cx+k*110,py-30],[cx+k*110,py+10],[cx+k*20,py+10]],o);LY(s,sol,W,0);});
  var body=blob([[cx-10,py-30],[cx+10,py-30],[cx+12,py],[cx,py+8],[cx-12,py]],4);LY(s,sol,body,2,90);var tail=[[cx-8,py+4],[cx-16,py+34],[cx+16,py+34],[cx+8,py+4]];var tl=[];for(var i=0;i<6;i++){var x=cx-14+i*5.6;tl.push([[cx,py+4],[x,py+34]]);}clipIn(s,[serp(tl)],tail,sol.slice());LY(s,sol,tail,0);
  var snag=[[cx-f*30,196],[cx-f*20,py+8],[cx+f*30,py+6],[cx+f*36,py+14],[cx-f*6,py+18],[cx-f*4,196]];var o2=sol.slice();clipIn(s,[zz(Math.min(cx-f*30,cx-f*4),Math.max(cx-f*30,cx-f*4),py+18,196,3)],snag,o2);LY(s,sol,snag,0);[-1,1].forEach(function(k){LS(s,sol,[[cx+k*4,py+6],[cx+k*6,py+12]]);});
  var knees=[];for(var k2=0;k2<6;k2++){var kx=RR(R,10,290);if(Math.abs(kx-cx)<50)continue;var kh=RR(R,8,18);knees.push([[kx-5,wy+2],[kx-2,wy-kh],[kx+2,wy-kh],[kx+5,wy+2]]);}knees.forEach(function(P){LY(s,sol,P,1.4,90);});
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,4.6,5.2),1));[-1,1].forEach(function(k){var tx=cx+k*RR(R,96,116);var tr=[[tx-14,wy],[tx-6,40],[tx+6,40],[tx+14,wy]];bg.push(poly(tr));A(bg,hatch(tr,2.2,90));var cr=[[tx-40,48],[tx,22],[tx+40,48]];bg.push(scallop(tx,38,40,14,9,0.12));var moss=[];for(var m=0;m<6;m++){var mx=tx-30+m*12;moss.push(fringe(mx-4,mx+4,46,RR(R,14,24),2,R));}A(bg,moss);});
  return fin2(s,R,bg,sol,wy-1);});

S('Oriole at its hanging nest',['Woven Purse','Swaying in the Elm','Grass and Horsehair','Orange at the Door','June Weaver'],function(R){
  var s=[],sol=[],f=sgn(R),tw=[[4,RR(R,40,48)],[150,RR(R,34,40)],[296,RR(R,28,36)]],nx=150+f*RR(R,-10,10),ny0=interpY(curve(tw,8),nx);
  var nest=blob([[nx-12,ny0],[nx-24,ny0+30],[nx-22,ny0+70],[nx-8,ny0+90],[nx+8,ny0+90],[nx+22,ny0+70],[nx+24,ny0+30],[nx+12,ny0]],6);var hole=EP(nx+f*6,ny0+36,9,8);
  var bd=[nx+f*36,ny0+38];birdS(s,sol,R,bd[0],bd[1],RR(R,10,11),-f,{bl:0.55,wg:1.8});LY(s,sol,RP(bd[0]-f*26,bd[1]-1,bd[0]+f*14,bd[1]+2).map(function(p){return p;}),0);LS(s,sol,[[bd[0]+f*14,bd[1]],[nx+f*20,ny0+34]]);
  LY(s,sol,hole,1.2,0);var wv=[];var a1=hatch(nest,3.4,f*40),a2=hatch(nest,3.4,-f*40);var o=sol.slice();clipIn(s,a1.concat(a2),nest,o);LS(s,sol,fringe(nx-8,nx+8,ny0+90,8,2.4,R));LY(s,sol,nest,0);
  var tP=tube(curve(tw,8),function(u){return 3.6-u*1.6;});clipIn(s,hatch(tP.P,1.6,0),tP.P,sol.slice());LY(s,sol,tP.P,0);var c=curve(tw,8);for(var i=0;i<6;i++){var p=c[Math.floor((0.05+i*0.18)*(c.length-1))];if(Math.abs(p[0]-nx)<20)continue;spray(s,sol,R,p,3,i%2?1:-1);}
  var c30=c[Math.floor(c.length*(f>0?0.25:0.75))];var tw2=curve([c30,[c30[0]-f*30,c30[1]+50],[c30[0]-f*60,c30[1]+70]],6);LY(s,sol,tube(tw2,function(u){return 2.2-u;}).P,0);for(var j=0;j<3;j++){spray(s,sol,R,tw2[Math.floor((0.4+j*0.3)*(tw2.length-1))],3,-f);}
  var bg=[];A(bg,hatch(RP(4,4,296,196),RR(R,5,5.6),RR(R,-6,6)));var tr=[150-f*RR(R,120,130),196];bg.push([[tr[0]-10,196],[tr[0]-6,4]]);bg.push([[tr[0]+10,196],[tr[0]+6,4]]);behind(s,bg,sol);return s;});

S('Lovebirds on a perch',['Beak to Beak','Peach-Faced Pair','Preening Together','Two on a Swing','Chatter at Breakfast'],function(R){
  var s=[],sol=[],f=sgn(R),py=RR(R,130,136),cx=150+f*RR(R,-10,10),sz=RR(R,22,24);
  parrot37(s,sol,R,cx-sz*1.2,py,sz,1);parrot37(s,sol,R,cx+sz*1.2,py,sz,-1);
  var swing=[[cx-70,py],[cx+70,py]];var pp=tube(swing,function(){return 3;});clipIn(s,hatch(pp.P,1.6,0),pp.P,sol.slice());LY(s,sol,pp.P,0);
  [-1,1].forEach(function(k){LS(s,sol,[[cx+k*68,py],[cx,RR(R,14,20)]]);});LY(s,sol,EP(cx,14,4,4),0);
  var bel=[cx+f*50,py+3];var B=[[bel[0]-6,bel[1]+18],[bel[0]-5,bel[1]+6]].concat(arc(bel[0],bel[1]+6,5,5,PI,TAU).slice(1)).concat([[bel[0]+6,bel[1]+18]]);LS(s,sol,[[bel[0],bel[1]],[bel[0],bel[1]+1]]);LY(s,sol,B,1.2,90);
  var cage=[];var n=13;for(var i=0;i<n;i++){var t=i/(n-1),x=4+292*t;cage.push([[x,196],[x,30+Math.pow(Math.abs(t-0.5)*2,2)*60]]);}var bg=[];bg.push(serp(cage));bg.push(arc(150,190,146,166,PI,TAU));bg.push([[4,170],[296,170]]);bg.push([[4,176],[296,176]]);
  var cup=[cx-f*96,py+20];bg.push(RP(cup[0]-14,cup[1],cup[0]+14,cup[1]+16));A(bg,hatch(RP(cup[0]-14,cup[1],cup[0]+14,cup[1]+16),1.8,0));
  A(bg,hatch(RP(4,4,296,196),RR(R,7,8),RR(R,30,50)));behind(s,bg,sol);return s;});

S('Guillemots on a cliff ledge',['Shoulder to Shoulder','Ledge City','Bridled and Plain','Above the Swell','One Egg Each'],function(R){
  var s=[],sol=[],f=sgn(R),ly=RR(R,128,134);
  function gm(x,b,sz,d){var hc=[x+d*sz*0.15,b-sz*2.6];var bill=[[hc[0]+d*sz*0.4,hc[1]-sz*0.05],[hc[0]+d*sz*1.25,hc[1]+sz*0.12],[hc[0]+d*sz*0.4,hc[1]+sz*0.25]];LY(s,sol,bill,0);LY(s,sol,EP(hc[0]+d*sz*0.15,hc[1]-sz*0.08,sz*0.1,sz*0.1),0);
    var head=EP(hc[0],hc[1],sz*0.48,sz*0.42);var o=sol.slice();clipIn(s,hatch(head,1.2,d*60),head,o.concat([EP(hc[0]+d*sz*0.15,hc[1]-sz*0.08,sz*0.14,sz*0.14)]));LY(s,sol,head,0);
    var body=blob([[x-sz*0.7,b],[x-sz*0.9,b-sz*1.4],[x-sz*0.4,b-sz*2.3],[x+sz*0.45,b-sz*2.3],[x+sz*0.85,b-sz*1.3],[x+sz*0.6,b]],5);var back=blob([[x-d*sz*0.15,b-sz*2.3],[x-d*sz*0.5,b-sz*2.25],[x-d*sz*0.92,b-sz*1.3],[x-d*sz*0.7,b],[x-d*sz*0.1,b-sz*0.2],[x+d*sz*0.0,b-sz*1.6]],4);
    var o2=sol.slice();clipIn(s,hatch(back,1.3,d*80),back,o2);LY(s,sol,body,0);LS(s,sol,[[x-sz*0.3,b],[x-sz*0.3,b+1.5],[x+sz*0.1,b+1.5]]);}
  var birds=[];var n=RI(R,6,7);for(var i=0;i<n;i++){birds.push([30+i*(240/(n-1))+RR(R,-6,6),ly,RR(R,10.5,12),R()<0.6?f:-f]);}birds.sort(function(a,b){return Math.abs(a[0]-150)-Math.abs(b[0]-150);});birds.forEach(function(b){gm(b[0],b[1],b[2],b[3]);});
  var up=RR(R,62,68),b2=[];for(var j=0;j<4;j++)b2.push([70+j*54+RR(R,-6,6),up,RR(R,5.5,6.2),R()<0.5?1:-1]);b2.forEach(function(b){gm(b[0],b[1],b[2],b[3]);});
  var led=[[4,ly],[296,ly],[296,ly+10],[4,ly+12]];LY(s,sol,led,1.8,0);var led2=[[4,up],[296,up],[296,up+6],[4,up+7]];LY(s,sol,led2,1.6,0);
  var cliff=[[4,4],[296,4],[296,ly+12],[4,ly+12]];var str=[];for(var y=8;y<ly+12;y+=RR(R,7,9)){str.push(wave(4,296,y,1.4,RR(R,20,30),R()*6));}var jt=[];for(var k=0;k<0;k++){var x=RR(R,10,290),y2=RR(R,10,ly);jt.push([[x,y2],[x+RR(R,-3,3),y2+RR(R,8,18)]]);}
  var guano=[];for(var g=0;g<6;g++){var gx=RR(R,10,290);guano.push([[gx,ly+12],[gx+RR(R,-2,2),ly+RR(R,24,40)]]);}
  var o=sol.slice();clipIn(s,[serp(str)].concat(jt),cliff,o);var low=[[4,ly+12],[296,ly+12],[296,ly+40],[4,ly+46]];clipIn(s,guano.concat(hatch(low,3.4,f*60)),low,o);s.push([[4,ly+46],[296,ly+40]]);sol.push(cliff);sol.push(low);
  var bg=[];bg.push(waterS(R,4,296,ly+44,195,RR(R,5,6),1.2));behind(s,bg,sol);return s;});

S('Triggerfish on a reef',['Clown Trigger','Spine Locked Up','Reef Patrol','Painted Sides','Coral Garden, Noon'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,0),cy=RR(R,82,88),bl=RR(R,66,72),bh=RR(R,40,44);
  function P(u,v){return [cx+f*u,cy+v];}
  var body=blob([P(bl,0),P(bl*0.75,-bh*0.45),P(bl*0.2,-bh),P(-bl*0.5,-bh*0.7),P(-bl*0.95,-bh*0.12),P(-bl*0.95,bh*0.12),P(-bl*0.5,bh*0.7),P(bl*0.2,bh),P(bl*0.75,bh*0.45)],6);
  var eye=P(bl*0.42,-bh*0.28);LY(s,sol,EP(eye[0],eye[1],2.2,2.2),1,0);LY(s,sol,EP(eye[0],eye[1],5.4,5.4),0);var mouth=[P(bl,0),P(bl+5,-2),P(bl+5,3),P(bl,2)];LY(s,sol,mouth,0);
  var pec=blob([P(bl*0.15,bh*0.05),P(-bl*0.05,-bh*0.15),P(-bl*0.2,bh*0.05),P(-bl*0.05,bh*0.25)],3);var pr=[];for(var i=0;i<4;i++)pr.push(P(bl*0.15,bh*0.05),P(-bl*0.2+i*2,-bh*0.12+i*8));LY(s,sol,pec,0);s.push(pr);
  var spots=[];for(var k=0;k<11;k++){var u=RR(R,-0.7,0.35)*bl,v=RR(R,0.1,0.75)*bh*(1-Math.abs(u)/bl);spots.push(poly(EP(cx+f*u,cy+v,RR(R,3.4,5),RR(R,3,4.2))));}
  var band=[P(bl*0.62,-bh*0.6),P(bl*0.7,-bh*0.4),P(bl*0.3,bh*0.4),P(bl*0.2,bh*0.25)];var back=[P(bl*0.1,-bh),P(-bl*0.5,-bh*0.7),P(-bl*0.95,-bh*0.1),P(bl*0.4,-bh*0.05)];
  var o=sol.slice();clipIn(s,spots,body,o);clipIn(s,hatch(band,1.2,f*60),body,o);clipIn(s,hatch(back,1.8,f*20),body,o.concat(spots.map(function(p){return p.slice(0,-1);})));LY(s,sol,body,0);
  var df=[P(bl*0.05,-bh*0.9),P(-bl*0.4,-bh*1.2),P(-bl*0.85,-bh*0.4)],af=[P(bl*0.05,bh*0.9),P(-bl*0.4,bh*1.2),P(-bl*0.85,bh*0.4)];[df,af].forEach(function(F){var Q=F.concat([P(-bl*0.5,F[0][1]>cy?bh*0.7:-bh*0.7)]);var fr=[];for(var t=0.1;t<1;t+=0.12)fr.push(lerp(F[0],F[2],t),lerp(F[1],[(F[0][0]+F[2][0])/2,(F[0][1]+F[2][1])/2],0.0));LY(s,sol,Q,0);s.push(fr.length?zz(Math.min(F[0][0],F[2][0]),Math.max(F[0][0],F[2][0]),Math.min(F[1][1],F[0][1]),Math.max(F[1][1],F[0][1]),2.4).filter(function(p){return pip(p,Q);}):[]);});
  var sp=[P(bl*0.2,-bh*0.95),P(bl*0.05,-bh*1.35),P(-bl*0.04,-bh*0.92)];LY(s,sol,sp,0);var tl=tailF(P(-bl*0.95,0),-f,0,22);LY(s,sol,tl,1.4,90);
  var cor=[];for(var j=0;j<5;j++){var x=RR(R,12,288),b=RR(R,170,186);var br=[[x,b],[x+RR(R,-6,6),b-RR(R,20,30)]];cor.push(br);cor.push([br[1],[br[1][0]-10,br[1][1]-RR(R,12,20)]]);cor.push([br[1],[br[1][0]+10,br[1][1]-RR(R,12,20)]]);cor.push([lerp(br[0],br[1],0.5),[br[0][0]+RR(R,-14,14),b-RR(R,24,34)]]);}
  cor.forEach(function(c){var t=tube(c,function(u){return 3-u*1.2;});LY(s,sol,t.P,0);});
  var fan=[150-f*RR(R,90,110),RR(R,176,182)],fP=blob([[fan[0]-30,fan[1]],[fan[0]-34,fan[1]-36],[fan[0],fan[1]-58],[fan[0]+34,fan[1]-38],[fan[0]+28,fan[1]]],5);var o2=sol.slice();clipIn(s,hatch(fP,4,40).concat(hatch(fP,4,-40)),fP,o2);LY(s,sol,fP,0);
  var brain=[150+f*RR(R,80,96),RR(R,182,188)],bP=[[brain[0]-30,brain[1]]].concat(arc(brain[0],brain[1],30,22,PI,TAU).slice(1));clipIn(s,[serp([0,1,2,3,4].map(function(i){return wave(brain[0]-30,brain[0]+30,brain[1]-4-i*4,1.6,6,i);}))],bP,sol.slice());LY(s,sol,bP,0);
  underwater(s,R,sol,RR(R,178,184));return s;});

S('Muskox in the snow',['Shaggy Wall Against Wind','Qiviut and Horn','Tundra in February','Standing It Out','Breath Frozen on the Beard'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,174),cx=150+f*RR(R,-14,0),hy=RR(R,92,98);
  var face=[[cx-11,hy-10],[cx+11,hy-10],[cx+9,hy+20],[cx,hy+26],[cx-9,hy+20]];var nose=EP(cx,hy+20,7,4);LY(s,sol,nose,1.2,0);[-1,1].forEach(function(k){LY(s,sol,EP(cx+k*9,hy+2,2.2,1.8),0);});var o=sol.slice();clipIn(s,hatch(face,1.6,90),face,o);LY(s,sol,face,0);
  [-1,1].forEach(function(k){var h=tube(curve([[cx+k*4,hy-16],[cx+k*26,hy-18],[cx+k*32,hy+6],[cx+k*24,hy+16],[cx+k*30,hy+4]],6),function(u){return u<0.3?5:5-(u-0.3)*6;});var oo=sol.slice();clipIn(s,hatch(h.P,1.6,k*40),h.P,oo);LY(s,sol,h.P,0);});
  var boss=[[cx-26,hy-14],[cx+26,hy-14],[cx+22,hy-22],[cx-22,hy-22]];LY(s,sol,boss,1.4,0);
  var beard=[[cx-18,hy+10],[cx+18,hy+10],[cx+20,hy+64],[cx-20,hy+64]];var bd=hair37(cx-20,cx+20,hy+60,10,3,R);LS(s,sol,bd);var bz=[];for(var x=cx-18;x<cx+18;x+=3)bz.push([[x,hy+18],[x+RR(R,-1,1),hy+60]]);var o2=sol.slice();clipIn(s,[serp(bz)],beard,o2);LY(s,sol,beard,0);
  [-1,1].forEach(function(k){var lg=RP(cx+k*40-6,gy-24,cx+k*40+6,gy);LY(s,sol,lg,1.4,90);var lg2=RP(cx+k*70-5,gy-20,cx+k*70+5,gy-4);LY(s,sol,lg2,1.4,90);});
  var body=blob([[cx-96,gy-22],[cx-100,hy+10],[cx-60,hy-34],[cx,hy-40],[cx+60,hy-34],[cx+100,hy+10],[cx+96,gy-22]],6);var skirt=[[cx-98,gy-22]];var hairs=[];var yy=hy-34;while(yy<gy-22){hairs.push(hair37(cx-104,cx+104,yy,RR(R,7,10),RR(R,3.8,4.8),R));yy+=RR(R,9,11);}
  var hump=[[cx-60,hy-34],[cx,hy-40],[cx+60,hy-34],[cx+40,hy-14],[cx-40,hy-14]];var o3=sol.slice();clipIn(s,[serp(hairs)],body,o3);LS(s,sol,hair37(cx-96,cx+96,gy-24,10,3,R));LY(s,sol,body,0);
  var bg=[];bg.push([[4,gy],[296,gy]]);var dr=[];for(var r=0;r<6;r++){var y=gy+4+r*Math.pow(1.3,r)*3;dr.push(wave(4,296,y,1.6,RR(R,30,50),r));}bg.push(serp(dr));var far=[[4,gy-30],[80,gy-44],[170,gy-34],[240,gy-50],[296,gy-36]];bg.push(far);A(bg,hatch(far.concat([[296,gy-10],[4,gy-10]]),3,0));bg.push([[4,gy-10],[296,gy-10]]);
  return fin2(s,R,bg,sol,gy-12);});

// ---- batch 37 Daily Super Sketch: a view from above (type 3) ----
MASTER={name:'Schooner deck from the masthead',titles:['From the Crosstrees','Deck, Straight Down','Lookout’s View','Two Masts, Long Shadow','Planks Far Below','Under Sail, From Aloft'],build:function(R){
  var s=[],sol=[],f=sgn(R),cy=RR(R,98,104),ang=RR(R,-0.12,0.12),bw=RR(R,48,52),lee=sgn(R);
  function P(u,v){var x=150+f*(u*0.84+8),y=cy+v*lee*0.9;var c=Math.cos(ang),sn=Math.sin(ang),dx=x-150,dy=y-cy;return [150+dx*c-dy*sn,cy+dx*sn+dy*c];}
  function PL(a){return a.map(function(q){return P(q[0],q[1]);});}
  var hullT=[[138,0],[112,-bw*0.5],[62,-bw*0.9],[0,-bw],[-70,-bw*0.96],[-112,-bw*0.78],[-126,-bw*0.3]],hullU=hullT.slice(1).reverse().map(function(q){return [q[0],-q[1]];});
  var hull=blob(PL(hullT.concat([[-128,0]]).concat(hullU.reverse().reverse())),6);
  var inner=blob(PL(hullT.concat([[-128,0]]).concat(hullU).map(function(q){return [q[0]*0.95,q[1]*0.88];})),6);
  var M=[-20,-4],F=[54,0],Ft=[F[0]+(F[0]-M[0])*0.36,F[1]+(F[1]-M[1])*0.36];
  // nearest first: the main masthead under the viewer, crosstrees and cap
  var cap=EP(P(M[0],M[1])[0],P(M[0],M[1])[1],6,6);LY(s,sol,cap,1.2,0);var top=EP(P(M[0],M[1])[0],P(M[0],M[1])[1],13,13);clipIn(s,[spiral(P(M[0],M[1])[0],P(M[0],M[1])[1],6,13,2.2)],top,sol.slice());LY(s,sol,top,0);
  var ct=[PL([[M[0]-4,M[1]-34],[M[0]+4,M[1]-34],[M[0]+4,M[1]+34],[M[0]-4,M[1]+34]]),PL([[M[0]-24,M[1]-3],[M[0]+24,M[1]-3],[M[0]+24,M[1]+3],[M[0]-24,M[1]+3]])];ct.forEach(function(Q){LY(s,sol,Q,1.4,0);});
  // main gaff sail seen edge-on from above: boom, gaff and the canvas between
  var bE=[-128,bw*0.62],gE=[-160,bw*1.25];var ms=PL([[M[0]-6,M[1]+4],bE,[-140,bw*0.95],gE,[M[0]-10,M[1]+10]]);var seams=[];for(var t=0.15;t<1;t+=0.14){var e=lerp(P(bE[0],bE[1]),P(gE[0],gE[1]),t);seams.push(P(M[0]-8,M[1]+6),e);}
  var o=sol.slice();clipIn(s,[seams],ms,o);clipIn(s,hatch(ms,2.6,f*30),PL([[-60,bw*0.4],[-170,bw*0.8],[-170,bw*1.5],[-60,bw*1.0]]),o);LY(s,sol,ms,0);
  LY(s,sol,tube(PL([[M[0]-6,M[1]+4],bE]),function(){return 2;}).P,0);LY(s,sol,tube(PL([[M[0]-10,M[1]+10],gE]),function(){return 2.8;}).P,0);
  // shrouds from the masthead to the chainplates
  [-1,1].forEach(function(k){[-36,-24,-12].forEach(function(u){LS(s,sol,[P(M[0]+u*0.15,M[1]+k*10),P(u,k*bw*0.99)]);});});
  // foremast, its sail, and the jibs out to the bowsprit
  var fm=tube(PL([F,Ft]),function(u){return 2.6+u*2;});LY(s,sol,EP(P(Ft[0],Ft[1])[0],P(Ft[0],Ft[1])[1],5,5),0);LY(s,sol,fm.P,1.2,90);
  var fb=[-6,bw*0.55],fg=[-4,bw*0.95];var fs=PL([F,fb,[-10,bw*0.8],fg,Ft]);var fse=[];for(var t2=0.15;t2<1;t2+=0.16){fse.push(P(F[0],F[1]),lerp(P(fb[0],fb[1]),P(fg[0],fg[1]),t2));}var o2=sol.slice();clipIn(s,[fse],fs,o2);LY(s,sol,fs,0);
  [-1,1].forEach(function(k){[44,56].forEach(function(u){LS(s,sol,[P(Ft[0],Ft[1]+k*4),P(u,k*bw*0.86)]);});});
  var bs=[168,0];var j1=PL([bs,Ft,[124,bw*0.3]]),j2=PL([[160,0],Ft,[104,bw*0.34]]);[j1,j2].forEach(function(J){var oo=sol.slice();clipIn(s,[[J[0],lerp(J[1],J[2],0.5)],[lerp(J[0],J[1],0.5),lerp(J[0],J[2],0.5)]],J,oo);LY(s,sol,J,0);});
  var spr=tube(PL([[128,0],bs]),function(u){return 3.2-u*1.4;});LY(s,sol,spr.P,1.2,0);LS(s,sol,[P(bs[0],bs[1]),P(150,bw*0.2),P(150,-bw*0.2),P(bs[0],bs[1])]);
  // deck furniture
  var wh=P(-104,0);var spk=[];for(var i=0;i<8;i++){var a=i*TAU/8;spk.push(wh,[wh[0]+Math.cos(a)*12,wh[1]+Math.sin(a)*12]);}s.push(spk);LY(s,sol,EP(wh[0],wh[1],2.4,2.4),0);LY(s,sol,EP(wh[0],wh[1],9,9),0);var bn=P(-90,0);LY(s,sol,EP(bn[0],bn[1],4,4),1,0);
  [[-84,-bw*0.62],[-84,-bw*0.42]].forEach(function(q){var c=P(q[0],q[1]);LY(s,sol,EP(c[0],c[1],2,2),0);s.push(circle(c[0],c[1],5.5));LY(s,sol,EP(c[0],c[1],8,8),0);});
  [[-52,bw*0.66],[60,-bw*0.6],[-118,bw*0.35]].forEach(function(q){var c=P(q[0],q[1]);LY(s,sol,EP(c[0],c[1],9,9),0);s.push(spiral(c[0],c[1],1,8.4,4));});
  var dg=lens(P(-6,-bw*0.58),P(48,-bw*0.58),8);LY(s,sol,dg,0);s.push([P(-4,-bw*0.58),P(46,-bw*0.58)]);clipIn(s,[zz(Math.min(P(-6,0)[0],P(48,0)[0]),Math.max(P(-6,0)[0],P(48,0)[0]),cy-bw*0.58-10,cy-bw*0.58+10,4).map(function(p){return [p[0],cy+(p[1]-cy)*lee];})],dg,[]);
  var mh=PL([[8,-10],[34,-10],[34,14],[8,14]]);var o3=sol.slice();clipIn(s,hatch(mh,3,0).concat(hatch(mh,3,90)),mh,o3);LY(s,sol,mh,0);LY(s,sol,PL([[5,-13],[37,-13],[37,17],[5,17]]),0);
  var fh=PL([[72,-8],[88,-8],[88,8],[72,8]]);clipIn(s,hatch(fh,2.6,0),fh,sol.slice());LY(s,sol,fh,0);
  var dh=PL([[-74,-20],[-40,-20],[-40,20],[-74,20]]);var sky=PL([[-66,-8],[-48,-8],[-48,8],[-66,8]]);var o4=sol.slice();clipIn(s,[[P(-57,-8),P(-57,8)],[P(-66,0),P(-48,0)]],sky,o4);LY(s,sol,sky,0);clipIn(s,[rows(Math.min(P(-74,0)[0],P(-40,0)[0]),Math.max(P(-74,0)[0],P(-40,0)[0]),cy-22,cy+22,2.4)],dh,sol.slice());LY(s,sol,dh,0);
  var wl=PL([[106,-14],[112,-14],[112,14],[106,14]]);LY(s,sol,wl,1.2,90);[-1,1].forEach(function(k){LY(s,sol,EP(P(109,k*17)[0],P(109,k*17)[1],5,5),0);});
  [-1,1].forEach(function(k){var a0=P(98,k*bw*0.6),a1=P(118,k*bw*0.45);LS(s,sol,[a0,a1]);LS(s,sol,arc(a0[0],a0[1],7,7,0,TAU).slice(0,1).length?[lerp(a0,a1,0.0),[a0[0]+(a1[1]-a0[1])*0.4,a0[1]-(a1[0]-a0[0])*0.4],a0,[a0[0]-(a1[1]-a0[1])*0.4,a0[1]+(a1[0]-a0[0])*0.4]]:[]);});
  var pins=[];[-1,1].forEach(function(k){for(var u=F[0]-10;u<=F[0]+10;u+=4)pins.push(P(u,k*10),P(u+2,k*10));});LS(s,sol,pins);LY(s,sol,PL([[F[0]-12,-11],[F[0]+12,-11],[F[0]+12,11],[F[0]-12,11]]),0);
  // deck planks, bulwark and hull
  var pl=[];for(var v=-bw;v<=bw;v+=RR(R,4.6,5)){pl.push([P(-140,v),P(150,v)]);}var o5=sol.slice();clipIn(s,[serp(pl)],inner,o5);LY(s,sol,inner,0);
  var stn=[];for(var i2=0;i2<inner.length;i2+=4){var p=inner[i2],q=hull[Math.min(hull.length-1,Math.round(i2*hull.length/inner.length))];stn.push(p,q,p);}clipIn(s,[stn],hull,sol.slice());LY(s,sol,hull,0);
  // sea: bow wave, wake, the hull's shadow side, then rows of swell
  var bg=[];var bw1=[P(140,0),P(170,bw*0.9),P(210,bw*1.5)],bw2=[P(140,0),P(170,-bw*0.9),P(210,-bw*1.5)];bg.push(bw1);bg.push(bw2);
  for(var k2=0;k2<3;k2++){bg.push([P(-126,bw*0.3-k2*6),P(-200,bw*0.5+k2*14)]);bg.push([P(-126,-bw*0.3+k2*6),P(-200,-bw*0.5-k2*14)]);}
  var shd=blob(PL(hullT.concat([[-130,0]]).concat(hullU).map(function(q){return [q[0]+6,q[1]*1.12+(q[1]>0?6:0)];})),6);A(bg,hatch(shd,2.6,f*60));
  bg.push(waterS(R,4,296,6,195,RR(R,5.2,5.6),1.4));behind(s,bg,sol);return s;}};
NOTES37="";
NOTES37="Batch 37 (Dec 17). Review of Dec 15-16 plays: strongest were the Cooper's workshop Super Sketch, library steps, brass porthole, manhole cover, folding fan, dog kennel, fire screen by the hearth, tide mill, bow saw and log pile, little egret. Weak: origami crane, dice cup, soapbox cart and message in a bottle thin and muddled; booby and fox cub odd shapes; avalanche read as a cloud; transporter bridge and salt pans busy. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; no side-on walking quadrupeds; join small marks into one stroke; spirals not hatched rings; never hatch with gap 0; plain rows() behind busy clusters; keep small subjects big. New: many small closed shapes (dots, pebbles, barnacles) blow up the planner, use scallopRows or waves instead; hatching concave shapes splits into hundreds of tiny strokes. Daily Super Sketch: Schooner deck from the masthead, looking straight down on deck, sails and sea (type 3, view from above); previous two were Limestone gorge from the riverbed (type 4) and Cooper's workshop (type 1).";
return {number:37,startedOn:"2026-12-17",notes:NOTES37,master:MASTER||undefined,subjects:SUBJ};
})();
