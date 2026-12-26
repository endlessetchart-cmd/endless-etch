// Endless Etch — batch 46. 48 subjects for 2026-12-26 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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
var NOTES46="Batch 46 (Dec 26). Review of Dec 24-25 plays: the Christmas market from above Super Sketch filled its 20 minutes cleanly, stalls and roofs readable; strongest regulars were butter cross, pocket compass, kransekake, net loft, kentia palm, moped outside a café, fire irons, marzipan fruits. Weak: sea squirts and chiton read as boxes and plates, blenny and water boatman lost in full-frame rows, hay tedder and black grouse muddled, musical saw sparse, kittiwake ledges cluttered. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); keep subjects big; no side-on walking quadrupeds; spirals not hatched rings; tiny closed shapes are slow; one zz zigzag beats many hatch lines; anything drawn in front of many solids (a stair across houses) shatters them all into pieces, so draw it behind instead; clipped brickS on many small walls is slow, use one zz band; search history.json by keyword. Daily Super Sketch: Cliff village stacked over a cove (type 5, townscape on a diagonal with sea and sky in one corner, not a row across the middle); previous two were Mossy cascade in a ravine (type 4) and Christmas market from above (type 3).";
// ---- batch 46 chunk A: kitchen, household, instruments ----
S('Apple corer and a bowl of apples',['Windfalls, Sorted','Bramleys for the Oven','Cores Out First','Orchard on the Table','Six Apples, One Tool'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,150,156),cx=150+f*RR(R,10,24),by=ty-46,bw=RR(R,66,74);
  // corer lying in front, and a halved apple with its core taken out
  var c0=[cx-f*126,ty+30],c1=[cx-f*30,ty+18];var hb=lerp(c0,c1,0.36);
  LY(s,sol,strip45(c0,hb,5,5.5),1.4,80);LY(s,sol,strip45(hb,c1,1.8,1.8),0);var ring=EP(c1[0]+f*4,c1[1],4,6);LY(s,sol,ring,0);
  var hx=cx+f*96,hy=ty+20;var half=EP(hx,hy,24,13);var hole=EP(hx,hy,7,4.5);LY(s,sol,hole,0);LS(s,sol,EP(hx,hy,18,9).concat([[hx+18,hy]]));
  clipIn(s,[hatch(half,3.4,f*30)],half,sol.slice());LY(s,sol,half,0);
  var cyl=[[hx-24,hy],[hx-24,hy+5]].concat(arc(hx,hy+5,24,13,PI,0)).concat([[hx+24,hy]]);LY(s,sol,cyl,1.5,90);
  // bowl body in front of the apples
  var bowl=arc(cx,by,bw,RR(R,40,46),0,PI);LY(s,sol,bowl,0);var bands=[];for(var k=1;k<=3;k++)bands.push(arc(cx,by+k*7,bw*(1-k*0.06),12,0.15,PI-0.15));clipIn(s,bands,bowl,sol.slice());shX(s,sol,bowl,cx+f*bw*0.35,cx+f*bw,2.2,f*60);
  var foot=RP(cx-24,by+40,cx+24,ty);LY(s,sol,foot,1.6,90);
  // apples piled above the rim
  var ap=[[-40,-6,19],[0,-10,21],[40,-6,19],[-20,-30,18],[22,-30,18],[0,-50,17]];
  ap.forEach(function(q,i){var x=cx+q[0]*bw/70+RR(R,-3,3),y=by+q[1]+RR(R,-2,2),r=q[2]*RR(R,0.92,1.06);
    var P=blob([[x-r,y],[x-r*0.7,y-r*0.85],[x-r*0.12,y-r*0.7],[x,y-r*0.55],[x+r*0.12,y-r*0.7],[x+r*0.7,y-r*0.85],[x+r,y],[x+r*0.5,y+r*0.9],[x,y+r*0.8],[x-r*0.5,y+r*0.9]],4);
    clipIn(s,[hatch(arc(x,y,r,r,-PI*0.4,PI*0.6).concat(arc(x+f*r*0.2,y,r*0.5,r*0.8,PI*0.6,-PI*0.4)),2.2,f*(30+i*12))],P,sol.slice());
    LY(s,sol,P,0);LS(s,sol,[[x,y-r*0.6],[x+RR(R,-3,3)*f,y-r*1.05]]);if(i%2)lf(s,sol,[x+2,y-r*0.95],[x+f*14,y-r*1.25],3.5,0);});
  LY(s,sol,EP(cx,by,bw,11),0);
  onTable(s,R,ty,sol);return s;});

S('Butter stamp and a pat of butter',['Thistle on the Butter','Pressed This Morning','Dairy Window','Mark of the Farm','Cool Slate, Soft Gold'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,148,154),px=150-f*RR(R,40,52),py=ty-16,pr=RR(R,40,46);
  // the pat: a round of butter with a stamped flower on top
  var top=EP(px,py-16,pr,pr*0.36);var mot=[];for(var k=0;k<8;k++){var a=k*PI/4;mot.push(lens([px,py-16],[px+Math.cos(a)*pr*0.75,py-16+Math.sin(a)*pr*0.27],3.4));}
  mot.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,EP(px,py-16,7,3),0);LS(s,sol,EP(px,py-16,pr*0.86,pr*0.31).concat([[px+pr*0.86,py-16]]));LY(s,sol,top,0);
  var side=[[px-pr,py-16],[px-pr,py]].concat(arc(px,py,pr,pr*0.36,PI,0)).concat([[px+pr,py-16]]);LY(s,sol,side,2.2,90);
  dish45(s,sol,px,py+4,pr+20,pr*0.42,5,1.6);
  // the stamp standing on its face: turned handle, round block, carved face
  var sx=150+f*RR(R,62,74),sb=ty-6,sr=RR(R,28,32);
  var kn=EP(sx,sb-112,9,8);LY(s,sol,kn,0);
  var sh=prof45([sx,sb-104],[sx,sb-36],function(u){return 5+3*Math.sin(u*PI)+(u>0.85?4:0);},24);LY(s,sol,sh,0);shX(s,sol,sh,sx+f*2,sx+f*10,1.6,90);
  var blk=[[sx-sr,sb-30],[sx-sr,sb]].concat(arc(sx,sb,sr,sr*0.34,PI,0)).concat([[sx+sr,sb-30]]);LY(s,sol,EP(sx,sb-30,sr,sr*0.34),0);
  var gr=[];for(var y=sb-27;y<sb;y+=3.2)gr.push(arc(sx,y,sr,sr*0.34,0.1,PI-0.1));clipIn(s,gr,blk,sol.slice());LY(s,sol,blk,0);
  // butter paddles with ribbed faces, leaning
  for(var j=0;j<2;j++){var bx=sx+f*(48+j*18),b0=[bx,ty-2],b1=[bx-f*10,ty-62],pad=prof45(b0,b1,function(u){return u<0.6?10:3;},16);var rb=zzA45(b0,lerp(b0,b1,0.55),8,2.4);clipIn(s,[rb],pad,sol.slice());LY(s,sol,pad,0);}
  onTable(s,R,ty,sol);return s;});

S('Spice box with little drawers',['Clove, Mace, Nutmeg','Twelve Small Drawers','The Pantry Shelf','Labels in Pencil','Smell of the East'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,156,160),x0=150-RR(R,62,70),x1=300-x0,y1=ty-2,y0=y1-RR(R,108,116),nr=4,nc=3,dw=(x1-x0-12)/nc,dh=(y1-y0-24)/nr;
  // one drawer pulled out, with cinnamon sticks and star anise inside
  var or=RI(R,1,2),oc=RI(R,0,2),ox=x0+6+oc*dw,oy=y0+16+or*dh;var D=[[ox-6,oy+dh+10],[ox+dw+6,oy+dh+10],[ox+dw+6,oy+dh-4],[ox-6,oy+dh-4]];
  for(var k=0;k<3;k++)LY(s,sol,strip45([ox+6+k*6,oy+dh-6],[ox+dw-8,oy+dh-12-k*3],2.2,2.2),1.1,10);
  LY(s,sol,D,1.4,0);LY(s,sol,EP(ox+dw/2,oy+dh+3,2.6,2.6),0);var sideD=[[ox-6,oy+dh-4],[ox,oy+dh-14],[ox+dw,oy+dh-14],[ox+dw+6,oy+dh-4]];LY(s,sol,sideD,0);
  for(var r=0;r<nr;r++)for(var c=0;c<nc;c++){var dx=x0+6+c*dw,dy=y0+16+r*dh;if(r===or&&c===oc){LY(s,sol,RP(dx+2,dy+2,dx+dw-2,dy+dh-2),1.3,90);continue;}
    LY(s,sol,EP(dx+dw/2,dy+dh*0.62,2.6,2.6),0);LY(s,sol,RP(dx+dw*0.3,dy+dh*0.2,dx+dw*0.7,dy+dh*0.4),0);LS(s,sol,[[dx+dw*0.36,dy+dh*0.3],[dx+dw*0.64,dy+dh*0.3]]);LY(s,sol,RP(dx+2,dy+2,dx+dw-2,dy+dh-2),0);}
  // carved cornice and the case with a shaded side
  var cn=[[x0-8,y0+14],[x0-8,y0+4],[x0-2,y0],[x1+2,y0],[x1+8,y0+4],[x1+8,y0+14]];LY(s,sol,cn,2,0);
  var cr=[[x0+20,y0],[x0+30,y0-10]].concat(arc(150,y0-10,120-x0,12,PI,TAU).filter(function(p,i,a){return true;})).concat([[x1-30,y0-10],[x1-20,y0]]);
  LY(s,sol,RP(x0,y0+14,x1,y1),0);box44(s,sol,x0,y0+14,x1,y1,10,0,0);
  LY(s,sol,[[150-34,y0],[150-20,y0-12]].concat(arc(150,y0-12,20,10,PI,TAU)).concat([[150+34,y0]]),1.6,f*30);
  onTable(s,R,ty,sol);return s;});

S('Sugar tongs and a sugar bowl',['One Lump or Two','Silver Claws','Four O\'Clock Tray','Cubes Stacked High','Tea in the Front Room'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,150,156),cx=150-f*RR(R,36,44),by=ty-46,bw=RR(R,54,60);
  var ux=cx+f*RR(R,112,120),uy=ty-4;LS(s,sol,arc(ux+f*30,uy-26,9,10,f>0?-PI/2:PI/2,f>0?PI/2:1.5*PI));var cup=arc(ux,uy-34,30,30,0,PI);var cb=[];for(var k=1;k<4;k++)cb.push(arc(ux,uy-34+k*2,30-k*0.5,8,0.2,PI-0.2));clipIn(s,[zz(ux-26,ux+26,uy-30,uy-24,4)],cup,sol.slice());shX(s,sol,cup,ux+f*12,ux+f*30,2,f*70);LY(s,sol,cup,0);LY(s,sol,EP(ux,uy-34,30,7),0);LY(s,sol,EP(ux,uy-34,24,5),2,0);dish45(s,sol,ux,uy-2,44,10,4,1.6);
  // tongs lying on the tray in front: two arms from a bow, claw tips
  var tb=[cx+f*60,ty+24],ta=[cx-f*10,ty+30],tc=[cx-f*6,ty+18];
  LY(s,sol,EP(ta[0],ta[1],5,3),0);LY(s,sol,EP(tc[0],tc[1],5,3),0);
  LY(s,sol,prof45(tb,ta,function(u){return 1.5+u*1.8;},16),0);LY(s,sol,prof45(tb,tc,function(u){return 1.5+u*1.8;},16),0);
  var bow=arc(tb[0]+f*6,tb[1]-3,8,8,-PI/2,PI/2);if(f<0)bow=arc(tb[0]-6,tb[1]-3,8,8,PI/2,1.5*PI);LS(s,sol,bow);
  // cubes piled above the rim
  var cs=11;for(var r=0;r<3;r++)for(var c=0;c<4-r;c++){var x=cx-cs*2+c*cs+r*cs/2+RR(R,-1,1),y=by-4-r*(cs-2);var P=RP(x,y-cs,x+cs,y);LY(s,sol,P,(r+c)%2?1.3:0,f*45);}
  // bowl on a foot with two handles, fluted body
  var body=arc(cx,by,bw,36,0,PI);var fl=[],d=1;for(var x=cx-bw+6;x<cx+bw-4;x+=7){var yb=by+Math.sqrt(Math.max(0,1-Math.pow((x-cx)/bw,2)))*34;if(d>0)fl.push([x,by+2],[x,yb]);else fl.push([x,yb],[x,by+2]);d=-d;}
  clipIn(s,[fl],body,sol.slice());LY(s,sol,body,0);LY(s,sol,EP(cx,by,bw,9),0);
  [-1,1].forEach(function(k){LS(s,sol,arc(cx+k*(bw+6),by+12,9,11,k>0?-PI/2:PI/2,k>0?PI/2:1.5*PI));});
  var ft=[[cx-12,by+34],[cx-22,ty],[cx+22,ty],[cx+12,by+34]];LY(s,sol,ft,1.6,90);
  // round tray
  dish45(s,sol,cx+f*30,ty+8,RR(R,132,138),20,5,0);
  onTable(s,R,ty,sol);return s;});

S('Cheese wire and a cheese wheel',['Wedge from the Wheel','Cut on the Counter','Aged Eighteen Months','Wire Through Wax','Market Day Cheddar'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,152,158),cx=150+f*RR(R,-6,8),cy=ty-34,rw=RR(R,92,100),rh=RR(R,30,36),ry=rw*0.3;
  // a cut wedge lying in front
  var wx=cx+f*RR(R,92,104),wy=ty+16;var wt=[[wx-f*30,wy-8],[wx+f*30,wy-16],[wx+f*30,wy-6],[wx-f*30,wy+6]];LY(s,sol,wt,0);
  var holes=[];for(var k=0;k<4;k++){var h=EP(wx+f*RR(R,-18,18),wy-2+RR(R,-3,3),RR(R,2,3),1.6);holes.push(h);LY(s,sol,h,0);}
  clipIn(s,[hatch(wt,4,f*-20)],wt,sol.slice());
  // wire with two toggles stretched across the top
  var w0=[cx-rw-20,cy-ry-24],w1=[cx+rw+20,cy-ry-12];LY(s,sol,RP(w0[0]-12,w0[1]-3,w0[0]+2,w0[1]+3),1.2,0);LY(s,sol,RP(w1[0]-2,w1[1]-3,w1[0]+12,w1[1]+3),1.2,0);
  LS(s,sol,[w0,[cx-f*10,cy-ry+4],w1]);
  // the wheel: top with a notch cut out, rind bands on the side
  var a0=f>0?-0.35:PI-0.6,a1=a0+0.95;var top=[[cx,cy]];var tp=arc(cx,cy,rw,ry,a1,a0+TAU);A(top,tp);LY(s,sol,top,0);
  var ring=arc(cx,cy,rw*0.86,ry*0.86,a1+0.05,a0+TAU-0.05);LS(s,sol,ring);
  var side=[[cx-rw,cy],[cx-rw,cy+rh]].concat(arc(cx,cy+rh,rw,ry,PI,0)).concat([[cx+rw,cy]]);var bb=[];for(var k=1;k<4;k++)bb.push(arc(cx,cy+k*rh/4,rw,ry,0.05,PI-0.05));clipIn(s,bb,side,sol.slice());shX(s,sol,side,cx+f*rw*0.4,cx+f*rw,2,90);LY(s,sol,side,0);
  // board
  var bd=EP(cx,ty+2,rw+30,ry+12);LY(s,sol,bd,0);LY(s,sol,[[cx-rw-30,ty+2],[cx-rw-30,ty+8]].concat(arc(cx,ty+8,rw+30,ry+12,PI,0)).concat([[cx+rw+30,ty+2]]),1.6,90);
  onTable(s,R,ty,sol);return s;});

S('Stoneware crock of sauerkraut',['Weighted and Waiting','Cabbage in Salt','Six Weeks in the Cellar','Brine Over the Stone','Larder, Late Autumn'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,152,158),cx=150-f*RR(R,24,32),w=RR(R,52,58),h=RR(R,96,104),top=ty-h;
  // cabbage beside, layered leaves
  var gx=cx+f*RR(R,100,110),gy=ty-28,gr=RR(R,30,34);
  for(var k=0;k<4;k++){var a=-PI/2+(k-1.5)*0.7,P=blob([[gx,gy+gr*0.2],[gx+Math.cos(a-0.5)*gr,gy+Math.sin(a-0.5)*gr*0.9],[gx+Math.cos(a)*gr*1.1,gy+Math.sin(a)*gr],[gx+Math.cos(a+0.5)*gr,gy+Math.sin(a+0.5)*gr*0.9]],4);LY(s,sol,P,0);LS(s,sol,[[gx,gy+gr*0.2],[gx+Math.cos(a)*gr*0.9,gy+Math.sin(a)*gr*0.8]]);}
  var core=EP(gx,gy,gr,gr*0.9);clipIn(s,[hatch(core,2.6,f*40)],core,sol.slice());LY(s,sol,core,0);
  // knife in front
  knife45(s,sol,[gx-f*60,ty+26],[gx+f*30,ty+20],4,34);
  // crock: lid with a stone weight, ear handles, glaze band at the shoulder
  LY(s,sol,EP(cx,top-12,18,9),2,f*30);var lid=EP(cx,top,w*0.8,7);LY(s,sol,lid,0);LY(s,sol,[[cx-w*0.8,top],[cx-w*0.8,top+4]].concat(arc(cx,top+4,w*0.8,7,PI,0)).concat([[cx+w*0.8,top]]),0);
  [-1,1].forEach(function(k){LY(s,sol,[[cx+k*w,top+18],[cx+k*(w+10),top+16],[cx+k*(w+10),top+30],[cx+k*w,top+30]],1.2,0);});
  var body=[[cx-w*0.84,top+2],[cx-w,top+20],[cx-w*0.96,ty-6],[cx-w*0.8,ty],[cx+w*0.8,ty],[cx+w*0.96,ty-6],[cx+w,top+20],[cx+w*0.84,top+2]];
  var bnd=[];A(bnd,[[[cx-w,top+34],[cx+w,top+34]],[[cx-w,top+46],[cx+w,top+46]]]);bnd.push(zz(cx-w,cx+w,top+34,top+46,5));bnd.push(arc(cx,top+60,w*0.4,4,0,PI));
  clipIn(s,bnd,body,sol.slice());shX(s,sol,body,cx+f*w*0.4,cx+f*w,2.2,f*80);LY(s,sol,body,0);
  onTable(s,R,ty,sol);return s;});

