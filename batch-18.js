// Endless Etch — batch 18. 48 subjects for 2026-11-28 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

// ---- batch 18 chunk A: animals ----
S('Musk ox',['Skirt of the Tundra','Horns Like a Helmet','Wind at Its Back','Qiviut in Winter','Older Than the Ice'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),ox=RR(R,140,156),sc=RR(R,1.25,1.35),fx=sgn(R),Q=Qf(ox,gy,sc,fx);
  horn(s,sol,Q([[44,-74],[52,-80],[62,-78],[64,-64],[60,-52],[66,-48],[72,-54]]),3.6*sc,1.2*sc,1.3,40);
  var head=LY(s,sol,blob(Q([[44,-74],[60,-76],[74,-66],[82,-48],[80,-34],[72,-28],[62,-32],[52,-46],[44,-58]]),5),1.8,100);
  eye(s,ox+fx*70*sc,gy-56*sc,1.5);s.push(Q([[76,-34],[80,-36]]));
  LS(s,sol,Q(fringe(-64,56,-20,12,5,R)));
  [[34,1],[-44,-1]].forEach(function(l){limb(s,sol,Q([[l[0],-26],[l[0]+l[1]*2,-12],[l[0],0]]),5*sc,3.6*sc,2,90);s.push(Q([[l[0]-4,0],[l[0]+4,0]]));});
  var body=LY(s,sol,blob(Q([[-62,-22],[-68,-46],[-58,-68],[-36,-80],[-8,-88],[18,-92],[38,-86],[52,-72],[58,-56],[60,-40],[56,-22],[30,-18],[0,-18],[-34,-18]]),6),RR(R,1.9,2.3),RR(R,92,100));
  [[24,-1],[-34,1]].forEach(function(l){limb(s,sol,Q([[l[0],-24],[l[0]+l[1]*2,-12],[l[0],0]]),4.6*sc,3.4*sc,1.6,90);});
  for(var i=0;i<5;i++){var x=RR(R,-50,40);LS(s,sol,Q(curve([[x,-70+i],[x+4,-50],[x-2,-30]],5)));}
  return plain2(s,R,bg,sol,gy-4,RR(R,16,26),true);});

S('Ibex on a cliff ledge',['Horns Older Than the Path','Standing on Nothing','Above the Glacier','Ridged and Sure-Footed','Goat of the High Ledges'],function(R){
  var s=[],sol=[],bg=[],ly=RR(R,142,148),ox=RR(R,130,150),sc=RR(R,1.12,1.18),fx=sgn(R),Q=Qf(ox,ly,sc,fx);
  var hp=curve(Q([[42,-78],[38,-96],[24,-106],[8,-102],[2,-92]]),8),ht=tube(hp,function(u){return 3.4*sc*(1-u)+1;});LY(s,sol,ht.P,0);
  for(var i=2;i<ht.L.length-3;i+=2)s.push([ht.L[i],ht.R[i]]);
  var head=LY(s,sol,blob(Q([[34,-70],[40,-80],[50,-78],[58,-66],[56,-61],[46,-61],[38,-58]]),5),0);
  eye(s,ox+fx*46*sc,ly-73*sc,1.2);s.push(Q([[40,-60],[37,-52],[42,-56],[44,-50],[46,-58]]));s.push(Q([[38,-78],[32,-84],[36,-76]]));
  [[30,0.5],[-24,-0.5]].forEach(function(l){limb(s,sol,Q([[l[0],-38],[l[0]+l[1]*4,-18],[l[0],0]]),3*sc,1.8*sc,0);s.push(Q([[l[0]-3,0],[l[0]+3,0]]));});
  var body=LY(s,sol,blob(Q([[-34,-40],[-30,-52],[-10,-56],[12,-56],[26,-60],[34,-68],[42,-66],[40,-54],[34,-42],[26,-34],[0,-33],[-28,-31]]),6),0);
  behind(s,hatch(body,RR(R,2.2,2.6),RR(R,60,75)),[]);
  [[22,0.6],[-30,-0.4]].forEach(function(l){limb(s,sol,Q([[l[0],-36],[l[0]+l[1]*4,-18],[l[0],0]]),2.8*sc,1.6*sc,0);});
  s.push(Q([[-34,-44],[-40,-46],[-36,-40]]));
  var lx0=RR(R,20,40),cl=[[4,196],[4,ly+RR(R,-6,6)],[lx0,ly-2],[ox-90,ly+1],[ox+70,ly],[ox+95,ly+3],[ox+110,ly+16],[ox+104,ly+30],[ox+116,196]];
  var C=LY(s,sol,cl,0);behind(s,hatch(C,RR(R,3.4,4),RR(R,60,75)),[]);for(var k=0;k<4;k++){var cx=RR(R,20,ox+80),cy=RR(R,ly+14,180);s.push(curve([[cx,cy],[cx+RR(R,-8,8),cy+8],[cx+RR(R,-10,10),cy+16]],5));}
  s.push(wave(lx0,ox+90,ly+5,1,20,0));
  peaks(bg,R,RR(R,168,176),RR(R,70,90),RI(R,3,4),2.8);return fin2(s,R,bg,sol,166);});
S('Marabou stork',['Undertaker of the Plain','Bald and Patient','Pouch and Cloak','Waiting by the Water','Grey Coat, Long Bill'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,180,186),ox=RR(R,130,160),sc=RR(R,1.2,1.3),fx=sgn(R),Q=Qf(ox,gy,sc,fx);
  var bill=LY(s,sol,Q([[24,-140],[64,-118],[62,-115],[24,-130]]),1.4,30);
  var hd=LY(s,sol,EP(ox+fx*20*sc,gy-136*sc,8*sc,7*sc),0);eye(s,ox+fx*22*sc,gy-138*sc,1.3);
  var pouch=LY(s,sol,blob(Q([[12,-128],[20,-126],[22,-112],[16,-100],[10,-106]]),5),0);s.push(curve(Q([[14,-118],[17,-110],[15,-104]]),4));
  var neck=LY(s,sol,Q([[12,-132],[20,-130],[22,-112],[18,-104],[6,-104]]),0);
  var wing=LY(s,sol,blob(Q([[-6,-108],[14,-104],[30,-92],[32,-74],[20,-62],[-14,-58],[-46,-50],[-36,-66],[-22,-92]]),6),RR(R,1.6,2),RR(R,40,60));
  for(var i=0;i<4;i++)s.push(curve(Q([[-30+i*12,-60],[-20+i*12,-74],[-8+i*12,-84]]),4));
  var body=LY(s,sol,blob(Q([[-20,-100],[10,-108],[30,-96],[34,-76],[24,-62],[0,-56],[-20,-64]]),5),0);
  s.push(Q(fringe(-10,24,-60,6,4,R)));
  [[-4,0],[10,0]].forEach(function(l){var t=limb(s,sol,Q([[l[0],-58],[l[0]+2,-30],[l[0],-28],[l[0]+1,0]]),1.8*sc,1.4*sc,0);s.push(Q([[l[0]-8,0],[l[0]+10,0]]));});
  acacia(bg,fx>0?RR(R,20,60):RR(R,240,280),gy-10,RR(R,11,15));return plain2(s,R,bg,sol,gy-6,RR(R,10,18));});

S('Gharial',['Needle Snout','Basking on the Sandbar','River of Long Jaws','Bulb at the Tip','Sun on the Scutes'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,168),ox=RR(R,140,160),sc=RR(R,1.05,1.12),fx=sgn(R),Q=Qf(ox,gy,sc,fx);
  [[32,1],[-50,-1]].forEach(function(l){limb(s,sol,Q([[l[0],-8],[l[0]+l[1]*10,-2],[l[0]+l[1]*16,4]]),4*sc,2.6*sc,0);s.push(Q([[l[0]+l[1]*12,5],[l[0]+l[1]*20,6]]));});
  var snout=LY(s,sol,Q([[64,-24],[100,-17],[122,-16],[126,-20],[132,-18],[133,-12],[126,-9],[100,-10],[64,-11]]),0);
  s.push(Q(zz(70,120,-14,-12,3)));eye(s,ox+fx*60*sc,gy-28*sc,1.6);
  var body=LY(s,sol,blob(Q([[-130,-4],[-90,-12],[-60,-20],[-20,-30],[20,-32],[50,-28],[66,-26],[66,-10],[40,-4],[0,-2],[-60,-2],[-100,0]]),5),0);
  s.push(Q(spikes(curve([[-110,-8],[-60,-20],[-20,-30],[20,-32],[50,-28]],8),3,3.5,1)));
  for(var x=-100;x<56;x+=RR(R,6,8)){var yt=-30+Math.abs(x+20)*0.12;if(x<-60)yt=-20+(-60-x)*0.25;clipIn(s,[Q([[x,yt-4],[x+2,6]])],body,[snout]);}
  behind(s,hatch(body,2.6,60),[snout]);belly(s,body,gy-14*sc,1.8,0);
  [[16,1],[-66,-1]].forEach(function(l){limb(s,sol,Q([[l[0],-10],[l[0]+l[1]*8,-2],[l[0]+l[1]*12,4]]),3.6*sc,2.4*sc,1.4,90);});
  var sb=[];for(var x2=4;x2<=296;x2+=4)sb.push([x2,gy+6+3*Math.sin(x2/40)]);bg.push(sb);var d=1,p=[];for(var y=gy+12;y<195;y+=RR(R,6,8)){var w=wave(4,296,y,1,RR(R,30,50),R()*6);if(d<0)w.reverse();A(p,w);d=-d;}bg.push(p);
  bg.push(waterS(R,4,296,gy-34,gy,RR(R,5.5,6.5),1));var fb=[[4,gy-34]];for(var x3=4;x3<=296;x3+=6)fb.push([x3,gy-36-RR(R,0,4)]);bg.push(fb);bg.push(tufts(4,296,gy-36,RR(R,6,10),R));
  return fin2(s,R,bg,sol,gy-40);});

S('Snapping turtle',['Old Jaw of the Pond','Saw-Tooth Tail','Moss on the Shell','Slow Until It Isn\'t','Mud and Ridges'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,174),ox=RR(R,140,160),sc=RR(R,1.45,1.55),fx=sgn(R),Q=Qf(ox,gy,sc,fx);
  limb(s,sol,Q([[44,-18],[52,-8],[56,0]]),7*sc,5*sc,1.8,80);s.push(Q([[52,0],[50,3],[56,0],[56,3],[60,0],[62,3]]));
  var head=LY(s,sol,blob(Q([[50,-36],[60,-44],[74,-44],[86,-38],[94,-30],[96,-22],[90,-17],[78,-15],[62,-14],[50,-18]]),5),0);
  s.push(Q([[96,-22],[97,-16],[92,-19],[80,-22],[66,-21]]));eye(s,ox+fx*80*sc,gy-34*sc,1.6);
  behind(s,hatch(head,2,30),[EP(ox+fx*80*sc,gy-34*sc,3,3)]);
  var neck=LY(s,sol,Q([[36,-36],[52,-38],[54,-16],[38,-14]]),1.6,20);
  var shell=LY(s,sol,blob(Q([[-60,-18],[-56,-40],[-36,-58],[-4,-66],[30,-60],[50,-42],[56,-20],[0,-16]]),6),0);
  s.push(Q(spikes(curve([[-62,-18],[-30,-14],[0,-13],[30,-14],[58,-18]],6),2,2.5,1)));
  [[-34,-54,-30,-18],[-8,-64,-6,-17],[20,-62,22,-16]].forEach(function(c){s.push(curve(Q([[c[0],c[1]],[c[0]+3,(c[1]+c[3])/2],[c[2],c[3]]]),5));});
  s.push(curve(Q([[-56,-38],[-30,-42],[0,-46],[30,-42],[50,-36]]),6));
  s.push(Q(bumps(-44,36,-54,3.5,8)).map(function(p){return [p[0],p[1]+(Math.abs(p[0]-ox)*0.06)*sc];}));
  behind(s,hatch(shell,RR(R,2.2,2.6),RR(R,40,60)),[]);
  var tail=tube(curve(Q([[-58,-16],[-80,-10],[-104,-4]]),6),function(u){return 5*sc*(1-u)+0.5;});LY(s,sol,tail.P,1.6,0);s.push(spikes(tail.R,3,3,-1));
  limb(s,sol,Q([[-40,-16],[-50,-6],[-54,0]]),6*sc,4.5*sc,1.6,80);
  var mud=[];for(var x=4;x<=296;x+=4)mud.push([x,gy+2+2*Math.sin(x/23)]);bg.push(mud);bg.push(rows(4,296,gy+8,194,RR(R,6,7.5)));
  bg.push(waterS(R,4,296,gy-34,gy-4,RR(R,6,7),1));bg.push([[4,gy-34],[296,gy-34]]);bg.push(tufts(4,296,gy-34,RR(R,8,14),R));
  return fin2(s,R,bg,sol,gy-36);});
S('Bactrian camel',['Two Humps, Long Road','Winter Coat on the Steppe','Caravan of One','Gobi Patience','Shaggy at the Knees'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,182,188),ox=RR(R,140,158),sc=RR(R,1.12,1.2),fx=sgn(R),Q=Qf(ox,gy,sc,fx);
  var head=LY(s,sol,blob(Q([[56,-112],[64,-120],[76,-118],[84,-108],[80,-102],[70,-104],[62,-100]]),5),0);eye(s,ox+fx*68*sc,gy-112*sc,1.3);s.push(Q([[60,-118],[57,-124],[62,-120]]));
  [[40,0.8],[-36,-0.6]].forEach(function(l){limb(s,sol,Q([[l[0],-60],[l[0]+l[1]*4,-32],[l[0],-28],[l[0]+l[1]*2,0]]),4.2*sc,2.6*sc,0);s.push(Q([[l[0]-4,0],[l[0]+6,0]]));});
  var neckP=LY(s,sol,blob(Q([[44,-70],[48,-90],[56,-108],[66,-104],[62,-92],[58,-76],[52,-62]]),4),RR(R,1.8,2.2),100);
  s.push(Q(fringe(46,60,-86,10,3,R)));
  var body=LY(s,sol,blob(Q([[-52,-72],[-48,-86],[-36,-98],[-24,-92],[-14,-86],[-2,-98],[10,-102],[22,-90],[36,-80],[48,-70],[50,-60],[30,-54],[0,-52],[-30,-54],[-50,-60]]),6),0);
  [[-40,-98,-10,-84],[-6,-102,26,-86]].forEach(function(h){clipIn(s,hatch(Q([[h[0],h[1]],[h[2],h[1]],[h[2],h[3]],[h[0],h[3]]]),2,95),body,[neckP]);});
  belly(s,body,gy-58*sc,1.8,10);s.push(Q(fringe(-30,30,-54,6,4,R)));
  [[30,0.8],[-46,-0.6]].forEach(function(l){limb(s,sol,Q([[l[0],-58],[l[0]+l[1]*4,-32],[l[0],-28],[l[0]+l[1]*2,0]]),4*sc,2.4*sc,1.6,90);});
  s.push(curve(Q([[-50,-70],[-56,-56],[-54,-44]]),5));
  bg.push([[4,gy-4],[296,gy-4]]);for(var i=0;i<3;i++){var y0=gy-10-i*16,a=RR(R,8,16);var w=[];for(var x=4;x<=296;x+=4)w.push([x,y0-a*Math.max(0,Math.sin((x/300)*PI*RR(R,1.4,1.6)+i*1.7))]);bg.push(w);HX(bg,[w.concat([[296,y0+2],[4,y0+2]])],RR(R,3.6,4.4),RR(R,15,30));}
  sand(bg,R,gy,RR(R,6,8));return fin2(s,R,bg,sol,gy-50);});

S('Wild boar',['Bristles Up','Rooting at Dusk','Tusk and Snout','Oak Forest Forager','Heavy Front, Light Feet'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),ox=RR(R,138,158),sc=RR(R,1.45,1.55),fx=sgn(R),Q=Qf(ox,gy,sc,fx);
  LY(s,sol,Q([[62,-30],[66,-38],[70,-42],[68,-36],[66,-30]]),0);
  LY(s,sol,Q([[30,-58],[34,-70],[42,-58]]),1.2,0);
  [[38,0.4],[-34,-0.4]].forEach(function(l){limb(s,sol,Q([[l[0],-26],[l[0]+l[1]*4,-12],[l[0],0]]),3.6*sc,2*sc,0);s.push(Q([[l[0]-3,0],[l[0]+3,0]]));});
  var body=LY(s,sol,blob(Q([[-50,-30],[-52,-46],[-40,-58],[-12,-64],[14,-66],[30,-60],[42,-50],[56,-42],[68,-34],[74,-30],[72,-24],[60,-22],[44,-20],[10,-22],[-30,-24]]),5),RR(R,1.8,2.2),RR(R,96,104));
  s.push(Q([[72,-30],[75,-25]]));eye(s,ox+fx*48*sc,gy-44*sc,1.2);
  s.push(Q(spikes(curve([[-44,-54],[-20,-63],[10,-66],[30,-62],[40,-54]],8),2,5,-1)));
  s.push(Q([[-50,-38],[-56,-34],[-54,-28]]));
  [[24,0.4],[-44,-0.4]].forEach(function(l){limb(s,sol,Q([[l[0],-26],[l[0]+l[1]*4,-12],[l[0],0]]),3.4*sc,1.8*sc,1.4,90);});
  gnd(bg,R,gy,RR(R,4.5,5.5));for(var i=0;i<RI(R,4,6);i++){var lx=RR(R,8,292),lyy=RR(R,gy+4,192);bg.push(poly(rot(lens([lx-4,lyy],[lx+4,lyy],2.2),lx,lyy,RR(R,0,PI))));}
  for(var j=0,n=RI(R,4,6);j<n;j++){var x=4+(j+RR(R,0.15,0.75))*290/n,w=RR(R,8,16);bg.push([[x,gy],[x+1,4]]);bg.push([[x+w+1,4],[x+w,gy]]);H(bg,RP(x,4,x+w*0.4,gy),2.4,90);}
  behind(s,bg,sol);behind(s,[rows(4,296,8,gy-4,RR(R,8,9))],sol);return s;});

