// Endless Etch — batch 31. 48 subjects for 2026-12-11 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

var NOTES31="Batch 31 (Dec 11). Review of Dec 9-10 plays: strongest were frontal buildings and rooms again: upright piano, orangery, wreath on a door, church bell frame, root cellar, underground cistern, general store, angelfish. Weak: the Farmers' market Super Sketch (a grid of stalls that never resolved over 20 minutes; top-down scenes need big simple shapes), toy ark, millipede, cricket, stoat, sheepdog with tiny sheep; sparse: pony and foal, milking stool, crepe, cattle egret. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); scale small creatures up; long slanted hatch over many short strokes; spirals not hatched rings; never clip a zigzag to a box smaller than itself; HX with holes splits every row into strokes (stove hatch 420 -> 345 strokes by hatching a plain strip); never hatch with gap 0; inner petals/rings first when layering front to back; heartLeaf is tiny, build big leaves by hand. Daily Super Sketch: Ship's galley, an interior with no sky (type 1); previous two were Printer's type case (type 2) and Farmers' market from above (type 3).";
// ---- batch 31 ----
// ---- batch 31 helpers ----
// bell shape (handbell / cowbell): mouth at b, top at b-h, half-widths w0 (top) w1 (mouth)
function bellP(cx,b,h,w0,w1,flare){flare=flare||3;return [[cx-w0,b-h]].concat(quad([cx-w0,b-h],[cx-w0-1,b-h*0.4],[cx-w1-flare,b],10).slice(1)).concat([[cx+w1+flare,b]]).concat(quad([cx+w1+flare,b],[cx+w0+1,b-h*0.4],[cx+w0,b-h],10).slice(1));}
// round sleigh bell with slot
function jingle(s,sol,cx,cy,r){var P=EP(cx,cy,r,r);LY(s,sol,P,0);s.push([[cx-r*0.7,cy+r*0.15],[cx+r*0.7,cy+r*0.15]]);s.push(EP(cx-r*0.35,cy-r*0.35,r*0.2,r*0.2).concat([[cx-r*0.15,cy-r*0.35]]));shadeE(s,cx,cy,r,r,0.9,0,1,0.2);return P;}
// a framed picture/sign on the wall (filled with rows)
function frameW(s,sol,x0,y0,x1,y1){var P=RP(x0,y0,x1,y1);LY(s,sol,P,0);s.push(rect(x0+3,y0+3,x1-3,y1-3));s.push(rows(x0+5,x1-5,y0+6,y1-5,3));return P;}

// ---- batch 31 chunk A: objects, household, food ----
S('Slide rule and drafting set',['Three Decimal Places','Before the Calculator','Hairline and Compass','Night Shift, Drawing Office','Measured Twice'],function(R){
  var s=[],sol=[],f=sgn(R);
  // slide rule across the front: cursor in front, body, slide, scales
  var y0=RR(R,132,140),x0=RR(R,18,30),x1=x0+RR(R,228,240),cu=RR(R,x0+70,x1-70);
  var C=RP(cu-8,y0-5,cu+8,y0+32);LY(s,sol,C,0);s.push([[cu,y0-5],[cu,y0+32]]);s.push([[cu-8,y0+2],[cu+8,y0+2]]);s.push([[cu-8,y0+25],[cu+8,y0+25]]);
  var B=RP(x0,y0,x1,y0+27);LY(s,sol,B,0);
  var d=[[[x0,y0+9],[x1,y0+9]],[[x0,y0+18],[x1,y0+18]],comb(x0+6,x1-6,y0+9,2.6,3.2),comb(x0+6,x1-6,y0+9,5,16),comb(x0+6,x1-6,y0+18,-2.6,3.2),comb(x0+6,x1-6,y0+18,-5,16),comb(x0+6,x1-6,y0+27,3,4.4)];
  A(d,hatch(RP(x0,y0+21,x1,y0+27),1.1,0));behind(s,d,[C]);s.push([[x1,y0+9],[x1+RR(R,6,14),y0+9],[x1+RR(R,6,14),y0+18],[x1,y0+18]]);
  // set square with its triangular window
  var sx=f>0?RR(R,176,196):RR(R,104,124),sy=y0-2,sw=RR(R,74,84),sh=RR(R,78,88),dx=f;
  var T=[[sx,sy],[sx+dx*sw,sy],[sx,sy-sh]],I=[[sx+dx*12,sy-9],[sx+dx*(sw-30),sy-9],[sx+dx*12,sy-sh+34]];
  LY(s,sol,T,0);s.push(poly(I));HX(s,[T,I],2.2,f*45);s.push(comb(sx+dx*4,sx+dx*(sw-4),sy,3,5));
  // compass standing on the paper, its arc drawn round the needle
  var hx=sx-dx*RR(R,64,80),hy=RR(R,26,34),nx=hx-dx*RR(R,22,30),lx=hx+dx*RR(R,20,28),py=sy-6;
  LY(s,sol,EP(hx,hy-6,3,4),0);s.push([[hx,hy-10],[hx,hy-18]]);LY(s,sol,EP(hx,hy,6,6),0.9,0);
  limb(s,sol,[[hx,hy],[lerp([hx,hy],[nx,py],0.5)[0],lerp([hx,hy],[nx,py],0.5)[1]],[nx,py]],2.6,1,0,0);
  limb(s,sol,[[hx,hy],[lerp([hx,hy],[lx,py-10],0.5)[0],lerp([hx,hy],[lx,py-10],0.5)[1]],[lx,py-10]],2.6,2,1,30);LY(s,sol,[[lx-2,py-10],[lx+2,py-10],[lx,py]],0);
  var rr=Math.abs(lx-nx);
  // paper with a drawn floor plan, the drafting board around it
  var P=RP(12,8,288,y0+48),bg=[];bg.push(arc(nx,py,rr,rr*0.9,PI*1.05,PI*1.95));
  var gx=RR(R,30,60),gw=RR(R,150,180),gy=RR(R,20,28),gh=RR(R,70,86);bg.push(rect(gx,gy,gx+gw,gy+gh));bg.push(rect(gx+3,gy+3,gx+gw-3,gy+gh-3));
  var mx=gx+gw*RR(R,0.35,0.55);bg.push([[mx,gy+3],[mx,gy+gh-3]]);bg.push([[gx+3,gy+gh*0.55],[mx,gy+gh*0.55]]);bg.push([[mx,gy+gh*0.4],[gx+gw-3,gy+gh*0.4]]);
  bg.push(arc(mx,gy+gh*0.55,12,12,-PI/2,0));bg.push(comb(gx,gx+gw,gy-6,-3,10));bg.push([[gx,gy-6],[gx+gw,gy-6]]);
  for(var i=0;i<3;i++)bg.push(rect(gx+gw-40+i*12,gy+gh-14,gx+gw-32+i*12,gy+gh-6));
  bg.push(rect(220,y0+30,284,y0+46));bg.push(rows(224,280,y0+33,y0+44,3));bg.push(poly(P));
  HX(bg,[RP(4,4,296,196),P],RR(R,3.2,3.8),RR(R,30,60)*sgn(R));behind(s,bg,sol);return s;});

S('Cowbells on a barn hook',['Brought Down for Winter','Five Voices, Resting','Alpine Summer Hung Up','Leather and Iron','Quiet Until May'],function(R){
  var s=[],sol=[],n=RI(R,3,5),f=sgn(R),py=RR(R,40,48),x0=RR(R,40,60),x1=300-x0;
  // iron hook rail with pegs, bells hanging on leather straps at different lengths
  var rail=RP(x0-14,py-6,x1+14,py+2);
  for(var i=0;i<n;i++){var cx=x0+(x1-x0)*(i+0.5)/n+RR(R,-6,6),sz=RR(R,0.8,1.2)*(i%2?0.85:1.05),L=RR(R,30,60),b=py+L+44*sz,h=40*sz,w0=12*sz,w1=20*sz;
    var bell=bellP(cx,b,h,w0,w1,2);LY(s,sol,bell,0);clipIn(s,[zz(cx+f*w0*0.2,cx+f*(w1+4),b-h,b,1.8)],bell,[]);s.push([[cx-w1-1,b-5],[cx+w1+1,b-5]]);
    s.push([[cx,b],[cx+RR(R,-2,2),b+5]]);s.push(EP(cx,b+7,2.4,2.4).concat([[cx+2.4,b+7]]));
    var st=[[cx-5,b-h],[cx-5,py+4],[cx+5,py+4],[cx+5,b-h]];LY(s,sol,st,0);s.push([[cx,py+6],[cx,b-h]]);s.push(comb(cx-5,cx+5,py+14,-0.01,3).slice(0,1));
    for(var y=py+12;y<b-h-2;y+=RR(R,8,12))s.push(EP(cx,y,1.4,1.4).concat([[cx+1.4,y]]));
    LY(s,sol,EP(cx,py+1,4,4),0);}
  LY(s,sol,rail,1.6,0);
  // barn boards behind: vertical planks with knots, a pitchfork leaning at one end
  var fx=f>0?RR(R,262,280):RR(R,20,38),bg=[];bg.push([[fx,190],[fx+f*8,60]]);bg.push([[fx+f*8,60],[fx+f*8-6,40],[fx+f*8,60],[fx+f*8+6,40]]);
  var gy=RR(R,182,188);bg.push([[4,gy],[296,gy]]);H(bg,RP(4,gy,296,196),2.4,20);
  for(var x=4;x<296;x+=RR(R,16,22)){bg.push([[x,4],[x,gy]]);if(R()<0.4){var ky=RR(R,70,170);bg.push(EP(x+8,ky,2,4).concat([[x+10,ky]]));}}
  A(bg,hatch(RP(4,4,296,gy),RR(R,3.6,4.4),RR(R,80,88)));behind(s,bg,sol);return s;});

S('Sleigh bells on a strap',['Hung by the Door','Ring on Every Opening','Twelve Bright Shells','Old Harness Leather','Winter Arrival Chime'],function(R){
  var s=[],sol=[],f=sgn(R),n=RI(R,8,11),top=RR(R,18,26),L=RR(R,150,162),x=RR(R,130,170);
  // the strap hangs from a door handle, curving a little, bells riveted along it
  var sp=curve([[x,top],[x+f*RR(R,6,14),top+L*0.35],[x-f*RR(R,4,12),top+L*0.7],[x+f*RR(R,2,8),top+L]],8);
  var t=tube(sp,function(){return 5;});
  for(var i=0;i<n;i++){var p=sp[Math.floor((i+0.6)/n*(sp.length-1))],r=RR(R,8.5,10),side=i%2?1:-1;jingle(s,sol,p[0]+side*7,p[1],r);}
  LY(s,sol,t.P,0);s.push(sp);LY(s,sol,EP(x,top-4,6,8),0);s.push([[x-2,top-12],[x-2,4]]);
  // door: panels, handle, a wreath hook, door frame and a coat on the next peg
  var dx=x-f*RR(R,40,56),bg=[];
  bg.push([[x-6,top-4],[x+f*60,top-4]]);bg.push(EP(x+f*60,top-4,4,4));
  [[0.08,0.45],[0.55,0.92]].forEach(function(v){bg.push(rect(f>0?dx+RR(R,4,8):dx-130,v[0]*200,f>0?dx+130:dx-RR(R,4,8),v[1]*200));});
  bg.push([[dx,4],[dx,196]]);bg.push([[dx-f*10,4],[dx-f*10,196]]);H(bg,f>0?RP(dx-10,4,dx,196):RP(dx,4,dx+10,196),1.6,90);
  A(bg,hatch(f>0?RP(dx,4,296,196):RP(4,4,dx,196),RR(R,5,6),90));
  var wy=f>0?RP(4,4,dx-10,196):RP(dx+10,4,296,196);A(bg,hatch(wy,RR(R,3.5,4.2),RR(R,30,50)));behind(s,bg,sol);return s;});

S('Hand bells on a table',['Choir Before the Carol','Eight Notes in a Row','Gloves On','Polished for Sunday','Low C to High C'],function(R){
  var s=[],sol=[],ty=RR(R,150,158),n=RI(R,6,8),x0=RR(R,24,36),x1=300-x0;
  // a row of hand bells on felt, biggest to smallest, each with handle and clapper
  for(var i=0;i<n;i++){var t=i/(n-1),sz=1.2-t*0.55,cx=x0+(x1-x0)*t+RR(R,-3,3),b=ty+RR(R,2,6),h=36*sz,w1=16*sz,w0=7*sz;
    var bl=bellP(cx,b,h,w0,w1,3*sz);LY(s,sol,bl,0);clipIn(s,[zz(cx+w0*0.2,cx+w1+4,b-h,b,1.6)],bl,[]);s.push(arc(cx,b,w1+3*sz,2.5,0,PI));
    var hd=lathe(cx,[b-h-26*sz,b-h-20*sz,b-h-4,b-h],[3.5*sz,4.5*sz,3*sz,5*sz]);LY(s,sol,hd,1,90);s.push(EP(cx,b-h-30*sz,5*sz,5*sz).concat([[cx+5*sz,b-h-30*sz]]));}
  // felt cloth over the table, music stand and a pair of white gloves
  var gl=[[x0+10,ty+18],[x0+40,ty+16],[x0+44,ty+24],[x0+12,ty+28]];LY(s,sol,gl,0);s.push(comb(x0+40,x0+46,ty+20,-2,2));
  var felt=[[8,ty-4],[292,ty-4],[296,ty+30],[4,ty+30]];LY(s,sol,felt,0);s.push(fringe(4,296,ty+30,RR(R,4,6),3,R));
  var bg=[];var ms=RR(R,110,190);bg.push(poly([[ms-40,44],[ms+40,40],[ms+42,80],[ms-38,84]]));bg.push(rows(ms-34,ms+34,50,76,5));bg.push([[ms,84],[ms,ty-4]]);
  behind(s,bg,sol);return onT(s,R,ty-4,sol);});

S('Hall tree with coats',['Everyone Is Home','Scarves on the Hooks','Boots Below, Hats Above','Coming In from the Cold','Front Hall, December'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),cx=RR(R,120,180),f=sgn(R);
  // a scarf, a coat and a hat on the hooks; hall tree frame with bench and mirror
  var hy=RR(R,46,52),ww=RR(R,60,70);
  var coat=[[cx+f*ww*0.6,hy],[cx+f*(ww*0.6+16),hy+10],[cx+f*(ww*0.6+20),hy+90],[cx+f*(ww*0.6-14),hy+94],[cx+f*(ww*0.6-12),hy+10]];LY(s,sol,coat,0);
  clipIn(s,[zz(cx+f*(ww*0.6-14),cx+f*(ww*0.6+22),hy,hy+96,RR(R,2.4,3))],coat,[]);for(var b=0;b<4;b++)s.push(EP(cx+f*ww*0.6+f*2,hy+22+b*16,1.4,1.4));
  var sc=[[cx-f*ww*0.5-4,hy],[cx-f*ww*0.5+4,hy],[cx-f*ww*0.5+6,hy+70],[cx-f*ww*0.5-6,hy+70]];LY(s,sol,sc,0);s.push(rows(cx-f*ww*0.5-5,cx-f*ww*0.5+5,hy+10,hy+64,6));s.push(fringe(cx-f*ww*0.5-6,cx-f*ww*0.5+6,hy+70,5,2,R));
  var hat=[[cx-14,hy-8],[cx-10,hy-24],[cx+10,hy-24],[cx+14,hy-8]];LY(s,sol,hat,1.4,0);LY(s,sol,EP(cx,hy-8,22,4),0);
  // boots on the floor
  var bx=cx+f*RR(R,30,50);[0,14].forEach(function(o){var B=[[bx+o,fy],[bx+o,fy-26],[bx+o+9,fy-26],[bx+o+9,fy-8],[bx+o+18,fy-6],[bx+o+18,fy]];LY(s,sol,B,1.6,f*20);});
  var M=EP(cx,hy+48,22,28);LY(s,sol,M,0);clipIn(s,[[[cx-14,hy+30],[cx-2,hy+24]],[[cx-12,hy+44],[cx+8,hy+30]]],M,[]);
  var seat=RP(cx-ww,fy-44,cx+ww,fy-36);LY(s,sol,seat,0);s.push(RP(cx-ww+4,fy-36,cx+ww-4,fy-8));s.push(rows(cx-ww+8,cx+ww-8,fy-32,fy-12,4));
  var fr=[[cx-ww,fy],[cx-ww,hy-10],[cx-ww+8,hy-20],[cx+ww-8,hy-20],[cx+ww,hy-10],[cx+ww,fy]];s.push(fr);s.push([[cx-ww+6,fy],[cx-ww+6,hy-8],[cx+ww-6,hy-8],[cx+ww-6,fy]]);
  [-0.5,0,0.6].forEach(function(t){s.push([[cx+t*ww*f,hy-6],[cx+t*ww*f,hy+2],[cx+t*ww*f+3,hy+4]]);});
  sol.push(poly(fr));H(s,[[cx-ww,hy+60],[cx-ww+6,hy+60],[cx-ww+6,fy],[cx-ww,fy]],1.4,90);
  return room(s,R,fy,sol);});

S('Washstand with a pitcher',['Morning Water, Cold','Marble Top, Painted Bowl','Before the Plumbing','Guest Room, 1890','Pour and Splash'],function(R){
  var s=[],sol=[],fy=RR(R,178,184),cx=RR(R,130,170),w=RR(R,66,74),ty=fy-RR(R,66,72);
  // pitcher standing in the basin, towel on the rail, soap dish
  var bx=cx+RR(R,-10,10),pb=ty-6;
  var pit=lathe(bx,[pb-62,pb-56,pb-40,pb-20,pb],[11,9,15,18,12]);LY(s,sol,pit,0);clipIn(s,[zz(bx+5,bx+22,pb-62,pb,1.8)],pit,[]);
  s.push(arc(bx,pb-40,15,4,0,PI));s.push(arc(bx,pb-20,18,4,0,PI));LY(s,sol,[[bx-11,pb-62],[bx-22,pb-66],[bx-12,pb-56]],0);
  var hd=arc(bx+18,pb-42,10,16,-PI/2,PI/2);s.push(hd);
  var basin=[[bx-38,ty-14]].concat(arc(bx,ty-14,38,14,PI,0).reverse().slice(0)).concat([[bx+38,ty-14]]);basin=[[bx-38,ty-14]].concat(arc(bx,ty-14,38,12,0,PI).reverse());LY(s,sol,basin,0);s.push(EP(bx,ty-14,38,5));s.push(wave(bx-30,bx+30,ty-8,1,14));
  var sd=EP(cx+f2(cx)*(w-16),ty-3,10,3);LY(s,sol,sd,0);LY(s,sol,EP(cx+f2(cx)*(w-16),ty-6,6,3),1,0);
  // marble top, splashback, cabinet with doors and a towel on the side rail
  var top=RP(cx-w-4,ty-4,cx+w+4,ty+2);LY(s,sol,top,0);clipIn(s,[curve([[cx-w,ty-2],[cx-20,ty],[cx+10,ty-3],[cx+w,ty]],5)],top,[]);
  var sb=[[cx-w,ty-4],[cx-w,ty-36]].concat(arc(cx,ty-36,w,16,PI,TAU).slice(1)).concat([[cx+w,ty-4]]);LY(s,sol,sb,0);
  var tw=[[cx-w-10,ty+10],[cx-w-2,ty+10],[cx-w-2,ty+50],[cx-w-10,ty+54]];LY(s,sol,tw,0);s.push(rows(cx-w-10,cx-w-2,ty+38,ty+50,3));
  var cab=RP(cx-w,ty+2,cx+w,fy-6);LY(s,sol,cab,0);s.push(rect(cx-w+6,ty+8,cx-3,fy-12));s.push(rect(cx+3,ty+8,cx+w-6,fy-12));
  s.push(rect(cx-w+10,ty+12,cx-7,fy-16));s.push(rect(cx+7,ty+12,cx+w-10,fy-16));s.push(EP(cx-7,ty+36,1.5,1.5));s.push(EP(cx+7,ty+36,1.5,1.5));
  H(s,RP(cx+w-6,ty+2,cx+w,fy-6),1.2,90);[cx-w+4,cx+w-4].forEach(function(x){s.push([[x,fy-6],[x,fy]]);});
  frameW(s,sol,cx-26,22,cx+26,ty-58>60?ty-58:60);
  function f2(c){return c>150?-1:1;}
  return room(s,R,fy,sol,pick(R,['stripes','diag']));});

