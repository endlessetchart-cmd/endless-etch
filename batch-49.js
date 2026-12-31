// Endless Etch — batch 49. 48 subjects for 2026-12-29 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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
var NOTES49="Batch 49 (Dec 29). Review of Dec 27-28 plays: the Farmhouse pantry Super Sketch held its 20 minutes, jars and shelves reading clearly; strongest regulars were rorbu cabins, hórreo, xebec, tea trolley, bamboo steamer, pier weighing machine, machiya, kouign-amann, bandsaw. Weak: thaumatrope and paperweight sparse, weta and tenrec flat, roll cloud a striped smear, berimbau and wryneck thin, glass frog small on its leaf. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); keep subjects big; no side-on walking quadrupeds; spirals not hatched rings; tiny closed shapes are slow; zz/rows serpentines beat hatch lines; a hatch clipped round many holes (spots, a field of spikes) shatters into hundreds of strokes and stalls the planner, so shade only a hole-free region or use one zigzag per spike; draw gills/undersides before the cap that hides them; search history.json by keyword. Daily Super Sketch: Woodland floor at beetle height (type 2, close-up with no horizon: toadstools, snail, beetle, oak leaves, ferns, tree foot); previous two were Farmhouse pantry shelves (type 1) and Star fort from above (type 3).";
// ---- batch 49 chunk A: kitchen, household, crafts and tools ----
function band49(cx,cy,rx,ry,h){return arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+h,rx,ry,PI,0));}
function pan49(s,sol,cx,cy,rx,ry,h,g){LS(s,sol,EP(cx,cy,rx*0.9,ry*0.9));LY(s,sol,EP(cx,cy,rx,ry),0);LY(s,sol,band49(cx,cy,rx,ry,h),g||2,90);}
function prof49(cx,b,prof){return vaseP(cx,b,prof);}
function flames49(x0,x1,b,h,R){var p=[[x0,b]],n=Math.max(3,Math.round((x1-x0)/9));for(var i=0;i<n;i++){var xa=x0+(x1-x0)*(i+0.5)/n,xb=x0+(x1-x0)*(i+1)/n,hh=h*RR(R,0.5,1);p.push([xa-2,b-hh*0.55],[xa+RR(R,-2,2),b-hh],[xa+2,b-hh*0.5],[xb,b]);}return p;}
function wallP49(s,R,sol,y){var t=[];A(t,planks(4,4,296,y,RR(R,11,13),true));t.push([[4,y],[296,y]]);behind(s,t,sol);}

S('Blini on a griddle',['Butter Week','Thin as Lace','First One for the Cook','Pan to Plate','Pancakes Before Lent'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,150,156),gx=150-f*RR(R,50,60),gy=ty-24,gr=66;
  // a round cast griddle with blini cooking, a stack on a plate with butter, a bowl of batter with a ladle
  var nb=RI(R,3,4);for(var i=0;i<nb;i++){var a=i/nb*TAU+R()*0.6,bx=gx+Math.cos(a)*28,by=gy+Math.sin(a)*9;var B=EP(bx,by,22,7);LY(s,sol,B,i%2?1.6:0,f*30);if(i%2===0)LS(s,sol,spiral(bx,by,1,14,1.4,0).map(function(p){return [p[0],by+(p[1]-by)*0.3];}));}
  for(var k=0;k<3;k++){var sx=gx-30+k*30;LS(s,sol,steam(sx,gy-10,RR(R,24,36),k));}
  LY(s,sol,strip45([gx+f*gr*0.98,gy+2],[gx+f*(gr+44),gy-8],5,4),2,90);pan49(s,sol,gx,gy,gr,gr*0.3,9,2.2);
  var px=150+f*RR(R,70,80),pb=ty-6,nl=RI(R,7,9);var top=pb-8-nl*2.6;
  LY(s,sol,RP(px-8,top-8,px+8,top-1),1.2,90);LY(s,sol,EP(px,top,30,7),1.8,-f*20);
  for(var k2=0;k2<nl;k2++){var yk=top+k2*2.6;LY(s,sol,band49(px+RR(R,-2,2),yk,30,7,2.6),0);}
  plateS(s,sol,px,pb,44);
  var bw=[150+f*8,ty-30];LY(s,sol,strip45([bw[0]-f*6,bw[1]-4],[bw[0]+f*20,bw[1]-48],2.4,2),0);LY(s,sol,EP(bw[0],bw[1]-14,26,6),0);
  LY(s,sol,[[bw[0]-26,bw[1]-14]].concat(arc(bw[0],bw[1]-14,26,18,PI,0).reverse().reverse()).concat([[bw[0]+26,bw[1]-14]]),2,f*60);
  wallT(s,R,ty,sol);return s;});

S('Æbleskiver in their pan',['Turn with a Knitting Needle','Seven Little Moons','Danish Advent','Round as Apples','Jam and Powdered Sugar'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,152,158),cx=150-f*RR(R,30,40),cy=ty-34,rx=76,ry=28;
  // a cast-iron pan with seven round wells, golden balls in most of them, a needle turning one; a plate of finished ones with jam
  var wells=[[0,0]];for(var i=0;i<6;i++){var a=i/6*TAU+PI/6;wells.push([Math.cos(a)*44,Math.sin(a)*16]);}
  var full=wells.map(function(){return R()<0.8;});full[0]=true;
  wells.sort(function(p,q){return q[1]-p[1];});
  wells.forEach(function(w,i){var wx=cx+w[0],wy=cy+w[1];if(full[i]){var B=EP(wx,wy-5,15,12);LY(s,sol,B,0);shadeE(s,wx,wy-5,15,12,1.5,80,f,0.25);if(i===2)LS(s,sol,[[wx+f*4,wy-8],[wx+f*60,wy-60]]);}
    LY(s,sol,EP(wx,wy,17,7),0);});
  LY(s,sol,strip45([cx-f*rx,cy],[cx-f*(rx+56),cy+10],6,5),2,0);pan49(s,sol,cx,cy,rx,ry,10,2.2);
  var px=150+f*RR(R,82,92),pb=ty-6;var balls=[[-18,0],[2,2],[20,-1],[-8,-14],[12,-14]];balls.forEach(function(b){var B=EP(px+b[0],pb-16+b[1],11,9);LY(s,sol,B,0);LS(s,sol,zz(px+b[0]-5,px+b[0]+5,pb-22+b[1],pb-19+b[1],2.5));});
  plateS(s,sol,px,pb,42);var jx=px-f*8,jy=pb-58;cylS(s,sol,jx,jy+20,13,16,2,90);
  wallT(s,R,ty,sol);return s;});

S('Kürtőskalács over embers',['Chimney Cake','Sugar Crackling','Turned Until Golden','Market Smoke','Spiral of Dough'],function(R){
  var s=[],sol=[],f=f48(R),cy=RR(R,92,98),x0=60,x1=220,r=20,by=RR(R,160,166);
  // a wooden spit wound with a spiral of dough, on forked posts over a trough of coals; a finished cake standing on a board
  var body=RP(x0,cy-r,x1,cy+r);var end=EP(x1,cy,7,r);
  var sp=[];for(var x=x0-6;x<x1;x+=16)sp.push([x,cy+r],[x+16,cy-r]);
  LY(s,sol,end,0);LS(s,sol,EP(x1,cy,3,7));clipIn(s,[sp],body,sol.slice());
  var bands=[];for(var x2=x0;x2<x1;x2+=32){bands.push([[x2-6,cy+r],[x2+10,cy-r],[x2+26,cy-r],[x2+10,cy+r]]);}
  bands.forEach(function(B){clipIn(s,[hatch(B,1.8,f*60)],body,sol.slice());});
  LY(s,sol,body,0);
  LY(s,sol,RP(x1+7,cy-3,x1+46,cy+3),0);LY(s,sol,[[x1+46,cy-3],[x1+52,cy-3],[x1+52,cy+26],[x1+64,cy+26],[x1+64,cy+32],[x1+46,cy+32]],1.4,0);LY(s,sol,RP(x0-40,cy-3,x0,cy+3),0);
  [x0-26,x1+30].forEach(function(px){LY(s,sol,[[px-10,cy-12],[px-3,cy+3],[px-3,by-24],[px+3,by-24],[px+3,cy+3],[px+10,cy-12],[px+6,cy-12],[px,cy-2],[px-6,cy-12]],1.6,90);});
  var tr=[[x0-14,by-34],[x1+14,by-34],[x1+6,by-14],[x0-6,by-14]];LS(s,sol,flames49(x0,x1,by-34,22,R));
  var coals=[];for(var x3=x0-8;x3<x1+8;x3+=10)coals.push(EP(x3+5,by-36,5,3));coals.forEach(function(P,i){if(i%2)LY(s,sol,P,0);});
  LY(s,sol,tr,2.4,f*20);LY(s,sol,RP(x0-6,by-14,x0+4,by),0);LY(s,sol,RP(x1-4,by-14,x1+6,by),0);
  var fx=150+f*120;var cake=RP(fx-10,by-60,fx+10,by-4);var cs=[];for(var y=by-60;y<by-4;y+=8)cs.push([fx-10,y+8],[fx+10,y]);clipIn(s,[cs],cake,sol.slice());LY(s,sol,EP(fx,by-60,10,3),0);LY(s,sol,cake,0);
  room(s,R,by,sol);return s;});

S('Churchkhela drying on a line',['Walnuts in Grape Must','Candles of the Vintage','Hung in the Marani','Autumn in Kakheti','Strings of Sweetness'],function(R){
  var s=[],sol=[],f=f48(R),py=RR(R,26,32),n=RI(R,6,8);
  // long walnut-and-grape-must sweets hanging in strands from a pole; a pot of must and a basket of walnuts below
  var pole=RP(4,py-5,296,py+3);
  for(var i=0;i<n;i++){var x=40+i*(220/(n-1))+RR(R,-6,6),L=RR(R,90,130),nk=Math.round(L/13),w=RR(R,7.5,9),Lp=[],Rp=[];
    for(var k=0;k<=nk*6;k++){var t=k/(nk*6),y=py+14+t*L,bump=0.75+0.25*Math.abs(Math.sin(t*nk*PI)),sw=Math.sin(t*2.2+i)*2;Lp.push([x-w*bump+sw,y]);Rp.push([x+w*bump+sw,y]);}
    var P=Lp.concat(Rp.reverse());P.push([x+2,py+12]);P.push([x-2,py+12]);
    LY(s,sol,P,i%2?2.8:3.4,i%2?f*70:f*-70);LS(s,sol,[[x,py+12],[x,py+3]]);LS(s,sol,[[x,py+L+14],[x+2,py+L+22]]);}
  LY(s,sol,pole,1.6,0);
  var gy=RR(R,176,180);var pot=prof49(150-f*90,gy,[[0,26],[8,32],[30,32],[38,28],[40,30]]);LY(s,sol,EP(150-f*90,gy-40,30,5),0);LY(s,sol,pot,2.2,90);
  var bx=150+f*92;lumps(s,sol,R,bx-26,bx+26,gy-20,6,6,1.4);var bk=[[bx-30,gy-20],[bx+30,gy-20],[bx+24,gy],[bx-24,gy]];clipIn(s,[hatch(bk,3,45),hatch(bk,3,-45)].reduce(function(a,b){return a.concat(b);},[]),bk,sol.slice());LY(s,sol,bk,0);
  var bg=[];bg.push(brickS(4,4,296,gy,RR(R,22,26),RR(R,11,13)));bg.push([[4,gy],[296,gy]]);A(bg,hatch(RP(4,gy,296,196),3.6,8));behind(s,bg,sol);return s;});

S('Zongzi tied with string',['Dragon Boat Morning','Bundles in Bamboo Leaf','Sticky Rice Pyramids','Hung to Cool','Fifth Month, Fifth Day'],function(R){
  var s=[],sol=[],f=f48(R),kx=150+f*RR(R,-40,-26),ky=RR(R,22,28),ty=RR(R,166,170);
  // a bunch of leaf-wrapped pyramids hanging on their strings from one knot, and an opened one on a plate showing rice
  var n=5,pos=[];for(var i=0;i<n;i++){pos.push([kx+(i-2)*30+RR(R,-4,4),ky+84+Math.abs(i-2)*-10+RR(R,-6,6)]);}
  pos.sort(function(p,q){return q[1]-p[1];});
  pos.forEach(function(p,i){var sz=RR(R,20,24),a=RR(R,-0.25,0.25);var T=rot([[p[0],p[1]-sz],[p[0]+sz,p[1]+sz*0.7],[p[0]-sz,p[1]+sz*0.7]],p[0],p[1],a);
    var rib=[];for(var k=1;k<7;k++){rib.push(lerp(T[0],T[1],k/7),lerp(T[0],T[2],k/7));}var st=[lerp(T[0],T[1],0.55),lerp(T[0],T[2],0.6)];
    LS(s,sol,st);LS(s,sol,[lerp(T[1],T[2],0.4),lerp(T[0],T[1],0.25)]);clipIn(s,[rib],T,sol.slice());if(i%2)shX(s,sol,T,p[0],p[0]+f*sz,1.6,f*60);LY(s,sol,T,0);LS(s,sol,[T[0],[kx,ky]]);});
  LY(s,sol,EP(kx,ky,4,4),0);LS(s,sol,[[kx,ky-4],[kx,4]]);
  var px=150+f*92,pb=ty-6;var op=[[px-30,pb-8],[px-4,pb-40],[px+24,pb-8]];var rice=[[px-18,pb-10],[px-4,pb-34],[px+12,pb-10]];LY(s,sol,rice,0);var dots=[];for(var k3=0;k3<8;k3++)dots.push([px-8+RR(R,0,14),pb-14-RR(R,0,14)]);
  LS(s,sol,dots.reduce(function(a,d){return a.concat([d,[d[0]+2,d[1]-1],d]);},[[px-4,pb-34]]));
  LY(s,sol,[[px-30,pb-8],[px-48,pb-2],[px-18,pb-10]],1.4,30);LY(s,sol,[[px+12,pb-10],[px+46,pb-4],[px+24,pb-8]],1.4,-30);LY(s,sol,op,0);plateS(s,sol,px,pb,48);
  var cx2=150-f*104;cylS(s,sol,cx2,ty-2,22,34,2.4,90);LS(s,sol,steam(cx2,ty-44,30,1));
  wallT(s,R,ty,sol);return s;});

S('Gaiwan with tea bowls',['Lid Tilted to Pour','Third Infusion','Leaves Unfurling','Tea Tray, Bamboo Slats','Gongfu Afternoon'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,150,156),tc=[150,ty-16];
  // a lidded tea bowl on its saucer, a glass pitcher, three small cups on a slatted bamboo tray, a clay tea pet
  var gx=150-f*48,gb=ty-24;var lidK=EP(gx,gb-62,5,3);LY(s,sol,lidK,0);var lid=[[gx-34,gb-46]].concat(arc(gx,gb-46,34,16,PI,TAU)).concat([[gx+34,gb-46]]);LY(s,sol,EP(gx,gb-46,34,6),0);LY(s,sol,lid,0);clipIn(s,[hatch(lid,1.8,f*70)],RP(f>0?gx+8:gx-40,gb-70,f>0?gx+40:gx-8,gb-40),sol.slice());
  var bowl=prof49(gx,gb-8,[[0,12],[6,18],[22,30],[36,38]]);shX(s,sol,bowl,gx+f*14,gx+f*38,1.8,90);LY(s,sol,bowl,0);LY(s,sol,band49(gx,gb-8,44,8,4),0);LY(s,sol,EP(gx,gb-8,44,8),0);
  var px=150+f*40,pb=ty-24;var pit=prof49(px,pb,[[0,18],[30,20],[42,16],[48,18]]);var spt=[[px+f*16,pb-46],[px+f*30,pb-52],[px+f*18,pb-40]];LY(s,sol,spt,0);var tea=RP(px-18,pb-26,px+18,pb);LY(s,sol,EP(px,pb-48,18,4),0);clipIn(s,[rows(px-20,px+20,pb-26,pb,2)],pit,sol.slice());LS(s,sol,[[px-19,pb-26],[px+19,pb-26]]);LY(s,sol,pit,0);
  for(var i=0;i<3;i++){var cx=150+f*(90+i*0)+(i-1)*0,cy=pb+(i-1)*0;var ux=150+f*(86)+(i-1)*24*f,ub=ty-24+(i===1?-4:4);var cup=prof49(ux,ub,[[0,6],[4,10],[14,12]]);LY(s,sol,EP(ux,ub-14,12,3),0);LY(s,sol,cup,1.6,90);}
  var pet=[150-f*118,ty-24];LY(s,sol,blob([[pet[0]-14,pet[1]],[pet[0]-10,pet[1]-14],[pet[0]+4,pet[1]-18],[pet[0]+14,pet[1]-8],[pet[0]+14,pet[1]]],5),1.6,45);
  var tray=[[30,ty-24],[270,ty-24],[284,ty-8],[16,ty-8]];LS(s,sol,zz(22,278,ty-23,ty-9,5));LY(s,sol,tray,0);LY(s,sol,RP(16,ty-8,284,ty-2),1.4,0);
  wallT(s,R,ty,sol);return s;});

S('Mate gourd and bombilla',['Passed to the Left','Cebador\'s Turn','Pampas Morning','Yerba and Hot Water','Silver Straw, Rough Gourd'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,152,158),gx=150-f*36,gb=ty-10;
  // a round gourd cup with a silver rim and a straw, a tall flask, a paper bag of yerba, a kettle on a little stove
  var gr=34;var rim=EP(gx,gb-66,22,6);var str=[[gx+f*6,gb-64],[gx+f*36,gb-132]];LY(s,sol,strip45([gx+f*36,gb-132],[gx+f*44,gb-140],3,3),0);LY(s,sol,strip45(str[0],str[1],2.2,1.6),0);
  LY(s,sol,EP(gx,gb-66,18,4),0);LY(s,sol,rim,0);LY(s,sol,RP(gx-22,gb-72,gx+22,gb-64).map(function(p){return p;}),1.2,90);
  var gd=blob([[gx-22,gb-64],[gx-36,gb-40],[gx-30,gb-8],[gx,gb],[gx+30,gb-8],[gx+36,gb-40],[gx+22,gb-64]],6);
  var pat=[];for(var k=0;k<5;k++){var yy=gb-50+k*9;pat.push(wave(gx-36,gx+36,yy,2,12,k));}clipIn(s,pat,gd,sol.slice());shX(s,sol,gd,gx+f*14,gx+f*40,1.8,80);LY(s,sol,gd,0);
  var fx=150+f*52,fb=ty-6;var cupT=prof49(fx,fb-104,[[0,16],[14,15],[18,13]]);LY(s,sol,EP(fx,fb-122,13,3),0);LY(s,sol,cupT,1.6,90);var fl=RP(fx-18,fb-104,fx+18,fb);clipIn(s,[rows(fx-18,fx+18,fb-90,fb-40,3)],fl,sol.slice());LS(s,sol,[[fx-18,fb-90],[fx+18,fb-90]]);LS(s,sol,[[fx-18,fb-40],[fx+18,fb-40]]);sh47(s,sol,fl,f,0.3,1.8,90);LY(s,sol,fl,0);
  var bx=150+f*106,bb=ty-6;var bag=[[bx-20,bb],[bx-20,bb-62],[bx-14,bb-70],[bx+14,bb-70],[bx+20,bb-62],[bx+20,bb]];LS(s,sol,[[bx-14,bb-70],[bx-10,bb-62],[bx-6,bb-70],[bx-2,bb-62],[bx+2,bb-70],[bx+6,bb-62],[bx+10,bb-70],[bx+14,bb-62]]);LY(s,sol,RP(bx-12,bb-46,bx+12,bb-24),0);LY(s,sol,bag,2.6,f*-30);
  var lx=150-f*108;LY(s,sol,prof49(lx,ty-14,[[0,22],[18,24],[30,14],[34,6]]),2,90);LY(s,sol,strip45([lx+f*20,ty-30],[lx+f*40,ty-50],4,2),0);LY(s,sol,RP(lx-26,ty-14,lx+26,ty-6),1.4,0);
  wallT(s,R,ty,sol);return s;});