S('Pastry jagger and a lattice pie',['Crimped and Crossed','Blackberry Lattice','Out of the Oven','Weave Before Baking','Sunday Pudding'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,150,156),cx=150-f*RR(R,14,22),cy=ty-26,rx=RR(R,88,96),ry=RR(R,30,34);
  // the jagger lying in front: handle and crimping wheel
  var j0=[cx+f*60,ty+30],j1=[cx+f*140,ty+18];var jh=strip45(j0,j1,3.5,4);var wh=scallop(j0[0]-f*6,j0[1],10,10,12,0.12);wh.pop();LY(s,sol,EP(j0[0]-f*6,j0[1],3,3),0);LY(s,sol,wh,0);LY(s,sol,jh,1.3,-10);
  // lattice strips clipped to the filling, fluted crust rim
  var inner=EP(cx,cy,rx*0.86,ry*0.82);var g=RR(R,18,20),solL=[];
  [28,-28].forEach(function(dg){var a=dg*PI/180,u=[Math.cos(a),Math.sin(a)],n=[-u[1],u[0]];for(var k=-6;k<=6;k++){var c=[cx+n[0]*k*g,cy+n[1]*k*g];var P=strip45([c[0]-u[0]*110,c[1]-u[1]*110],[c[0]+u[0]*110,c[1]+u[1]*110],3,3);clipIn(s,[OP(P)],inner,sol.concat(solL));solL.push(P);}});
  clipIn(s,[hatch(inner,3.4,90)],inner,sol.concat(solL));
  var rim=scallop(cx,cy,rx,ry,RI(R,26,30),0.06);rim.pop();LY(s,sol,EP(cx,cy,rx*0.86,ry*0.82),0);LY(s,sol,rim,0);
  var dish=[[cx-rx,cy],[cx-rx+6,cy+16]].concat(arc(cx,cy+16,rx-6,ry-4,PI,0)).concat([[cx+rx,cy]]);LY(s,sol,dish,1.8,90);
  // a sprig of berries beside
  var bx=cx-f*(rx+20),by=ty-6;for(var k=0;k<5;k++)ballS45(s,sol,bx+f*k*7-RR(R,0,4),by-k%2*7,5,2);lf(s,sol,[bx,by-6],[bx-f*20,by-20],5,0);
  onTable(s,R,ty,sol);return s;});

S('Armoire with open doors',['Lavender in the Linen','Both Doors Wide','Grandmother\'s Wardrobe','Sheets Folded in Thirds','Walnut and Brass'],function(R){
  var s=[],sol=[],f=f46(R),fy=RR(R,180,186),cx=150+f*RR(R,-6,6),w=RR(R,52,58),top=RR(R,22,28),bot=fy-10;
  // doors swung open, panelled, seen in perspective
  [-1,1].forEach(function(k){var hx=cx+k*w,ex=hx+k*RR(R,50,58),D=[[hx,top+14],[ex,top+22],[ex,bot+4],[hx,bot]];var P1=[[hx+k*8,top+22],[ex-k*8,top+28],[ex-k*8,top+86],[hx+k*8,top+84]],P2=[[hx+k*8,top+96],[ex-k*8,top+98],[ex-k*8,bot-6],[hx+k*8,bot-10]];
    LY(s,sol,P1,0);LY(s,sol,P2,0);var inn=[[hx+k*14,top+30],[ex-k*14,top+34],[ex-k*14,top+78],[hx+k*14,top+76]];LY(s,sol,inn,1.6,k*60);LY(s,sol,D,0);});
  // inside: shelves of folded linen, a hat box, a drawer below
  var sh=[top+56,top+92];var ix0=cx-w+6,ix1=cx+w-6;
  sh.forEach(function(y,j){var x=ix0+4;while(x<ix1-20){var sw=RR(R,26,34),hh=RR(R,18,26);var st=RP(x,y-hh,x+sw,y);LY(s,sol,st,0);var fd=[];for(var yy=y-hh+5;yy<y;yy+=5)fd.push([[x,yy],[x+sw,yy]]);clipIn(s,fd,st,sol.slice());x+=sw+RR(R,4,8);}LY(s,sol,RP(ix0,y,ix1,y+4),0);});
  var hb=[[cx-22,top+26],[cx-22,top+44]].concat(arc(cx,top+44,22,6,PI,0)).concat([[cx+22,top+26]]);LY(s,sol,EP(cx,top+26,22,6),0);LY(s,sol,hb,2,90);
  LY(s,sol,EP(cx,bot-18,3,3),0);LY(s,sol,RP(ix0,bot-30,ix1,bot-6),0);
  var back=RP(ix0,top+18,ix1,bot-30);clipIn(s,[hatch(back,2.4,90)],back,sol.slice());LY(s,sol,back,0);
  // carcass, cornice, bun feet
  LY(s,sol,RP(cx-w,top+14,cx+w,bot),0);LY(s,sol,[[cx-w-8,top+14],[cx-w-8,top+4],[cx-w-2,top],[cx+w+2,top],[cx+w+8,top+4],[cx+w+8,top+14]],1.8,0);
  LY(s,sol,[[cx-w*0.5,top],[cx-w*0.3,top-12],[cx+w*0.3,top-12],[cx+w*0.5,top]],1.6,f*40);
  [-1,1].forEach(function(k){LY(s,sol,EP(cx+k*(w-8),fy-4,8,5),1.2,0);});
  room46(s,sol,R,fy);return s;});

S('Inglenook fireplace',['Settle by the Fire','Under the Oak Beam','Longest Night','Kettle on the Crane','Room for Two Inside'],function(R){
  var s=[],sol=[],f=f46(R),fy=RR(R,182,188),x0=RR(R,30,40),x1=300-x0,by=RR(R,58,66);
  // fire: basket, logs, flames
  var cx=150+f*RR(R,-10,10),gy=fy-14;
  for(var k=0;k<5;k++){var fx=cx-30+k*15,fh=RR(R,26,44);LY(s,sol,[[fx-8,gy-10],[fx-4,gy-fh*0.6],[fx,gy-fh],[fx+3,gy-fh*0.55],[fx+8,gy-10]],0);}
  for(var k=0;k<3;k++){var L=strip45([cx-44+k*6,gy-6-k*5],[cx+44-k*6,gy-10+k*2],4,4);LY(s,sol,L,1.6,10);}
  var bk=RP(cx-50,gy-6,cx+50,gy+4);LY(s,sol,bk,0);s.push(zz(cx-48,cx+48,gy-6,gy+4,5));LY(s,sol,RP(cx-50,gy+4,cx-44,fy),0);LY(s,sol,RP(cx+44,gy+4,cx+50,fy),0);
  // crane and kettle hanging from the side wall
  var kx=cx+f*62,ky=gy-58;LY(s,sol,[[kx-12,ky+20],[kx-14,ky+2],[kx-6,ky-4],[kx+6,ky-4],[kx+14,ky+2],[kx+12,ky+20]],2,f*30);LY(s,sol,[[kx+f*12,ky+4],[kx+f*24,ky-4],[kx+f*26,ky]],0);LS(s,sol,arc(kx,ky-4,8,8,PI,TAU));
  var ax=x0+(f>0?x1-x0-24:24);LS(s,sol,[[kx,ky-12],[kx,by+40],[ax,by+40]]);LS(s,sol,[[ax,by+40],[(ax+kx)/2,by+54]]);
  // settles on both sides: high backs of planks
  [[x0+4,x0+40],[x1-40,x1-4]].forEach(function(q){var P=RP(q[0],by+20,q[1],fy);LY(s,sol,RP(q[0]-2,fy-40,q[1]+2,fy-34),0);var pl=[];for(var x=q[0]+6;x<q[1];x+=6)pl.push([[x,by+20],[x,fy-40]]);clipIn(s,pl,P,sol.slice());LY(s,sol,P,0);});
  // oak beam lintel, adzed
  var beam=RP(x0-10,by,x1+10,by+18);var bs=[];for(var k=0;k<4;k++)bs.push(wave(x0-8,x1+8,by+4+k*4,0.8,RR(R,30,50),R()*6));clipIn(s,bs,beam,sol.slice());LY(s,sol,beam,0);
  // inside the recess: soot-dark brick back wall; outside: plaster wall with a shelf of plates
  var rec=RP(x0,by+18,x1,fy);var br=[brickS(x0,by+18,x1,fy,16,7)];clipIn(s,br,rec,sol.slice());LY(s,sol,rec,0);
  for(var k=0;k<5;k++){var px=40+k*55;if(Math.abs(px-150)<200)LY(s,sol,EP(px,by-14,9,9),0);}LY(s,sol,RP(14,by-6,286,by-2),0);
  var t=[];floorS(t,R,fy,12);t.push(rows(4,296,8,by-28,RR(R,9,11)));behind(s,t,sol);return s;});

S('Valve radio on a sideboard',['Evening News, 1938','Warming Up','Hilversum to Luxembourg','Sunburst Grille','Fireside Wireless'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,154,160),cx=150+f*RR(R,-14,0),w=RR(R,62,68),h=RR(R,110,118),b=ty-2;
  // knobs and tuning dial at the bottom
  [-36,0,36].forEach(function(dx,i){var kx=cx+dx,ky=b-18;LY(s,sol,EP(kx,ky,i===1?6:8,i===1?6:8),i===1?0:1.4,45);});
  var dial=RP(cx-44,b-46,cx+44,b-30);var sc=[ticks46(cx,b-20,18,22,PI*1.15,PI*1.85,20)];LY(s,sol,[[cx-30,b-34],[cx-30,b-44]],0);clipIn(s,[zz(cx-42,cx+42,b-46,b-41,3)],dial,sol.slice());LY(s,sol,dial,0);
  // speaker grille with sunburst fretwork over cloth
  var gc=[cx,b-58],gr=RR(R,36,40);var gP=[[cx-gr,b-52]].concat(arc(cx,b-60,gr,gr*1.05,PI,TAU)).concat([[cx+gr,b-52]]);
  var rays=[];for(var k=0;k<9;k++){var a=PI+k*PI/8;rays.push(strip45(gc,[gc[0]+Math.cos(a)*gr*1.1,gc[1]+Math.sin(a)*gr*1.1],1.4,3.6));}
  rays.forEach(function(P){clipIn(s,[OP(P)],gP,sol.slice());sol.push(P);});clipIn(s,[hatch(gP,2,45),hatch(gP,2,-45)],gP,sol.slice());LY(s,sol,gP,0);
  // cabinet: arched top, veneer stripes, plinth
  var cab=[[cx-w,b],[cx-w,b-h+w]].concat(arc(cx,b-h+w,w,w,PI,TAU)).concat([[cx+w,b]]);LY(s,sol,[[cx-w+8,b],[cx-w+8,b-h+w]].concat(arc(cx,b-h+w,w-8,w-8,PI,TAU)).concat([[cx+w-8,b]]),0);
  var vn=[];for(var k=0;k<3;k++)vn.push(arc(cx,b-h+w,w-12-k*4,w-12-k*4,PI*1.1,PI*1.9));clipIn(s,vn,cab,sol.slice());shX(s,sol,cab,cx+f*(w-8),cx+f*w,1.4,90);LY(s,sol,cab,0);
  LY(s,sol,RP(cx-w-6,b,cx+w+6,b+4),1.4,0);
  // a doily and a framed photo beside it
  var px=cx-f*(w+46);LY(s,sol,RP(px-18,ty-58,px+18,ty-6),0);LY(s,sol,RP(px-12,ty-52,px+12,ty-12),2,f*40);LS(s,sol,[[px,ty-6],[px-f*8,ty]]);
  onTable(s,R,ty,sol);return s;});

S('Barograph on a shelf',['Pressure Falling','A Week of Weather','Ink on the Drum','Storm Coming In','Glass Case, Brass Works'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,152,158),cx=150,w=RR(R,104,112),b=ty-14,gt=b-RR(R,78,86);
  // drum with chart and trace
  var dx=cx+f*36,dr=RR(R,26,30),dt=gt+16,dbm=b-6;var drum=RP(dx-dr,dt,dx+dr,dbm);var gl=[];for(var y=dt+6;y<dbm-2;y+=6)gl.push([[dx-dr,y],[dx+dr,y]]);
  var tr=[];for(var x=dx-dr;x<=dx+dr;x+=2)tr.push([x,dt+22+Math.sin(x/7)*5+Math.sin(x/3.1)*2]);gl.push(tr);for(var x=dx-dr+8;x<dx+dr;x+=10)gl.push([[x,dt],[x,dbm]]);
  LY(s,sol,EP(dx,dt,dr,4),0);clipIn(s,gl,drum,sol.slice());LY(s,sol,drum,0);
  // pen arm from the capsule stack
  var sx=cx-f*36;var arm=strip45([sx,dt+30],[dx-f*dr+f*2,dt+22],1,1);LY(s,sol,arm,0);LY(s,sol,RP(sx-3,dt+24,sx+3,b-36),0);
  for(var k=0;k<6;k++){var cy=b-34+k*5;LY(s,sol,EP(sx,cy,20,2.4),0);}LY(s,sol,RP(sx-24,b-6,sx+24,b-2),1.2,0);
  // glass case: frame and reflections
  var cs=RP(cx-w,gt,cx+w,b);LS(s,sol,[[cx-w+14,gt+8],[cx-w+30,gt+8],[cx-w+14,b-10]]);LS(s,sol,[[cx+w-20,gt+6],[cx+w-12,gt+6],[cx+w-30,b-8]]);LY(s,sol,cs,0);LY(s,sol,RP(cx-w-4,gt-6,cx+w+4,gt),1.4,0);
  var base=RP(cx-w-6,b,cx+w+6,ty);LY(s,sol,EP(cx,b+7,4,2),0);LY(s,sol,RP(cx-30,b+3,cx+30,ty-3),0);clipIn(s,[hatch(base,2.2,f*20)],base,sol.slice());LY(s,sol,base,0);
  // shelf brackets
  [-1,1].forEach(function(k){LY(s,sol,[[150+k*120,ty+8],[150+k*120,ty+30],[150+k*104,ty+8]],0);});
  onTable(s,R,ty,sol);return s;});

S('Morse key and sounder',['Dot Dash Dash','Station Office','Brass Lever, Ebony Knob','Clicks on the Wire','Night Operator'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,154,160),kx=150-f*RR(R,40,48),sx=150+f*RR(R,64,72);
  // key: knob, lever on a pivot, spring and contact, on a wooden base
  var kb=ty-8,kn=[kx-f*48,kb-32];LY(s,sol,EP(kn[0],kn[1]-4,13,5),0);LY(s,sol,[[kn[0]-13,kn[1]-4],[kn[0]-13,kn[1]+4]].concat(arc(kn[0],kn[1]+4,13,5,PI,0)).concat([[kn[0]+13,kn[1]-4]]),1.6,90);LY(s,sol,RP(kn[0]-3,kn[1]+6,kn[0]+3,kb-24),0);
  var lev=strip45([kn[0],kb-26],[kx+f*50,kb-30],3,2);LY(s,sol,lev,1.4,0);
  LY(s,sol,EP(kx+f*6,kb-28,7,7),0);LY(s,sol,RP(kx+f*6-6,kb-24,kx+f*6+6,kb-12),1.2,90);
  var sp=[];for(var y=kb-24;y<kb-12;y+=2)sp.push([kx+f*32-3,y],[kx+f*32+3,y+1]);LS(s,sol,sp);
  [kx-f*20,kx+f*44].forEach(function(x){LY(s,sol,RP(x-4,kb-24,x+4,kb-12),0);LY(s,sol,EP(x,kb-25,5,2),0);});
  var bs=RP(kx-70,kb-12,kx+70,kb);LY(s,sol,bs,0);LY(s,sol,[[kx-70,kb-12],[kx-62,kb-18],[kx+78,kb-18],[kx+70,kb-12]],0);LY(s,sol,[[kx+70,kb-12],[kx+78,kb-18],[kx+78,kb-6],[kx+70,kb]],1.4,90);
  // sounder: two coils under a hinged armature bar on posts
  var sb=ty-6;[-14,14].forEach(function(d){LY(s,sol,EP(sx+d,sb-50,10,3),0);var c=RP(sx+d-10,sb-50,sx+d+10,sb-14);clipIn(s,[rows(sx+d-10,sx+d+10,sb-48,sb-16,2)],c,sol.slice());LY(s,sol,c,0);});
  LY(s,sol,strip45([sx-40,sb-60],[sx+34,sb-56],3,3),0);LY(s,sol,RP(sx+30,sb-60,sx+38,sb-14),1.4,90);LY(s,sol,RP(sx-44,sb-74,sx-36,sb-14),1.4,90);LY(s,sol,RP(sx-46,sb-80,sx-34,sb-74),0);
  LY(s,sol,RP(sx-56,sb-14,sx+50,sb),2,f*20);
  // wires looping between them
  LS(s,sol,curve([[kx+f*60,kb-6],[150,ty+18],[sx-f*40,sb-4]],10));LS(s,sol,curve([[kx+f*66,kb-4],[150+f*20,ty+28],[sx-f*48,sb-2]],10));
  onTable(s,R,ty,sol);return s;});

S('Nyckelharpa on a chair',['Keys Under the Strings','Uppland Evening','Sixteen Strings','Waiting for the Polska','Rosin and Spruce'],function(R){
  var s=[],sol=[],f=f46(R),fy=RR(R,182,188),a=RR(R,-0.5,-0.42)*f;
  // instrument laid diagonally across a chair seat, body low, neck rising
  var p0=[150-f*90,fy-62],p1=[150+f*110,fy-150];
  var dir=[p1[0]-p0[0],p1[1]-p0[1]],L=Math.hypot(dir[0],dir[1]),u=[dir[0]/L,dir[1]/L],n=[-u[1],u[0]];
  function P(t,o){return [p0[0]+u[0]*L*t+n[0]*o,p0[1]+u[1]*L*t+n[1]*o];}
  var body=prof45(p0,P(0.52,0),function(t){return 6+30*Math.pow(Math.sin(Math.min(1,t*1.1)*PI*0.95),0.6)-(t>0.35&&t<0.6?8:0);},40);
  var neck=prof45(P(0.5,0),P(0.9,0),function(t){return 13-t*3;},12),head=prof45(P(0.88,0),p1,function(t){return 10+t*2;},10);
  // keys: a row of tangents across the neck, each a little block
  for(var k=0;k<12;k++){var c=P(0.52+k*0.03,0);LY(s,sol,strip45([c[0]+n[0]*-16,c[1]+n[1]*-16],[c[0]+n[0]*-6,c[1]+n[1]*-6],1.3,1.3),0);}
  // strings, bridge, sound holes
  for(var k=-2;k<=2;k++)LS(s,sol,[P(0.06,k*3),P(0.95,k*2)]);LY(s,sol,strip45(P(0.25,-14),P(0.25,14),1.6,1.6),0);
  [P(0.32,-14),P(0.32,14)].forEach(function(c){LY(s,sol,EP(c[0],c[1],4,2.2),0);});
  for(var k=0;k<6;k++){var c=P(0.9+k*0.016,k%2?9:-9);LY(s,sol,EP(c[0],c[1],2.6,2.6),0);}
  LY(s,sol,head,0);LY(s,sol,neck,0);shX(s,sol,body,Math.min(p0[0],p1[0]),Math.max(p0[0],p1[0]),RR(R,4,5),f*-50);LY(s,sol,body,0);
  // bow lying across
  var b0=[150-f*120,fy-36],b1=[150+f*60,fy-112];LY(s,sol,strip45(b0,b1,1.2,1.2),0);LS(s,sol,[[b0[0]+f*4,b0[1]+6],[b1[0]+f*4,b1[1]+6]]);LY(s,sol,RP(b0[0]-4,b0[1]-2,b0[0]+6,b0[1]+8),1.2,0);
  // ladder-back chair
  var cx=150,sy=fy-60;LY(s,sol,[[cx-60,sy],[cx-56,sy-8],[cx+56,sy-8],[cx+60,sy]],0);LY(s,sol,RP(cx-60,sy,cx+60,sy+6),1.4,0);
  [-56,52].forEach(function(d){LY(s,sol,RP(cx+d,sy+6,cx+d+5,fy),1.2,90);});LY(s,sol,RP(cx-56,fy-24,cx+56,fy-21),0);
  [-50,46].forEach(function(d){LY(s,sol,RP(cx+d,sy-110,cx+d+5,sy-8),1.2,90);});for(var k=0;k<3;k++)LY(s,sol,[[cx-46,sy-100+k*28],[cx,sy-104+k*28],[cx+46,sy-100+k*28],[cx+46,sy-92+k*28],[cx,sy-96+k*28],[cx-46,sy-92+k*28]],0);
  room46(s,sol,R,fy);return s;});

