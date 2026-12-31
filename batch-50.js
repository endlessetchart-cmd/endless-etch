// Endless Etch — batch 50. 48 subjects for 2026-12-30 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

// ---- batch 48 helpers ----
function f48(R){return R()<0.5?-1:1;}
function slab48(cx,cy,w,d,k){k=k||0.18;return [[cx-w,cy+d],[cx-w*(1-k),cy-d],[cx+w*(1-k),cy-d],[cx+w,cy+d]];}
function seam48(s,sol,cx,cy,r,a,g){var P=rot(EP(cx,cy,r,r*0.72),cx,cy,a);var sm=rot(arc(cx,cy-r*0.1,r*0.8,r*0.5,PI*1.1,PI*1.9),cx,cy,a);var pl=[];for(var i=0;i<0;i++){var q=sm[Math.min(sm.length-1,Math.round(i*(sm.length-1)/4))];pl.push(q,[q[0],q[1]+2],q);}
  LS(s,sol,sm.concat(pl.length?[sm[sm.length-1]]:[]));if(g)clipIn(s,[hatch(P,g,40)],rot(arc(cx,cy,r,r*0.72,0.1,PI*0.9).concat([[cx,cy]]),cx,cy,a),sol.slice());LY(s,sol,P,0);return P;}
function nodes48(s,sol,p0,p1,w,n,g){var P=strip45(p0,p1,w,w);for(var i=1;i<n;i++){var q=lerp(p0,p1,i/n),dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy),nx=-dy/L*(w+1.2),ny=dx/L*(w+1.2);LS(s,sol,[[q[0]-nx,q[1]-ny],[q[0]+nx,q[1]+ny]]);}
  if(g)stripes(s,sol,P,g,Math.atan2(p1[1]-p0[1],p1[0]-p0[0])*180/PI);LY(s,sol,P,0);return P;}
function rug48(s,sol,R,cx,y,w,d){var P=slab48(cx,y,w,d,0.08),I=slab48(cx,y,w-12,d-6,0.08);LS(s,sol,zz(cx-w+18,cx+w-18,y-d+8,y+d-8,RR(R,8,10)));LY(s,sol,I,0);LS(s,sol,OP(P));sol.push(P);
  var fr=[];for(var x=P[0][0];x<=P[3][0];x+=5)fr.push([x,y+d],[x,y+d+5],[x,y+d]);LS(s,sol,fr);return P;}
function bigLeaf48(s,sol,p0,p1,w,g,veins){var L=lens(p0,p1,w);var v=[p0];var n=veins||6,dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
  for(var i=1;i<n;i++){var c=lerp(p0,p1,i/n),c2=lerp(p0,p1,Math.min(1,(i+0.7)/n)),k=Math.sin(PI*i/n)*w*0.4;v.push(c,[c2[0]+nx*k,c2[1]+ny*k],c,[c2[0]-nx*k,c2[1]-ny*k],c);}v.push(p1);
  LS(s,sol,v);if(g)clipIn(s,[hatch(L,g,Math.atan2(dy,dx)*180/PI+60)],L,sol.slice());LY(s,sol,L,0);return L;}
function legs48(s,sol,c,w,h,sp,dir){var out=[];for(var i=0;i<3;i++){var x=c[0]+(i-1)*w*0.5;[-1,1].forEach(function(sd){var k=[x+sd*w*0.3,c[1]+sd*h*0.9],e=[x+sd*w*0.25+(i-1)*sp,c[1]+sd*h*1.9];LS(s,sol,[[x,c[1]],k,e]);});}}
// ---- batch 49 ----
SUBJ.length=0;MASTER=null;
function band49(cx,cy,rx,ry,h){return arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+h,rx,ry,PI,0));}
function pan49(s,sol,cx,cy,rx,ry,h,g){LS(s,sol,EP(cx,cy,rx*0.9,ry*0.9));LY(s,sol,EP(cx,cy,rx,ry),0);LY(s,sol,band49(cx,cy,rx,ry,h),g||2,90);}
function prof49(cx,b,prof){return vaseP(cx,b,prof);}
function flames49(x0,x1,b,h,R){var p=[[x0,b]],n=Math.max(3,Math.round((x1-x0)/9));for(var i=0;i<n;i++){var xa=x0+(x1-x0)*(i+0.5)/n,xb=x0+(x1-x0)*(i+1)/n,hh=h*RR(R,0.5,1);p.push([xa-2,b-hh*0.55],[xa+RR(R,-2,2),b-hh],[xa+2,b-hh*0.5],[xb,b]);}return p;}
function wallP49(s,R,sol,y){var t=[];A(t,planks(4,4,296,y,RR(R,11,13),true));t.push([[4,y],[296,y]]);behind(s,t,sol);}


// ---- batch 50 ----
SUBJ.length=0;MASTER=null;
// ---- batch 50 chunk A: kitchen and instruments ----
// batch 50 helpers
function cyl50(s,sol,cx,b,rx,h,g,f,grain,ryk){var ry=rx*(ryk||0.3);var top=EP(cx,b-h,rx,ry);LY(s,sol,top,0);
  var P=[[cx-rx,b-h],[cx-rx,b]].concat(arc(cx,b,rx,ry,PI,0)).concat([[cx+rx,b],[cx+rx,b-h]]);
  if(g)shX(s,sol,P,cx+f*rx*0.4,cx+f*(rx+1),g,90);if(grain)clipIn(s,[zz(cx-rx+grain/2,cx+rx,b-h,b+ry,grain)],P,sol.slice());LY(s,sol,P,0);return P;}
// flat disc in perspective with a thickness (pan, griddle, drum): returns top ellipse
function disc50(s,sol,cx,cy,rx,ry,d,g){var top=EP(cx,cy,rx,ry);LY(s,sol,top,0);var sk=arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+d,rx,ry,PI,0));LY(s,sol,sk,g||0,90);return top;}
function lat50(s,sol,P,g){var t=[];lattice(t,P,g);clipIn(s,t,P,sol.slice());}
// a stick/handle as a strip from p0 to p1 with half-width w, optional hatch
function stick50(s,sol,p0,p1,w,g){var P=strip45(p0,p1,w,w);LY(s,sol,P,g||0,Math.atan2(p1[1]-p0[1],p1[0]-p0[0])*57+70);return P;}
// burner/hob ring under a pan: grate arms plus flames
function hob50(s,sol,R,cx,y,rx){LS(s,sol,flames49(cx-rx*0.7,cx+rx*0.7,y,RR(R,8,12),R));var g=[[cx-rx,y+3],[cx+rx,y+3]];LS(s,sol,g);LS(s,sol,[[cx-rx,y+3],[cx-rx,y+9]]);LS(s,sol,[[cx+rx,y+3],[cx+rx,y+9]]);}
// a stove body: box with oven door and knobs, top at y
function stove50(s,sol,R,x0,x1,y,fy){var P=RP(x0,y,x1,fy);var door=RP(x0+10,y+20,x1-10,fy-10);LY(s,sol,rect(x0+24,y+26,x1-24,y+34).slice(0,4),0);LY(s,sol,door,0);
  for(var i=0;i<4;i++){var kx=x0+14+i*(x1-x0-28)/3;LY(s,sol,EP(kx,y+10,3.2,3.2),0);}LS(s,sol,[[x0,y+18],[x1,y+18]]);shX(s,sol,P,x1-12,x1,2,90);LY(s,sol,P,0);return P;}

S('Usu and kine for mochi',['New Year Pounding','Steam and Thump','Rice Becomes Moon','Turn, Strike, Turn','The Morning Before the First'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,146,152);
  var ux=150-f*RR(R,22,34),ub=RR(R,176,182),uw=RR(R,52,58),uh=RR(R,50,58);
  // kine: mallet head hovering above the mortar, long handle up and away
  var b=-RR(R,0.38,0.5),dir=[f*Math.cos(b),Math.sin(b)],ax=[-dir[1],dir[0]];var hc=[ux+f*RR(R,6,16),ub-uh-uw*0.3-RR(R,34,44)];
  var h0=[hc[0]-ax[0]*24,hc[1]-ax[1]*24],h1=[hc[0]+ax[0]*24,hc[1]+ax[1]*24];var head=strip45(h0,h1,12,12);
  var hb=[];[0.18,0.82].forEach(function(t){var c=lerp(h0,h1,t);hb.push([[c[0]+dir[0]*12,c[1]+dir[1]*12],[c[0]-dir[0]*12,c[1]-dir[1]*12]]);});hb.forEach(function(st){LS(s,sol,st);});
  clipIn(s,[hatch(head,1.8,Math.atan2(ax[1],ax[0])*57+90)],strip45(lerp(h0,h1,0.18),lerp(h0,h1,0.82),12,12),sol.slice());LY(s,sol,head,0);
  LY(s,sol,strip45(hc,[hc[0]+dir[0]*130,hc[1]+dir[1]*130],3.2,3.6),1.4,0);
  // mochi mound in the bowl, then the mortar with hoops and grain
  var mo=arc(ux,ub-uh,uw*0.72,RR(R,14,18),PI,TAU);LS(s,sol,quad([ux-uw*0.3,ub-uh-8],[ux,ub-uh-14],[ux+uw*0.35,ub-uh-7],8));LY(s,sol,mo,0);
  LS(s,sol,EP(ux,ub-uh,uw*0.82,uw*0.82*0.3));
  [0.25,0.7].forEach(function(t){LS(s,sol,arc(ux,ub-uh*(1-t),uw,uw*0.3,0,PI));LS(s,sol,arc(ux,ub-uh*(1-t)+3,uw,uw*0.3,0,PI));});
  cyl50(s,sol,ux,ub,uw,uh,2,f,RR(R,8,10));
  // a tub of water with a ladle, and a tray of finished mochi
  var wx=ux+f*RR(R,88,100),wb=RR(R,180,186);LS(s,sol,strip45([wx-f*4,wb-26],[wx-f*40,wb-60],2,2));var wt=EP(wx,wb-22,20,6);LY(s,sol,EP(wx,wb-22,16,4.5),0);LS(s,sol,rows(wx-14,wx+14,wb-24,wb-21,1.6));cyl50(s,sol,wx,wb,20,22,1.8,f,7);
  var tx=ux-f*RR(R,88,100),tb=RR(R,184,188),n=RI(R,4,6);for(var i=0;i<n;i++){var bx=tx-28+i*56/(n-1)+RR(R,-2,2),by=tb-8-(i%2)*6;LY(s,sol,arc(bx,by,8,6,PI,TAU).concat([[bx+8,by+1],[bx-8,by+1]]),0);}
  LY(s,sol,slab48(tx,tb,40,5,0.1),1.6,0);
  room46(s,sol,R,fy);return s;});

S('Injera on a clay mitad',['Eyes in the Batter','One Pour, One Circle','Teff and Patience','Lid Down, Steam Up','Supper for the Whole Table'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,150,156);
  var cx=150+f*RR(R,-14,-4),cy=RR(R,112,118),rx=RR(R,104,112),ry=rx*0.25;
  // woven lid leaning at the side
  var lx=cx+f*RR(R,108,118),ly=cy-6;var lid=arc(lx,ly+30,30,52,PI,TAU).concat([[lx+30,ly+34],[lx-30,ly+34]]);var lt=rot(lid,lx,ly+30,f*0.18);
  var wv=[];for(var k=0;k<7;k++)wv.push(arc(lx,ly+30,30-k*4.2,52-k*7.4,PI,TAU));clipIn(s,wv.map(function(st){return rot(st,lx,ly+30,f*0.18);}),lt,sol.slice());LY(s,sol,lt,0);
  // the injera itself: spongy rows with pores
  var inj=EP(cx,cy,rx*0.86,ry*0.86);for(var p=0;p<RI(R,9,13);p++){var a=R()*TAU,rr=Math.sqrt(R())*0.75;LS(s,sol,EP(cx+Math.cos(a)*rx*0.86*rr,cy+Math.sin(a)*ry*0.86*rr,RR(R,1.4,2.4),RR(R,0.8,1.2)));}
  clipIn(s,[waterS(R,cx-rx,cx+rx,cy-ry,cy+ry,2.8,0.6)],inj,sol.slice());LY(s,sol,inj,0);
  disc50(s,sol,cx,cy,rx,ry,7,1.6);
  // the clay stand with a fire mouth
  var st=[[cx-rx*0.86,cy+ry*0.6],[cx+rx*0.86,cy+ry*0.6],[cx+rx*0.92,gy+6],[cx-rx*0.92,gy+6]];var mouth=arc(cx,gy+6,30,26,PI,TAU);
  LS(s,sol,flames49(cx-24,cx+24,gy+6,20,R));LY(s,sol,mouth.concat([[cx+30,gy+6]]),0);
  var lg=[];for(var k2=0;k2<2;k2++)lg.push(strip45([cx-36+k2*40,gy+12],[cx-6+k2*40,gy+2],3,3));lg.forEach(function(P){LY(s,sol,P,1.2,0);});
  clipIn(s,[brickS(cx-rx,cy+ry,cx+rx,gy+6,RR(R,18,22),8)],st,sol.slice());LY(s,sol,st,0);
  // a basket of rolled injera on the other side
  var bx=cx-f*RR(R,112,120),bb=gy+RR(R,26,32);for(var r=0;r<3;r++){var rx2=bx-18+r*18,ry2=bb-26;LY(s,sol,EP(rx2+f*12,ry2,4,7),0);LY(s,sol,RP(rx2-12,ry2-7,rx2+12,ry2+7),0);}
  var bk=[[bx-30,bb-20],[bx+30,bb-20],[bx+24,bb],[bx-24,bb]];lat50(s,sol,bk,5);LY(s,sol,bk,0);
  var bg=[];gnd(bg,R,gy+6,RR(R,4,4.6));behind(s,bg,sol);var w=[];A(w,planks(4,4,296,gy+6,RR(R,10,13),true));behind(s,w,sol);return s;});

S('Arepas on a budare',['Corn Rounds, Charred','Breakfast in Caracas Light','Tap Them, Hear Them Hollow','Six on the Iron','Masa in the Palm'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,150,156);
  var cx=150-f*RR(R,24,36),cy=ty-RR(R,22,26),rx=RR(R,82,88),ry=rx*0.28;
  var n=RI(R,5,6),pos=[[-44,-4],[-10,-10],[26,-6],[-28,8],[10,6],[46,6]];for(var i=0;i<n;i++){var q=pos[i],ax=cx+q[0]*f,ay=cy+q[1]-4;var top=EP(ax,ay,15,5);
    LS(s,sol,[[ax-6,ay-1],[ax-2,ay+1]]);LS(s,sol,[[ax+3,ay-2],[ax+7,ay]]);LY(s,sol,top,0);LY(s,sol,band49(ax,ay,15,5,5),i%2?1.4:0,f*70);}
  disc50(s,sol,cx,cy,rx,ry,5,1.6);LY(s,sol,strip45([cx+f*rx*0.96,cy],[cx+f*(rx+40),cy-12],4,3),1.6,90);hob50(s,sol,R,cx,cy+ry+6,rx*0.6);
  // a plate stacked with arepas, one split and filled
  var px=150+f*RR(R,82,90),pb=ty+RR(R,8,12);var sp=[px,pb-30];LY(s,sol,EP(sp[0],sp[1],17,5.5),0);var fill=[[sp[0]-15,sp[1]+5],[sp[0]+15,sp[1]+5],[sp[0]+13,sp[1]+10],[sp[0]-13,sp[1]+10]];LS(s,sol,zz(sp[0]-14,sp[0]+14,sp[1]+5,sp[1]+10,2.4));LY(s,sol,fill,0);
  LY(s,sol,band49(sp[0],sp[1],17,5.5,4),0);LY(s,sol,band49(sp[0],sp[1]+10,17,5.5,4),1.3,60);for(var k=0;k<2;k++){LY(s,sol,EP(px+(k?8:-8),pb-14+k*4,17,5.5),0);LY(s,sol,band49(px+(k?8:-8),pb-14+k*4,17,5.5,5),1.3,60);}
  plateS(s,sol,px,pb,34);
  // a bowl of masa and a block of white cheese
  var mx=150+f*RR(R,38,46),mb=ty+RR(R,26,30);LY(s,sol,arc(mx,mb-14,22,9,PI,TAU).concat([[mx+22,mb-14]]),0);dish45(s,sol,mx,mb-14,24,6,14,2);
  var cb=[150+f*RR(R,110,120),ty+RR(R,30,34)];box44(s,sol,cb[0]-16,cb[1]-16,cb[0]+16,cb[1],8,1.6,90);
  wallT(s,R,ty,sol);return s;});

S('Stroopwafel iron on a hob',['Syrup Between Waffles','Pressed in a Grid','Cut While Still Warm','A Market Morning, Gouda','Lid Over the Cup'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,148,154);
  // open iron: lower plate with grid, upper plate swung up behind, two long handles
  var cx=150-f*RR(R,30,40),cy=ty-RR(R,26,30),r=RR(R,46,50);
  var low=EP(cx,cy,r,r*0.34);var wf=EP(cx,cy,r*0.62,r*0.62*0.34);lat50(s,sol,wf,5);LY(s,sol,wf,0);LS(s,sol,EP(cx,cy,r*0.66,r*0.66*0.34));
  clipIn(s,[hatch(low,4.5,f*15)],low,sol.slice());LY(s,sol,low,0);LY(s,sol,band49(cx,cy,r,r*0.34,6),1.6,90);
  var up=EP(cx,cy-r*0.9,r,r*0.82),uw=EP(cx,cy-r*0.9,r*0.62,r*0.5);lat50(s,sol,uw,5.2);LY(s,sol,uw,0);LY(s,sol,up,0);
  LY(s,sol,strip45([cx+f*r*0.95,cy],[cx+f*(r+70),cy+6],3,3),1.4,90);LY(s,sol,strip45([cx+f*r*0.9,cy-r*1.1],[cx+f*(r+64),cy-r*1.5],3,3),1.4,90);
  LS(s,sol,[[cx-f*r,cy-1],[cx-f*(r+6),cy-r*0.8]]);hob50(s,sol,R,cx,cy+r*0.34+7,r*0.7);
  // a stack of finished stroopwafels and one held over a cup
  var sx=150+f*RR(R,82,92),sb=ty+RR(R,10,14),nn=RI(R,5,7);var top=sb-nn*5;var tw=EP(sx,top,26,8);lat50(s,sol,tw,5.5);LY(s,sol,tw,0);
  for(var k=0;k<nn;k++){LY(s,sol,band49(sx,top+k*5,26,8,5),0);}plateS(s,sol,sx,sb+2,38);
  var mx=150+f*RR(R,30,40),mb=ty+RR(R,22,28);var lidW=EP(mx,mb-42,24,7);lat50(s,sol,lidW,5.5);LY(s,sol,lidW,0);LY(s,sol,band49(mx,mb-42,24,7,3),0);LS(s,sol,steam(mx-8,mb-50,20,0));
  var cup=[[mx-16,mb-38],[mx+16,mb-38],[mx+13,mb],[mx-13,mb]];sh47(s,sol,cup,f,0.35,1.8,90);LY(s,sol,cup,0);LS(s,sol,arc(mx+f*16,mb-22,8,10,-PI/2,PI/2).map(function(p){return [mx+f*(p[0]-mx),p[1]];}));
  wallT(s,R,ty,sol);return s;});

