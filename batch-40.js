// Endless Etch — batch 40. 48 subjects for 2026-12-20 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

S('Weasel on a stone wall',['Quick Along the Coping','Low and Long','Brown Above, Cream Below','Hunting the Gaps','Stopped to Look'],function(R){
  var s=[],sol=[],f=sgn(R),wt=RR(R,122,130),cx=150+f*RR(R,-14,10);
  // head
  var hc=[cx+f*60,wt-26],hd=blob([[hc[0]-f*9,hc[1]-6],[hc[0]+f*3,hc[1]-8],[hc[0]+f*12,hc[1]-2],[hc[0]+f*15,hc[1]+2],[hc[0]+f*6,hc[1]+5],[hc[0]-f*8,hc[1]+6]],5);
  eye(s,hc[0]+f*5,hc[1]-2.5,1.6);s.push([[hc[0]+f*15,hc[1]+2],[hc[0]+f*22,hc[1]-1]]);s.push([[hc[0]+f*14,hc[1]+2],[hc[0]+f*21,hc[1]+4]]);
  LY(s,sol,EP(hc[0]+f*15,hc[1]+1.5,1.6,1.3),0);
  LY(s,sol,EP(hc[0]-f*5,hc[1]-8,3.2,3.6),0);LY(s,sol,hd,0);shY(s,sol.slice(0,-1),hd,hc[1]-9,hc[1]+1,1.3,f*20);
  // legs
  [[cx+f*40,1],[cx+f*30,-1],[cx-f*34,1],[cx-f*44,-1]].forEach(function(l){limb(s,sol,[[l[0],wt-16],[l[0]+f*2*l[1],wt-8],[l[0]+f*3,wt-1]],4,3,0,0);s.push([[l[0]+f*1,wt],[l[0]+f*6,wt]]);});
  // body: arched tube
  var arch=RR(R,8,16),sp=curve([[cx-f*54,wt-14],[cx-f*26,wt-20-arch],[cx+f*14,wt-22-arch*0.6],[cx+f*50,wt-24]],8);
  var t=tube(sp,function(u){return 11-2*u;});LY(s,sol,t.P,0);
  clipIn(s,[hatch(t.P,1.5,f*15)],t.P,sol.slice(0,-1));
  s.push(curve([[cx-f*46,wt-6],[cx-f*14,wt-10-arch*0.5],[cx+f*26,wt-14],[cx+f*46,wt-16]],6));
  // tail
  limb(s,sol,[[cx-f*54,wt-14],[cx-f*70,wt-8],[cx-f*84,wt-16]],5,3.5,1.2,f*60);
  var W=stoneWall40(s,sol,R,4,296,wt,RR(R,176,182));
  var bg=[];gnd(bg,R,W[2][1]);bg.push(tufts(4,296,wt-1,RR(R,5,8),R));hills(bg,R,RR(R,92,104),RR(R,14,24),0);
  return fin(s,R,bg,sol,wt-2);});

S('Siamese fighting fish',['Veil Tail Unfurled','Blue in the Bowl','Single Occupant','Flared at the Glass','Silk in Water'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),cy=RR(R,82,96),L=RR(R,76,84);
  var n=[cx+f*L*0.55,cy],tl=[cx-f*L*0.45,cy+RR(R,-3,3)],F=fishP(n,tl,RR(R,13,15),0.55);
  eye(s,n[0]-f*9,cy-2.5,3);s.push(arc(n[0]-f*4,cy+2,4,3,f>0?0.3:PI-1.8,f>0?1.8:PI-0.3));
  // pectoral fin
  var pr=[n[0]-f*16,cy+4];flowFin(s,sol,[pr,[pr[0]-f*6,pr[1]+8],[pr[0]-f*14,pr[1]+13],[pr[0]-f*12,pr[1]+4]],pr,6);
  LY(s,sol,F.P,0);clipIn(s,[scallopRows(cx-L,cx+L,cy-16,cy+16,4,3)],F.P,sol.slice(0,-1));
  // gill
  s.push(arc(n[0]-f*14,cy,6,11,f>0?PI*0.6:-PI*0.4,f>0?PI*1.4:PI*0.4));
  // huge tail, dorsal and anal fins
  var ta=tl[0],sw=RR(R,0.8,1.2);
  flowFin(s,sol,[[ta+f*4,cy-8],[ta-f*20,cy-38*sw],[ta-f*58,cy-44*sw],[ta-f*76,cy-10],[ta-f*72,cy+34*sw],[ta-f*44,cy+52*sw],[ta-f*10,cy+30],[ta+f*4,cy+6]],[ta+f*2,cy],26);
  flowFin(s,sol,[[cx+f*10,cy-11],[cx-f*4,cy-34],[cx-f*30,cy-46],[cx-f*42,cy-28],[cx-f*30,cy-10]],[cx-f*10,cy-8],14);
  flowFin(s,sol,[[cx+f*16,cy+10],[cx+f*6,cy+40],[cx-f*20,cy+64],[cx-f*42,cy+56],[cx-f*30,cy+12]],[cx-f*8,cy+10],16);
  // plants and pebbles
  var bed=RR(R,178,184);for(var i=0;i<RI(R,3,4);i++){var px=pick(R,[RR(R,14,60),RR(R,240,290),RR(R,60,90),RR(R,210,240)]),h=RR(R,40,80),st=[[px,bed],[px+RR(R,-6,6),bed-h]];LS(s,sol,st);
    for(var j=0;j<4;j++){var b=lerp(st[0],st[1],0.25+j*0.2),d=j%2?1:-1;lf(s,sol,b,[b[0]+d*RR(R,10,15),b[1]-RR(R,6,12)],2.6,0,0);}}
  lumps(s,sol,R,8,292,bed+6,RI(R,5,7),RR(R,6,8),0);
  return underwater(s,R,sol,bed);});

S('Oarfish in the deep',['Ribbon of the Abyss','Nine Metres of Silver','Red Crest, Slow Wave','Sea Serpent, Explained','Down Where It Is Dark'],function(R){
  var s=[],sol=[],f=sgn(R),amp=RR(R,26,36),ph=R()*TAU,pts=[];
  for(var i=0;i<=12;i++){var x=150-f*(140-i*23),y=100+amp*Math.sin(i*0.62+ph)*(0.5+i/24);pts.push([x,y]);}
  var sp=curve(pts,8),t=tube(sp,function(u){return u<0.06?5+u*110:13*(1-u*0.72);});
  // head end is the last point
  var hd=sp[sp.length-1],pv=sp[sp.length-6],dx=hd[0]-pv[0],dy=hd[1]-pv[1],l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l;
  var head=blob([[hd[0]+ux*12,hd[1]+uy*12],[hd[0]-uy*9,hd[1]+ux*9],[hd[0]-ux*6+uy*8,hd[1]-uy*6-ux*8]],6);
  eye(s,hd[0]+ux*4-uy*3*(-1),hd[1]+uy*4-ux*3,2.4);
  // crest plumes on the head
  for(var k=0;k<5;k++){var b=[hd[0]-ux*k*3-uy*6,hd[1]-uy*k*3+ux*6],a=Math.atan2(-ux,uy)+(k-2)*0.25;s.push(quad(b,[b[0]+Math.cos(a)*18,b[1]+Math.sin(a)*18-6],[b[0]+Math.cos(a)*30-ux*12,b[1]+Math.sin(a)*30-uy*12],8));}
  LY(s,sol,head,0);
  // ventral filaments
  var vb=sp[sp.length-12];s.push(quad(vb,[vb[0]-ux*10,vb[1]+26],[vb[0]-ux*30,vb[1]+44],10));
  // body with dorsal crest along the top edge
  var top=t.R[0][1]<t.L[0][1]?t.R:t.L,bot=top===t.R?t.L:t.R;
  var crest=[];for(var j=0;j<top.length;j++){var p=top[j];crest.push(p);if(j%3===1){var q=top[Math.min(top.length-1,j+1)],ddx=q[0]-p[0],ddy=q[1]-p[1],ll=Math.hypot(ddx,ddy)||1;crest.push([p[0],p[1]-9]);}}
  LY(s,sol,t.P,0);s.push(crest);
  // silver marks: short dashes along the body
  var marks=[],d=1;for(var m=8;m<sp.length-10;m+=4){var a0=t.L[m],b0=t.R[m];marks.push(lerp(a0,b0,0.3),lerp(a0,b0,0.7));}
  clipIn(s,[marks],t.P,sol.slice(0,-1));
  var bed=RR(R,180,186);var bg=[];seabed(bg,R,bed,0);
  var rk=[];lumps(rk,[],R,8,292,bed+4,RI(R,7,10),RR(R,5,8),2);bg=bg.concat(rk);
  bg.push(waterS(R,4,296,8,bed-6,RR(R,4.2,4.8),0.9));behind(s,bg,sol);return s;});

S('Sandpipers at the tideline',['Chasing the Backwash','Four at the Edge','Quick Feet, Wet Sand','Between Two Waves','Probing the Foam'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,158,166),n=3;
  for(var i=0;i<n;i++){var x=60+i*90+RR(R,-10,10),sz=RR(R,17,20),b=gy+RR(R,-4,6),ff=R()<0.75?f:-f;
    var body=birdS(s,sol,R,x,b,sz,ff,{bill:RR(R,0.3,0.9),bl:RR(R,1.0,1.4),wg:sz*0.16});
    // reflection on the wet sand
    s.push([[x-sz,b+3],[x+sz,b+3]]);s.push([[x-sz*0.6,b+6],[x+sz*0.5,b+6]]);}
  var bg=[],d=1,sd=[];for(var y=gy+10;y<196;y+=RR(R,4.5,6)){var w=wave(4,296,y,0.8,RR(R,20,34),R()*6);if(d<0)w.reverse();A(sd,w);d=-d;}bg.push([[4,gy+4]].concat(sd));
  var fy=gy-RR(R,8,14);bg.push(scallopRows(4,296,fy,fy,RR(R,8,12),2.2));bg.push(wave(4,296,fy+4,1.2,26,R()*6));
  bg.push(waterS(R,4,296,RR(R,98,106),fy-4,RR(R,4.2,5),1));var hz=RR(R,94,100);bg.push([[4,hz],[296,hz]]);
  return fin(s,R,bg,sol,hz);});

S('Coot on its nest',['White Shield, Black Bird','Sitting Tight','Built in the Shallows','Reeds All Round','Lobed Feet Tucked'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-16,10),wy=RR(R,138,146),ny=wy-RR(R,8,12);
  var hc=[cx+f*30,ny-46],hr=10;
  var shield=[[hc[0]+f*4,hc[1]-6],[hc[0]+f*10,hc[1]-9],[hc[0]+f*12,hc[1]-2],[hc[0]+f*8,hc[1]+1]];LY(s,sol,shield,0);
  var bill=[[hc[0]+f*8,hc[1]-2],[hc[0]+f*20,hc[1]+2],[hc[0]+f*8,hc[1]+5]];LY(s,sol,bill,0);
  eye(s,hc[0]+f*3,hc[1]-2,2);var head=EP(hc[0],hc[1],hr,hr*0.95);LY(s,sol,head,0);clipIn(s,[hatch(head,1.2,f*30)],head,sol.slice(0,-1).concat([EP(hc[0]+f*3,hc[1]-2,3,3)]));
  var neck=[[hc[0]-f*7,hc[1]+5],[hc[0]+f*6,hc[1]+6],[cx+f*20,ny-22],[cx-f*4,ny-26]];LY(s,sol,neck,1.2,f*30);
  var body=blob([[cx+f*24,ny-22],[cx+f*6,ny-32],[cx-f*24,ny-30],[cx-f*42,ny-16],[cx-f*30,ny-2],[cx+f*20,ny-4]],6);
  LY(s,sol,body,0);clipIn(s,[hatch(body,1.3,f*20)],body,sol.slice(0,-1));
  var wing=blob([[cx+f*14,ny-22],[cx-f*10,ny-28],[cx-f*36,ny-18],[cx-f*10,ny-10]],4);behind(s,[OP(wing)],sol.slice(0,-1));
  // nest: heaped stems
  var nest=blob([[cx-f*58,wy],[cx-f*50,ny-6],[cx-f*20,ny-10],[cx+f*30,ny-10],[cx+f*54,ny-4],[cx+f*60,wy]],5);
  LY(s,sol,nest,0);var st=[],dd=1;for(var x=cx-60;x<cx+60;x+=RR(R,4.5,6)){st.push([x,dd>0?wy:ny-10],[x+RR(R,4,9),dd>0?ny-10:wy]);dd=-dd;}clipIn(s,[st],nest,sol.slice(0,-1));
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,8,9),1));
  // reflection strokes of the nest
  for(var r=0;r<3;r++)bg.push([[cx-50+r*8,wy+6+r*6],[cx+50-r*8,wy+6+r*6]]);
  reedBed(bg,R,4,296,wy,RR(R,60,80),RR(R,100,130),RI(R,9,12));
  return fin(s,R,bg,sol,wy);});

S('Chough on a sea cliff',['Red Bill on the Headland','Thrift and Wind','Edge of the Island','Black Against the Sea','Tumbler on the Updraft'],function(R){
  var s=[],sol=[],f=sgn(R),ex=150+f*RR(R,30,50),gy=RR(R,128,136);
  var x=150-f*RR(R,10,30),sz=RR(R,24,28),b=gy-2;
  // curved red bill and black bird
  var hc=[x+f*sz*0.95,b-sz*1.95],bl=sz*0.9;
  var bill=[[hc[0]+f*sz*0.3,hc[1]-3]].concat(quad([hc[0]+f*sz*0.3,hc[1]-3],[hc[0]+f*(sz*0.3+bl*0.6),hc[1]-4],[hc[0]+f*(sz*0.3+bl),hc[1]+8],10).slice(1)).concat(quad([hc[0]+f*(sz*0.3+bl),hc[1]+8],[hc[0]+f*(sz*0.3+bl*0.5),hc[1]+1],[hc[0]+f*sz*0.3,hc[1]+3],10).slice(1));
  LY(s,sol,bill,0);
  var body=birdS(s,sol,R,x,b,sz,f,{bl:0.01,wg:1.3});clipIn(s,[hatch(body,1.4,-f*25)],body,sol.slice(0,-1).concat([EP(hc[0],hc[1],sz*0.5,sz*0.5)]));
  // thrift clumps on the turf
  for(var i=0;i<RI(R,3,5);i++){var tx=RR(R,10,ex-10)*(f>0?1:1),tb=gy;tx=f>0?RR(R,10,ex-14):RR(R,ex+14,290);var c=EP(tx,tb-9,4,4);LY(s,sol,c,1,0);s.push([[tx,tb-5],[tx,tb]]);}
  // cliff: turf top, rock face falling to the sea on the open side
  var sea=RR(R,92,100);
  var cliff=f>0?[[4,gy],[ex,gy],[ex+8,gy+14],[ex+4,gy+30],[ex+16,gy+44],[ex+12,196],[4,196]]:[[296,gy],[ex,gy],[ex-8,gy+14],[ex-4,gy+30],[ex-16,gy+44],[ex-12,196],[296,196]];
  LY(s,sol,cliff,0);s.push(tufts(f>0?4:ex,f>0?ex:296,gy,4,R));
  var cr=[];var face=f>0?[[ex-30,gy+6],[ex+8,gy+14],[ex+4,gy+30],[ex+16,gy+44],[ex+12,196],[ex-40,196]]:[[ex+30,gy+6],[ex-8,gy+14],[ex-4,gy+30],[ex-16,gy+44],[ex-12,196],[ex+40,196]];
  clipIn(s,[hatch(face,2.2,f*70)],cliff);clipIn(s,[hatch(cliff,RR(R,3.4,4),-f*35)],cliff,[face]);
  var bg=[];bg.push([[4,sea],[296,sea]]);bg.push(waterS(R,4,296,sea+4,195,RR(R,5,6),1.1));
  // far headland
  var hx=f>0?296:4;bg.push([[hx,sea],[hx-f*30,sea-12],[hx-f*60,sea-14],[hx-f*84,sea]]);
  return fin(s,R,bg,sol,sea);});

S('Chaffinch on a hawthorn twig',['Pink Breast, Grey Cap','May Blossom Gone','Wing Bars in the Hedge','Spink, Spink','Among the Haws'],function(R){
  var s=[],sol=[],f=sgn(R),y0=RR(R,128,140),y1=RR(R,96,112),sz=RR(R,28,31);
  var x=150+f*RR(R,-6,14),by=y0+(y1-y0)*(x-4)/292;
  var body=birdS(s,sol,R,x,by,sz,f,{bl:0.32,wg:sz*0.16});
  // white wing bars
  s.push([[x-f*sz*0.1,by-sz*1.45],[x-f*sz*0.9,by-sz*1.3]]);s.push([[x-f*sz*0.3,by-sz*1.15],[x-f*sz*1.0,by-sz*1.05]]);
  // breast shading
  shX(s,sol,body,x+f*sz*0.2,x+f*sz*1.2,1.5,f*70);
  // haws and leaves
  for(var i=0;i<RI(R,11,14);i++){var t=RR(R,0.04,0.96),px=4+292*t,py=y0+(y1-y0)*t;if(Math.abs(px-x)<sz*1.8)continue;var d=sgn(R);
    if(R()<0.55){var c=[px+RR(R,-3,3),py+RR(R,7,10)];s.push([[px,py],c]);LY(s,sol,EP(c[0],c[1]+3,3.4,3.6),1,0);LY(s,sol,EP(c[0]+5,c[1]+5,3.2,3.4),1,0);}
    else{var tip=[px+d*RR(R,10,16),py-RR(R,10,18)];var L=lens([px,py],tip,4.5);LY(s,sol,L,0);s.push([[px,py],tip]);s.push(lens(lerp([px,py],tip,0.4),[tip[0]+d*5,tip[1]+2],2));}}
  var tw=tube([[4,y0],[150,(y0+y1)/2+2],[296,y1]],function(u){return 3.2-1.2*u;});LY(s,sol,tw.P,1,20);
  // thorns
  for(var k=1;k<11;k++){var p=[4+k*27,y0+(y1-y0)*(k*27)/292];s.push([[p[0],p[1]-2],[p[0]+5,p[1]-8],[p[0]+3,p[1]-2]]);}
  behind(s,[rows(4,296,6,194,RR(R,6,7.5))],sol);return s;});

