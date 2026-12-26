// Endless Etch — batch 45. 48 subjects for 2026-12-25 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

SUBJ.length=0;MASTER=null;
var NOTES45="Batch 45 (Dec 25). Review of Dec 23-24 plays: the Toymaker's workshop Super Sketch filled its 20 minutes with a busy but readable bench and shelves; strongest regulars were range cooker, butter cross, rack railway, flower stall, gondola lift, kransekake, cheese dome, epergne. Weak: Portuguese man o' war and comb jelly thin in water rows, sea hare and click beetle muddled, bilboquet and Linzer cookies sparse, kittiwake ledges cluttered, black grouse lost its shape. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); keep subjects big; no side-on walking quadrupeds; spirals not hatched rings; tiny closed shapes are slow; one zz zigzag beats many hatch lines; hatch on concave shapes clipped by many solids shatters into separate strokes, so use a few long strata lines or arcs instead; check plan time with nothing else running; search history.json by keyword. Daily Super Sketch: Mossy cascade in a ravine (type 4, natural scene, no buildings, no sky); previous two were Christmas market from above (type 3) and Advent wreath on the table (type 2).";



// ---- batch 45 chunk A: Christmas table, small curiosities, early instruments ----
S('Carving set and the roast',['Christmas Lunch, One O\'Clock','Steel Before the Knife','First Slice','The Bird on the Board','Grace, Then Carving'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,148,154),cx=150+f*RR(R,-12,4);
  // knife and fork laid across the front
  knife45(s,sol,[cx-f*110,ty+30],[cx+f*20,ty+12],RR(R,4.2,5),40);
  var fk0=[cx+f*120,ty+34],fk1=[cx+f*40,ty+18];LY(s,sol,strip45(fk0,lerp(fk0,fk1,0.45),3.2,3.6),1.2,40);
  var fb=lerp(fk0,fk1,0.45);LS(s,sol,[fb,lerp(fb,fk1,0.7),fk1]);LS(s,sol,[[fb[0],fb[1]-3],[fk1[0]+f*4,fk1[1]-6]]);LS(s,sol,[[fb[0],fb[1]+3],[fk1[0]-f*2,fk1[1]+5]]);
  // the roast: plump body, legs with frilled bone ends, crossed glaze
  var by=ty-26,bw=RR(R,58,66),bh=RR(R,30,36);
  var legL=EP(cx-bw*0.62,by+6,20,13),legR=EP(cx+bw*0.62,by+6,20,13);
  [[cx-bw*0.62-14,-1],[cx+bw*0.62+14,1]].forEach(function(q){var bx=q[0]+q[1]*8,b0=[bx,by-4];LY(s,sol,[[bx-3,by-1],[bx+q[1]*10,by-10],[bx+q[1]*14,by-6],[bx+q[1]*12,by-2],[bx+3,by+3]],0);LS(s,sol,fringe(bx+q[1]*8-4,bx+q[1]*8+5,by-12,4,1.6,R));});
  var body=blob([[cx-bw,by+10],[cx-bw*0.8,by-bh*0.7],[cx,by-bh],[cx+bw*0.8,by-bh*0.7],[cx+bw,by+10],[cx,by+18]],8);
  LY(s,sol,legL,1.6,40);LY(s,sol,legR,1.6,-40);
  var gl=[];H(gl,body,RR(R,5,6),35);H(gl,body,RR(R,5,6),-35);clipIn(s,gl,body,sol.slice());shX(s,sol,body,cx+f*bw*0.3,cx+f*bw,1.8,f*70);LY(s,sol,body,0);
  // garnish and the platter
  for(var i=0;i<6;i++){var a=PI*0.15+i*PI*0.14,px=cx+Math.cos(a)*(bw+18)*(i%2?1:-1)*0.95,py=ty-4+Math.sin(a)*4;LY(s,sol,EP(px,py,6,4),1.2,30);}
  dish45(s,sol,cx,ty-2,bw+38,15,6,1.6);
  // sharpening steel standing behind
  var sx=cx-f*(bw+56);LY(s,sol,RP(sx-3,ty-104,sx+3,ty-30),0);LY(s,sol,RP(sx-5,ty-30,sx+5,ty-6),1.2,0);LY(s,sol,EP(sx,ty-31,8,2.4),0);
  onTable(s,R,ty,sol);return s;});

S('Christmas crackers on a plate',['Pull on Three','Paper Crowns Inside','Bang and a Riddle','Twisted Ends','Before the Pudding'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,150,156),cx=150;
  function cracker(p0,p1,w,k){var wf=function(u){var e=Math.abs(u-0.5)*2;return e>0.78?w*(0.55+(e-0.78)*2.4):e>0.6?w*(1-(e-0.6)*2.5):w;};var P=prof45(p0,p1,wf,40);
    var st=[];var a=Math.atan2(p1[1]-p0[1],p1[0]-p0[0])*57;if(k%2)st.push(hatch(P,1.8,a+90));else{st.push(zzA45(lerp(p0,p1,0.3),lerp(p0,p1,0.7),w*0.9,3.2));}
    var bnd=[lerp(p0,p1,0.42),lerp(p0,p1,0.58)];bnd.forEach(function(c){st.push(strip45([c[0],c[1]],[c[0]+(p1[0]-p0[0])*0.01,c[1]+(p1[1]-p0[1])*0.01],w,w));});
    [p0,p1].forEach(function(e,i){var o=lerp(e,i?p0:p1,0.1);st.push(zzA45(e,o,w*1.1,1.4));});
    clipIn(s,st,P,sol.slice());LY(s,sol,P,0);return P;}
  var a0=RR(R,-0.3,-0.1)*f;
  for(var i=0;i<3;i++){var c=[cx+(i-1)*16*f,ty-22-i*12],L=RR(R,108,124),a=a0+(i-1)*0.18,d=[Math.cos(a)*L/2,Math.sin(a)*L/2];cracker([c[0]-d[0],c[1]-d[1]],[c[0]+d[0],c[1]+d[1]],RR(R,9,11),i);}
  // paper crown unfolded beside, and a riddle slip
  var kx=cx+f*RR(R,104,112),ky=ty-12;var cr=[[kx-26,ky]];for(var j=0;j<7;j++)cr.push([kx-26+j*8.6+4.3,ky-16],[kx-26+(j+1)*8.6,ky-6]);cr.push([kx+34,ky]);LY(s,sol,cr,2,f*20);
  LY(s,sol,rot(RP(kx-86*f-20,ty-14,kx-86*f+20,ty-4),kx-86*f,ty-9,0.2),0);LS(s,sol,[[kx-86*f-14,ty-10],[kx-86*f+10,ty-6]]);
  dish45(s,sol,cx,ty-6,92,18,6,0);LS(s,sol,EP(cx,ty-6,74,13).concat([[cx+74,ty-6]]));
  onTable(s,R,ty,sol);return s;});

S('Eggnog in glass cups',['Nutmeg on the Froth','Three Cups Poured','Late on Christmas Eve','Custard and Rum','Pale and Spiced'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,150,156);
  function cup(x,w,h){var b=ty;LY(s,sol,EP(x,b-1,w*0.8,2.6),0);LY(s,sol,RP(x-2,b-10,x+2,b-2),0);
    var hd=arc(x+f*w,b-10-h*0.55,w*0.42,h*0.3,-PI/2,PI/2).map(function(p){return [f>0?p[0]:2*x-p[0],p[1]];});LS(s,sol,hd);
    var top=EP(x,b-10-h,w,w*0.24);var fr=scallop(x,b-10-h,w*0.92,w*0.2,9,0.18);fr.pop();LY(s,sol,fr,0);for(var k=0;k<5;k++){var px=x+RR(R,-w*0.6,w*0.6),py=b-10-h+RR(R,-1.5,1.5);s.push([[px,py],[px+0.8,py+0.6]]);}
    var body=[[x-w,b-10-h]].concat(quad([x-w,b-10-h],[x-w,b-8],[x,b-9],10).slice(1)).concat(quad([x,b-9],[x+w,b-8],[x+w,b-10-h],10).slice(1));
    clipIn(s,[zz(x-w,x+w,b-10-h+3,b-8,1.7)],body,sol.slice());s.push([[x-w*0.6,b-10-h+4],[x-w*0.55,b-16]]);LY(s,sol,body,0);}
  var xs=[150-f*70,150+f*10,150+f*86];cup(xs[1],RR(R,17,19),RR(R,26,30));cup(xs[0],16,24);cup(xs[2],16,24);
  // jug behind, nutmeg and grater, cinnamon sticks
  var jx=150-f*20,jb=ty-6;var J=vaseP(jx,jb,[[0,22],[18,26],[44,22],[62,18],[74,20]]);var sh=[];H(sh,J,2,f*-70);clipIn(s,sh,RP(jx+f*4-40,jb-80,jx+f*4+(f>0?40:-40)*-1,jb),sol.slice());
  LS(s,sol,arc(jx-f*24,jb-46,12,18,f>0?PI/2:-PI/2,f>0?1.5*PI:PI/2));LY(s,sol,[[jx+f*18,jb-74],[jx+f*32,jb-80],[jx+f*22,jb-68]],0);LY(s,sol,J,0);
  var gx=150+f*128;LY(s,sol,[[gx-10,ty],[gx-6,ty-56],[gx+6,ty-56],[gx+10,ty]],0);var gd=[];for(var y=ty-50;y<ty-4;y+=5)gd.push(zz(gx-8,gx+8,y,y+2.5,2));clipIn(s,gd,[[gx-10,ty],[gx-6,ty-56],[gx+6,ty-56],[gx+10,ty]]);LY(s,sol,EP(gx,ty-60,4,4),0);
  for(var c=0;c<3;c++){var cx2=150-f*(116-c*6),cy=ty-4-c*5;LY(s,sol,rot(RP(cx2-24,cy-3,cx2+24,cy+3),cx2,cy,0.1*f),1,0);}
  onT(s,R,ty,sol);return s;});

S('Marzipan fruits in a box',['Almond Orchard','Painted Sugar Fruit','A Box from the Baker','Tiny Pears in Paper','Sweet Still Life'],function(R){
  var s=[],sol=[],f=f45(R),x0=RR(R,46,54),x1=300-x0,y0=RR(R,46,52),y1=RR(R,156,162),d=18;
  var nc=4,nr=2,cw=(x1-x0)/nc,ch=(y1-y0)/nr;
  for(var r=0;r<nr;r++)for(var c=0;c<nc;c++){var cx=x0+cw*(c+0.5),cy=y0+ch*(r+0.5),k=(r*nc+c+RI(R,0,3))%5,z=RR(R,0.9,1.05);
    if(k===0){var P=[[cx,cy+18*z]].concat(quad([cx,cy+18*z],[cx-22*z,cy],[cx-12*z,cy-12*z],8)).concat(quad([cx-12*z,cy-12*z],[cx,cy-16*z],[cx+12*z,cy-12*z],6)).concat(quad([cx+12*z,cy-12*z],[cx+22*z,cy],[cx,cy+18*z],8));
      LY(s,sol,[[cx-8,cy-14*z],[cx,cy-22*z],[cx+8,cy-14*z],[cx,cy-12*z]],1,0);var dt=[];for(var j=0;j<9;j++){var px=cx+RR(R,-10,10)*z,py=cy+RR(R,-6,10)*z;dt.push([[px,py],[px+1,py+1.4]]);}clipIn(s,dt,P);LY(s,sol,P,0);}
    else if(k===1){LS(s,sol,[[cx,cy-14*z],[cx+3,cy-24*z]]);LY(s,sol,lens([cx+2,cy-20*z],[cx+14,cy-24*z],3),0);var P=blob([[cx,cy-16*z],[cx+8*z,cy-6*z],[cx+16*z,cy+10*z],[cx,cy+20*z],[cx-16*z,cy+10*z],[cx-8*z,cy-6*z]],6);shX(s,sol,P,cx+f*4,cx+f*18,1.6,f*60);LY(s,sol,P,0);}
    else if(k===2){var P=EP(cx,cy,19*z,18*z);LY(s,sol,EP(cx,cy-17*z,2.4,1.6),0);var dt=[];for(var j=0;j<14;j++){var a=R()*TAU,rr=RR(R,3,16)*z;dt.push([[cx+Math.cos(a)*rr,cy+Math.sin(a)*rr],[cx+Math.cos(a)*rr+0.8,cy+Math.sin(a)*rr+0.8]]);}clipIn(s,dt,P);shX(s,sol,P,cx+f*6,cx+f*20,1.8,f*50);LY(s,sol,P,0);}
    else if(k===3){var P=arc(cx,cy+10*z,26*z,24*z,PI*1.15,PI*1.85).concat(arc(cx,cy+16*z,22*z,16*z,PI*1.82,PI*1.18));LY(s,sol,P,1.6,80);}
    else{LS(s,sol,[[cx,cy-16*z],[cx-2,cy-24*z]]);var P=heartP(cx,cy+2,17*z).map(function(p){return [p[0],2*cy+2-p[1]];});LY(s,sol,lens([cx-1,cy-20*z],[cx-14,cy-22*z],3),0);shX(s,sol,P,cx+f*4,cx+f*18,1.6,f*60);LY(s,sol,P,0);}
    // paper cup: fluted
    var cupP=EP(cx,cy+4,cw*0.42,ch*0.42);var fl=[];for(var j=0;j<20;j++){var a=j*TAU/20;fl.push([[cx+Math.cos(a)*cw*0.3,cy+4+Math.sin(a)*ch*0.3],[cx+Math.cos(a)*cw*0.42,cy+4+Math.sin(a)*ch*0.42]]);}behind(s,fl,sol.slice());LY(s,sol,cupP,0);}
  // box: dividers, walls in depth, lid propped behind
  var div=[];for(var c=1;c<nc;c++)div.push([[x0+c*cw,y0],[x0+c*cw,y1]]);div.push([[x0,y0+ch],[x1,y0+ch]]);behind(s,div,sol.slice());
  var inner=RP(x0,y0,x1,y1);LY(s,sol,inner,0);var outer=[[x0-d,y0-d*0.6],[x1+d,y0-d*0.6],[x1+d,y1+d*0.4],[x0-d,y1+d*0.4]];var wl=[];H(wl,[[x0-d,y0-d*0.6],[x0,y0],[x0,y1],[x0-d,y1+d*0.4]],2,90);H(wl,[[x0,y1],[x1,y1],[x1+d,y1+d*0.4],[x0-d,y1+d*0.4]],2,0);clipIn(s,wl,outer,sol.slice());LY(s,sol,outer,0);
  var lid=[[x0-d+6,y0-d*0.6],[x0+10,8],[x1-10,8],[x1+d-6,y0-d*0.6]];var lp=[];H(lp,lid,RR(R,6,8),f*30);clipIn(s,lp,lid,sol.slice());LY(s,sol,lid,0);
  rowsBG(s,sol,R);return s;});

S('Galette des rois with a crown',['Who Finds the Bean','Twelfth Night Cake','Paper Gold Crown','Scored Like a Sun','Almond Under Pastry'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,152,158),cx=150+f*RR(R,-10,6),cy=ty-30,rx=RR(R,92,100),ry=rx*0.34;
  // the crown on top
  var kw=RR(R,34,40),kb=cy-ry*0.2,kh=RR(R,26,30);var cr=[[cx-kw,kb]];for(var j=0;j<5;j++){var x=cx-kw+j*kw*2/5;cr.push([x+kw/5,kb-kh],[x+kw*2/5,kb-kh*0.45]);}cr[cr.length-1]=[cx+kw,kb-kh*0.45];cr.push([cx+kw,kb]);
  for(var j=0;j<5;j++){var x=cx-kw+(j+0.5)*kw*2/5;LY(s,sol,EP(x,kb-kh-2.6,2.4,2.4),0);}
  var band=[[cx-kw,kb],[cx+kw,kb],[cx+kw,kb-8],[cx-kw,kb-8]];LY(s,sol,band,1.2,0);LY(s,sol,cr,0);clipIn(s,[hatch(cr,2.4,f*60)],cr.concat([]),sol.slice(0,-2));
  // slice taken out: wedge face toward the viewer with almond filling layer
  var wa=PI*0.38,wb2=PI*0.62;var c0=[cx,cy];var w1=[cx+Math.cos(wa)*rx,cy+Math.sin(wa)*ry],w2=[cx+Math.cos(wb2)*rx,cy+Math.sin(wb2)*ry];
  var gap=[c0,w1].concat(arc(cx,cy,rx,ry,wa,wb2)).concat([w2]);var face=[c0,w1,[w1[0],w1[1]+14],[cx,cy+14]];var face2=[c0,w2,[w2[0],w2[1]+14],[cx,cy+14]];
  LY(s,sol,face,0);clipIn(s,[rows(cx-rx,cx+rx,cy+5,cy+9,1.3)],face);LY(s,sol,face2,1.4,f*80);
  // scored top: curved sun rays and a crosshatch ring
  var top=EP(cx,cy,rx,ry),sc=[];for(var k=0;k<16;k++){var a=k*TAU/16;var e=[cx+Math.cos(a)*rx*0.9,cy+Math.sin(a)*ry*0.9],m=[cx+Math.cos(a+0.35)*rx*0.5,cy+Math.sin(a+0.35)*ry*0.5];sc.push(quad([cx+Math.cos(a)*rx*0.1,cy+Math.sin(a)*ry*0.1],m,e,10));}
  sc.push(EP(cx,cy,rx*0.95,ry*0.95).concat([[cx+rx*0.95,cy]]));behind(s,sc,sol.concat([gap]));LY(s,sol,top,0);
  var rim=arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+14,rx,ry,PI,0));var rh=[];H(rh,rim,1.8,f*75);behind(s,rh,sol.concat([gap]));LY(s,sol,rim,0);
  // the cut slice on a small plate to the side, the bean (feve) figurine
  var px=cx+f*rx*1.22,py=ty-6;LY(s,sol,[[px-f*20,py-14],[px+f*18,py-20],[px+f*18,py-8],[px-f*20,py-2]],1.6,f*80);LY(s,sol,EP(px+f*6,py-22,3.5,4),0);plateS(s,sol,px,py,34);
  knife45(s,sol,[cx-f*140,ty+26],[cx-f*30,ty+18],4.4,36);
  dish45(s,sol,cx,ty-4,rx+18,ry+6,5,0);onTable(s,R,ty,sol);return s;});

S('Cafetiere and cups',['Four Minutes, Then Press','Plunger Down','Coffee After Lunch','Two Cups Waiting','Grounds Settling'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,150,156),cx=150-f*RR(R,30,40),w=RR(R,26,30),h=RR(R,96,106),b=ty;
  // plunger rod and knob
  LY(s,sol,EP(cx,b-h-26,5,5),1,0);LY(s,sol,RP(cx-1.6,b-h-22,cx+1.6,b-h),0);
  LY(s,sol,[[cx-w-2,b-h],[cx+w+2,b-h],[cx+w+2,b-h+7],[cx-w-2,b-h+7]],1.2,90);LY(s,sol,[[cx+f*(w+2),b-h+2],[cx+f*(w+12),b-h+8],[cx+f*(w+2),b-h+9]],0);
  // frame bands and handle
  var hx=cx-f*w;var hd=[[hx,b-h+16],[hx-f*20,b-h+16],[hx-f*22,b-20],[hx,b-20],[hx,b-28],[hx-f*14,b-28],[hx-f*12,b-h+24],[hx,b-h+24]];LY(s,sol,hd,1.6,90);
  [b-h+18,b-h*0.5,b-12].forEach(function(y){LY(s,sol,RP(cx-w-1,y,cx+w+1,y+4),0);});
  var gl=RP(cx-w,b-h+7,cx+w,b-4);var cy0=b-h+RR(R,24,30);var cf=RP(cx-w,cy0,cx+w,b-4);clipIn(s,[zz(cx-w,cx+w,cy0,b-4,1.4)],cf,sol.slice());
  var fil=[cx-w+2,b-h*0.4];LS(s,sol,[[cx-w+4,cy0+6],[cx-w+4,b-14]]);LY(s,sol,gl,0);
  LY(s,sol,[[cx-w-6,b],[cx+w+6,b],[cx+w+4,b-4],[cx-w-4,b-4]],0);
  // cups and saucers, sugar bowl, spoon
  cup37(s,sol,150+f*44,ty,RR(R,15,17),f);cup37(s,sol,150+f*104,ty,RR(R,15,17),-f);
  var sx=150+f*72,sy=ty-46;LY(s,sol,EP(sx,sy,12,3.2),0);var sb=[[sx-12,sy]].concat(quad([sx-12,sy],[sx-12,sy+16],[sx,sy+16],8).slice(1)).concat(quad([sx,sy+16],[sx+12,sy+16],[sx+12,sy],8).slice(1));
  steam(150+f*44,ty-20,26,R()*6).forEach(function(st){behind(s,[st],sol.slice());});
  onT(s,R,ty,sol);return s;});