S('Fire dogs on a hearth',['Logs on the Andirons','Brass Knobs Glowing','Fireback Rampant','Evening Blaze','Iron Sentinels'],function(R){
  var s=[],sol=[],f=f48(R),hy=RR(R,158,164),ox=60,ox1=240,oy=RR(R,52,58);
  // a stone fireplace: two andirons with brass finials, logs across them, flames, a cast fireback; tools on a stand, mantel above
  [ox+40,ox1-40].forEach(function(x){LY(s,sol,EP(x,hy-58,7,7),0);LY(s,sol,EP(x,hy-46,5,4),1.2,90);LY(s,sol,[[x-3,hy-42],[x+3,hy-42],[x+4,hy-14],[x-4,hy-14]],1.2,90);LY(s,sol,[[x-4,hy-14],[x+4,hy-14],[x+18,hy],[x+12,hy],[x,hy-8],[x-12,hy],[x-18,hy]],0);});
  var logs=[[ox+20,hy-34,ox1-20,hy-24],[ox+30,hy-46,ox1-40,hy-34]];logs.forEach(function(L){var P=RP(L[0],L[1],L[2],L[3]);LY(s,sol,EP(L[0],(L[1]+L[3])/2,4,(L[3]-L[1])/2),0);LS(s,sol,spiral(L[0],(L[1]+L[3])/2,0.5,3,1.5,0));LY(s,sol,P,2.2,f*8);});
  LS(s,sol,flames49(ox+30,ox1-30,hy-46,RR(R,40,54),R));
  var fb=[[110,hy-46],[110,oy+30],[120,oy+16],[180,oy+16],[190,oy+30],[190,hy-46]];LS(s,sol,EP(150,oy+50,16,20));LS(s,sol,[[150,oy+30],[150,oy+70]]);LY(s,sol,fb,0);
  var op=[[ox,hy],[ox,oy+20]].concat(arc(150,oy+20,90,20,PI,TAU)).concat([[ox1,hy]]);
  var inner=[];A(inner,rows(ox+2,ox1-2,oy+6,hy-4,4));clipIn(s,[inner],op,sol.slice());
  var tx=150+f*118;LY(s,sol,[[tx-2,hy-90],[tx+2,hy-90],[tx+2,hy-6],[tx-2,hy-6]],0);LY(s,sol,EP(tx,hy-94,4,4),0);[-10,0,10].forEach(function(d){LS(s,sol,[[tx,hy-84],[tx+d,hy-80],[tx+d*1.4,hy-14]]);});LY(s,sol,EP(tx,hy-4,14,3),0);
  var mant=RP(ox-30,oy-14,ox1+30,oy);LY(s,sol,mant,1.8,0);LY(s,sol,RP(ox-24,oy,ox-4,hy),0);LY(s,sol,RP(ox1+4,oy,ox1+24,hy),0);
  var st=[];A(st,bricks(ox-24,oy,ox-4,hy,20,10));A(st,bricks(ox1+4,oy,ox1+24,hy,20,10));behind(s,st,sol.slice(0,-3).concat([op]));
  LS(s,sol,OP(op));sol.push(op);
  var hearth=[[ox-40,hy],[ox1+40,hy],[ox1+52,hy+12],[ox-52,hy+12]];LY(s,sol,hearth,0);
  room(s,R,hy+12,sol);return s;});

S('Pot crane over the fire',['Swing It Over the Flames','Trammel and Kettle','Farmhouse Hearth','Stew Since Morning','Iron Arm on the Wall'],function(R){
  var s=[],sol=[],f=f48(R),hy=RR(R,164,170),px=150-f*92,ay=RR(R,48,54),cx=150+f*RR(R,0,14);
  // a wide open hearth: an iron crane pivoting from the side wall, a notched trammel hook, a cauldron hanging over a log fire
  var cb=hy-30,cr=30;var pot=[[cx-cr,cb-40]].concat(arc(cx,cb-40,cr,46,PI,0).reverse().map(function(p){return [p[0],Math.max(cb-40,Math.min(p[1],cb))];}));pot=[[cx-cr,cb-40],[cx-cr+2,cb-18]].concat(arc(cx,cb-18,cr-2,18,PI,0)).concat([[cx+cr,cb-40]]);
  LY(s,sol,EP(cx,cb-40,cr,6),0);LS(s,sol,arc(cx,cb-40,cr,30,PI,TAU));shX(s,sol,pot,cx+f*8,cx+f*cr,1.6,90);LY(s,sol,pot,0);
  LS(s,sol,flames49(cx-44,cx+44,hy-6,RR(R,18,24),R));
  [[cx-48,hy-12,cx+34,hy-4],[cx-30,hy-6,cx+50,hy+2]].forEach(function(L){LY(s,sol,RP(L[0],L[1],L[2],L[3]),2,0);});
  var tram=[];for(var y=ay+8;y<cb-72;y+=7)tram.push([cx-3,y],[cx+3,y+3],[cx-3,y+6]);LS(s,sol,[[cx,ay]].concat(tram).concat([[cx,cb-72],[cx,cb-66]]).concat(arc(cx+4,cb-66,4,4,PI,PI*2)));
  LY(s,sol,RP(px-4,ay-14,px+4,hy-10),1.4,90);LY(s,sol,RP(px,ay-4,cx+f*20,ay+4).map(function(p){return [Math.min(p[0],Math.max(p[0],0)),p[1]];}),1.4,0);
  var br=strip45([px,hy-70],[lerp([px,ay],[cx,ay],0.6)[0],ay+4],3,3);LY(s,sol,br,0);LS(s,sol,[[px,ay+4],[px+f*20,ay+28],[lerp([px,ay],[cx,ay],0.3)[0],ay+4]]);
  var mant=RP(4,ay-30,296,ay-16);LY(s,sol,mant,0);LS(s,sol,zz(6,294,ay-28,ay-18,8));
  var bg=[];bg.push(brickS(4,ay-16,296,hy,RR(R,18,22),RR(R,10,12)));behind(s,bg,sol);
  var fl=[];floorS(fl,R,hy+4,RI(R,12,16));fl.push([[4,hy+4],[296,hy+4]]);behind(s,fl,sol);
  var top=[];A(top,rows(4,296,6,ay-32,RR(R,6,7)));behind(s,top,sol);return s;});

S('Valet stand with a jacket',['Ready for Morning','Pressed and Waiting','Gentleman\'s Butler','Tie on the Bar','Laid Out the Night Before'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,172,176),cx=150+f*RR(R,-20,-6),top=RR(R,30,36);
  // a wooden valet stand: shaped shoulder hanger with a jacket, a trouser bar, a little tray for keys and a watch, shoes beside it
  var sw=64;var shoulder=[[cx-sw,top+18],[cx,top+6],[cx+sw,top+18]];
  var jk=[[cx-sw-2,top+16],[cx-sw-8,top+110],[cx-20,top+116],[cx,top+72],[cx+20,top+116],[cx+sw+8,top+110],[cx+sw+2,top+16],[cx+14,top+6],[cx,top+30],[cx-14,top+6]];
  var lap=[[cx-14,top+6],[cx-6,top+54],[cx,top+72],[cx-22,top+40],[cx-30,top+22]];var lap2=lap.map(function(p){return [2*cx-p[0],p[1]];});
  LY(s,sol,lap,0);LY(s,sol,lap2,0);[top+84,top+98].forEach(function(y){LY(s,sol,EP(cx-6,y,2.4,2.4),0);});
  [[cx-sw+6,top+80],[cx+sw-30,top+80]].forEach(function(p){LS(s,sol,[[p[0],p[1]],[p[0]+24,p[1]]]);});LS(s,sol,[[cx-sw+10,top+38],[cx-sw+30,top+38]]);
  var sleeve=[[cx-sw-2,top+20],[cx-sw-10,top+104]];LS(s,sol,sleeve);LS(s,sol,sleeve.map(function(p){return [2*cx-p[0],p[1]];}));
  shX(s,sol,jk,cx+f*20,cx+f*(sw+10),2.2,90);LY(s,sol,jk,0);LY(s,sol,EP(cx,top+2,4,4),0);LS(s,sol,[[cx,top-2],[cx,top-12]].concat(arc(cx+6,top-12,6,6,PI,TAU)));
  var bar=RP(cx-50,top+128,cx+50,top+134);var tr=[[cx-40,top+130],[cx-44,top+150],[cx+44,top+150],[cx+40,top+130]];clipIn(s,[hatch(tr,3,f*60)],tr,sol.slice());LY(s,sol,tr,0);LY(s,sol,bar,0);
  var tray=[[cx-26,fy-34],[cx+26,fy-34],[cx+22,fy-26],[cx-22,fy-26]];LY(s,sol,EP(cx+f*8,fy-36,5,2),0);LY(s,sol,tray,1.4,0);
  LY(s,sol,RP(cx-3,top+8,cx+3,fy-8),1.2,90);LY(s,sol,[[cx-40,fy],[cx-30,fy-8],[cx+30,fy-8],[cx+40,fy]],0);
  var sx=cx-f*(sw+40);[0,1].forEach(function(i){var x=sx+i*f*26;LY(s,sol,[[x-10,fy],[x-10,fy-12],[x-4,fy-18],[x+14*f,fy-14],[x+24*f,fy-6],[x+24*f,fy]].map(function(p){return p;}),1.6,0);});
  room(s,R,fy,sol);return s;});

S('Drinking horn on a stand',['Silver at the Rim','Mead Hall','Hornful of Ale','Raised to the Rafters','Banded and Polished'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,150,156),cx=150-f*RR(R,6,16);
  // a curved horn with silver bands on a footed iron stand, a jug, a loaf and a candle on a planked table
  var sp=curve([[cx-f*80,ty-96],[cx-f*30,ty-58],[cx+f*30,ty-54],[cx+f*72,ty-82],[cx+f*86,ty-104]],8);
  var hn=tube(sp,function(u){return 22*(1-u)+1.4;});var mouth=EP(cx-f*80,ty-96,8,22);mouth=rot(mouth,cx-f*80,ty-96,f*0.5);
  LY(s,sol,mouth,0);LS(s,sol,scaleAbout(mouth,cx-f*80,ty-96,0.6));
  [0.12,0.45,0.85].forEach(function(t){var i=Math.round(t*(sp.length-1)),c=sp[i],w=22*(1-t)+3,d=sp[Math.min(sp.length-1,i+1)],dx=d[0]-c[0],dy=d[1]-c[1],l=Math.hypot(dx,dy)||1;var nx=-dy/l,ny=dx/l,tx=dx/l*4,tyy=dy/l*4;
    var B=[[c[0]+nx*w,c[1]+ny*w],[c[0]-nx*w,c[1]-ny*w],[c[0]-nx*w+tx,c[1]-ny*w+tyy],[c[0]+nx*w+tx,c[1]+ny*w+tyy]];LY(s,sol,B,1.2,0);});
  clipIn(s,[hatch(hn.P,2,f*50)],RP(cx-90,ty-60,cx+90,ty-40),sol.slice());LY(s,sol,hn.P,0);
  [[-26,0],[30,0]].forEach(function(d){var x=cx+f*d[0];LS(s,sol,[[x,ty-56],[x-8,ty-30],[x-14,ty-6]]);LS(s,sol,[[x,ty-56],[x+8,ty-30],[x+14,ty-6]]);LS(s,sol,arc(x,ty-56,10,6,0,PI));});LS(s,sol,[[cx-f*40,ty-12],[cx+f*44,ty-12]]);
  var jx=150+f*96;var jug=prof49(jx,ty-8,[[0,20],[30,26],[56,16],[66,12]]);LY(s,sol,arc(jx+f*24,ty-40,10,18,-PI/2,PI/2).map(function(p){return [f>0?p[0]:2*jx-p[0],p[1]];}),0);LY(s,sol,EP(jx,ty-74,12,3),0);sh47(s,sol,jug,f,0.35,1.8,90);LY(s,sol,jug,0);
  var lx=150-f*104;var loaf=[[lx-30,ty-8]].concat(arc(lx,ty-8,30,26,PI,TAU)).concat([[lx+30,ty-8]]);LS(s,sol,[[lx-14,ty-24],[lx-8,ty-30]]);LS(s,sol,[[lx,ty-28],[lx+6,ty-32]]);LS(s,sol,[[lx+12,ty-24],[lx+18,ty-28]]);LY(s,sol,loaf,0);
  var c2=150-f*60;LY(s,sol,RP(c2-5,ty-56,c2+5,ty-8),1.4,90);LY(s,sol,lens([c2,ty-58],[c2,ty-74],3),0);LY(s,sol,EP(c2,ty-8,12,3),0);
  wallT(s,R,ty,sol);return s;});

S('Tapestry frame half-woven',['Weft Over Warp','Halfway to the Hunt','Butterflies of Wool','Under the Heddle Bar','Picture Growing Upward'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,176,180),x0=70,x1=230,y0=RR(R,22,28),y1=fy-36,wy=RR(R,90,104);
  // an upright tapestry loom: two posts, beams, warp threads; the lower part woven with hills, trees and a sun; yarn bobbins hanging; a comb beater and stool
  var woven=RP(x0+8,wy,x1-8,y1-6);
  var hill=[[x0+8,y1-30]];for(var x=x0+8;x<=x1-8;x+=6)hill.push([x,y1-30-14*Math.sin((x-x0)/34)-6*Math.sin((x-x0)/13)]);
  var sky2=hill.concat([[x1-8,wy],[x0+8,wy]]);var gr=hill.concat([[x1-8,y1-6],[x0+8,y1-6]]);
  var sun=EP(x1-46,wy+22,12,12);LY(s,sol,sun,1.4,0);
  var tr=[x0+44,y1-36];LY(s,sol,[[tr[0]-14,tr[1]-6],[tr[0],tr[1]-40],[tr[0]+14,tr[1]-6]],1.6,f*45);
  clipIn(s,[zz(x0+8,x1-8,wy,y1-6,4.4)],gr,sol.slice());clipIn(s,[rows(x0+8,x1-8,wy+2,y1-30,4.4)],sky2,sol.slice());LS(s,sol,hill);LY(s,sol,woven,0);
  var nb=RI(R,4,6);for(var i=0;i<nb;i++){var bx=x0+20+i*(x1-x0-40)/(nb-1)+RR(R,-4,4),bl=RR(R,16,30);LS(s,sol,[[bx,wy],[bx,wy+bl]]);LY(s,sol,lens([bx,wy+bl],[bx,wy+bl+16],4),1,90);}
  var warp=zz(x0+10,x1-10,y0+16,wy,4.4);LS(s,sol,warp);
  LY(s,sol,RP(x0+4,y0+40,x1-4,y0+46),0);
  [[x0-10,y0,x1+10,y0+14],[x0-10,y1-6,x1+10,y1+6]].forEach(function(q){LY(s,sol,RP(q[0],q[1],q[2],q[3]),2,0);});
  [x0-6,x1+6].forEach(function(x){LY(s,sol,RP(x-6,y0-8,x+6,fy),2,90);LY(s,sol,RP(x-20,fy-6,x+20,fy),0);});
  var cb=[150+f*124,fy-40];var comb=[[cb[0]-14,cb[1]],[cb[0]+14,cb[1]],[cb[0]+14,cb[1]+10],[cb[0]-14,cb[1]+10]];LY(s,sol,RP(cb[0]-4,cb[1]-30,cb[0]+4,cb[1]),0);LS(s,sol,zz(cb[0]-12,cb[0]+12,cb[1]+10,cb[1]+22,3));LY(s,sol,comb,1.2,0);
  var stx=150-f*116;LY(s,sol,RP(stx-24,fy-40,stx+24,fy-32),1.4,0);LS(s,sol,[[stx-20,fy-32],[stx-24,fy]]);LS(s,sol,[[stx+20,fy-32],[stx+24,fy]]);
  room(s,R,fy,sol);return s;});

S('Quilting frame with a quilt',['Stitches by Lamplight','Bee Around the Frame','Log Cabin Blocks','Rolled a Row at a Time','Winter Work'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,178,182),ty=RR(R,96,104);
  // a long quilting frame on trestles with a patchwork quilt stretched in it: blocks, triangles, quilting lines; a chair and a work basket
  var Q=[[44,ty-34],[256,ty-34],[284,ty+26],[16,ty+26]];var n=6,m=3;
  var tri=[];for(var i=0;i<n;i++)for(var j=0;j<m;j++){var a=bil(Q,i/n,j/m),b=bil(Q,(i+1)/n,j/m),c=bil(Q,(i+1)/n,(j+1)/m),d=bil(Q,i/n,(j+1)/m);var ce=bil(Q,(i+0.5)/n,(j+0.5)/m);
    if((i+j)%2===0){var T=[a,b,d];clipIn(s,[hatch(T,2.8,f*40)],T,sol.slice());}else{var D=[lerp(a,b,0.5),lerp(b,c,0.5),lerp(c,d,0.5),lerp(d,a,0.5)];LY(s,sol,D,2.8,90);}}
  var grid=[];for(var i2=0;i2<=n;i2++)grid.push([bil(Q,i2/n,0),bil(Q,i2/n,1)]);for(var j2=0;j2<=m;j2++)grid.push([bil(Q,0,j2/m),bil(Q,1,j2/m)]);grid.forEach(function(g){LS(s,sol,g);});
  var ndl=bil(Q,0.62,0.4);LS(s,sol,[ndl,[ndl[0]+10,ndl[1]-14],[ndl[0]+18,ndl[1]-30]]);LY(s,sol,EP(bil(Q,0.4,0.6)[0],bil(Q,0.4,0.6)[1],12,4),0);
  LY(s,sol,Q,0);
  [[Q[0],Q[3]],[Q[1],Q[2]]].forEach(function(e){LY(s,sol,strip45([e[0][0],e[0][1]-4],[e[1][0],e[1][1]+4],4,5),0);});
  LY(s,sol,RP(14,ty+26,286,ty+32),1.2,0);LY(s,sol,RP(40,ty-40,260,ty-34),1.2,0);
  [40,260].forEach(function(x){LY(s,sol,[[x-4,ty+32],[x+4,ty+32],[x+14,fy],[x+8,fy],[x,ty+50],[x-8,fy],[x-14,fy]],1.6,90);});
  var bx=150+f*20;var bk=[[bx-26,fy-28],[bx+26,fy-28],[bx+20,fy],[bx-20,fy]];LY(s,sol,EP(bx-6,fy-30,8,4),0);LY(s,sol,EP(bx+10,fy-31,7,4),0);clipIn(s,[hatch(bk,3,45),hatch(bk,3,-45)].reduce(function(a,b){return a.concat(b);},[]),bk,sol.slice());LY(s,sol,bk,0);
  room(s,R,fy,sol);return s;});

