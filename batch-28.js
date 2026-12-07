// Endless Etch — batch 28. 48 subjects for 2026-12-08 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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
var NOTES28="Batch 28 (Dec 8). Review of Dec 6-7 plays: strongest were the tulou roundhouse, campanile in a piazza, tide mill, fairy chimneys, allium border, dragon boat race, udu drum and trullo; buildings and big round forms read best. Muddled: snow cornice, strangler fig, Battenberg perspective, cockchafer lost on its leaf, gurnard. Stiff or sparse: clockwork mouse, rock hyrax, hoatzin, saiga. No Super Sketch fell in the review window. Lessons kept: one line, extras touching; behind()/clipIn(); LY front to back; clipIn hatches must get sol as holes or they show through front objects; attach leaves to branches; small creatures need scale (scaleAbout the finished group); long slanted hatch, not many short strokes; hatched rings and holes fragment into tiny strokes and stall the planner, so use spirals; small closed spots cost the planner most. Daily Super Sketch: Ship's engine room, an interior with no sky (type 1); previous two were Rainforest stream (type 4) and Open sewing box (type 2).";
// ---- batch 28 chunk A: animals, birds, insects ----
// headpos for Q4 options (same maths as Q4)
function q4hd(o){var by=o.gy-o.leg-o.H*0.5,top=by-o.H*0.5,nb=[o.cx+o.f*o.L*0.4,top+o.H*0.3];return [nb[0]+o.f*o.nl*Math.cos(o.nu),nb[1]-o.nl*Math.sin(o.nu)];}
// barred hatch inside P: short zigzag bands (camouflage)
function bars(s,P,R,gap,ang){var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  var st=[],d=1;for(var y=y0+gap;y<y1;y+=gap){var w=[];for(var x=x0;x<=x1;x+=3)w.push([x,y+(((x-x0)/3)%2?1.4:-1.4)]);if(d<0)w.reverse();A(st,w);d=-d;}clipIn(s,[rotateAbout(st,(x0+x1)/2,(y0+y1)/2,(ang||0)*PI/180)],P);return s;}

S('Muntjac in the bracken',['Barking Deer at Dusk','Small Deer, Short Tines','Through the Fronds','Tusked and Watchful','Bracken Path'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,170,176),f=sgn(R),cx=RR(R,140,160);
  var o={cx:cx,gy:gy,L:RR(R,62,68),H:RR(R,28,31),leg:RR(R,26,30),f:f,nl:RR(R,10,13),nu:RR(R,0.55,0.75),hl:19,hh:12,lw:2.6,g:2.2,ear:0.28,bodyG:0};
  var hd=q4hd(o);
  // short antlers on long furred pedicels, curling back
  [0,1].forEach(function(i){var b=[hd[0]+f*(1+i*4),hd[1]-6],pts=[b,[b[0]-f*1,b[1]-8],[b[0]-f*4,b[1]-14],[b[0]-f*9,b[1]-16]];horn(s,sol,pts,1.8,0.6,0,0);});
  // dark face stripes and a small tusk
  s.push([[hd[0]-f*2,hd[1]-5],[hd[0]+f*10,hd[1]+1]]);s.push([[hd[0]+f*9,hd[1]+5],[hd[0]+f*10,hd[1]+9]]);
  var q=Q4(s,sol,R,o);topH(s,q.body,q.top+o.H*0.45,2.2,f*25);belly(s,q.body,q.bot-4,1.4,0);
  limb(s,sol,[q.tail,[q.tail[0]-f*4,q.tail[1]+5]],2.4,1,0,0);
  // bracken fronds around the legs and behind
  for(var i=0;i<RI(R,5,7);i++){var x=RR(R,10,290),d=sgn(R),h=RR(R,26,46);bg.push(fern([x,gy],[x+d*RR(R,4,12),gy-h*0.7],[x+d*RR(R,22,38),gy-h],h));}
  forestBG(s,R,bg,sol,gy);return s;});

S('Jerboa in the dunes',['Hopper on Long Legs','Moonlit Sand Mouse','Ears Before Everything','Tufted Tail','Night Jump'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174),f=sgn(R),cx=RR(R,135,165),sc=RR(R,1.25,1.4);
  var b=[cx,gy-30*sc];
  // head with huge ears, big eye, whiskers
  var hc=[b[0]+f*16*sc,b[1]-14*sc];eye(s,hc[0]+f*3*sc,hc[1]-1*sc,2.6*sc);
  [-2,1,4].forEach(function(w){s.push([[hc[0]+f*9*sc,hc[1]+2*sc],[hc[0]+f*16*sc,hc[1]+w*sc]]);});
  var head=blob([[hc[0]-f*8*sc,hc[1]-5*sc],[hc[0]+f*3*sc,hc[1]-8*sc],[hc[0]+f*10*sc,hc[1]+1*sc],[hc[0]+f*4*sc,hc[1]+7*sc],[hc[0]-f*7*sc,hc[1]+6*sc]],5);LY(s,sol,head,0);
  [0,1].forEach(function(i){var e0=[hc[0]-f*(2+i*4)*sc,hc[1]-6*sc],e1=[e0[0]-f*(6+i*4)*sc,e0[1]-(22-i*2)*sc];var E=lens(e0,e1,5*sc);LY(s,sol,E,0);s.push(lens(lerp(e0,e1,0.15),lerp(e0,e1,0.85),2.4*sc));});
  // tiny forelegs
  limb(s,sol,[[b[0]+f*10*sc,b[1]+2*sc],[b[0]+f*14*sc,b[1]+8*sc],[b[0]+f*17*sc,b[1]+9*sc]],1.6*sc,1,0,0);
  // long hind leg and foot
  var th=EP(b[0]-f*5*sc,b[1]+6*sc,10*sc,12*sc);LY(s,sol,th,0);
  limb(s,sol,[[b[0]-f*4*sc,b[1]+14*sc],[b[0]-f*1*sc,b[1]+22*sc],[b[0]+f*2*sc,gy-2]],2.4*sc,1.6*sc,0,0);s.push([[b[0]-f*2*sc,gy],[b[0]+f*14*sc,gy]]);
  // body: pale belly, sandy back hatched
  var body=blob([[b[0]+f*13*sc,b[1]-10*sc],[b[0]+f*4*sc,b[1]-16*sc],[b[0]-f*12*sc,b[1]-8*sc],[b[0]-f*14*sc,b[1]+8*sc],[b[0]-f*2*sc,b[1]+16*sc],[b[0]+f*12*sc,b[1]+6*sc]],6);LY(s,sol,body,0);topH(s,body,b[1]-2*sc,1.8,f*30);
  // tail longer than the body, black and white tuft
  var tc=curve([[b[0]-f*13*sc,b[1]+4*sc],[b[0]-f*35*sc,b[1]+12*sc],[b[0]-f*60*sc,b[1]-2*sc],[b[0]-f*76*sc,b[1]-12*sc]],8);
  var tt=tube(tc,function(u){return 1.6*sc*(1-u*0.5);});LY(s,sol,tt.P,0);var tp=tc[tc.length-1],tq=[tp[0]-f*16*sc,tp[1]-6*sc];var tuft=lens(tp,tq,5*sc);LY(s,sol,tuft,0);H(s,lens(lerp(tp,tq,0.5),tq,4*sc),1,30);
  // burrow mouth and footprints
  s.push(arc(cx+f*RR(R,60,80),gy,12,6,PI,TAU));H(s,EP(cx+f*70,gy-1,8,2.6),1.2,0);
  var bush0=bush(s,sol,R,cx-f*RR(R,90,110),gy,RR(R,18,26),RR(R,22,30),2.2);bush(s,sol,R,cx+f*RR(R,110,130),gy,RR(R,12,16),RR(R,14,20),2.2);bg.push(tufts(4,296,gy,5,R));
  dunesBG(s,R,bg,sol,gy);return s;});

S('Fossa on a branch',['Long Tail for Balance','Hunter of Lemurs','Cat That Is Not a Cat','Madagascar Night','Draped and Watching'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),by=RR(R,112,122);
  // round head, rounded ears, eyes, muzzle
  var hc=[cx+f*48,by-26];eye(s,hc[0]+f*4,hc[1]-3,2.2);s.push(arc(hc[0]+f*12,hc[1]+4,3,2,0,PI));
  [[-7,-8],[2,-9]].forEach(function(e){var c=[hc[0]+f*e[0],hc[1]+e[1]];LY(s,sol,[[c[0]-4,c[1]+2],[c[0]-1,c[1]-5],[c[0]+2,c[1]-5],[c[0]+4,c[1]+2]],0);});
  var head=blob([[hc[0]-f*9,hc[1]-6],[hc[0]+f*6,hc[1]-9],[hc[0]+f*15,hc[1]+1],[hc[0]+f*12,hc[1]+7],[hc[0]-f*8,hc[1]+8]],5);LY(s,sol,head,0);
  // legs gripping the branch
  [[30,0],[22,1],[-24,0],[-32,1]].forEach(function(q,i){var x=cx+f*q[0];limb(s,sol,[[x,by-14],[x+f*(i<2?4:-3),by-6],[x+f*2,by+1]],3.4,2.4,q[1]?1.2:0,90);});
  // long low body, sleek fur shading on the back
  var body=blob([[cx+f*42,by-24],[cx+f*24,by-32],[cx-f*20,by-30],[cx-f*40,by-22],[cx-f*36,by-10],[cx+f*36,by-12]],6);LY(s,sol,body,0);topH(s,body,by-22,2.2,f*20);s.push(furT(body,6,1.8));
  // tail as long as the body, hanging below the branch
  var tc=curve([[cx-f*38,by-18],[cx-f*58,by-6],[cx-f*62,by+26],[cx-f*50,by+52],[cx-f*58,by+70]],7);var tt=tube(tc,function(u){return 4.8-2.6*u;});LY(s,sol,tt.P,0);clipIn(s,[zz(cx-80,cx+80,by-20,by+80,3.4)],tt.P);
  bough(s,sol,R,[[4,by+RR(R,4,10)],[100,by+4],[200,by+2],[296,by-RR(R,6,16)]],8,5,2.4);
  for(var i=0;i<3;i++){var lx=f>0?RR(R,200,280):RR(R,20,100);spray(s,sol,R,[lx,by-2],RI(R,3,4),sgn(R));}
  forestBG(s,R,bg,sol,RR(R,182,188));return s;});

S('Pygmy hippo by a pool',['Little River Horse','Glossy at the Edge','Forest Wallow','Small and Stout','Pool in the Shade'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,150,156),f=sgn(R),cx=RR(R,135,160);
  // the pool in front with ripples and a lily leaf
  var pool=blob([[cx-f*10,gy+10],[cx+f*80,gy+6],[cx+f*136,gy+18],[cx+f*120,gy+38],[cx+f*30,gy+40],[cx-f*20,gy+26]],8);LY(s,sol,pool,0);clipIn(s,[waterS(R,4,296,gy+10,gy+40,3.6,0.8)],pool);
  // big head, small ears, eye bumps, wide muzzle
  var hc=[cx+f*42,gy-36];eye(s,hc[0]+f*2,hc[1]-6,2);s.push([[hc[0]+f*18,hc[1]+2],[hc[0]+f*20,hc[1]+4]]);
  var ear=EP(hc[0]-f*8,hc[1]-12,3,4);LY(s,sol,ear,0);
  var head=blob([[hc[0]-f*10,hc[1]-10],[hc[0]+f*6,hc[1]-11],[hc[0]+f*22,hc[1]-2],[hc[0]+f*24,hc[1]+10],[hc[0]+f*10,hc[1]+14],[hc[0]-f*8,hc[1]+10]],6);LY(s,sol,head,0);
  s.push(quad([hc[0]+f*8,hc[1]+10],[hc[0]+f*16,hc[1]+12],[hc[0]+f*23,hc[1]+6],8));
  // stubby legs
  [[28,0],[18,1],[-26,0],[-36,1]].forEach(function(q){var x=cx+f*q[0];var P=RP(x-4.5,gy-22,x+4.5,gy);LY(s,sol,P,q[1]?1.4:0,90);s.push(comb(x-4.5,x+4.5,gy,2,3));});
  // barrel body, glossy highlight and shaded underside
  var body=blob([[cx+f*36,gy-46],[cx,gy-54],[cx-f*36,gy-48],[cx-f*46,gy-28],[cx-f*30,gy-14],[cx+f*30,gy-14],[cx+f*40,gy-26]],6);LY(s,sol,body,0);
  belly(s,body,gy-30,2,f*15);s.push(quad([cx-f*26,gy-44],[cx,gy-50],[cx+f*22,gy-44],8));
  // bank: reeds and forest behind
  reedBed(bg,R,4,296,gy,30,60,RI(R,8,12));forestBG(s,R,bg,sol,gy);return s;});

S('Vicuna on the altiplano',['Gold Fleece, High Plain','Wind Over the Puna','White Bib','Four Thousand Metres','Grazing Below the Peaks'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,176),f=sgn(R),cx=RR(R,135,160);
  var o={cx:cx,gy:gy,L:RR(R,58,64),H:RR(R,26,30),leg:RR(R,40,44),f:f,nl:RR(R,30,34),nu:RR(R,1.05,1.25),hl:18,hh:11,lw:2.4,g:2.2,ear:0.35,bodyG:0};
  var hd=q4hd(o);
  // long white bib hanging at the chest
  var by=gy-o.leg-o.H*0.5,top=by-o.H*0.5,nb=[cx+f*o.L*0.4,top+o.H*0.3];
  var bib=[[nb[0]+f*2,nb[1]+4],[nb[0]+f*8,nb[1]+20],[nb[0]+f*4,nb[1]+30],[nb[0]-f*4,nb[1]+28],[nb[0]-f*3,nb[1]+10]];LY(s,sol,bib,0);s.push(zz(Math.min(nb[0]-3,nb[0]+f*6),Math.max(nb[0]-3,nb[0]+f*6),nb[1]+22,nb[1]+30,2));
  var q=Q4(s,sol,R,o);topH(s,q.body,q.top+o.H*0.5,2.2,f*25);s.push(fringe(cx-f*o.L*0.42,cx+f*o.L*0.3,q.bot-1,3,4,R));
  limb(s,sol,[q.tail,[q.tail[0]-f*5,q.tail[1]+3]],2.6,1.2,0,0);
  // a small herd far back
  var hy=gy-RR(R,26,32);for(var h=0;h<RI(R,2,4);h++){var x2=cx-f*RR(R,70,100)-f*h*20,g2=hy+RR(R,-2,2);var P2=[[x2-8,g2-9],[x2+8,g2-9],[x2+f*9,g2-18],[x2+f*12,g2-18],[x2+f*11,g2-8],[x2+8,g2-4],[x2-8,g2-4]];bg.push(poly(P2));bg.push(zz(x2-7,x2+7,g2-4,g2,4.5));}
  peaks(bg,R,hy-2,RR(R,50,64),RI(R,3,4),2.6);bg.push(tufts(4,296,gy,4,R));
  bg.push([[4,hy],[296,hy]]);plain2(s,R,bg,sol,gy,0,true);return s;});

S('Bushbaby on a branch',['Saucer Eyes','Night Leaper','Ears That Fold','Gum Tree Midnight','Clinging Small'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),by=RR(R,138,146),sc=RR(R,1.3,1.45);
  var hc=[cx+f*4*sc,by-44*sc];
  // enormous eyes
  [-1,1].forEach(function(i){var ex=hc[0]+i*5.5*sc,ey=hc[1];s.push(circle(ex,ey,4.6*sc));H(s,EP(ex,ey,2.6*sc,2.6*sc),0.9,0);});
  s.push([[hc[0],hc[1]+3*sc],[hc[0],hc[1]+7*sc]]);s.push(arc(hc[0],hc[1]+7*sc,2.4*sc,1.4*sc,0,PI));
  [-1,1].forEach(function(i){var c=[hc[0]+i*11*sc,hc[1]-10*sc],E=EP(c[0],c[1],6*sc,8*sc);LY(s,sol,E,0);s.push(arc(c[0],c[1]+1,3.4*sc,5*sc,PI*0.8,PI*2.2));});
  var head=blob([[hc[0]-12*sc,hc[1]-6*sc],[hc[0],hc[1]-10*sc],[hc[0]+12*sc,hc[1]-6*sc],[hc[0]+11*sc,hc[1]+6*sc],[hc[0],hc[1]+11*sc],[hc[0]-11*sc,hc[1]+6*sc]],5);LY(s,sol,head,0);
  // hands on the branch, long feet
  [-1,1].forEach(function(i){limb(s,sol,[[hc[0]+i*8*sc,by-30*sc],[hc[0]+i*12*sc,by-16*sc],[hc[0]+i*10*sc,by-3]],2.2*sc,1.6*sc,0,0);});
  limb(s,sol,[[cx-f*8*sc,by-16*sc],[cx-f*18*sc,by-10*sc],[cx-f*14*sc,by-2]],4*sc,2.4*sc,1.4,90);
  var body=blob([[hc[0]-10*sc,by-36*sc],[hc[0]+9*sc,by-36*sc],[cx+f*12*sc,by-18*sc],[cx,by-6*sc],[cx-f*16*sc,by-10*sc],[cx-f*14*sc,by-26*sc]],6);LY(s,sol,body,0);clipIn(s,hatch(RP(cx-40,by-60,cx+40,by),3,f*60),body);
  // long bushy tail hanging down
  var tc=curve([[cx-f*12*sc,by-6*sc],[cx-f*20*sc,by+10],[cx-f*18*sc,by+40],[cx-f*24*sc,by+56]],7);var tt=tube(tc,function(u){return 2.6+3*u;});LY(s,sol,tt.P,0);s.push(furT(tt.P,6,2));
  bough(s,sol,R,[[4,by+RR(R,2,10)],[90,by+2],[190,by],[296,by-RR(R,10,22)]],8,5,2.4);
  var tw=[cx+f*RR(R,60,90),by-1];var tp=[tw[0]+f*20,tw[1]-40];limb(s,sol,[tw,lerp(tw,tp,0.5),tp],3,1.4,0,0);spray(s,sol,R,tp,3,f);spray(s,sol,R,lerp(tw,tp,0.6),2,-f);
  rowsBG(s,sol,R);return s;});