S('Takoyaki pan with picks',['Turn at the Right Moment','Twenty Little Suns','Osaka Street Night','Flip, Flip, Flip','Batter to Spheres'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,150,156);
  // cast pan seen from above at an angle: rows of wells, some with balls
  var cx=150-f*RR(R,20,30),cy=ty-RR(R,28,34),w=RR(R,80,86),d=RR(R,30,34);
  var cols=6,rowsN=3,full=RI(R,10,14),cnt=0;for(var j=0;j<rowsN;j++)for(var i=0;i<cols;i++){var u=(i+0.5)/cols*2-1,v=(j+0.5)/rowsN*2-1,k=0.9+0.12*v;var x=cx+u*w*k*0.95,y=cy+v*d*0.85;
    var hr=w/cols*0.78*k,vr=d/rowsN*0.62;if(R()<0.72&&cnt<full){cnt++;var ball=EP(x,y-vr*0.5,hr*0.95,hr*0.82);LS(s,sol,spiral(x+hr*0.2,y-vr*0.4,0.6,hr*0.7,2,0));LY(s,sol,ball,0);}
    else LS(s,sol,arc(x,y,hr*0.8,vr*0.7,PI*1.05,PI*1.95));LY(s,sol,EP(x,y,hr,vr),0);}
  var top=slab48(cx,cy,w+8,d+6,0.1);clipIn(s,[hatch(top,3.4,f*20)],top,sol.slice());LY(s,sol,top,0);var fr=[[cx-w-8,cy+d+6],[cx+w+8,cy+d+6],[cx+w+8,cy+d+12],[cx-w-8,cy+d+12]];LY(s,sol,fr,1.5,90);
  LY(s,sol,strip45([cx+f*(w+8),cy+d+8],[cx+f*(w+50),cy+d+2],3,3),1.4,0);
  // two picks in the air, a boat of finished balls with sauce and flakes
  LS(s,sol,[[cx-f*10,cy-6],[cx+f*20,cy-60]]);LS(s,sol,[[cx-f*2,cy-4],[cx+f*36,cy-54]]);
  var bx=150+f*RR(R,92,102),bb=ty+RR(R,20,26);for(var m=0;m<4;m++){var mx=bx-18+m*12,my=bb-12-(m%2)*4;LY(s,sol,EP(mx,my,7,6),0);}
  LS(s,sol,wave(bx-24,bx+20,bb-17,2,8,0));var boat=[[bx-34,bb-10],[bx+34,bb-10],[bx+26,bb],[bx-26,bb]];LY(s,sol,boat,1.6,90);
  LS(s,sol,[[bx+f*8,bb-14],[bx+f*30,bb-40]]);
  wallT(s,R,ty,sol);return s;});

S('Molinillo in a chocolate pot',['Froth Before Pouring','Rubbed Between the Palms','Oaxaca at Breakfast','Rings That Rattle','Cacao and Cinnamon'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,150,156);
  var px=150-f*RR(R,24,34),pb=ty+RR(R,16,20);
  // the whisk: turned handle with loose rings, rising from the pot mouth
  var top=[px+f*RR(R,14,20),pb-RR(R,150,160)],mid=[px+f*4,pb-96];var axd=[mid[0]-top[0],mid[1]-top[1]],L=Math.hypot(axd[0],axd[1]);
  var hp=prof45(top,mid,function(t){return 4.5+2.4*Math.abs(Math.sin(t*PI*4))+(t<0.1?2.5:0);},30);LY(s,sol,hp,1.3,0);
  var ringC=lerp(top,mid,1.06);LY(s,sol,EP(ringC[0],ringC[1]+4,12,4),0);LY(s,sol,band49(ringC[0],ringC[1]+4,12,4,7),1.3,80);LY(s,sol,EP(ringC[0],ringC[1]-6,9,3),0);
  // the pot: round clay belly, tall neck, a handle loop
  var pot=vaseP(px,pb,[[0,30],[14,46],[36,50],[56,42],[70,28],[86,24],[94,28]]);var neck=EP(px,pb-94,28,7);LY(s,sol,neck,0);
  var dec=[];for(var k=0;k<14;k++){var x=px-40+k*6;dec.push([x,pb-50],[x+3,pb-56]);}LS(s,sol,dec.concat([[px+44,pb-50]]));LS(s,sol,[[px-48,pb-60],[px+48,pb-60]]);
  sh47(s,sol,pot,f,0.32,1.8,90);LY(s,sol,pot,0);
  LY(s,sol,arc(px-f*52,pb-60,14,18,PI/2,1.5*PI).map(function(p){return [px+f*(p[0]-px),p[1]];}).concat([[px-f*44,pb-80],[px-f*44,pb-46]]),0);
  // cups with froth, chocolate tablet and cinnamon sticks
  var c1=150+f*RR(R,56,64),cb=ty+RR(R,18,22);LY(s,sol,scallop(c1,cb-34,18,5,10,0.15).slice(0,-1),0);var cp=[[c1-20,cb-34],[c1+20,cb-34],[c1+12,cb],[c1-12,cb]];sh47(s,sol,cp,f,0.3,1.8,90);LY(s,sol,cp,0);
  var c2=150+f*RR(R,20,26),cb2=ty+RR(R,30,34);LY(s,sol,EP(c2,cb2-26,15,4),0);var cq=[[c2-15,cb2-26],[c2+15,cb2-26],[c2+10,cb2],[c2-10,cb2]];LY(s,sol,cq,1.6,f*40);
  var cl=[[px-f*70,ty+6],[px-f*20,ty+2],[px+f*10,ty+30],[px-f*64,ty+38]];clipIn(s,[hatch(cl,3,f*80),hatch(cl,3,f*-10)],cl,sol.slice());LY(s,sol,cl,0);
  var tb=[150+f*RR(R,104,112),ty+RR(R,26,30)];var T=slab48(tb[0],tb[1]-6,26,7,0.15);LS(s,sol,[[tb[0]-12,tb[1]-13],[tb[0]-17,tb[1]+1]]);LS(s,sol,[[tb[0]+5,tb[1]-13],[tb[0]+5,tb[1]+1]]);LS(s,sol,[[tb[0]-23,tb[1]-6],[tb[0]+24,tb[1]-6]]);LY(s,sol,T,0);LY(s,sol,[[tb[0]-26,tb[1]+1],[tb[0]+26,tb[1]+1],[tb[0]+26,tb[1]+5],[tb[0]-26,tb[1]+5]],1.2,90);
  for(var c=0;c<2;c++)LY(s,sol,strip45([tb[0]-30+c*6,tb[1]-18-c*3],[tb[0]+20+c*6,tb[1]-26-c*3],2,2),1.2,0);
  wallT(s,R,ty,sol);return s;});

S('Couscoussier on a stove',['Steamed Three Times','Friday Couscous','Grain Above, Broth Below','Lid Rattling Softly','Seven Vegetables'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,176,182),sy=RR(R,108,114);
  var cx=150-f*RR(R,30,40);
  // steam from the domed lid, then lid, steamer basket with holes, the pot below
  for(var k=0;k<3;k++)LS(s,sol,steam(cx-14+k*14,sy-82,RR(R,22,30),k));
  var lb=sy-54;LY(s,sol,EP(cx,lb-24,5,3),0);LY(s,sol,arc(cx,lb,30,24,PI,TAU).concat([[cx+30,lb]]),0);LS(s,sol,arc(cx,lb,30,24,1.55*PI,1.85*PI));
  var bt=EP(cx,lb,32,8);LY(s,sol,bt,0);var bs=[[cx-32,lb],[cx+32,lb],[cx+28,lb+26],[cx-28,lb+26]];
  var holes=[];for(var r=0;r<2;r++)for(var i=0;i<6;i++){var hx=cx-20+i*8+(r%2)*3,hy=lb+8+r*9;holes.push([hx,hy]);}var hz=[];holes.forEach(function(h){hz.push([h[0]-1.4,h[1]],[h[0]+1.4,h[1]]);});LS(s,sol,hz);
  sh47(s,sol,bs,f,0.3,1.8,90);LY(s,sol,bs,0);LS(s,sol,[[cx-34,lb+26],[cx+34,lb+26]]);
  var pot=[[cx-30,lb+26]].concat(arc(cx,lb+40,42,22,1.3*PI,TAU+0.15*PI).slice(0)).concat([]);var pb=sy-2;
  var P=[[cx-28,lb+28],[cx+28,lb+28],[cx+44,lb+40],[cx+44,pb-8]].concat(arc(cx,pb-8,44,10,0,PI)).concat([[cx-44,lb+40]]);LY(s,sol,EP(cx+44,lb+46,6,4),0);LY(s,sol,EP(cx-44,lb+46,6,4),0);
  sh47(s,sol,P,f,0.3,1.8,90);LY(s,sol,P,0);hob50(s,sol,R,cx,pb+2,34);
  stove50(s,sol,R,cx-74,cx+74,sy+6,fy);
  // a big dish of couscous with vegetables on the counter beside the stove
  var dx=150+f*RR(R,82,92),dy=sy-6;var mound=arc(dx,dy,44,24,PI,TAU);for(var v=0;v<5;v++){var vx=dx-28+v*14,vy=dy-10-Math.sin(v/4*PI)*10;LY(s,sol,lens([vx-6,vy],[vx+6,vy-4],3),0);}
  clipIn(s,[zz(dx-44,dx+44,dy-26,dy,2.6)],mound.concat([[dx+44,dy]]),sol.slice());LY(s,sol,mound.concat([[dx+44,dy]]),0);dish45(s,sol,dx,dy,52,9,10,2);
  var ct=RP(cx+f*76,sy+6,cx+f*240,sy+12);LY(s,sol,f>0?ct:RP(cx-240,sy+6,cx-76,sy+12),1.6,0);
  room46(s,sol,R,fy);return s;});

S('Cherry stoner with a bowl',['Stained Fingers, Clean Pits','Clack, Drop, Clack','Before the Clafoutis','Morello Season','Stones in the Saucer'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,148,154);
  // the stoner: cast body on three legs, hopper on top, plunger and spring, chute to a bowl
  var cx=150-f*RR(R,30,40),cb=ty+RR(R,12,16);var hop=[[cx-30,cb-108],[cx+30,cb-108],[cx+10,cb-82],[cx-10,cb-82]];
  for(var c=0;c<5;c++){var hx=cx-20+c*10,hy=cb-112-(c%2)*5;LS(s,sol,quad([hx,hy-6],[hx+4,hy-16],[hx+9,hy-22],6));LY(s,sol,EP(hx,hy,5.5,5),0);}
  LS(s,sol,zz(cx-24,cx+24,cb-106,cb-90,4));LY(s,sol,hop,0);var plg=[cx+f*16,cb-80];LY(s,sol,EP(plg[0],plg[1]-44,7,4),0);LY(s,sol,RP(plg[0]-2,plg[1]-42,plg[0]+2,plg[1]),0);
  var spr=[];for(var k=0;k<10;k++)spr.push([plg[0]+(k%2?6:-6),plg[1]-36+k*3.4]);LS(s,sol,spr);
  var body=blob([[cx-16,cb-82],[cx+22,cb-82],[cx+24,cb-56],[cx+12,cb-44],[cx-14,cb-44],[cx-20,cb-60]],5);LY(s,sol,body,1.6,f*60);
  var ch=[[cx-f*12,cb-50],[cx-f*44,cb-26],[cx-f*36,cb-20],[cx-f*4,cb-44]];LY(s,sol,ch,0);
  [[-16,0],[0,0],[20,0]].forEach(function(o,i){LY(s,sol,strip45([cx+o[0]*0.6,cb-46],[cx+o[0],cb-2],2.4,2),0);});LY(s,sol,EP(cx,cb,30,6),0);
  // bowl of stoned cherries under the chute; a dish of whole ones; pits in a saucer
  var bx=cx-f*RR(R,52,58),bb=ty+RR(R,26,30);for(var i=0;i<6;i++){var x=bx-22+i*9,y=bb-26-(i%2)*4;LY(s,sol,EP(x,y,5,4.5),0);}var bowl=arc(bx,bb-24,32,22,0,PI).concat([[bx-32,bb-24]]);LY(s,sol,EP(bx,bb-24,32,7),0);sh47(s,sol,bowl,-f,0.3,1.8,90);LY(s,sol,bowl,0);
  var dx=150+f*RR(R,68,78),db=ty+RR(R,16,22);for(var j=0;j<9;j++){var a=j/9*TAU,rr=j%3*7;var x2=dx+Math.cos(a)*rr*1.6,y2=db-12+Math.sin(a)*rr*0.5-(j%2)*3;LS(s,sol,quad([x2,y2-5],[x2+3,y2-14],[x2+8,y2-20],6));LY(s,sol,EP(x2,y2,5.5,5),j%3?0:1.2,40);}dish45(s,sol,dx,db-8,34,8,8,1.8);
  var sx=150+f*RR(R,118,126),sb=ty+RR(R,30,34);for(var p=0;p<5;p++)LY(s,sol,EP(sx-8+p*4,sb-5-(p%2)*2,2.4,1.8),0);plateS(s,sol,sx,sb,18);
  wallT(s,R,ty,sol);return s;});

S('Apple parer with a crank',['Peel in One Ribbon','Turn the Handle Slowly','Pie for Sunday','A Clamp on the Table','Spiral of Skin'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,138,144);
  var gx=150-f*RR(R,30,40),gy=ty-RR(R,44,50),gr=RR(R,26,30);
  // apple on the fork with the blade arm, then the big gear wheel and crank
  var ax=gx+f*RR(R,62,70),ay=gy+4;var ap=EP(ax,ay,20,19);LS(s,sol,[[ax,ay-19],[ax+f*2,ay-26]]);LS(s,sol,arc(ax,ay,20,19,-0.9,0.9).map(function(p){return [ax+f*(p[0]-ax)*0.5,p[1]];}));
  var peel=[];for(var t=0;t<=1;t+=0.02){var yy=ay+18+t*70,xx=ax+f*(10*Math.sin(t*16)+t*30);peel.push([xx,yy]);}var pl=tube(peel,function(u){return 2.6*(1-u*0.3);}).P;LY(s,sol,pl,0);
  LY(s,sol,strip45([ax+f*16,ay+10],[ax+f*48,ay+30],2,2),0);clipIn(s,[hatch(ap,1.6,f*60)],arc(ax,ay,20,19,-PI/2,PI/2).map(function(p){return [ax+f*(p[0]-ax),p[1]];}).concat([[ax+f*6,ay+19],[ax+f*6,ay-19]]),sol.slice());LY(s,sol,ap,0);
  LY(s,sol,strip45([gx,gy],[ax-f*20,ay],3,3),1.4,90);
  var G=gearP(gx,gy,gr,16,3,0);LY(s,sol,EP(gx,gy,5,5),0);for(var k=0;k<4;k++){var a=k*PI/2+0.3;LS(s,sol,[[gx+5*Math.cos(a),gy+5*Math.sin(a)],[gx+(gr-6)*Math.cos(a),gy+(gr-6)*Math.sin(a)]]);}LS(s,sol,circle(gx,gy,gr-6));clipIn(s,[hatch(G,1.8,45)],G,sol.concat([EP(gx,gy,gr-6,gr-6)]));LY(s,sol,G,0);
  var cr=[gx-f*6,gy+gr+30];LY(s,sol,EP(cr[0]-f*14,cr[1]+2,6,8),1.2,0);LY(s,sol,strip45([gx,gy],cr,2.6,2.6),0);
  // the cast frame and clamp on the table edge
  var fr=[[gx-12,gy+10],[gx+12,gy+10],[gx+16,ty+4],[gx-16,ty+4]];LY(s,sol,fr,1.8,f*50);var cl=[[gx-14,ty+8],[gx+14,ty+8],[gx+14,ty+30],[gx-14,ty+30]];LY(s,sol,cl,0);LY(s,sol,strip45([gx,ty+30],[gx,ty+48],2,2),0);LY(s,sol,strip45([gx-12,ty+48],[gx+12,ty+48],2.4,2.4),0);
  // bowl of peeled apples, peels on the table
  var bx=150+f*RR(R,94,104),bb=ty+RR(R,10,14);for(var i=0;i<3;i++){var x=bx-16+i*16,y=bb-24-(i%2)*6;LY(s,sol,EP(x,y,10,9),0);}var bowl=arc(bx,bb-20,34,22,0,PI).concat([[bx-34,bb-20]]);LY(s,sol,EP(bx,bb-20,34,7),0);sh47(s,sol,bowl,f,0.3,1.8,90);LY(s,sol,bowl,0);
  var pd=[150-f*RR(R,112,120),ty+RR(R,24,28)];var pt=EP(pd[0],pd[1]-8,30,8);lat50(s,sol,pt,5);LY(s,sol,pt,0);LY(s,sol,band49(pd[0],pd[1]-8,30,8,8),1.4,90);
  var la=[gx-f*RR(R,46,54),ty+RR(R,20,24)];LS(s,sol,[[la[0],la[1]-13],[la[0]+f*3,la[1]-19]]);fruit46(s,sol,la[0],la[1],13,12,1.4,f,60);
  LS(s,sol,curve([[gx-f*60,ty+8],[gx-f*50,ty+2],[gx-f*36,ty+8],[gx-f*26,ty+3]],5));
  wallT(s,R,ty,sol);return s;});

S('Nutmeg grater and nutmegs',['Grated Over the Cup','Seed of the Spice Islands','Mace Like Red Lace','A Pinch for the Custard','Winter Pantry Corner'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,146,152);
  // the curved grater on its tin box, a nutmeg half-grated against it
  var gx=150-f*RR(R,34,44),gb=ty+RR(R,16,20),gh=RR(R,100,110);var nx=gx+f*4,ny=gb-gh*0.6;var nut=EP(nx+f*22,ny,15,12);LS(s,sol,coilS(nx+f*22,ny,1,11,0.8,2.2));LY(s,sol,nut,0);
  LY(s,sol,EP(gx,gb-gh,9,6),0);var G=[[gx-26,gb-gh+8],[gx+26,gb-gh+8],[gx+30,gb-14],[gx-30,gb-14]];var pr=[];for(var r=0;r<14;r++){var y=gb-gh+14+r*6;var xs=[];for(var x=gx-24+(r%2)*3;x<gx+24;x+=6)xs.push([x-1.3,y],[x+1.3,y-2],[x+1.3,y]);if(r%2)xs.reverse();A(pr,xs);}LS(s,sol,pr);
  LY(s,sol,G,0);LY(s,sol,[[gx-30,gb-14],[gx+30,gb-14],[gx+30,gb],[gx-30,gb]],1.6,90);LY(s,sol,arc(gx,gb-gh+8,26,14,PI,TAU).concat([[gx+26,gb-gh+8]]),0);
  // a jar of whole nutmegs, one split showing mace, a cup of custard with a dusting
  var jx=150+f*RR(R,40,50),jb=ty+RR(R,10,14);for(var i=0;i<5;i++){var x=jx-12+(i%3)*12,y=jb-14-Math.floor(i/3)*14-(i%2)*2;LY(s,sol,EP(x,y,7,6),0);}jar47(s,sol,R,jx,jb,24,60,0);
  var mx=150+f*RR(R,94,104),mb=ty+RR(R,30,34);var half=EP(mx,mb-10,12,10);var mace=[];for(var k=0;k<8;k++){var a=k/8*TAU;mace.push([mx+11*Math.cos(a),mb-10+9*Math.sin(a)],[mx+4*Math.cos(a+0.4),mb-10+4*Math.sin(a+0.4)]);}LS(s,sol,mace);LY(s,sol,half,0);LY(s,sol,EP(mx+f*26,mb-8,11,9),1.4,30);
  var bn=[150-f*RR(R,60,70),ty+RR(R,30,34)];LS(s,sol,[[bn[0]-4,bn[1]-14],[bn[0]-4,bn[1]-2]]);LS(s,sol,[[bn[0]+4,bn[1]-14],[bn[0]+4,bn[1]-2]]);for(var c=0;c<4;c++)LY(s,sol,strip45([bn[0]-26,bn[1]-c*4],[bn[0]+26,bn[1]-c*4-2],2,2),1.1,0);
  LY(s,sol,EP(150+f*RR(R,60,66),ty+38,8,4),1.2,0);LY(s,sol,strip45([150+f*68,ty+38],[150+f*100,ty+42],1.4,1.4),0);
  var cx=150-f*RR(R,108,116),cb=ty+RR(R,26,30);LS(s,sol,wave(cx-14,cx+14,cb-31,1,6,0));LY(s,sol,EP(cx,cb-30,19,5),0);var cp=[[cx-19,cb-30],[cx+19,cb-30],[cx+15,cb],[cx-15,cb]];sh47(s,sol,cp,f,0.3,1.8,90);LY(s,sol,cp,0);plateS(s,sol,cx,cb+2,28);
  wallT(s,R,ty,sol);return s;});

