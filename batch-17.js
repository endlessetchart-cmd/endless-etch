// Endless Etch — batch 17. 48 subjects for 2026-11-27 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

// ---- batch 17 chunk 1: animals, insects, produce ----
S('Okapi',['Forest Zebra, Shy','Stripes Below the Knee','Between the Trunks','Velvet and Bars','Quiet in the Understory'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),ox=RR(R,140,160),sc=RR(R,1.12,1.22),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var P=beast(s,sol,[[-46,-62],[-38,-74],[-10,-77],[14,-75],[26,-80],[32,-96],[38,-110],[46,-118],[56,-119],[66,-110],[71,-101],[65,-97],[55,-99],[48,-94],[44,-78],[40,-60],[30,-52],[0,-50],[-32,-52]],ox,gy,sc,fx,5);
  var legs=[[-38,1],[-28,-1],[26,1],[36,-1]].map(function(l){var x=l[0];return legT(s,sol,Q([[x,-56],[x+2*l[1],-30],[x,-4]]),3.4*sc,1.8*sc);});
  legs.forEach(function(L,i){H(s,L,RR(R,2.3,2.8),RR(R,-8,8));});
  [[-38,0],[-28,0],[26,0],[36,0]].forEach(function(l){s.push(Q([[l[0]-3,-1],[l[0]-3,0],[l[0]+3,0],[l[0]+3,-2]]));});
  clipIn(s,hatch(Q([[-48,-80],[-16,-80],[-16,-48],[-48,-48]]),RR(R,2.6,3.2),RR(R,8,18)*fx),P);
  belly(s,P,gy-62*sc,RR(R,2.2,2.8),fx*70);
  s.push(Q([[49,-115],[42,-130],[54,-120]]));s.push(Q([[54,-119],[55,-126],[58,-119]]));eye(s,ox+fx*56*sc,gy-110*sc,1.4);
  s.push(Q([[66,-103],[69,-101]]));s.push(curve(Q([[-46,-62],[-52,-52],[-50,-40]]),5));
  return forestBG(s,R,bg,sol,gy-2);});

S('Cassowary',['Helmet in the Ferns','Blue Neck, Black Coat','Dinosaur Walking','Rainforest Sentinel','Three-Toed Stride'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,182,186),ox=RR(R,135,165),sc=RR(R,0.9,0.95),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var body=beast(s,sol,[[-44,-84],[-36,-104],[-14,-116],[12,-114],[26,-102],[28,-86],[18,-70],[-4,-62],[-28,-64],[-42,-72]],ox,gy,sc,fx,5);
  s.push(Q([[-42,-72],[-40,-60],[-34,-70],[-30,-58],[-24,-66],[-18,-56],[-12,-64],[-6,-55],[0,-63],[6,-56],[10,-66]]));
  sideShade(s,body,0.6,RR(R,1.8,2.2),fx>0?60:120,fx>0);
  var neck=legT(s,sol,Q([[18,-106],[22,-122],[26,-136],[28,-146]]),6*sc,3.6*sc);
  var hd=Q(EP(32,-150,8,5.5));SOL(s,sol,hd);var cq=Q([[26,-152],[28,-166],[34,-162],[37,-152]]);FS(s,sol,cq,1.1,90);
  s.push(Q([[39,-152],[48,-149],[39,-147]]));eye(s,ox+fx*33*sc,gy-151*sc,1.1);
  [[22,-122],[25,-121]].forEach(function(w,i){var l=Q(lens([w[0],w[1]],[w[0]+1,w[1]+10+i*2],2.4));SOL(s,sol,l);H(s,l,0.9,0);});
  clipIn(s,[zz(ox-40,ox+40,gy-148*sc,gy-100*sc,2.6)],neck);
  [[-8,1],[8,-1]].forEach(function(l){var L=legT(s,sol,Q([[l[0],-66],[l[0]+4*l[1],-36],[l[0],-6]]),4.6*sc,2.4*sc);H(s,L,2.2,0);
    s.push(Q([[l[0],-5],[l[0]+12,0]]));s.push(Q([[l[0],-5],[l[0]+4,0]]));s.push(Q([[l[0],-5],[l[0]-8,0]]));});
  return forestBG(s,R,bg,sol,gy-2);});

S('Secretary bird',['Quills Behind the Ear','Stamping in the Grass','Long Legs, Grey Coat','The Snake Hunter','Morning Patrol'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),ox=RR(R,135,165),sc=RR(R,1.1,1.2),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var body=beast(s,sol,[[-34,-104],[-12,-118],[14,-118],[30,-110],[28,-96],[8,-88],[-18,-90],[-32,-96]],ox,gy,sc,fx,5);
  var wing=Q([[-34,-104],[-14,-114],[10,-108],[2,-96],[-24,-96]]);FS(s,sol,wing,RR(R,1.4,1.8),fx*20);
  var tail=Q([[-34,-100],[-62,-66],[-58,-64],[-30,-96]]);FS(s,sol,tail,1.4,fx*-50);s.push(Q([[-58,-66],[-70,-52]]));s.push(Q([[-54,-70],[-64,-56]]));
  var neck=legT(s,sol,Q([[22,-114],[28,-126],[32,-136]]),4.8*sc,3.4*sc);
  var hd=Q(EP(36,-140,8,6));SOL(s,sol,hd);s.push(Q([[43,-142],[49,-140],[50,-136],[46,-138]]));
  var eyeP=Q(EP(39,-141,3.2,2.2));s.push(poly(eyeP));H(s,eyeP,0.8,0);
  for(var i=0;i<RI(R,6,8);i++){var y=-146+i*2.4;s.push(Q([[30,y],[14-RR(R,0,6),y-6+i*1.2],[17,y-4+i*1.2]]));}
  [[-6,1],[8,-1]].forEach(function(l){var th=Q([[l[0]-5,-92],[l[0]+5,-92],[l[0]+3,-70],[l[0]-3,-70]]);FS(s,sol,th,0.9,0);
    s.push(Q([[l[0]-1.2,-70],[l[0]-1.2,-4],[l[0]-8,0]]));s.push(Q([[l[0]+1.2,-70],[l[0]+1.2,-4],[l[0]+10,0]]));s.push(Q([[l[0],-3],[l[0]+3,0]]));});
  return savannaBG(s,R,bg,sol,gy-2);});

S('Komodo dragon',['Island Heavyweight','Tasting the Air','Low and Slow','Scales in the Sun','Dragon at Noon'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,170,176),ox=RR(R,145,160),sc=RR(R,1.05,1.15),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var sp=curve(Q([[-122,-8],[-90,-14],[-50,-20],[-10,-26],[30,-28],[62,-26],[86,-24],[100,-22]]),8);
  var T=tube(sp,function(u){return (u<0.55?1.2+13*Math.pow(u/0.55,1.1):u<0.82?14.2-5*(u-0.55)/0.27:9.2-6.4*(u-0.82)/0.18)*sc;});
  var P=T.P;SOL(s,sol,P);
  clipIn(s,[scallopRows(ox-140,ox+140,gy-46*sc,gy,RR(R,5,6),RR(R,3,3.6))],P);
  belly(s,P,gy-22*sc,1.6,fx*20);
  [[40,1],[-30,1],[30,-1],[-40,-1]].forEach(function(l,i){var far=l[1]<0,L=legT(s,sol,Q([[l[0],-24],[l[0]+(far?-6:10),-12],[l[0]+(far?-2:14),-2]]),(far?4:6)*sc,3*sc);
    if(far)H(s,L,1.4,30);var f=Q([[l[0]+(far?-2:14),-2]])[0];for(var k=-1;k<=1;k++)s.push([f,[f[0]+fx*(5+k*1.5)*sc,f[1]+2+k]]);});
  var tip=sp[sp.length-1];s.push([tip,[tip[0]+fx*10,tip[1]+1],[tip[0]+fx*14,tip[1]-2]]);s.push([[tip[0]+fx*10,tip[1]+1],[tip[0]+fx*14,tip[1]+3]]);
  eye(s,ox+fx*88*sc,gy-29*sc,1.4);s.push(Q([[80,-21],[96,-20]]));
  gnd(bg,R,gy);rocks(s,sol,R,4,60,gy+2,RR(R,12,18),2);hills(bg,R,gy-2,RR(R,22,34),5);return fin(s,R,bg,sol,gy-3);});

S('Alpaca',['Fleece in the Highlands','Banana Ears','Woolly Neck, Calm Eyes','Grazing Above the Clouds','The Shorn One Next'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),ox=RR(R,135,165),sc=RR(R,1.08,1.18),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var core=blob(Q([[-46,-66],[-40,-86],[-10,-92],[16,-90],[24,-104],[22,-128],[30,-140],[42,-138],[44,-120],[40,-96],[38,-74],[24,-60],[-30,-58]]),5);
  var P=scallopOutline(core);SOL(s,sol,P);clipIn(s,[scallopRows(ox-80,ox+80,gy-140*sc,gy-56*sc,RR(R,6,7.5),RR(R,4,5))],P);
  var hd=Q([[32,-140],[38,-148],[48,-148],[58,-140],[60,-134],[54,-130],[40,-132]]);var HP=blob(hd,4);SOL(s,sol,HP);
  s.push(Q([[40,-147],[38,-160],[44,-150]]));s.push(Q([[46,-148],[48,-160],[50,-148]]));eye(s,ox+fx*48*sc,gy-141*sc,1.3);s.push(Q([[58,-135],[56,-132]]));
  var top=Q(scallop(42,-148,7,4,7,0.3));s.push(top);
  [[-36,1],[-24,-1],[24,1],[34,-1]].forEach(function(l){var L=legT(s,sol,Q([[l[0],-60],[l[0]+l[1]*2,-30],[l[0],-3]]),3.6*sc,2.2*sc);if(l[1]<0)H(s,L,1.6,80);
    s.push(Q([[l[0]-4,0],[l[0]-1,-3]]));s.push(Q([[l[0]+4,0],[l[0]+1,-3]]));s.push(Q(scallop(l[0],-58,5,3,6,0.3)));});
  gnd(bg,R,gy,RR(R,4,4.6));bg.push(tufts(4,296,gy,4,R));peaks(bg,R,gy-6,RR(R,50,70),RI(R,3,4));
  var fy=gy-RR(R,14,22);bg.push([[4,fy],[296,fy]]);for(var x=10;x<296;x+=RR(R,26,34))bg.push([[x,gy-2],[x,fy-4]]);
  return fin(s,R,bg,sol,gy-50);});

S('Lynx in the snow',['Tufts and Big Paws','First Snow Hunter','Silent in the Spruce','Snowshoe Feet','Ear Tips Listening'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),ox=RR(R,140,160),sc=RR(R,1.25,1.4),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var P=beast(s,sol,[[-52,-46],[-40,-58],[-10,-62],[20,-60],[32,-66],[38,-80],[50,-86],[62,-82],[68,-72],[62,-62],[50,-58],[44,-46],[38,-34],[-30,-34],[-46,-38]],ox,gy,sc,fx,5);
  [[-36,1],[-24,-1],[30,1],[42,-1]].forEach(function(l){var L=legT(s,sol,Q([[l[0],-40],[l[0]+l[1]*2,-22],[l[0],-6]]),5*sc,4*sc);if(l[1]<0)H(s,L,1.8,80);var pw=Q(EP(l[0]+2,-4,7,4));SOL(s,sol,pw);s.push(Q([[l[0]+1,-1],[l[0]+1,-4]]));s.push(Q([[l[0]+4,-1],[l[0]+4,-4]]));});
  clipIn(s,hatch(Q([[-60,-66],[34,-66],[34,-52],[-60,-52]]),RR(R,1.8,2.2),fx*10),P);
  var tl=Q(EP(-54,-50,6,4));FS(s,sol,tl,0.9,0);
  s.push(Q([[50,-86],[49,-98],[56,-84]]));s.push(Q([[49,-98],[48,-104]]));s.push(Q([[58,-84],[60,-96],[64,-82]]));s.push(Q([[60,-96],[61,-102]]));
  s.push(Q([[46,-64],[44,-58],[50,-60],[48,-54],[54,-57],[56,-52],[60,-58]]));
  eye(s,ox+fx*56*sc,gy-76*sc,1.4);s.push(Q([[66,-72],[68,-70],[66,-68]]));s.push(Q([[64,-67],[74,-70]]));s.push(Q([[64,-66],[74,-64]]));
  [[-30,-48],[-16,-44],[-4,-50],[10,-46],[20,-52],[-24,-40],[2,-40],[16,-40]].forEach(function(p){if(R()<0.8)s.push(Q([[p[0],p[1]],[p[0]+2,p[1]+1.2],[p[0]+3.4,p[1]]]));});
  return snowBG(s,R,bg,sol,gy-2);});

S('Manatee',['Sea Cow Drifting','Slow Grazer','Paddle Tail','Warm Spring Visitor','Gentle in the Shallows'],function(R){
  var s=[],sol=[],bg=[],bed=RR(R,168,176),ox=RR(R,150,170),oy=RR(R,108,122),sc=RR(R,1.05,1.15),fx=sgn(R);
  function Q(P){return M(P,ox,oy,sc,fx);}
  var P=beast(s,sol,[[-86,-6],[-70,-18],[-40,-28],[0,-32],[36,-28],[62,-20],[80,-14],[90,-4],[88,6],[78,12],[56,14],[20,18],[-30,14],[-70,8],[-86,4],[-110,16],[-126,4],[-124,-14],[-106,-22]],ox,oy,sc,fx,4);
  belly(s,P,oy+4*sc,RR(R,2.2,2.6),fx*15);
  for(var i=0;i<4;i++){var x=-40+i*22;s.push(curve(Q([[x,-26+i],[x+4,-10],[x,4]]),5));}
  var fl=Q([[44,8],[54,24],[46,30],[36,14]]);FS(s,sol,fl,1.2,fx*60);
  eye(s,ox+fx*68*sc,oy-12*sc,1.1);s.push(curve(Q([[84,-8],[86,-2],[84,4]]),4));
  [[86,-2],[88,2],[84,0]].forEach(function(p){s.push(Q([[p[0],p[1]],[p[0]+1,p[1]+0.8]]));});
  seabed(bg,R,bed,RI(R,3,5));var t=bed-2;for(var x=8;x<296;x+=RR(R,12,20)){var h=RR(R,14,30);bg.push(curve([[x,t],[x+3,t-h*0.5],[x+1,t-h]],4));}
  behind(s,bg,sol);return waterBG(s,R,sol,8,bed-6);});

S('Tarsier on a branch',['All Eyes Tonight','Moon-Eyed Climber','Grip of Tiny Fingers','Small Hours Hunter','Staring Back'],function(R){
  var s=[],sol=[],bg=[],ox=RR(R,140,160),oy=RR(R,98,108),sc=RR(R,1.05,1.12),fx=sgn(R);
  function Q(P){return M(P,ox,oy,sc,fx);}
  var bx0=Q([[-120,70]])[0],bx1=Q([[110,-80]])[0],br=tube(curve([bx0,Q([[-30,20]])[0],Q([[40,-30]])[0],bx1],8),function(u){return 9-4*u;});SOL(s,sol,br.P);clipIn(s,[zz(4,296,4,196,RR(R,4,5))].map(function(z){return z;}),br.P);
  var body=beast(s,sol,[[-14,-8],[-18,16],[-10,40],[8,44],[20,30],[18,6],[10,-8]],ox,oy,sc,fx,5);
  clipIn(s,hatch(Q([[0,-10],[30,-10],[30,50],[0,50]]),RR(R,1.8,2.2),fx*70),body);
  var hd=Q(EP(0,-34,30,25));SOL(s,sol,hd);
  [[-28,-52],[28,-52]].forEach(function(e){var ear=Q(EP(e[0],e[1],11,13));SOL(s,sol,ear);s.push(Q(EP(e[0],e[1],6,8)).concat([Q(EP(e[0],e[1],6,8))[0]]));});
  [[-12,-36],[12,-36]].forEach(function(e){var c=Q([[e[0],e[1]]])[0];s.push(circle(c[0],c[1],12*sc));s.push(circle(c[0],c[1],7*sc));H(s,EP(c[0],c[1],5*sc,5*sc),0.9,0);s.push(circle(c[0]+2,c[1]-2,1.4));});
  s.push(Q([[-2,-20],[0,-17],[2,-20]]));s.push(Q([[-6,-14],[0,-12],[6,-14]]));
  [[-16,8],[16,4],[-12,40],[16,38]].forEach(function(f,i){var t=Q([[f[0],f[1]],[f[0]+(i%2?14:-14),f[1]+10]]);s.push(t);for(var k=0;k<3;k++){var e=[t[1][0]+(k-1)*3,t[1][1]+3];s.push([t[1],e]);s.push(circle(e[0],e[1]+1,1.2));}});
  s.push(curve(Q([[10,42],[22,70],[14,96],[22,110]]),6));
  for(var i=0;i<RI(R,4,6);i++){var t2=RR(R,0.1,0.9),p=br.L[Math.floor(t2*(br.L.length-1))],a=RR(R,-2.4,-0.6),L=RR(R,22,32);leafL(bg,[],p,[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L],RR(R,6,9),1.6);}
  return fin(s,R,bg,sol,196);});

