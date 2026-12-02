// Endless Etch — batch 23. 48 subjects for 2026-12-03 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

// ---- batch 23 ----

// ---- batch 23 chunk A: animals, instruments, a boat ----
function legs8(s,sol,R,cx,cy,sc,gy){var out=[];for(var i=0;i<4;i++){[-1,1].forEach(function(sd){var a0=cy+(i-1.5)*5*sc,kx=cx+sd*(22+i*3)*sc,ky=a0-RR(R,10,16)*sc,fx=cx+sd*(34+i*6+RR(R,-3,3))*sc;
  out.push([[cx+sd*6*sc,a0],[kx,ky],[fx,Math.min(gy,a0+RR(R,12,20)*sc)]]);});}return out;}
function shoreBird(s,sol,x,b,sz,dir,g){var Q=Qf(x,b,sz,dir);
  LY(s,sol,EP(x+dir*17*sz,b-27*sz,1.5*sz,1.5*sz),0.5,0);
  var bill=Q([[21,-27],[42,-22],[42,-21],[21,-24]]);LY(s,sol,bill,0);
  var head=blob(Q([[9,-22],[10,-29],[16,-32],[22,-28],[22,-23],[15,-19]]),5);LY(s,sol,head,g||1.1,30);
  var body=blob(Q([[-30,-10],[-12,-19],[4,-21],[14,-18],[16,-10],[8,-4],[-8,-3],[-22,-6]]),5);
  LY(s,sol,body,0);clipIn(s,hatch(Q([[-34,-24],[24,-24],[24,-12],[4,-13],[-14,-11],[-34,-8]]),g||1.3,20),body);
  s.push(Q([[-1,-3],[-3,14],[-8,14],[1,14]]));s.push(Q([[5,-4],[7,6],[4,14],[9,14]]));return body;}

S('Binturong on a branch',['Bearcat at Rest','Tail Holds On','Canopy Nap','Whiskers in the Fig','Shaggy in the Shade'],function(R){
  var s=[],sol=[],bg=[],by=RR(R,112,120),tilt=RR(R,-0.08,0.08),cx=RR(R,140,156);
  function bY(x){return by+(x-150)*tilt;}
  var hx=cx+60,hy=bY(cx+60)-20;
  for(var w=0;w<5;w++){var a=-0.5+w*0.25;s.push([[hx+17,hy+5],[hx+17+20*Math.cos(a),hy+5+16*Math.sin(a)]]);}
  LY(s,sol,EP(hx+6,hy-3,2.2,2),0.7,0);LY(s,sol,EP(hx+20,hy+4,2.6,2),0.7,0);
  var head=blob([[hx-12,hy+4],[hx-12,hy-8],[hx-3,hy-13],[hx+9,hy-10],[hx+18,hy-1],[hx+22,hy+5],[hx+13,hy+10],[hx-2,hy+11]],6);
  LY(s,sol,head,1.6,20);
  [[hx-9,hy-9],[hx+4,hy-12]].forEach(function(e){var E=[[e[0]-4,e[1]+2],[e[0]-2,e[1]-9],[e[0]+1,e[1]-12],[e[0]+3,e[1]-9],[e[0]+5,e[1]+1]];LY(s,sol,E,1.2,80);s.push([[e[0]+1,e[1]-12],[e[0]-1,e[1]-16],[e[0]+1,e[1]-12],[e[0]+3,e[1]-16]]);});
  [[cx+34,4],[cx-32,-3]].forEach(function(l){limb(s,sol,[[l[0],bY(l[0])-8],[l[0]+l[1],bY(l[0])+8],[l[0]+l[1]*1.5,bY(l[0])+20]],5,3.6,1.5,80);var f=[l[0]+l[1]*1.5,bY(l[0])+21];s.push([[f[0]-4,f[1]],[f[0]-2,f[1]+3],[f[0],f[1]],[f[0]+2,f[1]+3],[f[0]+4,f[1]]]);});
  var body=blob([[cx-52,bY(cx-52)-4],[cx-50,bY(cx-50)-22],[cx-25,bY(cx-25)-36],[cx+10,bY(cx+10)-38],[cx+40,bY(cx+40)-30],[cx+52,bY(cx+52)-14],[cx+40,bY(cx+40)-2],[cx,bY(cx)-1],[cx-35,bY(cx-35)-1]],6);
  LY(s,sol,body,RR(R,1.7,2),RR(R,60,75));s.push(furT(body,3,2.6));
  var tx=cx-50;limb(s,sol,[[tx,bY(tx)-12],[tx-18,bY(tx)-4],[tx-24,bY(tx)+12],[tx-16,bY(tx)+30],[tx-2,bY(tx)+32],[tx+2,bY(tx)+20]],7,2.5,1.6,0);
  var br=[];for(var x=4;x<=296;x+=8)br.push([x,bY(x)+2*Math.sin(x/37)]);var B=tube(br,function(u){return 6-1.5*u;});LY(s,sol,B.P,0);
  var bk=[];for(var y=-5;y<=5;y+=2.4)bk.push(br.map(function(p){return [p[0],p[1]+y+0.8*Math.sin(p[0]/7+y)];}));clipIn(s,[serp(bk)],B.P);
  var tw=curve([[cx-90,bY(cx-90)],[cx-100,bY(cx-90)-30],[cx-96,bY(cx-90)-62],[cx-110,bY(cx-90)-90]],8);LS(s,sol,tw);
  for(var i=4;i<tw.length-2;i+=6){var p=tw[i],sd=i%12?1:-1;leafL(s,sol,p,[p[0]+sd*RR(R,14,20),p[1]-RR(R,6,12)],RR(R,4,6),1.4);}
  for(var k=0;k<RI(R,3,4);k++){var lx=RR(R,20,280);if(Math.abs(lx-cx)<70)continue;var lv=curve([[lx,4],[lx+RR(R,-6,6),60],[lx+RR(R,-8,8),130],[lx+RR(R,-6,6),194]],8);bg.push(lv);}
  behind(s,bg,sol);return sky2(s,R,194,sol);});

S('Echidna',['Spines and a Snout','Ant Hunter','Under the Gum Trees','Quiet Little Digger','Leaf Litter Wanderer'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),cx=RR(R,130,150),d=1;
  var sn=tube(curve([[cx+38,gy-14],[cx+56,gy-9],[cx+74,gy-3]],6),function(u){return 4.2-2.8*u;});LY(s,sol,sn.P,1,0);
  LY(s,sol,EP(cx+36,gy-20,1.8,1.8),0.6,0);
  var head=blob([[cx+24,gy-6],[cx+26,gy-24],[cx+38,gy-24],[cx+44,gy-14],[cx+40,gy-6]],5);LY(s,sol,head,0);
  [cx+30,cx-34].forEach(function(fx){var F=[[fx-5,gy-8],[fx+5,gy-8],[fx+6,gy],[fx-6,gy]];LY(s,sol,F,1.3,90);s.push([[fx-6,gy],[fx-9,gy+1.5],[fx-5,gy],[fx-6,gy+2],[fx-2,gy]]);});
  var rx=46,ry=40,cy=gy-2;
  [1,0.82,0.62,0.42].forEach(function(k,i){s.push(quills(cx,cy,rx*k,ry*k,PI*1.04,PI*1.86,RR(R,4.5,6),RI(R,30,34)-i*5,R));});
  var body=[[cx-rx-2,gy]].concat(arc(cx,cy,rx,ry,PI,TAU)).concat([[cx+rx,gy]]);LY(s,sol,body,RR(R,3.6,4.2),RR(R,-30,30));
  var lx=cx+sgn(R)*RR(R,85,100),L=[[lx-26,gy],[lx-14,gy-46],[lx-6,gy-62],[lx+4,gy-58],[lx+14,gy-30],[lx+24,gy]];LY(s,sol,blob(L,4).filter(function(p){return p[1]<=gy;}),2.6,70);
  bush(s,sol,R,cx-sgn(R)*RR(R,90,110),gy,RR(R,26,34),RR(R,30,40),2.4);
  for(var i=0;i<RI(R,5,8);i++){var px=RR(R,10,290),py=RR(R,gy+3,193);if(Math.abs(px-cx)<60)continue;bg.push(lens([px,py],[px+RR(R,6,10),py+RR(R,-2,2)],1.6));}
  
  return plain2(s,R,bg,sol,gy,RR(R,10,18));});

S('Tawny frogmouth',['Pretending to Be a Branch','Two on a Bough','Grumpy at Noon','Bark-Coloured Owls','Wide Mouth, Shut Eyes'],function(R){
  var s=[],sol=[],bg=[],b=RR(R,150,158),x1=RR(R,118,132),x2=x1+RR(R,48,56),sz1=RR(R,1.05,1.15),sz2=sz1*RR(R,0.82,0.9),sh=RR(R,-8,8);
  function bird(x,b,sz){var Q=Qf(x,b,sz,1);
    [-7,7].forEach(function(ex){LY(s,sol,EP(x+ex*sz,b-54*sz,3.6*sz,2.6*sz),0);LY(s,sol,EP(x+ex*sz,b-54*sz,1.4*sz,1.4*sz),0.6,0);});
    var bk=Q([[-9,-47],[0,-41],[9,-47],[0,-45]]);LY(s,sol,bk,0.9,0);s.push(Q([[-3,-48],[-6,-52],[-3,-48],[0,-53],[3,-48],[6,-52]]));
    var B=blob(Q([[-13,0],[-18,-24],[-18,-46],[-12,-62],[0,-67],[12,-62],[18,-46],[18,-24],[13,0],[0,5]]),6);LY(s,sol,B,0);
    clipIn(s,[zz(x-19*sz,x+19*sz,b-67*sz,b+5*sz,RR(R,2.4,2.9)).map(function(p,i){return [p[0]+(i%4<2?0.6:-0.6),p[1]];})],B,[EP(x,b-50*sz,15*sz,9*sz)]);
    s.push(arc(x,b-48*sz,15*sz,9*sz,PI*0.1,PI*0.9));s.push(Q([[-6,0],[-7,5],[-3,5],[3,5],[7,5],[6,0]]));
    s.push(Q([[-10,-30],[-14,-4]]));s.push(Q([[10,-30],[14,-4]]));return B;}
  bird(x1,b,sz1);bird(x2,b+sh*0.2,sz2);
  var br=[];for(var x=4;x<=296;x+=8)br.push([x,b+5+(x-150)*sh/150+2*Math.sin(x/29)]);var T=tube(br,function(u){return 5.5-2*u;});LY(s,sol,T.P,0);
  clipIn(s,[serp([-3,-1,1,3].map(function(o){return br.map(function(p){return [p[0],p[1]+o+0.6*Math.sin(p[0]/5+o)];});}))],T.P);
  var tw=curve([[x2+70,b+4],[x2+86,b-30],[x2+90,b-70],[x2+104,b-100]],8);LS(s,sol,tw);for(var i=5;i<tw.length;i+=7){var p=tw[i];leafL(s,sol,p,[p[0]+(i%14<7?-1:1)*RR(R,12,18),p[1]+RR(R,4,10)],3.5,0);}
  var tr=RP(RR(R,20,40),4,RR(R,52,64),b+1);behind(s,[poly(tr)],sol);behind(s,[zz(tr[0][0]+3,tr[1][0]-3,6,b,RR(R,3.2,4))],sol);sol.push(tr);
  return sky2(s,R,194,sol);});

S('Sawfish',['A Saw Down the Shallows','Toothed Rostrum','Slow Over the Sand','Mangrove Mouth','The Long Nose'],function(R){
  var bed=RR(R,168,176),s=[],sol=[],y=RR(R,96,108),x0=RR(R,96,110),sc=RR(R,0.95,1.05);var Q=Qf(x0,y,sc,1);
  var ro=Q([[0,-3],[-82,-2.5],[-84,0],[-82,2.5],[0,3]]);LY(s,sol,ro,0);var tp=[];for(var i=0;i<16;i++){var xx=-6-i*4.8;tp.push(Q([[xx,-2.8],[xx-1.5,-6.5],[xx-3,-2.8]]));tp.push(Q([[xx,2.8],[xx-1.5,6.5],[xx-3,2.8]]));}A(s,tp);
  LY(s,sol,EP(x0+16*sc,y-5*sc,1.8,1.8),0.6,0);
  var df=Q([[66,-16],[78,-38],[90,-36],[86,-16]]),df2=Q([[118,-10],[126,-28],[134,-27],[132,-10]]);
  var pf=Q([[30,6],[56,26],[62,24],[52,8]]),pv=Q([[100,8],[110,20],[116,18],[112,8]]);LY(s,sol,pf,1.4,40);LY(s,sol,pv,1.4,40);
  var tl=Q([[150,-4],[170,-30],[178,-28],[166,0],[176,18],[170,20],[150,4]]);LY(s,sol,tl,1.6,60);
  var body=blob(Q([[-2,-3],[10,-10],[40,-16],[80,-16],[120,-10],[152,-4],[152,4],[120,8],[80,12],[40,12],[10,8]]),6);
  LY(s,sol,body,0);clipIn(s,hatch(Q([[0,-20],[160,-20],[160,0],[0,-2]]),RR(R,1.8,2.2),RR(R,-10,10)),body);rocks(s,sol,R,10,290,bed,12,6);
  LY(s,sol,df,1.5,70);LY(s,sol,df2,1.5,70);s.push(Q([[20,-6],[20,4]]));s.push(Q([[24,-6],[24,4]]));s.push(Q([[28,-6],[28,4]]));
  var bg=[];for(var k=0;k<RI(R,4,6);k++){var gx=RR(R,10,290),h=RR(R,14,30);bg.push(grass(gx-8,gx+8,bed,h,3,R));}behind(s,bg,sol);
  return underwater(s,R,sol,bed);});

S('Tarantula on a rock',['Eight Hairy Knees','Desert Night Walker','Slow and Careful','Warm Stone at Dusk','Furred and Patient'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),rt=gy-RR(R,40,48),cx=RR(R,135,160),sc=RR(R,1.65,1.8),cy=rt-12;
  LY(s,sol,EP(cx+8*sc,cy-3*sc,1.3,1.3),0.5,0);LY(s,sol,EP(cx+11*sc,cy-2*sc,1.3,1.3),0.5,0);
  var ce=EP(cx+6*sc,cy,10*sc,7*sc);LY(s,sol,ce,1.5,0);
  var ab=EP(cx-16*sc,cy-2*sc,15*sc,11*sc);LY(s,sol,ab,1.2,30);s.push(furT(ab,4,2.4));
  legs8(s,sol,R,cx,cy,sc,rt+4).forEach(function(L,i){var t=tube(curve(L,6),function(u){return 2.2-0.9*u;});LY(s,sol,t.P,1.5,60);});
  var rock=blob([[cx-110,gy],[cx-100,rt+6],[cx-60,rt],[cx,rt-4],[cx+60,rt+2],[cx+96,rt+10],[cx+108,gy]],5).filter(function(p){return p[1]<=gy;});LY(s,sol,rock,0);
  clipIn(s,hatch(rock,RR(R,2.8,3.4),RR(R,55,70)),rock,[RP(cx-60,rt-10,cx+40,rt+18)]);s.push(curve([[cx-70,rt+14],[cx-50,rt+24],[cx-40,gy-6]],5));
  for(var k=0;k<2;k++){var px=cx+sgn(R)*RR(R,115,140);if(px<20||px>280)continue;var P=[[px-3,gy],[px-3,gy-RR(R,30,46)],[px+3,gy-RR(R,30,46)],[px+3,gy]];LY(s,sol,P,0);s.push([[px,gy-20],[px-10,gy-28],[px-10,gy-36]]);}
  return plain2(s,R,bg,sol,gy,RR(R,14,22));});

S('Gila monster',['Beaded in the Sun','Slow Pink and Black','Desert Wanderer','Fat Tail, Hot Sand','Under the Creosote'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,150,158),x0=RR(R,58,72),am=RR(R,10,16),ph=R()*2;
  var sp=[];for(var i=0;i<=24;i++){var t=i/24,x=x0+t*190;sp.push([x,gy+14+am*Math.sin(t*PI*1.6+ph)]);}
  var wf=function(u){return u<0.08?4+u*60:u<0.55?9+5*Math.sin((u-0.08)/0.47*PI):Math.max(1.5,9*(1-(u-0.55)/0.45)+1.2);};
  var T=tube(curve(sp,4),function(u){return wf(1-u);});
  var hd=sp[24],eye=EP(hd[0]-6,hd[1]-2.5,1.4,1.4);LY(s,sol,eye,0.5,0);
  [[0.22,1],[0.22,-1],[0.48,1],[0.48,-1]].forEach(function(l){var c=curve(sp,4),p=c[Math.round((1-l[0])*(c.length-1))],f=[p[0]+RR(R,-6,6),p[1]+l[1]*16];
    limb(s,sol,[p,[p[0]+l[1]*4,p[1]+l[1]*9],f],3.5,2.4,1.2,0);s.push([[f[0]-4,f[1]+l[1]*1.5],[f[0]-1,f[1]+l[1]*3.5],[f[0],f[1]+l[1]*1.5],[f[0]+2,f[1]+l[1]*3.5],[f[0]+4,f[1]+l[1]*1.5]]);});
  LY(s,sol,T.P,0);var n=T.L.length,band=[];for(var j=6;j<n-4;j+=RI(R,5,7)){var a=T.L[j],b=T.R[n-1-j],a2=T.L[Math.min(n-1,j+3)],b2=T.R[n-1-Math.min(n-1,j+3)];clipIn(s,hatch([a,a2,b2,b],1.1,45),T.P);}
  spots(s,T.P,R,RI(R,8,12),2.2,0);s.push(T.L.slice(4).map(function(p,i){return p;}));
  for(var k=0;k<3;k++){var rx=RR(R,10,290),rw=RR(R,12,22);if(rx>x0-20&&rx<x0+200)continue;var P=blob([[rx-rw,gy+30],[rx-rw*0.6,gy+16],[rx+rw*0.4,gy+14],[rx+rw,gy+30]],4).filter(function(p){return p[1]<=gy+30;});LY(s,sol,P,2.2,60);}
  
  bush(s,sol,R,RR(R,30,60),gy+2,RR(R,22,30),RR(R,26,34),2.2);bush(s,sol,R,RR(R,240,270),gy+2,RR(R,20,28),RR(R,22,30),2.2);
  return plain2(s,R,bg,sol,gy,RR(R,16,26));});

