// Endless Etch — batch 34. 48 subjects for 2026-12-14 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

var NOTES34="Batch 34 (Dec 14). Review of Dec 12-13 plays: strongest were the fallen beech Super Sketch (held its 20 minutes), customs house on a quay, tramp steamer, lebkuchen hearts, velocipede, flat irons on a stove, little owl on a wall, floating crane, card catalogue. Weak: mouflon, klipspringer, wisent (stiff side-on bodies again), woodcock lost in its own hatching, sugar glider read as a bat, staghorn fern and cyclamen (tangles), crème brûlée (cross-hatch drowned it); about a third finished under 380s (chamberstick 287s). Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; no side-on walking quadrupeds; join small marks into one stroke; spirals not hatched rings; never hatch with gap 0; skyFill floods from the top edge; never name a local var after a helper. New: a busy background (brick, irises) behind many small solids explodes the planner (espalier 5s, olive grove 33s): use plain rows() behind clusters and zz() instead of hatch on many small shapes. Daily Super Sketch: Inside a grand piano, a close-up of strings, dampers and iron plate with no horizon (type 2); previous two were Walled kitchen garden from above (type 3) and Fallen beech over a brook (type 4).";
SUBJ.length=0;MASTER=null;

// ---- batch 34 chunk A: sea life, birds, animals ----
S('Basking shark',['Mouth Open to the Tide','Plankton Season','Gentle Giant, Slow Lane','Six Knots of Nothing','Grey Ghost Off the Head'],function(R){
  var s=[],sol=[],f=sgn(R),cy=RR(R,96,106),L=RR(R,230,250),nx=150+f*L*0.5,tx=150-f*L*0.5,d=RR(R,40,46);
  var F=fishP([nx,cy],[tx,cy-4],d,0.5);
  // open mouth: a big ring with gill rakers inside, drawn first (front)
  var mc=[nx-f*10,cy+4],mr=RR(R,17,20),mouth=EP(mc[0],mc[1],mr*0.7,mr);var o=sol.slice();
  var rk=[];for(var a=0;a<18;a++){var an=a/18*TAU;rk.push(mc,[mc[0]+Math.cos(an)*mr*0.62,mc[1]+Math.sin(an)*mr*0.9]);}behind(s,[rk],o);
  LY(s,sol,mouth,0);LY(s,sol,EP(mc[0],mc[1],mr*0.9,mr*1.15),0);
  eye(s,nx-f*30,cy-14,2.6);
  var gl=[];for(var g=0;g<5;g++){var gx=nx-f*(48+g*11);gl.push(quad([gx,cy-26+g*1.5],[gx-f*6,cy],[gx,cy+28-g*1.5],10));}
  var o2=sol.slice();behind(s,gl,o2);
  var sp=[];for(var i=0;i<RI(R,12,16);i++){var px=RR(R,Math.min(nx,tx)+60,Math.max(nx,tx)-50),py=cy+RR(R,-24,10);sp.push(poly(EP(px,py,RR(R,2,4),RR(R,1.2,2.2))));}
  LY(s,sol,F.P,0);clipIn(s,sp.concat(hatch(RP(Math.min(nx,tx),cy-60,Math.max(nx,tx),cy-14),2.6,f*8)),F.P,o2);
  clipIn(s,[zz(Math.min(nx,tx),Math.max(nx,tx),cy+14,cy+50,2.2)],F.P,o2);
  var tr=[tx,cy-4],T=[[tr[0],tr[1]-8],[tr[0]-f*30,tr[1]-48],[tr[0]-f*22,tr[1]-6],[tr[0]-f*26,tr[1]+26],[tr[0],tr[1]+8]];DL(s,sol,T,[rays(T,tr,6)],0);
  var q1=F.top[10],q2=F.top[13];var df=[q1,[q1[0]-f*8,q1[1]-RR(R,44,52)],q2];LY(s,sol,df,2,f*60);
  var pf=[[nx-f*80,cy+20],[nx-f*112,cy+58],[nx-f*96,cy+22]];LY(s,sol,pf,1.6,f*40);
  var q3=F.top[19],q4=F.top[21];var d2=[q3,[q4[0],q3[1]-14],q4];LY(s,sol,d2,0);
  var wy=RR(R,30,36),surf=wave(4,296,wy,1.5,RR(R,20,30),R()*6);behind(s,[surf],sol);
  for(var j2=0;j2<RI(R,4,6);j2++){var rx=RR(R,10,290),rr=RR(R,6,11),bY=186;LY(s,sol,blob([[rx-rr,bY+6],[rx-rr*0.6,bY-rr*0.5],[rx+rr*0.5,bY-rr*0.6],[rx+rr,bY+6]],3),1.6,40);}
  var bg=[];seabed(bg,R,RR(R,184,188),0);bg.push(waterS(R,4,296,wy+8,180,RR(R,7,8),1));behind(s,bg,sol);
  return sky(s,R,wy-2,sol);});

S('Newt in a pond',['Crest Up for Spring','Pondweed Prowl','Dragon of the Garden Pond','Belly Orange, Back Dark','Breath at the Surface'],function(R){
  var s=[],sol=[],f=sgn(R),cy=RR(R,96,108),bedY=RR(R,172,178);
  var sp=curve([[150+f*96,cy-8],[150+f*60,cy-2],[150+f*10,cy+4],[150-f*40,cy],[150-f*80,cy-12],[150-f*120,cy+6],[150-f*134,cy+22]],8);
  var T=tube(sp,function(u){return u<0.12?6+u*45:u<0.55?11.5-(u-0.12)*6:Math.max(1,9*(1-u)*2.2);});
  var hd=sp[0];eye(s,hd[0]-f*4,hd[1]-5,2.6);
  // crest: wavy fin along the back, from neck to tail tip
  var cr=[];for(var i=8;i<sp.length-2;i++){var p=T.L[i],q=T.L[Math.max(0,i-1)],dx=p[0]-q[0],dy=p[1]-q[1],l=Math.hypot(dx,dy)||1,nx=dy/l,ny=-dx/l,h=(i<sp.length*0.48?RR(R,6,9):RR(R,4,6))*(i%2?1:0.4);if(f<0){nx=-nx;ny=-ny;}cr.push([p[0]+nx*h,p[1]+ny*h]);}
  if(cr[0][1]>T.L[8][1]){}
  var o=sol.slice();var spots=[];for(var k=0;k<RI(R,9,12);k++){var j=RI(R,6,Math.floor(sp.length*0.6)),c=sp[j];spots.push(poly(EP(c[0]+RR(R,-3,3),c[1]+RR(R,-4,2),RR(R,1.6,2.6),RR(R,1.2,2))));}
  behind(s,spots,o);LY(s,sol,T.P,0);clipIn(s,[zz(Math.min(hd[0],sp[sp.length-1][0]),Math.max(hd[0],sp[sp.length-1][0]),cy+2,cy+20,2.2)],T.P,o);
  var crest=[T.L[8]].concat(cr).concat([T.L[sp.length-3]]);behind(s,[crest],sol);
  [[0.16,1],[0.5,-1]].forEach(function(q){var i=Math.round(q[0]*(sp.length-1)),b=T.R[i];[-1,1].forEach(function(sd){var kn=[b[0]+sd*f*12,b[1]+10],ft=[kn[0]+sd*f*6,kn[1]+12];limb(s,sol,[b,kn,ft],2.6,1.6,0);
    for(var t=-1;t<=1;t++)LS(s,sol,[ft,[ft[0]+t*4+sd*f*2,ft[1]+5]]);});});
  var wy=RR(R,20,26);behind(s,[wave(4,296,wy,1.3,RR(R,18,26),R()*6)],sol);
  for(var n=0;n<RI(R,6,8);n++){var x=4+(n+RR(R,0.15,0.85))*292/RI(R,6,8),st=curve([[x,bedY],[x+RR(R,-10,10),(bedY+wy)/2],[x+RR(R,-16,16),wy+4]],6),p=[st[0]];
    for(var m=2;m<st.length;m+=3){p.push(st[m]);var ww=RR(R,6,9);p.push([st[m][0]-ww,st[m][1]-3],st[m],[st[m][0]+ww,st[m][1]-3],st[m]);}LS(s,sol,p);}
  for(var j2=0;j2<RI(R,4,6);j2++){var rx=RR(R,10,290),rr=RR(R,6,11);LY(s,sol,blob([[rx-rr,bedY+6],[rx-rr*0.6,bedY-rr*0.5],[rx+rr*0.5,bedY-rr*0.6],[rx+rr,bedY+6]],3),1.6,40);}
  var bg=[];seabed(bg,R,bedY,0);bg.push(waterS(R,4,296,wy+8,bedY-6,RR(R,6.5,7.5),1));behind(s,bg,sol);
  var pad=f>0?[RR(R,40,80),wy]:[RR(R,220,260),wy];LY(s,sol,EP(pad[0],pad[1]-1,22,4),0);
  return sky(s,R,wy-3,sol);});

S('Gibbon in the canopy',['One Arm, Long Reach','Swinging to the Fig','Morning Song Height','Brachiation','Hand over Hand'],function(R){
  var s=[],sol=[],f=sgn(R),by=RR(R,30,38);
  var br=[[4,by+RR(R,-4,4)],[90,by+RR(R,2,8)],[200,by-RR(R,0,6)],[296,by+RR(R,4,10)]];
  var hx=150+f*RR(R,0,14),hand=[hx,interpY(curve(br,6),hx)+2];
  var sh=[hx-f*10,hand[1]+62],hc=[sh[0]-f*8,sh[1]+4];
  // face
  var face=EP(hc[0],hc[1],9,10);LY(s,sol,EP(hc[0]-f*1,hc[1]+2,5.5,6),0);eye(s,hc[0]-f*3,hc[1]-1,1.2);eye(s,hc[0]+f*1.5,hc[1]-1,1.2);LY(s,sol,face,0);
  var ring=scallop(hc[0],hc[1],13,14,12,0.12);ring.pop();LY(s,sol,ring,1.3,30);
  limb(s,sol,[sh,[hx-f*4,hand[1]+30],hand],4.5,3,1.5,f*70);
  var arm2=[[sh[0]-f*16,sh[1]+6],[sh[0]-f*44,sh[1]-6],[sh[0]-f*74,sh[1]-34]];limb(s,sol,arm2,4,2.6,1.5,f*70);
  var body=blob([[sh[0]+f*2,sh[1]-4],[sh[0]-f*18,sh[1]+2],[sh[0]-f*24,sh[1]+26],[sh[0]-f*12,sh[1]+44],[sh[0]+f*4,sh[1]+40],[sh[0]+f*6,sh[1]+16]],5);
  var leg1=[[sh[0]-f*6,sh[1]+40],[sh[0]+f*14,sh[1]+52],[sh[0]+f*6,sh[1]+70]],leg2=[[sh[0]-f*16,sh[1]+40],[sh[0]-f*30,sh[1]+58],[sh[0]-f*20,sh[1]+72]];
  limb(s,sol,leg1,4,2.4,1.5,f*70);limb(s,sol,leg2,4,2.4,1.5,f*70);LY(s,sol,body,1.5,f*70);
  var B1=tube(curve(br,8),function(u){return 5-u*1.5;});LY(s,sol,B1.P,0);clipIn(s,hatch(B1.P,2,f*20),B1.P,[]);
  var tw=[];for(var b=0;b<RI(R,3,4);b++){var x=RR(R,20,280),y=interpY(curve(br,6),x),e=[x+RR(R,-30,30),y+RR(R,-24,40)];tw.push([[x,y],e]);}
  tw.forEach(function(t){LS(s,sol,t[0].concat?t:[t[0],t[1]]);for(var k=0;k<RI(R,3,5);k++){var a=RR(R,0,TAU),L=RR(R,12,18);lf(s,sol,t[1],[t[1][0]+Math.cos(a)*L,t[1][1]+Math.sin(a)*L],RR(R,3.6,5),R()<0.4?1.4:0,RR(R,0,180));}});
  var b2=curve([[4,RR(R,150,166)],[120,RR(R,160,172)],[296,RR(R,140,156)]],6),B2=tube(b2,function(){return 4;});LY(s,sol,B2.P,0);clipIn(s,hatch(B2.P,2,-20),B2.P,[]);
  for(var v=0;v<2;v++){var vx=RR(R,10,290),vy=interpY(curve(br,6),vx);LS(s,sol,curve([[vx,vy],[vx+RR(R,-10,10),vy+60],[vx+RR(R,-6,6),196]],6));}
  var bg=[];for(var t2=0;t2<RI(R,3,4);t2++){var x2=RR(R,10,270),w=RR(R,10,16);bg.push([[x2,4],[x2,196]],[[x2+w,196],[x2+w,4]]);H(bg,RP(x2,4,x2+w*0.5,196),2.4,90);}
  behind(s,bg,sol);return rowsBG(s,sol,R);});

S('Long-tailed tits on a twig',['Three in a Row','Feather Puffs on Hazel','Lollipops with Tails','Huddle for Warmth','Winter Flock Passing'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,96,106),tw=curve([[4,ty+RR(R,8,14)],[100,ty+RR(R,0,4)],[200,ty-RR(R,0,4)],[296,ty-RR(R,6,12)]],8);
  var n=RI(R,3,4),xs=[];for(var i=0;i<n;i++)xs.push(150+(i-(n-1)/2)*RR(R,58,66)+RR(R,-4,4));
  xs.forEach(function(x,i){var b=interpY(tw,x),fd=i%2?-f:f,r=RR(R,13,15),c=[x,b-r-2];
    var hd=[c[0]+fd*r*0.45,c[1]-r*0.55];eye(s,hd[0]+fd*3,hd[1]-1,1.3);LY(s,sol,[[hd[0]+fd*7,hd[1]],[hd[0]+fd*10,hd[1]+1],[hd[0]+fd*7,hd[1]+2]],0);
    var stripe=[[hd[0]-fd*2,hd[1]-6],[hd[0]+fd*8,hd[1]-5],[hd[0]+fd*8,hd[1]-2],[hd[0]-fd*4,hd[1]-2]];LY(s,sol,stripe,0.9,0);
    var body=blob([[c[0]+fd*r,c[1]-r*0.3],[c[0]+fd*r*0.2,c[1]-r*1.05],[c[0]-fd*r*0.8,c[1]-r*0.7],[c[0]-fd*r*1.05,c[1]+r*0.1],[c[0]-fd*r*0.4,c[1]+r*0.9],[c[0]+fd*r*0.6,c[1]+r*0.8]],6);
    var wing=blob([[c[0]+fd*r*0.1,c[1]-r*0.4],[c[0]-fd*r*0.8,c[1]-r*0.3],[c[0]-fd*r*1.0,c[1]+r*0.3],[c[0]-fd*r*0.1,c[1]+r*0.3]],4);
    var o=sol.slice();LY(s,sol,wing,1.3,fd*40);
    var tail=[[c[0]-fd*r*0.8,c[1]+r*0.2],[c[0]-fd*(r+RR(R,26,32)),c[1]+r*RR(R,1.2,2.6)],[c[0]-fd*(r+RR(R,26,32)),c[1]+r*RR(R,2,3)],[c[0]-fd*r*0.6,c[1]+r*0.6]];
    LY(s,sol,body,0);clipIn(s,hatch(RP(c[0]-r,c[1]-r*0.2,c[0]+r,c[1]+r),2.2,fd*20),body,o);DL(s,sol,tail,[[lerp(tail[0],tail[3],0.5),lerp(tail[1],tail[2],0.5)]],0);
    LS(s,sol,[[c[0],c[1]+r*0.8],[x-2,b]]);LS(s,sol,[[c[0]+fd*3,c[1]+r*0.8],[x+3,b]]);});
  var T=tube(tw,function(u){return 3.2-u*1.4;});LY(s,sol,T.P,0);
  for(var k=0;k<RI(R,6,8);k++){var x2=RR(R,14,286),y2=interpY(tw,x2),up=R()<0.5?-1:1,e=[x2+RR(R,-14,14),y2+up*RR(R,14,28)];LS(s,sol,[[x2,y2],e]);LY(s,sol,EP(e[0],e[1],2,3),0);
    if(R()<0.6){var c2=lerp([x2,y2],e,0.5);LY(s,sol,EP(c2[0]+3,c2[1],3,2),0);}}
  var lich=[];for(var m=0;m<RI(R,4,6);m++){var x3=RR(R,20,280);lich.push(scallop(x3,interpY(tw,x3),5,3.5,6,0.3));}A(s,lich);
  var bg=[];hills(bg,R,RR(R,176,182),RR(R,24,34),3.4);H(bg,RP(4,180,296,196),3,0);
  for(var h=0;h<RI(R,3,4);h++){var hx=RR(R,20,280),hb=RR(R,150,166);var hp=scallop(hx,hb,RR(R,20,30),RR(R,10,14),9,0.15);bg.push(hp);H(bg,hp.slice(0,-1),3,40);}
  return fin(s,R,bg,sol,RR(R,140,150));});

S('Tree kangaroo in a fig',['Kangaroo Gone Up','Tail Like a Bell Rope','Cloud Forest Lodger','Sitting Out the Rain','Marsupial in the Branches'],function(R){
  var s=[],sol=[],f=sgn(R),by=RR(R,118,126),br=curve([[4,by+RR(R,10,18)],[110,by],[200,by-RR(R,2,8)],[296,by-RR(R,10,20)]],8),cx=150+f*RR(R,-6,10),b=interpY(br,cx);
  var hc=[cx+f*6,b-72],o=sol.slice();
  eye(s,hc[0]+f*1,hc[1]-2,2);eye(s,hc[0]+f*10,hc[1]-2,2);LY(s,sol,EP(hc[0]+f*7,hc[1]+7,4,3),1,0);
  var ear1=EP(hc[0]-f*6,hc[1]-13,5,5),ear2=EP(hc[0]+f*10,hc[1]-14,5,5);
  var head=blob([[hc[0]-f*12,hc[1]-2],[hc[0]-f*4,hc[1]-13],[hc[0]+f*12,hc[1]-12],[hc[0]+f*18,hc[1]+4],[hc[0]+f*8,hc[1]+13],[hc[0]-f*8,hc[1]+10]],5);
  LY(s,sol,head,0);LY(s,sol,ear1,0);LY(s,sol,ear2,0);
  var arm=[[cx+f*10,b-50],[cx+f*20,b-30],[cx+f*14,b-4]];limb(s,sol,arm,4,3,0);
  var foot=[[cx-f*2,b-2],[cx+f*20,b-2],[cx+f*22,b+3],[cx-f*4,b+3]];LY(s,sol,foot,0);
  var body=blob([[cx+f*12,b-60],[cx-f*14,b-58],[cx-f*24,b-30],[cx-f*20,b-4],[cx+f*6,b-2],[cx+f*18,b-24]],5);
  LY(s,sol,body,0);clipIn(s,hatch(RP(cx-30,b-64,cx+30,b),2.4,f*60),body,o);clipIn(s,[zz(cx-28,cx+28,b-62,b-48,2.6)],head,o.concat([body]));
  var tl=curve([[cx-f*16,b-4],[cx-f*22,b+30],[cx-f*14,b+66],[cx-f*18,b+RR(R,70,80)]],8),TT=tube(tl,function(u){return 4.5-u*2.6;});DL(s,sol,TT.P,bands(TT,5),0);
  var B=tube(br,function(u){return 7-u*3;});LY(s,sol,B.P,0);clipIn(s,hatch(B.P,2.2,f*20),B.P,[]);
  for(var k=0;k<RI(R,5,7);k++){var x=RR(R,16,284),y=interpY(br,x);if(Math.abs(x-cx)<30)continue;var up=R()<0.65?-1:1,e=[x+RR(R,-20,20),y+up*RR(R,18,34)];LS(s,sol,[[x,y],e]);
    for(var l=0;l<RI(R,2,3);l++){var a=RR(R,0,TAU),Ln=RR(R,16,22);lf(s,sol,e,[e[0]+Math.cos(a)*Ln,e[1]+Math.sin(a)*Ln],RR(R,5,7),R()<0.4?1.6:0,RR(R,0,180));}
    if(R()<0.6){LY(s,sol,EP(x+RR(R,-6,6),y+7,4,5),1,40);}}
  var bg=[];for(var t2=0;t2<RI(R,2,3);t2++){var x2=RR(R,20,260),w=RR(R,12,20);bg.push([[x2,4],[x2,196]],[[x2+w,196],[x2+w,4]]);H(bg,RP(x2,4,x2+w*0.5,196),2.4,90);}
  for(var m=0;m<RI(R,10,14);m++){var mx=RR(R,10,290),my=RR(R,10,190);bg.push(poly(lens([mx,my],[mx+RR(R,-16,16),my+RR(R,-12,12)],4)));}
  behind(s,bg,sol);return rowsBG(s,sol,R);});