S('Pocket compass on a map',['North by the Needle','Folded at the Pass','Contours and a Bearing','Brass in the Hand','Lost, Then Found'],function(R){
  var s=[],sol=[],f=f45(R),cx=150+f*RR(R,20,34),cy=RR(R,96,104),r=RR(R,58,64);
  // needle and rose
  var na=RR(R,-0.5,0.5)-PI/2;var nd=[Math.cos(na),Math.sin(na)],nn=[-nd[1],nd[0]];
  var nN=[[cx+nn[0]*5,cy+nn[1]*5],[cx+nd[0]*r*0.7,cy+nd[1]*r*0.7],[cx-nn[0]*5,cy-nn[1]*5]],nS=[[cx+nn[0]*5,cy+nn[1]*5],[cx-nd[0]*r*0.7,cy-nd[1]*r*0.7],[cx-nn[0]*5,cy-nn[1]*5]];
  LY(s,sol,EP(cx,cy,4,4),0);LY(s,sol,nN,1,na*57);LY(s,sol,nS,0);
  var rose=[];for(var k=0;k<16;k++){var a=k*PI/8-PI/2,rr=k%4===0?r*0.56:k%2?r*0.26:r*0.4;rose.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]);rose.push([cx+Math.cos(a+PI/16)*r*0.12,cy+Math.sin(a+PI/16)*r*0.12]);}
  var rh=[];for(var k=0;k<4;k++){var a=k*PI/2-PI/2;rh.push([[cx,cy],[cx+Math.cos(a)*r*0.56,cy+Math.sin(a)*r*0.56],[cx+Math.cos(a+PI/16)*r*0.12,cy+Math.sin(a+PI/16)*r*0.12],[cx,cy]]);}
  rh.forEach(function(P){clipIn(s,[hatch(P,1.1,40)],P,sol.slice());});LY(s,sol,rose,0);
  LS(s,sol,ticks37([cx,cy],r*0.82,0,TAU,48,3));
  // N mark, bezel spiral, case
  var ny=cy-r*0.7;LS(s,sol,[[cx-3,ny+4],[cx-3,ny-4],[cx+3,ny+4],[cx+3,ny-4]]);
  LY(s,sol,EP(cx,cy,r*0.86,r*0.86),0);LS(s,sol,spiral(cx,cy,r*0.88,r*0.99,RR(R,3,4),0));LY(s,sol,EP(cx,cy,r,r),0);
  LY(s,sol,EP(cx,cy-r-6,8,6),0);LY(s,sol,EP(cx,cy-r-15,6,6),0);s.push(circle(cx,cy-r-15,3));
  // the map: contour rings round a hill, a river, a dashed path, grid and fold lines
  var hx=150-f*RR(R,70,90),hy=RR(R,80,110),bg=[];for(var k=1;k<=7;k++){var rr=k*13;var P=blob([[hx-rr*1.3,hy],[hx-rr*0.5,hy-rr*0.8],[hx+rr*0.6,hy-rr*0.9],[hx+rr*1.2,hy+rr*0.1],[hx+rr*0.4,hy+rr*0.9],[hx-rr*0.8,hy+rr*0.7]],6);bg.push(P.concat([P[0]]));}
  var rv=curve([[4,RR(R,150,180)],[80,170],[150,186],[220,166],[296,176]],8);bg.push(rv);bg.push(rv.map(function(p){return [p[0],p[1]+5];}));
  for(var x=4;x<296;x+=20)bg.push([[x,40+0.3*x*f],[x+10,40+0.3*(x+10)*f]]);var h2x=300-hx+f*30,h2y=RR(R,150,170);for(var k=1;k<=5;k++){var rr=k*10;var P2=blob([[h2x-rr*1.4,h2y],[h2x,h2y-rr*0.7],[h2x+rr*1.3,h2y],[h2x,h2y+rr*0.6]],6);bg.push(P2.concat([P2[0]]));}bg.push(rows(4,296,8,194,RR(R,6,7)));
  bg.push([[100,4],[100,196]]);bg.push([[200,4],[200,196]]);bg.push([[4,100],[296,100]]);
  behind(s,bg,sol);return s;});

S('Opera glasses on a programme',['Box Seats','Interval, Second Act','Mother of Pearl','Gilt and Velvet','Tonight\'s Performance'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,154,160),cy=RR(R,92,98),cx=150+f*RR(R,-14,0),dx=RR(R,30,34),r=RR(R,22,25);
  // handle
  var ha=f*RR(R,0.55,0.75);var hp0=[cx+f*12,cy+r*0.8],hp1=[hp0[0]+Math.sin(ha)*86,hp0[1]+Math.cos(ha)*60];LY(s,sol,strip45(hp0,hp1,3.4,4.6),1.3,f*60);LY(s,sol,EP(hp1[0],hp1[1],5.5,5.5),1,0);
  // two front lenses with spiral bezels, eyepieces behind, bridge and focus wheel
  [-1,1].forEach(function(k){var x=cx+k*dx;LY(s,sol,EP(x,cy,r*0.6,r*0.6),0);s.push(arc(x,cy,r*0.4,r*0.4,PI*1.1,PI*1.5));LS(s,sol,spiral(x,cy,r*0.62,r*0.98,3,0));LY(s,sol,EP(x,cy,r,r),0);
    var bar=[[x-r,cy],[x-r*0.8,cy-r*1.7],[x+r*0.8,cy-r*1.7],[x+r,cy]];var bh=[];for(var t=0.15;t<1;t+=0.17)bh.push([[x-r+(r*0.2)*t,cy-r*1.7*t],[x+r-(r*0.2)*t,cy-r*1.7*t]]);clipIn(s,[hatch(bar,1.6,90)].concat(bh),bar,sol.slice());LY(s,sol,bar,0);LY(s,sol,EP(x,cy-r*1.7,r*0.8,r*0.24),0);});
  LY(s,sol,RP(cx-6,cy-r*1.5,cx+6,cy-r*0.5),1,0);LY(s,sol,RP(cx-dx+r*0.6,cy-r*1.3,cx+dx-r*0.6,cy-r*1.1),0);
  // programme booklet under, ribbon, tassel
  var bk=[[30,ty-24],[268,ty-34],[284,ty+18],[20,ty+26]];var tx=[];for(var j=0;j<6;j++){var y=ty-14+j*6;tx.push([[60,y-0.04*60],[240,y-0.04*240]]);}clipIn(s,tx,bk,sol.slice());LY(s,sol,bk,0);
  var tq=[300-cx-f*40,ty-10];LS(s,sol,curve([[cx-f*dx,cy+r],[cx-f*dx-f*18,ty-30],[tq[0],tq[1]]],8));LY(s,sol,[[tq[0]-4,tq[1]],[tq[0]+4,tq[1]],[tq[0]+7,tq[1]+16],[tq[0]-7,tq[1]+16]],0);LS(s,sol,zz(tq[0]-6,tq[0]+6,tq[1]+4,tq[1]+16,1.4));
  var bg=[];tableS(bg,R,ty-30,'diag');behind(s,bg,sol);return s;});

S('Ear trumpet on a side table',['Speak Up, Dear','Horn for Listening','The Parlour, 1890','Silver Bell Mouth','Beside the Armchair'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,120,126),cx=150+f*RR(R,-6,8);
  // the trumpet lying on its side on the table: big bell, tapering tube, earpiece
  var br=RR(R,30,34),bx=cx-f*RR(R,40,46),by=ty-br;var tip=[cx+f*86,ty-60];
  var tb=curve([[bx+f*br*0.2,by],[cx+f*20,by-4],[cx+f*60,ty-44],tip],8);var T=tube(tb,function(u){return br*0.7*(1-u)*(1-u)+3;}).P;
  LY(s,sol,EP(tip[0]+f*2,tip[1]-2,6,4),0);var th=[];H(th,T,1.8,f*80);clipIn(s,th,T,sol.slice());LY(s,sol,T,0);
  LY(s,sol,EP(bx,by,br*0.34,br),0);LS(s,sol,spiral(bx,by,br*0.1,br*0.3,2,0).map(function(p){return [bx+(p[0]-bx),by+(p[1]-by)*3];}));
  var bell=EP(bx,by,br*0.46,br*1.02);var bh2=[];H(bh2,bell,2,90);LY(s,sol,bell,0);
  // doily under it: scalloped
  var dl=scallop(cx,ty+2,96,9,26,0.08);dl.pop();LY(s,sol,dl,0);
  // side table: round top, turned pedestal, tripod feet
  var top=[[cx-110,ty],[cx+110,ty],[cx+110,ty+8],[cx-110,ty+8]];LY(s,sol,top,1.3,0);
  var lg=lathe(cx,[ty+8,ty+14,ty+20,ty+30,ty+40,ty+52,ty+60],[7,9,5,8,5,7,6]);var lh=[];H(lh,lg,1.6,90);clipIn(s,lh,RP(cx+2*f,ty,cx+f*10,ty+60),sol.slice());LY(s,sol,lg,0);
  LS(s,sol,quad([cx,ty+58],[cx-30,ty+60],[cx-44,ty+72],10));LS(s,sol,quad([cx,ty+58],[cx+30,ty+60],[cx+44,ty+72],10));LS(s,sol,[[cx,ty+60],[cx,ty+72]]);
  // armchair arm at the edge and a picture on the wall
  var ax=150+f*130;var arm=blob([[ax-f*20,ty-10],[ax+f*30,ty-24],[ax+f*40,196],[ax-f*20,196]],6);LY(s,sol,arm,2,f*-30);
  var px=150-f*84,py=30;LY(s,sol,RP(px-30,py,px+30,py+44),0);LY(s,sol,EP(px,py+22,18,16),1.6,30);LS(s,sol,[[px-30,py],[px,py-14],[px+30,py]]);
  room(s,R,ty+72,sol,'stripes');return s;});

S('Tinderbox and flint',['Strike Toward the Tinder','Before Matches','Steel, Flint and Char','A Spark on the Cloth','Candle in the Lid'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,150,156),cx=150+f*RR(R,-34,-24),rr=RR(R,46,52);
  // the striker steel (C-shaped) and flint in front
  var sx=150+f*RR(R,64,74),sy=ty-12;var C=arc(sx,sy-14,30,14,PI*0.15,PI*1.85).concat(arc(sx,sy-14,22,8,PI*1.85,PI*0.15));LY(s,sol,C,1.2,0);
  var fl=[[sx+f*36,ty-2],[sx+f*44,ty-22],[sx+f*58,ty-18],[sx+f*62,ty-2]];LY(s,sol,fl,1.4,f*40);
  // sparks touching the tinder
  for(var k=0;k<6;k++){var a=-PI/2-f*RR(R,0.3,1.1),L=RR(R,10,22);LS(s,sol,[[sx-f*24,sy-20],[sx-f*24+Math.cos(a)*L*f,sy-20+Math.sin(a)*L]]);}
  // open round tin: rim, char cloth inside, damper
  var top=EP(cx,ty-34,rr,rr*0.3);var ins=EP(cx,ty-34,rr*0.9,rr*0.26);var ch=[];H(ch,ins,1.5,f*20);clipIn(s,ch,ins,sol.slice());LY(s,sol,EP(cx+f*6,ty-36,8,3),0);LY(s,sol,ins,0);LY(s,sol,top,0);
  var side=[[cx-rr,ty-34]].concat(arc(cx,ty-2,rr,rr*0.3,PI,0)).concat([[cx+rr,ty-34]]);var sh=[];H(sh,side,2.2,f*80);clipIn(s,sh,RP(cx+f*rr*0.2-rr*1.4,ty-40,cx+f*rr*1.2,ty+16),sol.slice());LY(s,sol,side,0);
  // the lid behind, standing on edge with a candle socket on top
  var lx=cx-f*rr*0.9,lid=EP(lx,ty-74,rr*0.34,rr);LY(s,sol,EP(lx-f*6,ty-74,rr*0.22,rr*0.86),0);LY(s,sol,lid,0);
  candle44(s,sol,lx-f*4,ty-74-rr+2,4,30,0);
  // shelf with a bowl of tinder
  var bx=150-f*124;LY(s,sol,arc(bx,ty-12,22,16,0,PI).concat([[bx-22,ty-12]]),1.6,0);LS(s,sol,fringe(bx-20,bx+20,ty-12,-6,2,R));
  onTable(s,R,ty,sol);return s;});

S('Rushlight holder on a shelf',['Light of a Peeled Rush','Pincer and Counterweight','Cottage Evening','Iron and Oak','Half an Hour of Light'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,166,172),cx=150+f*RR(R,-10,10);
  // the rush held at an angle in the pincer jaw, burning
  var jy=ty-RR(R,118,126),ra=f*RR(R,0.35,0.55);var r0=[cx-Math.cos(ra)*50*f,jy+Math.sin(Math.abs(ra))*20],r1=[cx+Math.cos(ra)*56*f,jy-Math.sin(Math.abs(ra))*22];
  LY(s,sol,[[r1[0],r1[1]-16],[r1[0]+f*5,r1[1]-6],[r1[0],r1[1]],[r1[0]-f*4,r1[1]-6]],0);LS(s,sol,[[r1[0],r1[1]-16],[r1[0]+f*2,r1[1]-30],[r1[0]-f*2,r1[1]-42]]);
  LY(s,sol,strip45(r0,r1,1.6,1.6),0);
  // jaws and counterweight candle socket
  LY(s,sol,[[cx-4,jy-10],[cx+4,jy-10],[cx+3,jy+4],[cx-3,jy+4]],1,90);
  var cw0=[cx,jy];var cwE=[cx-f*34,jy+26];LY(s,sol,strip45(cw0,cwE,2,2),0);LY(s,sol,cylS(s,[],cwE[0],cwE[1]+8,6,14,1.2,90),0);
  // iron upright and its twisted shank (zigzag), oak block base
  var up=RP(cx-3,jy+4,cx+3,ty-34);LY(s,sol,up,0);LS(s,sol,zz(cx-3,cx+3,jy+30,ty-60,2).map(function(p,i){return [p[0],p[1]];}));
  var bl=lathe(cx,[ty-34,ty-28,ty-24,ty-10,ty],[10,16,26,30,34]);var bh=[];H(bh,bl,2.2,f*20);clipIn(s,bh,bl,sol.slice());LY(s,sol,bl,0);
  // a bundle of peeled rushes and a dish of fat beside
  var bx=cx+f*84;for(var k=0;k<7;k++){var x=bx-12+k*4;LS(s,sol,[[x,ty],[x+f*(k-3)*3,ty-92]]);}LY(s,sol,RP(bx-14,ty-50,bx+14,ty-44),1,0);
  var dx=cx-f*80;LY(s,sol,EP(dx,ty-12,24,5),0);LY(s,sol,arc(dx,ty-12,24,5,0,PI).concat(arc(dx,ty-2,18,4,PI,0)),1.6,90);
  // shelf plank on brackets, rough plaster wall of stone
  LY(s,sol,RP(4,ty,296,ty+8),1.4,0);LS(s,sol,[[30,ty+8],[30,ty+30],[50,ty+8]]);LS(s,sol,[[270,ty+8],[270,ty+30],[250,ty+8]]);
  var bg=[brickS(4,6,296,ty-1,RR(R,26,32),RR(R,11,13))];behind(s,bg,sol);behind(s,[rows(4,296,ty+12,195,6)],sol);return s;});

S('Apple press in an orchard',['Pressing Day','The Screw Goes Down','Windfalls into Juice','Cider in October','Oak, Iron and Apples'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,168,174),cx=150+f*RR(R,-34,-22);
  // apples heaped in front, bucket under the spout
  lumps(s,sol,R,cx-f*10+(f>0?60:-120),cx-f*10+(f>0?120:-60),gy,6,7,0);
  var bx=cx+f*62;LY(s,sol,[[bx-14,gy-26],[bx+14,gy-26],[bx+11,gy],[bx-11,gy]],0);clipIn(s,[planks(bx-14,gy-26,bx+14,gy,4,true)],[[bx-14,gy-26],[bx+14,gy-26],[bx+11,gy],[bx-11,gy]],sol.slice());LS(s,sol,arc(bx,gy-30,15,12,PI,TAU));
  // tray and spout, slatted tub with iron bands
  var tyy=gy-48;LY(s,sol,[[cx+f*44,tyy+4],[cx+f*60,tyy+10],[cx+f*60,tyy+14],[cx+f*44,tyy+12]],0);
  var tw=36,tb=tyy-4,th=48;[tb-10,tb-th+8].forEach(function(y){LY(s,sol,RP(cx-tw-1,y,cx+tw+1,y+4),0);});var tub=RP(cx-tw,tb-th,cx+tw,tb);clipIn(s,[comb(cx-tw,cx+tw,tb,th,6)],tub,sol.slice());LY(s,sol,tub,0);
  LY(s,sol,RP(cx-tw-18,tb,cx+tw+18,tb+10),1.4,0);
  // posts, crossbeam, big screw, handle bar
  var top=gy-150;LY(s,sol,RP(cx-tw-24,top,cx+tw+24,top+14),0);clipIn(s,[hatch(RP(cx-tw-24,top,cx+tw+24,top+14),2.2,f*20)],RP(cx-tw-24,top,cx+tw+24,top+14),sol.slice());
  LY(s,sol,RP(cx-8,tb-th-10,cx+8,tb-th),0);var sc=RP(cx-6,top+14,cx+6,tb-th-10);clipIn(s,[zzA45([cx,top+14],[cx,tb-th-10],6,3)],sc,sol.slice());LY(s,sol,sc,0);
  var hy=top+30;LY(s,sol,RP(cx-62,hy-3,cx+62,hy+3),1,0);LY(s,sol,EP(cx,hy,10,6),0);
  [cx-tw-22,cx+tw+10].forEach(function(x){var P=RP(x,top+14,x+12,gy);var h=[];H(h,P,2.4,80);clipIn(s,h,P,sol.slice());LY(s,sol,P,0);});
  LY(s,sol,RP(cx-tw-34,gy-8,cx+tw+34,gy),1.4,0);
  // orchard behind: apple trees with fruit
  for(var i=0;i<3;i++){var tx=[40,150,260][i]+RR(R,-8,8);if(Math.abs(tx-cx)<60)tx+=f*80;if(tx<20||tx>280)continue;LY(s,sol,[[tx-4,gy-30],[tx-3,gy-74],[tx+3,gy-74],[tx+4,gy-30]],1.6,90);crown44(s,sol,R,tx,gy-100,38,32,3,f*40);}
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy-30,5,R));behind(s,[[[4,gy-30],[296,gy-30]]],sol);fin(s,R,bg,sol,gy-31);return s;});

