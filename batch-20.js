// Endless Etch — batch 20. 48 subjects for 2026-11-30 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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
S('Hamster in its wheel',['Midnight Mileage','Going Nowhere Fast','Cheek Pouches Full','The Night Shift','Round and Round'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,125,150),r=RR(R,58,64),cy=RR(R,90,96),ty=cy+r+RR(R,8,14),hy=cy+r-21;
  var Q=Qf(cx,hy,1.05,d),body=blob(Q([[-22,4],[-25,-8],[-15,-18],[4,-21],[16,-15],[25,-4],[22,7],[10,12],[-12,12]]),5);
  s.push(circle(cx+d*12,hy-19,4.2));LY(s,sol,EP(cx+d*12,hy-19,4.2,4.2),0);eye(s,cx+d*17,hy-9,1.8);s.push(circle(cx+d*26,hy-3,1.4));
  s.push([[cx+d*24,hy-2],[cx+d*34,hy-6]]);s.push([[cx+d*24,hy],[cx+d*34,hy+2]]);
  LY(s,sol,body,0);topH(s,body,hy-4,RR(R,1.5,1.9),d*40);s.push(Q([[18,4],[10,8]]));
  [[-12,10],[-4,12],[8,12],[14,10]].forEach(function(f){s.push(Q([[f[0],f[1]],[f[0]+2,15]]));});
  var rung=[],n=40;for(var i=0;i<=n*2;i++){var a=i/(n*2)*TAU,rr=i%2?r-7:r;rung.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)]);}behind(s,[rung,circle(cx,cy,r-7)],sol);
  var sp=[];for(var k=0;k<8;k++){var a2=k*TAU/8+0.2;sp.push([[cx+5*Math.cos(a2),cy+5*Math.sin(a2)],[cx+(r-7)*Math.cos(a2),cy+(r-7)*Math.sin(a2)]]);}behind(s,sp,sol);
  s.push(circle(cx,cy,5));LY(s,sol,EP(cx,cy,r,r),0);
  var lgS=[[[cx,cy],[cx-30,ty]],[[cx,cy],[cx+30,ty]],[[cx-36,ty],[cx+36,ty]]];behind(s,lgS,sol);var hx2=cx-d*(r+RR(R,34,46)),hs=[[hx2-22,ty],[hx2-22,ty-30],[hx2,ty-46],[hx2+22,ty-30],[hx2+22,ty]];var dr=[[hx2-8,ty]].concat(arc(hx2,ty-14,8,8,PI,TAU).slice(1)).concat([[hx2+8,ty]]);LY(s,sol,dr,1,0);LY(s,sol,hs,0);clipIn(s,[rows(hx2-24,hx2+24,ty-40,ty-2,4)],hs,[dr]);s.push([[hx2-26,ty-28],[hx2,ty-50],[hx2+26,ty-28]]);
  var bx=cx-d*(r+RR(R,4,10)),bowl=[[bx-20,ty-12]].concat(arc(bx,ty-12,20,12,PI,0).reverse()).concat([[bx+20,ty-12]]);LY(s,sol,bowl,1.5,80);
  for(var j=0;j<7;j++){var sx=bx-14+j*4.6;s.push(EP(sx,ty-13-RR(R,0,3),2.2,1.4).concat([[sx+2.2,ty-12]]));}
  var wx=cx+d*(r+RR(R,24,34)),bt=RP(wx-7,ty-82,wx+7,ty-30);LY(s,sol,bt,0);s.push([[wx-7,ty-60],[wx+7,ty-60]]);H(s,RP(wx-7,ty-60,wx+7,ty-30),1.6,0);s.push([[wx,ty-30],[wx,ty-18],[wx-d*4,ty-14]]);s.push([[wx-9,ty-74],[wx+9,ty-74]]);
  var shav=[];for(var x=8;x<292;x+=RR(R,7,11))shav.push([x,ty-RR(R,1,4)],[x+3,ty]);behind(s,[[[4,ty]].concat(shav)],sol);
  return wallT(s,R,ty,sol);});

S('Dalmatian',['Firehouse Companion','Spots Before the Eyes','Coach Dog','Nose to the Wind','One of a Hundred'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),sc=RR(R,1.08,1.18),cx=RR(R,140,160),gy=RR(R,178,184),Q=Qf(cx,gy,sc,d);
  var ear=blob(Q([[56,-95],[48,-91],[45,-76],[51,-71],[57,-82]]),4);LY(s,sol,ear,0.9,30);
  var head=blob(Q([[50,-92],[60,-99],[72,-95],[84,-85],[88,-78],[78,-73],[62,-73],[52,-80]]),5);
  eye(s,cx+d*68*sc,gy-89*sc,1.6);var nose=EP(cx+d*86*sc,gy-80*sc,2.6,2);LY(s,sol,nose,0.7,0);s.push(Q([[86,-76],[80,-74],[74,-75]]));LY(s,sol,head,0);
  spots(s,head,R,3,1.8,5);
  var neck=Q([[34,-62],[50,-86],[62,-76],[50,-50]]);LY(s,sol,neck,0);s.push(Q([[44,-70],[58,-78]]));s.push(Q([[45,-66],[59,-74]]));spots(s,neck,R,3,2,5.5);
  lg(s,sol,cx+d*34*sc,gy-42*sc,gy,4.6*sc,d*2);lg(s,sol,cx-d*32*sc,gy-44*sc,gy,5.4*sc,-d*4);
  var body=blob(Q([[-46,-66],[-20,-70],[20,-68],[44,-60],[48,-44],[36,-36],[0,-38],[-30,-36],[-48,-46]]),5);LY(s,sol,body,0);
  spots(s,body,R,RI(R,16,22),2.6,6);s.push(curve(Q([[-36,-40],[-40,-50],[-34,-58]]),4));
  limb(s,sol,Q([[-46,-60],[-60,-56],[-70,-44],[-72,-34]]),2.4*sc,1*sc,0);
  lg(s,sol,cx+d*24*sc,gy-40*sc,gy-3,4*sc,d*3,1.2);lg(s,sol,cx-d*24*sc,gy-40*sc,gy-3,4.6*sc,-d*2,1.2);
  bush(s,sol,R,pick(R,[RR(R,20,50),RR(R,250,280)]),gy+2,RR(R,16,22),RR(R,16,22),2.2);
  return plain2(s,R,bg,sol,gy-RR(R,14,24),RR(R,14,22));});

S('Elephant seal on the beach',['Beachmaster','Nose Like a Trumpet','Winter Colony','Sand Bath Afternoon','Two Tons of Opinion'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,135,165),gy=RR(R,178,184),Q=Qf(cx,gy,RR(R,1.05,1.12),d);
  var pro=blob(Q([[70,-89],[83,-87],[91,-74],[89,-62],[81,-59],[80,-74]]),4);LY(s,sol,pro,1.1,70);
  eye(s,Q([[64,-80]])[0][0],Q([[64,-80]])[0][1],1.8);s.push(curve(Q([[82,-60],[74,-56],[66,-58]]),4));
  var fl=blob(Q([[18,-22],[34,-12],[38,0],[14,0]]),4);LY(s,sol,fl,1.5,60);
  var body=blob(Q([[-92,-8],[-82,-30],[-52,-44],[-10,-50],[20,-62],[38,-84],[56,-94],[72,-89],[80,-74],[76,-58],[62,-48],[50,-28],[42,-6],[0,0],[-62,0]]),5);LY(s,sol,body,0);
  topH(s,body,gy-34,RR(R,2,2.4),d*25);for(var w=0;w<4;w++)s.push(curve(Q([[30+w*7,-74+w*4],[38+w*7,-60+w*3],[44+w*6,-44+w*4]]),4));
  var tl=blob(Q([[-90,-8],[-106,-16],[-102,0]]),3);LY(s,sol,tl,1.4,30);
  if(true){var cx2=cx-d*RR(R,70,95),f=blob([[cx2-30,gy-30],[cx2-10,gy-42],[cx2+16,gy-40],[cx2+30,gy-30],[cx2+24,gy-26],[cx2-28,gy-26]],4);LY(s,sol,f,2.2,20);}
  sandFlat(bg,R,gy-26);bg.push(wave(4,296,gy-26,1.5,14,R()*6));bg.push([[4,gy-58],[296,gy-58]]);bg.push(waterS(R,4,296,gy-54,gy-30,3.4,1));for(var kp=0;kp<RI(R,3,5);kp++){var kx=RR(R,10,290),ky=RR(R,gy-16,gy+10);bg.push(curve([[kx-14,ky],[kx-4,ky-3],[kx+6,ky+1],[kx+16,ky-2]],4));}
  return fin2(s,R,bg,sol,gy-59);});

S('Osprey with a fish',['Lunch on the Snag','Talons Full','River Hawk','The Catch, Held High','Back from the Dive'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),bx=RR(R,130,170),py=RR(R,128,136),sc=RR(R,1.18,1.26),Q=Qf(bx,py,sc,d);
  var beak=Q([[30,-92],[40,-90],[39,-83],[33,-86]]);LY(s,sol,beak,0.8,0);eye(s,Q([[22,-92]])[0][0],Q([[22,-92]])[0][1],2);
  var stripe=tube(curve(Q([[19,-92],[8,-88],[-2,-80]]),5),function(u){return 2.2-u;});LY(s,sol,stripe.P,0.8,0);
  var head=blob(Q([[2,-78],[0,-92],[10,-101],[22,-99],[31,-92],[34,-86],[26,-81],[16,-77]]),4);LY(s,sol,head,0);s.push(Q([[6,-100],[2,-106],[12,-101]]));
  var fish=blob(Q([[-16,6],[0,0],[18,1],[30,7],[18,13],[0,13]]),4),ft=Q([[-16,6],[-27,-1],[-23,7],[-27,15]]);LY(s,sol,fish,0);LY(s,sol,ft,1,0);eye(s,Q([[24,6]])[0][0],Q([[24,6]])[0][1],1);clipIn(s,[rows(bx-40,bx+40,py+3,py+12,2.6)],fish);
  [[-2,-4],[8,-4]].forEach(function(f){s.push(Q([[f[0],f[1]-6],[f[0],f[1]+2],[f[0]+4,f[1]+4]]));s.push(Q([[f[0],f[1]+2],[f[0]-4,f[1]+4]]));});
  var wing=blob(Q([[-2,-70],[12,-66],[16,-40],[8,-14],[-10,6],[-26,10],[-18,-20],[-12,-50]]),5);LY(s,sol,wing,RR(R,1.4,1.7),d*60);
  var tail=Q([[-14,4],[-28,24],[-16,27],[-2,4]]);LY(s,sol,tail,1.6,d*-30);for(var t=0;t<3;t++)s.push(Q([[-22+t*5,12+t*3],[-16+t*5,10+t*3]]));
  var body=blob(Q([[-6,-4],[-18,-30],[-16,-60],[-6,-76],[8,-80],[18,-70],[20,-44],[14,-16],[4,-2]]),5);LY(s,sol,body,0);
  for(var c=0;c<5;c++){var yy=-64+c*9;s.push(Q([[8,yy],[11,yy+4]]));}
  var tr=[[bx-9*sc,py+14],[bx-8*sc,py+40],[bx-12*sc,196]].concat([[bx+14*sc,196],[bx+9*sc,py+40],[bx+8*sc,py+14]]);LY(s,sol,tr,0);
  var bark=[];for(var k=-6;k<=8;k+=3.2)bark.push(curve([[bx+k*sc,py+16],[bx+k*sc*1.1+RR(R,-1,1),py+60],[bx+k*sc*1.4,195]],5));behind(s,[serp(bark)],sol.slice(0,-1));
  var br=limb(s,sol,[[bx+d*6,py+60],[bx+d*30,py+44],[bx+d*44,py+40]],3,1.2,0);
  var wy=RR(R,138,148);bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5.5,6.5),1.1));hills(bg,R,wy-1,RR(R,14,22),4);
  for(var p=0;p<RI(R,3,5);p++)conifer(bg,RR(R,10,290),wy-2,RR(R,16,26),RR(R,5,8));
  return fin2(s,R,bg,sol,wy-3);});

S('Snowy owl on a fence post',['Arctic Visitor','Yellow Eyes, White Field','Lemming Watch','First Snow Sentinel','Still as the Drifts'],function(R){
  var s=[],sol=[],bg=[],px=RR(R,130,170),py=RR(R,118,124),gy=RR(R,166,172),sc=RR(R,0.95,1.05),Q=Qf(px,py,sc,1);
  [[-10,-72],[10,-72]].forEach(function(e){var c=Q([e])[0];s.push(circle(c[0],c[1],5.4*sc));var pu=EP(c[0]+RR(R,-1,1),c[1],2.4,2.4);LY(s,sol,pu,0.7,0);LY(s,sol,EP(c[0],c[1],5.4*sc,5.4*sc),0);});
  var bk=Q([[-3,-66],[3,-66],[0,-58]]);LY(s,sol,bk,0.8,0);s.push(curve(Q([[-22,-60],[-14,-54],[0,-56],[14,-54],[22,-60]]),4));
  var head=blob(Q([[-28,-60],[-30,-82],[-16,-94],[16,-94],[30,-82],[28,-60],[14,-54],[-14,-54]]),5);LY(s,sol,head,0);
  
  var wl=blob(Q([[-30,-52],[-36,-30],[-30,-6],[-18,2],[-22,-30]]),4),wr=blob(Q([[30,-52],[36,-30],[30,-6],[18,2],[22,-30]]),4);LY(s,sol,wl,0);LY(s,sol,wr,0);
  var bars=[];for(var r=0;r<6;r++){var yy=py-46*sc+r*7*sc,row=[];for(var x=px-34*sc;x<=px+34*sc;x+=4)row.push([x,yy+(Math.round(x/4)%2?1.6:-1.2)]);bars.push(row);}clipIn(s,bars,blob(Q([[-34,-50],[34,-50],[34,-2],[-34,-2]]),3));
  var body=blob(Q([[-30,0],[-36,-30],[-30,-56],[30,-56],[36,-30],[30,0]]),5);LY(s,sol,body,0);
  s.push(Q([[-14,0],[-12,4],[-8,0],[-6,4],[-2,0]]));s.push(Q([[2,0],[6,4],[8,0],[12,4],[14,0]]));
  var post=RP(px-13*sc,py,px+13*sc,gy+10);LY(s,sol,post,0);s.push(zz(px-11*sc,px+11*sc,py+3,gy+8,RR(R,3,4)).slice(0,1).concat([[px-11*sc,gy+8]]));
  var gr=[];for(var gx=px-10*sc;gx<px+12*sc;gx+=RR(R,2.6,3.4))gr.push([[gx,py+2],[gx+RR(R,-1,1),gy+8]]);behind(s,[serp(gr)],sol.slice(0,-1));
  var cap=snowCap(px-15*sc,px+15*sc,py,R);s.push(cap);
  var rails=[RP(4,py+16,px-13*sc,py+22),RP(px+13*sc,py+16,296,py+22),RP(4,py+36,px-13*sc,py+42),RP(px+13*sc,py+36,296,py+42)];rails.forEach(function(P){LY(s,sol,P,0);});
  rails.forEach(function(P){s.push(snowCap(P[0][0],P[1][0],P[0][1],R));});
  return snowBG(s,R,bg,sol,gy);});
function snowCap(x0,x1,y,R){var p=[[x0,y]];for(var x=x0;x<x1;x+=RR(R,5,8))p.push([Math.min(x1,x+3),y-RR(R,1.5,3.5)]);p.push([x1,y]);return p;}

S('Spider crab',['Longest Legs on the Seabed','Decorator at Depth','Slow Walk on Sand','Armour and Stilts','Cold Water Giant'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,96,106),bed=RR(R,170,178),sc=RR(R,1.05,1.2);
  [[-5,-30,-10,-44],[5,-30,10,-44]].forEach(function(h){s.push([[cx+h[0]*sc,cy+h[1]*sc],[cx+h[2]*sc,cy+h[3]*sc]]);});
  [-1,1].forEach(function(e){s.push([[cx+e*9*sc,cy-24*sc],[cx+e*12*sc,cy-32*sc]]);eye(s,cx+e*12*sc,cy-33*sc,1.6);});
  var car=blob([[0,-30],[18,-24],[27,-6],[23,14],[10,27],[-10,27],[-23,14],[-27,-6],[-18,-24]].map(function(p){return [cx+p[0]*sc,cy+p[1]*sc];}),5);
  for(var k=0;k<RI(R,4,6);k++){var a=R()*TAU,rr=RR(R,4,20)*sc,x=cx+rr*Math.cos(a),y=cy+rr*Math.sin(a)*1.1;s.push(circle(x,y,RR(R,1.4,2.4)));}
  LY(s,sol,car,0);sideShade(s,car,0.35,RR(R,1.6,2),70,R()<0.5);s.push(spikes(arc(cx,cy,27*sc,28*sc,-0.2*PI,1.2*PI),4,3,-1));
  [-1,1].forEach(function(e){var b=[cx+e*20*sc,cy-14*sc],k=[cx+e*48*sc,cy-36*sc],t=[cx+e*70*sc,cy-6*sc];limb(s,sol,[b,k,t],4,3,1.4,e*40);
    var cl=[[t[0],t[1]-4],[t[0]+e*12,t[1]+2],[t[0]+e*4,t[1]+2],[t[0]+e*12,t[1]+8],[t[0],t[1]+5]];LY(s,sol,cl,0);});
  for(var i=0;i<4;i++)[-1,1].forEach(function(e){var a0=(-0.15+i*0.28),b=[cx+e*24*sc*Math.cos(a0),cy+20*sc*Math.sin(a0)+4],kn=[cx+e*(70+i*14+RR(R,-4,4)),cy-RR(R,20,46)+i*10],tp=[cx+e*(100+i*12+RR(R,-6,6)),bed+RR(R,-2,4)];
    tp[0]=Math.max(8,Math.min(292,tp[0]));limb(s,sol,[b,kn,lerp(kn,tp,0.5),tp],2.6,1,0);s.push([kn,[kn[0]+e*2,kn[1]-3]]);});
  for(var r=0;r<RI(R,2,3);r++){var rx=pick(R,[RR(R,20,60),RR(R,240,280)]);var rk=blob([[rx-24,bed+8],[rx-16,bed-10],[rx+4,bed-14],[rx+22,bed-4],[rx+26,bed+8]],4);LY(s,sol,rk,2.2,60);}
  return underwater(s,R,sol,bed);});

S('Whale shark',['Polka-Dot Giant','Plankton Grazer','Gentle Behemoth','Stars on Its Back','Slow Swim, Open Mouth'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,145,155),cy=RR(R,96,106),sc=RR(R,0.88,0.94),Q=Qf(cx,cy,sc,d);
  var pec=Q([[58,12],[38,42],[28,42],[40,16]]);LY(s,sol,pec,1.6,d*50);
  for(var m=0;m<RI(R,1,2);m++){var mx=RR(R,-40,20),rm=blob(Q([[mx-10,18],[mx,16],[mx+10,19],[mx,23]]),3);LY(s,sol,rm,1,0);}
  var body=blob(Q([[-128,-3],[-100,-18],[-40,-31],[20,-35],[70,-31],[110,-19],[128,-5],[124,8],[100,17],[40,23],[-40,19],[-100,8]]),5);
  s.push(Q([[127,-1],[118,2],[108,3]]));eye(s,Q([[104,-9]])[0][0],Q([[104,-9]])[0][1],1.6);
  for(var g=0;g<5;g++)s.push(curve(Q([[78+g*4,-16],[80+g*4,-2],[78+g*4,12]]),4));
  for(var l=0;l<3;l++)s.push(curve(Q([[-110,-8-l*6],[-40,-20-l*5],[40,-22-l*5],[96,-12-l*4]]),6));
  var top=blob(Q([[-110,-6],[-40,-30],[30,-34],[100,-16],[96,-4],[30,-12],[-40,-8]]),4);spots(s,top,R,RI(R,30,40),1.8,6);
  var dor=Q([[-24,-28],[-12,-54],[6,-32]]);LY(s,sol,dor,1.5,d*70);var d2=Q([[-80,-16],[-72,-30],[-62,-20]]);LY(s,sol,d2,1.5,d*70);
  LY(s,sol,body,0);belly(s,body,cy+12,RR(R,2,2.4),0);
  var tail=Q([[-124,-3],[-142,-42],[-136,-6],[-146,30],[-118,8]]);LY(s,sol,tail,1.8,d*30);
  return underwater(s,R,sol,RR(R,180,188));});

