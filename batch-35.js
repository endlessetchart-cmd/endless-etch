// Endless Etch — batch 35. 48 subjects for 2026-12-15 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

var NOTES35="Batch 35 (Dec 15). Review of Dec 13-14 plays: strongest were the walled kitchen garden Super Sketch (held its 20 minutes), copper alembic still, bucket wheel excavator, flat irons on a stove, pie safe, herring drifter, jackdaws on a chimney, signpost at a crossroads, colonnade. Weak: hyacinth (282s, a tangle), leafy seadragon and catfish lost in water rows, morels read as pine cones, water vole a blob, tiffin carrier spiral confusing, crème brûlée again; fieldfare, kumquat, gyoza, skittle alley under 320s. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; no side-on walking quadrupeds; join small marks into one stroke; spirals not hatched rings; never hatch with gap 0; never name a local var after a helper; busy backgrounds behind many small solids explode the planner (use rows()). New: small subjects drown in full-screen wave water, so keep them big or use plain rows; per-petal behind() calls are slow, build a flower as one polygon. Daily Super Sketch: Cooper's workshop, an interior with barrels, a barrel being raised over a cresset, tools on pegs, no sky (type 1); previous two were Inside a grand piano (type 2) and Walled kitchen garden from above (type 3).";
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

// ---- batch 35 chunk A: harbour, bridges, gardens ----
S("Ship's bell on a bracket",['Eight Bells','Change of Watch','Brass at the Rail','Ring It Twice','Fog Signal'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,6,16),top=RR(R,44,50),h=RR(R,50,56),w1=RR(R,26,29),px=cx-f*RR(R,62,72);
  var cl=[cx+RR(R,-3,3),top+h+7],ln=[cl];for(var i=1;i<=9;i++)ln.push([cl[0]+(i%2?2.4:-2.4)+f*i*0.6,cl[1]+i*4.2]);var tip=ln[ln.length-1];
  LY(s,sol,lens(tip,[tip[0]+f*1,tip[1]+14],4.5),0);LS(s,sol,ln);LY(s,sol,EP(cl[0],cl[1],4,4),0);
  var B=bellP(cx,top+h,h,RR(R,15,17),w1,4);clipIn(s,[[[cx-40,top+h-6],[cx+40,top+h-6]],[[cx+40,top+h-10],[cx-40,top+h-10]],[[cx-40,top+12],[cx+40,top+12]]],B);
  clipIn(s,[zz(cx+f*9,cx+f*(w1+6),top,top+h+2,1.8)],B);LY(s,sol,B,0);
  LY(s,sol,EP(cx,top-4,6,5),0);LY(s,sol,RP(cx-5,top-10,cx+5,top-1),0);
  var arm=[[px,top-16],[cx+f*10,top-16],[cx+f*10,top-11],[px,top-11]];LY(s,sol,arm,1.3,0);
  LS(s,sol,spiral(px+f*20,top-2,1,8,2.2));LS(s,sol,[[px,top+10],[px+f*26,top-11]]);
  var post=RP(px-f*0-7,6,px+7,196);var o=sol.slice();behind(s,[[[px-7,30],[px+7,30]],[[px-7,34],[px+7,34]],[[px-7,150],[px+7,150]]],o);LY(s,sol,post,1.6,90);
  var rail=RP(4,150,296,155);LY(s,sol,rail,1.4,0);for(var x=14;x<296;x+=RR(R,30,36)){LY(s,sol,RP(x-2,155,x+2,196),0);}LY(s,sol,RP(4,172,296,175),0);
  return seaG(s,R,sol,RR(R,118,126));});

S('Brass porthole',['Round Window, Open Sea','Dogged Tight','A Coin of Horizon','Below Decks View','Salt on the Glass'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,14),cy=RR(R,96,102),r=RR(R,60,64),ri=r*0.74;
  var gl=EP(cx,cy,ri-2,ri-2),hz=cy+RR(R,-4,8),cont=[[[cx-ri,hz],[cx+ri,hz]]];cont.push(waterS(R,cx-ri,cx+ri,hz+5,cy+ri,5,1));cont.push(rows(cx-ri,cx+ri,cy-ri+4,hz-8,RR(R,6,7)));
  var bx=cx+f*RR(R,-10,14);var hull=[[bx-16,hz],[bx+16,hz],[bx+20,hz-6],[bx-20,hz-6]];var mast=[[bx,hz-6],[bx,hz-34]],sail=[[bx+1,hz-32],[bx+1,hz-8],[bx+14,hz-8]];
  var o=[];var vs=[];LY(vs,o,sail,1.2,90);LY(vs,o,hull,0);LY(vs,o,[[bx-0.6,hz-6],[bx-0.6,hz-34],[bx+0.6,hz-34],[bx+0.6,hz-6]],0);behind(vs,cont,o);clipIn(s,vs,gl);
  clipIn(s,[[[cx-ri*0.5,cy-ri*0.2],[cx-ri*0.1,cy-ri*0.6]],[[cx-ri*0.4,cy+ri*0.05],[cx+ri*0.05,cy-ri*0.45]]],gl);
  LY(s,sol,EP(cx,cy,ri,ri),0);
  var nb=RI(R,10,12);for(var i=0;i<nb;i++){var a=i*TAU/nb+0.2;LY(s,sol,EP(cx+Math.cos(a)*r*0.87,cy+Math.sin(a)*r*0.87,2.6,2.6),0);}
  LS(s,sol,spiral(cx,cy,ri+1,r-1,5));
  [0.6,2.4,4.2].forEach(function(a){var p0=[cx+Math.cos(a)*r,cy+Math.sin(a)*r],p1=[cx+Math.cos(a)*(r+12),cy+Math.sin(a)*(r+12)];var T=lens(p0,p1,3);LY(s,sol,T,0);});
  var hx=cx-f*(r+2);LY(s,sol,RP(hx-6,cy-14,hx+6,cy+14),1.3,90);
  LY(s,sol,EP(cx,cy,r,r),0);LY(s,sol,EP(cx,cy,r+5,r+5),0);
  var bg=[];bg.push(rows(4,296,8,192,RR(R,6,7)));for(var x=4+RR(R,20,40);x<296;x+=RR(R,70,90)){bg.push([[x,4],[x,196]]);var rv=[];for(var y=10;y<194;y+=8)rv.push([x+3,y],[x+3,y+2],[x+5,y+2],[x+5,y]);bg.push(rv);}
  return behind(s,bg,sol);});

S('Message in a bottle',['Washed Up Tuesday','Corked and Sent','Whoever Finds This','Tideline Letter','A Long Way Round'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-12,12),by=RR(R,150,156),a=f*(PI/2+RR(R,-0.18,-0.08));
  var prof=[[0,15],[50,15],[58,12],[66,7],[84,6.5],[87,8],[90,8],[90,6]];var bp=vaseP(cx,by+50,prof);function T(P){return scaleAbout(rot(P,cx,by+50,a).map(function(p){return [p[0],p[1]-50];}),cx,by,1.4);}
  var bot=T(bp),ck=T(RP(cx-5,by+50-100,cx+5,by+50-88)),pap=T(RP(cx-8,by+50-44,cx+8,by+50-8));
  LY(s,sol,ck,1,0);var pp=[];pp.push(poly(pap));pp.push(T([[cx-8,by+14],[cx+8,by+14],[cx+8,by+22],[cx-8,by+22],[cx-8,by+30],[cx+8,by+30]]));
  pp.push(T(spiral(cx,by+50-44,0.5,4,2)));clipIn(s,pp,bot);
  clipIn(s,[T(zz(cx+6,cx+15,by+50-50,by+50,1.6))],bot);s.push(T([[cx-11,by+50-6],[cx-11,by+50-44]]));
  LY(s,sol,bot,0);LS(s,sol,wave(cx-60,cx+60,by+12,1.2,24,R()*6));
  var sh=[[cx+f*RR(R,70,90),by+20]];sh.push([sh[0][0]+8,sh[0][1]-6],[sh[0][0]+16,sh[0][1]]);LY(s,sol,blob([[sh[0][0],sh[0][1]],[sh[0][0]+8,sh[0][1]-9],[sh[0][0]+17,sh[0][1]-1],[sh[0][0]+8,sh[0][1]+3]],4),0);LS(s,sol,zz(sh[0][0]+3,sh[0][0]+14,sh[0][1]-6,sh[0][1]+1,2.5));
  var hz=RR(R,64,72),sl=RR(R,104,112),bg=[];bg.push([[4,hz],[296,hz]]);bg.push(waterS(R,4,296,hz+5,sl-8,5,1));bg.push(scallop(150,sl,146,2,40,0.6).filter(function(p){return p[1]>=sl-1;}));
  bg.push([[4,sl]].concat(wave(4,296,sl,1.5,30,0)));bg.push(rows(4,296,sl+8,194,RR(R,6.5,7.5)));
  return fin(s,R,bg,sol,hz);});

S('Life ring on a pier rail',['Throw, Then Shout','Hung Ready','Red and White Hoop','End of the Jetty','Line Coiled Under'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,-6),cy=RR(R,90,96),r=RR(R,32,35),ri=r*0.55;
  var hook=[[cx,cy-r-2],[cx,cy-r-12]];
  var ring=EP(cx,cy,r,r),hole=EP(cx,cy,ri,ri);
  [0.3,1.87,3.44,5.0].forEach(function(a){var seg=[[cx+Math.cos(a)*ri,cy+Math.sin(a)*ri],[cx+Math.cos(a)*r,cy+Math.sin(a)*r],[cx+Math.cos(a+0.75)*r,cy+Math.sin(a+0.75)*r],[cx+Math.cos(a+0.75)*ri,cy+Math.sin(a+0.75)*ri]];clipIn(s,hatch(seg,1.6,a*40),ring,[hole]);});
  var rp=[];for(var k=0;k<4;k++){var a=k*PI/2+0.75;rp.push([cx+Math.cos(a-0.15)*(r+2),cy+Math.sin(a-0.15)*(r+2)]);}
  LS(s,sol,curve([rp[0],[cx+r+6,cy],rp[1]],6));LS(s,sol,curve([rp[1],[cx,cy+r+6],rp[2]],6));LS(s,sol,curve([rp[2],[cx-r-6,cy],rp[3]],6));LS(s,sol,curve([rp[3],[cx,cy-r-5],rp[0]],6));
  LY(s,sol,hole,0);LY(s,sol,ring,0);
  var bx=cx-f*RR(R,0,0),board=RP(cx-r-12,cy-r-22,cx+r+12,cy+r+20);
  LY(s,sol,RP(cx-6,cy-r-16,cx+6,cy-r-10),0);
  var coil=coilS(cx+f*(r+38),168,4,16,0.35,4);LS(s,sol,coil);
  var o=sol.slice();behind(s,[zz(cx-r-12,cx+r+12,cy-r-22,cy+r+20,RR(R,7,9))],o);LY(s,sol,board,0);
  var gy=RR(R,160,166),posts=[];for(var x=14+R()*10;x<296;x+=RR(R,44,52)){LY(s,sol,RP(x-4,RR(R,70,80),x+4,gy),1.4,90);}
  LY(s,sol,RP(4,gy-48,296,gy-43),1.2,0);LY(s,sol,RP(4,gy-22,296,gy-18),0);
  var deck=RP(4,gy,296,196);clipIn(s,[furrows([],R,gy,22,150)[1]],deck);LY(s,sol,deck,0);
  return seaG(s,R,sol,RR(R,104,112));});

S('Rope coiled on a dock cleat',['Figure of Eight','Made Fast','Flaked Down Neat','Hitch and Tuck','Holding the Bowline'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-30,-10),cy=RR(R,132,138);
  var ccx=cx+f*RR(R,64,74),ccy=cy-RR(R,20,26);
  var cle=[[ccx-30,ccy],[ccx-24,ccy-7],[ccx+24,ccy-7],[ccx+30,ccy],[ccx+20,ccy+3],[ccx+10,ccy+2],[ccx+8,ccy+12],[ccx-8,ccy+12],[ccx-10,ccy+2],[ccx-20,ccy+3]];
  var fig=[];for(var k=0;k<3;k++){fig.push([ccx-26+k*2,ccy-2+k],[ccx+24-k*2,ccy-5+k*1.5],[ccx+18,ccy+4],[ccx-20+k,ccy-7+k],[ccx-26+k*2,ccy-2+k]);}
  LS(s,sol,curve(fig,4));LY(s,sol,cle,1.2,90);LY(s,sol,EP(ccx,ccy+14,14,3),0);
  var lead=curve([[ccx-20,ccy+2],[ccx-40,ccy+18],[cx+f*36,cy-4]],8);var tl=tube(lead,function(){return 2.2;});LY(s,sol,tl.P,0);
  var c=coilS(cx,cy,6,40,0.38,6.5);var cP=EP(cx,cy,42,16.5);LS(s,sol,c);var ticks=[];for(var a=0;a<TAU;a+=0.22){ticks.push([cx+Math.cos(a)*36,cy+Math.sin(a)*0.38*36],[cx+Math.cos(a+0.1)*41,cy+Math.sin(a+0.1)*0.38*41]);}LS(s,sol,ticks);
  sol.push(cP);s.push(arc(cx,cy+4,42,16,0,PI));sol.push(EP(cx,cy+2,42,17));
  var gy=RR(R,70,78),bg=[];var pl=[],d=1;for(var y=gy;y<196;y+=RR(R,9,11)){pl.push(d>0?[4,y]:[296,y],d>0?[296,y]:[4,y]);d=-d;var js=[];}bg.push(pl);
  for(var y2=gy;y2<190;y2+=10){var jx=4+R()*120;while(jx<296){bg.push([[jx,y2],[jx,y2+10]]);var nl=[[jx-3,y2+3],[jx-3,y2+4]];jx+=RR(R,70,130);}}
  bg.push([[4,gy-2],[296,gy-2]]);bg.push(waterS(R,4,296,gy-40,gy-6,5,1));bg.push([[4,gy-44],[296,gy-44]]);
  return fin(s,R,bg,sol,gy-44);});

S('Oysters on a platter',['Half a Dozen, Shucked','Ice and Lemon','Briny Before Lunch','Pearl Hunting','Shell Side Down'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),cy=RR(R,128,134),PR=RR(R,112,118);
  var ly=cy-RR(R,6,10),lx=cx+f*RR(R,6,20);var lem=[[lx-14,ly],[lx-10,ly-10],[lx,ly-14],[lx+10,ly-10],[lx+14,ly]];LY(s,sol,lem,0);var seg=[];for(var k=0;k<5;k++){seg.push([lx,ly],[lx+Math.cos(PI+k*PI/4)*12,ly+Math.sin(PI+k*PI/4)*12]);}s.push(seg);
  var spots=[];for(var i=0;i<6;i++){var a=i/6*TAU+R()*0.3,ox=cx+Math.cos(a)*PR*0.6,oy=cy+Math.sin(a)*PR*0.6*0.32;spots.push([ox,oy,a]);}spots.sort(function(p,q){return q[1]-p[1];});
  spots.forEach(function(q){var ox=q[0],oy=q[1],an=q[2]+RR(R,-0.3,0.3),L=RR(R,20,24),W=RR(R,13,15);
    var sh=blob([[ox-L,oy],[ox-L*0.6,oy-W*0.55],[ox,oy-W*0.62],[ox+L*0.8,oy-W*0.4],[ox+L,oy+W*0.05],[ox+L*0.5,oy+W*0.45],[ox-L*0.4,oy+W*0.5]],4);
    var meat=blob([[ox-L*0.6,oy],[ox-L*0.2,oy-W*0.35],[ox+L*0.5,oy-W*0.25],[ox+L*0.6,oy+W*0.1],[ox,oy+W*0.25]],4);
    var o=sol.slice();var det=[];det.push(spiral(ox-L*0.05,oy-W*0.02,0.5,W*0.22,1.6));A(det,[wave(ox-L*0.55,ox+L*0.55,oy+W*0.05,1,10,0)]);behind(s,det,o);LY(s,sol,meat,0);
    var rim=[];for(var t=0;t<1;t+=0.08){rim.push(lerp([ox-L,oy],[ox+L,oy],t));}LY(s,sol,sh,0);clipIn(s,[scallopRows(ox-L,ox+L,oy-W,oy+W,4,3)],sh,[meat]);});
  var ice=[];for(var j=0;j<0;j++){var a2=R()*TAU,rr=R()*0.85,ix=cx+Math.cos(a2)*PR*rr,iy=cy+Math.sin(a2)*PR*rr*0.32;ice.push(poly([[ix-4,iy],[ix,iy-3],[ix+4,iy],[ix,iy+3]]));}behind(s,ice,sol);
  var pl=EP(cx,cy,PR,PR*0.34);LY(s,sol,EP(cx,cy,PR*0.92,PR*0.3),0);LY(s,sol,pl,0);behind(s,[arc(cx,cy+3,PR,PR*0.34,0.1,PI-0.1)],sol);
  var st=RP(cx-14,cy+PR*0.34,cx+14,cy+PR*0.34+14);LY(s,sol,st,1.4,90);
  return onTable(s,R,cy+PR*0.34+14,sol);});

S('Tide mill',['Ebb Turns the Wheel','Pond Held at Flood','Twice-Daily Grinding','Sluice Gate Open','Mill on the Creek'],function(R){
  var s=[],sol=[],f=sgn(R),mx=150+f*RR(R,-16,0),gy=RR(R,132,138),mw=RR(R,78,86),mh=RR(R,54,60),wy=gy+6;
  var wx=mx+f*(mw/2+16),wr=RR(R,26,30),wcy=wy-6;
  var o=sol.slice();var pad=[];for(var i=0;i<12;i++){var a=i*TAU/12;pad.push([[wx+Math.cos(a)*wr*0.25,wcy+Math.sin(a)*wr*0.25],[wx+Math.cos(a)*(wr+4),wcy+Math.sin(a)*(wr+4)]]);}
  pad.push(poly(EP(wx,wcy,wr*0.82,wr*0.82)));behind(s,pad,o);LY(s,sol,EP(wx,wcy,wr*0.22,wr*0.22),0);sol.push(EP(wx,wcy,wr+4,wr+4));
  var x0=mx-mw/2,x1=mx+mw/2,top=gy-mh;
  var ws=[];[[x0+10,top+14],[x0+34,top+14],[x1-30,top+14],[x0+10,top+36],[x1-30,top+36]].forEach(function(q){ws.push(RP(q[0],q[1],q[0]+14,q[1]+14));});
  ws.forEach(function(Q){LY(s,sol,Q,1.3,0);});var door=archP(mx+4,gy,7,14);LY(s,sol,door,1.6,90);
  var body=RP(x0,top,x1,gy);clipIn(s,[rows(x0,x1,top+4,gy,6)],body,ws.concat([door]));LY(s,sol,body,0);
  var roof=[[x0-6,top],[mx,top-RR(R,30,36)],[x1+6,top]];var hoist=[[mx-8,top-18],[mx-8,top-36],[mx+8,top-36],[mx+8,top-18]];LY(s,sol,hoist,0);LY(s,sol,[[mx-12,top-36],[mx,top-44],[mx+12,top-36]],1.4,0);
  LY(s,sol,roof,0);clipIn(s,[zz(x0-6,x1+6,top-40,top,2.4)],roof);
  var dam=[[4,gy],[x0,gy],[x0,gy+8],[4,gy+8]];LY(s,sol,dam,0);s.push(brickS(4,gy,x0,gy+8,10,4));
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1));
  bg.push([[4,gy-6],[x0,gy-6]]);var reeds=[];for(var x=8;x<x0-8;x+=RR(R,10,16))reeds.push(rush(x,gy-6,RR(R,12,20),RR(R,-3,3)));A(bg,reeds);
  hills(bg,R,gy-24,26,3.4,[],RR(R,20,40));return fin(s,R,bg,sol,gy-24);});