S('Dipper on a stream rock',['White Bib, Fast Water','Bobbing on the Boulder','Walks Under the River','Spray and Song','Upland Beck'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-20,10),rt=RR(R,126,134),sz=RR(R,24,27);
  var body=birdS(s,sol,R,cx,rt,sz,f,{bl:0.32,wg:1.5});
  // dark back except the white bib
  var bib=EP(cx+f*sz*0.8,rt-sz*1.5,sz*0.55,sz*0.6);clipIn(s,[hatch(body,1.5,-f*30)],body,sol.slice(0,-1).concat([bib,EP(cx+f*sz*0.95,rt-sz*1.95,sz*0.5,sz*0.5)]));s.push(poly(bib));
  var rock=blob([[cx-60,rt+30],[cx-48,rt+2],[cx-10,rt-2],[cx+36,rt],[cx+56,rt+24],[cx+30,rt+38],[cx-30,rt+38]],5);LY(s,sol,rock,0);
  clipIn(s,[hatch(rock,2,f*50)],rock,sol.slice(0,-1).concat([EP(cx-10,rt+8,30,8)]));
  // other rocks
  [[RR(R,30,60),RR(R,150,160),24],[RR(R,230,270),RR(R,146,156),22],[RR(R,190,220),RR(R,172,180),18]].forEach(function(r){var P=blob([[r[0]-r[2],r[1]+8],[r[0]-r[2]*0.6,r[1]-r[2]*0.4],[r[0]+r[2]*0.5,r[1]-r[2]*0.45],[r[0]+r[2],r[1]+6],[r[0],r[1]+12]],4);LY(s,sol,P,2.2,-f*40);});
  // rushing water: wave rows with foam scallops at rocks
  var bg=[];bg.push(waterS(R,4,296,RR(R,112,118),195,RR(R,5.6,6.4),1.6));
  bg.push(scallopRows(cx-70,cx+70,rt+36,rt+44,6,2));
  // far bank with alders
  var by=RR(R,104,110);bg.push([[4,by],[296,by]]);
  for(var i=0;i<RI(R,3,5);i++)treeR(bg,R,RR(R,14,286),by,RR(R,14,22),2.6);
  return fin(s,R,bg,sol,by);});

S('Loon on a still lake',['Necklace of White','Low in the Water','North Woods Calm','Checkered Back','A Call Across the Lake'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,128,136),cx=150+f*RR(R,-20,14);
  var hc=[cx+f*44,wy-34],head=blob([[hc[0]-f*9,hc[1]+2],[hc[0]-f*6,hc[1]-8],[hc[0]+f*5,hc[1]-9],[hc[0]+f*11,hc[1]-3],[hc[0]+f*8,hc[1]+5]],5);
  var bill=[[hc[0]+f*8,hc[1]-4],[hc[0]+f*30,hc[1]+1],[hc[0]+f*8,hc[1]+3]];LY(s,sol,bill,0);s.push([[hc[0]+f*10,hc[1]],[hc[0]+f*28,hc[1]+1]]);
  eye(s,hc[0]+f*4,hc[1]-3,1.8);LY(s,sol,head,0);clipIn(s,[hatch(head,1.2,f*25)],head,sol.slice(0,-1).concat([EP(hc[0]+f*4,hc[1]-3,3,3)]));
  var neck=[[hc[0]-f*8,hc[1]],[hc[0]+f*6,hc[1]+4],[cx+f*34,wy-12],[cx+f*14,wy-14]];LY(s,sol,neck,0);
  // necklace bars
  var nb=[],d=1;for(var y=hc[1]+8;y<wy-14;y+=2.2){var a=lerp(neck[0],neck[3],(y-hc[1])/(wy-14-hc[1])),b=lerp(neck[1],neck[2],(y-hc[1])/(wy-14-hc[1]));nb.push(d>0?a:b,d>0?b:a);d=-d;}
  clipIn(s,[nb],neck,sol.slice(0,-1));
  var body=blob([[cx+f*40,wy-6],[cx+f*22,wy-18],[cx-f*20,wy-20],[cx-f*52,wy-10],[cx-f*56,wy-2],[cx+f*30,wy+1]],6);
  LY(s,sol,body,0);var ch=[],dd=1;for(var x=cx-56;x<cx+44;x+=4.2){ch.push([x,wy-20+((x-cx)/4.2%2?1:0)],[x,wy-4]);}
  clipIn(s,[rows(cx-60,cx+50,wy-19,wy-2,3.4),zz(cx-58,cx+46,wy-20,wy-3,4.4)],body,sol.slice(0,-1));
  var bg=[];bg.push([[4,wy],[296,wy]]);
  // reflection under the bird
  for(var r=0;r<5;r++)bg.push(wave(cx-50+r*6,cx+46-r*6,wy+4+r*4,0.8,10,r));
  bg.push(rows(4,296,wy+6,195,RR(R,5.5,6.5)));
  var sh=RR(R,100,108);bg.push([[4,sh],[296,sh]]);for(var p=0;p<RI(R,5,7);p++){pineT(bg,RR(R,6,294),sh,RR(R,0.7,1.25),2.6);}
  hills(bg,R,sh,RR(R,22,34),RR(R,4,5),[],30);
  return fin(s,R,bg,sol,sh);});

S('Red-bellied piranha',['Underbite, River Silver','Flash in the Flooded Forest','All Teeth, No Hurry','Red Belly Turning','Shoal Out of Sight'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-12,10),cy=RR(R,92,104),L=RR(R,80,90);
  var n=[cx+f*L*0.6,cy+6],tl=[cx-f*L*0.5,cy],F=fishP(n,tl,RR(R,32,36),0.6);
  // jaw with teeth
  var jaw=[];for(var i=0;i<6;i++)jaw.push([n[0]-f*i*3,cy+10+(i%2?0:-3)]);s.push(jaw);
  eye(s,n[0]-f*14,cy-6,4.2);s.push(arc(n[0]-f*14,cy-6,6.5,6.5,0,TAU));
  s.push(quad([n[0]-f*30,cy-18],[n[0]-f*38,cy],[n[0]-f*28,cy+22]));
  // fins
  var ux=-f,tf=tailF(tl,ux,0,RR(R,30,34));finR(s,sol,tf,tl,10);
  var dr=[cx-f*4,cy-20];finR(s,sol,[[dr[0]+f*10,dr[1]+4],[dr[0]-f*2,dr[1]-16],[dr[0]-f*22,dr[1]-10],[dr[0]-f*18,dr[1]+6]],[dr[0]-f*4,dr[1]+4],7);
  var an=[cx-f*14,cy+16];finR(s,sol,[[an[0]+f*14,an[1]-2],[an[0]+f*6,an[1]+14],[an[0]-f*24,an[1]+12],[an[0]-f*24,an[1]-6]],[an[0]-f*6,an[1]-2],8);
  var pf=[n[0]-f*28,cy+10];finR(s,sol,[pf,[pf[0]-f*14,pf[1]+10],[pf[0]-f*18,pf[1]+4]],pf,4);
  LY(s,sol,F.P,0);
  // scales on top half, red belly shading below
  var belly=RP(cx-L,cy+8,cx+L,cy+40);clipIn(s,[scallopRows(cx-L*0.6,cx+L*0.5,cy-24,cy+6,5,3.6)],F.P,sol.slice(0,-1).concat([belly,EP(n[0]-f*14,cy-6,8,8)]));
  clipIn(s,[hatch(belly,1.6,f*60)],F.P,sol.slice(0,-1).concat([EP(n[0]-f*12,cy+4,14,10)]));
  // flooded forest roots and leaf litter
  var bed=RR(R,178,184);for(var k=0;k<RI(R,3,4);k++){var rx=pick(R,[RR(R,10,40),RR(R,260,290),RR(R,40,70),RR(R,230,260)]);var P=RP(rx-5,4,rx+5,bed);LY(s,sol,P,2.4,90);
    s.push(quad([rx-5,bed-20],[rx-16,bed-6],[rx-24,bed]));s.push(quad([rx+5,bed-18],[rx+16,bed-6],[rx+26,bed]));}
  return underwater(s,R,sol,bed);});

S('Hen harrier over the heather',['Grey Ghost, Low','Quartering the Moor','Black Wingtips','Skimming the Ling','Late Light, Upland'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-10,10),cy=RR(R,74,86),sp=RR(R,116,126),up=RR(R,26,34);
  // head and tail
  var hc=[cx+f*16,cy+2];var bill=[[hc[0]+f*6,hc[1]-2],[hc[0]+f*12,hc[1]+2],[hc[0]+f*5,hc[1]+3]];LY(s,sol,bill,0);eye(s,hc[0]+f*2,hc[1]-1,1.5);
  LY(s,sol,EP(hc[0],hc[1],8,7),0);
  var body=blob([[cx+f*14,cy-5],[cx-f*8,cy-6],[cx-f*28,cy],[cx-f*8,cy+8],[cx+f*14,cy+7]],5);LY(s,sol,body,0);
  var tail=[[cx-f*24,cy-3],[cx-f*52,cy-7],[cx-f*54,cy+6],[cx-f*24,cy+3]];LY(s,sol,tail,0);clipIn(s,[rows(cx-60,cx-20,cy-6,cy+6,2.6)],tail,sol.slice(0,-1));
  // two wings in a shallow V with fingered tips
  [-1,1].forEach(function(w){var root=[cx-f*2,cy],tip=[cx+w*sp*0.85-f*10,cy-up],P=[root,[root[0]+w*sp*0.35,cy-up*0.7-6],tip];
    var fing=[];for(var k=0;k<5;k++){fing.push([tip[0]-w*k*4,tip[1]+k*4],[tip[0]+w*6-w*k*4,tip[1]+k*4+2]);}
    var trail=[[tip[0]-w*18,tip[1]+24],[root[0]+w*sp*0.4,cy+18],[root[0],cy+8]];
    var W=P.concat(fing).concat(trail);LY(s,sol,W,0);
    var tipP=[[tip[0]-w*24,tip[1]-1],[tip[0]+w*8,tip[1]],[tip[0]+w*6,tip[1]+20],[tip[0]-w*24,tip[1]+20]];clipIn(s,[hatch(tipP,1.3,w*60)],W,sol.slice(0,-1));
    clipIn(s,[hatch(W,4,w*-20)],W,sol.slice(0,-1).concat([tipP]));});
  // heather: rows of bumpy clumps
  var gy=RR(R,138,146),bg=[];for(var y=gy,h=6;y<196;y+=h*1.1,h*=1.16){var b=bumps(4,296,y,h*0.7,h*1.6);if(((y-gy)|0)%2)b.reverse();bg.push(b);}
  hatch([[4,gy],[296,gy],[296,196],[4,196]],RR(R,4,5),RR(R,20,40)).forEach(function(st){bg.push(st);});
  hills(bg,R,gy,RR(R,26,40),RR(R,3.2,4),[],RR(R,-30,-10));
  return fin(s,R,bg,sol,gy-10);});

S('Duck decoys on a shelf',['Carved and Painted','Three That Never Fly','Cedar Mallards','Waiting for Autumn','Lined Up by the Window'],function(R){
  var s=[],sol=[],ty=RR(R,138,146),n=3,f=sgn(R);
  for(var i=0;i<n;i++){var x=60+i*90+RR(R,-6,6),ff=R()<0.7?f:-f,sz=RR(R,0.95,1.1),b=ty;
    var hc=[x+ff*24*sz,b-38*sz];var bill=[[hc[0]+ff*6,hc[1]-1],[hc[0]+ff*18*sz,hc[1]+3],[hc[0]+ff*16*sz,hc[1]+6],[hc[0]+ff*6,hc[1]+5]];LY(s,sol,bill,0);
    eye(s,hc[0]+ff*2,hc[1]-2,1.7);var head=EP(hc[0],hc[1],10*sz,8.5*sz);LY(s,sol,head,0);
    var dk=i%2===0;if(dk)clipIn(s,[hatch(head,1.3,ff*30)],head,sol.slice(0,-1).concat([EP(hc[0]+ff*2,hc[1]-2,3,3)]));
    var neck=[[hc[0]-ff*7,hc[1]+3],[hc[0]+ff*5,hc[1]+6],[x+ff*22*sz,b-22*sz],[x+ff*4,b-24*sz]];LY(s,sol,neck,0);
    if(dk)s.push([[hc[0]-ff*7,hc[1]+9],[hc[0]+ff*6,hc[1]+10]]);
    var body=blob([[x+ff*34*sz,b-12*sz],[x+ff*20*sz,b-25*sz],[x-ff*20*sz,b-25*sz],[x-ff*40*sz,b-20*sz],[x-ff*38*sz,b-8*sz],[x+ff*24*sz,b-2]],6);
    LY(s,sol,body,0);var wing=blob([[x+ff*14*sz,b-20*sz],[x-ff*16*sz,b-23*sz],[x-ff*36*sz,b-16*sz],[x-ff*6,b-9*sz]],4);
    behind(s,[OP(wing)],sol.slice(0,-1));clipIn(s,[hatch(wing,RR(R,1.4,2),ff*35)],wing,sol.slice(0,-1));
    s.push(rows(x-ff*30*sz,x+ff*28*sz,b-3,b-1,2).slice(0,4));}
  // shelf brackets
  var sh=RP(4,ty,296,ty+7);LY(s,sol,sh,0);[40,260].forEach(function(bx){var P=[[bx,ty+7],[bx+6,ty+7],[bx+6,ty+34],[bx,ty+12]];LY(s,sol,P,1.4,90);});
  var bg=[];bg.push(rows(4,296,ty+12,196,RR(R,9,11)));
  var k=pick(R,['stripes','planks']);if(k==='stripes')A(bg,hatchEO([RP(4,4,296,ty)],RR(R,6,7.5),90));else bg.push(rows(4,296,8,ty-4,RR(R,8.5,10)));
  // window frame on the wall
  var wx=pick(R,[RR(R,20,50),RR(R,200,230)]);bg.push(rect(wx,22,wx+72,ty-14));bg.push([[wx+36,22],[wx+36,ty-14]]);bg.push([[wx,(22+ty-14)/2],[wx+72,(22+ty-14)/2]]);
  behind(s,bg,sol.concat([RP(wx+2,24,wx+70,ty-16)]));return s;});

S('Coat hooks in a hallway',['Back From the Rain','Scarf, Cap, Coat','Five Pegs, Four Taken','Front Door Side','Muddy Boots Below'],function(R){
  var s=[],sol=[],ry=RR(R,40,46),fy=RR(R,176,182);
  var xs=[44,96,150,204,256];
  // coat on hook 2
  var c=xs[1]+RR(R,-3,3),coat=[[c-6,ry+8],[c-30,ry+26],[c-34,ry+110],[c+34,ry+112],[c+30,ry+26],[c+6,ry+8]];
  LY(s,sol,coat,0);s.push([[c,ry+10],[c-6,ry+112]]);for(var b=0;b<4;b++)LY(s,sol,EP(c-2,ry+30+b*20,2,2),0);
  LY(s,sol,RP(c-28,ry+70,c-12,ry+84),0);LY(s,sol,RP(c+10,ry+70,c+26,ry+84),0);
  clipIn(s,[hatch(coat,3,70),hatch(coat,3,-70)],coat,sol.filter(function(P){return P!==coat;}));
  // striped scarf on hook 4
  var sc=xs[3],sf=[[sc-6,ry+6],[sc-14,ry+90],[sc-4,ry+92],[sc,ry+16],[sc+4,ry+92],[sc+14,ry+88],[sc+6,ry+6]];
  LY(s,sol,sf,0);clipIn(s,[hatch(RP(sc-20,ry+20,sc+20,ry+94),5,0)],sf,sol.slice(0,-1));
  for(var t=0;t<4;t++){s.push([[sc-13+t*2.5,ry+90],[sc-14+t*2.5,ry+98]]);s.push([[sc+5+t*2.5,ry+91],[sc+6+t*2.5,ry+98]]);}
  // cap on hook 5
  var cp=xs[4],cap=[[cp-18,ry+18]].concat(arc(cp,ry+18,18,14,PI,TAU).slice(1)).concat([[cp+26,ry+20],[cp+26,ry+22],[cp-18,ry+20]]);LY(s,sol,cap,1.6,0);
  // umbrella on hook 1
  var u=xs[0],ub=[[u,ry+8]].concat(arc(u+6,ry+8,6,5,PI,TAU).slice(1)).concat([[u+12,ry+8],[u+10,ry+14],[u+14,ry+92],[u-2,ry+92],[u+4,ry+14]]);LY(s,sol,ub,0);
  clipIn(s,[zz(u-4,u+16,ry+16,ry+92,4)],ub,sol.slice(0,-1));s.push([[u+6,ry+92],[u+6,ry+108]]);
  // hooks and rail
  xs.forEach(function(x){s.push([[x,ry+2]].concat(arc(x,ry+8,4,6,-PI/2,PI/2)).concat([[x-3,ry+12]]));});
  var rail=RP(20,ry-6,280,ry+4);LY(s,sol,rail,1.6,0);
  // boots on the floor
  [[RR(R,120,140),1],[RR(R,170,190),1]].forEach(function(bt){var x=bt[0],P=[[x,fy-40],[x+14,fy-40],[x+14,fy-10],[x+30,fy-6],[x+30,fy],[x-2,fy]];LY(s,sol,P,2,90);s.push([[x-2,fy-3],[x+30,fy-3]]);});
  // wainscot and walls
  var bg=[];var dy=RR(R,120,128);bg.push([[4,dy],[296,dy]]);bg.push(zz(4,296,dy+2,fy-8,RR(R,10,13)));
  A(bg,hatchEO([RP(4,4,296,dy)],RR(R,7,8.5),pick(R,[90,45])));
  floorS(bg,R,fy,RI(R,12,15));behind(s,bg,sol);return s;});

