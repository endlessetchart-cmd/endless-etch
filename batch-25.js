// Endless Etch — batch 25. 48 subjects for 2026-12-05 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

S('Oryx in the dunes',['Horns Like Lances','Desert Walker','Long Shadow, Noon','Sand to the Hocks','Straight-Horned'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,168),f=sgn(R),cx=RR(R,135,165);
  var o={cx:cx,gy:gy,L:RR(R,74,82),H:RR(R,30,34),leg:RR(R,40,46),f:f,nl:RR(R,26,30),nu:RR(R,0.9,1.1),hl:20,hh:12,lw:3.2,g:2.2,ear:0.25,bodyG:0};
  var by=gy-o.leg-o.H*0.5,top=by-o.H*0.5,nb=[cx+f*o.L*0.4,top+o.H*0.3],hd=[nb[0]+f*o.nl*Math.cos(o.nu),nb[1]-o.nl*Math.sin(o.nu)];
  var hb=[hd[0]-f*1,hd[1]-6],hlen=RR(R,58,70),ha=RR(R,0.35,0.55);
  [0,5].forEach(function(dd){var tip=[hb[0]-f*(hlen*Math.sin(ha))-f*dd,hb[1]-hlen*Math.cos(ha)];var P=lens([hb[0]+f*dd*0.4,hb[1]],tip,1.6);LY(s,sol,P,0);clipIn(s,[zz(Math.min(hb[0],tip[0]),Math.max(hb[0],tip[0]),tip[1],hb[1],2.6)],P);});
  var q=Q4(s,sol,R,o);
  // face mask and flank stripe
  H(s,blob([[q.hd[0]+f*2,q.hd[1]-4],[q.hd[0]+f*14,q.hd[1]+2],[q.hd[0]+f*10,q.hd[1]+6],[q.hd[0],q.hd[1]+2]],3),1.2,f*30);
  var st=[[cx-f*o.L*0.42,by+4],[cx+f*o.L*0.4,by+6],[cx+f*o.L*0.4,by+11],[cx-f*o.L*0.42,by+9]];clipIn(s,hatch(st,1.1,0),q.body);
  limb(s,sol,[q.tail,[q.tail[0]-f*6,q.tail[1]+14],[q.tail[0]-f*5,q.tail[1]+30]],2,1,1.2,90);
  dunesBG(s,R,bg,sol,gy);return s;});

S('Markhor on a crag',['Corkscrew Crown','Beard in the Wind','Ledge Above Nothing','King of the Scree','Spiral Horns, Cold Air'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,130,160),gy=RR(R,128,136);
  var o={cx:cx,gy:gy,L:RR(R,62,68),H:RR(R,30,34),leg:RR(R,26,30),f:f,nl:RR(R,18,22),nu:RR(R,0.7,0.9),hl:18,hh:12,lw:3.4,g:2,ear:0.15,bodyG:RR(R,2.2,2.6)};
  var by=gy-o.leg-o.H*0.5,top=by-o.H*0.5,nb=[cx+f*o.L*0.4,top+o.H*0.3],hd=[nb[0]+f*o.nl*Math.cos(o.nu),nb[1]-o.nl*Math.sin(o.nu)];
  [0,6].forEach(function(dd){var b=[hd[0]-f*dd*0.5,hd[1]-6],t=[b[0]-f*RR(R,20,30)-f*dd,b[1]-RR(R,40,48)];var P=screwHorn(b,t,4,RR(R,3,3.6));LY(s,sol,P,0);clipIn(s,hatch(P,1.4,f*30),P);});
  var q=Q4(s,sol,R,o);
  // beard and long shaggy mane under neck and chest
  s.push(fringe(q.hd[0]-f*2,q.hd[0]+f*10,q.hd[1]+6,10,2.4,R).map(function(p){return [p[0],p[1]];}));
  var mx0=Math.min(cx+f*o.L*0.15,cx+f*o.L*0.55),mx1=Math.max(cx+f*o.L*0.15,cx+f*o.L*0.55);s.push(fringe(mx0,mx1,q.bot-2,12,2.6,R));
  limb(s,sol,[q.tail,[q.tail[0]-f*5,q.tail[1]-6]],2.4,1.2,0);
  var crag1=blob([[cx-80,gy+2],[cx-70,gy-4],[cx+40,gy-6],[cx+82,gy+2],[cx+90,gy+30],[cx+60,196],[cx-90,196],[cx-96,gy+40]],5);crag(s,sol,R,crag1,RR(R,2.4,2.8));
  s.push([[cx-40,gy+12],[cx-20,gy+30],[cx-28,gy+50]],[[cx+30,gy+8],[cx+44,gy+40]]);
  var b2=[];peaks(b2,R,RR(R,118,126),RR(R,60,80),RI(R,3,4),2.6);b2.push(waterS(R,4,296,RR(R,140,150),195,7,0.6));behind(s,b2,sol);
  return sky(s,R,90,sol);});

S('Coati on a log',['Ringed Tail Raised','Nose First','Forager at Dusk','Tail Like a Flag','Snuffling Bark'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,135,160),ly=gy-RR(R,16,20);
  var o={cx:cx,gy:ly-6,L:RR(R,60,66),H:RR(R,24,28),leg:RR(R,14,17),f:f,nl:8,nu:0.2,hl:28,hh:12,lw:3.4,g:1.8,ear:0.12,bodyG:RR(R,2.1,2.5),bodyA:f*-60};
  var q=Q4(s,sol,R,o);
  s.push([[q.hd[0]+f*o.hl*0.98,q.hd[1]+3],[q.hd[0]+f*(o.hl+3),q.hd[1]+3]]);
  var sp=[q.tail,[q.tail[0]-f*14,q.tail[1]-12],[q.tail[0]-f*16,q.tail[1]-40],[q.tail[0]-f*6,q.tail[1]-68],[q.tail[0]+f*4,q.tail[1]-74]];
  var t=tube(curve(sp,6),function(u){return 5.2-3.2*u;});LY(s,sol,t.P,0);
  for(var i=4;i<t.L.length-4;i+=8){var P=[t.L[i],t.L[i+4],t.R[i+4],t.R[i]];clipIn(s,hatch(P,1,f*20),t.P);}
  logH(s,sol,cx-RR(R,80,90),ly+8,RR(R,10,12),RR(R,170,190),2.4);
  forestBG(s,R,bg,sol,gy);return s;});

S('Box turtle in the leaves',['Domed and Patient','Slow Road Home','Autumn Shell','Carrying the House','Hinged and Hidden'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,166),f=sgn(R),cx=RR(R,135,165),rx=RR(R,54,60),ry=RR(R,40,46),b=gy-6;
  var hx=cx+f*(rx+8),hy=b-16;LY(s,sol,EP(hx+f*4,hy-3,1.8,1.8),0.6,0);
  var head=blob([[hx-f*10,hy+8],[hx-f*8,hy-6],[hx+f*6,hy-9],[hx+f*14,hy-3],[hx+f*13,hy+4],[hx+f*2,hy+8]],5);LY(s,sol,head,0);s.push([[hx+f*8,hy+3],[hx+f*14,hy+2]]);spots(s,head,R,4,1.3);
  [[0.55,1],[-0.6,1]].forEach(function(k){var x=cx+f*rx*k[0];var P=blob([[x-6,b-6],[x+6,b-6],[x+8,gy],[x-8,gy]],4);LY(s,sol,P,1.4,45);s.push(comb(x-8,x+8,gy,3,4));});
  var dome=[[cx-rx,b]].concat(arc(cx,b,rx,ry*1.0,PI,TAU).slice(1)).concat([[cx+rx,b]]);LY(s,sol,dome,0);
  var rim=[[cx-rx,b],[cx-rx-2,b+4],[cx+rx+2,b+4],[cx+rx,b]];LY(s,sol,rim,0);s.push(zz(cx-rx,cx+rx,b,b+4,7));
  // scutes: vertebral row plus side plates, each with growth rings
  var cols=5,ys=[b-ry*0.95,b-ry*0.55,b-ry*0.15];
  for(var c=1;c<cols;c++){var x=cx-rx+c*2*rx/cols;var tp=b-ry*Math.sqrt(Math.max(0,1-Math.pow((x-cx)/rx,2)));s.push(curve([[x,tp],[x+(x-cx)*0.08,b-ry*0.45],[x+(x-cx)*0.15,b]],6));}
  s.push(arc(cx,b,rx*0.98,ry*0.58,PI*1.08,PI*1.92));
  for(var c2=0;c2<cols;c2++){var xc=cx-rx+(c2+0.5)*2*rx/cols,yt=b-ry*0.72*Math.sqrt(Math.max(0.2,1-Math.pow((xc-cx)/rx,2)));var w=rx/cols*0.55;s.push(rect(xc-w*0.6,yt-4,xc+w*0.6,yt+3));
    var yb=b-ry*0.22;s.push(poly([[xc-w*0.5,yb-4],[xc+w*0.5,yb-4],[xc+w*0.6,yb+2],[xc-w*0.6,yb+2]]));H(s,[[xc-w*0.9,yb-9],[xc+w*0.9,yb-9],[xc+w*0.9,yb+3],[xc-w*0.9,yb+3]],RR(R,1.6,2),RR(R,30,60));}
  var back=[[cx-f*rx*0.9,b],[cx-f*(rx+10),b+2],[cx-f*rx*0.7,gy]];LY(s,sol,back,1.4,0);
  // fallen leaves along the ground
  for(var i=0;i<RI(R,7,10);i++){var lx=RR(R,10,290);if(Math.abs(lx-cx)<rx+18)continue;var a=RR(R,-0.5,0.5),L=RR(R,12,18),p0=[lx,gy+RR(R,4,24)];leafB(s,sol,p0,[p0[0]+L*Math.cos(a),p0[1]+L*Math.sin(a)*0.5],RR(R,4,6));}
  forestBG(s,R,bg,sol,gy);return s;});

S('Slow loris on a branch',['Moon-Eyed','Night Shift, Slowly','Grip and Wait','Owl-Eyed Climber','Hush in the Leaves'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,135,165),by=RR(R,120,128),hr=RR(R,17,19);
  var bp=[[4,by+RR(R,2,8)],[90,by+2],[cx,by],[220,by-RR(R,2,8)],[296,by-RR(R,8,16)]];
  var hx=cx+f*RR(R,12,18),hy=by-RR(R,46,52);
  [-1,1].forEach(function(k){var ex=hx+k*hr*0.42,ey=hy-1;LY(s,sol,EP(ex,ey,1.6,1.6),0.5,0);LY(s,sol,EP(ex,ey,5.4,5.8),0,0);LY(s,sol,blob([[ex-6,ey-10],[ex+5,ey-9],[ex+8,ey+2],[ex+4,ey+9],[ex-6,ey+7],[ex-8,ey-2]],4),1,k*40);});
  LY(s,sol,[[hx-1.5,hy+6],[hx+1.5,hy+6],[hx,hy+9]],0);
  var hd=blob([[hx-hr,hy-2],[hx-hr*0.7,hy-hr*0.8],[hx,hy-hr],[hx+hr*0.7,hy-hr*0.8],[hx+hr,hy-2],[hx+hr*0.6,hy+hr*0.7],[hx,hy+hr*0.85],[hx-hr*0.6,hy+hr*0.7]],5);LY(s,sol,hd,0);
  s.push([[hx,hy-hr],[hx,hy-6]]);
  [-1,1].forEach(function(k){LY(s,sol,EP(hx+k*hr*0.85,hy-hr*0.55,4,3.4),1,0);});
  // arms and feet gripping the branch
  [[-1,-18],[1,14],[1,30]].forEach(function(a,i){var x0=cx+a[1]*f,y0=by-22-i*4;limb(s,sol,[[x0,y0],[x0+f*a[0]*4,by-12],[x0+f*a[0]*2,by-2]],4,3,1.4,f*60);s.push(arc(x0+f*a[0]*2,by-1,4,3,0,PI));});
  var bd=blob([[cx-26,by-6],[cx-30,by-26],[cx-14,by-44],[cx+6,by-48],[cx+24,by-34],[cx+28,by-12],[cx+12,by-4]],6);LY(s,sol,bd,RR(R,2,2.4),f*70);
  bough(s,sol,R,bp,7,4,RR(R,2.2,2.6));var tw=[[220,by-6],[250,by-30],[262,by-52]];bough(s,sol,R,tw,3,1.2,2);spray(s,sol,R,tw[2],RI(R,4,6),1);spray(s,sol,R,[60,by],RI(R,3,4),-1);
  var bg=[];forestBG(s,R,bg,sol,190);return s;});

S('Serval in tall grass',['All Ears','Spotted Sprinter','Listening Down','Tall Grass, Long Legs','Patient Pounce'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,164,170),f=sgn(R),cx=RR(R,135,160);
  var o={cx:cx,gy:gy,L:RR(R,66,72),H:RR(R,26,30),leg:RR(R,44,50),f:f,nl:RR(R,14,18),nu:RR(R,0.7,0.9),hl:17,hh:15,lw:3,g:2,ear:0.01,bodyG:0};
  var by0=gy-o.leg-o.H*0.5,nb0=[cx+f*o.L*0.4,by0-o.H*0.2],hd0=[nb0[0]+f*o.nl*Math.cos(o.nu),nb0[1]-o.nl*Math.sin(o.nu)];
  [[-2,0],[6,1]].forEach(function(e){var ex=hd0[0]+f*e[0],ey=hd0[1]-8;var P=blob([[ex-5,ey+2],[ex-6,ey-12],[ex,ey-19],[ex+6,ey-12],[ex+5,ey+2]],4);LY(s,sol,P,e[1]?1.2:0,0);s.push([[ex,ey-2],[ex,ey-14]]);});
  s.push(tufts(cx-60,cx+60,gy,RR(R,26,34),R));
  var q=Q4(s,sol,R,o);
  spots(s,q.body,R,RI(R,14,18),2.2);spots(s,q.head,R,3,1.2);
  s.push([[q.hd[0]+f*o.hl*0.9,q.hd[1]+5],[q.hd[0]+f*(o.hl+8),q.hd[1]+3]],[[q.hd[0]+f*o.hl*0.9,q.hd[1]+6],[q.hd[0]+f*(o.hl+8),q.hd[1]+8]]);
  var tp=[q.tail,[q.tail[0]-f*10,q.tail[1]+8],[q.tail[0]-f*14,q.tail[1]+22]];var t=tube(curve(tp,6),function(u){return 3.2-1*u;});LY(s,sol,t.P,0);A(s,bands(t,3));
  savannaBG(s,R,bg,sol,gy);return s;});

S('Curlew on the mudflat',['Long Bill, Low Tide','Probing the Mud','Wader in Silver','Sickle Bill','Call Across the Flats'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,150,156),f=sgn(R),cx=RR(R,135,160),by=gy-RR(R,40,46),fy=gy+RR(R,10,16);
  var hx=cx+f*30,hy=by-18;LY(s,sol,EP(hx+f*3,hy-2,1.4,1.4),0.5,0);
  var bill=[[hx+f*6,hy],[hx+f*30,hy+10],[hx+f*48,hy+30],[hx+f*46,hy+31],[hx+f*28,hy+13],[hx+f*6,hy+3]];bill=curve(bill.slice(0,3),5).concat(curve(bill.slice(3),5));LY(s,sol,bill,0);
  var hd=EP(hx,hy,8,6.5);LY(s,sol,hd,0);s.push([[hx-f*6,hy-2],[hx+f*7,hy-3]]);
  var wing=blob([[cx-f*20,by-10],[cx+f*14,by-12],[cx+f*20,by-2],[cx-f*4,by+6],[cx-f*34,by+4]],4);LY(s,sol,wing,0);
  for(var i=0;i<5;i++){var x=cx-f*(26-i*9);s.push([[x,by-8],[x-f*5,by-2],[x,by+3]]);}
  limb(s,sol,[[cx+f*16,by-6],[hx-f*3,hy+4]],6,4.5,1.6,f*60);
  var bd=blob([[cx-f*40,by+2],[cx-f*20,by-12],[cx+f*12,by-14],[cx+f*24,by-4],[cx+f*14,by+12],[cx-f*14,by+12]],5);LY(s,sol,bd,RR(R,1.8,2.2),f*-30);
  [[4,2],[-6,-2]].forEach(function(k){var x=cx+f*k[0];s.push([[x,by+10],[x+f*k[1],by+26],[x,gy]]);s.push([[x-4,gy],[x+6,gy],[x,gy],[x+f*3,gy+1]]);});
  // reflection, puddle and worm casts
  var rf=[];for(var y=gy+3;y<gy+16;y+=3.2)rf.push([[cx-f*30+RR(R,-3,3),y],[cx+f*22+RR(R,-3,3),y]]);A(s,rf);
  bg.push([[4,gy-28],[296,gy-28]]);var p=[],d=1,yy=gy-24,gg=2.6;while(yy<195){var w=wave(4,296,yy,0.8,RR(R,30,60),R()*6);if(d<0)w.reverse();A(p,w);d=-d;gg=Math.min(5,gg*1.08);yy+=gg;}bg.push(p);
  for(var cl=0;cl<RI(R,3,5);cl++){var mx=pick(R,[RR(R,10,cx-60),RR(R,cx+70,290)]),my=RR(R,gy+10,186);bg.push(scallop(mx,my,RR(R,10,16),3,6,0.3));}
  for(var j=0;j<RI(R,5,8);j++){var wx=RR(R,10,290),wy=RR(R,gy+6,190);if(Math.abs(wx-cx)<40)continue;bg.push(spiral(wx,wy,0.5,3,2,0).map(function(q){return [q[0],wy+(q[1]-wy)*0.5];}));}
  bg.push(waterS(R,4,296,gy-44,gy-30,4,0.8));return fin2(s,R,bg,sol,gy-46);});

S('Grebe with chicks aboard',['Riding on Mother','Striped Passengers','Ferry on the Mere','Crested and Proud','Three Aboard'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,128,134),f=sgn(R),cx=RR(R,135,160),bw=RR(R,40,46);
  var nx=cx+f*bw*0.7,hx=nx+f*8,hy=wy-RR(R,56,62);
  LY(s,sol,EP(hx+f*3,hy-1,1.5,1.5),0.5,0);LY(s,sol,[[hx+f*6,hy-2],[hx+f*24,hy+1],[hx+f*6,hy+3]],0);
  var crest=[[hx-f*8,hy-2],[hx-f*10,hy-12],[hx-f*2,hy-6],[hx+f*2,hy-13],[hx+f*5,hy-4]];LY(s,sol,crest,1,f*20);
  var ruff=blob([[hx-f*12,hy+2],[hx+f*2,hy+2],[hx+f*6,hy+12],[hx-f*2,hy+18],[hx-f*14,hy+14]],4);LY(s,sol,ruff,1.2,f*60);
  var hd=EP(hx,hy,7,6);LY(s,sol,hd,0);
  limb(s,sol,[[hx-f*2,hy+12],[nx-f*2,wy-30],[nx-f*6,wy-10]],4,6,0);
  var nc=RI(R,2,3);for(var i=0;i<nc;i++){var cxk=cx+f*(6-i*16),cyk=wy-RR(R,20,24);var ch=blob([[cxk-7,cyk+4],[cxk-6,cyk-4],[cxk+2,cyk-6],[cxk+8,cyk-1],[cxk+6,cyk+5]],4);
    var hx2=cxk+f*7,hy2=cyk-8;LY(s,sol,EP(hx2,hy2,3.6,3.2),0,0);s.push([[hx2+f*3,hy2],[hx2+f*6,hy2+1]]);LY(s,sol,ch,0);clipIn(s,[zz(cxk-8,cxk+8,cyk-7,cyk+6,2.4)],ch);}
  var body=blob([[cx-f*bw,wy-12],[cx-f*bw*0.5,wy-22],[cx+f*bw*0.4,wy-20],[cx+f*bw*0.9,wy-10],[cx+f*bw*0.7,wy],[cx-f*bw*0.9,wy]],5);LY(s,sol,body,RR(R,2,2.4),f*30);
  // reflection and ripples, reeds behind
  var rf=[];for(var y=wy+3;y<wy+24;y+=2.6)rf.push([[cx-f*bw*0.9+RR(R,-3,3),y],[cx+f*bw*0.8+RR(R,-3,3),y]]);A(s,rf);
  for(var k=0;k<3;k++)s.push(ellipse(cx,wy+2,bw+12+k*12,4+k*3));
  bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1));bg.push([[4,wy],[296,wy]]);
  var rd=[],rx0=RR(R,4,40);for(var x=rx0;x<296;x+=RR(R,4,7)){var h=RR(R,40,70);rd.push([[x,wy],[x+RR(R,-3,3),wy-h]]);if(R()<0.25)rd.push(lens([x,wy-h+2],[x,wy-h-12],2));}
  A(bg,rd);return fin2(s,R,bg,sol,wy-1);});