S('Frilled lizard',['Umbrella of Scales','Bluff and Hiss','Open Collar','Standing Tall on the Log','Every Rib Spread'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),cx=RR(R,140,160),hy=RR(R,74,84),fr=RR(R,34,40);
  LY(s,sol,EP(cx+6,hy-6,1.8,1.8),0.6,0);
  var mt=[[cx+2,hy+2],[cx+22,hy-4],[cx+24,hy+8],[cx+6,hy+8]];LY(s,sol,mt,0.9,0);
  var head=blob([[cx-6,hy+6],[cx-4,hy-8],[cx+8,hy-12],[cx+24,hy-6],[cx+26,hy+12],[cx+10,hy+14]],5);LY(s,sol,head,0);
  [[cx-8,hy+40,cx+10,hy+58],[cx-14,hy+46,cx-30,hy+60]].forEach(function(a){limb(s,sol,[[a[0],a[1]-10],[(a[0]+a[2])/2,a[1]+4],[a[2],a[3]]],3,2,1,0);s.push([[a[2]-3,a[3]],[a[2],a[3]+3],[a[2]+3,a[3]]]);});
  var bd=blob([[cx-6,hy+12],[cx+8,hy+16],[cx+4,hy+50],[cx-6,hy+80],[cx-22,hy+82],[cx-24,hy+56],[cx-16,hy+24]],5);LY(s,sol,bd,0);clipIn(s,hatch(bd,2.2,30),bd);
  var ly=gy-28;[[cx-6,hy+76,cx+12,ly],[cx-20,hy+78,cx-36,ly]].forEach(function(a){limb(s,sol,[[a[0],a[1]],[(a[0]+a[2])/2+8,(a[1]+a[3])/2],[a[2],a[3]-1]],4,2.2,1.2,90);s.push([[a[2]-5,a[3]],[a[2],a[3]-2],[a[2]+5,a[3]]]);});
  var tl=curve([[cx-22,hy+80],[cx-50,ly-2],[cx-90,ly-1],[cx-130,ly-4]],8);var TT=tube(tl,function(u){return 4*(1-u)+0.6;});LY(s,sol,TT.P,0);
  var c=[cx+4,hy+2],fan0=arc(c[0],c[1],fr,fr*1.05,PI*0.55,PI*2.3),fP=[c].concat(scallopOutline(fan0)).concat([c]);LY(s,sol,fP,0);
  s.push(fan(c,fan0,4,0.85));clipIn(s,hatch(fP,RR(R,2.6,3.2),RR(R,20,70)),fP,[EP(c[0],c[1],fr*0.45,fr*0.45)]);
  var lg=[[30,ly],[270,ly],[270,ly+14],[30,ly+14]];var L=logH(s,sol,RR(R,26,34),ly+8,8,RR(R,230,240),4);
  return plain2(s,R,bg,sol,gy,RR(R,14,24));});

S('Tree frog on a twig',['Red Eyes After Rain','Sticky Toes','Green Against Green','Night Shift Over','Holding the Twig'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,156),cy=RR(R,104,112),sc=RR(R,1.3,1.45),Q=Qf(cx,cy,sc,1);
  [[22,-16],[6,-18]].forEach(function(e){LY(s,sol,EP(cx+e[0]*sc,cy+e[1]*sc,2.4*sc,2.4*sc),0.7,0);LY(s,sol,EP(cx+e[0]*sc,cy+e[1]*sc,5.5*sc,5.5*sc),0);});
  var pads=[[34,14],[30,16],[-30,16],[-36,14],[-4,18]];pads.forEach(function(p){LY(s,sol,EP(cx+p[0]*sc,cy+p[1]*sc,2.2*sc,2*sc),0);});
  limb(s,sol,Q([[20,2],[30,6],[32,13]]),3.5*sc,2.6*sc,0);limb(s,sol,Q([[-14,4],[-28,12],[-32,15]]),5*sc,2.6*sc,1.4,90);
  var th=blob(Q([[-30,-2],[-18,-10],[-6,-6],[-4,6],[-16,12],[-30,8]]),5);LY(s,sol,th,1.6,40);
  var body=blob(Q([[-30,-4],[-22,-16],[-2,-22],[18,-24],[30,-14],[34,-2],[22,6],[0,8],[-20,6]]),6);LY(s,sol,body,0);clipIn(s,hatch(body,1.9,-20),body,[EP(cx+10*sc,cy+2*sc,18*sc,7*sc)]);
  var tw=[];for(var x=4;x<=296;x+=8)tw.push([x,cy+17*sc+(x-cx)*0.05+1.5*Math.sin(x/23)]);var T=tube(tw,function(u){return 3;});LY(s,sol,T.P,0);
  var lv=[[60,0.9],[230,-0.6],[40,-0.3],[255,0.7]];lv.forEach(function(l,i){var bx=l[0]+RR(R,-10,10),by=interpY(tw,bx),L=RR(R,40,56),a=-PI/2+l[1];
    var tip=[bx+L*Math.cos(a),by+L*Math.sin(a)*(i<2?1:-0.7)];leafL(s,sol,[bx,by],tip,L*0.22,i%2?0:1.8);});
  
  behind(s,bg,sol);return sky2(s,R,194,sol);});

S('Oystercatcher on the shore',['Red Bill at Low Tide','Piping on the Shingle','Two Waders','Mussel Breakers','Wet Sand Mirror'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,92,104),b1=RR(R,166,172),x1=RR(R,104,124),sz=RR(R,1.6,1.8);
  shoreBird(s,sol,x1,b1,sz,1);var x2=x1+RR(R,70,86);shoreBird(s,sol,x2,b1-RR(R,14,20),sz*0.72,-1);
  for(var i=0;i<RI(R,5,8);i++){var px=RR(R,14,286),py=RR(R,b1-8,192);if(Math.abs(px-x1)<44||Math.abs(px-x2)<30)continue;var sh=EP(px,py,RR(R,3,5),RR(R,2,3));LY(s,sol,sh,0.9,70);}
  var rk=blob([[200,wy+30],[214,wy+14],[240,wy+10],[262,wy+18],[270,wy+30]],4).filter(function(p){return p[1]<=wy+30;});rk=rk.map(function(p){return [p[0]+RR(R,-140,0)*0,p[1]];});LY(s,sol,rk,2,60);
  bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+4,wy+26,RR(R,5,6),1)));sandFlat(bg,R,wy+30);
  return fin2(s,R,bg,sol,wy-1);});

S('Chinchilla',['Soft as Smoke','All Ears','Dust Bath Done','Grey Velvet','Raisin Held Tight'],function(R){
  var s=[],sol=[],bg=[],ty=RR(R,170,176),cx=RR(R,134,150),hy=ty-RR(R,66,72);
  [-7,7].forEach(function(e){LY(s,sol,EP(cx+e,hy,3,3.4),0.8,0);});LY(s,sol,[[cx-2,hy+8],[cx+2,hy+8],[cx,hy+10]],0.5,0);
  for(var w=0;w<3;w++){s.push([[cx-3,hy+9],[cx-26,hy+4+w*4]]);s.push([[cx+3,hy+9],[cx+26,hy+4+w*4]]);}
  var paws=EP(cx,hy+24,7,4);LY(s,sol,paws,0);LY(s,sol,EP(cx,hy+20,3,2.6),0.8,0);
  var head=blob([[cx-16,hy+10],[cx-18,hy-4],[cx-10,hy-12],[cx,hy-13],[cx+10,hy-12],[cx+18,hy-4],[cx+16,hy+10],[cx,hy+16]],5);LY(s,sol,head,0);
  [[-14,-1],[14,1]].forEach(function(e){var c=[cx+e[0],hy-22],E=EP(c[0],c[1],10,13);E=rot(E,c[0],c[1],e[1]*0.35);LY(s,sol,E,0);s.push(rot(EP(c[0],c[1]+2,5.5,8),c[0],c[1],e[1]*0.35).concat([rot([[c[0]+5.5,c[1]+2]],c[0],c[1],e[1]*0.35)[0]]));});
  [-12,12].forEach(function(fx){var F=EP(cx+fx,ty-3,7,3);LY(s,sol,F,0);});
  var body=blob([[cx-22,ty-2],[cx-28,ty-22],[cx-24,hy+18],[cx,hy+12],[cx+24,hy+18],[cx+28,ty-22],[cx+22,ty-2]],6);LY(s,sol,body,0);sideShade(s,body,0.35,2.2,70,false);
  var tx=cx+26,tail=blob([[tx-2,ty-4],[tx+14,ty-14],[tx+30,ty-36],[tx+30,ty-56],[tx+40,ty-50],[tx+42,ty-26],[tx+28,ty-4]],5);LY(s,sol,tail,0);s.push(furT(tail,2,3));clipIn(s,hatch(tail,1.8,80),tail);
  var bx=cx-RR(R,70,80),bowl=[[bx-22,ty-16],[bx+22,ty-16],[bx+16,ty],[bx-16,ty]];LY(s,sol,EP(bx,ty-16,22,4),0);LY(s,sol,bowl,0);clipIn(s,hatch(bowl,1.6,0),bowl);
  wallT(s,R,ty,sol);return s;});

S('Barnacles on a piling',['Crowded Below the Tideline','Old Pier, Many Tenants','Shells on the Timber','Low Water Mark','Barnacle City'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,118,126),cx=RR(R,140,160),w=RR(R,40,46);
  var P=RP(cx-w,4,cx+w,196);
  for(var i=0;i<RI(R,10,13);i++){var mx=RR(R,cx-w+8,cx+w-8),my=RR(R,wy-6,186),a=RR(R,-0.8,0.8),L=RR(R,14,20),m=lens([mx,my],[mx+L*Math.cos(a),my+L*Math.sin(a)],L*0.25);m.pop&&0;LY(s,sol,m,1,a*57+90);}
  for(var j=0;j<RI(R,26,32);j++){var bx=RR(R,cx-w+6,cx+w-6),by=RR(R,wy-24,184),r=RR(R,4,7);var B=[[bx-r,by+r*0.7],[bx-r*0.45,by-r*0.6],[bx+r*0.45,by-r*0.6],[bx+r,by+r*0.7]];
    if(sol.some(function(Q){return pip([bx,by],Q);}))continue;s.push(EP(bx,by-r*0.55,r*0.42,r*0.2).concat([[bx+r*0.42,by-r*0.55]]));LY(s,sol,B,0);s.push([[bx-r*0.6,by+r*0.4],[bx-r*0.2,by-r*0.5],[bx+r*0.2,by+r*0.6],[bx+r*0.6,by-r*0.3]]);}
  LY(s,sol,P,0);var gr=[];for(var x=cx-w+4;x<cx+w-2;x+=RR(R,4,6))gr.push(curve([[x,4],[x+RR(R,-1.5,1.5),60],[x+RR(R,-1.5,1.5),wy-28]],6));clipIn(s,[serp(gr)],P);
  clipIn(s,hatch(P,RR(R,2.4,2.8),30),RP(cx-w,wy-26,cx+w,196));
  var p2x=cx+sgn(R)*RR(R,90,110),P2=RP(p2x-12,30,p2x+12,196);LY(s,sol,P2,2.6,90);s.push([[p2x-30,60],[p2x+30,60]]);
  bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+5,194,RR(R,5,6),1.2)));return fin2(s,R,bg,sol,wy-1);});

S('Theremin',['Music Without Touch','Two Antennas','Air Waves','Hum of the Valves','A Space-Age Voice'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),cx=RR(R,135,160),top=fy-RR(R,78,84),w=RR(R,44,50);
  var ant=[[cx+w-6,top-2],[cx+w-6,top-86]];s.push(ant);LY(s,sol,EP(cx+w-6,top-87,1.6,1.6),0.5,0);
  var lp=[[cx-w-2,top+12],[cx-w-14,top+12]].concat(arc(cx-w-28,top+12,14,6,0,TAU)).concat([[cx-w-14,top+12]]);s.push(lp);
  [-28,-14,0,14].forEach(function(kx){LY(s,sol,EP(cx+kx,top+12,3,3),0.8,0);});s.push(rect(cx+22,top+6,cx+36,top+18));
  var cab=RP(cx-w,top,cx+w,top+26);LY(s,sol,cab,0);sideBox(s,sol,cx-w,top,cx+w,top+26,8,1.6);
  var gr=RP(cx-w+8,top+30,cx+w-8,top+56);
  [cx-w+6,cx+w-6].forEach(function(lx,i){var L=[[lx-2,top+26],[lx+2,top+26],[lx+(i?6:-6)+2,fy],[lx+(i?6:-6)-2,fy]];LY(s,sol,L,1.2,90);});
  var st=RP(cx-6,top+26,cx+6,fy-6);LY(s,sol,st,0);s.push(zz(cx-5,cx+5,top+28,fy-8,2.5));LY(s,sol,RP(cx-20,fy-6,cx+20,fy),1.4,0);
  var spk=RP(cx+70,fy-60,cx+108,fy);var sp=spk.map(function(p){return [p[0]+RR(R,-4,4)*0,p[1]];});LY(s,sol,EP(cx+89,fy-38,12,12),0);s.push(spiral(cx+89,fy-38,2,11,4,0));LY(s,sol,sp,0);clipIn(s,hatch(sp,2,90),sp,[EP(cx+89,fy-38,12,12)]);
  s.push(curve([[cx+70,fy-4],[cx+60,fy+4],[cx+20,fy+2],[cx,fy]],6));
  room2(s,R,fy,sol);return s;});

S('Double bass',['Lowest Voice in the Room','Waiting for the Downbeat','Four Strings, Deep Wood','Bow Across the Belly','Big Fiddle'],function(R){
  var s=[],sol=[],fy=RR(R,182,188),cx=RR(R,140,160),b=fy-8,h=RR(R,104,110),Q=function(P){return P.map(function(p){return [cx+p[0],b-p[1]];});};
  var bow=[[cx+RR(R,30,40),fy],[cx+RR(R,58,66),fy-128]];s.push(bow);s.push([[bow[0][0]+4,fy-6],[bow[1][0]+4,bow[1][1]+8]]);s.push([[bow[1][0],bow[1][1]],[bow[1][0]+4,bow[1][1]+8]]);
  var tp=Q([[-4,4],[4,4],[6,40],[-6,40]]);LY(s,sol,tp,1,0);var br=Q([[-14,46],[14,46],[10,54],[-10,54]]);LY(s,sol,br,0);
  [-4.5,-1.5,1.5,4.5].forEach(function(o){s.push(Q([[o*1.3,8],[o,h+10],[o*0.6,h+64]]));});
  [-1,1].forEach(function(sd){var f=Q([[sd*20,64],[sd*17,56],[sd*20,48],[sd*23,40],[sd*20,32]]);s.push(f);LY(s,sol,EP(cx+sd*20,b-65,1.3,1.3),0.4,0);LY(s,sol,EP(cx+sd*20,b-31,1.3,1.3),0.4,0);});
  var fb=Q([[-5,40],[5,40],[4,h+64],[-4,h+64]]);LY(s,sol,fb,0);
  var sc=[cx,b-h-76];LY(s,sol,EP(sc[0],sc[1],6,7),0);s.push(spiral(sc[0],sc[1],1,5.5,2.2,0));var pb=Q([[-6,h+64],[6,h+64],[6,h+70],[-6,h+70]]);LY(s,sol,pb,0);[h+60,h+66].forEach(function(y){s.push(Q([[6,y],[13,y+1]]));s.push(Q([[-6,y],[-13,y+1]]));});
  var nk=Q([[-6,h],[6,h],[5,h+64],[-5,h+64]]);LY(s,sol,nk,0);
  var bd=blob(Q([[0,-2],[34,4],[42,28],[30,56],[24,62],[30,78],[34,98],[20,h+4],[0,h+6],[-20,h+4],[-34,98],[-30,78],[-24,62],[-30,56],[-42,28],[-34,4]]),5);
  LY(s,sol,bd,0);sideShade(s,bd,0.3,1.8,75,false);s.push(Q([[0,-2],[0,-8]]));LY(s,sol,Q([[-6,-8],[6,-8],[6,-6],[-6,-6]]),0);
  var stx=cx-RR(R,60,70),stand=[[stx-16,fy-60],[stx+16,fy-60],[stx+16,fy-80],[stx-16,fy-80]];LY(s,sol,stand,0);s.push(rows(stx-13,stx+13,fy-77,fy-63,3.5));s.push([[stx,fy-60],[stx,fy-4]]);s.push([[stx-12,fy],[stx,fy-4],[stx+12,fy]]);
  room2(s,R,fy,sol);return s;});

S('Felucca under sail',['Lateen on the River','Afternoon Breeze','Palms on the Far Bank','White Wing','Crossing Slowly'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,138,146),cx=RR(R,130,160),hl=RR(R,52,60),mh=RR(R,92,104),d=sgn(R);
  var mb=[cx,wy-6],mt=[cx,wy-6-mh];
  var yd0=[cx-d*RR(R,50,58),wy-14],yd1=[cx+d*RR(R,42,50),wy-6-mh-RR(R,26,34)];
  var sail=[yd0,yd1,[cx+d*6,wy-12]];var sP=curve([yd0,lerp(yd0,yd1,0.5),yd1],10).concat(quad(yd1,[cx+d*24,wy-60],[cx+d*6,wy-12],10).slice(1));
  LY(s,sol,sP,0);var se=[];for(var t=0.1;t<0.97;t+=0.06){var a=lerp(yd0,yd1,t),b=lerp([cx+d*6,wy-12],yd1,t*0.85);se.push([a,b]);}clipIn(s,[serp(se)],sP);
  s.push([yd0,[yd0[0]-d*6,yd0[1]+4]]);s.push([yd1,[yd1[0]+d*4,yd1[1]-4]]);
  s.push([mb,mt]);s.push([mt,[cx-d*30,wy-10]]);
  var hull=[[cx-hl,wy-12],[cx+hl,wy-14],[cx+hl-14,wy+4],[cx-hl+10,wy+4]];LY(s,sol,hull,0);clipIn(s,hatch(hull,1.8,0),RP(cx-hl,wy-4,cx+hl,wy+6));s.push([[cx-hl+2,wy-8],[cx+hl-2,wy-10]]);
  var fb=wy-RR(R,30,36);for(var k=0;k<RI(R,4,6);k++){var px=RR(R,10,290);if(Math.abs(px-cx)<70)continue;var th=RR(R,30,46),tp=[px+RR(R,-6,6),fb-th];bg.push(curve([[px,fb],[px+(tp[0]-px)*0.5+2,fb-th*0.5],tp],6));
    for(var f=0;f<6;f++){var a=f/6*TAU;bg.push(quad(tp,[tp[0]+10*Math.cos(a),tp[1]-6+6*Math.sin(a)],[tp[0]+16*Math.cos(a),tp[1]+8*Math.abs(Math.sin(a))+2]));}}
  bg.push([[4,fb],[296,fb]]);H(bg,[[4,fb],[296,fb],[296,wy-2],[4,wy-2]],RR(R,3,3.6),RR(R,10,20));
  bg.push([[4,wy]].concat(waterS(R,4,296,wy+4,194,RR(R,5.4,6.4),1.1)));return fin2(s,R,bg,sol,fb-1);});