S('Vulture on a dead tree',['Waiting Above the Plain','Bare Head, Heavy Shoulders','The Patient One','Silver Snag','Thermals Later'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,182,188),fx=sgn(R),tx=fx>0?RR(R,96,118):RR(R,182,204);
  var tr=legT(s,sol,curve([[tx,gy],[tx+fx*4,gy-60],[tx-fx*2,gy-110],[tx+fx*6,gy-150]],6),10,4);H(s,tr,2.4,80*fx);
  var bx=tx+fx*2,by=gy-RR(R,92,100),br=legT(s,sol,curve([[bx,by],[bx+fx*40,by-6],[bx+fx*90,by+2],[bx+fx*120,by-10]],6),4.4,1.6);
  s.push(curve([[tx-fx*2,gy-120],[tx-fx*30,gy-140],[tx-fx*44,gy-160]],6));s.push(curve([[tx+fx*6,gy-140],[tx+fx*24,gy-170],[tx+fx*20,gy-186]],6));s.push(curve([[tx,gy-60],[tx-fx*30,gy-70],[tx-fx*50,gy-66]],6));
  var ox=bx+fx*RR(R,56,66),oy=by-2,sc=RR(R,1.02,1.1);function Q(P){return M(P,ox,oy,sc,fx);}
  var P=beast(s,sol,[[-24,-6],[-34,-30],[-30,-56],[-14,-70],[6,-70],[18,-58],[20,-34],[14,-10],[4,0],[-14,4]],ox,oy,sc,fx,5);
  var wing=Q([[-30,-54],[-12,-66],[10,-56],[12,-24],[4,-6],[-2,-12],[-8,-2],[-14,-10],[-20,-4],[-26,-12],[-32,-8]]);SOL(s,sol,wing);clipIn(s,hatch(Q([[-40,-40],[20,-40],[20,0],[-40,0]]),RR(R,1.7,2.1),fx*70),wing);for(var f=0;f<4;f++)s.push(Q([[-24+f*8,-50+f*3],[-22+f*8,-14+f*2]]));
  s.push(Q([[-34,-30],[-46,-6],[-38,-4],[-26,-12]]));
  var ruff=Q(scallop(4,-70,16,5,10,0.3));s.push(ruff);
  var nk=legT(s,sol,Q([[8,-72],[16,-84],[22,-90]]),3.6*sc,3*sc);var hd=Q(EP(26,-92,7,6));SOL(s,sol,hd);
  s.push(Q([[31,-94],[40,-92],[40,-86],[35,-88]]));eye(s,ox+fx*27*sc,oy-94*sc,1);
  [[-4,2],[6,2]].forEach(function(t){s.push(Q([[t[0],t[1]-4],[t[0],t[1]+1],[t[0]+5,t[1]+2]]));});
  gnd(bg,R,gy,RR(R,4.4,5.2));hills(bg,R,gy-2,RR(R,18,30),5);return fin(s,R,bg,sol,gy-3);});

S('Wombat',['Burrow Builder','Square Shoulders','Out at Dusk','Fur Like a Doormat','Home Is a Tunnel'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,170,176),ox=RR(R,120,160),sc=RR(R,1.4,1.55),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var P=beast(s,sol,[[-46,-12],[-48,-34],[-36,-52],[-10,-58],[18,-56],[38,-48],[50,-40],[56,-28],[54,-16],[44,-12],[40,0],[30,0],[28,-8],[-20,-8],[-24,0],[-34,0],[-36,-6]],ox,gy,sc,fx,4);
  s.push(furT(P.filter(function(p){return p[1]<gy-40*sc;}),3,2.2));
  sideShade(s,P,0.45,RR(R,1.8,2.2),fx>0?75:105,fx>0);
  s.push(Q([[36,-48],[34,-58],[42,-52]]));s.push(Q([[42,-48],[44,-58],[48,-48]]));eye(s,ox+fx*44*sc,gy-38*sc,1.3);
  var ns=Q(EP(54,-26,4,3.4));s.push(poly(ns));H(s,ns,0.8,0);
  [[34,0],[-28,0]].forEach(function(c){for(var k=-1;k<=1;k++)s.push(Q([[c[0]+k*2,-1],[c[0]+k*2+fx*2,1]]));});
  var mx=ox-fx*RR(R,96,104),mw=RR(R,34,42),mh=RR(R,26,32);var mound=[[mx-mw,gy]].concat(arc(mx,gy,mw,mh,PI,TAU).slice(1,-1)).concat([[mx+mw,gy]]);
  SOL(s,sol,mound);var hole=EP(mx,gy-6,mw*0.45,mh*0.38);s.push(poly(hole));H(s,hole,1.1,0);clipIn(s,hatch(mound,2.6,40),mound,[hole]);
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,5,R));hills(bg,R,gy-2,RR(R,18,30),5);return fin(s,R,bg,sol,gy-3);});

S('Cauliflower',['Curds and Leaves','White Brain of the Garden','Market Morning','Florets Packed Tight','Wrapped in Green'],function(R){
  var s=[],sol=[],ty=RR(R,156,162),cx=RR(R,135,165),cy=ty-RR(R,64,72),fx=sgn(R);
  var head=scallop(cx,cy,RR(R,58,64),RR(R,42,46),RI(R,9,11),0.1);head.pop();SOL(s,sol,head);
  clipIn(s,[scallopRows(cx-70,cx+70,cy-46,cy+48,RR(R,11,14),RR(R,6.5,8))],head);
  shadeE(s,cx,cy,60,44,RR(R,1.8,2.2),70,fx,0.55);
  [[-1,1],[1,1],[-1,0.6],[1,0.6]].forEach(function(l,i){var base=[cx+l[0]*20,ty-4],tip=[cx+l[0]*RR(R,78,92),cy-RR(R,4,30)*l[1]],L=lens(base,tip,RR(R,16,22));
    var Lc=L.filter(function(p){return !pip(p,head);});if(Lc.length<4)return;s.push(Lc);sol.push(L);var mid=quad(base,[(base[0]+tip[0])/2,(base[1]+tip[1])/2+8],tip,12).filter(function(p){return !pip(p,head);});if(mid.length>1)s.push(mid);
    if(i%2===0)clipIn(s,hatch(L,RR(R,2,2.4),l[0]*50),L,[head]);});
  var bd=[[cx-110,ty],[cx-104,ty-10],[cx+104,ty-10],[cx+110,ty]];FS(s,sol,bd,1.6,0);
  var kx=cx+fx*RR(R,96,110);var kn=[[kx-fx*36,ty-14],[kx+fx*10,ty-14],[kx+fx*16,ty-17],[kx-fx*36,ty-17]];s.push(poly(kn));var hn=RP(Math.min(kx+fx*10,kx+fx*36),ty-18,Math.max(kx+fx*10,kx+fx*36),ty-13);FS(s,sol,hn,1,0);
  return onT(s,R,ty,sol);});

S('Chili ristra',['Red Strings Drying','Hanging by the Door','Autumn Heat','Strung for Winter','Pods on Adobe'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),top=RR(R,24,30),bot=RR(R,168,176),fx=sgn(R);
  var beam=RP(4,top-14,296,top-6);FS(s,sol,beam,2,0);for(var x=24;x<296;x+=RR(R,60,80)){var e=EP(x,top-1,7,5);s.push(poly(e));sol.push(e);s.push(spiral(x,top-1,0.8,4.5,2,0));}
  s.push([[cx,top-6],[cx,top+4]]);s.push(arc(cx,top+7,3,3,-PI/2,PI*1.4));
  var rows=Math.round((bot-top-16)/11);for(var r=0;r<rows;r++){var y=top+12+r*11,t=r/rows,w=10+30*Math.sin(Math.min(1,t*1.4)*PI*0.5)-(t>0.8?(t-0.8)*90:0),n=Math.max(2,Math.round(w/7));
    for(var k=0;k<n;k++){var u=n===1?0:k/(n-1)*2-1,a=u*0.9+RR(R,-0.12,0.12);chili(s,[],[cx+u*w*0.45,y],a,RR(R,24,30),RR(R,3.6,4.4),(k+r)%3?0:1.3);}}
  s.push([[cx,top+10],[cx,bot]]);
  sol.push(blob([[cx,top+4],[cx+34,top+40],[cx+48,bot-50],[cx+22,bot],[cx-22,bot],[cx-48,bot-50],[cx-34,top+40]],4));
  var wx=cx+fx*RR(R,70,86),win=RP(Math.min(wx,wx+fx*60),RR(R,62,70),Math.max(wx,wx+fx*60),RR(R,124,132));FS(s,sol,win);var iw=RP(win[0][0]+5,win[0][1]+5,win[2][0]-5,win[2][1]-5);s.push(poly(iw));
  s.push([[(iw[0][0]+iw[1][0])/2,iw[0][1]],[(iw[0][0]+iw[1][0])/2,iw[2][1]]]);H(s,iw,RR(R,2.2,2.6),45);
  var sill=RP(win[0][0]-4,win[2][1],win[2][0]+4,win[2][1]+5);FS(s,sol,sill,1.2,0);
  var bg=[];gnd(bg,R,186,4,0);var wall=[];for(var y=top+2,d=1;y<184;y+=RR(R,9,12),d=-d){var ww=wave(4,296,y,0.8,RR(R,30,50),R()*6);if(d<0)ww.reverse();wall.push(ww);}bg.push(serp(wall));
  behind(s,bg,sol);return s;});


// ---- batch 17 chunk 2: kitchen, objects, tools, instruments, street ----
// piped border along the front of an ellipse rim
function piped(cx,b,rx,ry,k){var p=[];for(var i=0;i<=60;i++){var t=i/60*PI;p.push([cx+rx*Math.cos(t),b+ry*Math.sin(t)-1.8*Math.abs(Math.sin(t*k))]);}return p;}

S('Paella pan',['Saffron and Smoke','Sunday Rice','Crust at the Edges','Prawns Fanned Out','Lemon on the Side'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,140,160),cy=ty-RR(R,44,50),rx=RR(R,98,104),ry=RR(R,36,40);
  var rim=EP(cx,cy,rx,ry),body=[[cx-rx,cy]].concat(arc(cx,cy+7,rx-2,ry,PI,0).reverse()).concat([[cx+rx,cy]]).concat(arc(cx,cy,rx,ry,0,PI).reverse().slice(1));
  var outer=[[cx-rx,cy],[cx-rx+2,cy+7]].concat(arc(cx,cy+7,rx-2,ry,PI,0).reverse().slice(1)).concat([[cx+rx,cy]]).concat(arc(cx,cy,rx,ry,0,-PI).slice(1));
  s.push(poly(outer));sol.push(EP(cx,cy+3,rx,ry+4));s.push(poly(rim));var inner=EP(cx,cy,rx-6,ry-3);s.push(poly(inner));
  H(s,[[cx-rx,cy]].concat(arc(cx,cy+7,rx-2,ry,PI,PI/2)).concat(arc(cx,cy,rx,ry,PI/2,PI).slice(1)),1.6,80);
  [[-1],[1]].forEach(function(d){var hx=cx+d[0]*rx,hd=[[hx,cy-2],[hx+d[0]*22,cy-4],[hx+d[0]*26,cy+2],[hx+d[0]*22,cy+6],[hx,cy+4]];SOL(s,sol,hd);s.push(EP(hx+d[0]*19,cy+1,4,2.4).concat([EP(hx+d[0]*19,cy+1,4,2.4)[0]]));});
  var items=[];
  for(var k=0;k<RI(R,5,6);k++){var a=k/6*TAU+RR(R,-0.2,0.2),px=cx+Math.cos(a)*(rx-28),py=cy+Math.sin(a)*(ry-12),ang=a+PI/2;
    var pr=rotateAbout(arc(px,py,11,8,PI*0.2,PI*1.5),px,py,ang);var pr2=rotateAbout(arc(px,py,5,3.5,PI*0.2,PI*1.5),px,py,ang);var P=pr.concat(pr2.reverse());SOL(s,[],P);items.push(P);
    for(var j=1;j<5;j++){var t=0.2+j*0.25;s.push([[px+11*Math.cos(t+ang)*0,py],[px,py]].slice(0,0));var q=rotateAbout([[px+11*Math.cos(PI*0.2+j*0.26*PI),py+8*Math.sin(PI*0.2+j*0.26*PI)],[px+5*Math.cos(PI*0.2+j*0.26*PI),py+3.5*Math.sin(PI*0.2+j*0.26*PI)]],px,py,ang);s.push(q);}
    }
  for(var m=0;m<RI(R,5,7);m++){var a2=RR(R,0,TAU),r2=RR(R,0.15,0.55),mx=cx+Math.cos(a2)*(rx-6)*r2,my=cy+Math.sin(a2)*(ry-3)*r2,ma=RR(R,0,PI),M2=rotateAbout(EP(mx,my,8,4.4),mx,my,ma);
    if(items.some(function(P){return pip([mx,my],P);}))continue;s.push(poly(M2));H(s,M2,1.1,ma*180/PI);items.push(M2);}
  var lw=lens([cx+RR(R,-30,-10),cy-RR(R,4,10)],[cx+RR(R,10,30),cy-RR(R,8,14)],7);s.push(poly(lw));items.push(lw);
  clipIn(s,[zz(cx-rx,cx+rx,cy-ry,cy+ry,3.4)].map(function(z){return z.map(function(p,i){return [p[0],p[1]+(i%4<2?1:-1)];});}),inner,items);
  return onT(s,R,ty,sol);});

S('Whisk in a mixing bowl',['Stiff Peaks','Batter Before Breakfast','Wire Balloon','Two Eggs In','Sunday Pancakes'],function(R){
  var s=[],sol=[],ty=RR(R,160,166),cx=RR(R,120,150),fx=sgn(R),rx=RR(R,64,70),ry=14,top=ty-RR(R,62,68);
  var bowl=[[cx-rx,top]].concat(cubic([cx-rx,top],[cx-rx,ty-10],[cx-rx*0.5,ty-2],[cx-rx*0.32,ty-2],12).slice(1)).concat([[cx+rx*0.32,ty-2]]).concat(cubic([cx+rx*0.32,ty-2],[cx+rx*0.5,ty-2],[cx+rx,ty-10],[cx+rx,top],12).slice(1)).concat(arc(cx,top,rx,ry,0,-PI).slice(1));
  SOL(s,sol,bowl);s.push(poly(EP(cx,top,rx,ry)));s.push(arc(cx,top,rx-4,ry-3,PI,TAU));var bat=EP(cx,top+4,rx-8,ry-6);s.push(poly(bat));
  s.push(spiral(cx+fx*6,top+4,1,20,2.5,0).map(function(p){return [p[0],top+4+(p[1]-top-4)*0.3];}));
  clipIn(s,hatch(RP(fx>0?cx+rx*0.3:cx-rx,top,fx>0?cx+rx:cx-rx*0.3,ty),RR(R,2,2.4),fx*70),bowl,[EP(cx,top,rx,ry)]);
  s.push(arc(cx,top+14,rx-1,ry,0.15,PI-0.15));
  var hx=cx-fx*RR(R,10,20),hy=top+2,ex=cx+fx*RR(R,64,74),ey=top-RR(R,70,84),ang=Math.atan2(ey-hy,ex-hx),L=Math.hypot(ex-hx,ey-hy);
  function W(P){return rotateAbout(P.map(function(z){return [hx+z[0],hy+z[1]];}),hx,hy,ang);}
  for(var k=0;k<6;k++){var w=4+k*2.2;s.push(W(lens([L*0.48,0],[-4,0],w).filter(function(p){return true;})));}
  var hd=W([[L*0.48,-3],[L,-4.2],[L+2,0],[L,4.2],[L*0.48,3]]);FS(s,sol,hd,1.3,ang*180/PI);s.push(W(circle(L-4,0,1.6)));
  for(var e=0;e<2;e++){var exx=cx+(rx+RR(R,22,30)+e*28),eyy=ty-14,eg=blob([[exx,eyy-16],[exx+10,eyy-6],[exx+9,eyy+8],[exx-9,eyy+8],[exx-10,eyy-6]],5);SOL(s,sol,eg);shadeE(s,exx,eyy,9,12,1.6,70,1,0.5);}
  var shx=cx-(rx+RR(R,26,34)),sh=[[shx-12,ty-2],[shx-12,ty-12],[shx-8,ty-8],[shx-4,ty-14],[shx,ty-9],[shx+4,ty-14],[shx+8,ty-10],[shx+12,ty-13],[shx+12,ty-2]];SOL(s,sol,sh);s.push(arc(shx,ty-2,12,4,0,PI));
  return onT(s,R,ty,sol);});

