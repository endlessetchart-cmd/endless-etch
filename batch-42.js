// Endless Etch — batch 42. 48 subjects for 2026-12-22 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

S('Orange pomander with cloves',['Studded for the Season','Cloves in Rows','Ribbon and Spice','Hung by the Door','Winter Orange'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-14,14),ty=RR(R,166,172),r=RR(R,40,46),cy=ty-r-RR(R,2,4);
  // the ribbon: two bands crossing on top, bow and hanging loop
  var top=[cx,cy-r];LS(s,sol,[top,[cx+f*2,cy-r-26],[cx+f*12,cy-r-60]]);
  LY(s,sol,EP(cx-9,cy-r-5,9,5),0);LY(s,sol,EP(cx+9,cy-r-5,9,5),0);LY(s,sol,EP(cx,cy-r-4,3.5,3.5),1,0);
  LS(s,sol,[[cx-3,cy-r-2],[cx-12,cy-r+14]]);LS(s,sol,[[cx+3,cy-r-2],[cx+13,cy-r+15]]);
  var bw=4,band1=[[cx-bw,cy-r]].concat(arc(cx,cy,bw*0.2+0.01,r,-PI/2,PI/2).map(function(p){return [p[0]-bw,p[1]];}));
  var vb=[];for(var t=-1;t<=1;t+=2){vb.push(arc(cx+t*bw,cy,0.01,r*0.995,-PI/2,PI/2));}
  var hb=arc(cx,cy,r,r*0.16,0,PI),hb2=arc(cx,cy+bw*2,r*0.99,r*0.16,0,PI);
  // cloves in latitude rows, clipped to the orange minus the ribbon
  var O=EP(cx,cy,r,r),rib=[RP(cx-bw,cy-r,cx+bw,cy+r),[[cx-r,cy],[cx+r,cy]].concat(arc(cx,cy+bw*2,r,r*0.16,0,PI).reverse()).concat(arc(cx,cy,r,r*0.16,0,PI))];
  var cl=[],d=1;for(var y=cy-r+6;y<cy+r-4;y+=RR(R,7.5,8.5)){var hw=Math.sqrt(Math.max(0,r*r-(y-cy)*(y-cy)))*0.94,row=dia42(cx-hw,cx+hw,y,RR(R,8,9.5),1.8,R);if(d<0)row.reverse();cl.push(row);d=-d;}
  clipIn(s,cl,O,sol.slice().concat(rib));
  A(s,vb);s.push(hb);s.push(hb2);
  shadeE(s,cx,cy,r,r,2.2,f*40,f,0.35);
  LY(s,sol,O,0);
  // a second smaller pomander and cinnamon sticks, a saucer
  var x2=cx-f*RR(R,82,92),r2=RR(R,20,24),y2=ty-r2-1;var O2=EP(x2,y2,r2,r2);
  var c2=[];for(var yy=y2-r2+5;yy<y2+r2-3;yy+=7){var h2=Math.sqrt(Math.max(0,r2*r2-(yy-y2)*(yy-y2)))*0.9;c2.push(dia42(x2-h2,x2+h2,yy,8,1.6,R));}
  clipIn(s,c2,O2,sol.slice());shadeE(s,x2,y2,r2,r2,2.2,40,f,0.4);LY(s,sol,O2,0);
  var sx=cx+f*RR(R,70,80);for(var k=0;k<3;k++){var y3=ty-4-k*5.5,P=rot(RP(sx-22,y3-2.5,sx+22,y3+2.5),sx,y3,f*0.05*(k-1));LY(s,sol,P,1.1,0);LY(s,sol,EP(sx+22,y3,1.6,2.6),0);}
  LY(s,sol,EP(cx,ty-1,r*1.05,5),0);
  wallT(s,R,ty,sol);return s;});

S('Wassail bowl with apples',['Waes Hael','Spiced and Steaming','Toast for the Orchard','Twelfth Night Bowl','Cider, Clove, Apple'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-12,12),ty=RR(R,168,174),rim=RR(R,92,100),w=RR(R,66,72);
  // ladle handle out of the bowl, steam
  LY(s,sol,tube([[cx+f*18,rim-2],[cx+f*70,rim-44]],function(u){return 2.4-u*0.8;}).P,0);
  for(var k=0;k<3;k++)LS(s,sol,steam(cx-30+k*28,rim-6,RR(R,26,36),k));
  // baked apples floating
  for(var i=0;i<4;i++){var ax=cx-w*0.6+i*w*0.4+RR(R,-4,4),ay=rim+RR(R,-1.5,2.5);var Ap=arc(ax,ay,9,8,PI,TAU);LY(s,sol,Ap.concat([[ax+9,ay]]),0);LS(s,sol,[[ax,ay-8],[ax+1,ay-12]]);}
  var liq=EP(cx,rim,w-4,9);LY(s,sol,liq,1.6,f*8);LY(s,sol,EP(cx,rim,w,12),0);
  // bowl body with bands, foot
  var body=[[cx-w,rim]].concat(cubic([cx-w,rim],[cx-w,rim+34],[cx-24,rim+46],[cx-18,rim+48],12).slice(1)).concat([[cx+18,rim+48]]).concat(cubic([cx+18,rim+48],[cx+24,rim+46],[cx+w,rim+34],[cx+w,rim],12).slice(1));
  var det=[];det.push(wave(cx-w+3,cx+w-3,rim+9,2,14,0));var zg=[];for(var x=cx-w+8,j=0;x<cx+w-8;x+=7,j++)zg.push([x,rim+(j%2?16:24)]);det.push(zg);det.push(hatch(body.map(function(p){return p;}).filter(function(p){return f>0?p[0]>cx+w*0.35:p[0]<cx-w*0.35;}).concat([[cx+f*w*0.3,rim+40]]),2,f*75));
  clipIn(s,det,body,sol.slice());LY(s,sol,body,0);
  var foot=[[cx-16,rim+48],[cx+16,rim+48],[cx+26,ty],[cx-26,ty]];LY(s,sol,foot,1.8,90);
  // holly ring and apples round the foot
  for(var h=0;h<6;h++){var hx=cx-w-10+h*(2*w+20)/5;hollyS(s,sol,R,[hx,ty-3],-PI/2+RR(R,-0.5,0.5),RR(R,13,16));LY(s,sol,EP(hx,ty-4,2.6,2.6),1,0);}
  [cx-f*(w+40),cx+f*(w+34)].forEach(function(x,i){var r=RR(R,13,16),y=ty-r;LY(s,sol,EP(x,y,r,r*0.9),0);LS(s,sol,[[x,y-r*0.9],[x+2,y-r-5]]);shadeE(s,x,y,r,r*0.9,1.8,40,f,0.4);});
  wallT(s,R,ty,sol);return s;});

S('Jar of pickled onions',['Sharp and Pearly','Vinegar Moons','Larder Shelf','Brined Since Autumn','Cloth on the Lid'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-18,18),ty=RR(R,166,172),jw=RR(R,38,42),jh=RR(R,100,108),top=ty-jh;
  // gingham cover tied with string
  var cov=[[cx-jw-4,top+4]];for(var i=0;i<=10;i++){var x=cx-jw-8+i*(2*jw+16)/10;cov.push([x,top+12+(i%2?6:0)]);}cov.push([cx+jw+4,top+4]);cov=cov.concat(arc(cx,top+2,jw+4,10,0,-PI).slice(1));
  var gc=[];H(gc,cov,4.5,0);H(gc,cov,4.5,90);clipIn(s,gc,cov,sol.slice());LY(s,sol,cov,0);
  LS(s,sol,[[cx-jw-1,top+8],[cx+jw+1,top+8]]);LS(s,sol,[[cx+f*jw,top+8],[cx+f*(jw+10),top+20]]);LS(s,sol,[[cx+f*jw,top+8],[cx+f*(jw+4),top+22]]);
  // label
  var L=RP(cx-24,top+48,cx+24,top+68);LY(s,sol,L,0);behind(s,[[[cx-16,top+55],[cx+16,top+55]],[[cx-12,top+61],[cx+12,top+61]]],sol.slice(0,-1));
  // onions packed inside
  var jar=[[cx-jw+5,top+12],[cx-jw,top+20],[cx-jw,ty-6]].concat(arc(cx-jw+6,ty-6,6,6,PI,PI/2).slice(1)).concat(arc(cx+jw-6,ty-6,6,6,PI/2,0)).concat([[cx+jw,top+20],[cx+jw-5,top+12]]);
  var on=[];for(var y=ty-12;y>top+24;y-=RR(R,15,17)){for(var x=cx-jw+11+RR(R,0,4);x<cx+jw-8;x+=RR(R,17,20)){var r=RR(R,7,8.5);on.push(circle(x,y,r));on.push([[x-2,y-r+1],[x,y-r-2.5],[x+2,y-r+1]]);on.push(arc(x,y,r*0.6,r,-PI/2+0.4,PI/2-0.4));}}
  clipIn(s,on,jar,sol.slice());
  var vin=[];for(var y2=top+26;y2<ty-4;y2+=11)vin.push([[cx+f*(jw-8),y2],[cx+f*(jw-3),y2+6]]);clipIn(s,vin,jar,sol.slice());
  LY(s,sol,jar,0);LS(s,sol,[[cx-jw+3,top+24],[cx+jw-3,top+24]]);
  // loose onions and a fork on the board
  var ox=cx+f*RR(R,66,76);for(var k=0;k<3;k++){var x2=ox+f*k*16,r2=RR(R,7,8),y3=ty-r2-(k===1?10:0);LY(s,sol,EP(x2,y3,r2,r2),0);LS(s,sol,[[x2,y3-r2],[x2+1,y3-r2-3]]);shadeE(s,x2,y3,r2,r2,1.4,30,f,0.4);}
  var fx=cx-f*RR(R,60,70);LY(s,sol,rot(RP(fx-28,ty-3,fx+10,ty),fx,ty,0),0);LS(s,sol,comb(fx+10,fx+26,ty-1.5,0.01,4));LS(s,sol,zz(fx+10,fx+26,ty-3,ty,4));
  board42(s,sol,cx-110,cx+110,ty,6);
  wallT(s,R,ty,sol);return s;});

S('Piping bag and cupcakes',['Swirl, Lift, Next','Iced in a Row','Star Nozzle','Twelve for the Party','Sugar and Steady Hands'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,168,174),xs=[150-f*72,150,150+f*72].map(function(x){return x+RR(R,-4,4);});
  // the piping bag squeezing onto the middle cake
  var tip=[xs[1]+f*4,ty-82],bag=[[tip[0]-3,tip[1]-6],[tip[0]+3,tip[1]-6],[tip[0]+f*58+16,tip[1]-80],[tip[0]+f*58-16,tip[1]-92]];
  var nz=[[tip[0]-4,tip[1]-6],[tip[0]+4,tip[1]-6],[tip[0]+2,tip[1]],[tip[0]-2,tip[1]]];LY(s,sol,nz,0);
  var tw=[tip[0]+f*58,tip[1]-86];LS(s,sol,[[tw[0]+f*4,tw[1]-2],[tw[0]+f*18,tw[1]-14],[tw[0]+f*14,tw[1]-4]]);
  LY(s,sol,bag,0);clipIn(s,[hatch(bag,2.6,f*45)],bag,sol.slice(0,-1));
  xs.forEach(function(x,i){var w=RR(R,24,27),ch=RR(R,24,28),b=ty-ch;
    if(i===0){LY(s,sol,EP(x+3,b-36,5,5),1.2,0);LS(s,sol,[[x+3,b-41],[x+8,b-50]]);}
    var fr=swirl42(x,b,w+4,i===1?26:RR(R,30,36),i===1?4:6);var FR=[[x-w-4,b]].concat(arc(x,b,w+4,6,PI,0).reverse()).concat(cubic([x+w+4,b],[x+w,b-26],[x+6,b-34],[x,b-(i===1?28:38)],10).slice(1)).concat(cubic([x,b-(i===1?28:38)],[x-6,b-34],[x-w,b-26],[x-w-4,b],10).slice(1));
    clipIn(s,[fr],FR,sol.slice());LY(s,sol,FR,0);
    var C=[[x-w,b],[x+w,b],[x+w*0.8,ty],[x-w*0.8,ty]];clipIn(s,[zz(x-w,x+w,b,ty,3.4)],C,sol.slice());LY(s,sol,C,0);});
  // sprinkle bowl and spatula
  var bx=150-f*RR(R,120,128);LY(s,sol,[[bx-18,ty-14]].concat(arc(bx,ty-14,18,14,PI,0).reverse()).concat([[bx+18,ty-14]]),0);LY(s,sol,EP(bx,ty-14,18,4),0);behind(s,[dia42(bx-14,bx+14,ty-15,5,1.2,R)],sol.slice(0,-1));
  plateS(s,sol,150,ty+2,140);
  wallT(s,R,ty,sol);return s;});

S('Hand-crank ice cream maker',['Turn Until It Stiffens','Rock Salt and Ice','Sunday Churn','Twenty Minutes of Cranking','Wooden Bucket, Cold Hands'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-26,-6)*f,ty=RR(R,168,174),bw=RR(R,40,44),bh=RR(R,82,90),top=ty-bh;
  // crank and gear frame on top
  var fr=[[cx-bw-2,top-2],[cx-bw-2,top-18],[cx+bw+2,top-18],[cx+bw+2,top-2]];LY(s,sol,fr,1.4,0);
  var gx=cx-f*8;LY(s,sol,EP(gx,top-28,11,11),0);behind(s,[circle(gx,top-28,6)],sol.slice(0,-1));
  var arm=[[gx,top-28],[gx+f*30,top-52]];LY(s,sol,tube(arm,function(){return 2;}).P,0);LY(s,sol,RP(gx+f*30-3,top-70,gx+f*30+3,top-50),1,90);
  LS(s,sol,spiky(gx,top-28,11,2.5,12,R));
  // ice chunks heaped at the rim
  for(var i=0;i<6;i++){var x=cx-bw+6+i*(2*bw-12)/5;LY(s,sol,poly([[x-7,top+1],[x-4,top-7],[x+4,top-8],[x+7,top+1]]),0);}
  // the bucket: staves and iron hoops
  var B=[[cx-bw,top],[cx+bw,top],[cx+bw*0.86,ty],[cx-bw*0.86,ty]];
  var det=[boardsC(cx,bw*0.93,top,ty,9)];[0.18,0.82].forEach(function(t){var y=top+bh*t,w=bw-(bw*0.14)*t;det.push(rows(cx-w,cx+w,y-2,y+2.5,1.5));});
  det.push(hatch([[cx+f*bw*0.5,top],[cx+f*bw,top],[cx+f*bw*0.86,ty],[cx+f*bw*0.45,ty]],2.4,f*80));
  clipIn(s,det,B,sol.slice());LY(s,sol,B,0);
  // salt sack and a bowl of scoops
  var sx=cx-f*RR(R,82,90),sk=[[sx-20,ty],[sx-22,ty-34],[sx-14,ty-42],[sx+14,ty-42],[sx+22,ty-34],[sx+20,ty]];LY(s,sol,sk,0);behind(s,[[[sx-14,ty-36],[sx+14,ty-36]],RP(sx-10,ty-28,sx+10,ty-14)],sol.slice(0,-1));
  var qx=cx+f*RR(R,90,100);for(var k=0;k<3;k++){var c=[qx-10+k*10,ty-24-(k===1?7:0)];LY(s,sol,arc(c[0],c[1],9,8,PI,TAU).concat([[c[0]+9,c[1]]]),0);}
  LY(s,sol,[[qx-22,ty-24]].concat(arc(qx,ty-24,22,22,PI,0).reverse().filter(function(p){return p[1]<=ty;})).concat([[qx+22,ty-24]]),1.8,90);
  wallT(s,R,ty,sol);return s;});

S('Butter dish and knife',['Soft by Breakfast','Curl on the Blade','Lid Set Aside','Salted, Unsalted','Morning Table'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-10,10),ty=RR(R,166,172);
  // knife with a butter curl resting across the dish
  var kx=cx+f*20;LY(s,sol,spiral(kx-f*22,ty-38,0.5,5,1.6,0).concat([[kx-f*22+5,ty-38]]),0);
  LY(s,sol,rot([[kx-34,ty-36],[kx+22,ty-38],[kx+22,ty-33],[kx-34,ty-32]],kx,ty-35,f*0.08),0);
  LY(s,sol,rot(RP(kx+22,ty-38.5,kx+60,ty-32.5),kx,ty-35,f*0.08),1.2,90);
  // butter block with cut corner
  var bw=34,bh=22,bx=cx-6,by=ty-14;var top=[[bx-bw,by-bh],[bx-bw+10,by-bh-8],[bx+bw+10,by-bh-8],[bx+bw,by-bh]];
  var front=[[bx-bw,by-bh],[bx+bw-16,by-bh],[bx+bw-10,by-bh+8],[bx+bw,by-bh+8],[bx+bw,by],[bx-bw,by]];
  LY(s,sol,top,0);behind(s,[[[bx+bw-16,by-bh],[bx+bw-6,by-bh-8]]],sol.slice(0,-1));LY(s,sol,front,0);
  LY(s,sol,[[bx+bw,by-bh],[bx+bw+10,by-bh-8],[bx+bw+10,by-8],[bx+bw,by]],1.6,90);
  behind(s,[[[bx-bw+6,by-12],[bx-bw+18,by-6]],[[bx-6,by-16],[bx+6,by-10]]],sol);
  // dish base
  var D=[[cx-60,ty-14],[cx+60,ty-14],[cx+54,ty],[cx-54,ty]];LY(s,sol,D,0);behind(s,[rows(cx-56,cx+56,ty-10,ty-3,3.5)],sol.slice(0,-1));
  // glass lid set aside
  var lx=cx-f*RR(R,96,104),lw=36;var lid=[[lx-lw,ty]].concat(cubic([lx-lw,ty],[lx-lw,ty-34],[lx+lw,ty-34],[lx+lw,ty],14).slice(1));LY(s,sol,EP(lx,ty-27,5,3),0);LY(s,sol,lid,0);behind(s,[arc(lx-4,ty-8,lw*0.7,16,PI*1.1,PI*1.4),arc(lx-4,ty-8,lw*0.6,12,PI*1.1,PI*1.35)],sol.slice(0,-1));
  // bread board with a loaf end
  var bx2=cx+f*RR(R,98,106);var lf=[[bx2-24,ty-6]].concat(arc(bx2,ty-30,24,24,PI,TAU).slice(1)).concat([[bx2+24,ty-6]]);LY(s,sol,lf,0);behind(s,[spiral(bx2,ty-24,1,14,3,0)],sol.slice(0,-1));
  board42(s,sol,bx2-34,bx2+34,ty-6,6);
  wallT(s,R,ty,sol);return s;});