S('Niddy noddy with yarn',['Measuring the Skein','Wound Off the Wheel','Two Yards a Turn','Lanolin and Oak','Grey Wool Drying'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,158,164),cx=150-f*RR(R,24,34),cy=RR(R,90,96);
  // the tool: a central shaft at a tilt with crossbars at each end turned 90 degrees
  var a=f*RR(R,0.5,0.7),L=RR(R,74,80),d=[Math.cos(a),Math.sin(a)],e0=[cx-d[0]*L,cy-d[1]*L],e1=[cx+d[0]*L,cy+d[1]*L];
  var cb0a=[e0[0]-d[1]*42,e0[1]+d[0]*42],cb0b=[e0[0]+d[1]*42,e0[1]-d[0]*42];
  var cb1a=[e1[0]-d[0]*3,e1[1]-30],cb1b=[e1[0]+d[0]*3,e1[1]+30];
  // yarn: many strands wrapped from end to end (one zigzag) plus tie
  var yarn=[],k=0;for(var t=0;t<=1.001;t+=1/20){var p=lerp(cb0a,cb0b,t),q=lerp(cb1a,cb1b,(t*7)%1);if(k%2)yarn.push(p,q);else yarn.push(q,p);k++;}
  var y2=[];for(var t=0.1;t<=0.9;t+=1/14){y2.push(lerp(cb0a,cb0b,t),lerp(cb1b,cb1a,t));}
  LY(s,sol,strip45(cb1a,cb1b,3,3),0);LY(s,sol,EP(cb1a[0],cb1a[1],4,4),0);LY(s,sol,EP(cb1b[0],cb1b[1],4,4),0);
  LY(s,sol,strip45(e0,e1,3.2,3.2),1.2,a*57+90);behind(s,[yarn,y2],sol.slice());LY(s,sol,strip45(cb0a,cb0b,3,3),1.2,a*57);
  // basket of wool balls and a wound skein twisted beside
  var bx=150+f*RR(R,90,100),by=ty;var bk=[[bx-44,by-36],[bx+44,by-36],[bx+36,by],[bx-36,by]];
  [[bx-20,by-44,16],[bx+14,by-48,18],[bx-2,by-60,14]].forEach(function(q){ballS45(s,sol,q[0],q[1],q[2],4);});
  wicker39(s,sol,bk,bx-44,bx+44,by-36,by,5,8);LY(s,sol,bk,0);
  var sk=[];for(var j=0;j<6;j++){var yy=ty-8+j*1.6;sk.push(wave(150-f*120-40,150-f*120+40,yy,2.2,20,j));}A(s,sk);
  onTable(s,R,ty,sol);return s;});

S('Sackbut on a stand',['Renaissance Brass','The Slide Out Long','Narrow Bell, Soft Voice','Before the Trombone','Waiting for the Choir'],function(R){
  var s=[],sol=[],f=f45(R),cy=RR(R,74,80),bx=150+f*RR(R,90,100),bR=RR(R,17,19);
  // bell facing out, small and flared
  var bell=EP(bx,cy,bR*0.42,bR);LY(s,sol,EP(bx,cy,bR*0.22,bR*0.6),0);LY(s,sol,bell,0);
  var fl=[[bx,cy-bR]].concat(quad([bx,cy-bR],[bx-f*14,cy-6],[bx-f*46,cy-4],10)).concat([[bx-f*46,cy+4]]).concat(quad([bx-f*46,cy+4],[bx-f*14,cy+6],[bx,cy+bR],10));var fh=[];H(fh,fl,1.6,90);clipIn(s,fh,fl,sol.slice());LY(s,sol,fl,0);
  // bell section: long tube back and the U bow, then the parallel inner slide tubes and outer slide U far out
  var xb=150-f*RR(R,40,50),y2=cy+20,y3=cy+38,y4=cy+50,xs=150-f*RR(R,124,132);
  LY(s,sol,strip45([bx-f*46,cy],[xb,cy],2.6,2.6),0);LY(s,sol,arc(xb,cy+10,10,10,f>0?PI/2:-PI/2,f>0?1.5*PI:PI/2).concat(arc(xb,cy+10,5,5,f>0?1.5*PI:PI/2,f>0?PI/2:-PI/2)),0);
  LY(s,sol,strip45([xb,y2],[bx-f*24,y2],2.4,2.4),0);
  LY(s,sol,strip45([bx-f*24,y2],[bx-f*24,y3],2.2,2.2),0);LY(s,sol,EP(bx-f*24,y3+4,4,5),1,0);
  [y3,y4].forEach(function(y){LY(s,sol,strip45([bx-f*24,y],[xs,y],2,2),0);});LY(s,sol,arc(xs,(y3+y4)/2,6,6,f>0?PI/2:-PI/2,f>0?1.5*PI:PI/2),0);
  // braces and a ring-and-stay on the slide, garland of engraving on bell
  [[bx-f*60,cy,bx-f*60,y2],[xb+f*8,y2,xb+f*8,y3+0],[xs+f*30,y3,xs+f*30,y4]].forEach(function(q){LY(s,sol,RP(Math.min(q[0],q[2])-2,q[1],Math.min(q[0],q[2])+2,q[3]),1,0);});
  // stand: tripod with a cradle
  var sx=150+f*4,sb=RR(R,170,176);LS(s,sol,[[sx-14,y4+6],[sx,y4+14],[sx+14,y4+6]]);LY(s,sol,RP(sx-2,y4+14,sx+2,sb-22),0);LS(s,sol,[[sx,sb-22],[sx-34,sb]]);LS(s,sol,[[sx,sb-22],[sx+34,sb]]);LS(s,sol,[[sx,sb-22],[sx+6,sb+2]]);
  // music stand and part behind
  var mx=150-f*90;var mp=[[mx-32,40],[mx+32,40],[mx+28,90],[mx-28,90]];clipIn(s,[rows(mx-30,mx+30,46,86,4.5)],mp);LY(s,sol,mp,0);LS(s,sol,[[mx,90],[mx,sb-16],[mx-24,sb]]);LS(s,sol,[[mx,sb-16],[mx+24,sb]]);
  room(s,R,sb,sol,'stripes');return s;});

S('Theorbo against a chair',['Fourteen Courses','The Long Neck','Continuo Waiting','Rose of the Soundboard','Gut Strings, Low Bass'],function(R){
  var s=[],sol=[],f=f45(R),fy=RR(R,182,186);
  // body pear-shaped seen from the front, leaning at an angle
  var a=f*RR(R,0.32,0.42),bc=[150-f*RR(R,40,50),fy-52],bw=RR(R,40,44),bl=RR(R,56,60);
  var body=blob([[0,-bl],[bw*0.7,-bl*0.6],[bw,0],[bw*0.8,bl*0.7],[0,bl],[-bw*0.8,bl*0.7],[-bw,0],[-bw*0.7,-bl*0.6]],7).map(function(p){var c=Math.cos(a),sn=Math.sin(a);return [bc[0]+p[0]*c-p[1]*sn,bc[1]+p[0]*sn+p[1]*c];});
  function P(u,v){var c=Math.cos(a),sn=Math.sin(a);return [bc[0]+u*c-v*sn,bc[1]+u*sn+v*c];}
  // neck, first pegbox, long extension to second pegbox
  var nk=[P(-7,-bl+4),P(-6,-bl-48),P(6,-bl-48),P(7,-bl+4)];var ext=[P(-3,-bl-48),P(-3,-bl-118),P(5,-bl-118),P(5,-bl-48)];
  LY(s,sol,[P(-6,-bl-118),P(-6,-bl-136),P(7,-bl-136),P(7,-bl-118)],1.2,a*57);LY(s,sol,[P(-7,-bl-48),P(-12,-bl-64),P(8,-bl-64),P(7,-bl-48)],1.2,a*57+90);
  var str=[];for(var k=-3;k<=3;k++)str.push([P(k*1.2,bl*0.7),P(k*0.8,-bl-48)]);for(var k=0;k<4;k++)str.push([P(4+k*1.2,bl*0.7),P(0.5+k*0.8,-bl-118)]);behind(s,str,sol.slice());
  var frets=[];for(var j=1;j<9;j++)frets.push([P(-7,-bl+4-j*7),P(7,-bl+4-j*7)]);behind(s,frets,sol.slice());LY(s,sol,ext,0);LY(s,sol,nk,0);
  LY(s,sol,[P(-14,bl*0.6),P(14,bl*0.6),P(14,bl*0.66),P(-14,bl*0.66)],0);
  var rc=P(0,-bl*0.22);LS(s,sol,spiral(rc[0],rc[1],2,13,3,0));var rp=EP(rc[0],rc[1],14,14);LY(s,sol,rp,0);
  var ribs=[];for(var k=-4;k<=4;k++)ribs.push(curve([P(k*bw*0.2,-bl*0.9),P(k*bw*0.26,0),P(k*bw*0.2,bl*0.92)],6));clipIn(s,[hatch(body,2.6,a*57+70)],body.filter(function(){return true;}),sol.slice());LY(s,sol,body,0);
  // chair beside: ladder back
  var cx=150+f*RR(R,64,74),ch=fy;LY(s,sol,RP(cx-30,ch-70,cx+30,ch-62),1.2,0);[cx-28,cx+24].forEach(function(x){LY(s,sol,RP(x,ch-160,x+5,ch),1.4,90);});
  for(var j=0;j<3;j++)LY(s,sol,RP(cx-24,ch-150+j*22,cx+24,ch-144+j*22),0);var seat=[[cx-34,ch-70],[cx+34,ch-70],[cx+28,ch-82],[cx-28,ch-82]];LY(s,sol,seat,0);lattice(s,seat,4);
  room(s,R,fy,sol,'diag');return s;});

S('Tin whistle on sheet music',['A Reel in D','Six Holes and a Fipple','Session Tune','Played by Ear','The Jig on the Page'],function(R){
  var s=[],sol=[],f=f45(R),a=f*RR(R,0.16,0.26),c=[150+f*RR(R,-8,8),RR(R,96,104)],L=RR(R,124,132);
  var d=[Math.cos(a),Math.sin(a)],p0=[c[0]-d[0]*L,c[1]-d[1]*L],p1=[c[0]+d[0]*L,c[1]+d[1]*L];
  // whistle: plastic mouthpiece, window, six holes along the tin tube
  var mp=lerp(p0,p1,0.22);LY(s,sol,strip45(p0,mp,8,7),1.4,a*57+90);var win=lerp(p0,p1,0.25);LY(s,sol,rot(RP(win[0]-4,win[1]-4,win[0]+4,win[1]+4),win[0],win[1],a),1,a*57);
  for(var k=0;k<6;k++){var h=lerp(p0,p1,0.42+k*0.075+(k>2?0.04:0));LY(s,sol,EP(h[0],h[1],3,3),0);s.push(spiral(h[0],h[1],0.4,2.2,1.5,0));}
  var tb=strip45(mp,p1,5.5,5.5);LY(s,sol,tb,0);clipIn(s,[hatch(tb,1.3,a*57)],strip45(lerp(mp,p1,0),p1,5.5,1.6),[]);
  // sheet music: two overlapping pages with staves, notes on some lines
  var pg=[[16,12],[176,6],[184,192],[24,196]],pg2=[[150,18],[290,26],[282,194],[142,188]];
  function staves(P,x0,x1,top,sk){var st=[];for(var g=0;g<5;g++){var y=top+g*34;for(var l=0;l<5;l++){var yy=y+l*3.4;st.push([[x0,yy+sk*x0],[x1,yy+sk*x1]]);}
    for(var n=0;n<6;n++){var nx=x0+12+n*((x1-x0-20)/6)+RR(R,-3,3),ny=y+RI(R,0,8)*1.7+sk*nx;st.push(EP(nx,ny,2.4,1.7).concat([[nx+2.4,ny],[nx+2.4,ny-12]]));}st.push([[x0,y+sk*x0],[x0,y+13.6+sk*x0]]);}
    clipIn(s,st,P,sol.slice());LY(s,sol,P,0);}
  if(f>0){staves(pg2,156,280,34,0.05);staves(pg,26,172,22,-0.035);}else{staves(pg,26,172,22,-0.035);staves(pg2,156,280,34,0.05);}
  behind(s,[rows(4,296,6,196,RR(R,5,6))],sol);return s;});

S('Crumhorns on a table',['Curved Like a Hook','Buzzing Reed Cap','Consort of Three','Bent at the Bell','Renaissance Dance'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,168,174);
  function crum(x,b,h,w,lean){var top=[x+lean,b-h];var sp=[];for(var i=0;i<=20;i++){var t=i/20;sp.push([x+lean*(1-t)+0,b-h+(h-18)*t]);}var hook=arc(x+w*1.6*f,b-18,w*1.6,14,PI*(f>0?1:0),PI*(f>0?0.25:0.75)*1+0);
    var body=tube(sp.concat(hook.slice(1)),function(u){return w*(0.75+u*0.35);}).P;
    LY(s,sol,EP(top[0],top[1]-14,w*0.9,4),0);var cap=RP(top[0]-w*0.9,top[1]-14,top[0]+w*0.9,top[1]+2);LY(s,sol,cap,1.2,90);
    var hs=[];for(var k=0;k<7;k++){var p=sp[4+k*2];hs.push(EP(p[0],p[1],1.8,1.8).concat([[p[0]+1.8,p[1]]]));}A(s,hs);
    var sh=[];H(sh,body,1.8,f*80);clipIn(s,sh,body,sol.slice());LY(s,sol,body,0);return body;}
  crum(150+f*20,ty-60,RR(R,92,100),RR(R,6,7),f*6);crum(150-f*30,ty-70,RR(R,70,78),RR(R,5,6),-f*4);
  // the large bass instrument laid on the table in front, and a rack
  var lx=150-f*110,ly=ty-8;var bt=[];for(var i=0;i<=20;i++)bt.push([lx+f*i*8,ly-i*0.4]);var hk=arc(lx+f*168,ly-26,18,18,PI/2*(f>0?1:1),f>0?-PI/2:1.5*PI);
  LY(s,sol,RP(Math.min(lx,lx-f*16),ly-8,Math.max(lx,lx-f*16),ly+8),1.2,0);var T=tube(bt.concat(hk.slice(1).filter(function(p,i){return i<22;})),function(u){return 7+u*2;}).P;LY(s,sol,T,0);clipIn(s,[hatch(T,1.8,f*70)],T);
  LY(s,sol,RP(150-f*10-60,ty-60,150-f*10+60,ty-54),1,0);LS(s,sol,[[150-f*10-54,ty-54],[150-f*10-54,ty]]);LS(s,sol,[[150-f*10+54,ty-54],[150-f*10+54,ty]]);
  onTable(s,R,ty,sol);return s;});

S('Stationary engine at a show',['Steam Fair, Saturday','Hit and Miss','Flywheels Turning','Water Hopper Steaming','On the Showground'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,170,176),cx=150+f*RR(R,-14,0);
  // trolley wheels
  [cx-60,cx+60].forEach(function(x){spokeW(s,sol,x,gy-12,12,8);});
  // two big flywheels
  var fx=cx-f*20,fy=gy-70,fr=RR(R,40,44);[[fx+f*22,0.92],[fx,1]].forEach(function(q,i){var x=q[0],r=fr*q[1];LY(s,sol,EP(x,fy,7,7),0);if(i===1){var sp=[];for(var k=0;k<6;k++){var a=k*TAU/6+R();sp.push(strip45([x+Math.cos(a)*7,fy+Math.sin(a)*7],[x+Math.cos(a)*r*0.84,fy+Math.sin(a)*r*0.84],2.4,1.6));}sp.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,EP(x,fy,r*0.84,r*0.84),0);LS(s,sol,spiral(x,fy,r*0.86,r*0.98,2.5,0));LY(s,sol,EP(x,fy,r,r),0);}else{behind(s,[circle(x,fy,r)],sol.slice());}});
  // engine block with hopper and cylinder, crank case
  var ex=cx+f*30,eb=gy-24;var hop=[[ex-20,eb-74],[ex+40*f>ex?ex+40:ex+40,eb-74],[ex+36,eb-30],[ex-16,eb-30]];hop=[[ex-22,eb-80],[ex+22,eb-80],[ex+18,eb-34],[ex-18,eb-34]];
  steam(ex,eb-82,30,R()*6).forEach(function(st){LS(s,sol,st);});LY(s,sol,EP(ex,eb-80,22,5),0);var hh=[];H(hh,hop,2.4,f*80);clipIn(s,hh,hop,sol.slice());LY(s,sol,hop,0);
  var cyl=RP(ex-f*0-26,eb-34,ex+f*0+56,eb-14);cyl=f>0?RP(ex-18,eb-34,ex+58,eb-14):RP(ex-58,eb-34,ex+18,eb-14);var fins=[];for(var x=ex+f*24;Math.abs(x-ex)<54;x+=f*5)fins.push([[x,eb-36],[x,eb-12]]);clipIn(s,fins,cyl,sol.slice());LY(s,sol,cyl,0);
  var base=RP(cx-80,eb-14,cx+80,eb);LY(s,sol,base,1.6,0);LY(s,sol,RP(cx-86,gy-22,cx+86,gy-16),1.2,0);
  // exhaust pipe, oil can, rope barrier with posts and a show tent behind
  LY(s,sol,RP(ex-f*30-3,eb-60,ex-f*30+3,eb-34),1,0);
  var rb=[];for(var x=14;x<296;x+=46){LS(s,sol,[[x,gy+8],[x,gy-30]]);if(x+46<296)rb.push(quad([x,gy-28],[x+23,gy-20],[x+46,gy-28],10));}behind(s,rb,sol.slice());
  var tx=150-f*100,tb=gy-34;var tent=[[tx-50,tb],[tx-44,tb-40],[tx,tb-66],[tx+44,tb-40],[tx+50,tb]];var tz=[];for(var k=-5;k<=5;k++)tz.push([[tx+k*9,tb],[tx+k*3,tb-60]]);clipIn(s,tz,tent,sol.slice());LY(s,sol,tent,0);LS(s,sol,flagLine([tx,tb-66],[tx+f*120,tb-70],10,8,5));
  var bg=[];gnd(bg,R,gy);bg.push([[4,gy-34],[296,gy-34]]);H(bg,RP(4,gy-34,296,gy),RR(R,5,6),0);fin(s,R,bg,sol,gy-35);return s;});