S('Santoor with hammers',['Hundred Strings, Two Hammers','Kashmir Valley Rain','Struck Like Water','Bridges in Rows','Morning Raga'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,128,134);
  // trapezoid box in perspective with strings in courses over two rows of bridges
  var y0=RR(R,78,84),y1=RR(R,136,142),xa=RR(R,86,96),xb=RR(R,128,136);var top=[[150-xa,y0],[150+xa,y0],[150+xb,y1],[150-xb,y1]];
  var hm=[[150+f*20,y0+10],[150+f*120,y0-46]],hm2=[[150-f*10,y0+16],[150+f*80,y0-56]];
  [hm,hm2].forEach(function(h){LY(s,sol,EP(h[0][0],h[0][1],5,3),0);LY(s,sol,strip45(h[0],h[1],1.2,1.6),0);});
  var br=[];for(var k=0;k<9;k++){var t=(k+0.5)/9,y=y0+(y1-y0)*t,xl=150-xa-(xb-xa)*t,xr=150+xa+(xb-xa)*t,b1=xl+(xr-xl)*0.36,b2=xl+(xr-xl)*0.66;LY(s,sol,EP(b1,y,2.6,1.8),0);LY(s,sol,EP(b2,y,2.6,1.8),0);}
  var st=[],d=1;for(var j=0;j<27;j++){var t2=(j+0.5)/27,y2=y0+(y1-y0)*t2,xl2=150-xa-(xb-xa)*t2+6,xr2=150+xa+(xb-xa)*t2-6;if(d>0)st.push([xl2,y2],[xr2,y2]);else st.push([xr2,y2],[xl2,y2]);d=-d;}LS(s,sol,st);
  var pins=[];for(var j2=0;j2<14;j2++){var t3=(j2+0.5)/14,y3=y0+(y1-y0)*t3;pins.push([150+xa+(xb-xa)*t3-4,y3],[150+xa+(xb-xa)*t3,y3-2]);}LS(s,sol,pins);
  LY(s,sol,top,0);var sk=[[150-xb,y1],[150+xb,y1],[150+xb,y1+12],[150-xb,y1+12]];LY(s,sol,sk,1.6,90);var sd=f>0?[[150+xa,y0],[150+xb,y1],[150+xb,y1+12],[150+xa+3,y0+8]]:[[150-xa,y0],[150-xb,y1],[150-xb,y1+12],[150-xa-3,y0+8]];LY(s,sol,sd,1.4,0);
  // low wooden stand and a floor rug with a cushion
  [[-1],[1]].forEach(function(q){var x=150+q[0]*xb*0.8;LY(s,sol,strip45([x,y1+12],[x+q[0]*8,y1+38],3,3),1.2,0);});
  var cu=[150-f*RR(R,118,126),RR(R,176,182)];LY(s,sol,scallop(cu[0],cu[1]-14,30,14,10,0.06).slice(0,-1),0);
  rug48(s,sol,R,150,RR(R,178,184),136,12);
  room46(s,sol,R,fy);return s;});

S('Gusli on a bench',['Wing of Strings','Song of the Old River','Plucked on the Knee','Birch and Gut','Eleven Voices'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,148,154);
  // wing-shaped body: strings fanning from a tailpiece to a slanting row of pegs
  var by=RR(R,102,108),xl=150-RR(R,96,104),xr=150+RR(R,96,104);var nar=f>0?xl:xr,wid=f>0?xr:xl;
  var body=[[nar,by-8],[wid,by-34],[wid+f*6,by+14],[nar+f*10,by+20]];
  var n=RI(R,10,12),st=[],d=1;for(var i=0;i<n;i++){var t=(i+0.5)/n;var a=[nar+f*16,by-2+t*16],b=lerp([wid-f*14,by-26],[wid-f*8,by+6],t);if(d>0)st.push(a,b);else st.push(b,a);d=-d;LY(s,sol,EP(b[0],b[1],2.2,1.6),0);}LS(s,sol,st);
  var ro=[150+f*20,by-4];LS(s,sol,circle(ro[0],ro[1],12));LS(s,sol,circle(ro[0],ro[1],8));var rz=[];for(var k=0;k<12;k++){var a2=k/12*TAU;rz.push([ro[0]+8*Math.cos(a2),ro[1]+8*Math.sin(a2)],[ro[0]+12*Math.cos(a2+0.26),ro[1]+12*Math.sin(a2+0.26)]);}LS(s,sol,rz);
  LY(s,sol,body,0);var edge=[[nar+f*10,by+20],[wid+f*6,by+14],[wid+f*6,by+22],[nar+f*10,by+28]];LY(s,sol,edge,1.6,90);
  // carved bench under it, a felt cap and a cup on the bench
  var bt=RP(30,by+30,270,by+40);LY(s,sol,EP(150-f*104,by+22,12,6),0);LY(s,sol,bt,1.8,0);[44,256].forEach(function(x){LY(s,sol,RP(x-5,by+40,x+5,fy+18),0);LY(s,sol,RP(x-12,fy+14,x+12,fy+20),1.4,0);});LS(s,sol,zz(52,248,by+40,by+50,8));LY(s,sol,RP(50,by+40,250,by+50),0);
  room46(s,sol,R,fy);return s;});

S('Valiha against a wall',['Bamboo Sings','Strings Lifted from the Skin','Highland Evening','Tube of Many Voices','Plucked with Both Hands'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,166,172);
  // bamboo tube zither leaning on the wall, strings raised on small bridges
  var bx=150-f*RR(R,10,20),bt=[bx+f*30,RR(R,12,16)],bb=[bx-f*24,fy+18],w=RR(R,15,17);var P=strip45(bt,bb,w,w);
  var dx=bb[0]-bt[0],dy=bb[1]-bt[1],L=Math.hypot(dx,dy),u=[dx/L,dy/L],nn=[-u[1],u[0]];var n=RI(R,8,10),st=[],d=1;for(var i=0;i<n;i++){var o=-w*0.8+i*1.6*w/(n-1);var a=[bt[0]+nn[0]*o+u[0]*12,bt[1]+nn[1]*o+u[1]*12],b=[bb[0]+nn[0]*o-u[0]*12,bb[1]+nn[1]*o-u[1]*12];if(d>0)st.push(a,b);else st.push(b,a);d=-d;
    [0.12+0.05*(i%3),0.86-0.04*(i%2)].forEach(function(t){var c=lerp(a,b,t);LY(s,sol,EP(c[0],c[1],1.8,1.8),0);});}LS(s,sol,st);
  [0.3,0.62].forEach(function(t){var c=lerp(bt,bb,t);LS(s,sol,[[c[0]+nn[0]*w,c[1]+nn[1]*w],[c[0]-nn[0]*w,c[1]-nn[1]*w]]);});LY(s,sol,EP(bt[0],bt[1],w,4),0);shX(s,sol,P,bx+f*4,bx+f*40,1.8,90);LY(s,sol,P,0);
  // a stool, a woven bag hanging on a peg, a lamp in a niche
  var sx=150+f*RR(R,72,82);var seat=EP(sx,fy-10,26,7);LY(s,sol,seat,0);LY(s,sol,band49(sx,fy-10,26,7,6),1.4,90);[-18,0,18].forEach(function(o){LY(s,sol,strip45([sx+o,fy-2],[sx+o*1.3,fy+20],2.4,2.4),0);});
  var px=150-f*RR(R,96,104);LY(s,sol,EP(px,40,3,3),0);var bag=[[px-20,64],[px+20,64],[px+24,104],[px-24,104]];LS(s,sol,[[px-16,64],[px,42],[px+16,64]]);lat50(s,sol,bag,5);LY(s,sol,bag,0);
  var nx=150+f*RR(R,90,100);var niche=archP(nx,84,16,16);LY(s,sol,EP(nx,74,3,6),0);LY(s,sol,[[nx-8,84],[nx+8,84],[nx+6,78],[nx-6,78]],0);clipIn(s,[hatch(niche,2,90)],niche,sol.slice());LY(s,sol,niche,0);
  wallP49(s,R,sol,fy);var fl=[];floorS(fl,R,fy,RI(R,10,14));behind(s,fl,sol);return s;});

S('Slit drum from a log',['Voice Across the Valley','Two Lips of Wood','Hollowed by Hand','Message Drum','Beaten at Dusk'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,150,156);
  // the log drum on two short trestles with a long slit and carved ends; two beaters
  var cx=150-f*RR(R,6,16),cy=RR(R,118,124),L=RR(R,110,118),r=RR(R,26,30);
  LY(s,sol,strip45([cx+f*30,cy-r-2],[cx+f*66,cy-r-46],2.4,2.4),0);LY(s,sol,EP(cx+f*30,cy-r-1,7,4),0);LY(s,sol,strip45([cx+f*56,cy-r+2],[cx+f*96,cy-r-30],2.4,2.4),0);
  var sl=[[cx-L*0.6,cy-r*0.55],[cx+L*0.6,cy-r*0.55],[cx+L*0.6,cy-r*0.45],[cx-L*0.6,cy-r*0.45]];LY(s,sol,lens([cx-L*0.64,cy-r*0.5],[cx+L*0.64,cy-r*0.5],3.4),0);
  var face=EP(cx-f*L,cy,r*0.45,r);var carve=[];for(var k=0;k<5;k++)carve.push(arc(cx-f*L,cy,r*0.45-k*2,r-k*4.5,0,TAU));LS(s,sol,serp(carve));LY(s,sol,face,0);
  var body=[[cx-L,cy-r],[cx+L,cy-r]].concat(arc(cx+L,cy,r*0.45,r,-PI/2,PI/2)).concat([[cx-L,cy+r]]);var bark=[];for(var j=0;j<6;j++){var yy=cy-r+6+j*r/3;bark.push(wave(cx-L,cx+L,yy,1.2,RR(R,20,30),R()*6));}LS(s,sol,serp(bark));
  shY(s,sol,body,cy+r*0.4,cy+r+1,1.8,f*20);LY(s,sol,body,0);
  [-0.7,0.7].forEach(function(t){var x=cx+L*t;LY(s,sol,[[x-16,cy+r-4],[x+16,cy+r-4],[x+22,gy+8],[x-22,gy+8]],1.6,90);});
  // a carved post and a fire ring
  var px=150+f*RR(R,116,124);var post=RP(px-9,46,px+9,gy+4);LS(s,sol,zz(px-9,px+9,52,gy,4));LY(s,sol,EP(px,46,9,3),0);LY(s,sol,post,0);LY(s,sol,arc(px,42,12,10,PI,TAU).concat([[px+12,42]]),1.2,0);
  var fx=150-f*RR(R,120,126);LS(s,sol,flames49(fx-14,fx+14,gy+22,22,R));for(var i=0;i<4;i++)LY(s,sol,EP(fx-16+i*11,gy+24,6,4),0);
  outdoor(s,R,[],sol,gy+6,RR(R,22,30));return s;});

S('Tongue drum with mallets',['Petals of Steel','Pentatonic Afternoon','Rain on a Lid','Eight Tongues, One Bowl','Soft Mallets, Long Ring'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,150,156);
  var cx=150-f*RR(R,12,22),cy=ty-RR(R,28,32),rx=RR(R,76,82),ry=rx*0.34;
  // tongues cut into the top: lens-ish shapes radiating around a centre note
  var top=EP(cx,cy,rx,ry);var n=8;for(var i=0;i<n;i++){var a=i/n*TAU+0.2;var o=[cx+Math.cos(a)*rx*0.24,cy+Math.sin(a)*ry*0.24],e=[cx+Math.cos(a)*rx*0.8,cy+Math.sin(a)*ry*0.8];var T=lens(o,e,4+5*Math.abs(Math.cos(a)));LY(s,sol,T,0);}
  var cn=EP(cx,cy,rx*0.14,ry*0.14);LY(s,sol,cn,1,0);clipIn(s,[hatch(top,4.4,f*30)],top,sol.slice());LY(s,sol,top,0);
  var belly=arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+30,rx*0.92,ry*0.92,PI,0));var dl=[];for(var k=1;k<4;k++)dl.push(arc(cx,cy+k*7.5,rx*(1-k*0.02),ry,0.1,PI-0.1));LS(s,sol,serp(dl));LY(s,sol,belly,2.4,0);
  // two mallets crossed in front, a cushion ring under the drum, a cloth bag
  var mx=cx+f*RR(R,94,104),my=ty+RR(R,20,24);[0,1].forEach(function(k){var h=[mx-f*6+k*f*14,my-k*8],e=[mx+f*44+k*f*4,my-30-k*10];LY(s,sol,EP(h[0],h[1],7,6),k?0:1.2,30);LY(s,sol,strip45(h,e,1.4,1.4),0);});
  LY(s,sol,EP(cx,cy+32,rx*0.95,ry*0.6),0);LY(s,sol,band49(cx,cy+32,rx*0.98,ry*0.6,6),1.6,90);
  var bx=150-f*RR(R,112,120),bb=ty+RR(R,14,18);var bag=blob([[bx-24,bb],[bx-26,bb-30],[bx-10,bb-48],[bx+6,bb-50],[bx+22,bb-30],[bx+24,bb]],5);LS(s,sol,[[bx-10,bb-48],[bx-2,bb-56],[bx+6,bb-50]]);shX(s,sol,bag,bx+f*8,bx+f*26,1.8,70);LY(s,sol,bag,0);
  var pl=[150+f*RR(R,116,124),ty+RR(R,4,8)];for(var l=0;l<5;l++){var a=-PI/2+(l-2)*0.45;leaf46(s,sol,[pl[0],pl[1]-30],[pl[0]+Math.cos(a)*40,pl[1]-30+Math.sin(a)*44],7,0);}var pot=[[pl[0]-16,pl[1]-30],[pl[0]+16,pl[1]-30],[pl[0]+12,pl[1]],[pl[0]-12,pl[1]]];LY(s,sol,pot,1.6,90);
  wallT(s,R,ty,sol);return s;});

S('Gamelan gongs on a frame',['Bronze Breathing','The Great Gong Waits','Carved Dragon Frame','Cycle Closes Here','Temple Courtyard Night'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,166,172);
  // a row of small kettle gongs on cords in front
  var ky=RR(R,154,158),nk=RI(R,6,7);for(var i=0;i<nk;i++){var kx=60+i*180/(nk-1);LY(s,sol,EP(kx,ky-12,3.5,2.4),0);LY(s,sol,arc(kx,ky-6,11,8,PI,TAU).concat([[kx+11,ky-6]]),0);LY(s,sol,band49(kx,ky-6,13,4,3),1.2,90);}
  var kr=RP(44,ky,256,ky+8);LY(s,sol,kr,1.6,0);LS(s,sol,[[48,ky-3],[252,ky-3]]);[52,248].forEach(function(x){LY(s,sol,RP(x-4,ky+8,x+4,fy+20),0);});
  // the tall carved frame with two hanging bossed gongs
  var x0=RR(R,30,36),x1=300-x0,tb=RR(R,22,28);var gongs=[[150-62,RR(R,84,90),RR(R,40,44)],[150+60,RR(R,92,98),RR(R,34,38)]];
  gongs.forEach(function(g){var c=[g[0],g[1]],r=g[2];LS(s,sol,[[c[0]-8,tb+12],[c[0]-6,c[1]-r+2]]);LS(s,sol,[[c[0]+8,tb+12],[c[0]+6,c[1]-r+2]]);
    LY(s,sol,EP(c[0],c[1],r*0.2,r*0.2),1,30);LS(s,sol,circle(c[0],c[1],r*0.34));var face=EP(c[0],c[1],r,r);LS(s,sol,spiral(c[0],c[1],r*0.4,r*0.9,3,0));LY(s,sol,face,0);});
  var beam=RP(x0,tb,x1,tb+12);clipIn(s,[zz(x0,x1,tb,tb+12,5)],beam,sol.slice());LY(s,sol,beam,0);
  var curl=f>0?x0:x1,dr=[[curl,tb]].concat(spiral(curl-f*6,tb-8,10,2,1.3,0)).concat([]);LS(s,sol,spiral(x0-0,tb-6,1,10,1.5,0));LS(s,sol,spiral(x1,tb-6,1,10,1.5,PI));
  [x0+6,x1-6].forEach(function(x){var P=RP(x-6,tb+12,x+6,ky);LY(s,sol,P,1.6,90);LY(s,sol,RP(x-14,ky-6,x+14,ky),0);});
  // a mallet resting on the frame foot
  LY(s,sol,EP(x1-30,ky-12,7,6),1.2,0);LY(s,sol,strip45([x1-30,ky-12],[x1-74,ky-8],1.6,1.6),0);
  wallP49(s,R,sol,fy);var fl=[];floorS(fl,R,fy,RI(R,10,12));behind(s,fl,sol);return s;});

// ---- batch 50 chunk B: crafts, tools, furniture, vehicles, places ----
function wheel50(s,sol,cx,cy,r,n,g){LY(s,sol,EP(cx,cy,r*0.22,r*0.22),1,0);var sp=[],d=1;for(var i=0;i<n;i++){var a=i*TAU/n;var p0=[cx+Math.cos(a)*r*0.22,cy+Math.sin(a)*r*0.22],p1=[cx+Math.cos(a)*r*0.76,cy+Math.sin(a)*r*0.76];if(d>0)sp.push(p0,p1);else sp.push(p1,p0);d=-d;}LS(s,sol,sp);
  var ring=EP(cx,cy,r,r),inn=EP(cx,cy,r*0.76,r*0.76);LS(s,sol,OP(inn));clipIn(s,[hatch(ring,g||1.4,30)],ring,sol.concat([inn]));LY(s,sol,ring,0);return ring;}
function fleece50(cx,cy,rx,ry,R){var p=[];for(var i=0;i<=36;i++){var a=i/36*TAU,k=1+0.12*Math.sin(a*7+R()*0.5)+0.06*(R()-0.5);p.push([cx+Math.cos(a)*rx*k,cy+Math.sin(a)*ry*k]);}return blob(p.slice(0,-1),3);}
function curls50(cx,cy,rx,ry,R,n){var out=[];for(var i=0;i<n;i++){var a=R()*TAU,r=Math.sqrt(R())*0.75;out.push(spiral(cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r,0.6,RR(R,2.4,4),1.3,R()*6));}return out;}

S('Rainstick on a woven mat',['Tip It, Hear the Storm','Cactus Spines Inside','Desert Rain','Pebbles Falling Slowly','Hollow Cardón'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,146,152);
  // the long rainstick lying diagonally, bound with cord, spine-ends dotted along it, end caps
  var p0=[150-f*RR(R,124,130),ty+RR(R,30,36)],p1=[150+f*RR(R,120,128),ty-RR(R,48,56)],w=RR(R,9,11);var P=strip45(p0,p1,w,w*0.9);
  var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy),u=[dx/L,dy/L],n=[-u[1],u[0]];
  for(var k=0;k<5;k++){var c=lerp(p0,p1,0.12+k*0.19);var band=strip45([c[0]-u[0]*4,c[1]-u[1]*4],[c[0]+u[0]*4,c[1]+u[1]*4],w+1,w+1);LY(s,sol,band,0);LS(s,sol,zz(0,0,0,0,1).length?zzA45([c[0]-u[0]*4,c[1]-u[1]*4],[c[0]+u[0]*4,c[1]+u[1]*4],w,1.6):[]);}
  var dots=[];for(var t=0.05;t<0.96;t+=0.035){var c2=lerp(p0,p1,t),o=(Math.round(t*100)%2?0.45:-0.4)*w;dots.push([c2[0]+n[0]*o,c2[1]+n[1]*o],[c2[0]+n[0]*o+u[0]*1.5,c2[1]+n[1]*o+u[1]*1.5]);}LS(s,sol,dots);
  [p0,p1].forEach(function(e,i){LY(s,sol,EP(e[0],e[1],w*0.5,w),1.2,0);});clipIn(s,[hatch(P,2,Math.atan2(dy,dx)*57)],strip45([p0[0]-n[0]*w*0.4,p0[1]-n[1]*w*0.4],[p1[0]-n[0]*w*0.4,p1[1]-n[1]*w*0.4],w*0.6,w*0.5),sol.slice());LY(s,sol,P,0);
  // pebbles in a bowl, a dried cactus skeleton, a gourd shaker
  var bx=150+f*RR(R,70,80),bb=ty+RR(R,36,40);for(var i=0;i<6;i++)LY(s,sol,EP(bx-16+i*6.4,bb-17-(i%2)*3,3.6,2.6),0);var bowl=arc(bx,bb-16,24,16,0,PI).concat([[bx-24,bb-16]]);LY(s,sol,EP(bx,bb-16,24,5),0);LY(s,sol,bowl,1.8,f*50);
  var cx=150-f*RR(R,70,80),cb=ty+RR(R,2,6);var sk=RP(cx-12,cb-70,cx+12,cb);var lat=[];for(var j=0;j<8;j++){lat.push([cx-12,cb-70+j*9],[cx+12,cb-66+j*9]);}LS(s,sol,lat);LS(s,sol,zz(cx-12,cx+12,cb-70,cb,6));LY(s,sol,sk,0);LY(s,sol,EP(cx,cb-70,12,3),0);
  var gx=150+f*RR(R,24,32),gb=ty+RR(R,14,18);LY(s,sol,strip45([gx,gb-24],[gx+f*30,gb-40],2,2),0);var gd=EP(gx,gb-14,13,12);LS(s,sol,coilS(gx,gb-14,1,10,0.9,2));LY(s,sol,gd,0);
  // the woven mat
  var mat=slab48(150,ty+24,140,20,0.08);lat50(s,sol,mat,7);LY(s,sol,mat,0);
  wallT(s,R,ty,sol);return s;});