S('Rice cooker on the counter',['Keep Warm Light','Steam from the Vent','Rice for Four','Paddle and Bowl','Click, Then Wait'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-30,-12)*f,ty=RR(R,168,174),w=RR(R,46,50),h=RR(R,70,76),top=ty-h;
  for(var k=0;k<2;k++)LS(s,sol,steam(cx+f*16+k*6,top-14,RR(R,30,40),k));
  LY(s,sol,RP(cx+f*16-3,top-14,cx+f*16+3,top-8),0);
  var hdl=[[cx-14,top-2],[cx-12,top-9],[cx+12,top-9],[cx+14,top-2]];LY(s,sol,hdl,1.2,0);
  var lid=[[cx-w,top+10]].concat(cubic([cx-w,top+10],[cx-w+4,top-6],[cx+w-4,top-6],[cx+w,top+10],16).slice(1));LY(s,sol,lid,0);
  // front panel with buttons and lights
  var pn=RP(cx-20,top+36,cx+20,top+56);LY(s,sol,pn,0);behind(s,[circle(cx-10,top+46,4),circle(cx+10,top+46,4),[[cx-14,top+40],[cx+14,top+40]]],sol.slice(0,-1));
  var body=[[cx-w,top+10],[cx+w,top+10],[cx+w,ty-8]].concat(arc(cx+w-8,ty-8,8,8,0,PI/2).slice(1)).concat(arc(cx-w+8,ty-8,8,8,PI/2,PI).slice(1));
  clipIn(s,[hatch([[cx+f*w*0.55,top+10],[cx+f*w,top+10],[cx+f*w,ty],[cx+f*w*0.55,ty]],2.2,90),[[cx-w,top+16],[cx+w,top+16]]],body,sol.slice());LY(s,sol,body,0);
  // cord curling off
  LS(s,sol,curve([[cx-f*w,ty-20],[cx-f*(w+14),ty-14],[cx-f*(w+8),ty-4],[cx-f*(w+30),ty-2]],6));
  // bowl of rice with chopsticks, rice paddle
  var bx=cx+f*RR(R,90,98),bw=26;
  LY(s,sol,tube([[bx-f*4,ty-36],[bx+f*30,ty-66]],function(){return 1.2;}).P,0);LY(s,sol,tube([[bx+f*4,ty-36],[bx+f*36,ty-62]],function(){return 1.2;}).P,0);
  var rice=[[bx-bw,ty-30]].concat(scallop(bx,ty-30,bw-1,10,12,0.12).filter(function(p){return p[1]<=ty-30;}));LY(s,sol,rice,0);
  var bowl=[[bx-bw,ty-30],[bx+bw,ty-30]].concat(arc(bx,ty-30,bw,24,0,PI).slice(1));LY(s,sol,bowl,0);clipIn(s,[wave(bx-bw,bx+bw,ty-20,1.6,10,0)],bowl,sol.slice(0,-1));
  var px=cx-f*RR(R,84,92);LY(s,sol,EP(px,ty-6,12,5),0);LY(s,sol,RP(Math.min(px+f*12,px+f*48),ty-8,Math.max(px+f*12,px+f*48),ty-4),0);
  wallT(s,R,ty,sol);return s;});

S('Lotus root slices',['Lace from the Mud','Nine Windows','Cut Crosswise','Crisp and Pale','Rooted in the Pond'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,166,172),bx0=RR(R,22,30),bx1=RR(R,270,278);
  // slices standing and lying, each with a ring of holes
  function slice(cx,cy,rx,ry,n){var O=EP(cx,cy,rx,ry);var holes=[];holes.push(EP(cx,cy,rx*0.16,ry*0.16));for(var i=0;i<n;i++){var a=i/n*TAU+0.3,hx=cx+Math.cos(a)*rx*0.58,hy=cy+Math.sin(a)*ry*0.58;holes.push(EP(hx,hy,rx*0.15,ry*0.15));}
    holes.forEach(function(h){LY(s,sol,h,0);});behind(s,[EP(cx,cy,rx*0.9,ry*0.9).concat([[cx+rx*0.9,cy]])],sol);LY(s,sol,O,0);}
  var xs=[100,140,180].map(function(x){return x+RR(R,-4,4);});
  slice(xs[1],ty-62,30,30,8);slice(xs[0],ty-48,26,26,7);slice(xs[2]+10,ty-44,26,26,8);
  // a whole length of root, segmented, lying behind
  var ry=ty-20,rx0=40,rx1=262;var segs=[];for(var x=rx0;x<rx1;x+=RR(R,64,74)){var xe=Math.min(rx1,x+RR(R,62,70));segs.push([x,xe]);}
  segs.forEach(function(g){var P=[[g[0]+6,ry-14]].concat(arc(g[1]-6,ry,8,14,-PI/2,PI/2).slice(1)).concat(arc(g[0]+6,ry,8,14,PI/2,1.5*PI).slice(1));
    LY(s,sol,P,0);behind(s,[[[g[0]+12,ry+6],[g[1]-12,ry+6]],[[g[0]+20,ry-8],[g[0]+30,ry-8]]],sol.slice(0,-1));LY(s,sol,RP(g[1]-2,ry-6,g[1]+6,ry+6),1.2,90);});
  // the cut end shows holes too
  var ex=segs[segs.length-1][1];behind(s,[circle(ex-4,ry,3),circle(ex-4,ry-7,2),circle(ex-4,ry+7,2)],sol);
  // knife on the board
  knife42(s,sol,f>0?60:240,ty-4,80,f);
  board42(s,sol,bx0,bx1,ty-6,8);
  wallT(s,R,ty+2,sol);return s;});


S('Jackfruit on the trunk',['Fruit from the Bark','Heavier Than a Child','Green and Knobbled','Monsoon Crop','Hanging Low'],function(R){
  var s=[],sol=[],f=sgn(R),tx=150+RR(R,-16,16),gy=RR(R,168,174),tw=RR(R,17,20);
  // fruits hanging straight from the trunk
  var fr=[[tx-f*(tw+20),RR(R,92,104),26,36],[tx+f*(tw+18),RR(R,120,132),22,30],[tx-f*(tw+12),RR(R,40,50),18,24]];
  fr.forEach(function(q){var x=q[0],y=q[1],rx=q[2],ry=q[3];LS(s,sol,[[x+(tx-x)*0.35,y-ry+2],[tx+(x<tx?-tw:tw)*0.9,y-ry-8]]);
    var O=EP(x,y,rx,ry);var b=[];for(var yy=y-ry+4,i=0;yy<y+ry-2;yy+=4.5,i++){var hw=rx*Math.sqrt(Math.max(0,1-Math.pow((yy-y)/ry,2)))*0.95;b.push(bumps(x-hw,x+hw,yy,2,4.2));}
    clipIn(s,b,O,sol.slice());shadeE(s,x,y,rx,ry,2.2,f*30,-f,0.45);LY(s,sol,warty42(O,3,1.5),0);});
  // trunk with bark ridges, leafy crown above
  for(var k=0;k<7;k++){var a=-PI*0.9+k*PI*0.8/6,L=RR(R,38,52),p0=[tx+Math.cos(a)*14,26+Math.sin(a)*6],p1=[p0[0]+Math.cos(a)*L,p0[1]+Math.sin(a)*L*0.5+8];lf(s,sol,p0,p1,RR(R,7,9),2,RR(R,30,70));}
  var T=[[tx-tw-4,gy],[tx-tw,20],[tx+tw,20],[tx+tw+4,gy]];var bk=[],d=1;for(var x=tx-tw+3;x<tx+tw;x+=4.5){var w=[];for(var y=20;y<=gy;y+=6)w.push([x+1.2*Math.sin(y/9+x),y]);if(d<0)w.reverse();A(bk,w);d=-d;}
  clipIn(s,[bk],T,sol.slice());LY(s,sol,T,0);
  LY(s,sol,[[tx-tw-16,gy],[tx-tw-4,gy-10],[tx-tw-4,gy]],0);LY(s,sol,[[tx+tw+18,gy],[tx+tw+4,gy-12],[tx+tw+4,gy]],0);
  // understory: banana leaves and a basket
  var bx=tx+f*RR(R,90,104);LY(s,sol,[[bx-18,gy],[bx-22,gy-26],[bx+22,gy-26],[bx+18,gy]],0);behind(s,[zz(bx-21,bx+21,gy-26,gy,4)],sol.slice(0,-1));
  var bg=[];for(var i=0;i<3;i++){var px=tx-f*RR(R,70,120)+i*f*20;bg.push([[px,gy],[px+RR(R,-4,4),gy-70]]);for(var j=0;j<3;j++){var py=gy-30-j*16;bg.push(lens([px,py],[px+(j%2?-1:1)*RR(R,26,34),py-12],5));}}
  return outdoorG(s,R,sol,gy,bg);});

S('Bitter melon on the vine',['Warty and Bitter','Climbing the Trellis','Gourds Hanging Green','Tendril Hold','Summer Kitchen Garden'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,172,178);
  // three warty fruits hanging from the top wire
  var wy=RR(R,30,36);var xs=[RR(R,74,92),RR(R,140,160),RR(R,206,226)];
  xs.forEach(function(x,i){var L=RR(R,58,78),top=wy+RR(R,6,14),w=RR(R,9,11);var sp=[[x,top],[x+RR(R,-3,3),top+L*0.5],[x+RR(R,-6,6),top+L]];var t=tube(curve(sp,8),function(u){return w*Math.sin(Math.min(1,u*1.2+0.08)*PI*0.9);});
    LS(s,sol,[[x,top],[x+2,wy]]);var rid=[];for(var k=-1;k<=1;k++)rid.push(curve(sp.map(function(p,j){return [p[0]+k*w*0.45*Math.sin((j+0.5)/3*PI),p[1]];}),8));
    clipIn(s,rid,t.P,sol.slice());LY(s,sol,warty42(t.P,2,1.3),0);});
  // yellow flowers and tendrils on the wire
  for(var j=0;j<3;j++){var fx=RR(R,40,260),fy=wy+RR(R,4,10);LY(s,sol,leafStar(fx,fy+6,6,0.3),0);LS(s,sol,[[fx,wy],[fx,fy]]);}
  for(var t2=0;t2<4;t2++){var cx=RR(R,30,270);LS(s,sol,[[cx,wy]].concat(spiral(cx+4,wy+8,6,1,2,PI)));}
  // leaves: deeply lobed, along the wire and down the posts
  for(var i=0;i<6;i++){var lx=28+i*48+RR(R,-8,8),ly=wy-RR(R,6,12);var lv=[];for(var k=0;k<5;k++){var a=-PI/2+(k-2)*0.62,r=k%2?15:21;lv.push([lx+Math.cos(a)*r,ly+Math.sin(a)*r]);lv.push([lx+Math.cos(a+0.31)*8,ly+Math.sin(a+0.31)*8]);}lv.push([lx,ly+6]);LY(s,sol,blob(lv,3),2,RR(R,20,70));LS(s,sol,[[lx,ly+6],[lx,wy]]);}
  // trellis: wire, posts, string mesh
  LY(s,sol,RP(4,wy-1,296,wy+1),0);[14,286].forEach(function(x){LY(s,sol,RP(x-3,wy,x+3,gy),1.4,90);});
  var mesh=[];for(var x=24;x<280;x+=16)mesh.push([[x,wy],[x+(x%32?6:-6),gy]]);behind(s,mesh,sol);
  var bg=[];gnd(bg,R,gy);for(var r=0;r<3;r++){bg.push(tufts(4,296,gy+8+r*7,4,R));}
  return fin(s,R,bg,sol,gy);});

S('Parsnips in a crate',['Sweeter After Frost','Pale and Tapered','Lifted This Morning','Winter Roots','Soil Still On'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-14,14),ty=RR(R,168,174),cw=RR(R,74,80),ch=RR(R,46,52),top=ty-ch;
  function parsnip(p,a,L,w){var tip=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L];var P=lens(p,tip,w).map(function(q,i,arr){return q;});var nx=-Math.sin(a),ny=Math.cos(a),pts=[[p[0]+nx*w,p[1]+ny*w],[tip[0]+nx*0.6,tip[1]+ny*0.6],[tip[0]-nx*0.6,tip[1]-ny*0.6],[p[0]-nx*w,p[1]-ny*w]];
    var top=arc(p[0],p[1],w,w,a+PI/2,a+1.5*PI);var Q=[pts[0],pts[1],pts[2],pts[3]].concat(top.slice(1));var rings=[];for(var t=0.15;t<0.9;t+=RR(R,0.1,0.14)){var c=lerp(p,tip,t),ww=w*(1-t)*0.9;rings.push([[c[0]+nx*ww,c[1]+ny*ww],[c[0]-nx*ww*0.4,c[1]-ny*ww*0.4]]);}
    clipIn(s,rings,Q,sol.slice());LY(s,sol,Q,0);return Q;}
  // two lying in front
  parsnip([cx+f*20,ty-6],f>0?0.06:PI-0.06,RR(R,64,72),8);parsnip([cx-f*52,ty-8],f>0?PI-0.1:0.1,RR(R,56,64),7);
  // crate front: slats with gaps, corner posts
  var C=RP(cx-cw,top,cx+cw,ty);var sl=[];for(var y=top+2;y<ty-4;y+=12){sl.push(RP(cx-cw+6,y,cx+cw-6,y+8));}
  [cx-cw,cx+cw-6].forEach(function(x){LY(s,sol,RP(x,top-4,x+6,ty),1.4,90);});
  sl.forEach(function(P){LY(s,sol,P,0);behind(s,[[[P[0][0]+4,P[0][1]+4],[P[1][0]-4,P[0][1]+4]]],sol.slice(0,-1));});
  // parsnip crowns and leaves sticking up out of the crate
  for(var i=0;i<8;i++){var x=cx-cw+14+i*(2*cw-28)/7,y=top+RR(R,-2,4),w=RR(R,7,9);LY(s,sol,arc(x,y,w,w*0.7,PI,TAU).concat([[x+w,y+4],[x-w,y+4]]),0);
    for(var k=0;k<3;k++){var a=-PI/2+(k-1)*0.45+RR(R,-0.15,0.15),L=RR(R,22,40);LS(s,sol,[[x,y-w*0.6],[x+Math.cos(a)*L*0.6,y-w*0.6+Math.sin(a)*L*0.6],[x+Math.cos(a)*L,y-w*0.6+Math.sin(a)*L]]);LS(s,sol,zz(x+Math.cos(a)*L*0.5-2,x+Math.cos(a)*L*0.5+2,y+Math.sin(a)*L*0.55,y+Math.sin(a)*L*0.9,2));}}
  behind(s,[zz(cx-cw+6,cx+cw-6,top,ty,5)],sol);LY(s,sol,C,0);
  wallT(s,R,ty,sol);return s;});

S('Celeriac on a board',['Ugly, Then Peeled','Knobbled Root','Soup Before Christmas','Root Beard','Under the Rough Skin'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-20,-6)*f,ty=RR(R,164,170),r=RR(R,40,44),cy=ty-r-6;
  // stems cut short on top
  for(var k=0;k<5;k++){var x=cx-14+k*7;LY(s,sol,RP(x-2.5,cy-r-RR(R,12,22),x+2.5,cy-r+6),1,90);}
  var pts=[];for(var i=0;i<18;i++){var a=i/18*TAU,rr=r*(1+RR(R,-0.07,0.07));pts.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*0.9]);}var O=blob(pts,4);
  // knobbly texture and the tangled roots below
  var tx=[];for(var j=0;j<14;j++){var a2=RR(R,0,TAU),d=RR(R,0.2,0.85);tx.push(arc(cx+Math.cos(a2)*r*d,cy+Math.sin(a2)*r*d*0.9,RR(R,3,6),RR(R,2,4),0,PI));}
  tx.push(hatch(blob(pts.map(function(p){return [cx+(p[0]-cx)*1.0+f*r*0.35,cy+(p[1]-cy)*1.0];}),4),2.4,f*60));
  clipIn(s,tx,O,sol.slice());
  for(var m=0;m<9;m++){var x0=cx-r*0.6+m*r*0.15,y0=cy+r*0.8;LS(s,sol,curve([[x0,y0],[x0+RR(R,-12,12),y0+10],[x0+RR(R,-20,20),ty-2]],5));}
  LY(s,sol,O,0);
  // a peeled half beside it, cubes
  var hx=cx+f*RR(R,82,90),hr=r*0.7;var half=[[hx-hr,ty-6]].concat(arc(hx,ty-6,hr,hr*0.95,PI,TAU).slice(1)).concat([[hx+hr,ty-6]]);LY(s,sol,EP(hx,ty-6,hr,4),0);LY(s,sol,half,0);behind(s,[arc(hx,ty-6,hr*0.6,hr*0.55,PI,TAU)],sol.slice(0,-1));
  for(var c=0;c<4;c++){var x=hx+f*(hr+12+c*11),y=ty-8;LY(s,sol,RP(x-4,y-8,x+4,y),0);LY(s,sol,[[x-4,y-8],[x-1,y-11],[x+7,y-11],[x+4,y-8]],0);}
  knife42(s,sol,cx-f*60,ty-2,90,-f);
  board42(s,sol,cx-r-60,cx+r+120>296?292:cx+r+120,ty-4,9);
  wallT(s,R,ty+4,sol);return s;});

S('Handbells on a felt table',['Change Ringing','Twelve in a Row','Gloves and Bronze','Rest, Then Ring','The Choir Table'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),n=6;
  // white gloves on the felt
  var gx=150+f*RR(R,96,110);for(var g=0;g<2;g++){var x=gx+g*10*f,y=ty+18+g*6;LY(s,sol,[[x-14,y],[x-12,y-8],[x-6,y-14],[x+2,y-14],[x+6,y-20],[x+9,y-18],[x+8,y-10],[x+16,y-6],[x+14,y]],0);behind(s,[[[x-6,y-14],[x-6,y-4]],[[x,y-14],[x,y-4]]],sol.slice(0,-1));}
  // bells standing in a row, largest to smallest, handles up
  var x=150-f*110;for(var i=0;i<n;i++){var sc=1-i*0.11,w=RR(R,15,16)*sc,h=30*sc,b=ty+RR(R,10,14)-i*0.8;
    var bell=[[x-w,b]].concat(cubic([x-w,b],[x-w*0.7,b-h*0.4],[x-w*0.6,b-h*0.9],[x,b-h],10).slice(1)).concat(cubic([x,b-h],[x+w*0.6,b-h*0.9],[x+w*0.7,b-h*0.4],[x+w,b],10).slice(1));
    var hx=x,hy=b-h;LY(s,sol,arc(hx,hy-22*sc,6*sc,7*sc,PI*0.95,TAU+0.05*PI).concat([[hx+6*sc,hy-12*sc],[hx-6*sc,hy-12*sc]]),0);
    LY(s,sol,RP(hx-2.2,hy-14*sc,hx+2.2,hy),1,90);
    clipIn(s,[hatch([[x+f*w*0.2,b-h],[x+f*w,b-h],[x+f*w*1.1,b],[x+f*w*0.4,b]],1.8,f*70),[[x-w*0.6,b-h*0.55],[x+w*0.6,b-h*0.55]]],bell,sol.slice());
    LY(s,sol,bell,0);LY(s,sol,EP(x,b,w+1,3),0);x+=f*(2*w+10);}
  // felt-covered table, folds hanging over the front
  var T=[[4,ty],[296,ty],[296,ty+30],[4,ty+30]];var fold=[];for(var xx=10;xx<296;xx+=RR(R,16,22))fold.push([[xx,ty+30],[xx+RR(R,-3,3),194]]);
  LY(s,sol,[[4,ty],[296,ty]],0);behind(s,[rows(4,296,ty+4,ty+28,3.5)],sol);
  var skirt=[[4,ty+30],[296,ty+30],[296,196],[4,196]];behind(s,fold,sol);behind(s,[[[4,ty+30],[296,ty+30]]],sol);sol.push(skirt);
  // stand of music behind and a wall
  var mx=150+f*RR(R,60,80);LY(s,sol,RP(mx-30,ty-90,mx+30,ty-50),0);behind(s,[rows(mx-26,mx+26,ty-84,ty-56,5)],sol.slice(0,-1));LY(s,sol,RP(mx-1.5,ty-50,mx+1.5,ty),0);
  var w2=[];H(w2,RP(4,4,296,ty),RR(R,7,8),90);behind(s,w2,sol);return s;});

