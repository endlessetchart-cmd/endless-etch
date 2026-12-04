// Endless Etch — batch 24. 48 subjects for 2026-12-04 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

S('Mongoose on a rock',['Sentry Duty','Up on Tiptoe','Watching the Grass','Lookout at Noon','Small and Alert'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,156,162),cx=RR(R,128,168),rk=gy-RR(R,24,30),f=sgn(R),k=RR(R,1.1,1.25),Q=Qf(cx,rk,k,f);
  var e=P1(Q,9,-80);LY(s,sol,EP(e[0],e[1],1.7,1.7),0.5,0);LY(s,sol,EP(P1(Q,23,-77)[0],P1(Q,23,-77)[1],1.6,1.3),0.5,0);
  limb(s,sol,Q([[-2,-56],[6,-50],[10,-46]]),2.6,2,0);limb(s,sol,Q([[6,-56],[13,-50],[16,-45]]),2.6,2,0);
  var ear=Q([[-4,-84],[-6,-90],[0,-88]]);s.push(ear);
  var head=blob(Q([[-8,-80],[0,-88],[10,-86],[24,-79],[16,-72],[2,-70]]),5);LY(s,sol,head,0);clipIn(s,hatch(head,2,f*30),head,[EP(e[0],e[1],3,3)]);
  var body=blob(Q([[-8,-71],[8,-70],[14,-52],[15,-26],[12,-2],[-12,-2],[-17,-26],[-13,-52]]),6);LY(s,sol,body,0);
  clipIn(s,hatch(body,RR(R,2,2.4),f*RR(R,55,75)),body,[blob(Q([[2,-66],[10,-58],[9,-40],[0,-44]]),4)]);
  LY(s,sol,EP(P1(Q,-8,0)[0],P1(Q,-8,0)[1],7,2.4),0,0);LY(s,sol,EP(P1(Q,8,0)[0],P1(Q,8,0)[1],7,2.4),0,0);
  limb(s,sol,Q([[-14,-6],[-30,-2],[-44,-4],[-54,-12]]),5,1.2,1.4,f*40);
  var rock=blob([[cx-74,gy],[cx-62,rk+4],[cx-26,rk-3],[cx+24,rk-1],[cx+58,rk+5],[cx+76,gy]],6);LY(s,sol,rock,0);clipIn(s,hatch(rock,2.6,RR(R,55,75)),rock,[EP(cx-10,rk+8,20,5)]);
  rocks(s,sol,R,cx+90,cx+140,gy,14,2);
  savannaBG(s,R,bg,sol,gy);return s;});

S('Opossum on a fence',['Midnight Rail','Tightrope Walker','Garden Visitor','Tail for Balance','After the Bins'],function(R){
  var s=[],sol=[],bg=[],ry=RR(R,118,126),cx=RR(R,130,170),f=sgn(R),Q=Qf(cx,ry,1.55,f);
  var e=P1(Q,34,-24);LY(s,sol,EP(e[0],e[1],1.6,1.6),0.6,0);
  LY(s,sol,EP(P1(Q,22,-31)[0],P1(Q,22,-31)[1],5,5.5),0,0);
  var head=blob(Q([[16,-28],[26,-30],[38,-24],[52,-16],[44,-14],[30,-12],[18,-14]]),5);LY(s,sol,head,0);s.push(Q([[48,-15],[55,-17],[50,-12]]));
  [[22,-4],[-22,-4]].forEach(function(o,i){LY(s,sol,limbP(Q([[o[0],-10],[o[0]+3,-4],[o[0]+5,0]]),2.6),0);});
  var body=blob(Q([[-34,-14],[-20,-30],[4,-34],[20,-28],[22,-14],[10,-4],[-20,-4],[-34,-8]]),6);LY(s,sol,body,0);clipIn(s,hatch(body,1.7,f*70),body,[blob(Q([[-20,-14],[10,-16],[16,-8],[-16,-6]]),4)]);
  var tail=tube(curve(Q([[-32,-10],[-44,-4],[-50,8],[-44,20],[-36,22],[-34,16]]),6),function(u){return 2.6*(1-u)+0.6;});LY(s,sol,tail.P,0);
  var rail=RP(4,ry,296,ry+6);LY(s,sol,rail,1.5,0);
  var pk=[],w=RR(R,14,17),x=4,dd=1;for(;x<296;x+=w){var top=ry+6,P=[[x+1,top],[x+w-1,top],[x+w-1,192],[x+1,192]];LY(s,sol,P,0);}
  for(var t=0;t<3;t++){var tx=RR(R,10,290),tw=RR(R,26,40),th=RR(R,30,46);bush(s,sol,R,tx,ry,tw,th,2.8);}
  fin2(s,R,bg,sol,ry);return s;});
function limbP(pts,w){return tube(curve(pts,5),function(u){return w*(1-u*0.3);}).P;}

S('Groundhog at its burrow',['Shadow or No Shadow','Early Riser','Front Door Open','Checking the Weather','Head Above Ground'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,148,154),cx=RR(R,130,170),k=RR(R,1.05,1.2),Q=Qf(cx,gy+10,k,1);
  [-7,7].forEach(function(x){var e=P1(Q,x,-84);LY(s,sol,EP(e[0],e[1],2,2),0.6,0);});
  LY(s,sol,blob(Q([[-6,-74],[6,-74],[6,-68],[0,-66],[-6,-68]]),4),0);s.push(Q([[0,-66],[0,-62]]));LY(s,sol,EP(P1(Q,0,-75)[0],P1(Q,0,-75)[1],3,2),1,0);
  limb(s,sol,Q([[-10,-52],[-6,-46],[-3,-43]]),3,2.4,0);limb(s,sol,Q([[10,-52],[6,-46],[3,-43]]),3,2.4,0);
  [-15,15].forEach(function(x){LY(s,sol,EP(P1(Q,x,-92)[0],P1(Q,x,-92)[1],4,3.5),0,0);});
  var head=blob(Q([[-16,-88],[-8,-98],[8,-98],[16,-88],[12,-72],[0,-66],[-12,-72]]),5);LY(s,sol,head,0);clipIn(s,hatch(head,2.2,30),head,[EP(P1(Q,0,-78)[0],P1(Q,0,-78)[1],10,8)]);
  var body=blob(Q([[-14,-70],[14,-70],[22,-46],[26,-14],[-26,-14],[-22,-46]]),6);LY(s,sol,body,0);clipIn(s,hatch(body,2.2,RR(R,60,80)),body,[EP(P1(Q,0,-44)[0],P1(Q,0,-44)[1],9,16)]);
  var hole=EP(cx,gy+2,36*k,9);LY(s,sol,hole,0);H(s,EP(cx,gy+4,30*k,6),1.4,0);
  var mound=[[cx-80,gy+16]].concat(cubic([cx-80,gy+16],[cx-50,gy-12],[cx+50,gy-12],[cx+80,gy+16],20).slice(1));LY(s,sol,mound,0);clipIn(s,hatch(mound,3,RR(R,20,40)),mound);
  for(var i=0;i<RI(R,5,8);i++){var px=RR(R,cx-70,cx+70),py=RR(R,gy+6,gy+14);if(!sol.slice(0,-1).some(function(P){return pip([px,py],P);}))s.push(EP(px,py,2.5,1.5).concat([[px+2.5,py]]));}
  gnd(bg,R,gy+14);bg.push(tufts(4,296,gy+14,6,R));hills(bg,R,gy+12,RR(R,22,34),5);fin(s,R,bg,sol,gy+11);return s;});

S('Jaguar on a branch',['Siesta in the Canopy','Rosettes in the Shade','River Cat','Legs Hanging Down','Heavy-Lidded Watch'],function(R){
  var s=[],sol=[],bg=[],by=RR(R,104,112),cx=RR(R,140,160),f=sgn(R),Q=Qf(cx,by,1.15,f);
  var hx=P1(Q,48,-18);[[-6,-2],[6,-2]].forEach(function(o){LY(s,sol,EP(hx[0]+o[0],hx[1]+o[1],2.4,1.4),0.6,0);});
  LY(s,sol,blob([[hx[0]-3,hx[1]+7],[hx[0]+3,hx[1]+7],[hx[0],hx[1]+10]],3),0);s.push([[hx[0],hx[1]+10],[hx[0]-3,hx[1]+13]],[[hx[0],hx[1]+10],[hx[0]+3,hx[1]+13]]);
  [-11,11].forEach(function(o){LY(s,sol,EP(hx[0]+o,hx[1]-11,4,4),0,0);});
  var head=blob([[hx[0]-14,hx[1]-8],[hx[0]-8,hx[1]-15],[hx[0]+8,hx[1]-15],[hx[0]+14,hx[1]-8],[hx[0]+12,hx[1]+8],[hx[0],hx[1]+16],[hx[0]-12,hx[1]+8]],5);LY(s,sol,head,0);spots(s,head,R,6,1.2,0);
  [[30,0],[16,0]].forEach(function(o){LY(s,sol,limbP(Q([[o[0],-4],[o[0]+2,14],[o[0],30]]),3.4),0);LY(s,sol,EP(P1(Q,o[0],31)[0],P1(Q,o[0],31)[1],4.2,2.6),0,0);});
  var body=blob(Q([[-50,-6],[-36,-20],[0,-24],[34,-22],[44,-10],[34,0],[-10,2],[-46,2]]),6);LY(s,sol,body,0);
  for(var i=0;i<RI(R,9,12);i++){var p=P1(Q,RR(R,-44,36),RR(R,-18,-2));if(!pip(p,body))continue;var c=scallop(p[0],p[1],RR(R,3,4.2),RR(R,2.4,3.2),5,0.2);c.pop();s.push(c.concat([c[0]]));s.push([[p[0]-0.6,p[1]],[p[0]+0.6,p[1]]]);}
  LY(s,sol,limbP(Q([[-44,0],[-52,16],[-50,36],[-44,52],[-48,62]]),2.6),0);
  [[24,by+6],[90,by+3],[230,by+2],[284,by-4]].forEach(function(p){spray(s,sol,R,p,RI(R,3,4),sgn(R));});
  var br=bough(s,sol,R,[[4,by+8],[80,by+4],[160,by+6],[240,by+2],[296,by-6]],9,6);
  var tr=[[RR(R,30,60),196],[RR(R,240,270),196]];bough(s,sol,R,[[tr[0][0],196],[tr[0][0]+4,by+40],[tr[0][0]+10,by+6]],14,10);
  forestBG(s,R,bg,sol,RR(R,176,182));return s;});

S('Arctic fox curled in snow',['Tail for a Blanket','White on White','Asleep in the Drift','Winter Nap','Nose Under Tail'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,166),cx=RR(R,136,164),f=sgn(R),Q=Qf(cx,gy,1.7,f);
  var e=P1(Q,22,-22);s.push(arc(e[0],e[1],3,1.6,0.2,PI-0.2));LY(s,sol,EP(P1(Q,36,-14)[0],P1(Q,36,-14)[1],1.8,1.4),0.5,0);
  var tail=blob(Q([[-40,-8],[-20,-2],[10,0],[34,-4],[42,-8],[30,2],[0,8],[-34,6]]),6);LY(s,sol,tail,0);s.push(furT(tail,4,2.2));clipIn(s,hatch(tail,3,f*-30),tail);
  [[12,-34],[24,-36]].forEach(function(o){LY(s,sol,Q([[o[0]-4,o[1]+6],[o[0],o[1]-4],[o[0]+4,o[1]+6]]),0);});
  var head=blob(Q([[8,-28],[20,-34],[30,-30],[38,-16],[28,-10],[12,-12]]),5);LY(s,sol,head,0);
  var body=blob(Q([[-44,-6],[-40,-30],[-18,-44],[6,-42],[18,-30],[24,-14],[-10,-6]]),6);LY(s,sol,body,0);s.push(furT(body,5,2));
  clipIn(s,hatch(body,3.4,f*20),body,[blob(Q([[-30,-26],[-8,-36],[6,-24],[-12,-16]]),4)]);
  var drift=[[4,gy+8]].concat(cubic([4,gy+8],[cx-60,gy-4],[cx+60,gy-2],[296,gy+10],24).slice(1)).concat([[296,196],[4,196]]);
  var dr=[],dd=1;for(var y=gy+6;y<195;y+=RR(R,6,8)){var w=wave(4,296,y,1,RR(R,40,70),R()*6);if(dd<0)w.reverse();A(dr,w);dd=-dd;}behind(s,[dr],sol);behind(s,[drift.slice(0,26)],sol);
  for(var t=0;t<RI(R,2,4);t++){var tx=pick(R,[RR(R,14,70),RR(R,230,290)]);conifer(bg,tx,gy-RR(R,2,8),RR(R,30,50),RR(R,8,12));}
  hills(bg,R,gy-4,RR(R,26,40),0);behind(s,bg,sol);
  var fl=[];for(var i=0;i<RI(R,10,16);i++){var x=RR(R,10,290),y=RR(R,10,gy-50);fl.push([[x-1.5,y-1.5],[x+1.5,y+1.5],[x,y],[x+1.5,y-1.5],[x-1.5,y+1.5]]);}
  return sky2(s,R,gy-6,sol);});

S('Sun bear in a tree',['Honey Hunter','Golden Bib','Halfway Up','Claws in the Bark','Forest Climber'],function(R){
  var s=[],sol=[],bg=[],tx=RR(R,140,160),f=sgn(R),by=RR(R,100,110),Q=Qf(tx,by,1.1,f);
  var mz=P1(Q,0,-30);LY(s,sol,EP(mz[0],mz[1]+3,7,5),0,0);LY(s,sol,EP(mz[0],mz[1]+1,2.4,1.6),0.6,0);[-7,7].forEach(function(o){LY(s,sol,EP(mz[0]+o,mz[1]-7,1.8,1.8),0.5,0);});
  [-14,14].forEach(function(o){LY(s,sol,EP(mz[0]+o,mz[1]-16,4,3.4),1,0);});
  var head=blob([[mz[0]-16,mz[1]-12],[mz[0],mz[1]-20],[mz[0]+16,mz[1]-12],[mz[0]+14,mz[1]+6],[mz[0],mz[1]+12],[mz[0]-14,mz[1]+6]],5);LY(s,sol,head,0);clipIn(s,hatch(head,1.3,40),head,[EP(mz[0],mz[1]+3,8,6),EP(mz[0]-7,mz[1]-7,2.5,2.5),EP(mz[0]+7,mz[1]-7,2.5,2.5)]);
  [[-18,-14,-30,-36],[18,-14,30,-40]].forEach(function(a){var P=limbP(Q([[a[0],a[1]],[a[0]*1.4,a[1]-12],[a[2],a[3]]]),5.5);LY(s,sol,P,1.3,40);var c=P1(Q,a[2],a[3]);for(var k=-1;k<=1;k++)s.push([[c[0]+k*2.5,c[1]-2],[c[0]+k*3,c[1]-7]]);});
  [[-14,30,-26,48],[14,30,26,52]].forEach(function(a){var P=limbP(Q([[a[0],a[1]],[a[0]*1.6,a[1]+8],[a[2],a[3]]]),6);LY(s,sol,P,1.3,40);});
  var body=blob(Q([[-18,-18],[18,-18],[22,10],[16,36],[-16,36],[-22,10]]),6);var bib=Q([[-12,-12],[0,-4],[12,-12],[10,-6],[0,4],[-10,-6]]);
  LY(s,sol,body,0);s.push(poly(bib));clipIn(s,hatch(body,1.3,40),body,[bib]);
  var tr=[[tx-22,196],[tx-20,4],[tx+22,4],[tx+24,196]];LY(s,sol,tr,0);var bk=[];for(var x=tx-18;x<tx+22;x+=RR(R,4,6))bk.push(wave(x,x,0,0,1,0).length?[[x,6],[x+RR(R,-2,2),100],[x,194]]:[]);clipIn(s,[serp(bk)],tr);
  bough(s,sol,R,[[tx+20,60],[tx+70,50],[tx+130,30]],5,2);bough(s,sol,R,[[tx-20,40],[tx-70,30],[tx-130,20]],5,2);
  [[tx+130,30,1],[tx+90,46,1],[tx-130,20,-1],[tx-90,34,-1]].forEach(function(p){spray(s,sol,R,[p[0],p[1]],RI(R,3,4),p[2]);});
  forestBG(s,R,bg,sol,RR(R,178,184));return s;});

S('Kestrel on a post',['Hover Hunter','Roadside Watch','Rust and Slate','Over the Verge','Still Before the Drop'],function(R){
  var s=[],sol=[],bg=[],px=RR(R,120,170),pt=RR(R,108,116),gy=RR(R,166,172),f=sgn(R),Q=Qf(px,pt,1.25,f);
  var e=P1(Q,8,-50);LY(s,sol,EP(e[0],e[1],2,2),0.7,0);s.push(Q([[8,-47],[6,-40]]));
  LY(s,sol,Q([[15,-50],[21,-47],[16,-44]]),0);
  var head=blob(Q([[-2,-52],[4,-58],[12,-56],[16,-50],[12,-44],[2,-42]]),5);LY(s,sol,head,0);clipIn(s,hatch(head,1.6,90),head,[EP(e[0],e[1],3.5,3.5),blob(Q([[6,-46],[14,-46],[10,-40],[4,-40]]),3)]);
  var wing=blob(Q([[-6,-40],[10,-38],[8,-24],[-4,-6],[-20,4],[-14,-18]]),5);LY(s,sol,wing,0);
  for(var i=0;i<RI(R,8,11);i++){var p=P1(Q,RR(R,-12,6),RR(R,-34,-8));if(pip(p,wing))s.push([[p[0]-1.6,p[1]-0.8],[p[0]+1.6,p[1]+0.8]]);}
  s.push(Q([[-16,0],[-6,-14],[4,-30]]));
  var tail=Q([[-16,-2],[-30,22],[-24,24],[-8,-2]]);LY(s,sol,tail,1.4,f*20);
  var body=blob(Q([[-2,-44],[12,-40],[14,-22],[8,-6],[-8,-2],[-12,-20]]),5);LY(s,sol,body,0);spots(s,body,R,8,0.9,0);
  s.push(Q([[2,-2],[2,4],[-1,6],[5,6]]));
  var post=[[px-6,pt+6],[px-7,gy],[px+7,gy],[px+6,pt+6]];LY(s,sol,post,0);clipIn(s,[zz(px-6,px+7,pt+6,gy,2.6)],post);LY(s,sol,EP(px,pt+6,6.5,2),0,0);
  var w1=pt+RR(R,16,22);behind(s,[[[4,w1+4],[px-6,w1]],[[px+6,w1],[296,w1+5]],[[4,w1+22],[px-6,w1+18]],[[px+6,w1+18],[296,w1+23]]],sol);
  [[RR(R,20,50)],[RR(R,250,285)]].forEach(function(o){var x=o[0],P=[[x-3,w1-6],[x-4,gy],[x+4,gy],[x+3,w1-6]];LY(s,sol,P,1.4,90);});
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,7,R));hills(bg,R,gy-2,RR(R,16,26),5);fin(s,R,bg,sol,gy-3);return s;});