S('Condor on a dead tree',['Wings Held Open','Bald and Dignified','Waiting on the Thermal','White Collar, Black Coat','Lord of the Updraft'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,130,160),py=RR(R,108,116),ww=RR(R,64,74);
  var hx=cx+f*8,hy=py-RR(R,52,58);LY(s,sol,EP(hx+f*3,hy-2,1.5,1.5),0.5,0);
  var beak=[[hx+f*4,hy-3],[hx+f*14,hy],[hx+f*13,hy+6],[hx+f*9,hy+3],[hx+f*4,hy+3]];LY(s,sol,beak,0);
  var hd=blob([[hx-f*6,hy-4],[hx,hy-8],[hx+f*6,hy-4],[hx+f*5,hy+6],[hx-f*4,hy+7]],4);LY(s,sol,hd,0);s.push([[hx-f*2,hy-6],[hx-f*3,hy+5]]);
  var col=scallop(hx-f*2,hy+12,10,5,9,0.25);col.pop();LY(s,sol,col,0);
  var body=blob([[cx-16,py-40],[cx+16,py-40],[cx+20,py-10],[cx+8,py+6],[cx-8,py+6],[cx-20,py-10]],5);
  ww=RR(R,100,118);[-1,1].forEach(function(k){var sh=[cx+k*12,py-38],tipY=py-RR(R,52,62);var W=[sh,[cx+k*ww*0.35,py-58],[cx+k*ww*0.75,tipY],[cx+k*ww,tipY+4]];
    var nf=7;for(var i=0;i<nf;i++){var t=i/(nf-1),b=[cx+k*ww*(1-t*0.62),tipY+6+t*20],e=[b[0]+k*RR(R,10,16)*(1-t*0.5),b[1]+RR(R,10,16)];W.push(e,[b[0]-k*2,b[1]+2]);}
    W.push([cx+k*ww*0.3,py-14],[cx+k*14,py-18]);LY(s,sol,W,0);
    clipIn(s,hatch(W,RR(R,1.7,2.1),k*f*50),W,[[[cx+k*ww*0.3,py-44],[cx+k*ww*0.85,tipY+8],[cx+k*ww*0.8,tipY+20],[cx+k*ww*0.32,py-30]]]);});
  LY(s,sol,body,1.6,80);
  [-4,6].forEach(function(x){s.push([[cx+x,py+4],[cx+x,py+8],[cx+x-4,py+10],[cx+x,py+8],[cx+x+5,py+10]]);});
  var trunk=[[cx-60,196],[cx-48,150],[cx-30,py+14],[cx+10,py+8],[cx+70,py-8],[cx+110,py-30]];bough(s,sol,R,trunk,9,2.4,2.4);
  bough(s,sol,R,[[cx-44,160],[cx-80,120],[cx-90,90]],4,1.4,2);bough(s,sol,R,[[cx+50,py-2],[cx+62,py+26],[cx+80,py+34]],3,1,2);
  peaks(bg,R,RR(R,150,160),RR(R,60,80),RI(R,3,4),2.4);bg.push(waterS(R,4,296,RR(R,162,168),195,6,0.6));behind(s,bg,sol);return sky(s,R,100,sol);});

S('Skimmer cutting the water',['Slicing the Calm','Low Pass at Dusk','One Blade Down','Lower Jaw Fishing','Wake Behind a Wing'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,128,134),f=sgn(R),cx=RR(R,130,165),by=wy-RR(R,16,20);
  var hx=cx+f*24,hy=by-2;LY(s,sol,EP(hx+f*2,hy-2,1.5,1.5),0.5,0);
  var lo=[[hx+f*4,hy+2],[hx+f*12,wy+3],[hx+f*16,wy+3],[hx+f*6,hy+5]];LY(s,sol,lo,1,90);LY(s,sol,[[hx+f*4,hy],[hx+f*18,hy+5],[hx+f*4,hy+2]],0);
  var hd=EP(hx,hy,7,6);LY(s,sol,hd,0);clipIn(s,hatch(hd,1.2,0),hd,[[[hx-8,hy+1],[hx+8,hy+1],[hx+8,hy+8],[hx-8,hy+8]]]);
  var ww=RR(R,74,86),wl=RR(R,0.5,0.7);[1,-1].forEach(function(k){var root=[cx+f*k*2,by-4],tip=[cx-f*ww*0.6+k*f*10,by-ww*wl+k*8];var W=lens(root,tip,10);LY(s,sol,W,0);clipIn(s,hatch(W,RR(R,1.8,2.2),f*40),W,[lens(lerp(root,tip,0.1),lerp(root,tip,0.55),3)]);});
  var bd=blob([[cx-f*36,by-2],[cx-f*14,by-8],[cx+f*16,by-8],[cx+f*22,by+2],[cx+f*4,by+6],[cx-f*30,by+3]],4);LY(s,sol,bd,0);clipIn(s,hatch(bd,1.4,0),bd,[RP(cx-40,by,cx+40,by+8)]);
  s.push([[cx-f*36,by-2],[cx-f*46,by-6],[cx-f*42,by],[cx-f*48,by+2]]);
  // V-wake trailing back from the bill tip
  var tx=hx+f*14;s.push([[tx,wy+2],[tx-f*150,wy+12]],[[tx,wy+4],[tx-f*150,wy+22]]);
  var rf=[];for(var y=wy+5;y<wy+24;y+=2.4)rf.push([[cx-f*30+RR(R,-3,3),y],[cx+f*20+RR(R,-3,3),y]]);behind(s,rf,sol);
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,4.2,4.8),1));var shore=[];for(var x=4;x<=296;x+=4)shore.push([x,wy-10-4*Math.sin(x/40+R())]);bg.push(shore);H(bg,shore.concat([[296,wy],[4,wy]]),2,0);
  return fin2(s,R,bg,sol,wy-14);});

S('Orb weaver in its web',['Wheel of Silk','Morning Dew on the Spokes','At the Hub','Garden Architect','Spun Overnight'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,88,96),r=RR(R,70,78),n=RI(R,18,22),a0=R()*TAU;
  // spider
  var ab=EP(cx,cy+8,9,12);LY(s,sol,EP(cx,cy-8,5,5),1,0);LY(s,sol,ab,0);clipIn(s,hatch(ab,1.2,0),ab,[blob([[cx-4,cy+2],[cx+4,cy+2],[cx+2,cy+14],[cx-2,cy+14]],3)]);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(k){for(var j=0;j<2;j++){var a=k[1]<0?-1.0-j*0.45:0.6+j*0.5;var p0=[cx+k[0]*3,cy-8+j*3],p1=[cx+k[0]*(10+j*4)*1.2,cy-8+Math.sin(a)*14],p2=[cx+k[0]*(20+j*6),cy-8+Math.sin(a)*26+(k[1]>0?10:-6)];s.push([p0,p1,p2]);}});
  // frame threads to two twigs and the anchor points
  var tl=[cx-r-RR(R,30,40),cy-r-6],tr=[cx+r+RR(R,20,34),cy-r-12];bough(s,sol,R,[[4,cy-r+RR(R,-10,10)],[tl[0]+10,tl[1]],[cx-20,8]],3,1.4,1.6);bough(s,sol,R,[[296,cy-r+RR(R,0,20)],[tr[0]-6,tr[1]],[cx+30,8]],3,1.4,1.6);
  var fr=[];for(var i=0;i<n;i++){var a=a0+i*TAU/n,rr=r*(0.9+0.2*R());fr.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)*0.92]);}
  fr=fr.map(function(p){return [Math.max(8,Math.min(292,p[0])),Math.max(10,Math.min(190,p[1]))];});
  s.push(fr.concat([fr[0]]));fr.forEach(function(p){s.push([[cx,cy],p]);});
  // capture spiral, polygonal between spokes
  var sp=[],turns=RR(R,26,30),m=Math.round(turns*n);for(var j2=0;j2<=m;j2++){var t=j2/m,i2=j2%n,rr2=r*(0.16+0.78*t);var p=fr[i2],d=Math.hypot(p[0]-cx,p[1]-cy);sp.push([cx+(p[0]-cx)*rr2/d*Math.min(1,d/r),cy+(p[1]-cy)*rr2/d*Math.min(1,d/r)]);}
  behind(s,[sp],sol);s.push([fr[0],tl]);s.push([fr[Math.floor(n/2)],tr]);
  for(var k=0;k<RI(R,4,7);k++){var q=sp[RI(R,20,sp.length-1)];s.push(circle(q[0],q[1],1.2));}
  var bg=[];bg.push([[4,190],[296,190]]);bg.push(tufts(4,296,190,RR(R,14,22),R));var bx1=pick(R,[RR(R,40,70),RR(R,230,260)]),bush1=scallop(bx1,200,RR(R,44,54),40,9,0.12);bush1=bush1.filter(function(p){return p[1]<196;});bg.push(bush1);H(bg,bush1,2.4,RR(R,40,60));behind(s,bg,sol);return s;});

S('Scarab with its dung ball',['Rolling the World','Headstand Push','Sun Beetle','Bigger Than Itself','Straight Line Home'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,162,168),f=sgn(R),br=RR(R,30,34),bx=150+f*RR(R,30,44),by=gy-br;
  // beetle facing away from the ball, head down, hind legs braced up on the ball
  var bl=RR(R,52,58),ang=f*0.42,bc=[bx-f*(br+bl*0.42),gy-24];
  function T(u,v){var c=Math.cos(ang),sn=Math.sin(ang);return [bc[0]+f*(u*c)-v*sn,bc[1]+f*(u*sn)*1+v*c];}
  var head=blob([T(-bl*0.5,-6),T(-bl*0.62,-4),T(-bl*0.66,2),T(-bl*0.6,7),T(-bl*0.48,6)],3);LY(s,sol,head,1,0);
  s.push(comb(Math.min(T(-bl*0.66,0)[0],T(-bl*0.5,0)[0]),Math.max(T(-bl*0.66,0)[0],T(-bl*0.5,0)[0]),T(-bl*0.62,8)[1],3,2.4));
  // six legs: front pair to the ground, middle to the ground, hind up onto the ball
  var legs=[[T(-bl*0.4,6),[T(-bl*0.5,14)[0],gy-6],[T(-bl*0.62,14)[0],gy]],[T(-bl*0.1,8),[T(-bl*0.1,18)[0],gy-8],[T(-bl*0.05,20)[0],gy]],
    [T(bl*0.2,6),T(bl*0.42,-6),[bx-f*br*0.88,by-br*0.2]],[T(bl*0.3,4),T(bl*0.55,4),[bx-f*br*0.96,by+br*0.35]]];
  legs.forEach(function(L){LY(s,sol,tube(L,function(u){return 1.8-0.6*u;}).P,0);s.push(spikes(L,1,2,f));});
  var pro=blob([T(-bl*0.5,-7),T(-bl*0.2,-11),T(-bl*0.12,0),T(-bl*0.2,9),T(-bl*0.5,7)],4);LY(s,sol,pro,1.4,f*20);
  var ely=blob([T(-bl*0.14,-12),T(bl*0.25,-13),T(bl*0.5,-4),T(bl*0.48,6),T(bl*0.2,12),T(-bl*0.14,10)],5);LY(s,sol,ely,0);
  s.push([T(-bl*0.14,-1),T(bl*0.5,1)]);clipIn(s,hatch(ely,RR(R,1.3,1.6),f*60+20),ely,[blob([T(0,-9),T(bl*0.2,-10),T(bl*0.22,-5),T(0,-5)],3)]);
  var ball=EP(bx,by,br,br);LY(s,sol,ball,0);clipIn(s,[spiral(bx,by,2,br,RR(R,9,11),R()*6)],ball);
  for(var i=0;i<RI(R,4,6);i++){var a=RR(R,0,TAU),r=RR(R,6,br-6),q=[bx+r*Math.cos(a),by+r*Math.sin(a)];s.push([[q[0]-2,q[1]],[q[0]+2,q[1]+1]]);}
  // track behind the ball, dunes and a low sun
  var tr=[[bx+f*br*0.2,gy+2],[bx+f*150,gy+8]];s.push(tr,[[bx+f*br*0.2,gy+6],[bx+f*150,gy+14]]);
  bg.push([[4,gy],[296,gy]]);sand(bg,R,gy+9,RR(R,4.6,5.4));hills(bg,R,gy-2,RR(R,30,44),RR(R,3,3.6),[],RR(R,30,50));
  var sx=bx+f*RR(R,40,70),sun=circle(sx,gy-74,16);bg.push(sun);behind(s,bg,sol);sol.push(EP(sx,gy-74,16,16));return sky(s,R,gy-3,sol);});

S('Hawk moth at a flower',['Hovering Sip','Long Tongue, Dusk','Wings a Blur','Nectar at Nightfall','Night Hummingbird'],function(R){
  var s=[],sol=[],f=sgn(R),fx=150+f*RR(R,40,56),fy=RR(R,84,94);
  // moth large, hovering in front of the top trumpet, wings up and back
  var mx=fx-f*RR(R,74,82),my=fy+RR(R,4,12),hx=mx+f*24,hy=my;
  s.push(curve([[hx+f*5,hy+1],[hx+f*26,hy-2],[fx-f*4,fy+1]],8));
  LY(s,sol,EP(hx+f*3,hy-2,2.4,2.4),0.8,0);var hd=EP(hx,hy,7.5,7);LY(s,sol,hd,0);s.push([[hx+f*2,hy-6],[hx+f*12,hy-18]],[[hx-f*1,hy-6],[hx+f*6,hy-19]]);
  var ab=blob([[mx+f*18,my-9],[mx-f*14,my-9],[mx-f*44,my],[mx-f*16,my+10],[mx+f*18,my+9]],4);
  var th=EP(mx+f*10,my,12,10);LY(s,sol,th,1.4,0);LY(s,sol,ab,0);clipIn(s,[zz(Math.min(mx-f*44,mx+f*18),Math.max(mx-f*44,mx+f*18),my-10,my+10,4)],ab);
  for(var b=0;b<6;b++){var x=mx-f*(b*7-6);s.push([[x,my-9],[x-f*2,my+10]]);}
  var fwN=lens([mx+f*6,my-6],[mx-f*44,my-62],15),fwF=lens([mx+f*2,my-8],[mx-f*26,my-70],13),hwN=lens([mx-f*2,my-2],[mx-f*34,my-28],9);
  LY(s,sol,fwN,0);clipIn(s,hatch(fwN,RR(R,1.8,2.2),f*-40),fwN,[lens([mx-f*6,my-16],[mx-f*34,my-50],5)]);
  LY(s,sol,hwN,1.4,f*30);LY(s,sol,fwF,0);clipIn(s,hatch(fwF,2.4,f*50),fwF);
  // three trumpets on a climbing stem, leaves in pairs
  var st=[[fx+f*30,196],[fx+f*26,150],[fx+f*36,120],[fx+f*22,fy+6]];var sc=curve(st,6);
  [[fx,fy,0],[fx+f*14,fy+34,0.5],[fx+f*46,fy+18,-0.4]].forEach(function(t,i){var x=t[0],y=t[1],a=t[2]*f;
    var P=[[x,y-10],[x+f*34,y-2],[x+f*34,y+3],[x,y+10]];P=rot(P,x+f*34,y,a);var m=rot([[x,y]],x+f*34,y,a)[0];
    var lips=blob([[m[0],m[1]-14],[m[0]-f*10,m[1]-10],[m[0]-f*12,m[1]],[m[0]-f*10,m[1]+10],[m[0],m[1]+14],[m[0]+f*4,m[1]]],5);
    LY(s,sol,lips,0);s.push([[m[0]-f*2,m[1]-8],[m[0]-f*8,m[1]]],[[m[0]-f*2,m[1]+8],[m[0]-f*8,m[1]]]);LY(s,sol,P,0);s.push(rot([[x+f*4,y],[x+f*32,y]],x+f*34,y,a));
    var j=rot([[x+f*34,y]],x+f*34,y,a)[0];s.push([j,[fx+f*24,fy+12]]);});
  bough(s,sol,R,st,3.4,2,1.6);
  [0.25,0.45,0.65].forEach(function(t){var p=sc[Math.floor(t*sc.length)];leafB(s,sol,p,[p[0]+f*30,p[1]-8],8);leafB(s,sol,p,[p[0]-f*28,p[1]-12],7.5);});
  var bg=[];bg.push([[4,190],[296,190]]);bg.push(tufts(4,296,190,10,R));bg.push(rows(4,296,8,186,RR(R,5.5,6.5)));behind(s,bg,sol);return s;});

S('Dugong in seagrass',['Sea Cow Grazing','Meadow Underwater','Slow Mouthfuls','Gentle Giant','Fluke and Whiskers'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,104,112),L=RR(R,170,186),bed=RR(R,168,174);
  // head down to graze: spine dips at the front
  var sp=[];for(var i=0;i<=8;i++){var t=i/8;sp.push([cx+f*(L*0.42-t*L*0.92),cy-6*Math.sin(t*PI)+(t<0.2?(0.2-t)*60:0)]);}
  var tb=tube(curve(sp,6),function(u){return u<0.12?14+u*120:u<0.5?28:28-(u-0.5)/0.5*22;});
  var h0=sp[0],hx=h0[0]+f*6,hy=h0[1]+6;
  var disc=blob([[hx-f*12,hy-6],[hx+f*4,hy-2],[hx+f*10,hy+8],[hx+f*4,hy+18],[hx-f*10,hy+18],[hx-f*16,hy+8]],4);LY(s,sol,disc,0);
  s.push(comb(Math.min(hx-f*10,hx+f*6),Math.max(hx-f*10,hx+f*6),hy+18,3.4,2.2));for(var w=0;w<6;w++){var a=[hx-f*(2+w*2),hy+4+w*2];s.push([a,[a[0]-f*1,a[1]+1]]);}
  LY(s,sol,EP(h0[0]-f*16,h0[1]-10,1.8,1.8),0.6,0);s.push(arc(h0[0]-f*16,h0[1]-10,3.4,3,PI*1.1,PI*1.9));
  var fl=blob([[cx+f*L*0.22,cy+12],[cx+f*L*0.18,cy+34],[cx+f*L*0.1,cy+38],[cx+f*L*0.1,cy+16]],4);LY(s,sol,fl,1.4,f*30);
  var tl=sp[sp.length-1];var fluke=[[tl[0]+f*8,tl[1]-4],[tl[0]-f*18,tl[1]-8],[tl[0]-f*30,tl[1]-4],[tl[0]-f*14,tl[1]+2],[tl[0]-f*30,tl[1]+8],[tl[0]-f*18,tl[1]+12],[tl[0]+f*8,tl[1]+4]];LY(s,sol,curve(fluke,4),1.4,0);
  LY(s,sol,tb.P,0);var belly=tb.R.slice();clipIn(s,hatch(tb.P,RR(R,2.2,2.6),f*-8),tb.P,[tube(curve(sp,6).map(function(p){return [p[0],p[1]-8];}),function(u){return u<0.1?6:16;}).P]);
  s.push(curve(sp,6).map(function(p){return [p[0],p[1]-14];}).slice(4,-8));
  spots(s,tb.P,R,RI(R,5,8),1.2);
  // grazed trail and seagrass meadow
  for(var k=0;k<RI(R,30,38);k++){var x=RR(R,6,294),h=RR(R,16,44),b=bed+RR(R,-2,4);if(Math.abs(x-hx)<14)h=4;LS(s,sol,lens([x,b],[x+RR(R,-8,8),b-h],1.4));}
  var fish=[];for(var j=0;j<RI(R,2,3);j++){var fx=hx+f*RR(R,20,40),fy=hy+RR(R,-30,-10);fish.push([[fx,fy],[fx+f*6,fy-2],[fx+f*10,fy],[fx+f*6,fy+2],[fx,fy],[fx-f*3,fy-2],[fx-f*3,fy+2],[fx,fy]]);}
  A(s,fish);underwater(s,R,sol,bed);return s;});