S('Hang drum',['Played with Fingertips','Nine Notes of Steel','Two Domes Joined','A Bell Without a Clapper','Quiet Room Steel'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-8,8),cy=RR(R,98,106),rx=RR(R,92,98),ry=RR(R,38,42);
  // tone fields round the central dome
  var n=8,tf=[];for(var i=0;i<n;i++){var a=i/n*TAU+0.2,px=cx+Math.cos(a)*rx*0.62,py=cy-6+Math.sin(a)*ry*0.6,w=RR(R,11,13)*(1-0.03*i),h=w*0.42;LY(s,sol,EP(px,py,w*0.35,h*0.35),0);LY(s,sol,EP(px,py,w,h),0);}
  var dm=EP(cx,cy-8,20,9);LY(s,sol,EP(cx,cy-10,8,3),0);LY(s,sol,dm,0);
  // shell: upper dome with shading, seam ring, lower rim
  var top=[[cx-rx,cy]].concat(cubic([cx-rx,cy],[cx-rx*0.9,cy-ry*1.1],[cx+rx*0.9,cy-ry*1.1],[cx+rx,cy],24).slice(1)).concat(arc(cx,cy,rx,ry*0.35,0,PI).slice(1));
  var sh=[];H(sh,top,2.4,f*12);clipIn(s,sh,RP(f>0?cx+rx*0.3:cx-rx,cy-ry*1.2,f>0?cx+rx:cx-rx*0.3,cy+ry),sol.slice());
  LY(s,sol,top,0);
  var lo=[[cx-rx,cy]].concat(arc(cx,cy,rx,ry*0.35,PI,0).reverse().slice(0)).concat([[cx+rx,cy]]);var low=arc(cx,cy,rx,ry*0.35,0,PI).concat(cubic([cx-rx,cy],[cx-rx*0.8,cy+ry*0.75],[cx+rx*0.8,cy+ry*0.75],[cx+rx,cy],20));
  LY(s,sol,arc(cx,cy,rx+1.5,ry*0.38,0,PI).concat([[cx-rx-1.5,cy-1.5]]),0);
  LY(s,sol,low,1.8,f*-8);
  // ring stand and a woven rug
  var st=[[cx-50,cy+ry*0.6],[cx+50,cy+ry*0.6],[cx+56,cy+ry*0.6+14],[cx-56,cy+ry*0.6+14]];LY(s,sol,st,1.4,90);
  var gy=cy+ry*0.6+14;var rug=[[30,gy+4],[270,gy+4],[290,196],[10,196]];var rp=[];var d=1;for(var y=gy+8;y<196;y+=6){var r2=[];for(var x=14;x<=286;x+=8)r2.push([x,y],[x+4,y+3]);if(d<0)r2.reverse();A(rp,r2);d=-d;}clipIn(s,[rp],rug,sol.slice());LY(s,sol,rug,0);
  var fl=[];floorS(fl,R,gy,16);behind(s,fl,sol);
  var w=[];H(w,RP(4,4,296,gy-8),RR(R,7,8.5),90);behind(s,w,sol);behind(s,[[[4,gy-8],[296,gy-8]]],sol);return s;});

S('Melodica',['Blow and Press','Keys and a Breath','Busker’s Choice','Thirty-Two Keys','Tube to the Mouth'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-8,8),ty=RR(R,160,166),L=RR(R,104,112),w=RR(R,22,25),a=f*RR(R,-0.12,-0.06);
  // mouthpiece tube looping off one end
  var e=[cx-f*L,ty-26];LS(s,sol,curve([e,[e[0]-f*24,e[1]+6],[e[0]-f*30,e[1]-30],[e[0]-f*6,e[1]-48],[e[0]+f*20,e[1]-40]],8));LY(s,sol,RP(Math.min(e[0]+f*20,e[0]+f*34),ty-70,Math.max(e[0]+f*20,e[0]+f*34),ty-64),0);
  // body with keyboard: white keys as one zigzag, black keys as dark blocks
  var B=[[cx-L,ty-36],[cx+L,ty-36],[cx+L+4,ty-4],[cx-L-4,ty-4]];var kb=[cx-L+12,cx+L-10];
  var black=[];var n=Math.round((kb[1]-kb[0])/6.4),kw=(kb[1]-kb[0])/n;for(var i=1;i<n;i++){var pat=i%7;if(pat===3||pat===0)continue;var x=kb[0]+i*kw;black.push(RP(x-1.8,ty-34,x+1.8,ty-22));}
  black.forEach(function(P){LY(s,sol,P,0.9,90);});
  behind(s,[zz(kb[0],kb[1],ty-34,ty-12,kw)],sol);LY(s,sol,RP(kb[0],ty-34,kb[1],ty-12),0);
  clipIn(s,[rows(cx-L,cx+L+4,ty-10,ty-5,2)],B,sol.slice());LY(s,sol,B,0);
  LY(s,sol,[[cx-L,ty-36],[cx-L+6,ty-44],[cx+L+6,ty-44],[cx+L,ty-36]],0);behind(s,[[[cx+L-30,ty-40],[cx+L-6,ty-40]]],sol.slice(0,-1));
  // case and sheet music
  var cs=[[cx-L-8,ty+4],[cx+L+8,ty+4],[cx+L+8,ty+14],[cx-L-8,ty+14]];LY(s,sol,cs,1.6,0);
  var mx=150+f*RR(R,70,90);var sh=rot(RP(mx-34,ty-110,mx+34,ty-62),mx,ty-86,f*0.05);behind(s,[rows(mx-28,mx+28,ty-102,ty-70,6),dia42(mx-24,mx+24,ty-94,9,1.6,R)],sol);LY(s,sol,sh,0);
  wallT(s,R,ty+14,sol);return s;});

S('Zip line through the trees',['Clipped On','Down to the River Platform','Whirr of the Trolley','Above the Ferns','Last Run of the Day'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,174,180),xa=f>0?RR(R,36,46):300-RR(R,36,46),xb=300-xa,ya=RR(R,40,48),yb=RR(R,118,128);
  var at=RR(R,0.38,0.5),p=[xa+(xb-xa)*at,ya+(yb-ya)*at+12*Math.sin(at*PI)];
  // rider hanging in a harness from the trolley
  LY(s,sol,RP(p[0]-4,p[1]-2,p[0]+4,p[1]+6),1,90);LS(s,sol,[[p[0],p[1]+6],[p[0]-f*2,p[1]+22]]);
  var hb=[p[0]-f*4,p[1]+30];LY(s,sol,EP(hb[0],hb[1]-6,5,5),0);LY(s,sol,arc(hb[0],hb[1]-8,5.5,4,PI,TAU).concat([[hb[0]+5.5,hb[1]-8]]),1,0);
  var bd=[[hb[0]-5,hb[1]],[hb[0]+5,hb[1]],[hb[0]+f*6,hb[1]+18],[hb[0]-f*2,hb[1]+20]];LY(s,sol,bd,1.6,45);
  LY(s,sol,tube([[hb[0]+f*2,hb[1]+19],[hb[0]+f*16,hb[1]+28],[hb[0]+f*20,hb[1]+40]],function(){return 2.2;}).P,0);LY(s,sol,tube([[hb[0]-f*1,hb[1]+19],[hb[0]+f*8,hb[1]+32],[hb[0]+f*6,hb[1]+44]],function(){return 2.2;}).P,0);
  LS(s,sol,[[hb[0]-f*3,hb[1]+2],[p[0],p[1]+10]]);LS(s,sol,[[hb[0]+f*3,hb[1]+2],[p[0],p[1]+10]]);
  // the cable
  LS(s,sol,quad([xa,ya],[(xa+xb)/2,(ya+yb)/2+24],[xb,yb],40));
  // platforms on the two big trunks
  [[xa,ya,1],[xb,yb,0]].forEach(function(q){var x=q[0],y=q[1];var pl=RP(x-22,y+6,x+22,y+12);LY(s,sol,pl,1.4,90);LS(s,sol,comb(x-22,x+22,y+6,10,5));
    var T=[[x-10,gy],[x-8,4],[x+8,4],[x+10,gy]];clipIn(s,[zz(x-9,x+9,4,gy,4)],T,sol.slice());LY(s,sol,T,0);});
  var ld=[xb+(xb>150?-16:16),yb+12];var lad=[];ladder(lad,[ld[0],yb+12],[ld[0],gy],6,8);behind(s,lad,sol);
  // forest behind: trunks, ferns
  var bg=[];gnd(bg,R,gy);for(var i=0;i<5;i++){var x=RR(R,70,230),w=RR(R,5,9);bg.push([[x,gy],[x,4]]);bg.push([[x+w,4],[x+w,gy]]);H(bg,RP(x,4,x+w*0.5,gy),2.2,90);}
  for(var j=0;j<6;j++){var fx=RR(R,20,280);bg.push(fern([fx,gy],[fx+RR(R,-20,20),gy-24],[fx+RR(R,-30,30),gy-10],20));}
  behind(s,bg,sol);
  var cr=[];for(var k=0;k<8;k++){var cx=k*40+RR(R,0,20);cr.push(scallop(cx,RR(R,4,16),RR(R,28,36),RR(R,14,20),8,0.15));}behind(s,cr,sol);
  return sky(s,R,gy-1,sol);});

S('Seed tray and dibber',['First Leaves Up','Pricking Out','Twenty-Four Cells','Windowsill Nursery','Seed Leaves and Soil'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-10,10),ty=RR(R,164,170),tw=RR(R,92,98),th=RR(R,20,24),d=RR(R,20,24);
  // seedlings in the back row first (front to back: front row last? draw front row first)
  var cols=6,rowsN=3;for(var r=0;r<rowsN;r++){var depth=r/(rowsN-1),y=ty-th-2-depth*d*0.9,sx=cx-tw+d*0.4*depth;
    for(var c=0;c<cols;c++){var x=sx+(c+0.5)*(2*tw-d*0.4)/cols;var h=RR(R,14,22)*(1-depth*0.2);LS(s,sol,[[x,y],[x+RR(R,-2,2),y-h]]);var top=[x,y-h];
      LY(s,sol,lens(top,[top[0]-RR(R,8,11),top[1]-RR(R,2,5)],3),0);LY(s,sol,lens(top,[top[0]+RR(R,8,11),top[1]-RR(R,2,5)],3),0);}}
  // tray: top surface with cell grid, front face ribbed
  var TT=[[cx-tw,ty-th],[cx+tw,ty-th],[cx+tw+d*0.4,ty-th-d],[cx-tw+d*0.4,ty-th-d]];var g=[];for(var i=1;i<cols;i++){var x=cx-tw+i*2*tw/cols;g.push([[x,ty-th],[x+d*0.4,ty-th-d]]);}for(var j=1;j<rowsN;j++){var yy=ty-th-j*d/rowsN;g.push([[cx-tw+d*0.4*j/rowsN,yy],[cx+tw+d*0.4*j/rowsN,yy]]);}
  behind(s,g,sol);behind(s,[hatch(TT,2,15)],sol);LY(s,sol,TT,0);
  var FF=RP(cx-tw,ty-th,cx+tw,ty);clipIn(s,[zz(cx-tw,cx+tw,ty-th,ty,2*tw/cols)],FF,sol.slice());LY(s,sol,FF,0);LY(s,sol,[[cx+tw,ty-th],[cx+tw+d*0.4,ty-th-d],[cx+tw+d*0.4,ty-d],[cx+tw,ty]],1.6,90);
  // dibber and a seed packet leaning on a pot
  var dx=cx-f*(tw+20);LY(s,sol,tube([[dx,ty],[dx-f*8,ty-60]],function(u){return 1.5+u*3;}).P,0);LY(s,sol,EP(dx-f*8,ty-64,6,6),0);
  var px=cx+f*(tw+24);var pkt=rot(RP(px-14,ty-48,px+14,ty-8),px,ty-28,f*0.12);LY(s,sol,pkt,0);behind(s,[[[px-8,ty-38],[px+8,ty-38]],EP(px,ty-24,6,6).concat([[px+6,ty-24]])],sol.slice(0,-1));
  LY(s,sol,[[px-22,ty-30],[px+22,ty-30],[px+16,ty],[px-16,ty]],1.8,90);
  var bg=[];tableS(bg,R,ty,'tiles');behind(s,bg,sol);return s;});

S('Compost heap with a fork',['Turned Every Fortnight','Peelings and Straw','Warm in the Middle','Slatted Bay','Next Year’s Soil'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-10,10),gy=RR(R,168,174),bw=RR(R,74,80),bh=RR(R,60,66),top=gy-bh;
  // fork stuck in the heap, handle up
  var fx=cx+f*RR(R,10,20);LY(s,sol,[[fx-7,top-74],[fx+7,top-74],[fx+5,top-66],[fx-5,top-66]],0);LY(s,sol,RP(fx-2,top-66,fx+2,top-12),1,90);LY(s,sol,[[fx-8,top-12],[fx+8,top-12],[fx+8,top-8],[fx-8,top-8]],0);
  // heap mounded above the slats
  var hp=[[cx-bw+4,top+8]];for(var x=cx-bw+4;x<=cx+bw-4;x+=8)hp.push([x,top+8-24*Math.sin((x-cx+bw)/(2*bw)*PI)-RR(R,0,4)]);hp.push([cx+bw-4,top+8]);
  var bits=[];for(var i=0;i<6;i++){var px=RR(R,cx-bw*0.7,cx+bw*0.7),py=RR(R,top-10,top+6);bits.push(pick(R,[arc(px,py,5,3,PI,TAU),[[px-5,py],[px+5,py-3]],EP(px,py,3,2).concat([[px+3,py]])]));}
  bits.push(wave(cx-bw+8,cx+bw-8,top,1.5,8,0));clipIn(s,bits,hp,sol.slice());LY(s,sol,hp,0);
  // slatted front, posts
  [cx-bw,cx+bw-6].forEach(function(x){LY(s,sol,RP(x,top-6,x+6,gy),1.4,90);});
  for(var y=top+4;y<gy-2;y+=11){var P=RP(cx-bw+6,y,cx+bw-6,y+8);LY(s,sol,P,0);behind(s,[[[cx-bw+8,y+4],[cx-bw+30,y+4]],[[cx+bw-40,y+5],[cx+bw-12,y+5]]],sol.slice(0,-1));}
  // bucket of peelings and a robin on the post
  var bx=cx-f*(bw+40);LY(s,sol,arc(bx,gy-30,16,12,PI,TAU).concat([[bx+16,gy-30]]),0);
  var bu=[[bx-16,gy-30],[bx+16,gy-30],[bx+13,gy],[bx-13,gy]];LY(s,sol,bu,0);clipIn(s,[hatch(bu,2.4,f*80)],RP(bx+f*6-6,gy-32,bx+f*6+12,gy),sol.slice(0,-1));
  perched(s,cx+f*(bw-3),top-6,5,-f);
  var bg=[];gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,14,22),5);for(var t=0;t<2;t++){var tx=t?RR(R,250,286):RR(R,14,50);bg.push([[tx,gy],[tx,gy-60]]);bg.push(scallop(tx,gy-72,24,14,8,0.2));}
  return fin(s,R,bg,sol,gy-3);});

S('Asphalt paver at work',['Hot Mat Laid Down','Road Being Born','Screed and Steam','Black Ribbon','Night Shift Resurfacing'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),cx=150+RR(R,-10,10);
  function X(x){return cx+f*x;}function RPx(a,y0,b,y1){return RP(Math.min(X(a),X(b)),y0,Math.max(X(a),X(b)),y1);}
  // steam off the fresh mat, operator canopy
  for(var k=0;k<3;k++)LS(s,sol,steam(X(-70-k*20),gy-4,RR(R,22,32),k));
  LY(s,sol,RPx(-34,gy-96,24,gy-90),0);LS(s,sol,[[X(-30),gy-90],[X(-30),gy-56]]);LS(s,sol,[[X(20),gy-90],[X(20),gy-56]]);
  figure(s,sol,X(-4),gy-56,26,f,1);
  // main body, hopper at the front, tracks, screed at the back
  LY(s,sol,[[X(-40),gy-56],[X(40),gy-56],[X(40),gy-30],[X(-40),gy-30]],1.8,0);
  var hop=[[X(40),gy-28],[X(46),gy-64],[X(96),gy-64],[X(84),gy-28]];clipIn(s,[hatch(hop,2.2,f*70)],hop,sol.slice());LY(s,sol,hop,0);
  var tr=[[X(-34),gy-28],[X(70),gy-28]].concat(arc(X(70),gy-16,12,12,-PI/2,PI/2).map(function(p){return [cx+(p[0]-cx)*1,p[1]];}).map(function(p){return f>0?p:[2*X(70)-p[0],p[1]];})).concat([[X(-34),gy-4]]).concat(arc(X(-34),gy-16,12,12,PI/2,1.5*PI).map(function(p){return f>0?p:[2*X(-34)-p[0],p[1]];}));
  for(var w=-30;w<=66;w+=16)LY(s,sol,EP(X(w),gy-16,6,6),0);clipIn(s,[zz(X(-46)<X(82)?X(-46):X(82),X(-46)<X(82)?X(82):X(-46),gy-28,gy-4,3)],tr,sol.slice());LY(s,sol,tr,0);
  var scr=[[X(-40),gy-34],[X(-62),gy-34],[X(-64),gy-4],[X(-40),gy-4]];LY(s,sol,scr,1.4,90);
  // dump truck tipping into the hopper
  var tx=X(140);LY(s,sol,poly([[X(96),gy-70],[X(110),gy-104],[X(170),gy-80],[X(150),gy-52]]),0);behind(s,[hatch([[X(96),gy-70],[X(110),gy-104],[X(170),gy-80],[X(150),gy-52]],3,f*20)],sol.slice(0,-1));
  LY(s,sol,RPx(118,gy-50,170,gy-20),1.6,90);wheel(s,X(132),gy-12,11,6,0);wheel(s,X(158),gy-12,11,6,0);
  // road: fresh mat behind (dark) and old surface ahead, cones
  var mat=[[4,gy],[X(-64)<150?X(-64):296,gy]];
  for(var c=0;c<3;c++){var x=X(-100-c*40);LY(s,sol,[[x-6,gy+2],[x-1.5,gy-16],[x+1.5,gy-16],[x+6,gy+2]],0);behind(s,[[[x-3,gy-8],[x+3,gy-8]]],sol.slice(0,-1));}
  var rd=[];rd.push([[4,gy],[296,gy]]);var xm=X(-62);var Pm=f>0?RP(4,gy,xm,196):RP(xm,gy,296,196);H(rd,Pm,2.2,0);var Po=f>0?RP(xm,gy,296,196):RP(4,gy,xm,196);H(rd,Po,6,0);behind(s,rd,sol);
  var bg=[];hills(bg,R,gy-1,RR(R,14,22),0);for(var t=0;t<3;t++)treeR(bg,R,RR(R,20,280),gy-1,RR(R,10,14),2.6);behind(s,bg,sol);
  return sky(s,R,gy-1,sol);});