S('Wildebeest',['Migration Morning','Bearded and Horned','River Crossing Ahead','One of a Million','Dust on the Plains'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),gy=RR(R,176,182),sc=RR(R,1.02,1.1),Q=Qf(cx,gy,sc,d);
  horn(s,sol,Q([[58,-88],[44,-94],[38,-106],[46,-114]]),3,1,0);horn(s,sol,Q([[66,-88],[78,-96],[82,-108],[74,-115]]),3,1,0);
  var head=blob(Q([[48,-86],[60,-94],[72,-88],[84,-60],[87,-46],[79,-40],[68,-42],[60,-60],[50,-72]]),4);eye(s,Q([[66,-78]])[0][0],Q([[66,-78]])[0][1],1.5);LY(s,sol,head,RR(R,1.3,1.6),d*-60);
  var beard=[],bx0=Q([[40,-48]])[0],bx1=Q([[60,-46]])[0];for(var t=0;t<=10;t++){var p=lerp(bx0,bx1,t/10);beard.push(p,[p[0]+RR(R,-1,1),p[1]+RR(R,6,12)],p);}s.push(beard);
  var neck=Q([[30,-72],[52,-88],[62,-62],[42,-42]]);LY(s,sol,neck,0);var mane=[];for(var m=0;m<=8;m++){var q=lerp(Q([[30,-72]])[0],Q([[52,-88]])[0],m/8);mane.push(q,[q[0]-d*2,q[1]-6],q);}s.push(mane);
  lg(s,sol,cx+d*34*sc,gy-36*sc,gy,4.4*sc,d*2);lg(s,sol,cx-d*36*sc,gy-40*sc,gy,4.8*sc,-d*3);
  var body=blob(Q([[-50,-60],[-20,-68],[20,-80],[40,-72],[46,-46],[34,-34],[-30,-36],[-52,-46]]),5);LY(s,sol,body,0);
  var st=[];for(var k=0;k<7;k++){var x=-10+k*7;st.push(curve(Q([[x,-74+k*0.8],[x+3,-56],[x,-40]]),4));}clipIn(s,[serp(st)],body);topH(s,body,gy-58*sc,1.8,d*70);
  var tl=limb(s,sol,Q([[-50,-58],[-58,-46],[-60,-30]]),1.8,1,0);s.push(Q([[-60,-30],[-62,-18],[-56,-30],[-58,-18]]));
  lg(s,sol,cx+d*24*sc,gy-36*sc,gy-3,3.8*sc,d*3,1.2);lg(s,sol,cx-d*26*sc,gy-38*sc,gy-3,4.2*sc,-d*2,1.2);
  return savannaBG(s,R,bg,sol,gy-RR(R,12,22));});

S('Cheetah on the lookout',['Fastest Watcher','Tear Lines','On the Termite Hill','Stillness Before Speed','Golden Hour Scout'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),gy=RR(R,182,188),ry=gy-RR(R,38,46),sc=RR(R,1,1.08),Q=Qf(cx,ry,sc,d);
  var head=blob(Q([[56,-76],[64,-82],[76,-80],[85,-71],[81,-63],[69,-61],[58,-65]]),4);
  s.push(Q([[60,-80],[59,-87],[65,-82]]));s.push(Q([[68,-81],[70,-88],[74,-82]]));eye(s,Q([[74,-74]])[0][0],Q([[74,-74]])[0][1],1.4);
  var tear=tube(curve(Q([[73,-72],[71,-66],[74,-62]]),4),function(){return 0.9;});LY(s,sol,tear.P,0.6,0);var ns=EP(Q([[84,-69]])[0][0],Q([[84,-69]])[0][1],2,1.6);LY(s,sol,ns,0.7,0);
  LY(s,sol,head,0);spots(s,head,R,3,1,4);
  var neck=Q([[38,-58],[56,-74],[66,-62],[46,-44]]);LY(s,sol,neck,0);spots(s,neck,R,4,1.6,4.5);
  lg(s,sol,cx+d*34*sc,ry-38*sc,ry,3.6*sc,d*1);lg(s,sol,cx-d*36*sc,ry-40*sc,ry,4.4*sc,-d*4);
  var body=blob(Q([[-46,-58],[-20,-63],[20,-62],[42,-56],[44,-44],[30,-34],[0,-36],[-26,-40],[-48,-44]]),5);LY(s,sol,body,0);spots(s,body,R,RI(R,20,26),2,4.6);
  var tail=limb(s,sol,Q([[-46,-52],[-66,-44],[-80,-26],[-76,-10]]),2.6,2,0);s.push(zz(Q([[-80,-16]])[0][0]-3,Q([[-80,-16]])[0][0]+3,Q([[-80,-16]])[0][1],Q([[-76,-8]])[0][1],2));
  lg(s,sol,cx+d*24*sc,ry-38*sc,ry-3,3.2*sc,d*3,1.1);lg(s,sol,cx-d*26*sc,ry-40*sc,ry-3,3.8*sc,-d*2,1.1);
  var rock=blob([[cx-74,gy+6],[cx-62,ry+10],[cx-30,ry],[cx+40,ry-1],[cx+70,ry+12],[cx+82,gy+6]],5);LY(s,sol,rock,RR(R,2.2,2.6),RR(R,55,70));
  s.push(curve([[cx-40,ry+14],[cx-20,ry+24],[cx-28,gy]],4));s.push(curve([[cx+30,ry+10],[cx+46,ry+26],[cx+40,gy]],4));
  return savannaBG(s,R,bg,sol,gy-RR(R,6,12));});

S('Recumbent bicycle',['Feet First','Low and Easy','Lying Down to Ride','Flag on a Long Pole','Sunday Loop'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),gy=RR(R,168,174),yb=gy+8,rr=RR(R,28,31),fr=RR(R,17,19),rx=cx-d*56,fx=cx+d*64;
  var ring=[cx+d*90,gy-40];s.push(circle(ring[0],ring[1],8));s.push(circle(ring[0],ring[1],2));
  [[ring[0]+6,ring[1]-10],[ring[0]-6,ring[1]+10]].forEach(function(p){s.push([[ring[0],ring[1]],p]);LY(s,sol,RP(p[0]-3,p[1]-1.5,p[0]+3,p[1]+1.5),0.8,0);});
  s.push([[ring[0],ring[1]-8],[rx,yb-rr-2]]);s.push([[ring[0],ring[1]+8],[rx,yb-rr+3]]);
  var seat=[[cx-d*18,gy-38],[cx-d*40,gy-44],[cx-d*52,gy-84],[cx-d*44,gy-88],[cx-d*30,gy-50],[cx-d*12,gy-46]];LY(s,sol,seat,1.5,d*70);
  s.push([[cx-d*40,gy-44],[rx,yb-rr]]);s.push([[cx-d*44,gy-80],[rx,yb-rr]]);
  var boom=limb(s,sol,[[rx,yb-rr],[cx-d*10,gy-36],[cx+d*50,gy-40],[ring[0],ring[1]]],2.4,2,0);
  s.push([[fx,yb-fr],[fx-d*6,gy-44],[fx-d*2,gy-50]]);s.push([[cx+d*8,gy-38],[cx+d*4,gy-28],[cx-d*20,gy-26]]);s.push([[cx-d*20,gy-30],[cx-d*20,gy-22]]);
  spokeW(s,sol,fx,yb-fr,fr,14);spokeW(s,sol,rx,yb-rr,rr,20);s.push(circle(rx,yb-rr,6));
  var pole=[[rx-d*4,yb-rr],[rx-d*14,gy-150]];s.push(pole);var flag=[[rx-d*14,gy-150],[rx-d*44,gy-144],[rx-d*14,gy-136]];LY(s,sol,flag,1.2,0);
  road(bg,R,gy+8);hills(bg,R,gy+6,RR(R,14,22),5);return fin2(s,R,bg,sol,gy+5);});

S('Horse-drawn tram',['Clip-Clop Line','Ten Seats and a Horse','Main Street, 1890','Fare Please','Rails Through Town'],function(R){
  var s=[],sol=[],d=sgn(R),gy=RR(R,170,176),tw=RR(R,112,124),tx=d>0?RR(R,12,24):296-RR(R,12,24)-tw,x0=tx,x1=tx+tw,hy=gy-84;
  var hsc=RR(R,0.88,0.94),hx=d>0?x1+18+35*hsc:x0-18-35*hsc;horse(s,sol,hx,gy,hsc,d,1.6);
  var front=d>0?x1:x0;s.push([[front,gy-34],[hx-d*(-30*hsc),gy-38*hsc]]);s.push([[front,gy-28],[hx+d*(28*hsc),gy-30*hsc]]);
  [x0+tw*0.25,x0+tw*0.75].forEach(function(wx){tyre(s,sol,wx,gy-8,8,1.2);});
  var plat=d>0?RP(x1,gy-24,x1+12,gy-20):RP(x0-12,gy-24,x0,gy-20);LY(s,sol,plat,0);var rail=d>0?x1+12:x0-12;s.push([[rail,gy-20],[rail,gy-50],[d>0?x1:x0,gy-50]]);
  var roof=[[x0-6,hy],[x1+6,hy],[x1+2,hy-8],[x0-2,hy-8]];LY(s,sol,roof,0);var cl=RP(x0+14,hy-16,x1-14,hy-8);LY(s,sol,cl,0);s.push(zz(x0+16,x1-16,hy-16,hy-8,6));
  var board=RP(x0+30,hy-26,x1-30,hy-16);LY(s,sol,board,0);s.push(wave(x0+34,x1-34,hy-21,1.2,6));
  var car=RP(x0,hy,x1,gy-18);LY(s,sol,car,0);var n=RI(R,5,6),ww=(tw-12)/n;for(var i=0;i<n;i++){var wx0=x0+6+i*ww;win(s,wx0+2,hy+6,ww-4,26,0);}
  H(s,RP(x0,gy-46,x1,gy-18),RR(R,2.6,3.2),90);s.push([[x0,gy-46],[x1,gy-46]]);s.push([[x0,hy+38],[x1,hy+38]]);
  var bg=[];road(bg,R,gy);bg.push([[4,gy+5],[296,gy+5]]);bg.push([[4,gy+9],[296,gy+9]]);facade(bg,R,gy-2,sol);behind(s,bg,sol);return sky2(s,R,gy-3,sol);});

S('Bamboo raft on a river',['Downstream Slowly','Poles Lashed Tight','Green Water Ferry','Between the Peaks','Afternoon Drift'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),dy=RR(R,148,156),d=sgn(R);
  var pole=[[cx+d*60,dy-2],[cx+d*96,dy-110]];s.push(pole);s.push([[cx+d*96,dy-110],[cx+d*98,dy-116]]);
  var hut=[[cx-34,dy]].concat([[cx-34,dy-30]]).concat(arc(cx,dy-30,34,22,PI,TAU).slice(1)).concat([[cx+34,dy]]);LY(s,sol,hut,0);
  var op=[[cx-14,dy]].concat([[cx-14,dy-22]]).concat(arc(cx,dy-22,14,10,PI,TAU).slice(1)).concat([[cx+14,dy]]);s.push(poly(op));H(s,op,1.4,0);
  var roofR=[];for(var a=0;a<=12;a++){var t=PI+a/12*PI,p0=[cx+34*Math.cos(t),dy-30+22*Math.sin(t)];roofR.push(p0,[cx+14*Math.cos(t)*1.05,dy-22+10*Math.sin(t)]);}clipIn(s,[roofR],hut,[op]);
  clipIn(s,[hatch(hut,RR(R,2.4,2.8),45)],hut,[op]);
  var deck=[[cx-112,dy],[cx+100,dy],[cx+114,dy+14],[cx-98,dy+14]];LY(s,sol,deck,0);s.push(rows(cx-108,cx+106,dy+2.5,dy+12,2.3));
  for(var e=0;e<5;e++)s.push(circle(cx+102+e*2.6,dy+2+e*2.6,1.3));
  [[cx-80,dy+14],[cx-10,dy+14],[cx+70,dy+14]].forEach(function(p){s.push([[p[0],p[1]],[p[0]+2,p[1]+5]]);});
  var wy=RR(R,108,118);bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5.5,6.5),1.2));
  var pk=[[4,wy]],x=4;while(x<296){var w=RR(R,30,50),h=RR(R,40,80);pk.push([x+w*0.15,wy-h*0.85],[x+w*0.35,wy-h],[x+w*0.6,wy-h*0.9],[x+w*0.8,wy-h*0.3]);x+=w;}pk.push([296,wy-10],[296,wy]);pk=pk.map(function(p){return [Math.min(296,p[0]),p[1]];});
  bg.push(pk);H(bg,pk,RR(R,3,3.6),RR(R,60,75));for(var b=0;b<RI(R,3,5);b++){var bx=RR(R,10,290);bg.push(curve([[bx,wy],[bx+3,wy-18],[bx+10,wy-30]],4));}
  return fin2(s,R,bg,sol,wy-3);});

S('Space capsule after splashdown',['Back from Orbit','Three Chutes on the Swell','Scorched and Floating','Recovery Zone','Home by Sea'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,110,140)+(d>0?0:40),wy=RR(R,138,144);
  var cap=[[cx-42,wy],[cx-16,wy-66],[cx+16,wy-66],[cx+42,wy]];
  var tun=RP(cx-9,wy-80,cx+9,wy-66);LY(s,sol,tun,0);s.push(EP(cx,wy-80,9,2.4));
  var w1=RP(cx-6,wy-50,cx+6,wy-40);LY(s,sol,w1,0.9,0);
  LY(s,sol,cap,0);var rib=[],dd=1;for(var i=0;i<=9;i++){var t=i/9,a=lerp([cx-42,wy],[cx+42,wy],t),b=lerp([cx-16,wy-66],[cx+16,wy-66],t);rib.push(dd>0?a:b,dd>0?b:a);dd=-dd;}clipIn(s,[rib],cap);sideShade(s,cap,0.3,1.8,70,d<0);
  var col=EP(cx,wy+2,58,10);LY(s,sol,col,0);s.push(EP(cx,wy+2,46,6));H(s,arc(cx,wy+2,58,10,0,PI).concat(arc(cx,wy+2,46,6,PI,0)),1.6,0);
  for(var c=0;c<3;c++){var px=cx+d*(92+c*46),pw=RR(R,22,28),pc=[[px-pw,wy+4]].concat(arc(px,wy+4,pw,RR(R,18,24),PI,TAU).slice(1));LY(s,sol,pc,0);
    var pr=pc[Math.floor(pc.length/2)][1],g=[];for(var k=1;k<6;k++){var bxk=px-pw+k*pw/3;g.push(quad([px,pr],[bxk+(bxk-px)*0.3,(pr+wy+4)/2],[bxk,wy+4],8));}clipIn(s,[serp(g)],pc);if(c%2===0)clipIn(s,[hatch(pc,1.8,30)],RP(px-pw,pr,px-pw/3,wy+4));
    s.push([[cx+d*30,wy-30],[px-d*pw*0.6,wy+3]]);}
  if(true){var sx=d>0?RR(R,14,30):RR(R,270,286),sh=[[sx-12,wy-46],[sx+12,wy-46],[sx+9,wy-42],[sx-10,wy-42]];bg.push(sh);bg.push(RP(sx-4,wy-52,sx+3,wy-46));}
  bg.push([[4,wy-44],[296,wy-44]]);bg.push(waterS(R,4,296,wy-40,195,RR(R,5,6),1.3));
  return fin2(s,R,bg,sol,wy-45);});

S('Logging truck',['Heading for the Mill','Load of Douglas Fir','Chains and Stakes','Mountain Haul','Dawn on the Logging Road'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),gy=RR(R,166,172),c0=d>0?RR(R,206,214):RR(R,86,94),L=d>0?c0-RR(R,170,182):c0+RR(R,170,182),cx0=Math.min(c0,c0+d*76),cx1=Math.max(c0,c0+d*76);
  var ex=c0+d*12;s.push([[ex,gy-48],[ex,gy-102]]);LY(s,sol,RP(ex-2.5,gy-102,ex+2.5,gy-70),1,90);
  var wins=[[c0+d*8,gy-80],[c0+d*30,gy-80],[c0+d*30,gy-60],[c0+d*4,gy-60]];LY(s,sol,wins,1.6,d*60);
  var cab=[[c0,gy-24],[c0,gy-86],[c0+d*34,gy-86],[c0+d*38,gy-56],[c0+d*72,gy-52],[c0+d*76,gy-24]];LY(s,sol,cab,0);s.push(zz(Math.min(c0+d*68,c0+d*76),Math.max(c0+d*68,c0+d*76),gy-48,gy-28,2.2));s.push([[c0+d*38,gy-56],[c0+d*38,gy-24]]);
  [c0+d*58,c0+d*10,c0-d*14].forEach(function(wx){tyre(s,sol,wx,gy-11,11,2);});
  var tx=[L,c0-d*4].sort(function(a,b){return a-b;});
  [tx[0]+30,tx[0]+54,tx[1]-40].forEach(function(wx){tyre(s,sol,wx,gy-11,11,2);});
  var bed=RP(tx[0],gy-28,tx[1],gy-22);LY(s,sol,bed,1,0);
  var nl=RI(R,3,4),lr=RR(R,9,11),endX=d>0?tx[0]+4:tx[1]-4,cnt=0;
  for(var row=0;row<nl;row++){var nInRow=nl-row+ (row===0?1:0);for(var j=0;j<nInRow;j++){var ly=gy-28-lr-row*lr*1.75,off=(j-(nInRow-1)/2)*0;
      var y0=ly+ (j%2?0:0);}}
  var logs=[];for(var r2=0;r2<4;r2++){var y=gy-28-lr-r2*lr*1.7;logs.push(y);}
  logs.forEach(function(y,i){var body=RP(tx[0]+6,y-lr,tx[1]-12,y+lr);LY(s,sol,body,0);clipIn(s,[serp([wave(tx[0]+6,tx[1]-12,y-4,0.8,30,i),wave(tx[0]+6,tx[1]-12,y+4,0.8,26,i+1)])],body);logEnd(s,sol,endX,y,lr*0.5,lr);});
  [tx[0]+40,tx[1]-50].forEach(function(sx){s.push([[sx,gy-28],[sx,gy-28-lr*7.6]]);s.push(zz(sx-1.5,sx+1.5,gy-28-lr*7.4,gy-30,3));});
  var bg2=[];road(bg2,R,gy);for(var p=0;p<RI(R,3,5);p++)conifer(bg2,RR(R,10,290),gy-2,RR(R,24,40),RR(R,8,12));hills(bg2,R,gy-4,RR(R,20,34),4);
  return fin2(s,R,bg2,sol,gy-3);});