S('Rebec and bow',['Three Strings, Pear Body','Before the Viol','Minstrel\'s Fiddle','Carved from One Block','Gallery Music'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,156,160),ang=RR(R,0.1,0.2)*f;
  var p0=[150-f*14,ty-8],p1=[150+f*24,ty-150];
  var body=prof45(p0,lerp(p0,p1,0.62),function(t){return t<0.05?18:32*Math.sin(Math.min(1,0.25+t*0.9)*PI*0.9)+6-t*6;},40);
  var neck=prof45(lerp(p0,p1,0.6),lerp(p0,p1,0.86),function(t){return 7-t*1.5;},10);
  var box=prof45(lerp(p0,p1,0.84),p1,function(t){return 8;},6);
  var hd=lerp(p0,p1,1.04);LY(s,sol,EP(hd[0],hd[1],7,9),1.4,f*30);
  [0.88,0.93,0.97].forEach(function(t,i){var c=lerp(p0,p1,t);LY(s,sol,strip45([c[0]-12,c[1]],[c[0]+12,c[1]+1],1.6,1.6),0);});
  for(var k=-1;k<=1;k++){var a=lerp(p0,p1,0.05),b=lerp(p0,p1,0.9);LS(s,sol,[[a[0]+k*4,a[1]],[b[0]+k*2,b[1]]]);}
  var br=lerp(p0,p1,0.24);LY(s,sol,strip45([br[0]-12,br[1]],[br[0]+12,br[1]],1.8,1.8),0);
  var rose=lerp(p0,p1,0.47);LY(s,sol,EP(rose[0],rose[1],7,7),0);s.push(spiral(rose[0],rose[1],0.6,5.5,3,0));
  [-1,1].forEach(function(k){var c=lerp(p0,p1,0.33);LS(s,sol,[[c[0]+k*14,c[1]-6],[c[0]+k*18,c[1]+2],[c[0]+k*14,c[1]+8]]);});
  LY(s,sol,box,1.6,90);LY(s,sol,neck,0);shX(s,sol,body,150+f*6,150+f*40,2.2,f*-60);LY(s,sol,body,0);
  // bow with a curved stick lying in front
  var bw=curve([[150-f*124,ty+24],[150-f*30,ty+8],[150+f*80,ty+18]],10);LS(s,sol,bw);LS(s,sol,[[150-f*120,ty+28],[150+f*76,ty+22]]);LY(s,sol,RP(150-f*128-4,ty+20,150-f*128+6,ty+32),1.2,0);
  // velvet cloth under, folds
  var cl=[[24,ty+2],[60,ty-8],[240,ty-10],[284,ty+4],[270,ty+36],[30,ty+38]];var fl=[];for(var k=0;k<5;k++)fl.push(curve([[30+k*55,ty+36],[40+k*55,ty+10],[56+k*55,ty-6]],6));clipIn(s,fl,cl,sol.slice());LY(s,sol,cl,0);
  onTable(s,R,ty,sol);return s;});

S('Psaltery on a cloth',['Bowed in a Triangle','Twenty-Five Pins','Plucked Like Rain','Spruce Soundboard','The Little Harp Box'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,156,160),bx=150-f*110,tx=150+f*86,b=ty-4,tp=RR(R,30,38);
  // triangle board lying on the table seen at a slight angle
  var T=[[bx,b],[tx,b],[bx+f*20,tp]];
  var pins=[],n=RI(R,18,22);for(var k=0;k<n;k++){var t=(k+0.5)/n,p=lerp([bx+f*20,tp],[tx,b],t);pins.push(p);}
  pins.forEach(function(p,k){var q=[bx+f*(14+k*0.6),p[1]+1];LS(s,sol,[q,p]);LY(s,sol,EP(p[0],p[1],1.6,1.6),0);});
  var rose=[bx+f*58,b-44];LY(s,sol,EP(rose[0],rose[1],12,12),0);var st=[];for(var k=0;k<6;k++){var a=k*PI/3;st.push(lens(rose,[rose[0]+Math.cos(a)*11,rose[1]+Math.sin(a)*11],2.6));}st.forEach(function(P){LY(s,sol,P,0);});
  
  var edge=[[bx,b],[tx,b],[tx,b+7],[bx,b+7]];LY(s,sol,edge,1.6,90);LY(s,sol,T,0);
  // bows crossed in front
  for(var k=0;k<2;k++){var a0=[150+f*(40+k*26),ty+34],a1=[150+f*(130+k*20),ty-34];LS(s,sol,curve([a0,lerp(a0,a1,0.5).map(function(v,i){return i?v-8:v+f*6;}),a1],8));LS(s,sol,[a0,a1]);LY(s,sol,EP(a0[0],a0[1],4,3),0);}
  // patterned cloth under
  var cl=[[14,ty+2],[286,ty-2],[290,ty+40],[10,ty+40]];clipIn(s,[hatch(cl,8,40),hatch(cl,8,-40)],cl,sol.slice());LY(s,sol,cl,0);
  onTable(s,R,ty,sol);return s;});

S('Tanpura against a wall',['The Drone Beneath','Four Strings, Long Neck','Before the Raga','Gourd and Teak','Tuned to Sa'],function(R){
  var s=[],sol=[],f=f46(R),fy=RR(R,178,184),cx=150+f*RR(R,-30,-20),gr=RR(R,44,48),gy=fy-gr+2;
  var top=[cx+f*RR(R,26,32),RR(R,12,16)];var nb=[cx,gy-gr+6];
  // pegs at the top, long neck with frets? (none) and inlay, strings
  for(var k=0;k<4;k++){var c=lerp(nb,top,0.82+k*0.05);LY(s,sol,strip45([c[0]-(k%2?14:-2),c[1]],[c[0]+(k%2?2:14),c[1]],2,1.4),0);}
  var neck=prof45(nb,top,function(t){return 9-t*2;},20);var inl=[];for(var k=0;k<8;k++){var c=lerp(nb,top,0.08+k*0.09);inl.push(EP(c[0],c[1],2.6,4));}
  for(var k=-1.5;k<=1.5;k+=1)LS(s,sol,[[cx+k*3,gy+gr*0.7],[top[0]+k*2,top[1]+18]]);
  inl.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,neck,0);
  // gourd body with bridge and soundboard dots
  var br=[cx,gy+gr*0.35];LY(s,sol,strip45([br[0]-12,br[1]],[br[0]+12,br[1]],2.4,2.4),1,0);
  var tb=EP(cx,gy+4,gr*0.75,gr*0.7);var dots=[];for(var k=0;k<10;k++){var a=k*TAU/10;dots.push(EP(cx+Math.cos(a)*gr*0.55,gy+4+Math.sin(a)*gr*0.5,1.8,1.8));}dots.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,tb,0);
  var g=EP(cx,gy,gr,gr);shX(s,sol,g,cx+f*gr*0.4,cx+f*gr,2.2,f*60);LY(s,sol,g,0);
  // cushion under the gourd, a small drum beside
  var cs=[[cx-gr-20,fy],[cx-gr-14,fy-12],[cx+gr+14,fy-12],[cx+gr+20,fy]];LY(s,sol,cs,0);s.push(zz(cx-gr-12,cx+gr+12,fy-11,fy-1,6));
  var dx=cx+f*112,dr=26;LY(s,sol,EP(dx,fy-48,dr*0.8,7),0);var dr2=[[dx-dr*0.8,fy-48],[dx-dr,fy-20],[dx-dr*0.7,fy],[dx+dr*0.7,fy],[dx+dr,fy-20],[dx+dr*0.8,fy-48]];var la=[];for(var k=0;k<9;k++){var x=dx-dr*0.8+k*dr*0.2;la.push([[x,fy-48],[x+(k%2?6:-6),fy-2]]);}clipIn(s,la,dr2,sol.slice());LY(s,sol,dr2,0);
  // wall with a carpet border on the floor
  room46(s,sol,R,fy);return s;});
// ---- batch 46 chunk B: workshop, machines, vehicles, animals ----
S('Shawm on a music stand',['Loud Enough for Outdoors','Reed and Bell','Town Waits','Double Reed, Wide Bell','Before the Procession'],function(R){
  var s=[],sol=[],f=f46(R),fy=RR(R,180,186),sx=150+f*RR(R,40,50);
  // the shawm leaning against the stand: bell at the floor, pirouette and reed at the top
  var b0=[sx-f*88,fy-8],b1=[sx-f*20,30];var bell=prof45(b0,lerp(b0,b1,0.3),function(u){return 22*Math.pow(1-u,2.2)+5;},20);
  var tube=prof45(lerp(b0,b1,0.28),lerp(b0,b1,0.9),function(u){return 5-u*1.8;},20);
  for(var k=0;k<7;k++){var c=lerp(b0,b1,0.4+k*0.065);LY(s,sol,EP(c[0],c[1],2.4,2.4),0);}
  var pr=lerp(b0,b1,0.92);LY(s,sol,EP(pr[0],pr[1],5,4),1.2,0);LY(s,sol,strip45(lerp(b0,b1,0.94),b1,1.2,0.6),0);
  LY(s,sol,tube,0);var bh=[];for(var k=1;k<5;k++)bh.push(arc(b0[0],b0[1],22-k*1.5,4+k,PI,TAU));clipIn(s,[hatch(bell,2.4,f*70)],bell,sol.slice());LY(s,sol,bell,0);LY(s,sol,EP(b0[0],b0[1],22,6),0);
  // music stand: desk with a page of music, pole, tripod feet
  var dt=RR(R,34,40),desk=[[sx-48,dt+64],[sx-40,dt],[sx+40,dt],[sx+48,dt+64]];var pg=[[sx-34,dt+8],[sx+34,dt+8],[sx+38,dt+56],[sx-38,dt+56]];
  var st=[];for(var k=0;k<5;k++){var y=dt+14+k*9;st.push(rows(sx-34+k*0.5,sx+34-k*0.5,y,y+4,1));}st.forEach(function(r){LS(s,sol,r);});
  for(var k=0;k<14;k++){var x=sx-30+k*4.6,y=dt+15+(k%5)*1.4+Math.floor(k/3)%5*9;if(y<dt+54)LY(s,sol,EP(x,y,1.6,1.2),0);}
  LY(s,sol,pg,0);LY(s,sol,RP(sx-48,dt+64,sx+48,dt+70),1.4,0);var dh=[];for(var x=sx-40;x<sx+40;x+=8)dh.push([[x,dt],[x+(x-sx)*0.1,dt+64]]);clipIn(s,dh,desk,sol.slice());LY(s,sol,desk,0);
  LY(s,sol,RP(sx-2.5,dt+70,sx+2.5,fy-24),0);[-1,0,1].forEach(function(k){LS(s,sol,[[sx,fy-24],[sx+k*36,fy-(k?0:6)]]);});
  room46(s,sol,R,fy);return s;});

S('Cajón with brushes',['Sit On It and Play','Box Drum, Flamenco','Snare Wires Inside','Plywood Thunder','Back Room Rehearsal'],function(R){
  var s=[],sol=[],f=f46(R),fy=RR(R,180,186),cx=150-f*RR(R,20,28),w=RR(R,40,44),h=RR(R,118,124),d=RR(R,20,24);
  // brushes lying on top, crossing
  for(var k=0;k<2;k++){var a=[cx-30+k*10,fy-h-6-k*2],b=[cx+46-k*6,fy-h-16+k*10];if(f<0){a[0]=2*cx-a[0];b[0]=2*cx-b[0];}LY(s,sol,strip45(a,lerp(a,b,0.6),2,2),1,0);var fan=[];var c=lerp(a,b,0.6);for(var j=0;j<7;j++){var t=(j-3)*0.07;fan.push([c,[b[0]+t*40,b[1]+t*30]]);}fan.forEach(function(q){LS(s,sol,q);});}
  // the box: front plate with screws and a round port at the back side
  var x0=cx-w,x1=cx+w,y0=fy-h;LY(s,sol,RP(x0+6,y0+8,x1-6,y0+14),0);
  [[x0+5,y0+5],[x1-5,y0+5],[x0+5,fy-5],[x1-5,fy-5],[x0+5,y0+h/2],[x1-5,y0+h/2]].forEach(function(p){LY(s,sol,EP(p[0],p[1],1.6,1.6),0);});
  var fr=RP(x0,y0,x1,fy);clipIn(s,[hatch(fr,RR(R,7,8),88)],fr,sol.slice());LY(s,sol,fr,0);
  var top=[[x0,y0],[x0+f*d,y0-d*0.6],[x1+f*d,y0-d*0.6],[x1,y0]];if(f<0)top=[[x1,y0],[x1-d,y0-d*0.6],[x0-d,y0-d*0.6],[x0,y0]];LY(s,sol,top,0);
  var sx=f>0?x1:x0,side=[[sx,y0],[sx+f*d,y0-d*0.6],[sx+f*d,fy-d*0.6],[sx,fy]];var port=EP(sx+f*d/2,fy-h*0.55,d*0.32,13);LY(s,sol,port,1.2,0);LY(s,sol,side,2,90);
  // a stool and a pair of castanets nearby
  var tx=cx+f*112;LY(s,sol,EP(tx,fy-64,32,8),0);LY(s,sol,[[tx-32,fy-64],[tx-32,fy-58]].concat(arc(tx,fy-58,32,8,PI,0)).concat([[tx+32,fy-64]]),1.6,90);
  [-24,22].forEach(function(dx){LY(s,sol,[[tx+dx,fy-54],[tx+dx*1.3,fy],[tx+dx*1.3+4,fy],[tx+dx+4,fy-54]],0);});LY(s,sol,RP(tx-28,fy-26,tx+28,fy-23),0);
  [[-8,0],[8,4]].forEach(function(q){LY(s,sol,EP(tx+q[0],fy-78-q[1],8,6),1.2,40);});
  room46(s,sol,R,fy);return s;});

