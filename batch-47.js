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
var NOTES46="";
// ---- batch 47 ----
SUBJ.length=0;MASTER=null;
var NOTES47="Batch 47 (Dec 27). Review of Dec 25-26 plays: the Mossy cascade Super Sketch filled its 20 minutes but read busy, ledges and pools blending; strongest regulars were pit headframe, pocket compass, hacienda courtyard, apple press, water lily, physalis lanterns, tin whistle, galette des rois, opera glasses. Weak: flying fox read as a lantern, harvestman and swifts cluttered, siphonophore lost in water rows, crinoid and foghorn station sparse, colugo a shapeless blob, sea kale muddled. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); keep subjects big; no side-on walking quadrupeds; spirals not hatched rings; tiny closed shapes are slow; one zz zigzag beats many hatch lines; anything drawn in front of many solids shatters them; a hatch clipped to a narrower shape splits into pieces, so hatch the shape itself; angled hatch on bottles breaks at the neck, use 90; search history.json by keyword. Daily Super Sketch: Farmhouse pantry shelves (type 1, interior with no sky: shelves, cupboard, floor); previous two were Cliff village stacked over a cove (type 5) and Mossy cascade in a ravine (type 4).";
// ---- batch 47 chunk A: kitchen, household, toys ----
// small helpers for this batch
function f47(R){return R()<0.5?-1:1;}
// a vertical body of revolution: half-width profile wf(t) t=0 bottom..1 top, from base b up h, centred cx
function rev47(cx,b,h,wf,n){n=n||24;var L=[],Rr=[];for(var i=0;i<=n;i++){var t=i/n,w=wf(t),y=b-h*t;L.push([cx-w,y]);Rr.push([cx+w,y]);}return L.concat(Rr.reverse());}
// shade the right (side>0) or left part of a polygon between fractions of its bbox
function sh47(s,sol,P,side,frac,g,a){var x0=1e9,x1=-1e9;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);});var w=x1-x0;
  if(side>0)shX(s,sol,P,x1-w*frac,x1+1,g,a);else shX(s,sol,P,x0-1,x0+w*frac,g,a);}

S('Egg coddler and toast soldiers',['Four Minutes, Lid On','Soldiers at Attention','Breakfast in Porcelain','Coddled, Not Boiled','Sunday Tray'],function(R){
  var s=[],sol=[],f=f47(R),ty=RR(R,148,154),cx=150+f*RR(R,20,34);
  // toast soldiers fanned in front
  var n=RI(R,4,5);for(var i=0;i<n;i++){var x=cx-f*(70+i*15),a=RR(R,-0.25,0.25);var P=rot(RP(x-5,ty+4,x+5,ty+40),x,ty+22,a);LY(s,sol,P,0);var cr=rot(RP(x-5,ty+4,x+5,ty+9),x,ty+22,a);clipIn(s,[hatch(cr,1.2,0)],cr,sol.slice());clipIn(s,[hatch(P,3.2,45)],P,sol.slice());}
  // saucer
  var sau=EP(cx,ty+12,62,10);LY(s,sol,sau,0);LS(s,sol,arc(cx,ty+12,46,7,0.1,PI-0.1));
  // coddler: lidded porcelain cup with a ring handle on the lid
  var body=rev47(cx,ty+8,80,function(t){return 38+10*Math.sin(t*PI*0.9)-t*8;},22);
  var lid=rev47(cx,ty-72,18,function(t){return 38-t*22;},10);var ring=EP(cx,ty-98,10,9);var ringIn=EP(cx,ty-98,6,5.5);
  LY(s,sol,ringIn,0);LY(s,sol,ring,0);LY(s,sol,lid,1.6,0);
  LY(s,sol,body,0);
  // painted sprig on the body
  var spr=curve([[cx-20,ty-14],[cx-6,ty-30],[cx+8,ty-38],[cx+18,ty-54]],6);var band=arc(cx,ty-58,40,6,0.1,PI-0.1);LS(s,sol,band);LS(s,sol,spr);for(var k=0;k<4;k++){var q=spr[3+k*5]||spr[spr.length-1];LS(s,sol,lens(q,[q[0]+f*7,q[1]-5],2.2).concat([q]));}
  sh47(s,sol,body,f,0.32,2.0,70);
  // egg spoon leaning on the saucer
  var sp0=[cx+f*70,ty+6],sp1=[cx+f*118,ty-38];LY(s,sol,EP(sp0[0],sp0[1],8,5),1.2,0);LY(s,sol,strip45(sp0,sp1,1.6,2.2),0);
  onT(s,R,ty,sol);return s;});

S('Bamboo steamer with buns',['Steam Through the Slats','Three Tiers High','Buns Under the Lid','Basket on the Wok','Pleats and Steam'],function(R){
  var s=[],sol=[],cx=150+RR(R,-14,14),b=RR(R,160,166),w=RR(R,74,82);
  // open top tier showing buns
  var tiers=RI(R,2,3),th=24,top=b-tiers*th;
  var rim=EP(cx,top,w,14);var inner=EP(cx,top,w-5,11);
  var buns=[[-40,2],[-4,-2],[34,3],[-22,7],[14,7]];
  buns.forEach(function(q){var x=cx+q[0]*w/80,y=top+q[1]-4,P=EP(x,y,15,9);var pl=[];for(var k=0;k<5;k++){var a=-PI*0.9+k*PI*0.2;pl.push([x,y-6],[x+11*Math.cos(a),y+6*Math.sin(a)+1]);}clipIn(s,[pl],P,sol.slice());LY(s,sol,P,0);});
  LY(s,sol,inner,0);
  // slats inside visible between buns
  clipIn(s,[rows(cx-w,cx+w,top-10,top+12,3.2)],inner,sol.slice());
  LY(s,sol,rim,0);
  for(var t=0;t<tiers;t++){var y0=top+t*th,P=[[cx-w,y0]].concat(arc(cx,y0+th,w,14,PI,0)).concat([[cx+w,y0]]).concat(arc(cx,y0,w,14,0,PI));
    var band=arc(cx,y0+th*0.55,w,14,PI,0);LS(s,sol,band);
    clipIn(s,[zz(cx-w,cx+w,y0+2,y0+th+14,RR(R,4.5,5.5))],P.concat([[cx-w,y0]]),sol.slice().concat([EP(cx,y0,w,14)]));LY(s,sol,P,0);}
  // lid leaning against the steamer
  var lc=cx+RR(R,96,104)*(R()<0.5?-1:1);var L=EP(lc,b-36,26,40);var L2=EP(lc,b-36,18,30);LY(s,sol,L2,0);clipIn(s,[hatch(L2,2.6,90)],L2,sol.slice());LY(s,sol,L,0);
  // wok under the steamer
  var wok=arc(cx,b-2,w+30,26,0,PI);LY(s,sol,wok.concat([[cx-w-30,b-2]]),2.4,20);
  // steam curls touching the lid rim
  for(var k=0;k<3;k++){var x=cx-w*0.5+k*w*0.5;LS(s,sol,curve([[x,top-14],[x+6,top-24],[x-4,top-34],[x+4,top-46]],6));}
  onT(s,R,b+14,sol);return s;});

S('Cannoli on a platter',['Shells and Ricotta','Pistachio Ends','Sweet Tubes, Stacked','Feast Day Tray','Dusted with Sugar'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),py=RR(R,140,146);
  var list=[];for(var r=0;r<3;r++){var n=[3,2,1][r];for(var i=0;i<n;i++)list.push([cx+(i-(n-1)/2)*66+RR(R,-3,3),py-r*26+RR(R,-2,2),RR(R,-0.1,0.1)]);}
  list.forEach(function(q){var x=q[0],y=q[1],a=q[2];
    var tube=rot([[x-26,y-12],[x+26,y-12]].concat(arc(x+26,y,7,12,-PI/2,PI/2)).concat([[x-26,y+12]]).concat(arc(x-26,y,7,12,PI/2,1.5*PI)),x,y,a);
    var c1=rot(scallop(x-34,y,8,11,7,0.18).slice(0,-1),x,y,a),c2=rot(scallop(x+34,y,8,11,7,0.18).slice(0,-1),x,y,a);LY(s,sol,c1,1.6,60);LY(s,sol,c2,1.6,-60);
    clipIn(s,[rot(zz(x-24,x+24,y-12,y+12,RR(R,5,7)),x,y,a+0.35)],tube,sol.slice());clipIn(s,[hatch(tube,1.8,0)],rot(RP(x-30,y+5,x+30,y+13),x,y,a),sol.slice());LY(s,sol,tube,0);});
  var plat=EP(cx,py+12,124,26);var plat2=EP(cx,py+12,110,20);LY(s,sol,plat2,0);LY(s,sol,plat,0);clipIn(s,[hatch(plat,3,30)],plat,sol.slice().concat([plat2]));
  onT(s,R,py+4,sol);return s;});

S('Popovers in a tin',['Hollow and Proud','Straight from the Oven','Six Tall Hats','Butter on the Side','Do Not Peek'],function(R){
  var s=[],sol=[],f=f47(R),ty=RR(R,150,156),cx=150+RR(R,-10,10);
  // a popover tin seen at a slant: two rows of deep cups, each with a tall puffed popover bursting over the rim
  var rows2=[[ty-36,3,0.86],[ty-6,3,1]];
  rows2.slice().reverse().forEach(function(rw){var y=rw[0],n=rw[1],sc=rw[2];for(var i=0;i<n;i++){var x=cx+(i-(n-1)/2)*70*sc,w=24*sc,hh=RR(R,40,52)*sc;
    var top=[[x-w,y]].concat(cubic([x-w,y],[x-w-8*sc,y-hh*0.7],[x-w*0.3,y-hh*1.1],[x+RR(R,-4,4),y-hh],14)).concat(cubic([x,y-hh],[x+w*0.4,y-hh*1.15],[x+w+8*sc,y-hh*0.6],[x+w,y],14));
    var cr=curve([[x-w*0.6,y-hh*0.55],[x-w*0.1,y-hh*0.72],[x+w*0.4,y-hh*0.6]],5);
    var TP=top.concat([[x-w,y]]);LS(s,sol,cr);shX(s,sol,TP,f>0?x+w*0.25:x-w-10,f>0?x+w+10:x-w*0.25,2,f*50);LY(s,sol,TP,0);
    var cup=[[x-w,y]].concat(arc(x,y,w,6*sc,PI,0)).concat([[x+w,y],[x+w*0.8,y+14*sc]]).concat(arc(x,y+14*sc,w*0.8,5*sc,0,PI)).concat([[x-w*0.8,y+14*sc]]);LY(s,sol,cup,1.6,90);}});
  var tin=[[cx-118,ty-40],[cx+118,ty-40],[cx+128,ty+14],[cx-128,ty+14]];LY(s,sol,tin,0);clipIn(s,[hatch(tin,3.6,f*20)],tin,sol.slice());
  // butter dish and knife, cloth
  var bx=cx+f*110,bd=RP(bx-20,ty+18,bx+20,ty+30);LY(s,sol,[[bx-14,ty+18],[bx-14,ty+10],[bx+14,ty+10],[bx+14,ty+18]],1.2,0);LY(s,sol,bd,0);LY(s,sol,EP(bx,ty+31,30,5),0);
  LY(s,sol,strip45([cx-f*40,ty+30],[cx-f*130,ty+24],1.6,2.4),0);
  onT(s,R,ty+14,sol);return s;});

S('Springerle moulds and biscuits',['Pressed Pictures','Anise and Patience','Carved in Pearwood','Little Reliefs','Dry Overnight'],function(R){
  var s=[],sol=[],f=f47(R),ty=RR(R,142,150);
  // wooden board mould with a carved bird and flower in panels
  var mx=150-f*60,my=ty-44,mw=64,mh=50;var M=RP(mx-mw,my-mh,mx+mw,my+mh);
  var cells=[RP(mx-mw+6,my-mh+6,mx-4,my-2),RP(mx+4,my-mh+6,mx+mw-6,my-2),RP(mx-mw+6,my+4,mx-4,my+mh-6),RP(mx+4,my+4,mx+mw-6,my+mh-6)];
  cells.forEach(function(C,i){var cx=(C[0][0]+C[1][0])/2,cy=(C[0][1]+C[2][1])/2;
    if(i%2===0){var bd=EP(cx,cy+2,13,8);LS(s,sol,bd.concat([bd[0]]));LS(s,sol,EP(cx+f*13,cy-6,4,4).concat([[cx+f*13+4,cy-6]]));LS(s,sol,[[cx-f*12,cy],[cx-f*24,cy-6],[cx-f*20,cy+4],[cx-f*12,cy]]);}
    else{LS(s,sol,scallop(cx,cy,11,11,6,0.3));LS(s,sol,circle(cx,cy,3));}
    LY(s,sol,OP(C).slice(0,-1),0);});
  clipIn(s,[hatch(M,3,f*70)],M,sol.slice());LY(s,sol,M,0);
  // pressed biscuits in a row in front
  for(var i=0;i<3;i++){var bx=150+f*(10+i*36),by=ty+20+RR(R,-3,3),B=RP(bx-15,by-12,bx+15,by+12);var In=RP(bx-11,by-8,bx+11,by+8);
    LS(s,sol,i%2?[[bx-8,by],[bx,by-6],[bx+8,by],[bx,by+6],[bx-8,by]]:[[bx-8,by+4],[bx-2,by-5],[bx+4,by+2],[bx+8,by-6]]);
    LY(s,sol,In,0);LY(s,sol,B,0);var sd=[[bx-15,by+12],[bx+15,by+12],[bx+17,by+15],[bx-13,by+15]];LY(s,sol,sd,1.2,0);}
  // rolling pin with carved cylinder behind
  var r0=[150+f*14,ty-12],r1=[150+f*120,ty-30];var pin=strip45(r0,r1,9,9);clipIn(s,[zzA45(r0,r1,9,4)],pin,sol.slice());LY(s,sol,pin,0);
  LY(s,sol,strip45(lerp(r1,r0,-0.18),r1,3,3),1.2,0);
  onT(s,R,ty,sol);return s;});

S('Spurtle and a porridge pot',['Stir Clockwise Only','Oats at First Light','Salt, Not Sugar','The Long Simmer','Thistle on the Handle'],function(R){
  var s=[],sol=[],f=f47(R),b=RR(R,150,156),cx=150-f*RR(R,6,20),w=RR(R,58,66),h=RR(R,58,66);
  // spurtle standing in the pot
  var sp0=[cx+f*10,b-h+8],sp1=[cx+f*48,b-h-74];var sp=strip45(sp0,sp1,3,2.4);LY(s,sol,EP(sp1[0],sp1[1]-4,5,7),1.2,0);LY(s,sol,sp,0);var cut=[];for(var k=0;k<4;k++){var q=lerp(sp0,sp1,0.6+k*0.07);cut.push([q[0]-3,q[1]],[q[0]+3,q[1]]);}LS(s,sol,cut);
  // porridge surface with a pool and swirl
  var sf=EP(cx,b-h,w-5,10);LS(s,sol,spiral(cx-f*14,b-h+1,1,9,2.2).map(function(p){return [p[0],cx?p[1]*0+b-h+1+(p[1]-(b-h+1))*0.45:p[1]];}));
  clipIn(s,[hatch(sf,3.2,f*8)],sf,sol.slice());LY(s,sol,sf,0);
  var rim=EP(cx,b-h,w,12);LY(s,sol,rim,0);
  var body=[[cx-w,b-h]].concat(arc(cx,b,w,12,PI,0)).concat([[cx+w,b-h]]);
  // two handles
  LY(s,sol,[[cx-w,b-h+12],[cx-w-18,b-h+10],[cx-w-18,b-h+18],[cx-w,b-h+20]],0);LY(s,sol,[[cx+w,b-h+12],[cx+w+18,b-h+10],[cx+w+18,b-h+18],[cx+w,b-h+20]],0);
  sh47(s,sol,body,f,0.35,2.0,90);LY(s,sol,body,0);
  // range top with rings
  var hob=[[4,b+2],[296,b+2]];LS(s,sol,hob);LS(s,sol,EP(cx,b+6,w+12,8));
  // bowl and oats sack beside
  var bx=cx+f*118,bowl=arc(bx,b-14,30,22,0,PI).concat([[bx-30,b-14]]);LY(s,sol,EP(bx,b-14,30,6),0);LY(s,sol,bowl,2,f*50);
  var sack=blob([[cx-f*96,b],[cx-f*124,b-20],[cx-f*118,b-66],[cx-f*96,b-76],[cx-f*80,b-62],[cx-f*72,b-20]],6);LY(s,sol,sack,0);clipIn(s,[zz(Math.min(cx-f*130,cx-f*70)-10,Math.max(cx-f*130,cx-f*70)+10,b-80,b,5)],sack,sol.slice());
  room46(s,sol,R,b+2);return s;});

S("Butler's tray table",['Folding Gallery','Tray Up, Legs Out','Decanters Waiting','Brass Hinges','For the Drawing Room'],function(R){
  var s=[],sol=[],cx=150+RR(R,-12,12),ty=RR(R,96,102),w=RR(R,84,92),fy=RR(R,176,182);
  // things on the tray: decanter, two glasses, a small dish
  var dx=cx-w*0.45,dec=rev47(dx,ty-4,52,function(t){return t<0.55?20-2*t:t<0.75?20-2*0.55-(t-0.55)*80:4;},24);LY(s,sol,EP(dx,ty-62,6,5),0);
  sh47(s,sol,dec,1,0.3,2,80);LY(s,sol,dec,0);
  for(var g=0;g<2;g++){var gx=cx+g*26-6,gl=rev47(gx,ty-4,34,function(t){return t<0.08?9:t<0.45?1.5:t<0.5?8:9;},16);LY(s,sol,gl,0);}
  var dish=EP(cx+w*0.6,ty-8,16,5);LY(s,sol,dish,0);
  // tray with folding galleried sides: hand holes
  var tr=[[cx-w,ty],[cx+w,ty],[cx+w+4,ty+6],[cx-w-4,ty+6]];LY(s,sol,tr,1.2,0);
  var gal=[[cx-w,ty],[cx-w,ty-18],[cx+w,ty-18],[cx+w,ty]];var holeL=EP(cx-w*0.55,ty-10,10,4),holeR=EP(cx+w*0.55,ty-10,10,4);LY(s,sol,holeL,0);LY(s,sol,holeR,0);
  clipIn(s,[hatch(gal,3.6,90)],gal,sol.slice());LY(s,sol,gal,0);
  // X-frame stand with straps
  var legs=[[[cx-w*0.8,fy],[cx+w*0.7,ty+8]],[[cx+w*0.8,fy],[cx-w*0.7,ty+8]],[[cx-w*0.55,fy-2],[cx+w*0.5,ty+8]],[[cx+w*0.55,fy-2],[cx-w*0.5,ty+8]]];
  legs.forEach(function(L,i){var P=strip45(L[0],L[1],2.6,2.2);LY(s,sol,P,i<2?1.2:0,70);});
  var st=[[cx-w*0.66,ty+26],[cx+w*0.66,ty+26]];LY(s,sol,strip45(st[0],st[1],2.5,2.5),0);
  room46(s,sol,R,fy);return s;});

