// Endless Etch — batch 32. 48 subjects for 2026-12-12 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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


var NOTES32="Batch 32 (Dec 12). Review of Dec 10-11 plays: strongest were the Ship's galley Super Sketch (a full room that read clearly all 20 minutes), underground cistern, noria, windcatcher towers, trimaran, mantel clock, snow chains, smokehouse, maple sugar shack, root cellar. Weak: Printer's type case Super Sketch (a grid of boxes that never resolved), dingo and caracal (stiff cut-out bodies on stick legs), kohlrabi (read as spoons), grass snake, pine marten, millipede, latkes, horse-drawn sleigh (tiny horse under a huge sky), mistletoe (tangle). Sparse: grass snake, amaryllis, apple crumble. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); scale small creatures up and fill the frame; prefer sitting, swimming or clinging animals over side-on Q4 walkers; join many small marks into one stroke (wallpaper motifs, drawer labels, key rows) or the planner stalls; no hatch inside small holed regions; spirals not hatched rings; never hatch with gap 0. Daily Super Sketch: Fallen beech over a brook, a natural scene with no buildings and no sky (type 4); previous two were Ship's galley (type 1) and Printer's type case (type 2).";

// ---- batch 32 helpers ----
// holly sprig: two spiky leaves and a berry cluster at p, angle a
function hollyS(s,sol,R,p,a,sz){for(var k=-1;k<=1;k+=2){var an=a+k*0.55,tip=[p[0]+Math.cos(an)*sz,p[1]+Math.sin(an)*sz],L=lens(p,tip,sz*0.28),sp=[];for(var i=0;i<L.length;i+=3){var q=L[i],c=lerp(p,tip,0.5);sp.push([q[0]+(q[0]-c[0])*0.12,q[1]+(q[1]-c[1])*0.12],L[Math.min(L.length-1,i+1)],L[Math.min(L.length-1,i+2)]);}
  LY(s,sol,sp,0);s.push([p,tip]);}for(var b=0;b<3;b++){var bx=p[0]+(b-1)*sz*0.16,by=p[1]-sz*0.08+(b%2)*sz*0.1;LY(s,sol,EP(bx,by,sz*0.1,sz*0.1),sz*0.05,0);}return s;}
// a lump pile (coal, nuts, potatoes): n rounded lumps on base y between x0 and x1
function lumps(s,sol,R,x0,x1,y,n,r,g){for(var i=0;i<n;i++){var t=(i+0.5)/n,x=x0+(x1-x0)*t+RR(R,-2,2),h=Math.sin(t*PI),cy=y-r*0.8-h*r*RR(R,0.6,1.4);var P=blob([[x-r,cy],[x-r*0.3,cy-r*0.8],[x+r*0.6,cy-r*0.7],[x+r,cy+r*0.1],[x+r*0.2,cy+r*0.8],[x-r*0.7,cy+r*0.6]],3);LY(s,sol,P,g||0,RR(R,20,70));}return s;}
// husk-wrapped tamale standing: bottom b, centre x, width w, height h
function tamale(s,sol,x,b,w,h,lean){var P=[[x-w,b],[x-w*0.9,b-h*0.7],[x-w*0.3,b-h],[x+w*0.3,b-h],[x+w*0.9,b-h*0.7],[x+w,b]];P=rot(P,x,b,lean||0);LY(s,sol,P,0);
  var v=rot([[x-w*0.5,b],[x-w*0.3,b-h*0.85],[x,b-h*0.95],[x+w*0.4,b-h*0.8],[x+w*0.55,b]],x,b,lean||0);s.push(v);return P;}

S('Coal scuttle by the hearth',['Banked for the Night','Shovel Left In','Black Diamonds','Fireside, Late','One More Scoop'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,174,180);
  // scuttle: a helmet bucket tipped toward us, lip in front, coal heaped inside, a short shovel
  var cx=f>0?RR(R,70,88):RR(R,212,230),b=fy-2,w=RR(R,34,40),h=RR(R,46,52);
  var sh=[[cx+f*8,b-h-6],[cx+f*30,b-h-34]];limb(s,sol,[sh[0],lerp(sh[0],sh[1],0.5),sh[1]],2.2,2,0,0);LY(s,sol,RP(cx+f*30-5,b-h-44,cx+f*30+5,b-h-30).map(function(p){return p;}),0);
  lumps(s,sol,R,cx-w*0.8,cx+w*0.8,b-h+4,RI(R,6,8),6,1.1);
  var lip=[[cx-w*0.95,b-h+6],[cx-w*1.15,b-h-6],[cx+w*1.15,b-h-6],[cx+w*0.95,b-h+6]];LY(s,sol,lip,1.4,0);
  var body=[[cx-w*0.95,b-h+6]].concat(curve([[cx-w,b-h*0.5],[cx-w*0.8,b-6]],4)).concat([[cx+w*0.8,b-6]]).concat(curve([[cx+w,b-h*0.5],[cx+w*0.95,b-h+6]],4));
  LY(s,sol,body,0);clipIn(s,[zz(cx+f*w*0.3,cx+f*w*1.1,b-h,b,2)],body,[]);[b-h*0.55,b-h*0.25].forEach(function(y){s.push([[cx-w*0.98,y],[cx+w*0.98,y]]);});
  LY(s,sol,RP(cx-w*0.7,b-6,cx+w*0.7,b),1.2,0);var hd=arc(cx-f*w*1.05,b-h*0.5,8,12,f>0?PI*0.5:-PI*0.5,f>0?PI*1.5:PI*0.5);s.push(hd);
  // fender rail and fire irons stand
  var fx=f>0?RR(R,236,256):RR(R,44,64);LY(s,sol,RP(fx-3,fy-70,fx+3,fy),0);[[-1,-14],[0,-10],[1,-16]].forEach(function(q){s.push([[fx,fy-70],[fx+q[0]*8,fy-66+q[1]],[fx+q[0]*8,fy-8]]);});LY(s,sol,EP(fx,fy-74,4,4),0);
  // fireplace: mantel shelf, brick surround, arched firebox with flames and grate
  var mx0=RR(R,58,70),mx1=300-mx0,my=RR(R,52,58),ax=150,aw=RR(R,40,46),at=RR(R,96,104);
  var fl=[];for(var i=0;i<RI(R,4,6);i++){var x=ax-aw*0.6+i*aw*0.3,hh=RR(R,18,30);fl.push([x-6,fy-22],[x,fy-22-hh],[x+3,fy-28],[x+6,fy-22]);}s.push(fl);
  var grate=RP(ax-aw*0.75,fy-22,ax+aw*0.75,fy-12);LY(s,sol,grate,0);s.push(comb(ax-aw*0.75,ax+aw*0.75,fy-12,10,8));lumps(s,sol,R,ax-aw*0.6,ax+aw*0.6,fy-22,5,5,0);
  var box=archP(ax,fy-8,aw,at-(my+20));var bg=[];bg.push(box);A(bg,hatch(RP(ax-aw,my+20,ax+aw,fy-8),RR(R,2,2.4),f*60));
  var shelf=RP(mx0-8,my,mx1+8,my+7);bg.push(poly(shelf));A(bg,hatch(shelf,1.4,0));bg.push(rect(mx0,my+7,mx1,fy-8));
  bg.push(brickS(mx0,my+7,mx1,fy-8,RR(R,13,16),RR(R,6,7)));bg.push(rect(4,fy-8,296,fy-3));
  var clock=[mx0+20,my];bg.push(arc(clock[0]+12,my,12,14,PI,TAU));bg.push(circle(clock[0]+12,my-8,4));bg.push(RP(mx1-34,my-26,mx1-12,my).concat([[mx1-34,my-26]]));
  var hol=[box];behind(s,bg,sol);
  var fl2=[];floorS(fl2,R,fy,RI(R,14,18));behind(s,fl2,sol.concat([RP(mx0,my,mx1,fy-8)]));
  behind(s,[serp([[ [4,8],[mx0-10,8] ]]),rows(4,mx0-10,8,fy-10,RR(R,6,7)),rows(mx1+10,296,8,fy-10,RR(R,6,7))],sol);return s;});

S('Chamberstick and snuffer',['Up the Stairs to Bed','Pinch the Wick','Last Light on the Landing','Brass Ring Handle','Wax on the Saucer'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,148,154),cx=RR(R,130,170);
  // snuffer cone on its long handle, lying across the front
  var sx=cx+f*RR(R,40,60);var cone=[[sx-f*6,ty+2],[sx+f*16,ty-4],[sx+f*16,ty+8]];limb(s,sol,[[sx-f*6,ty+2],[sx-f*40,ty+12],[sx-f*80,ty+18]],1.8,1.6,0,0);LY(s,sol,cone,1,f*80);
  // saucer with drips, short socket, candle, flame and halo, ring handle
  var sw=RR(R,60,70),sy=ty-6,ch=RR(R,52,62),cr=RR(R,9,11),tp=sy-28-ch;
  var fl=[[cx,tp-26]].concat(curve([[cx+6,tp-12],[cx+5,tp-4],[cx,tp-2],[cx-5,tp-4],[cx-6,tp-12]],4)).concat([[cx,tp-26]]);LY(s,sol,fl,0);s.push(EP(cx,tp-10,2,5));s.push([[cx,tp-2],[cx,tp+3]]);
  for(var k=0;k<3;k++)s.push(arc(cx,tp-12,16+k*7,20+k*7,PI*1.15,PI*1.85));
  var drip=[[cx-cr,tp+3]];for(var x=-cr;x<=cr;x+=3.5)drip.push([cx+x,tp+3+(Math.abs(x)<cr-1&&R()<0.4?RR(R,6,14):1)],[cx+x+1.7,tp+3]);
  var cand=[[cx-cr,tp+3],[cx-cr,sy-28],[cx+cr,sy-28],[cx+cr,tp+3]];s.push(drip);LY(s,sol,cand,0);LY(s,sol,EP(cx,tp+3,cr,2.5),0);H(s,RP(cx+cr*0.3,tp+8,cx+cr,sy-30),1.4,90);
  var soc=[[cx-cr-3,sy-28],[cx-cr-6,sy-6],[cx+cr+6,sy-6],[cx+cr+3,sy-28]];LY(s,sol,EP(cx,sy-28,cr+4,3),0);LY(s,sol,soc,1.6,f*70);
  var ring=[cx-f*(sw+10),sy-4];LY(s,sol,EP(ring[0],ring[1],10,8),0);s.push(EP(ring[0],ring[1],5,4));
  var sau=EP(cx,sy,sw,10);LY(s,sol,sau,0);s.push(EP(cx,sy-1,sw*0.8,7));var rim=[[cx-sw,sy]].concat(arc(cx,sy,sw,12,PI,0).reverse().reverse()).concat([[cx+sw,sy]]);
  var under=[[cx-sw,sy],[cx-sw*0.8,sy+6],[cx+sw*0.8,sy+6],[cx+sw,sy]];LY(s,sol,under,1.2,0);
  // a matchbox and a spent match, then a stair-landing wall with a banister
  var mb=RP(cx-f*sw-f*30-14,ty-8,cx-f*sw-f*30+14,ty);LY(s,sol,mb,0);s.push(rows(cx-f*sw-f*30-12,cx-f*sw-f*30+12,ty-6,ty-2,2));
  var bg=[];var bx=f>0?RR(R,14,30):RR(R,270,286);for(var i=0;i<5;i++){var x=bx+f*i*14;if(x>8&&x<292)bg.push(turned(x,ty-110+i*8,ty,3));}bg.push([[bx-f*6,ty-114],[bx+f*72,ty-82]]);
  behind(s,bg,sol);wallT(s,R,ty,sol);return s;});

S('Boot jack and riding boots',['Pulled Off at the Door','Mud from the Bridle Path','Heel in the Notch','Tall Leather, Tired','After the Ride'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,182);
  // boot jack on the floor in front: a board with a V notch, raised on a block
  var jx=150+f*RR(R,-20,10),jy=fy-4;var J=[[jx-46,jy],[jx+14,jy-14],[jx+30,jy-16],[jx+40,jy-24],[jx+36,jy-6],[jx+46,jy-8],[jx+40,jy+4],[jx-44,jy+6]];J=J.map(function(p){return [jx+(p[0]-jx)*f,p[1]];});
  LY(s,sol,J,1.4,f*15);LY(s,sol,RP(jx+f*4-6,jy-6,jx+f*4+6,jy+6),0);
  // standing boot (tall, side view) and slumped boot
  function boot(x,b,h,fx,slump){var t=h*0.62,P=[[x-fx*10,b],[x+fx*28,b],[x+fx*30,b-6],[x+fx*22,b-12],[x+fx*10,b-16],[x+fx*9,b-h*0.5],[x+fx*(11+slump),b-h],[x-fx*(13-slump),b-h],[x-fx*12,b-h*0.5],[x-fx*13,b-6]];
    LY(s,sol,RP(x-fx*13,b-8,x-fx*4,b).map(function(p){return p;}),0);LY(s,sol,P,0);s.push([[x+fx*(11+slump),b-h+8],[x-fx*(13-slump),b-h+8]]);
    clipIn(s,[zz(x-fx*16,x+fx*0,b-h,b,2.2)],P,[]);s.push([[x+fx*9,b-h*0.5],[x-fx*12,b-h*0.5]]);
    LY(s,sol,RP(x-fx*2,b-h-8,x+fx*4,b-h+4),0);return P;}
  boot(150-f*RR(R,50,64),fy-6,RR(R,92,100),f,0);
  var sl=boot(150+f*RR(R,40,52),fy-6,RR(R,80,88),f,0);LY(s,sol,RP(150+f*RR(R,40,52)-14,fy-96,150+f*RR(R,40,52)+12,fy-88),1.2,0);
  // spur on the standing boot
  var spx=150-f*RR(R,50,64)-f*12;s.push([[spx,fy-16],[spx-f*12,fy-18]]);s.push(spiral(spx-f*15,fy-18,1,4,1.5,0));
  // back door with glass panes, coat hooks, doormat
  var mat=RP(40,fy-2,260,fy+8);var bg=[];bg.push(poly(mat));bg.push(rows(44,256,fy,fy+6,2));
  var dx=f>0?RR(R,170,196):RR(R,64,90),dw=RR(R,62,70);var D=RP(dx,24,dx+dw,fy-8);bg.push(poly(D));bg.push(rect(dx+6,30,dx+dw-6,90));bg.push([[dx+dw/2,30],[dx+dw/2,90]]);bg.push([[dx+6,60],[dx+dw-6,60]]);
  bg.push(rect(dx+8,100,dx+dw-8,fy-16));bg.push(circle(dx+(f>0?6:dw-6),110,2.5));A(bg,hatch(RP(dx+8,100,dx+dw-8,fy-16),3,45));
  var hk=f>0?RR(R,22,40):RR(R,250,270);bg.push([[hk-14,60],[hk+30,60]]);[hk-6,hk+10,hk+24].forEach(function(x){bg.push([[x,60],[x,68],[x+4,70]]);});
  behind(s,bg,sol);room(s,R,fy,sol.concat([D,mat]),'stripes');return s;});

S('Card catalogue drawers',['Find It Under F','Dewey and Brass','Typed on Cards','Sixty Drawers of Shelf Marks','Reading Room Index'],function(R){
  var s=[],sol=[],fy=RR(R,178,184),nc=RI(R,5,6),nr=RI(R,6,7),x0=RR(R,62,74),x1=300-x0,y0=RR(R,22,30),y1=y0+nr*RR(R,15,17),dw=(x1-x0)/nc,dh=(y1-y0)/nr;
  var oc=RI(R,1,nc-2),orr=RI(R,2,nr-2),ox=x0+oc*dw,oy=y0+orr*dh,pl=RR(R,26,34);
  // pulled-out drawer full of tabbed cards, in perspective toward us
  var front=RP(ox-4,oy+pl*0.5,ox+dw+4,oy+dh+pl*0.5+4);LY(s,sol,front,0);s.push(rect(ox+dw/2-7,oy+pl*0.5+4,ox+dw/2+7,oy+pl*0.5+10));s.push(arc(ox+dw/2,oy+dh*0.7+pl*0.5,4,3,0,PI));
  var cards=[];for(var i=0;i<6;i++){var y=oy+pl*0.5-2-i*4,x=ox-2+i*0.8;var tab=(i%3)*8;cards.push([[x,y],[x+4+tab,y],[x+5+tab,y-3],[x+11+tab,y-3],[x+12+tab,y],[ox+dw+2-i*0.8,y]]);}A(s,cards);
  var side=[[ox+dw+4,oy+pl*0.5],[ox+dw,oy],[ox+dw,oy+dh],[ox+dw+4,oy+dh+pl*0.5+4]];LY(s,sol,side,1.2,90);
  var hole=RP(ox,oy,ox+dw,oy+dh);LY(s,sol,hole,1.6,0);
  // the cabinet: grid of drawers with label holders and pulls, plinth and turned legs
  var gr=[];for(var r=1;r<nr;r++)gr.push([[x0,y0+r*dh],[x1,y0+r*dh]]);for(var c=1;c<nc;c++)gr.push([[x0+c*dw,y0],[x0+c*dw,y1]]);for(var r2=0;r2<nr;r2++)for(var c2=0;c2<nc;c2++){if(r2===orr&&c2===oc)continue;var x=x0+c2*dw,y=y0+r2*dh;gr.push([[x+dw/2,y],[x+dw/2,y+4],[x+dw/2-6,y+4],[x+dw/2-6,y+8],[x+dw/2,y+8],[x+dw/2,y+dh*0.68+2.5],[x+dw/2-3.5,y+dh*0.68],[x+dw/2+3.5,y+dh*0.68],[x+dw/2,y+dh*0.68+2.5],[x+dw/2,y+8],[x+dw/2+6,y+8],[x+dw/2+6,y+4],[x+dw/2,y+4]]);}behind(s,gr,sol);
  var cab=RP(x0-4,y0-4,x1+4,y1+4);LY(s,sol,cab,0);var top=RP(x0-10,y0-12,x1+10,y0-4);LY(s,sol,top,1.4,0);
  var pl2=RP(x0-6,y1+4,x1+6,y1+16);LY(s,sol,pl2,2,30);[x0,x1].forEach(function(x){LY(s,sol,turned(x,y1+16,fy,4),0);});
  // a reading lamp and a stack of books on top
  var lx=x0+RR(R,10,30);LY(s,sol,[[lx-16,y0-30],[lx+16,y0-30],[lx+10,y0-40],[lx-10,y0-40]],1.2,0);s.push([[lx,y0-30],[lx,y0-12]]);
  var bx=x1-RR(R,40,60);for(var b=0;b<3;b++){LY(s,sol,RP(bx-b*2,y0-12-(b+1)*6,bx+30-b*3,y0-12-b*6),0);}
  room(s,R,fy,sol,pick(R,['tiles','diag']));return s;});

S('Adding machine with paper tape',['Total on the Ribbon','Pull the Handle','Month-End Columns','Ledger Clerk, 1950','Cha-Chunk'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),cx=RR(R,140,160),w=RR(R,62,70),bh=RR(R,52,58),d=RR(R,28,34);
  // paper tape curling down off the roll, over the front edge and onto the desk
  var rx=cx+f*8,ry=ty-bh-d-14;var tp=tube(curve([[rx,ry],[rx,ry-18],[rx-f*20,ry-30],[rx-f*50,ry-20],[cx-f*(w+18),ty-bh*0.5],[cx-f*(w+26),ty-4],[cx-f*(w+60),ty-2]],6),function(){return 5;}).P;LY(s,sol,tp,0);
  var roll=EP(rx,ry,14,8);LY(s,sol,roll,0);s.push(EP(rx,ry,4,2.5));LY(s,sol,RP(rx-18,ry,rx+18,ry+8),1,90);
  // crank handle on the side
  var hx=cx+f*(w+6),hy=ty-bh*0.6;limb(s,sol,[[hx,hy],[hx+f*16,hy-20],[hx+f*28,hy-40]],2,2,0,0);LY(s,sol,EP(hx+f*28,hy-44,5,7),0);LY(s,sol,EP(hx,hy,7,7),1,0);
  // keyboard: columns of round keys on a sloping deck
  var kx0=cx-w+10,kx1=cx+w-24,ky0=ty-bh+4,ky1=ty-10,nc=RI(R,7,8),nk=5;for(var c=0;c<nc;c++){var col=[];for(var k=0;k<nk;k++){var x=kx0+(kx1-kx0)*(c+0.5)/nc,y=ky0+(ky1-ky0)*(k+0.5)/nk;A(col,circle(x,y,3.2));}s.push(col);}
  LY(s,sol,RP(kx1+4,ky0,kx1+18,ky1),0);s.push(rows(kx1+6,kx1+16,ky0+3,ky1-3,4));
  var deck=[[cx-w,ty],[cx-w+8,ty-bh],[cx+w-8,ty-bh],[cx+w,ty]];LY(s,sol,deck,0);
  var top=[[cx-w+8,ty-bh],[cx-w+14,ty-bh-d],[cx+w-14,ty-bh-d],[cx+w-8,ty-bh]];LY(s,sol,top,0);H(s,top,2,0);
  var base=RP(cx-w-4,ty,cx+w+4,ty+6);LY(s,sol,base,1.4,0);var sideP=[[cx+f*w,ty],[cx+f*(w+10),ty-8],[cx+f*(w+2),ty-bh-d+4],[cx+f*(w-8),ty-bh]];LY(s,sol,sideP,1.6,f*80);
  // ledger open beside it, pencil
  var lx=cx-f*(w+48);var Lg=[[lx-36,ty],[lx-30,ty-8],[lx,ty-6],[lx+30,ty-8],[lx+36,ty]];LY(s,sol,Lg,0);s.push([[lx,ty-6],[lx,ty]]);s.push(rows(lx-28,lx-4,ty-5,ty-1,2));
  onT(s,R,ty+6,sol);return s;});