S('Pika on the rocks',['Haymaker of the Talus','Flowers for the Winter','Round Ears, Small Squeak','Between the Boulders','Busy Before the Snow'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,128,136),ox=RR(R,138,160),sc=RR(R,2.3,2.5),fx=sgn(R),Q=Qf(ox,gy,sc,fx);
  var st=curve(Q([[22,-16],[32,-14],[40,-8]]),5);s.push(st);for(var i=0;i<4;i++){var p=st[Math.min(st.length-1,2+i*3)];s.push(circle(p[0],p[1]-2,2.4));s.push([[p[0],p[1]],[p[0],p[1]-2]]);}
  var e1=LY(s,sol,EP(ox+fx*12*sc,gy-38*sc,5.5*sc,5*sc),0),e2=LY(s,sol,EP(ox+fx*2*sc,gy-40*sc,5*sc,4.6*sc),1.4,40);
  var body=LY(s,sol,blob(Q([[-24,-6],[-28,-20],[-18,-34],[0,-38],[14,-34],[24,-24],[27,-14],[20,-5],[0,-2]]),6),0);
  eye(s,ox+fx*16*sc,gy-26*sc,2);s.push(Q([[26,-17],[24,-15]]));[[-1],[1]].forEach(function(d){s.push(Q([[25,-15],[36,-15+d[0]*4]]));});
  behind(s,hatch(body,RR(R,2.2,2.6),RR(R,40,60)),[]);
  for(var k=0;k<2;k++){var lx=[-8,10][k];LY(s,sol,EP(ox+fx*lx*sc,gy-2*sc,4.5*sc,2*sc),0);}
  var P0=blob([[ox-70,gy+2],[ox-60,gy-6],[ox+60,gy-8],[ox+80,gy+4],[ox+78,gy+40],[ox-74,gy+42]],5);LY(s,sol,P0,0);behind(s,hatch(P0,RR(R,3.4,4),RR(R,20,40)),[]);
  var rs=[[4,190,ox-74,130],[ox+70,192,296,128],[20,196,140,170],[150,196,290,165],[60,170,ox-60,150]];rs.forEach(function(r){var x0=r[0],x1=r[2],y1=r[1],y0=r[3];var P=stone(R,x0,y0+RR(R,-6,6),x1,y1);LY(s,sol,P,RR(R,2.6,3.4),RR(R,20,70));});
  peaks(bg,R,gy-10,RR(R,50,70),RI(R,2,3),2.8);return fin2(s,R,bg,sol,gy-12);});

S('Cockatoo',['Crest Raised, Loud','Sulphur Feathers','Eucalyptus Morning','Bright Eye, Hooked Beak','Shrieking at Sunrise'],function(R){
  var s=[],sol=[],bg=[],ox=RR(R,140,160),oy=RR(R,150,158),sc=RR(R,1.6,1.7),fx=sgn(R),Q=Qf(ox,oy,sc,fx);
  var bx=RR(R,-0.3,-0.2),br=[[4,oy+40*bx+30],[296,oy-40*bx+8]];
  LY(s,sol,Q([[-6,4],[-2,-2],[2,4]]),0);LY(s,sol,Q([[8,4],[12,-2],[16,4]]),0);
  var beak=LY(s,sol,blob(Q([[20,-74],[30,-72],[34,-62],[30,-54],[26,-60],[20,-60]]),4),1,30);s.push(Q([[20,-64],[28,-62]]));
  var head=LY(s,sol,EP(ox+fx*8*sc,oy-70*sc,16*sc,14*sc),0);s.push(circle(ox+fx*14*sc,oy-74*sc,3.4));eye(s,ox+fx*14*sc,oy-74*sc,1.6);
  for(var i=0;i<7;i++){var a=-PI/2-0.2-i*0.2,L=RR(R,26,36),p0=Q([[2-i*2,-82+i*1.5]])[0];var tip=[p0[0]+fx*Math.cos(a)*L*sc*0.9,p0[1]+Math.sin(a)*L*sc*0.9];var lf=lens(p0,tip,3.4*sc*0.6);LY(s,sol,lf,0);s.push([p0,tip]);}
  var wing=LY(s,sol,blob(Q([[-12,-56],[6,-58],[14,-40],[8,-14],[-6,4],[-30,24],[-22,0],[-20,-30]]),5),0);
  clipIn(s,[Q(scallopRows(-40,20,-50,10,7,5))],wing,[]);
  var body=LY(s,sol,blob(Q([[-4,-60],[14,-62],[26,-46],[26,-20],[16,0],[0,6],[-14,-6],[-16,-34]]),5),0);
  for(var j=0;j<4;j++)s.push(Q([[2+j*5,-40+j*10],[8+j*5,-36+j*10],[14+j*5,-40+j*10]]));
  var tail=LY(s,sol,Q([[-22,10],[-34,46],[-24,48],[-6,10]]),0);s.push(Q([[-14,12],[-28,46]]));
  var bt=tube(br,function(){return 3.5;});LY(s,sol,bt.P,1.4,RR(R,60,80));
  for(var k=0;k<RI(R,5,7);k++){var t=RR(R,0.05,0.95);if(Math.abs(t-0.5)<0.12)continue;var bp=lerp(br[0],br[1],t),dir=sgn(R),L2=RR(R,26,38),ang=PI/2+dir*RR(R,0.2,0.7);var tp=[bp[0]+Math.cos(ang)*L2,bp[1]+Math.sin(ang)*L2];LY(s,sol,lens(bp,tp,5),0);s.push([bp,tp]);}
  return sky2(s,R,196,sol);});

S('Spotted hyena',['Laughing at Dusk','Sloping Back, Strong Jaw','Spots on the Plain','Clan Scout','Waiting at the Edge'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,180,186),ox=RR(R,138,156),sc=RR(R,1.35,1.45),fx=sgn(R),Q=Qf(ox,gy,sc,fx);
  LY(s,sol,Q([[40,-74],[42,-86],[50,-78]]),1,0);
  var head=LY(s,sol,blob(Q([[36,-72],[48,-76],[60,-66],[72,-58],[74,-52],[66,-48],[52,-48],[40,-54]]),5),0);eye(s,ox+fx*52*sc,gy-66*sc,1.2);s.push(Q([[74,-54],[71,-52]]));s.push(Q([[56,-50],[70,-52]]));
  clipIn(s,hatch(Q([[60,-70],[80,-70],[80,-44],[60,-44]]),1.5,0),head,[]);
  [[30,0.4],[-28,-0.5]].forEach(function(l){limb(s,sol,Q([[l[0],-40],[l[0]+l[1]*4,-20],[l[0],0]]),3.4*sc,2*sc,0);s.push(Q([[l[0]-3,0],[l[0]+4,0]]));});
  var body=LY(s,sol,blob(Q([[-40,-34],[-38,-46],[-20,-52],[6,-60],[26,-68],[40,-66],[42,-50],[34,-36],[10,-32],[-24,-30]]),6),0);
  s.push(Q(spikes(curve([[-36,-46],[-10,-55],[10,-62],[30,-68],[40,-68]],8),2,4,-1)));
  var sp=[];for(var i=0;i<RI(R,14,18);i++){var px=RR(R,-34,30),py=RR(R,-56,-36)+(px+34)*-0.12;sp.push(EP(ox+fx*px*sc,gy+py*sc,RR(R,2.2,3.2),RR(R,1.8,2.6)));}
  sp.forEach(function(P){clipIn(s,[OP(P)],body,[]);clipIn(s,hatch(P,1,30),body,[]);});belly(s,body,gy-38*sc,2,0);
  [[20,0.4],[-34,-0.5]].forEach(function(l){limb(s,sol,Q([[l[0],-38],[l[0]+l[1]*4,-20],[l[0],0]]),3.2*sc,1.8*sc,1.6,90);});
  s.push(curve(Q([[-40,-38],[-48,-30],[-46,-20]]),5));
  acacia(bg,fx>0?RR(R,20,50):RR(R,250,280),gy-8,RR(R,11,14));return plain2(s,R,bg,sol,gy-6,RR(R,10,16));});
S('Weaver bird nests',['Village in a Thorn Tree','Woven Upside Down','Every Nest a Door Below','Grass Lanterns','Busy Branch at Noon'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,186,190),tx=pick(R,[RR(R,16,30),RR(R,270,284)]);
  var br=curve([[4,RR(R,34,44)],[80,RR(R,26,34)],[160,RR(R,36,44)],[230,RR(R,24,32)],[296,RR(R,36,46)]],10),bt=tube(br,function(u){return 4.2-u*1.6;});
  var nests=[],n=RI(R,6,7);for(var i=0;i<n;i++){var nx=48+i*(204/(n-1))+RR(R,-8,8),top=interpY(br,nx),L=RR(R,14,34),cy=top+L+RR(R,16,22),rx=RR(R,13,16),ry=RR(R,15,19);nests.push([nx,top,cy,rx,ry]);}
  nests.forEach(function(q,i){var nx=q[0],cy=q[2],rx=q[3],ry=q[4];
    if(i%2===0){var bx=nx+(i%4?-1:1)*rx*0.5;var bd=blob([[bx-5,cy-ry-6],[bx+5,cy-ry-7],[bx+7,cy-ry+2],[bx-6,cy-ry+2]],4);LY(s,sol,bd,1,45);s.push(circle(bx+3,cy-ry-5,1));}
    var ent=RP(nx-4,cy+ry*0.7,nx+4,cy+ry+RR(R,6,12));LY(s,sol,ent,0);s.push(zz(nx-3.5,nx+3.5,cy+ry*0.8,cy+ry+4,2.4));
    var P=blob([[nx-1.5,q[1]+2],[nx+rx*0.7,cy-ry*0.6],[nx+rx,cy],[nx+rx*0.6,cy+ry*0.9],[nx-rx*0.6,cy+ry*0.9],[nx-rx,cy],[nx-rx*0.7,cy-ry*0.6]],5);LY(s,sol,P,0);
    HX(s,[P],RR(R,1.5,1.7),45);HX(s,[P],RR(R,1.5,1.7),-45);s.push([[nx,q[1]],[nx,cy-ry]]);});
  LY(s,sol,bt.P,1.4,70);
  var tr=blob([[tx-8,196],[tx-5,120],[tx-4,interpY(br,tx)],[tx+4,interpY(br,tx)],[tx+5,120],[tx+9,196]],4);LY(s,sol,tr,1.8,80);
  return sky2(s,R,196,sol);});
S('Atlas moth',['Snake Heads on the Wings','Windows in the Pattern','Biggest Wings in the Forest','One Week of Flight','Resting on the Bark'],function(R){
  var s=[],sol=[],cx=150,cy=RR(R,96,102),W=RR(R,126,134);
  var body=LY(s,sol,EP(cx,cy+6,6,30),1.4,0);s.push(circle(cx,cy-26,5));[[-1],[1]].forEach(function(d){s.push(curve([[cx+d[0]*2,cy-30],[cx+d[0]*10,cy-44],[cx+d[0]*18,cy-46]],5));});
  [-1,1].forEach(function(d){
    var fw=blob([[cx+d*4,cy-18],[cx+d*W*0.45,cy-56],[cx+d*W*0.85,cy-62],[cx+d*W,cy-50],[cx+d*W*0.98,cy-38],[cx+d*W*0.86,cy-34],[cx+d*W*0.7,cy-14],[cx+d*W*0.4,cy+4],[cx+d*6,cy+2]],6);
    var hw=blob([[cx+d*5,cy+2],[cx+d*W*0.42,cy+2],[cx+d*W*0.72,cy+20],[cx+d*W*0.74,cy+50],[cx+d*W*0.5,cy+76],[cx+d*W*0.22,cy+70],[cx+d*6,cy+34]],6);
    var win1=[[cx+d*W*0.44,cy-30],[cx+d*W*0.56,cy-34],[cx+d*W*0.5,cy-22]],win2=[[cx+d*W*0.38,cy+26],[cx+d*W*0.5,cy+22],[cx+d*W*0.44,cy+36]];
    [fw,hw].forEach(function(P,j){LY(s,sol,P,0);var c0=[cx+d*W*0.45,cy+(j?36:-26)],inner=scaleAbout(P,c0[0],c0[1],0.72);s.push(OP(inner));[0.8,0.86,0.9,0.94,0.97].forEach(function(k){s.push(OP(scaleAbout(P,c0[0],c0[1],k)));});
      behind(s,hatch(inner,RR(R,2.2,2.6),d*RR(R,30,50)),[win1,win2]);});
    s.push(poly(win1));s.push(poly(win2));s.push(OP(EP(cx+d*W*0.9,cy-46,6,4)));});
  var bk=[];for(var x=10;x<296;x+=RR(R,12,16)){var w=[];for(var y=4;y<=196;y+=6)w.push([x+2*Math.sin(y/14+x),y]);bk.push(w);}behind(s,[serp(bk)],sol);return s;});
S('Reindeer',['Antlers Against the Snow','Herd at First Light','Lichen Under the Snow','Velvet Gone, Winter Coming','North of the Treeline'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,182,188),ox=RR(R,138,156),sc=RR(R,1.0,1.06),fx=sgn(R),Q=Qf(ox,gy,sc,fx);
  function antler(dir,k){var b=[44+dir*2,-110];var m=curve(Q([b,[b[0]-8*dir,b[1]-16],[b[0]-20*dir,b[1]-34],[b[0]-14*dir,b[1]-52],[b[0]+2*dir,b[1]-60]]),8);var t=tube(m,function(u){return 2.4*(1-u)+0.9;});LY(s,sol,t.P,0);
    for(var i=1;i<4;i++){var p=m[Math.floor(i*m.length/4)],L=RR(R,9,14)*sc;var tp=[p[0]+fx*dir*L*0.8,p[1]-L*0.7];s.push([p,tp]);}
    var bb=m[2];s.push([bb,[bb[0]+fx*14*sc,bb[1]-4]]);}
  antler(1);
  var head=LY(s,sol,blob(Q([[36,-108],[46,-112],[54,-102],[66,-92],[66,-86],[56,-84],[44,-92],[36,-98]]),5),0);eye(s,ox+fx*48*sc,gy-102*sc,1.3);s.push(Q([[38,-108],[30,-114],[37,-103]]));
  clipIn(s,hatch(Q([[56,-100],[70,-100],[70,-82],[56,-82]]),1.3,0),head,[]);
  [[34,0.6],[-30,-0.5]].forEach(function(l){limb(s,sol,Q([[l[0],-56],[l[0]+l[1]*4,-28],[l[0],-22],[l[0]+l[1]*2,0]]),3.4*sc,2*sc,0);s.push(Q([[l[0]-3,0],[l[0]+4,0]]));});
  var mane=LY(s,sol,blob(Q([[24,-62],[28,-84],[38,-102],[46,-94],[44,-72],[40,-52],[32,-46]]),5),0);s.push(Q(fringe(26,42,-52,10,3,R)));behind(s,hatch(mane,1.8,100),[]);
  var body=LY(s,sol,blob(Q([[-42,-58],[-38,-72],[-16,-76],[10,-76],[28,-74],[34,-60],[30,-48],[0,-46],[-30,-48]]),6),0);behind(s,hatch(body,RR(R,2.4,2.8),RR(R,60,75)),[]);
  antler(-1);
  [[24,0.6],[-38,-0.5]].forEach(function(l){limb(s,sol,Q([[l[0],-52],[l[0]+l[1]*4,-28],[l[0],-22],[l[0]+l[1]*2,0]]),3.2*sc,1.8*sc,0);});
  s.push(Q([[-42,-66],[-48,-62],[-44,-58]]));
  for(var i=0;i<RI(R,3,4);i++)pineT(bg,pick(R,[RR(R,8,70),RR(R,230,292)]),gy-6-RR(R,0,4),RR(R,0.8,1.2),2.4);
  return plain2(s,R,bg,sol,gy-6,RR(R,18,28),true);});
S('Orangutan',['Arms Wider Than Tall','Old Man of the Forest','Hanging Out','Rust-Red at Midday','Reaching for Figs'],function(R){
  var s=[],sol=[],ox=RR(R,140,160),oy=RR(R,120,128),sc=RR(R,1.25,1.35),fx=sgn(R),Q=Qf(ox,oy,sc,fx);
  var by=RR(R,20,30),brn=[[4,by+RR(R,-4,4)],[296,by+RR(R,4,12)]],bt=tube(brn,function(){return 5;});
  var hand=LY(s,sol,EP(ox+fx*30*sc,interpY(brn,ox+fx*30*sc)+2,5,5),0);
  var face=LY(s,sol,blob(Q([[-14,-50],[2,-54],[14,-46],[14,-30],[6,-22],[-8,-22],[-16,-34]]),5),0);
  s.push(circle(ox+fx*-4*sc,oy-42*sc,1.6));s.push(circle(ox+fx*6*sc,oy-42*sc,1.6));s.push(Q([[-6,-34],[0,-32],[6,-34]]));s.push(arc(ox+fx*1*sc,oy-28*sc,6*sc,2*sc,0,PI));
  var head=LY(s,sol,blob(Q([[-20,-50],[-6,-64],[12,-62],[22,-48],[18,-26],[0,-18],[-22,-30]]),5),RR(R,1.8,2.1),95);
  var arm1=limb(s,sol,[Q([[14,-40]])[0],Q([[26,-70]])[0],[ox+fx*30*sc,interpY(brn,ox+fx*30*sc)+4]],6*sc,4*sc,RR(R,1.8,2.2),95);s.push(spikes(tube(curve([Q([[14,-40]])[0],Q([[26,-70]])[0]],4),function(){return 6*sc;}).L,2,4,1));
  var arm2=limb(s,sol,Q([[-14,-36],[-36,-10],[-30,30],[-26,44]]),6*sc,4*sc,RR(R,1.8,2.2),95);s.push(Q([[-30,44],[-26,50],[-22,44]]));
  var leg1=limb(s,sol,Q([[10,6],[28,16],[30,36]]),6*sc,4*sc,1.9,95),leg2=limb(s,sol,Q([[-10,6],[-20,22],[-12,38]]),6*sc,4*sc,1.9,95);
  var body=LY(s,sol,blob(Q([[-20,-30],[0,-24],[18,-28],[22,-6],[14,12],[-12,12],[-24,-6]]),5),RR(R,1.8,2.1),85);
  s.push(Q(fringe(-30,-14,20,10,3,R)));
  LY(s,sol,bt.P,1.5,70);
  for(var k=0;k<RI(R,4,5);k++){var t=RR(R,0.02,0.98),bp=lerp(brn[0],brn[1],t),L=RR(R,20,34),a=PI/2+RR(R,-0.9,0.9);var tp=[bp[0]+Math.cos(a)*L,bp[1]+Math.sin(a)*L];LY(s,sol,lens(bp,tp,6),0);s.push([bp,tp]);}
  var bg=[];for(var v=0;v<RI(R,4,6);v++){var vx=RR(R,10,290);bg.push(curve([[vx,interpY(brn,vx)],[vx+RR(R,-14,14),100],[vx+RR(R,-10,10),196]],6));}
  for(var j=0;j<RI(R,2,3);j++){var lx=RR(R,10,290),lyy=RR(R,120,190),ang=RR(R,0,PI);var P=rot(lens([lx-16,lyy],[lx+16,lyy],7),lx,lyy,ang);bg.push(poly(P));H(bg,P,2.2,RR(R,0,180));}
  behind(s,bg,sol);behind(s,[rows(4,296,by+10,194,RR(R,8.5,9.5))],sol);return s;});