S('Thorny devil on red sand',['Armoured in Spikes','Dew Drinker','False Head on the Neck','Ant Eater of the Outback','Slow Walk at Noon'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=150+f*RR(R,8,16);
  var bc=[cx,gy-20];
  // head with spiked brow and the false head knob
  var hc=[bc[0]+f*46,bc[1]+2];eye(s,hc[0]+f*2,hc[1]-3,2);s.push([[hc[0]+f*8,hc[1]+3],[hc[0]+f*14,hc[1]+2]]);
  var head=spiky(hc[0],hc[1],9,4,8,R).map(function(p){return [p[0]+f*(p[0]-hc[0])*0.3,p[1]];});LY(s,sol,head.slice(0,-1),0);
  var knob=spiky(bc[0]+f*30,bc[1]-12,6,4,7,R);LY(s,sol,knob.slice(0,-1),1.4,30);
  // legs splayed with clawed toes
  [[24,1],[18,-1],[-20,1],[-26,-1]].forEach(function(q){var p=[bc[0]+f*q[0],bc[1]+6],k=[p[0]+f*q[1]*8,p[1]+8],t=[k[0]+f*q[1]*6,gy-1];limb(s,sol,[p,k,t],3.4,2,0,0);s.push([[t[0]-3,gy],[t[0]+3,gy]]);});
  // body covered in spikes, banded pattern
  var body=[];for(var i=0;i<=24;i++){var u=i/24,x=bc[0]-34+68*u,y=bc[1]-16*Math.sin(u*PI)-(i%2?5:0);body.push([x,y]);}
  for(var k2=24;k2>=0;k2--){var u2=k2/24;body.push([bc[0]-34+68*u2,bc[1]+9*Math.sin(u2*PI)]);}
  LY(s,sol,body,0);clipIn(s,hatch(body,2.4,f*35),body,[blob([[bc[0]-14,bc[1]-12],[bc[0]+6,bc[1]-14],[bc[0]+8,bc[1]-2],[bc[0]-12,bc[1]]],4)]);
  s.push(poly(blob([[bc[0]-14,bc[1]-12],[bc[0]+6,bc[1]-14],[bc[0]+8,bc[1]-2],[bc[0]-12,bc[1]]],4)));
  var sp2=[];for(var j2=0;j2<9;j2++){var x3=bc[0]-26+j2*6.5,y3=bc[1]+2+(j2%2)*3;sp2.push([x3,y3],[x3+2,y3-4],[x3+4,y3]);}s.push(sp2);
  // spiky tapering tail
  var tc=curve([[bc[0]-f*32,bc[1]+2],[bc[0]-f*52,bc[1]+6],[bc[0]-f*70,bc[1]+2],[bc[0]-f*80,bc[1]-6]],8);var tt=tube(tc,function(u){return 6*(1-u*0.85);});LY(s,sol,tt.P,0);s.push(spikes(tt.L,3,3.5,f));clipIn(s,[zz(bc[0]-100,bc[0]+100,bc[1]-20,bc[1]+20,5)],tt.P);
  var K=RR(R,1.55,1.65);for(var z=0;z<s.length;z++)s[z]=scaleAbout(s[z],cx,gy,K);for(var z2=0;z2<sol.length;z2++)sol[z2]=scaleAbout(sol[z2],cx,gy,K);
  // a trail of ants
  var ax=cx+f*RR(R,108,114);for(var k=0;k<4;k++){var x2=ax+f*k*6;s.push([[x2-2,gy-1],[x2+2,gy-1]]);s.push(circle(x2+f*2.5,gy-1.5,1));}
  dunesBG(s,R,bg,sol,gy);return s;});

S('Hellbender in a stream',['Snot Otter at Home','Wrinkled and Flat','Under the Big Rock','Cold Clear Water','Ancient Salamander'],function(R){
  var s=[],sol=[],f=sgn(R),bed=RR(R,150,158),cx=RR(R,140,160);
  var bc=[cx,bed-12];
  // flat broad head, tiny eyes, wide mouth
  var hc=[bc[0]+f*56,bc[1]+2];s.push(circle(hc[0]+f*2,hc[1]-4,1.3));s.push(quad([hc[0]-f*4,hc[1]+4],[hc[0]+f*10,hc[1]+6],[hc[0]+f*16,hc[1]+1],8));
  var head=blob([[hc[0]-f*10,hc[1]-7],[hc[0]+f*8,hc[1]-8],[hc[0]+f*18,hc[1]-1],[hc[0]+f*14,hc[1]+6],[hc[0]-f*10,hc[1]+7]],5);LY(s,sol,head,0);
  // stubby legs with toes
  [[36,1],[-34,-1]].forEach(function(q){var p=[bc[0]+f*q[0],bc[1]+5],k=[p[0]+f*q[1]*7,p[1]+5],t=[k[0]+f*q[1]*5,bed+1];limb(s,sol,[p,k,t],3.4,2.4,0,0);s.push(comb(t[0]-4,t[0]+4,bed+1,2.5,2.6));});
  // long flat body with wrinkled skin folds along the flank
  var body=blob([[bc[0]+f*48,bc[1]-8],[bc[0],bc[1]-11],[bc[0]-f*46,bc[1]-8],[bc[0]-f*50,bc[1]+4],[bc[0],bc[1]+8],[bc[0]+f*48,bc[1]+6]],8);LY(s,sol,body,0);
  s.push(wave(bc[0]-46,bc[0]+46,bc[1]+3,1.6,6,0));s.push(wave(bc[0]-40,bc[0]+40,bc[1]-4,1.2,9,1));topH(s,body,bc[1]-6,2.6,f*20);
  // paddle tail
  var tail=[[bc[0]-f*48,bc[1]-6],[bc[0]-f*86,bc[1]-10],[bc[0]-f*98,bc[1]-2],[bc[0]-f*86,bc[1]+4],[bc[0]-f*48,bc[1]+5]];LY(s,sol,blob(tail,5),1.8,f*70);
  // the rock it hides under, pebbles, stream bed
  var rk=blob([[cx-f*30,bc[1]-12],[cx-f*10,bc[1]-40],[cx+f*40,bc[1]-46],[cx+f*86,bc[1]-30],[cx+f*96,bc[1]-12]],8);LY(s,sol,rk,2.4,f*60);
  rocks(s,sol,R,4,80,bed+2,10,3);rocks(s,sol,R,220,296,bed+2,12,3);
  underwater(s,R,sol,bed);return s;});

// ---- birds ----
S('Potoo on a stump',['Pretending to Be Wood','Eyes Shut, Beak Up','Broken Branch Bird','Daylight Disguise','Frozen on the Stub'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),gy=RR(R,186,190),top=RR(R,92,100);
  // bird: upright, bill pointing up, eye a slit
  var hc=[cx+f*2,top-34];s.push([[hc[0]+f*2,hc[1]-2],[hc[0]+f*8,hc[1]-3]]);s.push([[hc[0]+f*5,hc[1]+2],[hc[0]+f*12,hc[1]-14]]);
  var bill=[[hc[0]+f*4,hc[1]+3],[hc[0]+f*14,hc[1]-16],[hc[0]+f*9,hc[1]+4]];LY(s,sol,bill,0);
  var bird=blob([[hc[0]-f*6,hc[1]-6],[hc[0]+f*6,hc[1]-8],[hc[0]+f*10,hc[1]+8],[cx+f*10,top-6],[cx+f*6,top+4],[cx-f*8,top+4],[cx-f*10,top-14],[hc[0]-f*8,hc[1]+6]],6);LY(s,sol,bird,0);
  bars(s,bird,R,3.2,f*-60);
  // tail feathers pressed on the stump
  var tail=[[cx-f*6,top+2],[cx-f*2,top+26],[cx+f*4,top+26],[cx+f*6,top+2]];LY(s,sol,tail,1.4,90);
  // the stump: bark lines, broken top, side branch stub
  var st=[[cx-12,top-2],[cx-6,top-6],[cx,top+1],[cx+6,top-5],[cx+13,top],[cx+16,gy-30],[cx+26,gy],[cx-26,gy],[cx-16,gy-30]];LY(s,sol,st,0);
  clipIn(s,[zz(cx-30,cx+30,top-6,gy,3.2)],st);s.push([[cx+15,top+40],[cx+34,top+30],[cx+36,top+36],[cx+16,top+48]]);
  // moss and a creeper leaf or two
  for(var i=0;i<3;i++){var p=[cx+RR(R,-14,14),RR(R,top+30,gy-20)];leafB(s,sol,p,[p[0]+sgn(R)*10,p[1]-6],3);}
  forestBG(s,R,bg,sol,gy);return s;});

S('Hammerkop at its nest',['Hammer-Headed Builder','The Great Stick House','Shadow Bird','Nest Bigger Than a Barrel','Brown in the Fork'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),gy=RR(R,176,182),tx=RR(R,150,175);
  // bird on the branch beside the nest
  var bx=tx-f*RR(R,60,70),by=RR(R,104,110);
  var hc=[bx+f*4,by-36];eye(s,hc[0]+f*2,hc[1]-1,1.6);
  var bill=[[hc[0]+f*5,hc[1]-2],[hc[0]+f*22,hc[1]+2],[hc[0]+f*5,hc[1]+4]];LY(s,sol,bill,0);s.push([[hc[0]+f*5,hc[1]+1],[hc[0]+f*21,hc[1]+2]]);
  var crest=[[hc[0]-f*4,hc[1]-6],[hc[0]-f*20,hc[1]-6],[hc[0]-f*8,hc[1]+2]];LY(s,sol,crest,1.2,0);
  LY(s,sol,EP(hc[0],hc[1],7,7),0);
  var neck=limb(s,sol,[[bx,by-20],[bx+f*2,by-28],[hc[0],hc[1]+4]],5,3.4,0,0);
  var body=rot(EP(bx-f*4,by-14,16,10),bx,by-14,-f*0.5);LY(s,sol,body,0);clipIn(s,hatch(RP(bx-30,by-30,bx+30,by),2,f*-40),body);
  [0,1].forEach(function(i){var x=bx-f*(2+i*6);s.push([[x,by-6],[x+f*1,by]]);s.push([[x-3,by],[x+4,by]]);});
  // huge domed nest of sticks in the fork
  var ny=by-6,nest=blob([[tx-40,ny],[tx-34,ny-30],[tx-8,ny-50],[tx+22,ny-44],[tx+44,ny-18],[tx+40,ny],[tx,ny+6]],8);LY(s,sol,nest,0);
  var sticks=[];for(var i=0;i<26;i++){var a=RR(R,0,PI),c=[tx+RR(R,-34,34),ny-RR(R,2,42)],L=RR(R,10,18);sticks.push([[c[0]-L*Math.cos(a),c[1]-L*Math.sin(a)*0.5],[c[0]+L*Math.cos(a),c[1]+L*Math.sin(a)*0.5]]);}
  var hole=EP(tx+f*14,ny-12,7,6);clipIn(s,sticks,nest,[hole]);s.push(poly(hole));H(s,hole,1,0);
  for(var j=0;j<6;j++){var p=nest[Math.floor(R()*nest.length)];s.push([p,[p[0]+RR(R,-8,8),p[1]+RR(R,-6,6)]]);}
  // tree: trunk and forked branches
  bough(s,sol,R,[[bx-f*40,by+4],[bx,by],[tx,ny+4],[tx+f*70,ny-30]],5,3.4,2.2);
  var tr=[[tx-10,gy],[tx-6,ny+2],[tx+6,ny+2],[tx+12,gy]];LY(s,sol,tr,0);clipIn(s,[zz(tx-14,tx+14,ny,gy,3.2)],tr);
  reedBed(bg,R,4,296,gy,14,30,8);bg.push(waterS(R,4,296,gy+4,195,5.5,1));plain2(s,R,bg,sol,gy,RR(R,12,20),true);return s;});

S('Kea on a hut roof',['Alpine Parrot','Mischief on the Tin','Hooked Bill, Olive Coat','Orange Under the Wing','Snowline Visitor'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),ry=RR(R,112,118);
  // parrot on the ridge, one wing lifted showing the orange underside
  var b=[cx,ry-2],hc=[b[0]+f*14,b[1]-36];eye(s,hc[0]+f*2,hc[1]-2,1.8);
  var bill=curve([[hc[0]+f*6,hc[1]-4],[hc[0]+f*16,hc[1]-2],[hc[0]+f*18,hc[1]+8],[hc[0]+f*13,hc[1]+14]],5).concat([[hc[0]+f*7,hc[1]+5]]);LY(s,sol,bill,0);
  LY(s,sol,EP(hc[0],hc[1],9,8),0);
  [0,1].forEach(function(i){var x=b[0]+f*(4-i*8);s.push([[x,b[1]-8],[x,b[1]]]);s.push([[x-3,b[1]],[x+4,b[1]]]);});
  var wing=[[b[0]-f*4,b[1]-30],[b[0]-f*30,b[1]-44],[b[0]-f*46,b[1]-30],[b[0]-f*20,b[1]-20]];LY(s,sol,blob(wing,5),0);
  clipIn(s,[fan([b[0]-f*4,b[1]-30],arc(b[0]-f*26,b[1]-32,22,14,0,TAU),3,0.9)],blob(wing,5));
  var body=rot(EP(b[0],b[1]-20,12,18),b[0],b[1]-20,-f*0.25);LY(s,sol,body,0);scallopRows&&clipIn(s,[scallopRows(b[0]-20,b[0]+20,b[1]-38,b[1]-4,5,3)],body);
  var tail=[[b[0]-f*6,b[1]-8],[b[0]-f*16,b[1]+14],[b[0]-f*8,b[1]+16]];LY(s,sol,tail,1.2,0);
  // alpine hut: corrugated iron roof, plank wall, stone chimney
  var hw=RR(R,90,110),x0=cx-hw,x1=cx+hw,eave=ry+30,roof=[[x0-6,eave],[x0+14,ry],[x1-14,ry],[x1+6,eave]];LY(s,sol,roof,0);clipIn(s,[zz(x0-10,x1+10,ry,eave,3)],roof);
  var wallP=RP(x0+2,eave,x1-2,180);LY(s,sol,wallP,0);s.push(rows(x0+2,x1-2,eave+5,180,5));
  var door=RP(cx-8,152,cx+8,180);s.push(poly(door));H(s,door,1.2,90);win(s,x0+16,eave+10,16,14,1.4);win(s,x1-32,eave+10,16,14,1.4);
  var ch=RP(x1-34,ry-22,x1-20,ry+4);LY(s,sol,ch,0);s.push(brickS(x1-34,ry-22,x1-20,ry+4,7,4.4));
  peaks(bg,R,176,RR(R,70,90),RI(R,3,4),2.6);snowBG(s,R,bg,sol,180);return s;});

S('Capercaillie displaying',['Fanned Tail at Dawn','King of the Pinewood','Beard and Red Brow','Lek Song','Clicking in the Heather'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),gy=RR(R,176,182),cx=RR(R,140,160);
  var b=[cx,gy-34];
  // head held high, beard, pale hooked bill, red brow
  var hc=[b[0]+f*30,b[1]-48];eye(s,hc[0]+f*1,hc[1]-1,1.8);s.push(arc(hc[0],hc[1]-3,4,2.5,PI,TAU));
  var bill=[[hc[0]+f*5,hc[1]-2],[hc[0]+f*14,hc[1]+3],[hc[0]+f*5,hc[1]+4]];LY(s,sol,bill,0);
  var beard=[[hc[0]-f*2,hc[1]+4],[hc[0]+f*6,hc[1]+5],[hc[0]+f*4,hc[1]+16],[hc[0]-f*4,hc[1]+10]];LY(s,sol,beard,1,f*60);
  LY(s,sol,EP(hc[0],hc[1],8,7),1.4,f*45);
  var neck=limb(s,sol,[[b[0]+f*14,b[1]-12],[b[0]+f*24,b[1]-28],[hc[0]-f*2,hc[1]+6]],11,7,1.6,f*30);
  // legs
  [0,1].forEach(function(i){var x=b[0]+f*(6-i*10);s.push([[x,b[1]+14],[x,gy]]);s.push([[x-4,gy],[x+5,gy]]);});
  // body, drooping wing
  var wing=[[b[0]+f*10,b[1]-6],[b[0]-f*20,b[1]-4],[b[0]-f*24,b[1]+18],[b[0]+f*4,b[1]+16]];LY(s,sol,blob(wing,4),0);clipIn(s,[fan([b[0]+f*10,b[1]-4],wing.slice(1),1,0.7)],blob(wing,4));
  var body=EP(b[0],b[1],24,17);LY(s,sol,body,2,f*-30);
  // fanned tail raised behind, white-spotted
  var tc=[b[0]-f*16,b[1]-4],tf=[];for(var k=0;k<=14;k++){var a=-PI/2-f*(PI*0.1+k/14*PI*0.62),r=k%2?50:46;tf.push([tc[0]+r*Math.cos(a)*(f>0?1:1),tc[1]+r*Math.sin(a)]);}
  var fanP=[tc].concat(tf);LY(s,sol,fanP,0);var fl=[],d=1;tf.forEach(function(p,i){if(i%2===0){if(d>0)fl.push(tc,p);else fl.push(p,tc);d=-d;}});clipIn(s,[fl],fanP);
  tf.forEach(function(p,i){if(i%2===0&&i>0)s.push(arc(lerp(tc,p,0.86)[0],lerp(tc,p,0.86)[1],2,2,0,PI*1.6));});
  // heather and pines
  bg.push(tufts(4,296,gy,6,R));for(var i=0;i<RI(R,4,6);i++)conifer(bg,RR(R,10,290),gy,RR(R,60,110),RR(R,12,20));
  return outdoor(s,R,bg,sol,gy,RR(R,10,18));});