S('Muck spreader in a field',['Spreading Before Ploughing','Flung from the Beaters','Fertile and Fragrant','Low Gear, Wide Fan','Winter Field Work'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),cx=150-f*22;
  function X(x){return cx+f*x;}
  // flung muck: an arc of clods touching the beaters
  var bx=X(-46);for(var i=0;i<14;i++){var t=i/13,x=bx-f*(10+t*70),y=gy-46-36*Math.sin(t*PI*0.8)+t*30;LY(s,sol,EP(x+RR(R,-4,4),y+RR(R,-6,6),RR(R,2,4),RR(R,1.5,3)),1,0);}
  LS(s,sol,quad([bx,gy-46],[bx-f*30,gy-96],[bx-f*80,gy-20],20));
  // spreader: open box with muck heaped, beaters at the back, two wheels
  LY(s,sol,[[X(-40),gy-50],[X(-32),gy-62],[X(-10),gy-66],[X(20),gy-64],[X(40),gy-58],[X(48),gy-50]],1.6,30);
  [gy-52,gy-36].forEach(function(y){LY(s,sol,EP(bx,y,7,7),0);LS(s,sol,spiky(bx,y,7,3,8,R));});
  LY(s,sol,[[X(-40),gy-50],[X(48),gy-50],[X(48),gy-22],[X(-40),gy-22]].map(function(p){return p;}),0);behind(s,[rows(Math.min(X(-36),X(44)),Math.max(X(-36),X(44)),gy-46,gy-26,5)],sol.slice(0,-1));
  tyre(s,sol,X(-10),gy-14,15,1.4);tyre(s,sol,X(26),gy-14,15,1.4);
  LY(s,sol,[[X(48),gy-30],[X(80),gy-24],[X(80),gy-20],[X(48),gy-26]],0);
  // tractor pulling
  tyre(s,sol,X(146),gy-22,23,1.6);tyre(s,sol,X(96),gy-12,12,1.4);
  var cab=[[X(120),gy-30],[X(120),gy-82],[X(156),gy-82],[X(160),gy-30]];LY(s,sol,cab,0);behind(s,[[[X(124),gy-50],[X(156),gy-50]],[[X(138),gy-82],[X(138),gy-50]]],sol.slice(0,-1));
  LY(s,sol,[[X(80),gy-22],[X(80),gy-50],[X(122),gy-52],[X(122),gy-22]],2,0);LY(s,sol,RP(Math.min(X(96),X(100)),gy-66,Math.max(X(96),X(100)),gy-50),1,90);
  s=s.map(function(st){return scaleAbout(st,150,gy,0.84);});sol=sol.map(function(P){return scaleAbout(P,150,gy,0.84);});
  // ploughed field and hedges
  var bg=[];furrows(bg,R,gy,26,150);hills(bg,R,gy-1,RR(R,18,26),5);for(var t=0;t<4;t++){var x=RR(R,10,290);bush(bg,[],R,x,gy-1,RR(R,10,16),RR(R,10,14),2.4);}
  behind(s,bg,sol);return sky(s,R,gy-2,sol);});


// snowy ground: drifts as gentle waves, no trees
function snow42(bg,R,gy){bg.push([[4,gy],[296,gy]]);for(var y=gy+7,d=1;y<195;y+=RR(R,7,10),d=-d){var w=wave(4,296,y,1.3,RR(R,40,70),R()*6);if(d<0)w.reverse();bg.push(w);}return bg;}
// snow cap along the top of a polygon edge from a to b (one stroke, bumpy)
function cap42(a,b,h,R){var p=[a],n=Math.max(3,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/7));for(var i=1;i<n;i++){var c=lerp(a,b,i/n);p.push([c[0],c[1]-h*RR(R,0.6,1)]);}p.push(b);return p;}

S('Gritter lorry on a road',['Salt Before the Freeze','Amber Light, Midnight','Spinner Throwing Grit','Out Before Dawn','First Frost Run'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,156,162),cx=150-f*10;
  function X(x){return cx+f*x;}function RX(a,y0,b,y1){return RP(Math.min(X(a),X(b)),y0,Math.max(X(a),X(b)),y1);}
  // fan of grit from the spinner at the back, touching the road
  var sp=[X(-92),gy-14];var fan=[];for(var k=0;k<7;k++){var a=(f>0?PI:0)+f*(-0.5+k*0.18),L=RR(R,30,46);fan.push(sp);fan.push([sp[0]+Math.cos(a)*L,gy+4+k*2.4]);}LS(s,sol,fan);
  for(var j=0;j<10;j++){var x=sp[0]-f*RR(R,8,44),y=gy+RR(R,2,16);LS(s,sol,EP(x,y,1.2,0.8).concat([[x+1.2,y]]));}
  LY(s,sol,EP(sp[0],sp[1],8,3),0);
  // beacons on the cab roof and light beams
  LY(s,sol,RX(56,gy-90,66,gy-84),0);LS(s,sol,[[X(61),gy-90],[X(50),gy-104]]);LS(s,sol,[[X(61),gy-90],[X(72),gy-104]]);
  // hopper body: tapering V box, grit heaped on top
  var hop=[[X(-90),gy-80],[X(36),gy-80],[X(30),gy-40],[X(-84),gy-40]];LY(s,sol,cap42([X(-90),gy-80],[X(36),gy-80],5,R).concat([[X(36),gy-80],[X(-90),gy-80]]),0);
  clipIn(s,[hatch(hop,3,f*-60),[[X(-86),gy-60],[X(32),gy-60]]],hop,sol.slice());LY(s,sol,hop,0);
  // cab with window and grille, wheels
  var cab=[[X(40),gy-24],[X(40),gy-84],[X(78),gy-84],[X(92),gy-56],[X(92),gy-24]];LY(s,sol,[[X(46),gy-78],[X(74),gy-78],[X(86),gy-58],[X(46),gy-58]],1.6,f*30);LY(s,sol,cab,0);
  behind(s,[rows(Math.min(X(84),X(92)),Math.max(X(84),X(92)),gy-50,gy-30,3)],sol);
  LY(s,sol,RX(-96,gy-40,92,gy-24),1.6,0);[-70,-40,66].forEach(function(w){tyre(s,sol,X(w),gy-14,13,1.4);});
  // snowbanks, road with chevrons, snowy trees
  var bk=[];bk.push(arc(30,gy,40,10,PI,TAU));bk.push(arc(270,gy,40,12,PI,TAU));behind(s,bk,sol);
  var rd=[];road(rd,R,gy);behind(s,rd,sol);
  var bg=[];hills(bg,R,gy-1,RR(R,24,34),0);for(var i=0;i<4;i++)pineT(bg,RR(R,20,280),gy-1,RR(R,1,1.4),0);behind(s,bg,sol);
  return sky(s,R,gy-1,sol);});

S('Snow shovel by a path',['Path Cleared to the Gate','Leaning, Job Done','Six Inches Overnight','Blue Handle, White Morning','Before the Post Comes'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,160,166),dx=150+f*RR(R,40,60);
  // shovel leaning on the door frame
  var sx=dx+f*58;var bl=[[sx-f*14,gy+2],[sx+f*16,gy+2],[sx+f*18,gy-20],[sx-f*10,gy-24]];var hb=[sx+f*4,gy-22];
  LY(s,sol,[[hb[0]+f*4,gy-112],[hb[0]+f*16,gy-112],[hb[0]+f*16,gy-104],[hb[0]+f*4,gy-104]],0);LY(s,sol,tube([hb,[hb[0]+f*10,gy-104]],function(){return 2;}).P,1,0);
  clipIn(s,[zz(Math.min(bl[0][0],bl[2][0]),Math.max(bl[0][0],bl[2][0]),gy-24,gy+2,4)],bl,sol.slice());LY(s,sol,bl,0);
  // boots by the step
  var bx=dx-f*60;for(var b=0;b<2;b++){var x=bx+b*f*18;LY(s,sol,[[x-6,gy],[x-6,gy-24],[x+4,gy-24],[x+4,gy-8],[x+f*12,gy-6],[x+f*12,gy]].map(function(p){return p;}),1.4,90);}
  // house front: door with wreath, step, snow on the sill
  var door=RP(dx-28,gy-92,dx+28,gy-6);var pn=[RP(dx-22,gy-86,dx-4,gy-50),RP(dx+4,gy-86,dx+22,gy-50),RP(dx-22,gy-44,dx-4,gy-12),RP(dx+4,gy-44,dx+22,gy-12)];
  LY(s,sol,EP(dx,gy-66,10,10),0);LS(s,sol,spiky(dx,gy-66,10,3,14,R));
  behind(s,pn,sol);LY(s,sol,door,0);LY(s,sol,RP(dx-36,gy-6,dx+36,gy),1.4,0);LY(s,sol,cap42([dx-38,gy-6],[dx+38,gy-6],4,R),0);
  var wx=dx-f*RR(R,82,92);LY(s,sol,cap42([wx-24,gy-62],[wx+24,gy-62],5,R),0);win(s,wx-22,gy-102,44,40,0);sol.push(RP(wx-22,gy-102,wx+22,gy-62));
  var W=RP(4,4,296,gy-6);var br=[brickS(4,8,296,gy-6,22,9)];behind(s,br,sol);behind(s,[[[4,gy-6],[296,gy-6]]],sol);
  // the cleared path: shovel scrape lines, banked snow on both sides
  var pth=[[dx-30,gy],[dx+30,gy],[dx+60,196],[dx-60,196]];behind(s,[hatch(pth,6,0)],sol);
  var lumps1=[];for(var i=0;i<6;i++){var x=dx-80-i*28;lumps1.push(arc(x,gy+20+i*2,16,9,PI,TAU));}behind(s,lumps1,sol);
  var bg=[];snow42(bg,R,gy);behind(s,bg,sol);return s;});

S('Metal detector on a beach',['Beep at the Tideline','Bottle Caps and Hope','Sweep, Dig, Repeat','Coin in the Sand','Low Tide Treasure'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,126,132),cx=150+RR(R,-10,10);
  // detector lying on the sand: coil, shaft, arm cuff, control box
  var cl=[cx-f*60,gy+44];LY(s,sol,EP(cl[0],cl[1],15,5),0);LY(s,sol,EP(cl[0],cl[1],30,11),0);
  LY(s,sol,tube([[cl[0]+f*12,cl[1]-4],[cx+f*70,gy+12]],function(){return 1.8;}).P,0);
  LY(s,sol,RP(Math.min(cx+f*20,cx+f*40),gy+16,Math.max(cx+f*20,cx+f*40),gy+28),1.4,0);LY(s,sol,arc(cx+f*76,gy+10,8,6,PI,TAU).concat([[cx+f*84,gy+10]]),0);
  LS(s,sol,curve([[cx+f*30,gy+28],[cx+f*20,gy+36],[cl[0]+f*20,cl[1]-2]],6));
  // a small hole, a trowel, a found coin, finds pouch
  var hx=cx+f*RR(R,10,24),hy=gy+56;LY(s,sol,EP(hx+f*30,hy-2,5,2.5),0);LY(s,sol,EP(hx,hy,16,5),2,0);LY(s,sol,arc(hx,hy,24,9,PI,TAU).concat([[hx+24,hy]]),0);
  LY(s,sol,[[hx-f*30,hy+6],[hx-f*44,hy+2],[hx-f*44,hy+10]],0);LY(s,sol,RP(Math.min(hx-f*44,hx-f*64),hy+3.5,Math.max(hx-f*44,hx-f*64),hy+8.5),1.2,0);
  var px=cx+f*RR(R,90,100);LY(s,sol,[[px-12,hy+16],[px-14,hy-8],[px+14,hy-8],[px+12,hy+16]],0);behind(s,[[[px-14,hy-2],[px+14,hy-2]],[[px,hy-8],[px,hy-2]]],sol.slice(0,-1));
  // sea, breaking line, groyne posts
  var gx=f>0?RR(R,30,60):RR(R,240,270);for(var i=0;i<5;i++){var x=gx+i*f*14,h=24-i*3;LY(s,sol,RP(x-3,gy+6-h-i*2,x+3,gy+8+i*4),1.2,90);}
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push([[4,gy]].concat(waterS(R,4,296,gy-26,gy-4,5,1.2)));bg.push(wave(4,296,gy+4,2.2,18,0));
  sandFlat(bg,R,gy+8);behind(s,bg,sol);
  behind(s,[[[4,gy-28],[296,gy-28]]],sol);return sky(s,R,gy-28,sol);});

S('Sand yacht on a beach',['Wheels Instead of a Keel','Flat Sands, Fresh Wind','Racing the Tide Out','Sail Over Wet Sand','Leaning on Three Wheels'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),cx=150+RR(R,-14,14);
  function X(x){return cx+f*x;}
  var mb=[X(-6),gy-16],mt=[X(4),gy-128];
  // sail: big triangle with battens, shaded half
  var sail=[[X(-2),gy-124],[X(-2),gy-22],[X(-80),gy-20]];var bat=[];for(var k=1;k<5;k++){var y=gy-22-k*20;bat.push([[X(-2),y],[X(-2-74*(1-k/5)),y+2]]);}
  clipIn(s,bat.concat([hatch([[X(-2),gy-124],[X(-2),gy-22],[X(-30),gy-22]],2.4,f*80)]),sail,sol.slice());LY(s,sol,sail,0);
  LY(s,sol,tube([mb,mt],function(u){return 2-u*0.8;}).P,0);LY(s,sol,tube([[X(-82),gy-20],[X(4),gy-22]],function(){return 1.4;}).P,0);
  LS(s,sol,[[X(4),gy-120],[X(48),gy-22]]);
  // pilot lying back in the seat
  LY(s,sol,EP(X(18),gy-36,5,5),0);LY(s,sol,[[X(12),gy-30],[X(22),gy-34],[X(44),gy-24],[X(42),gy-20],[X(12),gy-22]],1.6,f*30);
  // chassis: T-frame, front fork, rear axle, three wheels
  LY(s,sol,[[X(-40),gy-20],[X(60),gy-20],[X(60),gy-14],[X(-40),gy-14]],1.2,0);
  tyre(s,sol,X(70),gy-11,11,1.4);tyre(s,sol,X(-36),gy-11,11,1.4);tyre(s,sol,X(-14),gy-14,9,1.4);
  LY(s,sol,tube([[X(60),gy-16],[X(70),gy-11]],function(){return 1.8;}).P,0);
  // tracks in the wet sand, sea and dunes
  var bg=[];sandFlat(bg,R,gy-30);
  bg.push([[4,gy-46],[296,gy-46]]);bg.push([[4,gy-46]].concat(waterS(R,4,296,gy-42,gy-32,3.6,0.9)));
  behind(s,bg,sol);return sky(s,R,gy-46,sol);});

S('Spice stall in a souk',['Cones of Colour','Cumin, Saffron, Sumac','Under the Lantern','Weighed by the Scoop','Narrow Lane, Strong Smell'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),n=5;
  // hanging lanterns on chains from the awning
  for(var l=0;l<3;l++){var lx=60+l*90+RR(R,-8,8),ly=RR(R,46,56);LS(s,sol,[[lx,22],[lx,ly-14]]);var L=[[lx,ly-14],[lx+9,ly-4],[lx+9,ly+6],[lx,ly+14],[lx-9,ly+6],[lx-9,ly-4]];LY(s,sol,[[lx-3,ly+14],[lx+3,ly+14],[lx,ly+20]],0);LY(s,sol,L,0);behind(s,[zz(lx-8,lx+8,ly-4,ly+6,2.6)],sol.slice(0,-1));}
  // spice cones in bowls on the counter, each textured differently
  var xs=[];for(var i=0;i<n;i++)xs.push(34+i*58+RR(R,-3,3));
  xs.forEach(function(x,i){var w=RR(R,20,23),h=RR(R,34,44),b=ty-8,P=[[x-w,b],[x-2,b-h],[x+2,b-h],[x+w,b]];var tex=[];
    if(i%3===0)tex.push(hatch(P,2,0));else if(i%3===1){var d=[];for(var y=b-h+4;y<b;y+=5)d.push(dia42(x-w,x+w,y,6,1.3,R));A(tex,d);}else{tex.push(hatch(P,3,60));tex.push(hatch(P,3,-60));}
    clipIn(s,tex,P,sol.slice());LY(s,sol,P,0);
    var bw=w+6;LY(s,sol,[[x-bw,b]].concat(arc(x,b,bw,9,PI,0).reverse()).concat([[x+bw,b]]),0);LY(s,sol,EP(x,b,bw,3),0);
    if(i===2){LY(s,sol,tube([[x+w-2,b-10],[x+w+14,b-26]],function(){return 1.4;}).P,0);}});
  // counter with patterned tiles, awning above with scallops, sacks
  var C=RP(4,ty,296,ty+40);var tl=[];H(tl,C,8,45);H(tl,C,8,-45);clipIn(s,tl,C,sol.slice());LY(s,sol,C,0);
  var aw=[[4,10],[296,10],[296,22]].concat(bumps(4,296,22,6,18).reverse()).concat([[4,22]]);clipIn(s,[zz(4,296,10,26,6)],aw,sol.slice());LY(s,sol,aw,0);
  for(var k=0;k<2;k++){var sx=k?RR(R,250,280):RR(R,20,50),sb=196;LY(s,sol,[[sx-16,sb],[sx-18,sb-14],[sx-10,sb-20],[sx+10,sb-20],[sx+18,sb-14],[sx+16,sb]],0);}
  // back wall: shelves of jars, an arched doorway
  var bg=[];for(var y=50;y<ty-14;y+=26){bg.push([[4,y],[296,y]]);bg.push(bumps(8,292,y,12,RR(R,12,15)));}
  var ar=archP(150,ty,20,40);behind(s,bg,sol.concat([ar]));behind(s,[ar],sol);behind(s,[hatch(ar,2,90)],sol);
  return s;});

