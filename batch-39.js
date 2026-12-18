// Endless Etch — batch 39. 48 subjects for 2026-12-19 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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
S('Cheese press in a dairy',['Whey Into the Bowl','Screwed Down Overnight','Farmhouse Truckle','Pressed by Hand','Curds to Cheese'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,172,178),cx=150-f*RR(R,22,34);
  var wx=cx+f*RR(R,96,106),wr=RR(R,22,26),wh=RR(R,20,24);
  LY(s,sol,[[wx-f*wr*1.3,ty-1.5],[wx-f*wr*0.3,ty-3.5],[wx-f*wr*0.3,ty-0.5],[wx-f*wr*1.3,ty+0.5]],0);
  var wedge=[[wx+f*wr*0.2,ty-wh-wr*0.3],[wx+f*wr*0.95,ty-wh-wr*0.05],[wx+f*wr*0.95,ty-2],[wx+f*wr*0.2,ty-4]];
  cylS(s,sol,wx,ty-1,wr,wh,RR(R,1.5,1.9),f*80);s.push(EP(wx,ty-1-wh,wr*0.7,wr*0.2).concat([[wx+wr*0.7,ty-1-wh]]));
  var bw=RR(R,46,52),bh=8,mw=RR(R,21,25),mh=RR(R,26,30),mb=ty-bh;
  var bowl=[[cx+f*(bw+4),ty-9]].concat(quad([cx+f*(bw+4),ty-9],[cx+f*(bw+10),ty],[cx+f*(bw+18),ty-1],8).slice(1)).concat(quad([cx+f*(bw+18),ty-1],[cx+f*(bw+28),ty],[cx+f*(bw+32),ty-9],8).slice(1));
  LY(s,sol,bowl,1.3,0);s.push(waterS(R,cx+f*(bw+6),cx+f*(bw+30),ty-8,ty-7,2,0.5));
  var spout=[[cx+f*bw,ty-6],[cx+f*(bw+12),ty-9],[cx+f*(bw+12),ty-7],[cx+f*bw,ty-3]];LY(s,sol,spout,0);
  var mould=[[cx-mw,mb-mh],[cx-mw,mb]].concat(arc(cx,mb,mw,mw*0.25,PI,0)).concat([[cx+mw,mb-mh]]);
  var fol=RP(cx-mw-3,mb-mh-7,cx+mw+3,mb-mh);LY(s,sol,fol,RR(R,1.3,1.6),90);
  LY(s,sol,mould,0);clipIn(s,[rows(cx-mw,cx+mw,mb-mh+3,mb+4,RR(R,4.5,5.5))],mould,sol.slice(0,-1));shX(s,sol.slice(0,-1),mould,cx+f*mw*0.45,cx+f*mw,1.4,f*80);
  var ph=RR(R,98,108),top=ty-ph,beam=RP(cx-bw,top,cx+bw,top+13),sx=cx;
  var bar=[[sx-f*36,top-12],[sx+f*36,top-12]];s.push(bar);LY(s,sol,EP(sx-f*36,top-12,2.6,2.6),0);LY(s,sol,EP(sx+f*36,top-12,2.6,2.6),0);
  LY(s,sol,RP(sx-5,top-16,sx+5,top-8),1.2,90);
  var scr=RP(sx-3.5,top+13,sx+3.5,mb-mh-7);LY(s,sol,scr,0);s.push(thread39(sx,top+14,mb-mh-8,3.5,2.4));
  LY(s,sol,beam,0);clipIn(s,[waterS(R,cx-bw,cx+bw,top+2,top+12,3,0.5)],beam,sol.slice(0,-1));
  [cx-bw+3,cx+bw-11].forEach(function(x){var P=RP(x,top+13,x+8,mb);LY(s,sol,P,0);clipIn(s,[zz(x,x+8,top+14,mb,2.2)],P,sol.slice(0,-1));});
  var base=RP(cx-bw,ty-bh,cx+bw,ty);LY(s,sol,base,1.5,0);
  var cloth=[[cx-f*(bw+6),ty]].concat(quad([cx-f*(bw+6),ty],[cx-f*(bw+16),ty-30],[cx-f*(bw+30),ty-36],10).slice(1)).concat([[cx-f*(bw+40),ty-30],[cx-f*(bw+42),ty]]);
  LY(s,sol,cloth,0);clipIn(s,[hatch(cloth,RR(R,3.2,3.8),0),hatch(cloth,RR(R,3.2,3.8),90)],cloth,sol.slice(0,-1));
  return wallT(s,R,ty,sol);});

S('Three-tier cake stand',['Tea at Four','Scones on the Middle Plate','Crusts Off','Sandwich, Scone, Fancy','Silver and Bone China'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,180,186),cx=150+f*RR(R,-22,-8);
  cup37(s,sol,cx+f*RR(R,82,92),ty-3,RR(R,13,15),f);
  var pot=cx-f*RR(R,88,98),pw=RR(R,20,23),pb=ty-3,body=EP(pot,pb-pw*0.95,pw,pw*0.9);
  LY(s,sol,EP(pot,pb-pw*1.9,4,3),0);LY(s,sol,EP(pot,pb-pw*1.7,pw*0.55,pw*0.16),0);
  var sp=tube(curve([[pot-f*pw*0.7,pb-pw*0.8],[pot-f*pw*1.35,pb-pw*1.05],[pot-f*pw*1.7,pb-pw*1.75]],6),function(u){return 3.2-1.6*u;}).P;LY(s,sol,sp,0);
  LS(s,sol,arc(pot+f*pw*1.05,pb-pw*1.0,pw*0.42,pw*0.48,-PI/2,PI/2).map(function(p){return [f>0?p[0]:2*pot-p[0],p[1]];}));
  LY(s,sol,body,0);shX(s,sol.slice(0,-1),body,pot+f*pw*0.35,pot+f*pw,1.4,f*70);
  var tiers=[[ty-14,RR(R,56,60)],[ty-62,RR(R,44,48)],[ty-106,RR(R,30,33)]];
  LY(s,sol,EP(cx,ty-128,3,3),0);
  tiers.slice().reverse().forEach(function(t,ti){var y=t[0],w=t[1],k=2-ti;
    var items=[];
    if(k===0){var n=4;for(var i=0;i<n;i++){var x=cx-w*0.72+i*w*0.48;items.push([[x-10,y-2],[x,y-18-(i%2)*3],[x+10,y-2]]);}}
    else if(k===1){var n2=3;for(var j=0;j<n2;j++){var xx=cx-w*0.55+j*w*0.55;items.push(blob([[xx-11,y-2],[xx-10,y-12],[xx,y-16],[xx+10,y-12],[xx+11,y-2]],4));}}
    else{for(var q=0;q<3;q++){var xq=cx-w*0.55+q*w*0.55;items.push([[xq-7,y-2],[xq-8,y-9]].concat(scallop(xq,y-11,8.5,4,6,0.12).slice(18,60)).concat([[xq+8,y-9],[xq+7,y-2]]));}}
    items.forEach(function(P,ii){LY(s,sol,P,0);if(k===0)clipIn(s,[rows(cx-w,cx+w,y-12,y-8,2)],P,sol.slice(0,-1));else if(k===1)clipIn(s,[hatch(P,1.6,f*30)],RP(cx-w,y-8,cx+w,y),sol.slice(0,-1));else clipIn(s,[zz(cx-w,cx+w,y-9,y-2,1.6)],P,sol.slice(0,-1));});
    var pl=EP(cx,y,w,w*0.12);LY(s,sol,pl,0);s.push(scallop(cx,y+0.5,w*0.95,w*0.1,RI(R,18,22),0.04));});
  var rod=RP(cx-1.6,ty-126,cx+1.6,ty-10);LY(s,sol,rod,0);
  LY(s,sol,lathe(cx,[ty-12,ty-8,ty-4,ty-1],[3,6,12,16]),1.4,0);
  return wallT(s,R,ty,sol);});

S('Roast chicken on a platter',['Sunday, One O\'Clock','Carve at the Table','Crisp Skin, Lemon In','Wishbone Later','Gravy Boat Waiting'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,178,184),cx=150+f*RR(R,-12,4),py=ty-16,cy=py-26;
  var fork=[[cx+f*84,py+12],[cx+f*128,py-20],[cx+f*131,py-17],[cx+f*88,py+15]];LY(s,sol,fork,0);
  s.push([[cx+f*124,py-16],[cx+f*144,py-32],[cx+f*126,py-14],[cx+f*146,py-29],[cx+f*128,py-13],[cx+f*148,py-26]]);
  for(var i=0;i<RI(R,4,5);i++){var x=cx+f*(-80+i*16)+RR(R,-3,3),y=py+RR(R,4,8);lumps(s,sol,R,x-5,x+5,y,1,RR(R,6,7.5),RR(R,1.4,1.8));}
  [[[cx+f*14,cy+14],[cx+f*40,cy+2],[cx+f*60,cy-14]],[[cx+f*4,cy+6],[cx+f*30,cy-8],[cx+f*46,cy-26]]].forEach(function(pts){var e=pts[2];
    LY(s,sol,EP(e[0]+f*3,e[1]-3,4.5,4.5),0);var P=limb(s,sol,pts,12,5,0,0);clipIn(s,[hatch(P,RR(R,1.5,1.8),f*70)],P,sol.slice(0,-1));});
  var wing=blob([[cx-f*6,cy+2],[cx-f*30,cy-2],[cx-f*44,cy+10],[cx-f*30,cy+20],[cx-f*8,cy+16]],5);LY(s,sol,wing,0);clipIn(s,[scallopRows(cx-60,cx+60,cy+2,cy+22,6,3.5)],wing,sol.slice(0,-1));
  var body=blob([[cx-f*58,cy+10],[cx-f*48,cy-14],[cx-f*10,cy-26],[cx+f*30,cy-22],[cx+f*58,cy-2],[cx+f*52,cy+18],[cx,cy+24],[cx-f*40,cy+22]],6);
  LY(s,sol,body,0);clipIn(s,[waterS(R,cx-70,cx+70,cy-22,cy+4,RR(R,3.6,4.2),0.7)],body,sol.slice(0,-1));shY(s,sol.slice(0,-1),body,cy+6,cy+26,1.4,f*20);
  var plat=EP(cx,py,RR(R,112,118),RR(R,20,22));LY(s,sol,plat,0);s.push(EP(cx,py-1,92,15).concat([[cx+92,py-1]]));
  for(var k=0;k<3;k++){var hx=cx+f*(-100+k*12),hy=py-4-k*3;s.push(lens([hx,hy],[hx+f*10,hy-10],2.5));}
  return wallT(s,R,ty,sol);});
S('Copper pans on a hanging rack',['Hung Biggest First','Pans Above the Worktop','Burnished Bottoms','Six Hooks, Five Pans','The Cook\'s Ceiling'],function(R){
  var s=[],sol=[],f=sgn(R),ry=RR(R,30,36),x0=RR(R,30,40),x1=300-x0,n=5,ty=RR(R,172,178);
  var tot=0,rs=[];for(var i=0;i<n;i++){rs.push(RR(R,16,24));tot+=rs[i]*2+10;}
  var x=150-tot/2+5;for(var j=0;j<n;j++){var r=rs[j];x+=r;var len=RR(R,22,40),cy=ry+12+len+r;
    var P=EP(x,cy,r,r),hd=RP(x-2.2,ry+10,x+2.2,cy-r);
    LY(s,sol,P,0);s.push(circle(x,cy,r*0.8));clipIn(s,[hatch(P,1.4,f*60)],EP(x+f*r*0.6,cy,r*0.7,r*1.1),sol.slice(0,-1).concat([EP(x,cy,r*0.8,r*0.8)]));
    clipIn(s,[waterS(R,x-r,x+r,cy-r*0.7,cy+r*0.7,RR(R,3.5,4.5),0.5)],EP(x,cy,r*0.78,r*0.78),sol.slice(0,-1));
    LY(s,sol,hd,0);s.push([[x,ry+10]].concat(arc(x,ry+6,3,3,PI/2,PI*1.8)));x+=r+10;}
  var bar=tube([[x0,ry],[x1,ry]],function(){return 2.2;}).P;LY(s,sol,bar,0);
  [x0+10,x1-10].forEach(function(cx){s.push([[cx,ry],[cx-8,6],[cx+8,6],[cx,ry]]);});
  var bx=f>0?250:50,bt=EP(bx,ty-2,16,4);LY(s,sol,RP(bx-14,ty-46,bx+14,ty-40),1.2,0);var jar=[[bx-14,ty-40],[bx-15,ty-4],[bx+15,ty-4],[bx+14,ty-40]];
  for(var u=0;u<5;u++)s.push([[bx-8+u*4,ty-40],[bx-12+u*6,ty-64-R()*8]]);LY(s,sol,jar,0);clipIn(s,[hatch(jar,1.8,f*60)],jar,sol.slice(0,-1));
  var bg=[];bg.push(brickS(4,8,296,ty-2,RR(R,20,24),RR(R,8.5,9.5)));bg.push([[4,6],[296,6]]);behind(s,bg,sol);
  var t=[];tableS(t,R,ty,'none');behind(s,t,sol);return s;});
S('Fish kettle on a range',['Whole Salmon, Poaching','Long Pan, Low Heat','Brass Rail, Black Iron','Steam From the Lid','Kitchen Range in Winter'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,186,190),rx0=RR(R,40,54),rx1=300-rx0,top=RR(R,104,110),kx=150+f*RR(R,-20,10),kw=RR(R,58,64),kh=RR(R,22,26),kb=top-2;
  for(var i=0;i<3;i++)LS(s,sol,steam(kx-24+i*22+RR(R,-3,3),kb-kh-8,RR(R,22,32),R()*6));
  var knob=EP(kx,kb-kh-6,6,3);LY(s,sol,knob,0);
  var lid=[[kx-kw,kb-kh+2]].concat(quad([kx-kw,kb-kh+2],[kx,kb-kh-10],[kx+kw,kb-kh+2],14).slice(1));LY(s,sol,lid,0);
  var pan=rrect(kx-kw-2,kb-kh,kx+kw+2,kb,8);LY(s,sol,pan,0);clipIn(s,[rows(kx-kw,kx+kw,kb-kh+4,kb-2,RR(R,2.8,3.4))],pan,sol.slice(0,-1));shX(s,sol.slice(0,-1),pan,kx+f*kw*0.6,kx+f*kw*1.1,1.3,f*80);
  [-1,1].forEach(function(d){LY(s,sol,[[kx+d*(kw+2),kb-kh+6],[kx+d*(kw+10),kb-kh+4],[kx+d*(kw+10),kb-kh+10],[kx+d*(kw+2),kb-kh+12]],0);});
  var rail=tube([[rx0-4,top+16],[rx1+4,top+16]],function(){return 2;}).P;LY(s,sol,rail,0);
  var mid=150+f*RR(R,-10,10),dw=[[rx0+8,top+24,mid-6,fy-20],[mid+6,top+24,rx1-8,fy-20]];
  dw.forEach(function(d){var P=RP(d[0],d[1],d[2],d[3]);LY(s,sol,EP(d[2]-8,(d[1]+d[3])/2,3,3),0);LY(s,sol,rrect(d[0]+8,d[1]+8,d[2]-8,d[3]-8,3),0);LY(s,sol,P,0);clipIn(s,[hatch(P,RR(R,1.6,2),f*45)],P,sol.slice(0,-1));});
  var ash=RP(rx0+8,fy-16,rx1-8,fy-4);LY(s,sol,ash,0);s.push(zz(rx0+12,rx1-12,fy-14,fy-6,3));
  var hob=RP(rx0-6,top,rx1+6,top+8);LY(s,sol,hob,1.4,0);
  var bodyR=RP(rx0,top+8,rx1,fy);LY(s,sol,bodyR,0);
  var flue=RP(150-14,6,150+14,top);LY(s,sol,flue,0);clipIn(s,[hatch(flue,2,90)],flue,sol.slice(0,-1));
  var bg=[];bg.push(brickS(4,6,296,fy-2,RR(R,19,22),RR(R,8,9)));bg.push([[4,fy],[296,fy]]);bg.push(rows(4,296,fy+3,196,3));behind(s,bg,sol);
  return s;});

S('Jam pan and jars',['Plum Season, Bubbling','Setting Point','Jars Warm From the Oven','Gingham Lids','Wrinkle Test on a Saucer'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,176,182),px=150-f*RR(R,30,42),pw=RR(R,54,60),ph=RR(R,40,46),pt=ty-ph;
  var nj=RI(R,3,4);for(var j=0;j<nj;j++){var jx=px+f*(pw+30+j*26),jh=RR(R,30,36),J=[[jx-10,ty],[jx-11,ty-jh+5],[jx-8,ty-jh+2],[jx+8,ty-jh+2],[jx+11,ty-jh+5],[jx+10,ty]];
    var cap=[[jx-13,ty-jh+3],[jx-11,ty-jh-6],[jx+11,ty-jh-6],[jx+13,ty-jh+3]];LY(s,sol,cap,0);clipIn(s,[hatch(cap,2.4,45),hatch(cap,2.4,-45)],cap,sol.slice(0,-1));
    s.push([[jx-11,ty-jh+1],[jx+11,ty-jh+1]]);LY(s,sol,J,0);clipIn(s,[hatch(J,RR(R,1.3,1.6),f*70)],RP(jx-11,ty-jh*0.75,jx+11,ty),sol.slice(0,-1));s.push(RP(jx-6,ty-jh*0.6,jx+6,ty-jh*0.38).map(function(p){return p;}));}
  var spoon=tube([[px+f*pw*0.2,pt+4],[px+f*(pw*0.6),pt-46]],function(){return 2.4;}).P;LY(s,sol,spoon,0);
  var bail=arc(px,pt,pw,pw*0.9,PI,TAU);s.push(bail);
  var surf=EP(px,pt,pw*0.96,pw*0.18);clipIn(s,[scallopRows(px-pw,px+pw,pt-8,pt+10,7,3)],surf,sol.slice());
  LY(s,sol,EP(px,pt,pw,pw*0.2),0);
  var body=[[px-pw,pt],[px-pw*0.78,ty]].concat(arc(px,ty,pw*0.78,pw*0.12,PI,0).slice(1)).concat([[px+pw,pt]]).concat(arc(px,pt,pw,pw*0.2,0,PI).slice(1,-1));
  LY(s,sol,body,0);clipIn(s,[hatch(body,RR(R,1.8,2.2),90)],body,sol.slice(0,-1));
  for(var k=0;k<5;k++){var sx=px-f*(pw+14)-k*6,sy=ty-2;s.push(EP(sx,sy,3.4,2.4).concat([[sx+3.4,sy]]));}
  return wallT(s,R,ty,sol);});