S('Quetzal on a branch',['Cloud Forest Jewel','Streamers to the Ground','Green Fire','Feathered Serpent\'s Bird','Long Tail, Still Bird'],function(R){
  var s=[],sol=[],bg=[],bx=RR(R,130,170),by=RR(R,80,90),f=sgn(R),Q=Qf(bx,by,1.25,f);
  var e=P1(Q,8,-38);LY(s,sol,EP(e[0],e[1],2,2),0.7,0);LY(s,sol,Q([[14,-38],[19,-36],[14,-34]]),0);
  var head=blob(Q([[-2,-38],[2,-48],[8,-50],[14,-42],[12,-32],[2,-30]]),5);LY(s,sol,head,0);s.push(fringe(P1(Q,0,-46)[0],P1(Q,10,-48)[0],P1(Q,0,-48)[1],-3,2,R));
  var wing=blob(Q([[-6,-28],[6,-26],[4,-10],[-8,4],[-14,-10]]),5);LY(s,sol,wing,0);clipIn(s,hatch(wing,1.4,f*50),wing);
  var chest=blob(Q([[2,-30],[12,-28],[12,-12],[4,0],[-4,2],[-2,-14]]),5);LY(s,sol,chest,0);clipIn(s,hatch(chest,2.2,0),chest,[blob(Q([[2,-30],[12,-28],[10,-20],[2,-20]]),3)]);
  var tl=RR(R,70,96);[[-2,0],[3,4]].forEach(function(o,i){var t=tube(curve(Q([[-8+o[0],0],[-12+o[1],tl*0.4],[-6+o[1]*2,tl*0.8],[-10+o[1]*3,tl]]),6),function(u){return 2.4*Math.sin(Math.PI*Math.min(1,u*1.2+0.1))+0.8;});LY(s,sol,t.P,0);s.push(curve(Q([[-8+o[0],2],[-12+o[1],tl*0.4],[-6+o[1]*2,tl*0.8]]),6));});
  LY(s,sol,Q([[-10,0],[-14,18],[-6,18],[-4,2]]),1.4,90);
  s.push(Q([[2,2],[2,6],[0,8]]));
  [[20,by+10],[70,by+9],[240,by+4],[284,by+0]].forEach(function(p){spray(s,sol,R,p,RI(R,3,4),sgn(R));});
  bough(s,sol,R,[[4,by+RR(R,8,14)],[90,by+10],[bx,by+9],[220,by+4],[296,by+RR(R,-6,2)]],6,4);
  
  for(var v=0;v<RI(R,2,3);v++){var vx=RR(R,20,280);if(Math.abs(vx-bx)<40)continue;var vl=[];for(var y=by+10;y<190;y+=8)vl.push([vx+3*Math.sin(y/9),y]);s.push(vl);}
  forestBG(s,R,bg,sol,RR(R,182,186));return s;});

S('Starling on a chimney pot',['Rooftop Soloist','Whistle and Click','Oil-Slick Feathers','Warm Bricks, Cold Morning','Top of the Street'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,170),ct=RR(R,104,110),f=sgn(R),pw=RR(R,10,12),ph=RR(R,26,32),Q=Qf(cx,ct-ph,1.5,f);
  var e=P1(Q,8,-34);LY(s,sol,EP(e[0],e[1],1.8,1.8),0.6,0);LY(s,sol,Q([[12,-36],[26,-33],[12,-31]]),0);
  var head=blob(Q([[-2,-36],[4,-42],[12,-38],[12,-30],[2,-26]]),5);LY(s,sol,head,0);
  var body=blob(Q([[-2,-28],[10,-26],[12,-12],[4,-2],[-14,0],[-24,4],[-14,-12]]),5);LY(s,sol,body,0);
  for(var i=0;i<RI(R,10,14);i++){var p=P1(Q,RR(R,-14,10),RR(R,-34,-4));if(pip(p,body)||pip(p,head))s.push([[p[0]-1.2,p[1]],[p[0],p[1]-1.4],[p[0]+1.2,p[1]],[p[0],p[1]+1.4],[p[0]-1.2,p[1]]]);}
  s.push(Q([[-12,-14],[0,-20],[8,-18]]));s.push(Q([[0,-2],[1,2],[-2,4]]),Q([[4,-2],[6,2],[3,4]]));
  [[cx-pw*2.4,RR(R,0.8,0.95)],[cx,1],[cx+pw*2.4,RR(R,0.75,0.9)]].forEach(function(c,i){var h=ph*c[1],x=c[0],top=ct-h;var rim=RP(x-pw-1.5,top,x+pw+1.5,top+3);LY(s,sol,rim,0);
    var P=[[x-pw,top+3],[x+pw,top+3],[x+pw*0.8,ct-6],[x+pw*1.1,ct],[x-pw*1.1,ct],[x-pw*0.8,ct-6]];LY(s,sol,P,0);sideShade(s,P,0.3,1.4,80,f<0);});
  var stk=RP(cx-pw*4.2,ct,cx+pw*4.2,ct+RR(R,40,50)),cap=RP(cx-pw*4.6,ct-1,cx+pw*4.6,ct+4);LY(s,sol,cap,1.2,0);LY(s,sol,stk,0);clipIn(s,[brickS(cx-pw*4.2,ct+4,cx+pw*4.2,ct+50,10,4.5)],stk);
  var ry=ct+RR(R,30,38),roof=[[4,ry+12],[296,ry-8],[296,196],[4,196]];var tl=[];for(var y=ry;y<196;y+=6){tl.push(scallopRows(4,296,y,y,8,4));}
  behind(s,[[[4,ry+12],[296,ry-8]]],sol);clipIn(s,tl.map(function(r){return r;}),roof,sol);
  return sky2(s,R,ry+6,sol);});

S('Sandhill cranes in a marsh',['Red Caps in the Reeds','A Pair at Dawn','Rattling Call','Grey and Tall','Wading Season'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,138,146),f=sgn(R);
  [[RR(R,90,120),wy+RR(R,24,30),1.15,f],[RR(R,180,210),wy+RR(R,10,16),0.95,-f]].forEach(function(c){var x=c[0],b=c[1],k=c[2],d=c[3],Q=Qf(x,b,k,d);
    var hd=P1(Q,18,-100);LY(s,sol,EP(hd[0],hd[1],1.4,1.4),0.5,0);LY(s,sol,Q([[22,-100],[38,-96],[22,-97]]),0);
    var cap=blob(Q([[12,-104],[18,-108],[22,-104],[18,-101]]),3);LY(s,sol,cap,0.8,0);
    var head=blob(Q([[10,-102],[16,-108],[24,-102],[22,-96],[12,-95]]),4);LY(s,sol,head,0);
    LY(s,sol,limbP(Q([[14,-96],[10,-80],[6,-66],[6,-56]]),2),0);
    var body=blob(Q([[-30,-38],[-14,-56],[8,-60],[14,-48],[6,-34],[-16,-30]]),5);var bust=blob(Q([[-34,-40],[-40,-30],[-30,-26],[-24,-34]]),3);LY(s,sol,bust,1.1,60);
    LY(s,sol,body,0);clipIn(s,hatch(body,2.4,d*20),body,[blob(Q([[-4,-54],[8,-56],[10,-46],[-2,-44]]),3)]);
    s.push(Q([[-2,-32],[-2,-14],[-4,0]]));s.push(Q([[4,-32],[6,-14],[8,0]]));s.push(Q([[-8,0],[0,0]]),Q([[4,0],[12,0]]));
    s.push(EP(x,b,18*k,2.4).concat([[x+18*k,b]]));});
  for(var r=0;r<RI(R,10,14);r++){var rx=RR(R,8,292),rb=RR(R,wy+2,192),rh=RR(R,20,46);if(sol.some(function(P){return pip([rx,rb-rh*0.5],P);}))continue;var st=[[rx,rb],[rx+RR(R,-4,4),rb-rh]];s.push(st);if(R()<0.5){var c=EP(st[1][0],st[1][1]+5,1.6,5);s.push(c.concat([c[0]]));}}
  var bg2=[];bg2.push([[4,wy],[296,wy]]);bg2.push([[4,wy]].concat(waterS(R,4,296,wy+4,195,RR(R,6,7),1)));behind(s,bg2,sol);
  var far=[];for(var x=4;x<296;x+=3)far.push([x,wy-RR(R,4,10)],[x+1.5,wy]);behind(s,[far],sol);
  hills(bg,R,wy-2,RR(R,16,26),5);return fin2(s,R,bg,sol,wy-4);});

S('Monarch on milkweed',['Orange and Ink','Rest Stop South','Wings Like Stained Glass','Milkweed Morning','Long Journey, Short Rest'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,170),cy=RR(R,70,82),f=sgn(R),k=RR(R,1.05,1.2);
  function M2(P){return P.map(function(p){return [cx+p[0]*k*f,cy+p[1]*k];});}
  LY(s,sol,M2(blob([[-2,-10],[2,-10],[3,20],[0,26],[-3,20]],4)),1,0);LY(s,sol,EP(cx,cy-14*k,3,3),1,0);s.push(M2([[-1,-16],[-8,-30],[-10,-31]]),M2([[1,-16],[8,-30],[10,-31]]));
  [[1],[-1]].forEach(function(sd){var d=sd[0];
    var fw=M2(blob([[d*3,-6],[d*30,-34],[d*62,-30],[d*58,-14],[d*36,4],[d*4,4]],6)),hw=M2(blob([[d*3,4],[d*36,6],[d*48,22],[d*34,40],[d*10,34],[d*3,18]],6));
    [fw,hw].forEach(function(W,wi){LY(s,sol,W,0);var root=M2([[d*3,wi?6:-2]])[0],v=[],dd=1,n=wi?6:7;for(var i=0;i<n;i++){var q=W[Math.floor((i+0.5)*W.length/(n*1.6))+Math.floor(W.length*0.15)]||W[0];if(dd>0)v.push(root,q);else v.push(q,root);dd=-dd;}clipIn(s,[v],W);
      var inner=W.map(function(p){var c=M2([[d*(wi?24:32),wi?20:-12]])[0];return [c[0]+(p[0]-c[0])*0.8,c[1]+(p[1]-c[1])*0.8];});HX(s,[W,inner],1.7,30);
});});
  var st=[[cx+f*RR(R,-6,6),196],[cx+f*4,cy+40*k],[cx,cy+26*k]];var stem=tube(curve(st,6),function(u){return 2.4-u;});LY(s,sol,stem.P,0);
  for(var l=0;l<4;l++){var ly=cy+60+l*24,sd=l%2?1:-1,b=[interpY([[0,0]],0)*0+st[0][0]+(st[1][0]-st[0][0])*(196-ly)/(196-cy-40),ly];leafB(s,sol,b,[b[0]+sd*RR(R,36,50),b[1]-RR(R,8,18)],9);}
  var ux=cx+f*RR(R,60,80),uy=cy+RR(R,40,60);for(var u=0;u<RI(R,7,10);u++){var a=-PI/2+RR(R,-1.2,1.2),px=ux+14*Math.cos(a),py=uy+10*Math.sin(a);s.push([[ux,uy+16],[px,py]]);LY(s,sol,scallopOutline?EP(px,py,3,2.4):EP(px,py,3,2.4),0.9,0);}
  LY(s,sol,[[ux,uy+16],[ux-2,196],[ux+2,196],[ux+1,uy+16]],0);
  var pod=lens([cx-f*RR(R,60,80),RR(R,120,140)],[cx-f*RR(R,40,50),RR(R,80,96)],8);LY(s,sol,pod,1.6,60);s.push([pod[0],[pod[0][0],196]]);
  rowsBG(s,sol,R);return s;});

S('Ladybird on a leaf',['Seven Spots','Lucky Visitor','Crossing the Vein','Red Dome, Black Dots','Garden Guardian'],function(R){
  var s=[],sol=[],cx=RR(R,136,164),cy=RR(R,92,100),f=sgn(R),r=RR(R,30,34);
  [-1,1].forEach(function(d){s.push([[cx+d*5,cy-r*0.95],[cx+d*12,cy-r*1.35],[cx+d*15,cy-r*1.4]]);});
  var head=blob([[cx-13,cy-r*0.72],[cx,cy-r*1.02],[cx+13,cy-r*0.72],[cx+10,cy-r*0.6],[cx-10,cy-r*0.6]],4);
  [-6,6].forEach(function(o){LY(s,sol,EP(cx+o,cy-r*0.78,3,2.4),0,0);});LY(s,sol,head,1,0);
  var spotsP=[[0,-0.42,5]],n=0;while(spotsP.length<7&&n<60){n++;var a=RR(R,-0.62,0.62),b=RR(R,-0.35,0.62);if(Math.abs(a)<0.18||a*a/0.5+b*b/0.6>0.85)continue;var ok=true;spotsP.forEach(function(q){if(Math.hypot(q[0]-a,q[1]-b)<0.34)ok=false;});if(ok)spotsP.push([a,b,RR(R,4.4,6)]);}
  spotsP.forEach(function(q){LY(s,sol,EP(cx+q[0]*r,cy+q[1]*r*0.85,q[2],q[2]*0.86),0.9,0);});
  var shell=EP(cx,cy,r,r*0.85);LY(s,sol,shell,0);s.push([[cx,cy-r*0.6],[cx,cy+r*0.85]]);s.push(arc(cx,cy,r*0.78,r*0.64,-PI*0.88,-PI*0.62));
  for(var l=0;l<3;l++)[-1,1].forEach(function(d){LY(s,sol,limbP([[cx+d*r*0.86,cy-r*0.3+l*r*0.38],[cx+d*(r+8),cy-r*0.25+l*r*0.42],[cx+d*(r+11),cy+r*0.05+l*r*0.42]],1.2),0);});
  var L0=[f>0?RR(R,10,24):RR(R,276,290),RR(R,168,182)],L1=[f>0?RR(R,276,290):RR(R,10,24),RR(R,18,32)],leaf=lens(L0,L1,RR(R,62,70));LY(s,sol,leaf,0);
  var dx=L1[0]-L0[0],dy=L1[1]-L0[1],ll=Math.hypot(dx,dy),vs=[[L0,L1]];
  for(var v=1;v<8;v++){var t=v/8,m=lerp(L0,L1,t);[-1,1].forEach(function(sd){vs.push(quad(m,[m[0]+dx/ll*10-sd*dy/ll*30,m[1]+dy/ll*10+sd*dx/ll*30],[m[0]+dx/ll*34-sd*dy/ll*80,m[1]+dy/ll*34+sd*dx/ll*80],10));});}
  clipIn(s,vs,leaf,sol.slice(0,-1));clipIn(s,hatch(leaf,RR(R,3.2,3.8),RR(R,-70,-50)*f),leaf,sol.slice(0,-1).concat([lens(L0,L1,10)]));
  var dw=lerp(L0,L1,RR(R,0.72,0.82));dw=[dw[0]+RR(R,-6,6),dw[1]+10];LY(s,sol,EP(dw[0],dw[1],6,4.4),0,0);s.push(arc(dw[0]-1,dw[1]-1,3.5,2.4,PI,1.4*PI));
  behind(s,[[L0,[L0[0]+(f>0?-4:4),196]]],sol);rowsBG(s,sol,R);return s;});

S('Swallowtail on lavender',['Tails and Spires','Purple Afternoon','Sipping in the Herb Bed','Yellow Sails','Summer Border'],function(R){
  var s=[],sol=[],cx=RR(R,130,170),cy=RR(R,62,74),f=sgn(R),k=RR(R,1,1.15);
  function M2(P){return P.map(function(p){return [cx+p[0]*k*f,cy+p[1]*k];});}
  LY(s,sol,M2(blob([[-2,-10],[2,-10],[3,20],[0,26],[-3,20]],4)),0.9,0);LY(s,sol,EP(cx,cy-13*k,3,3),1,0);s.push(M2([[-1,-15],[-7,-28],[-9,-29]]),M2([[1,-15],[7,-28],[9,-29]]));
  [1,-1].forEach(function(d){var fw=M2(blob([[d*3,-6],[d*26,-34],[d*60,-32],[d*54,-16],[d*30,2],[d*4,2]],6)),hw=M2([[d*3,4],[d*30,4],[d*42,18],[d*36,30],[d*34,46],[d*30,46],[d*28,34],[d*12,34],[d*3,18]]);
    LY(s,sol,fw,0);var band=M2(blob([[d*18,-26],[d*56,-30],[d*52,-18],[d*24,-6]],4));s.push(poly(band));clipIn(s,hatch(fw,1.7,d*60),fw,[band.map(function(p){return p;})].concat([M2(blob([[d*8,-6],[d*20,-20],[d*28,-4],[d*12,0]],3))]));
    for(var b=0;b<4;b++){var p=M2([[d*(26+b*8),-22-b*1.5]])[0];s.push(EP(p[0],p[1],2,1.4).concat([[p[0]+2,p[1]]]));}
    LY(s,sol,hw,0);var hb=M2([[d*8,8],[d*28,8],[d*36,22],[d*14,28]]);clipIn(s,hatch(hw,1.7,d*-30),hw,[hb]);s.push(poly(hb));var eye=M2([[d*14,30]])[0];LY(s,sol,EP(eye[0],eye[1],2.4,2.4),0.8,0);});
  var bush=[];for(var i=0;i<RI(R,8,10);i++){var bx=4+i*292/10+RR(R,-6,6),bt=RR(R,96,130),lean=RR(R,-14,14);if(Math.abs(bx-cx)<14)bt=cy+30*k;
    var st=[[bx,196],[bx+lean,bt+26]];s.push(st);var sp=raceme(bx+lean,bt,28,3.8,R);LY(s,sol,sp.concat([[bx+lean,bt]]),0);}
  for(var g=0;g<RI(R,10,16);g++){var gx=RR(R,6,294),gl=RR(R,20,34);s.push([[gx,196],[gx+RR(R,-8,8),196-gl]]);}
  rowsBG(s,sol,R);return s;});