S('Tea trolley with a teapot',['Wheeled In at Four','Two Tiers of Cake','Rattle of Cups','The Afternoon Round','Brass Castors'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),t1=RR(R,90,96),t2=RR(R,142,148),w=RR(R,78,86),fy=RR(R,180,186);
  // teapot on top
  var tp=150-w*0.3+(cx-150),pot=EP(tp,t1-22,26,20);LY(s,sol,EP(tp,t1-44,6,4),0);LY(s,sol,EP(tp,t1-40,16,4),0);
  LY(s,sol,[[tp+22,t1-26],[tp+40,t1-44],[tp+46,t1-44],[tp+28,t1-16]],0);LY(s,sol,arc(tp-26,t1-24,12,10,PI*0.5,PI*1.5).concat([[tp-24,t1-34],[tp-24,t1-14]]),0);
  sh47(s,sol,pot,-1,0.3,2,60);LY(s,sol,pot,0);
  // cups and saucers
  for(var i=0;i<2;i++){var x=cx+w*0.25+i*30;LY(s,sol,arc(x,t1-12,10,10,0,PI).concat([[x-10,t1-12]]),0);LY(s,sol,EP(x,t1-2,14,3),0);LY(s,sol,arc(x+11,t1-8,4,4,-PI/2,PI/2),0);}
  // lower tier: cake stand with a cake
  var ck=cx-w*0.1,cake=RP(ck-26,t2-28,ck+26,t2-8);LY(s,sol,scallop(ck,t2-28,26,4,10,0.3).slice(0,-1),0);clipIn(s,[rows(ck-26,ck+26,t2-24,t2-10,4)],cake,sol.slice());LY(s,sol,cake,0);LY(s,sol,RP(ck-30,t2-8,ck+30,t2-4),0);LY(s,sol,RP(ck-3,t2-4,ck+3,t2),0);
  var tin=RP(cx+w*0.4,t2-24,cx+w*0.8,t2);LY(s,sol,tin,2.2,45);
  // shelves with gallery rails
  [t1,t2].forEach(function(y){var P=RP(cx-w,y,cx+w,y+6);LY(s,sol,P,1.4,0);LS(s,sol,comb(cx-w,cx+w,y,8,10));LS(s,sol,[[cx-w,y-8],[cx+w,y-8]]);});
  // posts and handle
  [cx-w+3,cx+w-3].forEach(function(x){LY(s,sol,RP(x-2.5,t1-30,x+2.5,fy-10),1,90);var wh=EP(x,fy-6,6,6);LY(s,sol,wh,0);});
  LY(s,sol,strip45([cx+w-3,t1-30],[cx+w+16,t1-46],2,2),0);
  room46(s,sol,R,fy);return s;});

S('Sea chest with rope handles',['Everything He Owned','Beckets of Hemp','Lid Painted Inside','Bound for the Horn','Below Decks'],function(R){
  var s=[],sol=[],cx=150+RR(R,-10,10),fy=RR(R,174,180),w=RR(R,90,98),h=RR(R,62,68),f=f47(R);
  // the chest is narrower at the top (sloping sides)
  var y0=fy-h,body=[[cx-w,fy],[cx-w+8,y0],[cx+w-8,y0],[cx+w,fy]];
  // open lid tilted back, painted ship inside
  var lid=[[cx-w+8,y0],[cx-w+2,y0-78],[cx+w-2,y0-78],[cx+w-8,y0]];var pan=[[cx-w+16,y0-6],[cx-w+12,y0-70],[cx+w-12,y0-70],[cx+w-16,y0-6]];
  var sea=wave(cx-w+14,cx+w-14,y0-22,2,20);LS(s,sol,sea);
  var hull=[[cx-30,y0-26],[cx+32,y0-26],[cx+24,y0-16],[cx-22,y0-16]];LY(s,sol,hull,1.2,0);
  [cx-14,cx+12].forEach(function(m){LS(s,sol,[[m,y0-26],[m,y0-62]]);LS(s,sol,[[m-12,y0-56],[m,y0-60],[m+12,y0-56],[m+10,y0-34],[m-10,y0-34],[m-12,y0-56]]);});
  LY(s,sol,pan,0);clipIn(s,[hatch(lid,3,f*80)],lid,sol.slice());LY(s,sol,lid,0);
  // rope beckets at each end
  [-1,1].forEach(function(sd){var x=cx+sd*(w-4),y=y0+h*0.4;var cl=RP(x-sd*0-5,y-8,x+5,y+8);LY(s,sol,cl,1.2,0);var loop=arc(x+sd*10,y+8,10,14,sd>0?-PI*0.5:PI*1.5,sd>0?PI*0.5:PI*0.5);LS(s,sol,loop);
    var tw=[];for(var k=0;k<8;k++){var q=loop[Math.floor(k*(loop.length-1)/7)];tw.push([q[0]-2,q[1]-2],[q[0]+2,q[1]+2]);}LS(s,sol,tw);});
  // iron straps and planks
  [cx-w*0.5,cx+w*0.5].forEach(function(x){LY(s,sol,[[x-5,fy],[x-4,y0],[x+4,y0],[x+5,fy]],1.2,90);});
  LY(s,sol,RP(cx-10,y0+4,cx+10,y0+20),1,0);
  clipIn(s,[rows(cx-w,cx+w,y0+10,fy-2,10)],body,sol.slice());shX(s,sol,body,f>0?cx+w*0.6:cx-w-2,f>0?cx+w+2:cx-w*0.6,2.2,90);LY(s,sol,body,0);
  // coil of rope on the floor
  var rx=cx-f*(w+28);LS(s,sol,spiral(rx,fy-6,2,22,4).map(function(p){return [p[0],fy-6+(p[1]-(fy-6))*0.35];}));
  room46(s,sol,R,fy);return s;});

S('Paperweight on a blotter',['Glass Garden','Millefiori Morning','Letters Held Down','Ink Still Wet','Under the Dome'],function(R){
  var s=[],sol=[],f=f47(R),cx=150+f*RR(R,20,36),cy=RR(R,124,130),r=RR(R,52,58);
  // the dome with canes inside: rings of little flowers
  var dome=arc(cx,cy,r,r*0.92,PI,TAU).concat(arc(cx,cy,r,r*0.25,0,PI));var base=EP(cx,cy,r,r*0.25);
  LS(s,sol,scallop(cx,cy-20,10,8,6,0.3));LS(s,sol,spiral(cx,cy-20,1,5,2));
  for(var k=0;k<10;k++){var a=k*TAU/10,x=cx+26*Math.cos(a),y=cy-18+14*Math.sin(a);LS(s,sol,scallop(x,y,4.5,3.5,5,0.3));}
  LS(s,sol,EP(cx,cy-18,38,22));LS(s,sol,EP(cx,cy-18,44,27));var tw=[];for(var k4=0;k4<=36;k4++){var a4=k4*TAU/36,rr=k4%2?38:44;tw.push([cx+rr*Math.cos(a4),cy-18+(rr*0.6)*Math.sin(a4)]);}LS(s,sol,tw);
  LS(s,sol,arc(cx-r*0.4,cy-r*0.55,r*0.32,r*0.18,PI*1.1,PI*1.7));
  sol.push(dome);LS(s,sol,dome);LY(s,sol,base,0);
  // blotter in rocking holder and pen beside
  var bl=[[40,cy+8],[260,cy+8],[284,cy+66],[16,cy+66]];var cornerL=[[40,cy+8],[66,cy+8],[28,cy+36]],cornerR=[[284,cy+66],[252,cy+66],[272,cy+38]];LY(s,sol,cornerL,1.4,45);LY(s,sol,cornerR,1.4,45);
  var ink=[];for(var k2=0;k2<4;k2++)ink.push(curve([[60+k2*8,cy+36+k2*7],[110,cy+30+k2*7],[150,cy+40+k2*7],[cx-r-6,cy+34+k2*7]],5));ink.forEach(function(I){LS(s,sol,I);});
  LY(s,sol,bl,0);
  var p0=[150-f*124,cy+2],p1=[150-f*40,cy-30];LY(s,sol,strip45(p0,p1,1.2,3),0);LY(s,sol,strip45(lerp(p0,p1,0.75),p1,3.2,3.2),1,0);
  var iw=150-f*92,well=RP(iw-16,cy-34,iw+16,cy);LY(s,sol,RP(iw-6,cy-42,iw+6,cy-34),1,90);LY(s,sol,well,2.4,f*45);
  var bg=[];bg.push([[4,cy-6],[296,cy-6]]);bg.push(rows(4,296,cy-2,194,RR(R,4.5,5.5)));behind(s,bg,sol);
  var wall=[];A(wall,hatchEO([RP(4,4,296,cy-6)],RR(R,6,7.5),90));behind(s,wall,sol);return s;});

S('Footstool by the fire',['Warm Toes','Tapestry Top','Close to the Grate','Evening, Slippers','Embers and Wool'],function(R){
  var s=[],sol=[],f=f47(R),fy=RR(R,176,182),cx=150+f*RR(R,30,46),w=RR(R,50,56);
  // stool: padded top with a tapestry rose, turned legs
  var top=blob([[cx-w,fy-46],[cx-w+6,fy-62],[cx,fy-66],[cx+w-6,fy-62],[cx+w,fy-46],[cx,fy-42]],6);
  LS(s,sol,scallop(cx,fy-54,9,5,6,0.35));LS(s,sol,lens([cx-22,fy-54],[cx-10,fy-56],3));LS(s,sol,lens([cx+10,fy-56],[cx+22,fy-54],3));
  clipIn(s,[hatch(top,3,f*30)],top,sol.slice());LY(s,sol,top,0);
  var apron=RP(cx-w+2,fy-46,cx+w-2,fy-36);LY(s,sol,apron,1.4,0);
  [cx-w+8,cx+w-8,cx-w+22,cx+w-22].forEach(function(x,i){var P=turned(x,fy-36,fy,i<2?4:3);LY(s,sol,P,0);});
  // slippers on the rug
  [[-1,0],[1,6]].forEach(function(q){var x=cx-f*(w+36)+q[0]*16,y=fy+q[1]-4,P=EP(x,y,9,18);LY(s,sol,EP(x,y-6,6,9),0);clipIn(s,[hatch(P,2,0)],P,sol.slice());LY(s,sol,P,0);});
  // fireplace: grate with coals, surround, fender
  var fx=150-f*70,fw=62,fop=[[fx-fw*0.7,fy-8],[fx-fw*0.7,fy-80]].concat(arc(fx,fy-80,fw*0.7,24,PI,TAU)).concat([[fx+fw*0.7,fy-8]]);
  var fend=RP(fx-fw,fy-12,fx+fw,fy-6);LY(s,sol,fend,1,0);
  var gr=RP(fx-30,fy-40,fx+30,fy-14);LS(s,sol,zz(fx-30,fx+30,fy-40,fy-14,6));LY(s,sol,gr,0);
  var fl=[];for(var k=0;k<4;k++){var x=fx-22+k*14;fl.push([x,fy-40],[x+4,fy-58-RR(R,0,14)],[x+8,fy-40]);}LS(s,sol,fl);
  var opP=fop.concat([[fx-fw*0.7,fy-8]]);clipIn(s,[hatch(opP,1.6,0)],opP,sol.slice());LY(s,sol,opP,0);
  var sur=RP(fx-fw,fy-128,fx+fw,fy-8);LY(s,sol,RP(fx-fw-8,fy-136,fx+fw+8,fy-128),1.2,0);clipIn(s,[zz(fx-fw,fx+fw,fy-128,fy-8,8)],sur,sol.slice());LY(s,sol,sur,0);
  var rug=EP(cx-f*20,fy+8,110,10);LY(s,sol,rug,3.4,0);
  room46(s,sol,R,fy);return s;});

S('Ninepins and a ball',['Diamond of Nine','One Left Standing','Alley in the Garden','Wooden Bowls','Set Them Up Again'],function(R){
  var s=[],sol=[],gy=RR(R,150,156),cx=150+RR(R,-10,10);
  // diamond of pins, front ones first; a couple knocked over
  var pos=[];for(var r=0;r<3;r++)for(var c=0;c<3;c++)pos.push([cx+(c-r)*24,gy+8-(c+r)*9,r*3+c]);
  pos.sort(function(a,b){return b[1]-a[1];});
  var down=RI(R,0,8);
  pos.forEach(function(p){var x=p[0],b=p[1],P=rev47(x,b,50,function(t){return t<0.6?7+4*Math.sin(t/0.6*PI):t<0.75?4:4+4*Math.sin((t-0.75)/0.25*PI);},20);
    if(p[2]===down){P=rot(P,x,b,PI/2*(R()<0.5?-1:1));}
    LS(s,sol,[[x-8,b-34],[x+8,b-34]]);sh47(s,sol,P,1,0.28,1.8,80);LY(s,sol,P,0);});
  // the ball rolling in from the side
  var bx=cx+RR(R,90,110)*(R()<0.5?-1:1),by=gy+18,ball=EP(bx,by-14,16,16);LS(s,sol,arc(bx,by-14,16,6,0,PI));LS(s,sol,[[bx,by-30],[bx,by+2]]);shadeE(s,bx,by-14,16,16,1.8,45,1,0.3);LY(s,sol,ball,0);
  // board alley and grass
  var al=[[cx-110,196],[cx-70,gy-24],[cx+70,gy-24],[cx+110,196]];LS(s,sol,[[cx-110,196],[cx-70,gy-24]]);LS(s,sol,[[cx+110,196],[cx+70,gy-24]]);
  var bg=[];bg.push(rows(4,296,gy-24,196,RR(R,6,8)));behind(s,bg,sol);
  // hedge behind
  var hd=[[4,gy-24]];for(var x=4;x<=296;x+=8)hd.push([x,gy-60-RR(R,0,8)]);hd.push([296,gy-24]);var bg2=[];bg2.push(hd);A(bg2,hatchEO([hd],2.6,60));behind(s,bg2,sol);sol.push(hd);
  sky(s,R,gy-55,sol);return s;});

S('Thaumatrope on a string',['Bird in the Cage','Spin It Fast','Two Sides, One Picture','Optical Toy','Persistence'],function(R){
  var s=[],sol=[],cx=150+RR(R,-14,14),cy=RR(R,92,100),r=RR(R,48,54),tilt=RR(R,0.5,0.9);
  // disc seen at an angle: front shows a bird, the cage drawn faint through it
  var D=EP(cx,cy,r*tilt,r);
  var bird=EP(cx-2,cy+6,16*tilt,12);LS(s,sol,bird.concat([bird[0]]));LS(s,sol,circle(cx+10*tilt,cy-8,5));LS(s,sol,[[cx-16*tilt,cy+4],[cx-30*tilt,cy+14],[cx-14*tilt,cy+16]]);LS(s,sol,[[cx,cy+18],[cx,cy+26]]);
  var cage=[];for(var k=-3;k<=3;k++){var x=cx+k*9*tilt;cage.push([x,cy+30],[x,cy-26]);}LS(s,sol,cage);LS(s,sol,arc(cx,cy-26,27*tilt,14,PI,TAU));LS(s,sol,[[cx-28*tilt,cy+30],[cx+28*tilt,cy+30]]);
  LY(s,sol,D,0);var rimP=arc(cx,cy,r*tilt,r,-PI/2,PI/2).concat(arc(cx+5,cy,r*tilt,r,PI/2,-PI/2));LY(s,sol,rimP,1.2,0);
  // strings twisted out to both hands (fingers pinching)
  var lt=[cx,cy-r],rb=[cx,cy+r];var hx0=cx+RR(R,-30,30);
  var s1=[];for(var k2=0;k2<=20;k2++){var t=k2/20;s1.push([lt[0]+(hx0-lt[0])*t+(k2%2?2:-2),lt[1]-(lt[1]-10)*t]);}LS(s,sol,s1);
  var s2=[];for(var k3=0;k3<=20;k3++){var t2=k3/20;s2.push([rb[0]+(hx0-rb[0])*t2*0.3+(k3%2?2:-2),rb[1]+(190-rb[1])*t2]);}LS(s,sol,s2);
  var thumb=blob([[hx0-14,10],[hx0+14,10],[hx0+16,22],[hx0,28],[hx0-16,22]],5);LY(s,sol,thumb,2,30);
  var h2x=rb[0]+(hx0-rb[0])*0.3,thumb2=blob([[h2x-16,186],[h2x,180],[h2x+16,186],[h2x+14,196],[h2x-14,196]],5);LY(s,sol,thumb2,2,-30);
  // motion arcs and a plain wall behind
  LS(s,sol,arc(cx,cy,r*tilt+14,r+8,-PI*0.35,PI*0.35));LS(s,sol,arc(cx,cy,r*tilt+14,r+8,PI*0.65,PI*1.35));
  var bg=[];A(bg,hatchEO([RP(4,4,296,196)],RR(R,7,8.5),RR(R,20,40)));behind(s,bg,sol);return s;});