S('Inkle loom with a band',['Warp Over Pegs','A Belt for Market Day','Heddles and Hands',"A Finger's Width a Day",'Shuttle Resting'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,156,162);
  // the loom: a base, an upright, pegs sticking out, warp threads running round the pegs
  var x0=150-RR(R,100,108),x1=150+RR(R,100,108),bt=ty-12;var up=150+f*RR(R,24,34);
  var pegs=[[x0+8,bt-24],[x0+10,bt-96],[up,bt-120],[x1-6,bt-100],[x1-8,bt-30],[up-f*36,bt-58]];
  var warp=[];[-3,1,5].forEach(function(o){pegs.concat([pegs[0]]).forEach(function(p){warp.push([p[0],p[1]+o]);});});LS(s,sol,warp);
  // the woven band growing at the front, the shuttle, the heddle bar
  var bp0=[x0+14,bt-26],bp1=[up-f*34,bt-56];if(f<0){bp0=[x1-14,bt-32];}var band=strip45(bp0,bp1,6,6);LS(s,sol,zzA45(bp0,bp1,5,3));LY(s,sol,band,0);
  var sh=[lerp(bp0,bp1,0.95)[0]+f*6,lerp(bp0,bp1,0.95)[1]+12];LY(s,sol,lens([sh[0]-28,sh[1]],[sh[0]+28,sh[1]-4],4),1.2,0);
  var hb=[[up-f*20,bt-80],[up+f*30,bt-80]];LS(s,sol,hb);var hd=[];for(var k=0;k<5;k++){var hx=up-f*16+f*k*10;hd.push([hx,bt-80],[hx,bt-66],[hx,bt-80]);}LS(s,sol,hd);
  pegs.forEach(function(p){LY(s,sol,EP(p[0],p[1],4,4),0);LY(s,sol,strip45([p[0],p[1]],[p[0]-f*10,p[1]-6],2.4,2.4),0);});
  var upr=RP(up-6,bt-128,up+6,bt);LY(s,sol,upr,1.6,90);var side=[[x0+2,bt-104],[x0+12,bt-104],[x0+14,bt],[x0+4,bt]];var side2=[[x1-12,bt-108],[x1-2,bt-108],[x1-4,bt],[x1-14,bt]];LY(s,sol,side,1.6,90);LY(s,sol,side2,1.6,90);
  var base=[[x0,bt],[x1,bt],[x1,bt+10],[x0,bt+10]];clipIn(s,[zz(x0,x1,bt,bt+10,6)],base,sol.slice());LY(s,sol,base,0);
  // balls of yarn beside it
  var yx=150-f*RR(R,120,126);LY(s,sol,EP(yx,ty+16,12,11),0);LS(s,sol,coilS(yx,ty+16,1,10,0.9,3));LY(s,sol,EP(yx+f*20,ty+20,10,9),1.2,f*60);
  wallT(s,R,ty+4,sol);return s;});

S('Drop spindle and fleece',['Twist from the Cloud','Whorl Turning','Fleece to Thread','A Hand Above, a Spin Below','Wool on the Shaft'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,166,172);
  // the hanging spindle: thread from the fleece above, shaft with a cop of yarn and a whorl
  var fx=150-f*RR(R,30,40),fyy=RR(R,32,38);var tx=150+f*RR(R,6,14),sy0=RR(R,96,102);
  LS(s,sol,[[fx+f*20,fyy+18],[tx,sy0]]);var wh=[tx,sy0+60];LY(s,sol,EP(wh[0],wh[1],24,7),0);LY(s,sol,band49(wh[0],wh[1],24,7,5),1.4,90);LS(s,sol,coilS(wh[0],wh[1],2,20,0.29,2.2));
  var cop=blob([[tx,sy0+4],[tx+11,sy0+18],[tx+13,sy0+38],[tx+8,sy0+54],[tx-8,sy0+54],[tx-13,sy0+38],[tx-11,sy0+18]],5);LS(s,sol,zz(tx-12,tx+12,sy0+12,sy0+54,2.2).filter(function(p,i){return true;}));
  var wrap=[];for(var k=0;k<14;k++){var y=sy0+10+k*3.2;wrap.push([tx-12,y],[tx+12,y+2.2]);}clipIn(s,[wrap],cop,sol.slice());LY(s,sol,cop,0);
  LY(s,sol,RP(tx-1.6,sy0-4,tx+1.6,sy0+4),0);LY(s,sol,RP(tx-1.8,wh[1]+5,tx+1.8,wh[1]+30),0);
  // the fleece held in a hand-like bundle on a distaff, more fleece in a basket below
  var fl=fleece50(fx,fyy,40,20,R);curls50(fx,fyy,40,20,R,10).forEach(function(c){LS(s,sol,c);});LY(s,sol,fl,0);LY(s,sol,strip45([fx-f*30,fyy+8],[fx-f*70,fyy+150],2.6,3),1.3,0);
  var bx=150+f*RR(R,82,92),bb=fy+RR(R,12,16);var f2=fleece50(bx,bb-48,40,16,R);curls50(bx,bb-48,38,14,R,8).forEach(function(c){LS(s,sol,c);});LY(s,sol,f2,0);var bk=[[bx-44,bb-46],[bx+44,bb-46],[bx+36,bb],[bx-36,bb]];lat50(s,sol,bk,5.5);LY(s,sol,bk,0);
  // a small stool and skeins hanging on the wall
  var kx=150-f*RR(R,94,104);for(var j=0;j<3;j++){var sx=kx-24+j*24;LY(s,sol,EP(sx,52,3,3),0);var sk=lens([sx,56],[sx,104],6);clipIn(s,[zz(sx-7,sx+7,56,104,2)],sk,sol.slice());LY(s,sol,sk,0);}
  room46(s,sol,R,fy);return s;});

S('Swift and ball winder',['Skein to Cake','The Umbrella Spins','Clamped to the Table Edge','Winding Before Knitting','Yarn in Flight'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,148,154);
  // the swift: an umbrella-like cage of slats around a central pole, skein stretched on it
  var sx=150-f*RR(R,54,64),sy=RR(R,72,78),rx=RR(R,56,62),ry=RR(R,24,28),top=sy-ry-6;
  var sk=[];for(var k=0;k<4;k++)sk.push(arc(sx,sy+k*1.6,rx*0.96,ry*0.9,0,TAU));LS(s,sol,serp(sk));
  var sl=[],n=6;for(var i=0;i<n;i++){var a=i/n*TAU;var e=[sx+Math.cos(a)*rx,sy+Math.sin(a)*ry];sl.push([sx,top],e,[sx+Math.cos(a)*rx*0.2,sy+ry+24],e,[sx,top]);}LS(s,sol,sl);
  for(var j=0;j<n;j++){var a2=j/n*TAU;LY(s,sol,EP(sx+Math.cos(a2)*rx*0.55,(top+sy)/2+Math.sin(a2)*ry*0.25,1.6,1.6),0);}
  LY(s,sol,EP(sx,top-4,4,4),0);LY(s,sol,RP(sx-2.2,top,sx+2.2,ty-6),1,0);var cl=[[sx-14,ty-6],[sx+14,ty-6],[sx+14,ty+4],[sx-14,ty+4]];LY(s,sol,cl,1.4,90);LY(s,sol,RP(sx-8,ty+4,sx+8,ty+22),0);LY(s,sol,strip45([sx,ty+22],[sx,ty+36],1.6,1.6),0);
  // yarn running across to the ball winder with its crank and the growing cake of yarn
  var wx=150+f*RR(R,80,90),wy=ty-RR(R,40,46);LS(s,sol,quad([sx+f*rx*0.9,sy+2],[150+f*20,sy+30],[wx,wy-22],12));
  var cake=[[wx-16,wy-2],[wx-12,wy-28],[wx+12,wy-28],[wx+16,wy-2]];var cr=[];for(var r=0;r<9;r++){var yy=wy-26+r*3;cr.push([wx-14,yy],[wx+14,yy+2.6]);}clipIn(s,[cr],cake,sol.slice());LY(s,sol,cake,0);LY(s,sol,EP(wx,wy-28,12,3),0);
  LS(s,sol,[[wx,wy-28],[wx,wy-40],[wx+f*12,wy-48]]);var gear=gearP(wx,wy+10,18,14,2.6,0);LS(s,sol,circle(wx,wy+10,10));LY(s,sol,gear,0);var hand=[wx+f*28,wy+22];LY(s,sol,EP(hand[0],hand[1],4,6),1,0);LY(s,sol,strip45([wx,wy+10],hand,1.8,1.8),0);
  var base=[[wx-20,wy+28],[wx+20,wy+28],[wx+22,ty],[wx-22,ty]];LY(s,sol,base,1.6,f*50);
  // a ball and a finished cake on the table, needles
  var bx=150+f*RR(R,18,26);LY(s,sol,EP(bx,ty+20,13,12),0);LS(s,sol,coilS(bx,ty+20,1,11,0.9,3));LY(s,sol,strip45([bx-30,ty+34],[bx+34,ty+26],1.2,1.2),0);LY(s,sol,strip45([bx-28,ty+38],[bx+36,ty+34],1.2,1.2),0);
  wallT(s,R,ty,sol);return s;});

S('Wool carders and rolags',['Teeth Combing Teeth','Rolled into Rolags','Fluff Before Spinning','Two Paddles, One Cloud','Winter Fleece Work'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,148,154);
  // two carders: wooden paddles with rows of wire teeth, one lying, one propped up, wool between
  var c1=[150-f*RR(R,40,50),ty+RR(R,14,18)];var pad=slab48(c1[0],c1[1],46,14,0.12);var teeth=[];for(var r=0;r<5;r++){var y=c1[1]-10+r*5;for(var x=c1[0]-36;x<c1[0]+36;x+=4)teeth.push([x,y],[x+1.4,y-2.4],[x+2.4,y]);}
  var wl=fleece50(c1[0]+f*4,c1[1]-6,32,8,R);curls50(c1[0],c1[1]-6,30,6,R,6).forEach(function(c){LS(s,sol,c);});LY(s,sol,wl,0);LS(s,sol,teeth);LY(s,sol,pad,0);LY(s,sol,[[c1[0]-46,c1[1]+14],[c1[0]+46,c1[1]+14],[c1[0]+46,c1[1]+19],[c1[0]-46,c1[1]+19]],1.4,90);
  LY(s,sol,strip45([c1[0]+f*46,c1[1]+2],[c1[0]+f*88,c1[1]-2],4,3.4),1.6,0);
  var c2=[150-f*RR(R,30,40),ty-RR(R,44,50)];var P2=rot(RP(c2[0]-40,c2[1]-26,c2[0]+40,c2[1]+26),c2[0],c2[1],f*0.12);var tz=[];for(var r2=0;r2<9;r2++){var y2=c2[1]-20+r2*5;tz.push([c2[0]-34,y2],[c2[0]+34,y2]);}
  var tt=[];for(var r3=0;r3<9;r3++){var y=c2[1]-20+r3*5;var row=[];for(var x=c2[0]-34;x<c2[0]+34;x+=4)row.push([x,y],[x+1.4,y-2.2],[x+2.4,y]);if(r3%2)row.reverse();A(tt,row);}LS(s,sol,rotateAbout(tt,c2[0],c2[1],f*0.12));LY(s,sol,P2,0);
  var hd=rot(strip45([c2[0],c2[1]-26],[c2[0],c2[1]-64],4,3.4),c2[0],c2[1],f*0.12);LY(s,sol,hd,1.6,90);
  // rolags stacked in a basket, a heap of raw fleece
  var bx=150+f*RR(R,70,80),bb=ty+RR(R,22,26);for(var i=0;i<5;i++){var rx=bx-24+i*12,ry=bb-36-(i%2)*6;var rl=rot(RP(rx-6,ry-14,rx+6,ry+14),rx,ry,0.3*f);LS(s,sol,spiral(rx,ry-12,0.6,5,1.6,0));LY(s,sol,rl,0);}
  var bk=[[bx-36,bb-30],[bx+36,bb-30],[bx+30,bb],[bx-30,bb]];lat50(s,sol,bk,5);LY(s,sol,bk,0);
  var hx=150+f*RR(R,118,126),hb=ty+RR(R,8,12);var hp=fleece50(hx,hb-14,26,16,R);curls50(hx,hb-14,24,14,R,8).forEach(function(c){LS(s,sol,c);});LY(s,sol,hp,0);
  wallT(s,R,ty,sol);return s;});

S('Two-man crosscut saw',['One Pulls, One Follows','Through the Big Fir','Raker Teeth','Sawdust Both Sides','Logging Camp Noon'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,150,156);
  // the huge log on wooden blocks, the long saw half-way through it with a handle at each end
  var cx=150,cy=RR(R,110,116),r=RR(R,38,42),L=RR(R,120,126);var face=EP(cx+f*L,cy,r*0.5,r);var cut=cx+f*RR(R,6,20);
  var sp0=[cut-f*120,cy-r*0.4-10],sp1=[cut+f*110,cy-r*0.4+6];var bl=strip45(sp0,sp1,6,6);var tth=[];var dx=sp1[0]-sp0[0],dy=sp1[1]-sp0[1],l=Math.hypot(dx,dy);for(var t=0;t<l;t+=5){var q=[sp0[0]+dx*t/l,sp0[1]+dy*t/l];tth.push([q[0],q[1]+6],[q[0]+dx/l*2.5,q[1]+dy/l*2.5+10]);}
  [sp0,sp1].forEach(function(e,i){var hp=[e[0],e[1]-26];LY(s,sol,strip45([hp[0]-4,hp[1]],[hp[0]+4,hp[1]],8,8).slice(0),0);LY(s,sol,strip45(e,[e[0],e[1]-20],3,3),1.2,0);});
  LS(s,sol,tth);LY(s,sol,bl,0);
  var ring=[];for(var k=0;k<5;k++)ring.push(arc(cx+f*L,cy,r*0.5-k*4,r-k*7.6,0,TAU));LS(s,sol,serp(ring));LY(s,sol,face,0);
  var body=[[cx-f*L,cy-r],[cx+f*L,cy-r]].concat(f>0?arc(cx+L,cy,r*0.5,r,-PI/2,PI/2):arc(cx-L,cy,r*0.5,r,1.5*PI,PI/2)).concat([[cx-f*L,cy+r]]);
  var bark=[];for(var j=0;j<6;j++){var yy=cy-r+6+j*r/3;bark.push(wave(cx-L,cx+L,yy,1.4,RR(R,16,26),R()*6));}clipIn(s,[serp(bark)],body,sol.slice());LS(s,sol,[[cut,cy-r],[cut-f*2,cy-r*0.3]]);LY(s,sol,body,0);
  LY(s,sol,EP(cx-f*L,cy,r*0.5,r),2,0);
  [-0.6,0.5].forEach(function(t){var x=cx+L*t;LY(s,sol,[[x-14,cy+r-2],[x+14,cy+r-2],[x+16,gy+10],[x-16,gy+10]],1.6,90);});
  // sawdust heaps, a wedge and a sledge, an axe stuck in a stump
  [cut-12,cut+8].forEach(function(x,i){LY(s,sol,arc(x,gy+12,16,6,PI,TAU).concat([[x+16,gy+12]]),1.2,0);});
  var st=[150-f*RR(R,116,124),gy+6];LY(s,sol,strip45([st[0]-f*4,st[1]-26],[st[0]+f*24,st[1]-60],2.4,2.4),0);LY(s,sol,[[st[0]-f*8,st[1]-30],[st[0]+f*6,st[1]-36],[st[0]+f*2,st[1]-22]],0);cyl50(s,sol,st[0],st[1],20,22,1.8,f,0);
  var bg=[];for(var t2=0;t2<3;t2++){conifer(bg,150-f*RR(R,60,140)+t2*f*60,gy+4,RR(R,50,80),RR(R,12,18));}gnd(bg,R,gy+4);hills(bg,R,gy+2,RR(R,24,34),4.4);return fin(s,R,bg,sol,gy+2);});

S('Shadoof by a canal',['Counterweight of Mud','Lift, Swing, Pour','Water to the Fields','Since the Pharaohs','Bucket and Beam'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,140,146),bank=wy-RR(R,8,12);
  // the beam on its post, a stone counterweight on one end, a pole and bucket on the other
  var px=150-f*RR(R,16,26),pv=[px,RR(R,58,64)];var a=f*RR(R,0.2,0.3);var e1=[pv[0]-f*Math.cos(a)*76,pv[1]+Math.sin(a)*76*f*-1],e2=[pv[0]+f*Math.cos(a)*120,pv[1]+Math.sin(a)*120*f];
  e1=[pv[0]-f*72,pv[1]+24];e2=[pv[0]+f*118,pv[1]-30];var bk=[e2[0],RR(R,92,100)];
  var bucket=[[bk[0]-10,bk[1]],[bk[0]+10,bk[1]],[bk[0]+8,bk[1]+16],[bk[0]-8,bk[1]+16]];LY(s,sol,bucket,1.4,90);LS(s,sol,[[bk[0]-10,bk[1]],[bk[0],bk[1]-6],[bk[0]+10,bk[1]]]);LY(s,sol,strip45(e2,[bk[0],bk[1]-6],1.4,1.4),0);
  var cw=blob([[e1[0]-14,e1[1]-4],[e1[0]+2,e1[1]-14],[e1[0]+16,e1[1]-4],[e1[0]+14,e1[1]+14],[e1[0]-12,e1[1]+16]],5);LY(s,sol,cw,1.6,f*40);
  LY(s,sol,strip45(e1,e2,3.4,2.4),1.4,0);var fork=[[pv[0]-6,pv[1]-6],[pv[0]-6,pv[1]+4],[pv[0]+6,pv[1]+4],[pv[0]+6,pv[1]-6]];LS(s,sol,fork);
  var post=[[pv[0]-6,pv[1]+4],[pv[0]+6,pv[1]+4],[pv[0]+9,bank+4],[pv[0]-9,bank+4]];LY(s,sol,post,1.6,90);
  // a mud channel leading off into a field of crops, palms behind
  var ch=[[px+f*30,bank],[px+f*70,bank-4],[px+f*160,bank-6]];LS(s,sol,ch.map(function(p){return [p[0],p[1]+4];}));
  for(var i=0;i<2;i++){var tx=i?150+f*RR(R,128,140):150-f*RR(R,128,138),tb=bank-2,th=RR(R,50,60);LS(s,sol,quad([tx,tb],[tx+f*6,tb-th*0.5],[tx+f*4,tb-th],10));for(var k=0;k<6;k++){var aa=-PI/2+(k-2.5)*0.55;LS(s,sol,quad([tx+f*4,tb-th],[tx+f*4+Math.cos(aa)*20,tb-th+Math.sin(aa)*14-8],[tx+f*4+Math.cos(aa)*34,tb-th+Math.sin(aa)*22+8],8));}}
  var crop=[];for(var x=4;x<296;x+=7)crop.push([x,bank],[x+2,bank-RR(R,6,12)],[x+4,bank]);
  var bg=[];bg.push(crop);bg.push([[4,bank],[296,bank]]);LS(s,sol,[[4,wy],[296,wy]]);behind(s,[waterS(R,4,296,wy+4,195,RR(R,5,6),1)],sol);H(bg,[[4,bank],[296,bank],[296,wy],[4,wy]],2.6,f*20);
  return fin(s,R,bg,sol,bank-1);});