S('Leafy sea dragon',['Drifting Kelp','Hide in Plain Sight','Frills and Fronds','Southern Shallows','Leaf That Swims'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,86,96),f=sgn(R),k=RR(R,1.05,1.2);
  function M2(P){return P.map(function(p){return [cx+p[0]*k*f,cy+p[1]*k];});}
  var e=M2([[30,-20]])[0];LY(s,sol,EP(e[0],e[1],2,2),0.7,0);
  var snout=M2([[34,-22],[62,-16],[62,-13],[34,-16]]);LY(s,sol,snout,0);
  var sp=curve(M2([[30,-18],[20,-8],[0,0],[-24,2],[-44,14],[-52,32],[-46,44],[-38,40]]),8),body=tube(sp,function(u){return 6.5*(1-u)+1;});
  var fr=[[0.1,-1,24],[0.15,1,18],[0.3,-1,30],[0.35,1,22],[0.5,-1,26],[0.55,1,20],[0.7,-1,20],[0.78,1,16],[0.9,-1,12]];
  fr.forEach(function(q){var i=Math.floor(q[0]*(sp.length-1)),p=sp[i],a=sp[Math.min(sp.length-1,i+2)],dx=a[0]-p[0],dy=a[1]-p[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*q[1],ny=dx/l*q[1];
    var tip=[p[0]+nx*q[2]+dx/l*6,p[1]+ny*q[2]+dy/l*6];var br=[[p[0],p[1]],tip];s.push(br);[0.45,0.8].forEach(function(t){var b=lerp(p,tip,t);leafB(s,sol,b,[b[0]+nx*8+dx/l*8*(t>0.6?-1:1),b[1]+ny*8+dy/l*8],3);});leafB(s,sol,lerp(p,tip,0.95),[tip[0]+nx*9,tip[1]+ny*9],3.2);});
  var hd=blob(M2([[24,-24],[34,-24],[36,-16],[26,-12],[20,-14]]),4);LY(s,sol,hd,0);
  LY(s,sol,body.P,0);var bands=[];for(var b=2;b<sp.length-2;b+=3){var p2=body.L[b],q2=body.R[b];bands.push(b%2?[p2,q2]:[q2,p2]);}clipIn(s,[serp(bands)],body.P);
  for(var w=0;w<RI(R,5,7);w++){var wx=RR(R,10,290),wh=RR(R,70,150),pts=[];if(Math.abs(wx-cx)<50)continue;for(var y=196;y>196-wh;y-=6)pts.push([wx+5*Math.sin(y/14+w),y]);var t=tube(pts,function(u){return 3.2*(1-u)+1;});LY(s,sol,t.P,0);
    for(var lf=0;lf<RI(R,2,4);lf++){var p3=pts[Math.floor(RR(R,0.2,0.9)*pts.length)],sd=sgn(R);leafB(s,sol,p3,[p3[0]+sd*RR(R,12,18),p3[1]-RR(R,4,12)],4);}}
  underwater(s,R,sol,RR(R,178,184));return s;});

S('Coelacanth',['Old Lobed Fins','Out of Deep Time','Speckled in the Dark','The Fish That Waited','Canyon Drifter'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,88,98),f=sgn(R),k=RR(R,1.05,1.15),Q=Qf(cx,cy,k,f);
  var e=P1(Q,62,-6);LY(s,sol,EP(e[0],e[1],3.6,3.6),0,0);LY(s,sol,EP(e[0],e[1],1.6,1.6),0.6,0);s.push(Q([[74,4],[64,6],[56,4]]));
  [[30,16,14,32],[-6,18,-22,32],[18,-26,2,-40],[-34,-20,-50,-32],[-34,14,-50,28]].forEach(function(q){var st=tube(curve(Q([[q[0],q[1]],[q[2],q[3]]]),4),function(u){return 3.6-u;});var lobe=blob(Q([[q[2]-8,q[3]],[q[2],q[3]+(q[3]>0?8:-8)],[q[2]+8,q[3]],[q[2],q[3]-(q[3]>0?4:-4)]]),4);
    LY(s,sol,lobe,0);var c=P1(Q,q[2],q[3]),rr=[];for(var i=-3;i<=3;i++){rr.push(c,[c[0]+i*2.4,c[1]+(q[3]>0?7:-7)]);}clipIn(s,[rr],lobe);LY(s,sol,st.P,1.2,f*70);});
  var tail=Q([[-66,-4],[-84,-22],[-92,-4],[-84,14],[-66,4]]);LY(s,sol,tail,0);clipIn(s,[zz(Math.min(tail[1][0],tail[2][0]),Math.max(tail[1][0],tail[2][0])+18,cy-24*k,cy+16*k,2.6)],tail);
  var body=blob(Q([[-66,-4],[-40,-22],[0,-30],[44,-24],[76,-8],[78,4],[60,16],[20,24],[-30,18],[-62,6]]),6);LY(s,sol,body,0);
  s.push(Q([[56,-16],[52,0],[58,14]]));clipIn(s,hatch(body,2.3,f*12),body,[EP(e[0],e[1],5,5)].concat(Array.from({length:0})));
  for(var i=0;i<RI(R,9,13);i++){var p=P1(Q,RR(R,-50,50),RR(R,-18,14));if(pip(p,body))s.push(EP(p[0],p[1],RR(R,2.2,3.6),RR(R,1.6,2.6)).concat([[p[0]+2.2,p[1]]]));}
  var cl=[[4,RR(R,150,160)],[60,RR(R,140,150)],[120,RR(R,156,166)],[200,RR(R,148,156)],[296,RR(R,140,152)],[296,196],[4,196]];var cliff=blob(cl.slice(0,5),5).filter(function(p){return p[0]>=4&&p[0]<=296;});
  var rockP=[[4,196]].concat(curve(cl.slice(0,5),6)).concat([[296,196]]);LY(s,sol,rockP,0);clipIn(s,hatch(rockP,2.8,RR(R,50,70)),rockP);
  behind(s,[waterS(R,4,296,8,180,RR(R,6.5,7.5),1)],sol);return s;});

S('Sea cucumber on the seabed',['Slow Hoover','Night Shift on the Sand','Bumps and Tube Feet','Reef Floor Gardener','Patience Itself'],function(R){
  var s=[],sol=[],cx=RR(R,136,164),by=RR(R,150,158),L=RR(R,90,110),f=sgn(R);
  var sp=[];for(var i=0;i<=20;i++){var t=i/20;sp.push([cx-L*0.65*f+L*1.3*t*f,by-8-5*Math.sin(PI*t)+3*Math.sin(t*9)]);}var body=tube(sp,function(u){return 9*Math.sin(PI*(0.08+u*0.84))+3;});
  var hx=sp[20][0]+f*4,hy=sp[20][1];for(var t2=0;t2<RI(R,6,8);t2++){var a=-PI/2+(t2-3.5)*0.32,tip=[hx+f*12*Math.cos(a+PI/2)+f*8,hy-14*Math.abs(Math.cos(a))-4];s.push([[hx,hy],tip]);var tr=scallop(tip[0],tip[1],3.6,3.6,6,0.3);tr.pop();LY(s,sol,tr,0);}
  LY(s,sol,body.P,0);clipIn(s,hatch(body.P,2.2,f*80),body.P,[]);
  for(var b=0;b<RI(R,14,18);b++){var i2=RI(R,2,18),p=body.R[i2],q=body.L[i2],m=lerp(p,q,RR(R,0.05,0.25));var w=RR(R,2.4,3.6),bump=arc(m[0],m[1],w,w*1.2,PI,TAU);s.push(bump.concat([bump[0]]));}
  for(var ft=2;ft<19;ft+=2){var p2=body.L[ft];s.push([[p2[0],p2[1]],[p2[0]+RR(R,-1,1),p2[1]+3]]);}
  var st=[RR(R,30,60),by+RR(R,10,22)];for(var a2=0;a2<5;a2++){var an=-PI/2+a2*TAU/5;s.push([[st[0],st[1]],[st[0]+16*Math.cos(an),st[1]+10*Math.sin(an)]]);}var star=[];for(var a3=0;a3<10;a3++){var an2=-PI/2+a3*PI/5,rr=a3%2?6:17;star.push([st[0]+rr*Math.cos(an2),st[1]+rr*0.62*Math.sin(an2)]);}LY(s,sol,star,1.3,30);
  var sh=[RR(R,230,270),by+RR(R,16,26)];var shell=[[sh[0]-12,sh[1]]].concat(arc(sh[0],sh[1],12,10,PI,TAU)).concat([[sh[0]+12,sh[1]]]);LY(s,sol,shell,0);for(var r2=0;r2<6;r2++){var an3=PI+(r2+0.5)*PI/6;s.push([[sh[0],sh[1]],[sh[0]+12*Math.cos(an3),sh[1]+10*Math.sin(an3)]]);}
  for(var w2=0;w2<RI(R,3,5);w2++){var wx=pick(R,[RR(R,10,70),RR(R,230,290)]),wh=RR(R,50,110),pts=[];for(var y=by+4;y>by-wh;y-=6)pts.push([wx+4*Math.sin(y/12+w2),y]);var t3=tube(pts,function(u){return 2.6*(1-u)+0.8;});LY(s,sol,t3.P,0);}
  rocks(s,sol,R,pick(R,[20,200]),pick(R,[80,280]),by+6,22,2);
  underwater(s,R,sol,by+4);return s;});

// ---- batch 24 chunk B: food, objects, furniture, machines, instruments ----
function plateS(s,sol,cx,y,w){var P=EP(cx,y,w,w*0.16);LY(s,sol,P,0);s.push(EP(cx,y-0.5,w*0.72,w*0.1).concat([[cx+w*0.72,y-0.5]]));return P;}
function berry(s,sol,x,y,r){var P=EP(x,y,r,r);LY(s,sol,P,0);s.push(arc(x-r*0.3,y-r*0.3,r*0.4,r*0.4,PI,1.5*PI));return P;}

S('Stack of pancakes',['Sunday Tower','Butter Sliding Down','Syrup Season','Short Stack, Tall Order','Breakfast for Ten'],function(R){
  var s=[],sol=[],ty=RR(R,168,174),cx=RR(R,130,160),w=RR(R,52,58),n=RI(R,6,8),h=RR(R,8,9.5);
  var top=ty-6-n*h;var bt=RP(cx-9,top-9,cx+9,top-1);LY(s,sol,bt,1,90);
  for(var d=0;d<RI(R,3,4);d++){var dx=cx+RR(R,-w*0.8,w*0.8),dy=top+RR(R,6,h*n*0.7),dl=RR(R,8,20);var dr=[[dx-3,top+2],[dx-3,dy],[dx,dy+dl*0.2]].concat(arc(dx,dy,3,3.6,PI,0).reverse()).concat([[dx+3,top+2]]);LY(s,sol,[[dx-3,dy-dl],[dx-3.4,dy+dl*0.2],[dx,dy+dl*0.3+3],[dx+3.4,dy+dl*0.2],[dx+3,dy-dl]],1,90);}
  var syr=EP(cx,top,w*0.94,7);LY(s,sol,syr,0);clipIn(s,hatch(syr,2,0),syr,[bt]);
  for(var i=n-1;i>=0;i--){var y=top+i*h,ww=w+RR(R,-3,3),P=[[cx-ww,y]].concat(arc(cx-ww,y+h/2,4,h/2,-PI/2,-1.5*PI).reverse().slice(1)).concat([[cx-ww,y+h],[cx+ww,y+h]]).concat(arc(cx+ww,y+h/2,4,h/2,PI/2,-PI/2).slice(1)).concat([[cx+ww,y]]);
    LY(s,sol,P,0);s.push(wave(cx-ww+2,cx+ww-2,y+h*0.55,0.6,RR(R,10,18),R()*6));}
  plateS(s,sol,cx,ty,w+22);
  var jx=cx+sgn(R)*RR(R,92,104);var jug=[[jx-10,ty-2],[jx-12,ty-28],[jx-16,ty-34],[jx+10,ty-34],[jx+12,ty-28],[jx+10,ty-2]];LY(s,sol,jug,0);sideShade(s,jug,0.35,1.5,80,false);s.push(arc(jx+12,ty-20,7,8,-PI/2,PI/2));
  var fk=[[cx-w-36,ty+6],[cx-w-10,ty-2]];s.push(fk);
  wallT(s,R,ty+4,sol);return s;});

S('Waffles with berries',['Pockets for Syrup','Grid and Jam','Late Brunch','Berries in Every Square','Crisp at the Edges'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,130,170),a=RR(R,-0.1,0.1);
  for(var b=0;b<RI(R,9,12);b++){var bx=cx+RR(R,-50,50),by=ty-RR(R,52,66);berry(s,sol,bx,by,RR(R,4,5.5));}
  LY(s,sol,EP(cx+RR(R,-20,20),ty-62,14,6),1.2,0);
  [[cx-RR(R,8,16),ty-38,62,30],[cx+RR(R,6,14),ty-20,64,30]].forEach(function(q,i){var x=q[0],y=q[1],w=q[2],h=q[3],P=rot(rrect(x-w,y-h,x+w,y+h*0.5,5),x,y,a*(i?1:-1));
    var th=rot(RP(x-w,y+h*0.5,x+w,y+h*0.5+6),x,y,a*(i?1:-1));LY(s,sol,P,0);var g=[];for(var gx=x-w+10;gx<x+w;gx+=11)g.push([[gx,y-h],[gx,y+h]]);for(var gy=y-h+10;gy<y+h*0.5;gy+=11)g.push([[x-w,gy],[x+w,gy]]);
    var an=a*(i?1:-1);clipIn(s,[rotateAbout(serp(g.filter(function(l){return l[0][0]===l[1][0];})),x,y,an)],P);clipIn(s,[rotateAbout(serp(g.filter(function(l){return l[0][1]===l[1][1];})),x,y,an)],P);
    LY(s,sol,th,1.4,0);});
  plateS(s,sol,cx,ty,96);
  var cx2=cx+sgn(R)*RR(R,104,112);var bw=[[cx2-16,ty-24]].concat(arc(cx2,ty-24,16,22,PI,0,0).reverse()).concat([[cx2+16,ty-24]]);bw=[[cx2-18,ty-26],[cx2+18,ty-26],[cx2+12,ty-2],[cx2-12,ty-2]];
  for(var k=0;k<5;k++)berry(s,sol,cx2-10+k*5,ty-29-(k%2)*3,3.4);LY(s,sol,bw,1.4,70);
  wallT(s,R,ty+4,sol);return s;});

S('Fish and chips in paper',['Salt and Vinegar','Harbour Wall Supper','Wrapped in Yesterday','Golden at the Seaside','Mushy Peas on the Side'],function(R){
  var s=[],sol=[],ty=RR(R,168,174),cx=RR(R,134,166);
  var fx=cx-RR(R,10,20),fy=ty-RR(R,40,48),fish=blob([[fx-58,fy+6],[fx-40,fy-12],[fx+10,fy-16],[fx+52,fy-8],[fx+64,fy+2],[fx+40,fy+14],[fx-20,fy+16]],6);
  var lem=EP(fx+RR(R,40,56),fy-16,10,6);LY(s,sol,lem,0);s.push([[fx+40,fy-16],[fx+64,fy-16]]);for(var k=0;k<5;k++){var an=PI+k*PI/4;s.push([[fx+48,fy-16],[fx+48+9*Math.cos(an),fy-16+5*Math.sin(an)]]);}
  LY(s,sol,fish,0);clipIn(s,hatch(fish,2.4,RR(R,15,30)),fish);s.push(arc(fx+40,fy,8,10,-PI/2,PI/2));
  for(var c=0;c<RI(R,9,12);c++){var x0=cx+RR(R,-60,50),y0=ty-RR(R,10,24),an=RR(R,-0.5,0.5),L=RR(R,26,36),P=rot(RP(x0,y0-3,x0+L,y0+3),x0,y0,an);LY(s,sol,P,0);s.push(rot([[x0+3,y0-0.5],[x0+L-3,y0-0.5]],x0,y0,an));}
  var paper=[[cx-96,ty-6],[cx-70,ty-40],[cx+80,ty-46],[cx+100,ty-8],[cx+90,ty+6],[cx-90,ty+6]];LY(s,sol,paper,0);
  var print=[];for(var y=ty-34;y<ty+4;y+=3.2)print.push([[cx-80,y],[cx+90,y-2]]);clipIn(s,[serp(print).map(function(p,i){return [p[0],p[1]];})],paper,[RP(cx-40,ty-44,cx+10,ty-20)]);
  var px=cx+sgn(R)*RR(R,104,112);var pot=[[px-14,ty-2],[px-16,ty-24],[px+16,ty-24],[px+14,ty-2]];var peas=[];for(var p=0;p<9;p++)peas.push(EP(px-12+(p%5)*6,ty-26-Math.floor(p/5)*4,3,2.6));peas.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,pot,1.6,90);
  var vb=[[px-RR(R,40,50)*Math.sign(px-cx),ty]];var vx=vb[0][0];var vin=[[vx-8,ty],[vx-8,ty-36],[vx-4,ty-42],[vx-4,ty-52],[vx+4,ty-52],[vx+4,ty-42],[vx+8,ty-36],[vx+8,ty]];LY(s,sol,vin,0);sideShade(s,vin,0.35,1.4,80,false);
  wallT(s,R,ty+6,sol);return s;});

S('Scones with jam',['Cream First or Jam','Afternoon in the Garden','Split and Spread','Warm from the Oven','A Little Pot of Red'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,134,166);
  function scone(x,b,w,h,split){var top=[[x-w,b-h*0.5]].concat(cubic([x-w,b-h*0.5],[x-w*0.9,b-h*1.2],[x+w*0.9,b-h*1.2],[x+w,b-h*0.5],14).slice(1));
    var P=[[x-w,b]].concat(top).concat([[x+w,b]]);if(split){var cr=EP(x,b-h*0.5,w*0.9,4);var jm=blob([[x-w*0.7,b-h*0.5],[x,b-h*0.5-6],[x+w*0.7,b-h*0.5],[x+w*0.2,b-h*0.5+5],[x-w*0.3,b-h*0.5+6]],4);LY(s,sol,jm,1,30);s.push(scallop(x,b-h*0.5+2,w*0.95,3,12,0.3));}
    LY(s,sol,P,0);clipIn(s,hatch(top.concat([[x+w,b-h*0.45],[x-w,b-h*0.45]]),1.8,RR(R,10,30)),P);s.push(wave(x-w,x+w,b-h*0.42,0.8,8,0));spots(s,P,R,4,0.9,0);return P;}
  var sx=cx+RR(R,-10,10);scone(sx-28,ty-4,22,30,true);scone(sx+26,ty-4,22,32,false);scone(sx+2,ty-26,20,26,false);
  plateS(s,sol,sx,ty-2,72);
  var jx=cx+sgn(R)*RR(R,100,110);var lid=[[jx-15,ty-36],[jx+15,ty-36],[jx+13,ty-30],[jx-13,ty-30]];LY(s,sol,EP(jx,ty-40,4,3),0,0);LY(s,sol,lid,0);s.push(zz(jx-14,jx+14,ty-36,ty-30,2.2));
  var jar=[[jx-12,ty-30],[jx+12,ty-30],[jx+14,ty-20],[jx+12,ty],[jx-12,ty],[jx-14,ty-20]];LY(s,sol,jar,0);clipIn(s,hatch(jar,1.6,0),jar,[RP(jx-8,ty-22,jx+8,ty-12)]);s.push(poly(RP(jx-8,ty-22,jx+8,ty-12)));
  var sp=[[jx-20,ty+2],[jx-48,ty-6]];LY(s,sol,EP(jx-50,ty-6,4,2.4),0,0);s.push(sp);
  wallT(s,R,ty+4,sol);return s;});