S('Transporter bridge',['Gondola Across','Hung From the Rail','Ferry in the Air','Cars Without a Deck','High Girder, Low Car'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,30,36),gh=RR(R,14,16),wy=RR(R,150,156),xL=RR(R,40,52),xR=300-RR(R,40,52),gx=xL+(xR-xL)*RR(R,0.35,0.65);
  var gon=RP(gx-24,wy-30,gx+24,wy-14);var cars=[];[gx-14,gx+8].forEach(function(x){cars.push(blob([[x-8,wy-14],[x-7,wy-20],[x+6,wy-20],[x+8,wy-14]],3));});cars.forEach(function(P){LY(s,sol,P,0);});
  LY(s,sol,RP(gx-24,wy-36,gx+24,wy-30),1.2,0);clipIn(s,[zz(gx-24,gx+24,wy-30,wy-14,4)],gon,cars);LY(s,sol,gon,0);
  var trolley=RP(gx-16,ty+gh,gx+16,ty+gh+6);LY(s,sol,trolley,1.2,90);var cab=[];for(var k=-3;k<=3;k++){cab.push([gx+k*6,ty+gh+6],[gx+k*7,wy-36]);}LS(s,sol,cab);
  var gird=RP(xL-18,ty,xR+18,ty+gh);var tr=[],d=1;for(var x=xL-18;x<=xR+18;x+=8){tr.push([x,d>0?ty:ty+gh]);d=-d;}clipIn(s,[tr,[[xL-18,ty+gh/2],[xR+18,ty+gh/2]]],gird);LY(s,sol,gird,0);
  [xL,xR].forEach(function(x){var tw=[[x-12,wy+2],[x-4,ty],[x+4,ty],[x+12,wy+2]];var lt=[],dd=1;for(var y=ty+8;y<wy;y+=10){var ww=4+8*(y-ty)/(wy-ty);lt.push([x-ww*dd,y],[x+ww*dd,y+10]);dd=-dd;}clipIn(s,[lt],tw);LY(s,sol,tw,0);
    var stays=[[x,ty],[x+(x<150?-36:36),ty-18]];LS(s,sol,stays);LS(s,sol,[[x+(x<150?-36:36),ty-18],[x+(x<150?-40:40),wy]]);});
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1));
  var town=[];var hx=4;while(hx<296){var hw=RR(R,14,22),hh=RR(R,10,26);town.push([hx,wy-1],[hx,wy-hh],[hx+hw,wy-hh],[hx+hw,wy-1]);hx+=hw;}bg.push(town);hills(bg,R,wy-22,30,3.6,[],RR(R,25,40));
  return fin(s,R,bg,sol,wy-8);});

S('Swing bridge',['Open for the Barge','Turned on Its Pivot','Traffic Waits','Ninety Degrees','Keeper in the Hut'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,138,144),px=150+f*RR(R,-20,10),dy=wy-RR(R,22,26),L=RR(R,90,100),ang=RR(R,0.32,0.42);
  // bridge deck turned partly open, seen as a foreshortened truss
  var a0=[px-L*0.4,dy+L*0.4*ang*0.6],a1=[px+L*0.9,dy-L*0.9*ang*0.6];
  var deck=[[a0[0],a0[1]],[a1[0],a1[1]],[a1[0],a1[1]+6],[a0[0],a0[1]+6]];
  var trT=[[a0[0],a0[1]-18],[a1[0],a1[1]-8]];var tr=[],d=1;for(var t=0;t<=1.001;t+=0.08){var b=lerp(a0,a1,t),tp=lerp(trT[0],trT[1],t);tr.push(d>0?b:tp,d>0?tp:b);d=-d;}
  var cab=[[a1[0]+f*0-10,a1[1]-30],[a1[0]+6,a1[1]-30],[a1[0]+6,a1[1]],[a1[0]-10,a1[1]]];
  LY(s,sol,deck,1.2,0);LS(s,sol,tr);LS(s,sol,trT);
  var pier=RP(px-18,dy+6,px+18,wy+4);LY(s,sol,[[px-6,dy+6],[px+6,dy+6],[px+6,dy-30],[px-6,dy-30]],0);LY(s,sol,[[px-12,dy-30],[px,dy-38],[px+12,dy-30]],0);
  LY(s,sol,pier,0);s.push(brickS(px-18,dy+8,px+18,wy+4,9,4));
  var bx=150-f*RR(R,56,80),boat=[[bx-34,wy+8],[bx-40,wy-2],[bx+40,wy-2],[bx+34,wy+8]];var cabin=RP(bx-10,wy-16,bx+20,wy-2);LY(s,sol,cabin,0);s.push(RP(bx-4,wy-12,bx+4,wy-6),RP(bx+8,wy-12,bx+16,wy-6));LY(s,sol,RP(bx-30,wy-8,bx-14,wy-2),1.4,0);LY(s,sol,boat,1.6,0);
  var bank=[[4,dy+6],[60,dy+6],[60,wy],[4,wy]];var bank2=[[240,dy+6],[296,dy+6],[296,wy],[240,wy]];if(f<0){bank=bank2;bank2=[[4,dy+6],[60,dy+6],[60,wy],[4,wy]];}
  LY(s,sol,bank,0);clipIn(s,[brickS(4,dy+6,296,wy,12,5)],bank);LY(s,sol,bank2,0);clipIn(s,[brickS(4,dy+6,296,wy,12,5)],bank2);
  var hut=f>0?[248,dy+6]:[52,dy+6];LY(s,sol,RP(hut[0]-10,hut[1]-20,hut[0]+10,hut[1]),1.4,90);LY(s,sol,[[hut[0]-13,hut[1]-20],[hut[0],hut[1]-30],[hut[0]+13,hut[1]-20]],0);
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1));treeLine(bg,R,dy-4);
  return fin(s,R,bg,sol,dy-4);});
function treeLine(bg,R,y){var p=[[4,y]],x=4;while(x<292){var w=RR(R,14,26),h=RR(R,10,22);A(p,arc(x+w/2,y,w/2,h,PI,TAU).slice(1));x+=w;}p.push([296,y]);bg.push(p);return bg;}

S('Cold frame with seedlings',['Hardening Off','Lid Propped an Inch','March Under Glass','Brassicas Waiting','Frost Guard'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,0),gy=RR(R,150,156),w=RR(R,84,92),bh=RR(R,26,30),bk=RR(R,16,20);
  var x0=cx-w,x1=cx+w,lidA=RR(R,0.16,0.26);
  var seed=[];for(var x=x0+8;x<x1-6;x+=RR(R,9,12)){var sy=gy-bh+RR(R,6,8);seed.push([[x,sy+8],[x,sy]],lens([x,sy],[x-6,sy-5],2.2),lens([x,sy],[x+6,sy-6],2.2));}
  var front=RP(x0,gy-bh,x1,gy);
  var lidB=[x0,gy-bh-bk],lid=[[x0,gy-bh-bk],[x1,gy-bh-bk],[x1+0,gy-bh-bk-Math.sin(lidA)*90],[x0,gy-bh-bk-Math.sin(lidA)*90]];
  var lidP=[[x0,gy-bh-bk],[x1,gy-bh-bk],[x1,gy-bh-bk-34-lidA*80],[x0,gy-bh-bk-34-lidA*80]];
  var pane=[];for(var k=1;k<4;k++){var xx=x0+k*(x1-x0)/4;pane.push([[xx,lidP[0][1]],[xx,lidP[2][1]]]);}
  LY(s,sol,RP(x1-14,lidP[0][1],x1-10,gy-bh),1,90);
  var glare=[[[x0+10,lidP[0][1]-6],[x0+26,lidP[2][1]+6]],[[x0+18,lidP[0][1]-6],[x0+34,lidP[2][1]+6]]];
  clipIn(s,glare.concat(pane),lidP);LY(s,sol,lidP,0);
  var side=[[x0,gy],[x0,gy-bh],[x0,gy-bh-bk],[x1,gy-bh-bk]];
  behind(s,seed,sol);var back=RP(x0,gy-bh-bk,x1,gy-bh);clipIn(s,[rows(x0,x1,gy-bh-bk+3,gy-bh-2,3.4)],back,sol);
  LY(s,sol,front,0);clipIn(s,[rows(x0,x1,gy-bh+4,gy,6.5)],front);LS(s,sol,[[x0,gy-bh],[x0,gy-bh-bk]]);LS(s,sol,[[x1,gy-bh],[x1,gy-bh-bk]]);
  var pots=[];var tx=x1+f*0+26;if(f<0)tx=x0-26;for(var j=0;j<3;j++){var px=tx+(f>0?j*16:-j*16)-(f>0?0:0),P=[[px-7,gy],[px-9,gy-16],[px+9,gy-16],[px+7,gy]];LY(s,sol,P,1.4,90);}
  var bg=[];var bed=[];var tr=[[4,gy],[296,gy]];bg.push(tr);furrows(bg,R,gy,18,cx);var fence=[];for(var x2=4;x2<296;x2+=7)fence.push([x2,gy-40],[x2,gy-62],[x2+3.5,gy-66],[x2+7,gy-62],[x2+7,gy-40]);bg.push(fence);bg.push([[4,gy-46],[296,gy-46]]);bg.push([[4,gy-58],[296,gy-58]]);
  return fin(s,R,bg,sol,gy-66);});

S('Garden roller on a lawn',['Stripes for Sunday','Cast Iron, Two Drums','Flattening the Molehills','Pushed by Grandfather','Rolled at Dusk'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-30,-10),gy=RR(R,156,162),r=RR(R,24,27),dw=RR(R,46,52);
  var c1=[cx,gy-r];var end=EP(cx-f*dw*0.5,c1[1],r*0.55,r);LS(s,sol,spiral(cx-f*dw*0.5,c1[1],2,r*0.5,3));LY(s,sol,EP(cx-f*dw*0.5,c1[1],r*0.12,r*0.2),0);LY(s,sol,end,0);
  var drum=[[cx-f*dw*0.5,c1[1]-r],[cx+f*dw*0.5,c1[1]-r],[cx+f*dw*0.5,c1[1]+r],[cx-f*dw*0.5,c1[1]+r]];clipIn(s,[rows(cx-dw,cx+dw,c1[1]+r*0.2,c1[1]+r,1.8),[[cx-dw,c1[1]-r*0.5],[cx+dw,c1[1]-r*0.5]]],drum);LY(s,sol,drum,0);
  LY(s,sol,EP(cx+f*dw*0.5,c1[1],r*0.55,r),0);
  var hp=[cx+f*RR(R,90,104),c1[1]-RR(R,66,74)];var h1=tube([[cx-f*dw*0.3,c1[1]],hp],function(){return 1.8;});var h2=tube([[cx+f*dw*0.3,c1[1]],[hp[0],hp[1]+2]],function(){return 1.8;});LY(s,sol,h1.P,0);LY(s,sol,h2.P,0);
  var grip=lens([hp[0]-f*0,hp[1]-12],[hp[0],hp[1]+14],3.2);LY(s,sol,grip,1,0);
  var bg=[];bg.push([[4,gy],[296,gy]]);var st=[],d=1,n=12;for(var i=0;i<=n;i++){var xb=4+i*292/n,xt=4+i*292/n*0.6+58;st.push(d>0?[xb,196]:[xt,gy],d>0?[xt,gy]:[xb,196]);d=-d;}bg.push(st);
  var stripes=[];for(var i2=0;i2<n;i2+=2){var Q=[[4+i2*292/n*0.6+58,gy],[4+(i2+1)*292/n*0.6+58,gy],[4+(i2+1)*292/n,196],[4+i2*292/n,196]];A(stripes,hatch(Q,3,80));}A(bg,stripes);
  var hed=[];var hx=4;var hy=gy-RR(R,34,40);hed.push([4,gy]);hed.push([4,hy]);while(hx<296){A(hed,arc(hx+6,hy,6,4,PI,TAU).slice(1));hx+=12;}hed.push([296,gy]);bg.push(hed);var hq=[[4,hy],[296,hy],[296,gy],[4,gy]];A(bg,hatch(hq,3,40));
  return fin(s,R,bg,sol,hy-4);});

S('Rain barrel under a downpipe',['Saving the Shower','Full to the Brim','Gutter to Barrel','Overflow by Noon','Soft Water'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,0),gy=RR(R,166,172),rx=RR(R,30,33),bh=RR(R,66,72),tp=gy-bh;
  var tap=[cx+f*rx*0.4,gy-16];LY(s,sol,RP(tap[0]-3,tap[1]-3,tap[0]+8*f+3,tap[1]+2),0);LY(s,sol,[[tap[0]+8*f-2,tap[1]+2],[tap[0]+8*f+2,tap[1]+2],[tap[0]+8*f+2,tap[1]+7],[tap[0]+8*f-2,tap[1]+7]],0);
  var can=[cx+f*(rx+26),gy];LY(s,sol,[[can[0]-12,gy],[can[0]-14,gy-24],[can[0]+12,gy-24],[can[0]+10,gy]],1.6,90);LS(s,sol,[[can[0]-f*14,gy-20],[can[0]-f*30,gy-34]]);LY(s,sol,arc(can[0],gy-26,9,10,PI,TAU),0);
  var pipe=[[cx-6,tp-6],[cx+6,tp-6],[cx+6,20],[cx-6,20]];var o=sol.slice();
  var hoops=[tp+10,tp+bh*0.45,gy-10];
  var bar=[[cx-rx,tp],[cx-rx-4,tp+bh*0.5],[cx-rx,gy]].concat(arc(cx,gy,rx,rx*0.3,PI,0).reverse().reverse().slice(0)).concat([[cx+rx,gy],[cx+rx+4,tp+bh*0.5],[cx+rx,tp]]);
  bar=[[cx-rx,tp],[cx-rx-4,tp+bh*0.5],[cx-rx,gy]].concat(arc(cx,gy,rx,rx*0.3,PI,0).reverse()).concat([[cx+rx+4,tp+bh*0.5],[cx+rx,tp]]);
  var st=[];for(var x=cx-rx+6;x<cx+rx;x+=7)st.push([[x,tp+2],[x,gy+4]]);hoops.forEach(function(y){st.push([[cx-rx-4,y],[cx+rx+4,y]],[[cx+rx+4,y+3],[cx-rx-4,y+3]]);});
  clipIn(s,st,bar);clipIn(s,[zz(cx+f*rx*0.5,cx+f*(rx+4),tp,gy+8,1.6)],bar);LY(s,sol,EP(cx,tp,rx,rx*0.28),0);LY(s,sol,bar,0);
  LY(s,sol,pipe,1.4,90);LY(s,sol,[[cx-6,24],[cx-6,12],[cx-40*f*0,8],[cx+6,8],[cx+6,24]],0);
  var bg=[];bg.push(brickS(4,10,296,gy,RR(R,16,20),RR(R,7,8)));bg.push([[4,8],[296,8]]);bg.push(RP(4,4,296,10));gnd(bg,R,gy,RR(R,4,5));
  var cx2=cx-f*RR(R,74,90);bg.push(RP(cx2-24,40,cx2+24,100));bg.push([[cx2,40],[cx2,100]]);bg.push([[cx2-24,70],[cx2+24,70]]);
  return behind(s,bg,sol);});

S('Hanging basket on a bracket',['Trailing Lobelia','Watered Twice Daily','Petunias by the Door','Pub Wall, July','Spilling Over'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-6,10),cy=RR(R,98,104),r=RR(R,36,40),wx=cx-f*RR(R,64,72);
  var fl=[];var nf=RI(R,9,12);for(var i=0;i<nf;i++){var a=PI+i/(nf-1)*PI,fx=cx+Math.cos(a)*r*RR(R,0.85,1.15),fy=cy-4+Math.sin(a)*r*0.6*RR(R,0.8,1.2);fl.push([fx,fy]);}
  var tr=[];for(var j=0;j<RI(R,6,8);j++){var x=cx-r+j*(2*r/7)+RR(R,-3,3),L=RR(R,26,44);var st=curve([[x,cy+6],[x+RR(R,-6,6),cy+L*0.5],[x+RR(R,-8,8),cy+L]],6);tr.push(st);}
  fl.forEach(function(p){var pts=[];for(var k=0;k<5;k++){var a=k*TAU/5;pts.push([p[0]+Math.cos(a)*5.5,p[1]+Math.sin(a)*5.5],[p[0]+Math.cos(a+0.63)*2.2,p[1]+Math.sin(a+0.63)*2.2]);}LY(s,sol,pts,0);LY(s,sol,EP(p[0],p[1],1.4,1.4),0);});
  tr.forEach(function(st){for(var k=4;k<st.length;k+=6){var q=st[k];LY(s,sol,EP(q[0]+2,q[1],2.4,2.4),0);}LS(s,sol,st);});
  var lv=[];for(var k2=0;k2<14;k2++){var a2=PI+R()*PI,lx=cx+Math.cos(a2)*r*0.8,ly=cy+Math.sin(a2)*r*0.35;LY(s,sol,lens([lx,ly],[lx+RR(R,-8,8),ly-RR(R,4,8)],2.6),0);}
  var bk=arc(cx,cy,r,r*0.75,0,PI);var bkP=[[cx-r,cy]].concat(bk.reverse()).concat([[cx+r,cy]]);bkP=arc(cx,cy,r,r*0.75,0,PI);
  lattice(s,bkP,6);LY(s,sol,bkP,0);LY(s,sol,EP(cx,cy,r,r*0.18),0);
  var hook=[cx,cy-r*0.9-RR(R,10,16)];LS(s,sol,[[cx-r,cy],hook,[cx+r,cy]]);LS(s,sol,[[cx,cy],hook]);
  var arm=[[wx,hook[1]-6],[hook[0]+f*4,hook[1]-6]];LY(s,sol,tube(arm,function(){return 1.8;}).P,0);LS(s,sol,spiral(wx+f*14,hook[1]+6,1,9,2));LS(s,sol,[[wx,hook[1]+24],[wx+f*22,hook[1]-6]]);
  LY(s,sol,RP(wx-f*0-4,hook[1]-12,wx+4,hook[1]+28),0);
  var bg=[];bg.push(brickS(4,4,296,196,RR(R,16,20),RR(R,7,8)));var wn=150-f*RR(R,0,0);return behind(s,bg,sol);});

S('Ivy round a window',['Green Frame','Sash Half Open','Climbing Since 1920','Leaves at the Lintel','Mullion and Tendril'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),cy=RR(R,92,98),ww=RR(R,46,50),wh=RR(R,60,66);
  var x0=cx-ww,x1=cx+ww,y0=cy-wh,y1=cy+wh;
  var leaves=[];function ivy(p,sz,a){var P=[];var pts=[[0,-1],[0.35,-0.45],[0.95,-0.35],[0.55,0.1],[0.7,0.75],[0,0.45],[-0.7,0.75],[-0.55,0.1],[-0.95,-0.35],[-0.35,-0.45]];pts.forEach(function(q){P.push([p[0]+q[0]*sz,p[1]+q[1]*sz]);});return rot(P,p[0],p[1],a);}
  var vines=[];var st=[[x0-RR(R,6,12),196],[x0-4,y1],[x0+RR(R,4,14),cy],[x0-6,y0+10],[cx-ww*0.3,y0-6],[cx+ww*0.4,y0-10],[x1+6,y0+14],[x1-2,cy-RR(R,0,20)]];var v=curve(st,8);vines.push(v);
  var v2=curve([[x1+RR(R,8,16),196],[x1+6,y1-10],[x1-8,cy+20]],8);vines.push(v2);
  vines.forEach(function(vv){for(var i=3;i<vv.length;i+=RI(R,4,6)){var q=vv[i],sz=RR(R,5,8);var L=ivy([q[0]+RR(R,-4,4),q[1]+RR(R,-4,4)],sz,RR(R,-0.6,0.6));LY(s,sol,L,0);LS(s,sol,[q,[ (L[0][0]+L[5][0])/2,(L[0][1]+L[5][1])/2]]);}});
  vines.forEach(function(vv){LS(s,sol,vv);});
  var sill=RP(x0-10,y1,x1+10,y1+8);LY(s,sol,sill,1.4,0);var lint=RP(x0-8,y0-12,x1+8,y0);LY(s,sol,lint,0);clipIn(s,[zz(x0-8,x1+8,y0-12,y0,8)],lint);
  var gl=[];var my=cy+RR(R,-10,6);gl.push([[cx,y0],[cx,y1]]);[0.33,0.66].forEach(function(t){gl.push([[x0,y0+(my-y0)*t],[x1,y0+(my-y0)*t]],[[x0,my+(y1-my)*t],[x1,my+(y1-my)*t]]);});gl.push([[x0,my],[x1,my]],[[x0,my+3],[x1,my+3]]);
  var dark=RP(x0+3,y0+3,cx-3,my-3);var cur=[];for(var x=x0+6;x<x1-4;x+=5)cur.push([[x,y0+3],[x+RR(R,-2,2),my-4]]);
  clipIn(s,gl,RP(x0,y0,x1,y1));clipIn(s,[zz(x0+2,x1-2,y0+2,my-2,3.2)],RP(x0,y0,x1,my));LY(s,sol,RP(x0-4,y0-4,x1+4,y1+4),0);LY(s,sol,RP(x0,y0,x1,y1),0);
  var bg=[];var wall=[];for(var y=6;y<196;y+=RR(R,10,12)){bg.push([[4,y],[296,y]]);}var stn=[];for(var y2=6;y2<194;y2+=11){var x2=4+R()*30;while(x2<296){stn.push([[x2,y2],[x2,y2+11]]);x2+=RR(R,26,40);}}A(bg,stn);
  return behind(s,bg,sol);});