// ---- batch 45 chunk B: birds, bats, insects, spiders, deep sea ----
S('Flying fox hanging in a tree',['Wrapped in Its Wings','Fruit Bat at Noon','Upside Down Siesta','Roost in the Fig','Fox Face, Bat Wings'],function(R){
  var s=[],sol=[],f=f45(R),bx=150+f*RR(R,-16,0),by=RR(R,40,46);
  // branch across the top, the bat hanging from it by its feet, wrapped in its wings
  var br=curve([[4,by-14+RR(R,-4,4)],[90,by-8],[200,by-16],[296,by-6]],8);
  var hh=RR(R,92,100),top=by+4,head=[bx,top+hh];
  // face at the bottom: fox-like snout pointing down, ears, eyes
  var fr=13;LY(s,sol,[[bx-5,head[1]+8],[bx,head[1]+22],[bx+5,head[1]+8]],1,0);
  LY(s,sol,[[bx-11,head[1]-6],[bx-16,head[1]+6],[bx-8,head[1]+2]],0);LY(s,sol,[[bx+11,head[1]-6],[bx+16,head[1]+6],[bx+8,head[1]+2]],0);
  eye(s,bx-5,head[1]+6,2.2);eye(s,bx+5,head[1]+6,2.2);var hd=EP(bx,head[1]+4,fr,fr*0.95);var fur=[];H(fur,hd,1.6,80);clipIn(s,fur,RP(bx-fr,head[1]-8,bx+fr,head[1]-1),sol.slice());LY(s,sol,hd,0);
  // wing wrap: leathery folds with finger bones as ridges
  var wrap=blob([[bx-30,top+10],[bx-36,top+hh*0.5],[bx-22,top+hh-6],[bx,top+hh-10],[bx+22,top+hh-6],[bx+36,top+hh*0.5],[bx+30,top+10],[bx,top+2]],6);
  var ribs=[];for(var k=-3;k<=3;k++)ribs.push(curve([[bx+k*4,top+6],[bx+k*9,top+hh*0.45],[bx+k*6,top+hh-10]],6));var sh=[];H(sh,wrap,2.2,f*20);clipIn(s,ribs.concat(sh.filter(function(st,i){return i%2;})),wrap,sol.slice());
  var thumb=[[bx-f*26,top+16],[bx-f*36,top+10],[bx-f*30,top+22]];LY(s,sol,thumb,0);LY(s,sol,wrap,0);
  // feet gripping the branch
  [bx-10,bx+10].forEach(function(x){var y=interpY(br,x);LS(s,sol,[[x,top+4],[x,y+2],[x-3,y-2]]);LS(s,sol,[[x,y+2],[x+3,y-2]]);});
  // second bat further along, smaller, wings half open
  var b2=bx+f*RR(R,96,110),t2=interpY(br,b2)+3;var w2=blob([[b2-18,t2+4],[b2-40,t2+30],[b2-24,t2+40],[b2,t2+60],[b2+24,t2+40],[b2+40,t2+30],[b2+18,t2+4]],5);var r2=[];for(var k=-2;k<=2;k++)r2.push([[b2,t2+6],[b2+k*14,t2+38]]);
  LY(s,sol,EP(b2,t2+64,7,7),1.4,80);clipIn(s,r2,w2,sol.slice());LY(s,sol,w2,0);
  // the branch and its leaves and figs
  var B=tube(br,function(u){return 6-u*2;}).P;var bb=[];H(bb,B,2.6,6);clipIn(s,bb,B,sol.slice());LY(s,sol,B,0);
  for(var i=0;i<6;i++){var x=RR(R,12,288);if(Math.abs(x-bx)<40||Math.abs(x-b2)<40)continue;var y=interpY(br,x);lf(s,sol,[x,y],[x+RR(R,-14,14),y+RR(R,22,34)],RR(R,5,7),1.6,60);if(R()<0.6)LY(s,sol,EP(x+6,y+8,4,5),1.2,0);}
  // foliage canopy above and the sky glimpsed below
  var cn=[];for(var x=4;x<296;x+=26)cn.push(scallop(x+13,by-22,16,10,6,0.12));cn.forEach(function(P){P.pop();LY(s,sol,P.map(function(p){return [p[0],Math.min(p[1],by-8)];}),2.2,40);});
  behind(s,[rows(4,296,by-6,196,RR(R,6,7))],sol);return s;});

S('Shag drying its wings',['Heraldic on the Rock','Green Sheen, Wet Wings','Crested in Spring','Spread to the Wind','Low Rock, High Tide'],function(R){
  var s=[],sol=[],f=f45(R),x=150+f*RR(R,-6,6),b=RR(R,140,146);
  // body upright, long neck, crest, hooked bill
  var hc=[x+f*6,b-104];LY(s,sol,[[hc[0]+f*8,hc[1]-1],[hc[0]+f*30,hc[1]+3],[hc[0]+f*32,hc[1]+7],[hc[0]+f*8,hc[1]+5]],0);eye(s,hc[0]+f*4,hc[1]-1,2);
  LY(s,sol,[[hc[0]-f*2,hc[1]-8],[hc[0]+f*2,hc[1]-20],[hc[0]+f*6,hc[1]-8]],0);var H0=EP(hc[0],hc[1],9,8);LY(s,sol,H0,1.3,30);
  var neck=tube(curve([[hc[0],hc[1]+6],[x+f*12,b-80],[x+f*2,b-62]],6),function(u){return 5+u*5;}).P;LY(s,sol,neck,1.4,f*60);
  // wings held out to dry: wide, ragged trailing edge, feather rows as zigzags
  [-1,1].forEach(function(k){var sh=[x+k*12,b-62];var tip=[x+k*RR(R,104,112),b-RR(R,96,104)],el=[x+k*56,b-86];
    var W=[sh,el,tip,[tip[0]-k*4,tip[1]+16],[x+k*86,b-58],[x+k*66,b-46],[x+k*44,b-40],[x+k*24,b-38]];var fe=[];for(var j=0;j<4;j++){var a=lerp(sh,tip,0.2+j*0.2),c=[a[0],a[1]+18+j*2];fe.push(zz(Math.min(a[0],a[0]+k*0.1),Math.max(a[0],a[0]+0.1),0,0,1));}
    var rows2=[];for(var j=0;j<5;j++){var y0=b-80+j*7;rows2.push(zz(Math.min(x+k*14,x+k*110),Math.max(x+k*14,x+k*110),y0,y0+6,3.2));}clipIn(s,rows2,W,sol.slice());LY(s,sol,W,0);});
  var body=blob([[x-14,b-64],[x+14,b-64],[x+20,b-30],[x+10,b-4],[x-10,b-4],[x-20,b-30]],5);var bh=[];H(bh,body,1.6,f*20);clipIn(s,bh,body,sol.slice());LY(s,sol,body,0);
  LY(s,sol,[[x-8,b-4],[x-f*0-14,b+8],[x+14,b+8],[x+8,b-4]],1.4,90);
  // rock with weed and limpets, sea all round, spray
  var rk=blob([[x-80,b+6],[x-50,b-4],[x+40,b-2],[x+90,b+10],[x+110,b+40],[x-100,b+42]],5);var rh=[];H(rh,rk,2.6,f*50);clipIn(s,rh,rk,sol.slice());LY(s,sol,rk,0);
  for(var i=0;i<5;i++){var lx=x+RR(R,-70,80),ly=b+RR(R,10,30);LY(s,sol,arc(lx,ly,4,3,PI,TAU).concat([[lx-4,ly]]),0);}
  var bg=[];seaSky(s,R,bg,sol,b-12);return s;});

S('Great tit at a feeder',['Teacher, Teacher','Black Cap, Yellow Front','Peanuts in the Cage','Frost in the Garden','First at the Feeder'],function(R){
  var s=[],sol=[],f=f45(R),fx=150-f*RR(R,30,40),ft=RR(R,32,38),fb=RR(R,150,156);
  // the bird clinging to the side of the mesh feeder, head up
  var bx=fx+f*26,bb=RR(R,106,114);song43(s,sol,R,bx,bb,RR(R,22,25),-f,{hg:1.1,stripe:0});
  // black bib stripe down the breast
  LS(s,sol,[[bx-f*10,bb-38],[bx-f*12,bb-14],[bx-f*8,bb-4]]);LS(s,sol,[[bx-f*8,bb-38],[bx-f*6,bb-12]]);
  LS(s,sol,[[bx,bb],[fx+f*14,bb+4]]);LS(s,sol,[[bx-f*6,bb-2],[fx+f*14,bb-6]]);
  // feeder: cylinder of mesh, lid, hook, tray, peanuts showing
  var w=14;LY(s,sol,EP(fx,ft-6,4,4),0);LS(s,sol,[[fx,ft-2],[fx,ft+6]]);LY(s,sol,EP(fx,ft+8,w+3,4),0);LY(s,sol,RP(fx-w-3,ft+8,fx+w+3,ft+14),1.2,90);
  var cyl=RP(fx-w,ft+14,fx+w,fb-8);var mesh=[];H(mesh,cyl,3,45);H(mesh,cyl,3,-45);for(var i=0;i<8;i++){var px=fx+RR(R,-w+4,w-4),py=RR(R,ft+20,fb-14);mesh.push(EP(px,py,3,2).concat([[px+3,py]]));}clipIn(s,mesh,cyl,sol.slice());LY(s,sol,cyl,0);
  LY(s,sol,RP(fx-w-6,fb-8,fx+w+6,fb-2),1.2,0);
  // hanging from a branch of a garden tree, feeding station pole
  var br=curve([[4,ft-12],[fx,ft-10],[200,ft-20],[296,ft-34]],8);LY(s,sol,tube(br,function(u){return 6-u*3;}).P,2.2,10);
  for(var i=0;i<5;i++){var x=RR(R,20,280);if(Math.abs(x-fx)<30)continue;var y=interpY(br,x);LS(s,sol,[[x,y],[x+RR(R,-10,10),y-RR(R,16,28)]]);}
  // a second tit waiting on the fence below
  var gy=RR(R,170,176);var fy=gy-30;LY(s,sol,RP(4,fy,296,fy+5),1.2,0);LS(s,sol,comb(4,296,gy,30,RR(R,18,22)));
  song43(s,sol,R,150+f*RR(R,90,104),fy,15,f,{hg:1.2});
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,6,R));fin(s,R,bg,sol,gy-1);return s;});

S('Wheatear on a stone',['White Rump on the Moor','Back from Africa','Mask and Buff Breast','Bobbing on the Cairn','Upland Spring'],function(R){
  var s=[],sol=[],f=f45(R),x=150+f*RR(R,-14,0),b=RR(R,104,110);
  song43(s,sol,R,x,b,RR(R,26,29),f,{stripe:1,bg:1.6,ta:0.25});
  // black eye mask and pale brow
  var hc=[x+f*26,b-62];LY(s,sol,lens([hc[0]-f*12,hc[1]+1],[hc[0]+f*12,hc[1]+1],3),1,0);
  LS(s,sol,[[x,b],[x-f*4,b+8]]);LS(s,sol,[[x+f*8,b],[x+f*10,b+8]]);
  // the stone: a big lichened boulder with a smaller cairn of stones
  var st=blob([[x-74,b+8],[x-50,b+2],[x+30,b],[x+78,b+12],[x+92,b+46],[x-92,b+48]],5);
  var lich=[];for(var i=0;i<6;i++){var lx=x+RR(R,-60,60),ly=b+RR(R,12,34);var lp=scallop(lx,ly,RR(R,5,9),RR(R,3,5),6,0.25);lich.push(lp);}clipIn(s,lich,st,sol.slice());var sh=[];H(sh,st,2.4,f*-30);clipIn(s,sh,RP(x+f*10-100,b,x+f*10+(f>0?100:-100)*0,b+50).concat([]),[]);
  shX(s,sol,st,x+f*20,x+f*96,2.2,f*-40);LY(s,sol,st,0);
  for(var i=0;i<3;i++){var cx=150-f*RR(R,90,104),cy=b+40-i*14;LY(s,sol,EP(cx+RR(R,-4,4),cy,22-i*5,7),1.6,30);}
  // moorland: heather tufts, a drystone wall, hills
  var gy=b+48;var bg=[];gnd(bg,R,gy);for(var i=0;i<10;i++)bg.push(tuft44(RR(R,10,290),gy+RR(R,6,30),RR(R,8,14),RR(R,6,10),R));
  bg.push(brickS(4,gy-14,296,gy,RR(R,14,18),7));hills(bg,R,gy-16,RR(R,30,46),RR(R,4.5,5.5),[],RR(R,15,30));fin(s,R,bg,sol,gy-17);return s;});

S('Swifts at the eaves',['Screaming Parties','Under the Old Tiles','June Evening','Never Landing','Back to the Same Roof'],function(R){
  var s=[],sol=[],f=f45(R),ey=RR(R,62,70);
  // swifts: sickle wings, forked tail, all touching the roof edge or each other via their arcs
  function swift(x,y,sz,a,toEave){var c=Math.cos(a),sn=Math.sin(a);function T(p){return [x+(p[0]*c-p[1]*sn)*sz,y+(p[0]*sn+p[1]*c)*sz];}
    var W=[[-0.2,0],[-1.2,-0.7],[-2.6,-0.5],[-1.2,-0.25],[0,0.15],[1.2,-0.25],[2.6,-0.5],[1.2,-0.7],[0.2,0]].map(T);var Bd=[[-0.25,-0.5],[0.25,-0.5],[0.2,0.6],[0.45,1.1],[0,0.8],[-0.45,1.1],[-0.2,0.6]].map(T);
    LY(s,sol,Bd,1.2,a*57);LY(s,sol,W,0);s.push([T([-0.3,-0.3]),T([-2.2,-0.5])]);s.push([T([0.3,-0.3]),T([2.2,-0.5])]);}
  // the roof: tiled eaves along the top, gutter-less wooden fascia, a hole under the tiles
  var tiles=[];var tr=RP(4,4,296,ey);tiles.push(scallopRows(4,296,10,ey-6,RR(R,12,14),RR(R,7,8)));clipIn(s,tiles,tr);s.push([[4,ey],[296,ey]]);
  LY(s,sol,RP(4,ey,296,ey+8),1.2,0);var hx=150+f*RR(R,30,50);
  // the wall below: rendered with a sash window and drainpipe
  var wx=150-f*RR(R,70,90);var wn=RP(wx-28,ey+40,wx+28,ey+110);LY(s,sol,RP(wx-32,ey+108,wx+32,ey+114),1,0);var pn=[[[wx,ey+40],[wx,ey+108]],[[wx-28,ey+74],[wx+28,ey+74]]];for(var k=1;k<3;k++)pn.push([[wx-28+k*18.7,ey+40],[wx-28+k*18.7,ey+108]]);clipIn(s,pn,wn);LY(s,sol,wn,0);
  var dp=150+f*RR(R,110,124);LY(s,sol,RP(dp-3,ey+8,dp+3,196),1,90);
  swift(hx,ey+16,10,PI*0.05,1);
  for(var i=0;i<6;i++){var x=RR(R,30,270),y=RR(R,ey+30,170);if(Math.abs(x-wx)<40&&y<ey+120)x+=f*80;swift(x,y,RR(R,12,17),RR(R,-0.5,0.5),0);}
  LY(s,sol,EP(hx,ey+4,6,3),0);
  // the render: horizontal float marks, and the evening sky between
  behind(s,[rows(4,296,ey+12,196,RR(R,7,8))],sol);return s;});

S('Lanternfly on a trunk',['Red Under Grey','Spotted Forewings','Jumping Planthopper','Bark and Wings','Wings Open Once'],function(R){
  var s=[],sol=[],f=f45(R),cx=150+f*RR(R,-6,10),cy=RR(R,92,100),a=f*RR(R,-0.25,-0.1)-PI/2;
  function P(u,v){var c=Math.cos(a),sn=Math.sin(a);return [cx+u*c-v*sn,cy+u*sn+v*c];}
  // head forward (up the trunk), forewings tented with spots, hindwings fanned with banded red
  LY(s,sol,[P(50,-6),P(58,0),P(50,6)],1,0);eye(s,P(52,-6)[0],P(52,-6)[1],1.8);eye(s,P(52,6)[0],P(52,6)[1],1.8);
  LS(s,sol,[P(56,-4),P(66,-14)]);LS(s,sol,[P(56,4),P(66,14)]);
  var fw=[P(48,0),P(30,-22),P(-30,-34),P(-60,-26),P(-62,0),P(-60,26),P(-30,34),P(30,22)];
  var sp=[];for(var i=0;i<16;i++){var u=RR(R,-50,30),v=RR(R,-26,26);var q=P(u,v);var rr=RR(R,2.4,3.6);sp.push(EP(q[0],q[1],rr,rr));}
  var veins=[[P(40,0),P(-62,0)]];for(var k=-2;k<=2;k++)if(k)veins.push(curve([P(40,k*3),P(-10,k*12),P(-56,k*12)],5));clipIn(s,veins,fw,sol.slice());sp.forEach(function(e){LY(s,sol,e,0);});
  var reticN=[];for(var u=-60;u<-20;u+=6)reticN.push([P(u,-26),P(u,26)]);clipIn(s,reticN,fw,sol.slice());LY(s,sol,fw,0);
  
  // legs gripping bark
  [[30,-1],[10,-1],[-10,-1],[30,1],[10,1],[-10,1]].forEach(function(q){var p=P(q[0],q[1]*8),e=P(q[0]+RR(R,-6,6),q[1]*28);LS(s,sol,[p,lerp(p,e,0.5),e]);});
  // the trunk: deep vertical ridged bark, with egg mass smear and a second smaller insect
  var tr=RP(40,4,260,196);var bark=[];for(var x=44;x<258;x+=RR(R,5,7)){var pts=[];for(var y=4;y<=196;y+=12)pts.push([x+RR(R,-3,3),y]);bark.push(curve(pts,4));}
  var cr=[];for(var i=0;i<12;i++){var x=RR(R,46,254),y=RR(R,8,190);cr.push([[x,y],[x+RR(R,-6,6),y+RR(R,6,14)]]);}behind(s,bark.concat(cr),sol);
  var em=EP(150-f*80,160,14,8);LY(s,sol,em,1.4,0);LS(s,sol,[[40,4],[40,196]]);LS(s,sol,[[260,4],[260,196]]);
  behind(s,[rows(4,40,6,196,6),rows(260,296,6,196,6)],sol);return s;});

S('Dobsonfly on a rock',['Mandibles Like Tongs','River Night Visitor','Veined Like Leaded Glass','Hellgrammite Grown Up','By the Riffle'],function(R){
  var s=[],sol=[],f=f45(R),cx=150+f*RR(R,-10,4),cy=RR(R,104,110);
  // head with long crossed mandibles, antennae
  var hx=cx+f*62;LY(s,sol,[[hx+f*10,cy-4],[hx+f*44,cy-14],[hx+f*46,cy-10],[hx+f*12,cy]],0);LY(s,sol,[[hx+f*10,cy+4],[hx+f*44,cy+14],[hx+f*46,cy+10],[hx+f*12,cy]],0);
  LS(s,sol,curve([[hx+f*6,cy-8],[hx+f*30,cy-40],[hx+f*60,cy-56]],6));LS(s,sol,curve([[hx+f*6,cy+8],[hx+f*34,cy-24],[hx+f*70,cy-30]],6));
  var hd=EP(hx,cy,13,11);eye(s,hx+f*4,cy-7,2.4);LY(s,sol,hd,1.4,f*40);
  LY(s,sol,EP(cx+f*44,cy,9,8),1.6,90);
  // four long veined wings folded flat over the body
  var W=[[cx+f*36,cy-8],[cx-f*20,cy-24],[cx-f*90,cy-26],[cx-f*108,cy-14],[cx-f*100,cy],[cx-f*30,cy+4],[cx+f*36,cy+6]];var W2=W.map(function(p){return [p[0],2*cy-p[1]];});
  [W2,W].forEach(function(P,i){var vn=[];for(var k=0;k<4;k++)vn.push(curve([[cx+f*34,cy+(i?-2:2)],[cx-f*30,cy+(i?-1:1)*(6+k*5)],[cx-f*100,cy+(i?-1:1)*(4+k*5)]],5));clipIn(s,vn,P,sol.slice());LY(s,sol,P,0);});
  // legs on the rock
  [[cx+f*40,1],[cx+f*30,1],[cx+f*20,1]].forEach(function(q,i){LS(s,sol,[[q[0],cy+6],[q[0]+f*(10-i*12),cy+16],[q[0]+f*(14-i*14),cy+24]]);});
  // river rock and the stream around it
  var rk=blob([[cx-130,cy+24],[cx-60,cy+12],[cx+40,cy+14],[cx+130,cy+28],[cx+140,cy+60],[cx-140,cy+62]],5);var rh=[];H(rh,rk,2.2,f*20);clipIn(s,rh,rk,sol.slice());LY(s,sol,rk,0);
  var bg=[];bg.push(waterS(R,4,296,cy+30,196,RR(R,5,6),1.6));var bk=cy-46;bg.push([[4,bk],[296,bk]]);reedBed(bg,R,4,296,bk,24,50,RI(R,10,14));behind(s,bg,sol);
  behind(s,[waterS(R,4,296,bk+6,cy+28,6,1)],sol);rowsSky(s,R,sol,6,bk-1,RR(R,6,7));return s;});

