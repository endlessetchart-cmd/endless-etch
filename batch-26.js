// Endless Etch — batch 26. 48 subjects for 2026-12-06 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

S('Gerenuk browsing an acacia',['Standing Tall to Feed','Neck Like a Question','Thorn and Tongue','On Hind Legs, Noon','Reaching the Top Shelf'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),gy=RR(R,176,182),hx=150-f*RR(R,22,34);
  var hip=[hx,gy-RR(R,40,44)],sh=[hx+f*RR(R,14,18),gy-RR(R,86,92)],hd=[sh[0]+f*RR(R,14,18),sh[1]-RR(R,32,36)];
  // head with big ears and a short muzzle reaching into the crown
  var head=blob([[hd[0]-f*5,hd[1]-5],[hd[0]+f*6,hd[1]-6],[hd[0]+f*16,hd[1]+2],[hd[0]+f*15,hd[1]+6],[hd[0]+f*4,hd[1]+7],[hd[0]-f*6,hd[1]+4]],4);
  LY(s,sol,EP(hd[0]+f*3,hd[1]-1,1.5,1.5),0.6,0);LY(s,sol,head,0);s.push([[hd[0]-f*2,hd[1]+2],[hd[0]+f*12,hd[1]+5]]);
  [[-0.6,1],[0.1,0.85]].forEach(function(e){var b=[hd[0]-f*3,hd[1]-4],t=[b[0]-f*12*e[1],b[1]-14*e[1]+e[0]*6];LY(s,sol,lens(b,t,4),0);s.push([b,lerp(b,t,0.7)]);});
  // forelegs up against the branch
  var br=[hd[0]+f*24,hd[1]+18];
  limb(s,sol,[[sh[0],sh[1]+8],[sh[0]+f*14,sh[1]+2],[br[0]-f*4,br[1]+4]],3.4,2.2,0,0);limb(s,sol,[[sh[0]-f*2,sh[1]+12],[sh[0]+f*12,sh[1]+12],[br[0]-f*8,br[1]+12]],3.4,2.2,1.2,0);
  // neck and upright body
  var neck=limb(s,sol,[[sh[0]-f*2,sh[1]+6],lerp(sh,hd,0.5),[hd[0]-f*3,hd[1]+5]],7,4.5,0,0);clipIn(s,[zz(sh[0]-12,sh[0]+30,hd[1],sh[1]+8,2.2)],neck.filter(function(_,i){return true;}).slice(0));
  var body=blob([[hip[0]-f*14,hip[1]+6],[hip[0]-f*12,hip[1]-14],[sh[0]-f*12,sh[1]+4],[sh[0]+f*4,sh[1]-4],[sh[0]+f*10,sh[1]+16],[hip[0]+f*12,hip[1]-8],[hip[0]+f*10,hip[1]+8]],6);
  LY(s,sol,body,0);clipIn(s,hatch(RP(hip[0]-30,sh[1]-10,hip[0]+30,hip[1]+20),2,f*-60),body,[blob([[hip[0]+f*2,hip[1]],[sh[0]+f*2,sh[1]+14],[sh[0]+f*8,sh[1]+18],[hip[0]+f*10,hip[1]]],3)]);
  s.push(quad([hip[0]-f*12,hip[1]-14],[hip[0]-f*20,hip[1]-8],[hip[0]-f*18,hip[1]+2],6));
  // hind legs with a backward hock
  [0,1].forEach(function(i){var o=i*7;limb(s,sol,[[hip[0]-f*(6-o),hip[1]+4],[hip[0]-f*(16-o),hip[1]+24],[hip[0]-f*(6-o),gy-12],[hip[0]-f*(4-o),gy-1]],5,2,i?0:1.3,90);s.push([[hip[0]-f*(8-o),gy],[hip[0]-f*(0-o),gy]]);});
  // acacia: trunk, branch arms and a flat thorny crown around the head
  var tx=br[0]+f*RR(R,30,40),cy=hd[1]-RR(R,0,4);
  bg.push([[tx-2,gy],[tx-2,cy+30],[br[0],br[1]]]);bg.push([[tx+2,gy],[tx+2,cy+28],[tx+f*30,cy+8]]);
  var crown=blob([[hd[0]-f*40,cy+6],[hd[0]-f*20,cy-14],[tx,cy-18],[tx+f*60,cy-10],[tx+f*70,cy+8],[tx,cy+14],[hd[0]+f*10,cy+12]],6);
  crown=crown.map(function(p){return [Math.max(5,Math.min(295,p[0])),Math.max(6,p[1])];});bg.push(poly(crown));A(bg,hatch(crown,1.8,f*15));for(var k=0;k<6;k++){var bx=br[0]+f*k*8;bg.push([[bx,br[1]-k*3],[bx+f*3,br[1]-k*3-4]]);}
  savannaBG(s,R,bg,sol,gy);return s;});

S('Saiga antelope on the steppe',['Nose for the Cold','Amber Horns','Steppe Wanderer','Dust on the Wind','Long Way to Water'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,164,172),f=sgn(R),cx=RR(R,140,165);
  var o={cx:cx,gy:gy,L:RR(R,70,78),H:RR(R,34,38),leg:RR(R,34,38),f:f,nl:RR(R,14,18),nu:RR(R,0.35,0.55),hl:22,hh:15,lw:3,g:2.2,ear:0.15,bodyG:0};
  var by=gy-o.leg-o.H*0.5,top=by-o.H*0.5,nb=[cx+f*o.L*0.4,top+o.H*0.3],hd=[nb[0]+f*o.nl*Math.cos(o.nu),nb[1]-o.nl*Math.sin(o.nu)];
  // translucent amber horns, ringed, leaning back
  [0,4].forEach(function(dd){var b=[hd[0]+f*(2+dd*0.3),hd[1]-6],t=[b[0]-f*(6+dd),b[1]-RR(R,24,28)];var P=lens(b,t,2.2);LY(s,sol,P,0);clipIn(s,[zz(Math.min(b[0],t[0])-3,Math.max(b[0],t[0])+3,t[1],b[1],2)],P);});
  // the big drooping nose
  var nz=blob([[hd[0]+f*14,hd[1]-6],[hd[0]+f*24,hd[1]-2],[hd[0]+f*27,hd[1]+8],[hd[0]+f*22,hd[1]+14],[hd[0]+f*12,hd[1]+10]],4);LY(s,sol,nz,0);
  s.push(arc(hd[0]+f*22,hd[1]+9,3,2,0,PI));s.push([[hd[0]+f*16,hd[1]-2],[hd[0]+f*19,hd[1]+8]]);
  var q=Q4(s,sol,R,o);
  // pale woolly winter coat: scalloped belly fringe and shaded back
  s.push(fringe(cx-f*o.L*0.42,cx+f*o.L*0.35,q.bot-2,4,4,R).map(function(p){return p;}));topH(s,q.body,top+o.H*0.35,2.2,f*20);
  limb(s,sol,[q.tail,[q.tail[0]-f*5,q.tail[1]+8]],2.2,1,0,0);
  // a second saiga far behind, small
  var hy=gy-RR(R,22,28);for(var h=0;h<RI(R,3,4);h++){var x2=cx-f*RR(R,70,130)+h*f*-14,g2=hy+RR(R,-2,3);var P2=blob([[x2-9,g2-11],[x2+9,g2-12],[x2+f*14,g2-16],[x2+f*15,g2-11],[x2+f*9,g2-8],[x2-9,g2-7]],4);bg.push(poly(P2));A(bg,hatch(P2,1.2,30));
  bg.push(zz(x2-6,x2+7,g2-8,g2,4.3));}
  bg.push(tufts(4,296,gy,5,R));outdoor(s,R,bg,sol,hy,RR(R,12,20));return s;});

S('Takin on a mountain slope',['Golden Fleece','Roman Nose, Thick Neck','Bamboo Line','Heavy-Shouldered','Cloud Pasture'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174),f=sgn(R),cx=RR(R,140,160);
  var o={cx:cx,gy:gy,L:RR(R,88,96),H:RR(R,50,56),leg:RR(R,22,26),f:f,nl:RR(R,10,14),nu:RR(R,-0.1,0.15),hl:30,hh:24,lw:5,g:2.4,ear:0.1,bodyG:0,legs:[0.32,-0.32]};
  var by=gy-o.leg-o.H*0.5,top=by-o.H*0.5,nb=[cx+f*o.L*0.4,top+o.H*0.3],hd=[nb[0]+f*o.nl*Math.cos(o.nu),nb[1]-o.nl*Math.sin(o.nu)];
  // horns: out from the brow, then sweeping back and up
  [0,1].forEach(function(i){var b=[hd[0]+f*(4+i*4),hd[1]-10],pts=[b,[b[0]-f*(10+i*2),b[1]-10],[b[0]-f*(18+i*3),b[1]-4],[b[0]-f*(20+i*3),b[1]-16]];horn(s,sol,pts,3.6,0.9,i?1.2:0,30);});
  var q=Q4(s,sol,R,o);
  // big arched Roman nose over the head outline and a shaggy throat beard
  s.push(quad([hd[0]+f*2,hd[1]-10],[hd[0]+f*30,hd[1]-12],[hd[0]+f*30,hd[1]+10],10));
  s.push(fringe(hd[0]-f*6,hd[0]+f*14,hd[1]+12,6,3,R));
  // shaggy coat: fringe under the belly, long-hair hatching on the shoulders
  s.push(fringe(cx-f*o.L*0.45,cx+f*o.L*0.4,q.bot-1,7,4,R));clipIn(s,hatch(RP(cx-60,top-10,cx+60,q.bot),2.2,f*75),q.body,[]);
  // slope, rocks, rhododendron scrub and peaks
  var sl=[];for(var x=4;x<=296;x+=4)sl.push([x,gy+(x-150)*f*-0.06]);bg.push(sl);A(bg,hatch(sl.concat([[296,196],[4,196]]),3.2,f*12));
  rocks(bg,[],R,4,90,gy,14,3);for(var b2=0;b2<3;b2++){var bx=RR(R,200,290);var bu=scallop(bx,gy-10,RR(R,10,16),8,7,0.15);bu.pop();bg.push(poly(bu));A(bg,hatch(bu,2,50));}
  peaks(bg,R,gy-30,RR(R,60,80),RI(R,3,4),2.6);return fin2(s,R,bg,sol,gy-31);});

S('Kinkajou in the canopy',['Honey Bear at Night','Tail Round the Branch','Fruit by Moonlight','Upside-Down Snack','Velvet Climber'],function(R){
  var s=[],sol=[],f=sgn(R),by=RR(R,112,120),cx=RR(R,130,160);
  // round head with small round ears and big eyes, holding a fig
  var hc=[cx+f*36,by-30],head=EP(hc[0],hc[1],14,12);
  var fig=EP(hc[0]+f*8,hc[1]+18,6,7);LY(s,sol,fig,0);s.push([[hc[0]+f*8,hc[1]+11],[hc[0]+f*10,hc[1]+8]]);shadeE(s,hc[0]+f*8,hc[1]+18,6,7,1.2,60,1,0.4);
  limb(s,sol,[[hc[0]-f*4,hc[1]+12],[hc[0]+f*2,hc[1]+22],[hc[0]+f*6,hc[1]+20]],3,2.4,1.2,0);
  [[-9,-10],[9,-10]].forEach(function(e){LY(s,sol,EP(hc[0]+e[0],hc[1]+e[1],4,3.5),0);});
  eye(s,hc[0]+f*4,hc[1]-2,2.4);eye(s,hc[0]-f*4,hc[1]-2,2.4);s.push(EP(hc[0]+f*1,hc[1]+5,2,1.4).concat([[hc[0]+f*1,hc[1]+8]]));
  LY(s,sol,head,0);clipIn(s,hatch(RP(hc[0]-16,hc[1]-14,hc[0]+16,hc[1]+14),1.6,40),head,[EP(hc[0],hc[1]+1,9,7)]);
  // long body along the branch, legs gripping, prehensile tail wrapped round below
  var body=blob([[cx-f*40,by-12],[cx-f*20,by-28],[cx+f*10,by-30],[cx+f*30,by-26],[cx+f*34,by-14],[cx+f*10,by-6],[cx-f*30,by-4]],6);
  [cx+f*24,cx-f*28].forEach(function(x){limb(s,sol,[[x,by-12],[x+f*3,by-2],[x+f*5,by+2]],4,3,1.2,90);});
  LY(s,sol,body,0);clipIn(s,hatch(RP(cx-60,by-40,cx+60,by),2,f*20),body,[]);
  var tl=[[cx-f*40,by-10],[cx-f*56,by-4],[cx-f*58,by+12],[cx-f*48,by+16],[cx-f*44,by+6],[cx-f*52,by+2],[cx-f*62,by+18],[cx-f*58,by+36],[cx-f*48,by+40]];
  limb(s,sol,tl,4.5,2,1.6,f*60);
  // the branch, a side twig with leaves, and other boughs behind
  var br=bough(s,sol,R,[[4,by+RR(R,4,10)],[cx-40,by+2],[cx+40,by],[296,by+RR(R,-14,-4)]],7,5,2.4);
  spray(s,sol,R,[cx+f*80,by-4],RI(R,4,6),f);spray(s,sol,R,[cx-f*90,by+4],RI(R,3,5),-f);
  var bb=[];[[[4,40],[100,60],[200,48],[296,70]],[[4,160],[120,170],[296,150]]].forEach(function(p){var t=tube(curve(p,6),function(u){return 5-u*2;});bb.push(poly(t.P));A(bb,hatch(t.P,2.2,0));});
  for(var i=0;i<4;i++){var lx=RR(R,20,280),ly=pick(R,[RR(R,60,80),RR(R,150,170)]);bb.push(poly(lens([lx,ly],[lx+RR(R,-14,14),ly+RR(R,10,16)],4)));}
  behind(s,bb,sol);rowsBG(s,sol,R);return s;});

S('Proboscis monkey by a river',['The Big Nose','Mangrove Lookout','Belly in the Sun','Over the Brown Water','Long Tail Hanging'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),by=RR(R,104,110),cx=RR(R,135,160),wy=RR(R,154,160);
  // face in profile-ish three-quarter: big pear nose hanging over the mouth
  var hc=[cx+f*10,by-64];
  var nose=blob([[hc[0]+f*6,hc[1]-2],[hc[0]+f*13,hc[1]+2],[hc[0]+f*19,hc[1]+12],[hc[0]+f*16,hc[1]+20],[hc[0]+f*8,hc[1]+19],[hc[0]+f*5,hc[1]+8]],4);LY(s,sol,nose,0);shadeE(s,hc[0]+f*12,hc[1]+12,6,8,1.2,70,-f,0.3);
  eye(s,hc[0]+f*5,hc[1]-5,1.6);s.push([[hc[0]+f*2,hc[1]-9],[hc[0]+f*9,hc[1]-8]]);s.push(arc(hc[0]+f*7,hc[1]+22,4,2,0,PI));
  var face=EP(hc[0]+f*3,hc[1]+6,11,15);LY(s,sol,face,0);
  var hair=blob([[hc[0]-f*14,hc[1]+14],[hc[0]-f*14,hc[1]-6],[hc[0]-f*4,hc[1]-16],[hc[0]+f*10,hc[1]-14],[hc[0]+f*6,hc[1]-8],[hc[0]-f*4,hc[1]+20]],4);LY(s,sol,hair,1.2,f*40);
  // arm down to the branch, round pot belly, folded legs hanging, long pale tail
  limb(s,sol,[[cx+f*10,by-40],[cx+f*20,by-20],[cx+f*22,by-1]],5,4,0,0);s.push([[cx+f*17,by],[cx+f*27,by]]);
  var belly=EP(cx+f*8,by-18,16,15);LY(s,sol,belly,0);s.push(arc(cx+f*8,by-18,10,10,f>0?-0.8:PI-0.8+1.6,f>0?0.8:PI+0.8));
  limb(s,sol,[[cx+f*4,by-4],[cx+f*14,by+4],[cx+f*12,by+24],[cx+f*16,by+30]],6,4,1.3,90);limb(s,sol,[[cx-f*8,by-4],[cx-f*2,by+6],[cx-f*4,by+26],[cx,by+32]],6,4,1.3,90);
  var torso=blob([[cx-f*18,by-2],[cx-f*20,by-38],[cx-f*8,by-52],[cx+f*10,by-50],[cx+f*18,by-34],[cx+f*20,by-6]],5);LY(s,sol,torso,0);clipIn(s,hatch(RP(cx-30,by-60,cx+30,by),1.8,f*50),torso,[]);
  s.push(fringe(cx-f*16,cx+f*12,by-46,5,3,R));
  limb(s,sol,[[cx-f*18,by-4],[cx-f*24,by+18],[cx-f*20,by+38],[cx-f*24,wy-8]],3.2,2,0,0);
  // the mangrove branch, trees with stilt roots, the river
  bough(s,sol,R,[[4,by+6],[cx-60,by+2],[cx+60,by],[296,by-16]],6,4.5,2.4);
  [RR(R,30,50),RR(R,240,270)].forEach(function(tx){var cw=RR(R,40,55);var c=scallop(tx,RR(R,40,50),cw,26,9,0.12);c.pop();bg.push(poly(c));A(bg,hatch(c,2,RR(R,30,60)));
    bg.push([[tx-3,wy-24],[tx-3,60]],[[tx+3,60],[tx+3,wy-24]]);for(var r=0;r<5;r++){var a=(r-2)*10;bg.push(quad([tx,wy-24],[tx+a*1.4,wy-28],[tx+a*2.2,wy+2],8));}});
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5,6),1.1));behind(s,bg,sol);
  return sky2(s,R,wy-1,sol);});

S('Rock hyrax on a boulder',['Sunning on Granite','Little Rock Rabbit','Kopje Watch','Warm Stone Morning','Elephant\'s Small Cousin'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),rt=RR(R,108,116),cx=RR(R,130,160),gy=RR(R,176,182);
  // plump tailless body, short legs, round ears
  var hc=[cx+f*28,rt-26];LY(s,sol,EP(hc[0]-f*4,hc[1]-10,4,4),0);eye(s,hc[0]+f*4,hc[1]-3,1.8);
  var head=blob([[hc[0]-f*10,hc[1]-8],[hc[0]+f*4,hc[1]-12],[hc[0]+f*14,hc[1]-2],[hc[0]+f*14,hc[1]+4],[hc[0]+f*4,hc[1]+8],[hc[0]-f*10,hc[1]+6]],4);LY(s,sol,head,0);
  s.push([[hc[0]+f*12,hc[1]+2],[hc[0]+f*20,hc[1]+1]],[[hc[0]+f*12,hc[1]+3],[hc[0]+f*19,hc[1]+5]]);
  [cx+f*18,cx-f*16].forEach(function(x){var P=RP(x-3,rt-10,x+3,rt);LY(s,sol,P,1.2,90);s.push([[x-4,rt],[x+5,rt]]);});
  var body=blob([[cx-f*30,rt-6],[cx-f*28,rt-24],[cx-f*6,rt-34],[cx+f*20,rt-32],[cx+f*30,rt-20],[cx+f*20,rt-6]],6);LY(s,sol,body,0);
  clipIn(s,hatch(RP(cx-40,rt-40,cx+40,rt),1.8,f*30),body,[EP(cx-f*2,rt-14,16,7)]);s.push(EP(cx-f*6,rt-28,3,2));
  // a second hyrax peering from a crack lower down
  var h2=[cx-f*48,rt+26];LY(s,sol,EP(h2[0],h2[1],9,7),1.4,20);eye(s,h2[0]+f*4,h2[1]-2,1.2);LY(s,sol,EP(h2[0]-f*4,h2[1]-7,2.5,2.5),0);
  // the boulder pile
  var big=blob([[cx-90,gy],[cx-86,rt+10],[cx-50,rt],[cx+20,rt-2],[cx+70,rt+8],[cx+92,gy]],6);LY(s,sol,big,0);
  clipIn(s,hatch(big,RR(R,2.6,3.2),f*-60),big,[EP(cx,rt+30,40,14),EP(h2[0],h2[1],12,10)]);s.push(quad([cx-30,rt+6],[cx-20,rt+40],[cx-40,gy],10));s.push(quad([cx+40,rt+6],[cx+46,rt+30],[cx+34,gy-10],10));
  rocks(bg,[],R,4,cx-92,gy,30,2);rocks(bg,[],R,cx+94,296,gy,24,2);
  bg.push(tufts(4,296,gy,5,R));gnd(bg,R,gy);hills(bg,R,gy-30,RR(R,20,30),0);acacia(bg,pick(R,[30,260]),gy-30,9);
  return fin2(s,R,bg,sol,gy-31);});