S('Clematis on a fence',['Purple Stars on Pickets','Six Petals Each','Over the Garden Gate','June Climber','Picket and Bloom'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,168,174),ft=RR(R,78,86);
  var fls=[];var nf=RI(R,5,6);for(var i=0;i<nf;i++){fls.push([RR(R,30,270),RR(R,ft-14,ft+60),RR(R,13,18),R()*TAU]);}fls.sort(function(a,b){return a[1]-b[1];});
  fls.forEach(function(q){var cx=q[0],cy=q[1],r=q[2],a0=q[3];var P=[];for(var k=0;k<6;k++){var a=a0+k*TAU/6;A(P,quad([cx+Math.cos(a-0.52)*3,cy+Math.sin(a-0.52)*3],[cx+Math.cos(a-0.4)*r*0.85,cy+Math.sin(a-0.4)*r*0.85],[cx+Math.cos(a)*r,cy+Math.sin(a)*r],6));A(P,quad([cx+Math.cos(a)*r,cy+Math.sin(a)*r],[cx+Math.cos(a+0.4)*r*0.85,cy+Math.sin(a+0.4)*r*0.85],[cx+Math.cos(a+0.52)*3,cy+Math.sin(a+0.52)*3],6).slice(1));}
    var st=[];for(var k2=0;k2<6;k2++){var a2=a0+k2*TAU/6;st.push([cx,cy],[cx+Math.cos(a2)*r*0.8,cy+Math.sin(a2)*r*0.8]);}s.push(st);LY(s,sol,EP(cx,cy,2.4,2.4),0);LY(s,sol,P,0);});
  var vine=[];var vx=RR(R,20,40),pts=[[vx,gy]];var x=vx;while(x<280){x+=RR(R,30,46);pts.push([x,RR(R,ft-10,ft+70)]);}var V=curve(pts,8);
  for(var j=4;j<V.length;j+=9){var q2=V[j],an=R()*TAU;LY(s,sol,lens(q2,[q2[0]+Math.cos(an)*10,q2[1]+Math.sin(an)*10],3),0);}
  LS(s,sol,V);fls.forEach(function(q){var near=V.reduce(function(b,p){return Math.hypot(p[0]-q[0],p[1]-q[1])<Math.hypot(b[0]-q[0],b[1]-q[1])?p:b;},V[0]);LS(s,sol,[near,[q[0],q[1]]]);});
  var pk=[];for(var px=8;px<296;px+=RR(R,17,19)){var P=[[px-6,gy],[px-6,ft],[px,ft-8],[px+6,ft],[px+6,gy]];pk.push(P);}
  pk.forEach(function(P){LY(s,sol,P,0);});
  LY(s,sol,RP(4,ft+12,296,ft+18),1.2,0);LY(s,sol,RP(4,gy-28,296,gy-22),1.2,0);
  return outdoorG(s,R,sol,gy);});

S('Ice house in a wood',['Winter Kept for Summer','Brick Dome in the Trees','Packed in Straw','Cold Under the Hill','Estate Larder'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,14),gy=RR(R,150,156),r=RR(R,44,50);
  var door=archP(cx,gy,10,14);var o=sol.slice();behind(s,[rows(cx-10,cx+10,gy-26,gy,3)],o);LY(s,sol,door,0);
  var pass=[[cx-20,gy],[cx-20,gy-20],[cx-14,gy-34],[cx+14,gy-34],[cx+20,gy-20],[cx+20,gy]];clipIn(s,[brickS(cx-20,gy-34,cx+20,gy,8,4)],pass,[door]);LY(s,sol,pass,0);
  var dome=arc(cx,gy,r,r*0.9,PI,TAU);var dP=[[cx-r,gy]].concat(dome).concat([[cx+r,gy]]);
  var cr=[];for(var k=1;k<6;k++){var yy=gy-r*0.9*k/6,hw=r*Math.sqrt(1-Math.pow(k/6,2));cr.push([[cx-hw,yy],[cx+hw,yy]]);var nb=Math.max(2,Math.round(hw/7));for(var b=0;b<nb;b++){var xx=cx-hw+(b+0.5+(k%2)*0.5)*2*hw/nb;cr.push([[xx,yy],[xx,yy+r*0.9/6]]);}}
  clipIn(s,cr,dP);clipIn(s,[zz(cx+f*r*0.45,cx+f*r,gy-r,gy,2)],dP);LY(s,sol,dP,0);LY(s,sol,EP(cx,gy-r*0.9,6,2.5),0);
  var mound=[[4,gy]].concat(curve([[4,gy-10],[cx-r-30,gy-18],[cx,gy-r*0.7],[cx+r+30,gy-18],[296,gy-8]],8)).concat([[296,gy]]);
  var tr=[];var xs=[RR(R,14,30),RR(R,48,64),300-RR(R,14,30),300-RR(R,48,64)];xs.forEach(function(x){var w=RR(R,6,9);var P=[[x-w,gy+4],[x-w*0.7,8],[x+w*0.7,8],[x+w,gy+4]];LY(s,sol,P,0);clipIn(s,[zz(x+w*0.2,x+w,8,gy+4,1.6)],P);var bark=[];for(var y=20;y<gy;y+=RR(R,14,22))bark.push([[x-w*0.6,y],[x-w*0.2,y+4]]);s.push.apply(s,clipIn([],bark,P));});
  var bg=[];gnd(bg,R,gy,RR(R,4,5));bg.push(mound);var d=1;
  var can=[];for(var y3=10;y3<64;y3+=6){var w2=wave(4,296,y3,2,RR(R,12,20),R()*6);if(d<0)w2.reverse();A(can,w2);d=-d;}bg.push(can);
  var ferns=[];for(var x2=8;x2<292;x2+=RR(R,26,40)){if(Math.abs(x2-cx)<r+20)continue;ferns.push(fern([x2,gy],[x2+RR(R,-4,4),gy-12],[x2+RR(R,-14,14),gy-22],14));}A(bg,ferns.filter(function(p){return p&&p.length;}));
  return fin(s,R,bg,sol,64);});

// ---- batch 35 chunk B: household things, toys, desk ----
// a cube resting on y with front face x..x+z, pips on the visible faces
function die35(s,sol,x,y,z,f,R){var d=z*0.45,top=[[x,y-z],[x+z,y-z],[x+z+f*d,y-z-d*0.6],[x+f*d,y-z-d*0.6]];if(f<0)top=[[x,y-z],[x+z,y-z],[x+z+f*d,y-z-d*0.6],[x+f*d,y-z-d*0.6]];
  var fr=RP(x,y-z,x+z,y),sd=f>0?[[x+z,y],[x+z,y-z],[x+z+d,y-z-d*0.6],[x+z+d,y-d*0.6]]:[[x,y],[x,y-z],[x-d,y-z-d*0.6],[x-d,y-d*0.6]];
  var n=RI(R,1,6),pp={1:[[0.5,0.5]],2:[[0.25,0.25],[0.75,0.75]],3:[[0.25,0.25],[0.5,0.5],[0.75,0.75]],4:[[0.25,0.25],[0.75,0.25],[0.25,0.75],[0.75,0.75]],5:[[0.25,0.25],[0.75,0.25],[0.5,0.5],[0.25,0.75],[0.75,0.75]],6:[[0.25,0.22],[0.75,0.22],[0.25,0.5],[0.75,0.5],[0.25,0.78],[0.75,0.78]]}[n];
  pp.forEach(function(q){LY(s,sol,EP(x+q[0]*z,y-z+q[1]*z,z*0.08,z*0.08),0);});var m=RI(R,1,3);for(var i=0;i<m;i++){var t=(i+1)/(m+1);var c=lerp(lerp(top[0],top[2],t),lerp(top[1],top[3],t),0.5);LY(s,sol,EP(c[0],c[1],z*0.08,z*0.05),0);}
  LY(s,sol,fr,0);LY(s,sol,top,0);LY(s,sol,sd,1.2,90);return fr;}

S('Boiled eggs in egg cups',['Soft, Four Minutes','Soldiers at the Ready','Top Sliced Off','Sunday Breakfast','Runny in the Middle'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,148,154),c1=150-f*RR(R,30,40),c2=150+f*RR(R,24,34);
  var pl=[150+f*RR(R,40,60),ty-2];var soldiers=[];for(var i=0;i<4;i++){var x=pl[0]-30+i*14+RR(R,-2,2),y=pl[1]-8-(i%2)*3;soldiers.push(rot(RP(x,y-4,x+30,y+4),x+15,y,RR(R,-0.25,0.25)));}
  soldiers.forEach(function(P){LY(s,sol,P,0);clipIn(s,[zz(P[0][0],P[0][0]+32,P[0][1]-6,P[2][1]+6,3.2)],P);});LY(s,sol,EP(pl[0],pl[1],44,8),0);
  [c1,c2].forEach(function(cx,j){var cup=vaseP(cx,ty,[[0,16],[4,16],[6,6],[16,5],[22,10],[34,16],[36,16.5]]);var ey=ty-36;
    if(j===0){var top=EP(cx,ey-12,12,3.5);var yolk=EP(cx,ey-12,6,2);clipIn(s,[zz(cx-6,cx+6,ey-15,ey-9,1.4)],yolk);LY(s,sol,yolk,0);var sp=[[cx+f*3,ey-13],[cx+f*14,ey-34]];LY(s,sol,tube(sp,function(u){return u<0.25?2.6:1;}).P,0);LY(s,sol,top,0);var zg=[];for(var q=0;q<=12;q++)zg.push([cx-12+q*2,ey-12+(q%2?3:1)]);s.push(zg);
      var egg=[[cx-14,ey-2]].concat(arc(cx,ey,14,10,PI,0).slice(0)).concat([[cx+14,ey-2]]);egg=arc(cx,ey-2,14,6,PI,0).concat([[cx+14,ey+4],[cx-14,ey+4]]);egg=[[cx-12,ey-12],[cx-14,ey-4],[cx-13,ey+4],[cx+13,ey+4],[cx+14,ey-4],[cx+12,ey-12]];var cap=[[cx+f*30,ty-4]].concat(arc(cx+f*30,ty-4,11,9,PI,TAU).slice(1));LY(s,sol,cap,0);clipIn(s,[zz(cx+f*30-11,cx+f*30+11,ty-14,ty-4,2.4)],cap);LY(s,sol,egg,0);}
    else{var egg2=arc(cx,ey,13,22,PI,TAU).concat([[cx+13,ey+4],[cx-13,ey+4]]);var o=sol.slice();behind(s,[[[cx-6,ey-8],[cx-4,ey-14]]],o);LY(s,sol,egg2,0);clipIn(s,[zz(cx+f*5,cx+f*14,ey-24,ey+4,1.8)],egg2);
      var hat=[[cx-15,ey-6]].concat(arc(cx,ey-6,15,24,PI,TAU).slice(1)).concat([[cx+15,ey-6],[cx+16,ey-2],[cx-16,ey-2]]);if(R()<0.5){LY(s,sol,hat,0);clipIn(s,[rows(cx-16,cx+16,ey-30,ey-2,4)],hat);}}
    var o2=sol.slice();clipIn(s,[[[cx-20,ty-28],[cx+20,ty-28]],[[cx-20,ty-25],[cx+20,ty-25]],zz(cx+f*6,cx+f*17,ty-36,ty,1.8)],cup,o2);LY(s,sol,cup,0);});
  var salt=[150,ty];LY(s,sol,vaseP(salt[0],ty,[[0,6],[16,6],[20,4],[24,4],[26,2]]),1.6,90);
  return onTable(s,R,ty,sol);});

S('Jelly on a plate',['Set Overnight','The Wobble Test','Fluted and Turned Out','Party Pudding','Raspberry Tower'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,0),ty=RR(R,150,156),h=RR(R,70,78);
  var prof=[[0,38],[h*0.3,34],[h*0.34,28],[h*0.62,26],[h*0.66,20],[h*0.9,16],[h,10]];var J=vaseP(cx,ty-6,prof);
  var fl=[];for(var x=cx-40;x<=cx+40;x+=7){fl.push([[x,ty-6],[x+(x-cx)*0.0,ty-6-h]]);}
  var hl=[[[cx-f*18,ty-14],[cx-f*14,ty-6-h*0.28]],[[cx-f*12,ty-6-h*0.4],[cx-f*10,ty-6-h*0.6]]];
  clipIn(s,fl.concat([[[cx-40,ty-6-h*0.32],[cx+40,ty-6-h*0.32]],[[cx-40,ty-6-h*0.64],[cx+40,ty-6-h*0.64]]]),J);clipIn(s,[zz(cx+f*20,cx+f*40,ty-6-h,ty-6,1.7)],J);LY(s,sol,J,0);
  var rb=[];for(var i=0;i<3;i++){var bx=cx+RR(R,-6,6),by2=ty-6-h-5+i*0;}LY(s,sol,EP(cx,ty-10-h,6,5),0);LY(s,sol,EP(cx+f*1,ty-15-h,1.4,1.4),0);
  var sp=[cx+f*70,ty+2];LY(s,sol,tube([[sp[0]-f*24,sp[1]-4],[sp[0]+f*22,sp[1]+4]],function(u){return u>0.75?5:1.4;}).P,0);
  var pl=EP(cx,ty-4,62,10);LY(s,sol,EP(cx,ty-5,48,7),0);LY(s,sol,pl,0);LY(s,sol,[[cx-22,ty+3],[cx-18,ty+8],[cx+18,ty+8],[cx+22,ty+3]],1.4,0);
  var bw=[150-f*RR(R,90,100),ty];var bwl=[[bw[0]-22,ty-24],[bw[0]+22,ty-24],[bw[0]+16,ty],[bw[0]-16,ty]];var o=sol.slice();behind(s,[spiral(bw[0],ty-26,1,18,3).map(function(p){return [p[0],ty-26+(p[1]-ty+26)*0.25];})],o);LY(s,sol,bwl,0);clipIn(s,[zz(bw[0]-22,bw[0]+22,ty-24,ty,3)],bwl);
  return onTable(s,R,ty+8,sol);});

S('Tea caddy and spoon',['A Spoonful for the Pot','Lead-Lined Tin','Darjeeling Kept Dry','Shell-Bowl Spoon','Leaves Not Bags'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150-f*RR(R,24,34),ty=RR(R,152,158),w=RR(R,34,38),h=RR(R,62,68),d=RR(R,16,20);
  var x0=cx-w,x1=cx+w,yt=ty-h;
  var spx=cx+f*(w+RR(R,40,50));var bowl=blob([[spx-12,ty-4],[spx-6,ty-12],[spx+6,ty-12],[spx+12,ty-4],[spx,ty+1]],4);var o0=sol.slice();behind(s,[zz(spx-10,spx+10,ty-12,ty,2.2)],o0);LY(s,sol,bowl,0);var hd=tube([[spx+f*10,ty-8],[spx+f*40,ty-14],[spx+f*52,ty-12]],function(u){return 1.6+u*1;});LY(s,sol,hd.P,0);
  var leaves=[];for(var i=0;i<9;i++){var lx=spx+RR(R,-26,6)*f,ly=ty+RR(R,-1,2);leaves.push(lens([lx,ly],[lx+RR(R,2,5),ly-RR(R,1,2)],1));}behind(s,leaves,sol);
  var panel=RP(x0+8,yt+18,x1-8,ty-8);var o=sol.slice();lattice(s,panel,7);var med=EP(cx,(yt+ty+10)/2,12,14);s.push(spiral(cx,(yt+ty+10)/2,1,9,2.6));
  var front=RP(x0,yt,x1,ty);LY(s,sol,med,0);LY(s,sol,panel,0);LY(s,sol,front,0);
  var side=[[x1,ty],[x1,yt],[x1+d,yt-d*0.6],[x1+d,ty-d*0.6]];if(f<0)side=[[x0,ty],[x0,yt],[x0-d,yt-d*0.6],[x0-d,ty-d*0.6]];LY(s,sol,side,1.5,90);
  var lid=[[x0,yt],[x1,yt],[x1+(f>0?d:0),yt-d*0.6],[x0+(f>0?d:-d),yt-d*0.6]];if(f<0)lid=[[x0,yt],[x1,yt],[x1-d,yt-d*0.6],[x0-d,yt-d*0.6]];LY(s,sol,lid,0);
  var kn=lerp(lid[0],lid[2],0.5);LY(s,sol,EP(kn[0],kn[1]-4,6,3),0);LY(s,sol,RP(kn[0]-3,kn[1]-4,kn[0]+3,kn[1]),0);
  var cup=[cx+f*(w+90),ty];if(cup[0]>240||cup[0]<60)cup[0]=150+f*96;var cu=[[cup[0]-20,ty-26],[cup[0]+20,ty-26],[cup[0]+14,ty-4],[cup[0]-14,ty-4]];LY(s,sol,EP(cup[0],ty-26,20,4),0);LY(s,sol,cu,0);LY(s,sol,arc(cup[0]+f*20,ty-17,7,7,-PI/2,PI/2).map(function(p){return [f>0?p[0]:2*(cup[0]-f*20)-p[0]+0,p[1]];}),0);LY(s,sol,EP(cup[0],ty-2,30,4),0);
  return onTable(s,R,ty,sol);});