S('Tumbling acrobat toy',['Over the Bar','Squeeze to Flip','Wooden Somersault','Circus on a Stick','Handstand, Again'],function(R){
  var s=[],sol=[],cx=150+RR(R,-14,14),b=RR(R,178,184),f=f47(R);
  // two uprights joined by a cross piece at the bottom, strings at the top, a jointed figure between
  var top=RR(R,30,36),wd=RR(R,46,52);
  // figure mid-flip, arms up holding the strings
  var hx=cx,hy=top+RR(R,26,32),ang=RR(R,-0.6,0.6),SC=1.5;function Sc(P){return scaleAbout(P,hx,hy,SC);}
  var head=rot(EP(hx,hy+44,8,9),hx,hy,ang);var torso=rot(RP(hx-8,hy+8,hx+8,hy+34),hx,hy,ang);var hip=rot(RP(hx-8,hy+34,hx+8,hy+40),hx,hy,ang);
  var legL=rot(RP(hx-8,hy-24,hx-2,hy+8),hx,hy,ang+0.2),legR=rot(RP(hx+2,hy-26,hx+8,hy+8),hx,hy,ang-0.2);
  var armL=rot(RP(hx-12,hy+30,hx-8,hy+52),hx,hy,ang),armR=rot(RP(hx+8,hy+30,hx+12,hy+52),hx,hy,ang);
  [head,torso,hip,legL,legR,armL,armR].forEach(function(P,i){P=Sc(P);LY(s,sol,P,i===1?1.8:i===2?1.2:i>2?2.4:0,i===1?45:90);});LS(s,sol,Sc(rot(arc(hx,hy+44,8,9,PI,TAU),hx,hy,ang)).map(function(p){return [p[0],p[1]];}));
  LS(s,sol,Sc(rot([[hx-4,hy+20],[hx+4,hy+20],[hx-4,hy+26],[hx+4,hy+26]],hx,hy,ang)));
  // strings from the hands to the tops of the uprights
  var hl=Sc(rot([[hx-10,hy+52]],hx,hy,ang))[0],hr=Sc(rot([[hx+10,hy+52]],hx,hy,ang))[0];
  LS(s,sol,[[cx-wd,top],hl,hr,[cx+wd,top]]);LS(s,sol,[[cx-wd,top+6],hl]);LS(s,sol,[[cx+wd,top+6],hr]);
  [-1,1].forEach(function(sd){var x=cx+sd*wd,P=RP(x-3,top-4,x+3,b-6);LY(s,sol,P,1.2,90);LY(s,sol,EP(x,top-8,4,4),0);});
  LY(s,sol,RP(cx-wd-6,b-20,cx+wd+6,b-12),1.6,0);
  // hand squeezing the bottom of the sticks
  var hand=blob([[cx-wd-14,b-4],[cx-wd-4,b-30],[cx+wd+4,b-30],[cx+wd+14,b-4],[cx,b+4]],6);clipIn(s,[[[cx-12,b-26],[cx-12,b-4]],[[cx+4,b-28],[cx+4,b-4]],[[cx+18,b-26],[cx+18,b-6]]],hand,sol.slice());LY(s,sol,hand,0);
  // bunting backdrop: a circus tent stripe wall
  var bg=[];A(bg,hatchEO([RP(4,4,296,196)],RR(R,9,11),90));var flags=flagLine([4,18],[296,18],RR(R,14,22),9,10);bg.push(flags);behind(s,bg,sol);return s;});

S('Pecking hens toy',['Four Hens on a Paddle','Swing the Ball','Corn for Nobody','Carved in the Village','Tap Tap Tap'],function(R){
  var s=[],sol=[],cx=150+RR(R,-12,12),py=RR(R,98,106),pr=RR(R,62,68);
  // round paddle with handle; four hens around a centre, strings to a weight below
  var pad=EP(cx,py,pr,pr*0.42);
  var hens=[[0,-1],[1,0],[0,1],[-1,0]];var hp=hens.map(function(q,i){return [cx+q[0]*pr*0.55+(q[1]?RR(R,-6,6):0),py+q[1]*pr*0.2,i];}).sort(function(a,b){return b[1]-a[1];});
  hp.forEach(function(q){var x=q[0],y=q[1],d=(x<cx?1:-1),peck=R()<0.5;
    var body=EP(x,y-12,14,9);var tail=[[x-d*12,y-14],[x-d*20,y-28],[x-d*8,y-20]];var hy=peck?y-8:y-26,hx=x+d*(peck?18:14);var head=EP(hx,hy,5,5);
    LY(s,sol,[[hx+d*4,hy-1],[hx+d*10,hy+(peck?3:0)],[hx+d*4,hy+2]],0);LY(s,sol,head,0);LS(s,sol,scallop(hx,hy-5,3,2,4,0.4));LY(s,sol,tail,1.2,0);
    clipIn(s,[hatch(body,2.2,30*d)],body,sol.slice());LY(s,sol,body,0);LS(s,sol,[[x,y-4],[x,y]]);});
  var under=arc(cx,py,pr,pr*0.42,0,PI).concat(arc(cx,py+5,pr,pr*0.42,PI,0));LY(s,sol,under,1.2,0);
  LY(s,sol,pad,0);clipIn(s,[hatch(pad,4,10)],pad,sol.slice());
  var hd=[[cx+pr-4,py-4],[cx+pr+70,py-12],[cx+pr+74,py-2],[cx+pr-2,py+8]];LY(s,sol,hd,1.6,80);
  // strings and the swinging weight ball
  var bx=cx+RR(R,-12,12),by=py+68;LY(s,sol,EP(bx,by,12,12),1.6,40);
  hp.forEach(function(q){LS(s,sol,[[q[0],q[1]],[bx,by-12]]);});
  // scattered corn on the table and table backdrop
  onT(s,R,py+80,sol);return s;});
// ---- batch 47 chunk B: instruments, tools, machines, vehicles ----
S('Bodhrán and tipper',['Goatskin and Ash','The Rolling Reel','Tipper at Rest','Frame Drum, Kitchen Session','Heel of the Hand'],function(R){
  var s=[],sol=[],f=f47(R),cx=150-f*RR(R,14,26),cy=RR(R,92,100),r=RR(R,64,70),tilt=RR(R,0.82,0.92);
  // tipper lying across the skin
  var t0=[cx-f*50,cy+40],t1=[cx+f*60,cy-44];var tp=prof45(t0,t1,function(u){return u<0.15||u>0.85?3.4:1.8;},24);LY(s,sol,tp,1,0);
  // crossbar inside seen through? draw the skin with a Celtic knot ring painted
  var skin=EP(cx,cy,r*tilt-6,r-6);LS(s,sol,EP(cx,cy,r*tilt*0.55,r*0.55).concat([[cx+r*tilt*0.55,cy]]));
  var kn=[];for(var k=0;k<=72;k++){var a=k*TAU/72,rr=r*0.62+5*Math.sin(a*8);kn.push([cx+rr*tilt*Math.cos(a),cy+rr*Math.sin(a)]);}LS(s,sol,kn);
  LS(s,sol,scallop(cx,cy,r*tilt*0.2,r*0.2,6,0.4));
  clipIn(s,[hatch(skin,4.2,f*25)],skin,sol.slice().concat([EP(cx,cy,r*tilt*0.7,r*0.7)]));LY(s,sol,skin,0);
  // rim with tacks as one zigzag and the depth of the frame
  var rim=EP(cx,cy,r*tilt,r);var tack=[];for(var k2=0;k2<=40;k2++){var a2=k2*TAU/40,rr2=k2%2?r-1:r-5;tack.push([cx+rr2*tilt*Math.cos(a2),cy+rr2*Math.sin(a2)]);}LS(s,sol,tack);LY(s,sol,rim,0);
  var dep=arc(cx,cy,r*tilt,r,-PI/2,PI/2).concat(arc(cx+f*12,cy,r*tilt,r,PI/2,-PI/2));if(f<0)dep=arc(cx,cy,r*tilt,r,PI/2,1.5*PI).concat(arc(cx-12,cy,r*tilt,r,1.5*PI,PI/2));LY(s,sol,dep,1.6,90);
  // pint glass and a stool corner behind
  var gx=cx+f*(r+70),gl=rev47(gx,cy+70,62,function(t){return 15+t*5;},10);LY(s,sol,EP(gx,cy+8,20,4),0);clipIn(s,[rows(gx-22,gx+22,cy+20,cy+70,2.4)],gl,sol.slice());LY(s,sol,gl,0);
  onT(s,R,cy+72,sol);return s;});

S('Cimbalom with hammers',['Struck, Not Plucked','Trapezoid of Strings','Café Band, Midnight','Felt and Wood','Hammers in Hand'],function(R){
  var s=[],sol=[],cx=150+RR(R,-8,8),ty=RR(R,84,92),f=f47(R);
  // trapezoid top seen from above at an angle
  var TL=[cx-110,ty],TR=[cx+110,ty],BR=[cx+132,ty+56],BL=[cx-132,ty+56];var top=[TL,TR,BR,BL];
  // two hammers lying on the strings
  [[-40,8],[20,30]].forEach(function(q){var a=[cx+q[0],ty+q[1]],b=[a[0]+f*70,a[1]+RR(R,-14,-4)];LY(s,sol,EP(b[0],b[1],5,3.5),1,0);LY(s,sol,strip45(a,b,1.2,1),0);});
  // bridges as two rows of little posts
  [[0.33,0.3],[0.66,0.7]].forEach(function(q){var a=lerp(TL,BL,q[0]),b=lerp(TR,BR,q[0]);var p=[a];for(var k=1;k<10;k++){var c=lerp(a,b,k/10);p.push([c[0]-2,c[1]],[c[0]-2,c[1]-3],[c[0]+2,c[1]-3],[c[0]+2,c[1]]);}p.push(b);LS(s,sol,p);});
  // strings: one zigzag running across the trapezoid
  var st=[],d=1;for(var k=0;k<=17;k++){var t=k/17,a=lerp(TL,BL,t),b=lerp(TR,BR,t);if(d>0)st.push(a,b);else st.push(b,a);d=-d;}clipIn(s,[st],top,sol.slice());
  var rose=[EP(cx-60,ty+28,9,5),EP(cx+60,ty+28,9,5)];rose.forEach(function(P){LS(s,sol,P.concat([P[0]]));});
  LY(s,sol,top,0);
  // case sides and legs
  var front=[BL,BR,[BR[0],BR[1]+18],[BL[0],BL[1]+18]];LY(s,sol,front,2,0);
  var fy=RR(R,182,188);[BL[0]+12,BR[0]-12,TL[0]+6,TR[0]-6].forEach(function(x,i){var y0=i<2?BL[1]+18:ty+20;var P=turned(x,y0,fy,i<2?4:3);LY(s,sol,P,0);});
  LY(s,sol,RP(cx-120,fy-30,cx+120,fy-26),0);
  room46(s,sol,R,fy);return s;});

S('Kantele on a table',['Five Strings of Birch','Runes and Tuning Pegs','Sung Before Writing','Lap of the Singer','Northern Wing'],function(R){
  var s=[],sol=[],f=f47(R),ty=RR(R,142,150),cx=150+RR(R,-8,8);
  // wing-shaped body: wide end left, narrow tail right, seen from above
  var x0=cx-f*120,x1=cx+f*118;var body=[[x0,ty-60],[x1,ty-30],[x1+f*6,ty-14],[x1,ty-6],[x0,ty+6]];
  var hole=EP(cx-f*30,ty-26,12,9);LS(s,sol,scallop(cx-f*30,ty-26,16,12,8,0.15));LY(s,sol,hole,0);clipIn(s,[hatch(hole,1.4,0)],hole,[]);
  // strings and tuning pegs
  var n=RI(R,5,7);for(var k=0;k<n;k++){var t=(k+0.5)/n,a=[x0+f*12,ty-56+t*58],b=[x1-f*10,ty-28+t*20];LS(s,sol,[a,b]);LY(s,sol,EP(b[0],b[1],2.4,2.4),0);LY(s,sol,EP(b[0]+f*4,b[1]-3,2,2),0);}
  var bar=[[x0+f*8,ty-58],[x0+f*16,ty-58],[x0+f*16,ty+4],[x0+f*8,ty+4]];LY(s,sol,bar,1.2,90);
  clipIn(s,[hatch(body,4.6,f*-6)],body,sol.slice());LY(s,sol,body,0);
  var side=[[x0,ty+6],[x1,ty-6],[x1,ty+2],[x0,ty+16]];LY(s,sol,side,1.6,0);
  // lace cloth and a candle in a holder
  var cl=[[cx-140,ty+24],[cx+140,ty+24]];var lace=bumps(cx-140,cx+140,ty+24,4,10);LS(s,sol,lace);
  var cdx=cx+f*90,cd=RP(cdx-6,ty-90,cdx+6,ty-40);LY(s,sol,[[cdx,ty-92],[cdx-3,ty-100],[cdx,ty-108],[cdx+3,ty-100]],0);LY(s,sol,cd,0);LY(s,sol,EP(cdx,ty-40,14,4),1,0);
  onT(s,R,ty+20,sol);return s;});

S('Berimbau against a wall',['One String, One Gourd','Before the Roda','Bow and Cabaça','Coin on the Wire','Rhythm for the Circle'],function(R){
  var s=[],sol=[],f=f47(R),fy=RR(R,182,186),bx=150+f*RR(R,0,20);
  // long bow from floor to near the top, leaning
  var b0=[bx-f*30,fy-2],b1=[bx+f*30,10];var mid=[bx+f*18,98];
  var bow=curve([b0,[bx-f*2,fy-60],mid,[bx+f*30,40],b1],8);var bowP=tube(bow,function(u){return 2.4-u*0.8;}).P;
  // wire string from tip to bottom
  LS(s,sol,[[b0[0]+f*14,fy-8],[b1[0]-f*2,b1[1]+4]]);
  // gourd tied near the bottom, open side toward the bow
  var gx=bx-f*4,gy=fy-48,g=EP(gx-f*10,gy,22,24);LY(s,sol,[[gx-f*2,gy-6],[gx+f*14,gy-10]],0);
  shadeE(s,gx-f*10,gy,22,24,2,f*60,-f,0.25);LY(s,sol,g,0);LS(s,sol,arc(gx-f*10,gy,22,8,0,PI));
  LY(s,sol,bowP,1.2,70);
  // stick and caxixi shaker hanging, coin
  var cax=blob([[bx+f*70,fy-92],[bx+f*86,fy-92],[bx+f*92,fy-60],[bx+f*64,fy-60]],5);LS(s,sol,[[bx+f*78,fy-92],[bx+f*78,fy-112]]);LY(s,sol,EP(bx+f*78,fy-116,5,4),0);
  clipIn(s,[zz(Math.min(bx+f*60,bx+f*96),Math.max(bx+f*60,bx+f*96),fy-92,fy-60,4)],cax,sol.slice());LY(s,sol,cax,0);LY(s,sol,EP(bx+f*78,fy-56,12,4),1,0);
  var stick=strip45([bx+f*110,fy-2],[bx+f*124,fy-118],1.6,1.4);LY(s,sol,stick,0);
  LY(s,sol,EP(bx+f*110,fy-4,6,2),0);
  // plaster wall with a painted band, tiled floor
  var t=[];floorS(t,R,fy,RI(R,12,16));t.push([[4,fy-40],[296,fy-40]]);A(t,hatchEO([RP(4,fy-40,296,fy-2)],3.2,0));A(t,hatchEO([RP(4,4,296,fy-44)],RR(R,8,10),f*30));t.push([[4,fy-44],[296,fy-44]]);behind(s,t,sol);return s;});

S('Charango on a chair',['Ten Strings, Five Courses','Bright as Altiplano','Small Body, Big Tune','Waiting for Carnival','Rosewood and Spruce'],function(R){
  var s=[],sol=[],f=f47(R),fy=RR(R,182,186),cx=150-f*RR(R,0,16);
  // chair seat and back
  var sy=fy-64,seat=[[cx-40,sy],[cx+40,sy],[cx+48,sy+10],[cx-48,sy+10]];
  // charango laid across the seat diagonally, leaning against the back
  var p0=[cx-f*34,sy+2],p1=[cx+f*70,sy-118];
  var body=body46(p0,lerp(p0,p1,0.48),function(u){return 20*Math.sin(Math.min(1,u*1.05)*PI*0.98)*(u<0.5?1.02:0.86)+6;},36);
  var neck=strip45(lerp(p0,p1,0.46),lerp(p0,p1,0.92),5,4.2);var head=strip45(lerp(p0,p1,0.9),p1,6,7);
  var pegs=[];for(var k=0;k<5;k++){var c=lerp(lerp(p0,p1,0.92),p1,(k+0.5)/5),dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;pegs.push([c[0]+nx*7,c[1]+ny*7],[c[0]+nx*12,c[1]+ny*12],[c[0]+nx*7,c[1]+ny*7],[c[0]-nx*7,c[1]-ny*7],[c[0]-nx*12,c[1]-ny*12],[c[0]-nx*7,c[1]-ny*7]);}LS(s,sol,pegs);
  LY(s,sol,head,0);
  // strings and frets
  var fr=[];for(var k2=1;k2<12;k2++){var c2=lerp(lerp(p0,p1,0.46),lerp(p0,p1,0.9),k2/12);var dx2=p1[0]-p0[0],dy2=p1[1]-p0[1],l2=Math.hypot(dx2,dy2);fr.push([[c2[0]-dy2/l2*4.6,c2[1]+dx2/l2*4.6],[c2[0]+dy2/l2*4.6,c2[1]-dx2/l2*4.6]]);}fr.forEach(function(F){LS(s,sol,F);});
  for(var k3=-2;k3<=2;k3++){var dx3=p1[0]-p0[0],dy3=p1[1]-p0[1],l3=Math.hypot(dx3,dy3),o=k3*1.6;LS(s,sol,[[lerp(p0,p1,0.12)[0]-dy3/l3*o,lerp(p0,p1,0.12)[1]+dx3/l3*o],[lerp(p0,p1,0.9)[0]-dy3/l3*o,lerp(p0,p1,0.9)[1]+dx3/l3*o]]);}
  LY(s,sol,neck,0);var rh=lerp(p0,p1,0.28);LY(s,sol,EP(rh[0],rh[1],7,7),0);var br=lerp(p0,p1,0.12);LY(s,sol,strip45([br[0]-8,br[1]+5],[br[0]+8,br[1]-5],1.5,1.5),0);
  clipIn(s,[hatch(body,3.6,30)],body,sol.slice());LY(s,sol,body,0);
  // woven cloth hanging over the chair back
  var back=[[cx-36,sy],[cx-40,sy-96],[cx+40,sy-96],[cx+36,sy]];var cloth=[[cx-44,sy-90],[cx+44,sy-90],[cx+38,sy-40],[cx-38,sy-40]];
  clipIn(s,[zz(cx-46,cx+46,sy-90,sy-40,5)],cloth,sol.slice());LY(s,sol,cloth,0);LS(s,sol,comb(cx-38,cx+38,sy-40,-6,5));
  LY(s,sol,seat,1.4,0);[[cx-44,sy+10],[cx+44,sy+10]].forEach(function(q){LY(s,sol,RP(q[0]-2.5,q[1],q[0]+2.5,fy),0);});
  [cx-36,cx+36].forEach(function(x){LY(s,sol,RP(x-2.5,sy-100,x+2.5,sy),0);});
  for(var k4=0;k4<3;k4++)LY(s,sol,RP(cx-36,sy-96+k4*14,cx+36,sy-92+k4*14),0);
  room46(s,sol,R,fy);return s;});