S('Bittern in the reeds',['Bill to the Sky','Hiding in Plain Stripes','Booming Season','Still as a Stem','Marsh Ghost'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),wy=RR(R,166,172),cx=RR(R,140,160);
  // upright pose: bill pointing up, streaked neck merging with the reeds
  var hc=[cx+f*4,RR(R,40,46)];var tip=[hc[0]+f*RR(R,4,8),hc[1]-RR(R,28,32)];
  var bill=[[hc[0]-f*2,hc[1]-6],tip,[hc[0]+f*5,hc[1]-3]];LY(s,sol,bill,0);s.push([lerp(bill[0],bill[2],0.5),tip]);eye(s,hc[0]+f*3,hc[1]-1,1.4);
  var head=EP(hc[0],hc[1],7,8);LY(s,sol,head,0);
  var bd=blob([[hc[0]-7,hc[1]+2],[hc[0]+7,hc[1]+4],[cx+f*14,wy-60],[cx+f*16,wy-30],[cx+f*6,wy-18],[cx-f*8,wy-20],[cx-f*16,wy-44],[cx-f*10,hc[1]+30]],6);LY(s,sol,bd,0);
  clipIn(s,hatch(RP(cx-20,hc[1]+6,cx+20,wy-16),2.2,90+f*6),bd,[]);
  [cx-4,cx+4].forEach(function(x){s.push([[x,wy-18],[x+f*1,wy+2]]);});
  // dense reeds in front and behind
  var fr=[];reedBed(fr,R,cx-60,cx-22,wy+4,70,130,3);reedBed(fr,R,cx+22,cx+60,wy+4,70,130,3);A(s,fr);
  reedBed(bg,R,4,296,wy,80,150,RI(R,10,13));bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5,6),1));
  return fin2(s,R,bg,sol,wy-1);});

S('Hoatzin by the river',['Stinkbird Crest','Punk on a Branch','Blue Face, Red Eye','Leaf-Eater of the Oxbow','Clumsy Flier'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),py=RR(R,118,124),cx=RR(R,135,160),wy=RR(R,160,166);
  // small head with a spiky crest, bare face patch and stubby bill
  var hc=[cx+f*30,py-62];
  var crest=[];for(var i=0;i<7;i++){var a=-PI/2-f*(0.9-i*0.22),b=[hc[0]+Math.cos(a)*6,hc[1]+Math.sin(a)*6],t=[hc[0]+Math.cos(a)*RR(R,16,20),hc[1]+Math.sin(a)*RR(R,16,20)];crest.push(b,t,b);}s.push(crest);
  bHead(s,sol,hc,8,f>0?0.25:PI-0.25,7,3);LY(s,sol,EP(hc[0]+f*2,hc[1]-1,5,4),0);
  // long neck, chunky body, tail hanging down, wing with pale edge
  var neck=limb(s,sol,[[cx+f*16,py-36],[cx+f*24,py-50],[hc[0]-f*2,hc[1]+6]],7,5,1.4,f*20);
  var wing=blob([[cx+f*14,py-38],[cx-f*20,py-34],[cx-f*36,py-18],[cx-f*12,py-12],[cx+f*12,py-20]],5);LY(s,sol,wing,0);
  clipIn(s,[zz(cx-40,cx+20,py-40,py-10,3)],wing);s.push(curve([[cx+f*12,py-26],[cx-f*10,py-22],[cx-f*30,py-16]],5));
  var body=blob([[cx+f*20,py-40],[cx+f*22,py-18],[cx+f*6,py-4],[cx-f*18,py-6],[cx-f*28,py-20],[cx-f*10,py-38]],5);LY(s,sol,body,0);
  clipIn(s,hatch(RP(cx-40,py-30,cx+30,py),1.8,f*30),body,[]);
  var tail=blob([[cx-f*20,py-12],[cx-f*36,py+6],[cx-f*42,py+40],[cx-f*30,py+42],[cx-f*14,py+6]],4);LY(s,sol,tail,0);s.push(zz(cx-48,cx-10,py+30,py+40,3));
  clipIn(s,hatch(tail,1.6,90),tail,[]);
  [cx+f*4,cx-f*6].forEach(function(x){s.push([[x,py-6],[x,py],[x+f*5,py]]);});
  // branch, overhanging foliage, river
  bough(s,sol,R,[[4,py+4],[cx,py],[296,py-14]],5,3.5,2.2);spray(s,sol,R,[cx+f*80,py-6],RI(R,4,6),f);spray(s,sol,R,[cx-f*90,py+2],RI(R,3,5),-f);
  for(var k=0;k<3;k++){var lx=RR(R,20,280);var c=scallop(lx,RR(R,24,40),RR(R,30,40),18,8,0.12);c.pop();bg.push(poly(c));A(bg,hatch(c,2.2,RR(R,20,70)));}
  reedBed(bg,R,4,296,wy,10,24,RI(R,8,12));bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5,6),1.1));behind(s,bg,sol);
  return sky2(s,R,wy-1,sol);});

S('Jacana on lily pads',['Long Toes, Light Step','Walking on Water','Lily Trotter','Pad to Pad','Feet Like Rakes'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),wy=RR(R,90,96),cx=RR(R,135,160),py=RR(R,150,156);
  // bird: head, frontal shield, long legs, enormous spread toes on a pad
  var hc=[cx+f*20,py-70];bHead(s,sol,hc,6,f>0?0.2:PI-0.2,10,2.2);LY(s,sol,EP(hc[0]+f*5,hc[1]-6,3,4),0);
  var neck=limb(s,sol,[[cx+f*10,py-46],[cx+f*16,py-58],[hc[0]-f*1,hc[1]+4]],5,3.5,1.2,90);
  var body=blob([[cx+f*14,py-50],[cx+f*12,py-38],[cx-f*4,py-32],[cx-f*28,py-38],[cx-f*20,py-48],[cx,py-54]],5);LY(s,sol,body,0);
  clipIn(s,hatch(RP(cx-30,py-56,cx+20,py-30),1.6,f*20),body,[]);s.push(curve([[cx+f*8,py-46],[cx-f*10,py-42],[cx-f*26,py-42]],5));
  [[cx+f*2,f*6],[cx-f*6,-f*6]].forEach(function(l){var k=[l[0]+l[1]*0.5,py-18],ft=[l[0]+l[1],py];s.push([[l[0],py-34],k,ft]);
    for(var t=0;t<4;t++){var a=[-0.15,0.25,PI+0.15,PI-0.4][t];s.push([ft,[ft[0]+Math.cos(a)*RR(R,14,20),ft[1]+Math.sin(a)*2+1]]);}});
  // lily pads with notches, a flower, open water
  var pads=[[cx,py+2,RR(R,30,36)],[cx-f*90,py+20,26],[cx+f*80,py+24,30],[cx+f*110,py-14,20],[cx-f*60,py-24,18],[cx+f*40,py+36,22]];
  pads.forEach(function(p,i){var r=p[2],a0=RR(R,0,TAU),P=[[p[0],p[1]]].concat(arc(p[0],p[1],r,r*0.3,a0+0.2,a0+TAU-0.2));LY(s,sol,P,0);if(i)clipIn(s,hatch(P,2.4,RR(R,-20,20)),P,[]);});
  var fl=[cx+f*60,py-4];for(var k=0;k<6;k++){var a=-PI/2+(k-2.5)*0.4;LY(s,sol,lens(fl,[fl[0]+Math.cos(a)*12,fl[1]+Math.sin(a)*12],3),0);}
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5.5,6.5),1));reedBed(bg,R,4,296,wy,20,46,RI(R,10,14));hills(bg,R,wy-10,RR(R,10,18),3.4);
  return fin2(s,R,bg,sol,wy-1);});

S('Frigatebird with red pouch',['Balloon Throat','Courting on the Mangrove','Pirate of the Air','Puffed for the Season','Scarlet Display'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),py=RR(R,128,136),cx=RR(R,130,155);
  // head with long hooked bill, the inflated throat pouch below it
  var hc=[cx+f*18,py-74];var tip=[hc[0]+f*34,hc[1]+4];s.push([[hc[0]+f*4,hc[1]-3],[tip[0],tip[1]-2],[tip[0]-f*2,tip[1]+4],[tip[0]-f*3,tip[1]+1],[hc[0]+f*6,hc[1]+3]]);eye(s,hc[0]+f*3,hc[1]-2,1.6);
  LY(s,sol,EP(hc[0],hc[1],8,8),1.2,0);
  var pc=[hc[0]+f*10,hc[1]+26],pouch=EP(pc[0],pc[1],20,22);LY(s,sol,pouch,0);s.push(arc(pc[0],pc[1],14,16,f>0?-0.6:PI-0.4,f>0?0.8:PI+0.6));clipIn(s,[rows(pc[0]-22,pc[0]+22,pc[1]-20,pc[1]+22,6)],pouch,[EP(pc[0]-f*5,pc[1]-6,9,10)]);
  // dark body, long crossed wings and forked tail
  var body=blob([[cx+f*14,py-60],[cx+f*20,py-40],[cx+f*8,py-20],[cx-f*20,py-16],[cx-f*30,py-30],[cx-f*10,py-56]],5);LY(s,sol,body,1.4,f*30);
  var wing=[[cx+f*10,py-54],[cx-f*30,py-44],[cx-f*80,py-24],[cx-f*86,py-20],[cx-f*36,py-26],[cx+f*4,py-30]];LY(s,sol,wing,1.6,f*-10);
  LY(s,sol,[[cx-f*24,py-22],[cx-f*70,py-8],[cx-f*50,py-14],[cx-f*72,py+2],[cx-f*20,py-14]],1.6,0);
  [cx+f*2,cx-f*8].forEach(function(x){s.push([[x,py-18],[x,py-2],[x+f*5,py-1]]);});
  // mangrove bush, sea and sky
  var bush=scallop(cx,py+18,RR(R,80,96),24,12,0.1);bush.pop();bush=bush.filter(function(p){return p[1]<py+30;});LY(s,sol,bush,0);clipIn(s,hatch(bush,2.2,RR(R,30,60)),bush,[]);
  for(var i=0;i<6;i++){var lx=cx+RR(R,-80,80);s.push(lens([lx,py+RR(R,-4,10)],[lx+RR(R,-10,10),py-RR(R,6,12)],3));}
  var wy=RR(R,150,156);[cx-60,cx-20,cx+20,cx+60].forEach(function(x){bg.push(quad([x,py+30],[x+RR(R,-12,12),wy-6],[x+RR(R,-18,18),wy+4],8));});
  seaSky(s,R,bg,sol,wy);return s;});

S('Cockchafer on a leaf',['Maybug at Dusk','Fan Antennae','June Flight','Ribbed Wing Cases','Bumbling Beetle'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,96,104),k=1.55;
  // big beetle seen from above: fanned antennae, dark head and pronotum, ribbed pale wing cases, six jointed legs
  var hx=cx+f*30*k;[-1,1].forEach(function(d){var b=[hx+f*6*k,cy+d*4*k],m=[hx+f*14*k,cy+d*9*k];s.push([b,m]);var fan=[m];for(var j=0;j<6;j++){var a=(f>0?0:PI)+d*(0.2+j*0.17);fan.push([m[0]+Math.cos(a)*9*k,m[1]+Math.sin(a)*9*k],m);}s.push(fan);});
  var head=EP(hx,cy,8*k,8*k);LY(s,sol,head,1.3,0);
  var pro=blob([[cx+f*24*k,cy-13*k],[cx+f*12*k,cy-19*k],[cx+f*2*k,cy-18*k],[cx,cy],[cx+f*2*k,cy+18*k],[cx+f*12*k,cy+19*k],[cx+f*24*k,cy+13*k]],4);LY(s,sol,pro,1.4,f*40);
  var ely=blob([[cx,cy-19*k],[cx-f*30*k,cy-21*k],[cx-f*54*k,cy-12*k],[cx-f*60*k,cy],[cx-f*54*k,cy+12*k],[cx-f*30*k,cy+21*k],[cx,cy+19*k]],6);
  for(var l=0;l<3;l++){var lx=cx-f*(l*14-6)*k;[-1,1].forEach(function(sd){var p=[[lx,cy+sd*17*k],[lx+f*(l===0?8:-4)*k,cy+sd*30*k],[lx+f*(l===0?14:-12)*k,cy+sd*40*k]];LY(s,sol,tube(p,function(){return 1.6;}).P,0);s.push([p[2],[p[2][0]+f*4,p[2][1]+sd*2]]);});}
  LY(s,sol,ely,0);s.push([[cx,cy],[cx-f*58*k,cy]]);var rb=[];[-15,-10,-5,5,10,15].forEach(function(o,i){var c=curve([[cx-f*2*k,cy+o*k],[cx-f*30*k,cy+o*1.08*k],[cx-f*52*k,cy+o*0.6*k]],6);rb.push(i%2?c.reverse():c);});s.push(serp(rb));
  clipIn(s,hatch(RP(cx-70*k,cy-24*k,cx+4*k,cy+24*k),2.4,f*-60),ely,[]);
  // the leaf underneath with its midrib and veins, a twig, rows behind
  var L=[cx-128,cy+30],Rr=[cx+128,cy-20];var leaf=lens(L,Rr,48);LY(s,sol,leaf,0);s.push([[L[0]-12,L[1]+4],Rr]);for(var v=1;v<8;v++){var b3=lerp(L,Rr,v/8);s.push([[b3[0]-14,b3[1]-30],b3,[b3[0]-6,b3[1]+30]]);}
  clipIn(s,hatch(RP(L[0],cy-60,Rr[0],cy+70),3.4,RR(R,20,40)),leaf,[]);
  rowsBG(s,sol,R);return s;});

S('Garden eels on the sand',['Heads Up, Tails Down','Colony in the Current','Ducking Back In','Sand Snakes Swaying','Plankton Watch'],function(R){
  var s=[],sol=[],bed=RR(R,146,154);
  // a colony of eels rising from burrows, all bent into the current
  var lean=sgn(R),n=RI(R,11,14);
  for(var i=0;i<n;i++){var x=14+i*272/(n-1)+RR(R,-6,6),h=RR(R,34,76)*(i%3===1?0.7:1),b=[x,bed+RR(R,-2,4)];
    var top=[x+lean*RR(R,6,16),b[1]-h],sp=curve([b,[x-lean*RR(R,2,6),b[1]-h*0.45],[top[0],top[1]+8],[top[0]+lean*6,top[1]+4]],6);
    var t=tube(sp,function(u){return 2.6-u*0.6;});LY(s,sol,t.P,0);clipIn(s,[zz(x-30,x+30,top[1],b[1],2.6)],t.P);
    var hd=sp[sp.length-1];eye(s,hd[0]-lean*1,hd[1]-2,1.1);LY(s,sol,EP(b[0],b[1]+1,5,1.8),0);}
  // a few small fish above, touching the eels
  for(var k=0;k<3;k++){var fx=RR(R,40,260),fy=RR(R,50,80);var fish=[[fx-8,fy],[fx,fy-4],[fx+8,fy],[fx,fy+4],[fx-8,fy],[fx-12,fy-4],[fx-12,fy+4],[fx-8,fy]];LY(s,sol,fish,0);}
  // rippled sand, a sea pen, rocks, wavy water rows
  var sd=[];sd.push([[4,bed],[296,bed]]);sand(sd,R,bed+5,RR(R,4.6,5.4));rocks(sd,[],R,4,60,bed,16,2);behind(s,sd,sol);
  underwater(s,R,sol,bed-1);return s;});

S('Wobbegong on the reef',['Carpet Shark','Bearded Ambush','Patterned Like Coral','Asleep on the Ledge','Fringe of Weed'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,128,136);
  // flat broad shark seen from above-side: wide head with a weedy fringe, pectoral fins, long tail
  var head=blob([[cx+f*80,cy-8],[cx+f*90,cy+2],[cx+f*80,cy+14],[cx+f*50,cy+18],[cx+f*30,cy+14],[cx+f*30,cy-12],[cx+f*50,cy-16]],5);
  var fr=[];for(var i=0;i<14;i++){var a=-1.2+i*2.4/13,p=[cx+f*(70+Math.cos(a)*22),cy+2+Math.sin(a)*18];fr.push(p,[p[0]+f*Math.cos(a)*RR(R,4,8)+RR(R,-2,2),p[1]+Math.sin(a)*RR(R,4,8)],p);}s.push(fr);
  eye(s,cx+f*66,cy-6,1.6);s.push(arc(cx+f*76,cy+8,10,4,0,PI));
  var body=blob([[cx+f*40,cy-14],[cx,cy-16],[cx-f*50,cy-10],[cx-f*110,cy-2],[cx-f*126,cy+2],[cx-f*110,cy+8],[cx-f*50,cy+16],[cx,cy+18],[cx+f*40,cy+16]],6);
  [[cx+f*20,cy-14,-1],[cx+f*20,cy+16,1],[cx-f*40,cy-10,-1],[cx-f*40,cy+14,1]].forEach(function(p){var fin=[[p[0]+f*8,p[1]],[p[0]-f*6,p[1]+p[2]*22],[p[0]-f*18,p[1]+p[2]*16],[p[0]-f*10,p[1]]];LY(s,sol,fin,1.4,f*30);});
  LY(s,sol,head,0);LY(s,sol,body,0);LY(s,sol,[[cx-f*110,cy-2],[cx-f*130,cy-14],[cx-f*126,cy+2]],0);
  // mottled saddle pattern: rings and blotches inside the body
  var holes=[];for(var k=0;k<9;k++){var bx=cx+f*RR(R,-100,60),byy=cy+RR(R,-6,8),r=RR(R,4,7);if(!pip([bx,byy],body.concat(head)))continue;var E=EP(bx,byy,r,r*0.7);s.push(poly(E));holes.push(E);}
  clipIn(s,hatch(RP(cx-140,cy-20,cx+100,cy+20),2,f*60),body,holes);
  // reef ledge, corals, sea fans
  var ledge=blob([[4,cy+16],[80,cy+22],[200,cy+18],[296,cy+26],[296,196],[4,196]],6);LY(s,sol,ledge,0);clipIn(s,hatch(ledge,3,RR(R,10,30)),ledge,[]);
  for(var c=0;c<2;c++){var x=RR(R,20,280),b=cy+20,h=RR(R,40,60),fan=[];for(var j=0;j<7;j++){var a2=-PI/2+(j-3)*0.22;fan.push([x,b],[x+Math.cos(a2)*h,b+Math.sin(a2)*h]);}LS(s,sol,fan);LS(s,sol,arc(x,b,h*0.9,h*0.9,-PI/2-0.75,-PI/2+0.75));}
  underwater(s,R,sol,cy+20);return s;});

S('Gurnard on the seabed',['Walking on Fingers','Wings Spread Wide','Armored Head','Bottom Crawler','Fan of Blue'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),bed=RR(R,158,164),cy=bed-RR(R,30,36);
  // bony squared head, tapering body, huge fanned pectoral fin, finger-like rays touching the sand
  var head=[[cx+f*58,cy-4],[cx+f*50,cy-16],[cx+f*20,cy-18],[cx+f*18,cy+12],[cx+f*54,cy+10]];eye(s,cx+f*40,cy-10,2.6);s.push([[cx+f*54,cy+6],[cx+f*42,cy+6]]);s.push([[cx+f*20,cy-18],[cx+f*28,cy+12]]);
  LY(s,sol,head,0);clipIn(s,[zz(cx-60,cx+60,cy-18,cy+12,2.4)],head,[EP(cx+f*40,cy-10,4,4)]);
  var pf=[cx+f*12,cy+2],fan=[];for(var i=0;i<=10;i++){var a=(f>0?PI*0.55:PI*0.45)+f*i*0.12,r=RR(R,40,46);fan.push(pf,[pf[0]+Math.cos(a)*r,pf[1]+Math.sin(a)*r]);}
  var fanP=[pf];for(var j=0;j<=10;j++){var a2=(f>0?PI*0.55:PI*0.45)+f*j*0.12;fanP.push([pf[0]+Math.cos(a2)*44,pf[1]+Math.sin(a2)*44]);}
  [0,1,2].forEach(function(k){var b=[cx+f*(20+k*6),cy+12],e=[cx+f*(26+k*8),bed];s.push(curve([b,[b[0]+f*4,b[1]+10],e],5));});
  var body=blob([[cx+f*20,cy-18],[cx-f*20,cy-14],[cx-f*70,cy-4],[cx-f*76,cy],[cx-f*70,cy+4],[cx-f*20,cy+12],[cx+f*20,cy+12]],6);
  LY(s,sol,fanP,0);clipIn(s,[fan],fanP);LY(s,sol,body,0);clipIn(s,hatch(RP(cx-80,cy-20,cx+20,cy-2),1.8,f*10),body,[]);
  var tail=[[cx-f*72,cy],[cx-f*92,cy-14],[cx-f*88,cy],[cx-f*92,cy+14]];LY(s,sol,tail,0);s.push(zz(cx-f*90-4,cx-f*90+4,cy-10,cy+10,2.5));
  var df=[];for(var d=0;d<8;d++){var x=cx+f*(14-d*10);df.push([x,cy-15],[x-f*3,cy-RR(R,22,28)],[x-f*8,cy-14]);}s.push(df);
  // sand, pebbles, shells; weed
  var sd=[];sd.push([[4,bed],[296,bed]]);sand(sd,R,bed+5,RR(R,4.6,5.4));for(var p=0;p<5;p++)sd.push(poly(EP(RR(R,10,290),RR(R,bed+6,190),RR(R,2,4),RR(R,1.5,2.5))));
  for(var w=0;w<RI(R,3,5);w++){var wx=RR(R,10,290);sd.push(curve([[wx,bed],[wx+6,bed-30],[wx-4,bed-60],[wx+4,bed-RR(R,80,100)]],6));}
  behind(s,sd,sol);underwater(s,R,sol,bed-1);return s;});