S('Rattlesnake',['Coiled on Warm Stone','Warning in the Tail','Diamonds in the Dust','Desert Noon, Stay Back','Tongue Testing the Air'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),cx=RR(R,140,160),fx=sgn(R),cy=gy-RR(R,20,24);
  var hx=cx+fx*RR(R,18,26),hy=cy-RR(R,62,72);
  var head=LY(s,sol,blob([[hx-fx*10,hy-6],[hx+fx*6,hy-8],[hx+fx*20,hy-2],[hx+fx*20,hy+4],[hx+fx*4,hy+8],[hx-fx*10,hy+6]],5),0);eye(s,hx+fx*8,hy-2,1.4);
  s.push([[hx+fx*20,hy+1],[hx+fx*28,hy+1],[hx+fx*31,hy-2]]);s.push([[hx+fx*28,hy+1],[hx+fx*31,hy+4]]);
  var neck=tube(curve([[hx-fx*6,hy+2],[hx-fx*18,hy+18],[hx-fx*6,hy+40],[cx,cy-14]],8),function(u){return 5+u*3;});LY(s,sol,neck.P,0);
  for(var i=2;i<neck.L.length-1;i+=3)s.push([neck.L[i],neck.R[i]]);behind(s,hatch(neck.P,1.6,45),sol.slice(0,1));
  var rt=[cx-fx*36,cy-20];for(var k=0;k<5;k++)LY(s,sol,EP(rt[0],rt[1]-k*5,3.6-k*0.3,2.6),0);
  for(var c=0;c<3;c++){var ry=cy-c*11,rx=50-c*10;var coil=blob([[cx-rx,ry],[cx-rx*0.6,ry-9],[cx+rx*0.6,ry-9],[cx+rx,ry],[cx+rx*0.6,ry+9],[cx-rx*0.6,ry+9]],6);var hid=sol.slice();LY(s,sol,coil,0);
    var z1=[],z2=[];for(var x=cx-rx;x<=cx+rx;x+=4.5){var u=Math.round((x-cx+rx)/4.5)%2;z1.push([x,ry+(u?-5:0)]);z2.push([x,ry+(u?5:0)]);}clipIn(s,[z1,z2],coil,hid);behind(s,hatch(coil,2,-30),hid);}
  var rock=LY(s,sol,stone(R,cx-90,cy+4,cx+90,gy+6),RR(R,3,3.6),RR(R,10,30));
  var sx=pick(R,[RR(R,30,60),RR(R,240,270)]),sh=RR(R,90,110);var sg=blob([[sx-6,gy],[sx-7,gy-sh*0.8],[sx,gy-sh],[sx+7,gy-sh*0.8],[sx+6,gy]],5);bg.push(poly(sg));H(bg,sg,2.2,90);
  [[-1,0.45],[1,0.6]].forEach(function(a){var y0=gy-sh*a[1];var arm=tube(curve([[sx+a[0]*6,y0],[sx+a[0]*20,y0+2],[sx+a[0]*20,y0-26]],5),function(){return 4.5;});bg.push(poly(arm.P));});
  return plain2(s,R,bg,sol,gy,RR(R,16,24));});
S('Salamander on a log',['Yellow Spots, Wet Moss','After the Rain','Leaf Litter Walker','Fire Lizard, Cold Skin','Toes on the Bark'],function(R){
  var s=[],sol=[],ly=RR(R,124,130),cx=RR(R,140,160),fx=sgn(R);
  var sp=curve([[cx-fx*120,ly-6],[cx-fx*60,ly-20],[cx,ly-18],[cx+fx*50,ly-22],[cx+fx*80,ly-26]],10);
  var head=LY(s,sol,blob([[cx+fx*64,ly-40],[cx+fx*90,ly-44],[cx+fx*114,ly-36],[cx+fx*116,ly-24],[cx+fx*96,ly-16],[cx+fx*66,ly-16]],5),0);
  var e=[cx+fx*96,ly-38];s.push(circle(e[0],e[1],5));H(s,EP(e[0],e[1],3.4,3.4),0.9,0);s.push([[cx+fx*116,ly-27],[cx+fx*96,ly-25]]);
  behind(s,hatch(head,1.5,30),[EP(e[0],e[1],6,6),EP(cx+fx*80,ly-30,6,4)]);
  [[0.62,1],[0.2,-1]].forEach(function(l){var p=sp[Math.floor(l[0]*sp.length)];limb(s,sol,[p,[p[0]+fx*14,p[1]+14],[p[0]+fx*24,p[1]+12]],6,3.6,1.4,0);var t=[p[0]+fx*24,p[1]+12];s.push([[t[0]+fx*7,t[1]-4],t,[t[0]+fx*8,t[1]],t,[t[0]+fx*7,t[1]+4]]);});
  var body=tube(sp,function(u){return u<0.6?4+u*22:17-(u-0.6)*10;});var B=LY(s,sol,body.P,0);
  var spots=[];for(var i=0;i<RI(R,9,12);i++){var p2=sp[Math.floor(RR(R,0.14,0.9)*sp.length)];spots.push(EP(p2[0]+RR(R,-6,6),p2[1]+RR(R,-6,4),RR(R,4,6.5),RR(R,2.6,4)));}spots.forEach(function(P){clipIn(s,[OP(P)],B,[]);});
  behind(s,hatch(B,1.5,RR(R,20,40)),spots);
  var L=blob([[4,ly-4],[296,ly-6],[296,ly+46],[4,ly+50]],4);LY(s,sol,L,0);var bk=[];for(var y=ly+6;y<ly+46;y+=RR(R,7,9))bk.push(wave(4,296,y,1.4,RR(R,18,30),R()*6));clipIn(s,[serp(bk)],L,[]);
  var bg=[];for(var x=14;x<296;x+=RR(R,40,60)){var w=RR(R,8,14);bg.push([[x,ly-4],[x,6],[x+w,6],[x+w,ly-4]]);H(bg,RP(x,6,x+w*0.4,ly-4),2.6,90);}
  bg.push(rows(4,296,ly+54,194,RR(R,7,9)));
  behind(s,bg,sol);return sky2(s,R,ly-6,sol);});
// ---- batch 18 chunk B: kitchen, food, objects, instruments ----
S('Tagine',['Cone Over the Stew','Steam Under Clay','Saffron Afternoon','Slow Lid, Slow Supper','Painted Earthenware'],function(R){
  var s=[],sol=[],ty=RR(R,168,174),cx=RR(R,140,160),W=RR(R,74,80),bh=RR(R,16,18),H=RR(R,96,104);
  var knob=LY(s,sol,blob([[cx-6,ty-bh-H-2],[cx,ty-bh-H-10],[cx+6,ty-bh-H-2],[cx+4,ty-bh-H+6],[cx-4,ty-bh-H+6]],4),1.2,30);
  var lid=[[cx-W*0.86,ty-bh]].concat(quad([cx-W*0.86,ty-bh],[cx-W*0.3,ty-bh-H*0.35],[cx-4,ty-bh-H+5],14)).concat(quad([cx+4,ty-bh-H+5],[cx+W*0.3,ty-bh-H*0.35],[cx+W*0.86,ty-bh],14));
  LY(s,sol,lid,0);
  [0.25,0.5,0.75].forEach(function(f,i){var yy=ty-bh-H*f*0.9,hw=W*0.86*(1-Math.pow(f,0.8))+3;s.push(arc(cx,yy,hw,3,0,PI));if(i===1){var z=[];for(var k=0;k<=12;k++){var a=k/12*PI;z.push([cx+hw*Math.cos(a),yy+3*Math.sin(a)+(k%2?-5:0)]);}s.push(z);}});
  clipIn(s,hatch(lid,RR(R,2,2.4),70),lid.filter(function(p){return p[0]>=cx+W*0.15;}).length>3?lid:lid,[RP(cx-W,ty-bh-H-20,cx+W*0.25,ty)]);
  var rim=EP(cx,ty-bh,W,7);var base=[[cx-W,ty-bh]].concat(quad([cx-W,ty-bh],[cx-W*0.9,ty+2],[cx-W*0.5,ty],10)).concat([[cx+W*0.5,ty]]).concat(quad([cx+W*0.5,ty],[cx+W*0.9,ty+2],[cx+W,ty-bh],10));
  behind(s,[OP(rim)],sol.slice());LY(s,sol,base,0);sol.push(rim);s.push(zz(cx-W*0.8,cx+W*0.8,ty-bh+5,ty-3,4));
  for(var k=0;k<3;k++){var sx=cx-W*0.5+k*W*0.5+RR(R,-6,6);s.push(curve([[sx,ty-bh-H-14],[sx+5,ty-bh-H-24],[sx-4,ty-bh-H-34],[sx+3,ty-bh-H-46]],5));}
  var bx=cx+(R()<0.5?-1:1)*(W+26),bw=RR(R,18,22);var bowl=[[bx-bw,ty-14]].concat(arc(bx,ty-14,bw,14,PI,0).reverse()).concat([[bx+bw,ty-14]]);LY(s,sol,bowl,1.8,80);
  for(var o=0;o<4;o++){var ocx=bx-bw*0.6+o*bw*0.4;LY(s,sol,EP(ocx,ty-17-(o%2)*4,5,3.5),1,30);}
  return onT(s,R,ty,sol);});

S('Croquembouche',['Tower of Choux','Spun Sugar Veil','Wedding Table Centerpiece','Caramel Threads','Stacked to the Top'],function(R){
  var s=[],sol=[],ty=RR(R,176,180),cx=RR(R,144,156),H=RR(R,140,150),B=RR(R,54,60),rows2=RI(R,11,13),rh=H/rows2;
  var cone=[[cx-B,ty-14],[cx,ty-14-H],[cx+B,ty-14]];
  var top=LY(s,sol,blob([[cx-5,ty-14-H-2],[cx,ty-14-H-12],[cx+5,ty-14-H-2],[cx,ty-14-H+4]],4),0);
  var puffs=[];for(var r=0;r<rows2;r++){var y=ty-14-r*rh,w=B*(1-r/rows2)+4,n=Math.max(2,Math.round(w*2/(rh*1.3)));var off=(r%2)*0.5;var p=[[cx-w,y]];for(var i=0;i<n;i++){var x0=cx-w+i*2*w/n,x1=x0+2*w/n;A(p,arc((x0+x1)/2,y,(x1-x0)/2,rh*0.75,PI,TAU).slice(1));}puffs.push(p);}
  puffs.reverse().forEach(function(p){LS(s,sol,p);});
  sol.push(cone);var cl=[];for(var r2=0;r2<rows2;r2++){var y2=ty-14-r2*rh-rh*0.45,w2=B*(1-(r2+0.45)/rows2);cl.push([[cx+w2*0.2,y2-1],[cx+w2*0.95,y2+1]]);}A(s,cl);
  behind(s,hatch(cone,RR(R,2.4,2.8),RR(R,60,70)),[RP(cx-B-4,ty-H-30,cx+B*0.2,ty)]);
  for(var t=0;t<RI(R,3,4);t++){var a=RR(R,0,6),th=[];for(var y3=ty-20;y3>ty-14-H*0.92;y3-=2){var w3=B*((ty-14-y3)/H)*-1+B+6;th.push([cx+w3*Math.sin(a+(ty-y3)/14),y3+2*Math.cos(a+(ty-y3)/9)]);}s.push(th);}
  var stand=[[cx-B-14,ty-14],[cx+B+14,ty-14],[cx+B+10,ty-9],[cx+10,ty-8],[cx+8,ty],[cx-8,ty],[cx-10,ty-8],[cx-B-10,ty-9]];LY(s,sol,stand,1.5,0);
  for(var f=0;f<RI(R,2,3);f++){var fx=cx+(f%2?1:-1)*RR(R,B+30,B+70);var fl=[[fx-10,ty-4],[fx-12,ty-30],[fx+12,ty-30],[fx+10,ty-4]];LY(s,sol,fl,0);LY(s,sol,RP(fx-2,ty-4,fx+2,ty),0);s.push(rows(fx-10,fx+10,ty-24,ty-8,3));}
  return onT(s,R,ty,sol);});

S('Pavlova',['Cloud on a Plate','Cream and Summer Berries','Crisp Shell, Soft Heart','Sunday Dessert','Meringue Ridges'],function(R){
  var s=[],sol=[],ty=RR(R,170,176),cx=RR(R,140,160),W=RR(R,86,94),H=RR(R,44,50),top=ty-12-H;
  var berries=[];for(var i=0;i<RI(R,9,12);i++){var bx=cx+RR(R,-W*0.75,W*0.75),by=top-RR(R,6,14)+Math.abs(bx-cx)*0.06,r=RR(R,4.5,6.5);if(berries.some(function(b){return Math.hypot(b[0]-bx,b[1]-by)<b[2]+r;}))continue;berries.push([bx,by,r]);}
  berries.sort(function(a,b){return b[1]-a[1];}).forEach(function(b,i){var P=EP(b[0],b[1],b[2],b[2]);LY(s,sol,P,0);if(i%3===0)behind(s,hatch(P,1,40),[]);else{s.push(circle(b[0],b[1],0.8));}});
  for(var l=0;l<RI(R,2,3);l++){var lx=cx+RR(R,-W*0.5,W*0.5),lyy=top-RR(R,14,20);var lf=lens([lx,lyy],[lx+RR(R,10,14),lyy-RR(R,6,10)],3.6);LY(s,sol,lf,0);s.push([lf[0],lf[Math.floor(lf.length/2)]]);}
  var cream=[[cx-W*0.92,top+8]];for(var x=cx-W*0.92;x<cx+W*0.92;x+=8)cream.push([x+4,top-RR(R,4,10)],[x+8,top+RR(R,0,4)]);cream.push([cx+W*0.92,top+8]);var CR=cream.concat(arc(cx,top+8,W*0.92,6,0,PI).slice(1));LY(s,sol,CR,0);
  s.push(wave(cx-W*0.8,cx+W*0.8,top+2,2,14,0));
  var body=[[cx-W*0.94,top+6],[cx-W,ty-14]].concat(arc(cx,ty-14,W,6,PI,0).slice(1)).concat([[cx+W*0.94,top+6]]);LY(s,sol,body,0);
  var rid=[],d=1;for(var x3=cx-W+6;x3<cx+W-4;x3+=5){var c1=[x3+RR(R,-1,1),top+8],c2=[x3+2,ty-10];var w3=curve([c1,[x3+3,(top+ty)/2],c2],4);if(d<0)w3.reverse();A(rid,w3);d=-d;}clipIn(s,[rid],body,[]);
  var plate=EP(cx,ty-8,W+18,9);LY(s,sol,plate,0);s.push(arc(cx,ty-8,W+10,6,0,PI));
  return onT(s,R,ty,sol);});

S('Swiss roll',['Spiral of Jam','Sliced for Tea','Rolled While Warm','Sponge and Cream','The Inside Story'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,130,150),r=RR(R,40,43),L=RR(R,110,124),fx=sgn(R),ex=cx+fx*L*0.4;
  var sl=[];for(var k=0;k<2;k++){var sx=ex+fx*(r*1.15+k*r*1.3+RR(R,6,12)),sy=ty-12-r*0.92+k*4;sl.push([sx,sy]);}
  sl.reverse().forEach(function(c,i){var P=EP(c[0],c[1],r*0.8,r*0.92);LY(s,sol,P,0);s.push(spiral(c[0],c[1],1,r*0.72,RR(R,3.2,3.8),R()*6).map(function(p){return [c[0]+(p[0]-c[0])*1.1*0.8/0.92*0.92/0.8,p[1]];}));var e2=[c[0]+fx*r*0.8,c[1]];s.push([[c[0]+fx*r*0.6,c[1]+r*0.6],[e2[0]+fx*3,c[1]+r*0.7]]);});
  var face=EP(ex,ty-12-r,r*0.42,r);var log=[[ex,ty-12-2*r]].concat(arc(cx-fx*L*0.6,ty-12-r,r*0.42,r,-PI/2,PI/2).map(function(p){return fx>0?[2*(cx-fx*L*0.6)-p[0],p[1]]:p;})).concat([[ex,ty-12]]);
  LY(s,sol,face,0);s.push(spiral(ex,ty-12-r,1,r*0.92,RR(R,6,7),R()*6).map(function(p){return [ex+(p[0]-ex)*0.42,p[1]];}));
  LY(s,sol,log,0);s.push(log.slice(1,-1).map(function(p){return [p[0],p[1]+3];}).slice(0,0));
  behind(s,hatch(log,RR(R,2,2.4),80),[face,RP(cx-200,ty-12-2*r-4,cx+200,ty-12-r*0.7)]);
  var plate=EP(cx+fx*10,ty-8,L*0.95,12);behind(s,[OP(plate)],sol.slice());s.push(arc(cx+fx*10,ty-8,L*0.85,8,0,PI));sol.push(plate);
  var kx=cx-fx*L*0.9,kn=[[kx,ty-4],[kx+fx*60,ty-14],[kx+fx*62,ty-11],[kx+fx*4,ty]];LY(s,sol,kn,0);LY(s,sol,[[kx-fx*34,ty+4],[kx,ty-4],[kx+fx*4,ty],[kx-fx*32,ty+9]],1.3,20);
  return onT(s,R,ty,sol);});

