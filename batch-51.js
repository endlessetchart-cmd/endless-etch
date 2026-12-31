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

// ---- batch 51 ----
SUBJ.length=0;MASTER=null;
// ---- batch 51 helpers ----
function f51(R){return R()<0.5?-1:1;}
function wid51(prof,h){for(var i=1;i<prof.length;i++){if(prof[i][0]>=h){var a=prof[i-1],b=prof[i],t=(h-a[0])/Math.max(0.001,b[0]-a[0]);return a[1]+(b[1]-a[1])*t;}}return prof[prof.length-1][1];}
// turned vessel from a profile [[height, half-width],...]: rings, side shading, outline
function pot51(s,sol,cx,b,prof,g,f,rings,k){k=k||0.22;var P=vaseP(cx,b,prof);(rings||[]).forEach(function(h){var w=wid51(prof,h);LS(s,sol,arc(cx,b-h,w,w*k,0.05,PI-0.05));});
  if(g){var mw=0;prof.forEach(function(q){mw=Math.max(mw,q[1]);});shX(s,sol,P,cx+f*mw*0.35,cx+f*(mw+1),g,90);}LY(s,sol,P,0);return P;}
// leaning/standing box with a shaded side face
function blk51(s,sol,x0,y0,x1,y1,d,f,g){var side=f>0?[[x1,y0],[x1+d,y0-d*0.6],[x1+d,y1-d*0.6],[x1,y1]]:[[x0,y0],[x0-d,y0-d*0.6],[x0-d,y1-d*0.6],[x0,y1]];
  var top=f>0?[[x0,y0],[x0+d,y0-d*0.6],[x1+d,y0-d*0.6],[x1,y0]]:[[x1,y0],[x1-d,y0-d*0.6],[x0-d,y0-d*0.6],[x0,y0]];var fr=RP(x0,y0,x1,y1);LY(s,sol,fr,0);LY(s,sol,side,g||1.8,90);LY(s,sol,top,0);return fr;}
// zigzag of short vertical teeth inside a band (weave, stitching)
function stitch51(x0,x1,y0,y1,step){return zz(x0,x1,y0,y1,step);}

S('Dallah coffee pot with cups',['Cardamom Hour','Beak Toward the Guest','Three Small Cups','Pour from Height','Brass and Dates'],function(R){
  var s=[],sol=[],f=f51(R),ty=RR(R,146,152),cx=150-f*RR(R,24,36),b=ty+RR(R,6,9);
  var H0=RR(R,84,92),prof=[[0,20],[5,28],[18,33],[32,30],[44,18],[56,11],[66,11],[76,15],[H0,24]];
  // finial and lid
  var lt=b-H0;LY(s,sol,EP(cx,lt-36,3.2,3.2),0);LS(s,sol,[[cx,lt-33],[cx,lt-28]]);
  var lid=vaseP(cx,lt,[[0,24],[3,21],[12,12],[20,6],[28,2]]);LS(s,sol,arc(cx,lt-12,12,2.6,0.1,PI-0.1));shX(s,sol,lid,cx+f*8,cx+f*25,1.6,90);LY(s,sol,lid,0);
  // beak spout rising from the waist
  var sp=[[cx+f*26,b-26],[cx+f*44,b-40],[cx+f*56,b-68],[cx+f*70,b-H0-8]];var t=tube(curve(sp,6),function(u){return 5.5-3.5*u;});
  LS(s,sol,[[cx+f*66,b-H0-6],[cx+f*80,b-H0-16],[cx+f*74,b-H0-4]]);LY(s,sol,t.P,1.5,f*30);
  pot51(s,sol,cx,b,prof,1.8,f,[10,24,42,60,72],0.24);
  // engraved bands on the belly
  // handle behind the body
  limb(s,sol,[[cx-f*16,b-70],[cx-f*42,b-74],[cx-f*48,b-50],[cx-f*30,b-22]],3,2.4,1.2,0);
  // tray with small handleless cups and a dish of dates
  var trx=cx+f*RR(R,70,82),n=RI(R,3,4);for(var i=0;i<n;i++){var x=trx-f*24+f*i*16+RR(R,-1,1),yb=ty+4-(i%2)*3;LS(s,sol,EP(x,yb-12,7.5,2));pot51(s,sol,x,yb,[[0,5],[4,7],[12,8.5]],1.2,f,[6],0.25);}
  var dx=trx+f*RR(R,40,50),dy=ty+6;for(var j=0;j<RI(R,5,7);j++){var px=dx-12+j*4.5,py=dy-10-(j%2)*3;LY(s,sol,rot(EP(px,py,3.2,1.8),px,py,0.5),1,0);}
  LY(s,sol,arc(dx,dy-8,18,8,0,PI).concat([[dx-18,dy-8]]),1.4,0);
  disc50(s,sol,trx,ty+4,46,6,3,1.4);
  wallT(s,R,ty,sol);return s;});

S('Tetsubin on a hibachi',['Hail Pattern Iron','Water Just Singing','Charcoal Under Ash','Winter Room Kettle','Iron Holds the Heat'],function(R){
  var s=[],sol=[],f=f51(R),fy=RR(R,158,164),cx=150+f*RR(R,-18,0),hb=fy+RR(R,14,20),ht=hb-RR(R,50,56),hw=RR(R,62,70);
  // kettle: bail handle, knobbed lid, hail-dot body, spout
  var kb=ht-2,kr=RR(R,34,38),kh=RR(R,40,46),ky=kb-kh*0.5;
  LY(s,sol,tube(arc(cx,kb-kh+2,kr*0.8,kr*0.9,PI+0.15,TAU-0.15),function(){return 2;}).P,0);
  LY(s,sol,EP(cx,kb-kh-1,4,3),0);LY(s,sol,EP(cx,kb-kh+2,14,3.5),1.4,0);
  var sp=strip45([cx+f*kr*0.8,ky+2],[cx+f*(kr+16),ky-10],5,2.6);LY(s,sol,sp,1.2,f*40);
  var body=blob([[cx-kr*0.55,kb-kh+3],[cx+kr*0.55,kb-kh+3],[cx+kr,ky],[cx+kr*0.85,kb-4],[cx,kb],[cx-kr*0.85,kb-4],[cx-kr,ky]],5);
  for(var r=0;r<4;r++){var yy=kb-kh+10+r*8.5;for(var c=0;c<9;c++){var x=cx-kr*0.75+c*kr*1.5/8+(r%2)*kr*0.08;if(pip([x,yy],body))LS(s,sol,EP(x,yy,1.6,1.4));}}
  shX(s,sol,body,cx+f*kr*0.45,cx+f*(kr+1),1.5,90);LY(s,sol,body,0);
  // trivet, ash mound, glowing coals
  LY(s,sol,tube(arc(cx,ht+2,kr*0.9,5,0,PI),function(){return 1.6;}).P,0);
  var coals=[];for(var i=0;i<RI(R,5,7);i++){var x2=cx-hw*0.6+i*hw*1.2/6+RR(R,-3,3);LY(s,sol,EP(x2,ht+6,RR(R,4,6),2.6),1.1,40);}
  LY(s,sol,arc(cx,ht+8,hw*0.85,6,PI,TAU).concat([[cx+hw*0.85,ht+8]]),0);
  // hibachi: round-shouldered wooden box with grain and metal rim
  var hP=[[cx-hw,ht],[cx+hw,ht],[cx+hw+4,ht+6],[cx+hw+2,hb],[cx-hw-2,hb],[cx-hw-4,ht+6]];LY(s,sol,EP(cx,ht,hw-6,5),0);
  clipIn(s,[waterS(R,cx-hw-6,cx+hw+6,ht+10,hb-2,RR(R,4.2,5),1.4)],hP,sol.slice());shX(s,sol,hP,cx+f*hw*0.6,cx+f*(hw+6),1.8,90);LY(s,sol,hP,0);
  // tea bowl and a tatami floor
  var bx=cx-f*RR(R,108,118),bb=fy+RR(R,22,28);LS(s,sol,EP(bx,bb-14,14,3.4));pot51(s,sol,bx,bb,[[0,8],[4,12],[14,14]],1.3,f,[8],0.24);LY(s,sol,EP(bx,bb+1,24,4),0);
  var fl=[];fl.push([[4,fy],[296,fy]]);for(var y=fy+12;y<196;y+=RR(R,12,16)){fl.push([[4,y],[296,y]]);}A(fl,planks(4,fy,296,196,RR(R,48,60),true));behind(s,fl,sol);
  var w=[];A(w,planks(4,4,296,fy,RR(R,9,11),true));var sh=[];for(var y2=14;y2<fy-6;y2+=RR(R,22,28))sh.push([[4,y2],[296,y2]]);A(w,sh);behind(s,w,sol);return s;});

S('Yixing teapot on a tea tray',['Purple Clay, Small Pot','Pour Over the Lid','First Steep Thrown Away','Gongfu at the Window','Tea Pet Watching'],function(R){
  var s=[],sol=[],f=f51(R),ty=RR(R,138,144),cx=150-f*RR(R,6,20),b=ty+RR(R,10,14);
  var rx=RR(R,38,44),h=RR(R,34,40);
  // knob, lid, spout, handle, squat body
  LY(s,sol,EP(cx,b-h-12,5,3.5),1.2,0);LY(s,sol,arc(cx,b-h-4,16,7,PI,TAU).concat([[cx+16,b-h-4]]),1.4,0);LY(s,sol,EP(cx,b-h-3,20,3.6),0);
  limb(s,sol,[[cx+f*rx*0.9,b-h*0.45],[cx+f*(rx+12),b-h*0.6],[cx+f*(rx+22),b-h-4]],6,3,1.3,f*30);
  var body=blob([[cx-rx*0.6,b-h],[cx+rx*0.6,b-h],[cx+rx,b-h*0.55],[cx+rx*0.9,b-4],[cx,b],[cx-rx*0.9,b-4],[cx-rx,b-h*0.55]],5);
  LS(s,sol,arc(cx,b-h*0.6,rx*0.98,4,0.05,PI-0.05));shX(s,sol,body,cx+f*rx*0.35,cx+f*(rx+1),1.5,90);LY(s,sol,body,0);
  limb(s,sol,[[cx-f*rx*0.85,b-h*0.85],[cx-f*(rx+20),b-h*0.8],[cx-f*(rx+20),b-h*0.25],[cx-f*rx*0.85,b-h*0.3]],3.4,3,0,0);
  // tiny cups, a tea pet toad, the slatted tray
  for(var i=0;i<RI(R,2,3);i++){var x=cx+f*(rx+40+i*24),yb=ty+8;LS(s,sol,EP(x,yb-11,7,1.8));pot51(s,sol,x,yb,[[0,4],[4,6.5],[11,7.5]],1.1,f,[5],0.25);}
  var tx=cx-f*(rx+46),tb=ty+8;LY(s,sol,EP(tx+f*7,tb-12,2,2),0);LY(s,sol,arc(tx,tb,14,12,PI,TAU).concat([[tx+14,tb]]),1.4,f*40);
  var tr=[[cx-112,ty],[cx+112,ty],[cx+118,ty+16],[cx-118,ty+16]];clipIn(s,[zz(cx-116,cx+116,ty+2,ty+11,5)],tr,sol.slice());LY(s,sol,tr,0);LY(s,sol,RP(cx-118,ty+16,cx+118,ty+24),1.6,90);
  // steam from the spout, attached
  LS(s,sol,curve([[cx+f*(rx+22),b-h-6],[cx+f*(rx+18),b-h-18],[cx+f*(rx+26),b-h-30],[cx+f*(rx+20),b-h-44]],6));
  wallT(s,R,ty+16,sol);return s;});

S('Firkins on a cellar gantry',['Racked and Resting','Cool Under the Arch','Spile and Shive','Cask Ale, Settling','Cellarman\'s Row'],function(R){
  var s=[],sol=[],f=f51(R),fy=RR(R,166,172),gy=fy-RR(R,18,22),n=3,y0=gy-RR(R,34,38);
  // three casks on their sides on a wooden gantry, ends facing the viewer
  for(var i=0;i<n;i++){var cx=60+i*90+RR(R,-4,4),cy=gy-RR(R,30,34),rx=RR(R,30,33),ry=rx*1.02;
    var end=EP(cx,cy,rx,ry);LS(s,sol,EP(cx,cy,rx*0.8,ry*0.8));LS(s,sol,EP(cx,cy,rx*0.1,ry*0.1));LS(s,sol,[[cx-rx*0.8,cy],[cx+rx*0.8,cy]]);
    for(var k=-2;k<=2;k++)if(k)LS(s,sol,[[cx+k*rx*0.3,cy-Math.sqrt(1-Math.pow(k*0.3/0.8,2))*ry*0.8],[cx+k*rx*0.3,cy+Math.sqrt(1-Math.pow(k*0.3/0.8,2))*ry*0.8]]);
    if(R()<0.7){LY(s,sol,RP(cx-3,cy+ry*0.5,cx+3,cy+ry*0.5+10),0);LY(s,sol,EP(cx,cy+ry*0.5+12,4,2),0);}
    LS(s,sol,EP(cx,cy,rx*0.9,ry*0.9));clipIn(s,[hatch(end,2.6,f*30)],end,sol.slice());LY(s,sol,end,0);}
  // gantry beam and posts, sawdust floor
  var beam=RP(10,gy,290,gy+8);LY(s,sol,beam,1.6,0);for(var p=0;p<4;p++){var x=18+p*88;LY(s,sol,RP(x,gy+8,x+8,fy+2),1.6,90);}
  // spare spiles in a jug and a mallet on the floor
  var jx=150+f*RR(R,40,60);pot51(s,sol,jx,fy+20,[[0,8],[6,11],[14,10],[18,6]],1.4,f,[6]);
  LY(s,sol,strip45([jx-f*40,fy+20],[jx-f*72,fy+14],2,2),0);LY(s,sol,RP(jx-f*40-6,fy+12,jx-f*40+6,fy+24),1.4,90);
  // brick barrel vault behind
  var bg=[];floorS(bg,R,fy,RI(R,12,16));behind(s,bg,sol);
  var v=[];var vt=[[4,4],[296,4],[296,fy],[4,fy]];A(v,[brickS(4,4,296,fy,RR(R,20,24),RR(R,9,11))]);v.push(arc(150,fy,150,fy-10,PI,TAU));behind(s,v,sol);return s;});

S('Steelyard weighing a sack',['Pound by Pound','Hook and Counterpoise','Market Scale','Balanced on the Notch','Grain Weighed at Noon'],function(R){
  var s=[],sol=[],f=f51(R),fy=RR(R,172,178),px=150-f*RR(R,30,44),py=RR(R,40,48);
  // beam pivoting from a hook under a rafter; long arm with notches and a sliding weight
  var a=f*RR(R,-0.04,0.04),L=RR(R,140,160),ca=Math.cos(a),sa=Math.sin(a),e=[px+f*L*ca,py+L*sa*f],s0=[px-f*26*ca,py-26*sa*f];
  var beam=strip45(s0,e,3,2);var notch=[];for(var t=0.2;t<0.95;t+=0.06){var q=lerp([px,py],e,t);notch.push([q[0],q[1]-3],[q[0],q[1]+3]);}
  var wt=lerp([px,py],e,RR(R,0.55,0.8));LY(s,sol,EP(wt[0],wt[1]+22,8,10),1.4,40);LS(s,sol,[[wt[0],wt[1]],[wt[0],wt[1]+12]]);LY(s,sol,EP(wt[0],wt[1],4,5),0);
  LS(s,sol,[[s0[0],py],[s0[0],py]]);LS(s,sol,notch.length?[notch[0]].concat(notch):[]);LY(s,sol,beam,0);
  LY(s,sol,EP(px,py-8,4,6),0);LS(s,sol,[[px,py-14],[px,14]]);
  // sack hanging from the short arm's hook
  var hx=s0[0],hy=s0[1];LS(s,sol,[[hx,hy],[hx,hy+16]]);LS(s,sol,arc(hx+f*3,hy+19,3.5,3.5,PI,TAU*1.2));
  var sk=blob([[hx-6,hy+24],[hx+6,hy+24],[hx+24,hy+50],[hx+28,hy+92],[hx,hy+102],[hx-28,hy+92],[hx-24,hy+50]],5);
  LS(s,sol,[[hx-8,hy+30],[hx+8,hy+30]]);LS(s,sol,[[hx-10,hy+34],[hx+10,hy+34]]);
  clipIn(s,[hatch(sk,2.4,f*55),zz(hx-26,hx+26,hy+70,hy+76,3)],sk,sol.slice());LY(s,sol,sk,0);
  // rafter, more sacks on the floor, a scoop
  LY(s,sol,RP(4,6,296,14),1.6,0);
  for(var i=0;i<2;i++){var x=px+f*(70+i*44),b=fy+12;var P=blob([[x-16,b],[x-20,b-30],[x-8,b-44],[x+8,b-44],[x+20,b-30],[x+16,b]],5);LY(s,sol,P,2.4,f*50);}
  room46(s,sol,R,fy);return s;});

S('Daruma dolls on a shelf',['One Eye Painted','Seven Falls, Eight Rises','Wish Pending','New Year Row','Red and Round'],function(R){
  var s=[],sol=[],f=f51(R),sy=RR(R,128,134);
  // a row of round dolls, sizes varied; faces framed by a brow and beard pattern, one eye filled
  var n=RI(R,3,4),xs=[];var tot=0,sz=[];for(var i=0;i<n;i++){sz.push(RR(R,22,36));tot+=sz[i]*2+8;}var x=150-tot/2;
  for(var j=0;j<n;j++){var r=sz[j],cx=x+r,cy=sy-r*0.95;x+=r*2+8;
    var face=EP(cx,cy-r*0.12,r*0.55,r*0.5);var e1=[cx-r*0.22,cy-r*0.2],e2=[cx+r*0.22,cy-r*0.2];
    LS(s,sol,EP(e1[0],e1[1],r*0.1,r*0.1));LS(s,sol,EP(e2[0],e2[1],r*0.1,r*0.1));if(R()<0.6)LY(s,sol,EP(j%2?e1[0]:e2[0],e1[1],r*0.05,r*0.05),0.6,0);
    LS(s,sol,quad([cx-r*0.38,cy-r*0.38],[cx-r*0.2,cy-r*0.5],[cx-r*0.05,cy-r*0.36]));LS(s,sol,quad([cx+r*0.38,cy-r*0.38],[cx+r*0.2,cy-r*0.5],[cx+r*0.05,cy-r*0.36]));
    var bd=[];for(var k=0;k<6;k++){var a=0.35+k*0.48;bd.push([cx+Math.cos(a)*r*0.28,cy+Math.sin(a)*r*0.2+r*0.08],[cx+Math.cos(a)*r*0.46,cy+Math.sin(a)*r*0.38+r*0.04]);}LS(s,sol,bd);
    LY(s,sol,face,0);var body=blob([[cx,cy-r],[cx+r*0.9,cy-r*0.4],[cx+r,cy+r*0.35],[cx+r*0.6,cy+r*0.95],[cx-r*0.6,cy+r*0.95],[cx-r,cy+r*0.35],[cx-r*0.9,cy-r*0.4]],5);
    var gold=[];for(var k2=0;k2<3;k2++)gold.push(arc(cx,cy+r*0.62,r*0.5,r*0.14,0.2+k2,0.6+k2));A(s,gold.filter(function(g){return g.every(function(p){return pip(p,body);});}));
    clipIn(s,[hatch(body,r>28?1.6:1.4,f*20)],body,sol.slice());LY(s,sol,body,0);}
  // shelf with brackets, a calligraphy strip and a pine sprig in a vase
  var sh=RP(30,sy,270,sy+7);LY(s,sol,sh,1.4,0);LY(s,sol,[[50,sy+7],[64,sy+7],[50,sy+24]],1.4,0);LY(s,sol,[[250,sy+7],[236,sy+7],[250,sy+24]],1.4,0);
  var vx=150+f*124,vb=sy;pot51(s,sol,vx,vb,[[0,6],[10,9],[22,4],[30,5]],1.2,f,[12]);for(var t=0;t<3;t++){var tip=[vx+RR(R,-14,14),vb-RR(R,52,64)];LS(s,sol,[[vx,vb-30],tip]);LS(s,sol,tuft44(tip[0],tip[1]+4,6,6,R));}
  var bgd=[];A(bgd,planks(4,4,296,196,RR(R,9,12),true));bgd.push([[4,170],[296,170]]);behind(s,bgd,sol);return s;});