S('Hot water bottle on a quilt',['Slipped Under the Covers','Kettle Warm','Feet First','Patchwork and Rubber','The Coldest Night'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,130,170),cy=RR(R,96,108),a=RR(R,-0.35,0.35);
  // the bottle in its knitted cover, lying across the quilt
  var body=rot(rrect(cx-58,cy-34,cx+44,cy+34,16),cx,cy,a),neck=rot(RP(cx+44,cy-12,cx+64,cy+12),cx,cy,a),cap=rot(RP(cx+64,cy-14,cx+74,cy+14),cx,cy,a);
  LY(s,sol,cap,0);clipIn(s,[zz(cx+60,cx+80,cy-20,cy+20,2)].map(function(st){return rot(st,cx,cy,a);}),cap,[]);
  LY(s,sol,neck,0);s.push(rot([[cx+44,cy-6],[cx+64,cy-6]],cx,cy,a));
  LY(s,sol,body,0);var kn=[];for(var x=cx-50;x<cx+40;x+=6){var c=[];for(var y=cy-30;y<=cy+30;y+=4)c.push([x+(Math.floor((y-cy)/4)%2?2:-2),y]);kn.push(c);}clipIn(s,[serp(kn)].map(function(st){return rot(st,cx,cy,a);}),body,[]);
  var heart=rot(heartLeaf(cx-8,cy,12,0),cx,cy,0);s.push(rot(rect(cx-40,cy-24,cx+30,cy+24),cx,cy,a));
  // quilt: patchwork squares with stitch lines, folded edge and the pillow at the top
  var bg=[],g=RR(R,26,32),pl=f>0?RP(4,4,140,36):RP(160,4,296,36);
  bg.push(rrect(pl[0][0],pl[0][1],pl[2][0],pl[2][1]+10,8));bg.push(rows(pl[0][0]+8,pl[2][0]-8,10,40,6));
  var fold=[[4,48],[296,42]];bg.push(fold);bg.push([[4,54],[296,48]]);
  for(var y=58;y<196;y+=g){bg.push([[4,y],[296,y]]);var row=Math.round(y/g);for(var x=4+(row%2)*g/2;x<296;x+=g){bg.push([[x,y],[x,Math.min(196,y+g)]]);var k=Math.floor(R()*4);
      if(k===0)A(bg,hatch(RP(x+3,y+3,Math.min(293,x+g-3),Math.min(193,y+g-3)),2.4,45));else if(k===1)bg.push(EP(x+g/2,y+g/2,g*0.25,g*0.25));else if(k===2)A(bg,hatch(RP(x+3,y+3,Math.min(293,x+g-3),Math.min(193,y+g-3)),3,0));}}
  behind(s,bg,sol);return s;});

S('Advent calendar house',['Door Number Eleven','Thirteen Still Shut','A Window a Day','Counting to Christmas Eve','Small Paper Doors'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),gy=RR(R,166,172),w=RR(R,96,106),eh=RR(R,86,96),open=RI(R,8,12);
  // a cardboard house with numbered little doors in rows; the opened ones swing out
  var front=RP(cx-w,gy-eh,cx+w,gy),roof=[[cx-w-10,gy-eh],[cx,gy-eh-56],[cx+w+10,gy-eh]];
  var cols=6,rowsN=4,dw=(2*w-24)/cols,dh=(eh-20)/rowsN,k=0,ord=[];for(var i=0;i<24;i++)ord.push(i);
  for(var r=0;r<rowsN;r++)for(var c=0;c<cols;c++){var x=cx-w+12+c*dw,y=gy-eh+10+r*dh,num=(c*7+r*5)%24+1,d=RP(x+3,y+3,x+dw-3,y+dh-3);
    if(num<=open){var flap=[[x+3,y+3],[x-2,y+6],[x-2,y+dh],[x+3,y+dh-3]];LY(s,sol,flap,0);s.push(poly(d));H(s,d,1.6,45);}else{s.push(poly(d));
      var p=[];for(var q=0;q<(num>9?2:1);q++){var ox=x+dw/2-(num>9?3:0)+q*6;p.push([ox-1.5,y+dh/2-4],[ox+1.5,y+dh/2-4],[ox,y+dh/2+4]);}s.push(p);}}
  LY(s,sol,front,0);var rd=EP(cx,gy-eh-26,10,10);s.push(poly(rd));s.push(rows(cx-8,cx+8,gy-eh-32,gy-eh-20,3));
  LY(s,sol,roof,0);HX(s,[roof,rd],2.2,RR(R,20,40));
  var ch=[[cx+w*0.5,gy-eh-24],[cx+w*0.5,gy-eh-46],[cx+w*0.5+14,gy-eh-46],[cx+w*0.5+14,gy-eh-14]];LY(s,sol,ch,1.4,90);
  // snow drift along the bottom of the card, stars on a ribbon above; on a windowsill
  var sn=[[cx-w-10,gy]].concat(bumps(cx-w-10,cx+w+10,gy,6,12));s.push(sn);
  var bg=[];var sill=RR(R,176,182);tableS(bg,R,sill,'none');bg.push(rect(20,10,280,sill-2));bg.push([[150,10],[150,sill-2]]);bg.push([[20,sill*0.45],[280,sill*0.45]]);
  A(bg,hatch(RP(24,14,276,sill-6),RR(R,6,8),RR(R,30,50)));A(bg,hatch(RP(4,4,20,sill),2.6,90));A(bg,hatch(RP(280,4,296,sill),2.6,90));
  behind(s,bg,sol);return s;});

S('Wooden train set',['Figure-Eight on the Rug','Clack Over the Join','Tunnel Behind the Sofa','Maple Rails, Red Engine','Last Car Coupled'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,118,126),rx=RR(R,118,128),ry=RR(R,48,56),f=sgn(R);
  // a ring of grooved track on the rug, an engine and two cars on the near side
  var ex=cx+f*RR(R,-30,10),ey=cy+ry,sc=RR(R,1,1.15);
  function car(x,load){var b=RP(x-18*sc,ey-26*sc,x+18*sc,ey-6*sc);if(load==='logs'){for(var i=0;i<3;i++){var L=RP(x-20*sc,ey-34*sc+i*-0,x+20*sc,ey-28*sc);}LY(s,sol,EP(x-12*sc,ey-32*sc,5*sc,5*sc),0);LY(s,sol,EP(x,ey-32*sc,5*sc,5*sc),0);LY(s,sol,EP(x+12*sc,ey-32*sc,5*sc,5*sc),0);}
    else{[[-10,0],[2,-4],[10,2]].forEach(function(o){LY(s,sol,RP(x+o[0]*sc-6*sc,ey-38*sc+o[1],x+o[0]*sc+6*sc,ey-26*sc),1.2,45);});}
    tyre(s,sol,x-10*sc,ey-5*sc,5*sc,1);tyre(s,sol,x+10*sc,ey-5*sc,5*sc,1);LY(s,sol,b,0);s.push(rows(x-16*sc,x+16*sc,ey-22*sc,ey-10*sc,4));return b;}
  var e=ex,o=f*44*sc;
  tyre(s,sol,e-12*sc,ey-6*sc,7*sc,1);tyre(s,sol,e+10*sc,ey-6*sc,7*sc,1);
  var cab=RP(e-f*24*sc,ey-48*sc,e-f*4*sc,ey-12*sc);LY(s,sol,[[e-f*28*sc,ey-48*sc],[e,ey-52*sc],[e,ey-48*sc]],0);LY(s,sol,cab,0);s.push(rect(e-f*20*sc,ey-42*sc,e-f*10*sc,ey-32*sc));
  var boil=RP(e-f*4*sc,ey-34*sc,e+f*26*sc,ey-12*sc);LY(s,sol,EP(e+f*26*sc,ey-23*sc,4*sc,11*sc),0);LY(s,sol,boil,0);s.push(comb(e,e+f*24*sc,ey-34*sc,-22*sc,8*sc));
  LY(s,sol,lathe(e+f*16*sc,[ey-50*sc,ey-46*sc,ey-34*sc],[7*sc,5*sc,4*sc]),1,90);
  car(e-o,'logs');car(e-2*o,'blocks');s.push([[e-f*24*sc,ey-12*sc],[e-o+f*18*sc,ey-12*sc]]);s.push([[e-o-f*18*sc,ey-12*sc],[e-2*o+f*18*sc,ey-12*sc]]);
  // track ring with grooves and a bridge piece on the far side, rug fringe
  var bg=[],o1=EP(cx,cy,rx,ry),i1=EP(cx,cy,rx-14,ry-12);bg.push(poly(o1));bg.push(poly(i1));bg.push(poly(EP(cx,cy,rx-5,ry-4)));bg.push(poly(EP(cx,cy,rx-9,ry-8)));
  for(var t=0;t<TAU;t+=TAU/RI(R,10,14))bg.push([[cx+rx*Math.cos(t),cy+ry*Math.sin(t)],[cx+(rx-14)*Math.cos(t),cy+(ry-12)*Math.sin(t)]]);
  var bx=cx+RR(R,-40,40);bg.push(poly([[bx-26,cy-ry-2],[bx-16,cy-ry-22],[bx+16,cy-ry-22],[bx+26,cy-ry-2]]));bg.push(arc(bx,cy-ry-2,12,12,PI,TAU));
  var tr=[[cx-rx*0.4,cy-6],[cx-rx*0.4,cy-40],[cx-rx*0.4+18,cy-48],[cx-rx*0.4+36,cy-40],[cx-rx*0.4+36,cy-6]];bg.push(tr);A(bg,hatch(tr,2,60));
  var trk=bg;bg=[];var rug=rrect(8,cy-ry-34,292,194,10);bg.push(poly(rug));A(bg,hatch(rug,RR(R,4,5),RR(R,15,35)*sgn(R)));
  behind(s,trk,sol);behind(s,bg,sol.concat([o1]));var fl=[];floorS(fl,R,cy-ry-40,RI(R,14,18));behind(s,fl,sol.concat([rug]));behind(s,[rows(4,296,6,cy-ry-46,RR(R,7,8))],sol.concat([rug]));return s;});

S('Snow chains on a tyre',['Before the Pass','Chained Up at the Turnout','Link by Link','Grip on Ice','Mountain Road, 6 A.M.'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,110,118),r=RR(R,62,68);
  // the tyre face-on, chain ladder across the tread, rim and nuts, mud flap and wheel arch
  var T=EP(cx,cy,r,r),rim=EP(cx,cy,r*0.6,r*0.6);
  var ch=[];for(var a=-1.3;a<=1.3;a+=0.26){var x=cx+r*Math.sin(a)*0.98,c=[];for(var y=cy-r*Math.cos(a)*0.98+2;y<cy+r*Math.cos(a)*0.98-2;y+=4)c.push([x-1.5,y],[x+1.5,y+2]);ch.push(c);}
  var ring=[];for(var t=0;t<TAU;t+=0.12)ring.push([cx+r*0.66*Math.cos(t),cy+r*0.66*Math.sin(t)],[cx+r*0.7*Math.cos(t+0.06),cy+r*0.7*Math.sin(t+0.06)]);
  LY(s,sol,rim,0);s.push(ring);s.push(circle(cx,cy,r*0.4));s.push(circle(cx,cy,r*0.12));for(var k=0;k<5;k++){var aa=k*TAU/5;s.push(EP(cx+r*0.26*Math.cos(aa),cy+r*0.26*Math.sin(aa),2.4,2.4));}
  s.push(spiral(cx,cy,r*0.14,r*0.38,3,R()*6));
  LY(s,sol,T,0);clipIn(s,ch,T,[rim]);var tread=[];for(var t2=0;t2<TAU;t2+=0.16)tread.push([cx+r*Math.cos(t2),cy+r*Math.sin(t2)],[cx+(r-6)*Math.cos(t2+0.08),cy+(r-6)*Math.sin(t2+0.08)]);clipIn(s,[tread],T,[rim]);
  // car body around it: wheel arch, sill, door edge, snowy road
  var gy=cy+r,arch=[[4,cy-r-28],[cx-r-14,cy-r-28]].concat(arc(cx,cy,r+14,r+14,PI,TAU)).concat([[296,cy-r-28]]);
  var bg=[];bg.push(arch);bg.push(arc(cx,cy,r+20,r+20,PI,TAU));bg.push([[4,cy-r-28],[4,cy+10]]);bg.push([[cx-r-14,cy+6],[4,cy+6]]);bg.push([[cx+r+14,cy+6],[296,cy+6]]);
  A(bg,hatch(RP(4,cy-r-28,296,cy+6),RR(R,2.4,2.8),RR(R,70,80)));A(bg,hatch(RP(4,4,296,cy-r-34),RR(R,4,5),RR(R,-20,-10)));bg.push([[4,cy-r-34],[296,cy-r-34]]);bg.push([[cx+f*(r+50),4],[cx+f*(r+50),cy+6]]);
  bg.push([[4,gy],[296,gy]]);for(var y=gy+3,d=1;y<196;y+=RR(R,3.2,4),d=-d){var w=wave(4,296,y,1.2,RR(R,30,60),R()*6);if(d<0)w.reverse();bg.push(w);}
  bg.push(bumps(cx-r-30,cx+r+30,gy,8,16));
  behind(s,bg,sol.concat([poly(arc(cx,cy,r+14,r+14,0,TAU))]));return s;});

S('Mulled wine pot',['Cloves and Orange','Steam over the Rim','Ladle Left In','Warm Hands, Red Cups','Cinnamon Evening'],function(R){
  var s=[],sol=[],ty=RR(R,150,156),cx=RR(R,128,160),f=sgn(R),w=RR(R,54,60),h=RR(R,52,58),b=ty-2;
  // steam, ladle, orange slices floating, the pot with handles, two cups and a cinnamon bundle
  [-0.4,0,0.4].forEach(function(t,i){s.push(steam(cx+t*w,b-h-6,RR(R,30,46),i));});
  var lad=[[cx+f*w*0.4,b-h+4],[cx+f*(w+20),b-h-40]];limb(s,sol,[lad[0],lerp(lad[0],lad[1],0.5),lad[1]],2,2,0,0);
  var rimE=EP(cx,b-h,w,w*0.22);LY(s,sol,rimE,0);
  [[-0.4,0],[0.15,0.2],[-0.05,-0.3]].forEach(function(o){var ox=cx+o[0]*w,oy=b-h+o[1]*w*0.15;var O=EP(ox,oy,10,3.5);LY(s,sol,O,0);for(var k=0;k<6;k++){var a=k*PI/3;s.push([[ox,oy],[ox+9*Math.cos(a),oy+3*Math.sin(a)]]);}});
  s.push(waterS(R,cx-w+6,cx+w-6,b-h-2,b-h+3,2.5,0.4));
  var pot=[[cx-w,b-h],[cx-w,b-10]].concat(arc(cx,b-10,w,10,PI,0)).concat([[cx+w,b-10],[cx+w,b-h]]);LY(s,sol,pot,0);clipIn(s,[zz(cx+f*w*0.3,cx+f*(w+2),b-h,b,2)],pot,[]);s.push(arc(cx,b-h+8,w,w*0.22,0,PI));
  [-1,1].forEach(function(d){LY(s,sol,[[cx+d*w,b-h+10],[cx+d*(w+12),b-h+8],[cx+d*(w+12),b-h+18],[cx+d*w,b-h+20]],0);});
  var c1=cx-f*(w+RR(R,30,40));mug(s,sol,c1,ty+4,12,20,1.2,f);var c2=c1-f*30;mug(s,sol,c2,ty+6,11,18,1.2,f);
  var cn=cx+f*(w+RR(R,34,44));for(var i=0;i<4;i++){LY(s,sol,rot(RP(cn-26,ty-3-i*3.4,cn+26,ty-i*3.4),cn,ty,0.1*f),0);}s.push([[cn-4,ty-16],[cn+4,ty]]);
  // trivet, table and a tiled wall
  LY(s,sol,RP(cx-w-6,ty-2,cx+w+6,ty+3),0);return onT(s,R,ty+3,sol);});