S('Carpenter bee at a flower',['Wood Borer in Lavender','Blue-Black and Buzzing','Robbing the Nectar','Heavy on the Stem','Violet Wings'],function(R){
  var s=[],sol=[],f=f45(R),cx=150+f*RR(R,-10,6),cy=RR(R,78,86);
  // big glossy bee, wings up, gripping a sage flower
  var hd=[cx+f*30,cy+4];LS(s,sol,curve([[hd[0]+f*6,hd[1]-8],[hd[0]+f*16,hd[1]-22],[hd[0]+f*28,hd[1]-24]],5));LS(s,sol,curve([[hd[0]+f*8,hd[1]-6],[hd[0]+f*22,hd[1]-16],[hd[0]+f*34,hd[1]-14]],5));
  eye(s,hd[0]+f*4,hd[1]-3,3);LY(s,sol,EP(hd[0],hd[1],12,11),1.2,f*30);
  var th=EP(cx+f*4,cy,18,16);var thh=[];H(thh,th,1.4,f*40);clipIn(s,thh,th,sol.slice());
  var ab=EP(cx-f*32,cy+8,30,20);var shine=arc(cx-f*30,cy+2,18,10,PI*1.1,PI*1.7);
  [-1,1].forEach(function(k){var w=[[cx+f*0,cy-10],[cx-f*30,cy-40-k*6],[cx-f*70,cy-38-k*10],[cx-f*60,cy-24-k*4],[cx-f*14,cy-8]];var vn=[];vn.push([[cx,cy-10],[cx-f*60,cy-34-k*8]]);vn.push([[cx-f*20,cy-24],[cx-f*36,cy-14]]);clipIn(s,vn,w,sol.slice());LY(s,sol,w,0);});
  LY(s,sol,th,0);var abh=[];H(abh,ab,1.2,f*70);behind(s,[shine],sol.slice());clipIn(s,abh,ab,sol.slice());LY(s,sol,ab,0);
  [[cx+f*10,1],[cx-f*4,1],[cx-f*18,1]].forEach(function(q,i){LS(s,sol,[[q[0],cy+12],[q[0]+f*(4-i*6),cy+28],[q[0]+f*(8-i*8),cy+36]]);});
  // the flower: a spike of hooded blooms on a square stem, leaves
  var fx=cx+f*2,ft=cy+30;var stem=[[fx,ft],[fx,196]];LS(s,sol,stem);
  for(var i=0;i<7;i++){var y=ft+i*14,k=i%2?1:-1;var hp=[[fx,y],[fx+k*16,y-8],[fx+k*26,y-2],[fx+k*18,y+4],[fx,y+4]];LY(s,sol,hp,1,30*k);}
  for(var i=0;i<3;i++){var y=ft+110+i*24,k=i%2?1:-1;lf(s,sol,[fx,y],[fx+k*RR(R,44,54),y-RR(R,6,14)],RR(R,8,10),1.8,k*30);}
  // further flower spikes behind, cut by the bee and flower
  var bg=[];for(var j=0;j<4;j++){var x=RR(R,20,280);if(Math.abs(x-fx)<40)continue;var top=RR(R,70,120);bg.push([[x,top],[x,196]]);for(var i=0;i<5;i++){var y=top+i*11,k=i%2?1:-1;bg.push([[x,y],[x+k*10,y-5],[x+k*16,y],[x,y+3]]);}}
  behind(s,bg,sol);behind(s,[rows(4,296,6,196,RR(R,6,7))],sol);return s;});

S('Harvestman on a mossy log',['Eight Long Stilts','Not Quite a Spider','Daddy Longlegs at Dusk','Moss and Fungus','Stepping Over Lichen'],function(R){
  var s=[],sol=[],f=f45(R),cx=150+f*RR(R,-10,10),cy=RR(R,96,104);
  // tiny round body, eye turret, eight very long bent legs reaching to the log
  LY(s,sol,EP(cx,cy-7,3,3),0);var bd=EP(cx,cy,15,12);var bh=[];H(bh,bd,1,f*30);clipIn(s,bh,bd,sol.slice());LY(s,sol,bd,0);
  var lgY=RR(R,150,156);for(var k=0;k<8;k++){var side=k<4?-1:1,i=k%4,a=-PI/2+side*(0.5+i*0.32);var kn=[cx+Math.cos(a)*RR(R,40,60)*(i<2?1:1.1),cy-RR(R,40,70)+i*12];var ft=[cx+side*RR(R,40,130)*(0.4+i*0.25),lgY+RR(R,-4,10)];LS(s,sol,[[cx+side*4,cy],kn,ft]);}
  // the log lengthways with moss clumps, bracket fungus and bark rings
  var lt=lgY-6,lb=lgY+40;var log=[[4,lt],[296,lt-6],[296,lb-4],[4,lb]];var lgB=[];for(var x=10;x<296;x+=RR(R,16,24))lgB.push([[x,lt+2],[x+RR(R,-8,8),lb-2]]);H(lgB,[[4,lt+20],[296,lt+14],[296,lb-4],[4,lb]],2.4,4);clipIn(s,lgB,log,sol.slice());
  for(var i=0;i<6;i++){var mx=RR(R,10,290),my=interpY([[4,lt],[296,lt-6]],mx);var m=scallop(mx,my,RR(R,14,22),RR(R,5,7),8,0.2);m.pop();m=m.filter(function(p){return true;});LY(s,sol,m,1.2,40);}
  var fx=150-f*RR(R,70,90);for(var j=0;j<3;j++){var fy=lt+10+j*9;LY(s,sol,arc(fx+j*4,fy,18-j*4,6,PI,TAU).concat([[fx+j*4-18+j*4,fy]]),1.2,0);}
  LY(s,sol,log,0);LY(s,sol,EP(f>0?14:286,(lt+lb)/2,10,22),0);
  // woodland floor: leaves, ferns, tree trunks behind
  var bg=[[[4,lt-4],[296,lt-4]]];for(var i=0;i<3;i++){var x=RR(R,20,280);bg.push(fern([x,lt-4],[x+RR(R,-20,20),lt-40],[x+RR(R,-30,30),lt-70],60));}
  fin(s,R,bg,sol,lt-5);behind(s,[rows(4,296,lb+6,196,RR(R,5,6))],sol);return s;});

S('Trapdoor spider at its burrow',['Lid Ajar','Silk-Hinged Door','Waiting in the Bank','Ambush at Dusk','A Door in the Soil'],function(R){
  var s=[],sol=[],f=f45(R),cx=150+f*RR(R,-8,8),gy=RR(R,96,102);
  // cut-away bank: soil above ground line shown as section below; burrow tube going down, spider at the mouth
  var bw=RR(R,13,15),bot=RR(R,180,186);var bur=[[cx-bw,gy]].concat(arc(cx,bot-bw,bw,bw,PI,0).reverse().slice(0)).concat([[cx+bw,gy]]);bur=[[cx-bw,gy],[cx-bw-2,bot-bw]].concat(arc(cx,bot-bw,bw+2,bw+2,PI,0).reverse()).concat([[cx+bw+2,bot-bw],[cx+bw,gy]]);
  // spider: front legs reaching out of the door, body just inside
  var sb=[cx,gy+12];LY(s,sol,EP(sb[0],sb[1]+14,9,12),1.2,90);LY(s,sol,EP(sb[0],sb[1],8,7),1,0);for(var k=0;k<4;k++){var sd=k%2?1:-1,i=k>>1;LS(s,sol,[[cx+sd*6,gy+6+i*6],[cx+sd*(20+i*10),gy-8+i*4],[cx+sd*(30+i*16),gy-2+i*2]]);}
  // the hinged trapdoor raised on one side, thick and bevelled, soil on top
  var dh=[cx-f*bw,gy],dt=[cx+f*bw*1.4,gy-26];var door=[[dh[0],dh[1]],[dt[0],dt[1]],[dt[0]+f*4,dt[1]+6],[dh[0]+f*4,dh[1]+2]];LY(s,sol,door,1.2,f*60);var ds=[];for(var i=0;i<6;i++){var p=lerp(dh,dt,RR(R,0.1,0.9));ds.push(EP(p[0],p[1]-2,2,1.4).concat([[p[0]+2,p[1]-2]]));}behind(s,ds,sol.slice());
  // silk lining of the burrow: rings
  var rn=[];for(var y=gy+30;y<bot-bw;y+=6)rn.push([[cx-bw,y],[cx+bw,y+2]]);clipIn(s,rn,bur,sol.slice());LY(s,sol,bur,0);
  // soil section: pebbles and roots, strata lines
  var sec=RP(4,gy,296,196);var st=[];for(var i=0;i<16;i++){var px=RR(R,10,290),py=RR(R,gy+8,192);if(Math.abs(px-cx)<bw+10)continue;st.push(EP(px,py,RR(R,3,6),RR(R,2,4)));}
  for(var i=0;i<4;i++){var rx=RR(R,20,280);st.push(curve([[rx,gy],[rx+RR(R,-14,14),gy+30],[rx+RR(R,-24,24),gy+64]],6));}
  st.forEach(function(e){behind(s,[e],sol.slice());});var sh=[];H(sh,sec,RR(R,3.2,4),f*12);behind(s,sh,sol);
  // surface: moss, grass and a beetle walking toward the door
  var bx=cx-f*RR(R,60,80);LY(s,sol,EP(bx,gy-6,10,6),1.2,0);LY(s,sol,EP(bx+f*11,gy-6,4,4),0);for(var k=0;k<3;k++){LS(s,sol,[[bx-6+k*6,gy-2],[bx-8+k*6,gy]]);}
  var bg=[[[4,gy],[296,gy]],tufts(4,296,gy,10,R)];behind(s,bg,sol);fin(s,R,[],sol,gy-1);return s;});

S('Sea lily on the seabed',['Feather Star on a Stalk','Living Fossil','Arms Open to the Current','Crinoid Garden','Deep Water Bloom'],function(R){
  var s=[],sol=[],f=f45(R),bedY=RR(R,168,174),cx=150+f*RR(R,-20,0),top=RR(R,46,52);
  // crown: calyx cup with ten feathery arms curling outward
  var cup=[[cx-10,top+28],[cx+10,top+28],[cx+6,top+40],[cx-6,top+40]];LY(s,sol,cup,1.2,90);
  for(var k=0;k<10;k++){var a=-PI/2+(k-4.5)*0.28,L=RR(R,58,72),curl=(k<5?-1:1);var p0=[cx+Math.cos(a)*8,top+28+Math.sin(a)*4];
    var pts=[p0,[p0[0]+Math.cos(a)*L*0.4,p0[1]+Math.sin(a)*L*0.5],[p0[0]+Math.cos(a)*L*0.75+curl*8,p0[1]+Math.sin(a)*L*0.6+12],[p0[0]+Math.cos(a)*L*0.8+curl*18,p0[1]+Math.sin(a)*L*0.35+24]];
    LS(s,sol,plume(pts,RR(R,4,5),2));}
  // stalk with jointed segments and whorls of cirri, down to the holdfast
  var stl=curve([[cx,top+40],[cx+f*8,top+80],[cx-f*4,bedY-40],[cx+f*2,bedY]],8);var T=tube(stl,function(u){return 3+u*1.4;}).P;var seg=[];for(var i=2;i<stl.length-2;i+=3){var p=stl[i];seg.push([[p[0]-4,p[1]],[p[0]+4,p[1]]]);}
  for(var i=6;i<stl.length-4;i+=9){var p=stl[i];[-1,1].forEach(function(k){LS(s,sol,quad(p,[p[0]+k*10,p[1]-2],[p[0]+k*14,p[1]+6],6));});}
  clipIn(s,seg,T);LY(s,sol,T,0);LY(s,sol,[[cx-14,bedY+4],[cx-6,bedY-4],[cx+6,bedY-4],[cx+14,bedY+4]],1.2,0);
  // a second smaller sea lily and a brittle-star on the bed
  var x2=cx+f*RR(R,96,110),t2=RR(R,100,110);LS(s,sol,curve([[x2,bedY],[x2-f*4,t2+30],[x2+f*2,t2]],8));for(var k=0;k<6;k++){var a=-PI/2+(k-2.5)*0.4;LS(s,sol,plume([[x2,t2],[x2+Math.cos(a)*16,t2+Math.sin(a)*18],[x2+Math.cos(a)*24,t2-Math.sin(a)*-4+10]],3,2));}
  var bx=cx-f*RR(R,90,104);LY(s,sol,EP(bx,bedY+6,5,3),1,0);for(var k=0;k<5;k++){var a=k*TAU/5;LS(s,sol,curve([[bx+Math.cos(a)*4,bedY+6+Math.sin(a)*2],[bx+Math.cos(a+0.3)*14,bedY+6+Math.sin(a+0.3)*5],[bx+Math.cos(a-0.2)*24,bedY+6+Math.sin(a-0.2)*7]],5));}
  // marine snow drifting is left out (floating bits); deep water as long slow wave rows
  underwater(s,R,sol,bedY);return s;});

S('Siphonophore drifting',['A Colony on One String','Glass Bells and Lures','Long Chain in the Dark','Midwater Lantern','Drifting Siphon'],function(R){
  var s=[],sol=[],f=f45(R);
  // stem winding across the frame, a float at the head, swimming bells, then repeating groups with tentacles
  var pts=[],x0=f>0?30:270,y0=RR(R,40,50);for(var i=0;i<=8;i++){var t=i/8;pts.push([x0+f*t*240,y0+t*110+18*Math.sin(t*5+R())]);}var st=curve(pts,10);
  var hd=st[0];LY(s,sol,EP(hd[0]-f*6,hd[1]-8,7,10),1,30);
  for(var k=0;k<5;k++){var p=st[2+k*3],q=st[4+k*3];var bell=blob([[p[0],p[1]-8],[p[0]+f*14,p[1]-10],[p[0]+f*20,p[1]],[p[0]+f*14,p[1]+10],[p[0],p[1]+8]],4);LY(s,sol,EP(p[0]+f*14,p[1],3,4),0);LY(s,sol,bell,0);}
  LS(s,sol,st);
  for(var i=20;i<st.length-2;i+=6){var p=st[i];LY(s,sol,EP(p[0],p[1]+4,3,5),0);var L=RR(R,30,60),tn=[];for(var j=0;j<=12;j++){var t=j/12;tn.push([p[0]+3*Math.sin(t*6+i),p[1]+6+t*L]);}LS(s,sol,tn);
    for(var j=2;j<12;j+=3){var q=tn[j];LS(s,sol,[q,[q[0]+4,q[1]+2],[q[0]+3,q[1]+5],[q[0]+6,q[1]+6]]);}}
  // deep water: dark gradient of rows getting closer toward the bottom
  var bg=[],y=8,g=8,d=1;var rw=[];while(y<196){var w=wave(4,296,y,0.8,RR(R,40,60),R()*6);if(d<0)w.reverse();A(rw,w);d=-d;y+=g;g=Math.max(3.4,g*0.93);}bg.push(rw);behind(s,bg,sol);return s;});


// ---- batch 45 chunk C: places, machines, vehicles, plants ----
S('Pit headframe',['Winding Wheels Still','Over the Shaft','Colliery Skyline','Steel Legs, Two Pulleys','Last Shift Up'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,170,176),cx=150+f*RR(R,-30,-16),top=RR(R,30,36);
  // two big spoked winding wheels at the top
  var wr=RR(R,20,23);[[cx-wr-2,top+wr],[cx+wr+2,top+wr]].forEach(function(c){LY(s,sol,EP(c[0],c[1],4,4),0);var sp=[];for(var k=0;k<8;k++){var a=k*PI/4;sp.push([[c[0]+Math.cos(a)*4,c[1]+Math.sin(a)*4],[c[0]+Math.cos(a)*wr*0.86,c[1]+Math.sin(a)*wr*0.86]]);}behind(s,sp,sol.slice());LS(s,sol,spiral(c[0],c[1],wr*0.86,wr,2,0));LY(s,sol,EP(c[0],c[1],wr,wr),0);});
  // ropes down to the engine house
  var eh=cx+f*110;LS(s,sol,[[cx-wr-2+(f>0?wr:-wr)*0,top+2],[eh-f*20,gy-70]]);LS(s,sol,[[cx+wr+2,top+2],[eh-f*14,gy-66]]);
  // the frame: platform, four splayed legs with lattice bracing, back-stays leaning toward the engine house
  var pt=top+wr*2+4;LY(s,sol,RP(cx-50,pt,cx+50,pt+6),1.2,0);LS(s,sol,comb(cx-50,cx+50,pt,8,6));
  [[cx-44,pt+6,cx-64,gy],[cx+44,pt+6,cx+64,gy],[cx-20,pt+6,cx-30,gy],[cx+20,pt+6,cx+30,gy]].forEach(function(q){girder(s,sol,[q[0],q[1]],[q[2],q[3]],5,8);});
  var lv=[];for(var y=pt+20;y<gy-10;y+=24){var t=(y-pt)/(gy-pt);var xl=cx-44-20*t,xr=cx+44+20*t;lv.push([[xl,y],[xr,y]]);lv.push([[xl,y],[xr,Math.min(gy,y+24)]]);}behind(s,lv,sol.slice());
  girder(s,sol,[cx+f*40,pt],[cx+f*130,gy-4],6,10);
  // engine house with tall arched windows and a chimney; heapstead buildings at the foot
  var hx0=f>0?eh-20:eh-60,hx1=hx0+80,ht=gy-74;LY(s,sol,[[hx0,ht],[hx0+40,ht-20],[hx1,ht]],0);var hw=[];for(var x=hx0+10;x<hx1-8;x+=22)hw.push(archP?archP(x+6,gy-12,6,30):rect(x,gy-48,x+12,gy-12));hw.forEach(function(P){LY(s,sol,P,1.4,90);});
  var hb=[];A(hb,brickS(hx0,ht,hx1,gy,14,6));clipIn(s,hb,RP(hx0,ht,hx1,gy),sol.slice());LY(s,sol,RP(hx0,ht,hx1,gy),0);
  var chx=150-f*120;LY(s,sol,[[chx-8,gy],[chx-5,gy-140],[chx+5,gy-140],[chx+8,gy]],0);clipIn(s,[brickS(chx-8,gy-140,chx+8,gy,6,5)],[[chx-8,gy],[chx-5,gy-140],[chx+5,gy-140],[chx+8,gy]]);
  var sh=RP(cx-50,gy-40,cx+50,gy);LY(s,sol,[[cx-54,gy-40],[cx,gy-54],[cx+54,gy-40]],0);clipIn(s,[comb(cx-50,cx+50,gy,40,5)],sh,sol.slice());LY(s,sol,sh,0);
  // spoil heap and rails
  var bg=[];gnd(bg,R,gy);bg.push([[4,gy+10],[296,gy+10]]);bg.push(comb(4,296,gy+14,4,8));var hp=[[f>0?4:296,gy],[f>0?60:240,gy-46],[f>0?120:180,gy]];H(bg,hp,3,f*30);bg.push(hp);fin(s,R,bg,sol,gy-1);return s;});