S('Christmas pudding with holly',['Brandy Lit, Lights Down','Stirred Up in November','Sixpence Somewhere Inside','Custard on the Side','Dome of Fruit'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,158,164),cx=RR(R,140,160),rw=RR(R,68,74),rh=RR(R,64,70),py=ty-6;
  hollyS(s,sol,R,[cx+f*4,py-rh-2],-PI/2+f*0.2,RR(R,34,38));
  // white sauce poured over the top, dripping down the sides
  var sc=[[cx-rw*0.75,py-rh*0.55]];for(var i=1;i<=10;i++){var x=cx-rw*0.75+i*rw*0.15,dy=i%2?RR(R,6,18):RR(R,0,4);sc.push([x-rw*0.07,py-rh*0.55+dy],[x,py-rh*0.55]);}
  var top=[[cx-rw*0.75,py-rh*0.55]].concat(arc(cx,py-rh*0.55,rw*0.75,rh*0.45,PI,TAU).slice(1));var sauce=top.concat(sc.slice(1).reverse());LY(s,sol,sauce,0);
  // the dome, packed with fruit specks, shaded on one side
  var dome=[[cx-rw,py]].concat(arc(cx,py,rw,rh,PI,TAU).slice(1));LY(s,sol,dome,0);
  var sp=[];for(var k=0;k<RI(R,22,28);k++){var a=RR(R,PI*1.05,PI*1.95),rr=RR(R,0.25,0.9);var x=cx+Math.cos(a)*rw*rr,y=py+Math.sin(a)*rh*rr;if(y<py-rh*0.5)continue;sp.push(EP(x,y,RR(R,1.4,2.6),RR(R,1,1.8)).concat([[x+1.5,y]]));}behind(s,sp,sol.slice(0,-1));
  clipIn(s,[zz(cx+f*rw*0.35,cx+f*rw*1.05,py-rh,py,2)],dome,[sauce]);
  plateS(s,sol,cx,py+2,rw+22);
  // custard jug and a sprig of extra holly on the cloth
  var jx=cx-f*(rw+48);var jug=[[jx-14,ty],[jx-16,ty-24],[jx-12,ty-30],[jx+12,ty-30],[jx+16,ty-24],[jx+14,ty]];LY(s,sol,[[jx-12,ty-30],[jx-22,ty-34],[jx-14,ty-26]].map(function(p){return [jx+(p[0]-jx)*-f,p[1]];}),0);LY(s,sol,jug,1.6,f*60);
  s.push(arc(jx+f*16,ty-16,7,8,f>0?-PI/2:PI/2,f>0?PI/2:PI*1.5));
  var bg=[];bg.push(flagLine([4,RR(R,14,20)],[296,RR(R,14,20)],RR(R,16,24),14,8));bg.push(flagLine([4,RR(R,40,46)],[150,RR(R,30,36)],10,6,7));behind(s,bg,sol);onT(s,R,ty+4,sol);return s;});

S('Lebkuchen hearts on ribbons',['Sweet Words in Icing','Market Stall, Nuremberg Road','Hung on Red Ribbon','Spiced and Glazed','For Someone at the Fair'],function(R){
  var s=[],sol=[],n=RI(R,3,4),ry=RR(R,30,36);
  // three or four big iced gingerbread hearts hanging from a stall beam
  var xs=[];for(var i=0;i<n;i++)xs.push(40+(220)*(i+0.5)/n+RR(R,-6,6));
  xs.forEach(function(x,i){var r=(i%2?RR(R,30,34):RR(R,36,42))*(n===4?0.85:1),cy=ry+RR(R,30,52)+r;
    var H0=heartP(x,cy,r);var In=heartP(x,cy+1,r*0.8);var sc=[];for(var k=0;k<In.length;k+=2){var p=In[k],q=In[Math.min(In.length-1,k+1)];sc.push(p,[(p[0]+q[0])/2+(p[0]-x)*0.05,(p[1]+q[1])/2+(p[1]-cy)*0.05],q);}
    var lines=[];for(var l=0;l<2;l++){var y=cy-r*0.25+l*r*0.35,ww=r*(0.55-l*0.15);lines.push(wave(x-ww,x+ww,y,1.6,8,l));}A(s,lines);
    s.push(EP(x-r*0.4,cy-r*0.55,3,3));s.push(EP(x+r*0.4,cy-r*0.55,3,3));s.push(sc);LY(s,sol,H0,0);[0.95,0.9,0.85].forEach(function(k){s.push(heartP(x,cy+0.3,r*k));});
    // ribbon from the beam to two holes
    var top=[x,ry+4];s.push([[x-r*0.35,cy-r*0.62],top,[x+r*0.35,cy-r*0.62]]);s.push([[x-r*0.33,cy-r*0.62],[x-2,ry+5]]);});
  var beam=RP(4,ry-4,296,ry+4);LY(s,sol,beam,1.6,0);
  // stall: scalloped awning above, counter with more biscuits below, striped back cloth
  var aw=[];aw.push([[4,ry-4],[4,8],[296,8],[296,ry-4]]);aw.push(scallopRows(4,296,ry-4,ry-4,20,7));aw.push(hatch(RP(4,8,296,ry-4),3,90)[0]||[]);
  var cy2=RR(R,160,168);var ct=RP(4,cy2,296,196);var bg=[poly(ct)];bg.push(rows(4,296,cy2+6,194,RR(R,6,8)));
  for(var j=0;j<6;j++){var bx=24+j*48;bg.push(circle(bx,cy2-6,6));bg.push(circle(bx+16,cy2-6,6));}
  bg.push(zz(4,296,ry+6,cy2-14,RR(R,9,12)));A(bg,aw);behind(s,bg,sol);return s;});

S('Kringle on a board',['Pretzel of Butter','Almonds and Icing','Sunday Coffee Table','Forty Layers','Baker\'s Knot'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,158,164),cx=RR(R,142,158),cy=ty-RR(R,46,50),sc=RR(R,1.0,1.08);
  // big pretzel-shaped pastry: a looped tube with icing drizzle and flaked almonds
  var K=[[-58,30],[-66,0],[-52,-34],[-20,-44],[0,-24],[14,6],[30,30],[52,30],[64,4],[56,-30],[24,-44],[0,-24],[-14,6],[-30,30],[-58,30]].map(function(p){return [cx+p[0]*sc*1.25,cy+p[1]*sc];});
  var sp=curve(K,7),T=tube(sp,function(){return 11;}).P;
  var dr=[];for(var i=4;i<sp.length-4;i+=3){var p=sp[i],q=sp[i+1],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*8,ny=dx/l*8,k=(i%2?1:-1);dr.push([p[0]+nx*k,p[1]+ny*k]);}
  var al=[];for(var j=0;j<RI(R,12,16);j++){var q2=sp[RI(R,3,sp.length-4)],ax=q2[0]+RR(R,-6,6),ay=q2[1]+RR(R,-5,5);al.push(rot(EP(ax,ay,3.4,1.5),ax,ay,RR(R,0,PI)).concat([[ax+3.4,ay]]));}
  A(s,al);s.push(dr);LY(s,sol,T,0);var bot=sp.filter(function(p){return p[1]>cy+18;});if(bot.length>3)A(s,[]);
  
  // round wooden board, knife, coffee
  var bw=RR(R,108,116),by=ty-10;var bd=EP(cx,by,bw,22);LY(s,sol,bd,0);s.push(EP(cx,by,bw-8,18));LY(s,sol,[[cx-bw,by],[cx-bw,by+6]].concat(arc(cx,by+6,bw,22,PI,0).reverse()).concat([[cx+bw,by+6],[cx+bw,by]]),1.4,0);
  var kx=cx+f*(bw+8);LY(s,sol,[[kx,ty+4],[kx+f*30,ty-2],[kx+f*32,ty+2],[kx+f*4,ty+8]],0);
  var cup=cx-f*(bw+16);mug(s,sol,cup,ty+2,11,20,1.3,-f);s.push(steam(cup,ty-22,16,0));
  onT(s,R,ty+6,sol);return s;});

S('Tamales in a steamer pot',['Husks Up, Lid On','Christmas Eve Batch','Masa and Red Chile','Steam in the Kitchen','Two Dozen, Standing'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,156,162),px=150+f*RR(R,14,30),pw=RR(R,50,56),ph=RR(R,52,58),pb=ty-4;
  // tamales unwrapped on a plate in front
  var plx=150-f*RR(R,70,84),ply=ty-2;for(var i=0;i<3;i++){var x=plx-24+i*24,y=ply-6-i%2*3;var masa=rot([[x-14,y],[x-10,y-10],[x+10,y-10],[x+14,y]],x,y,f*0.1);var hk=rot([[x-18,y+2],[x-12,y-12],[x-6,y-8],[x+6,y-8],[x+12,y-12],[x+18,y+2]],x,y,f*0.1);LY(s,sol,masa,1.2,60);LY(s,sol,hk,0);s.push(rot([[x-14,y-1],[x-10,y-9]],x,y,0.1));}
  plateS(s,sol,plx,ply+2,46);
  // steam pot packed with standing tamales, folded tips up
  var steams=[0,1,2].map(function(k){return steam(px-pw*0.5+k*pw*0.5,pb-ph-26,22,k);});A(s,steams);
  for(var j=0;j<RI(R,7,9);j++){var x=px-pw*0.85+j*pw*1.7/8,h=RR(R,26,32),b=pb-ph+16;tamale(s,sol,x,b,7,h,RR(R,-0.15,0.15));}
  var rim=EP(px,pb-ph,pw,pw*0.25);LY(s,sol,rim,0);s.push(EP(px,pb-ph,pw-4,pw*0.22));cylS(s,sol,px,pb,pw,ph,RR(R,1.8,2.2),90);
  [-1,1].forEach(function(d){LY(s,sol,RP(px+d*pw-(d>0?0:10),pb-ph+10,px+d*pw+(d>0?10:0),pb-ph+16),0);});
  // lid leaning against the pot
  var lx=px+f*(pw+20);var lid=EP(lx,pb-ph*0.45,12,ph*0.45);LY(s,sol,[[lx-f*6,pb-ph*0.45-3],[lx-f*12,pb-ph*0.45-3],[lx-f*12,pb-ph*0.45+3],[lx-f*6,pb-ph*0.45+3]],0);LY(s,sol,lid,0);s.push(EP(lx,pb-ph*0.45,8,ph*0.35));
  // bowl of husks soaking, chile garland on the wall
  var bx=150-f*RR(R,20,30);var bowl=[[bx-24,ty-2]].concat(arc(bx,ty-2,24,6,PI,0).reverse()).concat([[bx+24,ty-2]]);
  var bg=[];var gx=f>0?RR(R,30,60):RR(R,240,270);bg.push([[gx,8],[gx,70]]);for(var c=0;c<6;c++){var cy=16+c*10;bg.push([[gx,cy],[gx-f*8,cy+4],[gx-f*10,cy+12]]);bg.push([[gx,cy+4],[gx+f*8,cy+8],[gx+f*10,cy+16]]);}
  behind(s,bg,sol);wallT(s,R,ty,sol);return s;});

S('Raclette grill',['Scrape It On','Cheese Under the Lamp','Little Pans, Long Night','Potatoes and Pickles','Alpine Supper'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),cx=RR(R,142,158),w=RR(R,86,94);
  // pickles jar and potato bowl in front corners
  var jx=cx-f*(w-4),jb=ty+14;var jar=[[jx-12,jb],[jx-12,jb-30],[jx+12,jb-30],[jx+12,jb]];var pk=[];for(var i=0;i<4;i++)pk.push(EP(jx-6+i*4,jb-12-i%2*8,2.5,6).concat([[jx-3.5+i*4,jb-12-i%2*8]]));
  behind(s,pk,[]);LY(s,sol,RP(jx-10,jb-36,jx+10,jb-30),1.2,90);LY(s,sol,jar,0);
  var bx=cx+f*(w-10),bb=ty+14;lumps(s,sol,R,bx-20,bx+20,bb-12,5,6,0);var bowl=[[bx-26,bb-12]].concat(arc(bx,bb-12,26,14,PI,0).reverse()).concat([[bx+26,bb-12]]);LY(s,sol,bowl,1.4,0);
  // a coupelle pulled out with bubbling cheese, wooden scraper
  var cpx=cx+f*RR(R,-10,10),cpy=ty+10;var pan=[[cpx-18,cpy-6],[cpx-14,cpy],[cpx+14,cpy],[cpx+18,cpy-6]];var bub=[];for(var b=0;b<5;b++)bub.push(arc(cpx-12+b*6,cpy-6,3,2.5,PI,TAU));A(s,bub);LY(s,sol,pan,0);limb(s,sol,[[cpx-f*18,cpy-4],[cpx-f*40,cpy+2],[cpx-f*56,cpy+6]],2,1.6,0,0);
  // grill: top plate with sizzling slices, heater body, pans slotted under
  var gy=ty-RR(R,44,50);var plate=RP(cx-w,gy-6,cx+w,gy);LY(s,sol,plate,1.2,0);
  for(var k=0;k<4;k++){var x=cx-w+20+k*(w*2-40)/3;LY(s,sol,EP(x,gy-10,10,4),0.9,0);}
  var body=RP(cx-w+8,gy,cx+w-8,gy+18);LY(s,sol,body,0);s.push(rows(cx-w+12,cx+w-12,gy+4,gy+14,3.4));
  for(var p=0;p<5;p++){var x2=cx-w+26+p*(w*2-52)/4;var c=[[x2-12,gy+24],[x2-10,gy+30],[x2+10,gy+30],[x2+12,gy+24]];LY(s,sol,c,0);s.push([[x2-12,gy+24],[x2-24,gy+22]]);}
  var base=RP(cx-w+14,ty-8,cx+w-14,ty);LY(s,sol,base,1.6,0);[cx-w+20,cx+w-20].forEach(function(x){LY(s,sol,RP(x-3,gy+18,x+3,ty-8),0);});
  var cord=curve([[cx+f*w,gy+10],[cx+f*(w+20),gy+40],[cx+f*(w+30),ty-2]],6);s.push(cord);
  onT(s,R,ty+14,sol);return s;});

S('Ant farm on a windowsill',['Tunnels by Thursday','The Colony at Work','Sand Between Glass','Queen Somewhere Down There','A Kitchen Science Project'],function(R){
  var s=[],sol=[],f=sgn(R),sy=RR(R,160,166),cx=RR(R,130,170),w=RR(R,74,82),top=RR(R,46,54),sb=sy-10;
  // tunnels and chambers carved through the sand, ants in them
  var tun=[],ants=[];var sx=cx-w+10,x=sx,y=top+RR(R,22,30);var path=[[cx-w+16,top+18]];for(var i=0;i<6;i++){x=cx-w+16+(i+1)*(w*2-32)/6;y=top+18+RR(R,10,(sb-top-30));path.push([x,y]);}
  var spine=curve(path,6),T=tube(spine,function(){return 5.5;}).P;tun.push(T);
  var br=[];for(var j=0;j<3;j++){var p=spine[Math.floor((j+1)*spine.length/4)];var e=[p[0]+RR(R,-20,20),Math.min(sb-8,p[1]+RR(R,18,34))];var Tb=tube(curve([p,lerp(p,e,0.5),e],5),function(){return 3.4;}).P;tun.push(Tb);tun.push(EP(e[0],e[1],9,5));}
  tun.forEach(function(P){s.push(poly(P));});
  for(var a=0;a<RI(R,6,9);a++){var q=spine[RI(R,4,spine.length-4)];ants.push(EP(q[0]-2,q[1],1.6,1.2).concat([[q[0]-0.4,q[1]]]));ants.push(EP(q[0]+1.6,q[1],1.2,1).concat([[q[0]+2.8,q[1]]]));}A(s,ants);
  var sand=RP(cx-w+4,top+14,cx+w-4,sb-2);clipIn(s,[rows(cx-w+4,cx+w-4,top+16,sb-3,2.7)],sand,tun);s.push([[cx-w+4,top+14],[cx+w-4,top+14]]);
  // frame with feeder lid and stand
  var fr=RP(cx-w,top,cx+w,sb);LY(s,sol,fr,0);s.push(rect(cx-w+4,top+4,cx+w-4,sb-2));LY(s,sol,RP(cx-14,top-6,cx+14,top),1.2,0);
  LY(s,sol,[[cx-w+10,sb],[cx-w+4,sy],[cx-w+40,sy],[cx-w+30,sb]],1.2,0);LY(s,sol,[[cx+w-10,sb],[cx+w-4,sy],[cx+w-40,sy],[cx+w-30,sb]],1.2,0);
  // window behind: sash with panes, a plant pot on the sill, magnifier
  var mx=cx+f*(w+30);LY(s,sol,EP(mx,sy-14,10,10),0);s.push(EP(mx,sy-14,7,7));limb(s,sol,[[mx-f*7,sy-6],[mx-f*16,sy+2],[mx-f*26,sy+4]],2.2,2,0,0);
  var px=cx-f*(w+28);var pot=[[px-12,sy],[px-15,sy-20],[px+15,sy-20],[px+12,sy]];LY(s,sol,pot,1.4,70);for(var k=0;k<5;k++){var an=-PI/2+(k-2)*0.4;leafB(s,sol,[px,sy-20],[px+Math.cos(an)*24,sy-20+Math.sin(an)*26],4);}
  var bg=[];var W0=RP(24,10,276,sy-8);bg.push(poly(W0));bg.push(rect(32,18,268,sy-14));bg.push([[150,18],[150,sy-14]]);bg.push([[32,(18+sy-14)/2],[268,(18+sy-14)/2]]);
  A(bg,hatch(RP(32,18,268,sy-14),RR(R,8,10),RR(R,60,75)*f));var sill=RP(4,sy,296,sy+8);bg.push(poly(sill));bg.push(rows(4,296,sy+14,194,RR(R,6,7)));
  behind(s,bg,sol);behind(s,[rows(4,24,8,sy-2,5),rows(276,296,8,sy-2,5)],sol);return s;});

S('Weather house',['Rain Tomorrow','He Comes Out for Storms','Catgut and Humidity','She Means Sunshine','Alpine Forecast'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),b=RR(R,150,156),w=RR(R,62,68),hh=RR(R,52,58),rt=b-hh-RR(R,44,50);
  // the two figures: one out in front of its door (man with umbrella or woman with basket), the other in the shadow
  var out=R()<0.5?-1:1,dx=cx+out*w*0.45,dy=b-8;var fig=figure(s,sol,dx,dy+8,RR(R,36,40),out,out<0?null:0.15);
  if(out<0){var ux=dx+6,uy=dy-44;LY(s,sol,[[ux-18,uy]].concat(arc(ux,uy,18,12,PI,TAU).slice(1)),1.2,0);s.push([[ux,uy],[ux,uy+20]]);}
  else{var bk=[[dx+10,dy-16],[dx+20,dy-16],[dx+18,dy-8],[dx+12,dy-8]];LY(s,sol,bk,1,45);s.push(arc(dx+15,dy-16,5,5,PI,TAU));}
  var px=cx-out*w*0.45;var other=RP(px-10,b-hh+18,px+10,b-6);
  // house front: two arched doorways, a balcony rail, thermometer, gable roof with carved fascia, chimney
  [-1,1].forEach(function(d){var ax=cx+d*w*0.45,A1=archP(ax,b-6,12,hh-38);LY(s,sol,A1,d===-out?0:1.6,d===-out?0:90);});
  var th=RP(cx-4,b-hh+6,cx+4,b-14);LY(s,sol,th,0);s.push([[cx,b-hh+12],[cx,b-22]]);LY(s,sol,EP(cx,b-18,3,3),0.8,0);s.push(comb(cx-4,cx+4,b-hh+10,-0.01,4));
  var bal=RP(cx-w+4,b-6,cx+w-4,b);LY(s,sol,bal,1.2,0);s.push(comb(cx-w+6,cx+w-6,b-6,-8,6));
  var fr=RP(cx-w,b-hh,cx+w,b);LY(s,sol,fr,0);clipIn(s,[rows(cx-w,cx+w,b-hh+4,b,RR(R,4.5,5.5))],fr,[]);
  var roof=[[cx-w-16,b-hh+4],[cx,rt],[cx+w+16,b-hh+4]];var fas=[];for(var t=0;t<=1.001;t+=0.1){var p=lerp(roof[0],roof[1],t),q=lerp(roof[1],roof[2],t);fas.push(p);fas.push(q);}
  var R1=[[cx-w-16,b-hh+4],[cx,rt],[cx+w+16,b-hh+4],[cx+w+10,b-hh+10],[cx,rt+8],[cx-w-10,b-hh+10]];LY(s,sol,R1,0);s.push(scallopRows(cx-w-10,cx+w+10,b-hh+14,b-hh+14,8,4));
  var gab=[[cx-w,b-hh],[cx,rt+8],[cx+w,b-hh]];LY(s,sol,gab,0);clipIn(s,[hatch(gab,2.6,f*45)[0]||[]],gab,[]);s.push(circle(cx,b-hh-18,7));s.push(EP(cx,b-hh-18,4,4));
  var ch=RP(cx+f*w*0.5-6,rt+6,cx+f*w*0.5+6,rt+30);LY(s,sol,ch,1.4,90);
  // base board with a carved deer-free leaf motif, wall hook and patterned wallpaper
  var bb=[[cx-w-6,b],[cx+w+6,b],[cx+w-6,b+16],[cx-w+6,b+16]];LY(s,sol,bb,0);s.push(wave(cx-w+4,cx+w-4,b+8,2.5,14,0));
  var bg=[];bg.push([[cx,rt-8],[cx,rt]]);bg.push(circle(cx,rt-10,2.5));
  A(bg,hatch(RP(4,4,296,178),RR(R,7,9),RR(R,35,55)*sgn(R)));bg.push(rows(4,296,8,176,RR(R,16,20)));
  bg.push([[4,180],[296,180]]);bg.push(rows(4,296,184,194,4));behind(s,bg,sol);return s;});