S('Caiman in a lagoon',['Two Eyes and a Snout','Still Water, Not Empty','Lagoon at Dusk','Waiting Under the Hyacinth','Armour at the Waterline'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,108,116),hx=150+f*RR(R,40,60);
  var sn=[[hx+f*80,wy-4],[hx+f*86,wy-9],[hx+f*80,wy-15],[hx+f*42,wy-17],[hx+f*14,wy-26],[hx-f*6,wy-32],[hx-f*22,wy-24],[hx-f*40,wy-14],[hx-f*40,wy]];
  var e1=EP(hx-f*6,wy-34,8,6);eye(s,hx-f*6,wy-35,2.6);LY(s,sol,e1,0);LY(s,sol,EP(hx+f*76,wy-15,4,2.5),0);
  var o=sol.slice();var teeth=[];for(var x=hx+f*72;f>0?x>hx:x<hx;x-=f*6)teeth.push([x,wy-4],[x-f*3,wy-8],[x-f*6,wy-4]);behind(s,[teeth],o);
  LY(s,sol,sn,0);clipIn(s,hatch(RP(hx-90,wy-40,hx+90,wy-18),2.2,f*10),sn,o);
  var back=[];for(var i=0;i<RI(R,8,11);i++){var x2=hx-f*(46+i*13);back.push(poly([[x2,wy],[x2-f*5,wy-RR(R,7,11)],[x2-f*10,wy]]));}back.forEach(function(P){LY(s,sol,P,0);});
  var refl=[];refl.push(hatch([[hx-f*40,wy+3],[hx+f*84,wy+3],[hx+f*60,wy+26],[hx-f*40,wy+20]],2.2,0));
  for(var p=0;p<RI(R,4,6);p++){var px=RR(R,20,280),py=RR(R,wy+20,180),r=RR(R,10,16),a0=RR(R,0,TAU),P=arc(px,py,r,r*0.3,a0+0.35,a0+TAU-0.05).concat([[px,py]]);LY(s,sol,P,0);}
  for(var h=0;h<RI(R,3,4);h++){var hx2=RR(R,20,280);if(Math.abs(hx2-hx)<70)continue;var c=[hx2,wy+2];for(var k=0;k<5;k++){var a=-PI*0.1-k*PI*0.2;lf(s,sol,c,[c[0]+Math.cos(a)*14,c[1]+Math.sin(a)*12],4,0);}LY(s,sol,EP(c[0],c[1]-16,4,6),1,0);}
  var bg=[];refl.forEach(function(r2){A(bg,r2);});var fb=wy-RR(R,44,52);reedBed(bg,R,4,80,fb+2,24,46,RI(R,6,8));reedBed(bg,R,220,296,fb+2,24,46,RI(R,6,8));
  bg.push([[4,fb],[296,fb]]);bg.push(waterS(R,4,296,fb+5,195,RR(R,5.5,6.5),1.1));
  var tl=[];for(var x3=4;x3<=296;x3+=RR(R,8,14))tl.push([x3,fb-RR(R,18,34)]);bg.push([[4,fb]].concat(tl).concat([[296,fb]]));H(bg,[[4,fb]].concat(tl).concat([[296,fb]]),2.6,f*30);
  return fin(s,R,bg,sol,fb-30);});

S('Terrapins on a log',['Sunning in a Stack','Three on the Snag','Shell to Shell','Warm Bark, Cool Water','Basking Order'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,136,144),l0=[150-f*140,wy+6],l1=[150+f*130,wy-RR(R,40,52)];
  function terr(t,sz,up){var c=lerp(l0,l1,t),dx=l1[0]-l0[0],dy=l1[1]-l0[1],L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=uy*f,ny=-ux*f;if(ny>0){nx=-nx;ny=-ny;}
    var base=[c[0]+nx*6,c[1]+ny*6],hd=[base[0]+ux*sz*1.5*up+nx*sz*0.4,base[1]+uy*sz*1.5*up+ny*sz*0.4];
    eye(s,hd[0]+ux*up*2,hd[1]-2,1.2);var head=EP(hd[0],hd[1],sz*0.35,sz*0.24);LY(s,sol,head,0);
    var neck=[[base[0]+ux*sz*0.8*up,base[1]+uy*sz*0.8*up],[hd[0]-ux*up*3,hd[1]+2],[hd[0]-ux*up*3,hd[1]-2],[base[0]+ux*sz*0.7*up+nx*sz*0.3,base[1]+uy*sz*0.7*up+ny*sz*0.3]];LY(s,sol,neck,0.9,0);
    var shell=[];for(var i=0;i<=20;i++){var a=PI*i/20,x=Math.cos(a)*sz,y=Math.sin(a)*sz*0.62;shell.push([base[0]-ux*x+nx*y,base[1]-uy*x+ny*y]);}
    var o=sol.slice(),sc=[];for(var k=-1;k<=1;k++){var m=[base[0]+ux*k*sz*0.45+nx*sz*0.35,base[1]+uy*k*sz*0.45+ny*sz*0.35];sc.push(poly([[m[0]-sz*0.2,m[1]],[m[0]-sz*0.1,m[1]-sz*0.15],[m[0]+sz*0.1,m[1]-sz*0.15],[m[0]+sz*0.2,m[1]],[m[0]+sz*0.1,m[1]+sz*0.13],[m[0]-sz*0.1,m[1]+sz*0.13]]));}
    behind(s,sc,o);LY(s,sol,shell,0);clipIn(s,hatch(shell,2.2,30),shell,o.concat(sc.map(function(p){return p.slice(0,-1);})));
    var rim=[[base[0]-ux*sz,base[1]-uy*sz],[base[0]+ux*sz,base[1]+uy*sz]];LY(s,sol,[rim[0],rim[1],[rim[1][0]-nx*2,rim[1][1]-ny*2],[rim[0][0]-nx*2,rim[0][1]-ny*2]],0);
    [-0.6,0.6].forEach(function(q){var lp=[base[0]+ux*q*sz,base[1]+uy*q*sz];LY(s,sol,[[lp[0]-3,lp[1]],[lp[0]+q*4,lp[1]+5],[lp[0]+3,lp[1]]],0);});}
  terr(0.74,RR(R,19,21),1);terr(0.5,RR(R,24,26),1);terr(0.24,RR(R,29,31),-1);
  var LG=tube(curve([l0,lerp(l0,l1,0.5),l1],8),function(u){return 9-u*3;});var o=sol.slice();LY(s,sol,LG.P,0);clipIn(s,[zz(Math.min(l0[0],l1[0]),Math.max(l0[0],l1[0]),Math.min(l0[1],l1[1])-12,Math.max(l0[1],l1[1])+12,3.4)],LG.P,o);
  var st=[l1[0]-f*4,l1[1]];LY(s,sol,EP(st[0],st[1],5,9),0);LY(s,sol,EP(st[0],st[1],2,4),0);
  var br=lerp(l0,l1,0.6);LS(s,sol,[br,[br[0]+f*14,br[1]-30],[br[0]+f*22,br[1]-34]]);
  var bg=[];bg.push(hatch([[l0[0],wy+6],[l1[0],wy+6],[l1[0],wy+20],[l0[0],wy+26]],2.4,0));reedBed(bg,R,f>0?230:4,f>0?296:70,wy,40,80,RI(R,5,7));
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5.5,6.5),1));bg=[].concat.apply([],bg.map(function(x){return Array.isArray(x[0][0])?x:[x];}));
  var tl=[];for(var x3=4;x3<=296;x3+=RR(R,10,16))tl.push([x3,wy-RR(R,30,56)]);var TL=[[4,wy]].concat(tl).concat([[296,wy]]);bg.push(TL);H(bg,TL,2.8,f*40);
  return fin(s,R,bg,sol,wy-50);});

S('Fulmars on a cliff ledge',['Stiff Wings, Tube Nose','Ledge Neighbours','North Atlantic Lodgers','Cackle on the Stack','Thrift and Guano'],function(R){
  var s=[],sol=[],f=sgn(R),cx0=f>0?4:296,ce=150+f*RR(R,40,60),wy=RR(R,168,174);
  var edge=[[ce,4]];for(var y=4;y<=wy;y+=RR(R,10,16))edge.push([ce+f*RR(R,-10,12)+f*(y-4)*0.12,y]);edge.push([ce+f*30,wy]);
  var cliff=[[cx0,4]].concat(edge).concat([[cx0,wy]]);
  var ledges=[RR(R,52,62),RR(R,98,108),RR(R,140,150)];
  ledges.forEach(function(ly,i){var x=interpY(edge.map(function(p){return [p[1],p[0]];}),ly),bx=x-f*RR(R,24,40)-f*i*10;
    var sz=RR(R,13,15),fd=i%2?f:-f;var body=birdS(s,sol,R,bx,ly,sz,fd,{bill:0.2,bl:0.35,wg:2.2});
    var hc=[bx+fd*sz*0.95,ly-sz*1.2-sz*0.75];LY(s,sol,[[hc[0]+fd*sz*0.4,hc[1]-2],[hc[0]+fd*sz*0.7,hc[1]-3],[hc[0]+fd*sz*0.7,hc[1]],[hc[0]+fd*sz*0.4,hc[1]]],0);
    var lg=[[x+f*2,ly],[bx-f*60,ly],[bx-f*64,ly+8],[x+f*4,ly+7]];LY(s,sol,lg,2,0);
    for(var t=0;t<RI(R,2,3);t++){var tx=bx+fd*RR(R,24,34)*(t%2?1:-1);LS(s,sol,tufts(tx-8,tx+8,ly,6,R));LY(s,sol,scallop(tx,ly-8,4,3,6,0.3),0);}});
  var strata=[];for(var yy=10;yy<wy;yy+=RR(R,7,10)){var row=[];for(var x2=cx0;f>0?x2<ce+40:x2>ce-40;x2+=f*RR(R,10,18))row.push([x2,yy+RR(R,-1.5,1.5)]);strata.push(row);}
  var cr=[];for(var c=0;c<RI(R,5,7);c++){var x4=RR(R,Math.min(cx0,ce),Math.max(cx0,ce)),y4=RR(R,8,wy-10);cr.push([[x4,y4],[x4+RR(R,-4,4),y4+RR(R,12,24)]]);}
  clipIn(s,strata.concat(cr),cliff,sol.slice());LY(s,sol,cliff,0);
  var stk=150+f*RR(R,100,120),sk=[[stk-14,wy],[stk-10,wy-60],[stk-2,wy-70],[stk+8,wy-62],[stk+14,wy]];LY(s,sol,sk,2.6,f*60);
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.1));
  return fin2(s,R,bg,sol,wy-1);});

S('Snipe in the marsh',['Stripes in the Sedge','Bill Like a Probe','Drumming Ground','Hiding in Plain Stripes','Wet Meadow, First Light'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,148,156),x=150+f*RR(R,-10,10),sz=RR(R,22,25);
  var body=birdS(s,sol,R,x,gy,sz,f,{bill:0.35,bl:1.9,wg:2});
  var hc=[x+f*sz*0.95,gy-sz*1.2-sz*0.75],o=sol.slice();
  behind(s,[[[hc[0]-f*sz*0.4,hc[1]-sz*0.18],[hc[0]+f*sz*0.4,hc[1]-sz*0.18]],[[hc[0]-f*sz*0.4,hc[1]+sz*0.05],[hc[0]+f*sz*0.1,hc[1]+sz*0.05]]],o);
  var st=[];for(var k=0;k<4;k++){var y=gy-sz*1.2-sz*0.6+k*sz*0.22;st.push([[x+f*sz*0.6,y],[x-f*sz*1.4,y+sz*0.1]]);}clipIn(s,st,body,[]);
  var pool=blob([[x-90,gy+8],[x-20,gy+4],[x+60,gy+10],[x+90,gy+22],[x+10,gy+28],[x-80,gy+24]],6);var o2=sol.slice();clipIn(s,[waterS(R,4,296,gy+6,gy+30,3,0.6)],pool,o2);LY(s,sol,pool,0);
  var refl=[];refl.push([[x-f*10,gy+8],[x+f*14,gy+8]]);behind(s,refl,sol);
  for(var t=0;t<RI(R,7,9);t++){var tx=RR(R,10,290);if(Math.abs(tx-x)<40)continue;var tb=gy+RR(R,-4,30),h=RR(R,20,40),p=[[tx-10,tb]];for(var i=0;i<7;i++){var a=-PI*0.85+i*PI*0.7/6;p.push([tx+Math.cos(a)*h*0.4+RR(R,-2,2),tb-h*RR(R,0.6,1)*Math.abs(Math.sin(a))],[tx-6+i*2,tb]);}p.push([tx+10,tb]);LS(s,sol,p);}
  var bg=[];reedBed(bg,R,4,296,gy-6,30,70,RI(R,14,18));gnd(bg,R,gy-6,RR(R,4,5));hills(bg,R,gy-8,RR(R,14,22),4.4);
  return fin(s,R,bg,sol,gy-26);});

S('Sunbird at an aloe',['Nectar on the Spike','Iridescent, Quick','Bill to the Tube','Winter Aloes in Flower','Coral Bells and a Bird'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,176,182),ax=150-f*RR(R,6,20),top=RR(R,26,34),stem=[[ax,gy-50],[ax+f*4,(gy-50+top+60)/2],[ax+f*8,top+60]];
  var ft=stem[2],bells=[];for(var i=0;i<RI(R,14,18);i++){var t=i/16,y=top+t*58,w=6+t*6,sd=i%2?1:-1,c=[ft[0]+sd*w*0.6,y],a=PI/2+sd*0.4*(1-t);bells.push(lens(c,[c[0]+Math.cos(a)*14*sd*0.3,c[1]+14],3));}
  var bd=[ft[0]-f*18,top+40],sz=RR(R,11,13);var by=bd[1],perch=[ft[0]-f*2,top+52];
  var hc=[bd[0]+f*sz*0.9,by-sz*1.1];eye(s,hc[0]+f*2,hc[1]-1,1.4);
  var bill=quad([hc[0]+f*sz*0.4,hc[1]],[hc[0]+f*sz*1.4,hc[1]+2],[hc[0]+f*sz*1.9,hc[1]+sz*0.7],8);var BL=bill.concat([[bill[bill.length-1][0]-f*1,bill[bill.length-1][1]-0.5]]).concat(quad([hc[0]+f*sz*1.8,hc[1]+sz*0.65],[hc[0]+f*sz*1.3,hc[1]+3.5],[hc[0]+f*sz*0.4,hc[1]+3],8).slice(1));LY(s,sol,BL,0);
  var head=EP(hc[0],hc[1],sz*0.5,sz*0.45);LY(s,sol,head,1,f*30);
  var body=blob([[bd[0]+f*sz*0.9,by-sz*0.8],[bd[0]-f*sz*0.2,by-sz*0.9],[bd[0]-f*sz*1.1,by-sz*0.1],[bd[0]-f*sz*0.6,by+sz*0.5],[bd[0]+f*sz*0.6,by+sz*0.4]],5);
  var wing=blob([[bd[0]+f*sz*0.3,by-sz*0.6],[bd[0]-f*sz*1.2,by-sz*0.4],[bd[0]-f*sz*0.6,by+sz*0.1],[bd[0]+f*sz*0.2,by]],4);LY(s,sol,wing,1.3,f*40);
  LY(s,sol,body,0);clipIn(s,hatch(RP(bd[0]-sz*1.2,by-sz,bd[0]+sz*1.2,by-sz*0.3),1.6,f*80),body,[]);
  var tl=[[bd[0]-f*sz*0.9,by+sz*0.1],[bd[0]-f*sz*3.2,by+sz*1.4],[bd[0]-f*sz*3.3,by+sz*1.2],[bd[0]-f*sz*0.8,by-sz*0.2]];LY(s,sol,tl,0);
  LS(s,sol,[[bd[0],by+sz*0.4],perch]);LS(s,sol,[[bd[0]+f*3,by+sz*0.4],perch]);
  bells.forEach(function(P){LY(s,sol,P,0);});LS(s,sol,[ft,[ft[0],top-4]]);limb(s,sol,stem,2.4,1.6,0);
  var c=[ax,gy-26];for(var k=0;k<RI(R,9,12);k++){var a=-PI+k*PI/(10)+RR(R,-0.1,0.1),L=RR(R,44,62),tip=[c[0]+Math.cos(a)*L,c[1]+Math.sin(a)*L*0.75];var lw=lens(c,tip,RR(R,6,8));var sp=[];for(var q=2;q<lw.length/2;q+=3)sp.push(lw[q],[lw[q][0]+Math.cos(a-0.6)*2.5,lw[q][1]+Math.sin(a-0.6)*2.5],lw[q+1]||lw[q]);LY(s,sol,lw,R()<0.4?1.8:0,RR(R,0,90));if(sp.length)LS(s,sol,sp);}
  var bg=[];gnd(bg,R,gy-8,RR(R,4,5));for(var r=0;r<RI(R,3,5);r++){var rx=RR(R,10,290);bg.push(scallop(rx,gy-14,RR(R,10,18),RR(R,6,9),7,0.2));}hills(bg,R,gy-10,RR(R,30,50),4.2);
  return fin(s,R,bg,sol,gy-40);});

S('Shrike on a thorn bush',['Bandit Mask','Sentry on the Blackthorn','Watching the Verge','Hook-Billed Lookout','Sloes and Spines'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,174,180),bx=150+f*RR(R,-6,10),bt=RR(R,70,80),sz=RR(R,17,19);
  var perch=[bx,bt];var body=birdS(s,sol,R,bx-f*4,bt,sz,f,{bill:0.25,bl:0.32,wg:1.9});
  var hc=[bx-f*4+f*sz*0.95,bt-sz*1.2-sz*0.75],mask=[[hc[0]-f*sz*0.55,hc[1]-2],[hc[0]+f*sz*0.5,hc[1]-3],[hc[0]+f*sz*0.5,hc[1]+3],[hc[0]-f*sz*0.5,hc[1]+3]];clipIn(s,hatch(mask,0.9,0),EP(hc[0],hc[1],sz*0.5,sz*0.5),[]);
  var tl=[[bx-f*(sz*1.3),bt-sz*1.3],[bx-f*(sz*3),bt-sz*0.1],[bx-f*(sz*2.6),bt+sz*0.3],[bx-f*sz*1.1,bt-sz*0.8]];LY(s,sol,tl,1.8,f*40);
  var tw=[];function br(p,a,L,d){if(d>3||L<10)return;var e=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L];tw.push([p,e]);var m=lerp(p,e,0.5);tw.push([m,[m[0]+Math.cos(a+1.2)*5,m[1]+Math.sin(a+1.2)*5],m]);
    br(e,a-RR(R,0.3,0.7),L*RR(R,0.62,0.78),d+1);br(e,a+RR(R,0.3,0.7),L*RR(R,0.62,0.78),d+1);}
  for(var k=0;k<RI(R,4,5);k++){var x0=bx+RR(R,-30,30);br([x0,gy],-PI/2+RR(R,-0.7,0.7),RR(R,40,54),0);}
  tw.forEach(function(t){LS(s,sol,t);});
  for(var b=0;b<RI(R,7,9);b++){var t=pick(R,tw),e=t[t.length-1];if(e[1]<bt+4&&Math.abs(e[0]-bx)<20)continue;LY(s,sol,EP(e[0],e[1]+3,2.6,2.6),1,30);}
  var bg=[];gnd(bg,R,gy-4,RR(R,4.4,5.4));for(var c=0;c<RI(R,6,9);c++){var cx=RR(R,6,294);bg.push(tufts(cx-10,cx+10,gy-4,RR(R,6,10),R));}
  hills(bg,R,gy-6,RR(R,26,40),4.4);var hh=[];for(var hx=4;hx<296;hx+=RR(R,26,40)){bg.push(scallop(hx+14,gy-30,RR(R,12,18),RR(R,6,9),8,0.15));}
  return fin(s,R,bg,sol,gy-42);});