S('Kokeshi dolls in a row',['Lathe-Turned Sisters','Painted Chrysanthemum','Tallest to Smallest','Winter Craft','Five in a Line'],function(R){
  var s=[],sol=[],f=f51(R),ty=RR(R,150,156),n=RI(R,4,5),hs=[];for(var i=0;i<n;i++)hs.push(RR(R,80,112)*(1-i*0.1));
  var x0=150-(n-1)*28;
  for(var j=0;j<n;j++){var cx=x0+j*56+RR(R,-3,3),h=hs[f>0?j:n-1-j],b=ty+6,hr=h*0.2,bw=h*0.2;
    var hc=[cx,b-h+hr];// head: hair cap, bangs, face
    LS(s,sol,EP(cx-hr*0.35,hc[1]+hr*0.15,hr*0.12,hr*0.05));LS(s,sol,EP(cx+hr*0.35,hc[1]+hr*0.15,hr*0.12,hr*0.05));LS(s,sol,EP(cx,hc[1]+hr*0.5,hr*0.08,hr*0.05));
    var hair=arc(hc[0],hc[1],hr,hr,PI*1.02,TAU-0.02).concat(quad([hc[0]+hr,hc[1]],[hc[0],hc[1]-hr*0.2],[hc[0]-hr,hc[1]],8));LY(s,sol,hair,1,0);
    LY(s,sol,EP(hc[0],hc[1],hr,hr),0);
    var body=vaseP(cx,b,[[0,bw*1.05],[h*0.2,bw*0.95],[h*0.45,bw*0.85],[h-hr*2,bw*0.75]]);
    // painted flowers and bands on the body
    var fy0=b-h*0.4;for(var k=0;k<2;k++){var px=cx+(k?bw*0.35:-bw*0.35),py=fy0+k*h*0.12;LS(s,sol,scallop(px,py,bw*0.28,bw*0.28,6,0.25));}
    LS(s,sol,[[cx-bw*0.95,b-h*0.18],[cx+bw*0.95,b-h*0.18]]);LS(s,sol,[[cx-bw*0.85,b-h*0.55],[cx+bw*0.85,b-h*0.55]]);clipIn(s,[hatch(RP(cx-bw*2,b-h*0.72,cx+bw*2,b-h*0.55),1.5,45)],body,sol.slice());clipIn(s,[zz(cx-bw,cx+bw,b-h*0.18,b-4,2.4)],body,sol.slice());
    shX(s,sol,body,cx+f*bw*0.5,cx+f*bw*1.1,1.4,90);LY(s,sol,body,0);}
  // shelf cloth, a turned wooden spinning top, wall
  LY(s,sol,[[30,ty+6],[270,ty+6],[262,ty+14],[38,ty+14]],0);var tx=150-f*130;LY(s,sol,[[tx-10,ty+2],[tx+10,ty+2],[tx,ty+10]],1.2,0);LY(s,sol,RP(tx-1.5,ty-8,tx+1.5,ty+2),0);
  wallT(s,R,ty+6,sol);return s;});

S('Koinobori on a pole',['Carp Against the Current','Wind Fills the Fish','Children\'s Day','Three Carp Climbing','Streamers over the Roof'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,168,174),px=150-f*RR(R,96,110);
  // pole with a spinning wheel and arrow vane at the top
  var top=RR(R,16,22);LY(s,sol,circle(px,top+6,6),0);for(var k=0;k<6;k++){var a=k*PI/3;LS(s,sol,[[px,top+6],[px+Math.cos(a)*6,top+6+Math.sin(a)*6]]);}
  LS(s,sol,[[px-f*4,top+14],[px+f*18,top+14],[px+f*14,top+10]]);
  // three carp streamers, biggest on top, rippling out with the wind
  var sizes=[[26,96],[21,80],[17,66]];var y=top+30;sizes.forEach(function(sz,i){var w=sz[0]/2,L=sz[1]*RR(R,1,1.12),ph=R()*6,amp=RR(R,3,6);
    var spine=[];for(var t=0;t<=10;t++){var u=t/10;spine.push([px+f*(6+u*L),y+w+amp*Math.sin(u*5+ph)*u]);}
    var top2=spine.map(function(p,j){var u=j/10,ww=w*(1-u*0.25);return [p[0],p[1]-ww];}),bot=spine.map(function(p,j){var u=j/10,ww=w*(1-u*0.25);return [p[0],p[1]+ww];});
    var tl=spine[10],tail=[top2[10],[tl[0]+f*w*1.1,tl[1]-w*1.2],[tl[0]+f*w*0.4,tl[1]],[tl[0]+f*w*1.1,tl[1]+w*1.2],bot[10]];
    var P=top2.concat(tail.slice(1,4)).concat(bot.slice().reverse());
    // mouth ring, eye, scales
    LS(s,sol,EP(spine[0][0]+f*1,spine[0][1],2.4,w));LS(s,sol,circle(spine[1][0]+f*4,spine[1][1]-w*0.25,w*0.32));LY(s,sol,EP(spine[1][0]+f*4,spine[1][1]-w*0.25,w*0.12,w*0.12),0.6,0);
    var sc=[];for(var c=2;c<9;c++){var q=spine[c];sc.push(scallopRows(q[0]-4,q[0]+4,q[1]-w*0.6,q[1]+w*0.6,4,3));}
    clipIn(s,sc.map(function(st){return st;}),P,sol.slice());LY(s,sol,P,0);LS(s,sol,[[px,y+w*0.2],[spine[0][0],spine[0][1]]]);y+=sz[0]+RR(R,8,12);});
  LY(s,sol,RP(px-2.5,top+12,px+2.5,gy),1.2,90);
  // roofline of a house and a fence below, sky
  var hx=150+f*RR(R,40,70),rr=[[hx-70,gy-46],[hx-50,gy-74],[hx+50,gy-74],[hx+70,gy-46]];var house=RP(hx-60,gy-46,hx+60,gy);
  LY(s,sol,rr,1.8,f*30);win(s,hx-30,gy-36,18,18,1.6);win(s,hx+12,gy-36,18,18,0);LY(s,sol,house,0);
  var bg=[];bg.push(comb(4,296,gy,10,6));out46(s,sol,R,gy,bg);return s;});

S('Chochin lanterns under an eave',['Paper Moons in a Row','Festival Eve','Ribs of Bamboo','Glow Before Dark','The Lane Is Lit'],function(R){
  var s=[],sol=[],f=f51(R),ey=RR(R,42,50),n=RI(R,3,4);
  // eave beam with rafter ends and tiles above
  var eav=RP(4,ey-10,296,ey);var rf=[];for(var x=8;x<296;x+=12)rf.push(RP(x,ey,x+6,ey+6));
  for(var i=0;i<n;i++){var cx=40+i*(220/(n-1))+RR(R,-6,6),rx=RR(R,22,28),ry=RR(R,30,36),cy=ey+16+ry+RR(R,0,10);
    var cap1=RP(cx-rx*0.55,cy-ry-6,cx+rx*0.55,cy-ry+1),cap2=RP(cx-rx*0.55,cy+ry-1,cx+rx*0.55,cy+ry+6);
    var body=EP(cx,cy,rx,ry);var rib=[];for(var k=1;k<9;k++){var yy=cy-ry+k*ry*2/9,w=rx*Math.sqrt(1-Math.pow((yy-cy)/ry,2));rib.push(k%2?[[cx-w,yy],[cx+w,yy]]:[[cx+w,yy],[cx-w,yy]]);}
    LS(s,sol,[[cx,cy+ry+6],[cx,cy+ry+18]]);LS(s,sol,zz(cx-4,cx+4,cy+ry+10,cy+ry+20,2));
    LY(s,sol,cap1,1.2,90);LY(s,sol,cap2,1.2,90);
    // a painted character band: a simple brushed glyph-like mark
    LS(s,sol,[[cx-rx*0.3,cy-ry*0.25],[cx+rx*0.3,cy-ry*0.25]]);LS(s,sol,[[cx,cy-ry*0.4],[cx,cy+ry*0.35]]);LS(s,sol,[[cx-rx*0.35,cy+ry*0.05],[cx,cy-ry*0.05],[cx+rx*0.35,cy+ry*0.2]]);
    clipIn(s,rib,body,sol.slice());shX(s,sol,body,cx+f*rx*0.5,cx+f*(rx+1),1.6,90);LY(s,sol,body,0);LS(s,sol,[[cx,ey+6],[cx,cy-ry-6]]);}
  A(s,[]);rf.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,eav,1.6,0);
  var tl=RP(4,6,296,ey-10);clipIn(s,[scallopRows(4,296,10,ey-12,10,6)],tl,sol.slice());LY(s,sol,tl,0);
  // lattice wall and a sliding door below, stone step
  var gy=RR(R,176,182);var bg=[];bg.push([[4,gy],[296,gy]]);H(bg,RP(4,gy,296,196),3.2,f*15);var w=[];lattice(w,RP(4,ey+6,296,gy),RR(R,12,15));A(bg,w);behind(s,bg,sol);return s;});

S('Marbling tray with combed paper',['Comb Drawn Through','Ink Floating on Size','Nonpareil Pattern','Lift the Sheet Slowly','Endpapers Drying'],function(R){
  var s=[],sol=[],f=f51(R),ty=RR(R,108,116);
  // shallow tray in perspective with a combed wave pattern floating on it
  var tr=[[44,ty],[256,ty],[276,ty+52],[24,ty+52]];var inner=[[52,ty+5],[248,ty+5],[266,ty+47],[34,ty+47]];
  var pat=[],ph=R()*6,wl=RR(R,16,22);for(var y=ty+8,d=1;y<ty+46;y+=3,d=-d){var t=(y-ty)/52,x0=52-18*t,x1=248+18*t,w=[];for(var x=x0;x<=x1;x+=2)w.push([x,y+2.2*Math.sin((x-150)/wl*TAU+ph+y*0.25)]);if(d<0)w.reverse();A(pat,w);}
  // the comb resting across the tray: a bar with many teeth
  var cy=ty-RR(R,14,20),cb=RP(70,cy,230,cy+6);var teeth=[];for(var x2=74;x2<228;x2+=4)teeth.push([x2,cy+6],[x2,cy+16],[x2+2,cy+6]);LS(s,sol,teeth);LY(s,sol,cb,1.2,0);
  LS(s,sol,[[70,cy+3],[60,ty+4]]);LS(s,sol,[[230,cy+3],[240,ty+4]]);
  clipIn(s,[pat],inner,sol.slice());LY(s,sol,inner,0);var side=[[24,ty+52],[276,ty+52],[276,ty+60],[24,ty+60]];LY(s,sol,side,1.6,90);LY(s,sol,tr,0);
  // ink pots and brushes on the bench, sheets hanging on a line
  for(var i=0;i<3;i++){var px=60+i*24+(f>0?0:150),pb=ty+82;LS(s,sol,EP(px,pb-12,6,1.6));pot51(s,sol,px,pb,[[0,7],[10,8],[12,6]],1.2,f,[]);}
  var bx=f>0?220:70;for(var j=0;j<2;j++)LY(s,sol,strip45([bx-20,ty+76+j*5],[bx+24,ty+70+j*5],1.4,1.4),0);
  var ly=RR(R,14,18);var sh=[];for(var k=0;k<3;k++){var sx=30+k*92+RR(R,-4,4),P=RP(sx,ly+2,sx+60,ly+42);var pp=[];for(var yy=ly+6;yy<ly+40;yy+=4){var row=[];for(var xx=sx;xx<=sx+60;xx+=2)row.push([xx,yy+1.6*Math.sin(xx/6+k+yy*0.4)]);pp.push(row);}
    clipIn(s,[serp(pp)],P,sol.slice());LY(s,sol,P,0);LS(s,sol,[[sx+8,ly-2],[sx+8,ly+4]]);LS(s,sol,[[sx+52,ly-2],[sx+52,ly+4]]);}
  LS(s,sol,[[4,ly],[296,ly]]);
  var bg=[];bg.push([[4,ty+62],[296,ty+62]]);bg.push(rows(4,296,ty+70,194,RR(R,6,8)));behind(s,bg,sol);var w=[];A(w,planks(4,4,296,ty+62,RR(R,10,12),true));behind(s,w,sol);return s;});

S('Steelpan on a stand',['Oil Drum Made to Sing','Notes Hammered Out','Carnival Morning','Tenor Pan, Tuned','Rubber-Tipped Sticks'],function(R){
  var s=[],sol=[],f=f51(R),fy=RR(R,168,174),cx=150+f*RR(R,-14,0),cy=RR(R,78,86),rx=RR(R,84,92),ry=rx*0.42;
  // two sticks resting on the bowl
  for(var i=0;i<2;i++){var a=[cx+f*(20+i*14),cy-ry*0.2+i*6],b=[cx+f*(84+i*10),cy-ry*0.9+i*4];LY(s,sol,EP(a[0],a[1],4.5,3.6),1,0);LY(s,sol,strip45(a,b,1.2,1.2),0);}
  // note pattern: rings of oval notes on the playing surface
  var top=EP(cx,cy,rx,ry);var notes=[];[[0.78,12],[0.48,8],[0.18,2]].forEach(function(r){var n=r[1];for(var k=0;k<n;k++){var a2=k*TAU/n+0.2,x=cx+Math.cos(a2)*rx*r[0],y=cy+Math.sin(a2)*ry*r[0];var nr=rx*(r[0]>0.5?0.11:0.1);
    notes.push(rot(EP(x,y,nr,nr*0.42*1.3),x,y,a2+PI/2>0?0:0));}});
  notes.forEach(function(P){LS(s,sol,P);});LS(s,sol,EP(cx,cy,rx*0.92,ry*0.92));
  // skirt (the cut drum side) with ribbing and a chrome shading band
  var sk=arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+RR(R,26,32),rx*0.98,ry*0.98,PI,0));clipIn(s,[hatch(sk,1.8,90)],RP(cx+f*rx*0.3,0,cx+f*(rx+2),200),sol.slice());
  LS(s,sol,arc(cx,cy+12,rx,ry,0.1,PI-0.1));LY(s,sol,sk,0);LY(s,sol,top,0);
  // the stand: hooks and three splayed legs
  var sy=cy+ry+30;LS(s,sol,[[cx-rx*0.7,cy+ry*0.6],[cx-rx*0.6,sy]]);LS(s,sol,[[cx+rx*0.7,cy+ry*0.6],[cx+rx*0.6,sy]]);
  LY(s,sol,strip45([cx,sy],[cx,fy-18],2.4,2.4),1,90);[-1,0,1].forEach(function(d){LY(s,sol,strip45([cx,fy-18],[cx+d*48,fy+14-Math.abs(d)*4],1.8,1.8),0);});LY(s,sol,RP(cx-rx*0.62,sy-3,cx+rx*0.62,sy+3),1,0);
  // a second pan on the floor behind, and a stage
  var px=cx-f*RR(R,110,120),pb=fy+10;LS(s,sol,EP(px,pb-30,30,10));cyl50(s,sol,px,pb,30,30,1.8,f,0);
  room46(s,sol,R,fy);return s;});

S('Taiko on its stand',['First Strike of the Year','Thunder in a Barrel','Rivets and Hide','Bachi Raised','Heartbeat Drum'],function(R){
  var s=[],sol=[],f=f51(R),fy=RR(R,166,172),cx=150+f*RR(R,-16,0),cy=RR(R,86,94),r=RR(R,52,58),w=RR(R,40,46);
  // drum on its side, head toward the viewer, shell receding to one side
  var head=EP(cx,cy,r*0.42,r);var bx=cx-f*w;
  // two sticks in front
  for(var i=0;i<2;i++){var a=[cx+f*(18+i*8),cy+r*0.9-i*10],b=[cx+f*(70+i*6),cy-r*0.2-i*14];LY(s,sol,strip45(a,b,2.2,2.2),0);}
  // tacks around the head rim and a tomoe-like swirl painted at the centre
  var tk=[];for(var k=0;k<26;k++){var a2=k*TAU/26;var px=cx+Math.cos(a2)*r*0.48,py=cy+Math.sin(a2)*r*1.06;LS(s,sol,EP(px,py,1.3,1.3));}
  LS(s,sol,spiral(cx,cy,1,r*0.25,1.6,0).map(function(p){return [cx+(p[0]-cx)*0.45,p[1]];}));
  LY(s,sol,head,0);
  var sh=[[cx,cy-r],[bx,cy-r*0.95]].concat(arc(bx,cy,r*0.42,r*0.95,f>0?-PI/2:1.5*PI,f>0?-1.5*PI:PI/2)).concat([[bx,cy+r*0.95],[cx,cy+r]]);
  var staves=[];for(var j=-3;j<=3;j++){var yy=cy+j*r*0.27;staves.push([[cx,yy],[bx,yy*0.96+cy*0.04]]);}
  [-1,1].forEach(function(d){LS(s,sol,EP((cx+bx)/2,cy+d*r*0.55,3.5,5));});
  clipIn(s,staves.concat([hatch(sh,2,90)]),sh,sol.slice());LY(s,sol,sh,0);
  // wooden stand: two trestles
  [cx-f*10,bx+f*6].forEach(function(x,k){LY(s,sol,[[x-34,fy+6],[x-6,cy+r*0.6],[x+6,cy+r*0.6],[x+34,fy+6],[x+24,fy+6],[x,cy+r*0.9],[x-24,fy+6]],1.4,f*60);});
  LY(s,sol,RP(cx-f*80-30,fy+2,cx+f*40+30,fy+8),0);
  // a hanging banner and a wooden floor
  var bxn=150-f*120;var bn=RP(bxn-16,14,bxn+16,110);LS(s,sol,[[bxn-20,12],[bxn+20,12]]);clipIn(s,[zz(bxn-14,bxn+14,40,90,6)],bn,sol.slice());LY(s,sol,bn,0);
  room46(s,sol,R,fy);return s;});