S('Canal boat lift',['Narrowboat in the Caisson','Up Fifty Feet','Water Lifted Whole','Two Tanks Balanced','Iron Cathedral'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,176,180),wl=gy-110;
  // a narrowboat in the raised caisson (top) and the lower canal at the bottom
  var cx=150+f*RR(R,-6,6),cw=86,ct=wl-6,cb=wl+26;
  var nb=[[cx-60,ct+6],[cx+62,ct+6],[cx+70,ct+2],[cx+56,ct+18],[cx-58,ct+18]];var cab=RP(cx-44,ct-10,cx+40,ct+6);var cwin=[];for(var x=cx-40;x<cx+36;x+=12)cwin.push(rect(x,ct-6,x+7,ct+1));cwin.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,RP(cx+44,ct-6,cx+50,ct+6),0);
  LY(s,sol,cab,1.6,90);LY(s,sol,nb,0);
  // caisson tank with gates, riveted plates
  var cs=RP(cx-cw,ct,cx+cw,cb);var rv=[];for(var x=cx-cw+8;x<cx+cw;x+=12)rv.push([[x,ct+20],[x,cb]]);clipIn(s,rv.concat([rows(cx-cw,cx+cw,ct+20,cb,6)]),cs,sol.slice());LY(s,sol,cs,0);
  // the lifting frame: tall A-shaped cast iron legs with sheave wheels on top
  [cx-cw-10,cx+cw+10].forEach(function(x){var top=wl-80;LY(s,sol,EP(x,top-6,10,10),0);LS(s,sol,spiral(x,top-6,2,9,2,0));girder(s,sol,[x,top],[x-14,gy],6,10);girder(s,sol,[x,top],[x+14,gy],6,10);});
  LY(s,sol,RP(cx-cw-10,wl-84,cx+cw+10,wl-80),1,0);
  // aqueduct trough leading off at upper level, a lower caisson and lower canal water
  var ax0=f>0?cx+cw+24:4,ax1=f>0?296:cx-cw-24;LY(s,sol,RP(ax0,ct+4,ax1,cb-6),0);clipIn(s,[brickS(ax0,cb-6,ax1,gy-30,18,8)],RP(ax0,cb-6,ax1,gy-30),sol.slice());
  for(var x=ax0+12;x<ax1-10;x+=34)LY(s,sol,archP(x+12,gy-30,10,20),1.6,90);
  var lc=RP(cx-cw,gy-34,cx+cw,gy-10);clipIn(s,[waterS(R,cx-cw,cx+cw,gy-28,gy-12,4,1)],lc,sol.slice());LY(s,sol,lc,0);
  var bg=[];bg.push(waterS(R,4,296,gy,196,4,1));bg.push([[4,gy],[296,gy]]);hills(bg,R,gy-40,RR(R,20,30),5);fin(s,R,bg,sol,gy-41);return s;});

S('Foghorn station on a headland',['Two Trumpets to Sea','Moan in the Mist','Engine House on the Point','Before the Fog Rolls In','Sound Over the Water'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,116,122),hx=150+f*RR(R,20,40);
  // the twin horns on the roof, flaring toward the sea
  var ry=gy-46;[[0,-8],[0,8]].forEach(function(q,i){var y=ry-14+i*14;var h=[[hx,y-3],[hx+f*44,y-12],[hx+f*44,y+12],[hx,y+3]];var hh=[];H(hh,h,1.6,90);clipIn(s,hh,h,sol.slice());LY(s,sol,EP(hx+f*44,y,4,12),0);LY(s,sol,h,0);});
  LY(s,sol,RP(hx-4,ry-20,hx+4,ry),1,0);
  // white-washed engine house with pitched roof, door and windows, chimney
  var w=56,P=RP(hx-w,ry,hx+w,gy);LY(s,sol,[[hx-w-6,ry],[hx-w+8,ry-18],[hx+w-8,ry-18],[hx+w+6,ry]],1.4,0);
  [[hx-30,ry+12],[hx+18,ry+12]].forEach(function(q){LY(s,sol,rect(q[0],q[1],q[0]+14,q[1]+18),0);s.push([[q[0]+7,q[1]],[q[0]+7,q[1]+18]]);});LY(s,sol,RP(hx-6,ry+18,hx+8,gy),1.2,90);
  LY(s,sol,RP(hx-w+10,ry-34,hx-w+20,ry-18),1.2,90);LY(s,sol,P,0);
  // keeper's cottage, wall and path
  var kx=hx-f*104;var kp=RP(kx-30,gy-34,kx+30,gy);LY(s,sol,[[kx-34,gy-34],[kx,gy-56],[kx+34,gy-34]],1.6,f*30);LY(s,sol,rect(kx-6,gy-20,kx+6,gy),0);LY(s,sol,kp,0);
  LS(s,sol,comb(kx-60,kx+60,gy,8,6));
  // headland cliff falling to the sea with waves breaking at its foot
  var cl=f>0?[[4,gy],[hx+w+20,gy],[hx+w+30,gy+26],[hx+w+46,gy+50],[hx+w+52,196],[4,196]]:[[296,gy],[hx-w-20,gy],[hx-w-30,gy+26],[hx-w-46,gy+50],[hx-w-52,196],[296,196]];
  var ch=[];H(ch,cl,RR(R,3.4,4),f*40);clipIn(s,ch,cl,sol.slice());LS(s,sol,cl.concat([cl[0]]));sol.push(cl);
  lumps(s,sol,R,f>0?hx+w+50:20,f>0?280:hx-w-50,190,3,7,1.4);
  var bg=[];bg.push(waterS(R,4,296,gy+8,196,RR(R,6,7),1.2));bg.push([[4,gy+4],[296,gy+4]]);behind(s,bg,sol);sky2(s,R,gy+3,sol);return s;});

S('Maltings with kiln cowls',['Barley Turned by Hand','Pyramid Roofs','Smell of Toasting Malt','Cowls Turning','Floor Maltings'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,166,172);
  // two kilns with pyramid roofs topped by white cowls
  var k0=150+f*RR(R,40,52);[k0,k0+f*66].forEach(function(x,i){var kb=gy-80,w=26;var cw=[[x-6,kb-66],[x-6,kb-80],[x+f*10,kb-86],[x+f*14,kb-78],[x+6,kb-72],[x+6,kb-66]];LY(s,sol,cw,1.2,90);
    var pyr=[[x-w,kb],[x-5,kb-66],[x+5,kb-66],[x+w,kb]];var ph=[];H(ph,[[x,kb-66],[x+5,kb-66],[x+w,kb],[x,kb]],2,f*70);clipIn(s,ph.concat([rows(x-w,x+w,kb-60,kb,6)]),pyr,sol.slice());LY(s,sol,pyr,0);
    var bod=RP(x-w-4,kb,x+w+4,gy);clipIn(s,[brickS(x-w-4,kb,x+w+4,gy,18,8)],bod,sol.slice());LY(s,sol,bod,0);});
  // the long malting floor building: three storeys of small windows, loading door with hoist
  var lx0=f>0?10:150-f*0,lx1=f>0?k0-34:290;if(f<0){lx0=k0+34;lx1=290;}if(f>0){lx0=10;lx1=k0-34;}
  var lb=RP(lx0,gy-70,lx1,gy);var ws=[];for(var r=0;r<2;r++)for(var x=lx0+10;x<lx1-12;x+=22)ws.push(RP(x,gy-62+r*26,x+9,gy-52+r*26));ws.forEach(function(P){LY(s,sol,P,0);});
  var dx=(lx0+lx1)/2;LY(s,sol,RP(dx-8,gy-66,dx+8,gy-40),1.4,90);LS(s,sol,[[dx,gy-70],[dx,gy-86],[dx+f*16,gy-86],[dx+f*16,gy-70]]);
  LY(s,sol,[[lx0-4,gy-70],[lx0+10,gy-90],[lx1-10,gy-90],[lx1+4,gy-70]],0);clipIn(s,[zz(lx0+4,lx1-4,gy-88,gy-72,3.4)],[[lx0-4,gy-70],[lx0+10,gy-90],[lx1-10,gy-90],[lx1+4,gy-70]],sol.slice());
  clipIn(s,[brickS(lx0,gy-70,lx1,gy,22,10)],lb,sol.slice());LY(s,sol,lb,0);
  // barley sacks on a cart and the river in front
  var cx=150-f*20;for(var j=0;j<3;j++)LY(s,sol,blob([[cx-12+j*14,gy+20],[cx-10+j*14,gy+6],[cx+j*14,gy+2],[cx+8+j*14,gy+8],[cx+6+j*14,gy+20]],3),1.4,30);LY(s,sol,RP(cx-20,gy+20,cx+40,gy+26),1,0);spokeW(s,sol,cx-8,gy+32,8,6);spokeW(s,sol,cx+28,gy+32,8,6);
  var bg=[];gnd(bg,R,gy);bg.push(waterS(R,4,296,gy+46,196,5,1));bg.push([[4,gy+42],[296,gy+42]]);fin(s,R,bg,sol,gy-1);return s;});

S('Troglodyte houses in a cliff',['Doors in the Tufa','Living in the Rock','Chimneys from the Hillside','Cave Homes of the Valley','Vines on the Terrace'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,166,172),ct=RR(R,40,48);
  // cliff face across the frame with houses carved in: doors, windows, stone frontages, chimneys poking from the top
  var top=[];for(var x=4;x<=296;x+=12)top.push([x,ct+8*Math.sin(x/40+R())+RR(R,-2,2)]);
  var fronts=[[RR(R,20,30),gy,70,62],[RR(R,120,130),gy,80,70],[RR(R,224,232),gy,60,56],[RR(R,70,80),gy-80,52,34],[RR(R,180,190),gy-84,50,34]];
  fronts.forEach(function(q,i){var x=q[0],b=q[1],w=q[2],h=q[3];var dr=archP(x+w*0.3,b,8,h*0.4);LY(s,sol,dr,1.6,90);
    LY(s,sol,rect(x+w*0.55,b-h*0.7,x+w*0.55+12,b-h*0.7+12),0);if(w>55)LY(s,sol,rect(x+w*0.1-4,b-h*0.7,x+w*0.1+8,b-h*0.7+12),0);
    var fr=RP(x,b-h,x+w,b);clipIn(s,[brickS(x,b-h,x+w,b,RR(R,12,16),RR(R,7,9))],fr,sol.slice());LY(s,sol,fr,0);
    var chx=x+w*0.7,cy=interpY(top,chx);LY(s,sol,RP(chx-4,cy-14,chx+4,cy+2),1.2,90);
    if(i>=3){LY(s,sol,RP(x-6,b,x+w+6,b+4),1,0);LS(s,sol,comb(x-6,x+w+6,b,8,5));}});
  // vine on a pergola on the lower terrace
  var vx=150+f*RR(R,40,60);LS(s,sol,[[vx-30,gy],[vx-30,gy-40]]);LS(s,sol,[[vx+30,gy],[vx+30,gy-40]]);vine(s,[[vx-34,gy-40],[vx,gy-46],[vx+34,gy-40]],R);
  // the rock: soft strata lines with eroded holes, a top edge with scrub
  var rk=[[4,gy]].concat(top).concat([[296,gy]]);var st=[];for(var y=ct+14;y<gy;y+=RR(R,7,9))st.push(wave(4,296,y,1.6,RR(R,40,70),R()*6));for(var i=0;i<8;i++){var x=RR(R,10,290),y=RR(R,ct+20,gy-10);st.push(EP(x,y,RR(R,3,6),RR(R,2,4)).concat([[x+3,y]]));}
  behind(s,st,sol.concat([]));LS(s,sol,top);sol.push(rk);
  for(var x=10;x<290;x+=RR(R,18,28)){var y=interpY(top,x);bush(s,sol,R,x,y+2,RR(R,6,10),RR(R,8,12),0);}
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,5,R));behind(s,bg,sol);sky(s,R,ct+12,sol);return s;});

S('Hacienda courtyard',['Arcade in the Shade','Fountain and Bougainvillea','Siesta Hour','Tiles and Whitewash','Old Ranch House'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,160,166);
  // the fountain in the middle: octagonal basin with tiled sides, bowl and spout
  var fx=150+f*RR(R,-8,8);LY(s,sol,EP(fx,gy-58,4,4),0);LS(s,sol,[[fx,gy-54],[fx-10,gy-40]]);LS(s,sol,[[fx,gy-54],[fx+10,gy-40]]);
  LY(s,sol,EP(fx,gy-38,22,5),0);LY(s,sol,arc(fx,gy-38,22,5,0,PI).concat([[fx-6,gy-28],[fx+6,gy-28]]),1.4,90);LY(s,sol,RP(fx-4,gy-28,fx+4,gy-12),0);
  var bs=[[fx-46,gy-12],[fx+46,gy-12],[fx+50,gy+6],[fx-50,gy+6]];var tl=[];H(tl,bs,5,45);H(tl,bs,5,-45);clipIn(s,tl,bs,sol.slice());LY(s,sol,bs,0);LY(s,sol,EP(fx,gy-12,46,5),0);
  // potted agave and a bench
  var px=fx-f*86;var pot=[[px-14,gy+6],[px-18,gy-18],[px+18,gy-18],[px+14,gy+6]];for(var k=0;k<7;k++){var a=-PI/2+(k-3)*0.36;lf(s,sol,[px,gy-18],[px+Math.cos(a)*36,gy-18+Math.sin(a)*34],4,0,0);}LY(s,sol,pot,1.6,f*60);
  // the arcade: round arches on columns, tiled roof above, bougainvillea spilling
  var ay=gy-24,ah=RR(R,62,68),n=5,aw=292/n;var row=[];for(var i=0;i<n;i++){var x=4+i*aw+aw/2;var ap=archP(x,ay,aw*0.36,ah-aw*0.36);LY(s,sol,ap,0);var sh=[];H(sh,ap,2.4,0);clipIn(s,sh,RP(x-aw*0.36,ay-ah,x+aw*0.36,ay-ah*0.4));}
  var wallP=RP(4,ay-ah-14,296,ay);LY(s,sol,[[4,ay-ah-14],[296,ay-ah-14],[296,ay-ah-30],[4,ay-ah-30]],0);clipIn(s,[scallopRows(4,296,ay-ah-28,ay-ah-14,10,5)],RP(4,ay-ah-30,296,ay-ah-14));
  for(var i=0;i<3;i++){var bx=RR(R,30,270),by=ay-ah-12;var bl=scallop(bx,by+12,RR(R,20,26),RR(R,12,16),10,0.2);bl.pop();LY(s,sol,bl,1.6,40);}
  sol.push(wallP);s.push(poly(wallP));
  var bg=[];cobbles(bg,R,gy,[]);behind(s,bg,sol);behind(s,[[[4,ay],[296,ay]],rows(4,296,ay+3,gy,5)],sol);skyFill(s,ay-ah-30,7,5.5,5,sol);return s;});

S('Snow fence on a moor',['Slats Against the Drift','Winter Road Kept Open','Drift on the Lee Side','Wind from the North','Moor Under Snow'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,128,134);
  // the fence: slatted panels on posts receding across the moor, drifts piled behind them
  var x0=f>0?10:290,x1=f>0?290:10,y0=gy+44,y1=gy+4,h0=46,h1=12;
  var N=RI(R,8,9);for(var i=0;i<N;i++){var t=i/N,t2=(i+1)/N;var xa=x0+(x1-x0)*t,xb=x0+(x1-x0)*t2,ya=y0+(y1-y0)*t,yb=y0+(y1-y0)*t2,ha=h0+(h1-h0)*t,hb=h0+(h1-h0)*t2;
    var pan=[[xa,ya],[xb,yb],[xb,yb-hb],[xa,ya-ha]];var sl=[],d=1,n=Math.max(4,Math.round(Math.abs(xb-xa)/4.2));for(var k=0;k<=n;k++){var u=k/n,x=xa+(xb-xa)*u,yb2=ya+(yb-ya)*u,hh=ha+(hb-ha)*u;if(d>0)sl.push([x,yb2],[x,yb2-hh]);else sl.push([x,yb2-hh],[x,yb2]);d=-d;}
    LY(s,sol,[[xa-1.5,ya+4],[xa-1.5,ya-ha-4],[xa+1.5,ya-ha-4],[xa+1.5,ya+4]],0);clipIn(s,[sl],pan,sol.slice());LY(s,sol,pan,0);
    var dr=curve([[xa,ya-ha*0.2],[(xa+xb)/2,(ya+yb)/2-ha*0.5],[xb,yb-hb*0.2]],5);behind(s,[dr],sol.slice());}
  // a road on the windward side with snow poles, and a lone sheep shelter
  var rd=curve([[f>0?4:296,y0+24],[150,gy+30],[f>0?296:4,gy+10]],8);LS(s,sol,rd);LS(s,sol,rd.map(function(p){return [p[0],p[1]+10];}));
  for(var t=0.1;t<1;t+=0.2){var p=rd[Math.floor(t*(rd.length-1))];LY(s,sol,RP(p[0]-1.2,p[1]-14,p[0]+1.2,p[1]),1,0);}
  var bx=150-f*RR(R,60,80),by=gy+2;LY(s,sol,[[bx-24,by],[bx-24,by-14],[bx,by-24],[bx+24,by-14],[bx+24,by]],0);clipIn(s,[brickS(bx-24,by-14,bx+24,by,10,5)],RP(bx-24,by-14,bx+24,by),sol.slice());
  // snow: sastrugi lines on the ground, low hills, heavy sky
  var bg=[];snowBG(s,R,bg,sol,gy);hills(bg,R,gy-1,RR(R,20,32),0);behind(s,bg,sol);skyFill(s,gy-2,7,5.4,5,sol);return s;});

S('Ice sculpture of a swan',['Carved for the Square','Melting by Noon','Chainsaw Swan','Clear as Glass','Neck Like a Question'],function(R){
  var s=[],sol=[],f=f45(R),cx=150+f*RR(R,-6,6),b=RR(R,140,146);
  // swan on a block plinth: neck, head, raised carved wings, all as clear ice with facet lines
  var hc=[cx+f*30,b-116];LY(s,sol,[[hc[0]+f*6,hc[1]-2],[hc[0]+f*22,hc[1]+6],[hc[0]+f*6,hc[1]+6]],0);LY(s,sol,EP(hc[0],hc[1]+1,9,7),0);
  var neck=tube(curve([[hc[0]-f*4,hc[1]+6],[cx+f*10,b-96],[cx+f*36,b-70],[cx+f*20,b-46]],6),function(u){return 4+u*6;}).P;var nf=[];H(nf,neck,5,f*-40);clipIn(s,nf,neck,sol.slice());LY(s,sol,neck,0);
  [[-1,1]].forEach(function(){});
  var wing=[[cx+f*16,b-48],[cx-f*10,b-90],[cx-f*40,b-110],[cx-f*70,b-96],[cx-f*80,b-70],[cx-f*60,b-40]];var fs=[];for(var k=0;k<6;k++)fs.push([[cx+f*10,b-46],[cx-f*(20+k*10),b-104+k*10]]);clipIn(s,fs,wing,sol.slice());LY(s,sol,wing,0);
  var body=blob([[cx+f*34,b-40],[cx-f*10,b-52],[cx-f*70,b-40],[cx-f*86,b-24],[cx-f*40,b-14],[cx+f*30,b-16]],6);var bf=[];H(bf,body,6,f*30);clipIn(s,bf,body,sol.slice());LY(s,sol,body,0);
  // plinth block of ice, glints, puddle
  var pl=RP(cx-90,b-14,cx+70,b+20);if(f<0)pl=RP(cx-70,b-14,cx+90,b+20);var gl=[];for(var k=0;k<8;k++){var x=RR(R,pl[0][0]+8,pl[1][0]-8);gl.push([[x,b-12],[x+RR(R,-6,6),b+18]]);}clipIn(s,gl,pl,sol.slice());LY(s,sol,pl,0);
  LS(s,sol,EP(cx,b+26,110,6).concat([[cx+110,b+26]]));
  // the winter square: lamp posts and a fir tree with lights, rope barrier
  var lx=150+f*RR(R,110,124);LY(s,sol,EP(lx,b-110,7,9),1,0);LY(s,sol,RP(lx-2,b-100,lx+2,b+30),0);LY(s,sol,RP(lx-6,b+26,lx+6,b+32),1,0);
  var tx=150-f*RR(R,118,128);pineT(s,tx,b+30,2.2,2.2);sol.push([[tx-40,b+30],[tx,b-100],[tx+40,b+30]]);
  var bg=[];cobbles(bg,R,b+32,[]);behind(s,bg,sol);facade(s,R,b+30,sol);sky(s,R,b+29,sol);return s;});