S('Cittern on a stand',['Wire Strings, Pear Body','Barber Shop Tune','Pinned at the Rose','Before the Guitar','Brass and Pearwood'],function(R){
  var s=[],sol=[],f=f47(R),fy=RR(R,182,186),cx=150+f*RR(R,0,20);
  var p0=[cx,fy-34],p1=[cx+f*RR(R,6,14),20];
  var body=body46(p0,lerp(p0,p1,0.5),function(u){return 8+40*Math.pow(Math.sin(Math.min(1,u)*PI*0.98),0.8)*(1-u*0.45);},40);
  var neck=strip45(lerp(p0,p1,0.48),lerp(p0,p1,0.88),6,5);var head=prof45(lerp(p0,p1,0.87),p1,function(u){return 6+3*Math.sin(u*PI);},12);
  var sc=EP(p1[0],p1[1]+4,6,6);LY(s,sol,sc,1,0);
  var pg=[];for(var k=0;k<4;k++){var c=lerp(lerp(p0,p1,0.88),p1,(k+0.5)/4);pg.push([c[0]-7,c[1]],[c[0]-13,c[1]],[c[0]-7,c[1]],[c[0]+7,c[1]],[c[0]+13,c[1]],[c[0]+7,c[1]]);}LS(s,sol,pg);LY(s,sol,head,0);
  var fr=[];for(var k2=1;k2<14;k2++){var c2=lerp(lerp(p0,p1,0.48),lerp(p0,p1,0.86),Math.pow(k2/14,0.9));fr.push([[c2[0]-6,c2[1]],[c2[0]+6,c2[1]]]);}fr.forEach(function(F){LS(s,sol,F);});
  for(var k3=-2;k3<=2;k3++)LS(s,sol,[[p0[0]+k3*2,p0[1]-10],[lerp(p0,p1,0.88)[0]+k3*1.6,lerp(p0,p1,0.88)[1]]]);
  LY(s,sol,neck,0);
  var rc=lerp(p0,p1,0.33);var rose=EP(rc[0],rc[1],11,11);var st=[];for(var k4=0;k4<=24;k4++){var a=k4*TAU/24,rr=k4%2?4:10;st.push([rc[0]+rr*Math.cos(a),rc[1]+rr*Math.sin(a)]);}LS(s,sol,st);LY(s,sol,rose,0);
  LY(s,sol,RP(p0[0]-12,p0[1]-14,p0[0]+12,p0[1]-10),1,0);
  clipIn(s,[hatch(body,3.4,f*20)],body,sol.slice());LY(s,sol,body,0);
  // wooden A stand
  LY(s,sol,strip45([cx-36,fy],[cx,fy-40],2,2),0);LY(s,sol,strip45([cx+36,fy],[cx,fy-40],2,2),0);LY(s,sol,RP(cx-30,fy-30,cx+30,fy-26),0);
  // a music stand with a page beside
  var mx=cx-f*100,pg2=RP(mx-34,60,mx+34,108);var lines=[];for(var y=68;y<104;y+=8)lines.push(wave(mx-30,mx+30,y,0.6,14));lines.forEach(function(L){LS(s,sol,L);});LY(s,sol,pg2,0);LY(s,sol,RP(mx-38,108,mx+38,112),0);LY(s,sol,RP(mx-1.5,112,mx+1.5,fy-20),0);
  LS(s,sol,[[mx-26,fy],[mx,fy-20],[mx+26,fy]]);
  room46(s,sol,R,fy);return s;});

S('Coping saw and fretwork',['Tight Blade, Tight Curve','Scrolls in Plywood','Cut on the Pull','Bird Bracket Half Done','Sawdust on the Bench'],function(R){
  var s=[],sol=[],f=f47(R),ty=RR(R,148,154);
  // fretwork panel clamped at the bench edge, half cut: a bird and scrolls
  var px=150-f*40,P=RP(px-70,ty-100,px+70,ty-4);
  var bird=blob([[px-30,ty-50],[px-10,ty-70],[px+16,ty-66],[px+30,ty-80],[px+36,ty-76],[px+30,ty-62],[px+20,ty-46],[px-6,ty-40]],5);LS(s,sol,bird.concat([bird[0]]));
  LS(s,sol,spiral(px-48,ty-30,2,12,1.6));LS(s,sol,spiral(px+48,ty-30,2,12,1.6,PI));LS(s,sol,spiral(px-48,ty-80,2,10,1.4,PI/2));LS(s,sol,spiral(px+48,ty-82,2,10,1.4));
  var cut=EP(px+48,ty-30,10,10);clipIn(s,[hatch(cut,1.4,45)],cut,[]);
  clipIn(s,[hatch(P,4.5,f*20)],P,sol.slice().concat([bird]));LY(s,sol,P,0);
  // the saw: deep U frame, blade passing through the panel, handle below
  var bx=px+f*20,top=ty-112,bot=ty+18,dep=f*90;
  var frame=[[bx,top]].concat(quad([bx,top],[bx+dep*1.1,top],[bx+dep,top+30],10)).concat([[bx+dep,bot-30]]).concat(quad([bx+dep,bot-30],[bx+dep*1.1,bot],[bx,bot],10));
  var ft=tube(frame,function(){return 2.2;}).P;LY(s,sol,ft,0);LS(s,sol,[[bx,top],[bx,bot]]);
  var hd=prof45([bx,bot],[bx,bot+34],function(u){return 5+2*Math.sin(u*PI);},10);LY(s,sol,hd,1.2,0);
  // G clamp holding the panel
  var cxp=px-f*58,clamp=[[cxp,ty-14],[cxp,ty+20],[cxp+f*16,ty+20],[cxp+f*16,ty+14],[cxp+f*6,ty+14],[cxp+f*6,ty-8],[cxp+f*16,ty-8],[cxp+f*16,ty-14]];LY(s,sol,clamp,1.2,90);
  // shavings
  for(var k=0;k<5;k++){var x=px+RR(R,-60,60);LS(s,sol,spiral(x,ty+6,1,4,1.2));}
  var bg=[];tableS(bg,R,ty,'stripes');behind(s,bg,sol);return s;});

S('Marking gauge on a board',['Scribe Along the Grain','A Line You Can Feel','Beech Stock, Brass Pin','Set Once, Mark Twice','The Joiner Begins'],function(R){
  var s=[],sol=[],f=f47(R),cy=RR(R,108,116);
  // board in perspective with grain, gauge on it, scribed line along the edge
  var B=[[30,cy-26],[270,cy-26],[290,cy+30],[10,cy+30]];var side=[[10,cy+30],[290,cy+30],[290,cy+44],[10,cy+44]];
  var gx=150+f*RR(R,10,30);
  // the gauge: beam lying along the board, stock (square block) across it, thumbscrew
  var beam=[[gx-f*90,cy+4],[gx+f*70,cy+4],[gx+f*72,cy+12],[gx-f*88,cy+12]];
  var stock=[[gx-14,cy-26],[gx+14,cy-26],[gx+18,cy+30],[gx-18,cy+30]];var stockTop=[[gx-14,cy-26],[gx+14,cy-26],[gx+10,cy-34],[gx-18,cy-34]];
  var screw=EP(gx,cy-44,8,5);LY(s,sol,screw,1.2,0);LY(s,sol,RP(gx-2,cy-40,gx+2,cy-32),0);
  LY(s,sol,stockTop,1.6,0);LY(s,sol,stock,0);clipIn(s,[hatch(stock,3,f*80)],stock,[]);
  LY(s,sol,beam,1.6,0);LY(s,sol,EP(gx-f*86,cy+8,3,4),0);
  // scribed line and pencil mark
  LS(s,sol,[[14,cy+22],[286,cy+22]]);LS(s,sol,[[200,cy-26],[205,cy+30]]);
  var gr=[];for(var k=0;k<7;k++){var y=cy-20+k*7;gr.push(wave(24-k*2,276+k*2,y,1.2,RR(R,40,70),R()*6));}clipIn(s,gr,B,sol.slice());
  LY(s,sol,B,0);LY(s,sol,side,2,0);
  // try square and pencil
  var sqx=150-f*100,sq=[[sqx,cy-60],[sqx+f*10,cy-60],[sqx+f*10,cy+14],[sqx+f*70,cy+14],[sqx+f*70,cy+22],[sqx,cy+22]];var hand=RP(sqx-6,cy-60,sqx+f*0+6,cy+22);
  LY(s,sol,sq,0);
  var p0=[sqx+f*30,cy+60],p1=[sqx+f*110,cy+64];LY(s,sol,strip45(p0,p1,2.6,2.6),1,0);LY(s,sol,[[p1[0],p1[1]-2.6],[p1[0]+f*10,p1[1]],[p1[0],p1[1]+2.6]],0);
  // bench below: planks
  var bg=[];bg.push([[4,cy+50],[296,cy+50]]);bg.push(rows(4,296,cy+56,196,RR(R,9,11)));A(bg,hatchEO([RP(4,4,296,cy+50)],RR(R,6.5,8),90));behind(s,bg,sol);return s;});

S('Micrometer on a bench',['A Thousandth Matters','Ratchet Click','Thimble and Sleeve','Measured Twice','Gauge for the Shaft'],function(R){
  var s=[],sol=[],f=f47(R),cy=RR(R,92,100),fx=150-f*RR(R,40,56),r=RR(R,40,44);
  // U frame opening upward; anvil on one tip, spindle on the other, sleeve and thimble running out sideways
  var ay=cy;var tipA=[fx-f*r,ay],tipS=[fx+f*r,ay];
  // the steel shaft being measured, standing between the faces
  var sh=RP(fx-9,ay-60,fx+9,ay+14);LY(s,sol,EP(fx,ay-60,9,3),0);LY(s,sol,sh,0);sh47(s,sol,sh,1,0.35,1.4,90);
  LY(s,sol,f>0?RP(fx-r,ay-5,fx-9,ay+5):RP(fx+9,ay-5,fx+r,ay+5),0);
  var sp=f>0?RP(fx+9,ay-5,fx+r,ay+5):RP(fx-r,ay-5,fx-9,ay+5);LY(s,sol,sp,0);
  var s0=tipS[0];var sleeve=f>0?RP(s0,ay-8,s0+60,ay+8):RP(s0-60,ay-8,s0,ay+8);var tm=f>0?RP(s0+60,ay-11,s0+104,ay+11):RP(s0-104,ay-11,s0-60,ay+11);var rt=f>0?RP(s0+104,ay-7,s0+126,ay+7):RP(s0-126,ay-7,s0-104,ay+7);
  var bev=f>0?[[s0+60,ay-11],[s0+54,ay-8],[s0+54,ay+8],[s0+60,ay+11]]:[[s0-60,ay-11],[s0-54,ay-8],[s0-54,ay+8],[s0-60,ay+11]];LY(s,sol,bev,0);
  var scale=[[s0,ay]];for(var k=0;k<=12;k++){var x=s0+f*(4+k*4);scale.push([x,ay],[x,ay-(k%2?3:6)],[x,ay]);}scale.push([s0+f*58,ay]);LS(s,sol,scale);
  clipIn(s,[zz(Math.min(s0+f*60,s0+f*104),Math.max(s0+f*60,s0+f*104),ay-11,ay+11,2.4)],tm,sol.slice());LY(s,sol,tm,0);clipIn(s,[hatch(rt,1.4,0)],rt,[]);LY(s,sol,rt,0);LY(s,sol,sleeve,0);
  // lock lever and the frame itself, with an insulating grip panel
  LY(s,sol,[[s0-f*4,ay-8],[s0-f*10,ay-22],[s0-f*4,ay-24],[s0+f*2,ay-8]],0);
  var outer=arc(fx,ay,r+8,r+12,0,PI),inner=arc(fx,ay,r-8,r-12,PI,0);var fr=outer.concat(inner);
  var grip=arc(fx,ay,r+4,r+8,0.5,PI-0.5).concat(arc(fx,ay,r-4,r-8,PI-0.5,0.5));LY(s,sol,grip,0);clipIn(s,[hatch(grip,1.6,45)],grip,[]);
  LY(s,sol,fr,0);
  // fitted box with velvet slot, and the bench
  var bxx=150,box=RP(bxx-120,cy+66,bxx+120,cy+92);LY(s,sol,box,0);clipIn(s,[hatch(box,3,f*30)],box,sol.slice());LY(s,sol,[[bxx-120,cy+66],[bxx-104,cy+56],[bxx+136,cy+56],[bxx+120,cy+66]],0);
  var bg=[];bg.push([[4,cy+92],[296,cy+92]]);bg.push(rows(4,296,cy+98,196,RR(R,5,7)));A(bg,hatchEO([RP(4,4,296,cy+92)],RR(R,9,11),45));A(bg,hatchEO([RP(4,4,296,cy+92)],RR(R,9,11),-45));behind(s,bg,sol);return s;});

S('Bandsaw in a workshop',['Endless Blade','Curve in the Oak','Guard Down, Fence Set','Two Wheels Inside','Sawdust Drift'],function(R){
  var s=[],sol=[],f=f47(R),fy=RR(R,182,186),cx=150+f*RR(R,0,16);
  // tall cabinet: upper and lower wheel housings, table, column
  var tw=46,uy=52,ly=128;var up=[[cx-tw,uy]].concat(arc(cx,uy,tw,36,PI,TAU)).concat([[cx+tw,uy],[cx+tw,uy+20],[cx-tw,uy+20]]);
  var tb=[[cx-64,ly-24],[cx+64,ly-24],[cx+74,ly-16],[cx-54,ly-16]];
  // board on the table being cut along a curve
  var bd=[[cx-50,ly-30],[cx+40,ly-30],[cx+50,ly-24],[cx-40,ly-24]];var cut=quad([cx,ly-30],[cx-20,ly-28],[cx-46,ly-26],6);
  LS(s,sol,cut);LY(s,sol,bd,1.4,0);
  // blade from upper housing to table
  LS(s,sol,[[cx+2,uy+20],[cx+2,ly-30]]);LY(s,sol,RP(cx-4,uy+20,cx+4,uy+40),1,90);
  LY(s,sol,tb,0);LY(s,sol,RP(cx-54,ly-16,cx+64,ly-12),0);
  // lower housing and stand
  var lo=[[cx-tw,ly-12],[cx+tw,ly-12],[cx+tw,ly+20]].concat(arc(cx,ly+20,tw,26,0,PI)).concat([[cx-tw,ly+20]]);
  LY(s,sol,EP(cx,ly+10,8,8),0);LS(s,sol,[[cx-30,ly+10],[cx+30,ly+10]]);
  clipIn(s,[hatch(lo,3,f*45)],lo,sol.slice());LY(s,sol,lo,0);
  // column at the back joining the two housings
  var col=RP(cx-f*tw-f*0,uy+20,cx-f*tw+f*14,ly-12);if(f<0)col=RP(cx+tw-14,uy+20,cx+tw,ly-12);LY(s,sol,col,2,90);
  LY(s,sol,EP(cx,uy-4,6,6),0);clipIn(s,[hatch(up,3,-f*45)],up,sol.slice());LY(s,sol,up,0);
  var stand=[[cx-34,ly+46],[cx+34,ly+46],[cx+44,fy],[cx-44,fy]];LY(s,sol,stand,0);clipIn(s,[zz(cx-44,cx+44,ly+46,fy,6)],stand,sol.slice());
  // switch box and a dust pile; pegboard of tools on the wall
  LY(s,sol,RP(cx+tw,ly-6,cx+tw+12,ly+8),1,0);
  var pile=arc(cx-f*80,fy,34,12,PI,TAU);LY(s,sol,pile.concat([pile[0]]),2.2,0);
  var pb=RP(cx-f*130-34,40,cx-f*130+34,110);var pegs=[];for(var y=50;y<104;y+=10)for(var x=cx-f*130-26;x<cx-f*130+30;x+=12)pegs.push([[x,y],[x+1,y]]);
  [[cx-f*130-16,52,cx-f*130-16,96],[cx-f*130+6,52,cx-f*130+6,88],[cx-f*130+22,52,cx-f*130+22,100]].forEach(function(q){LY(s,sol,RP(q[0]-2,q[1],q[2]+2,q[3]),0);});
  LY(s,sol,pb,0);
  room46(s,sol,R,fy);return s;});

