// Endless Etch — batch 38. 48 subjects for 2026-12-18 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

// ---- batch 38 chunk A: kitchen, table and fireside ----
S('Hot chocolate with marshmallows',['Cocoa After Sledging','Four Pink, Two White','Steam on a Cold Day','Melting at the Edges','Mug Between Mittens'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,152,158),x=150+f*RR(R,-26,-6),w=RR(R,40,44),h=RR(R,72,78),top=ty-h;
  var spx=x-f*w*0.5,spoon=tube([[spx,top+6],[spx-f*14,top-26]],function(){return 1.8;}).P;
  lumps(s,sol,R,x-w*0.82,x+w*0.82,top+3,RI(R,4,5),RR(R,6,7.5),RR(R,1.4,1.8));
  LY(s,sol,spoon,0);LY(s,sol,EP(spx-f*15,top-29,3.6,5),1.2,0);
  for(var i=0;i<3;i++)LS(s,sol,steam(x-14+i*14+RR(R,-2,2),top-4,RR(R,26,38),R()*6));
  var cr=EP(x,top,w*0.88,w*0.2);clipIn(s,[waterS(R,x-w,x+w,top-6,top+6,2.2,0.6)],cr,sol.slice());
  var B=[[x-w,top],[x+w,top],[x+w*0.9,ty],[x-w*0.9,ty]],hd=arc(x+f*w*1.02,ty-h*0.5,w*0.48,h*0.3,-PI/2,PI/2).map(function(p){return [f>0?p[0]:2*x-p[0],p[1]];});
  LY(s,sol,EP(x,top,w,w*0.25),0);
  clipIn(s,[rows(x-w,x+w,ty-h*0.66,ty-h*0.46,1.7),rows(x-w,x+w,ty-h*0.36,ty-h*0.3,1.5)],B,sol.slice());shX(s,sol,B,x+f*w*0.45,x+f*w,1.5,f*75);clipIn(s,[rows(x-w,x+w,ty-h*0.22,ty-3,2.4)],B,sol.slice());
  LY(s,sol,B,0);LS(s,sol,hd);LS(s,sol,arc(x+f*w*1.02,ty-h*0.5,w*0.3,h*0.18,-PI/2,PI/2).map(function(p){return [f>0?p[0]:2*x-p[0],p[1]];}));
  plateS(s,sol,x,ty,w*1.55);
  var bx=x+f*RR(R,82,96),bk=EP(bx,ty-3,20,6);clipIn(s,[hatch(bk,1.6,f*30)],bk,sol.slice());LY(s,sol,bk,0);LY(s,sol,EP(bx,ty-9,18,5),0);
  var m2=EP(bx-f*4,ty-16,6,4.4);LY(s,sol,m2,0);LY(s,sol,EP(bx+f*8,ty-14,5.5,4),0);
  return wallT(s,R,ty,sol);});

S('Lattice-top cherry pie',['Woven Crust, Bubbling','Cooling on the Sill','Sour Cherries, Sugar','Six Strips Each Way','Juice Through the Gaps'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,180,186),cx=150+f*RR(R,-12,8),cy=ty-RR(R,44,50),rx=RR(R,92,100),ry=RR(R,30,34),dep=RR(R,13,16);
  var srv=[[cx+f*rx*0.3,cy+ry*0.2],[cx+f*(rx+58),cy+ry+16],[cx+f*(rx+62),cy+ry+10],[cx+f*rx*0.42,cy+ry*0.05]];LY(s,sol,srv,1.3,f*30);
  for(var c=0;c<2;c++){var chx=cx-f*(rx*0.6-c*16),chy=ty-6-c*2,ch=EP(chx,chy,6,5.6);LS(s,sol,quad([chx,chy-5],[chx+4,chy-16],[chx+12-c*20,chy-22],10));clipIn(s,[hatch(ch,1.2,40)],ch,sol.slice());LY(s,sol,ch,0);}
  var inner=EP(cx,cy,rx*0.86,ry*0.8),strips=[],sw=RR(R,5,6),sp=RR(R,16,19),a1=RR(R,28,40)*PI/180;
  [a1,PI-a1].forEach(function(a){var d=[Math.cos(a),Math.sin(a)*ry/rx*1.4],L=Math.hypot(d[0],d[1]);d=[d[0]/L,d[1]/L];var n=[-d[1],d[0]];
    for(var o=-rx;o<=rx;o+=sp){var p0=[cx+n[0]*o-d[0]*rx*1.3,cy+n[1]*o-d[1]*rx*1.3],p1=[cx+n[0]*o+d[0]*rx*1.3,cy+n[1]*o+d[1]*rx*1.3];
      strips.push([p0,p1,[p1[0]+n[0]*sw,p1[1]+n[1]*sw],[p0[0]+n[0]*sw,p0[1]+n[1]*sw]]);}});
  clipIn(s,[hatch(inner,1.3,0)],inner,strips.concat(sol.slice()));clipIn(s,strips.map(poly),inner,sol.slice());
  var rim=scallop(cx,cy,rx*0.97,ry*0.95,RI(R,26,32),0.05);LY(s,sol,inner,0);LY(s,sol,rim,0);
  var side=[[cx-rx,cy]].concat(arc(cx,cy+dep,rx*0.94,ry*0.94,PI,0).reverse()).concat([[cx+rx,cy]]);side=[[cx-rx,cy],[cx-rx*0.94,cy+dep]].concat(arc(cx,cy+dep,rx*0.94,ry*0.94,PI,0).reverse().slice(1));
  var sideP=[[cx-rx,cy]].concat(arc(cx,cy+dep,rx*0.94,ry*0.94,PI,0).reverse()).concat([[cx+rx,cy]]).concat(arc(cx,cy,rx,ry,0,PI).slice(1,-1));
  clipIn(s,[flutes(cx-rx,cx+rx,cy,cy+dep+ry,5)],sideP,sol.slice());LY(s,sol,sideP,0);
  var tw=f>0?RP(4,cy+ry*0.5,cx-rx*0.6,ty):RP(cx+rx*0.6,cy+ry*0.5,296,ty);
  return wallT(s,R,ty,sol);});

S('Raised pork pie on a board',['Picnic at the Point-to-Point','Hot-Water Crust','Cut Into Wedges','Jelly and Pepper','The Ploughman Waits'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,170,176),bx=150+f*RR(R,-4,10),by=ty-4;
  var wx=bx+f*RR(R,58,66),wy=by-6,wd=[[wx,wy-30],[wx+f*34,wy-8],[wx+f*30,wy+2],[wx-f*6,wy-18]];
  var cs=[[wx-f*2,wy-25],[wx+f*28,wy-6],[wx+f*28,wy-1]];var fill=[[wx+f*3,wy-24],[wx+f*27,wy-8],[wx+f*24,wy-2],[wx-f*1,wy-16]];
  
  var px=bx-f*RR(R,14,22),pr=RR(R,38,42),ph=RR(R,40,46),pt=by-ph;
  var crimp=scallop(px,pt,pr*0.95,pr*0.28,RI(R,22,28),0.08);LY(s,sol,EP(px,pt,pr*0.18,pr*0.06),0);
  var top=EP(px,pt,pr*0.82,pr*0.22);clipIn(s,[hatch(top,2.2,f*20)],top,sol.slice());LY(s,sol,top,0);LY(s,sol,crimp,0);
  var body=[[px-pr,pt],[px-pr,by]].concat(arc(px,by,pr,pr*0.28,PI,0)).concat([[px+pr,pt]]);
  clipIn(s,[waterS(R,px-pr,px+pr,pt+6,by+8,4.2,0.8)],body,sol.slice());shX(s,sol,body,px+f*pr*0.4,px+f*pr,1.5,f*80);LY(s,sol,body,0);
  var jx=bx-f*RR(R,82,92),jw=RR(R,15,17),jh=RR(R,40,46),J=jarS(s,sol,jx,ty-2,jw,jh,1.3);
  var gh=[];for(var i=0;i<4;i++){var gx=jx-jw*0.5+i*jw*0.33;gh.push(EP(gx,ty-12-(i%2)*14,4,7));}gh.forEach(function(g){s.push(poly(g));});
  var kn=[[bx+f*10,by+7],[bx+f*72,by+10],[bx+f*72,by+13],[bx+f*10,by+11]],kh=[[bx-f*20,by+6],[bx+f*10,by+7],[bx+f*10,by+11],[bx-f*20,by+11]];LY(s,sol,kh,1.2,0);LY(s,sol,kn,0);
  var bd=rrect(bx-96,by-2,bx+96,by+12,5);LY(s,sol,bd,0);clipIn(s,[waterS(R,bx-96,bx+96,by+2,by+10,3,0.4)],bd,sol.slice());
  return wallT(s,R,ty,sol);});

S('Bowl of clementines',['December Fruit Bowl','Easy Peelers','Leaves Still On','One Half Undressed','Orange in Winter'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,164,170),cx=150+f*RR(R,-14,6),bw=RR(R,70,78),rim=ty-RR(R,40,46);
  var px=cx+f*RR(R,96,106),py=ty-12,pr=14;
  var segs=[];for(var k=0;k<6;k++){var a=-PI+k*PI/5.5;segs.push(arc(px,py+4,pr*1.05,pr*0.9,a,a+PI/5.5));}
  var peel=[];for(var j=0;j<3;j++){var a0=RR(R,0,PI),cxp=px+f*(pr+8)+Math.cos(a0)*6;peel.push(cubic([cxp,ty],[cxp+f*8,ty-10],[cxp+f*16,ty-4],[cxp+f*22,ty-1],14));}
  peel.forEach(function(p){LS(s,sol,p);});var pp=EP(px,py,pr,pr*0.85);clipIn(s,[fan([px,py+pr*0.9],arc(px,py,pr,pr*0.85,PI,TAU),5)],pp,sol.slice());LY(s,sol,pp,0);
  var fruits=[],n=RI(R,6,7),rr=RR(R,17,19);
  for(var i=0;i<n;i++){var row=i<4?0:i<6?1:2,ii=row===0?i:row===1?i-4:0,cntr=row===0?4:row===1?2:1;fruits.push([cx+(ii-(cntr-1)/2)*rr*1.9+RR(R,-2,2),rim-rr*0.35-row*rr*1.35,rr*RR(R,0.92,1.06)]);}
  fruits.reverse().sort(function(a,b){return b[1]-a[1];});
  var lv=fruits[fruits.length-1];lf(s,sol,[lv[0]+2,lv[1]-lv[2]*0.8],[lv[0]+f*30,lv[1]-lv[2]-16],7,1.6,f*30);lf(s,sol,[lv[0]+2,lv[1]-lv[2]*0.8],[lv[0]-f*18,lv[1]-lv[2]-22],6,0);
  var bowl=[[cx-bw,rim]].concat(cubic([cx-bw,rim],[cx-bw*0.9,ty-6],[cx-bw*0.4,ty-4],[cx,ty-4],14).slice(1)).concat(cubic([cx,ty-4],[cx+bw*0.4,ty-4],[cx+bw*0.9,ty-6],[cx+bw,rim],14).slice(1));
  var front=fruits.filter(function(q){return q[1]>rim-rr*0.6;}),back=fruits.filter(function(q){return q[1]<=rim-rr*0.6;});
  clipIn(s,[hatch(bowl,RR(R,2.2,2.6),f*-25)],bowl,sol.slice());LY(s,sol,bowl,0);LY(s,sol,EP(cx,rim,bw,8),0);
  front.forEach(function(q){fr38(s,sol,q[0],q[1],q[2],1.4,f);});back.forEach(function(q){fr38(s,sol,q[0],q[1],q[2],1.4,f);});
  LY(s,sol,RP(cx-22,ty-4,cx+22,ty),0);
  return wallT(s,R,ty,sol);});

S('Candy canes in a jar',['Peppermint Stripes','Hooked on the Rim','Sweet Shop Window','Red and White, Mostly','Two Fell Out'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,168,174),jx=150+f*RR(R,-20,0),jw=RR(R,34,38),jh=RR(R,76,84),jt=ty-jh;
  function cane(b,top,dir,w,lay){var sp=lay?[b,lerp(b,top,0.7),[top[0]+dir*2,top[1]-w*2.2],[top[0]+dir*w*3.2,top[1]-w*2.6],[top[0]+dir*w*4.6,top[1]-w*0.6]]
      :[b,[top[0],top[1]+12],[top[0]+dir*1,top[1]-w*1.2],[top[0]+dir*w*2.4,top[1]-w*2.8],[top[0]+dir*w*4.4,top[1]-w*1.8],[top[0]+dir*w*4.8,top[1]+w*0.6]];
    var P=tube(curve(sp,6),function(){return w;}).P;clipIn(s,[hatch(P,RR(R,3.4,4),45)],P,sol.slice());LY(s,sol,P,0);return P;}
  cane([jx+f*jw*1.3,ty-4],[jx+f*(jw*1.3+60),ty-12],f,4,true);cane([jx-f*jw*1.4,ty-3],[jx-f*(jw*1.4+54),ty-7],-f,3.6,true);
  var outline=[[jx-jw,jt+6],[jx-jw,ty-4],[jx-jw+4,ty],[jx+jw-4,ty],[jx+jw,ty-4],[jx+jw,jt+6]];s.push(outline);s.push(EP(jx,jt+4,jw+3,5).concat([[jx+jw+3,jt+4]]));
  s.push([[jx-jw*0.7,jt+14],[jx-jw*0.7,ty-10]]);s.push([[jx-jw*0.55,jt+18],[jx-jw*0.55,ty-26]]);
  var n=RI(R,5,7);for(var i=0;i<n;i++){var t=(i+0.5)/n,x=jx-jw*0.75+jw*1.5*t,top=[x+RR(R,-6,6),jt-RR(R,14,44)],dir=(i%2?1:-1)*(R()<0.8?1:-1);cane([x,ty-4],top,dir,RR(R,3.4,4.2),false);}
  var lid=EP(jx+f*(jw+30),ty-60,16,5);var lidS=[[jx+f*(jw+14),ty],[jx+f*(jw+14),ty-6]];
  return wallT(s,R,ty,sol);});

S('Stocking hung on the mantel',['Hung by the Chimney','Heel Already Bulging','Ribbed Cuff, Long Toe','Waiting for Morning','Two Hooks, One Name'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,184,188),my=RR(R,62,68),ml=RR(R,34,46),mr=300-RR(R,34,46);
  function stock(x,top,L,w,dir){var cuff=RP(x-w-2,top,x+w+2,top+16);var leg=[[x-w,top+16],[x-w,top+16+L]].concat(cubic([x-w,top+16+L],[x-w,top+30+L],[x+dir*w*2,top+34+L],[x+dir*w*3.2,top+26+L],12).slice(1))
      .concat(cubic([x+dir*w*3.2,top+26+L],[x+dir*w*3.8,top+18+L],[x+dir*w*2.4,top+10+L],[x+w,top+14+L],10).slice(1)).concat([[x+w,top+16]]);if(dir<0)leg=leg.map(function(p){return p;});
    LS(s,sol,[[x,top],[x,top-6]]);clipIn(s,[comb(x-w-2,x+w+2,top+16,16,3.2)],cuff,sol.slice());LY(s,sol,cuff,0);
    var bands=[],yy=top+22;while(yy<top+L+10){bands.push(RP(x-w*4,yy,x+w*4,yy+7));yy+=14;}
    bands.forEach(function(b){clipIn(s,[hatch(b,1.8,0)],leg,sol.slice());});var heel=EP(x-dir*w*0.6,top+16+L,w*0.7,w*0.6);LY(s,sol,leg,0);return leg;}
  stock(150+f*RR(R,-28,-16),my+6,RR(R,56,62),RR(R,13,14),f);stock(150+f*RR(R,30,44),my+6,RR(R,42,48),RR(R,11,12),f);
  for(var h=0;h<RI(R,3,4);h++)hollyS(s,sol,R,[ml+30+h*RR(R,52,66),my-3],-PI/2+RR(R,-0.5,0.5),RR(R,12,15));
  var shelf=RP(ml-8,my-4,mr+8,my+6);LY(s,sol,shelf,1.4,0);
  var lp=RP(ml,my+6,ml+16,fy),rp=RP(mr-16,my+6,mr,fy);LY(s,sol,lp,0);LY(s,sol,rp,0);clipIn(s,[rows(ml+2,ml+14,my+12,fy-4,6)],lp);clipIn(s,[rows(mr-14,mr-2,my+12,fy-4,6)],rp);
  var op=[[ml+30,fy],[ml+30,my+50]].concat(arc(150,my+50,150-ml-30,26,PI,TAU).slice(1)).concat([[mr-30,fy]]);
  var lgX=150+f*RR(R,-20,10);logH(s,sol,lgX-36,fy-12,10,60,3.6);LS(s,sol,zz(lgX-30,lgX+30,fy-46,fy-24,5).map(function(p,i){return [p[0],p[1]+(i%4<2?0:RR(R,0,8))];}));
  var o=sol.slice();clipIn(s,[hatch(op,3.4,0)],op,sol.slice().concat([RP(lgX-34,fy-50,lgX+34,fy)]));LY(s,sol,op,0);
  var fire=RP(ml-8,my+6,mr+8,fy);LY(s,sol,fire,0);
  return room2(s,R,fy,sol);});