S('Old key in a keyhole',['Turned Twice','Brass Plate, Oak Door','Locked From Inside','The Last Room','Iron Bow, Long Shank'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+f*RR(R,-36,-20),cy=RR(R,98,106);
  // key: bow loops, shank, bit (in the keyhole), with a tag on a string
  var kb=[cx+f*66,cy];
  var bow=EP(kb[0]+f*12,cy,16,16);var inner=[EP(kb[0]+f*12,cy-6,4.5,4.5),EP(kb[0]+f*12,cy+6,4.5,4.5),EP(kb[0]+f*6,cy,4,4),EP(kb[0]+f*18,cy,4,4)];
  var tagC=[kb[0]+f*28,cy+40],tag=rot([[tagC[0]-12,tagC[1]-8],[tagC[0]+12,tagC[1]-8],[tagC[0]+16,tagC[1]],[tagC[0]+12,tagC[1]+8],[tagC[0]-12,tagC[1]+8]],tagC[0],tagC[1],f*0.4);
  LY(s,sol,tag,0);s.push(rows(tagC[0]-8,tagC[0]+8,tagC[1]-3,tagC[1]+3,3));s.push(quad([kb[0]+f*20,cy+12],[kb[0]+f*30,cy+28],tag[0]));
  inner.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,bow,0);HX(s,[bow].concat(inner),1.4,f*40);
  var sh=RP(Math.min(cx,kb[0]-f*2),cy-3.2,Math.max(cx,kb[0]-f*2),cy+3.2);LY(s,sol,sh,1.2,0);
  LY(s,sol,RP(kb[0]-f*8-3,cy-6,kb[0]-f*8+3,cy+6),0);
  // escutcheon plate
  var pl=blob([[cx,cy-44],[cx+22,cy-30],[cx+26,cy],[cx+22,cy+30],[cx,cy+44],[cx-22,cy+30],[cx-26,cy],[cx-22,cy-30]],5);
  LY(s,sol,EP(cx,cy-34,2.4,2.4),0);LY(s,sol,EP(cx,cy+34,2.4,2.4),0);
  var hl=EP(cx,cy-5,6,6);LY(s,sol,hl,0.9,0);LY(s,sol,[[cx-3,cy],[cx-6,cy+18],[cx+6,cy+18],[cx+3,cy]],0.9,0);
  LY(s,sol,pl,0);s.push(scallop(cx,cy,19,36,10,0.06));clipIn(s,[hatch(pl,1.8,f*60)],pl,sol.slice(0,-1).concat([EP(cx,cy,20,37)]));
  // door: panels, moulding, wood grain
  var bg=[];var px0=pick(R,[RR(R,14,24)]),pW=RR(R,74,86);
  [[cx-130,16,cx-40,90],[cx-130,108,cx-40,188],[cx+40,16,cx+140,90],[cx+40,108,cx+140,188]].forEach(function(q){var x0=Math.max(4,q[0]),x1=Math.min(296,q[2]);if(x1-x0<10)return;bg.push(rect(x0,q[1],x1,q[3]));bg.push(rect(x0+5,q[1]+5,x1-5,q[3]-5));});
  var gr=[],d=1;for(var x=6;x<296;x+=RR(R,4,6)){var w=[];for(var y=6;y<=194;y+=4)w.push([x+1.4*Math.sin(y/17+x),y]);if(d<0)w.reverse();A(gr,w);d=-d;}bg.push(gr);
  behind(s,bg,sol);return s;});

S('Bicycle bell on handlebars',['Ring Twice at the Corner','Chrome Dome','Basket Full of Market','Thumb on the Lever','Morning Ride'],function(R){
  var s=[],sol=[],f=sgn(R),hy=RR(R,58,66),bx=150+f*RR(R,24,40);
  // bell: dome with spiral shine, lever and clamp
  var bc=[bx,hy-16],dome=EP(bc[0],bc[1],22,20);
  var lever=[[bc[0]-f*14,bc[1]+12],[bc[0]-f*30,bc[1]+22],[bc[0]-f*32,bc[1]+18],[bc[0]-f*16,bc[1]+8]];LY(s,sol,lever,1,0);
  LY(s,sol,EP(bc[0],bc[1]-1,3,3),0);s.push(spiral(bc[0],bc[1],5,18,4.2,R()*6));LY(s,sol,dome,0);
  LY(s,sol,RP(bc[0]-6,hy-2,bc[0]+6,hy+8),1.2,90);
  // grip with ridges, brake lever
  var gx=f>0?236:64,grip=RP(Math.min(gx,gx+f*58),hy-7,Math.max(gx,gx+f*58),hy+7);LY(s,sol,grip,0);clipIn(s,[zz(Math.min(gx,gx+f*58),Math.max(gx,gx+f*58),hy-7,hy+7,2.6)],grip,sol.slice(0,-1));
  var bl=[[gx-f*6,hy+4],[gx+f*44,hy+18],[gx+f*46,hy+14],[gx-f*2,hy-2]];LY(s,sol,bl,0);
  s.push(cubic([gx-f*4,hy+2],[gx-f*30,hy+30],[gx-f*60,hy+50],[gx-f*80,hy+40],20));
  // bar
  var bar=[[f>0?4:296,hy-6],[gx,hy-6],[gx,hy+6],[f>0?4:296,hy+6]];LY(s,sol,bar,0);clipIn(s,[hatch(RP(4,hy+2,296,hy+6),1.2,0)],bar,sol.slice(0,-1));
  // stem going down and the wicker basket below
  var st=150-f*RR(R,40,56),stem=RP(st-6,hy+6,st+6,hy+30);LY(s,sol,stem,1.6,90);
  var bt=hy+28,basket=[[st-70,bt],[st+70,bt],[st+60,bt+80],[st-60,bt+80]];
  for(var i=0;i<RI(R,3,4);i++){var lx=st-50+i*30+RR(R,-5,5);var lv=lens([lx,bt+2],[lx+RR(R,-10,10),bt-RR(R,18,26)],5);LY(s,sol,lv,0);s.push([[lx,bt+2],lv[Math.floor(lv.length/2)]]);}
  LY(s,sol,RP(st-72,bt-4,st+72,bt+3),0);
  LY(s,sol,basket,0);wicker39(s,sol.slice(0,-1),basket,st-72,st+72,bt+3,bt+80,5,8);
  behind(s,[rows(4,296,6,194,RR(R,6.5,8))],sol);return s;});

S('Toy tin drum',['Rat-a-Tat','Christmas Morning Noise','Red Hoops, Gold Cords','Sticks Crossed on Top','Parade Round the Table'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,168,176),cx=150+f*RR(R,-20,10),rx=RR(R,56,62),h=RR(R,62,70),ry=rx*0.3;
  // sticks crossed on the top
  var top=ty-h;[[-1,0.35],[1,-0.3]].forEach(function(k){var a=[cx+k[0]*rx*0.9,top+k[1]*10-4],b=[cx-k[0]*rx*0.2,top-k[1]*6-32];var T=tube([a,b],function(u){return 2.4-0.8*u;});LY(s,sol,T.P,0);LY(s,sol,EP(b[0],b[1],3.2,3.2),0);});
  // drum body: hoops and zigzag cords
  var head=EP(cx,top,rx,ry);LY(s,sol,head,0);
  var hoop1=[[cx-rx,top]].concat(arc(cx,top,rx,ry,PI,0).reverse()).concat([[cx+rx,top+8]]).concat(arc(cx,top+8,rx,ry,0,PI)).concat([[cx-rx,top]]);
  var side=[[cx-rx,top],[cx-rx,ty]].concat(arc(cx,ty,rx,ry,PI,0)).concat([[cx+rx,ty],[cx+rx,top]]);
  LY(s,sol,hoop1,1.2,0);var hoop2=[[cx-rx,ty-9]].concat(arc(cx,ty-9,rx,ry,PI,0)).concat([[cx+rx,ty]]).concat(arc(cx,ty,rx,ry,0,PI));LY(s,sol,hoop2,1.2,0);
  LY(s,sol,side,0);var cz=[],d=1;for(var i=0;i<=10;i++){var a=PI-i*PI/10,x=cx+rx*Math.cos(a)*0.98;cz.push([x,(d>0?top+8+ry*Math.sin(a)*0.98:ty-9+ry*Math.sin(a)*0.98)]);d=-d;}
  s.push(cz);clipIn(s,[hatch(side,RR(R,2.4,3),90)],side,sol.slice(0,-1));
  // a spinning top and a ball beside it
  var bx=cx+f*(rx+40),bb=EP(bx,ty-14,14,14);LY(s,sol,bb,0);s.push(arc(bx,ty-14,14,5,0,PI));clipIn(s,[hatch(EP(bx+f*6,ty-10,10,12),1.4,f*50)],bb,sol.slice(0,-1));
  var tx=cx-f*(rx+34),tp=[[tx,ty],[tx-14,ty-18],[tx-10,ty-26],[tx+10,ty-26],[tx+14,ty-18]];LY(s,sol,[[tx-2,ty-26],[tx-2,ty-36],[tx+2,ty-36],[tx+2,ty-26]],0);LY(s,sol,tp,0);clipIn(s,[rows(tx-16,tx+16,ty-24,ty-4,3.2)],tp,sol.slice(0,-1));
  return wallT(s,R,ty,sol);});

S('Cocktail shaker and glasses',['Shaken, Then Poured','Two Coupes Waiting','Frost on the Steel','Ice in the Tin','Before the Party'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,170,178),sx=150-f*RR(R,30,46);
  // two coupe glasses
  [sx+f*80,sx+f*136].forEach(function(gx,i){var b=ty-2,bw=RR(R,20,23),stem=RR(R,34,40),cy=b-stem;
    LY(s,sol,EP(gx,b-1.5,13,3),0);LY(s,sol,RP(gx-1.6,cy,gx+1.6,b-2),0);
    var bowl=[[gx-bw,cy-16]].concat(quad([gx-bw,cy-16],[gx-bw*0.8,cy+2],[gx,cy+1],10).slice(1)).concat(quad([gx,cy+1],[gx+bw*0.8,cy+2],[gx+bw,cy-16],10).slice(1));
    LY(s,sol,EP(gx,cy-16,bw,4),0);LY(s,sol,bowl,0);clipIn(s,[rows(gx-bw,gx+bw,cy-10,cy,2)],bowl,sol.slice(0,-1));
    if(i===0){var ch=[gx+bw*0.4,cy-20];s.push([[gx+bw*0.2,cy-8],ch]);LY(s,sol,EP(ch[0],ch[1]-3,3.4,3.4),1,0);}});
  // shaker: cap, strainer top, body with frost dots
  var w=RR(R,24,27),h=RR(R,96,104),b=ty-2;
  var body=[[sx-w*0.9,b-h*0.55],[sx-w,b],[sx+w,b],[sx+w*0.9,b-h*0.55]];
  var mid=[[sx-w*0.92,b-h*0.55],[sx-w*0.7,b-h*0.78],[sx+w*0.7,b-h*0.78],[sx+w*0.92,b-h*0.55]];
  var cap=[[sx-w*0.32,b-h*0.78],[sx-w*0.3,b-h],[sx+w*0.3,b-h],[sx+w*0.32,b-h*0.78]];
  LY(s,sol,EP(sx,b-h,w*0.3,2.2),0);LY(s,sol,cap,1.2,90);LY(s,sol,mid,0);s.push(rows(sx-w*0.6,sx+w*0.6,b-h*0.74,b-h*0.6,3.4));
  LY(s,sol,RP(sx-w*0.94,b-h*0.57,sx+w*0.94,b-h*0.53),0);LY(s,sol,body,0);
  shX(s,sol.slice(0,-1),body,sx+f*w*0.35,sx+f*w,1.3,90);s.push([[sx-f*w*0.3,b-h*0.5],[sx-f*w*0.35,b-4]]);
  // lemon halves and a jigger
  var lx=sx-f*RR(R,52,60);var lm=arc(lx,ty-1,14,13,PI,TAU);LY(s,sol,lm.concat([[lx-14,ty-1]]),0);s.push(arc(lx,ty-1,10,9,PI,TAU));
  for(var k=1;k<6;k++)s.push([[lx,ty-1],[lx+10*Math.cos(PI+k*PI/6),ty-1+9*Math.sin(PI+k*PI/6)]]);
  var jx=sx-f*RR(R,24,30);LY(s,sol,[[jx-7,ty-22],[jx+7,ty-22],[jx+2,ty-12],[jx+7,ty-2],[jx-7,ty-2],[jx-2,ty-12]],1.2,0);
  return wallT(s,R,ty,sol);});

S('Copper jelly mould',['Fluted for Sunday','Turned Out Whole','Hung on the Range','Grandmother\'s Mould','Copper, Polished'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,172,178),cx=150+f*RR(R,20,34);
  // the jelly turned out on a plate
  var jx=cx-f*RR(R,96,106),pw=RR(R,40,44);
  var jl=[];var n=8,jw=RR(R,28,32),jh=RR(R,40,46),jb=ty-6;
  var Jp=[[jx-jw,jb]];for(var i=0;i<=n;i++){var t=i/n,x=jx-jw+2*jw*t;Jp.push([x,jb-jh*0.75-Math.sin(t*PI)*jh*0.25-(i%2?3:0)]);}Jp.push([jx+jw,jb]);
  LY(s,sol,EP(jx,jb-jh-2,6,3),0);LY(s,sol,Jp,0);clipIn(s,[zz(jx-jw,jx+jw,jb-jh,jb,jw/4)],Jp,sol.slice(0,-1));
  clipIn(s,[hatch(RP(jx+f*jw*0.2,jb-jh-4,jx+f*jw,jb),1.3,f*70)],Jp,sol.slice(0,-1));
  plateS(s,sol,jx,ty-3,pw);
  // the mould upside-down beside it: domed, fluted, with a rim
  var mw=RR(R,40,44),mh=RR(R,54,60),mb=ty-2;
  var rim=EP(cx,mb-3,mw+6,6);
  var dome=[[cx-mw,mb-4]].concat(cubic([cx-mw,mb-4],[cx-mw,mb-mh*0.8],[cx-mw*0.4,mb-mh],[cx,mb-mh],18).slice(1)).concat(cubic([cx,mb-mh],[cx+mw*0.4,mb-mh],[cx+mw,mb-mh*0.8],[cx+mw,mb-4],18).slice(1));
  LY(s,sol,EP(cx,mb-mh-3,8,3.2),0);LY(s,sol,dome,0);
  var fl=[],d=1;for(var k=1;k<10;k++){var x=cx-mw+k*2*mw/10,top=interpY(dome,x)+2;fl.push(d>0?[x,mb-4]:[x,top],d>0?[x,top]:[x,mb-4]);d=-d;}
  clipIn(s,[fl],dome,sol.slice(0,-1));shX(s,sol.slice(0,-1),dome,cx+f*mw*0.35,cx+f*mw,1.3,f*80);
  LY(s,sol,rim,0);
  // spoon
  var sp=[cx+f*(mw+18),ty-2];LY(s,sol,EP(sp[0],sp[1]-4,8,3.4),0);s.push([[sp[0]+f*8,sp[1]-4],[sp[0]+f*44,sp[1]-8]]);
  return wallT(s,R,ty,sol);});

S('Flour sieve over a bowl',['Sifting for Sponge','A Cloud of Flour','Mesh and Beech','Lighter Than Air','Baking Day'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,172,178),cx=150+f*RR(R,-10,10),bw=RR(R,62,68),bh=RR(R,44,50),bt=ty-bh;
  // sieve rim and mesh, tilted slightly, held above the bowl
  var sy=bt-RR(R,22,28),sw=RR(R,46,50),a=f*RR(R,0.08,0.16);
  var rimO=rot(EP(cx,sy,sw,12),cx,sy,a),rimI=rot(EP(cx,sy,sw-4,9.5),cx,sy,a);
  var hand=rot([[cx+f*sw,sy-2],[cx+f*(sw+46),sy-6],[cx+f*(sw+46),sy+2],[cx+f*sw,sy+3]],cx,sy,a);LY(s,sol,hand,1.4,0);
  var basket=rot([[cx-sw+3,sy]].concat(arc(cx,sy,sw-3,20,PI,0).reverse()).concat([[cx+sw-3,sy]]),cx,sy,a);
  LY(s,sol,rimI,0);LY(s,sol,rimO,0);HX(s,[rimO,rimI],1.4,90);
  LY(s,sol,basket,0);clipIn(s,[hatch(basket,2.2,45),hatch(basket,2.2,-45)],basket,sol.slice(0,-1));
  // falling flour: wavy streaks touching the sieve and the heap
  for(var i=0;i<6;i++){var x=cx-sw*0.6+i*sw*0.24;s.push(wave(0,1,0,0,1).length?[[x,sy+16],[x+1.5,sy+26],[x-1,bt+2],[x+0.5,bt+8]]:[]);}
  // bowl with heap of flour
  var heap=[[cx-bw*0.85,bt+4]].concat(quad([cx-bw*0.85,bt+4],[cx,bt-14],[cx+bw*0.85,bt+4],12).slice(1));LY(s,sol,heap,0);
  var bowl=[[cx-bw,bt]].concat(cubic([cx-bw,bt],[cx-bw,bt+bh*0.8],[cx-bw*0.5,ty-2],[cx,ty-2],16).slice(1)).concat(cubic([cx,ty-2],[cx+bw*0.5,ty-2],[cx+bw,bt+bh*0.8],[cx+bw,bt],16).slice(1));
  LY(s,sol,EP(cx,bt,bw,8),0);LY(s,sol,bowl,0);clipIn(s,[rows(cx-bw,cx+bw,bt+12,ty,RR(R,8,10))],bowl,sol.slice(0,-1));shX(s,sol.slice(0,-1),bowl,cx+f*bw*0.4,cx+f*bw,1.3,f*70);
  // eggs and a whisk
  var ex=cx-f*(bw+26);[[0,0],[f*18,2]].forEach(function(o){LY(s,sol,EP(ex+o[0],ty-12+o[1],9,12),0);});
  var wx=cx+f*(bw+16);var wh=[];for(var k=0;k<4;k++)wh.push(EP(wx+f*k*2,ty-10,22-k*3,7));wh.forEach(function(P){s.push(poly(P));});s.push([[wx-f*22,ty-10],[wx-f*52,ty-6]]);
  return wallT(s,R,ty,sol);});