S('Weighing machine on a pier',['Your Weight for a Penny','End of the Pier','Sea Air and Scales','Stand Still, Please','Dial Facing the Sea'],function(R){
  var s=[],sol=[],f=f47(R),dy=RR(R,150,156),cx=150-f*RR(R,24,40);
  // tall cast-iron machine: base plate, pillar, dial head with a pointer
  var base=[[cx-34,dy],[cx+34,dy],[cx+40,dy+10],[cx-40,dy+10]];var pil=[[cx-12,dy],[cx-16,dy-70],[cx+16,dy-70],[cx+12,dy]];
  var hc=[cx,dy-106],dial=EP(hc[0],hc[1],30,30),dialIn=EP(hc[0],hc[1],22,22);
  LS(s,sol,ticks46(hc[0],hc[1],16,20,-PI*0.75,PI*0.75,20));var pa=RR(R,-1.4,1.4);LS(s,sol,[[hc[0],hc[1]],[hc[0]+18*Math.sin(pa),hc[1]-18*Math.cos(pa)]]);
  LY(s,sol,dialIn,0);LY(s,sol,dial,0);var ring=EP(hc[0],hc[1],36,36);clipIn(s,[spiral(hc[0],hc[1],31,35.5,3)],ring,[]);LY(s,sol,ring,0);
  LY(s,sol,[[cx-8,hc[1]-36],[cx,hc[1]-48],[cx+8,hc[1]-36]],0);
  var coin=RP(cx-6,dy-56,cx+6,dy-50);LY(s,sol,coin,0);
  clipIn(s,[scallopRows(cx-18,cx+18,dy-66,dy-4,6,6)],pil,sol.slice());LY(s,sol,pil,0);
  LY(s,sol,base,1.6,0);LY(s,sol,[[cx-34,dy],[cx-20,dy-6],[cx+20,dy-6],[cx+34,dy]],0);
  // pier railings and lamp post, boards, sea
  var lx=cx+f*110,lp=RP(lx-2.5,dy-128,lx+2.5,dy);LY(s,sol,EP(lx,dy-138,7,10),1.2,90);LY(s,sol,[[lx-9,dy-128],[lx+9,dy-128]],0);LY(s,sol,lp,0);
  var rail=[];rail.push([[4,dy-30],[296,dy-30]]);rail.push([[4,dy-24],[296,dy-24]]);A(rail,[comb(4,296,dy,30,12)]);behind(s,rail,sol);
  var bg=[];furrows(bg,R,dy,RI(R,16,22));behind(s,bg,sol);
  var sea=[];sea.push(waterS(R,4,296,dy-72,dy-32,RR(R,5,6),1));sea.push([[4,dy-74],[296,dy-74]]);behind(s,sea,sol);sky(s,R,dy-75,sol);return s;});

S('Archimedes screw at a pump house',['Lifting the Water Slowly','Turning Since the Morning','Spiral in the Trough','Fish Pass Beside','Low Land, High Water'],function(R){
  var s=[],sol=[],f=f47(R),gy=RR(R,150,156);
  // inclined screw in an open trough from low water up to the pump house
  var p0=[150-f*120,gy+28],p1=[150+f*70,gy-62];var L=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),ux=(p1[0]-p0[0])/L,uy=(p1[1]-p0[1])/L,nx=-uy,ny=ux,W=22;
  var flights=[],n=Math.floor(L/12);for(var i=0;i<=n*8;i++){var t=i/(n*8),c=lerp(p0,p1,t),a=t*n*TAU;flights.push([c[0]+nx*W*Math.cos(a)+ux*4*Math.sin(a),c[1]+ny*W*Math.cos(a)+uy*4*Math.sin(a)]);}
  var core=strip45(p0,p1,6,6);var outline=strip45(p0,p1,W,W);
  LY(s,sol,core,0);clipIn(s,[flights],outline,sol.slice());
  var trough=strip45(lerp(p0,p1,-0.02),lerp(p0,p1,1.02),W+6,W+6);var tr=[trough[2],trough[3],[trough[3][0],trough[3][1]+8],[trough[2][0],trough[2][1]+8]];LY(s,sol,tr,1.6,0);sol.push(outline);LS(s,sol,OP(outline));
  // pump house with a pitched roof and a door, at the top
  var hx=150+f*104,hw=40,ht=56,hb=gy-40;var house=RP(hx-hw,hb-ht,hx+hw,hb);var roof=[[hx-hw-8,hb-ht],[hx,hb-ht-30],[hx+hw+8,hb-ht]];
  LY(s,sol,roof,0);clipIn(s,[rows(hx-hw-8,hx+hw+8,hb-ht-28,hb-ht,4)],roof,sol.slice());win(s,hx-12,hb-ht+12,12,14,2);sol.push(RP(hx-12,hb-ht+12,hx,hb-ht+26));
  LY(s,sol,RP(hx+8,hb-30,hx+24,hb),2,90);clipIn(s,[brickS(hx-hw,hb-ht,hx+hw,hb,10,6)],house,sol.slice());LY(s,sol,house,0);
  // embankment, the upper channel and the lower ditch
  var bank=[[4,gy+10],[150-f*60,gy+10],[hx-f*hw-20,hb],[296,hb],[296,196],[4,196]];if(f<0)bank=bank.map(function(p){return p;});
  var bg=[];bg.push(waterS(R,4,296,gy+14,196,RR(R,5,6),1));bg.push([[4,gy+12],[296,gy+12]]);
  bg.push([[4,hb],[296,hb]]);bg.push(waterS(R,4,296,hb+4,hb+16,4,0.8));bg.push(hatch([[4,hb+18],[296,hb+18],[296,gy+10],[4,gy+10]],RR(R,3.6,4.4),f*25)[0]||[[4,hb+18],[296,hb+18]]);A(bg,hatch([[4,hb+18],[296,hb+18],[296,gy+10],[4,gy+10]],RR(R,3.6,4.4),f*25));
  behind(s,bg,sol);sky(s,R,hb-1,sol);return s;});

S('Shaduf by a canal',['Counterweight of Mud','Bucket Up, Pole Down','Older Than the Wheel','Watering the Beans','Lever and Palm'],function(R){
  var s=[],sol=[],f=f47(R),gy=RR(R,132,138);
  // two posts with a crossbar, a long pole pivoting on it, bucket on a rope at one end, stone weight at the other
  var px=150-f*10,pt=gy-70;[px-10,px+10].forEach(function(x){LY(s,sol,[[x-3,gy],[x-2.5,pt],[x+2.5,pt],[x+3,gy]],1.2,90);});LY(s,sol,RP(px-16,pt-4,px+16,pt),0);
  var a=RR(R,0.25,0.45)*f;var e1=[px+f*110*Math.cos(a),pt+110*Math.sin(Math.abs(a))],e2=[px-f*60*Math.cos(a),pt-60*Math.sin(Math.abs(a))];
  e1=[px+f*110,pt+RR(R,26,40)];e2=[px-f*62,pt-RR(R,16,24)];
  var pole=strip45(e2,e1,2.6,1.8);
  var wt=EP(e2[0],e2[1]+10,14,12);clipIn(s,[hatch(wt,2,40)],wt,[]);LY(s,sol,wt,0);
  LY(s,sol,pole,0);
  var by=gy+26,bucket=[[e1[0]-9,by],[e1[0]+9,by],[e1[0]+7,by+14],[e1[0]-7,by+14]];LY(s,sol,bucket,1.6,90);LS(s,sol,[e1,[e1[0],by]]);LY(s,sol,arc(e1[0],by,9,6,PI,TAU),0);
  // canal bank in front with water below, fields and palms behind
  var bank=[[4,gy],[296,gy],[296,gy+16],[4,gy+16]];
  var palm=function(x,b,h){var tr=curve([[x,b],[x+3,b-h*0.5],[x-2,b-h]],6);LY(s,sol,tube(tr,function(u){return 3-u;}).P,0);var cx2=x-2,cy2=b-h;for(var k=0;k<7;k++){var an=PI*1.05+k*PI*0.9/6;var tip=[cx2+28*Math.cos(an),cy2+20*Math.sin(an)+8];LY(s,sol,lens([cx2,cy2],tip,4),0);}};
  palm(150+f*100,gy,RR(R,70,80));palm(150+f*130,gy,RR(R,52,60));
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(waterS(R,4,296,gy+18,196,RR(R,4.6,5.4),1));bg.push([[4,gy+16],[296,gy+16]]);A(bg,hatch(bank,3,f*20));
  var fl=[];furrows(fl,R,gy-30,RI(R,14,20));bg.push([[4,gy-30],[296,gy-30]]);fl.forEach(function(q){bg.push(q);});
  behind(s,bg.filter(function(q){return q.every(function(p){return p[1]<=gy||p[1]>=gy+16||true;});}).map(function(q){return q;}),sol.concat([RP(4,gy+16.1,296,gy+17)]));
  sky(s,R,gy-31,sol);return s;});

S('Ketch under sail',['Main and Mizzen','Running Before It','Tan Sails, Grey Sea','Two Masts, One Wind','Close Hauled'],function(R){
  var s=[],sol=[],f=f47(R),wy=RR(R,138,146),cx=150+f*RR(R,0,16);
  // hull with sheer line and a wake
  var hl=[[cx-f*90,wy-14],[cx+f*84,wy-20],[cx+f*70,wy+4],[cx-f*70,wy+4]];
  var m1=cx+f*10,m2=cx-f*56;
  // sails: main (big gaff), mizzen (smaller), jib forward
  var main=[[m1+f*4,wy-24],[m1+f*4,wy-140],[m1-f*50,wy-130],[m1-f*58,wy-28]];
  var miz=[[m2+f*3,wy-22],[m2+f*3,wy-100],[m2-f*26,wy-94],[m2-f*32,wy-24]];
  var jib=[[m1+f*8,wy-126],[cx+f*108,wy-22],[m1+f*10,wy-26]];
  [main,miz,jib].forEach(function(P,i){var sh=[];var n=i===2?4:5;for(var k=1;k<n;k++){var a=lerp(P[0],P[1],k/n),b=lerp(P[P.length-1],P[2]||P[1],k/n);sh.push([a,b]);}clipIn(s,sh,P,sol.slice());
    clipIn(s,[hatch(P,i===2?2.8:3.6,f*10)],P,sol.slice());LY(s,sol,P,0);});
  LY(s,sol,RP(m1+f*4-1.5,wy-150,m1+f*4+1.5,wy-20),0);LY(s,sol,RP(m2+f*3-1.5,wy-108,m2+f*3+1.5,wy-20),0);
  LY(s,sol,strip45([cx+f*82,wy-20],[cx+f*120,wy-26],1,1),0);LS(s,sol,[[m1+f*4,wy-150],[cx+f*120,wy-26]]);LS(s,sol,[[m2+f*3,wy-108],[m1+f*4,wy-150]]);
  LY(s,sol,hl,0);clipIn(s,[hatch(hl,1.8,0)],[[cx-f*90,wy-6],[cx+f*84,wy-12],[cx+f*70,wy+4],[cx-f*70,wy+4]],sol.slice());
  // wake and waves, a distant headland touching the horizon
  var bg=[];bg.push([[4,wy-30],[296,wy-30]]);bg.push(waterS(R,4,296,wy-26,196,RR(R,5,6),1.4));
  var hd=[[4,wy-30],[30,wy-44],[70,wy-48],[110,wy-38],[130,wy-30]];if(f<0)hd=hd.map(function(p){return [300-p[0],p[1]];});bg.push(hd);A(bg,hatch(hd.concat([hd[0]]),2.6,30));
  behind(s,bg,sol);sky(s,R,wy-31,sol);return s;});

S('Half-track on a sandy track',['Wheels Up Front','Tracks in the Dunes','Desert Survey Truck','Ruts to the Horizon','Canvas Tilt'],function(R){
  var s=[],sol=[],f=f47(R),gy=RR(R,156,162),cx=150+f*RR(R,0,14);
  // body: cab with flat bonnet, canvas tilt at the back, wheel at front, track unit at rear
  var fw=cx+f*72,tr0=cx-f*84,tr1=cx-f*10;
  var wheel=[];tyre(s,sol,fw,gy-16,16,1.4);
  // track: long rounded loop with bogie wheels
  var tl=Math.min(tr0,tr1),tr=Math.max(tr0,tr1),T=[[tl,gy-30]].concat([[tr,gy-30]]).concat(arc(tr,gy-15,15,15,-PI/2,PI/2)).concat([[tl,gy]]).concat(arc(tl,gy-15,15,15,PI/2,1.5*PI));
  for(var k=0;k<4;k++){var bx=tl+8+k*(tr-tl-16)/3;LY(s,sol,EP(bx,gy-13,9,9),0);LY(s,sol,EP(bx,gy-13,3,3),0);}
  var Tin=[[tl,gy-25],[tr,gy-25]].concat(arc(tr,gy-15,10,10,-PI/2,PI/2)).concat([[tl,gy-5]]).concat(arc(tl,gy-15,10,10,PI/2,1.5*PI));
  var links=[];for(var i=0;i<T.length-1;i+=2){var p=T[i];links.push([[p[0],p[1]],[p[0]+(Tin[Math.min(i,Tin.length-1)][0]-p[0]),p[1]+(Tin[Math.min(i,Tin.length-1)][1]-p[1])]]);}
  clipIn(s,[zz(tl-16,tr+16,gy-32,gy+2,3.2)],T,sol.slice());LY(s,sol,T,0);
  // body shell
  var by=gy-34,bd=[[cx-f*96,by],[cx-f*96,by-34],[cx+f*0,by-34],[cx+f*10,by-58],[cx+f*40,by-58],[cx+f*46,by-34],[cx+f*96,by-28],[cx+f*98,by],[fw+f*18,by]];
  var tilt=[[cx-f*96,by-34],[cx-f*96,by-70]].concat(quad([cx-f*96,by-70],[cx-f*48,by-82],[cx-f*4,by-70],10)).concat([[cx-f*4,by-34]]);
  clipIn(s,[rows(Math.min(cx-f*96,cx-f*4),Math.max(cx-f*96,cx-f*4),by-76,by-36,6)],tilt,sol.slice());LY(s,sol,tilt,0);
  var ws=[[cx+f*14,by-54],[cx+f*38,by-54],[cx+f*42,by-38],[cx+f*12,by-38]];LY(s,sol,ws,0);
  LY(s,sol,EP(cx+f*80,by-26,4,4),0);var grille=[];for(var k2=0;k2<5;k2++)grille.push([[cx+f*(86+k2*2),by-24],[cx+f*(86+k2*2),by-6]]);grille.forEach(function(G){LS(s,sol,G);});
  var arch=arc(fw,gy-16,22,22,PI,TAU);LS(s,sol,arch);
  sol.push(bd);clipIn(s,[hatch(bd,3,f*60)],bd,sol.slice(0,-1));LS(s,sol,OP(bd));
  // track ruts in sand, dunes behind
  var bg=[];sand(bg,R,gy+4);bg.push([[4,gy],[296,gy]]);var du=[];for(var x=4;x<=296;x+=6)du.push([x,gy-30-14*Math.sin(x/50+R())-6*Math.sin(x/17)]);bg.push(du);A(bg,hatchEO([du.concat([[296,gy],[4,gy]])],4,f*-20));
  behind(s,bg,sol);sky(s,R,gy-48,sol);return s;});

S('Railbus at a halt',['One Car Train','Request Stop','Hourly, Mostly','Branch Line Morning','Wave to the Driver'],function(R){
  var s=[],sol=[],f=f47(R),ry=RR(R,150,156),cx=150+f*RR(R,0,16);
  // a single short railcar with a rounded roof, windows, two axles
  var x0=cx-110,x1=cx+70,top=ry-74;var body=[[x0,ry-14],[x0,top+10]].concat(quad([x0,top+10],[x0,top],[x0+14,top],6)).concat([[x1-14,top]]).concat(quad([x1-14,top],[x1+10,top],[x1+10,top+30],8)).concat([[x1+10,ry-14]]);
  var wins=[];for(var k=0;k<6;k++){var wx=x0+14+k*24;wins.push(RP(wx,top+12,wx+18,top+32));}
  wins.forEach(function(W){LY(s,sol,W,0);});LY(s,sol,[[x1-8,top+8],[x1+6,top+24],[x1+6,top+34],[x1-8,top+34]],2,40);
  LY(s,sol,RP(x0+14+6*24,top+12,x0+14+6*24+12,ry-18),0);
  LS(s,sol,[[x0,top+40],[x1+10,top+40]]);LS(s,sol,[[x0,top+44],[x1+10,top+44]]);
  clipIn(s,[hatch(body,3.4,0)],RP(x0,top+44,x1+12,ry-14),sol.slice());LY(s,sol,body,0);
  [x0+30,x1-30].forEach(function(x){wheel(s,x,ry-8,8,6,0);sol.push(EP(x,ry-8,8,8));});
  LY(s,sol,RP(x0+4,ry-14,x1+6,ry-10),0);
  // platform with a name board and a shelter
  var py=ry-16;var plat=[[cx+82,ry],[296,ry],[296,py],[cx+82,py]];var nb=RP(cx+110,py-44,cx+170,py-32);LY(s,sol,nb,0);LS(s,sol,[[cx+116,py-38],[cx+164,py-38]]);LY(s,sol,RP(cx+118,py-32,cx+120,py),0);LY(s,sol,RP(cx+160,py-32,cx+162,py),0);
  var sh=RP(cx+180,py-50,296,py);LY(s,sol,[[cx+174,py-50],[296,py-60],[296,py-54],[cx+180,py-46]],1.4,0);clipIn(s,[planks(cx+180,py-46,296,py,6,true).reduce(function(a,b){return a.concat(b);},[])],sh,sol.slice());LY(s,sol,sh,0);
  LY(s,sol,plat,0);clipIn(s,[zz(cx+82,296,py,ry,8)],plat,sol.slice());
  // rails and sleepers, hedge and sky
  var bg=[];bg.push([[4,ry],[296,ry]]);bg.push([[4,ry+6],[296,ry+6]]);bg.push(zz(4,296,ry+6,ry+12,RR(R,7,9)));sand(bg,R,ry+16);
  var hd=[[4,ry-30]];for(var x=4;x<=296;x+=10)hd.push([x,ry-44-RR(R,0,10)]);hd.push([296,ry-30]);bg.push(hd);A(bg,hatchEO([hd.concat([[296,ry-28],[4,ry-28]])],2.6,50));bg.push([[4,ry-28],[296,ry-28]]);
  behind(s,bg,sol);sky(s,R,ry-50,sol);return s;});