S('Pantograph on a drawing board',['Copied Twice the Size','Trace Here, Draw There','Linkage of the Draughtsman','Enlarging the Plan','Four Arms, One Pencil'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,166,170);
  // a slanted drawing board with a small sketch of a house and its doubled copy, the jointed pantograph arms with tracer and pencil
  var B=[[26,ty-128],[274,ty-128],[290,ty-18],[10,ty-18]];
  var piv=bil(B,f>0?0.06:0.94,0.12),tp=bil(B,f>0?0.42:0.58,0.55),pp=bil(B,f>0?0.82:0.18,0.85);
  function hs(o,sc){var h=[[o[0],o[1]],[o[0]+30*sc,o[1]],[o[0]+30*sc,o[1]-20*sc],[o[0]+15*sc,o[1]-34*sc],[o[0],o[1]-20*sc],[o[0],o[1]]];return h;}
  var h1o=[tp[0]-10,tp[1]+8],h2o=[pp[0]-20,pp[1]+16];
  var mid=lerp(piv,pp,0.5),jt=[mid[0]+f*10,mid[1]-34],jt2=[lerp(piv,tp,0.5)[0]+f*6,lerp(piv,tp,0.5)[1]-18];
  [[piv,jt],[jt,pp],[jt2,tp],[tp,lerp(jt,pp,0.5)]].forEach(function(a){LY(s,sol,strip45(a[0],a[1],2,2),0);});
  [piv,jt,jt2,tp,pp].forEach(function(p){LY(s,sol,EP(p[0],p[1],3.4,3.4),0);});LY(s,sol,RP(pp[0]-3,pp[1]-18,pp[0]+3,pp[1]-4),1,90);
  [h1o,h2o].forEach(function(o,i){var sc=i?2:1;var h=hs([o[0]-15*sc,o[1]],sc);LS(s,sol,h);LS(s,sol,RP(o[0]-15*sc+11*sc,o[1]-12*sc,o[0]-15*sc+19*sc,o[1]));LS(s,sol,[[o[0]-15*sc,o[1]-20*sc],[o[0]+15*sc,o[1]-20*sc]]);});
  var pap=[bil(B,0.3,0.2),bil(B,0.98,0.2),bil(B,0.98,0.96),bil(B,0.3,0.96)];if(f<0)pap=[bil(B,0.02,0.2),bil(B,0.7,0.2),bil(B,0.7,0.96),bil(B,0.02,0.96)];
  [[0,0],[1,0],[1,1],[0,1]].forEach(function(c){var p=bil(pap,c[0]*0.96+0.02,c[1]*0.9+0.05);LS(s,sol,EP(p[0],p[1],2,2));});LY(s,sol,pap,0);
  var rl=[bil(B,0,0.04),bil(B,1,0.04),bil(B,1,0.12),bil(B,0,0.12)];LS(s,sol,(function(){var p=[];for(var k=1;k<40;k++){var a=bil(rl,k/40,0),b=bil(rl,k/40,k%5?0.3:0.6);p.push(a,b,a);}return p;})());LY(s,sol,rl,0);
  clipIn(s,[hatch(B,5.5,90)],B,sol.slice());LY(s,sol,B,0);LY(s,sol,[[10,ty-18],[290,ty-18],[290,ty-10],[10,ty-10]],1.4,0);
  var pc=[150+f*60,ty-6];LY(s,sol,strip45([pc[0]-30,pc[1]],[pc[0]+30,pc[1]-2],2.6,2.6),0);
  wallT(s,R,ty-4,sol);return s;});

S('Pit saw over a saw pit',['Top Man, Bottom Man','Planks from a Trunk','Sawdust in the Pit','Long Blade, Slow Stroke','Village Saw Yard'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,128,134),ly=gy-30,lr=16,sx=150+f*RR(R,10,30);
  // a squared log on cross bearers over a plank-lined pit, the long two-handled saw standing in the cut; a roofed shed, planks stacked
  var saw=[[sx-3,ly-70],[sx+3,ly-70],[sx+4,gy+56],[sx-4,gy+56]];var th=RP(sx-18,ly-76,sx+18,ly-70),bh=RP(sx-14,gy+56,sx+14,gy+61);LY(s,sol,th,1.2,0);LY(s,sol,bh,1.2,0);LS(s,sol,(function(){var p=[];for(var y=ly-66;y<gy+54;y+=4)p.push([sx+3,y],[sx+6,y+2],[sx+3,y+4]);return p;})());LY(s,sol,saw,0);
  var lg=[[30,ly-lr],[270,ly-lr],[270,ly+lr],[30,ly+lr]];var end=EP(30,ly,6,lr);LY(s,sol,end,0);LS(s,sol,spiral(30,ly,1,lr*0.3,2.5,0).map(function(p){return [30+(p[0]-30)*0.35,ly+(p[1]-ly)*1.0];}));
  LS(s,sol,[[30,ly-2],[270,ly-2]]);clipIn(s,[hatch(RP(30,ly+2,270,ly+lr),2.2,f*10)],lg,sol.slice());clipIn(s,[wave(30,270,ly-9,1.4,14,0),wave(30,270,ly-12,1.2,22,1)],lg,sol.slice());LY(s,sol,lg,0);
  [70,230].forEach(function(x){LY(s,sol,RP(x-8,gy-14,x+8,gy),1.6,90);});
  var pit=[[50,gy],[250,gy],[250,196],[50,196]];var inside=[];A(inside,planks(52,gy+2,248,195,RR(R,9,11),false));inside.push(zz(60,240,gy+70,194,6).slice(0,0));
  var dust=[];for(var x2=60;x2<240;x2+=14)dust.push([x2,188],[x2+7,184]);clipIn(s,[dust],pit,sol.slice());clipIn(s,inside,pit,sol.slice());LY(s,sol,pit,0);
  var shed=[[16,4],[284,4],[284,16],[16,16]];var posts=[RP(20,16,28,gy),RP(272,16,280,gy)];posts.forEach(function(P){LY(s,sol,P,1.4,90);});clipIn(s,[scallopRows(16,284,4,16,10,4)],shed,sol.slice());LY(s,sol,shed,0);
  var stack=150-f*120;for(var k=0;k<5;k++)LY(s,sol,RP(stack-26,gy-6-k*6,stack+26,gy-k*6),0);
  var bg=[];gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,16,26),5);behind(s,bg,sol);sky(s,R,gy-3,sol);return s;});

S('Ox yoke on a barn wall',['Two Bows and a Beam','Retired from the Plough','Pair of Oxen, Long Ago','Elm, Worn Smooth','Hung Up for Good'],function(R){
  var s=[],sol=[],f=f48(R),yy=RR(R,58,66),gy=RR(R,174,178);
  // a carved double yoke hung on two pegs: the heavy curved beam with neck hollows, two bentwood U-bows, an iron ring; rope, lantern and bench
  var beam=[];var top=[],bot=[];for(var x=36;x<=264;x+=6){var t=(x-150)/114;top.push([x,yy-10+8*t*t]);var dip=Math.exp(-Math.pow((x-100)/24,2))+Math.exp(-Math.pow((x-200)/24,2));bot.push([x,yy+14+8*t*t-10*dip]);}beam=top.concat(bot.reverse());
  var ring=circle(150,yy+28,8);LY(s,sol,ring,0);LS(s,sol,[[150,yy+14],[150,yy+20]]);
  [100,200].forEach(function(cx){var U=tube(curve([[cx-22,yy],[cx-24,yy+44],[cx,yy+66],[cx+24,yy+44],[cx+22,yy]],6),function(){return 3;}).P;LY(s,sol,U,1.2,90);LY(s,sol,EP(cx-22,yy-12,3,3),0);LY(s,sol,EP(cx+22,yy-12,3,3),0);});
  clipIn(s,[hatch(beam,2,f*15)],RP(30,yy+2,270,yy+30),sol.slice());LS(s,sol,wave(40,260,yy-2,1,30,0));LY(s,sol,beam,0);
  [70,230].forEach(function(x){LY(s,sol,EP(x,yy-14,5,5),1,0);});
  var rx=150+f*110,ry=yy+64;var coil=[];for(var k=0;k<5;k++)A(coil,arc(rx,ry+k*1.6,18-k,26,-PI/2,PI*1.5));LS(s,sol,[[rx,ry-30],[rx,ry-26]].concat(coil));LY(s,sol,EP(rx,ry-32,3,3),0);
  var lx=150-f*112,lyy=yy+60;LY(s,sol,RP(lx-10,lyy,lx+10,lyy+26),1.4,90);LY(s,sol,[[lx-12,lyy],[lx,lyy-10],[lx+12,lyy]],0);LS(s,sol,arc(lx,lyy-10,6,8,PI,TAU));
  var bench=RP(40,gy-36,260,gy-28);LY(s,sol,bench,1.6,0);[56,244].forEach(function(x){LY(s,sol,RP(x-4,gy-28,x+4,gy),1.2,90);});
  var bg=[];A(bg,planks(4,4,296,gy,RR(R,14,17),true));bg.push([[4,gy],[296,gy]]);A(bg,hatch(RP(4,gy,296,196),3.4,-8));behind(s,bg,sol);return s;});

S('Horse collar and hames',['Tack Room Peg','Brass Knobs, Leather Pad','Heavy Horse Gear','Ready for the Furrow','Collar Hung to Dry'],function(R){
  var s=[],sol=[],f=f48(R),cx=150-f*RR(R,24,34),cy=RR(R,88,96),gy=RR(R,176,180);
  // a padded leather collar hanging on a peg, the curved hames along it with brass knobs and rings; a bridle, a bucket and a pitchfork beside it
  var out=blob([[cx,cy-62],[cx+40,cy-40],[cx+46,cy+10],[cx+30,cy+56],[cx,cy+66],[cx-30,cy+56],[cx-46,cy+10],[cx-40,cy-40]],6);
  var inn=blob([[cx,cy-36],[cx+18,cy-20],[cx+22,cy+16],[cx+12,cy+40],[cx,cy+44],[cx-12,cy+40],[cx-22,cy+16],[cx-18,cy-20]],6);
  [-1,1].forEach(function(sd){var hm=tube(curve([[cx+sd*30,cy-70],[cx+sd*44,cy-30],[cx+sd*46,cy+20],[cx+sd*30,cy+58]],6),function(){return 3;}).P;LY(s,sol,EP(cx+sd*30,cy-74,5,5),0);LY(s,sol,circle(cx+sd*50,cy+4,5),0);LY(s,sol,hm,1.2,90);});
  LY(s,sol,inn,0);HX(s,[out,inn],2.6,f*40);LY(s,sol,out,0);LS(s,sol,blob([[cx,cy-50],[cx+30,cy-30],[cx+34,cy+14],[cx+22,cy+48],[cx,cy+56],[cx-22,cy+48],[cx-34,cy+14],[cx-30,cy-30]],6));
  LY(s,sol,RP(cx-4,cy-68,cx+4,cy-60),0);LY(s,sol,RP(cx-6,cy-74,cx+6,cy-62),0);
  var bx=150+f*70;LS(s,sol,[[bx,30],[bx-10,60],[bx-14,110],[bx,128],[bx+14,110],[bx+10,60],[bx,30]]);LY(s,sol,circle(bx,132,5),0);LY(s,sol,EP(bx,26,4,4),0);LS(s,sol,[[bx-12,80],[bx+12,80]]);
  var kx=150+f*118;cylS(s,sol,kx,gy,20,34,2.2,90);LS(s,sol,arc(kx,gy-34,20,16,PI,TAU));
  var pf=150-f*112;LY(s,sol,strip45([pf,gy-140],[pf+f*4,gy-30],2,2),0);LS(s,sol,[[pf-10,gy-30],[pf-10,gy],[pf-10,gy-30],[pf+f*4,gy-30],[pf+f*4,gy],[pf+f*4,gy-30],[pf+18,gy-30],[pf+18,gy]]);
  var bg=[];A(bg,planks(4,4,296,gy,RR(R,13,16),true));bg.push([[4,gy],[296,gy]]);A(bg,hatch(RP(4,gy,296,196),3.6,12));behind(s,bg,sol);return s;});

// ---- batch 49 chunk B: instruments, vehicles, mammals ----
function wheel49(s,sol,cx,cy,r,n){LY(s,sol,EP(cx,cy,r*0.16,r*0.16),0);var sp=[];for(var k=0;k<n;k++){var a=k*TAU/n;sp.push([cx+Math.cos(a)*r*0.16,cy+Math.sin(a)*r*0.16],[cx+Math.cos(a)*r*0.84,cy+Math.sin(a)*r*0.84],[cx+Math.cos(a+TAU/n)*r*0.84,cy+Math.sin(a+TAU/n)*r*0.84]);}sp.push(sp[0]);LS(s,sol,sp);var P=EP(cx,cy,r,r);LS(s,sol,OP(P));sol.push(P);return P;}
function water49(s,R,sol,wy,hh){var bg=[];bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+5,195,RR(R,5.5,6.5),1.1)));if(hh)hills(bg,R,wy-2,hh,4.5);behind(s,bg,sol);sky(s,R,wy-3,sol);return s;}

S('Morin khuur on a felt rug',['Horse Head Fiddle','Two Strings of Hair','Song of the Steppe','Inside the Ger','Bow at Rest'],function(R){
  var s=[],sol=[],f=f48(R),fy=RR(R,170,176),nx=150-f*RR(R,20,30),top=RR(R,12,16);
  // the horse-head fiddle standing upright: carved horse head at the top, two pegs, long neck, trapezoid sound box with f-holes; bow and rug; lattice wall behind
  var hd=scaleAbout([[nx-6,top+30],[nx-8,top+14],[nx-2,top+4],[nx+f*10,top+2],[nx+f*22,top+10],[nx+f*24,top+16],[nx+f*14,top+16],[nx+f*8,top+22],[nx+6,top+34]],nx,top+34,1.5);
  LY(s,sol,EP(nx+f*12,top+8,1.6,1.6),0);LS(s,sol,[[nx-2,top+4],[nx-6,top-2],[nx+2,top+2]]);clipIn(s,[hatch(hd,1.6,f*45)],RP(nx-10,top,nx+30,top+12),sol.slice());LY(s,sol,hd,0);
  [top+44,top+58].forEach(function(y,i){var sd=i?f:-f;LY(s,sol,[[nx,y-2],[nx+sd*18,y-3],[nx+sd*20,y+1],[nx+sd*18,y+4],[nx,y+3]],0);});
  var bt=fy-74,bb=fy-18;var box=[[nx-24,bt],[nx+24,bt],[nx+36,bb],[nx-36,bb]];
  var tb=150+f*112;LS(s,sol,steam(tb,fy-34,24,0));LY(s,sol,EP(tb,fy-30,18,4),0);LY(s,sol,prof49(tb,fy-8,[[0,10],[8,16],[22,18]]),1.6,90);LY(s,sol,RP(tb-30,fy-8,tb+30,fy-4),0);
  LS(s,sol,[[nx-3,top+34],[nx-3,bb-14]]);LS(s,sol,[[nx+3,top+34],[nx+3,bb-14]]);LY(s,sol,RP(nx-10,bb-30,nx+10,bb-26),0);LY(s,sol,RP(nx-6,bb-14,nx+6,bb-8),0);
  [-1,1].forEach(function(sd){LS(s,sol,[[nx+sd*20,bt+30],[nx+sd*22,bt+40],[nx+sd*18,bt+52],[nx+sd*22,bt+62]]);});
  LY(s,sol,RP(nx-5,top+30,nx+5,bt),1.4,90);clipIn(s,[hatch(box,2.4,f*-60)],RP(f>0?nx+10:nx-44,bt,f>0?nx+44:nx-10,bb),sol.slice());LY(s,sol,box,0);
  LY(s,sol,RP(nx-6,bb,nx+6,bb+8),0);
  var bw=150+f*60;LY(s,sol,strip45([bw,fy-130],[bw+f*40,fy-8],2,2),0);LS(s,sol,[[bw+f*6,fy-122],[bw+f*44,fy-16]]);
  var rug=[[24,fy-6],[276,fy-6],[292,fy+12],[8,fy+12]];var pat=[];for(var x=30;x<272;x+=20)pat.push([x,fy+3],[x+10,fy-3],[x+20,fy+3],[x+10,fy+9],[x,fy+3]);LS(s,sol,pat);LY(s,sol,rug,0);
  var wl=[];H(wl,RP(4,4,296,fy-8),RR(R,13,15),45);H(wl,RP(4,4,296,fy-8),RR(R,13,15),-45);wl.push([[4,fy-8],[296,fy-8]]);behind(s,wl,sol);
  var fl=[];floorS(fl,R,fy+12,RI(R,10,14));behind(s,fl,sol);return s;});