S('Santur with its hammers',['Seventy-Two Strings','Light Hammers, Bright Tone','Trapezoid Box','Shiraz Evening','Bridges in Two Rows'],function(R){
  var s=[],sol=[],f=f51(R),ty=RR(R,150,156);
  // trapezoid box in perspective on a low table, strings in courses, bridges
  var y0=RR(R,92,100),y1=ty-4,T=[[86,y0],[214,y0],[262,y1],[38,y1]];
  var hm=[];for(var i=0;i<2;i++){var a=[150+f*(30+i*18),y0+10+i*6],b=[150+f*(90+i*14),y1+18+i*4];LY(s,sol,strip45(a,b,0.9,0.9),0);LY(s,sol,arc(a[0],a[1],6,3,PI*0.1,PI*0.9),0);}
  var bridges=[];for(var k=0;k<9;k++){var t=(k+0.5)/9,y=y0+(y1-y0)*t,xl=86-(48)*t,xr=214+48*t;var bxA=xl+(xr-xl)*0.3,bxB=xl+(xr-xl)*0.68;LY(s,sol,RP(bxA-2,y-1.4,bxA+2,y+1.4),0);LY(s,sol,RP(bxB-2,y-1.4,bxB+2,y+1.4),0);}
  var st=[];for(var j=0;j<18;j++){var t2=(j+0.5)/18,y2=y0+(y1-y0)*t2,x0=86-48*t2+3,x1=214+48*t2-3;st.push(j%2?[[x1,y2],[x0,y2]]:[[x0,y2],[x1,y2]]);}LS(s,sol,serp(st));
  LS(s,sol,EP(150+f*24,(y0+y1)/2,5,3));LS(s,sol,EP(150-f*24,(y0+y1)/2,5,3));
  // tuning pins along the right edge
  var pins=[];for(var p=0;p<16;p++){var t3=(p+0.5)/16,y3=y0+(y1-y0)*t3,x3=214+48*t3-1;pins.push([x3,y3],[x3+4,y3-1],[x3,y3]);}LS(s,sol,pins);
  LY(s,sol,T,0);var fr=[[38,y1],[262,y1],[262,y1+12],[38,y1+12]];clipIn(s,[waterS(R,38,262,y1+3,y1+10,3.5,0.8)],fr,sol.slice());LY(s,sol,fr,0);
  // a tea glass and a cushion
  var gx=150-f*RR(R,120,126);LS(s,sol,EP(gx,ty-26,7,2));pot51(s,sol,gx,ty+2,[[0,5],[8,4.5],[20,7],[26,7.5]],1.2,f,[10]);LY(s,sol,EP(gx,ty+3,12,3),0);
  wallT(s,R,ty+8,sol);return s;});

S('Duduk on a carpet',['Apricot Wood Voice','Reed in Its Clip','Lament for the Valley','Breath and Drone','Before the Dance'],function(R){
  var s=[],sol=[],f=f51(R),fy=RR(R,118,126);
  // the duduk lying diagonally: wooden tube with finger holes, big flat reed and cap
  var a=[150-f*RR(R,96,106),fy+RR(R,46,52)],b=[150+f*RR(R,70,80),fy+RR(R,8,14)];var tb=strip45(a,b,5,6.5);
  for(var k=0;k<8;k++){var q=lerp(a,b,0.18+k*0.075);LS(s,sol,EP(q[0],q[1]-1,1.8,1.4));}var q2=lerp(a,b,0.12);LS(s,sol,EP(q2[0],q2[1]+3,1.4,1.2));
  [0.05,0.95].forEach(function(t){var q=lerp(a,b,t);LS(s,sol,[[q[0]-2,q[1]-7],[q[0]+2,q[1]+7]]);});
  var rd=[b,[b[0]+f*34,b[1]-10]];var reed=[[b[0]+f*2,b[1]-5],[b[0]+f*30,b[1]-14],[b[0]+f*34,b[1]-8],[b[0]+f*36,b[1]-4],[b[0]+f*6,b[1]+5]];
  LY(s,sol,strip45([b[0]+f*12,b[1]-6],[b[0]+f*14,b[1]+4],2,2),0);LY(s,sol,reed,1.1,f*20);
  clipIn(s,[hatch(tb,2.2,Math.atan2(b[1]-a[1],b[0]-a[0])*57+90)],strip45(lerp(a,b,0.55),b,7,7),sol.slice());LY(s,sol,tb,0);
  // a spare reed in its case and a second smaller duduk
  var cx=150+f*RR(R,60,80),cy=fy+RR(R,56,62);LY(s,sol,rot(EP(cx,cy,18,6),cx,cy,f*0.15),1.2,0);
  var c2=[150-f*70,fy+18],d2=[150+f*20,fy-2];LY(s,sol,strip45(c2,d2,3.5,4.5),1.6,90);
  // patterned carpet with medallion and border, then a wall with a niche
  var cp=[[20,fy],[280,fy],[296,196],[4,196]];var med=[];med.push(poly([[150,fy+16],[200,fy+40],[150,fy+66],[100,fy+40]]));med.push(poly([[150,fy+26],[180,fy+40],[150,fy+56],[120,fy+40]]));
  var bd=[[28,fy+6],[272,fy+6],[286,192],[14,192]];var bg=[];bg.push(poly(bd));A(bg,med);bg.push(dia42(30,270,fy+3,10,3,R));lattice(bg,bd,RR(R,9,11));
  clipIn(s,bg,cp,sol.slice());LY(s,sol,cp,0);
  var w=[];w.push(archP(150,fy-10,30,40));A(w,planks(4,4,296,fy,RR(R,8,10),true));behind(s,w,sol);return s;});

S('Hardanger fiddle in its case',['Eight Strings, Four Sing','Rose on the Fingerboard','Dragon Head Scroll','Fjord Wedding Tune','Velvet and Spruce'],function(R){
  var s=[],sol=[],f=f51(R),cx=150+f*RR(R,-6,6),cy=RR(R,96,104);
  // fiddle lying in the open case, diagonal
  var ang=f*RR(R,-0.12,-0.04);function T(P){return rot(P,cx,cy,ang);}
  var body=blob([[cx-74,cy-24],[cx-58,cy-30],[cx-38,cy-22],[cx-26,cy-16],[cx-10,cy-26],[cx+10,cy-28],[cx+28,cy-24],[cx+36,cy],[cx+28,cy+24],[cx+10,cy+28],[cx-10,cy+26],[cx-26,cy+16],[cx-38,cy+22],[cx-58,cy+30],[cx-74,cy+24],[cx-80,cy]],4);
  var neck=RP(cx+30,cy-5,cx+94,cy+5),pegbox=RP(cx+94,cy-6,cx+116,cy+6),head=EP(cx+124,cy,8,7);
  // inlaid decoration: dotted lines along the fingerboard and edges, scroll swirl
  var dots=[];for(var x=cx+34;x<cx+92;x+=5)dots.push(EP(x,cy,1,1));dots.forEach(function(P){LS(s,sol,T(P));});
  LS(s,sol,T(spiral(cx+124,cy,1,6,1.5,0)));LY(s,sol,T(head),0);
  for(var p=0;p<4;p++){var px=cx+98+p*5;LY(s,sol,T(RP(px-1,cy-12,px+1,cy+12)),0);}
  LY(s,sol,T(pegbox),1.2,0);
  var strs=[];for(var k=-2;k<=2;k++)if(k)strs.push([[cx-44,cy+k*2.4],[cx+96,cy+k*1.6]]);strs.forEach(function(st){LS(s,sol,T(st));});
  LY(s,sol,T(RP(cx-34,cy-11,cx-30,cy+11)),0);LY(s,sol,T(RP(cx-76,cy-4,cx-68,cy+4)),0);
  LS(s,sol,T(arc(cx-20,cy-14,4,10,PI*0.5,PI*1.5)));LS(s,sol,T(arc(cx-20,cy+14,4,10,-PI*0.5,PI*0.5)));
  LY(s,sol,T(neck),1.3,0);
  var flor=[];for(var j=0;j<3;j++)flor.push(T(curve([[cx-70+j*10,cy-18],[cx-62+j*10,cy-8],[cx-70+j*10,cy+2],[cx-62+j*10,cy+14]],5)));flor.forEach(function(st){LS(s,sol,st);});
  var bd=T(body);LS(s,sol,T(blob([[cx-72,cy-21],[cx-58,cy-26],[cx-38,cy-18],[cx-26,cy-12],[cx-10,cy-22],[cx+10,cy-24],[cx+26,cy-20],[cx+32,cy],[cx+26,cy+20],[cx+10,cy+24],[cx-10,cy+22],[cx-26,cy+12],[cx-38,cy+18],[cx-58,cy+26],[cx-72,cy+21],[cx-76,cy]],4)));
  LY(s,sol,bd,0);
  // case: padded lining (hatched) inside a shaped shell, lid open behind
  var cs=T(blob([[cx-96,cy-40],[cx+10,cy-38],[cx+140,cy-18],[cx+140,cy+18],[cx+10,cy+38],[cx-96,cy+40],[cx-104,cy]],4));var bow=T(strip45([cx-90,cy+34],[cx+120,cy+14],1.6,1.6));LY(s,sol,bow,0);
  clipIn(s,[hatch(cs,3.6,f*40)],cs,sol.slice());var cs2=T(blob([[cx-104,cy-48],[cx+10,cy-46],[cx+150,cy-24],[cx+150,cy+24],[cx+10,cy+46],[cx-104,cy+48],[cx-114,cy]],4));LY(s,sol,cs,0);LY(s,sol,cs2,0);
  var lid=T(blob([[cx-104,cy-50],[cx+150,cy-26],[cx+140,cy-60],[cx-90,cy-86]],3));clipIn(s,[hatch(lid,4.2,f*-20)],lid,sol.slice());LY(s,sol,lid,0);
  var bg=[];floorS(bg,R,RR(R,150,158),RI(R,12,15));behind(s,bg,sol);var w=[];A(w,planks(4,4,296,156,RR(R,10,12),true));behind(s,w,sol);return s;});

S('Cylinder phonograph',['Wax Remembers','Crank It Twice','A Voice from the Horn','Two Minutes of Song','Needle in the Groove'],function(R){
  var s=[],sol=[],f=f51(R),ty=RR(R,154,160),bx=150-f*RR(R,40,54),bt=ty-RR(R,36,40);
  // big flaring horn on a crane arm
  var mouth=[bx+f*RR(R,120,132),RR(R,40,48)],mr=RR(R,36,42);var hm=EP(mouth[0],mouth[1],mr*0.4,mr);
  var pet=[];for(var k=0;k<8;k++){var a=k*TAU/8;pet.push([[mouth[0]+Math.cos(a)*mr*0.4,mouth[1]+Math.sin(a)*mr],[bx+f*20,bt-20]]);}
  LY(s,sol,hm,0);var horn=[[mouth[0],mouth[1]-mr],[bx+f*22,bt-24],[bx+f*18,bt-16],[mouth[0],mouth[1]+mr]];LS(s,sol,EP(mouth[0],mouth[1],mr*0.3,mr*0.8));
  clipIn(s,pet.concat([hatch(horn,2,f*-30)]),horn,sol.slice());LY(s,sol,horn,0);
  LY(s,sol,strip45([bx+f*20,bt-20],[bx+f*6,bt-6],2.2,2.2),0);LY(s,sol,EP(bx+f*4,bt-4,5,4),0);
  // mandrel with a wax cylinder, carriage rod
  var cy=bt-10;var cyl=RP(bx-30,cy-8,bx+30,cy+8);clipIn(s,[zz(bx-28,bx+28,cy-8,cy+8,1.8)],cyl,sol.slice());LY(s,sol,cyl,0);LS(s,sol,EP(bx+30,cy,2.4,8));
  LS(s,sol,[[bx-36,cy-14],[bx+36,cy-14]]);
  // oak case with a crank and corner posts
  var cs=RP(bx-46,bt,bx+46,ty+4);LY(s,sol,RP(bx-48,bt-3,bx+48,bt+2),0);var cr=[[bx+f*46,bt+18],[bx+f*58,bt+18],[bx+f*58,bt+30],[bx+f*64,bt+30]];LS(s,sol,cr);LY(s,sol,EP(bx+f*66,bt+30,3,3),0);
  clipIn(s,[waterS(R,bx-46,bx+46,bt+6,ty+2,4.4,1.2)],cs,sol.slice());LY(s,sol,RP(bx-34,bt+8,bx+34,ty-4),0);LY(s,sol,cs,0);
  // cylinder boxes stacked beside it
  for(var i=0;i<RI(R,3,4);i++){var x=bx-f*(72+(i%2)*26),b=ty+4-Math.floor(i/2)*28;LS(s,sol,EP(x,b-26,10,3));LS(s,sol,arc(x,b-20,10,3,0,PI));cyl50(s,sol,x,b,10,26,1.4,f,0);}
  wallT(s,R,ty+4,sol);return s;});

// ---- batch 51 chunk B: tools, workshops, buildings, places ----
S('Treadle foot lathe',['Pedal and Flywheel','Spindle Turning by Foot','Chair Legs by Evening','Shavings on the Floor','Belt Over the Wheel'],function(R){
  var s=[],sol=[],f=f51(R),fy=RR(R,170,176),x0=150-f*RR(R,6,16);
  // bed on two iron legs, headstock and tailstock, a spindle being turned
  var by=RR(R,92,98),bl=x0-96,br=x0+96;
  var w=[x0-60,by+6],ws=RR(R,8,10);var sp=RP(x0-40,by-30,x0+52,by-20);clipIn(s,[zz(x0-38,x0+50,by-30,by-20,3.2)],sp,sol.slice());
  [x0-24,x0+4,x0+30].forEach(function(x){LS(s,sol,[[x,by-31],[x,by-19]]);});LY(s,sol,sp,0);
  LY(s,sol,[[x0-62,by-34],[x0-40,by-34],[x0-40,by-16],[x0-62,by-16]],1.4,90);LY(s,sol,RP(x0-86,by-40,x0-62,by),1.6,90);
  LY(s,sol,[[x0+52,by-27],[x0+60,by-25],[x0+52,by-23]],0);LY(s,sol,RP(x0+60,by-36,x0+80,by),1.4,90);LY(s,sol,RP(x0+80,by-28,x0+96,by-22),0);
  // tool rest with a gouge lying on it
  LY(s,sol,strip45([x0-20,by-10],[x0+60,by-4],1.6,1.6),0);LY(s,sol,strip45([x0+10,by-10],[x0+30,by-26],1.2,1.2),0);
  LY(s,sol,RP(bl,by,br,by+10),1.4,0);
  // flywheel under the bed with spokes, crank to the treadle, belt up to the headstock pulley
  var fx=x0-50,fyc=fy-34,fr=RR(R,26,30);LS(s,sol,[[fx-fr,fyc-2],[x0-78,by-16]]);LS(s,sol,[[fx+fr,fyc+2],[x0-70,by-16]]);
  wheelL(s,sol,fx,fyc,fr,RI(R,6,8),1.6);
  var tr=[[fx+f*4,fyc],[fx+f*20,fy-8],[fx+f*70,fy-6]];LS(s,sol,tr);LY(s,sol,RP(fx-6,fy-10,fx+86,fy-4),1.2,0);
  [bl+10,br-14].forEach(function(x){LY(s,sol,[[x-6,by+10],[x+6,by+10],[x+14,fy+4],[x-14,fy+4]],1.8,90);});
  // shavings on the floor, a finished leg leaning on the wall
  var sv=[];for(var i=0;i<RI(R,6,9);i++){var cx=x0+RR(R,-60,90),cy=fy+RR(R,8,18);sv.push(spiral(cx,cy,0.5,RR(R,2.5,4),1.5,R()*6));}sv.forEach(function(p){LS(s,sol,p);});
  var lx=150+f*126;LY(s,sol,vaseP(lx,fy+2,[[0,4],[20,5],[30,7],[34,4],[70,5],[80,3]]),1.2,90);
  room46(s,sol,R,fy);return s;});

S('Mimeograph on a desk',['Purple Copies','Stencil on the Drum','Crank for the Newsletter','Smell of Spirit Ink','Two Hundred by Lunch'],function(R){
  var s=[],sol=[],f=f51(R),ty=RR(R,146,152),cx=150+f*RR(R,-20,-6);
  // the machine: drum on a frame, feed tray, crank, receiving tray of copies
  var dc=[cx,ty-RR(R,52,58)],dr=RR(R,22,26),dl=RR(R,60,70);
  var drum=RP(cx-dl/2,dc[1]-dr,cx+dl/2,dc[1]+dr);LS(s,sol,EP(cx+dl/2,dc[1],6,dr));
  var lines=[];for(var y=dc[1]-dr+5;y<dc[1]+dr-3;y+=4)lines.push([[cx-dl/2+6,y],[cx+dl/2-6,y]]);clipIn(s,[serp(lines)],drum,sol.slice());shY(s,sol,drum,dc[1]+dr*0.4,dc[1]+dr+1,1.4,0);LY(s,sol,drum,0);
  var cr=[[cx+f*(dl/2+6),dc[1]],[cx+f*(dl/2+18),dc[1]],[cx+f*(dl/2+26),dc[1]-18]];LS(s,sol,cr);LY(s,sol,EP(cx+f*(dl/2+28),dc[1]-22,4,4),0);LY(s,sol,EP(cx+f*(dl/2+6),dc[1],5,5),0);
  var fr=[[cx-dl/2-8,dc[1]+dr+2],[cx+dl/2+8,dc[1]+dr+2],[cx+dl/2+14,ty],[cx-dl/2-14,ty]];LY(s,sol,fr,1.8,f*60);
  LY(s,sol,[[cx-dl/2-4,dc[1]-dr+4],[cx-dl/2-44,dc[1]-dr-14],[cx-dl/2-40,dc[1]-dr-6],[cx-dl/2,dc[1]+4]],0);
  var rx=cx+dl/2+40;for(var k=0;k<5;k++)LS(s,sol,[[rx-30,ty-2-k*2],[rx+30,ty-2-k*2+1]]);LY(s,sol,RP(rx-34,ty-14,rx+34,ty),0);
  // stack of fresh copies with smudged text lines, a tin of ink and a typed stencil
  var px=cx-f*RR(R,96,106);var pg=RP(px-26,ty-10,px+26,ty);var tl=[];for(var j=0;j<2;j++)tl.push([[px-24,ty-8+j*3],[px+24,ty-8+j*3]]);LS(s,sol,serp(tl));LY(s,sol,pg,1.2,90);
  LY(s,sol,RP(px-22,ty-46,px+22,ty-12),0);var tx=[];for(var y2=ty-42;y2<ty-16;y2+=3.5)tx.push([[px-18,y2],[px+RR(R,4,18),y2]]);LS(s,sol,serp(tx));
  var ix=cx+f*RR(R,110,118);LS(s,sol,EP(ix,ty-18,9,2.5));cyl50(s,sol,ix,ty,9,18,1.4,f,0);
  wallT(s,R,ty,sol);return s;});