S('Bonfire on a beach',['Driftwood Burning','Sparks Toward the Tide','Last Light, First Flames','Warm Fronts, Cold Backs','Gathered at Dusk'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,156,162),cx=150+RR(R,-16,16);
  // flames: tall licking tongues in one shape
  var fl=[[cx-30,gy-26]];for(var i=0;i<=7;i++){var x=cx-30+i*60/7;fl.push([x+3,gy-RR(R,48,86)*(1-Math.abs(i-3.5)/6)],[x+60/7,gy-RR(R,28,40)]);}fl.push([cx+30,gy-26]);
  var inner=[];for(var j=0;j<4;j++){var x2=cx-16+j*11;inner.push([[x2,gy-28],[x2+3,gy-RR(R,40,60)],[x2+6,gy-28]]);}
  behind(s,inner,sol);LY(s,sol,fl,0);
  // smoke rising and a few sparks on a single curl
  LS(s,sol,curve([[cx,gy-90],[cx+f*10,gy-120],[cx-f*6,gy-150],[cx+f*14,gy-180]],8));
  // driftwood teepee
  for(var k=0;k<7;k++){var bx=cx-46+k*15+RR(R,-3,3),tx=cx+RR(R,-6,6),tyy=gy-RR(R,62,74);LY(s,sol,tube([[bx,gy+2],[tx,tyy]],function(u){return 2.6-u*1.2;}).P,1.2,70);}
  // stones ring, log seats
  for(var m=0;m<9;m++){var a=PI*0.05+m/8*PI*0.9,p=[cx+Math.cos(a)*62,gy+2+Math.sin(a)*12];LY(s,sol,blob([[p[0]-7,p[1]],[p[0]-4,p[1]-6],[p[0]+5,p[1]-6],[p[0]+8,p[1]],[p[0]+4,p[1]+4],[p[0]-5,p[1]+4]],3),1.4,40);}
  [[cx-f*112,gy+14],[cx+f*104,gy+20]].forEach(function(q){var L=34;LY(s,sol,EP(q[0]+L,q[1]-6,5,7),0);LY(s,sol,RP(q[0]-L,q[1]-13,q[0]+L,q[1]+1),0);behind(s,[rows(q[0]-L,q[0]+L,q[1]-10,q[1]-2,3.5)],sol.slice(0,-1));});
  // beach, sea, headland
  var bg=[];var wy=gy-RR(R,30,36);bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+4,gy-6,5,1.1)));bg.push(wave(4,296,gy-4,1.6,20,0));
  var p2=[],d=1;for(var y=gy+6;y<196;y+=RR(R,7,9)){var w=wave(4,296,y,1,RR(R,24,40),R()*6);if(d<0)w.reverse();A(p2,w);d=-d;}bg.push(p2);
  var hx=f>0?260:40;var hd=[[hx-f*60,wy],[hx-f*30,wy-22],[hx,wy-30],[hx+f*40,wy-26],[hx+f*40,wy]];bg.push(hd);H(bg,hd,2.6,f*50);
  behind(s,bg,sol);return sky(s,R,wy,sol.concat([hd]));});

S('Skaters on a frozen canal',['When the Canal Froze','Arms Behind Their Backs','Gliding Under the Bridge','Long Strokes Home','Ice Holds Today'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,128,134);
  // skaters on the ice: leaning figures with scarves
  function skater(x,b,h,dir){var hr=h*0.1,lean=dir*h*0.12;LY(s,sol,EP(x+lean,b-h+hr,hr,hr),0);LY(s,sol,arc(x+lean,b-h+hr*0.8,hr*1.05,hr*0.9,PI,TAU).concat([[x+lean+hr,b-h+hr*0.8]]),1,0);
    LS(s,sol,[[x+lean-dir*hr,b-h+hr*2.4],[x+lean-dir*hr*3,b-h+hr*3.4],[x+lean-dir*hr*2.4,b-h+hr*2.8]]);
    var bd=[[x+lean-hr*1.3,b-h+hr*2.2],[x+lean+hr*1.3,b-h+hr*2.2],[x+hr*1.2,b-h*0.42],[x-hr*1.6,b-h*0.42]];LY(s,sol,bd,1.6,dir*30);
    LY(s,sol,tube([[x,b-h*0.44],[x+dir*h*0.05,b-h*0.2],[x+dir*h*0.02,b-2]],function(){return hr*0.45;}).P,0);
    LY(s,sol,tube([[x-dir*hr*0.6,b-h*0.44],[x-dir*h*0.2,b-h*0.24],[x-dir*h*0.38,b-h*0.12]],function(){return hr*0.45;}).P,0);
    LS(s,sol,[[x+dir*h*0.02-hr*1.2,b],[x+dir*h*0.02+hr*1.6,b]]);LS(s,sol,[[x-dir*h*0.38-hr,b-h*0.1],[x-dir*h*0.38+hr,b-h*0.14]]);}
  skater(150+f*RR(R,20,40),RR(R,176,182),RR(R,62,68),f);skater(150-f*RR(R,50,70),RR(R,160,166),RR(R,44,48),f);skater(150+f*RR(R,90,110),gy+18,30,-f);
  // the bridge arching over the canal
  var bx=150-f*RR(R,30,50),bw=RR(R,58,64),deck=gy-28;var B=[[bx-bw-30,deck],[bx+bw+30,deck],[bx+bw+30,deck+10],[bx+bw,gy+6]].concat(arc(bx,gy+6,bw,bw*0.5,0,-PI).slice(1)).concat([[bx-bw-30,deck+10]]);
  clipIn(s,[brickS(bx-bw-30,deck,bx+bw+30,gy+6,12,6)],B,sol.slice().concat([arc(bx,gy+6,bw,bw*0.5,0,-PI)]));LY(s,sol,B,0);LS(s,sol,comb(bx-bw-30,bx+bw+30,deck,8,6));
  // gabled houses along the quay
  var hx=4;var fr=[];while(hx<296){var w=RR(R,26,34),h=RR(R,50,70),P=[[hx,gy],[hx,gy-h],[hx+w*0.2,gy-h],[hx+w*0.5,gy-h-14],[hx+w*0.8,gy-h],[hx+w,gy-h],[hx+w,gy]];fr.push(P);for(var r=0;r<2;r++)fr.push(rect(hx+w*0.25,gy-h+8+r*20,hx+w*0.75,gy-h+20+r*20));hx+=w;}
  behind(s,fr,sol);sol.push(RP(4,gy-90,296,gy));
  // ice: long scratch lines and the quay edge
  var ice=[];ice.push([[4,gy+6],[296,gy+6]]);for(var i=0;i<14;i++){var y=RR(R,gy+12,194),x=RR(R,10,250);ice.push([[x,y],[x+RR(R,20,60),y+RR(R,-2,2)]]);}var IP=RP(4,gy+6,296,196);ice.push(rows(4,296,gy+12,194,RR(R,7,8.5)));clipIn(s,ice,IP,sol.slice(0,-1));
  behind(s,[rows(4,296,gy,gy+6,3)],sol.slice(0,-1));
  return sky(s,R,gy-60,sol);});

S('Ice lantern on a step',['Candle in Frozen Water','Glow Through the Ice','Made in a Bucket','Winter Doorstep Light','Cold Glass, Warm Flame'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-14,14),ty=RR(R,140,146),w=RR(R,34,38),h=RR(R,54,60),top=ty-h;
  // the flame and candle seen through the ice
  var fl=[[cx,top+6],[cx+5,top+20],[cx,top+26],[cx-5,top+20]];var cd=RP(cx-7,top+26,cx+7,ty-8);
  // the lantern: frosted block, crackle lines, hollow rim
  var L=[[cx-w,top]].concat(arc(cx,top,w,8,PI,0).reverse()).concat([[cx+w,top],[cx+w-3,ty]]).concat(arc(cx,ty,w-3,6,0,PI).slice(1)).concat([[cx-w+3,ty]]);
  var cr=[];for(var i=0;i<7;i++){var x=RR(R,cx-w+4,cx+w-4),y=RR(R,top+8,ty-6);cr.push([[x,y],[x+RR(R,-8,8),y+RR(R,6,12)],[x+RR(R,-10,10),y+RR(R,12,20)]]);}
  var glow=[];for(var r=1;r<4;r++)glow.push(arc(cx,top+18,10+r*7,12+r*8,PI*1.15,PI*1.85));
  clipIn(s,cr.concat(glow).concat([poly(fl),rect(cd[0][0],cd[0][1],cd[2][0],cd[2][1])]),L,sol.slice());
  LY(s,sol,EP(cx,top,w*0.7,5),0);LY(s,sol,L,0);
  // snow-topped steps, a second smaller lantern, a door
  var x2=cx+f*RR(R,72,82),t2=ty+26,w2=18;LY(s,sol,[[x2,t2-30],[x2+3,t2-22],[x2,t2-18],[x2-3,t2-22]],0);LY(s,sol,[[x2-w2,t2-34],[x2+w2,t2-34],[x2+w2-2,t2],[x2-w2+2,t2]],0);LY(s,sol,EP(x2,t2-34,w2,4),0);
  for(var k=0;k<3;k++){var y=ty+k*26,x0=40-k*14,x1=260+k*14;LY(s,sol,cap42([x0,y],[x1,y],4,R),0);LY(s,sol,RP(x0,y,x1,y+26),0);behind(s,[rows(x0+2,x1-2,y+6,y+24,4.5)],sol.slice(0,-1));}
  var dr=RP(cx-f*90-30,ty-120,cx-f*90+30,ty);behind(s,[rect(dr[0][0]+6,dr[0][1]+8,dr[2][0]-6,ty-60),rect(dr[0][0]+6,ty-54,dr[2][0]-6,ty-8),circle(cx-f*90+f*22,ty-60,3)],sol);behind(s,[dr],sol);sol.push(dr);
  var wl=[];wl.push(brickS(4,4,296,ty,18,8));behind(s,wl,sol);return s;});

S('Bird table in the snow',['Breakfast for the Garden','Crumbs and Cold Feet','Roof of Snow','Queue at the Feeder','Hard Frost Visitors'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-10,10),gy=RR(R,168,174),ty=RR(R,92,100),tw=RR(R,44,48);
  // birds on the table edge and the roof
  perched(s,cx-f*20,ty,6,f);perched(s,cx+f*16,ty,5.5,-f);perched(s,cx+f*(tw-6),ty-46,5,-f);
  for(var c=0;c<6;c++){var x=cx+RR(R,-34,34);s.push(EP(x,ty-1.5,1.4,0.8).concat([[x+1.4,ty-1.5]]));}
  // roof with snow, posts, tray with lip
  var rf=[[cx-tw-8,ty-38],[cx,ty-62],[cx+tw+8,ty-38]];LY(s,sol,[[cx-tw-12,ty-36]].concat(cap42([cx-tw-12,ty-36],[cx,ty-64],6,R).slice(1)).concat(cap42([cx,ty-64],[cx+tw+12,ty-36],6,R).slice(1)).concat([[cx,ty-60]]).slice(0),0);
  LY(s,sol,[[cx-tw-8,ty-38],[cx,ty-58],[cx+tw+8,ty-38],[cx+tw+8,ty-34],[cx,ty-54],[cx-tw-8,ty-34]],0);behind(s,[zz(cx-tw,cx+tw,ty-50,ty-36,5)],sol.slice(0,-1));
  [cx-tw+4,cx+tw-4].forEach(function(x){LY(s,sol,RP(x-2,ty-36,x+2,ty),1,90);});
  var tr=[[cx-tw-4,ty],[cx+tw+4,ty],[cx+tw+4,ty+8],[cx-tw-4,ty+8]];LY(s,sol,tr,1.4,0);
  LY(s,sol,RP(cx-4,ty+8,cx+4,gy),1.4,90);LY(s,sol,[[cx-20,gy],[cx-4,gy-14],[cx+4,gy-14],[cx+20,gy]],0);
  // robin on the snow pecking, footprints
  perched(s,cx+f*70,gy+10,7,-f);var fp=[];for(var i=0;i<6;i++){var x=cx+f*(30+i*10),y=gy+12+(i%2)*4;fp.push([[x,y],[x+2,y-3],[x,y],[x-2,y-3],[x,y],[x,y+3]]);}behind(s,fp,sol);
  // hedge with snow on top, then the garden
  var hd=[[4,gy-6]];for(var x=4;x<=296;x+=10)hd.push([x,gy-40-RR(R,0,6)]);hd.push([296,gy-6]);behind(s,[hd,cap42([4,gy-42],[296,gy-42],5,R)],sol);behind(s,[hatch(hd,3,40)],sol.concat([RP(4,gy-6,296,196)]));sol.push(hd);
  var bg=[];snow42(bg,R,gy-6);behind(s,bg,sol);
  var tb=[];for(var t=0;t<3;t++){var x2=RR(R,20,280);tb.push([[x2,gy-40],[x2,gy-100]]);tb.push([[x2,gy-80],[x2+RR(R,-20,20),gy-110]]);}behind(s,tb,sol);
  return sky(s,R,gy-8,sol);});

S('Letter rack on a desk',['Bills, Postcards, Thanks','Answer by Friday','Pigeon-Holed','Third Class Post','Stamps Slightly Crooked'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-14,14),ty=RR(R,162,168),rw=RR(R,62,68);
  // envelopes sticking up from three slots, front to back
  var slots=[[ty-10,0],[ty-18,8],[ty-26,16]];
  for(var r=0;r<3;r++){var by=ty-10-r*10,n=RI(R,2,3);for(var e=0;e<n;e++){var w=RR(R,30,40),h=RR(R,34,48),x=cx-rw+12+e*(2*rw-24)/n+RR(R,0,10),lean=RR(R,-0.12,0.12),E=rot(RP(x,by-h,x+w,by+4),x+w/2,by,lean);
    var det=[rot([[x,by-h],[x+w/2,by-h+12],[x+w,by-h]],x+w/2,by,lean)];if(R()<0.6)det.push(rot(rect(x+w-11,by-h+4,x+w-3,by-h+13),x+w/2,by,lean));if(R()<0.5)det.push(rot([[x+6,by-h+24],[x+w-8,by-h+24]],x+w/2,by,lean));
    clipIn(s,det,E,sol.slice());LY(s,sol,E,0);}
    LY(s,sol,[[cx-rw,by],[cx+rw,by],[cx+rw,by+4],[cx-rw,by+4]],0);}
  // rack sides: fretwork ends
  [cx-rw,cx+rw].forEach(function(x,i){var P=[[x-4,ty],[x-4,ty-50],[x,ty-56],[x+4,ty-50],[x+4,ty]];LY(s,sol,P,1.2,90);});
  LY(s,sol,RP(cx-rw-8,ty-6,cx+rw+8,ty),1.6,0);
  // fountain pen, letter opener, inkwell
  var px=cx+f*RR(R,90,98);LY(s,sol,rot(RP(px-22,ty-4,px+22,ty),px,ty-2,f*0.08),1.2,0);LY(s,sol,rot([[px+22,ty-4],[px+32,ty-2],[px+22,ty]],px,ty-2,f*0.08),0);
  var ix=cx-f*RR(R,96,104);LY(s,sol,EP(ix,ty-30,6,3),0);LY(s,sol,[[ix-14,ty],[ix-14,ty-22],[ix-6,ty-28],[ix+6,ty-28],[ix+14,ty-22],[ix+14,ty]],1.8,f*70);
  LY(s,sol,rot([[ix+f*20,ty-2],[ix+f*70,ty-4],[ix+f*70,ty-1]],ix,ty,0),0);
  // desk with leather inset and a window behind
  var D=[[4,ty],[296,ty]];behind(s,[D,rows(4,296,ty+5,194,4.5)],sol);var vw=[];hills(vw,R,100,RR(R,14,22),3.2);treeR(vw,R,RR(R,90,210),100,RR(R,12,16),2.2);clipIn(s,vw,RP(60,20,240,120),sol.slice());var ins=RP(20,ty+4,280,ty+30);behind(s,[ins],sol);
  var wn=[];win(wn,60,20,180,100,0);wn.push(rows(4,296,6,ty-6,9));behind(s,wn.slice(0,-1),sol);behind(s,[wn[wn.length-1]],sol.concat([RP(60,20,240,120)]));return s;});

S('Ice hockey net and pucks',['Top Shelf','Crease Ice, Fresh Cut','Practice Before Dawn','Five Pucks Waiting','Red Pipes, White Mesh'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-14,14),gy=RR(R,138,144),w=RR(R,62,68),h=RR(R,56,62);
  // pucks and crossed sticks on the ice in front
  for(var p=0;p<5;p++){var x=cx+RR(R,-90,90),y=gy+RR(R,22,46);LY(s,sol,EP(x,y,7,2.6),0);LY(s,sol,[[x-7,y],[x-7,y+3]].concat(arc(x,y+3,7,2.6,PI,0).reverse()).concat([[x+7,y]]),1,0);}
  [[1,0.4],[-1,-0.35]].forEach(function(q){var d=q[0],a=q[1],b=[cx+d*60,gy+50],t=[b[0]-d*80,b[1]-60];LY(s,sol,tube([b,t],function(){return 1.8;}).P,0);LY(s,sol,[[b[0]-d*2,b[1]-3],[b[0]+d*24,b[1]-1],[b[0]+d*24,b[1]+4],[b[0]-d*2,b[1]+3]],1.2,0);});
  // goal frame: crossbar and posts, mesh behind inside
  var fr=[[cx-w,gy],[cx-w,gy-h],[cx+w,gy-h],[cx+w,gy]];LY(s,sol,tube(fr,function(){return 2.2;}).P,0);
  var back=[[cx-w,gy],[cx-w+10,gy-h+20],[cx+w-10,gy-h+20],[cx+w,gy],[cx+w-20,gy-26],[cx-w+20,gy-26]];var M=[[cx-w,gy-h],[cx+w,gy-h],[cx+w,gy],[cx-w,gy]];
  var mesh=[];H(mesh,M,6,50);H(mesh,M,6,-50);clipIn(s,mesh,M,sol.slice());
  // crease semicircle, red line, boards with an advert-free rail
  var ice=[];ice.push(arc(cx,gy,w+24,24,0,PI));ice.push([[4,gy+2],[296,gy+2]]);ice.push([[4,gy+64],[296,gy+64]]);for(var i=0;i<6;i++){var y=RR(R,gy+10,194),x=RR(R,10,240);ice.push([[x,y],[x+RR(R,30,70),y+RR(R,-3,3)]]);}behind(s,ice,sol);
  var bd=RP(4,gy-34,296,gy-6);behind(s,[[[4,gy-34],[296,gy-34]],[[4,gy-30],[296,gy-30]],[[4,gy-6],[296,gy-6]]],sol);
  var gl=[];for(var x=4;x<296;x+=24)gl.push([[x,gy-34],[x,gy-76]]);gl.push([[4,gy-76],[296,gy-76]]);behind(s,gl,sol);behind(s,[rows(4,296,gy-31,gy-8,4)],sol);
  var st=[];for(var y=8,k=0;y<gy-78;y+=7,k++){var b=bumps(4,296,y+4,3.5,9);if(k%2)b.reverse();st.push(b);}behind(s,[serp(st)],sol);
  return s;});