// ---- batch 25 chunk B: sea life, plants, food, kitchen, instruments ----
function reefBG(s,R,sol,bed){var bg=[];seabed(bg,R,bed,0);for(var i=0;i<RI(R,3,5);i++){var x=RR(R,10,290),h=RR(R,20,40),w=RR(R,14,24);var P=scallop(x,bed-h*0.5,w,h*0.5,RI(R,6,9),0.18);P=P.filter(function(p){return p[1]<=bed+2;});bg.push(P);H(bg,P,2,RR(R,40,70));}
  for(var j=0;j<RI(R,2,4);j++){var x2=RR(R,10,290),b=bed;var br=[[x2,b],[x2+RR(R,-6,6),b-20],[x2+RR(R,-14,14),b-36]];bg.push(br);bg.push([br[1],[br[1][0]+10,br[1][1]-12]]);bg.push([br[1],[br[1][0]-10,br[1][1]-10]]);}
  bg.push(waterS(R,4,296,8,bed-6,RR(R,6,7),1));behind(s,bg,sol);return s;}

S('Boxfish on the reef',['Little Yellow Crate','Spotted Cube','Paddling Past Coral','Hexagon Armour','Small and Square'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,135,160),cy=RR(R,88,98),w=RR(R,46,52),h=RR(R,32,36),bed=RR(R,160,168);
  var ex=cx+f*w*0.62,ey=cy-h*0.35;LY(s,sol,EP(ex,ey,2.4,2.4),0.8,0);LY(s,sol,EP(ex,ey,5.4,5),0,0);
  var lips=EP(cx+f*(w+4),cy+h*0.12,3.4,3);LY(s,sol,lips,0);
  var fin1=[[cx+f*w*0.2,cy+2],[cx+f*w*0.05,cy+16],[cx-f*w*0.05,cy+14],[cx+f*w*0.05,cy+2]];LY(s,sol,curve(fin1,4),1.2,f*30);
  var body=[[cx-f*w*0.75,cy-h*0.75],[cx+f*w*0.6,cy-h*0.8],[cx+f*w,cy-h*0.2],[cx+f*w*0.95,cy+h*0.45],[cx+f*w*0.6,cy+h*0.8],[cx-f*w*0.75,cy+h*0.75],[cx-f*w*0.95,cy]];LY(s,sol,body,0);
  // hexagonal plates with a dot in each
  var hr=RR(R,6.5,7.5),pl=[];for(var r=-3;r<=3;r++)for(var c=-5;c<=5;c++){var px=cx+c*hr*1.5,py=cy+r*hr*1.73+(c%2?hr*0.86:0);if(pip([px,py],body))pl.push([px,py]);}
  var hx=[];pl.forEach(function(p){hx.push(hexP(p[0],p[1],hr*0.98,0));});clipIn(s,hx,body);pl.forEach(function(p,i){if(i%2===0)s.push(circle(p[0],p[1],1.3));});
  var tl=[cx-f*w*0.95,cy],tail=[tl,[tl[0]-f*18,tl[1]-12],[tl[0]-f*22,tl[1]-2],[tl[0]-f*20,tl[1]+12],tl];LY(s,sol,curve(tail,4),0);clipIn(s,[zz(Math.min(tl[0],tl[0]-f*22),Math.max(tl[0],tl[0]-f*22),tl[1]-12,tl[1]+12,2.2)],curve(tail,4));
  var df=[[cx-f*w*0.5,cy-h*0.75],[cx-f*w*0.62,cy-h*0.75-10],[cx-f*w*0.74,cy-h*0.74]];LY(s,sol,df,0);
  // bubbles touching the mouth stream upward
  var bb=[];var bx=cx+f*(w+6),by=cy-4;for(var i=0;i<4;i++){var q=[bx+f*i*2,by-i*9];bb.push(q);}s.push(bb);bb.forEach(function(q,i){s.push(circle(q[0],q[1],1.4+i*0.5));});
  reefBG(s,R,sol,bed);return s;});

S('Flounder on the seabed',['Both Eyes Up','Hiding in Plain Sand','Flat Out','Speckled Disguise','Lying Low'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,135,160),cy=RR(R,138,146),w=RR(R,74,82),h=RR(R,30,34),bed=RR(R,112,120);
  [[0.48,-0.45],[0.56,-0.15]].forEach(function(e){var x=cx+f*w*e[0],y=cy+h*e[1];LY(s,sol,EP(x,y,2,2),0.6,0);LY(s,sol,EP(x,y,5,4.4),0,0);});
  s.push(arc(cx+f*w*0.78,cy+h*0.15,6,4,f>0?PI*0.6:PI*0.4,f>0?PI*1.1:-PI*0.1));
  var body=[];for(var i=0;i<=40;i++){var a=i/40*TAU,rx=w*(Math.cos(a)>0?1:0.85),ry=h*(1+0.15*Math.cos(a));body.push([cx+f*rx*Math.cos(a)*(1-0.12*Math.abs(Math.sin(a))),cy+ry*Math.sin(a)]);}body.pop();
  var tl=[cx-f*w*0.82,cy];var tail=[[tl[0]+f*4,tl[1]-6],[tl[0]-f*20,tl[1]-16],[tl[0]-f*22,tl[1]+16],[tl[0]+f*4,tl[1]+6]];
  LY(s,sol,body,0);clipIn(s,[zz(cx-w,cx+w,cy-h*1.2,cy+h*1.2,3.2)],body,[EP(cx,cy,w*0.86,h*0.78)]);
  spots(s,EP(cx-f*6,cy,w*0.7,h*0.62),R,RI(R,14,20),2.2);s.push([[cx-f*w*0.75,cy],[cx+f*w*0.45,cy]]);
  LY(s,sol,curve(tail,4),0);clipIn(s,[zz(Math.min(tl[0],tl[0]-f*22),Math.max(tl[0],tl[0]-f*22),tl[1]-16,tl[1]+16,2.2)],curve(tail,4));
  // half-buried sand edge, shells, weed and the lit water above
  var bg=[];bg.push([[4,bed],[296,bed]]);var p=[],d=1;for(var y=bed+5;y<196;y+=RR(R,4.6,5.4)){var wv=wave(4,296,y,1,RR(R,16,26),R()*6);if(d<0)wv.reverse();A(p,wv);d=-d;}bg.push([[4,bed]].concat(p));
  for(var j=0;j<RI(R,3,5);j++){var sx=RR(R,10,290),sy=RR(R,bed+10,190);if(Math.abs(sx-cx)<w+20)continue;bg.push(arc(sx,sy,7,8,PI,TAU).concat([[sx+7,sy],[sx-7,sy]]));bg.push(zz(sx-6,sx+6,sy-6,sy,2));}
  for(var k=0;k<RI(R,3,5);k++){var kx=RR(R,10,290),kh=RR(R,40,80),pts=[];for(var t=0;t<=6;t++)pts.push([kx+5*Math.sin(t+k),bed-kh*t/6]);bg.push(curve(pts,5));bg.push(lens(pts[3],[pts[3][0]+12,pts[3][1]-10],3));}
  bg.push(waterS(R,4,296,8,bed-4,RR(R,5.6,6.4),1));behind(s,bg,sol);return s;});

S('Brittle star on a rock',['Five Snaking Arms','Night Crawler','Spines on the Stone','Starfish Cousin','Tidepool Dancer'],function(R){
  var s=[],sol=[],cx=RR(R,135,165),cy=RR(R,96,106),r0=RR(R,11,13),a0=R()*TAU;
  var disc=[];for(var i=0;i<10;i++){var a=a0+i*PI/5,r=i%2?r0*0.8:r0;disc.push([cx+r*Math.cos(a),cy+r*Math.sin(a)*0.8]);}disc=blob(disc,4);
  for(var k=0;k<5;k++){var a=a0+k*TAU/5,L=RR(R,62,80),curl=RR(R,-1,1)*1.4,pts=[];for(var t=0;t<=10;t++){var u=t/10,an=a+curl*u*u;pts.push([cx+(r0+L*u)*Math.cos(an),cy+(r0+L*u)*Math.sin(an)*0.8]);}
    var tb=tube(curve(pts,4),function(u){return 3.6-2.6*u;});LY(s,sol,tb.P,0);A(s,bands(tb,3));
    s.push(spikes(tb.L,2,2.4,1));}
  LY(s,sol,disc,0);s.push(spiral(cx,cy,1,r0*0.7,3,a0));
  [0,1,2,3,4].forEach(function(k){var a=a0+k*TAU/5;s.push([[cx,cy],[cx+r0*0.9*Math.cos(a),cy+r0*0.72*Math.sin(a)]]);});
  // the rock, a scatter of pebbles and barnacles, water above
  var rock=blob([[cx-120,150],[cx-90,64],[cx-20,46],[cx+70,52],[cx+124,96],[cx+110,156],[cx,166]],6);LY(s,sol,rock,0);
  clipIn(s,hatch(rock,RR(R,4.6,5.4),RR(R,30,60)),rock);
  for(var b=0;b<RI(R,6,9);b++){var bx=RR(R,cx-100,cx+100),by=RR(R,60,150);if(!pip([bx,by],rock)||Math.hypot(bx-cx,by-cy)<90)continue;s.push(circle(bx,by,3));s.push(circle(bx,by,1));}
  var bg=[];seabed(bg,R,RR(R,164,170),RI(R,2,3));bg.push(waterS(R,4,296,8,160,RR(R,6,7),1));behind(s,bg,sol);return s;});

S('Bleeding heart in flower',['Hearts on a String','Lockets in Spring','Drooping Row','Shade Garden','Pink Pendants'],function(R){
  var s=[],sol=[],gy=RR(R,176,182),f=sgn(R);
  // two arching stems hung with heart-shaped flowers, fern-like leaves below
  var arcs=[[[150-f*70,gy-40],[150-f*30,RR(R,36,46)],[150+f*50,RR(R,40,50)],[150+f*100,RR(R,90,100)]],[[150-f*40,gy-30],[150+f*10,RR(R,90,100)],[150+f*80,RR(R,96,106)],[150+f*118,RR(R,128,136)]]];
  arcs.forEach(function(st,ai){var c=curve(st,8),n=ai?5:6;
    for(var i=0;i<n;i++){var t=0.3+0.68*i/(n-1),p=c[Math.floor(t*(c.length-1))],sz=(ai?7:9)*(1.15-0.5*i/n);
      var fy=p[1]+sz*1.6,hx=p[0];var heart=[[hx,fy+sz*1.2],[hx-sz*1.05,fy],[hx-sz*0.9,fy-sz*0.7],[hx-sz*0.3,fy-sz*0.8],[hx,fy-sz*0.4],[hx+sz*0.3,fy-sz*0.8],[hx+sz*0.9,fy-sz*0.7],[hx+sz*1.05,fy]];heart=blob(heart,3);
      var drop=[[hx-sz*0.25,fy+sz*1.1],[hx,fy+sz*2],[hx+sz*0.25,fy+sz*1.1]];LY(s,sol,drop,0);
      LY(s,sol,heart,0);clipIn(s,hatch(heart,RR(R,1.7,2),70),heart,[EP(hx,fy+sz*0.25,sz*0.4,sz*0.6)]);s.push([[hx,p[1]],[hx,fy-sz*0.5]]);}
    bough(s,sol,R,st,2,1,1.4);});
  for(var k=0;k<RI(R,5,7);k++){var bx=RR(R,60,240),L=RR(R,40,60),a=RR(R,-2.4,-0.7);var tip=[bx+L*Math.cos(a),gy-6+L*Math.sin(a)];
    var leaf=fern([bx,gy],lerp([bx,gy],tip,0.5),tip,RR(R,8,11));LS(s,sol,leaf);}
  var bg=[];bg.push([[4,gy],[296,gy]]);H(bg,[[4,gy],[296,gy],[296,196],[4,196]],2.6,20);
  var fence=[];var fy0=RR(R,40,60);fence.push([[4,fy0],[296,fy0]],[[4,fy0+60],[296,fy0+60]]);A(fence,planks(4,fy0-20,296,gy,RR(R,16,20),true));behind(s,fence.concat(bg),sol);
  return sky(s,R,fy0-21,sol);});

S('Pollard willows by a ditch',['Fists of Willow','Crowned Stumps','Cut Back for Spring','Row Along the Ditch','Polled and Proud'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,138,146),n=RI(R,3,4),sc0=RR(R,1.15,1.3);
  for(var i=0;i<n;i++){var t=n===1?0.5:i/(n-1),sc=sc0*(1-0.22*t),x=RR(R,50,70)+t*RR(R,170,190),b=gy+16-t*14;
    var w=13*sc,h=46*sc,top=b-h;
    // whips rising from the knobbly head
    var whips=[];for(var k=0;k<RI(R,9,13);k++){var a=-PI/2+RR(R,-0.9,0.9),L=RR(R,40,70)*sc,p0=[x+RR(R,-w,w),top+2];whips.push(quad(p0,[p0[0]+Math.cos(a)*L*0.5,p0[1]+Math.sin(a)*L*0.6],[p0[0]+Math.cos(a)*L*1.1,p0[1]+Math.sin(a)*L]));}
    whips.forEach(function(st){LS(s,sol,st);var q=st[Math.floor(st.length*0.7)];s.push([q,[q[0]+4,q[1]+3]]);});
    var head=blob([[x-w*1.5,top+4],[x-w*1.2,top-6],[x-w*0.3,top-10],[x+w*0.6,top-8],[x+w*1.6,top+2],[x+w*1.1,top+12],[x-w*1.1,top+12]],5);LY(s,sol,head,0);clipIn(s,hatch(head,1.6,RR(R,20,60)),head);
    var tr=[[x-w*1.1,top+10],[x-w,b-8],[x-w*1.4,b],[x+w*1.4,b],[x+w,b-8],[x+w*1.1,top+10]];LY(s,sol,tr,0);clipIn(s,[zz(x-w*1.4,x+w*1.4,top+8,b,2.4)],tr,[blob([[x-w*0.3,top+20],[x+w*0.5,top+22],[x+w*0.4,top+34],[x-w*0.3,top+32]],3)]);}
  // ditch with reflections, field and distant hedge
  var dy=gy+RR(R,22,28);bg.push([[4,gy+4],[296,gy+20]]);bg.push([[4,dy],[296,dy-4]]);bg.push(waterS(R,4,296,dy+5,196,RR(R,4.6,5.4),0.8));H(bg,[[4,gy+4],[296,gy+20],[296,dy-4],[4,dy]],2,-30);
  bg.push([[4,gy],[296,gy]]);var hedge=scallopOutline?null:null;var hg=[];for(var x2=4;x2<=296;x2+=3)hg.push([x2,gy-10-3*Math.abs(Math.sin(x2/9))]);bg.push(hg);H(bg,hg.concat([[296,gy],[4,gy]]),1.8,70);
  return fin(s,R,bg,sol,gy-14);});

S('Hops on the bine',['Green Lanterns','Climbing the String','Brewing Weather','Papery Cones','Late Summer Bine'],function(R){
  var s=[],sol=[],f=sgn(R);
  // bine twisting up a string from the lower corner; cones in clusters with three-lobed leaves
  var st=[];for(var i=0;i<=12;i++){var t=i/12;st.push([150+f*(-90+t*160)+8*Math.sin(t*14),196-t*190]);}
  var sc=curve(st,6);
  var cones=[];for(var c=0;c<RI(R,6,8);c++){var p=sc[Math.floor((0.15+0.8*c/7)*(sc.length-1))],d=c%2?1:-1,cx=p[0]+d*RR(R,14,24),cy=p[1]+RR(R,8,16),h=RR(R,18,24),w=h*0.46;
    var P=[];for(var k=0;k<=20;k++){var a=k/20*TAU;P.push([cx+w*Math.sin(a)*(1-0.3*Math.max(0,Math.cos(a))),cy-h*0.5*Math.cos(a)]);}P.pop();
    LY(s,sol,P,0);clipIn(s,[scallopRows(cx-w,cx+w,cy-h*0.42,cy+h*0.5,w*0.55,h*0.18)],P);s.push([[cx,cy-h*0.5],p]);cones.push(P);}
  for(var l=0;l<RI(R,4,6);l++){var p2=sc[Math.floor((0.1+0.85*l/5)*(sc.length-1))],d2=l%2?-1:1,lx=p2[0]+d2*RR(R,22,30),ly=p2[1]-RR(R,4,10),r=RR(R,13,16);
    var lf=[];for(var k2=0;k2<=30;k2++){var a2=-PI/2+k2/30*TAU,rr=r*(0.55+0.45*Math.abs(Math.cos(a2*1.5)));lf.push([lx+rr*Math.cos(a2),ly+rr*Math.sin(a2)]);}lf.pop();
    LY(s,sol,lf,0);s.push([[lx,ly+r*0.6],[lx,ly-r*0.9]],[[lx,ly],[lx-r*0.7,ly-r*0.3]],[[lx,ly],[lx+r*0.7,ly-r*0.3]]);s.push([p2,[lx,ly+r*0.6]]);}
  var tb=tube(sc,function(u){return 2.4-1*u;});LY(s,sol,tb.P,0);clipIn(s,[zz(4,296,4,196,3)],tb.P);
  var stg=[[150+f*-96,196],[150+f*76,6]];LS(s,sol,stg);
  var bg=[];var wy=RR(R,140,150);bg.push([[4,wy],[296,wy]]);H(bg,[[4,wy],[296,wy],[296,196],[4,196]],RR(R,4,5),90*0.8);
  var poles=[];for(var x=RR(R,20,40);x<296;x+=RR(R,60,70)){poles.push([[x,wy],[x,30]]);}poles.push([[4,30],[296,30]]);A(bg,poles);
  for(var x2=10;x2<296;x2+=RR(R,14,18))bg.push([[x2,30],[x2+RR(R,-4,4),wy]]);
  return fin(s,R,bg,sol,wy-1);});