S('Jackdaws on a chimney',['Pale Eyes on the Pots','Roof Committee','Chack from the Stack','Grey Napes, Cold Morning','The Sweep Is Late'],function(R){
  var s=[],sol=[],f=sgn(R),ry=RR(R,94,100),cx=150+f*RR(R,10,30),cw=RR(R,56,64),ct=RR(R,58,64);
  var pots=[];var np=3;for(var i=0;i<np;i++){var px=cx-cw/2+(i+0.5)*cw/np;pots.push(px);}
  var birds=[[pots[0],ct-20,1],[pots[2],ct-20,-1],[cx+f*(cw/2+RR(R,40,60)),ry-0.5,-f]];
  birds.forEach(function(B,i){var sz=RR(R,12,13.5);var body=birdS(s,sol,R,B[0],B[1],sz,B[2]*f,{bill:0.2,bl:0.3,wg:2});var hc=[B[0]+B[2]*f*sz*0.95,B[1]-sz*1.2-sz*0.75];
    clipIn(s,hatch(RP(hc[0]-10,hc[1]-10,hc[0]+10,hc[1]+10),1.2,45),EP(hc[0],hc[1],sz*0.48,sz*0.48),[]);LY(s,sol,EP(hc[0]+B[2]*f*2,hc[1]-1,1.8,1.8),0);
    clipIn(s,hatch(RP(B[0]-30,B[1]-40,B[0]+30,B[1]),1.6,B[2]*f*30),body,[]);});
  pots.forEach(function(px,i){if(i===1)LY(s,sol,EP(px,ct-21,6,2),0);var P=[[px-7,ct],[px-5,ct-20],[px+5,ct-20],[px+7,ct]];LY(s,sol,P,0);LY(s,sol,RP(px-8,ct-22,px+8,ct-19),0);LS(s,sol,[[px-6,ct-8],[px+6,ct-8]]);});
  var cap=RP(cx-cw/2-4,ct,cx+cw/2+4,ct+6);LY(s,sol,cap,0);var st=RP(cx-cw/2,ct+6,cx+cw/2,ry+20);behind(s,[brickS(cx-cw/2,ct+6,cx+cw/2,ry+20,RR(R,10,12),RR(R,5,6))],sol.slice());LY(s,sol,st,0);
  var roof=[[4,ry],[296,ry],[296,196],[4,196]];var o=sol.slice();var sl=[];for(var y=ry+5;y<196;y+=RR(R,6,7)){var row=[[4,y]];for(var x=4+RR(R,0,8);x<296;x+=RR(R,12,16))row.push([x,y],[x,y-5],[x,y]);row.push([296,y]);sl.push(row);}behind(s,[serp(sl)],o);LY(s,sol,roof,0);
  LY(s,sol,RP(4,ry-3,296,ry),0);
  var ax=cx-f*(cw/2+RR(R,50,70)),am=[[ax,ry],[ax,ry-80]];LS(s,sol,am);for(var a=0;a<5;a++){var yy=ry-78+a*6,w=18-a*2.5;LS(s,sol,[[ax-w,yy],[ax+w,yy]]);}
  var bg=[];for(var hb=0;hb<RI(R,3,4);hb++){var hx=RR(R,4,280),hw=RR(R,30,50),hh=RR(R,20,40);bg.push([[hx,ry],[hx,ry-hh],[hx+hw/2,ry-hh-14],[hx+hw,ry-hh],[hx+hw,ry]]);H(bg,[[hx,ry],[hx,ry-hh],[hx+hw,ry-hh],[hx+hw,ry]],3,90);}
  return fin(s,R,bg,sol,ry-4);});

S('Motmot on a branch',['Racquet Tail Ticking','Pendulum in the Shade','Turquoise Brow','Rainforest Metronome','Swinging Its Tail'],function(R){
  var s=[],sol=[],f=sgn(R),by=RR(R,82,90),br=curve([[4,by+RR(R,6,12)],[120,by],[296,by-RR(R,6,14)]],8),x=150+f*RR(R,-10,10),b=interpY(br,x),sz=RR(R,17,19);
  var body=birdS(s,sol,R,x,b,sz,f,{bill:0.25,bl:0.6,wg:2});var hc=[x+f*sz*0.95,b-sz*1.2-sz*0.75];
  clipIn(s,hatch([[hc[0]-f*sz*0.5,hc[1]-1],[hc[0]+f*sz*0.4,hc[1]-2],[hc[0]+f*sz*0.4,hc[1]+3],[hc[0]-f*sz*0.6,hc[1]+4]],0.9,0),EP(hc[0],hc[1],sz*0.5,sz*0.5),[]);
  var sw=RR(R,-0.25,0.25),root=[x-f*sz*1.2,b-sz*0.9],end=[root[0]-f*Math.sin(sw)*70,root[1]+Math.cos(sw)*70];
  var shaft=tube([root,lerp(root,end,0.5),end],function(u){return u<0.5?3:0.8;});LY(s,sol,shaft.P,0);
  var rk=[end[0],end[1]+6];LY(s,sol,blob([[rk[0]-6,rk[1]-8],[rk[0]+6,rk[1]-8],[rk[0]+5,rk[1]+8],[rk[0],rk[1]+11],[rk[0]-5,rk[1]+8]],4),1.3,40);
  var B=tube(br,function(u){return 5-u*2;});LY(s,sol,B.P,0);clipIn(s,hatch(B.P,2.2,f*20),B.P,[]);
  for(var k=0;k<RI(R,3,5);k++){var vx=RR(R,10,290),vy=interpY(br,vx);if(Math.abs(vx-x)<30)continue;var v=curve([[vx,vy],[vx+RR(R,-12,12),vy+50],[vx+RR(R,-8,8),vy+100],[vx+RR(R,-6,6),196]],6);LS(s,sol,v);
    for(var l=12;l<v.length;l+=RI(R,10,14)){var sd=l%2?1:-1;lf(s,sol,v[l],[v[l][0]+sd*RR(R,12,16),v[l][1]+RR(R,2,8)],RR(R,3.5,5),0);}}
  for(var m=0;m<RI(R,4,6);m++){var mx=RR(R,10,290),my=RR(R,110,190),mw=RR(R,20,30),a=RR(R,-PI*0.9,-PI*0.1),tip=[mx+Math.cos(a)*mw*2,my+Math.sin(a)*mw*1.4];
    var LF=lens([mx,my],tip,mw*0.5),o=sol.slice();var vn=[];for(var q=0.2;q<0.9;q+=0.15){var c=lerp([mx,my],tip,q);vn.push(c,[c[0]+Math.cos(a+1)*mw*0.4,c[1]+Math.sin(a+1)*mw*0.4],c,[c[0]+Math.cos(a-1)*mw*0.4,c[1]+Math.sin(a-1)*mw*0.4],c);}behind(s,[[[mx,my],tip],vn],o);LY(s,sol,LF,0);LS(s,sol,[[mx,my],[mx+RR(R,-4,4),196]]);}
  var bg=[];for(var t2=0;t2<RI(R,3,4);t2++){var x2=RR(R,10,270),w=RR(R,10,18);bg.push([[x2,4],[x2,196]],[[x2+w,196],[x2+w,4]]);H(bg,RP(x2,4,x2+w*0.5,196),2.4,90);}
  behind(s,bg,sol);return rowsBG(s,sol,R);});

S('Marlin breaking the surface',['Bill First Into Air','Sail Up, Tail Down','Blue Water Leap','The Long Fight Avoided','Spray and Stripes'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,140,148),a=-RR(R,0.45,0.65),tl=[150-f*RR(R,40,50),wy+8],L=RR(R,150,166),nose=[tl[0]+f*Math.cos(a)*L,tl[1]+Math.sin(a)*L];
  var bill=[nose[0]+f*Math.cos(a)*44,nose[1]+Math.sin(a)*44];
  var F=fishP(nose,tl,RR(R,30,34),0.5);var o=sol.slice();
  eye(s,nose[0]-f*Math.cos(a)*16,nose[1]-Math.sin(a)*16-5,2.8);
  LY(s,sol,[[nose[0],nose[1]-3],bill,[nose[0],nose[1]+3]],0);
  var stripes=[];for(var k=0;k<RI(R,9,12);k++){var t=0.25+k*0.055,c=lerp(nose,tl,t);stripes.push([[c[0]-f*Math.sin(a)*-30,c[1]-30],[c[0]+f*2,c[1]+30]]);}
  var gill=arc(nose[0]-f*Math.cos(a)*30,nose[1]-Math.sin(a)*30,8,16,f>0?-1:PI-1,f>0?1:PI+1);behind(s,[gill],o);
  var sail=[lerp(nose,tl,0.25),[lerp(nose,tl,0.32)[0]-f*4,lerp(nose,tl,0.32)[1]-RR(R,38,46)],[lerp(nose,tl,0.55)[0],lerp(nose,tl,0.55)[1]-RR(R,26,32)],[lerp(nose,tl,0.7)[0],lerp(nose,tl,0.7)[1]-14],lerp(nose,tl,0.7)];
  var pec=[lerp(nose,tl,0.3),[lerp(nose,tl,0.3)[0]-f*20,lerp(nose,tl,0.3)[1]+34],[lerp(nose,tl,0.36)[0],lerp(nose,tl,0.36)[1]+6]];
  LY(s,sol,pec,1.4,f*50);LY(s,sol,F.P,0);var back=F.top.concat(F.top.map(function(p,i){return lerp(p,F.bot[i],0.45);}).reverse());clipIn(s,hatch(back,2.4,f*15).concat(stripes),F.P,o);
  DL(s,sol,sail,[rays(sail,lerp(nose,tl,0.45),7)],0);
  var sp=[];for(var i=0;i<RI(R,9,12);i++){var x=tl[0]+RR(R,-46,46),h=RR(R,10,34);sp.push(lens([x,wy],[x+RR(R,-10,10),wy-h],RR(R,1.6,3)));}sp.forEach(function(P){LY(s,sol,P,0);});
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,3.6,4.2),1.3));bg.push(scallop(tl[0],wy+3,48,5,10,0.3));var cl=[];for(var c=0;c<RI(R,2,3);c++){var cx=RR(R,30,270),cy2=RR(R,30,60);var CP=scallop(cx,cy2,RR(R,24,36),RR(R,8,12),8,0.2);bg.push(CP);}
  return fin2(s,R,bg,sol,wy-1);});

// ---- batch 34 chunk B: plants, gardens, lanes, coast, boats ----
S('Olive grove on a hill',['Silver Side of the Leaves','Terraces and Old Trunks','Grove Above the Sea','Three Hundred Harvests','Midday Under the Olives'],function(R){
  var s=[],sol=[],f=sgn(R),bg=[];
  function olive(x,b,sz){var tr=[[x-sz*0.18,b],[x-sz*0.3,b-sz*0.5],[x-sz*0.1,b-sz*0.9],[x+sz*0.05,b-sz*0.6],[x+sz*0.25,b-sz*0.95],[x+sz*0.12,b-sz*0.45],[x+sz*0.3,b]];
    var o=sol.slice();var cn=scallop(x+RR(R,-2,2),b-sz*1.28,sz*1.12,sz*0.5,RI(R,8,10),0.16);cn.pop();
    LY(s,sol,cn,0);clipIn(s,[zz(x-sz*1.4,x+sz*1.4,b-sz*1.3,b-sz*0.7,sz>18?2.6:3.4)],cn,o);
    var o2=sol.slice();behind(s,[[[x-sz*0.1,b-sz*0.3],[x-sz*0.15,b-sz*0.8]],[[x+sz*0.12,b-sz*0.2],[x+sz*0.18,b-sz*0.7]]],o2);LY(s,sol,tr,1.4,f*70);}
  var rowsY=[RR(R,178,184),RR(R,140,146),RR(R,112,118)];
  [[0,RR(R,30,34)],[1,RR(R,21,24)],[2,RR(R,16,18)]].forEach(function(q){var y=rowsY[q[0]],sz=q[1],n=Math.floor(280/(sz*2.6));for(var i=0;i<n;i++){var x=14+(i+0.5+(q[0]%2)*0.3)*(272/n)+RR(R,-4,4);if(x>290)continue;olive(x,y,sz);}
    var wl=[];for(var x2=4;x2<296;x2+=RR(R,8,12))wl.push([x2,y+2],[x2+4,y+2],[x2+4,y+6],[x2+8,y+6]);behind(s,[wl.concat([[296,y+2]])],sol);});
  for(var g=0;g<3;g++){var y0=rowsY[g]+6,y1=g?rowsY[g-1]-4:196;bg.push(rows(4,296,y0+2,y1,RR(R,5,6.5)));}
  var town=[];var tx=150+f*RR(R,60,100),ty=RR(R,94,100);for(var h=0;h<RI(R,5,7);h++){var hx=tx+(h-3)*12,hh=RR(R,8,14);town.push(rect(hx,ty-hh,hx+10,ty));}A(bg,town);
  bg.push([[4,ty]].concat(curve([[4,ty-RR(R,10,20)],[100,ty-RR(R,30,46)],[200,ty-RR(R,20,30)],[296,ty-RR(R,6,14)]],8)).concat([[296,ty]]));H(bg,[[4,ty+4],[296,ty+4],[296,ty+10],[4,ty+10]],2,0);
  return fin(s,R,bg,sol,ty-40);});

S('Espalier pear on a wall',['Trained Since Planting','Four Tiers on Brick','South Wall, Warm Fruit','Candelabra of Pears','Wired and Patient'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,176,180),cx=150+f*RR(R,-8,8),tiers=RI(R,4,5),top=RR(R,34,40),gap=(gy-24-top)/tiers;
  var trunk=[[cx-4,gy],[cx-3,top],[cx+3,top],[cx+4,gy]];
  var arms=[];for(var i=0;i<tiers;i++){var y=gy-24-i*gap,w=RR(R,110,128)-i*4;[-1,1].forEach(function(sd){arms.push([[cx,y],[cx+sd*12,y-4]].concat(quad([cx+sd*12,y-4],[cx+sd*w*0.5,y-6],[cx+sd*w,y-5],10)));});}
  var fruits=[];arms.forEach(function(a){for(var k=0;k<RI(R,1,2);k++){var p=a[RI(R,4,a.length-1)];var c=[p[0],p[1]+12];fruits.push(c);}});
  fruits.forEach(function(c){var P=blob([[c[0],c[1]-8],[c[0]+3.5,c[1]-3],[c[0]+5.5,c[1]+5],[c[0],c[1]+8],[c[0]-5.5,c[1]+5],[c[0]-3.5,c[1]-3]],4);LS(s,sol,[[c[0],c[1]-8],[c[0],c[1]-12]]);LY(s,sol,P,0);});
  arms.forEach(function(a){for(var k=3;k<a.length-1;k+=RI(R,6,8)){var p=a[k],sd=R()<0.5?-1:1;lf(s,sol,p,[p[0]+RR(R,-8,8),p[1]+sd*RR(R,9,12)],3,0);}var T=tube(a,function(u){return 2.6-u*1.4;});LY(s,sol,T.P,0);});
  LY(s,sol,trunk,1.6,90);
  var wires=[];for(var i2=0;i2<tiers;i2++){var y2=gy-24-i2*gap-5;wires.push([[14,y2],[286,y2]]);}behind(s,wires,sol);
  var bed=[[4,gy],[296,gy],[296,196],[4,196]];LY(s,sol,bed,0);clipIn(s,[furrowsS()],bed,[]);
  function furrowsS(){var p=[],d=1;for(var y=gy+4;y<196;y+=4){var w=[];for(var x=4;x<=296;x+=6)w.push([x,y+(x/6%2?1:-1)]);if(d<0)w.reverse();A(p,w);d=-d;}return p;}
  for(var t=0;t<RI(R,3,5);t++){var tx=RR(R,14,286);if(Math.abs(tx-cx)<20)continue;LS(s,sol,tufts(tx-12,tx+12,gy,RR(R,6,10),R));}
  var cop=[[4,12],[296,12]];behind(s,[cop,rows(4,296,16,gy-2,RR(R,7.5,8.5))],sol);LY(s,sol,RP(4,4,296,12),1.6,0);
  return s;});

S('Topiary peacock',['Clipped in Yew','A Bird Made by Shears','Hedge with a Tail','Sunday Trim','Green Plumage'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,176),cx=150+f*RR(R,-6,6),pb=gy-RR(R,40,46);
  // the bird on its clipped plinth
  var hd=[cx+f*14,pb-RR(R,92,100)];var crest=[];for(var c=-1;c<=1;c++){crest.push([hd[0]+c*4,hd[1]-6],[hd[0]+c*5,hd[1]-16]);LY(s,sol,EP(hd[0]+c*5,hd[1]-18,2.2,2.2),0);}LS(s,sol,crest);
  var head=scallop(hd[0],hd[1],8,7,8,0.1);head.pop();LY(s,sol,head,2,40);LY(s,sol,[[hd[0]+f*7,hd[1]],[hd[0]+f*14,hd[1]+3],[hd[0]+f*7,hd[1]+4]],0);
  var neck=[[hd[0]-6,hd[1]+5],[hd[0]+6,hd[1]+5],[cx+f*16,pb-42],[cx-f*4,pb-42]];var ns=scallopOutline?0:0;LY(s,sol,blob(neck,4),2.2,40);
  var body=scallop(cx-f*4,pb-24,30,22,12,0.08);body.pop();LY(s,sol,body,2.6,f*40);
  var tail=[];var tc=[cx-f*28,pb-28];for(var i=0;i<=24;i++){var a=(f>0?PI*0.55:PI*0.45)+f*i/24*PI*0.9*-1,r=86+(i%2?-6:4);tail.push([tc[0]+Math.cos(a)*r*1.05,tc[1]+Math.sin(a)*r*0.95]);}
  var T=[tc].concat(tail);var o=sol.slice();var eyes=[];for(var k=0;k<3;k++){for(var j=0;j<RI(R,5,6);j++){var a2=(f>0?PI*0.6:PI*0.4)-f*(j+0.5)/6*PI*0.85,r2=40+k*18;eyes.push(poly(EP(tc[0]+Math.cos(a2)*r2,tc[1]+Math.sin(a2)*r2*0.9,4,3.4)));}}
  behind(s,eyes.concat([rays(tail,tc,16)]),o);LY(s,sol,T,0);
  var plinth=[[cx-60,gy],[cx-56,pb],[cx+56,pb],[cx+60,gy]];LY(s,sol,plinth,0);clipIn(s,[scallopRows(cx-60,cx+60,pb+4,gy,8,6)],plinth,[]);
  var path=[[cx-30,196],[cx-16,gy],[cx+16,gy],[cx+30,196]];LY(s,sol,path,0);clipIn(s,[rows(cx-30,cx+30,gy+4,196,4)],path,[]);
  var bg=[];gnd(bg,R,gy,RR(R,3.6,4.4),0);for(var h=0;h<2;h++){var hx0=h?cx+90:4,hx1=h?296:cx-90;bg.push(RP(hx0,gy-40,hx1,gy));bg.push(scallopRows(hx0+2,hx1-2,gy-36,gy-2,8,6));}
  var cone=f>0?40:260;bg.push([[cone-14,gy-40],[cone,gy-100],[cone+14,gy-40]]);
  hills(bg,R,gy-42,RR(R,16,26),4.6);return fin(s,R,bg,sol,gy-60);});

S('Air plants on driftwood',['No Soil Required','Bromeliads on Bleached Wood','Silver Rosettes','Mist Them on Sundays','Tied with Wire'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,158);
  var dw=curve([[30,ty-6],[90,ty-28],[160,ty-18],[220,ty-44],[272,ty-30]],8),D=tube(dw,function(u){return 10-u*5+Math.sin(u*12)*2;});
  var plants=[0.2,0.48,0.78].map(function(t){return dw[Math.round(t*(dw.length-1))];});
  plants.forEach(function(p,i){var n=RI(R,9,13),L=RR(R,26,36);for(var k=0;k<n;k++){var a=-PI*0.95+k*PI*0.9/(n-1)+RR(R,-0.08,0.08),ln=L*RR(R,0.7,1.1)*(k%2?1:0.85),cur=RR(R,0.2,0.5)*(a<-PI/2?-1:1);
      var tip=[p[0]+Math.cos(a)*ln,p[1]-6+Math.sin(a)*ln];var mid=[p[0]+Math.cos(a+cur*0.3)*ln*0.55,p[1]-6+Math.sin(a+cur*0.3)*ln*0.55];
      var lfP=quad([p[0]-2,p[1]-4],[mid[0]-2,mid[1]],tip,8).concat(quad(tip,[mid[0]+2,mid[1]],[p[0]+2,p[1]-4],8).slice(1));LY(s,sol,lfP,0);}
    if(i===1){var sp=[p[0]+f*4,p[1]-40];LY(s,sol,lens([p[0],p[1]-10],sp,4),1.2,0);}});
  var wire=[];plants.forEach(function(p){wire.push(EP(p[0],p[1]-2,12,4));});wire.forEach(function(P){LY(s,sol,P,0);});
  var o=sol.slice();var gr=[];for(var g=0;g<5;g++){var row=[];for(var j=0;j<dw.length;j+=2){var l=D.L[j],r=D.R[j];row.push(lerp(l,r,0.15+g*0.17));}gr.push(curve(row,2));}
  LY(s,sol,D.P,0);clipIn(s,gr,D.P,o);
  var knot=[dw[Math.round(dw.length*0.35)][0],dw[Math.round(dw.length*0.35)][1]];LY(s,sol,EP(knot[0],knot[1],5,3.5),0);
  var shelf=[[4,ty],[296,ty]];var bg=[];tableS(bg,R,ty,'stripes');
  var win=[f>0?RR(R,176,196):RR(R,24,44),20],ww=RR(R,80,96),wh=ty-44;bg.push(rect(win[0],win[1],win[0]+ww,win[1]+wh));bg.push([[win[0]+ww/2,win[1]],[win[0]+ww/2,win[1]+wh]]);bg.push([[win[0],win[1]+wh/2],[win[0]+ww,win[1]+wh/2]]);
  bg.push(rect(win[0]-6,win[1]+wh,win[0]+ww+6,win[1]+wh+6));
  var wallP=hatch(RP(4,4,296,ty-1),RR(R,5,6),f*50);var o2=sol.concat([RP(win[0]-6,win[1],win[0]+ww+6,win[1]+wh+6)]);behind(s,bg,sol);behind(s,wallP,o2);return s;});