S('Box of glass baubles',['Wrapped in Tissue','Twelve, One Cracked','From the Loft Again','Silvered Glass','Hooks Tangled'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,182,186),bx0=RR(R,48,58),bx1=300-RR(R,56,70),fy=ty-6,by=RR(R,92,100),sk=RR(R,22,28);
  var lB=[bx0,fy],rB=[bx1,fy],lT=[bx0+sk,by],rT=[bx1-sk,by];
  var lx=bx1-sk*0.3+f*0,oB=[150+f*120,fy-16],oc=EP(oB[0],oB[1],13,13);
  var cols=4,rws=3,pts=[];for(var r=0;r<rws;r++)for(var c=0;c<cols;c++){var u=(c+0.5)/cols,v=(r+0.5)/rws,L=lerp(lT,lB,v),Rr=lerp(rT,rB,v),p=lerp(L,Rr,u);pts.push([p[0],p[1],(8+v*6)]);}
  var skip=RI(R,0,11);pts.sort(function(a,b){return b[1]-a[1];});
  pts.forEach(function(p,i){if(i===skip){s.push(arc(p[0],p[1],p[2],p[2]*0.5,0,PI));return;}var P=EP(p[0],p[1]-p[2]*0.3,p[2],p[2]);var k=(i*7+RI(R,0,2))%3;
    LY(s,sol,RP(p[0]-2.6,p[1]-p[2]*1.4,p[0]+2.6,p[1]-p[2]*1.15),0);
    if(k===0)clipIn(s,[hatch(RP(p[0]-p[2],p[1]-p[2]*0.6,p[0]+p[2],p[1]),1.3,0)],P,sol.slice());else if(k===1)clipIn(s,[hatch(P,2.2,45)],P,sol.slice());else s.push(spiral(p[0],p[1]-p[2]*0.3,1,p[2]*0.75,2.2));
    LY(s,sol,P,0);});
  var grid=[];for(var c=1;c<cols;c++)grid.push([lerp(lT,rT,c/cols),lerp(lB,rB,c/cols)]);for(var r=1;r<rws;r++)grid.push([lerp(lT,lB,r/rws),lerp(rT,rB,r/rws)]);behind(s,grid,sol.slice());
  var inside=[lT,rT,rB,lB];clipIn(s,[hatch(inside,3.2,f*30)],inside,sol.slice());LY(s,sol,inside,0);
  var front=[lB,rB,[rB[0],ty],[lB[0],ty]];LY(s,sol,front,1.6,90);
  var lid=[[lT[0]+6,by],[lT[0]+30,by-46],[rT[0]-30,by-46],[rT[0]-6,by]];LY(s,sol,lid,0);clipIn(s,[rows(lid[1][0],lid[2][0],by-40,by-4,6)],lid,sol.slice());
  return wallT(s,R,ty,sol);});

S('Punch bowl and ladle',['Cut Glass, Party Night','Orange Slices Afloat','Who Made This Punch','Ladle Hooked on the Rim','Twelve Little Cups'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,176,182),cx=150+f*RR(R,-8,8),bw=RR(R,70,76),rim=ty-RR(R,76,82);
  var cups=[];for(var i=0;i<2;i++){var ux=cx+(i?1:-1)*RR(R,92,104),uy=ty-1;var C=lathe(ux,[uy-24,uy-4,uy],[12,10,8]);var hd=arc(ux+(i?1:-1)*13,uy-14,5,7,-PI/2,PI/2).map(function(p){return [i?p[0]:2*ux-p[0],p[1]];});
    LS(s,sol,hd);clipIn(s,[zz(ux-12,ux+12,uy-22,uy-2,3.2)],C,sol.slice());LY(s,sol,EP(ux,uy-24,12,3),0);LY(s,sol,C,0);}
  var lh=tube(curve([[cx+f*bw*0.2,rim-2],[cx+f*bw*0.75,rim-30],[cx+f*bw*1.1,rim-40]],6),function(){return 2;}).P;LY(s,sol,lh,0);
  var sl=[];for(var j=0;j<RI(R,3,4);j++){var sx=cx-bw*0.6+j*bw*0.4+RR(R,-4,4),sy=rim+RR(R,-2,2),P=EP(sx,sy,9,2.6);LY(s,sol,P,0);}
  var liq=EP(cx,rim,bw*0.94,6.5);clipIn(s,[waterS(R,cx-bw,cx+bw,rim-6,rim+6,2,0.5)],liq,sol.slice());LY(s,sol,liq,0);LY(s,sol,EP(cx,rim,bw,8),0);
  var bowl=vaseP(cx,ty,[[0,22],[6,14],[14,10],[18,24],[30,bw*0.78],[44,bw*0.98],[ty-rim,bw]]);
  var o=sol.slice(),dia=[];var g=RR(R,9,11);for(var x=cx-bw*1.2;x<cx+bw*1.2;x+=g){dia.push([[x,rim+6],[x+40,ty-30]]);dia.push([[x,rim+6],[x-40,ty-30]]);}
  clipIn(s,dia,bowl,o);clipIn(s,[comb(cx-bw,cx+bw,ty-30,8,6)],bowl,o);shX(s,sol,bowl,cx+f*bw*0.6,cx+f*bw,1.6,f*70);LY(s,sol,bowl,0);
  return wallT(s,R,ty,sol);});

S('Mittens drying on a radiator',['Snow Day, Afternoon','Steaming Gently','Thumbs Up, Thumbs Down','Wool on Hot Iron','Back by Teatime'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,180,184),rx0=RR(R,52,62),rx1=300-RR(R,52,62),rt=RR(R,82,88),rb=fy-14;
  function mitt(x,y,s1,dir,ang){var M=[[x-12,y],[x-14,y+30],[x-8,y+48],[x+6,y+50],[x+14,y+40],[x+20,y+30],[x+24,y+20],[x+18,y+18],[x+13,y+24],[x+14,y]];
    M=blob(M.map(function(p){return [x+(p[0]-x)*dir*s1,y+(p[1]-y)*s1];}),3);M=rotateAbout(M,x,y,ang);var cf=rotateAbout(RP(x-14*s1,y-12*s1,x+16*s1,y+2),x,y,ang);
    clipIn(s,[zz(x-20,x+20,y-14,y+4,2.2)],cf,sol.slice());LY(s,sol,cf,0);knit(s,sol,M,x-30,x+30,y+2,y+56*s1,5,4);
    var st=rotateAbout([[x-10*s1,y+22*s1],[x+12*s1*dir,y+22*s1]],x,y,ang);LY(s,sol,M,0);return M;}
  var m1x=150+f*RR(R,-56,-40),m2x=150+f*RR(R,18,34);mitt(m1x,rt+10,1.1,1,RR(R,-0.15,0.1));mitt(m2x,rt+14,1.05,-1,RR(R,-0.1,0.15));
  var sc=[[m2x+f*50,rt],[m2x+f*56,rt+60],[m2x+f*70,rt+62],[m2x+f*68,rt]];var fr=fringe(sc[1][0],sc[2][0],rt+60,8,2.4,R);LS(s,sol,fr);LY(s,sol,sc,1.6,f*20);
  var top=rrect(rx0-6,rt-8,rx1+6,rt,3);LY(s,sol,top,0);
  var cols=[],n=Math.round((rx1-rx0)/14);for(var i=0;i<n;i++){var x=rx0+i*(rx1-rx0)/n;cols.push(rrect(x+1.5,rt,x+(rx1-rx0)/n-1.5,rb,4));}
  cols.forEach(function(c){LY(s,sol,c,0);});var c0=cols[cols.length-1];
  var vx=f>0?rx1+14:rx0-14;LY(s,sol,RP(vx-4,rb-14,vx+4,rb-2),1.2,0);LY(s,sol,EP(vx,rb-18,7,3.4),0);LS(s,sol,[[vx,rb-2],[vx,fy]]);
  LS(s,sol,[[rx0+8,rb],[rx0+8,fy]]);LS(s,sol,[[rx1-8,rb],[rx1-8,fy]]);
  var o=sol.slice(),sh=[];cols.forEach(function(c,i){if(i%1===0)sh.push(zz(rx0+i*(rx1-rx0)/n+3,rx0+(i+0.5)*(rx1-rx0)/n,rt+4,rb-4,2.4));});behind(s,sh,o);
  return room2(s,R,fy,sol);});

S('Log basket by the fireplace',['Split Ash, Seasoned','Enough Till Sunday','Wicker and Bark','Kindling on Top','Brought In Before Dark'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,182,186),bx=150+f*RR(R,-4,16),bw=RR(R,62,68),bt=fy-RR(R,60,66);
  var logs=[],rowsN=[[4,bt-2],[3,bt-20],[2,bt-36]];rowsN.forEach(function(rw,ri){for(var i=0;i<rw[0];i++){var x=bx+(i-(rw[0]-1)/2)*RR(R,27,30)+RR(R,-3,3),y=rw[1]+RR(R,-2,2),r=RR(R,10,13);logs.push([x,y,r]);}});
  logs.forEach(function(l){logEnd(s,sol,l[0],l[1],l[2]*0.78,l[2]);});
  var k1=[[bx-bw*0.2,bt-52],[bx+bw*0.5,bt-70]];LS(s,sol,k1);LS(s,sol,[[bx-bw*0.1,bt-48],[bx+bw*0.7,bt-60]]);
  var hl=arc(bx,bt-4,bw*0.98,bw*0.9,PI,TAU);LS(s,sol,hl);LS(s,sol,arc(bx,bt-4,bw*0.9,bw*0.82,PI,TAU));
  var B=[[bx-bw,bt],[bx-bw*0.84,fy],[bx+bw*0.84,fy],[bx+bw,bt]];var o=sol.slice();clipIn(s,[zz(bx-bw,bx+bw,bt+3,fy-3,3.4)],B,o);
  var bands=[bt+14,bt+30,bt+46];bands.forEach(function(y){clipIn(s,[waterS(R,bx-bw,bx+bw,y,y+5,2.5,1)],B,o);});LY(s,sol,EP(bx,bt,bw,5),1.4,0);LY(s,sol,B,0);
  var fx=f>0?bx-bw-26:bx+bw+26,stand=[[fx,fy],[fx,fy-96]];var tools=[];for(var t=-1;t<=1;t++)tools.push([[fx+t*6,fy-90],[fx+t*8,fy-24]]);
  LY(s,sol,EP(fx,fy-2,10,3),0);LS(s,sol,stand);tools.forEach(function(t){LS(s,sol,t);});LY(s,sol,EP(fx,fy-98,4,4),0);
  var hx=f>0?4:296,he=f>0?fx-14:fx+14,hearth=f>0?RP(4,fy-110,fx-14,fy):RP(fx+14,fy-110,296,fy);
  var hob=f>0?RP(4,fy-90,fx-30,fy):RP(fx+30,fy-90,296,fy);clipIn(s,[hatch(hob,1.6,0)],hob,sol.slice());LY(s,sol,hob,0);LY(s,sol,hearth,0);
  return room2(s,R,fy,sol);});

S('Tin lunchbox and an apple',['First Day Back','Thermos Clip Missing','Dented Lid, Good Latch','Packed Before Dawn','Apple for Later'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,170,176),bx=150-f*RR(R,14,26),bw=RR(R,62,68),bh=RR(R,52,56),bt=ty-bh;
  var ax=bx+f*(bw+RR(R,40,48)),ar=RR(R,22,24),ay=ty-ar*0.95;LS(s,sol,quad([ax,ay-ar*0.8],[ax+2,ay-ar-8],[ax-f*3,ay-ar-14],8));lf(s,sol,[ax+1,ay-ar-6],[ax+f*22,ay-ar-16],6,1.4,f*20);
  var ap=blob([[ax,ay-ar*0.78],[ax+ar*0.9,ay-ar*0.95],[ax+ar,ay],[ax+ar*0.5,ay+ar*0.92],[ax,ay+ar*0.8],[ax-ar*0.5,ay+ar*0.92],[ax-ar,ay],[ax-ar*0.9,ay-ar*0.95]],5);
  clipIn(s,[hatch(EP(ax+f*ar*0.5,ay,ar*0.7,ar),1.4,f*60)],ap,sol.slice());LY(s,sol,ap,0);
  var hd=[[bx-16,bt-26],[bx-16,bt-36],[bx+16,bt-36],[bx+16,bt-26]];var hd2=[[bx-12,bt-26],[bx-12,bt-32],[bx+12,bt-32],[bx+12,bt-26]];LS(s,sol,hd);LS(s,sol,hd2);
  LY(s,sol,RP(bx-20,bt-28,bx-12,bt-22),0);LY(s,sol,RP(bx+12,bt-28,bx+20,bt-22),0);
  [[bx-bw*0.6,bt+2],[bx+bw*0.6,bt+2]].forEach(function(p){LY(s,sol,RP(p[0]-5,p[1]-4,p[0]+5,p[1]+8),1,90);});
  var lid=[[bx-bw,bt]].concat(arc(bx,bt,bw,26,PI,TAU).slice(1));lid.push([bx+bw,bt]);clipIn(s,[hatch(lid,RR(R,2,2.6),f*20)],lid,sol.slice());LY(s,sol,lid,0);
  var bodyB=RP(bx-bw,bt,bx+bw,ty);var pan=rrect(bx-bw+8,bt+10,bx+bw-8,ty-8,4);s.push(poly(pan));clipIn(s,[rows(bx-bw+10,bx+bw-10,bt+16,ty-12,5)],pan,sol.slice());
  shX(s,sol,bodyB,bx+f*bw*0.85,bx+f*bw,1.4,90);LY(s,sol,bodyB,0);
  return wallT(s,R,ty,sol);});

S('Cheese soufflé in a ramekin',['Risen, Do Not Slam','Gruyère Crown','Out of the Oven Now','Spoon In, Steam Out','Thirty Seconds of Glory'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,174,180),cx=150+f*RR(R,-16,0),rw=RR(R,44,48),rh=RR(R,44,48),rt=ty-10-rh;
  var spx=cx+f*(rw+30),spoon=[[spx-f*6,ty-4],[spx+f*60,ty-12],[spx+f*60,ty-9],[spx-f*4,ty-1]];LY(s,sol,EP(spx-f*14,ty-3,11,4.6),1.2,0);LY(s,sol,spoon,0);
  for(var i=0;i<3;i++)LS(s,sol,steam(cx-14+i*14,rt-RR(R,30,36),RR(R,18,26),R()*6));
  var crown=[[cx-rw*0.98,rt]].concat(cubic([cx-rw*0.98,rt],[cx-rw,rt-34],[cx+rw,rt-34],[cx+rw*0.98,rt],22).slice(1));
  var cr=[];for(var k=0;k<3;k++){var a=RR(R,-0.8,0.8);cr.push(curve([[cx+a*20,rt-28],[cx+a*30+RR(R,-6,6),rt-18],[cx+a*40,rt-8]],6));}
  clipIn(s,[hatch(crown,RR(R,1.8,2.2),f*15)],crown,cr.map(function(c){return EP(c[4][0],c[4][1],4,3);}).concat(sol.slice()));cr.forEach(function(c){LS(s,sol,c);});LY(s,sol,crown,0);
  var collar=RP(cx-rw*1.02,rt-4,cx+rw*1.02,rt+4);LY(s,sol,EP(cx,rt,rw,rw*0.2),0);
  var body=[[cx-rw,rt],[cx-rw,ty-10]].concat(arc(cx,ty-10,rw,rw*0.2,PI,0)).concat([[cx+rw,rt]]);clipIn(s,[flutes(cx-rw,cx+rw,rt+4,ty-8,4.2)],body,sol.slice());shX(s,sol,body,cx+f*rw*0.5,cx+f*rw,1.4,f*80);LY(s,sol,body,0);
  plateS(s,sol,cx,ty-4,rw*1.6);
  return wallT(s,R,ty,sol);});