// hedge band along y (scalloped top, hatched)
function hedgeB(bg,R,x0,x1,y,h){var p=[[x0,y]];for(var x=x0;x<x1;x+=RR(R,8,12))A(p,arc(x+5,y-h,5,4,PI,TAU).slice(1));p.push([x1,y-h],[x1,y]);bg.push(p);A(bg,hatch(p,2.2,RR(R,40,60)));return p;}
// small person: head and shoulders (for paddlers etc.)
function bust(s,sol,x,y,sz){var h=EP(x,y-sz*1.5,sz*0.55,sz*0.6);LY(s,sol,h,0);var b=[[x-sz*0.8,y+sz*0.6],[x-sz*0.7,y-sz*0.6],[x,y-sz*0.95],[x+sz*0.7,y-sz*0.6],[x+sz*0.8,y+sz*0.6]];LY(s,sol,b,sz*0.25,70);return b;}
// rough stone courses inside polygon P from y0 to y1 (one stroke per row with joints)
function stoneC(s,R,P,x0,x1,y0,y1,rh,holes){var out=[];for(var y=y0,row=0;y<y1;y+=rh*RR(R,0.8,1.2),row++){out.push([[x0,y],[x1,y]]);for(var x=x0+RR(R,2,10);x<x1;x+=RR(R,8,16))out.push([[x,y],[x+RR(R,-1,1),y+rh*0.9]]);}clipIn(s,out,P,holes||[]);return s;}

S('Velomobile on a country road',['Pedal Torpedo','Shell and Three Wheels','Lane at Speed','Commuter Capsule','Eggshell Racer'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),gy=RR(R,150,156),cx=RR(R,140,160),L=RR(R,74,82);
  // rider's head and helmet poking out of the hatch
  var hx=cx-f*6;LY(s,sol,[[hx-9,gy-46],[hx-8,gy-56]].concat(arc(hx,gy-56,8,7,PI,TAU).slice(1)).concat([[hx+9,gy-46]]),1.2,0);s.push([[hx+f*4,gy-54],[hx+f*10,gy-52]]);
  // teardrop shell over three wheels
  var shell=blob([[cx+f*L,gy-18],[cx+f*L*0.8,gy-34],[cx+f*L*0.2,gy-46],[cx-f*L*0.3,gy-44],[cx-f*L*0.8,gy-32],[cx-f*L*1.02,gy-20],[cx-f*L*0.7,gy-8],[cx+f*L*0.6,gy-8]],7);
  var w1=[cx+f*L*0.55,gy-9],w2=[cx-f*L*0.62,gy-9];
  [w1,w2].forEach(function(w){var arcS=arc(w[0],w[1],11,11,PI,TAU);s.push(arcS);});
  LY(s,sol,shell,0);clipIn(s,hatch(shell,2,f*-20),shell,[blob([[cx+f*L*0.65,gy-26],[cx+f*L*0.3,gy-38],[cx-f*L*0.2,gy-40],[cx-f*L*0.1,gy-30],[cx+f*L*0.5,gy-22]],4),EP(w1[0],w1[1],12,12),EP(w2[0],w2[1],12,12)]);
  s.push(curve([[cx+f*L*0.95,gy-22],[cx,gy-26],[cx-f*L*0.95,gy-22]],6));
  [w1,w2].forEach(function(w){spokeW(s,sol,w[0],w[1]+1,9,10);});
  // reflective stripe and a small mirror
  s.push([[cx-f*L*0.6,gy-14],[cx+f*L*0.4,gy-14]]);s.push([[hx+f*14,gy-44],[hx+f*18,gy-50],[hx+f*22,gy-48]]);
  // road with centre line, hedges, fields
  var r=[];road(r,R,gy);behind(s,r,sol);hedgeB(bg,R,4,296,gy-2,RR(R,8,12));
  var fy=gy-14;for(var i=0;i<3;i++){var p=[];for(var x=4;x<=296;x+=8)p.push([x,fy-18-i*14+6*Math.sin(x/40+i)]);bg.push(p);}A(bg,hatch(RP(4,fy-50,296,fy-12),5,RR(R,8,20)));
  for(var t=0;t<RI(R,2,3);t++)treeR(bg,R,RR(R,20,280),gy-12,RR(R,12,16),2.2);
  return fin2(s,R,bg,sol,fy-48);});

S('Cherry picker at a streetlight',['Bulb Change at Dusk','Up in the Bucket','Boom and Basket','Street Repair','Lamp Fixer'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,166,172),tx=RR(R,90,130)*(f>0?1:0)+(f>0?0:RR(R,170,210));
  // lamp post with ornate lantern, the bucket beside it with a worker
  var lx=tx+f*RR(R,96,110),ly=RR(R,44,52);
  LY(s,sol,[[lx-5,ly-10],[lx-8,ly],[lx+8,ly],[lx+5,ly-10]],0);LY(s,sol,[[lx-7,ly-10],[lx,ly-18],[lx+7,ly-10]],1.2,0);s.push([[lx,ly],[lx,ly-10]]);
  var post=RP(lx-2.5,ly+2,lx+2.5,gy);LY(s,sol,post,1,90);LY(s,sol,RP(lx-6,gy-10,lx+6,gy),1.2,0);s.push([[lx-2,ly+2],[lx+2,ly+2]]);
  var bk=[tx+f*80,ly+18];bust(s,sol,bk[0]+f*2,bk[1]-12,7);s.push([[bk[0]+f*4,bk[1]-18],[lx-f*6,ly-2]]);
  var bucket=RP(bk[0]-10,bk[1]-10,bk[0]+10,bk[1]+8);LY(s,sol,bucket,0);s.push(zz(bk[0]-10,bk[0]+10,bk[1]-10,bk[1]+8,3));
  // two-section boom, turntable, truck
  var base=[tx+f*14,gy-44],el=[tx-f*10,RR(R,70,80)];
  limb(s,sol,[el,lerp(el,[bk[0],bk[1]+8],0.5),[bk[0]-f*6,bk[1]+8]],3,2.6,0,0);limb(s,sol,[base,lerp(base,el,0.5),el],4,3.4,1.4,f*60);LY(s,sol,EP(el[0],el[1],4,4),0);
  LY(s,sol,RP(tx+f*4,gy-50,tx+f*24,gy-38),1.4,90);
  var cab=[[tx+f*36,gy-18],[tx+f*36,gy-44],[tx+f*50,gy-44],[tx+f*58,gy-28],[tx+f*60,gy-18]];win(s,tx+f*(f>0?40:-52),gy-41,12,10,0);LY(s,sol,cab,0);
  var bed=RP(Math.min(tx-f*50,tx+f*36),gy-30,Math.max(tx-f*50,tx+f*36),gy-16);LY(s,sol,bed,0);s.push(zz(Math.min(tx-f*50,tx+f*36),Math.max(tx-f*50,tx+f*36),gy-30,gy-16,6));
  [tx+f*48,tx-f*10,tx-f*34].forEach(function(x){tyre(s,sol,x,gy-8,8,1.4);});
  LY(s,sol,RP(tx-f*56-2,gy-14,tx-f*56+2,gy),0);LY(s,sol,RP(tx+f*60-2,gy-14,tx+f*60+2,gy),0);
  // cones, street and terraced houses
  [tx-f*70,tx+f*72].forEach(function(x){LY(s,sol,[[x-5,gy],[x,gy-12],[x+5,gy]],0);s.push([[x-3,gy-5],[x+3,gy-5]]);});
  var bg=[];road(bg,R,gy);bg.push([[4,gy-2],[296,gy-2]]);bg.push(brickS(4,gy-70,296,gy-2,16,8));bg.push([[4,gy-72],[296,gy-72]]);behind(s,bg,sol);return sky2(s,R,gy-73,sol);});

S('Dragon boat race',['Drum Beat, Paddles In','Dragon Head Forward','Festival Water','Twenty Strokes a Breath','Wake and Spray'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),wy=RR(R,128,134),cx=RR(R,145,155),L=RR(R,120,130);
  // dragon head prow and curled tail
  var hp=[cx+f*L,wy-14];var head=blob([[hp[0]-f*6,hp[1]+12],[hp[0]-f*4,hp[1]-14],[hp[0]+f*8,hp[1]-22],[hp[0]+f*20,hp[1]-18],[hp[0]+f*24,hp[1]-10],[hp[0]+f*12,hp[1]-6],[hp[0]+f*10,hp[1]+4]],5);
  eye(s,hp[0]+f*10,hp[1]-15,2);s.push([[hp[0]+f*22,hp[1]-12],[hp[0]+f*12,hp[1]-11]]);var mane=[];for(var i=0;i<6;i++){var p=[hp[0]-f*(4-i),hp[1]-14+i*4];mane.push(p,[p[0]-f*8,p[1]+2],p);}s.push(mane);
  s.push([[hp[0]+f*6,hp[1]-20],[hp[0]-f*2,hp[1]-30]],[[hp[0]+f*10,hp[1]-21],[hp[0]+f*6,hp[1]-32]]);LY(s,sol,head,0);
  var tp=[cx-f*L,wy-8];s.push(spiral(tp[0]-f*4,tp[1]-16,1,8,1.6,f>0?0:PI));LY(s,sol,[[tp[0]+f*4,tp[1]+6],[tp[0]-f*6,tp[1]-10],[tp[0]-f*2,tp[1]-8],[tp[0]+f*10,tp[1]+4]],0);
  // paddlers in a line with paddles in the water, drummer at the front
  var n=RI(R,8,9);for(var k=0;k<n;k++){var x=cx+f*(L*0.75-k*(L*1.5/n)),y=wy-12;var b=bust(s,sol,x,y,5.5);var pa=[x-f*6,y-4],pb=[x-f*16,wy+12];s.push([pa,pb]);LY(s,sol,lens(lerp(pa,pb,0.7),[pb[0]-f*2,pb[1]+6],2.4),0);}
  var dr=[cx+f*L*0.86,wy-12];LY(s,sol,EP(dr[0]+f*6,dr[1]-4,6,4),1,0);
  // hull with scale pattern
  var hull=[[cx+f*(L+4),wy-12],[cx+f*L*0.9,wy+2],[cx-f*L*0.9,wy+2],[cx-f*(L+4),wy-10]];LY(s,sol,hull,0);clipIn(s,[scallopRows(cx-L-6,cx+L+6,wy-10,wy+4,6,4)],hull);
  // a second boat behind, smaller, flags on the bank, water
  var y2=wy-RR(R,30,36),c2=cx-f*RR(R,40,60),h2=[[c2+f*70,y2-4],[c2+f*64,y2+2],[c2-f*64,y2+2],[c2-f*70,y2-4]];bg.push(poly(h2));A(bg,hatch(h2,1.4,0));
  for(var m=0;m<8;m++){var x2=c2+f*(56-m*16);bg.push(circle(x2,y2-8,2.4));bg.push([[x2,y2-6],[x2-f*8,y2+8]]);}
  bg.push([[4,wy-46],[296,wy-46]]);bg.push(flagLine([4,wy-66],[296,wy-70],8,10,6));
  for(var t=0;t<4;t++)treeR(bg,R,RR(R,10,290),wy-46,RR(R,10,14),2.2);
  bg.push(waterS(R,4,296,wy-40,195,RR(R,5,6),1.1));return fin2(s,R,bg,sol,wy-47);});

S('Sedan chair in a courtyard',['Carried Through Town','Waiting for the Bearers','Gilt and Leather','Curtained Ride','Two Poles, One Passenger'],function(R){
  var s=[],sol=[],gy=RR(R,166,172),cx=RR(R,140,160),w=RR(R,26,30),h=RR(R,62,68),top=gy-h;
  // domed roof with finial, glazed side window with curtain, panelled door, long carrying poles
  var roof=[[cx-w-4,top]].concat(quad([cx-w-4,top],[cx,top-26],[cx+w+4,top],16).slice(1));LY(s,sol,roof,0);clipIn(s,[rows(cx-w-6,cx+w+6,top-24,top,2.6)],roof);
  s.push([[cx,top-20],[cx,top-28]]);LY(s,sol,EP(cx,top-30,2.4,2.4),0);LY(s,sol,RP(cx-w-6,top,cx+w+6,top+5),1,0);
  var wn=RP(cx-w+6,top+10,cx+w-6,top+32);LY(s,sol,wn,0);s.push([[cx,top+10],[cx,top+32]]);s.push(curve([[cx-w+6,top+10],[cx-w+12,top+20],[cx-w+8,top+32]],5));s.push(curve([[cx+w-6,top+10],[cx+w-12,top+20],[cx+w-8,top+32]],5));
  var pn=RP(cx-w+6,top+38,cx+w-6,gy-6);LY(s,sol,pn,0);s.push(rect(cx-w+10,top+42,cx+w-10,gy-10));s.push(circle(cx+w-12,top+50,1.6));
  var poles=[RP(cx-w-60,top+34,cx+w+60,top+38)];poles.forEach(function(P){LY(s,sol,P,1,0);});[cx-w-60,cx+w+60].forEach(function(x){LY(s,sol,EP(x,top+36,2,3),0);});
  var box=RP(cx-w,top+5,cx+w,gy);LY(s,sol,box,0);clipIn(s,hatch(RP(cx+w-8,top+5,cx+w,gy),1.4,90),box,[]);
  [cx-w+2,cx+w-2].forEach(function(x){LY(s,sol,RP(x-2,gy-2,x+2,gy+2),0);});
  // courtyard: cobbles, arcade, a doorway
  cobbles(s,R,gy,sol);var bg=[];bg.push([[4,gy-2],[296,gy-2]]);var ny=RI(R,4,5),aw=292/ny;for(var a=0;a<ny;a++){var ax=4+aw*(a+0.5);bg.push(archP(ax,gy-2,aw*0.34,RR(R,50,56)));}
  bg.push([[4,gy-86],[296,gy-86]]);bg.push([[4,gy-92],[296,gy-92]]);A(bg,[brickS(4,gy-86,296,gy-2,16,8)]);
  behind(s,bg,sol.concat([0,1,2,3,4,5].map(function(a){var ax=4+aw*(a+0.5);return archP(ax,gy-2,aw*0.34,RR(R,50,56));}).slice(0,ny)));
  return sky(s,R,gy-93,sol);});

S('Trullo among olive trees',['Cone of Dry Stone','Whitewash and Pinnacle','Puglian Noon','Stone Beehive House','Roof Like a Spinning Top'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,164,170),cx=RR(R,130,170),w=RR(R,36,42),wh=RR(R,34,40),wt=gy-wh;
  // conical roof of stone rings with a painted symbol and pinnacle; white wall with door and tiny window
  var ch=RR(R,52,60),apex=[cx,wt-ch];var pin=[[cx-3,apex[1]+2],[cx-2,apex[1]-8]].concat(arc(cx,apex[1]-11,3,3,PI*0.5,PI*2.5)).concat([[cx+2,apex[1]-8],[cx+3,apex[1]+2]]);LY(s,sol,pin,0);
  var cone=[[cx-w-2,wt]].concat(quad([cx-w-2,wt],[cx-w*0.3,apex[1]+6],[cx,apex[1]],12).slice(1)).concat(quad([cx,apex[1]],[cx+w*0.3,apex[1]+6],[cx+w+2,wt],12).slice(1));
  var sym=[[cx-5,wt-ch*0.45],[cx,wt-ch*0.45-10],[cx+5,wt-ch*0.45],[cx-5,wt-ch*0.45]];s.push(sym);
  LY(s,sol,cone,0);var rr=[];for(var y=wt-3,i=0;y>apex[1]+4;y-=RR(R,3.4,4.2),i++){var hw=w*(y-apex[1])/(wt-apex[1]);var r2=[[cx-hw,y]];for(var x=cx-hw+RR(R,3,6);x<cx+hw;x+=RR(R,5,8))r2.push([x,y],[x,y-1.5],[x,y]);r2.push([cx+hw,y]);rr.push(i%2?r2.reverse():r2);}clipIn(s,[serp(rr)],cone,[sym]);
  var door=archP(cx,gy,7,16);LY(s,sol,door,0);H(s,door,1.6,90);var wn=RP(cx+w*0.5,wt+8,cx+w*0.5+7,wt+15);LY(s,sol,wn,1.2,0);
  var wl=RP(cx-w,wt,cx+w,gy);LY(s,sol,wl,0);s.push([[cx-w-3,wt],[cx+w+3,wt]]);
  // a second smaller cone attached, a low dry-stone wall, olive trees
  var c2=cx-sgn(R)*w*1.5,w2=w*0.65,a2=wt+8-ch*0.75;var cone2=[[c2-w2,wt+8],[c2,a2],[c2+w2,wt+8]];LY(s,sol,cone2,0);clipIn(s,[rows(c2-w2,c2+w2,a2+3,wt+8,3.6)],cone2);LY(s,sol,RP(c2-w2,wt+8,c2+w2,gy),0);
  wall(bg,R,4,296,gy,10,12);[RR(R,20,50),RR(R,250,280)].forEach(function(x){var t=blob([[x-24,gy-30],[x-16,gy-46],[x+6,gy-50],[x+24,gy-40],[x+20,gy-28],[x-10,gy-26]],5);bg.push(poly(t));A(bg,hatch(t,2,RR(R,20,60)));bg.push([[x-2,gy],[x-4,gy-28]],[[x+3,gy],[x+5,gy-27]]);});
  gnd(bg,R,gy);hills(bg,R,gy-16,RR(R,14,24),0);return fin2(s,R,bg,sol,gy-17);});