S('Folding fan',['Painted Silk, Open','Twenty Ribs of Bamboo','Breeze on Demand','Cranes Over Water','The Opera Fan'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-6,6),cy=RR(R,166,172),r=RR(R,118,126),ri=r*0.38,a0=PI+RR(R,0.12,0.2),a1=TAU-RR(R,0.12,0.2),n=RI(R,14,18);
  var tas=[[cx,cy+4],[cx+f*6,cy+16]];LY(s,sol,lens(tas[1],[tas[1][0]+f*3,tas[1][1]+16],3.5),0);LS(s,sol,tas);LY(s,sol,EP(cx,cy,4,4),0);
  var g1=[[cx,cy],[cx+Math.cos(a0)*(r+2),cy+Math.sin(a0)*(r+2)]],g2=[[cx,cy],[cx+Math.cos(a1)*(r+2),cy+Math.sin(a1)*(r+2)]];[g1,g2].forEach(function(g){LY(s,sol,tube(g,function(u){return 2.4-u*0.8;}).P,0);});
  var leaf=arc(cx,cy,r,r,a0,a1).concat(arc(cx,cy,ri,ri,a1,a0));
  var pl=[],d=1;for(var i=0;i<=n;i++){var a=a0+(a1-a0)*i/n;var p0=[cx+Math.cos(a)*ri,cy+Math.sin(a)*ri],p1=[cx+Math.cos(a)*r,cy+Math.sin(a)*r];if(d>0)pl.push(p0,p1);else pl.push(p1,p0);d=-d;}
  var pic=[];var mx=cx-f*r*0.35,my=cy-r*0.72;pic.push(curve([[cx-r,cy-r*0.4],[cx-r*0.4,cy-r*0.55],[cx,cy-r*0.5],[cx+r*0.5,cy-r*0.62],[cx+r,cy-r*0.5]],8));
  var hill=[[cx-r,cy-r*0.45]].concat(curve([[cx-r,cy-r*0.45],[cx-r*0.6,cy-r*0.75],[cx-r*0.3,cy-r*0.6],[cx,cy-r*0.82],[cx+r*0.4,cy-r*0.66],[cx+r,cy-r*0.7]],8));pic.push(hill);
  var hq=hill.concat([[cx+r,cy-r*0.5],[cx-r,cy-r*0.4]]);A(pic,hatch(hq,2.6,f*40));
  var br=curve([[cx+f*r*0.75,cy-r*0.85],[cx+f*r*0.5,cy-r*0.72],[cx+f*r*0.25,cy-r*0.8]],6);pic.push(br);for(var k=1;k<br.length;k+=3){pic.push(scallop(br[k][0],br[k][1]-3,3,3,5,0.3));}
  var rw=[];for(var y=cy-r*0.4;y<cy-ri;y+=6)rw.push(wave(cx-r,cx+r,y,1,16,y));A(pic,rw);
  clipIn(s,[pl].concat(pic),leaf);LY(s,sol,leaf,0);s.push(arc(cx,cy,r-4,r-4,a0,a1));
  var ribs=[];for(var j=0;j<=n;j+=2){var a2=a0+(a1-a0)*j/n;ribs.push([[cx,cy],[cx+Math.cos(a2)*ri,cy+Math.sin(a2)*ri]]);}behind(s,ribs,sol);
  var bg=[];tableS(bg,R,cy+6,'none');var cl=[];for(var y2=10;y2<cy;y2+=RR(R,7,8.5))cl.push([[4,y2],[296,y2]]);var dd=1,cs=[];cl.forEach(function(l){if(dd<0)l.reverse();A(cs,l);dd=-dd;});bg.push(cs);
  return behind(s,bg,sol);});

S('Chalkboard on an easel',['Today’s Lesson','Rubbed Out by Four','Sums and an Apple','Chalk Dust on the Tray','Back to School'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-12,12),fy=RR(R,180,184),bw=RR(R,66,72),bt=RR(R,24,30),bb=RR(R,124,130);
  var tray=RP(cx-bw-6,bb,cx+bw+6,bb+6);var ch=RP(cx-f*30,bb-3,cx-f*30+f*14,bb);LY(s,sol,ch,0);var er=RP(cx+f*20,bb-8,cx+f*44,bb);LY(s,sol,er,0);clipIn(s,[zz(cx+f*20,cx+f*44,bb-8,bb-4,2)],er);LY(s,sol,tray,1.2,0);
  var x0=cx-bw,x1=cx+bw;var inner=RP(x0+6,bt+6,x1-6,bb-6);
  var writ=[];var ax=cx-f*bw*0.45,ay=(bt+bb)/2+4;var ap=blob([[ax,ay-14],[ax+14,ay-12],[ax+16,ay+4],[ax+6,ay+16],[ax-6,ay+16],[ax-16,ay+4],[ax-14,ay-12]],4);writ.push(poly(ap));writ.push([[ax,ay-14],[ax+2,ay-22]],lens([ax+2,ay-20],[ax+12,ay-24],3));
  for(var l=0;l<3;l++){var y=bt+18+l*24,xs=cx-f*4,xe=f>0?x1-14:x0+14;var w=[];for(var t=0;t<=1;t+=0.02){var xx=xs+(xe-xs)*t;w.push([xx+Math.sin(t*40)*2.2,y+Math.cos(t*40)*3.2]);}writ.push(w);writ.push([[Math.min(xs,xe),y+7],[Math.max(xs,xe),y+7]].slice(0,0).length?[]:[[xs,y+7],[xs+(xe-xs)*0.25,y+7]]);}
  var smear=[];for(var k=0;k<3;k++){var sx=cx+f*RR(R,10,40),sy=bt+RR(R,10,80);smear.push(wave(sx,sx+30,sy,2,8,0));}
  clipIn(s,writ.concat(smear),inner);LY(s,sol,inner,0);var frame=RP(x0,bt,x1,bb);clipIn(s,[zz(x0,x1,bt,bb,2.2)],frame,[inner]);LY(s,sol,frame,0);
  var legs=[[[cx-bw*0.7,fy],[cx-bw*0.45,bt-14]],[[cx+bw*0.7,fy],[cx+bw*0.45,bt-14]],[[cx,fy-6],[cx,bt-16]]];legs.forEach(function(L,i){LY(s,sol,tube(L,function(){return 3;}).P,i===2?0:1.6,90);});
  LY(s,sol,RP(cx-bw*0.62,fy-36,cx+bw*0.62,fy-32),0);
  return room(s,R,fy,sol);});

S('Tin soldiers on parade',['Left, Right, Left','Painted Tin Band','Toy Box Regiment','Drum and Bugle','Lined Up on the Rug'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,160,166),n=5,gap=RR(R,44,48),x0=150-gap*2;
  for(var i=n-1;i>=0;i--){var x=x0+i*gap+RR(R,-2,2),b=fy-6,hh=RR(R,92,98),kind=i===1?'drum':i===3?'bugle':i===2?'flag':'plain';
    var base=EP(x,b,13,4);var lg=[[x-7,b-2],[x-7,b-hh*0.42],[x+7,b-hh*0.42],[x+7,b-2]];var bd=[[x-10,b-hh*0.42],[x-11,b-hh*0.78],[x+11,b-hh*0.78],[x+10,b-hh*0.42]];var hd=EP(x,b-hh*0.84,7,7.5);var hat=[[x-9,b-hh*0.88],[x-9,b-hh*1.08],[x-6,b-hh*1.13],[x+6,b-hh*1.13],[x+9,b-hh*1.08],[x+9,b-hh*0.88]];
    if(kind==='drum'){var dc=[x,b-hh*0.52];var dr=RP(dc[0]-13,dc[1]-9,dc[0]+13,dc[1]+9);var zzd=[],dd=1;for(var xx=dc[0]-13;xx<=dc[0]+13;xx+=5){zzd.push([xx,dd>0?dc[1]-9:dc[1]+9]);dd=-dd;}LS(s,sol,[[x+8,b-hh*0.7],[x+20,b-hh*0.66]]);LY(s,sol,EP(dc[0],dc[1]-9,13,3),0);s.push(zzd);LY(s,sol,dr,0);}
    if(kind==='bugle'){var bp=[x+f*12,b-hh*0.82];LY(s,sol,[[bp[0],bp[1]-3],[bp[0]+f*12,bp[1]-8],[bp[0]+f*12,bp[1]+8],[bp[0],bp[1]+3]],0);LY(s,sol,tube([[x+f*3,b-hh*0.82],bp],function(){return 1.6;}).P,0);}
    if(kind==='flag'){var px=x+f*13;LY(s,sol,[[px,b-hh*1.3],[px+f*30,b-hh*1.24],[px+f*28,b-hh*1.05],[px,b-hh*1.1]],0);clipIn(s,[zz(px,px+f*30,b-hh*1.3,b-hh*1.05,3)],[[px,b-hh*1.3],[px+f*30,b-hh*1.24],[px+f*28,b-hh*1.05],[px,b-hh*1.1]]);LY(s,sol,RP(px-1,b-hh*1.32,px+1,b-hh*0.4),0);}
    LY(s,sol,EP(x,b-hh*0.73,4,2),0);LY(s,sol,hd,0);LY(s,sol,hat,1.3,0);
    var belt=[[x-11,b-hh*0.76],[x+10,b-hh*0.46]];LS(s,sol,belt);LS(s,sol,[[x+11,b-hh*0.76],[x-10,b-hh*0.46]]);
    LY(s,sol,bd,0);clipIn(s,[zz(x-11,x+11,b-hh*0.78,b-hh*0.42,2.4)],bd);LY(s,sol,[[x-12,b-hh*0.78],[x-16,b-hh*0.5],[x-12,b-hh*0.48]],0);
    LY(s,sol,lg,0);s.push([[x,b-hh*0.42],[x,b-2]]);LY(s,sol,base,0);}
  var box=[150+f*112,fy];var bxP=RP(box[0]-30,fy-50,box[0]+30,fy);LY(s,sol,bxP,0);clipIn(s,[rows(box[0]-30,box[0]+30,fy-46,fy,5)],bxP);LY(s,sol,[[box[0]-30,fy-50],[box[0]-20,fy-90],[box[0]+40,fy-90],[box[0]+30,fy-50]],1.4,0);
  var rug=EP(150,fy+10,140,20);var rp=[];for(var r2=0.3;r2<1;r2+=0.2)rp.push(poly(EP(150,fy+10,140*r2,20*r2)));clipIn(s,rp,rug);LY(s,sol,rug,0);
  return room(s,R,fy+2,sol);});

S('Dice and a leather cup',['Roll for It','Snake Eyes Missed','Three on the Felt','Tumbled Out','Pub Table Game'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),cx=150-f*RR(R,40,54);
  var dx=150+f*RR(R,0,10);die35(s,sol,dx-14,ty+4,RR(R,22,26),f,R);die35(s,sol,dx+f*40,ty-2,RR(R,20,24),-f,R);die35(s,sol,dx+f*80,ty+6,RR(R,18,22),f,R);
  var cy=ty-30,cup=rot([[cx-22,cy-34],[cx+22,cy-34],[cx+26,cy+30],[cx-26,cy+30]],cx,cy,f*RR(R,0.9,1.2));
  var mouth=rot(EP(cx,cy+30,26,8),cx,cy,f*1.05);var inner=rot(EP(cx,cy+30,22,6),cx,cy,f*1.05);LY(s,sol,inner,0);clipIn(s,[zz(cx-40,cx+40,cy-40,cy+60,1.6)],inner);LY(s,sol,mouth,0);
  var st=[];for(var t=0.15;t<0.95;t+=0.07){var a=lerp(cup[0],cup[3],t),b=lerp(cup[1],cup[2],t);st.push([lerp(a,b,0.02),lerp(a,b,0.98)]);}var stitch=[];[0.12,0.88].forEach(function(t){var a=lerp(cup[0],cup[1],t),b=lerp(cup[3],cup[2],t);for(var u=0;u<1;u+=0.06){stitch.push(lerp(a,b,u),lerp(a,b,u+0.03));}});
  clipIn(s,[stitch],cup);clipIn(s,[zz(cx-50,cx+50,cy-50,cy+50,3.2)],rot(RP(cx-26,cy-34,cx-10,cy+30),cx,cy,f*1.05));LY(s,sol,cup,0);LY(s,sol,rot(EP(cx,cy-34,22,7),cx,cy,f*1.05),0);
  var felt=EP(150,ty+10,150,30);
  var bg=[];tableS(bg,R,ty-8,'stripes');behind(s,bg,sol);return s;});

S('Stack of hat boxes',['Three Tiers, Tied','Milliner’s Order','Ribbon on Top','Boxes from the Attic','Sunday Best Inside'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,0),fy=RR(R,176,180),h1=RR(R,38,42),h2=RR(R,34,38),h3=RR(R,30,34),r1=RR(R,56,60),r2=r1*0.8,r3=r1*0.62;
  var b3=fy-h1-6-h2-6;var bow=[cx,b3-h3-r3*0.3];var lo=[lens(bow,[bow[0]-18,bow[1]-10],6),lens(bow,[bow[0]+18,bow[1]-10],6)];lo.forEach(function(L){LY(s,sol,L,0);});LY(s,sol,EP(bow[0],bow[1],3,3),0);LS(s,sol,[[bow[0],bow[1]],[bow[0]-6,bow[1]+14]]);LS(s,sol,[[bow[0],bow[1]],[bow[0]+8,bow[1]+16]]);
  var specs=[[b3,h3,r3,'dots'],[fy-h1-6,h2,r2,'stripe'],[fy,h1,r1,'diag']];
  specs.forEach(function(q){var b=q[0],h=q[1],rx=q[2],ry=rx*0.26;var top=EP(cx,b-h,rx+3,ry+1);LY(s,sol,top,0);var lid=[[cx-rx-3,b-h],[cx-rx-3,b-h+8]].concat(arc(cx,b-h+8,rx+3,ry+1,PI,0)).concat([[cx+rx+3,b-h+8],[cx+rx+3,b-h]]);LY(s,sol,lid,0);
    var body=[[cx-rx,b-h+8],[cx-rx,b]].concat(arc(cx,b,rx,ry,PI,0)).concat([[cx+rx,b],[cx+rx,b-h+8]]);var pat=[];
    if(q[3]==='stripe'){for(var x=cx-rx;x<cx+rx;x+=8)pat.push(RP(x,b-h+8,x+4,b+ry));}else if(q[3]==='dots'){for(var x2=cx-rx+6;x2<cx+rx;x2+=11)for(var y=b-h+14;y<b;y+=9)pat.push(poly(EP(x2+((y/9|0)%2)*5,y,2,2)));}else pat=hatch(body,4,45);
    pat.push([[cx-4,b-h+8],[cx-4,b+ry]],[[cx+4,b+ry],[cx+4,b-h+8]]);clipIn(s,pat,body);LY(s,sol,body,0);});
  return room(s,R,fy,sol);});

S('Darning mushroom and sock',['Heel Mended Again','Wool Over Wood','Mend and Make Do','Basket Weave Patch','Evening Darning'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150-f*RR(R,20,30),ty=RR(R,154,160),dy=ty-RR(R,58,64),r=RR(R,30,34);
  var patch=EP(cx,dy+2,18,12);var dg=[];for(var x=cx-18;x<=cx+18;x+=2.4)dg.push([[x,dy-12],[x,dy+16]]);var wv=[],d=1;for(var y=dy-10;y<dy+14;y+=2.4){var row=[];for(var x2=cx-18;x2<=cx+18;x2+=2.4)row.push([x2,y+((Math.round((x2-cx)/2.4)+Math.round(y))%2?0.8:-0.8)]);if(d<0)row.reverse();A(wv,row);d=-d;}
  clipIn(s,[wv],patch);clipIn(s,[zz(cx-18,cx+18,dy-12,dy+16,2.4)],patch);LY(s,sol,patch,0);
  var sock=[[cx-r,dy+8]].concat(arc(cx,dy+8,r,r*0.95,PI,TAU).slice(1)).concat([[cx+r,dy+8],[cx+r-2,dy+20],[cx+f*r+f*0,dy+34]]);
  var leg=[[cx-r+2,dy+14],[cx+r-2,dy+14],[cx+r+f*4,ty-4],[cx-r+f*4,ty-4]];
  var toe=[[cx-r,dy+8]].concat(arc(cx,dy+8,r,r*0.95,PI,TAU).slice(1)).concat([[cx+r,dy+14],[cx-r,dy+14]]);
  var rib=[];for(var x3=cx-r;x3<cx+r+6;x3+=4)rib.push([[x3,dy+16],[x3+f*4,ty-6]]);
  clipIn(s,[rows(cx-r-4,cx+r+4,dy-30,dy+14,5)],toe,[patch]);LY(s,sol,toe,0);clipIn(s,rib,leg);LY(s,sol,leg,0);
  var hd=RP(cx-6,ty-4,cx+6,ty);LY(s,sol,EP(cx,ty,14,3.5),1.2,0);
  var ball=[cx+f*RR(R,74,86),ty-18];var bl=EP(ball[0],ball[1],18,18);var yarn=[];for(var a=0;a<PI;a+=0.35)yarn.push(rot(EP(ball[0],ball[1],18,7),ball[0],ball[1],a));clipIn(s,yarn,bl);LY(s,sol,bl,0);
  var thr=curve([[ball[0]-f*16,ball[1]+6],[ball[0]-f*40,ty+2],[cx+f*26,dy+30],[cx+f*14,dy+8]],6);LS(s,sol,thr);
  var nd=[[ball[0]+f*10,ty-40],[ball[0]+f*44,ty-60]];LY(s,sol,tube(nd,function(u){return 1.2-u*0.9;}).P,0);
  return onTable(s,R,ty,sol);});

S('Rubber stamps and ink pad',['Received With Thanks','Inked and Pressed','Three Stamps, One Pad','Post Room Desk','Star of the Week'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156);
  var pap=[[150+f*20,ty+2],[150+f*120,ty-4],[150+f*126,ty+26],[150+f*26,ty+32]];var mk=[];var mc=lerp(lerp(pap[0],pap[2],0.5),pap[1],0.2);
  var star=[];for(var k=0;k<10;k++){var a=-PI/2+k*PI/5,rr=k%2?5:12;star.push([mc[0]+Math.cos(a)*rr,mc[1]+Math.sin(a)*rr*0.5]);}mk.push(poly(star));var mc2=lerp(pap[3],pap[2],0.3);mk.push(poly(EP(mc2[0]+f*4,mc2[1]-10,12,6)),poly(EP(mc2[0]+f*4,mc2[1]-10,8,4)));
  clipIn(s,mk,pap);LY(s,sol,pap,0);
  var sx=[150-f*20,150-f*60,150-f*100];sx.forEach(function(x,i){var b=ty-(i===1?6:0),h=RR(R,38,44);var blk=RP(x-14,b-10,x+14,b);var rub=RP(x-13,b,x+13,b+3);var neck=[[x-4,b-10],[x-5,b-h+10],[x+5,b-h+10],[x+4,b-10]];var kn=EP(x,b-h+4,9,9);
    LY(s,sol,kn,0);clipIn(s,[zz(x+f*3,x+f*9,b-h-6,b-h+14,1.6)],kn);LY(s,sol,neck,0);clipIn(s,[zz(x-5,x+5,b-h+10,b-10,2)],neck);LY(s,sol,blk,0);clipIn(s,[rows(x-14,x+14,b-8,b,2.4)],blk);LY(s,sol,rub,1,90);});
  var pd=[150+f*0,ty-34];var pdx=150-f*0;var tin=RP(pdx-26,ty-60,pdx+26,ty-50);
  var padX=150+f*RR(R,60,80),pad=RP(padX-24,ty-12,padX+24,ty-2),ink=RP(padX-20,ty-11,padX+20,ty-4);clipIn(s,[zz(padX-20,padX+20,ty-11,ty-4,1.4)],ink);LY(s,sol,ink,0);LY(s,sol,pad,0);var lid=[[padX-24,ty-12],[padX+24,ty-12],[padX+28,ty-32],[padX-20,ty-32]];LY(s,sol,lid,0);clipIn(s,[rows(padX-24,padX+28,ty-30,ty-12,4)],lid);
  return onTable(s,R,ty,sol);});