S('Balafon on a mat',['Gourds Beneath the Keys','Wood That Rings','Griot\'s Instrument','Mallets with Rubber Heads','Market Day Music'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,120,128),n=RI(R,13,16);
  // a frame of graded wooden keys tied over a row of calabash resonators, two mallets crossed on top, on a woven mat; a wall behind
  var x0=40,x1=260,keys=[],gs=[];for(var i=0;i<n;i++){var t=i/(n-1),cx=x0+t*(x1-x0),w=(x1-x0)/n*0.8,h=RR(R,0,0)+44-26*t;keys.push([cx,w,h]);}
  var mt=[[150+f*20,ty-30],[150-f*60,ty+12]];[[0,0],[16,-4]].forEach(function(o){var a=[mt[0][0]+o[0],mt[0][1]+o[1]],b=[mt[1][0]+o[0]*2,mt[1][1]+o[1]];LY(s,sol,EP(a[0],a[1],6,6),1.2,0);LY(s,sol,strip45(a,b,1.6,1.6),0);});
  keys.forEach(function(k,i){var P=[[k[0]-k[1]/2,ty-k[2]/2],[k[0]+k[1]/2,ty-k[2]/2],[k[0]+k[1]/2+3,ty+k[2]/2],[k[0]-k[1]/2+3,ty+k[2]/2]];LY(s,sol,P,i%2?1.8:0,90);LS(s,sol,[[k[0]-k[1]/2,ty-k[2]/2+5],[k[0]+k[1]/2,ty-k[2]/2+5]]);});
  LY(s,sol,RP(x0-14,ty-30,x1+14,ty-24),1.4,0);LY(s,sol,RP(x0-14,ty+24,x1+14,ty+30),1.4,0);
  keys.forEach(function(k,i){var r=14-8*i/(n-1);var gc=[k[0],ty+30+r];LY(s,sol,EP(gc[0],gc[1],r,r),0);if(i%3===0)shadeE(s,gc[0],gc[1],r,r,1.8,70,f,0.3);});
  [x0-10,x1+10].forEach(function(x){LY(s,sol,RP(x-4,ty-30,x+4,ty+70),1.4,90);});
  var my=ty+70;var mat=[[10,my],[290,my],[296,196],[4,196]];var wv=[];for(var y=my+4;y<196;y+=6)wv.push(wave(8,292,y,2,10,y));clipIn(s,wv,mat,sol.slice());LY(s,sol,mat,0);
  var wl=[];wl.push(brickS(4,4,296,my,RR(R,30,36),RR(R,14,16)));behind(s,wl,sol);return s;});

S('Talking drum and its stick',['Hourglass of Cords','Squeeze to Change the Pitch','Message to the Next Village','Under the Arm','Hide on Both Heads'],function(R){
  var s=[],sol=[],f=f48(R),cx=150-f*RR(R,20,32),cy=RR(R,92,100),gy=RR(R,172,176);
  // an hourglass drum standing on end: two hide heads, dozens of leather tension cords, a carrying strap, the hooked stick leaning beside; a stool and a woven cloth behind
  var hr=34,h=64,wa=14;var topE=EP(cx,cy-h,hr,9),botE=EP(cx,cy+h,hr,9);
  var cords=[];for(var k=0;k<=16;k++){var t=k/16,a=PI*(1-t),xt=cx+Math.cos(a)*hr,xm=cx+Math.cos(a)*wa;cords.push([xt,cy-h+Math.sin(a)*9],[xm,cy],[xt,cy+h+Math.sin(a)*9]);}
  var stk=[[cx+f*52,cy-60],[cx+f*64,cy-74],[cx+f*76,cy-70]];LY(s,sol,tube(curve([[cx+f*40,gy-4],[cx+f*50,cy-40],[cx+f*58,cy-70],[cx+f*72,cy-78]],6),function(){return 2.4;}).P,0);
  var str=curve([[cx-hr,cy-h+4],[cx-f*70,cy-10],[cx+hr*0.3,cy+h]],8);LY(s,sol,tube(str,function(){return 2.6;}).P,1,0);
  LY(s,sol,topE,0);LS(s,sol,EP(cx,cy-h,hr-4,6));LS(s,sol,cords);
  var body=[[cx-hr+2,cy-h+4],[cx-wa,cy],[cx-hr+2,cy+h-4],[cx+hr-2,cy+h-4],[cx+wa,cy],[cx+hr-2,cy-h+4]];clipIn(s,[hatch(body,2.2,0)],body,sol.slice());LY(s,sol,body,0);
  LY(s,sol,band49(cx,cy+h,hr,9,5),1.4,90);LY(s,sol,band49(cx,cy-h-5,hr,9,5).map(function(p){return p;}),0);
  var sx=150+f*104;LY(s,sol,EP(sx,gy-42,26,6),0);LY(s,sol,band49(sx,gy-42,26,6,6),1.6,90);[-18,0,18].forEach(function(d){LY(s,sol,RP(sx+d-3,gy-36+(d?0:4),sx+d+3,gy),1.2,90);});
  var cl=[[20,20],[280,20],[280,gy-50],[20,gy-50]];var pat=[];for(var y=30;y<gy-56;y+=18){var p=[];for(var x=24;x<=276;x+=12)p.push([x,y+((x/12)%2?6:0)]);pat.push(p);}behind(s,pat,sol);behind(s,[OP(cl)],sol);
  room(s,R,gy,sol,'stripes');return s;});

S('Guqin on a low table',['Seven Silk Strings','Thirteen Pearl Moons','Flowing Water','Scholar\'s Studio','Incense and Quiet'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,118,124);
  // a long seven-stringed zither lying on a low table: tapering body, inlaid dots along one edge, string ends; an incense burner with smoke, a hanging scroll
  var Q=[[40,ty-14],[262,ty-24],[268,ty-10],[34,ty+6]];
  var st=[];for(var i=1;i<=7;i++){var a=bil(Q,0.04,i/8),b=bil(Q,0.96,i/8);st.push(a,b,i<7?bil(Q,0.96,(i+1)/8):b);}
  var hui=[];for(var k=0;k<13;k++){var t=0.16+k*0.055;hui.push(bil(Q,t,0.1));}hui.forEach(function(p){LY(s,sol,EP(p[0],p[1],1.6,1.4),0);});
  LS(s,sol,st);LS(s,sol,[bil(Q,0.08,0),bil(Q,0.08,1)]);LS(s,sol,[bil(Q,0.9,0),bil(Q,0.9,1)]);
  var side=[Q[3],Q[2],[Q[2][0],Q[2][1]+6],[Q[3][0],Q[3][1]+6]];LY(s,sol,side,1.4,0);LY(s,sol,Q,0);
  var tt=[[16,ty+12],[286,ty+12],[290,ty+20],[12,ty+20]];LY(s,sol,tt,1.6,0);[[24,ty+20],[276,ty+20]].forEach(function(p){LY(s,sol,[[p[0]-4,ty+20],[p[0]+4,ty+20],[p[0]+8,ty+70],[p[0],ty+70]],1.4,90);});LY(s,sol,RP(28,ty+56,272,ty+60),0);
  var bx=150+f*104,bb=ty-24;var burner=[[bx-16,bb]].concat(arc(bx,bb,16,14,PI,0).reverse().reverse()).concat([[bx+16,bb]]);var b2=[[bx-16,bb-6],[bx+16,bb-6],[bx+12,bb],[bx-12,bb]];
  LS(s,sol,curve([[bx,bb-8],[bx-6,bb-30],[bx+6,bb-52],[bx-4,bb-78]],8));LY(s,sol,b2,1.2,0);LY(s,sol,EP(bx,bb-6,16,4),0);
  var sc=150-f*84;var scr=RP(sc-26,10,sc+26,ty-30);var lines=[];for(var y=24;y<ty-40;y+=8)lines.push([sc+12,y],[sc+12,y+5]);LS(s,sol,[[sc+16,22],[sc+16,ty-42]]);LS(s,sol,peaksMini(sc-16,ty-60,30)||[[sc-18,ty-56],[sc-6,ty-74],[sc+4,ty-60]]);LY(s,sol,scr,0);LY(s,sol,RP(sc-30,6,sc+30,10),0);LY(s,sol,RP(sc-30,ty-30,sc+30,ty-26),0);
  room(s,R,ty+70,sol);return s;});

S('Sheng with its pipes',['Phoenix Folding Its Wings','Seventeen Bamboo Voices','Breath In, Breath Out','Mouth Organ of the Court','Chords from a Bowl'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,158,164),cx=150-f*RR(R,10,22),cb=ty-12;
  // a bowl-shaped wind chest with a curved mouthpiece and a ring of bamboo pipes, tallest at the sides like folded wings; a silk cloth and a tea cup
  var bowl=[[cx-30,cb-30]].concat(arc(cx,cb-30,30,30,PI,0).reverse().reverse().map(function(p){return [p[0],Math.min(p[1],cb)];})).concat([[cx+30,cb-30]]);bowl=[[cx-30,cb-34],[cx-28,cb-14],[cx-16,cb-2],[cx+16,cb-2],[cx+28,cb-14],[cx+30,cb-34]];
  var mp=tube(curve([[cx+f*24,cb-16],[cx+f*54,cb-14],[cx+f*70,cb-28]],6),function(u){return 4-u*1.4;}).P;
  var n=17,pipes=[];for(var i=0;i<n;i++){var t=(i-(n-1)/2)/((n-1)/2),x=cx+t*28,h=70+40*Math.pow(Math.abs(t),1.2)+RR(R,-3,3);if(i===8)h=60;pipes.push([x,h,i]);}
  pipes.sort(function(p,q){return Math.abs(p[0]-cx)-Math.abs(q[0]-cx);});
  LY(s,sol,mp,1.2,0);LY(s,sol,EP(cx,cb-34,30,7),0);LY(s,sol,RP(cx-30,cb-52,cx+30,cb-46),0);clipIn(s,[hatch(bowl,1.8,f*45)],bowl,sol.slice());LY(s,sol,bowl,0);
  pipes.forEach(function(p){var P=RP(p[0]-1.7,cb-34-p[1],p[0]+1.7,cb-34);LS(s,sol,[[p[0]-1.7,cb-34-p[1]*0.55],[p[0]+1.7,cb-34-p[1]*0.55]]);LY(s,sol,P,0);});
  var cl=[[cx-90,cb],[cx+90,cb],[cx+110,ty+8],[cx-110,ty+8]];LS(s,sol,wave(cx-100,cx+100,cb+6,1.4,20,0));LY(s,sol,cl,0);
  var ux=150+f*112;var cup=prof49(ux,ty-6,[[0,8],[6,14],[20,16]]);LY(s,sol,EP(ux,ty-26,16,4),0);LY(s,sol,cup,1.6,90);LS(s,sol,steam(ux,ty-30,26,1));
  wallT(s,R,ty,sol);return s;});

S('Post horn on a hook',['Coach Coming Through','Three Coils of Brass','Clear the Road','Mail by Morning','Hung by the Inn Door'],function(R){
  var s=[],sol=[],f=f48(R),cx=150-f*RR(R,24,34),cy=RR(R,92,98),gy=RR(R,176,180);
  // a coiled brass horn hanging from a cord on an iron hook: three tight coils, a flared bell, the mouthpiece; a leather mail satchel and a coach lamp beside it
  var rs=[26,31,36,41];var bell=[[cx+f*34,cy-10],[cx+f*78,cy-42],[cx+f*86,cy-12],[cx+f*40,cy+2]];
  LY(s,sol,EP(cx+f*82,cy-27,5,16),0);LY(s,sol,bell,0);shX(s,sol,bell,cx+f*50,cx+f*90,1.6,f*-50);
  LY(s,sol,RP(cx-3,cy-46,cx+3,cy-36).map(function(p){return [p[0]-f*20,p[1]];}),1,90);
  rs.forEach(function(r,i){LS(s,sol,OP(EP(cx,cy,r,r*0.96)));});HX(s,[EP(cx,cy,31,29.8),EP(cx,cy,26,25)],1.6,f*60);HX(s,[EP(cx,cy,41,39.4),EP(cx,cy,36,34.6)],1.6,f*60);sol.push(EP(cx,cy,41,40));
  var tbx=150-f*112,tby=cy+50;var tbd=RP(tbx-26,tby,tbx+26,tby+50);LS(s,sol,rows(tbx-20,tbx+20,tby+10,tby+44,5));LS(s,sol,[[tbx-20,tby+6],[tbx+20,tby+6]]);LY(s,sol,tbd,0);
  LS(s,sol,[[cx-30,cy-28],[cx-6,cy-80],[cx+30,cy-28]]);LY(s,sol,EP(cx,cy-84,4,4),0);LY(s,sol,[[cx-2,cy-82],[cx-2,cy-96],[cx+10*f,cy-100],[cx+12*f,cy-94],[cx+2,cy-92],[cx+2,cy-82]],0);
  var bx=150+f*92,by=cy+16;var bag=[[bx-30,by-20],[bx+30,by-20],[bx+34,by+36],[bx-34,by+36]];var flap=[[bx-30,by-20],[bx+30,by-20],[bx+24,by+10],[bx-24,by+10]];
  LY(s,sol,RP(bx-4,by+2,bx+4,by+12),0);LY(s,sol,flap,1.8,f*30);LY(s,sol,bag,0);LS(s,sol,[[bx-28,by-20],[bx,by-90],[bx+28,by-20]]);LY(s,sol,EP(bx,by-94,4,4),0);
  var lx=150-f*112,ly=cy-10;LY(s,sol,[[lx-10,ly-30],[lx,ly-40],[lx+10,ly-30]],0);LY(s,sol,RP(lx-12,ly-30,lx+12,ly+10),0);LS(s,sol,[[lx-12,ly-10],[lx+12,ly-10]]);LY(s,sol,EP(lx,ly-10,6,8),1.2,0);LY(s,sol,RP(lx-6,ly+10,lx+6,ly+20),0);LY(s,sol,RP(lx+f*12,ly-8,lx+f*30,ly-4),0);
  var bg=[];A(bg,planks(4,4,296,gy,RR(R,8,10),true));bg.push([[4,gy],[296,gy]]);A(bg,hatch(RP(4,gy,296,196),3,-10));behind(s,bg,sol);return s;});

S('Bakfiets with flowers',['Box Full of Tulips','Market Run','Long John to the Square','Bell and a Basket','Canal Street Morning'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,164,168),wr=24,fx=150+f*80,rx=150-f*86;
  // a long cargo bicycle: small front wheel under a wooden box full of potted flowers, the rider's frame, saddle and handlebars, big rear wheel; a street behind
  var fr=18;wheel49(s,sol,fx,gy-fr,fr,12);wheel49(s,sol,rx,gy-wr,wr,16);
  var bx0=fx-f*34,bx1=fx+f*34,bt=gy-84,bb=gy-40;var box=RP(Math.min(bx0,bx1),bt,Math.max(bx0,bx1),bb);
  var fl=[];for(var i=0;i<6;i++){var x=Math.min(bx0,bx1)+8+i*11,h=RR(R,18,40),c=[x+RR(R,-2,2),bt-h];LS(s,sol,[[x,bt],[c[0],c[1]+5]]);LY(s,sol,scallop(c[0],c[1],5,5,5,0.35),i%2?1.4:0,45);LY(s,sol,lens([x,bt-8],[x+f*8,bt-16],2.4),0);}
  var pots=[];LS(s,sol,zz(Math.min(bx0,bx1)+2,Math.max(bx0,bx1)-2,bt+2,bb-2,6));LY(s,sol,box,0);
  var hb=[fx-f*44,bt-30];LS(s,sol,[[hb[0]-f*14,hb[1]-4],[hb[0],hb[1]],[hb[0]+f*4,hb[1]+6]]);LY(s,sol,EP(hb[0]-f*16,hb[1]-4,3,3),0);
  var head=[fx-f*46,bt-24];var seat=[rx+f*36,gy-96];var crank=[rx+f*44,gy-24];
  [[head,[head[0],gy-50]],[[head[0],gy-50],[fx,gy-fr]],[[head[0],gy-54],crank],[crank,seat],[seat,[rx,gy-wr]],[crank,[rx,gy-wr]],[[head[0],gy-80],[seat[0]+f*4,gy-84]]].forEach(function(a){LY(s,sol,strip45(a[0],a[1],1.8,1.8),0);});
  LY(s,sol,[[seat[0]-12,seat[1]-4],[seat[0]+12,seat[1]-6],[seat[0]+10,seat[1]],[seat[0]-10,seat[1]+2]],1.2,0);LY(s,sol,EP(crank[0],crank[1],6,6),0);LS(s,sol,[[crank[0],crank[1]],[crank[0]+10,crank[1]+10],[crank[0]+16,crank[1]+10]]);
  LS(s,sol,arc(rx,gy-wr,wr+3,wr+3,PI*1.1,PI*1.9));
  var bgb=[];bgb.push(brickS(4,gy-90,296,gy-8,RR(R,26,30),RR(R,12,14)));bgb.push([[4,gy-90],[296,gy-90]]);road(bgb,R,gy);behind(s,bgb,sol);sky(s,R,gy-91,sol);return s;});

S('Landau with the hood down',['Open to the Sunshine','Hoods Folded Back','Wedding Carriage','Waiting at the Steps','Lamps Polished Bright'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,160,166),cx=150+f*RR(R,-6,6),rr=36,fr=26;
  // an open carriage with both leather hoods folded down in pleats: boat-shaped body, high coachman's box, big rear and small front wheels, lamps, shafts resting on the ground
  var rw=[cx-f*66,gy-rr],fw=[cx+f*64,gy-fr];wheel49(s,sol,rw[0],rw[1],rr,14);wheel49(s,sol,fw[0],fw[1],fr,12);
  var body=[[cx-f*96,gy-104],[cx-f*86,gy-58],[cx-f*40,gy-44],[cx+f*30,gy-44],[cx+f*50,gy-60],[cx+f*48,gy-92],[cx+f*20,gy-80],[cx-f*30,gy-80],[cx-f*60,gy-96]];
  var door=[[cx-f*24,gy-80],[cx+f*14,gy-80],[cx+f*12,gy-48],[cx-f*22,gy-48]];
  var hood1=[];for(var k=0;k<5;k++)hood1.push([cx-f*(64+k*7),gy-96-k*2],[cx-f*(60+k*7),gy-112+k*2]);var h1=[[cx-f*60,gy-96],[cx-f*62,gy-116],[cx-f*100,gy-112],[cx-f*98,gy-100]];
  LS(s,sol,hood1);LY(s,sol,h1,0);var h2=[[cx+f*20,gy-82],[cx+f*22,gy-100],[cx+f*46,gy-100],[cx+f*46,gy-90]];LS(s,sol,[[cx+f*28,gy-84],[cx+f*30,gy-100],[cx+f*36,gy-86],[cx+f*38,gy-100]]);LY(s,sol,h2,0);
  LY(s,sol,EP(cx-f*4,gy-64,4,4),0);LY(s,sol,door,0);
  shY(s,sol,body,gy-64,gy-44,2,0);LY(s,sol,body,0);
  var box=[[cx+f*54,gy-112],[cx+f*84,gy-112],[cx+f*80,gy-102],[cx+f*56,gy-102]];LY(s,sol,box,1.4,0);LS(s,sol,[[cx+f*62,gy-102],[cx+f*52,gy-62]]);LS(s,sol,[[cx+f*78,gy-102],[cx+f*70,gy-56]]);LY(s,sol,RP(cx+f*76-4,gy-132,cx+f*76+4,gy-116),1.2,90);
  [cx+f*50,cx-f*90].forEach(function(x){LY(s,sol,RP(x-5,gy-128,x+5,gy-114),1.2,90);LY(s,sol,[[x-6,gy-128],[x,gy-136],[x+6,gy-128]],0);});
  LY(s,sol,strip45([cx-f*76,gy-46],[cx+f*76,gy-40],2,2),0);
  LY(s,sol,strip45([cx+f*70,gy-46],[cx+f*144,gy-2],2.2,1.8),0);
  outdoor(s,R,[],sol,gy,RR(R,16,26));return s;});