S('Laundry basket and pegs',['Good Drying Day','Sheets Before Noon','Wind in the Shirts','Pegged Out','Basket on the Grass'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,158,164),bx=150+f*RR(R,40,70),bw=RR(R,34,38),bh=RR(R,24,28);
  var sh=RP(bx-bw+6,gy+18-bh-10,bx+bw-6,gy+18-bh+4);
  var bP=[[bx-bw,gy+18-bh],[bx-bw*0.86,gy+18],[bx+bw*0.86,gy+18],[bx+bw,gy+18-bh]];
  var fold=blob([[bx-bw+4,gy+18-bh],[bx-bw*0.5,gy+18-bh-12],[bx,gy+18-bh-8],[bx+bw*0.5,gy+18-bh-14],[bx+bw-4,gy+18-bh]],4);LY(s,sol,fold,0);s.push(wave(bx-bw*0.6,bx+bw*0.6,gy+18-bh-6,1.5,14,0));
  LY(s,sol,EP(bx,gy+18-bh,bw,4),0);LY(s,sol,bP,0);wicker39(s,sol.slice(0,-1),bP,bx-bw,bx+bw,gy+18-bh+2,gy+18,4,5);
  var lineY=RR(R,48,56),pX=[f>0?16:284,f>0?284:16],sag=RR(R,14,20);
  var L=quad([pX[0],lineY],[150,lineY+sag*2],[pX[1],lineY],60);
  var items=[],x=40,k=0;while(x<250){var w=k%3===1?RR(R,22,28):RR(R,44,58);items.push([x,Math.min(255,x+w),k%3]);x+=w+RR(R,6,12);k++;}
  items.forEach(function(it){var a=it[0],b=it[1],ya=interpY(L,a),yb=interpY(L,b),P;
    if(it[2]===1){P=[[a,ya],[b,yb],[b+2,yb+16],[b-4,yb+18],[b-6,yb+40],[a+6,ya+40],[a+4,ya+18],[a-2,ya+16]];}
    else{var h=RR(R,46,58);P=[[a,ya],[b,yb]].concat(wave(a,b,Math.max(ya,yb)+h,2,RR(R,14,20),R()*6).reverse()).concat([[a,ya]]);P.pop();}
    LY(s,sol,P,0);if(it[2]!==1)clipIn(s,[hatch(P,RR(R,4,5),90)],P,sol.slice(0,-1));else clipIn(s,[hatch(P,1.8,f*40)],P,sol.slice(0,-1));
    [a+2,b-2].forEach(function(px){var py=interpY(L,px);LY(s,sol,RP(px-1.5,py-5,px+1.5,py+6),0);});});
  LS(s,sol,L);var po=RP(pX[0]-2,lineY-6,pX[0]+2,gy+4);LY(s,sol,po,0);var po2=RP(pX[1]-2,lineY-6,pX[1]+2,gy+4);LY(s,sol,po2,0);
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));hills(bg,R,gy-2,RR(R,14,24),5);bush(bg,[],R,f>0?40:260,gy,30,26,2.2);return fin(s,R,bg,sol,gy-3);});

S('Pin cushion and scissors',['Pins Within Reach','Tomato and Strawberry','Mending Basket Out','Cut on the Bias','Thread, Needle, Thimble'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,176,182),cx=150-f*RR(R,24,40),r=RR(R,30,34),cy=ty-r*0.9;
  var sx=cx+f*RR(R,78,90),sy=ty-4,ang=RR(R,-0.15,0.15);
  var b1=lens([sx-f*4,sy-6],[sx+f*62,sy-22],5),b2=lens([sx-f*4,sy-4],[sx+f*62,sy+2],5);
  var h1=EP(sx-f*16,sy-14,10,7),h2=EP(sx-f*20,sy+2,9,6);
  LY(s,sol,EP(sx,sy-5,2.4,2.4),0);LY(s,sol,b1,0);LY(s,sol,b2,0);s.push(EP(sx-f*16,sy-14,6,3.8).concat([[sx-f*16+6,sy-14]]));LY(s,sol,h1,1.3,30);s.push(EP(sx-f*20,sy+2,5.5,3).concat([[sx-f*20+5.5,sy+2]]));LY(s,sol,h2,1.3,30);
  var pins=RI(R,7,9);for(var i=0;i<pins;i++){var a=-PI*0.85+i*PI*0.7/(pins-1)+RR(R,-0.08,0.08),p=[cx+Math.cos(a)*r*0.8,cy+Math.sin(a)*r*0.75];pin39(s,p,a,RR(R,10,14));}
  var ber=[[cx+f*r*0.6,cy+r*0.4]].concat(quad([cx+f*r*0.6,cy+r*0.4],[cx+f*(r+10),cy+r*0.6],[cx+f*(r+12),ty-8],8).slice(1));s.push(ber);
  var st=blob([[cx+f*(r+6),ty-12],[cx+f*(r+18),ty-12],[cx+f*(r+12),ty-1]],5);LY(s,sol,st,0);clipIn(s,[hatch(st,2.2,45),hatch(st,2.2,-45)],st,sol.slice(0,-1));
  var leaf=[];for(var k=0;k<5;k++){var a2=-PI/2+(k-2)*0.5;leaf.push([cx,cy-r*0.88],[cx+Math.cos(a2)*12,cy-r*0.88+Math.sin(a2)*5-3]);}leaf.push([cx,cy-r*0.88]);s.push(leaf);
  var body=EP(cx,cy,r*1.15,r*0.9);LY(s,sol,body,0);
  var seg=[],d=1;for(var j=1;j<6;j++){var xx=cx-r*1.15+j*r*2.3/6,w=(xx-cx)/(r*1.15);var a0=[xx,cy-r*0.9*Math.sqrt(Math.max(0,1-w*w))],a1=[xx,cy+r*0.9*Math.sqrt(Math.max(0,1-w*w))];var c=quad(a0,[cx+(xx-cx)*1.25,cy],a1,10);if(d<0)c.reverse();A(seg,c);d=-d;}
  clipIn(s,[seg],body,sol.slice(0,-1));shX(s,sol.slice(0,-1),body,cx+f*r*0.3,cx+f*r*1.2,1.5,f*70);
  reel37(s,sol,R,cx-f*RR(R,64,72),ty,RR(R,8,9),RR(R,22,26));
  var tape=cubic([cx-f*50,ty-1],[cx-f*10,ty+2],[cx+f*20,ty-4],[cx+f*50,ty-1],20),tape2=tape.map(function(p){return [p[0],p[1]+3];});
  behind(s,[tape.concat(tape2.reverse()).concat([tape[0]])],sol.slice());
  return wallT(s,R,ty,sol);});

S('Hat stand in a hallway',['Coats On, Boots Off','Bowler on the Top Hook','Umbrella, Still Dripping','Front Hall, Winter','Hooks for Everyone'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),cx=150+f*RR(R,-30,-10),top=RR(R,30,36);
  var um=[[cx+f*30,fy-2],[cx+f*46,top+70],[cx+f*54,top+74],[cx+f*40,fy-2]];var umP=[[cx+f*32,fy-4],[cx+f*50,top+66],[cx+f*60,top+70],[cx+f*46,top+110],[cx+f*36,fy-8]];
  var hk=arc(cx+f*48,top+60,5,5,PI,TAU);s.push(hk);LY(s,sol,umP,0);clipIn(s,[hatch(umP,RR(R,1.6,2),f*-20)],umP,sol.slice(0,-1));
  var coat=blob([[cx-f*6,top+22],[cx-f*28,top+40],[cx-f*36,top+100],[cx-f*30,top+120],[cx-f*8,top+118],[cx-f*4,top+60]],6);LY(s,sol,coat,0);
  clipIn(s,[hatch(coat,RR(R,2,2.4),f*80)],coat,sol.slice(0,-1));s.push([[cx-f*18,top+44],[cx-f*20,top+110]]);
  var sc=tube(curve([[cx+f*6,top+20],[cx+f*14,top+40],[cx+f*10,top+80],[cx+f*14,top+96]],6),function(){return 4;}).P;LY(s,sol,sc,0);clipIn(s,[rows(cx,cx+f*30,top+20,top+100,5)],sc,sol.slice(0,-1));s.push(comb(cx+f*8,cx+f*20,top+102,-5,2));
  var hat=[[cx-15,top+4]].concat(arc(cx,top+4,11,13,PI,TAU).slice(1)).concat([[cx+15,top+4]]);var brim=EP(cx,top+4,17,3.5);LY(s,sol,brim,0);LY(s,sol,hat,0);clipIn(s,[hatch(hat,1.3,f*30)],hat,sol.slice(0,-1));
  for(var i=0;i<4;i++){var a=i/3*PI,d=Math.cos(a);s.push(cubic([cx,top+14],[cx+d*20,top+10],[cx+d*26,top+22],[cx+d*20,top+26],10));}
  var pole=RP(cx-2.5,top+8,cx+2.5,fy-20);LY(s,sol,pole,0);s.push(thread39(cx,top+60,top+66,2.5,2));
  [[-1,0],[1,0],[0.3,1]].forEach(function(l){s.push([[cx,fy-22],[cx+l[0]*24,fy-l[1]*4],[cx+l[0]*28,fy-l[1]*4]]);});
  var mat=RP(cx-f*90,fy+4,cx-f*40,fy+12);
  var dx=f>0?250:50,door=RP(dx-22,24,dx+22,fy-8);LY(s,sol,EP(dx-f*14,(24+fy)/2,2.5,2.5),0);LY(s,sol,rect(dx-16,32,dx+16,80),0);LY(s,sol,rect(dx-16,90,dx+16,fy-16),0);LY(s,sol,door,0);
  return room(s,R,fy,sol,'stripes');});

S('Bookends on a shelf',['Reading Order','Leaning Novel','Two Brass Ends','Spines Out','Shelf by the Window'],function(R){
  var s=[],sol=[],f=sgn(R),sy=RR(R,140,148),x0=RR(R,44,58),x1=300-RR(R,44,58);
  var be=function(x,dir){var P=[[x,sy]].concat(arc(x,sy,30,34,dir>0?-PI/2:-PI/2,dir>0?0:-PI).length?[]:[]);var Q=dir>0?[[x,sy],[x,sy-46],[x+6,sy-46]].concat(arc(x+6,sy,22,40,-PI/2,0).slice(1)).concat([[x+28,sy]]):[[x,sy],[x,sy-46],[x-6,sy-46]].concat(arc(x-6,sy,22,40,-PI/2,-PI).slice(1)).concat([[x-28,sy]]);
    LY(s,sol,Q,0);clipIn(s,[spiral(x+dir*10,sy-14,2,16,3,0)],Q,sol.slice(0,-1));return Q;};
  be(x0,-1);be(x1,1);
  var x=x0+1,nb=0;while(x<x1-14){var w=RR(R,7,12),h=RR(R,40,58);if(x+w>x1-1)break;
    if(nb===3&&R()<0.7&&x+30<x1){var lw=RR(R,8,10),lh=RR(R,44,52),lean=0.45;book39(s,sol,R,x+0.2,sy,lw,lh,lean);x+=lh*Math.sin(lean)+lw*Math.cos(lean)+1;nb++;continue;}
    book39(s,sol,R,x,sy,w,h,0);x+=w+0.6;nb++;}
  var pot=x1+RR(R,40,52),pw=12,P=[[pot-pw,sy-22],[pot+pw,sy-22],[pot+pw*0.75,sy],[pot-pw*0.75,sy]];
  if(pot<286){for(var k=0;k<5;k++){var a=-PI/2+(k-2)*0.45;lf(s,sol,[pot,sy-22],[pot+Math.cos(a)*26,sy-22+Math.sin(a)*26],5,0);}LY(s,sol,P,1.4,f*70);}
  var sh=RP(4,sy,296,sy+8);LY(s,sol,sh,1.4,0);
  [70,230].forEach(function(bx){LY(s,sol,[[bx-3,sy+8],[bx+3,sy+8],[bx+3,sy+30],[bx-3,sy+12]],0);});
  var bg=[];bg.push(rows(4,296,8,196,RR(R,7.5,9)));behind(s,bg,sol);
  return s;});

S('Carpet sweeper on a rug',['Crumbs After Supper','Before the Guests Arrive','Push and Pull','Turkish Rug, Swept','Quiet Morning Chore'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,110,118),cx=150+f*RR(R,-8,14),by=RR(R,160,166),bw=RR(R,40,44);
  var hand=[cx-f*bw*0.1,by-30],tip=[cx-f*100,RR(R,24,34)];
  LY(s,sol,tube([tip,[tip[0]+f*10,tip[1]+6]],function(){return 3.4;}).P,1.2,0);
  var hdl=tube([tip,hand],function(){return 1.8;}).P;LY(s,sol,hdl,0);
  var yoke=[[cx-bw*0.6,by-22],[hand[0],hand[1]],[cx+bw*0.6,by-22]];s.push(yoke);
  [cx-bw+6,cx+bw-6].forEach(function(x){LY(s,sol,EP(x,by+1,5,5),0);});
  var box=rrect(cx-bw,by-24,cx+bw,by,5);LY(s,sol,box,0);clipIn(s,[waterS(R,cx-bw,cx+bw,by-20,by-4,3,0.6)],box,sol.slice(0,-1));
  var bump=RP(cx-bw-2,by-6,cx+bw+2,by-2);LY(s,sol,bump,1.2,0);
  var rug=[[60,fy+30],[240,fy+30],[286,190],[14,190]];
  var inner=[[72,fy+38],[228,fy+38],[266,184],[34,184]];var lat=[];
  for(var i=0;i<9;i++){var t=i/8,a=lerp(inner[0],inner[3],t),b=lerp(inner[1],inner[2],t);lat.push([a,b]);}
  var dm=[];var mx=150,my=(fy+38+184)/2;dm.push(poly([[mx,fy+44],[mx+54,my],[mx,182],[mx-54,my]]));dm.push(poly([[mx,fy+58],[mx+34,my],[mx,170],[mx-34,my]]));
  behind(s,dm.concat([poly(inner)]),sol);behind(s,[poly(rug)],sol);clipIn(s,[hatch(rug,RR(R,3.6,4.2),f*20)],rug,sol.concat([poly(inner).slice(0,-1)]));
  behind(s,[comb(14,286,193,-3,3)],sol);
  sol.push(rug);var bg=[];floorS(bg,R,fy,RI(R,14,18));behind(s,bg,sol);
  var w=[];H(w,RP(4,4,296,fy-8),RR(R,6.5,8),90);behind(s,w,sol);behind(s,[[[4,fy-8],[296,fy-8]],[[4,fy-3],[296,fy-3]]],sol);
  return s;});

S('Bench vice on a workbench',['Clamped and Square','Quarter Turn Tighter','Dovetails Next','Jaws of Cast Iron','Workshop, Saturday'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,128,134),vx=150+f*RR(R,-6,10);
  var bd=RP(vx-6,ty-76,vx+6,ty-30);LY(s,sol,bd,0);s.push(waterS(R,vx-6,vx+6,ty-72,ty-34,3,0.5));
  var jf=RP(vx-24,ty-36,vx-6,ty-6),jm=RP(vx+6,ty-36,vx+20,ty-12);
  var bar=[[vx+f*0+46,ty-40],[vx+50,ty-40],[vx+50,ty+4],[vx+46,ty+4]];LY(s,sol,EP(vx+48,ty-42,3.5,3.5),0);LY(s,sol,EP(vx+48,ty+6,3.5,3.5),0);LY(s,sol,bar,0);
  var tb=tube([[vx+20,ty-20],[vx+48,ty-20]],function(){return 2.6;}).P;LY(s,sol,tb,0);s.push(thread39(vx+22,ty-23,ty-17,0,1));
  LY(s,sol,jm,0);clipIn(s,[hatch(jm,1.4,f*60)],jm,sol.slice(0,-1));LY(s,sol,jf,0);clipIn(s,[hatch(jf,1.8,90)],jf,sol.slice(0,-1));
  [ty-34,ty-30].forEach(function(y){s.push([[vx-24,y],[vx+20,y]]);});
  var base=RP(vx-28,ty-6,vx+24,ty);LY(s,sol,base,1.3,0);
  var top=RP(4,ty,296,ty+10);LY(s,sol,top,0);clipIn(s,[waterS(R,4,296,ty+2,ty+9,3,0.5)],top,sol.slice(0,-1));
  [[30,ty+10,42,196],[258,ty+10,270,196]].forEach(function(l){var P=RP(l[0],l[1],l[2],l[3]);LY(s,sol,P,0);clipIn(s,[hatch(P,1.8,90)],P,sol.slice(0,-1));});
  var shv=RP(42,170,258,176);LY(s,sol,shv,1.4,0);
  var pl=[vx-f*80,ty];LY(s,sol,[[pl[0]-26,ty],[pl[0]-24,ty-12],[pl[0]+24,ty-12],[pl[0]+26,ty]],1.4,0);LY(s,sol,EP(pl[0]-f*10,ty-17,8,6),0);LY(s,sol,EP(pl[0]+f*14,ty-16,4,5),0);
  for(var i=0;i<RI(R,5,7);i++){var sx=vx+f*RR(R,64,110),sy=ty-RR(R,1,3);s.push(spiral(sx,sy-3,1,RR(R,3,5),2.4,R()*6).map(function(p){return [p[0],Math.min(ty,p[1])];}));}
  var pbx=f>0?40:150;
  var saw=[[pbx+10,30],[pbx+80,30],[pbx+80,46],[pbx+30,58]];LY(s,sol,saw,0);var hd=rrect(pbx-4,26,pbx+14,48,4);LY(s,sol,hd,1.4,90);
  s.push(comb(pbx+30,pbx+80,58,-3,3).map(function(p){return [p[0],p[1]-(p[0]-pbx-30)*0.24];}));
  for(var c=0;c<4;c++){var cx=pbx+110+c*16;LY(s,sol,RP(cx-2,30,cx+2,62),0);LY(s,sol,rrect(cx-3.5,62,cx+3.5,84,2),1.2,90);}
  var bg=[];bg.push(rows(4,296,8,ty-2,RR(R,8.5,10)));behind(s,bg,sol);
  var fl=[];fl.push(rows(4,296,182,196,4));behind(s,fl,sol);
  return s;});