S('Hand mirror and hairbrush',['Dressing Table, Morning','Hundred Strokes','Silver-Backed Set','Looking-Glass and Bristles','Before the Party'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,148,154),mx=150-f*RR(R,40,52),my=ty-RR(R,56,62);
  var gl=EP(mx,my,26,32);clipIn(s,[[[mx-14,my-10],[mx-4,my-24]],[[mx-16,my+2],[mx+2,my-22]],[[mx-10,my+12],[mx+12,my-14]]],gl);LY(s,sol,gl,0);
  LS(s,sol,spiral(mx,my,1,1,0).length?scallop(mx,my,30,36,14,0.06):[]);
  var fr=EP(mx,my,32,38);LY(s,sol,fr,0);var hd=[[mx-5,my+36],[mx-4,ty+2],[mx+4,ty+2],[mx+5,my+36]];LY(s,sol,hd,0);clipIn(s,[zz(mx-5,mx+5,my+36,ty+2,2)],hd);LY(s,sol,EP(mx,ty+4,8,4),0);
  var bx=150+f*RR(R,30,46),by=ty-8;var bb=blob([[bx-34,by-10],[bx+20,by-12],[bx+32,by-4],[bx+20,by+4],[bx-34,by+2]],4);var bh=tube([[bx-34*f+0,by-4],[bx-80*f,by-2]],function(u){return 4.5-u*1.5;});
  var br=[],d=1;for(var x=bx-30;x<bx+28;x+=2.2){br.push(d>0?[x,by-12]:[x,by-20],d>0?[x,by-20]:[x,by-12]);d=-d;}
  var head=rot(bb,bx,by,0);LY(s,sol,head,0);clipIn(s,[zz(bx-34,bx+34,by-14,by+6,3)],head);LS(s,sol,br);LY(s,sol,bh.P,0);
  var cmb=RP(150-f*0-30,ty+8,150+30,ty+14);var cz=[],dd=1;for(var x2=120;x2<180;x2+=2){cz.push(dd>0?[x2,ty+14]:[x2,ty+22],dd>0?[x2,ty+22]:[x2,ty+14]);dd=-dd;}LY(s,sol,cmb,1.2,0);LS(s,sol,cz);
  var lace=[[24,ty-2],[276,ty-2],[276,ty+26],[24,ty+26]];var edge=[[24,ty+26]];for(var x3=24;x3<276;x3+=8)A(edge,arc(x3+4,ty+26,4,4,PI,0).reverse().slice(1));LS(s,sol,edge);clipIn(s,[lattice([],lace,8).length?rows(24,276,ty+2,ty+24,6):[]],lace);LY(s,sol,lace,0);
  return onTable(s,R,ty,sol);});

S('Jewellery box',['Lid Up, Mirror In','Pearls in the Tray','Velvet Compartments','Grandmother’s Rings','Ballerina Gone Quiet'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-16,0),ty=RR(R,150,156),w=RR(R,62,68),bh=RR(R,34,38),lh=RR(R,52,58),dep=RR(R,18,22);
  var x0=cx-w,x1=cx+w,yt=ty-bh;
  var neck=[];var nk=curve([[x1-10,yt+4],[x1+24,yt+20],[x1+40,ty+4],[x1+10,ty+16],[x1-6,ty+2]],10);for(var i=0;i<nk.length;i+=2){neck.push(EP(nk[i][0],nk[i][1],2.2,2.2));}if(f<0)neck=neck.map(function(P){return P.map(function(p){return [2*cx-p[0],p[1]];});});neck.forEach(function(P){LY(s,sol,P,0);});
  var ring=[cx+f*(w+50),ty-4];LY(s,sol,EP(ring[0],ring[1]-10,4,3),1,0);LY(s,sol,EP(ring[0],ring[1],9,5),0);LY(s,sol,EP(ring[0],ring[1],6,3),0);
  var tray=[[x0+4,yt],[x1-4,yt],[x1-4+dep*0.6,yt-dep*0.5],[x0+4+dep*0.6,yt-dep*0.5]];var comp=[];for(var k=1;k<4;k++){comp.push([lerp(tray[0],tray[1],k/4),lerp(tray[3],tray[2],k/4)]);}comp.push([lerp(tray[0],tray[3],0.5),lerp(tray[1],tray[2],0.5)]);
  var pr=[];for(var j=0;j<7;j++){var pp=lerp(lerp(tray[0],tray[3],0.3),lerp(tray[1],tray[2],0.3),0.1+j*0.05);pr.push(poly(EP(pp[0],pp[1],2,1.6)));}
  clipIn(s,comp.concat(pr),tray);LY(s,sol,tray,0);
  var front=RP(x0,yt,x1,ty);var dr=RP(cx-20,yt+12,cx+20,ty-6);LY(s,sol,EP(cx,(yt+ty)/2+3,3,3),0);LY(s,sol,dr,0);clipIn(s,[scallopRows(x0,x1,yt,ty,8,4)],front,[dr]);LY(s,sol,front,0);
  var sd=[[x1,ty],[x1,yt],[x1+dep*0.6,yt-dep*0.5],[x1+dep*0.6,ty-dep*0.5]];LY(s,sol,sd,1.5,90);
  var lid=[[x0+dep*0.6,yt-dep*0.5],[x1+dep*0.6,yt-dep*0.5],[x1+dep*0.6-4,yt-dep*0.5-lh],[x0+dep*0.6+4,yt-dep*0.5-lh]];var mir=[[lid[0][0]+8,lid[0][1]-6],[lid[1][0]-8,lid[1][1]-6],[lid[2][0]-8,lid[2][1]+6],[lid[3][0]+8,lid[3][1]+6]];
  clipIn(s,[[[mir[0][0]+8,mir[0][1]-8],[mir[0][0]+26,mir[3][1]+6]],[[mir[0][0]+18,mir[0][1]-8],[mir[0][0]+36,mir[3][1]+6]]],mir);LY(s,sol,mir,0);clipIn(s,[zz(lid[0][0],lid[1][0],lid[2][1],lid[0][1],3)],lid,[mir]);LY(s,sol,lid,0);
  return onTable(s,R,ty,sol);});

S('Door knocker on a front door',['Knock Twice','Number on the Door','Brass Ring, Black Paint','Expected for Tea','Panels and Fittings'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),dx0=cx-RR(R,70,76),dx1=cx+RR(R,70,76);
  var ky=RR(R,72,80);var ring=EP(cx,ky+20,16,18),ringI=EP(cx,ky+20,11,13);var plate=blob([[cx-12,ky-10],[cx+12,ky-10],[cx+14,ky+4],[cx,ky+12],[cx-14,ky+4]],4);
  LY(s,sol,EP(cx,ky+42,6,3),0);clipIn(s,[zz(cx-16,cx+16,ky,ky+40,2)],ring,[ringI]);LY(s,sol,ringI,0);LY(s,sol,ring,0);LS(s,sol,spiral(cx,ky,0.6,6,2));LY(s,sol,plate,0);
  var lb=RP(cx-28,ky+70,cx+28,ky+84);LY(s,sol,RP(cx-20,ky+74,cx+20,ky+80),1,0);LY(s,sol,lb,0);
  var kn=[cx+f*48,ky+60];LY(s,sol,EP(kn[0],kn[1],7,7),0);LY(s,sol,EP(kn[0],kn[1],12,12),0);LY(s,sol,RP(kn[0]-3,kn[1]+18,kn[0]+3,kn[1]+26),0);
  var mid=RP(dx0+12,ky+56,dx1-12,ky+62);LY(s,sol,mid,0);
  var pans=[RP(dx0+14,12,cx-6,ky+48),RP(cx+6,12,dx1-14,ky+48),RP(dx0+14,ky+92,cx-6,190),RP(cx+6,ky+92,dx1-14,190)];pans.forEach(function(P){var Q=RP(P[0][0]+6,P[0][1]+6,P[2][0]-6,P[2][1]-6);LY(s,sol,Q,0);LS(s,sol,[P[0],Q[0]]);LS(s,sol,[P[1],Q[1]]);LS(s,sol,[P[2],Q[2]]);LS(s,sol,[P[3],Q[3]]);LY(s,sol,P,0);});
  var door=RP(dx0,4,dx1,196);clipIn(s,[zz(dx0,dx1,4,196,3)].map(function(z){return z;}).slice(0,0).concat([rows(dx0,dx1,6,196,5)]),door);LY(s,sol,door,0);
  var fr=RP(dx0-8,4,dx1+8,196);LY(s,sol,fr,0);
  var bg=[];bg.push(brickS(4,4,296,196,RR(R,18,22),RR(R,7,8)));return behind(s,bg,sol);});

S('Origami crane',['One Square, No Cuts','Folded at the Kitchen Table','A Thousand to Go','Paper Wings Up','Valley and Mountain'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),ty=RR(R,154,160),sc=RR(R,1.3,1.45);
  function C(x,y){return [cx+f*x*sc,ty+y*sc];}
  var body=[C(-22,-8),C(0,-30),C(22,-8),C(0,0)];var w1=[C(-8,-22),C(-26,-64),C(6,-26)],w2=[C(2,-26),C(30,-60),C(14,-18)];var nk=[C(-16,-12),C(-44,-44),C(-40,-46),C(-10,-16)];var hd=[C(-44,-44),C(-54,-38),C(-40,-46)];var tl=[C(14,-12),C(42,-46),C(46,-46),C(18,-8)];
  LY(s,sol,hd,0);LY(s,sol,w1,0);clipIn(s,hatch(w1,1.8,f*60),w1);LY(s,sol,nk,0);LY(s,sol,tl,0);clipIn(s,hatch(tl,2,f*-30),tl);LY(s,sol,body,0);clipIn(s,hatch([body[0],body[1],body[3]],2,f*20),[body[0],body[1],body[3]]);s.push([body[1],body[3]]);LY(s,sol,w2,0);
  var c2=[cx-f*RR(R,90,100),ty+2];var sm=[[c2[0]-12,c2[1]],[c2[0],c2[1]-12],[c2[0]+12,c2[1]],[c2[0],c2[1]+2]];var smw=[[c2[0]-2,c2[1]-8],[c2[0]-f*12,c2[1]-34],[c2[0]+2,c2[1]-9]];LY(s,sol,smw,0);LY(s,sol,sm,1.6,45);
  var sq=[150+f*90,ty+6];var paper=rot(RP(sq[0]-22,sq[1]-6,sq[0]+22,sq[1]+12),sq[0],sq[1],0.1);var crease=[[paper[0],paper[2]],[paper[1],paper[3]]];clipIn(s,crease,paper);LY(s,sol,paper,0);
  return onTable(s,R,ty,sol);});

S('Advertising column',['Posters for the Circus','Round Billboard','Concert on Friday','Corner of the Platz','Paste and Paper'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,10),gy=RR(R,174,178),rx=RR(R,34,37),h=RR(R,134,140),tp=gy-h;
  var ps=[];var x=cx-rx+2;while(x<cx+rx-6){var w=RR(R,18,26),y0=tp+RR(R,22,30),y1=y0+RR(R,40,56);if(x+w>cx+rx-2)w=cx+rx-2-x;var P=RP(x,y0,x+w,y1);ps.push(P);var y2=y1+RR(R,4,8);if(y2+30<gy-12)ps.push(RP(x+2,y2,x+w-2,Math.min(gy-14,y2+RR(R,28,40))));x+=w+RR(R,2,4);}
  ps.forEach(function(P,i){var o=sol.slice();var c=[];if(i%3===0)c.push(rows(P[0][0]+3,P[1][0]-3,P[0][1]+4,P[2][1]-4,4));else if(i%3===1){c.push(poly(EP((P[0][0]+P[1][0])/2,(P[0][1]+P[2][1])/2,(P[1][0]-P[0][0])*0.3,(P[2][1]-P[0][1])*0.2)));c.push([[P[0][0]+3,P[2][1]-8],[P[1][0]-3,P[2][1]-8]]);}else c.push(zz(P[0][0]+2,P[1][0]-2,P[0][1]+2,P[0][1]+14,2.4));clipIn(s,c,P);LY(s,sol,P,0);});
  var cap=[[cx-rx-4,tp+10]].concat(arc(cx,tp+10,rx+4,18,PI,TAU).slice(1)).concat([[cx+rx+4,tp+10],[cx+rx+4,tp+14],[cx-rx-4,tp+14]]);LY(s,sol,EP(cx,tp-8,4,3),0);LY(s,sol,cap,0);clipIn(s,[zz(cx+f*8,cx+f*(rx+4),tp-10,tp+14,1.8)],cap);
  var body=[[cx-rx,tp+14],[cx-rx,gy-8],[cx+rx,gy-8],[cx+rx,tp+14]];clipIn(s,[zz(cx+f*(rx*0.45),cx+f*rx,tp+14,gy-8,1.6),[[cx-rx,tp+32],[cx+rx,tp+32]]],body);LY(s,sol,body,0);
  var base=RP(cx-rx-5,gy-8,cx+rx+5,gy);LY(s,sol,base,1.2,0);
  var bg=[];bg.push([[4,gy],[296,gy]]);var kerb=gy+8;bg.push([[4,kerb],[296,kerb]]);var fl=[];for(var x=4+R()*20;x<296;x+=RR(R,30,36))fl.push([[x,gy],[x-8,kerb]]);A(bg,fl);bg.push(rows(4,296,kerb+6,195,RR(R,5,6)));
  var wl=gy-RR(R,60,70);bg.push(brickS(4,wl,296,gy,RR(R,16,20),RR(R,6,7)));bg.push(RP(4,wl-6,296,wl));
  var lamp=150-f*RR(R,90,110);bg.push(RP(lamp-3,24,lamp+3,gy));bg.push(poly([[lamp-10,24],[lamp+10,24],[lamp+6,8],[lamp-6,8]]));
  return fin(s,R,bg,sol,wl-6);});

S('Bow saw and log pile',['Winter Fuel','Cut to Length','Stacked to Season','Ash Logs, Split','Saw Rests on the Horse'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,168,174),px=150-f*RR(R,30,46);
  var ends=[];var r=RR(R,9,10.5);for(var row=0;row<5;row++){var n=6-row;for(var i=0;i<n;i++){var x=px-(n-1)*r*1.05+i*r*2.1+RR(R,-1,1),y=gy-r-row*r*1.75+RR(R,-1,1);ends.push([x,y,r*RR(R,0.85,1.05)]);}}
  ends.forEach(function(q){logEnd(s,sol,q[0],q[1],q[2],q[2]*0.95);});
  var sh=[150+f*RR(R,40,60),gy];var lg=[[sh[0]-40,gy-40],[sh[0]+40,gy-40],[sh[0]+40,gy-28],[sh[0]-40,gy-28]];
  var blade=[sh[0]-50,gy-58],bl2=[sh[0]+50,gy-52];var teeth=[],d=1;for(var t=0;t<=1;t+=0.02){var p=lerp(blade,bl2,t);teeth.push([p[0],p[1]+(d>0?0:2.2)]);d=-d;}
  var frame=curve([blade,[sh[0]-40,gy-96],[sh[0],gy-112],[sh[0]+40,gy-94],bl2],8);var fr=tube(frame,function(){return 2.4;});
  LS(s,sol,teeth);LS(s,sol,[blade,bl2]);LY(s,sol,fr.P,0);var hd=tube([[blade[0]-2,blade[1]+2],[blade[0]-14,blade[1]+12]],function(){return 3.5;});LY(s,sol,hd.P,1.3,0);
  logEnd(s,sol,sh[0]+40,gy-34,6,6);LY(s,sol,lg,0);clipIn(s,[rows(sh[0]-40,sh[0]+40,gy-38,gy-28,3)],lg);
  [[-30,-1],[-20,1],[20,-1],[30,1]].forEach(function(q){var x=sh[0]+q[0];LY(s,sol,tube([[x,gy-30],[x+q[1]*10,gy]],function(){return 2.2;}).P,0);});
  var bg=[];gnd(bg,R,gy,RR(R,4,5));var shed=gy-RR(R,100,110);var pl=[];for(var x2=4;x2<=296;x2+=RR(R,11,13))pl.push([[x2,shed],[x2,gy]]);A(bg,pl);bg.push([[4,shed],[296,shed]]);bg.push(RP(4,shed-8,296,shed));
  return fin(s,R,bg,sol,shed-8);});

// ---- batch 35 chunk C: workshop, food, plants, animals, weather ----
// oak leaf outline along p0->p1 (lobed), returns polygon
function oakLf(p0,p1,w){var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy,ny=ux,a=[],b=[];
  for(var i=0;i<=16;i++){var t=i/16,ww=w*Math.sin(t*PI)*(0.75+0.25*Math.abs(Math.sin(t*PI*4.5))),c=[p0[0]+dx*t,p0[1]+dy*t];a.push([c[0]+nx*ww,c[1]+ny*ww]);b.push([c[0]-nx*ww,c[1]-ny*ww]);}return a.concat(b.reverse());}

S('Pipe wrench and fittings',['Righty Tighty','Under the Sink','Elbow, Tee, Union','Teeth on Iron','Plumber’s Monday'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),cx=150+f*RR(R,-20,0);
  var jaw=[cx-f*50,ty-18];var hd=[[jaw[0]-f*10,ty-36],[jaw[0]+f*18,ty-36],[jaw[0]+f*18,ty-26],[jaw[0]+f*4,ty-26],[jaw[0]+f*4,ty-16],[jaw[0]+f*18,ty-16],[jaw[0]+f*18,ty-8],[jaw[0]-f*10,ty-8]];
  var tth=[],d=1;for(var x=jaw[0]+f*4;f>0?x<jaw[0]+f*18:x>jaw[0]+f*18;x+=f*2){tth.push([x,d>0?ty-26:ty-24],[x,d>0?ty-16:ty-18]);d=-d;}s.push(tth);
  var nut=RP(jaw[0]-f*14-6,ty-30,jaw[0]-f*14+6,ty-14);LY(s,sol,nut,0);clipIn(s,[rows(jaw[0]-40,jaw[0]+40,ty-29,ty-14,1.8)],nut);LY(s,sol,hd,0);
  var hdl=[[jaw[0]-f*10,ty-20],[cx+f*80,ty-14],[cx+f*84,ty-6],[jaw[0]-f*10,ty-10]];LY(s,sol,EP(cx+f*80,ty-10,3,3),0);clipIn(s,[zz(jaw[0]-90,cx+90,ty-21,ty-12,2.6)],hdl);LY(s,sol,hdl,0);
  var fits=[];var ex=150+f*RR(R,60,80),ey=ty-30;var elbow=[[ex-14,ty],[ex-14,ey],[ex-6,ey-10],[ex+14,ey-10],[ex+14,ey+4],[ex,ey+4],[ex,ty]];LY(s,sol,elbow,0);s.push([[ex-14,ey+8],[ex,ey+8]],[[ex+6,ey-10],[ex+6,ey+4]]);clipIn(s,[zz(ex-14,ex,ey,ty,1.8)],elbow);
  var tx=150-f*RR(R,100,110);var tee=[[tx-20,ty-14],[tx+20,ty-14],[tx+20,ty],[tx-20,ty]];LY(s,sol,RP(tx-6,ty-30,tx+6,ty-14),1.6,90);LY(s,sol,tee,0);clipIn(s,[rows(tx-20,tx+20,ty-12,ty,2)],tee);
  var pipe=[[150-f*30,ty+6],[150+f*60,ty+2],[150+f*60,ty+10],[150-f*30,ty+14]];LY(s,sol,EP(150+f*60,ty+6,2,4),0);LY(s,sol,pipe,0);clipIn(s,[rows(100,240,ty+9,ty+14,1.6).map(function(p){return [p[0]*(f>0?1:1),p[1]];})],pipe);
  s=s.map(function(st){return scaleAbout(st,150,ty+6,1.55);});sol=sol.map(function(P){return scaleAbout(P,150,ty+6,1.55);});
  var pb=RP(24,10,276,ty-62);behind(s,[poly(pb)].concat(pegsMark(R,pb)),sol);var bg=[];tableS(bg,R,ty+6,'none');bg.push(zz(4,296,6,ty,RR(R,8,10)));behind(s,bg,sol.concat([pb]));return s;});
function pegsMark(R,pb){var out=[],d=1;for(var y=pb[0][1]+8;y<pb[2][1]-4;y+=10){var r=[];for(var x=pb[0][0]+8;x<pb[1][0]-4;x+=10)r.push([x-1,y],[x-1,y+1.5],[x+1,y+1.5],[x+1,y],[x+9,y]);if(d<0)r.reverse();out.push(r);d=-d;}return out;}