// ---- batch 38 chunk B: tools, toys, buildings, vehicles ----
S('Hand drill and wood shavings',['Eggbeater Drill','Quarter-Inch Through Oak','Crank and Pinion','Curls on the Bench','Before Power Tools'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,176,182),cx=150-f*RR(R,6,18),bt=ty-12,gy=RR(R,88,96),gr=RR(R,28,31),gx=cx+f*(gr*0.62);
  var cr=[gx+f*gr*0.55,gy+gr*0.85];LY(s,sol,rrect(cr[0]-4,cr[1]-1,cr[0]+4,cr[1]+20,3),1.2,0);LS(s,sol,[[gx,gy],cr]);
  var arm=tube([[gx,gy],cr],function(){return 2.4;}).P;LY(s,sol,EP(gx,gy,4.5,4.5),0);LY(s,sol,arm,0);
  var G=gearP(gx,gy,gr,RI(R,26,30),3.2,R()*0.3),o=sol.slice();behind(s,[spiral(gx,gy,6,gr-6,2.2)],o);for(var k=0;k<4;k++){var a=k*PI/2+0.4;behind(s,[[[gx+Math.cos(a)*5,gy+Math.sin(a)*5],[gx+Math.cos(a)*(gr-5),gy+Math.sin(a)*(gr-5)]]],o);}LY(s,sol,G,0);
  LY(s,sol,EP(cx,gy,6,6),1.2,0);
  var sh=[[cx-f*4,72],[cx-f*46,66],[cx-f*48,72],[cx-f*4,78]];var sb=lens([cx-f*14,72],[cx-f*48,70],5);LY(s,sol,sb,1.3,f*80);
  var top=blob([[cx,16],[cx+9,24],[cx+8,50],[cx,54],[cx-8,50],[cx-9,24]],5);clipIn(s,[hatch(top,1.6,f*70)],top,sol.slice());LY(s,sol,top,0);
  var fr=RP(cx-3.4,54,cx+3.4,bt-38);LY(s,sol,fr,0);var ch=[[cx-7,bt-38],[cx+7,bt-38],[cx+4,bt-20],[cx-4,bt-20]];LY(s,sol,ch,1.2,0);
  LS(s,sol,zz(cx-1.4,cx+1.4,bt-20,bt-2,0.9));
  var curls=[];for(var i=0;i<RI(R,6,8);i++){var x=cx+(i%2?1:-1)*RR(R,8,70),y=i<4?bt-1:ty+RR(R,-1,0),r=RR(R,3.5,6);curls.push(spiral(x,y-r,0.8,r,RR(R,1.4,2.2),R()*6));}curls.forEach(function(c){LS(s,sol,c.concat([[c[c.length-1][0],c[c.length-1][1]],[c[0][0],c[0][1]]]));});
  var bd=RP(cx-90,bt,cx+90,ty);clipIn(s,[waterS(R,cx-90,cx+90,bt+3,ty-2,3,0.6)],bd,sol.slice());LY(s,sol,bd,0);
  return wallT(s,R,ty,sol);});

S('Socket wrench set in a case',['Metric, One Missing','Ratchet and Ten Sockets','Garage Saturday','Quarter-Inch Drive','Every Size but Ten'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,184,188),x0=RR(R,30,40),x1=300-RR(R,30,40),y0=RR(R,96,102),y1=ty-10;
  var hy=(y0+y1)/2+RR(R,6,10),rh=[150+f*70,hy],rt=[150-f*60,hy+6];var head=EP(rh[0],rh[1],13,12);s.push(spiral(rh[0],rh[1],1.5,7,2));LY(s,sol,head,1.4,f*30);
  var hd=tube([rh,rt],function(u){return 4.6-u*0.6;}).P;clipIn(s,[hatch(RP(Math.min(rh[0],rt[0]),hy-10,Math.max(rh[0],rt[0]),hy+14),1.4,0)],hd,sol.slice().concat([EP(rh[0],rh[1],16,16)]));LY(s,sol,hd,0);
  var ext=tube([[150-f*30,y1-12],[150+f*40,y1-16]],function(){return 2.6;}).P;LY(s,sol,ext,1.3,f*10);
  var n=RI(R,9,10),miss=RI(R,2,7);for(var i=0;i<n;i++){var t=(i+0.5)/n,x=x0+14+(x1-x0-28)*t,r=4.8+i*0.75,y=y0+14+r;if(i===miss){s.push(circle(x,y,r));continue;}
    var C=EP(x,y,r,r);s.push(poly(hexP(x,y,r*0.55,0.3)));clipIn(s,[hatch(C,1.3,30)],C,sol.slice().concat([hexP(x,y,r*0.6,0.3)]));LY(s,sol,C,0);}
  var tray=RP(x0+6,y0+4,x1-6,y1-4);clipIn(s,[hatch(tray,5.2,f*20)],tray,sol.slice());LY(s,sol,tray,0);var box=RP(x0,y0,x1,y1);LY(s,sol,box,0);
  var fr=RP(x0,y1,x1,ty);LY(s,sol,fr,1.6,90);
  var lid=[[x0,y0],[x0+20,RR(R,24,30)],[x1-20,RR(R,24,30)],[x1,y0]];var lc=[[150-14,y0-2],[150-14,y0-10],[150+14,y0-10],[150+14,y0-2]];LY(s,sol,lc,1.2,0);
  clipIn(s,[rows(x0,x1,lid[1][1]+8,y0-6,10)],lid,sol.slice());LY(s,sol,lid,0);
  return wallT(s,R,ty,sol);});

S('Desk stapler and papers',['Chunk, Chunk, Done','Office, Third Floor','Forty Sheets Max','Minutes of the Meeting','Out of Staples Again'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,174,180),sx=150+f*RR(R,6,22),sl=RR(R,108,118),sy=ty-RR(R,4,6),ang=RR(R,0.05,0.12);
  var hx=sx-f*sl/2,fx=sx+f*sl/2,base=[[hx,sy],[hx,sy-10],[fx,sy-10],[fx+f*4,sy-6],[fx,sy]];
  var arm=[[hx+f*2,sy-14],[hx+f*2,sy-30],[fx-f*4,sy-34-sl*Math.sin(ang)],[fx+f*6,sy-24-sl*Math.sin(ang)],[fx-f*2,sy-18-sl*Math.sin(ang)]];
  clipIn(s,[hatch(arm,RR(R,1.8,2.4),f*-8)],arm,sol.slice());LY(s,sol,arm,0);LY(s,sol,EP(hx+f*8,sy-16,6,6),0);
  var mid=[[hx+f*4,sy-14],[fx-f*8,sy-16-sl*Math.sin(ang)*0.6],[fx-f*8,sy-11],[hx+f*4,sy-10]];LY(s,sol,mid,1.4,90);LY(s,sol,base,0);
  var px=150-f*RR(R,62,74),st=[];for(var i=0;i<RI(R,6,8);i++){var w=RR(R,46,52),dy=ty-2-i*3.2,dx=px+RR(R,-6,6),P=[[dx-w,dy],[dx-w+6,dy-14],[dx+w+6,dy-14],[dx+w,dy]];st.push(P);}
  for(var j=st.length-1;j>=0;j--){}var top=st[st.length-1];var lines=[];for(var l=0;l<5;l++){var y=top[0][1]-3-l*2.2;lines.push([[top[0][0]+8+l*1.2,y],[top[3][0]-8+l*1.2,y]]);}
  clipIn(s,[serpLines(lines)],top,sol.slice());LY(s,sol,top,0);for(var k=st.length-2;k>=0;k--)LY(s,sol,st[k],0);
  
  var cx2=150-f*RR(R,118,126),pens=[];for(var q=0;q<3;q++){var top2=[cx2-8+q*8+RR(R,-3,3),ty-80-RR(R,0,14)];pens.push(top2);LS(s,sol,[[cx2-6+q*6,ty-44],top2]);}
  var cy=[[cx2-13,ty-44],[cx2-11,ty],[cx2+11,ty],[cx2+13,ty-44]];clipIn(s,[flutes(cx2-13,cx2+13,ty-42,ty-2,3)],cy,sol.slice());LY(s,sol,EP(cx2,ty-44,13,3.4),0);LY(s,sol,cy,0);
  return wallT(s,R,ty,sol);});

S('Darkroom enlarger',['Under the Red Light','Fifteen Seconds, f/8','Grain Focuser','Bellows and Baseboard','Print Number Six'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,176,180),bx=150-f*RR(R,26,40),bw=RR(R,58,64),colx=bx-f*bw*0.75;
  var hy=RR(R,44,52),hx=bx+f*4,lamp=[[hx-24,hy-30],[hx+24,hy-30],[hx+26,hy],[hx-26,hy]];
  LY(s,sol,EP(hx,hy-30,24,5),0);clipIn(s,[comb(hx-24,hx+24,hy-6,10,4)],lamp,sol.slice());LY(s,sol,lamp,0);
  var bel=[];var by0=hy+2,by1=hy+36;for(var y=by0,d=1;y<by1;y+=3.4,d=-d)bel.push([hx-18-(d>0?3:0),y],[hx+18+(d>0?3:0),y]);var belP=RP(hx-21,by0,hx+21,by1);clipIn(s,[bel],belP,sol.slice());LY(s,sol,belP,0);
  var ln=lathe(hx,[by1,by1+10,by1+16],[10,8,7]);LY(s,sol,ln,1.3,90);
  var arm=RP(Math.min(colx,hx),hy+8,Math.max(colx,hx),hy+16);LY(s,sol,arm,0);LY(s,sol,EP(colx,hy+12,6,9),1.2,0);
  var cyl=RP(colx-3,22,colx+3,ty-14);LY(s,sol,cyl,0);
  var paper=[[bx-bw*0.55,ty-14],[bx-bw*0.45,ty-34],[bx+bw*0.45,ty-34],[bx+bw*0.55,ty-14]];var img=[[bx-bw*0.4,ty-17],[bx-bw*0.33,ty-31],[bx+bw*0.33,ty-31],[bx+bw*0.4,ty-17]];
  clipIn(s,[hills([],R,ty-22,8,1.2),hatch(RP(bx-bw,ty-24,bx+bw,ty-17),1.2,0)],img,sol.slice());s.push(poly(img));LY(s,sol,paper,0);
  var easel=[[bx-bw*0.62,ty-12],[bx-bw*0.5,ty-38],[bx+bw*0.5,ty-38],[bx+bw*0.62,ty-12]];LY(s,sol,easel,0);
  var base=[[bx-bw,ty],[bx-bw*0.82,ty-14],[bx+bw*0.82,ty-14],[bx+bw,ty]];clipIn(s,[hatch(base,2.4,f*20)],base,sol.slice());LY(s,sol,base,0);
  var trx=bx+f*(bw+58);for(var t=0;t<2;t++){var cx=trx+f*t*0,yy=ty-t*0,w=40-t*4;}
  var tr=[[trx-42,ty],[trx-36,ty-14],[trx+36,ty-14],[trx+42,ty]];var lq=[[trx-36,ty-12],[trx+36,ty-12],[trx+40,ty-3],[trx-40,ty-3]];clipIn(s,[waterS(R,trx-42,trx+42,ty-12,ty-3,2.4,0.4)],lq,sol.slice());LY(s,sol,tr,0);
  var tong=[[trx-10,ty-10],[trx+18,ty-44],[trx+21,ty-42],[trx-7,ty-8]];
  var lt=f>0?296-36:36,lamp2=[[lt-14,24],[lt+14,24],[lt+14,44],[lt-14,44]];LS(s,sol,[[lt,4],[lt,24]]);clipIn(s,[hatch(lamp2,1.4,0)],lamp2,sol.slice());LY(s,sol,lamp2,0);
  return wallT(s,R,ty,sol);});

S('Miner\u2019s carbide lamp',['Acetylene Flame','Six Hours of Light','Brass Below Ground','Hooked on the Timber','Water Drip, Steady'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,182,186),lx=150+f*RR(R,-10,10),lb=RR(R,150,156);
  var rc=[lx+f*20,lb-58],rr=RR(R,22,24);var fl=[[rc[0]+f*0,rc[1]-2],[rc[0]+f*6,rc[1]-14],[rc[0]+f*2,rc[1]-26],[rc[0]+f*12,rc[1]-14],[rc[0]+f*4,rc[1]-2]];LY(s,sol,fl,0);
  LY(s,sol,EP(rc[0],rc[1],3,3),0);var rf=EP(rc[0],rc[1],rr,rr);var o=sol.slice();behind(s,[spiral(rc[0],rc[1],4,rr-3,3.2)],o);LY(s,sol,rf,0);LY(s,sol,EP(rc[0],rc[1],rr+3,rr+3),0);
  var top=lathe(lx,[lb-82,lb-74,lb-46,lb-40],[10,15,15,12]);LY(s,sol,RP(lx-3,lb-92,lx+3,lb-82),0);LY(s,sol,EP(lx,lb-94,5,3),0);
  clipIn(s,[comb(lx-15,lx+15,lb-46,26,3.2)],top,sol.slice());LY(s,sol,top,0);
  var bot=lathe(lx,[lb-40,lb-36,lb-4,lb],[13,17,17,15]);clipIn(s,[hatch(bot,1.6,f*70)],RP(lx+f*6,lb-40,lx+f*18,lb),sol.slice());LY(s,sol,bot,0);
  var hook=[[lx-f*14,lb-72],[lx-f*30,lb-78],[lx-f*34,lb-96],[lx-f*28,lb-104]];LS(s,sol,curve(hook,6));
  var ledge=blob([[lx-70,lb],[lx+66,lb-2],[lx+80,lb+16],[lx+40,lb+28],[lx-58,lb+26],[lx-84,lb+12]],5);clipIn(s,[hatch(ledge,2.2,30)],ledge,sol.slice());LY(s,sol,ledge,0);
  var px=f>0?RR(R,34,44):300-RR(R,34,44),qx=300-px;var p1=RP(px-8,30,px+8,gy),p2=RP(qx-8,30,qx+8,gy),beam=RP(4,18,296,32);
  LY(s,sol,beam,0);clipIn(s,[waterS(R,4,296,21,30,3,0.5)],beam,sol.slice());LY(s,sol,p1,0);LY(s,sol,p2,0);clipIn(s,[zz(px-8,px+8,32,gy,4)],p1);clipIn(s,[zz(qx-8,qx+8,32,gy,4)],p2);
  var rail=[[4,gy-6],[296,gy-6]],bg=[rail];for(var x=10;x<296;x+=22)bg.push(RP(x,gy-4,x+12,gy));
  var rock=[];rock.push(hatch(RP(4,32,296,gy),RR(R,5.5,6.5),RR(R,50,70)));rock.push(hatch(RP(4,32,296,gy),RR(R,9,11),RR(R,-30,-10)));A(bg,rock[0]);A(bg,rock[1]);
  behind(s,bg,sol);return s;});

S('Cine camera on a tripod',['Hand-Cranked, Two Reels','Rolling on Scene Four','Sixteen Frames a Second','Matte Box and Crank','The Last Silent Picture'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,184,188),cx=150-f*RR(R,4,16),by=RR(R,86,92),bw=RR(R,30,34),bh=RR(R,30,34);
  var lens=[[cx+f*bw,by-bh*0.6],[cx+f*(bw+26),by-bh*0.75],[cx+f*(bw+26),by-bh*0.05],[cx+f*bw,by-bh*0.2]];
  var mb=[[cx+f*(bw+26),by-bh*0.9],[cx+f*(bw+36),by-bh*1.05],[cx+f*(bw+36),by+bh*0.1],[cx+f*(bw+26),by-bh*0.0]];LY(s,sol,mb,1.4,90);clipIn(s,[comb(lens[0][0],lens[1][0],by-bh*0.05,bh*0.6,3)],lens,sol.slice());LY(s,sol,lens,0);
  var cr=[cx-f*bw-2,by-bh*0.5];LS(s,sol,[cr,[cr[0]-f*14,cr[1]+4],[cr[0]-f*14,cr[1]+12]]);LY(s,sol,EP(cr[0]-f*14,cr[1]+14,3,3),0);
  var r1=[cx-f*bw*0.45,by-bh-RR(R,20,22)],r2=[cx+f*bw*0.55,by-bh-RR(R,18,20)],rr=RR(R,19,21);spokeW(s,sol,r1[0],r1[1],rr,5);spokeW(s,sol,r2[0],r2[1],rr*0.92,5);
  var body=RP(cx-bw,by-bh,cx+bw,by);clipIn(s,[hatch(body,RR(R,2,2.4),f*30)],RP(cx-bw,by-bh,cx-f*bw*0.2,by),sol.slice());clipIn(s,[rows(cx-bw,cx+bw,by-bh+4,by-2,6)],body,sol.slice());LY(s,sol,body,0);
  var hd=RP(cx-bw*0.7,by,cx+bw*0.7,by+8);LY(s,sol,hd,1.3,0);var ph=tube([[cx-f*bw*0.6,by+4],[cx-f*(bw+40),by+22]],function(){return 2.2;}).P;LY(s,sol,ph,0);
  var ap=[cx,by+8],legs=[[cx-48,fy],[cx+8+f*6,fy+2],[cx+52,fy-4]];legs.forEach(function(l){var P=tube([ap,l],function(u){return 2.4+u*1;}).P;LY(s,sol,P,0);});
  var mid=[lerp(ap,legs[0],0.55),lerp(ap,legs[2],0.55)];LS(s,sol,mid);
  return room2(s,R,fy,sol);});