S('Latkes in a skillet',['Golden at the Edges','Eight Nights of Frying','Applesauce or Sour Cream','Shredded and Crisped','The Spatter Guard'],function(R){
  var s=[],sol=[],cx=RR(R,120,150),cy=RR(R,108,116),rx=RR(R,90,98),ry=RR(R,46,52),f=sgn(R),n=RI(R,6,7);
  // latkes: ragged rounds with shredded texture, spatula lifting one, oil sizzle
  var sp=[[cx+f*30,cy-20],[cx+f*(rx+60),cy-70]];limb(s,sol,[sp[0],lerp(sp[0],sp[1],0.5),sp[1]],2.4,2.6,1.2,f*30);
  var blade=rot(RP(cx+f*10-18,cy-34,cx+f*10+18,cy-14),cx+f*10,cy-24,-0.3*f);LY(s,sol,blade,0);s.push(rows(cx+f*10-12,cx+f*10+12,cy-30,cy-18,4).map(function(p){return rot([p],cx+f*10,cy-24,-0.3*f)[0];}));
  for(var i=0;i<n;i++){var a=i/n*TAU+R(),lx=cx+Math.cos(a)*rx*0.52,ly=cy+Math.sin(a)*ry*0.5,r=RR(R,19,23),L=[];for(var t=0;t<TAU;t+=0.3)L.push([lx+r*(1+0.12*R())*Math.cos(t),ly+r*0.6*(1+0.12*R())*Math.sin(t)]);
    LY(s,sol,L,0);var sh=[];for(var k=0;k<7;k++){var x0=lx+RR(R,-r*0.7,r*0.5),y0=ly+RR(R,-r*0.4,r*0.4);sh.push([[x0,y0],[x0+RR(R,4,8),y0+RR(R,-2,2)]]);}A(s,sh);s.push(arc(lx,ly,r*0.9,r*0.5,0.3,PI-0.3));}
  var Lc=[];for(var t2=0;t2<TAU;t2+=0.3)Lc.push([cx+r*Math.cos(t2),cy+r*0.6*Math.sin(t2)]);LY(s,sol,Lc,0);
  // pan: inner rim, oil bubbles, outer wall, long handle
  var inner=EP(cx,cy,rx-8,ry-6);s.push(poly(inner));var bb=[];for(var b=0;b<14;b++){var t3=R()*TAU,q=RR(R,0.8,0.95);bb.push(EP(cx+Math.cos(t3)*(rx-8)*q,cy+Math.sin(t3)*(ry-6)*q,1.5,1.2));}behind(s,bb,sol);
  sol.push(inner);var outer=[[cx-rx,cy]].concat(arc(cx,cy+8,rx,ry,PI,0).reverse()).concat([[cx+rx,cy]]);outer=arc(cx,cy,rx,ry,0,TAU);LY(s,sol,outer,0);
  var low=[[cx-rx,cy]].concat(arc(cx,cy+10,rx,ry,PI,0).reverse()).concat([[cx+rx,cy]]);LY(s,sol,low,1.4,0);
  var hd=[[cx-f*rx,cy-4],[cx-f*(rx+80),cy-14],[cx-f*(rx+82),cy-4],[cx-f*rx,cy+6]];LY(s,sol,hd,1.6,f*10);
  // a bowl of applesauce, stovetop
  var bx=cx+f*RR(R,112,124),by=RR(R,160,170);LY(s,sol,EP(bx,by-14,22,6),0);LY(s,sol,[[bx-22,by-14]].concat(arc(bx,by-14,22,14,PI,0)),1.4,0);
  var bg=[];A(bg,hatch(RP(4,4,296,196),RR(R,3.6,4.2),RR(R,40,60)));var gr=[];for(var x=20;x<296;x+=70)gr.push([[x,4],[x,196]]);A(bg,gr);behind(s,bg,sol);return s;});

S('Mince pies on a plate',['Star-Topped','Left Out for the Night','Spiced and Sugared','A Plate for the Hall','One with a Bite'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,116,124),pr=RR(R,96,104),n=RI(R,5,7);
  // pies with crimped edges and star lids, dusted with sugar; one bitten
  var pos=[[0,0]];for(var i=0;i<n-1;i++){var a=i/(n-1)*TAU+R()*0.3;pos.push([Math.cos(a)*pr*0.55,Math.sin(a)*pr*0.24]);}pos.sort(function(a,b){return b[1]-a[1];});
  pos.forEach(function(p,j){var x=cx+p[0],y=cy+p[1],r=RR(R,22,25);var top=EP(x,y-8,r,r*0.42);
    var st=[];for(var k=0;k<10;k++){var a=-PI/2+k*PI/5,rr=k%2?r*0.24:r*0.55;st.push([x+rr*Math.cos(a),y-8+rr*0.45*Math.sin(a)]);}
    LY(s,sol,st,0);var d=[];for(var q=0;q<10;q++)d.push(EP(x+RR(R,-r*0.6,r*0.6),y-8+RR(R,-4,4),0.6,0.6));behind(s,d,sol.slice(-1));
    var cr=scallop(x,y-8,r,r*0.42,16,0.06);LY(s,sol,cr,0);s.push(EP(x,y-8,r*0.78,r*0.32));
    var side=[[x-r,y-8],[x-r+2,y+4]].concat(arc(x,y+4,r-2,r*0.4,PI,0)).concat([[x+r,y-8]]);LY(s,sol,side,0);s.push(zz(x-r+2,x+r-2,y-6,y+6,2.4));});
  // plate rim, doily scallops, sprig of holly, tablecloth
  var plate=EP(cx,cy+6,pr+16,pr*0.42);s.push(poly(EP(cx,cy+6,pr+4,pr*0.36)));LY(s,sol,plate,0);
  var dl=scallop(cx,cy+6,pr+24,pr*0.46,24,0.06);LY(s,sol,dl,0);
  var hx=cx+RR(R,-60,60),hy=cy+pr*0.42+14;[[-1,0],[1,0.2]].forEach(function(o){LY(s,sol,leafStar(hx+o[0]*12,hy,9,o[1]),0);});LY(s,sol,EP(hx,hy-2,3,3),1,0);
  var bg=[];A(bg,hatch(RP(4,4,296,196),RR(R,9,11),0));A(bg,hatch(RP(4,4,296,196),RR(R,9,11),90));behind(s,bg,sol);return s;});

S('Fruitcake with a slice cut',['Fed with Brandy','Candied Peel and Cherries','Made in October','The Heavy One','Thin Slices Only'],function(R){
  var s=[],sol=[],ty=RR(R,150,156),cx=RR(R,130,160),f=sgn(R),w=RR(R,70,78),h=RR(R,40,46),d=RR(R,30,36);
  // the cut slice lying in front, full of fruit; the loaf with its cut face; knife
  var sx=cx+f*RR(R,60,80),sy=ty+14,slice=[[sx-34,sy],[sx+34,sy],[sx+30,sy-10],[sx-30,sy-10]];LY(s,sol,slice,0);
  var fr=[];for(var i=0;i<6;i++)fr.push(EP(sx+RR(R,-26,26),sy-5,2.5,1.6));A(s,fr);
  var kn=[[cx-f*(w+10),ty+12],[cx-f*(w-50),ty+4],[cx-f*(w-52),ty+8],[cx-f*(w+8),ty+16]];LY(s,sol,kn,0);LY(s,sol,[[cx-f*(w+10),ty+11],[cx-f*(w+44),ty+16],[cx-f*(w+44),ty+21],[cx-f*(w+10),ty+17]],1.2,0);
  var face=f>0?[[cx+w,ty],[cx+w,ty-h],[cx+w+d*0.7,ty-h-d*0.4],[cx+w+d*0.7,ty-d*0.4]]:[[cx-w,ty],[cx-w,ty-h],[cx-w-d*0.7,ty-h-d*0.4],[cx-w-d*0.7,ty-d*0.4]];
  LY(s,sol,face,0);var bits=[];for(var j=0;j<14;j++){var t=R(),u=R(),p=bil(face,t,u);bits.push(EP(p[0],p[1],RR(R,1.6,3),RR(R,1.2,2)));}A(s,bits);
  var front=RP(cx-w,ty-h,cx+w,ty);LY(s,sol,front,RR(R,2.6,3),f*60);var fb=[];for(var k=0;k<22;k++)fb.push(EP(RR(R,cx-w+5,cx+w-5),RR(R,ty-h+6,ty-4),RR(R,2,3.6),RR(R,1.4,2.4)));A(s,fb);
  var top=f>0?[[cx-w,ty-h],[cx-w+d*0.7,ty-h-d*0.4],[cx+w+d*0.7,ty-h-d*0.4],[cx+w,ty-h]]:[[cx+w,ty-h],[cx+w-d*0.7,ty-h-d*0.4],[cx-w-d*0.7,ty-h-d*0.4],[cx-w,ty-h]];
  LY(s,sol,top,1.6,0);var nuts=[];for(var m=0;m<8;m++){var p2=bil(top,(m+0.5)/8,0.5);nuts.push(EP(p2[0],p2[1],5,2.2));}A(s,nuts);s.push(serp([wave(cx-w+4,cx+w-4,ty-h-4,0.6,8)]));
  // board, a paper band round the cake, the table and wall
  var bd=[[cx-w-30,ty+22],[cx+w+40,ty+22],[cx+w+50,ty],[cx-w-20,ty]];LY(s,sol,bd,0);s.push(rows(cx-w-24,cx+w+44,ty+4,ty+20,4));
  return wallT(s,R,ty-2,sol);});

S('Empanadas on a board',['Crimped by Hand','Baked Half-Moons','Twelve for the Party','Repulgue','Hot from the Tray'],function(R){
  var s=[],sol=[],ty=RR(R,150,156),cx=RR(R,140,160),n=RI(R,5,7),f=sgn(R);
  // half-moon pastries with rope-crimped edges, one broken open, a bowl of green sauce
  for(var i=0;i<n;i++){var row=i<3?0:1,col=row?i-3:i,x=cx-74+col*50+row*24+RR(R,-4,4),y=ty-6-row*20,w=RR(R,24,27),a=RR(R,-0.25,0.25);
    var P=rot([[x-w,y]].concat(arc(x,y,w,w*0.75,PI,TAU).slice(1)),x,y,a);LY(s,sol,P,0);
    var cr=[];for(var t=PI+0.15;t<TAU-0.1;t+=0.2){cr.push([x+(w-3)*Math.cos(t),y+(w*0.75-3)*Math.sin(t)],[x+(w+1)*Math.cos(t+0.1),y+(w*0.75+1)*Math.sin(t+0.1)]);}s.push(rot(cr,x,y,a));
    s.push(rot(arc(x-4,y-w*0.3,w*0.4,w*0.2,PI*1.1,PI*1.8),x,y,a));}
  var bx=cx+f*RR(R,108,118),by=ty+2;LY(s,sol,EP(bx,by-16,24,7),0);H(s,EP(bx,by-16,20,5),1.4,0);LY(s,sol,[[bx-24,by-16]].concat(arc(bx,by-16,24,16,PI,0)),0);s.push(zz(bx-18,bx+18,by-12,by-4,3));
  var sp=[[bx+f*10,by-18],[bx+f*30,by-50]];limb(s,sol,[sp[0],lerp(sp[0],sp[1],0.5),sp[1]],1.6,2,0,0);
  // board with grain and handle, cloth napkin, table
  var bd=[[cx-120,ty+10],[cx+80,ty+10],[cx+86,ty-50],[cx-114,ty-50]];var hh=f>0?[[cx-120,ty-30],[cx-146,ty-30],[cx-146,ty-14],[cx-120,ty-14]]:[[cx+82,ty-30],[cx+106,ty-30],[cx+106,ty-14],[cx+82,ty-14]];
  LY(s,sol,hh,0);s.push(EP(f>0?cx-138:cx+98,ty-22,3,3));LY(s,sol,bd,0);var gr=[];for(var y=ty-46;y<ty+8;y+=RR(R,4,6))gr.push(wave(cx-116,cx+82,y,0.7,RR(R,20,40),y));behind(s,gr,sol.slice(0,-1));
  var nap=[[cx-f*130,ty+18],[cx-f*80,ty+14],[cx-f*70,ty+30],[cx-f*124,ty+34]];LY(s,sol,nap,0);H(s,nap,6,0);H(s,nap,6,90);
  return onT(s,R,ty+10,sol);});

S('Spring rolls with dipping sauce',['Rice Paper and Mint','Rolled Tight','Sweet Chili on the Side','Crackling Wrappers','Chopsticks Ready'],function(R){
  var s=[],sol=[],ty=RR(R,148,156),cx=RR(R,130,160),f=sgn(R),n=RI(R,4,5);
  // fried rolls stacked on lettuce on a long plate, the cut one showing filling, chopsticks, sauce dish
  var cs=[[cx-90,ty-70],[cx+110,ty-40]];[0,6].forEach(function(o){limb(s,sol,[[cs[0][0],cs[0][1]+o],lerp(cs[0],[cs[1][0],cs[1][1]+o],0.5),[cs[1][0],cs[1][1]+o]],2.2,1.4,0,0);});
  for(var i=0;i<n;i++){var y=ty-14-(i%2)*14-Math.floor(i/2)*2,x=cx-60+i*26+(i%2)*10,L=RR(R,62,72),a=RR(R,-0.25,-0.05)*f;
    var tb=rot(rrect(x-L/2,y-8,x+L/2,y+8,7),x,y,a);LY(s,sol,tb,0);var bl=[];for(var k=0;k<14;k++)bl.push(EP(x+RR(R,-L/2+6,L/2-6),y+RR(R,-5,5),1.4,1));A(s,bl.map(function(e){return rot(e,x,y,a);}));
    if(i===n-1){var cut=rot(EP(x+L/2,y,4,8),x,y,a);s.push(poly(cut));H(s,cut,1,60);}}
  var lt=scallop(cx,ty-12,94,18,16,0.12);LY(s,sol,lt,0);s.push([[cx-80,ty-12],[cx+80,ty-14]]);
  var pl=rrect(cx-110,ty-22,cx+110,ty,10);LY(s,sol,pl,0);s.push(rrect(cx-104,ty-19,cx+104,ty-3,8));
  var dx=cx+f*RR(R,120,132);var dd=EP(dx,ty+6,20,6);LY(s,sol,dd,0);H(s,EP(dx,ty+6,15,4),1.3,0);LY(s,sol,[[dx-20,ty+6]].concat(arc(dx,ty+6,20,12,PI,0)),0);
  return wallT(s,R,ty+2,sol);});

// billowing outline: bumps of size amp every k points, pushed away from the centroid
function billow(P,k,amp){var c=[0,0];P.forEach(function(p){c[0]+=p[0]/P.length;c[1]+=p[1]/P.length;});var out=[];for(var i=0;i<P.length;i+=k){var a=P[i],b=P[Math.min(P.length-1,i+k)],m=lerp(a,b,0.5),dx=m[0]-c[0],dy=m[1]-c[1],l=Math.hypot(dx,dy)||1;A(out,quad(a,[m[0]+dx/l*amp*2,m[1]+dy/l*amp*2],b,6).slice(out.length?1:0));}return out;}
// ---- batch 31 chunk B: machines, buildings, places, vehicles ----
S('Beam engine',['Sixty Strokes a Minute','The Rocking Iron','Pumping House, 1840','Flywheel and Parallel Motion','Steam Below, Water Above'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),px=RR(R,140,160),py=RR(R,40,48),bl=RR(R,104,114),a=RR(R,-0.12,0.12);
  // the beam rocking on its column, piston rod down to the cylinder, connecting rod to the flywheel crank
  var e0=[px-f*bl*Math.cos(a),py-f*bl*Math.sin(a)],e1=[px+f*bl*Math.cos(a),py+f*bl*Math.sin(a)];
  var beam=rot([[px-bl,py-5],[px,py-10],[px+bl,py-5],[px+bl,py+5],[px,py+10],[px-bl,py+5]],px,py,a);LY(s,sol,EP(px,py,5,5),0.9,0);LY(s,sol,beam,0);
  var web=[];for(var t=-0.9;t<=0.9;t+=0.15)web.push(rot([[px+bl*t,py-4],[px+bl*(t+0.075),py+4]],px,py,a)[0],rot([[px+bl*(t+0.075),py+4]],px,py,a)[0]);s.push(web);
  var cx=e0[0],cy=fy-30,ct=cy-50;LY(s,sol,[[e0[0]-2,e0[1]],[e0[0]+2,e0[1]],[cx+2,ct],[cx-2,ct]],0);
  s.push([[e0[0],e0[1]],[e0[0]+f*16,e0[1]+10],[cx+f*16,ct-14],[cx,ct-14]]);
  var cyl=RP(cx-20,ct,cx+20,cy);LY(s,sol,RP(cx-24,ct-6,cx+24,ct),0);LY(s,sol,cyl,0);clipIn(s,[zz(cx+f*4,cx+f*22,ct,cy,2)],cyl,[]);LY(s,sol,RP(cx-26,cy,cx+26,fy),0);s.push(rows(cx-24,cx+24,cy+4,fy-2,5));
  var fx=e1[0]+f*RR(R,4,10),fw=RR(R,36,40),fcy=fy-fw*0.45,ang=R()*TAU,cr=[fx+fw*0.35*Math.cos(ang),fcy+fw*0.35*Math.sin(ang)];
  limb(s,sol,[e1,lerp(e1,cr,0.5),cr],3,2.6,0,0);LY(s,sol,EP(cr[0],cr[1],3.5,3.5),0);
  var FW=EP(fx,fcy,fw,fw),hub=EP(fx,fcy,6,6);LY(s,sol,hub,0);var sp=[];for(var k=0;k<8;k++){var aa=ang+k*PI/4;sp.push([[fx+6*Math.cos(aa),fcy+6*Math.sin(aa)],[fx+(fw-7)*Math.cos(aa),fcy+(fw-7)*Math.sin(aa)]]);}
  var rim=EP(fx,fcy,fw-7,fw-7);behind(s,sp,[hub]);s.push(poly(rim));LY(s,sol,FW,0);HX(s,[FW,rim],1.6,30);
  // column, entablature, floor pit, brick engine house with a tall arched window
  var col=RP(px-8,py+8,px+8,fy);LY(s,sol,col,0);s.push([[px-4,py+14],[px-4,fy-4]]);s.push([[px+4,py+14],[px+4,fy-4]]);LY(s,sol,RP(px-14,fy-8,px+14,fy),0);
  var bg=[];bg.push([[4,fy],[296,fy]]);bg.push(rows(4,296,fy+4,195,RR(R,3.6,4.4)));
  var wx=px-f*RR(R,40,60);var W=archP(wx,fy-40,18,70);bg.push(poly(W));bg.push([[wx,fy-40],[wx,fy-110-18]]);for(var y=fy-50;y>fy-120;y-=14)bg.push([[wx-18,y],[wx+18,y]]);
  bg.push(brickS(4,6,296,fy,RR(R,16,20),RR(R,7,8)));behind(s,bg,sol.concat([W]));return s;});