S('Wallcreeper on a cliff',['Butterfly of the Rock','Crimson Flash on Grey','Gorge Climber','Probing the Cracks','Wings Half Open'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,150,175),cy=RR(R,90,104);
  // small grey bird with long curved bill, rounded wings spread and spotted
  var hc=[cx+f*4,cy-18];eye(s,hc[0]+f*1,hc[1]-1,1.4);var bill=curve([[hc[0]+f*4,hc[1]-1],[hc[0]+f*14,hc[1]-6],[hc[0]+f*20,hc[1]-14]],5);LY(s,sol,tube(bill,function(u){return 1.2*(1-u*0.7);}).P,0);
  LY(s,sol,EP(hc[0],hc[1],5.5,5),0);
  [-1,1].forEach(function(i){var root=[cx+i*4,cy-6],tip=[cx+i*38,cy-RR(R,10,22)];var W=blob([root,[cx+i*20,cy-24],tip,[cx+i*34,cy+6],[cx+i*12,cy+8]],5);LY(s,sol,W,0);
    var red=blob([root,[cx+i*18,cy-18],[cx+i*24,cy-4],[cx+i*10,cy+4]],4);clipIn(s,hatch(red,1.3,i*30),W);s.push(poly(red));
    for(var k=0;k<3;k++){var p=lerp([cx+i*24,cy-10],tip,0.35+k*0.2);s.push(arc(p[0],p[1]+3,1.4,1.4,0,PI*1.7));}});
  var body=EP(cx,cy-2,6,12);LY(s,sol,body,1.4,0);LY(s,sol,[[cx-3,cy+8],[cx,cy+20],[cx+3,cy+8]],0);
  [-1,1].forEach(function(i){s.push([[cx+i*3,cy+6],[cx+i*6,cy+12],[cx+i*8,cy+11]]);});
  // the cliff face: big slabs, cracks, a tuft of plant
  var cl=[[f>0?60:4,4],[f>0?296:240,4],[f>0?296:240,196],[f>0?60:4,196]];var x0=f>0?60:4,x1=f>0?296:240;
  for(var j=0;j<4;j++){var y=40+j*42+RR(R,-6,6);s.push(curve([[x0,y],[(x0+x1)/2,y+RR(R,-8,8)],[x1,y+RR(R,-6,6)]],6));}
  var cr=[];for(var m=0;m<5;m++){var x=RR(R,x0+20,x1-20),y=RR(R,10,180);cr.push([[x,y],[x+RR(R,-6,6),y+12],[x+RR(R,-4,8),y+24]]);}
  behind(s,cr.concat(hatch(cl,RR(R,4.6,5.4),f*68)),sol);
  var edge=[];for(var y2=4;y2<=196;y2+=10)edge.push([f>0?x0+RR(R,-6,6):x1+RR(R,-6,6),y2]);s.push(edge);
  var tuftP=[f>0?x0+4:x1-4,RR(R,150,170)];s.push(fern(tuftP,[tuftP[0]-f*10,tuftP[1]-10],[tuftP[0]-f*24,tuftP[1]-14],20));
  // valley and sky on the open side
  var vb=[];hills(vb,R,196,RR(R,30,50),3);behind(s,vb,sol.concat([cl]));return sky(s,R,150,sol.concat([cl]));});

S('Nightjar on the forest floor',['Hidden in Plain Leaves','Bark-Patterned','Dusk Churring','Flat to the Ground','Eyes Half-Closed'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),gy=RR(R,136,142);
  // broad flat head, tiny bill, bristles, slit eye
  var hc=[cx+f*40,gy-28];eye(s,hc[0]+f*1,hc[1]-3,2.6);s.push(arc(hc[0]-f*2,hc[1]+6,8,3,0,PI));s.push([[hc[0]+f*12,hc[1]+2],[hc[0]+f*18,hc[1]+3]]);
  for(var i=0;i<3;i++)s.push([[hc[0]+f*12,hc[1]+1],[hc[0]+f*20,hc[1]-3+i*3]]);
  var head=blob([[hc[0]-f*14,hc[1]-10],[hc[0]+f*4,hc[1]-13],[hc[0]+f*15,hc[1]],[hc[0]+f*6,hc[1]+10],[hc[0]-f*12,hc[1]+10]],5);LY(s,sol,head,0);clipIn(s,[zz(hc[0]-20,hc[0]+20,hc[1]-14,hc[1]-6,3)],head);
  // long low body with barred, mottled plumage
  var body=blob([[cx+f*32,gy-30],[cx,gy-34],[cx-f*40,gy-26],[cx-f*74,gy-12],[cx-f*70,gy-4],[cx-f*20,gy-2],[cx+f*34,gy-8]],7);LY(s,sol,body,0);LY(s,sol,lens([cx-f*66,gy-10],[cx-f*100,gy-16],6),1.6,0);
  var wing=blob([[cx+f*20,gy-26],[cx-f*30,gy-24],[cx-f*68,gy-10],[cx-f*30,gy-10],[cx+f*14,gy-14]],5);s.push(poly(wing));bars(s,wing,R,3,f*-10);
  clipIn(s,hatch(body,2.2,f*70),body,[wing,head]);
  [cx-f*10,cx+f*10].forEach(function(x){s.push(arc(x,gy-24,3,2,0,PI));});
  // leaf litter all around: oak leaves and twigs touching the bird
  for(var j=0;j<9;j++){var p=[RR(R,10,290),RR(R,gy+2,192)],a=RR(R,0,TAU),L=RR(R,12,20);leafB(s,sol,p,[p[0]+L*Math.cos(a),p[1]+L*Math.sin(a)*0.5],RR(R,3,4.5));}
  for(var k=0;k<4;k++){var p2=[RR(R,10,290),RR(R,gy,190)];s.push([p2,[p2[0]+RR(R,20,40)*sgn(R),p2[1]+RR(R,-4,4)]]);}
  forestBG(s,R,bg,sol,gy);return s;});

// ---- insects ----
S('Leaf insect on a twig',['The Walking Leaf','Veins and Legs','Hidden on the Guava','Green Among Green','Swaying Like a Leaf'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,135,160),cy=RR(R,96,106);
  // small head, antennae, thorax
  var hd=[cx+f*58,cy-8];LY(s,sol,EP(hd[0],hd[1],5,4),0);eye(s,hd[0]+f*2,hd[1]-1,1.2);
  s.push(curve([[hd[0]+f*4,hd[1]-2],[hd[0]+f*12,hd[1]-10],[hd[0]+f*22,hd[1]-12]],4));s.push(curve([[hd[0]+f*4,hd[1]],[hd[0]+f*14,hd[1]-4],[hd[0]+f*24,hd[1]-2]],4));
  var th=[[hd[0]-f*3,hd[1]-3],[hd[0]-f*14,hd[1]-6],[hd[0]-f*14,hd[1]+5],[hd[0]-f*3,hd[1]+3]];LY(s,sol,th,0);
  // leafy legs: flat lobes on each leg
  [[44,-1],[34,1],[10,-1],[2,1],[-24,-1],[-32,1]].forEach(function(q){var p=[cx+f*q[0],cy+q[1]*8],k=[p[0]+f*6,p[1]+q[1]*16],t=[k[0]+f*4,k[1]+q[1]*10];LY(s,sol,lens(p,k,3.2),0);limb(s,sol,[k,t],1,0.8,0,0);});
  // body shaped like a leaf with midrib and side veins, ragged edge
  var body=[];for(var i=0;i<=30;i++){var t=i/30,x=cx+f*(52-t*110),w=34*Math.sin(Math.pow(t,0.8)*PI)*(1+0.04*Math.sin(t*40));body.push([x,cy-w]);}
  for(var j=30;j>=0;j--){var t2=j/30,x2=cx+f*(52-t2*110),w2=30*Math.sin(Math.pow(t2,0.8)*PI)*(1+0.05*Math.sin(t2*37));body.push([x2,cy+w2]);}
  LY(s,sol,body,0);s.push([[cx+f*52,cy],[cx-f*58,cy]]);
  var veins=[],d=1;for(var v=0;v<8;v++){var x3=cx+f*(40-v*13);veins.push([x3,cy],[x3-f*12,cy-24*Math.sin((v+1)/9*PI)],[x3,cy],[x3-f*12,cy+22*Math.sin((v+1)/9*PI)],[x3,cy]);}clipIn(s,[veins],body);
  clipIn(s,hatch(body,3,f*50),body,[]);
  // twig with real leaves
  var tw=curve([[4,cy+38],[100,cy+30],[200,cy+40],[296,cy+28]],8);var T=tube(tw,function(){return 3;});LY(s,sol,T.P,0);
  [[30,1],[90,-1],[230,1],[270,-1]].forEach(function(q){var p=interpY(tw,q[0]);leafB(s,sol,[q[0],p],[q[0]+RR(R,14,22),p+q[1]*RR(R,20,30)],RR(R,6,8));});
  rowsBG(s,sol,R);return s;});

S('Treehopper on a stem',['Thorn That Walks','Helmet Bug','Three on a Twig','Sap Sippers','Disguised as Spines'],function(R){
  var s=[],sol=[],f=sgn(R);
  // a diagonal stem with three thorn-shaped treehoppers in a row, the biggest in front
  var a=[24,170],b=[284,60];var stem=tube([a,lerp(a,b,0.33),lerp(a,b,0.66),b],function(u){return 4-u*1.6;});
  var dir=[(b[0]-a[0]),(b[1]-a[1])],L=Math.hypot(dir[0],dir[1]);dir=[dir[0]/L,dir[1]/L];var nrm=[dir[1],-dir[0]];
  [0.38,0.62,0.82].forEach(function(t,i){var sc=[1.6,1.15,0.9][i],c=lerp(a,b,t),c2=[c[0]+nrm[0]*4,c[1]+nrm[1]*4];
    function P(u,v){return [c2[0]+dir[0]*u*sc+nrm[0]*v*sc,c2[1]+dir[1]*u*sc+nrm[1]*v*sc];}
    var spine=[P(16,2),P(10,12),P(6,30),P(2,12),P(-20,8),P(-26,2)];var sp=blob(spine,4);LY(s,sol,sp,0);
    clipIn(s,[zz(c2[0]-60,c2[0]+60,c2[1]-60,c2[1]+40,1.8*sc)],blob([P(12,4),P(8,14),P(6,28),P(3,12),P(-4,7)],4));
    s.push([P(-24,3),P(10,10)]);var hd=blob([P(16,2),P(20,0),P(20,-3),P(14,-3)],3);LY(s,sol,hd,0);eye(s,P(18,0)[0],P(18,0)[1],1.1*sc);
    [[10,-1],[0,-1],[-12,-1]].forEach(function(q){var p=P(q[0],0),k=P(q[0]-3,-4),t2=P(q[0]+2,-5);s.push([p,k,t2]);});
    var wing=[P(-4,4),P(-30,1),P(-28,-1),P(-6,0)];LY(s,sol,wing,0);});
  LY(s,sol,stem.P,0);clipIn(s,[zz(0,300,0,200,4)],stem.P);
  // leaves off the stem
  [0.15,0.5,0.95].forEach(function(t,i){var p=lerp(a,b,t),q=[p[0]+(i%2?-1:1)*RR(R,18,30),p[1]+(i%2?-30:20)];leafB(s,sol,p,q,RR(R,8,11));s.push(fan(p,[q,lerp(p,q,0.3)],1,0.5));});
  var bgS=[];bgS.push(rows(4,296,6,196,RR(R,6.5,7.5)));behind(s,bgS,sol);return s;});

// ---- batch 28 chunk B: insects, sea life, plants, landscapes, buildings ----
S('Giraffe weevil on a leaf',['Neck Like a Crane','Red Wing Cases','Leaf Roller','The Long-Necked Beetle','Madagascar Morning'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,130,150),cy=RR(R,104,112);
  // long jointed neck rising from the thorax, small head with antennae
  var nk=[cx+f*22,cy-8],hd=[cx+f*56,cy-62];var neck=limb(s,sol,[nk,[cx+f*32,cy-30],[cx+f*44,cy-52],hd],3.6,2.6,0,0);
  s.push(circle(hd[0]+f*3,hd[1]-1,1.6));LY(s,sol,EP(hd[0]+f*2,hd[1],5,4),0);
  [[-1,0],[1,1]].forEach(function(q){s.push(curve([[hd[0]+f*5,hd[1]-2+q[1]*2],[hd[0]+f*12,hd[1]-10+q[1]*4],[hd[0]+f*18,hd[1]-8+q[1]*6]],4));});
  [[cx+f*40,cy-44],[cx+f*30,cy-24]].forEach(function(j){s.push(arc(j[0],j[1],3.2,1.4,0,PI));});
  // legs
  [[14,1],[4,-1],[-10,1],[-20,-1],[8,1],[-4,-1]].forEach(function(q,i){var p=[cx+f*q[0],cy+6],k=[p[0]+f*q[1]*10,p[1]+8+i%2*2],tp=[k[0]+f*q[1]*4,k[1]+10];limb(s,sol,[p,k,tp],1.6,1,0,0);s.push([[tp[0]-2,tp[1]],[tp[0]+2,tp[1]]]);});
  // thorax and shiny wing cases
  var th=EP(cx+f*18,cy-4,10,9);LY(s,sol,th,1.4,90);
  var el=blob([[cx+f*10,cy-14],[cx-f*14,cy-18],[cx-f*36,cy-8],[cx-f*30,cy+8],[cx,cy+10],[cx+f*10,cy+4]],6);LY(s,sol,el,0);
  s.push([[cx+f*10,cy-6],[cx-f*34,cy-2]]);clipIn(s,hatch(el,1.8,f*20),el,[blob([[cx-f*4,cy-14],[cx-f*20,cy-14],[cx-f*18,cy-9],[cx-f*4,cy-10]],3)]);
  // the big leaf it stands on, partly rolled at one end, and its stem
  var lf=blob([[4,cy+30],[60,cy+12],[150,cy+8],[240,cy+14],[296,cy+28],[240,cy+48],[150,cy+52],[60,cy+46]],8);LY(s,sol,lf,0);s.push([[4,cy+30],[296,cy+30]]);
  var vv=[],d=1;for(var x=30;x<280;x+=22){vv.push([x,cy+30],[x+16,cy+(d>0?12:48)],[x,cy+30]);d=-d;}clipIn(s,[vv],lf);
  var roll=[296-f*0,cy+10];var rl=f>0?[[250,cy+14],[296,cy+6],[296,cy+50],[250,cy+48]]:[[4,cy+6],[50,cy+14],[50,cy+48],[4,cy+50]];
  clipIn(s,hatch(lf,3,f*-15),lf,[blob([[4,cy+30],[150,cy+14],[296,cy+30],[150,cy+24]],6)]);
  var stm=curve([[150,cy+52],[156,cy+80],[150,cy+110],[160,196]],6);s.push(stm);
  rowsBG(s,sol,R);return s;});

S('Jewel beetle on bark',['Metal in the Sun','Burnished Green','On the Pine Trunk','Iridescent Ridges','Bark and Shine'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,92,104),a=RR(R,-0.35,0.35);
  var Q=function(P){return rot(P,cx,cy,a);};
  // head, eyes, short antennae
  var hd=Q(EP(cx,cy-46,10,7));LY(s,sol,hd,0);s.push(Q(arc(cx-6,cy-48,3,3,0,TAU)));s.push(Q(arc(cx+6,cy-48,3,3,0,TAU)));
  s.push(Q([[cx-5,cy-52],[cx-10,cy-60],[cx-14,cy-62]]));s.push(Q([[cx+5,cy-52],[cx+10,cy-60],[cx+14,cy-62]]));
  // legs out to the sides
  [-1,1].forEach(function(i){[[-28,-12],[-2,-4],[24,8]].forEach(function(q,j){var p=[cx+i*16,cy+q[0]],k=[cx+i*32,cy+q[0]+q[1]-6],tp=[cx+i*40,cy+q[0]+q[1]+6];var L=Q([p,k,tp]);limb(s,sol,L,2,1.3,0,0);});});
  // pronotum and long elytra with ridges and pits
  var pr=Q(blob([[cx-16,cy-40],[cx+16,cy-40],[cx+20,cy-28],[cx-20,cy-28]],4));LY(s,sol,pr,1.4,0);
  var el=Q(blob([[cx-20,cy-26],[cx+20,cy-26],[cx+22,cy+10],[cx+12,cy+44],[cx,cy+52],[cx-12,cy+44],[cx-22,cy+10]],6));LY(s,sol,el,0);
  s.push(Q([[cx,cy-26],[cx,cy+52]]));var rg=[],d=1;[-16,-11,-6,6,11,16].forEach(function(x){if(d>0)rg.push([cx+x,cy-24],[cx+x*0.7,cy+44]);else rg.push([cx+x*0.7,cy+44],[cx+x,cy-24]);d=-d;});clipIn(s,[Q(rg)],el);
  clipIn(s,hatch(el,2.6,a*57+60),el,[Q(blob([[cx-12,cy-22],[cx-4,cy-22],[cx-4,cy+30],[cx-10,cy+20]],3))]);
  // pine bark: deep plates and fissures, a resin bead touching a crack
  var plates=[];for(var row=0;row<6;row++){var y0=4+row*34+RR(R,-4,4);var x=4;var pl=[];while(x<296){var w=RR(R,30,52);pl.push([[x,y0],[x+w,y0+RR(R,-3,3)]]);plates.push([[x+w,y0],[x+w+RR(R,-4,4),y0+34]]);x+=w;}A(plates,pl);}
  behind(s,plates,sol);behind(s,hatch(RP(4,4,296,196),RR(R,5,6),90+RR(R,-8,8)),sol);
  var rb=[cx+60,cy+40];s.push(blob([[rb[0]-4,rb[1]],[rb[0],rb[1]-6],[rb[0]+4,rb[1]],[rb[0],rb[1]+5]],3));
  return s;});