S('Bracket fungus on a stump',['Shelves of the Woods','Turkey Tail Tiers','Slow Rot, Bright Edge','Stump Staircase','After the Felling'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,170,176),cx=RR(R,135,165),tw=RR(R,46,52),tt=RR(R,74,84);
  // fungus shelves stacked on the near face of the stump
  var nb=RI(R,5,7);for(var i=0;i<nb;i++){var y=tt+12+i*(gy-tt-24)/nb,x=cx+RR(R,-tw*0.7,tw*0.7),w=RR(R,20,30)*(1-i*0.06),d=RR(R,8,12);
    var top=arc(x,y,w,d*0.6,PI,TAU),P=top.concat(arc(x,y,w,d*0.25,0,PI));LY(s,sol,P,0);
    for(var k=1;k<4;k++)s.push(arc(x,y,w*(1-k*0.22),d*0.6*(1-k*0.22),PI*1.05,PI*1.95));s.push(arc(x,y+1,w*0.98,d*0.25,0.2,PI-0.2));}
  // stump: cut top with rings, bark, roots
  var top=EP(cx,tt,tw,tw*0.28);LY(s,sol,top,0);for(var r=1;r<6;r++)s.push(EP(cx+RR(R,-1,1),tt,tw*r/6,tw*0.28*r/6).concat([[cx+tw*r/6,tt]]));s.push([[cx,tt],[cx+tw*0.8,tt+3]]);
  var body=[[cx-tw,tt],[cx-tw-2,gy-10],[cx-tw-18,gy],[cx+tw+18,gy],[cx+tw+2,gy-10],[cx+tw,tt]];LY(s,sol,body,0);
  clipIn(s,[zz(cx-tw-20,cx+tw+20,tt,gy,RR(R,3.4,4))],body);for(var j=0;j<4;j++){var bx=cx-tw+j*tw*0.66+RR(R,-4,4);s.push(curve([[bx,tt+6],[bx+3,(tt+gy)/2],[bx-2,gy-6]],6));}
  // moss tufts and leaf litter, woodland behind
  s.push(tufts(cx-tw-24,cx+tw+24,gy,6,R));
  for(var l=0;l<RI(R,5,8);l++){var lx=RR(R,10,290);if(Math.abs(lx-cx)<tw+30)continue;var p0=[lx,gy+RR(R,6,22)];leafB(s,sol,p0,[p0[0]+RR(R,10,16),p0[1]-RR(R,2,6)],RR(R,4,5));}
  forestBG(s,R,bg,sol,gy);return s;});

S('Peonies in a vase',['Blowsy and Heavy','Petals About to Fall','June on the Table','Overblown','Last of the Peonies'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,135,165),vw=RR(R,22,26),vh=RR(R,50,56),vt=ty-vh;
  var heads=[[cx-36,vt-38,22],[cx+30,vt-46,24],[cx-4,vt-70,20],[cx+58,vt-10,16],[cx-62,vt-6,15]];
  heads.forEach(function(h,i){var x=h[0]+RR(R,-4,4),y=h[1]+RR(R,-4,4),r=h[2]*RR(R,0.9,1.05);
    // ruffled bloom: concentric scalloped rings
    var outer=scallop(x,y,r,r*0.82,RI(R,7,9),0.14);outer.pop();LY(s,sol,outer,0);
    clipIn(s,[scallop(x,y,r*0.72,r*0.6,7,0.18),scallop(x,y+1,r*0.48,r*0.4,6,0.2),spiral(x,y,1,r*0.28,2.5,R()*6)],outer);
    clipIn(s,hatch(outer,1.6,60),outer,[EP(x-r*0.15,y-r*0.1,r*0.62,r*0.52)]);
    s.push([[x,y+r*0.6],[cx+(x-cx)*0.2,vt+2]]);});
  for(var l=0;l<RI(R,4,6);l++){var a=RR(R,-PI*0.95,-PI*0.05),p0=[cx+RR(R,-8,8),vt+2],L=RR(R,30,46);leafB(s,sol,p0,[p0[0]+L*Math.cos(a)*1.3,p0[1]+L*Math.sin(a)*0.6],RR(R,6,8));}
  var vase=[[cx-vw*0.6,vt],[cx-vw*0.5,vt+8],[cx-vw,vt+vh*0.45],[cx-vw*0.7,ty],[cx+vw*0.7,ty],[cx+vw,vt+vh*0.45],[cx+vw*0.5,vt+8],[cx+vw*0.6,vt]];vase=curve(vase.concat([vase[0]]),5);
  LY(s,sol,vase,0);clipIn(s,hatch(vase,RR(R,1.6,1.9),90),vase,[EP(cx-vw*0.35,vt+vh*0.45,vw*0.22,vh*0.3)]);LY(s,sol,EP(cx,vt,vw*0.6,2.4),0);
  for(var p=0;p<RI(R,2,3);p++){var px=cx+sgn(R)*RR(R,40,80),py=ty+RR(R,3,6);var pet=lens([px,py],[px+RR(R,8,12),py-2],3);s.push(pet.concat([pet[0]]));}
  wallT(s,R,ty,sol);return s;});

S('Pierogi on a plate',['Crimped by Hand','Butter and Onions','Sunday Dumplings','Half Moons','Pinched Edges'],function(R){
  var s=[],sol=[],ty=RR(R,118,126),cx=RR(R,140,160),pw=RR(R,118,126),py=ty+RR(R,36,42);
  var n=RI(R,7,9),pos=[];for(var i=0;i<n;i++){var a=i/n*TAU+R()*0.3,r=i===0?0:RR(R,34,66);pos.push([cx+r*Math.cos(a)*1.15,py-8+r*Math.sin(a)*0.3]);}
  pos.sort(function(a,b){return b[1]-a[1];});
  pos.forEach(function(p){var w=RR(R,26,30),h=RR(R,15,18),rot2=RR(R,-0.25,0.25);var P=[[p[0]-w,p[1]]].concat(arc(p[0],p[1],w,h,PI,TAU).slice(1)).concat([[p[0]+w,p[1]],[p[0]-w,p[1]]]);P=rot(P,p[0],p[1],rot2);
    var cr=[];var a2=arc(p[0],p[1],w-2,h-2,PI*1.02,PI*1.98);for(var k=0;k<a2.length;k++){cr.push(a2[k]);if(k%3===1){var q=a2[k];cr.push([q[0]+(q[0]-p[0])*0.12,q[1]+(q[1]-p[1])*0.2],q);}}cr=rot(cr,p[0],p[1],rot2);
    LY(s,sol,P,0);s.push(cr);clipIn(s,hatch(P,RR(R,2.4,2.8),RR(R,20,40)),P,[EP(p[0]-w*0.1,p[1]-h*0.5,w*0.5,h*0.3)]);});
  // onions on top, sour cream dollop, fork
  for(var o=0;o<RI(R,8,12);o++){var ox=cx+RR(R,-50,50),oy=py-RR(R,8,18);s.push(arc(ox,oy,3,1.6,0,PI));}
  var dx=cx+pw*0.55,dy=py-8;var dol=scallop(dx,dy,10,6,5,0.15);dol.pop();LY(s,sol,dol,0);s.push(spiral(dx,dy,1,6,1.5,0));
  var fk=[[cx-pw-6,py+10],[cx-pw*0.2,py-30]];LY(s,sol,lens(fk[0],lerp(fk[0],fk[1],0.6),2.6),0);
  plateS(s,sol,cx,py,pw);LY(s,sol,EP(cx,py+2,pw,pw*0.2),0);
  wallT(s,R,ty,sol);return s;});

S('Soft-boiled egg in an egg cup',['Toast Soldiers','Top Off','Runny in the Middle','Four Minutes','Breakfast at Eight'],function(R){
  var s=[],sol=[],ty=RR(R,166,170),cx=RR(R,110,140),ew=RR(R,24,27),cup=ty-RR(R,40,44),eh=RR(R,30,34);
  // egg standing in its cup, top sliced off showing the yolk, a spoon dipped in
  var cutY=cup-eh+8,sp0=[cx+4,cutY+2],sp1=[cx+ew+28,cutY-54];LY(s,sol,lens(lerp(sp0,sp1,0.35),sp1,2.4),1,0);LY(s,sol,EP(sp0[0]+2,sp0[1]-2,5,3),0);
  var yolk=EP(cx,cutY,ew*0.62,3.2);LY(s,sol,yolk,0);clipIn(s,hatch(yolk,0.9,0),yolk);
  var rim=[];for(var i=0;i<=20;i++){var t=i/20,x=cx-ew*0.9+1.8*ew*t;rim.push([x,cutY+(i%2?-2:1.5)]);}
  var egg=[[cx-ew*0.9,cutY]].concat(curve([[cx-ew*0.9,cutY],[cx-ew,cup-6],[cx-ew*0.98,cup+6]],5)).concat([[cx+ew*0.98,cup+6]]).concat(curve([[cx+ew*0.98,cup+6],[cx+ew,cup-6],[cx+ew*0.9,cutY]],5)).concat(rim.slice().reverse());
  LY(s,sol,egg,0);shadeE(s,cx,cup-4,ew*0.95,10,1.5,80,1,0.5);
  var cp=[[cx-ew*1.08,cup],[cx-ew*0.85,cup+14],[cx-ew*0.4,cup+22],[cx-ew*0.35,ty-8],[cx-ew*0.95,ty-3],[cx-ew*0.95,ty],[cx+ew*0.95,ty],[cx+ew*0.95,ty-3],[cx+ew*0.35,ty-8],[cx+ew*0.4,cup+22],[cx+ew*0.85,cup+14],[cx+ew*1.08,cup]];
  var C=curve(cp,4);LY(s,sol,C,0);clipIn(s,hatch(C,RR(R,1.5,1.8),90),C,[EP(cx-ew*0.45,cup+9,ew*0.22,6)]);
  // sliced-off cap upside down, plate of toast soldiers lying in a row
  var cx2=cx+ew+RR(R,22,28);var cap=[[cx2-13,ty]].concat(arc(cx2,ty,13,11,PI,0).reverse().slice(0)).concat([[cx2+13,ty]]);cap=[[cx2-13,ty-10],[cx2+13,ty-10]].concat(arc(cx2,ty-10,13,10,0,PI));LY(s,sol,cap,1.6,30);s.push(zz(cx2-12,cx2+12,ty-12,ty-8,2.2));
  var px=cx+RR(R,104,116),pw=RR(R,48,54);
  for(var k=0;k<RI(R,4,5);k++){var y0=ty-6-k*6,x0=px-pw*0.7+k*4;var T=[[x0,y0],[x0+pw*1.2,y0-3],[x0+pw*1.2,y0+3],[x0,y0+6]];LY(s,sol,T,0);s.push(zz(x0+2,x0+pw*1.15,y0,y0+5,4));}
  plateS(s,sol,px,ty-2,pw);
  var sx=cx-RR(R,56,66);var shaker=[[sx-8,ty],[sx-10,ty-26]].concat(arc(sx,ty-26,10,8,PI,TAU).slice(1)).concat([[sx+10,ty-26],[sx+8,ty]]);for(var h=0;h<5;h++)s.push(circle(sx-4+h*2,ty-30-(h%2)*2,0.8));LY(s,sol,shaker,0);clipIn(s,hatch(RP(sx-10,ty-20,sx+10,ty-2),1.8,90),shaker);
  wallT(s,R,ty,sol);return s;});

S('Profiteroles with chocolate',['Choux Pyramid','Chocolate Rain','Little Cabbages','Cream Inside','Pour It Over'],function(R){
  var s=[],sol=[],ty=RR(R,166,170),cx=RR(R,135,165),pw=RR(R,70,78),py=ty-4;
  // pile of choux buns, chocolate sauce pouring from a jug above
  var balls=[],rows=[[5,0],[4,1],[3,2],[2,3],[1,4]],r=RR(R,12,13.5);
  rows.forEach(function(rw){for(var i=0;i<rw[0];i++){var x=cx+(i-(rw[0]-1)/2)*r*2.05+RR(R,-1.5,1.5),y=py-r*0.9-rw[1]*r*1.6;balls.push([x,y]);}});
  balls.reverse();var jx=cx+RR(R,30,40),jy=balls[0][1]-RR(R,36,44);
  var pour=[[jx-18,jy+8],[balls[0][0]+3,balls[0][1]-r+2]];
  var jug=[[jx-20,jy+6],[jx-12,jy-4],[jx+18,jy-24],[jx+30,jy-12],[jx+22,jy+2],[jx+8,jy+10]];LY(s,sol,curve(jug.concat([jug[0]]),4),RR(R,1.6,1.9),40);s.push(arc(jx+28,jy-4,8,6,-PI*0.6,PI*0.4));
  LY(s,sol,lens(pour[0],pour[1],2),1,0);
  balls.forEach(function(b,i){var P=scallop(b[0],b[1],r,r*0.86,6,0.06);P.pop();
    var drip=[];var top=b[1]-r*0.5;for(var k=0;k<=8;k++){var x=b[0]-r*0.9+k*r*0.225;drip.push([x,top+(k%2?RR(R,4,9):1)]);}
    var choc=[[b[0]-r*0.95,b[1]-2]].concat(arc(b[0],b[1],r*0.95,r*0.82,PI*1.05,PI*1.95)).concat([[b[0]+r*0.95,b[1]-2]]).concat(drip.slice().reverse());
    if(i<6){LY(s,sol,choc,0);clipIn(s,hatch(choc,1.1,0),choc);}
    LY(s,sol,P,0);if(i>=6)s.push(arc(b[0]-r*0.2,b[1]-r*0.2,r*0.5,r*0.4,PI*1.1,PI*1.5));});
  LY(s,sol,EP(cx,py+1,pw,6),0);s.push(EP(cx,py,pw*0.75,4).concat([[cx+pw*0.75,py]]));
  var pool=EP(cx,py,pw*0.65,3.4);H(s,pool,1,0);
  wallT(s,R,ty,sol);return s;});

S('Focaccia in a tray',['Dimpled and Oiled','Rosemary and Salt','Out of the Oven','Bake Day','Pressed by Fingers'],function(R){
  var s=[],sol=[],ty=RR(R,150,156),cx=RR(R,140,160),tw=RR(R,110,118),dp=RR(R,40,46),th=10;
  // tray in perspective with the bread surface dimpled, rosemary sprigs, a cut slice
  var TL=[cx-tw*0.82,ty-dp],TR=[cx+tw*0.82,ty-dp],BR=[cx+tw,ty],BL=[cx-tw,ty];
  var top=[TL,TR,BR,BL];
  var sl=[[cx+tw*0.72,ty-6],[cx+tw*1.04,ty-8],[cx+tw*1.08,ty+10],[cx+tw*0.76,ty+12]];
  var slS=[[sl[3][0],sl[3][1]],[sl[2][0],sl[2][1]],[sl[2][0],sl[2][1]+8],[sl[3][0],sl[3][1]+8]];LY(s,sol,sl,0);LY(s,sol,slS,1.4,0);
  var nr=RI(R,4,5),nc=RI(R,7,9);for(var i=0;i<nr;i++)for(var j=0;j<nc;j++){var u=(j+0.5+(i%2)*0.4)/nc,v=(i+0.5)/nr;if(u>0.98)continue;var p=bil(top,u,v),rr=2.2+v*1.6;s.push(EP(p[0],p[1],rr*1.4,rr*0.6).concat([[p[0]+rr*1.4,p[1]]]));}
  for(var k=0;k<RI(R,5,7);k++){var p2=bil(top,RR(R,0.1,0.9),RR(R,0.15,0.85)),a=RR(R,-0.6,0.6),L=RR(R,14,20),q=[p2[0]+L*Math.cos(a),p2[1]+L*Math.sin(a)*0.4];s.push([p2,q]);var nd=[];for(var t=0;t<=6;t++){var m=lerp(p2,q,t/6);nd.push(m,[m[0]+(t%2?3:-3),m[1]-2],m);}s.push(nd);}
  for(var o=0;o<RI(R,6,9);o++){var p3=bil(top,RR(R,0.05,0.95),RR(R,0.1,0.9));s.push(circle(p3[0],p3[1],1.6));}
  LY(s,sol,top,0);
  var side=[BL,BR,[BR[0],BR[1]+th],[BL[0],BL[1]+th]];LY(s,sol,side,0);clipIn(s,hatch(side,1.4,0),side);
  var rim=[[TL[0]-4,TL[1]-3],[TR[0]+4,TR[1]-3],[BR[0]+5,BR[1]+1],[BL[0]-5,BL[1]+1]];s.push(poly(rim));
  // knife and oil bottle
  var kx=cx-tw-RR(R,10,20);LY(s,sol,[[kx-30,ty+20],[kx+20,ty+6],[kx+22,ty+9],[kx-28,ty+24]],1.2,0);
  var bx=cx+RR(R,-70,-50),bt=ty-dp-RR(R,50,60);var bot=[[bx-10,ty-dp+4],[bx-10,bt+24],[bx-3,bt+12],[bx-3,bt],[bx+3,bt],[bx+3,bt+12],[bx+10,bt+24],[bx+10,ty-dp+4]];LY(s,sol,bot,0);clipIn(s,hatch(bot,1.8,90),bot,[RP(bx-6,bt+30,bx+6,ty-dp-6)]);
  wallT(s,R,ty-dp+4,sol);return s;});

S('Pasta maker with dough',['Sheet After Sheet','Crank and Roll','Flour on the Bench','Through the Rollers','Fresh Tagliatelle'],function(R){
  var s=[],sol=[],ty=RR(R,150,156),cx=RR(R,130,160),bw=RR(R,44,48),bh=RR(R,40,44),bt=ty-bh-14;
  // dough sheet feeding in at the top, ribbons coming out below onto the bench, crank on the side
  var sheet=[[cx-bw*0.6,bt-2],[cx-bw*1.4,bt-22],[cx-bw*2.1,bt-30],[cx-bw*2.2,bt-16],[cx-bw*1.4,bt-6],[cx+bw*0.6,bt-2]];LY(s,sol,curve(sheet,5),0);clipIn(s,[zz(cx-bw*2.3,cx+bw*0.6,bt-32,bt,5)],curve(sheet,5));
  var nr=RI(R,6,8);for(var i=0;i<nr;i++){var x=cx-bw*0.6+i*bw*1.2/(nr-1);var rb=[[x,ty-14],[x+RR(R,-6,6),ty-4],[x+RR(R,10,30),ty+RR(R,4,12)],[x+RR(R,30,60),ty+RR(R,6,14)]];LS(s,sol,tube(curve(rb,5),function(){return 1.4;}).P.concat([[x-1.4,ty-14]]));}
  var cr=[cx+bw+4,bt+bh*0.45],arm=[cr[0]+RR(R,10,14),cr[1]-RR(R,26,32)];LY(s,sol,EP(arm[0]+6,arm[1],5,3),1,0);LY(s,sol,[[arm[0],arm[1]-2],[arm[0]+6,arm[1]-2],[arm[0]+6,arm[1]+2],[arm[0],arm[1]+2]],0);
  LY(s,sol,lens(cr,arm,3),1.2,90);LY(s,sol,EP(cr[0],cr[1],5,5),0,0);
  LY(s,sol,EP(cx+bw+10,bt+bh*0.2,4,4),1,0);s.push(arc(cx+bw,bt+bh*0.2,10,8,-PI/2,PI/2));
  var box=RP(cx-bw,bt,cx+bw,bt+bh);LY(s,sol,box,0);clipIn(s,[zz(cx-bw,cx+bw,bt,bt+bh,4)],box,[RP(cx-bw*0.7,bt+bh*0.3,cx+bw*0.7,bt+bh*0.6)]);
  s.push(rect(cx-bw*0.7,bt+bh*0.3,cx+bw*0.7,bt+bh*0.6));s.push([[cx-bw*0.7,bt+bh*0.45],[cx+bw*0.7,bt+bh*0.45]]);
  var clamp=[[cx-bw*0.4,bt+bh],[cx-bw*0.4,ty+8],[cx-bw*0.6,ty+8],[cx-bw*0.6,ty+12],[cx+bw*0.6,ty+12],[cx+bw*0.6,ty+8],[cx+bw*0.4,ty+8],[cx+bw*0.4,bt+bh]];LY(s,sol,clamp,1.6,90);
  // flour heaps and an egg on the bench
  var fx=cx-RR(R,80,100);var heap=[[fx-30,ty]].concat(curve([[fx-30,ty],[fx-10,ty-18],[fx+12,ty-20],[fx+30,ty]],6)).concat([[fx-30,ty]]);LY(s,sol,heap,0);s.push(arc(fx,ty-14,8,4,0,TAU));
  for(var d=0;d<RI(R,10,16);d++){var dx=RR(R,10,290),dy=ty+RR(R,2,12);s.push([[dx,dy],[dx+1,dy]]);}
  var ex=cx+RR(R,86,100);LY(s,sol,EP(ex,ty-9,7,9),0);shadeE(s,ex,ty-9,7,9,1.3,70,1,0.35);
  wallT(s,R,ty,sol);return s;});