S('Sandcastle with a moat',['High Tide at Four','Four Towers, One Flag','Dug Before Lunch','The Sea Wants It Back','Bucket-Built Keep'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,92,98),cx=150+f*RR(R,-14,4),cb=RR(R,150,156);
  var fl=[[cx,cb-92],[cx,cb-122]];var flag=[[cx,cb-122],[cx+f*18,cb-116],[cx,cb-110]];LY(s,sol,flag,1.2,0);LS(s,sol,fl);
  function tower(x,b,w,h){var P=[[x-w,b],[x-w*0.86,b-h],[x+w*0.86,b-h],[x+w,b]];var top=merlons(x-w*0.86,x+w*0.86,b-h,5,w*0.43);LS(s,sol,top);
    clipIn(s,[waterS(R,x-w,x+w,b-h+6,b-2,RR(R,4,5),0.8)],P,sol.slice());LY(s,sol,P,0);return P;}
  var tw=RR(R,16,18);tower(cx-62,cb+6,tw,40);tower(cx+62,cb+6,tw,40);
  var keep=[[cx-34,cb],[cx-30,cb-60],[cx+30,cb-60],[cx+34,cb]];var door=archP(cx,cb,9,8);LY(s,sol,door,1.4,90);LS(s,sol,merlons(cx-30,cx+30,cb-60,6,10));
  var kt=[[cx-16,cb-60],[cx-14,cb-92],[cx+14,cb-92],[cx+16,cb-60]];LS(s,sol,merlons(cx-14,cx+14,cb-92,5,7));clipIn(s,[waterS(R,cx-16,cx+16,cb-88,cb-62,4,0.7)],kt,sol.slice());LY(s,sol,kt,0);
  clipIn(s,[waterS(R,cx-34,cx+34,cb-56,cb-2,4.6,0.8)],keep,sol.slice());LY(s,sol,keep,0);
  var wall=RP(cx-62,cb-18,cx+62,cb+4);LS(s,sol,merlons(cx-62,cx+62,cb-18,4,8));clipIn(s,[waterS(R,cx-62,cx+62,cb-14,cb+2,4,0.6)],wall,sol.slice());LY(s,sol,wall,0);
  var mo=EP(cx,cb+8,104,20),mi=EP(cx,cb+6,84,12);var ring=[];clipIn(s,[waterS(R,cx-106,cx+106,cb-8,cb+28,2.6,0.6)],mo,sol.slice().concat([mi]));LY(s,sol,mi,0);LY(s,sol,mo,0);
  var bkx=cx+f*RR(R,118,126),bk=[[bkx-14,gy+56],[bkx+14,gy+56],[bkx+10,gy+84],[bkx-10,gy+84]];var bh=arc(bkx,gy+56,16,18,PI,TAU);LS(s,sol,bh);clipIn(s,[hatch(bk,1.6,f*60)],bk,sol.slice());LY(s,sol,EP(bkx,gy+56,14,3.4),0);LY(s,sol,bk,0);
  var spd=tube([[bkx-f*30,gy+40],[bkx-f*12,gy+92]],function(){return 1.8;}).P;var bl=[[bkx-f*12-8,gy+88],[bkx-f*12+8,gy+88],[bkx-f*8,gy+102],[bkx-f*16,gy+102]];LY(s,sol,bl,1.2,0);LY(s,sol,spd,0);
  var bg=[[[4,gy],[296,gy]]];bg.push(waterS(R,4,296,gy+3,gy+14,3.4,1));sandFlat(bg,R,gy+16);return fin2(s,R,bg,sol,gy);});

S('Trampoline in a back garden',['Bounce Till Supper','Springs Squeaking','Garden After Rain','One Ball Left on It','Higher, Higher'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,104,110),cx=150+f*RR(R,-14,8),cy=RR(R,126,132),rx=RR(R,104,112),ry=RR(R,24,28);
  var bl=[cx+f*30,cy-RR(R,30,40)];var ball=EP(bl[0],bl[1],10,10);s.push(arc(bl[0],bl[1],10,4,0,PI));LY(s,sol,ball,1.6,f*40);
  var mat=EP(cx,cy,rx*0.8,ry*0.76);clipIn(s,[hatch(mat,3.4,0)],mat,sol.slice());LY(s,sol,mat,0);
  var sp=[];var n=40;for(var i=0;i<n;i++){var a=i*TAU/n;sp.push([[cx+Math.cos(a)*rx*0.8,cy+Math.sin(a)*ry*0.76],[cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]]);}
  var ring=EP(cx,cy,rx,ry);var o=sol.slice();behind(s,[serpLines(sp)],o);LY(s,sol,ring,0);
  var lg=[];[-0.75,-0.25,0.25,0.75].forEach(function(u){var x=cx+u*rx,y=cy+ry*Math.sqrt(1-u*u)*0.98;lg.push(tube([[x-6,y+36],[x,y],[x+6,y+36]],function(){return 1.6;}).P);});
  lg.forEach(function(P){LY(s,sol,P,0);});var skirt=[[cx-rx,cy],[cx-rx,cy+6]].concat(arc(cx,cy+6,rx,ry,PI,0)).concat([[cx+rx,cy+6],[cx+rx,cy]]);LY(s,sol,skirt,0);
  var bg=[];var fen=comb(4,296,gy,RR(R,30,36),RR(R,12,14));bg.push(fen);bg.push([[4,gy-RR(R,20,24)],[296,gy-RR(R,20,24)]]);
  treeR(bg,R,150-f*RR(R,110,120),gy-30,RR(R,26,30),2.4);
  var shx=150+f*RR(R,108,118),shed=[[shx-24,gy],[shx-24,gy-36],[shx,gy-52],[shx+24,gy-36],[shx+24,gy]];bg.push(poly(shed));A(bg,hatch([[shx-24,gy-36],[shx,gy-52],[shx+24,gy-36]],2,0));bg.push(rect(shx-7,gy-28,shx+7,gy));
  gnd(bg,R,gy);return fin(s,R,bg,sol,gy-36);});

S('Wooden climbing frame',['Up and Down the Slide','King of the Castle','Splinters and Glory','Lookout Tower, Garden','Playtime Fort'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,176),tx=150-f*RR(R,24,40),tw=RR(R,30,34),py=gy-RR(R,62,68),ry=py-RR(R,40,46);
  var sl=[[tx+f*tw,py+2],[tx+f*(tw+90),gy-6],[tx+f*(tw+98),gy-2],[tx+f*(tw+104),gy-2],[tx+f*(tw+96),gy-12],[tx+f*tw,py+14]];clipIn(s,[hatch(sl,2.2,f*-30)],sl,sol.slice());LY(s,sol,sl,0);
  var lad=[[tx-f*(tw+40),gy],[tx-f*tw,py]];ladder(s,lad[0],lad[1],14,6);var lr=tube(lad,function(){return 9;}).P;sol.push(lr);
  var roof=[[tx-tw-8,ry+6],[tx,ry-22],[tx+tw+8,ry+6]];LY(s,sol,roof,2,f*60);
  var posts=[RP(tx-tw,ry,tx-tw+5,gy),RP(tx+tw-5,ry,tx+tw,gy)];posts.forEach(function(P){LY(s,sol,P,1.3,90);});
  var rail=RP(tx-tw,py-18,tx+tw,py-14);LY(s,sol,rail,0);var bal=comb(tx-tw,tx+tw,py,18,6);LS(s,sol,bal);
  var deck=RP(tx-tw-4,py,tx+tw+4,py+6);LY(s,sol,deck,1.3,0);var wall=RP(tx-tw,py+6,tx+tw,py+40);clipIn(s,[zz(tx-tw,tx+tw,py+6,py+40,5)],wall,sol.slice());LY(s,sol,wall,0);
  var sw=150+f*RR(R,90,104),bar=[[sw-30,gy-86],[sw+30,gy-86]];LS(s,sol,[[sw-34,gy],[sw-26,gy-90],[sw-18,gy]]);LS(s,sol,[[sw+18,gy],[sw+26,gy-90],[sw+34,gy]]);LS(s,sol,[[sw-28,gy-88],[sw+28,gy-88]]);
  LS(s,sol,[[sw-8,gy-88],[sw-8,gy-26]]);LS(s,sol,[[sw+8,gy-88],[sw+8,gy-26]]);LY(s,sol,RP(sw-12,gy-28,sw+12,gy-24),0);
  return outdoorG(s,R,sol,gy,[]);});

S('Causeway to a tidal island',['Safe Crossing Two Hours','Tide Tables at the Gate','Poles Marking the Way','Over the Sands to Prayer','Cut Off at High Water'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,94,100),ix=150+f*RR(R,20,44),iw=RR(R,62,72),ih=RR(R,34,40);
  var cy=gy-ih-4;var ch=[[ix-20,gy-ih+6],[ix-20,cy-18],[ix,cy-30],[ix+20,cy-18],[ix+20,gy-ih+6]];var tw=RP(ix+20,cy-36,ix+32,gy-ih+4);LY(s,sol,[[ix+20,cy-36],[ix+26,cy-48],[ix+32,cy-36]],1.4,90);LY(s,sol,tw,0);
  clipIn(s,[hatch([[ix-20,cy-18],[ix,cy-30],[ix+20,cy-18]],1.8,0)],ch,sol.slice());LY(s,sol,ch,0);clipIn(s,[brickS(ix-20,cy-18,ix+20,gy-ih+6,8,5)],ch,sol.slice());
  var isl=[[ix-iw,gy]].concat(cubic([ix-iw,gy],[ix-iw*0.6,gy-ih*1.1],[ix+iw*0.5,gy-ih*1.2],[ix+iw,gy],24).slice(1));clipIn(s,[hatch(isl,RR(R,2.4,3),f*40)],isl,sol.slice());LY(s,sol,isl,0);
  var near0=[150-f*70,196],near1=[150+f*20,196],far=[ix-f*iw*0.4,gy];var road=[near0,lerp(near0,far,0.5).map(function(v,i){return v+(i?0:f*20);}),far];
  var L=curve([near0,[150-f*10,150],[ix-f*iw*0.45,gy+4]],10),Rr=curve([near1,[150+f*44,150],[ix-f*iw*0.35,gy+4]],10);
  var poles=[];for(var i=1;i<L.length-1;i+=8){var p=L[i],h=4+(p[1]-gy)*0.18;poles.push([[p[0],p[1]],[p[0],p[1]-h]]);}
  poles.forEach(function(p){LS(s,sol,p);});var rd=L.concat(Rr.slice().reverse());var rr=[];for(var y=gy+6;y<196;y+=(y-gy)*0.12+2)rr.push([[0,y],[300,y]]);clipIn(s,[serpLines(rr)],rd,sol.slice());LY(s,sol,rd,0);
  var bg=[[[4,gy],[296,gy]]],pools=[];for(var k=0;k<RI(R,5,7);k++){var px=RR(R,10,290),py=RR(R,gy+14,186),w=RR(R,14,30)*(0.5+(py-gy)/120);pools.push(EP(px,py,w,w*0.22));}
  bg.push(waterS(R,4,296,gy+3,gy+10,3.4,0.8));sandFlat(bg,R,gy+12);pools.forEach(function(P){bg.push(poly(P));A(bg,hatch(P,1.6,0));});return fin2(s,R,bg,sol,gy);});

S('Wooden jetty on a lake',['Last Boat In','Planks Warm Underfoot','Mist on the Far Shore','Cast Off at Dawn','Twelve Posts Out'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,88,94),vx=150+f*RR(R,10,30);
  var jc=150-f*RR(R,24,34),nL=[jc-78,198],nR=[jc+78,198],fL=[vx-16,wy+16],fR=[vx+16,wy+16];
  var bx=(nR[0]+fR[0])/2+f*40,by=(198+wy+20)/2+8;
  var boat=[[bx-f*40,by-6],[bx+f*34,by-10],[bx+f*42,by-16],[bx+f*30,by+4],[bx-f*30,by+8]];var seat=[[bx-f*8,by-6],[bx-f*8,by+5]];var oar=[[bx-f*20,by-10],[bx+f*20,by-20]];
  LS(s,sol,oar);LS(s,sol,seat);clipIn(s,[hatch(boat,1.8,0)],RP(bx-60,by-2,bx+60,by+10),sol.slice());LY(s,sol,boat,0);LS(s,sol,[[bx-f*38,by-6],[lerp(nL,fL,0.4)[0]+f*10,by-20]]);
  var posts=[];for(var t=0.08;t<0.98;t+=0.14){var tt=Math.pow(t,0.7);var a=lerp(nL,fL,tt),b=lerp(nR,fR,tt),h=4+(a[1]-wy)*0.35;posts.push(RP(a[0]-1-h*0.12,a[1],a[0]+1+h*0.12,a[1]+h),RP(b[0]-1-h*0.12,b[1],b[0]+1+h*0.12,b[1]+h));}
  var deck=[nL,fL,fR,nR];var pl=[];for(var t2=0;t2<1;t2+=0.03){var u=Math.pow(t2,0.6);pl.push([lerp(nL,fL,u),lerp(nR,fR,u)]);}
  clipIn(s,[serpLines(pl)],deck,sol.slice());LY(s,sol,deck,0);posts.forEach(function(P){LY(s,sol,P,0);});
  var bg=[[[4,wy],[296,wy]]];bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.1));
  for(var i=0;i<RI(R,5,7);i++){var px=RR(R,6,294),sz=RR(R,0.6,0.95);A(bg,pine(px,wy,sz));}
  var hl=[];hills(hl,R,wy-10,30,2.6);A(bg,hl);return fin2(s,R,bg,sol,wy-20);});

S('Round tower by a river',['Door Ten Feet Up','Bell Above the Ford','Cap of Stone','Watch Over the Valley','Ninety Feet, No Stairs'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),tx=150+f*RR(R,-30,-10),tw=RR(R,20,23),tt=RR(R,46,52);
  var cap=[[tx-tw-1,tt],[tx,tt-RR(R,30,36)],[tx+tw+1,tt]];clipIn(s,[hatch(cap,1.8,f*-60)],cap,sol.slice());LY(s,sol,cap,0);
  var wins=[[tx,tt+10],[tx-f*6,tt+56],[tx+f*8,tt+86]];wins.forEach(function(w,i){LY(s,sol,archP(w[0],w[1]+10,3.2,6),1,90);});
  var dr=[tx+f*4,gy-34];LY(s,sol,archP(dr[0],dr[1],5,8),1.2,90);ladder(s,[dr[0]+f*14,gy],[dr[0]+f*2,dr[1]+2],10,6);
  var body=[[tx-tw,tt],[tx-tw-2,gy],[tx+tw+2,gy],[tx+tw,tt]];var o=sol.slice(),cr=[];for(var y=tt+5;y<gy;y+=RR(R,5,6))cr.push([[tx-tw-3,y],[tx+tw+3,y]]);
  clipIn(s,[serpLines(cr)],body,o);clipIn(s,[hatch(RP(tx+f*tw*0.3,tt,tx+f*(tw+3),gy),1.4,90)],body,o);LY(s,sol,body,0);
  var ch=[];for(var i=0;i<2;i++){var x=150+f*(60+i*40);}
  var tr1=150+f*RR(R,74,90);var bg=[];treeR(bg,R,tr1,gy,RR(R,22,26),2.2);treeR(bg,R,tr1+f*36,gy,RR(R,16,20),2.2);
  var ry=gy+RR(R,10,14);bg.push([[4,gy],[296,gy]]);bg.push(grass(4,296,gy,4,6,R));bg.push([[4,ry],[296,ry]]);bg.push(waterS(R,4,296,ry+4,195,RR(R,5,6),1.1));
  var ref=[];for(var y2=ry+4;y2<ry+50;y2+=5)ref.push([[tx-tw+RR(R,-3,3),y2],[tx+tw+RR(R,-3,3),y2]]);A(bg,ref);
  A(bg,hatch(RP(4,gy+1,296,ry),2.6,f*20));var hl=[];hills(hl,R,gy-4,40,3);A(bg,hl);return fin2(s,R,bg,sol,gy-10);});

S('Portcullis in a gatehouse',['Iron Teeth Lowered','Murder Holes Above','Chains on the Winch','Gate Down at Dusk','Bridge Over the Moat'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,138,144),cx=150+f*RR(R,-6,6),gw=RR(R,26,30),gh=RR(R,44,50),top=RR(R,40,46);
  var pc=[];var drop=RR(R,0.55,0.9);var pb=gy-gh*(1-drop)-(gw*0)+0;
  var op=archP(cx,gy,gw,gh-gw);var grid=[];for(var x=cx-gw+5;x<cx+gw;x+=6.4)grid.push([[x,gy-gh-gw],[x,pb],[x-1.4,pb-3]].map(function(p){return p;}));var hz=[];for(var y=gy-gh;y<pb;y+=8)hz.push([[cx-gw,y],[cx+gw,y]]);
  var bars=[];grid.forEach(function(g){bars.push(g);});clipIn(s,[serpLines(bars.map(function(b){return [b[0],b[1]];}))],op,sol.slice());clipIn(s,[serpLines(hz)],op,sol.slice());
  var sp=[];for(var x2=cx-gw+5;x2<cx+gw;x2+=6.4)sp.push([x2-1.6,pb-2],[x2,pb+5],[x2+1.6,pb-2]);clipIn(s,[sp],op,sol.slice());
  clipIn(s,[hatch(op,1.5,0)],RP(cx-gw,pb+6,cx+gw,gy),sol.slice());LY(s,sol,op,0);
  var mh=[];for(var i=-2;i<=2;i++)mh.push(RP(cx+i*10-2,gy-gh-gw-14,cx+i*10+2,gy-gh-gw-8));mh.forEach(function(P){LY(s,sol,P,1,0);});
  var tl=[cx-gw-34,cx+gw+34];tl.forEach(function(x,i){var T=RP(x-20,top-10,x+20,gy);LS(s,sol,merlons(x-22,x+22,top-10,7,8));var sl=RP(x-2,top+18,x+2,top+34);LY(s,sol,sl,1,90);
    var o=sol.slice();clipIn(s,[brickS(x-20,top-6,x+20,gy,12,7)],T,o);clipIn(s,[hatch(RP(x+f*8,top-10,x+f*20,gy),1.6,90)],T,o);LY(s,sol,T,0);});
  var mid=RP(cx-gw-14,top+6,cx+gw+14,gy);LS(s,sol,merlons(cx-gw-14,cx+gw+14,top+6,6,8));clipIn(s,[brickS(cx-gw-14,top+10,cx+gw+14,gy,12,7)],mid,sol.slice());LY(s,sol,mid,0);
  var br=[[cx-gw,gy],[cx+gw,gy],[cx+gw+10,196],[cx-gw-10,196]];var pl=[];for(var y3=gy+3;y3<196;y3+=4)pl.push([[0,y3],[300,y3]]);clipIn(s,[serpLines(pl)],br,sol.slice());LY(s,sol,br,0);
  var bg=[[[4,gy],[296,gy]]];bg.push(waterS(R,4,296,gy+5,195,RR(R,5,6),1));var wl=[];wall(wl,R,4,296,gy,RR(R,18,24),14);A(bg,wl);return fin2(s,R,bg,sol,gy-26);});