S('Quartz crystal cluster',['Six Sides to a Point','Grown in the Dark','Clear as Cold Water','Points in Every Direction','Geologist’s Shelf'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-10,10),by=RR(R,150,156);
  // hexagonal prisms fanning up from the matrix, drawn front to back
  var cr=[];for(var i=0;i<8;i++){var a=-PI/2+(i-3.5)*0.26+RR(R,-0.06,0.06),L=RR(R,56,104)*(1-Math.abs(i-4)*0.07),w=RR(R,10,15)*(1-Math.abs(i-4)*0.05),bx=cx+(i-4)*14+RR(R,-4,4);cr.push([bx,a,L,w,Math.abs(i-4)]);}
  cr.sort(function(a,b){return a[4]-b[4];});
  cr.forEach(function(c){var bx=c[0],a=c[1],L=c[2],w=c[3],ux=Math.cos(a),uy=Math.sin(a),nx=-uy,ny=ux,b=[bx,by-6],t=[bx+ux*L,by-6+uy*L],tip=[t[0]+ux*w*1.4,t[1]+uy*w*1.4];
    function P(p,k){return [p[0]+nx*w*k,p[1]+ny*w*k];}
    var body=[P(b,-1),P(t,-1),tip,P(t,1),P(b,1)];var facets=[[P(b,-0.3),P(t,-0.3),tip],[P(b,0.45),P(t,0.45),tip],[P(t,-1),P(t,-0.3),P(t,0.45),P(t,1)]];
    var sh=hatch([P(b,0.45),P(t,0.45),tip,P(t,1),P(b,1)],2.8,Math.atan2(uy,ux)*180/PI);clipIn(s,facets.concat(sh),body,sol.slice());LY(s,sol,body,0);});
  // rough matrix rock below, small crystals peeking
  var rk=blob([[cx-120,by+4],[cx-100,by-14],[cx-40,by-6],[cx+40,by-8],[cx+104,by-16],[cx+124,by+6],[cx+100,by+30],[cx-100,by+30]],5);
  var rt=[];for(var j=0;j<10;j++){var x=RR(R,cx-100,cx+100),y=RR(R,by,by+24);rt.push([[x,y],[x+4,y-4],[x+8,y],[x+4,y+3],[x,y]]);}rt.push(hatch(rk,3.4,f*35));clipIn(s,rt,rk,sol.slice());LY(s,sol,rk,0);
  // a wooden stand, label card, shelf and wall
  LY(s,sol,RP(cx-130,by+30,cx+130,by+38),1.6,0);var lx=cx+f*RR(R,112,120);LY(s,sol,[[lx-16,by+30],[lx-12,by+12],[lx+12,by+12],[lx+16,by+30]],0);behind(s,[[[lx-8,by+20],[lx+8,by+20]],[[lx-6,by+25],[lx+6,by+25]]],sol.slice(0,-1));
  var bg=[];tableS(bg,R,by+38,'none');behind(s,bg,sol);var w=[];H(w,RP(4,4,296,by+38),RR(R,7,8.5),90);behind(s,w,sol);return s;});


// big bird in profile, standing or perched: o = {neck, crest, beak, leg, tail, wingG}
function bird42(s,sol,R,x,b,sz,f,o){o=o||{};var nk=o.neck||0.9,by=b-sz*(o.leg||1.1),hc=[x+f*sz*1.05,by-sz*(0.7+nk*0.6)],hr=sz*0.36;
  var bk=o.beak||[0.55,0.18,0.1];LY(s,sol,[[hc[0]+f*hr*0.8,hc[1]-hr*0.2],[hc[0]+f*(hr+sz*bk[0]),hc[1]+sz*bk[2]],[hc[0]+f*hr*0.8,hc[1]+hr*0.45]],0);
  LY(s,sol,EP(hc[0]+f*hr*0.25,hc[1]-hr*0.15,hr*0.14,hr*0.14),1,0);
  if(o.crest){var cr=[[hc[0]-f*hr*0.2,hc[1]-hr*0.8]];for(var i=0;i<5;i++)cr.push([hc[0]-f*(hr*0.3+i*sz*0.12),hc[1]-hr*(1.3+0.25*Math.sin(i))-sz*0.1*i],[hc[0]-f*(hr*0.2+i*sz*0.12),hc[1]-hr*0.9]);LY(s,sol,cr,0);}
  if(o.beard)LS(s,sol,zz(hc[0]+f*hr*0.4-2,hc[0]+f*hr*0.4+2,hc[1]+hr*0.4,hc[1]+hr*1.3,1.4));
  LY(s,sol,EP(hc[0],hc[1],hr,hr*0.9),0);
  var wing=blob([[x+f*sz*0.7,by-sz*0.45],[x-f*sz*0.2,by-sz*0.72],[x-f*sz*1.5,by-sz*0.5],[x-f*sz*(1.9+(o.tail||0)),by+sz*0.05],[x-f*sz*0.6,by+sz*0.2],[x+f*sz*0.5,by+sz*0.05]],5);
  var feathers=[];for(var k=1;k<5;k++){var t=k/5;feathers.push(arc(x+f*sz*(0.4-t*1.8),by-sz*0.2,sz*0.35,sz*0.3,f>0?0.2:PI-0.2,f>0?1.6:PI-1.6));}
  clipIn(s,feathers.concat([hatch(wing,o.wingG||sz*0.16,f*25)]),wing,sol.slice());LY(s,sol,wing,0);
  var body=blob([[hc[0]-f*hr*0.4,hc[1]+hr*0.6],[x+f*sz*1.2,by-sz*0.2],[x+f*sz*0.9,by+sz*0.45],[x-f*sz*0.3,by+sz*0.55],[x-f*sz*1.6,by+sz*0.1],[x-f*sz*1.1,by-sz*0.5],[hc[0]-f*hr*0.9,hc[1]+hr*0.2]],5);
  if(o.belly)clipIn(s,[hatch(body,o.belly,0)],RP(x-sz*2,by+sz*0.05,x+sz*2,by+sz),sol.slice());
  LY(s,sol,body,0);
  if(o.leg!==0){[[0.15,0],[-0.25,0.1]].forEach(function(q){var lx=x+f*sz*q[0];LY(s,sol,RP(lx-sz*0.06,by+sz*0.45,lx+sz*0.06,b),0);LS(s,sol,[[lx-f*sz*0.15,b],[lx+f*sz*0.35,b]]);});}
  return body;}

S('Agate slice',['Bands Laid by Water','Cut and Polished','A Thin Stone Window','Rings Around a Hollow','Held to the Light'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-10,10),cy=RR(R,88,94);
  // nested wavy bands toward a crystal-lined hollow
  var base=[];for(var i=0;i<14;i++){var a=i/14*TAU;base.push([Math.cos(a)*(1+RR(R,-0.12,0.12)),Math.sin(a)*(1+RR(R,-0.12,0.12))]);}
  var n=RI(R,11,13),rx=RR(R,92,100),ry=RR(R,62,68);var bands=[];for(var k=0;k<n;k++){var t=1-k/n*0.82,wob=k%3===1?0.04:0;bands.push(blob(base.map(function(p,j){return [cx+f*6*(1-t)+p[0]*rx*t*(1+wob*Math.sin(j*2.1)),cy+p[1]*ry*t*(1+wob*Math.cos(j*1.7))];}),5));}
  var hol=bands[n-1];var cav=[];for(var m=0;m<8;m++){var a2=m/8*TAU,p=[cx+f*6*0.82+Math.cos(a2)*rx*0.14,cy+Math.sin(a2)*ry*0.14];cav.push([p,[p[0]+Math.cos(a2+PI)*6,p[1]+Math.sin(a2+PI)*6]]);}
  behind(s,cav,sol);LY(s,sol,hol,0);
  for(var k2=n-2;k2>=1;k2--){LY(s,sol,bands[k2],0);}
  var rim=bands[0];clipIn(s,[hatch(rim,1.6,-f*40)],rim,sol.slice());LY(s,sol,rim,0);
  // small brass easel holding it, shelf, wall
  LY(s,sol,[[cx-30,cy+ry-2],[cx-50,cy+ry+56],[cx-44,cy+ry+56],[cx-26,cy+ry+2]],0);LY(s,sol,[[cx+30,cy+ry-2],[cx+50,cy+ry+56],[cx+44,cy+ry+56],[cx+26,cy+ry+2]],0);
  var ty=cy+ry+56;var bg=[];tableS(bg,R,ty,'none');behind(s,bg,sol);var w=[];H(w,RP(4,4,296,ty),RR(R,8,9),0);behind(s,w,sol);return s;});

S('Galah on a fence',['Pink and Grey','Cheeky on the Wire','Crest Half Raised','Outback Morning','Dusk Chatter'],function(R){
  var s=[],sol=[],f=sgn(R),x=150+RR(R,-14,14),py=RR(R,128,134),sz=RR(R,26,29);
  bird42(s,sol,R,x,py,sz,f,{crest:1,beak:[0.32,0.2,0.22],leg:0.55,neck:0.5,tail:0.4,belly:2.2,wingG:3});
  // feet gripping the post, the post and wire fence
  LY(s,sol,RP(x-16,py,x+16,py+6),1.6,0);LY(s,sol,RP(x-10,py+6,x+10,190),0);behind(s,[zz(x-9,x+9,py+8,190,4)],sol.slice(0,-1));
  for(var w=0;w<3;w++){var y=py+12+w*18;LS(s,sol,[[4,y+2],[x-10,y]]);LS(s,sol,[[x+10,y],[296,y+3]]);}
  var px=x+f*RR(R,100,116);LY(s,sol,RP(px-6,py+4,px+6,190),1.4,90);LY(s,sol,RP(x-f*RR(R,100,116)-6,py+4,x-f*RR(R,100,116)+6,190),1.4,90);
  // gum tree and red ground
  var bg=[];var gy=RR(R,176,180);gnd(bg,R,gy);var tx=f>0?RR(R,30,60):RR(R,240,270);bg.push([[tx-6,gy],[tx-4,60],[tx-20,30]]);bg.push([[tx+6,gy],[tx+4,70],[tx+26,36]]);
  bg.push(scallop(tx-20,30,30,16,9,0.2));bg.push(scallop(tx+30,38,28,14,9,0.2));hills(bg,R,gy-2,RR(R,10,16),0);
  return fin(s,R,bg,sol,gy-3);});

S('Bearded vulture on a crag',['Bone Breaker','Rust-Orange Chest','Above the Gorge','Wedge-Tailed Watcher','Lord of the Ledges'],function(R){
  var s=[],sol=[],f=sgn(R),x=150+RR(R,-20,0)*f,gy=RR(R,118,126),sz=RR(R,30,34);
  bird42(s,sol,R,x,gy,sz,f,{beak:[0.6,0.12,0.18],beard:1,leg:0.7,neck:0.6,tail:1.3,belly:2.4,wingG:3.4});
  // crag the bird stands on, cracked and hatched
  var cr=[[4,196],[4,gy+10],[x-80,gy+2],[x-30,gy-2],[x+40,gy],[x+90,gy+14],[x+120,gy+40],[x+140,196]];
  var ck=[];for(var i=0;i<5;i++){var cxk=RR(R,20,x+100),cyk=RR(R,gy+16,186);ck.push([[cxk,cyk],[cxk+RR(R,-8,8),cyk+10],[cxk+RR(R,-4,4),cyk+20]]);}
  ck.push(hatch(cr,3.8,f*60));clipIn(s,ck,cr,sol.slice());LY(s,sol,cr,0);
  // gorge below with distant peaks
  var bg=[];peaks(bg,R,gy+40,RR(R,70,90),RI(R,3,4),2.6);bg.push([[4,gy+70],[296,gy+70]]);var p2=[],d=1;for(var y=gy+76;y<195;y+=8){var w=wave(4,296,y,1.2,30,y);if(d<0)w.reverse();A(p2,w);d=-d;}bg.push(p2);
  behind(s,bg,sol);return sky(s,R,gy+38,sol);});

S('Great bustard in a field',['Heaviest Flyer','Whiskers in the Wheat','Display at First Light','Steppe Walker','Puffed and Proud'],function(R){
  var s=[],sol=[],f=sgn(R),x=150+RR(R,-14,14),gy=RR(R,160,166),sz=RR(R,30,34);
  bird42(s,sol,R,x,gy,sz,f,{beak:[0.36,0.12,0.1],leg:1.4,neck:1.3,tail:0.6,belly:0,wingG:3});
  var hx=x+f*sz*1.05,hy=gy-sz*1.4-sz*(0.7+1.3*0.6);LS(s,sol,[[hx+f*sz*0.1,hy+sz*0.2],[hx-f*sz*0.3,hy+sz*0.6],[hx-f*sz*0.5,hy+sz*0.5]]);LS(s,sol,[[hx+f*sz*0.15,hy+sz*0.25],[hx-f*sz*0.1,hy+sz*0.75]]);
  // barred back pattern over the wing already; tall grass at the feet
  LS(s,sol,tufts(x-60,x+60,gy+2,14,R));
  // a second bird far off, crop rows, hedgerow
  var x2=x-f*RR(R,96,110);bird42(s,sol,R,x2,gy-26,12,-f,{beak:[0.36,0.12,0.1],leg:1.2,neck:1.1,tail:0.5,wingG:2});
  var bg=[];furrows(bg,R,gy-24,30,150);for(var t=0;t<5;t++)bush(bg,[],R,RR(R,10,290),gy-25,RR(R,10,18),RR(R,8,12),2.4);
  return fin(s,R,bg,sol,gy-26);});

S('Hornero on its mud nest',['Ovenbird','Built of Clay and Straw','Two Rooms and a Door','Fence-Post Bakery','Sun-Dried Home'],function(R){
  var s=[],sol=[],f=sgn(R),px=150+RR(R,-10,10),pt=RR(R,104,110);
  // the bird standing on top of the dome
  var nw=RR(R,40,44),nh=RR(R,46,50);bird42(s,sol,R,px-f*4,pt-nh+4,12,f,{beak:[0.5,0.12,0.12],leg:0.9,neck:0.6,tail:0.4,wingG:2.4});
  // mud oven: dome with side entrance and lumpy texture
  var dome=[[px-nw,pt]].concat(arc(px,pt,nw,nh,PI,TAU).slice(1)).concat([[px+nw,pt]]);var door=archP(px+f*nw*0.45,pt-4,7,8);
  var tex=[];for(var i=0;i<12;i++){var a=RR(R,PI*1.05,PI*1.95),d=RR(R,0.3,0.9);tex.push(arc(px+Math.cos(a)*nw*d,pt+Math.sin(a)*nh*d,RR(R,4,7),RR(R,2,3),0,PI));}tex.push(hatch(dome,2.6,f*40));
  LY(s,sol,door,1.2,90);clipIn(s,tex,dome,sol.slice());LY(s,sol,dome,0);
  // fence post with wire, crossbar it sits on
  LY(s,sol,RP(px-nw-6,pt,px+nw+6,pt+6),1.4,0);var P=RP(px-10,pt+6,px+10,186);clipIn(s,[zz(px-10,px+10,pt+6,186,3.6)],P,sol.slice());LY(s,sol,P,0);
  for(var w=0;w<3;w++){var y=pt+24+w*20;LS(s,sol,[[4,y+3],[px-10,y]]);LS(s,sol,[[px+10,y],[296,y+2]]);}
  // pampas behind: grasses and a lone tree
  var bg=[];var gy=RR(R,178,182);gnd(bg,R,gy);for(var g=0;g<3;g++)bg.push(tufts(4,296,gy-g*6,RR(R,8,14),R));var tx=f>0?RR(R,240,270):RR(R,30,60);bg.push([[tx,gy],[tx,gy-60]]);bg.push(scallop(tx,gy-74,30,18,10,0.2));
  return fin(s,R,bg,sol,gy-14);});

S('Basilisk lizard on water',['Running on the River','Feet Faster Than Sinking','Crest Up, Splash Down','Across the Shallows','Sprint to the Far Bank'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-10,10),wy=RR(R,128,134),sz=RR(R,1,1.1);
  function X(x){return cx+f*x*sz;}function Y(y){return wy+y*sz;}
  // splash rings where the feet strike
  [[-20,4],[20,2],[-48,6]].forEach(function(q,i){var x=X(q[0]),y=wy+q[1];LY(s,sol,EP(x,y,18-i*3,4),0);LS(s,sol,[[x-8,y-1],[x-12,y-12],[x-4,y-3],[x,y-14],[x+4,y-3],[x+10,y-11],[x+8,y-1]]);});
  // upright body, head with crest, long tail trailing low
  var hd=[[X(36),Y(-78)],[X(56),Y(-72)],[X(56),Y(-66)],[X(36),Y(-62)],[X(30),Y(-70)]];LY(s,sol,EP(X(42),Y(-73),2,2),1,0);LY(s,sol,hd,0);
  LY(s,sol,[[X(30),Y(-74)],[X(24),Y(-96)],[X(18),Y(-74)]],1.2,90);
  var crest=[[X(26),Y(-66)]];for(var i=0;i<7;i++)crest.push([X(20-i*6),Y(-64+i*4-10)],[X(17-i*6),Y(-60+i*4)]);LY(s,sol,crest,0);
  var body=blob([[X(34),Y(-64)],[X(22),Y(-58)],[X(-6),Y(-30)],[X(-20),Y(-24)],[X(-14),Y(-16)],[X(8),Y(-22)],[X(30),Y(-48)]],5);
  clipIn(s,[hatch(body,2,f*45)],body,sol.slice());LY(s,sol,body,0);
  var tail=tube(curve([[X(-16),Y(-20)],[X(-60),Y(-14)],[X(-110),Y(-4)],[X(-140),Y(-2)]],6),function(u){return 5*(1-u)+0.6;});clipIn(s,[zz(X(-140)<X(-16)?X(-140):X(-16),X(-140)<X(-16)?X(-16):X(-140),Y(-24),Y(0),6)],tail.P,sol.slice());LY(s,sol,tail.P,0);
  // legs: one stretched forward, one kicked back; arms tucked
  LY(s,sol,tube([[X(0),Y(-24)],[X(18),Y(-12)],[X(20),Y(2)]],function(){return 2.2;}).P,0);LY(s,sol,tube([[X(-10),Y(-22)],[X(-34),Y(-14)],[X(-20),Y(4)]],function(){return 2.2;}).P,0);
  LY(s,sol,tube([[X(22),Y(-50)],[X(32),Y(-40)],[X(26),Y(-34)]],function(){return 1.6;}).P,0);
  // river and jungle bank
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+5,195,RR(R,5.5,6.5),1.1)));
  var bk=wy-RR(R,18,26);bg.push([[4,bk],[296,bk]]);for(var t=0;t<6;t++){var x=RR(R,10,290);bg.push([[x,bk],[x+RR(R,-6,6),bk-50]]);for(var j=0;j<3;j++){var y=bk-26-j*10;bg.push(lens([x,y],[x+(j%2?-1:1)*RR(R,18,26),y-8],4));}}
  H(bg,RP(4,bk,296,wy),3,0);
  behind(s,bg,sol);return sky(s,R,bk,sol);});