S('Bread box with a loaf',['Roll-Top Pantry','Crust and Crumb','Tin with a Lid','Morning Loaf','Kept Fresh'],function(R){
  var s=[],sol=[],ty=RR(R,160,166),cx=RR(R,130,160),bw=RR(R,62,68),bh=RR(R,52,58),d=RR(R,18,22);
  // tin with roll-top open; loaf sticking out; bread board with knife and slices beside
  var x0=cx-bw,x1=cx+bw,yt=ty-bh;
  var loaf=[[x0+10,yt+20],[x0+14,yt+2],[x0+40,yt-10],[x1-30,yt-12],[x1+10,yt+4],[x1+14,yt+22]];loaf=curve(loaf,5);LY(s,sol,loaf.concat([[x0+10,yt+20]]),0);
  for(var c=0;c<4;c++){var lx=x0+34+c*24;s.push([[lx,yt-8],[lx+12,yt+4]]);}H(s,[[x0+14,yt+2],[x0+40,yt-10],[x0+40,yt+20],[x0+14,yt+20]],1.6,60);
  var face=RP(x0,yt+18,x1,ty);LY(s,sol,face,0);clipIn(s,[rows(x0,x1,yt+24,ty-4,RR(R,3.4,3.8))],face,[RP(cx-12,yt+34,cx+12,yt+44)]);s.push(rect(cx-12,yt+34,cx+12,yt+44));
  var hood=[[x0,yt+18],[x0,yt+6]].concat(arc(x0+12,yt+6,12,12,PI,PI*1.5)).concat([[x1-12,yt-6]]).concat(arc(x1-12,yt+6,12,12,PI*1.5,TAU)).concat([[x1,yt+18]]);
  var top2=[[x0,yt+18],[x0+d,yt+18-d*0.6],[x1+d,yt+18-d*0.6],[x1,yt+18]];
  var side=[[x1,ty],[x1,yt+18],[x1+d,yt+18-d*0.6],[x1+d,ty-d*0.6]];LY(s,sol,side,1.8,90);
  s.push(hood);s.push(top2);
  // board, slices, knife
  var bx=cx+bw+RR(R,30,40),bwid=RR(R,40,46);var board=[[bx-bwid,ty],[bx-bwid+6,ty-6],[bx+bwid+6,ty-6],[bx+bwid,ty]];LY(s,sol,board,0);s.push(zz(bx-bwid,bx+bwid,ty-6,ty,6));
  for(var k=0;k<RI(R,2,3);k++){var sx=bx-20+k*16,sl=blob([[sx-8,ty-6],[sx-9,ty-20],[sx-4,ty-28],[sx+5,ty-28],[sx+9,ty-20],[sx+8,ty-6]],4);LY(s,sol,sl,0);for(var q=0;q<4;q++)s.push(circle(sx+RR(R,-5,5),ty-12-RR(R,0,10),0.9));}
  var kn=[[bx+bwid-40,ty-30],[bx+bwid+8,ty-14]];LY(s,sol,lens(kn[0],kn[1],2.4),0);
  wallT(s,R,ty,sol);return s;});

S('Vibraphone',['Bars and Resonators','Motor On, Soft Mallets','Late Set Shimmer','Four Mallets','Tremolo Hum'],function(R){
  var s=[],sol=[],fy=RR(R,174,180),cx=RR(R,140,160),W=RR(R,110,118),bt=RR(R,86,94),n=RI(R,13,15);
  // mallets crossed resting on the bars
  for(var m=0;m<2;m++){var a=[cx-30+m*40,bt-34],b=[cx-50+m*36,bt+10];LY(s,sol,EP(a[0],a[1],5,5),1.2,0);s.push([a,b]);}
  // bars in perspective (two rows), resonator tubes hanging below
  for(var i=0;i<n;i++){var u=i/(n-1),x=cx-W+u*2*W,h=RR(R,0,0)+34-u*14,w=W*2/n*0.78;
    var bar=[[x-w/2,bt],[x+w/2,bt],[x+w/2+3,bt+h*0.6],[x-w/2+3,bt+h*0.6]];LY(s,sol,bar,0);s.push([[x,bt+2],[x+1.5,bt+h*0.6-2]]);s.push(circle(x+1,bt+4,1));
    var tb=RP(x-w*0.35,bt+h*0.6+6,x+w*0.35,bt+h*0.6+14+(1-u)*34);LY(s,sol,tb,0);clipIn(s,hatch(tb,1.6,90),tb,[RP(x-w*0.2,bt+h*0.6+8,x,bt+h*0.6+14+(1-u)*30)]);}
  var bt2=bt-RR(R,14,16);for(var j=0;j<n-3;j++){var u2=(j+0.5)/(n-1),x2=cx-W+u2*2*W,w2=W*2/n*0.7;if(j%7===2||j%7===6)continue;var b2=[[x2-w2/2+4,bt2],[x2+w2/2+4,bt2],[x2+w2/2+4,bt-2],[x2-w2/2+4,bt-2]];LY(s,sol,b2,0);s.push(zz(x2-w2/2+5,x2+w2/2+3,bt2+1,bt-3,2));}
  var frame=[[cx-W-8,bt+20],[cx+W+8,bt+12],[cx+W+8,bt+18],[cx-W-8,bt+26]];LY(s,sol,frame,1.4,0);
  [cx-W+6,cx+W-6].forEach(function(x){LY(s,sol,RP(x-3,bt+24,x+3,fy-6),0);LY(s,sol,EP(x,fy-3,6,3),1,0);});
  LY(s,sol,[[cx-W,fy-26],[cx+W,fy-26],[cx+W,fy-22],[cx-W,fy-22]],1,0);
  var ped=[[cx-8,fy-22],[cx-8,fy-10],[cx-20,fy-4],[cx-2,fy-4]];s.push(ped);
  room2(s,R,fy,sol);return s;});

S('Kora',['Twenty-One Strings','Calabash and Neck','Griot\'s Harp','Bridge of Notes','Cowhide Moon'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),cx=RR(R,140,160),cr=RR(R,34,38),cy=fy-cr-RR(R,30,36),ang=RR(R,-0.12,0.12);
  // gourd body with hide, long neck, tall bridge with strings fanned to the neck
  var top=[cx+Math.sin(ang)*150,cy-150+RR(R,0,10)];
  var neck=[[cx-2,cy+cr+8],[top[0]-2,top[1]],[top[0]+3,top[1]],[cx+3,cy+cr+8]];
  var br=[[cx-4,cy+6],[cx-4,cy-40],[cx+4,cy-40],[cx+4,cy+6]];LY(s,sol,br,0);for(var k=0;k<7;k++){s.push([[cx-4,cy-36+k*5],[cx-1,cy-36+k*5]],[[cx+1,cy-34+k*5],[cx+4,cy-34+k*5]]);}
  var strs=[];for(var i=0;i<21;i++){var side=i%2?1:-1,t=Math.floor(i/2)/10,bpt=[cx+side*4,cy-38+t*36],np=lerp([cx,cy-6],top,0.35+t*0.6);strs.push([[cx+side*(cr*0.5)*t,cy+cr*0.82],bpt,np]);}
  var hand=[[cx-cr-2,cy-20],[cx-cr-4,cy+16]];LY(s,sol,lens(hand[0],hand[1],3),1.2,0);LY(s,sol,lens([cx+cr+2,cy-20],[cx+cr+4,cy+16],3),1.2,0);
  LY(s,sol,neck,0);clipIn(s,[zz(top[0]-4,top[0]+4,top[1],cy+cr,4)],neck);
  for(var r=0;r<11;r++){var q=lerp([cx,cy],top,0.38+r*0.058);s.push(EP(q[0],q[1],5,2).concat([[q[0]+5,q[1]]]));}
  strs.forEach(function(st){s.push(st);});
  var hide=EP(cx,cy,cr*0.86,cr*0.86);LY(s,sol,hide,0);for(var t2=0;t2<24;t2++){var a=t2/24*TAU;s.push(circle(cx+cr*0.92*Math.cos(a),cy+cr*0.92*Math.sin(a),0.9));}
  var gourd=EP(cx,cy+4,cr,cr*1.05);LY(s,sol,gourd,0);clipIn(s,hatch(gourd,RR(R,1.6,1.9),70),gourd,[EP(cx,cy,cr*0.95,cr*0.95)]);
  var soundhole=EP(cx+cr*0.7,cy+cr*0.3,4,4);s.push(soundhole.concat([soundhole[0]]));
  var mat=[[cx-90,fy-6],[cx+90,fy-6],[cx+100,fy+6],[cx-100,fy+6]];LY(s,sol,mat,0);s.push(zz(cx-94,cx+94,fy-6,fy+6,5));
  room(s,R,fy,sol);return s;});


// ---- batch 25 chunk C: tools, toys, furniture, machines, vehicles, places, weather ----
S('Sickle and whetstone',['Edge Before Harvest','Crescent Blade','Stone and Steel','Last Sheaf Standing','Field Work'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,140,160);
  // sickle leaning on a sheaf of wheat, whetstone on the stubble
  var hx=cx+f*RR(R,20,30),hy=gy-RR(R,6,10),ha=[hx,hy],hb=[hx+f*30,hy-36];
  var bl0=hb,bc=[hb[0]+f*16,hb[1]-14];var outer=arc(bc[0]-f*14,bc[1]-26,44,40,f>0?PI*0.72:PI*0.28,f>0?PI*2.05:-PI*1.05);
  var blade=outer.concat(arc(bc[0]-f*10,bc[1]-20,32,30,f>0?PI*1.95:-PI*0.95,f>0?PI*0.82:PI*0.18));
  LY(s,sol,blade,0);s.push(zz(Math.min(bc[0]-50,bc[0]+30),Math.max(bc[0]-50,bc[0]+30),bc[1]-70,bc[1]+10,6).filter(function(){return false;}));
  clipIn(s,hatch(blade,1.6,f*30),blade,[arc(bc[0]-f*10,bc[1]-20,38,36,0,TAU)]);
  var hdl=tube([ha,lerp(ha,hb,0.5),hb],function(){return 3.4;});LY(s,sol,hdl.P,0);clipIn(s,[zz(Math.min(ha[0],hb[0])-4,Math.max(ha[0],hb[0])+4,hb[1]-4,ha[1]+4,2.4)],hdl.P);
  var wx=cx-f*RR(R,60,76),ws=[[wx-24,gy+8],[wx-20,gy-2],[wx+22,gy-6],[wx+26,gy+4]];LY(s,sol,curve(ws.concat([ws[0]]),4),RR(R,1.4,1.7),f*20);
  // sheaf: bundle of stalks tied in the middle, ears fanned at the top
  var sx=cx-f*RR(R,8,16),tie=gy-RR(R,40,46),n=RI(R,13,17),ears=[];
  for(var i=0;i<n;i++){var u=(i/(n-1)-0.5),top=[sx+u*70,tie-RR(R,44,56)+Math.abs(u)*20],bot=[sx+u*36,gy];var st=quad(bot,[sx+u*8,tie],top,10);LS(s,sol,st);
    var ear=lens(top,[top[0]+u*16,top[1]-RR(R,14,18)],3.2);ears.push(ear);s.push(ear.concat([ear[0]]));var mid=lerp(top,[top[0]+u*16,top[1]-16],0.5);s.push([[mid[0]-3,mid[1]+2],[mid[0],mid[1]-1],[mid[0]+3,mid[1]+2]]);}
  var band=RP(sx-12,tie-4,sx+12,tie+4);LY(s,sol,band,1.2,0);
  bg.push([[4,gy],[296,gy]]);var stub=[];for(var y=gy+5,d=1;y<196;y+=RR(R,6,8),d=-d){var row=comb(4,296,y,3,RR(R,5,7));if(d<0)row.reverse();A(stub,row);}bg.push(stub);
  var sheaves=[];for(var x=RR(R,20,40);x<296;x+=RR(R,50,70)){if(Math.abs(x-sx)<60)continue;var b=gy-RR(R,20,26);sheaves.push([[x-8,gy-2],[x-4,b],[x-10,b-12],[x,b-6],[x+10,b-12],[x+4,b],[x+8,gy-2]]);}A(bg,sheaves);
  hills(bg,R,gy-20,RR(R,10,18),3);return fin(s,R,bg,sol,gy-21);});

S('Soldering iron at the bench',['Flux and Smoke','Joint by Joint','Tinning the Tip','Repair Night','Little Silver Bridges'],function(R){
  var s=[],sol=[],ty=RR(R,150,156),f=sgn(R),cx=RR(R,140,160);
  // circuit board on the bench, iron in its coil stand, solder spool, helping hands with a magnifier
  var bx0=cx-50,bx1=cx+40,bd=[[bx0,ty-4],[bx1,ty-4],[bx1+14,ty+16],[bx0+14,ty+16]];
  var parts=[];for(var i=0;i<RI(R,5,7);i++){var u=RR(R,0.1,0.85),v=RR(R,0.15,0.7),p=bil(bd,u,v),w=RR(R,5,9),h=RR(R,4,7);var k=RI(R,0,2);
    if(k===0){var P=RP(p[0]-w,p[1]-h,p[0]+w,p[1]);parts.push(P);LY(s,sol,P,1.2,90);for(var j=-w+2;j<w;j+=3)s.push([[p[0]+j,p[1]],[p[0]+j,p[1]+2]]);}
    else if(k===1){var C=[[p[0]-3,p[1]],[p[0]-3,p[1]-h*1.6]].concat(arc(p[0],p[1]-h*1.6,3,1.2,PI,TAU)).concat([[p[0]+3,p[1]]]);LY(s,sol,C,0);s.push([[p[0]-3,p[1]-h*0.8],[p[0]+3,p[1]-h*0.8]]);}
    else{LY(s,sol,EP(p[0],p[1]-2,w*0.6,2),0);s.push(zz(p[0]-w*0.5,p[0]+w*0.5,p[1]-3,p[1]-1,1.5));}}
  var tr=[];for(var t=0;t<6;t++){var a=bil(bd,0.05,0.15+t*0.13),b=bil(bd,0.95,0.15+t*0.13);tr.push(t%2?[b,a]:[a,b]);}clipIn(s,tr,bd);
  LY(s,sol,bd,0);var bs=[[bx0+14,ty+16],[bx1+14,ty+16],[bx1+14,ty+19],[bx0+14,ty+19]];LY(s,sol,bs,0);
  // iron resting in a coil stand
  var sx=cx+f*RR(R,90,100),sy=ty-6;var tip=[sx-f*24,sy-24],grip=[sx+f*36,sy-56];
  LY(s,sol,lens(tip,lerp(tip,grip,0.35),2.4),0);var gp=tube([lerp(tip,grip,0.35),grip],function(u){return 5;});LY(s,sol,gp.P,0);A(s,bands(gp,3));
  s.push(curve([grip,[grip[0]+f*20,grip[1]+10],[grip[0]+f*24,ty],[grip[0]+f*40,ty+12]],6));
  var coil=[];for(var c=0;c<=60;c++){var u2=c/60,ca=u2*7*TAU,cp=lerp([sx-f*12,sy-12],[sx+f*16,sy-36],u2);coil.push([cp[0]+6*Math.cos(ca),cp[1]+6*Math.sin(ca)*0.5]);}s.push(coil);
  LY(s,sol,EP(sx,sy,20,4),0);LY(s,sol,RP(sx-20,sy,sx+20,sy+6),1.4,0);
  // solder spool and wisp of smoke
  var px=cx-f*RR(R,90,104);LY(s,sol,EP(px,ty-22,14,14),0,0);s.push(spiral(px,ty-22,3,12,4,0));LY(s,sol,RP(px-16,ty-8,px+16,ty-2),1.4,0);s.push(curve([[px+f*10,ty-30],[px+f*40,ty-40],[bx0+20,ty-6]],6));
  s.push(steam(tip[0],tip[1],40,R()*6));
  wallT(s,R,ty,sol);return s;});

S('Tower of wooden blocks',['Almost Too Tall','Letters Stacked','Before It Topples','A Child\'s Skyline','Steady Hands'],function(R){
  var s=[],sol=[],fy=RR(R,174,178),cx=RR(R,130,160),d=RR(R,8,10);
  var y=fy,x=cx,lvl=0,blocks=[];
  while(y>40&&lvl<9){var w=RR(R,22,30),h=RR(R,20,26),k=lvl%4===3?'arch':(lvl%5===4?'tri':'cube');x+=RR(R,-5,5);blocks.push({x:x,y:y,w:w,h:h,k:k});y-=h;lvl++;if(k==='tri')break;}
  var spare=[[cx+RR(R,70,90),fy,26,24],[cx-RR(R,70,90),fy,24,22],[cx+RR(R,104,118),fy,20,20]];
  spare.forEach(function(b,i){var P=sideBox(s,sol,b[0]-b[2]/2,fy-b[3],b[0]+b[2]/2,fy,d,1.6);var L=['A','B','C'][i];s.push(rect(b[0]-b[2]*0.3,fy-b[3]*0.8,b[0]+b[2]*0.3,fy-b[3]*0.2));});
  blocks.reverse().forEach(function(b){var x0=b.x-b.w/2,x1=b.x+b.w/2,y1=b.y,y0=b.y-b.h;
    if(b.k==='tri'){var T=[[x0,y1],[b.x,y0-4],[x1,y1]];LY(s,sol,T,1.4,60);return;}
    if(b.k==='arch'){var A2=[[x0-6,y1],[x0-6,y0],[x1+6,y0],[x1+6,y1],[b.x+7,y1]].concat(arc(b.x,y1,7,8,0,-PI).slice(1)).concat([[b.x-7,y1]]);LY(s,sol,A2,0);clipIn(s,hatch(A2,1.8,45),A2);return;}
    var F=RP(x0,y0,x1,y1);var top=[[x0,y0],[x0+d,y0-d*0.6],[x1+d,y0-d*0.6],[x1,y0]],side=[[x1,y0],[x1+d,y0-d*0.6],[x1+d,y1-d*0.6],[x1,y1]];
    LY(s,sol,F,0);var m=RI(R,0,2);if(m===0)s.push(rect(x0+4,y0+4,x1-4,y1-4));else if(m===1)s.push(circle(b.x,(y0+y1)/2,Math.min(b.w,b.h)*0.3));else s.push([[x0+5,y1-4],[b.x,y0+4],[x1-5,y1-4],[x0+8,(y0+y1)/2+2],[x1-8,(y0+y1)/2+2]]);
    LY(s,sol,side,1.4,90);LY(s,sol,top,0);});
  // toy box and a rug under it all
  var rug=[[cx-120,fy+4],[cx+130,fy+4],[cx+140,fy+14],[cx-130,fy+14]];LY(s,sol,rug,0);s.push(zz(cx-124,cx+134,fy+4,fy+14,4));
  room(s,R,fy,sol);return s;});