S('Record player',['Needle Down','Side B, Track One','Thirty-Three and a Third','Crackle Before the Song','Dust Cover Open'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,140,160),fx=sgn(R),w=RR(R,104,110),d=RR(R,46,52),h=RR(R,16,18);
  var x0=cx-w,x1=cx+w,yb=ty-4,top=[[x0,yb-h],[x0+28,yb-h-d],[x1+28,yb-h-d],[x1,yb-h]];
  var box=[[x0,yb],[x0,yb-h],[x0+28,yb-h-d],[x1+28,yb-h-d],[x1+28,yb-d],[x1,yb]];SOL(s,sol,box);s.push(poly(top));s.push([[x1,yb-h],[x1,yb]]);
  H(s,[[x1,yb-h],[x1+28,yb-h-d],[x1+28,yb-d],[x1,yb]],1.6,90);clipIn(s,hatch(RP(x0,yb-h,x1,yb),RR(R,3,3.4),0),RP(x0,yb-h,x1,yb));
  var pc=[cx-24,yb-h-d*0.5],pr=RR(R,62,66),pry=d*0.42;var plat=EP(pc[0],pc[1],pr,pry);FS(s,sol,plat);s.push(arc(pc[0],pc[1]+3,pr,pry,0,PI));
  var rec=EP(pc[0],pc[1]-2,pr-4,pry-2);s.push(poly(rec));s.push(spiral(pc[0],pc[1]-2,pr*0.32,pr-8,RI(R,7,9),R()*6).map(function(p){return [p[0],pc[1]-2+(p[1]-pc[1]+2)*pry/pr];}));
  var lb=EP(pc[0],pc[1]-2,pr*0.28,pry*0.28);s.push(poly(lb));H(s,lb,1.2,30);s.push(circle(pc[0],pc[1]-2,1.2));
  var ax=x1-4,ay=yb-h-d*0.62;s.push(circle(ax,ay,7));s.push(circle(ax,ay,3.4));var cw=RP(ax+6,ay-3,ax+18,ay+3);FS(s,sol,cw,1,90);
  var arm=quad([ax,ay],[ax-30,ay-14],[pc[0]+pr*0.55,pc[1]-12],10);s.push(arm);var hs=[[pc[0]+pr*0.55-4,pc[1]-14],[pc[0]+pr*0.55-10,pc[1]-8],[pc[0]+pr*0.55-4,pc[1]-4],[pc[0]+pr*0.55+2,pc[1]-10]];FS(s,sol,hs,0.9,0);
  var rs=RP(ax-14,ay+8,ax-8,ay+18);s.push(poly(rs));[[x0+12,yb-h-6],[x0+28,yb-h-6]].forEach(function(k){s.push(circle(k[0],k[1]-d*0.2,3));});
  var sx=cx-fx*(w+6),sl=[[sx,ty-2],[sx-fx*10,ty-94],[sx-fx*96,ty-110],[sx-fx*86,ty-2]].map(function(p){return [Math.max(6,Math.min(294,p[0])),p[1]];});FS(s,sol,sl,RR(R,2.4,3),45);
  return onT(s,R,ty,sol);});

S('Fountain pen and ink',['Letter Half Written','Nib and Bottle','Blue-Black','Slow Correspondence','The Last Page'],function(R){
  var s=[],sol=[],ty=RR(R,168,174),fx=sgn(R);function X(x){return 150+(x-150)*fx;}
  var pap=[[X(30),ty-4],[X(60),ty-40],[X(250),ty-40],[X(236),ty-4]];SOL(s,sol,pap);
  for(var y=ty-34;y<ty-8;y+=6){var t=(ty-y)/36,xa=X(60-t*0)+fx*(1-t)*0,ln=wave(Math.min(X(64),X(170)),Math.max(X(64),X(170)),y,1.6,6,R()*6);clipIn(s,[ln],pap);}
  var bx=X(232),bw=RR(R,26,30),bh=RR(R,40,46),bt=ty-4-bh;var bot=[[bx-bw,ty-4],[bx-bw,bt+10],[bx-bw+8,bt],[bx-8,bt],[bx-8,bt-12],[bx+8,bt-12],[bx+8,bt],[bx+bw-8,bt],[bx+bw,bt+10],[bx+bw,ty-4]];SOL(s,sol,bot);
  var lab=RP(bx-bw+6,bt+16,bx+bw-6,bt+32);s.push(poly(lab));H(s,RP(bx-bw+1,ty-14,bx+bw-1,ty-5),1.1,0);s.push([[bx-bw+10,bt+24],[bx+bw-10,bt+24]]);
  var cap=RP(bx-10,bt-24,bx+10,bt-12);FS(s,sol,cap,1.2,90);
  var px=X(70),py=ty-RR(R,96,108),qx=X(196),qy=ty-RR(R,44,52),ang=Math.atan2(qy-py,qx-px),L=Math.hypot(qx-px,qy-py);
  function T(P){return rotateAbout(P.map(function(z){return [px+z[0],py+z[1]];}),px,py,ang);}
  var barrel=T([[0,-7],[L*0.62,-8],[L*0.72,-6.4],[L*0.72,6.4],[L*0.62,8],[0,7],[-6,4],[-6,-4]]);SOL(s,sol,barrel);clipIn(s,hatch(T(RP(0,2,L*0.72,9)),1.3,ang*180/PI),barrel);
  s.push(T([[L*0.4,-8],[L*0.4,8]]));s.push(T([[L*0.43,-8],[L*0.43,8]]));s.push(T([[L*0.06,-7],[L*0.06,7]]));
  var grip=T([[L*0.72,-6],[L*0.84,-4.6],[L*0.84,4.6],[L*0.72,6]]);FS(s,sol,grip,1,ang*180/PI+90);
  var nib=T([[L*0.84,-4.6],[L+4,-1],[L+10,0],[L+4,1],[L*0.84,4.6]]);SOL(s,sol,nib);s.push(T([[L*0.92,0],[L+10,0]]));s.push(T(circle(L*0.92,0,1.4)));s.push(T([[L*0.88,-3.6],[L*0.98,-1.2]]));
  var cp=T([[-60,-8],[-4,-8],[-4,8],[-60,8],[-64,4],[-64,-4]]);SOL(s,sol,cp);s.push(T([[-50,-8],[-50,-12],[-14,-12],[-10,-8]]));H(s,T(RP(-60,2,-4,8)),1.2,ang*180/PI);
  return onT(s,R,ty,sol);});

S('Candelabra',['Five Flames','Dinner by Candlelight','Wax Running Down','Silver and Light','After the Power Cut'],function(R){
  var s=[],sol=[],ty=RR(R,170,176),cx=RR(R,140,160),fx=sgn(R);
  var base=blob([[cx-34,ty-2],[cx-28,ty-12],[cx-10,ty-18],[cx+10,ty-18],[cx+28,ty-12],[cx+34,ty-2]],5);FS(s,sol,base,1.6,0);
  var stem=turned(cx,ty-90,ty-18,7);SOL(s,sol,stem);H(s,stem.filter(function(p){return p[0]>=cx-0.1;}),1.4,90);
  var ay=ty-RR(R,86,92),arms=[[-1,RR(R,58,64),RR(R,20,26)],[-1,RR(R,30,34),RR(R,8,14)],[1,RR(R,30,34),RR(R,8,14)],[1,RR(R,58,64),RR(R,20,26)]],cups=[[cx,ay-8]];
  arms.forEach(function(a){var ex=cx+a[0]*a[1],ey=ay-a[2];var c=cubic([cx,ay+6],[cx+a[0]*a[1]*0.6,ay+30],[ex,ay+20],[ex,ey],18);var t=tube(c,function(u){return 2.4;});SOL(s,sol,t.P);cups.push([ex,ey]);});
  var fl=[];cups.forEach(function(c,i){var cup=[[c[0]-8,c[1]],[c[0]-6,c[1]+6],[c[0]+6,c[1]+6],[c[0]+8,c[1]]];FS(s,sol,cup,1.2,0);s.push(EP(c[0],c[1],8,2).concat([[c[0]+8,c[1]]]));
    var ch=RR(R,30,38)-(i===0?0:RR(R,0,6)),cd=RP(c[0]-4.5,c[1]-ch,c[0]+4.5,c[1]);SOL(s,sol,cd);H(s,RP(c[0]+1.5,c[1]-ch,c[0]+4.5,c[1]),1.1,90);
    s.push(quad([c[0]-4.5,c[1]-ch+2],[c[0]-6,c[1]-ch+8],[c[0]-5,c[1]-ch+RR(R,10,16)],5));s.push([[c[0],c[1]-ch],[c[0],c[1]-ch-3]]);
    var f=lens([c[0],c[1]-ch-2],[c[0]+RR(R,-1,1),c[1]-ch-RR(R,15,19)],4);SOL(s,sol,f);s.push(lens([c[0],c[1]-ch-3],[c[0],c[1]-ch-9],1.6));});
  return onT(s,R,ty,sol);});

S('Chandelier',['Crystal Over the Table','Ballroom Light','Drops Catching Light','Two Rings of Candles','Ceiling Rose'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),fy=RR(R,178,184);
  var rose=arc(cx,4,26,10,0,PI);s.push(rose);s.push(arc(cx,4,16,6,0,PI));
  var cy=RR(R,30,36);for(var y=10;y<cy;y+=6){s.push(EP(cx,y+3,2.2,3.4).concat([EP(cx,y+3,2.2,3.4)[0]]));}
  var stem=turned(cx,cy,cy+70,8);SOL(s,sol,stem);H(s,stem.filter(function(p){return p[0]>=cx-0.1;}),1.4,90);
  var bowl=[[cx-24,cy+70]].concat(arc(cx,cy+70,24,14,PI,0).reverse().slice(1)).concat([[cx+24,cy+70]]);FS(s,sol,bowl.concat([[cx-24,cy+70]]),1.6,0);s.push([[cx,cy+84],[cx,cy+92]]);s.push(lens([cx,cy+92],[cx,cy+104],3));
  var rings=[[cy+56,RR(R,92,100),RI(R,6,7)],[cy+30,RR(R,56,62),RI(R,4,5)]];
  rings.forEach(function(rg){var y=rg[0],rx=rg[1],ry=rx*0.18;s.push(poly(EP(cx,y,rx,ry)));for(var k=0;k<rg[2];k++){var a=PI*(k+0.5)/rg[2],x=cx+rx*Math.cos(a),yy=y+ry*Math.sin(a);
      s.push(quad([cx+(x-cx)*0.2,y+10],[x,y+18],[x,yy],10));var cd=RP(x-3,yy-22,x+3,yy-2);SOL(s,sol,cd);var cup=[[x-6,yy-2],[x-4,yy+3],[x+4,yy+3],[x+6,yy-2]];FS(s,sol,cup,1,0);
      var f=lens([x,yy-23],[x,yy-34],3.2);s.push(poly(f));s.push([[x,yy+3],[x,yy+8]]);var dr=lens([x,yy+8],[x,yy+18],2.8);s.push(poly(dr));H(s,dr,1,0);}
    var sw=[];for(var j=0;j<=rg[2]*2;j++){var a2=PI*j/(rg[2]*2),x2=cx+rx*Math.cos(a2),y2=y+ry*Math.sin(a2)+(j%2?8:2);sw.push([x2,y2]);}s.push(curve(sw,4));});
  room(s,R,fy,sol,'stripes');return s;});

S('Drill press',['Bit Coming Down','Workshop Column','Three Spokes','Pilot Hole','Steady Pressure'],function(R){
  var s=[],sol=[],ty=RR(R,172,178),cx=RR(R,130,160),fx=sgn(R);function X(x){return cx+(x-150)*fx;}
  var base=[[X(100),ty-2],[X(104),ty-14],[X(206),ty-14],[X(210),ty-2]];FS(s,sol,base,1.8,0);
  var col=RP(Math.min(X(176),X(186)),24,Math.max(X(176),X(186)),ty-14);FS(s,sol,col,1.2,90);
  var tb=[[X(110),ty-72],[X(176),ty-72],[X(176),ty-64],[X(110),ty-64]];FS(s,sol,tb);var arm=RP(Math.min(X(150),X(186)),ty-64,Math.max(X(150),X(186)),ty-56);FS(s,sol,arm,1.4,0);
  var wp=RP(Math.min(X(124),X(160)),ty-84,Math.max(X(124),X(160)),ty-72);FS(s,sol,wp,2.6,0);
  var head=blob([[X(110),70],[X(112),44],[X(130),34],[X(196),34],[X(204),46],[X(204),72],[X(188),80],[X(126),80]],5);SOL(s,sol,head);sideShade(s,head,0.3,RR(R,1.8,2.2),90,fx<0);
  var bc=RP(Math.min(X(118),X(206)),18,Math.max(X(118),X(206)),34);FS(s,sol,bc);s.push(arc(X(162),26,40,6,0,PI));
  var mot=RP(Math.min(X(196),X(240)),36,Math.max(X(196),X(240)),70);SOL(s,sol,mot);clipIn(s,[zz(mot[0][0],mot[1][0],38,68,3)],mot);
  var q=RP(Math.min(X(130),X(142)),80,Math.max(X(130),X(142)),104);FS(s,sol,q,1.2,90);var ch=[[X(131),104],[X(141),104],[X(139),114],[X(133),114]];FS(s,sol,ch,1,0);
  var bit=[[X(135.5),114]];for(var y=114,i=0;y<ty-86;y+=2,i++)bit.push([X(135.5+(i%2?1.4:-1.4)),y]);s.push(bit);
  var hb=[X(198),62];s.push(circle(hb[0],hb[1],5));[[-0.6],[0.9],[2.6]].forEach(function(a){var e=[hb[0]+fx*Math.cos(a[0])*34,hb[1]+Math.sin(a[0])*34];s.push([hb,e]);s.push(circle(e[0],e[1],4));});
  s.push([[X(116),56],[X(124),56]]);s.push(RP(Math.min(X(114),X(122)),50,Math.max(X(114),X(122)),62));
  for(var k=0;k<RI(R,4,7);k++){var sx=X(118+RR(R,0,50)),sy=ty-72-RR(R,0,4);s.push(spiral(sx,sy-3,0.5,3,1.4,R()*6));}
  return onT(s,R,ty,sol);});

S('Push lawnmower',['Clatter of Blades','Saturday Stripes','Reel and Roller','Cut to an Inch','Smell of Grass'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,174,180),cx=RR(R,130,160),fx=sgn(R);function X(x){return cx+(x-150)*fx;}
  var wr=RR(R,24,27),wc=[X(150),gy-wr];var wh=EP(wc[0],wc[1],wr,wr);SOL(s,sol,wh);s.push(circle(wc[0],wc[1],wr*0.8));H(s,EP(wc[0],wc[1],wr*0.8,wr*0.8).filter(function(p){return true;}),3,fx*45);s.push(circle(wc[0],wc[1],4));
  for(var k=0;k<8;k++){var a=k*TAU/8;s.push([[wc[0]+4*Math.cos(a),wc[1]+4*Math.sin(a)],[wc[0]+wr*0.8*Math.cos(a),wc[1]+wr*0.8*Math.sin(a)]]);}
  var reel=RP(Math.min(X(118),X(182)),gy-wr-14,Math.max(X(118),X(182)),gy-wr+14);
  var rc=[X(110),gy-8],roll=EP(rc[0],rc[1],8,7);FS(s,sol,roll,1.4,0);s.push([[rc[0],rc[1]],[wc[0],wc[1]]]);
  var bl=[];for(var i=0;i<5;i++){var a0=i*TAU/5;bl.push(quad([wc[0]+fx*-wr*0.2,wc[1]],[wc[0]+fx*-wr*0.6*Math.cos(a0),wc[1]+wr*0.7*Math.sin(a0)],[rc[0],gy-4],10));}A(s,bl);
  var bar=[X(108),gy-3],bk=[[bar[0]-6,gy-1],[wc[0],gy-1]];s.push(bk);
  var top=[X(150-118),gy-RR(R,118,128)];var hL=[[wc[0]-3,wc[1]],[top[0]-3,top[1]]],hR=[[wc[0]+3,wc[1]],[top[0]+3,top[1]]];
  var han=tube([wc,top],function(){return 3;});SOL(s,sol,han.P);var grip=tube([[top[0],top[1]],[top[0]+fx*-4,top[1]-2]],function(){return 3;});
  var tb=RP(top[0]-4,top[1]-16,top[0]+4,top[1]+16);FS(s,sol,rotateAbout(tb,top[0],top[1],fx*-0.75),1.2,0);
  var mid=lerp(wc,top,0.4);s.push([[mid[0]-12,mid[1]+6],[mid[0]+12,mid[1]-6]]);
  var gb=[[X(190),gy-6],[X(194),gy-44],[X(240),gy-50],[X(250),gy-8]];FS(s,sol,gb.map(function(p){return [Math.max(5,Math.min(295,p[0])),p[1]];}),RR(R,2.4,2.8),fx*60);
  var lawn=[];for(var y=gy+4,d=1;y<196;y+=RR(R,4,5),d=-d)lawn.push(d>0?[[4,y],[296,y]]:[[296,y],[4,y]]);bg.push(serp(lawn));bg.push([[4,gy],[296,gy]]);
  for(var x=4,b=0;x<296;x+=48,b++)if(b%2)H(bg,RP(x,gy+2,x+48,196),3,90);bg.push(tufts(4,296,gy,4,R));
  var fy=gy-RR(R,44,54);bg.push([[4,fy],[296,fy]]);bg.push([[4,fy+16],[296,fy+16]]);for(var px=10;px<296;px+=RR(R,12,14))bg.push([[px,gy],[px,fy-6],[px+3,fy-10],[px+6,fy-6],[px+6,gy]]);
  return fin(s,R,bg,sol,fy-10);});