S('Ship\'s binnacle',['Compass Before the Wheel','Steady on North-East','Quadrant Spheres','Brass Hood, Night Lamp','Holding the Course'],function(R){
  var s=[],sol=[],f=sgn(R),dy=RR(R,156,162),cx=150+f*RR(R,-20,0),hc=dy-RR(R,90,98);
  var hood=[[cx-24,hc+6]].concat(arc(cx,hc+6,24,26,PI,TAU).slice(1));
  var win=EP(cx,hc-6,11,8);LY(s,sol,win,0);s.push(EP(cx,hc-6,7,4.5).concat([[cx+7,hc-6]]));s.push([[cx-4,hc-6],[cx+4,hc-6]]);
  LY(s,sol,EP(cx,hc-22,3,3),0);LY(s,sol,hood,0);s.push(spiral(cx,hc+6,4,22,3,PI).filter(function(p){return p[1]<hc+5;}));shX(s,sol.slice(0,-1),hood,cx+f*10,cx+f*25,1.3,f*70);
  var ring=RP(cx-27,hc+6,cx+27,hc+12);LY(s,sol,ring,1.2,0);
  [-1,1].forEach(function(d){var sx=cx+d*40,sy=hc+18,sp=EP(sx,sy,10,10);LY(s,sol,sp,0);s.push(spiral(sx,sy,1.5,8,3,0));LY(s,sol,RP(cx+d*27-(d>0?0:3),sy-2,cx+d*30+(d>0?3:0),sy+2),0);});
  var ped=lathe(cx,[hc+12,hc+20,hc+40,dy-30,dy-12,dy],[20,14,16,13,22,26]);LY(s,sol,ped,0);clipIn(s,[hatch(ped,RR(R,1.8,2.2),90)],RP(cx+f*4,hc,cx+f*30,dy),sol.slice(0,-1));s.push([[cx-16,hc+40],[cx+16,hc+40]]);s.push([[cx-13,dy-30],[cx+13,dy-30]]);
  var co=[cx+f*RR(R,86,96),dy+20];var cl=flatY(spiral(co[0],co[1],2,20,6,0),co[1],0.35);LY(s,sol,EP(co[0],co[1],21,8),0);s.push(cl);
  var wx=cx-f*RR(R,88,96),wy=dy-RR(R,76,84),wr=RR(R,30,34),o=sol.slice();
  var wh=[];wh.push(circle(wx,wy,wr));wh.push(circle(wx,wy,wr*0.82));for(var k=0;k<8;k++){var a=k*PI/4;wh.push([[wx+Math.cos(a)*5,wy+Math.sin(a)*5],[wx+Math.cos(a)*(wr+9),wy+Math.sin(a)*(wr+9)]]);}wh.push(circle(wx,wy,5));
  behind(s,wh,o);behind(s,[[[wx-3,wy],[wx-3,dy]],[[wx+3,wy],[wx+3,dy]]],o.concat([EP(wx,wy,5,5)]));sol.push(EP(wx,wy,wr+2,wr+2));
  var rail=[[4,dy-44],[296,dy-44]],rail2=[[4,dy-40],[296,dy-40]];var st=[];for(var x=14;x<296;x+=RR(R,26,32))st.push([[x,dy-40],[x,dy]]);
  var bg=[rail,rail2].concat(st);furrows(bg,R,dy,RI(R,20,24));bg.push(rows(4,296,dy+4,196,RR(R,4,5)));bg.push(waterS(R,4,296,dy-80,dy-46,RR(R,5,6),1));bg.push([[4,dy-82],[296,dy-82]]);behind(s,bg,sol);
  return sky2(s,R,dy-83,sol);});

S('Hay rake in a meadow',['Windrows by Evening','Tines Lifted','Seat on a Spring','Rows to the Hedge','Raking After Mowing'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,156,162),cx=150+f*RR(R,-10,10),wr=RR(R,30,34),wy=gy-wr;
  var w1=cx-f*82,w2=cx+f*82;
  spokeW(s,sol,w1,wy,wr,12);
  var seat=[[cx-10,gy-wr*2-26],[cx+10,gy-wr*2-26],[cx+12,gy-wr*2-20],[cx-12,gy-wr*2-20]];LY(s,sol,seat,1.2,0);
  s.push(quad([cx,gy-wr*2-20],[cx+f*14,gy-wr*2+2],[cx,wy-2],10));
  var sh=[[cx-f*10,wy-4],[cx-f*130,wy+6]];s.push(sh);s.push([[cx-f*10,wy+2],[cx-f*132,wy+12]]);
  var tines=[],d=1;for(var x=w1+f*10;f>0?x<w2-10:x>w2+10;x+=f*7){var c=quad([x,wy+2],[x+f*14,gy-6],[x+f*4,gy],6);if(d<0)c.reverse();A(tines,c);d=-d;}LS(s,sol,tines);
  var ax=tube([[w1,wy],[w2,wy]],function(){return 2.4;}).P;LY(s,sol,ax,0);
  spokeW(s,sol,w2,wy,wr,12);
  var bg=[];var p=[];for(var r=0;r<3;r++){var y=gy+10+r*12;p.push(scallopRows(4,296,y,y,RR(R,10,14),3+r));}
  bg.push(rows(4,296,gy+4,196,RR(R,5,6)));bg.push([[4,gy],[296,gy]]);
  var o=[];p.forEach(function(q){bg.push(q);});
  var hedge=[];for(var x2=4;x2<296;x2+=RR(R,14,22))hedge.push(x2);var hd=[[4,gy-14]];hedge.forEach(function(x2){A(hd,arc(x2+8,gy-14,8,6,PI,TAU));});hd.push([296,gy-14],[296,gy],[4,gy]);
  bg.push(hd);bg=bg.concat(hatch(hd.slice(0,-1),2.6,60));
  treeR(bg,R,f>0?256:44,gy-10,RR(R,18,22),2.4);hills(bg,R,gy-14,RR(R,14,24),5);
  return fin(s,R,bg,sol,gy-15);});

// ---- batch 39 chunk B: places, buildings and vessels ----
S('Deckchairs on a promenade',['Out of the Wind','Stripes Facing the Sea','Two Pence an Hour','Seafront, Late August','Snooze Before the Tide'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,166,172),n=3,x0=150-f*RR(R,70,80);
  for(var i=0;i<n;i++){var x=x0+f*i*RR(R,62,70),b=gy+RR(R,2,8),w=RR(R,16,18),h=RR(R,44,50),ofs=f*RR(R,-6,6);
    var sl=[[x-w+3+ofs,b-h+2],[x+w-3+ofs,b-h+2],[x+w+1,b-16]].concat(quad([x+w+1,b-16],[x,b-6],[x-w-1,b-16],10).slice(1));
    s.push([[x-w-3,b],[x-w-1,b-16],[x-w+3+ofs,b-h]]);s.push([[x+w+3,b],[x+w+1,b-16],[x+w-3+ofs,b-h]]);
    LY(s,sol,sl,0);clipIn(s,[hatch(sl,RR(R,3,4),90)],sl,sol.slice(0,-1));
    s.push([[x-w-4,b-16],[x+w+4,b-16]]);LY(s,sol,RP(x-w-6,b-17,x+w+6,b-15),0);
    s.push([[x-w+1,b-1],[x-w-6,b-10]]);s.push([[x+w-1,b-1],[x+w+6,b-10]]);}
  var lx=f>0?264:36;LY(s,sol,[[lx-6,22],[lx+6,22],[lx+4,34],[lx-4,34]],1.2,0);LY(s,sol,EP(lx,20,7,3),0);s.push([[lx,34],[lx,38]]);
  var lp=RP(lx-2,38,lx+2,gy-2);LY(s,sol,lp,0);LY(s,sol,RP(lx-5,gy-8,lx+5,gy),1.2,90);
  var ry=gy-30,rail=[[[4,ry],[296,ry]],[[4,ry+4],[296,ry+4]],[[4,ry+16],[296,ry+16]]],bg=rail.slice();
  for(var x=10;x<296;x+=RR(R,9,11))bg.push([[x,ry+4],[x,ry+16]]);
  bg.push([[4,ry+16],[4,ry+20]]);bg.push(rows(4,296,ry+20,gy,RR(R,4,5)));furrows(bg,R,gy,RI(R,16,20));
  bg.push(waterS(R,4,296,ry-46,ry-4,RR(R,4.8,5.6),1));bg.push([[4,ry-48],[296,ry-48]]);
  var pier=f>0?[[40,ry-48],[40,ry-56],[110,ry-56],[110,ry-48]]:[[190,ry-48],[190,ry-56],[260,ry-56],[260,ry-48]];bg.push(pier);for(var px=pier[0][0]+6;px<pier[2][0];px+=10)bg.push([[px,ry-48],[px,ry-40]]);
  return fin2(s,R,bg,sol,ry-49);});

S('Telephone box on a village green',['Two Pence for the Call','By the Duck Pond','Box on the Green','Reverse the Charges','Dusk, Village Green'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,162,168),bx=150+f*RR(R,-40,-20),bw=RR(R,18,20),bh=RR(R,92,100),top=gy-bh,d=RR(R,9,11);
  var bench=[bx+f*RR(R,60,76),gy];
  s.push([[bench[0]-24,gy],[bench[0]-24,gy-12]]);s.push([[bench[0]+24,gy],[bench[0]+24,gy-12]]);LY(s,sol,RP(bench[0]-28,gy-14,bench[0]+28,gy-11),0);LY(s,sol,RP(bench[0]-28,gy-30,bench[0]+28,gy-20),0);s.push(rows(bench[0]-26,bench[0]+26,gy-28,gy-22,3));
  var dome=[[bx-bw-2,top+8]].concat(arc(bx,top+8,bw+2,10,PI,TAU).slice(1));LY(s,sol,EP(bx,top-4,3,3),0);LY(s,sol,dome,0);s.push(arc(bx,top+8,bw-6,6,PI,TAU));
  var sign=RP(bx-bw,top+8,bx+bw,top+16);LY(s,sol,sign,0);s.push(zz(bx-bw+4,bx+bw-4,top+10,top+14,2));
  var front=RP(bx-bw,top+16,bx+bw,gy);
  var win=[];var cols=3,rws=8,wx0=bx-bw+5,wx1=bx+bw-5,wy0=top+22,wy1=gy-26;
  for(var c=0;c<=cols;c++){var xx=wx0+(wx1-wx0)*c/cols;win.push([[xx,wy0],[xx,wy1]]);}for(var r=0;r<=rws;r++){var yy=wy0+(wy1-wy0)*r/rws;win.push([[wx0,yy],[wx1,yy]]);}
  A(s,win);s.push([[bx+f*(bw-3),gy-46],[bx+f*(bw-3),gy-38]]);LY(s,sol,front,0);clipIn(s,[hatch(front,1.4,90)],front,sol.slice(0,-1).concat([RP(wx0,wy0,wx1,wy1)]));
  var side=[[bx+f*bw,top+16],[bx+f*(bw+d),top+10],[bx+f*(bw+d),gy-6],[bx+f*bw,gy]];LY(s,sol,side,1.2,f*20);
  var base=RP(bx-bw-3,gy-4,bx+bw+3,gy+2);LY(s,sol,base,0);
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));
  var hx=f>0?190:20,hw=90;var hs=[[hx,gy-6],[hx,gy-46],[hx+hw*0.5,gy-72],[hx+hw,gy-46],[hx+hw,gy-6]];bg.push(hs);for(var k=0;k<3;k++)bg.push(rect(hx+10+k*26,gy-40,hx+22+k*26,gy-26));bg.push(rect(hx+hw/2-6,gy-22,hx+hw/2+6,gy-6));
  bg=bg.concat(hatch([[hx,gy-46],[hx+hw*0.5,gy-72],[hx+hw,gy-46]],2.4,f*30));
  treeR(bg,R,f>0?40:260,gy-2,RR(R,22,26),2.4);hills(bg,R,gy-4,RR(R,16,26),5);
  return fin(s,R,bg,sol,gy-5);});

S('Fingerpost at a lane end',['Three Miles to Anywhere','Which Way Home','Lane End, Crossroads','White Arms, Black Letters','Footpath Only'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),px=150+f*RR(R,-6,10),top=RR(R,34,40);
  LY(s,sol,EP(px,top-6,5,5),0);
  var arms=[[top+12,f,RR(R,70,84)],[top+28,-f,RR(R,62,74)],[top+46,f,RR(R,52,64)]];
  arms.forEach(function(a){var y=a[0],d=a[1],L=a[2],tip=px+d*L,P=[[px,y-6],[tip-d*8,y-6],[tip,y],[tip-d*8,y+6],[px,y+6]];LY(s,sol,P,0);
    var t=[];var x=px+d*6;while(d>0?x<tip-14:x>tip+14){var w=RR(R,4,7);t.push([x,y+3],[x+d*w*0.3,y-3],[x+d*w*0.6,y+3],[x+d*w,y-3]);x+=d*(w+RR(R,2,5));}s.push(t);});
  var post=RP(px-4,top,px+4,gy+4);LY(s,sol,post,0);clipIn(s,[hatch(post,1.6,90)],RP(px+f*1,top,px+f*4,gy+4),sol.slice(0,-1));
  var bg=[];var vx=150+f*RR(R,-20,20),vy=gy-44;
  var lane=[[40,196],[vx-6,vy],[vx+6,vy],[260,196]];bg.push([[40,196],[vx-6,vy]]);bg.push([[vx+6,vy],[260,196]]);
  for(var t=0.15;t<1;t+=0.12){var a2=lerp([40,196],[vx-6,vy],t),b2=lerp([260,196],[vx+6,vy],t);}
  var hedgeL=[[4,196],[4,vy-24]],hedgeR=[[296,196],[296,vy-24]];
  var hl=[[4,vy-14]];for(var x2=4;x2<vx-10;x2+=10){A(hl,arc(x2+5,vy-14+(x2/vx)*6,5,5,PI,TAU));}hl.push([vx-8,vy],[40,196],[4,196]);
  var hr=[[296,vy-14]];for(var x3=296;x3>vx+10;x3-=10){A(hr,arc(x3-5,vy-14+((300-x3)/(300-vx))*6,5,5,0,-PI));}hr.push([vx+8,vy],[260,196],[296,196]);
  bg.push(hl);bg.push(hr);bg=bg.concat(hatch(hl.slice(0,-1),2.4,60)).concat(hatch(hr.slice(0,-1),2.4,-60));
  var lp=[];for(var y=vy+4;y<196;y+=RR(R,5,7)){var tt=(y-vy)/(196-vy);lp.push([vx-6+(40-vx+6)*tt,y],[vx+6+(260-vx-6)*tt,y]);}
  bg.push(serp(lp.reduce(function(acc,p,i){if(i%2===0)acc.push([p]);else acc[acc.length-1].push(p);return acc;},[])));
  hills(bg,R,vy-14,RR(R,18,30),5);return fin(s,R,bg,sol,vy-15);});

S('Hayricks in a field',['Ricks Before the Rain','Thatched Against Winter','Stackyard, October','Three in a Row','Ladder Still Up'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),n=3;
  var xs=[150-f*86,150+f*6,150+f*94].map(function(x){return x+RR(R,-6,6);});var order=[1,0,2];
  var lad=null;
  order.forEach(function(i,oi){var x=xs[i],sc=i===1?1.15:RR(R,0.85,0.95),b=gy+(i===1?14:2),w=34*sc,hb=36*sc,ht=34*sc;
    if(i===1){var la=[x+f*w*0.9,b],lb=[x+f*w*0.2,b-hb-ht*0.6];ladder(s,la,lb,10,9);sol.push(lens(la,lb,6));}
    var roof=[[x-w-4,b-hb]].concat(quad([x-w-4,b-hb],[x-w*0.4,b-hb-ht*1.2],[x,b-hb-ht],10).slice(1)).concat(quad([x,b-hb-ht],[x+w*0.4,b-hb-ht*1.2],[x+w+4,b-hb],10).slice(1));
    LY(s,sol,EP(x,b-hb-ht-3,3,4),0);LY(s,sol,roof,0);clipIn(s,[fan([x,b-hb-ht-4],arc(x,b-hb,w+4,ht*0.3,PI,0).reverse(),5,0.95)],roof,sol.slice(0,-1));
    s.push(comb(x-w-4,x+w+4,b-hb+3,-3,2.5));
    var body=[[x-w,b-hb],[x-w*0.92,b],[x+w*0.92,b],[x+w,b-hb]];LY(s,sol,body,0);clipIn(s,[waterS(R,x-w,x+w,b-hb+4,b,RR(R,4.2,4.8),1)],body,sol.slice(0,-1));
    shX(s,sol.slice(0,-1),body,x+f*w*0.4,x+f*w,1.5,f*80);});
  var bg=[];gnd(bg,R,gy,RR(R,5,5.6));bg.push(comb(4,296,gy+1,-2,3));
  bg.push([[4,gy-6],[296,gy-6]]);for(var x=8;x<296;x+=RR(R,18,24))bg.push([[x,gy],[x,gy-10]]);
  treeR(bg,R,f>0?268:32,gy-6,RR(R,18,22),2.4);hills(bg,R,gy-8,RR(R,18,28),5);return fin(s,R,bg,sol,gy-9);});

S('Polytunnel on an allotment',['Tomatoes Under Plastic','Plot Number Twelve','Early Lettuce','Hoops and Sheeting','Saturday on the Plot'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,128,134),tx=150+f*RR(R,-20,10),tw=RR(R,46,52),th=RR(R,50,56),dep=RR(R,80,96),dx=f*dep,dyy=-dep*0.28;
  var wb=[tx-f*(tw+44),gy+38];cylS(s,sol,wb[0],wb[1],13,30,1.6,90);
  var beds=[];for(var r=0;r<3;r++){var y=gy+16+r*16,x0=20,x1=280;var row=[];for(var x=x0+8;x<x1;x+=RR(R,14,18)){if(Math.abs(x-wb[0])<18&&r===2)continue;row.push(x);}
    row.forEach(function(x){var c=scallop(x,y-4,6,4,6,0.15);c.pop();c=c.filter(function(p){return p[1]<=y;});LY(s,sol,c,0);});
    var bP=RP(x0,y,x1,y+4);LY(s,sol,bP,0);}
  var front=[[tx-tw,gy]].concat(arc(tx,gy,tw,th,PI,TAU).slice(1));
  var door=RP(tx-12,gy-th*0.72,tx+12,gy);LY(s,sol,door,0);s.push([[tx-12,gy-th*0.72],[tx+12,gy]]);s.push([[tx+12,gy-th*0.72],[tx-12,gy]]);
  LY(s,sol,front,0);clipIn(s,[hatch(front,RR(R,5,6),90)],front,sol.slice(0,-1));
  var hoops=[];for(var k=1;k<=5;k++){var t=k/5;hoops.push(arc(tx+dx*t,gy+dyy*t,tw,th,f>0?-PI/2:PI,f>0?0:-PI/2));}
  var back=arc(tx+dx,gy+dyy,tw,th,PI,TAU);var shell=[[tx-tw,gy]].concat(arc(tx,gy,tw,th,PI,f>0?1.5*PI:PI*1.5).slice(1));
  var body=[[tx+f*tw,gy]].concat([[tx+f*tw+dx,gy+dyy]]).concat(arc(tx+dx,gy+dyy,tw,th,f>0?0:PI,f>0?-PI/2:-PI/2).slice(1)).concat([[tx,gy-th]]);
  behind(s,hoops,sol.slice());LY(s,sol,body,0);behind(s,[[[tx,gy-th],[tx+dx,gy+dyy-th]]],sol.slice(0,-1));
  var shx=f>0?30:220;var sh=[[shx,gy],[shx,gy-40],[shx+25,gy-54],[shx+50,gy-40],[shx+50,gy]];LY(s,sol,sh,0);clipIn(s,[hatch(sh,3,90)],RP(shx,gy-40,shx+50,gy),sol.slice(0,-1));s.push(rect(shx+16,gy-30,shx+34,gy));
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+4,196,RR(R,6,7)));bg.push(tufts(4,296,gy,3,R));hills(bg,R,gy-2,RR(R,12,22),5);
  return fin(s,R,bg,sol,gy-3);});