S('Eclairs on a plate',['Choux and Chocolate','Three in a Row','Pastry Counter','Glossy Tops','A Patisserie Box'],function(R){
  var s=[],sol=[],ty=RR(R,164,170),cx=RR(R,132,168),n=3,an=RR(R,-0.12,0.12);
  for(var i=0;i<n;i++){var y=ty-22-i*14,x=cx+(i-1)*RR(R,4,10),L=RR(R,64,72),r=RR(R,8,9.5);
    var icing=rot([[x-L,y-r]].concat(arc(x+L,y,r,r,-PI/2,0).slice(1)).concat([[x+L+r*0.6,y-r*0.1],[x-L-r*0.6,y-r*0.1]]).concat(arc(x-L,y,r,r,PI,1.5*PI).slice(1)),x,y,an);
    var P=rot([[x-L,y-r],[x+L,y-r]].concat(arc(x+L,y,r,r,-PI/2,PI/2).slice(1)).concat([[x-L,y+r]]).concat(arc(x-L,y,r,r,PI/2,1.5*PI).slice(1)),x,y,an);
    LY(s,sol,icing,1.2,10);if(R()<0.6){var zl=[];for(var z=-L+6;z<L-4;z+=5)zl.push(rot([[x+z,y-r-1],[x+z+3,y-r*0.2]],x,y,an)[0],rot([[x+z+2.5,y-r*0.2]],x,y,an)[0]);s.push(zl);}
    LY(s,sol,P,0);s.push(rot(wave(x-L+2,x+L-2,y+r*0.4,0.7,9,R()*6),x,y,an));}
  var pl=rrect(cx-100,ty-8,cx+100,ty+6,7);LY(s,sol,pl,0);s.push(rrect(cx-90,ty-4,cx+90,ty+2,4));
  var cx2=cx+sgn(R)*RR(R,112,120);mug(s,sol,cx2,ty,12,20,0,1);s.push(EP(cx2,ty+1,20,4).concat([[cx2+20,ty+1]]));
  wallT(s,R,ty+8,sol);return s;});

S('Tarte tatin',['Upside Down and Glad','Caramel Mirror','Apples in a Spiral','Turned Out Whole','Burnt Sugar Afternoon'],function(R){
  var s=[],sol=[],ty=RR(R,162,168),cx=RR(R,136,164),rx=RR(R,74,80),ry=rx*0.42,cy=ty-14;
  var sl=[[cx+rx*0.35,cy-ry*0.2],[cx+rx*1.25,cy+ry*0.2]];
  var n=RI(R,9,11),ring=[];for(var i=0;i<n;i++){var a=i/n*TAU,px=cx+rx*0.64*Math.cos(a),py=cy+ry*0.64*Math.sin(a),P=rot(EP(px,py,rx*0.3,ry*0.36),px,py,a+PI/2).map(function(p){return [p[0],cy+(p[1]-cy)];});ring.push(P);}
  var mid=[];for(var j=0;j<5;j++){var a2=j/5*TAU,px2=cx+rx*0.2*Math.cos(a2),py2=cy+ry*0.2*Math.sin(a2);mid.push(EP(px2,py2,rx*0.16,ry*0.22));}
  mid.forEach(function(P){LY(s,sol,P,0);});ring.sort(function(a,b){return b[0][1]-a[0][1];}).forEach(function(P){LY(s,sol,P,0);clipIn(s,hatch(P,3.4,40),P);});
  var top=EP(cx,cy,rx,ry);LY(s,sol,top,0);var side=[[cx-rx,cy]].concat(arc(cx,cy+10,rx,ry,PI,0).reverse()).concat([[cx+rx,cy]]);side=[[cx-rx,cy],[cx-rx,cy+10]].concat(arc(cx,cy+10,rx,ry,PI,0).reverse().reverse()).concat([[cx+rx,cy+10],[cx+rx,cy]]);
  LY(s,sol,side,1.4,90);
  var pl=EP(cx,ty+2,rx+22,ry+8);LY(s,sol,pl,0);s.push(EP(cx,ty+2,rx+14,ry+4).concat([[cx+rx+14,ty+2]]));
  var kx=cx-sgn(R)*RR(R,100,112),kn=[[kx-6,ty+4],[kx+40,ty-30],[kx+44,ty-28],[kx-2,ty+6]];
  var cr=[[cx+rx+30,ty-2]];var cx2=cx+(kx<cx?1:-1)*RR(R,112,120),bowl=[[cx2-18,ty-20],[cx2+18,ty-20],[cx2+12,ty-2],[cx2-12,ty-2]];LY(s,sol,scallop(cx2,ty-23,14,5,8,0.25).slice(0,-1),0);LY(s,sol,bowl,1.5,70);
  wallT(s,R,ty+8,sol);return s;});

S('Leeks on a board',['Green to White','Soup Tonight','Three from the Allotment','Roots Still Muddy','Long and Layered'],function(R){
  var s=[],sol=[],ty=RR(R,160,166),cx=RR(R,140,160),n=3;
  for(var i=0;i<n;i++){var y=ty-18-i*15+RR(R,-2,2),x0=cx-RR(R,100,112)+i*RR(R,4,10),x1=x0+RR(R,140,160),w=RR(R,7.5,9),a=RR(R,-0.08,0.08),mid=x0+(x1-x0)*0.48;
    var roots=[];for(var r=0;r<7;r++){roots.push([x0-1,y],[x0-RR(R,8,14),y+RR(R,-8,8)]);}s.push(rot(roots,x0,y,a));
    var lv=[];[[-1,0.9],[0,0.6],[1,0.9],[2,0.5]].forEach(function(q,k){var e=[x1+RR(R,40,64),y+q[0]*RR(R,6,12)-k*2],P=rot(lens([mid+20,y],e,w*q[1]),x0,y,a);lv.push(P);});
    lv.forEach(function(P){LY(s,sol,P,0);var c=P.length/2|0;s.push([P[0],P[c]]);});
    var st=rot([[x0,y-w]].concat(arc(x0,y,w*0.6,w,-PI/2,-1.5*PI).reverse().slice(1)).concat([[x0,y+w],[mid+22,y+w*0.9],[mid+22,y-w*0.9]]),x0,y,a);LY(s,sol,st,0);
    var gr=[];for(var gx=mid-30;gx<mid+22;gx+=4.5)gr.push([[gx,y-w*0.9],[gx,y+w*0.9]]);clipIn(s,[serp(gr.map(function(l){return rot(l,x0,y,a);}))],st);
    s.push(rot([[x0+6,y-w*0.3],[mid-34,y-w*0.3]],x0,y,a));}
  var kn=[[cx+RR(R,40,60),ty+4],[cx+110,ty-2],[cx+112,ty+2],[cx+60,ty+8]];LY(s,sol,kn,0);var hd=rrect(cx+112,ty-4,cx+140,ty+4,3);LY(s,sol,hd,1.3,0);
  var bd=rrect(cx-128,ty-2,cx+128,ty+12,4);LY(s,sol,bd,0);clipIn(s,[serp([wave(cx-126,cx+126,ty+3,0.7,40,0),wave(cx-126,cx+126,ty+7,0.7,30,1)])],bd);
  wallT(s,R,ty+14,sol);return s;});

S('Tortilla press',['Masa Rounds','Press and Lift','Comal Warming','Breakfast for the Family','Cast Iron Lever'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,126,150),w=RR(R,48,54),open=false,f=sgn(R);
  var hx=cx+f*w;var lever=tube(curve([[hx,ty-34],[hx+f*16,ty-58],[hx+f*48,ty-72],[hx+f*70,ty-74]],6),function(u){return 3.2-u;});LY(s,sol,lever.P,1.2,40);LY(s,sol,EP(hx+f*70,ty-74,5,4),1,0);
  var lid=open?rot(EP(cx,ty-34,w,10),cx-f*w,ty-28,f*-0.5):EP(cx,ty-34,w,10);var lidS=[[cx-w,ty-34],[cx-w,ty-29]].concat(arc(cx,ty-29,w,10,PI,0).reverse().reverse()).concat([[cx+w,ty-29],[cx+w,ty-34]]);
  if(open){LY(s,sol,lid,0);var rr=[];for(var k=-3;k<=3;k++)rr.push(rot([[cx+k*12,ty-44],[cx+k*12,ty-24]],cx-f*w,ty-28,f*-0.5));clipIn(s,[serp(rr)],lid);LY(s,sol,EP(cx,ty-24,w*0.8,7),0.9,0);}
  else{LY(s,sol,lid,0);for(var k2=-3;k2<=3;k2++)s.push(arc(cx,ty-34,Math.abs(k2)*w/3.5+3,(Math.abs(k2)*w/3.5+3)*0.2,0,PI));LY(s,sol,lidS,1.4,90);}
  var base=EP(cx,ty-20,w,10),bs=[[cx-w,ty-20],[cx-w,ty-14]].concat(arc(cx,ty-14,w,10,PI,0).reverse().reverse()).concat([[cx+w,ty-14],[cx+w,ty-20]]);LY(s,sol,base,0);LY(s,sol,bs,1.4,90);
  LY(s,sol,RP(hx-4,ty-36,hx+6,ty-12),1,90);LY(s,sol,RP(cx-w*0.7,ty-10,cx-w*0.5,ty),1,90);LY(s,sol,RP(cx+w*0.5,ty-10,cx+w*0.7,ty),1,90);
  var bx=cx-f*RR(R,90,100),balls=[];for(var b=0;b<5;b++)balls.push([bx+(b%3-1)*13+(b>2?6:0),ty-6-(b>2?10:0)]);balls.forEach(function(p){var P=EP(p[0],p[1],7,6);LY(s,sol,P,0);s.push(arc(p[0]-2,p[1]-2,3,2.4,PI,1.5*PI));});
  var bw=EP(bx,ty-2,30,6);LY(s,sol,bw,0);
  var tx=cx+f*RR(R,110,122),st=[];for(var t=0;t<5;t++)st.push(EP(tx,ty-2-t*3,24,5));st.reverse().forEach(function(P){LY(s,sol,P,0);});LY(s,sol,EP(tx,ty+1,30,4),0,0);
  wallT(s,R,ty+4,sol);return s;});

S('Sheep shears and fleece',['Shearing Day','Spring Clip','Wool on the Boards','Blades in the Barn','One Fleece, Rolled'],function(R){
  var s=[],sol=[],fy=RR(R,160,168),cx=RR(R,134,166),f=sgn(R);
  var sx=cx+RR(R,10,30),sy=fy-RR(R,58,66),a=RR(R,-0.12,0.12);
  var b1=rot([[sx-8,sy],[sx-70,sy-8],[sx-72,sy-4],[sx-8,sy+6]],sx,sy,a),b2=rot([[sx-8,sy+2],[sx-70,sy+14],[sx-68,sy+18],[sx-8,sy+8]],sx,sy,a);LY(s,sol,b1,1.1,0);LY(s,sol,b2,1.1,0);
  var bow=rot(curve([[sx-6,sy-2],[sx+22,sy-10],[sx+40,sy+2],[sx+22,sy+16],[sx-6,sy+8]],8),sx,sy,a);var bt=tube(bow,function(u){return 2.6;});LY(s,sol,bt.P,1.3,30);
  var fl=[[cx-100,fy]].concat(scallop(cx-20,fy-26,80,30,18,0.16).filter(function(p){return p[1]<fy;})).concat([[cx+60,fy]]);var fl2=scallop(cx-20,fy-26,80,30,18,0.16);fl2.pop();fl2=fl2.map(function(p){return [p[0],Math.min(fy,p[1])];});
  LY(s,sol,fl2,0);var cu=[];for(var i=0;i<RI(R,26,34);i++){var px=RR(R,cx-96,cx+56),py=RR(R,fy-52,fy-4);if(!pip([px,py],fl2))continue;cu.push(arc(px,py,RR(R,3,4.6),RR(R,2.4,3.6),R()*TAU,R()*TAU+4.5));}clipIn(s,cu,fl2);
  var bk=[[cx+76,fy],[cx+76,fy-40],[cx+130,fy-40],[cx+130,fy]];if(f<0)bk=bk.map(function(p){return [2*cx-p[0],p[1]];});LY(s,sol,bk,0);clipIn(s,[zz(Math.min(bk[0][0],bk[2][0]),Math.max(bk[0][0],bk[2][0]),fy-40,fy,7)],bk);
  var pl=[],d=1;for(var y=fy+4;y<196;y+=RR(R,6,7.5)){if(d>0)pl.push([4,y],[296,y]);else pl.push([296,y],[4,y]);d=-d;}behind(s,[[[4,fy],[296,fy]],pl],sol);
  var wl=[];for(var x=4;x<=296;x+=RR(R,12,16))wl.push([[x,fy-2],[x,6]]);behind(s,[serp(wl)],sol);
  var pp=RR(R,30,60);behind(s,[[[pp,fy],[pp,6]],[[pp+8,6],[pp+8,fy]]],sol);return s;});

S('Kendama',['Ball on the Spike','Cup to Cup','Playground Trick','String and Maple','Almost Got It'],function(R){
  var s=[],sol=[],ty=RR(R,172,178),cx=RR(R,130,160),f=sgn(R),a=RR(R,-0.2,0.2),ky=ty-RR(R,96,110);
  var bx=cx+f*RR(R,56,70),by=ky+RR(R,-20,10),br=RR(R,18,21);var ball=EP(bx,by,br,br);
  var hole=EP(bx-f*4,by+br*0.6,3,2);LY(s,sol,hole,0.8,0);s.push(arc(bx,by,br*0.7,br*0.7,PI*1.1,PI*1.5));LY(s,sol,ball,0);clipIn(s,[serp([wave(bx-br,bx+br,by-4,1.4,14,0),wave(bx-br,bx+br,by+2,1.4,14,1)])],ball);
  function K(P){return rot(P,cx,ky,a);}
  var spike=K([[cx-3,ky-62],[cx,ky-74],[cx+3,ky-62]]);LY(s,sol,spike,0);
  var cb=K([[cx-26,ky-10],[cx-26,ky-16],[cx+26,ky-16],[cx+26,ky-10]]);var cupL=K([[cx-26,ky-13],[cx-46,ky-22],[cx-48,ky-4],[cx-26,ky-8]]),cupR=K([[cx+26,ky-13],[cx+46,ky-22],[cx+48,ky-4],[cx+26,ky-8]]);
  LY(s,sol,cupL,1.4,90);LY(s,sol,cupR,1.4,90);LY(s,sol,K(EP(cx-47,ky-13,3,9)),0,0);LY(s,sol,K(EP(cx+47,ky-13,3,9)),0,0);
  LY(s,sol,K(rrect(cx-26,ky-22,cx+26,ky-4,7)),0,0);
  var handle=K([[cx-5,ky-62],[cx+5,ky-62],[cx+5,ky-22],[cx+5,ky-4],[cx+7,ky+56],[cx-7,ky+56],[cx-5,ky-4]]);LY(s,sol,handle,0);clipIn(s,[zz(cx-8,cx+8,ky-60,ky+56,3)].map(function(st){return K(st);}),handle);
  var bot=K(rrect(cx-12,ky+56,cx+12,ky+66,4));LY(s,sol,bot,1.2,0);
  var tie=K([[cx,ky-4]])[0];s.push(cubic(tie,[tie[0]+f*30,tie[1]+60],[bx-f*10,by+70],[bx-f*2,by+br],16));
  var tb=rrect(4,ty-4,296,ty+6,2);LY(s,sol,tb,0);
  var bxs=cx-f*RR(R,90,110),box=[[bxs-26,ty-4],[bxs-26,ty-40],[bxs+26,ty-40],[bxs+26,ty-4]];LY(s,sol,box,0);s.push([[bxs-26,ty-30],[bxs+26,ty-30]]);clipIn(s,hatch(box,2.2,45),box,[RP(bxs-16,ty-26,bxs+16,ty-12)]);s.push(poly(RP(bxs-16,ty-26,bxs+16,ty-12)));
  wallT(s,R,ty+6,sol);return s;});

S('Roll-top desk',['Pigeonholes and Letters','Shutter Half Open','The Study at Dusk','Accounts in Order','Oak and Brass'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),cx=RR(R,140,160),w=RR(R,82,88),dt=fy-RR(R,62,68),ht=dt-RR(R,52,58);
  var lamp=[cx+w-24,dt];LY(s,sol,[[lamp[0]-14,lamp[1]-40],[lamp[0]+14,lamp[1]-40],[lamp[0]+8,lamp[1]-52],[lamp[0]-8,lamp[1]-52]],1.3,90);s.push([[lamp[0],lamp[1]-40],[lamp[0],lamp[1]-2]]);LY(s,sol,EP(lamp[0],lamp[1]-2,9,2.4),0,0);
  var pad=[[cx-40,dt-1],[cx-36,dt-8],[cx+10,dt-8],[cx+14,dt-1]];LY(s,sol,pad,0);s.push([[cx-26,dt-6],[cx-2,dt-12]]);
  var sh=dt-RR(R,14,22),ph=[[cx-w+10,sh],[cx+w-10,sh]],rows2=[];var inner=RP(cx-w+10,ht+16,cx+w-10,dt-2);
  var cells=[];for(var x=cx-w+10;x<cx+w-10;x+=RR(R,16,20))cells.push([[x,ht+16],[x,sh]]);var cg=[];var hy=(ht+16+sh)/2;
  LY(s,sol,[[cx-w+10,sh],[cx+w-10,sh],[cx+w-10,sh+2],[cx-w+10,sh+2]],0);behind(s,[serp(cells),[[cx-w+10,hy],[cx+w-10,hy]]],sol);
  for(var l=0;l<RI(R,5,8);l++){var lx=RR(R,cx-w+14,cx+w-24),ly=R()<0.5?hy:sh;behind(s,[[[lx,ly],[lx,ly-8],[lx+8,ly-9],[lx+8,ly]]],sol);}
  var roll=[[cx-w,dt]].concat(quad([cx-w,dt],[cx-w,ht-4],[cx-w*0.7,ht],20).slice(1)).concat([[cx+w*0.7,ht]]).concat(quad([cx+w*0.7,ht],[cx+w,ht-4],[cx+w,dt],20).slice(1));
  var shutter=[[cx-w*0.72,ht],[cx+w*0.72,ht],[cx+w*0.72,ht+12],[cx-w*0.72,ht+12]];LY(s,sol,shutter,0);clipIn(s,[zz(cx-w*0.72,cx+w*0.72,ht,ht+12,3)],shutter);
  LY(s,sol,roll,0);clipIn(s,[serp([[[cx-w,ht+14],[cx-w*0.72,ht+14]],[[cx-w,ht+30],[cx-w*0.72,ht+30]]])],roll);behind(s,[poly(inner)],sol);
  var top=RP(cx-w-6,dt,cx+w+6,dt+6);LY(s,sol,top,1.2,0);
  [[cx-w,cx-w+56],[cx+w-56,cx+w]].forEach(function(p,i){var P=RP(p[0],dt+6,p[1],fy-4);LY(s,sol,P,0);for(var d=0;d<3;d++){var y0=dt+8+d*(fy-dt-14)/3,y1=y0+(fy-dt-14)/3-3;s.push(poly(RP(p[0]+4,y0,p[1]-4,y1)));LY(s,sol,EP((p[0]+p[1])/2,(y0+y1)/2,3,1.6),0.6,0);}
    LY(s,sol,RP(p[0]+2,fy-4,p[1]-2,fy),1,90);});
  var ch=[cx+RR(R,-10,10),fy];LY(s,sol,[[ch[0]-22,ch[1]-30],[ch[0]+22,ch[1]-30],[ch[0]+18,ch[1]-26],[ch[0]-18,ch[1]-26]],1.2,0);LY(s,sol,arc(ch[0],dt+18,20,14,PI,TAU).concat([[ch[0]+20,ch[1]-30],[ch[0]-20,ch[1]-30]]),0);[-16,16].forEach(function(o){s.push([[ch[0]+o,ch[1]-26],[ch[0]+o*1.1,ch[1]]]);});
  room(s,R,fy,sol,'stripes');return s;});