S('Pipefish in the eelgrass',['Straight as a Blade','Cousin of the Seahorse','Swaying with the Grass','Snout Down','Green Meadow Underwater'],function(R){
  var s=[],sol=[],f=sgn(R),bed=RR(R,170,176);
  // two pipefish, slender ringed bodies held upright among blades
  [[RR(R,110,130),RR(R,34,42),1.45],[RR(R,200,220),RR(R,60,70),1.1]].forEach(function(q){var x=q[0],top=q[1],k=q[2],L=92*k;
    var sp=curve([[x,top],[x+4*k,top+L*0.3],[x-3*k,top+L*0.65],[x+2*k,top+L]],8);var T=tube(sp,function(u){return (u<0.1?2.2+u*30:u>0.75?4.5*(1-(u-0.75)*3.4):5)*k;});
    var snout=[[x-1.2*k,top],[x+f*2*k,top-16*k],[x+1.2*k,top]];var hd=EP(x+f*1,top+2*k,4.5*k,6*k);LY(s,sol,snout,0);LY(s,sol,hd,0);eye(s,x+f*1.5*k,top+1*k,1.4*k);
    LY(s,sol,T.P,0);var rings=[];for(var i=3;i<T.L.length-2;i+=2)rings.push(i%4===3?[T.L[i],T.R[i]]:[T.R[i],T.L[i]]);var z=[];rings.forEach(function(r){A(z,r);});s.push(z);
    var tf=T.P[Math.floor(T.P.length/2)];s.push(fan(tf,arc(tf[0],tf[1]+6*k,6*k,4*k,0,PI),3,0.9));
    var df=[T.R[Math.floor(T.R.length*0.4)],T.R[Math.floor(T.R.length*0.55)]];s.push(fan(lerp(df[0],df[1],0.5),[df[0],[df[0][0]+f*6*k,df[0][1]+2],[df[1][0]+f*6*k,df[1][1]]],1,0.9));});
  // eelgrass blades rising from the bed, some in front
  var blades=[];for(var i=0;i<RI(R,10,12);i++){var x0=RR(R,8,292),h=RR(R,70,150),lean=RR(R,-30,30);var c=curve([[x0,bed],[x0+lean*0.2,bed-h*0.4],[x0+lean*0.6,bed-h*0.75],[x0+lean,bed-h]],6);var B=tube(c,function(u){return 2.4*(1-u*0.6);});blades.push(B.P);}
  blades.forEach(function(B,i){if(i%3===0)LY(s,sol,B,0);});behind(s,blades.filter(function(B,i){return i%3!==0;}).map(function(B){return poly(B);}),sol);
  underwater(s,R,sol,bed);return s;});

S('Coconut crab on a palm trunk',['Robber Crab Climbing','Biggest Crab on Land','Claws on the Bark','Atoll Night','Up for Coconuts'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),tx=RR(R,140,160),gy=RR(R,180,186);
  // crab on the trunk, climbing: big claws, banded legs, rounded abdomen
  var cc=[tx,RR(R,100,112)];
  [-1,1].forEach(function(i){var b=[cc[0]+i*10,cc[1]-14],c1=[b[0]+i*14,b[1]-16],tip=[c1[0]+i*4,c1[1]-18];limb(s,sol,[b,c1],4,4.5,0,0);
    var cl=blob([[c1[0]-i*3,c1[1]+2],[c1[0]+i*6,c1[1]-3],[tip[0]+i*2,tip[1]],[tip[0]-i*3,tip[1]+5]],4);LY(s,sol,cl,1.6,i*40);s.push([[tip[0]-i*1,tip[1]+2],[c1[0],c1[1]-6]]);});
  s.push(circle(cc[0]-4,cc[1]-22,1.5));s.push(circle(cc[0]+4,cc[1]-22,1.5));s.push([[cc[0]-3,cc[1]-20],[cc[0]-10,cc[1]-36]]);s.push([[cc[0]+3,cc[1]-20],[cc[0]+10,cc[1]-36]]);
  [[-1,-4],[-1,6],[-1,14],[1,-4],[1,6],[1,14]].forEach(function(q){var b=[cc[0]+q[0]*12,cc[1]+q[1]],k=[b[0]+q[0]*20,b[1]-6+q[1]*0.4],tp=[k[0]+q[0]*6,k[1]+14];var L=limb(s,sol,[b,k,tp],3,1.6,0,0);
    s.push([lerp(b,k,0.45),[lerp(b,k,0.45)[0],lerp(b,k,0.45)[1]+3]]);});
  var cara=blob([[cc[0]-14,cc[1]-18],[cc[0]+14,cc[1]-18],[cc[0]+16,cc[1]+8],[cc[0]-16,cc[1]+8]],5);LY(s,sol,cara,0);s.push(arc(cc[0],cc[1]-6,10,6,PI,TAU));
  var ab=EP(cc[0],cc[1]+20,13,15);LY(s,sol,ab,0);clipIn(s,[zz(cc[0]-16,cc[0]+16,cc[1]+6,cc[1]+36,3.4)],ab);
  // leaning palm trunk with ring scars, crown of fronds, coconuts
  var top=[tx+f*RR(R,30,44),RR(R,22,30)];var sp=curve([[tx-f*10,gy],[tx-f*2,gy-60],[tx+f*10,100],[top[0],top[1]+10]],8);var T=tube(sp,function(u){return 13-4*u;});LY(s,sol,T.P,0);
  var rr=[];for(var i=2;i<T.L.length-1;i+=2)rr.push(i%4?[T.L[i],T.R[i]]:[T.R[i],T.L[i]]);var z=[];rr.forEach(function(r){A(z,quad(r[0],[(r[0][0]+r[1][0])/2,(r[0][1]+r[1][1])/2+3],r[1],6));});clipIn(s,[z],T.P,sol.slice(0,-1));
  
  for(var k=0;k<7;k++){var a=-PI+k*PI/6+RR(R,-0.1,0.1),L=RR(R,50,70),e=[top[0]+L*Math.cos(a),top[1]+L*Math.sin(a)*0.5+Math.abs(Math.cos(a))*24];var mid=[(top[0]+e[0])/2,Math.min(top[1],e[1])-10];
    var fr=quad([top[0],top[1]+6],mid,e,14);s.push(fr);var lv=[],d=1;for(var j=2;j<fr.length;j+=2){var p=fr[j];lv.push(p,[p[0]+d*3,p[1]+8],p);d=-d;}s.push(lv);}
  dunesBG(s,R,bg,sol,gy);return s;});

S('Cowrie shells on wet sand',['Porcelain at Low Tide','Toothed Smiles','Spotted and Glossy','Beachcomber\'s Find','Three Cowries'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,72,80);
  // three cowries: one turned over to show the toothed slit
  var cs=[[RR(R,90,110),RR(R,128,138),34,22,0],[RR(R,180,200),RR(R,140,150),28,18,1],[RR(R,140,160),RR(R,100,108),22,14,0]];
  cs.forEach(function(c){var x=c[0],y=c[1],rx=c[2],ry=c[3],a=RR(R,-0.4,0.4);var P=rot(EP(x,y,rx,ry),x,y,a);LY(s,sol,P,0);
    if(c[4]){var sl=rot([[x-rx*0.9,y],[x+rx*0.9,y]],x,y,a);s.push(sl);var t=[];for(var i=-7;i<=7;i++){var px=x+i*rx*0.11;t.push([px,y-2],[px,y+2],[px+rx*0.055,y]);}s.push(rot(t,x,y,a));
      clipIn(s,hatch(P,2,a*57+80),P,[rot(EP(x,y,rx*0.9,ry*0.3),x,y,a)]);}
    else{var dp=[];for(var k=0;k<12;k++){var u=RR(R,-0.7,0.7),v=RR(R,-0.6,0.6);dp.push(rot([[x+u*rx-1,y+v*ry],[x+u*rx+1.5,y+v*ry-1],[x+u*rx+1,y+v*ry+1.2]],x,y,a));}A(s,dp);
      s.push(rot(arc(x,y,rx*0.8,ry*0.6,PI*1.1,PI*1.9),x,y,a));H(s,rot(arc(x,y+ry*0.2,rx,ry*0.8,0.2,PI-0.2),x,y,a),1.6,a*57);}});
  // a scallop fragment, seaweed strand, sandpiper footprints
  var sw=curve([[20,170],[60,160],[90,176],[130,168],[150,180]],6);s.push(sw);for(var i=2;i<sw.length-2;i+=4){var p=sw[i];s.push(lens(p,[p[0]+RR(R,-6,6),p[1]-RR(R,8,12)],2));}
  for(var j=0;j<5;j++){var fx=230+j*12,fy=176-j*8;s.push([[fx,fy],[fx+4,fy-4],[fx,fy],[fx+5,fy],[fx,fy],[fx+3,fy+4]]);}
  // wet sand with ripples, the sea edge and foam line above
  var bgS=[];bgS.push([[4,gy],[296,gy]]);bgS.push(wave(4,296,gy+8,2,30,0));bgS.push([[4,gy]].concat(waterS(R,4,296,gy+18,194,RR(R,6,7),1.2)));
  bgS.push([[4,gy]].concat(waterS(R,4,296,10,gy-4,RR(R,5,6),1.6)));behind(s,bgS,sol);return s;});

S('Bottlebrush in bloom',['Red Brushes, Honeyeater Hour','Stamens in Rows','Callistemon Hedge','Spring in the Scrub','Nectar Season'],function(R){
  var s=[],sol=[],f=sgn(R);
  // three brush flower spikes on arching stems, needle leaves beyond the flowers
  var heads=[[RR(R,90,110),RR(R,60,70),-0.4],[RR(R,150,170),RR(R,40,50),0.05],[RR(R,210,230),RR(R,70,80),0.45]];
  heads.forEach(function(h){var c=[h[0],h[1]],a=h[2]+PI/2,L=56,dx=Math.cos(a),dy=Math.sin(a);var b0=c,b1=[c[0]+dx*L,c[1]+dy*L];
    var st=[],d=1,n=22;for(var i=0;i<=n;i++){var p=lerp(b0,b1,i/n),w=12*(1-Math.abs(i/n-0.5)*0.5);st.push([p[0]-dy*w*d,p[1]+dx*w*d],p);d=-d;}s.push(st);s.push([b0,b1]);
    
    var stem=curve([b1,[b1[0]+dx*20,b1[1]+dy*30],[150+(h[0]-150)*0.3,170]],8);LS(s,sol,stem);
    var bp=lerp(b0,b1,0.2),lp=[bp[0]+(h[2]>0?18:-18),bp[1]+6];});
  // woody branch, more leaves, a honeyeater on a twig
  var br=curve([[150,196],[150,170],[130,150],[110,120]],6);s.push(br);s.push(curve([[150,170],[180,150],[214,130]],6));
  for(var j=0;j<10;j++){var p=[RR(R,60,250),RR(R,120,180)],q=[p[0]+RR(R,-20,20),p[1]+RR(R,-14,10)];leafB(s,sol,p,q,2.8);}
  var hb=[RR(R,240,262),RR(R,130,140)];var bird=EP(hb[0],hb[1]-6,9,6);LY(s,sol,bird,1.4,30);LY(s,sol,EP(hb[0]-8,hb[1]-12,4.5,4.5),0);s.push([[hb[0]-12,hb[1]-13],[hb[0]-22,hb[1]-8]]);s.push([[hb[0]+8,hb[1]-6],[hb[0]+20,hb[1]+2]]);
  s.push(curve([[hb[0]-20,hb[1]+2],[hb[0],hb[1]],[hb[0]+20,hb[1]+6],[214,130]],5));
  var bg=[];bg.push(tufts(4,296,188,5,R));gnd(bg,R,188);behind(s,bg,sol);return sky(s,R,185,sol);});

S('Passionflower on a fence',['Crown of Filaments','Clock Flower','Tendrils on the Rail','Purple Corona','Summer Vine'],function(R){
  var s=[],sol=[],f=sgn(R),fc=[RR(R,130,160),RR(R,86,96)],r=RR(R,34,40);
  // stigmas and stamens at the centre
  for(var k=0;k<3;k++){var a=-PI/2+(k-1)*0.7,e=[fc[0]+16*Math.cos(a),fc[1]-6+16*Math.sin(a)];s.push([[fc[0],fc[1]-6],e]);LY(s,sol,EP(e[0],e[1],2.6,2),0);}
  for(var m=0;m<5;m++){var a2=m*TAU/5+0.3,e2=[fc[0]+12*Math.cos(a2),fc[1]+12*Math.sin(a2)];s.push([[fc[0],fc[1]],e2]);LY(s,sol,lens([e2[0]-3,e2[1]],[e2[0]+3,e2[1]],1.6),0);}
  LY(s,sol,EP(fc[0],fc[1],5,5),0);
  // corona: a ring of fine filaments, banded
  var fil=[];for(var i=0;i<60;i++){var a3=i/60*TAU,r0=7,r1=r*0.78*(i%2?1:0.92);fil.push([fc[0]+r0*Math.cos(a3),fc[1]+r0*Math.sin(a3)],[fc[0]+r1*Math.cos(a3+0.05),fc[1]+r1*Math.sin(a3+0.05)]);}fil.push(fil[0]);s.push(fil);
  s.push(circle(fc[0],fc[1],r*0.42));
  // ten petals and sepals
  var pet=[];for(var j=0;j<10;j++){var a4=j/10*TAU+0.15,p0=[fc[0]+r*0.3*Math.cos(a4),fc[1]+r*0.3*Math.sin(a4)],p1=[fc[0]+r*Math.cos(a4),fc[1]+r*Math.sin(a4)];var L=lens(p0,p1,r*0.17);LY(s,sol,L,0);s.push([lerp(p0,p1,0.5),p1]);}
  // vine: stem along the fence rail, three-lobed leaves, curled tendrils, a bud
  var rail=RR(R,140,146);var vine=curve([[4,rail-6],[60,rail-10],[fc[0],fc[1]+r+6],[220,rail-8],[296,rail-14]],8);s.push(vine);
  [40,90,210,260].forEach(function(x,i){var y=interpY(vine,x),c=[x+RR(R,-6,6),y-22];var L3=[];[-0.7,0,0.7].forEach(function(a){L3.push(lens([x,y],[c[0]+Math.sin(a)*16,c[1]-Math.cos(a)*10+8],5));});L3.forEach(function(P){LY(s,sol,P,0);});s.push([[x,y],c]);});
  [70,240].forEach(function(x){var y=interpY(vine,x);s.push(spiral(x+8,y+12,8,1,2.2,PI));s.push([[x,y],[x+8,y+4]]);});
  var bud=[RR(R,230,250),RR(R,80,96)];s.push(curve([[220,interpY(vine,220)],[bud[0]-4,bud[1]+20],bud],5));LY(s,sol,lens([bud[0],bud[1]+4],[bud[0],bud[1]-14],5),1.3,0);
  // picket fence with rails, garden behind
  var fn=[];fn.push([[4,rail],[296,rail]]);fn.push([[4,rail+30],[296,rail+30]]);for(var x=12;x<296;x+=22){fn.push([[x,196],[x,rail-26],[x+6,rail-34],[x+12,rail-26],[x+12,196]]);}behind(s,fn,sol);
  var fs=[];for(var x2=12;x2<296;x2+=22)fs.push(RP(x2,rail-28,x2+12,196));var bg=[];gnd(bg,R,184);behind(s,bg,sol.concat(fs));return sky(s,R,182,sol.concat(fs));});

S('Cotton plant with open bolls',['White in the Field','Bolls Burst Open','Before the Pickers','Soft on the Stalk','Late Summer Rows'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),cx=RR(R,140,160);
  // three bolls, each a fluffy four-lobed puff in its spiky brown bract
  var bolls=[[cx-RR(R,40,50),RR(R,80,90),20],[cx+RR(R,10,20),RR(R,50,60),23],[cx+RR(R,50,60),RR(R,100,110),18]];
  bolls.forEach(function(b){var x=b[0],y=b[1],r=b[2];for(var k=0;k<4;k++){var a=-PI/2+(k-1.5)*0.75,c=[x+r*0.5*Math.cos(a),y+r*0.45*Math.sin(a)];var P=scallop(c[0],c[1],r*0.5,r*0.45,7,0.12);P.pop();LY(s,sol,P,0);s.push(arc(c[0],c[1]+r*0.1,r*0.28,r*0.2,PI*1.1,PI*1.8));}
    var br=[];for(var j=0;j<5;j++){var a2=PI*0.15+j*PI*0.175,p=[x+r*0.9*Math.cos(a2),y+r*0.55+r*0.35*Math.sin(a2)];br.push(p,[x+r*1.15*Math.cos(a2+0.12),y+r*0.6+r*0.6*Math.sin(a2+0.12)]);}var BR=[[x-r*0.95,y+r*0.35]].concat(br).concat([[x+r*0.95,y+r*0.35]]);LY(s,sol,BR,1.3,60);});
  // branching stem from the ground to each boll, lobed leaves
  bolls.forEach(function(b,i){var base=[cx+(i-1)*6,gy];s.push(curve([base,[base[0]+(b[0]-base[0])*0.3,gy-40],[b[0],b[1]+b[2]*1.2]],6));});
  [[cx-60,140],[cx+70,150],[cx-10,120],[cx+30,160]].forEach(function(p){var L=[];var c=[p[0],p[1]];for(var k=0;k<3;k++){var a=-PI/2+(k-1)*0.8;var P=lens(c,[c[0]+20*Math.cos(a),c[1]+16*Math.sin(a)],6);LY(s,sol,P,0);}s.push([c,[cx,gy-20]]);});
  // more plants in rows behind, field to the horizon
  for(var r2=0;r2<RI(R,8,11);r2++){var x2=RR(R,8,292),y2=gy-RR(R,20,36);bg.push(scallop(x2,y2,RR(R,6,9),RR(R,4,6),6,0.2));bg.push([[x2,y2+5],[x2,gy-14]]);}
  furrows(bg,R,gy-14,18,RR(R,120,180));return fin(s,R,bg,sol,gy-17);});