S('Campanile in a piazza',['Bells Over the Square','Noon Chimes','Brick Tower, Arched Belfry','Pigeons and Stone','Tall in the Piazza'],function(R){
  var s=[],sol=[],gy=RR(R,174,180),cx=RR(R,135,165),w=RR(R,17,20),bt=RR(R,46,52);
  // pyramid cap, belfry with paired arches and a bell, long brick shaft with slit windows, clock
  var cap=[[cx-w-3,bt-16],[cx,bt-44],[cx+w+3,bt-16]];LY(s,sol,cap,0);clipIn(s,[zz(cx-w-3,cx+w+3,bt-44,bt-16,3)],cap);crossT(s,cx,bt-44,10);
  LY(s,sol,RP(cx-w-4,bt-16,cx+w+4,bt-12),1,0);
  var ar=[archP(cx-w*0.45,bt+18,w*0.35,14),archP(cx+w*0.45,bt+18,w*0.35,14)];ar.forEach(function(P){LY(s,sol,P,0);});
  var bell=[[cx-5,bt+8],[cx-4,bt]].concat(arc(cx,bt,4,4,PI,TAU).slice(1)).concat([[cx+5,bt+8],[cx-5,bt+8]]);s.push(bell);
  var bel=RP(cx-w,bt-12,cx+w,bt+22);LY(s,sol,bel,0);clipIn(s,[brickS(cx-w,bt-12,cx+w,bt+22,8,4)],bel,ar);
  LY(s,sol,RP(cx-w-3,bt+22,cx+w+3,bt+26),1,0);
  var ck=EP(cx,bt+44,9,9);LY(s,sol,ck,0);s.push([[cx,bt+44],[cx,bt+37]],[[cx,bt+44],[cx+5,bt+46]]);
  var slits=[];for(var y=bt+64;y<gy-30;y+=22)slits.push(RP(cx-2,y,cx+2,y+10));slits.forEach(function(P){LY(s,sol,P,0.9,90);});
  var door=archP(cx,gy,7,16);LY(s,sol,door,1.6,90);
  var shaft=RP(cx-w,bt+26,cx+w,gy);LY(s,sol,shaft,0);s.push([[cx-w+4,bt+26],[cx-w+4,gy]],[[cx+w-4,bt+26],[cx+w-4,gy]]);clipIn(s,[brickS(cx-w,bt+26,cx+w,gy,9,4.5)],shaft,[ck,door].concat(slits));
  // church front beside it, paving, houses
  var cf=sgn(R),chx=cx+cf*(w+46);var front=[[chx-40,gy],[chx-40,gy-70],[chx,gy-96],[chx+40,gy-70],[chx+40,gy]].map(function(p){return [Math.max(4,Math.min(296,p[0])),p[1]];});
  LY(s,sol,front,0);s.push(EP(chx,gy-66,9,9));s.push(archP(chx,gy,10,26));s.push([[chx-40,gy-70],[chx+40,gy-70]]);
  var pv=[];pv.push([[4,gy],[296,gy]]);for(var y2=gy+5,i=0;y2<196;y2+=RR(R,5,7),i++)pv.push(i%2?[[296,y2],[4,y2]]:[[4,y2],[296,y2]]);for(var x=10;x<296;x+=32)pv.push([[x,gy],[x+(x-150)*0.5,196]]);behind(s,pv,sol);
  facade(s,R,gy-2,sol);return sky(s,R,gy-104,sol);});

S('Icehouse in the woods',['Winter Kept Underground','Brick Dome, Iron Door','Summer Ice Store','Mound in the Trees','Cold Cellar'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,166),cx=RR(R,130,170),r=RR(R,62,70);
  // grassy mound with a brick entrance tunnel and arched iron door
  var dw=RR(R,13,15),dt=gy-RR(R,34,38);
  var door=[[cx-dw+4,gy],[cx-dw+4,dt+6]].concat(arc(cx,dt+6,dw-4,dw-4,PI,TAU).slice(1)).concat([[cx+dw-4,gy]]);LY(s,sol,door,0);s.push(zz(cx-dw+4,cx+dw-4,dt+4,gy,4.5).filter(function(p){return true;}));s.push(circle(cx+dw-8,gy-16,1.4));
  var portal=[[cx-dw-8,gy],[cx-dw-8,dt]].concat(arc(cx,dt,dw+8,dw+6,PI,TAU).slice(1)).concat([[cx+dw+8,gy]]);LY(s,sol,portal,0);clipIn(s,[brickS(cx-dw-10,dt-16,cx+dw+10,gy,7,3.5)],portal,[door]);
  [-1,1].forEach(function(d){var wing=[[cx+d*(dw+8),gy],[cx+d*(dw+8),dt+4],[cx+d*(dw+26),gy-6],[cx+d*(dw+30),gy]];LY(s,sol,wing,0);clipIn(s,[brickS(cx-dw-40,dt,cx+dw+40,gy,8,4)],wing);});
  var mound=[[cx-r*1.6,gy]].concat(cubic([cx-r*1.6,gy],[cx-r,gy-r*0.95],[cx+r,gy-r*0.95],[cx+r*1.6,gy],24).slice(1));LY(s,sol,mound,0);
  clipIn(s,hatch(mound,4.2,RR(R,-20,20)),mound,[]);var gr=[];for(var i=0;i<14;i++){var t=i/13,p=cubic([cx-r*1.6,gy],[cx-r,gy-r*0.95],[cx+r,gy-r*0.95],[cx+r*1.6,gy],13)[i];gr.push(p,[p[0]+RR(R,-2,2),p[1]-RR(R,3,6)],p);}s.push(gr);
  // ferns at the foot, the wood behind
  [cx-r*1.2,cx+r*1.3].forEach(function(x){LS(s,sol,fern([x,gy],[x-8,gy-20],[x-20,gy-RR(R,24,30)],30));LS(s,sol,fern([x,gy],[x+8,gy-20],[x+22,gy-RR(R,22,30)],30));});
  forestBG(s,R,bg,sol,gy);return s;});

S('Tide mill on an estuary',['Ebb Turns the Wheel','Weatherboard and Water','Mill Pond Full','Twice a Day Grinding','Low Water Working'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),wy=RR(R,140,146),cx=RR(R,135,160),w=RR(R,46,52),h=RR(R,48,54),top=wy-h-10;
  // weatherboarded mill on a brick base over the sluice, big wheel on the seaward side
  var wc=[cx+f*(w+16),wy+2],wr=RR(R,22,26);
  var wheelP=EP(wc[0],wc[1],wr,wr);LY(s,sol,wheelP,0);s.push(circle(wc[0],wc[1],wr*0.8));var pd=[];for(var k=0;k<14;k++){var a=k*TAU/14;pd.push([wc[0]+Math.cos(a)*wr*0.8,wc[1]+Math.sin(a)*wr*0.8],[wc[0]+Math.cos(a)*(wr+4),wc[1]+Math.sin(a)*(wr+4)],[wc[0]+Math.cos(a+0.1)*(wr+4),wc[1]+Math.sin(a+0.1)*(wr+4)],[wc[0]+Math.cos(a)*wr*0.8,wc[1]+Math.sin(a)*wr*0.8]);}s.push(pd);
  for(var k2=0;k2<6;k2++){var a2=k2*PI/6;s.push([[wc[0]+Math.cos(a2)*wr*0.8,wc[1]+Math.sin(a2)*wr*0.8],[wc[0]-Math.cos(a2)*wr*0.8,wc[1]-Math.sin(a2)*wr*0.8]]);}
  var ws=[];for(var i=0;i<3;i++)for(var j=0;j<2;j++){var x=cx-w+10+i*(w*2-20)/2.4,y=top+10+j*18;var W=RP(x,y,x+9,y+11);ws.push(W);}ws.forEach(function(W){LY(s,sol,W,0);s.push([[W[0][0],(W[0][1]+W[2][1])/2],[W[1][0],(W[0][1]+W[2][1])/2]]);});
  var lucam=[[cx-8,top-14],[cx-8,top-26],[cx+8,top-26],[cx+8,top-14]];LY(s,sol,lucam,0);s.push(zz(cx-8,cx+8,top-26,top-14,2.6));
  var roof=[[cx-w-6,top],[cx-w+10,top-30],[cx+w-10,top-30],[cx+w+6,top]];LY(s,sol,roof,0);clipIn(s,[rows(cx-w-6,cx+w+6,top-28,top,3)],roof);
  var body=RP(cx-w,top,cx+w,wy-10);LY(s,sol,body,0);clipIn(s,[rows(cx-w,cx+w,top+2,wy-10,3.2)],body,ws);
  var base=RP(cx-w-4,wy-10,cx+w+4,wy+8);LY(s,sol,base,0);var sl=archP(cx,wy+8,9,6);LY(s,sol,sl,0);clipIn(s,[brickS(cx-w-4,wy-10,cx+w+4,wy+8,10,4.5)],base,[sl]);
  // mill pond wall to landward, mud and channel, far bank
  bg.push([[4,wy+8],[cx-w-4,wy+8]]);bg.push([[cx+w+4,wy+8],[296,wy+8]]);bg.push(waterS(R,4,296,wy+12,195,RR(R,5,6),1.1));bg.push([[4,wy-2],[296,wy-2]]);
  wall(bg,R,4,cx-w-4,wy+8,10,10);hills(bg,R,wy-6,RR(R,14,22),4);for(var b=0;b<RI(R,4,6);b++){var x2=RR(R,10,290);bg.push([[x2,wy+20],[x2,wy+8+RR(R,4,8)]]);}
  return fin2(s,R,bg,sol,wy-7);});

S('Broch on the headland',['Iron Age Round Tower','Dry Stone, Two Walls','Sea Wind Fortress','Two Thousand Winters','Hollow Tower Over the Sound'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,152,158),cx=RR(R,135,165),wb=RR(R,46,52),wt=wb*0.78,h=RR(R,74,82);
  // tapering drum of dry stone, ragged ruined top, low entrance passage, gallery gaps
  var topY=gy-h;var rag=[[cx+wt,topY]];for(var x=cx+wt;x>cx-wt;x-=RR(R,5,9))rag.push([x,topY-RR(R,0,9)*(Math.abs(x-cx)<wt*0.6?1:0.4)]);rag.push([cx-wt,topY]);
  var tower=[[cx-wb,gy]].concat(quad([cx-wb,gy],[cx-wb*0.88,gy-h*0.5],[cx-wt,topY],10).slice(1)).concat(rag.slice().reverse().slice(1,-1)).concat(quad([cx+wt,topY],[cx+wb*0.88,gy-h*0.5],[cx+wb,gy],10));
  var door=RP(cx-5,gy-14,cx+5,gy);var gaps=[RP(cx-wt*0.5,topY+10,cx-wt*0.5+6,topY+18),RP(cx+wt*0.3,topY+24,cx+wt*0.3+5,topY+31)];
  [door].concat(gaps).forEach(function(P){LY(s,sol,P,1.2,0);});s.push([[cx-7,gy-14],[cx+7,gy-14]]);
  LY(s,sol,tower,0);stoneC(s,R,tower,cx-wb,cx+wb,topY-8,gy,4.2,[door].concat(gaps));
  sideShade(s,tower,0.28,1.6,80,sgn(R)<0);
  // rocky headland, sea on both sides, distant island
  var hd=blob([[4,gy+10],[30,gy-6],[cx-wb-20,gy-2],[cx+wb+20,gy-4],[250,gy+2],[296,gy+14],[296,196],[4,196]],6);bg.push(poly(hd));A(bg,hatch(hd,3,RR(R,15,30)));bg.push(tufts(30,270,gy,4,R));
  var wy=gy-18;bg.push([[4,wy],[296,wy]]);var isl=[[200,wy],[220,wy-14],[250,wy-18],[280,wy-8],[290,wy]];if(R()<0.5)isl=isl.map(function(p){return [300-p[0],p[1]];});bg.push(isl);A(bg,hatch(poly(isl).slice(0,-1),2,60));
  bg.push(waterS(R,4,296,wy+5,gy+12,RR(R,5,6),1));return fin2(s,R,bg,sol,wy-1);});

S('Bothy in a glen',['Shelter at the Burn','Stone and Slate','Last Light in the Glen','Open Door, Dry Floor','Walker\'s Refuge'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,150,156),cx=RR(R,130,170),w=RR(R,40,46),wh=RR(R,26,30),wt=gy-wh,f=sgn(R);
  // gable-ended stone cottage: chimneys, slate roof, door, small window
  var rh=RR(R,22,26),roof=[[cx-w-3,wt],[cx-w+6,wt-rh],[cx+w-6,wt-rh],[cx+w+3,wt]];
  [cx-w+8,cx+w-8].forEach(function(x){var c=RP(x-5,wt-rh-12,x+5,wt-rh+4);LY(s,sol,c,0);stoneC(s,R,c,x-5,x+5,wt-rh-12,wt-rh+4,3);LY(s,sol,RP(x-6,wt-rh-14,x+6,wt-rh-11),0);});
  LY(s,sol,roof,0);clipIn(s,[rows(cx-w-3,cx+w+3,wt-rh+2,wt,3)],roof);var sl=[];for(var y=wt-rh+2;y<wt;y+=6)for(var x2=cx-w+RR(R,0,6);x2<cx+w;x2+=10)sl.push([[x2,y],[x2,y+3]]);clipIn(s,sl,roof);
  var door=RP(cx+f*6-6,gy-20,cx+f*6+6,gy);LY(s,sol,door,1.4,90);var wn=RP(cx-f*24-6,wt+6,cx-f*24+6,wt+15);LY(s,sol,wn,0);s.push([[wn[0][0],wt+10.5],[wn[1][0],wt+10.5]]);
  var wall=RP(cx-w,wt,cx+w,gy);LY(s,sol,wall,0);stoneC(s,R,wall,cx-w,cx+w,wt,gy,4.6,[door,wn]);
  // burn with stepping stones, heather, the glen and peaks
  var by2=gy+RR(R,16,22);var burn=[];for(var x3=4;x3<=296;x3+=6)burn.push([x3,by2+5*Math.sin(x3/30)]);bg.push(burn);var b2=burn.map(function(p){return [p[0],p[1]+8];});bg.push(b2);
  var wv=[];for(var k=0;k<3;k++)wv.push(burn.map(function(p){return [p[0],p[1]+2+k*2];}));bg.push(serp(wv));for(var st=0;st<3;st++){var sx=RR(R,40,260);bg.push(poly(EP(sx,by2+4+4*Math.sin(sx/30),4,2.5)));}
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));peaks(bg,R,gy-6,RR(R,60,80),RI(R,2,3),2.4);
  var cl=behind;cl(s,bg,sol.concat([poly(burn.concat(b2.slice().reverse()))]));return sky2(s,R,gy-7,sol);});

S('Bulrushes at the water\'s edge',['Brown Velvet Heads','Cattails in the Breeze','Pond Margin','Seed Fluff Coming','Reed Mace Stand'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,150,156),n=RI(R,6,8);
  // tall stems with plump hatched seed heads and spike tips, long arching blades
  for(var i=0;i<n;i++){var x=30+i*240/(n-1)+RR(R,-10,10),ht=RR(R,40,70),hy=wy-RR(R,70,110),lean=RR(R,-8,8);
    var top=[x+lean,hy],hd=lens([top[0]-lean*0.05,hy],[top[0]+lean*0.1,hy+RR(R,24,30)],RR(R,4.5,5.5));LY(s,sol,hd,1.2,0);s.push([[top[0],hy],[top[0]+lean*0.05,hy-RR(R,10,16)]]);
    LS(s,sol,quad([x,wy+4],[x+lean*0.4,(wy+hy)/2],[top[0]+lean*0.1,hy+28],10));
    for(var b=0;b<1;b++){var d=sgn(R),bx=x+RR(R,-3,3);var bl=tube(curve([[bx,wy+4],[bx+d*8,wy-40],[bx+d*RR(R,18,30),wy-RR(R,60,90)],[bx+d*RR(R,30,40),wy-RR(R,50,70)]],6),function(u){return 2-u*1.6;});LY(s,sol,bl.P,0);}}
  // a moorhen on the water, ripples, far bank of reeds and trees
  var mx=RR(R,60,240),my=wy+RR(R,20,26),md=sgn(R);var mb=blob([[mx-12,my],[mx-10,my-8],[mx+6,my-10],[mx+12,my-4],[mx+8,my]],4);LY(s,sol,mb,1.4,20);bHead(s,sol,[mx+md*12,my-14],4,md>0?0.2:PI-0.2,4,1.4);s.push([[mx+md*10,my-10],[mx+md*8,my-8]]);
  s.push(arc(mx,my+1,18,3,0,PI));
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+5,195,RR(R,5,6),1));reedBed(bg,R,4,296,wy,20,40,RI(R,10,14));
  for(var t=0;t<2;t++)treeR(bg,R,RR(R,10,290),wy,RR(R,12,18),2.2);return fin2(s,R,bg,sol,wy-1);});

S('Strangler fig',['Roots That Hold','Lattice of a Giant','Hollow Heart','Slow Embrace','Forest Within a Tree'],function(R){
  var s=[],sol=[],gy=RR(R,176,182),cx=RR(R,135,165),tw=RR(R,24,30);
  // big leaves of the crown hanging down at the top
  for(var l=0;l<RI(R,9,12);l++){var lx=cx+RR(R,-120,120),ly=RR(R,10,36);leafB(s,sol,[lx,ly],[lx+RR(R,-14,14),ly+RR(R,12,18)],RR(R,4,6));}
  // the trunk: a column of braided roots with gaps where the dead host tree shows through
  var sp=curve([[cx,4],[cx+6,60],[cx-6,120],[cx,gy-20]],8),T=tube(sp,function(u){return tw*(0.8+0.35*u);}).P;
  var B=[];for(var b=0;b<4;b++){var d=b<2?-1:1,x1=cx+d*RR(R,tw*1.6,tw*3.2);B.push([[cx+d*tw*0.6,gy-44],[x1,gy],[cx+d*tw*0.5,gy]]);}
  B.forEach(function(P){LY(s,sol,P,0);clipIn(s,[zz(Math.min(P[0][0],P[1][0]),Math.max(P[0][0],P[1][0]),gy-44,gy,3)],P);});
  var holes=[];for(var y=24;y<gy-50;y+=RR(R,22,30)){var hx=cx+RR(R,-tw*0.4,tw*0.4),hw=RR(R,4,8),hh=RR(R,8,14);holes.push(blob([[hx-hw,y],[hx,y-hh],[hx+hw,y+2],[hx+hw*0.5,y+hh],[hx-hw*0.6,y+hh*0.8]],4));}
  LY(s,sol,T,0);holes.forEach(function(H2){s.push(poly(H2));A(s,hatch(H2,1.1,0));});
  var rl=[];for(var i=0;i<RI(R,9,12);i++){var x0=cx+RR(R,-tw,tw),ph=R()*6,pts=[];for(var y2=4;y2<=gy;y2+=6)pts.push([x0+Math.sin(y2/RR(R,18,30)+ph)*tw*0.5,y2]);rl.push(i%2?pts.reverse():pts);}clipIn(s,rl,T,holes);
  // forest floor, ferns, other trunks and hanging lianas
  var fl=[];gnd(fl,R,gy);for(var t=0;t<RI(R,3,4);t++){var x=pick(R,[RR(R,10,cx-80),RR(R,cx+80,290)]),w=RR(R,7,12);fl.push([[x,gy],[x,8]],[[x+w,8],[x+w,gy]]);A(fl,hatch(RP(x,8,x+w*0.5,gy),2.4,90));}
  for(var j=0;j<3;j++){var fx=RR(R,10,290);fl.push(fern([fx,gy],[fx+8,gy-20],[fx+RR(R,-30,30),gy-RR(R,24,36)],34));}
  for(var k=0;k<2;k++){var lx2=RR(R,20,280);fl.push(curve([[lx2,4],[lx2+8,60],[lx2-6,110],[lx2+4,gy-30]],6));}
  behind(s,fl,sol);rowsBG(s,sol,R);return s;});

S('Allium heads in a border',['Purple Globes','Drumsticks in June','Stars on Stalks','Late Spring Fireworks','Bee Magnets'],function(R){
  var s=[],sol=[],gy=RR(R,166,172),n=RI(R,5,7);
  // spheres of tiny star florets on tall straight stems, at different heights
  for(var i=0;i<n;i++){var x=30+i*240/(n-1)+RR(R,-12,12),r=RR(R,16,24),cy=RR(R,40,100),sp=[];
    var ball=EP(x,cy,r,r);for(var k=0;k<RI(R,12,16);k++){var a=R()*TAU,d=Math.sqrt(R())*r*0.85,c=[x+Math.cos(a)*d,cy+Math.sin(a)*d];sp.push(c);}
    LY(s,sol,ball,0);var fl=[];sp.forEach(function(c){for(var m=0;m<6;m++){var a2=m*TAU/6;fl.push(c,[c[0]+Math.cos(a2)*2.6,c[1]+Math.sin(a2)*2.6]);}fl.push(c);});clipIn(s,[fl],ball);
    shadeE(s,x,cy,r,r,1.6,60,i%2?1:-1,0.55);LS(s,sol,[[x,cy+r],[x+RR(R,-3,3),gy]]);}
  // strappy leaves, a bee, low lavender and a brick wall behind
  for(var l=0;l<n*2;l++){var lx=RR(R,10,290),d=sgn(R);var bl=tube(curve([[lx,gy],[lx+d*10,gy-24],[lx+d*RR(R,24,34),gy-RR(R,20,34)]],6),function(u){return 2.4-u*2;});LY(s,sol,bl.P,0);}
  var lav=[];for(var x2=4;x2<296;x2+=RR(R,6,9)){var h=RR(R,14,22);lav.push([x2,gy],[x2+1,gy-h],[x2+3,gy-h-4],[x2+2,gy-h],[x2+3,gy]);}behind(s,[lav],sol);
  var w=[];w.push([[4,gy],[296,gy]]);w.push(brickS(4,RR(R,100,116),296,gy,18,8));w.push([[4,RR(R,100,116)-2],[296,RR(R,100,116)-2]]);gnd(w,R,gy);behind(s,w,sol);
  return sky2(s,R,98,sol);});