S('Tea strainer over a cup',['Loose Leaf, Strained','Second Pot','Silver Mesh, China Cup','Four O\'Clock Pour','Leaves Left Behind'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,172,178),cx=150-f*RR(R,24,36),cw=RR(R,40,44),ch=RR(R,40,44),ct=ty-6-ch;
  // strainer resting across the cup
  var sw=RR(R,26,29),sy=ct-4;
  LY(s,sol,[[cx-f*sw,sy-2],[cx-f*(sw+34),sy-4],[cx-f*(sw+34),sy+2],[cx-f*sw,sy+3]],1.3,0);
  LY(s,sol,[[cx+f*sw,sy-2],[cx+f*(sw+12),sy-2],[cx+f*(sw+12),sy+2],[cx+f*sw,sy+3]],0);
  var bowl=[[cx-sw,sy]].concat(arc(cx,sy,sw,16,PI,0).reverse()).concat([[cx+sw,sy]]);LY(s,sol,EP(cx,sy,sw,4),0);LY(s,sol,bowl,0);
  clipIn(s,[hatch(bowl,1.8,40),hatch(bowl,1.8,-40)],bowl,sol.slice(0,-1));
  // teapot pouring from above, stream to the strainer
  var px=cx+f*RR(R,64,72),py=RR(R,50,56),pw=RR(R,30,34);
  var spout=tube(curve([[px-f*pw*0.7,py+6],[px-f*pw*1.2,py-2],[px-f*pw*1.7,py-10]],6),function(u){return 5-2.4*u;}).P;
  var tip=[px-f*pw*1.72,py-10];s.push([tip,[tip[0]-f*2,tip[1]+20],[cx+f*4,sy-4]]);
  LY(s,sol,spout,0);var pot=EP(px,py+4,pw,pw*0.82);LY(s,sol,EP(px,py-pw*0.82,4,3),0);LY(s,sol,EP(px,py-pw*0.62,pw*0.5,4),0);
  s.push(arc(px+f*pw*1.05,py+4,pw*0.45,pw*0.5,f>0?-PI/2:PI/2,f>0?PI/2:1.5*PI));
  LY(s,sol,pot,0);clipIn(s,[hatch(pot,RR(R,2.4,2.8),f*30)],pot,sol.slice(0,-1).concat([EP(px-f*pw*0.2,py+2,pw*0.45,pw*0.4)]));
  // cup and saucer
  LY(s,sol,EP(cx,ct,cw,7),0);s.push(rows(cx-cw*0.85,cx+cw*0.85,ct-2,ct+3,2.5));
  var cup=[[cx-cw,ct]].concat(quad([cx-cw,ct],[cx-cw*0.9,ty-6],[cx,ty-6],10).slice(1)).concat(quad([cx,ty-6],[cx+cw*0.9,ty-6],[cx+cw,ct],10).slice(1));
  s.push(arc(cx-f*cw*1.05,ct+ch*0.4,ch*0.3,ch*0.32,f>0?PI/2:-PI/2,f>0?1.5*PI:PI/2));
  LY(s,sol,cup,0);clipIn(s,[scallopRows(cx-cw,cx+cw,ct+12,ct+18,8,4)],cup,sol.slice(0,-1));shX(s,sol.slice(0,-1),cup,cx+f*cw*0.4,cx+f*cw,1.4,f*70);
  plateS(s,sol,cx,ty-4,cw*1.5);
  return wallT(s,R,ty,sol);});

S('Ice bucket with a bottle',['On Ice Since Seven','Sweating Silver','Neck in the Cubes','New Year, Early','Napkin Over the Rim'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,172,178),cx=150+f*RR(R,-20,-8),bw=RR(R,38,42),bh=RR(R,62,68),bt=ty-2-bh;
  // bottle leaning out of the bucket
  var a=f*RR(R,0.18,0.28),bp=[cx,bt+10];
  var bot=rot([[cx-11,bt+30],[cx-11,bt-34],[cx-8,bt-44],[cx-4,bt-50],[cx-4,bt-74],[cx+4,bt-74],[cx+4,bt-50],[cx+8,bt-44],[cx+11,bt-34],[cx+11,bt+30]],bp[0],bp[1],a);
  var foil=rot([[cx-5,bt-60],[cx-5,bt-76],[cx+5,bt-76],[cx+5,bt-60]],bp[0],bp[1],a);LY(s,sol,foil,1.2,0);
  var lab=rot(RP(cx-11,bt-26,cx+11,bt-6),bp[0],bp[1],a);LY(s,sol,lab,0);s.push(rot([[cx-7,bt-20],[cx+7,bt-20]],bp[0],bp[1],a));s.push(rot([[cx-7,bt-13],[cx+7,bt-13]],bp[0],bp[1],a));
  LY(s,sol,bot,0);clipIn(s,[hatch(bot,1.4,f*20+90)],bot,sol.slice(0,-1));
  // ice cubes heaped at the rim
  for(var i=0;i<RI(R,5,7);i++){var x=cx-bw+8+i*(2*bw-16)/6+RR(R,-2,2),y=bt-RR(R,0,5),r=RR(R,5,7);var P=rot(RP(x-r,y-r,x+r,y+r),x,y,RR(R,-0.5,0.5));LY(s,sol,P,0);s.push([[x-r*0.4,y-r*0.3],[x+r*0.3,y-r*0.4]]);}
  // napkin draped over the rim
  var nap=[[cx-f*bw*0.2,bt-2],[cx-f*bw*1.05,bt-1],[cx-f*bw*1.15,bt+40],[cx-f*bw*0.85,bt+48],[cx-f*bw*0.6,bt+24]];LY(s,sol,nap,0);s.push([[cx-f*bw*0.7,bt],[cx-f*bw*0.95,bt+42]]);
  // bucket: rim, ring handles, beaded bands
  LY(s,sol,EP(cx,bt,bw+3,6),0);
  [-1,1].forEach(function(k){LY(s,sol,EP(cx+k*(bw+4),bt+14,6,6),0);});
  var B=[[cx-bw,bt]].concat([[cx-bw*0.82,ty-4]]).concat(arc(cx,ty-4,bw*0.82,5,PI,0).reverse()).concat([[cx+bw*0.82,ty-4],[cx+bw,bt]]);
  LY(s,sol,B,0);s.push(scallopRows(cx-bw*0.96,cx+bw*0.96,bt+10,bt+10,4,1.6));s.push(scallopRows(cx-bw*0.86,cx+bw*0.86,ty-14,ty-14,4,1.6));
  shX(s,sol.slice(0,-1),B,cx+f*bw*0.3,cx+f*bw,1.3,90);
  // two flutes
  [cx+f*(bw+34),cx+f*(bw+58)].forEach(function(gx){glass37(s,sol,R,gx,ty-2,8,44,0.6);LY(s,sol,RP(gx-1.2,ty-30,gx+1.2,ty-3),0);LY(s,sol,EP(gx,ty-2,8,2.4),0);});
  return wallT(s,R,ty,sol);});

S('Fried breakfast on a plate',['Two Eggs, Sunny','The Works','Saturday, Late','Beans Kept Apart','Toast Cut Corner to Corner'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,174,180),cx=150+f*RR(R,-10,10),pw=RR(R,92,98),py=ty-16;
  // food on the plate seen from a low angle
  var ex=cx-f*30;[[0,0],[f*30,4]].forEach(function(o,i){var c=[ex+o[0],py-8+o[1]];LY(s,sol,EP(c[0],c[1]-3,8,5),1.2,0);var wht=blob([[c[0]-18,c[1]],[c[0]-10,c[1]-8],[c[0]+6,c[1]-9],[c[0]+18,c[1]-2],[c[0]+10,c[1]+5],[c[0]-10,c[1]+5]],4);LY(s,sol,wht,0);});
  // sausages
  [[cx+f*32,py-18],[cx+f*38,py-8]].forEach(function(p){var T=tube(curve([[p[0]-f*24,p[1]+2],[p[0],p[1]-3],[p[0]+f*24,p[1]+1]],6),function(u){return 5.4;}).P;LY(s,sol,T,0);clipIn(s,[hatch(T,2,f*30)],T,sol.slice(0,-1));});
  // beans in a pile, tomato half, mushrooms
  var bx=cx+f*66;for(var i=0;i<9;i++){LY(s,sol,EP(bx+RR(R,-14,14),py-6-RR(R,0,8),3.2,2.2),0);}
  var tx=cx-f*72;var tom=arc(tx,py-6,14,12,PI,TAU);LY(s,sol,tom.concat([[tx-14,py-6]]),0);s.push(arc(tx,py-6,9,7,PI,TAU));for(var k=1;k<4;k++)s.push([[tx,py-6],[tx+9*Math.cos(PI+k*PI/4),py-6+7*Math.sin(PI+k*PI/4)]]);
  for(var m=0;m<2;m++){var mx=cx-f*(10-m*16),my=py-20;var cap=arc(mx,my,8,6,PI,TAU).concat([[mx+8,my],[mx-8,my]]);LY(s,sol,cap,1.3,0);LY(s,sol,RP(mx-2.5,my,mx+2.5,my+6),0);}
  // toast rack of triangles behind
  var rx=cx+f*RR(R,108,116),tb=py+2;[0,1,2].forEach(function(j){var x=rx-f*j*9,P=[[x-12,tb],[x,tb-34],[x+12,tb]];LY(s,sol,P,0);s.push(rows(x-8,x+8,tb-22,tb-3,4));});
  // plate rims
  var pl=EP(cx,py,pw,13);LY(s,sol,pl,0);s.push(EP(cx,py+1,pw*0.78,9).concat([[cx+pw*0.78,py+1]]));
  // mug and cutlery
  mug(s,sol,cx-f*(pw+20),ty-2,15,32,0,f);
  s.push([[cx-f*(pw+2),ty-4],[cx-f*(pw+2)-f*0,ty-4]]);
  LY(s,sol,[[cx+f*(pw+4),ty-3],[cx+f*(pw+40),ty-6],[cx+f*(pw+40),ty-3]],0);
  return wallT(s,R,ty,sol);});

S('Toffee apples on sticks',['Bonfire Night Treat','Glass Coat, Red Apple','Sticky Fingers','Three on Greaseproof','Snapped Through'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,172,178),n=3;
  for(var i=0;i<n;i++){var x=90+i*62+RR(R,-6,6),r=RR(R,22,26),cy=ty-r-6,lean=RR(R,-0.25,0.25);
    // stick
    var tip=[x+Math.sin(lean)*70,cy-Math.cos(lean)*70];LY(s,sol,tube([[x,cy-r*0.6],tip],function(){return 2.4;}).P,0);
    // apple with toffee drips and a puddle
    var pool=blob([[x-r*1.1,ty-2],[x-r*0.6,ty-7],[x+r*0.7,ty-7],[x+r*1.2,ty-2],[x,ty+1]],4);LY(s,sol,pool,0);
    var ap=EP(x,cy,r,r*0.95);var drips=[];for(var k=0;k<6;k++){var a=PI*0.15+k*PI*0.14,p=[x+r*Math.cos(a),cy+r*Math.sin(a)*0.95];drips.push(p,[p[0],p[1]+RR(R,3,7)],p);}
    s.push(drips);LY(s,sol,ap,0);
    clipIn(s,[hatch(EP(x+r*0.5,cy+r*0.2,r*0.8,r),1.3,60)],ap,sol.slice(0,-1).concat([EP(x-r*0.35,cy-r*0.35,r*0.25,r*0.35)]));
    s.push(arc(x-r*0.35,cy-r*0.35,r*0.25,r*0.35,PI*0.8,PI*1.6));}
  // greaseproof sheet and a ribbon
  var sh=[[30,ty-4],[270,ty-8],[280,ty+4],[20,ty+6]];LY(s,sol,sh,0);s.push(zz(30,270,ty-2,ty+4,14));
  return wallT(s,R,ty,sol);});

S('Fortune cookies in a bowl',['Read Yours First','Folded Luck','Paper Inside','After the Noodles','Crack One Open'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,174,180),cx=150+f*RR(R,-14,0),bw=RR(R,66,72),bh=RR(R,38,42),bt=ty-bh;
  function cookie(c,sz,a){var P=rot([[c[0]-sz,c[1]]].concat(quad([c[0]-sz,c[1]],[c[0]-sz*0.4,c[1]-sz*1.3],[c[0]+sz*0.2,c[1]-sz*0.4],8).slice(1)).concat(quad([c[0]+sz*0.2,c[1]-sz*0.4],[c[0]+sz*0.6,c[1]-sz*1.3],[c[0]+sz*1.2,c[1]+sz*0.1],8).slice(1)).concat(quad([c[0]+sz*1.2,c[1]+sz*0.1],[c[0],c[1]+sz*0.5],[c[0]-sz,c[1]],8).slice(1)),c[0],c[1],a);
    LY(s,sol,P,0);s.push(rot(quad([c[0]-sz*0.1,c[1]-sz*0.5],[c[0]+sz*0.1,c[1]],[c[0]+sz*0.3,c[1]+sz*0.3],6),c[0],c[1],a));return P;}
  // a cracked cookie and its paper slip in front
  var fx=cx+f*(bw+32),slip=[[fx-30,ty-4],[fx+24,ty-8],[fx+25,ty-3],[fx-29,ty+1]];LY(s,sol,slip,0);s.push([[fx-24,ty-3],[fx+14,ty-6]]);
  cookie([fx+f*-6,ty-16],13,0.3*f);
  // heap of cookies
  for(var i=0;i<7;i++){var t=i/6,x=cx-bw*0.75+t*bw*1.5,y=bt-4-Math.sin(t*PI)*RR(R,10,18);cookie([x,y],RR(R,13,15),RR(R,-0.6,0.6));}
  cookie([cx+RR(R,-10,10),bt-28],14,RR(R,-0.4,0.4));
  // bowl with a band pattern
  var bowl=[[cx-bw,bt]].concat(cubic([cx-bw,bt],[cx-bw,bt+bh*0.8],[cx-bw*0.5,ty-2],[cx,ty-2],16).slice(1)).concat(cubic([cx,ty-2],[cx+bw*0.5,ty-2],[cx+bw,bt+bh*0.8],[cx+bw,bt],16).slice(1));
  LY(s,sol,EP(cx,bt,bw,7),0);LY(s,sol,bowl,0);var key=[],d=1;for(var x=cx-bw+6;x<cx+bw-6;x+=8){key.push([x,bt+12],[x,bt+6],[x+5,bt+6],[x+5,bt+12],[x+8,bt+12]);}clipIn(s,[key,[[cx-bw,bt+16],[cx+bw,bt+16]]],bowl,sol.slice(0,-1));
  shX(s,sol.slice(0,-1),bowl,cx+f*bw*0.4,cx+f*bw,1.4,f*70);
  // chopsticks
  [0,5].forEach(function(o){LY(s,sol,[[cx-f*(bw+10),ty-6-o],[cx-f*(bw+64),ty-14-o],[cx-f*(bw+64),ty-12-o],[cx-f*(bw+10),ty-3-o]],0);});
  return wallT(s,R,ty,sol);});

S('Clam chowder in a bread bowl',['Sourdough Lid Aside','Wharf Lunch','Steam off the Spoon','Cream and Clams','Fog Outside, Soup In'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,174,180),cx=150+f*RR(R,-14,4),bw=RR(R,70,76),bh=RR(R,60,66),bt=ty-6-bh*0.6;
  // spoon in the soup, steam
  var sp=[cx+f*14,bt-4];LY(s,sol,tube([sp,[sp[0]+f*44,sp[1]-50]],function(u){return 3.2-0.8*u;}).P,0);
  for(var k=0;k<3;k++)s.push(steam(cx-20+k*16,bt-6,RR(R,26,40),k));
  // soup surface with clam bits and pepper
  var soup=EP(cx,bt,bw*0.8,10);LY(s,sol,soup,0);clipIn(s,[waterS(R,cx-bw,cx+bw,bt-8,bt+9,2.6,0.5)],soup,sol.slice(0,-1));
  for(var i=0;i<6;i++){var x=cx+RR(R,-bw*0.6,bw*0.6),y=bt+RR(R,-5,5);s.push([[x-3,y],[x,y-2],[x+3,y],[x,y+1.5],[x-3,y]]);}
  // bread bowl: crust ring, scored, shaded
  var loaf=[[cx-bw*0.82,bt-2],[cx-bw,bt+4]].concat(cubic([cx-bw,bt+4],[cx-bw*1.08,ty-14],[cx-bw*0.6,ty-6],[cx,ty-6],14).slice(1)).concat(cubic([cx,ty-6],[cx+bw*0.6,ty-6],[cx+bw*1.08,ty-14],[cx+bw,bt+4],14).slice(1)).concat([[cx+bw*0.82,bt-2]]);
  LY(s,sol,EP(cx,bt,bw*0.9,13),0);LY(s,sol,loaf,0);
  for(var j=0;j<3;j++)s.push(quad([cx-bw*0.7+j*bw*0.55,bt+14],[cx-bw*0.55+j*bw*0.55,bt+22],[cx-bw*0.4+j*bw*0.55,bt+16]));
  clipIn(s,[hatch(loaf,RR(R,1.6,1.9),f*50)],loaf,sol.slice(0,-1).concat([EP(cx-f*bw*0.3,bt+14,bw*0.45,10)]));
  // the lid, leaning
  var lx=cx-f*(bw+34),lid=[[lx-26,ty-6]].concat(arc(lx,ty-6,26,22,PI,TAU).slice(1));LY(s,sol,lid.concat([[lx-26,ty-6]]),0);clipIn(s,[hatch(lid.concat([[lx-26,ty-6]]),2.4,-f*40)],lid.concat([[lx-26,ty-6]]),sol.slice(0,-1));
  plateS(s,sol,cx,ty-4,bw*1.35);
  // oyster crackers
  for(var c=0;c<4;c++)LY(s,sol,EP(cx+f*(bw+24+c*9),ty-5-(c%2)*4,5,3.4),0);
  return wallT(s,R,ty,sol);});