S('Pole lathe in a wood',['Green Wood Turning','Treadle and Spring Pole','Bodger\'s Clearing','Chair Legs by the Dozen','Shavings in the Leaves'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,176,182),cx=150+f*RR(R,-12,0);
  // bed: two rails on A-frame legs, poppets with the billet between, the cord round it
  var by=gy-74,bx0=cx-80,bx1=cx+80;
  var pl=[cx-28,by-14],pr=[cx+32,by-14];var bil=strip45([pl[0]+6,pl[1]],[pr[0]-6,pr[1]],7,7);var gr=[];for(var x=pl[0]+8;x<pr[0]-6;x+=4)gr.push([[x,pl[1]-7],[x,pl[1]+7]]);clipIn(s,gr,bil,sol.slice());
  var cord=[[cx,8],[cx,by-21],[cx+3,by-7],[cx+5,gy-14]];LS(s,sol,cord);LY(s,sol,bil,0);
  [pl,pr].forEach(function(p,i){LY(s,sol,RP(p[0]-6,p[1]-22,p[0]+6,by+6),1.4,90);LY(s,sol,EP(p[0],p[1],2,2),0);});
  LY(s,sol,RP(cx-14,by-2,cx+16,by+3),0);
  LY(s,sol,RP(bx0,by,bx1,by+8),2,0);
  [bx0+10,bx1-10].forEach(function(x){LY(s,sol,[[x-18,gy],[x-4,by+8],[x+4,by+8],[x+18,gy],[x+12,gy],[x,by+16],[x-12,gy]],0);});
  // treadle board hinged at the back, cord tied to its end
  LY(s,sol,[[cx-60,gy-2],[cx+12,gy-16],[cx+14,gy-10],[cx-58,gy+4]],1.6,f*20);
  // spring pole: a long ash pole angled up over the lathe, propped on a crotch
  var p0=[f>0?4:296,RR(R,40,48)],p1=[cx,8];LY(s,sol,strip45([cx+f*100,gy],[cx+f*96,34],3,2.5),1.4,90);
  var pole=tube(curve([[f>0?296:4,62],[cx+f*96,34],[cx+f*40,14],[cx,8]],8),function(u){return 4-u*2.4;}).P;LY(s,sol,pole,1.4,f*-20);
  // billets stacked and a chopping block with a froe
  var kx=cx-f*120;for(var k=0;k<3;k++)LY(s,sol,EP(kx+(k-1)*16,gy-8-(k%2)*12,8,8),0);s.push(spiral(kx,gy-8,0.6,6,2,0));
  var cb=[[kx+f*40-14,gy],[kx+f*40-14,gy-24]].concat(arc(kx+f*40,gy-24,14,4,PI,TAU)).concat([[kx+f*40+14,gy]]);LY(s,sol,EP(kx+f*40,gy-24,14,4),0);LY(s,sol,strip45([kx+f*30,gy-38],[kx+f*58,gy-28],2,2),0);LY(s,sol,cb,2,90);
  // woodland: trunks behind, leaf litter ground
  var bg=[];for(var k=0;k<6;k++){var tx=20+k*52+RR(R,-8,8),tw=RR(R,5,9);bg.push([[tx-tw,gy],[tx-tw*0.8,4]]);bg.push([[tx+tw,gy],[tx+tw*0.8,4]]);bg.push(zz(tx-tw*0.8,tx+tw*0.8,8,gy-4,RR(R,4,5)));}
  bg.push([[4,gy],[296,gy]]);for(var y=gy+5;y<196;y+=6)bg.push(fringe(4,296,y,3,RR(R,6,9),R));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Cartwheel at the wheelwright\'s',['Twelve Spokes, One Hub','Hot Iron Tyre','Dished for the Road','Felloes Joined','Wagon Waiting'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,178,184),cx=150+f*RR(R,-36,-28),cy=RR(R,90,96),r=RR(R,74,80);
  // wheel upright on a stand: iron tyre, felloes, spokes, hub
  LY(s,sol,EP(cx,cy,12,12),1.6,30);LY(s,sol,EP(cx,cy,20,20),0);
  var n=12;for(var k=0;k<n;k++){var a=k*TAU/n+0.13,p0=[cx+Math.cos(a)*20,cy+Math.sin(a)*20],p1=[cx+Math.cos(a)*(r-12),cy+Math.sin(a)*(r-12)];LY(s,sol,strip45(p0,p1,3.2,2.4),k%3?0:1.2,a*57+90);}
  var fe=[];for(var k=0;k<6;k++){var a=k*TAU/6;fe.push([[cx+Math.cos(a)*(r-12),cy+Math.sin(a)*(r-12)],[cx+Math.cos(a)*r,cy+Math.sin(a)*r]]);}fe.forEach(function(q){LS(s,sol,q);});
  LY(s,sol,EP(cx,cy,r-12,r-12),0);LY(s,sol,EP(cx,cy,r,r),0);LY(s,sol,EP(cx,cy,r+5,r+5),0);
  // tools on the bench: spoke shave, hammer; the traveller wheel; bench on legs
  var bx=cx+f*(r+60),bt=gy-58;LY(s,sol,EP(bx-f*30,bt-14,13,13),0);s.push(spiral(bx-f*30,bt-14,0.6,10,2,0));LY(s,sol,RP(bx-f*30-2,bt-14,bx-f*30+2,bt),0);
  LY(s,sol,strip45([bx,bt-6],[bx+f*40,bt-6],2,2),0);LY(s,sol,RP(bx+f*40-5,bt-14,bx+f*40+5,bt),1.2,0);
  LY(s,sol,RP(bx-50,bt,bx+50,bt+7),2,0);[-44,40].forEach(function(d){LY(s,sol,RP(bx+d,bt+7,bx+d+6,gy),1.2,90);});
  var w2=cx-f*(r+20);var W2=EP(w2,gy-50,48,50);var sp2=[];for(var k=0;k<8;k++){var a=k*PI/4;sp2.push([[w2,gy-50],[w2+Math.cos(a)*44,gy-50+Math.sin(a)*46]]);}clipIn(s,sp2.concat([arc(w2,gy-50,40,42,0,TAU)]),W2,sol.slice());LY(s,sol,W2,0);
  var hp=EP(cx+f*(r+70),gy-30,30,30);LY(s,sol,EP(cx+f*(r+70),gy-30,26,26),0);clipIn(s,[hatch(hp,1.6,f*30)],hp,sol.slice());sol.push(hp);
  // stand holding the wheel
  LY(s,sol,RP(cx-6,cy+20,cx+6,gy),1.6,90);LY(s,sol,RP(cx-40,gy-8,cx+40,gy),1.6,0);
  // shop: brick wall with a big door, earth floor
  var bg=[];bg.push(brickS(4,10,296,gy,22,9));gnd(bg,R,gy);behind(s,bg,sol);return s;});

S('Oscilloscope on a bench',['Sine at One Kilohertz','Green Trace, Dark Room','Probe on the Pin','Lissajous at Midnight','Repair Bench, Saturday'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,152,158),cx=150-f*RR(R,30,38),w=RR(R,74,80),h=RR(R,92,98),b=ty-4,x0=cx-w,x1=cx+w,y0=b-h;
  // screen with graticule and a trace
  var sx0=x0+10,sx1=cx+16,sy0=y0+12,sy1=b-16;var sc=RP(sx0,sy0,sx1,sy1);var gl=[];for(var x=sx0+9;x<sx1;x+=9)gl.push([[x,sy0],[x,sy1]]);for(var y=sy0+9;y<sy1;y+=9)gl.push([[sx0,y],[sx1,y]]);
  var tr=[],kind=R()<0.5;for(var t=0;t<=1.0001;t+=0.01){if(kind)tr.push([sx0+t*(sx1-sx0),(sy0+sy1)/2-Math.sin(t*TAU*2)*(sy1-sy0)*0.32]);else tr.push([(sx0+sx1)/2+Math.sin(t*TAU*3)*(sx1-sx0)*0.36,(sy0+sy1)/2+Math.sin(t*TAU*2+0.6)*(sy1-sy0)*0.36]);}
  gl.push(tr);clipIn(s,gl,sc,sol.slice());LY(s,sol,sc,0);LY(s,sol,RP(sx0-4,sy0-4,sx1+4,sy1+4),0);
  // control panel: knobs in rows and BNC sockets
  for(var r=0;r<3;r++)for(var c=0;c<3;c++){var kx=cx+28+c*15,ky=y0+18+r*22;LY(s,sol,EP(kx,ky,5,5),c===1&&r===0?1.2:0,45);LS(s,sol,[[kx,ky],[kx+3,ky-4]]);}
  [cx+30,cx+56].forEach(function(x){LY(s,sol,EP(x,b-14,4,4),0);LY(s,sol,EP(x,b-14,7,7),0);});
  // case with vents on top and the shaded side; handle
  var cs=RP(x0,y0,x1,b);LY(s,sol,cs,0);var tp=[[x0,y0],[x0+12,y0-8],[x1+12,y0-8],[x1,y0]];LY(s,sol,tp,0);LY(s,sol,[[x1,y0],[x1+12,y0-8],[x1+12,b-8],[x1,b]],2,90);
  LS(s,sol,[[x0+20,y0-4],[x0+28,y0-18],[x1-14,y0-18],[x1-6,y0-4]]);
  // probe lead curling across to a circuit board
  var bx=cx+f*(w+60),by=ty-4;var bd=[[bx-38,by],[bx-30,by-14],[bx+38,by-14],[bx+30,by]];var ic=[];for(var k=0;k<3;k++)ic.push(RP(bx-24+k*18,by-11,bx-14+k*18,by-5));ic.forEach(function(P){LY(s,sol,P,1,90);});clipIn(s,[hatch(bd,3,f*15)],bd,sol.slice());LY(s,sol,bd,0);
  LS(s,sol,curve([[cx+56,b-14],[cx+70,ty+20],[bx-f*10,ty+22],[bx,by-10]],10));
  onTable(s,R,ty,sol);return s;});

S('Stevenson screen in a field',['Readings at Nine','Louvred and White','Wet Bulb, Dry Bulb','Station Number Four','Weather Kept in a Box'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,168,174),cx=150+f*RR(R,-20,-10),w=RR(R,44,48),h=RR(R,48,54),bt=gy-RR(R,54,60);
  // louvred box on four legs with a double roof, door slightly open
  var x0=cx-w,x1=cx+w,y0=bt-h;
  var dr=[[x1,y0+4],[x1+f*0+26,y0+12],[x1+26,bt+8],[x1,bt]];if(f<0)dr=[[x0,y0+4],[x0-26,y0+12],[x0-26,bt+8],[x0,bt]];LY(s,sol,dr,0);
  var fr=RP(x0,y0,x1,bt);var lv=[];for(var y=y0+5;y<bt;y+=5)lv.push([[x0,y],[x0+4,y+3],[x1-4,y],[x1,y+3]]);clipIn(s,[zz(x0+2,x1-2,y0+2,bt-2,4)],fr,sol.slice());LY(s,sol,fr,0);
  var rf=[[x0-8,y0],[x0-4,y0-10],[x1+4,y0-10],[x1+8,y0]];LY(s,sol,rf,1.6,0);LY(s,sol,[[x0-4,y0-10],[x0,y0-18],[x1,y0-18],[x1+4,y0-10]],0);
  [x0+4,x1-8,x0+14,x1-18].forEach(function(x,i){LY(s,sol,RP(x,bt,x+4,gy-(i>1?4:0)),1.2,90);});LY(s,sol,RP(x0+4,gy-24,x1-4,gy-21),0);
  // rain gauge and an anemometer mast nearby
  var gx=cx+f*(w+50);LY(s,sol,EP(gx,gy-30,9,3),0);LY(s,sol,[[gx-9,gy-30],[gx-9,gy]].concat(arc(gx,gy,9,3,PI,0)).concat([[gx+9,gy-30]]),1.4,90);
  var mx=cx-f*(w+56),mt=RR(R,28,34);LY(s,sol,RP(mx-2,mt,mx+2,gy),0);for(var k=0;k<3;k++){var a=k*TAU/3+0.3,e=[mx+Math.cos(a)*20,mt+Math.sin(a)*6];LS(s,sol,[[mx,mt],e]);LY(s,sol,[[e[0]-5,e[1]-2]].concat(arc(e[0],e[1],5,5,PI*1.5,PI*2.5)),1,0);}
  // short-mown grass, a low fence, and hills
  var bg=[];hills(bg,R,gy-6,RR(R,24,34),RR(R,4.6,5.4),[],RR(R,-20,20));bg.push(comb(4,296,gy-2,10,RR(R,14,18)));bg.push([[4,gy-8],[296,gy-8]]);gnd(bg,R,gy);
  for(var k=0;k<6;k++)bg.push(tuft44(RR(R,10,290),RR(R,gy+8,192),RR(R,6,10),RR(R,4,7),R));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Pump trolley on the rails',['Up, Down, Away','Section Gang','Two Men\'s Worth of Speed','Seesaw on Wheels','Down the Branch Line'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,150,156),cx=150+f*RR(R,-10,4),dy=gy-24;
  // walking-beam lever on an A-frame, handles at both ends
  var tilt=RR(R,0.14,0.24)*sgn(R),pv=[cx,dy-58];var e0=[cx-62,pv[1]+Math.sin(tilt)*62],e1=[cx+62,pv[1]-Math.sin(tilt)*62];
  [e0,e1].forEach(function(e){LY(s,sol,RP(e[0]-24,e[1]-3,e[0]+24,e[1]+3),1.2,0);LY(s,sol,RP(e[0]-2,e[1],e[0]+2,e[1]+10),0);});
  LY(s,sol,strip45(e0,e1,3,3),1.2,0);LY(s,sol,EP(pv[0],pv[1],5,5),0);
  LY(s,sol,[[cx-26,dy],[cx-4,pv[1]+2],[cx+4,pv[1]+2],[cx+26,dy],[cx+18,dy],[cx,pv[1]+14],[cx-18,dy]],0);
  // gear box and the deck, wheels with spokes
  LY(s,sol,EP(cx+24,dy+8,10,10),0);s.push(spiral(cx+24,dy+8,0.6,8,2,0));
  [cx-60,cx+60].forEach(function(x){var r=16;LY(s,sol,EP(x,gy-r+2,4,4),0);for(var k=0;k<6;k++){var a=k*PI/3;LS(s,sol,[[x,gy-r+2],[x+Math.cos(a)*r,gy-r+2+Math.sin(a)*r]]);}LY(s,sol,EP(x,gy-r+2,r,r),0);LY(s,sol,EP(x,gy-r+2,r+3,r+3),0);});
  var dk=RP(cx-86,dy,cx+86,dy+8);LY(s,sol,dk,0);s.push(zz(cx-84,cx+84,dy,dy+8,RR(R,8,10)));
  // rails and sleepers in perspective, telegraph poles along the line
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push([[4,gy+3],[296,gy+3]]);bg.push([[4,gy+14],[296,gy+16]]);bg.push([[4,gy+18],[296,gy+21]]);
  var sl=[],d=1;for(var x=4;x<296;x+=RR(R,12,15)){if(d>0)sl.push([x,gy+4],[x-6,gy+26]);else sl.push([x-6,gy+26],[x,gy+4]);d=-d;}bg.push(sl);
  for(var y=gy+30;y<196;y+=5)bg.push([[4,y],[296,y]]);
  for(var k=0;k<4;k++){var px=30+k*80,pt=RR(R,40,60)+k*6;bg.push([[px,gy],[px,pt]]);bg.push([[px-10,pt+6],[px+10,pt+6]]);}
  bg.push(curve([[4,52],[30,56],[110,62],[190,70],[270,78],[296,80]],6));
  hills(bg,R,gy,RR(R,28,40),RR(R,4.4,5.2),[],RR(R,20,40)*sgn(R));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Saddle tank engine',['Shunting the Yard','Water Over the Boiler','Little Workhorse','Steam Up by Six','Branch Line Pannier'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,160,166),cx=150+f*RR(R,-6,6),rl=gy-4;
  // three coupled wheels with rods
  var wr=RR(R,17,19),wy=rl-wr;var wx=[cx-46,cx-6,cx+34].map(function(x){return f>0?x:300-x;});
  wx.forEach(function(x){LY(s,sol,EP(x,wy,4,4),0);for(var k=0;k<8;k++){var a=k*PI/4;LS(s,sol,[[x,wy],[x+Math.cos(a)*wr*0.85,wy+Math.sin(a)*wr*0.85]]);}LY(s,sol,EP(x,wy,wr*0.85,wr*0.85),0);LY(s,sol,EP(x,wy,wr,wr),0);});
  LY(s,sol,strip45([wx[0],wy+8],[wx[2],wy+8],2,2),0);
  // footplate, saddle tank over the boiler, smokebox and chimney, dome, cab with spectacle windows
  var fp=rl-wr*2-4;LY(s,sol,RP(cx-96,fp,cx+96,fp+6),1.6,0);
  var fx=f>0?cx+96:cx-96,bx=f>0?cx-96:cx+96;
  var chx=fx-f*24;LY(s,sol,[[chx-8,fp-66],[chx-6,fp-80],[chx+6,fp-80],[chx+8,fp-66]],0);LY(s,sol,RP(chx-10,fp-84,chx+10,fp-80),0);
  var sb=[[fx-f*4,fp],[fx-f*4,fp-56]].concat(arc(fx-f*22,fp-56,18,8,f>0?0:PI,f>0?-PI:TAU)).concat([[fx-f*40,fp]]);LY(s,sol,EP(fx-f*4,fp-30,4,26),0);LY(s,sol,sb,2,90);
  var tk0=fx-f*40,tk1=fx-f*120;var tank=[[tk0,fp-8],[tk0,fp-52]].concat(arc((tk0+tk1)/2,fp-52,Math.abs(tk0-tk1)/2,14,f>0?0:PI,f>0?-PI:TAU)).concat([[tk1,fp-8]]);
  var dm=(tk0+tk1)/2;LY(s,sol,[[dm-10,fp-64],[dm-8,fp-76]].concat(arc(dm,fp-76,8,6,PI,TAU)).concat([[dm+8,fp-76],[dm+10,fp-64]]),0);
  var rv=[];for(var k=1;k<4;k++)rv.push([[tk0,fp-8-k*12],[tk1,fp-8-k*12]]);clipIn(s,rv,tank,sol.slice());shX(s,sol,tank,Math.min(tk0,tk1),Math.max(tk0,tk1),RR(R,5,6),f*-60);LY(s,sol,tank,0);
  var c0=tk1,c1=bx;var cab=RP(Math.min(c0,c1),fp-80,Math.max(c0,c1),fp);LY(s,sol,EP((c0+c1)/2+f*4,fp-58,7,7),0);LY(s,sol,[[Math.min(c0,c1)-4,fp-80],[Math.min(c0,c1),fp-88],[Math.max(c0,c1),fp-88],[Math.max(c0,c1)+4,fp-80]],1.4,0);
  LY(s,sol,RP((c0+c1)/2-10,fp-40,(c0+c1)/2+10,fp-8),0);LY(s,sol,cab,0);
  LY(s,sol,RP(fx-f*2-3,fp+6,fx+f*8,fp+16),1,0);LY(s,sol,EP(fx+f*10,fp+11,4,6),0);
  // steam curling up from the chimney, touching
  var st=scallop(chx+f*30,fp-104,34,18,8,0.2);st.pop();LY(s,sol,st,0);
  // rails, ballast, a water tower beyond
  var bg=[];bg.push([[4,rl],[296,rl]]);bg.push([[4,rl+3],[296,rl+3]]);bg.push(zz(4,296,rl+3,rl+12,RR(R,6,8)));for(var y=rl+16;y<196;y+=5)bg.push(fringe(4,296,y,2.5,RR(R,6,9),R));
  var tx=bx-f*0;behind(s,bg,sol);sky(s,R,rl-1,sol);return s;});

S('Bellows camera on a tripod',['Hold Still, Please','Under the Dark Cloth','Mahogany and Brass','Plate Holder Loaded','One Long Exposure'],function(R){
  var s=[],sol=[],f=f46(R),fy=RR(R,182,188),cx=150+f*RR(R,-10,4),cy=RR(R,74,80);
  // lens on the front standard, folding bellows, rear standard with ground glass, focusing rail
  var fx=cx+f*56,bx=cx-f*56;
  LY(s,sol,EP(fx+f*16,cy,11,11),0);s.push(spiral(fx+f*16,cy,0.6,8,2.4,0));LY(s,sol,[[fx,cy-14],[fx+f*14,cy-12],[fx+f*14,cy+12],[fx,cy+14]],1.4,90);
  LY(s,sol,RP(fx-4,cy-30,fx+4,cy+34),1.2,90);
  var bel=[[fx,cy-26],[bx,cy-40],[bx,cy+40],[fx,cy+26]];var pl=[],d=1;for(var k=0;k<=12;k++){var t=k/12,x=fx+(bx-fx)*t,hh=26+14*t;if(d>0)pl.push([x,cy-hh],[x+(bx-fx)/24,cy+hh]);else pl.push([x+(bx-fx)/24,cy+hh],[x,cy-hh]);d=-d;}
  clipIn(s,[pl],bel,sol.slice());LY(s,sol,bel,0);
  var rs=RP(bx-f*10-6,cy-46,bx-f*10+6,cy+46);if(f<0)rs=RP(bx+4,cy-46,bx+16,cy+46);LY(s,sol,rs,0);clipIn(s,[hatch(rs,1.6,90)],rs,sol.slice());
  // dark cloth draped over the back
  var cl=[[bx-f*16,cy-50],[bx-f*40,cy-40],[bx-f*50,cy+20],[bx-f*36,cy+66],[bx-f*14,cy+58]];var fl=[];for(var k=0;k<4;k++)fl.push([[bx-f*(18+k*7),cy-46],[bx-f*(20+k*8),cy+60]]);clipIn(s,fl,cl,sol.slice());LY(s,sol,cl,0);
  var rail=RP(cx-70,cy+46,cx+70,cy+54);LY(s,sol,rail,0);s.push(zz(cx-68,cx+68,cy+46,cy+54,3));LY(s,sol,EP(cx,cy+60,6,4),0);
  // tripod: three wooden legs, one toward us
  [[-60,0],[60,0],[f*-10,1]].forEach(function(q){var top=[cx+q[0]*0.2,cy+60],foot=[cx+q[0]*1.1,fy-(q[1]?0:6)];LY(s,sol,strip45(top,foot,3.4,2.4),1.2,Math.atan2(foot[1]-top[1],foot[0]-top[0])*57+90);});
  // studio: a painted backdrop on a roller and the floor
  var bg=[];floorS(bg,R,fy,14);bg.push([[4,8],[296,8]]);bg.push([[4,14],[296,14]]);var hd=[];for(var x=8;x<296;x+=RR(R,8,12))hd.push([[x,14],[x+RR(R,-6,6),fy-2]]);A(bg,hd);behind(s,bg,sol);return s;});