S('Rhubarb forcing pots',['Grown in the Dark','Lifting the Lid','Pink Stalks by Candlelight','Terracotta Bells','February Rhubarb'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,152,160),pots=[];
  var n=3;for(var i=0;i<n;i++){var cx=150+(i-1)*RR(R,84,92)+RR(R,-4,4),b=gy+(i===1?RR(R,10,16):0);pots.push([cx,b]);}
  pots.forEach(function(P,i){var cx=P[0],b=P[1],w=RR(R,30,34),h=RR(R,62,70);
    if(i===1){var lid=[cx+f*RR(R,40,46),b];var ld=[[lid[0]-14,lid[1]],[lid[0]-12,lid[1]-10],[lid[0]+12,lid[1]-10],[lid[0]+14,lid[1]]];LY(s,sol,ld,1.4,0);LY(s,sol,EP(lid[0],lid[1]-12,4,2.5),0);
      var st=[];for(var k=0;k<RI(R,5,7);k++){var x=cx+RR(R,-14,14),lean=RR(R,-14,14),tp=[x+lean,b-h-RR(R,26,44)];var S2=[[x-2,b-h+4],[tp[0]-2,tp[1]],[tp[0]+2,tp[1]],[x+2,b-h+4]];
        var lfp=scallop(tp[0]+lean*0.3,tp[1]-10,RR(R,13,17),RR(R,8,11),7,0.25);lfp.pop();LY(s,sol,lfp,0);LY(s,sol,S2,0);}}
    var pot=vaseP(cx,b,[[0,w],[h*0.45,w*0.95],[h*0.8,w*0.78],[h*0.95,w*0.5],[h,w*0.34]]);var o=sol.slice();var rings=[[[cx-w*0.75,b-h*0.55],[cx+w*0.75,b-h*0.55]],[[cx-w*0.9,b-h*0.25],[cx+w*0.9,b-h*0.25]]];behind(s,rings,o);
    if(i!==1){var top=EP(cx,b-h-6,10,3.5);LY(s,sol,top,0);LY(s,sol,EP(cx,b-h-10,3,2),0);LY(s,sol,[[cx-10,b-h-6],[cx-10,b-h],[cx+10,b-h],[cx+10,b-h-6]],0);}
    LY(s,sol,pot,0);clipIn(s,hatch(RP(f>0?cx+w*0.3:cx-w*1.3,b-h,f>0?cx+w*1.3:cx-w*0.3,b),1.8,f*75),pot,o);});
  var bg=[];gnd(bg,R,gy-2,RR(R,3.6,4.2));
  for(var l=0;l<RI(R,5,7);l++){var lx=RR(R,6,294),ly=gy-2;bg.push(scallop(lx,ly-8,RR(R,10,14),RR(R,6,8),7,0.25));}
  var fence=[];fence.push(comb(4,296,gy-34,RR(R,40,48),RR(R,10,12)));fence.push([[4,gy-60],[296,gy-60]]);A(bg,fence);
  return fin(s,R,bg,sol,gy-80);});

S('Cloches on a vegetable bed',['Bell Jars over Lettuce','Glass Hats in Frost','Early Sowings Under Glass','Row of Little Greenhouses','Kept Warm'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,128,134),n=RI(R,4,5);
  for(var i=0;i<n;i++){var t=(i+0.5)/n,cx=24+t*252+RR(R,-4,4),b=gy+18+t*40*(f>0?1:-1)+(f>0?0:40),w=RR(R,22,26)*(0.8+0.4*(b-gy)/60),h=w*1.3;
    var pl=[];for(var k=0;k<7;k++){var a=-PI+k*PI/6;pl.push(lens([cx,b-2],[cx+Math.cos(a)*w*0.65,b-2+Math.sin(a)*w*0.5],w*0.14));}
    var bell=[[cx-w,b]].concat(cubic([cx-w,b],[cx-w*1.05,b-h*0.9],[cx+w*1.05,b-h*0.9],[cx+w,b],16).slice(1));var knob=EP(cx,b-h*0.7-6,4,4);
    var o=sol.slice();var gl=[quad([cx-w*0.6,b-h*0.2],[cx-w*0.6,b-h*0.55],[cx-w*0.2,b-h*0.66],6)];behind(s,gl,o);LY(s,sol,knob,0);LS(s,sol,[[cx,b-h*0.66],[cx,b-h*0.7-2]]);
    LY(s,sol,bell,0);clipIn(s,pl.map(poly).concat(hatch(EP(cx,b-2,w*0.7,w*0.3),2,0)),bell,o.concat([knob]));}
  var bed=[[4,gy+4],[296,gy+4],[296,196],[4,196]];var o2=sol.slice();
  var pl2=[];for(var r=0;r<4;r++){var y=gy+12+r*18,row=[[4,y]];for(var x=4;x<296;x+=6)row.push([x+2,y-RR(R,2,4)],[x+4,y],[x+6,y]);pl2.push(row);}
  behind(s,[serp(pl2)],o2);LY(s,sol,bed,0);
  var edge=RP(4,gy,296,gy+4);LY(s,sol,edge,1.2,0);
  var bg=[];bg.push(brickS(4,gy-60,296,gy,RR(R,14,18),RR(R,7,8)));bg.push(RP(4,gy-66,296,gy-60));
  var dr=150-f*RR(R,60,90);bg.push(archP(dr,gy,16,34));
  return fin(s,R,bg,sol,gy-66);});

S('Kissing gate',['One at a Time','Swing and Through','Footpath to the Church','Gate in the Hawthorn','The Lane Ends Here'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),cx=150+f*RR(R,-6,6),gw=RR(R,46,52),gh=RR(R,44,50);
  var gate=[];var gx0=cx-gw/2,gx1=cx+gw/2-4;LY(s,sol,RP(gx0,gy-gh,gx0+5,gy),1.2,90);LY(s,sol,RP(gx1,gy-gh+4,gx1+5,gy-2),0);
  var bars=[[gx0+5,gy-gh+6],[gx1,gy-gh+6],[gx1,gy-gh+12],[gx0+5,gy-gh+12]];LY(s,sol,bars,0);LY(s,sol,[[gx0+5,gy-10],[gx1,gy-10],[gx1,gy-6],[gx0+5,gy-6]],0);
  for(var k=1;k<5;k++){var x=gx0+5+k*(gx1-gx0-5)/5;LY(s,sol,RP(x-1.5,gy-gh+12,x+1.5,gy-10),0);}LY(s,sol,[[gx0+5,gy-10],[gx1,gy-gh+12],[gx1,gy-gh+16],[gx0+5,gy-6]],0);
  var enc=[];var ec=[cx,gy-4],er=gw*0.62;var post=[];for(var a=0;a<=6;a++){var an=PI*(f>0?0.1:0.0)+a*PI/6,px=ec[0]+Math.cos(an+PI)*er,py=gy-2+Math.sin(an+PI)*4;post.push([px,py]);}
  post.forEach(function(p,i){LY(s,sol,RP(p[0]-3,p[1]-gh-4,p[0]+3,p[1]),i%2?1.2:0,90);});
  var rail=post.map(function(p){return [p[0],p[1]-gh+2];});LY(s,sol,rail.concat(rail.slice().reverse().map(function(p){return [p[0],p[1]+5];})),0);
  var stl=[];for(var p2=0;p2<RI(R,1,2);p2++){}
  var hedge=[];[[4,cx-er-4],[cx+er+4,296]].forEach(function(r){var P=[[r[0],gy]];for(var x=r[0];x<=r[1];x+=RR(R,10,14))P.push([x,gy-RR(R,52,66)]);P.push([r[1],gy]);P=blob(P,3).filter(function(p){return p[1]<=gy;});LY(s,sol,P,2.4,f*35);});
  var tree=[cx-f*RR(R,70,90),gy-60];var tc=scallop(tree[0],tree[1]-40,RR(R,34,40),RR(R,28,32),10,0.1);tc.pop();LY(s,sol,tc,3,f*40);LY(s,sol,RP(tree[0]-4,tree[1]-10,tree[0]+4,gy-50),0);
  var path=[[cx-20,gy],[cx+20,gy],[cx+70,196],[cx-70,196]];var o=sol.slice();LY(s,sol,path,0);clipIn(s,[rows(cx-70,cx+70,gy+4,196,RR(R,5,6))],path,o);
  var ch=[cx+f*RR(R,40,60),gy-70];var tower=RP(ch[0]-8,ch[1]-40,ch[0]+8,ch[1]);var bg=[];bg.push(tower);bg.push([[ch[0]-10,ch[1]-40],[ch[0],ch[1]-58],[ch[0]+10,ch[1]-40]]);bg.push([[ch[0],ch[1]-58],[ch[0],ch[1]-66]]);
  bg.push(RP(ch[0]+8,ch[1]-18,ch[0]+40*f,ch[1]));gnd(bg,R,gy,RR(R,4,5));hills(bg,R,gy-2,RR(R,26,36),4.4);
  return fin(s,R,bg,sol,gy-50);});

S('Signpost at a crossroads',['Four Ways, Four Miles','Which Way to the Mill','Fingers in the Snowline','Lanes Meet Here','Cast-Iron Directions'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,148,154),px=150+f*RR(R,6,20),top=RR(R,26,34);
  var finial=EP(px,top-6,5,5);LY(s,sol,finial,1,0);
  var arms=[[top+12,1,RR(R,-0.08,0.08)],[top+28,-1,RR(R,-0.12,0.12)],[top+44,1,RR(R,0.15,0.3)],[top+60,-1,RR(R,-0.3,-0.15)]];
  arms.forEach(function(A2,i){var y=A2[0],sd=A2[1]*(i<2?f:-f),L=RR(R,64,74),a=A2[2];var P=[[px,y-6],[px+sd*L,y-6],[px+sd*(L+9),y],[px+sd*L,y+6],[px,y+6]];P=rot(P,px,y,a*sd);var o=sol.slice();
    var lt=[];for(var c=0;c<RI(R,5,7);c++){var x=px+sd*(10+c*8);lt.push([x,y-2.5],[x+sd*2,y+2.5],[x+sd*4,y-2.5],[x+sd*6,y+2.5]);}behind(s,[rot(lt,px,y,a*sd)],o);LY(s,sol,P,0);});
  var post=[[px-4,gy],[px-3.5,top],[px+3.5,top],[px+4,gy]];LY(s,sol,post,1.4,90);LY(s,sol,RP(px-8,gy-10,px+8,gy),1.4,0);
  var rd=[];var vx=150-f*RR(R,0,30),vy=gy-RR(R,20,28);
  var road1=[[4,gy+8],[296,gy+2],[296,gy+22],[4,gy+30]];var road2=[[vx-6,vy],[vx+6,vy],[vx+90,196],[vx-90,196]];
  var o2=sol.slice();clipIn(s,[rows(4,296,vy,196,RR(R,5,6))],road2,o2);LY(s,sol,road2,0);clipIn(s,[rows(4,296,gy,gy+32,RR(R,5,6))],road1,o2);LY(s,sol,road1,0);
  var bg=[];gnd(bg,R,gy,RR(R,3.8,4.6));for(var h=0;h<RI(R,4,6);h++){var hx=RR(R,10,290),hb=gy-RR(R,0,4);var bp=scallop(hx,hb-8,RR(R,14,22),RR(R,8,12),8,0.15);bg.push(bp);H(bg,bp.slice(0,-1),3,40);}
  hills(bg,R,gy-4,RR(R,30,44),4.6);var fn=[];for(var t=0;t<RI(R,3,5);t++){var tx=RR(R,10,290);A(bg,pine(tx,gy-RR(R,20,30),RR(R,0.7,1)));}
  return fin(s,R,bg,sol,gy-46);});

S('Hot chestnut cart',['Roasting on the Corner','Paper Cones, Hot Hands','Smoke and Shells','Ten Pence a Bag','Winter Street Brazier'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,174,180),cx=150+f*RR(R,-10,10),cw=RR(R,120,130),ct=gy-RR(R,86,92);
  var awn=[[cx-cw/2-8,ct-60],[cx+cw/2+8,ct-60],[cx+cw/2+14,ct-46],[cx-cw/2-14,ct-46]];var oa=sol.slice();clipIn(s,[zz(cx-cw/2-14,cx+cw/2+14,ct-60,ct-46,4)],awn,oa);LY(s,sol,awn,0);var sc2=[[cx-cw/2-14,ct-46]];for(var xx=cx-cw/2-14;xx<cx+cw/2+14;xx+=10)sc2.push([xx+5,ct-40],[xx+10,ct-46]);LS(s,sol,sc2);
  [cx-cw/2-6,cx+cw/2+6].forEach(function(px){LY(s,sol,RP(px-1.5,ct-46,px+1.5,ct+30),0);});
  var pan=[[cx-34,ct-10],[cx+34,ct-10],[cx+30,ct],[cx-30,ct]];var o=sol.slice();var nuts=[];for(var i=0;i<RI(R,9,12);i++){var x=cx+RR(R,-26,26);nuts.push(poly(blob([[x-4,ct-10],[x,ct-16],[x+4,ct-10],[x,ct-8]],3)));}behind(s,nuts,o);LY(s,sol,pan,1.6,0);
  var holes=[];for(var h=0;h<5;h++)holes.push(poly(EP(cx-24+h*12,ct+8,2.4,1.6)));
  var brz=[[cx-34,ct],[cx+34,ct],[cx+30,ct+30],[cx-30,ct+30]];var o2=sol.slice();behind(s,holes,o2);LY(s,sol,brz,0);
  var chim=[[cx+f*20,ct-10],[cx+f*20,ct-46],[cx+f*28,ct-46],[cx+f*28,ct-10]];LY(s,sol,chim,1.4,90);
  var body=RP(cx-cw/2,ct+30,cx+cw/2,gy-26);LY(s,sol,body,0);clipIn(s,planks(cx-cw/2,ct+30,cx+cw/2,gy-26,5,true),body,[]);
  var wl=[cx-f*cw*0.25,gy-18];LY(s,sol,EP(wl[0],wl[1],3,3),0);LY(s,sol,EP(wl[0],wl[1],17,17),0);for(var sp=0;sp<8;sp++){var a=sp*TAU/8;LS(s,sol,[[wl[0]+Math.cos(a)*3,wl[1]+Math.sin(a)*3],[wl[0]+Math.cos(a)*16,wl[1]+Math.sin(a)*16]]);}
  var leg=[cx+f*cw*0.4,gy];LY(s,sol,RP(leg[0]-2,gy-26,leg[0]+2,gy),0);
  var hd=[[cx-f*cw/2,ct+32],[cx-f*(cw/2+40),ct+20],[cx-f*(cw/2+40),ct+24],[cx-f*cw/2,ct+36]];LY(s,sol,hd,0);
  var bags=[];for(var b=0;b<3;b++){var bx=cx+f*(cw/2-14-b*12);LY(s,sol,[[bx-5,ct+26],[bx+5,ct+26],[bx,ct+44]],1.2,0);}
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+5,196,RR(R,5,6)));var hx=4;while(hx<290){var hw=RR(R,50,70),hh=RR(R,90,120),x1=Math.min(296,hx+hw);bg.push([[hx,gy],[hx,gy-hh],[x1,gy-hh],[x1,gy]]);for(var wy=gy-hh+14;wy<gy-30;wy+=30)for(var wx=hx+8;wx<x1-14;wx+=20)bg.push(rect(wx,wy,wx+10,wy+16));hx=x1;}
  behind(s,bg,sol);return sky(s,R,RR(R,40,50),sol);});

S('Fish market stall',['On Ice Since Dawn','Mackerel, Bright Eyed','Catch of the Morning','Scales and Lemons','Shout the Price'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,178,182),ct=RR(R,112,118),x0=RR(R,22,30),x1=300-x0;
  var fish=[];for(var r=0;r<2;r++){var n=RI(R,4,5),y=ct-7+r*-13;for(var i=0;i<n;i++){var x=x0+12+(i+0.5)*(x1-x0-24)/n+RR(R,-3,3)+(r%2)*8,d=r%2?1:-1,L=RR(R,30,38);fish.push([x,y,d,L]);}}
  fish.reverse().forEach(function(F2){var x=F2[0],y=F2[1],d=F2[2],L=F2[3];var FP=fishP([x+d*L/2,y],[x-d*L/2,y],RR(R,9,11),0.5);var o=sol.slice();
    eye(s,x+d*(L/2-5),y-1,1.2);var tt=tailF([x-d*L/2,y],-d,0,8);LY(s,sol,tt,0);behind(s,[[[x+d*(L/2-9),y-4],[x+d*(L/2-10),y+3]]],o);LY(s,sol,FP.P,0);var sp=[];for(var q=-L/2+14;q<L/2-12;q+=5)sp.push([x+q,y-3],[x+q+2.5,y-1]);clipIn(s,[sp],FP.P,o);});
  for(var l=0;l<RI(R,3,5);l++){var lx=RR(R,x0+14,x1-14),ly=ct+2;LY(s,sol,EP(lx,ly-3,6,4),0);}
  var ice=[[x0,ct],[x1,ct],[x1+6,ct+10],[x0-6,ct+10]];LY(s,sol,ice,0);var tag=[[x0+30,ct+12],[x0+60,ct+12],[x0+60,ct+24],[x0+30,ct+24]];LY(s,sol,tag,0);LS(s,sol,[[x0+34,ct+18],[x0+56,ct+18]]);
  var cnt=RP(x0-6,ct+10,x1+6,gy);var oc=sol.slice();clipIn(s,[zz(x0-6,x1+6,ct+30,gy,8)],cnt,oc);LY(s,sol,cnt,0);
  var aw=[[x0-14,RR(R,40,46)],[x1+14,RR(R,40,46)],[x1+20,RR(R,58,62)],[x0-20,RR(R,58,62)]];var o2=sol.slice();
  var st=[];for(var x=x0-14;x<x1+14;x+=16)st.push([[x,aw[0][1]],[x-4,aw[3][1]]]);var val=[aw[3]];for(var xx=x0-20;xx<x1+20;xx+=12)val.push([xx+6,aw[3][1]+8],[xx+12,aw[3][1]]);
  LS(s,sol,val);clipIn(s,st.concat(hatch(aw,3,0)),aw,o2);LY(s,sol,aw,0);
  [x0-10,x1+10].forEach(function(px){LY(s,sol,RP(px-2,aw[3][1],px+2,ct+10),0);});
  var sc=[x1-30,ct-46];LS(s,sol,[[sc[0],aw[3][1]+8],[sc[0],sc[1]]]);LY(s,sol,EP(sc[0],sc[1]+6,7,7),0);LY(s,sol,[[sc[0]-12,sc[1]+20],[sc[0]+12,sc[1]+20],[sc[0]+8,sc[1]+26],[sc[0]-8,sc[1]+26]],0);
  var bg=[];bg.push([[4,gy],[296,gy]]);H(bg,[[4,gy],[296,gy],[296,196],[4,196]],3.4,0);bg.push(brickS(4,4,296,gy,RR(R,16,20),RR(R,8,9)));
  behind(s,bg,sol);return s;});