S('Escalator',['Going Up, Standing Right','Mezzanine Bound','Steps Folding Flat','Department Store Climb','The Moving Stair'],function(R){
  var s=[],sol=[],f=sgn(R),y0=RR(R,166,172),y1=RR(R,52,60),x0=f>0?RR(R,40,56):RR(R,244,260),x1=f>0?RR(R,224,240):RR(R,60,76);
  // handrail and glass balustrade, stepped treads along the incline, the truss below
  var dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
  var hr=[[x0-f*14,y0-34],[x0+f*10,y0-34],[x1-f*10,y1-34],[x1+f*14,y1-34]];var hr2=hr.map(function(p){return [p[0],p[1]+5];});
  LY(s,sol,poly(hr.concat(hr2.slice().reverse())).slice(0,-1),0);s.push(arc(x0-f*14,y0-31.5,2.5,2.5,f>0?PI/2:-PI/2,f>0?1.5*PI:PI/2));
  var gl=[[x0-f*10,y0-29],[x1+f*10,y1-29],[x1+f*10,y1+2],[x0-f*10,y0+2]];s.push(poly(gl));
  var sh=[];for(var t=0.1;t<1;t+=0.18){var p=lerp([x0,y0-29],[x1,y1-29],t);sh.push([[p[0],p[1]+4],[p[0]+f*12,p[1]+18]]);}A(s,sh);
  var st=[[x0-f*30,y0]],n=Math.round(Math.abs(dx)/9),sx=dx/n,sy=dy/n;for(var i=0;i<n;i++){var p0=[x0+sx*i,y0+sy*i];st.push(p0,[p0[0],p0[1]+sy]);}st.push([x1,y1],[x1+f*30,y1]);
  sol.push(gl);behind(s,[st],[]);behind(s,[comb(x0+4,x1-4,(y0+y1)/2,0.01,8)],sol);
  var tr=[[x0-f*30,y0+4],[x1+f*30,y1+4],[x1+f*30,y1+16],[x0+f*20,y0+16]];LY(s,sol,tr,RR(R,2.4,2.8),f*-30);
  // upper floor slab with a railing, ceiling lights, lower floor tiles and a column
  var bg=[],ux2=f>0?x1+f*30:x1+f*30;bg.push([[f>0?x1:4,y1+4],[f>0?296:x1,y1+4]]);bg.push([[f>0?x1:4,y1+12],[f>0?296:x1,y1+12]]);A(bg,hatch(f>0?RP(x1,y1+4,296,y1+12):RP(4,y1+4,x1,y1+12),1.4,0));
  bg.push(comb(f>0?x1+30:8,f>0?292:x1-30,y1+4,24,6));bg.push([[f>0?x1+30:8,y1-20],[f>0?292:x1-30,y1-20]]);
  for(var c=0;c<4;c++){var lx=40+c*72;bg.push([[lx,4],[lx,12]]);bg.push(arc(lx,16,10,4,PI,TAU).concat([[lx-10,16]]));}
  bg.push([[4,y0+16],[296,y0+16]]);furrows(bg,R,y0+16,RI(R,12,16));var cxl=f>0?RR(R,250,270):RR(R,30,50);bg.push(RP(cxl-8,y1+12,cxl+8,y0+16).concat([[cxl-8,y1+12]]));
  A(bg,hatch(RP(4,4,296,y0+16),RR(R,6,7),90));behind(s,bg,sol);return s;});

S('Paternoster lift',['No Doors, No Stopping','Step On While It Moves','Round the Top and Down','Office Block, 1930','Up Left, Down Right'],function(R){
  var s=[],sol=[],fy=RR(R,150,156),cw=RR(R,58,64),gap=RR(R,16,22),cx=RR(R,140,160),ch=RR(R,92,100),off=RR(R,20,60);
  // two open cars side by side, one rising and one sinking past the floor slab
  var xl=cx-gap/2-cw,xr=cx+gap/2,yl=fy-ch-off,yr=fy-ch+off*0.8;
  function car(x,y){var C=RP(x,y,x+cw,y+ch),s=[];s.push(poly(C));s.push(rect(x+4,y+4,x+cw-4,y+ch-4));s.push(rows(x+6,x+cw-6,y+8,y+ch*0.45,4));s.push([[x+4,y+ch*0.5],[x+cw-4,y+ch*0.5]]);
    s.push(RP(x+8,y+ch*0.55,x+cw-8,y+ch-8).concat([[x+8,y+ch*0.55]]));s.push([[x+cw-10,y+ch*0.6],[x+cw-10,y+ch*0.8]]);H(s,RP(x,y+ch-4,x+cw,y+ch),1,0);behind(S0,s,[slab]);return C;}var S0=s;
  var slab=RP(4,fy,296,fy+12),lip=RP(4,fy-ch-4-60,296,fy-ch-60+8);LY(s,sol,slab,0);H(s,slab,1.6,0);
  var Cl=car(xl,yl),Cr=car(xr,yr);sol.push(Cl,Cr);
  // shaft openings, arrows above, the wall with tiles, the floor in front
  var bg=[];[xl,xr].forEach(function(x,i){bg.push(rect(x-4,30,x+cw+4,fy));var ay=22;bg.push(i?[[x+cw/2,ay-8],[x+cw/2,ay+6],[x+cw/2-5,ay],[x+cw/2,ay+6],[x+cw/2+5,ay]]:[[x+cw/2,ay+8],[x+cw/2,ay-6],[x+cw/2-5,ay],[x+cw/2,ay-6],[x+cw/2+5,ay]]);});
  A(bg,hatch(RP(xl,30,xl+cw,fy),RR(R,2.4,2.8),90));A(bg,hatch(RP(xr,30,xr+cw,fy),RR(R,2.4,2.8),90));
  var wall=RP(4,4,296,fy),hole=[RP(xl-4,30,xl+cw+4,fy),RP(xr-4,30,xr+cw+4,fy)];HX(bg,[wall].concat(hole),RR(R,10,12),0);HX(bg,[wall].concat(hole),RR(R,10,12),90);
  floorS(bg,R,fy+12,RI(R,14,18));
  var pl=[[xl-20,fy-60],[xl-10,fy-60],[xl-10,fy-40],[xl-20,fy-40]];bg.push(poly(pl));
  behind(s,bg,sol);return s;});

S('Maple sugar shack',['Sap Running','Steam Through the Cupola','Boiling Down','Forty to One','March Thaw in the Bush'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,160,166),cx=RR(R,130,170),w=RR(R,56,64),eh=RR(R,40,46),rh=RR(R,30,36);
  // steam pouring out of the roof cupola, the board-and-batten shack, woodpile, maple trunks with buckets
  var vy=gy-eh-rh,cu=RP(cx-12,vy-16,cx+12,vy+6);
  var st=blob([[cx-10,vy-16],[cx-30,vy-40],[cx-20,vy-70],[cx+10,vy-84],[cx+40,vy-76],[cx+52,vy-54],[cx+30,vy-40],[cx+10,vy-16]].map(function(p){return [cx+(p[0]-cx)*f,p[1]];}),5);
  LY(s,sol,st,0);s.push(curve([[cx,vy-24],[cx+f*14,vy-50],[cx+f*30,vy-60]],5));s.push(curve([[cx-f*10,vy-40],[cx+f*6,vy-66]],4));
  LY(s,sol,[[cx-18,vy-16],[cx,vy-26],[cx+18,vy-16]],0);LY(s,sol,cu,0);s.push(comb(cx-12,cx+12,vy+2,14,4));
  var roof=[[cx-w-8,gy-eh],[cx,vy+4],[cx+w+8,gy-eh]];LY(s,sol,roof,RR(R,2,2.4),f*70);
  var door=RP(cx-10,gy-30,cx+10,gy);LY(s,sol,door,0);s.push(comb(cx-10,cx+10,gy,30,5));
  var wall=RP(cx-w,gy-eh,cx+w,gy);LY(s,sol,wall,0);var bb=[];for(var x=cx-w+6;x<cx+w;x+=7)bb.push([[x,gy-eh],[x,gy]]);behind(s,bb,[door]);
  win(s,cx-w+10,gy-eh+10,16,14,0);
  var wx=cx-f*(w+RR(R,14,20));for(var r=0;r<3;r++)for(var c=0;c<4-r;c++){LY(s,sol,EP(wx-f*(c*12+r*6),gy-6-r*11,6,5.5),0);s.push(spiral(wx-f*(c*12+r*6),gy-6-r*11,1,4.5,1.5,0));}
  [cx+f*(w+30),cx+f*(w+66)].forEach(function(tx,i){if(tx<8||tx>292)return;var b=[[tx-2,gy-30],[tx+8,gy-30],[tx+7,gy-16],[tx-1,gy-16]];LY(s,sol,b,1,90);LY(s,sol,[[tx-4,gy-31],[tx+4,gy-38],[tx+10,gy-31]],0);
    var T=[[tx-6,gy],[tx-5,8],[tx+5,8],[tx+6,gy]];LY(s,sol,T,0);clipIn(s,[zz(tx-6,tx+6,8,gy,3)],T,[]);});
  var bg=[];snowBG(s,R,bg,sol,gy);return s;});

S('Car transporter',['Eight New Cars','Delivery to the Lot','Double Deck','Night Haul South','Ramps Up, Chains Tight'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,160,166),x0=f>0?RR(R,14,24):RR(R,276,286);
  // tractor cab, two-deck trailer frame, small cars loaded on both decks, wheels
  function auto(x,b,d){var L=40,P=[[x,b],[x,b-8],[x+d*6,b-9],[x+d*12,b-16],[x+d*28,b-16],[x+d*34,b-9],[x+d*L,b-8],[x+d*L,b]];LY(s,sol,P,0);s.push(poly([[x+d*14,b-14],[x+d*20,b-14],[x+d*20,b-9],[x+d*10,b-9]]));s.push(poly([[x+d*22,b-14],[x+d*27,b-14],[x+d*31,b-9],[x+d*22,b-9]]));
    LY(s,sol,EP(x+d*9,b,4,4),0);LY(s,sol,EP(x+d*31,b,4,4),0);}
  var cab=[[x0,gy-10],[x0,gy-52],[x0+f*8,gy-56],[x0+f*36,gy-56],[x0+f*40,gy-40],[x0+f*40,gy-10]];
  tyre(s,sol,x0+f*14,gy-8,9,1.2);
  var tx0=x0+f*44,tx1=x0+f*262,up=gy-62,lo=gy-20;
  for(var i=0;i<4;i++){auto(tx0+f*(6+i*52),up,f);auto(tx0+f*(6+i*52),lo,f);}
  [0.12,0.82,0.9].forEach(function(t){tyre(s,sol,tx0+(tx1-tx0)*t,gy-8,9,1.2);});
  LY(s,sol,cab,0);s.push(rect(x0+f*10,gy-50,x0+f*30,gy-38));H(s,RP(Math.min(x0,x0+f*40),gy-30,Math.max(x0,x0+f*40),gy-22),1.4,0);
  var ex=x0+f*34;LY(s,sol,RP(ex-2,gy-80,ex+2,gy-56),0);
  var fr=[RP(Math.min(tx0,tx1),up,Math.max(tx0,tx1),up+4),RP(Math.min(tx0,tx1),lo,Math.max(tx0,tx1),lo+6)];fr.forEach(function(P){LY(s,sol,P,1.2,0);});
  var posts=[];for(var j=0;j<=6;j++){var px=tx0+(tx1-tx0)*j/6;posts.push([[px,up-4],[px,lo]]);}A(s,posts);s.push([[tx0,up-4],[tx1,up-4]]);
  s.push(zz(Math.min(tx0,tx1)+4,Math.max(tx0,tx1)-4,up+4,lo,12));
  var bg=[];road(bg,R,gy);hills(bg,R,gy-2,RR(R,14,24),5);fin(s,R,bg,sol,gy-3);return s;});

S('Horse-drawn sleigh',['Over the Snow to Town','Runners Hissing','Bells on the Harness','Bearskin Rug and Lantern','Two Miles to Supper'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,168,174),hx=RR(R,170,200),sc=RR(R,0.95,1.05);if(f<0)hx=300-hx;
  // horse trotting in harness, shafts to the sleigh, the curled runners and the high seat
  horse(s,sol,hx,gy,sc,f,2);
  var sx=hx-f*RR(R,96,106),sb=gy-10;
  var sh=[[hx-f*20,gy-36],[sx+f*34,sb-24]];LY(s,sol,[[sh[0][0],sh[0][1]-1.5],[sh[1][0],sh[1][1]-1.5],[sh[1][0],sh[1][1]+1.5],[sh[0][0],sh[0][1]+1.5]],0);
  var lamp=RP(sx+f*30,sb-46,sx+f*36,sb-36);LY(s,sol,lamp,1,0);
  var body=[[sx-f*36,sb-12]].concat(curve([[sx-f*40,sb-30],[sx-f*46,sb-58],[sx-f*36,sb-66],[sx-f*26,sb-52],[sx-f*20,sb-38],[sx+f*10,sb-36],[sx+f*28,sb-50],[sx+f*40,sb-56],[sx+f*42,sb-44],[sx+f*30,sb-24]],5)).concat([[sx+f*24,sb-12]]);LY(s,sol,body,0);
  clipIn(s,[rows(sx-44,sx+44,sb-50,sb-14,3.4)],body,[]);var rug=[[sx-f*24,sb-36],[sx-f*20,sb-20],[sx+f*6,sb-22],[sx+f*10,sb-34]];
  var run=[[sx-f*50,sb]].concat(arc(sx+f*44,sb-12,12,12,f>0?PI/2:PI/2,f>0?-PI/2:1.5*PI)).concat([[sx+f*36,sb-24]]);s.push(run);s.push([[sx-f*50,sb],[sx-f*54,sb-6]]);
  [-30,-6,20].forEach(function(o){s.push([[sx+f*o,sb],[sx+f*o,sb-12]]);});
  var bells=[];for(var t=0.2;t<0.9;t+=0.14){var p=lerp([hx-f*30,gy-62],[hx+f*20,gy-58],t);bells.push(EP(p[0],p[1]+3,1.8,1.8));}A(s,bells);
  var bg=[];bg.push([[4,gy-2],[296,gy-2]]);for(var y=gy+4,d=1;y<196;y+=RR(R,5,7),d=-d){var w=wave(4,296,y,1.4,RR(R,40,70),R()*6);if(d<0)w.reverse();bg.push(w);}
  hills(bg,R,gy-4,RR(R,22,34),RR(R,4,5));pineT(bg,f>0?RR(R,250,280):RR(R,20,50),gy-20,1.1,2.2);fin(s,R,bg,sol,gy-5);return s;});

S('Lighthouse lamp room',['The Great Lens','Keeper at the Glass','Prisms Like a Beehive','Turning All Night','Twenty Miles of Light'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),fy=RR(R,172,178),lw=RR(R,46,52),lt=RR(R,30,38),lb=fy-RR(R,40,46);
  // the beehive Fresnel lens: stacked prism rings round the lamp, a bull's-eye panel in the middle
  var lens=lathe(cx,[lt,lt+8,lt+30,(lt+lb)/2,lb-30,lb-8,lb],[lw*0.45,lw*0.7,lw*0.95,lw,lw*0.95,lw*0.7,lw*0.5]);
  var be=EP(cx,(lt+lb)/2,lw*0.34,lw*0.34);LY(s,sol,be,0);s.push(spiral(cx,(lt+lb)/2,2,lw*0.3,5,R()*6));
  LY(s,sol,lens,0);var rings=[];for(var y=lt+6;y<lb-2;y+=RR(R,4,5))rings.push(arc(cx,y,lw*(0.5+0.5*Math.sin(PI*(y-lt)/(lb-lt))),3,0,PI));clipIn(s,rings,lens,[be]);
  for(var k=-2;k<=2;k++){if(k===0)continue;s.push([[cx+k*lw*0.38,lt+10],[cx+k*lw*0.42,lb-10]]);}
  var cap=lathe(cx,[lt-14,lt-6,lt],[6,lw*0.3,lw*0.45]);LY(s,sol,cap,1.2,0);s.push([[cx,lt-14],[cx,6]]);
  var ped=lathe(cx,[lb,lb+6,fy-4,fy],[lw*0.5,lw*0.4,lw*0.4,lw*0.6]);LY(s,sol,ped,0);clipIn(s,[zz(cx+4,cx+lw*0.6,lb,fy,2.2)],ped,[]);
  // lantern glazing with slanted astragals, the sea and horizon through the glass, the gallery rail and floor grating
  var bg=[],hz=RR(R,108,118),sill=fy-22;bg.push([[4,sill],[296,sill]]);bg.push([[4,sill+4],[296,sill+4]]);
  for(var x=4+RR(R,0,30);x<296;x+=RR(R,52,60)){bg.push([[x,8],[x+12,sill]]);bg.push([[x+3,8],[x+15,sill]]);}
  bg.push([[4,8],[296,8]]);bg.push([[4,12],[296,12]]);
  bg.push([[4,hz],[296,hz]]);bg.push(waterS(R,4,296,hz+5,sill-4,RR(R,5,6),1));bg.push(comb(4,296,sill+30,26,10));
  for(var t=hz-12;t>16;t-=RR(R,7,10))bg.push([[4,t],[296,t]]);
  floorS(bg,R,fy,RI(R,16,20));A(bg,hatch(RP(4,sill+4,296,fy),RR(R,3,3.6),0));
  behind(s,bg,sol);return s;});

S("Bookbinder's bench",['Signatures on the Frame','Glue Pot Warm','Pressed Overnight','Linen Thread, Waxed','Rounding and Backing'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,132,140),fy=RR(R,182,186);
  // standing press with its big screw, sewing frame with threads, stack of books, glue pot and brush
  var px=f>0?RR(R,60,80):RR(R,220,240),pw=34;
  var bar=RP(px-pw-6,ty-82,px+pw+6,ty-72);LY(s,sol,bar,0);LY(s,sol,RP(px-3,ty-100,px+3,ty-72),0);LY(s,sol,RP(px-20,ty-102,px+20,ty-98),0);s.push(zz(px-3,px+3,ty-96,ty-74,2));
  LY(s,sol,RP(px-2.5,ty-72,px+2.5,ty-46),0);var pl=RP(px-pw,ty-46,px+pw,ty-38);LY(s,sol,pl,1.2,0);
  var bk=RP(px-pw+6,ty-38,px+pw-6,ty-12);LY(s,sol,bk,0);s.push(rows(px-pw+6,px+pw-6,ty-34,ty-14,2.4));LY(s,sol,RP(px-pw,ty-12,px+pw,ty-4),1.2,0);
  [-1,1].forEach(function(d){LY(s,sol,RP(px+d*(pw+2)-3,ty-82,px+d*(pw+2)+3,ty-4),1.4,90);});
  var sx=150+f*RR(R,6,20),sw=40;LY(s,sol,RP(sx-sw-6,ty-80,sx+sw+6,ty-74),0);[-1,1].forEach(function(d){LY(s,sol,RP(sx+d*sw-3,ty-74,sx+d*sw+3,ty-8),0);});
  var th=[];for(var x=sx-sw+10;x<sx+sw-6;x+=10)th.push([[x,ty-74],[x,ty-22]]);A(s,th);
  for(var i=0;i<6;i++){var P=[[sx-sw+6,ty-8-i*3],[sx+sw-6,ty-8-i*3],[sx+sw-4,ty-11-i*3],[sx-sw+8,ty-11-i*3]];LY(s,sol,P,0);}
  LY(s,sol,RP(sx-sw-8,ty-8,sx+sw+8,ty-2),1.2,0);
  var gx=f>0?RR(R,240,262):RR(R,38,60);s.push([[gx-4,ty-40],[gx+18,ty-70]]);cylS(s,sol,gx,ty-2,16,26,2,90);
  for(var b=0;b<4;b++){var bw=RR(R,36,44),bh=RR(R,8,10);LY(s,sol,RP(gx+f*-60-bw/2+RR(R,-3,3),ty-2-(b+1)*bh,gx+f*-60+bw/2,ty-2-b*bh),0);s.push([[gx+f*-60-bw/2+4,ty-2-b*bh-bh/2],[gx+f*-60+bw/2-4,ty-2-b*bh-bh/2]]);}
  // the bench top and legs, tool rack with hanging tools on the wall
  var top=RP(4,ty-2,296,ty+8);LY(s,sol,top,0);s.push(rows(8,292,ty+1,ty+7,3));[20,280].forEach(function(x){LY(s,sol,RP(x-5,ty+8,x+5,fy),1.4,90);});s.push([[20,fy-20],[280,fy-20]]);
  var bg=[];bg.push([[4,30],[296,30]]);for(var k=0;k<9;k++){var tx=24+k*31;bg.push([[tx,30],[tx,34+RR(R,10,30)]]);}
  floorS(bg,R,fy,RI(R,14,18));A(bg,hatch(RP(4,4,296,fy-8),RR(R,6,7.5),90));behind(s,bg,sol);return s;});