S('Colugo on a tree trunk',['Gliding Lemur at Rest','Cloak of Skin','Flat Against the Bark','Dusk in the Canopy','Waiting for Dark'],function(R){
  var s=[],sol=[],f=f46(R),tx=150+f*RR(R,-6,6),tw=RR(R,34,38);
  // the colugo clinging head-up, its gliding membrane spread around the body like a cape
  var cy=RR(R,92,100),hx=tx,hy=cy-54;
  LY(s,sol,EP(hx-f*5,hy-2,4,3.4),1,0);LY(s,sol,EP(hx+f*7,hy-2,4,3.4),1,0);LY(s,sol,EP(hx,hy+9,3,2),0);
  var hd=blob([[hx-14,hy+4],[hx-12,hy-10],[hx-6,hy-16],[hx+6,hy-16],[hx+12,hy-10],[hx+14,hy+4],[hx,hy+16]],5);LY(s,sol,hd,0);LS(s,sol,[[hx-10,hy-14],[hx-14,hy-22],[hx-6,hy-16]]);LS(s,sol,[[hx+10,hy-14],[hx+14,hy-22],[hx+6,hy-16]]);
  var cape=blob([[hx-16,hy+10],[hx-46,hy+20],[hx-62,cy+10],[hx-52,cy+58],[hx-20,cy+70],[hx,cy+86],[hx+20,cy+70],[hx+52,cy+58],[hx+62,cy+10],[hx+46,hy+20],[hx+16,hy+10]],5);
  [[-1],[1]].forEach(function(q){var k=q[0];LS(s,sol,[[hx+k*58,cy+4],[hx+k*66,cy-6],[hx+k*60,cy-4],[hx+k*68,cy+2]]);LS(s,sol,[[hx+k*50,cy+58],[hx+k*58,cy+68],[hx+k*48,cy+64]]);});
  var mot=[];var spk=[];for(var k=0;k<40;k++){var x=hx+RR(R,-50,50),y=RR(R,hy+18,cy+66);if(pip([x,y],cape))spk.push([[x,y],[x+2,y+1.5]]);}
  var fold=[];for(var k=-3;k<=3;k++)if(k)fold.push(curve([[hx+k*4,hy+18],[hx+k*14,cy+20],[hx+k*16,cy+64]],6));clipIn(s,fold.concat(spk),cape,sol.slice());shX(s,sol,cape,hx+f*20,hx+f*64,2.6,f*60);LY(s,sol,cape,0);
  // the trunk, vertical, deeply fissured bark, with a branch and leaves at the top
  var tr=[[tx-tw,196],[tx-tw*0.9,4],[tx+tw*0.9,4],[tx+tw,196]];var bk=[];for(var k=0;k<7;k++){var x=tx-tw+6+k*tw/3.2,p=[];for(var y=4;y<=196;y+=10)p.push([x+Math.sin(y/14+k)*3,y]);bk.push(p);}clipIn(s,bk,tr,sol.slice());LY(s,sol,tr,0);
  var br=tube(curve([[tx+f*tw*0.8,46],[tx+f*80,30],[tx+f*150,22]],8),function(u){return 7-u*4;}).P;for(var k=0;k<6;k++){var p=[tx+f*(50+k*18),36-k*2.2];leaf46(s,sol,p,[p[0]+f*10,p[1]+RR(R,16,24)],5,0);}LY(s,sol,br,1.6,f*20);
  air46(s,sol,R);return s;});

S('Boat-billed heron on a branch',['Night Heron of the Mangrove','Wide Bill, Big Eyes','Roosting Over the Creek','Crest Laid Back','Waiting for Dusk'],function(R){
  var s=[],sol=[],f=f46(R),bx=150-f*RR(R,6,14),by=RR(R,108,114);
  // hunched body, black cap and crest, enormous dark eye, broad scoop bill
  var hx=bx+f*38,hy=by-48;
  LY(s,sol,EP(hx+f*2,hy-2,6,6),0);s.push(spiral(hx+f*2,hy-2,0.6,4.6,2.4,0));
  var bill=[[hx+f*12,hy-6],[hx+f*42,hy-2],[hx+f*46,hy+4],[hx+f*40,hy+10],[hx+f*12,hy+8]];LY(s,sol,bill,0);LS(s,sol,[[hx+f*14,hy+2],[hx+f*44,hy+3]]);
  var cap=[[hx-f*14,hy-6],[hx-f*8,hy-16],[hx+f*8,hy-16],[hx+f*14,hy-8],[hx-f*2,hy-10],[hx-f*30,hy-4],[hx-f*40,hy+2],[hx-f*26,hy-8]];LY(s,sol,cap,1.2,f*20);
  var head=blob([[hx-f*14,hy+10],[hx-f*16,hy-6],[hx-f*6,hy-16],[hx+f*10,hy-14],[hx+f*16,hy-2],[hx+f*12,hy+12],[hx,hy+18]],5);LY(s,sol,head,0);
  var body=blob([[bx-f*44,by-26],[bx-f*20,by-46],[bx+f*20,by-44],[bx+f*40,by-24],[bx+f*30,by+2],[bx-f*6,by+10],[bx-f*50,by+6],[bx-f*62,by-4]],6);
  var wing=blob([[bx-f*36,by-30],[bx+f*8,by-38],[bx+f*30,by-16],[bx+f*8,by+4],[bx-f*58,by]],5);var fe=[];for(var k=0;k<5;k++)fe.push(curve([[bx-f*(30-k*8),by-28+k*2],[bx-f*(40-k*10),by-8],[bx-f*(54-k*8),by+2]],5));clipIn(s,fe,wing,sol.slice());LY(s,sol,wing,0);
  clipIn(s,[hatch(body,2.4,f*30)],body,sol.slice());LY(s,sol,body,0);
  [-8,8].forEach(function(d){LS(s,sol,[[bx+d,by+6],[bx+d,by+18],[bx+d-f*6,by+20]]);});
  // mangrove branch and leaves, prop roots below into still water
  var br=tube(curve([[4,by+24],[bx,by+19],[296,by+12]],8),function(u){return 6-u*2;}).P;
  for(var k=0;k<7;k++){var x=RR(R,10,290);if(Math.abs(x-bx)<70)continue;var y=by+20-(x-4)*0.04;leaf46(s,sol,[x,y],[x+RR(R,-14,14),y+RR(R,14,22)],5,0);}LY(s,sol,br,1.6,10);
  var bg=[];for(var k=0;k<6;k++){var x=RR(R,10,290),t=by+40;bg.push(curve([[x,150],[x+RR(R,-14,14),t+30],[x+RR(R,-30,30),t]],6));}bg.push([[4,150],[296,150]]);bg.push(waterS(R,4,296,154,195,RR(R,5.5,6.5),0.9));behind(s,bg,sol);
  skyFill(s,149,RR(R,6.5,7.5),RR(R,5,6),5,sol);return s;});

S('Takahe in tussock grass',['Blue-Green and Stout','Mountain Survivor','Red Bill in the Tussock','Grazing Snow Grass','Fiordland Morning'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,170,176),bx=150+f*RR(R,-8,4),by=gy-22;
  // stout rounded rail: huge red bill and shield, round body, short tail, strong legs
  var hx=bx+f*52,hy=by-66;LY(s,sol,EP(hx+f*2,hy-2,3,3),0);
  var bill=[[hx+f*8,hy-12],[hx+f*22,hy-10],[hx+f*36,hy+2],[hx+f*22,hy+8],[hx+f*8,hy+6]];LY(s,sol,bill,1.4,f*-30);LS(s,sol,[[hx+f*10,hy+1],[hx+f*34,hy+2]]);
  var head=blob([[hx-f*12,hy+8],[hx-f*10,hy-10],[hx+f*2,hy-16],[hx+f*10,hy-10],[hx+f*10,hy+8],[hx,hy+14]],5);LY(s,sol,head,0);
  var body=blob([[hx-f*6,hy+8],[hx+f*6,hy+18],[bx+f*40,by-20],[bx+f*20,by],[bx-f*30,by+2],[bx-f*58,by-16],[bx-f*60,by-38],[bx-f*30,by-56],[hx-f*16,hy+6]],6);
  var wing=blob([[bx-f*40,by-44],[bx+f*10,by-48],[bx+f*30,by-26],[bx-f*10,by-12],[bx-f*56,by-24]],5);var fe=[];for(var k=0;k<4;k++)fe.push(curve([[bx-f*(36-k*12),by-44],[bx-f*(30-k*10),by-28],[bx-f*(40-k*6),by-16]],5));clipIn(s,fe.concat([hatch(wing,2.4,f*40)]),wing,sol.slice());LY(s,sol,wing,0);
  clipIn(s,[hatch(body,3.6,f*-20)],body,sol.slice());LY(s,sol,body,0);
  LY(s,sol,[[bx-f*60,by-36],[bx-f*74,by-38],[bx-f*70,by-26],[bx-f*58,by-22]],1.2,0);
  [[-6,0],[14,1]].forEach(function(q){var lx=bx+f*q[0],ly=by;LY(s,sol,strip45([lx,ly],[lx+f*(q[1]?6:-2),gy],2.6,2),1,0);var ft=[lx+f*(q[1]?6:-2),gy];LS(s,sol,[[ft[0]-12,gy],[ft[0]+14,gy]]);LS(s,sol,[ft,[ft[0]+f*10,gy-3]]);});
  // tussocks: tufts as zigzags around, mountains behind
  for(var k=0;k<5;k++){var x=k<2?RR(R,14,60):k<4?RR(R,240,290):RR(R,100,200),b=gy+RR(R,4,18),w=RR(R,18,26);LY(s,sol,tuft44(x,b,w,RR(R,22,34),R).concat([[x+w,b]]),0);}
  var bg=[];var mt=[[4,gy-50]];for(var x=4;x<=296;x+=RR(R,26,40))mt.push([x,gy-RR(R,50,100)]);mt.push([296,gy-60]);bg.push(mt);bg.push(hatch(mt.concat([[296,gy-30],[4,gy-30]]),RR(R,5,6),f*50));
  bg.push([[4,gy-30],[296,gy-30]]);for(var y=gy-24;y<196;y+=7)bg.push(fringe(4,296,y,4,RR(R,7,10),R));behind(s,bg,sol);sky(s,R,gy-31,sol);return s;});

S('Tui on a flax flower',['White Throat Tufts','Nectar on the Stalk','Singer in the Flax','Two Voices at Once','Summer in the Harakeke'],function(R){
  var s=[],sol=[],f=f46(R),sx=150+f*RR(R,6,14);
  // flax flower stalk rising, with curved tubular flowers; the bird gripping it
  var stalk=curve([[sx,196],[sx-f*6,120],[sx+f*4,60],[sx-f*2,6]],8);
  var bx=sx-f*30,by=RR(R,92,100);
  // the tui: glossy dark body, white throat tufts, curved bill to the flowers
  var hx=bx+f*12,hy=by-34;LY(s,sol,EP(hx+f*4,hy-2,2.6,2.6),0);LY(s,sol,[[hx+f*10,hy-4],[hx+f*28,hy-10],[hx+f*30,hy-8],[hx+f*12,hy+2]],0);
  [[0,10],[5,13]].forEach(function(q){LY(s,sol,EP(hx+f*q[0],hy+q[1],3.6,3),0);});
  var head=blob([[hx-f*10,hy+8],[hx-f*10,hy-6],[hx,hy-12],[hx+f*10,hy-6],[hx+f*10,hy+8]],5);LY(s,sol,head,1.6,f*30);
  var body=blob([[hx-f*10,hy+6],[hx+f*10,hy+14],[bx+f*10,by+12],[bx-f*14,by+22],[bx-f*30,by+8],[bx-f*24,by-14]],6);
  var tail=[[bx-f*26,by+12],[bx-f*58,by+50],[bx-f*48,by+56],[bx-f*18,by+20]];LY(s,sol,tail,1.6,f*60);
  var wing=blob([[bx-f*20,by-14],[bx+f*6,by-6],[bx+f*4,by+14],[bx-f*36,by+30]],5);var fe=[];for(var k=0;k<4;k++)fe.push([[bx-f*(6+k*6),by-8],[bx-f*(20+k*6),by+26]]);clipIn(s,fe,wing,sol.slice());LY(s,sol,wing,1.8,f*-40);
  clipIn(s,[hatch(body,1.8,f*20)],body,sol.slice());LY(s,sol,body,0);
  LS(s,sol,[[bx+f*6,by+16],[sx-f*4,by+20]]);LS(s,sol,[[bx+f*2,by+18],[sx-f*4,by+26]]);
  // flowers in clusters along the stalk
  for(var k=0;k<5;k++){var t=0.25+k*0.14,c=stalk[Math.floor(t*(stalk.length-1))];for(var j=0;j<3;j++){var a=(k%2?-1:1)*f*(0.5+j*0.35);var tip=[c[0]+Math.sin(a)*24,c[1]-Math.cos(a)*12-8];LY(s,sol,prof45(c,tip,function(u){return 2.4+u*1.2;},8),1,0);}}
  LY(s,sol,tube(stalk,function(u){return 3.6-u*1.4;}).P,0);
  // the flax leaves: long blades fanning from the bottom
  for(var k=0;k<7;k++){var b0=[sx+RR(R,-30,30),196],a=-PI/2+(k-3)*0.26,L=RR(R,90,150);var tip=[b0[0]+Math.cos(a)*L,b0[1]+Math.sin(a)*L];var bl=prof45(b0,tip,function(u){return 5*(1-u)+0.6;},12);LY(s,sol,bl,k%3?0:2.4,a*57);}
  air46(s,sol,R);return s;});

S('Wood ant mound in a forest',['Needle by Needle','A City of Pine','Ant Highway','Warm Side South','Forest Floor, July'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,160,166),cx=150+f*RR(R,-10,10),mw=RR(R,92,100),mh=RR(R,70,78);
  // ant trails coming down the mound: dashed zigzag lines with a few big ants in front
  for(var k=0;k<3;k++){var ax=cx+f*(40+k*30),ay=gy+8+k*7;var bd=[EP(ax,ay,4,2.6),EP(ax+f*6,ay-1,3,2.4),EP(ax+f*11,ay-2,3,2.6)];bd.forEach(function(P){LY(s,sol,P,1,0);});[-3,0,3].forEach(function(d){LS(s,sol,[[ax+f*6+d,ay-3],[ax+f*6+d*2,ay-8]]);LS(s,sol,[[ax+f*6+d,ay+1],[ax+f*6+d*2,ay+6]]);});LS(s,sol,[[ax+f*13,ay-3],[ax+f*18,ay-9]]);}
  // the mound: dome of needles, hatched in short strokes, entrance holes
  var md=[[cx-mw,gy]].concat(arc(cx,gy,mw,mh,PI,TAU)).concat([[cx+mw,gy]]);
  var nd=[];for(var k=0;k<40;k++){var x=cx+RR(R,-mw,mw),y=gy-RR(R,4,mh);if(pip([x,y],md)){var a=R()*PI;nd.push([[x-Math.cos(a)*3,y-Math.sin(a)*3],[x+Math.cos(a)*3,y+Math.sin(a)*3]]);}}
  for(var k=0;k<6;k++){var a=PI+0.4+k*0.45,x=cx+Math.cos(a)*mw*0.7,y=gy+Math.sin(a)*mh*0.7;LY(s,sol,EP(x,y,3,2),0);}
  clipIn(s,nd.concat([hatch(md,RR(R,6,7),f*30)]),md,sol.slice());shX(s,sol,md,cx+f*mw*0.3,cx+f*mw,2.4,f*-50);LY(s,sol,md,0);
  // pine trunks behind with bark scales, ferns at the sides, a fallen cone
  for(var k=0;k<2;k++){var fx=k?(f>0?30:270):(f>0?266:34);for(var j=0;j<3;j++){var a=-PI/2+(j-1)*0.6;LS(s,sol,fern([fx,gy+10],[fx+Math.cos(a)*20,gy-20],[fx+Math.cos(a)*40,gy+10+Math.sin(a)*50],40));}}
  var cn=[cx-f*(mw+24),gy+14];LY(s,sol,EP(cn[0],cn[1],10,6),0);s.push(zz(cn[0]-8,cn[0]+8,cn[1]-4,cn[1]+4,3));
  var bg=[];for(var k=0;k<5;k++){var tx=30+k*60+RR(R,-10,10),tw=RR(R,7,11);var T=[[tx-tw,gy],[tx-tw*0.85,4],[tx+tw*0.85,4],[tx+tw,gy]];bg.push(T.concat([T[0]]));bg.push(zz(tx-tw*0.85,tx+tw*0.85,6,gy-2,RR(R,4,5)));}
  bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+6,195,RR(R,6,7)));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Crane fly on a wall',['Daddy Longlegs','September Window','Too Many Knees','Clumsy Flyer','Lamp on the Landing'],function(R){
  var s=[],sol=[],f=f46(R),cx=150+f*RR(R,-8,8),cy=RR(R,90,98);
  // body: head with eyes, thorax hump, long segmented abdomen
  var ax=cx-f*6,ay=cy+4;LY(s,sol,EP(cx+f*30,cy-10,5,5),1,0);LY(s,sol,EP(cx+f*20,cy-8,9,8),1.6,f*30);
  var ab=prof45([cx+f*12,cy-6],[cx-f*70,cy+22],function(u){return 5*(1-Math.pow(u,2.5))+1;},20);var sg=[];for(var k=1;k<8;k++){var c=lerp([cx+f*12,cy-6],[cx-f*70,cy+22],k/8);sg.push([[c[0]-2,c[1]-6],[c[0]+2,c[1]+6]]);}clipIn(s,sg,ab,sol.slice());LY(s,sol,ab,0);
  // wings: two long narrow clear wings with veins, halteres
  [[-1,0.32],[1,0.52]].forEach(function(q){var r0=[cx+f*16,cy-14],tip=[r0[0]-f*Math.cos(q[1])*110,r0[1]+q[0]*-1*Math.sin(q[1])*60-30];var W=lens(r0,tip,9);var v=[];for(var k=1;k<4;k++)v.push([lerp(r0,tip,0.1),lerp([tip[0],tip[1]+k*3-6],tip,0)]);clipIn(s,v,W,sol.slice());LY(s,sol,W,0);});
  // six very long jointed legs
  for(var k=0;k<6;k++){var side=k<3?-1:1,i=k%3,b=[cx+f*(24-i*6),cy-4],kn=[b[0]+f*(30-i*30)+RR(R,-6,6),b[1]+side*RR(R,30,44)],ft=[kn[0]+f*(40-i*44)+RR(R,-8,8),kn[1]+side*RR(R,30,46)];
    ft[1]=Math.max(10,Math.min(190,ft[1]));ft[0]=Math.max(8,Math.min(292,ft[0]));LS(s,sol,[b,kn,ft]);LY(s,sol,EP(kn[0],kn[1],1.6,1.6),0);}
  // wall: lime-washed bricks, a window frame corner with a lamp light
  var wx=f>0?226:74;var wf=RP(wx-50,10,wx+50,120);var ps=[[wx,10],[wx,120]];LS(s,sol,ps);LS(s,sol,[[wx-50,64],[wx+50,64]]);clipIn(s,[hatch(wf,3.2,f*40)],wf,sol.slice());LY(s,sol,RP(wx-56,6,wx+56,124),0);LY(s,sol,RP(wx-62,124,wx+62,132),1.4,0);
  var bg=[brickS(4,4,296,196,30,12)];behind(s,bg,sol);return s;});