S('Soapbox cart',['Downhill Derby','Pram Wheels and a Plank','Steer With Your Feet','Number Seven Wins','Built in the Garage'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,6),gy=RR(R,162,168),sl=RR(R,0.06,0.1)*f;
  function G(x){return gy+(x-150)*sl;}
  var rw=RR(R,17,19),fw=RR(R,13,15),xb=cx-f*44,xf=cx+f*46;
  [[xb,rw],[xf,fw]].forEach(function(q){var x=q[0],r=q[1],y=G(x)-r;LY(s,sol,EP(x,y,r*0.18,r*0.18),0);var sp=[];for(var k=0;k<8;k++){var a=k*PI/4;sp.push([[x+Math.cos(a)*r*0.18,y+Math.sin(a)*r*0.18],[x+Math.cos(a)*r*0.78,y+Math.sin(a)*r*0.78]]);}behind(s,sp,sol);LY(s,sol,EP(x,y,r*0.8,r*0.8),0);LY(s,sol,EP(x,y,r,r),0);});
  var by=G(cx)-rw-6;var box=rot([[cx-56,by-22],[cx+30,by-22],[cx+30,by+4],[cx-56,by+4]],cx,by,Math.atan(sl));if(f<0)box=box.map(function(p){return [2*cx-p[0],p[1]];});
  var num=[lerp(box[0],box[2],0.5)[0],lerp(box[0],box[2],0.5)[1]];LY(s,sol,EP(num[0],num[1],8,8),0);s.push([[num[0]-2,num[1]-5],[num[0]+3,num[1]-5],[num[0]-1,num[1]+5]]);
  clipIn(s,[rows(cx-80,cx+80,by-26,by+10,4)],box,[EP(num[0],num[1],8,8)]);LY(s,sol,box,0);
  var plank=rot(RP(cx-70,by+4,cx+70,by+9),cx,by,Math.atan(sl));LY(s,sol,plank,1.3,0);
  var nose=[cx+f*64,G(cx+f*64)-rw-10];LY(s,sol,RP(nose[0]-3,nose[1]-4,nose[0]+3,nose[1]+12),0);var rope=curve([[nose[0],nose[1]],[cx+f*40,by-26],[cx+f*20,by-30]],8);LS(s,sol,rope);
  LY(s,sol,[[cx-f*50,by-22],[cx-f*56,by-46],[cx-f*44,by-46],[cx-f*38,by-22]],1.5,90);
  var bg=[];bg.push([[4,G(4)],[296,G(296)]]);var lp=[],d=1;for(var y=6;y<26;y+=6){}var lane=[];for(var k2=1;k2<8;k2++){var yy=G(4)+k2*5;lane.push(d>0?[4,G(4)+k2*5]:[296,G(296)+k2*5],d>0?[296,G(296)+k2*5]:[4,G(4)+k2*5]);d=-d;}bg.push(lane);
  var hb=[];var hx=150-f*RR(R,90,110);[0,1].forEach(function(i){var x=hx+i*f*34,y=G(x);hb.push(poly([[x-16,y],[x-16,y-22],[x+16,y-22],[x+16,y]]));A(hb,[zz(x-16,x+16,y-22,y,3)]);});A(bg,hb);
  var vg=G(150)-RR(R,60,70);hills(bg,R,vg,30,3.6,[],RR(R,15,35));bg.push([[4,G(4)-22],[296,G(296)-22]].map(function(p){return p;}));
  var hed=[];for(var x2=4;x2<296;x2+=14)A(hed,arc(x2+7,G(x2+7)-22,7,6,PI,TAU));bg.push(hed);
  return fin(s,R,bg,sol,vg);});

S('Burdock in seed',['Hooks on Every Burr','Stuck to the Dog','Waste Ground, August','Velcro’s Ancestor','Burrs Against the Sky'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),gy=RR(R,176,180);
  var main=[[cx,gy-30],[cx+RR(R,-4,4),gy-90],[cx+RR(R,-6,6),gy-150]];var mc=curve(main,8);
  var brs=[];for(var i=0;i<5;i++){var t=0.35+i*0.13,p=mc[Math.floor(t*(mc.length-1))],sd=i%2?1:-1,L=RR(R,30,46);var e=[p[0]+sd*L,p[1]-RR(R,14,28)];brs.push(curve([p,[p[0]+sd*L*0.5,p[1]-6],e],6));}
  var tops=brs.map(function(b){return b[b.length-1];}).concat([mc[mc.length-1]]);
  tops.forEach(function(q){for(var k=0;k<RI(R,2,4);k++){var bx=q[0]+RR(R,-8,8),by=q[1]+RR(R,-8,4),r=RR(R,5,6.5);var P=spiky(bx,by,r,RR(R,2.5,3.2),11,R);LY(s,sol,P,0);clipIn(s,[spiral(bx,by,0.5,r,2)],EP(bx,by,r,r));LS(s,sol,[q,[bx,by]]);}});
  brs.forEach(function(b){LY(s,sol,tube(b,function(u){return 1.6-u*0.8;}).P,0);});LY(s,sol,tube(mc,function(u){return 2.6-u*1.4;}).P,0);
  var lvs=[[cx-f*8,gy-4,-1],[cx+f*6,gy-2,1],[cx,gy-20,-0.5]];lvs.forEach(function(q){var sd=q[2]<0?-1:1,L=RR(R,56,66);var p0=[q[0],q[1]],p1=[q[0]+sd*L,q[1]-RR(R,20,34)];var Lp=blob([p0,[lerp(p0,p1,0.3)[0],lerp(p0,p1,0.3)[1]-16],[p1[0],p1[1]],[lerp(p0,p1,0.6)[0],lerp(p0,p1,0.6)[1]+16]],5);
    var vn=[[p0,p1]];for(var k=1;k<5;k++){var m=lerp(p0,p1,k/5);vn.push([m,[m[0]+sd*8,m[1]-10]],[m,[m[0]+sd*8,m[1]+8]]);}clipIn(s,vn,Lp);LY(s,sol,Lp,0);});
  var bg=[];gnd(bg,R,gy,RR(R,4.5,5.5));var gr=grass(4,296,gy,10,5,R);bg.push(gr);var wl=gy-RR(R,40,50);bg.push([[4,wl]].concat(wave(4,296,wl,3,80,R()*6)).concat([[296,wl]]));
  return fin(s,R,bg,sol,wl-4);});

S('Hibiscus flower',['Five Petals, One Day','Island Morning','Pollen on the Column','Open by Nine','Crimson Trumpet'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,-6),cy=RR(R,98,104),r=RR(R,62,68),a0=R()*TAU;
  var col=[[cx,cy],[cx+f*r*0.85,cy-r*0.55]];var ct=col[1];var dots=[];for(var k=0;k<7;k++){var a=k*TAU/7;dots.push([ct[0]+Math.cos(a)*5,ct[1]+Math.sin(a)*5]);}
  dots.forEach(function(d){LY(s,sol,EP(d[0],d[1],1.6,1.6),0);});LY(s,sol,EP(ct[0],ct[1],3,3),0);var anth=[];for(var t=0.45;t<0.85;t+=0.06){var p=lerp(col[0],col[1],t);anth.push(p,[p[0]+RR(R,-3,3),p[1]-4],p);}s.push(anth);LY(s,sol,tube(col,function(){return 1.6;}).P,0);
  var eye=EP(cx,cy,12,12);var o=sol.slice();clipIn(s,[spiral(cx,cy,0.5,11,3)],eye,o);LY(s,sol,eye,0);
  for(var i=0;i<5;i++){var a=a0+i*TAU/5;var tip=[cx+Math.cos(a)*r,cy+Math.sin(a)*r*0.9];var aL=a-0.62,aR=a+0.62;
    var P=[[cx+Math.cos(aL)*6,cy+Math.sin(aL)*6]].concat(curve([[cx+Math.cos(aL)*6,cy+Math.sin(aL)*6],[cx+Math.cos(aL)*r*0.8,cy+Math.sin(aL)*r*0.75],[cx+Math.cos(a-0.25)*r*1.02,cy+Math.sin(a-0.25)*r*0.95],[tip[0]+Math.cos(a+PI/2)*2,tip[1]+Math.sin(a+PI/2)*2],[cx+Math.cos(a+0.25)*r*1.02,cy+Math.sin(a+0.25)*r*0.95],[cx+Math.cos(aR)*r*0.8,cy+Math.sin(aR)*r*0.75],[cx+Math.cos(aR)*6,cy+Math.sin(aR)*6]],6));
    var vn=[];for(var v=-3;v<=3;v++){var aa=a+v*0.12;vn.push([[cx+Math.cos(aa)*10,cy+Math.sin(aa)*10],[cx+Math.cos(aa)*r*0.85,cy+Math.sin(aa)*r*0.8]]);}
    var o2=sol.slice();clipIn(s,vn,P,o2);LY(s,sol,P,0);}
  var lv=[[cx-f*r*0.9,cy+r*0.9],[cx+f*r*1.2,cy+r*0.7],[cx-f*r*1.3,cy-r*0.6]];lv.forEach(function(q){var p1=[q[0]+RR(R,-30,30),q[1]+RR(R,10,30)];var L=lens([q[0],q[1]],p1,RR(R,14,18));var o3=sol.slice();clipIn(s,[[[q[0],q[1]],p1]].concat(hatch(L,3,RR(R,20,70))),L,o3);LY(s,sol,L,0);});
  LY(s,sol,tube([[cx,cy+r*0.6],[cx+f*10,196]],function(){return 2.2;}).P,0);
  var bg=[];lattice(bg,RP(4,4,296,196),RR(R,9,11));return behind(s,bg,sol);});

S('Fox cub at its den',['First Look Out','Ears Before Eyes','May Evening','Under the Roots','Waiting for Mother'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-6,10),gy=RR(R,160,166),hy=gy-RR(R,62,68);
  var ear=function(sd){return [[cx+sd*10,hy-12],[cx+sd*24,hy-38],[cx+sd*28,hy-8]];};
  var face=[[cx-28,hy-8],[cx-22,hy-18],[cx-10,hy-22],[cx+10,hy-22],[cx+22,hy-18],[cx+28,hy-8],[cx+18,hy+8],[cx+6,hy+20],[cx,hy+22],[cx-6,hy+20],[cx-18,hy+8]];var fP=blob(face,3);
  LY(s,sol,EP(cx,hy+18,3.5,2.6),0);s.push([[cx,hy+21],[cx,hy+25],[cx-4,hy+27]],[[cx,hy+25],[cx+4,hy+27]]);eye(s,cx-10,hy-2,2.6);eye(s,cx+10,hy-2,2.6);
  var mask=[[cx-26,hy-4],[cx-12,hy+4],[cx-4,hy+14],[cx+4,hy+14],[cx+12,hy+4],[cx+26,hy-4],[cx+18,hy+8],[cx+6,hy+20],[cx-6,hy+20],[cx-18,hy+8]];s.push(poly(mask));
  clipIn(s,[zz(cx-28,cx+28,hy-24,hy-4,2.2)],fP,[EP(cx-10,hy-2,4,4),EP(cx+10,hy-2,4,4)]);LY(s,sol,fP,0);
  [-1,1].forEach(function(sd){var E=ear(sd);LY(s,sol,E,0);clipIn(s,[zz(cx+sd*12,cx+sd*27,hy-36,hy-8,1.8)],E);});
  var chest=blob([[cx-14,hy+14],[cx+14,hy+14],[cx+10,gy-20],[cx-10,gy-20]],3);s.push(wave(cx-10,cx+10,hy+30,2,8,0));LY(s,sol,chest,0);
  var paws=[[cx-12,gy-4],[cx+12,gy-4]];paws.forEach(function(p){LY(s,sol,EP(p[0],p[1],7,4),0);});
  var tail=blob([[cx+f*20,gy-8],[cx+f*48,gy-14],[cx+f*62,gy-4],[cx+f*44,gy+2],[cx+f*18,gy]],4);LY(s,sol,lens([cx+f*54,gy-6],[cx+f*64,gy-4],4),0);LY(s,sol,tail,0);clipIn(s,[zz(cx+f*22,cx+f*54,gy-16,gy+2,2.4)],tail);
  var body=blob([[cx-26,gy-4],[cx-22,hy+18],[cx+22,hy+18],[cx+28,gy-4]],4);clipIn(s,[zz(cx-30,cx-14,hy+20,gy,2.4),zz(cx+14,cx+30,hy+20,gy,2.4)],body);LY(s,sol,body,0);
  var hole=[[cx-56,gy+2]].concat(arc(cx,gy+2,56,46,PI,TAU).slice(1)).concat([[cx+56,gy+2]]);var o=sol.slice();clipIn(s,[zz(cx-56,cx+56,gy-46,gy+2,1.7)],hole,o);LY(s,sol,hole,0);
  var roots=[curve([[cx-70,gy-56],[cx-40,gy-50],[cx-16,gy-56],[cx+10,gy-46]],6),curve([[cx+80,gy-60],[cx+50,gy-52],[cx+30,gy-30]],6),curve([[cx-90,gy-40],[cx-60,gy-36],[cx-54,gy-16]],6)];roots.forEach(function(r){LY(s,sol,tube(r,function(u){return 3-u*2;}).P,0);});
  var bank=[[4,gy+4]].concat(curve([[4,gy-50],[cx-100,gy-60],[cx,gy-74],[cx+100,gy-62],[296,gy-48]],8)).concat([[296,gy+4]]);var bg=[];bg.push(bank);A(bg,hatch(bank,RR(R,4,5),RR(R,20,40)));gnd(bg,R,gy+4,RR(R,4,5));
  return fin(s,R,bg,sol,gy-50);});

S('Dog kennel and bowl',['Home for the Collie','Name Over the Door','Water Bowl Half Full','Chewed Corner','Shade on a Hot Day'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-24,-10),gy=RR(R,166,172),w=RR(R,54,58),h=RR(R,52,56),rh=RR(R,36,40);
  var door=archP(cx,gy,18,24);var o=sol.slice();clipIn(s,[zz(cx-18,cx+18,gy-46,gy,1.6)],door,o);LY(s,sol,door,0);
  var plate=RP(cx-16,gy-h+4,cx+16,gy-h+12);LY(s,sol,plate,0);s.push(wave(cx-12,cx+12,gy-h+8,1.4,6,0));
  var front=RP(cx-w,gy-h,cx+w,gy);clipIn(s,[rows(cx-w,cx+w,gy-h+4,gy,6)],front,[door,plate]);LY(s,sol,front,0);
  var roof=[[cx-w-8,gy-h+2],[cx,gy-h-rh],[cx+w+8,gy-h+2],[cx+w+2,gy-h+6],[cx,gy-h-rh+6],[cx-w-2,gy-h+6]];LY(s,sol,roof,0);clipIn(s,[zz(cx-w-8,cx+w+8,gy-h-rh,gy-h+6,2.6)],roof);
  var side=[[cx+f*w,gy],[cx+f*w,gy-h],[cx+f*(w+22),gy-h-10],[cx+f*(w+22),gy-12]];LY(s,sol,side,1.6,90);var rs=[[cx+f*(w+8),gy-h+2],[cx+f*8,gy-h-rh],[cx+f*30,gy-h-rh-8],[cx+f*(w+30),gy-h-8]];LY(s,sol,rs,2.2,f*30);
  var bx=cx+f*(w+58);var bowl=[[bx-20,gy-12],[bx+20,gy-12],[bx+15,gy],[bx-15,gy]];LY(s,sol,EP(bx,gy-12,20,4),0);LY(s,sol,EP(bx,gy-12,16,3),0);LY(s,sol,bowl,0);clipIn(s,[zz(bx+5,bx+20,gy-12,gy,1.6)],bowl);
  var bone=[bx-f*50,gy+6];LY(s,sol,[[bone[0]-12,bone[1]-2],[bone[0]+12,bone[1]-2],[bone[0]+12,bone[1]+2],[bone[0]-12,bone[1]+2]],0);[[-14,-2],[-14,3],[14,-2],[14,3]].forEach(function(q){LY(s,sol,EP(bone[0]+q[0],bone[1]+q[1],3,3),0);});
  var bg=[];gnd(bg,R,gy,RR(R,4,5));bg.push(grass(4,296,gy,8,4,R));var fy=gy-RR(R,70,80);var fence=[];for(var x=4;x<296;x+=14)fence.push([x,gy],[x,fy],[x+7,fy-6],[x+14,fy],[x+14,gy]);bg.push(fence);bg.push([[4,fy+12],[296,fy+12]],[[4,gy-14],[296,gy-14]]);
  return fin(s,R,bg,sol,fy-6);});

S('Horse at a stable door',['Over the Half Door','Waiting for Oats','Blaze and Forelock','Yard at Morning Feed','Ears Pricked'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,6),dy=RR(R,118,124),dw=RR(R,46,50);
  var hx=cx+f*RR(R,0,8),top=RR(R,34,40);
  var face=blob([[hx-16,top+10],[hx+16,top+10],[hx+18,top+40],[hx+14,top+72],[hx+12,top+92],[hx,top+98],[hx-12,top+92],[hx-14,top+72],[hx-18,top+40]],4);
  var blaze=[[hx-4,top+18],[hx+4,top+18],[hx+5,top+60],[hx+3,top+88],[hx-3,top+88],[hx-5,top+60]];s.push(poly(blaze));
  LY(s,sol,EP(hx-6,top+88,3,4),0);LY(s,sol,EP(hx+6,top+88,3,4),0);s.push(arc(hx,top+92,8,4,0.2,PI-0.2));
  LY(s,sol,EP(hx-16,top+34,3.4,2.4),0);LY(s,sol,EP(hx+16,top+34,3.4,2.4),0);
  var fl=[];for(var k=-3;k<=3;k++){fl.push(curve([[hx+k*2,top+2],[hx+k*3,top+12],[hx+k*4+2,top+22]],4));}fl.forEach(function(c){LS(s,sol,c);});
  LY(s,sol,face,0);
  [-1,1].forEach(function(sd){var E=[[hx+sd*8,top+12],[hx+sd*14,top-14],[hx+sd*20,top+10]];LY(s,sol,E,0);});
  var halter=[[hx-17,top+58],[hx+17,top+58]];s.push(halter,[[hx-16,top+42],[hx-14,top+58]],[[hx+16,top+42],[hx+14,top+58]]);
  var neck=[[hx-18,top+40],[hx-26,dy],[hx+30,dy],[hx+20,top+30]];var mane=[];for(var y=top+14;y<dy;y+=5)mane.push([hx-f*22-f*(y-top)*0.1,y],[hx-f*30-f*(y-top)*0.1,y+3]);if(f<0){}LS(s,sol,mane);LY(s,sol,neck,0);clipIn(s,[zz(hx-30,hx+30,top+30,dy,2.6)],neck);
  var dark=RP(cx-dw,14,cx+dw,dy);var o=sol.slice();behind(s,[rows(cx-dw,cx+dw,16,dy-2,3.6)],o);LY(s,sol,dark,0);
  var half=RP(cx-dw,dy,cx+dw,186);var br=[[cx-dw+4,dy+6],[cx+dw-4,180]];var o2=[];LY(s,sol,RP(cx-dw-2,dy-4,cx+dw+2,dy+2),0);clipIn(s,[[[cx-dw,dy+8],[cx+dw,dy+8]],[[cx-dw,178],[cx+dw,178]],br].concat(planks(cx-dw,dy,cx+dw,186,9,true)),half);LY(s,sol,half,0);
  var fr=RP(cx-dw-8,8,cx+dw+8,186);LY(s,sol,fr,0);
  var lan=[cx-f*(dw+40),50];LY(s,sol,[[lan[0]-8,lan[1]],[lan[0]+8,lan[1]],[lan[0]+6,lan[1]+20],[lan[0]-6,lan[1]+20]],0);LY(s,sol,EP(lan[0],lan[1]-4,4,4),0);LS(s,sol,[[lan[0],lan[1]-8],[lan[0]+f*18,lan[1]-8],[lan[0]+f*18,lan[1]-14]]);
  var bg=[];var pl=[];for(var x=4;x<296;x+=RR(R,10,12))pl.push([[x,4],[x,186]]);A(bg,pl);bg.push([[4,186],[296,186]]);bg.push(rows(4,296,190,195,4));
  return behind(s,bg,sol);});