S('Shadow puppet screen',['Stories by Lamplight','A Deer Behind the Cloth','Rods and Silhouettes','The Lamp Flickers','Evening Show'],function(R){
  var s=[],sol=[],fy=RR(R,182,186),cx=RR(R,142,158),fw=RR(R,88,94),ft=RR(R,26,32),fb=RR(R,132,138),d=sgn(R);
  var sx0=cx-fw+8,sx1=cx+fw-8,sy0=ft+8,sy1=fb-4,gb=sy1;
  var dx=cx+d*RR(R,20,36),dy=gb-RR(R,24,30),Q=Qf(dx,dy,1.1,d);
  var deer=blob(Q([[-22,0],[-20,-12],[0,-14],[16,-14],[22,-22],[26,-34],[34,-34],[36,-28],[28,-24],[24,-10],[20,2],[-16,4]]),4);
  [[-18,2,-20,18],[-10,3,-8,19],[12,2,10,18],[18,2,22,17]].forEach(function(l){LY(s,sol,tube([Q([[l[0],l[1]]])[0],Q([[l[2],l[3]]])[0]],function(){return 1.6;}).P,0.8,0);});
  LY(s,sol,deer,1.1,30);s.push(Q([[28,-34],[24,-44],[18,-50],[24,-44],[30,-50],[26,-38],[34,-46]]));LY(s,sol,lens(Q([[26,-34]])[0],Q([[20,-40]])[0],2),0.8,0);
  s.push([Q([[-4,2]])[0],[Q([[-4,2]])[0][0],fy-14]]);s.push([Q([[22,-20]])[0],[Q([[22,-20]])[0][0]+d*10,fy-14]]);
  var tx=cx-d*RR(R,40,56),tc=scallop(tx,sy1-50,RR(R,20,24),RR(R,18,22),9,0.14);tc.pop();LY(s,sol,tc,1.1,0);LY(s,sol,RP(tx-3,sy1-34,tx+3,sy1),0.9,90);
  LY(s,sol,EP(cx+d*(fw-34),sy0+20,9,9),1,45);
  var hill=[[sx0,sy1]].concat(wave(sx0,sx1,sy1-6,2,60,R()*6)).concat([[sx1,sy1]]);LY(s,sol,hill,1.2,0);
  var scr=RP(sx0,sy0,sx1,sy1);LY(s,sol,scr,0);clipIn(s,[rows(sx0,sx1,sy0+3,sy1-2,RR(R,6.5,7.5))],scr);
  var fr=RP(cx-fw,ft,cx+fw,fb);LY(s,sol,fr,0);clipIn(s,hatch(fr,3,90),fr,[scr]);
  var lp=[cx,ft-10];s.push([[cx,ft],[cx,lp[1]+6]]);LY(s,sol,[[cx-6,lp[1]-4],[cx+6,lp[1]-4],[cx+4,lp[1]+6],[cx-4,lp[1]+6]],1,0);s.push([[cx,lp[1]-4],[cx-2,lp[1]-10],[cx,lp[1]-14],[cx+2,lp[1]-10],[cx,lp[1]-4]]);
  var sk=RP(cx-fw-6,fb,cx+fw+6,fy-12);LY(s,sol,sk,0);s.push(zz(cx-fw-4,cx+fw+4,fb+2,fy-14,RR(R,11,13)));s.push(fringe(cx-fw-6,cx+fw+6,fy-12,6,3,R));
  room(s,R,fy,sol,'stripes');return s;});

S('Rug on the line',['Spring Cleaning','Beaten in the Yard','Dust in the Sunlight','Medallion and Border','A Good Shake Out'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),lx0=RR(R,22,34),lx1=RR(R,266,278),ly=RR(R,44,52),cx=RR(R,140,156),rw=RR(R,64,70),rh=RR(R,96,104);
  function lineY(x){var t=(x-lx0)/(lx1-lx0);return ly+18*Math.sin(t*PI);}
  var bx=cx+rw+RR(R,30,40),by=gy;s.push([[bx,by],[bx-14,by-60]]);var bt=[bx-16,by-66];s.push(curve([[bx-14,by-60],[bt[0]-14,bt[1]-6],[bt[0]-8,bt[1]-30],[bt[0]+6,bt[1]-30],[bt[0]+12,bt[1]-8],[bx-14,by-60]],6));s.push(curve([[bt[0]-4,bt[1]-10],[bt[0]-8,bt[1]-22],[bt[0]+2,bt[1]-24],[bt[0]+4,bt[1]-12]],5));
  for(var p=0;p<RI(R,3,4);p++){var px=cx+RR(R,-rw*0.8,rw*0.8),py=lineY(px)+RR(R,30,80);s.push(steam(px+rw*0.2*sgn(R),py,RR(R,14,22),R()*6).map(function(q){return q;}));}
  var top=lineY(cx),rug=[[cx-rw,lineY(cx-rw)],[cx+rw,lineY(cx+rw)],[cx+rw+2,top+rh],[cx-rw-2,top+rh]];
  var md=[[cx,top+rh*0.25],[cx+rw*0.5,top+rh*0.55],[cx,top+rh*0.85],[cx-rw*0.5,top+rh*0.55]];LY(s,sol,EP(cx,top+rh*0.55,8,8),1,45);LY(s,sol,md,0);clipIn(s,hatch(md,2,45),md,[EP(cx,top+rh*0.55,10,10)]);
  [[0.08,0.08],[0.92,0.08],[0.08,0.92],[0.92,0.92]].forEach(function(c){var p=bil(rug,c[0],c[1]);LY(s,sol,diamondP(p[0],p[1],6),0.9,0);});
  var bd=[bil(rug,0.12,0.06),bil(rug,0.88,0.06),bil(rug,0.88,0.94),bil(rug,0.12,0.94)];s.push(poly(bd));LY(s,sol,rug,0);clipIn(s,hatch(rug,2,-45),rug,[bd]);
  s.push(fringe(cx-rw-2,cx+rw+2,top+rh,6,2.5,R));
  var ln=[];for(var x=lx0;x<=lx1;x+=4)ln.push([x,lineY(x)]);LS(s,sol,ln);
  [lx0,lx1].forEach(function(x){LY(s,sol,RP(x-3,ly-6,x+3,gy),1.4,90);LY(s,sol,RP(x-10,ly-6,x+10,ly-2),0);});
  bg.push(comb(4,296,gy-2,RR(R,26,32),RR(R,9,11)));bg.push([[4,gy-24],[296,gy-24]]);
  return plain2(s,R,bg,sol,gy,RR(R,12,20),true);});

// ---- batch 23 chunk B: food, kitchen, science and craft ----
function potT(s,sol,x,b,w,h,g){var rim=RP(x-w*1.12,b-h,x+w*1.12,b-h+h*0.22),P=[[x-w,b-h+h*0.22],[x+w,b-h+h*0.22],[x+w*0.75,b],[x-w*0.75,b]];LY(s,sol,rim,0);LY(s,sol,P,0);sideShade(s,P,0.3,g||1.6,75,false);return P;}
function sprout(s,sol,x,b,h,R){s.push([[x,b],[x,b-h]]);leafL(s,sol,[x,b-h],[x-RR(R,6,9),b-h-RR(R,3,6)],2.2,0);leafL(s,sol,[x,b-h],[x+RR(R,6,9),b-h-RR(R,2,5)],2.2,0);}
function mac(s,sol,x,y,w){var t=[[x-w,y-3]].concat(arc(x,y-3,w,w*0.55,PI,TAU)).concat([[x+w,y-3]]);LY(s,sol,t.concat([[x-w,y-3]]).slice(0,-1),0);var f=[];for(var xx=x-w;xx<=x+w;xx+=1.6)f.push([xx,y-3+(f.length%2?1.4:0)]);s.push(f);
  var fl=RP(x-w*0.9,y-2,x+w*0.9,y+1);LY(s,sol,fl,0.8,0);var bt=[[x-w,y+1],[x+w,y+1]].concat(arc(x,y+1,w,w*0.35,0,PI).slice(1));LY(s,sol,bt,0);}

S('Panettone',['Tall as a Hat','Raisins and Candied Peel','Christmas Morning Loaf','Paper Collar','First Slice'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,126,146),w=RR(R,38,42),h=RR(R,46,52),d=sgn(R);
  var sx=cx+d*RR(R,70,78),sl=[[sx-d*20,ty-2],[sx-d*20,ty-h-8],[sx+d*16,ty-8],[sx+d*14,ty-2]];LY(s,sol,sl,0);spots(s,sl,R,RI(R,6,8),1.8,0);s.push(EP(sx,ty-1,30,4).concat([[sx+30,ty-1]]));
  var dome=[[cx-w,ty-h]].concat(cubic([cx-w,ty-h],[cx-w*0.9,ty-h-34],[cx+w*0.9,ty-h-34],[cx+w,ty-h],20).slice(1));
  var body=[[cx-w,ty-h],[cx-w,ty]].concat(arc(cx,ty,w,6,PI,0).reverse().reverse()).concat([[cx+w,ty],[cx+w,ty-h]]);
  var paper=[[cx-w-1,ty-h*0.62],[cx+w+1,ty-h*0.62],[cx+w+1,ty+1],[cx-w-1,ty+1]];LY(s,sol,paper,0);s.push(zz(cx-w,cx+w,ty-h*0.62+1,ty,2.4));
  var crust=dome.concat([[cx-w,ty-h]]);LY(s,sol,dome,0);clipIn(s,hatch(dome,RR(R,2,2.4),RR(R,20,40)),dome,[[[cx-6,ty-h-30],[cx+6,ty-h-30],[cx+6,ty-h-8],[cx-6,ty-h-8]]]);s.push([[cx-14,ty-h-18],[cx+14,ty-h-22]]);s.push([[cx-10,ty-h-26],[cx+12,ty-h-12]]);
  LY(s,sol,[[cx-w,ty-h],[cx+w,ty-h],[cx+w,ty-h*0.62],[cx-w,ty-h*0.62]],0);spots(s,[[cx-w,ty-h],[cx+w,ty-h],[cx+w,ty-h*0.64],[cx-w,ty-h*0.64]],R,RI(R,4,6),1.6,0);
  var bd=rrect(cx-w-30,ty-2,cx+w+40,ty+8,4);LY(s,sol,bd,2,0);
  var kn=[[cx-w-24,ty-6],[cx-w-70,ty-12],[cx-w-72,ty-9],[cx-w-24,ty-3]];LY(s,sol,kn,0);
  wallT(s,R,ty+8,sol);return s;});

S('Yule log cake',['Bark of Chocolate','Meringue Mushrooms','Winter Table','Sugar Snow on the Log','Holly on the Roll'],function(R){
  var s=[],sol=[],ty=RR(R,160,168),x0=RR(R,48,62),L=RR(R,170,186),r=RR(R,22,26),cy=ty-r-4;
  for(var k=0;k<RI(R,3,4);k++){var mx=x0+20+R()*(L-40),mb=cy-r+2,mh=RR(R,8,12),mw=RR(R,6,9);var cap=[[mx-mw,mb-mh]].concat(arc(mx,mb-mh,mw,mw*0.8,PI,TAU)).concat([[mx+mw,mb-mh]]);LY(s,sol,cap,1.3,30);LY(s,sol,RP(mx-2.5,mb-mh,mx+2.5,mb+2),0);}
  var hx=x0+L*RR(R,0.35,0.65);[[-1,-0.3],[1,0.3]].forEach(function(o){leafL(s,sol,[hx,cy-r+1],[hx+o[0]*16,cy-r-6+o[1]*4],4,1.2);});[[-2,-2],[2,-1],[0,-4]].forEach(function(o){LY(s,sol,EP(hx+o[0],cy-r+o[1],2,2),0.6,0);});
  var body=[[x0,cy-r],[x0+L,cy-r]].concat(arc(x0+L,cy,r*0.45,r,-PI/2,PI/2).slice(1)).concat([[x0,cy+r]]);
  var ex=x0,eP=EP(ex,cy,r*0.5,r);LY(s,sol,eP,0);s.push(spiral(ex,cy,0.8,r*0.85,4,0).map(function(p){return [ex+(p[0]-ex)*0.5/1,p[1]];}));
  LY(s,sol,body,0);var bk=[];for(var y=cy-r+3;y<cy+r;y+=RR(R,3,3.8))bk.push(wave(x0,x0+L+r*0.4,y,1.2,RR(R,14,26),R()*6));clipIn(s,[serp(bk)],body);
  var br=[[x0+L*0.7,cy-r+4],[x0+L*0.75,cy-r-10],[x0+L*0.8,cy-r+4]];
  var pl=EP(x0+L/2,ty+2,L/2+40,9);LY(s,sol,pl,0);s.push(EP(x0+L/2,ty+2,L/2+30,6).concat([[x0+L/2+L/2+30,ty+2]]));
  wallT(s,R,ty+12,sol);return s;});

S('Macarons on a stand',['Pastel in Rows','Two Tiers of Sweet','Almond and Air','Afternoon Tea','Lined Up Neatly'],function(R){
  var s=[],sol=[],ty=RR(R,176,180),cx=RR(R,138,160),t1=ty-RR(R,40,46),t2=t1-RR(R,46,52),w1=RR(R,70,76),w2=w1*0.62;
  s.push([[cx,t2-36],[cx,t2-46]]);LY(s,sol,EP(cx,t2-48,4,3),0.8,0);s.push(arc(cx,t2-46,6,8,PI,TAU));
  [[t2,w2],[t1,w1]].forEach(function(tr){var n=Math.floor(tr[1]*2/22),xs=[];for(var i=0;i<n;i++)xs.push(cx-tr[1]+11+i*22+RR(R,-1,1));
    var top=[];for(var j=0;j<Math.max(1,n-2);j++)top.push(cx-tr[1]+22+j*22);top.forEach(function(x){mac(s,sol,x,tr[0]-16,9);});xs.forEach(function(x){mac(s,sol,x,tr[0]-5,9.5);});
    var pl=[[cx-tr[1]-4,tr[0]-1],[cx+tr[1]+4,tr[0]-1],[cx+tr[1],tr[0]+4],[cx-tr[1],tr[0]+4]];LY(s,sol,pl,1.2,0);});
  LY(s,sol,RP(cx-2,t2+4,cx+2,t1-1),0);LY(s,sol,RP(cx-2,t1+4,cx+2,ty-6),0);var ft=[[cx-18,ty],[cx-6,ty-6],[cx+6,ty-6],[cx+18,ty]];LY(s,sol,ft,1.4,0);
  var tx=cx+sgn(R)*RR(R,100,110);mug(s,sol,tx,ty,12,22,0,1);s.push(EP(tx,ty,20,4).concat([[tx+20,ty]]));
  wallT(s,R,ty,sol);return s;});

S('Charcuterie board',['Something for Everyone','Grapes, Salami, Brie','Before the Guests Arrive','Picked at by Midnight','A Long Board'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,128,134),bw=RR(R,118,126),bh=RR(R,32,36);
  var gx=cx-bw*RR(R,0.45,0.6),gy=cy-RR(R,6,12),gr=[];for(var i=0;i<RI(R,14,18);i++){var a=R()*TAU,rr=Math.sqrt(R())*16;gr.push([gx+rr*Math.cos(a)*1.2,gy+rr*Math.sin(a)*0.7]);}
  gr.sort(function(p,q){return q[1]-p[1];}).forEach(function(p){LY(s,sol,EP(p[0],p[1],4.2,3.6),0);s.push(arc(p[0]-1,p[1]-1,1.6,1.2,PI,PI*1.6));});s.push([[gx,gy-12],[gx+6,gy-22],[gx+10,gy-20]]);
  for(var j=0;j<RI(R,6,8);j++){var sx=cx-12+j*10,sy=cy+RR(R,4,10);var E=EP(sx,sy,8,5);LY(s,sol,E,0);spots(s,E,R,3,0.9,0);}
  var cw=[[cx+30,cy-18],[cx+70,cy-26],[cx+66,cy-6],[cx+30,cy-6]];LY(s,sol,cw,0);s.push([[cx+30,cy-12],[cx+67,cy-15]]);[[cx+42,cy-12,2.2],[cx+56,cy-18,1.8]].forEach(function(h){s.push(EP(h[0],h[1],h[2],h[2]*0.8).concat([[h[0]+h[2],h[1]]]));});
  var bri=EP(cx+bw*0.62,cy+8,18,10);LY(s,sol,bri,0);s.push(arc(cx+bw*0.62,cy+8,14,7,PI*0.2,PI*0.9));
  for(var k=0;k<5;k++){var kx=cx+RR(R,-60,0)+k*0,ky=cy-24+k*3;var C=RP(cx-40+k*7,cy-30+k*1.5,cx-22+k*7,cy-20+k*1.5);LY(s,sol,C,0);s.push([[cx-36+k*7,cy-25+k*1.5],[cx-26+k*7,cy-25+k*1.5]]);}
  for(var o=0;o<RI(R,4,6);o++){var ox=cx+RR(R,-10,30),oy=cy+RR(R,16,22);LY(s,sol,EP(ox,oy,3.2,2.4),0.8,0);}
  var kn=[[cx+bw*0.3,cy+bh*0.75],[cx+bw*0.75,cy+bh*0.5],[cx+bw*0.76,cy+bh*0.56],[cx+bw*0.32,cy+bh*0.82]];LY(s,sol,kn,0);
  var bd=rrect(cx-bw,cy-bh,cx+bw,cy+bh,14),hd=rrect(cx+bw-2,cy-6,cx+bw+22,cy+6,6);LY(s,sol,hd,1.4,0);LY(s,sol,bd,0);
  var gn=[];for(var y=cy-bh+4;y<cy+bh;y+=RR(R,4,5))gn.push(wave(cx-bw,cx+bw,y,0.8,RR(R,30,60),R()*6));clipIn(s,[serp(gn)],bd);
  var side=[[cx-bw+4,cy+bh],[cx+bw-4,cy+bh],[cx+bw-6,cy+bh+6],[cx-bw+6,cy+bh+6]];LY(s,sol,side,1.4,0);
  var t=[];t.push(rows(4,296,6,196,RR(R,7,8.5)));behind(s,t,sol);return s;});