S('Hall stand with coats',['Home from the Rain','Hats on the Hooks','By the Front Door','Umbrella Waiting','Everyone\'s In'],function(R){
  var s=[],sol=[],fy=RR(R,178,184),cx=RR(R,136,164),top=RR(R,20,28);
  var hk=[[-34,top+18],[34,top+18],[-22,top+30],[22,top+30]];
  var coat=[cx+hk[0][0],hk[0][1]],cw=RR(R,26,30),cl=RR(R,96,110);var C=[[coat[0]-4,coat[1]],[coat[0]+4,coat[1]],[coat[0]+cw*0.6,coat[1]+16],[coat[0]+cw*0.7,coat[1]+cl],[coat[0]-cw*0.7,coat[1]+cl],[coat[0]-cw*0.6,coat[1]+16]];
  var C2x=cx+hk[1][0],C2=[[C2x-4,top+18],[C2x+4,top+18],[C2x+20,top+34],[C2x+18,top+86],[C2x-18,top+86],[C2x-20,top+34]];
  var hat=[cx+hk[3][0]+4,top+28];LY(s,sol,EP(hat[0],hat[1]+2,18,4),0,0);LY(s,sol,[[hat[0]-11,hat[1]],[hat[0]-10,hat[1]-16],[hat[0]+10,hat[1]-16],[hat[0]+11,hat[1]]],1.3,90);
  var scarf=[[cx-6,top+30],[cx+4,top+30],[cx+6,top+80],[cx-2,top+82]];LY(s,sol,scarf,0);s.push(zz(cx-4,cx+5,top+74,top+82,2));clipIn(s,[serp([[[cx-6,top+44],[cx+6,top+44]],[[cx-6,top+56],[cx+6,top+56]],[[cx-6,top+68],[cx+6,top+68]]])],scarf);
  LY(s,sol,C2,0);clipIn(s,hatch(C2,2.2,90),C2);s.push([[C2x,top+22],[C2x,top+86]]);
  LY(s,sol,C,0);s.push([[coat[0]-4,coat[1]],[coat[0]-cw*0.2,coat[1]+30],[coat[0],coat[1]+cl]]);s.push([[coat[0]+4,coat[1]],[coat[0]+cw*0.25,coat[1]+30]]);for(var b=0;b<4;b++)LY(s,sol,EP(coat[0]+2,coat[1]+34+b*14,1.6,1.6),0.6,0);
  var pole=[[cx-4,top],[cx+4,top],[cx+5,fy-26],[cx-5,fy-26]];LY(s,sol,pole,1.2,90);LY(s,sol,EP(cx,top-4,6,5),1.2,0);
  hk.forEach(function(h){s.push(quad([cx,h[1]-6],[cx+h[0]*0.7,h[1]],[cx+h[0],h[1]-6],8));});
  [-1,1].forEach(function(d){s.push([[cx,fy-26],[cx+d*30,fy-2],[cx+d*36,fy]]);});
  var ux=cx+RR(R,40,52)*sgn(R),um=[[ux,fy-6],[ux-8,fy-62],[ux,fy-74],[ux+8,fy-62]];LY(s,sol,um,0);clipIn(s,[zz(ux-8,ux+8,fy-70,fy-6,4)],um);s.push(arc(ux+3,fy-78,3,4,PI,TAU));
  var bt=[[cx-RR(R,48,60),fy]];var bx=bt[0][0];[0,14].forEach(function(o){var B=[[bx+o-6,fy],[bx+o-6,fy-30],[bx+o+4,fy-30],[bx+o+5,fy-6],[bx+o+12,fy-4],[bx+o+12,fy]];LY(s,sol,B,1.4,90);});
  var mat=[[cx-70,fy+4],[cx+70,fy+4],[cx+80,fy+14],[cx-80,fy+14]];LY(s,sol,mat,0);clipIn(s,[zz(cx-80,cx+80,fy+4,fy+14,3)],mat);
  var door=RP(cx+RR(R,80,96),20,cx+RR(R,150,170),fy);LY(s,sol,door,0);s.push(poly(RP(door[0][0]+8,30,door[1][0]-8,90)));s.push(poly(RP(door[0][0]+8,100,door[1][0]-8,fy-10)));LY(s,sol,EP(door[0][0]+8,110,2.4,2.4),0.8,0);
  room(s,R,fy,sol,'stripes');return s;});

S('Mechanical calculator',['Crank and Carry','Columns of Figures','Before the Microchip','The Clerk\'s Machine','Ten Keys Deep'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,132,156),w=RR(R,74,80),h=RR(R,60,66),f=sgn(R);
  var cr=[cx+f*(w+6),ty-h*0.55];var arm=tube(curve([[cr[0],cr[1]],[cr[0]+f*14,cr[1]-8],[cr[0]+f*22,cr[1]-24]],5),function(u){return 2.6;});LY(s,sol,EP(cr[0]+f*22,cr[1]-28,4,6),1,90);LY(s,sol,arm.P,1.2,90);LY(s,sol,EP(cr[0],cr[1],5,5),1,0);
  var car=RP(cx-w-10,ty-h-16,cx+w+10,ty-h);LY(s,sol,car,0);for(var d=0;d<RI(R,10,12);d++){var x=cx-w-4+d*((2*w+8)/11);s.push(poly(RP(x,ty-h-12,x+9,ty-h-4)));}
  var body=[[cx-w,ty-h],[cx+w,ty-h],[cx+w+6,ty],[cx-w-6,ty]];LY(s,sol,body,0);
  var cols=RI(R,8,10),cw=(2*w-24)/cols;for(var c=0;c<cols;c++){var x2=cx-w+14+c*cw;s.push([[x2+cw/2,ty-h+6],[x2+cw/2,ty-10]]);for(var k=0;k<4;k++){var kk=RI(R,0,8),ky=ty-h+8+kk*(h-20)/9;var KP=EP(x2+cw/2,ky,2.6,2.2);s.push(poly(KP));H(s,KP,1,0);}}
  var sideP=[[cx+w,ty-h],[cx+w+6,ty],[cx+w+16,ty-6],[cx+w+10,ty-h-6]];if(f<0)sideP=sideP.map(function(p){return [2*cx-p[0],p[1]];});LY(s,sol,sideP,1.4,90);
  var pp=[cx-f*RR(R,96,110),ty];var paper=[[pp[0]-26,ty],[pp[0]-22,ty-8],[pp[0]+26,ty-8],[pp[0]+24,ty]];LY(s,sol,paper,0);for(var l=0;l<3;l++)s.push([[pp[0]-16,ty-6+l*2],[pp[0]+16,ty-6+l*2]]);
  var pen=[[pp[0]-20,ty-12],[pp[0]+30,ty-26],[pp[0]+31,ty-23],[pp[0]-19,ty-9]];LY(s,sol,pen,0);
  wallT(s,R,ty+4,sol);return s;});

S('Bandoneon',['Bellows Breathing','Late Night Tango','Buttons Both Sides','Porteño Evening','Squeeze and Sigh'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,98,108),bw=RR(R,40,46),bh=RR(R,64,70),open=RR(R,60,90);
  var L=[cx-open/2-bw,cx-open/2],Rr=[cx+open/2,cx+open/2+bw];
  [L,Rr].forEach(function(b,i){var P=rrect(b[0],cy-bh/2,b[1],cy+bh/2,6);var face=rrect(b[0]+5,cy-bh/2+6,b[1]-5,cy+bh/2-6,4);
    for(var k=0;k<RI(R,14,18);k++){var bx=RR(R,b[0]+10,b[1]-10),by=RR(R,cy-bh/2+12,cy+bh/2-12);LY(s,sol,EP(bx,by,2.4,2.4),0.8,0);}
    var strap=[[b[0]+8,cy-bh/2+10],[b[1]-8,cy-bh/2+10],[b[1]-8,cy+bh/2-10],[b[0]+8,cy+bh/2-10]];
    LY(s,sol,face,0);clipIn(s,[serp([[[b[0]+5,cy-bh/2+16],[b[1]-5,cy-bh/2+16]],[[b[0]+5,cy+bh/2-16],[b[1]-5,cy+bh/2-16]]])],face);LY(s,sol,P,0);sideShade(s,P,0.2,1.4,90,i===0);});
  var bel=[[L[1],cy-bh/2+2],[Rr[0],cy-bh/2+2],[Rr[0],cy+bh/2-2],[L[1],cy+bh/2-2]];LY(s,sol,bel,0);
  var n=RI(R,9,12),zz2=[];for(var i=0;i<=n;i++){var x=L[1]+i*open/n,bul=Math.sin(PI*i/n)*6;zz2.push([x,cy-bh/2+2-(i%2?bul:0)],[x,cy+bh/2-2+(i%2?bul:0)]);if(i%2)zz2.reverse;}
  var folds=[];for(var j=0;j<=n;j++){var x2=L[1]+j*open/n;folds.push(j%2?[[x2,cy-bh/2-2],[x2,cy+bh/2+2]]:[[x2,cy+bh/2+2],[x2,cy-bh/2-2]]);}clipIn(s,[serp(folds)],bel.map(function(p,i){return [p[0],p[1]+(i<2?-4:4)];}));
  s.push(zz(L[1],Rr[0],cy-bh/2-2,cy-bh/2+4,open/n));s.push(zz(L[1],Rr[0],cy+bh/2-4,cy+bh/2+2,open/n));
  var ty=cy+bh/2+RR(R,26,34);var cs=[[cx-120,ty],[cx-118,ty-24],[cx-60,ty-24],[cx-58,ty]];if(R()<0.5)cs=cs.map(function(p){return [2*cx-p[0],p[1]];});LY(s,sol,cs,1.5,30);
  var stl=[cx+RR(R,-6,6),ty];LY(s,sol,EP(stl[0],ty-4,50,6),0,0);
  wallT(s,R,ty,sol);return s;});

S('Shamisen',['Three Strings','Plectrum and Skin','Teahouse Music','Long Neck, Square Drum','Festival Song'],function(R){
  var s=[],sol=[],f=1,cx=RR(R,92,108),cy=RR(R,140,150),a=RR(R,-0.85,-0.7),bw=RR(R,32,36);
  function T(P){return rot(P,cx,cy,a);}
  var bachi=T([[cx-10,cy+6],[cx-34,cy+30],[cx+6,cy+30],[cx-4,cy+6]]);LY(s,sol,bachi,0);clipIn(s,[zz(cx-34,cx+6,cy+6,cy+30,3)].map(T),bachi);
  var bridge=T(RP(cx-1,cy-12,cx+3,cy+12));LY(s,sol,bridge,0.8,0);
  [-6,0,6].forEach(function(o){s.push(T([[cx-bw+4,cy+o],[cx+170,cy+o*0.3]]));});
  var drum=T(rrect(cx-bw,cy-bw*0.95,cx+bw,cy+bw*0.95,8));var skin=T(rrect(cx-bw+5,cy-bw*0.95+5,cx+bw-5,cy+bw*0.95-5,5));LY(s,sol,skin,0);LY(s,sol,drum,0);HX(s,[drum,skin],1.6,a*57+90);
  var neck=T([[cx+bw,cy-4],[cx+150,cy-4],[cx+150,cy+4],[cx+bw,cy+4]]);LY(s,sol,neck,0);
  var head=T([[cx+150,cy-5],[cx+184,cy-4],[cx+184,cy+4],[cx+150,cy+5]]);LY(s,sol,head,1.1,0);
  [[158,-1],[168,1],[176,-1]].forEach(function(p){var pg=T([[cx+p[0]-2,cy+p[1]*14],[cx+p[0]+2,cy+p[1]*14],[cx+p[0]+2,cy],[cx+p[0]-2,cy]]);LY(s,sol,pg,0);});
  s.push(T([[cx-bw,cy],[cx-bw-8,cy]]));
  var mat=[[4,RR(R,176,180)],[296,RR(R,172,176)]],cush=[[cx+RR(R,120,150),mat[0][1]-2]];var cu=rrect(cush[0][0]-34,mat[0][1]-14,cush[0][0]+34,mat[0][1],6);LY(s,sol,cu,0);clipIn(s,[zz(cush[0][0]-34,cush[0][0]+34,mat[0][1]-14,mat[0][1],5)],cu);
  var tat=[];for(var x=4;x<296;x+=RR(R,46,56))tat.push([[x,mat[0][1]],[x,196]]);var tb=[];tb.push([[4,mat[0][1]],[296,mat[1][1]]]);behind(s,tb.concat([serp(tat)]),sol);behind(s,[rows(4,296,mat[1][1]+6,195,3.4)],sol);
  var sc=[];for(var p=0;p<4;p++){var px=4+p*73;sc.push(poly(RP(px+3,8,px+70,mat[1][1]-6)));sc.push([[px+3,40],[px+70,40]]);sc.push([[px+3,80],[px+70,80]]);sc.push([[px+36,8],[px+36,mat[1][1]-6]]);}behind(s,sc,sol);return s;});

S('Alphorn',['Call Across the Valley','Long Note at Dawn','Pine and Echo','From the High Pasture','Three Metres of Wood'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,168),f=sgn(R),bx=f>0?RR(R,200,240):RR(R,60,100),by=gy-4;
  var mx=bx-f*RR(R,150,170),my=gy-RR(R,70,80);
  var tubeP=tube(curve([[mx,my],[mx+f*60,my+26],[bx-f*50,by-14],[bx-f*16,by-6]],10),function(u){return 1.6+u*5;});
  var bell=[[bx-f*16,by-14]].concat(quad([bx-f*16,by-14],[bx,by-12],[bx+f*8,by-26],10).slice(1)).concat([[bx+f*8,by+2]]).concat(quad([bx+f*8,by+2],[bx,by],[bx-f*16,by+2],10).slice(1));
  LY(s,sol,bell,0);clipIn(s,hatch(bell,1.5,90),bell);s.push(EP(bx+f*8,by-12,3,14).concat([[bx+f*8+3,by-12]]));
  LY(s,sol,EP(mx,my,2.6,2.6),0,0);LY(s,sol,tubeP.P,0);var bands=[];for(var b=1;b<6;b++){var i=Math.floor(b/6*tubeP.L.length);bands.push(b%2?[tubeP.L[i],tubeP.R[tubeP.R.length-1-i]]:[tubeP.R[tubeP.R.length-1-i],tubeP.L[i]]);}s.push(serp(bands));
  var st=[mx+f*30,my+16];LY(s,sol,[[st[0]-3,st[1]],[st[0]+3,st[1]],[st[0]+5,gy],[st[0]-5,gy]],1.2,90);
  for(var t=0;t<RI(R,3,5);t++){var tx=pick(R,[RR(R,20,80),RR(R,220,280)]);pineT(bg,tx,gy-RR(R,6,14),RR(R,1.1,1.5),2.4);}
  var sh=RR(R,0.2,0.8)*292+4;
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,6,R));var pk=peaks(bg,R,gy-24,RR(R,70,90),RI(R,3,4),3);hills(bg,R,gy-2,RR(R,20,30),5);fin2(s,R,bg,sol,gy-26);return s;});

S('Conga drums',['Two Tall Barrels','Rumba in the Yard','Heel and Slap','Hoops and Skin','Street Corner Rhythm'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),cx=RR(R,140,160);
  [[cx-RR(R,30,36),fy,26,RR(R,104,112)],[cx+RR(R,30,36),fy,24,RR(R,94,100)]].forEach(function(d,i){var x=d[0],b=d[1],r=d[2],h=d[3],t=b-h;
    var top=EP(x,t,r*0.95,r*0.28);var body=[[x-r*0.95,t]].concat(cubic([x-r*0.95,t],[x-r*1.35,t+h*0.4],[x-r*1.2,t+h*0.7],[x-r*0.8,b],14).slice(1)).concat(arc(x,b,r*0.8,r*0.22,PI,0).reverse().slice(1)).concat(cubic([x+r*0.8,b],[x+r*1.2,t+h*0.7],[x+r*1.35,t+h*0.4],[x+r*0.95,t],14).slice(1));
    LY(s,sol,top,0);s.push(EP(x,t+2,r*0.95,r*0.28).concat([[x+r*0.95,t+2]]));
    for(var l=0;l<5;l++){var lx=x+(l-2)*r*0.42;var lug=RP(lx-1.6,t+8,lx+1.6,t+22);LY(s,sol,lug,0.8,0);}
    LY(s,sol,body,0);var st=[];for(var k=-4;k<=4;k++)st.push(cubic([x+k*r*0.22,t+r*0.2],[x+k*r*0.32,t+h*0.4],[x+k*r*0.3,t+h*0.7],[x+k*r*0.19,b+r*0.2],10));clipIn(s,[serp(st)],body,[RP(x-r*1.4,t+h*0.55,x+r*1.4,t+h*0.6)]);
    s.push(arc(x,t+h*0.55,r*1.27,r*0.3,0,PI));s.push(arc(x,t+h*0.6,r*1.27,r*0.3,0,PI));
    sideShade(s,body,0.25,1.6,80,i===0);});
  var stool=[cx+sgn(R)*RR(R,96,110),fy];LY(s,sol,EP(stool[0],fy-46,22,5),1.2,0);[-18,18].forEach(function(o){s.push([[stool[0]+o*0.8,fy-44],[stool[0]+o,fy]]);});s.push([[stool[0]-17,fy-16],[stool[0]+17,fy-16]]);
  var mar=[cx-sgn(R)*RR(R,96,110),fy-4];LY(s,sol,EP(mar[0],mar[1]-6,9,7),1.3,40);s.push([[mar[0]+7,mar[1]-2],[mar[0]+26,mar[1]+4]]);
  room(s,R,fy,sol);return s;});

// ---- batch 24 chunk C: places, vehicles, plants, landscapes, weather ----
function stoneW(s,sol,R,P,g){LY(s,sol,P,0);clipIn(s,hatch(P,g||2.6,RR(R,50,75)),P);return P;}