S('Brioche loaf on a board',['Eight Knots of Butter','Torn, Not Sliced','Glazed at Dawn','Sunday Bakery','Still Warm'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,172,178),cx=150+f*RR(R,-8,8),lw=RR(R,74,80),bb=ty-10,n=RI(R,6,7);
  // a torn piece and crumbs in front
  var px=cx+f*(lw+30),pc=blob([[px-14,ty-12],[px-8,ty-26],[px+8,ty-28],[px+16,ty-16],[px+10,ty-12]],4);LY(s,sol,pc,0);s.push(zz(px-8,px+8,ty-24,ty-14,3));
  for(var c=0;c<4;c++)LY(s,sol,EP(px-f*(24+c*8),ty-11-RR(R,0,2),1.6,1.2),0);
  // the loaf: a row of round knots on a tin-shaped base
  var base=[[cx-lw,bb-34],[cx-lw+4,bb],[cx+lw-4,bb],[cx+lw,bb-34]];
  var kw=2*lw/n;for(var i=0;i<n;i++){var kx=cx-lw+kw*(i+0.5),kc=[kx,bb-38-(i%2?4:0)],K=EP(kc[0],kc[1],kw*0.56,kw*0.5);LY(s,sol,K,0);
    clipIn(s,[hatch(EP(kc[0]+f*kw*0.3,kc[1]+kw*0.2,kw*0.45,kw*0.5),1.4,f*60)],K,sol.slice(0,-1));s.push(arc(kc[0]-f*kw*0.15,kc[1]-kw*0.15,kw*0.25,kw*0.15,PI*1.1,PI*1.7));}
  LY(s,sol,base,0);clipIn(s,[rows(cx-lw,cx+lw,bb-30,bb,RR(R,3.2,3.8))],base,sol.slice(0,-1));
  // board with handle
  var bd=[[cx-lw-24,ty-10],[cx+lw+50,ty-10],[cx+lw+50,ty],[cx-lw-24,ty]];LY(s,sol,bd,0);s.push(rows(cx-lw-20,cx+lw+46,ty-7,ty-2,2.5));
  var hx=cx-f*(lw+24);LY(s,sol,[[hx,ty-8],[hx-f*30,ty-7],[hx-f*34,ty-4],[hx-f*30,ty-1],[hx,ty-2]],0);LY(s,sol,EP(hx-f*30,ty-4,2,2),0);
  // butter dish
  var bx=cx-f*(lw-6),bt2=ty-10;LY(s,sol,RP(bx-12,bt2-10,bx+12,bt2-2),0);
  return wallT(s,R,ty,sol);});

S('Porridge with honey',['Oats, Slow Stirred','A Spoon of Gold','Cold Morning Bowl','Honey Spiral','Before the Walk'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,174,180),cx=150-f*RR(R,14,24),bw=RR(R,58,62),bh=RR(R,40,44),bt=ty-bh;
  // honey jar with a dipper dripping into the bowl
  var jx=cx+f*(bw+50),jw=RR(R,24,27),jh=RR(R,48,54),jb=ty-2;
  var dip=[jx-f*10,jb-jh-30];var D=EP(dip[0],dip[1]+4,6,10);s.push([[jx,jb-jh-6],[dip[0],dip[1]+14]]);LY(s,sol,D,0);s.push(rows(dip[0]-6,dip[0]+6,dip[1]-3,dip[1]+12,2.4));
  LY(s,sol,tube([[dip[0],dip[1]-6],[jx+f*8,jb-jh-50]],function(){return 1.8;}).P,0);
  var cloth=[[jx-jw-4,jb-jh+2],[jx-jw-8,jb-jh-8],[jx+jw+8,jb-jh-8],[jx+jw+4,jb-jh+2]];LY(s,sol,cloth,0);clipIn(s,[hatch(cloth,3,0),hatch(cloth,3,90)],cloth,sol.slice(0,-1));
  var jar=[[jx-jw*0.8,jb-jh+2],[jx-jw,jb-jh+10],[jx-jw,jb-4],[jx-jw*0.8,jb],[jx+jw*0.8,jb],[jx+jw,jb-4],[jx+jw,jb-jh+10],[jx+jw*0.8,jb-jh+2]];
  LY(s,sol,RP(jx-jw*0.7,jb-jh*0.6,jx+jw*0.7,jb-jh*0.25),0);LY(s,sol,jar,0);clipIn(s,[hatch(jar,1.6,f*30)],jar,sol.slice(0,-1));
  // spoon resting in the bowl
  LY(s,sol,tube([[cx-f*10,bt-2],[cx-f*bw*1.1,bt-40]],function(u){return 3-u;}).P,0);
  // porridge surface with a honey spiral
  var top=EP(cx,bt,bw*0.86,10);LY(s,sol,top,0);s.push(rotateAbout(spiral(cx,bt,1,16,3,R()*6).map(function(p){return [p[0],bt+(p[1]-bt)*0.5];}),cx,bt,0));
  var bowl=[[cx-bw,bt]].concat(cubic([cx-bw,bt],[cx-bw,bt+bh*0.8],[cx-bw*0.5,ty-2],[cx,ty-2],16).slice(1)).concat(cubic([cx,ty-2],[cx+bw*0.5,ty-2],[cx+bw,bt+bh*0.8],[cx+bw,bt],16).slice(1));
  LY(s,sol,EP(cx,bt,bw,8),0);LY(s,sol,bowl,0);clipIn(s,[scallopRows(cx-bw,cx+bw,bt+16,bt+16,9,4),[[cx-bw,bt+22],[cx+bw,bt+22]]],bowl,sol.slice(0,-1));
  shX(s,sol.slice(0,-1),bowl,cx+f*bw*0.4,cx+f*bw,1.4,f*70);
  // napkin and a few oats
  var nx=cx-f*(bw+30);LY(s,sol,[[nx-26,ty-2],[nx+20,ty-6],[nx+28,ty],[nx-20,ty+3]],0);
  return wallT(s,R,ty,sol);});

S('Omelette in a pan',['Folded Once','Herbs on Top','Butter Foaming','Three Eggs, One Pan','Lift and Tilt'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,170,176),cx=150+f*RR(R,-20,-6),pw=RR(R,74,80),py=ty-20;
  // folded omelette with chives
  var om=[[cx-pw*0.62,py-2]].concat(quad([cx-pw*0.62,py-2],[cx,py-24],[cx+pw*0.62,py-4],14).slice(1)).concat(quad([cx+pw*0.62,py-4],[cx,py+8],[cx-pw*0.62,py-2],14).slice(1));
  for(var i=0;i<7;i++){var x=cx-pw*0.4+i*pw*0.13,y=py-10-Math.sin(i/6*PI)*8;s.push([[x,y],[x+RR(R,3,5),y-RR(R,1,3)]]);}
  LY(s,sol,om,0);clipIn(s,[hatch(EP(cx+f*pw*0.2,py-4,pw*0.5,10),1.6,f*20)],om,sol.slice(0,-1));
  s.push(quad([cx-pw*0.6,py-2],[cx,py-6],[cx+pw*0.6,py-3]));
  // pan: inner, rim, handle
  var ib=cx-f*(pw+40),iw=24;LY(s,sol,EP(ib,ty-30,iw,5),0);for(var e=0;e<3;e++)LY(s,sol,EP(ib-12+e*12,ty-34,6,7),0);var IB=[[ib-iw,ty-30]].concat(quad([ib-iw,ty-30],[ib-iw,ty-2],[ib,ty-2],8).slice(1)).concat(quad([ib,ty-2],[ib+iw,ty-2],[ib+iw,ty-30],8).slice(1));LY(s,sol,IB,0);clipIn(s,[hatch(IB,1.6,f*60)],IB,sol.slice(0,-1));
  LY(s,sol,EP(cx,py,pw*0.86,15),0);clipIn(s,[rows(cx-pw,cx+pw,py-12,py+14,3)],EP(cx,py,pw*0.86,15),sol.slice(0,-1));
  var hx=cx+f*pw,hd=[[hx,py-3],[hx+f*80,py-14],[hx+f*82,py-8],[hx,py+4]];LY(s,sol,hd,1.4,f*-10);LY(s,sol,EP(hx+f*74,py-10,2.6,2.6),0);
  var pan=[[cx-pw,py]].concat(arc(cx,py,pw,18,PI,0).reverse()).concat([[cx+pw,py]]).concat([[cx+pw*0.9,py+12]]).concat(arc(cx,py+12,pw*0.9,14,0,PI)).concat([[cx-pw,py]]);
  LY(s,sol,pan,0);clipIn(s,[hatch(pan,1.2,0)],pan,sol.slice(0,-1).concat([EP(cx,py,pw,18)]));
  // hob ring and a spatula
  var sp=[cx-f*(pw+20),ty-4];LY(s,sol,RP(sp[0]-14,sp[1]-26,sp[0]+14,sp[1]-4),0);s.push(rows(sp[0]-10,sp[0]+10,sp[1]-22,sp[1]-8,3));LY(s,sol,RP(sp[0]-2,sp[1]-70,sp[0]+2,sp[1]-26),1,90);
  return wallT(s,R,ty,sol);});

S('Papaya cut in half',['Black Seeds, Orange Flesh','Breakfast in the Tropics','Halved with a Lime','Seeds Like Caviar','Ripe Today'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,172,178),cx=150+f*RR(R,-8,8);
  // two halves lying open: long ovals with a seed cavity
  [-1,1].forEach(function(k,i){var c=[cx+k*58,ty-20-i*4],a=k*RR(R,0.08,0.18),rx=RR(R,50,56),ry=RR(R,20,24);
    var skin=rot(EP(c[0],c[1],rx,ry),c[0],c[1],a),flesh=rot(EP(c[0],c[1]-2,rx-4,ry-4),c[0],c[1],a),cav=rot(EP(c[0]-k*6,c[1]-3,rx*0.5,ry*0.45),c[0],c[1],a);
    // seeds
    for(var j=0;j<RI(R,5,6);j++){var t=R()*TAU,rr=Math.sqrt(R())*0.8,p=[c[0]-k*6+Math.cos(t)*rx*0.45*rr,c[1]-3+Math.sin(t)*ry*0.4*rr];p=rot([p],c[0],c[1],a)[0];LY(s,sol,EP(p[0],p[1],2.4,2.2),0,0);}
    LY(s,sol,cav,0);LY(s,sol,flesh,0);clipIn(s,[hatch(flesh,RR(R,2.6,3.2),k*30)],flesh,sol.slice(0,-1));
    LY(s,sol,skin,0);clipIn(s,[hatch(skin,2,90)],skin,sol.slice(0,-1));});
  // lime wedges and a knife
  var lx=cx+f*RR(R,0,10);var lw=[[lx-14,ty-2]].concat(arc(lx,ty-2,14,10,PI,TAU).slice(1));LY(s,sol,lw.concat([[lx-14,ty-2]]),0);for(var k=1;k<4;k++)s.push([[lx,ty-2],[lx+10*Math.cos(PI+k*PI/4),ty-2+7*Math.sin(PI+k*PI/4)]]);
  var kx=cx-f*120;LY(s,sol,[[kx,ty-3],[kx+f*50,ty-6],[kx+f*54,ty-3],[kx,ty]],0);LY(s,sol,RP(Math.min(kx,kx-f*30),ty-5,Math.max(kx,kx-f*30),ty-1),1.2,0);
  // plate under the halves
  var pl=EP(cx,ty-6,128,10);LY(s,sol,pl,0);
  return wallT(s,R,ty,sol);});

S('Christmas tree with presents',['Lit on the Longest Night','Star at the Top','Parcels Underneath','The Twentieth of December','Tinsel and Pine'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,182),cx=150+f*RR(R,-30,-14),top=RR(R,18,24);
  // presents at the foot
  var px=[cx-50,cx-20,cx+18,cx+56];px.forEach(function(x,i){var w=RR(R,16,22),h=RR(R,16,26),b=fy-2+(i%2)*2,P=RP(x-w,b-h,x+w,b);
    var bowA=[[x,b-h],[x-8,b-h-8],[x-2,b-h]],bowB=[[x,b-h],[x+8,b-h-8],[x+2,b-h]];LY(s,sol,bowA,0);LY(s,sol,bowB,0);
    LY(s,sol,P,0);s.push([[x,b-h],[x,b]]);s.push([[x-w,b-h*0.5],[x+w,b-h*0.5]]);if(i%2)clipIn(s,[hatch(P,2.4,45)],P,sol.slice(0,-1));else clipIn(s,[rows(x-w,x+w,b-h+3,b,3.6)],P,sol.slice(0,-1));});
  // star
  var st=[];for(var k=0;k<10;k++){var r=k%2?4.5:11,a=-PI/2+k*PI/5;st.push([cx+r*Math.cos(a),top+r*Math.sin(a)]);}LY(s,sol,st,0);
  // baubles and garland on the tiers
  var tiers=4,th=(fy-40-top)/tiers;
  for(var t=0;t<tiers;t++){var y0=top+8+t*th*0.9,y1=y0+th*1.25,w=26+t*20;
    for(var b2=0;b2<t+2;b2++){var bx=cx-w*0.7+b2*(1.4*w/(t+1.5)),by=y1-6-RR(R,0,8);LY(s,sol,EP(bx,by,4.2,4.2),0,0);}
    s.push(quad([cx-w*0.8,y1-th*0.6],[cx,y1-th*0.2],[cx+w*0.8,y1-th*0.7],12));
    var P=[[cx,y0]];for(var z=0;z<=8;z++){var x=cx-w+z*2*w/8;P.push([x,y1+(z%2?-4:0)]);}P=[[cx,y0],[cx+w,y1]].concat(P.slice(1).reverse()).concat([[cx-w,y1]]);
    LY(s,sol,P,0);clipIn(s,[hatch(P,RR(R,2.8,3.2),f*60)],P,sol.slice(0,-1));}
  // tub
  var tub=[[cx-24,fy-40],[cx+24,fy-40],[cx+18,fy-4],[cx-18,fy-4]];LY(s,sol,tub,1.6,90);
  // window with a snowy night on the far side
  var wx=cx+f*RR(R,90,104),W=RP(wx-30,30,wx+30,120);LY(s,sol,RP(wx-36,120,wx+36,126),0);var inner=RP(wx-27,33,wx+27,117);
  s.push(poly(W));s.push(poly(inner));s.push([[wx,33],[wx,117]]);s.push([[wx-27,75],[wx+27,75]]);clipIn(s,[hills([],R,110,14,0)].concat([rows(wx-27,wx+27,40,72,9)]),inner);sol.push(W);
  room(s,R,fy,sol);return s;});

S('Piccolo on a music stand',['Highest Voice in the Band','Silver, Six Keys','Rest Before the March','Sheet Music, Tempo Up','Small Flute, Big Sound'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,178,184),sx=150+f*RR(R,10,24);
  // piccolo lying across the stand ledge
  var ly=RR(R,104,110),a=f*RR(R,-0.08,0.08),p0=[sx-90,ly-4],p1=[sx+96,ly-4];
  var pic=rot(RP(p0[0],ly-8,p1[0],ly-2),sx,ly,a);
  var keys=[];for(var k=0;k<7;k++){var x=p0[0]+30+k*20;keys.push(rot(EP(x,ly-9,3.2,1.8),sx,ly,a));}
  keys.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,rot(EP(p0[0]+16,ly-8,4,2.2),sx,ly,a),0);
  LY(s,sol,pic,0);clipIn(s,[hatch(pic,1.2,0)],pic,sol.slice(0,-1));s.push(rot([[p0[0]+60,ly-8],[p0[0]+60,ly-2]],sx,ly,a));s.push(rot([[p0[0]+124,ly-8],[p0[0]+124,ly-2]],sx,ly,a));
  // sheet music with staves and notes
  var sh=[[sx-70,30],[sx+70,28],[sx+72,ly-2],[sx-72,ly]];
  var notes=[];for(var st=0;st<3;st++){var y=42+st*20;for(var n=0;n<6;n++){var x=sx-58+n*20+RR(R,-2,2),yy=y+RR(R,-1,9);notes.push([x,yy]);}}
  notes.forEach(function(p){LY(s,sol,EP(p[0],p[1],2.6,2),0.8,0);s.push([[p[0]+2.6,p[1]],[p[0]+2.6,p[1]-9]]);});
  for(var st2=0;st2<3;st2++){var y2=40+st2*20;s.push(rows(sx-66,sx+66,y2,y2+8,2));}
  LY(s,sol,sh,0);
  // stand: ledge, desk, tube and tripod
  var desk=[[sx-80,ly],[sx+80,ly],[sx+80,ly+6],[sx-80,ly+6]];LY(s,sol,desk,1.4,0);
  var back=[[sx-80,24],[sx+80,22],[sx+80,ly],[sx-80,ly]];
  LY(s,sol,RP(sx-3,ly+6,sx+3,fy-30),1.4,90);
  [[-46,0],[0,6],[46,0]].forEach(function(l){s.push([[sx,fy-30],[sx+l[0],fy-l[1]]]);});
  LY(s,sol,back,0);clipIn(s,[hatch(back,11,90)],back,sol.slice(0,-1));
  // a chair edge and the case on the floor
  var cxp=sx-f*112;LY(s,sol,RP(cxp-22,fy-14,cxp+22,fy-2),1.4,0);LY(s,sol,RP(cxp-26,fy-60,cxp-20,fy-14),0);
  room(s,R,fy,sol);return s;});

S('Shoe rack by the back door',['Muddy Pairs, Lined Up','Garden Shoes First','Laces Left Undone','After the Walk','Two Shelves, Six Pairs'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,178,184),rx=150-f*RR(R,30,44),rw=RR(R,84,90),s1=fy-6,s2=fy-52;
  function shoe(x,b,ff,kind){var P;if(kind===0){P=[[x-ff*20,b],[x-ff*20,b-12],[x-ff*8,b-16],[x+ff*4,b-12],[x+ff*18,b-8],[x+ff*22,b-3],[x+ff*22,b]];LY(s,sol,P,0);var l=[];for(var i=0;i<4;i++)l.push([x-ff*4+ff*i*4,b-14+i*1.4],[x-ff*1+ff*i*4,b-11+i*1.4]);s.push(l);}
    else if(kind===1){P=[[x-ff*18,b],[x-ff*18,b-34],[x-ff*6,b-34],[x-ff*6,b-12],[x+ff*18,b-8],[x+ff*20,b]];LY(s,sol,P,0);s.push(rows(x-ff*18,x-ff*6,b-30,b-14,4));}
    else{P=[[x-ff*20,b],[x-ff*18,b-10],[x+ff*14,b-10],[x+ff*22,b-4],[x+ff*22,b]];LY(s,sol,P,0);}
    s.push([[x-ff*20,b-2.5],[x+ff*22,b-2.5]]);return P;}
  for(var r=0;r<2;r++){var b=r?s2-2:s1-2;for(var i=0;i<3;i++){var x=rx-rw+30+i*(2*rw-60)/2,ff=R()<0.5?1:-1;shoe(x-6,b,ff,(i+r)%3);shoe(x+8,b,ff,(i+r)%3);}}
  [s1,s2].forEach(function(y){LY(s,sol,RP(rx-rw,y-3,rx+rw,y+2),1.2,0);});
  LY(s,sol,RP(rx-rw-4,s2-10,rx-rw,fy),0);LY(s,sol,RP(rx+rw,s2-10,rx+rw+4,fy),0);
  // back door with glass panes and a mat
  var dx=rx+f*(rw+56),dw=42,door=RP(dx-dw,30,dx+dw,fy-2);var pane=RP(dx-dw+8,40,dx+dw-8,96);
  var mat=[[dx-dw-6,fy],[dx+dw+6,fy],[dx+dw+12,fy+8],[dx-dw-12,fy+8]];LY(s,sol,mat,0);clipIn(s,[zz(dx-dw-12,dx+dw+12,fy,fy+8,3)],mat,sol.slice(0,-1));
  LY(s,sol,EP(dx+f*(dw-8),fy/2+30,3,3),0);s.push(poly(pane));s.push([[dx,40],[dx,96]]);s.push([[dx-dw+8,68],[dx+dw-8,68]]);
  s.push(rect(dx-dw+8,108,dx+dw-8,fy-14));LY(s,sol,door,0);clipIn(s,[rows(dx-dw,dx+dw,104,fy-4,6)],door,sol.slice(0,-1).concat([RP(dx-dw+8,108,dx+dw-8,fy-14)]));sol.push(pane);
  room(s,R,fy,sol);return s;});