S('Kebab skewers on a grill',['Smoke in the Garden','Turn Them Once','Peppers and Onions','Charcoal Glow','Supper Outside'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,182,186),cx=RR(R,140,160),gt=gy-RR(R,70,76),gw=RR(R,74,80);
  for(var i=0;i<4;i++){var y=gt-6+i*0,x0=cx-gw-10,x1=cx+gw+18,yy=gt-4-i*0.5,dx=i*0;var sk=cx-gw+16+i*((2*gw-32)/3);
    var yk=gt-5,chunks=[];var a=[cx-gw-14,yk-0.2*i+i*0],b=[cx+gw+16,yk];
    var ys=gt-6+(i-1.5)*0;var X=cx-gw+8,Y=gt-4-(i*6);}
  var sk=[];for(var j=0;j<RI(R,3,4);j++){var y=gt-8-j*0+0,ofs=j*7;sk.push(ofs);}
  sk.forEach(function(o,j){var y=gt-6-j*5,x0=cx-gw-14+j*4,x1=cx+gw+22-j*4;
    s.push([[x1,y],[x1+8,y-1]]);LY(s,sol,EP(x1+10,y-1,2.4,2.4),0.8,0);
    var x=x0+10;while(x<x1-12){var k=RI(R,0,2),cw=RR(R,9,12);var C=k===0?rrect(x,y-5,x+cw,y+5,2):k===1?EP(x+cw/2,y,cw/2,5.5):[[x,y-6],[x+cw,y-4],[x+cw-1,y+5],[x+1,y+6]];
      if(sol.some(function(Q){return pip([x+cw/2,y],Q);})){x+=cw+2;continue;}LY(s,sol,C,k===0?1.2:k===1?0:2.2,k===0?60:0);if(k===1)s.push(arc(x+cw/2,y,cw/4,3,0,PI));x+=cw+2;}
    LS(s,sol,[[x0,y],[x1,y]]);});
  for(var q=0;q<RI(R,3,4);q++){var qx=cx+RR(R,-gw+10,gw-10);s.push(steam(qx,gt-14-q*4,RR(R,26,40),R()*6));}
  var gr=RP(cx-gw,gt-2,cx+gw,gt+2);LY(s,sol,gr,0);
  var bx=[[cx-gw,gt+2],[cx+gw,gt+2],[cx+gw-8,gt+30],[cx-gw+8,gt+30]];LY(s,sol,bx,0);clipIn(s,hatch(bx,1.8,0),bx,[RP(cx-gw+20,gt+10,cx+gw-20,gt+16)]);s.push(rect(cx-gw+20,gt+10,cx+gw-20,gt+16));
  [[cx-gw+12,-1],[cx+gw-12,1]].forEach(function(l){s.push([[l[0],gt+30],[l[0]+l[1]*10,gy]]);s.push([[l[0]+l[1]*8,gt+30],[l[0]+l[1]*14,gy-2]]);});LY(s,sol,EP(cx+gw-2,gy-6,6,6),0);s.push([[cx-gw+18,gt+50],[cx+gw-18,gt+50]]);
  bg.push(comb(4,296,gy-24,30,RR(R,9,11)));bg.push([[4,gy-46],[296,gy-46]]);bg.push([[4,gy-34],[296,gy-34]]);
  return plain2(s,R,bg,sol,gy,RR(R,12,20),true);});

S('Decanter and glasses',['Letting It Breathe','Two Glasses Poured','After the Harvest','Garnet in the Light','Slow Pour, Long Night'],function(R){
  var s=[],sol=[],ty=RR(R,170,176),cx=RR(R,140,156),d=sgn(R);
  function glass(x,b,h,fill){var bw=RR(R,13,15),bowl=[[x-bw,b-h]].concat(cubic([x-bw,b-h],[x-bw-1,b-h*0.55],[x-4,b-h*0.42],[x,b-h*0.42],12).slice(1)).concat(cubic([x,b-h*0.42],[x+4,b-h*0.42],[x+bw+1,b-h*0.55],[x+bw,b-h],12).slice(1));
    var lv=b-h*(0.42+0.32*fill);var liq=bowl.filter(function(p){return p[1]>=lv;});if(liq.length>2){LY(s,sol,liq,1.1,20);}LY(s,sol,bowl,0);
    s.push([[x,b-h*0.42],[x,b-3]]);LY(s,sol,EP(x,b-2,11,2.6),0);}
  glass(cx+d*RR(R,62,70),ty,RR(R,60,66),RR(R,0.4,0.6));glass(cx+d*RR(R,96,104),ty-RR(R,2,4),RR(R,56,62),RR(R,0.3,0.5));
  var st=[[cx-5,ty-112],[cx+5,ty-112],[cx+3,ty-100],[cx-3,ty-100]];LY(s,sol,EP(cx,ty-116,6,6),1,0);LY(s,sol,st,0);
  var nk=[[cx-5,ty-100],[cx+5,ty-100],[cx+6,ty-62],[cx-6,ty-62]];LY(s,sol,nk,0);
  var bd=[[cx-6,ty-62]].concat(cubic([cx-6,ty-62],[cx-12,ty-50],[cx-48,ty-36],[cx-50,ty-14],14).slice(1)).concat(quad([cx-50,ty-14],[cx-50,ty],[cx-36,ty],8).slice(1)).concat([[cx+36,ty]]).concat(quad([cx+36,ty],[cx+50,ty],[cx+50,ty-14],8).slice(1)).concat(cubic([cx+50,ty-14],[cx+48,ty-36],[cx+12,ty-50],[cx+6,ty-62],14).slice(1));
  var lq=bd.filter(function(p){return p[1]>=ty-RR(R,26,32);});LY(s,sol,lq,0);clipIn(s,hatch(lq,1.4,15),lq,[EP(cx-26,ty-14,6,10)]);LY(s,sol,bd,0);s.push(curve([[cx-34,ty-34],[cx-38,ty-26],[cx-38,ty-18]],4));
  var bt=cx-d*RR(R,64,74),bo=[[bt-10,ty],[bt-10,ty-58],[bt-4,ty-70],[bt-4,ty-92],[bt+4,ty-92],[bt+4,ty-70],[bt+10,ty-58],[bt+10,ty]];LY(s,sol,RP(bt-8,ty-46,bt+8,ty-22),0);LY(s,sol,bo,0);clipIn(s,hatch(bo,1.5,90),bo,[RP(bt-8,ty-46,bt+8,ty-22)]);
  var ck=[[bt+d*22,ty-2],[bt+d*30,ty-6],[bt+d*32,ty-2]];LY(s,sol,RP(bt+d*20-3,ty-9,bt+d*20+3,ty),1,90);
  wallT(s,R,ty,sol);return s;});

S('Laundry mangle',['Monday Wash','Crank and Rollers','Wringing It Out','Cast Iron and Maple','Sheets Through Slowly'],function(R){
  var s=[],sol=[],fy=RR(R,182,186),cx=RR(R,130,150),ry=RR(R,82,90),rr=RR(R,11,13),fw=RR(R,40,46),wx=cx+fw+RR(R,22,28),wr=RR(R,30,34);
  LY(s,sol,EP(wx,ry,3,3),0.8,0);s.push([[wx,ry],[wx+wr*0.7,ry-wr*0.7],[wx+wr*0.7+12,ry-wr*0.7-4]]);LY(s,sol,EP(wx+wr*0.7+14,ry-wr*0.7-5,3,6),1,0);
  var W=EP(wx,ry,wr,wr);LY(s,sol,W,0);s.push(circle(wx,ry,wr-4));for(var k=0;k<6;k++){var a=k*PI/3+0.3;s.push([[wx+3*Math.cos(a),ry+3*Math.sin(a)],[wx+(wr-4)*Math.cos(a),ry+(wr-4)*Math.sin(a)]]);}s.push([[wx,ry],[cx+fw,ry-rr]]);
  var cl=[[cx-fw-40,ry+rr+40],[cx-fw-10,ry+rr+4],[cx-fw+4,ry+rr*0.2],[cx+fw-6,ry+rr*0.2],[cx+fw+4,ry+rr+6],[cx+fw+16,ry+rr+50],[cx+fw-4,ry+rr+56],[cx+fw-10,ry+rr+20],[cx-fw-2,ry+rr+16],[cx-fw-26,ry+rr+44]];LY(s,sol,cl,0);clipIn(s,[zz(cx-fw-40,cx+fw+20,ry,ry+rr+60,5)],cl);
  [ry-rr,ry+rr].forEach(function(y){var P=rrect(cx-fw,y-rr,cx+fw,y+rr,rr);LY(s,sol,P,0);clipIn(s,[rows(cx-fw,cx+fw,y-rr+2,y+rr-2,2.6)],P);});
  [cx-fw-8,cx+fw+8].forEach(function(x){var P=[[x-5,ry-2*rr-14],[x+5,ry-2*rr-14],[x+6,fy-30],[x+12,fy],[x-12,fy],[x-6,fy-30]];LY(s,sol,P,1.4,90);});
  var tb=[[cx-fw-2,ry+rr*2+4],[cx+fw+2,ry+rr*2+4],[cx+fw-4,fy-26],[cx-fw+4,fy-26]];LY(s,sol,tb,0);s.push(zz(cx-fw+4,cx+fw-4,ry+2*rr+8,fy-28,4));
  LY(s,sol,RP(cx-fw-14,ry-2*rr-20,cx+fw+14,ry-2*rr-14),1.4,0);s.push([[cx,ry-2*rr-20],[cx,ry-2*rr-30]]);LY(s,sol,EP(cx,ry-2*rr-32,5,3),0);
  s.push([[cx-fw-12,fy-14],[cx+fw+12,fy-14]]);
  var bk=cx-RR(R,90,100),bs=[[bk-24,fy],[bk-28,fy-30],[bk+28,fy-30],[bk+24,fy]];LY(s,sol,bs,0);clipIn(s,hatch(bs,2.4,45).concat(hatch(bs,2.4,-45)),bs);
  room2(s,R,fy,sol);return s;});

S('Embroidery hoop',['A Flower in Progress','Satin Stitch','Needle Paused','Thread and Tension','Winter Evening Work'],function(R){
  var s=[],sol=[],cx=RR(R,140,156),cy=RR(R,98,104),r=RR(R,70,76);
  var nd=[[cx+r*0.55,cy+r*0.4],[cx+r*1.05,cy+r*0.05]];s.push(nd);LY(s,sol,EP(nd[1][0],nd[1][1],2,1.2),0);
  var sx=cx-r-RR(R,26,34),sy=cy+r*0.6;LY(s,sol,EP(sx,sy-14,11,3.5),0);var sp=RP(sx-11,sy-14,sx+11,sy+14);LY(s,sol,sp,0);clipIn(s,[rows(sx-11,sx+11,sy-12,sy+12,2)],sp);LY(s,sol,EP(sx,sy+14,11,3.5),0);
  s.push(curve([[sx+11,sy-6],[cx-r*0.4,cy+r*1.1],[cx+r*0.3,cy+r*0.8],nd[0]],8));
  var fc=[cx+RR(R,-6,6),cy-RR(R,4,10)];LY(s,sol,EP(fc[0],fc[1],8,8),0);s.push(spiral(fc[0],fc[1],1,7,3,0));
  var n=RI(R,6,7);for(var i=0;i<n;i++){var a=i/n*TAU+R()*0.2,tp=[fc[0]+30*Math.cos(a),fc[1]+30*Math.sin(a)],P=lens([fc[0]+8*Math.cos(a),fc[1]+8*Math.sin(a)],tp,8);LY(s,sol,P,0);clipIn(s,hatch(P,1.2,a*57+90),P);}
  var stem=curve([[fc[0],fc[1]+30],[fc[0]-6,cy+40],[fc[0]+4,cy+r*0.85]],6);LS(s,sol,stem);[[0.4,-1],[0.7,1]].forEach(function(l){var p=stem[Math.round(l[0]*(stem.length-1))];leafL(s,sol,p,[p[0]+l[1]*22,p[1]-8],6,1.3);});
  for(var k=0;k<RI(R,5,7);k++){var a2=R()*TAU,rr=RR(R,0.6,0.85)*r,p=[cx+rr*Math.cos(a2),cy+rr*Math.sin(a2)];if(sol.some(function(Q){return pip(p,Q);}))continue;s.push(leafStar(p[0],p[1],5,R()).concat([[p[0]+5,p[1]]]));}
  LY(s,sol,RP(cx-8,cy-r-12,cx+8,cy-r-2),1,90);LY(s,sol,EP(cx,cy-r-14,4,3),0);
  var inner=EP(cx,cy,r,r),outer=EP(cx,cy,r+6,r+6);LY(s,sol,outer,0);s.push(circle(cx,cy,r+3));
  var fab=blob([[cx-r-40,cy-r+10],[cx-20,cy-r-30],[cx+r+30,cy-r-10],[cx+r+46,cy+20],[cx+r+20,cy+r+30],[cx-20,cy+r+36],[cx-r-34,cy+r+8],[cx-r-50,cy]],6);LY(s,sol,fab,0);
  clipIn(s,hatch(fab,RR(R,2.6,3),45),fab,[outer]);var t=[];t.push(rows(4,296,6,196,RR(R,7,8)));behind(s,t,sol);return s;});

S('Perfume bottle',['A Squeeze of Roses','Cut Glass and Tassel','On the Dressing Table','Evening Scent','Little Bulb, Silk Cord'],function(R){
  var s=[],sol=[],ty=RR(R,168,174),cx=RR(R,134,150),w=RR(R,26,30),h=RR(R,54,60),d=sgn(R);
  var bx=cx+d*(w+30),by=ty-h-34;var bulb=EP(bx,by,10,13);LY(s,sol,bulb,0);clipIn(s,hatch(bulb,2,45).concat(hatch(bulb,2,-45)),bulb);
  var ts=[];for(var i=0;i<7;i++)ts.push([bx-4+i*1.3,by+13],[bx-5+i*1.6,by+30],[bx-4+i*1.3,by+13]);s.push(ts);LY(s,sol,EP(bx,by+14,3,2),0);
  s.push(curve([[bx-d*10,by-2],[cx+d*(w+10),by-14],[cx+d*8,ty-h-24]],6));
  var nz=RP(cx-5,ty-h-30,cx+5,ty-h-16);LY(s,sol,nz,1.2,90);s.push([[cx-d*5,ty-h-26],[cx-d*12,ty-h-27]]);
  var nk=RP(cx-8,ty-h-16,cx+8,ty-h-4);LY(s,sol,nk,1.4,0);
  var B=[[cx-w*0.7,ty-h],[cx+w*0.7,ty-h],[cx+w,ty-h*0.7],[cx+w,ty-h*0.15],[cx+w*0.75,ty],[cx-w*0.75,ty],[cx-w,ty-h*0.15],[cx-w,ty-h*0.7]];LY(s,sol,B,0);
  var F=[[cx-w*0.45,ty-h*0.8],[cx+w*0.45,ty-h*0.8],[cx+w*0.6,ty-h*0.45],[cx+w*0.45,ty-h*0.12],[cx-w*0.45,ty-h*0.12],[cx-w*0.6,ty-h*0.45]];s.push(poly(F));F.forEach(function(p,i){s.push([p,B[[0,1,2,4,5,7][i]]]);});
  clipIn(s,hatch(B,1.5,70),[[cx+w*0.45,ty-h*0.8],[cx+w*0.7,ty-h],[cx+w,ty-h*0.7],[cx+w,ty-h*0.15],[cx+w*0.75,ty],[cx+w*0.45,ty-h*0.12],[cx+w*0.6,ty-h*0.45]]);
  var lq=F.filter(function(p){return p[1]>ty-h*0.5;});clipIn(s,[rows(cx-w,cx+w,ty-h*0.42,ty-h*0.14,1.8)],F);
  var sx=cx-d*RR(R,62,70),sb=RP(sx-12,ty-32,sx+12,ty);LY(s,sol,EP(sx,ty-38,6,6),1,0);LY(s,sol,RP(sx-4,ty-34,sx+4,ty-32),0);LY(s,sol,sb,0);clipIn(s,hatch(sb,1.8,90),RP(sx-12,ty-20,sx+12,ty));
  var tr=EP(cx-d*20,ty,92,9);LY(s,sol,tr,0);s.push(EP(cx-d*20,ty,84,6).concat([[cx-d*20+84,ty]]));
  wallT(s,R,ty+8,sol);return s;});

S('Bunsen burner and flask',['Blue Flame, Slow Boil','Chemistry Hour','Tripod and Gauze','Bubbles Rising','Notes in the Margin'],function(R){
  var s=[],sol=[],ty=RR(R,174,178),cx=RR(R,128,146),gz=ty-RR(R,56,62),fr=RR(R,22,25),d=sgn(R);
  for(var b=0;b<RI(R,5,7);b++){var bx=cx+RR(R,-12,12),byy=gz-fr*RR(R,0.6,1.3);LY(s,sol,EP(bx,byy,RR(R,1.5,2.8),RR(R,1.5,2.8)),0);}
  var lv=gz-fr*1.25;var fl=EP(cx,gz-fr-2,fr,fr),liq=fl.filter(function(p){return p[1]>=lv;});LY(s,sol,liq,0);clipIn(s,[waterS(R,cx-fr,cx+fr,lv+3,gz,3,0.6)],liq);
  LY(s,sol,fl,0);var nk=RP(cx-6,gz-2*fr-34,cx+6,gz-2*fr+2);LY(s,sol,nk,0);LY(s,sol,RP(cx-8,gz-2*fr-38,cx+8,gz-2*fr-34),0);
  LY(s,sol,RP(cx-fr-8,gz,cx+fr+8,gz+3),1,0);
  var fla=[[cx,gz+4],[cx-5,gz+12],[cx-3,gz+20],[cx+3,gz+20],[cx+5,gz+12]];LY(s,sol,fla,0);s.push([[cx,gz+8],[cx-2,gz+14],[cx+2,gz+14],[cx,gz+8]]);
  var tb=RP(cx-3.5,gz+20,cx+3.5,ty-8);LY(s,sol,tb,1.2,90);LY(s,sol,RP(cx-6,ty-30,cx+6,ty-24),0);var bs=[[cx-16,ty],[cx-12,ty-8],[cx+12,ty-8],[cx+16,ty]];LY(s,sol,bs,1.5,0);
  s.push(curve([[cx-d*14,ty-27],[cx-d*40,ty-20],[cx-d*60,ty-4],[cx-d*90,ty]],6));
  [[-1],[1]].forEach(function(l){s.push([[cx+l[0]*(fr+4),gz+3],[cx+l[0]*(fr+16),ty]]);});s.push([[cx,gz+3],[cx+d*4,gz+3]]);
  var rx=cx+d*RR(R,70,80),rk=RP(rx-30,ty-30,rx+30,ty-24);for(var t=0;t<4;t++){var x=rx-22+t*15,T=[[x-4,ty-62]].concat(arc(x,ty-16,4,4,PI,0).reverse()).concat([[x+4,ty-62]]);T=[[x-4,ty-62],[x-4,ty-16]].concat(arc(x,ty-16,4,4,PI,0)).concat([[x+4,ty-16],[x+4,ty-62]]);
    var lvl=ty-RR(R,24,40);clipIn(s,hatch(T,1.1,0),RP(x-4,lvl,x+4,ty-10));}
  for(var t2=0;t2<4;t2++){var x2=rx-22+t2*15;LY(s,sol,[[x2-4,ty-62],[x2-4,ty-16]].concat(arc(x2,ty-16,4,4,PI,0)).concat([[x2+4,ty-16],[x2+4,ty-62]]),0);}
  LY(s,sol,rk,1.4,0);LY(s,sol,RP(rx-30,ty-4,rx+30,ty),0);s.push([[rx-28,ty-24],[rx-28,ty-4]]);s.push([[rx+28,ty-24],[rx+28,ty-4]]);
  var nb=cx-d*RR(R,62,70),N=[[nb-26,ty],[nb-22,ty-8],[nb+24,ty-8],[nb+26,ty]];LY(s,sol,N,0);s.push(rows(nb-21,nb+21,ty-6.5,ty-1.5,1.6));LY(s,sol,[[nb-30,ty-10],[nb+4,ty-14],[nb+5,ty-12],[nb-29,ty-8]],0);
  wallT(s,R,ty,sol);return s;});