S('Caravel under sail',['Bound Past the Cape','Lateen and Square','Small Ship, Wide Sea','Crosses on the Canvas','Trade Wind Steady'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,140,146),cx=150+f*RR(R,-6,6);
  // a small three-masted ship: raised sterncastle, a square sail with a cross on the foremast, triangular lateen sails behind, pennants, the hull planked and rolling on waves
  var dk=wy-22,L=92;var hull=[[cx-f*L,dk-20],[cx-f*(L-6),wy+2],[cx+f*(L-24),wy+4],[cx+f*(L+14),dk-2],[cx+f*(L+16),dk-8],[cx+f*20,dk],[cx-f*(L-30),dk],[cx-f*(L-28),dk-20]];
  var fm=cx+f*50,sq=[[fm-24,dk-80],[fm+24,dk-80],[fm+28,dk-22],[fm-28,dk-22]];var cr=[[fm,dk-72],[fm,dk-34],[fm,dk-56],[fm-12,dk-56],[fm+12,dk-56]];
  LS(s,sol,cr);clipIn(s,[hatch(sq,3,90)],RP(f>0?fm+8:fm-30,dk-82,f>0?fm+30:fm-8,dk-20),sol.slice());LY(s,sol,sq,0);LY(s,sol,RP(fm-28,dk-84,fm+28,dk-80),0);
  [[cx-f*2,-96,52],[cx-f*58,-74,38]].forEach(function(m){var mx=m[0],mt=dk+m[1],a=[mx-f*m[2],mt+m[2]*0.9],b=[mx+f*m[2]*0.7,mt-6];var sail=[a].concat(quad(a,[lerp(a,b,0.5)[0]+f*6,lerp(a,b,0.5)[1]+12],b,10)).concat([[mx+f*m[2]*0.3,dk-6]]);clipIn(s,[hatch(sail,2.6,f*-40)],sail,sol.slice());LY(s,sol,sail,0);LY(s,sol,strip45(a,b,1.2,1),0);LY(s,sol,RP(mx-2,mt,mx+2,dk),0);LY(s,sol,[[mx,mt-12],[mx+f*20,mt-8],[mx,mt-4]],0);});
  LY(s,sol,RP(fm-2,dk-100,fm+2,dk),0);LY(s,sol,[[fm,dk-112],[fm+f*22,dk-106],[fm,dk-100]],0);LY(s,sol,strip45([cx+f*(L+14),dk-6],[cx+f*(L+52),dk-26],1.4,1),0);
  LS(s,sol,[[cx-f*(L-28),dk-12],[cx+f*20,dk-2]]);shY(s,sol,hull,dk+6,wy+6,2.2,0);LS(s,sol,[[cx-f*(L-8),dk+10],[cx+f*(L+4),dk+6]]);LY(s,sol,hull,0);
  water49(s,R,sol,wy,0);return s;});

S('Shikara on a lake',['Canopy on the Water','Lotus Season','Heart-Shaped Paddle','Dal Lake, Early','Cushions and Curtains'],function(R){
  var s=[],sol=[],f=f48(R),wy=RR(R,128,134),cx=150+f*RR(R,-8,8),by=wy+22;
  // a long slim boat with a flat canopy roof on carved posts, curtains tied back, a cushioned seat; the boatman's heart-shaped paddle; mountains beyond
  var L=120;var hull=[[cx-L,by-24],[cx-L+14,by-10],[cx-L+40,by],[cx+L-40,by],[cx+L-14,by-10],[cx+L,by-24],[cx+L-30,by-14],[cx-L+30,by-14]];
  var roof=[[cx-64,by-72],[cx+64,by-72],[cx+70,by-62],[cx-70,by-62]];var fr=[];for(var x=cx-68;x<cx+68;x+=6)fr.push([x,by-62],[x+3,by-56],[x+6,by-62]);
  var pd=[cx+f*(L-26),by-14];LY(s,sol,heartP(pd[0]+f*30,by+18,8)||[[pd[0]+f*24,by+10],[pd[0]+f*36,by+10],[pd[0]+f*30,by+26]],1.2,0);LY(s,sol,strip45([pd[0]-f*8,by-60],[pd[0]+f*30,by+12],1.6,1.6),0);
  LS(s,sol,fr);LY(s,sol,roof,1.8,0);
  [-60,-20,20,60].forEach(function(d){LY(s,sol,RP(cx+d-2,by-62,cx+d+2,by-16),1,90);});
  [-60,20].forEach(function(d){var c=[[cx+d+2,by-62],[cx+d+16,by-62],[cx+d+6,by-40],[cx+d+2,by-30]];LY(s,sol,c,1.6,90);});
  var seat=RP(cx-56,by-30,cx+56,by-18);var cu=[];for(var x2=cx-50;x2<cx+50;x2+=20)cu.push(EP(x2+10,by-32,9,4));cu.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,seat,0);
  shY(s,sol,hull,by-14,by,2,0);LY(s,sol,hull,0);
  LS(s,sol,wave(cx-L,cx+L,by+6,1.2,16,0));LS(s,sol,wave(cx-L+20,cx+L-20,by+12,1,14,1));
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+5,195,RR(R,5.5,6.5),1)));var pk=[];peaks(pk,R,wy-2,RR(R,50,64),RI(R,3,4),4.2);A(bg,pk);behind(s,bg,sol);sky(s,R,wy-3,sol);return s;});

S('Straddle carrier at the docks',['Box Between Its Legs','Quay Shuffle','Stilts on Wheels','Containers Stacked Four High','Night Shift on the Terminal'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,172,176),cx=150-f*RR(R,30,44),top=RR(R,40,46);
  // a tall wheeled frame lifting a ribbed shipping container under its belly, the cab perched on top; stacks of containers and a gantry crane behind, water at the quay
  var w=54;var ct=RP(cx-w+8,gy-72,cx+w-8,gy-36);var rib=[];for(var x=cx-w+12;x<cx+w-8;x+=4)rib.push([x,gy-70],[x,gy-38]);
  [cx-w,cx+w].forEach(function(x){LY(s,sol,EP(x,gy-9,9,9),1.4,0);LY(s,sol,EP(x-f*0,gy-9,3,3).map(function(p){return p;}),0);});
  LS(s,sol,(function(){var p=[];for(var x2=cx-w+12,d=1;x2<cx+w-10;x2+=4,d=-d)p.push(d>0?[x2,gy-70]:[x2,gy-38],d>0?[x2,gy-38]:[x2,gy-70]);return p;})());LY(s,sol,ct,0);
  [cx-w,cx+w].forEach(function(x){LY(s,sol,RP(x-4,top+16,x+4,gy-18),1.4,90);LY(s,sol,RP(x-12,gy-22,x+12,gy-16),0);});
  LY(s,sol,RP(cx-w-6,top+8,cx+w+6,top+18),1.6,0);var cab=RP(cx+f*20,top-16,cx+f*46,top+8).map(function(p){return p;});cab=RP(Math.min(cx+f*20,cx+f*46),top-16,Math.max(cx+f*20,cx+f*46),top+8);LY(s,sol,RP(cab[0][0]+4,top-12,cab[1][0]-4,top-2),0);LY(s,sol,cab,0);
  LS(s,sol,[[cx-w+8,gy-72],[cx-w+4,top+18]]);LS(s,sol,[[cx+w-8,gy-72],[cx+w-4,top+18]]);
  var sx=150+f*96;var stk=[];for(var r=0;r<4;r++)for(var c=0;c<2;c++){var x0=sx-44+c*44,y0=gy-24-r*26;stk.push(RP(x0,y0-24,x0+44,y0+2));}stk.forEach(function(P,i){clipIn(s,[zz(P[0][0],P[1][0],P[0][1],P[2][1],i%3?3:4.4)],P,sol.slice());LY(s,sol,P,0);});
  var gx=150-f*120;var gt=[];gt.push([[gx-14,gy],[gx-14,30]]);gt.push([[gx+14,gy],[gx+14,30]]);gt.push(zz(gx-14,gx+14,30,gy,10).map(function(p,i){return p;}));gt.push([[gx-30,30],[gx+f*170,30]]);gt.push([[gx-30,22],[gx+f*170,22]]);gt.push(zz(gx-30,gx+f*170,22,30,8));
  var bg=[];A(bg,gt);bg.push([[4,gy],[296,gy]]);A(bg,hatch(RP(4,gy,296,196),3.6,6));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Indri on a tree trunk',['Song of the Forest','Clinging Upright','Babakoto','Black and White Canopy','Teddy-Bear Ears'],function(R){
  var s=[],sol=[],f=f48(R),tx=150+f*RR(R,30,40),cy=RR(R,86,94);
  // a big black-and-white lemur clinging upright to a vertical trunk: round fluffy ears, pale face with a dark muzzle, long arms and legs gripping, stub tail; ferns and lianas in the rainforest
  var ax=tx-f*24;var head=[ax-f*6,cy-46];var hd=EP(head[0],head[1],16,15);
  var ears=[-1,1].map(function(sd){return EP(head[0]+sd*13,head[1]-12,6,6);});var muz=[[head[0]-f*2,head[1]+2],[head[0]-f*14,head[1]+6],[head[0]-f*12,head[1]+14],[head[0]-f*2,head[1]+12]];
  LY(s,sol,EP(head[0]-f*6,head[1]-4,2.4,2.4),0);LY(s,sol,EP(head[0]+f*4,head[1]-4,2.4,2.4),0);LY(s,sol,muz,1.2,0);LY(s,sol,hd,0);ears.forEach(function(E){LY(s,sol,E,1.4,0);});
  var arm1=limbP([[ax-f*4,cy-30],[ax+f*14,cy-48],[tx+f*6,cy-60]],5);var arm2=limbP([[ax,cy-20],[ax+f*16,cy-26],[tx+f*8,cy-24]],5);
  LY(s,sol,arm1,2,f*30);LY(s,sol,arm2,2,f*30);
  var leg1=limbP([[ax-f*4,cy+20],[ax-f*20,cy+44],[ax+f*6,cy+62],[tx+f*6,cy+58]],7);var leg2=limbP([[ax,cy+24],[ax+f*10,cy+40],[tx+f*8,cy+36]],6);LY(s,sol,leg2,0);LY(s,sol,leg1,0);
  var body=blob([[ax-f*14,cy-30],[ax+f*8,cy-32],[ax+f*14,cy],[ax+f*6,cy+28],[ax-f*12,cy+26],[ax-f*22,cy]],6);clipIn(s,[hatch(body,1.8,f*60)],RP(Math.min(ax-30,ax+30),cy-34,Math.max(ax-30,ax+30),cy+2),sol.slice());LY(s,sol,body,0);LY(s,sol,EP(ax-f*16,cy+30,4,5),1.2,0);
  var tr=RP(tx-12,4,tx+18,196);var bark=[];for(var y=8;y<196;y+=10)bark.push(wave(tx-10,tx+16,y,1.4,10,y));clipIn(s,bark,tr,sol.slice());LY(s,sol,tr,0);
  var li=curve([[tx-f*20,4],[tx-f*60,60],[tx-f*50,140],[tx-f*80,196]],8);LS(s,sol,li);
  for(var k=0;k<4;k++){var b=[150-f*(110-k*20),196];LS(s,sol,fern(b,[b[0]+f*RR(R,10,30),b[1]-RR(R,40,70)],[b[0]+f*RR(R,30,50),b[1]-RR(R,60,90)],RR(R,10,16))||[]);}
  var bg=[];for(var i=0;i<3;i++){var x=4+i*90+RR(R,10,60);if(Math.abs(x-tx)<40)continue;bg.push(RP(x,4,x+10,196));}A(bg,hatch(RP(4,4,296,196),6,f*80));behind(s,bg,sol);return s;});

S('Flying squirrel mid-glide',['Cape of Skin','Moonlit Leap','Tree to Tree','Flat as a Leaf','Steering with the Tail'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-14,0),cy=RR(R,86,94);
  // seen from below as it glides between trees: the square membrane stretched wrist to ankle, big dark eyes, little paws, a flat feathery tail; trunks and branches around
  var wr=[[cx-46,cy-28],[cx+46,cy-28]],an=[[cx-40,cy+30],[cx+40,cy+30]];
  var mem=[[cx-14,cy-34],wr[0],[cx-52,cy],an[0],[cx-12,cy+36],[cx+12,cy+36],an[1],[cx+52,cy],wr[1],[cx+14,cy-34]];
  var hd=[cx,cy-46];LY(s,sol,EP(hd[0]-7,hd[1]-2,4,4.4),0);LY(s,sol,EP(hd[0]+7,hd[1]-2,4,4.4),0);LS(s,sol,[[hd[0]-2,hd[1]+8],[hd[0],hd[1]+10],[hd[0]+2,hd[1]+8]]);
  [-1,1].forEach(function(sd){LY(s,sol,[[hd[0]+sd*8,hd[1]-10],[hd[0]+sd*14,hd[1]-22],[hd[0]+sd*16,hd[1]-8]],0);});LY(s,sol,EP(hd[0],hd[1],16,14),0);
  [wr[0],wr[1],an[0],an[1]].forEach(function(p){LY(s,sol,EP(p[0],p[1],3.4,3.4),0);});
  var tail=[];var tp=curve([[cx,cy+36],[cx+f*4,cy+60],[cx-f*4,cy+86]],6);var tt=tube(tp,function(u){return 9-u*2;}).P;var fe=[];for(var k=1;k<10;k++){var q=tp[Math.round(k*(tp.length-1)/10)];fe.push([q[0]-9,q[1]],q,[q[0]+9,q[1]],q);}clipIn(s,[fe],tt,sol.slice());LY(s,sol,tt,0);
  var bel=blob([[cx-16,cy-34],[cx+16,cy-34],[cx+18,cy+10],[cx+10,cy+36],[cx-10,cy+36],[cx-18,cy+10]],6);LY(s,sol,bel,0);
  var ring=[];for(var i=0;i<mem.length-1;i++){var a=mem[i],b=mem[i+1];ring.push(lerp(lerp(a,b,0.5),[cx,cy],0.15));}
  clipIn(s,[hatch(mem,2.2,f*35)],mem,sol.slice());LY(s,sol,mem,0);
  var t1=150-f*130,t2=150+f*128;var bg=[];bg.push(RP(Math.min(t1-12,t1+12),4,Math.max(t1-12,t1+12),196));bg.push(RP(Math.min(t2-14,t2+14),4,Math.max(t2-14,t2+14),196));
  bg.push(curve([[t1,40],[t1+f*50,30],[t1+f*90,14]],6));bg.push(curve([[t2,150],[t2-f*60,160],[t2-f*110,182]],6));
  var tw=[];for(var k2=0;k2<6;k2++){var q2=[t2-f*(20+k2*15),156+k2*4];tw.push(q2,[q2[0]-f*4,q2[1]-12],q2);}bg.push(tw);
  A(bg,hatch(RP(4,4,296,196),4.8,f*-70));behind(s,bg,sol);return s;});

S('Gelada on a cliff edge',['Bleeding-Heart Monkey','Simien Escarpment','Grazing at the Rim','Lion\'s Mane on a Primate','High Plateau Grass'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,128,134),cx=150-f*RR(R,30,44);
  // a big male gelada sitting at the edge of a cliff: heavy mane over his shoulders, bare hourglass patch on the chest, long face; grass tufts, a sheer drop and far peaks
  var body=blob([[cx-f*18,gy-86],[cx+f*20,gy-80],[cx+f*36,gy-40],[cx+f*30,gy],[cx-f*30,gy],[cx-f*36,gy-40]],6);
  var face=[[cx+f*20,gy-108],[cx+f*36,gy-104],[cx+f*46,gy-88],[cx+f*42,gy-80],[cx+f*26,gy-84],[cx+f*16,gy-96]];
  var patch=[[cx+f*16,gy-66],[cx+f*28,gy-62],[cx+f*22,gy-50],[cx+f*30,gy-40],[cx+f*14,gy-36],[cx+f*20,gy-50]];
  LY(s,sol,EP(cx+f*30,gy-98,2,2),0);LS(s,sol,[[cx+f*34,gy-100],[cx+f*44,gy-90]]);LY(s,sol,face,0);
  var mane=blob([[cx+f*10,gy-118],[cx+f*30,gy-114],[cx+f*20,gy-74],[cx+f*12,gy-50],[cx-f*30,gy-46],[cx-f*44,gy-80],[cx-f*24,gy-110]],6);
  LY(s,sol,patch,1.4,0);
  var arm=limbP([[cx+f*20,gy-56],[cx+f*34,gy-30],[cx+f*40,gy-4]],5);LY(s,sol,arm,0);LY(s,sol,EP(cx+f*42,gy-3,6,3),0);
  var fur=[];for(var k=0;k<12;k++){var a=-PI*0.9+k*PI*0.12;var p=[cx-f*8+Math.cos(a)*30*f,gy-80+Math.sin(a)*30];fur.push(p,[p[0]-f*6,p[1]+30],p);}clipIn(s,[fur,hatch(mane,3.4,f*80)].reduce(function(a,b){return a.concat(b.length&&b[0].length?b:[b]);},[]).filter(function(st){return st.length>1;}),mane,sol.slice());LY(s,sol,mane,0);
  clipIn(s,[hatch(body,2.6,f*20)],body,sol.slice());LY(s,sol,body,0);
  var tail=curve([[cx-f*28,gy-4],[cx-f*56,gy+2],[cx-f*70,gy-8]],6);LY(s,sol,tube(tail,function(u){return 3-u;}).P,0);
  var edge=150+f*40;var cl=[[4,gy],[edge,gy],[edge+f*6,gy+20],[edge-f*4,gy+50],[edge+f*8,196],[4,196]];if(f<0)cl=cl.map(function(p){return [p[0]===4?296:p[0],p[1]];});
  for(var t=0;t<6;t++){var gx=Math.min(edge,4)+RR(R,10,Math.abs(edge-4)-10);gx=f>0?RR(R,10,edge-10):RR(R,edge+10,290);LS(s,sol,grass(gx-10,gx+10,gy,8,4,R));}
  clipIn(s,[hatch(cl,3.4,f*70)],cl,sol.slice());LY(s,sol,cl,0);
  var bg=[];var pk=[];peaks(pk,R,170,RR(R,60,80),RI(R,3,4),4.4);A(bg,pk);bg.push(waterS(R,4,296,174,196,6,0.6));behind(s,bg,sol);sky(s,R,169,sol);return s;});

// ---- batch 49 chunk C: birds, insects, sea life, plants, places, weather ----
function hut49(cx,b,w,h){var p=[[cx-w,b]];for(var i=1;i<=12;i++){var t=i/12,a=PI*t;p.push([cx-w*Math.cos(a)*(1-0.15*Math.sin(a)),b-h*Math.pow(Math.sin(a*0.5+0.0),1)*0+0]);}return p;}
function dome49(cx,b,w,h){var L=[],Rr=[];for(var i=0;i<=16;i++){var t=i/16,y=b-h*t,ww=w*Math.sqrt(Math.max(0,1-Math.pow(t,1.8)));L.push([cx-ww,y]);Rr.push([cx+ww,y]);}return L.concat(Rr.reverse());}