S('Toy theatre',['Paper Proscenium','Curtain Up','Tin Footlights','Act One, Scene Two','Cardboard Castle'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,140,160),W=RR(R,74,80),H=RR(R,96,104),top=ty-H;
  // proscenium arch front with curtains drawn aside, painted backdrop inside, cut-out figures on sticks
  var ox0=cx-W*0.72,ox1=cx+W*0.72,oy0=top+24,oy1=ty-14;
  var fig1=[cx-14,oy1-6],fig2=[cx+18,oy1-6];
  [fig1,fig2].forEach(function(p,i){var h=i?26:30;var P=blob([[p[0]-6,p[1]],[p[0]-5,p[1]-h*0.55],[p[0]-3,p[1]-h*0.7],[p[0]+3,p[1]-h*0.7],[p[0]+5,p[1]-h*0.55],[p[0]+6,p[1]]],3);LY(s,sol,EP(p[0],p[1]-h*0.82,4,4.4),0);LY(s,sol,P,1.4,i?60:-60);s.push([[p[0],p[1]],[p[0]+(i?20:-20),oy1+20]]);});
  [-1,1].forEach(function(k){var cE=k<0?ox0:ox1,P=[[cE,oy0],[cE+k*-24,oy0],[cE+k*-18,oy0+30],[cE+k*-4,oy1],[cE,oy1]];P=curve(P,5);LY(s,sol,P,0);clipIn(s,[zz(Math.min(cE,cE-k*24),Math.max(cE,cE-k*24),oy0,oy1,3)],P);});
  var val=[];for(var i=0;i<=12;i++){var x=ox0+(ox1-ox0)*i/12;val.push([x,oy0],[x+(ox1-ox0)/24,oy0+8]);}val.push([ox1,oy0]);LY(s,sol,[[ox0,oy0]].concat(val).concat([[ox1,oy0-2],[ox0,oy0-2]]),0);
  var back=RP(ox0,oy0,ox1,oy1);var castle=[[ox0+20,oy1-16],[ox0+20,oy1-50],[ox0+26,oy1-50],[ox0+26,oy1-46],[ox0+32,oy1-46],[ox0+32,oy1-50],[ox0+38,oy1-50],[ox0+38,oy1-30],[ox1-36,oy1-30],[ox1-36,oy1-56],[ox1-30,oy1-62],[ox1-24,oy1-56],[ox1-24,oy1-16]];
  clipIn(s,[castle,hills([],R,oy1-12,16,0),[[ox0,oy1-12],[ox1,oy1-12]]],back);clipIn(s,[rows(ox0,ox1,oy0+4,oy1-60,4)],back);
  var front=[[cx-W,ty],[cx-W,top+20],[cx-W*0.8,top+6],[cx-20,top+4]].concat(arc(cx,top+4,20,14,PI,TAU).slice(1)).concat([[cx+20,top+4],[cx+W*0.8,top+6],[cx+W,top+20],[cx+W,ty]]);
  LY(s,sol,front,0);var fr=[];clipIn(s,hatch(front,RR(R,1.8,2.1),RR(R,30,60)),front,[RP(ox0-1,oy0-3,ox1+1,ty)]);
  s.push(circle(cx,top+2,6));
  var stage=[[cx-W-6,oy1],[cx+W+6,oy1],[cx+W+6,ty],[cx-W-6,ty]];LY(s,sol,stage,0);for(var l=0;l<5;l++){var lx=ox0+10+l*(ox1-ox0-20)/4;s.push(arc(lx,oy1,4,4,PI,TAU));}
  wallT(s,R,ty,sol);return s;});

S('Diabolo on its string',['Spinning Hourglass','Toss and Catch','Two Sticks, One Spin','Whirring Spool','Up It Goes'],function(R){
  var s=[],sol=[],fy=RR(R,176,180),cx=RR(R,135,165),cy=RR(R,72,84),r=RR(R,22,26),Lc=RR(R,26,30);
  // diabolo spinning on the string, two hand sticks with tassels
  var dl=[cx-Lc,cy],dr=[cx+Lc,cy];
  var cupL=[[cx-3,cy-3],[cx-Lc,cy-r],[cx-Lc-3,cy-r+3],[cx-Lc-3,cy+r-3],[cx-Lc,cy+r],[cx-3,cy+3]],cupR=cupL.map(function(p){return [2*cx-p[0],p[1]];});
  [cupL,cupR].forEach(function(P,i){LY(s,sol,EP(i?cx+Lc+1:cx-Lc-1,cy,3,r-1),0);LY(s,sol,P,0);clipIn(s,hatch(P,RR(R,1.6,2),i?60:-60),P,[[[cx-Lc*0.6,cy-6],[cx+Lc*0.6,cy-6],[cx+Lc*0.6,cy-2],[cx-Lc*0.6,cy-2]]]);});
  for(var k=0;k<3;k++)s.push(arc(cx,cy,Lc+10+k*7,r+8+k*6,PI*1.2,PI*1.5));
  var sl=[cx-RR(R,84,96),cy-RR(R,6,16)],sr=[cx+RR(R,84,96),cy-RR(R,2,12)];
  s.push([sl,[cx-2,cy+4],sr]);
  [[sl,-1],[sr,1]].forEach(function(o){var p=o[0],d=o[1],e=[p[0]+d*RR(R,6,12),p[1]+RR(R,52,60)];var stick=tube([p,e],function(){return 2.4;});LY(s,sol,stick.P,0);A(s,bands(stick,4));
    LY(s,sol,EP(e[0],e[1]+4,4,6),1,0);var hand=blob([[e[0]-10,e[1]-14],[e[0]+10,e[1]-16],[e[0]+12,e[1]-2],[e[0]-8,e[1]+2]],4);LY(s,sol,hand,0);s.push(zz(e[0]-8,e[0]+8,e[1]-14,e[1]-2,3));
    var arm=tube([[e[0],e[1]-6],[e[0]+d*20,fy-2]],function(u){return 7+u*4;});LY(s,sol,arm.P,0);clipIn(s,hatch(arm.P,2.2,d*60),arm.P);});
  // park: path, bushes, a lamp post behind
  var bg=[];gnd(bg,R,fy,3.4,0);for(var b=0;b<RI(R,3,4);b++){var bx=RR(R,10,290),bw=RR(R,26,40);var P=scallop(bx,fy-bw*0.4,bw,bw*0.45,8,0.12);P=P.filter(function(p){return p[1]<=fy;});bg.push(P);H(bg,P,2.6,50);}
  var lx=pick(R,[RR(R,20,50),RR(R,250,280)]);bg.push([[lx,fy],[lx,40]]);bg.push(rect(lx-6,28,lx+6,40));bg.push([[lx-8,28],[lx,22],[lx+8,28]]);
  return fin(s,R,bg,sol,fy-1);});

S('Daybed by a window',['Afternoon Lie-Down','Bolster and Light','Nap in the Sun','Reading Corner','Cushions in a Row'],function(R){
  var s=[],sol=[],fy=RR(R,176,180),cx=RR(R,140,160),W=RR(R,98,106),sy=fy-RR(R,34,38);
  // open book on the cushion, bolsters, cushions, carved ends; tall window behind with panes
  var bk=[cx+RR(R,10,30),sy-8];var book=[[bk[0]-18,bk[1]],[bk[0],bk[1]+3],[bk[0]+18,bk[1]],[bk[0]+18,bk[1]-6],[bk[0],bk[1]-3],[bk[0]-18,bk[1]-6]];LY(s,sol,book,0);s.push([[bk[0],bk[1]-3],[bk[0],bk[1]+3]]);s.push(zz(bk[0]-16,bk[0]-2,bk[1]-5,bk[1]-1,2.6));
  [-1,1].forEach(function(k){var bx=cx+k*(W-14),bol=EP(bx,sy-10,14,10);LY(s,sol,EP(bx+k*12,sy-10,3,9),1,0);LY(s,sol,bol,0);clipIn(s,[zz(bx-14,bx+14,sy-20,sy,3)],bol);});
  for(var c=0;c<3;c++){var x=cx-W*0.5+c*W*0.5+RR(R,-4,4),cu=blob([[x-20,sy-2],[x-22,sy-30],[x,sy-34],[x+22,sy-30],[x+20,sy-2]],4);LY(s,sol,cu,0);if(c%2)clipIn(s,hatch(cu,2,45),cu);else{s.push(circle(x,sy-16,4));}}
  var mat=RP(cx-W,sy-4,cx+W,sy+8);LY(s,sol,mat,0);s.push(scallop(cx,sy+8,W,3,26,0.4).slice(0,1));s.push(zz(cx-W,cx+W,sy+8,sy+14,4));
  [-1,1].forEach(function(k){var ex=cx+k*W,end=[[ex,fy-6],[ex,sy-40],[ex+k*10,sy-56],[ex+k*16,sy-48],[ex+k*12,fy-6]];LY(s,sol,curve(end,4),1.6,90);});
  var frame=RP(cx-W,sy+8,cx+W,fy-8);LY(s,sol,frame,1.4,0);[cx-W+8,cx+W-8].forEach(function(x){LY(s,sol,RP(x-4,fy-8,x+4,fy),0);});
  var wx=cx+RR(R,-30,30),ww=RR(R,52,60),wt=RR(R,14,20),wb=sy-RR(R,10,20);var win2=[[wx-ww,wb],[wx-ww,wt+ww]].concat(arc(wx,wt+ww,ww,ww,PI,TAU).slice(1)).concat([[wx+ww,wb]]);
  var panes=[];for(var px=wx-ww+ww/3;px<wx+ww;px+=ww*2/3)panes.push([[px,wb],[px,wt+8]]);for(var py=wb-20;py>wt+10;py-=22)panes.push([[wx-ww,py],[wx+ww,py]]);
  var trees=[];for(var t=0;t<3;t++){var tx=wx-ww+20+t*ww*0.7;trees.push(scallop(tx,wb-30,18,22,8,0.12));}
  var bgw=[];room2(bgw,R,fy,[]);behind(s,panes.concat(trees),sol.concat([]));
  LY(s,sol,win2.concat([[wx-ww,wb]]),0);var sill=RP(wx-ww-6,wb,wx+ww+6,wb+5);LY(s,sol,sill,1,0);
  var curtL=[[wx-ww-4,wt+ww*0.4],[wx-ww-16,wt+ww*0.4],[wx-ww-20,wb+8],[wx-ww-2,wb+8]];LY(s,sol,curve(curtL,5),0);clipIn(s,[zz(wx-ww-22,wx-ww,wt,wb+8,3)],curve(curtL,5));
  room2(s,R,fy,sol);return s;});

S('Oil derrick',['Steel Lattice','Gusher Country','Crown Block','Prairie Rig','Drill Pipe Racked'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,170,176),cx=RR(R,130,170),bw=RR(R,46,52),top=RR(R,14,20);
  // tapering lattice tower with cross-braces, crown block, walkway, a doghouse shed and pipe rack
  var L=[[cx-bw,gy],[cx-7,top]],Rr=[[cx+bw,gy],[cx+7,top]];
  var cr=RP(cx-12,top-8,cx+12,top);LY(s,sol,cr,1.4,0);LY(s,sol,EP(cx,top+8,5,5),1,0);
  var sh=[cx+bw+RR(R,14,20),gy];var shed=RP(sh[0],gy-26,sh[0]+44,gy);LY(s,sol,shed,0);clipIn(s,[zz(sh[0],sh[0]+44,gy-26,gy,4)],shed,[RP(sh[0]+10,gy-20,sh[0]+22,gy-10)]);s.push(rect(sh[0]+10,gy-20,sh[0]+22,gy-10));LY(s,sol,[[sh[0]-2,gy-26],[sh[0]+22,gy-34],[sh[0]+46,gy-26]],1.4,0);
  var pr=[cx-bw-RR(R,60,70),gy];for(var p=0;p<RI(R,5,7);p++)LY(s,sol,EP(pr[0]+p*8,gy-5-(p%2)*4,4,4),0,0);LY(s,sol,RP(pr[0]-6,gy-14,pr[0]-3,gy),0);LY(s,sol,RP(pr[0]+50,gy-14,pr[0]+53,gy),0);
  s.push(L,Rr);var lv=[],n=RI(R,8,10);for(var i=0;i<=n;i++){var t=i/n,y=gy-(gy-top)*Math.pow(t,0.95),a=lerp(L[0],L[1],t),b=lerp(Rr[0],Rr[1],t);a=[cx-(cx-a[0]),y];b=[cx+(b[0]-cx),y];lv.push([a,b]);}
  var lat=[];for(var j=0;j<lv.length;j++){lat.push(lv[j][0],lv[j][1]);if(j<lv.length-1)lat.push(lv[j+1][0],lv[j][1],lv[j][0],lv[j+1][1],lv[j][1]);}s.push(lat);
  var walk=lv[Math.floor(n*0.75)];LY(s,sol,[[walk[0][0]-10,walk[0][1]],[walk[1][0]+10,walk[1][1]],[walk[1][0]+10,walk[1][1]+3],[walk[0][0]-10,walk[0][1]+3]],0);s.push(comb(walk[0][0]-10,walk[1][0]+10,walk[0][1],-6,3));
  var floor=RP(cx-bw-8,gy-12,cx+bw+8,gy-8);LY(s,sol,floor,1,0);
  s.push([[cx,top+12],[cx,gy-12]]);s.push([[cx-4,gy-30],[cx+4,gy-30],[cx+4,gy-12],[cx-4,gy-12],[cx-4,gy-30]]);
  // flat prairie with a pumpjack and fence posts in the distance
  gnd(bg,R,gy,3.8,0);var pj=pick(R,[RR(R,20,40),RR(R,250,270)]),pg=gy-2;bg.push([[pj-10,pg],[pj,pg-16],[pj+10,pg]]);bg.push([[pj-18,pg-20],[pj+18,pg-14]]);bg.push([[pj+18,pg-14],[pj+20,pg-6],[pj+18,pg]]);
  bg.push(comb(4,296,gy-2,-5,RR(R,14,18)));hills(bg,R,gy-6,RR(R,6,12),0);return fin(s,R,bg,sol,gy-7);});

S('Seed drill in a field',['Rows Before Rain','Spring Sowing','Hoppers Full','Behind the Horse','Furrow by Furrow'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,162,168),f=sgn(R),hx=150+f*RR(R,50,64);
  var P=horse(s,sol,hx,gy,RR(R,0.95,1.05),f,2.2);
  // drill: seed box on two big wheels, row of coulter tubes into the soil, handles at the back
  var dx=hx-f*RR(R,96,104),wr=RR(R,20,23),wy=gy-wr;
  var shaft=[[hx-f*24,gy-40],[dx+f*30,gy-36]];s.push(shaft,[[shaft[0][0],shaft[0][1]+3],[shaft[1][0],shaft[1][1]+3]]);
  var spk=[];spokeW(s,sol,dx+f*14,wy,wr,10);
  var box=[[dx-34,gy-58],[dx+34,gy-58],[dx+28,gy-36],[dx-28,gy-36]];LY(s,sol,box,0);clipIn(s,[zz(dx-34,dx+34,gy-58,gy-36,4)],box,[RP(dx-14,gy-54,dx+14,gy-44)]);s.push(rect(dx-14,gy-54,dx+14,gy-44));
  LY(s,sol,RP(dx-38,gy-62,dx+38,gy-58),1,0);
  for(var t=0;t<7;t++){var x=dx-24+t*8;s.push([[x,gy-36],[x-f*4,gy-4],[x-f*6,gy+1]]);}
  spokeW(s,sol,dx-f*14,wy,wr,10);
  var hd=[[dx-f*30,gy-50],[dx-f*56,gy-70]];s.push(hd,[[hd[0][0],hd[0][1]+8],[hd[1][0],hd[1][1]+8]]);
  // furrows in perspective behind, a hedge and trees
  bg.push([[4,gy-30],[296,gy-30]]);furrows(bg,R,gy-30,RI(R,16,20));
  var hg=[];for(var x2=4;x2<=296;x2+=3)hg.push([x2,gy-38-3*Math.abs(Math.sin(x2/8))]);bg.push(hg);H(bg,hg.concat([[296,gy-30],[4,gy-30]]),1.8,70);
  for(var k=0;k<RI(R,2,3);k++){var tx=RR(R,20,280);treeR(bg,R,tx,gy-34,RR(R,12,16),2.4);}
  return fin(s,R,bg,sol,gy-40);});

S('Horse box',['Off to the Show','Ramp Down','Travelling Stall','Two Bays, One Pony','Country Lane Trailer'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,130,160),L=RR(R,74,80),Hh=RR(R,56,62),by=gy-14;
  // trailer with rounded roof, ramp lowered at the back, a pony's head over the front half-door, towing hitch
  var x0=cx-L,x1=cx+L,yt=by-Hh;
  var hx=cx+f*L*0.2,hy=yt+16;LY(s,sol,EP(hx+f*8,hy-6,1.6,1.6),0.6,0);var hd=blob([[hx-f*10,hy+12],[hx-f*6,hy-8],[hx+f*4,hy-12],[hx+f*16,hy-4],[hx+f*22,hy+8],[hx+f*12,hy+10],[hx+f*2,hy+16]],4);LY(s,sol,[[hx-f*2,hy-10],[hx,hy-20],[hx+f*4,hy-11]],0);LY(s,sol,hd,0);s.push(zz(Math.min(hx-f*4,hx+f*2),Math.max(hx-f*4,hx+f*2),hy-10,hy+6,2));
  var ramp=[[cx-f*L,by],[cx-f*(L+46),gy],[cx-f*(L+40),gy+3],[cx-f*L,by+4]];LY(s,sol,ramp,0);s.push(zz(Math.min(cx-f*L,cx-f*(L+46)),Math.max(cx-f*L,cx-f*(L+46)),by,gy,6).filter(function(){return false;}));clipIn(s,hatch(ramp,4,f*-60),ramp);
  var wr=RR(R,12,14);[-10,18].forEach(function(o){tyre(s,sol,cx+o,gy-wr,wr,1.4);});
  var mud=[[x0+16,by-2],[x0+16,by-24],[x1-16,by-24],[x1-16,by-2]];
  var door=RP(cx+f*L*0.05,yt+14,cx+f*L*0.5,yt+34);if(f<0)door=RP(cx-f*L*0.5,yt+14,cx-f*L*0.05,yt+34);
  var body=[[x0,by],[x0,yt+14]].concat(arc(x0+14,yt+14,14,14,PI,PI*1.5)).concat([[x1-14,yt]]).concat(arc(x1-14,yt+14,14,14,PI*1.5,TAU)).concat([[x1,by]]);
  LY(s,sol,body,0);clipIn(s,[zz(x0,x1,by-24,by,3)],body);s.push([[x0,by-24],[x1,by-24]]);s.push(rect(x0+12,yt+10,x0+40,yt+24),rect(x1-40,yt+10,x1-12,yt+24));
  clipIn(s,[rows(x0,x1,yt+40,by-26,5)],body,[EP(hx,hy,24,24)]);
  var hitch=[[cx+f*L,by-6],[cx+f*(L+30),by-2],[cx+f*(L+34),by-4]];s.push(hitch);LY(s,sol,RP(cx+f*(L+30)-3,by-2,cx+f*(L+30)+3,gy),0);
  road(bg,R,gy);var hg=[];for(var x2=4;x2<=296;x2+=3)hg.push([x2,gy-24-3*Math.abs(Math.sin(x2/9))]);bg.push(hg);H(bg,hg.concat([[296,gy],[4,gy]]),2,70);
  return fin(s,R,bg,sol,gy-28);});