S('Skis in a rack',['First Lift at Nine','Wax and Edges','Leaning Outside the Lodge','Powder Day','Après, Skis Racked'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,174,178),ry=gy-RR(R,58,64),n=RI(R,4,5);
  // poles with baskets leaning in front
  for(var p=0;p<2;p++){var x=RR(R,60,240),lean=RR(R,-0.2,0.2);var top=[x+lean*90,gy-110],bot=[x,gy-4];limb(s,sol,[top,lerp(top,bot,0.5),bot],1.4,1.2,0,0);LY(s,sol,EP(bot[0],bot[1]-6,6,2),0);LY(s,sol,EP(top[0],top[1]+4,2.5,6),0.8,0);}
  // pairs of skis standing in a rack, curled tips up, bindings at the middle
  var rr=RP(26,ry,274,ry+6);
  for(var i=0;i<n;i++){var x=50+i*(200/(n-1))+RR(R,-4,4),h=RR(R,118,132),t=gy-h,lean=RR(R,-0.06,0.06);
    for(var k=0;k<2;k++){var xx=x+k*10;var P=[[xx-4,gy-2],[xx-4,t+12]].concat(quad([xx-4,t+12],[xx-4,t],[xx+6,t-4],8).slice(1)).concat(quad([xx+6,t-4],[xx+4,t+4],[xx+4,t+14],6).slice(1)).concat([[xx+4,gy-2]]);
      P=rot(P,x,gy,lean);LY(s,sol,P,0,0);s.push(rot([[xx,t+12],[xx,gy-4]],x,gy,lean));}
    var bi=rot(RP(x-4,gy-h*0.42,x+11,gy-h*0.36),x,gy,lean);LY(s,sol,bi,0);}
  LY(s,sol,rr,1.2,0);[30,150,270].forEach(function(x){LY(s,sol,RP(x-3,ry+6,x+3,gy),0);});s.push(comb(26,274,ry,-8,12));
  // lodge wall of logs behind, window with snow on the sill, icicles at the eave
  var bg=[];var eave=RR(R,14,20);bg.push([[4,eave],[296,eave]]);var ic=[[4,eave]];for(var x2=8;x2<296;x2+=RR(R,8,14)){ic.push([x2,eave],[x2+2,eave+RR(R,4,12)],[x2+4,eave]);}bg.push(ic);
  for(var y=eave+4;y<gy-4;y+=RR(R,9,10)){bg.push([[4,y],[296,y]]);}
  var wx=f>0?RR(R,180,220):RR(R,80,120);var W=RP(wx-26,eave+20,wx+26,eave+66);bg.push(poly(W));bg.push([[wx,eave+20],[wx,eave+66]]);bg.push([[wx-26,eave+43],[wx+26,eave+43]]);bg.push(bumps(wx-30,wx+30,eave+66,4,10));
  var bg2=[];snowBGlite(bg2,R,gy);behind(s,bg2,sol);behind(s,bg,sol);return s;});
function snowBGlite(bg,R,gy){bg.push([[4,gy],[296,gy]]);for(var y=gy+6,d=1;y<194;y+=RR(R,6,8),d=-d){var w=wave(4,296,y,1.2,RR(R,40,70),R()*6);if(d<0)w.reverse();bg.push(w);}return bg;}

S('Ice axe and crampons',['Before the Col','Twelve Points','Strapped On at Dawn','Front-Pointing','Blue Ice Ahead'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,138,144);
  // ice axe planted diagonally in the snow: shaft, head with pick and adze, wrist loop
  var hx=150+f*RR(R,10,40),hy=RR(R,40,48),bx=hx-f*RR(R,30,44),by=gy+18;
  var head=[[hx-f*44,hy+10],[hx-f*30,hy+2],[hx,hy-4],[hx+f*26,hy-6],[hx+f*30,hy+2],[hx+f*4,hy+6],[hx-f*26,hy+10],[hx-f*44,hy+16]];LY(s,sol,head,1.1,f*20);
  s.push(comb(hx-f*40,hx-f*26,hy+12,3,3));
  var sh=tube(curve([[hx,hy+2],[(hx+bx)/2,(hy+by)/2],[bx,by]],6),function(u){return 4-u*1;}).P;var loop=curve([[hx-f*2,hy+40],[hx+f*16,hy+60],[hx+f*10,hy+80],[hx-f*6,hy+60]],5);s.push(loop);LY(s,sol,sh,0);
  clipIn(s,[hatch(sh,2.4,f*60)[0]||[]],sh,[]);var sp=[];for(var i=0;i<3;i++){var t=0.25+i*0.18,p=lerp([hx,hy],[bx,by],t);sp.push([[p[0]-5,p[1]],[p[0]+5,p[1]]]);}A(s,sp);
  // crampons lying on the snow in front: frame with downward points, straps
  var cx=150-f*RR(R,40,60),cy=gy+14;function cramp(x,y,L){var fr=[[x-L,y-6],[x+L,y-8],[x+L+8,y-2],[x+L,y+2],[x-L,y+2]];LY(s,sol,fr,0);var pts=[[x-L,y+2]];for(var k=0;k<6;k++){var xx=x-L+k*(L*2)/5;pts.push([xx+2,y+12],[xx+5,y+2]);}s.push(pts);
    s.push([[x+L,y-2],[x+L+14,y+8]]);s.push([[x+L+4,y],[x+L+16,y+4]]);s.push(curve([[x-L*0.5,y-6],[x-L*0.3,y-20],[x+L*0.2,y-22],[x+L*0.4,y-7]],4));}
  cramp(cx,cy,RR(R,30,34));cramp(cx+f*12,cy+16,RR(R,30,34));
  // coil of rope beside, then snowfield and a ridge of peaks behind
  var rx=150+f*RR(R,70,90),ryy=gy+8;for(var r=0;r<4;r++)LY(s,sol,EP(rx,ryy-r*3,24-r*2,8-r),0);s.push(curve([[rx+f*20,ryy+4],[rx+f*34,ryy+14],[rx+f*50,ryy+12]],5));
  var bg=[];bg.push([[4,gy],[296,gy]]);for(var y=gy+6,d=1;y<194;y+=RR(R,6,8),d=-d){var w=wave(4,296,y,1.2,RR(R,40,70),R()*6);if(d<0)w.reverse();bg.push(w);}
  var pk=[[4,gy-6]],x=4;while(x<296){var w2=RR(R,40,70),tx=x+w2*0.5,ty=gy-RR(R,40,80);pk.push([tx,ty]);x=Math.min(296,x+w2);pk.push([x,gy-RR(R,10,30)]);}pk[pk.length-1][1]=gy-10;pk.push([296,gy]);
  bg.push(pk);for(var i2=1;i2<pk.length-1;i2+=2){var t2=pk[i2];bg.push(hatch([t2,pk[i2+1],[pk[i2+1][0]-(pk[i2+1][0]-t2[0])*0.3,pk[i2+1][1]]],2.2,f*60)[0]||[]);bg.push([t2,[t2[0]+f*4,t2[1]+14],[t2[0]-f*3,t2[1]+22]]);}
  fin(s,R,bg,sol,gy-10);return s;});

S('Shoeshine stand',['Two Bits a Shine','Spit and Polish','Station Concourse','Brushes in a Row','Waiting for the 8:15'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),cx=150+f*RR(R,-10,10);
  // shine box on the ground in front with brushes, tins and rags; low stool
  var bx=cx-f*RR(R,64,76),bw=24,bb=fy-2;LY(s,sol,[[bx-6,bb-30],[bx-4,bb-40],[bx+4,bb-40],[bx+6,bb-30]],0);
  for(var i=0;i<3;i++){var x=bx-16+i*14;LY(s,sol,RP(x-6,bb-30,x+6,bb-24),0);s.push(comb(x-6,x+6,bb-24,-3,2));}
  LY(s,sol,[[bx-bw,bb-24],[bx+bw,bb-24],[bx+bw,bb],[bx-bw,bb]],1.6,f*60);LY(s,sol,EP(bx+f*(bw+12),bb-4,8,3),0);cylS(s,sol,bx+f*(bw+12),bb,8,6,0);
  var st=EP(bx-f*20,fy-26,14,4);LY(s,sol,st,0);[[-10],[10]].forEach(function(q){LY(s,sol,RP(bx-f*20+q[0]-2,fy-26,bx-f*20+q[0]+2,fy),0);});
  // raised chair on a platform: seat, high back, arms, brass footrests on posts
  var py=fy-RR(R,34,40),sy=py-RR(R,34,38),cw=RR(R,30,34);
  [-1,1].forEach(function(d){var fx=cx-f*cw*0.6+d*10;LY(s,sol,[[fx-6,py-24],[fx+6,py-24],[fx+8,py-18],[fx-8,py-18]],0);LY(s,sol,RP(fx-1.5,py-18,fx+1.5,py),0);});
  var arms=[[cx-cw-6,sy-24],[cx-cw+8,sy-24],[cx-cw+8,sy]];var back=RP(cx-cw+2,sy-70,cx+cw-2,sy-8);LY(s,sol,RP(cx-cw-8,sy-28,cx-cw+12,sy-22),1,0);LY(s,sol,RP(cx+cw-12,sy-28,cx+cw+8,sy-22),1,0);
  LY(s,sol,RP(cx-cw-4,sy-22,cx-cw+2,sy),0);LY(s,sol,RP(cx+cw-2,sy-22,cx+cw+4,sy),0);
  var seat=RP(cx-cw-4,sy,cx+cw+4,sy+8);LY(s,sol,seat,1.2,0);LY(s,sol,back,0);clipIn(s,[rows(cx-cw+4,cx+cw-4,sy-66,sy-12,RR(R,4,5))],back,[]);LY(s,sol,arc(cx,sy-70,cw,10,PI,TAU),0);
  var base=RP(cx-cw+2,sy+8,cx+cw-2,py);LY(s,sol,base,2,f*60);var plat=RP(cx-cw-26,py,cx+cw+26,fy);LY(s,sol,plat,0);s.push(rows(cx-cw-24,cx+cw+24,py+4,fy-2,RR(R,5,6)));
  // station concourse behind: big clock, arched window, tiled floor, a sign
  var bg=[];var ax=cx+f*RR(R,70,90),A1=archP(ax,fy-30,RR(R,32,38),70);bg.push(A1);bg.push([[ax,fy-30],[ax,40]]);for(var y=fy-50;y>40;y-=20)bg.push([[ax-36,y],[ax+36,y]]);
  var ck=[cx-f*RR(R,90,110),40];bg.push(circle(ck[0],ck[1],16));bg.push(circle(ck[0],ck[1],12));bg.push([[ck[0],ck[1]-9],ck,[ck[0]+7,ck[1]+3]]);bg.push([[ck[0],ck[1]-16],[ck[0],8]]);
  var sg=RP(cx-40,10,cx+40,26);bg.push(poly(sg));bg.push(rows(cx-34,cx+34,14,22,3));behind(s,bg,sol);room(s,R,fy,sol.concat([A1,sg]),'tiles');return s;});

S('Praxinoscope',['The Horse Runs in Mirrors','Spin It by the Lamp','Twelve Frames, One Gallop','Parlour Moving Picture','Before the Cinema'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,152,158),cx=RR(R,140,160),rw=RR(R,74,80),cy=ty-RR(R,52,58),rh=rw*0.3,dh=RR(R,26,30);
  // central mirror prism: tall faceted drum with reflected frames
  var mw=rw*0.42,mt=cy-dh-8;var facets=[];for(var k=-3;k<=3;k++){var x=cx+mw*Math.sin(k*PI/8);facets.push([[x,mt],[x,cy-4]]);}A(s,facets);
  for(var k2=-2;k2<=2;k2++){var x2=cx+mw*Math.sin(k2*PI/8+PI/16),y2=cy-dh*0.6;s.push(EP(x2,y2,3,2));s.push([[x2-3,y2+2],[x2-5,y2+6]]);s.push([[x2+3,y2+2],[x2+5,y2+6]]);}
  var mir=RP(cx-mw,mt,cx+mw,cy-4);LY(s,sol,mir,0);LY(s,sol,EP(cx,mt,mw,mw*0.3),0);LY(s,sol,[[cx-3,mt-16],[cx+3,mt-16],[cx+3,mt],[cx-3,mt]],0);LY(s,sol,EP(cx,mt-18,6,4),1,0);
  // the drum: open cylinder whose inner wall carries the strip of running figures
  var back=arc(cx,cy-dh,rw,rh,PI,TAU);s.push(back);var fr=[];for(var i=0;i<7;i++){var a=PI+(i+0.5)*PI/7,x3=cx+rw*0.95*Math.cos(a),y3=cy-dh+rh*0.9*Math.sin(a)+dh*0.5;fr.push([[x3-6,y3],[x3,y3-6],[x3+6,y3],[x3+3,y3+8]]);fr.push([[x3,y3-6],[x3,y3+2],[x3-4,y3+8]]);s.push(circle(x3+7,y3-7,2));}
  behind(s,fr,sol);var wallIn=[[cx-rw,cy-dh]].concat(arc(cx,cy-dh,rw,rh,PI,TAU).slice(1)).concat([[cx+rw,cy]]).concat(arc(cx,cy,rw,rh,0,PI).reverse().reverse().slice(1));
  var front=[[cx-rw,cy-dh]].concat(arc(cx,cy-dh,rw,rh,PI,0).reverse().slice(0)).concat([[cx+rw,cy-dh],[cx+rw,cy]]).concat(arc(cx,cy,rw,rh,0,PI).slice(1)).concat([[cx-rw,cy-dh]]);
  front=[[cx-rw,cy-dh]].concat(arc(cx,cy-dh,rw,rh,PI,0)).concat([[cx+rw,cy]]).concat(arc(cx,cy,rw,rh,0,PI)).concat([[cx-rw,cy-dh]]);
  LY(s,sol,arc(cx,cy-dh,rw,rh,PI,0).concat([[cx+rw,cy]]).concat(arc(cx,cy,rw,rh,0,PI)).concat([[cx-rw,cy-dh]]),0);clipIn(s,[zz(cx-rw,cx+rw,cy-dh-2,cy+rh+2,RR(R,3.2,3.8))],[[cx-rw,cy-dh]].concat(arc(cx,cy-dh,rw,rh,0,PI).reverse()).concat(arc(cx,cy,rw,rh,PI,0).reverse()).concat([[cx+rw,cy-dh]]).slice(0),[]);
  // base and spindle, a candle lamp beside, a box of strips
  var base=[[cx-12,cy+rh],[cx-30,ty-6],[cx+30,ty-6],[cx+12,cy+rh]];LY(s,sol,base,1.4,f*60);LY(s,sol,EP(cx,ty-4,40,7),0);
  var lx=cx+f*(rw+34);var lamp=[[lx-10,ty],[lx-8,ty-30],[lx-14,ty-48],[lx+14,ty-48],[lx+8,ty-30],[lx+10,ty]];LY(s,sol,EP(lx,ty-58,4,8),0);LY(s,sol,lamp,0);s.push(EP(lx,ty-40,5,6));
  var bx=cx-f*(rw+36);LY(s,sol,RP(bx-20,ty-14,bx+20,ty),1.2,0);s.push([[bx-16,ty-14],[bx-6,ty-30],[bx+20,ty-24]]);
  onT(s,R,ty,sol);return s;});

// ---- batch 32 chunk B: machines, buildings, places, vehicles, landscapes ----
S('Planetarium projector',['House Lights Down','The Star Ball','Tonight\'s Sky at Noon','Under the Dome','Twin Hemispheres'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,90,96),r=RR(R,32,36),L=RR(R,66,72),tl=RR(R,0.12,0.22)*f;
  // the dumbbell: two lens-studded globes on a long tilted truss, cradled on a pedestal
  var e1=[cx-L*Math.cos(tl),cy-L*Math.sin(tl)],e2=[cx+L*Math.cos(tl),cy+L*Math.sin(tl)];
  [e1,e2].forEach(function(e,j){var G=EP(e[0],e[1],r,r);var ln=[];for(var k=0;k<RI(R,14,18);k++){var a=RR(R,0,TAU),rr=RR(R,0.15,0.8)*r,x=e[0]+Math.cos(a)*rr,y=e[1]+Math.sin(a)*rr;ln.push(circle(x,y,RR(R,2.2,3.4)));}
    A(s,ln);LY(s,sol,G,0);shadeE(s,e[0],e[1],r,r,1.6,f*60,j?1:-1,0.35);});
  var tr=rot(RP(cx-L+r,cy-6,cx+L-r,cy+6),cx,cy,tl);LY(s,sol,tr,0);s.push(rot(zz(cx-L+r+4,cx+L-r-4,cy-6,cy+6,6),cx,cy,tl));
  var cr=[[cx-22,cy+4],[cx-30,cy+38],[cx+30,cy+38],[cx+22,cy+4]];LY(s,sol,cr,0);H(s,cr,2.2,f*50);LY(s,sol,EP(cx,cy+2,12,12),0.9,0);
  var ped=RP(cx-16,cy+38,cx+16,152);LY(s,sol,ped,0);clipIn(s,[zz(cx+2,cx+16,cy+38,152,2)],ped,[]);LY(s,sol,EP(cx,154,40,8),0);
  // rows of tilted seats curving round the front, console with a lamp
  for(var i=0;i<3;i++){var y=164+i*12,rw=160+i*30;var seat=[];for(var x=cx-rw/2;x<=cx+rw/2;x+=16){seat.push([x,y-6],[x+2,y-10],[x+12,y-10],[x+14,y-6]);}seat.push([cx+rw/2+14,y]);s.push([[cx-rw/2,y]].concat(seat));if(i<2)for(var hx=cx-rw/2+8;hx<cx+rw/2;hx+=RR(R,24,40))LY(s,sol,EP(hx,y-15,4,5),0);}
  var kx=cx+f*RR(R,90,110);LY(s,sol,[[kx-24,150],[kx+24,150],[kx+20,136],[kx-20,136]],1.4,0);s.push([[kx+f*14,136],[kx+f*20,120],[kx+f*12,116]]);
  // the dome: concentric ribs and a horizon ring of the city skyline silhouette
  var bg=[];for(var k=0;k<6;k++){var rr2=60+k*28;bg.push(arc(150,190,rr2*1.15,rr2*0.95,PI,TAU));}
  for(var m=0;m<8;m++){var a2=PI+m*PI/8+PI/16;bg.push([[150+60*1.15*Math.cos(a2),190+60*0.95*Math.sin(a2)],[150+200*1.15*Math.cos(a2),190+200*0.95*Math.sin(a2)]]);}
  var sky=[[4,140]];for(var x2=4;x2<296;x2+=RR(R,8,16))sky.push([x2,140-RR(R,4,18)],[x2+RR(R,6,12),140-RR(R,4,18)]);sky.push([296,140]);bg.push(sky);
  bg.push(rows(4,296,6,128,RR(R,5.5,6.5)));behind(s,bg,sol);return s;});

S('Pneumatic tube station',['Message in a Canister','Whoosh to Accounts','Brass and Vacuum','Return to Sender','Department Store Mail'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180);
  // canister arriving in the wire basket; a second in its holder; dial gauges
  var bx=150+f*RR(R,30,50),by=RR(R,128,134);var can=rot(RP(bx-6,by-24,bx+6,by),bx,by,f*1.2);LY(s,sol,can,1,0);
  var bk=[[bx-26,by-12],[bx-20,by+10],[bx+20,by+10],[bx+26,by-12]];LY(s,sol,bk,0);clipIn(s,[zz(bx-26,bx+26,by-12,by+10,3),rows(bx-26,bx+26,by-8,by+8,4)],bk,[]);
  // tubes: three brass pipes dropping from the ceiling with bends, flanges, a send-slot with flap
  var xs=[150-f*60,150-f*20,150+f*40];xs.forEach(function(x,i){var y1=i===2?by-26:RR(R,100,116);var T=RP(x-7,4,x+7,y1);
    if(i<2){var mouth=EP(x,y1,10,4);LY(s,sol,[[x-10,y1],[x-10,y1+14],[x+10,y1+14],[x+10,y1]],1.4,90);LY(s,sol,mouth,0);}
    for(var k=0;k<3;k++){var fy2=20+k*28+i*6;if(fy2<y1-6)LY(s,sol,RP(x-9,fy2,x+9,fy2+4),0);}LY(s,sol,T,0);clipIn(s,[zz(x+2,x+7,4,y1,2)],T,[]);});
  [[150-f*96,60],[150-f*96,94]].forEach(function(g){LY(s,sol,EP(g[0],g[1],11,11),0);s.push(EP(g[0],g[1],8,8));s.push([[g[0],g[1]],[g[0]+5,g[1]-5]]);});
  // counter with a ledger and a stack of canisters, tiled wall, ceiling pipes
  var cy=RR(R,142,148);var ct=RP(20,cy,280,fy);var cans=[];for(var j=0;j<4;j++){var x=150-f*(80+j*12);LY(s,sol,RP(x-5,cy-20,x+5,cy),1.2,90);}
  LY(s,sol,[[150+f*80,cy],[150+f*84,cy-6],[150+f*120,cy-6],[150+f*116,cy]],0);
  LY(s,sol,RP(14,cy-4,286,cy),1.2,0);LY(s,sol,ct,0);s.push(rows(24,276,cy+8,fy-4,RR(R,8,10)));
  var bg=[];bg.push([[4,12],[296,12]]);bg.push([[4,18],[296,18]]);room(s,R,fy,sol,'tiles');behind(s,bg,sol);return s;});