S('Airport control tower',['Cleared for Takeoff','Glass Cab at Dusk','Watching the Runway','Wind Calm, Ceiling Clear','Tower to All Stations'],function(R){
  var s=[],sol=[],bg=[],tc=RR(R,120,180),gy=RR(R,150,158),cb=RR(R,70,78),ct=cb-RR(R,28,32);
  s.push([[tc,ct-8],[tc,10]]);s.push([[tc-6,22],[tc+6,22]]);s.push(EP(tc+8,16,5,3));s.push([[tc,18],[tc+8,16]]);
  var roof=[[tc-34,ct],[tc+34,ct],[tc+24,ct-8],[tc-24,ct-8]];LY(s,sol,roof,1.4,0);
  var cab=[[tc-26,cb],[tc-36,ct],[tc+36,ct],[tc+26,cb]];LY(s,sol,cab,0);var mu=[],dd=1;for(var i=0;i<=10;i++){var t=i/10,a=lerp([tc-26,cb],[tc+26,cb],t),b=lerp([tc-36,ct],[tc+36,ct],t);mu.push(dd>0?a:b,dd>0?b:a);dd=-dd;}clipIn(s,[mu],cab);
  var gal=RP(tc-30,cb,tc+30,cb+6);LY(s,sol,gal,1.2,0);
  var sh=[[tc-12,cb+6],[tc+12,cb+6],[tc+16,gy-24],[tc-16,gy-24]];LY(s,sol,sh,0);sideShade(s,sh,0.35,1.8,90,R()<0.5);
  for(var y=cb+16;y<gy-28;y+=RR(R,12,16))s.push([[tc-12-(y-cb)*0.05,y],[tc+12+(y-cb)*0.05,y]]);
  var tw=RR(R,120,150),tl=tc<150?tc-20:tc+20-tw,term=RP(tl,gy-26,tl+tw,gy);LY(s,sol,term,0);s.push([[tl,gy-20],[tl+tw,gy-20]]);
  s.push(zz(tl+6,tl+tw-6,gy-17,gy-4,6));
  var px=tc<150?RR(R,200,250):RR(R,50,100),pl=[[px-36,gy+16],[px-30,gy+12],[px+28,gy+12],[px+38,gy+16],[px+28,gy+19],[px-30,gy+19]];LY(s,sol,pl,0);var fin=[[px-30,gy+12],[px-36,gy-2],[px-28,gy-2],[px-20,gy+12]];LY(s,sol,fin,1,0);
  var wg=[[px-4,gy+16],[px+20,gy+26],[px+26,gy+26],[px+10,gy+16]];LY(s,sol,wg,0);s.push([[px+8,gy+19],[px+8,gy+24]]);s.push([[px-20,gy+19],[px-20,gy+24]]);
  for(var w=px-24;w<px+24;w+=6)s.push([[w,gy+14],[w+3,gy+14]]);
  bg.push([[4,gy],[296,gy]]);var rw=[];var vx=RR(R,120,180),rr=[];for(var k=0;k<4;k++){var yy=gy+6+k*k*4;rr.push([[4,yy],[296,yy]]);}A(bg,rr);bg.push([[vx-10,gy],[20,196]]);bg.push([[vx+10,gy],[280,196]]);
  var cd=[];for(var q=0;q<6;q++){var t1=0.15+q*0.14,t2=t1+0.06;cd.push([[lerp([vx,gy],[150,196],t1)[0],gy+(196-gy)*t1],[lerp([vx,gy],[150,196],t2)[0],gy+(196-gy)*t2]]);}A(bg,cd);
  hills(bg,R,gy-1,RR(R,10,16),5);return fin2(s,R,bg,sol,gy-2);});

S('Pontoon bridge',['Boats Holding the Road','Temporary Crossing','Planks Over the Current','A Bridge That Floats','Ferry No Longer'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),wy=RR(R,92,100),A0=d>0?[RR(R,10,30),RR(R,176,184)]:[RR(R,270,290),RR(R,176,184)],B0=d>0?[RR(R,262,286),wy+6]:[RR(R,14,38),wy+6];
  var n=RI(R,7,8),pts=[];for(var i=0;i<=n;i++){var t=i/n,tt=1-Math.pow(1-t,1.5);pts.push([A0[0]+(B0[0]-A0[0])*tt,A0[1]+(B0[1]-A0[1])*tt,1-0.7*tt]);}
  for(var j=0;j<n;j++){var p=lerp(pts[j],pts[j+1],0.5),sc=(pts[j][2]+pts[j+1][2])/2,hw=20*sc,hh=8*sc,hull=[[p[0]-hw,p[1]+2*sc]].concat(arc(p[0],p[1]+2*sc,hw,hh,0,PI).reverse()).concat([[p[0]+hw,p[1]+2*sc]]);
    hull=[[p[0]-hw-2*sc,p[1]+2*sc]].concat(quad([p[0]-hw-2*sc,p[1]+2*sc],[p[0]-hw,p[1]+hh*1.6],[p[0],p[1]+hh*1.4],8)).concat(quad([p[0],p[1]+hh*1.4],[p[0]+hw,p[1]+hh*1.6],[p[0]+hw+2*sc,p[1]+2*sc],8).slice(1));
    LY(s,sol,hull,Math.max(1.1,1.8*sc),0);}
  var top=[],bot=[];pts.forEach(function(p){top.push([p[0],p[1]-6*p[2]]);bot.push([p[0],p[1]+2*p[2]]);});var deck=top.concat(bot.slice().reverse());
  var pl=[],dd=1;for(var k=0;k<pts.length-1;k++)for(var m=0;m<4;m++){var t2=m/4,a=lerp(top[k],top[k+1],t2),b=lerp(bot[k],bot[k+1],t2);pl.push(dd>0?a:b,dd>0?b:a);dd=-dd;}
  var posts=[];pts.forEach(function(p){posts.push([[p[0],p[1]-6*p[2]],[p[0],p[1]-22*p[2]]]);});A(s,posts);s.push(pts.map(function(p){return [p[0],p[1]-22*p[2]];}));s.push(pts.map(function(p){return [p[0],p[1]-14*p[2]];}));
  LY(s,sol,deck,0);clipIn(s,[pl],deck);
  var nb=d>0?[[4,196],[4,150],[40,160],[70,186],[80,196]]:[[296,196],[296,150],[260,160],[230,186],[220,196]];LY(s,sol,nb,RR(R,2.4,2.8),RR(R,30,50));s.push(tufts(d>0?6:224,d>0?76:294,d>0?160:160,4,R));
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5.5,6.5),1.1));for(var t3=0;t3<RI(R,5,7);t3++){var tx=RR(R,10,290);if(R()<0.5)conifer(bg,tx,wy-1,RR(R,14,22),RR(R,5,8));else{var c=scallop(tx,wy-12,RR(R,10,14),RR(R,9,12),8,0.12);bg.push(c);bg.push([[tx,wy],[tx,wy-4]]);}}
  hills(bg,R,wy-2,RR(R,14,24),5);return fin2(s,R,bg,sol,wy-3);});

S('Swingboat ride',['Higher, Higher','Fairground Gondolas','Pull the Rope','Painted Boats in the Air','Summer Fair, Late'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,176,182),ty=RR(R,34,40),hw=RR(R,92,104);
  var val=[[cx-hw-8,ty-6],[cx+hw+8,ty-6],[cx+hw+8,ty+4]];var sc=[];for(var x=cx+hw+8;x>cx-hw-8;x-=8)A(sc,arc(x-4,ty+4,4,4,0,PI));val=val.concat(sc).concat([[cx-hw-8,ty+4]]);LY(s,sol,val,0);
  var cnp=[[cx-hw-10,ty-6],[cx,ty-30],[cx+hw+10,ty-6]];LY(s,sol,cnp,0);var str=[],dd=1;for(var i=1;i<12;i++){var t=i/12,b=[cx-hw-10+(2*hw+20)*t,ty-6];str.push(dd>0?b:[cx,ty-30],dd>0?[cx,ty-30]:b);dd=-dd;}s.push(str);
  clipIn(s,hatch(cnp,1.8,70),blob([[cx-hw-10,ty-6],[cx-hw*0.5,ty-20],[cx,ty-30],[cx,ty-6]],2));
  for(var x2=cx-hw-4;x2<cx+hw+4;x2+=16)H(s,RP(x2,ty-6,x2+8,ty+4),1.4,90);
  var ang=[RR(R,0.35,0.55),-RR(R,0.15,0.3)];[cx-hw*0.45,cx+hw*0.45].forEach(function(px,bi){var a=ang[bi],L=RR(R,96,104),c=Math.cos(a),sn=Math.sin(a);
    function P(u,v){return [px+u*c-v*sn,ty+4+u*sn+v*c];}
    s.push([P(-12,0),P(-16,L-14)]);s.push([P(12,0),P(16,L-14)]);
    var hull=[P(-34,L-24),P(-26,L-14),P(26,L-14),P(34,L-24),P(30,L-4),P(20,L+6),P(-20,L+6),P(-30,L-4)];LY(s,sol,hull,0);
    s.push([P(-30,L-4),P(30,L-4)]);clipIn(s,hatch(hull,RR(R,1.4,1.7),a*180/PI+90),blob([P(-30,L-4),P(30,L-4),P(20,L+6),P(-20,L+6)],2));
    for(var k=0;k<3;k++)s.push(EP(P(-12+k*12,L-9)[0],P(-12+k*12,L-9)[1],3,2));
    s.push(curve([P(-6,0),P(-30,L*0.5),P(-24,L-24)],5));s.push(curve([P(6,0),P(30,L*0.5),P(24,L-24)],5));});
  var beam=RP(cx-hw-4,ty+4,cx+hw+4,ty+10);LY(s,sol,beam,1.2,0);
  [-1,1].forEach(function(e){var x=cx+e*hw;s.push([[x,ty+10],[x-e*0,gy]]);var lg1=limb(s,sol,[[x,ty+10],[x+e*30,gy]],3,4,1.6,90);var lg2=limb(s,sol,[[x,ty+10],[x-e*22,gy]],3,4,0);s.push([[x+e*20,gy-40],[x-e*14,gy-40]]);});
  s.push(flagLine([cx+hw+4,ty+6],[296,ty+40],12,RI(R,6,8),5));s.push(flagLine([cx-hw-4,ty+6],[4,ty+40],12,RI(R,6,8),5));
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));hills(bg,R,gy-2,RR(R,12,20),5);return fin2(s,R,bg,sol,gy-3);});

S('Bathing machines on the shore',['Wheeled Into the Sea','Striped Changing Huts','Modesty, 1890','Low Tide Morning','Steps Down to the Water'],function(R){
  var s=[],sol=[],bg=[],hz=RR(R,92,98),sl=hz+RR(R,24,30);
  var n=3,xs=[RR(R,30,60),RR(R,120,160),RR(R,220,250)],ys=[RR(R,168,178),RR(R,150,158),RR(R,176,186)],sc=[1,0.78,1.05];
  var order=[0,1,2].sort(function(a,b){return ys[b]-ys[a];});
  order.forEach(function(i){var x=xs[i],b=ys[i],k=sc[i],w=34*k,h=42*k,x0=x-w/2,x1=x+w/2,top=b-14*k-h;
    spokeW(s,sol,x0+7*k,b-8*k,8*k,8);spokeW(s,sol,x1-7*k,b-8*k,8*k,8);
    var st=[[x+w/2+2,b-14*k],[x+w/2+10*k,b],[x+w/2+6*k,b],[x+w/2-1,b-12*k]];s.push(st);s.push([[x+w/2+4*k,b-8*k],[x+w/2+7*k,b-8*k]]);
    var roof=[[x0-3,top],[x,top-14*k],[x1+3,top]];LY(s,sol,roof,1.4*k+0.4,R()<0.5?60:-60);
    var dr=RP(x-6*k,top+10*k,x+6*k,b-14*k);LY(s,sol,dr,0);s.push(circle(x+3*k,top+26*k,1));
    var hut=RP(x0,top,x1,b-14*k);LY(s,sol,hut,0);var stp=[],dd=1;for(var sx=x0+6*k;sx<x1;sx+=6*k){stp.push([sx,dd>0?top:b-14*k],[sx,dd>0?b-14*k:top]);dd=-dd;}clipIn(s,[stp],hut,[dr]);
    for(var sx2=x0;sx2<x1-0.1;sx2+=12*k)clipIn(s,hatch(RP(sx2,top,Math.min(x1,sx2+6*k),b-14*k),1.5,90),hut,[dr]);
    s.push([[x0,b-14*k],[x0+7*k,b-8*k]]);s.push([[x1,b-14*k],[x1-7*k,b-8*k]]);});
  bg.push([[4,hz],[296,hz]]);bg.push(waterS(R,4,296,hz+4,sl-4,RR(R,5,6),1.1));bg.push(wave(4,296,sl,1.6,16,R()*6));sandFlat(bg,R,sl+3);
  return fin2(s,R,bg,sol,hz-1);});

// ---- batch 20 chunk B: kitchen, food, objects, instruments, tools ----
S('Espresso machine',['First Pull of the Day','Brass Dome, Two Levers','Crema','Café Counter, 7 AM','Pressure and Steam'],function(R){
  var s=[],sol=[],cx=RR(R,135,165),ty=RR(R,166,172),d=sgn(R);
  [cx-24,cx+24].forEach(function(gx,i){var cy=ty-12,cup=[[gx-9,cy-16],[gx+9,cy-16],[gx+7,cy],[gx-7,cy]];LY(s,sol,cup,0);s.push(arc(gx+9,cy-9,4,5,-PI/2,PI/2));s.push(EP(gx,ty-4,15,3).concat([[gx+15,ty-4]]));
    var pf=[[gx-10,ty-60],[gx+10,ty-60],[gx+8,ty-50],[gx-8,ty-50]];LY(s,sol,pf,1.2,90);var hd=limb(s,sol,[[gx+(i?8:-8),ty-56],[gx+(i?30:-30),ty-50]],2.2,2.6,0);
    s.push([[gx-2,ty-50],[gx-2,ty-36]]);s.push([[gx+2,ty-50],[gx+2,ty-36]]);
    var gh=RP(gx-12,ty-74,gx+12,ty-60);LY(s,sol,gh,0);s.push(zz(gx-10,gx+10,ty-73,ty-61,4));
    var lv=limb(s,sol,[[gx,ty-74],[gx+(i?6:-6),ty-120],[gx+(i?10:-10),ty-150]],2.6,2,0);var kb=EP(gx+(i?10:-10),ty-154,4,6);LY(s,sol,kb,1,0);});
  var gx2=cx+d*48,ga=EP(gx2,ty-110,9,9);LY(s,sol,ga,0);for(var t=0;t<9;t++){var a=PI*0.8+t*PI*1.4/8;s.push([[gx2+6*Math.cos(a),ty-110+6*Math.sin(a)],[gx2+8.5*Math.cos(a),ty-110+8.5*Math.sin(a)]]);}s.push([[gx2,ty-110],[gx2+d*5,ty-114]]);
  var wnd=limb(s,sol,[[cx-d*44,ty-84],[cx-d*58,ty-70],[cx-d*60,ty-40]],1.6,1.4,0);
  var boil=[[cx-40,ty-74],[cx-40,ty-128]].concat(arc(cx,ty-128,40,26,PI,TAU).slice(1)).concat([[cx+40,ty-74]]);LY(s,sol,boil,0);s.push(EP(cx,ty-128,40,6));sideShade(s,boil,0.28,1.6,90,d<0);
  for(var b=0;b<3;b++)s.push([[cx-40,ty-84-b*14],[cx+40,ty-84-b*14]]);var fin=[[cx-3,ty-154],[cx,ty-166],[cx+3,ty-154]];LY(s,sol,fin,0);s.push(circle(cx,ty-152,3));
  var base=RP(cx-56,ty-74,cx+56,ty-20);LY(s,sol,base,0);s.push(rows(cx-52,cx+52,ty-70,ty-24,RR(R,5,6)));var tray=RP(cx-50,ty-20,cx+50,ty-16);LY(s,sol,tray,0);s.push(zz(cx-48,cx+48,ty-20,ty-16,3));
  return wallT(s,R,ty,sol);});

S('Strawberry shortcake',['June on a Plate','Cream and Crimson','Layer by Layer','Picked This Morning','Garden Party Cake'],function(R){
  var s=[],sol=[],cx=RR(R,135,165),ty=RR(R,168,174),rx=RR(R,58,64),top=ty-RR(R,84,90);
  var nb=RI(R,5,7);for(var i=0;i<nb;i++){var bx=cx-rx*0.75+i*(rx*1.5)/(nb-1)+RR(R,-3,3),by=top-6+RR(R,-3,3),P=blob([[bx,by-10],[bx+8,by-8],[bx+9,by],[bx,by+11],[bx-9,by],[bx-8,by-8]],4);
    var lf=leafStar(bx,by-10,5,R()*6);s.push(poly(lf));LY(s,sol,lf,0);LY(s,sol,P,0);clipIn(s,[hatch(P,1.6,45)],P);}
  var cr=[[cx-rx,top]];for(var x=cx-rx;x<cx+rx;x+=9)A(cr,arc(x+4.5,top,4.5,6,PI,TAU).slice(1));cr.push([cx+rx,top],[cx+rx,top+4]);cr=cr.concat(arc(cx,top+4,rx,8,0,PI).slice(1));LY(s,sol,cr,0);
  var layers=[top+4,top+28,top+38,top+64,top+72];
  var cake=[[cx-rx,top+4],[cx+rx,top+4],[cx+rx,ty-20]].concat(arc(cx,ty-20,rx,8,0,PI).slice(1));LY(s,sol,cake,0);
  [[top+28,top+38],[top+64,top+72]].forEach(function(L,li){s.push([[cx-rx,L[0]],[cx+rx,L[0]]]);s.push([[cx-rx,L[1]],[cx+rx,L[1]]]);
    for(var k=0;k<RI(R,4,6);k++){var hx=cx-rx+10+k*((2*rx-20)/5)+RR(R,-3,3),hh=[[hx-5,L[0]+1],[hx+5,L[0]+1],[hx,L[1]-1]];s.push(poly(hh));H(s,hh,1.2,90);}});
  [[top+6,top+28],[top+38,top+64],[top+72,ty-22]].forEach(function(L){var p=[],dd=1;for(var y=L[0]+3;y<L[1];y+=3.4){var w=[];for(var x=cx-rx+2;x<cx+rx-2;x+=3)w.push([x,y+(Math.round(x/3)%2?0.8:-0.8)]);if(dd<0)w.reverse();A(p,w);dd=-dd;}clipIn(s,[p],RP(cx+rx*0.35,L[0],cx+rx,L[1]));});
  var plate=EP(cx,ty-16,rx+18,9);LY(s,sol,plate,0);s.push(EP(cx,ty-16,rx+10,6));var stem=[[cx-8,ty-10],[cx+8,ty-10],[cx+12,ty-4],[cx-12,ty-4]];LY(s,sol,stem,1.4,90);var ft=EP(cx,ty-3,26,4);LY(s,sol,ft,0);
  var sx=cx+d0(R)*RR(R,92,110),sb=blob([[sx,ty-22],[sx+9,ty-18],[sx+10,ty-10],[sx,ty],[sx-10,ty-10],[sx-9,ty-18]],4);LY(s,sol,sb,1.6,45);var sl=leafStar(sx,ty-22,6,1);LY(s,sol,sl,0);
  return wallT(s,R,ty,sol);});
function d0(R){return R()<0.5?-1:1;}