S('Tesla coil',['Lightning on Command','The Toroid Crackles','Sparks in the Dark Hall','High Voltage Hum','Purple Arcs'],function(R){
  var s=[],sol=[],fy=RR(R,182,186),cx=RR(R,140,156),ct=RR(R,74,80),cw=RR(R,14,17),tr=RR(R,30,34),ty=ct-12;
  for(var a=0;a<RI(R,5,7);a++){var an=PI+R()*PI,L=RR(R,30,60),p=[cx+tr*1.05*Math.cos(an),ty+tr*0.3*Math.sin(an)-2],st=[p];for(var k=1;k<=6;k++){var t=k/6;st.push([p[0]+Math.cos(an)*L*t+RR(R,-6,6),p[1]+Math.sin(an)*L*t*0.9+RR(R,-6,6)]);}s.push(st);
    if(R()<0.6){var q=st[3];s.push([q,[q[0]+RR(R,-14,14),q[1]+RR(R,-14,4)],[q[0]+RR(R,-20,20),q[1]+RR(R,-20,-4)]]);}}
  var top=EP(cx,ty-6,tr*0.35,tr*0.12),T=EP(cx,ty,tr,tr*0.3);LY(s,sol,top,0);LY(s,sol,T,0);clipIn(s,[rows(cx-tr,cx+tr,ty-tr*0.28,ty+tr*0.28,2)],T,[top]);s.push(EP(cx,ty,tr*0.4,tr*0.12).concat([[cx+tr*0.4,ty]]));
  var C=RP(cx-cw,ct,cx+cw,fy-46);LY(s,sol,C,0);clipIn(s,[rows(cx-cw,cx+cw,ct+2,fy-48,1.6)],C);
  var pr=[[cx-34,fy-46],[cx+34,fy-46],[cx+34,fy-40],[cx-34,fy-40]];LY(s,sol,pr,0);s.push(spiral(cx,fy-43,6,30,3,0).map(function(p){return [p[0],fy-43+(p[1]-(fy-43))*0.12];}));
  var bx=RP(cx-46,fy-40,cx+46,fy);LY(s,sol,bx,0);clipIn(s,hatch(bx,2,90),RP(cx-46,fy-40,cx+46,fy),[RP(cx-30,fy-30,cx+30,fy-10)]);s.push(rect(cx-30,fy-30,cx+30,fy-10));
  [cx-16,cx,cx+16].forEach(function(x){LY(s,sol,EP(x,fy-20,4,4),0.8,0);});
  var rp=[];for(var i=0;i<5;i++)rp.push([cx+60+i*0,fy]);var rope=[[cx+50,fy-2],[cx+90,fy-2],[cx+120,fy-2]];for(var j=0;j<3;j++){var px=cx+sgn(R)*RR(R,80,120);var P=RP(px-3,fy-40,px+3,fy);LY(s,sol,P,1,90);LY(s,sol,EP(px,fy-42,5,3),0);}
  room(s,R,fy,sol,'diag');return s;});

S('Crystal radio',['Listening Through a Whisker','Coil and Galena','Faint Voices at Night','Homemade Wireless','Earphones On'],function(R){
  var s=[],sol=[],ty=RR(R,168,174),cx=RR(R,136,152),bw=RR(R,80,86),by=ty-10;
  var hp=[cx+bw+18,ty-RR(R,18,24)];[[-12,0],[12,0]].forEach(function(o){var E=EP(hp[0]+o[0],hp[1],8,8);LY(s,sol,E,0);s.push(circle(hp[0]+o[0],hp[1],4));});s.push(arc(hp[0],hp[1]-2,13,16,PI,TAU));
  s.push(curve([[hp[0]-12,hp[1]+8],[hp[0]-24,ty+2],[cx+bw-20,by-8]],6));
  var cx0=cx-bw+18,coil=RP(cx0,by-48,cx0+44,by-8);LY(s,sol,EP(cx0+22,by-48,22,4),0);LY(s,sol,coil,0);clipIn(s,[rows(cx0,cx0+44,by-46,by-10,1.4)],coil);s.push([[cx0+30,by-50],[cx0+30,by-56],[cx0+8,by-56],[cx0+8,by-46]]);
  var cap=[cx+12,by-24];LY(s,sol,EP(cap[0],by-46,12,4),0);for(var p=0;p<6;p++){s.push(arc(cap[0],by-40+p*4,14,3,0,PI));}LY(s,sol,RP(cap[0]-15,by-44,cap[0]+15,by-12),0);LY(s,sol,EP(cap[0],by-50,6,2),1,0);
  var dx=cx+bw-36;LY(s,sol,EP(dx,by-14,5,3),1.2,0);s.push([[dx,by-14],[dx-4,by-28],[dx+10,by-34],[dx+14,by-30]]);LY(s,sol,EP(dx+16,by-30,3,3),0.8,0);s.push([[dx+16,by-30],[dx+16,by-6]]);
  [cx-bw+8,cx-bw+70,cx+bw-60,cx+bw-10].forEach(function(x){LY(s,sol,EP(x,by-6,3,2),0.8,0);s.push([[x,by-6],[x,by-1]]);});
  s.push([[cx-bw+8,by-6],[cx0,by-20]]);s.push([[cx0+44,by-20],[cap[0]-15,by-20]]);s.push([[cap[0]+15,by-20],[dx-5,by-14]]);
  var B=[[cx-bw,by],[cx+bw,by],[cx+bw+10,by-6],[cx-bw+10,by-6]];LY(s,sol,B,0);var Bf=RP(cx-bw,by,cx+bw,ty);LY(s,sol,Bf,0);clipIn(s,[rows(cx-bw,cx+bw,by+2,ty-1,2)],Bf);
  var aer=[[cx-bw+12,by-6],[cx-bw-10,by-70],[4+RR(R,10,30),20]];s.push(aer);
  wallT(s,R,ty,sol);return s;});

S('Stained glass window',['Light Through Lead','Afternoon in the Nave','Rose and Lancets','Coloured on the Floor','Pieced by Hand'],function(R){
  var s=[],sol=[],cx=150+RR(R,-6,6),b=RR(R,176,182),w=RR(R,52,58),h=RR(R,118,128),G=gothic(cx,b,w,h);
  var rc=[cx,b-h+RR(R,36,42)],rr=RR(R,20,24);
  var petals=[];for(var i=0;i<8;i++){var a=i*PI/4;petals.push(lens([rc[0]+5*Math.cos(a),rc[1]+5*Math.sin(a)],[rc[0]+rr*Math.cos(a),rc[1]+rr*Math.sin(a)],5));}
  LY(s,sol,EP(rc[0],rc[1],5,5),1,0);petals.forEach(function(P,i){LY(s,sol,P,i%2?1.2:0,i*45+90);});LY(s,sol,EP(rc[0],rc[1],rr+3,rr+3),0);
  var lw=w*0.44,lt=rc[1]+rr+10;[cx-w*0.5,cx+w*0.5].forEach(function(lx,j){var L=gothic(lx,b-8,lw,b-8-lt+14);LY(s,sol,L,0);
    var cells=[];for(var y=lt+10;y<b-12;y+=RR(R,12,15)){cells.push([[lx-lw,y],[lx+lw,y]]);}A(s,cells.map(function(c){return c;}));
    for(var y2=lt+10,k=0;y2<b-24;y2+=13,k++){if((k+j)%2)continue;clipIn(s,hatch(RP(lx-lw,y2,lx+lw,y2+12),RR(R,1.8,2.4),k%3?45:-45),L);}
    s.push([[lx,lt],[lx,b-8]]);});
  LY(s,sol,G,0);clipIn(s,hatch(G,RR(R,3,3.6),90),G);
  var G2=gothic(cx,b+4,w+8,h+8);LY(s,sol,G2,0);clipIn(s,[brickS(cx-w-8,b-h-8,cx+w+8,b+4,9,6)],G2,[G]);
  var sill=RP(cx-w-18,b+4,cx+w+18,b+10);LY(s,sol,sill,1.4,0);
  var t=[brickS(4,6,296,196,RR(R,18,22),RR(R,10,12))];behind(s,t,sol);return s;});

S('Armillary sphere',['Rings of the Sky','Noon by the Arrow','Garden Astronomy','Bronze Meridians','The Turning Year'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,182,186),cx=RR(R,140,158),cy=RR(R,72,80),r=RR(R,40,44),tl=RR(R,0.35,0.5);
  var ar=rot([[cx-r-14,cy],[cx+r+14,cy]],cx,cy,-tl);s.push(ar);var ah=ar[1];s.push(rot([[ah[0]-6,ah[1]-4],[ah[0],ah[1]],[ah[0]-6,ah[1]+4]],ah[0],ah[1],-tl*0));
  LY(s,sol,EP(cx,cy,3,3),1,0);
  var eq=rot(EP(cx,cy,r,r*0.32),cx,cy,0.18);var ec=rot(EP(cx,cy,r,r*0.38),cx,cy,-0.45);
  var band=function(P,w){var Q=P.map(function(p){return [cx+(p[0]-cx)*(1-w/r),cy+(p[1]-cy)*(1-w/r)];});return [P,Q];};
  [eq,ec].forEach(function(P,i){var bb=band(P,4);s.push(poly(P));s.push(poly(bb[1]));var tk=[];for(var k=0;k<P.length;k+=3){tk.push(P[k],bb[1][k],P[k]);}if(i)s.push(tk);});
  s.push(circle(cx,cy,r));s.push(circle(cx,cy,r-4));s.push(EP(cx,cy,r*0.3,r).concat([[cx+r*0.3,cy]]));s.push(EP(cx,cy,r*0.3-3,r-4).concat([[cx+r*0.3-3,cy]]));
  sol.push(EP(cx,cy,r,r));
  var pd=[[cx-4,cy+r],[cx+4,cy+r],[cx+6,cy+r+10],[cx-6,cy+r+10]];LY(s,sol,pd,0);
  var col=turned(cx,cy+r+10,gy-14,10);LY(s,sol,col,1.6,90);var bs=RP(cx-22,gy-14,cx+22,gy);LY(s,sol,bs,0);clipIn(s,[brickS(cx-22,gy-14,cx+22,gy,11,7)],bs);
  [[cx-RR(R,90,110)],[cx+RR(R,90,110)]].forEach(function(b){bush(s,sol,R,b[0],gy,RR(R,26,32),RR(R,34,44),2.2);});
  var hd=[[4,gy-30],[296,gy-30],[296,gy],[4,gy]];bg.push(scallopRows?[[4,gy-30],[296,gy-30]]:[]);H(bg,hd,2.6,80);bg.push([[4,gy-30]].concat(bumps(4,296,gy-30,4,10)));
  return plain2(s,R,bg,sol,gy,0,true);});

S('Beekeeper\'s smoker',['Calm Before the Lid','Puff of Pine Needles','Bellows and Tin','Smoke over the Hives','Gentle Persuasion'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,180,184),cx=RR(R,110,126),d=1,cw=RR(R,16,18),ch=RR(R,50,56),cb=gy-RR(R,40,46);
  s.push(steam(cx+2,cb-ch-20,RR(R,40,52),R()*6));s.push(steam(cx+8,cb-ch-18,RR(R,30,40),R()*6+2));
  var sp=[[cx-6,cb-ch-6],[cx+6,cb-ch-6],[cx+3,cb-ch-20],[cx-3,cb-ch-20]];LY(s,sol,sp,1.1,90);
  var lid=[[cx-cw,cb-ch],[cx+cw,cb-ch],[cx+cw*0.5,cb-ch-8],[cx-cw*0.5,cb-ch-8]];LY(s,sol,lid,1.4,0);
  var bel=[[cx-cw-2,cb-ch*0.75],[cx-cw-30,cb-ch*0.62],[cx-cw-36,cb-ch*0.2],[cx-cw-2,cb-8]];LY(s,sol,[[cx-cw-30,cb-ch*0.62],[cx-cw-44,cb-ch*0.7],[cx-cw-48,cb-ch*0.15],[cx-cw-36,cb-ch*0.2]],1.6,90);
  LY(s,sol,bel,0);s.push(zz(cx-cw-28,cx-cw-4,cb-ch*0.62,cb-ch*0.2,4).map(function(p,i){return [p[0],p[1]];}));
  var C=RP(cx-cw,cb-ch,cx+cw,cb);LY(s,sol,C,0);clipIn(s,[rows(cx-cw,cx+cw,cb-ch+4,cb-2,4)],C);sideShade(s,C,0.3,1.6,80,false);
  var st=RP(cx-40,cb,cx+40,cb+4);LY(s,sol,st,0);
  var hx=cx+RR(R,90,100),hw=RR(R,34,38);var roof=[[hx-hw-6,cb-74],[hx+hw+6,cb-74],[hx+hw+6,cb-66],[hx-hw-6,cb-66]];LY(s,sol,roof,1.4,0);
  for(var k=0;k<3;k++){var y0=cb-66+k*22,P=RP(hx-hw,y0,hx+hw,y0+22);LY(s,sol,P,0);s.push([[hx-hw+6,y0+5],[hx+hw-6,y0+5]]);}s.push([[hx-12,cb-2],[hx+12,cb-2]]);
  clipIn(s,hatch(RP(hx-hw,cb-66,hx+hw,cb),2.6,90),RP(hx+hw*0.4,cb-66,hx+hw,cb));LY(s,sol,RP(hx-hw-4,cb,hx+hw+4,cb+4),0);
  [cx-34,cx+34,hx-hw,hx+hw].forEach(function(x){var P=RP(x-2.5,cb+4,x+2.5,gy);LY(s,sol,P,1,90);});
  for(var f=0;f<RI(R,4,6);f++){var fx=RR(R,10,290),fh=RR(R,20,34);if(Math.abs(fx-cx)<50||Math.abs(fx-hx)<45)continue;bg.push([[fx,gy],[fx,gy-fh]]);bg.push(scallop(fx,gy-fh-4,4,4,6,0.3));}
  return plain2(s,R,bg,sol,gy,RR(R,14,22));});

S('Potting bench',['Spring Starts Here','Seedlings in Rows','Terracotta Stack','Soil Under the Nails','Saturday Morning Pots'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,182,186),cx=RR(R,140,156),bw=RR(R,84,90),tt=gy-RR(R,60,64),st=tt-RR(R,44,50);
  for(var i=0;i<3;i++){var px=cx-bw+22+i*RR(R,26,30),P=potT(s,sol,px,tt,9,16);sprout(s,sol,px,tt-16,RR(R,6,10),R);}
  var sx=cx+bw-36;for(var j=0;j<RI(R,3,4);j++){LY(s,sol,EP(sx,tt-20-j*5,13,3),0);}potT(s,sol,sx,tt,12,20);
  var tw=[[cx+6,tt-2],[cx+30,tt-4],[cx+32,tt-1],[cx+8,tt]];LY(s,sol,tw,1,0);LY(s,sol,lens([cx-4,tt-1],[cx+8,tt-2],3),1,0);
  var top=RP(cx-bw,tt,cx+bw,tt+6);LY(s,sol,top,0);s.push(zz(cx-bw+4,cx+bw-4,tt,tt+6,RR(R,12,16)));
  for(var k=0;k<RI(R,3,4);k++){var px2=cx-bw+18+k*28;potT(s,sol,px2,st,7,12);}
  var sh=RP(cx-bw+6,st,cx+bw-6,st+4);LY(s,sol,sh,1.2,0);
  var bag=[[cx-bw+30,gy],[cx-bw+26,gy-34],[cx-bw+60,gy-38],[cx-bw+62,gy]];LY(s,sol,bag,0);clipIn(s,hatch(bag,2.2,30),bag,[RP(cx-bw+32,gy-26,cx-bw+56,gy-14)]);s.push(rect(cx-bw+32,gy-26,cx-bw+56,gy-14));
  var low=RP(cx-bw+4,gy-20,cx+bw-4,gy-16);LY(s,sol,low,0);
  [cx-bw+4,cx+bw-10].forEach(function(x){LY(s,sol,RP(x,tt+6,x+6,gy),1.4,90);LY(s,sol,RP(x,st+4,x+6,tt),1.4,90);});
  bg.push(comb(4,296,gy-2,RR(R,70,80),RR(R,10,12)));bg.push([[4,gy-60],[296,gy-60]]);bg.push([[4,gy-20],[296,gy-20]]);
  return plain2(s,R,bg,sol,gy,RR(R,10,16),true);});

// ---- batch 23 chunk C: ships, places, landscapes, a quilt ----
function sailQ(s,sol,x0,x1,y0,y1,bel,g){var P=[[x0,y0],[x1,y0]].concat(quad([x1,y1],[(x0+x1)/2,y1+bel],[x0,y1],10).map(function(p){return p;})).slice(0);P=[[x0,y0],[x1,y0],[x1+bel*0.3,y1]].concat(quad([x1+bel*0.3,y1],[(x0+x1)/2,y1+bel],[x0-bel*0.3,y1],10).slice(1));LY(s,sol,P,0);s.push([[x0+(x1-x0)*0.33,y0],[x0+(x1-x0)*0.33,y1+bel*0.7]]);s.push([[x0+(x1-x0)*0.66,y0],[x0+(x1-x0)*0.66,y1+bel*0.7]]);if(g)clipIn(s,hatch(P,g,80),P);return P;}