S('Brussels sprout stalk',['Winter Market Club','Knobs on a Stem','Frost-Sweet','Picked After the Freeze','Green Buttons'],function(R){
  var s=[],sol=[],ty=RR(R,170,176),a=RR(R,-0.32,-0.22)*(R()<0.5?1:-1),c=[150,ty-60],L=RR(R,230,250),sx=Math.cos(a),sy=Math.sin(a);
  var p0=[c[0]-sx*L/2,c[1]-sy*L/2],p1=[c[0]+sx*L/2,c[1]+sy*L/2];
  var leaves=[];for(var k=0;k<3;k++){var base=lerp(p0,p1,0.96),ang=a+RR(R,-1.1,1.1),Lf=RR(R,34,46);var tip=[base[0]+Math.cos(ang)*Lf,base[1]+Math.sin(ang)*Lf];var lf=lens(base,tip,RR(R,10,14));leaves.push([lf,base,tip]);}
  var spr=[];for(var t=0.06;t<0.9;t+=RR(R,0.05,0.065)){var q=lerp(p0,p1,t),side=spr.length%2?1:-1,off=RR(R,8,12)*side,rr=RR(R,9,11)*(1-t*0.25);spr.push([q[0]-sy*off,q[1]+sx*off,rr]);}
  spr.forEach(function(b){var P=EP(b[0],b[1],b[2],b[2]*0.9);LY(s,sol,P,0);s.push(arc(b[0],b[1],b[2]*0.6,b[2]*0.8,-PI*0.6,PI*0.4));s.push(arc(b[0],b[1],b[2]*0.95,b[2]*0.5,PI*0.1,PI*0.9));behind(s,hatch(P,1.8,45),[]);});
  leaves.forEach(function(l){LY(s,sol,l[0],2,0);s.push([l[1],l[2]]);});
  var st=tube([p0,p1],function(u){return 8-u*3;});LY(s,sol,st.P,0);s.push(st.L.slice(0,0));for(var i=0;i<6;i++){var q2=lerp(p0,p1,i/6+0.05);s.push([[q2[0]-sy*6,q2[1]+sx*6],[q2[0]+sy*2,q2[1]-sx*2]]);}
  s.push(spiral(p0[0],p0[1],1,7,2.2,0));
  var bd=[[20,ty-2],[280,ty-2],[284,ty+12],[16,ty+12]];LY(s,sol,bd,0);s.push(rows(20,280,ty+2,ty+10,4));
  return onT(s,R,ty+12,sol);});

S('Dragon fruit',['Pink Flames, White Heart','Cut Open at Breakfast','Scales and Seeds','Cactus Fruit','Tropical Morning'],function(R){
  var s=[],sol=[],ty=RR(R,168,174),fx=sgn(R),wx=150-fx*RR(R,50,60),hx=150+fx*RR(R,44,54);
  var hr=RR(R,40,44),hy=ty-hr*0.55;var cut=EP(hx,hy,hr,hr*0.62);var skinP=[[hx-hr,hy]].concat(arc(hx,hy+2,hr,hr*0.62+6,PI,0).reverse()).concat([[hx+hr,hy]]);
  LY(s,sol,cut,0);var fl=EP(hx,hy,hr*0.84,hr*0.5);s.push(OP(fl));
  [0.3,0.55,0.8].forEach(function(f){s.push(spikes(EP(hx,hy,hr*0.84*f,hr*0.5*f).concat([[hx+hr*0.84*f,hy]]),2,1.6,1));});
  LY(s,sol,skinP,1.6,80);
  var W=RR(R,52,58),Hh=RR(R,40,44),cy=ty-Hh;var body=blob([[wx-W,cy+4],[wx-W*0.6,cy-Hh*0.85],[wx+W*0.3,cy-Hh*0.95],[wx+W,cy-4],[wx+W*0.6,cy+Hh*0.8],[wx-W*0.5,cy+Hh*0.85]],6);
  var sc=[];for(var k=0;k<RI(R,9,11);k++){var t=k/10,bx=wx-W*0.9+t*W*1.8,by=cy+RR(R,-Hh*0.7,Hh*0.6),ang=-PI/2+RR(R,-0.5,0.5)+(t-0.5)*0.9,Ls=RR(R,18,26);var b0=[bx,by],tip=[bx+Math.cos(ang)*Ls,by+Math.sin(ang)*Ls];var P=lens(b0,tip,RR(R,5,7));sc.push(P);}
  sc.forEach(function(P){LY(s,sol,P,0);s.push([P[0],P[Math.floor(P.length/2)]]);});
  LY(s,sol,body,0);behind(s,hatch(body,RR(R,2.8,3.2),RR(R,30,50)),[]);
  var tip2=[wx+fx*(W+2),cy-6];s.push([tip2,[tip2[0]+fx*10,tip2[1]-8],[tip2[0]+fx*12,tip2[1]-4]]);
  var kx=150+fx*RR(R,-10,10),kn=[[kx-40,ty+8],[kx+30,ty+4],[kx+32,ty+7],[kx-38,ty+12]];
  var board=[[10,ty-2],[290,ty-2],[292,ty+14],[8,ty+14]];LY(s,sol,board,0);s.push(rows(10,290,ty+3,ty+12,3.5));
  return onT(s,R,ty+14,sol);});

S('Cheese wheels on shelves',['Aging in the Cellar','Rinds in Rows','Turned Every Week','The Patient Room','Wheels of Gold'],function(R){
  var s=[],sol=[],x0=RR(R,30,40),x1=300-x0,ys=[RR(R,66,70),RR(R,124,128),RR(R,182,186)];
  var cut=pick(R,[0,1,2]);
  ys.forEach(function(y,i){var x=x0+RR(R,4,10);while(x<x1-40){var w=RR(R,40,48),h=RR(R,22,26),cx=x+w/2;
      if(i===cut&&x>120&&x<170){var P=[[x,y],[x,y-h*0.7],[cx,y-h],[x+w,y-h*0.5],[x+w,y]];LY(s,sol,P,0);s.push([[x,y-h*0.7],[cx,y-h*0.25],[x+w,y-h*0.5]]);s.push([[cx,y-h*0.25],[cx,y]]);for(var k=0;k<4;k++){var hx=x+RR(R,4,w-6),hy=y-RR(R,3,h*0.3);s.push(OP(EP(hx,hy,1.6,1.2)));}cut=-1;x+=w+RR(R,4,8);continue;}
      var P2=[[x,y]].concat(arc(cx,y-h+3,w/2,3,PI,TAU)).concat([[x+w,y]]);P2=[[x,y],[x,y-h+3]].concat(arc(cx,y-h+3,w/2,4,PI,0).slice(1)).concat([[x+w,y]]);
      var top=EP(cx,y-h+3,w/2,4);LY(s,sol,top,0);LY(s,sol,P2,0);s.push([[x,y-4],[x+w,y-4]]);
      var sh=RP(x+w*0.72,y-h+5,x+w+1,y+1);clipIn(s,hatch(sh,1.8,90),P2,[top]);x+=w+RR(R,4,8);}
    var sh2=[[x0-6,y],[x1+6,y],[x1+6,y+7],[x0-6,y+7]];LY(s,sol,sh2,1.6,0);});
  [x0-2,x1+2].forEach(function(x){LY(s,sol,RP(x-4,8,x+4,196),1.6,90);});
  var bg=[];bg.push(brickS(4,4,296,196,RR(R,40,46),RR(R,17,19)));behind(s,bg,sol);return s;});

S('Theodolite on a tripod',['Measuring the Field','Bearing Zero','Line of Sight','Before the Road','Survey at Dawn'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,182,186),cx=RR(R,130,150),hy=RR(R,62,68);
  var tel=rot(rrect(cx-30,hy-34,cx+34,hy-22,5),cx,hy-28,RR(R,-0.12,0.08));LY(s,sol,tel,1.4,0);s.push(OP(EP(tel[0][0]+1,(tel[0][1]+tel[tel.length-1][1])/2,2,5)));
  var hd=[[cx-20,hy+12],[cx-20,hy-20],[cx-12,hy-24],[cx+12,hy-24],[cx+20,hy-20],[cx+20,hy+12]];LY(s,sol,hd,0);s.push(rect(cx-10,hy-14,cx+10,hy+4));H(s,RP(cx+10,hy-22,cx+20,hy+12),1.4,90);s.push(OP(EP(cx,hy-5,5,5)));for(var k=0;k<8;k++){var a=k/8*TAU;s.push([[cx+3*Math.cos(a),hy-5+3*Math.sin(a)],[cx+5*Math.cos(a),hy-5+5*Math.sin(a)]]);}
  var plate=rrect(cx-28,hy+12,cx+28,hy+22,3);LY(s,sol,plate,0);s.push(zz(cx-26,cx+26,hy+13,hy+21,3));
  var tb=rrect(cx-34,hy+22,cx+34,hy+30,2);LY(s,sol,tb,1.4,0);
  [[-1,0],[0,0.3],[1,0]].forEach(function(l){var top=[cx+l[0]*24,hy+30],ft=[cx+l[0]*RR(R,62,72)+l[1]*10,gy+(l[1]?6:0)];limb(s,sol,[top,lerp(top,ft,0.5),ft],4.2,2.2,0);s.push([lerp(top,ft,0.5),[lerp(top,ft,0.5)[0]+1,lerp(top,ft,0.5)[1]+1]]);s.push([[ft[0]-4,ft[1]],[ft[0]+4,ft[1]],[ft[0],ft[1]+5],[ft[0]-4,ft[1]]]);});
  s.push([[cx,hy+30],[cx,hy+70]]);s.push(arc(cx,hy+74,3,5,0,PI*2));
  var px=cx+RR(R,95,120),pole=RP(px-2.5,hy-20,px+2.5,gy);LY(s,sol,pole,0);for(var y=hy-20;y<gy;y+=16)H(s,RP(px-2.5,y,px+2.5,y+8),1,0);
  var fl=[[px+2,hy-20],[px+24,hy-14],[px+2,hy-8]];LY(s,sol,fl,1.3,30);
  var st=[[cx-110,gy-4],[cx-110,gy-14]];s.push(st);s.push([[cx-110,gy-14],[cx-100,gy-12],[cx-110,gy-10]]);
  var rd=[[4,gy-6],[296,gy-10]];bg.push(furrows([],R,gy,0)[0]);bg.push([[RR(R,120,160),gy],[RR(R,40,80),196]]);bg.push([[RR(R,170,200),gy],[RR(R,230,280),196]]);
  return plain2(s,R,bg,sol,gy,RR(R,16,26));});

S('Pocket knife',['Every Tool Unfolded','Camping Drawer','Ready for Anything','Red Handle, Many Blades','Small and Useful'],function(R){
  var s=[],sol=[],cx=RR(R,142,158),cy=RR(R,124,132),a0=RR(R,-0.08,0.08),L=RR(R,128,136),Hh=RR(R,34,38);
  var body=rot(rrect(cx-L/2,cy-Hh/2,cx+L/2,cy+Hh/2,Hh/2),cx,cy,a0);
  var piv1=rot([[cx-L/2+14,cy]],cx,cy,a0)[0],piv2=rot([[cx+L/2-14,cy]],cx,cy,a0)[0];
  var tools=[];
  var blade=[[0,-4],[70,-10],[96,-2],[84,6],[0,6]];tools.push([blade,piv1,PI+RR(R,0.35,0.55),1]);
  var saw=[[0,-4],[66,-5],[72,0],[66,5],[0,4]];tools.push([saw,piv1,PI-RR(R,0.35,0.55),2]);
  var bo=[[0,-3],[40,-4],[46,-10],[52,-6],[50,4],[0,3]];tools.push([bo,piv2,-RR(R,0.6,0.8),0]);
  var cs=[[0,-2],[22,-2],[30,-12],[38,-2],[44,-12],[50,-2],[52,2],[0,2]];tools.push([cs,piv2,RR(R,0.5,0.75),0]);
  var tt=[];
  tools.forEach(function(t){var P=t[0].map(function(p){var c=Math.cos(t[2]),sn=Math.sin(t[2]);return [t[1][0]+p[0]*c-p[1]*sn,t[1][1]+p[0]*sn+p[1]*c];});tt.push([P,t]);});
  LY(s,sol,body,0);s.push(OP(rot(rrect(cx-L/2+5,cy-Hh/2+5,cx+L/2-5,cy+Hh/2-5,Hh/2-5),cx,cy,a0)));
  behind(s,hatch(body,RR(R,1.8,2.2),a0*57+RR(R,40,60)),[rot(rrect(cx-14,cy-8,cx+14,cy+8,4),cx,cy,a0)]);s.push(OP(rot(rrect(cx-14,cy-8,cx+14,cy+8,4),cx,cy,a0)));
  [piv1,piv2].forEach(function(p){s.push(circle(p[0],p[1],3));});
  tt.forEach(function(q){var P=q[0],t=q[1];LY(s,sol,P,0);if(t[3]===1){var spine=P.slice(0,2);s.push(spine.map(function(p,i){return lerp(p,P[4-i>3?4:4],0.25);}));behind(s,hatch(P,1.6,t[2]*57+20),[]);}
    if(t[3]===2){var z=[];for(var i=0;i<=16;i++){var f=i/16*0.85+0.08,p=lerp(P[0],P[1],f);var nrm=[Math.sin(t[2])*-1,Math.cos(t[2])];z.push([p[0]+(i%2?nrm[0]*-3:0),p[1]+(i%2?nrm[1]*-3:0)]);}s.push(z);}});
  var map=[];var tb=[];for(var y=10;y<196;y+=RR(R,5.5,6.5))tb.push([[4,y],[296,y]]);for(var x=20;x<296;x+=RR(R,40,60)){var j=[];for(var y2=4;y2<=196;y2+=4)j.push([x+3*Math.sin(y2/20+x),y2]);tb.push(j);}
  behind(s,tb,sol);return s;});

S('Washboard and tub',['Monday Wash','Ridges and Suds','Grandmother\'s Laundry','Scrubbed by Hand','Bucket, Board and Bar'],function(R){
  var s=[],sol=[],gy=RR(R,178,184),cx=RR(R,140,160),tw=RR(R,70,76),th=RR(R,48,52),bx=cx+RR(R,-14,14),bw=RR(R,30,34);
  var soap=LY(s,sol,rot(rrect(bx+bw-6,gy-th-82,bx+bw+16,gy-th-72,3),bx+bw,gy-th-77,RR(R,-0.3,0.3)),1.2,45);
  var frame=[[bx-bw,gy-th+8],[bx-bw,gy-th-96],[bx+bw,gy-th-96],[bx+bw,gy-th+8]];
  var top=RP(bx-bw,gy-th-96,bx+bw,gy-th-70);LY(s,sol,top,0);s.push(zz(bx-bw+4,bx+bw-4,gy-th-92,gy-th-74,6).slice(0,0));s.push(rect(bx-bw+5,gy-th-92,bx+bw-5,gy-th-74));
  var ridge=RP(bx-bw+5,gy-th-66,bx+bw-5,gy-th+8);LY(s,sol,ridge,0);var rr=[],d=1;for(var y=gy-th-62;y<gy-th+8;y+=4){var w=[];for(var x=bx-bw+5;x<=bx+bw-5;x+=2)w.push([x,y+1.2*Math.sin(x)]);if(d<0)w.reverse();A(rr,w);d=-d;}clipIn(s,[rr],ridge,[]);
  LY(s,sol,frame,0);[[bx-bw-4,bx-bw],[bx+bw,bx+bw+4]].forEach(function(l){LY(s,sol,RP(l[0],gy-th-100,l[1],gy-th+14),1.2,90);});
  var foam=[[cx-tw-6,gy-th]];for(var x2=cx-tw-6;x2<cx+tw+6;x2+=9)A(foam,arc(x2+4.5,gy-th,4.5,RR(R,4,9),PI,TAU).slice(1));LY(s,sol,foam.concat([[cx+tw+6,gy-th+4],[cx-tw-6,gy-th+4]]),0);
  var shirt=blob([[cx+tw*0.3,gy-th-2],[cx+tw*0.5,gy-th-30],[cx+tw*0.9,gy-th-26],[cx+tw*1.05,gy-th+6]],5);LY(s,sol,shirt,0);s.push(zz(cx+tw*0.5,cx+tw*0.9,gy-th-22,gy-th,5));
  var rim=EP(cx,gy-th,tw+6,7);behind(s,[OP(rim)],sol.slice());var tub=[[cx-tw-6,gy-th],[cx-tw,gy],[cx+tw,gy],[cx+tw+6,gy-th]];LY(s,sol,tub,0);sol.push(rim);
  [gy-th+12,gy-12].forEach(function(y){s.push([[cx-tw-4,y],[cx+tw+4,y]]);s.push([[cx-tw-4,y+3],[cx+tw+4,y+3]]);});behind(s,hatch(tub,1.8,90),[RP(cx-tw-10,0,cx+tw*0.35,200)]);
  [[-1],[1]].forEach(function(d2){var hx=cx+d2[0]*(tw+8);s.push(arc(hx,gy-th+6,6,5,d2[0]>0?-PI/2:PI/2,d2[0]>0?PI/2:1.5*PI));});
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+6,194,RR(R,5.5,6.5)));var bw2=[];for(var x3=4;x3<296;x3+=RR(R,12,14))bw2.push(x3);bg.push(zz(4,296,8,gy,RR(R,7.5,8.5)));
  behind(s,bg,sol);return s;});