S('Watermill',['Wheel in the Race','Flour and Water','Millpond Morning','Turning Since 1790','Undershot and Slow'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,138,146),f=sgn(R),mx=RR(R,140,170),mw=RR(R,58,66),mh=RR(R,46,54),wx=mx-f*(mw+4),wy=gy-6,wr=RR(R,34,38);
  var sp=[];for(var k=0;k<12;k++){var a=k*TAU/12;sp.push([[wx,wy],[wx+wr*0.86*Math.cos(a),wy+wr*0.86*Math.sin(a)]]);}
  var paddles=[];for(var k2=0;k2<16;k2++){var a2=k2*TAU/16,c=Math.cos(a2),sn=Math.sin(a2);paddles.push([[wx+wr*0.86*c,wy+wr*0.86*sn],[wx+(wr+6)*c,wy+(wr+6)*sn]]);}
  var wheelP=EP(wx,wy,wr+6,wr+6);LY(s,sol,EP(wx,wy,4,4),1,0);A(s,sp);A(s,paddles);s.push(circle(wx,wy,wr));s.push(circle(wx,wy,wr*0.86));sol.push(wheelP);
  var race=[[wx-f*(wr+40),gy-36],[wx-f*(wr+40),gy-30],[wx-f*2,gy-44],[wx-f*2,gy-50]];race=[[wx-f*(wr+50),wy-wr-14],[wx,wy-wr-14],[wx,wy-wr-8],[wx-f*(wr+50),wy-wr-8]];LY(s,sol,race,1.2,0);
  var wall=RP(mx-mw,gy-mh,mx+mw,gy+8);LY(s,sol,[[mx-mw-6,gy-mh],[mx,gy-mh-RR(R,34,40)],[mx+mw+6,gy-mh]],0);var roof=[[mx-mw-6,gy-mh],[mx,gy-mh-36],[mx+mw+6,gy-mh]];clipIn(s,[scallopRows(mx-mw-6,mx+mw+6,gy-mh-34,gy-mh,7,4)],roof.concat([[mx+mw+6,gy-mh],[mx-mw-6,gy-mh]]));
  var dr=RP(mx-8,gy-26,mx+8,gy+8);LY(s,sol,dr,0);s.push([[mx,gy-26],[mx,gy+8]]);
  [[mx-mw+12,gy-mh+10],[mx+mw-28,gy-mh+10],[mx-mw+12,gy-30],[mx+mw-28,gy-30]].forEach(function(p){var W=RP(p[0],p[1],p[0]+16,p[1]+14);LY(s,sol,W,0);s.push([[p[0]+8,p[1]],[p[0]+8,p[1]+14]]);s.push([[p[0],p[1]+7],[p[0]+16,p[1]+7]]);});
  LY(s,sol,wall,0);clipIn(s,[brickS(mx-mw,gy-mh,mx+mw,gy+8,14,6)],wall);
  var ch=RP(mx+mw*0.5,gy-mh-46,mx+mw*0.5+10,gy-mh-14);LY(s,sol,ch,1.4,90);
  var wtr=[[4,gy+4],[296,gy+4],[296,196],[4,196]];behind(s,[[[4,gy+4],[296,gy+4]],waterS(R,4,296,gy+9,195,RR(R,5.5,6.5),1.2)],sol);
  for(var t=0;t<RI(R,2,3);t++){var tx=mx+f*RR(R,mw+30,mw+110);if(tx>20&&tx<280)treeR(bg,R,tx,gy+2,RR(R,14,20),2.6);}
  hills(bg,R,gy,RR(R,20,32),5);return fin2(s,R,bg,sol,gy-2);});

S('Lock-keeper\'s cottage',['Keeper of the Gates','Canal Side Home','Kettle On by the Lock','Beams and Bricks','Waiting for Boats'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,140,146),gx=RR(R,180,220),f=sgn(R);
  var cx2=RR(R,88,112),cw2=RR(R,44,50),ch2=RR(R,36,42),cb=wy-14;
  var sm=[];for(var q=0;q<3;q++){var P=scallop(cx2+cw2*0.5+5+q*8,cb-ch2-50-q*10,6+q*2,4+q,7,0.2);P.pop();LY(s,sol,P,0);}
  LY(s,sol,RP(cx2+cw2*0.5,cb-ch2-44,cx2+cw2*0.5+10,cb-ch2-14),1.4,90);
  var door=RP(cx2-8,cb-26,cx2+8,cb),w1=RP(cx2-cw2+8,cb-ch2+8,cx2-cw2+26,cb-ch2+24),w2=RP(cx2+cw2-26,cb-ch2+8,cx2+cw2-8,cb-ch2+24),w3=RP(cx2-cw2+8,cb-24,cx2-cw2+26,cb-8),w4=RP(cx2+cw2-26,cb-24,cx2+cw2-8,cb-8);
  [w1,w2,w3,w4].forEach(function(W){LY(s,sol,W,0);s.push([[(W[0][0]+W[1][0])/2,W[0][1]],[(W[0][0]+W[1][0])/2,W[2][1]]]);s.push([[W[0][0],(W[0][1]+W[2][1])/2],[W[1][0],(W[0][1]+W[2][1])/2]]);LY(s,sol,RP(W[0][0]-2,W[2][1],W[1][0]+2,W[2][1]+2),0,0);});
  LY(s,sol,door,1.6,90);
  var roof=[[cx2-cw2-6,cb-ch2],[cx2,cb-ch2-34],[cx2+cw2+6,cb-ch2]];LY(s,sol,roof,0);clipIn(s,[scallopRows(cx2-cw2-6,cx2+cw2+6,cb-ch2-32,cb-ch2,7,4)],roof.concat([[cx2+cw2+6,cb-ch2],[cx2-cw2-6,cb-ch2]]));
  var wl=RP(cx2-cw2,cb-ch2,cx2+cw2,cb);LY(s,sol,wl,0);clipIn(s,[brickS(cx2-cw2,cb-ch2,cx2+cw2,cb,12,6)],wl);
  for(var b=0;b<2;b++){var tx2=cx2+(b?1:-1)*(cw2+16);bush(s,sol,R,tx2,cb,RR(R,10,14),RR(R,14,20),2.6);}
  var gate=[[gx-6,wy-24],[gx+6,wy-24],[gx+6,196],[gx-6,196]];var beam=[[gx,wy-26],[gx+f*90,wy-34],[gx+f*90,wy-28],[gx,wy-20]];LY(s,sol,beam,1.4,0);LY(s,sol,gate,0);clipIn(s,[comb(gx-6,gx+6,wy-12,0,4)].concat([[[gx-6,wy-10],[gx+6,wy-10]],[[gx-6,wy+10],[gx+6,wy+10]]]),gate);
  var pad=[gx+f*20,wy-24];LY(s,sol,[[pad[0]-3,wy-24],[pad[0]-3,wy-36],[pad[0]+3,wy-36],[pad[0]+3,wy-24]],1,90);s.push([[pad[0],wy-36],[pad[0]+f*8,wy-42]]);
  var ch=[[4,wy-14],[gx,wy-14],[gx,wy+4],[4,wy+4]];
  var lw=[],cw=[];for(var y=wy-10;y<196;y+=RR(R,6,7))cw.push([[4,y],[296,y]]);behind(s,[[[4,wy-14],[296,wy-14]]],sol);
  var water=[[4,wy],[gx-6,wy],[gx-6,196],[4,196]];behind(s,[[[4,wy],[gx-6,wy]],waterS(R,4,gx-6,wy+5,195,RR(R,5.5,6.5),1)].map(function(st){return st.filter(function(p){return p[0]<=gx-6;});}),sol);
  var low=[[gx+6,wy+24],[296,wy+24],[296,196],[gx+6,196]];behind(s,[[[gx+6,wy+24],[296,wy+24]],waterS(R,gx+6,296,wy+30,195,RR(R,5.5,6.5),1)],sol);
  var wallL=RP(gx+6,wy-14,296,wy+24);behind(s,[brickS(gx+6,wy-14,296,wy+24,14,6)],sol);
  for(var t=0;t<RI(R,2,4);t++){var tx=RR(R,10,290);if(Math.abs(tx-cx2)<40||Math.abs(tx-gx)<30)continue;treeR(bg,R,tx,wy-14,RR(R,10,15),2.6);}
  hills(bg,R,wy-16,RR(R,16,26),5);return fin2(s,R,bg,sol,wy-18);});

S('Steam roller',['Fresh Tarmac','Big Front Drum','Road Gang, 1920','Flywheel and Funnel','Slow and Very Heavy'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,164,170),cx=RR(R,140,160),f=sgn(R);
  var fx=cx+f*RR(R,62,70),fr=RR(R,24,28),rx=cx-f*RR(R,44,52),rr=RR(R,30,34);
  var drum=[[fx-fr*0.9,gy-fr*2],[fx+fr*0.9,gy-fr*2],[fx+fr*0.9,gy],[fx-fr*0.9,gy]];var fork=[[fx-4,gy-fr*2-24],[fx+4,gy-fr*2-24],[fx+4,gy-fr*2],[fx-4,gy-fr*2]];LY(s,sol,fork,1,90);LY(s,sol,EP(fx,gy-fr*2-26,8,3),1,0);
  LY(s,sol,drum,0);clipIn(s,hatch(drum,2.2,90),drum,[RP(fx-fr*0.5,gy-fr*2+4,fx+fr*0.5,gy-4)]);s.push(poly(RP(fx-fr*0.5,gy-fr*2+4,fx+fr*0.5,gy-4)));
  var rw=EP(rx,gy-rr,rr,rr);var sp=[];for(var k=0;k<10;k++){var a=k*TAU/10;sp.push([[rx,gy-rr],[rx+rr*0.8*Math.cos(a),gy-rr+rr*0.8*Math.sin(a)]]);}
  LY(s,sol,EP(rx,gy-rr,4,4),1,0);A(s,sp);s.push(circle(rx,gy-rr,rr*0.8));LY(s,sol,rw,0);s.push(zz(rx-rr,rx+rr,gy-rr*2,gy-rr*2,1));
  var cabT=gy-rr*2-RR(R,40,46);var canopy=RP(rx-rr-6,cabT-4,rx+rr+14,cabT);LY(s,sol,canopy,1,0);[rx-rr,rx+rr+8].forEach(function(x){LY(s,sol,RP(x-1.5,cabT,x+1.5,gy-rr*1.6),0,0);});
  var fwx=rx+f*rr*0.2,fwy=gy-rr*2-14;LY(s,sol,EP(fwx,fwy,12,12),0,0);s.push(circle(fwx,fwy,9));
  var boiler=[[rx,gy-rr*2+10],[fx-f*4,gy-rr*2+10],[fx-f*4,gy-rr*2-14],[rx,gy-rr*2-14]];boiler=RP(Math.min(rx,fx-f*4),gy-rr*2-14,Math.max(rx,fx-f*4),gy-rr*2+10);
  var fun=[fx-f*20,gy-rr*2-14];LY(s,sol,[[fun[0]-5,fun[1]],[fun[0]-5,fun[1]-38],[fun[0]-8,fun[1]-44],[fun[0]+8,fun[1]-44],[fun[0]+5,fun[1]-38],[fun[0]+5,fun[1]]],1.2,90);
  var sm=[];for(var i=0;i<4;i++)sm.push(scallop(fun[0]+f*(i*14),fun[1]-54-i*10,8+i*3,5+i*2,7,0.2));sm.forEach(function(P){P.pop();LY(s,sol,P,0);});
  LY(s,sol,boiler,0);for(var b=1;b<4;b++){var bxx=boiler[0][0]+b*(boiler[1][0]-boiler[0][0])/4;s.push([[bxx,boiler[0][1]],[bxx,boiler[2][1]]]);}H(s,RP(boiler[0][0],boiler[2][1]-6,boiler[1][0],boiler[2][1]),1.4,0);
  var road=[];road.push([[4,gy],[296,gy]]);var dd=1,rp=[];for(var y=gy+5;y<196;y+=RR(R,5,6)){var x0=f>0?fx-fr:4,x1=f>0?296:fx+fr;if(dd>0)rp.push([4,y],[296,y]);else rp.push([296,y],[4,y]);dd=-dd;}
  var fresh=f>0?RP(4,gy,fx-fr,196):RP(fx+fr,gy,296,196);road.push(rp);behind(s,road,sol);clipIn(s,hatch(fresh,3,30),fresh,sol);
  for(var c=0;c<3;c++){var cnx=f>0?RR(R,230,290):RR(R,10,70);var cone=[[cnx-6,gy],[cnx,gy-16],[cnx+6,gy]];LY(s,sol,cone,1.2,0);}
  var bgS=[];gnd(bgS,R,gy-14,4,0);hills(bg,R,gy-16,RR(R,18,26),5);behind(s,[[[4,gy-14],[296,gy-14]]],sol);return fin2(s,R,bg,sol,gy-16);});

S('Bathyscaphe',['Into the Trench','Float Above, Ball Below','Seven Miles Down','Searchlight on the Silt','Pressure and Patience'],function(R){
  var s=[],sol=[],cx=RR(R,136,164),cy=RR(R,70,80),L=RR(R,92,100),h=RR(R,26,30),f=sgn(R);
  var gx=cx+f*RR(R,6,14),gr=RR(R,17,19),gy=cy+h+gr+4;
  var port=EP(gx+f*gr*0.3,gy,4.5,4.5);LY(s,sol,port,1,0);var lamp=[gx-f*gr*0.4,gy+gr*0.9];LY(s,sol,EP(lamp[0],lamp[1]+2,4,3),1,0);
  var beam=[[lamp[0],lamp[1]+4],[lamp[0]-f*60,196],[lamp[0]+f*30,196]];
  var ball=EP(gx,gy,gr,gr);LY(s,sol,ball,0);clipIn(s,hatch(ball,1.8,f*30),ball,[EP(gx-f*gr*0.3,gy-gr*0.3,gr*0.45,gr*0.4)]);
  LY(s,sol,RP(gx-8,gy-gr-4,gx+8,gy-gr+2),1,90);
  var tw=RP(cx-14,cy-h-16,cx+14,cy-h+2);LY(s,sol,[[cx-10,cy-h-22],[cx+10,cy-h-22],[cx+10,cy-h-16],[cx-10,cy-h-16]],1,0);LY(s,sol,tw,0);s.push([[cx-14,cy-h-8],[cx+14,cy-h-8]]);
  var float=[[cx-L,cy]].concat(arc(cx-L+h*0.9,cy,h*0.9,h,PI,1.5*PI).slice(1)).concat(arc(cx+L-h,cy,h*1.3,h,1.5*PI,TAU).slice(1)).concat(arc(cx+L-h,cy,h*1.3,h,0,PI/2).slice(1)).concat(arc(cx-L+h*0.9,cy,h*0.9,h,PI/2,PI).slice(1));
  if(f<0)float=float.map(function(p){return [2*cx-p[0],p[1]];});
  LY(s,sol,float,0);var ribs=[];for(var x=cx-L+16;x<cx+L-10;x+=RR(R,12,15))ribs.push([[x,cy-h-2],[x,cy+h+2]]);clipIn(s,[serp(ribs)],float);clipIn(s,hatch(float.filter(function(p){return p[1]>=cy+h*0.35;}),1.6,0),float);
  var fin=[[cx-f*L+f*4,cy-6],[cx-f*L-f*14,cy-22],[cx-f*L-f*14,cy+22],[cx-f*L+f*4,cy+6]];LY(s,sol,fin,1.4,90);
  var bub=[];var bx=cx+f*(L-10),byy=cy-h;for(var i=0;i<5;i++){var P=EP(bx+f*(i%2?3:-2),byy-8-i*9,2+i*0.6,2+i*0.6);bub.push(P);}bub.forEach(function(P,i){s.push([[bx,byy-2-i*9+4],[bx,byy-2-i*9]]);LY(s,sol,P,0);});
  var bed=[];for(var x2=4;x2<=296;x2+=4)bed.push([x2,RR(R,176,180)+4*Math.sin(x2/40)]);var bedP=[[4,196]].concat(bed).concat([[296,196]]);LY(s,sol,bedP,0);
  clipIn(s,[zz(Math.min(beam[1][0],beam[2][0]),Math.max(beam[1][0],beam[2][0]),lamp[1]+4,196,4)],beam,sol);behind(s,[beam],sol);
  for(var c=0;c<RI(R,3,5);c++){var cx3=RR(R,10,290),cb=interpY(bed,cx3);LY(s,sol,[[cx3-2,cb],[cx3-1,cb-RR(R,10,22)],[cx3+1,cb-RR(R,10,22)],[cx3+2,cb]],0);}
  behind(s,[waterS(R,4,296,8,180,RR(R,6.5,7.5),0.9)],sol.concat([beam]));return s;});

S('Lime kiln',['Burnt Stone','Draw Arch','Fields Sweetened','Quarry Hill Kiln','Mortar Before Cement'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,154,160),cx=RR(R,136,164),w=RR(R,70,78),h=RR(R,66,74),f=sgn(R);
  var body=[[cx-w,gy],[cx-w*0.82,gy-h],[cx+w*0.82,gy-h],[cx+w,gy]];
  var arch=archP(cx,gy,RR(R,15,18),RR(R,16,20));var inner=archP(cx,gy,10,12);LY(s,sol,inner,1.4,0);LY(s,sol,arch,0);var vs=[];for(var k=0;k<9;k++){var a=PI+k*PI/8;vs.push([[cx+16*Math.cos(a),gy-18+16*Math.sin(a)],[cx+24*Math.cos(a),gy-18+24*Math.sin(a)]]);}A(s,vs);s.push(arc(cx,gy-18,24,24,PI,TAU));
  var ramp=f>0?[[cx+w*0.82,gy-h],[cx+w*0.82+70,gy-h+10],[296,gy-h+26],[296,gy],[cx+w,gy]]:[[cx-w*0.82,gy-h],[cx-w*0.82-70,gy-h+10],[4,gy-h+26],[4,gy],[cx-w,gy]];
  var cart=[f>0?cx+w+40:cx-w-40,gy-h+12];LY(s,sol,RP(cart[0]-14,cart[1]-12,cart[0]+14,cart[1]),1.6,90);LY(s,sol,EP(cart[0]-6,cart[1]+2,4,4),1,0);
  LY(s,sol,body,0);clipIn(s,[brickS(cx-w,gy-h,cx+w,gy,RR(R,14,18),RR(R,7,8))],body);
  LY(s,sol,ramp,0);clipIn(s,hatch(ramp,3,RR(R,20,40)),ramp);
  var sm=[];for(var i=0;i<4;i++){var P=scallop(cx+f*i*10,gy-h-10-i*12,10+i*3,5+i,7,0.2);P.pop();LY(s,sol,P,0);}
  var pile=[[cx-w-50*f,gy]].concat(arc(cx-f*(w+24),gy,24,14,PI,TAU).slice(1));LY(s,sol,arc(cx-f*(w+24),gy,24,14,PI,TAU),0);spots(s,arc(cx-f*(w+24),gy,24,14,PI,TAU),R,6,1.6,0);
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,6,R));hills(bg,R,gy-2,RR(R,26,40),5);fin(s,R,bg,sol,gy-3);return s;});

S('Stone circle',['Midsummer Alignment','Old Stones Standing','Ring on the Downs','Shadows Like Hands','Before the Calendar'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,128,136),cx=RR(R,140,160),rx=RR(R,110,120),ry=RR(R,24,30),n=RI(R,11,13);
  var st=[];for(var i=0;i<n;i++){var a=i/n*TAU+R()*0.1,x=cx+rx*Math.cos(a),y=gy+ry+ry*Math.sin(a),sc=0.75+0.35*(y-gy)/(2*ry);var w=RR(R,7,10)*sc,h=RR(R,24,40)*sc;if(R()<0.15)h*=0.45;
    st.push({x:x,y:y,P:blob([[x-w,y],[x-w*1.1,y-h*0.6],[x-w*0.6,y-h],[x+w*0.7,y-h*0.95],[x+w*1.1,y-h*0.5],[x+w,y]],4).filter(function(p){return p[1]<=y;}).concat([[x+w,y],[x-w,y]]),sh:a});}
  st.sort(function(a,b){return b.y-a.y;}).forEach(function(o){LY(s,sol,o.P,0);clipIn(s,hatch(o.P,2.2,RR(R,60,80)),o.P,[o.P.map(function(p){return [o.x-(o.x-p[0])*0.4-4,p[1]];})]);s.push([[o.x+6,o.y],[o.x+RR(R,20,34),o.y+RR(R,2,5)]]);});
  var lt=[cx+RR(R,-20,20),gy+ry+4];LY(s,sol,[[lt[0]-18,lt[1]],[lt[0]-16,lt[1]-8],[lt[0]+16,lt[1]-9],[lt[0]+18,lt[1]]],1.6,0);
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,5,R));hills(bg,R,gy-2,RR(R,16,26),5);
  sunH(bg,RR(R,40,260),gy-2,RR(R,12,16));fin(s,R,bg,sol,gy-3);return s;});