// ---- batch 46 chunk C: fruit, plants, trees, places, winter ----
S('Yuzu on a branch',['Winter Solstice Bath','Bumpy Gold','Thorns and Citrus','Seven Fruit Left','Kochi Hillside'],function(R){
  var s=[],sol=[],f=f46(R);
  var br=curve([[f>0?4:296,RR(R,40,50)],[150-f*40,70],[150+f*40,92],[f>0?296:4,RR(R,100,116)]],10);
  var fr=[[150-f*86,104,30],[150-f*14,134,34],[150+f*68,140,30],[150+f*106,62,26],[150-f*124,48,22]];
  fr.forEach(function(q,i){var x=q[0],y=q[1],r=q[2];var stem=[interpY(br,x)?[x,interpY(br,x)]:[x,y-r-8],[x,y-r]];LS(s,sol,[[x,y-r-RR(R,10,18)],[x,y-r]]);
    var P=blob([[x-r,y],[x-r*0.8,y-r*0.75],[x,y-r],[x+r*0.8,y-r*0.75],[x+r,y],[x+r*0.75,y+r*0.75],[x,y+r*0.92],[x-r*0.75,y+r*0.75]],5);
    var dim=[];for(var k=0;k<14;k++){var a=R()*TAU,d=R()*r*0.7;dim.push([[x+Math.cos(a)*d,y+Math.sin(a)*d],[x+Math.cos(a)*d+1.6,y+Math.sin(a)*d+1]]);}clipIn(s,dim,P,sol.slice());
    LY(s,sol,EP(x+f*2,y-r+3,3,2),0);clipIn(s,[hatch(arc(x,y,r,r,-PI*0.3,PI*0.7).concat(arc(x+f*r*0.2,y,r*0.5,r*0.8,PI*0.7,-PI*0.3)),1.8,f*40)],P,sol.slice());LY(s,sol,P,0);});
  for(var k=0;k<10;k++){var t=RR(R,0.05,0.95),c=br[Math.floor(t*(br.length-1))],a=RR(R,-2.6,-0.5)*(k%2?1:-1);var tip=[c[0]+Math.cos(a)*RR(R,30,40),c[1]+Math.sin(a)*RR(R,22,32)];lf(s,sol,c,tip,RR(R,7,9),k%2?2.2:0,a*57+60);}
  for(var k=0;k<6;k++){var c=br[Math.floor(RR(R,0.1,0.9)*(br.length-1))];LS(s,sol,[c,[c[0]+RR(R,-6,6),c[1]-8]]);}
  LY(s,sol,tube(br,function(u){return 5-u*2.4;}).P,1.6,f*20);
  air46(s,sol,R);return s;});

S('Breadfruit on the tree',['Lobed Leaves, Green Globes','Roasted on the Fire','Island Staple','Pacific Shade','Heavy on the Bough'],function(R){
  var s=[],sol=[],f=f46(R),bx=150+f*RR(R,-6,6);
  // big green fruits with a pattern of polygon facets, hanging from short stalks
  var fr=[[bx-f*50,112,30],[bx+f*30,132,32],[bx+f*80,80,24]];
  fr.forEach(function(q){var x=q[0],y=q[1],r=q[2];LY(s,sol,prof45([x,y-r*1.2],[x,y-r-20],function(){return 2.2;},4),0);var P=EP(x,y,r*0.95,r);var fc=[];for(var yy=y-r+6;yy<y+r;yy+=7){var row=[],d=0;for(var xx=x-r;xx<=x+r;xx+=7){row.push([xx,yy+(d%2?3:0)]);d++;}fc.push(row);}for(var xx=x-r+3;xx<x+r;xx+=7)fc.push([[xx,y-r],[xx+2,y+r]]);clipIn(s,fc,P,sol.slice());shX(s,sol,P,x+f*r*0.3,x+f*r,1.8,f*60);LY(s,sol,P,0);});
  // huge deeply lobed leaves
  function lobed(c,a,L){var u=[Math.cos(a),Math.sin(a)],n=[-u[1],u[0]],pts=[c];for(var k=1;k<=4;k++){var m=[c[0]+u[0]*L*k/5,c[1]+u[1]*L*k/5];pts.push([m[0]+n[0]*L*0.32,m[1]+n[1]*L*0.32]);pts.push([m[0]+n[0]*L*0.08+u[0]*L*0.08,m[1]+n[1]*L*0.08+u[1]*L*0.08]);}pts.push([c[0]+u[0]*L,c[1]+u[1]*L]);for(var k=4;k>=1;k--){var m=[c[0]+u[0]*L*k/5,c[1]+u[1]*L*k/5];pts.push([m[0]-n[0]*L*0.08+u[0]*L*0.08,m[1]-n[1]*L*0.08+u[1]*L*0.08]);pts.push([m[0]-n[0]*L*0.32,m[1]-n[1]*L*0.32]);}
    var P=pts;LS(s,sol,[c,[c[0]+u[0]*L,c[1]+u[1]*L]]);var vs=[];for(var k=1;k<=4;k++){var m=[c[0]+u[0]*L*k/5,c[1]+u[1]*L*k/5];vs.push([m,[m[0]+n[0]*L*0.28,m[1]+n[1]*L*0.28]]);vs.push([m,[m[0]-n[0]*L*0.28,m[1]-n[1]*L*0.28]]);}clipIn(s,vs,P,sol.slice());LY(s,sol,P,0);}
  var bb=[bx,60];[[-2.6,70],[-0.5,72],[-1.6,60],[2.4,64],[0.7,66],[-3.0,50]].forEach(function(q){lobed([bb[0]+RR(R,-10,10),bb[1]+RR(R,-6,6)],q[0]*f+(f<0?PI:0)*0,q[1]);});
  // the branch and trunk
  var tr=[[bx-14,196],[bx-10,70],[bx+10,70],[bx+14,196]];LY(s,sol,tr,0);clipIn(s,[hatch(tr,3,f*80)],tr,sol.slice());
  LY(s,sol,tube(curve([[bx,74],[bx-f*60,72],[f>0?4:296,58]],6),function(u){return 7-u*3;}).P,1.6,0);
  air46(s,sol,R);return s;});

S('Starfruit slices on a board',['Five Points Each','Carambola for Breakfast','Cut Crosswise','Waxy Yellow Ridges','Stars Before Noon'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,150,156);
  function star(cx,cy,r,ry,g){var P=[];for(var k=0;k<10;k++){var a=-PI/2+k*PI/5,rr=k%2?r*0.55:r;P.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*ry]);}var Q=blob(P,3);var inn=[];for(var k=0;k<5;k++){var a=-PI/2+k*TAU/5;inn.push([[cx,cy],[cx+Math.cos(a)*r*0.7,cy+Math.sin(a)*r*0.7*ry]]);}LY(s,sol,EP(cx,cy,r*0.12,r*0.12*ry),0);clipIn(s,inn,Q,sol.slice());LY(s,sol,blob(P.map(function(p){return [cx+(p[0]-cx)*0.8,cy+(p[1]-cy)*0.8];}),3),0);LY(s,sol,Q,g||0,30);return Q;}
  // slices fanned in front
  for(var k=0;k<5;k++)star(80+k*34+(f<0?50:0),ty+6-(k%2)*8,RR(R,20,23),0.55,0);
  // the whole fruit with ridges, and the cut end showing a star
  var wx=150+f*70,wy=ty-26,L=RR(R,64,70);var P=prof45([wx-f*L,wy],[wx+f*L*0.7,wy-6],function(u){return 26*Math.sin(Math.max(0.05,u)*PI*0.9)+4;},24);
  var rg=[];for(var k=-2;k<=2;k++)rg.push(curve([[wx-f*L,wy],[wx-f*10,wy+k*9-3],[wx+f*L*0.7,wy-6]],8));clipIn(s,rg,P,sol.slice());
  var ce=[wx+f*L*0.55,wy-5];star(ce[0],ce[1],24,0.95,0);shX(s,sol,P,wx-f*L,wx-f*10,2,f*60);LY(s,sol,P,0);
  // knife and the board
  knife45(s,sol,[150-f*130,ty-20],[150-f*30,ty-40],4.2,36);
  var bd=[[20,ty+22],[30,ty-28],[270,ty-30],[282,ty+22]];var gr=[];for(var k=0;k<6;k++)gr.push(wave(24,278,ty-20+k*7,1.2,40,R()*6));clipIn(s,gr,bd,sol.slice());LY(s,sol,bd,0);LY(s,sol,[[20,ty+22],[20,ty+30],[282,ty+30],[282,ty+22]],1.6,90);
  onTable(s,R,ty,sol);return s;});

S('Honesty seed pods in a vase',['Silver Pennies','Moonwort in Winter','Paper Moons','Dried in the Hall','Seeds Showing Through'],function(R){
  var s=[],sol=[],f=f46(R),ty=RR(R,154,160),vx=150+f*RR(R,-8,8),vb=ty-2,vh=RR(R,52,58);
  // flat round translucent pods on wiry stems, seeds visible through
  var tips=[];for(var k=0;k<7;k++){var a=-PI/2+(k-3)*0.3+RR(R,-0.08,0.08),L=RR(R,90,120);tips.push([vx+Math.cos(a)*L*1.2,vb-vh+Math.sin(a)*L]);}
  tips.forEach(function(t,k){var b=[vx+(k-3)*2,vb-vh+4];var st=curve([b,lerp(b,t,0.5).map(function(v,i){return i?v:v+RR(R,-8,8);}),t],8);
    for(var j=0;j<3;j++){var c=st[Math.floor((0.55+j*0.2)*(st.length-1))],sd=j%2?1:-1,pc=[c[0]+sd*RR(R,12,16),c[1]-RR(R,0,6)];var rr=RR(R,9,12);var pod=EP(pc[0],pc[1],rr,rr*RR(R,0.8,0.95));[-1,0,1].forEach(function(d){LY(s,sol,EP(pc[0]+d*rr*0.4,pc[1]+d*1.5,2,1.6),1,0);});LS(s,sol,[[pc[0]-rr*0.9,pc[1]],[pc[0]+rr*0.9,pc[1]]]);LY(s,sol,pod,0);LS(s,sol,[c,[pc[0]-sd*rr,pc[1]]]);}
    LS(s,sol,st);});
  // tall stoneware jug-vase with a glaze drip pattern
  var vs=[[vx-18,vb-vh],[vx-14,vb-vh+10],[vx-30,vb-26],[vx-26,vb],[vx+26,vb],[vx+30,vb-26],[vx+14,vb-vh+10],[vx+18,vb-vh]];var dr=[];for(var x=vx-28;x<vx+28;x+=7)dr.push([[x,vb-vh+14],[x+1,vb-vh+26+RR(R,0,10)]]);dr.push([[vx-30,vb-vh+16],[vx+30,vb-vh+16]]);
  clipIn(s,dr,vs,sol.slice());shX(s,sol,vs,vx+f*8,vx+f*30,2,f*60);LY(s,sol,vs,0);LY(s,sol,EP(vx,vb-vh,18,4),0);
  // a few fallen pods and their papery outer cases on the table
  for(var k=0;k<3;k++){var x=vx+f*(60+k*28),y=ty+10+k%2*8;LY(s,sol,EP(x,y,10,5),0);LS(s,sol,[[x-9,y],[x+9,y]]);}
  onTable(s,R,ty,sol);return s;});

S('Physalis lanterns on a stem',['Chinese Lanterns','Orange Paper Husks','Bladder Cherry','Autumn Ribs Showing','Hung Out to Dry'],function(R){
  var s=[],sol=[],f=f46(R);
  // an arching stem with lanterns hanging under it, one husk skeletonised to show the berry
  var st=curve([[f>0?20:280,190],[150-f*60,40],[150+f*60,30],[f>0?280:20,70]],12);
  var L=[0.3,0.42,0.54,0.66,0.78,0.88];
  L.forEach(function(t,k){var c=st[Math.floor(t*(st.length-1))],h=RR(R,40,48),w=h*0.48,top=[c[0],c[1]+8],bot=[c[0]+RR(R,-4,4),c[1]+8+h];
    LS(s,sol,[c,top]);var P=[];for(var j=0;j<=12;j++){var u=j/12,ww=w*Math.sin(Math.pow(u,0.8)*PI)*(1-0.1*u);P.push([top[0]+(bot[0]-top[0])*u+ww,top[1]+(bot[1]-top[1])*u]);}for(var j=12;j>=0;j--){var u=j/12,ww=w*Math.sin(Math.pow(u,0.8)*PI)*(1-0.1*u);P.push([top[0]+(bot[0]-top[0])*u-ww,top[1]+(bot[1]-top[1])*u]);}
    var rb=[];for(var j=-2;j<=2;j++)rb.push(curve([top,[top[0]+j*w*0.45,(top[1]+bot[1])/2],bot],6));
    if(k===2){var m=[(top[0]+bot[0])/2,top[1]+h*0.55];LY(s,sol,EP(m[0],m[1],w*0.42,w*0.42),1.4,f*40);var net=[];A(net,hatch(P,4,30));A(net,hatch(P,4,-30));clipIn(s,net.concat(rb),P,sol.slice());LY(s,sol,P,0);}
    else{clipIn(s,rb.concat([hatch(P,2.4,f*(20+k*10))]),P,sol.slice());LY(s,sol,P,0);}
    if(k%2)leaf46(s,sol,c,[c[0]+f*RR(R,22,30),c[1]-RR(R,14,22)],7,0);});
  LY(s,sol,tube(st,function(u){return 2.6-u*1;}).P,0);
  // a wall of lime-washed planks with a nail
  var bg=[];for(var x=4;x<296;x+=RR(R,26,32)){bg.push([[x,4],[x,196]]);}bg.push(rows(4,296,8,194,RR(R,9,12)));behind(s,bg,sol);return s;});

S('Snake\'s head fritillary',['Chequered Bells','Water Meadow, April','Nodding Purple','Squares on a Petal','Old River Field'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,182,188);
  // three big nodding bells with a chequer pattern, slender stems, grass leaves
  var fl=[[150-f*60,72,1],[150+f*40,58,1],[150+f*104,104,0]];
  fl.forEach(function(q,k){var x=q[0],y=q[1],sz=k===0?30:k===1?34:24;var top=[x,y],bot=[x+f*sz*0.4,y+sz*1.4];
    var st=curve([[x-f*20+RR(R,-8,8),gy],[x-f*24,y+30],[x-f*16,y-26],top],10);LS(s,sol,st);
    var bc=[x+f*sz*0.15,y+sz*0.85];var P=blob([[x,y],[x+sz*0.32,y+sz*0.25],[bc[0]+sz*0.5,bc[1]],[bc[0]+sz*0.48,bc[1]+sz*0.55],[bc[0]+sz*0.2,bc[1]+sz*0.72],[bc[0],bc[1]+sz*0.6],[bc[0]-sz*0.2,bc[1]+sz*0.72],[bc[0]-sz*0.48,bc[1]+sz*0.55],[bc[0]-sz*0.5,bc[1]],[x-sz*0.32,y+sz*0.25]],5);
    var ch=[];A(ch,hatch(P,sz*0.16,40));A(ch,hatch(P,sz*0.16,-40));var cells=[];for(var j=0;j<3;j++)cells.push(curve([[x+(j-1)*sz*0.22,y+2],[bc[0]+(j-1)*sz*0.36,bc[1]],[bc[0]+(j-1)*sz*0.3,bc[1]+sz*0.66]],6));
    clipIn(s,ch.concat(cells),P,sol.slice());LY(s,sol,P,0);});
  for(var k=0;k<7;k++){var b0=[RR(R,20,280),gy],a=-PI/2+RR(R,-0.5,0.5);var tip=[b0[0]+Math.cos(a)*RR(R,80,130),b0[1]+Math.sin(a)*RR(R,70,120)];LY(s,sol,prof45(b0,tip,function(u){return 2.4*(1-u)+0.4;},10),0);}
  // meadow grass and a willow line far behind
  var bg=[];bg.push([[4,gy-60],[296,gy-60]]);for(var k=0;k<5;k++){var tx=30+k*62;bg.push(scallop(tx,gy-74,22,14,7,0.12));}
  for(var y=gy-56;y<196;y+=6)bg.push(fringe(4,296,y,4,RR(R,6,9),R));behind(s,bg,sol);sky(s,R,gy-61,sol);return s;});