S('Lasagna in a dish',['Sunday Oven','Seven Layers Deep','First Slice Out','Bubbling at the Edges','Family Table'],function(R){
  var s=[],sol=[],cx=RR(R,125,145),ty=RR(R,168,174),d=sgn(R);
  var px=cx+d*RR(R,96,108),pl=EP(px,ty-8,38,9);var sl=[[px-18,ty-14],[px+14,ty-18],[px+20,ty-36],[px-12,ty-32]];var slF=[[px-18,ty-14],[px+14,ty-18],[px+14,ty-34],[px-18,ty-30]];
  LY(s,sol,slF,0);for(var k=0;k<5;k++)s.push(wave(px-18,px+14,ty-28+k*3.2-k*0.8,0.8,8,k));var slt=[[px-18,ty-30],[px+14,ty-34],[px+20,ty-38],[px-12,ty-35]];LY(s,sol,slt,1.2,0);
  LY(s,sol,pl,0);s.push(EP(px,ty-8,28,6));
  var sp=[[px+6,ty-40],[px+40,ty-80]];var spb=[[px-6,ty-38],[px+18,ty-42],[px+14,ty-34],[px-10,ty-31]];
  var x0=cx-92,x1=cx+92,yt=ty-74,yf=ty-40,inset=14;
  var notch=d>0?[[x1-inset-44,yf],[x1-inset,yf],[x1-inset+4,yt+8],[x1-inset-40,yt+8]]:[[x0+inset,yf],[x0+inset+44,yf],[x0+inset+40,yt+8],[x0+inset-4,yt+8]];
  var nf=d>0?RP(x1-inset-44,yf,x1-inset,ty-22):RP(x0+inset,yf,x0+inset+44,ty-22);
  var lay=[];for(var j=0;j<6;j++){var w=wave(nf[0][0],nf[1][0],yf+2.5+j*3,0.9,7,j);if(j%2)w.reverse();A(lay,w);}LY(s,sol,nf,0);s.push(lay);LY(s,sol,notch,0);H(s,notch,2.4,0);
  var top=[[x0+6,yt],[x1-6,yt],[x1,yf],[x0,yf]];var bub=[];for(var b=0;b<RI(R,14,18);b++){var bx=RR(R,x0+18,x1-18),by=RR(R,yt+5,yf-5);if(pip([bx,by],notch))continue;var e=EP(bx,by,RR(R,3,6),RR(R,1.6,2.6));bub.push(e);s.push(poly(e));}
  clipIn(s,[serp((function(){var r=[];for(var y=yt+3;y<yf;y+=3.2)r.push(wave(x0-6,x1+6,y,0.7,9,y));return r;})())],top,bub.concat([notch]));sol.push(top);s.push(poly(top));s.push(sp);LY(s,sol,spb,1.2,0);
  var rim=[[x0-6,yt-4],[x1+6,yt-4],[x1+10,yf+4],[x0-10,yf+4]];s.push(poly(rim));var dish=[[x0-10,yf+4],[x1+10,yf+4],[x1+4,ty-14],[x0-4,ty-14]];LY(s,sol,dish,0);sideShade(s,dish,1,2.2,0,false);
  [[x0-10,-1],[x1+10,1]].forEach(function(h){var hx=h[0],P=[[hx,yf-2],[hx+h[1]*14,yf],[hx+h[1]*14,yf+8],[hx,yf+8]];LY(s,sol,P,1.4,0);});
  return wallT(s,R,ty,sol);});

S('Grapefruit halves',['Breakfast Pink','Sectioned with Care','Bitter and Bright','Morning Citrus','Two Halves, One Spoon'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,140,160),d=sgn(R);
  function half(hx,hy,rx,ry){var sp=[];var n=RI(R,10,12);for(var i=0;i<n;i++){var a=i/n*TAU+0.1,a2=(i+1)/n*TAU+0.1;var p=[[hx+3*Math.cos(a+0.15),hy+3*Math.sin(a+0.15)*ry/rx],[hx+(rx-5)*Math.cos(a+0.08),hy+(ry-4)*Math.sin(a+0.08)],[hx+(rx-5)*Math.cos(a2-0.08),hy+(ry-4)*Math.sin(a2-0.08)],[hx+3*Math.cos(a2-0.15),hy+3*Math.sin(a2-0.15)*ry/rx]];sp.push(p);}
    sp.forEach(function(p,i){s.push(poly(p));if(i%3===0)H(s,p,1.6,a2deg(p));});s.push(circle(hx,hy,2.5));var rim=EP(hx,hy,rx,ry);LY(s,sol,rim,0);s.push(EP(hx,hy,rx-3,ry-2.4));
    var side=[[hx-rx,hy]].concat(arc(hx,hy,rx,ry*1.9,PI,0).slice(1).reverse().reverse());side=[[hx-rx,hy]].concat(arc(hx,hy,rx,ry+12,PI,2*PI).map(function(p){return [p[0],2*hy-p[1]];}).slice(1));LY(s,sol,side,1.8,70);}
  function a2deg(p){return Math.atan2(p[2][1]-p[0][1],p[2][0]-p[0][0])*180/PI+90;}
  half(cx-d*48,ty-34,40,22);half(cx+d*40,ty-44,36,20);
  var wx=cx+d*104,wf=EP(wx,ty-26,26,26);LY(s,sol,wf,0);shadeE(s,wx,ty-26,26,26,1.8,60,-d,0.4);for(var k=0;k<14;k++){var a=R()*TAU,r=RR(R,6,20);s.push(circle(wx+r*Math.cos(a),ty-26+r*Math.sin(a),0.7));}s.push([[wx,ty-52],[wx+2,ty-56]]);
  var spx=cx-d*110,spn=[[spx,ty-6],[spx+d*30,ty-30]];s.push(spn);var bowl=EP(spx+d*36,ty-34,7,10);LY(s,sol,rotateAbout(bowl,spx+d*36,ty-34,d*0.6),0);
  var plate=EP(cx-d*48,ty-22,52,12);LY(s,sol,plate,0);s.push(EP(cx-d*48,ty-22,42,8));
  return wallT(s,R,ty,sol);});

S('Popsicles on a tray',['Melting by Noon','Three Flavours of July','Sticky Fingers','Frozen Stripes','Back Porch Treat'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,140,160),n=RI(R,4,5);
  var jw=RR(R,40,46),jx=cx+RR(R,-50,-30);
  var pops=[];for(var i=0;i<n;i++){var a=(i-(n-1)/2)*0.34+RR(R,-0.05,0.05),bx=jx+(i-(n-1)/2)*7,by=ty-70;pops.push([bx,by,a]);}
  pops.forEach(function(p,i){var bx=p[0],by=p[1],a=p[2],L=56,W=11;function T(u,v){return [bx+u*Math.cos(a)-(-v)*Math.sin(a),by+u*Math.sin(a)+(-v)*Math.cos(a)];}
    var body=[T(-W,0)].concat([T(-W,L-W)]).concat(arc(0,0,W,W,PI,TAU).slice(1).map(function(q){return T(q[0],L-W-q[1]);})).concat([T(W,0)]);
    LY(s,sol,body,0);var bands=RI(R,2,3);for(var b=1;b<=bands;b++)s.push([T(-W,L*b/(bands+1)),T(W,L*b/(bands+1))]);
    clipIn(s,hatch(body,RR(R,1.5,1.9),a*180/PI+(i%2?45:-45)),blob([T(-W,0),T(W,0),T(W,L/(bands+1)),T(-W,L/(bands+1))],2));var st=[T(-2.5,0),T(-2.5,-24),T(2.5,-24),T(2.5,0)];s.push(st);});
  var jar=[[jx-jw/2,ty-66],[jx-jw/2,ty-4],[jx+jw/2,ty-4],[jx+jw/2,ty-66]];LY(s,sol,jar,0);s.push(EP(jx,ty-66,jw/2,4));
  for(var c=0;c<RI(R,4,6);c++){var ix=jx+RR(R,-jw/2+8,jw/2-8),iy=RR(R,ty-50,ty-12),cube=rotateAbout(RP(ix-6,iy-6,ix+6,iy+6),ix,iy,R());behind(s,[poly(cube)],sol.slice(0,-1).concat([]));}
  var tx=cx+RR(R,30,50),tray=[[tx-50,ty-6],[tx+70,ty-6],[tx+80,ty],[tx-60,ty]];LY(s,sol,tray,1.4,0);
  for(var k=0;k<2;k++){var lx=tx-30+k*48,ly=ty-14,P=rrect(lx-22,ly-8,lx+22,ly+6,6);LY(s,sol,P,0);s.push([[lx-6,ly-8],[lx-6,ly+6]]);s.push([[lx+8,ly-8],[lx+8,ly+6]]);H(s,RP(lx+8,ly-7,lx+21,ly+5),1.5,k?45:-45);s.push(RP(lx+22,ly-3,lx+40,ly+1));
    s.push(curve([[lx-14,ly+6],[lx-16,ly+10],[lx-12,ly+12]],3));}
  return wallT(s,R,ty,sol);});

S('Milkshake with a straw',['Soda Fountain Classic','Two Straws Tall','Vanilla, Extra Thick','Cherry on the Swirl','Counter Seat Three'],function(R){
  var s=[],sol=[],cx=RR(R,135,160),ty=RR(R,168,174),d=sgn(R),rt=ty-RR(R,112,118);
  var ch=EP(cx+3,rt-50,6,6);LY(s,sol,ch,1.2,60);s.push(curve([[cx+3,rt-56],[cx+6,rt-66],[cx+12,rt-70]],4));
  var st=tube([[cx-d*6,rt+20],[cx+d*14,rt-60],[cx+d*30,rt-76]],function(){return 3;});LY(s,sol,st.P,0);clipIn(s,hatch(st.P,3.4,d*30),st.P);
  var tiers=[[38,rt-4],[30,rt-20],[20,rt-34]];tiers.forEach(function(t,i){var w=t[0],y=t[1],P=[[cx-w,y]];for(var x=cx-w;x<cx+w;x+=8)A(P,arc(x+4,y,4,4+i,PI,TAU).slice(1));P=P.concat(arc(cx,y,w,5,0,PI).slice(1));LY(s,sol,P,0);s.push(curve([[cx-w*0.7,y-3],[cx,y-6],[cx+w*0.7,y-3]],4));});
  var dr=[[cx-30,rt+1],[cx-30,rt+14]];s.push(dr.concat(arc(cx-30,rt+14,2,2,PI,TAU).slice(1)).concat([[cx-28,rt+1]]));
  var glass=[[cx-36,rt]].concat(cubic([cx-36,rt],[cx-30,rt+50],[cx-12,rt+70],[cx-8,rt+80],10)).concat([[cx-6,ty-14],[cx+6,ty-14]]).concat(cubic([cx+8,rt+80],[cx+12,rt+70],[cx+30,rt+50],[cx+36,rt],10));
  glass=[[cx-36,rt]].concat(cubic([cx-36,rt],[cx-30,rt+50],[cx-12,rt+70],[cx-8,rt+80],10).slice(1)).concat([[cx-6,ty-14],[cx+6,ty-14]]).concat(cubic([cx+8,rt+80],[cx+12,rt+70],[cx+30,rt+50],[cx+36,rt],10));
  LY(s,sol,glass,0);s.push(EP(cx,rt,36,5));var fl=[],dd=1;for(var k=-3;k<=3;k++){var a=[cx+k*9,rt+4],b=[cx+k*2.2,rt+78];fl.push(dd>0?a:b,dd>0?b:a);dd=-dd;}clipIn(s,[fl],glass);sideShade(s,glass,0.22,1.4,80,d>0);
  var ft=EP(cx,ty-8,24,5);LY(s,sol,ft,0);s.push([[cx-6,ty-14],[cx-10,ty-8]]);s.push([[cx+6,ty-14],[cx+10,ty-8]]);
  var sx=cx-d*RR(R,60,76),spn=[[sx,ty-4],[sx-d*4,ty-90]];s.push(spn);LY(s,sol,EP(sx,ty-4,6,2.6),0);
  var nx=cx+d*RR(R,60,80),nap=[[nx-24,ty-2],[nx+20,ty-2],[nx+28,ty-10],[nx-16,ty-10]];LY(s,sol,nap,0);s.push(zz(nx-20,nx+22,ty-9,ty-3,4));
  return wallT(s,R,ty,sol);});

S('Soup tureen',['Ladle Through the Lid','Winter Supper','Blue Willow Afternoon','Steam Under China','For Eight at Table'],function(R){
  var s=[],sol=[],cx=RR(R,135,160),ty=RR(R,166,172),d=sgn(R),ry=ty-74,w=RR(R,58,64);
  var lh=limb(s,sol,[[cx+d*22,ry-12],[cx+d*48,ry-44],[cx+d*56,ry-58]],2.6,2.2,0);
  var kn=blob([[cx-6,ry-34],[cx,ry-42],[cx+6,ry-34],[cx+3,ry-28],[cx-3,ry-28]],3);LY(s,sol,kn,1,0);
  var lid=[[cx-w+4,ry]].concat(cubic([cx-w+4,ry],[cx-w+10,ry-26],[cx+w-10,ry-26],[cx+w-4,ry],16).slice(1));LY(s,sol,lid,0);s.push(curve([[cx-w+18,ry-10],[cx,ry-18],[cx+w-18,ry-10]],5));s.push(EP(cx,ry,w-4,5));
  [-1,1].forEach(function(e){var hx=cx+e*w,P=[[hx-e*4,ry+8],[hx+e*10,ry+4],[hx+e*14,ry+14],[hx+e*8,ry+22],[hx-e*4,ry+20]];var Hh=EP(hx+e*6,ry+13,4,3);LY(s,sol,Hh,0);LY(s,sol,P,0);});
  var body=[[cx-w,ry+4]].concat(cubic([cx-w,ry+4],[cx-w,ry+48],[cx-w*0.5,ry+58],[cx-22,ry+60],12).slice(1)).concat([[cx-16,ty-14],[cx+16,ty-14]]).concat(cubic([cx+22,ry+60],[cx+w*0.5,ry+58],[cx+w,ry+48],[cx+w,ry+4],12));
  LY(s,sol,body,0);s.push(wave(cx-w+2,cx+w-2,ry+16,1.6,12));s.push(wave(cx-w+3,cx+w-3,ry+21,1.6,12,PI));
  var fl=[];for(var k=0;k<5;k++){var fx=cx-w*0.6+k*w*0.3,f=leafStar(fx,ry+36,4,k);fl.push(poly(f));}A(s,fl);sideShade(s,body,0.3,1.6,80,d<0);
  var foot=[[cx-24,ty-14],[cx+24,ty-14],[cx+28,ty-8],[cx-28,ty-8]];LY(s,sol,foot,1.6,90);
  var plat=EP(cx,ty-6,w+30,9);LY(s,sol,plat,0);s.push(EP(cx,ty-6,w+20,6));
  var bx=cx-d*(w+54),bowl=[[bx-22,ty-24]].concat(arc(bx,ty-24,22,16,PI,0).reverse()).concat([[bx+22,ty-24]]);LY(s,sol,bowl,0);s.push(EP(bx,ty-24,22,4));s.push(wave(bx-20,bx+20,ty-16,1,10));
  return wallT(s,R,ty,sol);});

S('Butternut squash',['Autumn Bell','Halved for Roasting','Seeds and Strings','Harvest Board','Orange Inside'],function(R){
  var s=[],sol=[],ty=RR(R,168,174),cx=RR(R,140,160),d=sgn(R);
  function squash(p0,p1,cut){var sp=[];for(var i=0;i<=30;i++)sp.push(lerp(p0,p1,i/30));var t=tube(sp,function(u){var b=u<0.45?9+u*6:11.7+11*Math.sin(Math.min(1,(u-0.45)/0.4)*PI*0.5);return b*Math.sqrt(Math.max(0.02,1-Math.pow(u,14)))*(u<0.03?0.85:1);});return t;}
  var a0=[cx-d*90,ty-34],a1=[cx+d*10,ty-20];var t1=squash(a0,a1);var st=tube([lerp(a0,a1,-0.08),a0],function(){return 3;});LY(s,sol,st.P,1,0);LY(s,sol,t1.P,0);
  clipIn(s,hatch(t1.P,RR(R,1.8,2.2),70),t1.P.filter(function(p,i){return i>=t1.P.length/2;}).concat([a0]));for(var r=-1;r<=1;r++)s.push(curve(t1.L.map(function(p,i){return lerp(p,t1.R[i],0.5+r*0.28);}).slice(14),4).filter(function(p,i){return i%4===0;}));
  var b0=[cx+d*10,ty-46],b1=[cx+d*110,ty-62],t2=squash(b0,b1);var cav=EP(lerp(b0,b1,0.78)[0],lerp(b0,b1,0.78)[1],16,9);
  var sds=[];for(var k=0;k<9;k++){var c=lerp(b0,b1,0.7+0.15*(k/8)),sx=c[0]+RR(R,-8,8),sy=c[1]+RR(R,-4,4);var sd=rotateAbout(EP(sx,sy,2.6,1.4),sx,sy,R()*3);sds.push(sd);s.push(poly(sd));}
  behind(s,[spiral(cav[0][0]-16,cav[0][1],1,8,2)].concat(hatch(cav,1.4,0)),sds);sol.push(cav);s.push(poly(cav));LY(s,sol,t2.P,0);s.push(t2.R.map(function(p,i){return lerp(p,t2.L[i],0.1);}));s.push(t2.L.map(function(p,i){return lerp(p,t2.R[i],0.1);}));
  var kx=cx-d*30,kn=[[kx,ty-8],[kx+d*70,ty-12],[kx+d*74,ty-8],[kx+d*4,ty-4]];LY(s,sol,kn,0);var kh=RP(Math.min(kx,kx-d*36),ty-9,Math.max(kx,kx-d*36),ty-3);LY(s,sol,kh,1.2,0);
  var bd=[[cx-120,ty-10],[cx+124,ty-10],[cx+136,ty+2],[cx-108,ty+2]];LY(s,sol,bd,0);s.push(rows(cx-114,cx+128,ty-7,ty,3));
  return wallT(s,R,ty+2,sol);});

S('Alarm clock with bells',['Six Fifteen','Ring Loud, Ring Twice','Before the Rooster','Wind Me at Night','Twin Bells'],function(R){
  var s=[],sol=[],cx=RR(R,135,165),ty=RR(R,168,174),cy=ty-62,r=RR(R,40,44),d=sgn(R);
  var hh=RR(R,0,11),mm=RR(R,0,59);var ha=(hh/12+mm/720)*TAU-PI/2,ma=mm/60*TAU-PI/2;
  s.push([[cx,cy],[cx+r*0.48*Math.cos(ha),cy+r*0.48*Math.sin(ha)]]);s.push([[cx,cy],[cx+r*0.72*Math.cos(ma),cy+r*0.72*Math.sin(ma)]]);s.push(circle(cx,cy,2.4));
  for(var i=0;i<12;i++){var a=i/12*TAU,l=i%3?4:7;s.push([[cx+(r-8)*Math.cos(a),cy+(r-8)*Math.sin(a)],[cx+(r-8-l)*Math.cos(a),cy+(r-8-l)*Math.sin(a)]]);}
  s.push(spiral(cx,cy,r-6,r,2.2,0));var face=EP(cx,cy,r,r);LY(s,sol,face,0);
  [-1,1].forEach(function(e){var bx=cx+e*r*0.62,by=cy-r-6,bell=[[bx-16,by+4]].concat(arc(bx,by+4,16,16,PI,TAU).slice(1));bell=rotateAbout(bell,bx,by,e*0.35);LY(s,sol,bell,0);clipIn(s,hatch(bell,1.6,60),rotateAbout(RP(bx+2,by-14,bx+18,by+6),bx,by,e*0.35));s.push(circle(rotateAbout([[bx,by-12]],bx,by,e*0.35)[0][0],rotateAbout([[bx,by-12]],bx,by,e*0.35)[0][1],2.4));});
  s.push([[cx,cy-r],[cx,cy-r-20]]);var hm=EP(cx,cy-r-22,3,3);LY(s,sol,hm,1,0);
  var hnd=arc(cx,cy-r-4,14,14,PI*1.15,PI*1.85);s.push(hnd);
  [-1,1].forEach(function(e){var lg2=[[cx+e*r*0.6,cy+r*0.8],[cx+e*r*0.9,ty-2],[cx+e*r*0.9+e*6,ty-2]];var P=tube(lg2,function(){return 2;});LY(s,sol,P.P,0);});
  var key=limb(s,sol,[[cx+d*r,cy-6],[cx+d*(r+12),cy-6]],2,2,0);var kb=blob([[cx+d*(r+12),cy-14],[cx+d*(r+20),cy-10],[cx+d*(r+20),cy-2],[cx+d*(r+12),cy+2]],3);LY(s,sol,kb,1.2,90);
  var gl=[];for(var k=0;k<3;k++){var gx=cx-d*(r+30+k*14);gl.push(gx);}var cup=[[gl[1]-14,ty-30],[gl[1]+14,ty-30],[gl[1]+11,ty],[gl[1]-11,ty]];LY(s,sol,cup,0);s.push(EP(gl[1],ty-30,14,3));H(s,RP(gl[1]-12,ty-22,gl[1]+12,ty-2),2,0);
  return wallT(s,R,ty,sol);});