S('Candle arch in a window',['Seven Small Lights','Lit at Four O\'Clock','Snow on the Sill Outside','Window Facing the Street','Advent Glow'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),sill=RR(R,150,156),aw=RR(R,74,82),ah=RR(R,50,58),n=7;
  // stepped wooden arch with seven candle bulbs, its feet on the sill
  var ab=sill-4,steps=[];for(var i=0;i<n;i++){var t=i/(n-1),x=cx-aw+t*2*aw,yy=ab-ah*Math.sin(PI*t)-8;steps.push([x,yy]);}
  steps.forEach(function(p){var c=RP(p[0]-3,p[1]-14,p[0]+3,p[1]);LY(s,sol,[[p[0],p[1]-24],[p[0]-3,p[1]-17],[p[0],p[1]-14],[p[0]+3,p[1]-17]],0);LY(s,sol,c,1,90);});
  var top=[];for(var a=PI;a<=TAU+0.01;a+=PI/36)top.push([cx+(aw+8)*Math.cos(a),ab+(ah+12)*Math.sin(a)]);var bot=[];for(var a2=TAU;a2>=PI-0.01;a2-=PI/36)bot.push([cx+(aw-6)*Math.cos(a2),ab+(ah-4)*Math.sin(a2)]);
  var arch=top.concat(bot);LY(s,sol,arch,0);clipIn(s,[zz(cx-aw-10,cx+aw+10,ab-ah-14,ab,4)],arch,[]);LY(s,sol,RP(cx-aw-14,ab-4,cx+aw+14,ab),1.2,0);
  // window frame and glazing bars, curtains, the snowy street through the panes
  var wl=RR(R,26,40),wr=300-wl,wt=RR(R,14,22),bg=[];
  var cL=[[4,4],[wl+20,4],[wl+12,60],[wl+18,120],[wl+10,sill+6],[4,sill+6]],cR=cL.map(function(p){return [300-p[0],p[1]];});
  LY(s,sol,cL,0);clipIn(s,[zz(4,wl+22,4,sill+6,5)],cL,[]);LY(s,sol,cR,0);clipIn(s,[zz(278-wl,296,4,sill+6,5)],cR,[]);
  var sl=RP(wl-10,sill,wr+10,sill+10);LY(s,sol,sl,0);s.push(bumps(wl,wr,sill,3,10));
  bg.push(rect(wl,wt,wr,sill));bg.push([[150,wt],[150,sill]]);bg.push([[wl,(wt+sill)/2],[wr,(wt+sill)/2]]);
  var hz=RR(R,110,124),rf=[[wl,hz]];for(var x=wl;x<wr;x+=RR(R,30,44)){var h=RR(R,20,40);rf.push([x,hz-h*0.6],[x+10,hz-h],[x+24,hz-h*0.6],[x+24,hz]);}rf.push([wr,hz]);bg.push(rf);
  for(var k=0;k<5;k++){var wx=wl+20+k*50;bg.push(rect(wx,hz-14,wx+6,hz-6));}
  A(bg,hatch(RP(wl,wt,wr,hz-1),RR(R,3,3.6),RR(R,-10,10)));bg.push(rows(wl,wr,hz+6,sill-2,RR(R,5,7)));
  A(bg,hatch(RP(4,sill+10,296,196),RR(R,4,5),90));behind(s,bg,sol);return s;});

S('Woodpile under a lean-to',['Split and Stacked','Two Winters Ahead','Ends to the Weather','Kindling Box Full','Oak, Ash and Birch'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,168,174),x0=RR(R,30,50),x1=300-RR(R,30,50),top=RR(R,56,66);
  // stacked log ends under the lean-to roof, chopping block with axe in front
  var bx=150+f*RR(R,40,80),bb=gy+RR(R,10,16);var ax=[[bx-4,bb-28],[bx+f*30,bb-60],[bx+f*33,bb-58],[bx+2,bb-26]];LY(s,sol,ax,0);LY(s,sol,[[bx-10,bb-30],[bx+4,bb-36],[bx+10,bb-24],[bx-2,bb-22]],1,30);
  var blk=[[bx-18,bb],[bx-18,bb-24]].concat(arc(bx,bb-24,18,5,PI,TAU).slice(1)).concat([[bx+18,bb]]);LY(s,sol,blk,0);s.push(spiral(bx,bb-24,1,14,3,0).map(function(p){return [p[0],bb-24+(p[1]-bb+24)*0.3];}));clipIn(s,[zz(bx-18,bx+18,bb-22,bb,3)],blk,[]);
  var r=RR(R,9.5,11),rowH=r*1.75;for(var y=gy-r;y>top+r+6;y-=rowH){var off=Math.round((gy-y)/rowH)%2?r:0;for(var x=x0+r+off;x<x1-r;x+=r*2.05){var rr=r*RR(R,0.85,1.05);var E=EP(x,y,rr,rr*0.92);LY(s,sol,E,0);s.push(spiral(x,y,0.5,rr*0.7,2,R()*6));}}
  var roof=[[x0-16,top+6],[x1+16,top-12],[x1+16,top-6],[x0-16,top+12]];LY(s,sol,roof,1.6,0);var post=[x0-6,x1+6];post.forEach(function(x){LY(s,sol,RP(x-3,top,x+3,gy),1.2,90);});
  var bg=[];snowBG(s,R,bg,sol,gy);return s;});

S('Fumaroles on a volcano',['Sulfur Breath','The Mountain Exhales','Yellow Crust, White Steam','Above the Tree Line','Smoking Ground'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,176);
  // steam plumes from vents on the near slope, sulfur-crusted rocks, cracked ground; the cone behind
  var vents=[];for(var i=0;i<RI(R,3,4);i++)vents.push([RR(R,40,260),RR(R,120,160)]);vents.sort(function(a,b){return b[1]-a[1];});
  vents.forEach(function(v){var h=RR(R,60,96),w=RR(R,10,16),pl=blob([[v[0]-4,v[1]],[v[0]-w,v[1]-h*0.3],[v[0]-w*1.6,v[1]-h*0.7],[v[0]-w*0.4,v[1]-h],[v[0]+w*1.4,v[1]-h*0.85],[v[0]+w*1.2,v[1]-h*0.4],[v[0]+4,v[1]]],5);
    pl=billow(pl,6,RR(R,3,4.5));LY(s,sol,pl,0);s.push(curve([[v[0],v[1]-6],[v[0]+4,v[1]-h*0.4],[v[0]-4,v[1]-h*0.7]],5));var rk=blob([[v[0]-16,v[1]+4],[v[0]-10,v[1]-6],[v[0]+10,v[1]-7],[v[0]+18,v[1]+4]],4);LY(s,sol,rk,0);spots(s,rk,R,4,1.8,0);});
  for(var j=0;j<RI(R,4,6);j++){var rx=RR(R,10,290),ry=RR(R,gy-6,gy+10),P=stone(R,rx-14,ry-10,rx+14,ry+6);LY(s,sol,P,RR(R,1.6,2),60);}
  var bg=[],cone=[[4,96],[70,70],[120,34],[132,30],[168,30],[180,36],[230,72],[296,92]];if(f<0)cone=cone.map(function(p){return [300-p[0],p[1]];}).reverse();
  bg.push(cone);A(bg,hatchEO([cone.concat([[296,gy],[4,gy]])],RR(R,3,3.6),RR(R,20,40)*f));
  for(var k=0;k<8;k++){var cxk=RR(R,10,290),cyk=RR(R,110,gy);bg.push([[cxk,cyk],[cxk+RR(R,-14,14),cyk+RR(R,4,10)],[cxk+RR(R,-20,20),cyk+RR(R,10,20)]]);}
  bg.push([[4,gy],[296,gy]]);A(bg,hatch(RP(4,gy,296,196),RR(R,2.8,3.4),RR(R,-20,20)));
  fin(s,R,bg,sol,96);return s;});

S('Snow squall over a farm',['Whiteout at Milking Time','The Barn Disappears','Wind from the North','Snow Sideways','Fence Posts Fading'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),bx=RR(R,90,200),bw=RR(R,48,56),bh=RR(R,40,46);
  // barn with gambrel roof, silo, fence along the field, all half-lost in driven snow
  var roof=[[bx-bw-4,gy-bh],[bx-bw+8,gy-bh-26],[bx,gy-bh-38],[bx+bw-8,gy-bh-26],[bx+bw+4,gy-bh]];var wall=RP(bx-bw,gy-bh,bx+bw,gy);
  var dr=RP(bx-16,gy-34,bx+16,gy);LY(s,sol,dr,0);s.push([[bx-16,gy-34],[bx+16,gy]]);s.push([[bx+16,gy-34],[bx-16,gy]]);s.push([[bx,gy-34],[bx,gy]]);
  LY(s,sol,RP(bx-8,gy-bh-20,bx+8,gy-bh-6),0);LY(s,sol,roof,0);LY(s,sol,wall,0);s.push(comb(bx-bw,bx+bw,gy,bh,6));
  var sx=bx+f*(bw+RR(R,22,30));var silo=lathe(sx,[gy-bh-50,gy-bh-40,gy],[2,14,14]);LY(s,sol,silo,0);for(var y=gy-bh-30;y<gy;y+=12)s.push(arc(sx,y,14,3,0,PI));
  var fn=[];for(var x=8;x<292;x+=RR(R,22,28))fn.push([[x,gy+24],[x,gy+8]]);A(s,fn);s.push([[4,gy+12],[296,gy+12]]);s.push([[4,gy+18],[296,gy+18]]);
  // drifts, the snow streaks: one long slanted zigzag over everything behind
  var bg=[];bg.push([[4,gy],[296,gy]]);for(var y2=gy+6,d=1;y2<196;y2+=RR(R,7,10),d=-d){var w=wave(4,296,y2,2,RR(R,40,80),R()*6);if(d<0)w.reverse();bg.push(w);}
  hills(bg,R,gy-2,RR(R,10,18),0);var sq=[],dd=1;for(var k=-200;k<300;k+=RR(R,3.6,4.6)){var a=[k,4],b=[k+110*f,gy+40];if(f<0){a=[k+110,4];b=[k,gy+40];}sq.push(dd>0?[a,b]:[b,a]);dd=-dd;}
  var zz2=[];sq.forEach(function(p){zz2.push(p[0],p[1]);});behind(s,bg,sol);clipIn(s,[zz2],RP(4,4,296,gy),sol);return s;});

S('Wine rack in a cellar',['Vintages Lying Down','Under the Vault','Dust on the Shoulders','Candle at the End','Cool and Still'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),f=sgn(R),cx=RR(R,140,160);
  // diamond lattice rack full of bottle ends, a barrel with a candle and a decanter, the brick vault above
  var rx0=cx-RR(R,90,100),rx1=cx+RR(R,90,100),ry0=RR(R,52,60),ry1=fy-6;
  var bxx=cx+f*RR(R,40,60),bb=fy;var bar=[[bxx-30,bb-4],[bxx-34,bb-30],[bxx-30,bb-56],[bxx+30,bb-56],[bxx+34,bb-30],[bxx+30,bb-4]];
  LY(s,sol,EP(bxx,bb-56,30,6),0);LY(s,sol,lathe(bxx-10,[bb-86,bb-82,bb-62],[2,3,3]),0);s.push([[bxx-10,bb-92],[bxx-12,bb-86]]);LY(s,sol,EP(bxx-10,bb-61,6,2),0);
  var dec=lathe(bxx+12,[bb-90,bb-80,bb-74,bb-62],[3,3,12,10]);LY(s,sol,dec,0);H(s,lathe(bxx+12,[bb-72,bb-64],[11,9]),1,0);
  LY(s,sol,bar,0);s.push(arc(bxx,bb-44,32,6,0,PI));s.push(arc(bxx,bb-18,33,6,0,PI));clipIn(s,[zz(bxx-36,bxx+36,bb-56,bb,5)],bar,[]);
  var R2=RP(rx0,ry0,rx1,ry1),cell=RR(R,22,26),ends=[];
  for(var y=ry0+cell/2;y<ry1;y+=cell/2)for(var x=rx0+((Math.round((y-ry0)/(cell/2)))%2?cell/2:0)+cell/2;x<rx1;x+=cell){if(R()<0.85)ends.push(EP(x,y,5,5).concat([[x+5,y]]));}
  var lat=[];for(var d=-200;d<400;d+=cell){lat.push([[rx0+d,ry0],[rx0+d+ (ry1-ry0),ry1]]);lat.push([[rx0+d,ry0],[rx0+d-(ry1-ry0),ry1]]);}
  LY(s,sol,R2,0);clipIn(s,ends,R2,sol.slice(0,-1));clipIn(s,lat,R2,sol.slice(0,-1).concat(ends.map(function(e){return e;})));
  var bg=[];var vault=[[4,ry0-4]].concat(arc(150,ry0+40,170,ry0+36,PI*1.1,PI*1.9)).concat([[296,ry0-4]]);bg.push(vault);
  bg.push(brickS(4,6,296,fy,RR(R,16,20),RR(R,7,8)));floorS(bg,R,fy,RI(R,12,16));behind(s,bg,sol);return s;});

S('Tin bath by the fire',['Friday Night Bath','Kettle on the Hob','Water Carried In','Warm Front, Cold Back','Towel on the Chair'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,182),cx=RR(R,130,170);
  // the oval tin bath with handles and ribs, a towel over a chair, kettle on the range, flames in the grate
  var bx=150-f*RR(R,66,74),bw=RR(R,52,58),bt=fy-RR(R,30,36);
  var rim=EP(bx,bt,bw,12);LY(s,sol,rim,0);s.push(EP(bx,bt,bw-4,9));H(s,EP(bx,bt+1,bw-8,7),2,0);
  var tub=[[bx-bw,bt],[bx-bw+6,fy-4]].concat(arc(bx,fy-4,bw-6,6,PI,0).reverse().reverse()).concat([[bx+bw-6,fy-4],[bx+bw,bt]]);tub=[[bx-bw,bt],[bx-bw+6,fy-4],[bx+bw-6,fy-4],[bx+bw,bt]];
  LY(s,sol,tub,0);clipIn(s,[zz(bx+f*bw*0.3,bx+f*bw,bt,fy,2.4)],tub,[]);s.push([[bx-bw+3,bt+12],[bx+bw-3,bt+12]]);
  [-1,1].forEach(function(d){LY(s,sol,arc(bx+d*(bw+4),bt+6,5,4,d>0?-PI/2:PI/2,d>0?PI/2:1.5*PI),0);});
  var tw=[[bx+f*(bw-30),bt-2],[bx+f*(bw-4),bt-4],[bx+f*(bw+4),bt+24],[bx+f*(bw-24),bt+28]];LY(s,sol,tw,0);s.push(rows(Math.min(bx+f*(bw-26),bx+f*bw),Math.max(bx+f*(bw-26),bx+f*bw),bt+16,bt+24,3));
  var fx=150+f*RR(R,50,60),fw=RR(R,38,42),gt=fy-62;
  var fl=[[fx-24,gt+42]];for(var x=fx-24;x<fx+24;x+=8)fl.push([x+4,gt+RR(R,14,26)],[x+8,gt+40]);s.push(fl);
  var grate=RP(fx-26,gt+40,fx+26,gt+50);LY(s,sol,grate,0);s.push(comb(fx-26,fx+26,gt+50,10,5));
  var ket=[[fx+fw+4,gt-6],[fx+fw+2,gt-24],[fx+fw+24,gt-24],[fx+fw+22,gt-6]];LY(s,sol,ket,1.2,90);s.push(arc(fx+fw+13,gt-26,10,10,PI,TAU));LY(s,sol,[[fx+fw+2,gt-18],[fx+fw-8,gt-26],[fx+fw+2,gt-12]],0);s.push(steam(fx+fw-8,gt-28,24,0));
  var range=RP(fx-fw-30,gt-6,fx+fw+30,fy);var hole=RP(fx-fw*0.7,gt+4,fx+fw*0.7,fy-6);LY(s,sol,RP(fx-fw-40,gt-60,fx+fw+40,gt-50),1.2,0);LY(s,sol,hole,0);
  LY(s,sol,range,0);HX(s,[range,hole],RR(R,2.2,2.6),f*20);
  var rug=EP(bx,fy+8,bw+20,8);LY(s,sol,rug,0);s.push(spiral(bx,fy+8,1,bw+16,4,0).map(function(p){return [p[0],fy+8+(p[1]-fy-8)*0.12];}));
  return room(s,R,fy,sol,'stripes');});

// ---- batch 31 chunk C: animals, birds, insects, sea life, plants ----
S('Ocelot',['Rosettes in the Leaf Litter','Night Hunter, Resting','Painted Cat','Cloud Forest Prowl','Ears Like Satellite Dishes'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,168,174),cx=RR(R,140,160);
  var o={cx:cx,gy:gy,L:RR(R,100,108),H:RR(R,34,38),leg:RR(R,26,30),f:f,nl:RR(R,10,13),nu:0.25,hl:24,hh:20,lw:4,g:0,ear:0.3,bodyG:0};
  var q=Q4(s,sol,R,o);
  // chain-rosettes on the body, stripes on the neck, ringed tail curling up
  var rs=[];for(var i=0;i<16;i++){var x=RR(R,cx-o.L*0.45,cx+o.L*0.4),y=RR(R,q.top+4,q.bot-4);if(!pip([x,y],q.body))continue;var e=EP(x,y,RR(R,4,6),RR(R,2.5,3.5));rs.push(e.slice(0,Math.floor(e.length*0.75)));}A(s,rs);
  for(var k=0;k<4;k++)s.push([[q.hd[0]-f*(10+k*4),q.hd[1]+6],[q.hd[0]-f*(14+k*4),q.hd[1]+18]]);
  var tl=curve([q.tail,[q.tail[0]-f*20,q.tail[1]+12],[q.tail[0]-f*36,q.tail[1]+6],[q.tail[0]-f*44,q.tail[1]-12]],6);var T=tube(tl,function(u){return 4-u*1.5;});LY(s,sol,T.P,0);A(s,bands(T,6));
  s.push([[q.eye[0]+f*4,q.eye[1]+4],[q.eye[0]+f*8,q.eye[1]+10]]);
  var bg=[];forestBG(s,R,bg,sol,gy);return s;});