S('Umbrellabird on a branch',['Crest Like a Parasol','Wattle Hanging Long','Booming in the Cloud Forest','Black Plumage, Blue Eyes','Lek at Dawn'],function(R){
  var s=[],sol=[],f=f48(R),x=150+f*RR(R,-14,0),y=RR(R,124,130),sz=38;
  // a big black bird on a mossy branch: an umbrella-shaped crest flopping over its bill, a long feathered wattle hanging from its chest; epiphytes and hanging moss
  var hc=[x+f*sz*0.55,y-sz*1.75];var crest=EP(hc[0]+f*sz*0.3,hc[1]-sz*0.4,sz*0.72,sz*0.34);var cf=[];for(var k=0;k<9;k++){var a=PI+k*PI/8;cf.push([hc[0]+f*sz*0.3,hc[1]-sz*0.2],[hc[0]+f*sz*0.3+Math.cos(a)*sz*0.7,hc[1]-sz*0.4+Math.sin(a)*sz*0.34]);}
  LS(s,sol,cf);LY(s,sol,crest,0);
  var wat=lens([x+f*sz*0.45,y-sz*1.3],[x+f*sz*0.7,y+sz*0.9],sz*0.16);LY(s,sol,wat,1.4,f*60);
  bird47(s,sol,R,x,y,sz,f,{lean:0.25,tail:1.1,beak:0.35,capG:1.6,breast:2,wg:1.8,tg:2});
  var br=bough(s,sol,R,[[4,y+6],[x-f*20,y+4],[x+f*60,y],[296,y-18]],9,5,2.6);
  for(var k2=0;k2<6;k2++){var q=[RR(R,30,270),0];q[1]=y+6;LS(s,sol,[[q[0],q[1]],[q[0]+RR(R,-4,4),q[1]+RR(R,24,50)]]);}
  var bro=[150-f*100,y-6];for(var k3=0;k3<5;k3++)LY(s,sol,lens(bro,[bro[0]+(k3-2)*12,bro[1]-RR(R,26,40)],4),1.2,90);
  var bg=[];A(bg,hatch(RP(4,4,296,196),RR(R,6,7),f*75));bg.push(curve([[4,160],[100,150],[200,170],[296,154]],6));behind(s,bg,sol);return s;});

S('Fairywren on a twig',['Tail Cocked High','Blue as a Gas Flame','Splendid Little Wren','Hopping Through the Saltbush','Breeding Plumage'],function(R){
  var s=[],sol=[],f=f48(R),x=150-f*RR(R,10,24),y=RR(R,118,124),sz=24;
  // a tiny wren with a long tail cocked upright, a dark eye mask and bright crown; perched on a twig of a flowering wattle shrub
  var bc=[x-f*sz*0.15,y-sz*0.95],t0=[bc[0]-f*sz*0.8,bc[1]];var tail=strip45(t0,[t0[0]-f*sz*0.5,t0[1]-sz*2.4],sz*0.18,sz*0.12);
  bird47(s,sol,R,x,y,sz,f,{lean:0.05,tail:0.25,beak:0.3,capG:1.2,breast:0,wg:1.4});
  var hc=[x+f*sz*0.55,y-sz*1.75];LY(s,sol,lens([hc[0]-f*sz*0.4,hc[1]+sz*0.05],[hc[0]+f*sz*0.36,hc[1]-sz*0.02],sz*0.1),0);
  clipIn(s,[hatch(tail,1.4,f*20)],tail,sol.slice());LY(s,sol,tail,0);
  var tw=curve([[4,y+20],[x-f*10,y+2],[x+f*60,y-8],[296,y-40]],6);LY(s,sol,tube(tw,function(u){return 3-u*1.2;}).P,0);
  for(var k=0;k<7;k++){var q=tw[2+k*3]||tw[tw.length-1];var tip=[q[0]+RR(R,-14,14),q[1]-RR(R,20,34)];LY(s,sol,lens(q,tip,3.4),0);if(k%2===0){LY(s,sol,scallop(tip[0],tip[1]-6,6,6,8,0.25),1.4,45);}}
  var tw2=curve([[150+f*20,196],[150+f*40,150],[150+f*90,120],[150+f*140,110]],6);LS(s,sol,tw2);for(var k2=0;k2<5;k2++){var q2=tw2[3+k2*4]||tw2[tw2.length-1];LY(s,sol,lens(q2,[q2[0]+f*10,q2[1]+22],3),0);}
  var bg=[];bg.push([[4,174],[296,174]]);A(bg,hatch(RP(4,174,296,196),3.6,10));for(var i=0;i<5;i++){var bx=RR(R,10,290);bg.push(grass(bx-20,bx+20,174,RR(R,10,18),5,R));}behind(s,bg,sol);sky(s,R,173,sol);return s;});

S('Oropendola nests hanging',['Colony at the Treetop','Woven Socks','Yellow Tail Feathers','Liquid Song','Swinging in the Wind'],function(R){
  var s=[],sol=[],f=f48(R),n=RI(R,6,7);
  // long woven pouch nests hanging from the outer branches of a tall tree, one bird at a nest entrance; the crown and trunk of the tree, sky
  var br=curve([[150-f*150,30],[150-f*40,22],[150+f*60,34],[150+f*150,28]],8);LY(s,sol,tube(br,function(u){return 5-u*2;}).P,1.4,0);
  var nests=[];for(var i=0;i<n;i++){var t=(i+0.6)/n,q=br[Math.round(t*(br.length-1))],L=RR(R,70,120),w=RR(R,9,12),bot=[q[0]+RR(R,-8,8),q[1]+L];var P=[q,[q[0]+w*0.4,q[1]+L*0.4],[bot[0]+w,bot[1]-w*1.2],[bot[0],bot[1]],[bot[0]-w,bot[1]-w*1.2],[q[0]-w*0.4,q[1]+L*0.4]];nests.push([blob(P,5),q,bot,w,L]);}
  var bi=nests[RI(R,1,n-2)];var bx=bi[2][0]+f*bi[3]*0.6,by=bi[2][1]-bi[3]*2;bird47(s,sol,R,bx,by,12,-f,{lean:0.5,tail:1.4,beak:0.6,breast:1.6,wg:1.2});
  nests.forEach(function(N,i){var P=N[0];LY(s,sol,EP(N[2][0],N[2][1]-N[3]*1.6,N[3]*0.4,N[3]*0.5),0);clipIn(s,[zz(P.reduce(function(m,q){return Math.min(m,q[0]);},999),P.reduce(function(m,q){return Math.max(m,q[0]);},0),N[1][1],N[2][1],2.6)],P,sol.slice());LY(s,sol,P,0);});
  var tr=[[150-f*130,30],[150-f*118,196],[150-f*100,196],[150-f*112,28]];clipIn(s,[hatch(tr,2.4,90)],tr,sol.slice());LY(s,sol,tr,0);
  var lv=[];for(var k=0;k<9;k++){var q2=br[RI(R,0,br.length-1)];lv.push(lens(q2,[q2[0]+RR(R,-16,16),q2[1]-RR(R,10,20)],4));}lv.forEach(function(L){LY(s,sol,L,0);});
  var bg=[];hills(bg,R,190,RR(R,24,36),5);behind(s,bg,sol);sky(s,R,189,sol);return s;});

S('Morpho on a leaf',['Blue That Isn\'t Paint','Wings Open in a Sunbeam','Rainforest Flash','Resting, Briefly','Mirror of the Sky'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-8,8),cy=RR(R,78,86);
  // a big butterfly with its wings spread flat: bright inner wings, a dark border with white spots, veins radiating from the body; it rests on a broad leaf with a drip tip
  var fw=blob([[cx+4,cy-6],[cx+40,cy-40],[cx+92,cy-48],[cx+100,cy-30],[cx+70,cy+8],[cx+10,cy+6]],6),hw=blob([[cx+6,cy+4],[cx+60,cy+6],[cx+84,cy+30],[cx+64,cy+62],[cx+24,cy+64],[cx+6,cy+26]],6);
  var body=lens([cx,cy-22],[cx,cy+40],4.4),head=EP(cx,cy-26,5,5);LY(s,sol,head,0);LS(s,sol,[[cx-2,cy-30],[cx-20,cy-62],[cx-22,cy-64]]);LS(s,sol,[[cx+2,cy-30],[cx+20,cy-62],[cx+22,cy-64]]);LY(s,sol,body,1.2,0);
  [1,-1].forEach(function(sd){var mf=function(P){return P.map(function(p){return [cx+(p[0]-cx)*sd,p[1]];});};var F=mf(fw),Hh=mf(hw),Fi=scaleAbout(F,cx,cy-4,0.7),Hi=scaleAbout(Hh,cx,cy+8,0.68);
    var sp=[[cx+sd*82,cy-34],[cx+sd*74,cy-14],[cx+sd*66,cy+40],[cx+sd*50,cy+52]];sp.forEach(function(p){LY(s,sol,EP(p[0],p[1],3,3),0);});
    var vn=[];[[0.2,-0.4],[0.5,-0.9],[0.9,-0.8],[0.9,0.1],[0.7,0.8],[0.3,0.9]].forEach(function(v){vn.push([cx+sd*6,cy],[cx+sd*(6+v[0]*80),cy+v[1]*50],[cx+sd*6,cy]);});LS(s,sol,vn);
    HX(s,[F,Fi],2.1,sd*50);HX(s,[Hh,Hi],2.1,sd*50);LS(s,sol,OP(Fi));LS(s,sol,OP(Hi));LY(s,sol,F,0);LY(s,sol,Hh,0);});
  var lf=[[30,cy+90],[110,cy+50],[220,cy+56],[288,cy+40],[250,cy+100],[150,cy+116],[60,cy+110]];var lb=blob(lf,6);var vv=[[30,cy+90],[288,cy+40]];var ribs=[];for(var k=1;k<8;k++){var q=lerp(vv[0],vv[1],k/8);ribs.push(q,[q[0]+14,q[1]+22],q,[q[0]+14,q[1]-18],q);}LS(s,sol,vv);clipIn(s,[ribs],lb,sol.slice());LY(s,sol,lb,0);
  var bg=[];A(bg,hatch(RP(4,4,296,196),RR(R,5,6),f*-60));bg.push(curve([[200,196],[230,150],[296,120]],6));behind(s,bg,sol);return s;});

S('Diving beetle in a pond',['Bubble Under the Wing Cases','Oars of Hair','Hunter in the Weed','Pond Dipping','Up for Air'],function(R){
  var s=[],sol=[],f=f48(R),cx=150-f*RR(R,6,16),cy=RR(R,90,98),a=f*RR(R,-0.35,-0.2);
  // a glossy oval water beetle swimming down through pondweed: wing cases with a seam, a silver air bubble at its tail, flattened fringed hind legs, the surface film above and mud below
  var body=rot(EP(cx,cy,52,30),cx,cy,a),pro=rot(EP(cx+f*50,cy,16,22),cx,cy,a),head=rot(EP(cx+f*68,cy,10,14),cx,cy,a);
  var bub=rot(EP(cx-f*56,cy,8,8),cx,cy,a);LY(s,sol,bub,0);LS(s,sol,rot(arc(cx-f*56,cy,5,5,PI*1.1,PI*1.6),cx,cy,a));
  LY(s,sol,rot(EP(cx+f*74,cy-6,2.4,2.4),cx,cy,a),0);LY(s,sol,rot(EP(cx+f*74,cy+6,2.4,2.4),cx,cy,a),0);LY(s,sol,head,0);LY(s,sol,pro,1.4,90);
  LS(s,sol,rot([[cx+f*76,cy-8],[cx+f*96,cy-22],[cx+f*104,cy-20]],cx,cy,a));LS(s,sol,rot([[cx+f*76,cy+8],[cx+f*96,cy+22],[cx+f*104,cy+20]],cx,cy,a));
  [[-20,1,58,28],[-20,-1,58,-28],[30,1,40,20],[30,-1,40,-20],[46,1,30,16],[46,-1,30,-16]].forEach(function(L,i){var p0=[cx+f*L[0],cy+L[1]*16],p1=[cx+f*(L[0]-L[2]),cy+L[1]*16+L[3]];var P=rot(strip45(p0,p1,i<2?3:1.6,i<2?6:1),cx,cy,a);if(i<2){var fr=[];for(var k=1;k<8;k++){var q=lerp(p0,p1,k/8);fr.push(q,[q[0],q[1]+L[1]*7],q);}LS(s,sol,rot(fr,cx,cy,a));}LY(s,sol,P,0);});
  LS(s,sol,rot([[cx-f*52,cy],[cx+f*36,cy]],cx,cy,a));HX(s,[body],2,f*20);LS(s,sol,rot(arc(cx,cy,40,18,PI*1.15,PI*1.6),cx,cy,a));LY(s,sol,body,0);
  var bg=[];bg.push([[4,16],[296,16]]);bg.push(wave(4,296,12,1.2,20,0));for(var k2=0;k2<5;k2++){var x=RR(R,10,290);var st=curve([[x,190],[x+RR(R,-20,20),120],[x+RR(R,-10,10),40]],6);bg.push(st);for(var j=2;j<st.length-2;j+=3){var q2=st[j];bg.push([q2,[q2[0]+(j%2?10:-10),q2[1]-8],q2]);}}
  seabed(bg,R,180,0);bg.push(waterS(R,4,296,22,174,RR(R,6.5,7.5),1));behind(s,bg,sol);return s;});

S('Dumbo octopus',['Ears Like an Elephant','Hovering in the Dark','Three Thousand Metres Down','Webbed Umbrella','Flap and Drift'],function(R){
  var s=[],sol=[],f=f48(R),cx=150+f*RR(R,-10,10),cy=RR(R,70,78);
  // a small deep-sea octopus hovering: a soft round mantle with two ear-like fins, big eyes, a webbed skirt of arms flaring below with cirri along the arms; seabed with sea pens and a brittle star
  var head=blob([[cx,cy-52],[cx+24,cy-44],[cx+32,cy-16],[cx+28,cy+10],[cx-28,cy+10],[cx-32,cy-16],[cx-24,cy-44]],6);
  var fins=[-1,1].map(function(sd){return rot(lens([cx+sd*24,cy-30],[cx+sd*62,cy-44],13),cx+sd*24,cy-30,0);});
  var n=8,tips=[];for(var i=0;i<=n;i++){var t2=i/n,a=PI*(0.12+0.76*t2);tips.push([cx-Math.cos(a)*86,cy+10+Math.sin(a)*70]);}
  var web=[[cx-28,cy+6]];tips.forEach(function(p,i){web.push(p);if(i<n){var q=tips[i+1];var m=lerp(p,q,0.5);web.push(lerp(m,[cx,cy+10],0.2));}});web.push([cx+28,cy+6]);
  [-1,1].forEach(function(sd){LY(s,sol,EP(cx+sd*13,cy-12,7,8),0);LY(s,sol,EP(cx+sd*13+f*1,cy-11,3,4),1,0);});
  fins.forEach(function(F){LY(s,sol,F,1.8,90);});clipIn(s,[hatch(head,2.4,f*30)],RP(f>0?cx+8:cx-40,cy-56,f>0?cx+40:cx-8,cy+12),sol.slice());LY(s,sol,head,0);
  var arms=[];tips.forEach(function(p){var c=lerp([cx,cy+8],p,0.5);arms.push(quad([cx,cy+8],[c[0]+(p[0]-cx)*0.1,c[1]+10],p,10));});
  arms.forEach(function(A2){var ci=[];for(var k=2;k<A2.length-1;k+=2){var q=A2[k];ci.push(q,[q[0]+2,q[1]+3],q);}LS(s,sol,A2.concat(ci));});
  clipIn(s,[hatch(web,3.4,f*-20)],web,sol.slice());LY(s,sol,web,0);
  var bg=[];seabed(bg,R,176,0);for(var k2=0;k2<4;k2++){var x2=RR(R,14,286);if(Math.abs(x2-cx)<96)continue;var pen=strip45([x2,176],[x2+RR(R,-6,6),118],3,2);bg.push(OP(pen));var br=[];for(var j=0;j<10;j++){var q2=lerp([x2,170],[x2,122],j/10);br.push(q2,[q2[0]-6,q2[1]-4],q2,[q2[0]+6,q2[1]-4],q2);}bg.push(br);}
  var bs=[150-f*110,184];var bsa=[];for(var j2=0;j2<5;j2++){var an=j2*TAU/5;bsa.push(bs,[bs[0]+Math.cos(an)*22,bs[1]+Math.sin(an)*8+Math.sin(an*3)*4]);}bsa.push(bs);bg.push(bsa);
  A(bg,hatch(RP(4,4,296,174),RR(R,4,4.8),f*15));behind(s,bg,sol);return s;});

S('Fiddler crab at its burrow',['One Big Claw','Waving to the Tide','Mudflat Semaphore','Eyes on Stalks','Low Water Courtship'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,138,144),cx=150-f*RR(R,20,34),cy=gy+10;
  // a little crab on wet mud raising one enormous claw, eyes up on stalks, walking legs splayed; its burrow and a scatter of sand pellets; mangrove roots and the tide line behind
  var sh=[[cx-34,cy-6],[cx-26,cy-24],[cx+26,cy-24],[cx+34,cy-6],[cx+20,cy+6],[cx-20,cy+6]];
  var big=rot(EP(cx+f*62,cy-34,26,15),cx+f*62,cy-34,f*-0.45);var fu=lens([cx+f*80,cy-50],[cx+f*124,cy-70],7),fl=lens([cx+f*84,cy-38],[cx+f*120,cy-56],5);LY(s,sol,fu,1.6,f*-30);LY(s,sol,fl,0);LY(s,sol,strip45([cx+f*30,cy-16],[cx+f*44,cy-26],5,7),0);
  var sm=[[cx-f*26,cy-14],[cx-f*40,cy-22],[cx-f*46,cy-16],[cx-f*30,cy-6]];
  [-1,1].forEach(function(sd){var e=[cx+sd*10,cy-46];LY(s,sol,EP(e[0],e[1],3,4),1,0);LY(s,sol,strip45([cx+sd*8,cy-24],[e[0],e[1]+4],1.4,1.2),0);});
  clipIn(s,[hatch(big,1.8,f*-30)],big,sol.slice());LY(s,sol,big,0);LY(s,sol,sm,1.4,0);
  for(var i=0;i<3;i++){[-1,1].forEach(function(sd){var p0=[cx+sd*24,cy-4+i*4],p1=[cx+sd*(46+i*6),cy-16+i*10],p2=[cx+sd*(56+i*8),cy+12+i*6];LY(s,sol,strip45(p0,p1,2.2,2),0);LY(s,sol,strip45(p1,p2,2,1),0);});}
  clipIn(s,[hatch(sh,2,0)],RP(cx-36,cy-26,cx+36,cy-14),sol.slice());LS(s,sol,[[cx-20,cy-14],[cx+20,cy-14]]);LY(s,sol,sh,0);
  var hx=150+f*80;LY(s,sol,EP(hx,cy+10,14,5),1.2,0);LS(s,sol,EP(hx,cy+10,20,8));for(var k=0;k<7;k++){var a=k*TAU/7;LY(s,sol,EP(hx+Math.cos(a)*30,cy+10+Math.sin(a)*12,2.4,2),0);}
  var bg=[];bg.push([[4,gy],[296,gy]]);var mud=[],d=1;for(var y=gy+4;y<196;y+=RR(R,3.6,4.4)){var w=wave(4,296,y,0.8,RR(R,30,60),R()*6);if(d<0)w.reverse();A(mud,w);d=-d;}bg.push([[4,gy]].concat(mud));
  for(var r=0;r<6;r++){var rx=RR(R,10,290);bg.push(curve([[rx-14,gy],[rx-6,gy-22],[rx,gy-50]],5));bg.push(curve([[rx+14,gy],[rx+6,gy-22],[rx,gy-50]],5));bg.push([[rx,gy-50],[rx,gy-80]]);}
  bg.push(wave(4,296,gy-80,6,40,0));A(bg,hatch(RP(4,4,296,gy-82),RR(R,6,7),0));behind(s,bg,sol);return s;});