S('Post office counter',['Second Class, Please','Weighed and Stamped','Behind the Brass Grille','Parcels for the Holidays','Window Three Open'],function(R){
  var s=[],sol=[],fy=RR(R,178,182),cy=RR(R,120,126),n=3,f=sgn(R);
  // parcel on the brass scale in front, string tied, a stamp; queue rope post
  var sx=150+f*RR(R,40,70);var par=RP(sx-22,cy-34,sx+22,cy-8);LY(s,sol,[[sx-22,cy-34],[sx-16,cy-40],[sx+28,cy-40],[sx+22,cy-34]],1.4,f*45);LY(s,sol,par,0);s.push([[sx,cy-40],[sx,cy-8]]);s.push([[sx-22,cy-21],[sx+22,cy-21]]);LY(s,sol,RP(sx+8,cy-32,sx+18,cy-24),0);
  LY(s,sol,EP(sx,cy-6,26,3),0);LY(s,sol,[[sx-4,cy-4],[sx-10,cy],[sx+10,cy],[sx+4,cy-4]],1,0);var dial=[sx-f*40,cy-20];LY(s,sol,EP(dial[0],dial[1],10,10),0);s.push([[dial[0],dial[1]],[dial[0]+6,dial[1]-4]]);LY(s,sol,RP(dial[0]-3,cy-10,dial[0]+3,cy),0);
  var qp=150-f*RR(R,96,110);LY(s,sol,EP(qp,fy-80,5,5),0);LY(s,sol,RP(qp-2,fy-76,qp+2,fy-4),0);LY(s,sol,EP(qp,fy-3,10,3),0);s.push(quad([qp,fy-76],[qp+f*30,fy-50],[qp+f*60,fy-74],10));
  // counter front with panels, grilled windows with arched tops and signs
  var top=RP(10,cy,290,cy+6);LY(s,sol,top,1.2,0);var fr=RP(14,cy+6,286,fy);LY(s,sol,fr,0);for(var p=0;p<5;p++){var x=20+p*54;s.push(rect(x,cy+14,x+46,fy-8));s.push(rect(x+6,cy+20,x+40,fy-14));}
  var bg=[];for(var i=0;i<n;i++){var x=58+i*92,A1=archP(x,cy,30,44);bg.push(A1);bg.push(zz(x-30,x+30,cy-74,cy,7));bg.push(RP(x-24,cy-100,x+24,cy-88).concat([[x-24,cy-100]]));bg.push(rows(x-20,x+20,cy-97,cy-91,3));bg.push(RP(x-14,cy-14,x+14,cy).concat([[x-14,cy-14]]));}
  var ck=[150,22];bg.push(circle(ck[0],ck[1],12));bg.push([[ck[0],ck[1]-8],ck,[ck[0]+6,ck[1]+2]]);bg.push([[4,cy-108],[296,cy-108]]);
  var pb=[];for(var c=0;c<14;c++)for(var r=0;r<2;r++){}
  bg.push(rows(4,296,8,cy-112,RR(R,9,10)));A(bg,hatch(RP(4,cy-106,296,cy),RR(R,6,7),90));
  behind(s,bg,sol);var fl=[];floorS(fl,R,fy,RI(R,14,18));behind(s,fl,sol);return s;});

S('Bank vault door',['Time Lock Set','Twenty Tons on a Hinge','After Hours','The Wheel and the Bolts','Deposit Boxes Within'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,178,182),vx=150-f*RR(R,30,44),vy=RR(R,96,102),vr=RR(R,70,76);
  // the great round door swung open toward us, seen edge-on: thick disc with bolts and the wheel
  var dx=vx+f*(vr+RR(R,30,40)),dw=RR(R,26,32);var face=EP(dx+f*dw*0.6,vy,dw,vr);var edge=[[dx,vy-vr],[dx+f*dw*0.6,vy-vr],[dx+f*dw*0.6,vy+vr],[dx,vy+vr]];
  var wh=[dx+f*dw*0.6+f*8,vy];LY(s,sol,EP(wh[0],wh[1],5,16),0);for(var k=0;k<3;k++){var a=k*PI/3;s.push([[wh[0]+f*6*Math.cos(a),wh[1]-26*Math.sin(a)],[wh[0]-f*6*Math.cos(a),wh[1]+26*Math.sin(a)]]);}
  LY(s,sol,face,0);s.push(EP(dx+f*dw*0.6,vy,dw*0.7,vr*0.7));var bolts=[];for(var b=0;b<8;b++){var y=vy-vr*0.8+b*vr*1.6/7;bolts.push(RP(dx-f*14,y-3,dx,y+3));}bolts.forEach(function(P){LY(s,sol,P,0);});
  LY(s,sol,[[dx,vy-vr]].concat(arc(dx,vy,dw*0.4,vr,-PI/2,PI/2).map(function(p){return [dx-(p[0]-dx)*f*0.3,p[1]];})),0);LY(s,sol,edge,0);clipIn(s,[rows(dx-2,dx+f*dw*0.6+2,vy-vr,vy+vr,2.2)],f>0?edge:edge,[]);
  LY(s,sol,RP(dx-f*6,vy-vr*0.6,dx+f*2,vy-vr*0.4),0);LY(s,sol,RP(dx-f*6,vy+vr*0.4,dx+f*2,vy+vr*0.6),0);
  // the round opening: thick stepped frame, inner barred day-gate, deposit boxes inside
  var hole=EP(vx,vy,vr-16,vr-16);var gate=[];for(var x=vx-vr+20;x<vx+vr-18;x+=8)gate.push([[x,vy-vr],[x,vy+vr]]);gate.push([[vx-vr,vy-10],[vx+vr,vy-10]]);gate.push([[vx-vr,vy+30],[vx+vr,vy+30]]);clipIn(s,[serp(gate.map(function(g){return g;}))],hole,[]);
  var boxes=[];for(var y2=vy-vr;y2<vy+vr;y2+=12)boxes.push([[vx-vr,y2],[vx+vr,y2]]);for(var x2=vx-vr;x2<vx+vr;x2+=22)boxes.push([[x2,vy-vr],[x2,vy+vr]]);clipIn(s,boxes,hole,[]);
  s.push(EP(vx,vy,vr-16,vr-16));s.push(EP(vx,vy,vr-8,vr-8));var ring=EP(vx,vy,vr,vr);LY(s,sol,ring,0);
  var wall=RP(4,4,296,fy-8);var bg=[];A(bg,hatch(wall,RR(R,4,5),RR(R,80,88)));bg.push(rect(4,fy-8,296,fy-3));behind(s,bg,sol);var fl=[];floorS(fl,R,fy,RI(R,14,18));behind(s,fl,sol);return s;});

S('Swing bridge over a canal',['Turning for the Barge','Pivot Pier','Keeper\'s Wheel','Swung Open at Ten','Iron Over Still Water'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,128,134),py=wy-RR(R,14,18);
  // the bridge deck swung part-way open: a long truss in perspective on its central pivot
  var px=150+f*RR(R,-10,10),L1=RR(R,110,124),L2=RR(R,60,70),h=RR(R,22,26),sk=RR(R,14,22);
  var a=[px-f*L1,py+sk],b=[px+f*L2,py-sk*0.5];var top=[[a[0],a[1]-h],[b[0],b[1]-h*0.8]],bot=[a,b];
  var zzT=[];for(var i=0;i<=10;i++){var t=i/10;zzT.push(i%2?lerp(top[0],top[1],t):lerp(a,b,t));}
  var deck=[a,b,[b[0],b[1]-h*0.8],[a[0],a[1]-h]];LY(s,sol,[[a[0],a[1]],[b[0],b[1]],[b[0],b[1]+4],[a[0],a[1]+6]],1.2,0);s.push(zzT);LY(s,sol,deck,0);
  var pv=RP(px-14,py,px+14,wy+4);LY(s,sol,pv,0);s.push(rows(px-12,px+12,py+3,wy+2,3));LY(s,sol,EP(px,py,18,4),0);
  // keeper's hut on the bank, bollards, a narrowboat waiting, towpath
  var hx=150-f*RR(R,90,110),hy=wy-4;var hut=RP(hx-16,hy-30,hx+16,hy);var rf=[[hx-20,hy-30],[hx,hy-44],[hx+20,hy-30]];LY(s,sol,rf,1.4,f*45);LY(s,sol,hut,0);win(s,hx-8,hy-24,10,10,0);
  var nb=150+f*RR(R,60,90),ny=wy+RR(R,26,34),nw=RR(R,70,80);var boat=[[nb-nw,ny-6],[nb+nw-10,ny-6],[nb+nw,ny-2],[nb+nw-6,ny+4],[nb-nw,ny+4]];var cab=RP(nb-nw+10,ny-18,nb+nw-24,ny-6);
  LY(s,sol,RP(nb+nw-22,ny-28,nb+nw-18,ny-18),0);LY(s,sol,cab,0);for(var w=0;w<5;w++){var wx=nb-nw+18+w*((nw*2-46)/5);s.push(circle(wx,ny-12,2.5));}LY(s,sol,boat,1.2,0);
  // canal water with banks converging, trees beyond
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5,6),1));
  for(var t2=0;t2<RI(R,4,6);t2++){treeR(bg,R,RR(R,10,290),wy-1,RR(R,10,16),2.4);}
  fin(s,R,bg,sol,wy-2);return s;});

S('Customs house on a quay',['Duties Payable','Columns by the Harbour','Bonded Warehouse','Clock Over the Docks','Declared and Cleared'],function(R){
  var s=[],sol=[],f=sgn(R),qy=RR(R,148,154),cx=150+f*RR(R,-10,10),w=RR(R,96,104),bh=RR(R,62,70),b=qy-4;
  // quay front: crates, bollard with rope, edge stones
  var bx=cx-f*RR(R,70,90);for(var i=0;i<3;i++){var x=bx+f*(i%2)*18,y=qy+2-(i>1?18:0);var C=RP(x-10,y-18,x+10,y);LY(s,sol,C,0);s.push([[x-10,y-18],[x+10,y]]);s.push([[x+10,y-18],[x-10,y]]);}
  var bo=cx+f*RR(R,70,96);LY(s,sol,[[bo-6,qy+4],[bo-6,qy-6],[bo-9,qy-10],[bo+9,qy-10],[bo+6,qy-6],[bo+6,qy+4]],1,90);s.push(curve([[bo+6,qy-4],[bo+30,qy+10],[bo+50,qy+26]],5));
  var edge=RP(4,qy+4,296,qy+12);LY(s,sol,edge,0);s.push(comb(4,296,qy+12,-8,14));
  // the building: steps, portico of columns, pediment with clock, wings with windows, dome lantern
  var st=[];for(var k=0;k<3;k++)st.push(RP(cx-w*0.45-k*6,b-k*4-4,cx+w*0.45+k*6,b-k*4));st.forEach(function(P){LY(s,sol,P,0);});
  var nc=RI(R,4,6),pw=w*0.4;for(var c=0;c<nc;c++){var x=cx-pw+c*pw*2/(nc-1);var col=RP(x-4,b-bh+6,x+4,b-12);LY(s,sol,RP(x-6,b-16,x+6,b-12),0);LY(s,sol,RP(x-6,b-bh+6,x+6,b-bh+10),0);LY(s,sol,col,0);s.push([[x+1.5,b-bh+10],[x+1.5,b-16]]);}
  var ent=RP(cx-pw-8,b-bh,cx+pw+8,b-bh+6);LY(s,sol,ent,1.2,0);var ped=[[cx-pw-10,b-bh],[cx,b-bh-26],[cx+pw+10,b-bh]];LY(s,sol,EP(cx,b-bh-11,7,7),0);LY(s,sol,ped,0);
  var dm=[cx,b-bh-26];LY(s,sol,RP(cx-8,dm[1]-14,cx+8,dm[1]),1.2,90);LY(s,sol,arc(cx,dm[1]-14,8,8,PI,TAU),0);s.push([[cx,dm[1]-22],[cx,dm[1]-32]]);
  var inner=RP(cx-pw,b-bh+10,cx+pw,b-12);var door=archP(cx,b-12,10,20);LY(s,sol,door,1.6,90);
  var wing=RP(cx-w,b-bh+14,cx+w,b-4);var wins=[];for(var r=0;r<2;r++)for(var c2=0;c2<3;c2++){[-1,1].forEach(function(d){var x=cx+d*(pw+16+c2*((w-pw-24)/3));if(Math.abs(x-cx)<w-6)wins.push(x);});}
  var wbg=[];for(var r2=0;r2<2;r2++)wins.forEach(function(x){var y=b-bh+22+r2*22;wbg.push([[x-4,y+7],[x+4,y+7],[x+4,y],[x-4,y],[x-4,y+14],[x+4,y+14],[x+4,y+7]]);});A(wbg,hatch(inner,3,90));
  behind(s,wbg,sol);LY(s,sol,wing,0);s.push([[cx-w,b-bh+18],[cx+w,b-bh+18]]);LY(s,sol,RP(cx-w-4,b-bh+10,cx+w+4,b-bh+14),1,0);
  // harbour water, a mast or two, a crane at the end
  var bg=[];bg.push(waterS(R,4,296,qy+16,195,RR(R,5,6),1));var mx=f>0?RR(R,256,282):RR(R,18,44);bg.push([[mx,qy+4],[mx,40]]);bg.push([[mx,50],[mx+f*22,qy-10]]);bg.push([[mx,56],[mx-f*16,qy-14]]);
  fin(s,R,bg,sol,qy+3);return s;});

S('Floating crane',['Heavy Lift at High Water','Jib Over the Basin','Swinging the Load Ashore','Sheerleg Barge','Slow Hook'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,140,146),bx=150-f*RR(R,20,40),bw=RR(R,74,82);
  // the load on the hook: a crated boiler swinging, wire rope to the jib head
  var jt=[bx+f*RR(R,90,110),RR(R,24,32)],hy=RR(R,98,108);var ld=RP(jt[0]-22,hy+8,jt[0]+22,hy+34);s.push([[jt[0],jt[1]+4],[jt[0],hy]]);s.push([[jt[0],hy],[jt[0]-18,hy+8]]);s.push([[jt[0],hy],[jt[0]+18,hy+8]]);
  LY(s,sol,EP(jt[0],hy-4,4,5),0);LY(s,sol,ld,0);H(s,ld,2.2,f*45);
  // jib: a lattice boom from the deck house up to the head, with stays
  var foot=[bx,wy-26],jb=[foot,jt],w=5;var dx=jt[0]-foot[0],dy=jt[1]-foot[1],l=Math.hypot(dx,dy),nx=-dy/l*w,ny=dx/l*w;
  var J=[[foot[0]+nx,foot[1]+ny],[jt[0]+nx*0.5,jt[1]+ny*0.5],[jt[0]-nx*0.5,jt[1]-ny*0.5],[foot[0]-nx,foot[1]-ny]];var lat=[];for(var i=0;i<=14;i++){var t=i/14,p=lerp(J[0],J[1],t),q=lerp(J[3],J[2],t);lat.push(i%2?p:q);}
  s.push(lat);LY(s,sol,J,0);var ap=[bx-f*30,RR(R,56,64)];s.push([jt,ap]);s.push([ap,[bx-f*bw*0.8,wy-10]]);LY(s,sol,RP(ap[0]-3,ap[1],ap[0]+3,wy-26),0);
  // machinery house on the pontoon, pontoon with bollards, waterline
  var mh=RP(bx-f*20-26,wy-46,bx-f*20+26,wy-14);var mr=[[bx-f*20-30,wy-46],[bx-f*20,wy-56],[bx-f*20+30,wy-46]];LY(s,sol,RP(bx-f*20+f*12-3,wy-70,bx-f*20+f*12+3,wy-50),1,90);LY(s,sol,mr,1.4,0);LY(s,sol,mh,0);win(s,bx-f*20-16,wy-38,10,10,0);win(s,bx-f*20+6,wy-38,10,10,0);
  var pon=[[bx-bw,wy-14],[bx+bw,wy-14],[bx+bw-6,wy+6],[bx-bw+6,wy+6]];LY(s,sol,pon,0);s.push(rows(bx-bw+4,bx+bw-4,wy-10,wy+2,RR(R,3.6,4.4)));
  // a tug alongside, the quay with a waiting truck beyond
  var tx=bx-f*(bw+34),ty=wy+12;var tug=[[tx-28,ty-6],[tx+26,ty-6],[tx+32,ty-12],[tx+28,ty+2],[tx-24,ty+2]];LY(s,sol,RP(tx-4,ty-26,tx+12,ty-6),1.2,90);LY(s,sol,RP(tx-2,ty-34,tx+4,ty-26),0);LY(s,sol,tug,1.4,0);LY(s,sol,EP(tx+f*32,ty-6,4,4),0);
  var bg=[];var qy=wy-RR(R,12,18);var qx=f>0?RR(R,226,240):RR(R,60,74);bg.push([[f>0?qx:4,qy],[f>0?296:qx,qy]]);bg.push(f>0?RP(qx,qy,296,wy+2):RP(4,qy,qx,wy+2));
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5,6),1.1));fin(s,R,bg,sol,wy-1);return s;});

S('Tramp steamer',['Any Port, Any Cargo','Rust and Coal Smoke','Woodbine Funnel','Out of Cardiff, Bound South','Plimsoll Line Deep'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,132,138),cx=150+f*RR(R,-10,10),L=RR(R,120,128);
  // hull: long, low, sheer rising to bow and stern, rust streaks, plimsoll mark
  var bow=cx+f*L,st=cx-f*L;var H0=[[st,wy-30],[cx,wy-22],[bow,wy-36],[bow-f*10,wy+6],[st+f*8,wy+6],[st-f*2,wy-14]];LY(s,sol,H0.map(function(p){return p;}),0);
  clipIn(s,[rows(st-4,bow+4,wy-18,wy+6,2.4)],H0,[]);var rs=[];for(var i=0;i<6;i++){var x=st+f*(30+i*36);rs.push([[x,wy-24],[x+f*2,wy-14]]);}behind(s,rs,[]);
  var pl=[cx+f*30,wy-10];s.push(circle(pl[0],pl[1],4));s.push([[pl[0]-7,pl[1]],[pl[0]+7,pl[1]]]);
  // midships bridge house, tall thin funnel with smoke, two masts with derricks, hatches
  var bh=RP(cx-f*20-18,wy-52,cx-f*20+18,wy-26),br=RP(cx-f*20-22,wy-60,cx-f*20+22,wy-52);LY(s,sol,br,0);s.push(rows(cx-f*20-20,cx-f*20+20,wy-58,wy-54,4));LY(s,sol,bh,0);for(var p=0;p<4;p++)s.push(circle(cx-f*20-12+p*8,wy-40,2.2));
  var fx=cx-f*48,fn=RP(fx-7,wy-92,fx+7,wy-26);var sm=[];var y=wy-92;var x=fx;for(var k=0;k<5;k++){var nx=x-f*RR(R,18,26),ny=y-RR(R,4,10);sm.push(blob([[x-6,y],[nx,ny-8],[nx-f*10,ny+4],[x+6,y+2]],4));x=nx;y=ny;}
  sm.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,RP(fx-8,wy-80,fx+8,wy-74),1,0);LY(s,sol,fn,0);
  [cx+f*70,cx-f*90].forEach(function(mx){var top=wy-RR(R,96,106);LY(s,sol,RP(mx-2,top,mx+2,wy-28),0);LY(s,sol,RP(mx-10,top+14,mx+10,top+17),0);var be=[mx+f*22,wy-44];limb(s,sol,[[mx,wy-32],lerp([mx,wy-32],be,0.5),be],1.3,1,0,0);
    LY(s,sol,RP(mx-f*34-10,wy-32,mx-f*34+10,wy-26),0);LY(s,sol,RP(mx+f*34-10,wy-32,mx+f*34+10,wy-26),0);});
  s.push([[st,wy-30],[st-f*10,wy-40],[cx-f*90,wy-102]]);s.push([[cx+f*70,wy-100],[bow+f*4,wy-38]]);
  // a gull or two on the rigging is a floating extra, so instead a buoy at the waterline and open sea
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5,6.5),1.2));var by=st-f*30;bg.push([[by-6,wy+6],[by,wy-10],[by+6,wy+6]]);
  fin(s,R,bg,sol,wy-1);return s;});

S('Velocipede',['Boneshaker','Iron Tyres on Cobbles','Pedals on the Front Wheel','Sunday Ride, 1869','Spring Saddle'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,176),fx=150+f*RR(R,30,40),bx=150-f*RR(R,44,52),fr=RR(R,40,44),br=RR(R,32,35);
  function wh(cx,r){var P=EP(cx,gy-r,r,r);LY(s,sol,P,0);s.push(circle(cx,gy-r,r-3));var sp=[];for(var k=0;k<12;k++){var a=k*TAU/12;sp.push(k%2?[cx,gy-r]:[cx+(r-3)*Math.cos(a),gy-r+(r-3)*Math.sin(a)]);sp.push(k%2?[cx+(r-3)*Math.cos(a),gy-r+(r-3)*Math.sin(a)]:[cx,gy-r]);}s.push(sp);LY(s,sol,EP(cx,gy-r,4,4),1,0);return P;}
  // pedals and cranks on the front hub, handlebar with grips, saddle on a leaf spring
  var hub=[fx,gy-fr];var c1=[hub[0]+f*12,hub[1]+8];s.push([hub,c1]);LY(s,sol,RP(c1[0]-6,c1[1]-2,c1[0]+6,c1[1]+2),0);
  var hb=[fx-f*8,gy-fr-48];s.push([[hb[0]-f*16,hb[1]+4],[hb[0]+f*14,hb[1]-2]]);LY(s,sol,EP(hb[0]-f*18,hb[1]+5,4,2.5),0);LY(s,sol,EP(hb[0]+f*16,hb[1]-2,4,2.5),0);
  var fork=[[hb[0],hb[1]],[hub[0],hub[1]]];limb(s,sol,[hb,lerp(hb,hub,0.5),hub],2.6,2.2,0,0);
  var sd=[150-f*4,gy-fr-36];LY(s,sol,[[sd[0]-f*14,sd[1]],[sd[0]+f*12,sd[1]-3],[sd[0]+f*14,sd[1]+3],[sd[0]-f*12,sd[1]+5]],1,0);s.push(curve([[sd[0]-f*10,sd[1]+5],[sd[0]-f*24,sd[1]+18],[sd[0]-f*36,sd[1]+24]],4));
  // the backbone: a curved iron bar from the head down to the rear wheel
  var bb=tube(curve([[hb[0]+f*2,hb[1]+14],[150,gy-fr-26],[bx+f*10,gy-br-12],[bx,gy-br]],6),function(u){return 3.2-u*0.8;}).P;LY(s,sol,bb,0);clipIn(s,[hatch(bb,1.4,0)[0]||[]],bb,[]);
  s.push([[bx,gy-br],[bx+f*16,gy-br-20]]);wh(fx,fr);wh(bx,br);
  // a cobbled square with a lamp post and shop fronts behind
  var lp=f>0?RR(R,20,40):RR(R,260,280);var bg=[];bg.push([[lp,gy-2],[lp,gy-120]]);bg.push(rect(lp-8,gy-136,lp+8,gy-120));bg.push([[lp-10,gy-136],[lp,gy-144],[lp+10,gy-136]]);bg.push([[lp-6,gy-2],[lp+6,gy-2]]);
  behind(s,bg,sol);cobbles(s,R,gy,sol);facade(s,R,gy-1,sol);sky(s,R,gy-90,sol);return s;});