S('Semaphore signal by the line',['Arm Down, Line Clear','Red Lamp, White Stripe','The Distant Signal','Wire from the Box','Lattice Post'],function(R){
  var s=[],sol=[],f=f47(R),gy=RR(R,160,166),px=150+f*RR(R,30,50);
  // tall lattice post with ladder, arm and spectacle plate with two lenses
  var top=RR(R,22,28),pw=7;var post=[[px-pw,gy],[px-pw+2,top],[px+pw-2,top],[px+pw,gy]];
  var off=RR(R,0,1)<0.5;var ang=off?0:-0.7*f;
  var arm=rot(RP(px+f*8,top+18,px+f*86,top+30),px+f*8,top+24,ang);var stripe=rot(RP(px+f*70,top+18,px+f*76,top+30),px+f*8,top+24,ang);
  LY(s,sol,stripe,0);LY(s,sol,arm,0);clipIn(s,[hatch(arm,1.6,0)],arm,sol.slice());
  var spec=rot([[px-f*6,top+14],[px-f*24,top+14],[px-f*24,top+50],[px-f*6,top+50]],px+f*8,top+24,ang);var l1=rot(EP(px-f*15,top+24,6,6),px+f*8,top+24,ang),l2=rot(EP(px-f*15,top+40,6,6),px+f*8,top+24,ang);LY(s,sol,l1,0);LY(s,sol,l2,0);LY(s,sol,spec,0);
  LY(s,sol,EP(px,top+24,4,4),0);var lamp=RP(px-f*4,top+56,px+f*14,top+74);LY(s,sol,lamp,1.4,90);LY(s,sol,[[px-f*4,top+56],[px+f*5,top+50],[px+f*14,top+56]],0);
  LY(s,sol,EP(px,top-6,5,6),0);LY(s,sol,RP(px-10,top-1,px+10,top+3),0);
  // lattice: one zigzag up the post
  var lat=[],d=1;for(var y=gy;y>top;y-=10){lat.push([px+d*(pw-1),y]);d=-d;}clipIn(s,[lat],post,sol.slice());LY(s,sol,post,0);
  var lad=[];ladder(lad,[px+f*16,gy],[px+f*12,top+80],8,14);lad.forEach(function(L){LS(s,sol,L);});
  // wire run along the ground, track curving away, a signal box in the distance
  var bx=150-f*110,bb=gy-40;var box=RP(bx-26,bb-30,bx+26,bb);LY(s,sol,[[bx-32,bb-30],[bx,bb-48],[bx+32,bb-30]],1.6,0);win(s,bx-20,bb-26,40,14,0);sol.push(RP(bx-20,bb-26,bx+20,bb-12));clipIn(s,[brickS(bx-26,bb-12,bx+26,bb,8,5)],box,sol.slice());LY(s,sol,box,0);
  var bg=[];var vx=150-f*60,vy=gy-44;var rl=[[[60,196],[vx-3,vy+4]],[[140,196],[vx+3,vy+4]]];rl.forEach(function(q){bg.push(q);});
  var sl=[];for(var k=0;k<9;k++){var t=Math.pow(k/9,1.6),y=vy+4+(196-vy-4)*(1-t);var xa=vx-3+(60-vx+3)*(1-t),xb=vx+3+(140-vx-3)*(1-t);sl.push([xa-4,y],[xb+4,y]);}bg.push(zz(4,4,0,0,1));bg.push(sl.reduce(function(a,p,i){a.push(p);return a;},[]));
  gnd(bg,R,vy+4);bg.push([[4,vy+4],[296,vy+4]]);
  behind(s,bg,sol);sky(s,R,vy+3,sol);return s;});
// ---- batch 47 chunk C: animals, plants, places, weather ----
// a perched bird facing dir (1 right): body leans, head, beak, long or short tail, folded wing hatched; feet at (x,y)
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
// a branch from p0 to p1 with bark ticks; returns polygon
function branch47(s,sol,R,p0,p1,w0,w1,g){var P=strip45(p0,p1,w0,w1);clipIn(s,[zzA45(p0,p1,Math.min(w0,w1)*0.8,RR(R,5,8))],P,sol.slice());if(g)clipIn(s,[hatch(P,g,30)],P,sol.slice());LY(s,sol,P,0);return P;}

S('Tenrec in the leaf litter',['Spines and Stripes','Night Forager','Rustle Underfoot','Madagascar Floor','Little Hedge-Shrew'],function(R){
  var s=[],sol=[],f=f47(R),gy=RR(R,150,156),cx=150+RR(R,-12,12),w=RR(R,50,56);
  // rounded spiny body, pointed snout to one side, stripes of quills as zigzag rows
  var bc=[cx,gy-30],body=blob([[cx-f*w,gy-6],[cx-f*w*1.05,gy-34],[cx-f*w*0.5,gy-58],[cx+f*w*0.3,gy-58],[cx+f*w*0.8,gy-40],[cx+f*w*1.25,gy-18],[cx+f*w*1.45,gy-10],[cx+f*w*0.9,gy-4]],7);
  var eye=EP(cx+f*w*0.95,gy-24,2.6,2.6);LY(s,sol,eye,0);LY(s,sol,EP(cx+f*w*1.45,gy-10,3,2.4),0);
  var wh=[];for(var k=0;k<4;k++)wh.push([cx+f*w*1.38,gy-11],[cx+f*(w*1.38+16),gy-18+k*5]);LS(s,sol,wh);
  var q=quills(bc[0]-f*6,bc[1]+4,w*0.85,26,PI*1.05,PI*1.95,10,26,R);clipIn(s,[q],RP(4,4,296,gy-4),sol.slice());
  var str=[];for(var k2=0;k2<3;k2++){var y=gy-48+k2*12;str.push(wave(cx-f*w,cx+f*w*0.7,y,2,10));}str.forEach(function(L){clipIn(s,[L],body,sol.slice());});
  clipIn(s,[hatch(body,2.4,f*50)],RP(Math.min(cx-f*w*1.2,cx+f*w*0.2),gy-60,Math.max(cx-f*w*1.2,cx+f*w*0.2),gy),sol.slice());LY(s,sol,body,0);
  [cx+f*w*0.6,cx-f*w*0.5].forEach(function(x){LS(s,sol,[[x,gy-8],[x,gy],[x+f*6,gy]]);});
  // fallen leaves around: lens leaves with midribs, touching the ground line
  for(var i=0;i<7;i++){var lx=RR(R,14,286),ly=gy+RR(R,4,34);if(Math.abs(lx-cx)<w+10&&ly<gy+12)continue;var a=RR(R,0,PI),L=RR(R,14,22);var p0=[lx-L*Math.cos(a),ly-L*0.4*Math.sin(a)],p1=[lx+L*Math.cos(a),ly+L*0.4*Math.sin(a)];leaf46(s,sol,p0,p1,RR(R,5,7),R()<0.4?2:0);}
  var bg=[];bg.push([[4,gy],[296,gy]]);A(bg,hatch([[4,gy],[296,gy],[296,196],[4,196]],RR(R,4,5),f*15));
  // roots and a tree base behind
  var tb=[[cx-f*120-20,gy],[cx-f*120-12,4],[cx-f*120+16,4],[cx-f*120+26,gy]];bg.push(tb);A(bg,hatch(tb,3,80));
  behind(s,bg,sol);sol.push(tb);var fe=[];A(fe,hatchEO([RP(4,4,296,gy)],RR(R,6.5,8),RR(R,60,80)));behind(s,fe,sol);return s;});

S('Bilby at its burrow',['Ears Like Sails','Dusk in the Spinifex','Digging for Bulbs','Desert Night Shift','Spiral Burrow'],function(R){
  var s=[],sol=[],f=f47(R),gy=RR(R,148,154),cx=150+f*RR(R,0,20);
  // sitting up at the burrow mouth: rounded body, long snout, huge ears, black-and-white tail
  var body=blob([[cx-f*30,gy],[cx-f*38,gy-30],[cx-f*22,gy-58],[cx+f*6,gy-64],[cx+f*22,gy-50],[cx+f*26,gy-20],[cx+f*18,gy]],7);
  var head=blob([[cx+f*0,gy-60],[cx+f*14,gy-76],[cx+f*34,gy-74],[cx+f*60,gy-62],[cx+f*62,gy-58],[cx+f*30,gy-54],[cx+f*8,gy-50]],6);
  var e1=lens([cx+f*12,gy-74],[cx+f*2,gy-128],9),e2=lens([cx+f*22,gy-74],[cx+f*34,gy-124],8);
  LY(s,sol,EP(cx+f*30,gy-66,2.6,2.6),0);LY(s,sol,EP(cx+f*61,gy-60,2.4,2),0);
  var wh=[];for(var k=0;k<3;k++)wh.push([cx+f*58,gy-60],[cx+f*72,gy-66+k*5]);LS(s,sol,wh);
  LY(s,sol,head,0);
  [e2,e1].forEach(function(E,i){var inn=lens(lerp(E[0],E[Math.floor(E.length/2)],0.1),lerp(E[0],E[Math.floor(E.length/2)],0.85),4);LS(s,sol,inn.concat([inn[0]]));LY(s,sol,E,0);});
  LY(s,sol,[[cx+f*16,gy-30],[cx+f*24,gy-22],[cx+f*20,gy-18]],0);
  var tail=tube(curve([[cx-f*34,gy-6],[cx-f*58,gy-4],[cx-f*84,gy-12],[cx-f*100,gy-24]],6),function(u){return 5-u*3.6;}).P;
  clipIn(s,[hatch(tail,1.2,0)],RP(Math.min(cx-f*34,cx-f*70),gy-30,Math.max(cx-f*34,cx-f*70),gy+4),[]);LY(s,sol,tail,0);
  clipIn(s,[hatch(body,2.8,f*40)],body,sol.slice());LY(s,sol,body,0);
  LS(s,sol,[[cx+f*10,gy-4],[cx+f*10,gy],[cx+f*32,gy]]);
  // burrow mouth with spoil heap, spinifex tussocks, a rock
  var bm=arc(cx-f*10,gy+16,46,14,PI,TAU);var hole=EP(cx-f*10,gy+18,30,8);LY(s,sol,hole,1.2,0);LY(s,sol,bm.concat([bm[0]]),3,f*20);
  [[-120,0],[110,4],[-80,24]].forEach(function(q){var tx=cx+q[0]*f,ty=gy+q[1];var sp=[];for(var k3=0;k3<9;k3++){var a=PI+0.2+k3*(PI-0.4)/8;sp.push([tx,ty],[tx+30*Math.cos(a),ty+26*Math.sin(a)]);}LS(s,sol,sp);});
  out46(s,sol,R,gy);return s;});

S('Oilbird on a cave ledge',['Clicks in the Dark','Palm Fruit Diner','Cave of Voices','Hooked and Whiskered','Ledge of the Guácharo'],function(R){
  var s=[],sol=[],f=f47(R),ly=RR(R,128,136),x=150+f*RR(R,6,24),sz=RR(R,30,34);
  // big long-tailed brown bird with white spots on a ledge, hooked bill, rictal bristles
  var b=bird47(s,sol,R,x,ly,sz,f,{lean:0.15,tail:1.5,beak:0.5,hook:true,bars:true,breast:2.6,wg:1.4,spots:true});
  var hc=[x+f*sz*0.55,ly-sz*1.75];var br=[];for(var k=0;k<3;k++)br.push([hc[0]+f*sz*0.4,hc[1]+sz*0.05],[hc[0]+f*sz*0.9,hc[1]-sz*0.25+k*sz*0.15]);LS(s,sol,br);
  // nest mound of droppings and seeds
  var nm=arc(x-f*sz*0.2,ly+2,sz*1.3,10,PI,TAU);LY(s,sol,nm.concat([nm[0]]),1.6,0);
  // ledge and second bird half in shadow
  var led=[[4,ly+2],[296,ly+2],[296,ly+16],[200,ly+22],[100,ly+18],[4,ly+14]];LY(s,sol,led,0);clipIn(s,[zz(4,296,ly+2,ly+22,6)],led,sol.slice());
  bird47(s,sol,R,x-f*96,ly,sz*0.8,-f,{lean:0.15,tail:1.5,beak:0.5,hook:true,breast:1.6,wg:1.2});
  // cave mouth light: an arch opening with dark rock around, stalactites hanging
  var mouth=[[60,ly+2],[60,70]].concat(arc(150,70,90,56,PI,TAU)).concat([[240,ly+2]]);
  var st=[];for(var xx=40;xx<280;xx+=RR(R,16,26)){var yy=interpY(arc(150,70,90,56,PI,TAU),xx);if(xx<60||xx>240)yy=10;st.push([[xx-4,yy],[xx,yy+RR(R,8,20)],[xx+4,yy]]);}
  var bg=[];st.forEach(function(q){bg.push(q);});bg.push(mouth);behind(s,bg,sol);
  var rock=[[4,4],[296,4],[296,ly+2],[240,ly+2],[240,70]].concat(arc(150,70,90,56,0,-PI).slice(0)).concat([[60,70],[60,ly+2],[4,ly+2]]);
  var bg2=[];A(bg2,hatchEO([rock],2.8,f*20));behind(s,bg2,sol.concat([]));
  var bg3=[];A(bg3,hatchEO([RP(4,ly+22,296,196)],2.4,0));behind(s,bg3,sol);return s;});

S('Trogon on a branch',['Still as a Leaf','Barred Tail Hanging','Rainforest Mezzanine','Upright and Patient','Jewel at Mid-Height'],function(R){
  var s=[],sol=[],f=f47(R),by=RR(R,96,104),x=150+f*RR(R,0,14),sz=RR(R,40,44);
  // upright posture, long square tail with bars hanging below the branch
  bird47(s,sol,R,x,by,sz,f,{lean:-0.25,tail:2.0,beak:0.28,bars:true,breast:2.2,wg:1.2,capG:1.2});
  branch47(s,sol,R,[4,by+6],[296,by-6],7,5,0);
  // hanging vines and broad leaves touching the branch, moss tufts
  for(var i=0;i<4;i++){var vx=RR(R,30,270);if(Math.abs(vx-x)<40)continue;var vy=interpY([[4,by+6],[296,by-6]],vx);var v=curve([[vx,vy],[vx+RR(R,-8,8),vy+30],[vx+RR(R,-10,10),vy+60],[vx+RR(R,-8,8),Math.min(194,vy+RR(R,70,86))]],6);LS(s,sol,v);for(var k=6;k<v.length-2;k+=6){var q=v[k];leaf46(s,sol,q,[q[0]+(k%12?12:-12),q[1]+8],4,0);}}
  for(var j=0;j<5;j++){var lx=RR(R,20,280),ly=interpY([[4,by+6],[296,by-6]],lx);leaf46(s,sol,[lx,ly-4],[lx+RR(R,-30,30),ly-RR(R,30,44)],RR(R,8,11),2.2);}
  var bg=[];A(bg,hatchEO([RP(4,4,296,196)],RR(R,5,6),RR(R,78,88)));behind(s,bg,sol);return s;});

S('Wryneck on a fence post',['Twisting Its Neck','Bark-Patterned','Ant Hunter','Snake Bird Hiss','Spring Return'],function(R){
  var s=[],sol=[],f=f47(R),pt=RR(R,96,104),px=150+f*RR(R,10,26),sz=RR(R,26,30);
  // cryptic barred bird, neck turned: draw head rotated back
  bird47(s,sol,R,px,pt,sz,f,{lean:0.45,tail:1.4,beak:0.3,bars:true,breast:1.6,wg:1.1,capG:1.4});
  // lichened post with a split top and wire
  var post=[[px-14,pt],[px-16,196],[px+16,196],[px+14,pt]];var lich=[];for(var k=0;k<4;k++)lich.push(scallop(px+RR(R,-8,8),pt+30+k*30,5,4,5,0.3));lich.forEach(function(L){LS(s,sol,L);});
  clipIn(s,[hatch(post,2.4,80)],post,sol.slice());LY(s,sol,post,0);LY(s,sol,[[px-14,pt],[px-8,pt-4],[px+2,pt],[px+8,pt-3],[px+14,pt]],0);
  // barbed wire to the next post, a hawthorn beside
  [pt+30,pt+62].forEach(function(y){var w=[];for(var x2=4;x2<=296;x2+=24){w.push([x2,y+(x2-150)*0.02]);if(Math.abs(x2-px)>20)w.push([x2+2,y-3],[x2-2,y+3],[x2,y]);}LS(s,sol,w);});
  var p2=150-f*110,post2=[[p2-8,pt+16],[p2-10,196],[p2+10,196],[p2+8,pt+16]];LY(s,sol,post2,2.4,80);
  var bg=[];gnd(bg,R,170);hills(bg,R,168,RR(R,20,34),5);behind(s,bg,sol);sky(s,R,167,sol);return s;});

S('Yellowhammer on a gorse bush',['Little Bit of Bread','Coconut Smell of Gorse','Song from the Top','Hedgerow Gold','Spines in Flower'],function(R){
  var s=[],sol=[],f=f47(R),cx=150+f*RR(R,0,20),top=RR(R,74,82),sz=RR(R,24,28);
  var bx=cx+f*RR(R,-10,10);
  bird47(s,sol,R,bx,top,sz,f,{lean:0.2,tail:1.5,beak:0.3,breast:2.4,wg:1.3});
  // singing: open beak lines
  var hc=[bx+f*sz*0.55,top-sz*1.75];LS(s,sol,[[hc[0]+f*sz*0.36,hc[1]-sz*0.1],[hc[0]+f*sz*0.8,hc[1]-sz*0.3]]);
  // gorse mound: spiky outline, flowers as small cups, spines zigzag hatch
  var pts=[];for(var i=0;i<=40;i++){var a=PI+i*PI/40,rx=RR(R,0.92,1.08);pts.push([cx+120*Math.cos(a)*rx,174+(174-top+2)*Math.sin(a)*rx]);}
  var mound=spikes(pts,1,4,1);var M=pts.concat([[cx+120,174]]);
  for(var k=0;k<16;k++){var fx=cx+RR(R,-100,100),fy=RR(R,top+18,166);if(Math.abs(fx-bx)<20&&fy<top+30)continue;LS(s,sol,scallop(fx,fy,3.6,3,5,0.35));}
  clipIn(s,[zz(cx-124,cx+124,top-4,178,4),hatch(M,4,f*60)].reduce(function(a,b){return a.concat(Array.isArray(b[0][0])?b:[b]);},[]),M,sol.slice());
  sol.push(M);LS(s,sol,mound);
  var bg=[];gnd(bg,R,174);hills(bg,R,172,RR(R,26,40),5);behind(s,bg,sol);sky(s,R,171,sol);return s;});