S('Wolverine',['Snow to the Shoulders','The Glutton of the North','Loping the Ridge','Thick Coat, Short Temper','Tracks Across the Basin'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,164,170),cx=RR(R,140,160);
  // low heavy body, broad head, pale band along the flank, shaggy fringe, big clawed feet
  var o={cx:cx,gy:gy,L:RR(R,92,100),H:RR(R,40,44),leg:RR(R,16,20),f:f,nl:RR(R,6,9),nu:-0.1,hl:26,hh:24,lw:6,g:0,ear:0.1,bodyG:0};
  var q=Q4(s,sol,R,o);
  var band=curve([[cx+f*o.L*0.35,q.top+o.H*0.45],[cx,q.top+o.H*0.3],[cx-f*o.L*0.45,q.top+o.H*0.4]],6);var bt=tube(band,function(){return 4;});s.push(poly(bt.P));
  clipIn(s,hatch(q.body,RR(R,1.8,2.2),f*75),q.body,[bt.P]);s.push(fringe(cx-o.L*0.5,cx+o.L*0.45,q.bot-2,6,3,R));
  H(s,q.head.filter(function(p){return p[0]*f<q.hd[0]*f+6;}),1.4,f*60);
  var tl=curve([q.tail,[q.tail[0]-f*14,q.tail[1]+4],[q.tail[0]-f*22,q.tail[1]+12]],5);LY(s,sol,tube(tl,function(u){return 5-u*2;}).P,1.4,30);
  var bg=[];snowBG(s,R,bg,sol,gy);return s;});

S('Crossbill on a pine cone',['Crossed Bill, Open Scale','Seed Prying','Red Among the Needles','Winter Finch','The Twisted Beak'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,130,170),cy=RR(R,90,100),sz=RR(R,24,27);
  // bird gripping a hanging cone, its crossed mandibles, then the branch and needle sprays
  var hc=[cx+f*sz*1.1,cy-sz*0.6],hr=sz*0.55;
  var up=[[hc[0]+f*hr*0.7,hc[1]-2],[hc[0]+f*(hr+12),hc[1]+2],[hc[0]+f*(hr+10),hc[1]+8],[hc[0]+f*hr*0.8,hc[1]+3]],lo=[[hc[0]+f*hr*0.7,hc[1]+4],[hc[0]+f*(hr+10),hc[1]+2],[hc[0]+f*(hr+8),hc[1]-4],[hc[0]+f*hr*0.9,hc[1]+1]];
  LY(s,sol,up,0);LY(s,sol,lo,0);eye(s,hc[0]+f*hr*0.25,hc[1]-hr*0.2,2);var head=EP(hc[0],hc[1],hr,hr*0.9);LY(s,sol,head,0);
  var wing=blob([[cx+f*sz*0.6,cy-sz*0.4],[cx-f*sz*0.4,cy-sz*0.6],[cx-f*sz*1.6,cy-sz*0.3],[cx-f*sz*0.6,cy+sz*0.3],[cx+f*sz*0.4,cy+sz*0.2]],4);LY(s,sol,wing,0);
  var wb=[];for(var k=0;k<2;k++)wb.push(curve([[cx+f*sz*0.2,cy-sz*0.2+k*6],[cx-f*sz*0.4,cy-sz*0.25+k*6],[cx-f*sz*1.1,cy-sz*0.1+k*6]],4));A(s,wb);clipIn(s,hatch(wing,1.8,f*30),wing,[]);
  var body=blob([[cx+f*sz*1.2,cy-sz*0.3],[cx+f*sz*0.4,cy-sz*0.8],[cx-f*sz*0.8,cy-sz*0.5],[cx-f*sz*1.8,cy-sz*0.2],[cx-f*sz*2.4,cy+sz*0.3],[cx-f*sz*1.6,cy+sz*0.2],[cx-f*sz*0.6,cy+sz*0.7],[cx+f*sz*0.6,cy+sz*0.6]],5);
  LY(s,sol,body,0);topH(s,body,cy-sz*0.1,1.4,f*20);
  [[0.3,0.9],[-0.2,0.85]].forEach(function(t){var p=[cx+f*sz*t[0],cy+sz*t[1]];s.push([[p[0],p[1]-6],[p[0],p[1]+6],[p[0]+f*4,p[1]+8],[p[0],p[1]+6],[p[0]-f*3,p[1]+9]]);});
  var cn=[cx+f*sz*0.1,cy+sz*1.6],cw=sz*0.75,ch=sz*1.9,cone=[];
  for(var r=0;r<7;r++)for(var c=-1;c<=1;c++){var x=cn[0]+c*cw*0.6*(1-r/9)+(r%2?cw*0.3:0),y=cn[1]+r*ch/7;if(Math.abs(x-cn[0])>cw*(1-r/8))continue;cone.push(arc(x,y,cw*0.32*(1-r/10),ch/9,0,PI));}
  var CP=EP(cn[0],cn[1]+ch*0.45,cw,ch*0.55);LY(s,sol,CP,0);clipIn(s,cone,CP,[]);s.push([[cn[0],cn[1]-4],[cn[0],cn[1]-14]]);
  var br=bough(s,sol,R,[[4,cn[1]-RR(R,14,20)],[150,cn[1]-16],[296,cn[1]-RR(R,22,34)]],5,3.5,2.4);
  var nd=[];for(var x2=10;x2<290;x2+=RR(R,14,22)){var b=[x2,interpY(curve([[4,cn[1]-17],[150,cn[1]-16],[296,cn[1]-28]],6),x2)];for(var m=0;m<5;m++){var a=-PI/2+(m-2)*0.35+RR(R,-0.1,0.1),L=RR(R,14,22);nd.push([b,[b[0]+L*Math.cos(a)*0.8,b[1]+L*Math.sin(a)]]);}}behind(s,nd,sol);
  behind(s,[rows(4,296,6,196,RR(R,7,8.5))],sol.concat([br]));return s;});

S('Treecreeper on a trunk',['Spiral Up the Bark','Mouse of the Woods','Stiff Tail, Curved Bill','Up One Tree, Then the Next','Bark Brown'],function(R){
  var s=[],sol=[],f=sgn(R),tx=RR(R,130,170),tw=RR(R,40,46);
  // the small bird clinging upright, tail pressed to the bark, bill down-curved
  var bx=tx+f*tw*0.2,by=RR(R,90,110),sz=RR(R,15,17);
  var bill=curve([[bx+f*sz*0.6,by-sz*1.7],[bx+f*sz*1.2,by-sz*2.2],[bx+f*sz*1.5,by-sz*2.0]],4);s.push(bill);s.push([[bx+f*sz*0.6,by-sz*1.6],[bx+f*sz*1.5,by-sz*2.0]]);
  var hd=EP(bx+f*sz*0.2,by-sz*1.5,sz*0.45,sz*0.4);eye(s,bx+f*sz*0.35,by-sz*1.6,1.6);s.push([[bx-f*sz*0.1,by-sz*1.7],[bx+f*sz*0.5,by-sz*1.8]]);LY(s,sol,hd,0);
  var body=blob([[bx+f*sz*0.5,by-sz*1.3],[bx+f*sz*0.6,by-sz*0.2],[bx+f*sz*0.2,by+sz*0.7],[bx-f*sz*0.1,by+sz*1.8],[bx-f*sz*0.3,by+sz*0.6],[bx-f*sz*0.5,by-sz*0.8]],5);LY(s,sol,body,0);
  var wing=blob([[bx-f*sz*0.4,by-sz*1],[bx+f*sz*0.1,by-sz*0.6],[bx+f*sz*0.15,by+sz*0.6],[bx-f*sz*0.35,by+sz*0.4]],4);s.push(poly(wing));spots(s,wing,R,5,1.4,0);
  var tail=[[bx-f*sz*0.2,by+sz*0.8],[bx-f*sz*0.15,by+sz*2.6],[bx-f*sz*0.45,by+sz*2.4],[bx-f*sz*0.4,by+sz*0.8]];LY(s,sol,tail,1,90);
  s.push([[bx+f*sz*0.3,by+sz*0.4],[bx+f*sz*0.7,by+sz*0.6],[bx+f*sz*0.5,by+sz*0.9]]);
  // trunk with deep fissured bark, a mossy branch stub, ivy, other trunks behind
  var T=[[tx-tw,196],[tx-tw+4,4],[tx+tw-4,4],[tx+tw,196]];LY(s,sol,T,0);
  var fis=[];for(var x=tx-tw+6;x<tx+tw-4;x+=RR(R,6,9)){var c=[];for(var y=6;y<194;y+=RR(R,10,16))c.push([x+RR(R,-2.5,2.5),y]);fis.push(c);var y0=RR(R,20,170);fis.push([[x,y0],[x+5,y0+3]]);}clipIn(s,fis,T,sol.slice(0,-1));
  var st=[[tx-f*tw,150],[tx-f*(tw+22),142],[tx-f*(tw+22),132],[tx-f*tw,136]];LY(s,sol,st,1.4,0);
  for(var i=0;i<5;i++){var p=[tx-f*tw+f*RR(R,0,6),RR(R,140,190)];LY(s,sol,heartLeaf(p[0]-f*8,p[1],7,f*0.5),0);}
  var bg=[];for(var j=0;j<3;j++){var ox=pick(R,[RR(R,10,60),RR(R,240,290)]),ow=RR(R,10,18);bg.push([[ox,4],[ox,196]]);bg.push([[ox+ow,4],[ox+ow,196]]);A(bg,hatch(RP(ox,4,ox+ow*0.5,196),2.2,90));}
  A(bg,hatch(RP(4,4,296,196),RR(R,4.5,5.5),RR(R,20,35)));behind(s,bg,sol);return s;});

S('Pied wagtail',['Black and White, Bobbing','Car Park Regular','Tail Never Still','On the Wall Top','Chasing Midges'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,128,136),x=RR(R,130,170),sz=RR(R,16,18);
  // the bird on a stone wall top: dark bib and cap, white face, long tail tilted up
  var B=birdS(s,sol,R,x,wy,sz,f,{wg:1.6,bill:0.1,bl:0.35});
  var tail=[[x-f*sz*1.4,wy-sz*1.6],[x-f*sz*3.4,wy-sz*2.6],[x-f*sz*3.6,wy-sz*2.2],[x-f*sz*1.5,wy-sz*1.1]];LY(s,sol,tail,1.2,f*30);
  var bib=blob([[x+f*sz*0.9,wy-sz*1.5],[x+f*sz*1.2,wy-sz*1.1],[x+f*sz*0.6,wy-sz*0.8],[x+f*sz*0.4,wy-sz*1.3]],3);H(s,bib,0.9,0);
  var cap=[[x+f*sz*0.6,wy-sz*2.25],[x+f*sz*1.2,wy-sz*2.3],[x+f*sz*1.0,wy-sz*2.0],[x+f*sz*0.5,wy-sz*2.0]];H(s,cap,0.9,0);
  // a second wagtail further along, midges over the wall
  var x2=x+f*RR(R,-90,-70);if(x2>20&&x2<280){birdS(s,sol,R,x2,wy,sz*0.8,-f,{wg:1.6});LY(s,sol,[[x2+f*sz*1.1,wy-sz*1.3],[x2+f*sz*2.8,wy-sz*1.6],[x2+f*sz*2.8,wy-sz*1.3],[x2+f*sz*1.2,wy-sz*0.9]],1.2,0);}
  // dry-stone wall with capstones, lichen spots, a puddle on the path, the field and sky
  var wall=RP(4,wy,296,wy+40),cap2=[];for(var cx2=4;cx2<296;cx2+=RR(R,9,12))cap2.push([cx2,wy],[cx2+2,wy-6],[cx2+7,wy-7],[cx2+9,wy]);LY(s,sol,cap2.concat([[296,wy],[296,wy+2],[4,wy+2]]),0);
  LY(s,sol,wall,0);var st=[];for(var y=wy+6,row=0;y<wy+40;y+=RR(R,7,9),row++){st.push([[4,y],[296,y]]);for(var xx=4+row%2*8;xx<296;xx+=RR(R,14,22))st.push([[xx,y],[xx,Math.min(wy+40,y+8)]]);}clipIn(s,st,wall,[]);
  var bg=[];bg.push([[4,wy+40],[296,wy+40]]);bg.push(rows(4,296,wy+46,195,RR(R,5,6)));bg.push(EP(RR(R,60,240),wy+52,30,4));
  plain2(s,R,bg,sol,wy-20,RR(R,12,20),true);return s;});

S('Lapwing in a field',['Peewit','Crest Like a Wisp','Green Sheen, Dark Breast','Plough Edge in March','Tumbling Display'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),x=RR(R,120,180),sz=RR(R,22,25);
  // standing lapwing with its long upturned wisp crest and dark breast band, legs long
  var B=birdS(s,sol,R,x,gy,sz,f,{wg:1.4,bill:0.1,bl:0.3});
  var hc=[x+f*sz*0.95,gy-sz*1.95];s.push(curve([[hc[0]-f*sz*0.1,hc[1]-sz*0.4],[hc[0]-f*sz*0.6,hc[1]-sz*1.1],[hc[0]-f*sz*0.4,hc[1]-sz*1.4]],5));s.push(curve([[hc[0]-f*sz*0.1,hc[1]-sz*0.35],[hc[0]-f*sz*0.7,hc[1]-sz*0.9],[hc[0]-f*sz*0.6,hc[1]-sz*1.2]],5));
  var band=blob([[x+f*sz*1.1,gy-sz*1.6],[x+f*sz*1.25,gy-sz*1.15],[x+f*sz*0.5,gy-sz*1.0],[x+f*sz*0.4,gy-sz*1.5]],3);H(s,band,0.9,0);
  s.push([[x+f*sz*0.2,gy-sz*0.75],[x+f*sz*0.2,gy+2]]);
  // a second one far behind, crouched; ploughed furrows and the hedge line
  var x2=x-f*RR(R,70,100);if(x2>20&&x2<280)birdS(s,sol,R,x2,gy-24,sz*0.5,-f,{wg:1.2});
  var bg=[];furrows(bg,R,gy-30,RI(R,22,28),f>0?RR(R,-200,-100):RR(R,400,500));var hd=[[4,gy-30]];for(var hx=4;hx<296;hx+=RR(R,8,12))hd.push([hx+4,gy-30-RR(R,6,12)],[hx+8,gy-30]);bg.push(hd);for(var k=0;k<2;k++){var tx=RR(R,30,270);treeR(bg,R,tx,gy-30,RR(R,10,14),2.4);}
  fin(s,R,bg,sol,gy-33);return s;});

S('Song thrush with a snail',['The Anvil Stone','Speckled Breast','Crack and Feast','Garden Path, After Rain','Three Taps'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,160,166),x=RR(R,120,170),sz=RR(R,22,25);
  // thrush holding a snail shell in its bill beside the anvil stone, speckles on the breast
  var B=birdS(s,sol,R,x,gy,sz,f,{wg:1.6,bill:0.4,bl:0.5});
  var sp=[];for(var i=0;i<14;i++){var px=x+f*RR(R,sz*0.1,sz*1.1),py=RR(R,gy-sz*1.6,gy-sz*0.4);if(pip([px,py],B))sp.push([[px,py],[px+f*1.2,py+2.4],[px-f*0.6,py+2]]);}A(s,sp);
  var hx=x+f*sz*1.9,hy=gy-sz*1.4;var sh=EP(hx+f*5,hy+6,6,5.5);LY(s,sol,sh,0);s.push(spiral(hx+f*5,hy+6,0.5,5,2,0));
  var stn=stone(R,x+f*sz*2.2-24,gy-24,x+f*sz*2.2+24,gy+4);LY(s,sol,stn,RR(R,2,2.4),40);
  var frags=[];for(var j=0;j<4;j++){var fx=x+f*sz*2.2+RR(R,-34,34);frags.push(poly([[fx,gy+6],[fx+3,gy+2],[fx+6,gy+7]]));}A(s,frags);
  // path flagstones, grass edge, a flower border
  var bg=[];bg.push([[4,gy-20],[296,gy-20]]);bg.push(tufts(4,296,gy-20,RR(R,6,9),R));for(var k=0;k<7;k++){var px2=RR(R,10,290);bg.push([[px2,gy-20],[px2+RR(R,-3,3),gy-60]]);LY(bg,[],scallop(px2,gy-64,6,6,8,0.2),2,0);}
  cobbles(s,R,gy-14,sol);fin(s,R,bg,sol,gy-22);return s;});

S('Parrotfish on the reef',['Beak of Coral','Grazing the Reef','Sand Maker','Scales Like Tiles','Blue Hour Underwater'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,130,170),cy=RR(R,84,96),L=RR(R,74,80),Hh=RR(R,30,34);
  // big parrotfish: beak, tiled scales, sweeping tail and fins
  var fx=function(p){return [cx+f*p[0],cy+p[1]];};
  var beak=[[L,-2],[L+8,2],[L,8]].map(fx);LY(s,sol,beak,0);s.push(fx([L+1,3]).concat?[fx([L-6,3]),fx([L+6,3])]:[]);
  eye(s,cx+f*(L-14),cy-8,2.6);
  var body=blob([[L,-4],[L*0.6,-Hh],[0,-Hh-2],[-L*0.6,-Hh*0.6],[-L*0.9,-6],[-L*0.9,6],[-L*0.6,Hh*0.6],[0,Hh+2],[L*0.6,Hh*0.8],[L,8]].map(fx),5);
  var df=blob([[L*0.4,-Hh+2],[0,-Hh-12],[-L*0.6,-Hh*0.6-8],[-L*0.7,-Hh*0.5]].map(fx),4),pf=blob([[L*0.4,4],[L*0.1,16],[L*0.25,6]].map(fx),3);
  LY(s,sol,pf,0);s.push(rows(cx+f*L*0.1,cx+f*L*0.4,cy+6,cy+14,2.5));LY(s,sol,body,0);
  var sc=scallopRows(cx-L,cx+L,cy-Hh,cy+Hh,7,5);clipIn(s,[sc],body,[pf,EP(cx+f*(L-14),cy-8,6,6)]);s.push(arc(cx+f*(L-20),cy,14,Hh*0.9,f>0?-1:PI-1,f>0?1:PI+1));
  var tl=[[-L*0.85,-4],[-L*1.25,-Hh*0.9],[-L*1.15,0],[-L*1.25,Hh*0.9],[-L*0.85,4]].map(fx);LY(s,sol,tl,0);var tr=[];for(var k=-3;k<=3;k++)tr.push([fx([-L*0.85,0]),fx([-L*1.2,k*Hh*0.25])]);A(s,tr);
  LY(s,sol,df,0);s.push(comb(Math.min(cx,cx-f*L*0.6),Math.max(cx,cx-f*L*0.6),cy-Hh-2,-8,6));
  // coral heads and branching coral on the bed, a few small fish
  var bed=RR(R,166,172);for(var i=0;i<4;i++){var bx=RR(R,20,280),br=RR(R,16,26);var C=arc(bx,bed,br,br*0.9,PI,TAU);LY(s,sol,C,0);clipIn(s,[spiral(bx,bed,1,br-2,4,0)],poly(C),[]);}
  for(var j=0;j<3;j++){var ax=RR(R,20,280),pts=[[ax,bed]];var tip=[ax+RR(R,-10,10),bed-RR(R,30,46)];limb(s,sol,[[ax,bed],lerp([ax,bed],tip,0.5),tip],3,1.5,0,0);limb(s,sol,[lerp([ax,bed],tip,0.5),[ax+12,bed-30],[ax+18,bed-36]],2,1.2,0,0);}
  underwater(s,R,sol,bed);return s;});