S('Jacquard loom',['Punched Cards, Woven Rose','Cards Over the Top','Thousand Threads Lifted','Mill Floor, Lyon','The Pattern Remembers'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,178,182),x0=RR(R,70,80),x1=300-x0,tp=RR(R,22,28);
  // the chain of punched cards looping down from the head, each card a strip with holes
  var cx=150+f*RR(R,30,40),cards=[];for(var i=0;i<8;i++){var y=tp+18+i*9,x=cx+f*Math.sin(i*0.5)*10;cards.push([[x-22,y],[x+22,y],[x+22,y+6],[x-22,y+6],[x-22,y]]);}
  cards.forEach(function(c,i){LY(s,sol,c.slice(0,4),0);s.push([[c[0][0]+4,c[0][1]+3],[c[0][0]+40,c[0][1]+3]]);});
  var hd=RP(x0+20,tp,x1-20,tp+18);LY(s,sol,hd,0);s.push(rows(x0+24,x1-24,tp+4,tp+14,3.4));
  // the warp: hundreds of threads from the head down to the beam, with the woven cloth below a rose motif
  var wy0=tp+18,wy1=RR(R,118,124);var warp=[];for(var x=x0+30;x<=x1-30;x+=4.6)warp.push(x);var wp=[],d=1;warp.forEach(function(x){if(d>0)wp.push([x,wy0],[x+((x-150)*0.25),wy1]);else wp.push([x+((x-150)*0.25),wy1],[x,wy0]);d=-d;});behind(s,[wp],sol);
  var cl=[[x0+22,wy1],[x1-22,wy1],[x1-22,wy1+26],[x0+22,wy1+26]];var rose=[];var rx=150,ry=wy1+13;rose.push(spiral(rx,ry,1,9,2.5,0));for(var p=0;p<5;p++){var a=p*TAU/5;rose.push(arc(rx+13*Math.cos(a),ry+9*Math.sin(a),6,4,0,TAU));}
  A(s,rose);LY(s,sol,cl,0);clipIn(s,[rows(x0+22,x1-22,wy1+2,wy1+25,2.6)],cl,[EP(rx,ry,22,14)]);
  // frame: posts, cross beams, breast beam, treadle bench and the batten
  [x0,x1].forEach(function(x){LY(s,sol,RP(x-5,tp-8,x+5,fy),0);});LY(s,sol,RP(x0-8,tp-12,x1+8,tp-4),1.4,0);LY(s,sol,RP(x0,wy1+28,x1,wy1+34),1.2,0);
  var bat=RP(x0+10,wy1-10,x1-10,wy1-4);LY(s,sol,bat,1,0);var bn=RP(x0+30,fy-26,x1-30,fy-20);LY(s,sol,bn,1.2,0);[x0+38,x1-38].forEach(function(x){LY(s,sol,RP(x-3,fy-20,x+3,fy),0);});
  var fl=[];floorS(fl,R,fy,RI(R,14,18));behind(s,fl,sol);behind(s,[[[4,fy-8],[296,fy-8]],[[4,fy-3],[296,fy-3]]],sol);return s;});

S('Linotype machine',['Hot Metal, Cold Night','Slug by Slug','Matrices Falling','Composing Room','Ninety Keys'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,178,182),cx=150+f*RR(R,-6,6);
  // keyboard ledge with rows of keys, copyholder with a sheet, operator's stool
  var ky=RR(R,118,124),kw=RR(R,52,58);var kb=[[cx-kw,ky],[cx+kw,ky],[cx+kw+6,ky+12],[cx-kw-6,ky+12]];var keys=[];for(var r=0;r<3;r++){var row=[];for(var k=0;k<9;k++){var x=cx-kw+8+k*(kw*2-16)/8+r*2;A(row,circle(x,ky+3+r*3.4,1.5));}keys.push(row);}A(s,keys);LY(s,sol,kb,0);
  var ch=[cx+f*kw*0.7,ky-4];LY(s,sol,RP(ch[0]-14,ch[1]-26,ch[0]+14,ch[1]),0);s.push(rows(ch[0]-10,ch[0]+10,ch[1]-22,ch[1]-4,3));
  var st=[cx-f*10,fy-40];LY(s,sol,EP(st[0],st[1],16,4),0);LY(s,sol,RP(st[0]-2,st[1]+4,st[0]+2,fy-6),0);LY(s,sol,[[st[0]-14,fy],[st[0],fy-8],[st[0]+14,fy]],0);
  // the magazine: big slanted fan of channels on top, the distributor bar above it
  var mt=RR(R,24,30);var mg=[[cx-62,ky-20],[cx-50,mt],[cx+50,mt],[cx+62,ky-20]];var ch2=[];for(var i=0;i<=12;i++){var t=i/12;ch2.push(i%2?[cx-50+100*t,mt]:[cx-62+124*t,ky-20]);ch2.push(i%2?[cx-62+124*t,ky-20]:[cx-50+100*t,mt]);}
  s.push(ch2);LY(s,sol,mg,0);LY(s,sol,RP(cx-40,mt-12,cx+40,mt-6),1.2,0);[cx-38,cx+38].forEach(function(x){LY(s,sol,RP(x-2,mt-6,x+2,mt),0);});
  // casting side: metal pot with a gas burner, the elevator arm and the galley of slugs
  var px=cx-f*96,pb=fy-60;var pot=[[px-18,pb],[px-16,pb-30],[px+16,pb-30],[px+18,pb]];LY(s,sol,EP(px,pb-30,16,4),0);LY(s,sol,pot,1.6,90);s.push(steam(px-4,pb-34,16,0));
  var gl=RP(cx+f*72-14,ky-8,cx+f*72+14,ky+2);LY(s,sol,gl,0);for(var g=0;g<5;g++)s.push([[cx+f*72-12,ky-6+g*2],[cx+f*72+12,ky-6+g*2]]);
  var arm=[[cx-f*40,mt+6],[cx-f*70,mt-4],[cx-f*86,pb-40]];limb(s,sol,arm,2.6,2.2,0,0);
  var body=[[cx-70,ky+12],[cx-70,fy],[cx+70,fy],[cx+70,ky+12]];LY(s,sol,body,0);clipIn(s,[zz(cx+f*30,cx+f*70,ky+12,fy,2.4)],body,[]);s.push(circle(cx,ky+40,12));s.push(circle(cx,ky+40,7));
  var bs=RP(px-24,pb,px+24,fy);LY(s,sol,bs,1.6,f*60);
  room(s,R,fy,sol,pick(R,['tiles','stripes']));return s;});

S('Crevasse on a glacier',['Ladder Across the Blue','Mind the Snow Bridge','Rope Team, Spaced Out','Ice Deeper Than Daylight','Crossing at First Light'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,74,82),ly=gy+RR(R,26,32);
  // the gap: two jagged ice lips with a deep dark slot between, ladder laid across, climber on it, rope back to the belayer
  var gl=RR(R,108,118),gr=RR(R,184,194);var L=[[gl,ly-10]],Rr=[[gr,ly-10]];for(var i=1;i<=7;i++){var y=ly-10+i*(196-ly+10)/7;L.push([gl+i*2.5+RR(R,-5,5),y]);Rr.push([gr-i*2.5+RR(R,-5,5),y]);}
  var gap=L.concat(Rr.slice().reverse());
  var cxF=f>0?gl+28:gr-28;var fig=figure(s,sol,cxF,ly-2,RR(R,42,46),f,0.15);
  var bel=f>0?RR(R,40,60):RR(R,240,260);figure(s,sol,bel,ly+RR(R,30,40),RR(R,46,50),f,0.05);s.push(curve([[cxF-f*4,ly-24],[(cxF+bel)/2,ly+4],[bel+f*4,ly+RR(R,30,40)-26]],6));
  var lad=[];ladder(lad,[gl-14,ly],[gr+14,ly-2],9,9);A(s,lad);
  var deep=[];for(var y2=ly+4;y2<196;y2+=1.8)deep.push([gl-6,y2],[gr+6,y2]);var dz=[],d=1;for(var y3=ly-6;y3<196;y3+=2){if(d>0)dz.push([gl-10,y3],[gr+10,y3]);else dz.push([gr+10,y3],[gl-10,y3]);d=-d;}
  clipIn(s,[dz],gap,[]);LY(s,sol,gap,0);
  // ice walls on each side: strata bands and blue-ice fracture lines, snow cornices on the lips
  var wl=[[4,ly-10]].concat(L).concat([[4,196]]),wr=[[296,ly-10]].concat(Rr).concat([[296,196]]);
  [wl,wr].forEach(function(W,j){var st=[];for(var k=0;k<5;k++){var y=ly+6+k*16;st.push(wave(4,296,y,2,RR(R,30,50),R()*6));}clipIn(s,[serp(st)],W,[]);});
  s.push(bumps(4,gl,ly-10,4,RR(R,12,16)));s.push(bumps(gr,296,ly-10,4,RR(R,12,16)));
  // snowfield and peaks beyond
  var bg=[];bg.push([[4,ly-10],[gl,ly-10]]);bg.push([[gr,ly-10],[296,ly-10]]);for(var y4=gy+6,dd=1;y4<ly-12;y4+=RR(R,6,8),dd=-dd){var w2=wave(4,296,y4,1,RR(R,30,60),R()*6);if(dd<0)w2.reverse();bg.push(w2);}
  bg.push([[4,gy],[296,gy]]);var pk=[[4,gy]],x=4;while(x<296){var ww=RR(R,36,64);pk.push([x+ww*0.5,gy-RR(R,30,56)]);x=Math.min(296,x+ww);pk.push([x,gy-RR(R,8,20)]);}pk.push([296,gy]);bg.push(pk);
  for(var q=1;q<pk.length-1;q+=2){bg.push(hatch([pk[q],pk[q+1],[pk[q][0],pk[q+1][1]]],2.2,f*60)[0]||[]);}
  fin(s,R,bg,sol.concat([gap,wl,wr]),gy-2);return s;});

S('Moraine lake',['Turquoise Under the Peaks','Ten Summits Mirrored','Rock Pile Lookout','Glacier Milk','Still Before the Buses'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,108,116);
  // foreground boulder pile (the moraine) on one side with a few larches
  var mx=150-f*RR(R,70,100);var bl=[];for(var i=0;i<RI(R,6,8);i++){var x=mx+RR(R,-60,60),y=RR(R,168,190),r=RR(R,10,20);bl.push([x,y,r]);}bl.sort(function(a,b){return b[1]-a[1];});
  bl.forEach(function(b){var P=blob([[b[0]-b[2],b[1]],[b[0]-b[2]*0.6,b[1]-b[2]*0.8],[b[0]+b[2]*0.4,b[1]-b[2]],[b[0]+b[2],b[1]-b[2]*0.3],[b[0]+b[2]*0.8,b[1]+b[2]*0.3],[b[0]-b[2]*0.5,b[1]+b[2]*0.4]],3);LY(s,sol,P,0);topH(s,P,b[1]-b[2]*0.2,1.8,f*60);});
  var ly=RR(R,150,158);for(var t=0;t<3;t++){var tx=150+f*RR(R,40,130);pineT(s,tx,ly+RR(R,0,20),RR(R,1.3,1.8),2.2);}
  // lake shore and water with faint reflections of the peaks
  var shore=[[4,wy]];for(var x=4;x<=296;x+=8)shore.push([x,wy+Math.sin(x/37)*2]);
  var refl=[];for(var y=wy+6;y<RR(R,150,160);y+=RR(R,4.5,5.5)){var w=wave(4,296,y,0.7,RR(R,16,26),R()*6);refl.push(w);}
  behind(s,[serp(refl)],sol);
  // the ten peaks: jagged ridgeline with snow gullies and shadow sides, a glacier tongue
  var pk=[[4,wy]],x2=4,pts=[];while(x2<296){var w2=RR(R,22,34);var top=[x2+w2*RR(R,0.3,0.7),wy-RR(R,40,84)];pk.push(top);pts.push(top);x2=Math.min(296,x2+w2);pk.push([x2,wy-RR(R,20,36)]);}pk.push([296,wy]);
  var ridge=poly(pk);s.push(pk);var sh=[];pts.forEach(function(t2,i){var nb=pk[pk.indexOf(t2)+1];sh.push([t2,nb,[t2[0]+f*4,wy]]);});sh.forEach(function(P){A(s,hatch(P,2.2,f*65));});
  for(var g=0;g<pts.length;g+=2){var p=pts[g];s.push([p,[p[0]-f*3,p[1]+12],[p[0]+f*2,p[1]+22],[p[0]-f*2,p[1]+34]]);}
  behind(s,[[[4,wy],[296,wy]]],[]);sky(s,R,wy-40,sol.concat([pk]));return s;});

S('Rotary card index',['Every Number I Know','Spin to M','Desk of a Busy Office','Tabs from A to Z','Names on a Wheel'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),cx=RR(R,136,164),r=RR(R,42,48),cy=ty-r-14;
  // the fan of cards standing round the drum, tabs sticking up, one card pulled half out
  var nc=RI(R,15,19);var crd=[];for(var i=0;i<nc;i++){var a=-PI*0.95+i*PI*0.9/(nc-1),x=cx+Math.cos(a)*r*0.15,y=cy+Math.sin(a)*4;var tx=cx+Math.cos(a)*r*1.0,tyy=cy+Math.sin(a)*r*0.9;
    var c=[[x-20,y+8],[tx-20,tyy],[tx+20,tyy],[x+20,y+8]];crd.push(c);}
  var pu=crd[Math.floor(nc/2)];var pull=pu.map(function(p){return [p[0],p[1]-18];});LY(s,sol,[[pull[1][0]+4,pull[1][1]],[pull[1][0]+4,pull[1][1]-6],[pull[1][0]+14,pull[1][1]-6],[pull[1][0]+14,pull[1][1]]],0);LY(s,sol,pull,0);s.push(rows(pull[1][0]+4,pull[2][0]-4,pull[1][1]+5,pull[1][1]+15,3.4));
  for(var j=crd.length-1;j>=0;j--){var c=crd[j];if(j%3===0)LY(s,sol,[[c[1][0]+(j%2?4:22),c[1][1]],[c[1][0]+(j%2?4:22),c[1][1]-5],[c[1][0]+(j%2?14:32),c[1][1]-5],[c[1][0]+(j%2?14:32),c[1][1]]],0);LY(s,sol,c,0);}
  // the knobs, axle and the cradle stand
  [-1,1].forEach(function(d){LY(s,sol,EP(cx+d*(28),cy+8,6,9),1,0);});LY(s,sol,RP(cx-26,cy+4,cx+26,cy+12),1.2,0);
  var st=[[cx-34,cy+8],[cx-42,ty],[cx+42,ty],[cx+34,cy+8]];LY(s,sol,st,0);clipIn(s,[zz(cx+f*4,cx+f*42,cy+8,ty,2)],st,[]);LY(s,sol,EP(cx,ty,48,5),0);
  // desk telephone with a coiled cord, a pencil cup, a blotter
  var px=cx+f*RR(R,86,100);var ph=[[px-24,ty],[px-20,ty-22],[px+20,ty-22],[px+24,ty]];var hs=[[px-26,ty-24],[px-22,ty-32],[px+22,ty-32],[px+26,ty-24]];LY(s,sol,EP(px-22,ty-30,6,4),0);LY(s,sol,EP(px+22,ty-30,6,4),0);LY(s,sol,hs,1.2,0);LY(s,sol,ph,0);s.push(circle(px,ty-12,7));s.push(circle(px,ty-12,3));
  var cord=[];for(var k=0;k<14;k++){var x=px-f*(26+k*4),y=ty+4+Math.sin(k)*2;A(cord,arc(x,y,2.5,3,0,TAU));}s.push(cord);
  var pc=cx-f*RR(R,84,96);LY(s,sol,[[pc-2,ty-30],[pc+6,ty-42],[pc+9,ty-40],[pc+2,ty-28]],0);LY(s,sol,[[pc-9,ty-40],[pc-12,ty-30]].concat([[pc-10,ty-28],[pc-7,ty-38]]),0);cylS(s,sol,pc,ty,11,26,1.4,90);
  var bl=[[4,ty+2]];onT(s,R,ty+4,sol);return s;});

// ---- batch 32 chunk C: animals, birds, fish, plants ----
// spruce twig: a slightly drooping stem with comb needles both sides
function spruceTwig(s,sol,pts,nl){var c=curve(pts,6);var t=tube(c,function(u){return 2.2-u*1.2;});LY(s,sol,t.P,0);var up=[],dn=[];for(var i=1;i<c.length-1;i+=2){var p=c[i],q=c[i+1],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
  up.push(p,[p[0]+nx*nl+dx/l*3,p[1]+ny*nl+dy/l*3]);dn.push(p,[p[0]-nx*nl+dx/l*3,p[1]-ny*nl+dy/l*3]);}s.push(up);s.push(dn);return t.P;}
// marbled heart leaf, filled from a centre vein
function heartBig(s,sol,cx,cy,r,a,g){var P=heartP(0,0,r).map(function(p){return [p[0],-p[1]];});P=rot(P.map(function(p){return [cx+p[0],cy+p[1]];}),cx,cy,a);LY(s,sol,P,0);var c=[cx,cy];var v=rot([[cx,cy-r*0.6],[cx,cy+r*0.9]],cx,cy,a);s.push(v);
  var m=heartP(cx,cy+r*0.1,r*0.6);m=rot(m.map(function(p){return [p[0],2*cy-p[1]+r*0.2];}),cx,cy,a);s.push(m);if(g)clipIn(s,[zz(cx-r*1.2,cx+r*1.2,cy-r,cy+r,g)],P,[m]);return P;}

S('Snow monkeys in a hot spring',['Steam to the Eyebrows','Warm Water, Cold Ears','Jigokudani in January','Three in the Pool','Snow on Their Caps'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,118,124),n=RI(R,3,4);
  // monkeys sitting chin-deep in the pool: round furry heads with bare faces, snow on the crowns
  var xs=[];for(var i=0;i<n;i++)xs.push(54+i*(192/(n-1))+RR(R,-8,8));
  xs.forEach(function(x,i){var big=i===1||i===n-2,r=big?RR(R,24,28):RR(R,18,22),y=wy+(i%2?6:-2)+r*0.2;
    var face=blob([[x-r*0.5,y-r*0.2],[x,y-r*0.45],[x+r*0.5,y-r*0.2],[x+r*0.45,y+r*0.4],[x,y+r*0.6],[x-r*0.45,y+r*0.4]],4);
    s.push(EP(x-r*0.2,y,2,2));s.push(EP(x+r*0.2,y,2,2));s.push([[x-r*0.08,y+r*0.25],[x+r*0.08,y+r*0.25]]);s.push(arc(x,y+r*0.25,r*0.2,r*0.12,0.2,PI-0.2));LY(s,sol,face,0);
    var snow=[[x-r*0.7,y-r*0.7]].concat(arc(x,y-r*0.7,r*0.7,r*0.3,PI,TAU).slice(1));LY(s,sol,snow,0);
    var head=EP(x,y,r,r*0.95);LY(s,sol,head,0);var fur=[];for(var k=0;k<14;k++){var a=PI*0.85+k*PI*1.3/13,p=[x+r*Math.cos(a),y+r*0.95*Math.sin(a)];fur.push(p,[x+(r+3.5)*Math.cos(a+0.05),y+(r+3.5)*0.95*Math.sin(a+0.05)]);}s.push(fur);
    s.push(arc(x,y,r*0.8,r*0.75,PI*0.1,PI*0.9));s.push(arc(x,y+2,r*0.62,r*0.6,PI*0.15,PI*0.85));
    var sh=[[x-r*1.4,wy+r*0.9],[x-r*1.2,y+r*0.6],[x+r*1.2,y+r*0.6],[x+r*1.4,wy+r*0.9]];LY(s,sol,sh,0);
    if(i===0)s.push(steam(x+r,y-r*1.2,24,1));});
  // steam curls, the pool with ripples, rocks and snowy banks, trees on the slope
  var bg=[];bg.push(waterS(R,4,296,wy+4,170,RR(R,5,6),1));var rk=[];for(var j=0;j<RI(R,6,8);j++){var x2=RR(R,10,290),y2=RR(R,172,190);rk.push(blob([[x2-14,y2],[x2-6,y2-8],[x2+10,y2-7],[x2+16,y2+2],[x2+4,y2+6],[x2-10,y2+5]],3));}
  rk.forEach(function(P){bg.push(poly(P));bg.push(arc(P[0][0]+14,P[0][1],10,4,PI,TAU));});bg.push(wave(4,296,170,2,40,0));
  bg.push([[4,wy],[296,wy]]);for(var t=0;t<RI(R,4,6);t++)pineT(bg,RR(R,10,290),wy-RR(R,4,30),RR(R,1,1.5),2.2);var hl=[[4,wy-40]];for(var x3=4;x3<=296;x3+=8)hl.push([x3,wy-40+Math.sin(x3/40)*10]);bg.push(hl);
  fin(s,R,bg,sol,wy-44);return s;});