S('Calliope on a fairground wagon',['Steam Whistles, All in Tune','The Fair Comes to Town','Gilded Wagon, Brass Pipes','Heard Three Fields Away','Painted Wheels'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,176),cx=150+f*RR(R,-12,8),ww=RR(R,96,104),wb=gy-30,wt=wb-34;
  // wheels
  [cx-ww*0.68,cx+ww*0.68].forEach(function(x){wheelL(s,sol,x,gy-16,16,12,0);LY(s,sol,EP(x,gy-16,16,16),0);});
  // pipes standing on the wagon deck, tallest in the middle
  var n=13;for(var i=0;i<n;i++){var t=i/(n-1),x=cx-ww*0.72+t*ww*1.44,h=26+44*(1-Math.abs(t-0.5)*2)+RR(R,-2,2),pw=3.6;
    var P=RP(x-pw,wt-h,x+pw,wt);LY(s,sol,EP(x,wt-h,pw,1.4),0);LY(s,sol,P,0);s.push([[x-pw,wt-h*0.35],[x+pw,wt-h*0.35]]);clipIn(s,[[[x+pw*0.3,wt-h],[x+pw*0.3,wt]]],P);}
  // wagon body with carved panels and scrolls
  var body=RP(cx-ww,wt,cx+ww,wb);LY(s,sol,body,0);
  for(var p=0;p<4;p++){var x0=cx-ww+8+p*(2*ww-16)/4,x1=x0+(2*ww-16)/4-6;s.push(rect(x0,wt+6,x1,wb-6));s.push(spiral((x0+x1)/2,(wt+wb)/2,1,9,2.2,R()*6));}
  LY(s,sol,RP(cx-ww-6,wt-5,cx+ww+6,wt),1.2,0);LY(s,sol,RP(cx-ww-4,wb,cx+ww+4,wb+4),1.2,0);
  // keyboard bench at one end
  var kx=cx+f*(ww+10);LY(s,sol,[[kx,wt+4],[kx+f*28,wt+4],[kx+f*28,wt+12],[kx,wt+12]],0);s.push(zz(Math.min(kx,kx+f*28),Math.max(kx,kx+f*28),wt+4,wt+12,2.4));LY(s,sol,RP(Math.min(kx,kx+f*26),wt+12,Math.max(kx,kx+f*26),wb+4),1.6,90);
  // drawbar, bunting from a pole
  s.push([[cx-f*ww,wb+2],[cx-f*(ww+46),gy-4]]);
  var pole=cx-f*(ww+30);LY(s,sol,RP(pole-1.5,30,pole+1.5,gy),0);s.push(flagLine([pole,34],[cx+f*ww*0.3,wt-80],14,7,8));
  var bg=[];gnd(bg,R,gy);
  // tents in the background
  [RR(R,30,60),RR(R,240,270)].forEach(function(tx){bg.push([[tx-34,gy],[tx-30,gy-40],[tx,gy-70],[tx+30,gy-40],[tx+34,gy]]);bg.push(zz(tx-30,tx+30,gy-40,gy,8));bg.push([[tx,gy-70],[tx,gy-80]]);});
  return fin(s,R,bg,sol,gy);});

S('Aubergines on the plant',['Glossy and Heavy','Purple Under the Leaves','Greenhouse, August','Ready to Cut','Star-Shaped Calyx'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,174,180),cx=150+f*RR(R,-14,10);
  // fruits hanging from the stems
  var fr=[[cx-34,96,0.2],[cx+8,108,-0.1],[cx+44,92,-0.3]];
  fr.forEach(function(q){var x=q[0],y=q[1],a=q[2],L=RR(R,44,52),w=RR(R,14,16);
    var P=rot(blob([[x,y],[x+w*0.6,y+L*0.3],[x+w,y+L*0.75],[x,y+L],[x-w,y+L*0.75],[x-w*0.6,y+L*0.3]],5),x,y,a);
    var cal=rot([[x-8,y+6],[x-3,y-2],[x,y-8],[x+3,y-2],[x+8,y+6],[x,y+3]],x,y,a);LY(s,sol,cal,0);
    LY(s,sol,P,0);clipIn(s,[hatch(P,1.3,a*57+80)],P,sol.slice(0,-1).concat([rot(EP(x-w*0.4,y+L*0.55,w*0.2,L*0.25),x,y,a)]));
    s.push([[x,y-8],[x+RR(R,-6,6),y-24]]);});
  // big leaves
  for(var i=0;i<RI(R,8,10);i++){var bx=cx+RR(R,-70,70),by=RR(R,60,150),d=bx<cx?-1:1,tip=[bx+d*RR(R,30,46),by-RR(R,4,22)];
    var L=lens([bx,by],tip,RR(R,10,13));if(fr.some(function(q){return Math.hypot(q[0]-bx,q[1]+20-by)<20;}))continue;
    LY(s,sol,L,0);s.push([[bx,by],tip]);clipIn(s,[pinn([bx,by],tip,6,9,1),hatch(L,1.8,30)],L,sol.slice(0,-1));}
  // main stems and a cane with ties
  LY(s,sol,tube([[cx,gy],[cx-4,120],[cx+2,60]],function(u){return 3.6-1.6*u;}).P,0);
  LY(s,sol,tube([[cx,140],[cx-30,110],[cx-40,80]],function(u){return 2.2-0.8*u;}).P,0);LY(s,sol,tube([[cx,130],[cx+30,104],[cx+48,80]],function(u){return 2.2-0.8*u;}).P,0);
  var cane=RP(cx+12,40,cx+15,gy);LY(s,sol,cane,0);for(var t=0;t<3;t++)s.push([[cx+2,70+t*36],[cx+15,72+t*36]]);
  // pot or bed, and greenhouse glazing behind
  var pot=[[cx-46,gy-30],[cx+46,gy-30],[cx+38,gy],[cx-38,gy]];LY(s,sol,RP(cx-50,gy-36,cx+50,gy-30),0);LY(s,sol,pot,0);clipIn(s,[hatch(pot,2.4,f*50)],pot,sol.slice(0,-1));
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+5,196,4.5));
  for(var x=4;x<=296;x+=RR(R,44,52)){bg.push([[x,gy],[x,8]]);}bg.push([[4,60],[296,60]]);bg.push([[4,120],[296,120]]);
  behind(s,bg,sol);behind(s,[hatch(RP(4,4,296,gy),RR(R,6,7),RR(R,35,55))],sol);return s;});

S('Coastguard cottages on a cliff',['Watch House Row','Whitewashed, Wind-Bitten','Flagstaff and Chimneys','Above the Lifeboat Cove','Six Doors to the Sea'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,128,136),x0=f>0?RR(R,30,40):RR(R,96,110),n=5,uw=RR(R,30,33);
  // row of cottages with chimneys, doors, windows
  var top=gy-34,ridge=gy-56,x1=x0+n*uw;
  for(var i=0;i<n;i++){var x=x0+i*uw;win(s,x+6,top+6,8,9,0);LY(s,sol,RP(x+18,gy-20,x+26,gy),1.3,90);win(s,x+18,top+6,8,9,0);}
  for(var c=0;c<=n;c+=2){var cx=x0+c*uw;LY(s,sol,RP(cx-4,ridge-12,cx+4,ridge+2),0);s.push(merlons(cx-4,cx+4,ridge-12,2,4));}
  var roof=[[x0-4,top],[x0+6,ridge],[x1-6,ridge],[x1+4,top]];LY(s,sol,roof,0);clipIn(s,[hatch(roof,2.2,0)],roof,sol.slice(0,-1));
  var wall=RP(x0,top,x1,gy);LY(s,sol,wall,0);
  // flagstaff and a lookout hut at the end
  var fx=x1+RR(R,18,26);LY(s,sol,RP(fx-1.4,gy-82,fx+1.4,gy),0);s.push([[fx,gy-82],[fx+16,gy-76],[fx,gy-70]]);s.push([[fx,gy-70],[fx-14,gy],[fx,gy-70],[fx+14,gy]]);
  // garden walls and path
  s.push(comb(x0-6,x1+6,gy+8,6,5));s.push([[x0-6,gy+8],[x1+6,gy+8]]);
  // cliff edge and sea
  var ex=f>0?RR(R,226,240):RR(R,60,74);
  var cliff=f>0?[[4,gy],[ex,gy],[ex+6,gy+20],[ex-4,gy+44],[ex+8,196],[4,196]]:[[296,gy],[ex,gy],[ex-6,gy+20],[ex+4,gy+44],[ex-8,196],[296,196]];
  LY(s,sol,cliff,0);clipIn(s,[hatch(cliff,RR(R,3,3.6),f*30)],cliff,sol.slice(0,-1).concat([RP(x0-8,gy-60,x1+8,gy+10)]));
  s.push(tufts(f>0?4:ex,f>0?ex:296,gy,4,R));
  var sea=RR(R,100,108),bg=[];bg.push([[4,sea],[296,sea]]);bg.push(waterS(R,4,296,sea+4,195,RR(R,5,6),1.1));
  return fin(s,R,bg,sol,sea);});

S('Almshouses round a courtyard',['Founded for Twelve','Lawn and Pump','Cloister of Chimneys','Quiet Square','Old Bequest'],function(R){
  var s=[],sol=[],gy=RR(R,148,154),hz=gy-60;
  // central pump and lawn
  var px=150+RR(R,-8,8);LY(s,sol,[[px-4,gy+30],[px-4,gy+2],[px+4,gy+2],[px+4,gy+30]],1.4,90);s.push([[px+4,gy+8],[px+16,gy+12]]);s.push([[px-4,gy+4],[px-14,gy-6]]);LY(s,sol,RP(px-10,gy+30,px+10,gy+36),0);
  var lawn=[[60,gy+22],[240,gy+22],[270,194],[30,194]];LY(s,sol,lawn,0);clipIn(s,[rows(4,296,gy+26,194,4)],lawn,sol.slice(0,-1));
  // left and right wings in perspective, back range across
  function range(xa,xb,yb,h,n,persp){var top=yb-h,ri=top-16,uw=(xb-xa)/n;
    for(var i=0;i<n;i++){var x=xa+i*uw;LY(s,sol,RP(x+uw*0.36,yb-h*0.5,x+uw*0.64,yb),1.3,90);win(s,x+uw*0.1,top+6,uw*0.2,h*0.25,0);win(s,x+uw*0.7,top+6,uw*0.2,h*0.25,0);}
    for(var c=0;c<n;c++){var cx=xa+(c+0.5)*uw;LY(s,sol,RP(cx-3,ri-10,cx+3,ri+2),1.2,90);}
    var roof=[[xa-3,top],[xa+4,ri],[xb-4,ri],[xb+3,top]];LY(s,sol,roof,0);clipIn(s,[hatch(roof,2,0)],roof,sol.slice(0,-1));
    var W=RP(xa,top,xb,yb);LY(s,sol,W,0);clipIn(s,[brickS(xa,top,xb,yb,10,5)],W,sol.slice(0,-1));}
  // gateway arch in the middle of the back range
  var ga=archP(150,gy-2,12,16);LY(s,sol,ga,0);clipIn(s,[rows(130,170,gy-34,gy,3)],ga,sol.slice(0,-1));
  var bell=[150,gy-82];LY(s,sol,[[bell[0]-8,bell[1]+12],[bell[0]-8,bell[1]],[bell[0],bell[1]-8],[bell[0]+8,bell[1]],[bell[0]+8,bell[1]+12]],0);
  range(70,230,gy,40,5);
  // side ranges, foreshortened
  [[-1,4,64],[1,236,296]].forEach(function(q){var xa=q[1],xb=q[2],P=q[0]<0?[[xa,gy+40],[xb,gy],[xb,gy-40],[xa,gy-56]]:[[xa,gy],[xb,gy+40],[xb,gy-56],[xa,gy-40]];
    var rf=q[0]<0?[[xa,gy-56],[xb,gy-40],[xb,gy-56],[xa,gy-76]]:[[xa,gy-40],[xb,gy-56],[xb,gy-76],[xa,gy-56]];
    for(var d=0;d<2;d++){var t0=0.2+d*0.42,t1=t0+0.16,a=lerp(P[0],P[1],t0),b=lerp(P[0],P[1],t1);LY(s,sol,[a,b,[b[0],b[1]-28],[a[0],a[1]-28]],1.3,90);}
    LY(s,sol,rf,0);clipIn(s,[hatch(rf,2.2,q[0]*-20)],rf,sol.slice(0,-1));LY(s,sol,P,0);clipIn(s,[hatch(P,5,q[0]*16)],P,sol.slice(0,-1));});
  var bg=[];return fin(s,R,bg,sol,gy);});

S('Bird hide by a lake',['Long Lens Window','Quiet Inside Please','Teal on the Far Bank','Planks and Reeds','Waiting for the Heron'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,138,146),hx=150-f*RR(R,40,56),hw=RR(R,54,60),hb=wy-2,ht=hb-46;
  // ducks on the water
  for(var i=0;i<RI(R,3,4);i++){var dx=hx+f*(hw+30+i*34)+RR(R,-6,6),dy=wy+RR(R,14,30),ff=sgn(R);LY(s,sol,EP(dx+ff*9,dy-9,4,3.6),0);s.push([[dx+ff*12,dy-9],[dx+ff*17,dy-8]]);
    var b=blob([[dx+ff*12,dy-4],[dx,dy-7],[dx-ff*12,dy-6],[dx-ff*14,dy-2],[dx+ff*10,dy]],4);LY(s,sol,b,1.4,ff*30);s.push(wave(dx-14,dx+14,dy+3,0.6,8));}
  // hide on stilts, plank walls, viewing slot, sloping roof
  [hx-hw+6,hx-8,hx+hw-6].forEach(function(x){LY(s,sol,RP(x-2.5,hb,x+2.5,wy+30),1.2,90);});
  var slot=RP(hx-hw+10,ht+14,hx+hw-10,ht+22);LY(s,sol,slot,0.9,0);
  var roof=[[hx-hw-8,ht+2],[hx+hw+8,ht-10],[hx+hw+8,ht-4],[hx-hw-8,ht+8]];LY(s,sol,roof,1.6,0);
  var box=[[hx-hw,ht+6],[hx+hw,ht-4],[hx+hw,hb],[hx-hw,hb]];LY(s,sol,box,0);clipIn(s,[zz(hx-hw,hx+hw,ht-6,hb,RR(R,5,6))],box,sol.slice(0,-1));
  // boardwalk to the bank
  var bw=[[hx-f*hw,hb],[hx-f*(hw+80),hb+20],[hx-f*(hw+80),hb+28],[hx-f*hw,hb+8]];LY(s,sol,bw,0);clipIn(s,[hatch(bw,4,f*-80)],bw,sol.slice(0,-1));
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5.5,6.5),1));
  reedBed(bg,R,4,296,wy+6,RR(R,30,40),RR(R,50,66),RI(R,12,16));
  var fb=RR(R,104,110);bg.push([[4,fb],[296,fb]]);for(var t=0;t<RI(R,4,6);t++)treeR(bg,R,RR(R,10,290),fb,RR(R,10,16),3);
  return fin(s,R,bg,sol,fb);});

S('Garden teahouse',['Paper Screens Slid Open','Stepping Stones to Tea','Maple by the Veranda','Moss and Gravel','Afternoon Ceremony'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,156,162),cx=150+f*RR(R,-20,0),w=RR(R,62,68),fl=gy-10,eave=fl-58;
  // stepping stones and lantern
  for(var i=0;i<5;i++){var x=cx-f*(10+i*26),y=gy+8+i*7;LY(s,sol,EP(x,y,10+i*1.4,3+i*0.7),0);}
  var lx=cx+f*(w+40),lt=[[lx-6,gy],[lx-6,gy-12],[lx+6,gy-12],[lx+6,gy]];LY(s,sol,[[lx-14,gy-30],[lx,gy-38],[lx+14,gy-30]],1.2,0);LY(s,sol,RP(lx-8,gy-30,lx+8,gy-18),0);s.push(rect(lx-4,gy-28,lx+4,gy-20));LY(s,sol,RP(lx-10,gy-18,lx+10,gy-12),0);LY(s,sol,lt,0);
  // maple branch arching in from the side
  var mx=f>0?290:10;var br=[[mx,20],[mx-f*30,30],[mx-f*70,24],[mx-f*96,40]];var B=bough(s,sol,R,br,4,1.6,1.6);
  for(var k=0;k<9;k++){var p=lerp(br[Math.floor(k/3)],br[Math.floor(k/3)+1],(k%3)/3),c=[p[0]+RR(R,-6,6),p[1]+RR(R,6,14)];LY(s,sol,leafStar(c[0],c[1],RR(R,6,8),R()*6),0);}
  // teahouse: hipped roof, veranda, shoji screens
  var roof=[[cx-w-20,eave+4],[cx-w*0.4,eave-30],[cx+w*0.4,eave-30],[cx+w+20,eave+4],[cx+w+12,eave+10],[cx-w-12,eave+10]];LY(s,sol,roof,0);clipIn(s,[hatch(roof,2,90)],roof,sol.slice(0,-1));
  [cx-w,cx-w*0.33,cx+w*0.33,cx+w].forEach(function(x){LY(s,sol,RP(x-2.5,eave+10,x+2.5,fl),1.2,90);});
  var sc=RP(cx-w,eave+10,cx+w,fl);LY(s,sol,sc,0);var grid=[],d=1;for(var x=cx-w;x<=cx+w;x+=8){grid.push(d>0?[x,eave+10]:[x,fl],d>0?[x,fl]:[x,eave+10]);d=-d;}
  clipIn(s,[grid,rows(cx-w,cx+w,eave+16,fl,9)],sc,sol.slice(0,-1));
  var ver=RP(cx-w-12,fl,cx+w+12,fl+6);LY(s,sol,ver,1.4,0);[cx-w-8,cx,cx+w+8].forEach(function(x){LY(s,sol,RP(x-2,fl+6,x+2,gy),0);});
  // raked gravel and a hedge
  var bg=[];bg.push([[4,gy],[296,gy]]);var gr=[],dd=1;for(var y=gy+4;y<196;y+=4){var wv=wave(4,296,y,0.7,30,y/9);if(dd<0)wv.reverse();A(gr,wv);dd=-dd;}bg.push(gr);
  bush(bg,[],R,cx-f*(w+50),gy,40,28,2.4);
  return fin(s,R,bg,sol,gy);});