S('Saffron crocus in a field',['Three Red Threads','Picking Before Sunrise','Purple Field in October','Worth Its Weight','Stigmas by Hand'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,152,158);
  // two big crocus flowers in front with red stigmas hanging out, then rows of smaller ones behind
  function crocus(x,b,sz,big){var top=b-sz*2.2;var pet=[];for(var k=0;k<3;k++){var a=-PI/2+(k-1)*0.55;var tip=[x+Math.cos(a)*sz*1.3,top+Math.sin(a)*sz*0.8];pet.push(lens([x,top+sz*0.9],tip,sz*0.42));}
    if(big){for(var k=0;k<3;k++){var a=-PI/2+(k-1)*0.9;LY(s,sol,prof45([x,top+sz*0.2],[x+Math.cos(a)*sz*1.3,top+sz*0.2+Math.abs(Math.sin(a))*sz*0.3+sz*0.6],function(u){return 1.4;},8),1,0);}
      [[x-sz*0.5,top+sz*0.3],[x+sz*0.5,top+sz*0.3]].forEach(function(p){LY(s,sol,lens([x,top+sz*0.6],p,2.4),0);});}
    pet.forEach(function(P,k){if(big&&k===1)clipIn(s,[hatch(P,1.8,30+k*30)],P,sol.slice());LY(s,sol,P,0);});
    LY(s,sol,prof45([x,b],[x,top+sz*0.8],function(u){return sz*0.12;},6),0);for(var k=0;k<3;k++){var a=-PI/2+(k-1)*0.25;LS(s,sol,[[x+(k-1)*3,b],[x+Math.cos(a)*sz*1.8,b+Math.sin(a)*sz*1.6]]);}}
  crocus(150-f*48,190,30,1);crocus(150+f*64,186,26,1);
  for(var r=0;r<2;r++){var yb=gy+8+r*14,sz=7+r*3;for(var x=14+r*8;x<290;x+=RR(R,34,42)+r*8){if(Math.abs(x-(150-f*48))<40&&r>1)continue;crocus(x,yb,sz,0);}}
  // basket of picked flowers and terraced hills
  var bx=150+f*120,bb=192;var bk=[[bx-26,bb-30],[bx+26,bb-30],[bx+20,bb],[bx-20,bb]];LS(s,sol,arc(bx,bb-30,24,22,PI,TAU));var wv=[];for(var y=bb-26;y<bb;y+=5)wv.push(wave(bx-26,bx+26,y,1.6,8,y));clipIn(s,wv,bk,sol.slice());LY(s,sol,bk,0);
  var bg=[];hills(bg,R,gy,RR(R,40,56),RR(R,5,6),[],RR(R,-30,30));bg.push([[4,gy],[296,gy]]);bg.push(furrows([],R,gy,24,150)[1]);for(var y=gy+4;y<196;y+=6)bg.push(fringe(4,296,y,3,RR(R,7,10),R));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Grass tree in the bush',['Black Boy of the Heath','Spear Above the Skirt','After the Fire','Five Hundred Years Slow','Kangaroo Paw Country'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,170,176),tx=150+f*RR(R,-12,8),th=RR(R,62,72);
  // tall flower spike rising out of a fountain of fine leaves on a blackened trunk
  var top=gy-th,sp0=[tx,top-40],sp1=[tx+f*6,6];var spike=prof45([tx,top-60],sp1,function(u){return u<0.15?2:4.2;},16);var bud=[];for(var y=sp1[1]+4;y<top-80;y+=3)bud.push([[tx-4+f*(y-sp1[1])*0.04,y],[tx+4+f*(y-sp1[1])*0.04,y+1.5]]);
  clipIn(s,bud,spike,sol.slice());LY(s,sol,spike,0);
  var fan=[];for(var k=0;k<28;k++){var a=-PI/2+(k-13.5)/13.5*1.6+RR(R,-0.05,0.05),L=RR(R,52,74),c=[tx,top+4];var tip=[c[0]+Math.cos(a)*L,c[1]+Math.sin(a)*L*0.9+Math.pow(Math.abs(a+PI/2),2)*18];fan.push(curve([c,[c[0]+Math.cos(a)*L*0.6,c[1]+Math.sin(a)*L*0.6],tip],5));}
  fan.forEach(function(st){LS(s,sol,st);});
  var sk=[[tx-26,top+10],[tx-30,top+40],[tx+30,top+40],[tx+26,top+10]];var sh=[];for(var x=tx-28;x<tx+28;x+=3)sh.push([[x,top+10],[x+RR(R,-2,2),top+42]]);clipIn(s,sh,sk,sol.slice());sol.push(sk);
  var tr=[[tx-14,gy],[tx-16,top+30],[tx+16,top+30],[tx+14,gy]];LY(s,sol,tr,1.6,f*60);
  // other plants: a smaller grass tree, banksia shrubs, burnt stumps
  var t2=tx-f*110,h2=26;for(var k=0;k<16;k++){var a=-PI/2+(k-7.5)/7.5*1.5,L=RR(R,26,34);LS(s,sol,[[t2,gy-h2],[t2+Math.cos(a)*L,gy-h2+Math.sin(a)*L*0.9+Math.abs(a+PI/2)*10]]);}LY(s,sol,RP(t2-8,gy-h2,t2+8,gy),1.6,60);
  for(var k=0;k<3;k++){var bx=tx+f*(70+k*34),bb=gy+RR(R,0,10);var P=scallop(bx,bb-16,RR(R,18,24),16,8,0.15);P.pop();P=P.filter(function(p){return p[1]<=bb;});var cone=EP(bx+RR(R,-6,6),bb-26,4,8);LY(s,sol,cone,1.2,0);LY(s,sol,P,2.6,RR(R,30,60));}
  var bg=[];gnd(bg,R,gy);for(var k=0;k<5;k++){var ex=RR(R,10,290);bg.push([[ex,gy],[ex+RR(R,-3,3),gy-RR(R,50,100)]]);bg.push([[ex,gy-40],[ex+RR(R,-20,20),gy-RR(R,60,90)]]);}
  behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Wollemi pine',['Found in a Canyon, 1994','Older Than Flowers','Bubbling Bark','Dinosaur Tree','Hidden Gorge Conifer'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,176,182),tx=150+f*RR(R,-8,8);
  // multi-stemmed tree: several straight trunks, branches in whorls ending in dangling foliage strands
  var stems=[[tx,8],[tx-f*24,30],[tx+f*20,46]];
  stems.forEach(function(q,i){var x=q[0],t=q[1],w=6-i;var T=[[x-w,gy],[x-w*0.6,t],[x+w*0.6,t],[x+w,gy]];var bu=[];for(var y=t+10;y<gy-4;y+=RR(R,7,10))bu.push(EP(x+RR(R,-w*0.4,w*0.4),y,1.6,1.2));
    for(var y=t+12;y<gy-50;y+=RR(R,22,26)){[-1,1].forEach(function(d){var L=RR(R,30,52)*(1-(y-t)/(gy-t)*0.3),e=[x+d*L,y+RR(R,4,10)];var br=[[x,y],e];var str=[];for(var k=0;k<3;k++){var c=lerp([x,y],e,0.35+k*0.28);var fl=[];var len=RR(R,16,24);for(var j=0;j<=6;j++){var yy=c[1]+j*len/6;fl.push([c[0]+(j%2?2.4:-2.4),yy]);}str.push(fl);}str.forEach(function(st){LS(s,sol,st);});LS(s,sol,br);});}
    bu.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,T,0);});
  // sandstone gorge walls on both sides, ferns at the foot
  [[4,1],[296,-1]].forEach(function(q){var x0=q[0],d=q[1];var W=[[x0,4],[x0+d*RR(R,34,46),4],[x0+d*RR(R,26,36),60],[x0+d*RR(R,40,54),110],[x0+d*RR(R,30,40),gy],[x0,gy]];var st=[];for(var y=14;y<gy;y+=RR(R,9,12))st.push([[x0,y],[x0+d*60,y+RR(R,-3,3)]]);clipIn(s,st,W,sol.slice());LY(s,sol,W,0);});
  for(var k=0;k<4;k++){var fx=RR(R,60,240);if(Math.abs(fx-tx)<30)continue;for(var j=0;j<3;j++){var a=-PI/2+(j-1)*0.6;LS(s,sol,fern([fx,gy+8],[fx+Math.cos(a)*14,gy-14],[fx+Math.cos(a)*30,gy+8+Math.sin(a)*34],30));}}
  var bg=[];gnd(bg,R,gy);behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Ombú tree on the pampas',['Lone Shade on the Plain','Gaucho\'s Landmark','Roots Like Benches','Grass to the Horizon','Afternoon Siesta'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,148,154),tx=150+f*RR(R,-20,-8);
  // huge buttressed trunk with roots spreading over the ground, wide umbrella crown
  var rt=[];for(var k=0;k<6;k++){var d=(k-2.5)/2.5,e=[tx+d*RR(R,70,90),gy+RR(R,14,30)];rt.push(tube(curve([[tx+d*20,gy-10],[tx+d*44,gy+4],e],6),function(u){return 7*(1-u)+1.2;}).P);}
  rt.forEach(function(P){LY(s,sol,P,1.8,f*40);});
  var T=blob([[tx-40,gy+6],[tx-28,gy-30],[tx-20,gy-70],[tx-30,gy-96],[tx+30,gy-96],[tx+22,gy-70],[tx+30,gy-30],[tx+44,gy+6]],5);var fs=[];for(var k=-3;k<=3;k++)fs.push(curve([[tx+k*10,gy+4],[tx+k*7,gy-40],[tx+k*9,gy-94]],6));clipIn(s,fs,T,sol.slice());shX(s,sol,T,tx+f*6,tx+f*44,2.4,f*80);
  var limbs=[];[[-1,0.3],[1,0.2],[-1,0.9],[1,0.8]].forEach(function(q){var b=[tx+q[0]*14,gy-90],e=[tx+q[0]*RR(R,70,110),gy-RR(R,104,120)-q[1]*10];limbs.push(tube(curve([b,lerp(b,e,0.5).map(function(v,i){return i?v-14:v;}),e],6),function(u){return 7-u*4;}).P);});
  var cr=scallop(tx,gy-124,RR(R,124,136),RR(R,34,40),RI(R,18,22),0.08);cr.pop();cr=cr.filter(function(p){return p[1]<gy-100;}).concat([[tx+120,gy-104],[tx-120,gy-104]]);
  var under=[];for(var k=0;k<3;k++)under.push([[tx-118+k*6,gy-108+k*3],[tx+118-k*6,gy-108+k*3]]);
  LY(s,sol,T,0);limbs.forEach(function(P){LY(s,sol,P,1.4,f*30);});var ch=[];H(ch,cr,RR(R,3.4,4),f*20);clipIn(s,ch.concat(under),cr,sol.slice());LY(s,sol,cr,0);
  // a gaucho's horse tethered? no animals: just a saddle on a root and a fence line to the horizon
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(comb(tx+f*120>150?200:4,tx+f*120>150?296:100,gy-1,10,12));for(var y=gy+4,g=3;y<196;y+=g,g*=1.12)bg.push(fringe(4,296,y,Math.min(5,g*0.6),RR(R,6,9),R));
  behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Pele tower on a hill',['Border Keep','Watch for the Reivers','Three Storeys of Stone','Beacon on the Roof','Fell Above the Burn'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,150,156),tx=150+f*RR(R,-20,-6),w=RR(R,40,44),th=RR(R,112,120),top=gy-th;
  // square stone tower with battlements, a gabled cap house, slit windows, a barmkin wall
  var bt=[[tx-w-4,top]];for(var k=0;k<6;k++){var x0=tx-w-4+k*(2*w+8)/6;bt.push([x0,top-10],[x0+(2*w+8)/12,top-10],[x0+(2*w+8)/12,top],[x0+(2*w+8)/6,top]);}
  var cap=[[tx-w*0.5,top],[tx-w*0.5,top-20],[tx,top-38],[tx+w*0.5,top-20],[tx+w*0.5,top]];LY(s,sol,RP(tx+f*w*0.2-3,top-46,tx+f*w*0.2+3,top-30),0);LY(s,sol,cap,1.8,f*40);
  LY(s,sol,bt,0);LY(s,sol,RP(tx-w-6,top,tx+w+6,top+6),1.4,0);
  [[0,top+24],[0,top+56],[-w*0.5,top+86],[w*0.5,top+40]].forEach(function(q){var x=tx+q[0],y=q[1];LY(s,sol,RP(x-2.5,y,x+2.5,y+16),1,90);});
  var dr=archP(tx-f*w*0.4,gy,8,10);LY(s,sol,dr,1.4,90);
  var T=RP(tx-w,top+6,tx+w,gy);var stn=[brickS(tx-w,top+6,tx+w,gy,RR(R,11,13),RR(R,7,8))];clipIn(s,stn,T,sol.slice());shX(s,sol,T,tx+f*w*0.3,tx+f*w,2.4,90);LY(s,sol,T,0);
  var bw0=tx+f*w,bw1=tx+f*(w+110);var bw=RP(Math.min(bw0,bw1),gy-26,Math.max(bw0,bw1),gy);clipIn(s,[brickS(Math.min(bw0,bw1),gy-26,Math.max(bw0,bw1),gy,14,7)],bw,sol.slice());LY(s,sol,bw,0);
  LY(s,sol,RP(Math.min(bw0,bw1),gy-30,Math.max(bw0,bw1),gy-26),0);
  // the hill, a stream at its foot, sheep-cropped grass and fells behind
  var bg=[];var hl=[[4,gy+20],[60,gy+6],[tx-60,gy],[tx+150,gy+2],[296,gy+16]];bg.push(curve(hl,6));
  var fell=[];hills(fell,R,gy-10,RR(R,40,60),RR(R,5,6),[],RR(R,30,50)*sgn(R));A(bg,fell);
  bg.push(rows(4,296,gy+24,195,RR(R,6,7)));bg.push(wave(4,296,gy+40,2,30,R()*6));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Hamam with domed roofs',['Light Through the Stars','Steam Under the Domes','Bath Day','Glass Eyes in Lead','Old City Bathhouse'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,166,172),cx=150+f*RR(R,-6,6);
  // a big central dome studded with glass star-holes, smaller domes around, arcaded entrance
  var dw=RR(R,54,60),dy=gy-70;
  var dm=[[cx-dw,dy]].concat(arc(cx,dy,dw,dw*0.8,PI,TAU)).concat([[cx+dw,dy]]);var ey=[];for(var r=0;r<3;r++)for(var k=0;k<6-r;k++){var a=PI+(k+0.5)*PI/(6-r),rr=dw*(0.8-r*0.22),p=[cx+Math.cos(a)*rr,dy+Math.sin(a)*rr*0.8];ey.push(p);}
  ey.forEach(function(p){LY(s,sol,EP(p[0],p[1],2.6,2.2),0);});LY(s,sol,[[cx-3,dy-dw*0.8],[cx-2,dy-dw*0.8-10],[cx+2,dy-dw*0.8-10],[cx+3,dy-dw*0.8]],0);
  var rings=[];for(var k=1;k<4;k++)rings.push(arc(cx,dy,dw*(1-k*0.22),dw*0.8*(1-k*0.22),PI,TAU));clipIn(s,rings,dm,sol.slice());shX(s,sol,dm,cx+f*dw*0.3,cx+f*dw,2.2,f*60);LY(s,sol,dm,0);
  LY(s,sol,RP(cx-dw-6,dy,cx+dw+6,dy+8),1.4,0);
  [[-1,0.55],[1,0.5]].forEach(function(q){var x=cx+q[0]*(dw+40),r=dw*q[1],y=dy+16;var d=[[x-r,y]].concat(arc(x,y,r,r*0.8,PI,TAU)).concat([[x+r,y]]);var ey2=[];for(var k=0;k<4;k++){var a=PI+(k+0.5)*PI/4;ey2.push(EP(x+Math.cos(a)*r*0.6,y+Math.sin(a)*r*0.5,2,1.8));}ey2.forEach(function(P){LY(s,sol,P,0);});shX(s,sol,d,x+f*r*0.3,x+f*r,2.4,f*60);LY(s,sol,d,0);});
  // entrance: arcade of pointed arches on the lower wall
  for(var k=0;k<5;k++){var x=cx-60+k*30;var ar=gothic(x,gy,9,22);LY(s,sol,ar,2.2,90);}
  var wl=RP(cx-dw-70,dy+8,cx+dw+70,gy);clipIn(s,[brickS(cx-dw-70,dy+8,cx+dw+70,gy,20,8)],wl,sol.slice());LY(s,sol,wl,0);
  // minaret-like chimney behind, cobbled square in front
  var mx=cx-f*(dw+100);LY(s,sol,[[mx-6,dy+10],[mx-6,dy-60],[mx,dy-78],[mx+6,dy-60],[mx+6,dy+10]],1.6,90);
  cobbles(s,R,gy,sol);sky(s,R,gy-1,sol);return s;});

S('Wind catchers on rooftops',['Towers That Breathe','Cool Air Down the Shaft','Yazd at Noon','Badgir Skyline','Desert City Roofs'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,166,172);
  // a cluster of tall rectangular towers with vertical slotted vents, flat mud-brick roofs stepping back
  var tw=[[150-f*40,RR(R,26,32),22],[150+f*36,RR(R,48,56),18],[150-f*110,RR(R,60,68),15],[150+f*108,RR(R,70,78),13]];
  tw.forEach(function(q,i){var x=q[0],t=q[1],w=q[2],b=gy-58+i*4;var T=RP(x-w,t,x+w,b);var sl=[];for(var k=0;k<4;k++){var sx=x-w+4+k*(2*w-8)/3;sl.push(RP(sx-2.4,t+8,sx+2.4,t+40));}
    sl.forEach(function(P){LY(s,sol,P,1,90);});LY(s,sol,RP(x-w-3,t-4,x+w+3,t+2),1.2,0);LY(s,sol,RP(x-w-2,t+46,x+w+2,t+50),0);
    var mud=[];for(var k=0;k<14;k++)mud.push([[x+RR(R,-w,w-4),RR(R,t+54,b)],[x+RR(R,-w,w),RR(R,t+54,b)].map(function(v,j){return v;})]);clipIn(s,[hatch(T,RR(R,6.5,7.5),f*(70+i*8))],T,sol.slice());LY(s,sol,T,0);});
  // houses below with domed roofs and small windows, parapet walls
  var hs=[[150-f*20,96,gy-58],[150+f*96,70,gy-48],[150-f*118,66,gy-44]];
  hs.forEach(function(q,i){var x=q[0],w=q[1]/2,t=q[2];var H0=RP(x-w,t,x+w,gy);LY(s,sol,[[x-16,t],[x-16,t-4]].concat(arc(x,t-4,16,12,PI,TAU)).concat([[x+16,t-4],[x+16,t]]),2.2,f*40);
    for(var k=0;k<2;k++){var wx=x-w+16+k*(2*w-32);LY(s,sol,archP(wx,t+30,4,8),1.2,90);}LY(s,sol,archP(x,gy,8,14),1.6,90);
    clipIn(s,[hatch(H0,7.5,f*20)],H0,sol.slice());LY(s,sol,H0,0);});
  // dusty street and pale sky
  var bg=[];gnd(bg,R,gy,RR(R,5,6),RR(R,6,12));behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});