S('Top hat and cane',['Evening at the Opera','Silk and Silver','Left at the Door','Gentleman\'s Exit','Brushed for Sunday'],function(R){
  var s=[],sol=[],cx=RR(R,130,160),ty=RR(R,166,172),d=sgn(R),hw=RR(R,30,34),hh=RR(R,64,70),by=ty-14;
  var band=[[cx-hw,by-18],[cx+hw,by-18],[cx+hw+1,by-6],[cx-hw-1,by-6]];LY(s,sol,band,1.1,0);var bow=[[cx+d*hw*0.4,by-14],[cx+d*hw*0.4+d*10,by-20],[cx+d*hw*0.4+d*10,by-6]];LY(s,sol,bow,1,90);
  var cr=[[cx-hw,by-hh],[cx+hw,by-hh],[cx+hw+2,by-4],[cx-hw-2,by-4]];LY(s,sol,cr,0);s.push(EP(cx,by-hh,hw,6));clipIn(s,hatch(cr,RR(R,1.4,1.7),90),RP(d>0?cx-hw*0.55:cx-hw-2,by-hh,d>0?cx+hw+2:cx+hw*0.55,by-4));s.push([[cx-hw*0.7*d,by-hh+4],[cx-hw*0.7*d,by-22]]);
  var brim=[[cx-hw-24,by-10]].concat(cubic([cx-hw-24,by-10],[cx-hw-14,by+2],[cx+hw+14,by+2],[cx+hw+24,by-10],16).slice(1)).concat(cubic([cx+hw+24,by-10],[cx+hw+12,by+10],[cx-hw-12,by+10],[cx-hw-24,by-10],16).slice(1));LY(s,sol,brim,1.6,0);
  var cx2=cx+d*RR(R,80,96),cane=tube([[cx2-d*10,ty-2],[cx2+d*30,ty-140]],function(){return 2.6;});var hk=tube(arc(cx2+d*40,ty-140,10,10,d>0?PI:0,d>0?TAU:-PI).slice(0),function(){return 2.6;});LY(s,sol,hk.P,1.2,0);LY(s,sol,cane.P,0);
  var cl=RP(cx2+d*27-3,ty-128,cx2+d*27+3,ty-120);s.push(poly(cl));H(s,cl,1,0);var fe=EP(cx2-d*10,ty-3,3,2);LY(s,sol,fe,0.8,0);
  var gx=cx-d*RR(R,70,90),glv=blob([[gx-22,ty-2],[gx-18,ty-12],[gx,ty-14],[gx+10,ty-20],[gx+16,ty-18],[gx+20,ty-12],[gx+24,ty-8],[gx+20,ty-2]],3);LY(s,sol,glv,0);for(var f=0;f<3;f++)s.push([[gx+6+f*5,ty-14+f],[gx+10+f*5,ty-4]]);
  return wallT(s,R,ty,sol);});

S('Wellington boots by the door',['Rain Expected','Muddy from the Lane','Back from the Field','Left on the Mat','Puddle Season'],function(R){
  var s=[],sol=[],gy=RR(R,174,180),cx=RR(R,130,160),d=sgn(R);
  function boot(bx,b,sc,dir,g){var P=[[bx-12*sc,b-70*sc],[bx+12*sc,b-70*sc],[bx+13*sc,b-14*sc],[bx+dir*28*sc+(dir>0?0:0),b-12*sc],[bx+dir*32*sc,b-4*sc],[bx+dir*30*sc,b],[bx-dir*16*sc,b],[bx-dir*15*sc,b-14*sc]];if(dir<0)P=[[bx-12*sc,b-70*sc],[bx+12*sc,b-70*sc],[bx+15*sc,b-14*sc],[bx+16*sc,b],[bx-30*sc,b],[bx-32*sc,b-4*sc],[bx-28*sc,b-12*sc],[bx-13*sc,b-14*sc]];
    var top=EP(bx,b-70*sc,12*sc,3*sc);s.push(poly(top));LY(s,sol,P,0);s.push([[bx-12*sc,b-62*sc],[bx+12*sc,b-62*sc]]);s.push(zz(Math.min(bx-dir*16*sc,bx+dir*30*sc),Math.max(bx-dir*16*sc,bx+dir*30*sc),b-3*sc,b,2.5));sideShade(s,P,0.35,g,80,dir>0);
    s.push(curve([[bx-dir*14*sc,b-14*sc],[bx,b-18*sc],[bx+dir*24*sc,b-12*sc]],4));for(var m=0;m<RI(R,2,4);m++){var mx=bx+RR(R,-8,14)*sc*dir,my=b-RR(R,4,24)*sc;var mud=EP(mx,my,RR(R,2,4),RR(R,1,2));s.push(poly(mud));H(s,mud,0.8,0);}}
  boot(cx+d*14,gy-6,0.95,d,1.8);boot(cx-d*16,gy,1.05,d,1.6);
  var ux=cx+d*RR(R,62,78),um=[[ux,gy-2],[ux-d*12,gy-110],[ux-d*2,gy-112]];var cone=[[ux-d*1,gy-4],[ux-d*18,gy-96],[ux-d*4,gy-100],[ux+d*3,gy-10]];LY(s,sol,cone,1.8,d*80);s.push([[ux,gy-2],[ux-d*12,gy-112]]);
  var hd=arc(ux-d*16,gy-112,4,4,0,-PI);s.push(hd);
  var mat=[[cx-64,gy+2],[cx+60,gy+2],[cx+70,gy+14],[cx-74,gy+14]];LY(s,sol,mat,0);clipIn(s,hatch(mat,3,45).concat(hatch(mat,3,-45)),mat);
  var dx=d>0?RR(R,18,40):RR(R,150,172),door=RP(dx,10,dx+92,gy-8);var bg=[];bg.push(poly(door));bg.push(rect(dx+10,20,dx+82,80));bg.push(rect(dx+10,92,dx+82,gy-20));bg.push(circle(dx+(d>0?80:12),100,3));
  bg.push([[4,gy-8],[296,gy-8]]);var fl=[],dd=1;for(var y=gy-4;y<196;y+=RR(R,6,8)){fl.push(dd>0?[4,y]:[296,y],dd>0?[296,y]:[4,y]);dd=-dd;}bg.push(fl);
  bg.push(serp((function(){var r=[];for(var y=12;y<gy-10;y+=RR(R,8,10))r.push([[4,y],[296,y]]);return r;})()));behind(s,bg.slice(0,6),sol);behind(s,bg.slice(6),sol.concat([door]));
  return s;});

S('Knitting needles and yarn',['Purl Two','Scarf by December','Cast On, Evening','Wool Basket','Row by Row'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,135,165),d=sgn(R);
  function ball(bx,by,r){var P=EP(bx,by,r,r);var w=[];for(var k=0;k<4;k++){var a=k*0.8+R();for(var j=-2;j<=2;j++){var e=rotateAbout(arc(bx,by+j*r*0.3,r*1.1,r*0.35,0,PI),bx,by,a);w.push(e);}}clipIn(s,[serp(w)],P);LY(s,sol,P,0);return P;}
  var sw=[[cx-40,ty-120],[cx+40,ty-120],[cx+36,ty-56],[cx-36,ty-56]];var st=[];for(var r=0;r<9;r++){var y=ty-116+r*7,row=[];for(var x=cx-38;x<=cx+38;x+=5){row.push([x,y],[x+2.5,y+6]);}if(r%2)row.reverse();A(st,row);}
  var n1=tube([[cx-70,ty-110],[cx+70,ty-132]],function(){return 1.8;}),n2=tube([[cx-66,ty-134],[cx+74,ty-112]],function(){return 1.8;});
  LY(s,sol,n1.P,0);LY(s,sol,EP(cx-72,ty-110,4,4),1,0);LY(s,sol,n2.P,0);LY(s,sol,EP(cx-68,ty-134,4,4),1,0);
  clipIn(s,[st],sw);LY(s,sol,sw,0);s.push(fringe(cx-36,cx+36,ty-56,6,3,R));
  var b1=ball(cx+d*70,ty-24,22),b2=ball(cx+d*112,ty-18,16),b3=ball(cx-d*80,ty-20,18);
  s.push(curve([[cx+d*30,ty-58],[cx+d*50,ty-40],[cx+d*56,ty-30]],5));s.push(curve([[cx-d*62,ty-24],[cx-d*40,ty-8],[cx,ty-4],[cx+d*48,ty-8]],5));
  var sc=[[cx-d*30,ty-2],[cx-d*6,ty-30],[cx-d*2,ty-30],[cx-d*24,ty-2]];s.push(curve([[cx-d*30,ty-2],[cx-d*18,ty-16],[cx-d*4,ty-30]],4));
  return wallT(s,R,ty,sol);});

S('Backgammon board',['Doubling Cube on Four','Bearing Off','Points and Pips','Rainy Afternoon Game','Two Sixes'],function(R){
  var s=[],sol=[],x0=RR(R,24,32),x1=300-RR(R,24,32),y0=RR(R,22,28),y1=200-RR(R,18,24),bw=8,mx=(x0+x1)/2;
  var dice=[];for(var k=0;k<2;k++){var dx=RR(R,mx+20,x1-40),dy=RR(R,y0+50,y1-50)+k*18,D=rotateAbout(RP(dx-7,dy-7,dx+7,dy+7),dx,dy,RR(R,-0.4,0.4));LY(s,sol,D,0);var pv=RI(R,1,6),pp=[[0,0],[-3.5,-3.5],[3.5,3.5],[-3.5,3.5],[3.5,-3.5],[-3.5,0],[3.5,0]],use={1:[0],2:[1,2],3:[0,1,2],4:[1,2,3,4],5:[0,1,2,3,4],6:[1,2,3,4,5,6]}[pv];use.forEach(function(i){s.push(circle(dx+pp[i][0],dy+pp[i][1],1));});}
  var cb=RP(mx-6,(y0+y1)/2-6,mx+6,(y0+y1)/2+6);LY(s,sol,cb,0);s.push([[mx-2,(y0+y1)/2-3],[mx+2,(y0+y1)/2-3],[mx+2,(y0+y1)/2],[mx-2,(y0+y1)/2],[mx-2,(y0+y1)/2+3],[mx+2,(y0+y1)/2+3]]);
  var ix0=x0+bw,ix1=x1-bw,iy0=y0+bw,iy1=y1-bw,bar=10,qw=(ix1-ix0-bar)/2,pw=qw/6,ph=(iy1-iy0)*0.42,cr=pw*0.46;
  var counts=[2,0,0,0,0,4,0,3,0,0,0,4],pts=[];
  for(var q=0;q<4;q++){var qx=q%2?mx+bar/2:ix0,top=q<2;for(var i=0;i<6;i++){var px=qx+i*pw,tri=top?[[px,iy0],[px+pw,iy0],[px+pw/2,iy0+ph]]:[[px,iy1],[px+pw,iy1],[px+pw/2,iy1-ph]];pts.push(tri);
      var c=counts[(q*6+i)%12]?Math.min(5,counts[(q*6+i)%12]+RI(R,-1,1)):(R()<0.15?1:0),dark=(q+i+(c%2))%2===0;
      for(var k2=0;k2<c;k2++){var ccx=px+pw/2,ccy=top?iy0+cr+k2*cr*2:iy1-cr-k2*cr*2,C=EP(ccx,ccy,cr,cr);LY(s,sol,C,dark?1.5:0,0);if(!dark)s.push(circle(ccx,ccy,cr*0.55));}
      s.push(poly(tri));if((i+q)%2)clipIn(s,hatch(tri,1.7,top?80:-80),tri);}}
  var brd=RP(x0,y0,x1,y1);var inner1=RP(ix0,iy0,mx-bar/2,iy1),inner2=RP(mx+bar/2,iy0,ix1,iy1);s.push(poly(inner1));s.push(poly(inner2));LY(s,sol,brd,0);HX(s,[RP(x0,y0,x1,y1),RP(ix0,iy0,ix1,iy1)],2.8,0);s.push(rect(mx-bar/2,y0,mx+bar/2,y1));
  var bg=[];bg.push(serp((function(){var r=[];for(var y=6;y<196;y+=RR(R,13,15))r.push(wave(4,296,y,0.8,RR(R,40,70),y));return r;})()));behind(s,bg,sol);return s;});

S('Bowling pins and ball',['Lane Seven','Strike Pending','Ten in a Triangle','Friday League','Rolling Toward the Pocket'],function(R){
  var s=[],sol=[],vx=RR(R,140,160),py=RR(R,64,72),d=sgn(R);
  var bx=vx+d*RR(R,6,16),by=RR(R,164,172),br=RR(R,22,25);[[d*6,-15],[d*13,-10],[d*8,-6]].forEach(function(h,i){var H2=EP(bx+h[0],by+h[1],i===2?3.6:2.6,i===2?3.6:2.6);LY(s,sol,H2,0.8,0);});var ball=EP(bx,by,br,br);LY(s,sol,ball,0);shadeE(s,bx,by,br,br,1.6,40,d,0.35);
  var rowsP=[[0],[-1,1],[-2,0,2],[-3,-1,1,3]];var pins=[];rowsP.forEach(function(r,ri){var sc=1-ri*0.1,y=py+16-ri*9,sp=10*sc;r.forEach(function(c){pins.push([vx+c*sp,y,sc]);});});
  pins.forEach(function(p){var x=p[0],y=p[1],k=p[2]*1.05,P=[[x-3*k,y]].concat(cubic([x-3*k,y],[x-8*k,y-10*k],[x-7*k,y-18*k],[x-2.6*k,y-24*k],8).slice(1)).concat(cubic([x-2.6*k,y-24*k],[x-5*k,y-30*k],[x-3*k,y-36*k],[x,y-36*k],6).slice(1));
    var Pr=P.map(function(q){return [2*x-q[0],q[1]];}).reverse();P=P.concat(Pr.slice(1));LY(s,sol,P,0);s.push([[x-3*k,y-22*k],[x+3*k,y-22*k]]);s.push([[x-3.4*k,y-20*k],[x+3.4*k,y-20*k]]);});
  var bg=[],ly=py+18;bg.push([[4,ly],[296,ly]]);var L=[vx-40,ly],Rr=[vx+40,ly];bg.push([L,[vx-140,196]]);bg.push([Rr,[vx+140,196]]);
  var bd=[],dd=1;for(var k2=-9;k2<=9;k2++){var a=[vx+k2*4.4,ly],b=[vx+k2*15,196];bd.push(dd>0?a:b,dd>0?b:a);dd=-dd;}bg.push(bd);
  var gl=[[vx-40,ly],[vx-52,ly],[vx-170,196],[vx-140,196]],gr=[[vx+40,ly],[vx+52,ly],[vx+170,196],[vx+140,196]];bg.push(poly(gl));H(bg,gl,2.4,0);bg.push(poly(gr));H(bg,gr,2.4,0);
  for(var ar=0;ar<5;ar++){var ax=vx+(ar-2)*16,ay=ly+66;bg.push(poly([[ax,ay-6],[ax+4,ay+4],[ax-4,ay+4]]));}
  var mask=RP(4,4,296,ly-46);bg.push(poly(mask));H(bg,mask,RR(R,2.2,2.6),90);bg.push(RP(vx-60,ly-46,vx+60,ly-2));bg.push(rows(4,vx-62,ly-44,ly-2,3.4));bg.push(rows(vx+62,296,ly-44,ly-2,3.4));
  behind(s,bg,sol);return s;});

S('Marbles in a ring',['Keepsies','Knuckle Down','Cat\'s Eyes and Aggies','Playground Chalk','The Shooter\'s Turn'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,122,130),rx=RR(R,96,106),ry=rx*0.36;
  function marble(x,y,r){var P=EP(x,y,r,r);s.push(quad([x-r*0.7,y+r*0.3],[x,y-r*0.9],[x+r*0.7,y+r*0.2],8));s.push(quad([x-r*0.5,y-r*0.5],[x+r*0.1,y+r*0.6],[x+r*0.6,y-r*0.4],8));LY(s,sol,P,0);if(R()<0.4)shadeE(s,x,y,r,r,1.1,40,1,0.45);return P;}
  for(var i=0;i<RI(R,10,13);i++){var a=R()*TAU,rr=RR(R,0,0.75),x=cx+rx*rr*Math.cos(a),y=cy+ry*rr*Math.sin(a);marble(x,y,RR(R,4,5.5));}
  var shx=cx+RR(R,-60,60),shy=cy+ry+RR(R,14,20);marble(shx,shy,8);
  var bgx=pick(R,[RR(R,40,60),RR(R,240,260)]),bag=blob([[bgx-26,170],[bgx-30,146],[bgx-12,130],[bgx-6,122],[bgx+6,122],[bgx+12,130],[bgx+30,146],[bgx+26,170]],4);
  for(var k=0;k<4;k++)marble(bgx+(bgx<150?30:-30)+k*(bgx<150?9:-9),172-(k%2)*6,4.6);LY(s,sol,bag,0);clipIn(s,hatch(bag,2.2,60),bag);s.push(curve([[bgx-10,128],[bgx,132],[bgx+10,128]],3));s.push(curve([[bgx,126],[bgx+12,118],[bgx+20,124]],3));
  s.push(scallopOutline(EP(cx,cy,rx,ry)));
  var bg=[serp((function(){var r=[];for(var y=6;y<196;y+=RR(R,4.2,4.8))r.push(wave(4,296,y,0.6,RR(R,30,60),y));return r;})())];behind(s,bg,sol);return s;});