S('Pilot boat at sea',['Out to Meet the Ship','Bow Wave','Orange Hull, Grey Swell','Ladder Alongside','Harbour Mouth'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,132,140),f=sgn(R),cx=RR(R,110,140);
  // fast launch heeling on the swell, tall freighter hull behind with a rope ladder down
  var L=RR(R,62,70),by=wy+2;
  var cab=[[cx-f*10,by-30],[cx+f*26,by-30],[cx+f*36,by-16],[cx-f*18,by-16]];LY(s,sol,cab,0);for(var w=0;w<3;w++){var x=cx-f*4+f*w*10;s.push(rect(Math.min(x,x+f*8),by-27,Math.max(x,x+f*8),by-20));}
  LY(s,sol,[[cx-f*4,by-30],[cx-f*4,by-46],[cx-f*1,by-46],[cx-f*1,by-30]],0);s.push([[cx-f*10,by-40],[cx+f*6,by-40]]);LY(s,sol,EP(cx-f*2,by-50,4,2),0);
  var hull=[[cx-f*L,by-16],[cx+f*L*0.8,by-16],[cx+f*L*1.1,by-22],[cx+f*L*0.9,by+2],[cx-f*L*0.9,by+4]];LY(s,sol,hull,0);clipIn(s,hatch(hull,1.6,0),hull,[RP(cx-L*1.2,by-16,cx+L*1.2,by-8)]);s.push([[cx-f*L,by-10],[cx+f*L*0.98,by-12]]);
  // bow wave and wake
  s.push([[cx+f*L*0.9,by],[cx+f*(L*0.9+20),by+10],[cx+f*(L*0.9+40),by+14]],[[cx+f*L*0.9,by],[cx+f*L*0.6,by+12],[cx-f*L,by+16],[cx-f*(L+60),by+18]]);
  for(var k=0;k<6;k++){var x2=cx-f*(L+k*10);s.push([[x2,by+4],[x2-f*4,by+10]]);}
  // freighter: high dark side with plates, rope ladder, rail
  var sx=cx+f*RR(R,90,104),st=RR(R,26,34);var ship=f>0?[[sx,wy],[sx,st],[300,st-4],[300,wy]]:[[sx,wy],[sx,st],[0,st-4],[0,wy]];
  var lad=[];for(var y=st+6;y<wy-6;y+=6)lad.push([[sx-f*2,y],[sx-f*14,y]]);
  var ladder=[[sx-f*2,st+2],[sx-f*2,wy-4]],l2=[[sx-f*14,st+2],[sx-f*14,wy-4]];s.push(ladder,l2);A(s,lad);
  LY(s,sol,ship.map(function(p){return [Math.max(4,Math.min(296,p[0])),p[1]];}),0);clipIn(s,hatch(ship.map(function(p){return [Math.max(4,Math.min(296,p[0])),p[1]];}),RR(R,2.6,3),0),ship,[]);
  for(var x3=sx+f*20;x3>4&&x3<296;x3+=f*30)s.push([[x3,st],[x3,wy]]);s.push(comb(Math.min(sx,f>0?296:4),Math.max(sx,f>0?296:4),st-2,-6,6));
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,4,4.6),1.2));var bwx=f>0?RR(R,10,30):RR(R,200,240),bwl=RR(R,60,80);bg.push(RP(bwx,wy-6,bwx+bwl,wy).concat([[bwx,wy-6]]));bg.push(zz(bwx,bwx+bwl,wy-6,wy,5));var lh=bwx+(f>0?bwl-8:8);bg.push([[lh-4,wy-6],[lh-3,wy-30],[lh+3,wy-30],[lh+4,wy-6]]);bg.push([[lh-5,wy-30],[lh,wy-36],[lh+5,wy-30]]);bg.push(rows(lh-3,lh+3,wy-26,wy-8,4));return fin2(s,R,bg,sol,wy-1);});

S('Tollbooth on a bridge',['Penny to Cross','Keeper of the Span','Gate Down','Six-Sided Lodge','Halt and Pay'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),dy=RR(R,108,116),cx=RR(R,120,150);
  // octagonal toll house with pointed roof at the bridge end, a barrier gate, stone arches over the river
  var bw=RR(R,26,30),bh=RR(R,40,46),bt=dy-bh;
  var gate=[[cx+f*bw,dy-14],[cx+f*(bw+70),dy-12]];LY(s,sol,tube(gate,function(){return 2.2;}).P,0);for(var g=0;g<6;g++){var gx=cx+f*(bw+8+g*11);s.push([[gx,dy-14],[gx+f*4,dy-10]]);}LY(s,sol,RP(cx+f*(bw+70)-3,dy-12,cx+f*(bw+70)+3,dy),1,90);
  var door=RP(cx-6,dy-24,cx+6,dy);LY(s,sol,door,1.6,90);var win1=RP(cx-bw*0.85,bt+12,cx-bw*0.5,bt+26),win2=RP(cx+bw*0.5,bt+12,cx+bw*0.85,bt+26);[win1,win2].forEach(function(W){LY(s,sol,W,0);s.push([[W[0][0],(W[0][1]+W[2][1])/2],[W[1][0],(W[0][1]+W[2][1])/2]]);});
  var board=RP(cx-12,bt+4,cx+12,bt+10);LY(s,sol,board,0);s.push(zz(cx-10,cx+10,bt+5,bt+9,2));
  var house=RP(cx-bw,bt,cx+bw,dy);LY(s,sol,house,0);s.push([[cx-bw*0.45,bt],[cx-bw*0.45,dy]],[[cx+bw*0.45,bt],[cx+bw*0.45,dy]]);clipIn(s,[brickS(cx-bw,bt,cx+bw,dy,10,5)],house,[win1,win2,door,board]);
  var roof=[[cx-bw-6,bt],[cx,bt-RR(R,30,36)],[cx+bw+6,bt]];LY(s,sol,roof,0);clipIn(s,[zz(cx-bw-6,cx+bw+6,bt-36,bt,3)],roof);s.push([[cx,bt-34],[cx,bt-44]]);LY(s,sol,EP(cx,bt-46,2.4,2.4),0);
  // bridge deck, parapet, arches and river
  var deck=RP(4,dy,296,dy+10);LY(s,sol,deck,0);s.push(merlons(4,296,dy-8,0.01,1).slice(0,0));LY(s,sol,RP(4,dy-8,296,dy-4).map(function(p){return p;}),0);
  var arches=[],na=RI(R,3,4),aw=292/na,holes=[];for(var a=0;a<na;a++){var ax=4+aw*(a+0.5),ar=aw*0.36,wl=RR(R,160,166);holes.push([[ax-ar,wl]].concat(arc(ax,dy+28,ar,ar*0.7,PI,TAU).slice(1)).concat([[ax+ar,wl]]));}
  var face=RP(4,dy+10,296,RR(R,160,166));var wl2=face[2][1];LY(s,sol,face,0);holes.forEach(function(h){s.push(h);});clipIn(s,[brickS(4,dy+10,296,wl2,RR(R,14,18),RR(R,6,8))],face,holes);
  holes.forEach(function(h){var refl=h.map(function(p){return [p[0],2*wl2-p[1]];});clipIn(s,[waterS(R,4,296,wl2+3,195,4,0.8)],refl);});
  bg.push([[4,wl2],[296,wl2]]);bg.push(waterS(R,4,296,wl2+4,195,RR(R,5,5.6),1));hills(bg,R,dy-6,RR(R,18,30),3.6);
  return fin(s,R,bg,sol,dy-10);});

S('Bascule bridge raised',['Leaves Up','Making Way','Tall Mast Coming','Counterweight Down','Halfway to Sky'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,140,146),cx=RR(R,140,160),gap=RR(R,24,32),dk=wy-RR(R,26,30);
  // two leaves tilted up on their piers, a sailing boat passing between
  var bx=cx+RR(R,-6,6),bt=wy-RR(R,78,86);var hull=[[bx-18,wy-6],[bx+22,wy-6],[bx+16,wy+2],[bx-14,wy+2]];LY(s,sol,hull,1.4,0);s.push([[bx,wy-6],[bx,bt]]);
  var sail=[[bx+1,bt+4],[bx+1,wy-10],[bx+26,wy-10]];LY(s,sol,sail,0);clipIn(s,[zz(bx,bx+26,bt,wy-10,4)],sail);LY(s,sol,[[bx-1,bt+10],[bx-1,wy-12],[bx-16,wy-12]],0);
  [-1,1].forEach(function(k){var px=cx+k*gap,ang=RR(R,1.0,1.15),Ll=RR(R,74,82);var tip=[px+k*-Math.cos(ang)*Ll*-1*0+(-k)*Math.cos(ang)*Ll,dk-Math.sin(ang)*Ll];
    var leaf=[[px,dk],[tip[0],tip[1]],[tip[0]+k*8*Math.sin(ang),tip[1]+8*Math.cos(ang)*0+8],[px+k*8,dk+6]];
    var leafP=[[px,dk],tip,[tip[0]+k*7,tip[1]+3],[px+k*10,dk+6]];LY(s,sol,leafP,0);
    var tr=[];for(var t=0;t<=8;t++){var a=lerp([px,dk],tip,t/8),b=lerp([px+k*10,dk+6],[tip[0]+k*7,tip[1]+3],t/8);tr.push(a,b);}s.push(tr);
    var tower=RP(Math.min(px+k*4,px+k*34),dk-48,Math.max(px+k*4,px+k*34),dk);LY(s,sol,tower,0);clipIn(s,[brickS(Math.min(px+k*4,px+k*34),dk-48,Math.max(px+k*4,px+k*34),dk,8,5)],tower,[RP(px+k*12-4,dk-40,px+k*12+4,dk-28)]);
    var rf=[[Math.min(px+k*2,px+k*36),dk-48],[px+k*19,dk-64],[Math.max(px+k*2,px+k*36),dk-48]];LY(s,sol,rf,1.6,0);
    var pier=RP(Math.min(px,px+k*40),dk,Math.max(px,px+k*40),wy+4);LY(s,sol,pier,0);clipIn(s,hatch(pier,2,90),pier);
    var road2=RP(k<0?4:px+k*40,dk,k<0?px+k*40:296,dk+8);LY(s,sol,road2,0);s.push(zz(road2[0][0],road2[1][0],dk,dk+8,6));
    var rail=comb(Math.min(road2[0][0],road2[1][0]),Math.max(road2[0][0],road2[1][0]),dk,-8,6);s.push(rail);s.push([[road2[0][0],dk-8],[road2[1][0],dk-8]]);
    var sup=[];for(var x=k<0?20:px+k*60;k<0?x<px-40:x<280;x+=50){sup.push(RP(x-4,dk+8,x+4,wy));}sup.forEach(function(P){LY(s,sol,P,1.6,90);});});
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,4.8,5.4),1));var sk=[],x2=4;while(x2<296){var w=RR(R,16,30),h=RR(R,20,50);sk.push(RP(x2,wy-h,Math.min(296,x2+w),wy));x2+=w;}sk.forEach(function(P){bg.push(poly(P));});
  return fin2(s,R,bg,sol,wy-1);});

S('Gargoyle on a cathedral',['Rain Spout Grin','Stone Watcher','Mouth Full of Storm','Ledge Guardian','Old Grotesque'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),ly=RR(R,118,124);
  // winged beast crouching on the ledge, open mouth spout reaching out, water spilling; gothic tracery behind
  var hx=cx+f*RR(R,46,54),hy=ly-RR(R,34,40);
  var water=[[hx+f*24,hy+8],[hx+f*44,hy+40],[hx+f*50,196]];var wt=tube(curve(water,6),function(u){return 2+u*3;});LS(s,sol,wt.P.concat([wt.P[0]]));for(var d=0;d<4;d++){var q=curve(water,6)[4+d*2];s.push([[q[0]-3,q[1]],[q[0]+3,q[1]+4]]);}
  LY(s,sol,EP(hx+f*4,hy-8,2.4,2),0.8,0);LY(s,sol,EP(hx+f*4,hy-8,5,4),0,0);
  var jaw=[[hx,hy+6],[hx+f*26,hy+6],[hx+f*22,hy+14],[hx,hy+16]],up=[[hx-f*2,hy-4],[hx+f*14,hy-6],[hx+f*28,hy+2],[hx+f*14,hy+4],[hx,hy+4]];
  LY(s,sol,up,0);var teeth=[];for(var t=0;t<6;t++){var tx=hx+f*(4+t*4);teeth.push([tx,hy+4],[tx+f*2,hy+7]);}teeth.push([hx+f*28,hy+4]);s.push(teeth);LY(s,sol,jaw,1.6,0);
  var hd=blob([[hx-f*16,hy-6],[hx-f*10,hy-20],[hx+f*6,hy-20],[hx+f*14,hy-8],[hx+f*12,hy+14],[hx-f*14,hy+14]],5);var horn=[[hx-f*6,hy-18],[hx-f*14,hy-34],[hx-f*2,hy-20]];LY(s,sol,horn,1.2,0);LY(s,sol,hd,0);clipIn(s,hatch(hd,2,f*40),hd,[EP(hx+f*4,hy-8,6,5)]);
  var claw=[[cx+f*30,ly],[cx+f*26,ly-16],[cx+f*40,ly-18],[cx+f*44,ly]];LY(s,sol,claw,1.2,90);s.push(comb(cx+f*26,cx+f*44,ly,2,4));
  var wing=[[cx-f*10,ly-40],[cx-f*30,ly-90],[cx-f*20,ly-80],[cx-f*10,ly-96],[cx,ly-80],[cx+f*10,ly-90],[cx+f*12,ly-50]];LY(s,sol,wing,0);for(var r=1;r<4;r++)s.push([[cx-f*6,ly-42],wing[r*2-1]]);
  var body=blob([[cx-f*30,ly],[cx-f*36,ly-30],[cx-f*14,ly-50],[cx+f*20,ly-48],[cx+f*40,ly-36],[cx+f*36,ly-10],[cx+f*10,ly]],6);LY(s,sol,body,0);clipIn(s,hatch(body,RR(R,2,2.4),f*-50),body);
  var tl=[[cx-f*30,ly-4],[cx-f*56,ly+6],[cx-f*60,ly-12],[cx-f*52,ly-14]];limb(s,sol,tl,4,1,0);
  var ledge=RP(4,ly,296,ly+10);LY(s,sol,ledge,0);s.push(zz(4,296,ly+10,ly+16,5));var cor=RP(4,ly+16,296,ly+22);LY(s,sol,cor,1.4,0);
  var wall2=[];for(var x=20;x<296;x+=70){wall2.push(gothic(x+20,ly-2,16,40));wall2.push([[x+20,ly-2],[x+20,ly-70]]);}var bw2=[brickS(4,4,296,ly,RR(R,20,24),RR(R,9,11))].concat(wall2);behind(s,bw2,sol);
  var lower=[brickS(4,ly+22,296,196,RR(R,20,24),RR(R,9,11))];behind(s,lower,sol);return s;});

S('Market cross',['Steps Worn Smooth','Meet at the Cross','Market Day Morning','Shaft and Lantern Head','Old Town Centre'],function(R){
  var s=[],sol=[],gy=RR(R,166,172),cx=RR(R,140,160);
  // stepped base, tall shaft, carved lantern head with a small cross on top; stall awnings and houses behind
  var steps=RI(R,4,5),sw=RR(R,62,70),sh=RR(R,7,8);
  var sx=8,top=gy-steps*sh;var sh2=[[cx-5,top],[cx-4,top-90],[cx+4,top-90],[cx+5,top]];
  var lh=top-90,head=[[cx-12,lh],[cx-12,lh-18],[cx-6,lh-26],[cx+6,lh-26],[cx+12,lh-18],[cx+12,lh]];
  s.push([[cx,lh-26],[cx,lh-40]],[[cx-5,lh-34],[cx+5,lh-34]]);LY(s,sol,head,0);s.push(gothic(cx,lh-2,4,6));s.push([[cx-12,lh-18],[cx+12,lh-18]]);clipIn(s,[zz(cx-12,cx+12,lh-26,lh-18,2)],head);
  LY(s,sol,RP(cx-14,lh,cx+14,lh+4),1,0);LY(s,sol,sh2,0);s.push([[cx-1,top],[cx-1,lh+4]]);H(s,[[cx+1,top],[cx+5,top],[cx+4,lh+4],[cx+1,lh+4]],1.4,0);
  for(var i=steps-1;i>=0;i--){var w=sw-i*10,y1=gy-i*sh,y0=y1-sh;var P=[[cx-w,y1],[cx-w,y0],[cx+w,y0],[cx+w,y1]];LY(s,sol,P,0);s.push(zz(cx-w,cx+w,y0+1,y1,RR(R,12,16)).filter(function(_,j){return true;}));}
  // a basket and crates on the bottom step
  var bx=cx+sw-12;LY(s,sol,[[bx-10,gy-sh],[bx-12,gy-sh-14],[bx+12,gy-sh-14],[bx+10,gy-sh]],0);s.push(zz(bx-11,bx+11,gy-sh-14,gy-sh,2.4));s.push(arc(bx,gy-sh-14,10,10,PI,TAU));
  var bg=[];cobbles(s,R,gy,sol);
  var aw=[];for(var k=0;k<2;k++){var ax=k?RR(R,220,250):RR(R,30,60),at=gy-RR(R,50,56);var stall=RP(ax-30,at+10,ax+30,gy);bg.push(poly(stall));var tp=[];for(var t=0;t<=6;t++)tp.push([ax-34+t*68/6,at+(t%2?10:14)]);bg.push([[ax-34,at+12],[ax-30,at],[ax+30,at],[ax+34,at+12]].concat(tp.reverse()));bg.push(zz(ax-30,ax+30,at,at+12,5));bg.push([[ax-28,gy],[ax-28,at+10]],[[ax+28,gy],[ax+28,at+10]]);}
  behind(s,bg,sol);facade(s,R,gy-2,sol);return sky(s,R,gy-80,sol);});

S('Hail over the fields',['White Pellets Falling','Sudden and Loud','Summer Storm, Ice','Crops Flattened','Ten Minutes of Winter'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,128,136),f=sgn(R);
  // dark anvil cloud with curtains of hail slanting down to a farm, hailstones bouncing in the foreground
  var cb=RR(R,56,64),cl=[];for(var x=4;x<=296;x+=3)cl.push([x,cb+5*Math.sin(x/13)+3*Math.sin(x/5)]);var cloud=[[4,4],[296,4]].concat(cl.slice().reverse());
  var barn=[RR(R,190,230),gy];var B=[[barn[0]-22,gy],[barn[0]-22,gy-20],[barn[0],gy-34],[barn[0]+22,gy-20],[barn[0]+22,gy]];LY(s,sol,B,0);s.push(rect(barn[0]-8,gy-16,barn[0]+8,gy));s.push([[barn[0]-8,gy-16],[barn[0]+8,gy],[barn[0]+8,gy-16],[barn[0]-8,gy]]);
  var silo=[barn[0]+34,gy];var S2=[[silo[0]-8,gy],[silo[0]-8,gy-40]].concat(arc(silo[0],gy-40,8,8,PI,TAU).slice(1)).concat([[silo[0]+8,gy]]);LY(s,sol,S2,0);s.push(rows(silo[0]-8,silo[0]+8,gy-36,gy-2,6));
  var tr=[RR(R,40,90),gy];treeR(s,R,tr[0],gy,RR(R,14,18),2.2);sol.push(EP(tr[0],gy-26,18,18));
  var hail=[];var ang=f*RR(R,0.25,0.35);for(var i=0;i<RI(R,34,42);i++){var x0=RR(R,4,296),y0=cb+RR(R,2,10),L=RR(R,30,gy-cb-6);var x1=x0+Math.tan(ang)*L;if(x1<4||x1>296)continue;hail.push([[x0,y0],[x1,y0+L]]);}
  behind(s,hail,sol);
  LY(s,sol,cloud,0);clipIn(s,hatch(cloud,RR(R,2.2,2.6),f*10),cloud);
  // stones on the ground and flattened crop rows
  for(var k=0;k<RI(R,18,26);k++){var hx=RR(R,10,290),hy=RR(R,gy+10,190);s.push(circle(hx,hy,RR(R,1.2,2.2)));}
  bg.push([[4,gy],[296,gy]]);var rw=[],d=1;for(var y=gy+6;y<196;y+=RR(R,5,7)){var row=[];for(var x2=4;x2<=296;x2+=6)row.push([x2,y+(Math.floor(x2/6)%2?1.5:-1)]);if(d<0)row.reverse();A(rw,row);d=-d;}bg.push(rw);
  bg.push([[4,gy-8],[296,gy-10]]);hills(bg,R,gy-2,RR(R,14,20),0);behind(s,bg,sol);
  var gapP=[[4,cb+4],[296,cb+4],[296,gy-10],[4,gy-8]];return s;});