S('Settle by a fire',['High Back, No Draught','Ingle Nook','Room for Three and a Cat','Oak Worn Smooth','Evening by the Hearth'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,166,172);
  // the settle: tall panelled back, arm, seat with a cushion, side view at an angle
  var x0=150-f*RR(R,0,10),w=RR(R,120,128)*f,top=RR(R,34,40),seat=fy-RR(R,46,52);
  var back=[[x0,top],[x0+w,top+8],[x0+w,seat],[x0,seat]];var pnl=[];for(var k=0;k<4;k++){var a=x0+w*(k*0.25+0.04),b=x0+w*(k*0.25+0.21),ya=top+8+k*2,yb=seat-10;pnl.push(poly([[a,ya],[b,ya+1.6],[b,yb],[a,yb]]));}
  var cu=[[x0+w*0.06,seat-8],[x0+w*0.94,seat-8],[x0+w*0.96,seat+2],[x0+w*0.04,seat+2]];clipIn(s,[zz(x0,x0+w,seat-8,seat+2,4)],cu,sol.slice());LY(s,sol,cu,0);
  var arm=[[x0+w,seat-30],[x0+w+f*20,seat-24],[x0+w+f*20,fy+10],[x0+w,fy+4]];LY(s,sol,arm,1.6,90);
  pnl.forEach(function(P){LS(s,sol,P);clipIn(s,[hatch(P.slice(0,4),2.4,90)],[P[0],[P[0][0]+(P[1][0]-P[0][0])*0.3,P[0][1]],[P[3][0]+(P[2][0]-P[3][0])*0.3,P[3][1]],P[3]],sol.slice());});LY(s,sol,back,0);
  var sf=[[x0,seat],[x0+w,seat],[x0+w,seat+10],[x0,seat+10]];LY(s,sol,sf,0);var fr=[[x0,seat+10],[x0+w,seat+10],[x0+w,fy+4],[x0,fy]];clipIn(s,[zz(x0,x0+w,seat+10,fy+4,10)],fr,sol.slice());LY(s,sol,fr,0);
  // the fireplace beside it: hearth, fire, pot hanging on a hook
  var hx=x0-f*RR(R,72,80),hb=fy;var op=[[hx-38,hb],[hx-38,hb-70],[hx+38,hb-70],[hx+38,hb]];LS(s,sol,flames49(hx-24,hx+24,hb-4,30,R));for(var l=0;l<3;l++)LY(s,sol,strip45([hx-28+l*8,hb-2],[hx+12+l*8,hb-8],3,3),1.3,0);
  var pot=arc(hx,hb-48,16,14,0,PI).concat([[hx-16,hb-48]]);LY(s,sol,EP(hx,hb-48,16,4),0);LY(s,sol,pot,1.6,f*40);LS(s,sol,[[hx,hb-52],[hx,hb-70]]);
  clipIn(s,[hatch(op,2.4,0)],op,sol.slice());LY(s,sol,op,0);var surr=[[hx-56,hb],[hx-56,hb-92],[hx+56,hb-92],[hx+56,hb]];var mantel=RP(hx-62,hb-100,hx+62,hb-92);LY(s,sol,mantel,1.4,0);
  LY(s,sol,EP(hx-40,hb-106,5,6),0);LY(s,sol,RP(hx+24,hb-118,hx+36,hb-100),1.2,90);clipIn(s,[brickS(hx-56,hb-92,hx+56,hb,14,7)],surr,sol.slice());LY(s,sol,surr,0);
  room46(s,sol,R,fy);return s;});

S('Campaign chest',['Brass Corners, Long Voyages','Packed for the Hills','Two Halves, Handles Folded','Officer\'s Drawers','Mahogany Travelled Far'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,166,172);
  // a two-part chest of drawers with brass corner plates, flush handles, on short feet
  var x0=150-RR(R,70,76),x1=150+RR(R,62,68),y0=RR(R,58,64),y1=fy-8,d=RR(R,20,24);
  var rowsY=[y0,y0+(y1-y0)*0.24,y0+(y1-y0)*0.5,y0+(y1-y0)*0.75,y1];
  for(var r=0;r<4;r++){var ya=rowsY[r]+3,yb=rowsY[r+1]-3,ym=(ya+yb)/2;var split=r===0;
    var hx=[split?[x0+(x1-x0)*0.25,x0+(x1-x0)*0.75]:[x0+(x1-x0)*0.25,x0+(x1-x0)*0.75]][0];
    hx.forEach(function(x){var h=RP(x-9,ym-4,x+9,ym+4);LS(s,sol,[[x-6,ym+1],[x+6,ym+1]]);LY(s,sol,h,0);});
    if(split)LS(s,sol,[[150-3,ya],[150-3,yb]]);LS(s,sol,rect(x0+4,ya,x1-4,yb));}
  [[x0,y0],[x1,y0],[x0,y1],[x1,y1],[x0,rowsY[2]],[x1,rowsY[2]]].forEach(function(c){var sx=c[0]===x0?1:-1,sy=c[1]===y1?-1:1;var cp=[[c[0],c[1]],[c[0]+sx*12,c[1]],[c[0]+sx*12,c[1]+sy*4],[c[0]+sx*4,c[1]+sy*4],[c[0]+sx*4,c[1]+sy*12],[c[0],c[1]+sy*12]];LY(s,sol,cp,1,45);});
  var front=RP(x0,y0,x1,y1);LS(s,sol,[[x0,rowsY[2]],[x1,rowsY[2]]]);var gr=[];for(var g=0;g<6;g++)gr.push(wave(x0+2,x1-2,y0+8+g*16,1,RR(R,30,50),R()*6));clipIn(s,[serp(gr)],front,sol.slice());LY(s,sol,front,0);
  var top=[[x0,y0],[x0+f*d,y0-d*0.6],[x1+f*d,y0-d*0.6],[x1,y0]];if(f<0)top=[[x0,y0],[x0-d,y0-d*0.6],[x1-d,y0-d*0.6],[x1,y0]];LY(s,sol,top,0);
  var sx2=f>0?x1:x0,side=[[sx2,y0],[sx2+f*d,y0-d*0.6],[sx2+f*d,y1-d*0.6],[sx2,y1]];LY(s,sol,side,1.6,90);
  [x0+8,x1-8].forEach(function(x){LY(s,sol,RP(x-6,y1,x+6,y1+10),0);});
  // things on top: a writing slope, a candlestick, a folded map
  var wx=150-f*30,wy=y0-6;var ws=[[wx-30,wy],[wx+30,wy],[wx+30,wy-10],[wx-30,wy-20]];LY(s,sol,EP(wx+40*f,wy-16,2,6),0);LY(s,sol,RP(wx+40*f-3,wy-10,wx+40*f+3,wy),0);LY(s,sol,ws,1.6,0);
  var cx=150+f*44;LY(s,sol,EP(cx,y0-40,1.6,4),0);LY(s,sol,RP(cx-3,y0-36,cx+3,y0-16),0);LY(s,sol,arc(cx,y0-8,10,10,PI,TAU).concat([[cx+10,y0-6],[cx-10,y0-6]]),1.2,90);
  room46(s,sol,R,fy);return s;});

S('Jacob\'s ladder toy',['Blocks That Tumble','A Trick of Ribbons','Clack Clack Cascade','Turned Over at the Top','Wooden Waterfall'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,156,162);
  // a chain of flat wooden blocks hanging from a hand, the top block tipping, ribbons crossing each
  var n=RI(R,6,7),bw=RR(R,52,56),bh=RR(R,20,22),x=150-f*RR(R,6,14),y0=RR(R,22,28);
  for(var i=0;i<n;i++){var y=y0+i*(bh+2),ang=i===0?f*RR(R,0.35,0.5):(i%2?1:-1)*0.04;var c=[x+(i===0?f*10:0),y+bh/2];var B=rot(RP(c[0]-bw/2,c[1]-bh/2,c[0]+bw/2,c[1]+bh/2),c[0],c[1],ang);
    var rb=rot([[c[0]-bw/2,c[1]-bh/2],[c[0]+bw/2,c[1]+bh/2]],c[0],c[1],ang),rb2=rot([[c[0]-bw/2+6,c[1]+bh/2],[c[0]-bw/2+6,c[1]-bh/2]],c[0],c[1],ang),rb3=rot([[c[0]+bw/2-6,c[1]+bh/2],[c[0]+bw/2-6,c[1]-bh/2]],c[0],c[1],ang);
    LS(s,sol,rb);LS(s,sol,rb2);LS(s,sol,rb3);clipIn(s,[hatch(B,2.2,f*(i%2?60:-60))],rot(RP(c[0]+bw*0.1,c[1]-bh/2,c[0]+bw/2,c[1]+bh/2),c[0],c[1],ang),sol.slice());LY(s,sol,B,0);}
  // the hand-held top block string, a toy box below with other toys
  LS(s,sol,[[x+f*10,y0-2],[x+f*14,6]]);
  var mb=[150-f*RR(R,40,50),ty+RR(R,30,34)];for(var m=0;m<5;m++){var mx=mb[0]-20+m*10;LY(s,sol,EP(mx,mb[1]-(m%2)*3,5,5),0);}
  var bx=150+f*RR(R,80,90),bb=ty+RR(R,26,30);box44(s,sol,bx-34,bb-34,bx+34,bb,14,0,0);var blk=[[bx-20,bb-34],[bx-4,bb-48],[bx+10,bb-34]];LY(s,sol,blk,1.6,30);
  var tx=150-f*RR(R,92,100),tb=ty+RR(R,20,24);LY(s,sol,EP(tx,tb-30,10,10),0);var top=[[tx-20,tb-22],[tx+20,tb-22],[tx,tb]];clipIn(s,[zz(tx-20,tx+20,tb-22,tb,4)],top,sol.slice());LY(s,sol,top,0);
  var yo=[150+f*RR(R,30,40),ty+RR(R,28,32)];LS(s,sol,[[yo[0],yo[1]-10],[yo[0]+f*20,yo[1]-40]]);LY(s,sol,EP(yo[0],yo[1],10,10),0);LS(s,sol,circle(yo[0],yo[1],4));
  wallT(s,R,ty,sol);return s;});

S('Jeepney on a street',['Chrome Horses on the Hood','Barker at the Door','Painted Like a Parade','Ten Pesos to the Market','Long Bench Ride'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,156,162);
  // long passenger body, open back, window row, front grille with chrome ornaments on the hood
  var x0=150-f*RR(R,118,124),x1=150+f*RR(R,100,108),yt=RR(R,74,80),yb=gy-16;var xm=Math.min(x0,x1),xM=Math.max(x0,x1);
  var hoodX=x1,cab=x1-f*44;var w1=[x0+f*44,yb+10],w2=[x1-f*30,yb+10];wheel50(s,sol,w1[0],w1[1],16,8,1.4);wheel50(s,sol,w2[0],w2[1],16,8,1.4);
  LS(s,sol,arc(w1[0],w1[1],20,20,PI,TAU));LS(s,sol,arc(w2[0],w2[1],20,20,PI,TAU));
  var hood=[[cab,yb-32],[hoodX,yb-28],[hoodX+f*4,yb],[cab,yb]];var gr=[[hoodX,yb-28],[hoodX+f*6,yb-26],[hoodX+f*8,yb],[hoodX+f*4,yb]];LY(s,sol,gr,1,0);
  var orn=[cab+f*14,yb-40];LY(s,sol,[[orn[0],orn[1]+8],[orn[0]+f*6,orn[1]-8],[orn[0]+f*14,orn[1]-4],[orn[0]+f*10,orn[1]+8]],1,0);LY(s,sol,EP(hoodX-f*2,yb-14,4,5),0);
  clipIn(s,[hatch(hood,3,f*70)],hood,sol.slice());LY(s,sol,hood,0);
  var ws=[[cab,yb-32],[cab+f*4,yt+8],[cab-f*8,yt+8],[cab-f*8,yb-32]];LY(s,sol,ws,0);
  var roof=[[x0-f*4,yt-6],[cab+f*8,yt-6],[cab+f*8,yt+2],[x0-f*4,yt+2]];LY(s,sol,roof,0);LS(s,sol,zz(Math.min(x0,cab),Math.max(x0,cab),yt-6,yt+2,8));
  var nw=6;for(var i=0;i<nw;i++){var wx0=x0+f*(8+i*((Math.abs(cab-x0)-16)/nw)),wx1=wx0+f*((Math.abs(cab-x0)-16)/nw-5);LY(s,sol,[[wx0,yt+8],[wx1,yt+8],[wx1,yt+26],[wx0,yt+26]],0);}
  var stripe=[[x0,yt+32],[cab,yt+32],[cab,yt+40],[x0,yt+40]];clipIn(s,[zz(xm,xM,yt+32,yt+40,3)],stripe,sol.slice());LS(s,sol,OP(stripe));
  var flame=[];for(var k=0;k<10;k++){var fx=x0+f*(10+k*14);flame.push([fx,yb-6],[fx+f*6,yb-18],[fx+f*12,yb-6]);}LS(s,sol,flame);
  var body=[[x0,yt+2],[cab-f*8,yt+2],[cab-f*8,yb],[x0,yb]];LY(s,sol,body,0);LY(s,sol,[[x0,yb],[hoodX+f*6,yb],[hoodX+f*6,yb+6],[x0,yb+6]],1.4,0);
  // the road, kerb, a stall awning behind
  var bg=[];road(bg,R,gy);var aw=[];var ax=150-f*20;for(var j=0;j<6;j++){var axx=20+j*46;aw.push(arc(axx+23,gy-108,23,8,0,PI));}bg.push(serp(aw));bg.push([[4,gy-108],[296,gy-108]]);for(var p=0;p<7;p++)bg.push([[20+p*46,gy-108],[20+p*46,gy]]);
  return fin(s,R,bg,sol,gy-1);});

S('Sugarcane press at a stall',['Juice with a Slice of Lime','Turn the Big Wheel','Crushed Twice','Street Corner Sweetness','Green Glass, Cold'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,158,164);
  // the hand press: a frame with two rollers, a big spoked flywheel and crank, a cane being fed in, juice falling to a jug
  var cx=150-f*RR(R,10,20),ry=RR(R,92,98);var fw=[cx+f*58,ry];wheel50(s,sol,fw[0],fw[1],RR(R,38,42),8,2.4);LY(s,sol,EP(fw[0]+f*34,fw[1]+34,4,7),1,0);
  var cane=strip45([cx-f*96,ry-34],[cx+f*6,ry-4],4,4);var nodes=[];for(var t=0.15;t<1;t+=0.2){var c=lerp([cx-f*96,ry-34],[cx+f*6,ry-4],t);nodes.push([c[0]-2,c[1]-5],[c[0]+2,c[1]+5]);}LS(s,sol,nodes);LY(s,sol,cane,0);
  LY(s,sol,EP(cx,ry-6,13,13),0);LS(s,sol,spiral(cx,ry-6,1,10,2.4,0));LY(s,sol,EP(cx,ry+16,13,13),0);LS(s,sol,spiral(cx,ry+16,1,10,2.4,PI));
  var fr=[[cx-22,ry-28],[cx+22,ry-28],[cx+22,ry+38],[cx-22,ry+38]];clipIn(s,[hatch(fr,2,90)],fr,sol.slice());LY(s,sol,fr,0);
  LS(s,sol,[[cx-f*4,ry+40],[cx-f*4,ry+60]]);var jug=[[cx-f*4-12,ry+60],[cx-f*4+12,ry+60],[cx-f*4+16,ry+86],[cx-f*4-16,ry+86]];LY(s,sol,jug,1.6,f*60);
  // the cart: table top, wheels, glasses, a bundle of canes leaning
  var ty=ry+90;var top=RP(30,ty,270,ty+6);LY(s,sol,top,1.4,0);[70,230].forEach(function(x){wheel50(s,sol,x,gy-8,18,8,3);});LY(s,sol,RP(40,ty+6,260,ty+18),0);
  for(var g=0;g<3;g++){var gx=150+f*(96+g*18),gb=ty;var G=[[gx-6,gb-20],[gx+6,gb-20],[gx+5,gb],[gx-5,gb]];LY(s,sol,G,0);LS(s,sol,[[gx-5,gb-12],[gx+5,gb-12]]);}
  for(var c2=0;c2<5;c2++){var bx=150-f*(118-c2*6);LY(s,sol,strip45([bx,ty],[bx+f*14,ry-60+c2*4],3,2.4),0);}
  var aw=[[16,26],[284,26],[290,40],[10,40]];clipIn(s,[zz(10,290,26,40,8)],aw,sol.slice());LY(s,sol,aw,0);[22,278].forEach(function(x){LY(s,sol,RP(x-2,40,x+2,ty),0);});
  var bg=[];road(bg,R,gy);return fin(s,R,bg,sol,gy-1);});

S('Palafito on stilts',['House Above the Tide','Ladder to the Canoe','Chiloé Shingles','Water Under the Floor','Stilts in a Row'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,132,138);
  // a row of two or three shingled houses on tall stilts over water, boat tied below
  var n=RI(R,2,3),xs=[];var W=n===3?84:110;for(var i=0;i<n;i++)xs.push(20+i*(260/n)+RR(R,0,10));
  var cb=[150+f*RR(R,30,50),wy+RR(R,22,28)];var boat=[[cb[0]-36,cb[1]-8],[cb[0]+40,cb[1]-10],[cb[0]+28,cb[1]+4],[cb[0]-26,cb[1]+4]];LY(s,sol,boat,1.6,0);LS(s,sol,[[cb[0]-30,cb[1]-8],[cb[0]-20,wy-18]]);
  xs.forEach(function(x0,i){var x1=x0+(260/n)-10,fl=wy-RR(R,26,32),eave=fl-RR(R,38,46),ridge=eave-RR(R,24,30);var cx=(x0+x1)/2;
    var win=RP(cx-12,fl-30,cx+12,fl-12);LY(s,sol,win,0);LS(s,sol,[[cx,fl-30],[cx,fl-12]]);var dr=RP(x1-24,fl-34,x1-10,fl);LY(s,sol,dr,1.4,90);
    var wall=RP(x0+4,eave,x1-4,fl);clipIn(s,[scallopRows(x0+4,x1-4,eave+4,fl,10,7)],wall,sol.slice());LY(s,sol,wall,0);
    var roof=[[x0-4,eave],[cx,ridge],[x1+4,eave]];clipIn(s,[hatch(roof,2.6,f*30)],roof,sol.slice());LY(s,sol,roof,0);
    var deck=RP(x0,fl,x1,fl+4);LY(s,sol,deck,0);for(var k=0;k<4;k++){var px=x0+6+k*(x1-x0-12)/3;LY(s,sol,RP(px-2.2,fl+4,px+2.2,wy+8),1.1,90);}
    if(i===0)ladder(s,[x0+14,wy+4],[x0+14,fl+4],8,6);});
  var bg=[];hills(bg,R,wy-2,RR(R,40,56),4);H(bg,[[4,wy-2],[296,wy-2],[296,wy],[4,wy]],2,0);return seaSky(s,R,bg,sol,wy);});