S('Pitchfork in a haystack',['Harvest Afternoon','Left Standing in the Hay','Three Tines','After the Bales','Golden Mound'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,172,178),cx=RR(R,130,170),fx=sgn(R),w=RR(R,84,94),h=RR(R,88,98);
  var hay=[[cx-w-8,gy]];for(var i=0;i<=40;i++){var t=i/40*PI,r=1+0.04*Math.sin(i*2.7);hay.push([cx-w*Math.cos(t)*r,gy-h*Math.pow(Math.sin(t),0.8)*r]);}hay.push([cx+w+8,gy]);
  var HP=hay.slice();SOL(s,sol,HP);
  var str=[];for(var k=0;k<RI(R,60,74);k++){var x=cx+RR(R,-w,w),y=gy-RR(R,4,h*0.95),a=RR(R,-0.8,0.8)+(x<cx?0.3:-0.3),L=RR(R,10,22);str.push([[x,y],[x+Math.cos(a)*L,y+Math.sin(a)*L*0.5+L*0.2]]);}clipIn(s,str,HP);
  for(var y=gy-h*0.2,d=1;y>gy-h*0.95;y-=RR(R,10,14))clipIn(s,[wave(cx-w,cx+w,y,2,RR(R,12,18),R()*6)],HP);
  var fx0=cx+fx*RR(R,6,20),fy0=gy-h*0.6,top=[fx0+fx*RR(R,30,40),RR(R,12,18)];
  var hd=tube([[fx0,fy0],top],function(){return 2.2;});SOL(s,sol,hd.P);s.push(EP(top[0],top[1]-3,5,3).concat([EP(top[0],top[1]-3,5,3)[0]]));
  var ang=Math.atan2(top[1]-fy0,top[0]-fx0),nx=-Math.sin(ang),ny=Math.cos(ang),bx=fx0+Math.cos(ang)*0,by=fy0;
  s.push([[bx-nx*10,by-ny*10],[bx+nx*10,by+ny*10]]);[-10,0,10].forEach(function(o){s.push([[bx+nx*o,by+ny*o],[bx+nx*o-Math.cos(ang)*18,by+ny*o-Math.sin(ang)*18]]);});
  var bx2=cx-fx*RR(R,110,124),barn=[[bx2-40,gy-2],[bx2-40,gy-70],[bx2,gy-102],[bx2+40,gy-70],[bx2+40,gy-2]].map(function(p){return [Math.max(5,Math.min(295,p[0])),p[1]];});bg.push(poly(barn));
  clipIn(bg,[zz(bx2-40,bx2+40,gy-104,gy-2,RR(R,4,5))],barn,[RP(bx2-14,gy-46,bx2+14,gy-2)]);bg.push(RP(bx2-14,gy-46,bx2+14,gy-2));bg.push([[bx2-14,gy-46],[bx2+14,gy-2]]);bg.push([[bx2+14,gy-46],[bx2-14,gy-2]]);
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,5,R));hills(bg,R,gy-2,RR(R,16,26),5);return fin(s,R,bg,sol,gy-3);});

S('Concertina',['Squeeze and Pull','Sailor on Shore Leave','Bellows Open','Hexagon Song','Buttons in Rows'],function(R){
  var s=[],sol=[],ty=RR(R,164,170),cx=RR(R,140,160),cy=ty-RR(R,50,56),sp=RR(R,54,64),r=RR(R,30,34);
  [-1,1].forEach(function(d){var x=cx+d*sp,hx=hexP(x,cy,r,PI/6).map(function(p){return [x+(p[0]-x)*0.42,p[1]];});var e=[[x-d*0,cy-r],[x+d*10,cy-r*0.5],[x+d*10,cy+r*0.5],[x,cy+r],[x-d*6,cy+r*0.5],[x-d*6,cy-r*0.5]];
    var end=hexP(x+d*4,cy,r,PI/6).map(function(p){return [x+d*4+(p[0]-x-d*4)*0.34,p[1]];});SOL(s,sol,end);var fr=hexP(x+d*4,cy,r*0.82,PI/6).map(function(p){return [x+d*4+(p[0]-x-d*4)*0.34,p[1]];});s.push(poly(fr));
    for(var k=-2;k<=2;k++){s.push(circle(x+d*4+(k%2?2:-2),cy+k*9,2));}
    var st=RP(x+d*4-3,cy-r-6,x+d*4+3,cy+r+6);var strap=d>0?[[x+d*14,cy-r*0.6],[x+d*22,cy-r*0.2],[x+d*22,cy+r*0.2],[x+d*14,cy+r*0.6]]:[[x+d*14,cy-r*0.6],[x+d*22,cy-r*0.2],[x+d*22,cy+r*0.2],[x+d*14,cy+r*0.6]];s.push(strap);});
  var n=RI(R,9,12),bel=[],x0=cx-sp+12,x1=cx+sp-12;for(var i=0;i<=n;i++){var x=x0+(x1-x0)*i/n,bulge=Math.sin(i/n*PI)*4;bel.push([x,cy-r*0.86-bulge],[x,cy+r*0.86+bulge]);}
  var top=[],bot=[];for(var j=0;j<=n;j++){var x2=x0+(x1-x0)*j/n,bg2=Math.sin(j/n*PI)*4;top.push([x2+(j%2?((x1-x0)/n)*0.5:0),cy-r*0.86-bg2-(j%2?4:0)]);bot.push([x2,cy+r*0.86+bg2+(j%2?4:0)]);}
  var outl=top.concat(bot.reverse());SOL(s,sol,outl);
  var z=[];for(var i2=0;i2<=n*2;i2++){var x3=x0+(x1-x0)*i2/(n*2),b3=Math.sin(i2/(n*2)*PI)*4;if(i2%2){z.push([x3,cy-r*0.86-b3-4],[x3,cy+r*0.86+b3+4]);}else{z.push([x3,cy+r*0.86+b3],[x3,cy-r*0.86-b3]);}}s.push(z);
  clipIn(s,hatch(RP(x0,cy+r*0.2,x1,cy+r+6),RR(R,2,2.4),0),outl);
  var stool=RP(cx-80,ty-14,cx+80,ty-8);
  return onT(s,R,ty,sol);});

S('Oboe',['Reed and Silver Keys','Tuning the Orchestra','Double Reed','Rest Before the Solo','The A Everyone Takes'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),fx=sgn(R);function X(x){return 150+(x-150)*fx;}
  var a=[X(50),ty-RR(R,140,150)],b=[X(230),ty-RR(R,20,26)],ang=Math.atan2(b[1]-a[1],b[0]-a[0]),L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  function T(P){return rotateAbout(P.map(function(z){return [a[0]+z[0],a[1]+z[1]];}),a[0],a[1],ang);}
  var body=T([[0,-4],[L*0.86,-7],[L*0.88,-9],[L,-13],[L,13],[L*0.88,9],[L*0.86,7],[0,4]]);SOL(s,sol,body);clipIn(s,hatch(T(RP(0,1.5,L,14)),1.5,ang*180/PI),body);
  var reed=T([[-2,-2.6],[-22,-1.6],[-26,-2.6],[-26,2.6],[-22,1.6],[-2,2.6]]);FS(s,sol,reed,0.9,ang*180/PI+90);var cork=T(RP(-6,-3,0,3));FS(s,sol,cork,0.8,ang*180/PI);
  [0.3,0.58,0.86].forEach(function(t){s.push(T([[L*t,-6],[L*t,6]]));s.push(T([[L*t+3,-6],[L*t+3,6]]));});
  for(var i=0;i<9;i++){var t=0.08+i*0.085;s.push(T(circle(L*t,-0.5,2.6)));s.push(T([[L*t-5,-7.4],[L*t+6,-7.6]]));}
  s.push(T([[L*0.06,-8],[L*0.85,-9.4]]));s.push(T([[L*0.12,-10.4],[L*0.6,-11]]));
  var st=[X(220),ty-2];s.push([[st[0]-16,ty-2],[st[0],ty-24],[st[0]+16,ty-2]]);
  var ms=[X(200),ty-2],mt=[X(200),ty-104];s.push([ms,mt]);s.push([[ms[0]-20,ty-2],[ms[0],ty-14],[ms[0]+20,ty-2]]);
  var desk=[[X(150),ty-100],[X(250),ty-100],[X(244),ty-146],[X(156),ty-146]];var dk=desk.map(function(p){return [Math.max(5,Math.min(295,p[0])),p[1]];});SOL(s,sol,dk);
  for(var y=ty-140;y<ty-106;y+=8){for(var l=0;l<5;l++)clipIn(s,[[[4,y+l*1.4],[296,y+l*1.4]]],dk,[body]);var nx=[];for(var q=0;q<6;q++){var x=Math.min(dk[0][0],dk[1][0])+10+q*14,yy=y+RR(R,0,5);nx.push([x,yy]);}nx.forEach(function(p){if(!pip(p,body))s.push([[p[0],p[1]],[p[0]+2,p[1]+0.5],[p[0]+2,p[1]-8]]);});}
  return onT(s,R,ty,sol);});


// ---- batch 17 chunk 3: vehicles, places, plants, gardens ----
S('Food truck',['Lunch Line at Noon','Hatch Up, Grill On','Menu on the Side','Parked by the Park','Order at the Window'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,172,178),fx=sgn(R);function X(x){return 150+(x-150)*fx;}
  var body=[[X(40),gy-22],[X(40),gy-104],[X(206),gy-104],[X(206),gy-80],[X(244),gy-78],[X(262),gy-50],[X(266),gy-22]];SOL(s,sol,body);
  var cab=[[X(206),gy-80],[X(240),gy-78],[X(254),gy-54],[X(206),gy-54]];s.push(poly(cab));H(s,cab,2.2,60);s.push([[X(206),gy-54],[X(206),gy-22]]);s.push(RP(Math.min(X(212),X(222)),gy-46,Math.max(X(212),X(222)),gy-44));
  var hatchW=RP(Math.min(X(70),X(180)),gy-86,Math.max(X(70),X(180)),gy-56);s.push(poly(hatchW));
  var aw=[[X(64),gy-86],[X(186),gy-86],[X(196),gy-104],[X(54),gy-104]];FS(s,sol,aw,RR(R,2.6,3),90);
  var sc=[];for(var x=Math.min(X(54),X(196));x<Math.max(X(54),X(196))-1;x+=10)A(sc,arc(x+5,gy-104,5,4,0,PI));
  s.push(RP(Math.min(X(70),X(180)),gy-58,Math.max(X(70),X(180)),gy-54));
  var hd=EP(X(130),gy-70,6,7);s.push(poly(hd));s.push(arc(X(130),gy-54,12,10,PI,TAU));s.push(RP(X(124),gy-80,X(136),gy-76));
  for(var i=0;i<3;i++){var bx=X(78+i*10);s.push(RP(Math.min(bx,bx+fx*6),gy-66,Math.max(bx,bx+fx*6),gy-58));}
  var menu=RP(Math.min(X(44),X(64)),gy-80,Math.max(X(44),X(64)),gy-34);s.push(poly(menu));for(var y=gy-74;y<gy-38;y+=6)s.push([[menu[0][0]+3,y],[menu[1][0]-3,y]]);
  s.push(RP(Math.min(X(70),X(200)),gy-48,Math.max(X(70),X(200)),gy-30));H(s,RP(Math.min(X(70),X(200)),gy-48,Math.max(X(70),X(200)),gy-30),RR(R,3,3.6),0);
  [X(84),X(228)].forEach(function(wx){tyre(s,sol,wx,gy-12,13,1.6);});s.push(arc(X(84),gy-12,18,18,PI,TAU));s.push(arc(X(228),gy-12,18,18,PI,TAU));
  var pip2=RP(Math.min(X(170),X(176)),gy-120,Math.max(X(170),X(176)),gy-104);FS(s,sol,pip2,1,90);
  for(var p=0;p<3;p++){var px=X(30-p*0)-fx*0;}
  var tx=X(20),tb=[[tx-16,gy-30],[tx+16,gy-30]];var tbl=RP(tx-16,gy-34,tx+16,gy-30);FS(s,sol,tbl,1,0);s.push([[tx,gy-30],[tx,gy]]);s.push([[tx-10,gy],[tx+10,gy]]);
  road(bg,R,gy);var tr=X(RR(R,272,286));treeR(bg,R,tr,gy-2,RR(R,16,20),2.4);behind(s,bg,sol);return sky(s,R,gy-3,sol);});

S('Ski lift',['Chairs Over the Pines','Up Before the Run','Cable and Snow','Swinging Gently','Top Station Ahead'],function(R){
  var s=[],sol=[],bg=[],fx=sgn(R);function X(x){return 150+(x-150)*fx;}
  var a=[X(4),RR(R,150,160)],b=[X(296),RR(R,40,50)],sag=RR(R,8,12);
  var c1=quad(a,[X(150),(a[1]+b[1])/2+sag],b,40),c2=c1.map(function(p){return [p[0],p[1]+5];});s.push(c1);s.push(c2);
  var tx=X(RR(R,190,210)),ty=interpY(c1,tx);var tw=[[tx-8,196],[tx-4,ty-6],[tx+4,ty-6],[tx+8,196]];SOL(s,sol,tw);var z=[];for(var y=196,i=0;y>ty;y-=9,i++){var t=(196-y)/(196-ty),w=8-4*t;z.push(i%2?[tx+w,y]:[tx-w,y]);}s.push(z);
  var arm=RP(tx-18,ty-8,tx+18,ty-4);FS(s,sol,arm,1,0);s.push(circle(tx-14,ty-1,3));s.push(circle(tx+14,ty+4,3));
  var nc=RI(R,3,4);for(var k=0;k<nc;k++){var t=(k+0.6)/(nc+0.3),cx=X(4+292*t);if(Math.abs(cx-tx)<26)continue;var cyv=interpY(fx>0?c1:c1.slice().reverse(),cx),hy=cyv+RR(R,34,40);
    s.push([[cx,cyv],[cx,hy-14]]);var seat=[[cx-16,hy-14],[cx+14,hy-14],[cx+16,hy-2],[cx-14,hy-2]];var back=RP(cx-16,hy-30,cx-12,hy-14);FS(s,sol,back,1,90);FS(s,sol,seat,1.2,0);
    s.push([[cx-18,hy-22],[cx+18,hy-22],[cx+18,hy-14]]);s.push([[cx+14,hy-2],[cx+20,hy+8],[cx+26,hy+8]]);s.push(EP(cx,cyv+2,3,2).concat([[cx+3,cyv+2]]));}
  var gy=RR(R,174,180),sl=[[4,gy-RR(R,40,60)],[296,gy+10]];var slope=[[4,196]];for(var x=4;x<=296;x+=8)slope.push([x,gy-50+(x-4)/292*60*(fx>0?1:-1)+(fx>0?0:60)+4*Math.sin(x/30)]);slope.push([296,196]);
  var sp=slope.slice(1,-1);bg.push(sp);for(var i2=0;i2<RI(R,6,9);i2++){var px=RR(R,10,290);pineT(bg,px,interpY(sp,px)+4,RR(R,0.8,1.3),2);}
  var tracks=[];for(var j=0;j<4;j++){var y0=interpY(sp,20)+16+j*8;tracks.push(curve([[4,y0],[100,y0+6+j*2],[200,y0+2],[296,y0+12]],6));}clipIn(bg,tracks,[[4,196]].concat(sp).concat([[296,196]]));
  peaks(bg,R,interpY(sp,150)-30,RR(R,40,60),3);behind(s,bg,sol);return sky(s,R,120,sol);});

S('Dog sled team',['Six Dogs Pulling','Breath in the Cold','Trail Through the Spruce','Musher Standing Tall','Runners Singing'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,172,178),fx=sgn(R);function X(x){return 150+(x-150)*fx;}
  var sx=X(54),sled=[[sx-fx*30,gy-4],[sx+fx*34,gy-4]];s.push(sled.concat([[sx+fx*42,gy-12],[sx+fx*38,gy-14]]));s.push(RP(Math.min(sx-fx*26,sx+fx*30),gy-22,Math.max(sx-fx*26,sx+fx*30),gy-16));
  [sx-fx*20,sx,sx+fx*20].forEach(function(x){s.push([[x,gy-16],[x,gy-4]]);});var bag=RP(Math.min(sx-fx*20,sx+fx*24),gy-38,Math.max(sx-fx*20,sx+fx*24),gy-22);FS(s,sol,bag,2.4,fx*30);
  s.push([[sx-fx*26,gy-22],[sx-fx*30,gy-52],[sx-fx*22,gy-52]]);
  var mxp=sx-fx*36,mu=blob([[mxp-8,gy-56],[mxp-6,gy-84],[mxp+6,gy-86],[mxp+10,gy-56]],4);FS(s,sol,mu,1.8,fx*70);var hd=EP(mxp,gy-92,6,7);SOL(s,sol,hd);s.push(arc(mxp,gy-92,8,8,PI,TAU));
  s.push([[mxp-4,gy-56],[mxp-6,gy-4]]);s.push([[mxp+4,gy-56],[mxp+2,gy-4]]);s.push([[mxp+6,gy-80],[sx-fx*24,gy-52]]);
  var line=[[sx+fx*42,gy-12],[X(286),gy-20]];s.push(line);
  for(var i=0;i<3;i++)for(var j=0;j<2;j++){var dx=X(110+i*58)+fx*j*0,dy=gy-(j?0:0),off=j?8:0,ox=dx+fx*(j?6:0),oy=gy-(j?2:0);
    var D=beast(s,sol,[[-16,-14],[-10,-20],[8,-20],[14,-24],[18,-30],[24,-28],[26,-24],[20,-20],[16,-12],[12,-8],[12,0],[9,0],[8,-8],[-8,-8],[-10,0],[-13,0],[-14,-8],[-20,-12],[-24,-20]],ox,oy-off,1,fx,4);
    if(j)H(s,D,2.8,fx*70);s.push(M([[18,-30],[19,-35],[21,-30]],ox,oy-off,1,fx));eye(s,ox+fx*21,oy-off-26,0.8);s.push([[ox-fx*6,oy-off-14],[ox+fx*14,oy-off-18]]);
    s.push([[ox,oy-off-18],[ox,gy-20+(i*0)]]);}
  bg.push([[4,gy],[296,gy]]);for(var y=gy+8,d=1;y<194;y+=RR(R,8,11),d=-d){var w=wave(4,296,y,1.5,RR(R,40,70),R()*6);if(d<0)w.reverse();bg.push(w);}
  for(var k=0;k<RI(R,6,9);k++)pineT(bg,RR(R,6,294),gy-RR(R,30,36),RR(R,0.55,0.8),2.2);hills(bg,R,gy-30,RR(R,20,30),0);bg.push([[4,gy-30],[296,gy-30]]);
  for(var t=0;t<2;t++)bg.push(curve([[4,gy+6+t*6],[150,gy+10+t*8],[296,gy+4+t*6]],6));
  return fin(s,R,bg,sol,gy-32);});