S('Fogbow over the sea',['White Rainbow','Arc in the Mist','Ghost Bow','Sun Behind, Fog Ahead','Pale Ring at Sea'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,128,134),f=sgn(R);
  // wide pale arc of the fogbow, cliff and lighthouse-less headland, a small boat, fog banks as wavy layers
  var cx=RR(R,140,160),rb=RR(R,110,124);
  var cliff=f>0?[[4,wy],[4,RR(R,60,70)],[30,RR(R,58,66)],[60,RR(R,72,80)],[80,wy-20],[96,wy]]:[[296,wy],[296,RR(R,60,70)],[270,RR(R,58,66)],[240,RR(R,72,80)],[220,wy-20],[204,wy]];
  var bx=cx+f*RR(R,30,50);var boat=[[bx-14,wy-2],[bx+16,wy-2],[bx+12,wy+4],[bx-10,wy+4]];LY(s,sol,boat,1.2,0);s.push([[bx,wy-2],[bx,wy-26]]);LY(s,sol,[[bx+1,wy-24],[bx+1,wy-6],[bx+14,wy-6]],0);
  LY(s,sol,cliff,0);clipIn(s,hatch(cliff,RR(R,2.4,2.8),RR(R,50,75)),cliff);s.push(tufts(Math.min(cliff[1][0],cliff[3][0]),Math.max(cliff[1][0],cliff[3][0]),Math.min(cliff[1][1],cliff[2][1]),5,R).map(function(p){return p;}));
  var bands2=[];for(var k=0;k<4;k++){var r=rb-k*5;bands2.push(arc(cx,wy,r*1.25,r,PI,TAU));}A(s,bands2.map(function(a){return a.filter(function(p){return p[0]>4&&p[0]<296;});}));
  var fog=[];for(var y=wy-60,d=1;y<wy-2;y+=RR(R,6,8)){var w=wave(4,296,y,2,RR(R,50,90),R()*6);if(d<0)w.reverse();A(fog,w);d=-d;}
  var fogP=[[4,wy-66],[296,wy-66],[296,wy],[4,wy]];var bowHoles=[EP(cx,wy,rb*1.25+3,rb+3)].map(function(P){return P;});
  behind(s,[fog],sol.concat([]));
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,4.6,5.2),1));
  for(var j=0;j<RI(R,3,5);j++){var gx=RR(R,30,270),gyy=RR(R,20,50);bg.push([[gx-6,gyy+3],[gx,gyy],[gx+6,gyy+3]]);}
  behind(s,bg,sol);return sky(s,R,wy-66,sol);});

S('Salt marsh creek',['Tide Coming In','Samphire and Mud','Creek Bends Home','Marsh at Slack Water','Herons\' Country'],function(R){
  var s=[],sol=[],bg=[],hz=RR(R,76,84),f=sgn(R);
  // a winding creek widening toward us through marsh grass, a little wooden footbridge and a heron
  var cpts=[[150+f*RR(R,40,60),hz],[150-f*RR(R,10,30),hz+26],[150+f*RR(R,20,40),hz+56],[150-f*RR(R,20,40),hz+86],[150+f*RR(R,0,20),196]];var cc=curve(cpts,8);
  var wid=function(t){return 4+t*50;};var Lb=[],Rb=[];cc.forEach(function(p,i){var t=i/(cc.length-1),w=wid(t);Lb.push([p[0]-w,p[1]]);Rb.push([p[0]+w,p[1]]);});
  var creek=Lb.concat(Rb.slice().reverse());
  var bi=Math.floor(cc.length*0.45),bp=cc[bi],bw2=wid(0.45)+14;var bridge=[[bp[0]-bw2,bp[1]-4],[bp[0]+bw2,bp[1]-4],[bp[0]+bw2,bp[1]],[bp[0]-bw2,bp[1]]];LY(s,sol,bridge,0);s.push(zz(bp[0]-bw2,bp[0]+bw2,bp[1]-4,bp[1],4));
  s.push(comb(bp[0]-bw2,bp[0]+bw2,bp[1]-4,-8,RR(R,8,10)));s.push([[bp[0]-bw2,bp[1]-12],[bp[0]+bw2,bp[1]-12]]);[bp[0]-bw2+4,bp[0]+bw2-4].forEach(function(x){LY(s,sol,RP(x-1.5,bp[1],x+1.5,bp[1]+10),0);});
  var hx=cc[Math.floor(cc.length*0.72)][0]+f*RR(R,30,40),hy=cc[Math.floor(cc.length*0.72)][1];
  s.push([[hx,hy],[hx-2,hy-14]],[[hx+3,hy],[hx+2,hy-14]]);var hb=blob([[hx-12,hy-14],[hx-4,hy-26],[hx+8,hy-24],[hx+10,hy-16],[hx-2,hy-12]],4);LY(s,sol,hb,1.4,f*40);
  limb(s,sol,[[hx+6,hy-24],[hx+12,hy-34],[hx+8,hy-42]],2.4,1.8,0);LY(s,sol,[[hx+8,hy-44],[hx+20,hy-42],[hx+8,hy-40]],0);s.push([[hx+4,hy-44],[hx-2,hy-46]]);
  LY(s,sol,creek,0);clipIn(s,[waterS(R,4,296,hz+2,196,RR(R,4,4.6),0.6)],creek);
  // marsh: tufts in rows, mud banks along the creek, distant sea and sky
  var marsh=[];for(var y=hz+6,g=4;y<196;y+=g,g*=1.12)marsh.push(tufts(4,296,y,Math.min(10,2+g*0.6),R));behind(s,marsh,sol);
  bg.push([[4,hz],[296,hz]]);bg.push(waterS(R,4,296,hz-12,hz-2,3.4,0.5));bg.push([[4,hz-14],[296,hz-14]]);behind(s,bg,sol);return sky(s,R,hz-15,sol);});

S('Pillar post box',['Last Collection Five','Letters for the Morning','Corner of the Square','Crowned and Round','Posted in the Rain'],function(R){
  var s=[],sol=[],gy=RR(R,170,176),cx=RR(R,135,165),w=RR(R,24,27),h=RR(R,92,100),top=gy-h;
  // cylinder box with domed cap, slot, collection plate and door; kerb, pavement, railings behind
  var cap=[[cx-w-4,top+14]].concat(arc(cx,top+14,w+4,16,PI,TAU).slice(1)).concat([[cx+w+4,top+14],[cx-w-4,top+14]]);LY(s,sol,cap,0);clipIn(s,hatch(cap,RR(R,1.5,1.8),RR(R,40,60)),cap);
  LY(s,sol,RP(cx-w-6,top+14,cx+w+6,top+20),0);s.push(zz(cx-w-6,cx+w+6,top+14,top+20,4));
  var slot=RP(cx-w*0.6,top+28,cx+w*0.6,top+33);LY(s,sol,slot,0.8,0);LY(s,sol,[[cx-w*0.7,top+26],[cx+w*0.7,top+26],[cx+w*0.7,top+28],[cx-w*0.7,top+28]],0);
  var plate=RP(cx-w*0.5,top+40,cx+w*0.5,top+56);LY(s,sol,plate,0);s.push(rows(cx-w*0.4,cx+w*0.4,top+44,top+53,3));
  var door=RP(cx-w*0.7,top+62,cx+w*0.7,gy-18);LY(s,sol,door,0);s.push(rect(cx-w*0.55,top+66,cx+w*0.55,gy-22));LY(s,sol,EP(cx+w*0.4,top+80,1.6,2.4),0);
  var body=[[cx-w,top+20],[cx-w,gy-6],[cx+w,gy-6],[cx+w,top+20]];LY(s,sol,body,0);clipIn(s,[boardsC(cx,w,top+20,gy-6,12)],body,[slot,plate,door]);
  LY(s,sol,RP(cx-w-4,gy-6,cx+w+4,gy),1.4,0);
  // pavement slabs, kerb, railings and a tree trunk
  var pv=[];pv.push([[4,gy],[296,gy]]);for(var y=gy+6,d=1;y<196;y+=RR(R,7,9),d=-d){pv.push(d>0?[[4,y],[296,y]]:[[296,y],[4,y]]);}for(var x=10;x<296;x+=RR(R,28,34))pv.push([[x,gy],[x+(x-150)*0.2,196]]);behind(s,pv,sol);
  var rl=[];var ry=gy-RR(R,56,62);rl.push([[4,ry],[296,ry]],[[4,gy-8],[296,gy-8]]);var rr2=[];for(var x2=8;x2<292;x2+=8){rr2.push([x2,gy-8],[x2,ry-4],[x2+1.5,ry-8],[x2+3,ry-4],[x2+3,gy-8]);}rl.push(rr2);behind(s,rl,sol);
  var tx=pick(R,[RR(R,30,60),RR(R,240,270)]);var trunk=[[tx-6,gy],[tx-5,ry-30],[tx-16,20],[tx-10,18],[tx,ry-40],[tx+12,16],[tx+18,18],[tx+5,ry-30],[tx+6,gy]];LY(s,sol,trunk,0);clipIn(s,[zz(tx-18,tx+18,10,gy,3)],trunk);
  var bgh=[];facade(bgh,R,ry-2,[]);behind(s,bgh,sol);return sky(s,R,gy,sol);});


// ---- batch 25 Daily Super Sketch: Saltworks from above (type 3: a view from above, no horizon) ----
MASTER={name:'Saltworks from above',titles:['Pans in the Sun','Grid of Brine','White Harvest','Rakes at Noon','Salt Field, Bird\'s Eye'],build:function(R){
  var s=[],sol=[],d=sgn(R);
  function X(x){return d>0?x:300-x;}
  function XP(P){return P.map(function(p){return [X(p[0]),p[1]];});}
  function RPx(x0,y0,x1,y1){return XP(RP(x0,y0,x1,y1));}
  // layout (unmirrored): sea on the left, a feed canal, then a grid of pans
  var cx0=RR(R,46,52),cw=RR(R,10,12),px0=cx0+cw+8;
  var cols=[px0],nC=RI(R,4,5);for(var i=1;i<nC;i++)cols.push(px0+(296-px0)*i/nC+RR(R,-6,6));cols.push(296);
  var rws=[6,RR(R,62,72),RR(R,124,134),194];
  var land=[RI(R,0,nC-1),RI(R,0,2)];var shedCell=[(land[0]+RI(R,1,nC-1))%nC,land[1]===1?0:1];
  // windpump over the canal head, seen from above: hub with four lattice sails
  var wp=[X(cx0+cw/2),RR(R,22,30)],sa=R()*PI;
  for(var k=0;k<4;k++){var a=sa+k*PI/2,tip=[wp[0]+28*Math.cos(a),wp[1]+28*Math.sin(a)],base=[wp[0]+5*Math.cos(a),wp[1]+5*Math.sin(a)],nx=-Math.sin(a)*4,ny=Math.cos(a)*4;
    var sail=[base,tip,[tip[0]+nx,tip[1]+ny],[base[0]+nx,base[1]+ny]];LY(s,sol,sail,0);var lat=[];for(var t=1;t<6;t++){var q=lerp(base,tip,t/6);lat.push([q[0],q[1]],[q[0]+nx,q[1]+ny],[q[0],q[1]]);}s.push(lat);}
  LY(s,sol,EP(wp[0],wp[1],5,5),1,0);
  // workers with rakes and barrows in the raked pans; heap and sheds on the land cell
  function cell(c,r){return [cols[c]+3,rws[r]+3,cols[c+1]-3,rws[r+1]-3];}
  var L=cell(land[0],land[1]),hx=(L[0]+L[2])/2+RR(R,-6,6),hy=(L[1]+L[3])/2+RR(R,-4,4),hr=Math.min(L[2]-L[0],L[3]-L[1])*0.36;
  var heap=EP(X(hx),hy,hr,hr*0.92);LY(s,sol,heap,0);clipIn(s,[spiral(X(hx)+2,hy-2,1,hr,RR(R,6,7),R()*6)],heap);
  clipIn(s,hatch(EP(X(hx)+hr*0.5*d,hy+hr*0.3,hr*0.9,hr*0.8),1.6,40),heap);
  var bw=[X(hx-hr-8),hy+hr*0.5];LY(s,sol,rot(EP(bw[0],bw[1],6,3.4),bw[0],bw[1],0.5),1,0);s.push([[bw[0]+4,bw[1]+3],[bw[0]+10,bw[1]+10]],[[bw[0]-2,bw[1]+4],[bw[0]+4,bw[1]+11]]);
  var trk=[];for(var t2=0;t2<2;t2++){trk.push([[X(L[0]+2),hy+hr*0.6+t2*4],[X(hx-hr-14),hy+hr*0.6+t2*4]]);}A(s,trk);
  var S0=cell(shedCell[0],shedCell[1]);var sw=(S0[2]-S0[0])*0.7,sh=(S0[3]-S0[1])*0.42,sxm=(S0[0]+S0[2])/2,sym=S0[1]+sh*0.7;
  [[sxm,sym,sw,sh],[sxm+RR(R,-6,6),S0[3]-sh*0.55,sw*0.6,sh*0.7]].forEach(function(b){var P=RPx(b[0]-b[2]/2,b[1]-b[3]/2,b[0]+b[2]/2,b[1]+b[3]/2);LY(s,sol,P,0);
    s.push(XP([[b[0]-b[2]/2,b[1]],[b[0]+b[2]/2,b[1]]]));clipIn(s,[zz(Math.min(X(b[0]-b[2]/2),X(b[0]+b[2]/2)),Math.max(X(b[0]-b[2]/2),X(b[0]+b[2]/2)),b[1],b[1]+b[3]/2,2.2)],P);
    clipIn(s,[zz(Math.min(X(b[0]-b[2]/2),X(b[0]+b[2]/2)),Math.max(X(b[0]-b[2]/2),X(b[0]+b[2]/2)),b[1]-b[3]/2,b[1],6)],P);});
  // pans: each a different stage of evaporation
  var kinds=['water','water','brine','crystal','raked','raked','crystal','brine'],kc=0;
  for(var r=0;r<3;r++)for(var c=0;c<nC;c++){if((c===land[0]&&r===land[1])||(c===shedCell[0]&&r===shedCell[1]))continue;
    var C=cell(c,r),P=RPx(C[0],C[1],C[2],C[3]),kind=kinds[(kc+Math.floor(R()*3))%kinds.length];kc++;
    var xa=Math.min(X(C[0]),X(C[2])),xb=Math.max(X(C[0]),X(C[2]));
    if(kind==='raked'){var nw=RI(R,1,2);for(var w=0;w<nw;w++){var wx=RR(R,xa+12,xb-12),wy=RR(R,C[1]+12,C[3]-12),ra=RR(R,-1,1);
        LY(s,sol,EP(wx,wy,2.6,2.6),1,0);LY(s,sol,rot(EP(wx,wy+1,6,3),wx,wy,ra*0.3),0);var rk=[wx+18*Math.cos(ra),wy+18*Math.sin(ra)+6];s.push([[wx+3,wy+2],rk]);s.push(rot([[rk[0]-5,rk[1]],[rk[0]+5,rk[1]]],rk[0],rk[1],ra+PI/2));}
      var np=RI(R,3,5),py=RR(R,C[1]+10,C[3]-10);for(var p=0;p<np;p++){var pxx=xa+8+(p+0.5)*(xb-xa-16)/np;var pile=EP(pxx,py,4.4,4);LY(s,sol,pile,0);s.push(spiral(pxx,py,0.5,3.4,1.6,0));}}
    LY(s,sol,P,0);
    if(kind==='water')clipIn(s,[waterS(R,xa,xb,C[1]+3,C[3],RR(R,4,4.6),0.7)],P);
    else if(kind==='brine'){clipIn(s,[rows(xa,xb,C[1]+3,C[3],RR(R,2.8,3.2))],P);}
    else if(kind==='crystal'){clipIn(s,hatch(P,RR(R,4.6,5.2),45),P);clipIn(s,hatch(P,RR(R,4.6,5.2),-45),P);}
    else{clipIn(s,[zz(xa,xb,C[1],C[3],RR(R,3,3.6))],P);}
    // sluice into the pan from the canal row channel
    if(c===0){var gy=(C[1]+C[3])/2;var g=RPx(cx0+cw,gy-3,C[0],gy+3);LY(s,sol,g,1,90);}}
  // canal with plank crossings, dyke walk lines
  var canal=RPx(cx0,6,cx0+cw,194);for(var b2=0;b2<2;b2++){var by=rws[b2+1];LY(s,sol,RPx(cx0-3,by-3,cx0+cw+3,by+3),1,90);}
  LY(s,sol,canal,0);clipIn(s,[waterS(R,4,296,6,194,3.2,0.6)],canal);
  var dk=[];for(var r2=1;r2<3;r2++)dk.push(XP([[px0,rws[r2]],[296,rws[r2]]]));for(var c2=1;c2<nC;c2++)dk.push(XP([[cols[c2],6],[cols[c2],194]]));behind(s,dk,sol);
  // sea beyond the bank: coastline, waves, a small boat from above
  var coast=[];for(var y=6;y<=194;y+=4)coast.push([X(cx0-8-4*Math.sin(y/23)-3*Math.sin(y/7)),y]);
  var bxs=X(RR(R,16,24)),bys=RR(R,110,160);var boat=rot(lens([bxs,bys-14],[bxs,bys+14],6),bxs,bys,RR(R,-0.4,0.4));LY(s,sol,boat,0);s.push(rot([[bxs,bys-8],[bxs,bys+10]],bxs,bys,0));
  s.push(coast);var seaP=(d>0?[[4,6]]:[[296,6]]).concat(coast).concat(d>0?[[4,194]]:[[296,194]]);clipIn(s,[waterS(R,4,296,8,194,RR(R,4.4,5),1)],seaP,[boat]);
  var bank=[];coast.forEach(function(p){bank.push([p[0]+d*3,p[1]]);});s.push(bank);
  s.push(rect(4,6,296,194));
  return s;}};

var NOTES25="Batch 25 (Dec 5). Review of Dec 3-4 plays: strongest were galleon, suspension bridge, triumphal arch, stained glass window, conga drums, armillary sphere, decanter, dredger and lychgate; the cypress swamp Super Sketch held its 20 minutes, dense but clear (knees, moss, egret). Weak: binturong, tawny frogmouth (cartoon faces), frilled lizard, tarantula, leafy sea dragon and starling muddled; jaguar pale and floating; coelacanth fins read as flowers. Too sparse: crystal radio, kendama, theremin. Connectors spoiled binturong and the estuary. Lessons kept: one line, extras touching; behind()/clipIn(); LY front to back (details inside an earlier shape vanish, push them directly); clipIn takes a list of strokes; attach leaves to branches; small objects need size and a setting; long slanted hatch, not many short strokes; heavy diagonal walls and hundreds of tiny strokes slow the planner. New: a shared Q4() quadruped helper; draw wings long with fingered tips, not round blobs. Daily Super Sketch: Saltworks from above, a view from above with no horizon (type 3); previous two were Glassblower's studio (type 1) and Cypress swamp at dawn (type 4).";

return {number:25,startedOn:"2026-12-05",notes:NOTES25,master:MASTER||undefined,subjects:SUBJ};
})();