S('Cairn on a summit',['Add One Stone','Above the Cloud Line','The Top at Last','Wind on the Ridge','Marker for the Lost'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,170),top=RR(R,112,120),f=sgn(R);
  var rows2=RI(R,8,9),y=top+58,stones=[];for(var r=0;r<rows2;r++){var w=44-r*4.6,n=Math.max(1,Math.round(w/9)),sh=RR(R,8,10);for(var k=0;k<n;k++){var x0=cx-w+k*(2*w/n),x1=x0+2*w/n;stones.push(blob([[x0+1,y],[x0,y-sh*0.6],[x0+3,y-sh],[x1-3,y-sh],[x1,y-sh*0.5],[x1-1,y]],3));}y-=sh;}
  stones.reverse().forEach(function(P,i){LY(s,sol,P,0);if(i%3===0)clipIn(s,hatch(P,1.6,60),P);});
  var ridge=[[4,196],[4,top+80],[60,top+70],[cx-60,top+58],[cx,top+54],[cx+60,top+60],[240,top+76],[296,top+90],[296,196]];var rp=curve(ridge.slice(1,-1),6);var RG=[[4,196]].concat(rp).concat([[296,196]]);
  LY(s,sol,RG,0);clipIn(s,hatch(RG,3.2,RR(R,40,60)*f),RG,[[[cx-90,top+70],[cx+40,top+64],[cx+20,top+110],[cx-60,top+120]]]);
  for(var b=0;b<RI(R,4,7);b++){var bx=RR(R,30,270),by=interpY(rp,bx)+RR(R,8,30);if(Math.abs(bx-cx)<40)continue;LY(s,sol,EP(bx,by,RR(R,5,9),RR(R,3,5)),0,0);}
  var cl=[];for(var c=0;c<3;c++){var P=scallop(RR(R,20,280),RR(R,top+40,top+60)+c*4,RR(R,30,50),RR(R,6,9),10,0.15);P.pop();cl.push(P);}cl.forEach(function(P){LY(s,sol,P,0);});
  var far=[];peaks(far,R,top+50,RR(R,50,70),RI(R,3,5),3);behind(s,far,sol);
  return sky2(s,R,top+44,sol);});

S('Water lilies on a pond',['Floating Garden','Pads and Petals','Afternoon by the Pool','Frog\'s Doorstep','Still Water Blooms'],function(R){
  var s=[],sol=[],hy=RR(R,52,62);
  var pads=[],n=RI(R,9,12);for(var i=0;i<n*3&&pads.length<n;i++){var y=RR(R,hy+14,186),sc=0.5+0.7*(y-hy)/(196-hy),r=RR(R,20,28)*sc,x=RR(R,10+r,290-r);if(pads.some(function(p){return Math.hypot(p[0]-x,(p[1]-y)*2.6)<p[2]+r;}))continue;pads.push([x,y,r]);}
  pads.sort(function(a,b){return b[1]-a[1];});
  var fl=pads.slice(0,3).map(function(p){return [p[0]+RR(R,-p[2]*0.3,p[2]*0.3),p[1]-p[2]*0.12,p[2]*0.55];});
  fl.forEach(function(q){var x=q[0],y=q[1],r=q[2];for(var k=0;k<5;k++){var a=PI+0.3+k*(PI-0.6)/4,tip=[x+r*1.2*Math.cos(a),y+r*1.3*Math.sin(a)-2];var P=lens([x,y],tip,r*0.24);LY(s,sol,P,0);}var cup=lens([x-r,y],[x+r,y],r*0.35);LY(s,sol,cup,1.2,0);});
  pads.forEach(function(p){var x=p[0],y=p[1],r=p[2],ry=r*0.34,a0=R()*TAU;var P=[[x,y]].concat(arc(x,y,r,ry,a0+0.25,a0+TAU-0.25)).concat([[x,y]]);LY(s,sol,P,0);var v=[];for(var k=0;k<6;k++){var a=a0+0.6+k*(TAU-1.2)/5;v.push([x,y],[x+r*0.9*Math.cos(a),y+ry*0.9*Math.sin(a)]);}s.push(v);});
  var reeds=[];for(var r=0;r<RI(R,8,12);r++){var rx=RR(R,6,294),rb=hy+RR(R,2,8),rh=RR(R,26,50);reeds.push([[rx,rb],[rx+RR(R,-3,3),rb-rh]]);if(R()<0.4){var c=EP(rx,rb-rh*0.75,1.8,6);reeds.push(c.concat([c[0]]));}}A(s,reeds);
  behind(s,[[[4,hy],[296,hy]],waterS(R,4,296,hy+5,195,RR(R,6,7),0.8)],sol);
  var bank=[];hills(bank,R,hy,RR(R,14,22),4);behind(s,bank,sol);return sky2(s,R,hy-2,sol);});

S('Apricots on a branch',['Orchard Wall in July','Velvet and Gold','Ripe by the Bricks','Stone Fruit Morning','Sun-Warm Apricots'],function(R){
  var s=[],sol=[],f=sgn(R),y0=RR(R,40,60);
  var br=[[4,y0],[80,y0+RR(R,6,14)],[160,y0+RR(R,6,18)],[240,y0+RR(R,0,12)],[296,y0-6]];var bp=curve(br,6);
  var fr=[];for(var k=0;k<RI(R,6,8);k++){var t=RR(R,0.08,0.92),p=bp[Math.floor(t*(bp.length-1))],fy=p[1]+RR(R,20,30),fx=p[0]+RR(R,-10,10),w=RR(R,12,14);if(fr.some(function(q){return Math.hypot(q[0]-fx,q[1]-fy)<w*1.9;}))continue;fr.push([fx,fy,w,p]);}
  fr.sort(function(a,b){return b[1]-a[1];}).forEach(function(q){var fx=q[0],fy=q[1],w=q[2],p=q[3];var P=EP(fx,fy,w,w*0.95);s.push([[p[0],p[1]],[fx,fy-w*0.95]]);LY(s,sol,P,0);s.push(quad([fx,fy-w*0.95],[fx+w*0.35,fy],[fx+w*0.05,fy+w*0.9],8));shadeE(s,fx,fy,w,w*0.95,2,70,f,0.4);});
  for(var l=0;l<RI(R,6,8);l++){var t2=RR(R,0.05,0.95),p2=bp[Math.floor(t2*(bp.length-1))],dir=l%2?1:-1,a=dir>0?RR(R,0.6,1.3):-RR(R,0.6,1.3),L=RR(R,34,42),tip=[p2[0]+L*Math.cos(a)*sgn(R),p2[1]+L*Math.sin(a)];if(tip[1]<8)tip[1]=8;
    var lf=lens(p2,tip,RR(R,10,12));LY(s,sol,lf,0);s.push([p2,tip]);var m=lerp(p2,tip,0.5);clipIn(s,hatch(lf,3.6,RR(R,20,60)),lf);}
  bough(s,sol,R,br,6,3.5);
  behind(s,[brickS(4,4,296,196,RR(R,22,26),RR(R,10,12))],sol);return s;});

S('Hellebores',['Winter Rose','Nodding in the Frost','Speckled Throats','First Flowers of the Year','Shade Bed in February'],function(R){
  var s=[],sol=[],gy=RR(R,168,174),cx=RR(R,140,160);
  var fl=[];for(var i=0;i<RI(R,4,5);i++)fl.push([cx+(i-2)*RR(R,40,48)+RR(R,-6,6),RR(R,60,96),RR(R,20,24),RR(R,-0.4,0.4)]);
  fl.forEach(function(q){var x=q[0],y=q[1],r=q[2],tilt=q[3];var pet=[];for(var k=0;k<5;k++){var a=tilt+PI/2+(k-2)*0.62,tip=[x+r*1.3*Math.cos(a),y+r*1.1*Math.sin(a)];pet.push(lens([x,y-r*0.2],tip,r*0.42));}
    var cen=EP(x+r*0.1*Math.cos(tilt+PI/2),y+r*0.4,r*0.32,r*0.22);LY(s,sol,cen,0);for(var st=0;st<7;st++){var a2=tilt+PI/2+(st-3)*0.25;s.push([[x,y+r*0.35],[x+r*0.6*Math.cos(a2),y+r*0.35+r*0.6*Math.sin(a2)]]);}
    pet.forEach(function(P){LY(s,sol,P,0);s.push([P[0],P[Math.floor(P.length/2)]]);});
    var stem=tube(curve([[x,y-r*0.3],[x-tilt*20,y-24],[x+RR(R,-14,14),y+40],[cx+RR(R,-20,20),gy]],6),function(u){return 1.6;});LY(s,sol,stem.P,0);});
  for(var l=0;l<RI(R,3,4);l++){var bx=cx+RR(R,-60,60),side=sgn(R),L=RR(R,50,70);var base=[bx,gy];for(var lf=0;lf<3;lf++){var a=-PI/2+side*(0.4+lf*0.22),tip=[bx+L*Math.cos(a)*side*0+L*Math.cos(a),gy-20+L*Math.sin(a)*0.6];var P=lens([bx,gy-20],[bx+L*Math.cos(a),gy-20+L*0.7*Math.sin(a)],7);LY(s,sol,P,0);s.push([[bx,gy-20],[bx+L*Math.cos(a),gy-20+L*0.7*Math.sin(a)]]);}s.push([[bx,gy],[bx,gy-20]]);}
  var bed=[[4,gy],[296,gy]];behind(s,[bed],sol);behind(s,[rows(4,296,gy+4,195,RR(R,4,5))],sol);
  behind(s,[brickS(4,4,296,gy-RR(R,30,50),RR(R,20,24),RR(R,9,11))],sol);behind(s,[[[4,gy-40],[296,gy-40]]],sol);return s;});

S('Gunnera leaves',['Giant Rhubarb','Umbrella for a Child','Prehistoric Shade','Leaf Bigger Than Me','By the Stream Bank'],function(R){
  var s=[],sol=[],gy=RR(R,168,176),cx=RR(R,140,160);
  function gleaf(x,y,w,h,a){var P=[],n=13;for(var i=0;i<=n;i++){var t=i/n,ang=PI+t*PI,rr=1+0.14*Math.abs(Math.sin(t*PI*6.5));P.push([x+w*rr*Math.cos(ang),y+h*rr*Math.sin(ang)*(0.6+0.4*t)]);}
    var low=arc(x,y,w,h*0.4,0,PI).slice(1,-1);P=P.concat(low);return rot(P,x,y,a);}
  var lv=[[cx-RR(R,50,62),RR(R,70,80),RR(R,66,74),RR(R,38,44),RR(R,-0.25,-0.1)],[cx+RR(R,50,62),RR(R,60,72),RR(R,70,78),RR(R,40,46),RR(R,0.1,0.25)],[cx+RR(R,-10,10),RR(R,98,108),RR(R,52,58),RR(R,30,34),RR(R,-0.1,0.1)]];
  lv.slice().reverse().forEach(function(q){var P=gleaf(q[0],q[1],q[2],q[3],q[4]);LY(s,sol,P,0);var v=[];for(var k=0;k<7;k++){var a=PI+(k+0.5)*PI/7,e=rot([[q[0]+q[2]*0.95*Math.cos(a),q[1]+q[3]*0.95*Math.sin(a)]],q[0],q[1],q[4])[0];v.push([q[0],q[1]],e);}clipIn(s,[v],P);clipIn(s,hatch(P,RR(R,3.4,4),RR(R,30,60)),P);
    var st=tube([[q[0],q[1]],[q[0]+RR(R,-6,6),(q[1]+gy)/2],[q[0]*0.3+cx*0.7,gy]],function(u){return 2.4+u*1.6;});LY(s,sol,st.P,0);s.push(quills(q[0],(q[1]+gy)/2,2,20,-PI/2,PI/2,3,6,R));});
  var cone=[[cx-10,gy]].concat(raceme(cx,gy-60,56,9,R)).concat([[cx+10,gy]]);
  var stream=[[4,gy+6],[296,gy+2],[296,196],[4,196]];behind(s,[[[4,gy+6],[296,gy+2]],waterS(R,4,296,gy+10,195,RR(R,5,6),1)],sol);
  for(var g=0;g<RI(R,2,3);g++){var gx=pick(R,[RR(R,10,40),RR(R,260,290)]);s.push(grass(gx-12,gx+12,gy+4,RR(R,20,30),3,R));}
  var bg=[];for(var i=0;i<RI(R,3,4);i++){var tx=RR(R,10,290);bg.push([[tx,gy],[tx,4]]);bg.push([[tx+10,4],[tx+10,gy]]);}behind(s,bg,sol);behind(s,[rows(4,296,6,gy-2,RR(R,6.5,7.5))],sol);return s;});

S('Pine cone on the forest floor',['Scales in a Spiral','Fallen in September','Needles and Moss','Squirrel Missed One','Seeds Still Inside'],function(R){
  var s=[],sol=[],cx=RR(R,136,164),cy=RR(R,112,120),f=sgn(R),L=RR(R,64,72),W=RR(R,30,34),a=RR(R,-0.5,-0.2)*f;
  function T(P){return rot(P,cx,cy,a+PI/2);}
  var sc=[],rowsN=9;for(var r=0;r<rowsN;r++){var t=r/(rowsN-1),y=-L+t*2*L,w=W*Math.sin(PI*(0.1+t*0.85))+3,n=Math.max(3,Math.round(w/6));for(var k=0;k<n;k++){var x=-w+(k+0.5+(r%2)*0.5)*(2*w/n);if(Math.abs(x)>w)continue;var sw=2*w/n*0.62,sh=L/rowsN*1.3;
    sc.push({y:y,P:T([[cx+x-sw,cy+y],[cx+x-sw*0.9,cy+y+sh*0.7],[cx+x,cy+y+sh],[cx+x+sw*0.9,cy+y+sh*0.7],[cx+x+sw,cy+y]])});}}
  sc.sort(function(p,q){return q.y-p.y;}).forEach(function(o,i){LY(s,sol,o.P,0);H(s,o.P,1.8,30);});
  var stem=T([[cx-3,cy-L-2],[cx-3,cy-L-12],[cx+3,cy-L-12],[cx+3,cy-L-2]]);LY(s,sol,stem,0);
  var out=T(EP(cx,cy,W+4,L+4));
  for(var n2=0;n2<RI(R,14,20);n2++){var nx=RR(R,10,290),ny=RR(R,150,192),na=RR(R,-0.8,0.8),nl=RR(R,20,34);s.push([[nx,ny],[nx+nl*Math.cos(na),ny+nl*Math.sin(na)*0.4]]);}
  var moss=[];for(var m=0;m<RI(R,3,4);m++){var mx=pick(R,[RR(R,20,80),RR(R,220,280)]),my=RR(R,150,175);var P=scallop(mx,my,RR(R,20,30),RR(R,8,12),12,0.2);P.pop();LY(s,sol,P,0);clipIn(s,[zz(mx-30,mx+30,my-12,my+12,2.4)],P);}
  var tw=tube(curve([[RR(R,10,40),RR(R,180,190)],[120,RR(R,176,186)],[RR(R,220,260),RR(R,184,192)]],6),function(u){return 3-u*1.5;});LY(s,sol,tw.P,1.6,0);
  var ground=[[4,140],[296,134]];behind(s,[ground,rows(4,296,140,195,RR(R,6,7))],sol);var trunks=[];for(var t=0;t<RI(R,3,5);t++){var tx=RR(R,10,290),tw2=RR(R,8,16);trunks.push([[tx,138],[tx,4]],[[tx+tw2,4],[tx+tw2,136]]);}behind(s,trunks,sol);
  behind(s,[rows(4,296,6,134,RR(R,8,9))],sol);return s;});

S('Fog in a valley',['Morning Inversion','Ridges Like Islands','Sea of Cloud','Before It Burns Off','Hills Above the White'],function(R){
  var s=[],sol=[],bg=[];
  var near=[[4,RR(R,120,130)],[60,RR(R,108,118)],[130,RR(R,128,136)],[200,RR(R,112,120)],[296,RR(R,100,110)]],np=curve(near,8);var NP=[[4,196]].concat(np).concat([[296,196]]);
  var pines=[];for(var p=0;p<RI(R,7,10);p++){var px=RR(R,10,290),pb=interpY(np,px)+2;pineT(pines,px,pb,RR(R,0.9,1.3),2.2);}A(s,pines);pines.forEach(function(st){});
  LY(s,sol,NP,0);clipIn(s,hatch(NP,4.4,RR(R,30,50)),NP);
  var fogTop=RR(R,92,100),fog=[];for(var i=0;i<3;i++){var y=fogTop+i*8,P=[];for(var x=4;x<=296;x+=3)P.push([x,y+2*Math.sin(x/18+i)+1.2*Math.sin(x/7)]);fog.push(P);}
  var mid=[[4,RR(R,80,90)],[90,RR(R,64,74)],[170,RR(R,84,92)],[230,RR(R,70,80)],[296,RR(R,86,94)]],mp=curve(mid,8);var MP=[[4,fogTop]].concat(mp.map(function(p){return [p[0],Math.min(p[1],fogTop)];})).concat([[296,fogTop]]);
  fog.forEach(function(P){behind(s,[P],sol);});var fz=[];for(var j=0;j<RI(R,4,6);j++){var fx=RR(R,10,250),fw=RR(R,30,50),fy=fogTop+RR(R,-6,20);fz.push(scallop(fx+fw/2,fy,fw/2,4,8,0.2).filter(function(p){return p[1]<=fy;}));}behind(s,fz,sol);
  LY(s,sol,MP.filter(function(p,i){return true;}),0);clipIn(s,hatch(MP,4.2,RR(R,-30,-50)),MP);
  var far=[[4,fogTop-6]],x2=4;while(x2<296){x2=Math.min(296,x2+RR(R,30,60));far.push([x2,fogTop-RR(R,30,60)]);x2=Math.min(296,x2+RR(R,20,40));far.push([x2,fogTop-RR(R,6,16)]);}far.push([296,fogTop-6]);var FP=far.concat([[296,fogTop],[4,fogTop]]);LY(s,sol,FP,0);clipIn(s,hatch(FP,5,0),FP,sol.slice(0,-1));
  var sun=[RR(R,60,240),RR(R,26,40)];LY(s,sol,EP(sun[0],sun[1],12,12),0,0);
  var skyL=[],d=1;for(var y2=8;y2<fogTop;y2+=RR(R,6,7.5)){if(d>0)skyL.push([4,y2],[296,y2]);else skyL.push([296,y2],[4,y2]);d=-d;}behind(s,[skyL],sol);return s;});