S('Crystal set with headphones',['Cat\'s Whisker','Station Through the Static','Coil Wound by Hand','No Battery Needed','Midnight Broadcast'],function(R){
  var s=[],sol=[],f=f51(R),ty=RR(R,150,156),bx=150-f*RR(R,10,24),bw=RR(R,92,104);
  // wooden base board; tuning coil, crystal detector, terminals, wires
  var b=RP(bx-bw/2,ty-12,bx+bw/2,ty);var coil=[bx-f*24,ty-40];var cP=RP(coil[0]-20,ty-62,coil[0]+20,ty-14);
  LY(s,sol,strip45([coil[0]-24,ty-64],[coil[0]+24,ty-64],2,2),0);LY(s,sol,EP(coil[0]+f*10,ty-66,3,3),0);
  clipIn(s,[zz(coil[0]-20,coil[0]+20,ty-62,ty-14,2.4)],cP,sol.slice());shX(s,sol,cP,coil[0]+f*10,coil[0]+f*21,1.2,90);LY(s,sol,cP,0);
  var dx=bx+f*26;LY(s,sol,EP(dx,ty-26,6,4),1,0);LY(s,sol,curve([[dx,ty-26],[dx+f*6,ty-40],[dx+f*16,ty-38],[dx+f*20,ty-30]],5).concat([[dx+f*20,ty-14]]),0);LY(s,sol,RP(dx-8,ty-20,dx+8,ty-12),1.2,90);
  for(var i=0;i<4;i++){var tx=bx-bw/2+10+i*(bw-20)/3;LY(s,sol,EP(tx,ty-15,3,2),0);LY(s,sol,RP(tx-1.5,ty-20,tx+1.5,ty-15),0);}
  LS(s,sol,curve([[coil[0],ty-14],[bx,ty-18],[dx,ty-14]],6));
  LY(s,sol,b,0);clipIn(s,[waterS(R,bx-bw/2,bx+bw/2,ty-10,ty-2,3.2,0.8)],b,sol.slice());
  // headphones lying beside, cord curling to a terminal
  var hx=bx+f*(bw/2+44),hy=ty-14;[-1,1].forEach(function(d){var c=[hx+d*18,hy];LY(s,sol,EP(c[0],c[1],9,9),0);LS(s,sol,spiral(c[0],c[1],1,7,2.5,0));});
  LY(s,sol,tube(arc(hx,hy-6,18,22,PI,TAU),function(){return 1.8;}).P,0);
  LS(s,sol,curve([[hx-18,hy+8],[hx-30,ty+4],[bx+bw/2-8,ty+6],[bx+bw/2-10,ty-15]],8));
  // aerial wire to the window, a lamp
  var wx=150+f*120;LS(s,sol,[[bx-bw/2+10,ty-20],[wx,26]]);var win=RP(wx-30,16,wx+30,96);LS(s,sol,[[wx,16],[wx,96]]);LS(s,sol,[[wx-30,56],[wx+30,56]]);LY(s,sol,win,0);
  var lx=150-f*120;LY(s,sol,[[lx-20,ty-60],[lx+20,ty-60],[lx+12,ty-82],[lx-12,ty-82]],1.6,90);LY(s,sol,strip45([lx,ty-60],[lx,ty-4],1.6,1.6),0);LY(s,sol,EP(lx,ty-2,12,3),0);
  wallT(s,R,ty,sol);return s;});

S('Besom by a cottage door',['Birch Twigs Bound','Sweep the Step','Leaning in the Porch','Ash Handle, Willow Ties','Autumn Leaves Waiting'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,172,178),dx=150-f*RR(R,20,36);
  // the besom leaning against the wall beside the door
  var bx=dx+f*RR(R,64,74),hb=[bx,gy-34],ht=[bx-f*30,gy-150];
  var tw=[];for(var i=0;i<16;i++){var u=i/15,x=bx-22+u*44+RR(R,-2,2);tw.push([hb[0]+(u-0.5)*6,hb[1]-4],[x+f*6,gy-RR(R,0,3)]);}LS(s,sol,tw);
  [0,1].forEach(function(k){LY(s,sol,RP(hb[0]-5-k,hb[1]-10+k*12,hb[0]+5+k,hb[1]-6+k*12),1,90);});
  LY(s,sol,[[hb[0]-4,hb[1]-8],[hb[0]+4,hb[1]-8],[bx+24,gy],[bx-20,gy]],0);
  LY(s,sol,strip45(hb,ht,2.4,2),0);
  // plank door with strap hinges and a latch, stone surround, step
  var D=RP(dx-30,gy-110,dx+30,gy-4);var lt=[[dx+f*20,gy-58],[dx+f*26,gy-58]];LS(s,sol,lt);LY(s,sol,EP(dx+f*22,gy-58,2.4,2.4),0);
  [gy-90,gy-26].forEach(function(y){LY(s,sol,RP(dx-30,y-2,dx+10,y+2),0);});clipIn(s,[planks(dx-30,gy-110,dx+30,gy-4,10,true)],D,sol.slice());LY(s,sol,D,0);
  var st=RP(dx-40,gy-4,dx+40,gy+4);LY(s,sol,st,1.6,0);LY(s,sol,[[dx-40,gy-110],[dx-30,gy-122],[dx+30,gy-122],[dx+40,gy-110],[dx+30,gy-110],[dx-30,gy-110]],1.6,0);
  // leaves on the step, a window with a pot of geraniums
  for(var j=0;j<RI(R,4,6);j++){var lx=dx+RR(R,-60,60),ly=gy+RR(R,6,14);LY(s,sol,rot(lens([lx-4,ly],[lx+4,ly],2),lx,ly,R()*3),0);}
  var wx=dx-f*RR(R,90,100);win(s,wx-20,gy-104,40,40,0);LY(s,sol,RP(wx-24,gy-64,wx+24,gy-60),0);
  // rough stone walls, thatch above, path stones
  var bg=[];bg.push(brickS(4,gy-150,296,gy,RR(R,22,28),RR(R,12,14)));bg.push([[4,gy-176],[296,gy-176]]);A(bg,[zz(4,296,gy-176,gy-151,3)]);
  gnd(bg,R,gy);behind(s,bg,sol);sky(s,R,gy-177,sol);return s;});

S('Trug of garden vegetables',['Pulled This Morning','Leeks and Carrots','Sussex Basket','Soil Still on Them','Harvest at the Gate'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,152,158),cx=150+f*RR(R,-14,0),b=gy+RR(R,20,26),w=RR(R,74,82);
  // vegetables heaped in the trug: leeks, carrots with tops, a cabbage, beetroot
  for(var i=0;i<3;i++){var x=cx-w*0.5+i*16,p0=[x,b-30],p1=[x-f*40-i*6,b-96+i*8];LY(s,sol,strip45(lerp(p0,p1,0.55),p1,3.5,6),1.6,f*30);LY(s,sol,strip45(p0,lerp(p0,p1,0.55),5,4),0);}
  for(var j=0;j<3;j++){var c=[cx+f*(10+j*12),b-34],tip=[c[0]+f*RR(R,30,40),c[1]+RR(R,-6,8)];LS(s,sol,tuft44(c[0]-f*4,c[1]-4,6,14,R));LY(s,sol,[[c[0],c[1]-4],tip,[c[0],c[1]+4]],1.4,f*60);}
  var cb=[cx+f*w*0.45,b-38];var cab=scallop(cb[0],cb[1],18,16,8,0.1);cab.pop();LS(s,sol,curve([[cb[0]-12,cb[1]],[cb[0]-4,cb[1]-10],[cb[0]+8,cb[1]-6]],5));LS(s,sol,[[cb[0],cb[1]+14],[cb[0],cb[1]-12]]);LY(s,sol,cab,0);
  var bt=[cx-f*w*0.2,b-30];LY(s,sol,EP(bt[0],bt[1],9,8),1.2,30);LS(s,sol,[[bt[0],bt[1]-8],[bt[0]-4,bt[1]-24]]);
  // trug: shallow boat-shaped basket of slats with a bent handle
  var tP=arc(cx,b-30,w,26,0,PI).concat([[cx-w,b-30]]);LY(s,sol,tube(arc(cx,b-30,w*0.95,42,PI+0.15,TAU-0.15),function(){return 2.2;}).P,0);
  var sl=[];for(var k=1;k<6;k++)sl.push(arc(cx,b-30,w,26*k/6,0.1,PI-0.1));clipIn(s,sl,tP,sol.slice());shX(s,sol,tP,cx+f*w*0.4,cx+f*(w+1),1.8,90);LY(s,sol,tP,0);LY(s,sol,EP(cx,b-30,w,5),0);
  // fork stuck in the bed, rows of plants, fence and sky
  var fx=cx-f*RR(R,108,118);LY(s,sol,strip45([fx,gy-70],[fx,gy+10],2,2),0);LY(s,sol,RP(fx-8,gy-78,fx+8,gy-70),0);LS(s,sol,zz(fx-8,fx+8,gy+10,gy+30,5.3));LY(s,sol,RP(fx-9,gy+8,fx+9,gy+12),0);
  var bg=[];bg.push(tuft44(150,gy+10,140,6,R));bg.push(comb(4,296,gy-2,14,16));gnd(bg,R,gy);behind(s,bg,sol);sky(s,R,gy-3,sol);return s;});

S('Retort and crucible on a bench',['Distilling at Dusk','Glass Neck Bent Low','Tongs and Fire','The Assayer\'s Table','Drop by Drop'],function(R){
  var s=[],sol=[],f=f51(R),ty=RR(R,150,156),rx=150-f*RR(R,30,44);
  // retort: round glass bulb with a long tapering neck into a receiving flask
  var bc=[rx,ty-RR(R,62,70)],br=RR(R,22,26);var rcv=[rx+f*RR(R,96,106),ty-24];
  LY(s,sol,EP(rcv[0],rcv[1],16,16),0);LS(s,sol,arc(rcv[0],rcv[1]+4,13,10,0.2,PI-0.2));H(s,arc(rcv[0],rcv[1]+6,13,9,0,PI),1.2,0);LY(s,sol,RP(rcv[0]-4,rcv[1]-26,rcv[0]+4,rcv[1]-14),0);
  var nk=strip45([bc[0]+f*br*0.5,bc[1]-br*0.8],[rcv[0]-f*2,rcv[1]-20],5,1.8);LY(s,sol,nk,0);
  LS(s,sol,arc(bc[0],bc[1]+6,br*0.85,br*0.5,0.2,PI-0.2));H(s,arc(bc[0],bc[1]+8,br*0.85,br*0.45,0,PI),1.4,0);LS(s,sol,arc(bc[0]-br*0.3,bc[1]-br*0.3,br*0.4,br*0.4,PI*1.1,PI*1.5));
  LY(s,sol,EP(bc[0],bc[1],br,br),0);
  // ring stand and a little spirit burner under the bulb
  LY(s,sol,EP(bc[0],bc[1]+br+2,br*0.7,3),0);LS(s,sol,[[bc[0]-f*br*0.7,bc[1]+br+2],[bc[0]-f*38,bc[1]+br+2]]);LY(s,sol,RP(bc[0]-f*40-2,ty-110,bc[0]-f*40+2,ty),1,90);LY(s,sol,RP(bc[0]-f*40-16,ty-4,bc[0]-f*40+16,ty),1.2,0);
  LS(s,sol,flames49(bc[0]-6,bc[0]+6,ty-22,10,R));pot51(s,sol,bc[0],ty,[[0,11],[12,10],[16,4],[22,2]],1.4,f,[8]);
  // crucible in tongs over a small charcoal brazier, mortar and pestle
  var cx=150+f*RR(R,110,120),cy=ty-36;LY(s,sol,[[cx-9,cy-10],[cx+9,cy-10],[cx+6,cy+6],[cx-6,cy+6]],1.2,90);
  LY(s,sol,strip45([cx-f*10,cy-6],[cx-f*44,cy-26],1.2,1.2),0);LY(s,sol,strip45([cx-f*10,cy-2],[cx-f*44,cy-18],1.2,1.2),0);
  LS(s,sol,flames49(cx-14,cx+14,cy+10,10,R));var br2=[[cx-18,cy+10],[cx+18,cy+10],[cx+14,ty],[cx-14,ty]];LY(s,sol,br2,0);clipIn(s,[zz(cx-16,cx+16,cy+12,ty,4)],br2,sol.slice());
  var mx=rx-f*RR(R,70,80);LY(s,sol,strip45([mx,ty-16],[mx+f*16,ty-38],2.2,2.6),0);pot51(s,sol,mx,ty,[[0,9],[10,13],[16,14]],1.4,f,[6]);
  // shelf of jars above
  var sy=RR(R,52,58);LY(s,sol,RP(20,sy,280,sy+5),1.2,0);for(var i=0;i<RI(R,5,7);i++){var jx=34+i*40+RR(R,-4,4);pot51(s,sol,jx,sy,[[0,7],[14,8],[18,5],[22,5]],1.3,f,[6]);}
  wallT(s,R,ty,sol);return s;});

S('Hogan with a smoke hole',['Door to the East','Cribbed Log Roof','Earth Over Cedar','Morning Prayer Side','Smoke in Still Air'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,148,154),cx=150+f*RR(R,-10,10),w=RR(R,74,82),h=RR(R,50,56);
  // smoke rising from the hole at the top, attached
  var tp=gy-h-24;LS(s,sol,curve([[cx,tp],[cx-6,tp-14],[cx+6,tp-28],[cx-2,tp-44],[cx+8,tp-58]],6));LY(s,sol,RP(cx-8,tp-2,cx+8,tp+3),1,0);
  // eight-sided log wall below a domed earth roof
  var wall=[[cx-w,gy],[cx-w,gy-h*0.5],[cx-w*0.7,gy-h],[cx+w*0.7,gy-h],[cx+w,gy-h*0.5],[cx+w,gy]];
  var roof=[[cx-w*0.82,gy-h+4],[cx-w*0.55,tp+6],[cx-10,tp+2],[cx+10,tp+2],[cx+w*0.55,tp+6],[cx+w*0.82,gy-h+4]];
  // doorway with a hanging blanket, framed
  var dw=RP(cx-12,gy-36,cx+12,gy);LY(s,sol,RP(cx-16,gy-42,cx+16,gy-36),1.2,0);clipIn(s,[zz(cx-12,cx+12,gy-36,gy,4)],dw,sol.slice());LY(s,sol,dw,0);
  LY(s,sol,RP(cx-16,gy-36,cx-12,gy),0);LY(s,sol,RP(cx+12,gy-36,cx+16,gy),0);
  var logs=[];for(var y=gy-5;y>gy-h;y-=6)logs.push([[cx-w-4,y],[cx+w+4,y]]);var ends=[];for(var y2=gy-3;y2>gy-h*0.5;y2-=6){ends.push(EP(cx-w-1,y2,2.6,2.6),EP(cx+w+1,y2,2.6,2.6));}
  ends.forEach(function(P){LS(s,sol,P);});clipIn(s,[serp(logs)],wall,sol.slice());LS(s,sol,[[cx-w*0.7,gy-h],[cx-w*0.55,gy]]);LS(s,sol,[[cx+w*0.7,gy-h],[cx+w*0.55,gy]]);
  LY(s,sol,wall,0);clipIn(s,[hatch(roof,2.4,f*25)],roof,sol.slice());LY(s,sol,roof,0);
  // a wood pile, juniper bushes, mesa behind
  var wx=cx+f*(w+38);for(var r=0;r<3;r++)for(var c=0;c<4-r;c++){LY(s,sol,EP(wx-15+c*10+r*5,gy-4-r*8,4.4,4),0);LS(s,sol,EP(wx-15+c*10+r*5,gy-4-r*8,1.4,1.2));}
  bush(s,sol,R,cx-f*(w+54),gy,22,18,2);bush(s,sol,R,cx-f*(w+90),gy,14,12,2);
  var bg=[];var my=gy-RR(R,30,40);var mesa=[[4,gy],[4,my+10],[40,my],[110,my-2],[124,my+8],[176,my+12],[200,my-6],[270,my-4],[296,my+6],[296,gy]];bg.push(mesa.slice(1,-1));HX(bg,[mesa],3,f*70);
  gnd(bg,R,gy,RR(R,4,4.8));behind(s,bg,sol);sky(s,R,my-8,sol);return s;});

S('Chickee in the swamp',['Palmetto Thatch','Platform Above the Water','Cypress Posts','Sawgrass Noon','Shade on Stilts'],function(R){
  var s=[],sol=[],f=f51(R),wy=RR(R,148,154),cx=150-f*RR(R,10,24),w=RR(R,62,70),ph=RR(R,54,60);
  // steep thatched roof on cypress posts over a raised floor, open sides
  var ry=wy-ph-18;var roof=[[cx-w-8,ry+6],[cx,ry-40],[cx+w+8,ry+6]];
  var th=[];for(var i=0;i<6;i++){var y=ry-34+i*7.5;th.push(wave(cx-w-10,cx+w+10,y,1.4,5,i));}clipIn(s,[serp(th),comb(cx-w-8,cx+w+8,ry+6,-6,3)],roof.concat([[cx+w+8,ry+12],[cx-w-8,ry+12]]),sol.slice());
  LY(s,sol,roof.concat([[cx+w+8,ry+6]]),0);var ed=[];for(var x=cx-w-8;x<cx+w+8;x+=3)ed.push([x,ry+6],[x+1.5,ry+11]);LS(s,sol,ed);
  // things under the roof: a hammock, a pot
  LS(s,sol,quad([cx-w+6,ry+18],[cx,ry+40],[cx+w-6,ry+18],14));LS(s,sol,quad([cx-w+6,ry+18],[cx,ry+46],[cx+w-6,ry+18],14));
  pot51(s,sol,cx+f*30,wy-ph+6,[[0,6],[8,8],[12,6]],1.2,f,[]);
  var fl=RP(cx-w-4,wy-ph+6,cx+w+4,wy-ph+12);LY(s,sol,fl,1.6,0);ladder(s,[cx-f*(w-10),wy-ph+12],[cx-f*(w-24),wy+6],8,4);
  [cx-w,cx-w/3,cx+w/3,cx+w].forEach(function(x){LY(s,sol,RP(x-2.5,ry+6,x+2.5,wy+4),1,90);});
  // a dugout canoe tied at the posts
  var kx=cx+f*(w+34);var dg=[[kx-40,wy+12],[kx+40,wy+12],[kx+32,wy+20],[kx-32,wy+20]];LY(s,sol,dg,1.6,0);LS(s,sol,[[kx-f*40,wy+12],[cx+f*w,wy]]);
  // sawgrass, cypress trees with knees, reflections in the water
  var bg=[];reedBed(bg,R,4,296,wy,6,24,RI(R,24,32));
  var tx=cx-f*RR(R,100,116);bg.push([[tx-4,wy],[tx-2,wy-90],[tx+2,wy-90],[tx+4,wy]]);crown44(bg,[],R,tx,wy-104,30,20,2.6,30);
  for(var k=0;k<3;k++){var kn=tx+RR(R,-30,30);bg.push([[kn-3,wy+2],[kn,wy-8],[kn+3,wy+2]]);}
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+6,195,RR(R,6,7),1));behind(s,bg,sol);sky(s,R,wy-1,sol);return s;});

S('Badgir windcatchers',['Towers That Breathe','Cool Air Down the Shaft','Desert City Roofs','Four Mouths to the Wind','Yazd Afternoon'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,160,166),n=RI(R,2,3);
  // tall square towers with slotted vents on top of mud-brick houses
  var xs=[150-f*70,150+f*40,150+f*112].slice(0,n);
  xs.forEach(function(x,i){var w=RR(R,20,26)-i*2,top=RR(R,22,34)+i*16,rb=gy-RR(R,48,56)+i*6;var T=RP(x-w,top,x+w,rb);
    var sl=[];var ns=RI(R,4,5);for(var k=0;k<ns;k++){var sx=x-w+4+k*(2*w-8)/(ns-1);sl.push(RP(sx-1.6,top+10,sx+1.6,top+46));}
    sl.forEach(function(P){LY(s,sol,P,0.8,90);});LY(s,sol,RP(x-w-3,top-4,x+w+3,top+2),1,0);LS(s,sol,[[x-w,top+50],[x+w,top+50]]);
    var tb=[];for(var y=top+56;y<rb;y+=RR(R,9,12))tb.push([[x-w,y],[x+w,y]]);clipIn(s,tb.concat([hatch(RP(x+f*w*0.4,top,x+f*(w+1),rb),1.8,90)]),T,sol.slice());LY(s,sol,T,0);});
  // flat-roofed houses with domes, arched doorways
  var hs=[[4,gy-48,120,gy],[110,gy-58,210,gy],[200,gy-44,296,gy]];var dome=[150+f*RR(R,-10,10),gy-58];
  LY(s,sol,arc(dome[0],dome[1],28,24,PI,TAU).concat([[dome[0]+28,dome[1]]]),2,f*30);
  hs.forEach(function(h,i){var P=RP(h[0],h[1],h[2],h[3]);var d=archP((h[0]+h[2])/2+RR(R,-20,20),gy,8,14);LY(s,sol,d,1.6,90);for(var j=0;j<2;j++)LY(s,sol,archP(h[0]+20+j*(h[2]-h[0]-40),h[1]+24,5,6),0);
    LS(s,sol,[[h[0],h[1]+6],[h[2],h[1]+6]]);LY(s,sol,P,0);});
  var bg=[];bg.push([[4,gy],[296,gy]]);H(bg,RP(4,gy,296,196),RR(R,3.6,4.4),f*20);var dn=[[4,gy-30],[60,gy-50],[130,gy-36],[220,gy-56],[296,gy-34]];bg.push(curve(dn,6));behind(s,bg,sol);sky(s,R,gy-24,sol);return s;});