S('Earwig on a dahlia',['Pincers Out','Hiding in the Petals','Pompom and Visitor','Garden at Dusk','Folded Wings'],function(R){
  var s=[],sol=[],cx=RR(R,130,170),cy=RR(R,86,96),r=RR(R,64,70),f=sgn(R);
  // the earwig crossing the bloom: pincers, segmented abdomen, wing cases, antennae
  var ex=cx+f*RR(R,-6,12),ey=cy-RR(R,4,10),a=RR(R,-0.4,0.4),Q=function(P){return rot(P.map(function(p){return [ex+f*p[0]*1.7,ey+p[1]*1.7];}),ex,ey,a);};
  var hd=Q(EP(30,0,6,5));LY(s,sol,hd,0);[-1,1].forEach(function(d){s.push(Q(curve([[34,d*3],[46,d*10],[58,d*8],[66,d*14]],4)));});
  var th=Q(RP(18,-6,26,6));LY(s,sol,th,0);var el=Q(RP(4,-7,18,7));LY(s,sol,el,1,90);
  var ab=[];for(var k=0;k<6;k++){var x0=4-k*5;ab.push(Q(RP(x0-5,-6+k*0.4,x0,6-k*0.4)));}ab.forEach(function(P){LY(s,sol,P,0);});
  [-1,1].forEach(function(d){LY(s,sol,Q(curve([[-26,d*3],[-36,d*6],[-44,d*2],[-46,-d*2]],4).concat(curve([[-44,-d*0.5],[-38,d*3.5],[-26,d*1.2]],4))),0);});
  for(var j=0;j<3;j++)[-1,1].forEach(function(d){s.push(Q([[22-j*5,d*5],[20-j*6,d*13],[16-j*6,d*16]]));});
  // dahlia: rings of quilled petals around a tight centre, two leaves and a bud
  var pc=EP(cx,cy,10,10);s.push(spiral(cx,cy,1,9,3,0));sol.push(pc);
  for(var ring=0;ring<=3;ring++){var rr=r*(0.34+ring*0.22),n=9+ring*4;for(var i=0;i<n;i++){var aa=i/n*TAU+ring*0.2;var p0=[cx+(rr*0.3)*Math.cos(aa),cy+(rr*0.3)*Math.sin(aa)*0.95],p1=[cx+rr*Math.cos(aa),cy+rr*Math.sin(aa)*0.95];
    var P=lens(p0,p1,r*0.08+ring*1.6);LY(s,sol,P,0);if(ring<2)s.push([lerp(p0,p1,0.2),lerp(p0,p1,0.8)]);}}
  var stx=cx+f*10;limb(s,sol,[[cx,cy+r*0.8],[stx,cy+r+30],[stx-f*6,196]],3,3.5,0,0);
  [[-1,150],[1,170]].forEach(function(v){var b=[stx-f*4,v[1]];var L2=lens(b,[b[0]+v[0]*60,b[1]-26],14);LY(s,sol,L2,0);s.push([b,[b[0]+v[0]*60,b[1]-26]]);clipIn(s,hatch(L2,2.4,v[0]*30),L2,[]);});
  behind(s,[rows(4,296,6,196,RR(R,6.5,7.5))],sol);return s;});

S('Mayfly over a stream',['One Day Only','Hatch at Evening','Three Long Tails','Lace Wings on the Riffle','The Trout Look Up'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,120,180),cy=RR(R,98,106),sc=RR(R,1.75,1.9);
  // a big mayfly at rest on a reed: upright veined wings, curved body and three tails
  var Q=function(P){return P.map(function(p){return [cx+f*p[0]*sc,cy+p[1]*sc];});};
  var wing=Q([[2,-2],[-4,-30],[8,-34],[16,-24],[10,-4]]);LY(s,sol,blob(wing,4),0);var v=[];for(var i=0;i<6;i++)v.push(Q([[4+i*1.6,-3],[-2+i*3,-30+i*1.2]]));A(s,v);
  var cross=[];for(var j=0;j<6;j++)cross.push(Q([[-2+j,-8-j*4],[10-j*0.5,-6-j*4]]));A(s,cross);
  var hw=Q([[6,-2],[12,-14],[16,-6]]);LY(s,sol,hw,0);
  var hd=Q(EP(16,0,2.6,2.4));LY(s,sol,hd,0);s.push(Q([[17,-2],[20,-6]]));
  var bd=tube(curve(Q([[14,0],[4,1],[-10,0],[-22,-4]]),6),function(u){return sc*(2.4-u*1.2);});LY(s,sol,bd.P,0);A(s,bands(bd,4));
  [-1,0,1].forEach(function(d){s.push(curve(Q([[-22,-4],[-34,-8+d*2],[-48,-14+d*5],[-60,-16+d*9]]),6));});
  for(var k=0;k<3;k++)s.push(Q([[12-k*4,1],[13-k*5,6],[15-k*6,9]]));
  var reed=curve([[cx+f*12*sc+f*2,cy+9*sc],[cx+f*6,cy+60],[cx,196]],6);LY(s,sol,tube(reed,function(){return 2.4;}).P,0);
  // stream with riffles, a rising trout ring, far bank with alders, a second mayfly and reeds
  var wy=RR(R,128,136),bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.4));
  var rx=RR(R,40,260);bg.push(EP(rx,wy+30,24,4));bg.push(EP(rx,wy+30,14,2.5));
  reedBed(bg,R,4,296,wy,20,46,RI(R,10,14));for(var t=0;t<3;t++){var tx=RR(R,20,280);treeR(bg,R,tx,wy,RR(R,14,20),2.4);}
  fin(s,R,bg,sol,wy-3);return s;});

S('Silkworm on a mulberry leaf',['Five Weeks of Eating','Before the Cocoon','The Sound of Chewing','Leaf Edge Scalloped','Fourth Moult'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,104,112);
  // the plump silkworm lying along the leaf, segment by segment, its head at a fresh bite in the edge
  var sp=curve([[cx-f*80,cy+24],[cx-f*36,cy+6],[cx+f*14,cy+18],[cx+f*62,cy-2]],8),T=tube(sp,function(u){return 10-Math.abs(u-0.45)*6;});
  var e=sp[sp.length-1],hd=EP(e[0]+f*6,e[1]-1,8,7);LY(s,sol,hd,0);s.push(EP(e[0]+f*10,e[1]+1,1.6,1.6));s.push(arc(e[0]+f*8,e[1]+4,3,2,0,PI));
  LY(s,sol,T.P,0);A(s,bands(T,4));for(var i=6;i<T.L.length-6;i+=8){var q=T.R[i];s.push([q,[q[0]-1.5,q[1]+4],[q[0]+1.5,q[1]+4],q]);}
  var hk=T.L[Math.floor(T.L.length*0.15)];s.push([hk,[hk[0]-f*4,hk[1]-7]]);
  for(var j=10;j<T.L.length-8;j+=12){var p=lerp(T.L[j],T.R[j],0.4);s.push(arc(p[0],p[1],3,1.6,0,PI));}
  // big serrated mulberry leaf: heart base, pointed tip, teeth all round, a bite at the edge; veins
  var tip=[cx+f*120,cy-60],base=[cx-f*110,cy+40],pts=[];
  for(var k=0;k<=60;k++){var t=k/60,a=t*TAU,w=Math.sin(a/2),x=lerp(base,tip,(1-Math.cos(a))/2),nx=-(tip[1]-base[1]),ny=tip[0]-base[0],nl=Math.hypot(nx,ny);
    var ww=78*Math.pow(Math.sin(a/2),0.8)*(1-0.35*((1-Math.cos(a))/2));var side=a<PI?1:-1;pts.push([x[0]+nx/nl*ww*side*f*Math.abs(Math.sin(a))/Math.max(0.15,Math.abs(Math.sin(a)))*Math.abs(Math.sin(a)),x[1]+ny/nl*ww*side*f*Math.abs(Math.sin(a))]);}
  var bite=[e[0]+f*18,e[1]-12];pts=pts.map(function(p){var d=Math.hypot(p[0]-bite[0],p[1]-bite[1]);return d<20?[bite[0]+(p[0]-bite[0])*20/d,bite[1]+(p[1]-bite[1])*20/d]:p;});
  var teeth=[];for(var m=0;m<pts.length-1;m++){var a2=pts[m],b2=pts[m+1],mm=lerp(a2,b2,0.5);teeth.push(a2,[mm[0]+(b2[1]-a2[1])*0.35*f,mm[1]-(b2[0]-a2[0])*0.35*f]);}teeth.push(pts[pts.length-1]);
  LY(s,sol,teeth,0);var vv=[[base,tip]];for(var v=1;v<7;v++){var q2=lerp(base,tip,v/8);[-1,1].forEach(function(d){vv.push(curve([q2,[q2[0]+d*14+f*14,q2[1]+d*-30*f+(-8)],[q2[0]+d*24+f*30,q2[1]+d*-50*f-10]],4));});}clipIn(s,vv,teeth,sol.slice(0,-1));
  limb(s,sol,[base,[base[0]-f*20,base[1]+20],[base[0]-f*30,196]],2.4,2,0,0);
  // twig with a cocoon and a second leaf behind, plain backdrop rows
  var bg=[],tw=curve([[4,28],[90,22],[200,34],[296,26]],6);bg.push(tw);var cxo=RR(R,70,230),co=EP(cxo,interpY(tw,cxo)+14,7,12);bg.push([[cxo,interpY(tw,cxo)],[cxo,interpY(tw,cxo)+3]]);bg.push(poly(co));A(bg,hatch(co,1.6,0));
  var l2=lens([cxo+40,interpY(tw,cxo+40)],[cxo+70,interpY(tw,cxo+40)+50],18);bg.push(poly(l2));A(bg,hatch(l2,2.6,40));
  behind(s,bg,sol);behind(s,[rows(4,296,6,196,RR(R,6,7))],sol.concat([co,l2]));return s;});

S('Witch hazel in bloom',['Spiders of Yellow','Flowers in January','Ribbon Petals','Scent on a Cold Path','Bare Twig, Bright Bloom'],function(R){
  var s=[],sol=[],f=sgn(R);
  // a close-up spray: zigzag twigs with clusters of crinkled ribbon petals at each joint
  var tw=[[[f>0?4:296,RR(R,170,186)],[150-f*20,120],[150+f*60,60],[f>0?280:20,24]],[[150-f*20,120],[150-f*60,70],[150-f*90,24]],[[150+f*60,60],[150+f*110,90],[f>0?296:4,110]]];
  var fl=[];tw.forEach(function(t){var c=curve(t,8);for(var i=6;i<c.length-2;i+=RI(R,7,9))fl.push(c[i]);});
  fl.forEach(function(p){var cl=RI(R,2,3);for(var c=0;c<cl;c++){var o=[p[0]+RR(R,-5,5),p[1]+RR(R,-5,5)];
      for(var k=0;k<4;k++){var a=k*TAU/4+R()*0.6,L=RR(R,14,20),q=[];for(var t=0;t<=8;t++){var u=t/8;q.push([o[0]+Math.cos(a)*L*u+Math.cos(a+PI/2)*2*Math.sin(u*PI*3),o[1]+Math.sin(a)*L*u+Math.sin(a+PI/2)*2*Math.sin(u*PI*3)]);}
        var back=q.map(function(pp,ii){var u=ii/8;return [pp[0]+Math.cos(a+PI/2)*1.6*(1-u),pp[1]+Math.sin(a+PI/2)*1.6*(1-u)];}).reverse();LS(s,sol,q.concat(back));}
      LY(s,sol,EP(o[0],o[1],3,3),1,0);}sol.push(EP(p[0],p[1],16,16));});
  tw.forEach(function(t,i){bough(s,sol,R,t,i?3:4.4,1.6,1.6);});
  // soft background: the shrub's other twigs as thin lines, horizontal rows, a low hedge line
  var bg=[];for(var j=0;j<10;j++){var x=RR(R,10,290),y=RR(R,120,190);bg.push(curve([[x,y],[x+RR(R,-20,20),y-RR(R,30,50)],[x+RR(R,-30,30),y-RR(R,60,90)]],5));}
  bg.push(rows(4,296,6,196,RR(R,6.5,7.5)));behind(s,bg,sol);return s;});

S('Coffee plant with cherries',['Red When Ripe','Highland Shade','Glossy Leaves, Green Fruit','Two Beans Inside','Picking Season'],function(R){
  var s=[],sol=[],f=sgn(R);
  // a branch heavy with clusters of cherries at the leaf joints, pairs of glossy wavy leaves
  var br=curve([[f>0?4:296,RR(R,70,90)],[150,RR(R,90,110)],[f>0?296:4,RR(R,60,80)]],10);
  for(var i=5;i<br.length-3;i+=RI(R,9,12)){var p=br[i];var n=RI(R,5,8);for(var k=0;k<n;k++){var c=[p[0]+RR(R,-16,16),p[1]+RR(R,4,20)],r=RR(R,7,8.5);var C=EP(c[0],c[1],r,r*1.1);LY(s,sol,C,0);s.push([[c[0]-1,c[1]+r*0.6],[c[0]+1,c[1]+r*0.8]]);if(R()<0.5)shadeE(s,c[0],c[1],r,r*1.1,1,0,1,0.3);}
    [-1,1].forEach(function(d){var a=d*RR(R,0.9,1.3)-PI/2*(d>0?-1:1)*0,L=RR(R,44,58),tip=[p[0]+RR(R,-20,20),p[1]+d*L];var lf=lens(p,tip,RR(R,11,14));LY(s,sol,lf,0);s.push(curve([p,lerp(p,tip,0.5),tip],4));
      var vv=[];for(var t=0.2;t<0.9;t+=0.15){var q=lerp(p,tip,t);vv.push([q,[q[0]+10,q[1]+d*-4]]);vv.push([q,[q[0]-10,q[1]+d*-4]]);}clipIn(s,vv,lf,[]);});}
  bough(s,sol,R,[br[0],br[Math.floor(br.length/2)],br[br.length-1]],4,2.6,1.8);
  // other branches and leaves faded behind, shade trees' trunks, hillside rows
  var bg=[];for(var m=0;m<6;m++){var lx=RR(R,10,290),ly=RR(R,10,190);var Lf=lens([lx,ly],[lx+RR(R,-36,36),ly+RR(R,-30,30)],10);bg.push(poly(Lf));}
  A(bg,hatch(RP(4,4,296,196),RR(R,5.5,6.5),RR(R,40,60)*sgn(R)));behind(s,bg,sol);return s;});

S('Tea bushes on a hillside',['Rows Like Contour Lines','Two Leaves and a Bud','Morning Mist Estate','Pluckers at Dawn','Green Steps'],function(R){
  var s=[],sol=[],f=sgn(R);
  // rounded clipped tea rows curving across the slope, a path between them, shade trees and a factory roof
  var rowsN=RI(R,6,7),ph=R()*6;for(var i=rowsN-1;i>=0;i--){var y=60+i*(130/rowsN)+12,amp=8+i*2,P=[];for(var x=4;x<=296;x+=4)P.push([x,y-amp*Math.sin(x/90+ph)-6-(i*2)]);
    var top=P.map(function(p,k){return [p[0],p[1]-RR(R,0,1.5)];}),bot=P.map(function(p){return [p[0],p[1]+10+i];});var sh=top.concat(bot.reverse());
    var bumpsT=[];for(var k=0;k<top.length-2;k+=2)A(bumpsT,arc(top[k][0]+4,top[k][1],4,2.5+R()*1.5,PI,TAU));LY(s,sol,sh,0);s.push(bumpsT);
    var lv=[];for(var x2=8;x2<292;x2+=RR(R,6,9)){var yy=interpY(top,x2)+RR(R,4,8+i);lv.push([[x2,yy],[x2+3,yy-2],[x2+6,yy]]);}clipIn(s,lv,sh,sol.slice(0,-1));}
  var px=RR(R,110,190),path=[[px-6,196],[px-2,130],[px+4,80],[px+6,60],[px+10,60],[px+10,80],[px+8,130],[px+12,196]];
  for(var t=0;t<2;t++){var tx=RR(R,30,270),ty=RR(R,50,80);LY(s,sol,EP(tx,ty-24,22,10),1.8,0);LY(s,sol,RP(tx-1.5,ty-16,tx+1.5,ty),0);}
  var bg=[];hills(bg,R,60,RR(R,20,34),RR(R,4,5));var fx=f>0?RR(R,220,260):RR(R,40,80);bg.push(poly([[fx-30,48],[fx-24,38],[fx+24,38],[fx+30,48]]));bg.push(rect(fx-26,48,fx+26,58));
  fin(s,R,bg,sol,40);return s;});

S('Bristlecone pine',['Five Thousand Winters','Twisted by Wind','Strip of Living Bark','White Mountains High','Older Than the Pyramids'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,166,172),bx=RR(R,130,170);
  // gnarled trunk twisting up, a dead silver limb, a few bottlebrush branches of needles, rocky ground
  var tr=[[bx-f*20,gy],[bx-f*6,gy-40],[bx+f*20,gy-70],[bx+f*4,gy-110],[bx-f*16,gy-130]],T=tube(curve(tr,8),function(u){return 22-u*14;});
  var dead=tube(curve([[bx+f*16,gy-72],[bx+f*60,gy-100],[bx+f*100,gy-96],[bx+f*120,gy-120]],6),function(u){return 5-u*3.5;});LY(s,sol,dead.P,0);s.push(curve([[bx+f*60,gy-100],[bx+f*80,gy-124],[bx+f*76,gy-140]],5));
  var brushes=[[bx-f*16,gy-130,-f],[bx+f*4,gy-110,f],[bx-f*6,gy-80,-f]];brushes.forEach(function(b){var c=curve([[b[0],b[1]],[b[0]+b[2]*30,b[1]-14],[b[0]+b[2]*56,b[1]-30]],6);var P=tube(c,function(u){return 9-u*3;}).P;LY(s,sol,P,0);clipIn(s,[zz(b[0]-60,b[0]+60,b[1]-50,b[1]+12,2.2)],P,[]);});
  LY(s,sol,T.P,0);var gr=[];for(var k=-3;k<=3;k++){var c=T.L.map(function(p,i){return lerp(p,T.R[i],0.5+k*0.13);});var tw=c.map(function(p,i){return [p[0]+Math.sin(i*0.15+k)*3,p[1]];});gr.push(tw);}clipIn(s,gr,T.P,[]);
  var strip=tube(curve([[bx-f*14,gy],[bx-f*2,gy-40],[bx+f*16,gy-70]],6),function(){return 4;}).P;s.push(poly(strip));H(s,strip,1.4,f*60);
  var rt=[];for(var j=0;j<4;j++){var a=[bx-f*20+RR(R,-10,20),gy-2];rt.push(curve([a,[a[0]+RR(R,-30,30),gy+6],[a[0]+RR(R,-50,50),gy+RR(R,10,20)]],5));}A(s,rt);
  for(var m=0;m<5;m++){var rx=RR(R,10,290),ry=RR(R,gy,gy+20);LY(s,sol,stone(R,rx-12,ry-8,rx+12,ry+4),2,50);}
  var bg=[];gnd(bg,R,gy);peaks(bg,R,gy-6,RR(R,50,70),RI(R,3,4),RR(R,3.5,4.5));fin(s,R,bg,sol,gy-8);return s;});