S('Horned lizard on a rock',['Crown of Thorns','Flat and Patient','Desert Disguise','Warming at Noon','Spines and Speckles'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-10,10),ry=RR(R,128,134),sz=RR(R,1.05,1.15);
  function X(x){return cx+f*x*sz;}function Y(y){return ry+y*sz;}
  // head with horns, eye
  var hd=[[X(40),Y(-20)],[X(62),Y(-16)],[X(66),Y(-10)],[X(56),Y(-6)],[X(40),Y(-6)]];LY(s,sol,EP(X(52),Y(-14),2.4,2),1,0);
  for(var h=0;h<4;h++){var hx=X(38+h*5);LY(s,sol,[[hx-2,Y(-19+h)],[hx-f*6,Y(-32+h*2)],[hx+2,Y(-19+h)]],0);}LY(s,sol,hd,0);
  // flat round body fringed with spines, back pattern of spots
  var body=EP(X(4),Y(-14),40*sz,16*sz);var fr=[];for(var i=0;i<body.length;i+=3){var p=body[i],a=Math.atan2(p[1]-Y(-14),p[0]-X(4));fr.push([p[0],p[1]],[p[0]+Math.cos(a)*4,p[1]+Math.sin(a)*3]);}
  var sp=[];for(var k=0;k<8;k++){var x=X(-24+k*7),y=Y(-18+(k%2)*6);sp.push(arc(x,y,4,3,0,TAU));}sp.push(hatch(body,2.4,f*30));clipIn(s,sp,body,sol.slice());
  LY(s,sol,fr.filter(function(p){return p[1]<=Y(-14);}),0);LY(s,sol,body,0);
  // legs splayed, tail short and spiky
  [[24,-4,36,6],[-20,-4,-34,6],[18,-2,26,4],[-14,-2,-22,4]].forEach(function(q){LY(s,sol,tube([[X(q[0]),Y(q[1])],[X(q[2]),Y(q[3])]],function(){return 2.4;}).P,0);LS(s,sol,[[X(q[2]-3),Y(q[3])],[X(q[2]+5),Y(q[3]+1)]]);});
  LY(s,sol,tube([[X(-34),Y(-10)],[X(-60),Y(-6)]],function(u){return 3.6*(1-u)+0.5;}).P,0);
  // the rock and desert plants
  var rk=blob([[X(-100),Y(2)],[X(-80),Y(-4)],[X(80),Y(-6)],[X(110),Y(6)],[X(116),Y(40)],[X(-110),Y(44)]],5);var ck=[hatch(rk,3,f*-30)];for(var c=0;c<4;c++){var cx2=RR(R,cx-90,cx+90);ck.push([[cx2,ry+6],[cx2+RR(R,-6,6),ry+20],[cx2+RR(R,-4,4),ry+34]]);}clipIn(s,ck,rk,sol.slice());LY(s,sol,rk,0);
  var bg=[];var gy=ry+40;gnd(bg,R,gy,3.6,0);for(var t=0;t<4;t++){var tx=RR(R,10,290);bg.push(spiky(tx,gy-6,4,8,9,R));}peaksMini&&bg.push([[4,gy-30],[60,gy-44],[120,gy-38],[200,gy-50],[296,gy-34]]);
  return fin(s,R,bg,sol,gy-2);});

S('Decorator crab',['Wearing the Seabed','Sponge Hat, Weed Coat','Hidden in Plain Sight','Dressed for the Reef','Slow Walk on the Sand'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-10,10),cy=RR(R,114,120);
  // decorations stuck on the shell: weed fronds, a sponge, small anemones
  for(var i=0;i<6;i++){var bx=cx-40+i*16+RR(R,-3,3),by=cy-22-Math.sin((i+0.5)/6*PI)*10,L=RR(R,22,40);LS(s,sol,curve([[bx,by],[bx+RR(R,-8,8),by-L*0.5],[bx+RR(R,-12,12),by-L]],6));LS(s,sol,lens([bx,by-L*0.5],[bx+(i%2?-12:12),by-L*0.7],3));}
  var spg=blob([[cx+f*8,cy-30],[cx+f*22,cy-48],[cx+f*38,cy-40],[cx+f*36,cy-26]],4);clipIn(s,[dia42(cx-20,cx+60,cy-38,6,1.4,R),dia42(cx-20,cx+60,cy-32,6,1.4,R)],spg,sol.slice());LY(s,sol,spg,0);
  for(var a=0;a<2;a++){var ax=cx-f*(24-a*14),ay=cy-30;LY(s,sol,RP(ax-3,ay-8,ax+3,ay),0);LY(s,sol,[[ax-7,ay-8],[ax-6,ay-14],[ax-3,ay-9],[ax,ay-15],[ax+3,ay-9],[ax+6,ay-14],[ax+7,ay-8]],0);}
  // eyes on stalks, carapace pear-shaped and bumpy
  [[-8,-1],[8,1]].forEach(function(q){var ex=cx+f*(44+q[0]*0.3);LS(s,sol,[[ex,cy-14],[ex+f*4,cy-24+q[1]]]);LY(s,sol,EP(ex+f*4,cy-26+q[1],2.4,2.4),1,0);});
  var cp=blob([[cx-48,cy-4],[cx-40,cy-24],[cx,cy-32],[cx+f*42,cy-24],[cx+f*52,cy-10],[cx+f*40,cy+8],[cx-30,cy+10]].map(function(p){return p;}),5);
  clipIn(s,[hatch(cp,2.6,f*30)],cp,sol.slice());LY(s,sol,warty42(cp,3,1.6),0);
  // legs: four pairs, long and jointed; claws in front
  for(var l=0;l<4;l++){[1,-1].forEach(function(sd){var bx=cx-22+l*14,b=[bx,cy+6],k=[bx-sd*20-l*4*sd,cy+10+l*2],t=[k[0]-sd*10,cy+48];LY(s,sol,tube([b,k,t],function(u){return 2.4-u*1.4;}).P,0);});}
  var cl=[cx+f*50,cy+4];LY(s,sol,tube([cl,[cl[0]+f*14,cl[1]+18]],function(){return 3;}).P,0);LY(s,sol,[[cl[0]+f*12,cl[1]+16],[cl[0]+f*26,cl[1]+26],[cl[0]+f*18,cl[1]+30],[cl[0]+f*10,cl[1]+24]],1.2,0);
  // seabed with ripples and rocks, kelp
  var bg=[];var bed=[];var by=cy+46;for(var x=4;x<=296;x+=4)bed.push([x,by+3*Math.sin(x/31)+2*Math.sin(x/11)]);bg.push(bed);var p=[],d=1;for(var yy=by+8;yy<196;yy+=5){var w=wave(4,296,yy,1,RR(R,14,24),R()*6);if(d<0)w.reverse();A(p,w);d=-d;}bg.push([[4,bed[0][1]]].concat(p));
  for(var k2=0;k2<4;k2++){var kx=RR(R,10,290),h=RR(R,60,120),pts=[];for(var t=0;t<=8;t++)pts.push([kx+6*Math.sin(t*0.9+k2),by-h*t/8]);bg.push(curve(pts,6));}
  behind(s,bg,sol);
  return skyFill(s,by-2,7.5,6,5,sol);});

S('Pond skaters on a pond',['Walking on Water','Dimples in the Surface','Long Legs, Light Feet','Still Pond, Summer','Surface Tension'],function(R){
  var s=[],sol=[],f=sgn(R);
  // three skaters, big close-up, each with six legs and dimples where the feet press
  function skater(cx,cy,sc,a){var u=[Math.cos(a),Math.sin(a)],n=[-u[1],u[0]];function P(x,y){return [cx+(u[0]*x+n[0]*y)*sc,cy+(u[1]*x+n[1]*y)*sc*0.6];}
    var legs=[[[6,0],[14,4],[18,6]],[[2,0],[-10,22],[-30,30]],[[-2,0],[-18,14],[-46,18]]];
    legs.forEach(function(L){[1,-1].forEach(function(sd){var pts=L.map(function(q){return P(q[0],q[1]*sd);});LS(s,sol,pts);var e=pts[pts.length-1];LY(s,sol,EP(e[0],e[1],5*sc,2*sc),0);LS(s,sol,arc(e[0],e[1],9*sc,3.6*sc,PI*0.1,PI*0.9));});});
    var b=[P(18,0),P(12,2.4),P(-4,3),P(-20,1.8),P(-24,0),P(-20,-1.8),P(-4,-3),P(12,-2.4)];LY(s,sol,b,1.2,a*180/PI+90);LY(s,sol,[P(18,0),P(30,3),P(18,0.4),P(30,-3)].concat([P(18,0)]),0);}
  skater(150+RR(R,-20,20),RR(R,100,110),RR(R,2.3,2.6),RR(R,-0.3,0.3)+(f>0?0:PI));skater(RR(R,60,80),RR(R,150,160),RR(R,1.5,1.7),RR(R,0.3,0.6));skater(RR(R,220,240),RR(R,50,60),RR(R,1.2,1.4),RR(R,2.6,3));
  // lily pads with notches, a reed stem
  for(var l=0;l<3;l++){var lx=l===0?RR(R,240,270):l===1?RR(R,30,60):RR(R,140,180),ly=l===2?RR(R,170,180):RR(R,30,170),r=RR(R,22,30);var pad=arc(lx,ly,r,r*0.55,0.15,TAU-0.15).concat([[lx,ly]]);clipIn(s,[hatch(pad,3,40)],pad,sol.slice());LY(s,sol,pad,0);}
  // water: soft ripple rows, reflections of reeds
  var bg=[waterS(R,4,296,8,194,RR(R,6.5,7.5),0.9)];for(var r2=0;r2<4;r2++){var x=RR(R,20,280);bg.push([[x,4],[x+RR(R,-4,4),40]]);}behind(s,bg,sol);return s;});

S('Lamp post in the snow',['Lit at Four O’Clock','Snow Under the Lamp','Cast-Iron Evening','Footprints to the Gate','Gaslight Quiet'],function(R){
  var s=[],sol=[],f=sgn(R),lx=150+f*RR(R,10,30),gy=RR(R,168,174);
  // lantern head with snow cap and glow lines
  var ly=RR(R,34,40);LY(s,sol,cap42([lx-16,ly-4],[lx+16,ly-4],5,R).concat([[lx+16,ly-4]]),0);LY(s,sol,[[lx-16,ly-4],[lx,ly-16],[lx+16,ly-4]],0);
  var lan=[[lx-12,ly-4],[lx+12,ly-4],[lx+8,ly+26],[lx-8,ly+26]];clipIn(s,[[[lx,ly-4],[lx,ly+26]],[[lx-10,ly+10],[lx+10,ly+10]]],lan,sol.slice());LY(s,sol,lan,0);
  LY(s,sol,RP(lx-10,ly+26,lx+10,ly+30),0);
  // crossbar for the ladder, fluted column, base
  LY(s,sol,RP(lx-18,ly+40,lx+18,ly+43),0);var col=[[lx-4,ly+30],[lx+4,ly+30],[lx+6,gy-30],[lx-6,gy-30]];clipIn(s,[zz(lx-6,lx+6,ly+30,gy-30,3)],col,sol.slice());LY(s,sol,col,0);
  var bs=[[lx-6,gy-30],[lx+6,gy-30],[lx+12,gy-14],[lx+14,gy],[lx-14,gy],[lx-12,gy-14]];LY(s,sol,bs,1.6,f*70);LY(s,sol,cap42([lx-15,gy-2],[lx+15,gy-2],4,R),0);
  // bench with snow, railings, footprints
  var bx=lx-f*RR(R,80,90);LY(s,sol,cap42([bx-40,gy-28],[bx+40,gy-28],4,R),0);LY(s,sol,RP(bx-40,gy-28,bx+40,gy-24),0);LY(s,sol,RP(bx-40,gy-50,bx+40,gy-34),0);behind(s,[rows(bx-38,bx+38,gy-48,gy-36,4)],sol.slice(0,-1));
  [bx-34,bx+34].forEach(function(x){LY(s,sol,RP(x-2,gy-24,x+2,gy),0);});
  var fp=[];for(var i=0;i<9;i++){var x=lx+f*(20+i*16),y=gy+8+i*3+(i%2)*4;fp.push(EP(x,y,2.4,4).concat([[x+2.4,y]]));}behind(s,fp,sol);
  var rl=[[[4,gy-20],[296,gy-20]],[[4,gy-36],[296,gy-36]],comb(4,296,gy-20,20,8)];behind(s,rl,sol);
  var bg=[];snow42(bg,R,gy);var hs=[];hx=4;var hx=4;while(hx<296){var w=RR(R,40,60),h=RR(R,50,80);bg.push([[hx,gy-36],[hx,gy-36-h],[hx+w,gy-36-h],[hx+w,gy-36]]);bg.push(cap42([hx,gy-36-h],[hx+w,gy-36-h],5,R));win(bg,hx+w*0.3,gy-30-h*0.7,w*0.4,h*0.35,2);hx+=w+RR(R,4,10);}
  behind(s,bg,sol);return sky(s,R,gy-37,sol);});

S('Bagatelle board',['Pins and a Rolling Ball','Parlour Game','Ninety in the Top Cup','Arched and Polished','One More Shot'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-8,8),ty=RR(R,176,180),bw=RR(R,74,78),top=RR(R,18,24);
  // cue resting across, balls in the tray
  LY(s,sol,tube([[cx-f*40,ty-8],[cx+f*150,ty-26]],function(u){return 2.4-u*1.2;}).P,0);
  for(var b=0;b<5;b++){var bx=cx-30+b*12;LY(s,sol,EP(bx,ty-18,5,5),0);}
  // board: arched top, pins in rows, cups with little gates
  var B=[[cx-bw,ty-10],[cx-bw,top+bw*0.6]].concat(arc(cx,top+bw*0.6,bw,bw*0.6,PI,TAU).slice(1)).concat([[cx+bw,ty-10]]);
  var inner=[[cx-bw+8,ty-26],[cx-bw+8,top+bw*0.6]].concat(arc(cx,top+bw*0.6,bw-8,bw*0.6-8,PI,TAU).slice(1)).concat([[cx+bw-8,ty-26]]);
  var cups=[];var cp=[[cx,top+30],[cx-30,top+56],[cx+30,top+56],[cx-46,top+88],[cx,top+80],[cx+46,top+88],[cx-20,top+112],[cx+20,top+112]];cp.forEach(function(q){cups.push(EP(q[0],q[1],5,5).concat([[q[0]+5,q[1]]]));cups.push(arc(q[0],q[1]+2,8,6,0.2,PI-0.2));});
  var pins=[];for(var r=0;r<5;r++){var y=top+44+r*22;for(var x=cx-bw+18+(r%2)*9;x<cx+bw-14;x+=18)pins.push([[x,y-1.5],[x,y+1.5]]);}
  var tray=RP(cx-bw+8,ty-26,cx+bw-8,ty-12);var chan=[[cx+bw-18,ty-26],[cx+bw-18,top+bw*0.4]];
  clipIn(s,cups.concat(pins).concat([chan,rows(cx-bw+10,cx+bw-10,ty-24,ty-14,3)]),inner,sol.slice());
  LY(s,sol,inner,0);LY(s,sol,B,0);
  // table and parlour wall with wallpaper
  var bg=[];tableS(bg,R,ty,'stripes');behind(s,bg,sol);return s;});

S('Revolving door',['Round and In','Four Panes Turning','Out of the Cold','Brass Push Bars','Hotel Entrance'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-8,8),gy=RR(R,172,176),rw=RR(R,48,52),h=RR(R,96,104),top=gy-h;
  // a figure stepping through one quarter
  figure(s,sol,cx+f*12,gy-4,RR(R,60,66),f,1);
  // wings of the door at an angle: front edges and push bars, drum glass with highlights
  var ang=RR(R,0.3,0.7);for(var k=0;k<2;k++){var a=ang+k*PI/2,x=cx+Math.cos(a)*rw*0.95;var P=[[cx,top+8],[x,top+8],[x,gy-6],[cx,gy-6]];LY(s,sol,RP(Math.min(cx,x)+4,gy-56,Math.max(cx,x)-4,gy-52),0);LY(s,sol,P,0);}
  LY(s,sol,RP(cx-2,top+8,cx+2,gy-6),0);
  var drum=[[cx-rw,top+8],[cx+rw,top+8],[cx+rw,gy-6]].concat(arc(cx,gy-6,rw,8,0,PI).slice(1));clipIn(s,[[[cx-rw+8,top+16],[cx-rw+8,gy-16]],[[cx+rw-10,top+16],[cx+rw-10,gy-16]],[[cx-rw+14,top+30],[cx-rw+24,top+20]]],drum,sol.slice());LY(s,sol,drum,0);
  // canopy drum top, floor disc
  LY(s,sol,EP(cx,top+8,rw,8),0);LY(s,sol,[[cx-rw-4,top+8],[cx-rw-4,top-14],[cx+rw+4,top-14],[cx+rw+4,top+8]],1.6,0);LY(s,sol,EP(cx,top-14,rw+4,8),0);
  LY(s,sol,EP(cx,gy-4,rw+8,8),0);
  // potted bay trees either side, steps, facade with name-free plaque and columns
  [cx-rw-36,cx+rw+36].forEach(function(x){LY(s,sol,EP(x,gy-74,18,18),0);LS(s,sol,spiky(x,gy-74,18,3,18,R));LY(s,sol,RP(x-1.5,gy-56,x+1.5,gy-26),0);LY(s,sol,[[x-12,gy-26],[x+12,gy-26],[x+9,gy],[x-9,gy]],1.6,90);});
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+4,194,6));
  [cx-rw-70,cx+rw+70].forEach(function(x){bg.push(rect(x-8,8,x+8,gy));H(bg,RP(x+2,8,x+8,gy),2,90);});bg.push(rect(cx-60,top-36,cx+60,top-20));
  H(bg,RP(4,4,296,gy),RR(R,9,10),0);behind(s,bg,sol);return s;});

S('Tin can telephone',['Can You Hear Me Now','Kitchen to Treehouse','String Pulled Taut','Two Cans and a Secret','Over the Fence'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,174,178);
  // two cans on the string: one held at a window, one on a treehouse rail
  var a=[150-f*RR(R,90,100),RR(R,90,100)],b=[150+f*RR(R,74,86),RR(R,54,62)];
  function can(p,d){var c=[[p[0],p[1]-9],[p[0]+d*16,p[1]-8],[p[0]+d*16,p[1]+8],[p[0],p[1]+9]];clipIn(s,[zz(Math.min(p[0],p[0]+d*16),Math.max(p[0],p[0]+d*16),p[1]-8,p[1]+8,2.5)],c,sol.slice());LY(s,sol,EP(p[0],p[1],3,9),0);LY(s,sol,c,0);}
  can([a[0]+f*16,a[1]],-f);can([b[0]-f*16,b[1]],f);LS(s,sol,[[a[0]+f*16,a[1]],[b[0]-f*16,b[1]]]);
  // window on the house side
  var wx=a[0]-f*10;LY(s,sol,RP(wx-24,a[1]+14,wx+24,a[1]+18),0);win(s,wx-20,a[1]-34,40,48,0);sol.push(RP(wx-20,a[1]-34,wx+20,a[1]+14));
  var hs=f>0?RP(4,20,wx+34,gy):RP(wx-34,20,296,gy);behind(s,[brickS(hs[0][0],24,hs[1][0],gy,16,8)],sol);LY(s,sol,hs,0);
  // treehouse platform with railing on the trunk
  var tx=b[0]+f*14;LY(s,sol,RP(tx-34,b[1]+12,tx+34,b[1]+18),1.4,0);LS(s,sol,comb(tx-34,tx+34,b[1]+12,16,6));LY(s,sol,[[tx-30,b[1]-6],[tx,b[1]-40],[tx+30,b[1]-6]],2.4,f*20);
  var T=[[tx-10,gy],[tx-8,b[1]+18],[tx+8,b[1]+18],[tx+10,gy]];clipIn(s,[zz(tx-9,tx+9,b[1]+18,gy,4)],T,sol.slice());LY(s,sol,T,0);
  var lad=[];ladder(lad,[tx-f*16,b[1]+18],[tx-f*24,gy],7,8);behind(s,lad,sol);
  var cr=[];cr.push(scallop(tx,b[1]-46,40,20,10,0.15));behind(s,cr,sol);
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,6,R));hills(bg,R,gy-1,RR(R,22,32),4);behind(s,bg,sol);return sky(s,R,gy-1,sol);});