S('Galleon',['Three Masts Running','Under Full Canvas','Castle at the Stern','Westward with Cargo','Gunports Closed'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,140,146),cx=RR(R,140,156),hl=RR(R,82,88),d=sgn(R),mx=[cx-d*48,cx+d*2,cx+d*48],mh=[86,104,80];
  var fl=mx.map(function(x,i){return wy-24-mh[i];});
  mx.forEach(function(x,i){var t=fl[i],fh=i===1?10:8;s.push([[x,t],[x,t-8]]);var F=[[x,t-8],[x+d*fh*1.6,t-6],[x,t-3]];LY(s,sol,F,1,0);});
  mx.forEach(function(x,i){var t=fl[i],sw=i===1?30:24;sailQ(s,sol,x-sw*0.75,x+sw*0.75,t+8,t+30,7,i===1?2.2:0);sailQ(s,sol,x-sw,x+sw,t+36,t+66,9,i===1?0:2.4);s.push([[x-sw*0.75,t+8],[x+sw*0.75,t+8]]);s.push([[x-sw-3,t+36],[x+sw+3,t+36]]);});
  var bs=[[cx+d*hl,wy-28],[cx+d*(hl+40),wy-44]];s.push(bs);var jib=[[cx+d*(hl+36),wy-42],[mx[2]+d*2,fl[2]+12],[mx[2]+d*4,wy-30]];LY(s,sol,jib,0);
  mx.forEach(function(x,i){LS(s,sol,[[x,fl[i]],[x,wy-24]]);s.push([[x,fl[i]+6],[x-d*24,wy-26]]);s.push([[x,fl[i]+6],[x+d*24,wy-26]]);});
  var hull=[[cx-d*hl,wy-56],[cx-d*(hl-22),wy-56],[cx-d*(hl-26),wy-34],[cx+d*(hl-8),wy-30],[cx+d*(hl+6),wy-38],[cx+d*hl,wy-22],[cx+d*(hl-20),wy+4],[cx-d*(hl-14),wy+4],[cx-d*(hl+4),wy-20]];
  LY(s,sol,hull,0);clipIn(s,[rows(cx-hl-10,cx+hl+10,wy-20,wy+3,3.2)],hull);s.push([[cx-d*(hl-26),wy-26],[cx+d*(hl-4),wy-24]]);
  for(var g=0;g<9;g++){var gx=cx-d*(hl-34)+d*g*((2*hl-50)/9);LY(s,sol,RP(gx-2.5,wy-21,gx+2.5,wy-16),0.8,0);}
  for(var w=0;w<3;w++){var wx=cx-d*(hl-6-w*7);s.push(rect(Math.min(wx-2,wx+2),wy-50,Math.max(wx-2,wx+2),wy-42));}
  s.push(comb(Math.min(cx-d*(hl-26),cx+d*(hl-8)),Math.max(cx-d*(hl-26),cx+d*(hl-8)),wy-32,4,4));
  return seaSky(s,R,bg,sol,wy-RR(R,22,30));});

S('Ice yacht',['Blades on Black Ice','Faster Than the Wind','Frozen Lake Racing','Three Runners Singing','Out on the Hard Water'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,166),cx=RR(R,140,158),d=sgn(R),mh=RR(R,104,112),mx=cx+d*RR(R,6,12);
  var sail=[[mx-d*3,gy-14],[mx-d*3,gy-14-mh],[mx-d*58,gy-20]];var sp=[[mx-d*3,gy-14-mh]].concat(quad([mx-d*3,gy-14-mh],[mx-d*40,gy-60],[mx-d*58,gy-20],12).slice(1)).concat([[mx-d*3,gy-20]]);LY(s,sol,sp,0);
  for(var b=1;b<4;b++){var y=gy-14-mh*b/4;s.push([[mx-d*3,y],[mx-d*(3+50*(1-b/4)*0.9),y+8]]);}
  s.push([[mx,gy-14],[mx,gy-14-mh-6]]);s.push([[mx,gy-14-mh],[cx+d*70,gy-6]]);s.push([[mx,gy-14-mh],[cx-d*40,gy-4]]);s.push([[mx-d*3,gy-20],[mx-d*62,gy-20]]);
  var ck=[[cx-d*44,gy-12],[cx-d*20,gy-12],[cx-d*16,gy-4],[cx-d*48,gy-4]];LY(s,sol,ck,1.6,0);
  var kn=[[cx-d*62,gy-6],[cx+d*68,gy-6],[cx+d*72,gy-3],[cx-d*62,gy-3]];LY(s,sol,kn,0);var cp=[[cx-d*10,gy-6],[cx+d*24,gy+4],[cx-d*24,gy+6]];
  s.push([[cx+d*20,gy-4],[cx+d*30,gy+8]]);s.push([[cx+d*20,gy-4],[cx-d*14,gy+10]]);var pl=[[cx+d*30,gy+8],[cx-d*14,gy+10]];s.push(pl);
  [[cx+d*70,gy-3],[cx+d*30,gy+8],[cx-d*14,gy+10]].forEach(function(p){LY(s,sol,[[p[0]-8,p[1]+3],[p[0]+8,p[1]+3],[p[0]+10,p[1]+5],[p[0]-10,p[1]+5]],0);s.push([p,[p[0],p[1]+3]]);});
  var ip=[],dd=1,yy=gy+4,gg=2.2;while(yy<195){if(dd>0)ip.push([4,yy],[296,yy]);else ip.push([296,yy],[4,yy]);dd=-dd;gg*=1.22;yy+=gg;}bg.push([[4,gy-8],[4,gy+4]].concat(ip));
  for(var c=0;c<3;c++){var x=RR(R,10,280),y=RR(R,gy+6,190);bg.push([[x,y],[x+RR(R,8,16),y+RR(R,-4,4)],[x+RR(R,16,30),y+RR(R,-3,6)]]);}
  bg.push([[4,gy-8],[296,gy-8]]);for(var p=0;p<RI(R,4,6);p++){conifer(bg,RR(R,10,290),gy-8,RR(R,14,24),RR(R,4,6));}
  hills(bg,R,gy-10,RR(R,22,32),5);return fin2(s,R,bg,sol,gy-12);});

S('Dredger',['Bucket Chain Turning','Clearing the Channel','Mud from the Riverbed','Working the Fairway','Slow Ladder of Buckets'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,140,146),cx=RR(R,136,152),d=sgn(R),hl=RR(R,76,82);
  var top=[cx+d*16,wy-62],bot=[cx-d*(hl+22),wy+30];var dx=bot[0]-top[0],dy=bot[1]-top[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy,ny=ux;
  for(var i=0;i<12;i++){var t=0.04+i*0.08,p=[top[0]+dx*t+nx*7,top[1]+dy*t+ny*7];if(p[1]>wy+28)continue;var B=[[p[0],p[1]],[p[0]+ux*7,p[1]+uy*7],[p[0]+ux*7+nx*6,p[1]+uy*7+ny*6],[p[0]+nx*5,p[1]+ny*5]];LY(s,sol,B,1.2,30);}
  var lad=[[top[0]+nx*4,top[1]+ny*4],[bot[0]+nx*4,bot[1]+ny*4],[bot[0]-nx*4,bot[1]-ny*4],[top[0]-nx*4,top[1]-ny*4]];LY(s,sol,lad,0);var zl=[];for(var t2=0;t2<=1;t2+=0.05)zl.push(lerp(lad[3],lad[2],t2),lerp(lad[0],lad[1],t2+0.025));s.push(zl);
  LY(s,sol,EP(top[0],top[1],6,6),1,0);LY(s,sol,EP(bot[0],bot[1],5,5),0);
  var gn=[[top[0]-10,top[1]-8],[top[0]+10,top[1]-8],[top[0]+12,wy-22],[top[0]-12,wy-22]];LY(s,sol,gn,0);s.push(zz(top[0]-10,top[0]+10,top[1]-6,wy-24,5));
  var cab=RP(cx+d*30,wy-48,cx+d*66,wy-22);var cb=[[Math.min(cab[0][0],cab[1][0]),wy-48],[Math.max(cab[0][0],cab[1][0]),wy-48],[Math.max(cab[0][0],cab[1][0]),wy-22],[Math.min(cab[0][0],cab[1][0]),wy-22]];
  var cx0=cb[0][0];[0,1,2].forEach(function(k){var W=RP(cx0+4+k*11,wy-44,cx0+11+k*11,wy-36);LY(s,sol,W,1,45);});LY(s,sol,cb,0);LY(s,sol,[[cx0-4,wy-48],[cx0+40,wy-48],[cx0+36,wy-54],[cx0,wy-54]],1.4,0);
  var fn=RP(cx0+24,wy-70,cx0+32,wy-54);LY(s,sol,fn,1.4,90);s.push(steam(cx0+28,wy-72,24,R()*6));
  var hull=[[cx-hl,wy-22],[cx+hl,wy-22],[cx+hl-8,wy+6],[cx-hl+8,wy+6]];LY(s,sol,hull,0);clipIn(s,[rows(cx-hl,cx+hl,wy-19,wy+5,3)],hull);
  var ch=[[cx+d*(hl-4),wy-22],[cx+d*(hl+30),wy-30],[cx+d*(hl+40),wy+2]];LY(s,sol,[[cx+d*(hl+26),wy-34],[cx+d*(hl+44),wy-34],[cx+d*(hl+40),wy-22],[cx+d*(hl+30),wy-22]],1.4,0);s.push([[cx+d*(hl-6),wy-22],[cx+d*(hl+30),wy-34]]);
  var sc=cx-d*RR(R,110,124),bar=[[sc-26,wy-14],[sc+26,wy-14],[sc+22,wy+4],[sc-22,wy+4]];LY(s,sol,bar,0);var mud=[[sc-24,wy-14]].concat(bumps(sc-24,sc+24,wy-14,5,8).slice(1));LY(s,sol,mud.concat([[sc+24,wy-14]]),1.6,30);
  return seaSky(s,R,bg,sol,wy-RR(R,30,40));});

S('Dry dock with a ship',['Hull Out of Water','Painting the Keel','Shored Up and Waiting','Between the Dock Walls','Propeller in the Air'],function(R){
  var s=[],sol=[],bg=[],fl=RR(R,170,176),cx=RR(R,142,156),d=sgn(R),hl=RR(R,90,98),kb=fl-8,hh=RR(R,44,50);
  for(var k=0;k<5;k++){var kx=cx-hl+30+k*((2*hl-60)/4);LY(s,sol,RP(kx-6,kb,kx+6,fl),1.4,0);}
  var pr=[cx-d*(hl-6),kb-12];LY(s,sol,EP(pr[0],pr[1],2.5,2.5),0.8,0);[[0,-12],[0,12]].forEach(function(o){LY(s,sol,EP(pr[0],pr[1]+o[1]*0.6,3,7),1,0);});
  var rd=[[cx-d*(hl+2),kb-30],[cx-d*(hl+8),kb-30],[cx-d*(hl+8),kb-6],[cx-d*(hl+2),kb-2]];LY(s,sol,rd,1.2,90);
  var hull=[[cx-d*hl,kb-hh],[cx+d*(hl+14),kb-hh-6],[cx+d*(hl+2),kb-hh*0.4],[cx+d*(hl-14),kb],[cx-d*(hl-16),kb],[cx-d*(hl-2),kb-18],[cx-d*hl,kb-24]];LY(s,sol,hull,0);
  var wl=kb-hh*0.45;clipIn(s,hatch(hull,1.8,90),RP(cx-hl-20,wl,cx+hl+20,kb+2));s.push([[cx-d*hl,wl],[cx+d*(hl+4),wl-4]]);s.push([[cx-d*hl,kb-hh+6],[cx+d*(hl+12),kb-hh]]);
  for(var p=0;p<6;p++){var px=cx-d*(hl-20)+d*p*28;LY(s,sol,EP(px,kb-hh+12,2,2),0.6,0);}
  var sup=[[cx-d*(hl-30),kb-hh-2],[cx-d*(hl-30),kb-hh-30],[cx+d*(hl-50),kb-hh-30],[cx+d*(hl-50),kb-hh-3]];LY(s,sol,sup,0);for(var w=0;w<5;w++){var wx=cx-d*(hl-40)+d*w*22;s.push(rect(Math.min(wx,wx+d*10),kb-hh-24,Math.max(wx,wx+d*10),kb-hh-16));}
  var fu=[cx+d*(hl-70),kb-hh-30];LY(s,sol,RP(fu[0]-7,fu[1]-24,fu[0]+7,fu[1]),1.4,90);LY(s,sol,RP(fu[0]-9,fu[1]-28,fu[0]+9,fu[1]-24),0);
  
  var wL=[[4,60],[24,60],[24,76],[36,76],[36,96],[48,96],[48,fl],[4,fl]],wR=wL.map(function(p){return [300-p[0],p[1]];});LY(s,sol,wL,0);LY(s,sol,wR,0);clipIn(s,hatch(wL,3,60),wL);clipIn(s,hatch(wR,3,-60),wR);
  var cr=300-RR(R,22,30);LY(s,sol,[[cr-3,60],[cr-3,12],[cr+3,12],[cr+3,60]],0);s.push([[cr,14],[cr-70,24],[cr-70,40]]);s.push([[cr-60,22],[cr-60,14],[cr,14]]);
  bg.push(rows(48,252,fl+4,195,RR(R,5,6)));bg.push([[48,fl],[252,fl]]);return fin2(s,R,bg,sol,fl-1);});

S('Suspension bridge',['Cables in the Fog','Towers Over the Strait','Evening Commute','Hung from Two Towers','Span Across the Water'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,150,156),dk=wy-RR(R,30,36),t1=RR(R,70,84),t2=300-t1+RR(R,-6,6),th=RR(R,104,112),tt=dk-th+30;
  [t1,t2].forEach(function(tx){var T=[[tx-7,wy+2],[tx-5,tt],[tx+5,tt],[tx+7,wy+2]];LY(s,sol,T,0);[tt+20,tt+48,dk-6].forEach(function(y){s.push([[tx-6,y],[tx+6,y]]);});clipIn(s,hatch(T,1.6,90),RP(tx,tt,tx+8,wy+2));s.push(rect(tx-3,tt+4,tx+3,tt+16));s.push(rect(tx-3,tt+26,tx+3,tt+44));});
  function cab(x){if(x<t1)return tt+(dk-6-tt)*Math.pow((t1-x)/(t1-4),0.9);if(x>t2)return tt+(dk-6-tt)*Math.pow((x-t2)/(296-t2),0.9);var m=(t1+t2)/2,h=(t2-t1)/2;return dk-8-(dk-8-tt)*Math.pow((x-m)/h,2);}
  var C=[];for(var x=4;x<=296;x+=3)C.push([x,cab(x)]);LS(s,sol,C);var hg=[],dd=1;for(var x2=8;x2<292;x2+=RR(R,5.5,6.5)){if(Math.abs(x2-t1)<8||Math.abs(x2-t2)<8)continue;var y=cab(x2);if(dd>0)hg.push([x2,dk],[x2,y]);else hg.push([x2,y],[x2,dk]);dd=-dd;}behind(s,[hg],sol);
  var D=RP(4,dk,296,dk+6);LY(s,sol,D,0);s.push(zz(6,294,dk,dk+6,RR(R,7,9)));
  for(var k=0;k<RI(R,2,3);k++){var bx=RR(R,30,270),bw=RR(R,6,10),cy2=dk-4;if(Math.abs(bx-t1)<14||Math.abs(bx-t2)<14)continue;LY(s,sol,rrect(bx-bw,cy2-3,bx+bw,cy2,1),1,0);}
  [[RR(R,20,60)],[RR(R,240,280)]].forEach(function(h){var hx=h[0];});
  var hl=[];bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+4,194,RR(R,5,6),1.1)));hills(bg,R,wy-2,RR(R,22,36),5);
  var sb=RR(R,110,190);bg.push(lens([sb-24,wy+10],[sb+24,wy+10],3));bg.push([[sb,wy+7],[sb,wy-6],[sb+12,wy+6]]);
  return fin2(s,R,bg,sol,wy-1);});

S('Bus shelter in the rain',['Waiting for the Number Nine','Rain on the Roof','Puddles at the Kerb','Late Again','Grey Afternoon Stop'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174),cx=RR(R,130,150),sw=RR(R,62,70),sh=RR(R,74,80),rt=gy-sh;
  var sg=[cx+sw+RR(R,30,40),gy];LY(s,sol,RP(sg[0]-10,rt-6,sg[0]+10,rt+10),0);s.push(EP(sg[0],rt+2,6,5).concat([[sg[0]+6,rt+2]]));LY(s,sol,RP(sg[0]-1.5,rt+10,sg[0]+1.5,gy),1,90);
  var bench=RP(cx-sw+12,gy-26,cx+sw-12,gy-22);LY(s,sol,bench,1.2,0);[cx-sw+18,cx+sw-18].forEach(function(x){s.push([[x,gy-22],[x,gy]]);});
  var tb=RP(cx-sw+8,rt+16,cx-sw+30,rt+44);LY(s,sol,tb,0);s.push(rows(cx-sw+11,cx-sw+27,rt+20,rt+40,3));
  var roof=[[cx-sw-8,rt],[cx+sw+8,rt-6],[cx+sw+8,rt],[cx-sw-8,rt+6]];LY(s,sol,roof,1.4,0);
  [cx-sw,cx,cx+sw].forEach(function(x){LY(s,sol,RP(x-2,rt+4,x+2,gy),1,90);});
  var back=RP(cx-sw,rt+4,cx+sw,gy-6);s.push([[cx-sw,gy-6],[cx+sw,gy-6]]);s.push([[cx-sw,rt+10],[cx+sw,rt+10]]);
  for(var p=0;p<RI(R,4,6);p++){var px=RR(R,20,280),py=RR(R,gy+8,190),pw=RR(R,14,26);var E=EP(px,py,pw,pw*0.2);bg.push(poly(E));bg.push(arc(px,py,pw*0.5,pw*0.1,0,PI));}
  bg.push([[4,gy],[296,gy]]);bg.push([[4,gy+5],[296,gy+5]]);bg.push(rows(4,296,gy+12,195,RR(R,8,10)));
  var fac=[];var fx=4;while(fx<296){var fw=RR(R,40,60),fh=RR(R,60,90);fac.push([[fx,gy],[fx,gy-fh],[Math.min(296,fx+fw),gy-fh],[Math.min(296,fx+fw),gy]]);for(var wx=fx+8;wx<fx+fw-10;wx+=14)fac.push(rect(wx,gy-fh+10,wx+7,gy-fh+22));fx+=fw;}A(bg,fac);
  var rs=hatch([[4,4],[296,4],[296,196],[4,196]],RR(R,8,9.5),RR(R,72,78));behind(s,bg,sol);behind(s,rs,sol);return s;});