S('Klipspringer on a boulder',['Tiptoe on Granite','Four Hooves, One Point','Kopje Lookout','Rock Jumper','Ears to the Wind'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,108,114),cx=RR(R,140,160);
  // small stocky antelope standing on hoof-tips on a rounded boulder top, short spike horns, big ears
  var o={cx:cx,gy:gy,L:RR(R,62,68),H:RR(R,34,38),leg:RR(R,24,28),f:f,nl:RR(R,14,18),nu:0.9,hl:20,hh:16,lw:3.4,g:0,ear:0.35,bodyG:0};
  var q=Q4(s,sol,R,o);clipIn(s,[serp(hatch(q.body,RR(R,2,2.4),f*60))],q.body,[]);
  var hb=[q.hd[0]-f*q.hl*0.05,q.hd[1]-q.hh*0.45];s.push([hb,[hb[0]-f*2,hb[1]-14]]);s.push([[hb[0]+f*3,hb[1]],[hb[0]+f*1,hb[1]-13]]);
  s.push(EP(q.hd[0]+f*q.hl*0.55,q.hd[1]-1,2.2,1.6));
  // the boulder pile, cracked and hatched, a fig clinging to it; the plain far below
  var B=blob([[cx-110,196],[cx-96,gy+30],[cx-50,gy+4],[cx,gy-1],[cx+50,gy+4],[cx+96,gy+34],[cx+116,196]],6);LY(s,sol,B,0);
  clipIn(s,[serp(hatch(B,RR(R,3,3.6),f*30))],B,[]);s.push(curve([[cx-30,gy+20],[cx-20,gy+50],[cx-36,gy+80]],4));s.push(curve([[cx+40,gy+30],[cx+30,gy+60]],4));
  var fx=cx+f*RR(R,70,90),fb=gy+40;bush(s,sol,R,fx,fb,20,30,2.2);
  var bg=[];var hz=RR(R,140,150);bg.push([[4,hz],[296,hz]]);for(var y=hz+6,d=1;y<196;y+=RR(R,5,7),d=-d)bg.push(d>0?[[4,y],[296,y]]:[[296,y],[4,y]]);
  acacia(bg,f>0?RR(R,20,50):RR(R,250,280),hz-2,RR(R,8,11));hills(bg,R,hz-2,RR(R,14,24),4);fin(s,R,bg,sol.concat([B]),hz-3);return s;});

S('Wisent in a forest',['Last of the Forest Bison','Białowieża Morning','Hump and Beard','Snow on the Shoulders','Old Bull in the Oaks'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,168,174),cx=RR(R,140,160);
  // massive humped body, head held low with a beard, short curved horns, shaggy front, slimmer hind
  var hx=cx+f*RR(R,70,76),hy=gy-RR(R,56,62);
  var horn=[[hx-f*4,hy-16],[hx+f*6,hy-28],[hx+f*12,hy-30],[hx+f*8,hy-24],[hx+f*2,hy-14]];LY(s,sol,horn,0);
  var head=blob([[hx-f*14,hy-18],[hx+f*8,hy-20],[hx+f*18,hy-4],[hx+f*20,hy+16],[hx+f*10,hy+24],[hx-f*6,hy+14],[hx-f*14,hy-2]],5);s.push(EP(hx+f*8,hy-4,2.2,2));s.push([[hx+f*16,hy+14],[hx+f*12,hy+18]]);LY(s,sol,head,0);
  var beard=[[hx-f*8,hy+12],[hx-f*2,hy+30],[hx+f*2,hy+20],[hx+f*6,hy+30],[hx+f*8,hy+18]];LY(s,sol,beard,0);clipIn(s,[zz(hx-f*14,hx+f*20,hy-20,hy+30,1.8)],head,[]);
  var legs=[[cx+f*44,4.4],[cx+f*30,4.6],[cx-f*42,3.8],[cx-f*52,3.6]];legs.forEach(function(l,i){var top=gy-RR(R,40,48);var P=limb(s,sol,[[l[0],top],[l[0]+f*(i<2?2:-3),gy-18],[l[0],gy-2]],l[1]*1.6,l[1],i%2?0:1.6,90);s.push([[l[0]-5,gy],[l[0]+6,gy]]);});
  var body=blob([[cx-f*60,gy-62],[cx-f*30,gy-74],[cx+f*14,gy-96],[cx+f*46,gy-92],[cx+f*66,gy-70],[cx+f*60,gy-40],[cx+f*20,gy-34],[cx-f*30,gy-36],[cx-f*62,gy-44]],6);LY(s,sol,body,0);
  var front=body.filter(function(p){return (p[0]-cx)*f>4;});clipIn(s,[zz(cx,cx+f*80,gy-100,gy-30,2.4)],body,[]);clipIn(s,[serp(hatch(RP(cx-f*70,gy-100,cx,gy-30),3.4,f*80))],body,[]);
  var tail=curve([[cx-f*60,gy-60],[cx-f*68,gy-46],[cx-f*66,gy-30]],4);s.push(tail);
  // oak forest: thick trunks, leaf-litter floor, a fallen branch
  var bg=[];forestBG(s,R,bg,sol,gy);return s;});

S('Tamandua',['Ant Hunter in the Branches','Waistcoat of Black','Tongue First','Prehensile Grip','Termite Night Shift'],function(R){
  var s=[],sol=[],f=sgn(R);
  // a lesser anteater climbing a sloping branch: long snout, black vest, gripping tail wrapped round
  var b0=[4,RR(R,150,160)],b1=[296,RR(R,74,90)];if(f<0){var t0=b0;b0=[4,b1[1]];b1=[296,t0[1]];}var bx=function(x){return b0[1]+(b1[1]-b0[1])*(x-4)/292;};
  var cx=150,cy=bx(150)-26,dirx=f;var ang=Math.atan2(b1[1]-b0[1],292);
  var body=rot(blob([[cx-40,cy+6],[cx-28,cy-14],[cx+10,cy-18],[cx+36,cy-10],[cx+44,cy+6],[cx+20,cy+16],[cx-24,cy+16]],6),cx,cy,ang);
  var hd=rot([[cx+40,cy-12]],cx,cy,ang)[0];var snout=rot(blob([[cx+36,cy-16],[cx+56,cy-14],[cx+84,cy-6],[cx+86,cy-2],[cx+56,cy+2],[cx+40,cy+4]],4),cx,cy,ang);
  var ear=rot([[cx+40,cy-16],[cx+38,cy-26],[cx+46,cy-18]],cx,cy,ang);LY(s,sol,ear,0);var eye=rot([[cx+52,cy-8]],cx,cy,ang)[0];s.push(EP(eye[0],eye[1],2,2));LY(s,sol,snout,0);
  var vest=rot([[cx-30,cy-12],[cx+10,cy-18],[cx+30,cy-12],[cx+20,cy+2],[cx-10,cy+4],[cx-36,cy+8]],cx,cy,ang);
  var lg=[[cx+26,cy+12],[cx+14,cy+14],[cx-18,cy+14],[cx-30,cy+12]];lg.forEach(function(p,i){var a=rot([p],cx,cy,ang)[0],ft=[a[0]+(i%2?4:-2),bx(a[0]+(i%2?4:-2))-1];limb(s,sol,[a,lerp(a,ft,0.5),ft],5,3.4,i<2?0:1.4,90);s.push([[ft[0]-4,ft[1]+2],[ft[0],ft[1]-1],[ft[0]+4,ft[1]+2]]);});
  LY(s,sol,body,0);HX(s,[vest],1.5,60);s.push(poly(vest));
  var tb=rot([[cx-38,cy+4]],cx,cy,ang)[0];var tl=curve([tb,[tb[0]-24,tb[1]+10],[tb[0]-30,bx(tb[0]-30)+8],[tb[0]-20,bx(tb[0]-20)+10],[tb[0]-16,bx(tb[0]-16)-2]],6);var T=tube(tl,function(u){return 5-u*3;});LY(s,sol,T.P,0);A(s,bands(T,5));
  // the branch, a termite nest on it, leaves and vines, a rainforest of hatching
  var br=[[4,b0[1]-6],[296,b1[1]-6],[296,b1[1]+8],[4,b0[1]+8]];LY(s,sol,br,0);clipIn(s,[waterS(R,4,296,Math.min(b0[1],b1[1])-8,Math.max(b0[1],b1[1])+10,2.4,0.6)],br,[]);
  var nx=150+RR(R,60,100)*(R()<0.5?-1:1),ny=bx(nx);var nest=blob([[nx-22,ny+6],[nx-26,ny+30],[nx,ny+44],[nx+24,ny+30],[nx+20,ny+6]],4);LY(s,sol,nest,0);clipIn(s,[scallopRows(nx-30,nx+30,ny+8,ny+46,8,4)],nest,[]);
  var bg=[];for(var i=0;i<RI(R,3,4);i++){var x=RR(R,20,280);bg.push([[x,4],[x+RR(R,-10,10),196]]);bg.push([[x+10,4],[x+10+RR(R,-10,10),196]]);}
  for(var v=0;v<RI(R,4,6);v++){var vx=RR(R,10,290);bg.push(curve([[vx,4],[vx+RR(R,-20,20),60],[vx+RR(R,-20,20),120]],5));for(var k=0;k<4;k++){var py=20+k*24,px=vx+RR(R,-8,8);bg.push(poly(lens([px,py],[px+RR(R,-16,16),py+12],4)));}}
  A(bg,hatch(RP(4,4,296,196),RR(R,6.5,7.5),RR(R,70,80)));behind(s,bg,sol);return s;});

S('Sugar glider',['Membrane Spread','Leap Between Gums','Night Flight, Short','Pocket Possum','Kite with Whiskers'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,130,170),cy=RR(R,80,92);
  // gliding toward us: square membrane stretched wrist to ankle, big dark eyes, stripe down the head, long fluffy tail
  var w=RR(R,58,64),h=RR(R,44,50);var hd=[cx,cy-h*0.55];
  var ears=[[hd[0]-12,hd[1]-6],[hd[0]-18,hd[1]-20],[hd[0]-6,hd[1]-12]];var ears2=ears.map(function(p){return [2*hd[0]-p[0],p[1]];});LY(s,sol,ears,0);LY(s,sol,ears2,0);
  [-1,1].forEach(function(d){var e=[hd[0]+d*7,hd[1]];LY(s,sol,EP(e[0],e[1],4.5,5),0);H(s,EP(e[0],e[1],3.2,3.6),0.8,0);});s.push([[hd[0],hd[1]-14],[hd[0],hd[1]+8]]);s.push(EP(hd[0],hd[1]+10,2,1.5));
  for(var k=0;k<3;k++){s.push([[hd[0]-4,hd[1]+8],[hd[0]-18,hd[1]+5+k*3]]);s.push([[hd[0]+4,hd[1]+8],[hd[0]+18,hd[1]+5+k*3]]);}
  var head=EP(hd[0],hd[1],16,15);LY(s,sol,head,0);
  var paws=[[cx-w,cy-h*0.35],[cx+w,cy-h*0.35],[cx+w*0.85,cy+h*0.55],[cx-w*0.85,cy+h*0.55]];paws.forEach(function(p){s.push([[p[0]-3,p[1]-3],[p[0],p[1]],[p[0]+3,p[1]-3]]);});
  var mem=[paws[0]].concat(quad(paws[0],[cx,cy-h*0.25],paws[1],12).slice(1)).concat(quad(paws[1],[cx+w*0.8,cy+h*0.1],paws[2],10).slice(1)).concat(quad(paws[2],[cx,cy+h*0.35],paws[3],12).slice(1)).concat(quad(paws[3],[cx-w*0.8,cy+h*0.1],paws[0],10).slice(1));
  var bodyS=EP(cx,cy+2,18,h*0.5);s.push(poly(bodyS));s.push([[cx,cy-h*0.4],[cx,cy+h*0.5]]);LY(s,sol,mem,0);clipIn(s,[serp(hatch(mem,RR(R,2.4,2.8),f*30))],mem,[bodyS]);
  var tl=curve([[cx,cy+h*0.5],[cx+f*10,cy+h*0.9],[cx+f*4,cy+h*1.3],[cx-f*10,cy+h*1.6]],6);var T=tube(tl,function(u){return 6-u*2;});LY(s,sol,T.P,0);s.push(fringe?[]:[]);
  // eucalyptus trunks it leapt from and lands on, hanging leaves, a night sky with hatch lines
  var bg=[];[[RR(R,10,24),18],[RR(R,272,288),16]].forEach(function(t){bg.push([[t[0]-t[1]/2,4],[t[0]-t[1]/2,196]]);bg.push([[t[0]+t[1]/2,4],[t[0]+t[1]/2,196]]);for(var y=20;y<196;y+=RR(R,20,30))bg.push(arc(t[0],y,t[1]/2,4,0,PI));});
  for(var l=0;l<RI(R,6,8);l++){var lx=RR(R,30,270),ly=RR(R,4,24);var stem=[[lx,4],[lx+RR(R,-6,6),ly]];bg.push(stem);bg.push(poly(lens(stem[1],[stem[1][0]+RR(R,-6,6),stem[1][1]+RR(R,20,28)],3.5)));}
  A(bg,hatch(RP(4,4,296,196),RR(R,4.5,5.5),RR(R,-15,15)));behind(s,bg,sol);return s;});

S('Goldcrest on a spruce twig',['Smallest in the Wood','Gold Stripe, Black Edge','Five Grams of Bird','Needle Picker','Winter Flock Scout'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),b=RR(R,118,126),sz=RR(R,26,30);
  // big close-up of the tiny bird: round body, crest stripe, eye ring, wing bars, perched on a needle-combed twig
  var body=birdS(s,sol,R,cx,b,sz,f,{bill:0.1,bl:0.3,wg:sz*0.16});
  var hc=[cx+f*sz*0.95,b-sz*1.2-sz*0.75];var cr=[[hc[0]-f*sz*0.35,hc[1]-sz*0.32],[hc[0]+f*sz*0.3,hc[1]-sz*0.42]];var crest=tube(curve([cr[0],lerp(cr[0],cr[1],0.5),cr[1]],5),function(){return 2.4;}).P;s.push(poly(crest));
  s.push(arc(hc[0],hc[1]-sz*0.28,sz*0.4,sz*0.16,PI*1.1,PI*1.9));
  var wb=[];for(var k=0;k<2;k++){var y=b-sz*1.15+k*4;wb.push([[cx-f*sz*0.1,y],[cx-f*sz*0.9,y+2]]);}A(s,wb);
  spruceTwig(s,sol,[[cx-f*150,b+RR(R,8,14)],[cx-f*40,b+2],[cx+f*40,b-2],[cx+f*130,b+RR(R,10,20)]],RR(R,7,9));
  spruceTwig(s,sol,[[cx+f*10,b+1],[cx+f*30,b+30],[cx+f*50,b+56]],6);
  // background: a darker spruce bough and a cone, out of focus hatching
  var bg=[];var bt=[[4,RR(R,30,40)],[296,RR(R,40,60)]];bg.push(bt);for(var x=10;x<296;x+=6){var y=bt[0][1]+(bt[1][1]-bt[0][1])*(x-4)/292;bg.push([[x,y],[x+4,y+10]]);bg.push([[x,y],[x+4,y-10]]);}
  var cn=[f>0?RR(R,40,70):RR(R,230,260),RR(R,140,160)];var cone=EP(cn[0],cn[1],10,22);bg.push(poly(cone));bg.push(scallopRows(cn[0]-10,cn[0]+10,cn[1]-18,cn[1]+18,6,4));
  A(bg,hatch(RP(4,4,296,196),RR(R,5,6),RR(R,30,50)*f));behind(s,bg,sol.concat([cone]));return s;});

S('Hawfinch',['Cherry-Stone Cracker','Bill Like a Vice','Hornbeam Seeds','Shy in the Canopy','Steel-Blue Wings'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),b=RR(R,122,130),sz=RR(R,28,32);
  // the thick conical bill is the point: big head, black bib, pale wing bar, short tail
  var body=birdS(s,sol,R,cx,b,sz,f,{bill:0.25,bl:0.75,wg:sz*0.18});
  var hc=[cx+f*sz*0.95,b-sz*1.2-sz*0.75];var bill=[[hc[0]+f*sz*0.35,hc[1]-sz*0.2],[hc[0]+f*sz*1.15,hc[1]+sz*0.1],[hc[0]+f*sz*0.35,hc[1]+sz*0.35]];LY(s,sol,bill,1,f*60);
  var bib=EP(hc[0]+f*sz*0.35,hc[1]+sz*0.38,sz*0.16,sz*0.12);H(s,bib,0.8,0);s.push(poly(bib));
  s.push([[cx-f*sz*0.2,b-sz*1.25],[cx-f*sz*1.1,b-sz*1.1]]);
  // perched on a cherry twig with fruit and stones, leaves, hornbeam seed wings hanging
  var tw=[[cx-f*140,b+RR(R,6,12)],[cx-f*30,b+1],[cx+f*60,b-4],[cx+f*140,b-RR(R,10,20)]];var T=tube(curve(tw,6),function(u){return 4-u*2;});LY(s,sol,T.P,0);clipIn(s,[hatch(T.P,1.6,0)[0]?serp(hatch(T.P,1.6,0)):[]],T.P,[]);
  for(var c=0;c<3;c++){var px=cx+f*(60+c*20),py=b-4-c*3;var st=[[px,py],[px+f*4,py+18+c*4]];s.push(st);fruit(s,sol,st[1][0],st[1][1]+7,7,7,1.3,f);}
  for(var l=0;l<3;l++){var lp=[cx-f*(60+l*26),b+4];leafB(s,sol,lp,[lp[0]-f*14,lp[1]+RR(R,16,26)],6);}
  var bg=[];for(var h=0;h<RI(R,3,5);h++){var hx=RR(R,20,280),hy=RR(R,14,50);bg.push([[hx,4],[hx,hy]]);bg.push(poly(lens([hx,hy],[hx+RR(R,-4,4),hy+22],6)));}
  A(bg,hatch(RP(4,4,296,196),RR(R,5,6),RR(R,-60,-40)*f));behind(s,bg,sol);return s;});

S('Eider ducks on a swell',['Down from the North','Cooing on the Water','Drake and Duck','Sea Ducks Riding Out','Rafted in the Bay'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,108,116);
  // a drake (black-and-white, wedge head) and a brown barred duck riding the waves, low in the water
  function duck(x,y,sz,drake,d){var bd=blob([[x-d*sz*1.6,y],[x-d*sz*1.4,y-sz*0.6],[x,y-sz*0.75],[x+d*sz*1.2,y-sz*0.6],[x+d*sz*1.4,y-sz*0.1],[x+d*sz*1.1,y+sz*0.25],[x-d*sz*1.2,y+sz*0.25]],5);
    var hd=[x+d*sz*1.05,y-sz*1.25];var head=blob([[hd[0]-d*sz*0.45,hd[1]+sz*0.1],[hd[0]-d*sz*0.3,hd[1]-sz*0.4],[hd[0]+d*sz*0.25,hd[1]-sz*0.35],[hd[0]+d*sz*0.95,hd[1]+sz*0.25],[hd[0]+d*sz*0.25,hd[1]+sz*0.35],[hd[0]-d*sz*0.15,hd[1]+sz*0.55]],4);
    var neck=[[hd[0]-d*sz*0.35,hd[1]+sz*0.3],[x+d*sz*0.6,y-sz*0.55],[x+d*sz*1.25,y-sz*0.5],[hd[0]+d*sz*0.2,hd[1]+sz*0.35]];
    s.push(EP(hd[0]+d*sz*0.08,hd[1]-sz*0.05,1.8,1.8));s.push([[hd[0]+d*sz*0.3,hd[1]+sz*0.1],[hd[0]+d*sz*0.95,hd[1]+sz*0.25]]);LY(s,sol,head,0);
    if(drake){var cap=head.filter(function(p){return p[1]<hd[1]-sz*0.1;});H(s,cap,1.2,0);}else clipIn(s,[serp(hatch(head,1.8,30))],head,[]);
    LY(s,sol,neck,0);LY(s,sol,bd,0);
    if(drake){clipIn(s,[rows(x-sz*2,x+sz*2,y-sz*0.05,y+sz*0.3,1.5),rows(x-d*sz*1.7,x-d*sz*1.0,y-sz*0.7,y,1.5)],bd,[]);s.push(curve([[x+d*sz*1.2,y-sz*0.3],[x,y-sz*0.1],[x-d*sz*1.4,y-sz*0.2]],4));}else{clipIn(s,[serp(hatch(bd,2.2,d*20)),zz(x-sz*1.6,x+sz*1.4,y-sz,y+sz,6)],bd,[]);}
    var w=wave(x-sz*1.9,x+sz*1.7,y+sz*0.2,1.4,10,0);s.push(w);return bd;}
  var x1=150-f*RR(R,40,56),x2=150+f*RR(R,50,66);duck(x1,wy+RR(R,40,48),RR(R,26,30),true,f);duck(x2,wy+RR(R,22,28),RR(R,20,23),false,f);
  // the swell: long wave rows, a breaking crest, a rocky skerry with weed, low coast
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,6,7),2.2));
  var sx=f>0?RR(R,230,262):RR(R,38,70);var sk=blob([[sx-30,wy+8],[sx-20,wy-8],[sx,wy-14],[sx+24,wy-6],[sx+34,wy+8]],4);bg.push(poly(sk));A(bg,hatch(sk,2,40));
  var cst=[[4,wy-6]];for(var x=4;x<=296;x+=10)cst.push([x,wy-6-Math.abs(Math.sin(x/50))*14]);cst.push([296,wy]);bg.push(cst);
  fin(s,R,bg,sol.concat([sk]),wy-24);return s;});