S('Station clock',['Five to the Hour','Under the Clock at Six','Platform Two, Delayed','Glass Roof, Iron Time','Meet Me Here'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),cy=RR(R,68,76),r=RR(R,34,38);
  var hr=RR(R,0,12),mn=RR(R,0,60),ah=(hr/12+mn/720)*TAU-PI/2,am=mn/60*TAU-PI/2;
  LY(s,sol,EP(cx,cy,2.4,2.4),0);LY(s,sol,[[cx-Math.cos(ah)*5,cy-Math.sin(ah)*5],[cx+Math.cos(ah+0.06)*r*0.5,cy+Math.sin(ah+0.06)*r*0.5],[cx+Math.cos(ah)*r*0.56,cy+Math.sin(ah)*r*0.56],[cx+Math.cos(ah-0.06)*r*0.5,cy+Math.sin(ah-0.06)*r*0.5]],0);
  LY(s,sol,[[cx-Math.cos(am)*6,cy-Math.sin(am)*6],[cx+Math.cos(am+0.04)*r*0.78,cy+Math.sin(am+0.04)*r*0.78],[cx+Math.cos(am)*r*0.84,cy+Math.sin(am)*r*0.84],[cx+Math.cos(am-0.04)*r*0.78,cy+Math.sin(am-0.04)*r*0.78]],0);
  var tk=[];for(var i=0;i<12;i++){var a=i/12*TAU,l=i%3?0.88:0.8;tk.push([[cx+Math.cos(a)*r*l,cy+Math.sin(a)*r*l],[cx+Math.cos(a)*r*0.95,cy+Math.sin(a)*r*0.95]]);}A(s,tk);
  LY(s,sol,EP(cx,cy,r,r),0);var bez=spiral(cx,cy,r+1,r+6,3);LY(s,sol,EP(cx,cy,r+7,r+7),0);behind(s,[bez],sol.slice(0,-1));
  var br=[[cx-4,cy-r-7],[cx-4,cy-r-24],[cx+4,cy-r-24],[cx+4,cy-r-7]];LY(s,sol,br,1,90);var bm=RP(4,cy-r-30,296,cy-r-24);LY(s,sol,bm,1.6,0);
  var tr=[];for(var x=4;x<296;x+=24){tr.push([x,cy-r-24],[x+12,cy-r-40],[x+24,cy-r-24]);}LS(s,sol,tr);LY(s,sol,RP(4,cy-r-44,296,cy-r-40),0);
  var gl=[];for(var x2=4;x2<296;x2+=14)gl.push([[x2,4],[x2,cy-r-44]]);behind(s,gl.concat([rows(4,296,6,cy-r-46,7)]),sol);
  var py=RR(R,160,166),pl=[[4,py],[296,py],[296,py+8],[4,py+8]];LY(s,sol,pl,1.2,0);
  var col=[150-f*RR(R,90,110),150+f*RR(R,90,110)];col.forEach(function(x){var C=RP(x-4,cy-r-24,x+4,py);LY(s,sol,C,0);LY(s,sol,[[x-10,cy-r-14],[x,cy-r-24],[x+10,cy-r-14]],0);LY(s,sol,RP(x-7,py-10,x+7,py),1.2,90);});
  var bench=[cx+f*RR(R,40,60),py];LY(s,sol,RP(bench[0]-24,py-14,bench[0]+24,py-11),0);LY(s,sol,RP(bench[0]-24,py-24,bench[0]+24,py-20),0);[-20,20].forEach(function(d){LS(s,sol,[[bench[0]+d,py-24],[bench[0]+d,py]]);});
  var trk=[];trk.push([[4,py+14],[296,py+14]],[[4,py+24],[296,py+24]]);for(var x3=8;x3<296;x3+=10)trk.push([[x3,py+12],[x3+3,py+30]]);trk.push([[4,py+30],[296,py+30]]);
  var bg=[];A(bg,trk);H(bg,RP(4,py+32,296,196),3,0);var tn=f>0?4:180,tw2=116;bg.push(RP(tn,py-70,tn+tw2,py+8));for(var w=0;w<4;w++)bg.push(RP(tn+8+w*27,py-60,tn+28+w*27,py-40));bg.push(rows(tn,tn+tw2,py-36,py+6,5));
  bg.push(rows(4,296,cy-r-20,py-2,RR(R,6,7)));
  behind(s,bg,sol);return s;});

S('Groynes on a beach',['Timber Against the Drift','Shingle Piled One Side','Winter Breakers','Posts Running to the Sea','Low Tide, East Wind'],function(R){
  var s=[],sol=[],f=sgn(R),hz=RR(R,84,92),vx=150-f*RR(R,60,100);
  var gs=RI(R,3,4);for(var g=0;g<gs;g++){var gx=150+f*((g-gs/2+0.5)*RR(R,84,96)),y0=hz+6,y1=196,x0=vx+(gx-vx)*0.2,x1=gx;
    var n=RI(R,10,13),posts=[];for(var k=0;k<n;k++){var t=k/(n-1),tt=t*t,x=x0+(x1-x0)*tt+RR(R,-1,1),y=y0+(y1-y0)*tt,ww=1+tt*5,hh=4+tt*34;posts.push([x,y,ww,hh]);}
    posts.reverse().forEach(function(P){var Q=RP(P[0]-P[2],P[1]-P[3],P[0]+P[2],P[1]);LY(s,sol,Q,P[2]>3?1.4:0,90);});
    var pl=[];for(var k2=0;k2<n-1;k2++){var a=posts[k2],b=posts[k2+1];}
    var pk=[[x0,y0-3],[x1,y1-30],[x1,y1-18],[x0,y0-1]];LY(s,sol,pk,0);clipIn(s,[rows(Math.min(x0,x1)-4,Math.max(x0,x1)+4,y0-3,y1-18,3)],pk,[]);}
  var bg=[];var sh=[];for(var y=hz+20;y<196;y+=RR(R,7,9)){var row=[];for(var x=4;x<=296;x+=RR(R,4,7))row.push([x,y+RR(R,-1.4,1.4)]);sh.push(row);}bg.push(serp(sh));
  for(var w=0;w<3;w++){var wy=hz+4+w*5;bg.push(wave(4,296,wy,1.2,RR(R,14,22),R()*6));}bg.push([[4,hz],[296,hz]]);H(bg,RP(4,hz,296,hz+4),2,0);
  var surf=[];for(var x2=4;x2<296;x2+=RR(R,8,12))surf.push([x2,hz+20],[x2+4,hz+16],[x2+8,hz+20]);bg.push(surf);
  return fin2(s,R,bg,sol,hz-1);});

S('Zigzag bridge over irises',['Eight Turns, No Spirits','Planks Among the Iris','June in the Water Garden','Slow Crossing','Purple Flags'],function(R){
  var s=[],sol=[],f=sgn(R),y0=RR(R,96,104),segs=RI(R,4,5);
  var pts=[[f>0?4:296,y0+RR(R,40,60)]];for(var i=1;i<=segs;i++){var x=f>0?4+i*292/segs:296-i*292/segs,y=y0+(i%2?-RR(R,10,20):RR(R,30,46))+i*6;pts.push([x,y]);}
  var irises=[];for(var k=0;k<RI(R,5,7);k++){var ix=RR(R,10,290),iy=RR(R,y0+40,186);irises.push([ix,iy]);}
  irises.sort(function(a,b){return b[1]-a[1];}).forEach(function(p){var h=RR(R,30,46),x=p[0],b=p[1];var fl=[x,b-h];
    var pet=[];[[-1,0.4],[1,0.4],[0,-1]].forEach(function(q){pet.push(blob([[fl[0],fl[1]],[fl[0]+q[0]*8,fl[1]+q[1]*6-3],[fl[0]+q[0]*10,fl[1]+q[1]*10+3],[fl[0]+q[0]*3,fl[1]+q[1]*4+4]],3));});pet.forEach(function(P){LY(s,sol,P,0);});
    LS(s,sol,[[x,b],[x,b-h]]);for(var l=0;l<2;l++){var lx=x+(l*2-1)*4;LY(s,sol,lens([lx,b],[lx+(l-1)*8,b-h*RR(R,0.6,0.9)],2),0);}});
  for(var i2=0;i2<pts.length-1;i2++){var a=pts[i2],b=pts[i2+1],dk=[[a[0],a[1]-4],[b[0],b[1]-4],[b[0],b[1]+4],[a[0],a[1]+4]];var o=sol.slice();
    var pk=[];var L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(L/5);for(var k2=0;k2<=n;k2++){var c=lerp(a,b,k2/n);pk.push([c[0],c[1]-4],[c[0],c[1]+4]);}
    clipIn(s,[pk],dk,o);LY(s,sol,dk,0);for(var p=0;p<=2;p++){var c2=lerp(a,b,p/2);LS(s,sol,[[c2[0],c2[1]+4],[c2[0],c2[1]+16]]);}}
  var bg=[];bg.push(waterS(R,4,296,y0-20,196,RR(R,5,6),1));for(var pd=0;pd<RI(R,2,3);pd++){var px=RR(R,20,280),py=RR(R,y0,190),r=RR(R,8,12),a0=RR(R,0,TAU);bg.push(arc(px,py,r,r*0.4,a0+0.35,a0+TAU-0.05).concat([[px,py]]));}
  var shore=[[4,y0-20]];for(var x=4;x<=296;x+=RR(R,12,20))shore.push([x,y0-20-RR(R,0,4)]);bg.push(shore);
  for(var t=0;t<RI(R,2,3);t++){var tx=RR(R,20,280),tb=y0-22;var tp=scallop(tx,tb-26,RR(R,20,30),RR(R,16,22),9,0.12);bg.push(tp);H(bg,tp.slice(0,-1),3.4,40);}
  var lant=150+f*RR(R,60,100);bg.push(RP(lant-3,y0-60,lant+3,y0-22),[[lant-12,y0-60],[lant,y0-70],[lant+12,y0-60]],RP(lant-7,y0-56,lant+7,y0-46));
  return fin(s,R,bg,sol,y0-40);});

S('Ford through a stream',['Water Over the Lane','Test the Depth First','Splash Crossing','Footbridge Beside the Ford','After the Rain'],function(R){
  var s=[],sol=[],f=sgn(R),hz=RR(R,96,104);
  var laneL=[[150-f*14,hz],[150-f*60,196]],laneR=[[150+f*14,hz],[150+f*80,196]];
  var sy0=RR(R,138,144),sy1=sy0+RR(R,22,28);
  var post=[150+f*RR(R,58,70),sy0+4];LY(s,sol,RP(post[0]-3,post[1]-56,post[0]+3,post[1]),0);for(var m=0;m<5;m++){var my=post[1]-12-m*9;LS(s,sol,[[post[0]-3,my],[post[0]+6,my]]);}
  var fb=[[150-f*120,sy0-8],[150-f*30,sy0-8]];var dk=[[fb[0][0],fb[0][1]-3],[fb[1][0],fb[1][1]-3],[fb[1][0],fb[1][1]+3],[fb[0][0],fb[0][1]+3]];LY(s,sol,dk,1.2,0);
  var rl=[[fb[0][0],fb[0][1]-22],[fb[1][0],fb[1][1]-22]];LS(s,sol,rl);for(var k=0;k<=4;k++){var x=lerp(fb[0],fb[1],k/4)[0];LS(s,sol,[[x,sy0-30],[x,sy0-5]]);}
  var water=[[4,sy0],[296,sy0],[296,sy1],[4,sy1]];var o=sol.slice();clipIn(s,[waterS(R,4,296,sy0+3,sy1,3.2,0.9)],water,o);LY(s,sol,water,0);
  var lane=[laneL[0],laneR[0],laneR[1],laneL[1]];var o2=sol.slice();var ruts=[[lerp(laneL[0],laneL[1],0.1),lerp(laneL[0],laneL[1],1)],[lerp(laneR[0],laneR[1],0.1),lerp(laneR[0],laneR[1],1)]];
  clipIn(s,[rows(4,296,hz+3,196,RR(R,6,7))],lane,o2);LY(s,sol,lane,0);
  var bg=[];for(var sd=-1;sd<=1;sd+=2){for(var h=0;h<RI(R,2,3);h++){var tx=150+sd*RR(R,60,130),tb=hz+RR(R,0,8);var tc=scallop(tx,tb-34,RR(R,22,30),RR(R,20,26),9,0.12);bg.push(tc);H(bg,tc.slice(0,-1),2.8,sd*40);bg.push(RP(tx-3,tb-14,tx+3,tb));}}
  gnd(bg,R,hz,RR(R,4,5));hills(bg,R,hz-2,RR(R,16,26),4.6);
  return fin(s,R,bg,sol,hz-30);});

S('Lido by the sea',['Cold Water, Clear Sky','Art Deco Steps','Diving Clock at Nine','Lanes and Gulls','First Swim of the Season'],function(R){
  var s=[],sol=[],f=sgn(R),py=RR(R,110,116),x0=RR(R,24,34),x1=300-x0;
  var pool=[[x0+30,py],[x1-30,py],[x1,196],[x0,196]];var o=sol.slice();
  var lanes=[];for(var i=1;i<6;i++){var t=i/6,a=lerp(pool[0],pool[1],t),b=lerp(pool[3],pool[2],t);var ln=[];for(var k=0;k<=12;k++){var c=lerp(a,b,k/12);ln.push([c[0]-2,c[1]],[c[0]+2,c[1]+3]);}lanes.push(ln);}
  var dbx=150+f*RR(R,40,70);var db=[[dbx-4,py-2],[dbx-4,py-46],[dbx+4,py-46],[dbx+4,py-2]];LY(s,sol,db,1.4,90);LY(s,sol,[[dbx-4,py-46],[dbx-f*30,py-48],[dbx-f*30,py-44],[dbx-4,py-42]],0);
  var ld=[dbx+f*8,py-2];LS(s,sol,[[ld[0],py-2],[ld[0],py-44]]);LS(s,sol,[[ld[0]+f*6,py-2],[ld[0]+f*6,py-44]]);for(var r=0;r<8;r++)LS(s,sol,[[ld[0],py-6-r*5],[ld[0]+f*6,py-6-r*5]]);
  clipIn(s,lanes.concat([waterS(R,4,296,py+4,196,RR(R,6,7),0.8)]),pool,o);LY(s,sol,pool,0);
  var edge=[[x0+26,py-4],[x1-26,py-4],[x1+4,196],[x1,196],[x1-30,py],[x0+30,py],[x0,196],[x0-4,196]];LY(s,sol,edge,0);
  var pav=[];pav.push(hatch([[4,py-4],[x0+26,py-4],[x0-4,196],[4,196]],5,0));pav.push(hatch([[x1-26,py-4],[296,py-4],[296,196],[x1+4,196]],5,0));A(s,[].concat.apply([],pav));
  var cl=[150-f*RR(R,40,60),py-30];LY(s,sol,EP(cl[0],cl[1],9,9),0);LS(s,sol,[cl,[cl[0],cl[1]-6]]);LS(s,sol,[cl,[cl[0]+5,cl[1]+2]]);LY(s,sol,RP(cl[0]-2,cl[1]+9,cl[0]+2,py-4),0);
  var bh=[4,py-4];var bld=[[4,py-4],[4,py-44],[f>0?90:4,py-44]];var cab=RP(f>0?4:206,py-40,f>0?94:296,py-4);LY(s,sol,cab,0);var cw=[];for(var c=0;c<6;c++){var cx=(f>0?8:210)+c*14;cw.push(RP(cx,py-30,cx+10,py-6));}cw.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,[[f>0?4:206,py-40],[f>0?10:212,py-50],[f>0?88:290,py-50],[f>0?94:296,py-40]],1.6,0);
  var bg=[];var sw=py-60;bg.push([[4,sw],[296,sw]]);bg.push(waterS(R,4,296,sw+4,py-6,RR(R,4.5,5.5),1));bg.push(RP(4,py-8,296,py-4));
  return fin2(s,R,bg,sol,sw-1);});

S('Herring drifter',['Nets Out at Dusk','Silver Darlings','Steam Drifter, North Sea','Mizzen Set, Riding to Nets','Back to Harbour Full'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,138,144),cx=150+f*RR(R,-6,6),L=RR(R,190,206);
  var bow=cx+f*L/2,st=cx-f*L/2;
  var hull=[[st,wy-24],[bow,wy-34],[bow-f*14,wy+4],[st+f*14,wy+6],[st-f*4,wy-12]];var o=sol.slice();behind(s,[[[st,wy-18],[bow-f*3,wy-28]],planks(Math.min(st,bow),wy-14,Math.max(st,bow),wy+4,5,false).reduce(function(a,b){return a.concat([b[0],b[1]]);},[])],o);LY(s,sol,blob(hull,3),0);
  var wh=[cx-f*10,wy-26];var whs=RP(wh[0]-16,wh[1]-28,wh[0]+16,wh[1]);LY(s,sol,whs,0);win(s,wh[0]-12,wh[1]-24,10,10,0);win(s,wh[0]+2,wh[1]-24,10,10,0);
  var fn=[cx+f*18,wy-30];var fun=[[fn[0]-6,fn[1]],[fn[0]-6,fn[1]-56],[fn[0]+6,fn[1]-56],[fn[0]+6,fn[1]]];LY(s,sol,fun,1.4,90);LS(s,sol,[[fn[0]-6,fn[1]-46],[fn[0]+6,fn[1]-46]]);
  var sm=[];for(var k=0;k<6;k++){sm.push([fn[0]-f*k*14,fn[1]-62-Math.sin(k)*6]);}var smoke=[];for(var k2=0;k2<sm.length;k2++)smoke.push(scallop(sm[k2][0],sm[k2][1],6+k2*1.4,4+k2,6,0.25));smoke.forEach(function(P){P.pop();LY(s,sol,P,0);});
  var fm=[bow-f*28,wy-32],mm=[st+f*24,wy-24];LS(s,sol,[fm,[fm[0],wy-120]]);LS(s,sol,[mm,[mm[0],wy-96]]);
  var mz=[[mm[0]+f*2,wy-94],[mm[0]+f*2,wy-34],[mm[0]-f*34,wy-38],[mm[0]-f*26,wy-90]];var o2=sol.slice();clipIn(s,[rows(Math.min(mm[0]-f*36,mm[0]),Math.max(mm[0]-f*36,mm[0]),wy-94,wy-34,6)],mz,o2);LY(s,sol,mz,0);
  LS(s,sol,[[fm[0],wy-120],[bow+f*4,wy-34]]);
  var hq=[150-f*RR(R,90,120),wy];var hw=[];hw.push([[hq[0]-60,wy],[hq[0]-60,wy-22],[hq[0]+60,wy-22],[hq[0]+60,wy]]);var lh=[hq[0]+f*50,wy-22];hw.push(RP(lh[0]-5,lh[1]-34,lh[0]+5,lh[1]),[[lh[0]-7,lh[1]-34],[lh[0],lh[1]-42],[lh[0]+7,lh[1]-34]]);hw.push(brickS(hq[0]-60,wy-22,hq[0]+60,wy,12,6));behind(s,hw,sol);
  var nb=[];for(var b=0;b<RI(R,8,11);b++){var bx=bow+f*(14+b*12);if(bx<6||bx>294)continue;nb.push(EP(bx,wy+2,3.4,2.4));}
  var nl=[[bow-f*4,wy-26]];nb.forEach(function(P){nl.push([P[0][0]-3.4,P[0][1]]);});LS(s,sol,nl);nb.forEach(function(P){LY(s,sol,P,0);});
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.2));bg.push(hatch([[st,wy+6],[bow,wy+6],[bow-f*10,wy+20],[st+f*10,wy+20]],2.6,0));
  return fin2(s,R,bg,sol,wy-1);});

S('Longtail boat',['Engine on a Pole','Limestone and Teal','Garlands on the Bow','Island Hopping','Shallow Bay Run'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,140,146),cx=150+f*RR(R,-10,10),L=RR(R,190,206),bow=cx+f*L/2,st=cx-f*L/2;
  var hull=[[st,wy-20],[cx,wy-18],[bow-f*30,wy-24],[bow,wy-56],[bow-f*6,wy-56],[bow-f*40,wy+2],[st+f*20,wy+4]];var o=sol.slice();
  var pl=[];for(var k=0;k<3;k++){pl.push(curve([[st,wy-14+k*6],[cx,wy-12+k*6],[bow-f*30,wy-18+k*7],[bow-f*8,wy-48+k*10]],6));}behind(s,pl,o);
  var gar=[];for(var g=0;g<6;g++)gar.push(EP(bow-f*2,wy-58+g*4,3,2));gar.forEach(function(P){LY(s,sol,P,0);});
  LY(s,sol,blob(hull,2),0);
  var cnp=[[cx-f*40,wy-52],[cx+f*40,wy-52],[cx+f*44,wy-46],[cx-f*44,wy-46]];LY(s,sol,cnp,1.2,0);[-36,0,36].forEach(function(d){LS(s,sol,[[cx+f*d,wy-46],[cx+f*d,wy-18]]);});
  var en=[st+f*14,wy-30];var eng=RP(en[0]-10,en[1]-14,en[0]+10,en[1]);LY(s,sol,eng,1.4,0);var pole=[[en[0],en[1]-6],[st-f*40,wy+14]];limb(s,sol,pole,1.6,1.2,0);
  var pr=[st-f*42,wy+16];LY(s,sol,[[pr[0]-6,pr[1]-4],[pr[0]+6,pr[1]+4],[pr[0]-6,pr[1]+4],[pr[0]+6,pr[1]-4]],0);
  var wk=[];for(var w=0;w<5;w++){var wx=pr[0]-f*(10+w*18);wk.push([wx,wy+4],[wx-f*9,wy+10+w],[wx-f*18,wy+4]);}LS(s,sol,wk);
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.1));
  var kx=150-f*RR(R,60,90),kk=[[kx-50,wy],[kx-46,wy-70],[kx-30,wy-96],[kx-6,wy-104],[kx+16,wy-86],[kx+30,wy-40],[kx+46,wy]];var KP=blob(kk,4).filter(function(p){return p[1]<=wy;});bg.push(KP);H(bg,KP,2.6,f*70);
  var kx2=150+f*RR(R,90,120);var k2=[[kx2-24,wy],[kx2-20,wy-50],[kx2,wy-62],[kx2+18,wy-48],[kx2+22,wy]];var KP2=blob(k2,4).filter(function(p){return p[1]<=wy;});bg.push(KP2);H(bg,KP2,3.4,f*60);
  return fin2(s,R,bg,sol,wy-1);});