S('Bee boles in a garden wall',['Three Skeps in the Wall','South-Facing Alcoves','Old Garden Apiary','Straw Hives, Stone Niches','Bees Home by Six'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,166,172),wt=RR(R,36,44),nb=3,cw=RR(R,40,46),sp=RR(R,78,86);
  var holes=[];for(var i=0;i<nb;i++){var x=150+(i-1)*sp,y=gy-RR(R,48,54),h=RR(R,40,44);var A1=archP(x,y,cw/2,h-cw/2);holes.push(A1);
    var sk=[[x-cw/2+5,y]].concat(arc(x,y,cw/2-5,h-10,PI,TAU).slice(1));LY(s,sol,EP(x,y-h+9,2.5,2),0);LY(s,sol,sk,0);clipIn(s,[rows(x-cw,x+cw,y-h+12,y-2,RR(R,3.4,4))],sk,sol.slice(0,-1));
    s.push(arc(x,y-1,5,4,PI,TAU));
    LY(s,sol,RP(x-cw/2-4,y,x+cw/2+4,y+5),1.2,0);
    var inner=archP(x,y,cw/2,h-cw/2);clipIn(s,[hatch(inner,1.4,f*45)],inner,sol.slice());LY(s,sol,inner,0);}
  for(var k=0;k<RI(R,9,12);k++){var x2=RR(R,10,290),hh=RR(R,16,28),lean=RR(R,-4,4);s.push(raceme(x2+lean,gy+12-hh,hh*0.5,2.4,R));s.push([[x2,gy+12],[x2+lean,gy+12-hh]]);}
  var bg=[];bg.push(brickS(4,wt,296,gy+12,RR(R,20,26),RR(R,9,11)));bg.push(merlons(4,296,wt,4,10));
  bg.push(rows(4,296,gy+14,196,RR(R,4,5)));treeR(bg,R,f>0?40:260,wt-2,RR(R,14,18),2.4);
  behind(s,bg,sol);return sky2(s,R,wt-5,sol);});

S('Gasholder by the canal',['Iron Lattice, Low Water','Drum Down for Winter','Towpath Below the Gasworks','Columns and Rings','Canal Basin, Grey Day'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,150,156),cx=150+f*RR(R,-10,20),gw=RR(R,92,100),gt=RR(R,30,36),gb=wy-18,ry=12;
  var tp=RP(4,gb,296,gb+4);
  var drH=RR(R,0.45,0.7)*(gb-gt);var drum=[[cx-gw*0.86,gb-drH],[cx-gw*0.86,gb]].concat(arc(cx,gb,gw*0.86,ry*0.8,PI,0)).concat([[cx+gw*0.86,gb-drH]]).concat(arc(cx,gb-drH,gw*0.86,ry*0.8,0,PI).slice(1));
  var cols=[],nc=7;for(var i=0;i<nc;i++){var a=PI+i*PI/(nc-1),x=cx-Math.cos(a)*gw;cols.push(x);}
  var frame=[];cols.forEach(function(x,i){frame.push(RP(x-2,gt,x+2,gb));});
  frame.forEach(function(P){LY(s,sol,P,0);});
  var lat=[];for(var j=0;j<nc-1;j++){var a2=cols[j],b2=cols[j+1];var zzz=[];var lv=4,h=(gb-gt)/lv;for(var l=0;l<lv;l++){var y0=gt+l*h;zzz.push([a2,y0],[b2,y0+h]);zzz.push([b2,y0],[a2,y0+h]);}lat.push(zzz);}
  behind(s,lat,sol.slice());
  [0,1,2,3,4].forEach(function(l){var y=gt+l*(gb-gt)/4;behind(s,[[[cx-gw,y],[cx+gw,y]]],sol.slice());});
  LY(s,sol,drum,0);clipIn(s,[rows(cx-gw,cx+gw,gb-drH+6,gb+ry,RR(R,6,7)),hatch(RP(cx+f*gw*0.5,gt,cx+f*gw,gb+ry),2,f*70)],drum,sol.slice(0,-1));
  var bg=[];bg.push(poly(tp));bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.1));
  var bk=[[4,gb+4],[296,gb+4],[296,wy],[4,wy]];bg=bg.concat(bricks(4,gb+4,296,wy,22,7));
  var hx=f>0?4:216;bg.push(rect(hx,gb-50,hx+80,gb));bg=bg.concat(hatch([[hx,gb-50],[hx+80,gb-50],[hx+80,gb],[hx,gb]],3,90));bg.push(RP(hx+56,gb-76,hx+64,gb-50).concat([[hx+56,gb-76]]));
  behind(s,bg,sol);return sky2(s,R,gb-1,sol);});

S('Sea cave at low tide',['Into the Cliff','Echo at Low Water','The Smugglers\' Way','Wet Sand to the Mouth','Arch of Strata'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,138,146),cx=150+f*RR(R,-20,10),cw=RR(R,40,46),ch=RR(R,66,74);
  var rk=[];for(var i=0;i<RI(R,4,5);i++){var x=RR(R,20,280),w=RR(R,12,22),y=gy+RR(R,20,46);var P=stone(R,x-w,y-w*0.7,x+w,y);LY(s,sol,P,0);clipIn(s,[hatch(P,1.8,f*50)],P,sol.slice(0,-1));}
  for(var j=0;j<3;j++){var px=RR(R,40,260),py=gy+RR(R,14,40),pool=EP(px,py,RR(R,14,22),RR(R,3,5));LY(s,sol,pool,0);s.push(wave(px-10,px+10,py,0.6,8,0));}
  var mouth=[[cx-cw,gy]].concat(quad([cx-cw,gy],[cx-cw*1.1,gy-ch*0.9],[cx-cw*0.2,gy-ch],12).slice(1)).concat(quad([cx-cw*0.2,gy-ch],[cx+cw*1.05,gy-ch*0.95],[cx+cw,gy],12).slice(1));
  var inner=scaleAbout(mouth,cx,gy,0.55);LY(s,sol,inner,0);clipIn(s,[hatch(inner,1.2,0),hatch(inner,1.8,90)],inner,sol.slice(0,-1));
  LY(s,sol,mouth,0);clipIn(s,[hatch(mouth,1.6,f*30)],mouth,sol.slice(0,-1));
  var cliff=[[4,gy],[4,RR(R,18,26)]];for(var x2=4;x2<=296;x2+=12)cliff.push([x2,RR(R,16,26)+Math.sin(x2/40)*6]);cliff.push([296,gy]);
  var strata=[];var d=1;for(var y=30;y<gy;y+=RR(R,6,8)){var w2=wave(4,296,y+RR(R,-2,2),1.6,RR(R,40,70),R()*6);if(d<0)w2.reverse();A(strata,w2);d=-d;}
  clipIn(s,[strata],cliff,sol.slice());var cr=[];for(var c=0;c<8;c++){var x3=RR(R,10,290);if(Math.abs(x3-cx)<cw+6)continue;cr.push([[x3,RR(R,30,60)],[x3+RR(R,-6,6),gy-RR(R,0,20)]]);}behind(s,cr,sol.slice());
  LY(s,sol,cliff,0);
  var bg=[];bg.push(sand(bg,R,gy+4,RR(R,4.5,5.5)).pop());bg.push([[4,gy],[296,gy]]);behind(s,bg,sol);
  return sky2(s,R,30,sol);});

S('Chain ferry crossing',['Over on the Chains','Five Minutes Across','Ramp Down, Cars Off','Clanking Over','Floating Bridge'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,118,124),cx=150+f*RR(R,-14,14),fw=RR(R,84,92),fy=wy+RR(R,20,26);
  var ch1=quad([4,fy+18],[cx-fw-20,fy+30],[cx-fw,fy+4],10),ch2=quad([cx+fw,fy+4],[cx+fw+20,fy+30],[296,fy+18],10);
  var cab=[[cx-10,fy-6],[cx-10,fy-46],[cx-14,fy-46],[cx-14,fy-52],[cx+14,fy-52],[cx+14,fy-46],[cx+10,fy-46],[cx+10,fy-6]];
  LY(s,sol,RP(cx-6,fy-70,cx+6,fy-52),1.4,90);LY(s,sol,cab,0);for(var k=0;k<2;k++)s.push(rect(cx-7,fy-42+k*14,cx+7,fy-32+k*14));
  var car=[cx-f*48,fy-6];var cb=[[car[0]-24,car[1]],[car[0]-24,car[1]-10],[car[0]-14,car[1]-12],[car[0]-8,car[1]-22],[car[0]+12,car[1]-22],[car[0]+18,car[1]-12],[car[0]+26,car[1]-10],[car[0]+26,car[1]]];
  LY(s,sol,EP(car[0]-14,car[1],5,5),0);LY(s,sol,EP(car[0]+16,car[1],5,5),0);LY(s,sol,cb,0);s.push(rect(car[0]-6,car[1]-20,car[0]+10,car[1]-13));clipIn(s,[hatch(cb,1.8,90)],RP(car[0]-24,car[1]-10,car[0]+26,car[1]),sol.slice(0,-1));
  var rail=[];for(var x=cx-fw+6;x<cx+fw-6;x+=6)rail.push([x,fy-6],[x,fy-14],[x,fy-6]);
  var deck=[[cx-fw-22,fy+4],[cx-fw,fy-4],[cx+fw,fy-4],[cx+fw+22,fy+4],[cx+fw,fy+12],[cx-fw,fy+12]];
  behind(s,[[[cx-fw,fy-14],[cx+fw,fy-14]],rail],sol.slice());LY(s,sol,deck,0);clipIn(s,[hatch(deck,1.6,0)],RP(cx-fw-22,fy+3,cx+fw+22,fy+12),sol.slice(0,-1));
  LS(s,sol,ch1);LS(s,sol,ch2);
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.1));
  [[4,80],[220,296]].forEach(function(b){var P=[[b[0],wy],[b[0],wy-14],[b[1],wy-10],[b[1],wy]];bg.push(P);bg=bg.concat(hatch(P,2.6,30));});
  for(var t=0;t<5;t++){var tx=RR(R,10,290);treeR(bg,R,tx,wy-12,RR(R,10,16),2.4);}
  hills(bg,R,wy-14,RR(R,14,24),5);return fin(s,R,bg,sol,wy-15);});

S('Sleeper train at night',['Berths Made Up','Lit Windows, Dark Fields','North Through the Night','The Late Departure','Couchette Rattle'],function(R){
  var s=[],sol=[],f=sgn(R),ry=RR(R,132,138),cw=RR(R,74,80),ch=RR(R,30,34),n=4,x0=f>0?RR(R,-20,0):300-RR(R,-20,0);
  for(var i=0;i<n;i++){var a=x0+f*i*(cw+3),b=a+f*cw,l=Math.min(a,b),r=Math.max(a,b);if(r<4||l>296)continue;
    var body=rrect(l,ry-ch,r,ry,4);var wins=[];for(var wx=l+8;wx<r-10;wx+=12)wins.push(RP(wx,ry-ch+7,wx+8,ry-ch+16));
    wins.forEach(function(w){s.push(poly(w));});LY(s,sol,body,0);clipIn(s,[hatch(body,2,0)],body,sol.slice(0,-1).concat(wins));
    s.push([[l+2,ry-ch+3],[r-2,ry-ch+3]]);[l+12,r-12].forEach(function(bx){LY(s,sol,EP(bx-5,ry+3,4,4),0);LY(s,sol,EP(bx+5,ry+3,4,4),0);});}
  var lx=x0-f*58,loco=f>0?[[lx+56,ry],[lx+56,ry-ch-4],[lx+14,ry-ch-4],[lx,ry-ch*0.5],[lx,ry]]:[[lx-56,ry],[lx-56,ry-ch-4],[lx-14,ry-ch-4],[lx,ry-ch*0.5],[lx,ry]];
  var lw=RP(Math.min(lx+f*16,lx+f*30),ry-ch+2,Math.max(lx+f*16,lx+f*30),ry-ch+10);s.push(poly(lw));LY(s,sol,loco,0);clipIn(s,[hatch(loco,2,0)],loco,sol.slice(0,-1).concat([lw]));
  var beam=[[lx,ry-8],[lx-f*60,ry-16],[lx-f*60,ry+6]];s.push(beam.concat([beam[0]]));
  var bg=[];bg.push([[4,ry+7],[296,ry+7]]);bg.push([[4,ry+10],[296,ry+10]]);bg.push(comb(4,296,ry+14,4,7));
  bg.push(rows(4,296,ry+18,196,RR(R,5.5,6.5)));
  for(var p=20;p<296;p+=RR(R,60,80)){bg.push([[p,ry-ch-2],[p,ry-ch-34]]);bg.push([[p-6,ry-ch-30],[p+6,ry-ch-30]]);}
  bg.push(quad([4,ry-ch-28],[60,ry-ch-20],[110,ry-ch-28],12));
  var hl=[];hills(hl,R,ry-ch+6,RR(R,22,34),0);bg=bg.concat(hl);
  behind(s,bg,sol);var sk=[];H(sk,RP(4,4,296,ry-ch-8),RR(R,3.6,4),f*8);
  var moon=EP(f>0?240:60,30,10,10);s.push(poly(moon));sol.push(moon);behind(s,sk,sol.concat(bg.length?[]:[]));
  return s;});

S('Trireme under oars',['Three Banks Pulling','Bronze Ram Forward','Eye on the Prow','Oars in Time','Galley Off the Cape'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,138,144),cx=150+f*RR(R,-6,6),L=RR(R,118,124),hy=wy-8;
  var bow=cx+f*L,st=cx-f*L;
  var oars=[];for(var k=0;k<3;k++){var d=1,row=[];for(var x=st+f*(30+k*3);f>0?x<bow-30:x>bow+30;x+=f*10){var y0=hy-8+k*4,y1=wy+10+k*5;var o=[[x,y0],[x-f*16,y1]];if(d<0)o.reverse();A(row,o);d=-d;}oars.push(row);}
  var sail=[[cx-24,hy-74],[cx+24,hy-74],[cx+28,hy-30],[cx-28,hy-30]];
  var mast=RP(cx-2,hy-86,cx+2,hy-14);
  LY(s,sol,sail,0);clipIn(s,[hatch(sail,RR(R,3,4),90)],sail,sol.slice(0,-1));s.push([[cx-30,hy-75],[cx+30,hy-75]]);LY(s,sol,mast,0);
  var hull=[[st,hy-22]].concat(quad([st,hy-22],[st+f*10,hy+4],[st+f*40,hy+6],10).slice(1)).concat([[bow-f*10,hy+6],[bow+f*14,hy+10],[bow+f*16,hy+6],[bow,hy+2],[bow-f*4,hy-12]]).concat([[st+f*30,hy-12]]);
  var curl=spiral(st-f*4,hy-28,1,6,1.2,0);s.push(curl);
  var eye=EP(bow-f*14,hy-4,4,2.4);LY(s,sol,eye,0);s.push(EP(bow-f*14,hy-4,1.5,1.5).concat([[bow-f*14+1.5,hy-4]]));
  LY(s,sol,hull,0);var shield=[];for(var x2=st+f*34;f>0?x2<bow-20:x2>bow+20;x2+=f*10)shield.push(arc(x2,hy-10,4,3,PI,TAU));behind(s,shield,sol.slice(0,-1));
  clipIn(s,[rows(cx-L-20,cx+L+20,hy-6,hy+6,2.2)],hull,sol.slice(0,-1));
  behind(s,oars,sol.slice());
  var bg=[];bg.push([[4,wy-30],[296,wy-30]]);bg.push(waterS(R,4,296,wy-26,195,RR(R,5,6),1.2));
  var cape=f>0?[[4,wy-30],[4,wy-60],[40,wy-58],[90,wy-40],[120,wy-30]]:[[296,wy-30],[296,wy-60],[260,wy-58],[210,wy-40],[180,wy-30]];bg.push(cape);bg=bg.concat(hatch(cape,2.6,40));
  return fin2(s,R,bg,sol,wy-31);});