S('Woodcock in leaf litter',['Hidden in Plain Brown','Eye Set High','Bill Down, Listening','Bars of Oak Leaf','Roding at Dusk'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,130,150),gy=RR(R,150,156),sz=RR(R,38,42);
  // plump camouflaged wader, very long straight bill, eye set far back on the head, barred crown
  var hd=[cx+f*sz*1.0,gy-sz*1.6];var bill=[[hd[0]+f*sz*0.4,hd[1]-2],[hd[0]+f*sz*2.4,hd[1]+sz*0.5],[hd[0]+f*sz*0.4,hd[1]+4]];LY(s,sol,bill,0);
  var head=EP(hd[0],hd[1],sz*0.5,sz*0.46);s.push(EP(hd[0]-f*sz*0.12,hd[1]-sz*0.08,2.6,2.6));var crown=[];for(var k=0;k<3;k++)crown.push(arc(hd[0],hd[1],sz*0.5,sz*0.46,PI*1.15+k*0.18,PI*1.25+k*0.18));A(s,crown);
  for(var k2=0;k2<3;k2++){var x=hd[0]-f*sz*(0.25+k2*0.12);s.push([[x,hd[1]-sz*0.44],[x,hd[1]-sz*0.1]]);}LY(s,sol,head,0);
  var body=blob([[cx+f*sz*0.9,gy-sz*1.25],[cx+f*sz*0.2,gy-sz*1.55],[cx-f*sz*1.1,gy-sz*1.3],[cx-f*sz*1.8,gy-sz*0.95],[cx-f*sz*1.2,gy-sz*0.45],[cx+f*sz*0.1,gy-sz*0.3],[cx+f*sz*0.95,gy-sz*0.7]],6);LY(s,sol,body,0);
  bars(s,body,R,4.2,f*-10);s.push(curve([[cx+f*sz*0.6,gy-sz*1.2],[cx-f*sz*0.4,gy-sz*1.0],[cx-f*sz*1.5,gy-sz*0.95]],5));
  [[0.2],[-0.2]].forEach(function(q){var x=cx+f*sz*q[0];s.push([[x,gy-sz*0.35],[x+f*2,gy],[x+f*8,gy]]);});
  // leaf litter: overlapping oak and beech leaves, twigs, a bracken frond, tree bases behind
  var bg=[];for(var i=0;i<RI(R,18,24);i++){var lx=RR(R,10,290),ly=RR(R,gy-6,192),a=RR(R,0,TAU),L=RR(R,14,22);var e=[lx+Math.cos(a)*L,ly+Math.sin(a)*L*0.5];var LL=lens([lx,ly],e,L*0.28);bg.push(poly(LL));bg.push([[lx,ly],e]);if(i%2)A(bg,hatch(LL,1.6,a*57));}
  bg.push(fern([f>0?RR(R,20,50):RR(R,250,280),gy+6],0,[f>0?RR(R,60,90):RR(R,210,240),gy-70],10));bg.push([[4,gy-4],[296,gy-4]]);
  var tb=[];for(var t=0;t<RI(R,3,4);t++){var tx=RR(R,10,290),tw=RR(R,16,26);tb.push([[tx,gy-4],[tx+2,4]]);tb.push([[tx+tw,gy-4],[tx+tw-2,4]]);A(tb,hatch(RP(tx,4,tx+tw*0.4,gy-4),2.4,90));}
  behind(s,bg,sol);behind(s,tb,sol);behind(s,[rows(4,296,gy+2,194,RR(R,4,5))],sol.concat(bg.filter(function(b){return b.length>8;})));behind(s,hatch(RP(4,4,296,gy-4),RR(R,6,7),RR(R,30,50)*f),sol.concat(tb.length?[]:[]));return s;});

S('Little owl on a wall',['Frowning at Noon','Fence-Post Philosopher','Yellow Eyes, White Brows','Bobbing When Bothered','Farmyard Mouser'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),wy=RR(R,128,134),sz=RR(R,38,42);
  // squat, flat-headed owl: fierce white brows over big yellow eyes, spotted crown, streaked breast
  var hy=wy-sz*1.55;[-1,1].forEach(function(d){var e=[cx+d*sz*0.28,hy+2];LY(s,sol,EP(e[0],e[1],sz*0.17,sz*0.17),0);H(s,EP(e[0],e[1],sz*0.08,sz*0.08),0.8,0);s.push(arc(e[0],e[1],sz*0.24,sz*0.24,d<0?PI*1.05:PI*1.25,d<0?PI*1.75:PI*1.95));});
  s.push([[cx-sz*0.08,hy+8],[cx,hy+16],[cx+sz*0.08,hy+8]]);s.push([[cx-sz*0.5,hy-sz*0.24],[cx-sz*0.05,hy-6],[cx,hy-4],[cx+sz*0.05,hy-6],[cx+sz*0.5,hy-sz*0.24]]);
  var head=blob([[cx-sz*0.62,hy+sz*0.3],[cx-sz*0.6,hy-sz*0.25],[cx,hy-sz*0.42],[cx+sz*0.6,hy-sz*0.25],[cx+sz*0.62,hy+sz*0.3],[cx,hy+sz*0.45]],5);var sp=[];for(var k=0;k<9;k++){var a=PI*1.1+k*0.1;sp.push(EP(cx+Math.cos(a)*sz*0.45,hy-sz*0.05+Math.sin(a)*sz*0.32,1.6,1.4).concat([[cx+Math.cos(a)*sz*0.45+1.6,hy-sz*0.05+Math.sin(a)*sz*0.32]]));}
  behind(s,sp,sol);LY(s,sol,head,0);
  var body=blob([[cx-sz*0.6,hy+sz*0.3],[cx-sz*0.75,wy-sz*0.5],[cx-sz*0.5,wy-2],[cx+sz*0.5,wy-2],[cx+sz*0.75,wy-sz*0.5],[cx+sz*0.6,hy+sz*0.3]],6);
  var st=[];for(var j=0;j<8;j++){var x=cx-sz*0.4+j*sz*0.11,y0=hy+sz*0.6+(j%2)*5;st.push([[x,y0],[x+1,y0+8]]);st.push([[x+1,y0+14],[x+2,y0+22]]);}A(s,st);
  var wing=[[cx+f*sz*0.6,hy+sz*0.4],[cx+f*sz*0.8,wy-sz*0.5],[cx+f*sz*0.55,wy-4],[cx+f*sz*0.3,wy-sz*0.4]];LY(s,sol,wing,0);var ws=[];for(var w=0;w<4;w++)ws.push(EP(cx+f*sz*0.6,hy+sz*0.7+w*7,1.6,1.4).concat([[cx+f*sz*0.6+1.6,hy+sz*0.7+w*7]]));A(s,ws);
  LY(s,sol,body,0);clipIn(s,[rows(cx-sz,cx+sz,wy-sz*0.45,wy-3,2.2)],body,[]);[-1,1].forEach(function(d){s.push([[cx+d*sz*0.2,wy-2],[cx+d*sz*0.15,wy+4]]);s.push([[cx+d*sz*0.3,wy-2],[cx+d*sz*0.32,wy+4]]);});
  // the drystone wall it sits on, a gatepost, field and a barn roofline beyond
  var wl=RP(4,wy,296,RR(R,176,182));LY(s,sol,wl,0);wall(s,R,4,296,wl[2][1],wl[2][1]-wy,RR(R,18,26));
  var bg=[];var gy=wy-RR(R,20,30);bg.push([[4,gy],[296,gy]]);var bx=f>0?RR(R,30,70):RR(R,230,270);bg.push([[bx-30,gy],[bx-30,gy-24],[bx,gy-40],[bx+30,gy-24],[bx+30,gy]]);A(bg,hatch([[bx-30,gy-24],[bx,gy-40],[bx+30,gy-24]],2,0));
  for(var y=gy+6;y<wy;y+=6)bg.push([[4,y],[296,y]]);fin(s,R,bg,sol.concat([wl]),gy-2);return s;});

S('Rook at a rookery',['Bare-Faced Elder','Parliament in the Elms','Caw from the Crown','Sticks for Spring','Glossy and Grey-Billed'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,150,170),b=RR(R,118,126),sz=RR(R,34,38);
  // big glossy crow with a pale bare face patch and pointed bill, baggy 'trousers', on a bare branch
  var hc=[cx+f*sz*0.95,b-sz*1.95];var bill=[[hc[0]+f*sz*0.25,hc[1]-sz*0.15],[hc[0]+f*sz*1.3,hc[1]+sz*0.12],[hc[0]+f*sz*0.25,hc[1]+sz*0.28]];var face=[[hc[0]+f*sz*0.1,hc[1]-sz*0.22],[hc[0]+f*sz*0.5,hc[1]-sz*0.1],[hc[0]+f*sz*0.5,hc[1]+sz*0.28],[hc[0]+f*sz*0.1,hc[1]+sz*0.36]];
  LY(s,sol,bill,0);s.push([[hc[0]+f*sz*0.25,hc[1]+sz*0.06],[hc[0]+f*sz*1.2,hc[1]+sz*0.12]]);LY(s,sol,face,0);s.push(EP(hc[0]-f*sz*0.05,hc[1]-sz*0.1,2.2,2.2));
  var head=EP(hc[0],hc[1],sz*0.48,sz*0.42);LY(s,sol,head,0);clipIn(s,[serp(hatch(head,1.5,f*50))],head,[face]);
  var body=blob([[hc[0]-f*sz*0.2,hc[1]+sz*0.3],[cx+f*sz*0.7,b-sz*0.9],[cx+f*sz*0.2,b-sz*0.3],[cx-f*sz*0.6,b-sz*0.4],[cx-f*sz*2.0,b+sz*0.2],[cx-f*sz*2.1,b],[cx-f*sz*1.1,b-sz*1.2],[cx-f*sz*0.1,b-sz*1.6]],6);LY(s,sol,body,0);
  clipIn(s,[serp(hatch(body,1.7,f*-30))],body,[]);var wl=curve([[cx+f*sz*0.4,b-sz*1.3],[cx-f*sz*0.6,b-sz*1.1],[cx-f*sz*1.9,b+sz*0.1]],5);s.push(wl);
  var tr=[[cx+f*sz*0.1,b-sz*0.4],[cx+f*sz*0.35,b-sz*0.1],[cx+f*sz*0.1,b+2]];LY(s,sol,tr,0);s.push([[cx+f*sz*0.1,b+2],[cx+f*sz*0.3,b+4]]);
  // the branch, stick nests in the crowns behind, other rooks perched as dark silhouettes on twigs
  var br=[[4,b+RR(R,4,10)],[cx,b+4],[296,b-RR(R,0,20)]];var T=tube(curve(br,6),function(u){return 5-u*2;});LY(s,sol,T.P,0);clipIn(s,[serp(hatch(T.P,1.6,0))],T.P,[]);
  var bg=[];for(var t=0;t<RI(R,3,4);t++){var tx=RR(R,20,280);bg.push([[tx,196],[tx+RR(R,-10,10),20]]);for(var k=0;k<4;k++){var y=40+k*20;bg.push([[tx,y],[tx+RR(R,-50,50),y-RR(R,16,30)]]);}
    var nx=tx+RR(R,-14,14),ny=RR(R,28,60);var N=blob([[nx-14,ny],[nx-8,ny-8],[nx+8,ny-8],[nx+14,ny],[nx,ny+6]],3);bg.push(poly(N));bg.push(zz(nx-12,nx+12,ny-6,ny+4,2.5));}
  A(bg,hatch(RP(4,4,296,196),RR(R,6,7),0));behind(s,bg,sol);return s;});

S('Archerfish',['Bullseye from Below','Spit and Splash','Insect on the Mangrove Leaf','Aim for the Refraction','Water Pistol'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,80,88),fx=150-f*RR(R,10,24),fy=wy+RR(R,46,54),sz=RR(R,40,44);
  // the fish just under the surface, tilted up, black bars across a silvery side, a jet of water arcing to a bug on a leaf
  var a=-f*0.35;var body=rot(blob([[fx-sz*1.4,fy],[fx-sz*0.9,fy-sz*0.55],[fx+sz*0.2,fy-sz*0.7],[fx+sz*1.2,fy-sz*0.3],[fx+sz*1.45,fy-sz*0.05],[fx+sz*1.1,fy+sz*0.3],[fx,fy+sz*0.6],[fx-sz*1.0,fy+sz*0.45]],6).map(function(p){return [fx+(p[0]-fx)*f,p[1]];}),fx,fy,a);
  var tail=rot([[fx-f*sz*1.35,fy],[fx-f*sz*1.9,fy-sz*0.5],[fx-f*sz*1.75,fy],[fx-f*sz*1.9,fy+sz*0.5]],fx,fy,a);var dorsal=rot([[fx-f*sz*0.4,fy-sz*0.55],[fx-f*sz*0.9,fy-sz*0.85],[fx-f*sz*1.05,fy-sz*0.4]],fx,fy,a);var anal=rot([[fx-f*sz*0.3,fy+sz*0.5],[fx-f*sz*0.9,fy+sz*0.8],[fx-f*sz*1.05,fy+sz*0.35]],fx,fy,a);
  var eye=rot([[fx+f*sz*0.9,fy-sz*0.2]],fx,fy,a)[0];LY(s,sol,EP(eye[0],eye[1],5,5),0);H(s,EP(eye[0],eye[1],3,3),0.8,0);var gill=rot(arc(fx+f*sz*0.6,fy,sz*0.2,sz*0.5,f>0?-PI/2:PI/2,f>0?PI/2:PI*1.5),fx,fy,a);s.push(gill);
  var barsS=[];for(var k=0;k<4;k++){var x=fx+f*sz*(0.35-k*0.4);barsS.push(rot([[x,fy-sz*0.8],[x-f*sz*0.1,fy+sz*0.7]],fx,fy,a));}
  LY(s,sol,body,0);barsS.forEach(function(b,i){var P=rot(RP(Math.min(b[0][0],b[1][0])-4,fy-sz,Math.max(b[0][0],b[1][0])+4,fy+sz),fx,fy,0);clipIn(s,[zz(b[0][0]-6,b[0][0]+6,fy-sz*1.2,fy+sz*1.2,1.6)],body,[]);});
  LY(s,sol,dorsal,1.4,40);LY(s,sol,anal,1.4,40);LY(s,sol,tail,0);clipIn(s,[zz(fx-f*sz*1.95,fx-f*sz*1.35,fy-sz,fy+sz,2)],tail,[]);
  var mouth=rot([[fx+f*sz*1.45,fy-sz*0.05]],fx,fy,a)[0];
  // the jet: a dotted arc from the mouth through the surface up to the leaf; the insect knocked off
  var lf=[150+f*RR(R,60,80),RR(R,30,40)];var jet=quad(mouth,[lerp(mouth,lf,0.5)[0]-f*10,lf[1]-10],[lf[0]-f*6,lf[1]+4],24);var dots=[];for(var j=0;j<jet.length-1;j+=2)dots.push([jet[j],jet[j+1]]);s.push(jet);
  var leaf=poly(lens([lf[0]-f*30,lf[1]-6],[lf[0]+f*20,lf[1]+4],7));var bug=[lf[0]-f*4,lf[1]-4];LY(s,sol,EP(bug[0],bug[1]-2,5,3),1,0);s.push([[bug[0]-4,bug[1]],[bug[0]-6,bug[1]+4]]);s.push([[bug[0]+4,bug[1]],[bug[0]+6,bug[1]+4]]);
  LY(s,sol,leaf.slice(0,-1),0);s.push([[lf[0]-f*30,lf[1]-6],[lf[0]+f*20,lf[1]+4]]);var twig=[[lf[0]+f*20,lf[1]+4],[lf[0]+f*60,lf[1]-20],[296*(f>0?1:0)+(f>0?0:4),RR(R,10,20)]];s.push(twig);
  // waterline with ripples where the jet leaves, mangrove roots dipping in, murky water below
  var sp=[];for(var r=0;r<3;r++)sp.push(EP(mouth[0],wy,6+r*6,1.6+r*0.6).concat([[mouth[0]+6+r*6,wy]]));A(s,sp);
  var bg=[];bg.push([[4,wy],[296,wy]]);var rx=f>0?RR(R,220,260):RR(R,40,80);for(var m=0;m<4;m++){bg.push(curve([[rx+m*10-15,4],[rx+m*12-30,wy-20],[rx+m*16-40,wy+40],[rx+m*14-36,196]],5));}
  bg.push(waterS(R,4,296,wy+6,196,RR(R,6,7),0.9));behind(s,bg,sol);behind(s,[rows(4,296,8,wy-6,RR(R,7,8))],sol);return s;});

S('Grouper on the reef',['Big Mouth, Slow Fin','Reef Boss','Spotted Giant','Cleaner Station Visit','Coral Shade at Noon'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,90,100),sz=RR(R,48,54);
  // heavy-bodied fish with a huge underslung jaw, spots all over, rounded fins and tail
  var body=blob([[cx+f*sz*1.5,cy-sz*0.05],[cx+f*sz*1.0,cy-sz*0.5],[cx,cy-sz*0.7],[cx-f*sz*1.1,cy-sz*0.5],[cx-f*sz*1.5,cy-sz*0.1],[cx-f*sz*1.4,cy+sz*0.3],[cx-f*sz*0.2,cy+sz*0.65],[cx+f*sz*1.0,cy+sz*0.5],[cx+f*sz*1.55,cy+sz*0.25]],6);
  var eye=[cx+f*sz*1.0,cy-sz*0.22];LY(s,sol,EP(eye[0],eye[1],5.5,5.5),0);H(s,EP(eye[0],eye[1],3,3),0.8,0);
  var jaw=[[cx+f*sz*1.55,cy+sz*0.05],[cx+f*sz*1.75,cy+sz*0.2],[cx+f*sz*1.5,cy+sz*0.32],[cx+f*sz*1.1,cy+sz*0.3]];LY(s,sol,jaw,0);s.push(arc(cx+f*sz*0.75,cy+sz*0.05,sz*0.22,sz*0.45,f>0?-PI/2:PI/2,f>0?PI/2:PI*1.5));
  var pf=[[cx+f*sz*0.5,cy+sz*0.1],[cx+f*sz*0.05,cy+sz*0.05],[cx-f*sz*0.05,cy+sz*0.35],[cx+f*sz*0.4,cy+sz*0.3]];LY(s,sol,pf,0);s.push(fan([cx+f*sz*0.5,cy+sz*0.2],pf,1,0.85));
  var spots=[];for(var k=0;k<RI(R,24,30);k++){var x=cx+RR(R,-1.3,1.3)*sz,y=cy+RR(R,-0.55,0.5)*sz;if(!pip([x,y],body))continue;spots.push(EP(x,y,RR(R,2.4,3.6),RR(R,2,3)).concat([[x+2.4,y]]));}A(s,spots);
  var df=[[cx+f*sz*0.6,cy-sz*0.55],[cx,cy-sz*0.95],[cx-f*sz*0.9,cy-sz*0.75],[cx-f*sz*1.1,cy-sz*0.5]];var tail=blob([[cx-f*sz*1.45,cy-sz*0.1],[cx-f*sz*2.0,cy-sz*0.5],[cx-f*sz*2.1,cy+sz*0.1],[cx-f*sz*1.95,cy+sz*0.65],[cx-f*sz*1.4,cy+sz*0.3]],4);
  LY(s,sol,body,0);clipIn(s,[serp(hatch(body,2.6,f*20))],body,spots.map(function(sp){return sp.slice(0,-1);}));LY(s,sol,df,0);s.push(comb(cx-f*sz*0.9,cx+f*sz*0.5,cy-sz*0.62,-6,6));
  LY(s,sol,tail,0);clipIn(s,[zz(cx-f*sz*2.1,cx-f*sz*1.4,cy-sz*0.6,cy+sz*0.7,2)],tail,[]);
  // a cleaner wrasse at its mouth, coral heads and sea fans, sandy bottom, water lines
  var wr=[cx+f*sz*1.95,cy+sz*0.1];LY(s,sol,EP(wr[0],wr[1],7,2.6),0);s.push([[wr[0]-6,wr[1]],[wr[0]+6,wr[1]]]);
  var bg=[];for(var c=0;c<RI(R,3,4);c++){var x2=RR(R,20,280),y2=RR(R,168,180),w2=RR(R,20,30);bg.push(scallop(x2,y2,w2,w2*0.6,9,0.15));bg.push(spiral(x2,y2,1,w2*0.5,3,0));}
  var fx=f>0?RR(R,20,50):RR(R,250,280);var fan0=[fx,186];for(var b2=0;b2<7;b2++){var an=-PI/2+(b2-3)*0.25;bg.push([fan0,[fan0[0]+Math.cos(an)*60,fan0[1]+Math.sin(an)*70]]);}bg.push(arc(fan0[0],fan0[1],50,60,PI*1.15,PI*1.85));
  underwater(s,R,sol,RR(R,176,182));behind(s,bg,sol);return s;});

S('Cyclamen in a pot',['Shuttlecocks of Pink','Petals Swept Back','Windowsill Winter Bloom','Marbled Hearts','Sowbread'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),sy=RR(R,164,170),pt=sy-RR(R,48,54),pw=RR(R,36,40);
  // flowers on arching stems, petals swept straight up like flames, nodding mouths
  var nf=RI(R,5,7);for(var i=0;i<nf;i++){var x=cx+(i-(nf-1)/2)*RR(R,22,28),top=RR(R,36,66),mouth=[x,top+24];
    var tw=RR(R,-0.3,0.3);for(var p=0;p<3;p++){var px=x+(p-1)*6,pP=rot([[px-2.6,mouth[1]],[px-3.5,top+8],[px-1+(p-1)*3,top+RR(R,-3,3)],[px+2.6,top+6],[px+2.6,mouth[1]]],x,mouth[1],tw+(p-1)*0.25);LY(s,sol,blob(pP,4),0);}
    LY(s,sol,EP(mouth[0],mouth[1]+2,8,3),0);s.push(curve([[mouth[0],mouth[1]+4],[mouth[0]+RR(R,-6,6),mouth[1]+12],[mouth[0]+RR(R,-10,10),pt-30],[cx+RR(R,-10,10),pt]],5));}
  // marbled heart leaves in a ruff around the pot rim
  for(var l=0;l<RI(R,7,9);l++){var a=PI+(l+0.5)*PI/8,lx=cx+Math.cos(a)*pw*1.6,ly=pt-2+Math.sin(a)*18;heartBig(s,sol,lx,ly,RR(R,12,15),(lx-cx)/100,2.8);}
  // pot with a saucer, on a windowsill, window bars and frost behind
  var pot=[[cx-pw,pt],[cx+pw,pt],[cx+pw*0.75,sy-6],[cx-pw*0.75,sy-6]];LY(s,sol,RP(cx-pw-4,pt-2,cx+pw+4,pt+6),1.2,0);LY(s,sol,pot,0);clipIn(s,[zz(cx+f*pw*0.2,cx+f*pw,pt,sy,2.2)],pot,[]);LY(s,sol,EP(cx,sy-4,pw,5),0);
  var bg=[];var sill=RP(4,sy,296,sy+8);bg.push(poly(sill));bg.push(rows(4,296,sy+14,194,RR(R,6,7)));var W=RP(30,10,270,sy-4);bg.push(poly(W));bg.push([[150,10],[150,sy-4]]);bg.push([[30,(10+sy)/2],[270,(10+sy)/2]]);
  for(var fr=0;fr<4;fr++){var c=[[30,10],[270,10],[30,sy-4],[270,sy-4]][fr];for(var k=0;k<5;k++){var an2=RR(R,0,TAU),L=RR(R,10,20);bg.push([c,[c[0]+Math.cos(an2)*L,c[1]+Math.sin(an2)*L]]);}}
  A(bg,hatch(W,RR(R,6,7),RR(R,50,70)*f));behind(s,bg,sol);behind(s,[rows(4,30,8,sy-2,5),rows(270,296,8,sy-2,5)],sol);return s;});