S('Velella on the tideline',['By-the-Wind Sailors','Blue Fleet Ashore','Sail Set Diagonal','Stranded Raft','After the Westerly'],function(R){
  var s=[],sol=[],f=f47(R),cx=150+RR(R,-14,14),cy=RR(R,120,128);
  // oval float with concentric rings, the triangular sail standing on it, fringe of tentacles below
  var fl=EP(cx,cy,70,30),sail=[[cx-f*52,cy-6],[cx+f*20,cy-104],[cx+f*46,cy+4]];
  var sr=[];for(var k=1;k<5;k++){var a=lerp(sail[0],sail[1],k/5),b=lerp(sail[2],sail[1],k/5);sr.push(a,b,a);}clipIn(s,[sr],sail,sol.slice());clipIn(s,[hatch(sail,3.4,f*70)],sail,sol.slice());LY(s,sol,sail,0);
  var rings=[];for(var k2=1;k2<6;k2++)rings.push(EP(cx,cy,70*k2/6,30*k2/6).concat([[cx+70*k2/6,cy]]));rings.forEach(function(Q){clipIn(s,[Q],fl,sol.slice());});
  LY(s,sol,fl,0);
  var fr=arc(cx,cy,72,32,0.15,PI-0.15),ft=[];for(var i=0;i<fr.length;i+=3){var p=fr[i];ft.push(p,[p[0]+RR(R,-2,2),p[1]+RR(R,6,10)],p);}LS(s,sol,ft);
  // two smaller ones washed up, a wrack line of seaweed and shells, wet sand and the edge of a wave
  [[-120,30,0.45],[110,40,0.38]].forEach(function(q){var x=cx+q[0],y=cy+q[1],sc=q[2];var F=EP(x,y,70*sc,30*sc),Sl=[[x-f*52*sc,y-6*sc],[x+f*20*sc,y-104*sc],[x+f*46*sc,y+4*sc]];LY(s,sol,Sl,2,f*70);LY(s,sol,F,1.6,0);});
  var wr=wave(4,296,cy+56,3,24);LS(s,sol,wr);for(var k3=0;k3<8;k3++){var wx=RR(R,10,290),wy=interpY(wr,wx);LS(s,sol,arc(wx,wy,5,4,PI,TAU));}
  var bg=[];sand(bg,R,cy+58,RR(R,6,8));var wv=wave(4,296,cy-58,4,40);bg.push(wv);bg.push(waterS(R,4,296,14,cy-66,RR(R,5,6),1.2));bg.push([[4,10],[296,10]]);
  var dots=[];for(var y=cy-50;y<cy+54;y+=9)dots.push(wave(4,296,y,0.8,30,y));A(bg,dots);
  behind(s,bg,sol);return s;});

S('Weta on a fern frond',['Armoured Cricket','Old as the Moa','Spurs on the Legs','Night Giant','Hold Very Still'],function(R){
  var s=[],sol=[],f=f47(R),cx=150+RR(R,-10,10),cy=RR(R,96,104);
  // big cricket: segmented abdomen, head with long antennae, spiny hind legs, sitting on a frond
  var ab=[];var segs=6;var bodyP=blob([[cx-f*60,cy+8],[cx-f*64,cy-10],[cx-f*30,cy-22],[cx+f*20,cy-22],[cx+f*46,cy-14],[cx+f*50,cy+4],[cx+f*20,cy+14],[cx-f*30,cy+16]],7);
  var head=EP(cx+f*58,cy-4,16,14);var eye=EP(cx+f*62,cy-10,3.4,3.4);LY(s,sol,eye,0);
  LS(s,sol,curve([[cx+f*68,cy-14],[cx+f*90,cy-60],[cx+f*60,cy-100],[cx+f*10,cy-110],[cx-f*30,cy-96]],8));LS(s,sol,curve([[cx+f*66,cy-16],[cx+f*110,cy-44],[cx+f*130,cy-80],[cx+f*120,cy-118]],8));
  LY(s,sol,head,1.6,f*30);
  for(var k=1;k<segs;k++){var x=cx-f*60+f*k*110/segs;clipIn(s,[[[x,cy-30],[x+f*4,cy+20]]],bodyP,sol.slice());}
  clipIn(s,[hatch(bodyP,2.6,f*80)],RP(4,cy-30,296,cy),sol.slice());LY(s,sol,bodyP,0);
  // legs: hind legs big with spines
  var hip=[cx-f*28,cy+10];var knee=[cx-f*70,cy-34],foot=[cx-f*100,cy+30];var th=strip45(hip,knee,6,3);LY(s,sol,th,1.6,f*60);var sh=spikes(line45(knee,foot,20),3,5,f);LS(s,sol,sh);
  var hip2=[cx-f*10,cy+12],knee2=[cx-f*40,cy-30],foot2=[cx-f*64,cy+34];LY(s,sol,strip45(hip2,knee2,5,3),0);LS(s,sol,spikes(line45(knee2,foot2,18),3,4,f));
  [[cx+f*20,cy+12,cx+f*30,cy+36],[cx+f*36,cy+8,cx+f*56,cy+30]].forEach(function(q){LS(s,sol,[[q[0],q[1]],[q[0]+f*4,q[1]+14],[q[2],q[3]]]);});
  // the frond: rachis with pinnae, curving under the weta
  var ra=curve([[4,cy+60],[80,cy+40],[180,cy+38],[296,cy+56]],8);LS(s,sol,ra);
  var pin=[];for(var i=2;i<ra.length-2;i+=2){var p=ra[i],L=24*(1-Math.abs(i/ra.length-0.5));pin.push(lens(p,[p[0]+6,p[1]-L],4),lens(p,[p[0]+6,p[1]+L+6],4));}pin.forEach(function(P){LY(s,sol,P,0);});
  // dark forest behind: vertical trunks
  var bg=[];A(bg,hatchEO([RP(4,4,296,196)],RR(R,4,5),RR(R,80,95)));behind(s,bg,sol);return s;});

S('Heliconia flowers',['Lobster Claws','Bracts Like Beaks','Hummingbird Ladder','Zigzag Inflorescence','Wet Season Red'],function(R){
  var s=[],sol=[],f=f47(R),cx=150+RR(R,-20,20);
  // hanging/upright zigzag stem with boat-shaped bracts alternating, broad banana-like leaves behind
  var n=2;for(var j=0;j<n;j++){var sx=cx+(j-(n-1)/2)*96+RR(R,-8,8),sy=RR(R,30,40),m=4,L=[[sx,sy]];
    for(var k=0;k<m;k++){var y=sy+22+k*22,d=k%2?1:-1,base=[sx+d*3,y],tip=[sx+d*RR(R,40,48),y-RR(R,18,26)];
      var br=[base].concat(quad(base,[sx+d*30,y+8],tip,10)).concat(quad(tip,[sx+d*16,y-4],[sx,y-6],8));LY(s,sol,br,0);clipIn(s,[hatch(br,2.8,d*30)],br,[]);
      var fl=[[tip[0]-d*6,tip[1]+2],[tip[0]-d*2,tip[1]-10],[tip[0]+d*2,tip[1]-12]];LS(s,sol,fl);L.push([sx+d*2,y]);}
    var st=tube(L.concat([[sx,196]]),function(){return 2;}).P;LY(s,sol,st,0);}
  // leaves
  for(var i=0;i<3;i++){var lx=[40,150,260][i]+RR(R,-10,10),p0=[lx,196],p1=[lx+RR(R,-50,50),RR(R,30,70)];leaf46(s,sol,p0,p1,RR(R,16,20),i===1?0:3.2);}
  var bg=[];bg.push(rows(4,296,8,194,RR(R,10,12)));behind(s,bg,sol);return s;});

S('Lithops in gravel',['Living Stones','Split Down the Middle','Windows in the Top','Hide in Plain Sight','Desert Pebbles, Alive'],function(R){
  var s=[],sol=[],cy=RR(R,118,126);
  // a pot top view seen at a slant, full of pairs of lobes; each pair: two half-domes with patterned windows
  var pr=RR(R,120,128);var pot=EP(150,cy,pr,pr*0.42),rim=EP(150,cy,pr+8,pr*0.42+6);
  var pairs=[];for(var r=0;r<2;r++)for(var c=0;c<3-r;c++){var x=150+(c-(2-r)/2)*76+RR(R,-6,6),y=cy-14+r*28+RR(R,-3,3);pairs.push([x,y]);}
  pairs.sort(function(a,b){return b[1]-a[1];});
  pairs.forEach(function(q){var x=q[0],y=q[1],a=RR(R,-0.3,0.3),rr=RR(R,26,30);
    var L=rot([[x-1,y-rr*0.4]].concat(arc(x-1,y,rr,rr*0.5,1.5*PI,PI*0.5).map(function(p){return [2*(x-1)-p[0],p[1]];})).concat([[x-1,y+rr*0.5]]),x,y,a);
    var Rr=rot([[x+1,y-rr*0.4]].concat(arc(x+1,y,rr,rr*0.5,-PI*0.5,PI*0.5)).concat([[x+1,y+rr*0.5]]),x,y,a);
    [L,Rr].forEach(function(P,i){var c0=P[Math.floor(P.length/2)],cc=lerp(P[0],c0,0.5);var win=[];for(var k=0;k<5;k++)win.push([cc[0]+RR(R,-6,6),cc[1]+RR(R,-3,3)]);LS(s,sol,curve(win,4));LY(s,sol,P,0);});
    var side=arc(x,y+2,rr*2,rr*0.55+4,0.1,PI-0.1);LS(s,sol,side);clipIn(s,[hatch(EP(x,y+rr*0.4,rr*2,rr*0.3),1.6,0)],EP(x,y+rr*0.5,rr*2,rr*0.35),sol.slice());});
  // gravel as small strokes in one wave field, pot rim and the side of the pot
  clipIn(s,[waterS(R,4,296,cy-60,cy+60,5.5,1.6)],pot,sol.slice());LY(s,sol,pot,0);LY(s,sol,rim,0);
  var side=[[150-pr-8,cy]].concat(arc(150,cy+56,pr-6,pr*0.42,PI,0)).concat([[150+pr+8,cy]]);clipIn(s,[hatch(side,3,80)],side,sol.slice());LY(s,sol,side,0);
  var bg=[];tableS(bg,R,cy+50,'stripes');behind(s,bg,sol);return s;});

S('Loquats on a branch',['Gold Before Summer','Fuzzy Leaves, Sweet Fruit','Cluster in the Sun','Early Orchard','Pits Like Chestnuts'],function(R){
  var s=[],sol=[],f=f47(R);
  var p0=[f>0?4:296,RR(R,40,56)],p1=[150+f*RR(R,20,50),RR(R,70,86)];branch47(s,sol,R,p0,p1,6,4,0);
  // fruit cluster hanging from the branch end
  var cx=p1[0],cy=p1[1]+40,fr=[];for(var i=0;i<RI(R,7,9);i++){var a=RR(R,0,TAU),r=RR(R,0,34);fr.push([cx+r*Math.cos(a),cy+r*0.8*Math.sin(a)+10]);}fr.sort(function(a,b){return b[1]-a[1];});
  fr.forEach(function(q){LS(s,sol,[[q[0],q[1]-14],[cx,p1[1]+4]]);});
  fr.forEach(function(q){var P=EP(q[0],q[1],13,15);LY(s,sol,[[q[0]-3,q[1]+15],[q[0],q[1]+12],[q[0]+3,q[1]+15]],0);fruit46(s,sol,q[0],q[1],13,15,1.8,f,f*60);});
  // big ribbed leaves around the cluster
  for(var k=0;k<5;k++){var a2=-PI/2+(k-2)*0.6,b=[p1[0]-f*10,p1[1]],t=[b[0]+90*Math.cos(a2)*(k%2?1:-1),b[1]+70*Math.sin(a2)+RR(R,-10,30)];t=[Math.max(10,Math.min(290,t[0])),Math.max(8,Math.min(190,t[1]))];leaf46(s,sol,b,t,RR(R,12,15),R()<0.5?2.4:0);}
  air46(s,sol,R);return s;});

S('Gooseberry bush',['Veined Like Marbles','Thorns Guard the Fruit','Hairy and Sharp','Jam Next Week','Kitchen Garden Corner'],function(R){
  var s=[],sol=[],f=f47(R),gy=RR(R,166,172),cx=150+f*RR(R,0,16);
  // arching thorny canes from the base with hanging veined berries and lobed leaves
  var canes=[];for(var i=0;i<6;i++){var a=-PI/2+(i-2.5)*0.36,L=RR(R,90,120),tip=[cx+L*Math.cos(a)*1.4,gy-L*Math.abs(Math.sin(a))+RR(R,-6,10)];canes.push(curve([[cx+(i-2.5)*3,gy],[cx+(tip[0]-cx)*0.3,gy-L*0.8],[tip[0],tip[1]],[tip[0]+(tip[0]-cx)*0.15,tip[1]+20]],8));}
  var berries=[];canes.forEach(function(c){for(var k=7;k<c.length;k+=RI(R,9,12)){var p=c[k];berries.push([p[0]+RR(R,-3,3),p[1]+RR(R,14,20),p]);}});
  berries.forEach(function(b){LS(s,sol,[b[2],[b[0],b[1]-10]]);var P=EP(b[0],b[1],8,10);var v=[];for(var k=0;k<4;k++){var t=-0.6+k*0.4;v.push([b[0],b[1]-10],[b[0]+8*Math.sin(t),b[1]+10*0.1]);}v.push([b[0],b[1]+10]);clipIn(s,[v],P,sol.slice());LY(s,sol,P,0);});
  canes.forEach(function(c,j){for(var k=4;k<c.length;k+=RI(R,9,13)){var p=c[k],d=k%2?1:-1;var lf=scallop(p[0]+d*12,p[1]-6,10,8,5,0.25);lf.pop();LY(s,sol,lf,j%2?2.2:0,40);}LS(s,sol,spikes(c,4,4,j%2?1:-1));});
  // straw mulch and a cane edging, brick path
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(zz(4,296,gy,gy+8,3));bg.push([[4,gy+8],[296,gy+8]]);bg.push(rows(4,296,gy+14,196,6));
  var wall=[];wall.push(brickS(4,40,296,gy,30,14));wall.push([[4,40],[296,40]]);A(bg,wall);behind(s,bg,sol);sky(s,R,39,sol);return s;});

S('Hórreo on stone legs',['Granary Above the Rats','Cross on the Ridge','Corn in the Slats','Galician Storehouse','Mushroom Stones'],function(R){
  var s=[],sol=[],f=f47(R),gy=RR(R,160,166),cx=150+f*RR(R,0,16),w=RR(R,84,92);
  // long slatted granary raised on pillars capped with flat round stones, tiled roof with a cross and finial
  var by=gy-48,top=by-56;var leg=function(x){LY(s,sol,EP(x,by+4,14,4),1.2,0);LY(s,sol,RP(x-6,by+6,x+6,gy),2,90);};
  [cx-w+16,cx-w*0.33,cx+w*0.33,cx+w-16].forEach(leg);
  var bod=RP(cx-w,top,cx+w,by);var ends=[RP(cx-w,top,cx-w+16,by),RP(cx+w-16,top,cx+w,by)];
  ends.forEach(function(E){LY(s,sol,E,0);clipIn(s,[brickS(E[0][0],top,E[1][0],by,8,7)],E,[]);});
  var dr=RP(cx-12,top+10,cx+12,by-4);LY(s,sol,dr,0);clipIn(s,[hatch(dr,3,90)],dr,[]);
  clipIn(s,[planks(cx-w+16,top,cx+w-16,by,4.5,true).reduce(function(a,b){return a.concat(b);},[])],bod,sol.slice());LY(s,sol,bod,0);
  var roof=[[cx-w-10,top+2],[cx-w+4,top-26],[cx+w-4,top-26],[cx+w+10,top+2]];clipIn(s,[scallopRows(cx-w-10,cx+w+10,top-22,top+2,8,5)],roof,sol.slice());LY(s,sol,roof,0);
  crossT(s,cx-w+6,top-26,18);LY(s,sol,[[cx+w-6,top-26],[cx+w-9,top-38],[cx+w-6,top-44],[cx+w-3,top-38]],0);
  // stone steps that stop short, a dog-free yard of cobbles, a vine pergola and hills
  var st=[[cx+w+10,gy],[cx+w+10,by+18],[cx+w+22,by+18],[cx+w+22,by+30],[cx+w+34,by+30],[cx+w+34,gy]];LY(s,sol,st,2.4,0);
  var bg=[];gnd(bg,R,gy);hills(bg,R,gy-6,RR(R,24,36),5);behind(s,bg,sol);sky(s,R,gy-7,sol);return s;});

S('Rorbu cabins on stilts',['Red Cabins, Black Rock','Over the Cold Water','Cod Season Lodging','Lofoten Morning','Stockfish Racks'],function(R){
  var s=[],sol=[],f=f47(R),wy=RR(R,138,144);
  // row of three gabled cabins on stilts over water, mountain behind, a drying rack
  var xs=[70,150,230].map(function(x){return x+RR(R,-6,6);});
  xs.forEach(function(x,i){var w=RR(R,30,36),b=wy-RR(R,8,14),h=RR(R,38,46),ty=b-h;var B=RP(x-w,ty,x+w,b),G=[[x-w-4,ty],[x,ty-26],[x+w+4,ty]];
    LY(s,sol,G,0);clipIn(s,[hatch(G,2.2,f*40)],G,[]);win(s,x-w+8,ty+8,12,12,0);sol.push(RP(x-w+8,ty+8,x-w+20,ty+20));win(s,x+w-20,ty+8,12,12,0);sol.push(RP(x+w-20,ty+8,x+w-8,ty+20));
    var dr=RP(x-6,ty+16,x+6,b);LY(s,sol,dr,1.6,90);
    clipIn(s,[zz(x-w,x+w,ty,b,6)],B,sol.slice());LY(s,sol,B,0);
    var dk=RP(x-w-6,b,x+w+6,b+4);LY(s,sol,dk,0);for(var k=0;k<5;k++){var sx=x-w+k*w/2;LY(s,sol,RP(sx-1.5,b+4,sx+1.5,wy+10),0);}});
  // fish racks: A-frames with hanging rows
  var rx=xs[f>0?2:0]+f*50;
  // mountain behind with snow line
  var bg=[];var mt=[[4,wy-30],[50,wy-90],[90,wy-70],[140,wy-130],[190,wy-80],[240,wy-110],[296,wy-50]];bg.push(mt);A(bg,hatchEO([mt.concat([[296,wy],[4,wy]])],RR(R,4.4,5),f*30));
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,196,RR(R,4.6,5.4),1));
  behind(s,bg,sol);sol.push(mt.concat([[296,wy],[4,wy]]));sky(s,R,wy-31,sol);return s;});