S('Newton\'s cradle',['Click, Click, Click','Momentum on the Desk','Five Steel Balls','Swing and Return','Office Physics'],function(R){
  var s=[],sol=[],ty=RR(R,174,178),cx=RR(R,142,158),W=RR(R,86,92),H=RR(R,104,112),r=RR(R,12.5,13.5),top=ty-14-H,by=top+H*0.78;
  var base=[[cx-W-8,ty],[cx-W-4,ty-14],[cx+W+4,ty-14],[cx+W+8,ty]];
  var lift=RR(R,0.55,0.8)*(R()<0.5?1:-1);
  var balls=[];for(var i=0;i<5;i++){var bx=cx+(i-2)*2*r,a=(i===0&&lift<0)?lift:(i===4&&lift>0)?lift:0;var px=bx,py=top+4;var L=by-py;var c=[px+Math.sin(a)*L,py+Math.cos(a)*L];balls.push([c,px,a]);}
  balls.forEach(function(b){var c=b[0];var P=EP(c[0],c[1],r,r);LY(s,sol,P,0);behind(s,hatch(P,1.4,45),[EP(c[0]-r*0.35,c[1]-r*0.35,r*0.45,r*0.45),RP(c[0]-r-2,c[1]-r-2,c[0]+r*0.1,c[1]+r*0.3)]);s.push(arc(c[0],c[1],r*0.75,r*0.75,PI*1.1,PI*1.4));
    var hk=[c[0]-Math.sin(b[2])*(r+3),c[1]-Math.cos(b[2])*(r+3)];s.push(OP(EP(hk[0],hk[1],2,2)));[-1,1].forEach(function(d){LS(s,sol,[[b[1]+d*10,top+4],hk]);});});
  [[-1],[1]].forEach(function(d){var x=cx+d[0]*W;LY(s,sol,[[x-2.5,ty-14],[x-2.5,top+4],[x+2.5,top+4],[x+2.5,ty-14]],0);});
  LY(s,sol,[[cx-W-2,top],[cx+W+2,top],[cx+W+2,top+5],[cx-W-2,top+5]],0);
  LY(s,sol,base,1.6,0);
  if(lift){var mb=balls[lift>0?4:0][0];for(var k=1;k<4;k++)s.push(arc(cx+(lift>0?1:-1)*(2*r*2)*1,top+4,by-top-4+k*0+0,by-top-4,0,0).length?arc(mb[0],mb[1],r+4+k*4,r+4+k*4,lift>0?PI*0.6:-PI*0.4,lift>0?PI*1.0:0):[]);}
  return onT(s,R,ty,sol);});

S('Ironing board',['Sunday Shirts','Steam and Starch','Creases Out','Pressing Matters','The Last Sleeve'],function(R){
  var s=[],sol=[],gy=RR(R,182,186),cx=RR(R,140,160),bt=RR(R,98,106),fx=sgn(R),L=RR(R,124,132);
  var bx0=cx-fx*L*0.55,bx1=cx+fx*L*0.6;
  var ix=cx+fx*RR(R,10,30),iron=[[ix-fx*26,bt-6],[ix-fx*26,bt-20],[ix+fx*4,bt-22],[ix+fx*26,bt-8],[ix+fx*30,bt-6]];LY(s,sol,iron,0);
  var hdl=[[ix-fx*20,bt-20],[ix-fx*18,bt-34],[ix+fx*10,bt-34],[ix+fx*14,bt-22]];LS(s,sol,hdl);s.push([[ix-fx*16,bt-30],[ix+fx*8,bt-30]]);behind(s,hatch(iron,1.4,0),[]);s.push([[ix-fx*24,bt-9],[ix+fx*26,bt-9]]);
  for(var k=0;k<3;k++){var sx=ix+fx*RR(R,0,22);s.push(curve([[sx,bt-24],[sx+4,bt-34],[sx-3,bt-44],[sx+2,bt-54]],5));}
  var cord=curve([[ix-fx*26,bt-14],[ix-fx*50,bt-10],[ix-fx*70,bt+20],[ix-fx*60,gy-20],[ix-fx*80,gy]],6);LS(s,sol,cord);
  var sh=blob([[bx0+fx*30,bt-4],[bx0+fx*30,bt-14],[bx0+fx*70,bt-16],[bx0+fx*82,bt-6],[bx0+fx*90,bt+30],[bx0+fx*76,bt+34],[bx0+fx*72,bt+2],[bx0+fx*40,bt+2],[bx0+fx*32,bt+36],[bx0+fx*20,bt+30]],4);
  LY(s,sol,sh,0);s.push([[bx0+fx*44,bt-15],[bx0+fx*52,bt-10],[bx0+fx*58,bt-15]]);for(var b=0;b<3;b++)s.push(circle(bx0+fx*52,bt-6+b*6,1));
  var board=[[bx0,bt]].concat(arc(bx0+fx*12,bt-6,12,6,fx>0?PI/2:PI/2,fx>0?1.5*PI:-PI/2)).concat([[bx1-fx*30,bt-12],[bx1,bt-6],[bx1-fx*30,bt]]);
  board=[[bx0,bt],[bx0,bt-12],[bx1-fx*34,bt-12],[bx1,bt-6],[bx1-fx*34,bt]];LY(s,sol,board,0);s.push(zz(bx0+2*fx,bx1-fx*36,bt-11,bt-1,6).map(function(p){return p;}).slice(0,0));H(s,board,2.2,fx*60);
  var lx0=cx-fx*30,lx1=cx+fx*40;[[lx0,cx+fx*RR(R,50,60)],[lx1,cx-fx*RR(R,40,50)]].forEach(function(l){limb(s,sol,[[l[0],bt],[lerp([l[0],bt],[l[1],gy],0.5)[0],lerp([l[0],bt],[l[1],gy],0.5)[1]],[l[1],gy]],2.2,2.2,0);s.push([[l[1]-5,gy],[l[1]+5,gy]]);});
  return room(s,R,gy,sol,'stripes');});

S('Gyroscope',['Spinning on a Point','Balance Against Falling','Steady Axis','Toy Physics','Precession'],function(R){
  var s=[],sol=[],ty=RR(R,172,176),cx=RR(R,140,160),cy=RR(R,88,94),Rr=RR(R,52,56),tilt=RR(R,0.25,0.4)*(R()<0.5?1:-1);
  function T(P){return rot(P,cx,cy,tilt);}
  var axis=T([[cx,cy-Rr-14],[cx,cy+Rr+10]]);s.push(axis);s.push(OP(EP(axis[0][0],axis[0][1],3,3)));
  var disk=T(EP(cx,cy,Rr*0.86,Rr*0.22));var rimT=T(EP(cx,cy-4,Rr*0.86,Rr*0.22));LY(s,sol,rimT,0);LY(s,sol,disk,0);clipIn(s,hatch(T(RP(cx-Rr,cy-6,cx+Rr,cy+Rr*0.22)),1.4,tilt*57),disk,[rimT]);
  s.push(T(EP(cx,cy-4,Rr*0.3,Rr*0.08)).concat([T(EP(cx,cy-4,Rr*0.3,Rr*0.08))[0]]));
  var ring=T(EP(cx,cy,Rr,Rr));var ring2=T(EP(cx,cy,Rr-5,Rr-5));LY(s,sol,ring,0);s.push(OP(ring2));clipIn(s,[spiral(cx,cy,Rr-4.5,Rr-0.5,3,0)].map(T),ring,[]);
  var ring3=T(EP(cx,cy,Rr,Rr*0.28).map(function(p){return [p[0],p[1]];}));s.push(OP(ring3));
  for(var k=1;k<4;k++)s.push(T(arc(cx,cy,Rr+6+k*5,Rr*0.3+k*3,PI*0.15,PI*0.55)));
  var tip=axis[1];var tw=[[tip[0]-26,ty-60],[tip[0]-24,ty-66],[tip[0]+24,ty-66],[tip[0]+26,ty-60]];
  var ped=[[tip[0]-3,tip[1]],[tip[0]-6,ty-66],[tip[0]+6,ty-66],[tip[0]+3,tip[1]]];LY(s,sol,ped,0);
  var col=[[tip[0]-10,ty-66],[tip[0]-14,ty-10],[tip[0]+14,ty-10],[tip[0]+10,ty-66]];LY(s,sol,col,0);s.push(zz(tip[0]-12,tip[0]+12,ty-62,ty-14,4).slice(0,0));behind(s,hatch(col,1.6,90),[RP(0,0,tip[0]+2,200)]);
  var bs=[[tip[0]-34,ty],[tip[0]-30,ty-10],[tip[0]+30,ty-10],[tip[0]+34,ty]];LY(s,sol,bs,1.6,0);
  var str=curve([[tip[0]+40,ty-4],[tip[0]+70,ty-14],[tip[0]+96,ty-4],[tip[0]+110,ty-10]],6);s.push(str);
  return onT(s,R,ty,sol);});

S('Steel drum',['Island Afternoon','Notes Hammered In','Pan on a Stand','Calypso Hour','Rubber Tips on Steel'],function(R){
  var s=[],sol=[],gy=RR(R,182,186),cx=RR(R,140,160),cy=RR(R,92,98),rx=RR(R,82,88),ry=RR(R,34,38),dep=RR(R,26,30);
  var st1=[];[[-1,0.1],[1,0.1]].forEach(function(d){var p0=[cx+d[0]*rx*0.6,cy+ry*0.6+dep],p1=[cx+d[0]*rx*0.9,gy];var t=tube([p0,p1],function(){return 2;});st1.push(t.P);});
  var sticks=[];[[-1],[1]].forEach(function(d){var a=[cx+d[0]*RR(R,20,40),cy-ry-RR(R,16,26)],b=[a[0]+d[0]*RR(R,30,40),a[1]-RR(R,16,26)];var t=tube([a,b],function(){return 1.4;});LY(s,sol,t.P,0);LY(s,sol,EP(a[0],a[1],4,4),1,0);});
  var top=EP(cx,cy,rx,ry);LY(s,sol,top,0);var in1=EP(cx,cy+2,rx-6,ry-4);s.push(OP(in1));
  var notes=[];for(var i=0;i<9;i++){var a=i/9*TAU,nx=cx+Math.cos(a)*(rx-24),ny=cy+2+Math.sin(a)*(ry-12);notes.push(EP(nx,ny,RR(R,10,13),RR(R,5,6.5)));}for(var j=0;j<3;j++){var a2=j/3*TAU+0.5;notes.push(EP(cx+Math.cos(a2)*(rx*0.25),cy+2+Math.sin(a2)*ry*0.22,RR(R,8,10),RR(R,4,5)));}
  notes.forEach(function(P){s.push(OP(P));});behind(s,hatch(in1,2.4,0),notes);
  var side=[[cx-rx,cy]].concat(arc(cx,cy+dep,rx,ry,PI,0).reverse()).concat([[cx+rx,cy]]);LY(s,sol,side,0);s.push(arc(cx,cy+dep*0.5,rx,ry,0,PI));behind(s,hatch(side,1.8,90),[RP(cx-rx-4,0,cx+rx*0.3,200)]);
  st1.forEach(function(P){LY(s,sol,P,1,90);});LY(s,sol,[[cx-rx*0.95,gy-30],[cx+rx*0.95,gy-30],[cx+rx*0.95,gy-27],[cx-rx*0.95,gy-27]],0);
  var bg=[];var palmx=pick(R,[RR(R,20,40),RR(R,260,280)]);bg.push(curve([[palmx,gy],[palmx+6,gy-60],[palmx-2,gy-120]],6));bg.push(curve([[palmx+6,gy],[palmx+12,gy-60],[palmx+4,gy-120]],6));
  for(var f=0;f<6;f++){var ang=-PI/2+(f-2.5)*0.5,tp=[palmx+2+Math.cos(ang)*44,gy-120+Math.sin(ang)*30+20];bg.push(spikes(quad([palmx+2,gy-122],[palmx+2+Math.cos(ang)*30,gy-140],tp,10),1,4,1));}
  bg.push(waterS(R,4,296,gy-30,gy-6,6,1));return plain2(s,R,bg,sol,gy-6,0,true);});

S('Marimba',['Rosewood Keys','Low Notes Ring Long','Four Mallets','Tubes Below the Bars','Warm Wood Tone'],function(R){
  var s=[],sol=[],gy=RR(R,182,186),x0=RR(R,30,36),x1=300-x0,n=RI(R,12,13),fx=sgn(R),y0=RR(R,92,98);
  for(var m=0;m<2;m++){var mx=150+(m?1:-1)*RR(R,20,40),my=y0-RR(R,40,50),a=[mx,my],b=[mx+(m?1:-1)*RR(R,20,30),my+RR(R,30,36)];var t=tube([a,b],function(){return 1.4;});LY(s,sol,t.P,0);LY(s,sol,EP(a[0],a[1],5.5,5),1.1,30);}
  var bars=[];for(var i=0;i<n;i++){var f=i/(n-1),w=(x1-x0)/n-3,bx=x0+i*(x1-x0)/n,len=fx>0?54-f*26:28+f*26;var P=rrect(bx,y0-4,bx+w,y0-4+len,2);LY(s,sol,P,0);s.push([[bx+2,y0+6],[bx+2,y0+len-10],[bx+w-2,y0+len-10]]);s.push(circle(bx+w/2,y0+2,1));bars.push([bx,w,len]);}
  var rail=[[x0-6,y0+8],[x1+6,y0+8],[x1+6,y0+13],[x0-6,y0+13]];behind(s,[OP(rail)],sol.slice());
  bars.forEach(function(b){var tx=b[0]+b[1]/2,tl=b[2]+RR(R,10,20);LY(s,sol,[[tx-3.5,y0+b[2]-2],[tx-3.5,y0+tl+20],[tx+3.5,y0+tl+20],[tx+3.5,y0+b[2]-2]],0);});
  var fr=[[x0-10,y0+20],[x1+10,y0+20],[x1+10,y0+26],[x0-10,y0+26]];LY(s,sol,fr,1.4,0);
  [x0,x1].forEach(function(x){LY(s,sol,RP(x-4,y0+26,x+4,gy-6),1.6,90);var wh=EP(x,gy-4,4,4);LY(s,sol,wh,0);});
  LY(s,sol,[[x0,gy-34],[x1,gy-34],[x1,gy-30],[x0,gy-30]],0);
  var f=[];floorS(f,R,gy,14);behind(s,f,sol);behind(s,[rows(4,296,8,y0-14,RR(R,6,7))],sol);return s;});

S('Washtub bass',['Porch Rhythm','One String, Deep Note','Broomstick and Bucket','Jug Band Night','Thump on the Boards'],function(R){
  var s=[],sol=[],gy=RR(R,178,184),cx=RR(R,130,150),tw=RR(R,48,52),th=RR(R,44,48),fx=sgn(R);
  var tb=gy-th,pole=[cx+fx*8,tb-4],ptop=[cx+fx*RR(R,30,40),RR(R,22,28)];
  var stick=tube([pole,ptop],function(){return 3;});LY(s,sol,stick.P,1.4,0);s.push([[ptop[0]-fx*4,ptop[1]+12],[ptop[0]+fx*6,ptop[1]+14]]);
  var strg=[[ptop[0]-fx*1,ptop[1]+10],[cx,tb-6]];s.push(strg);for(var k=1;k<4;k++){var m=lerp(strg[0],strg[1],0.5);s.push(arc(m[0],m[1],4+k*5,10+k*6,fx>0?-0.4:PI-0.4,fx>0?0.4:PI+0.4));}
  var top=EP(cx,tb,tw*0.62,6);LY(s,sol,top,0);s.push(OP(EP(cx,tb,4,2)));
  var tub=[[cx-tw*0.62,tb],[cx-tw,gy],[cx+tw,gy],[cx+tw*0.62,tb]];LY(s,sol,tub,0);
  [tb+12,gy-10].forEach(function(y){var w=tw*0.62+(y-tb)/th*tw*0.38;s.push([[cx-w,y],[cx+w,y]]);s.push([[cx-w,y+3],[cx+w,y+3]]);});behind(s,hatch(tub,1.6,90),[RP(cx-tw-4,0,cx+tw*0.3,200)]);
  [[-1],[1]].forEach(function(d){s.push(arc(cx+d[0]*(tw*0.8),tb+16,6,5,d[0]>0?-PI/2:PI/2,d[0]>0?PI/2:1.5*PI));});
  var ch=cx+fx*RR(R,90,110);var chair=[[ch-18,gy],[ch-18,gy-40],[ch-14,gy-40],[ch-14,gy-34],[ch+14,gy-34],[ch+14,gy-96],[ch+18,gy-96],[ch+18,gy]];LY(s,sol,[[ch-20,gy-40],[ch+20,gy-40],[ch+20,gy-36],[ch-20,gy-36]],1,0);
  [ch-18,ch+16].forEach(function(x){LY(s,sol,RP(x,gy-36,x+3,gy),0);});LY(s,sol,RP(ch+14,gy-96,ch+18,gy-40),0);s.push(rows(ch-14+28*0+0,ch+14,gy-90,gy-46,8).map(function(p){return [p[0],p[1]];}).slice(0,0));for(var y2=gy-90;y2<gy-44;y2+=9)s.push([[ch+14,y2],[ch+18,y2]]);
  var jug=[[ch-6,gy-40]].concat(quad([ch-6,gy-40],[ch-16,gy-60],[ch-6,gy-72],10)).concat([[ch-4,gy-80],[ch+4,gy-80],[ch+6,gy-72]]).concat(quad([ch+6,gy-72],[ch+16,gy-60],[ch+6,gy-40],10));LY(s,sol,jug,1.6,60);
  var bg=[];bg.push([[4,gy],[296,gy]]);var pl=[];for(var y=gy+6;y<196;y+=RR(R,6,7))pl.push([[4,y],[296,y]]);bg.push(serp(pl));
  bg.push(zz(4,296,10,gy,RR(R,7,8)));bg.push([[4,10],[296,10]]);var win2=RP(RR(R,20,40),40,RR(R,80,100),110);if(Math.abs(win2[0][0]-cx)>70)bg.push(OP(win2));
  behind(s,bg,sol);return s;});