S('Clothes airer by a radiator',['Wednesday Washing','Socks in Pairs','Drying Indoors Again','Towels on the Rungs','Rainy Day Laundry'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,10,30),fy=RR(R,168,172),aw=RR(R,62,68),ah=RR(R,86,92),top=fy-ah;
  // things hanging on the top rails
  var rails=[top,top+22,top+44];
  var items=[];var x=cx-aw+8;while(x<cx+aw-20){var w=RR(R,14,30),k=RI(R,0,2),y=rails[RI(R,0,2)];if(k===0){items.push([[x,y],[x+w,y],[x+w,y+RR(R,20,30)],[x,y+RR(R,20,30)]]);}else if(k===1){items.push([[x,y],[x+6,y],[x+6,y+18],[x+12,y+24],[x+8,y+28],[x,y+20]]);w=12;}else{items.push([[x,y],[x+w,y],[x+w-3,y+14],[x+3,y+14]]);}x+=w+RR(R,4,8);}
  items.forEach(function(P,i){var det=i%2?[hatch(P,2.2,i%3?0:90)]:[rows(P[0][0]+1,P[1][0]-1,P[0][1]+3,P[2][1]-2,4)];clipIn(s,det,P,sol.slice());LY(s,sol,P,0);});
  // airer frame: rails and splayed legs
  rails.forEach(function(y){LY(s,sol,RP(cx-aw,y-1,cx+aw,y+1),0);});
  [[cx-aw,cx-aw-14],[cx+aw,cx+aw+14],[cx-aw+10,cx-aw+24],[cx+aw-10,cx+aw-24]].forEach(function(q){LY(s,sol,tube([[q[0],top-2],[q[1],fy]],function(){return 1.4;}).P,0);});
  // radiator under the window
  var rx=cx-f*(aw+70),rw=40;var RD=RP(rx-rw,fy-60,rx+rw,fy-14);clipIn(s,[zz(rx-rw,rx+rw,fy-58,fy-16,4)],RD,sol.slice());LY(s,sol,RD,0);LY(s,sol,RP(rx-rw+4,fy-14,rx-rw+8,fy),0);LY(s,sol,RP(rx+rw-8,fy-14,rx+rw-4,fy),0);
  var wn=[];win(wn,rx-34,fy-150,68,74,0);wn.push(cubic([rx-34,fy-150],[rx-30,fy-120],[rx-44,fy-100],[rx-40,fy-70],12));behind(s,wn,sol);sol.push(RP(rx-34,fy-150,rx+34,fy-76));
  var rm=[];room(rm,R,fy,sol,'stripes');A(s,rm);return s;});

S('Sandpit in a playground',['Castles Before Lunch','Bucket, Spade, Moat','Wooden Edge, Soft Sand','Diggers Hard at Work','After School'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-8,8),gy=RR(R,120,126);
  // sandcastle with towers and flag, bucket and spade, toy digger
  var cb=gy+40;var tow=[[cx-30,cb],[cx-30,cb-26],[cx-14,cb-26],[cx-14,cb-14],[cx+14,cb-14],[cx+14,cb-30],[cx+30,cb-30],[cx+30,cb]];LY(s,sol,merlons(cx-30,cx-14,cb-26,4,4),0);LY(s,sol,merlons(cx+14,cx+30,cb-30,4,4),0);
  LS(s,sol,[[cx+22,cb-34],[cx+22,cb-50],[cx+32,cb-46],[cx+22,cb-42]]);LY(s,sol,archP(cx,cb,6,4),1.2,90);clipIn(s,[hatch(tow,2.6,f*30)],tow,sol.slice());LY(s,sol,tow,0);
  LY(s,sol,arc(cx,cb+2,46,8,0,PI).concat([[cx-46,cb+2]]),0);
  var bx=cx-f*RR(R,72,80),bb=cb+10;LY(s,sol,arc(bx,bb-30,16,10,PI*1.1,TAU-0.1*PI),0);LY(s,sol,EP(bx,bb-30,14,4),0);LY(s,sol,[[bx-14,bb-30],[bx+14,bb-30],[bx+11,bb],[bx-11,bb]],0);behind(s,[[[bx-13,bb-20],[bx+13,bb-20]],[[bx-12,bb-12],[bx+12,bb-12]]],sol.slice(0,-1));
  var spx=bx+f*24;LY(s,sol,tube([[spx,bb-40],[spx+f*14,bb-4]],function(){return 1.4;}).P,0);LY(s,sol,[[spx+f*10,bb-6],[spx+f*22,bb-8],[spx+f*20,bb+4],[spx+f*14,bb+6]],0);
  var dx=cx+f*RR(R,70,80),db=cb+8;LY(s,sol,[[dx-f*24,db-4],[dx-f*44,db-20],[dx-f*36,db-26],[dx-f*18,db-14]],1.6,0);LY(s,sol,RP(dx-18,db-24,dx+18,db-8),0);LY(s,sol,RP(dx-4,db-38,dx+14,db-24),0);tyre(s,sol,dx-10,db-4,6,1.2);tyre(s,sol,dx+10,db-4,6,1.2);
  // sandpit frame in perspective
  var IN=[[30,gy],[270,gy],[290,194],[10,194]];var sand=[];var d=1;for(var y=gy+4;y<194;y+=RR(R,6,8)){var w=wave(4,296,y,1,RR(R,20,30),R()*6);if(d<0)w.reverse();A(sand,w);d=-d;}clipIn(s,[sand],IN,sol.slice());
  LY(s,sol,[[22,gy-6],[278,gy-6],[296,194],[4,194]],0);behind(s,[[[30,gy],[270,gy]],[[22,gy-6],[30,gy]],[[278,gy-6],[270,gy]]],sol.slice(0,-1));sol.push(IN);
  // slide and swings behind, grass
  var sx=f>0?220:80;var bg=[];bg.push([[sx,gy-8],[sx+f*10,gy-90]]);bg.push([[sx+f*24,gy-8],[sx+f*30,gy-90]]);bg.push([[sx+f*10,gy-90],[sx+f*30,gy-90]]);bg.push([[sx+f*30,gy-90],[sx+f*80,gy-10],[sx+f*90,gy-8]]);bg.push([[sx+f*20,gy-90],[sx+f*70,gy-10]]);
  for(var r=1;r<9;r++){var yy=gy-8-r*9;bg.push([[sx+f*r*1.1,yy],[sx+f*(24+r*0.7),yy]]);}
  var wx=f>0?60:240;bg.push([[wx-30,gy-8],[wx-20,gy-80],[wx+20,gy-80],[wx+30,gy-8]]);bg.push([[wx-8,gy-80],[wx-8,gy-30],[wx+8,gy-30],[wx+8,gy-80]]);
  gnd(bg,R,gy-8);behind(s,bg,sol);return sky(s,R,gy-9,sol);});

S('Baggage carousel at arrivals',['Is That One Ours','Belt Seven','Round Again','Home with Everything','Waiting at Arrivals'],function(R){
  var s=[],sol=[],f=sgn(R),cy=RR(R,132,138),cx=150;
  // suitcases on the belt, front ones first
  var cases=[];for(var i=0;i<6;i++){var x=24+i*46+RR(R,-6,6),w=RR(R,16,22),h=RR(R,22,34),b=cy+RR(R,0,4);cases.push([x,w,h,b,i]);}
  cases.forEach(function(c){var x=c[0],w=c[1],h=c[2],b=c[3],P=[[x-w,b-h+3],[x-w+3,b-h],[x+w-3,b-h],[x+w,b-h+3],[x+w,b],[x-w,b]];
    LY(s,sol,RP(x-6,b-h-6,x+6,b-h-4),0);LS(s,sol,[[x-6,b-h-5],[x-6,b-h]]);LS(s,sol,[[x+6,b-h-5],[x+6,b-h]]);
    var det=c[4]%2?[zz(x-w,x+w,b-h,b,4)]:[[[x-w,b-h*0.55],[x+w,b-h*0.55]],[[x-w*0.4,b-h],[x-w*0.4,b]],[[x+w*0.4,b-h],[x+w*0.4,b]]];if(c[4]===2)det.push(rect(x-6,b-h+6,x+6,b-h+14));
    clipIn(s,det,P,sol.slice());LY(s,sol,P,0);});
  // the belt: slats as a band, steel skirt below, curved return
  var belt=RP(4,cy,296,cy+14);behind(s,[zz(4,296,cy,cy+14,6)],sol);LY(s,sol,belt,0);
  var sk=RP(4,cy+14,296,cy+40);clipIn(s,[hatch(sk,3,90)],sk,sol.slice());LY(s,sol,sk,0);
  var back=[[4,cy-30],[296,cy-30]];behind(s,[back,zz(4,296,cy-36,cy-30,6)],sol);
  // flap curtain where bags come out, information board, floor
  var fx=f>0?RR(R,230,250):RR(R,50,70);var FC=RP(fx-26,cy-90,fx+26,cy-30);LY(s,sol,FC,0);behind(s,[zz(fx-24,fx+24,cy-88,cy-32,4)],sol.slice(0,-1));LY(s,sol,RP(fx-32,cy-98,fx+32,cy-90),1.4,0);
  var bx=300-fx;LY(s,sol,RP(bx-40,20,bx+40,52),0);behind(s,[rows(bx-34,bx+34,26,46,5),[[bx,52],[bx,8]]],sol.slice(0,-1));LS(s,sol,[[bx-30,20],[bx-30,4]]);LS(s,sol,[[bx+30,20],[bx+30,4]]);
  var fl=[];floorS(fl,R,cy+40,20);behind(s,fl,sol);var w=[];H(w,RP(4,4,296,cy-36),RR(R,10,12),90);w.push([[4,cy-36],[296,cy-36]]);behind(s,w,sol);return s;});


// ---- batch 42 master: a close-up filling the screen, no horizon (type 2) ----
MASTER={name:'Advent wreath on the table',titles:['Four Flames Lit','The Last Sunday Before','Fir, Wax and Cinnamon','Candles in the Greenery','Counting Down by Candle','Table Set for Advent'],build:function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-6,6),cy=RR(R,118,124),RX=RR(R,124,130),RY=RR(R,58,62),W=RR(R,0.5,0.54);
  function E(a,t){return [cx+Math.cos(a)*RX*t,cy+Math.sin(a)*RY*t];}
  var mid=(1+W)/2;
  // candles: front pair first, then the back pair (back ones stand higher on screen)
  var ca=[PI*0.35,PI*0.65,PI*1.15,PI*1.85].map(function(a){return a+RR(R,-0.06,0.06);});
  var hs=[RR(R,62,70),RR(R,50,58),RR(R,40,48),RR(R,30,38)];hs.sort(function(){return R()-0.5;});
  function candle(a,h){var b=E(a,mid),cw=RR(R,11,12.5),top=b[1]-h,x=b[0];
    var fl=lens([x,top-4],[x+RR(R,-1.5,1.5),top-24],5);LY(s,sol,lens([x,top-6],[x,top-15],2),0);LY(s,sol,fl,0);LS(s,sol,[[x,top-4],[x,top+1]]);
    LS(s,sol,arc(x,top-14,12,15,-PI*0.15,-PI*0.85).reverse());
    var dr=[[x-cw,top]];for(var i=1;i<6;i++){var xx=x-cw+i*2*cw/6;dr.push([xx-1.2,top+(i%2?RR(R,6,14):2)],[xx+1.2,top+(i%2?RR(R,6,14):2)]);}dr.push([x+cw,top]);
    var body=[[x-cw,top],[x-cw,b[1]]].concat(arc(x,b[1],cw,cw*0.3,PI,0).reverse()).concat([[x+cw,b[1]],[x+cw,top]]);
    clipIn(s,[dr,hatch(RP(x+f*cw*0.35-(f>0?0:cw*0.65),top,x+f*cw*0.35+(f>0?cw*0.65:0),b[1]+4),1.8,90)],body,sol.slice());
    LY(s,sol,EP(x,top,cw,cw*0.3),0);LY(s,sol,body,0);
    // a ribbon bow at the base
    LY(s,sol,EP(x,b[1]-3,3,3),1,0);LY(s,sol,[[x,b[1]-3],[x-14,b[1]-11],[x-15,b[1]+3]],0);LY(s,sol,[[x,b[1]-3],[x+14,b[1]-11],[x+15,b[1]+3]],0);LS(s,sol,[[x-2,b[1]],[x-8,b[1]+14]]);LS(s,sol,[[x+2,b[1]],[x+9,b[1]+13]]);}
  candle(ca[0],hs[0]);candle(ca[1],hs[1]);
  // decorations on the ring: pine cones, berry clusters, star anise, cinnamon bundles, small apples
  function cone(a,t){var p=E(a,t),r=RR(R,9,11),P=EP(p[0],p[1],r*1.4,r);clipIn(s,[scallopRows(p[0]-r*1.4,p[0]+r*1.4,p[1]-r,p[1]+r,4,3)],P,sol.slice());LY(s,sol,P,0);}
  function berries(a,t){var p=E(a,t);for(var k=0;k<3;k++){var q=[p[0]+(k-1)*5,p[1]+(k===1?-4:0)];LY(s,sol,EP(q[0],q[1],3.4,3.4),1,0);}LY(s,sol,leafStar(p[0],p[1]+6,9,RR(R,0,1)),0);}
  function anise(a,t){var p=E(a,t);LY(s,sol,EP(p[0],p[1],2,2),0);LY(s,sol,leafStar(p[0],p[1],9,RR(R,0,1)).concat([leafStar(p[0],p[1],9,0)[0]]),0);}
  function cinn(a,t){var p=E(a,t),r=rot(RP(p[0]-16,p[1]-5,p[0]+16,p[1]+5),p[0],p[1],RR(R,-0.4,0.4));LY(s,sol,[[p[0]-2,p[1]-6],[p[0]+2,p[1]-6],[p[0]+2,p[1]+6],[p[0]-2,p[1]+6]],1,90);LY(s,sol,r,0);behind(s,[[r[0],r[1]].map(function(q){return lerp(q,lerp(r[0],r[2],0.5),0.5);})],sol.slice(0,-1));}
  function apple(a,t){var p=E(a,t),r=RR(R,9,11);LY(s,sol,[[p[0],p[1]-r],[p[0]+2,p[1]-r-5]],0);var A2=EP(p[0],p[1],r,r*0.9);clipIn(s,[hatch(A2,1.8,40)],RP(p[0]+f*r*0.2-(f>0?0:r),p[1]-r,p[0]+f*r*0.2+(f>0?r:0),p[1]+r),sol.slice());LY(s,sol,A2,0);}
  var dec=[cone,berries,anise,apple,cinn,berries,cone,anise,berries,apple,cone,berries];
  var front=[],back=[];for(var i=0;i<dec.length;i++){var a=(i+0.5)/dec.length*TAU+RR(R,-0.08,0.08);(Math.sin(a)>0?front:back).push([dec[i],a]);}
  front.sort(function(u,v){return Math.sin(v[1])-Math.sin(u[1]);}).forEach(function(d){d[0](d[1],RR(R,0.7,0.9));});
  candle(ca[2],hs[2]);candle(ca[3],hs[3]);
  back.sort(function(u,v){return Math.sin(v[1])-Math.sin(u[1]);}).forEach(function(d){d[0](d[1],RR(R,0.7,0.9));});
  // the fir ring: spiky outer and inner edges, rows of needles between
  function spikyE(t,amp,n,ph){var p=[];for(var i=0;i<=n;i++){var a=i/n*TAU+(ph||0),tt=t+(i%2?amp:-amp)*RR(R,0.6,1.2);p.push(E(a,tt));}return p;}
  var outer=spikyE(1.04,0.05,180,0),inner=spikyE(W-0.02,0.04,110,0).reverse();
  var ring=outer.concat([outer[0],inner[inner.length-1]]).concat(inner).concat([inner[0]]);
  var needles=[];for(var t=W+0.09,k2=0;t<1.0;t+=0.1,k2++)needles.push(spikyE(t,0.035,Math.round(70+t*110),k2*0.05));
  clipIn(s,needles,ring,sol.slice());
  behind(s,[outer,inner],sol);sol.push(ring);
  // things on the cloth around: a dish of biscuits, a matchbox, spent matches, a sprig
  var px=f>0?RR(R,30,46):RR(R,254,270),py=RR(R,26,34);var plate=EP(px,py,44,16);for(var b=0;b<4;b++){var q=[px-24+b*15,py-3+(b%2)*4];LY(s,sol,leafStar(q[0],q[1],8,b),0);}behind(s,[EP(px,py,32,11).concat([[px+32,py]])],sol);LY(s,sol,plate,0);
  var mx=f>0?RR(R,240,256):RR(R,44,60),my=RR(R,172,178);var mb=rot(RP(mx-22,my-9,mx+22,my+9),mx,my,f*0.15);behind(s,[rot(RP(mx-16,my-5,mx+16,my+5),mx,my,f*0.15)],sol);LY(s,sol,mb,0);
  for(var m=0;m<2;m++){var sx=mx-f*(36+m*10),sy=my+2-m*6;LY(s,sol,rot(RP(sx-14,sy-1,sx+14,sy+1),sx,sy,f*(0.5+m*0.3)),0);LY(s,sol,EP(sx-f*14*Math.cos(f*(0.5+m*0.3)),sy-14*Math.sin(f*(0.5+m*0.3)),2.4,2),1,0);}
  var spx=300-px,spy=RR(R,24,30);var sp=curve([[spx-40,spy+8],[spx,spy],[spx+40,spy-6]],6);LS(s,sol,sp);for(var n2=1;n2<12;n2++){var q2=sp[n2*Math.floor(sp.length/12)];LS(s,sol,[[q2[0]-4,q2[1]-7],q2,[q2[0]+4,q2[1]+7]]);}
  // tablecloth: a woven check, with a lace runner edge across the bottom
  var lace=[[4,184]].concat(bumps(4,296,184,6,12).slice(1));behind(s,[lace,dia42(4,296,190,10,2,R)],sol);sol.push([[4,184],[296,184],[296,196],[4,196]]);
  var cl=[];var g=RR(R,8,9);H(cl,RP(4,4,296,184),g,0);behind(s,cl,sol);
  return s;}};

NOTES42="Batch 42 (Dec 22). Review of Dec 20-21 plays: the Forest canopy from below Super Sketch read as a radial starburst of trunks, striking but abstract; strongest regulars were narrow-gauge train, coastguard cottages, Christmas tree, duck decoys, calliope, toy drum, tea strainer, dipper, almshouses. Weak: sandpipers and chough small against busy water, fighting fish fins read as fans, oarfish and delta muddled, test-your-strength and bougainvillea cluttered, chamois blocky, aphids lost in the lattice wall. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; no side-on walking quadrupeds; spirals not hatched rings; keep small subjects big; open closed loops; whole-area hatch or lattice behind many solids fragments into hundreds of strokes and slows the planner (cloth/wall: one direction of rows); many tiny closed ellipses (pins, studs) are slow, use short ticks; search history.json by keyword (almost every common subject is taken). Daily Super Sketch: Advent wreath on the table (type 2, close-up filling the screen, no horizon); previous two were Cloud forest ravine (type 4) and Forest canopy from below (type 3).";


return {number:42,startedOn:"2026-12-22",notes:(typeof NOTES42!=="undefined"?NOTES42:""),master:MASTER||undefined,subjects:SUBJ};
})();