S('Kapok tree buttress',['Roots Like Walls','Giant of the Rainforest','Fins of the Ceiba','Sitting in the Buttress','Cathedral Trunk'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,180,186),cx=RR(R,140,160);
  // the great trunk with plank buttress roots spreading out
  var tw=RR(R,22,26);var trunk=[[cx-tw,4],[cx+tw,4],[cx+tw+4,gy-70],[cx+tw+10,gy],[cx-tw-10,gy],[cx-tw-4,gy-70]];
  var fins=[[-1,RR(R,90,110),gy-110],[1,RR(R,100,120),gy-120],[-1,RR(R,40,60),gy-80],[1,RR(R,40,60),gy-76]];
  fins.forEach(function(q,i){var x0=cx+q[0]*tw*0.6,x1=cx+q[0]*q[1],top=q[2],yb=gy-(i>1?-4:4);
    var P=[[x0,top]].concat(quad([x0,top],[x0+q[0]*10,yb-20],[x1,yb],12)).concat([[x0,yb]]);P=curve([[x0,top],[x0+q[0]*(q[1]*0.15),yb-36],[x0+q[0]*q[1]*0.6,yb-8],[x1,yb]],8).concat([[x0,yb]]);
    LY(s,sol,P,0);clipIn(s,[zz(Math.min(x0,x1),Math.max(x0,x1),top,yb,RR(R,3,4))],P);});
  LY(s,sol,trunk,0);clipIn(s,[zz(cx-tw-10,cx+tw+10,4,gy,4)],trunk,sol.slice(0,-1));
  // a person-sized hint of scale: a small fern clump and a tree frog on a fin
  var fx=cx+RR(R,60,80);s.push(fern([fx,gy],[fx+8,gy-20],[fx+20,gy-30],30));s.push(fern([cx-70,gy],[cx-80,gy-20],[cx-96,gy-26],28));
  // lianas hanging down, canopy leaves at the top
  [cx-60,cx+70].forEach(function(x){bg.push(curve([[x,4],[x+8,60],[x-6,120],[x+4,gy-30]],6));});
    forestBG(s,R,bg,sol,gy);return s;});

S('Fritillaries in a water meadow',['Snake\'s Head Chequers','Nodding Bells','April Flood Meadow','Checkered Lanterns','Purple and White'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174);
  // nodding chequered bells on thin stems, grass blades between
  var n=RI(R,6,8);for(var i=0;i<n;i++){var x=24+i*(252/(n-1))+RR(R,-8,8),top=RR(R,40,110),sz=RR(R,0.8,1.15)*(top<70?1.1:0.9);
    var hk=[x+RR(R,4,10)*sgn(R),top];s.push(quad([x,gy],[x-2,top+40],hk,10));
    var bx=hk[0],by=hk[1]+16*sz;var bell=[[bx-3*sz,hk[1]+2]].concat(curve([[bx-3*sz,hk[1]+2],[bx-10*sz,hk[1]+10*sz],[bx-11*sz,by],[bx-8*sz,by+8*sz]],5)).concat([[bx-4*sz,by+6*sz],[bx,by+9*sz],[bx+4*sz,by+6*sz],[bx+8*sz,by+8*sz]]).concat(curve([[bx+8*sz,by+8*sz],[bx+11*sz,by],[bx+10*sz,hk[1]+10*sz],[bx+3*sz,hk[1]+2]],5));
    LY(s,sol,bell,0);if(i%3!==1){clipIn(s,hatch(bell,2.4*sz,45).concat(hatch(bell,2.4*sz,-45)),bell);}else{s.push([[bx,hk[1]+3],[bx,by+8*sz]]);}
    s.push(quad([x,gy],[x+RR(R,-10,10),gy-30],[x+RR(R,-16,16),gy-RR(R,40,60)],8));}
  // meadow grass, a sheet of flood water and willows beyond
  bg.push(tufts(4,296,gy,8,R));var wy=gy-RR(R,30,40);bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,gy-6,RR(R,5,6),1));
  for(var w=0;w<RI(R,3,4);w++){var tx=RR(R,20,280);treeR(bg,R,tx,wy,RR(R,10,14),2.4);}
  gnd(bg,R,gy);behind(s,bg,sol);return sky(s,R,wy-1,sol);});

S('Oxbow lake from a bluff',['The River Changed Its Mind','Cut-Off Meander','Horseshoe Water','View from the Edge','Old Bend, New Lake'],function(R){
  var s=[],sol=[],f=sgn(R);
  // foreground bluff edge with a pine and grass
  var bl=[[4,150],[60,154],[110,166],[150,184],[170,196],[4,196]];if(f<0)bl=bl.map(function(p){return [300-p[0],p[1]];});LY(s,sol,bl,0);clipIn(s,hatch(bl,3.2,f*55),bl);
  var px=f>0?50:250;A(s,pine(px,156,1.3));s.push(tufts(f>0?8:150,f>0?150:292,f>0?154:154,4,R));
  // the river meandering across the plain, the cut-off horseshoe lake beside it
  var hz=RR(R,58,66);var riv=[[4,150],[60,130],[120,140],[160,120],[200,110],[240,96],[296,90]];var rc=curve(riv.map(function(p){return [p[0],p[1]];}),8);
  var w0=7;var up=rc.map(function(p,i){var t=i/(rc.length-1);return [p[0],p[1]-w0*(1-t*0.6)];}),dn=rc.map(function(p,i){var t=i/(rc.length-1);return [p[0],p[1]+w0*(1-t*0.6)];});
  var rivP=up.concat(dn.slice().reverse());LY(s,sol,rivP,0);clipIn(s,[rows(4,296,80,160,2.6)],rivP);
  var oc=[RR(R,130,170),RR(R,82,90)];var ob=[];for(var i=0;i<=30;i++){var a=PI*0.15+i/30*PI*1.7;ob.push([oc[0]+30*Math.cos(a),oc[1]+14*Math.sin(a)]);}
  var ox=tube(ob,function(){return 4;});LY(s,sol,ox.P,0);clipIn(s,[rows(4,296,60,110,2.4)],ox.P);
  // trees along the banks, fields with hedges, hills on the horizon
  for(var k=0;k<14;k++){var t2=RR(R,0.05,0.95),p=rc[Math.floor(t2*(rc.length-1))];var tx=p[0]+RR(R,-6,6),ty=p[1]-RR(R,8,12);var C=scallop(tx,ty,4,3,5,0.2);C.pop();LY(s,sol,C,1.2,40);s.push([[tx,ty+3],[tx,ty+6]]);}
  var bg=[];for(var h=0;h<6;h++){var y=hz+8+h*14;bg.push(wave(4,296,y,1.5,RR(R,60,90),R()*6));}for(var v=0;v<8;v++){var x=RR(R,10,290),y0=RR(R,hz+8,140);bg.push([[x,y0],[x+RR(R,-12,12),y0+16]]);}
  hills(bg,R,hz,RR(R,14,20),4);behind(s,bg,sol);return sky(s,R,hz-1,sol);});

S('Pingo on the tundra',['Ice Hill on the Flat','Frost Mound','Arctic Dome','Thaw Pond Below','Permafrost Rising'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,140,146),cx=RR(R,130,170);
  // the pingo: a broad conical mound, cracked summit crater, slumped flanks
  var w=RR(R,90,110),h=RR(R,62,74),top=gy-h;var P=[[cx-w,gy]].concat(curve([[cx-w,gy],[cx-w*0.5,gy-h*0.35],[cx-w*0.22,top+6],[cx-10,top]],8)).concat(curve([[cx+10,top],[cx+w*0.22,top+6],[cx+w*0.5,gy-h*0.35],[cx+w,gy]],8));
  LY(s,sol,P,0);s.push(arc(cx,top+2,12,4,0,TAU));s.push(arc(cx,top+2,8,2.4,0,PI));
  var cr=[[cx-3,top+5],[cx-6,top+16],[cx-2,top+26],[cx-8,top+40]];s.push(cr);s.push([[cx+6,top+5],[cx+10,top+18],[cx+7,top+30]]);
  clipIn(s,hatch(P,3.2,62),P,[RP(cx-w,top-4,cx-6,gy)]);clipIn(s,[tufts(cx-w,cx+w,gy-4,3,R)],P);
  // thaw ponds and polygon ground in front
  var pond=EP(cx+RR(R,-60,60),gy+22,RR(R,34,44),7);LY(s,sol,pond,0);clipIn(s,[rows(4,296,gy+10,gy+40,2.2)],pond);
  var pg=[];for(var y=gy+8;y<196;y+=12){pg.push([[4,y],[296,y]]);for(var x=4+RR(R,0,14);x<296;x+=RR(R,22,32))pg.push([[x,y],[x+RR(R,-4,4),y+12]]);}
  // caribou trail line and distant hills
  hills(bg,R,gy-1,RR(R,10,16),0);behind(s,pg,sol);behind(s,bg,sol);return sky(s,R,gy-2,sol);});

S('Tufa towers in a lake',['Spires from the Salt Lake','Limestone Chimneys','Mono Morning','Still Water, Strange Stone','Towers at the Shore'],function(R){
  var s=[],sol=[],wy=RR(R,138,146);
  // knobbly tufa towers standing in the water, with reflections
  var n=RI(R,4,6),xs=[];for(var i=0;i<n;i++)xs.push(20+i*(260/(n-1))+RR(R,-12,12));
  xs.sort(function(a,b){return Math.abs(a-150)-Math.abs(b-150);});
  xs.forEach(function(x,i){var h=RR(R,40,90)*(i===0?1.3:1),w=RR(R,12,24);var L=[],Rr=[];for(var k=0;k<=8;k++){var t=k/8,y=wy-h*t,ww=w*(1-t*0.55)*(0.85+0.3*Math.sin(k*1.7+x));L.push([x-ww+RR(R,-2,2),y]);Rr.push([x+ww+RR(R,-2,2),y]);}
    var top=[];for(var j=0;j<4;j++)top.push([x-w*0.4+j*w*0.27,wy-h-RR(R,2,8)]);var P=L.concat(top).concat(Rr.reverse());LY(s,sol,P,0);clipIn(s,hatch(P,RR(R,2.4,3),RR(R,60,75)),P);
    var kn=[];for(var m=0;m<4;m++){var yy=wy-h*RR(R,0.1,0.8);kn.push(arc(x+RR(R,-w*0.4,w*0.4),yy,RR(R,3,5),2.2,0,PI));}A(s,kn);
    var rf=[];for(var y2=wy+4;y2<Math.min(194,wy+h*0.6);y2+=3.2){var ww2=w*(1-(y2-wy)/(h*0.7))*0.9;rf.push([[x-ww2,y2],[x+ww2,y2]]);}var Z=[];rf.forEach(function(r,q){A(Z,q%2?r.reverse():r);});s.push(Z);});
  // shoreline, distant mountains, water
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,194,RR(R,6,7),0.8));peaks(bg,R,wy-2,RR(R,30,46),RI(R,4,5),2.6);behind(s,bg,sol);return sky(s,R,wy-3,sol);});

S('Shelf cloud over a beach',['Storm Front Arriving','The Wall Rolls In','Last Swimmers Leave','Arcus over the Shore','Sky Splitting'],function(R){
  var s=[],sol=[],wy=RR(R,128,134),by=RR(R,160,166);
  // the shelf cloud: a layered wedge with a flat, scalloped leading edge
  var cl=[[4,20],[296,14],[296,60],[250,72],[180,84],[110,92],[40,100],[4,104]];LY(s,sol,cl,0);
  var tiers=[];for(var k=0;k<4;k++){var yy=52+k*12;tiers.push(scallop(150,yy,150,6,14,0.1).filter(function(p){return p[1]>yy-2;}));}
  clipIn(s,tiers.map(function(t){return t.sort(function(a,b){return a[0]-b[0];});}),cl);
  clipIn(s,hatch(cl,2.4,-4),cl,[]);var ed=[];for(var x=4;x<=296;x+=8)ed.push([x,interpY(cl.slice(3).reverse(),x)+3],[x+4,interpY(cl.slice(3).reverse(),x)+8]);s.push(ed);
  // rain curtains under the far end, gust front ripples on the sea
  var rain=[];for(var x2=200;x2<290;x2+=6)rain.push([[x2,74],[x2-10,wy]]);behind(s,rain,sol);
  // beach: umbrella, a lifeguard tower, footprints
  var ux=RR(R,70,100);s.push([[ux,by+20],[ux+4,by-24]]);var um=arc(ux+4,by-24,22,10,PI,TAU);LY(s,sol,um.concat([[ux+26,by-24]]),0);s.push(fan([ux+4,by-34],um,4,0.95));
  var lx=RR(R,200,230);LY(s,sol,RP(lx-12,by-46,lx+12,by-30),1.4,90);s.push([[lx-14,by-46],[lx,by-54],[lx+14,by-46]]);
  [[-10,-30],[10,-30]].forEach(function(q){s.push([[lx+q[0],by-30],[lx+q[0]*1.4,by+6]]);});s.push([[lx-12,by-14],[lx+12,by-14]]);s.push([[lx-12,by-14],[lx+12,by-30]]);
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,by-4,RR(R,5,6),1.2));bg.push(wave(4,296,by,2,26,0));sand(bg,R,by+6,RR(R,6,7));behind(s,bg,sol);
  var sk=[];sk.push(rows(4,296,106,wy-2,RR(R,4,5)));behind(s,sk,sol);return s;});

S('Shot tower by a river',['Lead Rain Falling','Tall Round Tower','Dropping Shot','Waterside Landmark','Brick and Smoke'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,158,164),tx=RR(R,130,170);
  // tapering round brick tower with windows, a lantern gallery at the top
  var bw=RR(R,22,26),tw=bw*0.7,top=RR(R,24,32);var T=[[tx-bw,wy-6],[tx-tw,top+16],[tx+tw,top+16],[tx+bw,wy-6]];LY(s,sol,T,0);
  var gal=RP(tx-tw-6,top+10,tx+tw+6,top+16);LY(s,sol,gal,1.2,0);
  s.push(merlons(tx-tw-6,tx+tw+6,top+10,6,6));var fl=[[tx,top+4],[tx,top-14],[tx+10,top-11],[tx,top-8]];s.push(fl);
  var br=[];for(var y=top+20;y<wy-8;y+=5){var t=(y-top-16)/(wy-6-top-16),ww=tw+(bw-tw)*t;br.push([[tx-ww,y],[tx+ww,y]]);}var Z=[];br.forEach(function(r,i){A(Z,i%2?r.reverse():r);});clipIn(s,[Z],T,[]);
  for(var k=0;k<4;k++){var y2=top+34+k*26;s.push(archP(tx,y2+10,3,6));}
  clipIn(s,hatch(T,1.6,90),T.map(function(p,i){return p;}).length?[[tx+tw*0.4,top+16],[tx+tw,top+16],[tx+bw,wy-6],[tx+bw*0.45,wy-6]]:T);
  // works sheds alongside, a quay, river with a barge
  var sh=RP(tx+bw,wy-30,tx+bw+60,wy-6);LY(s,sol,sh,0);s.push([[tx+bw,wy-30],[tx+bw+30,wy-44],[tx+bw+60,wy-30]]);win(s,tx+bw+10,wy-24,10,10,1.2);win(s,tx+bw+40,wy-24,10,10,1.2);
  var sh2=RP(tx-bw-50,wy-24,tx-bw,wy-6);LY(s,sol,sh2,0);s.push(brickS(tx-bw-50,wy-24,tx-bw,wy-6,10,4.5));
  var q=RP(4,wy-6,296,wy);LY(s,sol,q,0);s.push(zz(4,296,wy-6,wy,8));
  var bx=RR(R,40,80);var barge=[[bx-30,wy+10],[bx+30,wy+10],[bx+24,wy+20],[bx-26,wy+20]];LY(s,sol,barge,1.4,0);s.push([[bx,wy+10],[bx,wy-20]]);s.push([[bx,wy-18],[bx+20,wy+8]]);
  bg.push(waterS(R,4,296,wy+4,195,RR(R,5.5,6.5),1.1));for(var h=0;h<RI(R,3,5);h++){var hx=RR(R,10,290),hh=RR(R,20,40);bg.push(RP(hx,wy-6-hh,hx+RR(R,16,30),wy-6));}
  behind(s,bg,sol);return sky(s,R,wy-7,sol);});

S('Beehive huts on an island',['Corbelled Stone Cells','Monks\' Rock','Drystone Domes','Sea All Around','Wind on the Terraces'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,150,156);
  // three corbelled stone domes on a grassy terrace, low doorways
  var huts=[[RR(R,100,120),RR(R,112,118),RR(R,30,34)],[RR(R,170,190),RR(R,106,112),RR(R,26,30)],[RR(R,230,250),RR(R,118,124),RR(R,20,24)]];
  huts.forEach(function(h){var x=h[0],b=h[1],r=h[2];var dome=[[x-r,b]].concat(curve([[x-r,b],[x-r*0.95,b-r*0.7],[x-r*0.45,b-r*1.25],[x,b-r*1.35],[x+r*0.45,b-r*1.25],[x+r*0.95,b-r*0.7],[x+r,b]],6));
    var door=[[x-5,b],[x-5,b-12],[x+5,b-12],[x+5,b]];LY(s,sol,door,1,90);LY(s,sol,dome,0);
    var cs=[];for(var k=1;k<8;k++){var y=b-k*r*0.17;var hw=Math.sqrt(Math.max(0,1-Math.pow((b-y)/(r*1.35),2)))*r;var row=[];for(var xx=x-hw;xx<x+hw;xx+=RR(R,5,8))row.push([xx,y],[xx,y-r*0.17*0.6],[xx,y]);row.push([x+hw,y]);if(k%2)row.reverse();A(cs,row);}clipIn(s,[cs],dome,[door]);});
  // the rocky island with terrace walls, the sea around
  var isl=[[4,wy]].concat(curve([[4,wy],[30,128],[80,118],[150,112],[230,116],[270,124],[296,wy]],8));isl.push([296,wy]);LY(s,sol,isl,RR(R,3.4,4),RR(R,15,30));
  wall(s,R,40,270,130,6,10);s.push(tufts(20,280,124,4,R));
  var cl=[[4,wy],[296,wy],[296,wy+16],[4,wy+16]];LY(s,sol,[[4,wy],[296,wy],[280,wy+14],[20,wy+14]],2.4,65);
  var mk=[RR(R,30,60),RR(R,150,170)];
  bg.push(waterS(R,4,296,wy+4,195,RR(R,5.5,6.5),1.2));var ix=RR(R,220,270);bg.push(peaksMini?[[ix-40,wy-2],[ix,wy-30],[ix+30,wy-2]]:[]);
  behind(s,bg,sol);return sky(s,R,wy-1,sol);});