S('Cannonball tree in flower',['Flowers on the Trunk','Fruit Like Iron Shot','Temple Garden Tree','Pink Hoods, Heavy Scent','Thud in the Night'],function(R){
  var s=[],sol=[],f=f48(R),tx=150-f*RR(R,30,44),gy=RR(R,176,180);
  // the trunk wrapped in tangled flowering stalks: big six-petalled flowers with a curled central hood, round heavy fruits hanging; leafy crown above, a path at the base
  var tw=30;var trunk=RP(tx-tw,4,tx+tw,gy);
  var fl=[[tx+f*20,70],[tx-f*24,96],[tx+f*30,122],[tx-f*10,146]];
  var fr=[[tx+f*54,110,18],[tx-f*56,140,16],[tx+f*66,156,14]];
  fr.forEach(function(F){LY(s,sol,EP(F[0],F[1],F[2],F[2]),0);shadeE(s,F[0],F[1],F[2],F[2],1.6,70,f,0.3);LS(s,sol,[[F[0],F[1]-F[2]],[tx+f*(F[0]>tx?1:-1)*0+ (F[0]>tx?tx+tw-2:tx-tw+2),F[1]-F[2]-20]]);});
  fl.forEach(function(c,i){var hood=[[c[0]-6,c[1]-2],[c[0],c[1]-14],[c[0]+12,c[1]-12],[c[0]+10,c[1]+2]];LY(s,sol,hood,1.2,60);for(var k=0;k<6;k++){var a=k*TAU/6+i;LY(s,sol,EP(c[0]+Math.cos(a)*13,c[1]+Math.sin(a)*11,8,7),0);}LY(s,sol,EP(c[0],c[1],6,6),1,0);});
  var st=[];for(var k2=0;k2<8;k2++){var y0=RR(R,40,170);st.push(curve([[tx-tw+4,y0],[tx+RR(R,-10,10),y0+RR(R,-14,14)],[tx+tw-4,y0+RR(R,-10,10)]],5));}st.forEach(function(p){LS(s,sol,p);});
  var bark=[];for(var x=tx-tw+3;x<tx+tw;x+=5)bark.push(wave(0,0,0,0,1).length?curve([[x,4],[x+RR(R,-2,2),100],[x+RR(R,-2,2),gy]],4):[]);clipIn(s,bark,trunk,sol.slice());LY(s,sol,trunk,0);
  var crown=[];for(var k3=0;k3<16;k3++){var p=[tx+f*RR(R,30,150),RR(R,6,40)];crown.push(lens(p,[p[0]+RR(R,-20,20),p[1]+RR(R,10,18)],5));}crown.forEach(function(L){LY(s,sol,L,1.4,45);});
  var bg=[];gnd(bg,R,gy);A(bg,hatch(RP(4,4,296,gy),RR(R,6,7),f*70));behind(s,bg,sol);return s;});

S('Sausage tree with fruit',['Fruit on Long Ropes','Shade on the Floodplain','Giraffes Avoid It','Red Flowers at Night','Hanging Heavy'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,160,166),tx=150+f*RR(R,-14,0);
  // a broad spreading tree: thick trunk, wide crown, and dozens of long grey fruits dangling on rope-like stalks below the leaves; a few dark red flowers; savanna grass
  var cr=blob([[tx-130,60],[tx-100,24],[tx-30,10],[tx+40,14],[tx+110,26],[tx+136,56],[tx+90,74],[tx-80,76]],6);
  var nf=RI(R,9,12);var frs=[];for(var i=0;i<nf;i++){var x=tx-110+i*220/(nf-1)+RR(R,-6,6),y0=70+RR(R,-4,6),L=RR(R,24,50),fl=RR(R,26,36);frs.push([x,y0,L,fl]);}
  frs.forEach(function(F){var top=[F[0],F[1]+F[2]];var P=lens(top,[top[0]+RR(R,-4,4),top[1]+F[3]],5.5);LY(s,sol,P,1.6,0);LS(s,sol,[[F[0],F[1]],top]);});
  for(var k=0;k<4;k++){var p=[tx+RR(R,-100,100),RR(R,64,74)];LY(s,sol,scallop(p[0],p[1],5,5,5,0.4),1.2,45);}
  var trunk=[[tx-16,gy],[tx-12,70],[tx+12,70],[tx+20,gy]];var lim=[[tx,80],[tx-60,60],[tx,80],[tx+70,56],[tx,80],[tx+10,40]];LS(s,sol,lim);
  clipIn(s,[hatch(trunk,2.8,90)],trunk,sol.slice());LY(s,sol,trunk,0);
  var lv=[];for(var k2=0;k2<22;k2++){var q=[tx+RR(R,-120,120),RR(R,18,70)];lv.push(lens(q,[q[0]+RR(R,-10,10),q[1]+RR(R,6,12)],3.4));}lv.forEach(function(L){LS(s,sol,OP(L));});LY(s,sol,cr,0);
  var bg=[];savannaBG(s,R,bg,sol,gy);return s;});

S('Jack-in-the-pulpit',['Preacher in the Woods','Striped Hood','Spring Under the Maples','Three Leaves Above','Hidden Flower'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,166,170),cx=150-f*RR(R,24,36);
  // a woodland plant: a striped hooded spathe curling over a club-shaped spadix, three-part leaves on tall stalks behind; leaf litter, a fallen log and fern fronds
  var sp=[[cx-20,gy-40],[cx-28,gy-90],[cx-14,gy-124],[cx+18,gy-132],[cx+36,gy-114],[cx+28,gy-96],[cx+16,gy-104],[cx+18,gy-84],[cx+20,gy-40]];
  var mouth=[[cx-12,gy-84],[cx-14,gy-108],[cx+4,gy-118],[cx+14,gy-104],[cx+12,gy-84]];var spad=lens([cx,gy-60],[cx,gy-102],5);
  LY(s,sol,spad,1.2,0);var str=[];for(var x=cx-12;x<cx+14;x+=4)str.push([x,gy-84],[x+2,gy-116]);clipIn(s,[str],mouth,sol.slice());LY(s,sol,mouth,0);
  var st2=[];for(var x2=cx-30;x2<cx+40;x2+=5)st2.push([[x2,gy-40],[x2+6,gy-136]]);clipIn(s,st2,sp,sol.slice());LY(s,sol,sp,0);
  LY(s,sol,RP(cx-3,gy-40,cx+3,gy),1,90);
  [[cx+f*50,-1],[cx+f*80,1]].forEach(function(L){var b=[L[0],gy],t=[L[0]+f*8,gy-150+L[1]*20];LY(s,sol,strip45(b,t,2,1.6),0);[-0.9,0,0.9].forEach(function(an){var a=-PI/2+an+f*0.1;var tip=[t[0]+Math.cos(a)*50,t[1]+Math.sin(a)*24-6];LY(s,sol,lens(t,tip,13),0);LS(s,sol,[t,tip]);});});
  var log=RP(150+f*60,gy-26,150+f*150,gy).map(function(p){return p;});log=RP(Math.min(150+f*60,150+f*150),gy-26,Math.max(150+f*60,150+f*150),gy);LY(s,sol,EP(log[f>0?0:1][0],gy-13,6,13),0);clipIn(s,[hatch(log,2.4,0)],log,sol.slice());LY(s,sol,log,0);
  for(var k=0;k<3;k++){var b2=[150-f*(120-k*18),gy];LS(s,sol,fern(b2,[b2[0]-f*10,b2[1]-50],[b2[0]+f*20,b2[1]-90],12));}
  var bg=[];bg.push([[4,gy],[296,gy]]);var lit=[];for(var y=gy+5;y<196;y+=6)for(var x3=8;x3<292;x3+=RR(R,16,24))lit.push(lens([x3,y],[x3+12,y+RR(R,-2,2)],2.4));A(bg,lit.slice(0,14));A(bg,hatch(RP(4,gy+2,296,196),4.4,10));
  for(var i=0;i<4;i++){var tx=RR(R,10,280);bg.push(RP(tx,4,tx+RR(R,10,18),gy));}A(bg,hatch(RP(4,4,296,gy),7,90));behind(s,bg,sol);return s;});

S('Ponytail palm in a pot',['Elephant Foot','Fountain of Leaves','Bottle-Bellied','Windowsill Desert','Slow Grower'],function(R){
  var s=[],sol=[],f=f48(R),ty=RR(R,160,166),cx=150-f*RR(R,16,26);
  // a swollen bulb-like trunk sitting in a clay pot, a slim stem and a fountain of long thin leaves curling down; window frame behind, a watering can on the sill
  var pb=ty-4,pt=ty-50;var pot=[[cx-38,pt],[cx+38,pt],[cx+30,pb],[cx-30,pb]];var rim=RP(cx-42,pt-8,cx+42,pt);
  var bulb=blob([[cx-30,pt-4],[cx-34,pt-24],[cx-18,pt-46],[cx-6,pt-70],[cx+6,pt-70],[cx+18,pt-46],[cx+34,pt-24],[cx+30,pt-4]],6);
  var top=[cx+RR(R,-2,2),pt-104];
  var lv=[];var nl=RI(R,16,20);for(var i=0;i<nl;i++){var a=-PI/2+(i/(nl-1)-0.5)*PI*1.5,L=RR(R,60,96);var c1=[top[0]+Math.cos(a)*L*0.5,top[1]+Math.sin(a)*L*0.5-14],e=[top[0]+Math.cos(a)*L*0.9,top[1]+Math.sin(a)*L*0.3+L*0.55];lv.push(quad(top,c1,e,12));}
  lv.forEach(function(p){LS(s,sol,p);});
  LY(s,sol,RP(cx-4,pt-106,cx+4,pt-64),1.2,90);
  var ring=[];for(var y=pt-60;y<pt-4;y+=6)ring.push(curve([[cx-30,y+2],[cx,y+5],[cx+30,y+2]],4));clipIn(s,ring,bulb,sol.slice());shX(s,sol,bulb,cx+f*10,cx+f*36,2,90);LY(s,sol,bulb,0);
  LY(s,sol,rim,1.4,0);clipIn(s,[hatch(pot,2.6,f*-70)],RP(f>0?cx+8:cx-40,pt,f>0?cx+40:cx-8,pb),sol.slice());LS(s,sol,wave(cx-34,cx+34,pt+20,1.6,12,0));LY(s,sol,pot,0);
  var wx=150+f*104;var can=[[wx-20,ty-4],[wx-22,ty-40],[wx+20,ty-40],[wx+18,ty-4]];LY(s,sol,strip45([wx+f*20,ty-30],[wx+f*52,ty-56],3,2),0);LY(s,sol,EP(wx+f*52,ty-57,5,3),0);LS(s,sol,arc(wx,ty-40,16,18,PI,TAU));LY(s,sol,can,2,90);
  var win=RP(40,16,260,ty-20);var wb=[];wb.push([[150,16],[150,ty-20]]);wb.push([[40,(16+ty-20)/2],[260,(16+ty-20)/2]]);A(wb,hatch(RP(4,4,40,ty-8),7,90));A(wb,hatch(RP(260,4,296,ty-8),7,90));A(wb,hatch(RP(40,4,260,16),3,0));wb.push(OP(win));wb.push(OP(RP(44,20,256,ty-24)));
  var hs=[];hills(hs,R,ty-24,RR(R,20,34),0);A(wb,hs);behind(s,wb,sol);var tb=[];tableS(tb,R,ty,'stripes');behind(s,tb,sol);return s;});

S('Tongkonan house',['Roof Like a Boat','Buffalo Horns by the Door','Toraja Highlands','Carved Gable, Red and Black','Ancestral House'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,166,170),cx=150+f*RR(R,-6,6);
  // a house on stilts with a great saddle roof sweeping up to points at both ends, a carved gable with geometric patterns, a post stacked with buffalo horns; rice barn and terraces behind
  var w=74,eb=gy-62,et=gy-110;
  var roof=[[cx-w-6,et+6]].concat(quad([cx-w-6,et+6],[cx,et+40],[cx+w+6,et+6],16)).concat([[cx+w+40,et-44],[cx+w+20,et-40]]).concat(quad([cx+w+20,et-40],[cx,et-8],[cx-w-20,et-40],16)).concat([[cx-w-40,et-44]]);
  var gab=[[cx-w,eb],[cx+w,eb],[cx+w,et+8],[cx-w,et+8]];
  var pt=[];for(var x=cx-w+4;x<cx+w-4;x+=14)pt.push([x,eb-20],[x+7,eb-34],[x+14,eb-20]);LS(s,sol,pt);LS(s,sol,[[cx-w,eb-20],[cx+w,eb-20]]);LS(s,sol,[[cx-w,eb-36],[cx+w,eb-36]]);
  var spl=[];for(var x2=cx-w+8;x2<cx+w-6;x2+=16)spl.push(spiral(x2+4,eb-8,1,5,1.4,0));spl.forEach(function(p){LS(s,sol,p);});
  var hp=cx+f*(w+30);for(var k=0;k<5;k++){var y=eb-10-k*10;LY(s,sol,[[hp-16,y+2],[hp-4,y-4],[hp,y],[hp+4,y-4],[hp+16,y+2],[hp+4,y+2],[hp,y+4],[hp-4,y+2]],0);}LY(s,sol,RP(hp-3,eb-60,hp+3,gy),1,90);
  clipIn(s,[zz(cx-w,cx+w,et+8,eb-38,5)],gab,sol.slice());LY(s,sol,gab,0);
  clipIn(s,[hatch(roof,2.4,f*10)],roof,sol.slice());LY(s,sol,roof,0);
  for(var p=0;p<6;p++){var px=cx-w+6+p*(2*w-12)/5;LY(s,sol,RP(px-3,eb,px+3,gy),1.2,90);}LY(s,sol,RP(cx-w,eb,cx+w,eb+6),0);
  var bx=cx-f*(w+70);var bb=RP(bx-22,gy-60,bx+22,gy-32);LY(s,sol,[[bx-30,gy-58],[bx-40,gy-84],[bx,gy-74],[bx+40,gy-84],[bx+30,gy-58]],2,f*20);LY(s,sol,bb,0);[-16,16].forEach(function(d){LY(s,sol,RP(bx+d-2,gy-32,bx+d+2,gy),0);});
  var bg=[];gnd(bg,R,gy);var tr=[];for(var y2=gy-6;y2>gy-50;y2-=8)tr.push(wave(4,296,y2,2,60,y2));A(bg,tr);hills(bg,R,gy-50,RR(R,20,30),5);behind(s,bg,sol);sky(s,R,gy-51,sol);return s;});

S('Musgum mud huts',['Shells of Earth','Ribbed for Climbing','Built Without Scaffold','Village on the Logone','Tall as Two Men'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,166,170);
  // a cluster of tall bullet-shaped clay houses covered in raised chevron ribs, keyhole doorways, a low wall joining them; a granary, a tree and the flat floodplain
  var huts=[[150+f*RR(R,-10,0),gy,40,120],[150-f*80,gy+4,32,96],[150+f*78,gy+2,30,88]];
  huts.forEach(function(H,i){var P=dome49(H[0],H[1],H[2],H[3]);var door=[[H[0]-7,H[1]],[H[0]-8,H[1]-20]].concat(arc(H[0],H[1]-24,8,8,PI,TAU)).concat([[H[0]+8,H[1]-20],[H[0]+7,H[1]]]);LY(s,sol,door,1.2,90);
    var rib=[];for(var y=H[1]-6,r=0;y>H[1]-H[3]+10;y-=10,r++){var p=[];for(var x=H[0]-H[2];x<=H[0]+H[2];x+=8)p.push([x+(r%2)*4,y],[x+4+(r%2)*4,y-7]);rib.push(r%2?p.reverse():p);}clipIn(s,[rib.reduce(function(a,b){return a.concat(b);},[])],P,sol.slice());
    shX(s,sol,P,H[0]+f*H[2]*0.5,H[0]+f*H[2],2,90);LY(s,sol,P,0);LY(s,sol,EP(H[0],H[1]-H[3]+2,4,3),0);});
  var wl=[[30,gy-20],[270,gy-20],[270,gy],[30,gy]];clipIn(s,[hatch(wl,3,0)],wl,sol.slice());LY(s,sol,wl,0);
  var gx=150-f*130;LY(s,sol,[[gx-14,gy-50],[gx,gy-70],[gx+14,gy-50]],2,f*30);LY(s,sol,RP(gx-12,gy-50,gx+12,gy-10),0);
  var bg=[];gnd(bg,R,gy);acacia(bg,150+f*126,gy,RR(R,0.9,1.1));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Blackhouse on a croft',['Thatch Held Down with Stones','Peat Smoke Through the Roof','Hebridean Croft','Walls Two Metres Thick','Wind Off the Atlantic'],function(R){
  var s=[],sol=[],f=f48(R),gy=RR(R,148,154),cx=150-f*RR(R,10,22);
  // a long low stone cottage with a rounded thatched roof netted with ropes and weighted with hanging stones, a small door and window, smoke; a peat stack, a fence, hills and the sea
  var w=96,wt=gy-40,rt=gy-84;var wall=[[cx-w,gy],[cx-w-4,wt],[cx+w+4,wt],[cx+w,gy]];
  var roof=[[cx-w+4,wt]].concat(arc(cx,wt,w-4,44,PI,TAU)).concat([[cx+w-4,wt]]);
  var door=RP(cx-f*20-9,gy-30,cx-f*20+9,gy);var win=RP(cx+f*40-7,gy-28,cx+f*40+7,gy-16);LY(s,sol,door,1.6,90);LY(s,sol,win,0);
  var stones=[];for(var i=0;i<7;i++){var x=cx-w+18+i*(2*w-36)/6;stones.push([x,wt+8]);}stones.forEach(function(p){LY(s,sol,EP(p[0],p[1],5,4),1.2,0);});
  var net=[];stones.forEach(function(p,i){net.push([p[0],p[1]-4],[p[0],wt],[cx+(p[0]-cx)*0.2,rt+6]);});LS(s,sol,net);
  LS(s,sol,arc(cx,wt,w-4,30,PI*1.1,PI*1.9));
  LS(s,sol,curve([[cx+f*10,rt-2],[cx+f*20,rt-24],[cx+f*6,rt-46],[cx+f*24,rt-70]],6));
  clipIn(s,[hatch(roof,2.6,90)],roof,sol.slice());LY(s,sol,roof,0);
  var stn=[];for(var y=gy-6;y>wt;y-=8){var p=[];for(var x2=cx-w;x2<cx+w;x2+=RR(R,10,16))p.push([x2,y],[x2+5,y-3]);stn.push(p);}clipIn(s,stn,wall,sol.slice());LY(s,sol,wall,0);
  var px=cx+f*(w+40);LY(s,sol,[[px-26,gy],[px-22,gy-30],[px+22,gy-30],[px+26,gy]],0);LS(s,sol,brickS(px-24,gy-28,px+24,gy,10,6));
  var fe=[];for(var x3=4;x3<296;x3+=20)fe.push([[x3,gy+18],[x3,gy+4]]);fe.push([[4,gy+8],[296,gy+8]]);behind(s,fe,sol);
  var bg=[];gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,26,36),5);bg.push(waterS(R,4,296,gy-46,gy-30,4,0.5).slice(0,0));behind(s,bg,sol);sky(s,R,gy-3,sol);return s;});