S('Euphonium',['Tenor Voice of the Band','Brass in Lamplight','Four Valves','Bandstand Sunday','Warm Low Notes'],function(R){
  var s=[],sol=[],cx=RR(R,135,160),gy=RR(R,174,180),d=sgn(R),bx=cx+d*22;
  var vx=cx-d*4,vs=[];for(var v=0;v<3;v++){var x=vx-d*12+d*v*10;var cyl=RP(x-4,92,x+4,128);vs.push(cyl);s.push(EP(x,90,5,2));s.push([[x,90],[x,82]]);LY(s,sol,EP(x,80,3.6,2),1,0);}
  vs.forEach(function(P){LY(s,sol,P,0);H(s,P,1.4,90);});
  var lead=limb(s,sol,[[vx-d*20,100],[cx-d*40,86],[cx-d*56,66],[cx-d*58,52]],2.6,2,0);var mp=[[cx-d*58,52],[cx-d*62,40],[cx-d*54,40]];LY(s,sol,mp,0);
  var bell=[[bx-36,24]].concat(cubic([bx-36,24],[bx-14,30],[bx-12,50],[bx-12,72],8).slice(1)).concat([[bx+12,72]]).concat(cubic([bx+12,72],[bx+12,50],[bx+14,30],[bx+36,24],8).slice(1));
  var bore=tube(curve([[bx,70],[bx,110],[bx-d*4,140],[cx-d*8,156],[cx-d*30,148],[cx-d*34,120],[vx-d*18,104]],6),function(u){return 9-u*4;});LY(s,sol,bell,0);s.push(EP(bx,24,36,7));H(s,blob([[bx+(d>0?14:-36),26],[bx+(d>0?36:-14),26],[bx+(d>0?12:-12),70],[bx+(d>0?4:-4),70]],2),1.6,80);
  LY(s,sol,bore.P,0);clipIn(s,hatch(bore.P,1.7,d*60),blob(bore.R.slice(0,bore.R.length),2));
  var loop=tube(curve([[vx-d*16,124],[vx-d*30,132],[vx-d*34,112],[vx-d*24,104]],6),function(){return 3;});LY(s,sol,loop.P,0);
  var st=[[cx-26,gy],[cx,150],[cx+26,gy]];s.push(st);s.push([[cx,150],[cx,gy]]);s.push([[cx-6,150],[cx+6,150]]);
  var bg=[];room(bg,R,gy,sol,pick(R,['stripes','diag']));A(s,bg);return s;});

S('Barrel organ',['Penny for a Tune','Street Corner Waltz','Turn the Handle','Painted Pipes','Old Town Music'],function(R){
  var s=[],sol=[],cx=RR(R,135,165),gy=RR(R,176,182),d=sgn(R),w=RR(R,52,56),bt=gy-RR(R,92,100),bb=gy-32;
  spokeW(s,sol,cx-w+14,gy-16,16,12);spokeW(s,sol,cx+w-14,gy-16,16,12);
  var crx=cx+d*(w+2),cr=[[crx,bb-34],[crx+d*14,bb-34],[crx+d*14,bb-18]];s.push(cr);var kn=RP(crx+d*12-2,bb-18,crx+d*16+2,bb-8);LY(s,sol,kn,1,90);s.push(circle(crx,bb-34,3));
  var hd=limb(s,sol,[[cx-d*w,bb+4],[cx-d*(w+30),bb-10],[cx-d*(w+40),bb-14]],2,2,0);s.push([[cx-d*(w+14),bb-2],[cx-d*(w+20),gy]]);
  var arch=[[cx-30,bb-10],[cx-30,bt+40]].concat(arc(cx,bt+40,30,26,PI,TAU).slice(1)).concat([[cx+30,bb-10]]);
  var pp=[],n=9;for(var i=0;i<n;i++){var x=cx-26+i*52/(n-1),top=bt+24+Math.abs(i-(n-1)/2)*5,P=[[x-2.4,bb-12],[x-2.4,top],[x+2.4,top],[x+2.4,bb-12]];pp.push(P);}
  pp.forEach(function(P){s.push(poly(P));s.push([[P[0][0],P[1][1]+8],[P[3][0],P[1][1]+8]]);});clipIn(s,hatch(arch,2.6,0),arch,pp);s.push(poly(arch));sol.push(arch);
  var bx=RP(cx-w,bt,cx+w,bb);LY(s,sol,bx,0);s.push(rect(cx-w+5,bt+5,cx+w-5,bb-5));
  for(var c=0;c<2;c++){var sx=c?cx+w-14:cx-w+14;s.push(spiral(sx,bt+18,1,6,1.6));s.push(spiral(sx,bb-16,1,6,1.6));}
  var ped=[[cx-w-4,bt],[cx,bt-22],[cx+w+4,bt]];LY(s,sol,ped,0);s.push(spiral(cx,bt-8,1,7,1.8));var pl=RP(cx-w-6,bb,cx+w+6,bb+6);LY(s,sol,pl,1.2,0);
  var bg=[];road(bg,R,gy);hills(bg,R,gy-2,RR(R,16,26),5);for(var t=0;t<RI(R,2,3);t++)treeR(bg,R,pick(R,[RR(R,20,60),RR(R,240,280)]),gy-2,RR(R,12,16),2.6);return fin2(s,R,bg,sol,gy-3);});

S('Cajon box drum',['Sit and Play','Slap Tone, Bass Tone','Rhythm in a Box','Flamenco Corner','Back Room Session'],function(R){
  var s=[],sol=[],cx=RR(R,130,160),fy=RR(R,166,172),d=sgn(R),w=RR(R,34,38),h=RR(R,88,94),dp=RR(R,26,32),ox=d*dp,oy=-dp*0.6;
  var fx0=cx-w,fx1=cx+w,fy0=fy-h;
  [[0,1],[1,0.6]].forEach(function(b,i){var x=cx+d*(10+i*18),p=[[x,fy0+oy*0.5-2],[x-d*6+d*i*14,fy0-36]];s.push(p);var br=[];for(var k=-3;k<=3;k++)br.push(p[1],[p[1][0]+k*2.2,p[1][1]-12]);LY(s,sol,EP(p[1][0],p[1][1]-6,7,8),0);s.push(br);});
  var eg=EP(cx-d*20,fy0+oy*0.5-5,6,4.4);LY(s,sol,eg,1.1,30);
  var top=[[fx0,fy0],[fx1,fy0],[fx1+ox,fy0+oy],[fx0+ox,fy0+oy]];if(d<0)top=[[fx0,fy0],[fx1,fy0],[fx1+ox,fy0+oy],[fx0+ox,fy0+oy]];LY(s,sol,top,0);clipIn(s,[serp(hatch(top,3,0))],top);
  var side=d>0?[[fx1,fy0],[fx1+ox,fy0+oy],[fx1+ox,fy+oy],[fx1,fy]]:[[fx0,fy0],[fx0+ox,fy0+oy],[fx0+ox,fy+oy],[fx0,fy]];var sx=d>0?fx1+ox/2:fx0+ox/2,sh=EP(sx,fy-h*0.55+oy/2,dp*0.3,10);LY(s,sol,sh,0.9,0);
  LY(s,sol,side,0);var gr=[];for(var k2=0;k2<6;k2++){var t=(k2+0.5)/6;gr.push(curve([lerp(side[0],side[1],t),[lerp(side[0],side[1],t)[0]+RR(R,-1,1),(fy0+fy)/2+oy*t],lerp(side[3],side[2],t)],5));}clipIn(s,[serp(gr)],side,[sh]);
  var front=RP(fx0,fy0,fx1,fy);LY(s,sol,front,0);s.push(rect(fx0+4,fy0+4,fx1-4,fy-4));[[fx0+8,fy0+8],[fx1-8,fy0+8],[fx0+8,fy-8],[fx1-8,fy-8],[cx,fy0+8]].forEach(function(p){s.push(circle(p[0],p[1],1.6));});
  var wg=[];for(var x=fx0+10;x<fx1-8;x+=RR(R,5,7))wg.push(curve([[x,fy0+12],[x+RR(R,-1.5,1.5),(fy0+fy)/2],[x+RR(R,-1,1),fy-12]],4));clipIn(s,[serp(wg)],RP(fx0+5,fy0+12,fx1-5,fy-12));
  var rug=EP(cx+ox/2,fy+6,w+60,12);LY(s,sol,rug,0);s.push(EP(cx+ox/2,fy+6,w+50,9));s.push(fringe(cx+ox/2-w-56,cx+ox/2+w+56,fy+16,4,3,R));
  var bg=[];room(bg,R,fy-2,sol,pick(R,['stripes','diag']));A(s,bg);return s;});

S('Garden hose reel',['Wound Up for Winter','Fifty Feet of Green','Summer Watering','Coil and Crank','By the Spigot'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,160),gy=RR(R,170,176),d=sgn(R),dy=gy-58,dw=RR(R,40,46),dr=26;
  var nz=[cx+d*RR(R,100,120),gy+6],hose=curve([[cx+d*dw,dy+14],[cx+d*(dw+20),gy-4],[cx+d*60,gy+12],[nz[0]-d*30,gy+4],nz],8);var ht=tube(hose,function(){return 2.4;});LY(s,sol,ht.P,0);var nzz=rotateAbout(RP(nz[0]-1,nz[1]-3,nz[0]+d*14,nz[1]+3),nz[0],nz[1],0);LY(s,sol,nzz,1,90);
  [-1,1].forEach(function(e){var fx=cx+e*dw,fl=EP(fx,dy,7,dr+4);LY(s,sol,fl,1.4,90);s.push(circle(fx,dy,3));});
  var drum=RP(cx-dw,dy-dr,cx+dw,dy+dr);var co=[],dd=1;for(var x=cx-dw+3;x<cx+dw;x+=4.6){var a=arc(x,dy,2.3,dr,-PI/2,PI/2);if(dd<0)a.reverse();A(co,a);dd=-dd;}clipIn(s,[co],drum);LY(s,sol,drum,0);clipIn(s,hatch(drum,1.6,90),RP(cx-dw,dy+dr*0.45,cx+dw,dy+dr));
  var hdl=[[cx-dw-6,dy],[cx-dw-6,dy-60],[cx+dw+6,dy-60],[cx+dw+6,dy]];s.push(hdl);var grip=RP(cx-14,dy-64,cx+14,dy-56);LY(s,sol,grip,1,0);
  [-1,1].forEach(function(e){s.push([[cx+e*(dw+6),dy],[cx+e*(dw+10),gy-10]]);tyre(s,sol,cx+e*(dw+10),gy-10,10,1.6);});
  var ck=[[cx+d*(dw+8),dy],[cx+d*(dw+18),dy-12],[cx+d*(dw+18),dy-20]];s.push(ck);
  var spx=d>0?RR(R,20,40):RR(R,260,280),wall=RP(spx-20,20,spx+20,gy);bg.push(poly(wall));bg.push(brickS(spx-20,20,spx+20,gy,10,5));
  return plain2(s,R,bg,sol,gy,RR(R,14,20));});

S('Lawn sprinkler',['Running Through It','August Afternoon','Arc of Water','Green by Evening','Tick-Tick-Tick'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,135,165),gy=RR(R,166,172),by=gy+6,d=sgn(R),tilt=RR(R,-0.5,0.5);
  var bar=RP(cx-40,by-10,cx+40,by-6);var jets=[];for(var i=0;i<14;i++){var x=cx-38+i*76/13,ang=-PI/2+tilt+(i-6.5)*0.09,L=RR(R,78,96),v=[Math.cos(ang),Math.sin(ang)];
    var p0=[x,by-10],pk=[x+v[0]*L*0.9,by-10+v[1]*L],p1=[x+v[0]*L*1.8+(i-6.5)*6,by-10+v[1]*L*0.2];jets.push(quad(p0,pk,p1,14));}
  A(s,jets);for(var k=0;k<12;k++){var j=pick(R,jets),q=j[RI(R,8,13)];s.push([q,[q[0]+1,q[1]+3]]);}
  LY(s,sol,bar,1,0);for(var h=0;h<9;h++)s.push(circle(cx-32+h*8,by-8,0.8));
  var sled=[[cx-50,by],[cx-44,by-6],[cx+44,by-6],[cx+50,by]];LY(s,sol,sled,1.4,0);var mot=RP(cx+d*40-6,by-16,cx+d*40+6,by-4);LY(s,sol,mot,1.2,90);
  var hs=tube(curve([[cx+d*46,by-8],[cx+d*70,by+2],[cx+d*110,by-4],[d>0?296:4,by-12]],6),function(){return 2.2;});LY(s,sol,hs.P,0);
  bg.push([[4,gy-46],[296,gy-46]]);var pk=[],x=4;while(x<296){pk.push([x,gy-46],[x,gy-74],[x+3,gy-78],[x+6,gy-74],[x+6,gy-46]);x+=12;}bg.push(pk.concat([[296,gy-46]]));bg.push([[4,gy-66],[296,gy-66]]);bg.push([[4,gy-54],[296,gy-54]]);
  bg.push([[4,gy-40],[296,gy-40]]);var lw=[],dd=1;for(var y=gy-34;y<196;y+=RR(R,6,8)){var w=wave(4,296,y,0.8,RR(R,20,40),y);if(dd<0)w.reverse();A(lw,w);dd=-dd;}bg.push([[4,gy-40]].concat(lw));bg.push(tufts(4,296,gy-40,4,R));
  var tr=pick(R,[RR(R,30,60),RR(R,240,270)]);bg.push(scallop(tr,gy-110,30,26,10,0.1));H(bg,EP(tr,gy-110,28,24),2.6,40);bg.push([[tr-4,gy-86],[tr-4,gy-46]]);bg.push([[tr+4,gy-86],[tr+4,gy-46]]);
  return fin2(s,R,bg,sol,gy-47);});

S('Wash stand with jug and basin',['Morning Ablutions','Marble Top, Cold Water','Guest Room, 1900','Blue Jug, White Bowl','Before the Plumbing'],function(R){
  var s=[],sol=[],cx=RR(R,135,165),fy=RR(R,172,178),d=sgn(R),tw=RR(R,62,68),ty=fy-RR(R,70,74);
  var jx=cx+d*RR(R,6,16),jug=[[jx-12,ty-48]].concat(cubic([jx-12,ty-48],[jx-16,ty-32],[jx-26,ty-20],[jx-20,ty-12],8).slice(1)).concat([[jx+20,ty-12]]).concat(cubic([jx+20,ty-12],[jx+26,ty-20],[jx+16,ty-32],[jx+12,ty-48],8).slice(1)).concat([[jx+20,ty-56],[jx+6,ty-52]]);
  var hdl=tube(arc(jx-d*18,ty-36,9,13,d>0?PI*0.5:-PI*0.5,d>0?PI*1.5:PI*0.5),function(){return 2;});LY(s,sol,hdl.P,0);LY(s,sol,jug,0);s.push(wave(jx-16,jx+16,ty-30,1.4,8));sideShade(s,jug,0.3,1.4,80,d<0);
  var bsn=[[cx-40,ty-14]].concat(arc(cx,ty-14,40,12,PI,0).reverse().slice(1)).concat([[cx+40,ty-14]]);bsn=[[cx-40,ty-14],[cx-32,ty-2],[cx+32,ty-2],[cx+40,ty-14]];LY(s,sol,bsn,0);s.push(EP(cx,ty-14,40,4));
  var sp=EP(cx-d*52,ty-4,8,3);LY(s,sol,sp,1,0);
  var top=RP(cx-tw-4,ty-2,cx+tw+4,ty+6);LY(s,sol,top,0);s.push(curve([[cx-tw,ty+2],[cx-20,ty],[cx+10,ty+4],[cx+tw,ty+1]],5));
  var bs=RP(cx-tw-4,ty-26,cx+tw+4,ty-2);LY(s,sol,bs,0);s.push(rows(cx-tw,cx+tw,ty-22,ty-6,4));
  [-1,1].forEach(function(e){var x=cx+e*(tw-2);var lg=turned(x,ty+6,fy,4);LY(s,sol,lg,0);var tr=[[x+e*4,ty+18],[x+e*16,ty+18]];s.push(tr);s.push([[x+e*16,ty+14],[x+e*16,ty+22]]);});
  var twl=[[cx+d*(tw+6),ty+16],[cx+d*(tw+20),ty+16],[cx+d*(tw+20),ty+56],[cx+d*(tw+6),ty+56]];LY(s,sol,twl,0);s.push(fringe(Math.min(cx+d*(tw+6),cx+d*(tw+20)),Math.max(cx+d*(tw+6),cx+d*(tw+20)),ty+56,4,2,R));s.push([[twl[0][0],ty+46],[twl[1][0],ty+46]]);
  var sh=RP(cx-tw+2,fy-26,cx+tw-2,fy-20);LY(s,sol,sh,0);var ewr=[[cx-20,fy-26],[cx-26,fy-40],[cx-4,fy-40],[cx-10,fy-26]];LY(s,sol,ewr,1.4,90);
  var mx=cx-d*30,mi=EP(mx,ty-62,20,26);var fr=EP(mx,ty-62,25,31);behind(s,[poly(mi)].concat(hatch(mi,3,50)),sol);LY(s,sol,fr,0);s.push([[mx,ty-93],[mx,ty-100]]);s.push(circle(mx,ty-102,2));
  var bg=[];room(bg,R,fy,sol,pick(R,['stripes','diag']));A(s,bg);return s;});

S('Cotton candy machine',['Pink Cloud on a Stick','Spun Sugar Fair','Sticky Sweet','The Big Bowl','Carnival Evening'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,135,165),gy=RR(R,174,180),d=sgn(R),bw=RR(R,54,60),by=gy-RR(R,76,82);
  var cc=scallop(cx,by-14,bw*0.62,20,12,0.08);cc.pop();cc=cc.filter(function(p){return p[1]<by-2;}).concat([[cx+bw*0.6,by-2],[cx-bw*0.6,by-2]]);LY(s,sol,cc,0);clipIn(s,[spiral(cx,by-14,1,bw*0.62,7,0).map(function(p){return [p[0],by-14+(p[1]-by+14)*0.34];})],cc);
  var rim=EP(cx,by,bw,8);s.push(poly(rim));var bowl=[[cx-bw,by]].concat(cubic([cx-bw,by],[cx-bw+4,by+26],[cx-20,by+30],[cx,by+30],10).slice(1)).concat(cubic([cx,by+30],[cx+20,by+30],[cx+bw-4,by+26],[cx+bw,by],10).slice(1));LY(s,sol,bowl,0);sideShade(s,bowl,0.3,1.6,80,d<0);
  var rack=cx+d*(bw+24);for(var k=0;k<3;k++){var sx=rack+d*k*16,top=by-30-k*8,fl=scallop(sx,top,11,13,8,0.12);fl.pop();LY(s,sol,fl,0);clipIn(s,[spiral(sx,top,1,11,3)],fl);s.push([[sx,top+12],[sx,by+34]]);}
  var rb=RP(Math.min(rack-6,rack+d*40),by+30,Math.max(rack-6,rack+d*40),by+36);LY(s,sol,rb,1,0);
  var cart=RP(cx-bw-10,by+30,cx+bw+10,gy-22);LY(s,sol,cart,0);s.push(rect(cx-bw-4,by+36,cx+bw+4,gy-28));for(var st=0;st<6;st++){var x=cx-bw+st*bw*2/5;if(st%2)H(s,RP(x,by+36,x+bw*0.4,gy-28),1.6,90);}
  [cx-bw,cx+bw].forEach(function(wx){spokeW(s,sol,wx,gy-12,12,10);});
  var pole=[[cx-d*(bw+4),gy-22],[cx-d*(bw+4),24]];s.push(pole);var um=[[cx-d*(bw+4)-60,40],[cx-d*(bw+4),18],[cx-d*(bw+4)+60,40]];var umb=um.concat(arc(cx-d*(bw+4),40,60,6,0,PI).slice(1));LY(s,sol,umb,0);
  var gores=[],dd=1;for(var g=1;g<6;g++){var bxg=cx-d*(bw+4)-60+g*20;gores.push(dd>0?[cx-d*(bw+4),18]:[bxg,40],dd>0?[bxg,40]:[cx-d*(bw+4),18]);dd=-dd;}s.push(gores);clipIn(s,hatch(umb,1.8,80),blob([[cx-d*(bw+4),18],[cx-d*(bw+4)+20,40],[cx-d*(bw+4)+40,40]],2));
  gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,12,18),5);return fin2(s,R,bg,sol,gy-3);});