S('Dzong on a ridge',['Fortress of the Valley','White Walls, Red Band','Monks at the Gate','Cantilevered Roofs','Prayer Wheel Corridor'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,150,156);
  // tapering white walls in two tiers, a red band near the top with small windows, overhanging roofs; central tower
  var cx=150+f*RR(R,-10,10),x0=cx-RR(R,110,118),x1=cx+RR(R,110,118),wt=RR(R,92,98);
  var tw=[cx-34,cx+34],tt=RR(R,40,46);var tR=[[tw[0]-8,tt],[cx,tt-16],[tw[1]+8,tt]];LY(s,sol,EP(cx,tt-18,3,4),0);clipIn(s,[hatch(tR,2.2,f*40)],tR,sol.slice());LY(s,sol,tR,0);
  var tband=RP(tw[0],tt,tw[1],tt+12);clipIn(s,[zz(tw[0],tw[1],tt,tt+12,3)],tband,sol.slice());LY(s,sol,tband,0);
  for(var k=0;k<3;k++){var wx=tw[0]+14+k*20;LY(s,sol,RP(wx-4,tt+18,wx+4,tt+30),1,90);}var tbody=[[tw[0],tt+12],[tw[1],tt+12],[tw[1]+4,wt],[tw[0]-4,wt]];LY(s,sol,tbody,0);
  var roof=[[x0-10,wt],[x0+6,wt-12],[x1-6,wt-12],[x1+10,wt]];clipIn(s,[hatch(roof,2.2,0)],roof,sol.slice());LY(s,sol,roof,0);
  var band=RP(x0,wt,x1,wt+12);clipIn(s,[zz(x0,x1,wt,wt+12,3.2)],band,sol.slice());LY(s,sol,band,0);
  var wl=[[x0,wt+12],[x1,wt+12],[x1+8,gy],[x0-8,gy]];for(var r=0;r<2;r++)for(var i=0;i<7;i++){var wx2=x0+18+i*(x1-x0-36)/6,wy2=wt+22+r*18;LY(s,sol,[[wx2-4,wy2],[wx2+4,wy2],[wx2+3,wy2+9],[wx2-3,wy2+9]],0);}
  var gate=archP(cx,gy,10,14);clipIn(s,[hatch(gate,1.6,90)],gate,sol.slice());LY(s,sol,gate,0);sh47(s,sol,wl,f,0.12,2.2,90);LY(s,sol,wl,0);
  // the ridge falling away, prayer flags on a pole, cypress-like trees
  var pole=[150-f*RR(R,126,132),gy-6];LS(s,sol,flagLine([pole[0],pole[1]-70],[cx-f*90,wt+4],14,7,6));LY(s,sol,RP(pole[0]-1.4,pole[1]-74,pole[0]+1.4,pole[1]),0);
  [150+f*130,150+f*118].forEach(function(x,i){poplar(s,[],R,x,gy+2,RR(R,40,56),9,2);});
  var bg=[];var rd=[];for(var x=4;x<=296;x+=6)rd.push([x,gy+4+Math.abs(x-cx)*0.12]);bg.push(rd);H(bg,rd.concat([[296,196],[4,196]]),3.2,f*30);var pk=peaks(bg,R,gy-30,RR(R,70,90),3,2.4);
  return fin(s,R,bg,sol,gy-1);});

S('Ksar with vaulted granaries',['Ghorfa Stacked to the Sky','Barrel Vaults in Mud','Grain Kept for Lean Years','Stairs Without Rails','Courtyard of Doors'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,156,162);
  // rows of barrel-vaulted cells stacked three or four high, small doors, outside stairs, a ladder
  var nRow=RI(R,3,4),cw=RR(R,36,40),ch=RR(R,28,30),x0=RR(R,22,30),nC=Math.floor((292-x0*2)/cw);
  for(var r=0;r<nRow;r++){var b=gy-r*ch,off=(r%2)*cw*0.2,cnt=nC-(r>1?1:0);for(var c=0;c<cnt;c++){var x=x0+off+c*cw;var cell=[[x,b]].concat([[x,b-ch+8]]).concat(arc(x+cw/2,b-ch+8,cw/2,8,PI,TAU)).concat([[x+cw,b]]);
    var dr=archP(x+cw/2,b-2,4,6);if((c+r)%3!==1){LY(s,sol,dr,1.1,90);}else LS(s,sol,[[x+cw/2-4,b-ch+14],[x+cw/2+4,b-ch+14]]);
    shX(s,sol,cell,f>0?x+cw*0.72:x,f>0?x+cw:x+cw*0.28,2.2,90);if((c*7+r)%4===0)LS(s,sol,[[x+cw*0.2,b-4],[x+cw*0.2+6,b-12],[x+cw*0.2+12,b-4]]);LY(s,sol,cell,0);LS(s,sol,arc(x+cw/2,b-ch+12,cw/2-3,6,PI*1.1,PI*1.9));}}
  var stx=150+f*RR(R,20,40);var st=[];for(var k=0;k<8;k++){st.push([stx+f*k*6,gy-k*6],[stx+f*(k+1)*6,gy-k*6]);if(k<7)st.push([stx+f*(k+1)*6,gy-(k+1)*6]);}LS(s,sol,st);
  ladder(s,[x0+cw*1.5,gy],[x0+cw*1.5+6,gy-ch*2+8],8,6);
  var pmx=150-f*RR(R,120,128);for(var pk=0;pk<6;pk++){var aa=-PI/2+(pk-2.5)*0.5;LS(s,sol,quad([pmx,gy-90],[pmx+Math.cos(aa)*20,gy-90+Math.sin(aa)*12-6],[pmx+Math.cos(aa)*34,gy-90+Math.sin(aa)*20+10],8));}LY(s,sol,strip45([pmx,gy],[pmx+f*4,gy-90],3,2.4),1.2,0);
  var bg=[];gnd(bg,R,gy,RR(R,4,4.6));var du=[];for(var x2=4;x2<=296;x2+=4)du.push([x2,gy-ch*nRow-RR(R,0,2)-14*Math.sin(x2/60)]);
  return fin(s,R,bg,sol,gy-1);});

S('Packhorse bridge over a beck',['Narrow as a Saddle','Hump Over the Stream','Parapets Knee High','Peat Water Running','Old Way Over the Fell'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,150,156);
  // a single steep stone arch with low parapets, rough voussoirs, water and rocks below, fells behind
  var cx=150+f*RR(R,-12,0),span=RR(R,56,62),rise=RR(R,48,54),deck=wy-rise-RR(R,10,14);
  var rk=[[cx-span-30,wy+10],[cx+span+24,wy+16],[cx-10,wy+30]];rk.forEach(function(p,i){rock44(s,sol,R,p[0],p[1],RR(R,14,20),RR(R,7,10),2,RR(R,30,60));});
  var arch=arc(cx,wy,span,rise,PI,TAU);var vs=[];for(var i=0;i<=14;i++){var a=PI+i*PI/14,p0=[cx+span*Math.cos(a),wy+rise*Math.sin(a)],p1=[cx+(span+10)*Math.cos(a),wy+(rise+10)*Math.sin(a)];vs.push(p0,p1,p0);}LS(s,sol,vs);LS(s,sol,arc(cx,wy,span+10,rise+10,PI,TAU));
  var prof=[[cx-span-70,wy+6],[cx-span-20,deck+18],[cx,deck],[cx+span+20,deck+18],[cx+span+70,wy+6]];var top=curve(prof,8);var par=top.map(function(p){return [p[0],p[1]-10];});
  var body=top.concat(arc(cx,wy,span,rise,TAU,PI).slice(0).reverse().reverse()).concat([]);var B=par.concat([[cx+span+70,wy+6]]).concat(arc(cx,wy,span,rise,0,-PI).map(function(p){return p;})).concat([[cx-span-70,wy+6]]);
  var ins=[];for(var j=0;j<4;j++)ins.push(par.map(function(p){return [p[0],p[1]+3+j*6];}));LS(s,sol,serp(ins));
  var stones=[];for(var y=deck+14;y<wy;y+=7){var row=[];for(var x=cx-span-60;x<cx+span+60;x+=RR(R,9,13))row.push([x,y],[x,y+7],[x,y]);stones.push(row);}
  LS(s,sol,par);clipIn(s,[serp(stones)],B,sol.concat([arch.concat([[cx+span,wy]])]));LY(s,sol,B,0);
  // the beck: water rows under the arch and around the rocks, then the fells
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.2));hills(bg,R,wy-6,RR(R,50,70),3.4);
  return fin(s,R,bg,sol,wy-2);});

// ---- batch 50 chunk C: animals, sea life, plants ----
// a rosette of sword leaves radiating from c over angles a0..a1 (one stroke per leaf pair)
function rosette50(s,sol,R,c,rx,ry,n,a0,a1,w){for(var i=0;i<n;i++){var a=a0+(a1-a0)*(i+0.5)/n,L=RR(R,0.75,1);var e=[c[0]+Math.cos(a)*rx*L,c[1]+Math.sin(a)*ry*L];LY(s,sol,lens(c,e,w),0);}}
// palm-like crown of drooping fronds from top t, n fronds, length L
function fronds50(s,sol,R,t,n,L,f){for(var i=0;i<n;i++){var a=-PI+i*PI/(n-1)+RR(R,-0.1,0.1);var m=[t[0]+Math.cos(a)*L*0.55,t[1]+Math.sin(a)*L*0.45-10],e=[t[0]+Math.cos(a)*L,t[1]+Math.sin(a)*L*0.3+L*0.25];
  var sp=quad(t,m,e,10);var lf=[];for(var k=1;k<sp.length-1;k++){var q=sp[k];lf.push(q,[q[0]+(e[0]-t[0])*0.05,q[1]+8],q);}LS(s,sol,sp.concat(lf.slice(0).reverse().slice(0,0)));LS(s,sol,lf);}}
function eye50(s,sol,x,y,r){LY(s,sol,EP(x+r*0.25,y-r*0.25,r*0.25,r*0.25),0);var E=EP(x,y,r,r);clipIn(s,[hatch(E,0.9,0)],E,sol.slice());LY(s,sol,E,0);return E;}
// fish outline from nose n to tail root t with depth d; returns polygon
function fish50(n,t,d,hump){var dx=t[0]-n[0],dy=t[1]-n[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy,ny=ux,top=[],bot=[];for(var i=0;i<=20;i++){var u=i/20,w=d*Math.pow(Math.sin(PI*Math.min(1,u*0.9+0.05)),0.8)*(1-u*0.45);var c=[n[0]+dx*u,n[1]+dy*u];top.push([c[0]-nx*w*(hump||1),c[1]-ny*w*(hump||1)]);bot.push([c[0]+nx*w*0.8,c[1]+ny*w*0.8]);}return top.concat(bot.reverse());}

S('Cuscus in a tree',['Slow Climber, Woolly Coat','Tail Round the Branch','Night Eyes in the Canopy','Island Forest','Holding On'],function(R){
  var s=[],sol=[],f=f48(R);
  // the round woolly body hugging a sloping branch, head turned to us, tail curled round
  var bp0=[150-f*150,RR(R,140,150)],bp1=[150+f*150,RR(R,96,106)];var cy=interpY([bp0[0]<bp1[0]?bp0:bp1,bp0[0]<bp1[0]?bp1:bp0],150);
  var bc=[150-f*6,cy-34],hc=[150+f*36,cy-58];
  var ea=EP(hc[0]-14,hc[1]-18,5,4),eb=EP(hc[0]+14,hc[1]-18,5,4);eye50(s,sol,hc[0]-8,hc[1]-4,4.2);eye50(s,sol,hc[0]+8,hc[1]-4,4.2);LY(s,sol,EP(hc[0],hc[1]+8,4,3),1,0);LS(s,sol,[[hc[0]-4,hc[1]+12],[hc[0],hc[1]+14],[hc[0]+4,hc[1]+12]]);
  var head=fleece50(hc[0],hc[1],22,20,R);LY(s,sol,ea,0);LY(s,sol,eb,0);LY(s,sol,head,0);
  var paws=[[bc[0]+f*30,cy-6],[bc[0]-f*24,cy+4]];paws.forEach(function(p){LY(s,sol,EP(p[0],p[1]-2,7,5),0);LS(s,sol,[[p[0]-5,p[1]+2],[p[0]-5,p[1]+6]]);LS(s,sol,[[p[0],p[1]+3],[p[0],p[1]+7]]);LS(s,sol,[[p[0]+5,p[1]+2],[p[0]+5,p[1]+6]]);});
  var body=fleece50(bc[0],bc[1],40,32,R);var fur=[];for(var k=0;k<11;k++){var y=bc[1]-26+k*5;fur.push(wave(bc[0]-40,bc[0]+40,y,1.4,7,k));}clipIn(s,[serp(fur)],body,sol.slice());LY(s,sol,body,0);
  var tl=[[bc[0]-f*34,bc[1]+18],[bc[0]-f*56,cy+12],[bc[0]-f*50,cy+30],[bc[0]-f*36,cy+22]];var T=tube(curve(tl,6),function(u){return 6*(1-u*0.6);}).P;LY(s,sol,T,0);
  branch47(s,sol,R,bp0,bp1,9,6,2.4);var tw=lerp(bp0,bp1,0.78);branch47(s,sol,R,tw,[tw[0]+f*20,tw[1]-70],4,2,0);
  for(var l=0;l<7;l++){var p=lerp(bp0,bp1,RR(R,0.02,0.98)),a=(l%2?-PI/2:PI/2)+RR(R,-1,1);leaf46(s,sol,[p[0],p[1]],[p[0]+Math.cos(a)*44,p[1]+Math.sin(a)*36],10,l%3?0:1.8);}
  var b2=[150+f*150,RR(R,168,180)],b3=[150-f*40,RR(R,196,198)];branch47(s,sol,R,b2,b3,6,8,2.4);return sky2(s,R,196,sol);});

S('Kagu on the forest floor',['Grey Ghost of the Ridge','Crest Raised in Warning','Nearly Flightless','Red Bill, Red Legs','Listening for Worms'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,166,172);
  // a pale upright bird with a long crest, standing on one leg among leaf litter and ferns
  var x=150-f*RR(R,6,16),b=gy+4,sz=RR(R,38,42);var crest=[];var hc=[x+f*sz*0.55,b-sz*2.55];for(var k=0;k<7;k++){var a=PI+f*0.2+k*0.12*f;crest.push([hc[0]-f*sz*0.2,hc[1]-sz*0.15],[hc[0]-f*(sz*0.6+k*3),hc[1]-sz*0.9+k*3]);}LS(s,sol,crest);
  var body=bird47(s,sol,R,x,b-sz*0.9,sz,f,{lean:0.25,tail:0.7,beak:0.7,wg:2,bars:1});
  LS(s,sol,[[x,b-sz*0.9],[x+f*2,b-sz*0.4],[x,b]]);LS(s,sol,[[x+f*8,b-sz*0.9],[x+f*16,b-sz*0.55],[x+f*10,b-sz*0.6]]);
  // ferns, a mossy log, leaf litter
  [[150+f*90,b,150+f*120,b-60,150+f*150,b-100],[150-f*80,b,150-f*120,b-50,150-f*146,b-70],[150+f*40,b,150+f*70,b-34,150+f*96,b-40]].forEach(function(F){LS(s,sol,fern([F[0],F[1]],[F[2],F[3]],[F[4],F[5]],RR(R,40,54)));});
  var lx=150-f*RR(R,50,60),ly=b-14;var log=[[lx-60,ly-12],[lx+50,ly-16],[lx+50,ly+10],[lx-60,ly+12]];LY(s,sol,EP(lx+f*50,ly-3,7,13),0);clipIn(s,[waterS(R,lx-60,lx+50,ly-12,ly+10,3,0.8)],log,sol.slice());LY(s,sol,log,0);
  var bg=[];for(var t=0;t<3;t++){var x2=RR(R,20,280);bg.push([[x2,4],[x2,b]]);bg.push([[x2+10,4],[x2+10,b]]);}gnd(bg,R,b);return fin(s,R,bg,sol,b-1);});

S('Ibisbill on river stones',['Shingle Bird','Bill Like a Sickle','Glacier Meltwater','Grey on Grey Stones','Wading the Braided River'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,128,134);
  // a grey bird with black face and a long down-curved bill, among rounded stones in a fast shallow river
  var x=150-f*RR(R,10,20),b=wy+RR(R,22,26),sz=RR(R,24,28);var hc=[x+f*sz*0.55,b-sz*1.75-sz*0.9];
  var bill=tube(quad([hc[0]+f*sz*0.35,hc[1]+2],[hc[0]+f*sz*1.6,hc[1]+2],[hc[0]+f*sz*1.9,hc[1]+sz*1.3],10),function(u){return 2.6*(1-u*0.8);}).P;LY(s,sol,bill,0);
  var cap=arc(hc[0],hc[1],sz*0.44,sz*0.42,PI*1.05,TAU+0.35).concat([[hc[0],hc[1]+sz*0.1]]);clipIn(s,[hatch(cap,1.1,30)],cap,sol.slice());
  var band=[[x-sz*0.9,b-sz*1.6-sz*0.9],[x+sz*0.9,b-sz*1.9-sz*0.9],[x+sz*0.9,b-sz*1.7-sz*0.9],[x-sz*0.9,b-sz*1.4-sz*0.9]];
  var body=bird47(s,sol,R,x,b-sz*0.9,sz,f,{lean:0.15,tail:0.6,beak:0.01,wg:1.8,breast:0});
  LS(s,sol,[[x-f*4,b-sz*0.9],[x-f*6,b]]);LS(s,sol,[[x+f*4,b-sz*0.9],[x+f*8,b-sz*0.3],[x+f*4,b]]);
  // stones: big ones around the bird, small shingle in rows behind
  var st=[[x-f*10,b+6,30,10],[150+f*90,b+2,34,14],[150-f*100,b+14,40,14],[150+f*30,b+24,26,9],[150-f*40,wy+6,22,8],[150+f*120,wy+8,18,7]];st.forEach(function(q){rock44(s,sol,R,q[0],q[1],q[2],q[3],2.2,RR(R,30,60));});
  var sh=[];for(var r=0;r<3;r++){var row=[];for(var xx=8;xx<292;xx+=RR(R,10,14))row.push(arc(xx,wy-2-r*6,5,3,PI,TAU));sh.push([].concat.apply([],row));}
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.6));A(bg,sh);bg.push([[4,wy-18],[296,wy-18]]);peaks(bg,R,wy-18,RR(R,50,70),3,2.6);
  return fin(s,R,bg,sol,wy-19);});

S('Barbet at its nest hole',['Bristles at the Bill','Chiselled Doorway','Dead Branch Tenant','Tok Tok Tok','Bright Head, Stout Beak'],function(R){
  var s=[],sol=[],f=f48(R);
  // a stout bird clinging beside a round hole in a dead trunk, broken branch stubs, fig leaves around
  var tx=150-f*RR(R,0,10),tw=RR(R,40,44);var hole=[tx-f*4,RR(R,86,94)];
  var x=hole[0]+f*36,y=hole[1]+20,sz=RR(R,24,26);
  var body=bird47(s,sol,R,x,y,sz,-f,{lean:-0.5,tail:1,beak:0.65,wg:1.8,capG:1,breast:2.2});
  LS(s,sol,[[x-f*sz*0.4,y-sz*1.9],[x-f*sz*1.1,y-sz*2.2]]);LS(s,sol,[[x-f*sz*0.4,y-sz*1.7],[x-f*sz*1.1,y-sz*1.6]]);
  var H0=EP(hole[0],hole[1],12,14);clipIn(s,[hatch(H0,1.2,0)],H0,sol.slice());LY(s,sol,H0,0);LS(s,sol,EP(hole[0],hole[1],16,18));
  var T=[[tx-tw,4],[tx+tw,4],[tx+tw+6,196],[tx-tw-6,196]];var stub=[[tx-f*tw,60],[tx-f*(tw+40),40],[tx-f*(tw+44),48],[tx-f*tw,72]];LY(s,sol,EP(tx-f*(tw+42),44,4,5),1,0);LY(s,sol,stub,0);
  var bark=[];for(var i=0;i<7;i++){var bx=tx-tw+8+i*(tw*2-12)/6;bark.push(curve([[bx,4],[bx+RR(R,-4,4),60],[bx+RR(R,-3,3),130],[bx+RR(R,-4,4),196]],5));}clipIn(s,[serp(bark)],T,sol.slice());LY(s,sol,T,0);
  for(var l=0;l<RI(R,6,7);l++){var side=l%2?1:-1,px=tx+side*RR(R,70,140),py=RR(R,20,180),a=RR(R,0,TAU);leaf46(s,sol,[px,py],[px+Math.cos(a)*34,py+Math.sin(a)*24],10,l%3?0:1.6);}
  [[tx+f*80,4,tx+f*120,196],[tx-f*120,4,tx-f*96,196]].forEach(function(q){branch47(s,sol,R,[q[0],q[1]],[q[2],q[3]],6,8,0);});
  return sky2(s,R,196,sol);});