// ---- batch 18 chunk C: instruments, vehicles, places, plants, weather ----
S('Sousaphone',['Brass Around the Shoulders','Bell to the Back Row','Marching Bass','Oompah Afternoon','Big Loop, Low Note'],function(R){
  var s=[],sol=[],gy=RR(R,182,186),fx=sgn(R),cx=RR(R,140,156),cy=RR(R,116,122),bx=cx+fx*RR(R,30,40),by=RR(R,58,64),br=RR(R,48,52);
  var bell=EP(bx,by,br,br);LY(s,sol,bell,0);s.push(spiral(bx,by,6,br-3,RR(R,5.5,6.5),R()*6));s.push(circle(bx,by,br-6));
  var neck=tube(curve([[bx-fx*br*0.4,by+br*0.9],[bx-fx*br*0.5,by+br*1.4],[cx-fx*30,cy+10],[cx,cy+44]],8),function(u){return 10-u*4;});LY(s,sol,neck.P,0);behind(s,hatch(neck.P,1.6,fx*45),[]);
  var vb=[[cx+fx*6,cy-8],[cx+fx*30,cy-8],[cx+fx*30,cy+20],[cx+fx*6,cy+20]];LY(s,sol,vb,0);for(var k=0;k<3;k++){var vx=cx+fx*(10+k*8);LY(s,sol,RP(vx-2.5,cy-20,vx+2.5,cy-8),0);LY(s,sol,EP(vx,cy-22,3.5,2),0);}
  s.push(zz(Math.min(cx+fx*8,cx+fx*28),Math.max(cx+fx*8,cx+fx*28),cy-6,cy+18,4));
  var loop=[];for(var i=0;i<=60;i++){var a=-PI*0.2+i/60*TAU*0.92;loop.push([cx+Math.cos(a)*62,cy+30+Math.sin(a)*42]);}var lt=tube(loop,function(){return 7;});LY(s,sol,lt.P,0);behind(s,hatch(lt.P,1.5,90),[RP(cx-80,0,cx-10,200)]);
  s.push(arc(cx,cy+30,62,42,0,TAU*0.92));
  var mp=tube(curve([[cx-fx*20,cy-6],[cx-fx*36,cy-24],[cx-fx*50,cy-30]],5),function(){return 2.4;});LY(s,sol,mp.P,0);LY(s,sol,EP(cx-fx*52,cy-30,3,5),1,0);
  var st=[[cx-6,cy+72],[cx-4,gy],[cx+4,gy],[cx+6,cy+72]];LY(s,sol,st,1.2,90);s.push([[cx-30,gy],[cx+30,gy]]);s.push([[cx-24,gy],[cx,gy-18],[cx+24,gy]]);
  var bg=[];for(var x=4;x<296;x+=RR(R,26,32)){bg.push(curve([[x,10],[x+6,60],[x-4,120],[x+4,gy]],6));}var top=[[4,10]];for(var x2=4;x2<296;x2+=24)A(top,arc(x2+12,10,12,8,PI,0).slice(1));bg.push(top);
  var f=[];floorS(f,R,gy,14);A(bg,f);behind(s,bg,sol);behind(s,[rows(4,296,22,gy-6,RR(R,9,10))],sol);return s;});

S('Tubular bells',['Chimes of the Orchestra','Struck Once, Ringing Long','Eight Bright Tubes','Hammer and Brass','Cathedral in a Frame'],function(R){
  var s=[],sol=[],gy=RR(R,182,186),x0=RR(R,64,72),x1=300-x0,n=RI(R,8,9),top=RR(R,30,36),fx=sgn(R);
  var hm=[150+fx*RR(R,20,50),RR(R,60,80)];var ht=tube([hm,[hm[0]+fx*RR(R,40,50),hm[1]+RR(R,30,40)]],function(){return 1.6;});LY(s,sol,ht.P,0);LY(s,sol,rot(rrect(hm[0]-9,hm[1]-5,hm[0]+9,hm[1]+5,4),hm[0],hm[1],0.4*fx),1.2,0);
  var bar=[[x0-10,top],[x1+10,top],[x1+10,top+8],[x0-10,top+8]];LY(s,sol,bar,1.6,0);
  for(var i=0;i<n;i++){var f=i/(n-1),tx=x0+12+f*(x1-x0-24),len=fx>0?126-f*44:82+f*44,tw=RR(R,6,7);var T=rrect(tx-tw,top+18,tx+tw,top+18+len,2);LY(s,sol,T,0);s.push([[tx-tw*0.4,top+24],[tx-tw*0.4,top+12+len]]);behind(s,hatch(T,1.5,90),[RP(tx-tw-2,0,tx+tw*0.3,200)]);LY(s,sol,RP(tx-tw-1,top+18,tx+tw+1,top+24),0);s.push([[tx-3,top+8],[tx,top+18],[tx+3,top+8]]);}
  [x0-6,x1+6].forEach(function(x){LY(s,sol,RP(x-3.5,top,x+3.5,gy-8),1.4,90);LY(s,sol,[[x-22,gy],[x-18,gy-8],[x+18,gy-8],[x+22,gy]],1.4,0);});
  var damp=[[x0,top+150],[x1,top+150]];LS(s,sol,[[x0-6,gy-40],[x1+6,gy-40]]);
  var f=[];floorS(f,R,gy,16);behind(s,f,sol);behind(s,[rows(4,296,8,gy-10,RR(R,7,8))],sol);return s;});

S('Gyrocopter',['Rotor Turning Lazy','Open Cockpit, Clear Sky','Autogyro at the Airfield','Pusher Prop','Low and Slow Over the Field'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),cx=RR(R,140,156),fx=sgn(R),Q=Qf(cx,gy,1.2,fx);
  var rot1=Q([[-110,-108],[110,-100],[110,-97],[-110,-105]]);LY(s,sol,rot1,0);LY(s,sol,Q([[-4,-110],[4,-110],[4,-100],[-4,-100]]),0);
  var mast=Q([[-4,-100],[4,-100],[6,-56],[-6,-56]]);LY(s,sol,mast,1.4,90);
  var helm=blob(Q([[8,-74],[14,-80],[20,-76],[20,-66],[10,-64]]),4);LY(s,sol,helm,1.2,30);
  var ws=Q([[22,-70],[30,-66],[30,-56]]);s.push(ws);
  var body=blob(Q([[-30,-58],[-10,-62],[16,-62],[36,-56],[46,-44],[40,-34],[10,-28],[-28,-34],[-36,-46]]),5);LY(s,sol,body,0);s.push(curve(Q([[-24,-44],[10,-48],[40,-42]]),5));behind(s,hatch(body,RR(R,2,2.4),fx*30),[blob(Q([[-20,-58],[20,-60],[20,-50],[-20,-50]]),3)]);
  var boom=Q([[-30,-46],[-80,-50],[-80,-46],[-30,-40]]);LY(s,sol,boom,0);
  var fin=Q([[-74,-48],[-90,-80],[-100,-80],[-96,-46],[-80,-40]]);LY(s,sol,fin,1.6,80);
  var prop=Q([[-42,-80],[-38,-80],[-36,-20],[-40,-20]]);LY(s,sol,prop,0);LY(s,sol,EP(cx-fx*40*1.2,gy-50*1.2,5,5),1,0);
  [[30],[-20]].forEach(function(w){var c=Q([[w[0],-10]])[0];var P=EP(c[0],c[1],10,10);LY(s,sol,P,0);s.push(circle(c[0],c[1],4));behind(s,hatch(P,1.4,30),[EP(c[0],c[1],5,5)]);LS(s,sol,[c,Q([[w[0]*0.6,-34]])[0]]);});
  LY(s,sol,EP(Q([[-82,-38]])[0][0],Q([[-82,-38]])[0][1],4,4),0);
  var ws2=[];var wsx=pick(R,[RR(R,20,50),RR(R,250,280)]);bg.push([[wsx,gy],[wsx,gy-70]]);var sock=[[wsx,gy-70],[wsx+fx*30,gy-66],[wsx+fx*30,gy-60],[wsx,gy-58]];bg.push(poly(sock));H(bg,[[wsx+fx*10,gy-69],[wsx+fx*20,gy-67],[wsx+fx*20,gy-61],[wsx+fx*10,gy-59]],1.2,90);
  var rw=[[4,gy+10],[296,gy+6]];bg.push(rw);bg.push(rows(4,296,gy+14,194,RR(R,6,7)));
  return plain2(s,R,bg,sol,gy,RR(R,12,20));});

S('Caboose',['Last Car on the Line','Cupola Lookout','Red at the End','Brakeman\'s Perch','Rear Platform Wave'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,180),cx=RR(R,140,156),L=RR(R,94,100),Hh=RR(R,52,56),by=gy-24;
  var cup=[[cx-20,by-Hh],[cx-18,by-Hh-22],[cx+18,by-Hh-22],[cx+20,by-Hh]];LY(s,sol,[[cx-24,by-Hh-22],[cx+24,by-Hh-22],[cx+22,by-Hh-27],[cx-22,by-Hh-27]],1.4,0);LY(s,sol,cup,0);win(s,cx-14,by-Hh-18,12,10,0);win(s,cx+2,by-Hh-18,12,10,0);
  LY(s,sol,[[cx-L-6,by-Hh],[cx+L+6,by-Hh],[cx+L+2,by-Hh-6],[cx-L-2,by-Hh-6]],1.4,0);
  var box=RP(cx-L,by-Hh,cx+L,by);LY(s,sol,box,0);
  var wins=[];[-0.65,-0.3,0.3,0.65].forEach(function(f){var wx=cx+f*L-8;wins.push(RP(wx,by-Hh+10,wx+16,by-Hh+28));win(s,wx,by-Hh+10,16,18,0);});
  var dr=RP(cx-9,by-Hh+8,cx+9,by-4);s.push(rect(cx-9,by-Hh+8,cx+9,by-4));
  clipIn(s,[zz(cx-L+3,cx+L-3,by-Hh+2,by-2,RR(R,4,5))],box,wins.concat([dr]));
  [[-1],[1]].forEach(function(d){var ex=cx+d[0]*L;var pl=[[ex,by],[ex+d[0]*16,by],[ex+d[0]*16,by-4],[ex,by-4]];LY(s,sol,pl,1,0);s.push([[ex+d[0]*16,by-4],[ex+d[0]*16,by-28],[ex,by-28]]);s.push(zz(Math.min(ex,ex+d[0]*16),Math.max(ex,ex+d[0]*16),by-28,by-4,4));LY(s,sol,RP(ex+d[0]*6-2,by-Hh-6,ex+d[0]*6+2,by-Hh+2),0);
    var ld=ex-d[0]*6;ladder(s,[ld,by],[ld,by-Hh],6,6);});
  [[-0.6],[0.6]].forEach(function(t){var wx=cx+t[0]*L;var tr=[[wx-28,by],[wx+28,by],[wx+24,by+10],[wx-24,by+10]];LY(s,sol,tr,1.4,0);[-14,14].forEach(function(o){var c=[wx+o,gy-9];var P=EP(c[0],c[1],8.5,8.5);LY(s,sol,P,0);s.push(circle(c[0],c[1],3));});});
  var tr2=[];tr2.push([[4,gy],[296,gy]]);tr2.push([[4,gy+3],[296,gy+3]]);var ties=[],d2=1;for(var x=6;x<296;x+=RR(R,9,11)){if(d2>0)ties.push([x,gy+3],[x-3,gy+10]);else ties.push([x-3,gy+10],[x,gy+3]);d2=-d2;}tr2.push(ties);A(bg,tr2);
  bg.push(rows(4,296,gy+14,194,RR(R,6,7)));var tp=pick(R,[RR(R,20,40),RR(R,260,280)]);bg.push([[tp,gy],[tp,gy-110]]);[gy-104,gy-96].forEach(function(y){bg.push([[tp-14,y],[tp+14,y]]);});
  return plain2(s,R,bg,sol,gy-2,RR(R,14,22),true);});

S('Clothesline with laundry',['Monday Breeze','Pegs and Sheets','Drying in the Sun','Washing Day','Shirts Waving at the Fence'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),p0=[RR(R,20,30),RR(R,50,58)],p1=[RR(R,270,280),RR(R,44,54)],sag=RR(R,14,20);
  var line=quad(p0,[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2+sag*2],p1,40);
  var x=p0[0]+RR(R,10,16),items=[];while(x<p1[0]-30){var k=pick(R,['shirt','sheet','sock','towel','dress']);var w=k==='sheet'?RR(R,50,60):k==='sock'?RR(R,12,14):k==='towel'?RR(R,30,36):RR(R,34,40);if(x+w>p1[0]-8)break;items.push([k,x,w]);x+=w+RR(R,4,9);}
  items.forEach(function(it){var k=it[0],xa=it[1],w=it[2],ya=interpY(line,xa),yb=interpY(line,xa+w),P,g=0;
    if(k==='shirt'){P=[[xa,ya],[xa+w,yb],[xa+w+8,yb+14],[xa+w-2,yb+18],[xa+w-4,yb+52],[xa+4,ya+52],[xa+2,ya+18],[xa-8,ya+14]];g=RR(R,2.6,3);}
    else if(k==='sheet'){P=[[xa,ya]];for(var i=0;i<=8;i++)P.push([xa+w*i/8,ya+(yb-ya)*i/8+RR(R,62,70)+(i%2?3:0)]);P=[[xa,ya]].concat(P.slice(1)).concat([[xa+w,yb]]);P=[[xa,ya]].concat(P.slice(1).reverse().reverse());P=[[xa,ya],[xa,ya+66]].concat(wave(xa,xa+w,ya+66,2.5,w/3,0).slice(1)).concat([[xa+w,yb]]);}
    else if(k==='sock'){P=[[xa,ya],[xa+w,yb],[xa+w,yb+20],[xa+w+8,yb+28],[xa+w+6,yb+34],[xa-2,yb+28]];g=1.4;}
    else if(k==='towel'){P=[[xa,ya],[xa+w,yb],[xa+w,yb+44],[xa,ya+44]];}
    else{P=[[xa,ya],[xa+w,yb],[xa+w-2,yb+12],[xa+w+8,yb+56],[xa-8,ya+56],[xa+2,ya+12]];}
    LY(s,sol,P,0);if(g)behind(s,hatch(P,g,RR(R,20,70)),[]);if(k==='towel')clipIn(s,[rows(xa,xa+w,ya+8,ya+40,4)],P,[]);if(k==='sheet')A(s,[[[xa+w*0.3,ya+4],[xa+w*0.35,ya+60]],[[xa+w*0.7,yb+4],[xa+w*0.65,yb+60]]]);if(k==='dress')clipIn(s,[zz(xa-8,xa+w+8,ya+30,ya+56,6)],P,[]);
    [[xa+3,ya],[xa+w-3,yb]].forEach(function(c){LY(s,sol,[[c[0]-1.5,c[1]-5],[c[0]+1.5,c[1]-5],[c[0]+1.5,c[1]+6],[c[0]-1.5,c[1]+6]],0);});});
  s.push(line);
  [p0,p1].forEach(function(p){LY(s,sol,RP(p[0]-3,p[1]-10,p[0]+3,gy+2),1.4,90);LY(s,sol,RP(p[0]-12,p[1]-10,p[0]+12,p[1]-6),0);});
  bg.push(comb(4,296,gy-2,RR(R,28,34),RR(R,9,11)));bg.push([[4,gy-24],[296,gy-24]]);gnd(bg,R,gy,RR(R,4.6,5.4));
  treeR(bg,R,pick(R,[RR(R,60,90),RR(R,210,240)]),gy-30,RR(R,18,22),2.4);
  return fin2(s,R,bg,sol,gy-34);});

S('Crab pots on a dock',['Stacked for the Season','Wire and Rope','Before the Boats Go Out','Harbour Morning','Floats and Traps'],function(R){
  var s=[],sol=[],dy=RR(R,138,144),wy=RR(R,156,160),cx=RR(R,130,160);
  var pots=[[cx-62,dy,48],[cx-12,dy,48],[cx+38,dy,46],[cx-38,dy-38,46],[cx+12,dy-38,46]];if(R()<0.6)pots.push([cx-14,dy-76,44]);
  pots.slice().reverse().forEach(function(p){var x=p[0],y=p[1],w=p[2],h=36,d=10;var F=RP(x,y-h,x+w,y),T=[[x,y-h],[x+d,y-h-d*0.6],[x+w+d,y-h-d*0.6],[x+w,y-h]],S2=[[x+w,y-h],[x+w+d,y-h-d*0.6],[x+w+d,y-d*0.6],[x+w,y]];
    LY(s,sol,F,0);clipIn(s,hatch(F,RR(R,5.4,6),45).concat(hatch(F,RR(R,5.4,6),-45)),F,[]);s.push([[x,y-h/2],[x+w,y-h/2]]);LY(s,sol,T,0);LY(s,sol,S2,1.6,90);
    if(R()<0.5){var bx=x+w*0.5,b=EP(bx,y-h*0.5,6,4);s.push(OP(b));}});
  var buoys=[];for(var b2=0;b2<RI(R,2,3);b2++){var bx2=cx+(b2%2?1:-1)*RR(R,90,110)+RR(R,-6,6);var B=blob([[bx2-8,dy],[bx2-9,dy-22],[bx2-5,dy-30],[bx2+5,dy-30],[bx2+9,dy-22],[bx2+8,dy]],4);LY(s,sol,B,0);behind(s,hatch(B,1.4,0),[RP(bx2-12,dy-20,bx2+12,dy-10)]);s.push([[bx2,dy-30],[bx2,dy-42]]);}
  var cx2=cx+RR(R,70,80)*(R()<0.5?1:-1);s.push(spiral(cx2,dy-5,2,14,4.5,0).map(function(p){return [p[0],dy-5+(p[1]-dy+5)*0.45];}));
  var dk=RP(4,dy,296,dy+7);LY(s,sol,dk,0);s.push(zz(6,294,dy,dy+7,RR(R,6,8)));for(var x=12;x<296;x+=RR(R,34,40)){LY(s,sol,RP(x-3,dy+7,x+3,196),1.4,90);}
  var bg=[];bg.push(waterS(R,4,296,wy,194,RR(R,8,9),1.2));bg.push([[4,wy-36],[296,wy-36]]);hills(bg,R,wy-36,RR(R,14,22),4);
  var boat=[[RR(R,200,240),wy-36]];behind(s,bg,sol);return sky2(s,R,wy-38,sol);});