S('Staghorn fern on a board',['Antlers on the Wall','Mounted Like a Trophy','Shield and Fronds','Epiphyte at Home','Grown on Cedar'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,76,84);
  // forked antler fronds drooping out from a round shield frond, mounted on a cedar plank with a wire hanger
  var fronds=RI(R,5,7);for(var i=0;i<fronds;i++){var a=PI*0.15+i*PI*0.7/(fronds-1)+RR(R,-0.08,0.08),L=RR(R,70,96),base=[cx+Math.cos(a)*14,cy+Math.sin(a)*10];
    var mid=[base[0]+Math.cos(a)*L*0.55,base[1]+Math.sin(a)*L*0.45+10],tip1=[mid[0]+Math.cos(a-0.4)*L*0.45,mid[1]+Math.sin(a-0.4)*L*0.45],tip2=[mid[0]+Math.cos(a+0.45)*L*0.4,mid[1]+Math.sin(a+0.45)*L*0.4];
    var t1=tube(curve([base,mid,tip1],5),function(u){return 7-u*5.5;}).P,t2=tube(curve([mid,lerp(mid,tip2,0.5),tip2],4),function(u){return 5-u*4;}).P;LY(s,sol,t2,0);LY(s,sol,t1,0);s.push(curve([base,mid,tip1],5));if(i%2)H(s,t1,2.2,45);}
  for(var u=0;u<2;u++){var a2=-PI*0.25-u*PI*0.5,L2=RR(R,40,54),b2=[cx,cy-6],m2=[b2[0]+Math.cos(a2)*L2*0.6,b2[1]+Math.sin(a2)*L2*0.6],t3=[m2[0]+Math.cos(a2+0.4)*L2*0.5,m2[1]+Math.sin(a2+0.4)*L2*0.5];LY(s,sol,tube(curve([b2,m2,t3],5),function(v){return 6-v*4.5;}).P,0);}
  var sh=blob([[cx-30,cy+6],[cx-34,cy-16],[cx-16,cy-32],[cx+14,cy-34],[cx+34,cy-18],[cx+32,cy+8],[cx,cy+18]],5);LY(s,sol,sh,0);s.push(spiral(cx,cy-8,2,22,3,0).map(function(p){return [p[0],cy-8+(p[1]-cy+8)*0.85];}));
  // plank with wire hanger and screws, plastered wall with a shelf below
  var pk=RP(cx-38,cy-44,cx+38,cy+30);LY(s,sol,pk,0);clipIn(s,[waterS(R,cx-38,cx+38,cy-42,cy+30,3.2,0.6)],pk,[]);
  s.push([[cx-30,cy-40],[cx,cy-62],[cx+30,cy-40]]);LY(s,sol,EP(cx,cy-64,3,3),0);
  var bg=[];var shy=RR(R,176,182);bg.push(RP(4,shy,296,shy+6).concat([[4,shy]]));var pp=[f>0?RR(R,40,70):RR(R,230,260),shy];bg.push([[pp[0]-12,pp[1]],[pp[0]-14,pp[1]-20],[pp[0]+14,pp[1]-20],[pp[0]+12,pp[1]]]);
  A(bg,hatch(RP(4,4,296,shy),RR(R,6,7),RR(R,30,60)*sgn(R)));behind(s,bg,sol);return s;});

S('Rosehips on a briar',['Hips for Syrup','Scarlet in the Hedge','After the Petals','Thorns and Seed Pods','November Lanterns'],function(R){
  var s=[],sol=[],f=sgn(R);
  // arching thorny canes crossing the frame, clusters of glossy oval hips with whiskery crowns
  var canes=[[[4,RR(R,120,150)],[90,RR(R,50,70)],[200,RR(R,60,90)],[296,RR(R,140,170)]],[[4,RR(R,40,60)],[110,RR(R,100,120)],[296,RR(R,60,80)]]];if(f<0)canes=canes.map(function(c){return c.map(function(p){return [300-p[0],p[1]];});});
  var hips=[],cs=canes.map(function(cp){return curve(cp,8);});cs.forEach(function(c){for(var i=5;i<c.length-5;i+=RI(R,6,9)){var p=c[i],n=RI(R,2,3);for(var h=0;h<n;h++){hips.push([p,[p[0]+RR(R,-14,14),p[1]+RR(R,18,30)]]);}}});
  hips.forEach(function(hp,i){var p=hp[0],c=hp[1],rx=RR(R,6,8),ry=RR(R,10,13),a=Math.atan2(c[1]-p[1],c[0]-p[0])-PI/2;var P=rot(EP(c[0],c[1],rx,ry),c[0],c[1],a);
    var cr=rot([[c[0]-4,c[1]+ry],[c[0]-6,c[1]+ry+6],[c[0],c[1]+ry+2],[c[0]+6,c[1]+ry+6],[c[0]+4,c[1]+ry]],c[0],c[1],a);s.push(cr);LY(s,sol,P,0);H(s,rot([[c[0]+rx*0.2,c[1]-ry],[c[0]+rx,c[1]],[c[0]+rx*0.2,c[1]+ry]],c[0],c[1],a),1.3,70);s.push([p,rot([[c[0],c[1]-ry]],c[0],c[1],a)[0]]);});
  cs.forEach(function(c){var t=tube(c,function(u){return 3.2-u*1.2;});LY(s,sol,t.P,0);var th=[];for(var k=3;k<c.length-2;k+=4){var q=c[k],q2=c[k+1],dx=q2[0]-q[0],dy=q2[1]-q[1],l=Math.hypot(dx,dy)||1,sd=k%8?1:-1;th.push([[q[0]-dy/l*3*sd,q[1]+dx/l*3*sd],[q[0]-dy/l*8*sd+dx/l*2,q[1]+dx/l*8*sd+dy/l*2],[q[0]+dx/l*3-dy/l*3*sd,q[1]+dy/l*3+dx/l*3*sd]]);}A(s,th);});
  for(var l=0;l<RI(R,3,5);l++){var lp=hips[RI(R,0,hips.length-1)][0];leafB(s,sol,lp,[lp[0]+RR(R,-20,20),lp[1]-RR(R,14,22)],5);}
  // hedge behind: hawthorn tangle and a field gate, sky lines
  var bg=[];A(bg,hatch(RP(4,4,296,196),RR(R,5,6),RR(R,10,25)*f));var gt=RR(R,150,160);bg.push([[4,gt],[296,gt]]);behind(s,bg,sol);return s;});

S('Bearded reedlings in the reeds',['Moustached in the Marsh','Pinging from the Phragmites','Tail Like a Ribbon','Acrobats on the Stems','Seed Heads in the Wind'],function(R){
  var s=[],sol=[],f=sgn(R);
  // two long-tailed birds straddling reed stems, the male with a black drooping moustache
  function reedling(x,y,sz,d,male){var hd=[x+d*sz*0.8,y-sz*1.1];var head=EP(hd[0],hd[1],sz*0.45,sz*0.42);s.push(EP(hd[0]+d*sz*0.1,hd[1]-2,1.8,1.8));
    LY(s,sol,[[hd[0]+d*sz*0.38,hd[1]-2],[hd[0]+d*sz*0.7,hd[1]+1],[hd[0]+d*sz*0.38,hd[1]+3]],0);if(male){var m=[[hd[0]+d*sz*0.05,hd[1]+1],[hd[0]+d*sz*0.3,hd[1]+2],[hd[0]+d*sz*0.15,hd[1]+sz*0.55],[hd[0]-d*sz*0.02,hd[1]+sz*0.45]];LY(s,sol,m,0.8,0);}
    LY(s,sol,head,0);var body=blob([[hd[0]-d*sz*0.2,hd[1]+sz*0.3],[x+d*sz*0.6,y-sz*0.2],[x,y+sz*0.2],[x-d*sz*0.8,y-sz*0.1],[x-d*sz*0.7,y-sz*0.7],[x+d*sz*0.2,y-sz*1.0]],5);LY(s,sol,body,0);
    var wing=[[x+d*sz*0.3,y-sz*0.8],[x-d*sz*0.8,y-sz*0.5],[x-d*sz*0.2,y-sz*0.15]];s.push(wing);H(s,wing,sz*0.12,d*30);
    var tl=tube(curve([[x-d*sz*0.7,y-sz*0.2],[x-d*sz*1.6,y+sz*0.4],[x-d*sz*2.6,y+sz*1.3]],5),function(u){return sz*0.18*(1-u*0.4);});LY(s,sol,tl.P,0);A(s,bands(tl,4));
    s.push([[x+d*sz*0.1,y+sz*0.1],[x+d*sz*0.3,y+sz*0.5]]);s.push([[x-d*sz*0.2,y+sz*0.1],[x-d*sz*0.4,y+sz*0.5]]);}
  var r1=150-f*RR(R,40,60),r2=150+f*RR(R,40,60);var y1=RR(R,88,100),y2=RR(R,58,70);
  // the two reed stems they cling to, with feathery seed plumes on top
  [[r1,y1],[r2,y2]].forEach(function(r,i){var top=r[1]-RR(R,50,70);s.push([[r[0]-1,196],[r[0]+RR(R,-6,6),top]]);var pl=[];for(var k=0;k<10;k++){var py=top-k*3;pl.push([r[0],py],[r[0]+(k%2?1:-1)*RR(R,6,12),py-6]);}s.push(pl);});
  reedling(r1+f*4,y1,RR(R,18,20),f,true);reedling(r2-f*4,y2,RR(R,16,18),-f,false);
  // reed bed: dense stems with leaves and plumes, water at the base
  var bg=[];reedBed(bg,R,4,296,186,80,170,RI(R,22,28));bg.push([[4,186],[296,186]]);bg.push(waterS(R,4,296,190,196,4,0.8));
  behind(s,bg,sol);sky(s,R,120,sol);return s;});

S('Mouflon on a scree slope',['Curled Like a Ram\'s Promise','Saddle Patch and Horn','Above the Tree Line','Wild Sheep of the Islands','Stone Rolls Down'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),cx=RR(R,140,160);
  // compact wild sheep with great curling horns, a pale saddle patch, white muzzle and legs
  var o={cx:cx,gy:gy,L:RR(R,80,86),H:RR(R,38,42),leg:RR(R,30,34),f:f,nl:RR(R,16,20),nu:0.65,hl:22,hh:18,lw:3.8,g:0,ear:0.15,bodyG:0};
  var horn=[];var q0=q4hd(o);var hp=[q0[0]-f*4,q0[1]-8];var sp=[];for(var i=0;i<=40;i++){var t=i/40,a=-PI/2-f*t*PI*1.7,r=20*(1-t*0.55);sp.push([hp[0]-f*6+Math.cos(a)*r*f,hp[1]+10+Math.sin(a)*r]);}
  var HT=tube(sp,function(u){return 6.5*(1-u*0.75);});LY(s,sol,HT.P,0);A(s,bands(HT,3));
  var q=Q4(s,sol,R,o);var sad=EP(cx-f*o.L*0.05,q.top+o.H*0.45,o.L*0.18,o.H*0.22);s.push(poly(sad));clipIn(s,[serp(hatch(q.body,RR(R,2,2.4),f*65))],q.body,[sad]);
  var bl=q.body.filter(function(p){return p[1]>q.bot-6;});
  // scree: a slope of angular stones in front, boulders, a cliff face and peaks behind
  var bg=[];var sl=[[4,gy-RR(R,10,30)],[296,gy+RR(R,10,30)]];if(f<0)sl=[[4,sl[1][1]],[296,sl[0][1]]];bg.push(sl);var st=[];
  for(var k=0;k<RI(R,12,16);k++){var x=RR(R,8,292),y0=sl[0][1]+(sl[1][1]-sl[0][1])*(x-4)/292,y=RR(R,y0+6,192),r2=RR(R,7,12);st.push(poly([[x-r2,y],[x-r2*0.4,y-r2*0.8],[x+r2*0.7,y-r2*0.6],[x+r2,y+r2*0.3],[x,y+r2*0.5]]));}A(bg,st);
  var cl=[[4,sl[0][1]],[4,RR(R,40,60)],[60,RR(R,30,50)],[120,RR(R,60,80)],[200,RR(R,20,40)],[296,RR(R,50,70)],[296,sl[1][1]]];bg.push(cl.slice(1,-1));
  A(bg,hatch(cl,RR(R,3,3.6),f*70));fin(s,R,bg,sol,Math.min(sl[0][1],sl[1][1])-60);return s;});

// ---- batch 32 Daily Super Sketch: a natural scene with no buildings and no sky (type 4) ----
MASTER={name:'Fallen beech over a brook',titles:['Where the Old Beech Fell','Root Plate and Running Water','Bridge of Bark','Brackets on the Fallen Trunk','Deep in the Beechwood','After the Autumn Gale'],build:function(R){
  var s=[],sol=[],f=sgn(R),by0=RR(R,92,98),ly=RR(R,128,136);
  // --- front bank: two mossy stones and ferns at the very front
  [[150+f*RR(R,70,100),RR(R,186,192),RR(R,14,18)],[150-f*RR(R,120,136),RR(R,184,190),RR(R,12,16)]].forEach(function(b){var P=blob([[b[0]-b[2],b[1]+6],[b[0]-b[2]*0.7,b[1]-b[2]*0.6],[b[0]+b[2]*0.2,b[1]-b[2]*0.8],[b[0]+b[2],b[1]-b[2]*0.2],[b[0]+b[2]*0.8,b[1]+6]],3);
    var moss=scallop(b[0],b[1]-b[2]*0.55,b[2]*0.7,b[2]*0.22,9,0.2);moss.pop();LY(s,sol,moss,0);LY(s,sol,P,0);topH(s,P,b[1]-b[2]*0.1,1.8,f*50);});
  var fx=150+f*RR(R,118,132);for(var k=0;k<3;k++){var an=-PI/2+(k-1)*0.55*f;s.push(fern([fx,195],0,[fx+Math.cos(an)*54,195+Math.sin(an)*60],10));}
  // --- the fallen beech lying across the brook: root plate torn up at one end, bracket fungi, broken limbs
  var rp=[150-f*RR(R,92,102),ly-RR(R,14,20)],rw=RR(R,40,44),rh=RR(R,52,58);
  var a0=[rp[0]+f*rw*0.4,ly],a1=[f>0?300:0,ly-RR(R,6,14)],am=[(a0[0]+a1[0])/2,ly+RR(R,2,6)];
  var lg=tube(curve([a0,am,a1],8),function(u){return 13-u*2.5;});
  for(var b2=0;b2<3;b2++){var c=lerp(a0,a1,0.22+b2*0.13);c=[c[0],c[1]-11-b2];var B=arc(c[0],c[1]-2,15,8,0,PI).concat([[c[0]-15,c[1]-2]]);LY(s,sol,B,0);s.push(arc(c[0],c[1]-2,10,4,0.2,PI-0.2));H(s,arc(c[0],c[1]-2,15,8,0.2,PI-0.2),1.4,0);}
  [[0.5,44],[0.78,32]].forEach(function(L){var p=lerp(a0,a1,L[0]);p=[p[0],p[1]-10];var e=[p[0]+f*L[1]*0.45,p[1]-L[1]];var T=tube(curve([p,lerp(p,e,0.5),e],4),function(u){return 5-u*3;}).P;LY(s,sol,T,0);s.push([e,[e[0]+f*5,e[1]-7],[e[0]-f*2,e[1]-5]]);});
  LY(s,sol,lg.P,0);var bark=[];for(var j=1;j<4;j++)bark.push(lg.L.map(function(p,i){return lerp(p,lg.R[i],j/4);}));s.push(serp(bark));
  var UP=lg.R.map(function(p,i){return lerp(p,lg.L[i],0.3);});var und=[];lg.R.forEach(function(p,i){if(i%2===0)und.push(p,UP[i]);else und.push(UP[i],p);});s.push(und);
  // root plate standing on edge: roots radiating out, earth hatched, a few root ends hanging, the hollow it tore out
  var RPp=blob([[rp[0]-rw,rp[1]+rh*0.1],[rp[0]-rw*0.85,rp[1]-rh*0.7],[rp[0]-rw*0.2,rp[1]-rh],[rp[0]+rw*0.6,rp[1]-rh*0.8],[rp[0]+rw,rp[1]-rh*0.1],[rp[0]+rw*0.8,rp[1]+rh*0.7],[rp[0],rp[1]+rh],[rp[0]-rw*0.7,rp[1]+rh*0.75]],6);
  var rr=[];for(var q=0;q<9;q++){var a2=q*TAU/9+RR(R,-0.2,0.2),ln=RR(R,0.55,0.95);rr.push(curve([[rp[0]+f*4,rp[1]+4],[rp[0]+Math.cos(a2+0.35)*rw*0.3,rp[1]+Math.sin(a2+0.35)*rh*0.3],[rp[0]+Math.cos(a2-0.15)*rw*ln*0.7,rp[1]+Math.sin(a2-0.15)*rh*ln*0.7],[rp[0]+Math.cos(a2)*rw*ln,rp[1]+Math.sin(a2)*rh*ln]],4));}
  var hang=[];for(var h=0;h<5;h++){var hx=rp[0]-rw*0.6+h*rw*0.3,hy=rp[1]+rh*0.78+Math.sin(h)*3;hang.push([[hx,hy],[hx+RR(R,-4,4),hy+RR(R,10,16)],[hx+RR(R,-6,6),hy+RR(R,18,26)]]);}A(s,hang);
  A(s,rr);LY(s,sol,RPp,0);clipIn(s,[serp(hatch(RPp,RR(R,2.8,3.2),f*35))],RPp,[]);
  LY(s,sol,arc(rp[0],rp[1]+rh+4,rw*1.1,8,0,PI),0);
  // --- the brook: narrow far up the wood, passing under the trunk, widening toward us between stones
  var bc0=150+f*RR(R,20,40),bc1=150-f*RR(R,0,16);var bL=[],bR=[];for(var n=0;n<=10;n++){var t2=n/10,y=by0+(196-by0)*t2,c2=bc0+(bc1-bc0)*t2+Math.sin(t2*PI*1.5)*24*f,w=5+Math.pow(t2,1.4)*96;bL.push([c2-w,y]);bR.push([c2+w,y]);}
  var brook=bL.concat(bR.slice().reverse());var st=[];
  for(var m=0;m<4;m++){var t3=[0.55,0.7,0.82,0.92][m],idx=Math.round(t3*10),c3=lerp(bL[idx],bR[idx],RR(R,0.15,0.85)),r3=6+t3*12;st.push(blob([[c3[0]-r3,c3[1]+2],[c3[0]-r3*0.5,c3[1]-r3*0.6],[c3[0]+r3*0.6,c3[1]-r3*0.5],[c3[0]+r3,c3[1]+2],[c3[0],c3[1]+r3*0.4]],3));}
  st.forEach(function(P){LY(s,sol,P,0);topH(s,P,P[0][1]-1,1.6,f*40);});
  clipIn(s,[waterS(R,4,296,by0+2,196,RR(R,3.8,4.3),0.6)],brook,sol.slice());behind(s,[bL,bR],sol);
  // --- standing beeches: smooth grey trunks out of the top, flared roots, bark eyes; wide near ones at the sides
  var xs=[[RR(R,10,20),RR(R,30,36),RR(R,180,188)],[RR(R,276,288),RR(R,26,32),RR(R,176,184)],[150+f*RR(R,56,76),RR(R,14,17),RR(R,112,120)],[150-f*RR(R,24,40),RR(R,10,13),by0+RR(R,10,16)],[150+f*RR(R,110,124),RR(R,11,14),by0+RR(R,14,20)],[150+f*RR(R,0,14),RR(R,6,7),by0+3]];
  xs.forEach(function(T,ti){var x=T[0],w=T[1],b=T[2];var P=[[x-w/2,4],[x-w/2,b-w*0.5]].concat(quad([x-w/2,b-w*0.5],[x-w/2-2,b-2],[x-w/2-w*0.45,b],6).slice(1)).concat([[x+w/2+w*0.45,b]]).concat(quad([x+w/2+w*0.45,b],[x+w/2+2,b-2],[x+w/2,b-w*0.5],6).slice(1)).concat([[x+w/2,4]]);
    if(w>20){for(var e=0;e<3;e++){var ey=RR(R,40,b-50);s.push(arc(x+RR(R,-w*0.15,w*0.15),ey,w*0.18,w*0.08,0,PI));}}
    LY(s,sol,P,0);if(w>10){var side=x<150?1:-1;clipIn(s,[zz(side>0?x+w*0.1:x-w/2-1,side>0?x+w/2+1:x-w*0.1,4,b,w>20?2.2:2.8)],P,[]);}});
  // --- canopy masses at the top, distant saplings, leaf-litter floor (no sky: the wood closes overhead)
  var bg=[];var can=[];for(var v=0;v<3;v++){var cxv=50+v*100+RR(R,-14,14),cyv=RR(R,16,26),cw=RR(R,46,56);var C=scallop(cxv,cyv,cw,RR(R,18,24),RI(R,9,12),0.12);C.pop();can.push(C);}
  can.forEach(function(C){bg.push(poly(C));A(bg,hatch(C,RR(R,3.2,3.6),RR(R,30,60)*f));});for(var u=0;u<RI(R,6,9);u++){var x2=RR(R,30,270);bg.push([[x2,by0],[x2+RR(R,-3,3),36]]);}
  bg.push(rows(4,296,by0,196,RR(R,5,5.6)));behind(s,bg,sol.concat([brook]));behind(s,[[[4,by0],[296,by0]]],sol);return s;}};

return {number:32,startedOn:"2026-12-12",notes:NOTES32,master:MASTER||undefined,subjects:SUBJ};
})();