S('Sloop at a mooring',['Sail Furled, Tide Turning','On the Buoy','Single Mast, Still Water','Waiting for a Breeze','Harbour, Evening'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,132,138),cx=150+f*RR(R,-14,6),L=RR(R,64,70),hy=wy+2;
  var by=[cx+f*(L+36),wy+12];var buoy=[[by[0]-7,by[1]],[by[0]-5,by[1]-10],[by[0]+5,by[1]-10],[by[0]+7,by[1]]];LY(s,sol,buoy,1.2,0);LY(s,sol,EP(by[0],by[1]-12,3,3),0);
  s.push(quad([cx+f*(L+4),hy-8],[cx+f*(L+20),wy+8],[by[0]-f*6,by[1]-4],10));
  var hull=[[cx-f*L,hy-14],[cx+f*(L+6),hy-16],[cx+f*(L-6),hy-2]].concat(quad([cx+f*(L-6),hy-2],[cx,hy+6],[cx-f*(L-4),hy-4],12).slice(1));
  var cabin=RP(cx-f*20,hy-24,cx+f*14,hy-14);if(f<0)cabin=RP(cx-14,hy-24,cx+20,hy-14);for(var w=0;w<3;w++){var wx=cx-14+w*10;s.push(EP(wx,hy-19,2.4,2.4).concat([[wx+2.4,hy-19]]));}
  var mast=RP(cx+f*12-1.6,hy-118,cx+f*12+1.6,hy-24);
  var furl=tube(curve([[cx+f*12,hy-34],[cx-f*20,hy-33],[cx-f*(L-4),hy-30]],6),function(u){return 4-2*u;}).P;LY(s,sol,furl,0);clipIn(s,[zz(cx-L,cx+L,hy-40,hy-26,4)],furl,sol.slice(0,-1));
  LY(s,sol,mast,0);LY(s,sol,cabin,0);
  s.push([[cx+f*12,hy-116],[cx+f*(L+6),hy-16]]);s.push([[cx+f*12,hy-116],[cx-f*(L-2),hy-14]]);
  LY(s,sol,hull,0);clipIn(s,[hatch(hull,1.4,0)],RP(cx-L-10,hy-8,cx+L+10,hy+8),sol.slice(0,-1));
  var refl=[];var d=1;for(var y=hy+6;y<hy+40;y+=3){var w2=wave(cx-L*0.8+(y-hy)*0.6,cx+L*0.8-(y-hy)*0.6,y,0.8,10,y);if(d<0)w2.reverse();A(refl,w2);d=-d;}
  var bg=[];bg.push([[4,wy-18],[296,wy-18]]);bg.push(waterS(R,4,296,wy-14,195,RR(R,5,6),0.9));
  var hw=f>0?[[4,wy-18],[4,wy-46],[120,wy-46],[124,wy-18]]:[[296,wy-18],[296,wy-46],[180,wy-46],[176,wy-18]];bg.push(hw);bg=bg.concat(bricks(f>0?4:180,wy-46,f>0?120:296,wy-18,14,6));
  var lh=f>0?110:190;bg.push(RP(lh-6,wy-78,lh+6,wy-46).concat([[lh-6,wy-78]]));bg.push([[lh-8,wy-78],[lh,wy-88],[lh+8,wy-78]]);
  var ho=[];hills(ho,R,wy-18,RR(R,14,22),0);bg=bg.concat(ho);
  return fin2(s,R,bg,sol,wy-19);});

// ---- batch 39 chunk C: animals, birds, insects, shore life and plants ----
function sprigBG39(s,R,sol,gy){var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));hills(bg,R,gy-2,RR(R,16,26),5);return fin(s,R,bg,sol,gy-3);}
// ridged pod: lens with ridge lines in one serpentine
function pod39(s,sol,R,p0,p1,w,g){var P=lens(p0,p1,w),dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L,r=[],d=1;
  for(var k=-2;k<=2;k++){var m=lerp(p0,p1,0.5),c=quad(p0,[m[0]+nx*w*k*0.42,m[1]+ny*w*k*0.42],p1,10);if(d<0)c.reverse();A(r,c);d=-d;}
  LY(s,sol,P,0);clipIn(s,[r],P,sol.slice(0,-1));if(g)clipIn(s,[hatch(P,g,Math.atan2(dy,dx)*180/PI+70)],quad(p0,[lerp(p0,p1,0.5)[0]+nx*w*1.6,lerp(p0,p1,0.5)[1]+ny*w*1.6],p1,10),sol.slice(0,-1));return P;}

S('Peahen with chicks',['Plain Coat, Proud Crest','Three Behind Her','Lawn Patrol','Brown and Bronze','Mother of the Garden'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,160,166),x=150-f*RR(R,6,20),sz=RR(R,24,27);
  for(var i=0;i<3;i++){var cx=x+f*(RR(R,58,70)+i*RR(R,30,36)),cs=RR(R,7.5,9);birdS(s,sol,R,cx,gy+RR(R,4,14),cs,i===1?-f:f,{bl:0.35,wg:1.6});}
  var hc=[x+f*sz*0.95,gy-sz*1.2-sz*0.75-sz*0.9],hr=sz*0.42;
  for(var k=0;k<5;k++){var a=-PI/2+(k-2)*0.22-f*0.25,e=[hc[0]+Math.cos(a)*hr*2.6,hc[1]+Math.sin(a)*hr*2.6];s.push([[hc[0],hc[1]-hr*0.6],e].concat(circle(e[0],e[1],1.6)));}
  bHead(s,sol,hc,hr,f>0?0.2:PI-0.2,sz*0.36,sz*0.14);LY(s,sol,EP(hc[0]+f*hr*0.3,hc[1]-hr*0.1,hr*0.22,hr*0.22),0);
  var nk=tube(curve([[hc[0],hc[1]+hr*0.6],[hc[0]-f*sz*0.1,hc[1]+sz*0.7],[x+f*sz*0.5,gy-sz*1.6]],6),function(u){return sz*0.26+u*sz*0.12;}).P;LY(s,sol,nk,0);clipIn(s,[scallopRows(x-sz*3,x+sz*3,hc[1]+hr,gy-sz*1.4,4,2.5)],nk,sol.slice(0,-1));
  birdS(s,sol,R,x,gy,sz,f,{bl:0.01,wg:2.2});
  var tail=[[x-f*sz*1.4,gy-sz*1.6],[x-f*sz*3,gy-sz*0.9],[x-f*sz*2.9,gy-sz*0.6],[x-f*sz*1.2,gy-sz*0.9]];LY(s,sol,tail,1.6,f*20);
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,3,R));
  var by=gy-40;bg.push([[4,by],[296,by]]);bg.push([[4,by+5],[296,by+5]]);for(var bx=10;bx<296;bx+=12)bg.push(turned(bx,by+5,gy-2,3));bg.push([[4,gy-2],[296,gy-2]]);
  bush(bg,[],R,f>0?40:260,by,40,36,2.4);hills(bg,R,by-2,RR(R,10,18),5);return fin(s,R,bg,sol,by-3);});

S('Stonechat on a gorse sprig',['Two Pebbles Knocked','Heath Sentry','Coconut Scent, Yellow','Black Cap, Orange Breast','Top of the Furze'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,172,178),bx=150+f*RR(R,-14,6),by=RR(R,96,104),sz=RR(R,17,19);
  birdS(s,sol,R,bx,by,sz,f,{bl:0.3,wg:1.8});
  var head=EP(bx+f*sz*0.95,by-sz*1.95,sz*0.44,sz*0.44);clipIn(s,[hatch(head,1.1,0)],head,[EP(bx+f*sz*1.1,by-sz*2,sz*0.15,sz*0.15)]);
  var br=curve([[bx-f*90,gy],[bx-f*30,by+30],[bx,by+1],[bx+f*30,by-10]],6),bP=tube(br,function(u){return 3.4-2*u;}).P;LY(s,sol,bP,0);
  var sp=[];for(var i=0;i<br.length-2;i+=2){var p=br[i],a=-PI/2+(i%4?0.7:-0.7)+RR(R,-0.2,0.2);sp.push(p,[p[0]+Math.cos(a)*7,p[1]+Math.sin(a)*7],p);}LS(s,sol,sp);
  for(var k=0;k<RI(R,6,8);k++){var q=br[RI(R,4,br.length-6)],fl=[q[0]+RR(R,-10,10),q[1]+RR(R,-12,-2)];var F=scallop(fl[0],fl[1],4.5,3.6,5,0.25);F.pop();LY(s,sol,F,0);s.push([[fl[0],fl[1]+3],[q[0],q[1]]]);}
  var bg=[];gnd(bg,R,gy);for(var g=0;g<4;g++){var gx=RR(R,10,290);if(Math.abs(gx-bx)<40)continue;bush(bg,[],R,gx,gy,RR(R,20,30),RR(R,16,24),2.2);}
  hills(bg,R,gy-2,RR(R,24,40),4.4,[],30);hills(bg,R,gy-28,RR(R,14,20),0);return fin(s,R,bg,sol,gy-29);});

S('Skylark on a clod',['Before the Song Flight','Ploughland Singer','Crest Raised','Low on the Furrow','Streaked Brown, Plain Sky'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,128,134),bx=150+f*RR(R,-10,10),cl=RR(R,148,154),sz=RR(R,19,21);
  var hc=[bx+f*sz*0.95,cl-sz*1.2-sz*0.75];s.push([[hc[0]-f*sz*0.2,hc[1]-sz*0.35],[hc[0]-f*sz*0.5,hc[1]-sz*0.8],[hc[0]-f*sz*0.05,hc[1]-sz*0.42],[hc[0]-f*sz*0.3,hc[1]-sz*0.85],[hc[0]+f*sz*0.1,hc[1]-sz*0.45]]);
  var body=birdS(s,sol,R,bx,cl,sz,f,{bl:0.32,wg:1.7});
  var st=[];for(var i=0;i<14;i++){var p=[bx+RR(R,-sz*0.5,sz*0.9)*f,cl-sz*RR(R,1.0,1.6)];st.push(p,[p[0]-f*2,p[1]+3.5]);}clipIn(s,[st],body,[]);
  var clod=stone(R,bx-sz*2.4,cl-6,bx+sz*2.6,cl+20);LY(s,sol,clod,0);clipIn(s,[hatch(clod,1.8,f*40)],clod,sol.slice(0,-1));
  var bg=[];bg.push([[4,gy],[296,gy]]);var vx=150+f*RR(R,40,90);furrows(bg,R,gy,RI(R,22,28),vx);
  var lp=[],d=1;for(var y=gy+3,gg=2.4;y<196;gg*=1.22,y+=gg){if(d>0)lp.push([4,y],[296,y]);else lp.push([296,y],[4,y]);d=-d;}bg.push(lp);
  hills(bg,R,gy-2,RR(R,12,20),5);treeR(bg,R,f>0?40:260,gy-4,RR(R,10,14),2.4);return fin(s,R,bg,sol,gy-3);});

S('Ring-necked parakeets at a feeder',['Green Raiders','Squawk at the Seed Tube','Two on the Perches','Park Parrots','Peanuts Gone by Ten'],function(R){
  var s=[],sol=[],f=sgn(R),fx=150+f*RR(R,-10,10),ft=RR(R,58,64),fb=RR(R,150,158),fw=RR(R,10,12);
  var py1=ft+RR(R,28,34),py2=ft+RR(R,66,74);
  parrot37(s,sol,R,fx-f*22,py1,RR(R,13,15),f);parrot37(s,sol,R,fx+f*22,py2,RR(R,13,15),-f);
  [[fx-f*26,py1],[fx+f*26,py2]].forEach(function(p,i){var tl=[[p[0]-f*(i?-1:1)*8,p[1]-4],[p[0]-f*(i?-1:1)*30,p[1]+52],[p[0]-f*(i?-1:1)*26,p[1]+54],[p[0]-f*(i?-1:1)*2,p[1]-2]];LY(s,sol,tl,1.4,f*20);});
  LY(s,sol,RP(fx-f*36,py1-1,fx,py1+2),0);LY(s,sol,RP(fx,py2-1,fx+f*36,py2+2),0);
  var tubeP=RP(fx-fw,ft+10,fx+fw,fb);LY(s,sol,EP(fx,ft+8,fw+3,3),0);LY(s,sol,EP(fx,fb,fw+3,3),0);
  LY(s,sol,tubeP,0);clipIn(s,[waterS(R,fx-fw,fx+fw,ft+14,fb-2,2.4,0.8)],tubeP,sol.slice(0,-1));
  s.push([[fx,ft+5],[fx,ft-14]]);var br=curve([[4,ft-18],[fx-40,ft-10],[fx,ft-14],[fx+70,ft-24],[296,ft-20]],6),bP=tube(br,function(u){return 4-2*u;}).P;
  for(var k=0;k<RI(R,6,8);k++){var q=br[RI(R,3,br.length-4)];var a=PI/2+RR(R,-0.8,0.8);lf(s,sol,q,[q[0]+Math.cos(a)*RR(R,18,24),q[1]+Math.sin(a)*RR(R,14,20)],RR(R,4.5,6),0);}
  LY(s,sol,bP,0);clipIn(s,[hatch(bP,1.6,10)],bP,sol.slice(0,-1));
  var bg=[];var gy=182;gnd(bg,R,gy);bush(bg,[],R,f>0?40:260,gy,46,40,2.4);bush(bg,[],R,f>0?250:50,gy,30,30,2.4);
  bg.push([[4,gy-30],[296,gy-30]]);for(var fx2=8;fx2<296;fx2+=9)bg.push([[fx2,gy-34],[fx2,gy]]);return fin(s,R,bg,sol,gy-1);});

S('Owlets in a nest box',['Who Is Out There','Three in the Box','Branching Night','Feather Fluff at Dusk','Waiting for Supper'],function(R){
  var s=[],sol=[],f=sgn(R),bx=150+f*RR(R,-6,10),bw=RR(R,34,38),bt=RR(R,52,58),bh=RR(R,74,80),hr=RR(R,13,15),hy=bt+bh*0.42;
  function owlet(c,r,ang){var P=scallop(c[0],c[1],r,r*0.92,14,0.06);P.pop();var e1=[c[0]-r*0.42,c[1]-r*0.05],e2=[c[0]+r*0.42,c[1]-r*0.05];
    [e1,e2].forEach(function(e){LY(s,sol,EP(e[0],e[1],r*0.3,r*0.3),0);s.push(EP(e[0],e[1],r*0.13,r*0.13).concat([[e[0]+r*0.13,e[1]]]));});
    LY(s,sol,[[c[0]-r*0.12,c[1]+r*0.12],[c[0],c[1]+r*0.42],[c[0]+r*0.12,c[1]+r*0.12]],0);
    LY(s,sol,P,0);clipIn(s,[comb(c[0]-r,c[0]+r,c[1]-r*0.5,-2,3),comb(c[0]-r,c[0]+r,c[1]+r*0.5,-2,3)],P,sol.slice(0,-1));return P;}
  owlet([bx,hy-2],hr*0.95,0);
  var lx=bx+f*RR(R,2,8),ly=bt-hr*1.4;var lb=EP(lx,ly+hr*0.6,hr*1.05,hr*1.25);owlet([lx,ly-hr*0.4],hr*0.85,0);LY(s,sol,lb,0);clipIn(s,[scallopRows(lx-hr*2,lx+hr*2,ly,ly+hr*1.9,5,3)],lb,sol.slice(0,-1));
  s.push([[lx-5,ly+hr*1.85],[lx-5,bt-1]]);s.push([[lx+5,ly+hr*1.85],[lx+5,bt-1]]);
  var hole=EP(bx,hy,hr*1.2,hr*1.2);LY(s,sol,hole,0);var sh=sol.slice(0,-1);clipIn(s,[hatch(hole,1.2,30)],hole,sh);
  var roof=[[bx-bw-6,bt+2],[bx+bw+6,bt-6],[bx+bw+6,bt-1],[bx-bw-6,bt+7]];LY(s,sol,roof,1.3,0);
  var box=RP(bx-bw,bt+4,bx+bw,bt+bh);LY(s,sol,box,0);clipIn(s,[rows(bx-bw,bx+bw,bt+8,bt+bh,RR(R,5,6))],box,sol.slice(0,-1));
  var tr=[[bx-58,4],[bx+58,4],[bx+64,196],[bx-64,196]];LY(s,sol,tr,0);
  var bark=[],d=1;for(var x=bx-60;x<bx+60;x+=RR(R,5,7)){var c=wave(0,190,0,1.4,RR(R,20,30),R()*6).map(function(p){return [x+p[1],p[0]+4];});if(d<0)c.reverse();A(bark,c);d=-d;}clipIn(s,[bark],tr,sol.slice(0,-1));
  var bg=[];for(var k=0;k<RI(R,8,12);k++){var px=RR(R,4,296),py=RR(R,10,190);if(Math.abs(px-bx)<70)continue;bg.push(lens([px,py],[px+RR(R,-16,16),py+RR(R,14,22)],RR(R,4,6)));}
  bg.push(rows(4,296,6,196,RR(R,6,7)));behind(s,bg,sol);return s;});

S('Alligator in a swamp',['Only the Eyes Show','Cypress Knees','Bayou Stillness','Ridges in the Duckweed','Log That Watches'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,128,134),ax=150+f*RR(R,-20,0),ay=wy+RR(R,22,30),L=RR(R,104,114);
  var sn=ax+f*L*0.75,tl=ax-f*L;
  var ey1=EP(sn-f*44,ay-13,9,6);LY(s,sol,ey1,0);s.push([[sn-f*48,ay-13],[sn-f*40,ay-13]]);LY(s,sol,EP(sn-f*3,ay-7,4,3),0);
  var head=[[sn-f*64,ay],[sn-f*58,ay-10],[sn-f*14,ay-9],[sn,ay-5],[sn+f*3,ay]];LY(s,sol,head,0);s.push(comb(Math.min(sn-f*52,sn-f*6),Math.max(sn-f*52,sn-f*6),ay-1,-2.4,4));clipIn(s,[hatch(head,1.6,f*20)],head,sol.slice(0,-1));
  var back=[[sn-f*66,ay]];for(var x=sn-f*66;f>0?x>tl:x<tl;x-=f*8){var t=(sn-x)/(sn-tl);back.push([x-f*4,ay-9+t*5],[x-f*8,ay]);}LY(s,sol,back.concat([[sn-f*46,ay]]),0);
  var rip=[];for(var r=0;r<3;r++)rip.push(arc(sn-f*50,ay+2,L*0.5+r*16,5+r*3,0,PI));behind(s,rip,sol.slice());
  var trees=[[f>0?40:260,RR(R,9,11)],[f>0?250:50,RR(R,12,14)],[150+f*RR(R,10,40),RR(R,6,7)]];
  trees.forEach(function(t,i){var x=t[0],w=t[1],base=wy+(i===1?14:6),tr=[[x-w*1.8,base],[x-w*0.8,base-24],[x-w*0.6,6],[x+w*0.6,6],[x+w*0.8,base-24],[x+w*1.8,base]];
    var bb=[[x-w*0.6,40],[x-w*5,30],[x+w*5,30],[x+w*0.6,40]];var cr=scallop(x,22,w*5,16,9,0.1);cr.pop();LY(s,sol,cr.filter(function(p){return p[1]<34;}),0);behind(s,[fringe(x-w*4,x+w*4,32,RR(R,14,22),3,R)],sol.slice());LY(s,sol,tr,0);clipIn(s,[hatch(tr,1.8,90)],RP(x,4,x+w*2,base),sol.slice(0,-1));
    for(var k=0;k<3;k++){var kx=x+RR(R,-30,30);if(Math.abs(kx-sn)<20)continue;LY(s,sol,[[kx-4,base+RR(R,4,12)],[kx-1,base-8],[kx+2,base-8],[kx+5,base+RR(R,4,12)]],0);}});
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,4.5,5.5),0.6));
  bg.push(rows(4,296,8,wy-2,RR(R,7,8)));behind(s,bg,sol);return s;});