S('Aircraft hangar',['Doors Rolled Back','Monoplane Indoors','Windsock Hanging Limp','Grass Strip, Sunday','Prop Turned by Hand'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,162,168),hx=150-f*RR(R,6,24),hw=RR(R,92,100),hh=RR(R,92,100),dw=hw*0.62;
  var px=hx+f*RR(R,0,10),py=gy-30;var prop=[[px-3,py-38],[px+3,py-38],[px+3,py+12],[px-3,py+12]];prop=rotateAbout(prop,px,py-12,RR(R,-0.4,0.4));LY(s,sol,prop,1.2,90);
  LY(s,sol,EP(px,py-12,4,4),0);var cow=EP(px,py-12,13,12);s.push(circle(px,py-12,8));LY(s,sol,cow,0);
  var wing=[[px-80,py-6],[px+80,py-6],[px+80,py+2],[px-80,py+2]];clipIn(s,[hatch(wing,2,0)],RP(px-80,py-2,px+80,py+2),sol.slice());LY(s,sol,wing,0);
  var wh=[[px-24,gy-4],[px+24,gy-4]];wh.forEach(function(w){LS(s,sol,[[px+(w[0]-px)*0.4,py+2],[w[0],w[1]-6]]);LY(s,sol,EP(w[0],w[1],4.5,4.5),0);});
  var fin1=[[px-2,py-26],[px+2,py-26],[px+2,py-48],[px-2,py-44]];LY(s,sol,fin1,1,90);var tp=[[px-26,py-30],[px+26,py-30],[px+26,py-27],[px-26,py-27]];LY(s,sol,tp,0);
  var dark=[[hx-dw,gy]].concat(arc(hx,gy-hh+hw,dw,hw-12,PI,TAU).slice(0).map(function(p){return [p[0],Math.max(p[1],gy-hh+18)];})).concat([[hx+dw,gy]]);
  var o=sol.slice();clipIn(s,[hatch(dark,1.8,0)],dark,o);LY(s,sol,dark,0);
  var doors=[RP(hx-hw,gy-hh*0.66,hx-dw,gy),RP(hx+dw,gy-hh*0.66,hx+hw,gy)];doors.forEach(function(P){clipIn(s,[zz(P[0][0],P[1][0],P[0][1],gy,5)],P,sol.slice());LY(s,sol,P,0);});
  var shell=[[hx-hw,gy]].concat(arc(hx,gy-hh*0.66,hw,hh*0.34,PI,TAU).slice(1)).concat([[hx+hw,gy]]);var rb=[];for(var k=1;k<8;k++){var a=PI+k*PI/8;rb.push([[hx+hw*Math.cos(a)*0.0+hx*0,0],[0,0]]);}
  var ribs=[];for(var j=1;j<6;j++){ribs.push(arc(hx,gy-hh*0.66,hw*(1-j*0.0),hh*0.34,PI+j*PI/6,PI+j*PI/6+0.001));}
  var rr=[];for(var y=gy-hh*0.66-hh*0.34+5;y<gy-hh*0.66;y+=5)rr.push([[0,y],[300,y]]);clipIn(s,[serpLines(rr)],shell,sol.slice());LY(s,sol,shell,0);
  var wx=hx+f*(hw+46),bg=[[[wx,gy],[wx,gy-60]],[[wx,gy-58],[wx+f*20,gy-50],[wx+f*19,gy-44],[wx,gy-50]]];gnd(bg,R,gy,RR(R,4,5),RR(R,4,8)*f);return fin(s,R,bg,sol,gy);});

S('Steam road roller',['Rolling the New Road','Tar and Gravel','Slow as Sunday','Brass Eagle, Black Smoke','Flattening Everything'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,176),cx=150-f*RR(R,0,14),rw=RR(R,30,34),fr=[cx+f*86,gy-30],bwR=RR(R,32,36),bk=[cx-f*54,gy-bwR];
  var smk=[];var sx=cx+f*66,st=gy-RR(R,132,140);for(var i=0;i<4;i++){smk.push(EP(sx-f*i*14,st-6-i*6,8+i*2,6+i));}
  LY(s,sol,smk[0],0);for(var q=1;q<4;q++)LY(s,sol,smk[q],0);
  var drum=EP(fr[0],fr[1],30,30);s.push(circle(fr[0],fr[1],24));s.push(circle(fr[0],fr[1],5));LY(s,sol,drum,0);var drumS=[[fr[0]-f*18,gy-60],[fr[0]+f*18,gy-60],[fr[0]+f*18,gy],[fr[0]-f*18,gy]];
  var fork=[[fr[0]-8,fr[1]],[fr[0]-6,gy-78],[fr[0]+6,gy-78],[fr[0]+8,fr[1]]];LY(s,sol,fork,1.2,90);
  wheelL(s,sol,bk[0],bk[1],bwR,12,0);s.push(spiral(bk[0],bk[1],bwR*0.88,bwR*0.98,1));
  var fly=[cx-f*16,gy-72];LY(s,sol,EP(fly[0],fly[1],14,14),0);s.push(circle(fly[0],fly[1],3));
  var ch=RP(sx-5,st,sx+5,gy-74);LY(s,sol,RP(sx-7,st-4,sx+7,st),0);clipIn(s,[hatch(ch,1.4,90)],ch,sol.slice());LY(s,sol,ch,0);
  var boil=[[cx-f*30,gy-74],[cx+f*80,gy-74],[cx+f*80,gy-46],[cx-f*30,gy-46]];clipIn(s,[rows(Math.min(cx-f*30,cx+f*80),Math.max(cx-f*30,cx+f*80),gy-70,gy-50,5)],boil,sol.slice());LY(s,sol,boil,0);
  var cab=[[cx-f*86,gy-56],[cx-f*86,gy-130],[cx-f*20,gy-130],[cx-f*20,gy-56]];LY(s,sol,RP(Math.min(cx-f*92,cx-f*14),gy-136,Math.max(cx-f*92,cx-f*14),gy-128),1.4,0);
  LS(s,sol,[[cx-f*84,gy-128],[cx-f*84,gy-56]]);LS(s,sol,[[cx-f*22,gy-128],[cx-f*22,gy-74]]);
  var fire=RP(Math.min(cx-f*70,cx-f*30),gy-56,Math.max(cx-f*70,cx-f*30),gy-30);LY(s,sol,fire,1.6,0);
  var bg=[[[4,gy],[296,gy]]];var tar=f>0?RP(4,gy,fr[0],196):RP(fr[0],gy,296,196);A(bg,hatch(tar,1.6,0));A(bg,hatch(f>0?RP(fr[0],gy,296,196):RP(4,gy,fr[0],196),4,f*30));
  for(var c=0;c<4;c++){var cx2=f>0?RR(R,230,290):RR(R,10,70);bg.push(EP(cx2,gy-6-c*0,6,6));}
  return fin(s,R,bg,sol,gy);});

S('Water taxi at the steps',['Fare to the Station','Canopy Up, Rain Coming','Moored by the Arches','Two Fenders, One Rope','Across the Basin'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,132,138),bx=150+f*RR(R,0,20),bl=RR(R,96,104);
  var hull=[[bx-bl,wy-14],[bx+bl,wy-16],[bx+bl+f*0+12,wy-24],[bx+bl-8,wy+4],[bx-bl+10,wy+6]];if(f<0)hull=hull.map(function(p){return [2*bx-p[0],p[1]];});
  var fend=[];for(var i=0;i<3;i++){var x=bx-bl*0.6+i*bl*0.6;fend.push(EP(x,wy-6,4,7));}fend.forEach(function(P){LY(s,sol,P,1.1,0);});
  var stripe=RP(bx-bl,wy-10,bx+bl,wy-6);clipIn(s,[hatch(hull,1.6,0)],RP(bx-bl-20,wy-2,bx+bl+20,wy+8),sol.slice());clipIn(s,[rows(bx-bl,bx+bl,wy-11,wy-7,1.4)],hull,sol.slice());LY(s,sol,hull,0);
  var cnp=[[bx-bl*0.55,wy-16],[bx-bl*0.55,wy-52],[bx+bl*0.45,wy-52],[bx+bl*0.45,wy-16]];var roof=[[bx-bl*0.6,wy-52]].concat(arc(bx-bl*0.05,wy-52,bl*0.55,10,PI,TAU).slice(1));
  clipIn(s,[flutes(bx-bl*0.6,bx+bl*0.5,wy-62,wy-52,6)],roof,sol.slice());LY(s,sol,roof,0);
  var ws=[];for(var k=0;k<4;k++){var x0=bx-bl*0.5+k*bl*0.24;ws.push(RP(x0,wy-46,x0+bl*0.18,wy-30));}ws.forEach(function(P){LY(s,sol,P,0);});clipIn(s,[hatch(cnp,2,f*20)],cnp,sol.slice());LY(s,sol,cnp,0);
  var stx=f>0?RR(R,30,40):300-RR(R,30,40),steps=[];for(var j=0;j<6;j++){var y=wy-j*8;steps.push(f>0?RP(4,y-8,stx+j*0-j*4+30-j*5,y):RP(300-(300-stx)-30+j*5,y-8,296,y));}
  var rope=[[bx-f*bl*0.95,wy-16],[bx-f*(bl+20),wy-4],[f>0?stx+10:stx-10,wy-30]];LS(s,sol,curve(rope,8));var post=RP(stx-3,wy-44,stx+3,wy-30);LY(s,sol,post,1,90);
  steps.forEach(function(P){LY(s,sol,P,0);});
  var bg=[];var qy=wy-40;bg.push([[4,qy],[296,qy]]);var bw=[];for(var a=0;a<4;a++){var ax=20+a*76;bw.push(archP(ax+30,qy,22,20));}bw.forEach(function(p){bg.push(p);});
  bg.push(brickS(4,wy-40,296,wy,22,10));bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.1));
  return fin2(s,R,bg,sol,qy-60);});

S('Brewer\u2019s dray with barrels',['Delivery to the Crown','Oak Casks, Iron Hoops','Shafts Down, Horse Fed','Twelve Barrels Out','Cobbled Yard'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,176),cx=150-f*RR(R,6,18),wr=RR(R,24,27),dy=gy-wr*2-6;
  var brls=[],bw=24,bh=30;for(var i=0;i<4;i++)brls.push([cx-48+i*32,dy-bh/2-2]);for(var j=0;j<3;j++)brls.push([cx-32+j*32,dy-bh*1.5-4]);
  brls.forEach(function(b){var x=b[0],y=b[1],P=blob([[x-bw*0.42,y-bh/2],[x+bw*0.42,y-bh/2],[x+bw*0.52,y],[x+bw*0.42,y+bh/2],[x-bw*0.42,y+bh/2],[x-bw*0.52,y]],5);
    var hp=[[[x-bw*0.5,y-bh*0.28],[x+bw*0.5,y-bh*0.28]],[[x-bw*0.5,y+bh*0.28],[x+bw*0.5,y+bh*0.28]]];clipIn(s,[flutes(x-bw/2,x+bw/2,y-bh/2,y+bh/2,4)].concat(hp),P,sol.slice());LY(s,sol,P,0);});
  var w1=[cx-60,gy-wr],w2=[cx+58,gy-wr];wheelL(s,sol,w1[0],w1[1],wr,12,0);wheelL(s,sol,w2[0],w2[1],wr,12,0);
  var bed=RP(cx-80,dy,cx+80,dy+8);LY(s,sol,bed,1.4,0);var rail=[];for(var x=cx-76;x<=cx+76;x+=19)rail.push([[x,dy],[x,dy-12]]);
  var sh=[[cx+f*80,dy+4],[cx+f*150,gy-2]];LS(s,sol,sh);LS(s,sol,[[cx+f*80,dy+8],[cx+f*146,gy]]);LY(s,sol,RP(cx+f*146-4,gy-14,cx+f*146+4,gy),1,90);
  var bg=[];var by=RR(R,40,48);bg.push(brickS(4,by,296,gy,18,9));var dr=archP(150+f*RR(R,70,100),gy,30,40);bg.push(dr);A(bg,hatch(dr,1.8,90));bg.push([[4,by],[296,by]]);
  bg.push([[4,gy],[296,gy]]);A(bg,hatch(RP(4,gy,296,196),5,0));A(bg,hatch(RP(4,gy,296,196),9,90));
  return fin2(s,R,bg,sol,by);});

// ---- batch 38 chunk C: animals, birds, insects, sea life, plants ----
S('Oxpecker on a giraffe\u2019s neck',['Ticks for Breakfast','Hitching a Ride','Long Neck, Small Friend','Grooming Service','Five Metres Up'],function(R){
  var s=[],sol=[],hc=[RR(R,196,206),RR(R,58,64)];
  var ob=[100+RR(R,-6,6),0],nk=curve([[58,204],[110,150],[hc[0]-22,hc[1]+22]],10);var at=RR(R,0.45,0.6),op=nk[Math.round(nk.length*at)];
  var bird=birdS(s,sol,R,op[0]+4,op[1]-14,RR(R,8,9),1,{bl:0.6});clipIn(s,[hatch(bird,1.6,30)],bird,sol.slice(0,-1));
  var mz=blob([[hc[0]+8,hc[1]-6],[hc[0]+38,hc[1]+8],[hc[0]+42,hc[1]+20],[hc[0]+30,hc[1]+26],[hc[0]+4,hc[1]+18]],5);
  LY(s,sol,[[hc[0]+36,hc[1]+14],[hc[0]+40,hc[1]+15]],0);LS(s,sol,[[hc[0]+26,hc[1]+22],[hc[0]+38,hc[1]+22]]);LY(s,sol,mz,0);
  eye(s,hc[0]+4,hc[1]-2,3.2);var ear=lens([hc[0]-10,hc[1]-6],[hc[0]-34,hc[1]-16],5);LY(s,sol,ear,1.2,20);
  [[hc[0]-6,-1],[hc[0]+6,1]].forEach(function(o){var b=[o[0],hc[1]-12],t=[o[0]-4+o[1]*2,hc[1]-32];LY(s,sol,EP(t[0],t[1],4,3.6),1.2,0);LY(s,sol,tube([b,t],function(){return 2.6;}).P,0);});
  var head=blob([[hc[0]-16,hc[1]-6],[hc[0]-4,hc[1]-16],[hc[0]+14,hc[1]-10],[hc[0]+16,hc[1]+12],[hc[0]-6,hc[1]+20],[hc[0]-18,hc[1]+10]],5);LY(s,sol,head,0);
  var N=tube(nk,function(u){return 34-u*15;});var mane=[];for(var i=0;i<N.L.length-4;i++){var p=N.L[i],q=N.L[i+1];mane.push(p,[p[0]-5,p[1]-6]);}
  LS(s,sol,mane);var ss=[];spots(ss,N.P,R,RI(R,12,15),RR(R,7.5,9),0);behind(s,ss,sol.slice());LY(s,sol,N.P,0);
  var bg=[];acacia(bg,RR(R,268,282),150,RR(R,17,20));bg.push(grass(4,296,150,6,8,R));bg.push([[4,150],[296,150]]);A(bg,hatch(RP(4,150,296,196),4,20));return fin2(s,R,bg,sol,150);});