S('Snow cornice on a ridge',['Overhang of Wind','Lip of the Ridge','Do Not Step Here','Curl of Snow','Windward, Leeward'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R);
  // the ridge crest runs across the screen; the cornice curls toward us, its shadowed underside hung with icicles
  var y0=RR(R,84,94),tilt=RR(R,10,20)*f,cr=[],ud=[],n=30;
  for(var i=0;i<=n;i++){var t=i/n,x=4+292*t,y=y0+tilt*(t-0.5)+5*Math.sin(t*PI*2+R()*0.3);cr.push([x,y]);ud.push([x,y+RR(R,12,16)+4*Math.sin(t*PI*3)]);}
  var lip=cr.concat(ud.slice().reverse());LY(s,sol,lip,0);s.push(curve(cr.map(function(p){return [p[0],p[1]+4];}),2));
  var sh=ud.map(function(p,i){return [p[0],p[1]+RR(R,9,12)];}),band=ud.concat(sh.slice().reverse());var ic=[];ud.forEach(function(p,i){ic.push(p);if(i%2===1)ic.push([p[0]+1,p[1]+RR(R,8,16)],p);});
  LY(s,sol,band,0);clipIn(s,[rows(4,296,y0-30,y0+60,2)],band);s.push(ic);
  // steep face below: rock ribs and snow gullies dropping away, hatched dark between
  var face=sh.concat([[296,196],[4,196]]);var ribs=[];for(var r=0;r<RI(R,6,8);r++){var x0=RR(R,10,290),top=interpY(sh,x0),pts=[[x0,top]];for(var y=top+12;y<196;y+=RR(R,12,18))pts.push([x0+RR(R,-10,10)+(y-top)*0.2*sgn(R),y]);ribs.push(pts);}
  LY(s,sol,face,0);ribs.forEach(function(p){s.push(p);});
  var gul=[];ribs.forEach(function(p,k){if(k%2)return;var q=p.map(function(a){return [a[0]+RR(R,6,10),a[1]];});gul.push(poly(p.concat(q.slice().reverse())).slice(0,-1));});
  clipIn(s,hatch(RP(4,y0,296,196),4,f*70),face,gul);
  // windward snow above the crest and far peaks behind, sky
  var ws=[];for(var k=1;k<=3;k++)ws.push(cr.map(function(p){return [p[0],p[1]-k*5];}));
  peaks(bg,R,y0-6,RR(R,30,44),RI(R,3,4),2.6);behind(s,bg,[poly(cr.concat([[296,200],[4,200]]))]);
  var sk=[];skyFill(sk,y0-6,7.5,5.5,5,[poly(cr.concat([[296,200],[4,200]]))].concat(bg.length?[]:[]));behind(s,sk,[poly(cr.concat([[296,200],[4,200]]))].concat([]));
  return s;});

S('Blowhole on a rocky shore',['Sea Breathes Out','Spout Through Stone','Boom and Plume','High Tide Geyser','Rock That Snorts'],function(R){
  var s=[],sol=[],bg=[],sy=RR(R,138,146),cx=RR(R,130,170);
  // the plume of spray: a tall fan of rising curves with droplets at the top edge
  var ph=RR(R,100,120),top=sy-ph,pl=[];for(var i=0;i<14;i++){var u=(i-6.5)/6.5,tp=[cx+u*RR(R,34,46),top+Math.abs(u)*RR(R,20,34)+RR(R,-4,4)];pl.push(quad([cx+u*4,sy-2],[cx+u*8,sy-ph*0.5],tp,10));}
  var colm=[];for(var q=0;q<6;q++){var xo=(q-2.5)*4;colm.push(curve([[cx+xo,sy-2],[cx+xo*1.5+RR(R,-2,2),sy-ph*0.35],[cx+xo*2.4,sy-ph*0.6]],6));}s.push(serp(colm));
  var bc=[cx,top+26],crown=scallop(bc[0],bc[1],RR(R,40,48),RR(R,26,30),11,0.14);crown.pop();crown=crown.filter(function(p){return p[1]<bc[1]+18;});LY(s,sol,crown,0);
  for(var m=0;m<9;m++){var a3=R()*TAU,d3=Math.sqrt(R())*0.7;var cc=[bc[0]+Math.cos(a3)*d3*40,bc[1]+Math.sin(a3)*d3*22];s.push(arc(cc[0],cc[1],RR(R,5,9),RR(R,3,5),PI,TAU));}
  for(var d=0;d<12;d++){var a2=PI+R()*PI,r2=RR(R,46,58);s.push(circle(cx+Math.cos(a2)*r2,top+22+Math.sin(a2)*r2*0.5,RR(R,0.8,1.6)));}
  // the rock shelf with the hole, cracks and barnacled edge, waves breaking
  var shelf=blob([[4,sy+6],[40,sy-4],[cx-30,sy-2],[cx-8,sy],[cx+8,sy],[cx+30,sy-4],[250,sy-6],[296,sy+4],[296,sy+30],[4,sy+34]],6);
  var hole=EP(cx,sy+2,9,3);LY(s,sol,hole,1,0);LY(s,sol,shelf,0);clipIn(s,hatch(shelf,2.4,RR(R,10,30)),shelf,[hole]);
  for(var c=0;c<4;c++){var x=RR(R,20,280);s.push([[x,sy],[x+RR(R,-10,10),sy+12],[x+RR(R,-6,14),sy+24]]);}
  var wv=[];for(var w=0;w<3;w++){var y=sy+38+w*10;wv.push(wave(4,296,y,2.4,RR(R,20,30),R()*6));}bg.push(serp(wv));bg.push(waterS(R,4,296,sy+70,195,RR(R,5,6),1));
  var sea=sy-30;bg.push([[4,sea],[296,sea]]);bg.push(waterS(R,4,296,sea+5,sy,RR(R,5,6),1));
  var hd=[[4,sea],[4,sea-30],[30,sea-34],[60,sea-20],[80,sea]];if(R()<0.5)hd=hd.map(function(p){return [300-p[0],p[1]];});bg.push(hd);A(bg,hatch(poly(hd).slice(0,-1),2.2,70));
  behind(s,bg,sol.concat([poly(crown.concat([[cx+30,sy],[cx-30,sy]]))]));return sky2(s,R,sea-1,sol.concat([poly(crown.concat([[cx+46,sy],[cx-46,sy]]))]));});

S('Fairy chimneys at dawn',['Caps of Hard Stone','Cave Doors in the Cone','Valley of Pillars','Soft Tuff, Hard Hat','Carved Homes'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172);
  // a cluster of tall tuff cones with dark basalt caps, carved doorways and pigeon holes
  var cones=[];var n=RI(R,4,5);for(var i=0;i<n;i++)cones.push({x:30+i*240/(n-1)+RR(R,-14,14),h:RR(R,70,120)*(i===Math.floor(n/2)?1.15:1),w:RR(R,20,28),b:gy+RR(R,-6,2)});
  cones.sort(function(a,b){return b.b-a.b;});
  cones.forEach(function(c){var tp=c.b-c.h;var cap=blob([[c.x-c.w*0.55,tp+2],[c.x-c.w*0.45,tp-8],[c.x,tp-14],[c.x+c.w*0.5,tp-8],[c.x+c.w*0.6,tp+2]],4);LY(s,sol,cap,1.2,30);
    var holes=[];var dr=archP(c.x+RR(R,-4,4),c.b-RR(R,10,20),3.5,6);holes.push(dr);for(var k=0;k<RI(R,2,4);k++){var hy=tp+RR(R,14,c.h*0.6),hx=c.x+RR(R,-c.w*0.25,c.w*0.25);holes.push(RP(hx-2,hy-3,hx+2,hy+3));}
    holes.forEach(function(H2){LY(s,sol,H2,1,0);});
    var body=[[c.x-c.w,c.b]].concat(quad([c.x-c.w,c.b],[c.x-c.w*0.45,tp+c.h*0.3],[c.x-c.w*0.3,tp+2],8).slice(1)).concat([[c.x+c.w*0.3,tp+2]]).concat(quad([c.x+c.w*0.3,tp+2],[c.x+c.w*0.5,tp+c.h*0.3],[c.x+c.w,c.b],8).slice(1));
    LY(s,sol,body,0);var str=[];for(var y=tp+8;y<c.b;y+=RR(R,6,9))str.push([[c.x-c.w,y],[c.x+c.w,y+RR(R,-1,1)]]);behind(s,str.filter(function(_,j){return j%2===0;}),[]).length;
    sideShade(s,body,0.3,2.2,75,false);});
  // valley floor with vines in rows, ridge behind with more cones
  var fl=[];gnd(fl,R,gy);for(var r=0;r<3;r++){var vy=gy+6+r*8;fl.push(bumps(4,296,vy,2,6));}behind(s,fl,sol);
  for(var b=0;b<RI(R,5,7);b++){var bx=RR(R,10,290),bh=RR(R,20,34);bg.push([[bx-8,gy-30],[bx-2,gy-30-bh],[bx+2,gy-30-bh],[bx+8,gy-30]]);bg.push(poly(EP(bx,gy-31-bh,5,2.5)));}
  hills(bg,R,gy-28,RR(R,20,30),3.6);return fin2(s,R,bg,sol,gy-29);});

S('Tombolo to a chapel island',['Causeway of Sand','Walk Out at Low Tide','Two Seas Meeting','Island by a Thread','Pilgrim Path'],function(R){
  var s=[],sol=[],bg=[],hy=RR(R,74,82),f=sgn(R);
  // seen from a headland: a sandbar curving out to a rocky island crowned with a little chapel
  var ix=150+f*RR(R,50,70),iy=hy+RR(R,10,16);
  var ch=[[ix-10,iy-24],[ix-10,iy-34],[ix,iy-44],[ix+10,iy-34],[ix+10,iy-24]];crossT(s,ix,iy-44,8);LY(s,sol,ch,0);s.push(archP(ix,iy-24,3,4));var tw=RP(ix+10,iy-30,ix+20,iy-24);LY(s,sol,tw,1.2,0);
  var isl=blob([[ix-46,iy+6],[ix-34,iy-14],[ix-14,iy-24],[ix+18,iy-24],[ix+40,iy-12],[ix+50,iy+6]],5);LY(s,sol,isl,0);clipIn(s,hatch(isl,2,f*60),isl,[]);
  // the spit: two shorelines converging, with wave lines on both sides and footprints
  var near=[150-f*130,196],c1=[150-f*40,hy+90],c2=[ix-f*20,iy+20],end=[ix-f*30,iy+6];
  var sA=cubic([near[0]-26,196],[c1[0]-30,c1[1]],[c2[0]-14,c2[1]+6],[end[0]-10,end[1]+6],30),sB=cubic([near[0]+26,196],[c1[0]+30,c1[1]],[c2[0]+14,c2[1]+8],[end[0]+10,end[1]+8],30);
  var spit=sA.concat(sB.slice().reverse());LY(s,sol,spit,0);clipIn(s,hatch(spit,4,f*-30),spit,[]);
  var fp=[];for(var t=0.1;t<0.9;t+=0.06){var a=lerp(sA[Math.floor(t*30)],sB[Math.floor(t*30)],0.5);fp.push(poly(EP(a[0]+(Math.round(t*50)%2?2:-2),a[1],1.4,0.9)));}A(s,fp);
  var fs=[];[sA,sB].forEach(function(L2,j){for(var k=1;k<=3;k++){fs.push(L2.map(function(p){return [p[0]+(j?1:-1)*k*6,p[1]+k*1.5];}));}});behind(s,fs,sol);
  // headland grass in the foreground corner, sea to the horizon, a far coast
  var hdl=[[150+f*150,196],[150+f*150,150],[150+f*110,160],[150+f*70,184],[150+f*60,196]];LY(s,sol,hdl,0);clipIn(s,hatch(hdl,2.4,f*30),hdl,[]);s.push(tufts(Math.min(hdl[2][0],hdl[1][0]),Math.max(hdl[2][0],hdl[1][0]),160,5,R));
  bg.push([[4,hy],[296,hy]]);bg.push(waterS(R,4,296,hy+5,195,RR(R,5,6.5),1));var cst=[[4,hy],[20,hy-10],[60,hy-14],[100,hy-6],[120,hy]];if(f>0)cst=cst.map(function(p){return [300-p[0],p[1]];});bg.push(cst);A(bg,hatch(poly(cst).slice(0,-1),2,60));
  return fin2(s,R,bg,sol,hy-1);});

// drawer front with two handles
function drawerF(s,sol,x0,y0,x1,y1){var P=RP(x0,y0,x1,y1);LY(s,sol,P,0);[0.25,0.75].forEach(function(u){var x=x0+(x1-x0)*u,y=(y0+y1)/2;s.push(arc(x,y+1,3.4,2.6,0,PI));s.push(circle(x-3.4,y,0.9));});s.push(EP((x0+x1)/2,y0+4,2,1.4).concat([[(x0+x1)/2+2,y0+4]]));return P;}
// floorboards in perspective (one stroke)
function boards(s,R,fy,sol){var f=[];floorS(f,R,fy,RI(R,14,18));behind(s,f,sol);return s;}

S('Glass harmonica',['Wet Fingers on Glass','Nested Bowls Turning','Ghost Music','Treadle and Crystal','Singing Rims'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),cx=RR(R,140,160),cy=RR(R,92,100),n=RI(R,13,16),L=RR(R,90,100);
  // row of nested glass bowls on a spindle, largest left, each rim an ellipse with a highlight
  for(var i=n-1;i>=0;i--){var u=i/(n-1),x=cx-L+u*2*L,r=26-u*14;var bowl=EP(x,cy,4.5,r);LY(s,sol,bowl,0);s.push(arc(x+2,cy,2.5,r*0.8,-PI/2,PI/2));s.push([[x-1,cy-r*0.6],[x-1,cy-r*0.3]]);}
  s.push([[cx-L-14,cy],[cx+L+14,cy]]);
  // open case with lid propped, legs, treadle and flywheel underneath
  var cs=[[cx-L-20,cy+30],[cx-L-20,cy-6],[cx+L+20,cy-6],[cx+L+20,cy+30]];LY(s,sol,cs,0);clipIn(s,hatch(RP(cx-L-20,cy+10,cx+L+20,cy+30),1.8,0),cs,[]);
  var lid=[[cx-L-20,cy-6],[cx-L-12,cy-44],[cx+L+28,cy-44],[cx+L+20,cy-6]];LY(s,sol,lid,0);clipIn(s,[zz(cx-L-20,cx+L+28,cy-44,cy-6,7)],lid);
  [cx-L-12,cx+L+12].forEach(function(x){LY(s,sol,turned(x,cy+30,fy-2,3.4),0);});
  var fw=[cx+L*0.5,fy-28];spokeW(s,sol,fw[0],fw[1],20,8);s.push([[fw[0],fw[1]],[cx+L*0.5,cy+30]]);
  var tr=[[cx-30,fy-4],[cx+40,fy-10]];LY(s,sol,lens(tr[0],tr[1],3),0);s.push([[cx+30,fy-9],[fw[0]-10,fw[1]+6]]);
  // a stool and a music stand in the room
  var st=[cx-L-40,fy-40];LY(s,sol,EP(st[0],st[1],14,4),1.2,0);[-10,10].forEach(function(d){s.push([[st[0]+d,st[1]+3],[st[0]+d*1.3,fy]]);});
  room2(s,R,fy,sol);return s;});

S('Bouzouki on a chair',['Long Neck, Round Back','Taverna Night','Eight Strings, Four Courses','Mother-of-Pearl Rose','Waiting for the Dance'],function(R){
  var s=[],sol=[],fy=RR(R,178,184),f=sgn(R),cx=RR(R,140,160),ang=f*RR(R,-1.05,-0.9);
  // bouzouki leaning on a chair back: pear body, rosette, long fretted neck, headstock with pegs
  var bc=[cx,fy-58],bl=36,bw=24;function T(P){return rot(P,bc[0],bc[1],ang);}
  var body=T(blob([[bc[0]-bl,bc[1]],[bc[0]-bl*0.8,bc[1]-bw],[bc[0],bc[1]-bw*1.05],[bc[0]+bl*0.7,bc[1]-bw*0.6],[bc[0]+bl,bc[1]],[bc[0]+bl*0.7,bc[1]+bw*0.6],[bc[0],bc[1]+bw*1.05],[bc[0]-bl*0.8,bc[1]+bw]],6));
  var neck=T(RP(bc[0]+bl*0.9,bc[1]-4,bc[0]+bl+86,bc[1]+4)),head=T([[bc[0]+bl+86,bc[1]-5],[bc[0]+bl+106,bc[1]-7],[bc[0]+bl+106,bc[1]+7],[bc[0]+bl+86,bc[1]+5]]);
  var pg=[];for(var k=0;k<4;k++){var x=bc[0]+bl+90+k*4.5;pg.push(T([[x,bc[1]-6],[x,bc[1]-11]]),T([[x,bc[1]+6],[x,bc[1]+11]]));}A(s,pg);
  LY(s,sol,head,1,ang*180/PI);var fr=[];for(var j=0;j<14;j++){var x2=bc[0]+bl+4+j*(82/14)*(1-j*0.02);fr.push(T([[x2,bc[1]-4],[x2,bc[1]+4]])[0],T([[x2,bc[1]-4],[x2,bc[1]+4]])[1],T([[x2+2,bc[1]+4]])[0],T([[x2+2,bc[1]-4]])[0]);}s.push(fr);LY(s,sol,neck,0);
  var str=[];for(var q=-3;q<=3;q+=2)str.push(T([[bc[0]-bl*0.6,bc[1]+q*0.8],[bc[0]+bl+88,bc[1]+q*0.8]]));A(s,str);
  var ros=T(EP(bc[0]+bl*0.3,bc[1],6,6));LY(s,sol,ros,1,0);s.push(T(scallop(bc[0]+bl*0.3,bc[1],9,9,12,0.12)));
  LY(s,sol,T(RP(bc[0]-bl*0.62,bc[1]-6,bc[0]-bl*0.5,bc[1]+6)),0);var pick2=T([[bc[0]-bl*0.2,bc[1]+12],[bc[0]-bl*0.1,bc[1]+18],[bc[0]-bl*0.3,bc[1]+18]]);LY(s,sol,pick2,0);
  LY(s,sol,body,0);clipIn(s,hatch(body,1.8,ang*180/PI+70),body,[T(EP(bc[0]+bl*0.3,bc[1],10,10)),T(EP(bc[0]-bl*0.1,bc[1]-6,bl*0.6,bw*0.5))]);
  // the rush-seat chair it leans on
  var ch=[cx-f*36,fy];var back=[[ch[0]-20,ch[1]-54],[ch[0]-20,ch[1]-110],[ch[0]+20,ch[1]-110],[ch[0]+20,ch[1]-54]];
  LY(s,sol,RP(ch[0]-22,ch[1]-56,ch[0]+22,ch[1]-50),1,0);[ch[0]-20,ch[0]+20].forEach(function(x){LY(s,sol,RP(x-2,ch[1]-112,x+2,ch[1]),0);});
  [ch[1]-100,ch[1]-88,ch[1]-76].forEach(function(y){LY(s,sol,RP(ch[0]-18,y,ch[0]+18,y+5),0);});s.push(zz(ch[0]-18,ch[0]+18,ch[1]-56,ch[1]-50,2.4));LY(s,sol,RP(ch[0]-18,ch[1]-22,ch[0]+18,ch[1]-19),0);
  room2(s,R,fy,sol);return s;});