// ---- batch 28 chunk C: places, vehicles, instruments, machines, food, toys, furniture ----
S('Hill fort ramparts',['Rings on the Hilltop','Iron Age Earthworks','Ditch and Bank','Sheep on the Ramparts','Wind Over the Fort'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,176,182);
  // concentric banks wrapped round the hill, each a ridge with a shaded ditch below
  var top=RR(R,60,70);for(var k=3;k>=0;k--){}
  var rings=[];for(var k2=0;k2<4;k2++){var w=60+k2*42,y=top+k2*20,P=[];for(var i=0;i<=40;i++){var a=PI+i/40*PI;P.push([cx+w*Math.cos(a)*1.05,y+10+8*Math.sin(a)+k2*2]);}rings.push(P);}
  var hill=[[4,gy]].concat(curve([[4,gy-6],[cx-150,gy-20],[cx-100,top+70],[cx-50,top+10],[cx,top],[cx+50,top+10],[cx+100,top+70],[cx+150,gy-20],[296,gy-6]],8)).concat([[296,gy]]);
  // sheep grazing on the slopes (in front)
  for(var sp=0;sp<RI(R,3,4);sp++){var sx=cx+RR(R,-110,110),sy=interpY(rings[Math.min(3,1+sp)],sx)+RR(R,6,12);sheep(s,sol,sx,sy,RR(R,5,6),sgn(R));}
  rings.forEach(function(P,k){var P2=P.map(function(p){return [p[0],p[1]+6];});var D=P.concat(P2.slice().reverse());clipIn(s,[P,P2].concat(hatch(D,1.8,90)),hill,sol.slice());});
  // gateway gap on the near rings, a path climbing to it
  s.push(curve([[cx+20,gy],[cx+30,gy-30],[cx+10,top+60],[cx,top+30]],6));s.push(curve([[cx+34,gy],[cx+42,gy-30],[cx+20,top+60],[cx+8,top+30]],6));
  LY(s,sol,hill,0);clipIn(s,hatch(hill,RR(R,7,8),RR(R,10,20)),hill,sol.slice(0,-1).concat(rings.map(function(P){return P.concat(P.slice().reverse().map(function(p){return [p[0],p[1]+6];}));})));
  bg.push(tufts(4,296,gy,4,R));gnd(bg,R,gy);hills(bg,R,gy-20,RR(R,20,30),0);behind(s,bg,sol);return sky(s,R,gy-22,sol);});

S('Chhatri pavilions on a lake',['Domes on the Water','Cenotaph Kiosks','Marble Umbrellas','Evening at the Ghat','Steps into the Lake'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,140,148);
  // a row of domed pavilions on a stepped platform at the water's edge
  var n=RI(R,3,4),w=RR(R,26,32),gap=(292-n*w*2)/(n+1);var plat=RR(R,118,124);
  for(var i=0;i<n;i++){var cx=4+gap*(i+1)+w*(2*i+1),hw=w*(i===Math.floor(n/2)?1.15:1),tt=plat-hw*1.3;
    var dome=onion(cx,tt,hw*1.5,hw*1.1);LY(s,sol,dome,0);s.push([[cx,tt-hw*1.1],[cx,tt-hw*1.1-8]]);s.push(circle(cx,tt-hw*1.1-9,1.6));
    var eave=[[cx-hw-4,tt+4],[cx-hw*0.8,tt],[cx+hw*0.8,tt],[cx+hw+4,tt+4]];LY(s,sol,eave,1.2,0);
    for(var c=0;c<4;c++){var x=cx-hw*0.8+c*hw*0.533;var col=RP(x-1.6,tt+4,x+1.6,plat);LY(s,sol,col,0);}
    for(var a=0;a<3;a++){var ax=cx-hw*0.8+a*hw*0.533+hw*0.267;s.push(arc(ax,tt+12,hw*0.267-1.6,8,PI,TAU));}
    clipIn(s,hatch(dome,2,60),dome,[]);}
  var pf=RP(4,plat,296,plat+8);LY(s,sol,pf,0);s.push(zz(4,296,plat,plat+8,10));
  var steps=[];for(var st=0;st<4;st++){var y=plat+8+st*((wy-plat-8)/4);steps.push([[4+st*6,y],[296-st*6,y]]);}A(s,steps);s.push([[4,plat+8],[4,wy]]);s.push([[296,plat+8],[296,wy]]);
  // reflections and water, low hills
  var rf=[];for(var y2=wy+5;y2<194;y2+=4)rf.push([[RR(R,20,60),y2],[RR(R,240,280),y2]]);var Z=[];rf.forEach(function(r,q){A(Z,q%2?r.reverse():r);});
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1));hills(bg,R,plat-2,RR(R,20,34),4);behind(s,bg,sol);return sky(s,R,plat-3,sol);});

S('Caravanserai gateway',['Rest for the Camels','Portal on the Silk Road','Arched and Tiled','Shade After the Desert','Gate at Dusk'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),cx=RR(R,140,160);
  // a camel resting in front of the gate
  var cmx=cx+sgn(R)*RR(R,70,90),f=cmx>cx?-1:1;
  var hump=blob([[cmx-26,gy-14],[cmx-18,gy-34],[cmx-4,gy-38],[cmx+12,gy-28],[cmx+22,gy-14]],5);LY(s,sol,hump.map(function(p){return [cmx+(p[0]-cmx)*f,p[1]];}),2,40);
  var neck=limb(s,sol,[[cmx+f*20,gy-18],[cmx+f*34,gy-30],[cmx+f*38,gy-42]],5,3.6,0,0);var hd=EP(cmx+f*42,gy-44,7,4.5);LY(s,sol,hd,0);
  s.push([[cmx-26,gy-4],[cmx+26,gy-4]]);
  // the great iwan: tall pointed arch in a rectangular frame, tiled bands, side walls with arcades
  var fw=RR(R,48,56),ft=RR(R,40,50);var frame=RP(cx-fw,ft,cx+fw,gy);var arch=gothic(cx,gy,fw*0.62,RR(R,46,54));
  var door=gothic(cx,gy,fw*0.3,RR(R,22,28));s.push(poly(door));H(s,door,1.6,90);
  LY(s,sol,frame,0);s.push(arch);clipIn(s,[rows(cx-fw,cx+fw,ft+4,gy,4)],arch,[door]);
  var band=RP(cx-fw,ft,cx+fw,ft+10);s.push(poly(band));var tl=[];for(var x=cx-fw;x<cx+fw;x+=8)tl.push([x,ft+10],[x+4,ft],[x+8,ft+10]);s.push(tl);
  clipIn(s,hatch(frame,4,45).concat(hatch(frame,4,-45)),frame,[arch,band]);
  [-1,1].forEach(function(i){var x0=i<0?4:cx+fw,x1=i<0?cx-fw:296,wt=gy-RR(R,62,70);var W=RP(x0,wt,x1,gy);LY(s,sol,W,0);s.push(merlons(x0,x1,wt,4,8));
    for(var x2=x0+14;x2<x1-10;x2+=26){var A2=archP(x2,gy-6,7,18);s.push(A2);H(s,A2,1.6,90);}s.push(brickS(x0,wt+4,x1,wt+26,12,5.5));
    var tw=[[i<0?x0+2:x1-20,wt-24],[i<0?x0+20:x1-2,wt-24],[i<0?x0+20:x1-2,gy],[i<0?x0+2:x1-20,gy]];});
  dunesBG(s,R,bg,sol,gy);return s;});

S('Bubble car at the kerb',['Front Door Opens Outward','Three Wheels and a Bubble','Parked Outside the Café','Microcar Morning','Egg on Wheels'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,166,170),cx=RR(R,140,160);
  // egg-shaped body, front-opening door with its handle and hinge, wraparound windows
  var body=blob([[cx+f*52,gy-20],[cx+f*44,gy-54],[cx+f*10,gy-76],[cx-f*30,gy-70],[cx-f*52,gy-40],[cx-f*50,gy-16],[cx,gy-12]],8);
  tyre(s,sol,cx+f*30,gy-10,10,1.4);tyre(s,sol,cx-f*34,gy-10,10,1.4);
  var door=blob([[cx+f*50,gy-22],[cx+f*44,gy-50],[cx+f*30,gy-56],[cx+f*30,gy-18]],5);
  LY(s,sol,body,0);s.push(poly(door));s.push([[cx+f*46,gy-36],[cx+f*40,gy-36]]);
  var win=blob([[cx+f*40,gy-50],[cx+f*12,gy-70],[cx-f*26,gy-64],[cx-f*40,gy-46],[cx+f*20,gy-44]],6);s.push(poly(win));clipIn(s,hatch(win,3,f*-40),win);
  s.push([[cx-f*6,gy-68],[cx-f*4,gy-44]]);var stripe=wave(cx-50,cx+50,gy-28,0,100,0);clipIn(s,[stripe],body);
  clipIn(s,hatch(body,2,f*70),body,[blob([[cx-f*52,gy-40],[cx-f*30,gy-70],[cx,gy-74],[cx+f*40,gy-50],[cx+f*50,gy-22],[cx,gy-30]],5),door]);
  s.push(circle(cx+f*50,gy-30,3));s.push([[cx+f*48,gy-14],[cx+f*58,gy-14]]);
  // kerb, pavement, shopfront with an awning
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push([[4,gy-4],[296,gy-4]]);var p=[],d=1;for(var y=gy+6;y<196;y+=RR(R,6,8)){if(d>0)p.push([4,y],[296,y]);else p.push([296,y],[4,y]);d=-d;}bg.push(p);
  bg.push(zz(4,296,gy-24,gy-4,RR(R,14,18)));var sf=RP(20,30,280,gy-24);bg.push(poly(sf));var w1=RP(40,60,140,gy-30),w2=RP(170,60,260,gy-30);bg.push(poly(w1));bg.push(poly(w2));clipIn(bg,[brickS(4,4,296,gy-24,14,6)],RP(4,4,296,gy-24),[w1,w2]);A(bg,hatch(w1,RR(R,7,9),35));A(bg,hatch(w2,RR(R,7,9),35));
  var aw=[];for(var x=20;x<280;x+=14)aw.push([x,44],[x+7,52],[x+14,44]);bg.push(aw);bg.push([[20,44],[280,44]]);A(bg,hatch(RP(20,30,280,44),2.4,90));
  behind(s,bg,sol);return s;});

S('Steam tram in a street',['Boxed-In Locomotive','Trailer Behind','Rails in the Cobbles','Hissing Down the High Street','Smoke over the Shops'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,160,166),cx=RR(R,130,170);
  // the boxed steam engine car in front, trailer car behind
  var ex=cx+f*50;var eng=RP(ex-34,gy-54,ex+34,gy-10);[[ex-20,gy-6],[ex+20,gy-6]].forEach(function(w){wheel(s,w[0],w[1],7,6,0);sol.push(EP(w[0],w[1],7,7));});
  LY(s,sol,eng,0);s.push(rows(ex-34,ex+34,gy-30,gy-10,4));for(var k=0;k<3;k++)win(s,ex-28+k*20,gy-50,14,14,0);
  var rf=[[ex-38,gy-54],[ex-30,gy-62],[ex+30,gy-62],[ex+38,gy-54]];LY(s,sol,rf,1.4,0);
  var ch=RP(ex-4,gy-80,ex+4,gy-62);LY(s,sol,ch,1,90);s.push(spiral(ex,gy-92,2,9,1.6,0));s.push(spiral(ex-f*16,gy-104,2,7,1.4,1));
  var tx=cx-f*44;var tr=RP(tx-46,gy-66,tx+46,gy-12);[[tx-28,gy-6],[tx+28,gy-6]].forEach(function(w){wheel(s,w[0],w[1],7,6,0);sol.push(EP(w[0],w[1],7,7));});
  LY(s,sol,tr,0);for(var j=0;j<5;j++)win(s,tx-42+j*17.5,gy-58,13,18,0);s.push(rows(tx-46,tx+46,gy-32,gy-12,5));
  var tr2=[[tx-50,gy-66],[tx-46,gy-74],[tx+46,gy-74],[tx+50,gy-66]];LY(s,sol,tr2,0);s.push(comb(tx-40,tx+40,gy-74,6,8));
  s.push([[tx+46,gy-16],[ex-34,gy-16]]);
  // rails set in cobbles, shop fronts behind
  var rl=[[[4,gy],[296,gy]],[[4,gy+8],[296,gy+8]]];A(s,rl);streetBG(s,R,gy,sol);return s;});

S('Road train on the highway',['Three Trailers Long','Outback Haul','Red Dust Behind','Bull Bar Forward','Long Straight Road'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),gy=RR(R,150,156);
  // prime mover with bull bar and twin stacks, then three trailers stretching back
  var cx=f>0?236:64,cab=[[cx-f*24,gy-8],[cx-f*24,gy-50],[cx+f*6,gy-50],[cx+f*14,gy-30],[cx+f*30,gy-28],[cx+f*32,gy-8]];
  tyre(s,sol,cx+f*20,gy-6,7,1.2);tyre(s,sol,cx-f*12,gy-6,7,1.2);
  var bb=RP(Math.min(cx+f*32,cx+f*38),gy-26,Math.max(cx+f*32,cx+f*38),gy-6);LY(s,sol,bb,1.2,0);
  LY(s,sol,cab,0);var cw=[[cx+f*2,gy-46],[cx+f*10,gy-30],[cx-f*6,gy-30],[cx-f*6,gy-46]];s.push(poly(cw));H(s,cw,1.6,f*45);
  [0,6].forEach(function(o){var st=RP(cx-f*(22+o)-1.5,gy-66,cx-f*(22+o)+1.5,gy-50);LY(s,sol,st,0);});
  var x=cx-f*26;for(var t=0;t<3;t++){var L=RR(R,56,62),tp=RP(Math.min(x,x-f*L),gy-44,Math.max(x,x-f*L),gy-12);
    [0.15,0.3,0.78].forEach(function(u){var wx=x-f*L*u;s.push(circle(wx,gy-6,6));s.push(circle(wx,gy-6,2));sol.push(EP(wx,gy-6,6,6));});LY(s,sol,tp,0);clipIn(s,[zz(Math.min(x,x-f*L),Math.max(x,x-f*L),gy-44,gy-12,4)],tp);
    s.push([[x-f*L,gy-14],[x-f*(L+6),gy-14]]);x-=f*(L+6);}
  // dust cloud trailing the last trailer
  var dx=x;var dust=scallop(dx-f*10,gy-16,22,12,8,0.15);dust.pop();LY(s,sol,dust,0);
  // the straight road to a vanishing point, spinifex and a lone gum
  var vx=f>0?40:260;bg.push([[4,gy],[296,gy]]);bg.push([[vx-6,gy-26],[4,196]]);bg.push([[vx+6,gy-26],[296,196]]);bg.push(tufts(4,296,gy-24,3,R));
  var tree=f>0?RR(R,40,60):RR(R,240,260);treeR(bg,R,tree,gy-24,RR(R,8,11),2.2);furrows(bg,R,gy-24,14,vx);return fin(s,R,bg,sol,gy-26);});

S('Duck boat on a river',['Wheels on Water','Amphibious Tour','Splashdown','From Street to River','Bow Wave'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),wy=RR(R,138,144),cx=RR(R,140,160);
  // boat hull with wheels half under water, canopy on posts, passengers' heads
  var hull=[[cx-f*70,wy-26],[cx+f*56,wy-26],[cx+f*76,wy-12],[cx+f*60,wy+8],[cx-f*66,wy+8],[cx-f*74,wy-10]];
  var w1=EP(cx+f*36,wy+4,12,12),w2=EP(cx-f*40,wy+4,12,12);
  LY(s,sol,hull,0);clipIn(s,[rows(cx-90,cx+90,wy-6,wy+8,3)],hull);s.push([[cx-f*70,wy-18],[cx+f*66,wy-18]]);
  [w1,w2].forEach(function(W){var c=W[0];s.push(arc(W.reduce(function(a,p){return a+p[0];},0)/W.length,wy+4,12,12,PI,TAU));});
  var can=[[cx-f*64,wy-66],[cx+f*40,wy-66],[cx+f*46,wy-60],[cx-f*70,wy-60]];LY(s,sol,can,1.4,0);s.push(scallopRows(cx-66,cx+42,wy-60,wy-58,8,3));
  for(var k=0;k<5;k++){var px=cx-f*60+f*k*24;s.push([[px,wy-60],[px,wy-26]]);}
  for(var h=0;h<5;h++){var hx=cx-f*50+f*h*20;s.push(circle(hx,wy-34,4));s.push(arc(hx,wy-26,6,4,PI,TAU));}
  var wind=[[cx+f*44,wy-26],[cx+f*54,wy-46],[cx+f*40,wy-46]];s.push(wind);s.push(circle(cx+f*70,wy-18,2.4));
  // bow wave, river, far bank with trees and a city
  var bw=[];for(var j=0;j<4;j++){bw.push(arc(cx+f*(80+j*6),wy+2,6,4,PI,TAU));}A(s,bw);
  bg.push([[4,wy-24],[296,wy-24]]);bg.push(waterS(R,4,296,wy-20,195,RR(R,5,6),1.1));for(var t=0;t<RI(R,4,6);t++)treeR(bg,R,RR(R,10,290),wy-24,RR(R,7,10),2.2);
  for(var b=0;b<6;b++){var bx=RR(R,10,280),bh=RR(R,20,50);bg.push(RP(bx,wy-24-bh,bx+RR(R,14,24),wy-24));}
  behind(s,bg,sol);return sky(s,R,wy-25,sol);});