S('Thunderhead over the prairie',['Anvil at Four O\'Clock','Storm Coming In','Tall as the Sky','Wheat Before the Rain','Big Weather'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,150,156),cx=RR(R,120,180);
  var anv=[[cx-110,RR(R,30,36)],[cx-40,20],[cx+60,18],[cx+120,RR(R,28,34)],[cx+70,40],[cx+20,44],[cx-50,42]];var AP=blob(anv,5).map(function(p){return [Math.max(5,Math.min(295,p[0])),Math.max(8,p[1])];});
  var tower=[[cx-34,44]].concat(scallop(cx,96,74,52,14,0.12).filter(function(p){return p[1]>44&&p[1]<gy-30;})).concat([[cx+34,44]]);
  var base=[[cx-90,gy-30],[cx+90,gy-30],[cx+80,gy-20],[cx-80,gy-20]];
  var rain=[[cx-70,gy-20],[cx+60,gy-20],[cx+40,gy],[cx-90,gy]];
  var body=scallop(cx,92,82,58,16,0.12);body.pop();body=body.map(function(p){return [Math.max(5,Math.min(295,p[0])),Math.min(gy-26,Math.max(36,p[1]))];});
  LY(s,sol,AP,0);clipIn(s,hatch(AP,4.4,-8),AP);LY(s,sol,body,0);clipIn(s,hatch(body.filter(function(p){return p[1]>80;}),3.6,15),body);var cs=[];for(var k=0;k<5;k++)cs.push(arc(cx+RR(R,-40,40),RR(R,56,100),RR(R,14,24),RR(R,8,14),PI,TAU));clipIn(s,cs,body);
  LY(s,sol,base,1.4,0);clipIn(s,hatch(rain,4.5,72),rain);sol.push(rain);
  var bolt=[[cx+20,gy-20],[cx+12,gy-10],[cx+20,gy-10],[cx+8,gy+2]];s.push(bolt);
  var wh=[];for(var x=4;x<296;x+=RR(R,4,6)){var h=RR(R,10,18);wh.push([x,gy+20],[x+1,gy+20-h],[x+2,gy+20]);}LY(s,sol,[[4,gy+20]].concat(wh).concat([[296,gy+20],[296,196],[4,196]]),0);
  behind(s,[rows(4,296,gy+24,195,RR(R,5,6))],sol.slice(0,-1));
  var fx=RR(R,30,70);var silo=[[fx-6,gy+4],[fx-6,gy-26],[fx+6,gy-26],[fx+6,gy+4]];LY(s,sol,silo,1.4,90);LY(s,sol,arc(fx,gy-26,6,5,PI,TAU),0);var barn=[[fx+8,gy+4],[fx+8,gy-12],[fx+20,gy-20],[fx+32,gy-12],[fx+32,gy+4]];LY(s,sol,barn,0);H(s,barn,2,90);
  gnd(bg,R,gy+4,4,0);behind(s,[[[4,gy],[296,gy]]],sol);behind(s,bg,sol);
  var sk=[],d=1;for(var y=8;y<gy;y+=RR(R,6,7)){if(d>0)sk.push([4,y],[296,y]);else sk.push([296,y],[4,y]);d=-d;}behind(s,[sk],sol);return s;});

S('Doghouse with a sleeping dog',['Nap in the Doorway','Chin on Paws','Guard Duty, Off Duty','Afternoon Snore','His Own Little House'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,166),cx=RR(R,130,160),w=RR(R,44,50),h=RR(R,46,52),f=sgn(R);
  var dx=cx+f*RR(R,0,6),dy=gy-4;
  var head=blob([[dx-14,dy-6],[dx-10,dy-20],[dx+8,dy-22],[dx+20,dy-14],[dx+30,dy-6],[dx+24,dy],[dx-10,dy]],5);
  var ear=blob([[dx-6,dy-18],[dx-16,dy-12],[dx-14,dy+2],[dx-6,dy-6]],4);LY(s,sol,ear,1.3,70);
  s.push(arc(dx+6,dy-14,3.4,1.6,0.2,PI-0.2));LY(s,sol,EP(dx+28,dy-7,2.6,2),0.7,0);
  [[dx+4,dy+2],[dx+20,dy+2]].forEach(function(p){LY(s,sol,EP(p[0]+6,p[1],8,3.2),0,0);});
  LY(s,sol,head,0);var bd=blob([[dx-40,dy],[dx-38,dy-22],[dx-14,dy-26],[dx,dy-16],[dx+4,dy]],4);LY(s,sol,bd,0);s.push(arc(dx-20,dy-4,10,8,PI*1.1,PI*1.7));
  var bowl=[cx-f*RR(R,64,74),gy];LY(s,sol,[[bowl[0]-12,gy-8],[bowl[0]+12,gy-8],[bowl[0]+9,gy],[bowl[0]-9,gy]],1.4,0);LY(s,sol,EP(bowl[0],gy-8,12,2.6),0,0);
  var bone=[cx+f*RR(R,64,78),gy+10];LY(s,sol,[[bone[0]-10,bone[1]-1.5],[bone[0]+10,bone[1]-1.5],[bone[0]+10,bone[1]+1.5],[bone[0]-10,bone[1]+1.5]],0);[-11,11].forEach(function(o){LY(s,sol,EP(bone[0]+o,bone[1]-2,2.6,2.6),0,0);LY(s,sol,EP(bone[0]+o,bone[1]+2,2.6,2.6),0,0);});
  var door=archP(cx,gy,w*0.42,h*0.45);var plate=[[cx-12,gy-h-2],[cx+12,gy-h-2],[cx+12,gy-h-10],[cx-12,gy-h-10]];LY(s,sol,plate,0);s.push(wave(cx-9,cx+9,gy-h-6,1,6,0));
  var inner=door;LY(s,sol,door,0);clipIn(s,hatch(door,2.8,0),door);
  var front=[[cx-w,gy],[cx-w,gy-h],[cx,gy-h-RR(R,34,40)],[cx+w,gy-h],[cx+w,gy]];LY(s,sol,front,0);clipIn(s,planks(cx-w,gy-h,cx+w,gy,RR(R,7,8)),front);
  var roofL=[[cx-w-8,gy-h+4],[cx,gy-h-40],[cx,gy-h-34],[cx-w-2,gy-h+6]];
  var side=[[cx+w,gy],[cx+w,gy-h],[cx+w+30*f,gy-h-14],[cx+w+30*f,gy-12]];if(f<0)side=[[cx-w,gy],[cx-w,gy-h],[cx-w-30,gy-h-14],[cx-w-30,gy-12]];LY(s,sol,side,2,90);
  var rf=f>0?[[cx,gy-h-38],[cx+w+6,gy-h+2],[cx+w+38,gy-h-12],[cx+32,gy-h-52]]:[[cx,gy-h-38],[cx-w-6,gy-h+2],[cx-w-38,gy-h-12],[cx-32,gy-h-52]];LY(s,sol,rf,0);clipIn(s,hatch(rf,2.6,f*-30),rf);
  var chain=[];for(var c=0;c<8;c++)chain.push(EP(cx-f*w+f*(-4-c*5),gy-20+c*2.2,2.4,1.4));
  gnd(bg,R,gy,3.6,0);bg.push(tufts(4,296,gy,6,R));var fence=[];var fy=gy-RR(R,30,36);fence.push([[4,fy],[296,fy]],[[4,fy+14],[296,fy+14]],comb(4,296,gy-2,gy-fy+6,RR(R,12,14)));A(bg,fence);
  fin(s,R,bg,sol,gy-3);return s;});

// ---- batch 24 Daily Super Sketch: Glassblower's studio (type 1: an interior, no sky) ----
MASTER={name:'Glassblower\'s studio',titles:['Glory Hole Glowing','Gather on the Pipe','Hot Shop, Early','Sand Into Glass','Bench, Marver, Fire'],build:function(R){
  var s=[],sol=[],fy=RR(R,160,166),d=sgn(R);
  function X(x){return d>0?x:300-x;}
  function XP(P){return P.map(function(p){return [X(p[0]),p[1]];});}
  // hanging lamp, front-most up high
  var lx=X(RR(R,150,170)),lt=RR(R,46,52);LY(s,sol,[[lx-16,lt+14],[lx-6,lt],[lx+6,lt],[lx+16,lt+14]],1.3,90);LY(s,sol,arc(lx,lt+14,6,4,0,PI).concat([[lx-6,lt+14]]),0);s.push([[lx,lt],[lx,16]]);
  // gaffer's bench: arms, seat, legs; blowpipe with glowing gather resting on the arms
  var bx0=X(150),bx1=X(222),by=fy-RR(R,28,32);
  var gx=X(RR(R,128,136)),gyy=by-10,gr=RR(R,8,9.5);var gather=EP(gx,gyy,gr*1.2,gr);LY(s,sol,gather,0);s.push(spiral(gx,gyy,1,gr*0.75,3,0).map(function(p){return [gx+(p[0]-gx)*1.2,p[1]];}));
  var pipe=[[gx+(d>0?gr:-gr),gyy-1],[X(240),by-14],[X(240),by-11],[gx+(d>0?gr:-gr),gyy+2]];LY(s,sol,pipe,0);
  var block=[X(190),by-4];LY(s,sol,XP([[190-14,by-2],[190-12,by-12],[190+10,by-12],[190+12,by-2]]),1.2,0);
  var arms=[XP([[140,by-6],[236,by-6],[236,by-1],[140,by-1]]),XP([[136,by+6],[240,by+6],[240,by+10],[136,by+10]])];arms.forEach(function(P){LY(s,sol,P,1.2,0);});
  var seat=XP([[166,by+10],[214,by+10],[214,by+16],[166,by+16]]);LY(s,sol,seat,1.4,0);
  [150,170,212,232].forEach(function(x,i){var P=XP([[x-2,by+(i%3?16:10)],[x+2,by+(i%3?16:10)],[x+2+(i<2?-3:3),fy+(i%2?6:0)],[x-2+(i<2?-3:3),fy+(i%2?6:0)]]);LY(s,sol,P,0);});
  // bucket and wooden paddles by the bench
  var bk=X(RR(R,252,262));var bucket=[[bk-14,fy-24],[bk+14,fy-24],[bk+11,fy+2],[bk-11,fy+2]];LY(s,sol,EP(bk,fy-24,14,3.4),0,0);s.push([[bk-14,fy-24]].concat(arc(bk,fy-24,14,12,PI,TAU)).concat([[bk+14,fy-24]]));LY(s,sol,bucket,0);s.push([[bk-12,fy-14],[bk+12,fy-14]],[[bk-11,fy-4],[bk+11,fy-4]]);
  LY(s,sol,[[bk+4,fy-22],[bk+12,fy-56],[bk+15,fy-55],[bk+7,fy-22]],0);
  // marver: steel table
  var mx=X(RR(R,96,104)),mt=fy-RR(R,38,42);var top=[[mx-24,mt],[mx+24,mt],[mx+28,mt+6],[mx-20,mt+6]];LY(s,sol,top,0);clipIn(s,hatch(top,1.4,0),top);
  [[-18,0],[22,0]].forEach(function(o){LY(s,sol,RP(mx+o[0]-2,mt+6,mx+o[0]+2,fy),0,0);});s.push([[mx-16,fy-10],[mx+20,fy-10]]);
  // furnace: brick box with domed top, glowing glory hole, flue to the ceiling
  var fx=X(RR(R,52,60)),fw=RR(R,40,44),ft=fy-RR(R,84,92);
  var hole=EP(fx,ft+38,14,14);LY(s,sol,hole,0);s.push(spiral(fx,ft+38,1.4,12,4,R()*6));s.push(circle(fx,ft+38,18));
  var door=RP(fx-18,fy-30,fx+18,fy-8);LY(s,sol,door,0);clipIn(s,[zz(fx-18,fx+18,fy-30,fy-8,3)],door);LY(s,sol,RP(fx-22,fy-34,fx+22,fy-30),1,0);
  var furn=[[fx-fw,fy],[fx-fw,ft+20]].concat(arc(fx,ft+20,fw,26,PI,TAU).slice(1)).concat([[fx+fw,ft+20],[fx+fw,fy]]);LY(s,sol,furn,0);clipIn(s,[brickS(fx-fw,ft-8,fx+fw,fy,16,8)],furn,[EP(fx,ft+38,19,19)]);
  var flue=RP(fx-8,10,fx+8,ft-4);LY(s,sol,flue,0);clipIn(s,[[[fx-8,30],[fx+8,30]],[[fx+8,60],[fx-8,60]]],flue);LY(s,sol,RP(fx-11,ft-8,fx+11,ft-4),1,0);
  // annealer: box oven with a door, gauge, and a shelf of finished pieces above
  var ax=X(RR(R,262,270)),aw=26,at=fy-RR(R,60,66);
  var gauge=[ax-(d>0?14:-14),at+10];LY(s,sol,EP(gauge[0],gauge[1],5,5),0,0);s.push([[gauge[0],gauge[1]],[gauge[0]+3,gauge[1]-3]]);
  var adoor=[[ax-aw+6,at+20],[ax+aw-6,at+20],[ax+aw-6,fy-6],[ax-aw+6,fy-6]];LY(s,sol,adoor,0);LY(s,sol,RP(ax+aw-14,at+30,ax+aw-10,at+44),0.8,0);
  var ann=RP(ax-aw,at,ax+aw,fy);LY(s,sol,ann,0);clipIn(s,hatch(ann,1.6,90),ann);
  var sy=at-RR(R,40,46),shelf=RP(X(214),sy,X(292),sy+4);if(d<0)shelf=RP(X(292),sy,X(214),sy+4);
  var vx0=Math.min(shelf[0][0],shelf[1][0]),vx1=Math.max(shelf[0][0],shelf[1][0]),nv=RI(R,4,5);
  for(var v=0;v<nv;v++){var cxv=vx0+8+(v+0.5)*(vx1-vx0-16)/nv,k=RI(R,0,2),hh=RR(R,16,26),ww=RR(R,6,9),P;
    if(k===0)P=[[cxv-ww*0.6,sy]].concat(cubic([cxv-ww*0.6,sy],[cxv-ww*1.6,sy-hh*0.5],[cxv-ww*0.3,sy-hh*0.8],[cxv-ww*0.35,sy-hh],8).slice(1)).concat([[cxv+ww*0.35,sy-hh]]).concat(cubic([cxv+ww*0.35,sy-hh],[cxv+ww*0.3,sy-hh*0.8],[cxv+ww*1.6,sy-hh*0.5],[cxv+ww*0.6,sy],8).slice(1));
    else if(k===1)P=[[cxv-ww,sy]].concat(arc(cxv,sy-hh*0.4,ww,hh*0.4,PI*0.5,PI*1.5).slice(0).reverse().reverse()).concat([[cxv-ww*0.25,sy-hh*0.8],[cxv-ww*0.25,sy-hh],[cxv+ww*0.25,sy-hh],[cxv+ww*0.25,sy-hh*0.8]]).concat(arc(cxv,sy-hh*0.4,ww,hh*0.4,-PI*0.5,PI*0.5)).concat([[cxv+ww,sy]]);
    else P=[[cxv-ww,sy],[cxv-ww*1.2,sy-hh*0.7],[cxv-ww*1.5,sy-hh],[cxv+ww*1.5,sy-hh],[cxv+ww*1.2,sy-hh*0.7],[cxv+ww,sy]];
    P=P.map(function(p){return [p[0],Math.max(8,p[1])];});LY(s,sol,P,0);s.push(arc(cxv-ww*0.3,sy-hh*0.45,ww*0.3,hh*0.2,PI*0.8,PI*1.3));}
  LY(s,sol,shelf,1,0);[vx0+8,vx1-8].forEach(function(x){s.push([[x,sy+4],[x,sy+10],[x+(x<150?6:-6),sy+4]]);});
  // pipe rack with blowpipes and punties leaning on the wall
  var rx=X(RR(R,112,120)),rt=RR(R,40,46),np=RI(R,5,7),rk=RP(rx-22,rt,rx+22,rt+5);LY(s,sol,rk,1,0);
  for(var p=0;p<np;p++){var px=rx-18+p*36/(np-1),lean=RR(R,-4,4);LY(s,sol,[[px-1,rt-6],[px+1,rt-6],[px+1+lean,fy-46],[px-1+lean,fy-46]],0);LY(s,sol,EP(px,rt-7,2,1.6),0,0);}
  var tr=RP(rx-24,fy-48,rx+24,fy-44);LY(s,sol,tr,1,0);
  // hooks with jacks and shears
  var hx=X(RR(R,190,200)),ht=RR(R,36,42);s.push([[hx-22,ht],[hx+22,ht]]);
  [[-14,0],[0,1],[14,0]].forEach(function(o){var x=hx+o[0];if(o[1]){s.push([[x,ht],[x-4,ht+30],[x,ht+6],[x+4,ht+30],[x,ht]]);LY(s,sol,EP(x,ht+4,3,3),0,0);}else{s.push([[x,ht],[x-5,ht+10],[x-1,ht+34]]);s.push([[x,ht],[x+5,ht+10],[x+1,ht+34]]);LY(s,sol,EP(x-4,ht+12,3,4),0,0);LY(s,sol,EP(x+4,ht+12,3,4),0,0);}});
  // ceiling beam and rafters, back wall of brick, floor boards
  var bm=RP(4,8,296,16);LY(s,sol,bm,1.6,0);var rf=[];for(var x=20;x<296;x+=RR(R,46,56))rf.push([[x,16],[x+(x<150?-14:14),28]]);behind(s,rf,sol);
  behind(s,[brickS(4,16,296,fy-2,RR(R,30,34),RR(R,13,15))],sol);
  var fl=[];floorS(fl,R,fy,RI(R,14,18));behind(s,fl,sol);behind(s,[[[4,fy-2],[296,fy-2]]],sol);
  return s;}};

var NOTES24="Batch 24 (Dec 4). Review of Dec 2-3 plays: strongest were weathervane barn, stepwell, arcade cabinet, wishing well, armillary sphere, galleon, mirror ball, ice cream van, go board, dry dock; the geode Super Sketch held 20 minutes with rings building outward, but its dark centre became a solid scribble. Weak: sea slug, tuatara, frilled lizard muddled; trilobite and romanesco lost in wave rows and odd leaves; house martins and coyote cluttered; macaw leaves floated. Too sparse: mahjong tiles, stereoscope, apple peeler, magic lantern. Lessons kept: one line, extras touching; behind()/clipIn(); LY front to back, and LY clips against solids already drawn, so details inside an earlier shape vanish (push them directly); clipIn takes a list of strokes; attach leaf sprays to branches, never free leaves; small objects need size and a setting; long slanted hatch, not many short strokes; dozens of tiny closed ellipses slow the planner. Daily Super Sketch: Glassblower's studio, an interior with no sky (type 1); previous two were Cypress swamp at dawn (type 4) and Geode split open (type 2).";

return {number:24,startedOn:"2026-12-04",notes:NOTES24,master:MASTER||undefined,subjects:SUBJ};
})();