S('Guzheng on its stand',['Twenty-One Strings','Bridges in a Line','Plucked Water','Silk and Paulownia','Flowing Streams'],function(R){
  var s=[],sol=[],fy=RR(R,178,184),cx=RR(R,140,160),cy=RR(R,108,116),L=RR(R,118,126),sk=RR(R,-0.12,0.12);
  // long curved soundboard in perspective, strings running end to end, a diagonal line of movable bridges
  var nE=[cx-L,cy+16],fE=[cx+L,cy-14+sk*40],w0=10,w1=7;
  var top=[[nE[0],nE[1]-w0],[fE[0],fE[1]-w1],[fE[0]+6,fE[1]],[fE[0],fE[1]+w1],[nE[0],nE[1]+w0],[nE[0]-6,nE[1]]];
  var n=RI(R,11,13),br=[];for(var i=0;i<n;i++){var v=-1+2*i/(n-1),a=[nE[0]+8,nE[1]+v*w0*0.8],b=[fE[0]-8,fE[1]+v*w1*0.8],t=0.3+0.45*(i/(n-1));var bp=lerp(a,b,t);br.push(bp);s.push([a,b]);}
  br.forEach(function(p){LY(s,sol,[[p[0]-2.2,p[1]+1.6],[p[0],p[1]-2.6],[p[0]+2.2,p[1]+1.6]],0);});
  LY(s,sol,top,0);var side=[[nE[0],nE[1]+w0],[fE[0],fE[1]+w1],[fE[0],fE[1]+w1+8],[nE[0],nE[1]+w0+10]];LY(s,sol,side,0);clipIn(s,[zz(nE[0],fE[0],fE[1]-20,nE[1]+30,5)],side);
  var cl=[nE[0]+30,nE[1]-6];s.push(spiral(cl[0],cl[1]-14,1,4,1.5,0));s.push(EP(fE[0]-20,fE[1],5,3));
  // the X-legged stand, finger picks and a silk cloth on the floor
  [[nE[0]+20,nE[1]+w0+10],[fE[0]-20,fE[1]+w1+8]].forEach(function(p){LY(s,sol,lens(p,[p[0]+18,fy],2.4),0);LY(s,sol,lens([p[0]+18,p[1]],[p[0],fy],2.4),0);});
  for(var k=0;k<3;k++){var px=cx-40+k*10,py=fy-4;LY(s,sol,EP(px,py,3,1.6),0);}
  var cloth=blob([[cx+40,fy-2],[cx+70,fy-8],[cx+110,fy-4],[cx+100,fy+4],[cx+50,fy+6]],4);LY(s,sol,cloth,0);clipIn(s,[zz(cx+40,cx+110,fy-8,fy+6,3)],cloth);
  room2(s,R,fy,sol);return s;});

S('Billhook and a laid hedge',['Pleachers Bent Over','Winter Hedging','Hook and Stake','Craft of the Field Edge','Half-Cut, Still Living'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,174,180),f=sgn(R),cx=RR(R,135,165);
  // a big billhook bitten into the top of a chopping stump: broad blade, hooked beak, ferrule and ash handle
  var sy=gy-RR(R,52,58),bx=cx-f*6;
  var blade=[[bx-f*8,sy+2],[bx-f*9,sy-36],[bx+f*9,sy-40],[bx+f*12,sy-14],[bx+f*20,sy-8],[bx+f*22,sy+2]];
  LY(s,sol,EP(bx,sy-24,1.6,1.6),0);s.push(curve([[bx+f*6,sy-34],[bx+f*9,sy-14],[bx+f*18,sy-5]],5));LY(s,sol,blade,0);clipIn(s,hatch(RP(bx-30,sy-44,bx+30,sy+4),1.6,f*60),blade,[]);
  var fe=rot(RP(bx-6,sy-48,bx+6,sy-38),bx,sy-43,f*0.12);LY(s,sol,fe,1,0);var hd=tube([[bx+f*1,sy-48],[bx+f*12,sy-110]],function(u){return 5.5-u*1;});
  LY(s,sol,hd.P,0);clipIn(s,[zz(bx-40,bx+40,sy-114,sy-46,2.2)],hd.P);LY(s,sol,EP(bx+f*12,sy-112,6,3),0);
  // the stump with rings and bark, chips around it
  var st=[[cx-46,gy],[cx-42,sy]].concat(arc(cx,sy,42,9,PI,TAU).slice(1)).concat([[cx+46,gy]]);LY(s,sol,EP(cx,sy,42,9),0);s.push(spiral(cx,sy,1,34,4,0).map(function(p){return [p[0],sy+(p[1]-sy)*0.22];}));
  LY(s,sol,st,0);clipIn(s,[zz(cx-48,cx+48,sy+4,gy,4)],st,[EP(cx,sy,42,9)]);
  for(var c=0;c<RI(R,10,14);c++){var x=cx+RR(R,-120,120),y=gy+RR(R,3,14);if(Math.abs(x-cx)<50)continue;s.push(lens([x,y],[x+RR(R,5,9),y+RR(R,-2,2)],1.6));}
  // the laid hedge behind: stakes, sloping pleachers, a woven binder
  var stakes=[];for(var x2=10;x2<296;x2+=RR(R,34,42)){var tp=gy-RR(R,84,92);stakes.push([x2,tp]);bg.push(rect(x2-2,tp,x2+2,gy-20));}
  for(var k=0;k<stakes.length-1;k++){var a=stakes[k],b=stakes[k+1];bg.push(quad([a[0],a[1]+3],[(a[0]+b[0])/2,a[1]+9],[b[0],b[1]+3],8));bg.push(quad([a[0],a[1]+8],[(a[0]+b[0])/2,a[1]+2],[b[0],b[1]+8],8));}
  var pl=[];for(var x3=-20;x3<300;x3+=RR(R,9,13))pl.push([[x3,gy-22],[x3+f*50,gy-RR(R,74,84)]]);bg.push(serp(pl.map(function(L2){return L2;})).filter(function(p){return true;}));
  bg.push([[4,gy-20],[296,gy-20]]);gnd(bg,R,gy-20);hills(bg,R,gy-90,RR(R,10,18),0);return fin2(s,R,bg,sol,gy-91);});

S('Spokeshave and chair spindle',['Curls Off the Ash','Shaping a Leg','Two Handles, One Blade','Green Wood Bench','Pull Stroke'],function(R){
  var s=[],sol=[],ty=RR(R,138,146),cx=RR(R,140,160);
  // spindle clamped between bench dogs, spokeshave riding on it, curled shavings
  var sp=[[cx-110,ty-22],[cx+110,ty-22]];var sh=tube(sp,function(u){return 10-4*Math.abs(u-0.5)*2+1.2*Math.sin(u*PI*6);});
  var tool=[cx+RR(R,-30,30),ty-40];var bd=[[tool[0]-16,tool[1]-8],[tool[0]+16,tool[1]-8],[tool[0]+20,tool[1]+6],[tool[0]-20,tool[1]+6]];LY(s,sol,bd,1.2,0);
  [-1,1].forEach(function(d){var h=tube(curve([[tool[0]+d*18,tool[1]],[tool[0]+d*40,tool[1]-10],[tool[0]+d*70,tool[1]-4]],6),function(u){return 5.5-u*1.5;});LY(s,sol,h.P,0);clipIn(s,hatch(h.P,1.6,90),h.P,[]);});
  s.push([[tool[0]-6,tool[1]-10],[tool[0]-6,tool[1]-6]],[[tool[0]+6,tool[1]-10],[tool[0]+6,tool[1]-6]]);
  for(var c=0;c<RI(R,6,9);c++){var p=[RR(R,cx-120,cx+120),ty-RR(R,0,4)];LY(s,sol,spiral(p[0],p[1]-4,1,RR(R,3,5),1.6,R()*6).concat([[p[0]+6,p[1]]]),0);}
  LY(s,sol,sh.P,0);clipIn(s,[rows(cx-120,cx+120,ty-34,ty-10,2)],sh.P,[]);
  [cx-114,cx+114].forEach(function(x){LY(s,sol,RP(x-6,ty-38,x+6,ty),1.2,90);});
  // the shaving horse/bench top with legs, a mallet, and a wall of hanging tools
  var top=RP(4,ty,296,ty+10);LY(s,sol,top,0);s.push(zz(4,296,ty,ty+10,8));[30,270].forEach(function(x){LY(s,sol,RP(x-5,ty+10,x+5,196),1.4,90);});
  var ml=[cx+80,ty-8];LY(s,sol,RP(ml[0]-10,ml[1]-8,ml[0]+10,ml[1]),1.2,90);LY(s,sol,RP(ml[0]+10,ml[1]-5,ml[0]+40,ml[1]-3),0);
  var w=[];w.push(rows(4,296,8,ty-4,RR(R,8,10)));
  w.push(rows(4,296,ty+14,195,RR(R,6,8)));behind(s,w,sol);return s;});

S('Vernier calipers on a drawing',['Read the Second Scale','Hundredths Matter','Jaws on the Bolt','Draughtsman\'s Desk','Measured Twice'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,90,100),ang=RR(R,-0.25,0.15);function T(P){return rot(P,cx,cy,ang);}
  // main beam with scale ticks, fixed and sliding jaws gripping a hex nut, depth rod at the end
  var nut=[cx-70,cy+30];var hx=hexP(nut[0],nut[1],16,0);LY(s,sol,T(hx),0);s.push(T(circle(nut[0],nut[1],7)));clipIn(s,hatch(T(EP(nut[0],nut[1],7,7)),1.2,0),T(EP(nut[0],nut[1],7,7)),[]);
  var beam=RP(cx-110,cy-8,cx+120,cy+4);var tk=[];for(var x=cx-80;x<cx+116;x+=3)tk.push([x,cy-8],[x,cy-8+((x-cx)%15===0?6:3)],[x,cy-8]);
  var fj=[[cx-104,cy+4],[cx-104,cy+48],[cx-94,cy+46],[cx-88,cy+4]],sj=[[cx-52,cy+4],[cx-52,cy+46],[cx-42,cy+48],[cx-36,cy+4]];
  var slide=RP(cx-56,cy-12,cx-14,cy+8);var vt=[];for(var x2=cx-50;x2<cx-20;x2+=3.2)vt.push([x2,cy+8],[x2,cy+4],[x2,cy+8]);
  LY(s,sol,T(RP(cx-30,cy+8,cx-22,cy+14)),1,0);LY(s,sol,T(slide),0);s.push(T(vt));s.push(T(circle(cx-26,cy-14,2.6)));
  LY(s,sol,T(fj),1.4,90);LY(s,sol,T(sj),1.4,90);LY(s,sol,T([[cx-100,cy-8],[cx-100,cy-22],[cx-94,cy-22],[cx-92,cy-8]]),0);
  LY(s,sol,T(beam),0);s.push(T(tk));LY(s,sol,T(RP(cx+120,cy-2,cx+150,cy)),0);
  // blueprint on the desk: border, title block, a part drawn with dimension lines; pencil and set square
  var pp=[[16,20],[284,14],[290,186],[10,192]];var pl=[];pl.push(poly(pp));pl.push(rect(200,150,280,182));pl.push([[200,166],[280,166]]);
  pl.push(rect(150,128,250,140));pl.push(circle(180,40,14),circle(240,40,14));pl.push([[166,40],[194,40]]);pl.push([[150,22],[150,60]],[[270,22],[270,60]]);
  pl.push([[30,150],[130,150]],[[30,146],[30,154]],[[130,146],[130,154]]);var lk=[[166,26],[254,26],[254,54],[166,54]];pl.push(poly(lk));A(pl,hatch(lk,2.4,45));pl.push(rect(40,60,130,120));A(pl,hatch([[40,60],[130,60],[130,120],[40,120]],3.2,-45));pl.push(circle(85,90,16));
  behind(s,pl,sol);var pc=[[30,176],[110,160],[112,163],[32,180]];LY(s,sol,pc,1,0);
  var sq=[[220,70],[280,70],[220,120]];LY(s,sol,sq,0);s.push([[228,78],[260,78],[228,108],[228,78]]);
  var desk=[];desk.push(rows(4,296,6,196,RR(R,4.6,5.2)));behind(s,desk,sol.concat([pp]));return s;});

S('Adze and a hewn beam',['Scallops in Oak','Swing Low','Shipwright\'s Stroke','Squaring the Log','Chips Underfoot'],function(R){
  var s=[],sol=[],gy=RR(R,172,178),f=sgn(R),cx=RR(R,140,160);
  // a long beam on trestles, top face covered with adze scallops, the adze leaning against it
  var by=gy-RR(R,44,50),bx0=20,bx1=280;
  var ad=[cx+f*60,gy];var hd=[ad[0]+f*10,by-70];var hdl=tube(curve([ad,[ad[0]+f*14,by-20],hd],6),function(u){return 3.2;});
  var blade=[[hd[0]-f*2,hd[1]-6],[hd[0]-f*30,hd[1]-6],[hd[0]-f*46,hd[1]+10],[hd[0]-f*48,hd[1]+24],[hd[0]-f*40,hd[1]+24],[hd[0]-f*32,hd[1]+8],[hd[0],hd[1]+6]];LY(s,sol,blade,1.2,0);
  LY(s,sol,RP(hd[0]-6,hd[1]-8,hd[0]+6,hd[1]+8),1.2,0);LY(s,sol,hdl.P,0);clipIn(s,hatch(hdl.P,1.6,90),hdl.P,[]);
  var front=RP(bx0,by,bx1,by+22),top=[[bx0,by],[bx0+12,by-10],[bx1+12,by-10],[bx1,by]];LY(s,sol,top,0);
  var sc=[];for(var x=bx0+6;x<bx1;x+=RR(R,9,12))sc.push(arc(x+5,by-5,5,4,PI*0.1,PI*0.9));clipIn(s,[serp(sc)],top);
  LY(s,sol,front,0);var gr=[];for(var k=0;k<4;k++)gr.push(wave(bx0,bx1,by+4+k*5,0.8,RR(R,30,50),R()*6));clipIn(s,[serp(gr)],front);LY(s,sol,[[bx1,by],[bx1+12,by-10],[bx1+12,by+12],[bx1,by+22]],0);s.push(spiral(bx1+6,by+6,1,6,2,0));
  [bx0+30,bx1-40].forEach(function(x){var tr=[[x-16,gy],[x-4,by+22],[x+4,by+22],[x+16,gy]];LY(s,sol,tr,0);s.push([[x-10,gy-10],[x+10,gy-10]]);});
  // chips scattered, a log waiting, the yard
  for(var c=0;c<RI(R,10,14);c++){var x2=RR(R,20,280),y2=gy+RR(R,4,16);s.push(lens([x2,y2],[x2+RR(R,4,8),y2+RR(R,-2,2)],1.4));}
  var lg=[];logH(lg,[],RR(R,30,60),gy-40,14,RR(R,60,80),4);var bg=[];A(bg,lg);gnd(bg,R,gy);bg.push(planks(4,40,296,gy-30,10,true).length?[[4,gy-30],[296,gy-30]]:[]);A(bg,planks(4,gy-90,296,gy-30,10,true));bg.push([[4,gy-90],[296,gy-90]]);
  return fin2(s,R,bg,sol,gy-91);});

S('Mezzaluna and herbs',['Rocking the Blade','Parsley Fine','Half Moon Chopping','Green Confetti','Board and Bunch'],function(R){
  var s=[],sol=[],ty=RR(R,120,128),cx=RR(R,140,160);
  // crescent blade with two upright handles, rocking over a pile of chopped herbs on a round board
  var bc=[cx+RR(R,-10,10),ty+10],r=RR(R,44,50),bt=ty-6;
  [-1,1].forEach(function(d){var hx=bc[0]+d*r*0.8;LY(s,sol,RP(hx-2,bt-34,hx+2,bt-6),0);var kn=lens([hx,bt-34],[hx,bt-64],6);LY(s,sol,kn,0);clipIn(s,hatch(kn,1.6,90),kn,[]);LY(s,sol,EP(hx,bt-34,5,2.4),0);});
  var blade=[[bc[0]-r,bt]].concat(arc(bc[0],bt,r,r*0.42,PI,0).reverse().slice(1).reverse()).concat([[bc[0]+r,bt]]);blade=[[bc[0]-r,bt],[bc[0]+r,bt]].concat(arc(bc[0],bt,r,r*0.42,0,PI).slice(1));
  LY(s,sol,blade,0);s.push(arc(bc[0],bt,r-6,r*0.42-5,0.1,PI-0.1));clipIn(s,hatch(RP(bc[0]-r,bt,bc[0]-r*0.2,bt+20),1.4,60),blade,[]);
  var mnd=blob([[bc[0]-70,ty+30],[bc[0]-40,ty+14],[bc[0],ty+10],[bc[0]+50,ty+14],[bc[0]+72,ty+30]],5);var bits=[];for(var k=0;k<RI(R,16,22);k++){var x=bc[0]+RR(R,-60,60),y=ty+RR(R,16,28);bits.push(poly(lens([x,y],[x+RR(R,2,4),y-RR(R,1,3)],1.2)));}A(s,bits);LY(s,sol,mnd,0);clipIn(s,hatch(mnd,1.8,30),mnd,[]);
  // a bunch of parsley lying beside, a garlic bulb, the board and the table
  var bx=bc[0]+sgn(R)*90;for(var l=0;l<6;l++){var a=-PI/2+(l-2.5)*0.25,e=[bx+Math.cos(a)*36,ty+20+Math.sin(a)*30];LS(s,sol,[[bx,ty+32],e]);var lf=scallop(e[0],e[1],7,5,6,0.2);lf.pop();LY(s,sol,lf,0);}
  var gl=[bx-sgn(R)*190,ty+20];LY(s,sol,[[gl[0]-10,gl[1]+6]].concat(arc(gl[0],gl[1],10,10,PI*0.8,PI*2.2)).concat([[gl[0]+2,gl[1]-14],[gl[0]-2,gl[1]-14]]),0);s.push(quad([gl[0],gl[1]+8],[gl[0]-3,gl[1]-2],[gl[0],gl[1]-12],6));s.push(quad([gl[0],gl[1]+8],[gl[0]+5,gl[1]-2],[gl[0]+2,gl[1]-12],6));
  var board=EP(cx,ty+22,120,18);LY(s,sol,board,0);s.push(arc(cx,ty+26,120,18,0.1,PI-0.1));clipIn(s,[rows(cx-120,cx+120,ty+6,ty+40,4)],board,[]);
  wallT(s,R,ty,sol);return s;});

S('Onigiri on a plate',['Three Triangles','Nori Belts','Lunchbox Morning','Salted Hands','Rice and Seaweed'],function(R){
  var s=[],sol=[],ty=RR(R,122,128),cx=RR(R,140,160);
  // rounded rice triangles with a nori wrap at the base, sesame dots, an umeboshi peeking from one
  var n=3,pos=[[cx-56,ty+20],[cx+56,ty+20],[cx,ty+26]];
  pos.forEach(function(p,i){var w=RR(R,30,34),h=RR(R,40,46),tip=[p[0],p[1]-h],P=[[p[0]-w,p[1]]].concat(quad([p[0]-w,p[1]],[p[0]-w*0.4,p[1]-h*1.05],tip,8).slice(1)).concat(quad(tip,[p[0]+w*0.4,p[1]-h*1.05],[p[0]+w,p[1]],8).slice(1));
    var nori=[[p[0]-w*0.32,p[1]],[p[0]-w*0.32,p[1]-h*0.42],[p[0]+w*0.32,p[1]-h*0.42],[p[0]+w*0.32,p[1]]];LY(s,sol,nori,1.1,90);
    if(i===2){var ume=EP(p[0],p[1]-h*0.62,5,4);LY(s,sol,ume,1,0);}
    LY(s,sol,P,0);var gr=[];for(var k=0;k<RI(R,10,14);k++){var gx=p[0]+RR(R,-w*0.7,w*0.7),gy=p[1]-RR(R,4,h*0.8);if(!pip([gx,gy],P)||pip([gx,gy],nori))continue;gr.push(arc(gx,gy,1.6,1,PI,TAU));}A(s,gr);
    clipIn(s,hatch(RP(p[0]+w*0.4,p[1]-h,p[0]+w,p[1]),1.6,70),P,[nori]);});
  // the plate, chopsticks on a rest, a small soy dish and a teacup
  var cs=[[cx+90,ty+46],[cx-60,ty+52]];[0,4].forEach(function(o){LY(s,sol,lens([cx+100,ty+40+o],[cx-80,ty+52+o],1.4),0);});LY(s,sol,EP(cx+70,ty+48,5,3),0);
  plateS(s,sol,cx,ty+30,96);LY(s,sol,EP(cx,ty+32,96,16),0);
  var sd=[cx-sgn(R)*120,ty+36];LY(s,sol,EP(sd[0],sd[1],16,5),0);s.push(EP(sd[0],sd[1],10,3));H(s,EP(sd[0],sd[1],10,3),1,0);
  var tc=[cx+sgn(R)*118,ty+20];cylS(s,sol,tc[0],tc[1]+16,12,24,0);clipIn(s,[zz(tc[0]-12,tc[0]+12,tc[1]-8,tc[1]+16,3)],RP(tc[0]-12,tc[1]-4,tc[0]+12,tc[1]+10));
  wallT(s,R,ty,sol);return s;});