S('Marmoset on a branch',['Tufted Ears','Ringed Tail Hanging','Gum Tree Breakfast','Hands Like Twigs','Small and Watchful'],function(R){
  var s=[],sol=[],f=sgn(R),bx=150+f*RR(R,-14,6),by=RR(R,92,100);
  var hc=[bx+f*18,by-34],hr=RR(R,13,14);eye(s,hc[0]+f*3-4,hc[1]-1,2.4);eye(s,hc[0]+f*3+4,hc[1]-1,2.4);LS(s,sol,[[hc[0]+f*3-2,hc[1]+7],[hc[0]+f*3+2,hc[1]+7]]);
  var face=EP(hc[0]+f*3,hc[1]+2,8,9);LY(s,sol,face,0);
  [-1,1].forEach(function(k){var ec=[hc[0]+k*hr,hc[1]-6],tf=[];for(var a=-1.2;a<=1.2;a+=0.2)tf.push(ec,[ec[0]+k*Math.cos(a)*16,ec[1]+Math.sin(a)*12-4]);LS(s,sol,tf);});
  var head=EP(hc[0],hc[1],hr,hr*0.95);clipIn(s,[hatch(head,1.6,40)],head,sol.slice());LY(s,sol,head,0);
  var hands=[[bx+f*26,by-6],[bx-f*14,by-4]];hands.forEach(function(h){LY(s,sol,tube([[h[0]-f*6,h[1]-16],h],function(){return 3.4;}).P,0);});
  var body=blob([[bx-f*20,by-30],[bx+f*14,by-30],[bx+f*22,by-10],[bx+f*8,by+6],[bx-f*20,by+4],[bx-f*28,by-12]],5);clipIn(s,[hatch(body,RR(R,1.8,2.2),f*-30)],body,sol.slice());
  var tl=curve([[bx-f*22,by],[bx-f*30,by+40],[bx-f*16,by+80],[bx-f*28,by+100]],8),T=tube(tl,function(u){return 5-u*2;});
  var tb=[];for(var i=0;i<T.L.length;i+=7)tb.push(T.L[Math.min(i,T.L.length-1)],T.R[Math.min(i,T.R.length-1)],T.R[Math.min(i+3,T.R.length-1)],T.L[Math.min(i+3,T.L.length-1)]);
  LY(s,sol,body,0);clipIn(s,[tb],T.P,sol.slice());LY(s,sol,T.P,0);
  var br=bough(s,sol,R,[[4,by+RR(R,8,14)],[100,by+4],[200,by-4],[296,by-RR(R,14,22)]],8,5,2.2);
  for(var j=0;j<RI(R,4,6);j++){var t=RR(R,0.05,0.95),p=[4+292*t,by+10-30*t];var a=RR(R,-2.6,-0.5);lf(s,sol,p,[p[0]+Math.cos(a)*30,p[1]+Math.sin(a)*30],7,1.6,20);}
  var bg=[rows(4,296,8,192,RR(R,7,8))];behind(s,bg,sol);return s;});

S('Porpoises in the swell',['Two Backs, One Breath','Rolling Past the Point','Harbour Porpoise','Fin Then Gone','Grey Arcs at Noon'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,74,82);
  function back(x,y,L,h,fin){var arcP=cubic([x-L,y],[x-L*0.5,y-h],[x+L*0.5,y-h],[x+L,y],24);var fx=x-L*0.05,fy=y-h*0.74;var F=[[fx-10,fy+2],[fx+2,fy-14],[fx+10,fy+2]];LY(s,sol,F,1.6,f*30);
    var P=arcP.concat([[x+L,y+3],[x-L,y+3]]);clipIn(s,[hatch(P,RR(R,1.6,2),f*15)],P,sol.slice());LY(s,sol,P,0);
    var sp=[];for(var i=0;i<5;i++){var a=-PI+i*PI/4;sp.push([x+L,y],[x+L+Math.cos(a)*8,y-4-Math.abs(Math.sin(a))*8]);}LS(s,sol,sp);return P;}
  var x1=150+f*RR(R,-60,-40),y1=RR(R,140,150);back(x1,y1,RR(R,54,60),RR(R,30,34));back(150+f*RR(R,50,70),RR(R,118,124),RR(R,40,44),RR(R,22,26));
  var bg=[[[4,wy],[296,wy]]];var hd=[[4,wy],[4,wy-RR(R,22,30)],[RR(R,40,60),wy-RR(R,26,34)],[RR(R,90,110),wy-8],[RR(R,130,150),wy]];if(f<0)hd=hd.map(function(p){return [300-p[0],p[1]];});bg.push(hd);A(bg,hatch(hd,2.4,40));
  bg.push(waterS(R,4,296,wy+4,195,RR(R,4.6,5.4),1.6));return fin2(s,R,bg,sol,wy-2);});

S('Blackbird with a worm',['Dawn on the Lawn','Head Cocked, Listening','Got One','Orange Bill, Pink Worm','After the Rain'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,160,166),bx=150-f*RR(R,0,20),sz=RR(R,26,29);
  var tip=[bx+f*sz*0.95+f*sz*0.48+f*sz*0.55,gy-sz*1.95];var wm=[];for(var i=0;i<=24;i++){var t=i/24;wm.push([tip[0]+f*Math.sin(t*9)*4,tip[1]+t*36]);}LS(s,sol,wm);LS(s,sol,wm.map(function(p){return [p[0]+2,p[1]];}).reverse());
  var body=birdS(s,sol,R,bx,gy,sz,f,{bl:0.55,wg:sz*0.12});clipIn(s,[hatch(body,1.5,f*30)],body,sol.slice(0,-1));
  var bg=[];for(var k=0;k<RI(R,3,4);k++){var x=RR(R,20,280);bg.push(tufts(x-14,x+14,gy+RR(R,8,30),8,R));}
  var bed=gy-RR(R,40,48);for(var j=0;j<6;j++){var bx2=10+j*52+RR(R,-8,8);bush(bg,[],R,bx2,bed,RR(R,24,30),RR(R,30,40),2.6);}
  bg.push([[4,gy-10],[296,gy-10]]);A(bg,hatch(RP(4,gy-10,296,196),RR(R,4.5,5.5),f*8));bg.push(comb(4,296,bed-34,28,14));return fin2(s,R,bg,sol,bed-40);});

S('Jay on a gatepost',['Acorn Thief','Blue Flash, Wing Bar','Shrieking at the Cat','Woodland Edge','Crest Up'],function(R){
  var s=[],sol=[],f=sgn(R),px=150-f*RR(R,10,26),pt=RR(R,112,118),sz=RR(R,24,27),gy=RR(R,174,178);
  var hc=[px+f*sz*0.95,pt-sz*1.2-sz*0.75];var cr=[[hc[0]-f*sz*0.3,hc[1]-sz*0.3],[hc[0]-f*sz*0.65,hc[1]-sz*0.75],[hc[0]-f*sz*0.1,hc[1]-sz*0.42]];LY(s,sol,cr,1,f*60);
  var ms=[[hc[0]+f*2,hc[1]+3],[hc[0]+f*8,hc[1]+12],[hc[0]-f*2,hc[1]+8]];LY(s,sol,ms,1,0);
  var ac=[hc[0]+f*sz*1.1,hc[1]+4];LY(s,sol,EP(ac[0],ac[1]-4,4.6,3),1.2,0);LY(s,sol,EP(ac[0],ac[1]+2,4,5),0);
  var body=birdS(s,sol,R,px,pt,sz,f,{bl:0.38,wg:sz*0.3});
  var by=pt-sz*1.2,patch=RP(Math.min(px-f*sz*0.2,px-f*sz*0.7),by-sz*0.45,Math.max(px-f*sz*0.2,px-f*sz*0.7),by-sz*0.05);var bb=[];for(var x=patch[0][0];x<patch[1][0];x+=2.2)bb.push([[x,patch[0][1]],[x,patch[2][1]]]);behind(s,[serpLines(bb)],sol.slice(0,-1));
  var tl=[[px-f*sz*1.5,by-sz*0.7],[px-f*sz*2.6,by+sz*0.2],[px-f*sz*2.4,by+sz*0.45],[px-f*sz*1.4,by-sz*0.35]];LY(s,sol,tl,1.4,f*40);
  var post=RP(px-16,pt,px+16,gy);var cap=[[px-19,pt],[px,pt-6],[px+19,pt]];LY(s,sol,cap,0);clipIn(s,[waterS(R,px-16,px+16,pt+4,gy,4.6,0.6)],post,sol.slice());shX(s,sol,post,px+f*6,px+f*16,1.6,90);LY(s,sol,post,0);
  var gx=px+f*16,ge=f>0?296:4,gt=[gx,ge].sort(function(a,b){return a-b;});var rails=[];for(var r=0;r<4;r++){var y=pt+12+r*14;rails.push(RP(gt[0],y,gt[1],y+5));}
  rails.forEach(function(P){LY(s,sol,P,0);});LS(s,sol,[[gx,pt+12],[gx+f*90,pt+59]]);LS(s,sol,[[gx+f*90,pt+12],[gx+f*90,gy]]);
  return outdoorG(s,R,sol,gy,[]);});

S('Guinea fowl in the yard',['Pearl-Spotted Pair','Alarm Call at Dusk','Helmeted Strutters','Scratching the Dust','Two Go Visiting'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,176);
  function gf(x,b,sz,dir){var body=blob([[x-dir*sz*1.3,b-sz*0.9],[x-dir*sz*0.4,b-sz*1.7],[x+dir*sz*0.7,b-sz*1.5],[x+dir*sz*1.2,b-sz*0.8],[x+dir*sz*0.6,b-sz*0.25],[x-dir*sz*0.8,b-sz*0.3]],6);
    var hc=[x+dir*sz*1.35,b-sz*1.75];var nk=tube([[x+dir*sz*0.9,b-sz*1.1],hc],function(){return sz*0.17;}).P;var hd=EP(hc[0],hc[1],sz*0.26,sz*0.22);
    var cas=[[hc[0]-dir*sz*0.1,hc[1]-sz*0.12],[hc[0]-dir*sz*0.02,hc[1]-sz*0.38],[hc[0]+dir*sz*0.08,hc[1]-sz*0.12]];var bill=[[hc[0]+dir*sz*0.14,hc[1]-sz*0.05],[hc[0]+dir*sz*0.34,hc[1]+sz*0.03],[hc[0]+dir*sz*0.14,hc[1]+sz*0.08]];
    var wat=EP(hc[0]+dir*sz*0.1,hc[1]+sz*0.24,sz*0.06,sz*0.1);LY(s,sol,wat,0);LY(s,sol,bill,0);LY(s,sol,cas,1,90);LY(s,sol,hd,0);LY(s,sol,nk,1.2,0);
    var sp=[];spots(sp,body,R,RI(R,18,24),sz*0.07,sz*0.16);behind(s,sp,sol.slice());LY(s,sol,body,0);
    [[x-dir*sz*0.1,0.2],[x+dir*sz*0.25,-0.1]].forEach(function(l){LS(s,sol,[[l[0],b-sz*0.3],[l[0]+dir*l[1]*sz*0.4,b],[l[0]+dir*(l[1]*sz*0.4+sz*0.25),b]]);});return body;}
  gf(150+f*RR(R,-62,-48),gy,RR(R,40,44),f);gf(150+f*RR(R,54,70),gy-RR(R,16,20),RR(R,30,33),-f);
  var bg=[];var by=gy-RR(R,58,66);bg.push(RP(4,by,296,by+0));var bw=[];wall(bw,R,4,296,gy-20,RR(R,30,36),18);A(bg,bw);
  var bn=[[150-f*130,gy-40],[150-f*130,gy-130],[150-f*60,gy-160],[150+f*10,gy-130],[150+f*10,gy-40]];bg.push(bn);A(bg,hatch(bn,4.5,90));
  gnd(bg,R,gy,RR(R,5,6),f*8);return fin(s,R,bg,sol,gy-50);});

S('Partridge on a pear branch',['Twelfth Day Bird','Hardy Pear, Grey Bird','Russet and Grey','Last Pears of Autumn','Covey Scout'],function(R){
  var s=[],sol=[],f=sgn(R),by=RR(R,118,124),bx=150-f*RR(R,20,34),sz=RR(R,24,26);
  var body=birdS(s,sol,R,bx,by,sz,f,{bl:0.3,wg:sz*0.2});clipIn(s,[waterS(R,bx-sz*2,bx+sz*1.5,by-sz*1.6,by,2.6,0.8)],body,sol.slice(0,-1));
  var pears=[];for(var i=0;i<RI(R,3,4);i++){var px=150+f*(30+i*42)+RR(R,-6,6),py=by+RR(R,16,40)-i*8,P=blob([[px,py-14],[px+5,py-6],[px+12,py+8],[px+6,py+18],[px-6,py+18],[px-12,py+8],[px-5,py-6]],5);
    LS(s,sol,[[px,py-14],[px+2,by-10+i*-6]]);clipIn(s,[hatch(EP(px+f*6,py+6,9,14),1.5,f*60)],P,sol.slice());LY(s,sol,P,0);}
  var br=bough(s,sol,R,[[4,by+RR(R,4,8)],[90,by+2],[180,by-6],[296,by-RR(R,20,26)]],7,4,2.2);
  for(var j=0;j<RI(R,5,7);j++){var t=RR(R,0.05,0.95),p=[4+292*t,by+5-26*t],a=RR(R,-2.8,-0.4);lf(s,sol,p,[p[0]+Math.cos(a)*28,p[1]+Math.sin(a)*24],7,1.7,30);}
  behind(s,[rows(4,296,8,192,RR(R,7,8))],sol);return s;});

S('Buzzard on a fence post',['Hunched in Drizzle','Mewing Overhead Earlier','Barred Chest','Waiting for Voles','Post Number Nine'],function(R){
  var s=[],sol=[],f=sgn(R),px=150-f*RR(R,6,20),pt=RR(R,124,130),gy=RR(R,178,182);
  var hc=[px+f*8,pt-82];var bk=[[hc[0]+f*8,hc[1]-4],[hc[0]+f*20,hc[1]+1],[hc[0]+f*16,hc[1]+10],[hc[0]+f*8,hc[1]+6]];LY(s,sol,bk,0);eye(s,hc[0]+f*5,hc[1]-3,2.6);
  var head=EP(hc[0],hc[1],13,12);clipIn(s,[hatch(head,2,f*40)],head,sol.slice());LY(s,sol,head,0);
  var tal=[];for(var k=-1;k<=1;k++)tal.push([px+k*7,pt-6],[px+k*9,pt+1]);LS(s,sol,tal);
  var wing=blob([[px-f*4,pt-74],[px-f*24,pt-64],[px-f*32,pt-30],[px-f*28,pt-2],[px-f*10,pt-14],[px,pt-50]],5);clipIn(s,[hatch(wing,1.8,f*60)],wing,sol.slice());LY(s,sol,wing,0);
  var body=blob([[px+f*10,pt-74],[px+f*22,pt-54],[px+f*20,pt-20],[px+f*8,pt-6],[px-f*12,pt-8],[px-f*20,pt-40],[px-f*10,pt-72]],5);
  var o=sol.slice();bars(s,body,R,4,f*10);LY(s,sol,body,0);var tl=[[px-f*16,pt-14],[px-f*26,pt+22],[px-f*12,pt+24],[px-f*4,pt-8]];LY(s,sol,tl,2,f*20);
  var post=RP(px-12,pt,px+12,gy);clipIn(s,[waterS(R,px-12,px+12,pt+3,gy,4.4,0.6)],post,sol.slice());LY(s,sol,post,0);
  var wires=[];for(var w=0;w<3;w++){var y=pt+10+w*16;wires.push([[4,y+RR(R,-2,2)],[296,y+RR(R,-2,2)]]);}wires.forEach(function(wi){LS(s,sol,wi);});
  var bg=[];for(var q=0;q<2;q++){var qx=px+(q?1:-1)*RR(R,96,110);bg.push(RP(qx-6,pt+6,qx+6,gy));}var hl=[];hills(hl,R,gy-30,40,3.2);A(bg,hl);
  return outdoorG(s,R,sol,gy,bg);});

S('Centipede on a stone',['Forty-Two Legs','Under the Flowerpot','Quick, Then Gone','Lithobius at Large','Night Hunter'],function(R){
  var s=[],sol=[],f=sgn(R),sy=RR(R,128,136);
  var sp=curve([[150-f*96,sy-8],[150-f*40,sy-24],[150+f*20,sy-6],[150+f*76,sy-22]],10),n=RI(R,14,16);
  var hd=sp[sp.length-1],ant=[[hd[0]+f*4,hd[1]-2],[hd[0]+f*28,hd[1]-24],[hd[0]+f*36,hd[1]-18]];LS(s,sol,ant);LS(s,sol,[[hd[0]+f*4,hd[1]+2],[hd[0]+f*30,hd[1]+6],[hd[0]+f*40,hd[1]-2]]);
  LY(s,sol,EP(hd[0],hd[1],7,6),1.2,0);
  for(var i=n-1;i>=0;i--){var c=sp[Math.round((i+0.5)/n*(sp.length-1))],c2=sp[Math.min(sp.length-1,Math.round((i+1)/n*(sp.length-1)))],a=Math.atan2(c2[1]-c[1],c2[0]-c[0]);
    var seg=rotateAbout(EP(c[0],c[1],6.6,5.2),c[0],c[1],a);var lg=[[c[0],c[1]],[c[0]+Math.cos(a+PI/2)*14-Math.cos(a)*6,c[1]+Math.sin(a+PI/2)*14+3],[c[0]+Math.cos(a-PI/2)*12-Math.cos(a)*6,c[1]+Math.sin(a-PI/2)*12-1]];
    LS(s,sol,[lg[1],lg[0],lg[2]]);clipIn(s,[hatch(seg,1.6,90)],seg,sol.slice());LY(s,sol,seg,0);}
  var st=blob([[30,sy-6],[100,sy-26],[210,sy-30],[280,sy-6],[270,sy+30],[150,sy+40],[24,sy+26]],5);clipIn(s,[hatch(st,RR(R,3.2,3.8),RR(R,20,40))],st,sol.slice());LY(s,sol,st,0);
  var bg=[];for(var k=0;k<4;k++){var x=RR(R,20,280),y=RR(R,sy+40,190);bg.push(lens([x-18,y],[x+18,y-6],6));}bg.push(rows(4,296,sy+40,194,5));bg.push(rows(4,296,8,sy+10,6.5));behind(s,bg,sol);return s;});