S('Python coiled on a branch',['Three Loops and a Rest','Patient on the Bough','Patterned Coils','Rainforest Afternoon','Holding Still'],function(R){
  var s=[],sol=[],f=sgn(R),by=RR(R,98,106),bx0=4,bx1=296,cx=150+f*RR(R,-14,8),w=RR(R,7.5,8.5),n=3;
  var hd=[cx+f*84,by-24];var head=blob([[hd[0]-f*14,hd[1]-6],[hd[0]+f*6,hd[1]-6],[hd[0]+f*16,hd[1]-1],[hd[0]+f*6,hd[1]+6],[hd[0]-f*14,hd[1]+6]],4);
  LY(s,sol,EP(hd[0]+f*4,hd[1]-2,1.8,1.6),0);LY(s,sol,head,0);s.push([[hd[0]-f*6,hd[1]+2],[hd[0]+f*12,hd[1]+1]]);
  var neck=tube(curve([[hd[0]-f*12,hd[1]],[cx+f*60,by-30],[cx+f*44,by-12],[cx+f*34,by]],6),function(){return w*0.85;}).P;LY(s,sol,neck,0);clipIn(s,[scallopRows(cx+f*20,cx+f*80,by-40,by+4,7,4)].map(function(p){return p;}),neck,sol.slice(0,-1));
  var loops=[];for(var i=0;i<n;i++){var lx=cx+f*(24-i*24);loops.push(lx);}
  loops.forEach(function(lx,i){var front=tube(curve([[lx-f*12,by-17],[lx,by-1],[lx+f*12,by+15]],6),function(){return w;}).P;LY(s,sol,front,0);clipIn(s,[hatch(front,1.8,f*30),scallopRows(lx-20,lx+20,by-20,by+24,6,3)],front,sol.slice(0,-1));});
  var hang=tube(curve([[cx-f*44,by+16],[cx-f*58,by+40],[cx-f*48,by+62],[cx-f*62,by+80]],6),function(u){return w*(1-u*0.6);}).P;LY(s,sol,hang,0);clipIn(s,[scallopRows(cx-80,cx-20,by+10,by+86,6,3)],hang,sol.slice(0,-1));
  var br=tube([[bx0,by],[bx1,by-2]],function(){return 8;}).P;
  
  LY(s,sol,br,0);clipIn(s,[hatch(br,1.6,f*4)],br,sol.slice(0,-1));
  var bg=[];for(var k=0;k<RI(R,9,12);k++){var px=RR(R,4,296),py=RR(R,8,190),a=RR(R,0,TAU),L=RR(R,26,40);bg.push(lens([px,py],[px+Math.cos(a)*L,py+Math.sin(a)*L*0.6],RR(R,7,10)));bg.push([[px,py],[px+Math.cos(a)*L,py+Math.sin(a)*L*0.6]]);}
  bg.push(rows(4,296,6,196,RR(R,6.5,7.5)));behind(s,bg,sol);return s;});

S('Firefly on a grass stem',['Lantern in the Tail','June Night, Meadow','Signal in the Dark','Small Cold Light','Beetle at Dusk'],function(R){
  var s=[],sol=[],f=sgn(R),bx=150+f*RR(R,-6,10),by=RR(R,92,100),L=RR(R,60,66);
  var glow=[bx-f*L*0.4,by+10],gl=EP(glow[0],glow[1],16,10);
  var rays=[];for(var i=0;i<14;i++){var a=i/14*TAU;rays.push([[glow[0]+Math.cos(a)*22,glow[1]+Math.sin(a)*15],[glow[0]+Math.cos(a)*32,glow[1]+Math.sin(a)*22]]);}
  var ant=[[bx+f*L*0.5,by-4],[bx+f*(L*0.5+24),by-22],[bx+f*(L*0.5+36),by-20]];s.push(ant);s.push([[bx+f*L*0.5,by-2],[bx+f*(L*0.5+30),by-10],[bx+f*(L*0.5+42),by-4]]);
  var hd=EP(bx+f*L*0.45,by,8,7);LY(s,sol,hd,0);s.push(EP(bx+f*(L*0.45+3),by-2,2.4,2.4).concat([[bx+f*(L*0.45+5.4),by-2]]));
  var pron=blob([[bx+f*L*0.4,by-8],[bx+f*L*0.2,by-12],[bx+f*L*0.05,by-8],[bx+f*L*0.05,by+6],[bx+f*L*0.35,by+8]],4);LY(s,sol,pron,0);clipIn(s,[hatch(pron,1.4,f*40)],EP(bx+f*L*0.25,by-6,8,4),sol.slice(0,-1));
  var el=[[bx+f*L*0.05,by-8],[bx-f*L*0.6,by-4],[bx-f*L*0.62,by+2],[bx+f*L*0.05,by+4]];LY(s,sol,el,0);clipIn(s,[hatch(el,1.6,f*-8)],el,sol.slice(0,-1));s.push([[bx+f*L*0.05,by-2],[bx-f*L*0.6,by-1]]);
  var abd=[[bx-f*L*0.1,by+4],[bx-f*L*0.6,by+4]].concat(arc(bx-f*L*0.6,by+10,4,6,f>0?-PI/2:1.5*PI,f>0?-1.5*PI:PI/2).slice(1)).concat([[bx-f*L*0.1,by+16]]);
  LY(s,sol,abd,0);s.push(comb(Math.min(bx-f*L*0.5,bx-f*L*0.12),Math.max(bx-f*L*0.5,bx-f*L*0.12),by+16,-11,6));
  for(var k=0;k<3;k++){var lp=[bx+f*(L*0.3-k*14),by+6];bugLeg(s,sol,lp,f*RR(R,6,12)*(k-1),RR(R,14,18),4);}
  behind(s,rays,sol.slice());
  var st=quad([bx-f*90,196],[bx,by+30],[bx+f*100,by+12],20),stP=tube(st,function(u){return 3.2-1.8*u;}).P;LY(s,sol,stP,0);
  var bg=[];for(var g=0;g<RI(R,10,14);g++){var gx=RR(R,4,296),h=RR(R,60,150),lean=RR(R,-40,40);var bl=lens([gx,196],[gx+lean,196-h],RR(R,2,3.4));bg.push(bl);}
  var sk=[];H(sk,RP(4,4,296,196),RR(R,4.4,4.8),f*12);behind(s,bg,sol);sol=sol.concat(bg.map(function(b){return b;}));behind(s,sk,sol.concat([EP(glow[0],glow[1],34,24)]));return s;});

S('Locust on a millet stalk',['Grain Thief','Long Legs Folded','Before the Swarm','Millet in September','Hind Knees High'],function(R){
  var s=[],sol=[],f=sgn(R),bx=150+f*RR(R,-14,0),by=RR(R,104,112),L=RR(R,72,80);
  var hd=[bx+f*L*0.5,by-6];var head=blob([[hd[0]-f*8,hd[1]-12],[hd[0]+f*6,hd[1]-10],[hd[0]+f*12,hd[1]+4],[hd[0]+f*4,hd[1]+12],[hd[0]-f*8,hd[1]+8]],4);
  s.push(quad([hd[0]+f*4,hd[1]-10],[hd[0]+f*30,hd[1]-40],[hd[0]+f*44,hd[1]-30],10));
  LY(s,sol,EP(hd[0]+f*2,hd[1]-4,4,4.5),0);LY(s,sol,head,0);
  var fl=[bx+f*L*0.32,by+4];bugLeg(s,sol,fl,f*10,22,4);bugLeg(s,sol,[bx+f*L*0.2,by+6],-f*4,22,4);
  var hind=[[bx-f*L*0.05,by+2],[bx-f*L*0.45,by-26],[bx-f*L*0.5,by-22],[bx-f*L*0.05,by+10]];LY(s,sol,hind,0);
  var hz=[];for(var i=0;i<9;i++){var t=i/8;var a=lerp([bx-f*L*0.08,by+4],[bx-f*L*0.46,by-22],t);hz.push(a,[a[0]+f*2,a[1]+5],a);}s.push(hz);
  var tib=tube([[bx-f*L*0.48,by-24],[bx-f*L*0.2,by+26]],function(){return 1.6;}).P;LY(s,sol,tib,0);s.push(comb(Math.min(bx-f*L*0.44,bx-f*L*0.24),Math.max(bx-f*L*0.44,bx-f*L*0.24),by+4,2,3).map(function(p){return [p[0],p[1]+((p[0]-(bx-f*L*0.44))*f)*1.6];}));
  var pron=[[bx+f*L*0.42,by-14],[bx+f*L*0.15,by-14],[bx+f*L*0.1,by+10],[bx+f*L*0.42,by+10]];LY(s,sol,pron,0);clipIn(s,[hatch(pron,1.5,90)],pron,sol.slice(0,-1));
  var wing=[[bx+f*L*0.14,by-12],[bx-f*L*0.75,by-8],[bx-f*L*0.78,by-2],[bx+f*L*0.14,by]];LY(s,sol,wing,0);clipIn(s,[hatch(wing,2.4,f*80),rows(bx-L,bx+L,by-10,by,3.2)],wing,sol.slice(0,-1));
  var abd=[[bx+f*L*0.1,by-2],[bx-f*L*0.7,by+2],[bx-f*L*0.7,by+8],[bx+f*L*0.1,by+12]];LY(s,sol,abd,0);clipIn(s,[zz(bx-L,bx+L,by,by+12,4)],abd,sol.slice(0,-1));
  var st=quad([bx-f*20,196],[bx,by+40],[bx+f*20,by+26],12),sP=tube(st,function(){return 2.4;}).P;LY(s,sol,sP,0);
  var pan=[bx+f*18,by+24];var pc=curve([pan,[pan[0]+f*30,pan[1]-30],[pan[0]+f*60,pan[1]-24],[pan[0]+f*80,pan[1]+10]],6);var grains=[];
  for(var k=2;k<pc.length;k++){var p=pc[k];grains.push(p,[p[0]+RR(R,-5,5),p[1]+RR(R,4,9)],p,[p[0]+RR(R,-5,5),p[1]-RR(R,4,9)],p);}LS(s,sol,grains);LS(s,sol,pc);
  for(var j=0;j<3;j++){var y0=196-j*30-20;lf(s,sol,lerp(st[0],st[st.length-1],(196-y0)/(196-by)),[bx+f*(j%2?60:-60),y0-30],RR(R,5,7),0);}
  var bg=[];for(var g=0;g<6;g++){var gx=RR(R,10,290);if(Math.abs(gx-bx)<50)continue;bg.push(quad([gx,196],[gx+RR(R,-6,6),140],[gx+RR(R,-14,14),RR(R,60,100)],10));}
  bg.push(rows(4,296,6,196,RR(R,6.5,7.5)));behind(s,bg,sol);return s;});

S('Woodlice under a log',['Lift the Log','Seven Plates Each','Damp Underside','Rolling Into Balls','Garden Recyclers'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,138,146);
  function wl(x,y,a,L){var P=rot(EP(x,y,L,L*0.55),x,y,a);var sg=[],d=1;for(var i=-3;i<=3;i++){var c=rot(arc(x+i*L*0.26,y,L*0.12,L*0.58,-PI/2,PI/2),x,y,a);if(d<0)c.reverse();A(sg,c);d=-d;}
    var hx=rot([[x+L,y-L*0.2],[x+L+L*0.6,y-L*0.6],[x+L,y+L*0.2],[x+L+L*0.6,y+L*0.6]],x,y,a);s.push([hx[0],hx[1]]);s.push([hx[2],hx[3]]);
    LY(s,sol,P,0);clipIn(s,[sg],P,sol.slice(0,-1));}
  var n=RI(R,5,6);for(var i=0;i<n;i++){wl(RR(R,40,260),gy+RR(R,16,42),RR(R,-0.6,0.6)+(R()<0.5?PI:0),RR(R,10,13));}
  var ball=EP(RR(R,60,240),gy+RR(R,40,48),7,7);LY(s,sol,ball,0);s.push(rows(ball[0][0]-14,ball[0][0],ball[0][1]-6,ball[0][1]+6,3).map(function(p){return p;}));
  var lx=f>0?40:260,ly=gy-28,r=RR(R,22,26),Lg=RR(R,170,190);
  var logB=f>0?logH(s,sol,lx,ly,r,Lg,4):logH(s,sol,lx-Lg,ly,r,Lg,4);
  var bg=[];bg.push([[4,gy],[296,gy]]);var soil=[],d=1;for(var y=gy+5;y<196;y+=RR(R,5,6)){var w=wave(4,296,y,1.2,RR(R,10,20),R()*6);if(d<0)w.reverse();A(soil,w);d=-d;}bg.push(soil);
  for(var k=0;k<5;k++){var px=RR(R,10,290),py=gy+RR(R,4,50);bg.push(lens([px,py],[px+RR(R,14,22),py+RR(R,-4,4)],RR(R,4,6)));}
  hills(bg,R,gy-4,RR(R,20,30),4,[],30);return fin(s,R,bg,sol,gy-5);});

S('Limpets on a rock',['Clamped Till the Tide','Home Scars','Cones on Granite','Shore Hats','Barnacles for Company'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,88,96),ry=RR(R,180,186);
  var rock=[[4,ry]].concat(curve([[4,RR(R,120,140)],[60,RR(R,92,104)],[150,RR(R,80,90)],[240,RR(R,96,108)],[296,RR(R,118,132)]],8)).concat([[296,ry]]);
  var lim=[];var n=RI(R,6,8);for(var i=0;i<n;i++){var x=24+i*(252/(n-1))+RR(R,-8,8),y0=interpY(rock,x),y=y0+RR(R,10,60),w=RR(R,12,18),h=w*RR(R,0.5,0.7);if(y>ry-10)y=ry-14;
    var P=[[x-w,y]].concat(quad([x-w,y],[x-w*0.3,y-h*1.2],[x+RR(R,-2,2),y-h],8).slice(1)).concat(quad([x,y-h],[x+w*0.3,y-h*1.2],[x+w,y],8).slice(1)).concat(arc(x,y,w,h*0.3,0,PI).slice(1));
    var ap=[x,y-h];LY(s,sol,P,0);clipIn(s,[fan(ap,arc(x,y,w,h*0.3,0,PI),3,0.92)],P,sol.slice(0,-1));}
  for(var b=0;b<RI(R,14,20);b++){var bx=RR(R,10,290),by=interpY(rock,bx)+RR(R,6,70);if(by>ry-6)continue;var B=[[bx-3.5,by],[bx-2,by-3],[bx+2,by-3],[bx+3.5,by]];LY(s,sol,B,0);s.push([[bx-1,by-3],[bx,by-1.5],[bx+1,by-3]]);}
  var wr=[];for(var k=0;k<3;k++){var sx=RR(R,10,290),sy=interpY(rock,sx)+RR(R,30,60);wr.push(curve([[sx,sy],[sx+RR(R,-20,20),sy+20],[sx+RR(R,-20,20),ry]],6));}A(s,wr.map(function(w){return w;}));
  LY(s,sol,rock,0);clipIn(s,[hatch(rock,RR(R,3,3.6),f*30)],rock,sol.slice(0,-1));
  var bg=[];bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.2));bg.push([[4,wy],[296,wy]]);return fin2(s,R,bg,sol,wy-1);});

S('Cockles on wet sand',['Low Water Harvest','Ribs and Rays','Razor and Heart','Shell Line at Dusk','Sand Still Shining'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,64,72);
  function cockle(x,y,w,a){var P=rot([[x-w,y]].concat(arc(x,y,w,w*0.9,PI,TAU).slice(1)).concat([[x+w*0.3,y+w*0.25],[x,y+w*0.35],[x-w*0.3,y+w*0.25]]),x,y,a);
    var ap=rot([[x,y+w*0.3]],x,y,a)[0];LY(s,sol,P,0);clipIn(s,[fan(ap,rot(arc(x,y,w*1.1,w,PI,TAU),x,y,a),2,0.95)],P,sol.slice(0,-1));
    s.push(rot(arc(x,y+w*0.32,w*0.3,w*0.15,PI,TAU),x,y,a));}
  var n=RI(R,5,7);for(var i=0;i<n;i++){cockle(RR(R,30,270),RR(R,110,180),RR(R,14,20),RR(R,-0.5,0.5));}
  var rz=[RR(R,60,240),RR(R,120,170)],ra=RR(R,-0.5,0.5),rP=rot(rrect(rz[0]-50,rz[1]-6,rz[0]+50,rz[1]+6,5),rz[0],rz[1],ra);LY(s,sol,rP,0);clipIn(s,[rot(rows(rz[0]-50,rz[0]+50,rz[1]-4,rz[1]+5,2.4),rz[0],rz[1],ra)],rP,sol.slice(0,-1));
  for(var k=0;k<RI(R,4,6);k++){var cx=RR(R,20,280),cy=RR(R,100,190),sp=spiral(cx,cy,0.6,RR(R,3,5),2.6,R()*6);LS(s,sol,sp);}
  var bg=[];var rp=[],d=1;for(var y=wy+12;y<196;y+=RR(R,6,8)){var w=wave(4,296,y,1.6,RR(R,14,20),y*0.3);if(d<0)w.reverse();A(rp,w);d=-d;}bg.push(rp);
  var edge=wave(4,296,wy+8,2,40,0);bg.push(edge);bg.push(waterS(R,4,296,wy+1,wy+6,3,1));bg.push([[4,wy],[296,wy]]);
  return fin2(s,R,bg,sol,wy-1);});