S('Lawn bowls on a green',['Kissing the Jack','Bias to the Left','End of the Rink','White Flannels, Sunday','Measure It'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,70,76);
  var jk=[150+f*RR(R,-20,20),gy+RR(R,40,50)];
  var bl=[[jk[0]-f*24,jk[1]+10,14],[jk[0]+f*16,jk[1]+4,13],[jk[0]+f*60,jk[1]+40,19],[jk[0]-f*70,jk[1]+60,22]];bl.sort(function(a,b){return b[1]-a[1];});
  bl.forEach(function(q){var x=q[0],y=q[1],r=q[2];LY(s,sol,EP(x+r*0.15,y-r*0.1,r*0.25,r*0.32),0);LY(s,sol,EP(x+r*0.15,y-r*0.1,r*0.42,r*0.52),0);var P=EP(x,y-r,r,r);clipIn(s,[zz(x-r*0.2,x+r,y-2*r,y,1.8)],P);LY(s,sol,P,0);s.push(arc(x,y+1,r*1.1,r*0.2,0,PI));});
  LY(s,sol,EP(jk[0],jk[1]-5,5,5),0);
  var mat=rot(RP(150-24,176,150+24,190),150,183,f*0.04);LY(s,sol,mat,0);clipIn(s,[rows(100,200,176,190,3)],mat);
  var bg=[];bg.push([[4,gy],[296,gy]]);var st=[],d=1;for(var i=0;i<=14;i++){var xb=4+i*292/14,xt=150+(xb-150)*0.35;st.push(d>0?[xb,196]:[xt,gy],d>0?[xt,gy]:[xb,196]);d=-d;}bg.push(st);
  for(var j=0;j<14;j+=2){var Q=[[150+(4+j*292/14-150)*0.35,gy],[150+(4+(j+1)*292/14-150)*0.35,gy],[4+(j+1)*292/14,196],[4+j*292/14,196]];A(bg,hatch(Q,4,f*80));}
  var bank=[[4,gy-4],[296,gy-4]];bg.push(bank);var pv=150+f*RR(R,60,90),pw=RR(R,40,48);bg.push(poly([[pv-pw,gy-4],[pv-pw,gy-30],[pv+pw,gy-30],[pv+pw,gy-4]]));bg.push(poly([[pv-pw-8,gy-30],[pv,gy-50],[pv+pw+8,gy-30]]));A(bg,[zz(pv-pw+6,pv+pw-6,gy-26,gy-8,5)]);bg.push(RP(pv-2,gy-62,pv+2,gy-50));
  treeLine(bg,R,gy-4);return fin(s,R,bg,sol,gy-4);});

S('Beetroots with leaves',['Earth Still On','Purple to the Core','Rings Inside','From the Allotment','Bunch of Three'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,146,152);
  var half=[150+f*RR(R,66,80),ty+10];var hP=EP(half[0],half[1]-8,20,14);clipIn(s,[spiral(half[0],half[1]-8,0.5,13,5).map(function(p){return [p[0],half[1]-8+(p[1]-half[1]+8)*1];})],hP);LY(s,sol,hP,0);LY(s,sol,[[half[0]-20,half[1]-8],[half[0]-18,half[1]]].concat(arc(half[0],half[1]-2,20,8,PI,0).slice(0)).concat([[half[0]+20,half[1]-8]]),1.6,90);
  var kn=[half[0]+f*10,ty+24];LY(s,sol,tube([[kn[0]-f*70,kn[1]],[kn[0]+f*10,kn[1]-4]],function(u){return u<0.4?3:2.2;}).P,0);
  var bs=[[150-f*40,ty-10,22],[150-f*2,ty-4,20],[150-f*80,ty-2,18]];bs.forEach(function(q){var x=q[0],y=q[1],r=q[2];var root=[[x-3,y+r*0.7],[x-f*22,y+r*1.8],[x+3,y+r*0.7]];LY(s,sol,root,0);
    var P=blob([[x,y-r],[x+r,y-r*0.2],[x+r*0.7,y+r*0.7],[x,y+r*0.9],[x-r*0.7,y+r*0.7],[x-r,y-r*0.2]],4);clipIn(s,[zz(x+r*0.2,x+r,y-r,y+r,1.8)],P);LY(s,sol,P,0);
    var stems=[];for(var k=0;k<3;k++){var a=-PI/2+(k-1)*0.45+RR(R,-0.1,0.1),L=RR(R,50,70),e=[x+Math.cos(a)*L*0.5,y-r+Math.sin(a)*L*0.7];stems.push([[x,y-r],e]);var lf=blob([[e[0],e[1]],[e[0]+Math.cos(a-0.5)*18,e[1]+Math.sin(a-0.5)*24],[e[0]+Math.cos(a)*44,e[1]+Math.sin(a)*40],[e[0]+Math.cos(a+0.5)*18,e[1]+Math.sin(a+0.5)*24]],4);
      var vn=[[e,[e[0]+Math.cos(a)*42,e[1]+Math.sin(a)*38]]];for(var v=1;v<4;v++){var m=lerp(e,[e[0]+Math.cos(a)*42,e[1]+Math.sin(a)*38],v/4);vn.push([m,[m[0]+Math.cos(a-0.8)*10,m[1]+Math.sin(a-0.8)*10]],[m,[m[0]+Math.cos(a+0.8)*10,m[1]+Math.sin(a+0.8)*10]]);}
      var o=sol.slice();clipIn(s,vn,lf,o);LY(s,sol,lf,0);}
    stems.forEach(function(st){LY(s,sol,tube(st,function(){return 1.4;}).P,0);});});
  var board=[[30,ty+2],[270,ty+2],[276,ty+36],[24,ty+36]];var o2=sol.slice();clipIn(s,[rows(24,276,ty+6,ty+36,5)],board,o2);LY(s,sol,board,0);
  return onTable(s,R,ty+2,sol);});

S('Bao buns on a plate',['Pillowy and Pleated','Steam Still Rising','Char Siu Inside','Three for the Table','Soft as Clouds'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),ty=RR(R,146,152);
  var bns=[[cx-44,ty-4,28],[cx+40,ty-2,27],[cx-2,ty+10,30]];
  bns.forEach(function(q){var x=q[0],y=q[1],r=q[2];var P=[[x-r,y]].concat(curve([[x-r,y],[x-r*0.9,y-r*0.6],[x,y-r*0.9],[x+r*0.9,y-r*0.6],[x+r,y]],6).slice(1)).concat(arc(x,y,r,r*0.25,0,PI));
    var pl=[];for(var k=0;k<9;k++){var a=k*TAU/9;pl.push([[x,y-r*0.75],[x+Math.cos(a)*r*0.55,y-r*0.55+Math.sin(a)*r*0.2]]);}pl.push(spiral(x,y-r*0.75,0.5,4,1.5));
    var o=sol.slice();clipIn(s,pl.concat([zz(x+r*0.5,x+r,y-r,y+r*0.3,2.2)]),P,o);LY(s,sol,P,0);});
  var stm=[[cx-44,ty-40],[cx+40,ty-36]].map(function(p){return steam(p[0],p[1],RR(R,28,34),R()*6);});stm.forEach(function(st){LS(s,sol,st);});
  var pl=EP(cx,ty+12,92,18);LY(s,sol,EP(cx,ty+10,74,13),0);LY(s,sol,pl,0);
  var cs=[[cx+f*96,ty+28],[cx+f*20,ty-40]];LY(s,sol,tube(cs,function(u){return 1.4+u*1;}).P,0);LY(s,sol,tube([[cs[0][0]+f*6,cs[0][1]+2],[cs[1][0]+f*14,cs[1][1]+2]],function(u){return 1.4+u*1;}).P,0);
  var dish=[cx-f*110,ty+16];LY(s,sol,EP(dish[0],dish[1]-6,16,4),0);LY(s,sol,[[dish[0]-16,dish[1]-6],[dish[0]-10,dish[1]+2],[dish[0]+10,dish[1]+2],[dish[0]+16,dish[1]-6]],0);clipIn(s,[zz(dish[0]-14,dish[0]+14,dish[1]-9,dish[1]-4,1.6)],EP(dish[0],dish[1]-6,13,3));
  return onTable(s,R,ty+20,sol);});

S('Crêpe pan and spatula',['Thin as Paper','Batter Swirled Once','Lemon and Sugar','Flip at the Edge','Shrove Tuesday'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150-f*RR(R,30,40),ty=RR(R,150,156),r=RR(R,52,56);
  var cr=EP(cx,ty-14,r-8,(r-8)*0.3);var lace=[];for(var k=0;k<4;k++){var a=R()*TAU,rr=R()*0.6;lace.push(poly(EP(cx+Math.cos(a)*(r-8)*rr,ty-14+Math.sin(a)*(r-8)*0.3*rr,4,1.4)));}lace.push(spiral(cx,ty-14,0.5,r-14,3).map(function(p){return [p[0],ty-14+(p[1]-ty+14)*0.3];}));clipIn(s,lace,cr);LY(s,sol,cr,0);
  var sp=[[cx+f*6,ty-30],[cx+f*60,ty-70]];var spB=rot(RP(cx-16,ty-34,cx+16,ty-28),cx,ty-31,-f*0.3);LY(s,sol,spB,0);LY(s,sol,tube(sp,function(u){return 1.2+u*1.6;}).P,1.4,0);
  var pan=EP(cx,ty-14,r,r*0.3);var rim=[[cx-r,ty-14],[cx-r+2,ty-6]].concat(arc(cx,ty-6,r-2,(r-2)*0.3,PI,0)).concat([[cx+r,ty-14]]);LY(s,sol,pan,0);LY(s,sol,rim,1.6,90);
  var hd=[[cx-f*r,ty-14],[cx-f*(r+64),ty-22]];LY(s,sol,tube(hd,function(u){return u>0.4?4:2;}).P,1.8,0);
  var px=150+f*RR(R,62,74);var plate=EP(px,ty-2,44,9);var fold=[[px-30,ty-6],[px+6,ty-28],[px+30,ty-8]];var fold2=[[px-24,ty-14],[px+10,ty-34],[px+30,ty-16]];LY(s,sol,fold,0);clipIn(s,[zz(px-30,px+30,ty-30,ty-6,3)],fold);LY(s,sol,fold2,0);
  var lm=[px+f*30,ty-22];LY(s,sol,arc(lm[0],lm[1],10,10,0,PI).concat([[lm[0]-10,lm[1]]]),0);LY(s,sol,EP(px,ty-4,34,6),0);LY(s,sol,plate,0);
  return onTable(s,R,ty,sol);});

S('Star fruit slices',['Five Points, Cut Across','Carambola','Waxy and Ridged','Stars on the Board','Tart Before Ripe'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,148,154);
  var wx=150-f*RR(R,40,54),wy=ty-22;var whole=blob([[wx-54,wy+4],[wx-40,wy-16],[wx,wy-22],[wx+42,wy-14],[wx+56,wy+2],[wx+40,wy+16],[wx,wy+18],[wx-40,wy+14]],4);
  var rid=[wave(wx-50,wx+52,wy-6,3,52,0),wave(wx-48,wx+50,wy+6,3,52,1)];var o=sol.slice();clipIn(s,rid.concat([zz(wx-54,wx+56,wy+8,wy+18,2)]),whole,o);LY(s,sol,whole,0);LY(s,sol,tube([[wx-f*54,wy],[wx-f*62,wy-6]],function(){return 1.4;}).P,0);
  var sl=[[150+f*22,ty+10,27],[150+f*74,ty+4,25],[150+f*118,ty+16,24],[150+f*56,ty+30,23]];sl.forEach(function(q){var x=q[0],y=q[1],r=q[2],a0=R()*TAU;var P=[],I=[];for(var k=0;k<5;k++){var a=a0+k*TAU/5;A(P,quad([x+Math.cos(a-0.63)*r*0.45,y+Math.sin(a-0.63)*r*0.45*0.5],[x+Math.cos(a)*r*0.75,y+Math.sin(a)*r*0.75*0.5],[x+Math.cos(a)*r,y+Math.sin(a)*r*0.5],4));A(P,quad([x+Math.cos(a)*r,y+Math.sin(a)*r*0.5],[x+Math.cos(a)*r*0.75,y+Math.sin(a)*r*0.75*0.5],[x+Math.cos(a+0.63)*r*0.45,y+Math.sin(a+0.63)*r*0.45*0.5],4).slice(1));
      I.push([[x,y],[x+Math.cos(a)*r*0.8,y+Math.sin(a)*r*0.4]]);I.push(poly(EP(x+Math.cos(a)*r*0.4,y+Math.sin(a)*r*0.2,2,1.2)));}
    var o2=sol.slice();clipIn(s,I,P,o2);LY(s,sol,P,0);var ed=P.map(function(p){return [p[0],p[1]+4];});behind(s,[ed],sol);});
  var kn=[150-f*10,ty+30];LY(s,sol,tube([[kn[0]-f*80,kn[1]+4],[kn[0]+f*0,kn[1]-2]],function(u){return u<0.45?3.4:2.4;}).P,0);
  var board=[[20,ty],[280,ty],[286,ty+40],[14,ty+40]];var o3=sol.slice();clipIn(s,[rows(14,286,ty+4,ty+40,5)],board,o3);LY(s,sol,board,0);
  return onTable(s,R,ty,sol);});

S('Sunbeams over the hills',['Light Through the Gap','Ladders of Light','After the Shower','Spire in the Beam','Evening Rays'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,116,124);
  var trees=[];for(var i=0;i<RI(R,5,6);i++){var x=RR(R,20,280),b=fy+RR(R,2,8),sz=RR(R,1.2,1.7);trees.push([x,b,sz]);}trees.sort(function(a,b){return a[0]-b[0];});
  var sp=150+f*RR(R,30,60);var spire=[[sp-5,fy+6],[sp-5,fy-30],[sp,fy-56],[sp+5,fy-30],[sp+5,fy+6]];LY(s,sol,spire,1.3,90);LY(s,sol,RP(sp-8,fy-30,sp+8,fy-26),0);
  trees.forEach(function(q){if(Math.abs(q[0]-sp)<14)return;var P=pine(q[0],q[1],q[2]);var o=sol.slice();for(var k=P.length-1;k>=1;k--){var T=P[k].slice(0,3);LY(s,sol,T,3,f*30);}});
  var near=[[4,196],[4,fy+40]].concat(curve([[4,fy+40],[80,fy+28],[150,fy+46],[220,fy+30],[296,fy+44]],8)).concat([[296,196]]);LY(s,sol,near,0);clipIn(s,hatch(near,RR(R,4.5,5.5),RR(R,15,30)*f),near);
  var nt=[];for(var x2=10;x2<290;x2+=RR(R,34,46)){var yb=interpY(near,x2);LY(s,sol,pine(x2,yb+4,RR(R,1.6,2.2))[1].slice(0,3),3,f*-30);}
  var bg=[];var ridge=[[4,fy+10]].concat(curve([[4,fy-30],[70,fy-54],[140,fy-38],[210,fy-66],[296,fy-40]],8)).concat([[296,fy+10]]);bg.push(ridge);A(bg,hatch(ridge,RR(R,6,7),RR(R,-30,-15)*f));
  var cy=RR(R,40,48),cb=[[4,4],[296,4],[296,cy]];var cx2=296;while(cx2>4){var w=RR(R,18,30);A(cb,arc(cx2-w/2,cy+RR(R,-4,4),w/2,RR(R,6,10),0,PI).slice(1));cx2-=w;}cb.push([4,cy]);bg.push(cb);A(bg,hatch(cb,RR(R,4.4,5),f*8));
  var src=[150-f*RR(R,20,60),cy+6],rays=[],d=1;for(var x=4;x<=296;x+=RR(R,9,13)){var e=[x,fy+10];if(d>0)rays.push(src,e);else rays.push(e,src);d=-d;}
  var rq=[];behind(rq,[rays],[cb]);A(bg,rq);return behind(s,bg,sol);});

S('Jay with an acorn',['Caching for Winter','Blue Flash in the Oak','One for Later','Loud in the Wood','Pink Bird, Blue Wing'],function(R){
  var s=[],sol=[],f=sgn(R),bx=150+f*RR(R,0,14),by=RR(R,136,142),sz=RR(R,36,40);
  var hc=[bx+f*sz*1.0,by-sz*1.45];var ac=[hc[0]+f*sz*0.95,hc[1]+sz*0.1];LY(s,sol,EP(ac[0],ac[1]-5,5,3.4),1,0);LY(s,sol,EP(ac[0],ac[1]+2,4.5,6),0);
  var bill=[[hc[0]+f*sz*0.3,hc[1]-3],[hc[0]+f*sz*0.9,hc[1]+1],[hc[0]+f*sz*0.3,hc[1]+5]];LY(s,sol,bill,0);eye(s,hc[0]+f*sz*0.1,hc[1]-3,2.6);
  var mous=[[hc[0]-f*2,hc[1]+4],[hc[0]+f*sz*0.15,hc[1]+12]];s.push(mous);var crest=[];for(var k=0;k<6;k++)crest.push([hc[0]-f*sz*0.4+f*k*3,hc[1]-sz*0.4],[hc[0]-f*sz*0.3+f*k*3,hc[1]-sz*0.62]);LS(s,sol,crest);
  var head=EP(hc[0],hc[1],sz*0.48,sz*0.46);LY(s,sol,head,0);
  var wing=blob([[bx+f*sz*0.6,by-sz*1.05],[bx-f*sz*0.4,by-sz*1.2],[bx-f*sz*1.6,by-sz*0.7],[bx-f*sz*0.6,by-sz*0.2],[bx+f*sz*0.4,by-sz*0.4]],4);
  var patch=[[bx+f*sz*0.3,by-sz*1.05],[bx-f*sz*0.15,by-sz*1.12],[bx-f*sz*0.05,by-sz*0.8],[bx+f*sz*0.35,by-sz*0.8]];var o=sol.slice();bars(s,patch,R,2.2,0);s.push(poly(patch));
  clipIn(s,[zz(bx-f*sz*1.6,bx-f*sz*0.6,by-sz*1.2,by-sz*0.2,2.2)],wing,[patch]);LY(s,sol,wing,0);
  var tail=[[bx-f*sz*1.2,by-sz*0.6],[bx-f*sz*2.6,by-sz*0.2],[bx-f*sz*2.5,by+sz*0.1],[bx-f*sz*1.1,by-sz*0.2]];LY(s,sol,tail,1.6,90);
  var body=blob([[bx+f*sz*0.9,by-sz*1.1],[bx,by-sz*1.25],[bx-f*sz*1.3,by-sz*0.75],[bx-f*sz*0.6,by-sz*0.05],[bx+f*sz*0.6,by-sz*0.2],[bx+f*sz*1.1,by-sz*0.7]],4);LY(s,sol,body,0);
  [[0.0,0.3],[0.45,0.5]].forEach(function(q){var x=bx+f*sz*q[0];LS(s,sol,[[x,by-sz*0.2],[x+f*2,by+2],[x+f*8,by+2]]);});
  var br=curve([[4,by+RR(R,6,12)],[90,by+4],[200,by+2],[296,by-RR(R,10,20)]],8);var B=tube(br,function(u){return 5-u*2.4;});
  var lv=[];for(var i=0;i<4;i++){var p=br[Math.floor((0.1+i*0.25)*(br.length-1))],e=[p[0]+RR(R,-20,20),p[1]+RR(R,18,30)];var L=oakLf(p,e,RR(R,8,10));var o2=sol.slice();clipIn(s,[[p,e]],L,o2);LY(s,sol,L,0);}
  LY(s,sol,B.P,0);clipIn(s,hatch(B.P,2.4,8),B.P);
  var bg=[];var d=1,rr=[];for(var y=8;y<194;y+=RR(R,7,8.5)){if(d>0)rr.push([4,y],[296,y]);else rr.push([296,y],[4,y]);d=-d;}bg.push(rr);var tr=150-f*RR(R,90,110);bg.push(RP(tr-14,4,tr+14,196));A(bg,[zz(tr-14,tr+14,4,196,4)]);
  return behind(s,bg,sol);});