S('Celesta in a music room',['Bells in a Cabinet','Sugar Plum Keys','Hammers on Steel Plates','Glass-Clear Notes','Little Upright'],function(R){
  var s=[],sol=[],fy=RR(R,176,180),cx=RR(R,140,160);
  // small upright cabinet on legs, keyboard, music stand with a score, pedal
  var w=RR(R,62,70),top=RR(R,62,70),ky=top+46;
  var stand=[[cx-26,top+6],[cx+26,top+6],[cx+24,top+28],[cx-24,top+28]];LY(s,sol,stand,0);s.push(rows(cx-20,cx+20,top+10,top+24,3));
  var keys=RP(cx-w+6,ky,cx+w-6,ky+10);LY(s,sol,keys,0);var kz=[];for(var x=cx-w+10;x<cx+w-6;x+=6)kz.push([x,ky],[x,ky+10],[x,ky]);s.push(kz);
  for(var b=0;b<16;b++){var bx=cx-w+12+b*7.3;if(b%7===2||b%7===6)continue;var B=RP(bx-1.4,ky,bx+1.4,ky+6);LY(s,sol,B,0.7,90);}
  var cab=RP(cx-w,top,cx+w,ky);LY(s,sol,cab,0);clipIn(s,[zz(cx-w,cx+w,top,ky,5)],cab,[]);
  var low=RP(cx-w,ky+10,cx+w,ky+44);LY(s,sol,low,0);s.push(rect(cx-w+8,ky+16,cx-4,ky+38));s.push(rect(cx+4,ky+16,cx+w-8,ky+38));
  [cx-w+4,cx+w-4].forEach(function(x){var L=turned(x,ky+44,fy,4);LY(s,sol,L,0);});s.push([[cx,ky+44],[cx,fy-6],[cx+8,fy-4]]);
  var lid=RP(cx-w-4,top-6,cx+w+4,top);LY(s,sol,lid,1.4,0);
  // a candlestick and a bust-less ornament: a small vase of flowers on top
  var vx=cx+w*0.5;var vs=[[vx-5,top-6],[vx-8,top-18],[vx-4,top-26],[vx+4,top-26],[vx+8,top-18],[vx+5,top-6]];LY(s,sol,vs,1.4,0);
  for(var fl=0;fl<4;fl++){var e=[vx+RR(R,-14,14),top-RR(R,36,50)];s.push([[vx,top-26],e]);LY(s,sol,scallop(e[0],e[1],4,4,5,0.3).slice(0,-1),0);}
  // a stool and the room
  var st=EP(cx-RR(R,90,110),fy-30,16,4);LY(s,sol,st,0);[[-12],[12]].forEach(function(q){s.push([[st[0][0]-16+16+q[0],fy-28],[st[0][0]+q[0]-2,fy]]);});
  room2(s,R,fy,sol);return s;});

S('Viola da gamba on a chair',['Six Strings, Fretted','Bow Laid Across','Between the Knees','Before the Consort','Old Music, Old Chair'],function(R){
  var s=[],sol=[],fy=RR(R,178,182),cx=RR(R,140,160),f=sgn(R);
  // the viol leaning on the chair: sloping shoulders, C-holes, frets on the neck, carved head
  var a=f*RR(R,0.12,0.2),bc=[cx-f*10,fy-50];var Q=function(P){return rot(P,bc[0],bc[1],a);};
  var body=Q(blob([[bc[0]-18,bc[1]-40],[bc[0],bc[1]-46],[bc[0]+18,bc[1]-40],[bc[0]+22,bc[1]-24],[bc[0]+16,bc[1]-10],[bc[0]+30,bc[1]+18],[bc[0]+24,bc[1]+40],[bc[0],bc[1]+46],[bc[0]-24,bc[1]+40],[bc[0]-30,bc[1]+18],[bc[0]-16,bc[1]-10],[bc[0]-22,bc[1]-24]],6));
  var bow=[[cx+f*50,fy-10],[cx-f*30,fy-120]];s.push(bow);s.push([[cx+f*48,fy-14],[cx-f*28,fy-118]]);
  var fb=Q(RP(bc[0]-4,bc[1]-110,bc[0]+4,bc[1]+10));LY(s,sol,fb,0);var fr=[];for(var y=bc[1]-104;y<bc[1]-50;y+=7)fr.push([bc[0]-4,y],[bc[0]+4,y],[bc[0]+4,y+3.5],[bc[0]-4,y+3.5]);s.push(Q(fr));
  var head=Q(spiral(bc[0],bc[1]-120,1,6,1.5,0));s.push(head);var peg=Q(RP(bc[0]-6,bc[1]-114,bc[0]+6,bc[1]-108));LY(s,sol,peg,0);
  [-1,1].forEach(function(i){s.push(Q(curve([[bc[0]+i*12,bc[1]],[bc[0]+i*16,bc[1]+8],[bc[0]+i*12,bc[1]+16],[bc[0]+i*14,bc[1]+22]],4)));});
  var brg=Q([[bc[0]-10,bc[1]+18],[bc[0]+10,bc[1]+18]]);s.push(brg);var tp=Q(blob([[bc[0]-6,bc[1]+24],[bc[0]+6,bc[1]+24],[bc[0]+3,bc[1]+40],[bc[0]-3,bc[1]+40]],3));LY(s,sol,tp,1,0);
  var str=[];for(var k=-2;k<=2;k++)str.push([bc[0]+k*1.4,bc[1]-108],[bc[0]+k*2,bc[1]+30],[bc[0]+(k+0.5)*2,bc[1]+30],[bc[0]+(k+0.5)*1.4,bc[1]-108]);s.push(Q(str));
  LY(s,sol,body,0);clipIn(s,hatch(body,2.2,f*60),body,[Q(EP(bc[0]-f*6,bc[1],10,30))]);s.push(Q([[bc[0],bc[1]+46],[bc[0],bc[1]+52]]));
  // a rush-seated chair behind
  var chx=cx+f*40;var seat=[[chx-28,fy-48],[chx+28,fy-48],[chx+32,fy-40],[chx-32,fy-40]];LY(s,sol,seat,0);s.push(zz(chx-28,chx+28,fy-48,fy-40,3));
  [[-28],[28]].forEach(function(q){LY(s,sol,RP(chx+q[0]-2,fy-40,chx+q[0]+2,fy),1,90);});var bk=chx+f*28;LY(s,sol,RP(bk-2,fy-120,bk+2,fy-48),1,90);
  for(var r=0;r<4;r++){var y2=fy-112+r*16;s.push([[bk,y2],[bk-f*54,y2+4]]);}var bk2=chx-f*28;s.push([[bk2,fy-48],[bk2,fy-116]]);
  room(s,R,fy,sol,'diag');return s;});

S('Spinning jenny in a mill',['Eight Spindles Turning','The Wheel and the Carriage','Cotton Twist','Cottage Mill','Many Threads at Once'],function(R){
  var s=[],sol=[],fy=RR(R,174,180),cx=RR(R,140,160),f=sgn(R);
  // the big drive wheel at one end, frame on legs, a row of spindles, the sliding carriage
  var wx=cx+f*70,wy=fy-60;wheel(s,wx,wy,36,12,0);s.push(circle(wx,wy,33));var hdl=[[wx,wy],[wx+f*10,wy+14],[wx+f*18,wy+14]];s.push(hdl);
  var fr=RP(cx-90,fy-80,cx+60,fy-70);if(f<0)fr=RP(cx-60,fy-80,cx+90,fy-70);LY(s,sol,fr,1.4,0);
  var x0=Math.min(fr[0][0],fr[2][0]),x1=Math.max(fr[0][0],fr[2][0]);
  var sp=[];for(var x=x0+10;x<x1-10;x+=14){sp.push([x,fy-70],[x,fy-112],[x,fy-70]);}s.push([[x0,fy-70]].concat(sp).concat([[x1,fy-70]]));
  var th=[];for(var x2=x0+10;x2<x1-10;x2+=14)th.push([x2,fy-108],[x2-6,fy-130],[x2,fy-108]);s.push(th);
  var car=RP(x0+4,fy-136,x1-4,fy-128);LY(s,sol,car,1,0);var bob=[];for(var x3=x0+10;x3<x1-10;x3+=14)bob.push(EP(x3,fy-92,3.4,6));bob.forEach(function(b){LY(s,sol,b,1,90);});
  [x0+4,x1-4,(x0+x1)/2].forEach(function(x){LY(s,sol,RP(x-3,fy-70,x+3,fy),1.4,90);});s.push([[x0,fy-30],[x1,fy-30]]);
  s.push([[wx,wy],[x0+20,fy-74]]);
  // roving baskets on the floor, stone mill interior with a window
  var bk=[[x0-40,fy],[x0-44,fy-24],[x0-12,fy-24],[x0-16,fy]];if(x0-44<4)bk=bk.map(function(p){return [p[0]+200,p[1]];});LY(s,sol,bk,0);s.push(zz(Math.min(bk[0][0],bk[1][0]),Math.max(bk[2][0],bk[3][0]),fy-24,fy,3));
  for(var c=0;c<3;c++){var cp=[bk[1][0]+8+c*9,fy-26];LY(s,sol,scallop(cp[0],cp[1],5,4,5,0.3).slice(0,-1),0);}
  var w=[];win(w,f>0?30:230,30,40,46,0);behind(s,w,sol);room(s,R,fy,sol,'tiles');return s;});

S('Bench grinder with sparks',['Two Wheels Spinning','Edge on the Stone','Shower of Sparks','Workshop Whine','Sharpening the Chisel'],function(R){
  var s=[],sol=[],ty=RR(R,138,144),cx=RR(R,140,160),f=sgn(R);
  // motor body with two guarded wheels, tool rests, a chisel held to one wheel and sparks flying off
  var r=RR(R,26,30),lw=cx-56,rw=cx+56;
  var ch=[[rw+f*0-20,ty-r-6],[rw+60,ty-r-24],[rw+64,ty-r-20],[rw-16,ty-r-2]];if(f<0)ch=ch.map(function(p){return [2*cx-p[0],p[1]];});LY(s,sol,ch,1.2,0);
  var sx=f>0?rw-16:lw+16,sy=ty-r+2;for(var k=0;k<11;k++){var a=PI*0.3+k*0.07+RR(R,-0.04,0.04),L=RR(R,30,70);s.push([[sx,sy],[sx-f*L*Math.cos(a),sy+L*Math.sin(a)]]);}
  [lw,rw].forEach(function(x,i){var g=arc(x,ty-r,r+6,r+6,PI*0.85,PI*2.15);var G=g.concat([[x,ty-r]]);LY(s,sol,EP(x,ty-r,r,r),0);s.push(circle(x,ty-r,r*0.25));
    clipIn(s,[spiral(x,ty-r,r*0.3,r*0.95,6,0)],EP(x,ty-r,r,r));s.push(g);
    var rest=RP(x+(i?-1:1)*(r-6)-8,ty-r+4,x+(i?-1:1)*(r-6)+8,ty-r+8);LY(s,sol,rest,1,0);});
  var mot=rrect(cx-34,ty-r-22,cx+34,ty-r+18,8);LY(s,sol,mot,0);s.push(zz(cx-24,cx+24,ty-r-14,ty-r+10,4));s.push(circle(cx,ty-r+26,2.4));
  var base=[[cx-30,ty-r+18],[cx+30,ty-r+18],[cx+42,ty],[cx-42,ty]];LY(s,sol,base,1.6,90);s.push([[cx+20,ty-r+28],[cx+28,ty-r+34]]);
  // safety goggles and a file on the bench, pegboard of tools behind
  var gx=cx+(f>0?-110:110);s.push(circle(gx-8,ty-6,6));s.push(circle(gx+8,ty-6,6));s.push([[gx-2,ty-6],[gx+2,ty-6]]);
  var bgS=[];var pb=RP(4,4,296,ty);
  [[30,30],[60,26],[250,28],[276,24]].forEach(function(q){bgS.push([[q[0],q[1]],[q[0],q[1]+44]]);bgS.push(rect(q[0]-4,q[1]+44,q[0]+4,q[1]+56));});
  behind(s,bgS,sol);wallT(s,R,ty,sol);return s;});

S('Mille-feuille slice',['A Thousand Leaves','Pastry and Cream','Feathered Icing','Fork at the Ready','Patisserie Window'],function(R){
  var s=[],sol=[],ty=RR(R,128,134),cx=RR(R,140,160),f=sgn(R);
  // the slice in perspective: layers of flaky pastry and cream, feathered icing on top
  var w=RR(R,52,58),d=RR(R,18,22),h=RR(R,40,46),x0=cx-w,x1=cx+w,yb=ty+6;
  var fork=[[cx+f*70,ty+18],[cx+f*120,ty-2]];var fk=tube(fork,function(){return 2.2;});LY(s,sol,fk.P,0);for(var t=0;t<4;t++){var o=-3+t*2;s.push([[cx+f*70,ty+18+o],[cx+f*56,ty+20+o]]);}
  var front=RP(x0,yb-h,x1,yb);var top=[[x0,yb-h],[x0+d,yb-h-d*0.6],[x1+d,yb-h-d*0.6],[x1,yb-h]];var side=[[x1,yb-h],[x1+d,yb-h-d*0.6],[x1+d,yb-d*0.6],[x1,yb]];
  LY(s,sol,front,0);LY(s,sol,top,0);LY(s,sol,side,0);
  var layers=[0.12,0.3,0.36,0.58,0.64,0.86];layers.forEach(function(u,i){var y=yb-h*u;s.push([[x0,y],[x1,y],[x1+d,y-d*0.6]]);});
  [[0,0.12],[0.36,0.58],[0.86,1]].forEach(function(q){var P=RP(x0,yb-h*q[1],x1,yb-h*q[0]);var fl=[];for(var x=x0+2;x<x1;x+=4)fl.push([x,yb-h*q[0]],[x+2,yb-h*q[1]+1]);clipIn(s,[fl],P);});
  [[0.12,0.3],[0.58,0.64]].forEach(function(q){var y=yb-h*(q[0]+q[1])/2;for(var x=x0+6;x<x1;x+=12)s.push(arc(x,y,3,1.4,0,TAU));});
  var feather=[];for(var k=0;k<7;k++){var u=k/6,a0=lerp(top[0],top[3],u),a1=lerp(top[1],top[2],u);feather.push(k%2?[a1,a0]:[a0,a1]);}var Fz=[];feather.forEach(function(p){A(Fz,p);});s.push(Fz);
  var cr=[];for(var m=0;m<4;m++){var b0=lerp(top[0],top[1],0.2+m*0.2),b1=lerp(top[3],top[2],0.2+m*0.2);cr.push(m%2?[b1,b0]:[b0,b1]);}var Cz=[];cr.forEach(function(p){A(Cz,curve([p[0],lerp(p[0],p[1],0.5).map(function(v,i){return i?v+2:v;}),p[1]],4));});s.push(Cz);
  H(s,side,1.8,90);
  // plate and a cup of coffee
  plateS(s,sol,cx,yb+2,w+26);var mx=cx-f*RR(R,100,110);mug(s,sol,mx,ty+4,14,24,1.4,f);
  onT(s,R,ty-14,sol);return s;});

S('Rambutans in a bowl',['Hairy Red Fruit','Peeled One, Pearl Inside','Tropical Market','Soft Spines','Lychee\'s Cousin'],function(R){
  var s=[],sol=[],ty=RR(R,120,126),cx=RR(R,140,160),f=sgn(R);
  // one peeled rambutan on the table: shell halves and the glossy white fruit
  var px=cx+f*RR(R,80,95),py=ty+30;var fruitW=EP(px,py-10,10,11);LY(s,sol,fruitW,0);s.push(arc(px-3,py-14,4,4,PI,PI*1.5));
  var sh=spiky(px+f*14,py-2,8,5,10,R);LY(s,sol,sh.slice(0,-1),1.4,30);
  // the heaped fruits, each a round shell covered in soft curled hairs
  var bw=RR(R,62,70),rim=ty+4;var fr=[[cx-34,rim-6],[cx,rim-12],[cx+34,rim-6],[cx-16,rim-28],[cx+18,rim-28],[cx,rim-44]];
  fr.forEach(function(c,i){var r=RR(R,14,16);var P=EP(c[0],c[1],r,r);var hair=[];for(var k=0;k<22;k++){var a=k/22*TAU,b=[c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)],e=[c[0]+(r+5)*Math.cos(a+0.2),c[1]+(r+5)*Math.sin(a+0.2)],e2=[e[0]+2*Math.cos(a+1.5),e[1]+2*Math.sin(a+1.5)];hair.push(b,e,e2,e,b);}
    LY(s,sol,P,0);behind(s,[hair],sol.slice(0,-1));clipIn(s,hatch(P,2.6,40+i*20),P,[EP(c[0]-r*0.3,c[1]-r*0.3,r*0.35,r*0.3)]);s.push(arc(c[0],c[1],r*0.6,r*0.6,PI*1.1,PI*1.5));});
  // shallow woven bowl
  var bowl=[[cx-bw,rim]].concat(arc(cx,rim,bw,26,0,PI).reverse()).concat([[cx+bw,rim]]);bowl=[[cx-bw,rim]].concat(arc(cx,rim,bw,26,PI,0).reverse().reverse()).concat([]);
  bowl=arc(cx,rim,bw,26,0,PI);LY(s,sol,bowl,0);s.push(EP(cx,rim,bw,6).concat([[cx+bw,rim]]));clipIn(s,[zz(cx-bw,cx+bw,rim,rim+28,4)],bowl);clipIn(s,[wave(cx-bw,cx+bw,rim+12,2,8,0)],bowl);
  // a leaf or two, the table and tiled wall
  leafB(s,sol,[cx-bw+4,rim+2],[cx-bw-30,rim+18],7);leafB(s,sol,[cx-bw+8,rim+4],[cx-bw-16,rim+30],6);
  onT(s,R,ty+14,sol);return s;});