S('Ancient yew in a churchyard',['Older Than the Tower','Dark Shade at the Lychgate','Hollow Trunk, Green Crown','A Thousand Winters','Among the Stones'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,164,170),tx=150+f*RR(R,-36,-20);
  var stones=RI(R,4,5);for(var i=0;i<stones;i++){var x=RR(R,20,280);if(Math.abs(x-tx)<40)x=tx+f*(60+i*30);if(x>290||x<10)continue;var b=gy+RR(R,4,26),w=RR(R,8,11),h=RR(R,22,30),lean=RR(R,-0.12,0.12);
    var P=rot(archP(x,b,w,h-w),x,b,lean);LY(s,sol,P,0);clipIn(s,[hatch(P,1.6,f*60)],RP(x+f*w*0.3,b-h-w,x+f*w*1.4,b),sol.slice(0,-1));s.push(rot(rows(x-w*0.5,x+w*0.5,b-h+4,b-h+12,3),x,b,lean));}
  var tr=[[tx-30,gy],[tx-18,gy-20],[tx-16,gy-50],[tx+16,gy-50],[tx+18,gy-20],[tx+30,gy]];LY(s,sol,tr,0);
  var fl=[],d=1;for(var x2=tx-26;x2<tx+26;x2+=4){var c=[[x2,gy],[x2+(x2-tx)*0.1,gy-48]];if(d<0)c.reverse();A(fl,c);d=-d;}clipIn(s,[fl],tr,sol.slice(0,-1));
  var hollow=[[tx-6,gy],[tx-6,gy-22]].concat(arc(tx,gy-22,6,8,PI,TAU).slice(1)).concat([[tx+6,gy]]);clipIn(s,[hatch(hollow,1.2,0)],hollow,[]);
  var cr=scallop(tx,gy-92,RR(R,74,82),RR(R,50,56),RI(R,12,16),0.07);cr.pop();cr=cr.filter(function(p){return p[1]<gy-40;});
  LY(s,sol,cr,0);clipIn(s,[hatch(cr,RR(R,2.8,3.2),f*40),scallopRows(tx-90,tx+90,gy-150,gy-50,14,6)],cr,sol.slice(0,-1));
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));
  var cx=tx+f*RR(R,110,130),tw=24,th=RR(R,100,110);bg.push(RP(cx-tw,gy-th,cx+tw,gy-2).concat([[cx-tw,gy-th]]));bg.push(merlons(cx-tw-2,cx+tw+2,gy-th,5,8));bg.push(gothic(cx,gy-th+40,5,10));bg.push(rect(cx-8,gy-28,cx+8,gy-2));bg=bg.concat(bricks(cx-tw,gy-th,cx+tw,gy-2,12,8).slice(0,40));
  var wl=[[4,gy-14],[296,gy-14]];bg.push(wl);bg.push(rows(4,296,gy-12,gy-2,4));hills(bg,R,gy-16,RR(R,10,20),5);
  return fin(s,R,bg,sol,gy-15);});

S('Juniper on a windswept ridge',['Leaning Into the Gale','Berries Blue on the Moor','Bent but Rooted','Ridge Above the Valley','West Wind, Every Day'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,148,156),tx=150-f*RR(R,10,30);
  var trunk=tube(curve([[tx,gy+6],[tx+f*10,gy-20],[tx+f*40,gy-44],[tx+f*80,gy-60]],6),function(u){return 7-4*u;}).P;
  var pads=[[tx+f*86,gy-64,36,14],[tx+f*50,gy-52,30,12],[tx+f*20,gy-30,24,10],[tx+f*110,gy-56,26,10],[tx+f*70,gy-80,28,10]];
  pads.forEach(function(p){var P=scallop(p[0],p[1],p[2],p[3],RI(R,9,12),0.12);P.pop();LY(s,sol,P,0);clipIn(s,[hatch(P,RR(R,2.2,2.6),f*20)],P,sol.slice(0,-1));});
  for(var b=0;b<RI(R,5,7);b++){var pp=pads[b%pads.length],bp=[pp[0]+RR(R,-pp[2]*0.7,pp[2]*0.7),pp[1]+pp[3]*RR(R,0.3,0.8)];LY(s,sol,EP(bp[0],bp[1],2.6,2.6),0);}
  LY(s,sol,trunk,0);clipIn(s,[hatch(trunk,1.5,f*-40)],trunk,sol.slice(0,-1));
  var rk=[];for(var i=0;i<3;i++){var rx=tx+f*RR(R,-80,60),w=RR(R,14,22);var P2=stone(R,rx-w,gy-w*0.6,rx+w,gy+8);LY(s,sol,P2,0);clipIn(s,[hatch(P2,1.8,f*50)],P2,sol.slice(0,-1));}
  var ridge=[[4,gy+10],[4,gy-8]].concat(curve([[4,gy-8],[80,gy-4],[150,gy+2],[220,gy+8],[296,gy+14]],8)).concat([[296,196],[4,196]]);ridge=f>0?ridge:ridge.map(function(p){return [300-p[0],p[1]];});
  LY(s,sol,ridge,0);clipIn(s,[tufts(4,296,gy+4,5,R),hatch(ridge,RR(R,3.6,4.2),f*25)],ridge,sol.slice(0,-1));
  var bg=[];hills(bg,R,gy+30,RR(R,30,46),4.8,[],-f*30);hills(bg,R,gy-6,RR(R,18,26),0);
  bg.push(wave(4,296,gy+60,1.4,40,0));return fin(s,R,bg,sol,gy+20);});

S('Sycamore keys on a twig',['Helicopters, Ready','Pairs of Wings','October Spinners','Seed Keys Ripening','Waiting for the Wind'],function(R){
  var s=[],sol=[],f=sgn(R);
  var tw=curve([[f>0?4:296,RR(R,40,60)],[150-f*60,RR(R,60,70)],[150+f*20,RR(R,58,66)],[150+f*120,RR(R,40,50)]],6),tP=tube(tw,function(u){return 3.4-1.4*u;}).P;
  function key(p,a,L){var seed=[p[0]+Math.cos(a)*6,p[1]+Math.sin(a)*6];var nut=EP(seed[0],seed[1],4.5,4);var wg=[];[-1,1].forEach(function(d){var b=a+d*0.55,e=[seed[0]+Math.cos(b)*L,seed[1]+Math.sin(b)*L],P=lens(seed,e,L*0.16);
      var v=[];for(var t=0.2;t<0.95;t+=0.12){var m=lerp(seed,e,t);v.push(m,[m[0]+Math.cos(b+d*0.6)*L*0.12,m[1]+Math.sin(b+d*0.6)*L*0.12],m);}LY(s,sol,P,0);clipIn(s,[v,[seed,e]],P,sol.slice(0,-1));});
    LY(s,sol,nut,0);clipIn(s,[hatch(nut,1.1,30)],nut,sol.slice(0,-1));s.push([p,seed]);}
  var clusters=RI(R,3,4);for(var c=0;c<clusters;c++){var q=tw[Math.floor((c+0.6)/(clusters+0.3)*(tw.length-1))],pd=[q[0]+RR(R,-6,6),q[1]+RR(R,20,30)];s.push(quad(q,[q[0]+RR(R,-6,6),q[1]+12],pd,6));
    for(var k=0;k<RI(R,2,3);k++){key(pd,PI/2+RR(R,-0.6,0.6),RR(R,32,42));}}
  for(var l=0;l<2;l++){var lq=tw[l?Math.floor(tw.length*0.85):Math.floor(tw.length*0.3)],ld=[lq[0]+RR(R,-10,10),lq[1]-RR(R,30,40)];
    var lv=[];for(var j=0;j<5;j++){var a2=-PI/2+(j-2)*0.62,r=j%2?22:30;lv.push([ld[0]+Math.cos(a2)*r,ld[1]+Math.sin(a2)*r*0.8]);lv.push([ld[0]+Math.cos(a2+0.31)*12,ld[1]+Math.sin(a2+0.31)*10]);}
    var LP=blob(lv,3);var vn=[];for(var j2=0;j2<5;j2++){var a3=-PI/2+(j2-2)*0.62;vn.push(ld,[ld[0]+Math.cos(a3)*24,ld[1]+Math.sin(a3)*19],ld);}
    LY(s,sol,LP,0);clipIn(s,[vn,hatch(LP,RR(R,2.4,2.8),f*50)],LP,sol.slice(0,-1));s.push([lq,ld]);}
  LY(s,sol,tP,0);clipIn(s,[hatch(tP,1.4,0)],tP,sol.slice(0,-1));
  var bg=[];bg.push(skyS(4,196,RR(R,4.5,5),7));var hl=[];hills(hl,R,196,RR(R,26,40),4,[],20);bg=bg.concat(hl);behind(s,bg,sol);return s;});

S('Rhododendron in flower',['Trusses in May','Pink Above Leather','Woodland Garden','Bells by the Dozen','Shrubbery in Bloom'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,174,180),cx=150+f*RR(R,-10,10);
  var tr=[[cx,96,24],[cx-f*62,112,20],[cx+f*66,110,21],[cx-f*24,62,18],[cx+f*34,70,19]];
  tr.forEach(function(t){var x=t[0],y=t[1],r=t[2];var nf=5;for(var i=0;i<nf;i++){var a=i/nf*TAU+R(),fx=x+Math.cos(a)*r*0.5,fy=y+Math.sin(a)*r*0.4,F=scallop(fx,fy,r*0.45,r*0.4,5,0.18);F.pop();LY(s,sol,F,0);s.push([[fx,fy],[fx+RR(R,-4,4),fy-RR(R,4,8)]]);}
    var cF=scallop(x,y,r*0.42,r*0.38,5,0.18);cF.pop();LY(s,sol,cF,0);
    for(var k=0;k<4;k++){var a2=PI/2+(k-1.5)*0.6,L=RR(R,30,38),b=[x+Math.cos(a2)*r*0.7,y+Math.sin(a2)*r*0.6];lf(s,sol,b,[b[0]+Math.cos(a2)*L,b[1]+Math.sin(a2)*L*0.8],RR(R,6,8),R()<0.5?1.8:0,RR(R,0,90));}});
  var bush2=scallop(cx,128,128,58,RI(R,14,18),0.06);bush2.pop();bush2=bush2.filter(function(p){return p[1]<gy;});LY(s,sol,bush2,0);clipIn(s,[hatch(bush2,RR(R,4.6,5.2),f*30)],bush2,sol.slice(0,-1));
  var bg=[];gnd(bg,R,gy);bg.push([[4,gy-10],[296,gy-10]]);bg.push(rows(4,296,gy-8,gy-1,3.5));
  for(var p=0;p<4;p++){var px=RR(R,10,290);bg.push([[px,gy-10],[px,30]]);bg.push([[px+8,30],[px+8,gy-10]]);}
  return fin(s,R,bg,sol,gy-11);});

S('Chrysanthemums in a pot',['November Gold','Petals Curled In','On the Front Step','Pompons in a Clay Pot','Late Bloomers'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,176,182),cx=150+f*RR(R,-14,8),pw=RR(R,32,36),ph=RR(R,40,44),pt=ty-ph;
  var fl=[];var n=RI(R,7,9);for(var i=0;i<n;i++){var a=PI+i/(n-1)*PI,r=RR(R,0.55,0.95);fl.push([cx+Math.cos(a)*pw*1.9*r,pt-24+Math.sin(a)*48*r,RR(R,12,15)]);}fl.sort(function(a,b){return b[1]-a[1];});
  fl.forEach(function(q){var F=scallop(q[0],q[1],q[2],q[2]*0.85,RI(R,14,18),0.16);F.pop();LY(s,sol,F,0);s.push(spiral(q[0],q[1],0.8,q[2]*0.75,RR(R,3,4),R()*6).map(function(p){return [p[0],q[1]+(p[1]-q[1])*0.85];}));});
  var mound=scallop(cx,pt-12,pw*2.1,36,RI(R,10,14),0.1);mound.pop();mound=mound.filter(function(p){return p[1]<pt+2;});LY(s,sol,mound,0);clipIn(s,[hatch(mound,RR(R,2.2,2.6),f*40)],mound,sol.slice(0,-1));
  var rim=RP(cx-pw-4,pt,cx+pw+4,pt+8);LY(s,sol,rim,0);var pot=[[cx-pw,pt+8],[cx+pw,pt+8],[cx+pw*0.74,ty],[cx-pw*0.74,ty]];LY(s,sol,pot,0);shX(s,sol.slice(0,-1),pot,cx+f*pw*0.2,cx+f*pw,1.5,f*75);
  var step=[[4,ty],[296,ty]];var bg=[];bg.push(step);bg.push(rows(4,296,ty+4,196,4));
  var d=f>0?40:200;bg.push(rect(d,10,d+60,ty-2));bg.push(rect(d+8,20,d+52,80));bg.push(rect(d+8,90,d+52,ty-10));
  bg=bg.concat(bricks(4,6,296,ty-2,22,8));behind(s,bg,sol.concat([RP(d,10,d+60,ty-2)]));return s;});

S('Rosemary in a terracotta pot',['Herb for the Lamb','Needles and Blue Flowers','On the Kitchen Sill','Remembrance, Potted','Woody Stems, Fresh Tips'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,166,172),cx=150+f*RR(R,-20,10),pw=RR(R,30,34),ph=RR(R,40,46),pt=ty-ph;
  var ns=RI(R,7,9);for(var i=0;i<ns;i++){var b=[cx+RR(R,-pw*0.6,pw*0.6),pt+2],tip=[b[0]+(b[0]-cx)*RR(R,1,2.2)+RR(R,-10,10),pt-RR(R,60,96)],c=quad(b,[b[0]+RR(R,-8,8),(b[1]+tip[1])/2],tip,14);
    var nd=[],d=1;for(var k=1;k<c.length;k++){var p=c[k];nd.push(p,[p[0]+d*RR(R,5,8),p[1]-RR(R,2,5)],p);d=-d;}LS(s,sol,nd);LS(s,sol,c);
    for(var fl=0;fl<2;fl++){var q=c[RI(R,4,10)],F=scallop(q[0]+3,q[1]-2,2.8,2.4,4,0.3);F.pop();LY(s,sol,F,0);}}
  var rim=RP(cx-pw-4,pt,cx+pw+4,pt+9);LY(s,sol,rim,0);clipIn(s,[rows(cx-pw-4,cx+pw+4,pt+3,pt+7,4)],rim,[]);
  var pot=[[cx-pw,pt+9],[cx+pw,pt+9],[cx+pw*0.74,ty],[cx-pw*0.74,ty]];LY(s,sol,pot,0);clipIn(s,[hatch(pot,RR(R,2.6,3),f*60)],pot,sol.slice(0,-1));
  var sau=EP(cx,ty,pw*0.95,3.4);LY(s,sol,sau,0);
  var sx=cx+f*RR(R,70,84);var sc=[[sx-12,ty],[sx-12,ty-18],[sx+12,ty-18],[sx+12,ty]];LY(s,sol,sc,1.6,90);s.push([[sx,ty-18],[sx-f*6,ty-36]]);
  var bg=[];bg.push([[4,ty],[296,ty]]);bg.push(rows(4,296,ty+3,ty+12,3));bg.push([[4,ty+12],[296,ty+12]]);bg.push(rows(4,296,ty+16,196,5));
  var wx0=40,wx1=260,wy0=16,wy1=ty-6;bg.push(rect(wx0,wy0,wx1,wy1));bg.push(rect(wx0+6,wy0+6,wx1-6,wy1-2));bg.push([[150,wy0+6],[150,wy1-2]]);bg.push([[wx0+6,(wy0+wy1)/2],[wx1-6,(wy0+wy1)/2]]);
  var out=[];hills(out,R,wy1-20,RR(R,20,30),0);out.push(rows(wx0+6,wx1-6,wy0+8,wy1-30,8));out.forEach(function(st){clipIn(s,[st],RP(wx0+6,wy0+6,wx1-6,wy1-2),sol.slice());});
  bg=bg.concat(hatch(RP(4,4,wx0,ty),3,90)).concat(hatch(RP(wx1,4,296,ty),3,90));behind(s,bg,sol);return s;});

S('Potatoes lifted from the row',['First Earlies','Fork In, Roots Up','Buried Treasure','Haulm and Tubers','Supper From the Plot'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,128,134),cx=150+f*RR(R,-20,0);
  var fk=cx+f*RR(R,70,80);var fork=[];for(var t=-1;t<=2;t++){fork.push([[fk-9+t*6,gy+30],[fk-9+t*6,gy+4]]);}A(s,fork);LY(s,sol,[[fk-12,gy+4],[fk+12,gy+4],[fk+10,gy-4],[fk-10,gy-4]],0);
  var hd=tube([[fk,gy-4],[fk+f*8,gy-90]],function(){return 2.4;}).P;LY(s,sol,hd,0);LY(s,sol,rrect(fk+f*8-10,gy-104,fk+f*8+10,gy-92,4),0);
  var pots=[];for(var i=0;i<RI(R,6,8);i++){pots.push([cx+RR(R,-50,50),gy+RR(R,6,40),RR(R,8,12)]);}
  var ph=[cx,gy-30];for(var k=0;k<RI(R,4,6);k++){var p=pots[k%pots.length];s.push(quad(ph,[p[0]+RR(R,-10,10),ph[1]+20],p.slice(0,2),8));}
  pots.forEach(function(p){var P=rot(EP(p[0],p[1],p[2],p[2]*0.75),p[0],p[1],RR(R,-0.5,0.5));LY(s,sol,P,0);clipIn(s,[hatch(P,1.6,f*60)],EP(p[0]+f*p[2]*0.5,p[1]+p[2]*0.3,p[2]*0.7,p[2]),sol.slice(0,-1));s.push(EP(p[0]-p[2]*0.3,p[1]-p[2]*0.2,1.2,1).concat([[p[0]-p[2]*0.3+1.2,p[1]-p[2]*0.2]]));});
  for(var l=0;l<RI(R,7,9);l++){var a=-PI/2+RR(R,-1.2,1.2),L=RR(R,30,46),e=[ph[0]+Math.cos(a)*L,ph[1]+Math.sin(a)*L];s.push([ph,e]);for(var lf2=0;lf2<3;lf2++){var q=lerp(ph,e,0.4+lf2*0.25);var lP=lens(q,[q[0]+RR(R,-12,12),q[1]-RR(R,6,12)],3.6);LY(s,sol,lP,0);}}
  var tg=[cx-f*RR(R,90,100),gy+28];var tP=[[tg[0]-40,tg[1]-26],[tg[0]+40,tg[1]-26]].concat(quad([tg[0]+40,tg[1]-26],[tg[0]+30,tg[1]+4],[tg[0],tg[1]+4],8).slice(1)).concat(quad([tg[0],tg[1]+4],[tg[0]-30,tg[1]+4],[tg[0]-40,tg[1]-26],8).slice(1));
  for(var j=0;j<4;j++)LY(s,sol,EP(tg[0]-24+j*16,tg[1]-28,8,6),0);s.push(arc(tg[0],tg[1]-26,36,30,PI,TAU));LY(s,sol,tP,0);clipIn(s,[rows(tg[0]-40,tg[0]+40,tg[1]-22,tg[1]+4,4)],tP,sol.slice(0,-1));
  var bg=[];bg.push([[4,gy],[296,gy]]);for(var r=0;r<5;r++){var y=gy+8+r*12;bg.push(bumps(4,296,y,4,RR(R,14,20)));}bg.push(rows(4,296,gy+4,196,RR(R,4,5)));
  var hl=[];hills(hl,R,gy-2,RR(R,14,22),5);bg=bg.concat(hl);return fin(s,R,bg,sol,gy-3);});