S('Sifaka on a tree trunk',['Dancer at Rest','White Coat, Dark Face','Leap Between Trunks','Spiny Forest Morning','Arms Wide on the Bark'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,176,182);
  // a lemur clinging upright to a vertical trunk, long legs folded, long tail hanging
  var tx=150+f*RR(R,6,16),tw=RR(R,16,18);var bc=[tx-f*26,RR(R,98,104)];var hc=[bc[0]+f*6,bc[1]-44];
  var face=EP(hc[0]-f*2,hc[1]+2,9,10);LY(s,sol,EP(hc[0]-f*2,hc[1]+10,3,2),1,0);eye50(s,sol,hc[0]-f*6,hc[1]-2,3.2);eye50(s,sol,hc[0]+f*3,hc[1]-2,3.2);LY(s,sol,face,0);
  var head=fleece50(hc[0],hc[1],16,15,R);LY(s,sol,head,0);
  var arm=[[bc[0]+f*10,bc[1]-24],[tx-f*4,bc[1]-40],[tx+f*6,bc[1]-46]];limb(s,sol,arm,5,4,0);var hand=EP(tx+f*4,bc[1]-46,5,5);LY(s,sol,hand,0);
  var leg=[[bc[0],bc[1]+20],[bc[0]+f*20,bc[1]+40],[tx-f*2,bc[1]+30]];limb(s,sol,leg,9,5,0);LY(s,sol,EP(tx,bc[1]+30,6,8),0);
  var body=blob([[bc[0]-14,bc[1]-34],[bc[0]+14,bc[1]-34],[bc[0]+18,bc[1]],[bc[0]+12,bc[1]+30],[bc[0]-12,bc[1]+30],[bc[0]-18,bc[1]]],5);var fur=[];for(var k=0;k<9;k++)fur.push(wave(bc[0]-20,bc[0]+20,bc[1]-30+k*7,1.3,6,k));clipIn(s,[serp(fur)],body,sol.slice());LY(s,sol,body,0);
  var tail=tube(curve([[bc[0]-f*4,bc[1]+28],[bc[0]-f*10,bc[1]+60],[bc[0]-f*4,bc[1]+86],[bc[0]+f*6,gy-20]],6),function(u){return 5;}).P;LY(s,sol,tail,0);
  // the trunk, a second thorny trunk, scrub on the ground
  var T=[[tx-tw,4],[tx+tw,4],[tx+tw+4,gy+4],[tx-tw-4,gy+4]];clipIn(s,[zz(tx-tw,tx+tw,4,gy+4,5)],T,sol.slice());LY(s,sol,T,0);
  var t2=150-f*RR(R,96,110);var T2=[[t2-8,4],[t2+8,4],[t2+10,gy+4],[t2-10,gy+4]];var th=[];for(var y=10;y<gy;y+=8){th.push([t2-8,y],[t2-16,y-4],[t2-8,y+2],[t2+8,y+4],[t2+16,y],[t2+8,y+6]);}LS(s,sol,th);clipIn(s,[hatch(T2,2,90)],T2,sol.slice());LY(s,sol,T2,0);
  for(var b=0;b<3;b++)bush(s,sol,R,RR(R,30,270),gy+6,RR(R,22,32),RR(R,18,26),2.4);
  return outdoor(s,R,[],sol,gy+4,RR(R,16,24));});

S('Argus pheasant displaying',['A Hundred Painted Eyes','Fan Raised in the Clearing','Dancing Floor Swept Clean','Wings Like a Shell','Hidden Head, Shown Feathers'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,166,172);
  // the great fan of wing feathers raised in a half circle, each feather with a row of eye spots, two long tail plumes above
  var c=[150-f*RR(R,0,8),gy-RR(R,20,24)],r=RR(R,108,114),n=9;
  var tl=[[c[0]+f*10,c[1]-30],[c[0]+f*40,c[1]-120],[c[0]+f*60,c[1]-150]];LS(s,sol,tube(curve(tl,6),function(u){return 3*(1-u*0.5);}).P);LS(s,sol,tube(curve([[c[0]+f*16,c[1]-30],[c[0]+f*56,c[1]-110],[c[0]+f*84,c[1]-140]],6),function(u){return 3*(1-u*0.5);}).P);
  var head=[c[0]+f*8,c[1]-16];LY(s,sol,EP(head[0],head[1],7,6),1.2,0);LS(s,sol,[[head[0]+f*6,head[1]],[head[0]+f*14,head[1]+2]]);
  for(var i=0;i<n;i++){var a=PI+(i+0.5)*PI/n,e=[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r*0.95];var F=lens(c,e,RR(R,8,10));
    var oc=[];for(var k=0;k<3;k++){var q=lerp(c,e,0.5+k*0.16);oc.push(spiral(q[0],q[1],0.5,3.4,1.6,a));}oc.forEach(function(o){LS(s,sol,o);});LS(s,sol,[c,e]);LY(s,sol,F,0);}
  // the bird's body behind the fan, legs, a cleared dance floor and forest behind
  LS(s,sol,[[c[0]-6,c[1]],[c[0]-8,gy]]);LS(s,sol,[[c[0]+6,c[1]],[c[0]+8,gy]]);
  var bg=[];for(var t=0;t<3;t++){var x2=RR(R,20,280);bg.push([[x2,4],[x2,gy]]);bg.push([[x2+12,4],[x2+12,gy]]);}gnd(bg,R,gy);return fin(s,R,bg,sol,gy-1);});

S('Mata mata in a stream',['Leaf That Breathes','Snorkel Nose','Waiting in the Blackwater','Ridged Like Bark','Gape and Gulp'],function(R){
  var s=[],sol=[],f=f48(R),bed=RR(R,162,168);
  // a flat ridged shell with three keels, a broad triangular fringed head with a snorkel nose, among sunken leaves
  var cx=150-f*RR(R,20,30),cy=bed-RR(R,30,34),rx=RR(R,66,72),ry=RR(R,26,30);var hd=[cx+f*(rx+44),cy+8];
  var head=[[hd[0]-f*44,hd[1]-16],[hd[0]+f*10,hd[1]-10],[hd[0]+f*26,hd[1]-2],[hd[0]+f*10,hd[1]+10],[hd[0]-f*44,hd[1]+16]];var fr=[];for(var k=0;k<10;k++){var t=k/9;var p=lerp([hd[0]-f*40,hd[1]+16],[hd[0]+f*10,hd[1]+10],t);fr.push(p,[p[0],p[1]+5],p);}LS(s,sol,fr);
  LS(s,sol,[[hd[0]+f*26,hd[1]-2],[hd[0]+f*40,hd[1]-6]]);eye50(s,sol,hd[0]-f*4,hd[1]-6,2.4);clipIn(s,[waterS(R,hd[0]-50,hd[0]+30,hd[1]-16,hd[1]+16,3,0.6)],head,sol.slice());LY(s,sol,head,0);
  var neck=[[cx+f*rx*0.7,cy-8],[hd[0]-f*44,hd[1]-12],[hd[0]-f*44,hd[1]+14],[cx+f*rx*0.7,cy+18]];LY(s,sol,neck,2,f*60);
  var shell=blob([[cx-rx,cy+6],[cx-rx*0.8,cy-ry*0.7],[cx-rx*0.2,cy-ry],[cx+rx*0.5,cy-ry*0.85],[cx+rx,cy-ry*0.1],[cx+rx*0.9,cy+ry*0.5],[cx,cy+ry*0.65]],5);
  var keels=[];[-0.4,0,0.4].forEach(function(o){var row=[];for(var x=cx-rx*0.8;x<cx+rx*0.8;x+=12)row.push([x,cy+o*ry-4],[x+6,cy+o*ry-10],[x+12,cy+o*ry-4]);keels.push(row);});LS(s,sol,serp(keels));
  clipIn(s,[hatch(shell,2.6,f*30)],shell,sol.slice());LY(s,sol,shell,0);
  [[cx-f*rx*0.6,cy+ry*0.4],[cx+f*rx*0.5,cy+ry*0.5]].forEach(function(p){var L=[[p[0]-10,p[1]],[p[0]+10,p[1]],[p[0]+14,bed],[p[0]-8,bed]];LY(s,sol,L,1.6,90);});
  for(var l=0;l<RI(R,6,8);l++){var lx=RR(R,10,290),ly=RR(R,bed-6,bed+20),a=RR(R,-0.4,0.4);leaf46(s,sol,[lx-22,ly],[lx+22,ly+Math.sin(a)*20],8,l%2?1.8:0);}
  var rt=[];for(var j=0;j<3;j++){var rx2=RR(R,20,280);rt.push(curve([[rx2,4],[rx2+RR(R,-20,20),60],[rx2+RR(R,-30,30),bed]],6));}rt.forEach(function(st){LS(s,sol,st);});
  underwater(s,R,sol,bed);return s;});

S('Sea spider on a sponge',['Legs Longer Than Life','Stilts on the Seabed','Cold Water Walker','Eight Hinges','Pale Lattice Wanderer'],function(R){
  var s=[],sol=[],f=f48(R),bed=RR(R,170,176);
  // a tiny body with eight long jointed legs spread wide across a lumpy sponge
  var bc=[150+f*RR(R,0,10),RR(R,86,92)];var segs=[];for(var k=0;k<4;k++)segs.push(EP(bc[0]+f*(k-1.5)*8,bc[1],5,4));
  var pr=strip45([bc[0]+f*16,bc[1]],[bc[0]+f*30,bc[1]-4],3,2);LY(s,sol,pr,1,0);segs.forEach(function(P){LY(s,sol,P,1.2,90);});
  for(var i=0;i<4;i++)[-1,1].forEach(function(sd){var root=[bc[0]+f*(i-1.5)*8,bc[1]+sd*3],a=sd*(PI/2)+f*(i-1.5)*0.45,j1=[root[0]+Math.cos(a)*16+f*(i-1.5)*14,root[1]+Math.sin(a)*14-sd*4],j2=[j1[0]+Math.cos(a)*40+f*(i-1.5)*26,j1[1]-sd*26+Math.sin(a)*8],j3=[j2[0]+f*(i-1.5)*24,j2[1]+50+RR(R,-8,8)];
    if(sd<0){j2=[j1[0]+f*(i-1.5)*36,j1[1]-40];j3=[j2[0]+f*(i-1.5)*30,bed-RR(R,30,50)];}else{j2=[j1[0]+f*(i-1.5)*30,j1[1]+22];j3=[j2[0]+f*(i-1.5)*26,bed-RR(R,20,40)];}
    [[root,j1],[j1,j2],[j2,j3]].forEach(function(sg,m){LY(s,sol,strip45(sg[0],sg[1],1.8-m*0.3,1.6-m*0.3),0);LY(s,sol,EP(sg[1][0],sg[1][1],2.2,2.2),0);});});
  // the sponge: lumpy mound with pores, a sea fan beside it, sea squirts
  var sp=blob([[30,bed],[40,bed-50],[90,bed-70],[150,bed-62],[210,bed-76],[262,bed-48],[272,bed]],6);var pores=[];for(var p=0;p<9;p++){var px=RR(R,50,250),py=RR(R,bed-50,bed-10);if(pip([px,py],sp))pores.push(EP(px,py,RR(R,3,5),RR(R,2,3)));}pores.forEach(function(P){LY(s,sol,P,0);});clipIn(s,[waterS(R,30,272,bed-80,bed,4.2,0.8)],sp,sol.slice());LY(s,sol,sp,0);
  var fx=150-f*RR(R,110,120);var br=[];branch44(br,[fx,bed-40],-PI/2,30,4,R,0.5);br.forEach(function(st){LS(s,sol,st);});
  underwater(s,R,sol,bed);return s;});

S('Arowana in a river',['Dragon Scales','Barbels Forward','Silver in the Flood Forest','Jump for a Beetle','Surface Hunter'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,36,42),bed=RR(R,172,178);
  // a long fish just under the surface: upturned mouth with barbels, big scales, long dorsal and anal fins far back
  var n=[150+f*RR(R,110,118),RR(R,82,88)],t=[150-f*RR(R,74,82),RR(R,92,98)];var P=fish50(n,t,RR(R,22,24),0.8);
  var ux=(t[0]-n[0]),uy=t[1]-n[1],L=Math.hypot(ux,uy);ux/=L;uy/=L;var tf=tailF(t,ux,uy,RR(R,30,34));LY(s,sol,tf,0);clipIn(s,[rays(tf,t,7)],tf,[]);
  [[n[0]+f*2,n[1]-4],[n[0]+f*2,n[1]+2]].forEach(function(b){LY(s,sol,strip45(b,[b[0]+f*16,b[1]-8],1,0.6),0);});eye50(s,sol,n[0]-f*14,n[1]-2,4);LS(s,sol,quad([n[0]-f*26,n[1]-14],[n[0]-f*32,n[1]],[n[0]-f*24,n[1]+14],8));
  var sc=[];for(var c=0;c<8;c++){var row=[];for(var r=-2;r<=2;r++){var q=[n[0]-f*(36+c*16),n[1]+4+r*8+c*1.2];row.push(arc(q[0],q[1],5,4,f>0?-PI/2:PI/2,f>0?PI/2:1.5*PI));}sc.push([].concat.apply([],row));}clipIn(s,[serp(sc)],P,sol.slice());
  var df=[[t[0]+ux*-40,t[1]-18],[t[0]+ux*-6,t[1]-14],[t[0]+ux*14,t[1]-24],[t[0]+ux*-30,t[1]-30]];var af=[[t[0]+ux*-44,t[1]+14],[t[0]+ux*-6,t[1]+10],[t[0]+ux*14,t[1]+24],[t[0]+ux*-36,t[1]+28]];
  LY(s,sol,P,0);finR(s,sol,blob(df,4),[t[0]-ux*40,t[1]-16],6);finR(s,sol,blob(af,4),[t[0]-ux*44,t[1]+12],6);var pf=[[n[0]-f*40,n[1]+14],[n[0]-f*62,n[1]+34],[n[0]-f*48,n[1]+16]];LY(s,sol,pf,0);
  // flooded forest: roots and trunks down from the surface, the surface line with light ripples, leaves on the bed
  var tr=[[150-f*120,0.5],[150+f*30,0.4],[150+f*134,0.6]];tr.forEach(function(q){var x=q[0];var T=[[x-8,wy],[x+8,wy],[x+12,bed],[x-12,bed]];clipIn(s,[zz(x-8,x+8,wy,bed,4)],T,sol.slice());LY(s,sol,T,0);for(var k=0;k<3;k++)LS(s,sol,quad([x,bed-10],[x+(k-1)*20,bed-4],[x+(k-1)*34,bed+4],6));});
  LS(s,sol,[[4,wy],[296,wy]]);var sky=[];sky.push(rows(4,296,8,wy-3,5));behind(s,sky,sol);
  var bg=[];seabed(bg,R,bed,0);bg.push(waterS(R,4,296,wy+6,bed-6,RR(R,7,8),1));behind(s,bg,sol);return s;});

S('Velvet worm on moss',['Soft Legs, Slow Hunt','Glue at the Ready','Older Than the Forest','Damp Log Prowler','Velvet Under the Bark'],function(R){
  var s=[],sol=[],f=f48(R);
  // a long soft-bodied creature with many stubby legs and two antennae, crawling along a mossy log
  var ly=RR(R,128,134);var sp=[];for(var i=0;i<=10;i++){var t=i/10;sp.push([150-f*120+f*t*220,ly-36-10*Math.sin(t*PI*1.3+0.4)]);}var body=tube(curve(sp,6),function(u){return 12*(u<0.08?u/0.08*0.7+0.3:1)*(u>0.9?(1-u)/0.1*0.6+0.4:1);});
  var head=sp[10];LS(s,sol,quad(head,[head[0]+f*14,head[1]-20],[head[0]+f*30,head[1]-20],8));LS(s,sol,quad(head,[head[0]+f*20,head[1]-10],[head[0]+f*34,head[1]-2],8));
  var legs=[];for(var k=1;k<16;k++){var q=body.L[Math.round(k/16*(body.L.length-1))];legs.push(q,[q[0]+f*1.5,q[1]+5],[q[0]+f*3,q[1]]);}LS(s,sol,legs);
  var rg=[],dd=1;for(var i=0;i<body.L.length;i+=2){var Ri=body.R[body.R.length-1-i];if(dd>0)rg.push(body.L[i],Ri);else rg.push(Ri,body.L[i]);dd=-dd;}clipIn(s,[rg],body.P,sol.slice());LY(s,sol,body.P,0);
  // the log covered in moss cushions, a fungus bracket, ferns
  var lg=[[4,ly-6],[296,ly-14],[296,ly+40],[4,ly+46]];var moss=[];for(var m=0;m<7;m++){var mx=20+m*42+RR(R,-8,8),my=interpY([[4,ly-6],[296,ly-14]],mx)+2;var P=scallop(mx,my,RR(R,20,26),RR(R,6,8),12,0.2);P.pop();LY(s,sol,P.filter(function(p){return true;}),0);}
  var br=[150+f*RR(R,90,110),ly+12];[0,1,2].forEach(function(k){var P=arc(br[0],br[1]+k*10,24-k*4,8,PI,TAU).concat([[br[0]+24-k*4,br[1]+k*10]]);LY(s,sol,P,k===1?1.4:0,0);});
  var bark=[];for(var j=0;j<6;j++)bark.push(wave(4,296,ly+4+j*7,1.2,RR(R,20,30),R()*6));clipIn(s,[serp(bark)],lg,sol.slice());LY(s,sol,lg,0);
  [[30,196,60,140,110,110],[270,196,240,150,190,120]].forEach(function(F){LS(s,sol,fern([F[0],F[1]],[F[2],F[3]],[F[4],F[5]],50));});
  var bg=[];var fl=[];for(var y=ly+50;y<196;y+=5)fl.push(wave(4,296,y,1,14,y));bg.push(serp(fl));for(var t2=0;t2<4;t2++){var x=RR(R,20,280);bg.push([[x,4],[x+RR(R,-6,6),ly]]);bg.push([[x+12,4],[x+12+RR(R,-6,6),ly]]);}behind(s,bg,sol);return sky2(s,R,ly,sol);});

S('Puya raimondii in flower',['Queen of the Andes','Once in a Century','Ten Thousand Flowers','High Puna Wind','Tower Above the Grass'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,160,166);
  // a huge flower spike rising from a spiky rosette on a short trunk, studded with flowers; more rosettes; peaks behind
  var cx=150-f*RR(R,14,24),rb=gy-RR(R,36,42),top=RR(R,10,16);var sp=[[cx-18,rb-30],[cx-12,top+30],[cx,top],[cx+12,top+30],[cx+18,rb-30]];var S0=blob(sp,8);
  var fl=[];for(var y=top+14;y<rb-36;y+=6){var w=interpY([[top,2],[top+40,10],[rb-30,17]],y);var row=[];for(var x=-w;x<=w;x+=5)row.push([cx+x,y],[cx+x+2.5,y-3],[cx+x+5,y]);fl.push(row);}clipIn(s,[serp(fl)],S0,sol.slice());LY(s,sol,S0,0);
  rosette50(s,sol,R,[cx,rb],60,40,RI(R,16,18),PI*1.05,PI*1.95,3.6);rosette50(s,sol,R,[cx,rb],56,30,8,0.15,PI-0.15,3.2);
  var tr=[[cx-16,rb],[cx+16,rb],[cx+20,gy+2],[cx-20,gy+2]];clipIn(s,[hatch(tr,2,f*60)],tr,sol.slice());LY(s,sol,tr,0);
  [[150+f*90,gy+4,0.6],[150-f*110,gy+6,0.5],[150+f*130,gy-4,0.4]].forEach(function(q){rosette50(s,sol,R,[q[0],q[1]-20*q[2]],80*q[2],60*q[2],10,PI*1.05,PI*1.95,2.8);});
  var bg=[];var tf=[];for(var x=8;x<292;x+=RR(R,30,40))tf.push(tuft44(x,gy+RR(R,4,24),6,RR(R,6,10),R));A(bg,tf);gnd(bg,R,gy);peaks(bg,R,gy-6,RR(R,60,80),3,2.4);
  return fin(s,R,bg,sol,gy-7);});