S('Sparrowhawk on a branch',['Barred and Watchful','Garden Ambush','Yellow Eye, Grey Back','Waiting by the Feeder','Long Tail, Short Wings'],function(R){
  var s=[],sol=[],f=sgn(R),bx=150+f*RR(R,-14,0),by=RR(R,128,134),sz=RR(R,24,27);
  var hc=[bx+f*sz*0.15,by-sz*2.9];var bill=[[hc[0]+f*sz*0.35,hc[1]-3],[hc[0]+f*sz*0.7,hc[1]+1],[hc[0]+f*sz*0.62,hc[1]+5],[hc[0]+f*sz*0.35,hc[1]+4]];LY(s,sol,bill,1,0);
  var ey=[hc[0]+f*sz*0.15,hc[1]-2];s.push(circle(ey[0],ey[1],3.6));LY(s,sol,EP(ey[0],ey[1],1.6,1.6),0.8,0);s.push([[ey[0]-f*5,ey[1]-4],[ey[0]+f*5,ey[1]-5]]);
  var head=EP(hc[0],hc[1],sz*0.5,sz*0.48);clipIn(s,[zz(hc[0]-f*sz*0.5,hc[0]-f*sz*0.05,hc[1]-sz*0.5,hc[1]+sz*0.5,2)],head);LY(s,sol,head,0);
  var chest=blob([[bx+f*sz*0.5,by-sz*2.5],[bx+f*sz*0.85,by-sz*1.6],[bx+f*sz*0.6,by-sz*0.5],[bx,by-sz*0.2],[bx-f*sz*0.2,by-sz*1.4],[bx,by-sz*2.5]],4);
  var bar=[],d=1;for(var y=by-sz*2.3;y<by-sz*0.3;y+=3.2){var r=[];for(var x=bx-f*sz*0.2;f>0?x<bx+sz*0.9:x>bx-sz*0.9;x+=f*3)r.push([x,y+((Math.round(x/3))%2?1.2:-1.2)]);if(d<0)r.reverse();A(bar,r);d=-d;}clipIn(s,[bar],chest);LY(s,sol,chest,0);
  var wing=blob([[bx+f*sz*0.1,by-sz*2.5],[bx-f*sz*0.6,by-sz*2.2],[bx-f*sz*0.7,by-sz*1],[bx-f*sz*0.4,by-sz*0.1],[bx+f*sz*0.1,by-sz*0.9]],4);clipIn(s,[zz(bx-f*sz*0.7,bx+f*sz*0.1,by-sz*2.5,by,2.2)],wing);LY(s,sol,wing,0);
  var tail=[[bx-f*sz*0.35,by-sz*0.3],[bx-f*sz*0.05,by-sz*0.3],[bx+f*sz*0.15,by+sz*1.5],[bx-f*sz*0.55,by+sz*1.5]];var tb=[];for(var k=0;k<4;k++){var yy=by+sz*(0.05+k*0.36);tb.push(RP(bx-f*sz*0.6,yy,bx+f*sz*0.2,yy+sz*0.14));}clipIn(s,tb.map(function(P){return hatch(P,1.4,0);}).reduce(function(a,b){return a.concat(b);},[]),tail);LY(s,sol,tail,0);
  [[0.1],[0.45]].forEach(function(q){var x=bx+f*sz*q[0];LS(s,sol,[[x,by-sz*0.4],[x,by],[x+f*6,by+1],[x,by],[x-f*3,by+2]]);});
  var br=curve([[4,by+RR(R,2,8)],[100,by+2],[210,by-2],[296,by+RR(R,4,14)]],8);var B=tube(br,function(u){return 5.5-u*2.5;});LY(s,sol,B.P,0);clipIn(s,hatch(B.P,2.4,6),B.P);
  var tw=[];for(var i=0;i<3;i++){var p=br[Math.floor((0.12+i*0.3)*(br.length-1))];tw.push(curve([p,[p[0]+RR(R,-14,14),p[1]+20],[p[0]+RR(R,-24,24),p[1]+RR(R,40,56)]],5));}tw.forEach(function(t){LY(s,sol,tube(t,function(u){return 1.8-u;}).P,0);});
  var bg=[];var trunks=[];for(var x2=4+RR(R,10,30);x2<296;x2+=RR(R,50,70)){var w=RR(R,5,9);trunks.push(RP(x2-w,4,x2+w,196));}A(bg,trunks);bg.push(rows(4,296,8,194,RR(R,7,8.5)));
  var tq=trunks.map(function(P){return P;});var cut=[];behind(cut,[bg[bg.length-1]],tq);bg.pop();A(bg,cut);return behind(s,bg,sol);});

S('Little egret in a creek',['White on Brown Water','Yellow Feet Stirring','Plumes for the Season','Stillness, Then Strike','Saltmarsh Fisher'],function(R){
  var s=[],sol=[],f=sgn(R),bx=150+f*RR(R,-14,6),wy=RR(R,150,156),sz=RR(R,1,1.1);
  function E(x,y){return [bx+f*x*sz,wy+y*sz];}
  var legs=[[E(-4,-44),E(-6,-2)],[E(6,-44),E(10,-4)]];legs.forEach(function(L){LS(s,sol,L);LS(s,sol,[[L[0][0]+1.2,L[0][1]],[L[1][0]+1.2,L[1][1]]]);});
  var hc=E(40,-120);var bill=[E(44,-123),E(74,-112),E(44,-117)];LY(s,sol,bill,0);eye(s,hc[0]+f*2,hc[1]-2,1.8);var hd=EP(hc[0],hc[1],7,6);LY(s,sol,hd,0);
  var pl=[curve([E(36,-122),E(22,-118),E(10,-106)],5),curve([E(36,-120),E(20,-112),E(8,-100)],5)];pl.forEach(function(p){LS(s,sol,p);});
  var neck=tube(curve([E(36,-116),E(22,-104),E(28,-90),E(38,-82),E(26,-70)],6),function(u){return 4+u*2;});LY(s,sol,neck.P,0);
  var body=blob([E(32,-74),E(10,-80),E(-30,-70),E(-46,-60),E(-20,-48),E(16,-46),E(32,-58)],4);var plu=[];for(var k=0;k<5;k++)plu.push(curve([E(-10+k*4,-66),E(-34+k*2,-54),E(-52+k*2,-50+k)],5));clipIn(s,plu,body);LY(s,sol,body,0);
  var rf=[];var Pbody=body.map(function(p){return [p[0],2*wy-p[1]+4];});var rl=[];for(var y=wy+6;y<wy+56;y+=3.5){var xs=Pbody.filter(function(p){return Math.abs(p[1]-y)<3;}).map(function(p){return p[0];});if(xs.length){var x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs);rl.push([[x0,y],[x1,y]]);}}
  legs.forEach(function(L){rl.push([[L[1][0],wy+4],[L[0][0],2*wy-L[0][1]]]);});behind(s,rl,sol);
  var rp=[];for(var i=0;i<3;i++)rp.push(poly(EP(legs[1][1][0],wy+2,8+i*8,2+i*1.6)));behind(s,rp,sol);
  var reeds=[];for(var x=8;x<296;x+=RR(R,6,11)){if(Math.abs(x-bx)<60)continue;reeds.push(rush(x,wy-RR(R,0,4),RR(R,30,64),RR(R,-6,6)));}
  var bg=[];A(bg,reeds);bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5,6),1));var bank=wy-RR(R,20,28);bg.push([[4,bank],[296,bank]]);bg.push(rows(4,296,bank+4,wy-3,4));
  return fin(s,R,bg,sol,bank);});

// ---- batch 35 Daily Super Sketch: a cooper's workshop, an interior with no sky (type 1) ----
// standing barrel: bottom b, half-width rx at ends, bulge, height h; staves and hoops; returns body polygon
function barrelUp35(s,sol,R,cx,b,rx,h,bg,g){var ry=rx*0.26,top=b-h,L=[],Rr=[];for(var i=0;i<=16;i++){var t=i/16,y=top+h*t,w=rx+bg*Math.sin(t*PI);L.push([cx-w,y]);Rr.push([cx+w,y]);}
  var body=L.concat(arc(cx,b,rx,ry,PI,0).slice(1,-1)).concat(Rr.reverse());var st=[],d=1;for(var k=-0.85;k<=0.86;k+=0.17){var c=[];for(var j=0;j<=12;j++){var t2=j/12;c.push([cx+k*(rx+bg*Math.sin(t2*PI)),top+h*t2+ry*Math.sqrt(Math.max(0,1-k*k))*(t2>0.98?1:0)]);}if(d<0)c.reverse();A(st,c);d=-d;}
  var hp=[];[0.08,0.2,0.8,0.92].forEach(function(t){var y=top+h*t,w=rx+bg*Math.sin(t*PI);hp.push(arc(cx,y,w,w*0.26,0,PI),arc(cx,y+3,w,w*0.26,PI,0));});
  var o=sol.slice();var head=EP(cx,top,rx,ry);var hb=[];for(var q=-0.6;q<=0.61;q+=0.3)hb.push([[cx+q*rx,top-ry*Math.sqrt(1-q*q)],[cx+q*rx,top+ry*Math.sqrt(1-q*q)]]);clipIn(s,hb,head);LY(s,sol,head,0);
  var sh=g?zz(cx+rx*0.45,cx+rx+bg,top,b+ry,g):[];clipIn(s,hp.concat([st]).concat(sh.length?[sh]:[]),body,[head]);LY(s,sol,body,0);return body;}
// barrel lying on its side, head facing the viewer at (cx,cy), body running toward f
function barrelSide35(s,sol,R,cx,cy,r,Lb,f,bg){var hw=r*0.42,head=EP(cx,cy,hw,r);var hb=[];for(var q=-0.6;q<=0.61;q+=0.3)hb.push([[cx-hw*Math.sqrt(1-q*q),cy+q*r],[cx+hw*Math.sqrt(1-q*q),cy+q*r]]);hb.push(poly(EP(cx,cy+r*0.15,hw*0.18,r*0.1)));
  clipIn(s,hb,head);LY(s,sol,head,0);LY(s,sol,EP(cx,cy,hw+3,r+3),0);
  var T=[],B=[];for(var i=0;i<=14;i++){var t=i/14,x=cx+f*Lb*t,w=r+3+bg*Math.sin(t*PI)-t*4;T.push([x,cy-w]);B.push([x,cy+w]);}var body=T.concat(B.reverse());
  var st=[],d=1;for(var k=-0.8;k<=0.81;k+=0.2){var c=[];for(var j=0;j<=12;j++){var t2=j/12;c.push([cx+f*Lb*t2,cy+k*(r+3+bg*Math.sin(t2*PI)-t2*4)]);}if(d<0)c.reverse();A(st,c);d=-d;}
  var hp=[];[0.1,0.24,0.76].forEach(function(t){var x=cx+f*Lb*t,w=r+3+bg*Math.sin(t*PI)-t*4;var a=arc(x,cy,w*0.42,w,-PI/2,PI/2);if(f<0)a=a.map(function(p){return [2*x-p[0],p[1]];});hp.push(a,a.map(function(p){return [p[0]+f*3,p[1]];}));});
  clipIn(s,hp.concat([st]),body,[EP(cx,cy,hw+3,r+3)]);LY(s,sol,body,0);return body;}

MASTER={name:"Cooper's workshop",titles:['Staves, Hoops and Fire','Raising the Barrel','Oak Bent by Heat','The Cooperage at Noon','Hammer on the Driver','Tight Enough to Hold'],build:function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,150,156);
  // foreground: shavings curls on the floor
  var sv=[];for(var i=0;i<RI(R,7,9);i++){var x=RR(R,20,280),y=RR(R,fy+18,190);sv.push(spiral(x,y,0.5,RR(R,3,5),1.6).map(function(p){return [p[0],y+(p[1]-y)*0.6];}));}
  // barrel lying in the foreground
  var lx=150-f*RR(R,96,110),ly=RR(R,164,168);barrelSide35(s,sol,R,lx,ly,RR(R,24,27),RR(R,74,82),f,RR(R,5,7));
  // hammer and hoop driver leaning on it
  var hm=[lx+f*70,ly-34];LY(s,sol,rot(RP(hm[0]-12,hm[1]-5,hm[0]+12,hm[1]+5),hm[0],hm[1],f*0.3),1.2,0);LY(s,sol,tube([[hm[0],hm[1]+4],[hm[0]+f*14,ly+28]],function(){return 2;}).P,0);
  // the barrel being raised, staves splayed at the foot, with a cresset fire inside
  var rx=150+f*RR(R,4,20),rb=fy+RR(R,10,14),rh=RR(R,92,100),rt=rb-rh,rw=RR(R,24,27);
  var fl=[];for(var k=0;k<5;k++){var x2=rx-14+k*7;fl.push([x2,rb-30],[x2+3.5,rb-44-RR(R,0,14)]);}fl.push([rx+21,rb-30]);LS(s,sol,fl);
  var cres=[[rx-16,rb-30],[rx+16,rb-30],[rx+10,rb-16],[rx-10,rb-16]];LY(s,sol,cres,0);clipIn(s,[zz(rx-16,rx+16,rb-30,rb-16,4)],cres);LS(s,sol,[[rx-8,rb-16],[rx-12,rb-2]]);LS(s,sol,[[rx+8,rb-16],[rx+12,rb-2]]);
  var stv=[],P=[];var n=13;for(var j=0;j<=n;j++){var u=j/n,a=PI+u*PI;var xt=rx+Math.cos(a)*rw,xb=rx+Math.cos(a)*(rw+26+R()*4);stv.push([[xt,rt],[xb,rb]]);}
  var front=[];for(var j2=0;j2<=n;j2++){var a2=u=j2/n;var aa=u*PI;var xt2=rx-Math.cos(aa)*rw,xb2=rx-Math.cos(aa)*(rw+26),yb2=rb+Math.sin(aa)*8;front.push([[xt2,rt+Math.sin(aa)*rw*0.26],[xb2,yb2]]);}
  var raiseP=[[rx-rw,rt],[rx+rw,rt],[rx+rw+28,rb],[rx-rw-28,rb]];
  var hoopT=[arc(rx,rt+10,rw+3,(rw+3)*0.26,0,PI),arc(rx,rt+13,rw+3,(rw+3)*0.26,PI,0),arc(rx,rt+30,rw+9,(rw+9)*0.26,0,PI),arc(rx,rt+33,rw+9,(rw+9)*0.26,PI,0)];
  var o=sol.slice();var inside=[];stv.forEach(function(L){inside.push(L);});behind(s,inside,o);
  var opening=EP(rx,rt,rw,rw*0.26);LY(s,sol,opening,0);clipIn(s,front.concat(hoopT),raiseP.concat([]),[opening]);var fr=[[rx-rw,rt],[rx-rw-28,rb]].concat(arc(rx,rb,rw+28,8,PI,0).slice(1,-1)).concat([[rx+rw+28,rb],[rx+rw,rt]]);sol.push(fr);behind(s,[fr],o.concat([opening]));
  // finished barrels standing to the side
  var sx=150+f*RR(R,96,108);barrelUp35(s,sol,R,sx,fy+4,RR(R,22,25),RR(R,60,66),RR(R,5,7),2.2);barrelUp35(s,sol,R,sx+f*34,fy-6,RR(R,19,21),RR(R,52,56),RR(R,4,6),0);
  // stack of barrels on their sides against the back wall
  var bkx=150-f*RR(R,40,60),bky=fy-14;[[0,0],[1,0],[0.5,-1]].forEach(function(q){var cx=bkx+f*q[0]*40,cy=bky+q[1]*34-16;var hd=EP(cx,cy,17,17);var hb=[];for(var t=-0.6;t<=0.61;t+=0.3)hb.push([[cx-17*Math.sqrt(1-t*t),cy+t*17],[cx+17*Math.sqrt(1-t*t),cy+t*17]]);clipIn(s,hb,hd);LY(s,sol,hd,0);LY(s,sol,EP(cx,cy,20,20),0);});
  // hoops leaning on the wall
  var hx=150-f*RR(R,6,20);for(var h2=0;h2<3;h2++){LY(s,sol,EP(hx+f*h2*6,fy-40-h2*2,10,34-h2*2),0);}
  // workbench with a vise on the back wall
  var wb=150+f*RR(R,30,46);var top=RP(wb-46,fy-56,wb+46,fy-50);LY(s,sol,RP(wb+f*30-6,fy-66,wb+f*30+6,fy-56),1.2,90);LY(s,sol,top,1.4,0);[wb-40,wb+40].forEach(function(x){LY(s,sol,RP(x-3,fy-50,x+3,fy-24),0);});
  // tools hanging on pegs: adze, drawknife, croze, bucket
  var ty=RR(R,40,46),tools=[];var tx0=20,tx1=280;var pegY=ty-14;LY(s,sol,RP(tx0,pegY-3,tx1,pegY+3),1.2,0);
  var dk=[tx0+30,ty];LY(s,sol,[[dk[0]-24,dk[1]],[dk[0]+24,dk[1]],[dk[0]+20,dk[1]+6],[dk[0]-20,dk[1]+6]],1.2,0);LY(s,sol,tube([[dk[0]-24,dk[1]],[dk[0]-30,dk[1]+18]],function(){return 2.4;}).P,0);LY(s,sol,tube([[dk[0]+24,dk[1]],[dk[0]+30,dk[1]+18]],function(){return 2.4;}).P,0);LS(s,sol,[[dk[0],pegY],[dk[0]-24,dk[1]],[dk[0]+24,dk[1]],[dk[0],pegY]]);
  var ad=[tx0+90,pegY];LY(s,sol,tube([ad,[ad[0],ad[1]+56]],function(){return 2.2;}).P,0);LY(s,sol,[[ad[0]-3,ad[1]+52],[ad[0]+18,ad[1]+58],[ad[0]+20,ad[1]+64],[ad[0]-3,ad[1]+60]],1.4,0);
  var cz=[tx1-60,pegY+6];LY(s,sol,arc(cz[0],cz[1]+20,22,16,PI,TAU).concat([[cz[0]+22,cz[1]+24],[cz[0]-22,cz[1]+24]]),0);LY(s,sol,tube([[cz[0],cz[1]+24],[cz[0],cz[1]+46]],function(){return 2.6;}).P,1.4,90);
  var bu=[tx1-20,pegY+10];var bk=[[bu[0]-12,bu[1]+8],[bu[0]+12,bu[1]+8],[bu[0]+9,bu[1]+34],[bu[0]-9,bu[1]+34]];LY(s,sol,bk,0);clipIn(s,[zz(bu[0]-12,bu[0]+12,bu[1]+8,bu[1]+34,3.2)],bk);LS(s,sol,arc(bu[0],bu[1]+8,12,12,PI,TAU));
  // window high in the back wall (no sky: small panes of old glass)
  var wx=150+f*RR(R,0,20),wn=RP(wx-30,pegY+10,wx+30,pegY+58);var pn=[];for(var c=1;c<3;c++)pn.push([[wx-30+c*20,pegY+10],[wx-30+c*20,pegY+58]]);for(var r=1;r<3;r++)pn.push([[wx-30,pegY+10+r*16],[wx+30,pegY+10+r*16]]);pn.push(lattice([],wn,10).reduce(function(a,b){return a.concat(b);},[]).slice(0,0));
  clipIn(s,pn.filter(function(p){return p.length>1;}),wn);LY(s,sol,wn,0);LY(s,sol,RP(wx-34,pegY+58,wx+34,pegY+62),0);
  // roof beam and wall planks, floor
  var bg=[];bg.push(RP(4,4,296,12));A(bg,[zz(4,296,4,12,4)]);var pl=[];for(var x3=4;x3<=296;x3+=RR(R,7,8.5))pl.push([[x3,12],[x3,fy-8]]);var d2=1,ps=[];pl.forEach(function(L){if(d2<0)L.reverse();A(ps,L);d2=-d2;});bg.push(ps);
  floorS(bg,R,fy-8,RI(R,14,18));A(bg,sv);
  return behind(s,bg,sol);}};

return {number:35,startedOn:"2026-12-15",notes:NOTES35,master:MASTER||undefined,subjects:SUBJ};
})();