S('Challah on a board',['Six-Strand Braid','Friday Loaf','Glazed and Seeded','Plaited Bread','Golden Crust'],function(R){
  var s=[],sol=[],ty=RR(R,120,128),cx=RR(R,140,160),f=sgn(R);
  // a braided loaf: rows of plump overlapping lobes, seeds, shading on the underside
  var L=RR(R,90,100),H=RR(R,30,34),by=ty+24;var lobes=[];var n=7;
  for(var i=0;i<n;i++){var u=i/(n-1),x=cx-L*0.8+u*L*1.6,hh=H*(1-Math.pow(2*u-1,2)*0.45);[-1,1].forEach(function(sd){var c=[x+sd*5,by-hh*0.5+sd*hh*0.18],a=sd*0.6;lobes.push(rot(EP(c[0],c[1],L*0.16,hh*0.34),c[0],c[1],a));});}
  var top=[];for(var j=0;j<n;j++){var u2=j/(n-1),x2=cx-L*0.8+u2*L*1.6;top.push(rot(EP(x2+2,by-H*(1-Math.pow(2*u2-1,2)*0.45)*0.86,L*0.12,H*0.2),x2,by-H*0.8,0.3));}
  top.forEach(function(P){LY(s,sol,P,0);});lobes.forEach(function(P,i){LY(s,sol,P,0);if(i%2)belly(s,P,P.reduce(function(a,p){return a+p[1];},0)/P.length,1.6,0);});
  var seeds=[];for(var k=0;k<24;k++){var sx=cx+RR(R,-L*0.7,L*0.7),sy=by-RR(R,H*0.4,H*0.9);seeds.push([[sx,sy],[sx+1.6,sy-0.8]]);}A(s,seeds);
  // the bread knife and a cut slice, then the wooden board with grain
  var kx=cx+f*RR(R,40,60);var blade=[[kx-f*10,ty+40],[kx+f*80,ty+34],[kx+f*80,ty+40],[kx-f*10,ty+44]];LY(s,sol,blade,0);s.push(comb(Math.min(kx-10,kx+f*80),Math.max(kx-10,kx+f*80),ty+44,1.6,3));
  var hd=RP(Math.min(kx-f*10,kx-f*46),ty+38,Math.max(kx-f*10,kx-f*46),ty+46);LY(s,sol,hd,1.2,0);
  var board=[[cx-L-20,ty+50],[cx-L,ty+14],[cx+L+10,ty+14],[cx+L+30,ty+50]];LY(s,sol,board,0);
  var gr=[];for(var y=ty+18;y<ty+50;y+=4)gr.push(wave(cx-L-16,cx+L+26,y,0.8,30,y));var G=[];gr.forEach(function(w,i){A(G,i%2?w.reverse():w);});clipIn(s,[G],board);
  var hole=EP(cx+L+16,ty+30,5,3);s.push(hole);var e=RP(cx-L-20,ty+50,cx+L+30,ty+56);LY(s,sol,e,1.4,0);
  wallT(s,R,ty+56,sol);return s;});

S('Mancala board with seeds',['Count and Sow','Twelve Pits, Two Stores','Seeds in the Hollows','Game Under the Tree','Capture by Counting'],function(R){
  var s=[],sol=[],ty=RR(R,106,114),cx=RR(R,140,160);
  // the carved board in perspective: two rows of six pits, a store at each end, seeds in every pit
  var w=RR(R,118,126),d=RR(R,44,50),x0=cx-w,x1=cx+w,yf=ty+d;
  var board=[[x0+10,ty],[x1-10,ty],[x1,ty+10],[x1,yf],[x0,yf],[x0,ty+10]];var edge=RP(x0,yf,x1,yf+10);LY(s,sol,edge,1.6,90);LY(s,sol,board,0);
  var pitW=(2*w-70)/6;for(var row=0;row<2;row++){for(var i=0;i<6;i++){var px=x0+35+pitW*(i+0.5),py=ty+12+row*(d-24)+10,P=EP(px,py,pitW*0.42,8+row*2);s.push(poly(P));s.push(arc(px,py,pitW*0.42,8+row*2,PI*1.05,PI*1.95));
    var n=RI(R,1,5);for(var k=0;k<n;k++){var sx=px+RR(R,-pitW*0.25,pitW*0.25),sy=py+RR(R,-2,4);s.push(arc(sx,sy,2.2,1.6,0,PI*1.7));}}}
  [x0+16,x1-16].forEach(function(x,i){var P=EP(x,ty+d*0.55,12,d*0.38);s.push(poly(P));s.push(arc(x,ty+d*0.55,12,d*0.38,PI*1.05,PI*1.95));for(var k=0;k<RI(R,4,9);k++)s.push(arc(x+RR(R,-6,6),ty+d*0.55+RR(R,-10,10),2.2,1.6,0,TAU));});
  clipIn(s,hatch(board,3.6,RR(R,-20,20)),board,[RP(x0+4,ty+4,x1-4,yf-4)]);
  // a cloth pouch of spare seeds, the tablecloth with a woven border
  var px2=cx+RR(R,-40,40),pouch=blob([[px2-14,ty+80],[px2-18,ty+62],[px2-6,ty+56],[px2+8,ty+56],[px2+18,ty+64],[px2+14,ty+80]],5);LY(s,sol,pouch,0);s.push(zz(px2-8,px2+8,ty+56,ty+60,2));
  for(var k2=0;k2<5;k2++){var sx2=px2+22+k2*5,sy2=ty+78-k2%2*3;s.push(arc(sx2,sy2,2.2,1.6,0,TAU));}
  var cl=[];for(var y=ty+90;y<196;y+=6)cl.push([[4,y],[296,y]]);var Z=[];cl.forEach(function(r,i){A(Z,i%2?r.reverse():r);});behind(s,[Z,comb(4,296,ty+90,4,6)],sol);
  onT(s,R,ty-6,sol);return s;});

S('Slant-front secretary desk',['Pigeonholes and Drawers','Writing Fall Open','Letters Waiting','Brass Escutcheons','Ink and Walnut'],function(R){
  var s=[],sol=[],fy=RR(R,178,182),cx=RR(R,140,160),f=sgn(R);
  // lower carcase: three long drawers with handles and keyholes; upper: open fall with pigeonholes, an inkwell and letters
  var w=RR(R,62,68),dt=fy-74,ft=dt-50;
  var ink=[cx+f*30,dt-4];LY(s,sol,EP(ink[0],ink[1]-6,6,6),1.2,0);s.push([[ink[0],ink[1]-12],[ink[0]+f*10,ink[1]-34]]);s.push(lens([ink[0]+f*6,ink[1]-24],[ink[0]+f*12,ink[1]-40],2));
  var let1=[[cx-30,dt-2],[cx-6,dt-2],[cx-4,dt-14],[cx-28,dt-14]];LY(s,sol,let1,0);s.push([[cx-28,dt-14],[cx-16,dt-6],[cx-4,dt-14]]);
  var fall=[[cx-w,dt],[cx+w,dt],[cx+w+6,dt+16],[cx-w-6,dt+16]];LY(s,sol,fall,0);s.push(rect(cx-w+8,dt+3,cx+w-8,dt+13));
  var ph=RP(cx-w+6,ft+6,cx+w-6,dt);var cells=[];for(var c=1;c<6;c++){var x=cx-w+6+c*(2*w-12)/6;cells.push([[x,ft+6],[x,dt-18]]);}cells.push([[cx-w+6,dt-18],[cx+w-6,dt-18]]);cells.push([[cx-w+6,ft+22],[cx+w-6,ft+22]]);
  for(var d2=0;d2<3;d2++){var dx=cx-w+10+d2*(2*w-20)/3;cells.push(rect(dx,dt-16,dx+(2*w-20)/3-4,dt-4));cells.push(circle(dx+(2*w-20)/6-2,dt-10,1));}
  for(var c2=0;c2<6;c2++){var lx=cx-w+10+c2*(2*w-12)/6;cells.push([[lx,ft+20],[lx+4,ft+10],[lx+10,ft+10],[lx+12,ft+20]]);}
  behind(s,cells,sol);var sides=[[cx-w,dt],[cx-w,ft],[cx+w,ft],[cx+w,dt]];LY(s,sol,sides,0);s.push(rect(cx-w-4,ft-6,cx+w+4,ft));H(s,RP(cx-w-4,ft-6,cx+w+4,ft),1.4,0);
  clipIn(s,hatch(RP(cx-w+6,ft+6,cx+w-6,dt-18),2.6,90),RP(cx-w+6,ft+6,cx+w-6,dt-18),[]);
  var lowr=RP(cx-w,dt+16,cx+w,fy-8);LY(s,sol,lowr,0);for(var k=0;k<3;k++){var y=dt+20+k*16;s.push(rect(cx-w+6,y,cx+w-6,y+13));[cx-w*0.5,cx+w*0.5].forEach(function(x){s.push(arc(x,y+5,5,3,0,PI));});s.push(circle(cx,y+6,1.2));}
  clipIn(s,[zz(cx-w,cx+w,dt+16,fy-8,6)],lowr,[]);
  [cx-w+4,cx+w-4].forEach(function(x){s.push(scallop(x,fy-4,4,4,5,0.2));});s.push([[cx-w,fy-8],[cx+w,fy-8]]);
  // chair at the desk, a picture and the room
  var chx=cx-f*RR(R,90,100);var cs=[[chx-18,fy-44],[chx+18,fy-44]];s.push(cs);[[-16],[16]].forEach(function(q){s.push([[chx+q[0],fy-44],[chx+q[0],fy]]);});var cb=chx-f*16;s.push([[cb,fy-44],[cb,fy-104]]);s.push(arc(cb+f*8,fy-104,10,6,PI,TAU));s.push([[cb+f*18,fy-104],[cb+f*18,fy-80]]);
  var pic=[];pic.push(rect(cx+f*90-14,40,cx+f*90+14,72));pic.push(peaksMini?[[cx+f*90-10,68],[cx+f*90-2,52],[cx+f*90+6,64],[cx+f*90+10,58]]:[]);behind(s,pic,sol);
  room2(s,R,fy,sol);return s;});

// ---- batch 28 Daily Super Sketch: Ship's engine room (interior, no sky) ----
MASTER={name:'Ship\'s engine room',titles:['Below the Waterline','Full Ahead, Engine Room','Three Cylinders Working','Oil, Steam and Brass','The Watch Below'],build:function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,182,186),cw=RR(R,68,72);
  // foreground: engine-room telegraph on its pedestal, an oil can on the plates
  var tx=f>0?RR(R,36,46):RR(R,254,264),ty=RR(R,96,104);
  var dial=EP(tx,ty,17,17);LY(s,sol,dial,0);s.push(circle(tx,ty,12));var tk=[];for(var k=0;k<9;k++){var a=PI+k*PI/8;tk.push([tx+12*Math.cos(a),ty+12*Math.sin(a)],[tx+16*Math.cos(a),ty+16*Math.sin(a)],[tx+12*Math.cos(a),ty+12*Math.sin(a)]);}s.push(tk);
  var na=PI+RR(R,0.6,2.5);s.push([[tx,ty],[tx+11*Math.cos(na),ty+11*Math.sin(na)]]);var hl=[[tx+f*14,ty-14],[tx+f*24,ty-30],[tx+f*28,ty-28]];limb(s,sol,hl,2,1.6,0,0);
  var ped=[[tx-6,ty+16],[tx+6,ty+16],[tx+9,fy-10],[tx+16,fy],[tx-16,fy],[tx-9,fy-10]];LY(s,sol,ped,1.6,90);
  var oc=tx+f*RR(R,30,40);var can=[[oc-8,fy],[oc-8,fy-12],[oc-4,fy-16],[oc+4,fy-16],[oc+8,fy-12],[oc+8,fy]];LY(s,sol,can,1.4,90);s.push([[oc+f*4,fy-16],[oc+f*20,fy-30]]);
  // ladder from the catwalk to the floor
  var cy=RR(R,88,94),lx=f>0?RR(R,250,262):RR(R,38,50);var lad=[];ladder(lad,[lx-f*6,cy],[lx+f*4,fy],12,9);lad.forEach(function(st){LS(s,sol,st);});sol.push(RP(Math.min(lx-14,lx+14),cy,Math.max(lx-14,lx+14),fy));
  // catwalk: handrail with stanchions, chequer-plate deck edge
  var rail=[];rail.push([[4,cy-9],[296,cy-9]]);rail.push([[4,cy-18]].concat(comb(4,296,cy-18,-18,RR(R,26,30)).slice(1)));rail.forEach(function(st){LS(s,sol,st);});
  var deck=RP(4,cy,296,cy+6);LY(s,sol,deck,0);s.push(zz(4,296,cy,cy+6,6));
  // the triple-expansion engine: three cylinders of rising size above, columns, rods and cranks below the catwalk
  var cx0=150,xs=[cx0-cw,cx0,cx0+cw],rs=[18,22,27];
  // crankcase and cranks under the deck
  var cc=RP(cx0-cw-44,fy-30,cx0+cw+44,fy);LY(s,sol,cc,0);s.push(rows(cx0-cw-44,cx0+cw+44,fy-26,fy-2,3.4));
  xs.forEach(function(x,i){var ph=i*2.1+R()*0.6,crank=[x+12*Math.cos(ph),fy-36+8*Math.sin(ph)];
    var rod=tube([[x,cy+10],crank],function(){return 3;});LY(s,sol,rod.P,0);var cw2=EP(x,fy-36,16,16);LY(s,sol,cw2,0);s.push(circle(x,fy-36,4));
    s.push(spiral(x,fy-36,6,15,4,ph));
    [-1,1].forEach(function(d){var col=[[x+d*(rs[i]-2),cy+6],[x+d*(rs[i]+4),cy+6],[x+d*(rs[i]+14),fy-30],[x+d*(rs[i]+6),fy-30]];LY(s,sol,col,2,90);});});
  // cylinders above the deck: casing, flanged covers with studs, valve chest, lagging bands
  xs.forEach(function(x,i){var r=rs[i],top=RR(R,26,32)-i*2,cyl=RP(x-r,top,x+r,cy-20);
    var cov=[[x-r-4,top],[x-r-4,top-6],[x+r+4,top-6],[x+r+4,top]];LY(s,sol,cov,0);var st=[];for(var q=x-r;q<=x+r;q+=7)st.push([q,top-6],[q,top-9],[q,top-6]);s.push([[x-r-4,top-6]].concat(st).concat([[x+r+4,top-6]]));
    var dome=arc(x,top-6,r*0.6,8,PI,TAU);LY(s,sol,dome.concat([[x+r*0.6,top-6]]),0);s.push([[x,top-14],[x,top-22]]);var vw=EP(x,top-24,6,2.4);s.push(poly(vw));
    LY(s,sol,cyl,0);var bands=[];for(var b=1;b<4;b++){var y=top+b*(cy-20-top)/4;bands.push(b%2?[[x-r,y],[x+r,y]]:[[x+r,y],[x-r,y]]);}var Bz=[];bands.forEach(function(p){A(Bz,p);});s.push(Bz);
    clipIn(s,hatch(cyl,2.4,90),RP(x+r*0.35,top,x+r,cy-20));clipIn(s,[zz(x-r,x+r*0.35,top+2,cy-22,4.2)],cyl);
    var gauge=EP(x-r*0.45,top+12,4.5,4.5);LY(s,sol,gauge,0);s.push([[x-r*0.45,top+12],[x-r*0.45+3,top+9]]);});
  // pipes connecting the cylinders, a big valve wheel
  var py=RR(R,16,20);var pipe=RP(4,py,296,py+7);LY(s,sol,pipe,0);for(var fl=20;fl<296;fl+=RR(R,40,50)){s.push(rect(fl-2,py-2,fl+2,py+9));}
  xs.forEach(function(x){var dr=RP(x-3,py+7,x+3,26);LY(s,sol,dr,0);});
  var vx=f>0?RR(R,24,30):RR(R,270,276),vy=py+26;var vw2=EP(vx,vy,12,12);s.push(poly(vw2));s.push(circle(vx,vy,9));for(var sp=0;sp<5;sp++){var a2=sp*TAU/5;s.push([[vx,vy],[vx+9*Math.cos(a2),vy+9*Math.sin(a2)]]);}sol.push(vw2);s.push([[vx,vy-12],[vx,py+7]]);
  // gauge board on the bulkhead: three dials and a thermometer
  var gx=f>0?RR(R,270,274):RR(R,26,30),gb=RP(gx-20,cy-64,gx+20,cy-26);LY(s,sol,gb,0);
  [[-9,-54],[9,-54],[0,-38]].forEach(function(q){var c=[gx+q[0],cy+q[1]];var D=EP(c[0],c[1],6,6);s.push(poly(D));var a3=RR(R,-2.6,-0.5);s.push([c,[c[0]+5*Math.cos(a3),c[1]+5*Math.sin(a3)]]);});
  // the bulkhead: riveted plates, frames and a porthole-less steel wall behind everything
  var wall=[];var py2=py+12;wall.push(rows(4,296,py2+18,fy-4,RR(R,22,26)));wall.push(zz(RR(R,30,40),290,py2,fy,RR(R,44,52)));
  
  var fl2=[];floorS(fl2,R,fy,RI(R,10,13));behind(s,fl2,sol);behind(s,wall,sol);
  var ceil=[];ceil.push(rows(4,296,6,py-2,3.2));behind(s,ceil,sol);
  return s;}};

return {number:28,startedOn:"2026-12-08",notes:NOTES28,master:MASTER||undefined,subjects:SUBJ};
})();