// ---- batch 20 chunk C: plants, landscapes, weather ----
S('Single rose in a bud vase',['One Is Enough','Thorns and Velvet','Windowsill Valentine','Bud Opening','Last of the Garden'],function(R){
  var s=[],sol=[],cx=RR(R,135,165),ty=RR(R,168,174),d=sgn(R),hx=cx+d*RR(R,4,14),hy=RR(R,52,60);
  var head=[[hx-18,hy+4]].concat(cubic([hx-18,hy+4],[hx-22,hy-12],[hx-10,hy-24],[hx-2,hy-22],8).slice(1)).concat(cubic([hx-2,hy-22],[hx+6,hy-28],[hx+20,hy-14],[hx+18,hy+4],8).slice(1)).concat(cubic([hx+18,hy+4],[hx+14,hy+18],[hx-12,hy+18],[hx-18,hy+4],8).slice(1));
  s.push(spiral(hx,hy-8,1,9,2.4,R()*6).map(function(p){return [p[0],hy-8+(p[1]-hy+8)*0.6];}));s.push(curve([[hx-16,hy+2],[hx-6,hy-6],[hx+4,hy+10]],4));s.push(curve([[hx+16,hy+2],[hx+6,hy-4],[hx-6,hy+12]],4));
  LY(s,sol,head,0);sideShade(s,head,0.3,1.4,60,d<0);
  [[-1,0.5],[1,-0.4],[0,0]].forEach(function(e,i){var sp=[[hx+e[0]*6,hy+14],[hx+e[0]*16,hy+24+i*2],[hx+e[0]*4,hy+18]];s.push(sp);});
  var stem=curve([[hx,hy+16],[hx-d*4,hy+60],[cx,ty-80]],6);s.push(stem);for(var t=0;t<4;t++){var p=stem[4+t*4];if(!p)continue;var dd=t%2?1:-1;s.push([p,[p[0]+dd*4,p[1]+1],[p[0],p[1]+2.4]]);}
  [[stem[6],-1,22],[stem[11],1,26]].forEach(function(L){if(!L[0])return;var p=L[0],e=L[1],tip=[p[0]+e*L[2],p[1]-RR(R,6,14)];s.push([p,lerp(p,tip,0.2)]);var lf=leafL(s,sol,lerp(p,tip,0.2),tip,6,1.4);s.push(spikes(lens(lerp(p,tip,0.2),tip,6),3,1.5,1));});
  var vase=[[cx-6,ty-82],[cx+6,ty-82]].concat(cubic([cx+6,ty-82],[cx+5,ty-50],[cx+18,ty-30],[cx+14,ty-4],8).slice(1)).concat([[cx-14,ty-4]]).concat(cubic([cx-14,ty-4],[cx-18,ty-30],[cx-5,ty-50],[cx-6,ty-82],8).slice(1));
  LY(s,sol,vase,0);s.push(EP(cx,ty-82,6,1.6));sideShade(s,vase,0.3,1.3,80,d>0);s.push(EP(cx,ty-4,14,2.4));
  var px=cx+d*RR(R,40,60),pt=blob([[px-8,ty-2],[px,ty-6],[px+9,ty-3],[px+2,ty]],3);LY(s,sol,pt,1.2,30);
  return wallT(s,R,ty,sol);});

S('Geraniums in window boxes',['Red Below the Shutters','Village Window','Watered at Dawn','Sill in Bloom','Summer Facade'],function(R){
  var s=[],sol=[],cx=RR(R,135,165),wy0=RR(R,24,30),wy1=RR(R,108,114),ww=RR(R,46,52),by0=wy1+6,by1=by0+RR(R,26,30);
  var leaves=[],flowers=[];
  for(var f=0;f<RI(R,6,8);f++){var fx=cx-ww-10+f*(2*ww+20)/7+RR(R,-4,4),fy=by0-RR(R,14,26),fl=scallop(fx,fy,RR(R,8,10),RR(R,7,9),RI(R,7,9),0.18);fl.pop();flowers.push(fl);s.push(poly(fl));H(s,fl,1.5,RR(R,30,60));s.push([[fx,fy+8],[fx+RR(R,-3,3),by0]]);}
  for(var l=0;l<RI(R,8,11);l++){var lx=cx-ww-14+l*(2*ww+28)/10+RR(R,-3,3),ly=by0-RR(R,2,8),lf=scallop(lx,ly,7,5,9,0.12);lf.pop();leaves.push(lf);behind(s,[poly(lf),EP(lx,ly,3.6,2.4).concat([EP(lx,ly,3.6,2.4)[0]])],flowers);}
  flowers.concat(leaves).forEach(function(P){sol.push(P);});
  var trail=[];for(var t=0;t<RI(R,3,4);t++){var tx=cx-ww+t*ww*0.7+RR(R,-4,4);var v=curve([[tx,by0+2],[tx+RR(R,-8,8),by0+20],[tx+RR(R,-6,6),by1+14]],5);s.push(v);for(var k=4;k<v.length;k+=5){var p=v[k],hl=heartLeaf(p[0]+3,p[1],4,1.2);s.push(poly(hl));}}
  var box=RP(cx-ww-14,by0,cx+ww+14,by1);LY(s,sol,box,0);s.push(rows(cx-ww-12,cx+ww+12,by0+5,by1-3,5));
  var sill=RP(cx-ww-8,wy1,cx+ww+8,wy1+6);LY(s,sol,sill,1.2,0);
  [-1,1].forEach(function(e){var x0=cx+e*ww,x1=cx+e*(ww+RR(R,26,30)),sh=RP(Math.min(x0,x1),wy0,Math.max(x0,x1),wy1);LY(s,sol,sh,0);var lv=[];for(var y=wy0+6;y<wy1-4;y+=4.4)lv.push([[Math.min(x0,x1)+3,y],[Math.max(x0,x1)-3,y+2]]);s.push(serp(lv));s.push([[Math.min(x0,x1)+3,(wy0+wy1)/2],[Math.max(x0,x1)-3,(wy0+wy1)/2]]);});
  var win=RP(cx-ww,wy0,cx+ww,wy1);var pn=[];for(var i=0;i<2;i++)for(var j=0;j<3;j++){var x=cx-ww+4+i*(ww-2),y=wy0+4+j*((wy1-wy0-8)/3);pn.push(RP(x,y,x+ww-6,y+(wy1-wy0-8)/3-3));}
  pn.forEach(function(P,i){s.push(poly(P));clipIn(s,[hatch(P,3,50)[0]||[]].concat(i%2?[]:hatch(P,6,50).slice(0,2)),P);});var cur=[];for(var c=0;c<5;c++)cur.push(curve([[cx-ww+4+c*4,wy0+4],[cx-ww+8+c*5,(wy0+wy1)/2],[cx-ww+4+c*3,wy1-4]],4));clipIn(s,[serp(cur)],RP(cx-ww+4,wy0+4,cx-4,wy1-4));
  LY(s,sol,win,0);
  var bg=[brickS(4,4,296,196,RR(R,18,22),RR(R,8,9))];behind(s,bg,sol);return s;});

S('Dogwood blossom branch',['Four Petals, Notched','April Woods','Lantern of the Understory','White Bracts, Blue Sky','Spring Before the Leaves'],function(R){
  var s=[],sol=[],d=sgn(R),y0=RR(R,120,140);
  var br=d>0?[[4,y0],[80,y0-20],[160,y0-36],[230,y0-30],[292,y0-60]]:[[296,y0],[220,y0-20],[140,y0-36],[70,y0-30],[8,y0-60]];
  var main=curve(br,8);var fls=[],tips=[];
  var twigs=[[main[10],-1],[main[18],1],[main[26],-1],[main[30],1]];
  twigs.forEach(function(t){if(!t[0])return;var p=t[0],q=[p[0]+d*RR(R,10,30),p[1]+t[1]*RR(R,24,40)];tips.push(q);s.push(curve([p,lerp(p,q,0.5),q],4));});
  tips.push(main[main.length-1]);tips.push(main[4]);
  tips.forEach(function(c,ci){var r=RR(R,13,18),a0=R()*PI;fls.push([c,r,a0]);});
  fls.forEach(function(F){var c=F[0],r=F[1],a0=F[2];var ctr=[];for(var k=0;k<7;k++){var a=k/7*TAU;ctr.push([c[0]+2.6*Math.cos(a),c[1]+2.6*Math.sin(a)]);}var cc=poly(ctr);s.push(cc);s.push(circle(c[0],c[1],1));
    for(var p=0;p<4;p++){var a=a0+p*PI/2,tip=[c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)],l=lens([c[0]+3*Math.cos(a),c[1]+3*Math.sin(a)],tip,r*0.42);var nn=[tip,[tip[0]-2.5*Math.cos(a)+1.5*Math.cos(a+PI/2),tip[1]-2.5*Math.sin(a)+1.5*Math.sin(a+PI/2)],tip];
      LY(s,sol,l,0);s.push(nn);s.push([lerp(c,tip,0.3),lerp(c,tip,0.8)]);}});
  for(var lf=0;lf<RI(R,3,5);lf++){var p0=main[RI(R,6,main.length-4)],tp=[p0[0]+RR(R,-26,26),p0[1]+RR(R,10,26)];leafL(s,sol,p0,tp,7,1.6);}
  var bt=tube(main,function(u){return 4.5-u*2.8;});LY(s,sol,bt.P,0);clipIn(s,hatch(bt.P,1.6,70),bt.L.concat(main.slice().reverse()));
  var sk=[];for(var y=8;y<196;y+=RR(R,6.5,7.5))sk.push([[4,y],[296,y]]);behind(s,[serp(sk)],sol);return s;});

S('Blackberry bramble',['Ripe by the Lane','Purple Fingers','Thorny Harvest','Late Summer Hedge','Pick Carefully'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),d=sgn(R);
  function berry(c,ripe){var P=scallop(c[0],c[1],4.4,5.4,7,0.22);P.pop();LY(s,sol,P,ripe?1:0,ripe?40:0);if(!ripe)s.push(circle(c[0],c[1],1.6));}
  var canes=[];for(var k=0;k<3;k++){var x0=RR(R,40,260),h=RR(R,90,140),x1=x0+d*RR(R,60,110);canes.push(curve([[x0,gy],[x0+(x1-x0)*0.3,gy-h],[x1,gy-h*0.6],[x1+d*20,gy-h*0.3]],10));}
  canes.forEach(function(c,ci){for(var b=0;b<RI(R,2,3);b++){var p=c[RI(R,8,c.length-6)],cl=[];var n=RI(R,3,5);for(var j=0;j<n;j++){var bp=[p[0]+RR(R,-14,14),p[1]+RR(R,4,18)];s.push([p,bp]);berry(bp,R()<0.65);}}
    for(var l=0;l<RI(R,1,2);l++){var p2=c[RI(R,5,c.length-4)];var a=R()*TAU;for(var q=0;q<3;q++){var an=a+(q-1)*0.8,tip=[p2[0]+18*Math.cos(an),p2[1]+18*Math.sin(an)-4];var L=lens(p2,tip,5);LY(s,sol,L,q===1?1.6:0,an*180/PI+60);s.push(spikes(L.slice(0,Math.floor(L.length/2)),2,1.6,1));}}});
  canes.forEach(function(c){var t=tube(c,function(u){return 2.4-u*1.2;});LY(s,sol,t.P,0);s.push(spikes(t.L,5,2.4,1));});
  var px=d>0?RR(R,240,270):RR(R,30,60),post=RP(px-7,gy-96,px+7,gy+4);LY(s,sol,post,1.8,90);s.push([[4,gy-70],[296,gy-70]].filter(function(){return true;}));
  var wire=[[4,gy-74],[px-7,gy-70]],wire2=[[px+7,gy-70],[296,gy-66]];behind(s,[wire,wire2,[[4,gy-40],[px-7,gy-40]],[[px+7,gy-40],[296,gy-38]]],sol);
  return plain2(s,R,bg,sol,gy,RR(R,14,22));});

S('Atoll from above',['Ring of Coral','Lagoon in the Middle','Blue on Blue','Breakers on the Reef','Island Seen from the Plane'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,96,104),rx=RR(R,110,118),ry=RR(R,70,76);
  var outer=[],inner=[];for(var i=0;i<48;i++){var a=i/48*TAU,w=1+0.08*Math.sin(a*3+1)+0.05*Math.sin(a*5);outer.push([cx+rx*w*Math.cos(a),cy+ry*w*Math.sin(a)]);var wi=w-0.2-0.06*Math.sin(a*2+2);inner.push([cx+rx*wi*Math.cos(a),cy+ry*wi*Math.sin(a)]);}
  var isl=[];[[0.3,0.9],[1.7,2.5],[3.4,4.1],[4.9,5.5]].forEach(function(seg){var o=[],ii=[];for(var a=seg[0];a<=seg[1]+0.001;a+=0.08){var w=1+0.08*Math.sin(a*3+1)+0.05*Math.sin(a*5),wi=w-0.2-0.06*Math.sin(a*2+2),wo=w-0.03,wn=wi+0.04;o.push([cx+rx*wo*Math.cos(a),cy+ry*wo*Math.sin(a)]);ii.push([cx+rx*wn*Math.cos(a),cy+ry*wn*Math.sin(a)]);}
    var P=o.concat(ii.reverse());isl.push(P);});
  isl.forEach(function(P){var palms=[];for(var k=0;k<RI(R,3,5);k++){var q=P[RI(R,1,P.length/2-2)],q2=P[P.length-1-RI(R,1,P.length/2-2)],m=lerp(q,q2,RR(R,0.3,0.7));var ls=leafStar(m[0],m[1],RR(R,3.5,5),R()*6);palms.push(ls);s.push(poly(ls));}LY(s,sol,P,1.6,RR(R,20,60));});
  var surf=[];for(var j=0;j<outer.length;j++){var a2=j/48*TAU;surf.push(outer[j],[cx+(rx+4)*(1+0.08*Math.sin(a2*3+1)+0.05*Math.sin(a2*5))*Math.cos(a2+0.06),cy+(ry+4)*(1+0.08*Math.sin(a2*3+1)+0.05*Math.sin(a2*5))*Math.sin(a2+0.06)]);}surf.push(outer[0]);
  s.push(poly(outer));s.push(surf);s.push(poly(inner));var reef=outer.concat([outer[0]]).concat(inner.concat([inner[0]]).reverse());clipIn(s,[serp((function(){var r=[];for(var y=cy-ry-10;y<cy+ry+10;y+=3.2)r.push([[cx-rx-12,y],[cx+rx+12,y]]);return r;})())],outer,[inner].concat(isl));
  var heads=[];for(var h=0;h<RI(R,5,8);h++){var hx=cx+RR(R,-0.55,0.55)*rx,hy=cy+RR(R,-0.5,0.5)*ry,hp=blob([[hx-5,hy],[hx,hy-3],[hx+5,hy],[hx,hy+3]],3);heads.push(hp);s.push(poly(hp));H(s,hp,1,0);}
  var bx=cx+RR(R,-30,30),by=cy+RR(R,-20,20),boat=lens([bx-6,by],[bx+6,by-2],2.2);LY(s,sol,boat,0);s.push([[bx-6,by],[bx-30,by-6]]);s.push([[bx-6,by],[bx-28,by+6]]);
  heads.forEach(function(P){sol.push(P);});
  var lag=[];for(var y2=cy-ry;y2<cy+ry;y2+=RR(R,9,11))lag.push(wave(cx-rx,cx+rx,y2,0.8,20,y2));clipIn(s,[serp(lag)],inner,heads.concat([boat]));
  var sea=[];for(var y3=6;y3<196;y3+=RR(R,7.5,8.5)){var w=[];for(var x=4;x<=296;x+=5)w.push([x,y3+((x/5)%2?1.4:-1.4)]);sea.push(w);}behind(s,[serp(sea)],[outer]);
  return s;});

S('Cenote',['Into the Blue Hole','Roots Reaching Down','Sunlight in the Sinkhole','Cool Water Below Stone','Sacred Well'],function(R){
  var s=[],sol=[],cx=RR(R,130,170),oy=RR(R,34,40),orx=RR(R,62,72),ory=RR(R,20,24),wy=RR(R,150,158);
  var open=EP(cx,oy,orx,ory);s.push(poly(open));sol.push(open);
  var vines=[];for(var v=0;v<RI(R,7,10);v++){var a=RR(R,0.15,0.85)*PI,p=[cx+orx*Math.cos(a)*0.98,oy+ory*Math.sin(a)*0.98],L=RR(R,40,wy-oy-10);var vv=curve([p,[p[0]+RR(R,-6,6),p[1]+L*0.5],[p[0]+RR(R,-10,10),p[1]+L]],6);vines.push(vv);}
  var pool=EP(cx,wy+14,RR(R,104,116),RR(R,20,24));var rip=[];for(var k=1;k<5;k++)rip.push(EP(cx+RR(R,-10,10),wy+14,k*24,k*4.5).concat([EP(cx,wy+14,k*24,k*4.5)[0]]));
  var dock=RP(cx+RR(R,40,60),wy+4,cx+RR(R,96,110),wy+10);var ld=[[dock[0][0]+6,wy+4],[dock[0][0]+20,wy-50]];
  ladder(s,[dock[0][0]+10,wy+4],[dock[0][0]+22,wy-46],8,8);LY(s,sol,dock,1.4,90);for(var pp=dock[0][0]+4;pp<dock[1][0];pp+=12)s.push([[pp,wy+10],[pp,wy+20]]);
  A(s,vines);for(var r=0;r<rip.length;r++)behind(s,[rip[r]],sol);s.push(poly(pool));sol.push(pool);
  var pl=pool;var I=arc(cx,oy,orx,ory,PI,0).reverse().concat(cubic([cx+orx,oy],[cx+orx+20,oy+60],[cx+120,wy-30],[cx+112,wy+14],10).slice(1)).concat(arc(cx,wy+14,112,22,0,PI).slice(1)).concat(cubic([cx-112,wy+14],[cx-120,wy-30],[cx-orx-20,oy+60],[cx-orx,oy],10).slice(1));
  s.push(poly(I));var cone=[[cx-orx*0.8,oy],[cx+orx*0.8,oy],[cx+orx*0.5,wy+8],[cx-orx*1.3,wy+8]];clipIn(s,[serp(hatch(I,RR(R,3.2,3.6),RR(R,60,75)))],I,[pool,dock,cone]);
  var stal=[];for(var x=cx-orx;x<=cx+orx;x+=RR(R,6,10)){var a2=Math.acos(Math.max(-1,Math.min(1,(x-cx)/orx))),y=oy+ory*Math.sin(a2);stal.push([x,y],[x+2,y+RR(R,6,16)],[x+4,y]);}s.push(stal);
  var rock=[];for(var y2=6;y2<196;y2+=RR(R,3.4,3.8)){var row=[];for(var x2=4;x2<=296;x2+=6)row.push([x2,y2+Math.sin(x2/17+y2)*1.2]);rock.push(row);}
  behind(s,[serp(rock)],sol.concat([I]));
  var tops=[];for(var t=0;t<RI(R,4,6);t++){var tx=cx+RR(R,-orx*0.8,orx*0.8),ty=oy-RR(R,0,ory*0.6);var tr=scallop(tx,ty-10,RR(R,8,12),RR(R,6,9),8,0.12);tr.pop();tops.push(tr);}clipIn(s,tops.map(function(T){return poly(T);}),open);
  return s;});