S('Baori stepwell',['Steps Down to Water','Rajasthan Geometry','Thirteen Storeys Deep','Cool at the Bottom','Zigzag to the Well'],function(R){
  var s=[],sol=[],f=f51(R),vy=RR(R,74,82),bot=RR(R,174,180);
  // looking down into the well: stepped terraces converging on a square pool, flights zigzagging
  var L=[];for(var k=0;k<4;k++){var t=k/4.4,x0=10+t*90,x1=290-t*90,y0=8+t*(vy-8)*1.0,y1=bot-t*(bot-vy-30);L.push([x0,x1,y0,y1]);}
  var pool=RP(L[3][0]+12,L[3][2]+16,L[3][1]-12,L[3][3]-10);LY(s,sol,pool,0);clipIn(s,[waterS(R,pool[0][0],pool[1][0],pool[0][1]+3,pool[2][1]-2,4,0.8)],pool,sol.slice());
  for(var i=0;i<4;i++){var l=L[i],P=RP(l[0],l[2],l[1],l[3]);
    // steps on each terrace edge: a zigzag of small treads
    var st=[];st.push(zz(l[0]+2,l[0]+10,l[2]+6,l[3]-6,4).map(function(p){return [p[1]%2?p[0]:p[0],p[1]];}));
    var nx=Math.max(4,Math.round((l[1]-l[0])/16));var zz2=[];for(var j2=0;j2<nx;j2++){var x=l[0]+6+j2*(l[1]-l[0]-12)/nx;zz2.push([x,l[2]+2],[x+3,l[2]+8],[x+6,l[2]+2]);}st.push(zz2);
    var zz3=[];for(var j3=0;j3<nx;j3++){var x3=l[0]+6+j3*(l[1]-l[0]-12)/nx;zz3.push([x3,l[3]-2],[x3+3,l[3]-8],[x3+6,l[3]-2]);}
    A(s,st);s.push(poly(P));}
  // shade the far terraces with diagonal hatching between the rings
  for(var m=0;m<3;m+=2){var a=L[m],b=L[m+1];HX(s,[RP(a[0],a[2],a[1],a[3]),RP(b[0],b[2],b[1],b[3])],4.4,f*35);}
  // corner pavilions with domes at the rim
  [[14,6],[260,6]].forEach(function(c){LY(s,sol,arc(c[0]+13,c[1]+16,13,10,PI,TAU),0);});
  return s;});

S('Chorten with prayer flags',['Wind Carries the Prayers','White Dome, Gold Spire','Above the Pass','Thirteen Rings','Juniper Smoke'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,158,164),cx=150+f*RR(R,-8,8);
  // stupa: stepped base, dome, harmika, ring spire, crescent finial
  var sp=gy-RR(R,140,148);LY(s,sol,arc(cx,sp-6,6,5,0.2,PI-0.2),0);LY(s,sol,EP(cx,sp,3,3),0);
  var rg=[];for(var k=0;k<9;k++){var y=sp+6+k*5,w=3+k*1.2;rg.push(RP(cx-w,y,cx+w,y+4));}rg.forEach(function(P){LY(s,sol,P,0);});
  var hy=sp+52;LY(s,sol,RP(cx-16,hy,cx+16,hy+12),0);LS(s,sol,EP(cx-6,hy+6,2.4,2));LS(s,sol,EP(cx+6,hy+6,2.4,2));
  var dm=arc(cx,hy+40,36,28,PI,TAU).concat([[cx+36,hy+40]]);shX(s,sol,dm,cx+f*14,cx+f*37,1.6,90);LY(s,sol,dm,0);
  var steps=[[44,hy+40,hy+50],[52,hy+50,hy+60],[60,hy+60,hy+72],[68,hy+72,gy]];steps.forEach(function(st,i){var P=RP(cx-st[0],st[1],cx+st[0],st[2]);shX(s,sol,P,cx+f*st[0]*0.6,cx+f*(st[0]+1),1.6,90);LY(s,sol,P,0);});
  LY(s,sol,archP(cx,gy-4,8,8),1.6,90);
  // prayer flag lines strung from the spire down to poles, flags as small squares in a row
  [-1,1,-1,1].forEach(function(d,ii){var pole=[cx+d*RR(R,124,136)*(ii<2?1:0.62),gy-RR(R,46,60)+(ii<2?0:20)];var pts=flagLine([cx,sp+10+(ii<2?0:30)],pole,RR(R,14,22),ii<2?11:7,7);
    LY(s,sol,RP(pole[0]-1.6,pole[1],pole[0]+1.6,gy+4),0);A(s,[]);LS(s,sol,pts);});
  // stone wall of mani stones, mountains
  var bg=[];bg.push(brickS(4,gy-12,296,gy,RR(R,14,18),6));peaks(bg,R,gy-40,RR(R,60,80),RI(R,3,4),2.6);gnd(bg,R,gy);behind(s,bg,sol);sky(s,R,gy-100,sol);return s;});

S('Gassho farmhouse in snow',['Hands Joined in Prayer','Thatch Under Snow','Valley of Steep Roofs','Silkworms in the Attic','Lamplight on the Drifts'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,160,166),cx=150-f*RR(R,6,20),w=RR(R,70,78);
  // steep A-frame thatched roof with snow cap, gable end facing us with windows
  var ry=gy-RR(R,44,50),apex=[cx,ry-RR(R,96,104)];var roof=[[cx-w-14,ry+4],apex,[cx+w+14,ry+4]];
  var gab=[[cx-w*0.72,ry],[cx,apex[1]+18],[cx+w*0.72,ry]];
  for(var i=0;i<3;i++){var y=ry-18-i*22,hw=w*0.72*(ry-y)/(ry-apex[1]-18)*0+((y-(apex[1]+18))/(ry-(apex[1]+18)))*w*0.72;win(s,cx-hw*0.5,y-12,hw,12,0);LS(s,sol,[[cx-hw,y+2],[cx+hw,y+2]]);}
  clipIn(s,[planks(cx-w,apex[1],cx+w,ry,7,true)],gab,sol.slice());LY(s,sol,gab,0);
  var snow=[[cx-w-16,ry+2],[cx-w*0.8,ry-26],[apex[0]-6,apex[1]+4],[apex[0]+6,apex[1]+4],[cx+w*0.8,ry-26],[cx+w+16,ry+2],[cx+w+10,ry+8],[cx+w*0.72,ry],[cx,apex[1]+18],[cx-w*0.72,ry],[cx-w-10,ry+8]];
  clipIn(s,[hatch(roof,2,f*60)],[[cx+f*6,apex[1]+20],[cx+f*(w+14),ry+4],[cx+f*w*0.72,ry]],sol.slice());clipIn(s,[hatch(roof,3,-f*30)],[[cx-f*6,apex[1]+20],[cx-f*(w+14),ry+4],[cx-f*w*0.72,ry]],sol.slice());LY(s,sol,snow,0);LY(s,sol,roof,0);
  // ground floor with shoji, icicles, snow drifts
  var fl=RP(cx-w,ry,cx+w,gy);var ic=[];for(var x=cx-w;x<cx+w;x+=6)ic.push([x,ry+4],[x+3,ry+4+RR(R,3,9)],[x+6,ry+4]);LS(s,sol,ic);
  for(var j=0;j<3;j++){var wx=cx-w+14+j*(2*w-28)/2-12;LY(s,sol,RP(wx,ry+14,wx+24,gy-8),0);var lt=[];lattice(lt,RP(wx,ry+14,wx+24,gy-8),8);clipIn(s,lt,RP(wx,ry+14,wx+24,gy-8),sol.slice());}
  LY(s,sol,fl,0);
  // other farmhouses small in the valley, snowy fields, mountains
  var bg=[];[150+f*118,150+f*86].forEach(function(x,i){var by=gy-10-i*8,hw=18-i*4;bg.push(poly([[x-hw,by],[x,by-hw*2.2],[x+hw,by]]));bg.push(RP(x-hw*0.8,by,x+hw*0.8,by+8));});
  peaks(bg,R,gy-50,RR(R,50,70),RI(R,3,4),2.6);for(var q=0;q<RI(R,4,6);q++){var px=4+RR(R,0,1)*292;if(Math.abs(px-cx)>w+20)pineT(bg,px,gy,RR(R,0.8,1.2),2.2);}bg.push(comb(4,296,gy+6,8,7));bg.push([[4,gy],[296,gy]]);for(var y2=gy+10,d=1;y2<194;y2+=RR(R,9,12),d=-d){var ww=wave(4,296,y2,1.5,RR(R,40,70),R()*6);if(d<0)ww.reverse();bg.push(ww);}
  behind(s,bg,sol);sky(s,R,gy-100,sol);return s;});

S('Belfry bell frame',['Ropes Through the Floor','Oak Frame, Bronze Bells','Rung Up and Set','Change Ringing Sunday','Dust on the Headstocks'],function(R){
  var s=[],sol=[],f=f51(R),fy=RR(R,164,170);
  // three bells hung in an oak frame, one swung mouth-up, with wheels and ropes
  var n=3;for(var i=0;i<n;i++){var cx=60+i*90+RR(R,-4,4),hy=RR(R,58,66),bh=RR(R,38,46)-i*3,bw=bh*0.62,up=(i===1)!==(f<0);
    var wh=[cx+(i%2?-1:1)*bw*0.2,hy];var wr=bh*0.95;LS(s,sol,circle(wh[0],wh[1],wr));LS(s,sol,circle(wh[0],wh[1],wr*0.88));for(var k=0;k<5;k++){var a=k*TAU/5+0.3;LS(s,sol,[[wh[0],wh[1]],[wh[0]+Math.cos(a)*wr*0.88,wh[1]+Math.sin(a)*wr*0.88]]);}
    var B=bellP(cx,hy+bh,bh,bw*0.55,bw,0.25);if(up)B=rot(B.map(function(p){return [p[0],2*hy+bh*0.1-p[1]+bh];}),cx,hy,0);
    LS(s,sol,[[cx,hy+bh*0.2],[cx,hy+bh*0.95]]);shX(s,sol,B,cx+bw*0.3,cx+bw+1,1.4,90);LY(s,sol,B,0);LY(s,sol,RP(cx-bw*0.6,hy-6,cx+bw*0.6,hy+2),1.2,0);
    LS(s,sol,[[wh[0]+wr,wh[1]],[wh[0]+wr,fy+20]]);LS(s,sol,zz(wh[0]+wr-2,wh[0]+wr+2,fy-30,fy-14,1.4));}
  // the oak frame: heavy beams and diagonal braces
  var fr=[];LY(s,sol,RP(10,hy=66,290,72),1.6,0);[10,100,190,280].forEach(function(x){LY(s,sol,RP(x,72,x+10,fy),1.8,90);});
  LY(s,sol,strip45([20,fy-40],[100,80],2.6,2.6),0);LY(s,sol,strip45([280,fy-40],[200,80],2.6,2.6),0);
  // louvred openings in the stone tower walls behind, floorboards
  var bg=[];floorS(bg,R,fy,RI(R,12,16));A(bg,[brickS(4,4,296,fy,RR(R,26,32),RR(R,11,13))]);behind(s,bg,sol);
  return s;});

S('Fog bell on a breakwater',['Ring Every Thirty Seconds','Granite and Bronze','The Harbor Mouth','Grey Morning Watch','Spray Over the Wall'],function(R){
  var s=[],sol=[],f=f51(R),wy=RR(R,136,142),bx=150+f*RR(R,30,46);
  // the bell hung in an iron frame with a striker on a lever arm
  var by=wy-RR(R,70,76),bh=RR(R,32,36),bw=bh*0.6;var B=bellP(bx,by+bh,bh,bw*0.55,bw,0.28);
  LY(s,sol,strip45([bx+f*bw*0.8,by+bh-4],[bx+f*(bw+26),by+10],1.6,1.6),0);LY(s,sol,EP(bx+f*bw*0.8,by+bh-4,4,4),1,0);
  shX(s,sol,B,bx+f*bw*0.3,bx+f*(bw+1),1.4,90);LY(s,sol,B,0);LY(s,sol,RP(bx-6,by-6,bx+6,by),0);
  LY(s,sol,RP(bx-bw-14,by-12,bx+bw+14,by-6),1.2,0);[bx-bw-12,bx+bw+8].forEach(function(x){LY(s,sol,RP(x,by-6,x+4,wy-14),1,90);});
  // the machine house: a small box with a clockwork weight tower
  var mh=RP(bx-f*70-20,wy-48,bx-f*70+20,wy-14);LY(s,sol,[[bx-f*70-24,wy-48],[bx-f*70,wy-62],[bx-f*70+24,wy-48]],1.6,f*30);win(s,bx-f*70-8,wy-40,16,14,0);LY(s,sol,mh,0);
  // granite breakwater of big blocks running out to sea, a ladder, a gull
  var bw2=[[150-f*150,wy-14],[150+f*150,wy-14],[150+f*150,wy+18],[150-f*150,wy+18]];var blocks=brickS(4,wy-14,296,wy+18,RR(R,24,30),RR(R,10,12));clipIn(s,[blocks],bw2,sol.slice());LY(s,sol,bw2,0);
  var rb=[];for(var i=0;i<RI(R,5,8);i++){var rx=RR(R,10,290);rb.push(rx);}rb.forEach(function(x){rock44(s,sol,R,x,wy+24,RR(R,10,16),RR(R,6,9),2);});
  ladder(s,[bx+f*60,wy-14],[bx+f*60,wy+30],8,6);
  var gx=bx-f*28;birdS(s,sol,R,gx,by-12,6,f);
  // waves and spray, sky
  var bg=[];bg.push([[4,wy+6],[296,wy+6]]);bg.push(waterS(R,4,296,wy+30,195,RR(R,5.4,6.2),1.4));bg.push([[4,wy-10],[296,wy-10]]);behind(s,bg,sol);sky(s,R,wy-11,sol);return s;});

S('Careening a ship on a beach',['Hove Down on Her Side','Scraping the Weed','Low Tide Work','Keel to the Sky','Tar Pots on the Sand'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,140,146),cx=150+f*RR(R,-8,8);
  // hull heeled right over, bottom toward us, masts slanting down to the beach
  var hl=RR(R,110,122),hh=RR(R,44,50),tilt=f*0.5;
  var hull=blob([[cx-hl,gy-hh*0.2],[cx-hl*0.7,gy-hh*0.9],[cx,gy-hh*1.1],[cx+hl*0.7,gy-hh*0.95],[cx+hl,gy-hh*0.3],[cx+hl*0.8,gy+4],[cx-hl*0.8,gy+4]],6);
  var keel=curve([[cx-hl,gy-hh*0.25],[cx-hl*0.5,gy-hh*0.95],[cx+hl*0.5,gy-hh],[cx+hl,gy-hh*0.35]],8);
  var pl=[];for(var k=1;k<6;k++){var t=k/6;pl.push(curve([[cx-hl*(1-t*0.15),gy-hh*0.2+t*hh*0.15],[cx,gy-hh*1.1+t*hh*1.1],[cx+hl*(1-t*0.15),gy-hh*0.3+t*hh*0.2]],8));}
  // barnacle patches and weed being scraped, on the lower part
  var patch=[];for(var i=0;i<RI(R,6,9);i++){var px=cx+RR(R,-hl*0.6,hl*0.6),py=gy-RR(R,4,hh*0.5);patch.push(EP(px,py,RR(R,4,7),RR(R,2,3)));}
  clipIn(s,pl.concat(patch).concat([hatch(RP(cx-hl,gy-hh*0.45,cx+hl,gy+6),3,f*20)]),hull,sol.slice());LS(s,sol,keel);LY(s,sol,[[cx+hl*0.98,gy-hh*0.3],[cx+hl+10,gy-hh*0.7],[cx+hl+14,gy-hh*0.6],[cx+hl+4,gy-hh*0.1]],1.4,0);LY(s,sol,[[cx-hl,gy-hh*0.2],[cx-hl-12,gy-hh*0.3],[cx-hl-10,gy+2],[cx-hl*0.9,gy+4]],1.6,90);LY(s,sol,hull,0);
  // masts lying toward the shore, tackle to an anchor post
  [0.35,-0.25].forEach(function(o,i){var m0=[cx+o*hl,gy-hh*0.95],m1=[m0[0]+f*RR(R,90,100),m0[1]-RR(R,40,52)+i*10];LY(s,sol,strip45(m0,m1,2.6,1.6),0);LS(s,sol,[m1,[m1[0]+f*20,gy+18]]);LS(s,sol,[lerp(m0,m1,0.6),[m1[0]-f*30,gy+18]]);LY(s,sol,strip45(lerp(m0,m1,0.7),[lerp(m0,m1,0.7)[0]+f*10,lerp(m0,m1,0.7)[1]+22],1.4,1.4),0);});
  var post=cx-f*RR(R,130,140);LY(s,sol,RP(post-3,gy-30,post+3,gy+20),1.2,90);LS(s,sol,[[post,gy-26],[cx-f*hl*0.4,gy-hh]]);LS(s,sol,[[post,gy-20],[cx-f*hl*0.1,gy-hh*1.05]]);
  // tar pot on a fire, a scraper, a little boat
  var tx=cx+f*RR(R,40,60),tb=gy+40;LS(s,sol,flames49(tx-10,tx+10,tb,10,R));LY(s,sol,arc(tx,tb-12,12,10,0,PI).concat([[tx-12,tb-12]]),1.4,0);LY(s,sol,EP(tx,tb-12,12,3),0);
  LY(s,sol,[[tx-16,tb-30],[tx,tb-40],[tx+16,tb-30]],0);
  var bg=[];sandFlat(bg,R,gy+4);bg.push([[4,gy-16],[296,gy-16]]);bg.push(waterS(R,4,296,gy-12,gy+2,4.2,0.8));behind(s,bg,sol);sky(s,R,gy-17,sol);return s;});