S('Beach umbrellas',['Stripes Along the Shore','August Afternoon','Shade by the Water','Three Umbrellas, One Sea','Towels and Tides'],function(R){
  var s=[],sol=[],bg=[],sy=RR(R,108,116),n=RI(R,3,4);
  var us=[];for(var i=0;i<n;i++){var ux=30+(i+0.5)*240/n+RR(R,-12,12),base=RR(R,170,188),r=RR(R,40,48),top=base-RR(R,74,90),tilt=RR(R,-0.25,0.25);us.push([ux,base,r,top,tilt]);}
  us.sort(function(a,b){return b[1]-a[1];}).forEach(function(u){var ux=u[0],base=u[1],r=u[2],top=u[3],t=u[4];
    var C=rot([[ux-r,top]].concat(arc(ux,top,r,r*0.5,PI,TAU).slice(1)),ux,top,t);var sc2=rot(scallopOutline([[ux+r,top],[ux-r,top]]).length?[[ux-r,top]].concat(arc(ux,top,r,r*0.5,PI,TAU)).slice(0,0):[],ux,top,t);
    var bot=[];for(var k=0;k<8;k++){var a=ux+r-k*r/4;bot=bot.concat(arc(a-r/8,top,r/8,3,0,PI).slice(k?1:0));}var P=C.concat(rot(bot,ux,top,t).slice(1));LY(s,sol,P,0);
    for(var k2=1;k2<8;k2++){var a2=PI+k2*PI/8;var rim=rot([[ux+r*Math.cos(a2),top+r*0.5*Math.sin(a2)]],ux,top,t)[0];var ap=rot([[ux,top-r*0.5]],ux,top,t)[0];s.push([ap,[ux+(rim[0]-ux)*1,top+(rim[1]-top)+2]]);}
    for(var k3=0;k3<8;k3+=2){var a0=PI+k3*PI/8,a1=a0+PI/8,ap2=rot([[ux,top-r*0.5]],ux,top,t)[0];var seg=[ap2].concat(rot(arc(ux,top,r,r*0.5,a0,a1),ux,top,t)).concat([[ux+r*Math.cos(a1),top+3]]);clipIn(s,hatch(seg,1.6,40),P,[]);}
    var pole=[[ux-1.5,top],[ux-1.5,base],[ux+1.5,base],[ux+1.5,top]];LY(s,sol,rot(pole,ux,top,t*0.2),0);
    if(R()<0.6){var cx=ux+RR(R,10,22)*(R()<0.5?1:-1);var ch=[[cx-14,base],[cx-6,base-24],[cx+10,base-24],[cx+14,base]];LY(s,sol,[[cx-16,base-8],[cx+16,base-8],[cx+12,base-26],[cx-8,base-26]],0);clipIn(s,[zz(cx-16,cx+16,base-26,base-8,5)],[[cx-16,base-8],[cx+16,base-8],[cx+12,base-26],[cx-8,base-26]],[]);s.push([[cx-14,base],[cx+10,base-20]]);s.push([[cx+14,base],[cx-6,base-20]]);}});
  bg.push([[4,sy],[296,sy]]);bg.push(waterS(R,4,296,sy+4,sy+30,RR(R,6,7),1));bg.push(wave(4,296,sy+34,2,40,0));sand(bg,R,sy+40,RR(R,7,9));
  return fin2(s,R,bg,sol,sy-2);});

S('Pigeon loft',['Homing Birds on the Roof','Landing Board at Dusk','Coop Above the Yard','Racing Flock Home','Slats and Feathers'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,180,184),cx=RR(R,140,156),W=RR(R,76,82),fy=RR(R,128,134),Hh=RR(R,56,62);
  var birds=[];for(var i=0;i<RI(R,4,6);i++){var bx=cx-W+14+i*(2*W-28)/5+RR(R,-4,4);birds.push(bx);}
  var lb=[[cx-W-10,fy-Hh*0.4],[cx+W+10,fy-Hh*0.4],[cx+W+10,fy-Hh*0.4+4],[cx-W-10,fy-Hh*0.4+4]];
  birds.forEach(function(bx,i){var d=i%2?1:-1;perched(s,bx,fy-Hh*0.4,RR(R,4.5,5.5),d);});
  LY(s,sol,lb,1,0);
  var roof=[[cx-W-14,fy-Hh],[cx,fy-Hh-RR(R,30,36)],[cx+W+14,fy-Hh]];
  var rb=[];for(var k=0;k<2;k++){var px=cx+(k?1:-1)*RR(R,30,50),py=interpY(roof,px)-6;perched(s,px,py+2,5,k?1:-1);}
  LY(s,sol,roof,0);clipIn(s,[scallopRows(cx-W-14,cx+W+14,fy-Hh-34,fy-Hh,8,5)],roof,[]);
  var box=RP(cx-W,fy-Hh,cx+W,fy);LY(s,sol,box,0);var holes=[];for(var j=0;j<4;j++){var hx=cx-W+14+j*(2*W-28)/3;var hp=archP(hx,fy-Hh*0.4,6,4);holes.push(hp);s.push(hp);}
  clipIn(s,[zz(cx-W+2,cx+W-2,fy-Hh+2,fy-2,RR(R,5,6))],box,holes.map(function(h){return h.concat([[h[h.length-1][0],h[0][1]]]);}));
  var wire=RP(cx-W+8,fy-Hh*0.3+6,cx+W-8,fy-6);clipIn(s,hatch(wire,4,45).concat(hatch(wire,4,-45)),wire,[]);s.push(OP(wire));
  [cx-W+6,cx+W-6,cx-W*0.3,cx+W*0.3].forEach(function(x){LY(s,sol,RP(x-3,fy,x+3,gy),1.4,90);});ladder(s,[cx+W*0.6,gy],[cx+W*0.75,fy],8,6);
  bg.push(brickS(4,gy-RR(R,40,50),296,gy,RR(R,18,22),RR(R,8,10)).slice(0,1).concat([]));var wl=brickS(4,gy-44,296,gy,RR(R,18,22),RR(R,8,10));
  A(bg,[wl]);var ch=pick(R,[RR(R,20,40),RR(R,250,270)]);bg.push(poly(RP(ch,gy-100,ch+20,gy-44)));H(bg,RP(ch,gy-100,ch+20,gy-44),3,0);bg.push(poly(RP(ch-3,gy-106,ch+23,gy-100)));
  bg.push(rows(4,296,gy+6,194,6));
  return fin2(s,R,bg,sol,gy-46);});

S('Folly tower',['Ruin Built as a Ruin','Gothic on the Hill','Ivy at the Arches','Eyecatcher','A Lord\'s Fancy'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),cx=RR(R,136,156),w=RR(R,30,34),th=RR(R,128,140),ty=gy-th;
  var tw=[[cx-w-4,gy],[cx-w,ty]].concat(merlons(cx-w,cx+w*0.2,ty,6,8).slice(1)).concat([[cx+w*0.3,ty+8],[cx+w*0.6,ty+3],[cx+w*0.8,ty+16],[cx+w,ty+12],[cx+w+4,gy]]);
  var ivy=[];for(var i=0;i<RI(R,9,12);i++){var vx=cx+RR(R,-w,w*0.2),vy=RR(R,ty+40,gy-6);ivy.push(EP(vx,vy,RR(R,5,8),RR(R,4,6)));}
  ivy.forEach(function(P){LY(s,sol,P,1.2,RR(R,0,180));});
  var wins=[gothic(cx,ty+56,7,14),gothic(cx,gy-12,10,24)];if(R()<0.6)wins.push(gothic(cx-w*0.55,ty+90,4,10));
  wins.forEach(function(W2){LY(s,sol,W2.concat([[W2[W2.length-1][0],W2[0][1]]]),1.2,0);});
  LY(s,sol,tw,0);clipIn(s,[brickS(cx-w-6,ty,cx+w+6,gy,RR(R,12,14),RR(R,7,8))],tw,[]);behind(s,hatch(tw,2,80),[RP(cx-60,0,cx+w*0.3,200)]);
  var ruin=[[cx+w+4,gy],[cx+w+4,gy-40],[cx+w+20,gy-34],[cx+w+34,gy-46],[cx+w+42,gy-30],[cx+w+54,gy-24],[cx+w+60,gy]];LY(s,sol,ruin,0);clipIn(s,[brickS(cx+w,gy-50,cx+w+62,gy,12,7)],ruin,[]);LY(s,sol,archP(cx+w+30,gy,8,10).concat([[cx+w+38,gy]]),0);
  var hill=[];for(var x=4;x<=296;x+=4)hill.push([x,gy-8+Math.pow((x-cx)/150,2)*30]);bg.push(hill);bg.push(rows(4,296,gy+6,194,RR(R,6,7)));
  for(var t=0;t<RI(R,2,3);t++){var tx=pick(R,[RR(R,20,70),RR(R,220,280)]);treeR(bg,R,tx,interpY(hill,tx),RR(R,12,16),2.4);}
  for(var sh=0;sh<RI(R,2,3);sh++){var sx=pick(R,[RR(R,30,90),RR(R,210,270)]);sheep(bg,[],sx,interpY(hill,sx)+RR(R,10,20),5,sgn(R));}
  return fin2(s,R,bg,sol,interpY(hill,4)-2>gy-8?gy-10:gy-10);});

S('Rondavels',['Round Houses Under Thatch','Valley of Cones','Painted Walls at Sunset','Three Neighbours','Below the Escarpment'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),n=RI(R,2,3);
  var hs=[];for(var i=0;i<n;i++){var hx=60+i*(180/(n-1||1))+RR(R,-10,10),r=RR(R,30,38)*(i===1?1.15:1),base=gy+RR(R,-6,6)+(i===1?8:0);hs.push([hx,base,r]);}
  hs.sort(function(a,b){return b[1]-a[1];}).forEach(function(h){var hx=h[0],b=h[1],r=h[2],wh=r*0.9,ry=r*0.22;
    var dr=archP(hx+RR(R,-r*0.3,r*0.3),b+ry*0.6,6,10);
    var roof=[[hx-r-6,b-wh]].concat(arc(hx,b-wh,r+6,ry+2,PI,0).slice(1)).concat([[hx+r+6,b-wh],[hx+3,b-wh-r*1.2],[hx-3,b-wh-r*1.2]]);LY(s,sol,roof,0);
    var fan2=[],d=1;for(var k=0;k<=16;k++){var a=PI-k*PI/16,bp=[hx+(r+6)*Math.cos(a),b-wh+(ry+2)*Math.sin(a)],tp=[hx,b-wh-r*1.15];if(d>0)fan2.push(bp,lerp(bp,tp,0.92));else fan2.push(lerp(bp,tp,0.92),bp);d=-d;}clipIn(s,[fan2],roof,[]);s.push(wave(hx-r-6,hx+r+6,b-wh+ry+4,1.4,6,0).slice(0,0));
    var wall=[[hx-r,b-wh+ry],[hx-r,b]].concat(arc(hx,b,r,ry,PI,0).slice(1)).concat([[hx+r,b-wh+ry]]);LY(s,sol,wall,0);s.push(dr.concat([[dr[dr.length-1][0],dr[0][1]]]));
    var band=[[hx-r,b-10]].concat(arc(hx,b-10,r,ry,PI,0).slice(1)).concat(arc(hx,b,r,ry,0,PI).slice(1));behind(s,hatch(band,1.6,45),[dr]);
    behind(s,hatch(wall,2.2,90),[RP(hx-r-4,0,hx+r*0.35,200),dr]);});
  peaks(bg,R,gy-40,RR(R,50,70),RI(R,2,3),3);var ms=[];var mesa=[[4,gy-40],[40,gy-70],[120,gy-74],[150,gy-60],[220,gy-62],[260,gy-80],[296,gy-76],[296,gy-40]];
  bg.push([[4,gy-6],[296,gy-6]]);bg.push(tufts(4,296,gy-6,4,R));bg.push(rows(4,296,gy+4,194,RR(R,6,7)));hills(bg,R,gy-8,RR(R,14,22),4);
  return fin2(s,R,bg,sol,gy-40);});

S('Dragon tree',['Umbrella of Blades','Red Resin, Old Trunk','Island Elder','A Thousand Years Standing','Forked Again and Again'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,180,186),cx=RR(R,140,160),ty=RR(R,120,128);
  var tips=[];function fork(p,a,L,d){var q=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L];var t=tube([p,q],function(u){return (5.5-d*1.2)*(1-u*0.25);});LY(s,sol,t.P,0);if(d<3){fork(q,a-RR(R,0.35,0.55),L*RR(R,0.72,0.82),d+1);fork(q,a+RR(R,0.35,0.55),L*RR(R,0.72,0.82),d+1);}else tips.push(q);}
  var tr=[[cx-12,gy],[cx-8,ty],[cx+8,ty],[cx+12,gy]];
  var top0=[cx,ty+2];fork(top0,-PI/2-0.7,RR(R,30,34),0);fork(top0,-PI/2,RR(R,26,30),0);fork(top0,-PI/2+0.7,RR(R,30,34),0);
  tips.forEach(function(q){s.push(spikes(arc(q[0],q[1]+2,10,5,PI*1.05,TAU-0.05*PI),1,RR(R,6,9),1));});
  var crown=[];tips.forEach(function(q){crown.push(q);});
  var cr=blob(tips.slice().sort(function(a,b){return a[0]-b[0];}).filter(function(_,i){return i%2===0;}).map(function(q){return [q[0],q[1]-8];}).concat([[cx+70,ty-30],[cx-70,ty-30]].slice(0,0)),4);
  LY(s,sol,tr,0);behind(s,hatch(tr,1.8,80),[]);s.push(curve([[cx-4,gy],[cx-2,ty+30],[cx+2,ty+8]],5));
  var rk=[];rocks(bg,[],R,4,296,gy+4,RR(R,10,16),RI(R,6,8));bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+6,194,RR(R,6,7)));bg.push(waterS(R,4,296,gy-30,gy-6,RR(R,6,7),0.9));bg.push([[4,gy-30],[296,gy-30]]);
  return fin2(s,R,bg,sol,gy-32);});

S('Protea',['King of the Fynbos','Crown of Pink Bracts','Sugarbush in Bloom','Cape Flower','Artichoke Heart, Pink Coat'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,80,88),r=RR(R,30,34),fx=sgn(R);
  var core=EP(cx,cy,r*0.9,r*0.75);LY(s,sol,core,0);s.push(spiral(cx,cy,1,r*0.82,RR(R,6,7),0).map(function(p){return [p[0],cy+(p[1]-cy)*0.85];}));
  var br=[];for(var ring=0;ring<2;ring++){var n=ring?14:11;for(var i=0;i<n;i++){var a=PI+0.15+i/(n-1)*(PI-0.3)*(1)+(ring?0.05:0);a=-PI*0.05-i/(n-1)*PI*1.1;var L=r*(ring?1.9:1.5)*RR(R,0.9,1.1),b0=[cx+Math.cos(a)*r*0.7,cy+Math.sin(a)*r*0.55],tp=[cx+Math.cos(a)*L,cy+Math.sin(a)*L*0.85+(ring?-6:-4)];if(tp[1]>cy+r*0.3)continue;br.push([ring,lens(b0,tp,ring?7:6),b0,tp]);}}
  br.filter(function(b){return b[0]===0;}).forEach(function(b){LY(s,sol,b[1],0);s.push([b[2],b[3]]);});
  br.filter(function(b){return b[0]===1;}).forEach(function(b){LY(s,sol,b[1],0);s.push([b[2],b[3]]);});
  var low=[];for(var k=0;k<9;k++){var a2=PI*0.15+k*PI*0.7/8,b1=[cx+Math.cos(a2)*r*0.6,cy+Math.sin(a2)*r*0.5],t2=[cx+Math.cos(a2)*r*1.2,cy+Math.sin(a2)*r*1.1+6];LY(s,sol,lens(b1,t2,5),1.2,30);}
  var stem=tube(curve([[cx,cy+r*0.9],[cx+fx*6,cy+70],[cx-fx*4,196]],6),function(){return 3;});LY(s,sol,stem.P,0);
  for(var l=0;l<RI(R,4,5);l++){var p=stem.L[Math.floor(RR(R,0.3,0.9)*stem.L.length)],d=l%2?1:-1,tp=[p[0]+d*RR(R,30,40),p[1]-RR(R,10,24)];var lf=lens(p,tp,RR(R,7,9));LY(s,sol,lf,0);s.push([p,tp]);behind(s,hatch(lf,1.6,d*40),[]);}
  var vz=[[cx-34,196],[cx-30,150],[cx-14,140],[cx+14,140],[cx+30,150],[cx+34,196]];LY(s,sol,vz,0);behind(s,hatch(vz,2,80),[RP(cx-40,0,cx+10,200)]);
  var bg=[];bg.push(rows(4,296,8,192,RR(R,6.5,7.5)));behind(s,bg,sol);return s;});

S('Sweet peas on canes',['Ruffles Up the Wigwam','Scent of June','Tendrils Climbing','Cut and Come Again','Pastel Butterflies'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),cx=RR(R,140,156),tp=[cx+RR(R,-4,4),RR(R,18,26)],n=RI(R,5,6);
  var feet=[];for(var i=0;i<n;i++)feet.push([cx-70+i*140/(n-1)+RR(R,-6,6),gy]);
  var flw=[];feet.forEach(function(f,i){var c=lerp(f,tp,0.12);for(var k=0;k<3;k++){var t=RR(R,0.15,0.85),p=lerp(f,tp,t),d=k%2?1:-1;flw.push([p[0]+d*RR(R,6,12),p[1]+RR(R,-4,4),RR(R,6.5,8.5)]);}});
  flw.forEach(function(f){var x=f[0],y=f[1],r=f[2];var std=blob([[x-r,y],[x-r*0.8,y-r*0.9],[x,y-r*1.2],[x+r*0.8,y-r*0.9],[x+r,y],[x,y+r*0.2]],4);var keel=lens([x-r*0.5,y+r*0.4],[x+r*0.5,y+r*0.4],r*0.3);LY(s,sol,keel,0);LY(s,sol,std,0);s.push(arc(x,y,r*0.55,r*0.6,PI,TAU));behind(s,hatch(std,1.8,RR(R,20,70)),[]);});
  feet.forEach(function(f){var vine=[];for(var t=0;t<=1;t+=0.04){var p=lerp(f,tp,t);vine.push([p[0]+4*Math.sin(t*30),p[1]]);}LS(s,sol,vine);for(var k2=0;k2<2;k2++){var q=vine[Math.floor(RR(R,0.2,0.8)*vine.length)];LS(s,sol,spiral(q[0]+4,q[1],4,0.5,1.5,0));var lf=lens(q,[q[0]+RR(R,-12,12),q[1]+RR(R,-10,-4)],3.6);LY(s,sol,lf,0);}});
  feet.forEach(function(f){var cane=tube([f,tp],function(){return 1.4;});LY(s,sol,cane.P,0);for(var k=1;k<6;k++){var q=lerp(f,tp,k/6);s.push([[q[0]-2,q[1]],[q[0]+2,q[1]]]);}});
  var tie=[];for(var k=0;k<4;k++)tie.push(lerp(tp,[tp[0]+(k%2?3:-3),tp[1]+6],k/3));s.push(tie);
  var bed=[[4,gy],[296,gy]];bg.push(bed);bg.push(rows(4,296,gy+6,194,RR(R,5,6)));for(var j=0;j<RI(R,8,12);j++){var cx2=RR(R,8,292),cy2=RR(R,gy+4,192);bg.push(OP(EP(cx2,cy2,RR(R,2,3),1.4)));}
  bg.push(comb(4,296,gy-2,RR(R,40,48),RR(R,10,12)));bg.push([[4,gy-30],[296,gy-30]]);
  return fin2(s,R,bg,sol,gy-50);});