S('Lychgate',['Gate to the Churchyard','Under the Old Yew','Path Through the Gate','Moss on the Tiles','A Pause at the Gate'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,174,180),cx=RR(R,140,156),gw=RR(R,36,40),ph=RR(R,46,52),rt=gy-ph;
  var gt=RP(cx-gw+6,gy-30,cx+gw-6,gy);s.push([[cx,gy-30],[cx,gy]]);LY(s,sol,gt,0);s.push(zz(cx-gw+8,cx+gw-8,gy-28,gy-2,4));s.push([[cx-gw+6,gy-20],[cx+gw-6,gy-20]]);
  [cx-gw,cx+gw].forEach(function(x){LY(s,sol,RP(x-3,rt,x+3,gy),1.4,90);});s.push([[cx-gw,rt+8],[cx-gw+10,rt]]);s.push([[cx+gw,rt+8],[cx+gw-10,rt]]);
  var roof=[[cx-gw-18,rt],[cx,rt-RR(R,40,46)],[cx+gw+18,rt]];LY(s,sol,roof,0);clipIn(s,[scallopRows(cx-gw-20,cx+gw+20,rt-44,rt,6,4.5)],roof);
  var tie=RP(cx-gw-4,rt,cx+gw+4,rt+4);LY(s,sol,tie,1,0);crossT(s,cx,rt-RR(R,40,46),10);
  [[cx-gw-4,cx-gw-110],[cx+gw+4,cx+gw+110]].forEach(function(w){var x0=Math.min(w[0],w[1]),x1=Math.max(w[0],w[1]),P=RP(x0,gy-26,x1,gy);LY(s,sol,P,0);clipIn(s,[brickS(x0,gy-26,x1,gy,RR(R,10,13),6.5)],P);s.push(bumps(x0,x1,gy-26,2.5,6));});
  var p=[[cx-14,gy],[cx+14,gy],[cx+40,196],[cx-40,196]];LY(s,sol,p,0);clipIn(s,[rows(cx-40,cx+40,gy+4,196,RR(R,5,6))],p);
  var yx=cx+sgn(R)*RR(R,84,100),Y=scallop(yx,gy-60,RR(R,30,36),RR(R,36,42),RI(R,9,12),0.08);Y.pop();LY(s,sol,Y,2.4,RR(R,60,80));
  var ch=cx-sgn(R)*RR(R,96,110);var tw=[[ch-14,gy-26],[ch-14,gy-84],[ch,gy-100],[ch+14,gy-84],[ch+14,gy-26]];behind(s,[poly(tw)],sol);sol.push(tw);
  for(var g=0;g<RI(R,2,3);g++){var gx=RR(R,20,280);if(Math.abs(gx-cx)<60)continue;bg.push(archP(gx,gy-26,5,10));}
  bg.push(tufts(4,296,gy,4,R));bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+6,195,RR(R,7,9)));hills(bg,R,gy-28,RR(R,16,24),5);return fin2(s,R,bg,sol,gy-30);});

S('Triumphal arch',['Victory in Stone','The Great Arch','Columns and Reliefs','Morning on the Square','Under the Attic Frieze'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),cx=150+RR(R,-6,6),aw=RR(R,74,80),ah=RR(R,122,128),at=gy-ah,ow=RR(R,22,26),oh=RR(R,74,80);
  var op=[[cx-ow,gy],[cx-ow,gy-oh+ow]].concat(arc(cx,gy-oh+ow,ow,ow,PI,TAU).slice(1)).concat([[cx+ow,gy]]);
  var fr=[[4,gy],[296,gy]];
  var A1=RP(cx-aw,at,cx+aw,gy);var att=RP(cx-aw-4,at,cx+aw+4,at+26);LY(s,sol,att,0);s.push(rect(cx-aw+10,at+6,cx+aw-10,at+20));s.push(rows(cx-aw+16,cx+aw-16,at+10,at+16,3));
  var cor=RP(cx-aw-8,at+26,cx+aw+8,at+32);LY(s,sol,cor,1.4,0);s.push(comb(cx-aw-6,cx+aw+6,at+34,3,4));
  [-1,1].forEach(function(sd){var rx=cx+sd*(ow+aw)/2+sd*2;var rp=RP(rx-14,at+44,rx+14,at+70);LY(s,sol,rp,0);clipIn(s,hatch(rp,2,sd*45),rp,[EP(rx,at+57,7,9)]);s.push(EP(rx,at+57,7,9).concat([[rx+7,at+57]]));
    [cx+sd*(ow+6),cx+sd*(aw-6)].forEach(function(x){var C=RP(x-4,at+36,x+4,gy-12);LY(s,sol,C,0);s.push(zz(x-3,x+3,at+38,gy-14,2));LY(s,sol,RP(x-6,gy-12,x+6,gy-6),0);LY(s,sol,RP(x-6,at+32,x+6,at+38),0);});
    var nich=archP(rx,gy-14,9,30);LY(s,sol,nich,1.6,90);});
  LY(s,sol,op,0);s.push(arc(cx,gy-oh+ow,ow+5,ow+5,PI,TAU));clipIn(s,[rows(cx-ow,cx+ow,gy-oh+4,gy-2,RR(R,4,5))],op);
  LY(s,sol,A1,0);clipIn(s,[brickS(cx-aw,at+32,cx+aw,gy,RR(R,16,20),RR(R,8,9))],A1);
  LY(s,sol,RP(cx-aw-6,gy-6,cx+aw+6,gy),1.6,0);
  cobbles(bg,R,gy,sol);bg.push([[4,gy],[296,gy]]);
  for(var t=0;t<2;t++){var tx=t?RR(R,250,285):RR(R,15,50);treeR(bg,R,tx,gy,RR(R,14,18),2.6);}
  return fin2(s,R,bg,sol,gy-2);});

S('Fruit stall',['Market Morning','Pyramids of Oranges','Striped Awning','Weighed by Hand','Crates on the Cobbles'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,182),cx=RR(R,140,156),sw=RR(R,82,90),ct=gy-RR(R,52,58),aw=ct-RR(R,58,64);
  var sx=cx+sw-30,sc=[sx,ct-24];LY(s,sol,EP(sx,ct-30,14,3),0);s.push([[sx,ct-30],[sx,ct-14]]);LY(s,sol,RP(sx-10,ct-14,sx+10,ct),0);LY(s,sol,EP(sx,ct-8,6,6),0.8,0);
  var crates=[[cx-sw+8,cx-sw+56],[cx-sw+60,cx-sw+108],[cx-sw+112,cx+sw-46]];crates.forEach(function(c,i){var x0=c[0],x1=c[1],r=RR(R,4.6,5.6),n=Math.floor((x1-x0-4)/(2*r));
    for(var row=0;row<3;row++){var m=n-row;for(var j=0;j<m;j++){var fx=x0+4+r+row*r+j*2*r,fy=ct-10-r-row*r*1.7;if(i===1){LY(s,sol,EP(fx,fy,r,r*1.2),0);s.push([[fx,fy-r*1.2],[fx+1,fy-r*1.2-2]]);}else{LY(s,sol,EP(fx,fy,r,r),i===2?0:0);if(i===0)s.push(arc(fx,fy,r*0.5,r*0.5,PI*1.1,PI*1.6));else s.push([[fx-1,fy-r],[fx+1,fy-r-2]]);}}}
    var C=[[x0,ct-10],[x1,ct-14],[x1,ct],[x0,ct]];LY(s,sol,C,0);s.push(zz(x0+2,x1-2,ct-10,ct-1,RR(R,6,8)));});
  var tb=RP(cx-sw,ct,cx+sw,ct+6);LY(s,sol,tb,1.4,0);var fr=RP(cx-sw+4,ct+6,cx+sw-4,gy);LY(s,sol,fr,0);s.push(zz(cx-sw+6,cx+sw-6,ct+8,gy-2,RR(R,8,10)));
  for(var k=0;k<2;k++){var bx=cx+(k?1:-1)*RR(R,30,60),bw=12;LY(s,sol,[[bx-bw,gy],[bx-bw,gy-16],[bx+bw,gy-16],[bx+bw,gy]],0);for(var q=0;q<3;q++)LY(s,sol,EP(bx-8+q*8,gy-19,4,4),0);}
  var aww=[[cx-sw-8,aw],[cx+sw+8,aw],[cx+sw+12,aw+16]].concat(scallopOutline([[cx+sw+12,aw+16],[cx-sw-12,aw+16]].concat([])).length?[]:[]);
  var ed=[];for(var x=cx+sw+12;x>=cx-sw-12;x-=8)ed.push.apply(ed,arc(x-4,aw+16,4,4,0,PI));var AW=[[cx-sw-8,aw],[cx+sw+8,aw],[cx+sw+12,aw+16]].concat(ed).concat([[cx-sw-12,aw+16]]);LY(s,sol,AW,0);
  var st=[];for(var xx=cx-sw-8,i2=0;xx<cx+sw+8;xx+=10,i2++){if(i2%2)continue;st.push(RP(xx,aw,xx+10,aw+16));}st.forEach(function(P){clipIn(s,hatch(P,1.8,90),AW);});
  [cx-sw,cx+sw].forEach(function(x){LY(s,sol,RP(x-2,aw+16,x+2,gy),1,90);});
  cobbles(bg,R,gy,sol);return fin2(s,R,bg,sol,gy-2);});

S('Weather station',['Cups in the Wind','Readings at Nine','The White Louvred Box','Rain Gauge and Vane','Out in the Paddock'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),cx=RR(R,104,120),mx=cx+RR(R,86,100),mt=gy-RR(R,120,128);
  for(var c=0;c<3;c++){var a=c*TAU/3+R(),p=[mx+16*Math.cos(a),mt+6*Math.sin(a)];s.push([[mx,mt],p]);LY(s,sol,arc(p[0],p[1],4,4,a+PI*0.5,a+PI*1.5),1,0);}
  var vt=mt+16;s.push([[mx,vt],[mx+22,vt]]);LY(s,sol,[[mx+22,vt-6],[mx+32,vt],[mx+22,vt+6]],1.2,0);LY(s,sol,[[mx-14,vt-5],[mx-6,vt],[mx-14,vt+5],[mx-11,vt]],0);s.push([[mx-14,vt],[mx,vt]]);
  LY(s,sol,RP(mx-1.5,mt,mx+1.5,gy),0);[[-1],[1]].forEach(function(l){s.push([[mx,gy-60],[mx+l[0]*30,gy]]);});
  var sp=[[mx-22,gy-56],[mx-4,gy-70],[mx-4,gy-60],[mx-22,gy-46]];LY(s,sol,sp,0);clipIn(s,hatch(sp,2,0).concat(hatch(sp,4,90)),sp);
  var bw=RR(R,26,30),bt=gy-RR(R,70,76),bb=bt+RR(R,34,38);var rf=[[cx-bw-4,bt],[cx,bt-8],[cx+bw+4,bt]];LY(s,sol,rf,1.4,0);
  var box=RP(cx-bw,bt,cx+bw,bb);LY(s,sol,box,0);s.push([[cx,bt],[cx,bb]]);[cx-bw,cx].forEach(function(x0){var P=RP(x0+3,bt+3,x0+bw-3,bb-3);s.push(poly(P));var ch=[];for(var y=bt+5;y<bb-4;y+=3)ch.push([x0+3,y],[x0+bw-3,y+2],[x0+3,y+2.5]);s.push(ch);});
  [cx-bw+3,cx+bw-3].forEach(function(x){LY(s,sol,RP(x-2,bb,x+2,gy),1,90);});s.push([[cx-bw+3,bb+20],[cx+bw-3,bb+20]]);s.push([[cx-bw+3,bb+24],[cx+bw-3,bb+20]]);
  var rg=cx-RR(R,56,66);cylS(s,sol,rg,gy,7,26,1.6,90);LY(s,sol,EP(rg,gy-28,9,3),0);
  bg.push(comb(4,296,gy-1,RR(R,16,20),RR(R,22,28)));bg.push([[4,gy-14],[296,gy-14]]);bg.push([[4,gy-8],[296,gy-8]]);
  return plain2(s,R,bg,sol,gy,RR(R,16,24),true);});

S('Stile in a hedgerow',['The Footpath Goes On','Step Over, Mind the Mud','Gap in the Hawthorn','Field Edge Crossing','Way Through to the Meadow'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,166),cx=RR(R,140,156);
  var sp=[cx+RR(R,58,70),gy];LY(s,sol,RP(sp[0]-2.5,gy-60,sp[0]+2.5,gy+10),1.2,90);var ar=[[sp[0],gy-58],[sp[0]+30,gy-56],[sp[0]+36,gy-51],[sp[0]+30,gy-46],[sp[0],gy-48]];LY(s,sol,ar,0);s.push([[sp[0]+4,gy-52],[sp[0]+26,gy-51]]);
  var stp=RP(cx-22,gy-14,cx+22,gy-10);LY(s,sol,stp,1.2,0);[cx-18,cx+18].forEach(function(x){LY(s,sol,RP(x-2,gy-10,x+2,gy+8),1,90);});
  [cx-26,cx+26].forEach(function(x){LY(s,sol,RP(x-3,gy-50,x+3,gy+10),1.4,90);});[gy-44,gy-26].forEach(function(y){LY(s,sol,RP(cx-34,y,cx+34,y+4),1,0);});
  var path=[[cx-6,gy+10],[cx+6,gy+10],[cx+50,196],[cx-50,196]];LY(s,sol,path,0);clipIn(s,[rows(cx-50,cx+50,gy+14,196,RR(R,5,6))],path);
  [[4,cx-30],[cx+30,296]].forEach(function(h){var P=[[h[0],gy+12]],x=h[0];while(x<h[1]){var w=RR(R,10,16);P=P.concat(arc(Math.min(h[1],x+w/2),gy-36,w/2,RR(R,7,12),PI,TAU).slice(1));x+=w;}P.push([h[1],gy+12]);LY(s,sol,P,0);
    clipIn(s,hatch(P,RR(R,2.4,2.8),RR(R,50,70)),P);for(var b=0;b<RI(R,5,8);b++){var bx=RR(R,h[0]+6,h[1]-6),by=RR(R,gy-30,gy);if(bx<h[1]-4&&bx>h[0]+4)LY(s,sol,EP(bx,by,1.8,1.8),0);}});
  var ot=cx+sgn(R)*RR(R,90,120);treeR(bg,R,ot,gy-30,RR(R,20,26),2.4);
  bg.push([[4,gy-30],[296,gy-30]]);furrows(bg,R,gy-30,9,cx);hills(bg,R,gy-32,RR(R,14,22),5);return fin2(s,R,bg,sol,gy-33);});

S('Northern lights over a lake',['Green Curtains at Midnight','Sky on Fire, Lake Still','Arctic Night','Ribbons Over the Pines','The Long Polar Dark'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,128,134),sh=wy-RR(R,8,12);
  for(var k=0;k<RI(R,7,10);k++){var x=RR(R,8,292),b=wy-RR(R,0,3),h=RR(R,18,34),w=h*0.28;var P=[[x-w,b],[x,b-h],[x+w,b]];LY(s,sol,P,1.6,70);s.push([[x,b],[x,b+3]]);}
  var mt=peaks(s,R,sh,RR(R,38,52),RR(R,4,5));sol.push(mt);
  for(var b=0;b<RI(R,2,3);b++){var y0=RR(R,30,60)+b*16,amp=RR(R,10,18),ph=R()*6,wl=RR(R,80,140),hh=RR(R,26,46),x0=RR(R,4,40),x1=RR(R,250,296);
    var z=[],d=1;for(var x=x0;x<=x1;x+=RR(R,2.2,3)){var top=y0+amp*Math.sin(x/wl*TAU+ph),h=hh*(0.6+0.4*Math.sin(x/23+ph*2));if(d>0)z.push([x,top],[x,top+h]);else z.push([x,top+h],[x,top]);d=-d;}behind(s,[z],sol);
    var e=[];for(var x2=x0;x2<=x1;x2+=3)e.push([x2,y0+amp*Math.sin(x2/wl*TAU+ph)]);behind(s,[e],sol);}
  var rf=[];for(var y=wy+4;y<194;y+=RR(R,4,5)){var xs=4+R()*20;rf.push(wave(4,296,y,0.6,RR(R,30,60),R()*6));}behind(s,[[[4,wy],[296,wy]]],sol);behind(s,[serp(rf)],sol);
  return s;});

S('Mackerel sky over fields',['Rain by Tomorrow','Rippled Cloud','Scales Across the Sky','Harvest Under a Speckled Sky','Long Shadows, High Cloud'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,118,128),fx=RR(R,90,210);
  var fh=RR(R,170,250);var hx=fx+sgn(R)*RR(R,60,90);if(hx>40&&hx<260){var hb=gy+4,H=[[hx-14,hb],[hx-14,hb-12],[hx,hb-22],[hx+14,hb-12],[hx+14,hb]];LY(s,sol,H,0);s.push(rect(hx-4,hb-8,hx+4,hb));clipIn(s,hatch(H,1.6,90),RP(hx,hb-22,hx+14,hb));}
  for(var t=0;t<RI(R,4,6);t++){var tx=RR(R,10,290),tb=gy+RR(R,2,8);var P=scallop(tx,tb-10,RR(R,8,12),RR(R,7,10),8,0.12);P.pop();LY(s,sol,P,2.2,60);s.push([[tx,tb-2],[tx,tb+2]]);}
  var hd=[];for(var x=4;x<296;x+=RR(R,6,9))hd.push(x);var hg=[[4,gy+2]];hd.forEach(function(x){hg=hg.concat(arc(x+3,gy+2,3.5,3,PI,TAU).slice(1));});hg.push([296,gy+2]);LS(s,sol,hg);
  var f=[[4,gy+4],[296,gy+4]];s.push(f);var vx=fx;var fur=[],d=1;for(var i=0;i<=26;i++){var x0=-60+i*16;var a=[vx+(x0-vx)*0.06,gy+5],b=[x0,196];if(d>0)fur.push(a,b);else fur.push(b,a);d=-d;}clipIn(s,[fur],RP(4,gy+5,296,196));
  var ds=RR(R,150,175),dl=[[4,ds],[296,ds-RR(R,-12,12)]];s.push(dl);clipIn(s,hatch([[4,ds],[296,dl[1][1]],[296,196],[4,196]],RR(R,4,5),RR(R,-8,8)),RP(4,gy+5,296,196));
  var nr=Math.floor((gy-30)/8.5);for(var r=0;r<nr;r++){var y=10+r*8.5,w=RR(R,9,13)-r*0.3,h=RR(R,2.8,3.6);var x0=4+R()*w,row=[[4,y]];for(var x2=x0;x2+w<296;x2+=w*RR(R,0.9,1.2)){row=row.concat(arc(x2+w/2,y,w/2,h,PI,TAU).slice(1));}row.push([296,y]);behind(s,[r%2?row.reverse():row],sol);}
  return s;});