S('Lemon meringue pie',['Peaks Toasted Gold','Sharp and Sweet','One Slice Gone','Cloud on Curd','Sunday Tart'],function(R){
  var s=[],sol=[],ty=RR(R,120,126),cx=RR(R,135,165),r=RR(R,66,74);
  // whole pie: fluted pastry rim, a billowing meringue dome with swirls and toasted tips
  var ce=[cx,ty+20];
  var dome=[[ce[0]-r+4,ce[1]-6]];for(var i=1;i<12;i++){var t=i/12,x=ce[0]-r+4+t*(2*r-8),h=Math.sin(t*PI)*RR(R,34,40)+RR(R,0,5);dome.push([x-4,ce[1]-6-h+3],[x,ce[1]-6-h-4],[x+3,ce[1]-6-h]);}dome.push([ce[0]+r-4,ce[1]-6]);
  var swirls=[];for(var k=0;k<RI(R,5,7);k++){var sx=ce[0]+RR(R,-r*0.6,r*0.6),sy=ce[1]-RR(R,12,28);swirls.push(spiral(sx,sy,0.6,RR(R,4,7),1.2,R()*6));}
  var tips=[];for(var j=2;j<dome.length-2;j+=6){var p=dome[j];var T=blob([[p[0]-4,p[1]+4],[p[0],p[1]-1],[p[0]+4,p[1]+4]],3);tips.push(T);}
  tips.forEach(function(T){LY(s,sol,T,0.9,0);});swirls.forEach(function(w){s.push(w);});
  LY(s,sol,dome,0);clipIn(s,hatch(RP(ce[0]+r*0.35,ce[1]-60,ce[0]+r,ce[1]),2.2,70),dome,[]);
  var rim=EP(ce[0],ce[1]-4,r+6,12);LY(s,sol,rim,0);var fl=[];for(var a=0;a<=40;a++){var an=PI*a/40,p2=[ce[0]+Math.cos(an)*(r+6),ce[1]-4+Math.sin(an)*12];fl.push(p2);if(a%2)fl.push([p2[0],p2[1]+8],p2);}s.push(fl);
  var dish=[[ce[0]-r-6,ce[1]-4],[ce[0]-r-2,ce[1]+8]].concat(arc(ce[0],ce[1]+8,r+2,12,PI,0).reverse()).concat([[ce[0]+r+6,ce[1]-4]]);LY(s,sol,dish,0);
  // a slice on a side plate showing meringue, curd and crust; a lemon half; a cake server
  var sd=sgn(R),sl=[cx+sd*120,ty+34];
  var w=[[sl[0]-20,sl[1]],[sl[0]+22,sl[1]-4],[sl[0]+10,sl[1]-34],[sl[0]-12,sl[1]-36]];
  s.push([lerp(w[0],w[3],0.25),lerp(w[1],w[2],0.25)]);s.push([lerp(w[0],w[3],0.55),lerp(w[1],w[2],0.55)]);LY(s,sol,w,0);clipIn(s,hatch(w,1.5,0),[lerp(w[0],w[3],0.25),lerp(w[1],w[2],0.25),lerp(w[1],w[2],0.55),lerp(w[0],w[3],0.55)],[]);
  plateS(s,sol,sl[0],sl[1]+2,32);
  var lm=[cx-sd*118,ty+28];LY(s,sol,EP(lm[0],lm[1],15,10),0);s.push(EP(lm[0],lm[1],11,7));for(var q=0;q<8;q++){var a4=q*TAU/8;s.push([[lm[0],lm[1]],[lm[0]+Math.cos(a4)*10,lm[1]+Math.sin(a4)*6.5]]);}
  var sv=[[cx-sd*40,ty+40],[cx-sd*80,ty+44],[cx-sd*84,ty+50],[cx-sd*44,ty+46]];LY(s,sol,sv,1.2,0);
  wallT(s,R,ty,sol);return s;});

S('Battenberg cake',['Four Squares of Pink','Marzipan Jacket','Checkerboard Slice','Tea at Four','Apricot Glue'],function(R){
  var s=[],sol=[],ty=RR(R,124,130),cx=RR(R,140,160);
  // the cut end facing us: marzipan border round a 2x2 checkerboard, two squares shaded
  var sz=RR(R,26,30),ex=cx-RR(R,30,40),ey=ty-4;
  var sq=[[0,0],[1,0],[0,1],[1,1]];sq.forEach(function(q,i){var P=RP(ex-sz+q[0]*sz,ey-2*sz+q[1]*sz,ex+q[0]*sz,ey-sz+q[1]*sz);LY(s,sol,P,0);if((q[0]+q[1])%2===0)H(s,P,1.6,45);});
  var mz=RP(ex-sz-4,ey-2*sz-4,ex+sz+4,ey+4);LY(s,sol,mz,0);
  // the long marzipan loaf behind it in perspective with sugar sparkle, one slice fallen forward
  var d=RR(R,90,110),dy=-RR(R,24,30);var topF=[[ex-sz-4,ey-2*sz-4],[ex-sz-4+d,ey-2*sz-4+dy],[ex+sz+4+d,ey-2*sz-4+dy],[ex+sz+4,ey-2*sz-4]];LY(s,sol,topF,0);
  var sideF=[[ex+sz+4,ey-2*sz-4],[ex+sz+4+d,ey-2*sz-4+dy],[ex+sz+4+d,ey+4+dy],[ex+sz+4,ey+4]];LY(s,sol,sideF,0);clipIn(s,hatch(sideF,2,80),sideF,[]);
  var sp=[];for(var k=0;k<12;k++){var u=R(),v=R();var p=bil(topF,u,v);sp.push([p[0]-1,p[1]],[p[0]+1,p[1]],p);}s.push(sp);
  var fs=[ex-sz*2.6,ty+6];var fP=[[fs[0]-28,fs[1]],[fs[0]-20,fs[1]-12],[fs[0]+32,fs[1]-12],[fs[0]+24,fs[1]]];LY(s,sol,fP,0);s.push([[fs[0]-24,fs[1]-6],[fs[0]+28,fs[1]-6]],[[fs[0]+2,fs[1]-12],[fs[0]+2,fs[1]]]);clipIn(s,hatch(fP,1.6,45),[[fs[0]-24,fs[1]-6],[fs[0]-20,fs[1]-12],[fs[0]+2,fs[1]-12],[fs[0]+2,fs[1]-6]],[]);
  // board, knife and a teapot behind
  var kn=[[ex+sz+20,ty+14],[ex+sz+110,ty+4],[ex+sz+112,ty+8],[ex+sz+22,ty+18]];LY(s,sol,kn,0);LY(s,sol,RP(ex+sz+112,ty+2,ex+sz+150,ty+10),1.2,0);
  var bd=[[cx-120,ty+22],[cx-100,ty-6],[cx+140,ty-6],[cx+120,ty+22]];LY(s,sol,bd,0);s.push([[cx-120,ty+22],[cx-120,ty+28],[cx+120,ty+28],[cx+120,ty+22]]);clipIn(s,[rows(cx-120,cx+140,ty-4,ty+20,4)],bd,[]);
  var tp=[cx+RR(R,60,90),ty-40];LY(s,sol,EP(tp[0],tp[1]-30,5,3),0);var pot=EP(tp[0],tp[1],28,24);LY(s,sol,quad([tp[0]+26,tp[1]-4],[tp[0]+46,tp[1]-14],[tp[0]+52,tp[1]-30],8).concat(quad([tp[0]+52,tp[1]-28],[tp[0]+44,tp[1]-8],[tp[0]+24,tp[1]+4],8)),0);LY(s,sol,pot,0);clipIn(s,hatch(pot,2,60),pot,[EP(tp[0]-8,tp[1]-6,14,12)]);
  wallT(s,R,ty-6,sol);return s;});

S('Samosas in a basket',['Three Corners, Hot','Crisp Folds','Chutney on the Side','Street Stall Snack','Spiced and Fried'],function(R){
  var s=[],sol=[],ty=RR(R,122,128),cx=RR(R,140,160);
  // triangular pastries piled in a paper-lined basket, crimped seams and blistered skin
  var pile=[[cx-40,ty-8,0.1],[cx+30,ty-6,-0.2],[cx-8,ty-30,0.25],[cx+52,ty-28,0.6],[cx-58,ty-30,-0.5]];
  pile.sort(function(a,b){return b[1]-a[1];});
  pile.forEach(function(p){var w=RR(R,28,32),h=RR(R,30,34);var P=rot([[p[0]-w,p[1]+h*0.4],[p[0],p[1]-h*0.7],[p[0]+w,p[1]+h*0.4]],p[0],p[1],p[2]);var Pr=blob(P,4);LY(s,sol,Pr,0);
    var sm=rot(curve([[p[0]-w*0.15,p[1]+h*0.3],[p[0],p[1]-h*0.55]],4),p[0],p[1],p[2]);var cr=[];for(var i=0;i<sm.length;i++){cr.push(sm[i]);if(i%2)cr.push([sm[i][0]+2,sm[i][1]+1],sm[i]);}s.push(cr);
    var bl=[];for(var k=0;k<RI(R,5,8);k++){var q=[p[0]+RR(R,-w*0.5,w*0.5),p[1]+RR(R,-h*0.2,h*0.3)];if(pip(q,Pr))bl.push(poly(EP(q[0],q[1],1.4,1)));}A(s,bl);
    clipIn(s,hatch(RP(p[0],p[1]-h,p[0]+w,p[1]+h),1.8,60),Pr,[]);});
  // basket with paper lining, woven sides; chutney bowl with spoon; chilli and lime
  var paper=[[cx-90,ty+4],[cx-100,ty-24],[cx-78,ty-6],[cx+82,ty-8],[cx+102,ty-26],[cx+92,ty+4]];LY(s,sol,paper,0);
  var bk=[[cx-90,ty+4],[cx-76,ty+40],[cx+76,ty+40],[cx+90,ty+4]];LY(s,sol,bk,0);clipIn(s,[scallopRows(cx-92,cx+92,ty+8,ty+40,8,5)],bk,[]);
  var cb=[cx+sgn(R)*120,ty+30];LY(s,sol,EP(cb[0],cb[1]-12,20,6),0);H(s,EP(cb[0],cb[1]-12,15,4),1.1,0);LY(s,sol,[[cb[0]-20,cb[1]-12]].concat(arc(cb[0],cb[1]-12,20,14,PI,0).reverse()).concat([[cb[0]+20,cb[1]-12]]),0);
  s.push([[cb[0]+6,cb[1]-14],[cb[0]+24,cb[1]-36]]);LY(s,sol,EP(cb[0]+26,cb[1]-38,3,4),0);
  var ch=[cx-sgn(R)*120,ty+34];chili(s,sol,ch,-1.3,40,4,1.6);
  wallT(s,R,ty+34,sol);return s;});

S('Whirligig on a fence post',['Woodcutter in the Wind','Propeller and Saw','Breezy Labour','Spinning Folk Toy','Weather Worker'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,172,178),f=sgn(R),px=RR(R,135,165),pt=RR(R,108,114);
  // a little wooden figure sawing a log, driven by a crank from a four-blade propeller; tail vane behind
  var bar=[[px-f*56,pt-14],[px+f*44,pt-14]];LY(s,sol,RP(Math.min(bar[0][0],bar[1][0]),pt-18,Math.max(bar[0][0],bar[1][0]),pt-12),1.2,0);
  var hub=[px+f*50,pt-15];LY(s,sol,EP(hub[0],hub[1],3,3),0);for(var b=0;b<4;b++){var a=b*PI/2+RR(R,0,0.6);var bl=lens(hub,[hub[0]+Math.cos(a)*34*0.35,hub[1]+Math.sin(a)*34],RR(R,4,5));LY(s,sol,bl,0);clipIn(s,[zz(hub[0]-40,hub[0]+40,hub[1]-40,hub[1]+40,3)],bl);}
  var vane=[[px-f*56,pt-14],[px-f*80,pt-40],[px-f*86,pt-14],[px-f*80,pt-8]];LY(s,sol,vane,1.6,0);
  // figure: hat, head, body, arms to the saw, crank rod down to the shaft
  var fx=px-f*10,fy=pt-18;LY(s,sol,[[fx-6,fy-40],[fx,fy-48],[fx+6,fy-40]],1.2,0);LY(s,sol,EP(fx,fy-36,5,5),0);
  var bd=[[fx-6,fy-30],[fx+6,fy-30],[fx+5,fy-12],[fx-5,fy-12]];LY(s,sol,bd,1.4,90);[[fx-3,fy-12],[fx+3,fy-12]].forEach(function(l){s.push([l,[l[0],fy]]);});
  var saw=[[fx+f*10,fy-24],[fx+f*40,fy-18],[fx+f*40,fy-12],[fx+f*10,fy-18]];s.push([[fx+f*4,fy-26],[fx+f*12,fy-22]]);LY(s,sol,saw,0);var teeth=[];for(var t=0;t<8;t++){var x=fx+f*(12+t*3.6);teeth.push([x,fy-17+t*0.6],[x+f*1.8,fy-15+t*0.6]);}s.push(teeth);
  var log=[fx+f*28,fy-8];logH(s,sol,log[0]-12,log[1],5,24,2.5);LY(s,sol,RP(log[0]-14,fy-4,log[0]-10,fy),0);LY(s,sol,RP(log[0]+10,fy-4,log[0]+14,fy),0);
  s.push([[fx+f*2,fy-28],[fx+f*30,fy+0],[hub[0]-f*6,hub[1]]]);
  // the fence post, rails and a field behind
  var post=RP(px-5,pt-12,px+5,gy);LY(s,sol,post,1.4,90);LY(s,sol,[[px-6,pt-12],[px,pt-16],[px+6,pt-12]],0);
  [pt+10,pt+36].forEach(function(y){LY(s,sol,RP(4,y,296,y+5),0);});for(var x2=20;x2<296;x2+=60){if(Math.abs(x2-px)<30)continue;LY(s,sol,RP(x2-3,pt+4,x2+3,gy),1.4,90);}
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,5,R));hills(bg,R,gy-30,RR(R,16,26),4);treeR(bg,R,pick(R,[30,270]),gy-30,14,2.2);return fin2(s,R,bg,sol,gy-31);});

S('Clockwork mouse',['Wound and Let Go','Tin Whiskers','Key in the Side','Across the Floorboards','Little Motor Heart'],function(R){
  var s=[],sol=[],fy=RR(R,160,166),f=sgn(R),cx=RR(R,140,160),L=RR(R,56,62);
  // tin body with seam and rivets, round ears, wire whiskers, wind-up key on its side, coiled tail
  var nose=[cx+f*L,fy-14];LY(s,sol,EP(nose[0],nose[1],3,3),1,0);var wh=[];for(var w=-1;w<=1;w++){wh.push(nose,[nose[0]+f*18,nose[1]+w*7],nose);}s.push(wh);
  var ear=EP(cx+f*L*0.4,fy-40,9,10);LY(s,sol,EP(cx+f*L*0.4,fy-40,5,6),1,0);LY(s,sol,ear,0);
  eye(s,cx+f*L*0.62,fy-26,2.2);
  var key=[cx-f*L*0.1,fy-30];LY(s,sol,RP(key[0]-2,key[1]-14,key[0]+2,key[1]),0);[-1,1].forEach(function(d){LY(s,sol,EP(key[0]+d*9,key[1]-18,8,5),0);s.push(EP(key[0]+d*9,key[1]-18,3,2));});
  var body=[[cx+f*L,fy-14]].concat(cubic([cx+f*L,fy-14],[cx+f*L*0.5,fy-58],[cx-f*L*0.7,fy-52],[cx-f*L*0.9,fy-6],30).slice(1)).concat([[cx+f*L*0.6,fy-6]]);
  LY(s,sol,body,0);s.push(cubic([cx+f*L*0.8,fy-18],[cx+f*L*0.3,fy-50],[cx-f*L*0.5,fy-46],[cx-f*L*0.8,fy-8],20));
  var rv=[];for(var k=0;k<9;k++){var p=cubic([cx+f*L*0.8,fy-18],[cx+f*L*0.3,fy-50],[cx-f*L*0.5,fy-46],[cx-f*L*0.8,fy-8],8)[k];if(p)rv.push(poly(EP(p[0],p[1]+2,1,1)));}A(s,rv);
  clipIn(s,hatch(body,1.4,f*-30),body,[blob([[cx+f*L*0.3,fy-40],[cx,fy-46],[cx-f*L*0.4,fy-40],[cx-f*L*0.2,fy-30],[cx+f*L*0.2,fy-32]],3)]);
  [cx+f*L*0.4,cx-f*L*0.5].forEach(function(x){LY(s,sol,EP(x,fy-4,5,5),1,0);});
  limb(s,sol,[[cx-f*L*0.9,fy-8],[cx-f*L*1.3,fy-4],[cx-f*L*1.5,fy-20],[cx-f*L*1.3,fy-30],[cx-f*L*1.15,fy-20]],1.6,1,0,0);
  // floorboards, skirting board, a mouse hole in the wall
  var f2=[];floorS(f2,R,fy,RI(R,14,18));behind(s,f2,sol);var wl=[];var sk=fy-12;wl.push([[4,sk],[296,sk]],[[4,sk-4],[296,sk-4]]);var hx=pick(R,[RR(R,30,70),RR(R,230,270)]);var hole=archP(hx,sk-4,10,6);wl.push(hole);A(wl,hatch(poly(hole).slice(0,-1),1.2,0));
  wl.push(rows(4,296,8,sk-10,RR(R,5,6)));behind(s,wl,sol.concat([poly(hole).slice(0,-1)]));return s;});

S('Buttoned ottoman',['Deep-Buttoned Velvet','Feet Up by the Fire','Tufted and Plump','Parlour Footstool','Diamonds in Velvet'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),cx=RR(R,140,160),w=RR(R,72,80),h=RR(R,40,46),d=RR(R,24,30);
  // top in perspective with a diamond grid of buttons, puffy sides, piped edge, turned bun feet on casters
  var y0=fy-h-20,top=[[cx-w,y0],[cx-w+d,y0-d*0.6],[cx+w+d,y0-d*0.6],[cx+w,y0]];
  var bt=[];for(var i=0;i<4;i++)for(var j=0;j<3;j++){var u=(i+0.5+(j%2)*0.5)/4.5,v=(j+0.5)/3;var p=bil([top[0],top[3],top[2],top[1]],u,v);bt.push(p);}
  bt.forEach(function(p){s.push(circle(p[0],p[1],1.4));});
  var gl=[];for(var a=0;a<bt.length;a++)for(var b=a+1;b<bt.length;b++){var dd=Math.hypot(bt[a][0]-bt[b][0],bt[a][1]-bt[b][1]);if(dd<w*0.42&&Math.abs(bt[a][1]-bt[b][1])>1)gl.push([bt[a],bt[b]]);}A(s,gl);
  LY(s,sol,top,0);
  var front=[[cx-w,y0]].concat(quad([cx-w,y0],[cx-w-4,y0+h*0.5],[cx-w,y0+h],6).slice(1)).concat([[cx+w,y0+h]]).concat(quad([cx+w,y0+h],[cx+w+4,y0+h*0.5],[cx+w,y0],6).slice(1));
  var side=[[cx+w,y0],[cx+w+d,y0-d*0.6],[cx+w+d,y0+h-d*0.6],[cx+w,y0+h]];
  var pleats=[];for(var x=cx-w+12;x<cx+w;x+=RR(R,14,18))pleats.push(quad([x,y0+2],[x+3,y0+h*0.5],[x,y0+h-2],6));A(s,pleats);
  LY(s,sol,front,0);LY(s,sol,side,0);clipIn(s,hatch(side,1.6,80),side,[]);s.push([[cx-w,y0+3],[cx+w,y0+3]]);
  var skirt=RP(cx-w,y0+h,cx+w,y0+h+5);LY(s,sol,skirt,0);s.push(zz(cx-w,cx+w,y0+h,y0+h+5,3));
  [cx-w+8,cx+w-8,cx+w+d-6].forEach(function(x,i){var by=y0+h+5-(i===2?d*0.6:0);LY(s,sol,EP(x,by+5,5,5),1.2,0);LY(s,sol,EP(x,by+12,3,3),0);});
  // fireside: rug with fringe, the fender and a slipper
  var rug=[[cx-w-30,fy+8],[cx-w-10,fy-10],[cx+w+40,fy-10],[cx+w+20,fy+8]];LY(s,sol,rug,0);s.push(fringe(cx-w-30,cx+w+20,fy+8,4,3,R));clipIn(s,[zz(cx-w-30,cx+w+40,fy-10,fy+8,6)],rug,[]);
  var sl=[cx-w-20,fy-4];LY(s,sol,blob([[sl[0]-14,sl[1]+2],[sl[0]-12,sl[1]-6],[sl[0]+8,sl[1]-6],[sl[0]+14,sl[1]],[sl[0]+6,sl[1]+4]],4),1.4,30);
  room(s,R,fy,sol,'stripes');return s;});