S('Sternwheeler on a river',['Paddles at the Back','Two Stacks and a Landing','Slow Boat Upriver','Gingerbread Rails','Evening Packet'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,146,152),cx=150+f*RR(R,-6,6),L=RR(R,180,196),bow=cx+f*L/2,st=cx-f*L/2;
  var wl=[st-f*4,wy-24];var wheel=RP(Math.min(wl[0],wl[0]-f*30),wy-40,Math.max(wl[0],wl[0]-f*30),wy+2);var o=sol.slice();var pd=[];for(var p=0;p<7;p++){var x=wl[0]-f*(4+p*4);pd.push([x,wy-40],[x,wy+2]);}behind(s,[pd],o);LY(s,sol,wheel,0);LY(s,sol,RP(Math.min(wl[0],wl[0]-f*30)-2,wy-44,Math.max(wl[0],wl[0]-f*30)+2,wy-40),0);
  var hull=[[st,wy-10],[bow-f*20,wy-10],[bow,wy-16],[bow-f*10,wy+2],[st,wy+2]];LY(s,sol,hull,1.4,0);
  var decks=[[wy-10,wy-34,0.95],[wy-34,wy-56,0.8],[wy-56,wy-70,0.4]];
  decks.forEach(function(D,i){var dx0=st+f*4,dx1=st+f*L*D[2];var P=RP(Math.min(dx0,dx1),D[1],Math.max(dx0,dx1),D[0]);var o3=sol.slice();
    var wn=[];var n=Math.floor(Math.abs(dx1-dx0)/12);for(var k=0;k<n;k++){var x=Math.min(dx0,dx1)+6+k*12;wn.push(RP(x,D[1]+5,x+7,D[0]-6));}behind(s,wn,o3);
    var rl=comb(Math.min(dx0,dx1),Math.max(dx0,dx1),D[1],-0.01,4);LY(s,sol,P,0);LY(s,sol,RP(Math.min(dx0,dx1)-3,D[1]-2,Math.max(dx0,dx1)+3,D[1]),0);});
  var sx=st+f*L*0.62;[0,14].forEach(function(d){var X=sx+f*d,stk=[[X-3,wy-70],[X-4,wy-118],[X+4,wy-118],[X+3,wy-70]];LY(s,sol,stk,1.4,90);LY(s,sol,scallop(X,wy-120,6,3,6,0.4),0);});
  var pil=[st+f*L*0.2,wy-70];LY(s,sol,RP(pil[0]-10,wy-84,pil[0]+10,wy-70),0);LY(s,sol,[[pil[0]-13,wy-84],[pil[0],wy-92],[pil[0]+13,wy-84]],1.2,0);
  var fl=[bow-f*8,wy-16];LS(s,sol,[fl,[fl[0],wy-44]]);LY(s,sol,[[fl[0],wy-44],[fl[0]+f*12,wy-40],[fl[0],wy-36]],0);
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1));bg.push(hatch([[st,wy+4],[bow,wy+4],[bow-f*10,wy+18],[st,wy+18]],2.6,0));
  var bank=wy-RR(R,20,28);bg.push([[4,bank],[296,bank]]);for(var t=0;t<RI(R,8,11);t++){var tx=RR(R,6,294);var tc=scallop(tx,bank-14,RR(R,10,16),RR(R,10,14),8,0.12);bg.push(tc);}H(bg,RP(4,bank,296,wy-2),3.4,0);
  return fin(s,R,bg,sol,bank-20);});

// ---- batch 34 chunk C: machines, household things, food, weather ----
S('Mutoscope',['Turn the Crank Slowly','A Penny for the Reel','What the Butler Saw','Flip-Card Theatre','End of the Pier Show'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,174,178),cx=150+f*RR(R,-20,-6),w=RR(R,40,44);
  var hood=[[cx-16,32],[cx+16,32],[cx+20,52],[cx-20,52]];LY(s,sol,hood,1.4,0);LY(s,sol,EP(cx-7,42,5,4),0);LY(s,sol,EP(cx+7,42,5,4),0);
  var top=[[cx-w,52],[cx+w,52],[cx+w+4,58],[cx-w-4,58]];LY(s,sol,top,0);
  var cab=[[cx-w,58],[cx+w,58],[cx+w,124],[cx-w,124]];var o=sol.slice();var pn=[RP(cx-w+6,64,cx+w-6,92),RP(cx-w+6,98,cx+w-6,118)];behind(s,pn.concat([[[cx-w+10,68],[cx+w-10,88]],[[cx+w-10,68],[cx-w+10,88]]]),o);
  var sign=RP(cx-20,100,cx+20,114);LY(s,sol,sign,0);LS(s,sol,[[cx-14,107],[cx+14,107]]);LY(s,sol,RP(cx+w-12,62,cx+w-6,70),0);
  LY(s,sol,cab,0);clipIn(s,hatch(RP(f>0?cx+w-10:cx-w,58,f>0?cx+w:cx-w+10,124),1.6,90),cab,o);
  var cr=[cx+f*(w+2),80];LY(s,sol,EP(cr[0],cr[1],5,5),0);LS(s,sol,[cr,[cr[0]+f*18,cr[1]+12]]);LY(s,sol,RP(cr[0]+f*18-2,cr[1]+12,cr[0]+f*18+2,cr[1]+24),0);
  var ped=vaseP(cx,fy,[[0,w*0.8],[8,w*0.8],[12,w*0.45],[30,w*0.3],[42,w*0.3],[48,w*0.45]]);var o2=sol.slice();behind(s,[[[cx-w*0.3,fy-24],[cx+w*0.3,fy-24]],[[cx-w*0.3,fy-34],[cx+w*0.3,fy-34]]],o2);LY(s,sol,ped,0);
  LY(s,sol,RP(cx-w*0.5,124,cx+w*0.5,fy-48),1.4,90);
  var m2=150-f*RR(R,74,90);var cab2=[[m2-28,70],[m2+28,70],[m2+28,130],[m2-28,130]];LY(s,sol,cab2,0);LY(s,sol,[[m2-12,52],[m2+12,52],[m2+14,70],[m2-14,70]],0);LY(s,sol,RP(m2-8,130,m2+8,fy),1.2,90);LY(s,sol,RP(m2-18,fy-6,m2+18,fy),0);
  var bg=[];floorS(bg,R,fy,RI(R,14,18));var pil=[];for(var x=4;x<296;x+=RR(R,40,50))pil.push(RP(x,4,x+8,fy-8));A(bg,pil);bg.push(rows(4,296,8,fy-10,RR(R,7,8)));
  for(var b=0;b<9;b++){var bx=20+b*32;bg.push(EP(bx,14,3,3));}
  behind(s,bg,sol);return s;});

S('Box camera and film rolls',['Point and Press','Eight Exposures Left','Summer of the Brownie Box','Leather and Lens','Wind On, Click'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,148,154),cx=150-f*RR(R,24,36),bw=RR(R,62,68),bh=RR(R,72,78),bt=ty-bh;
  var lens=[cx+f*0,bt+bh*0.55];LY(s,sol,EP(lens[0],lens[1],5,5),1,0);LY(s,sol,EP(lens[0],lens[1],11,11),0);behind(s,[spiral(lens[0],lens[1],12,17,2.5)],sol.slice());LY(s,sol,EP(lens[0],lens[1],18,18),0);
  var vf=[RP(cx-bw/2+6,bt+6,cx-bw/2+18,bt+16),RP(cx+bw/2-18,bt+6,cx+bw/2-6,bt+16)];vf.forEach(function(P){LY(s,sol,P,0.9,0);});
  var face=RP(cx-bw/2,bt,cx+bw/2,ty);var o=sol.slice();clipIn(s,[scallopRows(cx-bw/2,cx+bw/2,bt+2,ty-2,6,5)],face,o);LY(s,sol,face,0);
  var side=[[cx+f*bw/2,bt],[cx+f*(bw/2+30),bt-14],[cx+f*(bw/2+30),ty-14],[cx+f*bw/2,ty]];var o2=sol.slice();clipIn(s,hatch(side,1.8,90),side,o2);LY(s,sol,side,0);
  var tp=[[cx-bw/2,bt],[cx+bw/2,bt],[cx+f*(bw/2+30),bt-14],[cx-bw/2+f*30,bt-14]];LY(s,sol,tp.map(function(p){return [p[0],p[1]];}),0);
  var hd=[cx+f*10,bt-7];LY(s,sol,EP(hd[0],hd[1]-6,12,4),0);LS(s,sol,[[hd[0]-12,hd[1]-6],[hd[0]-12,hd[1]-1]]);LS(s,sol,[[hd[0]+12,hd[1]-6],[hd[0]+12,hd[1]-1]]);
  var kn=[cx+f*(bw/2+16),bt+24];LY(s,sol,EP(kn[0],kn[1],5,5),0);LY(s,sol,EP(kn[0],kn[1],2,2),0);
  var rx=150+f*RR(R,56,80);[0,1].forEach(function(i){var x=rx+f*i*30,y=ty-2-i*0;var top=EP(x,y-30,10,3.5);LY(s,sol,top,0);LY(s,sol,EP(x,y-34,3,1.5),0);LY(s,sol,[[x-10,y-30],[x-10,y],[x+10,y],[x+10,y-30]],0);clipIn(s,[zz(x-10,x+10,y-26,y-4,2.4)],RP(x-10,y-30,x+10,y),[]);LY(s,sol,EP(x,y,10,3.5),0);});
  var ph=[];for(var p=0;p<3;p++){var px=150+f*RR(R,20,50)+p*14,py=ty+8+p*4;var P=rot(RP(px,py,px+34,py+24),px+17,py+12,RR(R,-0.3,0.3));ph.push(P);}ph.reverse().forEach(function(P){var o3=sol.slice();LY(s,sol,P,0);});
  var strap=[[cx-bw/2,bt+10],[cx-bw/2-f*0-20,bt+30],[cx-bw/2-24,ty+16],[cx-bw/2+30,ty+20]];LS(s,sol,curve(strap,6));
  return onTable(s,R,ty,sol);});

S('Teleprinter',['News on the Wire','Paper Climbing Upward','Clatter in the Newsroom','Five-Bit Bulletin','Ten Characters a Second'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),cx=150+f*RR(R,-10,10),w=RR(R,74,80),tt=RR(R,100,106);
  var pp=[[cx-34,tt-24],[cx+34,tt-24],[cx+30,24],[cx-30,30]];var o=sol.slice();var ln=[];for(var y=tt-28;y>34;y-=6){var x0=cx-26,x1=cx-26+RR(R,20,50);ln.push([[x0,y],[x1,y]]);}behind(s,ln,o);LY(s,sol,pp,0);
  var roll=[[cx-36,tt-30],[cx+36,tt-30],[cx+36,tt-20],[cx-36,tt-20]];LY(s,sol,roll,1,0);LY(s,sol,EP(cx-40,tt-25,4,6),0);LY(s,sol,EP(cx+40,tt-25,4,6),0);
  var hood=[[cx-w,tt+14],[cx-w+10,tt-20],[cx+w-10,tt-20],[cx+w,tt+14]];var o2=sol.slice();behind(s,[rows(cx-w,cx+w,tt-16,tt+12,5)],o2);LY(s,sol,hood,0);
  var kb=[[cx-w-6,tt+14],[cx+w+6,tt+14],[cx+w+12,tt+44],[cx-w-12,tt+44]];var o3=sol.slice();var keys=[];for(var r=0;r<4;r++){var y=tt+20+r*6,n=11-r%2;for(var k=0;k<n;k++){var x=cx-w+2+k*(2*w-4)/n+(r%2)*6+r*-2;keys.push(poly(EP(x,y,3,2)));}}
  behind(s,keys,o3);LY(s,sol,kb,0);
  var base=RP(cx-w-12,tt+44,cx+w+12,tt+50);LY(s,sol,base,1.2,0);
  var stand=[[cx-w,tt+50],[cx+w,tt+50],[cx+w,fy-6],[cx-w,fy-6]];var o4=sol.slice();behind(s,[[[cx-w+10,tt+60],[cx+w-10,tt+60]],RP(cx-w+12,tt+66,cx-4,fy-14),RP(cx+4,tt+66,cx+w-12,fy-14)],o4);LY(s,sol,stand,0);
  [cx-w,cx+w].forEach(function(x){LY(s,sol,RP(x-3,fy-6,x+3,fy),0);});
  var tape=[[cx+w+12,tt+30],[cx+w+40,tt+40],[cx+w+46,fy-10],[cx+w+30,fy]];LS(s,sol,curve(tape,6));
  var bg=[];floorS(bg,R,fy,RI(R,12,16));bg.push(rows(4,296,10,fy-10,RR(R,7,8)));var wc=[150-f*RR(R,100,120),50];bg.push(EP(wc[0],wc[1],16,16),[[wc[0],wc[1]],[wc[0],wc[1]-12]],[[wc[0],wc[1]],[wc[0]+8,wc[1]+4]]);
  behind(s,bg,sol);return s;});

S('Dolly tub and washboard',['Monday Wash','Ribbed Zinc, Cold Hands','Posser and Tub','Before the Machine','Yard Laundry'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,174,178),cx=150-f*RR(R,24,36),rx=RR(R,40,44),h=RR(R,70,76);
  var dp=[cx+f*8,fy-h-60];LY(s,sol,RP(dp[0]-14,dp[1]-3,dp[0]+14,dp[1]+3),0);LY(s,sol,RP(dp[0]-2,dp[1]+3,dp[0]+2,fy-h+10),1,90);
  var top=EP(cx,fy-h,rx,rx*0.28);var o=sol.slice();behind(s,[waterS(R,cx-rx,cx+rx,fy-h-6,fy-h+6,2.4,0.6)],o);LY(s,sol,top,0);
  var body=[[cx-rx,fy-h],[cx-rx*0.92,fy]].concat(arc(cx,fy,rx*0.92,rx*0.26,PI,0).slice(1)).concat([[cx+rx,fy-h]]);var o2=sol.slice();
  var rib=[];for(var i=1;i<5;i++){var y=fy-h+i*h/5;rib.push(arc(cx,y,rx*(1-i*0.016),rx*0.27,0,PI));}behind(s,rib,o2);LY(s,sol,body,0);clipIn(s,hatch(RP(f>0?cx+rx*0.45:cx-rx,fy-h,f>0?cx+rx:cx-rx*0.45,fy+10),1.8,90),body,o2);
  [-1,1].forEach(function(sd){LY(s,sol,[[cx+sd*rx,fy-h+8],[cx+sd*(rx+8),fy-h+4],[cx+sd*(rx+8),fy-h+12],[cx+sd*rx,fy-h+16]],0);});
  var wb=150+f*RR(R,50,70),wbt=fy-RR(R,104,112);var frame=[[wb-26,fy],[wb-18,wbt],[wb+18,wbt],[wb+26,fy]];var o3=sol.slice();
  var ribs=[];for(var y=wbt+22;y<fy-30;y+=4)ribs.push([[wb-21,y],[wb+21,y]]);behind(s,[serp(ribs.map(function(r){return r;}))],o3);var tp=RP(wb-18,wbt,wb+18,wbt+16);LY(s,sol,tp,0);behind(s,[[[wb-23,fy-28],[wb+23,fy-28]]],o3);LY(s,sol,frame,0);
  var soap=RP(wb-40-f*0,fy-12,wb-24,fy);LY(s,sol,soap,1.2,0);
  var bk=[150+f*RR(R,100,116),fy];var bs=[[bk[0]-18,fy],[bk[0]-22,fy-30],[bk[0]+22,fy-30],[bk[0]+18,fy]];LY(s,sol,bs,0);clipIn(s,[zz(bk[0]-22,bk[0]+22,fy-30,fy,4),rows(bk[0]-22,bk[0]+22,fy-28,fy,5)],bs,[]);LY(s,sol,EP(bk[0],fy-30,22,5),0);
  var bg=[];bg.push([[4,fy],[296,fy]]);var fl=[];for(var y2=fy+6;y2<196;y2+=8){fl.push([[4,y2],[296,y2]]);}A(bg,fl);for(var x=4;x<296;x+=RR(R,30,40))bg.push([[x,fy],[x+RR(R,-6,6),196]]);
  bg.push(brickS(4,4,296,fy,RR(R,16,20),RR(R,7,8)));var dr=150-f*RR(R,100,120);bg.push(RP(dr-24,40,dr+24,fy));
  behind(s,bg,sol);return s;});

S('Oak ice box',['Ice Delivered Tuesdays','Brass Latches, Oak Panels','Before the Fridge','Drip Pan Below','Kitchen Corner, 1910'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,178,182),cx=150+f*RR(R,-14,0),w=RR(R,52,58),tp=RR(R,40,46);
  var top=[[cx-w-4,tp],[cx+w+4,tp],[cx+w+4,tp+8],[cx-w-4,tp+8]];LY(s,sol,top,1.6,0);
  var drs=[[tp+12,tp+60,cx-w+6,cx-4],[tp+12,tp+60,cx+4,cx+w-6],[tp+66,fy-26,cx-w+6,cx+w-6]];
  drs.forEach(function(D){var P=RP(D[2],D[0],D[3],D[1]);var inP=RP(D[2]+7,D[0]+7,D[3]-7,D[1]-7);var o=sol.slice();
    var lx=f>0?D[3]-4:D[2]+4;LY(s,sol,RP(lx-3,(D[0]+D[1])/2-8,lx+3,(D[0]+D[1])/2+8),1,0);[D[0]+8,D[1]-8].forEach(function(y){var hx=f>0?D[2]:D[3];LY(s,sol,RP(hx-2,y-4,hx+2,y+4),0);});
    behind(s,[inP],o);clipIn(s,[zz(D[2]+7,D[3]-7,D[0]+7,D[1]-7,RR(R,3.4,4))],inP,o);LY(s,sol,P,0);});
  var body=RP(cx-w,tp+8,cx+w,fy-14);var o2=sol.slice();clipIn(s,planks(cx-w,tp+8,cx+w,fy-14,4,true),body,o2);LY(s,sol,body,0);
  var plinth=RP(cx-w-2,fy-14,cx+w+2,fy-8);LY(s,sol,plinth,0);[cx-w+6,cx+w-6].forEach(function(x){LY(s,sol,[[x-5,fy-8],[x+5,fy-8],[x+3,fy],[x-3,fy]],0);});
  var pan=[[cx-20,fy-6],[cx+20,fy-6],[cx+18,fy],[cx-18,fy]];LY(s,sol,pan,0);
  var tg=[cx+f*(w+30),tp-12];LY(s,sol,RP(tg[0]-12,tg[1]-6,tg[0]+12,tg[1]+6),0);LS(s,sol,[[tg[0]-6,tg[1]+6],[tg[0]-10,tg[1]+26]]);LS(s,sol,[[tg[0]+6,tg[1]+6],[tg[0]+10,tg[1]+26]]);
  var jug=[cx-f*20,tp];var J=vaseP(jug[0],tp,[[0,8],[12,10],[20,7],[26,6]]);LY(s,sol,J,0);LY(s,sol,[[jug[0]+f*8,tp-20],[jug[0]+f*16,tp-14],[jug[0]+f*9,tp-6]],0);
  var bg=[];floorS(bg,R,fy,RI(R,14,18));bg.push(scallopRows(4,296,8,fy-10,RR(R,10,12),RR(R,8,9)));
  behind(s,bg,sol);return s;});

S('Tellurion',['Why the Seasons Turn','Earth, Moon and a Candle','Orbit on a Desk','Brass and Clockwork Year','The Lamp at the Centre'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,160,166),cx=150-f*RR(R,30,40),cy=ty-RR(R,70,78),ang=RR(R,-0.4,0.4),arm=RR(R,90,100);
  var ex=cx+f*Math.cos(ang)*arm,ey=cy+18+Math.sin(ang)*16;
  var mo=[ex+f*18,ey-14];LY(s,sol,EP(mo[0],mo[1],5,5),1,40);LS(s,sol,[[ex,ey],mo]);
  var earth=EP(ex,ey-6,14,14);var o=sol.slice();var cont=[blob([[ex-6,ey-14],[ex+2,ey-16],[ex+6,ey-8],[ex,ey-2],[ex-7,ey-4]],3),blob([[ex+2,ey+1],[ex+8,ey],[ex+6,ey+6],[ex+1,ey+5]],3)];behind(s,cont.map(poly).concat([arc(ex,ey-6,14,4,0,PI)]),o);LY(s,sol,earth,0);
  LS(s,sol,[[ex-4,ey-24],[ex+4,ey+12]]);LY(s,sol,RP(ex-2,ey+8,ex+2,ey+20),0);
  var gb=[ex,ey+22];LY(s,sol,EP(gb[0],gb[1],7,2.5),0);
  var ar=[[cx,cy+26],[ex,ey+22]];limb(s,sol,ar,2.4,2,0);
  var sun=EP(cx,cy-8,20,20);var o2=sol.slice();behind(s,[spiral(cx,cy-8,2,18,3)],o2);LY(s,sol,sun,0);
  var rays=[];for(var i=0;i<12;i++){var a=i/12*TAU;rays.push([[cx+Math.cos(a)*22,cy-8+Math.sin(a)*22],[cx+Math.cos(a)*30,cy-8+Math.sin(a)*30]]);}rays.forEach(function(r2){LY(s,sol,[r2[0],r2[1],[r2[1][0]+0.6,r2[1][1]+0.6]],0);});
  LY(s,sol,RP(cx-3,cy+12,cx+3,ty-22),1,90);
  var gr=EP(cx,cy+26,16,5);LY(s,sol,gr,0);var gt=[];for(var g=0;g<20;g++){var a2=g/20*TAU;gt.push([cx+Math.cos(a2)*16,cy+26+Math.sin(a2)*5],[cx+Math.cos(a2+0.08)*18,cy+26+Math.sin(a2+0.08)*6]);}LS(s,sol,gt);
  var ring=EP(cx,ty-14,70,13);var o3=sol.slice();var tk=[];for(var m=0;m<36;m++){var a3=m/36*TAU;tk.push([cx+Math.cos(a3)*64,ty-14+Math.sin(a3)*11.5],[cx+Math.cos(a3)*70,ty-14+Math.sin(a3)*13]);}behind(s,[tk],o3);LY(s,sol,ring,0);
  var base=[[cx-74,ty-14],[cx-74,ty-4]].concat(arc(cx,ty-4,74,13,PI,0).slice(1)).concat([[cx+74,ty-14]]);LY(s,sol,base,0);clipIn(s,hatch(RP(cx-80,ty-16,cx+80,ty+12),1.8,90),base,[]);
  var bk=150+f*RR(R,86,104);for(var b=0;b<3;b++){var bb=ty-b*9;LY(s,sol,RP(bk-26+b*3,bb-9,bk+26-b*2,bb),b===1?1.4:0,0);}
  return onTable(s,R,ty,sol);});