S('Banner cloud on a peak',['Flag on the Summit','Wind from the West','Cloud That Never Leaves','Lee Side Plume','Alpine Pennant'],function(R){
  var s=[],sol=[],f=f48(R),pk=[150-f*RR(R,20,34),RR(R,30,36)],gy=RR(R,160,166);
  // a sharp pyramid peak with a long cloud streaming from its lee side like a flag; snowfields and rock bands, lower ridges, a lake and pines below
  var mt=[[pk[0]-110,gy-30],[pk[0]-40,pk[1]+50],pk,[pk[0]+30,pk[1]+40],[pk[0]+120,gy-30]];
  var cl=[[pk[0]+4,pk[1]+6]];for(var x=pk[0]+10;x<=296;x+=8)cl.push([x,pk[1]-6+(x-pk[0])*0.06+3*Math.sin(x/9)]);for(var x2=296;x2>=pk[0]+10;x2-=8)cl.push([x2,pk[1]+18+(x2-pk[0])*0.14+4*Math.sin(x2/11)]);
  if(f<0)cl=cl.map(function(p){return [2*pk[0]-p[0]<4?4:2*pk[0]-p[0],p[1]];});
  var cs=[];for(var y=pk[1];y<pk[1]+60;y+=6)cs.push(wave(4,296,y,1.4,30,y));clipIn(s,cs,cl,sol.slice());LY(s,sol,cl,0);
  var snow=[[pk[0]-22,pk[1]+30],pk,[pk[0]+16,pk[1]+24],[pk[0]+4,pk[1]+40],[pk[0]-6,pk[1]+34]];LY(s,sol,snow,0);
  clipIn(s,[hatch([pk,[pk[0]+30,pk[1]+40],[pk[0]+120,gy-30],[pk[0],gy-30]],2.2,f*60)],mt,sol.slice());
  var bands=[];for(var k=0;k<5;k++){var y2=pk[1]+50+k*14;bands.push(wave(pk[0]-80,pk[0]+90,y2,3,24,k));}clipIn(s,bands,mt,sol.slice());LY(s,sol,mt,0);
  var lake=[[40,gy-4],[260,gy-4],[240,gy+14],[60,gy+14]];var lw=rows(40,260,gy,gy+12,3);clipIn(s,[lw],lake,sol.slice());LY(s,sol,lake,0);
  for(var i=0;i<8;i++){var x3=RR(R,8,292);if(x3>40&&x3<260)continue;var pp=pine(x3,gy+20,RR(R,0.7,1.1));pp.forEach(function(P){LS(s,sol,P);});}
  var bg=[];gnd(bg,R,gy+20);hills(bg,R,gy-28,RR(R,30,46),5);behind(s,bg,sol);sky(s,R,gy-29,sol);return s;});

S('Penitentes on a glacier',['Field of Ice Blades','Pilgrims in White','High Andes Noon','Sun-Carved Spikes','Kneeling Snow'],function(R){
  var s=[],sol=[],f=f48(R),hz=RR(R,78,86);
  // rows of tall jagged snow spikes leaning toward the sun, getting smaller toward the horizon; volcanoes beyond and a fierce small sun
  for(var r=0;r<5;r++){var y=196-r*21,h=70-r*10,w=26-r*3,ph=RR(R,0,w);if(y-h<hz)h=y-hz+2;var P=[[4,y]];for(var x=4-ph;x<300;x+=w){var lean=f*h*0.12;[[x+w*0.42+lean,y-h*RR(R,0.8,1)],[x+w*0.52+lean,y-h*RR(R,0.5,0.7)],[x+w*0.62+lean,y-h*RR(R,0.85,1.05)],[x+w,y-h*RR(R,0.05,0.2)]].forEach(function(p){P.push([Math.max(4,Math.min(296,p[0])),p[1]]);});}P.push([296,y]);
    var held=sol.slice();for(var x2=4-ph;x2<300;x2+=w){var lean2=f*h*0.12,tp=[x2+w*(f>0?0.62:0.42)+lean2,y-h*0.86],bt=[x2+w*(f>0?0.92:0.08),y-1],zg=[];for(var k=0;k<=6;k++){var q=lerp(tp,bt,k/6);zg.push(k%2?[q[0]-f*w*0.16*(k/6),q[1]]:q);}if(x2>-10&&x2<294)behind(s,[zg.map(function(p){return [Math.max(4,Math.min(296,p[0])),p[1]];})],held);}LY(s,sol,P,0);}
  var sx=150+f*RR(R,60,90),sy=RR(R,26,32);
  var bg=[];var pk=[];peaks(pk,R,hz,RR(R,40,54),3,4.4);A(bg,pk);bg.push([[4,hz],[296,hz]]);behind(s,bg,sol);
  var sn=EP(sx,sy,9,9);LY(s,sol,sn,1.2,0);var ry=[];for(var k=0;k<10;k++){var a=k*TAU/10;ry.push([sx+Math.cos(a)*12,sy+Math.sin(a)*12],[sx+Math.cos(a)*20,sy+Math.sin(a)*20],[sx+Math.cos(a)*12,sy+Math.sin(a)*12]);}LS(s,sol,ry);sol.push(EP(sx,sy,22,22));
  sky(s,R,hz-1,sol);return s;});

S('Pancake ice on the sea',['First Freeze of the Season','Plates on Dark Water','Rims Raised by Bumping','Southern Ocean Calm','Lily Pads of Ice'],function(R){
  var s=[],sol=[],f=f48(R),hz=RR(R,70,78);
  // rounded plates of new ice with raised rims floating close together on calm dark water, smaller toward the horizon; a low sun and an ice shelf edge far off
  var rows3=[[176,40,9,7],[148,30,7,7],[124,22,5.6,8],[106,16,4.4,10],[92,11,3.4,13]];
  rows3.forEach(function(r,ri){var y=r[0],rx=r[1],ry=r[2],n=r[3];var x0=RR(R,-rx,0);for(var i=0;i<n+1;i++){var cx=x0+i*(300/n)+RR(R,-rx*0.2,rx*0.2),cy=y+RR(R,-ry*0.6,ry*0.6);if(cx<-rx*0.5||cx>300+rx*0.5)continue;var a=rx*RR(R,0.8,1.05);var P=EP(Math.max(4+a*0.6,Math.min(296-a*0.6,cx)),cy,a,ry*RR(R,0.85,1.1));LY(s,sol,P,0);if(ri<3)LS(s,sol,scaleAbout(P,P[0][0]-a,cy,1).map(function(p,j){return p;}).slice(0,0).length?[]:EP(Math.max(4+a*0.6,Math.min(296-a*0.6,cx)),cy-1,a*0.82,ry*0.7));}});
  var sx=150-f*RR(R,50,80),sy=hz-14;LY(s,sol,arc(sx,hz,16,14,PI,TAU).concat([[sx+16,hz]]),1.2,0);
  var shelf=[[150+f*20,hz],[150+f*30,hz-8],[296*(f>0?1:0)+(f>0?0:4),hz-8],[296*(f>0?1:0)+(f>0?0:4),hz]];LY(s,sol,shelf,1.4,90);
  var bg=[];bg.push([[4,hz],[296,hz]]);A(bg,hatch(RP(4,hz,296,196),RR(R,3.4,3.8),0));behind(s,bg,sol);sky(s,R,hz-1,sol);return s;});

// ---- batch 49 master: a close-up (type 2): the woodland floor at beetle height, no horizon ----
function toad49(s,sol,R,cx,b,h,rw,f,spots){var top=b-h,ch=rw*0.62;
  var cap=[[cx-rw,top]].concat(arc(cx,top,rw,ch,PI,TAU)).concat([[cx+rw,top],[cx+rw*0.9,top+3]]).concat(arc(cx,top+3,rw*0.9,rw*0.16,0,PI)).concat([[cx-rw*0.9,top+3]]);
  for(var i=0;i<spots;i++){var a=f>0?PI*(1.1+0.42*(i+0.5)/spots):PI*(1.48+0.42*(i+0.5)/spots),rr=RR(R,0.45,0.8);var px=cx+Math.cos(a)*rw*rr,py=top+Math.sin(a)*ch*rr;LY(s,sol,EP(px,py,RR(R,3,5.5),RR(R,2.4,4)),0);}
  var sh=arc(cx,top,rw,ch,f>0?1.55*PI:1.05*PI,f>0?1.95*PI:1.45*PI).concat([[cx+f*rw*0.35,top-ch*0.3]]);var gl=[],n=Math.round(rw/2.2);for(var k=0;k<=n;k++){var t=k/n,a2=PI*(1-t);gl.push(k%2?[cx+Math.cos(a2)*rw*0.88,top+3+Math.sin(a2)*rw*0.15]:[cx+Math.cos(a2)*rw*0.16,top+6+Math.sin(a2)*rw*0.05]);}
  LS(s,sol,gl);var shp=poly(sh);clipIn(s,[hatch(sh,2,f*55)],sh,sol.slice());LY(s,sol,cap,0);
  var sw=rw*0.2;var ring=[[cx-sw-5,top+h*0.28],[cx+sw+5,top+h*0.28],[cx+sw+2,top+h*0.36],[cx-sw-2,top+h*0.36]];LY(s,sol,ring,0);
  var stem=[[cx-sw*0.8,top+6],[cx+sw*0.8,top+6],[cx+sw,b-4],[cx+sw*1.3,b],[cx-sw*1.3,b],[cx-sw,b-4]];clipIn(s,[hatch(stem,2.2,90)],stem,sol.slice());LY(s,sol,stem,0);return cap;}
function oak49(cx,cy,L,a){var p=[];for(var i=0;i<=40;i++){var t=i/40,x=-L/2+L*t,w=L*0.2*Math.sin(PI*t)*(1+0.35*Math.abs(Math.sin(t*PI*5)));p.push([x,-w]);}for(var j=40;j>=0;j--){var t2=j/40,x2=-L/2+L*t2,w2=L*0.2*Math.sin(PI*t2)*(1+0.35*Math.abs(Math.sin(t2*PI*5+0.4)));p.push([x2,w2]);}
  var c=Math.cos(a),sn=Math.sin(a);return p.map(function(q){return [cx+q[0]*c-q[1]*sn,cy+q[0]*sn+q[1]*c];});}
MASTER={name:'Woodland floor at beetle height',titles:['Toadstools After Rain','Under the Fern Fronds','A Snail\'s Morning','Small World, Up Close','Leaf Litter Country','Autumn, Knee High and Lower'],build:function(R){
  var s=[],sol=[],f=f48(R);
  // ---- front: a snail climbing a leaf, a ground beetle, acorns in their cups ----
  var sx=150-f*RR(R,60,74),sy=RR(R,172,178);var shell=spiral(sx,sy-20,1.5,17,3.2,f>0?0:PI);LS(s,sol,shell);var she=EP(sx,sy-20,18,18);sol.push(she);
  var foot=[[sx-f*16,sy-6],[sx+f*28,sy-8],[sx+f*44,sy-18],[sx+f*48,sy-14],[sx+f*40,sy-2],[sx-f*20,sy]];LS(s,sol,[[sx+f*40,sy-16],[sx+f*46,sy-36]]);LS(s,sol,[[sx+f*44,sy-16],[sx+f*54,sy-32]]);LY(s,sol,EP(sx+f*46,sy-37,2,2),0);LY(s,sol,EP(sx+f*54,sy-33,2,2),0);clipIn(s,[rows(sx-30,sx+50,sy-8,sy,2)],foot,sol.slice());LY(s,sol,foot,0);
  var bx=150+f*RR(R,40,56),by=RR(R,180,184);var bel=EP(bx,by-8,18,8),pro=EP(bx+f*20,by-8,7,6),bh=EP(bx+f*29,by-8,4,4);LY(s,sol,bh,0);LY(s,sol,pro,1.2,90);LS(s,sol,[[bx-18,by-8],[bx+18,by-8]]);HX(s,[bel],1.6,f*30);LY(s,sol,bel,0);
  for(var l=0;l<3;l++){[-1,1].forEach(function(sd){var p0=[bx-6+l*10,by-8+sd*6];LS(s,sol,[p0,[p0[0]+(l-1)*8,p0[1]+sd*8],[p0[0]+(l-1)*12,p0[1]+sd*12]]);});}LS(s,sol,[[bx+f*32,by-10],[bx+f*44,by-18]]);LS(s,sol,[[bx+f*32,by-6],[bx+f*46,by-2]]);
  var ax=150+f*RR(R,110,124);[[0,0],[16,4],[-12,6]].forEach(function(o,i){var c=[ax+f*o[0],186+o[1]-RR(R,0,2)],nut=EP(c[0],c[1]-10,7,10),cup=[[c[0]-9,c[1]-14],[c[0]+9,c[1]-14],[c[0]+7,c[1]-6],[c[0]-7,c[1]-6]];LY(s,sol,cup,0);HX(s,[cup],1.6,45);shX(s,sol,nut,c[0]+f*2,c[0]+f*8,1.4,90);LY(s,sol,nut,0);LS(s,sol,[[c[0],c[1]-14],[c[0],c[1]-18]]);});
  // ---- toadstools: a big one, a medium one and a small one ----
  var t1=[150+f*RR(R,4,14),RR(R,170,174)];toad49(s,sol,R,t1[0],t1[1],RR(R,96,104),RR(R,50,54),f,RI(R,6,8));
  toad49(s,sol,R,150+f*RR(R,84,94),RR(R,160,164),RR(R,62,70),RR(R,30,34),f,RI(R,4,6));
  toad49(s,sol,R,150-f*RR(R,108,118),RR(R,154,158),RR(R,40,46),RR(R,20,22),f,3);
  // ---- moss cushions and fallen oak leaves on the ground ----
  var moss=[];for(var m=0;m<4;m++){var mx=20+m*80+RR(R,-10,10),my=RR(R,186,192);var P=scallop(mx,my,RR(R,26,34),RR(R,8,11),14,0.18);LY(s,sol,P,0);clipIn(s,[zz(mx-36,mx+36,my-12,my+12,3.2)],P,sol.slice());}
  var lvs=[[150-f*20,178,70,-0.25],[150+f*130,168,60,0.5],[150-f*130,180,64,0.15],[150-f*40,150,54,-0.5],[150+f*50,150,50,0.35]];
  lvs.forEach(function(L,i){var P=oak49(L[0],L[1],L[2],L[3]);var mid=[[L[0]-Math.cos(L[3])*L[2]*0.5,L[1]-Math.sin(L[3])*L[2]*0.5],[L[0]+Math.cos(L[3])*L[2]*0.5,L[1]+Math.sin(L[3])*L[2]*0.5]];var vn=[];for(var k=1;k<6;k++){var q=lerp(mid[0],mid[1],k/6);vn.push(q,[q[0]-Math.sin(L[3])*12+Math.cos(L[3])*6,q[1]+Math.cos(L[3])*12+Math.sin(L[3])*6],q,[q[0]+Math.sin(L[3])*12+Math.cos(L[3])*6,q[1]-Math.cos(L[3])*12+Math.sin(L[3])*6],q);}
    LS(s,sol,mid.concat([mid[1]]));clipIn(s,[vn],P,sol.slice());LY(s,sol,P,0);});
  // ---- fern fronds arching in from the sides, grass blades ----
  [[150-f*150,196,150-f*90,90,150-f*20,40],[150+f*150,140,150+f*120,70,150+f*60,30],[150-f*150,120,150-f*110,40,150-f*60,8]].forEach(function(F,i){var fr=fern([F[0],F[1]],[F[2],F[3]],[F[4],F[5]],RR(R,48,60));LS(s,sol,fr);});
  for(var g=0;g<5;g++){var gx=RR(R,10,290),gb=RR(R,184,194),gh=RR(R,40,90);LS(s,sol,quad([gx,gb],[gx+RR(R,-6,6),gb-gh*0.6],[gx+RR(R,-24,24),gb-gh],8));}
  // ---- behind: the foot of a big tree trunk with roots, then dim leaf-litter hatching to the top ----
  var tx=150+f*RR(R,96,110);var tr=[[tx-40,4],[tx+40,4],[tx+44,120],[tx+70,150],[tx+20,140],[tx-24,140],[tx-64,152],[tx-46,120]];
  var bark=[],dd=1;for(var x=tx-46;x<tx+46;x+=6){var c=[[x,4],[x+RR(R,-2,2),70],[x+RR(R,-3,3),140]];var cv=curve(c,5);if(dd<0)cv.reverse();A(bark,cv);dd=-dd;}clipIn(s,[bark],tr,sol.slice());LY(s,sol,tr,0);
  var bg=[];A(bg,hatch(RP(4,4,296,196),RR(R,4.2,4.6),f*-65));bg.push([[4,4],[296,4],[296,196],[4,196],[4,4]]);behind(s,bg,sol);
  return s;}};

return {number:49,startedOn:"2026-12-29",notes:(typeof NOTES49!=="undefined"?NOTES49:""),master:MASTER,subjects:SUBJ};
})();