S('Courgette flower on the vine',['Open Before Noon','Yellow Trumpet','One More by Friday','Under the Big Leaves','Glut Season'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,166,172),cx=150+f*RR(R,-10,10);
  var cz=[cx-f*40,gy-14],cl=RR(R,70,80),cE=[cz[0]+f*cl,cz[1]-6];var zP=tube([cz,cE],function(u){return 9+u*2;}).P;
  var fl=[cE[0]+f*4,cE[1]-2];var pet=[];for(var i=0;i<5;i++){var a=(f>0?0:PI)+(i-2)*0.42,L=RR(R,30,36);pet.push([fl[0]+Math.cos(a)*L,fl[1]+Math.sin(a)*L-10],[fl[0]+Math.cos(a+0.21)*L*0.62,fl[1]+Math.sin(a+0.21)*L*0.62-6]);}
  var F=[fl].concat(pet.slice(0,-1)).concat([fl]);LY(s,sol,F,0);var vF=[];pet.forEach(function(p,k){if(k%2===0)vF.push(fl,p,fl);});clipIn(s,[vF],F,sol.slice(0,-1));
  LY(s,sol,zP,0);clipIn(s,[rows(cz[0]-10,cE[0]+10,cz[1]-12,cz[1]+12,2.6)].map(function(p){return p;}),zP,sol.slice(0,-1));s.push(lens([cz[0]-f*2,cz[1]],[cz[0]-f*14,cz[1]-10],3));
  var lv=[[cx+f*20,gy-60,46],[cx-f*60,gy-70,50],[cx+f*90,gy-40,40],[cx-f*110,gy-30,36]];
  lv.forEach(function(L){var x=L[0],y=L[1],r=L[2],pts=[];for(var k=0;k<10;k++){var a=k/10*TAU,rr=r*(k%2?0.6:1)*RR(R,0.9,1.05);pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*0.6]);}var P=blob(pts,4);
    var vn=[];for(var j=0;j<5;j++){var a2=j/5*TAU;vn.push([x,y],[x+Math.cos(a2)*r*0.9,y+Math.sin(a2)*r*0.55],[x,y]);}LY(s,sol,P,0);clipIn(s,[vn,hatch(P,RR(R,2.6,3),f*30)],P,sol.slice(0,-1));
    var st=tube([[x,y+r*0.3],[x+RR(R,-10,10),gy]],function(){return 2.2;}).P;LY(s,sol,st,0);});
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(waterS(R,4,296,gy+4,195,RR(R,4.5,5.5),0.8));
  var fe=[];for(var x3=4;x3<296;x3+=10)fe.push(x3);bg.push(zz(4,296,gy-90,gy-2,10));bg.push([[4,gy-90],[296,gy-90]]);return fin(s,R,bg,sol,gy-91);});

S('Maize cobs drying under the eaves',['Husks Pulled Back','Hung in Pairs','Corn for the Hens','Under the Barn Roof','Gold Rows Drying'],function(R){
  var s=[],sol=[],f=sgn(R),ey=RR(R,42,48),n=RI(R,4,5),sp=RR(R,48,54),x0=150-sp*(n-1)/2;
  for(var i=0;i<n;i++){var x=x0+i*sp+RR(R,-4,4),hy=ey+10;s.push([[x,ey+2],[x,hy]]);
    for(var k=-1;k<=1;k+=2){var top=[x+k*6,hy+6],L=RR(R,64,78),a=PI/2+k*RR(R,0.08,0.2),bot=[top[0]+Math.cos(a)*L,top[1]+Math.sin(a)*L];
      var hk=[];for(var h=0;h<3;h++){var b=k*(0.7+h*0.5);hk.push(quad(top,[top[0]+Math.cos(-PI/2+b)*18,top[1]-8],[top[0]+Math.cos(-PI/2+b)*30,top[1]+RR(R,-4,8)],8));}
      var cob=lens(top,bot,RR(R,9,10.5));LY(s,sol,cob,0);var kr=[];var d=1;for(var t=0.08;t<0.95;t+=0.09){var m=lerp(top,bot,t),w=10*Math.sin(t*PI);var c=[[m[0]-w,m[1]],[m[0]+w,m[1]]];if(d<0)c.reverse();A(kr,c);d=-d;}
      var ln=[];for(var c2=-2;c2<=2;c2++){ln.push(quad(top,[lerp(top,bot,0.5)[0]+c2*4.5,lerp(top,bot,0.5)[1]],bot,10));}clipIn(s,[kr].concat(ln),cob,sol.slice(0,-1));
      hk.forEach(function(h){LY(s,sol,lens(h[0],h[h.length-1],4),0);});}
    LY(s,sol,EP(x,hy+3,4,3.5),0);}
  var eave=RP(4,ey-8,296,ey+2);LY(s,sol,eave,1.4,0);var rafters=[];for(var r=10;r<296;r+=24)rafters.push(RP(r-3,ey+2,r+3,ey+8));rafters.forEach(function(P){LY(s,sol,P,0);});
  var roof=[[4,4],[296,4],[296,ey-8],[4,ey-8]];LY(s,sol,roof,0);clipIn(s,[scallopRows(4,296,6,ey-10,12,5)],roof,sol.slice(0,-1));
  var bg=[];bg.push(planks(4,ey+8,296,196,RR(R,12,14),true));var w=[];bg=bg[0];var d2=[];for(var x2=4;x2<296;x2+=RR(R,12,14))d2.push([[x2,ey+8],[x2,196]]);
  var grain=[];for(var x3=8;x3<296;x3+=13)grain.push(wave(ey+12,190,0,1,30,x3).map(function(p){return [x3+p[1],p[0]];}));
  behind(s,d2,sol);return s;});

S('Cacao pods on a trunk',['Fruit From the Bark','Pods Ripening Red','Chocolate Tree, Raw','Shade-Grown','Ridged and Heavy'],function(R){
  var s=[],sol=[],f=sgn(R),tx=150+f*RR(R,-16,0),tw=RR(R,22,26);
  var pods=[[tx+f*tw,RR(R,70,80),f*0.5],[tx-f*tw,RR(R,110,120),-f*0.4],[tx+f*tw*0.8,RR(R,140,150),f*0.3],[tx-f*tw*0.6,RR(R,50,58),-f*0.6]];
  pods.forEach(function(p,i){var top=[p[0],p[1]],L=RR(R,40,50),a=PI/2+p[2],bot=[top[0]+Math.cos(a)*L,top[1]+Math.sin(a)*L];s.push([[p[0]-(p[0]>tx?4:-4),p[1]-2],top]);pod39(s,sol,R,top,bot,RR(R,12,14),i%2?1.6:0);});
  for(var k=0;k<RI(R,4,6);k++){var fx=tx+RR(R,-tw,tw),fy=RR(R,30,170),F=scallop(fx,fy,3,3,5,0.3);F.pop();LY(s,sol,F,0);}
  var trunk=[[tx-tw,196],[tx-tw*0.9,4],[tx+tw*0.9,4],[tx+tw,196]];LY(s,sol,trunk,0);var bk=[],d=1;for(var x=tx-tw;x<tx+tw;x+=RR(R,4,6)){var c=wave(4,196,0,1.2,RR(R,16,26),R()*6).map(function(p){return [x+p[1],p[0]];});if(d<0)c.reverse();A(bk,c);d=-d;}clipIn(s,[bk],trunk,sol.slice(0,-1));
  for(var l=0;l<RI(R,7,9);l++){var side=l%2?1:-1,ly=RR(R,8,60),b=[tx+side*tw*0.9,ly],e=[b[0]+side*RR(R,50,80),ly+RR(R,10,40)];lf(s,sol,b,e,RR(R,9,12),R()<0.5?2:0,side*40);}
  var bg=[];for(var t=0;t<3;t++){var x2=RR(R,10,290);if(Math.abs(x2-tx)<60)continue;bg.push([[x2-6,196],[x2-5,4]]);bg.push([[x2+6,4],[x2+5,196]]);bg=bg.concat(hatch(RP(x2-5,4,x2,196),2.2,90));}
  for(var k2=0;k2<10;k2++){var px=RR(R,4,296),py=RR(R,8,190);bg.push(lens([px,py],[px+RR(R,-20,20),py+RR(R,14,24)],RR(R,5,7)));}
  bg.push(rows(4,296,6,196,RR(R,6.5,7.5)));behind(s,bg,sol);return s;});

// ---- batch 39 Daily Super Sketch: an interior with no sky (type 1) ----
// chain of links as one stroke hanging from (x,y0) to y1
function chain39(x,y0,y1){var p=[],i=0;for(var y=y0;y<y1;y+=7,i++){A(p,arc(x,y+4,i%2?1.6:3.2,4.6,-PI/2,1.5*PI));}return p;}
// big bell profile: shoulder at top t, lip at b
function bell39(cx,t,b,w0,w1){var h=b-t;return arc(cx,t,w0,10,PI,TAU).concat(quad([cx+w0,t],[cx+w0+3,t+h*0.55],[cx+w1,b-7],12).slice(1)).concat([[cx+w1+6,b],[cx-w1-6,b],[cx-w1,b-7]]).concat(quad([cx-w1,b-7],[cx-w0-3,t+h*0.55],[cx-w0,t],12).slice(1,-1));}
MASTER={name:'Bell foundry casting floor',titles:['Tenor Bell, New Cast','Pour at First Light','Bronze for the Tower','Hoisted From the Pit','Cope, Core and Crucible','Tuned Before It Leaves'],build:function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,148,154),by=RR(R,20,24);
  // front: hand bells on a low bench
  var hx=150+f*RR(R,108,118),hb=RR(R,186,190);
  for(var i=0;i<3;i++){var x=hx-f*i*20,w=8-i*0.8,h=15-i*1.5,P=bellP(x,hb-6,h,w*0.45,w,1.5);LY(s,sol,rrect(x-2,hb-6-h-7,x+2,hb-6-h,1.5),0);LY(s,sol,P,0);clipIn(s,[hatch(P,1.1,f*70)],RP(x+f*w*0.2,hb-30,x+f*(w+3),hb),sol.slice(0,-1));}
  
  // tongs and shovel lying on the floor
  var tx=150-f*RR(R,110,122);LY(s,sol,[[tx,192],[tx+f*70,174],[tx+f*72,177],[tx+f*3,195]],0);LY(s,sol,[[tx+f*6,176],[tx+f*74,190],[tx+f*72,193],[tx+f*4,180]],0);
  var sh=150+f*RR(R,-10,10),sb=EP(sh+f*30,188,14,5);LY(s,sol,sb,1.2,f*20);LY(s,sol,tube([[sh+f*18,186],[sh-f*40,172]],function(){return 1.4;}).P,0);
  // moulding-sand heap
  var sx=150-f*RR(R,60,74),heap=[[sx-34,190]].concat(quad([sx-34,190],[sx-10,166],[sx+30,176],10).slice(1)).concat([[sx+40,190]]);LY(s,sol,heap,0);clipIn(s,[waterS(R,sx-40,sx+40,174,190,3,0.6)],heap,sol.slice(0,-1));
  // crucible pouring into the mould on the right
  var mx=150+f*RR(R,62,74),mr=RR(R,34,38),mt=fy+6-mr*1.15;
  var cup=[[mx-7,mt-10],[mx+7,mt-10],[mx+4,mt+2],[mx-4,mt+2]];
  var cr=[mx-f*16,mt-46],crP=rot([[cr[0]-14,cr[1]-14],[cr[0]+14,cr[1]-14],[cr[0]+11,cr[1]+12],[cr[0]-11,cr[1]+12]],cr[0],cr[1],f*0.55);
  var lip=[cr[0]+f*14,cr[1]+2],stream=[];for(var y=lip[1];y<mt-10;y+=3)stream.push([mx+(lip[0]-mx)*(1-(y-lip[1])/(mt-10-lip[1]))+Math.sin(y)*0.8,y]);
  LY(s,sol,tube(stream,function(){return 1.6;}).P,0);
  var se=[cr[0]+f*40,cr[1]-50],shank=tube([[cr[0]-f*2,cr[1]-14],se],function(){return 2;}).P,tH=RP(se[0]-12,se[1]-1.6,se[0]+12,se[1]+1.6);
  LY(s,sol,crP,0);clipIn(s,[hatch(crP,1.4,f*20)],crP,sol.slice(0,-1));LY(s,sol,tH,0);LY(s,sol,shank,0);
  LY(s,sol,cup,1.2,0);
  var mould=[[mx-mr,fy+8]].concat(arc(mx,fy+8,mr,mr*1.15,PI,TAU).slice(1));
  LY(s,sol,mould,0);clipIn(s,[rows(mx-mr,mx+mr,mt+8,fy+8,RR(R,4.5,5.5)),hatch(RP(mx+f*mr*0.35,mt,mx+f*mr,fy+8),1.5,f*75)],mould,sol.slice(0,-1));
  [mt+16,mt+30].forEach(function(y){behind(s,[[[mx-mr,y],[mx+mr,y]]],sol.slice(0,-1));});
  var pit=EP(mx,fy+10,mr+18,8);LY(s,sol,pit,0);clipIn(s,[hatch(pit,1.4,0)],pit,sol.slice(0,-1));
  // the new bell hanging from the chain hoist
  var bx=150-f*RR(R,34,46),bt=RR(R,66,70),bb=bt+RR(R,62,66),w0=RR(R,20,22),w1=RR(R,44,47);
  var mouth=arc(bx,bb,w1+6,7,0,PI);var mP=mouth.concat([[bx-w1-6,bb]]);LY(s,sol,mP,0);clipIn(s,[hatch(mP,1.2,0)],mP,sol.slice(0,-1));
  var bell=bell39(bx,bt,bb,w0,w1);LY(s,sol,bell,0);
  var ib=bt+(bb-bt)*0.2,bands=[[ib,ib+6],[bb-18,bb-15],[bb-11,bb-8]];var bl=[];bands.forEach(function(b){bl.push([[bx-w1-10,b[0]],[bx+w1+10,b[0]]]);bl.push([[bx-w1-10,b[1]],[bx+w1+10,b[1]]]);});
  bl.push(zz(bx-w1,bx+w1,ib,ib+6,3));clipIn(s,bl,bell,sol.slice(0,-1));
  clipIn(s,[hatch(bell,RR(R,1.5,1.8),f*80)],RP(bx+f*w0*0.25,bt-12,bx+f*(w1+8),bb),sol.slice(0,-1));
  var crown=[];for(var c=-1;c<=1;c++)crown.push(arc(bx+c*7,bt-10,4,6,PI,TAU));A(s,crown);LY(s,sol,RP(bx-12,bt-10,bx+12,bt-6),0);
  var hook=[[bx,bt-16]].concat(arc(bx,bt-20,4,4,PI/2,TAU+PI*0.1));s.push(hook);
  LS(s,sol,chain39(bx,by+18,bt-23));LY(s,sol,RP(bx-7,by+8,bx+7,by+18),1.3,90);
  // gantry beam across the top
  var beam=RP(4,by-6,296,by+6);LY(s,sol,beam,0);clipIn(s,[rows(4,296,by-3,by+4,2.4)],beam,sol.slice(0,-1));
  LY(s,sol,RP(4,by+6,296,by+10),0);
  // furnace at the back, opposite side from the bell
  var fx=150+f*RR(R,92,102),fw=RR(R,36,40),fh=RR(R,64,70),ft=fy-fh;
  var mo=archP(fx,fy-4,14,16),moP=mo;LY(s,sol,moP,0);clipIn(s,[hatch(moP,1.2,0),hatch(moP,2.2,90)],moP,sol.slice(0,-1));
  var fur=[[fx-fw,fy],[fx-fw,ft+16]].concat(arc(fx,ft+16,fw,18,PI,TAU).slice(1)).concat([[fx+fw,fy]]);
  var chim=RP(fx-10,by+10,fx+10,ft);LY(s,sol,chim,0);clipIn(s,[hatch(chim,3,90)],chim,sol.slice(0,-1));
  LY(s,sol,fur,0);clipIn(s,[rows(fx-fw,fx+fw,ft+4,fy,5)],fur,sol.slice(0,-1));
  // back wall: bricks, two tall arched windows, roof trusses above the beam
  var bg=[],wins=[];[150-f*RR(R,88,100),150+f*RR(R,6,16)].forEach(function(wx){var W=archP(wx,fy-36,16,42);wins.push(W);bg.push(poly(W));bg.push([[wx,fy-36],[wx,fy-36-58]]);for(var k=1;k<4;k++)bg.push([[wx-16,fy-36-k*14],[wx+16,fy-36-k*14]]);bg.push(RP(wx-20,fy-38,wx+20,fy-34).concat([[wx-20,fy-38]]));});
  var wall=[];wall.push(brickS(4,by+10,296,fy-2,RR(R,30,34),RR(R,11,12.5)));wall.forEach(function(st){behind(bg,[st],wins);});
  bg.push([[4,fy],[296,fy]]);bg.push([[4,fy-2],[296,fy-2]]);
  var tr=[];for(var t=0;t<3;t++){var x0=4+t*98,x1=x0+98;tr.push([[x0,by-6],[(x0+x1)/2,4],[x1,by-6]]);tr.push([[(x0+x1)/2,4],[(x0+x1)/2,by-6]]);}bg=bg.concat(tr);bg.push(rows(4,296,6,by-8,RR(R,5,6)));
  furrows(bg,R,fy,RI(R,12,14));var d=1,lp=[];for(var y2=fy+4,gg=3;y2<196;gg*=1.18,y2+=gg){if(d>0)lp.push([4,y2],[296,y2]);else lp.push([296,y2],[4,y2]);d=-d;}bg.push(lp);
  behind(s,bg,sol);
  return s;}};
NOTES39="Batch 39 (Dec 19). Review of Dec 17-18 plays: strongest were the Schooner deck Super Sketch (busy, but it held its 20 minutes), clipper ship, Victorian conservatory, anhinga, dodgem cars, brewer's dray, sandcastle, galago, canal lock gates. Weak: tepui and rock pool muddled, okra and tuning fork sparse, sugar bowl and snorkel mask spoiled by connectors, halibut lost under the water rows, centipede and bladderwrack too abstract. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; no side-on walking quadrupeds; join small marks into one stroke; spirals not hatched rings; keep small subjects big; hatch curved shapes with behind(hatch(P)). New: never give zz/comb a zero step (infinite loop); don't layer wallT over a brick wall; animals in water must be big or they vanish in the wave rows. Daily Super Sketch: Bell foundry casting floor, an interior with no sky (type 1); previous two were Sunflower head with a bumblebee (type 2) and Schooner deck from the masthead (type 3).";

return {number:39,startedOn:"2026-12-19",notes:NOTES39,master:MASTER||undefined,subjects:SUBJ};
})();