S('Water lily in flower',['Noon on the Lake','Pads and a Pink Cup','Opened for the Sun','Bud Beside It','Still Water Bloom'],function(R){
  var s=[],sol=[],f=f45(R),cx=150+f*RR(R,-14,0),cy=RR(R,108,114);
  // the flower: pointed petals in two rings, golden stamens in the middle
  var st=[];for(var k=0;k<14;k++){var a=PI+k*PI/13;st.push([[cx+Math.cos(a)*5,cy-4+Math.sin(a)*2],[cx+Math.cos(a)*10,cy-10+Math.sin(a)*3]]);}st.forEach(function(q){LS(s,sol,q);});LY(s,sol,EP(cx,cy-6,11,4),1,0);
  var inner=[];for(var k=0;k<5;k++){var a=-PI/2+(k-2)*0.4;var tip=[cx+Math.cos(a)*30,cy-4+Math.sin(a)*38];LY(s,sol,lens([cx+(k-2)*4,cy],tip,7),1.4,(k-2)*20);}
  for(var k=0;k<8;k++){var a=PI+(k+0.5)*PI/8;var tip=[cx+Math.cos(a)*64,cy+Math.sin(a)*34];var P=lens([cx+(k-3.5)*5,cy+4],tip,10);LY(s,sol,P,0);s.push([[cx+(k-3.5)*5,cy+4],lerp([cx+(k-3.5)*5,cy+4],tip,0.8)]);}
  for(var k=0;k<4;k++){var a=(k<2?PI*0.05:PI*0.95)+(k%2?0.18:-0.1);var tip=[cx+Math.cos(a)*70,cy+6+Math.sin(a)*10];LY(s,sol,lens([cx,cy+6],tip,9),1.6,0);}
  // the pads: big notched discs with radiating veins, floating on rings of water
  var pads=[[cx+f*86,cy+40,52,15],[cx-f*90,cy+30,44,12],[cx-f*20,cy+60,64,16],[cx+f*96,cy-24,34,9],[cx-f*110,cy-30,30,8]];
  pads.forEach(function(q){var px=q[0],py=q[1],rx=q[2],ry=q[3],na=R()*0.8-0.4+PI/2;var P=arc(px,py,rx,ry,na+0.18,na+TAU-0.18).concat([[px,py]]);var vn=[];for(var k=0;k<10;k++){var a=na+0.3+k*(TAU-0.6)/9;vn.push([[px,py],[px+Math.cos(a)*rx*0.94,py+Math.sin(a)*ry*0.94]]);}clipIn(s,vn,P,sol.slice());LY(s,sol,P,0);LS(s,sol,arc(px,py+3,rx+6,ry+3,0.2,PI-0.2));});
  // a closed bud on its stalk
  var bx=cx+f*RR(R,40,50),by=cy-40;LY(s,sol,lens([bx,by+20],[bx+f*4,by-18],8),1.4,f*20);LS(s,sol,[[bx,by+20],[bx+f*2,by+40]]);
  var bg=[];bg.push(waterS(R,4,296,8,196,RR(R,6,7),1.2));behind(s,bg,sol);return s;});

S('Cardoon in seed',['Thistle Taller Than Me','Silver Leaves, Purple Heads','Gone to Seed','Bees in Summer','Architectural Thistle'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,176,180),cx=150+f*RR(R,-10,10);
  // three heads on tall stems: spiky bracts below, fluffy seed tufts above
  var hs=[[cx,RR(R,44,50),20],[cx-f*56,RR(R,70,78),16],[cx+f*50,RR(R,86,94),15]];
  hs.forEach(function(q){var x=q[0],y=q[1],r=q[2];var tf=[];for(var k=0;k<15;k++){var a=PI+k*PI/14;tf.push([x+Math.cos(a)*r*0.3,y-r*0.5],[x+Math.cos(a)*r*1.5,y-r*0.5+Math.sin(a)*r*1.4],[x+Math.cos(a)*r*0.3,y-r*0.5]);}LS(s,sol,tf);
    var hd=blob([[x-r,y-r*0.5],[x-r*0.95,y+r*0.4],[x,y+r],[x+r*0.95,y+r*0.4],[x+r,y-r*0.5]],5);var br=[];for(var row=0;row<4;row++){var yy=y-r*0.3+row*r*0.35;for(var k=-3;k<=3;k++){var bx2=x+k*r*0.28;br.push([[bx2-3,yy+4],[bx2,yy-3],[bx2+3,yy+4]]);}}clipIn(s,br,hd,sol.slice());LY(s,sol,hd,0);
    var stem=[[x,y+r],[x+f*RR(R,-4,4),gy-40]];LY(s,sol,strip45(stem[0],stem[1],1.8,3),0);});
  // deeply cut silver leaves at the base, arching
  for(var k=0;k<6;k++){var a=-PI/2+(k-2.5)*0.48,L=RR(R,70,96);var p0=[cx+(k-2.5)*6,gy-6],p1=[p0[0]+Math.cos(a)*L*1.2,p0[1]+Math.sin(a)*L*0.7];
    var mid=lerp(p0,p1,0.5);var lp=[];var n=8;for(var i=0;i<=n;i++){var t=i/n,c=lerp(p0,p1,t),w=(1-t)*16+2,nx=-(p1[1]-p0[1]),ny=p1[0]-p0[0],l=Math.hypot(nx,ny);lp.push([c[0]+nx/l*w*(i%2?1:0.4),c[1]+ny/l*w*(i%2?1:0.4)]);}
    var rp=[];for(var i=n;i>=0;i--){var t=i/n,c=lerp(p0,p1,t),w=(1-t)*16+2,nx=-(p1[1]-p0[1]),ny=p1[0]-p0[0],l=Math.hypot(nx,ny);rp.push([c[0]-nx/l*w*(i%2?1:0.4),c[1]-ny/l*w*(i%2?1:0.4)]);}
    var P=lp.concat(rp);behind(s,[[p0,p1]],sol.slice());LY(s,sol,P,2.6,a*57+60);}
  // garden behind: a wall with a gate and a gravel path
  var bg=[];gnd(bg,R,gy);bg.push(brickS(4,gy-50,296,gy,30,10));bg.push([[4,gy-54],[296,gy-54]]);fin(s,R,bg,sol,gy-55);return s;});

S('Sea kale on shingle',['Cabbage of the Beach','White Flowers on Stones','Blue Leaves, Grey Pebbles','Wind on the Ness','Salt Garden'],function(R){
  var s=[],sol=[],f=f45(R),cx=150+f*RR(R,-20,0),gy=RR(R,138,144);
  // flower heads: a dome of tiny four-petal flowers as scallop clusters
  [[cx-f*10,gy-66,40,18],[cx+f*44,gy-52,26,12]].forEach(function(q){var P=scallop(q[0],q[1],q[2],q[3],RI(R,16,20),0.2);P.pop();var dots=[];for(var i=0;i<22;i++){var px=q[0]+RR(R,-q[2],q[2])*0.8,py=q[1]+RR(R,-q[3],q[3])*0.7;dots.push(spiral(px,py,0.3,2,1.2,0));}clipIn(s,dots,P,sol.slice());LY(s,sol,P,0);
    for(var k=0;k<5;k++)LS(s,sol,[[q[0]+(k-2)*q[2]*0.3,q[1]+q[3]*0.6],[cx+(k-2)*4,gy-20]]);});
  // waxy crinkled leaves, broad and wavy-edged
  for(var k=0;k<7;k++){var a=PI+k*PI/6+RR(R,-0.1,0.1),L=RR(R,44,60);var c=[cx+Math.cos(a)*L*0.7,gy-14+Math.sin(a)*L*0.3];
    var P=scallop(c[0],c[1],L*0.5,L*0.28,9,0.15);P.pop();P=rot(P,c[0],c[1],a+PI/2);var vn=[[[cx,gy-14],[c[0]+Math.cos(a)*L*0.4,c[1]+Math.sin(a)*L*0.2]]];var sh=[];H(sh,P,2,a*57+50);clipIn(s,vn.concat(k%2?sh:[]),P,sol.slice());LY(s,sol,P,0);}
  // shingle: rounded pebbles in bands, sea and a wooden groyne
  var peb=[];for(var r=0;r<6;r++){var y=gy+8+r*9+r*r*0.8,w=8+r*2,row=[[4,y]];for(var x=4+RR(R,0,6);x+w<296;x+=w)A(row,arc(x+w/2,y,w/2,3+r*0.6,PI,TAU));row.push([296,y]);if(r%2)row.reverse();peb.push(row);}
  var gx=150-f*RR(R,90,110);var gr=[[gx-6,gy-30],[gx+6,gy-30],[gx+10,gy+60],[gx-10,gy+60]];clipIn(s,[planks(gx-10,gy-30,gx+10,gy+60,5,true)],gr,sol.slice());LY(s,sol,gr,0);
  behind(s,peb,sol);var bg=[];bg.push([[4,gy],[296,gy]]);var sea=gy-28;bg.push([[4,sea],[296,sea]]);bg.push(waterS(R,4,296,sea+5,gy-3,5,1));behind(s,bg,sol);sky2(s,R,sea-1,sol);return s;});

S('Loofah gourds on a trellis',['Sponges Growing','Yellow Flowers, Green Gourds','Hanging by the Shed','Vine Over the Frame','Dried for the Bath'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,176,180),ty=RR(R,40,46);
  // long ridged gourds hanging from the trellis bars
  var gs=[];for(var i=0;i<5;i++){var x=40+i*55+RR(R,-8,8),L=RR(R,64,96),top=ty+RR(R,6,16);gs.push([x,top,L]);}
  gs.forEach(function(q,i){var x=q[0],t=q[1],L=q[2],w=RR(R,8,10),cv=RR(R,-10,10);var sp=curve([[x,t],[x+cv*0.5,t+L*0.5],[x+cv,t+L]],8);var P=tube(sp,function(u){return u<0.12?w*0.4:w*(1-0.2*Math.abs(u-0.6));}).P;
    var rb=[];for(var k=-2;k<=2;k++)rb.push(sp.map(function(p,j){return [p[0]+k*w*0.36*Math.sin(Math.min(1,j/sp.length*4)*PI/2),p[1]];}));if(i===2){var net=[];H(net,P,3,40);H(net,P,3,-40);rb=net;}
    clipIn(s,rb,P,sol.slice());LY(s,sol,P,0);});
  // big lobed leaves, curling tendrils and yellow flowers along the vine
  for(var i=0;i<7;i++){var x=RR(R,14,286),y=ty+RR(R,-6,16);var P=heartLeaf(x,y,RR(R,12,16),RR(R,-0.6,0.6)+PI);LY(s,sol,P,1.8,40);}
  for(var i=0;i<4;i++){var x=RR(R,20,280),y=ty-4;var fl=[];for(var k=0;k<5;k++){var a=k*TAU/5;fl.push([x+Math.cos(a)*9,y+Math.sin(a)*9],[x+Math.cos(a+0.6)*3,y+Math.sin(a+0.6)*3]);}LY(s,sol,fl,0);}
  LS(s,sol,[[4,ty-6],[296,ty-8]]);
  // trellis: bamboo frame and posts, wire grid; garden bed and shed wall behind
  LY(s,sol,RP(4,ty-2,296,ty+3),1,0);[20,150,280].forEach(function(x){LY(s,sol,RP(x-3,ty,x+3,gy),1.2,90);});
  var gr=[];for(var x=30;x<290;x+=26)gr.push([[x,ty],[x,gy-20]]);behind(s,gr,sol.slice());
  var bg=[];gnd(bg,R,gy);bg.push(planks(4,ty+30,296,gy,RR(R,8,10),true));bg.push([[4,ty+30],[296,ty+30]]);behind(s,bg,sol);sky(s,R,ty-3,sol);return s;});

S('Sugar cane harvest',['Cutting by the Row','Cane Taller Than the Cart','Stalks and Long Leaves','Burnt Field at Dawn','Bundles for the Mill'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,164,170);
  // bundles of cut cane on a cart in front
  var cx=150+f*RR(R,30,50),cb=gy+6;spokeW(s,sol,cx-30,cb+10,14,10);spokeW(s,sol,cx+30,cb+10,14,10);
  var bed=RP(cx-60,cb-12,cx+60,cb-2);LY(s,sol,bed,1.4,0);
  var stk=[];for(var k=0;k<9;k++){var y=cb-14-k*5.2,x0=cx-70+RR(R,-4,4),x1=cx+70+RR(R,-4,4);var P=RP(x0,y-2.4,x1,y+2.4);LY(s,sol,P,0);for(var x=x0+12;x<x1;x+=RR(R,14,18))s.push([[x,y-2.4],[x,y+2.4]]);}
  // standing cane: tall segmented stalks with long arching leaves
  for(var i=0;i<14;i++){var x=4+i*22+RR(R,-6,6);if(Math.abs(x-cx)<80&&i%2)continue;var top=RR(R,24,50),b=gy;var stalk=RP(x-2.4,top+30,x+2.4,b);
    var nodes=[];for(var y=top+40;y<b;y+=RR(R,12,16))nodes.push([[x-2.4,y],[x+2.4,y]]);
    for(var k=0;k<4;k++){var y=top+30+k*10,d=k%2?1:-1;behind(s,[quad([x,y],[x+d*24,y-30],[x+d*44,y-6],10)],sol.slice());}
    behind(s,nodes,sol.slice());LY(s,sol,stalk,0);}
  // the cleared field with cut stubble rows and a mill chimney far off
  var bg=[];furrows(bg,R,gy,14);var mx=150-f*110;bg.push([[mx-6,gy],[mx-4,gy-90],[mx+4,gy-90],[mx+6,gy]]);fin(s,R,bg,sol,gy-1);return s;});

S('Dawn redwood by a lake',['Copper in November','Fossil Tree Alive','Feathered Needles','Buttressed and Fluted','Reflection Before Frost'],function(R){
  var s=[],sol=[],f=f45(R),wy=RR(R,138,144),tx=150+f*RR(R,-20,0);
  // conical tree: fluted trunk widening to buttresses, tiers of feathery sprays
  var top=RR(R,10,16),bw=RR(R,64,72);var tiers=7;for(var i=0;i<tiers;i++){var t=(i+1)/tiers,y=top+(wy-20-top)*t,w=bw*t*0.95+6;var row=[];for(var k=0;k<5;k++){var x=tx-w+k*w/2;row.push(plume([[tx+(x-tx)*0.2,y-12],[x,y-4],[x+(x<tx?-8:8),y+2]],5,2));}row.forEach(function(p){LS(s,sol,p);});
    var tierP=[[tx-w,y+2],[tx,y-22-6*t],[tx+w,y+2]];var th=[];H(th,tierP,2.4,f*30);clipIn(s,th,tierP,sol.slice());sol.push(tierP);}
  var tr=[[tx-14,wy],[tx-6,wy-28],[tx-3,wy-60],[tx+3,wy-60],[tx+6,wy-28],[tx+14,wy]];var fl=[];for(var k=-2;k<=2;k++)fl.push([[tx+k*2.4,wy-56],[tx+k*5,wy]]);clipIn(s,fl,tr,sol.slice());LY(s,sol,tr,0);
  // the reflection: broken wavy lines in the shape of the tree
  var rf=[];for(var y=wy+6;y<196;y+=4){var t=(y-wy)/(196-wy),w=bw*(1-t*0.7);rf.push([[tx-w,y],[tx+w,y]]);}var lk=[];lk.push(waterS(R,4,296,wy+4,196,4,1));
  // lakeside: bench, far shore with low trees
  var bx=tx+f*RR(R,90,110);LY(s,sol,RP(bx-26,wy-14,bx+26,wy-10),1,0);LY(s,sol,RP(bx-26,wy-28,bx+26,wy-20),1,0);LS(s,sol,[[bx-22,wy-10],[bx-22,wy]]);LS(s,sol,[[bx+22,wy-10],[bx+22,wy]]);
  var bg=[];bg.push([[4,wy],[296,wy]]);for(var x=10;x<296;x+=RR(R,22,30)){if(Math.abs(x-tx)<bw)continue;bg.push(scallop(x,wy-22,RR(R,12,16),RR(R,8,12),6,0.1).filter(function(p){return p[1]<=wy-14;}));}bg.push([[4,wy-14],[296,wy-14]]);H(bg,RP(4,wy-14,296,wy),2.2,0);
  behind(s,bg.concat(lk),sol);sky2(s,R,wy-15,sol);return s;});

S('Plane tree in a square',['Shade for the Boules','Bark Like a Map','Pollarded Fists','Market Morning','Under the Big Tree'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,166,172),tx=150+f*RR(R,-16,0);
  // bench circling the trunk and a café table
  LY(s,sol,arc(tx,gy-8,40,8,0,PI).concat([[tx-40,gy-14]]).concat(arc(tx,gy-14,40,8,PI,0)),1.4,0);
  var ct=tx+f*RR(R,88,100);LY(s,sol,EP(ct,gy-34,20,5),0);LS(s,sol,[[ct,gy-34],[ct,gy],[ct-10,gy]]);LS(s,sol,[[ct,gy],[ct+10,gy]]);
  [ct-30,ct+30].forEach(function(x){LY(s,sol,RP(x-8,gy-26,x+8,gy-22),0);LS(s,sol,[[x-8,gy-22],[x-8,gy]]);LS(s,sol,[[x+8,gy-22],[x+8,gy]]);LS(s,sol,[[x+(x<ct?-8:8),gy-26],[x+(x<ct?-8:8),gy-46]]);});
  // trunk with camouflage patches, splitting into limbs with knobbly pollard heads
  var T=[[tx-16,gy],[tx-12,gy-70],[tx-30,gy-110],[tx-22,gy-114],[tx-2,gy-84],[tx+18,gy-118],[tx+26,gy-112],[tx+12,gy-70],[tx+16,gy]];
  var pt=[];for(var i=0;i<5;i++){var px=tx+RR(R,-10,10),py=gy-RR(R,10,90);pt.push(blob([[px-5,py],[px,py-6],[px+6,py-1],[px+1,py+5]],3));}var pp=pt.map(function(P){return P.concat([P[0]]);});clipIn(s,pp,T,sol.slice());LY(s,sol,T,0);
  // spreading crown of maple-like leaves (scallop lobes, hatched underside)
  [[tx,gy-136,96,40],[tx-f*70,gy-112,46,28],[tx+f*74,gy-108,44,26]].forEach(function(l){crown44(s,sol,R,l[0],l[1],l[2],l[3],2.8,f*40);});
  // the square: cobbles and house fronts with shutters
  var bg=[];gnd(bg,R,gy);behind(s,bg,sol);facade(s,R,gy-1,sol);sky(s,R,gy-2,sol);return s;});