S('Silversword on a cinder slope',['Silver Ball, Red Ash','Bloom Once, Then Go','Crater Rim Morning','Swords of Light','Above the Clouds'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,156,162);
  // a spherical rosette of narrow silver leaves with a tall flower stalk of many small heads; cinder slope and clouds below
  var c=[150-f*RR(R,10,20),gy-RR(R,20,24)],r=RR(R,40,44);var st=[[c[0]-10,c[1]-r+4],[c[0]-8,c[1]-r-60],[c[0],c[1]-r-112],[c[0]+8,c[1]-r-60],[c[0]+10,c[1]-r+4]];var S0=blob(st,8);
  var hd=[];for(var k=0;k<18;k++){var t=k/17,y=c[1]-r-6-t*100,w=10*(1-t*0.6)+4;hd.push([c[0]-w,y],[c[0]-w-6,y-4],[c[0]-w,y-3],[c[0]+w,y-1],[c[0]+w+6,y-5],[c[0]+w,y-4]);}LS(s,sol,hd);LS(s,sol,zz(c[0]-10,c[0]+10,c[1]-r-100,c[1]-r,4));LY(s,sol,S0,0);
  for(var i=0;i<26;i++){var a=PI*1.02+i*PI*0.96/25,e=[c[0]+Math.cos(a)*r*RR(R,0.9,1.1),c[1]+Math.sin(a)*r*RR(R,0.85,1)];LY(s,sol,lens(c,e,2.6),0);}
  for(var j=0;j<12;j++){var a2=0.1+j*(PI-0.2)/11,e2=[c[0]+Math.cos(a2)*r*0.9,c[1]+Math.sin(a2)*r*0.5];LY(s,sol,lens(c,e2,2.4),0);}
  // a second, small rosette; cinder slope with rocks and ripples; a cloud sea below and a crater rim
  rosette50(s,sol,R,[150+f*90,gy+8],26,22,16,PI*1.02,PI*1.98,2);
  [[150+f*40,gy+16,14,6],[150-f*90,gy+12,18,7],[150+f*130,gy+26,16,6]].forEach(function(q){rock44(s,sol,R,q[0],q[1],q[2],q[3],1.6,40);});
  var bg=[];var sl=[];for(var x=4;x<=296;x+=6)sl.push([x,gy-Math.abs(x-150)*0.05]);bg.push(sl);var cin=[];for(var y=gy+6,d=1;y<196;y+=5,d=-d){var w=[];for(var x2=4;x2<=296;x2+=8)w.push([x2,y+(x2/8%2?1.6:-1.6)]);if(d<0)w.reverse();A(cin,w);}bg.push(cin);
  var cl=[];for(var k2=0;k2<5;k2++){var cx=20+k2*64;cl.push(arc(cx,gy-40,30,12,PI,TAU));}bg.push([].concat.apply([],cl));bg.push(rows(4,296,gy-38,gy-6,4.5));bg.push(peaksMini(150+f*40,gy-60,110));
  return fin(s,R,bg,sol,gy-41);});

S('Giant lobelia on a mountain',['Column in the Mist','Kilimanjaro Moorland','Frost at Night, Sun by Day','Bracts Like Feathers','Alpine Giant'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,166,172);
  // a tall feathered column of bracts rising from a leaf rosette; tussocks; giant groundsels behind
  var cx=150-f*RR(R,20,30),rb=gy-RR(R,10,14),top=RR(R,12,18),w=RR(R,15,17);var col=blob([[cx-w*0.8,rb-30],[cx-w,rb-80],[cx-w*0.7,top+30],[cx,top],[cx+w*0.7,top+30],[cx+w,rb-80],[cx+w*0.8,rb-30]],7);
  var br=[];for(var y=top+12;y<rb-30;y+=5){var ww=w*(y<top+30?(y-top)/30:1)*0.95;br.push([cx-ww,y],[cx-ww*0.3,y+3],[cx,y-1],[cx+ww*0.3,y+3],[cx+ww,y]);}LS(s,sol,serp(br.map(function(p){return [p];})).length?br:br);clipIn(s,[hatch(col,2.2,f*70)],col.filter(function(p){return f>0?p[0]>=cx:p[0]<=cx;}).concat([[cx,top]]),sol.slice());LY(s,sol,col,0);
  rosette50(s,sol,R,[cx,rb-24],56,40,RI(R,18,22),PI*1.02,PI*1.98,5);rosette50(s,sol,R,[cx,rb-24],50,20,10,0.15,PI-0.15,4);
  var gx=150+f*RR(R,90,100);var gt=[[gx-6,gy],[gx-4,gy-80],[gx+4,gy-80],[gx+6,gy]];rosette50(s,sol,R,[gx,gy-84],34,24,14,PI*1.02,PI*1.98,4);clipIn(s,[zz(gx-6,gx+6,gy-80,gy,3)],gt,sol.slice());LY(s,sol,gt,0);
  for(var t=0;t<5;t++){var tx=RR(R,20,280);LY(s,sol,arc(tx,gy+RR(R,6,22),RR(R,14,20),RR(R,8,12),PI,TAU).concat([[tx+16,gy+12]]),0);}
  var bg=[];var tf=[];for(var x=8;x<292;x+=RR(R,14,20))tf.push(tuft44(x,gy+RR(R,10,26),6,RR(R,6,10),R));A(bg,tf);gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,40,54),4.8);
  return fin(s,R,bg,sol,gy-3);});

S('Traveller\'s palm',['Fan of Paddles','Water in the Leaf Bases','Compass Plant','Green Peacock','Madagascar Garden'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,168,174);
  // a flat fan of long-stalked paddle leaves in one plane on a ringed trunk
  var cx=150-f*RR(R,6,14),fb=[cx,RR(R,108,114)],n=RI(R,10,11);
  for(var i=0;i<n;i++){var a=PI+0.12+(i)*(PI-0.24)/(n-1),L=RR(R,64,74);var e=[fb[0]+Math.cos(a)*L,fb[1]+Math.sin(a)*L*1.05];var bl=[fb[0]+Math.cos(a)*(L+44),fb[1]+Math.sin(a)*(L+40)];
    var leaf=lens(e,bl,RR(R,9,11));var tears=[];for(var k=1;k<5;k++){var q=lerp(e,bl,k/5);tears.push([q[0],q[1]],[q[0]+Math.cos(a+PI/2)*9,q[1]+Math.sin(a+PI/2)*9],[q[0],q[1]]);}LS(s,sol,[e,bl]);if(i%3===0)clipIn(s,[hatch(leaf,2.4,a*57+60)],leaf,sol.slice());LY(s,sol,leaf,0);}
  for(var j=0;j<n;j++){var a2=PI+0.12+j*(PI-0.24)/(n-1);LY(s,sol,strip45(fb,[fb[0]+Math.cos(a2)*68,fb[1]+Math.sin(a2)*70],3.2,1.6),0);}
  var tr=[[cx-9,fb[1]],[cx+9,fb[1]],[cx+11,gy+4],[cx-11,gy+4]];var rg=[];for(var y=fb[1]+4;y<gy;y+=6)rg.push([cx-10,y],[cx+10,y+2]);clipIn(s,[rg],tr,sol.slice());LY(s,sol,tr,0);
  for(var b=0;b<4;b++)bush(s,sol,R,RR(R,20,280),gy+6,RR(R,18,28),RR(R,14,22),2.4);
  var bg=[];return outdoor(s,R,bg,sol,gy+4,RR(R,16,26));});

S('Talipot palm in flower',['Once, Then Never Again','Crown of a Million Flowers','Fan Leaves Like Umbrellas','The Long Wait Ends','Tower of Bloom'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,172,178);
  // a tall straight trunk topped by a huge fountain of feathery flower branches, old fan leaves hanging below it
  var cx=150+f*RR(R,-6,6),T=[cx,RR(R,100,106)],nb=RI(R,11,13);
  for(var i=0;i<nb;i++){var a=-PI*0.92+i*PI*0.84/(nb-1),L=RR(R,70,86)*(0.75+0.25*Math.sin(PI*i/(nb-1)));var tip=[T[0]+Math.cos(a)*L*1.2,T[1]+Math.sin(a)*L];var c=[T[0]+Math.cos(a)*L*0.5,T[1]+Math.sin(a)*L*0.8-14];LS(s,sol,fern(T,c,tip,RR(R,24,30)));}
  for(var j=0;j<5;j++){var d=(j-2)*0.38,fc=[T[0]+Math.sin(d)*26,T[1]+10+Math.abs(d)*8],a0=PI/2+d-0.9,a1=PI/2+d+0.9,r=RR(R,26,30);var fan=[fc].concat(arc(fc[0],fc[1],r,r*0.9,a0,a1));var rb=[];for(var k=0;k<=8;k++){var b=a0+(a1-a0)*k/8;rb.push(fc,[fc[0]+Math.cos(b)*r,fc[1]+Math.sin(b)*r*0.9]);}rb.push(fc);
    clipIn(s,[rb],fan,sol.slice());if(j%2)clipIn(s,[hatch(fan,2.4,60)],fan,sol.slice());LY(s,sol,fan,0);}
  var tr=[[cx-8,T[1]+8],[cx+8,T[1]+8],[cx+11,gy+4],[cx-11,gy+4]];var rg=[];for(var y3=T[1]+12;y3<gy;y3+=7)rg.push([cx-10,y3],[cx+10,y3+2]);clipIn(s,[rg],tr,sol.slice());LY(s,sol,tr,0);
  [[150-f*112,gy+4],[150+f*112,gy+4]].forEach(function(q){var t=[q[0],q[1]-56];fronds50(s,sol,R,t,7,38,f);LY(s,sol,strip45([q[0],q[1]],t,3,2),1.2,90);});
  var bg=[];return outdoor(s,R,bg,sol,gy+4,RR(R,20,30));});

S('Bunya pine with cones',['Dome on a Pillar','Cones Heavy as Stones','Feast in the Bunya Mountains','Watch Below the Branches','Ancient Conifer'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,166,172);
  // a tall symmetric dome crown of tufted branches on a straight trunk; huge cones in the crown and fallen on the ground
  var cx=150-f*RR(R,10,20),top=RR(R,8,14),cb=gy-RR(R,60,70),w=RR(R,74,80);
  var cones=[[cx-f*20,top+60],[cx+f*30,top+82]];cones.forEach(function(c){var C=EP(c[0],c[1],10,13);var sc=[];for(var k=0;k<5;k++)sc.push(arc(c[0],c[1]-10+k*5,10,3,0,PI));clipIn(s,[serp(sc)],C,sol.slice());LY(s,sol,C,0);});
  for(var t=0;t<5;t++){var y=top+12+t*(cb-top-20)/4,ww=w*Math.sin(PI*Math.min(1,(t+1)/6*0.95));[-1,1].forEach(function(sd){var tip=[cx+sd*ww,y+10];var tuft=scallop(tip[0]-sd*ww*0.3,y+4,ww*0.4,8,8,0.15);tuft.pop();LY(s,sol,tuft,0);LS(s,sol,[[cx,y+12],tip]);});}
  var dome=blob([[cx,top],[cx+w*0.6,top+30],[cx+w,top+80],[cx+w*0.8,cb],[cx-w*0.8,cb],[cx-w,top+80],[cx-w*0.6,top+30]],6);clipIn(s,[hatch(dome,3.2,f*20)],dome,sol.slice());LY(s,sol,dome,0);
  var tr=[[cx-7,cb-6],[cx+7,cb-6],[cx+10,gy+4],[cx-10,gy+4]];clipIn(s,[zz(cx-7,cx+7,cb,gy,3)],tr,sol.slice());LY(s,sol,tr,0);
  [[150+f*60,gy+14],[150+f*86,gy+20],[150-f*80,gy+16]].forEach(function(c){var C=EP(c[0],c[1]-10,12,10);var sc=[];for(var k=0;k<5;k++)sc.push(arc(c[0],c[1]-18+k*4,12,3,0,PI));clipIn(s,[serp(sc)],C,sol.slice());LY(s,sol,C,0);});
  var bg=[];return outdoor(s,R,bg,sol,gy+4,RR(R,18,26));});

// ---- batch 50 master: a natural scene with no buildings (type 4): a billabong under river red gums ----
MASTER={name:'Billabong under river gums',titles:['Still Water, Red Gums','Egret in the Shallows','Lilies at Dusk','Where the River Rested','Bark Peeling, Water Holding','Kookaburra Watching'],build:function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,112,118);
  // ---- front: lily pads and flowers, a reed clump, an egret wading ----
  var pads=[[150+f*20,176,22],[150+f*64,186,18],[150-f*30,190,20],[150+f*110,166,16],[150-f*80,164,14],[150+f*84,144,11]];
  pads.forEach(function(q,i){var cx=q[0],cy=q[1],r=q[2];var pad=[[cx,cy]].concat(arc(cx,cy,r,r*0.32,0.35,TAU-0.15));if(i%3===0){var fl=[];for(var k=0;k<5;k++){var a=-PI/2+(k-2)*0.45;fl.push([cx+2,cy-3],[cx+2+Math.cos(a)*9,cy-3+Math.sin(a)*10],[cx+2+Math.cos(a+0.2)*4,cy-3+Math.sin(a+0.2)*5]);}LS(s,sol,fl.concat([[cx+2,cy-3]]));}
    var vn=[];for(var k2=0;k2<5;k2++){var b=0.6+k2*1.1;vn.push([cx,cy],[cx+Math.cos(b)*r*0.9,cy+Math.sin(b)*r*0.29]);}clipIn(s,[vn],pad,sol.slice());LY(s,sol,pad,0);});
  var ex=150-f*RR(R,40,52),eb=RR(R,156,160);LS(s,sol,[[ex-f*2,eb-30],[ex-f*4,eb]]);LS(s,sol,[[ex+f*4,eb-30],[ex+f*8,eb-16],[ex+f*2,eb]]);
  var nk=tube(curve([[ex+f*14,eb-44],[ex+f*22,eb-56],[ex+f*14,eb-68],[ex+f*20,eb-80]],6),function(u){return 2.6-u*0.8;}).P;var hd=[ex+f*22,eb-82];LY(s,sol,[[hd[0]+f*4,hd[1]-2],[hd[0]+f*28,hd[1]+2],[hd[0]+f*4,hd[1]+3]],0);LY(s,sol,EP(hd[0],hd[1],5,4),0);LY(s,sol,nk,0);
  var eg=rot(EP(ex,eb-38,20,9),ex,eb-38,f*0.25);var wgl=rot(lens([ex+f*10,eb-40],[ex-f*24,eb-34],5),ex,eb-38,0);LY(s,sol,wgl,0);LY(s,sol,eg,0);
  LS(s,sol,zz(ex-12,ex+12,eb,eb+2,4));LS(s,sol,wave(ex-22,ex+22,eb+3,1,8,0));
  var rc=[150+f*RR(R,120,130),196];for(var r=0;r<9;r++){var a=-PI/2+(r-4)*0.12,h=RR(R,60,96);LS(s,sol,quad([rc[0]+(r-4)*3,rc[1]],[rc[0]+(r-4)*4,rc[1]-h*0.6],[rc[0]+Math.cos(a)*h*0.5+(r-4)*6,rc[1]-h],8));if(r%3===1){var t=[rc[0]+(r-4)*4+Math.cos(a)*h*0.4,rc[1]-h*0.82];LY(s,sol,lens([t[0],t[1]+6],[t[0]+1,t[1]-10],3),1,90);}}
  // ---- the big river red gum: trunk from the near bank leaning out, a limb across the top with leaf clusters, a kookaburra ----
  var tb=150-f*RR(R,108,118),bank=wy+RR(R,26,32);var tp=[[tb-f*18,bank+20],[tb-f*6,wy-10],[tb+f*20,wy-60],[tb+f*58,wy-92]];var trunk=tube(curve(tp,6),function(u){return 22-u*9;});
  var limb2=tube(curve([[tb+f*50,wy-86],[150+f*20,24],[150+f*90,20],[150+f*124,30]],6),function(u){return 9-u*5;});
  var lb=limb2.P;var kb=[150+f*30,26];var kk=bird47(s,sol,R,kb[0],kb[1]-3,13,-f,{lean:0.1,tail:0.8,beak:0.8,wg:1.6,capG:1.2});
  var cl=[[150-f*30,46,34,16],[150+f*50,40,40,16],[150+f*112,48,30,14],[150-f*80,24,30,14]];
  cl.forEach(function(q){var P=scallop(q[0],q[1],q[2],q[3],RI(R,10,13),0.12);P.pop();var Pl=P.filter(function(p){return p[1]>q[1]-q[3]*0.2;});clipIn(s,hatchEO([Pl],2.2,f*40),Pl,sol.slice());LY(s,sol,P,0);});
  var bkl=[];for(var j=0;j<6;j++){var row=limb2.L.map(function(p,i){var o=limb2.R[limb2.R.length-1-i];return lerp(p,o,(j+0.5)/6);});bkl.push(row);}clipIn(s,[serp(bkl).filter(function(p,i){return i%2===0;})],lb,sol.slice());LY(s,sol,lb,0);
  var scar=blob([[tb+f*4,wy-30],[tb+f*14,wy-44],[tb+f*16,wy-24],[tb+f*8,wy-10]],5);clipIn(s,[hatch(scar,1.4,90)],scar,sol.slice());LY(s,sol,scar,0);
  var bk=[];for(var b=0;b<5;b++){var row2=trunk.L.map(function(p,i){var o=trunk.R[trunk.R.length-1-i];return lerp(p,o,(b+0.5)/5);});bk.push(row2.map(function(p,i){return [p[0]+Math.sin(i*0.7+b)*1.2,p[1]];}));}clipIn(s,[serp(bk)],trunk.P,sol.slice());
  shX(s,sol,trunk.P,f>0?tb+f*2:tb-60,f>0?tb+60:tb-2,2,f*70);LY(s,sol,trunk.P,0);
  var rt=[[tb-f*30,bank+22],[tb-f*60,bank+30],[tb+f*18,bank+26],[tb+f*40,bank+34]];rt.forEach(function(p,i){LY(s,sol,strip45([tb-f*6,bank+16],p,4,2),1.6,f*20);});
  // ---- near bank: a sloping earth bank under the tree with grass tufts ----
  var nb=[[4,bank-10],[tb+f*40,bank+6],[tb+f*70,bank+30],[4,bank+40]];if(f<0)nb=[[296,bank-10],[tb-40,bank+6],[tb-70,bank+30],[296,bank+40]];LS(s,sol,tuft44(f>0?30:270,bank-2,20,10,R));clipIn(s,hatchEO([nb],2.6,f*-30),nb,sol.slice());LY(s,sol,nb,0);
  // ---- reflection of the trunk and limb in the water: broken wavy strokes ----
  var rf=[];for(var y=wy+6;y<192;y+=7){var t=(y-wy)/90,x0=tb+f*(10+t*40)-14,x1=x0+24+t*8;rf.push(wave(x0,x1,y,1,6,y));}LS(s,sol,serp(rf));
  // ---- far bank: reeds, a smaller gum, grass, low hills ----
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5.8,6.4),0.9));
  var fx=150+f*RR(R,70,90);var ft=[[fx-3,wy],[fx-2,wy-28],[fx+2,wy-28],[fx+3,wy]];bg.push(poly(ft));var fc=scallop(fx,wy-34,18,9,9,0.12);bg.push(fc);H(bg,fc.slice(0,-1),2.4,30);
  var rd=[];for(var x=8;x<292;x+=RR(R,4,7))rd.push([x,wy],[x+1,wy-RR(R,6,14)],[x+2,wy]);bg.push(rd);
  hills(bg,R,wy-4,RR(R,16,24),4.6);
  return fin(s,R,bg,sol,wy-5);}};


NOTES50="Batch 50 (Dec 30). Review of Dec 28-29 plays: the Star fort Super Sketch held its 20 minutes with crisp bastions; the Woodland floor close-up read well (toadstools, snail, beetle) but finished early at ~620s. Strongest regulars: machiya, xebec, caravel, railway crane, lavoir, tongkonan, churchkhela, kouign-amann, dacha, molcajete. Weak: sunbittern wings two blobs, tardigrade odd, glass frog and jack-in-the-pulpit muddled, boojum thin, light pillars a striped curtain, cliff dwellings drawn with water-wave rock. Long connector lines in bandura, nacreous clouds and banner cloud. Lessons kept: one line, extras touching; LY front to back; clipIn/shX/lattice BEFORE the LY of the same shape (after it, the shape is a hole and the shading vanishes); tube() reverses .R in place; enclosed sky pockets stay blank, so leave a gap for skyFill; hatchEO serpentines beat hatch for planner time; no side-on walking quadrupeds; search history.json by keyword, it is very full. Daily Super Sketch: Billabong under river gums (type 4, natural scene, no buildings: leaning red gum, egret, lilies, reeds); previous two were Woodland floor (type 2) and Star fort from above (type 3).";

return {number:50,startedOn:"2026-12-30",notes:(typeof NOTES50!=="undefined"?NOTES50:""),master:MASTER,subjects:SUBJ};
})();