S('Rowing eight',['Catch and Drive','Eight Blades Together','River at Six','Cox Calling Stroke','Long Wake Behind'],function(R){
  var s=[],sol=[],bg=[],wl=RR(R,128,136),fx=sgn(R);function X(x){return 150+(x-150)*fx;}
  var hull=[[X(10),wl-2],[X(290),wl-4],[X(276),wl+4],[X(30),wl+4]];SOL(s,sol,hull);H(s,hull,1,0);
  var reflect=[];for(var y=wl+8,d=1;y<194;y+=RR(R,5,6),d=-d){var w=wave(4,296,y,1.3,RR(R,12,22),R()*6);if(d<0)w.reverse();reflect.push(w);}
  var ph=RR(R,-0.3,0.3);for(var i=0;i<8;i++){var x=X(52+i*25),side=i%2?1:-1,top=wl-28;
    var bd=blob([[x-5,wl-2],[x-6,top+6],[x+2,top+2],[x+6,top+10],[x+4,wl-2]],3);SOL(s,sol,bd);if(i%2)H(s,bd,1.4,fx*70);s.push(circle(x,top-3,4));sol.push(EP(x,top-3,4,4));
    var oar=[[x+fx*4,top+12],[x+fx*(30+ph*20),wl+side*0+RR(R,14,18)]];s.push(oar);var bl=lens([oar[1][0]-fx*2,oar[1][1]-2],[oar[1][0]+fx*10,oar[1][1]+4],3);FS(s,sol,bl,0.9,0);
    s.push([[x-fx*4,wl-6],[x-fx*12,wl-2]]);}
  var cx=X(258),cox=blob([[cx-5,wl-2],[cx-4,wl-16],[cx+4,wl-16],[cx+5,wl-2]],3);FS(s,sol,cox,1.4,90);s.push(circle(cx,wl-20,4));sol.push(EP(cx,wl-20,4,4));
  clipIn(s,reflect,RP(4,wl+6,296,196));s.push([[4,wl+5],[296,wl+5]]);
  var bank=wl-RR(R,26,34),tl=[[4,bank]];for(var x2=4;x2<292;){var ww=RR(R,10,22);tl.push([x2+ww/2,bank-RR(R,10,26)],[x2+ww,bank-RR(R,0,4)]);x2+=ww;}tl.push([296,bank]);bg.push(tl);H(bg,tl.concat([[296,bank+8],[4,bank+8]]),RR(R,2.4,3),70);
  bg.push([[4,bank+8],[296,bank+8]]);behind(s,[rows(4,296,bank+12,wl+3,RR(R,4,5))],sol);var bh=X(RR(R,40,80));bg.push([[bh-20,bank],[bh-20,bank-30],[bh,bank-44],[bh+20,bank-30],[bh+20,bank]]);
  return fin(s,R,bg,sol,bank-12);});

S('Bumper cars',['Rubber Bumpers, Big Grins','Sparks on the Ceiling','Head-On at the Fair','Two Tokens a Ride','Steering Nowhere'],function(R){
  var s=[],sol=[],fy=RR(R,150,158),fx=sgn(R);
  var cars=[[RR(R,70,90),fy+RR(R,10,16),1],[RR(R,190,220),fy+RR(R,18,26),-1],[RR(R,140,160),fy-RR(R,2,6),fx]];
  cars.forEach(function(c,i){var x=c[0],b=c[1],d=c[2],sc=i===2?0.8:1;function Q(P){return M(P,x,b,sc,d);}
    var bump=Q([[-40,-2],[-42,-14],[40,-14],[44,-6],[40,-2]]);var body=blob(Q([[-38,-14],[-36,-30],[-10,-34],[10,-40],[30,-40],[38,-30],[40,-14]]),4);SOL(s,sol,body);
    var bp=Q(rrect(-44,-16,46,-2,6));SOL(s,sol,bp);clipIn(s,hatch(bp,1.4,0),bp);
    s.push(Q([[-24,-34],[-24,-58],[-20,-58]]));var pole=Q([[-22,-34],[-22,-120]]);s.push(pole);
    var st=Q([[10,-34],[14,-48]]);s.push(st);s.push(Q(EP(14,-50,8,3)).concat([Q(EP(14,-50,8,3))[0]]));
    var seat=Q([[-20,-34],[-16,-50],[-2,-50],[-2,-34]]);FS(s,sol,seat,1.4,90);clipIn(s,hatch(Q([[0,-40],[40,-40],[40,-14],[0,-14]]),2.2,d*40),body);});
  var ceil=RR(R,24,30);s.push([[4,ceil],[296,ceil]]);var mesh=[];for(var x=4;x<296;x+=10)mesh.push([[x,ceil-20],[x+10,ceil]]);for(var x2=14;x2<300;x2+=10)mesh.push([[x2,ceil-20],[x2-10,ceil]]);clipIn(s,mesh,RP(4,4,296,ceil));
  cars.forEach(function(c){var x=c[0]+(c[2]<0?22:-22)*(c===cars[2]?0.8:1),y=ceil;s.push([[x,y],[x-4,y+6],[x+2,y+6],[x-2,y+12]]);});
  var rail=[[4,fy-30],[296,fy-30]];var fl=[];floorS(fl,R,fy,RI(R,14,18));
  var wall=[];H(wall,RP(4,ceil,296,fy-30),RR(R,6.5,7.5),0);for(var l=0;l<RI(R,10,14);l++){var lx=RR(R,10,290),ly=ceil+RR(R,10,30);wall.push(circle(lx,ly,2.2));}
  behind(s,fl.concat(wall).concat([rail,[[4,fy-26],[296,fy-26]]]),sol);return s;});

S('Stone quarry',['Benches Cut in Granite','Dust and Diesel','Where the Hill Went','Blocks Waiting','The Big Hole'],function(R){
  var s=[],sol=[],bg=[],fx=sgn(R);
  var lv=[RR(R,52,58),RR(R,82,90),RR(R,114,122),RR(R,146,154)],pts=[],floor=RR(R,170,176);
  var face=[];lv.forEach(function(y,i){var x0=4+i*RR(R,22,28);face.push([[x0,y],[296-i*RR(R,22,28),y]]);});
  var outl=[[4,lv[0]]];lv.forEach(function(y,i){if(i<lv.length-1){var x0=4+(i+1)*24,x1=296-(i+1)*24;outl.push([x0-6,y],[x0,lv[i+1]]);}});
  for(var i=0;i<lv.length;i++){var y0=lv[i],y1=i<lv.length-1?lv[i+1]:floor,xa=4+i*24,xb=296-i*24;s.push([[xa,y0],[xb,y0]]);s.push([[xa,y0],[xa+6,y1]]);s.push([[xb,y0],[xb-6,y1]]);
    var fz=[];for(var x=xa+8,d=1;x<xb-8;x+=RR(R,5,7),d=-d)fz.push(d>0?[[x,y0+2],[x+RR(R,-2,2),y1-1]]:[[x,y1-1],[x+RR(R,-2,2),y0+2]]);s.push(serp(fz));
    for(var c=0;c<RI(R,2,3);c++){var cx=RR(R,xa+20,xb-20);s.push([[cx,y0],[cx+RR(R,-4,4),y1]]);}}
  s.push([[4+lv.length*24-18,floor],[296-lv.length*24+18,floor]]);
  for(var b=0;b<RI(R,4,6);b++){var bx=RR(R,90,200),bw=RR(R,14,22),bh=RR(R,10,14);box3(s,bx,floor-bh+6,bw,bh,6,1.4,sgn(R));sol.push(RP(bx,floor-bh,bx+bw+6,floor+6));}
  var tx=fx>0?RR(R,200,220):RR(R,80,100),tr=[[tx-24,floor+4],[tx-24,floor-14],[tx-8,floor-14],[tx-6,floor-26],[tx+14,floor-26],[tx+18,floor-14],[tx+26,floor-14],[tx+26,floor+4]];FS(s,sol,tr,2,30);
  s.push(circle(tx-14,floor+6,6));s.push(circle(tx+16,floor+6,6));
  var cr=[tx-fx*40,floor];s.push([[cr[0],cr[1]],[cr[0]+fx*60,lv[1]-20],[cr[0]+fx*64,lv[1]-20],[cr[0]+fx*64,lv[1]+14]]);s.push(RP(cr[0]-8,floor-12,cr[0]+8,floor));
  var hz=lv[0]-2;bg.push([[4,hz],[296,hz]]);hills(bg,R,hz-1,RR(R,16,26),5);for(var p=0;p<RI(R,3,5);p++)pineT(bg,RR(R,8,292),hz,RR(R,0.6,0.9),2);
  var gnd2=[];for(var y=floor+6,d2=1;y<194;y+=RR(R,4.5,5.5),d2=-d2)gnd2.push(d2>0?[[4,y],[296,y]]:[[296,y],[4,y]]);behind(s,[serp(gnd2)],sol);
  return fin(s,R,bg,sol,hz-3);});

S('Roman amphitheatre',['Three Tiers of Arches','Sand Where They Stood','Stone Ring','Two Thousand Summers','Empty Seats, Old Echoes'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),cx=RR(R,145,155),rx=RR(R,136,142);
  var tiers=[[gy-4,gy-40],[gy-40,gy-74],[gy-74,gy-104]];var broken=RR(R,0.3,0.7);
  tiers.forEach(function(t,i){var y0=t[0],y1=t[1],n=RI(R,10,12),w=(2*rx)/n,top=y1;
    s.push([[cx-rx,y0],[cx+rx,y0]]);
    for(var k=0;k<n;k++){var x=cx-rx+k*w,curv=Math.cos((k+0.5)/n*PI-PI/2);var h=(y0-y1);
      if(i===2&&(k/n>broken+0.25||k/n<broken-0.35))continue;
      var ap=archP(x+w/2,y0,w*0.32,h*0.42);s.push(ap);H(s,ap.concat([ap[0]]),RR(R,1.8,2.2),90);
      s.push([[x,y0],[x,y1]]);s.push([[x+w,y0],[x+w,y1]]);s.push([[x,y1+4],[x+w,y1+4]]);s.push([[x,y1],[x+w,y1]]);}
  });
  var topEdge=[];for(var x=cx-rx;x<=cx+rx;x+=4){var u=(x-(cx-rx))/(2*rx);topEdge.push([x,u>broken+0.25||u<broken-0.35?gy-74-RR(R,0,6):gy-104-RR(R,0,4)]);}s.push(topEdge);
  var sil=[[cx-rx,gy]].concat(topEdge).concat([[cx+rx,gy]]);sol.push(sil);
  for(var c=0;c<RI(R,3,5);c++){var bx=RR(R,30,270),by=gy+RR(R,2,8);var bl=RP(bx,by-6,bx+RR(R,10,18),by);s.push(poly(bl));H(s,bl,1.6,0);}
  for(var cy=0;cy<RI(R,2,3);cy++)cypress(bg,[],RR(R,8,40)+cy*240,gy,RR(R,46,60),RR(R,7,9));
  gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,14,22),5);return fin(s,R,bg,sol,gy-3);});

S('Birdbath in a garden',['Sparrows Splashing','Stone Bowl, Still Water','Morning Dip','Between the Roses','Rain Saved for Later'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),cx=RR(R,135,165),bt=gy-RR(R,82,90),fx=sgn(R);
  var ped=[[cx-24,gy],[cx-20,gy-10],[cx-10,gy-16]].concat(turned(cx,bt+12,gy-16,9).slice(0,0)).concat([[cx-9,bt+10],[cx+9,bt+10],[cx+10,gy-16],[cx+20,gy-10],[cx+24,gy]]);SOL(s,sol,ped);
  s.push([[cx-9,bt+30],[cx+9,bt+30]]);s.push([[cx-10,gy-16],[cx+10,gy-16]]);clipIn(s,hatch(RP(cx+2,bt+10,cx+26,gy),1.8,90),ped);
  var bowl=[[cx-54,bt]].concat(arc(cx,bt,54,18,PI,0).reverse().slice(1)).concat([[cx+54,bt]]);var bwl=[[cx-56,bt-4]].concat(cubic([cx-56,bt-4],[cx-50,bt+16],[cx+50,bt+16],[cx+56,bt-4],16).slice(1)).concat(arc(cx,bt-4,56,10,0,-PI).slice(1));SOL(s,sol,bwl);
  s.push(poly(EP(cx,bt-4,56,10)));var wat=EP(cx,bt-3,48,7);s.push(poly(wat));clipIn(s,[waterS(R,cx-50,cx+50,bt-9,bt+3,2.6,0.6)],wat);
  H(s,[[cx+20,bt+6],[cx+56,bt-4],[cx+40,bt+10],[cx+10,bt+12]],1.6,70);
  [[cx-fx*40,bt-6,fx],[cx+fx*22,bt-6,-fx]].forEach(function(b,i){var x=b[0],y=b[1],d=b[2],P=blob(M([[-12,-6],[-4,-12],[6,-12],[10,-18],[16,-18],[18,-14],[14,-10],[12,-4],[2,0],[-8,0]],x,y,1,d),4);SOL(s,sol,P);
    H(s,M([[-12,-6],[-4,-12],[4,-10],[-2,-4]],x,y,1,d),1,30);s.push(M([[18,-15],[22,-14],[18,-13]],x,y,1,d));eye(s,x+d*14,y-15,0.7);s.push(M([[-12,-6],[-20,-10],[-18,-4]],x,y,1,d));
    s.push([[x,y],[x,y+2]]);});
  for(var r=0;r<2;r++){var rxp=r?cx+RR(R,86,110):cx-RR(R,86,110),rb=gy;var bush=scallop(rxp,rb-26,RR(R,28,34),24,9,0.12);bush.pop();SOL(s,sol,bush);H(s,bush,RR(R,2.2,2.6),RR(R,30,60));
    for(var k=0;k<RI(R,3,5);k++){var a=RR(R,PI*1.1,PI*1.9),px=rxp+Math.cos(a)*22,py=rb-26+Math.sin(a)*18;var ro=EP(px,py,5.5,5.5);s.push(spiral(px,py,0.5,5,2.2,R()*6));}}
  var path=[];for(var y=gy+6;y<194;y+=RR(R,7,9)){var xx=cx+(y-gy)*0.8;path.push(blob([[xx-14,y],[xx-10,y-4],[xx+10,y-4],[xx+14,y],[xx+8,y+4],[xx-8,y+4]],3));}A(bg,path.map(poly));
  gnd(bg,R,gy,RR(R,4.4,5));var fyy=gy-RR(R,56,66);bg.push([[4,fyy],[296,fyy]]);bg.push([[4,fyy+18],[296,fyy+18]]);for(var px2=8;px2<296;px2+=RR(R,11,13))bg.push([[px2,gy],[px2,fyy-6],[px2+3,fyy-10],[px2+6,fyy-6],[px2+6,gy]]);
  return fin(s,R,bg,sol,fyy-10);});

S('Apple orchard in blossom',['Rows in White Bloom','May in the Orchard','Petals on the Grass','Bees Will Come','Blossom Lane'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,174,180),vp=[RR(R,120,180),gy-RR(R,60,70)];
  var trees=[];for(var r=0;r<5;r++)for(var side=-1;side<=1;side+=2){var t=[0.08,0.24,0.44,0.68,0.95][r],x=vp[0]+side*(24+t*120),b=vp[1]+(gy+12-vp[1])*t+6,sz=8+t*30;trees.push([x,b,sz]);}
  trees.sort(function(a,b){return b[1]-a[1];});
  var drawn=[];trees.forEach(function(t){var x=t[0],b=t[1],sz=t[2];var tr=[[x-sz*0.12,b],[x-sz*0.1,b-sz*0.9],[x+sz*0.1,b-sz*0.9],[x+sz*0.12,b]];
    var cr=scallop(x,b-sz*1.5,sz*1.2,sz*0.8,RI(R,9,12),0.12);cr.pop();var clip=drawn.slice();
    var sP=[];sP.push(tr);sP.push(cr);H(sP,RP(x-sz*0.12,b-sz,x,b),1.6,90);clipIn(sP,hatch(RP(x-sz*1.4,b-sz*2.4,x+sz*1.4,b-sz*0.6),RR(R,3,3.6),RR(R,30,60)),cr);
    for(var k=0;k<Math.round(sz*0.6);k++){var a=R()*TAU,rr=Math.sqrt(R())*0.9,px=x+Math.cos(a)*sz*1.1*rr,py=b-sz*1.5+Math.sin(a)*sz*0.7*rr,f=sz*0.09+1;sP.push([[px-f,py],[px+f,py],[px,py],[px,py-f],[px,py+f]]);}
    sP.push([[x,b-sz*0.9],[x-sz*0.5,b-sz*1.4]]);sP.push([[x,b-sz*0.9],[x+sz*0.6,b-sz*1.5]]);
    behind(s,sP,clip);drawn.push(cr);drawn.push(tr);});
  A(sol,drawn);
  var pth=[[vp[0]-6,vp[1]],[vp[0]-60,196]],pth2=[[vp[0]+6,vp[1]],[vp[0]+60,196]];bg.push(pth);bg.push(pth2);
  for(var y=vp[1]+3,d=1;y<196;y+=(y-vp[1])*0.12+2.4,d=-d){bg.push([[4,y],[296,y]]);}
  bg.push([[4,vp[1]],[296,vp[1]]]);hills(bg,R,vp[1]-1,RR(R,14,24),5);return fin(s,R,bg,sol,vp[1]-3);});