S('Sea smoke over a harbour',['Minus Fifteen at Dawn','Steam Off the Water','Boats in the Vapour','Arctic Morning','Frost Fog Rising'],function(R){
  var s=[],sol=[],f=f46(R),wy=RR(R,120,126);
  // fishing boats moored, wisps of steam rising from the water between them
  var bt=[[150-f*60,wy+30,1.2],[150+f*60,wy+14,0.9],[150+f*130,wy+44,1]];
  bt.forEach(function(q){var x=q[0],y=q[1],k=q[2],L=60*k,H=14*k;var hl=[[x-L,y-H],[x+L,y-H],[x+L*0.8,y],[x-L*0.85,y]];var wh=RP(x-L*0.2,y-H-24*k,x+L*0.3,y-H);LY(s,sol,RP(x-L*0.1,y-H-20*k,x+L*0.2,y-H-12*k),1,0);LY(s,sol,wh,0);LY(s,sol,RP(x-2,y-H-60*k,x+2,y-H-24*k),0);LS(s,sol,[[x,y-H-60*k],[x-L*0.5,y-H]]);
    LY(s,sol,hl,2.2,f*10);LS(s,sol,wave(x-L-4,x+L+4,y+3,1,10,R()*6));});
  // wisps: columns of curling vapour standing on the water
  for(var k=0;k<9;k++){var x=14+k*34+RR(R,-6,6),y0=wy+RR(R,14,66),h=RR(R,40,70);var p=[];for(var t=0;t<=1.001;t+=0.08)p.push([x+Math.sin(t*PI*3+k)*6*t+t*8*f,y0-t*h]);LS(s,sol,p);LS(s,sol,p.map(function(q){return [q[0]+4,q[1]+2];}));}
  // harbour wall with bollards and snow, warehouses behind
  var qy=wy-2;var qw=RP(4,qy-16,f>0?140:296,qy);if(f<0)qw=RP(160,qy-16,296,qy);clipIn(s,[brickS(qw[0][0],qy-16,qw[1][0],qy,16,6)],qw,sol.slice());LY(s,sol,qw,0);
  for(var k=0;k<4;k++){var x=qw[0][0]+14+k*36;LY(s,sol,[[x-4,qy-16],[x-4,qy-22],[x+4,qy-22],[x+4,qy-16]],0);}
  var bg=[];for(var k=0;k<6;k++){var x=10+k*48,w=RR(R,20,24),h=RR(R,26,40);bg.push([[x,qy-16],[x,qy-16-h],[x+w,qy-16-h-12],[x+2*w,qy-16-h],[x+2*w,qy-16]]);bg.push(win([],x+w-5,qy-16-h+6,10,10,0)[0]);}
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5.5,6.5),0.8));behind(s,bg,sol);sky(s,R,wy-1,sol);return s;});

S('Pressure ridges on a frozen lake',['The Ice Is Singing','Plates Pushed Up','Thirty Below','Blue Slabs Tilted','Midwinter Crossing'],function(R){
  var s=[],sol=[],f=f46(R),hy=RR(R,78,86);
  // a ridge of broken ice slabs zigzagging from the foreground to the far shore
  var path=[];for(var k=0;k<=8;k++){var t=k/8;path.push([150+f*(-110+Math.sin(t*5)*30)+t*f*170,196-t*(196-hy-6)]);}
  for(var k=0;k<path.length-1;k++){var a=path[k],b=path[k+1],t=k/8,sz=34*(1-t*0.75);for(var j=0;j<3;j++){var c=lerp(a,b,j/3),tilt=RR(R,-0.7,0.7);var P=[[c[0]-sz*0.6,c[1]],[c[0]-sz*0.4+tilt*sz,c[1]-sz*RR(R,0.6,1)],[c[0]+sz*0.5+tilt*sz,c[1]-sz*RR(R,0.5,0.9)],[c[0]+sz*0.6,c[1]]];var fc=P.slice(1,3).concat([[c[0]+tilt*sz*0.3,c[1]-sz*0.2]]);LY(s,sol,P,0);clipIn(s,[hatch(P,Math.max(1.6,3-t*1.4),f*(40+j*30))],P,sol.slice());}}
  // a small hut on the ice, an auger hole and sled near the front
  var hx=150-f*90,hb=150;LY(s,sol,[[hx-22,hb-26],[hx,hb-40],[hx+22,hb-26]],1.6,f*40);LY(s,sol,RP(hx-6,hb-18,hx+6,hb),1.4,90);LY(s,sol,RP(hx-18,hb-26,hx+18,hb),0);s.push(brickS(hx-18,hb-26,hx+18,hb,12,6));
  LY(s,sol,EP(hx+f*40,hb+14,7,3),1,0);var sx=150+f*100;LY(s,sol,RP(sx-22,176,sx+22,182),1.4,0);LS(s,sol,[[sx-26,186],[sx+22,186],[sx+28,182]]);
  // the ice: cracks and snow streaks in perspective; forest and hills on the far shore
  var bg=[];for(var y=hy+4,g=2.4;y<196;y+=g,g*=1.16)bg.push([[4,y],[296,y]]);for(var k=0;k<5;k++){var x=RR(R,10,290),y=RR(R,hy+20,190);bg.push([[x,y],[x+RR(R,-30,30),y+RR(R,-8,8)],[x+RR(R,-50,50),y+RR(R,-4,10)]]);}
  bg.push([[4,hy],[296,hy]]);var tl=[[4,hy]];for(var x=4;x<296;x+=RR(R,5,8))tl.push([x+2,hy-RR(R,8,16)],[x+4,hy-2]);tl.push([296,hy]);bg.push(tl);
  hills(bg,R,hy-6,RR(R,22,30),RR(R,4.6,5.4),[],RR(R,-30,30));behind(s,bg,sol);sky(s,R,hy-1,sol);return s;});

S('Flail on a threshing floor',['Swing and Strike','Grain from the Straw','Barn Doors Open Wide','Two Sticks and a Thong','Winter Work in the Barn'],function(R){
  var s=[],sol=[],f=f46(R),fy=RR(R,160,166),cx=150+f*RR(R,-10,4);
  // two flails: one lying, one propped; sheaves on the floor; straw and grain heaps
  var p0=[cx-f*90,fy+20],p1=[cx+f*10,fy-4];var h=strip45(p0,p1,3,3);LY(s,sol,h,0);var sw0=[p1[0]+f*6,p1[1]-2],sw1=[sw0[0]+f*64,sw0[1]+18];LS(s,sol,[[p1[0],p1[1]],sw0]);LY(s,sol,strip45(sw0,sw1,4.2,4.2),1.4,f*20);
  var q0=[cx+f*90,fy-2],q1=[cx+f*74,fy-120];LY(s,sol,strip45(q0,q1,3,2.6),0);var ss0=[q1[0]-f*4,q1[1]-2],ss1=[q1[0]-f*40,q1[1]+46];LS(s,sol,[q1,ss0]);LY(s,sol,strip45(ss0,ss1,4,4),1.4,f*-40);
  for(var k=0;k<3;k++){var sx=cx-f*(10+k*40),sb=fy-6+k*6;var sh=[[sx-12,sb],[sx-6,sb-30],[sx-16,sb-56],[sx+16,sb-56],[sx+6,sb-30],[sx+12,sb]];var st=[];for(var x=sx-14;x<sx+14;x+=2.4)st.push([[x,sb-56],[x+(x-sx)*0.1,sb]]);clipIn(s,st,sh,sol.slice());LY(s,sol,sh,0);LY(s,sol,RP(sx-8,sb-32,sx+8,sb-28),1,0);}
  var gh=[[cx+f*20,fy+18]].concat(arc(cx+f*40,fy+18,24,10,PI,TAU));var dots=[];for(var k=0;k<20;k++)dots.push([[cx+f*40+RR(R,-18,18),fy+16-RR(R,0,7)],[cx+f*40+RR(R,-18,18)+1,fy+15-RR(R,0,7)]]);clipIn(s,dots,gh,sol.slice());LY(s,sol,gh,0);
  // barn interior: great doors open to a field, timber posts and braces, threshing floor of boards
  var dx0=cx-60,dx1=cx+60,dt=30;var op=RP(dx0,dt,dx1,fy-30);var fld=[];hills(fld,R,fy-60,30,4,[],30);fld.push([[dx0,fy-60],[dx1,fy-60]]);fld.push(rows(dx0,dx1,fy-56,fy-32,5));clipIn(s,fld,op,sol.slice());LY(s,sol,op,0);
  [dx0-12,dx1+12].forEach(function(x,i){LY(s,sol,RP(x-6,10,x+6,fy),1.6,90);LS(s,sol,[[x,40],[x+(i?40:-40),10]]);});LY(s,sol,RP(4,8,296,16),1.6,0);
  var bg=[];floorS(bg,R,fy,18);bg.push(rows(4,296,22,fy-4,RR(R,10,12)));behind(s,bg,sol);return s;});

S('Milk churn stand by a lane',['Collection at Seven','Waiting for the Lorry','Three Churns and a Lid','Dairy Lane, Hedges High','Morning Milk Run'],function(R){
  var s=[],sol=[],f=f46(R),gy=RR(R,160,166),sx=150+f*RR(R,-34,-26),st=gy-42;
  // churns standing on a brick-and-slab platform at lorry height
  for(var k=0;k<3;k++){var x=sx-40+k*40+RR(R,-2,2),b=st-1,h=RR(R,50,56),r=14;var nk=[[x-7,b-h],[x-7,b-h+8],[x-r,b-h+20],[x-r,b],[x+r,b],[x+r,b-h+20],[x+7,b-h+8],[x+7,b-h]];
    LY(s,sol,EP(x,b-h-4,9,3),0);LY(s,sol,RP(x-9,b-h-4,x+9,b-h),1.2,0);[-1,1].forEach(function(d){LS(s,sol,arc(x+d*r,b-h+24,4,5,d>0?-PI/2:PI/2,d>0?PI/2:1.5*PI));});
    var bd=[[[x-r,b-h+30],[x+r,b-h+30]],[[x-r,b-8],[x+r,b-8]]];clipIn(s,bd,nk,sol.slice());shX(s,sol,nk,x+f*4,x+f*r,1.8,90);LY(s,sol,nk,0);}
  var slab=RP(sx-70,st,sx+70,st+6);LY(s,sol,slab,1.6,0);var pl=RP(sx-62,st+6,sx+62,gy);clipIn(s,[brickS(sx-62,st+6,sx+62,gy,16,7)],pl,sol.slice());LY(s,sol,pl,0);
  // a five-bar gate beside it, and a hedge with a tree
  var gx=sx+f*80,gw=f*90;var gt=[];for(var k=0;k<5;k++)gt.push([[gx,gy-12-k*9],[gx+gw,gy-12-k*9]]);gt.push([[gx,gy-12],[gx+gw,gy-48]]);gt.forEach(function(q){LY(s,sol,strip45(q[0],q[1],1.4,1.4),0);});
  LY(s,sol,RP(Math.min(gx,gx)-3,gy-56,gx+3,gy),1.2,90);LY(s,sol,RP(gx+gw-3,gy-56,gx+gw+3,gy),1.2,90);
  // lane: two wheel ruts with grass down the middle, hedge banks
  var bg=[];var hd=scallopRows(4,296,gy-70,gy-34,RR(R,16,20),8);bg.push(hd);bg.push([[4,gy-34],[296,gy-34]]);
  var tx=f>0?250:50;bg.push([[tx-4,gy-70],[tx-3,gy-100]]);bg.push([[tx+4,gy-70],[tx+3,gy-100]]);bg.push(scallop(tx,gy-110,34,24,10,0.12));
  bg.push([[4,gy],[296,gy]]);furrows(bg,R,gy,10,150);for(var y=gy+6;y<196;y+=6)bg.push(fringe(4,296,y,2.4,9,R));behind(s,bg,sol);sky(s,R,gy-71,sol);return s;});
// ---- batch 46 master: a townscape with structures (type 5), built on a diagonal ----
MASTER={name:'Cliff village stacked over a cove',titles:['Houses Down to the Water','Steps Between the Roofs','Cove Under the Bell Tower','Washing on the Terraces','Afternoon Ferry Due','Every Roof a Doorstep'],build:function(R){
  var s=[],sol=[],f=f46(R);function X(x){return f>0?x:300-x;}function Pt(x,y){return [X(x),y];}function Pg(P){return P.map(function(p){return Pt(p[0],p[1]);});}
  var hy=RR(R,96,104);function sx(y){return 64+(y-12)*0.98;}
  // boats in the cove (front-most on the water) and a jetty from the foot of the cliff
  [[230,150,1],[262,124,0.7],[200,182,1.1]].forEach(function(q){var x=q[0],y=q[1],k=q[2],L=26*k;LY(s,sol,Pg([[x-L,y-6*k],[x+L,y-7*k],[x+L*0.8,y],[x-L*0.8,y]]),1.8,f*10);LS(s,sol,Pg([[x,y-6*k],[x,y-34*k]]));LY(s,sol,Pg([[x+1,y-32*k],[x+1,y-10*k],[x+L*0.8,y-10*k]]),0);LS(s,sol,wave(X(x-L-6)<X(x+L+6)?X(x-L-6):X(x+L+6),X(x-L-6)<X(x+L+6)?X(x+L+6):X(x-L-6),y+3,1,10,R()*6));});
  var jy=178,j0=sx(jy)-8;var jt=Pg([[j0,jy-4],[j0+60,jy-4],[j0+60,jy],[j0,jy]]);LY(s,sol,jt,0);for(var x=j0+6;x<j0+60;x+=12)LY(s,sol,Pg([[x,jy],[x+3,jy],[x+3,jy+14],[x,jy+14]]),1,90);
  // houses on stepped terraces, nearest (lowest) first
  var rows=[186,152,118,84,50],tower=false;
  rows.forEach(function(yb,ri){var xe=sx(yb)-28,x=6+RR(R,0,10)+(ri%2)*8;
    while(x<xe-22){var w=Math.min(xe-x,RR(R,26,40)),h=RR(R,20,30)+(ri===4?4:0),rf=pick(R,['gable','flat','hip']);
      if(!tower&&ri===4&&x>40){tower=true;var tx=x+12;LY(s,sol,Pg([[tx-10,yb-74],[tx,yb-92],[tx+10,yb-74]]),1.6,f*30);LY(s,sol,Pg([[tx-6,yb-62]]).concat(arc(X(tx),yb-62,6,8,PI,TAU)).concat(Pg([[tx+6,yb-62],[tx+6,yb-56],[tx-6,yb-56]])),0);
        var T=Pg([[tx-10,yb],[tx-10,yb-74],[tx+10,yb-74],[tx+10,yb]]);clipIn(s,[brickS(Math.min(X(tx-10),X(tx+10)),yb-74,Math.max(X(tx-10),X(tx+10)),yb,8,6)],T,sol.slice());LY(s,sol,T,0);x+=26;continue;}
      var wx=x+w*RR(R,0.25,0.4),wy=yb-h+6;LY(s,sol,Pg([[wx,wy],[wx+6,wy],[wx+6,wy+7],[wx,wy+7]]),0);LS(s,sol,Pg([[wx+3,wy],[wx+3,wy+7]]));
      if(w>30){var w2=x+w*0.7;LY(s,sol,Pg([[w2,wy],[w2+6,wy],[w2+6,wy+7],[w2,wy+7]]),0);}
      if(R()<0.6){var dx=x+w*0.6;LY(s,sol,Pg([[dx,yb],[dx,yb-11],[dx+6,yb-11],[dx+6,yb]]),0);}
      if(R()<0.3){LS(s,sol,Pg([[x+2,yb-h+2],[x+w*0.5,yb-h+6],[x+w-2,yb-h+2]]));}
      if(rf==='gable')LY(s,sol,Pg([[x-2,yb-h],[x+w/2,yb-h-14],[x+w+2,yb-h]]),RR(R,1.8,2.2),f*RR(R,30,60));
      else if(rf==='hip')LY(s,sol,Pg([[x-2,yb-h],[x+6,yb-h-9],[x+w-6,yb-h-9],[x+w+2,yb-h]]),2.4,f*20);
      else{LY(s,sol,Pg([[x-1,yb-h-3],[x+w+1,yb-h-3],[x+w+1,yb-h],[x-1,yb-h]]),0);if(R()<0.5)LY(s,sol,Pg([[x+w-8,yb-h-3],[x+w-8,yb-h-9],[x+w-3,yb-h-9],[x+w-3,yb-h-3]]),0);}
      var Hs=Pg([[x,yb],[x,yb-h],[x+w,yb-h],[x+w,yb]]);var sh=Pg([[x+w-5,yb-h],[x+w,yb-h],[x+w,yb],[x+w-5,yb]]);LS(s,sol,Pg(zz(x+w-5,x+w-0.5,yb-h,yb,1.8)));sol.push(sh);LY(s,sol,Hs,0);
      x+=w+RR(R,4,10);
      if(x<xe-30&&R()<0.35){var cx=x+4;LY(s,sol,Pg([[cx-5,yb],[cx-5,yb-26],[cx,yb-40],[cx+5,yb-26],[cx+5,yb]]),2,f*50);x+=14;}}
    // the terrace's retaining wall under this row of houses
    var tw=Pg([[4,yb],[sx(yb)-18,yb],[sx(yb+8)-18,yb+8],[4,yb+8]]);clipIn(s,[zz(4,296,yb,yb+8,RR(R,9,11))],tw,sol.slice());LY(s,sol,tw,0);});
  // the zigzag stair down through the village, with a handrail
  var st=[[96,22],[40,58],[120,72],[62,110],[150,124],[96,160],[sx(186)-30,186]];
  for(var i=0;i<st.length-1;i++){var a=Pt(st[i][0],st[i][1]),b=Pt(st[i+1][0],st[i+1][1]);var P=strip45(a,b,2.8,2.8);var tr=zzA45(a,b,2.6,4.6);clipIn(s,[tr],P,sol.slice());LY(s,sol,P,0);}
  // cliff face along the edge of the village down to the water, with strata
  var cf=Pg([[sx(12)-28,12],[sx(12),12],[sx(196),196],[sx(196)-36,196]]);var sr=[];for(var y=18;y<196;y+=RR(R,8,11)){var x0=sx(y)-34,p=[];for(var x=x0;x<=sx(y)+4;x+=6)p.push(Pt(x,y+(x-x0)*0.22+RR(R,-1.5,1.5)));sr.push(p);}clipIn(s,sr,cf,sol.slice());LY(s,sol,cf,0);
  // land behind the houses: a hill top with olive trees, sealed as a solid
  var land=Pg([[4,14],[sx(12)-20,10],[sx(196)-20,196],[4,196]]);var top=[];for(var k=0;k<5;k++){var x=14+k*20;top.push(scallop(X(x),16,8,6,6,0.15));}behind(s,top,sol);
  sol.push(land);
  // the sea: horizon and waves in the cove, sky above
  var bg=[];bg.push([[4,hy],[296,hy]]);bg.push(waterS(R,4,296,hy+4,195,RR(R,4.6,5.2),1));behind(s,bg,sol);sky(s,R,hy-1,sol);return s;}};
return {number:46,startedOn:"2026-12-26",notes:NOTES46,master:MASTER,subjects:SUBJ};
})();