S('Lace pillow with bobbins',['Forty Bobbins Crossing','Pins in the Pricking','Torchon by Lamplight','Twist, Cross, Twist','A Hand-Span a Day'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,156,162),cx=150+f*RR(R,-6,6),pr=RR(R,74,80),pc=[cx,ty-pr*0.42];
  var pins=[];var lw=[];for(var r=0;r<3;r++){var y=pc[1]-10+r*10;for(var k=0;k<9;k++){var x=cx-48+k*12+(r%2)*6;pins.push([x,y]);}}
  var lace=[];for(var r2=0;r2<4;r2++){var y2=pc[1]-12+r2*9,row=[];for(var x2=cx-52;x2<cx+52;x2+=6)row.push([x2,y2+((x2/6|0)%2?3:-3)]);lace.push(row);}
  pins.forEach(function(p){LY(s,sol,EP(p[0],p[1]-4,1.4,1.4),0);LS(s,sol,[[p[0],p[1]-3],[p[0],p[1]]]);});
  var nb=RI(R,14,18),bob=[];for(var i=0;i<nb;i++){var t=i/(nb-1),bx=cx-100+t*200,by=ty-8+Math.abs(t-0.5)*-14+RR(R,-2,2);bob.push([bx,by]);}
  bob.forEach(function(b,i){var src=pins[Math.min(pins.length-1,18+Math.floor(i/nb*9))];var B=[[b[0]-2,b[1]-24],[b[0]+2,b[1]-24],[b[0]+2.6,b[1]-6],[b[0]+4,b[1]-4],[b[0],b[1]+2],[b[0]-4,b[1]-4],[b[0]-2.6,b[1]-6]];
    var o=sol.slice();behind(s,[[[b[0]-2,b[1]-18],[b[0]+2,b[1]-16]],[[b[0]-2,b[1]-12],[b[0]+2,b[1]-10]]],o);LY(s,sol,B,0);LY(s,sol,EP(b[0],b[1]+4,2.6,2.6),0);LS(s,sol,[[b[0],b[1]-24],[src[0],src[1]+2]]);});
  var card=[[cx-56,pc[1]-20],[cx+56,pc[1]-20],[cx+58,pc[1]+18],[cx-58,pc[1]+18]];var o2=sol.slice();clipIn(s,lace,card,o2);LY(s,sol,card,0);
  var pil=EP(pc[0],pc[1]+6,pr,pr*0.5);var o3=sol.slice();clipIn(s,hatch(EP(pc[0]+f*pr*0.4,pc[1]+14,pr*0.7,pr*0.4),2,f*30),pil,o3);LY(s,sol,pil,0);
  var st=[[cx-50,ty-4],[cx+50,ty-4],[cx+56,ty+4],[cx-56,ty+4]];LY(s,sol,st,0);
  var lamp=[150-f*RR(R,110,124),ty];LY(s,sol,RP(lamp[0]-12,ty-6,lamp[0]+12,ty),0);LY(s,sol,RP(lamp[0]-2,ty-70,lamp[0]+2,ty-6),0);LY(s,sol,[[lamp[0]-20,ty-70],[lamp[0]-10,ty-94],[lamp[0]+10,ty-94],[lamp[0]+20,ty-70]],1.6,0);
  var wall=[];return wallT(s,R,ty,sol);});

S('Hat boxes stacked',['Milliner\'s Back Room','Ribbon on Every Lid','Round Boxes, Tall Stack','Sunday Best Stored','The Feathered One on Top'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),cx=150-f*RR(R,30,46),y=fy,boxes=[];
  var dims=[[RR(R,50,56),RR(R,34,38)],[RR(R,44,48),RR(R,30,34)],[RR(R,36,40),RR(R,26,30)],[RR(R,28,32),RR(R,22,24)]];
  var tops=[];dims.forEach(function(d,i){var bx=cx+RR(R,-6,6),rx=d[0],h=d[1];boxes.push([bx,y,rx,h]);y-=h+6;});
  var hb=boxes[boxes.length-1],hy=hb[1]-hb[3]-6;var brim=EP(hb[0],hy-2,hb[2]+12,5);var crown=[[hb[0]-16,hy-2],[hb[0]-14,hy-22],[hb[0]+14,hy-22],[hb[0]+16,hy-2]];
  var fth=curve([[hb[0]+12,hy-12],[hb[0]+28,hy-34],[hb[0]+20,hy-48]],6),FT=tube(fth,function(u){return 4*(1-u)+0.6;});var o0=sol.slice();behind(s,[rays(FT.P,fth[0],8)],o0);LY(s,sol,FT.P,0);
  LY(s,sol,RP(hb[0]-15,hy-10,hb[0]+15,hy-6),1,0);LY(s,sol,crown,0);LY(s,sol,brim,0);
  boxes.slice().reverse().forEach(function(B,i){var bx=B[0],b=B[1],rx=B[2],h=B[3],ry=rx*0.26;
    var lid=EP(bx,b-h-6,rx+3,ry+1);LY(s,sol,lid,0);var lb=[[bx-rx-3,b-h-6],[bx-rx-3,b-h]].concat(arc(bx,b-h,rx+3,ry+1,PI,0).slice(1)).concat([[bx+rx+3,b-h-6]]);LY(s,sol,lb,0);
    var body=[[bx-rx,b-h],[bx-rx,b]].concat(arc(bx,b,rx,ry,PI,0).slice(1)).concat([[bx+rx,b-h]]);var o=sol.slice();var k=i%3;
    var pat=k===0?[zz(bx-rx,bx+rx,b-h,b+ry,RR(R,5,7))]:k===1?[rows(bx-rx,bx+rx,b-h+4,b+ry,4)]:[scallopRows(bx-rx,bx+rx,b-h+2,b+ry,8,6)];
    var rib=[[bx-3,b-h],[bx-3,b+ry],[bx+3,b+ry],[bx+3,b-h]];LY(s,sol,rib,0);clipIn(s,pat,body,o.concat([rib]));LY(s,sol,body,0);});
  var ch=[150+f*RR(R,60,80),fy];LY(s,sol,RP(ch[0]-24,fy-50,ch[0]+24,fy-44),1.2,0);LY(s,sol,RP(ch[0]-22,fy-100,ch[0]-18,fy-50),0);[ch[0]-20,ch[0]+20].forEach(function(x){LY(s,sol,RP(x-2,fy-44,x+2,fy),0);});LY(s,sol,RP(ch[0]-22,fy-100,ch[0]+22,fy-94),0);
  var gl=[ch[0]+f*4,fy-58];LY(s,sol,[[gl[0]-12,gl[1]],[gl[0]-10,gl[1]+8],[gl[0]+12,gl[1]+8],[gl[0]+14,gl[1]]],0);
  var bg=[];floorS(bg,R,fy,RI(R,14,18));bg.push(rows(4,296,10,fy-10,RR(R,6.5,7.5)));var mr=150+f*RR(R,40,60);bg.push(EP(mr,60,24,32));bg.push(EP(mr,60,20,28));
  behind(s,bg,sol);return s;});

S('Comal with tortillas',['Puffed on the Griddle','Flip with Your Fingers','Morning Masa','Kitchen in Oaxaca','Warm Stack in a Cloth'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,140,146),cx=150-f*RR(R,30,40);
  var tor=EP(cx+RR(R,-8,8),ty-18,30,8);var o=sol.slice();behind(s,[spots0(cx,ty-18)],o);LY(s,sol,tor,0);
  function spots0(x,y){var p=[];for(var i=0;i<8;i++){var a=RR(R,0,TAU),r=RR(R,6,24);p.push([x+Math.cos(a)*r,y+Math.sin(a)*r*0.25],[x+Math.cos(a)*r+2,y+Math.sin(a)*r*0.25+1]);}return p;}
  var com=EP(cx,ty-14,64,17);var o2=sol.slice();clipIn(s,hatch(com,2.4,0),com,o2.concat([tor]));LY(s,sol,com,0);LY(s,sol,EP(cx,ty-14,68,19),0);
  var hd=[[cx-f*68,ty-14],[cx-f*96,ty-20],[cx-f*96,ty-14],[cx-f*68,ty-8]];LY(s,sol,hd,0);
  var bn=[[cx-40,ty-2],[cx+40,ty-2],[cx+44,ty+4],[cx-44,ty+4]];LY(s,sol,bn,1.2,0);
  var bx=150+f*RR(R,60,80),bt=ty-2;var bsk=[[bx-36,bt-30],[bx+36,bt-30],[bx+30,bt],[bx-30,bt]];var o3=sol.slice();
  var cl=[[bx-30,bt-30],[bx-40,bt-44],[bx-10,bt-40],[bx+20,bt-48],[bx+42,bt-36],[bx+36,bt-30]];LY(s,sol,curve(cl.concat([cl[0]]),4),0);
  for(var t=0;t<4;t++){LY(s,sol,EP(bx,bt-32-t*3,26,6),0);}
  clipIn(s,[zz(bx-36,bx+36,bt-30,bt,4),rows(bx-36,bx+36,bt-26,bt,6)],bsk,o3);LY(s,sol,bsk,0);
  var mo=[bx+f*RR(R,0,10),bt+0];var bowl=[cx+f*RR(R,20,30),ty+30];
  var mc=150+f*RR(R,110,124),mb=ty+40;var mol=[[mc-22,mb-26],[mc+22,mb-26],[mc+16,mb-6],[mc-16,mb-6]];LY(s,sol,EP(mc,mb-26,22,5),0);LY(s,sol,mol,1.6,f*60);[mc-12,mc,mc+12].forEach(function(x){LY(s,sol,[[x-4,mb-6],[x+4,mb-6],[x+3,mb],[x-3,mb]],0);});
  LY(s,sol,[[mc+4,mb-30],[mc+18,mb-56],[mc+24,mb-54],[mc+10,mb-28]],0);
  return onTable(s,R,ty+4,sol);});

S('Baked Alaska',['Meringue Peaks, Torched','Ice Cream in Disguise','Hot Outside, Cold Inside','The Dessert Arrives','Golden Tips'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,148,154),cx=150+f*RR(R,-8,8),rx=RR(R,64,70),h=RR(R,76,84);
  var dome=[];var n=RI(R,14,17);for(var i=0;i<=n;i++){var a=PI+i/n*PI,px=cx+Math.cos(a)*rx,py=ty-14+Math.sin(a)*h;dome.push([px,py]);}
  var pk=[];for(var j=0;j<dome.length-1;j++){var a2=dome[j],b2=dome[j+1],m=lerp(a2,b2,0.5),dx=m[0]-cx,dy=m[1]-(ty-14),l=Math.hypot(dx,dy)||1;pk.push(a2,[m[0]+dx/l*RR(R,7,12)+RR(R,-3,3),m[1]+dy/l*RR(R,7,12)]);}pk.push(dome[dome.length-1]);
  var D=pk.concat([[cx+rx,ty-8],[cx-rx,ty-8]]);var o=sol.slice();
  LY(s,sol,D,0);clipIn(s,[scallopRows(cx-rx-10,cx+rx+10,ty-14-h,ty-10,RR(R,11,13),RR(R,8,9))],D,o);clipIn(s,hatch(RP(f>0?cx+rx*0.35:cx-rx-12,ty-h-24,f>0?cx+rx+12:cx-rx*0.35,ty),1.6,f*60),D,o);
  var cake=RP(cx-rx-2,ty-10,cx+rx+2,ty-2);LY(s,sol,cake,1.4,0);
  var pl=EP(cx,ty,rx+22,8);LY(s,sol,pl,0);LY(s,sol,EP(cx,ty-1,rx+12,5),0);
  var sl=[150-f*RR(R,104,116),ty+18];var spl=EP(sl[0],sl[1],26,6);var wd=[[sl[0]-16,sl[1]-4],[sl[0]+16,sl[1]-4],[sl[0]+6,sl[1]-40]];LY(s,sol,wd,0);clipIn(s,[rows(sl[0]-16,sl[0]+16,sl[1]-34,sl[1]-4,5)],wd,[]);LY(s,sol,spl,0);
  var sp=[150+f*RR(R,100,116),ty+20];LY(s,sol,[[sp[0]-30,sp[1]],[sp[0]+20,sp[1]-6],[sp[0]+30,sp[1]-4],[sp[0]+20,sp[1]-2]],0);
  return onTable(s,R,ty+6,sol);});

S('Madeleines on a tray',['Shells from the Oven','The Hump Means Success','Butter and Lemon Zest','Twelve Scallops','Dipped in Tea'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,150,156),tx0=RR(R,30,46),tx1=tx0+RR(R,150,160),tt=ty-RR(R,70,76);
  function shell(cx,cy,w,h,a){var P=[];for(var i=0;i<=18;i++){var t=PI+i/18*PI;P.push([cx+Math.cos(t)*w,cy+Math.sin(t)*h*(i%2?1:0.94)]);}P.push([cx+w*0.3,cy+h*0.35],[cx,cy+h*0.42],[cx-w*0.3,cy+h*0.35]);P=rot(P,cx,cy,a);
    var rb=[];for(var k=1;k<8;k++){var tt2=PI+k/8*PI;rb.push([cx,cy+h*0.3],[cx+Math.cos(tt2)*w*0.9,cy+Math.sin(tt2)*h*0.9],[cx,cy+h*0.3]);}return {P:P,rib:rot(rb,cx,cy,a)};}
  var loose=[[150+f*RR(R,64,80),ty-10,0.2*f],[150+f*RR(R,96,112),ty-6,-0.3*f]];loose.forEach(function(L){var S2=shell(L[0],L[1],18,16,L[2]);var o=sol.slice();behind(s,[S2.rib],o);LY(s,sol,S2.P,0);});
  var cup=[150+f*RR(R,90,110),ty-24];var cP=vaseP(cup[0],ty-26,[[0,12],[12,16],[22,18]]);LY(s,sol,EP(cup[0],ty-48,18,4),0);LY(s,sol,cP,0);LY(s,sol,EP(cup[0],ty-24,24,5),0);LY(s,sol,[[cup[0]+f*16,ty-44],[cup[0]+f*26,ty-40],[cup[0]+f*17,ty-32]],0);
  var tray=[[tx0,tt],[tx1,tt],[tx1+16,ty-6],[tx0-16,ty-6]];
  var cols=4,rws=3;for(var r=rws-1;r>=0;r--)for(var c=0;c<cols;c++){var u=(c+0.5)/cols,v=(r+0.5)/rws,a=lerp(lerp(tray[0],tray[1],u),lerp(tray[3],tray[2],u),v),sc=0.8+v*0.3;
    var S3=shell(a[0],a[1]+4,17*sc,14*sc,0);var o2=sol.slice();if(R()<0.85){behind(s,[S3.rib],o2);LY(s,sol,S3.P,0);}else{LY(s,sol,S3.P,0);clipIn(s,[S3.rib],S3.P,[]);}}
  var o3=sol.slice();clipIn(s,hatch(tray,2.4,f*20),tray,o3);LY(s,sol,tray,0);LY(s,sol,[[tx0-16,ty-6],[tx1+16,ty-6],[tx1+16,ty],[tx0-16,ty]],0);
  return onTable(s,R,ty,sol);});

S('Dim sum cart',['Steamers Stacked High','Point and It Is Yours','Sunday Yum Cha','Har Gow Coming Through','Lids Up, Steam Out'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),cx=150+f*RR(R,-14,0),cw=RR(R,96,104),ct=fy-RR(R,64,70);
  var stacks=[cx-cw*0.3,cx+cw*0.22];stacks.forEach(function(x,i){var n=RI(R,3,4),y=ct;for(var k=0;k<n;k++){var rx=RR(R,22,26),h=12;
      if(k===n-1){LY(s,sol,EP(x,y-h-4,rx,rx*0.28),0);var o0=sol.slice();clipIn(s,[zz(x-rx,x+rx,y-h-12,y-h+4,3)],EP(x,y-h-4,rx,rx*0.28),o0);LY(s,sol,EP(x,y-h-10,5,2),0);}
      var b=[[x-rx,y-h],[x-rx,y]].concat(arc(x,y,rx,rx*0.28,PI,0).slice(1)).concat([[x+rx,y-h]]);var o=sol.slice();clipIn(s,[zz(x-rx,x+rx,y-h,y+rx*0.28,2.4)],b,o);LY(s,sol,b,0);y-=h;}
    var st=[];for(var sx=0;sx<3;sx++){var x0=x-10+sx*10;st.push([x0,y-20],[x0+3,y-26],[x0,y-32]);}LS(s,sol,curve([[x-8,y-18],[x-4,y-28],[x-10,y-36],[x-4,y-46]],4));});
  var tp=[cx+cw*0.42,ct];var tpt=vaseP(tp[0],ct,[[0,10],[10,12],[18,8],[20,4]]);LY(s,sol,tpt,1,f*60);LY(s,sol,[[tp[0]-10,ct-8],[tp[0]-20,ct-16],[tp[0]-18,ct-12]],0);
  var top=RP(cx-cw/2,ct,cx+cw/2,ct+6);LY(s,sol,top,1.2,0);var shelf=RP(cx-cw/2,fy-26,cx+cw/2,fy-20);LY(s,sol,shelf,1.2,0);
  [cx-cw/2+4,cx+cw/2-4].forEach(function(x){LY(s,sol,RP(x-2,ct+6,x+2,fy-14),0);LY(s,sol,EP(x,fy-7,6,6),0);});
  var bs=[[cx-cw/2+10,fy-26],[cx-cw/2+40,fy-26],[cx-cw/2+40,fy-40],[cx-cw/2+10,fy-40]];LY(s,sol,EP(cx-cw/2+25,fy-40,15,4),0);LY(s,sol,bs,0);
  var hd=[[cx+f*cw/2,ct+2],[cx+f*(cw/2+20),ct-14],[cx+f*(cw/2+24),ct-12],[cx+f*cw/2,ct+8]];LY(s,sol,hd,0);
  var card=RP(cx-14,ct+10,cx+14,ct+26);LY(s,sol,card,0);LS(s,sol,[[cx-10,ct+16],[cx+10,ct+16]]);LS(s,sol,[[cx-10,ct+21],[cx+6,ct+21]]);
  var tb=[150-f*RR(R,100,116),fy-50];LY(s,sol,EP(tb[0],tb[1],50,10),0);LY(s,sol,[[tb[0]-50,tb[1]],[tb[0]-48,tb[1]+12]].concat(arc(tb[0],tb[1]+12,48,9,PI,0).slice(1)).concat([[tb[0]+50,tb[1]]]),0);LY(s,sol,RP(tb[0]-4,tb[1]+18,tb[0]+4,fy),0);
  [tb[0]-20,tb[0]+16].forEach(function(x){LY(s,sol,EP(x,tb[1]-2,8,2.4),0);});
  var lan=[];for(var l=0;l<4;l++){var lx=30+l*80,ly=RR(R,26,36);lan.push([[lx,4],[lx,ly-10]],EP(lx,ly,8,10),[[lx-4,ly+10],[lx,ly+16],[lx+4,ly+10]]);}
  var bg=[];floorS(bg,R,fy,RI(R,14,18));A(bg,lan);bg.push(rows(4,296,10,fy-10,RR(R,7,8)));behind(s,bg,sol);return s;});