S('Bromeliad',['Red Spike, Green Rosette','Tank Full of Rain','Jungle on the Sill','Bracts Like Flames','Air and Water'],function(R){
  var s=[],sol=[],ty=RR(R,174,178),cx=RR(R,140,158),py=ty-RR(R,44,50),fx=sgn(R);
  var sp=[cx+fx*RR(R,-4,4),py-RR(R,96,106)];var spike=[];var n=RI(R,7,8);
  for(var i=0;i<n;i++){var t=i/n,y=py-10-(py-10-sp[1])*t,w=16*(1-t*0.7),side=i%2?1:-1;var b=[[cx,y+6],[cx+side*w,y-4],[cx+side*w*0.4,y-14]];var B=b.concat([[cx,y-6]]);spike.push(B);}
  spike.reverse().forEach(function(B){LY(s,sol,B,1.4,30);});LY(s,sol,[[cx-4,py-8],[cx-3,sp[1]+4],[cx+3,sp[1]+4],[cx+4,py-8]],0);
  var lv=[];for(var k=0;k<RI(R,11,13);k++){var a=-PI*0.95+k/12*PI*0.9+RR(R,-0.05,0.05),L=RR(R,70,96),c=[cx+Math.cos(a)*L*0.55,py+Math.sin(a)*L*0.3-20],tp=[cx+Math.cos(a)*L,py+Math.sin(a)*L*0.5+RR(R,-6,20)];lv.push([a,L,tp,c]);}
  lv.sort(function(a,b){return Math.abs(Math.cos(b[0]))-Math.abs(Math.cos(a[0]));}).reverse().forEach(function(l){var base=[cx,py];var sp2=quad(base,l[3],l[2],14);var t=tube(sp2,function(u){return 8*(1-u)+0.6;});LY(s,sol,t.P,0);s.push(sp2.slice(0,12));if(Math.cos(l[0])*fx>0)behind(s,hatch(t.P,1.6,l[0]*57),[]);});
  var pot=[[cx-34,py+2],[cx+34,py+2],[cx+26,ty],[cx-26,ty]];LY(s,sol,pot,0);LY(s,sol,RP(cx-38,py-4,cx+38,py+6),0);behind(s,hatch(pot,2,90),[RP(cx-40,0,cx+10,200)]);s.push(zz(cx-36,cx+36,py-3,py+5,6));
  return onT(s,R,ty,sol);});

S('Lenticular cloud over a peak',['Saucer on the Summit','Wave Cloud at Dusk','Stacked Lenses','Wind You Cannot See','Mountain Wearing a Hat'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),px=RR(R,130,170),ph=RR(R,72,80);
  var cl=[];var n=RI(R,3,4),cy=ph-RR(R,18,24);for(var i=0;i<n;i++){var w=RR(R,90,110)-i*14,h=RR(R,9,12),y=cy-i*h*1.2,x=px+RR(R,-8,8);var P=blob([[x-w,y],[x-w*0.5,y-h],[x+w*0.5,y-h*1.05],[x+w,y],[x+w*0.5,y+h*0.5],[x-w*0.5,y+h*0.5]],6);cl.push(P);}
  cl.forEach(function(P,i){LY(s,sol,P,0);var y0=P.reduce(function(m,p){return Math.max(m,p[1]);},0);clipIn(s,[rows(4,296,y0-6,y0,2.5)],P,[]);});
  var mt=[[4,gy-30],[px-110,gy-50],[px-50,ph+30],[px-16,ph+8],[px,ph],[px+20,ph+14],[px+60,ph+40],[px+120,gy-46],[296,gy-34],[296,gy],[4,gy]];LY(s,sol,mt,0);
  var snow=[[px-50,ph+30],[px-16,ph+8],[px,ph],[px+20,ph+14],[px+60,ph+40],[px+40,ph+34],[px+28,ph+44],[px+10,ph+30],[px-8,ph+42],[px-26,ph+32],[px-40,ph+40]];s.push(snow);
  behind(s,hatch(mt,RR(R,3,3.4),RR(R,55,70)),[snow,RP(0,0,px-4,gy-34)]);behind(s,hatch(mt,RR(R,4.4,5),RR(R,-20,-10)),[snow,RP(px-4,0,300,200)]);
  for(var t=0;t<RI(R,6,9);t++){var tx=RR(R,10,290);pineT(s,tx,gy+RR(R,-2,6),RR(R,0.7,1.1),2.4);}
  bg.push(rows(4,296,gy+6,194,RR(R,6,7)));behind(s,bg,sol);return sky2(s,R,gy-34,sol);});

S('Tea plantation',['Green Rows on the Hill','Morning Mist Picking','Two Leaves and a Bud','Terraced in Contours','Estate Above the Clouds'],function(R){
  var s=[],sol=[],bg=[],ph=R()*6,A0=RR(R,7,10),wl=RR(R,70,90);
  function cy(y,x){return y+A0*Math.sin(x/wl+ph)*(0.6+0.4*(y-100)/100);}
  var tr=pick(R,[RR(R,40,80),RR(R,220,260)]),tb=cy(104,tr)-2;var cr=blob([[tr-40,tb-46],[tr-10,tb-62],[tr+30,tb-58],[tr+46,tb-40],[tr+10,tb-30],[tr-30,tb-32]],5);LY(s,sol,cr,0);clipIn(s,[scallopRows(tr-50,tr+50,tb-64,tb-28,8,5)],cr,[]);LY(s,sol,[[tr-3,tb-32],[tr-4,tb],[tr+4,tb],[tr+3,tb-32]],1.4,90);
  var hx=tr<150?RR(R,170,220):RR(R,80,130),hy=cy(104,hx)-8;LY(s,sol,[[hx-14,hy],[hx-14,hy-12],[hx,hy-22],[hx+14,hy-12],[hx+14,hy]],0);s.push(rect(hx-3,hy-8,hx+3,hy));H(s,[[hx,hy-22],[hx+14,hy-12],[hx+14,hy],[hx+4,hy]],1.6,90);
  var y=104,i=0;while(y<192){var h=3+i*0.9,step=7+i*1.8,band=h*1.5+1;var top=[];for(var x=4;x<296;x+=step){var a=cy(y,x),b=cy(y,Math.min(296,x+step));A(top,arc(x+step/2,(a+b)/2,step/2,h,PI,TAU).slice(top.length?1:0));}
    s.push(top);var z=[],d=1;for(var x2=5;x2<296;x2+=Math.max(2.2,step/4)){var yy=cy(y,x2);z.push(d>0?[x2,yy+1]:[x2,yy+band]);d=-d;}s.push(z);s.push(wave(4,296,0,0,1,0).map(function(p){return [p[0],cy(y,p[0])+band];}));
    var sp=band+RR(R,3,5)+i*1.2;y+=sp;i++;}
  hills(bg,R,cy(104,150)-6,RR(R,26,36),0);bg.push(wave(4,296,92,2,80,1));return fin2(s,R,bg,sol,90);});
// ---- batch 18 Daily Super Sketch: Tree rings up close (type 2, a close-up that fills the screen, no horizon) ----
MASTER={name:'Tree rings up close',titles:['Ninety Winters, Counted','Heartwood and Sapwood','The Year of the Drought','Checks in the Grain','Everything It Remembered'],build:function(R){
  var s=[],sol=[],cx=150,cy=RR(R,90,96),rx=RR(R,116,122),ry=RR(R,72,78),px=cx+RR(R,-18,18),py=cy+RR(R,-10,10);
  var p1=R()*6,p2=R()*6,p3=R()*6;
  function W(a){return 1+0.035*Math.sin(3*a+p1)+0.02*Math.sin(7*a+p2)+0.015*Math.sin(11*a+p3);}
  function P(f,a){var c=[px+(cx-px)*f,py+(cy-py)*f],w=W(a)*(f<0.08?1:1);return [c[0]+Math.cos(a)*rx*f*w,c[1]+Math.sin(a)*ry*f*w];}
  function ring(f){var o=[];for(var i=0;i<=120;i++)o.push(P(f,i/120*TAU));return o;}
  var face=ring(1);
  // things lying on the face: a beetle and one fallen leaf
  var ba=RR(R,0,TAU),bf=RR(R,0.45,0.7),bc=P(bf,ba),bang=RR(R,0,TAU);
  var bb=rot(EP(bc[0],bc[1],13,8),bc[0],bc[1],bang),bh=rot(EP(bc[0]+16,bc[1],5,4.4),bc[0],bc[1],bang);
  for(var l=0;l<3;l++)[-1,1].forEach(function(d){var a0=rot([[bc[0]-6+l*7,bc[1]+d*6],[bc[0]-10+l*10,bc[1]+d*14],[bc[0]-14+l*11,bc[1]+d*18]],bc[0],bc[1],bang);LS(s,sol,a0);});
  LY(s,sol,bh,0);LY(s,sol,bb,0);s.push(rot([[bc[0]-13,bc[1]],[bc[0]+12,bc[1]]],bc[0],bc[1],bang));behind(s,hatch(bb,1.1,bang*57+60),[]);
  [-1,1].forEach(function(d){s.push(rot(curve([[bc[0]+19,bc[1]+d*2],[bc[0]+27,bc[1]+d*7],[bc[0]+31,bc[1]+d*15]],4),bc[0],bc[1],bang));});
  var la=ba+RR(R,2,3),lc=P(RR(R,0.3,0.55),la),lang=RR(R,0,TAU),lf=rot(lens([lc[0]-18,lc[1]],[lc[0]+18,lc[1]],8),lc[0],lc[1],lang);LY(s,sol,lf,0);
  var mid=rot([[lc[0]-18,lc[1]],[lc[0]+18,lc[1]]],lc[0],lc[1],lang);s.push(mid);for(var v=-2;v<=2;v++){if(!v)continue;var q=lerp(mid[0],mid[1],0.5+v*0.18);s.push([q,[q[0]+Math.cos(lang+0.9)*6,q[1]+Math.sin(lang+0.9)*6]]);s.push([q,[q[0]+Math.cos(lang-0.9)*6,q[1]+Math.sin(lang-0.9)*6]]);}
  // leaves and mushrooms over the edge, moss at the foot
  var leaves=[];for(var k=0;k<RI(R,10,12);k++){var a=RR(R,0,TAU),f=RR(R,1.05,1.9),c=P(f,a);c=[Math.max(10,Math.min(290,c[0])),Math.max(8,Math.min(192,c[1]))];if(pip(c,face))continue;leaves.push([c,RR(R,0,PI),RR(R,14,22),RR(R,6,9)]);}
  var ma=RR(R,0.15,0.6)*PI,mb=P(1.04,ma),mush=[];for(var m=0;m<RI(R,3,4);m++){var mx=mb[0]+(m-1.5)*RR(R,12,16),my=mb[1]+RR(R,-4,6)-m*2,cr=RR(R,11,15);mush.push([mx,my,cr]);}
  mush.sort(function(a,b){return b[1]-a[1];}).forEach(function(q){var cap=[[q[0]-q[2],q[1]-q[2]*0.9]].concat(arc(q[0],q[1]-q[2]*0.9,q[2],q[2]*0.7,PI,TAU).slice(1));var capP=cap.concat([[q[0]+q[2],q[1]-q[2]*0.9]]);LY(s,sol,capP,0);var gl=[],d=1;for(var x=q[0]-q[2]+2;x<q[0]+q[2]-1;x+=2.5){gl.push(d>0?[x,q[1]-q[2]*0.9]:[x,q[1]-q[2]*1.15]);d=-d;}s.push(gl);behind(s,hatch(capP,1.4,30),[RP(q[0]-q[2]-1,q[1]-q[2]*2,q[0],q[1])]);
    LY(s,sol,[[q[0]-2.5,q[1]-q[2]*0.9],[q[0]-3,q[1]+4],[q[0]+3,q[1]+4],[q[0]+2.5,q[1]-q[2]*0.9]],0);});
  leaves.forEach(function(L){var c=L[0],a=L[1],len=L[2],w=L[3];var lp=rot(lens([c[0]-len,c[1]],[c[0]+len,c[1]],w),c[0],c[1],a);LY(s,sol,lp,0);var md=rot([[c[0]-len,c[1]],[c[0]+len+4,c[1]]],c[0],c[1],a);s.push(md);
    if(R()<0.55)behind(s,hatch(lp,1.5,a*57+70),[]);else{for(var v2=1;v2<4;v2++){var q2=lerp(md[0],md[1],v2/4);s.push([q2,[q2[0]+Math.cos(a+0.8)*w*0.8,q2[1]+Math.sin(a+0.8)*w*0.8]]);}}});
  // the face: growth rings as one spiral with uneven years, latewood lines, checks, saw marks
  var hid=sol.slice();
  var fs=[0.012],f0=0.012;while(f0<0.985){var wd=R()<0.18?RR(R,0.012,0.015):RR(R,0.02,0.032);if(f0>0.7)wd*=0.8;f0=Math.min(0.985,f0+wd);fs.push(f0);}
  var sp=[];for(var r=0;r<fs.length-1;r++){for(var i=0;i<=40;i++){if(r&&!i)continue;var t=i/40;sp.push(P(fs[r]+(fs[r+1]-fs[r])*t,t*TAU));}}
  behind(s,[sp],hid);
  for(var r2=4;r2<fs.length-1;r2+=RI(R,5,7)){var ff=fs[r2]-0.004;var rg=ring(ff);behind(s,[rg],hid);}
  var nck=RI(R,3,4);for(var c2=0;c2<nck;c2++){var ca=c2/nck*TAU+RR(R,-0.4,0.4),fin2b=RR(R,0.25,0.5),pts=[],pts2=[];for(var j=0;j<=10;j++){var f3=1-(1-fin2b)*j/10,wid=(1-j/10)*0.035+0.003,jit=RR(R,-0.02,0.02);pts.push(P(f3,ca-wid+jit));pts2.push(P(f3,ca+wid+jit));}
    var ck=pts.concat(pts2.reverse());behind(s,[ck],hid);var ckP=ck;behind(s,hatch(ckP,1.1,ca*57),hid);}
  var sc0=[cx+RR(R,-260,-220)*(R()<0.5?1:-1),cy+RR(R,-30,30)],saw=[];for(var k2=0;k2<RI(R,6,8);k2++){var rr=Math.hypot(cx-sc0[0],cy-sc0[1])-50+k2*RR(R,12,16);saw.push(arc(sc0[0],sc0[1],rr,rr,-1.2,1.2).filter(function(p){return true;}).map(function(p){return p;}));}
  saw.forEach(function(a2){var m2=a2.map(function(p){return [sc0[0]<cx?p[0]:2*sc0[0]-p[0]+0*p[0],p[1]];});clipIn(s,[sc0[0]<cx?a2:a2.map(function(p){return [2*sc0[0]-p[0],p[1]];})],face,hid);});
  s.push(OP(EP(px,py,1.8,1.4)));
  // bark ring and the stump's side
  var bk=[],d3=1;for(var i2=0;i2<=360;i2++){var a3=i2/360*TAU,f4=d3>0?1.0:1.07+RR(R,0,0.03);bk.push(P(f4,a3));d3=-d3;}behind(s,[bk],hid);
  var outer=ring(1.1);behind(s,[outer],hid);var faceO=outer.slice(0,-1);
  var side=[];for(var x2=6;x2<294;x2+=RR(R,3.2,4.2)){var yt=null;for(var i3=0;i3<=120;i3++){var pp=outer[i3];if(Math.abs(pp[0]-x2)<2&&pp[1]>cy){yt=pp[1];break;}}if(yt===null)continue;var ln=[];for(var y2=yt;y2<=196;y2+=4)ln.push([x2+1.5*Math.sin(y2/9+x2),y2]);side.push(ln);}
  behind(s,[serp(side)],hid.concat([faceO]));
  // forest floor between the leaves
  var lo=[];for(var i4=0;i4<=60;i4++)lo.push(P(1.1,PI-i4/60*PI));var sideP=lo.concat([[lo[lo.length-1][0],199],[lo[0][0],199]]);
  var fl=[];for(var y3=6;y3<196;y3+=RR(R,8,9))fl.push(wave(4,296,y3,1.2,RR(R,20,40),R()*6));behind(s,[serp(fl)],sol.concat([faceO,sideP]));
  return s;}};

NOTES="Batch 18 (Nov 28). Review of Nov 26-27 plays: Potter's studio (Super Sketch, type 1) held its 20 minutes - shelves of pots, wheel and kiln all read. Strong: sauna cabin, longhorn beetle, cooling towers, pillar box, rooftop water tanks, fruit stand, aspen grove, Dutch oven, snowflake. Weak: red panda, stingray and spaghetti muddled; bobsled, go-kart, toboggan and Komodo dragon lost in background stripes; tiger and capybara read as other animals; honeybee and hand truck clumsy. Changes: subjects drawn bigger; lighter even sky rows (sky2) with side edges so the planner finds row ends; hatch drawn with behind(s,hatch(P),holes) instead of clipIn(s,hatch(P),P,...) - clipping to P split every hatch row into its own stroke and made planning 3-10x slower. Lessons kept: one line, keep extras touching; clip backgrounds with behind()/clipIn(); animals need a bold silhouette, separate legs, one shaded side; skyFill is blocked by any line spanning the frame - use rows() behind. Daily Super Sketch: Tree rings up close, a close-up (type 2); previous two were Marina from above (type 3) and Potter's studio (type 1).";
return {number:18,startedOn:"2026-11-28",notes:NOTES,master:MASTER||undefined,subjects:SUBJ};
})();