S('Termite mound',['Cathedral of Mud','Tall as a Giraffe','Air Shafts Inside','Red Earth Spire','Built One Grain at a Time'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),cx=RR(R,130,170),h=RR(R,140,152),w=RR(R,44,50);
  var L=[[cx-w,gy],[cx-w*0.8,gy-h*0.3],[cx-w*0.62,gy-h*0.55],[cx-w*0.5,gy-h*0.72],[cx-w*0.36,gy-h*0.86],[cx-w*0.12,gy-h],[cx+w*0.08,gy-h*0.95],[cx+w*0.22,gy-h*0.8],[cx+w*0.34,gy-h*0.84],[cx+w*0.44,gy-h*0.7],[cx+w*0.56,gy-h*0.5],[cx+w*0.78,gy-h*0.26],[cx+w,gy]];
  var P=curve(L,6);SOL(s,sol,P.concat([[cx-w,gy]]));
  for(var i=0;i<RI(R,6,8);i++){var x=cx-w*0.7+i*w*0.22+RR(R,-3,3);clipIn(s,[curve([[x,gy],[x+RR(R,-4,4),gy-h*0.4],[x+RR(R,-6,6),gy-h*0.8]],6)],P.concat([[cx-w,gy]]));}
  clipIn(s,hatch(RP(cx+w*0.05,gy-h,cx+w+4,gy),RR(R,1.8,2.2),80),P.concat([[cx-w,gy]]));
  for(var j=0;j<RI(R,10,14);j++){var px=cx+RR(R,-w*0.7,w*0.4),py=gy-RR(R,8,h*0.7);if(!pip([px,py],P))continue;s.push([[px,py],[px+RR(R,-3,3),py+2],[px+RR(R,-2,2),py+4]]);}
  var ax=cx+RR(R,70,90)*sgn(R);acacia(bg,Math.max(30,Math.min(270,ax)),gy-2,RR(R,12,16));
  var bird=[cx+w*0.08,gy-h*0.95];s.push(M([[0,0],[-3,-6],[4,-10],[10,-10],[12,-14],[16,-12],[12,-6],[8,0]],bird[0],bird[1],0.9,1));
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,6,R));hills(bg,R,gy-2,RR(R,10,20),5);return fin(s,R,bg,sol,gy-3);});


// ---- batch 17 chunk 4 ----
S('Lyrebird',['Tail Like a Harp','Mimic in the Ferns','Display at Dawn','Filaments and Bars','The Forest Echo'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,178,184),ox=RR(R,130,170),sc=RR(R,1,1.08),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var body=beast(s,sol,[[-24,-30],[-10,-44],[8,-46],[20,-56],[28,-62],[36,-60],[38,-54],[30,-50],[24,-40],[18,-28],[4,-20],[-16,-20]],ox,gy,sc,fx,5);
  sideShade(s,body,0.5,RR(R,1.8,2.2),fx>0?70:110,fx>0);s.push(Q([[38,-57],[46,-55],[38,-53]]));eye(s,ox+fx*31*sc,gy-56*sc,1.1);
  [[-2,1],[6,-1]].forEach(function(l){s.push(Q([[l[0],-22],[l[0]+2,-10],[l[0],0],[l[0]+8,0]]));s.push(Q([[l[0],0],[l[0]-5,1]]));});
  var base=Q([[-20,-30]])[0];var outer=[];[-1,1].forEach(function(d){var c=curve(Q([[-20,-30],[-36+d*8,-70],[-30+d*30,-120],[-50+d*44,-150],[-62+d*40,-146]]),8);var t=tube(c,function(u){return 1.2+3.2*Math.sin(u*PI*0.9);});SOL(s,sol,t.P);
    for(var k=6;k<c.length-4;k+=5){var p=c[k];s.push([[p[0]-2,p[1]],[p[0]+2,p[1]]]);}outer.push(c);});
  var fil=[];for(var i=0;i<RI(R,10,13);i++){var u=i/12,tip=Q([[-62+u*44,-150+Math.sin(u*PI)*-6]])[0];fil.push(quad(base,[base[0]+fx*(-20+u*10),base[1]-60],tip,14));}
  var f2=fil.map(function(f,i){return i%2?f.slice().reverse():f;});s.push([].concat.apply([],f2));
  return forestBG(s,R,bg,sol,gy-2);});

S('Aardvark',['Earth Pig at Dusk','Ears Up, Nose Down','Digging for Supper','Night Shift','Long Snout, Strong Claws'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,174,180),ox=RR(R,140,160),sc=RR(R,1.15,1.25),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var P=beast(s,sol,[[-70,-14],[-60,-30],[-40,-52],[-10,-62],[16,-58],[34,-50],[46,-44],[62,-38],[80,-30],[84,-24],[78,-22],[60,-26],[44,-26],[34,-20],[-40,-18],[-56,-12],[-72,-6],[-80,-4]],ox,gy,sc,fx,5);
  sideShade(s,P,0.55,RR(R,2,2.4),fx>0?75:105,fx>0);
  s.push(Q([[40,-46],[38,-72],[46,-74],[48,-48]]));s.push(Q([[46,-46],[50,-68],[56,-66],[52,-44]]));eye(s,ox+fx*54*sc,gy-38*sc,1.1);s.push(Q([[84,-26],[86,-24]]));
  [[-40,1],[-28,-1],[20,1],[32,-1]].forEach(function(l){var L=legT(s,sol,Q([[l[0],-22],[l[0]+l[1]*2,-10],[l[0]+fx*0,-2]]),5*sc,3.6*sc);if(l[1]<0)H(s,L,1.6,80);for(var c=-1;c<=1;c++)s.push(Q([[l[0]+3,-2],[l[0]+7+c*1.5,0]]));});
  var hx=ox+fx*96*sc;var hole=EP(hx,gy+2,16,5);s.push(poly(hole));H(s,hole,1,0);var dirt=[[hx-30,gy],[hx-22,gy-10],[hx-10,gy-16],[hx+4,gy-12],[hx+14,gy-4]];s.push(dirt);
  var tm=ox-fx*RR(R,96,110);var mound=[[tm-18,gy],[tm-10,gy-50],[tm-2,gy-62],[tm+6,gy-46],[tm+16,gy]];FS(s,sol,mound,2.2,80);
  return savannaBG(s,R,bg,sol,gy-2);});

S('Dormouse asleep',['Curled Until Spring','Tail Over the Nose','Nest of Honeysuckle','Six Months of Dreams','Tiny and Gold'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,108,116),fx=sgn(R);
  var nest=[];for(var i=0;i<RI(R,26,32);i++){var a=RR(R,0.05,PI-0.05),r=RR(R,70,86);nest.push(arc(cx,cy+12,r,r*0.62,a-RR(R,0.6,1),a));}
  var ns=EP(cx,cy+14,90,60);sol.push(ns);
  var body=EP(cx,cy,46,38);SOL(s,sol,body);clipIn(s,hatch(RP(cx-60,cy-50,cx+60,cy+50),RR(R,2.4,2.8),fx*30),body,[EP(cx+fx*16,cy-6,22,20)]);
  var hd=EP(cx+fx*18,cy-6,22,20);SOL(s,sol,hd);s.push(arc(cx+fx*24,cy-6,5,2.4,0,PI));s.push(arc(cx+fx*10,cy-6,5,2.4,0,PI));s.push([[cx+fx*36,cy+2],[cx+fx*38,cy+5]]);
  [[cx+fx*4,cy-24],[cx+fx*32,cy-24]].forEach(function(e){var ear=EP(e[0],e[1],7,8);SOL(s,sol,ear);s.push(arc(e[0],e[1]+1,4,5,PI,TAU));});
  [-1,1].forEach(function(d){s.push([[cx+fx*38,cy+3],[cx+fx*52,cy+3+d*5]]);});
  var tl=tube(curve([[cx-fx*40,cy+20],[cx-fx*10,cy+40],[cx+fx*30,cy+34],[cx+fx*44,cy+14],[cx+fx*40,cy-2]],8),function(u){return 6-2*u;});SOL(s,sol,tl.P);
  for(var k=4;k<tl.L.length-2;k+=3)s.push([tl.L[k],tl.R[k]]);
  var pw=EP(cx+fx*30,cy+14,6,4);SOL(s,sol,pw);
  A(s,nest.map(function(n){return n.filter(function(p){return !pip(p,body)&&!pip(p,hd);});}).filter(function(n){return n.length>2;}));
  for(var l=0;l<RI(R,4,6);l++){var a2=RR(R,PI*1.1,PI*1.9),p=[cx+Math.cos(a2)*84,cy+12+Math.sin(a2)*54],L2=RR(R,22,30);leafL(s,sol,p,[p[0]+Math.cos(a2)*L2,p[1]+Math.sin(a2)*L2],RR(R,6,8),1.6);}
  return fin(s,R,[],sol,196);});

S('Mudskipper',['Fish Out of Water','Walking on Mud','Eyes on Top','Low Tide Strut','Mangrove Morning'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,150,158),ox=RR(R,140,160),sc=RR(R,1.5,1.7),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var P=beast(s,sol,[[-60,-6],[-40,-12],[-10,-18],[14,-24],[30,-28],[40,-26],[46,-18],[44,-8],[30,-2],[0,0],[-40,0],[-60,-2]],ox,gy,sc,fx,5);
  var tail=Q([[-58,-4],[-76,-14],[-72,-4],[-76,6]]);FS(s,sol,tail,1.2,90);
  [[30,-32],[38,-32]].forEach(function(e){var c=Q([[e[0],e[1]]])[0];s.push(circle(c[0],c[1],4*sc*0.8));H(s,EP(c[0],c[1],1.8*sc,1.8*sc),0.8,0);sol.push(EP(c[0],c[1],4*sc*0.8,4*sc*0.8));});
  var df=Q([[-30,-14],[-26,-34],[-16,-36],[-8,-30],[-4,-18]]);SOL(s,sol,df);for(var i=0;i<5;i++)s.push(Q([[-28+i*5,-15],[-26+i*4.5,-34+Math.abs(i-2)*1]]));
  var pf=Q([[16,-8],[10,4],[20,6],[24,-4]]);FS(s,sol,pf,1,30);
  clipIn(s,hatch(Q([[-60,-12],[46,-12],[46,0],[-60,0]]),RR(R,1.8,2.2),fx*20),P);
  for(var d=0;d<RI(R,8,12);d++){var p=Q([[RR(R,-50,30),RR(R,-20,-8)]])[0];if(pip(p,P))s.push([[p[0],p[1]],[p[0]+1,p[1]+0.8]]);}
  s.push(Q([[44,-12],[47,-10]]));
  var mud=[[4,gy]];for(var x=4;x<=296;x+=6)mud.push([x,gy+2*Math.sin(x/17)]);s.push(mud);
  var pud=[];for(var k=0;k<RI(R,3,4);k++){var px=RR(R,20,280);if(Math.abs(px-ox)<70)continue;var pe=EP(px,gy+RR(R,14,30),RR(R,16,26),4);s.push(poly(pe));pud.push(pe);clipIn(s,[waterS(R,px-30,px+30,gy+8,gy+36,2.2,0.4)],pe);}
  clipIn(s,[serp((function(){var r=[];for(var y=gy+6;y<196;y+=RR(R,4,5))r.push(wave(4,296,y,1,RR(R,20,40),R()*6));return r;})())],RP(4,gy+2,296,196),pud);
  for(var m=0;m<RI(R,3,4);m++){var mx=m*80+RR(R,10,60);bg.push(curve([[mx-20,gy],[mx-10,gy-30],[mx,gy-50]],5));bg.push(curve([[mx+18,gy],[mx+8,gy-34],[mx,gy-50]],5));bg.push([[mx,gy-50],[mx,gy-90]]);
    var cn=scallop(mx,gy-102,RR(R,26,34),18,9,0.15);cn.pop();bg.push(cn);H(bg,cn,2.4,60);}
  behind(s,bg,sol);return sky(s,R,gy-3,sol);});

S('Quokka',['Smiling on Rottnest','Small Round Grin','Leaf for Lunch','Sun on the Sand','Happiest Hello'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),ox=RR(R,140,160),sc=RR(R,1.4,1.55),fx=sgn(R);
  function Q(P){return M(P,ox,gy,sc,fx);}
  var P=beast(s,sol,[[-24,0],[-30,-20],[-28,-44],[-18,-60],[-2,-66],[14,-70],[24,-82],[30,-96],[40,-100],[50,-94],[54,-84],[48,-76],[36,-70],[28,-56],[20,-34],[16,-12],[8,0]],ox,gy,sc,fx,5);
  sideShade(s,P,0.45,RR(R,1.8,2.2),fx>0?75:105,fx>0);clipIn(s,[scallopRows(ox-80,ox+80,gy-70*sc,gy,5,3)],P,[Q([[0,-60],[24,-60],[18,-4],[0,-4]])]);
  s.push(Q([[30,-96],[26,-106],[34,-100]]));s.push(Q([[38,-100],[40,-108],[44,-100]]));eye(s,ox+fx*42*sc,gy-90*sc,1.4);
  var ns=Q(EP(53,-84,2.4,2));s.push(poly(ns));H(s,ns,0.8,0);s.push(Q([[50,-80],[46,-78],[44,-80]]));
  s.push(Q([[18,-56],[26,-46],[30,-44]]));var lf=lens(Q([[30,-44]])[0],Q([[48,-56]])[0],4);SOL(s,sol,lf);s.push([Q([[30,-44]])[0],Q([[48,-56]])[0]]);
  s.push(Q([[-20,0],[-20,-6],[4,-6],[10,0]]));var tl=Q([[-26,-6],[-44,-2],[-50,0]]);s.push(tl);
  var bs=[[-1,RR(R,60,80)],[1,RR(R,70,90)]];bs.forEach(function(b){var bx=ox+b[0]*b[1];var bush=scallop(bx,gy-18,RR(R,26,32),20,9,0.14);bush.pop();bg.push(bush);H(bg,bush,2.4,RR(R,30,60));});
  bg.push([[4,gy],[296,gy]]);for(var y=gy+6,d=1;y<196;y+=RR(R,5,7),d=-d){var w=wave(4,296,y,1.2,RR(R,16,28),R()*6);if(d<0)w.reverse();bg.push(w);}
  var sea=gy-RR(R,40,50);bg.push([[4,sea],[296,sea]]);A(bg,[waterS(R,4,296,sea+3,gy-30,4,0.8)]);
  return fin(s,R,bg,sol,sea-2);});

S('Durian',['King of Fruits','Thorns and Custard','Open with Care','Market Heavyweight','Smell It Before You See It'],function(R){
  var s=[],sol=[],ty=RR(R,160,166),fx=sgn(R),cx=RR(R,110,130)+(fx>0?0:40),cy=ty-RR(R,54,60);
  var out=[];for(var i=0;i<=72;i++){var a=i/72*TAU,rr=(i%2?1.12:1);out.push([cx+50*rr*Math.cos(a),cy+46*rr*Math.sin(a)]);}SOL(s,sol,out);
  var thr=[];for(var r=0;r<9;r++){var y=cy-40+r*10,w=Math.sqrt(Math.max(0,1-Math.pow((y-cy)/46,2)))*48,z=[];for(var x=cx-w,k=0;x<cx+w;x+=6,k++)z.push([x,y+(k%2?-3:3)]);if(r%2)z.reverse();thr.push(z);}clipIn(s,[serp(thr)],EP(cx,cy,48,44));
  shadeE(s,cx,cy,48,44,RR(R,2,2.4),70,fx,0.5);var st=[[cx-3,cy-50],[cx-2,cy-64],[cx+4,cy-66],[cx+3,cy-50]];FS(s,sol,st,1,90);
  var hx=cx+fx*RR(R,92,100),hy=ty-RR(R,26,30);var half=[[hx-40,hy]].concat(arc(hx,hy,40,22,PI,0).reverse().slice(1)).concat([[hx+40,hy]]);
  var shell=[];for(var j=0;j<=36;j++){var a2=PI*j/36,rr2=(j%2?1.1:1);shell.push([hx-40*rr2*Math.cos(a2),hy+22*rr2*Math.sin(a2)]);}SOL(s,sol,shell.concat([[hx-40,hy]]));
  var cut=EP(hx,hy,40,10);s.push(poly(cut));[[-20],[0],[20]].forEach(function(p){var pod=blob([[hx+p[0]-9,hy],[hx+p[0]-7,hy-8],[hx+p[0],hy-11],[hx+p[0]+7,hy-8],[hx+p[0]+9,hy]],4);SOL(s,sol,pod);s.push(arc(hx+p[0],hy-4,4,3,PI,TAU));});
  clipIn(s,hatch(RP(hx-44,hy,hx+44,hy+26),2.2,fx*60),shell.concat([[hx-40,hy]]),[cut]);
  var kx=cx-fx*RR(R,70,80),kn=[[kx-20,ty-4],[kx+30,ty-12],[kx+32,ty-9],[kx-18,ty-1]];s.push(poly(kn));var hn=[[kx-20,ty-4],[kx-44,ty+1],[kx-46,ty-3],[kx-22,ty-8]];FS(s,sol,hn,1.2,0);
  return onT(s,R,ty,sol);});