S('Hoverfly on a daisy',['Wasp in Disguise','Stillness in Mid-Air','Landed on the Lawn Daisy','Pollen Breakfast','Striped Mimic'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),cy=RR(R,98,106),pr=RR(R,62,68);
  var hx=cx+f*4,hy=cy-6;var ab=EP(hx-f*20,hy+2,20,9);var bands=[];for(var x=hx-f*36;f>0?x<hx-f*4:x>hx-f*4;x+=f*7)bands.push(RP(Math.min(x,x+f*3.5),hy-12,Math.max(x,x+f*3.5),hy+14));
  var w1=lens([hx,hy-6],[hx-f*40,hy-30],8),w2=lens([hx,hy-4],[hx-f*44,hy-14],7);LY(s,sol,w1,0);LY(s,sol,w2,0);s.push([[hx-f*6,hy-10],[hx-f*30,hy-24]]);
  LY(s,sol,EP(hx+f*14,hy-2,7,8),1.2,0);LY(s,sol,EP(hx+f*4,hy-2,9,8),1.6,f*30);bands.forEach(function(b){clipIn(s,[hatch(b,1.2,90)],ab,sol.slice());});LY(s,sol,ab,0);
  for(var k=0;k<3;k++)LS(s,sol,[[hx+f*(k*4-2),hy+6],[hx+f*(k*6-6),hy+16]]);
  var disc=EP(cx,cy,pr*0.3,pr*0.26);clipIn(s,[spiral(cx,cy,1,pr*0.28,6)],disc,sol.slice());LY(s,sol,disc,0);
  var n=RI(R,22,26);for(var i=0;i<n;i++){var a=i*TAU/n+R()*0.05,p0=[cx+Math.cos(a)*pr*0.28,cy+Math.sin(a)*pr*0.24],p1=[cx+Math.cos(a)*pr,cy+Math.sin(a)*pr*0.82];var L=lens(p0,p1,RR(R,5,6.5));LY(s,sol,L,0);behind(s,[[lerp(p0,p1,0.2),lerp(p0,p1,0.85)]],sol.slice(0,-1));}
  var st=curve([[cx,cy+pr*0.5],[cx-f*10,150],[cx+f*6,196]],8);LY(s,sol,tube(st,function(){return 2.6;}).P,0);lf(s,sol,[cx-f*4,172],[cx-f*50,150],9,1.8,30);lf(s,sol,[cx+f*2,182],[cx+f*46,164],8,0);
  var bg=[];for(var j=0;j<3;j++){var dx=RR(R,20,280);if(Math.abs(dx-cx)<90)continue;bg.push(circle(dx,RR(R,140,170),8));}bg.push(grass(4,296,190,10,6,R));bg.push(rows(4,296,8,188,RR(R,6.5,7.5)));behind(s,bg,sol);return s;});

S('Cranefly on a window',['Daddy-Longlegs','Bumping the Glass','September Visitor','Legs Everywhere','Let Out at Last'],function(R){
  var s=[],sol=[],f=sgn(R),w0=RR(R,52,60),w1=300-RR(R,52,60),wt=RR(R,12,16),wb=RR(R,160,166),cx=150+f*RR(R,-12,16),cy=RR(R,86,96);
  var bd=tube([[cx-f*34,cy+16],[cx+f*6,cy-2]],function(u){return 3.6-u*1.4;}).P;
  var wa=lens([cx+f*2,cy-2],[cx-f*30,cy-36],5.5),wb2=lens([cx+f*2,cy],[cx-f*40,cy-8],5.5);LY(s,sol,wa,0);LY(s,sol,wb2,0);s.push([[cx,cy-3],[cx-f*26,cy-30]]);s.push([[cx,cy],[cx-f*34,cy-7]]);
  LY(s,sol,EP(cx+f*10,cy-5,5,4.6),1,0);LY(s,sol,EP(cx+f*16,cy-6,3,3),0);LS(s,sol,[[cx+f*18,cy-6],[cx+f*26,cy-1]]);
  clipIn(s,[hatch(bd,1.4,90)],bd,sol.slice());LY(s,sol,bd,0);
  var legA=[[-1,-1],[-0.2,-1],[0.6,-1],[-1,1],[-0.2,1],[0.6,1]];legA.forEach(function(l){var h=[cx+f*l[0]*6,cy+2],k=[h[0]+f*l[0]*30+RR(R,-6,6),h[1]+l[1]*24-RR(R,10,24)],t=[k[0]+f*l[0]*22+RR(R,-8,8),k[1]+l[1]*30+RR(R,10,24)];LS(s,sol,[h,k,t]);});
  var sash=RP(w0,wt,w1,wb),mid=(wt+wb)/2;var gb=[[[w0,mid],[w1,mid]],[[(w0+w1)/2,wt],[(w0+w1)/2,wb]]];behind(s,gb,sol.slice());
  var gl=[];for(var k2=0;k2<3;k2++){var gx=w0+20+k2*12;gl.push([[gx,wt+20],[gx+30,wt+0+4]]);}gl.forEach(function(g){LS(s,sol,g);});
  LY(s,sol,rect(w0+5,wt+5,w1-5,wb-5).slice(0,4),0);LY(s,sol,sash,0);
  var sill=RP(w0-14,wb,w1+14,wb+10);LY(s,sol,sill,1.4,0);var pot=[[w1-50,wb],[w1-46,wb-22],[w1-20,wb-22],[w1-16,wb]];
  var cl=f>0?RP(4,4,w0-6,196):RP(w1+6,4,296,196),cr2=f>0?RP(w1+6,4,296,196):RP(4,4,w0-6,196);LY(s,sol,cl,0);
  var cfold=[];for(var x=cl[0][0]+4;x<cl[1][0];x+=6)cfold.push([[x,6],[x+RR(R,-2,2),194]]);clipIn(s,[serpLines(cfold)],cl);LY(s,sol,cr2,0);var cf2=[];for(var x2=cr2[0][0]+4;x2<cr2[1][0];x2+=6)cf2.push([[x2,6],[x2,194]]);clipIn(s,[serpLines(cf2)],cr2);
  var gardn=[];hills(gardn,R,wb-20,40,3);A(gardn,hatch(RP(4,wb-20,296,wb),3,10));clipIn(s,gardn,sash,sol.slice());
  return room2(s,R,196,sol);});

S('Halibut on the seabed',['Both Eyes Up','Flat Out on the Sand','Right-Eyed Flatfish','Hiding in Plain Sight','Cold Water Giant'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),cy=RR(R,124,132),L=RR(R,104,112),W=RR(R,34,38);
  var hd=[cx+f*L*0.62,cy-4];eye(s,hd[0]+f*2,hd[1]-10,3.6);eye(s,hd[0]+f*12,hd[1]-2,3.4);LS(s,sol,[[hd[0]+f*24,hd[1]+6],[hd[0]+f*30,hd[1]+4]]);
  var P=[];for(var i=0;i<=40;i++){var t=i/40,x=cx-f*L*0.7+f*L*1.42*t,w=W*Math.pow(Math.sin(Math.min(1,t*1.05)*PI),0.7);P.push([x,cy-w]);}
  for(var j=40;j>=0;j--){var t2=j/40,x2=cx-f*L*0.7+f*L*1.42*t2,w2=W*Math.pow(Math.sin(Math.min(1,t2*1.05)*PI),0.7)*0.9;P.push([x2,cy+w2]);}
  var gill=arc(hd[0]-f*14,cy,10,20,f>0?-0.9:PI-0.9,f>0?0.9:PI+0.9);s.push(gill);
  var sp=[];spots(sp,P,R,RI(R,10,14),RR(R,3.4,4.4),0);behind(s,sp,sol.slice());clipIn(s,[waterS(R,cx-L,cx+L,cy-W,cy+W,4,1)],P,sol.slice());s.push([[cx-f*L*0.6,cy],[cx+f*L*0.5,cy-2]]);
  var fr=[];for(var k=0;k<P.length;k+=2){var p=P[k],dy=p[1]<cy?-1:1;fr.push(p,[p[0],p[1]+dy*7]);}var frP=fr;LS(s,sol,frP);LY(s,sol,P,0);
  var tl=tailF([cx-f*L*0.7,cy],-f,0,26);LY(s,sol,tl,1.4,0);
  underwater(s,R,sol,cy+RR(R,22,30));return s;});

S('Cowfish on the reef',['Horned and Boxy','Little Armoured Car','Hovering Over Coral','Yellow Box, Blue Spots','Reef Commuter'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-14,4),cy=RR(R,82,90),bw=RR(R,40,44),bh=RR(R,28,31);
  var nose=cx+f*bw;LY(s,sol,[[nose,cy-bh*0.8],[nose+f*20,cy-bh*1.2],[nose+f*4,cy-bh*0.6]],0);LY(s,sol,[[cx-f*bw*0.9,cy+bh*0.75],[cx-f*bw*1.4,cy+bh*1.1],[cx-f*bw*0.85,cy+bh*0.45]],0);
  eye(s,nose-f*10,cy-bh*0.5,4);LY(s,sol,EP(nose+f*6,cy+bh*0.1,4,3),0);
  var pf=lens([cx+f*bw*0.3,cy+2],[cx+f*bw*0.1,cy+16],5);LY(s,sol,pf,1,0);
  var body=[[cx-f*bw,cy-bh*0.6],[cx-f*bw*0.4,cy-bh],[cx+f*bw*0.6,cy-bh*0.9],[nose+f*6,cy-bh*0.2],[nose+f*4,cy+bh*0.4],[cx+f*bw*0.5,cy+bh],[cx-f*bw*0.6,cy+bh*0.9],[cx-f*bw,cy+bh*0.4]];
  var hx=[];for(var y=cy-bh;y<cy+bh;y+=9)for(var x=cx-bw;x<cx+bw;x+=10)hx.push(poly(hexP(x+((y-cy)/9%2?5:0),y,5,0)));clipIn(s,hx,body,sol.slice());LY(s,sol,body,0);
  var tl=[[cx-f*bw,cy-4],[cx-f*(bw+26),cy-16],[cx-f*(bw+22),cy+8],[cx-f*(bw+26),cy+20],[cx-f*bw,cy+4]];LY(s,sol,tl,1.4,f*20);
  var bedY=RR(R,160,166);for(var c=0;c<RI(R,3,4);c++){var x0=RR(R,20,280),pts=[[x0,bedY]];var br=[];for(var b=0;b<5;b++){var a=-PI/2+RR(R,-0.9,0.9),l=RR(R,20,40);br.push([[x0,bedY],[x0+Math.cos(a)*l,bedY+Math.sin(a)*l],[x0+Math.cos(a)*l+RR(R,-8,8),bedY+Math.sin(a)*l-RR(R,8,14)]]);}
    br.forEach(function(q){var t=tube(q,function(u){return 3-u*1.4;}).P;LY(s,sol,t,0);});}
  for(var k=0;k<2;k++){var fx=RR(R,30,270),fy=bedY+RR(R,8,20);LY(s,sol,scallop(fx,fy,18,8,9,0.25),2,0);}
  underwater(s,R,sol,bedY);return s;});

S('Whelk shell on the sand',['Washed Up at Neap Tide','Spiral to a Point','Empty House','Ribbed and Bleached','Hold It to Your Ear'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,74,80),cx=150+f*RR(R,-10,10),cy=RR(R,140,146),L=RR(R,92,100),H=RR(R,40,44),ang=RR(R,-0.25,-0.1)*f;
  var tip=[cx+f*L,cy-H*0.5],base=[cx-f*L*0.5,cy];var nw=RI(R,5,6),wh=[];
  for(var i=0;i<nw;i++){var t0=Math.pow(i/nw,0.75),t1=Math.pow((i+1)/nw,0.75),a=lerp(base,tip,t0),b=lerp(base,tip,t1),h=H*(1-t0)*0.9+3;wh.push([a,b,h]);}
  var ap=blob([[base[0]-f*30,cy-6],[base[0]-f*10,cy-30],[base[0]+f*20,cy-26],[base[0]+f*24,cy+10],[base[0]-f*4,cy+24],[base[0]-f*30,cy+14]],6);
  var ins=EP(base[0]-f*4,cy,16,18);clipIn(s,[spiral(base[0]-f*2,cy,2,14,3)],ins,sol.slice());LY(s,sol,ins,0);clipIn(s,[hatch(ap,1.5,f*60)],ap,sol.slice().concat([ins]));LY(s,sol,ap,0);
  wh.forEach(function(w,i){var a=w[0],b=w[1],h=w[2],P=[[a[0],a[1]-h],[b[0],b[1]-h*0.7],[b[0],b[1]+h*0.6],[a[0],a[1]+h*0.8]];P=blob(P,4);
    var rib=[],d=1;for(var t=0;t<=1;t+=0.12){var p=lerp(a,b,t),hh=h*(1-t*0.25);if(d>0)rib.push([p[0],p[1]-hh],[p[0]+f*3,p[1]+hh]);else rib.push([p[0]+f*3,p[1]+hh],[p[0],p[1]-hh]);d=-d;}
    clipIn(s,[rib],P,sol.slice());LY(s,sol,P,0);});
  var sw=curve([[cx-f*120,cy+30],[cx-f*60,cy+20],[cx,cy+36],[cx+f*80,cy+28]],8);LS(s,sol,sw);for(var k=0;k<6;k++){var p=sw[k*10+4]||sw[sw.length-1];LS(s,sol,[p,[p[0]+RR(R,-6,6),p[1]-8]]);}
  var bg=[[[4,gy],[296,gy]]];bg.push(waterS(R,4,296,gy+3,gy+16,3.4,1));sandFlat(bg,R,gy+18);return fin2(s,R,bg,sol,gy);});

S('Sloes on a blackthorn',['Bloom on the Berries','After the First Frost','Gin Before Christmas','Thorns and Blue-Black','Hedgerow Harvest'],function(R){
  var s=[],sol=[],f=sgn(R);
  var main=[[4,RR(R,150,160)],[80,130],[170,110],[296,RR(R,70,80)]];
  var tw=[];for(var i=0;i<RI(R,4,5);i++){var t=0.15+i*0.18,p=lerp(main[1],main[3],t),a=-PI/2+RR(R,-0.8,0.8);tw.push([p,[p[0]+Math.cos(a)*RR(R,30,50),p[1]+Math.sin(a)*RR(R,30,50)]]);}
  var berries=[];tw.concat([[main[1],main[2]]]).forEach(function(q,qi){for(var k=0;k<RI(R,2,3);k++){var p=lerp(q[0],q[1],RR(R,0.3,0.9)),side=k%2?1:-1;berries.push([p[0]+side*RR(R,6,10),p[1]+RR(R,6,12)]);}});
  berries.sort(function(a,b){return b[1]-a[1];}).forEach(function(b){var P=EP(b[0],b[1],RR(R,8,9.5),RR(R,7.5,9));LS(s,sol,[[b[0],b[1]-8],[b[0],b[1]-14]]);
    clipIn(s,[hatch(P,1.3,40)],P,sol.slice().concat([EP(b[0]-3,b[1]-3,3,2.4)]));LY(s,sol,P,0);});
  tw.forEach(function(q){var th=[];for(var t=0.2;t<1;t+=0.25){var p=lerp(q[0],q[1],t);th.push([p,[p[0]+RR(R,-8,8),p[1]-RR(R,6,10)]]);}th.forEach(function(x){LS(s,sol,x);});LY(s,sol,tube(q,function(u){return 2.4-u*1.2;}).P,0);});
  for(var l=0;l<RI(R,3,4);l++){var p2=lerp(main[1],main[3],RR(R,0.1,0.9));lf(s,sol,p2,[p2[0]+RR(R,-24,24),p2[1]+RR(R,16,26)],5,0);}
  bough(s,sol,R,main,6,3,2);behind(s,[rows(4,296,8,192,RR(R,6.5,7.5))],sol);return s;});

S('Rose hips in the hedge',['Scarlet in November','Wild Rose, Gone to Seed','Syrup Weather','Hips and Thorns','Dog Rose Remains'],function(R){
  var s=[],sol=[],f=sgn(R);
  var stems=[curve([[4,170],[90,96],[200,70],[296,96]],8),curve([[40,196],[110,140],[180,128],[260,150]],8)];
  var hips=[];stems.forEach(function(st){for(var i=0;i<4;i++){var p=st[Math.round((0.2+i*0.2)*(st.length-1))],a=PI/2+RR(R,-0.6,0.6);hips.push([p,a]);}});
  hips.forEach(function(h){var p=h[0],a=h[1],c=[p[0]+Math.cos(a)*22,p[1]+Math.sin(a)*22],P=rotateAbout(EP(c[0],c[1],8.5,12),c[0],c[1],a-PI/2);var tipc=[c[0]+Math.cos(a)*12,c[1]+Math.sin(a)*12];
    var sep=[];for(var k=0;k<5;k++){var b=a+(k-2)*0.45;sep.push(tipc,[tipc[0]+Math.cos(b)*9,tipc[1]+Math.sin(b)*9]);}LS(s,sol,sep);
    LS(s,sol,[p,[c[0]-Math.cos(a)*12,c[1]-Math.sin(a)*12]]);clipIn(s,[hatch(P,1.4,a*180/PI)],P,sol.slice().concat([EP(c[0]-3,c[1]-4,2.6,4)]));LY(s,sol,P,0);});
  stems.forEach(function(st){var th=[];for(var i=3;i<st.length-3;i+=5){var p=st[i];th.push([p,[p[0]+3,p[1]-6],[p[0]+5,p[1]]]);}th.forEach(function(t){LS(s,sol,t);});LY(s,sol,tube(st,function(){return 2.2;}).P,0);});
  for(var l=0;l<RI(R,4,6);l++){var st=stems[l%2],p=st[RI(R,4,st.length-5)];lf(s,sol,p,[p[0]+RR(R,-26,26),p[1]-RR(R,14,24)],6,1.6,30);}
  var bg=[];for(var b=0;b<9;b++){var bx=b*36+RR(R,-6,6);bush(bg,[],R,bx,200,RR(R,28,34),RR(R,90,130),0);}bg.push(rows(4,296,8,192,RR(R,6.5,7.5)));behind(s,bg,sol);return s;});