S('Florist\'s stall',['Buckets on the Pavement','Peonies by the Bunch','Saturday Stems','Wrapped in Brown Paper','Under the Striped Awning'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,174,180),cx=150+f*RR(R,-6,6),tw=RR(R,100,106);
  // buckets of flowers on two tiers
  function bucket(x,b,w,h,kind){var B=[[x-w,b-h],[x+w,b-h],[x+w*0.8,b],[x-w*0.8,b]];
    for(var i=0;i<3;i++){var a=-PI/2+(i-1)*0.4,L=RR(R,20,32),tip=[x+Math.cos(a)*L,b-h+Math.sin(a)*L];s.push([[x+(i-1)*2,b-h],tip]);
      if(kind===0)LY(s,sol,scallop(tip[0],tip[1],5,5,6,0.2),0);else if(kind===1)LY(s,sol,[[tip[0]-4,tip[1]+2],[tip[0]-5,tip[1]-6],[tip[0]-1,tip[1]-3],[tip[0]+1,tip[1]-8],[tip[0]+3,tip[1]-3],[tip[0]+5,tip[1]-6],[tip[0]+4,tip[1]+2]],0);
      else LY(s,sol,EP(tip[0],tip[1],3,3),0);}
    LY(s,sol,EP(x,b-h,w,2.4),0);LY(s,sol,B,0);clipIn(s,[rows(x-w,x+w,b-h+4,b,3.2)],B,sol.slice(0,-1));}
  for(var i=0;i<4;i++)bucket(cx-tw+24+i*(2*tw-48)/3,gy-2,13,20,i%3);
  var sh=gy-60;for(var j=0;j<3;j++)bucket(cx-tw+50+j*(2*tw-100)/2,sh,10,16,(j+1)%3);
  LY(s,sol,RP(cx-tw,sh,cx+tw,sh+5),1.2,0);[cx-tw+4,cx+tw-4].forEach(function(x){LY(s,sol,RP(x-2,sh+5,x+2,gy),0);});
  // awning with scallops and price board
  var at=RR(R,40,46),aw=[[cx-tw-12,at+28],[cx-tw,at],[cx+tw,at],[cx+tw+12,at+28]];
  var val=[];for(var x=cx-tw-12;x<cx+tw+12;x+=10)A(val,arc(x+5,at+28,5,5,PI,0).reverse().slice(0,-1));
  LY(s,sol,aw.concat(val.reverse()),0);clipIn(s,[hatch(aw,8,90)],aw.concat([[cx+tw+12,at+33],[cx-tw-12,at+33]]),sol.slice(0,-1));
  [cx-tw-8,cx+tw+8].forEach(function(x){LY(s,sol,RP(x-2,at+28,x+2,gy),0);});
  var pb=[cx+f*(tw+30),gy];LY(s,sol,[[pb[0]-14,gy],[pb[0]-10,gy-44],[pb[0]+10,gy-44],[pb[0]+14,gy]],0);s.push(rows(pb[0]-8,pb[0]+8,gy-38,gy-18,5));
  // shop front behind and pavement
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+5,196,6));for(var x2=4;x2<296;x2+=36)bg.push([[x2,gy],[x2-8,196]]);
  bg.push(rows(4,296,10,gy-4,RR(R,8,9)));behind(s,bg,sol);return s;});

S('Snowplough on a mountain road',['First Pass at Dawn','Blade Down, Pass Open','Orange Lights, White Wall','Clearing the Col','Banked Snow'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,160,166),cx=150-f*RR(R,6,20);
  // spray of snow off the blade
  var bl=cx+f*68;for(var i=0;i<8;i++){var a=-PI/2+f*(0.3+i*0.12);s.push(quad([bl,gy-16],[bl+f*20+Math.cos(a)*10,gy-40-i*3],[bl+f*(36+i*6),gy-10+i]));}
  // truck: blade, cab, bed, wheels
  var blade=[[bl-f*4,gy-34],[bl+f*10,gy-30],[bl+f*16,gy],[bl-f*6,gy-4]];LY(s,sol,blade,1.3,f*70);
  [cx-50,cx-14,cx+40].forEach(function(x){tyre(s,sol,x,gy-14,14,1.4);});
  var cab=[[cx+f*20,gy-20],[cx+f*20,gy-70],[cx+f*50,gy-70],[cx+f*60,gy-44],[cx+f*60,gy-20]];
  LY(s,sol,EP(cx+f*34,gy-76,5,3),0);win(s,Math.min(cx+f*24,cx+f*46),gy-66,20,18,0);
  LY(s,sol,cab,0);clipIn(s,[rows(cx-80,cx+80,gy-42,gy-22,4)],cab,sol.slice(0,-1));
  var bed=RP(Math.min(cx-f*76,cx+f*20),gy-52,Math.max(cx-f*76,cx+f*20),gy-20);LY(s,sol,bed,0);clipIn(s,[hatch(bed,2.4,f*45)],bed,sol.slice(0,-1));
  var heap=[[cx-f*74,gy-52]].concat(quad([cx-f*74,gy-52],[cx-f*28,gy-70],[cx+f*18,gy-52],10).slice(1));s.push(heap);
  // snowbanks, road and marker poles
  var bank=[[4,gy-8],[296,gy-8]];var bg=[];
  bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+6,196,RR(R,6,7)));for(var x=10;x<296;x+=38)bg.push([[x,gy-2],[x,gy-30]]);
  bg.push(bumps(4,296,gy-2,6,22));
  // mountains with snowy peaks
  peaks(bg,R,gy-24,RR(R,70,96),RI(R,3,4),RR(R,3,3.6));
  pineT(bg,cx+f*120,gy-6,0.9,2.4);pineT(bg,cx-f*120,gy-6,1.1,2.4);
  return fin(s,R,bg,sol,gy-24);});

S('Log truck on a forest road',['Fir Bound for the Mill','Chains Tight','Gravel and Dust','Long Load, Slow Bends','Out of the High Woods'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,164,170),cx=150-f*RR(R,0,14);
  // logs: stacked circles at the rear end, long cylinders forward
  var lx0=cx-f*90,lx1=cx+f*30,top=gy-70,rows3=[[3,top+30],[2,top+16],[1,top+4]];
  var ends=[];rows3.forEach(function(r,ri){for(var i=0;i<r[0];i++){var y=r[1]+6,x=lx0-f*2+(i-(r[0]-1)/2)*0,yy=r[1]+(i-(r[0]-1)/2)*0;}});
  var logs=[[top+42,7],[top+30,7],[top+18,7],[top+6,6.5]];
  logs.forEach(function(L,i){var y=L[0],r=L[1],xe=lx0-f*(i%2)*4;var end=EP(xe,y,r*0.6,r);LY(s,sol,end,0);s.push(spiral(xe,y,0.5,r*0.5,2,0).map(function(p){return [xe+(p[0]-xe)*0.6,p[1]];}));
    var body=RP(Math.min(xe,lx1),y-r,Math.max(xe,lx1),y+r);LY(s,sol,body,0);clipIn(s,[wave(Math.min(xe,lx1),Math.max(xe,lx1),y-r*0.3,0.8,14),wave(Math.min(xe,lx1),Math.max(xe,lx1),y+r*0.4,0.8,18,1)],body,sol.slice(0,-1));});
  // bunks and chains
  [cx-f*70,cx+f*10].forEach(function(x){LY(s,sol,RP(x-3,top-4,x+3,gy-24),1.2,90);s.push(zz(x-1,x+1,top-2,gy-26,3));});
  // trailer, wheels, cab
  LY(s,sol,RP(Math.min(lx0,lx1+f*30),gy-26,Math.max(lx0,lx1+f*30),gy-20),1.4,0);
  [lx0+f*10,lx0+f*36,cx+f*40,cx+f*90].forEach(function(x){tyre(s,sol,x,gy-12,12,1.4);});
  var cx2=cx+f*70,cab=[[cx2,gy-24],[cx2,gy-76],[cx2+f*34,gy-76],[cx2+f*46,gy-50],[cx2+f*56,gy-48],[cx2+f*56,gy-24]];
  LY(s,sol,RP(Math.min(cx2-f*6,cx2-f*1),gy-96,Math.max(cx2-f*6,cx2-f*1),gy-70),1,90);
  win(s,Math.min(cx2+f*6,cx2+f*28),gy-70,22,18,0);LY(s,sol,cab,0);clipIn(s,[rows(cx2-60,cx2+60,gy-44,gy-26,3.6)],cab,sol.slice(0,-1));
  // road and fir forest
  var bg=[];gnd(bg,R,gy);for(var t=0;t<RI(R,12,16);t++)pineT(bg,RR(R,6,294),gy-RR(R,4,12),RR(R,1,1.6),0);
  hills(bg,R,gy-30,RR(R,30,50),0);
  return fin(s,R,bg,sol,gy-4);});

S('Horsebox at a showground',['Rosettes on the Tack Room','Ramp Down, Ready','Saddle on the Gate','County Show, Morning','Hay Net Hung'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,166,172),cx=150+f*RR(R,-10,10),bw=RR(R,84,90),bt=gy-90;
  // hay net, bucket and a saddle on a gate
  var gx=cx-f*(bw+34);var gate=[];for(var i=0;i<5;i++)gate.push([[gx-26,gy-8-i*9],[gx+26,gy-8-i*9]]);gate.forEach(function(g){LY(s,sol,[g[0],g[1],[g[1][0],g[1][1]+2.4],[g[0][0],g[0][1]+2.4]],0);});
  var sd=[[gx-16,gy-46],[gx-10,gy-56],[gx+10,gy-56],[gx+16,gy-46],[gx+10,gy-30],[gx-10,gy-30]];LY(s,sol,sd,1.4,30);
  [gx-26,gx+26].forEach(function(x){LY(s,sol,RP(x-3,gy-52,x+3,gy),1.2,90);});
  var bk=cx+f*(bw+20);LY(s,sol,[[bk-10,gy-20],[bk+10,gy-20],[bk+8,gy],[bk-8,gy]],0);s.push(arc(bk,gy-20,10,8,PI,TAU));
  // horsebox: cab over, body with windows, ramp down
  var body=RP(cx-bw,bt,cx+bw,gy-20);
  [cx-bw*0.6,cx+bw*0.45].forEach(function(x){tyre(s,sol,x,gy-12,13,1.4);});
  var ramp=[[cx-f*bw,gy-20],[cx-f*bw,gy-24],[cx-f*(bw+42),gy-2],[cx-f*(bw+42),gy]];LY(s,sol,ramp,0);clipIn(s,[zz(Math.min(cx-f*bw,cx-f*(bw+42)),Math.max(cx-f*bw,cx-f*(bw+42)),gy-26,gy,4)],ramp,sol.slice(0,-1));
  var cabx=cx+f*bw,cab=[[cabx,gy-20],[cabx,bt+10],[cabx+f*20,bt+16],[cabx+f*30,gy-50],[cabx+f*34,gy-20]];win(s,Math.min(cabx+f*4,cabx+f*20),bt+24,16,16,0);LY(s,sol,cab,0);
  for(var w=0;w<3;w++){var x=cx-bw+20+w*44;LY(s,sol,RP(x,bt+12,x+26,bt+28),0);s.push(zz(x,x+26,bt+12,bt+28,4));}
  // rosettes on the side
  [cx-20,cx].forEach(function(x){LY(s,sol,scallop(x,bt+46,6,6,10,0.2),0);s.push([[x-3,bt+52],[x-5,bt+64]]);s.push([[x+3,bt+52],[x+5,bt+64]]);});
  LY(s,sol,body,0);clipIn(s,[rows(cx-bw,cx+bw,bt+36,gy-22,RR(R,4.2,5))],body,sol.slice(0,-1));
  // showground: tents and bunting, grass
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));
  [RR(R,20,60),RR(R,240,280)].forEach(function(tx){bg.push([[tx-28,gy],[tx-24,gy-34],[tx,gy-52],[tx+24,gy-34],[tx+28,gy]]);bg.push(zz(tx-24,tx+24,gy-34,gy,6));});
  bg.push(flagLine([4,40],[296,46],14,10,7));
  return fin(s,R,bg,sol,gy);});

S('Narrow-gauge train in the hills',['Two Feet Between Rails','Slate Line, Steam Up','Through the Cutting','Little Engine, Long Climb','Three Coaches and a Whistle'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,156),ex=150+f*RR(R,30,50);
  // smoke billows from the chimney
  var sm=[ex+f*24,gy-62];var puffs=[];for(var i=0;i<5;i++){var c=[sm[0]-f*i*16,sm[1]-10-i*7];puffs.push(c);}
  puffs.forEach(function(c,i){LY(s,sol,scallop(c[0],c[1],8+i*2,6+i*1.2,7,0.15),0);});
  // engine: tank, cab, chimney, dome, wheels with coupling rod
  [ex-f*8,ex+f*14].forEach(function(x){wheelL(s,sol,x,gy-9,9,8,0);LY(s,sol,EP(x,gy-9,9,9),0);});s.push([[ex-f*8,gy-6],[ex+f*14,gy-6]]);
  LY(s,sol,RP(sm[0]-3,sm[1],sm[0]+3,gy-44),0);LY(s,sol,EP(ex+f*2,gy-46,5,4),0);
  var boil=RP(Math.min(ex-f*12,ex+f*30),gy-44,Math.max(ex-f*12,ex+f*30),gy-18);LY(s,sol,boil,0);clipIn(s,[rows(ex-40,ex+40,gy-40,gy-20,3.2)],boil,sol.slice(0,-1));
  var cab=[[ex-f*12,gy-18],[ex-f*12,gy-60],[ex-f*36,gy-64],[ex-f*36,gy-18]];win(s,Math.min(ex-f*16,ex-f*30),gy-54,12,12,0);LY(s,sol,cab,0);
  LY(s,sol,RP(Math.min(ex-f*38,ex+f*34),gy-20,Math.max(ex-f*38,ex+f*34),gy-14),1.2,0);
  // three small coaches
  for(var c=0;c<3;c++){var x1=ex-f*(44+c*58),x0=x1-f*52,X0=Math.min(x0,x1),X1=Math.max(x0,x1);
    [X0+10,X1-10].forEach(function(x){LY(s,sol,EP(x,gy-6,6,6),0);});
    var roof=[[X0-2,gy-46],[X0+4,gy-52],[X1-4,gy-52],[X1+2,gy-46]];LY(s,sol,roof,1.4,0);
    for(var w=0;w<3;w++)win(s,X0+5+w*16,gy-42,10,12,0);var B=RP(X0,gy-46,X1,gy-12);LY(s,sol,B,0);clipIn(s,[rows(X0,X1,gy-26,gy-12,3)],B,sol.slice(0,-1));}
  // track on a ledge, hills and a slate wall
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push([[4,gy+4],[296,gy+4]]);for(var x=6;x<296;x+=8)bg.push([[x,gy],[x-2,gy+5]]);
  bg.push(brickS(4,gy+5,296,gy+24,16,6));gnd(bg,R,gy+24);
  hills(bg,R,gy-20,RR(R,40,60),RR(R,3.4,4.2),[],RR(R,20,40));hills(bg,R,gy-50,RR(R,30,50),0);
  return fin(s,R,bg,sol,gy-20);});

S('River delta from above',['A Thousand Channels','Silt Fanning to Sea','Braided Water','Where the River Lets Go','Seen from the Plane'],function(R){
  var s=[],sol=[],f=sgn(R),apex=[150+RR(R,-30,30),4],sea=RR(R,148,156),n=RI(R,5,6),tubes=[];
  for(var i=0;i<n;i++){var end=[30+i*(240/(n-1))+RR(R,-10,10),sea+2],mid=[apex[0]+(end[0]-apex[0])*0.4+RR(R,-18,18),apex[1]+(sea-apex[1])*0.45];
    var sp=curve([[apex[0]+(i-(n-1)/2)*3,apex[1]],[apex[0]+(mid[0]-apex[0])*0.25,apex[1]+28],mid,[end[0]+RR(R,-10,10),sea-30],end],8);
    var T=tube(sp,function(u){return 2.4+u*RR(R,5,7);});LY(s,sol,T.P,0);s.push(sp.map(function(p,k){return [p[0]+0.8*Math.sin(k*0.9),p[1]];}));tubes.push(T.P);}
  // a few side creeks
  for(var c=0;c<RI(R,2,3);c++){var src=tubes[RI(R,0,n-1)],p=src[Math.floor(src.length*RR(R,0.15,0.4))],d=p[0]<150?-1:1,q=[p[0]+d*RR(R,30,60),p[1]+RR(R,30,60)];
    var T2=tube(curve([p,[(p[0]+q[0])/2,p[1]+10],q],6),function(u){return 1.6-u;});LY(s,sol,T2.P,0);tubes.push(T2.P);}
  // fields on the higher ground near the corners
  [[8,8,70,60],[230,10,292,64]].forEach(function(q){var cols=3,w=(q[2]-q[0])/cols;for(var k=0;k<cols;k++){var P=RP(q[0]+k*w+1,q[1],q[0]+(k+1)*w-1,q[3]);if(tubes.some(function(t){return t.some(function(pt){return pip(pt,P);});}))continue;
    LY(s,sol,P,0);clipIn(s,[hatch(P,RR(R,2.2,3),k%2?0:90)],P,sol.slice(0,-1));}});
  // marsh: one hatch over the whole land with the channels cut out, plus scalloped reed patches
  var land=RP(4,4,296,sea);clipIn(s,[hatch(land,RR(R,5.2,5.6),f*RR(R,25,40))],land,sol);
  // sea with silt plumes at the mouths
  var bg=[];bg.push([[4,sea],[296,sea]]);
  for(var m=0;m<n;m++){var e=tubes[m][Math.floor(tubes[m].length/2)];bg.push(scallop(e[0],sea+12,12,7,6,0.2));}
  bg.push(waterS(R,4,296,sea+5,195,RR(R,4.6,5.2),1));behind(s,bg,sol);return s;});