S('Broccoli',['Little Green Forest','Florets on the Board','Steam It Lightly','Crowns and Stalks','Tree in the Kitchen'],function(R){
  var s=[],sol=[],ty=RR(R,160,166),cx=RR(R,135,165),fx=sgn(R),top=ty-RR(R,120,130);
  var crowns=[[0,0,40],[-38,18,28],[38,16,30],[-16,-8,26],[20,-12,24],[-50,40,20],[52,40,20]];var cps=[];
  crowns.forEach(function(c){var P=scallop(cx+c[0],top+30+c[1],c[2],c[2]*0.72,RI(R,8,10),0.16);P.pop();var vis=P.filter(function(p){return !cps.some(function(Q){return pip(p,Q);});});if(vis.length>4)s.push(vis);cps.push(P);sol.push(P);});
  cps.forEach(function(P,i){clipIn(s,[scallopRows(cx-110,cx+110,top-20,top+90,RR(R,6,7),RR(R,3.6,4.2))],P,cps.slice(0,i));});
  var stem=[[cx-22,top+60],[cx-14,ty-12],[cx-16,ty-4],[cx+16,ty-4],[cx+14,ty-12],[cx+22,top+60]];var st2=stem.filter(function(p){return !cps.some(function(Q){return pip(p,Q);});});
  s.push(stem);sol.push(stem);H(s,[[cx+2,top+66],[cx+20,top+66],[cx+14,ty-6],[cx+2,ty-6]],1.6,90);
  [[-1,top+76],[1,top+70]].forEach(function(b){s.push(quad([cx+b[0]*12,b[1]],[cx+b[0]*30,b[1]-6],[cx+b[0]*40,b[1]-22],8));});
  var bd=[[cx-104,ty],[cx-98,ty-10],[cx+104,ty-10],[cx+110,ty]];FS(s,sol,bd,1.6,0);
  var fl=[];for(var k=0;k<3;k++){var x=cx+fx*(110+k*18),r=RR(R,8,10);if(x>290||x<10)continue;var F=scallop(x,ty-14-r,r,r*0.7,6,0.2);F.pop();SOL(s,sol,F);s.push([[x,ty-14],[x,ty-2]]);}
  return onT(s,R,ty,sol);});

S('Toboggan',['First Run of Winter','Curled Prow','Down the Long Hill','Rope Pulled Tight','Snow in the Slats'],function(R){
  var s=[],sol=[],bg=[],fx=sgn(R);function X(x){return 150+(x-150)*fx;}
  var a=[X(4),RR(R,96,106)],b=[X(296),RR(R,178,186)];var slope=[[a[0],a[1]],[X(150),(a[1]+b[1])/2+RR(R,-4,4)],[b[0],b[1]]];var sl=curve(slope,12);
  var tx=X(RR(R,120,150)),ty0=interpY(fx>0?sl:sl.slice().reverse(),tx),ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
  function T(P){return rotateAbout(P.map(function(z){return [tx+z[0]*1.35,ty0+z[1]*1.35];}),tx,ty0,ang);}
  var deck=T([[-60,-4],[48,-4],[48,-10],[-60,-10]]);SOL(s,sol,deck);var cl=T(arc(52,-22,14,18,PI*0.5,PI*1.9));s.push(cl);s.push(T([[48,-4],[52,-4]]));
  var pr=T([[48,-10],[48,-4]].concat(arc(52,-22,14,18,PI*0.5,PI*1.25)));sol.push(pr);
  for(var i=0;i<5;i++)s.push(T([[-56+i*24,-10],[-56+i*24,-4]]));clipIn(s,hatch(T(RP(-60,-10,48,-4)),1.4,ang*180/PI),deck);
  var rail=T([[-60,-16],[40,-16]]);s.push(rail);for(var j=0;j<6;j++)s.push(T([[-54+j*18,-16],[-54+j*18,-10]]));
  var rope=quad(T([[54,-36]])[0],T([[66,-8]])[0],T([[80,-2]])[0],12);s.push(rope);
  var tr=[];for(var k=0;k<14;k++)tr.push(sl.map(function(p,i){return [p[0],p[1]+5+k*RR(R,5.5,6.5)+1.2*Math.sin(i*0.7+k)];}));tr=[serp(tr)];clipIn(s,tr,[[4,196]].concat(sl).concat([[296,196]]));
  s.push(sl);var sp=sl;for(var p=0;p<RI(R,4,6);p++){var px=RR(R,10,290);if(Math.abs(px-tx)<80)continue;pineT(bg,px,interpY(fx>0?sp:sp.slice().reverse(),px)-1,RR(R,0.8,1.2),2);}
  var hy=Math.min(a[1],b[1])-20;var above=[[4,hy],[296,hy]].concat(fx>0?sl.slice().reverse():sl.slice());var sn=[];for(var yy=hy+4,dd=1;yy<196;yy+=RR(R,6.5,7.5),dd=-dd){var ww=wave(4,296,yy,1,RR(R,40,60),R()*6);if(dd<0)ww.reverse();sn.push(ww);}clipIn(bg,[serp(sn)],above);
  var hz=[[4,a[1]-30],[296,a[1]-30]];hills(bg,R,Math.min(a[1],b[1])-20,RR(R,20,30),5,[[[4,196]].concat(sl).concat([[296,196]])]);
  behind(s,bg,sol.concat([[[4,196]].concat(sl).concat([[296,196]])]));return skyFill(s,195,7.5,RR(R,5,6),5,sol.concat([[[4,196]].concat(sl).concat([[296,196]])]));});

S('Dartboard',['Double Top','Treble Twenty','Last Throw of the Night','Chalk and Darts','Bullseye, Nearly'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,98,104),r=RR(R,70,74);
  var cab=RP(cx-r-14,cy-r-14,cx+r+14,cy+r+14);FS(s,sol,cab);var drs=[[-1],[1]];drs.forEach(function(d){var dx=cx+d[0]*(r+14),door=[[dx,cy-r-14],[dx+d[0]*44,cy-r-6],[dx+d[0]*44,cy+r+6],[dx,cy+r+14]];SOL(s,sol,door);s.push(door.map(function(p,i){return [dx+(p[0]-dx)*0.8,cy+(p[1]-cy)*0.86];}));H(s,door,RR(R,3.4,4),d[0]*70);});
  s.push(spiral(cx,cy,r-2,r+6,1.6,0));var rings=[r*0.98,r*0.9,r*0.62,r*0.55,r*0.14,r*0.07];rings.forEach(function(rr){s.push(circle(cx,cy,rr));});
  var a0=-PI/2-PI/20;for(var k=0;k<20;k++){var a=a0+k*TAU/20;s.push([[cx+r*0.14*Math.cos(a),cy+r*0.14*Math.sin(a)],[cx+r*0.98*Math.cos(a),cy+r*0.98*Math.sin(a)]]);
    if(k%2){var P=[];for(var t=0;t<=6;t++){var aa=a+t/6*TAU/20;P.push([cx+r*0.9*Math.cos(aa),cy+r*0.9*Math.sin(aa)]);}for(var t2=6;t2>=0;t2--){var aa2=a+t2/6*TAU/20;P.push([cx+r*0.62*Math.cos(aa2),cy+r*0.62*Math.sin(aa2)]);}H(s,P,1.6,(a+PI/20)*180/PI+90);
      var Q=[];for(var u=0;u<=6;u++){var b=a+u/6*TAU/20;Q.push([cx+r*0.55*Math.cos(b),cy+r*0.55*Math.sin(b)]);}for(var u2=6;u2>=0;u2--){var b2=a+u2/6*TAU/20;Q.push([cx+r*0.14*Math.cos(b2),cy+r*0.14*Math.sin(b2)]);}H(s,Q,2,(a+PI/20)*180/PI+90);}}
  H(s,EP(cx,cy,r*0.07,r*0.07),0.8,0);
  for(var d2=0;d2<3;d2++){var aa3=RR(R,0,TAU),rr3=RR(R,0.1,0.8)*r,px=cx+Math.cos(aa3)*rr3,py=cy+Math.sin(aa3)*rr3,an=RR(R,-0.5,-0.2);
    var bar=[[px,py],[px+Math.cos(an)*22,py+Math.sin(an)*22-6]];s.push(bar);var e=bar[1];var fl=[[e[0],e[1]],[e[0]+8,e[1]-10],[e[0]+12,e[1]-4],[e[0],e[1]]];FS(s,sol,fl,1,30);s.push([[e[0],e[1]],[e[0]+12,e[1]+2],[e[0]+6,e[1]+6],[e[0],e[1]]]);}
  var w=[];H(w,RP(4,4,296,196),RR(R,6,7),0);behind(s,w,sol.concat([EP(cx,cy,r+8,r+8)]));return s;});

S('Snowflake',['Six Arms, No Twins','Crystal at the Window','Frozen Fern','Falling Alone','One of Billions'],function(R){
  var s=[],sol=[],cx=150,cy=100,L=RR(R,86,92),rot0=RR(R,0,PI/3);
  var arm=[[0,0],[L,0]];var br=[];var n=RI(R,5,6);for(var i=1;i<=n;i++){var t=i/(n+1),len=L*(0.42-0.32*t)*RR(R,0.85,1.15);br.push([t,len]);}
  var one=[];one.push([[0,-2.4],[L*0.95,-1.2],[L,0],[L*0.95,1.2],[0,2.4]]);
  br.forEach(function(b){var x=L*b[0];[-1,1].forEach(function(d){var e=[x+b[1]*0.5,d*b[1]*0.866];one.push([[x,d*2],[e[0],e[1]]]);var m=[x+b[1]*0.25,d*b[1]*0.433];one.push([[m[0],m[1]],[m[0]+b[1]*0.22,m[1]]]);one.push([[e[0],e[1]],[e[0]+3,e[1]+d*1.6]]);});});
  var hexR=L*0.18;var hx=[];for(var k=0;k<6;k++){var a=rot0+k*PI/3;hx.push([cx+hexR*Math.cos(a),cy+hexR*Math.sin(a)]);}FS(s,sol,hx,1.4,30);
  for(var k2=0;k2<6;k2++){var a2=rot0+k2*PI/3;one.forEach(function(st){s.push(st.map(function(p){var x=p[0],y=p[1];return [cx+x*Math.cos(a2)-y*Math.sin(a2),cy+x*Math.sin(a2)+y*Math.cos(a2)];}));});
    sol.push([[cx,cy],[cx+L*Math.cos(a2-0.08),cy+L*Math.sin(a2-0.08)],[cx+L*Math.cos(a2+0.08),cy+L*Math.sin(a2+0.08)]]);}
  var rings=[];for(var rr=L+12;rr<190;rr+=RR(R,9,11))rings.push(circle(cx,cy,rr));var bgS=[];bgS.push(spiral(cx,cy,L+6,180,RR(R,15,17),R()*6));
  var rays=[];for(var j=0;j<12;j++){var aj=rot0+PI/6+j*PI/6;rays.push([[cx+hexR*1.2*Math.cos(aj),cy+hexR*1.2*Math.sin(aj)],[cx+L*0.6*Math.cos(aj),cy+L*0.6*Math.sin(aj)]]);}
  behind(s,bgS.concat(rays),sol.concat([EP(cx,cy,L*0.5,L*0.5)].filter(function(){return false;})));return s;});

S('Drawing compass',['Perfect Circle','Point and Pencil','Geometry Homework','Radius Set','Arcs on Graph Paper'],function(R){
  var s=[],sol=[],ty=RR(R,176,182),fx=sgn(R),px=RR(R,130,150),py=ty-RR(R,26,32),sp=RR(R,40,48),hy=ty-RR(R,150,160);
  var ap=[px+fx*sp*0.5,hy];var la=tube([ap,[px,py]],function(u){return 3.4-1.6*u;});SOL(s,sol,la.P);H(s,la.P,1.4,80);s.push([[px,py],[px,py+5]]);
  var pe=[px+fx*sp,py];var lb=tube([ap,[pe[0],pe[1]-12]],function(u){return 3.4-1*u;});SOL(s,sol,lb.P);var pen=RP(pe[0]-2.6,pe[1]-22,pe[0]+2.6,pe[1]-4);FS(s,sol,pen,1,90);s.push([[pe[0]-2.6,pe[1]-4],[pe[0],pe[1]+4],[pe[0]+2.6,pe[1]-4]]);
  var hd=RP(ap[0]-6,hy-12,ap[0]+6,hy+4);FS(s,sol,hd,1.2,0);var hn=RP(ap[0]-2,hy-26,ap[0]+2,hy-12);FS(s,sol,hn,0.8,90);s.push(circle(ap[0],hy-2,2.4));
  var mid=lerp(ap,[px,py],0.55),mid2=lerp(ap,pe,0.55);s.push([mid,mid2]);s.push(circle((mid[0]+mid2[0])/2,(mid[1]+mid2[1])/2,3));
  var pap=[[16,ty-6],[60,ty-48],[290,ty-48],[270,ty-6]];SOL(s,sol,pap);var gr=[];for(var y=ty-42;y<ty-8;y+=6)gr.push([[4,y],[296,y]]);clipIn(s,gr,pap,[la.P,lb.P,pen]);
  var ex=sp,arc1=arc(px,py+ (0),ex,ex*0.32,-0.2,PI+0.2).map(function(p){return [p[0],p[1]+ex*0.0];});clipIn(s,[arc(px,py,sp,sp*0.3,0,PI*0.9)],pap,[la.P,lb.P,pen]);
  var ru=[[X2(40),ty-14],[X2(140),ty-40],[X2(144),ty-34],[X2(44),ty-8]];function X2(x){return fx>0?x+120:300-x-120;}
  var tri=[[300-px-fx*60,ty-14],[300-px-fx*60,ty-70],[300-px-fx*0,ty-14]].map(function(p){return [Math.max(8,Math.min(292,p[0])),p[1]];});SOL(s,sol,tri);var ti=tri.map(function(p){return lerp(p,[(tri[0][0]+tri[1][0]+tri[2][0])/3,(tri[0][1]+tri[1][1]+tri[2][1])/3],0.45);});s.push(poly(ti));
  for(var k=0;k<8;k++){var t=k/8;var q=lerp(tri[0],tri[2],t);s.push([[q[0],q[1]],[q[0],q[1]-(k%2?4:7)]]);}
  return onT(s,R,ty,sol);});

S('Cassette tape',['Side A, Rewound','Mixtape for Someone','Pencil in the Hub','Ninety Minutes','Tape Unspooling'],function(R){
  var s=[],sol=[],ty=RR(R,164,170),cx=RR(R,130,150),cy=ty-RR(R,62,68),w=RR(R,84,88),h=w*0.62,fx=sgn(R);
  var shell=rrect(cx-w,cy-h,cx+w,cy+h,6);SOL(s,sol,shell);s.push(rrect(cx-w+6,cy-h+6,cx+w-6,cy+h*0.5,4).concat([[cx+w-10,cy-h+6]]));
  var lab=RP(cx-w+14,cy-h+12,cx+w-14,cy+h*0.36);s.push(poly(lab));for(var y=cy-h+18;y<cy-h+34;y+=6)s.push([[cx-w+20,y],[cx+w-20,y]]);
  var win=rrect(cx-46,cy-6,cx+46,cy+16,10);s.push(poly(win));
  [-30,30].forEach(function(d,i){var hc=[cx+d,cy+5];var rr=i?RR(R,8,10):RR(R,14,15);s.push(circle(hc[0],hc[1],rr));H(s,EP(hc[0],hc[1],rr,rr),1.2,30);s.push(circle(hc[0],hc[1],6));
    for(var k=0;k<6;k++){var a=k*PI/3;s.push([[hc[0]+3*Math.cos(a),hc[1]+3*Math.sin(a)],[hc[0]+6*Math.cos(a),hc[1]+6*Math.sin(a)]]);}});
  var bt=[[cx-w*0.6,cy+h],[cx-w*0.5,cy+h*0.62],[cx+w*0.5,cy+h*0.62],[cx+w*0.6,cy+h]];s.push(bt);[[-0.4],[0.4]].forEach(function(p){s.push(circle(cx+p[0]*w,cy+h*0.8,3));});
  [[-w+6,-h+6],[w-6,-h+6],[-w+6,h-6],[w-6,h-6],[0,h-6]].forEach(function(p){s.push(circle(cx+p[0],cy+p[1],2.2));});
  var t0=[cx+w*0.3,cy+h];var loop=[t0,[t0[0]+fx*20,cy+h+14],[t0[0]+fx*60,cy+h+10],[t0[0]+fx*80,cy+h-20],[t0[0]+fx*60,cy+h-50],[t0[0]+fx*36,cy+h-30],[t0[0]+fx*50,ty-4],[t0[0]+fx*90,ty-6]];
  var lp=curve(loop.map(function(p){return [Math.max(6,Math.min(294,p[0])),Math.min(ty-2,p[1])];}),6);s.push(lp);s.push(lp.map(function(p){return [p[0]+1.4,p[1]+1.4];}));
  var pc=[cx-30,cy+5],pa=[cx-30-fx*0,cy-h-30];var pcl=tube([[pc[0]-30,pc[1]+60],[pc[0]+8,pc[1]-50]],function(){return 3;});
  var cs=RP(cx-w-RR(R,40,50),cy-h+10,cx-w-6,cy+h+10);
  return onT(s,R,ty,sol);});