S('Cow parsley in a lane',['Queen Anne\u2019s Lace','Lane in Late May','White Froth, Green Banks','Verge Uncut','Umbels Nodding'],function(R){
  var s=[],sol=[],f=sgn(R),vx=150+f*RR(R,10,30),vy=RR(R,92,98);
  function umbel(x,b,h,r){var top=[x+RR(R,-6,6),b-h];var rays=[],n=9;for(var i=0;i<n;i++){var a=PI+0.25+i*(PI-0.5)/(n-1),e=[top[0]+Math.cos(a)*r,top[1]+Math.sin(a)*r*0.6-4];rays.push(top,e,[e[0]+3,e[1]-3],[e[0]-3,e[1]-3],e);}
    LS(s,sol,rays);LS(s,sol,curve([[x,b],[x+RR(R,-4,4),b-h*0.5],top],6));var lp=[x,b-h*0.35];LS(s,sol,pinn(lp,[lp[0]+RR(R,16,26)*(R()<0.5?-1:1),lp[1]-10],5,6,3));}
  var plants=[];for(var i=0;i<RI(R,7,9);i++){var side=i%2?1:-1,t=RR(R,0.1,1),x=vx+side*(16+t*130),b=vy+t*96;plants.push([x,b,10+t*70,6+t*18]);}
  plants.sort(function(a,b){return b[1]-a[1];}).forEach(function(p){umbel(p[0],p[1],p[2],p[3]);});
  var lane=[[vx-6,vy],[vx+6,vy],[vx+60,196],[vx-60,196]];var ln=[];for(var y=vy+3;y<196;y+=(y-vy)*0.1+2)ln.push([[0,y],[300,y]]);
  var bg=[];bg.push(poly(lane));var bankL=[[4,60],[vx-6,vy],[vx-60,196],[4,196]],bankR=[[296,60],[vx+6,vy],[vx+60,196],[296,196]];bg.push(poly(bankL));bg.push(poly(bankR));
  A(bg,hatch(bankL,4.2,-35));A(bg,hatch(bankR,4.2,35));bg.push([[vx,vy+20],[vx,196]]);
  var trL=[];treeR(trL,R,vx-40,vy-2,RR(R,22,26),2.6);treeR(trL,R,vx+44,vy-6,RR(R,26,30),2.6);A(bg,trL);clipIn(bg,[serpLines(ln)],lane,[]);
  return fin2(s,R,bg,sol,vy);});

S('Fly agaric under a birch',['Red Cap, White Warts','Do Not Pick','Autumn Toadstool','Ring and Volva','Fairy-Tale Mushroom'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,164,170);
  function shroom(x,b,r,h){var ct=b-h,cap=[[x-r,ct+r*0.25]].concat(cubic([x-r,ct+r*0.25],[x-r*0.9,ct-r*0.7],[x+r*0.9,ct-r*0.7],[x+r,ct+r*0.25],24).slice(1));
    var wart=[];for(var i=0;i<RI(R,7,9);i++){var a=RR(R,0.15,0.85),px=x-r+2*r*a,py=interpY(cap.slice(),px)+RR(R,4,r*0.45);if(py>ct+r*0.2)continue;var w=EP(px,py,RR(R,2.8,4),RR(R,2,3));wart.push(w);}
    wart.forEach(function(w){s.push(poly(w));});clipIn(s,[hatch(cap,1.4,f*20)],cap,sol.slice().concat(wart));LY(s,sol,cap,0);
    var gl=[];for(var g=-r+3;g<r;g+=3.4)gl.push([x+g,ct+r*0.25],[x+g*0.2,ct+r*0.38]);var gp=[[x-r,ct+r*0.25],[x+r,ct+r*0.25],[x+r*0.2,ct+r*0.4],[x-r*0.2,ct+r*0.4]];clipIn(s,[gl],gp,sol.slice());LY(s,sol,gp,0);
    var ring=[[x-r*0.3,ct+r*0.6],[x+r*0.3,ct+r*0.6],[x+r*0.36,ct+r*0.78],[x-r*0.36,ct+r*0.78]];LY(s,sol,ring,0);
    var st=[[x-r*0.2,ct+r*0.4],[x-r*0.26,b-8],[x-r*0.34,b-2],[x+r*0.34,b-2],[x+r*0.26,b-8],[x+r*0.2,ct+r*0.4]];clipIn(s,[hatch(RP(x+f*r*0.05,ct,x+f*r*0.4,b),1.4,90)],st,sol.slice());LY(s,sol,st,0);LY(s,sol,EP(x,b-3,r*0.4,4),0);}
  shroom(150-f*RR(R,24,36),gy+2,RR(R,38,42),RR(R,70,76));shroom(150+f*RR(R,40,52),gy-6,RR(R,24,27),RR(R,44,48));
  var tx=150+f*RR(R,96,110),tr=RP(tx-16,4,tx+16,gy-12);var mk=[];for(var y=12;y<gy-16;y+=RR(R,9,14)){var x0=tx-16+RR(R,0,10);mk.push(RP(x0,y,x0+RR(R,8,14),y+RR(R,2,3.4)));}
  mk.forEach(function(m){LY(s,sol,m,0.9,0);});LY(s,sol,tr,0);var rt=[[tx-16,gy-12],[tx-26,gy],[tx+28,gy],[tx+16,gy-12]];LY(s,sol,rt,0);
  var bg=[];bg.push(tufts(4,296,gy,10,R));for(var l=0;l<6;l++){var lx=RR(R,10,290),ly=RR(R,gy+8,190);bg.push(poly(lens([lx-10,ly],[lx+10,ly-3],4)));}
  bg.push([[4,gy],[296,gy]]);A(bg,hatch(RP(4,gy,296,196),4.2,15));for(var k=0;k<3;k++){var bx=RR(R,10,290);if(Math.abs(bx-tx)<40)continue;bg.push([[bx,gy],[bx,4]]);bg.push([[bx+6,gy],[bx+6,4]]);}
  bg.push(rows(4,296,8,gy-2,RR(R,6.5,7.5)));behind(s,bg,sol);return s;});

S('Bladderwrack on a rock',['Popping the Bladders','Low Water Weed','Brown Wrack, Wet','Draped at Ebb','Rockpool Fringe'],function(R){
  var s=[],sol=[],f=sgn(R),ry=RR(R,112,120);
  function frond(p,a,L,depth){var e=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L],mid=lerp(p,e,0.5);var T=tube([p,[mid[0]+RR(R,-4,4),mid[1]+RR(R,-4,4)],e],function(u){return 4-u*1.2;}).P;
    var bl=[];for(var k=0;k<1;k++){var q=lerp(p,e,0.5),n=[-Math.sin(a),Math.cos(a)];bl.push(EP(q[0]+n[0]*3.5,q[1]+n[1]*3.5,3.4,3.4),EP(q[0]-n[0]*3.5,q[1]-n[1]*3.5,3.4,3.4));}
    bl.forEach(function(b){LY(s,sol,b,0);});LS(s,sol,[lerp(p,e,0.05),lerp(p,e,0.95)]);LY(s,sol,T,0);
    if(depth>0){frond(e,a-RR(R,0.3,0.5),L*0.82,depth-1);frond(e,a+RR(R,0.3,0.5),L*0.82,depth-1);}}
  var roots=[[150-f*60,ry-6],[150-f*5,ry-12],[150+f*50,ry-8]];roots.forEach(function(r,i){frond(r,PI/2+RR(R,-0.3,0.3)+(i-1)*0.35,RR(R,30,36),2);});
  var rock=blob([[20,ry+30],[60,ry-6],[150,ry-16],[240,ry-4],[284,ry+26],[250,ry+50],[60,ry+52]],6);clipIn(s,[hatch(rock,RR(R,3.6,4.2),RR(R,30,50))],rock,sol.slice());LY(s,sol,rock,0);
  var bg=[];var wy=ry+28;bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1));return fin2(s,R,bg,sol,wy-2);});

// ---- batch 38 Daily Super Sketch: a close-up that fills the screen (type 2) ----
MASTER={name:'Sunflower head with a bumblebee',titles:['Fibonacci, Close Up','Bee on the Clock Face','Twenty-One and Thirty-Four','Seed Spirals in August','Landing Pad of Gold','Petals to the Edge'],build:function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-34,-24),cy=RR(R,98,104),Rd=RR(R,50,54),Rp=Rd+RR(R,38,42);
  // the bee, on the disc
  var bx=cx+f*Rd*RR(R,0.5,0.6),by=cy-Rd*RR(R,0.85,0.95),ba=RR(R,-0.35,-0.15)*f;
  function rot(P){return rotateAbout(scaleAbout(P,bx,by,1.6),bx,by,ba);}
  var w1=rot(lens([bx+f*2,by-4],[bx-f*26,by-26],8)),w2=rot(lens([bx+f*2,by-2],[bx-f*30,by-12],7));LY(s,sol,w1,0);LY(s,sol,w2,0);s.push(rot([[bx,by-6],[bx-f*20,by-20]]));
  var hd=rot(EP(bx+f*18,by+1,6,5.6));behind(s,hatch(hd,1.2,0),sol.slice());LY(s,sol,hd,0);LS(s,sol,rot([[bx+f*21,by-3],[bx+f*30,by-14],[bx+f*34,by-12]]));LS(s,sol,rot([[bx+f*22,by-1],[bx+f*33,by-6],[bx+f*36,by-3]]));
  var th=rot(scallop(bx+f*8,by,8,7.5,14,0.12));behind(s,hatch(th,1.4,30),sol.slice());LY(s,sol,th,0);
  var ab=rot(EP(bx-f*10,by+2,14,10)),bands=[];for(var k=0;k<3;k++){var x0=bx-f*(2+k*8);bands.push(rot(RP(Math.min(x0,x0-f*4),by-12,Math.max(x0,x0-f*4),by+14)));}
  bands.forEach(function(b){clipIn(s,[hatch(b,1.1,90)],ab,sol.slice());});LY(s,sol,ab,0);
  for(var l=0;l<3;l++){LS(s,sol,rot([[bx+f*(l*6-4),by+6],[bx+f*(l*7-8),by+16],[bx+f*(l*7-11),by+20]]));}
  // disc: two families of seed spirals (21 one way, 34 the other), rimmed with a ring of florets
  var disc=EP(cx,cy,Rd,Rd*0.96),fam=[[34,0.9],[55,-0.9]],sp=[];
  fam.forEach(function(F){var all=[];for(var i=0;i<F[0];i++){var a0=i*TAU/F[0],p=[];for(var r=4;r<=Rd*0.86;r+=2){var th=a0+Math.log(r/4)/F[1];p.push([cx+r*Math.cos(th),cy+r*Math.sin(th)*0.96]);}if(i%2)p.reverse();A(all,p);}sp.push(all);});
  var o=sol.slice();clipIn(s,sp,disc,o);s.push(spiral(cx,cy,0.5,4,2));
  var ring=scallop(cx,cy,Rd*0.94,Rd*0.9,RI(R,40,46),0.06);clipIn(s,[ring,scallop(cx,cy,Rd*0.88,Rd*0.84,RI(R,36,40),0.06)],disc,o);LY(s,sol,disc,0);
  // petals: front row then back row (the back row shows only between, shaded)
  var n=RI(R,25,27),a1=R()*TAU;
  for(var j=0;j<n;j++){var a=a1+j*TAU/n+RR(R,-0.03,0.03),L=Rp*(j%2?RR(R,0.9,0.96):RR(R,0.98,1.04)),
      p0=[cx+Math.cos(a)*(Rd+1),cy+Math.sin(a)*(Rd+1)*0.96],p1=[cx+Math.cos(a+RR(R,-0.06,0.06))*L,cy+Math.sin(a)*L*0.96],P=lens(p0,p1,RR(R,11.5,12.5));
    var o2=sol.slice();behind(s,hatch(P,j%2?1.9:2.8,a*180/PI+70),o2);LY(s,sol,P,0);}
  // a second, younger head up in the corner, and a bud
  var c2=[150+f*RR(R,94,100),RR(R,46,52)],r2=RR(R,17,19);var d2=EP(c2[0],c2[1],r2,r2);clipIn(s,[spiral(c2[0],c2[1],1,r2-2,5)],d2,sol.slice());LY(s,sol,d2,0);
  for(var q=0;q<16;q++){var aa=q*TAU/16,e=[c2[0]+Math.cos(aa)*(r2+20),c2[1]+Math.sin(aa)*(r2+20)];LY(s,sol,lens([c2[0]+Math.cos(aa)*(r2-1),c2[1]+Math.sin(aa)*(r2-1)],e,6),2.2,aa*180/PI+70);}
  var st2=tube(curve([[c2[0]-f*6,c2[1]+r2+18],[c2[0]+f*4,c2[1]+80],[c2[0]-f*10,196]],6),function(){return 3.4;}).P;
  // leaves with veins
  function leaf(b,t,w,side){var P=lens(b,t,w),dx=t[0]-b[0],dy=t[1]-b[1],L=Math.hypot(dx,dy),n=[-dy/L,dx/L],v=[b];
    for(var u=0.14;u<0.9;u+=0.11){var m=lerp(b,t,u),k=(Math.round(u*100)%2?1:-1),e=[m[0]+n[0]*k*w*0.42+dx/L*w*0.25,m[1]+n[1]*k*w*0.42+dy/L*w*0.25];v.push(m,e,m);}v.push(lerp(b,t,0.96));
    var half=quad(b,[ (b[0]+t[0])/2+n[0]*w*side,(b[1]+t[1])/2+n[1]*w*side],t,12).concat([b]);var o3=sol.slice();behind(s,[v],o3);behind(s,hatch(half,RR(R,2,2.4),Math.atan2(dy,dx)*180/PI+60),o3);LY(s,sol,P,0);return P;}
  var stB=[cx+f*4,cy+Rd+36];leaf(stB,[stB[0]+f*RR(R,80,90),stB[1]+RR(R,-12,0)],RR(R,34,38),1);
  var s2B=[c2[0]-f*2,c2[1]+r2+60];leaf(s2B,[s2B[0]-f*RR(R,70,80),s2B[1]+RR(R,20,30)],RR(R,30,34),-1);
  leaf([150-f*RR(R,140,146),RR(R,180,186)],[150-f*RR(R,100,110),RR(R,118,128)],RR(R,22,26),1);
  LY(s,sol,st2,1.6,90);var st=tube(curve([[cx,cy+Rd],[cx+f*8,cy+Rd+40],[cx+f*4,196]],6),function(){return 6;}).P;LY(s,sol,st,0);clipIn(s,[hatch(st,1.8,0)],st);
  // soft field behind, kept clear of the flower heads by a halo
  behind(s,hatch(RP(4,4,296,196),RR(R,6.5,7.5),f*RR(R,20,30)),sol.concat([EP(cx,cy,Rp+4,(Rp+4)*0.96),EP(c2[0],c2[1],r2+23,r2+23)]));
  return s;}};

NOTES38="Batch 38 (Dec 18). Review of Dec 16-17 plays: strongest were the Limestone gorge Super Sketch (deep walls, held its 20 minutes), clipper ship, smock mill, pithead winding gear, pumping station, whirlpool, fire screen, cornet, badminton racket. Weak: shield bug and bush cricket muddled, avalanche read as a cloud, bulldog face odd, jacks and bibimbap cluttered, marram grass and sundog sparse. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; no side-on walking quadrupeds; join small marks into one stroke; spirals not hatched rings; scallopRows/waves instead of many small closed shapes; keep small subjects big. New: clipIn(hatch(P),P) cuts every zigzag turn on a curved edge - hatch a shape's own interior with behind(hatch(P)) instead; a hole inside a hatched shape doubles its strokes; concatenating many curves into one stroke (seed spirals) adds ink without planner cost. Daily Super Sketch: Sunflower head with a bumblebee, a close-up filling the screen (type 2); previous two were Schooner deck from the masthead (type 3) and Limestone gorge from the riverbed (type 4).";

return {number:38,startedOn:"2026-12-18",notes:NOTES38,master:MASTER||undefined,subjects:SUBJ};
})();