S('Menhir in a field',['Stood Here Before Us','Lichen on the Lee Side','Field Boundary, Ancient','Plough Goes Around','Shadow at Noon'],function(R){
  var s=[],sol=[],f=f47(R),gy=RR(R,148,154),cx=150+f*RR(R,0,24);
  // tall rough standing stone with lichen blotches and weathering cracks
  var h=RR(R,120,134),w=RR(R,22,26);var P=[[cx-w,gy+4],[cx-w-6,gy-h*0.4],[cx-w+2,gy-h*0.8],[cx-w*0.3,gy-h],[cx+w*0.5,gy-h+6],[cx+w+2,gy-h*0.7],[cx+w+6,gy-h*0.3],[cx+w,gy+4]];
  for(var k=0;k<5;k++)LS(s,sol,scallop(cx+RR(R,-w*0.5,w*0.5),gy-RR(R,20,h-20),RR(R,4,7),RR(R,3,5),6,0.3));
  var cr=[];for(var k2=0;k2<3;k2++){var y=gy-RR(R,20,h-20);cr.push(curve([[cx-w,y],[cx-w*0.3,y+RR(R,-6,6)],[cx+w*0.2,y+RR(R,-6,6)],[cx+w*0.6,y+RR(R,-8,8)]],5));}cr.forEach(function(C){clipIn(s,[C],P,sol.slice());});
  shX(s,sol,P,f>0?cx+w*0.2:cx-w-8,f>0?cx+w+8:cx-w*0.2,1.8,80);LY(s,sol,P,0);
  // sheep grazing near, a low stone wall, ploughed field
  var sx=cx-f*90;sheep(s,sol,sx,gy+22,18,f);sheep(s,sol,sx-f*44,gy+34,14,-f);
  [[f*70,0.45],[f*112,0.32]].forEach(function(q){var x=cx+q[0],hh=h*q[1],ww=w*0.7;var Q=[[x-ww,gy-8],[x-ww-3,gy-8-hh*0.6],[x-ww*0.2,gy-8-hh],[x+ww,gy-8-hh*0.8],[x+ww+2,gy-8]];LY(s,sol,Q,2.4,70);});
  treeR(s,R,cx-f*130,gy-22,20,2.6);sol.push(EP(cx-f*130,gy-22-32,20,17));
  var bg=[];wall(bg,R,4,296,gy-20,10,12);var fl=[];furrows(fl,R,gy-20,RI(R,18,24));A(bg,fl);hills(bg,R,gy-30,RR(R,18,28),5);
  behind(s,bg,sol);sky(s,R,gy-31,sol);return s;});

S('Roll cloud over the plain',['Morning Glory','The Long Tube','Arriving from the Gulf','One Cloud, Whole Sky','Rolling Front'],function(R){
  var s=[],sol=[],f=f47(R),gy=RR(R,150,156);
  // a long horizontal tube cloud crossing the whole sky, rolled underside, shaded
  var cy=RR(R,78,86),th=RR(R,38,44);var top=[],bot=[];for(var x=4;x<=296;x+=6){top.push([x,cy-th+4*Math.sin(x/30+R())+(x-150)*0.04*f]);bot.push([x,cy+th*0.6+3*Math.sin(x/22)+(x-150)*0.06*f]);}
  var C=top.concat(bot.slice().reverse());sol.push(C);LS(s,sol,top);LS(s,sol,bot);
  var rolls=[];for(var k=0;k<4;k++){var t=0.2+k*0.2;var L=top.map(function(p,i){return [p[0],p[1]+(bot[i][1]-p[1])*t+2*Math.sin(p[0]/14+k)];});rolls.push(L);}rolls.forEach(function(L){clipIn(s,[L],C,[]);});
  clipIn(s,[hatch(C,2,f*8)],top.map(function(p,i){return [p[0],p[1]+(bot[i][1]-p[1])*0.6];}).concat(bot.slice().reverse()),[]);
  // flat grassland, a windmill pump and fence posts going away, a road
  var wx=150-f*90;var tower=[[wx-12,gy],[wx-3,gy-80],[wx+3,gy-80],[wx+12,gy]];var brace=[];for(var y=gy;y>gy-80;y-=14){var t2=(gy-y)/80;brace.push([wx-12+9*t2,y],[wx+12-9*t2,y-14]);}LS(s,sol,brace);LY(s,sol,tower,0);
  var hub=[wx,gy-84];for(var k3=0;k3<12;k3++){var a=k3*TAU/12;LS(s,sol,[hub,[hub[0]+18*Math.cos(a),hub[1]+18*Math.sin(a)]]);}LS(s,sol,circle(hub[0],hub[1],18));LY(s,sol,[[wx,gy-84],[wx+f*-30,gy-88],[wx-f*34,gy-96],[wx-f*34,gy-80],[wx,gy-84]],0);
  var tank=RP(wx+f*24-16,gy-14,wx+f*24+16,gy);LY(s,sol,tank,2,0);
  var bg=[];bg.push([[4,gy],[296,gy]]);for(var x2=160;x2<296;x2+=16)bg.push([[x2*1,gy+((x2-160)/136)*30],[x2,gy+((x2-160)/136)*30-10]]);furrows(bg,R,gy,RI(R,12,16));
  behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});
// ---- batch 47 master: an interior with no sky (type 1): a farmhouse pantry ----
// a jar: body of revolution with a lid; contents hatched up to a fill line; optional label
function jar47(s,sol,R,x,b,w,h,kind){var wf=function(t){return t>0.86?w*0.72:w*(1-0.08*Math.pow(t,3));},body=rev47(x,b,h,wf,14);
  var lid=kind==='cloth'?[[x-w*0.85,b-h-2],[x-w*0.6,b-h-8],[x+w*0.6,b-h-8],[x+w*0.85,b-h-2],[x+w*0.7,b-h+4],[x-w*0.7,b-h+4]]:RP(x-w*0.78,b-h-5,x+w*0.78,b-h+1);
  LY(s,sol,lid,kind==='cloth'?0:1.2,kind==='cloth'?0:90);if(kind==='cloth')LS(s,sol,[[x-w*0.72,b-h+1],[x+w*0.72,b-h+1]]);
  var lab=RR(R,0,1)<0.6,fillY=lab?b-h*0.27:b-h*RR(R,0.45,0.8);
  if(lab){var L=RP(x-w*0.6,b-h*0.55,x+w*0.6,b-h*0.3);LY(s,sol,L,0);LS(s,sol,[[x-w*0.4,b-h*0.43],[x+w*0.4,b-h*0.43]]);}
  var fr=(b-fillY)/h,FP=rev47(x,b-0.6,h*fr-0.6,function(t){return wf(t*fr)-0.6;},8);LS(s,sol,hatch(FP,RR(R,1.6,2.4),RR(R,-50,50))[0]||[[x,b],[x,b-1]]);LS(s,sol,arc(x,fillY,w*0.98,1.6,0,PI));
  LY(s,sol,body,0);return body;}
function crock47(s,sol,R,x,b,w,h){var body=rev47(x,b,h,function(t){return w*(0.82+0.22*Math.sin(t*PI*0.85));},16);
  var rim=EP(x,b-h,w*0.86,3);LY(s,sol,rim,0);LS(s,sol,[[x-w*0.95,b-h*0.72],[x+w*0.95,b-h*0.72]]);sh47(s,sol,body,RR(R,0,1)<0.5?1:-1,0.32,1.8,80);LY(s,sol,body,0);return body;}

MASTER={name:'Farmhouse pantry shelves',titles:['Put By for Winter','Larder, North Wall','Everything in Jars','Onions on a String','The Cool Room','Shelves Before Christmas'],build:function(R){
  var s=[],sol=[],f=f47(R),fy=RR(R,182,186),L=26,Rt=274,sh=[RR(R,52,56),RR(R,94,98),RR(R,134,138)],base=150;
  // ---- floor things (front) ----
  // flour sack slumped at one side, basket of potatoes at the other
  var sx=150-f*112,sack=blob([[sx-26,fy+2],[sx-32,fy-26],[sx-22,fy-52],[sx-6,fy-60],[sx+10,fy-56],[sx+20,fy-30],[sx+24,fy+2]],6);
  LS(s,sol,[[sx-12,fy-56],[sx-2,fy-66],[sx+6,fy-58]]);var tie=[[sx-12,fy-52],[sx+10,fy-52]];LS(s,sol,tie);
  clipIn(s,[zz(sx-34,sx+26,fy-52,fy+2,5)],sack,sol.slice());LY(s,sol,sack,0);
  var bx=150+f*104,bk=[[bx-34,fy-30],[bx+34,fy-30],[bx+28,fy],[bx-28,fy]];var pots=[];for(var i=0;i<4;i++){var px=bx-22+i*14.5,py=fy-32-RR(R,0,6)-(i%2)*5;pots.push(EP(px,py,7,5.5));}
  pots.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,arc(bx,fy-30,34,30,PI,TAU),0);
  var weave=[],d=1;for(var y=fy-28;y<fy;y+=5){weave.push(d>0?[bx-33,y]:[bx+33,y],d>0?[bx+33,y]:[bx-33,y]);d=-d;}clipIn(s,[weave],bk,sol.slice());LY(s,sol,bk,0);
  // ---- cupboard base under the shelves, doors with panels ----
  var cb=RP(L+30,base,Rt-30,fy);var dW=(Rt-L-60)/3;
  for(var k=0;k<3;k++){var x0=L+30+k*dW;var pan=RP(x0+8,base+10,x0+dW-8,fy-8);LY(s,sol,EP(x0+dW-14,base+22,2.4,2.4),0);LY(s,sol,pan,k===1?0:3.2,f*60);LS(s,sol,[[x0+dW,base],[x0+dW,fy]]);}
  LY(s,sol,RP(L+24,base-4,Rt-24,base),0);
  LY(s,sol,cb,0);
  // ---- on top of the cupboard: bread crock, egg bowl, cheese under a cloche ----
  var ty=base-4;
  var cx2=150+f*RR(R,-6,6);var cl=[[cx2-24,ty]].concat(arc(cx2,ty-16,24,22,PI,TAU)).concat([[cx2+24,ty]]);LY(s,sol,EP(cx2,ty-42,4,3.5),0);
  var ch=[[cx2-18,ty],[cx2-18,ty-14],[cx2+18,ty-14],[cx2+18,ty]];LS(s,sol,[[cx2-18,ty-14],[cx2+6,ty-14],[cx2+18,ty-4]]);LS(s,sol,arc(cx2-8,ty-22,14,14,PI*1.1,PI*1.4));
  sol.push(cl);LS(s,sol,OP(cl));LY(s,sol,ch,1.6,30);
  var ex=cx2-f*80,eb=arc(ex,ty-10,26,14,0,PI).concat([[ex-26,ty-10]]);for(var e=0;e<3;e++)LY(s,sol,EP(ex-10+e*10,ty-14-(e%2)*4,5.5,7),0);LY(s,sol,eb,2,f*50);
  var lx=cx2+f*86,loaf=[[lx-30,ty]].concat(arc(lx,ty,30,24,PI,TAU)).concat([[lx+30,ty]]);LS(s,sol,[[lx-14,ty-20],[lx-6,ty-10]]);LS(s,sol,[[lx,ty-24],[lx+8,ty-12]]);LS(s,sol,[[lx+14,ty-20],[lx+20,ty-10]]);
  var board=RP(lx-40,ty-3,lx+40,ty);LY(s,sol,board,0);LY(s,sol,loaf,0);shX(s,sol,loaf,f>0?lx+12:lx-31,f>0?lx+31:lx-12,1.8,60);
  // ---- shelf 3 (lowest open shelf): crocks and a stack of jam jars ----
  var y3=sh[2];[[-96,30,26],[-50,22,20]].forEach(function(q){crock47(s,sol,R,150+f*q[0],y3,q[1]*0.6+4,q[2]+6);});
  for(var j=0;j<5;j++){var jx=150+f*(-6+j*24);jar47(s,sol,R,jx,y3,9,RR(R,20,26),j%2?'cloth':'lid');}
  // ---- shelf 2: tall preserve jars and a row of bottles ----
  var y2=sh[1];for(var j2=0;j2<4;j2++){var jx2=150-f*(110-j2*26);jar47(s,sol,R,jx2,y2,11,RR(R,28,34),j2%2?'lid':'cloth');}
  for(var b2=0;b2<3;b2++){var bx2=150+f*(14+b2*20),bt=rev47(bx2,y2,36,function(t){return t<0.6?7:t<0.75?7-(t-0.6)*30:2.5;},14);LY(s,sol,RP(bx2-3,y2-40,bx2+3,y2-36),0);LS(s,sol,hatch(bt,1.8,90)[0]);LY(s,sol,bt,0);}
  var pt=[150+f*110,y2-14];LY(s,sol,EP(pt[0],pt[1],16,14),0);LY(s,sol,arc(pt[0],pt[1]+14,18,4,0,PI).concat([[pt[0]-18,pt[1]+14]]),0);
  // ---- shelf 1 (top): sugar loaf, scales, spice tins, a pudding in a cloth ----
  var y1=sh[0];var tins=[[-104,14,24],[-80,12,20],[-58,14,26]];tins.forEach(function(q){var x=150+f*q[0],T=RP(x-q[1]/2,y1-q[2],x+q[1]/2,y1);LY(s,sol,RP(x-q[1]/2-1,y1-q[2]-3,x+q[1]/2+1,y1-q[2]),0);clipIn(s,[hatch(T,2.4,45)],RP(x-q[1]/2,y1-q[2]*0.7,x+q[1]/2,y1-q[2]*0.4),[]);LY(s,sol,T,0);});
  var px2=150+f*(-14),pud=[[px2-22,y1]].concat(arc(px2,y1,22,26,PI,TAU)).concat([[px2+22,y1]]);LS(s,sol,[[px2,y1-26],[px2-6,y1-36],[px2+6,y1-36],[px2,y1-26]]);clipIn(s,[hatch(pud,2.4,30)],pud,sol.slice());LY(s,sol,pud,0);
  var scx=150+f*50;var pan2=arc(scx-12,y1-28,14,5,0,PI).concat([[scx-26,y1-28]]);LY(s,sol,pan2,0);LY(s,sol,RP(scx-14,y1-28,scx-10,y1-6),0);LY(s,sol,RP(scx+4,y1-20,scx+20,y1-14),1,0);LY(s,sol,RP(scx-24,y1-6,scx+26,y1),1.4,0);
  var sl=[[150+f*98,y1],[150+f*110,y1-38],[150+f*122,y1]];LY(s,sol,sl,0);clipIn(s,[hatch(sl,3,0)],[[150+f*98,y1],[150+f*104,y1-20],[150+f*116,y1-20],[150+f*122,y1]],[]);
  // ---- the shelves themselves with scalloped paper edging and brackets ----
  sh.forEach(function(y){var P=RP(L+10,y,Rt-10,y+5);LS(s,sol,zz(L+12,Rt-12,y+0.8,y+4.2,2.2));LY(s,sol,P,0);});
  // ---- hanging from the top beam: onion string, garlic, herbs, a ham in muslin ----
  var beam=RP(L,14,Rt,22);
  var hx=150-f*60;var ons=[];for(var o=0;o<6;o++){var oy=y1-44+o*0;}
  var ox=150+f*-70,o1=[ox,22];LS(s,sol,[[ox,22],[ox,y1-20]]);for(var o2=0;o2<4;o2++){var oy2=28+o2*4.6,oxx=ox+(o2%2?6:-6);LY(s,sol,EP(oxx,oy2,5.5,4.6),o2%2?1.2:0,70);}
  var hb=[150+f*20,22];LS(s,sol,[hb,[hb[0],30]]);var bun=[];for(var k3=0;k3<6;k3++){var a=PI/2+(k3-2.5)*0.18;bun.push([hb[0],30],[hb[0]+14*Math.cos(a),30+16*Math.sin(a)]);}LS(s,sol,bun);LY(s,sol,RP(hb[0]-4,28,hb[0]+4,32),0);
  // ---- walls: plastered back wall with a small high window, side wall in perspective ----
  var wx=150+f*96,win47=RP(wx-18,26,wx+18,y1-36);
  LY(s,sol,beam,1.4,0);
  var wbg=[];wbg.push([[wx,26],[wx,y1-36]]);wbg.push([[wx-18,(26+y1-36)/2],[wx+18,(26+y1-36)/2]]);A(wbg,hatchEO([win47],1.6,45));behind(s,wbg,sol);sol.push(win47);LS(s,sol,OP(win47));
  var side=f>0?[[4,4],[L,14],[L,fy-4],[4,196]]:[[296,4],[Rt,14],[Rt,fy-4],[296,196]];var sw=[];sw.push(side);A(sw,hatchEO([side],3,f>0?60:-60));behind(s,sw,sol);sol.push(side);
  var side2=f>0?[[296,4],[Rt,14],[Rt,fy-4],[296,196]]:[[4,4],[L,14],[L,fy-4],[4,196]];var sw2=[];sw2.push(side2);sw2.push(zz(f>0?Rt:4,f>0?296:L,14,fy,8));behind(s,sw2,sol);sol.push(side2);
  var fl=[];floorS(fl,R,fy,RI(R,14,18));behind(s,fl,sol);
  var back=[];back.push([[L,fy],[Rt,fy]]);behind(s,back,sol);
  return s;}};
return {number:47,startedOn:"2026-12-27",notes:(typeof NOTES47!=="undefined"?NOTES47:""),master:MASTER,subjects:SUBJ};
})();