S('Paris-Brest',['A Wheel of Choux','Praline Cream, Piped','Flaked Almonds on Top','Bicycle Race Pastry','Patisserie Window'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,146,152),cx=150+f*RR(R,-14,0),rx=RR(R,74,80),ry=rx*0.32,cy=ty-46;
  var al=[];for(var i=0;i<RI(R,14,18);i++){var a=RR(R,PI*1.05,PI*1.95),r=RR(R,0.7,0.95);var p=[cx+Math.cos(a)*rx*r,cy-14+Math.sin(a)*ry*r];al.push(poly(rot(EP(p[0],p[1],4,2),p[0],p[1],RR(R,-1,1))));}
  var top=[];for(var k=0;k<=40;k++){var a2=PI+k/40*PI;top.push([cx+Math.cos(a2)*rx,cy-10+Math.sin(a2)*(ry+8)+(k%4<2?-2:0)]);}
  var o=sol.slice();al.forEach(function(P){LY(s,sol,P.slice(0,-1),0);});
  var upper=top.concat([[cx+rx,cy-4]]).concat(arc(cx,cy-4,rx*0.5,ry*0.45,0,-PI).slice(1)).concat([[cx-rx,cy-4]]);LY(s,sol,upper,0);clipIn(s,hatch(upper,2.4,f*20),upper,o.concat(al.map(function(P){return P.slice(0,-1);})));
  var cream=[];for(var x=cx-rx;x<=cx+rx;x+=6){cream.push([x,cy-4+Math.sqrt(Math.max(0,1-Math.pow((x-cx)/rx,2)))*ry*0.4],[x+3,cy+6+Math.sqrt(Math.max(0,1-Math.pow((x+3-cx)/rx,2)))*ry*0.4]);}
  var cr=[[cx-rx,cy-4]].concat(cream).concat([[cx+rx,cy-4]]);LS(s,sol,cream);
  var lower=[[cx-rx,cy+6]].concat(arc(cx,cy+6,rx,ry+6,PI,0).slice(1)).concat([[cx+rx,cy+6],[cx+rx,cy-4],[cx-rx,cy-4]]);var o2=sol.slice();clipIn(s,hatch(lower,1.8,f*80),lower,o2);LY(s,sol,lower,0);
  var st=EP(cx,ty-8,rx+20,ry+6);LY(s,sol,st,0);LY(s,sol,[[cx-14,ty-8+ry],[cx-10,ty],[cx+10,ty],[cx+14,ty-8+ry]],0);
  var tw=[150-f*RR(R,108,120),ty];LY(s,sol,[[tw[0]-14,ty],[tw[0]-12,ty-46],[tw[0]+12,ty-46],[tw[0]+14,ty]],0);LY(s,sol,EP(tw[0],ty-46,12,3),0);clipIn(s,[rows(tw[0]-14,tw[0]+14,ty-38,ty,4)],[[tw[0]-14,ty],[tw[0]-12,ty-46],[tw[0]+12,ty-46],[tw[0]+14,ty]],[]);
  var fk=[150+f*RR(R,104,116),ty+14];LY(s,sol,[[fk[0]-30,fk[1]],[fk[0]+10,fk[1]-4],[fk[0]+30,fk[1]-8],[fk[0]+30,fk[1]-4],[fk[0]+10,fk[1]],[fk[0]-30,fk[1]+3]],0);
  return wallT(s,R,ty+4,sol);});

S('Weathercock on a steeple',['Wind from the West','Gilded Rooster','Top of the Parish','Turning All Morning','North, South and a Bird'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,-4),ck=RR(R,80,86),sz=RR(R,1.75,1.9);
  var CK=[[0,0],[6,-4],[12,-10],[15,-16],[14,-20],[16,-24],[15,-28],[17,-31],[19,-29],[21,-32],[23,-28],[22,-25],[27,-23],[22,-21],[21,-16],[19,-14],[17,-12],[10,-12],[2,-14],[-6,-20],[-12,-30],[-16,-36],[-20,-32],[-18,-22],[-24,-28],[-27,-22],[-22,-12],[-26,-14],[-24,-6],[-14,-2],[-4,2]];
  var co=CK.map(function(p){return [cx+f*(p[0]-2)*sz,ck+p[1]*sz];});
  eye(s,cx+f*(17-2)*sz,ck-26*sz,1.6);
  var o=sol.slice();var fe=[[cx+f*(-4)*sz,ck-14*sz],[cx+f*(-14)*sz,ck-28*sz]],fe2=[[cx+f*(-6)*sz,ck-10*sz],[cx+f*(-22)*sz,ck-18*sz]],wing=[[cx+f*0*sz,ck-10*sz],[cx+f*10*sz,ck-6*sz],[cx+f*0,ck-2*sz],[cx-f*10*sz,ck-6*sz]];
  behind(s,[fe,fe2,poly(wing)],o);LY(s,sol,co,0);clipIn(s,hatch(RP(cx-60,ck-70,cx+60,ck+4),2,f*40),co,o.concat([wing]));
  LY(s,sol,[[cx-1.5,ck+2],[cx-1.5,ck+64],[cx+1.5,ck+64],[cx+1.5,ck+2]],0);
  var ay=ck+16;LY(s,sol,[[cx-50,ay-1],[cx+40,ay-1],[cx+40,ay-5],[cx+52,ay],[cx+40,ay+5],[cx+40,ay+1],[cx-50,ay+1]],0);LY(s,sol,[[cx-50,ay],[cx-58,ay-6],[cx-56,ay],[cx-58,ay+6]],0);
  var cp=ck+30;LY(s,sol,[[cx-40,cp-1],[cx+40,cp-1],[cx+40,cp+1],[cx-40,cp+1]],0);
  var nx=cx-f*46;LS(s,sol,[[nx-4,cp+6],[nx-4,cp-6],[nx+4,cp+6],[nx+4,cp-6]]);var sx=cx+f*46;LS(s,sol,curve([[sx+4,cp-5],[sx-3,cp-5],[sx-3,cp-1],[sx+3,cp+1],[sx+3,cp+5],[sx-4,cp+5]],4));
  LY(s,sol,EP(cx,ck+40,5,5),1,0);
  var spire=[[cx-22,196],[cx-2,ck+64],[cx+2,ck+64],[cx+22,196]];
  var o2=sol.slice();var sh=[];for(var y=ck+72;y<196;y+=6){var w=(y-ck-64)/(196-ck-64)*20;var row=[[cx-w,y]];for(var x=cx-w;x<cx+w;x+=5)row.push([x+2.5,y+3],[x+5,y]);sh.push(row);}behind(s,[serp(sh)],o2);LY(s,sol,spire,0);clipIn(s,hatch([[cx,ck+64],[cx+f*22,196],[cx,196]],2,90),spire,o2);
  var bg=[];for(var c=0;c<RI(R,3,4);c++){var ccx=RR(R,20,280),ccy=RR(R,30,140);if(Math.abs(ccx-cx)<70)continue;var C=scallop(ccx,ccy,RR(R,26,40),RR(R,10,14),9,0.2);bg.push(C);bg.push(rows(ccx-30,ccx+30,ccy+4,ccy+10,3));}
  bg.push([[4,182],[296,182]]);for(var r=0;r<RI(R,4,5);r++){var rx=RR(R,10,280);if(Math.abs(rx-cx)<40)continue;var hh=RR(R,14,26);bg.push([[rx,182],[rx,182-hh],[rx+10,182-hh-8],[rx+20,182-hh],[rx+20,182]]);}
  for(var t=0;t<RI(R,3,4);t++){var tx=RR(R,10,290);if(Math.abs(tx-cx)<40)continue;var tc=scallop(tx,168,RR(R,10,14),RR(R,10,12),8,0.15);bg.push(tc);}
  H(bg,RP(4,183,296,196),3,0);
  return fin(s,R,bg,sol,182);});

S('Ice storm in an orchard',['Every Twig in Glass','Freezing Rain Overnight','Glazed Apple Trees','Branches Ringing','Silver Thaw'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,158,164);
  function tree(x,b,sz){var tw=[];function br(p,a,L,d){if(d>3||L<7)return;var e=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L];tw.push([p,e]);
      if(d>=3){var ic=[];var n=Math.max(2,Math.floor(L/4));for(var i=1;i<n;i++){var c=lerp(p,e,i/n);ic.push(c,[c[0],c[1]+RR(R,3,7)],c);}tw.push([p].concat(ic).concat([e]));}
      br(e,a-RR(R,0.35,0.6),L*RR(R,0.62,0.75),d+1);br(e,a+RR(R,0.35,0.6),L*RR(R,0.62,0.75),d+1);}
    var trunk=[[x-sz*0.12,b],[x-sz*0.08,b-sz*0.8],[x+sz*0.08,b-sz*0.8],[x+sz*0.12,b]];LY(s,sol,trunk,1.6,90);
    br([x,b-sz*0.8],-PI/2-0.6,sz*0.55,0);br([x,b-sz*0.8],-PI/2+0.6,sz*0.55,0);br([x,b-sz*0.8],-PI/2,sz*0.5,1);tw.forEach(function(t){LS(s,sol,t);});}
  var xs=[150-f*RR(R,70,90),150+f*RR(R,40,60)];tree(xs[0],gy+20,RR(R,62,70));tree(xs[1],gy+6,RR(R,50,56));
  var fn=[];var fy=gy+30;var posts=[];for(var x=4;x<=296;x+=RR(R,34,40))posts.push(x);posts.forEach(function(px){LY(s,sol,RP(px-2.5,fy-30,px+2.5,fy+4),0);});
  [fy-24,fy-10].forEach(function(y){var ic=[[4,y]];for(var x2=4;x2<296;x2+=RR(R,7,11))ic.push([x2,y],[x2+1,y+RR(R,3,8)],[x2+2,y]);ic.push([296,y]);LS(s,sol,ic);LS(s,sol,[[4,y-1],[296,y-1]]);});
  var bg=[];gnd(bg,R,gy-6,RR(R,4.4,5));for(var t=0;t<RI(R,4,6);t++){var tx=RR(R,10,290),tb=gy-6;bg.push([[tx,tb],[tx,tb-24]],[[tx,tb-16],[tx-10,tb-30]],[[tx,tb-16],[tx+10,tb-30]],[[tx,tb-24],[tx,tb-34]]);}
  hills(bg,R,gy-8,RR(R,18,28),5);var rn=[];for(var r=0;r<40;r++){var rx=RR(R,6,294),ry=RR(R,8,gy-50);rn.push([[rx,ry],[rx-3,ry+8]]);}
  return fin(s,R,bg,sol,gy-30);});

S('Sun shower over a meadow',['Rain with the Sun Out','Brief and Bright','Light Through the Shower','Meadow Getting Wet','Warm Rain in May'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,138,146);
  var cl=[150-f*RR(R,30,50),RR(R,44,52)],cw=RR(R,80,90),ch=RR(R,26,30);var C=scallop(cl[0],cl[1],cw,ch,12,0.12);C.pop();C=C.map(function(p){return [p[0],Math.min(p[1],cl[1]+ch*0.6)];});var o=sol.slice();clipIn(s,hatch(RP(cl[0]-cw,cl[1],cl[0]+cw,cl[1]+ch),2.2,0),C,o);LY(s,sol,C,0);
  var rain=[];for(var x=cl[0]-cw*0.85;x<cl[0]+cw*0.85;x+=RR(R,6,8)){var y0=cl[1]+ch*0.55,y1=gy+RR(R,-10,20);rain.push([x,y0],[x-f*(y1-y0)*0.22,y1],[x+RR(R,6,8)*0.5,y0]);}LS(s,sol,rain);
  var sun=[150+f*RR(R,70,90),RR(R,42,50)];var S2=EP(sun[0],sun[1],16,16);LY(s,sol,S2,0);var sr=[];for(var i=0;i<16;i++){var a=i/16*TAU,r1=19,r2=i%2?28:36;sr.push([sun[0]+Math.cos(a)*r1,sun[1]+Math.sin(a)*r1],[sun[0]+Math.cos(a+0.1)*r2,sun[1]+Math.sin(a+0.1)*r2],[sun[0]+Math.cos(a+TAU/16)*r1,sun[1]+Math.sin(a+TAU/16)*r1]);}LS(s,sol,sr);
  var fl=[];for(var k=0;k<RI(R,9,12);k++){var fx=RR(R,10,290),fb=RR(R,gy+16,190),h=RR(R,14,26);fl.push([fx,fb,h]);}
  fl.sort(function(a,b){return b[1]-a[1];}).forEach(function(F){var c=[F[0],F[1]-F[2]];var P=scallop(c[0],c[1],5,5,6,0.5);P.pop();LY(s,sol,P,0);LY(s,sol,EP(c[0],c[1],1.6,1.6),0);LS(s,sol,[[F[0],F[1]],[c[0],c[1]+5]]);lf(s,sol,[F[0],F[1]-4],[F[0]+RR(R,-8,8),F[1]-12],2.2,0);});
  var bg=[];bg.push([[4,gy],[296,gy]]);var gr=[];for(var y=gy+6;y<196;y+=RR(R,6,8))gr.push(tufts(4,296,y,RR(R,3,5),R));bg.push(serp(gr));
  var tr=[150+f*RR(R,110,130),gy];var tc=scallop(tr[0],tr[1]-40,RR(R,22,28),RR(R,22,26),9,0.12);bg.push(tc);H(bg,tc.slice(0,-1),2.6,f*40);bg.push(RP(tr[0]-3,tr[1]-18,tr[0]+3,tr[1]));
  hills(bg,R,gy-2,RR(R,20,30),4.6);var ps=[];for(var x2=4;x2<296;x2+=RR(R,14,20))ps.push([x2,gy-10],[x2+4,gy-22]);
  return fin(s,R,bg,sol,gy-30);});

// ---- batch 34 Daily Super Sketch: inside a grand piano, a close-up with no horizon (type 2) ----
MASTER={name:'Inside a grand piano',titles:['Two Hundred Strings','Under the Lid','Felt, Steel and Iron','Bass Crossing Treble','Where the Sound Lives','The Harp Inside'],build:function(R){
  var s=[],sol=[],f=sgn(R),by=RR(R,160,164),pin=by+10;
  function X(x){return f>0?x:300-x;}
  function P(pts){return pts.map(function(p){return [X(p[0]),p[1]];});}
  // treble bridge curve (where treble strings end) and bass bridge
  var tb=curve([[112,RR(R,22,28)],[170,RR(R,32,38)],[230,RR(R,58,66)],[288,RR(R,104,112)]],10);
  function tEnd(x){return interpY(tb,x);}
  // --- foreground: the prop stick and the bentside rim
  var pr0=[RR(R,250,262),196],pr1=[RR(R,286,292),RR(R,6,12)];var stick=tube([pr0,lerp(pr0,pr1,0.5),pr1],function(u){return 4.2-u*1.4;});LY(s,sol,P(stick.P),0);clipIn(s,[P(rows(240,296,8,196,4))],P(stick.P),[]);
  // --- front edge of the case at the bottom (music desk rail), wood grain
  var rail=P([[4,184],[296,184],[296,196],[4,196]]);LY(s,sol,rail,0);clipIn(s,[P(wave(4,296,188,0.8,30,R()*6)),P(wave(4,296,192,0.8,26,R()*6).reverse())],rail,[]);
  // --- tuning pins: two staggered rows as one stroke of ticks, the pin block edge behind them
  var pinsS=[];[0,1].forEach(function(r){var y=pin+r*6,row=[];for(var x=12+r*2;x<290;x+=4.2){row.push([x,y],[x,y-4],[x+1.2,y-4],[x+1.2,y]);}if(r)row.reverse();A(pinsS,row);});
  LS(s,sol,P(pinsS));
  // --- dampers: felt blocks in a row over the strings, from bass into the middle treble
  var dy=RR(R,128,134),dm=[];var dx0=14,dx1=RR(R,226,234);var cur=[dx0,dy];dm.push(cur);for(var x2=dx0;x2<dx1;x2+=7){dm.push([x2,dy],[x2,dy-12],[x2+5,dy-12],[x2+5,dy],[x2+7,dy]);}
  var dmP=P([[dx0-2,dy-14],[dx1+2,dy-14],[dx1+2,dy+2],[dx0-2,dy+2]]);LY(s,sol,dmP,0);clipIn(s,[P(dm)],dmP,[]);
  var drail=P([[dx0-4,dy-20],[dx1+4,dy-20],[dx1+4,dy-15],[dx0-4,dy-15]]);LY(s,sol,drail,1.2,0);
  // --- plate struts between string sections (over the soundboard, beside strings)
  var st=[[184,6.5,-0.06],[244,6,-0.12]];var struts=[];
  st.forEach(function(S1){var x=S1[0],w=S1[1],k=S1[2],yt=tEnd(x)-12;var Q=P([[x-w,by],[x+w,by],[x+w+k*(by-yt),yt],[x-w+k*(by-yt),yt]]);struts.push(Q);var o=sol.slice();
    var bolts=[];for(var y=yt+20;y<by-8;y+=RR(R,40,50))bolts.push(P(spiral(x+k*(by-y),y,0.6,2.6,1.6)));behind(s,bolts,o);LY(s,sol,Q,0);clipIn(s,hatch(Q,1.8,90),Q,o.concat(bolts.map(function(b){return EP(b[0][0],b[0][1],3,3);})));});
  // --- bass strings: overstrung, crossing above the tenor section on a slant (wound strings drawn double)
  var bassL=[],bn=RI(R,18,20);for(var i=0;i<bn;i++){var x=16+i*4.4,top=[x+RR(R,0.42,0.42)*(by-40)+0,RR(R,0,0)+40-i*0.6];bassL.push([[x,by],[x+0.46*(by-44+i*0.8),44-i*0.8]]);}
  var bS=[];bassL.forEach(function(L,i){var a=L[0],b=L[1];if(i%2)bS.push(b,a);else bS.push(a,b);});
  var bassReg=P([[14,by],[16+bn*4.4+2,by],[16+bn*4.4+2+0.46*(by-44),44-bn*0.8],[14+0.46*(by-44),44]]);
  var bb=P([[14+0.46*(by-50),48],[16+bn*4.4+0.46*(by-50),48-bn*0.8],[16+bn*4.4+0.46*(by-50)+2,54-bn*0.8],[14+0.46*(by-50),54]]);LY(s,sol,bb,1,0);
  var o2=sol.slice();clipIn(s,[P(bS)],bassReg,o2);sol.push(bassReg);
  // --- treble strings in unison pairs, three sections
  var secs=[[104,176],[192,238],[252,286]];
  secs.forEach(function(sc){var p=[],d=1;for(var x=sc[0];x<=sc[1];x+=4.4){var e=tEnd(x)+2,ln=[[x,by],[x-0.05*(by-e),e]];
      if(d>0)p.push(ln[0],ln[1]);else p.push(ln[1],ln[0]);d=-d;}behind(s,[P(p)],sol);});
  // bridge and hitch pins
  var bridge=tb.map(function(q){return [q[0],q[1]];});var br2=bridge.map(function(q){return [q[0],q[1]-5];});behind(s,[P(bridge),P(br2.reverse())],sol);
  var hp=[];for(var x3=112;x3<288;x3+=4.2){var y3=tEnd(x3)-12;hp.push([x3,y3+2],[x3,y3-2],[x3+2.1,y3-2],[x3+2.1,y3+2]);}behind(s,[P(hp)],sol);
  // --- the iron plate: outline with lightening holes showing the soundboard grain beneath
  var plate=P([[6,by+2],[6,24]].concat(quad([6,24],[60,4],[130,10],14).slice(1)).concat(curve([[130,10],[220,22],[280,60],[294,110],[294,by+2]],8).slice(1)));
  var holes=[P(blob([[24,30],[60,18],[96,20],[80,40],[40,46]],4)),P(blob([[150,14],[200,18],[214,26],[180,28],[152,24]],4)),P(blob([[262,64],[284,82],[288,100],[276,96],[260,76]],4))];
  var o3=sol.slice();holes.forEach(function(H2){var g=rows(4,296,6,120,3.6);clipIn(s,[rotateAbout(g,150,60,f*0.5)],H2,o3);LY(s,sol,H2,0);});
  var ros=[];[[120,24],[236,40],[40,90]].forEach(function(q){ros.push(P(spiral(q[0],q[1],0.6,5,2.4)));});ros.forEach(function(r){LS(s,sol,r);});
  behind(s,[plate],sol);
  // capo bar and understring felt near the pins, plate inner edge
  var capo=P([[100,by-16],[290,by-16],[290,by-12],[100,by-12]]);LY(s,sol,capo,0);
  behind(s,[P(zz(8,292,by-6,by+1,2.6))],sol);
  behind(s,[scaleAbout(plate,150,100,0.95)],sol);
  var pl2=P([[6,by+2],[6,60],[14+0.46*(by-50)-30,60],[14,by]]);clipIn(s,[P(rows(4,120,62,by,4))],pl2,sol.slice());
  // plate surface between holes: light stipple hatch in the free corners
  // no corner hatch
  // --- the soundboard beyond the bridge, right side, with grain running diagonally
  var sb=P([[130,10]].concat(curve([[130,10],[220,22],[280,60],[294,110]],8).slice(1)).concat(tb.slice().reverse().map(function(q){return [q[0],q[1]-14];})));
  clipIn(s,[rotateAbout(rows(-60,360,-80,280,4.2),150,80,f*0.6)],sb,sol.slice());
  // --- rim of the case at the very edge
  var rim=P([[296,4],[296,196]]);behind(s,[rim],sol);
  return s;}};

return {number:34,startedOn:"2026-12-14",notes:NOTES34,master:MASTER||undefined,subjects:SUBJ};
})();