S('Estuary at low tide',['Channels in the Mud','Boats on Their Sides','Waiting for the Flood','Mudflat Silver','Where River Meets Sea'],function(R){
  var s=[],sol=[],bg=[],hz=RR(R,72,80);
  var c1=[];for(var i=0;i<=10;i++){var t=i/10;c1.push([60+t*200+18*Math.sin(t*7),hz+4+t*t*190]);}
  var ch=tube(curve([[RR(R,150,170),hz+2],[RR(R,120,140),hz+40],[RR(R,190,210),hz+80],[RR(R,90,120),196]],10),function(u){return 2+u*u*26;});
  var bx=RR(R,60,90),by=hz+RR(R,70,86);var hull=[[bx-26,by-6],[bx+22,by-14],[bx+26,by-4],[bx+14,by+6],[bx-20,by+6]];LY(s,sol,hull,0);clipIn(s,[rows(bx-30,bx+30,by-4,by+6,2.2)],hull);s.push([[bx,by-10],[bx-14,by-62]]);s.push([[bx-14,by-62],[bx+20,by-14]]);s.push([[bx-14,by-62],[bx-30,by-6]]);s.push([[bx+26,by-4],[bx+44,by+10],[bx+46,by+14]]);LY(s,sol,EP(bx+46,by+16,3,2),1,0);
  var b2=RR(R,220,250),y2=hz+RR(R,30,40);var H2=[[b2-14,y2-3],[b2+14,y2-5],[b2+10,y2+3],[b2-10,y2+3]];LY(s,sol,H2,1,0);s.push([[b2,y2-4],[b2+4,y2-30]]);
  for(var p=0;p<RI(R,5,7);p++){var t=0.15+p*0.13,q=ch.L[Math.floor(t*(ch.L.length-1))];LY(s,sol,RP(q[0]-1.5,q[1]-6-p*2,q[0]+1.5,q[1]+1),1,90);}
  LY(s,sol,ch.P,0);waterIn(s,R,ch.P,hz+3,196,RR(R,3.6,4.4));
  var c2=tube(curve([[RR(R,40,70),196],[RR(R,70,90),hz+90],[ch.L[Math.floor(ch.L.length*0.55)][0],ch.L[Math.floor(ch.L.length*0.55)][1]]],8),function(u){return 7-u*5;});LY(s,sol,c2.P,0);waterIn(s,R,c2.P,hz+40,196,4);
  var mud=RP(4,hz,296,196);var rp=[];for(var y=hz+4;y<196;y+=RR(R,3.5,5)*(1+(y-hz)/100)){rp.push(wave(4,296,y,0.6+(y-hz)/90,RR(R,30,50),R()*6));}behind(s,[serp(rp)],sol);
  var town=[];var tx=4;while(tx<296){var w=RR(R,8,16),h=RR(R,6,14);town.push([tx,hz],[tx,hz-h],[tx+w,hz-h]);tx+=w;}town.push([296,hz]);bg.push(town);var cs=RR(R,40,260);bg.push([[cs-3,hz-14],[cs-2,hz-34],[cs,hz-40],[cs+2,hz-34],[cs+3,hz-14]]);
  return fin2(s,R,bg,sol,hz-2);});

S('Mud pots',['Blup, Blup, Blup','Earth Simmering','Sulphur and Steam','Grey Porridge Pools','The Ground Breathes'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,96,104),bw=RR(R,150,156);
  var rail=[],ry=RR(R,168,174);LY(s,sol,RP(4,ry,296,ry+5),1.2,0);for(var x=14;x<296;x+=RR(R,44,52)){LY(s,sol,RP(x-2,ry-26,x+2,196),1.2,90);}LY(s,sol,RP(4,ry-28,296,ry-24),1.2,0);
  var pools=[[RR(R,80,110),gy+RR(R,34,44),RR(R,46,56),RR(R,14,18)],[RR(R,200,230),gy+RR(R,20,28),RR(R,32,40),RR(R,9,12)]];
  pools.forEach(function(p){var cx=p[0],cy=p[1],rx=p[2],ry2=p[3];
    for(var k=0;k<RI(R,4,6);k++){var bx=cx+RR(R,-rx*0.6,rx*0.6),by=cy+RR(R,-ry2*0.4,ry2*0.4),br=RR(R,3,6);if(sol.some(function(Q){return pip([bx,by],Q);}))continue;var B=[[bx-br,by]].concat(arc(bx,by,br,br*0.8,PI,TAU).slice(1));LY(s,sol,B,0);s.push(arc(bx-br*0.3,by-br*0.3,br*0.35,br*0.25,PI,TAU));
      if(R()<0.5)s.push([[bx,by-br*0.8],[bx-2,by-br*0.8-4],[bx+2,by-br*0.8-7]]);}
    for(var r=0.25;r<0.95;r+=RR(R,0.13,0.17)){s.push(EP(cx,cy,rx*r,ry2*r).concat([[cx+rx*r,cy]]));}
    var P=EP(cx,cy,rx,ry2);LY(s,sol,P,0);var rim=EP(cx,cy+2,rx+6,ry2+4);LY(s,sol,rim,0);clipIn(s,hatch(rim,1.6,70),rim,[P]);
    s.push(steam(cx-rx*0.3,cy-ry2,RR(R,30,46),R()*6));s.push(steam(cx+rx*0.2,cy-ry2,RR(R,24,40),R()*6));});
  var cr=[];for(var i=0;i<RI(R,10,14);i++){var x0=RR(R,8,292),y0=RR(R,gy+4,ry-30),pts=[[x0,y0]];for(var j=0;j<3;j++){var q=pts[pts.length-1];pts.push([q[0]+RR(R,-10,10),q[1]+RR(R,-4,6)]);}cr.push(pts);}behind(s,cr,sol);
  var gd=[];for(var y=gy+4;y<ry-26;y+=RR(R,6,8)*(1+(y-gy)/80))gd.push(wave(4,296,y,0.5,RR(R,30,60),R()*6));behind(s,[serp(gd)],sol);
  bg.push([[4,gy],[296,gy]]);hills(bg,R,gy-2,RR(R,26,36),4);for(var t=0;t<RI(R,3,5);t++)conifer(bg,RR(R,10,290),gy-1,RR(R,14,22),RR(R,4,6));return fin2(s,R,bg,sol,gy-2);});

S('Patchwork quilt on a bed',['Every Square a Story','Made from Old Shirts','Turned Down for Winter','Grandmother\'s Pattern','Nine Patch, Many Hours'],function(R){
  var s=[],sol=[],fy=RR(R,186,190),cx=RR(R,142,156),bw=RR(R,100,106),qt=RR(R,100,106),qb=fy-RR(R,22,26),hb=qt-RR(R,40,46);
  [cx-bw*0.45,cx+bw*0.45].forEach(function(px){var P=blob([[px-38,qt+6],[px-40,qt-12],[px,qt-18],[px+40,qt-12],[px+38,qt+6]],5);LY(s,sol,P,0);s.push(curve([[px-30,qt-4],[px,qt-8],[px+30,qt-4]],5));});
  var Q=[[cx-bw,qt],[cx+bw,qt],[cx+bw+16,qb],[cx-bw-16,qb]];var nC=RI(R,6,7),nR=4,tq=qt+RR(R,10,14);
  var fold=[[cx-bw,qt],[cx+bw,qt],[cx+bw+2,tq],[cx-bw-2,tq]];LY(s,sol,fold,0);s.push(zz(cx-bw+2,cx+bw-2,qt+1,tq-1,6));
  function at(u,v){var y=tq+(qb-tq)*v,xl=cx-bw-2-14*v,xr=cx+bw+2+14*v;return [xl+(xr-xl)*u,y];}
  for(var i=0;i<nC;i++)for(var j=0;j<nR;j++){var P=[at(i/nC,j/nR),at((i+1)/nC,j/nR),at((i+1)/nC,(j+1)/nR),at(i/nC,(j+1)/nR)],k=(i*7+j*3+RI(R,0,3))%5,c=lerp(P[0],P[2],0.5);
    if(k===0)clipIn(s,hatch(P,2,45),P);else if(k===1)clipIn(s,hatch(P,2.4,0).concat(hatch(P,2.4,90)),P);else if(k===2){s.push(poly([lerp(P[0],P[1],0.5),lerp(P[1],P[2],0.5),lerp(P[2],P[3],0.5),lerp(P[3],P[0],0.5)]));}else if(k===3)clipIn(s,[zz(P[0][0],P[1][0]+14,P[0][1],P[3][1],3)],P);else s.push(EP(c[0],c[1],4,3).concat([[c[0]+4,c[1]]]));
    s.push(poly(P));sol.push(P);}
  var sk=[[cx-bw-16,qb],[cx+bw+16,qb],[cx+bw+14,qb+10],[cx-bw-14,qb+10]];LY(s,sol,sk,0);s.push(comb(cx-bw-14,cx+bw+14,qb+10,0,6).map(function(p){return p;}));
  var H=[[cx-bw-6,qt+20],[cx-bw-6,hb+14],[cx-bw,hb],[cx+bw,hb],[cx+bw+6,hb+14],[cx+bw+6,qt+20]];LY(s,sol,H,0);clipIn(s,[zz(cx-bw-4,cx+bw+4,hb+4,qt,RR(R,7,9))],H);
  [cx-bw-14,cx+bw+10].forEach(function(x){LY(s,sol,RP(x,qb+10,x+4,fy),1,90);});
  var nt=cx+bw+RR(R,34,40),NT=RP(nt-16,fy-40,nt+16,fy);LY(s,sol,EP(nt,fy-58,6,6),1,0);LY(s,sol,[[nt-10,fy-52],[nt+10,fy-52],[nt+6,fy-40],[nt-6,fy-40]],0);LY(s,sol,NT,0);s.push([[nt-16,fy-24],[nt+16,fy-24]]);LY(s,sol,EP(nt,fy-32,2,2),0.6,0);
  room2(s,R,fy,sol);return s;});

// ---- batch 23 Daily Super Sketch: Cypress swamp at dawn (type 4: a natural scene, no buildings) ----
MASTER={name:'Cypress swamp at dawn',titles:['Moss Hangs Low','Knees in the Black Water','First Light in the Bayou','Heron Waiting','Still Water, Old Trees'],build:function(R){
  var s=[],sol=[],bg=[],wy=RR(R,122,130),d=sgn(R);
  // trees: [x, base half-width, trunk half-width, scale] front (big) to back (small)
  var T=[[150+d*RR(R,70,90),RR(R,26,30),RR(R,8,10),1],[150-d*RR(R,96,112),RR(R,22,26),RR(R,7,9),0.95],[150-d*RR(R,6,20),RR(R,14,17),RR(R,5,6),0.8],[150+d*RR(R,4,16)+d*0,RR(R,10,12),RR(R,3.5,4.5),0.65]];
  T[3][0]=T[2][0]+d*RR(R,44,56);
  // heron in the shallows, in front of everything
  var hx=150-d*RR(R,40,54),hb=wy+RR(R,30,36),hd=-d;
  var bodyH=blob([[hx-hd*16,hb-34],[hx-hd*4,hb-44],[hx+hd*10,hb-42],[hx+hd*14,hb-34],[hx+hd*4,hb-26],[hx-hd*10,hb-26],[hx-hd*24,hb-28]],5);
  var neck=curve([[hx+hd*10,hb-40],[hx+hd*18,hb-52],[hx+hd*10,hb-62],[hx+hd*16,hb-74]],6),nk=tube(neck,function(u){return 2.6-0.8*u;});
  var hdP=blob([[hx+hd*12,hb-72],[hx+hd*17,hb-78],[hx+hd*23,hb-75],[hx+hd*21,hb-71]],4);
  LY(s,sol,[[hx+hd*21,hb-75],[hx+hd*40,hb-71],[hx+hd*21,hb-72]],0);LY(s,sol,EP(hx+hd*18,hb-75.5,1,1),0.4,0);s.push([[hx+hd*14,hb-77],[hx+hd*2,hb-80]]);
  LY(s,sol,hdP,0);LY(s,sol,nk.P,0);LY(s,sol,bodyH,0);clipIn(s,hatch(bodyH,1.6,20),bodyH,[EP(hx+hd*6,hb-32,8,4)]);
  s.push([[hx-hd*2,hb-26],[hx-hd*4,hb+2]]);s.push([[hx+hd*4,hb-26],[hx+hd*8,hb-8],[hx+hd*2,hb+2]]);s.push(EP(hx,hb+2,12,2).concat([[hx+12,hb+2]]));
  // lily pads and knees in the water
  for(var p=0;p<RI(R,6,8);p++){var px=RR(R,12,288),py=RR(R,wy+20,190),pr=RR(R,6,10)*(0.7+(py-wy)/90);if(sol.some(function(Q){return pip([px,py],Q);}))continue;var E=EP(px,py,pr,pr*0.32);LY(s,sol,E,0);s.push([[px,py],[px+pr*0.9,py-pr*0.1]]);}
  T.forEach(function(t){for(var k=0;k<RI(R,1,3);k++){var kx=t[0]+sgn(R)*RR(R,t[1]+6,t[1]+30)*t[3],kb=wy+RR(R,2,12)*t[3],kh=RR(R,6,12)*t[3];if(kx<8||kx>292)continue;var K=[[kx-4*t[3],kb],[kx-1,kb-kh],[kx+1.5,kb-kh+1],[kx+4*t[3],kb]];LY(s,sol,K,1.2,80);}});
  // the cypress trees, nearest first
  var tops=[];
  T.forEach(function(t,i){var x=t[0],bw=t[1],tw=t[2],sc=t[3],base=wy+4-i*1.5,top=RR(R,34,46)+i*6;
    var L=[[x-bw,base]].concat(cubic([x-bw,base],[x-bw*0.5,base-6],[x-tw*1.2,base-20*sc],[x-tw,base-46*sc],10).slice(1)).concat([[x-tw*0.8,top]]);
    var Rt=[[x+tw*0.8,top],[x+tw,base-46*sc]].concat(cubic([x+tw,base-46*sc],[x+tw*1.2,base-20*sc],[x+bw*0.5,base-6],[x+bw,base],10).slice(1));
    var P=L.concat(Rt);
    // branches with hanging moss
    var nb=RI(R,2,3)-(i>2?1:0);for(var b=0;b<nb;b++){var by=top+8+b*RR(R,12,18)*sc,sd=b%2?1:-1,len=RR(R,26,44)*sc,end=[x+sd*(tw+len),by-RR(R,6,14)*sc];
      var br=tube(curve([[x+sd*tw*0.6,by+4],[x+sd*(tw+len*0.5),by-2],end],5),function(u){return 2.4*sc*(1-u)+0.6;});
      var ms=[],dd=1;for(var q=0;q<=10;q++){var a=lerp([x+sd*(tw+4),by],end,q/10),h=RR(R,10,26)*sc;ms.push([a[0],a[1]+(dd>0?h:0)]);ms.push([a[0]+sd*2,a[1]+(dd>0?0:h*0.8)]);dd=-dd;}
      LS(s,sol,ms);LY(s,sol,br.P,0);
      var cP=scallop(end[0],end[1]-6*sc,RR(R,12,18)*sc,RR(R,6,9)*sc,7,0.15);cP.pop();cP=cP.map(function(p){return [p[0],Math.max(6,p[1])];});LY(s,sol,cP,3,RR(R,30,60));}
    var crown=scallop(x,top-2,RR(R,22,30)*sc,RR(R,10,14)*sc,9,0.14);crown.pop();crown=crown.map(function(p){return [p[0],Math.max(6,p[1])];});LY(s,sol,crown,3,RR(R,40,70));
    LY(s,sol,P,0);var bk=[],dd2=1;for(var xx=x-bw+3;xx<x+bw-2;xx+=RR(R,3.2,4.2)*sc+0.6){var c=curve([[xx,base],[x+(xx-x)*0.45,base-30*sc],[x+(xx-x)*0.3,top]],5);if(dd2<0)c.reverse();A(bk,c);dd2=-dd2;}clipIn(s,[bk],P);
    tops.push([x,top]);
    // reflection: broken vertical strokes under the trunk
    var rf=[],dr=1;for(var rx=x-tw*1.6;rx<=x+tw*1.6;rx+=2.6){var y0=wy+6,y1=wy+RR(R,30,60)*sc;if(dr>0)rf.push([rx,y0],[rx+RR(R,-1,1),y1]);else rf.push([rx+RR(R,-1,1),y1],[rx,y0]);dr=-dr;}behind(s,[rf],sol);});
  for(var g=0;g<2;g++){var gx=g?RR(R,250,290):RR(R,10,50),gb=RR(R,186,194);s.push(grass(gx-14,gx+14,gb,RR(R,24,36),3,R));}
  // far shore: a low wall of distant trees and the sun coming up between them
  var sx=RR(R,110,190),sy=wy-RR(R,16,20);
  var fs=[[4,wy-2]],fx=4;while(fx<296){var w=RR(R,6,12),h=RR(R,10,22);fs=fs.concat(arc(Math.min(296,fx+w/2),wy-2-h,w/2,RR(R,3,6),PI,TAU).slice(1));fs.push([Math.min(296,fx+w),wy-2]);fx+=w;}
  var ff=fs.concat([[296,wy],[4,wy]]);LY(s,sol,ff,0);behind(s,[rows(4,296,wy-8,wy-1,2.4)],sol);
  // water: ripple rows, more open near the horizon
  var wr=[],dw=1;for(var y=wy+3;y<195;y+=RR(R,3.6,4.2)*(0.8+(y-wy)/120)){var wv=wave(4,296,y,0.5+(y-wy)/120,RR(R,24,40),R()*6);if(dw<0)wv.reverse();A(wr,wv);dw=-dw;}behind(s,[[[4,wy]].concat(wr)],sol);
  behind(s,[[[4,wy],[296,wy]]],sol);
  // morning sky: sparse mist rows between the crowns
  skyFill(s,wy-6,6,RR(R,4.6,5.2),5,sol);behind(s,[[[4,wy],[4,6]],[[296,6],[296,wy]]],sol);
  return s;}};

var NOTES23="Batch 23 (Dec 3). Review of Dec 1-2 plays: strongest were the monastery cloister from above (Super Sketch held 20 minutes with clear plan-view textures), crowded bookshelf, village lane under snow, billiard table, weathervane barn, chair swing ride, wood stove, minaret, laundromat. Weak: lychees, croquet lawn and weevil muddled; strudel, churros, satellite and stereoscope too sparse; mooncakes and the brass scales swallowed by the diagonal lattice wall; studio microphone lost in its zigzag wall again; sailfish and sturgeon fins floated. Lessons kept: one line, extras touching; behind()/clipIn(); LY front to back; merge tiny strokes; front-facing or lying animals beat side views; give small objects a setting; avoid lattice/zigzag walls behind small objects. New: clipIn takes a list of strokes, so pass hatch(...) directly, never [hatch(...)] (it silently draws nothing); dashed rain as many short strokes kills the planner, use long slanted hatch lines. Daily Super Sketch: Cypress swamp at dawn, a natural scene with no buildings (type 4); previous two were Geode split open (type 2) and Monastery cloister from above (type 3).";
return {number:23,startedOn:"2026-12-03",notes:NOTES23,master:MASTER||undefined,subjects:SUBJ};
})();