S('Barchan dune at noon',['Crescent in the Wind','Slip Face, Sharp Shadow','Horns Pointing Downwind','The Dune Is Walking','Sand on the Move'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,150,156),cx=150-f*RR(R,0,14);
  // crescent dune: smooth windward back, sharp crest, shaded slip face between the horns
  var w=RR(R,120,130),h=RR(R,62,70);var crest=[cx-f*10,gy-h];
  var back=curve([[cx-w,gy+12],[cx-w*0.5,gy-h*0.45],[crest[0],crest[1]],[cx+w*0.6,gy-h*0.4],[cx+w,gy+10]],8);
  var slip=curve([[cx-w*0.82,gy+8],[cx-w*0.4,gy-h*0.3],[crest[0],crest[1]+4],[cx+w*0.45,gy-h*0.25],[cx+w*0.86,gy+6]],8);
  var face=curve([[cx-w*0.82,gy+8],[cx-w*0.3,gy+2],[cx,gy-8],[cx+w*0.3,gy+2],[cx+w*0.86,gy+6]],8);
  var sf=slip.concat(face.slice().reverse());clipIn(s,[hatch(sf,1.8,f*70)],sf,sol.slice());LS(s,sol,face);
  // wind ripples on the back slope
  var bk=back.concat(slip.slice().reverse());var rp=[];for(var i=0;i<12;i++){var y=gy-h*0.9+i*7;rp.push(wave(cx-w,cx+w,y,1.6,RR(R,10,14),i));}clipIn(s,[serp(rp)],bk,sol.slice());
  LY(s,sol,bk,0);LY(s,sol,sf,0);
  // a camel-thorn shrub and wind-blown sand off the crest, small dunes behind
  var tx=cx+f*RR(R,140,150);bush(s,sol,R,tx,gy+20,14,12,1.8);LS(s,sol,[[crest[0],crest[1]],[crest[0]+f*22,crest[1]-2],[crest[0]+f*34,crest[1]+2]]);
  var bg=[];for(var j=0;j<3;j++){var dx=RR(R,30,270),dh=RR(R,14,24),dw=RR(R,40,60);bg.push(curve([[dx-dw,gy-6],[dx,gy-6-dh],[dx+dw,gy-6]],6));H(bg,[[dx,gy-6-dh],[dx+dw,gy-6],[dx,gy-6]],2.4,f*60);}
  sandFlat(bg,R,gy-6);behind(s,bg,sol);sky(s,R,gy-7,sol);return s;});

// ---- batch 51 chunk C: birds, animals, sea life, plants, weather ----
// eucalyptus-type spray of narrow leaves along a twig from p
function spray51(s,sol,R,p,a,n,L){for(var i=0;i<n;i++){var t=(i+1)/(n+1),q=[p[0]+Math.cos(a)*L*t,p[1]+Math.sin(a)*L*t],d=i%2?1:-1,b=a+d*RR(R,0.6,1),l=RR(R,14,20);
  lf(s,sol,q,[q[0]+Math.cos(b)*l,q[1]+Math.sin(b)*l],RR(R,2.6,3.6),0);}LS(s,sol,[p,[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L]]);}
// diagonal backdrop hatch
function diagBG51(s,sol,R,f){behind(s,[hatch(RP(4,4,296,196),RR(R,5.5,6.5),f*RR(R,55,65))],sol);behind(s,[rect(4,4,296,196)],sol);return s;}
// petal ring flower head (zinnia, daisy): layered rings of rounded petals around a domed centre
function head51(s,sol,cx,cy,r,ky,n,g){LY(s,sol,EP(cx,cy,r*0.28,r*0.28*ky),1.5,0);for(var ring=0;ring<2;ring++){var rr=r*(ring?1:0.66),m=n+ring*2;for(var k=0;k<m;k++){var a=k*TAU/m+ring*0.3,p0=[cx+Math.cos(a)*r*0.26,cy+Math.sin(a)*r*0.26*ky],p1=[cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*ky];
  LY(s,sol,lens(p0,p1,r*(ring?0.17:0.14)),ring?0:(g||0),a*57);}}}

S('Crimson rosella on a branch',['Scarlet in the Gums','Blue Cheeks, Red Coat','Seed Season','Morning Bark and Feather','Mountain Ash Visitor'],function(R){
  var s=[],sol=[],f=f51(R),x=150+f*RR(R,-10,6),b=RR(R,118,126),sz=RR(R,15,17);
  // cheek patch and scalloped back pattern on the bird
  var hc=[x+f*sz*0.9,b-sz*2.2];LS(s,sol,EP(hc[0]+f*sz*0.1,hc[1]+sz*0.3,sz*0.32,sz*0.22));
  var sc=[];for(var r=0;r<3;r++)sc.push(scallopRows(x-sz*1.1,x+sz*0.4,b-sz*1.7+r*sz*0.3,b-sz*1.6+r*sz*0.3,sz*0.32,sz*0.18));
  sbird41(s,sol,R,x,b,sz,f,-0.95,false);clipIn(s,[hatch(EP(x+f*sz*0.6,b-sz*1.2,sz*0.8,sz*0.6),1.3,f*30)],EP(x+f*sz*0.6,b-sz*1.2,sz*0.8,sz*0.6),sol.slice());
  // feet gripping the branch
  [0,sz*0.4].forEach(function(o){LS(s,sol,[[x+f*o,b-sz*0.3],[x+f*o,b+1],[x+f*(o+4),b+2]]);});
  // branch with gum leaves and nuts
  var p0=[4,b+RR(R,10,22)],p1=[296,b-RR(R,4,16)];if(f<0){var tt=p0;p0=[296,p0[1]];p1=[4,p1[1]];}
  spray51(s,sol,R,lerp(p0,p1,0.75),-PI/2-f*0.5,4,48);spray51(s,sol,R,lerp(p0,p1,0.2),PI/2-f*0.4,3,40);
  for(var i=0;i<3;i++){var q=lerp(p0,p1,0.6+i*0.04);LY(s,sol,arc(q[0],q[1]+10,4,5,0,PI).concat([[q[0]-4,q[1]+10]]),1,0);LS(s,sol,[[q[0],q[1]+2],[q[0],q[1]+10]]);}
  branch47(s,sol,R,p0,p1,7,5,0);
  diagBG51(s,sol,R,f);return s;});

S('Pukeko in the reeds',['Red Shield, Blue Breast','Swamp Hen Striding','Flick of the White Tail','Long Toes in the Mud','Raupo Morning'],function(R){
  var s=[],sol=[],f=f51(R),wy=RR(R,160,166),x=150+f*RR(R,-14,0),b=wy+RR(R,10,16),sz=RR(R,20,23);
  // head with frontal shield and stout bill, eye
  var hc=[x+f*sz*1.1,b-sz*4.0];LY(s,sol,EP(hc[0]+f*2,hc[1]-1,1.8,1.8),0.6,0);
  LY(s,sol,[[hc[0]+f*sz*0.3,hc[1]-sz*0.5],[hc[0]+f*sz*1.3,hc[1]+sz*0.1],[hc[0]+f*sz*0.4,hc[1]+sz*0.4]],0);LS(s,sol,[[hc[0]+f*sz*0.4,hc[1]+sz*0.05],[hc[0]+f*sz*1.25,hc[1]+sz*0.12]]);
  var hd=EP(hc[0],hc[1],sz*0.45,sz*0.42);LY(s,sol,hd,1.2,f*30);
  // neck and body, white under-tail flicked up
  var nk=[[hc[0]-f*sz*0.2,hc[1]+sz*0.3],[hc[0]+f*sz*0.25,hc[1]+sz*0.3],[x+f*sz*0.9,b-sz*2.6],[x+f*sz*0.1,b-sz*2.8]];LY(s,sol,nk,1.4,f*20);
  var tl=[[x-f*sz*1.1,b-sz*2.7],[x-f*sz*1.9,b-sz*3.4],[x-f*sz*2.0,b-sz*2.9],[x-f*sz*1.4,b-sz*2.3]];LY(s,sol,tl,0);
  var body=blob([[x+f*sz*1.1,b-sz*2.6],[x+f*sz*0.2,b-sz*3.0],[x-f*sz*1.2,b-sz*2.8],[x-f*sz*1.4,b-sz*2.1],[x-f*sz*0.4,b-sz*1.5],[x+f*sz*0.8,b-sz*1.7]],5);
  var wg=blob([[x+f*sz*0.6,b-sz*2.6],[x-f*sz*0.4,b-sz*2.9],[x-f*sz*1.3,b-sz*2.4],[x-f*sz*0.2,b-sz*1.9]],4);wingV(s,sol,wg,[x+f*sz*0.5,b-sz*2.4],6);
  clipIn(s,[hatch(body,1.6,f*50)],body,sol.slice());LY(s,sol,body,0);
  // long legs and long toes
  [[0.2,0.6],[-0.3,-0.4]].forEach(function(o){var hip=[x+f*sz*o[0],b-sz*1.6],kn=[x+f*sz*(o[0]+0.15),b-sz*0.9],ft=[x+f*sz*o[1],b];LY(s,sol,strip45(hip,kn,2,1.6),0);LY(s,sol,strip45(kn,ft,1.6,1.2),0);
    LS(s,sol,[[ft[0]-sz*0.9,b+1],[ft[0],b],[ft[0]+sz*0.9,b+1],[ft[0],b],[ft[0]+f*sz*0.4,b-sz*0.1]]);});
  // raupo reeds with seed heads, water and mud
  var bg=[];reedBed(bg,R,4,296,wy,30,90,RI(R,16,22));for(var i=0;i<4;i++){var rx=RR(R,10,290),rt=wy-RR(R,70,96);bg.push([[rx,wy],[rx,rt]]);bg.push(poly(RP(rx-2.6,rt-2,rx+2.6,rt+18)));}
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+6,195,RR(R,6,7),1));behind(s,bg,sol);sky(s,R,wy-1,sol);return s;});

S('Fantail on a twig',['Tail Spread Like a Hand','Follower in the Bush','Flit and Fan','Ferns and a Small Bird','Insects at Dusk'],function(R){
  var s=[],sol=[],f=f51(R),x=150-f*RR(R,10,24),b=RR(R,106,114),sz=RR(R,13,15);
  // the fanned tail: a half circle of long feathers behind the bird
  var root=[x-f*sz*0.9,b-sz*1.1];var n=RI(R,9,11),fa=[];for(var k=0;k<n;k++){var a=(f>0?PI:0)+f*(-0.95+k*1.9/(n-1)),L=sz*RR(R,3.6,4),tip=[root[0]+Math.cos(a)*L,root[1]+Math.sin(a)*L*0.9];fa.push(lens(root,tip,sz*0.24));}
  // white eyebrow and throat
  birdS(s,sol,R,x,b,sz,f,{bl:0.3,wg:2});LS(s,sol,arc(x+f*sz*0.95,b-sz*1.95,sz*0.35,sz*0.2,PI*1.1,PI*1.9));
  fa.forEach(function(P,i){LY(s,sol,P,i%2?1.2:0,30);});
  // twig with small leaves, a fern frond, mossy trunk
  var p0=[x-f*120,b+RR(R,4,10)],p1=[x+f*120,b-RR(R,2,8)];for(var i=0;i<5;i++){var q=lerp(p0,p1,0.12+i*0.17),d=i%2?1:-1;lf(s,sol,q,[q[0]+f*12,q[1]+d*12],3,0);}
  branch47(s,sol,R,p0,p1,3.2,2.2,0);var tx=150+f*RR(R,110,122);var tr=RP(tx-12,4,tx+12,196);clipIn(s,[zz(tx-12,tx+12,4,196,5)],tr,sol.slice());LY(s,sol,tr,0);
  var fr=fern([x-f*20,196],[x+f*30,170],[x+f*90,140],RR(R,14,18));if(fr)LS(s,sol,fr);
  diagBG51(s,sol,R,f);return s;});

S('Jabiru in a wetland',['Stork in the Shallows','Black Bill, Red Collar','Kakadu Evening','Wading at Low Water','Tall on the Floodplain'],function(R){
  var s=[],sol=[],f=f51(R),wy=RR(R,148,154),x=150+f*RR(R,-20,-6),b=wy+RR(R,22,28);
  // huge bill, head and glossy neck held upright
  var hc=[x+f*16,b-RR(R,128,136)];var bl=[[hc[0]+f*6,hc[1]-5],[hc[0]+f*56,hc[1]+10],[hc[0]+f*6,hc[1]+6]];LY(s,sol,bl,1.2,f*10);LS(s,sol,[[hc[0]+f*8,hc[1]+1],[hc[0]+f*54,hc[1]+10]]);
  LY(s,sol,EP(hc[0]+f*2,hc[1]-2,1.8,1.8),0);var hd=EP(hc[0],hc[1],9,8);
  var nk=tube(curve([[hc[0]-f*2,hc[1]+6],[hc[0]-f*6,hc[1]+26],[x+f*2,b-82]],6),function(u){return 5+3*u;});LY(s,sol,hd,1.2,0);LY(s,sol,nk.P,1.2,f*20);
  // white body with black wing band and tail
  var body=blob([[x+f*14,b-86],[x-f*20,b-90],[x-f*50,b-76],[x-f*44,b-62],[x-f*10,b-56],[x+f*20,b-66]],5);
  var band=[[x+f*10,b-74],[x-f*46,b-80],[x-f*48,b-68],[x+f*8,b-64]];LY(s,sol,band,1.2,f*10);LY(s,sol,[[x-f*44,b-76],[x-f*62,b-62],[x-f*44,b-62]],1.2,0);LY(s,sol,body,0);
  // long legs, one bent, with a reflection in the water
  LY(s,sol,strip45([x-f*6,b-58],[x-f*4,b],1.4,1.2),0);LY(s,sol,strip45([x-f*14,b-58],[x-f*28,b-30],1.4,1.2),0);LY(s,sol,strip45([x-f*28,b-30],[x-f*18,b-10],1.2,1.2),0);
  LS(s,sol,[[x-f*14,b],[x+f*6,b+1]]);var rf=[];for(var y=b+4;y<b+40;y+=5)rf.push(wave(x-14,x+14,y,1,6,y));LS(s,sol,serp(rf));
  // lilies, sedges, distant paperbark trees
  for(var i=0;i<RI(R,4,6);i++){var lx=RR(R,20,280),ly=RR(R,wy+20,192);if(Math.abs(lx-x)<30)continue;LY(s,sol,EP(lx,ly,RR(R,8,12),3).concat([[lx,ly]]),0);}
  var bg=[];reedBed(bg,R,4,296,wy,8,28,RI(R,16,22));for(var j=0;j<3;j++){var tx=RR(R,20,280);bg.push([[tx,wy],[tx,wy-40]]);crown44(bg,[],R,tx,wy-50,RR(R,20,28),12,2.6,30);}
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+6,195,RR(R,6,7),1));behind(s,bg,sol);sky(s,R,wy-1,sol);return s;});

S('Colobus monkey in a tree',['Mantle of White','Leaf-Eater Resting','Black and White Canopy','Tail Like a Plume','Forest Above the Rift'],function(R){
  var s=[],sol=[],f=f51(R),bx=150+f*RR(R,-14,0),by=RR(R,118,126);
  // face ringed with white, black cap, body with long white mantle fringe hanging
  var hc=[bx+f*10,by-62];LS(s,sol,EP(hc[0]-4,hc[1]-1,2,1.6));LS(s,sol,EP(hc[0]+4,hc[1]-1,2,1.6));LS(s,sol,arc(hc[0],hc[1]+6,4,2,0.2,PI-0.2));
  var face=EP(hc[0],hc[1]+1,8,10);LY(s,sol,face,0);var ring=scallop(hc[0],hc[1]+2,15,16,14,0.08);ring.pop();LY(s,sol,ring,0);
  LY(s,sol,arc(hc[0],hc[1]-6,14,10,PI,TAU).concat([[hc[0]+14,hc[1]-6]]),1,0);
  var fr=[];for(var k=0;k<14;k++){var x=bx-26+k*4.2;fr.push([x,by-40],[x+RR(R,-2,2),by+RR(R,4,16)],[x+2,by-40]);}var man=[[bx-28,by-48],[bx+30,by-48],[bx+32,by+10],[bx-30,by+10]];LS(s,sol,fr);
  var body=blob([[bx-20,by-52],[bx+22,by-52],[bx+26,by-20],[bx+14,by],[bx-14,by],[bx-26,by-20]],5);clipIn(s,[hatch(body,1.3,f*30)],body,sol.slice());LY(s,sol,body,0);
  // arms hanging over the branch, long white tail hanging below
  [-1,1].forEach(function(d){LY(s,sol,strip45([bx+d*16,by-40],[bx+d*24,by+4],5,4),1.2,90);});
  var tp=[[bx-f*10,by+2],[bx-f*16,by+40],[bx-f*8,by+74],[bx-f*14,192]];var tail=tube(curve(tp,6),function(u){return 2.2+6*u*u;});var tf=[];for(var j=0;j<10;j++){var q=curve(tp,6)[Math.floor(10+j*1.6)];if(q)tf.push([q[0]-6,q[1]],[q[0]+6,q[1]+3]);}
  LS(s,sol,tf);LY(s,sol,tail.P,0);
  // branch, leaves, vine, forest
  var p0=[4,by+RR(R,2,8)],p1=[296,by-RR(R,0,6)];branch47(s,sol,R,p0,p1,7,5,0);
  for(var i=0;i<RI(R,4,6);i++){var q2=lerp(p0,p1,RR(R,0.05,0.95));if(Math.abs(q2[0]-bx)<40)continue;lf(s,sol,q2,[q2[0]+RR(R,-10,10),q2[1]-RR(R,14,20)],4,0);}
  var bg=[];for(var t=0;t<3;t++){var tx=20+t*130+RR(R,-10,10);bg.push([[tx,4],[tx,196]]);bg.push([[tx+10,4],[tx+10,196]]);}behind(s,bg,sol);
  diagBG51(s,sol,R,f);return s;});

S('Ermine standing in snow',['White Coat, Black Tip','On Its Hind Legs','Listening Over the Drift','Winter Stoat','Tracks Behind It'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,150,156),x=150+f*RR(R,-12,4);
  // upright slender body, head turned, round ears, black tail tip curling
  var hc=[x+f*4,gy-86];LY(s,sol,EP(hc[0]+f*7,hc[1]-1,1.8,1.8),0.6,0);LY(s,sol,EP(hc[0]+f*13,hc[1]+2,1.6,1.4),0.6,0);
  [-1,1].forEach(function(d){LY(s,sol,EP(hc[0]+d*7-f*2,hc[1]-9,4,4),0);});
  var hd=blob([[hc[0]-8,hc[1]-6],[hc[0]+f*6,hc[1]-7],[hc[0]+f*15,hc[1]+2],[hc[0]+f*4,hc[1]+7],[hc[0]-8,hc[1]+5]],4);LS(s,sol,[[hc[0]+f*12,hc[1]+3],[hc[0]+f*22,hc[1]],[hc[0]+f*12,hc[1]+4],[hc[0]+f*22,hc[1]+5]]);LY(s,sol,hd,0);
  var bd=tube(curve([[hc[0]-f*2,hc[1]+4],[x-f*4,gy-58],[x-f*2,gy-28],[x+f*2,gy-6]],6),function(u){return 7+6*Math.sin(u*PI*0.8);});
  [-1,1].forEach(function(d){LY(s,sol,strip45([x+d*4+f*6,gy-60],[x+d*3+f*10,gy-44],2,1.6),0);});
  LY(s,sol,bd.P,0);LS(s,sol,[[x-10,gy-2],[x-4,gy+2],[x+8,gy+2],[x+14,gy-2]]);
  var tp=[[x-f*8,gy-8],[x-f*30,gy-4],[x-f*44,gy-14]];var tl=tube(curve(tp,6),function(u){return 3.2+u;});var tip=strip45(tp[2],[x-f*56,gy-26],4,2.4);LY(s,sol,tip,1,0);LY(s,sol,tl.P,0);
  // drifts with shadowed hollows, twigs poking up, a line of tracks
  var dr=[];for(var i=0;i<3;i++){var dx=RR(R,30,270),dw=RR(R,40,70),dh=RR(R,8,16),dy=gy+10+i*14;var P=arc(dx,dy,dw,dh,PI,TAU).concat([[dx+dw,dy]]);LY(s,sol,P,0);clipIn(s,[hatch(P,2,f*15)],[[dx+f*dw*0.2,dy-dh],[dx+f*dw,dy],[dx,dy]],sol.slice());}
  for(var j=0;j<RI(R,3,5);j++){var tx=RR(R,10,290),tb=gy+RR(R,0,10);if(Math.abs(tx-x)<40)continue;var tw=[[tx,tb],[tx+RR(R,-4,4),tb-RR(R,30,50)]];LS(s,sol,tw);LS(s,sol,[lerp(tw[0],tw[1],0.5),[tx+RR(R,-14,14),tb-RR(R,24,34)]]);}
  var tk=[];for(var k=0;k<7;k++){var px=x-f*(64+k*24),py=gy+30+k*3;tk.push(EP(px,py,2.4,1.4).concat([[px+f*12,py+1.5]]));}tk.forEach(function(P){LS(s,sol,P);});
  var bg=[];bg.push([[4,gy],[296,gy]]);for(var y=gy+10,d=1;y<194;y+=RR(R,9,12),d=-d){var w=wave(4,296,y,1.5,RR(R,40,70),R()*6);if(d<0)w.reverse();bg.push(w);}
  for(var tq=0;tq<RI(R,3,5);tq++){var px=RR(R,10,290),ph=RR(R,0.9,1.3);if(Math.abs(px-x)>40)pineT(bg,px,gy-2,ph,2.4);}behind(s,bg,sol);sky(s,R,gy-3,sol);return s;});