S('Buddha\'s hand citron',['Fingers of Fruit','Fragrant Yellow Hand','New Year Offering','Citron on a Dish','Zest Without Juice'],function(R){
  var s=[],sol=[],f=f45(R),ty=RR(R,154,160),cx=150+f*RR(R,-16,0),cy=ty-42;
  // the fruit: a base with many curling finger segments fanning upward and outward, dimpled skin
  var n=RI(R,9,11);for(var k=0;k<n;k++){var a=-PI*0.95+k*PI*0.9/(n-1)+RR(R,-0.05,0.05),L=RR(R,52,70),cl=(k<n/2?-1:1)*RR(R,0.3,0.6);
    var p0=[cx+Math.cos(a)*10,cy+10],p1=[p0[0]+Math.cos(a)*L*0.6,p0[1]+Math.sin(a)*L*0.6],p2=[p1[0]+Math.cos(a+cl)*L*0.45,p1[1]+Math.sin(a+cl)*L*0.45];
    var T=tube(curve([p0,p1,p2],6),function(u){return 8*(1-u*0.75);}).P;var dm=[];for(var i=0;i<5;i++){var q=lerp(p0,p1,RR(R,0.2,1));dm.push([[q[0],q[1]],[q[0]+1,q[1]+1]]);}var sh=[];H(sh,T,2,a*57+90);clipIn(s,dm.concat(k%2?sh:[]),T,sol.slice());LY(s,sol,T,0);}
  var base=EP(cx,cy+16,30,16);var bh=[];H(bh,base,2,f*50);clipIn(s,bh,base,sol.slice());LY(s,sol,base,0);
  LS(s,sol,[[cx,cy+30],[cx+f*4,cy+40]]);LY(s,sol,lens([cx+f*2,cy+34],[cx+f*30,cy+30],6),1.4,0);
  // dish, a second smaller fruit and a cut lemon for comparison, leaves
  dish45(s,sol,cx,ty-4,100,14,6,1.6);
  var lx=150-f*RR(R,110,120);LY(s,sol,EP(lx,ty-14,20,14),0);var sg=[];for(var k=0;k<8;k++){var a=k*PI/4;sg.push([[lx,ty-14],[lx+Math.cos(a)*16,ty-14+Math.sin(a)*11]]);}behind(s,sg,sol.slice());s.push(EP(lx,ty-14,16,11).concat([[lx+16,ty-14]]));
  onTable(s,R,ty,sol);return s;});

S('Charabanc on a coast road',['Day Trip to the Sea','Rows of Bench Seats','Hood Folded Back','Solid Tyres, Brass Lamps','Outing, 1920'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,160,166),cx=150+f*RR(R,-10,4);
  // wheels with solid tyres and spokes
  var wr=RR(R,17,19);[cx-f*62,cx+f*60].forEach(function(x){tyre(s,sol,x,gy-wr,wr,1.4);var sp=[];for(var k=0;k<10;k++){var a=k*TAU/10;sp.push([[x+Math.cos(a)*wr*0.2,gy-wr+Math.sin(a)*wr*0.2],[x+Math.cos(a)*wr*0.6,gy-wr+Math.sin(a)*wr*0.6]]);}A(s,sp);});
  // bonnet with radiator, brass lamps, mudguards
  var fr=cx+f*96;var bon=f>0?[[cx+60,gy-wr*2-6],[fr,gy-wr*2-2],[fr,gy-wr*2-28],[cx+60,gy-wr*2-32]]:[[cx-60,gy-wr*2-6],[fr,gy-wr*2-2],[fr,gy-wr*2-28],[cx-60,gy-wr*2-32]];
  LY(s,sol,EP(fr+f*4,gy-wr*2-22,5,6),0);LY(s,sol,RP(Math.min(fr,fr+f*6),gy-wr*2-30,Math.max(fr,fr+f*6),gy-wr*2),1.2,0);clipIn(s,[planks(Math.min(cx+f*62,fr),gy-wr*2-30,Math.max(cx+f*62,fr),gy-wr*2-4,3,true)],bon,sol.slice());LY(s,sol,bon,0);
  [cx-f*62,cx+f*60].forEach(function(x){LY(s,sol,arc(x,gy-wr,wr+5,wr+5,PI,TAU).concat(arc(x,gy-wr,wr+2,wr+2,TAU,PI)),1.2,0);});
  // long body with four rows of bench seats and passengers' hats (domes) over the seat backs
  var bx0=cx-f*90,bx1=cx+f*60,bt=gy-wr*2-34,bb=gy-wr*2+2;
  for(var k=0;k<4;k++){var x=bx0+f*(10+k*36);for(var j=0;j<2;j++){var hx=x+f*(8+j*14);LY(s,sol,arc(hx,bt-16,6,6,PI,TAU).concat([[hx+6,bt-14],[hx-6,bt-14]]),1,0);LY(s,sol,EP(hx,bt-14,9,2),0);LS(s,sol,[[hx,bt-10],[hx,bt]]);}}
  var bodyP=f>0?RP(bx0,bt,bx1,bb):RP(bx1,bt,bx0,bb);var dr=[];for(var k=1;k<4;k++){var x=bx0+f*k*36;dr.push([[x,bt],[x,bb]]);}H(dr,RP(Math.min(bx0,bx1),bt+16,Math.max(bx0,bx1),bb),1.8,0);clipIn(s,dr,bodyP,sol.slice());LY(s,sol,bodyP,0);
  // folded hood at the back, running board, coast road, sea wall, sea
  var hb=bx0;LY(s,sol,[[hb,bt],[hb-f*16,bt-10],[hb-f*20,bt+4],[hb-f*4,bt+10]],1.4,f*40);LY(s,sol,RP(Math.min(bx0,bx1),bb,Math.max(bx0,bx1),bb+4),1,0);
  var bg=[];road(bg,R,gy);var sw=gy-24;bg.push([[4,sw],[296,sw]]);bg.push(merlons(4,296,sw,4,10));bg.push(waterS(R,4,296,sw-34,sw-4,5,1));bg.push([[4,sw-36],[296,sw-36]]);behind(s,bg,sol);sky2(s,R,sw-37,sol);return s;});

S('Moped outside a café',['Parked for an Espresso','Pedals and a Little Engine','Morning at the Corner','Basket on the Front','Two-Stroke Rest'],function(R){
  var s=[],sol=[],f=f45(R),gy=RR(R,164,170),cx=150+f*RR(R,-30,-14),wr=RR(R,22,24);
  // two thin wheels with many spokes
  var w0=[cx-f*54,gy-wr],w1=[cx+f*54,gy-wr];[w0,w1].forEach(function(c){LY(s,sol,EP(c[0],c[1],3,3),0);var sp=[];for(var k=0;k<14;k++){var a=k*TAU/14;sp.push([[c[0]+Math.cos(a)*3,c[1]+Math.sin(a)*3],[c[0]+Math.cos(a)*wr*0.84,c[1]+Math.sin(a)*wr*0.84]]);}behind(s,sp,sol.slice());LS(s,sol,spiral(c[0],c[1],wr*0.84,wr,2,0));LY(s,sol,EP(c[0],c[1],wr,wr),0);});
  // pedals and chain, small engine block, tank, saddle, handlebars with basket
  var bb=[cx,gy-wr+2];LY(s,sol,EP(bb[0],bb[1],5,5),0);LS(s,sol,[[bb[0]-6,bb[1]-10],[bb[0]+6,bb[1]+10]]);LY(s,sol,RP(bb[0]+5,bb[1]+8,bb[0]+14,bb[1]+11),0);
  var eng=RP(cx-f*20-12,gy-wr-20,cx-f*20+12,gy-wr+2);var fins=[];for(var y=gy-wr-18;y<gy-wr;y+=3)fins.push([[cx-f*20-12,y],[cx-f*20+12,y]]);clipIn(s,fins,eng,sol.slice());LY(s,sol,eng,0);
  LS(s,sol,[[w0[0],w0[1]],[cx-f*20,gy-wr-12]]);LS(s,sol,[[w0[0],w0[1]],[bb[0],bb[1]]]);
  var tank=blob([[cx-f*36,gy-wr-36],[cx+f*20,gy-wr-40],[cx+f*30,gy-wr-30],[cx-f*30,gy-wr-26]],4);LY(s,sol,tank,1.6,f*30);
  var sd=[cx-f*44,gy-wr-50];LY(s,sol,[[sd[0]-f*16,sd[1]],[sd[0]+f*12,sd[1]-2],[sd[0]+f*14,sd[1]+5],[sd[0]-f*14,sd[1]+6]],1.2,0);LS(s,sol,[[sd[0],sd[1]+6],[bb[0],bb[1]]]);
  var hd=[cx+f*36,gy-wr-62];LS(s,sol,[[w1[0],w1[1]],[hd[0],hd[1]]]);LS(s,sol,[[hd[0]-f*10,hd[1]-6],[hd[0],hd[1]],[hd[0]+f*6,hd[1]+2]]);LY(s,sol,EP(hd[0]+f*8,hd[1]+6,6,5),0);
  var bk=[[hd[0]+f*10,hd[1]+14],[hd[0]+f*36,hd[1]+14],[hd[0]+f*32,hd[1]+34],[hd[0]+f*14,hd[1]+34]];wicker39(s,sol,bk,Math.min(hd[0]+f*10,hd[0]+f*36),Math.max(hd[0]+f*10,hd[0]+f*36),hd[1]+14,hd[1]+34,4,5);LY(s,sol,bk,0);LY(s,sol,EP(hd[0]+f*24,hd[1]+8,8,6),1.2,0);
  LY(s,sol,arc(w1[0],w1[1],wr+4,wr+4,PI*1.1,PI*1.6),0);LY(s,sol,arc(w0[0],w0[1],wr+4,wr+4,PI*1.4,PI*1.9),0);
  // café: awning with scallops, window with lettering lines, door, chairs on the pavement
  var aw=RR(R,46,52);var awP=[[4,aw],[296,aw],[290,aw+22],[10,aw+22]];var st=[];for(var x=8;x<292;x+=12)st.push(RP(x,aw,x+6,aw+22));st.forEach(function(P){clipIn(s,[hatch(P,1.4,90)],awP,sol.slice());});LY(s,sol,awP,0);LS(s,sol,scallop?(function(){var p=[[10,aw+22]];for(var x=10;x<290;x+=10)A(p,arc(x+5,aw+22,5,4,PI,0));return p;})():[]);
  var wx0=f>0?150:20,wx1=wx0+130;var wn=RP(wx0,aw+36,wx1,gy-30);var tx=[[[wx0+16,aw+46],[wx1-16,aw+46]],[[wx0+30,aw+52],[wx1-30,aw+52]]];behind(s,tx,sol.slice());var pn=[];H(pn,wn,6,60);behind(s,pn,sol.slice());s.push(poly(wn));sol.push(wn);
  var dx=f>0?60:240;LY(s,sol,RP(dx-16,aw+30,dx+16,gy),1.6,90);
  var bg=[];road(bg,R,gy);bg.push(brickS(4,aw+22,296,gy,24,9));behind(s,bg,sol);sky(s,R,aw-1,sol);return s;});


// ---- batch 45 master: a natural scene with no buildings (type 4) ----
MASTER={name:'Mossy cascade in a ravine',titles:['Steps of White Water','Ferns on Wet Rock','The Ravine After Rain','Seven Little Falls','Moss Holds the Stones','Deep in the Gully'],build:function(R){
  var s=[],sol=[],f=f45(R);
  // stream steps from the top (far, small) to the bottom (near, wide), wandering side to side
  var N=6,st=[];for(var i=0;i<N;i++){var t=i/(N-1);var cx=150+f*(70-140*t)+RR(R,-12,12)+(i%2?f*-18:f*14),cy=22+t*150,w=18+t*62,h=5+t*13;st.push([cx,cy,w,h]);}
  // near boulders in the stream and on the banks, with moss caps (drawn first: they are in front)
  function boulder(x,y,rx,ry,g,a){var P=blob([[x-rx,y+ry*0.5],[x-rx*0.8,y-ry*0.5],[x-rx*0.2,y-ry],[x+rx*0.6,y-ry*0.8],[x+rx,y],[x+rx*0.7,y+ry*0.7],[x,y+ry]],5);
    var mc=scallop(x-rx*0.05,y-ry*0.62,rx*0.75,ry*0.42,RI(R,7,10),0.22);mc.pop();mc=mc.filter(function(p){return p[1]<=y-ry*0.35;});LY(s,sol,mc.concat([mc[0]]),0);var sp=[];for(var k=1;k<=3;k++)sp.push(arc(x-f*rx*0.1*k,y-ry*0.1*k,rx*(1-0.18*k),ry*(1-0.18*k),f>0?-0.2:PI*0.5,f>0?PI*0.5:PI+0.2));clipIn(s,sp,P,sol.slice());LY(s,sol,P,0);return P;}
  var last=st[N-1];boulder(last[0]-f*(last[2]+26),last[1]+12,34,20,2.4,f*40);boulder(last[0]+f*(last[2]+30),last[1]+6,30,18,2.6,f*-30);
  for(var i=N-2;i>=1;i--){var q=st[i];boulder(q[0]+f*(q[2]+RR(R,8,14))*(i%2?1:-1),q[1]+q[3]*0.3,10+i*4,7+i*2.4,2.8+i*0.1,RR(R,20,60));}
  // pools and falls, near to far
  for(var i=N-1;i>=0;i--){var q=st[i],cx=q[0],cy=q[1],w=q[2],h=q[3];
    var pool=EP(cx,cy,w,h);var rip=[];for(var k=1;k<=3;k++)rip.push(arc(cx+RR(R,-3,3),cy+RR(R,-1,1),w*k*0.26,h*k*0.26,0.2,PI-0.2));
    if(i<N-1){var n=st[i+1];var lipY=cy+h*0.6,fw=Math.min(w,n[2])*0.6,fx=(cx+n[0])/2;var fall=[[cx-fw*0.7,lipY],[cx+fw*0.7,lipY],[fx+fw*0.8,n[1]-n[3]*0.7],[fx-fw*0.8,n[1]-n[3]*0.7]];
      var zw=[],d=1,m=Math.max(5,Math.round(fw/1.8));for(var k=0;k<=m;k++){var u=k/m;var top=lerp([cx-fw*0.7,lipY],[cx+fw*0.7,lipY],u),bot=lerp([fx-fw*0.8,n[1]-n[3]*0.7],[fx+fw*0.8,n[1]-n[3]*0.7],u);if(d>0)zw.push(top,bot);else zw.push(bot,top);d=-d;}
      var foam=scallop(fx,n[1]-n[3]*0.6,fw*0.95,n[3]*0.35,RI(R,8,11),0.25);foam.pop();LY(s,sol,foam,0);clipIn(s,[zw],fall,sol.slice());LY(s,sol,fall,0);}
    clipIn(s,rip.concat(i>=N-3?[waterS(R,cx-w,cx+w,cy-h,cy+h,Math.max(4.6,h*0.62),0.6)]:[]),pool,sol.slice());LY(s,sol,pool,0);}
  // the source: a thin fall from the top edge into the first pool
  var q0=st[0];var src=[[q0[0]-6,4],[q0[0]+6,4],[q0[0]+8,q0[1]-q0[3]],[q0[0]-8,q0[1]-q0[3]]];clipIn(s,[zz(q0[0]-6,q0[0]+6,4,q0[1]-q0[3],2)],src,sol.slice());LY(s,sol,src,0);
  // a fallen trunk bridging the ravine at mid height, ferns on the banks
  var ly=st[2][1]+RR(R,4,10);var lg=tube(curve([[4,ly+RR(R,-10,0)],[150,ly-6],[296,ly+RR(R,-14,-2)]],8),function(u){return 7-u*1.5;}).P;var lgh=[];H(lgh,lg,2.4,4);clipIn(s,lgh,lg,sol.slice());LY(s,sol,lg,0);
  for(var j=0;j<5;j++){var x=RR(R,20,280),y=interpY(curve([[4,ly],[150,ly-6],[296,ly-8]],8),x);var m=scallop(x,y-6,RR(R,10,16),4,6,0.25);m.pop();LY(s,sol,m.filter(function(p){return p[1]<=y-4;}).concat([[x-8,y-4]]),0);}
  var ferns=[[f>0?24:276,180,1],[f>0?36:264,118,1],[f>0?272:28,160,-1],[f>0?262:38,90,-1],[f>0?30:270,58,1]];
  ferns.forEach(function(q){var b=[q[0],q[1]];for(var k=0;k<3;k++){var a=-PI/2+q[2]*(0.3+k*0.35);var tip=[b[0]+Math.cos(a)*RR(R,34,46),b[1]+Math.sin(a)*RR(R,30,40)];LS(s,sol,fern(b,lerp(b,tip,0.5).map(function(v,i){return i?v-8:v;}),tip,40));}});
  // overhanging branch at the top with leaves
  var br=curve([[f>0?4:296,RR(R,18,24)],[f>0?70:230,30],[f>0?130:170,26],[f>0?170:130,36]],8);var B=tube(br,function(u){return 5-u*3.4;}).P;
  for(var i=0;i<9;i++){var p=br[Math.floor(RR(R,0.1,0.95)*(br.length-1))];lf(s,sol,p,[p[0]+RR(R,-14,14),p[1]+RR(R,12,22)],RR(R,4,5.5),0,0);}var bbh=[];H(bbh,B,2,f*10);clipIn(s,bbh,B,sol.slice());LY(s,sol,B,0);
  // ravine walls: rock slabs on both sides, stepped with strata, shaded at different angles; wet rock around the falls
  var wl=[[4,4],[f>0?118:182,4]];var wr=[[296,4],[f>0?268:32,4]];
  var L=[[4,4]],Rt=[[296,4]];for(var i=0;i<N;i++){var q=st[i];L.push([q[0]-q[2]-RR(R,14,24)-i*4,q[1]-q[3]*0.4]);L.push([q[0]-q[2]-RR(R,6,12)-i*4,q[1]+q[3]*0.8]);Rt.push([q[0]+q[2]+RR(R,14,24)+i*4,q[1]-q[3]*0.4]);Rt.push([q[0]+q[2]+RR(R,6,12)+i*4,q[1]+q[3]*0.8]);}
  L=L.map(function(p){return [Math.max(4,p[0]),p[1]];});Rt=Rt.map(function(p){return [Math.min(296,p[0]),p[1]];});L.push([4,196]);Rt.push([296,196]);
  var Lp=L.concat([[4,196]]),Rp=Rt.concat([[296,196]]);
  [[Lp,RR(R,6.8,7.4),f*55],[Rp,RR(R,6.4,7),f*-35]].forEach(function(q){var P=q[0];var sr=[];for(var y=10;y<196;y+=RR(R,10,13)){var ln=[],yy=y;for(var x=4;x<=296;x+=RR(R,14,24)){ln.push([x,yy]);if(R()<0.3){yy+=RR(R,-4,4);ln.push([x,yy]);}}sr.push(ln);}for(var k=0;k<6;k++){var cx2=RR(R,10,290),cy2=RR(R,10,186);sr.push([[cx2,cy2],[cx2+RR(R,-4,4),cy2+RR(R,8,16)]]);}clipIn(s,sr,P,sol.slice());LS(s,sol,P);sol.push(P);});
  // what is left between the walls behind the falls: the dark far gully, close rows
  behind(s,[rows(4,296,5,196,RR(R,6,6.6))],sol);return s;}};

return {number:45,startedOn:"2026-12-25",notes:(typeof NOTES45!=="undefined"?NOTES45:""),master:MASTER||undefined,subjects:SUBJ};
})();