S('Mistletoe in an apple tree',['Green Ball in Bare Boughs','Kissing Bough','Old Orchard, Winter','Pearls of the Berry','Thrush Planted'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,176,182);
  // a round clump of forked mistletoe sprigs with paired leaves and white berries, in the crook of the apple boughs
  var mx=RR(R,130,170),my=RR(R,70,84),mr=RR(R,36,42);
  var spr=[];for(var i=0;i<16;i++){var a=i/16*TAU+R()*0.2,p0=[mx,my],p1=[mx+Math.cos(a)*mr*0.55,my+Math.sin(a)*mr*0.5],p2=[mx+Math.cos(a)*mr,my+Math.sin(a)*mr*0.9];spr.push([p0,p1,p2]);
    [-0.4,0.4].forEach(function(d){var q=[p2[0]+Math.cos(a+d)*8,p2[1]+Math.sin(a+d)*8];var L=lens(p2,q,3.4);LY(s,sol,L,0);});if(i%2){var b=EP(p1[0]+3,p1[1]+2,2,2);LY(s,sol,b,0);LY(s,sol,EP(p1[0]-2,p1[1]+3,2,2),0);}}
  A(s,spr);
  var bw=[[[f>0?4:296,gy-60],[mx-f*10,my+20],[mx,my]],[[mx,my],[mx+f*50,my-30],[mx+f*110,my-60]],[[mx,my],[mx-f*40,my-40],[mx-f*80,my-70]],[[mx-f*20,my+30],[mx-f*80,my+10],[mx-f*140,my+20]]];
  bw.forEach(function(b,i){bough(s,sol,R,b,i?5:9,i?2:6,2.2);});
  var trunk=[[150-f*120,gy],[150-f*118,gy-60]];LY(s,sol,tube(curve([[f>0?20:280,gy],[f>0?18:282,gy-40],[f>0?8:292,gy-62]],5),function(){return 12;}).P,2.4,90);
  // twigs fanning out, an old apple hanging on, orchard rows behind
  var tw=[];bw.forEach(function(b){var c=curve(b,6);for(var k=3;k<c.length;k+=4){var p=c[k];tw.push([p,[p[0]+RR(R,-14,14),p[1]-RR(R,10,20)],[p[0]+RR(R,-20,20),p[1]-RR(R,20,30)]]);}});behind(s,tw,sol);
  var ap=[mx+f*70,my-14];LY(s,sol,EP(ap[0],ap[1]+10,6,6),1.4,0);s.push([ap,[ap[0],ap[1]+4]]);
  var bg=[];gnd(bg,R,gy);for(var t=0;t<4;t++){treeR(bg,R,RR(R,20,280),gy,RR(R,12,16),2.8);}fin(s,R,bg,sol,gy-3);return s;});

S('Christmas cactus',['Pink Tips in December','Segments and Buds','Grandmother\'s Plant','Forty Years on the Sill','Drooping Bells'],function(R){
  var s=[],sol=[],ty=RR(R,150,156),cx=RR(R,130,170),f=sgn(R);
  // arching chains of flat toothed segments, each tip ending in a hanging flower or bud; the clay pot
  var pt=ty-46,chains=RI(R,7,9),fls=[];
  for(var c=0;c<chains;c++){var a=-PI/2+(c/(chains-1)-0.5)*2.6+RR(R,-0.1,0.1),p=[cx+RR(R,-14,14),pt],dir=a;
    for(var k=0;k<RI(R,4,5);k++){var L=RR(R,14,17),q=[p[0]+Math.cos(dir)*L,p[1]+Math.sin(dir)*L];var seg=lens(p,q,5.2);var sg=[];for(var t=0;t<seg.length;t+=3)sg.push(seg[t]);sg=scallopOutline(seg);LY(s,sol,sg,0);s.push([p,q]);p=q;dir+=(dir>-PI/2?0.3:-0.3)*RR(R,0.6,1.2);}
    fls.push([p,dir]);}
  fls.forEach(function(v){var p=v[0],d=v[1]+(Math.cos(v[1])>0?0.6:-0.6),tip=[p[0]+Math.cos(d)*28,p[1]+Math.sin(d)*28+8];
    var bell=lens(p,tip,7);var petals=[[tip[0]-8,tip[1]-6],[tip[0]+Math.cos(d)*6,tip[1]+6],[tip[0]+8,tip[1]-6]];LY(s,sol,petals,0);LY(s,sol,bell,1.4,(d*180/PI)+90);
    s.push(curve([tip,[tip[0]+Math.cos(d)*10,tip[1]+10],[tip[0]+Math.cos(d)*12,tip[1]+16]],4));});
  var pot=[[cx-30,pt],[cx+30,pt],[cx+24,ty],[cx-24,ty]];LY(s,sol,RP(cx-34,pt-2,cx+34,pt+8),0);LY(s,sol,pot,RR(R,2.2,2.6),f*60);
  var sau=EP(cx,ty+2,32,5);LY(s,sol,sau,0);
  // window sill and frame with the dark panes behind
  var bg=[];tableS(bg,R,ty+4,'none');bg.push(rect(30,10,270,ty));bg.push([[150,10],[150,ty]]);bg.push([[30,ty*0.5],[270,ty*0.5]]);A(bg,hatch(RP(34,14,266,ty-4),RR(R,3,3.6),RR(R,40,60)));
  behind(s,bg,sol);return s;});

S('Paperwhites in a bowl',['Bulbs on Pebbles','Stars on Tall Stems','Forced for Winter','White Over Green','A Scent Too Strong'],function(R){
  var s=[],sol=[],ty=RR(R,156,162),cx=RR(R,130,170),f=sgn(R);
  // tall stems with clusters of six-petal stars, blade leaves, bulbs sitting in pebbles in a shallow bowl
  var bw=RR(R,56,62),bt=ty-24,n=RI(R,5,7);
  for(var i=0;i<n;i++){var bx=cx-bw*0.6+i*(bw*1.2/(n-1)),top=RR(R,24,50),lean=RR(R,-14,14),hd=[bx+lean,top];
    for(var k=0;k<RI(R,3,5);k++){var a=-PI/2+(k-2)*0.6,fc=[hd[0]+Math.cos(a)*14,hd[1]+Math.sin(a)*8+6];var st=[];for(var p=0;p<12;p++){var aa=p*PI/6,rr=p%2?3.5:8.5;st.push([fc[0]+rr*Math.cos(aa),fc[1]+rr*Math.sin(aa)]);}LY(s,sol,st,0);LY(s,sol,EP(fc[0],fc[1],2.4,2.4),1,0);s.push([hd,fc]);}
    LY(s,sol,[[bx-1,bt-8],[bx+lean-1,top],[bx+lean+1,top],[bx+1,bt-8]],0);
    var lf=[[bx+2,bt-6],[bx+RR(R,10,24)*sgn(R),RR(R,50,90)],[bx+4,bt-6]];LY(s,sol,lf,0);
    var bl=onion(bx,bt+2,10,18);LY(s,sol,bl,0);s.push([[bx-4,bt-6],[bx-6,bt+2]]);}
  var bowl=[[cx-bw-6,bt]].concat(arc(cx,bt,bw+6,26,PI,0).reverse().reverse()).concat([[cx+bw+6,bt]]);bowl=[[cx-bw-6,bt]].concat(arc(cx,bt,bw+6,24,PI,0)).concat([[cx+bw+6,bt]]);
  var pb=[];for(var j=0;j<16;j++)pb.push(EP(cx+RR(R,-bw,bw),bt+RR(R,-3,2),3,2));behind(s,pb,sol);
  LY(s,sol,EP(cx,bt,bw+6,7),0);LY(s,sol,bowl,0);clipIn(s,[zz(cx+f*bw*0.2,cx+f*(bw+8),bt,ty,2.4)],bowl,[]);LY(s,sol,EP(cx,ty-1,24,4),0);
  return wallT(s,R,ty+1,sol);});

// ---- batch 31 Daily Super Sketch: Ship's galley (type 1, interior, no sky) ----
MASTER={name:"Ship's galley",titles:['Cook\'s Domain, Below Decks','Fiddle Rails Up','Supper in a Swell','Stove Lit, Portholes Grey','The Warmest Place Aboard','Lantern Swinging'],build:function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),bh=RR(R,30,36);
  // --- foreground: stove in the middle with fiddle rails, kettle and stockpot, stovepipe up through the beams
  var sx=RR(R,136,164),sw=RR(R,46,52),st=RR(R,112,118);
  var kx=sx-sw*0.45,kb=st-3;var ket=[[kx-14,kb],[kx-12,kb-20],[kx+12,kb-20],[kx+14,kb]];
  s.push(steam(kx-20,kb-22,26,0));LY(s,sol,[[kx-12,kb-14],[kx-24,kb-22],[kx-22,kb-18],[kx-12,kb-8]],0);LY(s,sol,EP(kx,kb-22,6,2.5),0);s.push(arc(kx,kb-22,12,12,PI,TAU));LY(s,sol,ket,1.2,90);
  var px=sx+sw*0.4,pr=RR(R,18,20),ph=RR(R,26,30);s.push(steam(px-6,st-ph-6,30,1));s.push(steam(px+6,st-ph-8,24,2));
  var lid=EP(px,st-ph-2,pr,4);LY(s,sol,lid,0);LY(s,sol,EP(px,st-ph-6,3,2),0);cylS(s,sol,px,st-3,pr,ph,2,90);
  var rail=[];[-1,1].forEach(function(d){rail.push([[sx+d*sw,st-12],[sx+d*sw,st-3]]);});var rl=RP(sx-sw-2,st-14,sx+sw+2,st-11);LY(s,sol,rl,0);s.push(comb(sx-sw,sx+sw,st-3,9,12));
  var top=RP(sx-sw-4,st-3,sx+sw+4,st+4);LY(s,sol,top,1.2,0);
  var fb=RP(sx-sw,st+4,sx+sw,fy-6),od=RP(sx-sw+8,st+12,sx-4,st+44),fd=RP(sx+4,st+12,sx+sw-8,st+30),ash=RP(sx+4,st+34,sx+sw-8,st+46);
  [od,fd,ash].forEach(function(P){LY(s,sol,P,0);});s.push(rows(sx+8,sx+sw-12,st+15,st+28,3));s.push(comb(sx+6,sx+sw-10,st+46,8,4));s.push(EP(sx-10,st+28,2,2));
  s.push(rect(sx-sw+12,st+16,sx-8,st+40));LY(s,sol,fb,0);H(s,RP(sx-sw+2,st+48,sx+sw-2,fy-8),RR(R,2.2,2.6),f*30);H(s,RP(sx-sw+2,st+6,sx+sw-2,st+11),1.2,0);
  [-1,1].forEach(function(d){LY(s,sol,RP(sx+d*(sw-4)-4,fy-6,sx+d*(sw-4)+4,fy),0);});
  var pipe=RP(sx-6,bh+10,sx+6,st-14);LY(s,sol,pipe,0);clipIn(s,[zz(sx+1,sx+7,bh+10,st-14,2)],pipe,[]);s.push([[sx-8,bh+40],[sx+8,bh+40]]);s.push([[sx-8,bh+42],[sx+8,bh+42]]);
  // --- left: dresser with fiddle-railed shelves of plates, jars and mugs on hooks
  var dx0=RR(R,14,22),dx1=sx-sw-RR(R,14,20),dT=RR(R,58,64),shelves=[dT,dT+30,dT+58];
  shelves.forEach(function(y,i){var sh=RP(dx0,y,dx1,y+4);LY(s,sol,sh,0);s.push([[dx0,y-8],[dx1,y-8]]);s.push(comb(dx0+4,dx1-4,y,8,10));
    if(i===0){for(var x=dx0+8;x<dx1-10;x+=14){var pl=EP(x+6,y-12,7,12);LY(s,sol,pl,0);s.push(EP(x+6,y-12,4,8));}}
    else if(i===1){for(var x2=dx0+10;x2<dx1-12;x2+=RR(R,15,19)){var jh=RR(R,14,20);LY(s,sol,RP(x2-5,y-jh-3,x2+5,y-jh),0);var J=RP(x2-6,y-jh,x2+6,y);LY(s,sol,J,0);s.push(rows(x2-5,x2+5,y-jh*0.6,y-2,2.4));}}
    else{for(var x3=dx0+12;x3<dx1-10;x3+=RR(R,18,22)){var hk=[x3,y+4];s.push([hk,[hk[0],hk[1]+5]]);mug(s,sol,x3,y+22,6,12,1,1);}}});
  var cab=RP(dx0,shelves[2]+30,dx1,fy);LY(s,sol,cab,0);var cm=(dx0+dx1)/2;s.push(rect(dx0+4,shelves[2]+34,cm-2,fy-4));s.push(rect(cm+2,shelves[2]+34,dx1-4,fy-4));s.push(EP(cm-5,shelves[2]+60,1.5,1.5));s.push(EP(cm+5,shelves[2]+60,1.5,1.5));
  [dx0,dx1].forEach(function(x){LY(s,sol,RP(x-3,dT-12,x+3,fy),0);});
  // --- right: gimballed table with raised edges, bench, water cask with spigot, sack of potatoes
  var tx0=sx+sw+RR(R,20,26),tx1=292,ty=RR(R,132,138);
  var cx=(tx0+tx1)/2;var cask=[[cx-18,fy]].concat(curve([[cx-22,fy-14],[cx-24,fy-32],[cx-20,fy-50]],4)).concat([[cx+20,fy-50]]).concat(curve([[cx+24,fy-32],[cx+22,fy-14],[cx+18,fy]],4));
  LY(s,sol,[[cx-24,fy-30],[cx-34,fy-30],[cx-34,fy-26],[cx-24,fy-26]],0);LY(s,sol,cask,0);[fy-44,fy-30,fy-12].forEach(function(y){s.push([[cx-23,y],[cx+23,y]]);});clipIn(s,[zz(cx+6,cx+26,fy-50,fy,2.6)],cask,[]);
  var tb=RP(tx0,ty,tx1,ty+6);LY(s,sol,tb,0);s.push([[tx0,ty-4],[tx1,ty-4]]);s.push(comb(tx0,tx1,ty,4,8));
  var bowl=[[tx0+16,ty-4]].concat(arc(tx0+30,ty-4,14,10,PI,0)).concat([[tx0+44,ty-4]]);LY(s,sol,bowl,1.2,0);LY(s,sol,EP(tx0+30,ty-4,14,3),0);
  var loaf=[[tx1-44,ty-4]].concat(arc(tx1-28,ty-4,16,12,PI,TAU).slice(1));LY(s,sol,loaf,0);s.push(arc(tx1-28,ty-6,8,6,PI*1.2,PI*1.8));
  [tx0+4,tx1-4].forEach(function(x){LY(s,sol,RP(x-3,ty+6,x+3,fy),0);});LY(s,sol,RP(tx0+3,ty+40,tx1-3,ty+44),0);
  // --- hanging from the beams: pans, a ladle, a lantern on its hook
  var hang=[];var hx0=sx+sw+30,hx1=286;
  for(var h=0;h<2;h++){var hx=sx+sw+14+h*22,r=RR(R,9,12),L=RR(R,8,16),cy=bh+16+L+r;s.push([[hx,bh+10],[hx,cy-r-14]]);
    var pan=EP(hx,cy,r,r);LY(s,sol,pan,0);s.push(spiral(hx,cy,1,r-2,2,0));LY(s,sol,RP(hx-2,cy-r-14,hx+2,cy-r),0);}
  var lx=RR(R,tx0+20,tx1-30),la=RR(R,-0.2,0.2),lt=bh+18,Lb=lt+38;var Q=function(P){return rot(P,lx,bh+10,la);};
  s.push(Q([[lx,bh+10],[lx,lt]]));LY(s,sol,Q(arc(lx,lt+4,6,4,PI,TAU)),0);var cage=Q(RP(lx-9,lt+6,lx+9,Lb));s.push(Q([[lx-9,lt+6],[lx+9,Lb]]));LY(s,sol,Q(EP(lx,lt+20,4,7)),1,0);
  LY(s,sol,cage,0);s.push(Q([[lx-3,lt+6],[lx-3,Lb]]));s.push(Q([[lx+3,lt+6],[lx+3,Lb]]));LY(s,sol,Q(RP(lx-11,Lb,lx+11,Lb+4)),1.2,0);
  // --- room: deck beams with knees across the top, curving hull sides, portholes in the back bulkhead, plank floor
  var bg=[];for(var b=0;b<3;b++){var y=6+b*((bh-6)/2);}var beam=RP(4,bh,296,bh+10);bg.push(poly(beam));A(bg,hatch(beam,1.6,0));
  [40,150,260].forEach(function(x){bg.push(poly([[x-16,bh+10],[x+16,bh+10],[x+4,bh+22],[x-4,bh+22]]));});
  A(bg,hatch(RP(4,4,296,bh),RR(R,2.6,3),90));bg.push([[4,4],[296,4]]);
  var pp=[RR(R,96,112),RR(R,196,214)];if(R()<0.5)pp=[pp[0]];
  var holes=[],pt=[];pp.forEach(function(x){var y=RR(R,74,82),r=13;var o=EP(x,y,r+5,r+5),i=EP(x,y,r,r);holes.push(o);pt.push(spiral(x,y,r,r+5,3,0));pt.push(poly(i));
    pt.push(waterS(R,x-r+2,x+r-2,y-2,y+r-3,3,0.8));pt.push([[x-r+2,y-4],[x+r-2,y-4]]);});
  var hull=[[4,bh+10],[18,fy-10],[4,fy]];bg.push([[4,bh+10],[18,fy-10]]);bg.push([[296,bh+10],[282,fy-10]]);bg.push([[18,fy-10],[282,fy-10]]);
  var wall=RP(4,bh+10,296,fy-10);var pl=[rows(4,296,bh+16,fy-12,RR(R,8,9.5))];[RR(R,60,80),RR(R,220,240)].forEach(function(x){pl.push([[x,bh+10],[x,fy-10]]);pl.push([[x+5,bh+10],[x+5,fy-10]]);});
  A(bg,pl);var fl=[];floorS(fl,R,fy,RI(R,18,22));A(bg,fl);
  behind(s,pt,sol);behind(s,bg,sol.concat(holes));return s;}};

return {number:31,startedOn:"2026-12-11",notes:NOTES31,master:MASTER||undefined,subjects:SUBJ};
})();