S('Marine iguana on lava',['Spray on Black Rock','Salt Sneezed Out','Sunning After the Swim','Crest Like a Saw','Galápagos Low Tide'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,128,134),x=150+f*RR(R,-10,10);
  // lizard lying along the rock: blunt head, spiny crest, splayed legs, long tail
  var sp=[[x+f*70,gy-12],[x+f*36,gy-18],[x,gy-18],[x-f*40,gy-12],[x-f*80,gy-4],[x-f*120,gy+6]];var sc=curve(sp,8);
  var body=tube(sc,function(u){return u<0.1?7+u*60:13*(1-u)+1.5;});
  var cr=[];for(var i=4;i<sc.length*0.55;i+=2){var p=sc[i],q=sc[i+1]||p,dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,w=13*(1-i/sc.length)+2;cr.push([p[0]+dy/l*w*-f*0,p[1]-w],[p[0]+(q[0]-p[0])*0.5,p[1]-w-RR(R,5,9)]);}
  LS(s,sol,cr);
  var hd=blob([[x+f*60,gy-26],[x+f*78,gy-24],[x+f*86,gy-14],[x+f*80,gy-6],[x+f*60,gy-6]],4);LY(s,sol,EP(x+f*72,gy-18,2.2,2),0.8,0);var bmp=[];for(var k=0;k<4;k++)bmp.push(EP(x+f*(64+k*5),gy-24,2,1.6));bmp.forEach(function(P){LS(s,sol,P);});LY(s,sol,hd,1.2,f*30);
  [[20,1],[-36,-1]].forEach(function(o){var hp=[x+f*o[0],gy-6],kn=[hp[0]+f*8*o[1],gy+4],ft=[kn[0]+f*10*o[1],gy+10];LY(s,sol,strip45(hp,kn,3.4,2.6),1,90);LY(s,sol,strip45(kn,ft,2.6,2),0);LS(s,sol,[[ft[0]-6,ft[1]+2],[ft[0],ft[1]],[ft[0]+6,ft[1]+2],[ft[0],ft[1]],[ft[0],ft[1]+4]]);});
  clipIn(s,[hatch(body.P,2.6,f*40)],body.P,sol.slice());LY(s,sol,body.P,0);
  // jagged lava rock with pits, crabs-free; sea and spray behind
  var lv=[[4,gy+2],[60,gy-4],[120,gy+4],[180,gy-2],[240,gy+6],[296,gy-2],[296,196],[4,196]];var pits=[];for(var j=0;j<RI(R,8,12);j++)pits.push(EP(RR(R,14,286),RR(R,gy+16,190),RR(R,3,6),RR(R,1.6,3)));
  pits.forEach(function(P){LS(s,sol,P);});clipIn(s,[hatch(lv,3.2,f*30)],lv,sol.slice());LY(s,sol,lv,0);
  var bg=[];var sx=150-f*RR(R,90,110);bg.push(curve([[sx-20,gy-2],[sx-14,gy-30],[sx,gy-44],[sx+14,gy-30],[sx+24,gy-2]],6));bg.push([[4,gy-20],[296,gy-20]]);bg.push(waterS(R,4,296,gy-16,gy,4.4,1));behind(s,bg,sol);sky(s,R,gy-21,sol);return s;});

S('Moorish idol over coral',['Banner Fin Streaming','Reef Pennant','Stripes Over Staghorn','Snout in the Branches','Midday on the Reef'],function(R){
  var s=[],sol=[],f=f51(R),cx=150+f*RR(R,-10,10),cy=RR(R,78,86),r=RR(R,30,34);
  // disc body, tubular snout, the long trailing dorsal streamer, bold vertical bands
  var body=[[cx+f*r*1.3,cy+4],[cx+f*r*0.6,cy-r*0.8],[cx,cy-r],[cx-f*r*0.7,cy-r*0.7],[cx-f*r,cy],[cx-f*r*0.7,cy+r*0.75],[cx,cy+r],[cx+f*r*0.6,cy+r*0.7]];body=blob(body,4);
  var st=curve([[cx-f*r*0.2,cy-r*0.9],[cx-f*r*0.8,cy-r*1.6],[cx-f*r*1.8,cy-r*1.8],[cx-f*r*2.8,cy-r*1.4]],8);var stP=tube(st,function(u){return 2.4-1.6*u;}).P;LY(s,sol,stP,0);
  var dorsal=[[cx+f*r*0.3,cy-r*0.85],[cx-f*r*0.2,cy-r*0.9],[cx-f*r*0.9,cy-r*1.5],[cx-f*r*0.6,cy-r*0.6]];LY(s,sol,dorsal,1.2,f*60);
  var anal=[[cx+f*r*0.1,cy+r*0.9],[cx-f*r*0.8,cy+r*1.3],[cx-f*r*0.6,cy+r*0.5]];LY(s,sol,anal,1.4,f*-30);
  var tail=[[cx-f*r*0.95,cy-3],[cx-f*r*1.5,cy-r*0.45],[cx-f*r*1.4,cy],[cx-f*r*1.5,cy+r*0.45],[cx-f*r*0.95,cy+3]];LY(s,sol,tail,1.4,90);
  LY(s,sol,EP(cx+f*r*0.55,cy-r*0.25,3,3),0.8,0);LS(s,sol,EP(cx+f*r*0.55,cy-r*0.25,5,5));
  var bands=[];[[0.25,0.5],[-0.35,-0.05]].forEach(function(b){var P=RP(cx+f*r*Math.min(b[0],b[1]),cy-r*1.2,cx+f*r*Math.max(b[0],b[1]),cy+r*1.2);if(f<0)P=RP(cx-r*Math.max(b[0],b[1]),cy-r*1.2,cx-r*Math.min(b[0],b[1]),cy+r*1.2);bands.push(P);});
  bands.forEach(function(P){clipIn(s,[hatch(P,1.2,90)],body,sol.slice());});LY(s,sol,body,0);
  // coral heads: staghorn branches and a brain coral, sea fan; seabed; water rows
  var bed=RR(R,166,172),cs=[];for(var i=0;i<RI(R,2,3);i++){var bx=RR(R,30,270),out=[];branch44(out,[bx,bed],-PI/2+RR(R,-0.3,0.3),RR(R,26,34),3,R,0.6);out.forEach(function(st2){LS(s,sol,st2);});}
  var bc=[150-f*RR(R,90,110),bed];var brain=arc(bc[0],bc[1],34,24,PI,TAU).concat([[bc[0]+34,bc[1]]]);var mz=[];for(var k=0;k<5;k++)mz.push(wave(bc[0]-30,bc[0]+30,bc[1]-20+k*4.4,2,6,k));clipIn(s,[serp(mz)],brain,sol.slice());LY(s,sol,brain,0);
  var fan=[150+f*RR(R,90,110),bed];var fp=[];for(var j=0;j<7;j++){var a=-PI/2+(j-3)*0.28;fp.push([fan[0],fan[1]],[fan[0]+Math.cos(a)*44,fan[1]+Math.sin(a)*44]);}LS(s,sol,fp);LS(s,sol,arc(fan[0],fan[1],44,44,-PI/2-0.9,-PI/2+0.9));LS(s,sol,arc(fan[0],fan[1],30,30,-PI/2-0.9,-PI/2+0.9));
  underwater(s,R,sol,bed);return s;});

S('Goose barnacles on driftwood',['Stalks Hanging Down','Drifted from Far Away','A Raft of Shells','Feeding Fans Open','Washed onto the Strand'],function(R){
  var s=[],sol=[],f=f51(R),ly=RR(R,64,72);
  // log floating near the top, barnacles hanging below on fleshy stalks with plated shells
  var lg=RP(10,ly-14,290,ly+12);var n=RI(R,7,9);
  for(var i=0;i<n;i++){var x=24+i*252/(n-1)+RR(R,-6,6),L=RR(R,26,60),sw=RR(R,-8,8),top=[x,ly+12],end=[x+sw,ly+12+L];
    var cap=[end,[end[0]-8,end[1]+8],[end[0]-6,end[1]+28],[end[0],end[1]+34],[end[0]+6,end[1]+28],[end[0]+8,end[1]+8]];
    if(R()<0.5){var cf=[];for(var k=0;k<5;k++){var a=PI/2+(k-2)*0.25;cf.push([end[0],end[1]+34],[end[0]+Math.cos(a)*14,end[1]+34+Math.sin(a)*14]);}LS(s,sol,cf);}
    LS(s,sol,[[end[0],end[1]+2],[end[0],end[1]+32]]);LS(s,sol,[[end[0]-6,end[1]+14],[end[0]+6,end[1]+14]]);LY(s,sol,cap,1.2,f*20);
    var stP=tube(curve([top,[x+sw*0.4,ly+12+L*0.5],end],5),function(u){return 3-0.8*u;}).P;clipIn(s,[zz(x-10,x+10,ly+12,end[1],3.6)],stP,sol.slice());LY(s,sol,stP,0);}
  // log grain, broken branch stub, rope end
  var gr=[];for(var y=ly-10;y<ly+10;y+=4)gr.push(wave(14,286,y,1,RR(R,30,50),y));clipIn(s,[serp(gr)],lg,sol.slice());LY(s,sol,EP(10,ly,4,13),0);LY(s,sol,lg,0);
  var st=150+f*RR(R,40,80);LY(s,sol,[[st-6,ly-14],[st-2,ly-40],[st+4,ly-40],[st+6,ly-14]],1.4,90);
  // the waterline across the log, water rows below, sky above
  var bg=[];bg.push([[4,ly+2],[296,ly+2]]);bg.push(waterS(R,4,296,ly+8,195,RR(R,6,7),1));behind(s,bg,sol);sky(s,R,ly+1,sol);return s;});

S('Ghost crab at the tideline',['Eyes on Stalks','Sideways at Dusk','Sand-Coloured Runner','Burrow by the Wrack','Gone in a Blink'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,128,134),cx=150+f*RR(R,-14,6),cy=gy+RR(R,18,24);
  // tall eye stalks with long eyes, square carapace, claws, walking legs
  [-1,1].forEach(function(d){var e0=[cx+d*12,cy-14],e1=[cx+d*16,cy-34];LY(s,sol,strip45(lerp(e0,e1,0.55),e1,3.4,3.4),1,90);LS(s,sol,[e0,e1]);});
  var cp=[[cx-26,cy-14],[cx+26,cy-14],[cx+30,cy+6],[cx+20,cy+14],[cx-20,cy+14],[cx-30,cy+6]];LS(s,sol,quad([cx-14,cy-4],[cx,cy-10],[cx+14,cy-4],8));LS(s,sol,quad([cx-12,cy+4],[cx,cy+10],[cx+12,cy+4],8));
  clipIn(s,[hatch(cp,2.4,f*30)],[[cx-30,cy+2],[cx+30,cy+2],[cx+20,cy+14],[cx-20,cy+14]],sol.slice());LY(s,sol,cp,0);
  [-1,1].forEach(function(d){var c0=[cx+d*24,cy-6],c1=[cx+d*38,cy-22],cl=blob([[c1[0]-6,c1[1]],[c1[0]+d*10,c1[1]-8],[c1[0]+d*16,c1[1]+2],[c1[0]+d*4,c1[1]+8]],4);LY(s,sol,cl,1.4,d*30);LY(s,sol,strip45(c0,c1,3,3.4),0);});
  for(var i=0;i<4;i++)[-1,1].forEach(function(d){var l0=[cx+d*26,cy+i*3],k=[cx+d*(44+i*4),cy-8+i*8],e=[cx+d*(54+i*6),cy+18+i*2];LY(s,sol,strip45(l0,k,2,1.8),0);LY(s,sol,strip45(k,e,1.6,0.8),0);});
  // burrow, footprints, foam lines, wrack of seaweed
  var bx=cx-f*RR(R,90,100),by=gy+30;LY(s,sol,EP(bx,by,12,5),2,0);LS(s,sol,arc(bx,by,20,9,PI,TAU));
  var tr=[];for(var k=0;k<8;k++){var px=bx+f*(16+k*9),py=by+RR(R,-2,4);tr.push([px,py],[px+2,py+2],[px+4,py]);}LS(s,sol,[[bx+f*14,by]].concat(tr));
  var wr=[];for(var j=0;j<3;j++)wr.push(wave(150+f*70-30,150+f*70+40,gy+8+j*3,1.6,6,j));LS(s,sol,serp(wr));
  var bg=[];sandFlat(bg,R,gy);for(var q=0;q<3;q++)bg.push(wave(4,296,gy-6-q*5,1.6,RR(R,14,22),q*2));bg.push([[4,gy-22],[296,gy-22]]);bg.push(waterS(R,4,296,gy-20,gy-8,4.4,1));behind(s,bg,sol);sky(s,R,gy-23,sol);return s;});

S('Titan arum in bloom',['Taller Than the Keeper','One Night Only','Frilled Spathe Opening','Glasshouse Crowd','Seven Years Waiting'],function(R){
  var s=[],sol=[],f=f51(R),cx=150+f*RR(R,-12,4),pb=RR(R,184,188),pt=pb-RR(R,30,34);
  // spadix: tall ribbed column rising from the spathe
  var sp=vaseP(cx,pt-46,[[0,9],[40,10],[90,9],[110,6],[118,2]]);clipIn(s,[zz(cx-10,cx+10,pt-166,pt-46,3)],sp,sol.slice());shX(s,sol,sp,cx+f*3,cx+f*11,1.2,90);LY(s,sol,sp,0);
  // spathe: a frilled vase, dark inside, ribbed outside
  var rim=[];for(var k=0;k<=40;k++){var a=PI+k*PI/40;rim.push([cx+Math.cos(a)*56,pt-62+Math.sin(a)*14+3*Math.sin(k*1.3)]);}var inner=rim.concat(arc(cx,pt-58,52,10,0,PI).map(function(p){return p;}));
  clipIn(s,[hatch(inner,1.6,f*30)],inner,sol.slice());LY(s,sol,inner,0);
  var sh=[[cx-56,pt-62]].concat(arc(cx,pt-62,56,14,PI,0).map(function(p){return [p[0],p[1]+2*Math.sin(p[0])];})).concat([[cx+56,pt-62],[cx+30,pt-10],[cx-30,pt-10]]);
  var rb=[];for(var j=-4;j<=4;j++)rb.push([[cx+j*12,pt-52],[cx+j*6,pt-10]]);clipIn(s,rb,sh,sol.slice());shX(s,sol,sh,cx+f*20,cx+f*57,1.6,90);LY(s,sol,sh,0);
  // big pot, a ladder and a measuring pole beside it
  pot51(s,sol,cx,pb,[[0,40],[pb-pt,52]],2,f,[10,20]);
  var mx=cx-f*RR(R,82,92);LY(s,sol,RP(mx-3,pt-170,mx+3,pb),0);var tk=[];for(var y=pt-166;y<pb;y+=10)tk.push([mx-3,y],[mx-9,y],[mx-3,y]);LS(s,sol,tk);
  ladder(s,[cx+f*70,pb],[cx+f*86,pt-120],12,9);
  // glasshouse frame: tall panes with an arched roof
  var bg=[];for(var x=14;x<296;x+=36)bg.push([[x,4],[x,pb]]);for(var y2=30;y2<pb;y2+=40)bg.push([[4,y2],[296,y2]]);bg.push(arc(150,120,146,116,PI,TAU));bg.push([[4,pb],[296,pb]]);H(bg,RP(4,pb,296,196),3,f*20);behind(s,bg,sol);return s;});

S('Flame tree in bloom',['Scarlet Umbrella','December Fire','Shade on the Red Dirt','Pods Like Swords','Crown in Flower'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,160,166),cx=150+f*RR(R,-14,10),cy=RR(R,62,70),rx=RR(R,118,128),ry=RR(R,30,36);
  // flower clusters on top of the wide crown, long pods hanging below it
  for(var i=0;i<RI(R,7,9);i++){var a=PI+0.15+i*(PI-0.3)/8,px=cx+Math.cos(a)*rx*RR(R,0.7,0.95),py=cy+Math.sin(a)*ry*RR(R,0.6,0.95);var fl=scallop(px,py,RR(R,9,12),RR(R,6,8),6,0.25);fl.pop();LY(s,sol,fl,2.4,R()*180);}
  for(var j=0;j<RI(R,5,7);j++){var px2=cx+RR(R,-rx*0.8,rx*0.8),py2=cy+ry*0.6;LY(s,sol,strip45([px2,py2],[px2+RR(R,-6,6),py2+RR(R,28,40)],2.4,2),1,90);}
  var cr=scallop(cx,cy,rx,ry,RI(R,16,20),0.07);cr.pop();var lv=[];for(var k=0;k<3;k++)lv.push(wave(cx-rx,cx+rx,cy-ry*0.4+k*ry*0.4,1.6,5,k));clipIn(s,[serp(lv)],cr,sol.slice());
  shY(s,sol,cr,cy+ry*0.35,cy+ry+1,2.8,f*20);LY(s,sol,cr,0);
  // trunk dividing into spreading limbs, shadow pool on the ground
  var tb=[cx-f*6,gy];var limbs=[[[cx,gy],[cx-f*4,gy-50],[cx-rx*0.5,cy+10]],[[cx,gy],[cx+f*2,gy-56],[cx+rx*0.45,cy+12]],[[cx,gy-40],[cx+f*6,cy+30],[cx+f*10,cy+8]]];
  LY(s,sol,[[cx-10,gy],[cx-6,cy+ry*0.5],[cx+6,cy+ry*0.5],[cx+12,gy]],1.8,90);[[cx-6,gy-40,cx-rx*0.5,cy+ry*0.6],[cx+6,gy-46,cx+rx*0.45,cy+ry*0.6]].forEach(function(q){LY(s,sol,strip45([q[0],q[1]],[q[2],q[3]],5,2.4),1.8,90);});LY(s,sol,EP(cx,gy+10,rx*0.8,9),0);
  // savanna, a bench under the tree, distant hills
  var bx=cx+f*RR(R,40,60);LY(s,sol,RP(bx-20,gy-8,bx+20,gy-4),0);[bx-16,bx+14].forEach(function(x){LY(s,sol,RP(x,gy-4,x+2,gy+4),0);});
  out46(s,sol,R,gy,[]);return s;});