S('Tulip fields in rows',['Stripes to the Horizon','April in the Bulb Fields','Red, Yellow, Red','Rows Meeting at a Point','Cut for Market'],function(R){
  var s=[],sol=[],f=sgn(R),hz=RR(R,92,100),vx=150+f*RR(R,20,60);
  // close tulips in the foreground
  for(var i=0;i<RI(R,7,9);i++){var x=10+i*36+RR(R,-6,6),b=RR(R,186,194),h=RR(R,32,44),tp=[x+RR(R,-4,4),b-h];
    LY(s,sol,[[tp[0]-6,tp[1]],[tp[0]-7,tp[1]-10],[tp[0]-3,tp[1]-7],[tp[0],tp[1]-13],[tp[0]+3,tp[1]-7],[tp[0]+7,tp[1]-10],[tp[0]+6,tp[1]],[tp[0],tp[1]+4]],i%2?1.3:0,0);
    s.push([[tp[0],tp[1]+4],[x,b]]);lf(s,sol,[x,b],[x-RR(R,8,12),b-RR(R,16,22)],3.2,0,0);}
  // field stripes converging to the vanishing point, alternating textures
  var n=RI(R,8,9),xs=[];for(var j=0;j<=n;j++)xs.push(vx+(4+j*292/n-vx)*2.6);
  for(var j=0;j<n;j++){var Q=[[vx+(xs[j]-vx)*0.012,hz],[vx+(xs[j+1]-vx)*0.012,hz],[xs[j+1],196],[xs[j],196]];
    var mx=(xs[j]+xs[j+1])/2,ang=Math.atan2(196-hz,mx-vx)*180/PI;
    if(j%2===0){var lines=[],d=1;for(var y=hz+3,g=1.6;y<196;g*=1.16,y+=g){var t=(y-hz)/(196-hz),xl=Q[0][0]+(Q[3][0]-Q[0][0])*t,xr=Q[1][0]+(Q[2][0]-Q[1][0])*t;lines.push(d>0?[xl,y]:[xr,y],d>0?[xr,y]:[xl,y]);d=-d;}behind(s,[lines],sol);}
    else behind(s,hatch(Q,3.4,ang),sol);
    behind(s,[[Q[0],Q[3]]],sol);}
  // windmill and farm on the horizon
  var mx=vx-f*RR(R,70,90),mb=hz;var tw=[[mx-8,mb],[mx-5,mb-34],[mx+5,mb-34],[mx+8,mb]];LY(s,sol,tw,1.4,90);
  for(var k=0;k<4;k++)millSail(s,sol,[mx,mb-34],k*PI/2+0.4,3,28,4);
  var bg=[];bg.push([[4,hz],[296,hz]]);var fx=vx+f*RR(R,40,70);bg.push([[fx-16,hz],[fx-16,hz-12],[fx,hz-22],[fx+16,hz-12],[fx+16,hz]]);
  for(var t=0;t<4;t++)treeR(bg,R,fx+f*(26+t*12),hz,RR(R,5,8),2);
  return fin(s,R,bg,sol,hz);});

S('Mangoes on a branch',['Blush on the Shoulder','Hanging Heavy','Monsoon Orchard','Ripe by Tuesday','Long Stems, Low Fruit'],function(R){
  var s=[],sol=[],f=sgn(R);
  var br=[[f>0?4:296,RR(R,30,40)],[150-f*40,RR(R,44,54)],[150+f*60,RR(R,36,46)],[f>0?296:4,RR(R,52,62)]];
  // mangoes on long stems
  var fr=[];for(var i=0;i<RI(R,4,5);i++){var t=0.2+i*0.16+RR(R,-0.03,0.03),p=lerp(br[Math.min(2,Math.floor(t*3))],br[Math.min(3,Math.floor(t*3)+1)],(t*3)%1),L=RR(R,24,50),c=[p[0]+RR(R,-8,8),p[1]+L+26];fr.push([p,c]);}
  fr.forEach(function(q,i){var c=q[1],a=RR(R,-0.4,0.4),rx=RR(R,18,20),ry=RR(R,26,29);
    var M=rot(blob([[c[0],c[1]-ry],[c[0]+rx,c[1]-ry*0.4],[c[0]+rx*0.8,c[1]+ry*0.6],[c[0]-rx*0.2,c[1]+ry],[c[0]-rx*0.9,c[1]+ry*0.3],[c[0]-rx*0.7,c[1]-ry*0.6]],5),c[0],c[1],a);
    LY(s,sol,M,0);clipIn(s,[hatch(EP(c[0]+rx*0.6,c[1]+ry*0.3,rx*0.7,ry),1.4,60)],M,sol.slice(0,-1));s.push(arc(c[0]-rx*0.3,c[1]-ry*0.3,rx*0.3,ry*0.3,PI,PI*1.6));
    LS(s,sol,quad(q[0],[q[0][0]+4,(q[0][1]+c[1])/2],[c[0],c[1]-ry]));});
  // long leaves in drooping clusters
  for(var k=0;k<RI(R,16,18);k++){var t=RR(R,0.03,0.97),p=lerp(br[Math.min(2,Math.floor(t*3))],br[Math.min(3,Math.floor(t*3)+1)],(t*3)%1),d=sgn(R),tip=[p[0]+d*RR(R,20,34),p[1]+RR(R,20,40)];
    var L=lens(p,tip,RR(R,5,6.5));LY(s,sol,L,0);s.push([p,tip]);if(k%2)clipIn(s,[hatch(L,1.6,40)],L,sol.slice(0,-1));}
  bough(s,sol,R,br,6,3,2);
  behind(s,[hatch(RP(4,4,296,150),RR(R,8.5,9.5),RR(R,-20,20))],sol);behind(s,[rows(4,296,150,196,4)],sol);return s;});

S('Raspberry canes',['Picked Warm','Netted Against Birds','July Row','A Punnet Each','Cane and Wire'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,170,176);
  // punnet in front
  var px=150+f*RR(R,40,60),pn=[[px-30,gy-24],[px+30,gy-24],[px+26,gy],[px-26,gy]];for(var b=0;b<7;b++){LY(s,sol,scallop(px-22+b*7.5,gy-28-(b%2)*3,4.5,4,6,0.15),0);}LY(s,sol,pn,0);clipIn(s,[hatch(pn,4,45),hatch(pn,4,-45)],pn,sol.slice(0,-1));
  // canes with berries and leaves tied to wires
  var wires=[70,110,150];var xs=[];for(var i=0;i<RI(R,6,7);i++)xs.push(30+i*40+RR(R,-6,6));
  xs.forEach(function(x){var lean=RR(R,-10,10),top=[x+lean,RR(R,24,40)],cane=quad([x,gy],[x+lean*0.3,(gy+top[1])/2],top,10);
    for(var j=0;j<RI(R,2,3);j++){var p=cane[Math.floor(RR(R,0.15,0.6)*cane.length)],d=sgn(R),c=[p[0]+d*RR(R,6,10),p[1]+RR(R,6,12)];s.push([p,c]);LY(s,sol,scallop(c[0],c[1]+4,4.6,5.2,7,0.14),0);}
    for(var k=0;k<RI(R,3,4);k++){var p2=cane[Math.floor(RR(R,0.1,0.9)*cane.length)],d2=sgn(R),tip=[p2[0]+d2*RR(R,16,22),p2[1]-RR(R,0,10)];var L=lens(p2,tip,RR(R,5,6.5));LY(s,sol,L,0);clipIn(s,[pinn(p2,tip,4,6,1)],L,sol.slice(0,-1));}
    LS(s,sol,cane);});
  var bg=[];wires.forEach(function(y){bg.push([[4,y],[296,y]]);});[8,150,292].forEach(function(x){bg.push(RP(x-3,20,x+3,gy));});
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,5,R));
  hills(bg,R,RR(R,96,104),RR(R,10,20),0);return fin(s,R,bg,sol,gy);});

S('Runner beans on canes',['Scarlet Flowers First','Wigwam of Hazel','Climbing Anticlockwise','Pods by the Handful','Allotment, Late Summer'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,172,178),cx=150+f*RR(R,-20,0),apx=[cx,RR(R,18,24)];
  // pods hanging, red flower sprays, heart leaves along twining stems
  var bases=[];for(var i=0;i<5;i++)bases.push([cx-70+i*35,gy]);
  bases.forEach(function(b,i){var cane=[b,apx];var tw=[];for(var k=0;k<=24;k++){var t=k/24,p=lerp(b,apx,t*0.92);tw.push([p[0]+4*Math.sin(t*14+i),p[1]]);}
    for(var j=0;j<3;j++){var p=tw[4+j*6],d=i<3?-1:1,c=[p[0]+d*12,p[1]+4];LY(s,sol,tube([c,[c[0]+d*2,c[1]+RR(R,24,32)]],function(u){return 2.6*(1-u*0.4);}).P,0);}
    for(var q=0;q<2;q++){var p3=tw[8+q*7],d3=i<3?-1:1,lc=[p3[0]+d3*10,p3[1]-2];LY(s,sol,heartP(lc[0],lc[1],7),0);s.push([p3,lc]);}
    if(i%2===0){var fp=tw[18],fc=[fp[0]+RR(R,-8,8),fp[1]-6];for(var m=0;m<3;m++)LY(s,sol,EP(fc[0]+m*3,fc[1]-m*3,2.6,2.2),1,0);}
    LS(s,sol,tw);LY(s,sol,tube(cane,function(){return 1.6;}).P,0);});
  LY(s,sol,RP(apx[0]-6,apx[1]-2,apx[0]+6,apx[1]+3),1,0);
  // trug of picked beans
  var tx=cx+f*RR(R,100,110);var trug=[[tx-26,gy-16],[tx+26,gy-16],[tx+20,gy],[tx-20,gy]];for(var p=0;p<5;p++)LY(s,sol,tube([[tx-22+p*9,gy-16],[tx-12+p*9,gy-24]],function(){return 2;}).P,0);
  LY(s,sol,trug,0);clipIn(s,[rows(tx-26,tx+26,gy-13,gy,3)],trug,sol.slice(0,-1));s.push(arc(tx,gy-16,26,24,PI,TAU));
  var bg=[];gnd(bg,R,gy);bg.push(comb(4,296,gy-8,24,10));bg.push([[4,gy-26],[296,gy-26]]);
  var sx=cx-f*RR(R,100,110);bg.push([[sx-24,gy-28],[sx-24,gy-60],[sx,gy-74],[sx+24,gy-60],[sx+24,gy-28]]);bg.push(zz(sx-24,sx+24,gy-60,gy-28,5));
  return fin(s,R,bg,sol,gy-26);});

MASTER={name:'Forest canopy from below',titles:['Looking Straight Up','Crown Shyness','Where the Trunks Meet','Lying in the Leaves','Light Through the Roof','Nine Trees, One Sky'],build:function(R){
  var s=[],sol=[],V=[150+RR(R,-20,20),100+RR(R,-10,10)],n=RI(R,7,9),a0=R()*TAU,trunks=[];
  function edgeP(a){var dx=Math.cos(a),dy=Math.sin(a),tx=dx>0?(296-V[0])/dx:(4-V[0])/dx,ty=dy>0?(196-V[1])/dy:(4-V[1])/dy,t=Math.min(Math.abs(tx),Math.abs(ty));return [V[0]+dx*t,V[1]+dy*t];}
  function trunk(a,stop,w0,w1,bend){var b=edgeP(a),L=Math.hypot(b[0]-V[0],b[1]-V[1]),tip=lerp(V,b,stop/L),dx=(tip[0]-b[0])/L,dy=(tip[1]-b[1])/L,nx=-dy,ny=dx,Ls=[],Rs=[];
    for(var k=0;k<=10;k++){var t=k/10,c=lerp(b,tip,t),w=w0+(w1-w0)*t,o=bend*Math.sin(t*PI);Ls.push([c[0]+nx*(w+o),c[1]+ny*(w+o)]);Rs.push([c[0]-nx*(w-o),c[1]-ny*(w-o)]);}
    return {b:b,tip:tip,L:Ls,R:Rs,a:a,P:Ls.concat(Rs.slice().reverse())};}
  for(var i=0;i<n;i++){var a=a0+i*TAU/n+RR(R,-0.1,0.1);trunks.push(trunk(a,RR(R,50,62),RR(R,17,24),RR(R,4,6),RR(R,-5,5)));}
  // the canopy: a ring of crowns (one sector per tree, scalloped edges) around open sky in the middle
  var Ro=RR(R,84,92),Ri=RR(R,30,36),ky=0.88;
  function rad(r0,amp,th,ph){return r0+amp*(0.6*Math.abs(Math.sin(th*7+ph))+0.4*Math.abs(Math.sin(th*17+ph*2.3)))+amp*0.5*Math.sin(th*3+ph);}
  var ph1=R()*6,ph2=R()*6,cuts=[];for(var i2=0;i2<n;i2++)cuts.push(trunks[i2].a+PI/n+RR(R,-0.12,0.12));
  for(var q=0;q<n;q++){var t0=cuts[(q+n-1)%n],t1=cuts[q];if(t1<t0)t1+=TAU;var P=[],m2=40;
    for(var k=0;k<=m2;k++){var th=t0+(t1-t0)*k/m2,r=rad(Ro,10,th,ph1);P.push([V[0]+Math.cos(th)*r,V[1]+Math.sin(th)*r*ky]);}
    for(var k=m2;k>=0;k--){var th2=t0+(t1-t0)*k/m2,r2=rad(Ri,7,th2,ph2);P.push([V[0]+Math.cos(th2)*r2,V[1]+Math.sin(th2)*r2*ky]);}
    LY(s,sol,P,0);var mid=(t0+t1)/2;if(q%2)behind(s,[hatch(P,RR(R,2,2.4),mid*57.3+(q%3)*25)],sol.slice(0,-1));else{clipIn(s,[rotateAbout(scallopRows(V[0]-Ro-12,V[0]+Ro+12,V[1]-Ro,V[1]+Ro,RR(R,8,10),RR(R,5.2,5.8)),V[0],V[1],mid+PI/2)],P,sol.slice(0,-1));}
    // a few leaf sprays along the outer edge of each crown
    for(var l=0;l<2;l++){var th3=t0+(t1-t0)*(0.3+l*0.4),r3=rad(Ro,10,th3,ph1),p0=[V[0]+Math.cos(th3)*r3,V[1]+Math.sin(th3)*r3*ky],tp=[p0[0]+Math.cos(th3)*12,p0[1]+Math.sin(th3)*12*ky];LS(s,sol,[p0,tp]);LY(s,sol,lens(p0,tp,3.6),0);}}
  // trunks: outline, lengthwise bark furrows (one zigzag stroke each), one shaded side
  trunks.forEach(function(T){LY(s,sol,T.P,0);var o=sol.slice(0,-1);
    var fur=[],d=1;for(var m=1;m<8;m++){var line=[];for(var k=0;k<=10;k++)line.push(lerp(T.L[k],T.R[k],m/8+0.03*Math.sin(k*1.9+m)));if(d<0)line.reverse();A(fur,line);d=-d;}
    behind(s,[fur],o);
    var sh=T.L.concat(T.L.map(function(p,k){return lerp(p,T.R[k],0.3);}).reverse());behind(s,[hatch(sh,1.7,T.a*57+90)],o);
    if(R()<0.45){var k2=RI(R,2,5),c=lerp(T.L[k2],T.R[k2],0.55);LY(s,sol,EP(c[0],c[1],4,5),0);}});
  // a few branches reaching from trunk to crown
  trunks.forEach(function(T,i){if(i%2)return;var p=lerp(T.L[7],T.R[7],0.5),q=[V[0]+Math.cos(T.a+0.25)*(Ro-6),V[1]+Math.sin(T.a+0.25)*(Ro-6)*ky];LY(s,sol,tube([p,lerp(p,q,0.5),q],function(u){return 3.4-2*u;}).P,0);});
  // distant thinner trunks between the near ones
  for(var j=0;j<n;j++){var a2=a0+(j+0.5)*TAU/n+RR(R,-0.08,0.08),T2=trunk(a2,RR(R,70,80),RR(R,7,9),RR(R,2,3),0);LY(s,sol,T2.P,0);var mid=[];for(var k3=0;k3<=10;k3++)mid.push(lerp(T2.L[k3],T2.R[k3],0.5));clipIn(s,[mid],T2.P,sol.slice(0,-1));}
  // sky: soft rings of light in the gap, and the far canopy as rows of scallops beyond the trees
  var hole=EP(V[0],V[1],Ri+2,(Ri+2)*ky),wisp=[];for(var w=0;w<3;w++)wisp.push(wave(V[0]-Ri,V[0]+Ri,V[1]-Ri*0.4+w*Ri*0.4,1.6,RR(R,14,20),R()*6));clipIn(s,wisp,hole,sol);
  behind(s,[rows(4,296,8,192,RR(R,6.5,7.5))],sol.concat([EP(V[0],V[1],Ro,Ro*ky)]));
  return s;}};

NOTES40="Batch 40 (Dec 20). Review of Dec 18-19 plays: strongest were the Sunflower head Super Sketch (dense, held its 20 minutes), portcullis, ancient yew, brewer's dray, lattice-top cherry pie, fly agaric, sandcastle, cine camera, porpoises. Weak: whelk shell and raised pork pie too sparse; python and centipede muddled; cranefly and skylark lost against the background; the jam pan's lattice wall overpowered it. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; no side-on walking quadrupeds; join small marks into one stroke; spirals not hatched rings; keep small subjects big; animals in water must be big. New: the stock behind/clipIn drop a hatch wrapped in [] (batch 40 flattens nested lists); clipIn of a hatch on a scalloped shape cuts every row into its own stroke and slows the planner, so use behind(hatch) there. Daily Super Sketch: Forest canopy from below, looking straight up (type 3); previous two were Bell foundry casting floor (type 1) and Sunflower head with a bumblebee (type 2).";

return {number:40,startedOn:"2026-12-20",notes:NOTES40,master:MASTER||undefined,subjects:SUBJ};
})();