S('Headphones',['Volume at Eleven','Between Songs','Studio Cans','Padded and Worn','Cable to the Desk'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,130,160),fx=sgn(R),cy=ty-RR(R,28,34),sp=RR(R,62,68);
  var band=tube(arc(cx,cy-10,sp,RR(R,96,104),PI*1.02,TAU-0.02),function(u){return 5;});SOL(s,sol,band.P);var pad=tube(arc(cx,cy-10,sp-6,RR(R,90,96),PI*1.2,TAU-0.2),function(){return 3;});SOL(s,sol,pad.P);clipIn(s,[zz(cx-70,cx+70,cy-120,cy,3)],pad.P);
  [-1,1].forEach(function(d){var x=cx+d*sp,yk=cy-10;var yoke=[[x-d*0,yk-30],[x+d*6,yk-26],[x+d*6,yk+6]];s.push(yoke);var cup=rotateAbout(EP(x+d*4,yk+6,14,26),x+d*4,yk+6,d*0.15);SOL(s,sol,cup);
    var cus=rotateAbout(EP(x-d*6,yk+6,10,24),x-d*6,yk+6,d*0.15);SOL(s,sol,cus);clipIn(s,[scallopRows(x-30,x+30,yk-30,yk+40,5,3)],cus);H(s,rotateAbout(EP(x+d*8,yk+6,8,20),x+d*8,yk+6,d*0.15),1.4,0);});
  var c0=[cx+sp+12,cy+16];var cab=curve([c0,[c0[0]+10,ty-6],[cx+40,ty-4],[cx-20,ty-10],[cx-60,ty-4],[cx-90,ty-8]].map(function(p){return [Math.max(6,Math.min(294,p[0])),p[1]];}),6);s.push(cab);
  var pe=cab[cab.length-1];var plug=RP(pe[0]-14,pe[1]-3,pe[0],pe[1]+3);FS(s,sol,plug,1,90);s.push([[pe[0]-14,pe[1]],[pe[0]-22,pe[1]]]);
  var px=cx-fx*RR(R,110,120);var amp=RP(Math.min(px,px+fx*50)+0,ty-60,Math.max(px,px+fx*50),ty-2).map(function(p){return [Math.max(6,Math.min(294,p[0])),p[1]];});FS(s,sol,amp);clipIn(s,hatch(amp,2.2,45),amp);clipIn(s,hatch(amp,2.2,-45),amp);
  return onT(s,R,ty,sol);});

S('Surfboards on a rack',['Waiting for the Swell','Boards in a Row','Wax and Fins','After the Dawn Session','Longboard Corner'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),n=RI(R,4,5),x0=RR(R,70,90),gap=RR(R,26,30);
  var rack=RP(x0-20,gy-34,x0+(n-1)*gap+20,gy-28);FS(s,sol,rack,1.4,0);s.push([[x0-16,gy-28],[x0-16,gy]]);s.push([[x0+(n-1)*gap+16,gy-28],[x0+(n-1)*gap+16,gy]]);
  for(var i=0;i<n;i++){var x=x0+i*gap,h=RR(R,120,150),w=RR(R,10,13),lean=RR(R,-0.08,0.08);var b=blob([[x,gy-h],[x+w*0.8,gy-h*0.8],[x+w,gy-h*0.4],[x+w*0.8,gy-8],[x,gy-2],[x-w*0.8,gy-8],[x-w,gy-h*0.4],[x-w*0.8,gy-h*0.8]],5);b=rotateAbout(b,x,gy,lean);SOL(s,sol,b);
    s.push(rotateAbout([[x,gy-h+6],[x,gy-8]],x,gy,lean));var k=i%3;if(k===0)clipIn(s,hatch(RP(x-w,gy-h*0.6,x+w,gy-h*0.45),1.4,0),b);else if(k===1)clipIn(s,hatch(RP(x,gy-h,x+w,gy),RR(R,2,2.4),80),b);else clipIn(s,[zz(x-w,x+w,gy-h*0.7,gy-h*0.3,4)],b);}
  var px=x0+(n-1)*gap+RR(R,50,70);if(px<280){s.push(curve([[px,gy],[px+4,gy-60],[px+10,gy-110]],6));for(var f=0;f<6;f++){var a=-PI/2+(f-2.5)*0.5;s.push(quad([px+10,gy-110],[px+10+Math.cos(a)*20,gy-120+Math.sin(a)*10],[px+10+Math.cos(a)*36,gy-104+Math.sin(a)*14],8));}}
  bg.push([[4,gy],[296,gy]]);for(var y=gy+6,d=1;y<196;y+=RR(R,5,7),d=-d){var w2=wave(4,296,y,1.2,RR(R,16,28),R()*6);if(d<0)w2.reverse();bg.push(w2);}
  var sea=gy-RR(R,46,56);bg.push([[4,sea],[296,sea]]);A(bg,[waterS(R,4,296,sea+4,gy-6,RR(R,4.6,5.4),1.2)]);
  return fin(s,R,bg,sol,sea-2);});

S('Binoculars',['Birding at First Light','On the Map Table','Focus Wheel','Looking Far','Strap and Lenses'],function(R){
  var s=[],sol=[],ty=RR(R,164,170),cx=RR(R,140,160),cy=ty-RR(R,44,50),fx=sgn(R);
  [-1,1].forEach(function(d){var x=cx+d*30;var bar=[[x-20,cy-34],[x+20,cy-34],[x+22,cy+26],[x-22,cy+26]];SOL(s,sol,bar);clipIn(s,[zz(x-22,x+22,cy-28,cy+14,2.4)],bar);
    var obj=EP(x,cy+26,22,8);SOL(s,sol,obj);s.push(poly(EP(x,cy+26,16,5.6)));H(s,EP(x,cy+26,16,5.6),1.4,fx*30);
    var ep=RP(x-12,cy-50,x+12,cy-34);FS(s,sol,ep,1.6,90);s.push(poly(EP(x,cy-50,12,4)));});
  var br=RP(cx-12,cy-30,cx+12,cy-10);FS(s,sol,br);var wh=RP(cx-6,cy-40,cx+6,cy-30);SOL(s,sol,wh);clipIn(s,[zz(cx-6,cx+6,cy-40,cy-30,1.4)],wh);
  var st=curve([[cx-52,cy-24],[cx-80,cy+10],[cx-60,ty-4],[cx,ty-2],[cx+70,ty-6],[cx+52,cy-24]].map(function(p){return [Math.max(6,Math.min(294,p[0])),p[1]];}),6);s.push(st);s.push(st.map(function(p){return [p[0],p[1]+2];}));
  var mp=[[10,ty-2],[30,ty-30],[280,ty-30],[290,ty-2]];var cont=[];for(var k=0;k<5;k++)cont.push(curve([[10,ty-6-k*5],[90,ty-10-k*5+RR(R,-3,3)],[180,ty-4-k*5],[290,ty-8-k*5]],6));
  clipIn(s,cont,mp,sol.slice());s.push(mp);
  return onT(s,R,ty-2,sol);});

// ---- batch 17 Daily Super Sketch: Marina from above (type 3, a view from above) ----
// background strokes cut around holes, with a bounding-box precheck and tiny leftover bits dropped
function behindF(s,bg,holes,minLen){var bb=holes.map(function(P){var a=[1e9,1e9,-1e9,-1e9];P.forEach(function(p){a[0]=Math.min(a[0],p[0]);a[1]=Math.min(a[1],p[1]);a[2]=Math.max(a[2],p[0]);a[3]=Math.max(a[3],p[1]);});return a;});
  bg.forEach(function(st){var d=[st[0]];for(var i=1;i<st.length;i++){var a=d[d.length-1],b=st[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(var k=1;k<=n;k++)d.push(lerp(a,b,k/n));}
    var run=[];function flush(){if(run.length>1){var L=0;for(var j=1;j<run.length;j++)L+=Math.abs(run[j][0]-run[j-1][0])+Math.abs(run[j][1]-run[j-1][1]);if(L>=(minLen||0))s.push(run);}run=[];}
    d.forEach(function(p){var inside=false;for(var h=0;h<holes.length;h++){var q=bb[h];if(p[0]<q[0]||p[0]>q[2]||p[1]<q[1]||p[1]>q[3])continue;if(pip(p,holes[h])){inside=true;break;}}if(inside)flush();else run.push(p);});flush();});return s;}
function topBoat(s,sol,R,x,y,L,W,dir,kind){var bx=x+dir*L,b0=x+dir*L*0.62,hw=W/2;
  var P=[[x,y-hw*0.85],[x+dir*1.5,y-hw]].concat(quad([b0,y-hw],[x+dir*L*0.92,y-hw*0.85],[bx,y],10)).concat(quad([bx,y],[x+dir*L*0.92,y+hw*0.85],[b0,y+hw],10).slice(1)).concat([[x+dir*1.5,y+hw],[x,y+hw*0.85]]);
  SOL(s,sol,P);var inner=P.map(function(p){return [x+dir*L*0.5+(p[0]-x-dir*L*0.5)*0.86,y+(p[1]-y)*0.78];});s.push(inner);
  function X(t){return x+dir*L*t;}
  if(kind==='sail'){var cab=rrect(Math.min(X(0.3),X(0.6)),y-hw*0.45,Math.max(X(0.3),X(0.6)),y+hw*0.45,2.5);s.push(cab);H(s,RP(Math.min(X(0.3),X(0.6)),y,Math.max(X(0.3),X(0.6)),y+hw*0.45),1.3,90);
    var ck=RP(Math.min(X(0.06),X(0.27)),y-hw*0.4,Math.max(X(0.06),X(0.27)),y+hw*0.4);s.push(ck);
    s.push([[X(0.18),y],[X(0.98),y]]);s.push([[X(0.62),y-hw*0.8],[X(0.62),y+hw*0.8]]);
    var sb=lens([X(0.6),y],[X(0.2),y],hw*0.28);s.push(sb.slice(0,-2));}
  else if(kind==='motor'){var cab2=rrect(Math.min(X(0.3),X(0.72)),y-hw*0.55,Math.max(X(0.3),X(0.72)),y+hw*0.55,3);s.push(cab2);
    s.push(quad([X(0.62),y-hw*0.55],[X(0.7),y],[X(0.62),y+hw*0.55],8));H(s,RP(Math.min(X(0.36),X(0.58)),y-hw*0.55,Math.max(X(0.36),X(0.58)),y+hw*0.55),1.4,0);
    var pk=[];for(var t=0.04,d=1;t<0.3;t+=0.035,d=-d)pk.push(d>0?[X(t),y-hw*0.6]:[X(t),y+hw*0.6]);s.push(pk);}
  else{s.push([[X(0.12),y],[X(0.3),y]]);var sw=RP(Math.min(X(0.4),X(0.5)),y-hw*0.6,Math.max(X(0.4),X(0.5)),y+hw*0.6);FS(s,sol,sw,1,90);var bw=[];for(var t2=0.55;t2<0.85;t2+=0.06)bw.push([[X(t2),y-hw*0.5],[X(t2),y+hw*0.5]]);s.push(serp(bw));}
  return P;}
MASTER={name:'Marina from above',titles:['Berths at High Noon','Masts Seen from the Gulls','Fingers of the Pontoon','Out Through the Fairway','Harbour Plan, Drawn Live'],build:function(R){
  var s=[],sol=[],qy=RR(R,30,34),by=RR(R,178,182),fl=RR(R,7,7.6);
  // quay along the top: office roof, trees, cars, bollards, paving
  var ox0=RR(R,16,40),ox1=ox0+RR(R,52,60),off=RP(ox0,6,ox1,qy-5);SOL(s,sol,off);var rm=(ox0+ox1)/2;s.push([[ox0,6],[ox0+10,(6+qy-5)/2],[ox1-10,(6+qy-5)/2],[ox1,6]]);s.push([[ox0,qy-5],[ox0+10,(6+qy-5)/2]]);s.push([[ox1,qy-5],[ox1-10,(6+qy-5)/2]]);
  H(s,[[ox0,qy-5],[ox0+10,(6+qy-5)/2],[ox1-10,(6+qy-5)/2],[ox1,qy-5]],1.6,90);
  var tx=[ox1+RR(R,14,20),RR(R,236,250)];tx.forEach(function(x){var c=scallop(x,(4+qy)/2,11,10,8,0.14);c.pop();SOL(s,sol,c);H(s,c,1.8,45);});
  for(var c=0;c<RI(R,3,4);c++){var cx=tx[0]+22+c*RR(R,24,28);if(cx+18>tx[1]-14)break;var car=rrect(cx,9,cx+12,qy-9,3);SOL(s,sol,car);H(s,RP(cx+1,14,cx+11,qy-14),1.4,0);}
  s.push([[4,qy],[296,qy]]);s.push([[4,qy-2.5],[296,qy-2.5]]);
  behindF(s,[brickS(4,4,296,qy-3,10,5)],sol.slice(),3);
  // two main pontoons with fingers and boats
  var mains=[RR(R,84,94),RR(R,198,210)],gap=RR(R,25,27),y0=qy+8,boats=[];
  mains.forEach(function(mx,mi){var mp=RP(mx-3,qy,mx+3,by-RR(R,8,14));FS(s,sol,mp);clipIn(s,[zz(mx-3,mx+3,qy,by,2.6).map(function(p){return [p[0],p[1]];})].map(function(z){var o=[],d=1;for(var y=qy+2;y<mp[2][1];y+=1.6,d=-d)o.push(d>0?[mx-3,y]:[mx+3,y]);return o;}),mp);
    for(var y=y0;y<mp[2][1]-4;y+=gap){[-1,1].forEach(function(d){if(mi===1&&d>0&&y>by-60)return;var fp=RP(Math.min(mx+d*3,mx+d*42),y-1.6,Math.max(mx+d*3,mx+d*42),y+1.6);sol.push(fp);s.push([[mx+d*3,y-1.6],[mx+d*42,y-1.6],[mx+d*42,y+1.6],[mx+d*3,y+1.6]]);});
      if(y+gap<mp[2][1]-2)[-1,1].forEach(function(d){if(R()<0.3)return;var kind=pick(R,['sail','sail','motor','dinghy']);var L=kind==='dinghy'?RR(R,22,26):RR(R,34,40),W=kind==='dinghy'?RR(R,9,10):RR(R,13,15),yy=y+gap/2;
        boats.push(topBoat(s,sol,R,mx+d*(3+RR(R,1,3)),yy,L,W,d,kind));var bow=[mx+d*(3+L),yy];s.push([[mx+d*4,yy-W*0.35],[mx+d*6,y+1.6]]);});}});
  // a boat heading out through the fairway with its wake
  var fx0=(mains[0]+mains[1])/2+RR(R,-4,4),fy0=RR(R,96,116),ts=[],tsol=[];topBoat(ts,tsol,R,fx0,fy0,RR(R,32,36),12,1,'motor');
  ts.forEach(function(st){s.push(rotateAbout(st,fx0,fy0,PI/2));});tsol.forEach(function(P){sol.push(rotateAbout(P,fx0,fy0,PI/2));});
  // breakwater of rocks along the bottom with a light at the end
  var gp=[fx0-16,fx0+16],bands=[[4,gp[0]],[gp[1],296]];bands.forEach(function(b){var top=bumps(b[0],b[1],by,RR(R,5,7),RR(R,9,12));var band=[[b[0],196]].concat(top).concat([[b[1],196]]);s.push(band);sol.push(band);
    H(s,band,RR(R,2.8,3.4),90);});
  var lt=[RR(R,262,276),by+2],lh=EP(lt[0],lt[1],7,7);FS(s,sol,lh,1.2,0);s.push(circle(lt[0],lt[1],3));
  // water: ripple rows everywhere that is not pontoon, boat, quay or rock, plus wakes
  var wk=[];var sx=fx0,sy=fy0;for(var k=1;k<4;k++){wk.push(quad([sx,sy+1],[sx+k*3,sy-k*6],[sx+k*8,sy-k*12],6));wk.push(quad([sx,sy+1],[sx-k*3,sy-k*6],[sx-k*8,sy-k*12],6));}
  behindF(s,wk,sol.slice(),4);
  behindF(s,[waterS(R,4,296,qy+5,194,fl,1)],sol.slice(),22);
  return s;}};

NOTES="Batch 17 (Nov 27). Review of Nov 25-26 plays: Tide pools on a rocky shore (Super Sketch, type 4) held its 20 minutes - pools, anemones and starfish read, though the rock bands got busy. Strong: gorilla, jet airliner, suspension footbridge, station wagon, electric guitar, steam crane, bottle kilns, tipis, cumulus over farmland, spoonbill. Weak: highchair and greyhound muddled; emu and avocet thin; chalk cliffs a grid; scorpion unclear; ice resurfacer and pontoon boat buried in background lines; paper airplane too small. Full-frame stripe backgrounds still overpower small subjects. Lessons kept: one line, keep extras touching; clip backgrounds with behind()/clipIn(); animals need a bold silhouette, separate leg tubes and one shaded side; draw small objects big; planner time grows with stroke count and closed shapes, so draw small details as open strokes; skyFill is blocked by any line spanning the frame (branch, rope to the ground) - use rows() behind instead. Daily Super Sketch: Marina from above, a view from above (type 3); previous two were Potter's studio (type 1) and Tide pools on a rocky shore (type 4).";

return {number:17,startedOn:"2026-11-27",notes:NOTES,master:MASTER||undefined,subjects:SUBJ};
})();