S('Tallboy chest of drawers',['Chest on Chest','Bracket Feet and Brass','Linen Kept Tall','Walnut Grain','Seven Drawers High'],function(R){
  var s=[],sol=[],fy=RR(R,180,186),cx=RR(R,135,165),w=RR(R,40,46),top=RR(R,16,22);
  // cornice, two chests stacked: small top drawers, graduated long drawers below, bracket feet
  var cor=[[cx-w-6,top],[cx+w+6,top],[cx+w+3,top+6],[cx-w-3,top+6]];LY(s,sol,cor,1,0);s.push([[cx-w-2,top+9],[cx+w+2,top+9]]);
  var ys=[top+10];var hs=[18,20,22,0,22,25,28];hs.forEach(function(h){ys.push(ys[ys.length-1]+(h?h:6));});
  for(var i=0;i<hs.length;i++){var y0=ys[i],y1=ys[i+1]-2;if(!hs[i]){LY(s,sol,RP(cx-w-3,y0,cx+w+3,y1+2),1.2,0);continue;}
    if(i===0){drawerF(s,sol,cx-w+3,y0,cx-2,y1);drawerF(s,sol,cx+2,y0,cx+w-3,y1);}else drawerF(s,sol,cx-w+3,y0,cx+w-3,y1);}
  var bot=ys[ys.length-1];LY(s,sol,RP(cx-w-3,bot,cx+w+3,bot+5),1,0);
  [cx-w,cx+w].forEach(function(x,i){var d=i?-1:1;LY(s,sol,[[x,bot+5],[x,fy],[x+d*6,fy],[x+d*10,bot+12],[x+d*18,bot+5]],0);});
  var carc=RP(cx-w,top+6,cx+w,bot);LY(s,sol,carc,0);s.push([[cx-w+3,top+6],[cx-w+3,bot]],[[cx+w-3,top+6],[cx+w-3,bot]]);
  var sd=[[cx+w,top+6],[cx+w+14,top-2],[cx+w+14,bot-8],[cx+w,bot]];LY(s,sol,sd,0);clipIn(s,hatch(sd,1.6,90),sd,[]);LY(s,sol,[[cx+w+6,top],[cx+w+20,top-8],[cx+w+17,top-2],[cx+w+3,top+6]],0);
  // a framed picture, a candlestick on a side table, the room
  var pic=[cx-w-60,60];var fr=RP(pic[0]-22,pic[1]-18,pic[0]+22,pic[1]+18);LY(s,sol,RP(pic[0]-16,pic[1]-12,pic[0]+16,pic[1]+12),0);s.push(peaksMini(pic[0]-16,pic[1]+8,32));LY(s,sol,fr,1.2,0);
  var tb=[cx+w+60,fy-50];LY(s,sol,RP(tb[0]-2,tb[1]-30,tb[0]+2,tb[1]-4),0);LY(s,sol,lens([tb[0],tb[1]-30],[tb[0],tb[1]-38],1.6),0);LY(s,sol,EP(tb[0],tb[1]-4,6,2),0);
  LY(s,sol,RP(tb[0]-22,tb[1],tb[0]+22,tb[1]+4),1,0);[tb[0]-18,tb[0]+18].forEach(function(x){LY(s,sol,turned(x,tb[1]+4,fy,2.4),0);});
  room2(s,R,fy,sol);return s;});

S('Threshing machine in the yard',['Harvest Belt Running','Grain Out, Straw Back','Dust and Chaff','Sheaves to the Drum','The Thresher Comes'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,170,176),f=sgn(R),cx=RR(R,140,160),L=RR(R,74,82),H2=RR(R,46,52);
  // big wooden box on four iron wheels, feed table on top, shaker grilles, belt pulleys, straw shaker outlet, sacks
  var y0=gy-14-H2,box=RP(cx-L,y0,cx+L,gy-14);
  var pul=[[cx+f*(L-10),y0+14],[cx-f*(L-24),y0+20]];pul.forEach(function(p,i){LY(s,sol,EP(p[0],p[1],i?6:9,i?6:9),0);s.push(circle(p[0],p[1],2));});
  s.push([[pul[0][0],pul[0][1]-9],[pul[0][0]+f*80,pul[0][1]-30]],[[pul[0][0],pul[0][1]+9],[pul[0][0]+f*80,pul[0][1]-20]]);
  var pan=[];for(var k=0;k<4;k++){var x=cx-L+14+k*((2*L-28)/4);pan.push(RP(x,y0+26,x+(2*L-28)/4-6,y0+38));}pan.forEach(function(P){LY(s,sol,P,0);s.push(zz(P[0][0],P[1][0],P[0][1],P[2][1],2.5));});
  var feed=[[cx-L*0.4,y0],[cx-L*0.3,y0-12],[cx+L*0.3,y0-12],[cx+L*0.4,y0]];LY(s,sol,feed,0);s.push(zz(cx-L*0.3,cx+L*0.3,y0-12,y0,4));
  var sh=[[cx-f*L,y0+10],[cx-f*(L+40),y0-4],[cx-f*(L+44),y0+8],[cx-f*L,y0+22]];LY(s,sol,sh,1.6,0);
  for(var sk=0;sk<3;sk++){var sx=cx+f*(L-14-sk*20);var sack=blob([[sx-8,gy],[sx-9,gy-16],[sx-5,gy-22],[sx+5,gy-22],[sx+9,gy-16],[sx+8,gy]],4);LY(s,sol,sack,0);s.push([[sx-4,gy-19],[sx+4,gy-19]]);}
  LY(s,sol,box,0);clipIn(s,[rows(cx-L,cx+L,y0+3,gy-16,4)],box,pan);LY(s,sol,[[cx-L-4,y0],[cx-L,y0-6],[cx+L,y0-6],[cx+L+4,y0]],1.2,0);
  [cx-L+18,cx+L-18].forEach(function(x){spokeW(s,sol,x,gy-12,12,10);});
  // a straw stack, sheaves on a wagon, the barn and sky
  var stk=[cx-f*(L+70),gy];var stack=[[stk[0]-30,gy],[stk[0]-32,gy-30],[stk[0]-16,gy-56],[stk[0]+14,gy-56],[stk[0]+32,gy-30],[stk[0]+30,gy]];LY(s,sol,stack,0);clipIn(s,hatch(stack,2.2,60),stack,[]);
  var bn=[];var bx=pick(R,[RR(R,20,60),RR(R,240,280)]);bn.push(rect(bx-40,gy-60,bx+40,gy));bn.push([[bx-46,gy-60],[bx,gy-90],[bx+46,gy-60]]);A(bn,planks(bx-40,gy-60,bx+40,gy,8,true));bn.push(rect(bx-12,gy-30,bx+12,gy));
  gnd(bg,R,gy);A(bg,bn);hills(bg,R,gy-30,RR(R,16,24),4);return fin2(s,R,bg,sol,gy-31);});

MASTER={name:'Open sewing box',titles:['Spools and Buttons','Everything in Its Tray','Grandmother\'s Box','Pins, Thread, Thimble','Mending Day'],build:function(R){
  var s=[],sol=[],f=sgn(R);
  function X(x){return f>0?x:300-x;}function XP(P){return P.map(function(p){return [X(p[0]),p[1]];});}
  // compartments of the tray (unmirrored layout), dividers drawn as thick wooden walls
  var c1=RR(R,96,104),c2=RR(R,194,202),r1=RR(R,94,104),r2=RR(R,96,106),T=14,B=186,Lx=14,Rx=286;
  var comps={lt:[Lx,T,c1-4,r1-4],lb:[Lx,r1+4,c1-4,B],ct:[c1+4,T,c2-4,B],rt:[c2+4,T,Rx,r2-4],rb:[c2+4,r2+4,Rx,B]};
  // ---- left top: three spools of thread seen end-on, thread wound in a spiral, a needle threaded ----
  var lt=comps.lt,sp=[[lt[0]+22,lt[1]+22,RR(R,15,17)],[lt[2]-20,lt[1]+26,RR(R,13,15)],[lt[0]+38,lt[3]-20,RR(R,14,16)]];
  sp.forEach(function(q,i){var c=XP([[q[0],q[1]]])[0];var fl=EP(c[0],c[1],q[2],q[2]);LY(s,sol,EP(c[0],c[1],2.6,2.6),1,0);s.push(spiral(c[0],c[1],4,q[2]-3,RI(R,5,7),R()*6));LY(s,sol,fl,0);});
  var nd=XP([[sp[0][0]+10,sp[0][1]+14],[sp[1][0]-6,lt[3]-6]]);LY(s,sol,lens(nd[0],nd[1],0.9),0);s.push(curve([nd[1],[nd[1][0]+RR(R,-10,10),nd[1][1]-14],XP([[sp[1][0],sp[1][1]+sp[1][2]]])[0]],6));
  // ---- left bottom: a scatter of buttons with two or four holes ----
  var lb=comps.lb,bt=[];var tries=0;while(bt.length<RI(R,7,9)&&tries<200){tries++;var r=RR(R,5,10),x=RR(R,lb[0]+r+3,lb[2]-r-3),y=RR(R,lb[1]+r+3,lb[3]-r-3);if(bt.some(function(b){return Math.hypot(b[0]-x,b[1]-y)<b[2]+r+2;}))continue;bt.push([x,y,r]);}
  bt.forEach(function(b,i){var c=XP([[b[0],b[1]]])[0],P=EP(c[0],c[1],b[2],b[2]);var h=i%2?4:2,hs=[];for(var k=0;k<h;k++){var a=k*TAU/h+0.6,d=b[2]*0.3;hs.push(EP(c[0]+Math.cos(a)*d,c[1]+Math.sin(a)*d,0.9,0.9));}
    hs.forEach(function(H2){LY(s,sol,H2,0);});if(b[2]>7)s.push(circle(c[0],c[1],b[2]*0.72));LY(s,sol,P,0);if(i%3===0)clipIn(s,hatch(P,1.3,40),P,hs.concat(b[2]>7?[]:[]));});
  // ---- centre: big dressmaking shears across the tray, tape measure coiled, a needle card ----
  var ct=comps.ct,cx=(ct[0]+ct[2])/2;
  var piv=[cx,RR(R,78,88)],ang=RR(R,-0.25,0.25);function Q(P){return XP(rot(P,piv[0],piv[1],ang+PI/2));}
  var bl1=[[piv[0]-2,piv[1]-3],[piv[0]+62,piv[1]-1],[piv[0]+60,piv[1]+3],[piv[0]-2,piv[1]+4]],bl2=[[piv[0]-2,piv[1]+1],[piv[0]+58,piv[1]+6],[piv[0]+54,piv[1]+9],[piv[0]-2,piv[1]+8]];
  LY(s,sol,Q(EP(piv[0],piv[1]+2,2.4,2.4)),0);LY(s,sol,Q(bl1),0);LY(s,sol,Q(bl2),1.1,0);
  var lp1=EP(piv[0]-24,piv[1]-8,12,8),lp2=EP(piv[0]-30,piv[1]+12,14,9);[lp1,lp2].forEach(function(P,i){var inner=EP(P.reduce(function(a,p){return a+p[0];},0)/P.length,P.reduce(function(a,p){return a+p[1];},0)/P.length,i?9:7,i?5:4);
    LY(s,sol,Q(P),0);s.push(Q(poly(inner)));clipIn(s,[Q(zz(piv[0]-50,piv[0]-10,piv[1]-20,piv[1]+24,2.2))],Q(P),[Q(inner)]);});
  LY(s,sol,Q([[piv[0]-12,piv[1]-4],[piv[0]-2,piv[1]-3],[piv[0]-2,piv[1]+8],[piv[0]-14,piv[1]+8]]),0);
  var tm=XP([[cx+RR(R,-6,6),B-RR(R,32,36)]])[0],tr=RR(R,24,27);var case_=EP(tm[0],tm[1],tr,tr);LY(s,sol,EP(tm[0],tm[1],4,4),1,0);s.push(spiral(tm[0],tm[1],6,tr-3,RI(R,6,8),0));LY(s,sol,case_,0);
  var tail=[[tm[0]+tr*0.3,tm[1]-tr],[tm[0]+RR(R,10,30),ct[1]+120],[cx+RR(R,-30,30),ct[1]+70]];tail=XP(tail.map(function(p){return [f>0?p[0]:300-p[0],p[1]];}));
  var tt=tube(curve(tail,8),function(){return 3.4;});LY(s,sol,tt.P,0);clipIn(s,[comb(ct[0],ct[2],0,0,4).length?zz(ct[0],ct[2],ct[1],B,3.2):[]],tt.P);
  var card=XP([[ct[0]+6,ct[1]+8],[ct[0]+40,ct[1]+8],[ct[0]+40,ct[1]+40],[ct[0]+6,ct[1]+40]]);LY(s,sol,card,0);for(var n2=0;n2<5;n2++){var yy=ct[1]+12+n2*6;s.push(XP([[ct[0]+10,yy],[ct[0]+36,yy]]));}
  // ---- right top: tomato pincushion with segments, pins with round heads, the little strawberry emery ----
  var rt=comps.rt,pc=XP([[(rt[0]+rt[2])/2,(rt[1]+rt[3])/2+6]])[0],pr=RR(R,30,34);
  var pins=[];for(var p=0;p<RI(R,6,8);p++){var a=-PI/2+(p-3.5)*0.32,b=[pc[0]+Math.cos(a)*pr*0.5,pc[1]+Math.sin(a)*pr*0.5],e=[b[0]+Math.cos(a)*RR(R,10,16),b[1]+Math.sin(a)*RR(R,10,16)];pins.push([b,e]);}
  pins.forEach(function(q){LY(s,sol,EP(q[1][0],q[1][1],2.2,2.2),0.8,0);s.push(q);});
  var st=XP([[(rt[0]+rt[2])/2-4,rt[1]+12]])[0];var stem=leafStar(pc[0],pc[1]-pr*0.15,9,0);LY(s,sol,stem,0);
  var cush=EP(pc[0],pc[1],pr,pr*0.82);LY(s,sol,cush,0);for(var sg=0;sg<6;sg++){var a2=sg*PI/6;s.push(quad([pc[0]+Math.cos(a2)*pr,pc[1]+Math.sin(a2)*pr*0.82],[pc[0]+Math.cos(a2)*pr*0.2,pc[1]+Math.sin(a2)*pr*0.16],[pc[0]-Math.cos(a2)*pr,pc[1]-Math.sin(a2)*pr*0.82],10));}
  shadeE(s,pc[0],pc[1],pr,pr*0.82,1.8,f*60,f,0.45);
  var sbp=XP([[rt[2]-14,rt[3]-14]])[0];var sb=[[sbp[0],sbp[1]+9],[sbp[0]-7,sbp[1]-2],[sbp[0],sbp[1]-7],[sbp[0]+7,sbp[1]-2]];LY(s,sol,blob(sb,4),0);s.push([[sbp[0],sbp[1]-7],[pc[0]+f*pr*0.7,pc[1]+pr*0.5]]);
  // ---- right bottom: thimble, skein of wool, safety pins, a cotton reel on its side ----
  var rb=comps.rb,th=XP([[rb[0]+22,rb[1]+24]])[0];var thP=[[th[0]-9,th[1]+12],[th[0]-8,th[1]-4]].concat(arc(th[0],th[1]-4,8,8,PI,TAU).slice(1)).concat([[th[0]+9,th[1]+12]]);
  LY(s,sol,EP(th[0],th[1]+12,9,3),0);LY(s,sol,thP,0);clipIn(s,[zz(th[0]-9,th[0]+9,th[1]-12,th[1]+12,2.4),rows(th[0]-9,th[0]+9,th[1]-8,th[1]+10,3)],thP);
  var sk=XP([[rb[0]+54,rb[3]-26]])[0];var skP=EP(sk[0],sk[1],26,13);LY(s,sol,skP,0);var wl=[];for(var k3=-4;k3<=4;k3++)wl.push(quad([sk[0]-24,sk[1]+k3*1.2],[sk[0],sk[1]+k3*3.2],[sk[0]+24,sk[1]+k3*1.2],10));clipIn(s,[serp(wl)],skP);LY(s,sol,EP(sk[0]+f*-14,sk[1],4,13),0);
  var sfp=XP([[rb[2]-20,rb[1]+16]])[0];[0,8].forEach(function(o){var P=[[sfp[0]-12,sfp[1]+o]].concat(arc(sfp[0]+10,sfp[1]+o+2,3,3,-PI/2,PI/2)).concat([[sfp[0]-12,sfp[1]+o+4]]);s.push(P);LY(s,sol,RP(sfp[0]-16,sfp[1]+o-1,sfp[0]-10,sfp[1]+o+5),0);});
  // ---- tray floors lined with cloth (fine rows), the dividers, the box rim with grain, the lid hinge edge ----
  for(var key in comps){var c=comps[key],P2=XP(RP(c[0],c[1],c[2],c[3]));behind(s,[rows(Math.min(P2[0][0],P2[1][0]),Math.max(P2[0][0],P2[1][0]),c[1]+3,c[3]-1,RR(R,6.8,7.6))],sol);sol.push(P2);s.push(poly(P2));}
  var dv=[XP(RP(c1-4,T,c1+4,B)),XP(RP(c2-4,T,c2+4,B)),XP(RP(Lx,r1-4,c1-4,r1+4)),XP(RP(c2+4,r2-4,Rx,r2+4))];dv.forEach(function(P){LY(s,sol,P,0);s.push(zz(Math.min(P[0][0],P[1][0]),Math.max(P[0][0],P[1][0]),P[0][1],P[2][1],P[2][1]-P[0][1]>20?40:6).slice(0,0));});
  clipIn(s,hatch(dv[0].concat(dv[1].map(function(p){return p;})).slice(0,4),1.6,90),dv[0],[]);clipIn(s,hatch(dv[1],1.6,90),dv[1],[]);
  var rim=[[4,4],[296,4],[296,196],[4,196]],inner=RP(Lx,T,Rx,B);s.push(poly(rim));
  var gr=[];for(var y=6;y<T;y+=2.6)gr.push([[4,y],[296,y]]);for(var y2=B+2;y2<196;y2+=2.6)gr.push([[4,y2],[296,y2]]);for(var x2=6;x2<Lx;x2+=2.6)gr.push([[x2,T],[x2,B]]);for(var x3=Rx+2;x3<296;x3+=2.6)gr.push([[x3,T],[x3,B]]);
  var gT=[],gB=[],gL=[],gR=[];gr.forEach(function(g){if(g[0][1]===g[1][1]){if(g[0][1]<100)gT.push(g);else gB.push(g);}else{if(g[0][0]<100)gL.push(g);else gR.push(g);}});[gT,gB,gL,gR].forEach(function(G){if(G.length)s.push(serp(G));});
  [[4,4],[296,4],[296,196],[4,196]].forEach(function(p,i){var q=[[Lx,T],[Rx,T],[Rx,B],[Lx,B]][i];s.push([p,q]);});
  return s;}};

var NOTES26="Batch 26 (Dec 6). Review of Dec 4-5 plays: strongest were the glassblower's studio Super Sketch (dense, legible for all 20 minutes), steam roller, roll-top desk, watermill, lock-keeper's cottage, conga drums, monarch on milkweed, bascule bridge and tollbooth. Saltworks from above was clean but read more like a map than a place. Weak: sheep shears (fleece a blob of dots), pine cone (floating scales), coelacanth and leafy sea dragon (fins like flowers), jaguar and starling (stiff cartoon faces), brittle star muddled. Connectors spoiled water lilies and fish and chips. Lessons kept: one line, extras touching; behind()/clipIn(); LY front to back; attach leaves to branches; small objects need size and a setting; long slanted hatch, not many short strokes; overlapping hatched limbs fragment into hundreds of strokes and stall the planner (hatch one, outline the rest); stuck tools need the blade and handle joined. Daily Super Sketch: Open sewing box, a close-up filling the screen with no horizon (type 2); previous two were Saltworks from above (type 3) and Glassblower's studio (type 1).";
return {number:26,startedOn:"2026-12-06",notes:NOTES26,master:MASTER||undefined,subjects:SUBJ};
})();