S('Frost on a windowpane',['Jack Frost Was Here','Ferns of Ice','Minus Twelve','Breath on the Glass','Morning Before the Fire'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),x0=cx-RR(R,82,88),x1=cx+RR(R,82,88),y0=RR(R,14,20),y1=RR(R,150,156),mx=(x0+x1)/2,my=(y0+y1)/2;
  var panes=[RP(x0+6,y0+6,mx-3,my-3),RP(mx+3,y0+6,x1-6,my-3),RP(x0+6,my+3,mx-3,y1-6),RP(mx+3,my+3,x1-6,y1-6)];
  panes.forEach(function(P){var fr=[];var cs=[P[0],P[1],P[2],P[3]];for(var f=0;f<RI(R,7,9);f++){var c=pick(R,cs),a=Math.atan2(my-c[1],mx-c[0])+RR(R,-0.7,0.7),L=RR(R,26,44),tip=[c[0]+Math.cos(a)*L,c[1]+Math.sin(a)*L],mid=[c[0]+Math.cos(a+RR(R,-0.3,0.3))*L*0.5,c[1]+Math.sin(a+RR(R,-0.3,0.3))*L*0.5];
      if(Math.abs(c[0]-P[0][0])<1)c=[c[0]+1,c[1]];fr.push(fern(c,mid,tip,L));}
    for(var n=0;n<RI(R,3,5);n++){var p=[RR(R,P[0][0]+4,P[1][0]-4),RR(R,P[0][1]+4,P[2][1]-4)],st=[];for(var k=0;k<6;k++){var a2=k*PI/3;st.push(p,[p[0]+5*Math.cos(a2),p[1]+5*Math.sin(a2)]);}st.push(p);fr.push(st);}
    clipIn(s,fr,P);s.push(poly(P));});
  var sash=RP(x0,y0,x1,y1);var frame=[RP(x0,y0,x1,y1),RP(x0+6,y0+6,x1-6,y1-6)];s.push(poly(frame[0]));s.push(poly(frame[1]));s.push(rect(mx-3,y0+6,mx+3,y1-6));s.push(rect(x0+6,my-3,x1-6,my+3));sol.push(sash);
  var sill=RP(x0-10,y1,x1+10,y1+8);LY(s,sol,sill,0);s.push(rows(x0-8,x1+8,y1+2,y1+6,2));
  var kx=cx+RR(R,-50,50),cnd=RP(kx-5,y1-24,kx+5,y1);LY(s,sol,cnd,0);var flame=blob([[kx,y1-36],[kx+3,y1-28],[kx,y1-25],[kx-3,y1-28]],3);LY(s,sol,flame,0);s.push([[kx,y1-24],[kx,y1-27]]);var hold=EP(kx,y1-1,10,3);LY(s,sol,hold,1,0);
  [-1,1].forEach(function(e){var cxs=e<0?x0-4:x1+4,ce=e<0?4:296,cur=[[cxs,4],[ce,4],[ce,196],[cxs+e*0,196]];var cp=[[Math.min(cxs,ce),4],[Math.max(cxs,ce),4],[Math.max(cxs,ce),196],[Math.min(cxs,ce),196]];
    var fl=[];for(var i=0;i<6;i++){var x=Math.min(cxs,ce)+(i+0.5)*Math.abs(ce-cxs)/6;fl.push(curve([[x,6],[x+RR(R,-2,2),80],[x+e*RR(R,2,5),120],[x,194]],5));}LY(s,sol,cp,0);clipIn(s,[serp(fl)],cp);});
  var wl=[];for(var y=6;y<196;y+=RR(R,7,8))wl.push([[4,y],[296,y]]);behind(s,[serp(wl)],sol);return s;});

S('Lightning over the sea',['One Bright Second','Squall Line','Thunder Counting','Storm Off the Point','Night Strike'],function(R){
  var s=[],sol=[],hz=RR(R,132,140),cb=RR(R,58,66),bx=RR(R,110,190);
  var bolt=[],x=bx,y=cb+4;bolt.push([x,y]);while(y<hz-2){x+=RR(R,-14,14);y+=RR(R,8,14);bolt.push([x,Math.min(hz,y)]);}
  var L=[],Rr=[];bolt.forEach(function(p,i){var w=2.2*(1-i/bolt.length)+0.6;L.push([p[0]-w,p[1]]);Rr.push([p[0]+w,p[1]]);});var bp=L.concat(Rr.reverse());s.push(poly(bp));sol.push(bp);
  for(var b=0;b<RI(R,2,4);b++){var st=bolt[RI(R,1,bolt.length-3)],br=[st],bx2=st[0],by2=st[1],e=sgn(R);for(var k=0;k<RI(R,3,5);k++){bx2+=e*RR(R,6,14);by2+=RR(R,6,12);br.push([bx2,by2]);}s.push(br);}
  var cl=[[4,cb]];for(var cx=4;cx<296;cx+=RR(R,18,30)){var w=RR(R,18,30);A(cl,arc(cx+w/2,cb,w/2,RR(R,5,10),PI,0).reverse().slice(1));}cl.push([296,cb],[296,4],[4,4]);var cloud=cl.map(function(p){return [Math.min(296,p[0]),p[1]];});
  s.push(cloud.slice(0,-2));var tex=[];for(var y2=8;y2<cb+8;y2+=RR(R,3,3.6))tex.push(wave(4,296,y2,1.6,RR(R,30,50),y2));clipIn(s,[serp(tex)],cloud);
  for(var bl=0;bl<3;bl++){var yy=RR(R,16,cb-12),xx=RR(R,10,250);clipIn(s,[arc(xx+20,yy,24,8,PI,TAU)],cloud);}
  var rx=pick(R,[RR(R,10,60),RR(R,220,260)]),rain=[[rx,cb],[rx+50,cb],[rx+70,hz],[rx+20,hz]];s.push([[rx,cb+4],[rx+20,hz]]);clipIn(s,hatch(rain,RR(R,3.4,4),-70),rain);
  sol.push(cloud);var sea=[];for(var y3=hz+3;y3<196;y3+=RR(R,4.5,5.5)){var w2=[],amp=1+(y3-hz)/30;for(var x3=4;x3<=296;x3+=3){var ph=(x3/RR(R,14,18))%1;w2.push([x3,y3-amp*(ph<0.3?ph/0.3:1-(ph-0.3)/0.7)*2]);}sea.push(w2);}
  var gl=[[bx-30,hz],[bx+30,hz],[bx+50,196],[bx-50,196]];s.push([[4,hz],[296,hz]]);behind(s,[serp(sea)],[]);
  if(R()<0.85){var by=RR(R,hz+18,hz+34),bxx=pick(R,[RR(R,40,90),RR(R,210,260)]),buoy=[[bxx-6,by],[bxx-3,by-16],[bxx+3,by-16],[bxx+6,by]];LY(s,sol,buoy,1.2,0);s.push([[bxx,by-16],[bxx,by-24]]);s.push(circle(bxx,by-26,2));}
  var sky=[];for(var y4=cb+10;y4<hz-1;y4+=RR(R,4.4,5))sky.push([[4,y4],[296,y4]]);behind(s,[serp(sky)],sol.concat([rain]));
  return s;});

// ---- batch 20 Daily Super Sketch: Baker's kitchen at dawn (type 1, interior, no sky) ----
MASTER={name:'Baker\'s kitchen at dawn',titles:['Ovens Lit at Four','First Loaves Out','Flour on Everything','Before the Shop Opens','Warm Bricks, Cold Morning'],build:function(R){
  var s=[],sol=[],d=sgn(R),fy=RR(R,170,176);
  function X(x){return d>0?x:300-x;}
  function XP(P){return P.map(function(p){return [X(p[0]),p[1]];});}
  // --- table and what is on it (front) ---
  var tx0=RR(R,78,92),tx1=RR(R,226,240),tt=fy-RR(R,40,44);
  var dx=RR(R,120,140),dough=XP(blob([[dx-26,tt],[dx-22,tt-12],[dx-6,tt-18],[dx+12,tt-16],[dx+24,tt-8],[dx+26,tt]],5));s.push(curve(XP([[dx-10,tt-8],[dx,tt-12],[dx+12,tt-6]]),4));LY(s,sol,dough,0);
  var rp=XP([[dx+34,tt-4],[dx+80,tt-12],[dx+82,tt-6],[dx+36,tt+1]]);LY(s,sol,rp,1.4,10);s.push(XP([[dx+80,tt-9],[dx+92,tt-11]]));s.push(XP([[dx+22,tt-1],[dx+34,tt-2]]));
  var bdP=XP([[dx-36,tt],[dx+30,tt],[dx+34,tt+4],[dx-32,tt+4]]);LY(s,sol,bdP,0);
  var sx=RR(R,196,212),sack=XP(blob([[sx-18,tt],[sx-20,tt-24],[sx-12,tt-40],[sx-14,tt-48],[sx,tt-44],[sx+14,tt-48],[sx+12,tt-40],[sx+20,tt-24],[sx+18,tt]],4));
  s.push(XP([[sx-12,tt-40],[sx+12,tt-40]]));LY(s,sol,sack,0);clipIn(s,hatch(sack,2.2,d*60),XP(RP(sx+4,tt-48,sx+22,tt)));
  for(var r=0;r<RI(R,2,3);r++){var rx=RR(R,tx0+6,tx0+34)+r*9,roll=XP(EP(rx,tt-4,5,4));LY(s,sol,roll,0);s.push(XP([[rx-2,tt-6],[rx+2,tt-3]]));}
  var top=XP(RP(tx0,tt,tx1,tt+7));LY(s,sol,top,0);s.push(XP(rows(tx0+2,tx1-2,tt+2.3,tt+5,2.4)));
  var apr=XP(RP(tx0+4,tt+7,tx1-4,tt+14));LY(s,sol,apr,1.6,0);
  [[tx0+6,1],[tx1-12,1],[tx0+20,0],[tx1-26,0]].forEach(function(L){var lg=XP(RP(L[0],tt+14,L[0]+6,fy+(L[1]?4:-6)));LY(s,sol,lg,L[1]?0:1.5,90);});
  s.push(XP([[tx0+10,fy-10],[tx1-10,fy-10]]));
  // --- peel leaning on the oven ---
  var pk=RR(R,62,72),peel=tube(XP([[pk+70,fy+2],[pk+40,62]]),function(){return 2.2;});var blade=XP(rrect(pk+26,30,pk+54,64,6));LY(s,sol,blade,0);s.push(XP([[pk+30,52],[pk+50,52]]));LY(s,sol,peel.P,0);
  // --- shelving rack with loaves (right) ---
  var r0=RR(R,200,208),r1=RR(R,290,294),sh=[44,82,118,150];
  sh.forEach(function(y,si){var items=[];
    if(si===0){for(var b=0;b<RI(R,3,4);b++){var by=y-5-b*4.4,bg=XP(lens([r0+6+b*2,by],[r1-8-b*2,by-1],3.4));LY(s,sol,bg,0);s.push(XP(zz(r0+16+b*2,r0+70+b*2,by-1.6,by+1,9)));}}
    else if(si===1){for(var c2=0;c2<3;c2++){var bx=r0+16+c2*26,bl=XP([[bx-12,y]].concat(arc(bx,y,12,16,PI,TAU).slice(1)));LY(s,sol,bl,0);s.push(XP([[bx-6,y-12],[bx+6,y-4],[bx+6,y-12],[bx-6,y-4]]));if(c2%2)clipIn(s,hatch(bl,1.8,d*60),XP(RP(bx+3,y-18,bx+13,y)));}}
    else if(si===2){for(var c3=0;c3<2;c3++){var bx2=r0+22+c3*40;var br2=XP(scallop(bx2,y-8,19,7,5,0.18));br2.pop();br2=br2.filter(function(p){return p[1]<=y;});LY(s,sol,br2,0);s.push(XP(zz(bx2-14,bx2+14,y-12,y-4,7)));}}
    else{for(var c4=0;c4<2;c4++){var bx3=r0+20+c4*42,bk=XP([[bx3-16,y-16],[bx3+16,y-16],[bx3+12,y],[bx3-12,y]]);LY(s,sol,bk,0);s.push(XP(zz(bx3-14,bx3+14,y-15,y-1,3.4)));var lf=XP(EP(bx3,y-18,13,4));LY(s,sol,lf,0);}}
    var bd=XP(RP(r0-2,y,r1+2,y+4));LY(s,sol,bd,1.3,0);});
  [r0-2,r1-2].forEach(function(x){var P=XP(RP(x,20,x+4,fy));LY(s,sol,P,1.4,90);});
  // --- hanging rail with pans ---
  var hy=RR(R,14,18),h0=RR(R,138,146),h1=RR(R,188,196);s.push(XP([[h0,hy],[h1,hy]]));
  var px=h0+10;[['pan',9],['ladle',0],['pan',12],['whisk',0]].forEach(function(it){var hx=px;s.push(XP([[hx,hy],[hx,hy+5]]));
    if(it[0]==='pan'){var r2=it[1],pc=XP(EP(hx,hy+12+r2+6,r2,r2));s.push(XP([[hx,hy+5],[hx,hy+12]]));var hd=XP(RP(hx-1.5,hy+5,hx+1.5,hy+14));LY(s,sol,hd,0);LY(s,sol,pc,0);clipIn(s,hatch(pc,1.6,60),XP(RP(hx+r2*0.3,hy,hx+r2,hy+40)));px+=r2*2+6;}
    else if(it[0]==='ladle'){s.push(XP([[hx,hy+5],[hx,hy+34]]));var lb=XP([[hx-6,hy+34]].concat(arc(hx,hy+34,6,6,PI,0).reverse().slice(1)).concat([[hx+6,hy+34]]));LY(s,sol,lb,1.2,0);px+=14;}
    else{s.push(XP([[hx,hy+5],[hx,hy+18]]));var wl=[[hx,hy+18]];for(var w=-2;w<=2;w++){var aa=arc(hx,hy+30,2.6*Math.abs(w)+1,12,-PI/2,PI/2).map(function(p){return [w<0?2*hx-p[0]:p[0],p[1]];});A(wl,aa);A(wl,aa.slice().reverse());}s.push(XP(wl));px+=14;}});
  // --- window (no sky: frosted glass with glint lines) ---
  var wx0=RR(R,140,146),wx1=RR(R,184,190),wy0=RR(R,52,58),wy1=RR(R,100,106),wmx=(wx0+wx1)/2;var wn=XP(RP(wx0,wy0,wx1,wy1));
  var glints=[];for(var g=0;g<2;g++){var gx=wx0+6+g*9;glints.push(XP([[gx,wy0+6],[gx+10,wy0+20]]));}A(s,glints);s.push(XP([[wmx,wy0],[wmx,wy1]]));s.push(XP([[wx0,(wy0+wy1)/2],[wx1,(wy0+wy1)/2]]));LY(s,sol,wn,0);s.push(XP(rect(wx0-4,wy1,wx1+4,wy1+4)));
  var sill=XP(RP(wx0-6,wy1,wx1+6,wy1+4));sol.push(sill);var pot=XP([[wmx-8,wy1],[wmx-6,wy1-10],[wmx+6,wy1-10],[wmx+8,wy1]]);LY(s,sol,pot,1.3,90);var herb=XP(scallop(wmx,wy1-18,9,8,8,0.15));s.push(herb);sol.push(herb.slice(0,-1));
  // --- brick oven (left) ---
  var ox0=6,ox1=RR(R,124,130),oc=(ox0+ox1)/2,ly=RR(R,124,130);
  var mouth=XP(archP(oc,ly-2,RR(R,24,28),RR(R,10,14)));
  var flames=[];for(var fl=0;fl<RI(R,4,6);fl++){var fxx=oc-18+fl*9+RR(R,-2,2),fh=RR(R,12,26),F=XP(blob([[fxx-5,ly-2],[fxx-3,ly-fh*0.5],[fxx+RR(R,-2,2),ly-fh],[fxx+3,ly-fh*0.55],[fxx+5,ly-2]],4));flames.push(F);s.push(poly(F));}
  var lg2=XP(RP(oc-20,ly-6,oc+20,ly-2));s.push(poly(lg2));clipIn(s,[serp(hatch(mouth,2,90))],XP(RP(oc-40,ly-60,oc+40,ly-27)),[]);s.push(poly(mouth));sol.push(mouth);
  var store=XP(archP(oc,fy-2,RR(R,26,30),RR(R,8,12)));var logs=[];for(var lr=0;lr<2;lr++)for(var lc=0;lc<4-lr;lc++){var lx=oc-16+lc*10+lr*5,lyy=fy-7-lr*9,le=XP(EP(lx,lyy,4.6,4.6));logs.push(le);s.push(poly(le));}
  clipIn(s,[serp(hatch(store,2.2,90))],XP(RP(oc-40,fy-60,oc+40,fy-25)),[]);s.push(poly(store));sol.push(store);
  var slab=XP(RP(ox0,ly,ox1+4,ly+8));LY(s,sol,slab,2,0);
  var body=XP([[ox0,fy]].concat([[ox0,52]]).concat(arc(oc,52,(ox1-ox0)/2,22,PI,TAU).slice(1)).concat([[ox1,fy]]));
  LY(s,sol,body,0);clipIn(s,[XP(brickS(ox0,26,ox1,fy,RR(R,12,14),RR(R,6,7)))],body,[mouth,store,slab]);
  var hood=XP([[ox0+12,34],[ox1-12,34],[oc+18,4],[oc-18,4]]);LY(s,sol,hood,0);s.push(XP(rows(oc-14,oc+14,8,30,4).map(function(p){var t=(p[1]-4)/30;return [oc+(p[0]-oc)*(1+t*1.6),p[1]];})));
  var shade=XP([[ox1-26,52],[ox1,52],[ox1,fy],[ox1-26,fy]]);
  // --- room: floor tiles and plank wall ---
  var fl2=[];floorS(fl2,R,fy,RI(R,14,18));behind(s,fl2,sol);
  var wall=[];for(var y=6;y<fy-2;y+=RR(R,10.5,11.5))wall.push([[4,y],[296,y]]);behind(s,[serp(wall)],sol);
  behind(s,[[[4,fy],[296,fy]]],sol);
  return s.filter(function(st){var l=0;for(var i=1;i<st.length;i++)l+=Math.hypot(st[i][0]-st[i-1][0],st[i][1]-st[i-1][1]);return l>=4;});}};

var NOTES20="Batch 20 (Nov 30). Review of Nov 28-29 plays: Tree rings up close (Super Sketch, type 2) was the best Super Sketch yet, dense and readable for all 20 minutes; Redwood grove (type 4) read as trunks but its ferns and diagonal light shafts turned to clutter. Strong: atlas moth, dragon tree, caboose, cheese wheels, rondavels, dahlias, theodolite, Newton's cradle, tubular bells, lenticular cloud, crab pots. Weak: weaver nests (long connector), Brussels sprout stalk (read as a skewer), washtub bass, sousaphone, mandrill and orangutan faces, wild boar lost in vertical stripes. New lessons: spots on animals (dalmatian, cheetah, whale shark) must sit on light body rows or the planner links them with ugly connectors (spots(...,gap)); sand needs straight widening rows (sandFlat), wavy rows read as sea; vary still-life walls (wallT). Kept: one line, extras touching; behind()/clipIn(); bold animal silhouettes; never LY() an open zigzag; planner time grows with stroke count squared, so merge tiny strokes. Daily Super Sketch: Baker's kitchen at dawn, an interior with no sky (type 1); previous two were Redwood grove (type 4) and Tree rings (type 2).";
return {number:20,startedOn:"2026-11-30",notes:NOTES20,master:MASTER||undefined,subjects:SUBJ};
})();