S('Torch ginger flower',['Wax Cone on a Spear','Rose of Porcelain','Rain Forest Bloom','Pink Torch, Green Spears','Bract by Bract'],function(R){
  var s=[],sol=[],f=f51(R),cx=150+f*RR(R,-14,0),cy=RR(R,58,66);
  // the cone of waxy bracts: layered rows of rounded petals from the tip outward, a few flared lower bracts
  var rows2=[[7,8],[13,14],[19,20],[25,26]];rows2.forEach(function(rw,i){var y=cy-24+i*9,n=Math.round(rw[0]/3)+2;for(var k=0;k<n;k++){var x=cx-rw[0]+k*2*rw[0]/(n-1);LY(s,sol,arc(x,y,rw[0]/n+2,7,0,PI).concat([[x-rw[0]/n-2,y]]),i%2?0:1,90);}});
  for(var j=0;j<6;j++){var a=PI*0.15+j*PI*0.7/5,p0=[cx+Math.cos(a)*14,cy+22],p1=[cx+Math.cos(a)*56,cy+22+Math.sin(a)*30];LY(s,sol,lens(p0,p1,9),0,a*57);}
  LY(s,sol,EP(cx,cy+18,34,12),0);
  // tall stalk down to the ground, giant leaves on canes either side
  LY(s,sol,strip45([cx,cy+26],[cx+f*6,196],2.6,3.4),1,90);
  for(var i=0;i<2;i++){var bx=cx+(i%2?1:-1)*RR(R,70,100),bt=RR(R,30,60);LY(s,sol,strip45([bx,196],[bx,bt],2,1.4),0);[-1,1].forEach(function(d){var q=[bx,bt+RR(R,20,50)];leaf46(s,sol,q,[q[0]+d*RR(R,40,56),q[1]+RR(R,-30,10)],12,1.8);});}
  out46(s,sol,R,186,[]);return s;});

S('Earthstar fungi in leaf litter',['Star Opens in the Rain','Puff of Spores','Rays Bent Back','Autumn Floor','Little Bellows'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,62,70);
  // two or three earthstars: rays split around a round spore sac with a beaked pore
  var n=RI(R,2,3);for(var i=0;i<n;i++){var cx=60+i*(180/(n-1||1))+RR(R,-10,10),sz=RR(R,40,48)*(i===1?1.15:0.8),cy=gy+78+(i%2)*16;
    LY(s,sol,[[cx-3,cy-sz*0.62],[cx,cy-sz*0.82],[cx+3,cy-sz*0.62]],0);var sac=EP(cx,cy-sz*0.35,sz*0.38,sz*0.32);clipIn(s,[hatch(sac,1.4,f*40)],[[cx+f*sz*0.05,cy-sz*0.7],[cx+f*sz*0.4,cy-sz*0.4],[cx+f*sz*0.05,cy]],sol.slice());LY(s,sol,sac,0);
    LY(s,sol,EP(cx,cy-sz*0.08,sz*0.46,sz*0.12),0);
    var nr=RI(R,6,8);for(var k=0;k<nr;k++){var a=k*TAU/nr+0.2,tip=[cx+Math.cos(a)*sz*1.1,cy+Math.sin(a)*sz*0.32],P=[[cx+Math.cos(a-0.32)*sz*0.42,cy+Math.sin(a-0.32)*sz*0.12],tip,[cx+Math.cos(a+0.32)*sz*0.42,cy+Math.sin(a+0.32)*sz*0.12]];LY(s,sol,P,Math.sin(a)>0?1.6:0,a*57);}}
  // fallen leaves, twigs, acorn caps
  for(var j=0;j<RI(R,6,8);j++){var lx=RR(R,10,290),lyy=RR(R,gy+20,192),a2=R()*PI;leaf46(s,sol,[lx,lyy],[lx+Math.cos(a2)*RR(R,20,28),lyy+Math.sin(a2)*8],7,j%2?2:0);}
  for(var q=0;q<2;q++){var t0=[RR(R,10,140),RR(R,gy+10,gy+24)];LY(s,sol,strip45(t0,[t0[0]+RR(R,60,120),t0[1]+RR(R,-6,6)],1.6,1.2),0);}
  // moss bank and trunks behind
  var bg=[];for(var tq=0;tq<2;tq++){var tx=RR(R,20,280);bg.push([[tx,gy],[tx+4,4]]);bg.push([[tx+22,gy],[tx+18,4]]);}gnd(bg,R,gy,RR(R,4.6,5.4));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Zinnias in a jug',['Late Summer Colors','Cut from the Border','Stoneware and Petals','Kitchen Table Bouquet','Six Heads, One Jug'],function(R){
  var s=[],sol=[],f=f51(R),ty=RR(R,150,156),cx=150-f*RR(R,6,18),b=ty+8;
  // flower heads at different heights, facing a little different ways
  var n=RI(R,4,6),heads=[];for(var i=0;i<n;i++){var a=-PI/2+(i-(n-1)/2)*0.32,L=RR(R,74,100),h=[cx+Math.cos(a)*L*1.05,b-58+Math.sin(a)*L*0.75];heads.push(h);}
  heads.forEach(function(h,i){head51(s,sol,h[0],h[1],RR(R,16,20),RR(R,0.75,1),RI(R,7,8),1.1);});
  heads.forEach(function(h){LS(s,sol,curve([[cx,b-60],[lerp([cx,b-60],h,0.5)[0]+RR(R,-6,6),lerp([cx,b-60],h,0.5)[1]],h],5));});
  for(var j=0;j<4;j++){var h2=heads[j%heads.length],q=lerp([cx,b-60],h2,0.5);lf(s,sol,q,[q[0]+(q[0]<cx?-1:1)*20,q[1]+6],5,0);}
  // stoneware jug with handle and glaze drips
  var prof=[[0,24],[10,28],[30,30],[46,22],[56,16],[62,18]];LS(s,sol,arc(cx,b-62,18,4,0,TAU));
  var dr=[];for(var k=0;k<6;k++){var x=cx-20+k*8;dr.push([x,b-48],[x+2,b-48+RR(R,6,14)],[x+4,b-48]);}LS(s,sol,dr);
  pot51(s,sol,cx,b,prof,1.8,f,[8,46],0.22);limb(s,sol,[[cx-f*20,b-52],[cx-f*44,b-48],[cx-f*40,b-20],[cx-f*26,b-14]],3.4,3,0,0);
  // fallen petals and scissors on the table
  for(var p=0;p<3;p++){var px=cx+f*RR(R,50,90),py=ty+RR(R,4,10);LY(s,sol,lens([px,py],[px+6,py+2],2),0);}
  var sx=cx+f*RR(R,100,116);LY(s,sol,EP(sx-6,ty+6,5,3),0);LY(s,sol,EP(sx+6,ty+8,5,3),0);LY(s,sol,[[sx,ty+4],[sx-f*36,ty-2],[sx,ty+8]],0);
  wallT(s,R,ty+4,sol);return s;});

S('Hailstorm over wheat fields',['Ice Before Harvest','The Sky Turns Green','White Curtain Coming','Farmhouse Under Cloud','Ten Minutes of Hail'],function(R){
  var s=[],sol=[],f=f51(R),gy=RR(R,122,128);
  // towering cloud with a flat dark base, hail falling as dense slanting zigzags beneath it
  var cb=RR(R,58,66),cl=[];var x=4;var pts=[[4,cb]];while(x<296){var w=RR(R,30,50);pts.push([x+w/2,cb-RR(R,30,54)]);x+=w;pts.push([Math.min(296,x),cb-RR(R,10,22)]);}pts.push([296,cb]);
  var cloud=curve(pts,6);cloud.push([296,cb]);var cP=cloud.concat([[4,cb]]);var cbands=[];for(var k=0;k<3;k++)cbands.push(curve(pts.map(function(p){return [p[0],cb-(cb-p[1])*(0.75-k*0.22)];}),6));
  clipIn(s,cbands.concat([hatch(RP(4,cb-12,296,cb),1.8,0)]),cP,sol.slice());LY(s,sol,cP,0);
  var x0=150-f*RR(R,110,120),x1=150+f*RR(R,40,60),hz=[],d=1;for(var xx=Math.min(x0,x1);xx<Math.max(x0,x1);xx+=3.2){hz.push(d>0?[xx,cb]:[xx+f*18,gy]);hz.push(d>0?[xx+f*18,gy]:[xx,cb]);d=-d;}LS(s,sol,hz);
  // farmhouse with barn and windbreak, under the storm edge
  var hx=150+f*RR(R,90,110);LY(s,sol,[[hx-22,gy-22],[hx,gy-40],[hx+22,gy-22]],1.6,f*30);win(s,hx-8,gy-18,10,10,0);LY(s,sol,RP(hx-20,gy-22,hx+20,gy),0);
  LY(s,sol,[[hx+f*30,gy-18],[hx+f*44,gy-30],[hx+f*58,gy-18]],1.6,f*30);LY(s,sol,RP(hx+f*30-(f<0?28:0),gy-18,hx+f*30+(f>0?28:0),gy),0);
  for(var t=0;t<4;t++)pineT(s,hx-f*(40+t*12),gy,0.7,0);
  // wheat in rows of ears toward the viewer, fence posts
  var wr=[];for(var r=0;r<4;r++){var y=gy+16+r*r*6+r*6,h=6+r*4,st=4+r*2;var row=[[4,y]];for(var xw=4;xw<296;xw+=st){row.push([xw+st*0.3,y-h],[xw+st*0.5,y-h-3],[xw+st*0.7,y-h],[xw+st,y]);}wr.push(row);}wr.forEach(function(r2){LS(s,sol,r2);});
  var bg=[];furrows(bg,R,gy,RI(R,16,22));bg.push(comb(4,296,gy+2,8,24));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

// ---- batch 51 master: an interior with no sky (type 1): a sail loft ----
MASTER={name:'Sail loft with a mainsail on the floor',titles:['Canvas Across the Boards','The Long Room Upstairs','Seams by Lamplight','Palm, Needle and Twine','A Mainsail Taking Shape','Light Through the Loft'],build:function(R){
  var s=[],sol=[],f=f51(R),vx=150+f*RR(R,10,26),bwT=RR(R,30,36),bwB=RR(R,116,122),bx0=vx-RR(R,70,78),bx1=vx+RR(R,70,78);
  // floor point: u across (-1..1), v depth (0 front .. 1 back wall)
  function P(u,v){var y=196-(196-bwB)*v,hw=150*(1-v)+((bx1-bx0)/2)*v,c=150*(1-v)+vx*v;return [c+u*hw,y];}
  // ---- front left: the sailmaker's bench with fids, a palm, twine and beeswax ----
  var bl=f>0?14:186,bt=RR(R,164,168);var seat=RP(bl,bt,bl+100,bt+8);
  for(var i=0;i<4;i++){var fx=bl+18+i*12,h=RR(R,14,24);LY(s,sol,[[fx-2.4,bt],[fx,bt-h],[fx+2.4,bt]],1,90);}
  LY(s,sol,EP(bl+74,bt-6,8,6),1.2,30);LS(s,sol,spiral(bl+74,bt-6,1,5,2,0));
  LY(s,sol,[[bl+86,bt-2],[bl+90,bt-12],[bl+98,bt-12],[bl+96,bt-2]],1.4,0);LY(s,sol,blob([[bl+60,bt-2],[bl+64,bt-10],[bl+72,bt-12],[bl+70,bt-2]],3),0);
  LY(s,sol,seat,1.6,0);[bl+8,bl+88].forEach(function(x){LY(s,sol,[[x,bt+8],[x+6,bt+8],[x+8,196],[x-2,196]],1.6,90);});LY(s,sol,RP(bl,bt+8,bl+100,bt+11),0);
  // ---- front right: a coil of rope and a bucket of tar ----
  var cx=f>0?236:64,cy=RR(R,178,184);LS(s,sol,spiral(cx,cy,3,26,5,0).map(function(p){return [p[0],cy+(p[1]-cy)*0.4];}));LY(s,sol,EP(cx,cy,27,11),0);
  var kx=cx+(f>0?-46:46);LY(s,sol,EP(kx,cy-22,11,3.2),0);LS(s,sol,arc(kx,cy-30,11,10,PI,TAU));cyl50(s,sol,kx,cy,11,22,1.4,f,5);
  // ---- bolts of canvas stacked against the right wall, ends showing ----
  var sx=f>0?262:38;for(var r=0;r<3;r++)for(var c2=0;c2<3-r;c2++){var ex=sx+(f>0?-1:1)*(c2*17+r*8),ey=150-r*15;logEnd(s,sol,ex,ey,8.5,7.5);}
  // ---- the mainsail spread out on the floor: panels, bolt rope, cringles, reef band ----
  var QA=P(-0.78+0.1*(f<0),0.12),QB=P(0.72,0.2),QC=P(-0.12*f,0.86);if(f<0){var tmp=QA;QA=QB;QB=tmp;}
  var sail=[QA,QB,QC],n=RI(R,9,11),pn=[];for(var k=1;k<n;k++){var a=lerp(QA,QC,k/n),b=lerp(QB,QC,k/n);pn.push([a,b]);}
  var rf=[];var ra=lerp(QA,QC,0.22),rb=lerp(QB,QC,0.22);for(var t=0.08;t<0.95;t+=0.07){var q=lerp(ra,rb,t);rf.push([q[0],q[1]-3],[q[0],q[1]+3],[q[0]+1,q[1]]);}
  [QA,QB,QC].forEach(function(p){LS(s,sol,circle(p[0],p[1],3.2));});LS(s,sol,[ra,rb]);LS(s,sol,rf);
  var board=[];var h1=lerp(QA,QB,0.5);LY(s,sol,RP(h1[0]-12,h1[1]-4,h1[0]+12,h1[1]+2),1,0);
  clipIn(s,[serp(pn)],sail,sol.slice());var inner=[lerp(QA,lerp(QB,QC,0.5),0.04),lerp(QB,lerp(QA,QC,0.5),0.04),lerp(QC,lerp(QA,QB,0.5),0.04)];LS(s,sol,poly(inner));LY(s,sol,sail,0);
  // ---- a jib hanging from a beam on the far side, folds hatched ----
  var hx0=f>0?40:186,hx1=hx0+74,hy=RR(R,54,60);var hang=[[hx0,hy]].concat([[hx1,hy]]).concat(curve([[hx1,hy],[hx1+4,hy+34],[hx1-6,hy+62]],5)).concat(curve([[hx1-6,hy+62],[hx0+40,hy+54],[hx0+8,hy+70]],6)).concat([[hx0+2,hy+30]]);
  var fl=[];for(var j=0;j<5;j++){var x=hx0+10+j*14;fl.push([[x,hy+2],[x+RR(R,-4,4),hy+60]]);}clipIn(s,fl.concat([hatch(RP(hx0,hy,hx0+20,hy+80),1.8,90)]),hang,sol.slice());LY(s,sol,hang,0);
  LY(s,sol,RP(hx0-6,hy-5,hx1+8,hy),1.2,0);LS(s,sol,[[hx0-4,hy-5],[hx0-4,hy-30]]);LS(s,sol,[[hx1+6,hy-5],[hx1+6,hy-30]]);
  // ---- roof trusses receding toward the back wall ----
  [0.2,0.45,0.7].forEach(function(t2){var xl=4+(bx0-4)*t2,xr=296-(296-bx1)*t2,yt=4+(bwT-4)*t2,cxt=150+(vx-150)*t2,tie=yt+RR(R,22,26)*(1-t2*0.6),apex=Math.max(5,yt-4);
    var w=2.4*(1-t2*0.5);LY(s,sol,strip45([xl,tie],[xr,tie],w,w),1,0);LY(s,sol,strip45([cxt,tie],[cxt,apex],w,w),1,90);
    LS(s,sol,[[xl+12,tie],[cxt,apex]]);LS(s,sol,[[xr-12,tie],[cxt,apex]]);LS(s,sol,[[cxt,tie-(tie-apex)*0.4],[(xl+cxt)/2,tie]]);LS(s,sol,[[cxt,tie-(tie-apex)*0.4],[(xr+cxt)/2,tie]]);});
  // ---- back wall: tall windows with panes, light falling across the floor ----
  var nw=3,ww=RR(R,18,22);for(var q2=0;q2<nw;q2++){var wx=bx0+(bx1-bx0)*(q2+0.5)/nw,wt=bwT+10,wb=bwB-16;var W=archP(wx,wb,ww/2,wb-wt-ww/2);
    LS(s,sol,[[wx,wt-ww/2],[wx,wb]]);var pr=[];for(var y=wt+6;y<wb;y+=10)pr.push([[wx-ww/2,y],[wx+ww/2,y]]);LS(s,sol,serp(pr));LY(s,sol,W,0);LY(s,sol,RP(wx-ww/2-3,wb,wx+ww/2+3,wb+3),0);
    // light shaft from the window onto the floor
    var sh=[[wx-ww/2,wb+3],[wx+ww/2,wb+3],[wx+ww/2+f*40+30,196],[wx-ww/2+f*40-30,196]];behind(s,[hatch(sh,6.5,f*-25)],sol);}
  // ---- room: back wall boards, side walls, ceiling boards, floorboards ----
  var bg=[];bg.push(RP(bx0,bwT,bx1,bwB));A(bg,planks(bx0,bwT,bx1,bwB,RR(R,8,10),true));
  var lw=[[4,4],[bx0,bwT],[bx0,bwB],[4,196]],rw=[[296,4],[bx1,bwT],[bx1,bwB],[296,196]];bg.push(poly(lw));bg.push(poly(rw));
  var sw=[];for(var t3=0.1;t3<1;t3+=0.2){var xl2=4+(bx0-4)*t3,xr2=296-(296-bx1)*t3,yt2=4+(bwT-4)*t3,yb2=196-(196-bwB)*t3;sw.push([[xl2,yt2],[xl2,yb2]]);sw.push([[xr2,yt2],[xr2,yb2]]);}A(bg,sw);
  var cl=[],dd=1;for(var u=0;u<=12;u++){var xf=4+u*292/12,xb=bx0+u*(bx1-bx0)/12;cl.push([[xf,4],[xb,bwT]]);}bg.push(serp(cl));
  var fb=[],d2=1;for(var u2=0;u2<=18;u2++){var xf2=4+u2*292/18,xb2=bx0+u2*(bx1-bx0)/18;fb.push([[xb2,bwB],[xf2,196]]);}bg.push(serp(fb));
  for(var m=1;m<=5;m++){var v=Math.pow(m/6,0.8),yy=196-(196-bwB)*v,a2=P(-1,v),b2=P(1,v);bg.push([[a2[0],yy],[b2[0],yy]]);}
  behind(s,bg,sol);return s;}};



var NOTES51="Batch 51 (Dec 31). Review of Dec 29-30 plays: strongest were the caravel, morpho on a leaf, packhorse bridge, tongkonan, palafitos, Musgum huts, churchkhela, bakfiets and balafon. Weak: gelada and sifaka figures lumpy, velvet worm and dumbo octopus odd, penitentes a scribble, pancake ice flat, jack-in-the-pulpit muddled, Jacob's ladder unreadable; drinking horn and couscoussier fine but plain. Lessons kept: one line, extras touching; LY front to back; clipIn/shX BEFORE the LY of the same shape; never pre-alternate rows that go into serp() (it reverses every other row itself, double reversal draws crossing diagonals); forestBG and out46 already call the sky, do not add another; scenes that fill the screen with rings (stepwell from above) read abstract; side-on animals read best standing or perched; search history.json by keyword, it is very full. Daily Super Sketch: Sail loft with a mainsail on the floor (type 1, interior, no sky: roof trusses, arched windows with light shafts, bench with fids, canvas bolts, rope coil); previous two were Billabong under river gums (type 4) and Woodland floor (type 2).";

NOTES51=(typeof NOTES51!=="undefined"?NOTES51:"");
return {number:51,startedOn:"2026-12-31",notes:NOTES51,master:MASTER,subjects:SUBJ};
})();
