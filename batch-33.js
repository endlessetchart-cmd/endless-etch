// Endless Etch — batch 33. 48 subjects for 2026-12-13 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

var NOTES33="Batch 33 (Dec 13). Review of Dec 11-12 plays: strongest were beam engine, customs house on a quay, wooden train set, snow squall over a farm, advent calendar house, wine rack in a cellar, coal scuttle, slide rule set, bank vault door, tramp steamer. Weak: wolverine, ocelot, wisent and klipspringer (stiff side-on Q4 bodies again), horse-drawn sleigh (tiny horse), fumaroles (steam read as blobs), witch hazel and mistletoe (tangles), ice axe and crampons, crevasse with figures. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); fill the frame; avoid side-on walking quadrupeds (draw sitting, swimming, close-up or none); join many small marks into one stroke; spirals not hatched rings; never hatch with gap 0 (it hangs); skyFill floods from the top edge, so if anything touches the top use rows() behind instead; never name a local var after a helper (comb, rows). Daily Super Sketch: Walled kitchen garden from above, a plan view looking straight down (type 3); previous two were Fallen beech over a brook (type 4) and Ship's galley (type 1).";
SUBJ.length=0;MASTER=null;

// ---- batch 33 chunk A: sea life, birds, animals, fungi ----
S('Leafy seadragon',['Drifting as Weed','Leaf Among Leaves','Kelp Light, Slow Fins','Amber Camouflage','Southern Weed Bed'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-12,12),cy=RR(R,74,84),bedY=RR(R,170,178);
  var hd=[cx+f*RR(R,72,80),cy-RR(R,22,28)];
  var sn=tube([[hd[0]+f*4,hd[1]],[hd[0]+f*18,hd[1]+2],[hd[0]+f*32,hd[1]+5]],function(u){return 3.4-u*1.5;});LY(s,sol,sn.P,0);
  var head=blob([[hd[0]-f*12,hd[1]-6],[hd[0]-f*2,hd[1]-9],[hd[0]+f*7,hd[1]-3],[hd[0]+f*5,hd[1]+5],[hd[0]-f*10,hd[1]+8]],5);
  eye(s,hd[0]-f*2,hd[1]-2,2.4);LY(s,sol,head,1.4,f*60);
  var sp=curve([[hd[0]-f*10,hd[1]+3],[cx+f*42,cy-8],[cx+f*12,cy+8],[cx-f*26,cy+6],[cx-f*56,cy+20],[cx-f*66,cy+46],[cx-f*54,cy+60],[cx-f*42,cy+52]],8);
  var bd=tube(sp,function(u){return u<0.12?7+u*15:Math.max(1.3,10.5*(1-u)+0.6);});
  DL(s,sol,bd.P,bands(bd,5),0);
  [0.06,0.17,0.28,0.4,0.52,0.64,0.76,0.88].forEach(function(t){var i=Math.round(t*(sp.length-1)),i2=Math.min(sp.length-1,i+2),dx=sp[i2][0]-sp[i][0],dy=sp[i2][1]-sp[i][1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
    [-1,1].forEach(function(sd){if(t>0.8&&sd>0&&R()<0.5)return;var b=sd>0?bd.L[i]:bd.R[i],ln=RR(R,8,16)*(1-t*0.4),e=[b[0]+nx*sd*ln+RR(R,-4,4),b[1]+ny*sd*ln+RR(R,-3,3)];
      LS(s,sol,[b,lerp(b,e,0.5),e]);var base=Math.atan2(ny*sd,nx*sd);
      for(var k=0,n=RI(R,2,3);k<n;k++){var an=base+(k-(n-1)/2)*RR(R,0.6,0.9),L=RR(R,10,17)*(1-t*0.3);lf(s,sol,e,[e[0]+Math.cos(an)*L,e[1]+Math.sin(an)*L],RR(R,2.6,4),R()<0.45?1.5:0,RR(R,-60,60));}});});
  for(var i=0,n=RI(R,7,10);i<n;i++){var x=4+(i+RR(R,0.1,0.9))*292/n,h=RR(R,70,130),bl=tube(curve([[x,bedY+4],[x+RR(R,-10,10),bedY-h*0.5],[x+RR(R,-26,26),bedY-h]],6),function(u){return 2.4*(1-u*0.7);});LY(s,sol,bl.P,0);}
  for(var j=0;j<RI(R,4,6);j++){var rx=RR(R,10,290),rr=RR(R,6,12);LY(s,sol,blob([[rx-rr,bedY+6],[rx-rr*0.6,bedY-rr*0.5],[rx+rr*0.5,bedY-rr*0.6],[rx+rr,bedY+6]],3),1.6,40);}
  return underwater(s,R,sol,bedY);});

S('Pike in the weeds',['Waiting in the Shallows','Duckbill Ambush','Green Shadow','Still as a Stick','The Old Mill Pool'],function(R){
  var s=[],sol=[],f=sgn(R),cy=RR(R,92,104),bedY=RR(R,174,180),L=RR(R,170,190),nx=150+f*L*0.5,tx=150-f*L*0.5+RR(R,-6,6);
  var F=fishP([nx,cy+RR(R,-4,4)],[tx,cy-2],RR(R,24,28),0.55),ux=-f,uy=0;
  var o=sol.slice(),det=[];
  // jaw line, gill cover, eye, spots as short zigzag rows
  det.push(quad([nx-f*2,cy+3],[nx-f*18,cy+8],[nx-f*30,cy+2],8));det.push(arc(nx-f*40,cy,8,14,f>0?-0.9:PI-0.6,f>0?1.3:PI+0.9));
  for(var r=0;r<3;r++){var yy=cy-10+r*9,row=[];for(var x=nx-f*52;f>0?x>tx+12:x<tx-12;x-=f*7){row.push([x,yy+RR(R,-2,2)],[x-f*2.5,yy+3],[x-f*5,yy+RR(R,-2,2)]);}det.push(row);}
  behind(s,det,o);eye(s,nx-f*22,cy-5,3);
  LY(s,sol,F.P,0);clipIn(s,[zz(Math.min(nx,tx),Math.max(nx,tx),cy+8,cy+30,2.2)],F.P,o);
  var tr=[tx,cy-2],T=tailF(tr,ux,uy,RR(R,24,28));DL(s,sol,T,[rays(T,tr,6)],0);
  var dor=[[tx+f*20,cy-14],[tx+f*12,cy-28],[tx+f*2,cy-24],[tx+f*4,cy-9]],an=[[tx+f*22,cy+10],[tx+f*14,cy+24],[tx+f*4,cy+20],[tx+f*5,cy+8]];
  DL(s,sol,dor,[rays(dor,[tx+f*12,cy-10],5)],0);DL(s,sol,an,[rays(an,[tx+f*14,cy+10],5)],0);
  var pec=[[nx-f*46,cy+6],[nx-f*64,cy+20],[nx-f*54,cy+10]];LY(s,sol,pec,1.4,f*50);var pel=[[nx-f*90,cy+14],[nx-f*104,cy+26],[nx-f*96,cy+14]];LY(s,sol,pel,1.4,f*50);
  for(var j=0;j<RI(R,5,7);j++){var rx=RR(R,10,290),rr=RR(R,6,12);LY(s,sol,blob([[rx-rr,bedY+6],[rx-rr*0.6,bedY-rr*0.5],[rx+rr*0.5,bedY-rr*0.6],[rx+rr,bedY+6]],3),1.6,40);}
  for(var i=0,n=RI(R,12,15);i<n;i++){var x=4+(i+RR(R,0.1,0.9))*292/n,h=RR(R,90,160),st=curve([[x,bedY],[x+RR(R,-8,8),bedY-h*0.5],[x+RR(R,-14,14),bedY-h]],6);
    var p=[st[0]];for(var k=1;k<st.length;k++){p.push(st[k]);if(k%3===0){var d=k%6?1:-1;A(p,lens(st[k],[st[k][0]+d*RR(R,7,11),st[k][1]-RR(R,5,8)],2.2));p.push(st[k]);}}LS(s,sol,p);}
  return underwater(s,R,sol,bedY);});

S('Koi carp in a pond',['Three Lanterns Below','Looking Down at Koi','Gold Under the Pads','Feeding Time','Slow Circles'],function(R){
  var s=[],sol=[],f=sgn(R);
  var pond=blob([[RR(R,30,44),RR(R,30,44)],[150,RR(R,20,30)],[RR(R,256,270),RR(R,30,44)],[RR(R,276,286),100],[RR(R,256,270),RR(R,160,172)],[150,RR(R,176,184)],[RR(R,30,44),RR(R,160,172)],[RR(R,14,24),100]],8);
  var koi=[];for(var k=0;k<3;k++){var c=[150+(k-1)*RR(R,60,72)+RR(R,-8,8),100+RR(R,-34,34)*(k===1?0.3:1)],a=RR(R,0,TAU),bend=RR(R,0.3,0.7)*sgn(R),L=RR(R,52,64);
    var pts=[];for(var i=0;i<=6;i++){var t=i/6,aa=a+bend*(t-0.5)*2;pts.push([c[0]+Math.cos(a)*L*(t-0.5)+Math.cos(a+PI/2)*Math.sin(t*PI)*bend*10,c[1]+Math.sin(a)*L*(t-0.5)+Math.sin(a+PI/2)*Math.sin(t*PI)*bend*10]);}
    var sp=curve(pts,6),T=tube(sp,function(u){return u<0.18?5+u*40:12*Math.pow(1-u,0.9)+1;});koi.push({sp:sp,T:T});}
  koi.forEach(function(K){var sp=K.sp,T=K.T,h=sp[0],h2=sp[2],ux=h[0]-h2[0],uy=h[1]-h2[1],l=Math.hypot(ux,uy)||1;ux/=l;uy/=l;
    var o=sol.slice();eye(s,T.L[3][0]-ux*1,T.L[3][1]-uy*1,1.6);eye(s,T.R[3][0]-ux*1,T.R[3][1]-uy*1,1.6);
    var pa=[];for(var q=0;q<RI(R,2,3);q++){var i=RI(R,6,Math.floor(sp.length*0.7)),c=sp[i],w=RR(R,5,9);pa.push(blob([[c[0]-w,c[1]-w*0.6],[c[0]+w*0.4,c[1]-w],[c[0]+w,c[1]+w*0.3],[c[0]-w*0.2,c[1]+w]],3));}
    LY(s,sol,T.P,0);pa.forEach(function(P){clipIn(s,hatch(P,1.4,RR(R,0,180)),T.P,o);});
    var e=sp[sp.length-1],e2=sp[sp.length-4],tx=e[0]-e2[0],ty=e[1]-e2[1],tl=Math.hypot(tx,ty)||1;var TF=tailF(e,tx/tl,ty/tl,16);DL(s,sol,TF,[rays(TF,e,5)],0);
    var m=sp[Math.floor(sp.length*0.25)];[[-1],[1]].forEach(function(q){var nx=-uy*q[0],ny=ux*q[0],b=[m[0]+nx*8,m[1]+ny*8];lf(s,sol,b,[b[0]+nx*12-ux*6,b[1]+ny*12-uy*6],3.5,0);});});
  for(var p=0;p<RI(R,3,5);p++){var c=[RR(R,50,250),RR(R,45,155)],r=RR(R,13,20),a0=RR(R,0,TAU),P=arc(c[0],c[1],r,r*0.9,a0+0.35,a0+TAU-0.05).concat([c]);P.push(P[0]);
    var vv=[c];for(var v=0;v<5;v++){var av=a0+0.6+v*1.1;vv.push([c[0]+Math.cos(av)*r*0.85,c[1]+Math.sin(av)*r*0.75],c);}DL(s,sol,P,[vv],0);}
  var st=[];for(var i=0;i<pond.length;i+=Math.max(6,Math.floor(pond.length/26))){var q=pond[i],r2=RR(R,7,11);st.push(blob([[q[0]-r2,q[1]],[q[0],q[1]-r2*0.8],[q[0]+r2,q[1]],[q[0],q[1]+r2*0.8]],3));}
  st.forEach(function(P){LY(s,sol,P,R()<0.4?1.8:0,RR(R,20,70));});
  clipIn(s,[waterS(R,4,296,6,196,RR(R,5,6),1)],pond,sol.slice());
  var gr=[];gr.push(rows(4,296,6,196,RR(R,4.5,5.5)));behind(s,gr,sol.concat([pond]));return s;});

S('Catfish on the riverbed',['Whiskers in the Silt','Bottom Feeder, Big River','Under the Snag','Moonless Hunter','Slow Muddy Water'],function(R){
  var s=[],sol=[],f=sgn(R),bedY=RR(R,150,156),cy=bedY-RR(R,14,18),nx=150+f*RR(R,84,94),tx=150-f*RR(R,70,80);
  var F=fishP([nx,cy+4],[tx,cy-4],RR(R,22,25),0.75),ux=-f;
  var bar=[];[[-6,1],[-2,1.2],[3,0.9],[6,0.7]].forEach(function(b,i){var p0=[nx-f*4,cy+b[0]],e=[nx+f*RR(R,20,36)*b[1],cy+b[0]+RR(R,8,26)*(i%2?1:-0.6)];bar.push(curve([p0,[lerp(p0,e,0.5)[0],lerp(p0,e,0.5)[1]-6],e],6));});
  bar.forEach(function(b){LS(s,sol,b);});
  var o=sol.slice();eye(s,nx-f*14,cy-4,2.4);
  var det=[quad([nx,cy+6],[nx-f*14,cy+12],[nx-f*26,cy+8],8),arc(nx-f*34,cy+2,8,14,f>0?-1:PI-0.6,f>0?1.2:PI+1)];
  behind(s,det,o);LY(s,sol,F.P,0);clipIn(s,hatch(blob([[nx-f*40,cy-24],[tx,cy-24],[tx,cy-6],[nx-f*40,cy-6]],3),2.2,f*20),F.P,o);
  var tr=[tx,cy-4],T=[[tr[0],tr[1]-6],[tr[0]-f*22,tr[1]-14],[tr[0]-f*18,tr[1]],[tr[0]-f*22,tr[1]+14],[tr[0],tr[1]+6]];DL(s,sol,T,[rays(T,tr,6)],0);
  var dor=[[nx-f*58,cy-16],[nx-f*64,cy-34],[nx-f*76,cy-16]];LY(s,sol,dor,1.4,f*80);var adi=arc(tx+f*28,cy-12,10,6,PI,TAU);LY(s,sol,adi.concat([adi[0]]),0);
  var an=[[tx+f*50,cy+12],[tx+f*46,cy+20],[tx+f*6,cy+16],[tx+f*6,cy+6]];DL(s,sol,an,[rays(an,[tx+f*30,cy+10],7)],0);
  var pec=[[nx-f*34,cy+10],[nx-f*52,cy+22],[nx-f*40,cy+10]];LY(s,sol,pec,1.4,f*40);
  for(var j=0;j<RI(R,6,9);j++){var x=RR(R,8,292),y=RR(R,bedY+6,190),r=RR(R,5,11);LY(s,sol,blob([[x-r,y+r*0.4],[x-r*0.4,y-r*0.6],[x+r*0.6,y-r*0.5],[x+r,y+r*0.3]],3),R()<0.5?1.6:0,RR(R,20,70));}
  var sn=[[f>0?4:296,RR(R,30,50)],[150-f*RR(R,30,60),RR(R,80,100)],[150-f*RR(R,0,20),bedY+2]];var SN=tube(curve(sn,6),function(u){return 8-u*4;});LY(s,sol,SN.P,2.4,f*-60);
  return underwater(s,R,sol,bedY);});

S('Mandarin duck',['Orange Sails Up','Painted Drake','Under the Overhang','Pair for Life','Teal Crest, Cold Pond'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,128,136),cx=150+RR(R,-20,20);
  var hc=[cx+f*36,wy-56],hr=13;
  var bill=[[hc[0]+f*9,hc[1]+1],[hc[0]+f*24,hc[1]+5],[hc[0]+f*10,hc[1]+7]];LY(s,sol,bill,1.2,0);
  var o=sol.slice();eye(s,hc[0]+f*3,hc[1]-1,2);behind(s,[arc(hc[0]-f*2,hc[1]-2,10,5,f>0?PI*0.85:-0.4,f>0?PI*1.9:0.7)],o);
  var head=blob([[hc[0]-f*hr,hc[1]-2],[hc[0]-f*4,hc[1]-hr],[hc[0]+f*8,hc[1]-hr*0.8],[hc[0]+f*12,hc[1]+4],[hc[0]+f*4,hc[1]+hr*0.9],[hc[0]-f*8,hc[1]+hr]],5);LY(s,sol,head,0);
  var crest=[[hc[0]-f*2,hc[1]-hr+1],[hc[0]-f*30,hc[1]-4],[hc[0]-f*22,hc[1]+2],[hc[0]-f*28,hc[1]+10],[hc[0]-f*8,hc[1]+8]];LY(s,sol,crest,1.6,f*30);
  var ruff=[];for(var i=0;i<9;i++){ruff.push([hc[0]-f*(2+i*1.6),hc[1]+6+i*2.4],[hc[0]+f*(6-i*0.4),hc[1]+9+i*2.2]);}var RF=[[hc[0]-f*14,hc[1]+4],[hc[0]+f*8,hc[1]+6],[hc[0]+f*4,hc[1]+28],[hc[0]-f*10,hc[1]+30]];DL(s,sol,RF,[ruff],0);
  var sail=[[cx-f*2,wy-40],[cx-f*8,wy-66],[cx-f*20,wy-44]];DL(s,sol,sail,[[[cx-f*8,wy-66],[cx-f*10,wy-42],[cx-f*14,wy-56],[cx-f*13,wy-42]]],0);
  var body=blob([[cx+f*36,wy-30],[cx+f*14,wy-40],[cx-f*30,wy-38],[cx-f*58,wy-26],[cx-f*44,wy-4],[cx+f*6,wy+2],[cx+f*40,wy-8]],6);
  var br=blob([[cx+f*40,wy-30],[cx+f*26,wy-34],[cx+f*18,wy-4],[cx+f*40,wy-8]],4);var o2=sol.slice();
  var fl=[];for(var x=0;x<5;x++)fl.push([[cx-f*(-10+x*8),wy-30],[cx-f*(-14+x*8),wy-4]]);fl.push(quad([cx+f*16,wy-32],[cx-f*20,wy-44],[cx-f*56,wy-26],10));
  behind(s,fl,o2);clipIn(s,hatch(br,1.6,f*70),body,o2);LY(s,sol,body,0);
  var ref=[];for(var r=0;r<5;r++){var y=wy+6+r*5,w=60-r*9;ref.push(wave(cx-w,cx+w,y,1.2,9,r));}behind(s,ref,sol);
  var bg=[];for(var k=0;k<RI(R,12,18);k++){var x2=RR(R,6,294);if(Math.abs(x2-cx)<70&&R()<0.7)continue;bg.push(rush(x2,wy,RR(R,40,90),RR(R,-14,14)));}
  bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+5,195,RR(R,5.5,6.5),1.1)));
  var bank=[[4,wy-RR(R,20,30)]];for(var x3=4;x3<=296;x3+=12)bank.push([x3,wy-RR(R,18,30)]);bg.push(bank);H(bg,bank.concat([[296,wy],[4,wy]]),RR(R,3,3.6),f*35);
  return fin2(s,R,bg,sol,wy-32);});

S('Red grouse in the heather',['Go-Back, Go-Back','Purple Moor, Red Brow','Crouched in the Ling','August on the Fell','Feathered to the Toes'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,158),x=150+RR(R,-20,20),sz=RR(R,30,33),by=gy-sz*1.2,hc=[x+f*sz*0.95,by-sz*0.75];
  var crn=arc(hc[0]+f*1,hc[1]-sz*0.24,sz*0.22,sz*0.14,PI,TAU);LY(s,sol,crn.concat([crn[0]]),1,0);
  var body=birdS(s,sol,R,x,gy,sz,f,{bill:0.4,bl:0.3,wg:2});
  var o=sol.slice();var sp=[];for(var i=0;i<14;i++){var px=x+RR(R,-sz*1.3,sz*1.1),py=by+RR(R,-sz*0.6,sz*0.4);sp.push([px-2,py],[px,py-2],[px+2,py]);}clipIn(s,[sp],body,[]);
  var leg=[];for(var l=-1;l<=1;l+=2){var lx=x+f*sz*(0.15+l*0.25);leg.push(rect(lx-3,by+sz*0.4,lx+3,gy));}behind(s,leg,o);
  var hm=[];for(var m=0;m<RI(R,5,7);m++){var mx=4+m*296/5+RR(R,-10,10),mw=RR(R,26,40),mh=RR(R,12,22),P=scallop(mx,gy+RR(R,4,22),mw,mh,RI(R,8,12),0.14);P.pop();hm.push(P);}
  hm.forEach(function(P){LY(s,sol,P,RR(R,2,2.6),RR(R,40,70)*sgn(R));});
  var sp2=[];for(var k=0;k<RI(R,8,12);k++){var sx=RR(R,10,290),sb=gy+RR(R,0,8);sp2.push(comb(sx-6,sx+6,sb,RR(R,6,10),2.4));}behind(s,sp2,sol);
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+4,196,RR(R,4,5)));hills(bg,R,gy-2,RR(R,26,40),RR(R,3.2,3.8));hills(bg,R,gy-30,RR(R,14,22),0);
  return fin(s,R,bg,sol,gy-50);});

S('Katydid on a leaf',['Leaf Upon a Leaf','Summer Night Caller','Long Feelers','Green on Green','Hidden in Plain Sight'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-10,10),cy=RR(R,92,104),a=RR(R,-0.18,0.08)*f;
  function Pt(x,y){var c=Math.cos(a),sn=Math.sin(a);return [cx+(x*f)*c-y*sn,cy+(x*f)*sn+y*c];}
  function Q(arr){return arr.map(function(p){return Pt(p[0],p[1]);});}
  var hd=Pt(56,-10);
  [[-1,0.5],[-1,0.9]].forEach(function(q,i){var an=[hd,Pt(80+i*20,-60-i*10),Pt(130+i*14,-84+i*30),[i?(f>0?296:4):(f>0?286:14),RR(R,10,30)]];LS(s,sol,curve(an,8));});
  var o=sol.slice();eye(s,hd[0]+f*3,hd[1]-1,2.6);
  var head=blob(Q([[48,-18],[60,-20],[66,-8],[60,4],[50,2]]),4);LY(s,sol,head,0);
  var pr=blob(Q([[24,-20],[50,-22],[52,2],[24,4]]),4);LY(s,sol,pr,1.6,f*80);
  var wg=Q([[26,-18],[-10,-30],[-62,-32],[-88,-20],[-66,-6],[0,-4],[26,-2]]);wg=blob(wg,5);var wv=[];var w0=Pt(24,-10),w1=Pt(-82,-20);wv.push([w0,w1]);for(var i=1;i<7;i++){var m=lerp(w0,w1,i/7);wv.push([m,Pt(10-i*15,-30)],[m,Pt(10-i*15,-4)]);}
  DL(s,sol,wg,wv,0);var ab=blob(Q([[24,-4],[-30,-6],[-56,2],[-30,10],[20,8]]),4);LY(s,sol,ab,1.8,f*80);
  var hl=[Pt(-10,2),Pt(-40,-36),Pt(-86,-6),Pt(-96,22)];limb(s,sol,hl.slice(0,2),4,2.6,0);limb(s,sol,hl.slice(1),2,1.2,0);
  [[30,6,44,24,52,34],[42,4,62,22,72,30],[14,8,4,26,-4,34]].forEach(function(L){limb(s,sol,[Pt(L[0],L[1]),Pt(L[2],L[3]),Pt(L[4],L[5])],1.6,1,0);});
  var l0=[f>0?4:296,RR(R,150,175)],l1=[150+f*RR(R,110,130),RR(R,40,60)],L=lens(l0,l1,RR(R,42,50));
  var vv=[l0];for(var v=1;v<8;v++){var m2=lerp(l0,l1,v/8);vv.push(m2,[m2[0]+f*10,m2[1]-34],m2,[m2[0]+f*10,m2[1]+34],m2);}vv.push(l1);
  DL(s,sol,L,[vv],0);clipIn(s,hatch(L,RR(R,3,3.4),f*-30),L,sol.slice(0,-1));
  behind(s,[rows(4,296,6,196,RR(R,7,8))],sol);return s;});

S('Water vole by a stream',['Plop in the Ditch','Reed Supper','Bankside Burrow','Round Face, Small Ears','Quiet Riverbank'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,128,136),x=150+RR(R,-20,20),sz=RR(R,30,34);
  var stem=[[x+f*sz*0.9,gy-sz*0.2],[x+f*sz*1.3,gy-sz*1.6],[x+f*sz*1.6,gy-sz*3.2]];
  var hc=[x+f*sz*0.55,gy-sz*1.5];
  var paw=EP(x+f*sz*0.95,gy-sz*0.9,4,5);LY(s,sol,paw,0);
  LS(s,sol,curve(stem,6));A(s,[lens(stem[2],[stem[2][0]+f*6,stem[2][1]-14],2)]);
  var o=sol.slice();eye(s,hc[0]+f*6,hc[1]-4,2.4);var nose=EP(hc[0]+f*sz*0.55,hc[1]+2,2.4,2);LY(s,sol,nose,0.8,0);
  var wh=[];for(var w=0;w<3;w++)wh.push([[hc[0]+f*sz*0.5,hc[1]+3],[hc[0]+f*sz*1.1,hc[1]-6+w*6]]);behind(s,wh,o);
  var ear=EP(hc[0]-f*6,hc[1]-sz*0.42,4,5);
  var head=blob([[hc[0]-f*sz*0.35,hc[1]-sz*0.3],[hc[0]+f*sz*0.2,hc[1]-sz*0.42],[hc[0]+f*sz*0.6,hc[1]],[hc[0]+f*sz*0.3,hc[1]+sz*0.3],[hc[0]-f*sz*0.35,hc[1]+sz*0.3]],5);LY(s,sol,head,0);LY(s,sol,ear,1,0);
  var body=blob([[x+f*sz*0.6,gy-sz*1.1],[x+f*sz*0.1,gy-sz*1.6],[x-f*sz*0.8,gy-sz*1.1],[x-f*sz*1.0,gy-sz*0.2],[x+f*sz*0.6,gy]],6);
  var fur=[];for(var i=0;i<18;i++){var px=x+RR(R,-sz*0.9,sz*0.5),py=gy+RR(R,-sz*1.4,-sz*0.1);fur.push([px,py],[px-f*3,py+4]);}
  DL(s,sol,body,[],0);clipIn(s,[fur],body,o);clipIn(s,hatch(blob([[x-f*sz,gy-sz*1.4],[x-f*sz*0.2,gy-sz*1.6],[x-f*sz*0.1,gy],[x-f*sz,gy]],3),2,f*60),body,o);
  var tail=tube(curve([[x-f*sz*0.9,gy-2],[x-f*sz*1.4,gy+2],[x-f*sz*2,gy-2]],5),function(u){return 2.6-u*1.6;});LY(s,sol,tail.P,0);
  var bank=[[4,gy+RR(R,-4,4)]];for(var bx=20;bx<=296;bx+=16)bank.push([bx,gy+RR(R,-3,5)]);var BK=bank.concat([[296,gy+24],[4,gy+24]]);LY(s,sol,BK,0);behind(s,[tufts(4,296,gy,RR(R,5,8),R)],sol.slice(0,-1));clipIn(s,[zz(4,296,gy,gy+24,RR(R,4.5,5.5))],BK,sol.slice(0,-1));
  var bg=[];for(var k=0;k<RI(R,8,11);k++){var rx=RR(R,6,294);if(Math.abs(rx-x)<sz*1.2)continue;bg.push(rush(rx,gy,RR(R,50,100),RR(R,-12,12)));}
  bg.push(waterS(R,4,296,gy+28,195,RR(R,5,6),1.1));bg.push([[4,gy-30],[296,gy-30]]);H(bg,RP(4,gy-30,296,gy),RR(R,3.2,3.8),f*20);
  return fin2(s,R,bg,sol,gy-31);});

S('Grey seal on the rocks',['Hauled Out at Low Water','Roman Nose','Whiskers and Spray','Skerry Sleeper','Waiting for the Tide'],function(R){
  var s=[],sol=[],f=sgn(R),ry=RR(R,124,132),cx=150+RR(R,-14,14);
  var hc=[cx+f*70,ry-RR(R,48,56)];
  var o=sol.slice();eye(s,hc[0]+f*4,hc[1]-4,2.8);var wh=[];for(var w=0;w<3;w++)wh.push([[hc[0]+f*16,hc[1]+4],[hc[0]+f*30,hc[1]-2+w*5]]);
  var head=blob([[hc[0]-f*14,hc[1]-8],[hc[0]+f*4,hc[1]-14],[hc[0]+f*18,hc[1]-4],[hc[0]+f*22,hc[1]+6],[hc[0]+f*8,hc[1]+12],[hc[0]-f*14,hc[1]+10]],5);
  behind(s,wh,o);LY(s,sol,EP(hc[0]+f*18,hc[1]+1,2.2,1.6),0.8,0);LY(s,sol,head,0);
  var fl=[[cx+f*30,ry-14],[cx+f*40,ry+2],[cx+f*24,ry+4]];LY(s,sol,fl,1.4,f*50);
  var body=blob([[hc[0]-f*16,hc[1]+2],[cx+f*28,ry-42],[cx-f*30,ry-38],[cx-f*70,ry-26],[cx-f*96,ry-14],[cx-f*90,ry-2],[cx-f*30,ry+2],[cx+f*40,ry-4],[hc[0]+f*14,hc[1]+12]],6);
  var spot=[];for(var i=0;i<16;i++){var px=cx+RR(R,-80,30),py=ry+RR(R,-30,-6),r=RR(R,1.6,3.2);spot.push(poly(EP(px,py,r,r*0.8)));}
  DL(s,sol,body,[],0);clipIn(s,spot,body,o);clipIn(s,hatch(blob([[cx-f*100,ry-4],[cx-f*60,ry-34],[cx+f*40,ry-30],[cx+f*40,ry+4]],3),2.4,f*10),body,o);
  var hf=[[cx-f*90,ry-10],[cx-f*112,ry-22],[cx-f*106,ry-8],[cx-f*114,ry+2]];LY(s,sol,hf,0);
  var rk=[];[[cx,ry,110,1],[cx-f*130,ry+18,40,0],[cx+f*128,ry+14,36,0]].forEach(function(q){var x=q[0],y=q[1],w=q[2],P=blob([[x-w,y+40],[x-w*0.9,y+6],[x-w*0.5,y-4],[x+w*0.3,y-2],[x+w*0.9,y+8],[x+w,y+40]],5).filter(function(p){return p[1]<195;});rk.push(P);});
  rk.forEach(function(P){LY(s,sol,P,RR(R,2.6,3.2),RR(R,50,75)*sgn(R));});
  var bg=[],wy=RR(R,88,96);bg.push([[4,wy],[296,wy]]);bg.push([[4,wy]].concat(waterS(R,4,296,wy+4,195,RR(R,5.5,6.5),1.2)));
  return fin2(s,R,bg,sol,wy-1);});

S('Lichen on a dry stone wall',['Slow Gold Rosettes','A Century Per Inch','Stone Without Mortar','Crust and Moss','Field Boundary'],function(R){
  var s=[],sol=[],f=sgn(R),top=RR(R,88,96),rows=[];var y=196,rh;
  var stones=[];for(var r=0;y>top+4;r++){rh=RR(R,21,27);var y0=Math.max(top,y-rh),x=4-RR(R,0,20);while(x<296){var w=RR(R,50,70),P=blob([[x+2,y-1],[x+w*0.1,y0+2],[x+w*0.5,y0+RR(R,-1,2)],[x+w-2,y0+3],[x+w-1,y-2]],3);stones.push({P:P,c:[x+w/2,(y+y0)/2],w:w,h:y-y0});x+=w+RR(R,0,2);}y=y0;}
  var cope=[];for(var x2=4;x2<296;x2+=RR(R,18,24)){var h=RR(R,14,20);cope.push([[x2,top+2],[x2+RR(R,2,5),top-h],[x2+RR(R,8,12),top-h+2],[x2+RR(R,10,14),top+2]]);}
  stones.forEach(function(S){if(R()<0.33){var r=Math.min(S.w,S.h)*RR(R,0.3,0.42),c=[S.c[0]+RR(R,-4,4),S.c[1]];var L=scallop(c[0],c[1],r,r*0.8,RI(R,7,9),0.22);L.pop();var o=sol.slice();behind(s,[spiral(c[0],c[1],1,r*0.7,2.2)],o);LY(s,sol,L,0);}});
  stones.forEach(function(S){LY(s,sol,S.P,R()<0.25?RR(R,2.4,3):0,RR(R,20,70)*sgn(R));});
  cope.forEach(function(P){LY(s,sol,P,R()<0.5?2:0,80);});
  var bg=[];bg.push([[4,top-14],[296,top-14]]);H(bg,RP(4,top-14,296,top),3.4,f*15);hills(bg,R,top-16,RR(R,20,30),RR(R,4,4.6));
  return fin(s,R,bg,sol,top-40);});

S('Fieldfare in a rowan tree',['Chack-Chack at the Berries','Winter Visitor','Grey Head, Speckled Breast','Rowan Feast','Flock Scout'],function(R){
  var s=[],sol=[],f=sgn(R),br=[[f>0?4:296,RR(R,140,156)],[150,RR(R,122,132)],[f>0?296:4,RR(R,90,110)]],x=150-f*RR(R,6,16),b=interpY(f>0?br:br.slice().reverse(),x)-2,sz=RR(R,20,23);
  var body=birdS(s,sol,R,x,b,sz,f,{bill:0.2,bl:0.4,wg:2.2});var o=sol.slice();
  var sp=[];for(var i=0;i<16;i++){var px=x+f*RR(R,0,sz*1.1),py=b-sz*1.2+RR(R,-sz*0.3,sz*0.5);sp.push([px,py-1.5],[px-1.5,py+1.5],[px+1.5,py+1.5],[px,py-1.5]);}clipIn(s,[sp],body,[]);
  var clusters=[];for(var k=0;k<RI(R,7,9);k++){var c=[RR(R,30,270),RR(R,40,150)];if(Math.hypot(c[0]-x,c[1]-b+sz)<40)continue;clusters.push(c);}
  clusters.forEach(function(c){var top=[c[0]+RR(R,-6,6),c[1]-RR(R,14,22)];for(var j=0;j<RI(R,7,10);j++){var bx=c[0]+RR(R,-11,11),by=c[1]+RR(R,-6,8);LY(s,sol,EP(bx,by,3,3),j%3?0:1.2,0);}LS(s,sol,[top,c]);
    for(var l=0;l<2;l++){var an=RR(R,-PI,0),L=RR(R,34,44);LS(s,sol,pinn(top,[top[0]+Math.cos(an)*L,top[1]+Math.sin(an)*L],5,8,2.6));}});
  var B=tube(curve(br,8),function(u){return 7-u*4;});LY(s,sol,B.P,2.4,RR(R,-15,15));
  clusters.forEach(function(c){var top=[c[0],c[1]-18],near=br[1];LS(s,sol,curve([top,lerp(top,near,0.5),[near[0]+RR(R,-60,60),interpY(curve(br,8),near[0])]],4));});
  return sky2(s,R,196,sol);});

S('Snow bunting on a fence post',['Snowflake Bird','Wind off the Moor','Buff and White','First Snow, Last Seed','Post Seven'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,158),px=150+RR(R,-30,30),pt=RR(R,100,108),sz=RR(R,21,24);
  var body=birdS(s,sol,R,px,pt,sz,f,{bill:0.3,bl:0.32,wg:1.6});
  var cap=EP(px,pt+1,16,4);LY(s,sol,cap,0);LY(s,sol,[[px-12,pt+2],[px-12,gy+8],[px+12,gy+8],[px+12,pt+2]],0);clipIn(s,[zz(px-12,px+12,pt+4,gy+8,RR(R,3,3.6))],RP(px-12,pt+2,px+12,gy+8),[]);
  var posts=[];for(var x=px-70;x>4;x-=70)posts.push(x);for(var x2=px+70;x2<296;x2+=70)posts.push(x2);
  posts.forEach(function(x){var h=RR(R,40,48),w=7;LY(s,sol,RP(x-w,gy-h,x+w,gy+6),0);LY(s,sol,EP(x,gy-h,w+3,3),0);});
  var wires=[];[pt+16,pt+30].forEach(function(y,i){wires.push([[4,y+RR(R,-2,2)],[296,y+RR(R,-2,2)]]);});behind(s,wires,sol);
  var drift=[];var d=[[4,gy+RR(R,-6,0)]];for(var x3=24;x3<=296;x3+=20)d.push([x3,gy+RR(R,-6,6)]);drift.push(d);
  var bg=[];A(bg,drift);var p=[],dd=1;for(var y=gy+8;y<195;y+=RR(R,7,9)){var w=wave(4,296,y,0.8,RR(R,40,70),R()*6);if(dd<0)w.reverse();A(p,w);dd=-dd;}bg.push(p);
  hills(bg,R,gy-6,RR(R,20,34),RR(R,4,4.6));bg.push(comb(4,296,gy-4,RR(R,3,5),RR(R,8,12)));
  return fin(s,R,bg,sol,gy-10);});

S('Chickadee at a feeder',['Seed and Away','Black Cap, Bold Heart','Dee-Dee-Dee','Winter Regular','One Sunflower Seed'],function(R){
  var s=[],sol=[],f=sgn(R),cx=150+RR(R,-14,14),top=RR(R,52,58),bot=RR(R,150,158),w=RR(R,15,17);
  var py=top+(bot-top)*RR(R,0.45,0.6),pxp=cx+f*(w+10);
  var bz=RR(R,15,17),body=birdS(s,sol,R,pxp+f*4,py,bz,-f,{bill:0.1,bl:0.35,wg:1.5});var hc=[pxp+f*4-f*bz*0.95,py-bz*1.95];
  var bib=EP(hc[0],hc[1]+bz*0.5,bz*0.35,bz*0.25);var capB=arc(hc[0],hc[1],bz*0.5,bz*0.5,PI*1.05,TAU-0.05);clipIn(s,hatch(capB,1,0),body,[]);clipIn(s,hatch(bib,1,0),body,[]);
  for(var k=0;k<3;k++){var y=top+14+k*(bot-top-24)/2;LY(s,sol,EP(cx,y,4.5,4.5),0);LY(s,sol,[[cx-w-10,y+6],[cx+w+10,y+6],[cx+w+10,y+8],[cx-w-10,y+8]],0);}
  var seed=[];for(var y2=top+8;y2<bot-6;y2+=6)seed.push(wave(cx-w,cx+w,y2,1.2,6,y2));
  var T=RP(cx-w,top,cx+w,bot);DL(s,sol,T,[serp(seed)],0);
  var cap=[[cx-w-6,top+2],[cx,top-12],[cx+w+6,top+2]];LY(s,sol,cap,1.6,0);var tray=EP(cx,bot+3,w+12,4);LY(s,sol,tray,0);
  var hk=[cx,top-12],br=[[4,RR(R,20,30)],[150,RR(R,26,34)],[296,RR(R,16,30)]],bc=curve(br,8),by=interpY(bc,cx);LS(s,sol,[hk,[cx,by]]);
  var B=tube(bc,function(u){return 6-u*2;});LY(s,sol,B.P,2.2,30);
  for(var t=0;t<RI(R,3,5);t++){var bx=RR(R,20,280),b0=[bx,interpY(bc,bx)+4];LS(s,sol,curve([b0,[bx+RR(R,-14,14),b0[1]+20],[bx+RR(R,-30,30),b0[1]+RR(R,30,44)]],4));}
  var bg=[];var gy=RR(R,176,182);bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+4,196,4.5));bg.push(tufts(4,296,gy,4,R));
  var tw=f>0?RR(R,30,60):RR(R,240,270);for(var q=0;q<3;q++)LS(s,sol,curve([[tw,interpY(bc,tw)],[tw+RR(R,-20,20),RR(R,70,100)],[tw+RR(R,-30,30),RR(R,120,150)]],5));
  bg.push(rows(4,296,RR(R,38,44),gy-2,RR(R,6.5,7.5)));behind(s,bg,sol);return s;});

S('Chanterelles in the moss',['Golden Funnels','Apricot Scent','After the September Rain','Under the Birches','False Gills'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,150,158);
  var ms=[];for(var k=0;k<4;k++){var x=70+k*(160/3.4)+RR(R,-10,10),sc=RR(R,0.6,1.15)*(k===2?1.25:1),b=gy+RR(R,4,26);ms.push([x,b,sc]);}ms.sort(function(a,b){return b[1]-a[1];});
  ms.forEach(function(m){var x=m[0],b=m[1],sc=m[2],rw=26*sc,rh=7*sc,ty=b-44*sc,sw=5*sc;
    var rim=[];for(var i=0;i<=24;i++){var a=PI+i/24*PI;rim.push([x+Math.cos(a)*rw,ty+Math.sin(a)*rh+Math.sin(i*1.3)*1.6]);}
    var low=[];for(var j=0;j<=24;j++){var a2=j/24*PI;low.push([x+Math.cos(a2)*rw*1.02,ty+Math.sin(a2)*rh*0.8+Math.sin(j*1.7)*1.8]);}
    var funnel=[[x+rw,ty]].concat(quad([x+rw,ty],[x+sw*1.6,ty+12*sc],[x+sw,b-6*sc],8).slice(1)).concat([[x+sw,b],[x-sw,b]]).concat(quad([x-sw,b-6*sc],[x-sw*1.6,ty+12*sc],[x-rw,ty],8));
    var gills=[],d=1;for(var g=1;g<10;g++){var xg=x-rw+g*rw*2/10,e=[x+(xg-x)*0.18,b-10*sc];if(d>0)gills.push([xg,ty+rh*0.6],e);else gills.push(e,[xg,ty+rh*0.6]);d=-d;}
    var o=sol.slice();var cap=rim.concat(low.slice().reverse());LY(s,sol,cap,0);DL(s,sol,funnel,[gills],0);});
  var moss=[];for(var x2=4;x2<296;x2+=RR(R,30,40)){var P=scallop(x2+16,gy+14,20,8,9,0.25);P.pop();moss.push(P);}moss.forEach(function(P){LY(s,sol,P,0);});
  var nd=[];for(var n=0;n<RI(R,10,14);n++){var nx=RR(R,10,290),ny=RR(R,gy+8,192),a=RR(R,0,PI);nd.push([[nx,ny],[nx+Math.cos(a)*10,ny+Math.sin(a)*4]]);}behind(s,nd,sol);
  var bg=[];forestBG(s,R,bg,sol,gy);return s;});

S('Morels on the forest floor',['Honeycomb Caps','Spring Hunt','Under the Old Elm','Hollow All the Way','Brain of the Woods'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,148,156);
  var ms=[];for(var k=0;k<RI(R,3,4);k++){ms.push([90+k*RR(R,38,48)+RR(R,-8,8),gy+RR(R,8,30),RR(R,0.8,1.2)]);}ms.sort(function(a,b){return b[1]-a[1];});
  ms.forEach(function(m){var x=m[0],b=m[1],sc=m[2],h=62*sc,w=17*sc,sb=b-18*sc;
    var cap=blob([[x,sb-h],[x+w*0.6,sb-h*0.82],[x+w,sb-h*0.3],[x+w*0.9,sb],[x-w*0.9,sb],[x-w,sb-h*0.3],[x-w*0.6,sb-h*0.82]],6);
    var st=[[x-w*0.7,sb],[x-w*0.8,b],[x+w*0.8,b],[x+w*0.7,sb]];var o=sol.slice();
    var cells=[],d=1;for(var y=sb-h+6;y<sb-2;y+=RR(R,5.5,7)){var row=[];for(var xx=x-w;xx<=x+w;xx+=RR(R,5,7)){row.push([xx,y],[xx+2.5,y+RR(R,4,6)],[xx+5,y]);}if(d<0)row.reverse();A(cells,row);d=-d;}
    var vert=[],d2=1;for(var xx2=x-w+4;xx2<x+w;xx2+=RR(R,6,8)){vert.push(d2>0?[xx2,sb-h]:[xx2,sb],d2>0?[xx2+RR(R,-2,2),sb]:[xx2+RR(R,-2,2),sb-h]);d2=-d2;}
    LY(s,sol,cap,0);clipIn(s,[cells,vert],cap,o);DL(s,sol,st,[[[x+w*0.2,sb+2],[x+w*0.3,b-2]]],0);});
  var lv=[];for(var l=0;l<RI(R,10,14);l++){var lx=RR(R,10,290),ly=RR(R,gy+6,192),a=RR(R,-0.6,0.6)+(R()<0.5?0:PI),L=RR(R,14,22);lv.push([lx,ly,a,L]);}
  lv.forEach(function(q){lf(s,sol,[q[0],q[1]],[q[0]+Math.cos(q[2])*q[3],q[1]+Math.sin(q[2])*q[3]*0.5],q[3]*0.3,R()<0.4?1.4:0,RR(R,0,90));});
  var fx=f>0?RR(R,30,50):RR(R,250,270);for(var k2=0;k2<3;k2++){var an=-PI/2+(k2-1)*0.6;LS(s,sol,fern([fx,gy+10],0,[fx+Math.cos(an)*60,gy+10+Math.sin(an)*70],10));}
  var bg=[];forestBG(s,R,bg,sol,gy);return s;});

S('Medlar on a branch',['Open-Eyed Fruit','Bletted by Frost','Five Sepals Wide','Old Orchard Oddity','November Harvest'],function(R){
  var s=[],sol=[],f=sgn(R),br=[[f>0?4:296,RR(R,40,60)],[150-f*20,RR(R,60,70)],[f>0?296:4,RR(R,40,56)]],bc=curve(br,8);
  var fr=[];for(var k=0;k<RI(R,3,4);k++){var x=60+k*RR(R,52,62)+RR(R,-6,6),hy=interpY(bc,x);fr.push([x,hy+RR(R,40,70),RR(R,17,21)]);}
  fr.forEach(function(q){var x=q[0],y=q[1],r=q[2],o=sol.slice();var star=[];for(var i=0;i<=10;i++){var a=i/10*TAU,rr=i%2?r*0.18:r*0.5;star.push([x+Math.cos(a)*rr,y+r*0.55+Math.sin(a)*rr*0.45]);}
    LY(s,sol,star,0);LY(s,sol,EP(x,y+r*0.55,r*0.3,r*0.12),0);var P=EP(x,y,r,r*0.92);LY(s,sol,P,0);shadeE(s,x,y,r,r*0.92,1.6,70,f,0.35);
    LS(s,sol,[[x,y-r*0.9],[x+RR(R,-6,6),interpY(bc,x)]]);});
  for(var l=0;l<RI(R,6,8);l++){var lx=RR(R,20,280),b0=[lx,interpY(bc,lx)],an=RR(R,0.3,1.3)*(R()<0.5?1:-1)+PI/2,L=RR(R,40,54);lf(s,sol,b0,[b0[0]+Math.cos(an)*L,b0[1]+Math.sin(an)*L],RR(R,9,12),R()<0.5?2:0,RR(R,-50,50));}
  var B=tube(bc,function(u){return 6-u*2.5;});LY(s,sol,B.P,2.2,20);
  behind(s,[rows(4,296,6,196,RR(R,6.5,7.5))],sol);return s;});


// ---- batch 33 chunk B: plants indoors, food, household things ----
S('Kumquat tree in a pot',['Little Gold Oranges','New Year Tree','Bitter Skin, Sweet Pith','Sill in Winter Sun','Fruit and Blossom Together'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,168,174),cx=150+RR(R,-20,20),pw=RR(R,34,38),ph=RR(R,40,46);
  var cy=ty-ph-RR(R,50,56),crx=RR(R,62,70),cry=RR(R,44,50);
  for(var k=0;k<RI(R,14,18);k++){var a=RR(R,0,TAU),d=Math.sqrt(R())*0.85,x=cx+Math.cos(a)*crx*d,y=cy+Math.sin(a)*cry*d;LY(s,sol,EP(x,y,RR(R,4.5,5.5),RR(R,3.6,4.4)),R()<0.5?1.2:0,70);}
  for(var l=0;l<RI(R,10,14);l++){var a2=RR(R,0,TAU),d2=RR(R,0.3,0.95),b=[cx+Math.cos(a2)*crx*d2,cy+Math.sin(a2)*cry*d2],an=a2+RR(R,-0.8,0.8),L=RR(R,12,16);lf(s,sol,b,[b[0]+Math.cos(an)*L,b[1]+Math.sin(an)*L],RR(R,3.5,4.5),0);}
  var can=scallop(cx,cy,crx,cry,RI(R,12,16),0.1);can.pop();LY(s,sol,can,RR(R,3.2,3.8),RR(R,30,60)*f);
  var tr=[[cx-3,ty-ph-2],[cx-2,cy+cry*0.6],[cx+2,cy+cry*0.6],[cx+3,ty-ph-2]];LY(s,sol,tr,0);
  var rim=RP(cx-pw-4,ty-ph-8,cx+pw+4,ty-ph);LY(s,sol,rim,0);var pot=[[cx-pw,ty-ph],[cx-pw*0.78,ty],[cx+pw*0.78,ty],[cx+pw,ty-ph]];LY(s,sol,pot,0);
  clipIn(s,[zz(cx+f*pw*0.2,cx+f*pw,ty-ph,ty,2.2)],pot,[]);LY(s,sol,EP(cx,ty+1,pw*1.1,4),0);
  return wallT(s,R,ty-4,sol);});

S('Hyacinth in a forcing glass',['Roots in Water','Scent Before Spring','Blue Spike, Bare Root','On the Kitchen Sill','Forced for February'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,172,178),cx=150+RR(R,-24,24),gt=ty-RR(R,78,84);
  var tip=[cx+RR(R,-4,4),gt-RR(R,96,104)],sb=gt-26;
  var fl=[];for(var i=0;i<38;i++){var t=i/26,y=sb-(sb-tip[1])*t,w=(1-t*0.6)*16,x=cx+RR(R,-w,w);fl.push([x,y]);}
  fl.sort(function(a,b){return Math.abs(a[0]-cx)-Math.abs(b[0]-cx);});
  fl.forEach(function(p){var st=[];if(Math.abs(p[0]-cx)>20)return;for(var k=0;k<=12;k++){var a=k/12*TAU,r=k%2?2.2:5.5;st.push([p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r]);}LY(s,sol,st,0);});
  LS(s,sol,[[cx,sb+4],[cx,tip[1]+6]]);
  [[-1,0.9],[1,1],[-1,0.6],[1,0.7]].forEach(function(q){var b=[cx+q[0]*4,gt-22],e=[cx+q[0]*RR(R,22,34),gt-RR(R,70,96)*q[1]];var L=lens(b,e,RR(R,7,9));LY(s,sol,L,0);LS(s,sol,[b,e]);});
  var bulb=[[cx-14,gt-6]].concat(cubic([cx-14,gt-6],[cx-20,gt-18],[cx-8,gt-24],[cx,gt-30],10).slice(1)).concat(cubic([cx,gt-30],[cx+8,gt-24],[cx+20,gt-18],[cx+14,gt-6],10).slice(1));LY(s,sol,bulb,0);
  s.push(quad([cx-6,gt-8],[cx-8,gt-18],[cx,gt-28],6));
  var g=vaseP(cx,ty,[[0,22],[6,24],[40,12],[52,10],[62,13],[70,18],[78,17],[82,15]]);
  var roots=[];for(var r=0;r<9;r++){var x0=cx+RR(R,-8,8),p=[[x0,gt+6]];for(var y=gt+10;y<ty-8;y+=6)p.push([x0+RR(R,-10,10)*(y-gt)/80,y]);roots.push(curve(p,4));}
  var wl=[[cx-12,ty-46],[cx+12,ty-46]];DL(s,sol,g,roots.concat([wl]),0);
  return wallT(s,R,ty-4,sol);});

S('Gyoza in a pan',['Crisp Lace Skirt','Pleated by Hand','Steam Then Sizzle','Twelve in a Ring','Sunday Folding Party'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,96,104),cx=150+f*RR(R,0,14),cy=RR(R,138,144),rx=RR(R,84,92),ry=rx*0.42;
  var bw=[cx-f*rx-f*RR(R,6,14),cy+RR(R,22,30)];
  var cs=[[bw[0]+f*20,bw[1]-38],[bw[0]-f*70,bw[1]-70]];
  LS(s,sol,[[cs[0][0],cs[0][1]],[cs[1][0],cs[1][1]]]);LS(s,sol,[[cs[0][0]+6,cs[0][1]+4],[cs[1][0]+8,cs[1][1]+2]]);
  var bowl=[[bw[0]-18,bw[1]-12]].concat(arc(bw[0],bw[1]-12,18,14,PI,0).reverse().reverse()).concat([[bw[0]+18,bw[1]-12]]);bowl=arc(bw[0],bw[1]-12,18,16,0,PI);bowl.push(bowl[0]);
  LY(s,sol,EP(bw[0],bw[1]-12,18,5),1.4,0);LY(s,sol,bowl,0);
  var gz=[];var n=RI(R,9,11);for(var i=0;i<n;i++){var a=PI*0.15+i/n*PI*1.7*f+(f<0?PI:0),c=[cx+Math.cos(a)*rx*0.55,cy+Math.sin(a)*ry*0.55],L=RR(R,26,30),dir=a+PI/2;gz.push([c,dir,L]);}
  gz.sort(function(p,q){return q[0][1]-p[0][1];});
  gz.forEach(function(G){var c=G[0],ux=Math.cos(G[1]),uy=Math.sin(G[1])*0.5,l=Math.hypot(ux,uy);ux/=l;uy/=l;var e0=[c[0]-ux*G[2]/2,c[1]-uy*G[2]/2],e1=[c[0]+ux*G[2]/2,c[1]+uy*G[2]/2];
    var P=quad(e0,[c[0],c[1]-14],e1,12).concat(quad(e1,[c[0],c[1]+7],e0,10).slice(1));var pl=[];for(var k=1;k<6;k++){var m=lerp(e0,e1,k/6),top=interpY(quad(e0,[c[0],c[1]-14],e1,12),m[0]);pl.push([m[0],top+0.5],[m[0]+2,top+5],[m[0]+3,top+0.5]);}
    DL(s,sol,P,[pl],0);clipIn(s,hatch(quad(e0,[c[0],c[1]+7],e1,10).concat([e0]),1.3,0),P,[]);});
  var pan=EP(cx,cy,rx,ry);var o=sol.slice();behind(s,[poly(EP(cx,cy+1,rx*0.88,ry*0.84))],o);LY(s,sol,pan,0);
  var lace=[];for(var a3=0;a3<TAU;a3+=0.18){lace.push([cx+Math.cos(a3)*rx*0.8,cy+Math.sin(a3)*ry*0.78],[cx+Math.cos(a3+0.09)*rx*0.72,cy+Math.sin(a3+0.09)*ry*0.7]);}clipIn(s,[lace],pan,o);
  var hd=f>0?1:-1,hx=cx+hd*rx;LY(s,sol,[[hx-hd*4,cy-4],[hx+hd*80,cy-20],[hx+hd*82,cy-12],[hx-hd*2,cy+4]],1.6,hd*-12);
  LY(s,sol,arc(cx,cy,rx,ry+6,0,PI).concat([[cx-rx,cy]]),0);
  return wallT(s,R,ty,sol);});

S('Lasagne in a dish',['First Corner Piece','Seven Layers Deep','Bubbling at the Edge','Rest It Ten Minutes','Sunday Oven Dish'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,96,104),x0=RR(R,50,60),x1=RR(R,238,250),fy=RR(R,128,134),by=RR(R,168,174),d=RR(R,34,40),sk=f*RR(R,16,22);
  var front=[[x0,fy],[x1,fy],[x1-4,by],[x0+4,by]],top=[[x0,fy],[x0+sk,fy-d],[x1+sk,fy-d],[x1,fy]];
  var cut=f>0?x0+RR(R,30,40):x1-RR(R,30,40),cw=RR(R,40,46);
  var sl=[[cut,fy-18],[cut+f*cw,fy-18],[cut+f*cw+sk*0.6,fy-18-d*0.6],[cut+sk*0.6,fy-18-d*0.6]];
  var spat=[[cut+f*6,fy-24],[cut+f*(cw-6),fy-24],[cut+f*(cw+10),fy-58],[cut+f*(cw+60),fy-96],[cut+f*(cw+66),fy-90],[cut+f*(cw+18),fy-52]];
  LY(s,sol,spat,0);
  var lay=[];for(var l=1;l<6;l++)lay.push(wave(cut,cut+f*cw<cut?cut:cut+f*cw,fy-18+l*3,0.8,6,l));
  var sfront=RP(Math.min(cut,cut+f*cw),fy-18,Math.max(cut,cut+f*cw),fy);DL(s,sol,sfront,lay.map(function(w){return w.map(function(p){return [Math.min(Math.max(p[0],sfront[0][0]),sfront[1][0]),p[1]];});}),0);
  var o=sol.slice();var cheese=[];for(var c=0;c<6;c++){var x=cut+f*RR(R,4,cw-4)+sk*0.3,y=fy-20-RR(R,2,d*0.5);cheese.push(poly(EP(x,y,RR(R,2,4),1.6)));}behind(s,cheese,o);LY(s,sol,sl,0);
  var hole=[[cut,fy],[cut+f*cw,fy],[cut+f*cw+sk*0.9,fy-d+2],[cut+sk*0.9,fy-d+2]];
  var bub=[];for(var b=0;b<RI(R,14,18);b++){var bx=RR(R,x0+10,x1-10)+sk*0.5,byy=fy-RR(R,6,d-6);bub.push(poly(EP(bx,byy,RR(R,2.5,5),1.6)));}
  var sauce=[];for(var yy=fy-4;yy>fy-d+2;yy-=4.5)sauce.push(wave(x0+4,x1+sk,yy,0.9,9,yy));
  var inner=[[x0+4,fy-2],[x0+sk+4,fy-d+3],[x1+sk-4,fy-d+3],[x1-4,fy-2]];var o2=sol.slice();behind(s,bub.concat(sauce.map(function(w){return w;})),o2.concat([hole]));
  LY(s,sol,inner,0);LY(s,sol,front,0);clipIn(s,[zz(x0,x1,fy+4,by-3,RR(R,4,5))],front,[]);LY(s,sol,top,0);
  [[x0-14,fy+6],[x1+14,fy+6]].forEach(function(h){LY(s,sol,RP(h[0]-6,h[1]-4,h[0]+6,h[1]+6),0);});
  var cloth=[[x0-30,by+6],[x0-10,by-6],[x1+30,by-4],[x1+40,by+14]];LY(s,sol,cloth,0);behind(s,[zz(x0-28,x1+38,by-6,by+14,8)],sol.slice(0,-1));
  return wallT(s,R,ty,sol);});

S('Crème brûlée',['Crack the Glass','Burnt Sugar Lid','Torch Just Off','Vanilla Underneath','One Spoon, Two Bowls'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,112,118),cx=150-f*RR(R,6,20),b=RR(R,168,174),rx=RR(R,64,72),h=RR(R,38,44),ry=rx*0.32;
  var sp=[[cx+f*8,b-h-ry*0.2],[cx+f*rx*1.6,b-h-46],[cx+f*rx*2,b-h-58]];var bowl=EP(cx+f*4,b-h-ry*0.15,12,7);LY(s,sol,bowl,1.4,0);limb(s,sol,[sp[0],sp[1],sp[2]],3,3.6,0);
  var o=sol.slice();var top=EP(cx,b-h,rx*0.92,ry*0.86);var cr=[];var c0=[cx+f*4,b-h];for(var k=0;k<6;k++){var a=k*TAU/6+RR(R,-0.3,0.3),p=[c0];for(var j=1;j<=4;j++)p.push([c0[0]+Math.cos(a)*rx*0.2*j+RR(R,-3,3),c0[1]+Math.sin(a)*ry*0.2*j+RR(R,-1.5,1.5)]);cr.push(p);}
  var tan=[];for(var t=0;t<3;t++){var x=cx+RR(R,-rx*0.6,rx*0.6),y=b-h+RR(R,-ry*0.5,ry*0.5);tan.push(poly(blob([[x-8,y],[x,y-3],[x+8,y],[x,y+3]],3)));}
  behind(s,cr.concat(tan),o);LY(s,sol,top,0);LY(s,sol,EP(cx,b-h,rx,ry),0);
  var side=[[cx-rx,b-h]].concat([[cx-rx,b]]).concat(arc(cx,b,rx,ry,PI,0).reverse().reverse()).concat([[cx+rx,b],[cx+rx,b-h]]);side=[[cx-rx,b-h],[cx-rx,b]].concat(arc(cx,b,rx,ry,PI,0).reverse()).concat([[cx+rx,b-h]]);
  side=[[cx-rx,b-h],[cx-rx,b]].concat(arc(cx,b,rx,ry,PI,0).slice().reverse().reverse()).concat([[cx+rx,b],[cx+rx,b-h]]);
  var fl=[];for(var x2=cx-rx+6;x2<cx+rx;x2+=8){var yy=b+ry*Math.sqrt(Math.max(0,1-Math.pow((x2-cx)/rx,2)));fl.push([x2,b-h+ry*0.6],[x2,yy-1],[x2+4,yy-1],[x2+4,b-h+ry*0.6]);}
  DL(s,sol,side,[fl],0);
  var be=[];for(var q=0;q<RI(R,3,5);q++){var bx=cx-f*(rx+RR(R,18,40)),by=b+RR(R,-4,10);be.push([bx,by]);}be.forEach(function(p){var r=RR(R,5,7);LY(s,sol,EP(p[0],p[1],r,r),R()<0.5?1.2:0,60);});
  var plate=EP(cx,b+ry*0.8,rx*1.5,ry*1.6);LY(s,sol,plate,0);s.push(EP(cx,b+ry*0.8,rx*1.25,ry*1.3));
  return wallT(s,R,ty,sol);});

S('Pecan pie',['Glossy and Dark','Halves in Rings','Thanksgiving Sideboard','Corn Syrup Shine','Second Slice'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,96,104),cx=150+RR(R,-10,10),cy=RR(R,140,146),rx=RR(R,96,104),ry=rx*0.4;
  var gap=f>0?[-0.5,0.25]:[PI-0.25,PI+0.5];
  var sv=[[cx+f*rx*0.9,cy-30],[cx+f*rx*0.9+f*60,cy-74],[cx+f*rx*0.9+f*68,cy-66],[cx+f*rx*0.9+f*10,cy-24]];LY(s,sol,sv,1.6,f*40);
  var nuts=[];for(var ring=0;ring<3;ring++){var rr=0.25+ring*0.27,n=6+ring*6;for(var i=0;i<n;i++){var a=i/n*TAU+ring*0.2;if(a>=((gap[0]%TAU)+TAU)%TAU&&a<=((gap[1]%TAU)+TAU)%TAU)continue;var c=[cx+Math.cos(a)*rx*rr*0.86,cy+Math.sin(a)*ry*rr*0.86];nuts.push([c,a]);}}
  nuts.sort(function(p,q){return q[0][1]-p[0][1];});
  nuts.forEach(function(N){var c=N[0],a=N[1]+PI/2,L=13,e0=[c[0]-Math.cos(a)*L/2,c[1]-Math.sin(a)*L*0.4/2],e1=[c[0]+Math.cos(a)*L/2,c[1]+Math.sin(a)*L*0.4/2];var P=lens(e0,e1,5);DL(s,sol,P,[[e0,c,e1],wave(e0[0],e1[0],c[1]+1.5,0.8,4,0)],0);});
  var fill=EP(cx,cy,rx*0.86,ry*0.86);var o=sol.slice();LY(s,sol,fill,0);
  var crust=scallop(cx,cy,rx,ry,28,0.06);crust.pop();var ring2=[];for(var a2=0;a2<TAU;a2+=TAU/28){ring2.push([cx+Math.cos(a2)*rx*0.87,cy+Math.sin(a2)*ry*0.87],[cx+Math.cos(a2+0.05)*rx*1.02,cy+Math.sin(a2+0.05)*ry*1.02],[cx+Math.cos(a2+0.11)*rx*0.87,cy+Math.sin(a2+0.11)*ry*0.87]);}
  DL(s,sol,crust,[ring2],0);
  var dish=[[cx-rx*1.04,cy]].concat([[cx-rx*0.95,cy+14]]).concat(arc(cx,cy+14,rx*0.95,ry*0.95,PI,0).reverse()).concat([[cx+rx*0.95,cy+14],[cx+rx*1.04,cy]]);dish=[[cx-rx*1.04,cy],[cx-rx*0.95,cy+14]].concat(arc(cx,cy+14,rx*0.95,ry*0.95,PI,0).reverse().reverse().reverse()).concat([[cx+rx*0.95,cy+14],[cx+rx*1.04,cy]]);
  LY(s,sol,EP(cx,cy+2,rx*1.05,ry*1.08),0);
  return wallT(s,R,ty,sol);});

S('Cornbread in a skillet',['Cast Iron, Crisp Edge','Honey on the Side','Cut in Eight','Chili Night','Butter Melting In'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,100,106),cx=150+f*RR(R,10,18),cy=RR(R,142,148),rx=RR(R,70,74),ry=rx*0.42;
  var hx=cx-f*(rx+RR(R,28,34)),hy=cy+RR(R,10,16);
  var jar=[[hx-18,hy],[hx-20,hy-40],[hx-14,hy-46],[hx+14,hy-46],[hx+20,hy-40],[hx+18,hy]];var dip=[[hx+f*4,hy-44],[hx+f*16,hy-86]];limb(s,sol,dip,2,2,0);var dh=EP(hx+f*3,hy-48,6,5);LY(s,sol,dh,1,0);
  LY(s,sol,EP(hx,hy-46,15,4),0);LY(s,sol,jar,0);behind(s,[[[hx-19,hy-30],[hx+19,hy-30]],[[hx-12,hy-24],[hx+12,hy-24],[hx+12,hy-12],[hx-12,hy-12],[hx-12,hy-24]]],sol.slice(0,-1));
  var bt=[[cx+RR(R,-10,10)-10,cy-6],[cx-6,cy-12],[cx+12,cy-10],[cx+8,cy-4]];LY(s,sol,bt,1.2,0);
  var o=sol.slice();var cuts=[];for(var k=0;k<4;k++){var a=k*PI/4+RR(R,-0.05,0.05);cuts.push([[cx-Math.cos(a)*rx*0.84,cy-Math.sin(a)*ry*0.84],[cx+Math.cos(a)*rx*0.84,cy+Math.sin(a)*ry*0.84]]);}
  var crumb=[];for(var c=0;c<26;c++){var x=cx+RR(R,-rx*0.75,rx*0.75),y=cy+RR(R,-ry*0.7,ry*0.7);if(Math.pow((x-cx)/rx,2)+Math.pow((y-cy)/ry,2)>0.6)continue;crumb.push([x,y],[x+1.5,y+1]);}
  var top=EP(cx,cy,rx*0.86,ry*0.86);behind(s,cuts,o);LY(s,sol,top,0);
  var hd=f;var hdl=[[cx+hd*rx*0.95,cy-6],[cx+hd*(rx+50),cy-18],[cx+hd*(rx+54),cy-10],[cx+hd*rx*0.97,cy+6]];LY(s,sol,hdl,1.4,hd*-10);LY(s,sol,EP(cx+hd*(rx+44),cy-12,4,2.5),0);
  var lip=EP(cx,cy,rx,ry);LY(s,sol,lip,0);var side=[[cx-rx,cy],[cx-rx+4,cy+16]].concat(arc(cx,cy+16,rx-4,ry-2,PI,0).reverse().reverse().reverse()).concat([[cx+rx-4,cy+16],[cx+rx,cy]]);
  side=[[cx-rx,cy]].concat(arc(cx,cy+14,rx-3,ry-2,PI,0).slice().reverse()).concat([[cx+rx,cy]]);LY(s,sol,arc(cx,cy+14,rx-3,ry-1,0,PI).concat([[cx+rx,cy],[cx-rx,cy]]),2,0);
  var tw=[[4,cy+ry+14],[296,cy+ry+14]];
  return wallT(s,R,ty,sol);});

S('Crumpets on a toasting fork',['Held to the Coals','Holes for the Butter','Teatime by the Grate','Long Arm, Hot Face','Golden One Side'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,170,176),gx=150+f*RR(R,20,34);
  var cp=[gx-f*6,RR(R,104,112)],r=RR(R,16,18);
  var tines=[];for(var t=-1;t<=1;t++)tines.push([[cp[0]-f*r*0.6,cp[1]+t*5],[cp[0]+f*r*0.4,cp[1]+t*5]]);
  var holes=[];for(var h=0;h<14;h++){var a=RR(R,0,TAU),d=Math.sqrt(R())*r*0.75;holes.push(poly(EP(cp[0]+Math.cos(a)*d,cp[1]+Math.sin(a)*d*0.95,1.4,1.4)));}
  var C=EP(cp[0],cp[1],r,r*0.95);DL(s,sol,C,holes,0);behind(s,tines,sol);
  var handle=[[cp[0]-f*r*0.6,cp[1]],[cp[0]-f*90,cp[1]+30],[cp[0]-f*150,cp[1]+52]];limb(s,sol,handle,1.6,2.2,0);var gr=lens([cp[0]-f*150,cp[1]+52],[cp[0]-f*190,cp[1]+66],5);LY(s,sol,gr,1.4,f*20);
  var px=f>0?RR(R,40,60):RR(R,240,260),pyy=fy-6;for(var c=0;c<4;c++){var yy=pyy-8-c*7;LY(s,sol,EP(px+RR(R,-3,3),yy,22,6),0);LY(s,sol,[[px-22,yy],[px-22,yy+5],[px+22,yy+5],[px+22,yy]],0);}
  LY(s,sol,EP(px,pyy,34,8),0);
  var grate=RP(gx-46,fy-46,gx+46,fy-16);var fl=[];for(var i=0;i<6;i++){var x=gx-36+i*14,hh=RR(R,20,34);fl.push([x-6,fy-46],[x,fy-46-hh],[x+3,fy-52],[x+6,fy-46]);}LS(s,sol,fl);
  var bars=comb(gx-46,gx+46,fy-16,30,8);var o=sol.slice();lumps(s,sol,R,gx-40,gx+40,fy-46,6,6,1.2);behind(s,[bars],o);LY(s,sol,grate,0);
  var box=archP(gx,fy-8,RR(R,64,70),RR(R,74,82));var bg=[];bg.push(box);A(bg,hatch(box,RR(R,3,3.4),f*60));
  bg.push(brickS(gx-104,RR(R,30,40),gx+104,fy-8,RR(R,13,16),RR(R,6,7)));bg.push(rect(gx-112,RR(R,22,28),gx+112,RR(R,30,36)));
  behind(s,bg,sol);var fl2=[];floorS(fl2,R,fy,RI(R,14,18));behind(s,fl2,sol);behind(s,[rows(4,296,8,fy-10,RR(R,6.5,8))],sol.concat([RP(gx-112,20,gx+112,fy)]));return s;});

S('Milk churns on a stand',['Waiting for the Lorry','Seven O\'Clock Pickup','Lane End Platform','Tall Cans, Cold Morning','Dairy Road'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,160,166),px0=150-f*RR(R,40,60),pw=RR(R,120,140),ph=RR(R,24,30),pt=gy-ph;
  var n=RI(R,3,4),cs=[];for(var i=0;i<n;i++)cs.push(px0-pw/2+18+i*(pw-36)/(n-1)+RR(R,-3,3));
  cs.forEach(function(x,i){var b=pt+RR(R,0,4)*(i%2),h=RR(R,64,72),w=RR(R,15,17);
    var lid=EP(x,b-h-6,w*0.7,3);LY(s,sol,lid,0);LY(s,sol,[[x-w*0.6,b-h-6],[x-w*0.6,b-h+2],[x+w*0.6,b-h+2],[x+w*0.6,b-h-6]],0);
    var body=vaseP(x,b,[[0,w],[h*0.55,w],[h*0.72,w*0.95],[h*0.86,w*0.55],[h,w*0.55]]);var bands=[[[x-w,b-h*0.12],[x+w,b-h*0.12]],[[x-w,b-h*0.45],[x+w,b-h*0.45]]];
    var hh=[[x-w,b-h*0.62],[x-w-6,b-h*0.62],[x-w-6,b-h*0.5],[x-w,b-h*0.5]],hr=[[x+w,b-h*0.62],[x+w+6,b-h*0.62],[x+w+6,b-h*0.5],[x+w,b-h*0.5]];
    var o=sol.slice();LY(s,sol,hh,0);LY(s,sol,hr,0);DL(s,sol,body,bands,0);clipIn(s,[zz(x+f*w*0.3,x+f*w,b-h*0.6,b,2.2)],body,o);});
  var top=RP(px0-pw/2,pt,px0+pw/2,pt+6);LY(s,sol,top,1.6,0);var legs=[];for(var l=0;l<3;l++){var lx=px0-pw/2+8+l*(pw-16)/2;LY(s,sol,RP(lx-4,pt+6,lx+4,gy+4),0);}
  var fr=RP(px0-pw/2+4,pt+6,px0+pw/2-4,gy);clipIn(s,[[[px0-pw/2+8,pt+6],[px0+pw/2-8,gy]],[[px0+pw/2-8,pt+6],[px0-pw/2+8,gy]]],fr,sol);
  var bg=[];var hx=px0+f*(pw/2+10);var hedge=scallop(f>0?(hx+296)/2:(hx+4)/2,gy-24,Math.abs((f>0?296:4)-hx)/2+6,24,RI(R,9,12),0.12);hedge.pop();hedge=hedge.filter(function(p){return p[1]<=gy;});
  LY(s,sol,hedge,RR(R,2.8,3.2),RR(R,40,60));var gate=[];var gx=f>0?RR(R,10,20):RR(R,240,250);for(var b2=0;b2<5;b2++)gate.push([[gx,gy-12-b2*8],[gx+46,gy-12-b2*8]]);gate.push([[gx,gy-46],[gx+46,gy-12]]);gate.push(rect(gx-3,gy-50,gx+2,gy));gate.push(rect(gx+44,gy-50,gx+49,gy));behind(s,gate,sol);
  road(bg,R,gy);hills(bg,R,gy-2,RR(R,20,30),RR(R,4,4.6));return fin(s,R,bg,sol,gy-26);});

S('Warming pan by the bed',['Coals Before Sheets','Brass Moon on a Stick','Cold Room, Warm Bed','Run It Under the Quilt','Night Before Frost'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),bx0=f>0?RR(R,96,110):4,bx1=f>0?296:RR(R,190,204),bt=RR(R,112,118);
  var pc=[150-f*RR(R,70,84),fy-RR(R,30,36)],pr=RR(R,24,27);
  var o=sol.slice();var pat=[];for(var k=0;k<8;k++){var a=k*TAU/8;pat.push(poly(EP(pc[0]+Math.cos(a)*pr*0.55,pc[1]+Math.sin(a)*pr*0.55,2.2,2.2)));}pat.push(poly(scallop(pc[0],pc[1],pr*0.3,pr*0.3,8,0.3)));pat.push(poly(EP(pc[0],pc[1],pr*0.85,pr*0.85)));
  var P=EP(pc[0],pc[1],pr,pr);DL(s,sol,P,pat,0);var hinge=RP(pc[0]-4,pc[1]-pr-6,pc[0]+4,pc[1]-pr+2);LY(s,sol,hinge,0);
  var hd=[[pc[0],pc[1]-pr-4],[pc[0]+f*30,pc[1]-pr-60],[pc[0]+f*52,pc[1]-pr-100]];var H1=tube(curve(hd,4),function(u){return 3+u*1.2;});var o2=sol.slice();behind(s,bands(H1,10),o2);LY(s,sol,H1.P,0);
  var quilt=[[bx0,bt+6],[bx1,bt+6],[bx1,fy-14],[bx0,fy-14]];var patch=[];for(var x=bx0+18;x<bx1;x+=22)patch.push([[x,bt+6],[x,fy-14]]);for(var y=bt+20;y<fy-14;y+=16)patch.push([[bx0,y],[bx1,y]]);
  var tri=[];for(var x2=bx0;x2<bx1-18;x2+=22)for(var y2=bt+6;y2<fy-30;y2+=32){tri.push([[x2,y2],[x2+22,y2+16],[x2,y2+16]]);}
  var o3=sol.slice();LY(s,sol,quilt,0);clipIn(s,patch,quilt,o3);tri.forEach(function(T){clipIn(s,hatch(T,1.8,45),quilt,o3);});
  var mat=[[bx0,bt+6],[bx0,bt-6],[bx1,bt-6],[bx1,bt+6]];LY(s,sol,mat,0);
  var pil=blob([[f>0?bx1-70:bx0+10,bt-6],[f>0?bx1-66:bx0+14,bt-24],[f>0?bx1-14:bx0+60,bt-26],[f>0?bx1-10:bx0+66,bt-6]],4);LY(s,sol,pil,0);
  var hbx=f>0?bx1-6:bx0+6,hb=[[hbx-6,fy],[hbx-6,bt-70],[hbx+6,bt-70],[hbx+6,fy]];LY(s,sol,hb,0);LY(s,sol,EP(hbx,bt-74,9,6),0);
  var fbx=f>0?bx0:bx1;LY(s,sol,[[fbx-6,fy],[fbx-6,bt-26],[fbx+6,bt-26],[fbx+6,fy]],0);LY(s,sol,EP(fbx,bt-30,8,5),0);LY(s,sol,RP(bx0,fy-14,bx1,fy-4),1.6,0);
  var cdl=[f>0?RR(R,30,50):RR(R,250,270),RR(R,80,88)];
  return room(s,R,fy,sol);});

S('Pie safe',['Punched Tin Stars','Cooling Out of Reach','Grandmother\'s Kitchen','Flies Kept Out','Two Pies and a Loaf'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,178,182),cx=150+RR(R,-14,14),w=RR(R,62,68),top=RR(R,44,50),ft=fy-8;
  var pies=[[cx-w*0.45,top-2],[cx+w*0.4,top-2]];pies.forEach(function(p,i){if(i===1&&R()<0.5){var lo=[[p[0]-20,p[1]],[p[0]-18,p[1]-18],[p[0]+18,p[1]-18],[p[0]+20,p[1]]];LY(s,sol,arc(p[0],p[1]-18,18,7,PI,TAU).concat([[p[0]+18,p[1]-18]]),0);LY(s,sol,lo,1.8,0);}
    else{LY(s,sol,scallop(p[0],p[1]-7,24,5,12,0.15).slice(0,-1),0);LY(s,sol,[[p[0]-24,p[1]-6],[p[0]-20,p[1]],[p[0]+20,p[1]],[p[0]+24,p[1]-6]],0);}});
  var cab=RP(cx-w,top,cx+w,ft);var cor=RP(cx-w-6,top-6,cx+w+6,top);LY(s,sol,cor,1.4,0);
  var dr=RP(cx-w+6,top+6,cx+w-6,top+24);var doors=[RP(cx-w+6,top+30,cx-2,ft-8),RP(cx+2,top+30,cx+w-6,ft-8)];
  var o=sol.slice();
  doors.forEach(function(D){var x0=D[0][0],x1=D[1][0],y0=D[0][1],y1=D[2][1],ph=(y1-y0-12)/2;for(var k=0;k<2;k++){var py0=y0+4+k*(ph+4),pn=RP(x0+5,py0,x1-5,py0+ph);s.push(poly(pn));
      var mx=(x0+x1)/2,my=py0+ph/2,dots=[];for(var a=0;a<10;a++){var an=a*TAU/10,rr=a%2?ph*0.16:ph*0.36;dots.push([mx+Math.cos(an)*rr,my+Math.sin(an)*rr]);}dots.push(dots[0]);s.push(dots);s.push(spiral(mx,my,1,ph*0.1,1.5));
      var bd=[];for(var c=0;c<4;c++){var cxp=[x0+9,x1-9][c%2],cyp=[py0+5,py0+ph-5][c>>1];bd.push(poly(EP(cxp,cyp,1.4,1.4)));}A(s,bd);}});
  A(s,[poly(EP(cx-6,(top+30+ft-8)/2,2,2)),poly(EP(cx+6,(top+30+ft-8)/2,2,2)),poly(EP(cx,top+15,3,2))]);
  doors.forEach(function(D){LY(s,sol,D,0);});LY(s,sol,dr,0);LY(s,sol,cab,0);clipIn(s,[zz(cx+f*(w-4),cx+f*w,top,ft,1.5)],cab,o);
  [cx-w+4,cx+w-4].forEach(function(x){LY(s,sol,RP(x-4,ft,x+4,fy),0);});
  var bg=[];var win=RP(f>0?RR(R,10,20):RR(R,220,230),RR(R,40,50),f>0?RR(R,70,80):RR(R,280,290),RR(R,110,120));bg.push(poly(win));
  var wc=[(win[0][0]+win[1][0])/2,(win[0][1]+win[2][1])/2];bg.push([[wc[0],win[0][1]],[wc[0],win[2][1]]]);bg.push([[win[0][0],wc[1]],[win[1][0],wc[1]]]);behind(s,bg,sol);
  return room(s,R,fy,sol.concat([win]));});

S('Flat irons on a stove',['Heat One, Use One','Tuesday Ironing','Sad Irons in a Row','Hot Plate, Pressed Linen','Spit Test'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,178,182),st=RR(R,96,102),x0=RR(R,40,54),x1=300-x0+RR(R,-6,6);
  var irons=[];var n=3;for(var i=0;i<n;i++)irons.push(x0+30+i*(x1-x0-60)/(n-1)+RR(R,-4,4));
  irons.forEach(function(x,i){var d=i%2?f:-f,b=st-2,L=RR(R,44,50),h=RR(R,16,18);
    var body=[[x-d*L/2,b],[x+d*L/2,b],[x+d*L/2-d*6,b-h*0.6],[x+d*L*0.15,b-h],[x-d*L/2+4,b-h*0.9]];
    var hp=[[x-d*L*0.25,b-h*0.9],[x-d*L*0.2,b-h-14],[x+d*L*0.2,b-h-14],[x+d*L*0.22,b-h*0.85]];var o=sol.slice();
    LY(s,sol,[[x-d*L*0.2,b-h-14],[x-d*L*0.2,b-h-18],[x+d*L*0.2,b-h-18],[x+d*L*0.2,b-h-14]],1.2,0);LS(s,sol,hp);LY(s,sol,body,0);clipIn(s,[zz(Math.min(x-d*L/2,x+d*L/2),Math.max(x-d*L/2,x+d*L/2),b-h,b,2)],body,o);});
  var kx=f>0?x1-26:x0+26;
  var plate=RP(x0,st,x1,st+10);LY(s,sol,plate,1.6,0);var rings=[];[x0+50,x1-50].forEach(function(x){rings.push(poly(EP(x,st+5,18,3)));});
  var body2=RP(x0+6,st+10,x1-6,fy-14);var ovens=[RP(x0+18,st+22,150-6,fy-26),RP(150+6,st+22,x1-18,fy-26)];
  var o2=sol.slice();ovens.forEach(function(D){LY(s,sol,D,0);var mx=(D[0][0]+D[1][0])/2,my=(D[0][1]+D[2][1])/2;s.push(rect(mx-14,my-6,mx+14,my+6));s.push(rows(mx-12,mx+12,my-4,my+4,2));s.push([[D[1][0]-8,my-10],[D[1][0]-8,my+10]]);});
  LY(s,sol,body2,0);clipIn(s,[zz(x0+6,x1-6,st+10,fy-14,RR(R,8,9))],body2,o2);
  [x0+12,x1-12].forEach(function(x){LY(s,sol,[[x-6,fy-14],[x-4,fy],[x+4,fy],[x+6,fy-14]],0);});
  var pipe=[[150+f*80-6,st],[150+f*80-6,4],[150+f*80+6,4],[150+f*80+6,st]];LY(s,sol,pipe,0);behind(s,[zz(150+f*80-6,150+f*80+6,4,st,3)],sol.slice(0,-1));
  var bg=[];bg.push(brickS(4,6,296,fy-6,RR(R,18,22),RR(R,9,10)));behind(s,bg,sol);var fl=[];floorS(fl,R,fy,RI(R,12,16));behind(s,fl,sol);return s;});

S('Clothes horse by the fire',['Drying by the Hearth','Shirts on the Rails','Steam in the Parlour','Monday Washing','Airing the Linen'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),hx=150-f*RR(R,30,46),hw=RR(R,62,70),ht=RR(R,70,78);
  var rails=[ht,ht+30,ht+58];
  var items=[];var shirt=function(x,y,w){return [[x-w,y],[x-w-10,y+14],[x-w-4,y+18],[x-w+2,y+10],[x-w+2,y+48],[x+w-2,y+48],[x+w-2,y+10],[x+w+4,y+18],[x+w+10,y+14],[x+w,y],[x+4,y+2],[x,y+8],[x-4,y+2]];};
  var o=sol.slice();
  var sh=shirt(hx-hw*0.4,rails[0],16);DL(s,sol,sh,[[[hx-hw*0.4,rails[0]+8],[hx-hw*0.4,rails[0]+46]],[[hx-hw*0.4-2,rails[0]+16],[hx-hw*0.4+2,rails[0]+16]],[[hx-hw*0.4-2,rails[0]+28],[hx-hw*0.4+2,rails[0]+28]]],0);
  var tw=[[hx+hw*0.1,rails[0]],[hx+hw*0.85,rails[0]],[hx+hw*0.82,rails[0]+40],[hx+hw*0.12,rails[0]+40]];DL(s,sol,tw,[[[hx+hw*0.12,rails[0]+32],[hx+hw*0.82,rails[0]+32]],[[hx+hw*0.12,rails[0]+28],[hx+hw*0.82,rails[0]+28]]],0);
  var sk=[];for(var k=0;k<4;k++){var x=hx-hw*0.9+k*12;sk.push([[x,rails[2]],[x-2,rails[2]+22],[x+6,rails[2]+26],[x+8,rails[2]+22],[x+6,rails[2]]]);}sk.forEach(function(P){LY(s,sol,P,1.2,45);});
  var cl=[[hx+hw*0.3,rails[1]],[hx+hw*0.9,rails[1]],[hx+hw*0.85,rails[1]+56],[hx+hw*0.35,rails[1]+56]];DL(s,sol,cl,[rows(hx+hw*0.36,hx+hw*0.84,rails[1]+6,rails[1]+52,6)],0);
  rails.forEach(function(y){LY(s,sol,RP(hx-hw,y-2,hx+hw,y+1.5),0);});
  [hx-hw,hx-hw*0.05,hx+hw].forEach(function(x){LY(s,sol,RP(x-2.5,ht-8,x+2.5,fy),0);});
  var bx=150+f*RR(R,70,84),aw=RR(R,30,34),fl=[];for(var i=0;i<4;i++){var x2=bx-aw*0.6+i*aw*0.4,hh=RR(R,16,26);fl.push([x2-6,fy-20],[x2,fy-20-hh],[x2+3,fy-26],[x2+6,fy-20]);}LS(s,sol,fl);
  var grate=RP(bx-aw*0.8,fy-20,bx+aw*0.8,fy-10);LY(s,sol,grate,0);
  var box=archP(bx,fy-8,aw,RR(R,46,52));var bg=[];bg.push(box);A(bg,hatch(box,RR(R,2,2.4),f*60));var mx0=bx-aw-22,mx1=bx+aw+22,my=RR(R,88,96);
  var shelf=RP(mx0-8,my,mx1+8,my+7);bg.push(poly(shelf));A(bg,hatch(shelf,1.4,0));bg.push(rect(mx0,my+7,mx1,fy-8));bg.push(brickS(mx0,my+7,mx1,fy-8,RR(R,12,14),RR(R,6,7)));
  bg.push(rect(bx-10,my-30,bx+10,my));bg.push(arc(bx-26,my,8,14,PI,TAU));behind(s,bg,sol);
  return room(s,R,fy,sol.concat([RP(mx0,my,mx1,fy-8)]));});

S('Carpet beater and rug on a line',['Spring Cleaning Day','Dust in the Sunlight','Wicker Pretzel','Beat It Twice','Turkey Red on the Line'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,166,172),ly=RR(R,44,52),p0=RR(R,14,22),p1=300-RR(R,14,22),rx0=RR(R,70,86),rx1=RR(R,216,232),rh=RR(R,82,92);
  var bx=150+f*RR(R,20,40),bb=gy-2,bh=[bx-f*30,gy-96];
  var c=[bx-f*10,bb-92],ros=[],ros2=[];for(var q=0;q<=90;q++){var th=q/90*PI,rr=30*Math.abs(Math.cos(1.5*th*2))+6;var an=th*2-PI/2;ros.push([c[0]+Math.cos(an)*rr,c[1]+Math.sin(an)*rr]);ros2.push([c[0]+Math.cos(an)*(rr-4),c[1]+Math.sin(an)*(rr-4)]);}
  var o0=sol.slice();behind(s,[ros2],o0);LY(s,sol,ros,0);limb(s,sol,[[bx,bb],[bx-f*4,bb-30],[bx-f*8,bb-58]],2.6,2,0);
  var rug=[[rx0,ly]].concat(wave(rx0,rx1,ly,1,20,0).slice(1)).concat([[rx1,ly],[rx1+2,ly+rh],[rx0-2,ly+rh]]);
  var dz=[];var mx=(rx0+rx1)/2,my=ly+rh/2;for(var d=1;d<=3;d++){var w=d*18,h=d*12;dz.push(poly([[mx-w,my],[mx,my-h],[mx+w,my],[mx,my+h]]));}
  dz.push(rect(rx0+8,ly+8,rx1-8,ly+rh-8));dz.push(rect(rx0+14,ly+14,rx1-14,ly+rh-14));var zg=[];for(var x=rx0+14;x<rx1-14;x+=8)zg.push([x,ly+8],[x+4,ly+14]);dz.push(zg);
  var fr=[];for(var x2=rx0;x2<=rx1;x2+=4)fr.push([x2,ly+rh],[x2+1,ly+rh+8],[x2+2,ly+rh]);var o=sol.slice();
  behind(s,[fr],o);DL(s,sol,rug,dz,0);clipIn(s,hatch(poly([[mx-18,my],[mx,my-12],[mx+18,my],[mx,my+12]]),1.4,45),rug,o);
  var back=[[rx0,ly],[rx0+6,ly-6],[rx1+6,ly-6],[rx1,ly]];LY(s,sol,back,1.6,0);
  [p0,p1].forEach(function(x){LY(s,sol,RP(x-3,ly-10,x+3,gy+4),0);LY(s,sol,RP(x-12,ly-14,x+12,ly-10),0);});
  behind(s,[[[p0,ly-2],[p1,ly-2]]],sol);
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,5,R));var hx=f>0?RR(R,230,260):RR(R,40,70);var hs=[[hx-40,gy],[hx-40,gy-50],[hx,gy-74],[hx+40,gy-50],[hx+40,gy]];bg.push(hs);H(bg,hs,3,f*30);bg.push(rect(hx-8,gy-28,hx+8,gy));
  return fin(s,R,bg,sol,gy-2);});

S('Tiffin carrier',['Lunch in Four Tiers','Dal, Rice, Sabzi','Steel Tower','Delivered by Noon','Clip and Carry'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,100,106),cx=150+f*RR(R,0,20),b=RR(R,172,176),w=RR(R,34,38),n=4,th=RR(R,22,25);
  var lid=b-n*th;var hd=[[cx-w-6,b-8],[cx-w-6,lid-34],[cx+w+6,lid-34],[cx+w+6,b-8]];
  var hp=tube([[cx-w-6,lid-12],[cx-w-6,lid-34],[cx-w*0.4,lid-44],[cx+w*0.4,lid-44],[cx+w+6,lid-34],[cx+w+6,lid-12]],function(){return 2;});LY(s,sol,hp.P,0);
  [-1,1].forEach(function(sd){LY(s,sol,RP(cx+sd*(w+3)-3,lid-12,cx+sd*(w+3)+3,b-6),0);});
  var o=sol.slice();
  for(var i=0;i<n;i++){var y=b-i*th,P=[[cx-w,y-th+2],[cx-w,y]].concat(arc(cx,y,w,w*0.22,PI,0).reverse().reverse().reverse()).concat([[cx+w,y],[cx+w,y-th+2]]);P=[[cx-w,y-th+2],[cx-w,y]].concat(arc(cx,y,w,w*0.22,PI,0).reverse()).concat([[cx+w,y-th+2]]);
    var ridge=arc(cx,y-th+4,w,w*0.22,0,PI);LY(s,sol,P,0);clipIn(s,hatch(RP(f>0?cx+w*0.4:cx-w,y-th,f>0?cx+w:cx-w*0.4,y+10),2,90),P,o);behind(s,[ridge],o);}
  var top=EP(cx,lid+2,w,w*0.22);LY(s,sol,top,0);var knob=EP(cx,lid-4,6,3);LY(s,sol,knob,1,0);
  var leaf=lens([cx-f*(w+90),b+10],[cx+f*(w+70),b-6],26);var o2=sol.slice();LY(s,sol,leaf,0);var vv=[];var a=[cx-f*(w+90),b+10],z=[cx+f*(w+70),b-6];for(var k=1;k<10;k++){var m=lerp(a,z,k/10);vv.push(m,[m[0]+f*8,m[1]-18],m,[m[0]+f*8,m[1]+18],m);}clipIn(s,[[a].concat(vv).concat([z])],leaf,o2);
  var cup=[cx-f*(w+60),b-10];LY(s,sol,[[cup[0]-12,cup[1]-26],[cup[0]-9,cup[1]],[cup[0]+9,cup[1]],[cup[0]+12,cup[1]-26]],0);behind(s,[steam(cup[0]-3,cup[1]-28,24,0),steam(cup[0]+4,cup[1]-28,20,1.4)],sol);
  return wallT(s,R,ty,sol);});

S('Sake set on a tray',['Warm Flask, Small Cups','Pour for the Other','Plum Branch Tray','Winter Evening Ritual','Two Cups Waiting'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,104,110),cx=150-f*RR(R,20,36),b=RR(R,152,158);
  var fl=vaseP(cx,b,[[0,14],[4,20],[30,24],[46,18],[58,9],[70,6],[76,8]]);var o=sol.slice();
  var bands=[[[cx-23,b-24],[cx+23,b-24]],[[cx-21,b-36],[cx+21,b-36]]];var dec=[];for(var k=0;k<3;k++){var x=cx-12+k*12,y=b-30;dec.push(scallop(x,y,4,4,5,0.4));}
  DL(s,sol,fl,bands.concat(dec),0);clipIn(s,[zz(cx+f*8,cx+f*24,b-60,b,2.2)],fl,o);LY(s,sol,EP(cx,b-76,8,2.4),0);
  [[cx+f*48,b-2],[cx+f*84,b+8]].forEach(function(c){var x=c[0],y=c[1],P=[[x-12,y-18],[x-9,y-4]].concat(arc(x,y-4,9,3,PI,0).reverse()).concat([[x+9,y-4],[x+12,y-18]]);P=[[x-12,y-18],[x-9,y-3],[x+9,y-3],[x+12,y-18]];LY(s,sol,EP(x,y-18,12,3.6),0);DL(s,sol,P,[[[x-10,y-12],[x+10,y-12]]],0);LY(s,sol,EP(x,y-2,8,2),0);});
  var tray=[[cx-f*70,b+16],[cx+f*130,b+16],[cx+f*118,b-12],[cx-f*58,b-12]];var o2=sol.slice();LY(s,sol,tray,0);clipIn(s,[rows(Math.min(cx-f*70,cx+f*130),Math.max(cx-f*70,cx+f*130),b-10,b+14,RR(R,6,7))],tray,o2);
  LY(s,sol,[[cx-f*70,b+16],[cx-f*70,b+24],[cx+f*130,b+24],[cx+f*130,b+16]],1.6,0);
  var br=[[f>0?296:4,RR(R,20,34)],[cx+f*100,RR(R,36,46)],[cx+f*40,RR(R,30,40)]],bc=curve(br,6);
  for(var bl=0;bl<RI(R,5,7);bl++){var p=bc[Math.floor(RR(R,0.1,0.95)*bc.length)],pc=[p[0]+RR(R,-6,6),p[1]+RR(R,-6,6)],P2=[];for(var q=0;q<=10;q++){var a=q/10*TAU,r=q%2?3:7;P2.push([pc[0]+Math.cos(a)*r,pc[1]+Math.sin(a)*r]);}LY(s,sol,P2,0);}
  var B=tube(bc,function(u){return 3.4-u*2;});LY(s,sol,B.P,1.6,40);
  return wallT(s,R,ty,sol);});


// ---- batch 33 chunk C: tools, machines, vehicles, places ----
S('Matcha bowl and whisk',['Whisked to Foam','Bamboo Tines','Ninety Strokes','Green Before Noon','Tea Room Quiet'],function(R){
  var s=[],sol=[],f=sgn(R),ty=RR(R,104,110),cx=150-f*RR(R,24,36),b=RR(R,170,176),rx=RR(R,52,58),h=RR(R,44,50);
  var froth=EP(cx,b-h,rx*0.88,rx*0.22);var o=sol.slice();var bub=[];for(var i=0;i<12;i++){var x=cx+RR(R,-rx*0.7,rx*0.7),y=b-h+RR(R,-rx*0.12,rx*0.12);bub.push(poly(EP(x,y,RR(R,1.5,3),1.2)));}
  behind(s,bub.concat([spiral(cx,b-h,1,rx*0.5,3)].map(function(sp){return sp.map(function(p){return [p[0],b-h+(p[1]-b+h)*0.25];});})),o);LY(s,sol,froth,0);LY(s,sol,EP(cx,b-h,rx,rx*0.26),0);
  var bowl=[[cx-rx,b-h]].concat(cubic([cx-rx,b-h],[cx-rx*1.02,b-h*0.4],[cx-rx*0.7,b-4],[cx-rx*0.4,b-4],8).slice(1)).concat([[cx+rx*0.4,b-4]]).concat(cubic([cx+rx*0.4,b-4],[cx+rx*0.7,b-4],[cx+rx*1.02,b-h*0.4],[cx+rx,b-h],8).slice(1));
  var glaze=[];for(var g=0;g<6;g++){var x0=cx-rx*0.9+g*rx*0.36;glaze.push([[x0,b-h+4],[x0+RR(R,-4,4),b-h*0.5+RR(R,-6,6)],[x0+RR(R,-2,2),b-h*0.2]]);}
  DL(s,sol,bowl,glaze.map(function(p){return curve(p,4);}),0);clipIn(s,hatch(RP(f>0?cx+rx*0.3:cx-rx,b-h,f>0?cx+rx:cx-rx*0.3,b),1.8,f*70),bowl,o);
  LY(s,sol,[[cx-rx*0.35,b-4],[cx-rx*0.38,b+2],[cx+rx*0.38,b+2],[cx+rx*0.35,b-4]],0);
  var wx=cx+f*(rx+RR(R,44,54)),wb=b-4;
  var tines=[];for(var k=0;k<=14;k++){var t=k/14,a=PI+t*PI;tines.push([wx,wb-50],[wx+Math.cos(a)*18,wb-30+Math.sin(a)*-16],[wx+Math.cos(a)*12,wb-8]);}
  var bulb=[[wx-6,wb-50]].concat(cubic([wx-6,wb-50],[wx-24,wb-44],[wx-22,wb-6],[wx,wb-4],8).slice(1)).concat(cubic([wx,wb-4],[wx+22,wb-6],[wx+24,wb-44],[wx+6,wb-50],8).slice(1));
  DL(s,sol,bulb,[tines],0);var hd=[[wx-6,wb-50],[wx-6,wb-96],[wx+6,wb-96],[wx+6,wb-50]];DL(s,sol,hd,[[[wx-6,wb-64],[wx+6,wb-64]],[[wx-6,wb-80],[wx+6,wb-80]]],0);
  var sc=[[cx-f*(rx+10),b+2],[cx-f*(rx+86),b-14]];limb(s,sol,sc,2.2,2.6,0);
  var cdx=cx-f*(rx+56),cad=vaseP(cdx,b-6,[[0,15],[20,17],[30,15]]);LY(s,sol,EP(cdx,b-36,15,4),0);LY(s,sol,cad,0);clipIn(s,[zz(cdx-15,cdx+15,b-36,b-6,2.4)],cad,[]);
  var mat=[[4,b+14],[296,b+14]];
  return wallT(s,R,ty,sol);});

S('Dress form in a tailor\'s shop',['Pinned to Fit','Half a Jacket','Chalk and Calico','Third Fitting','Measure Twice'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),cx=150-f*RR(R,30,46),top=RR(R,30,36);
  var tape=curve([[cx-26,top+30],[cx-8,top+40],[cx+20,top+36],[cx+30,top+60],[cx+24,top+100]],6);var TT=tube(tape,function(){return 2.4;});var o=sol.slice();behind(s,bands(TT,3),o);LY(s,sol,TT.P,0);
  var pins=[];for(var p=0;p<5;p++){var py=top+50+p*12,px=cx+RR(R,-18,18);pins.push([[px,py],[px+f*8,py-3]]);pins.push(poly(EP(px+f*9,py-3,1.4,1.4)));}A(s,pins);
  var jk=[[cx-8,top+26],[cx-32,top+34],[cx-34,top+90],[cx-10,top+96],[cx-2,top+60]];LY(s,sol,jk,1.6,f*70);
  var torso=[[cx-10,top],[cx+10,top],[cx+10,top+10],[cx+34,top+20],[cx+38,top+44],[cx+30,top+68],[cx+36,top+100],[cx+30,top+112],[cx-30,top+112],[cx-36,top+100],[cx-30,top+68],[cx-38,top+44],[cx-34,top+20],[cx-10,top+10]];torso=blob(torso,4);
  var seam=[[[cx,top+12],[cx-2,top+112]],quad([cx-20,top+22],[cx-14,top+60],[cx-22,top+110],8),quad([cx+20,top+22],[cx+14,top+60],[cx+22,top+110],8)];
  DL(s,sol,torso,seam,0);LY(s,sol,EP(cx,top-2,8,3),0);
  LY(s,sol,RP(cx-3,top+112,cx+3,fy-20),0);[[-1],[0],[1]].forEach(function(q){LS(s,sol,[[cx,fy-20],[cx+q[0]*30,fy]]);});
  var tb=[150+f*30,fy-60],tw=RR(R,90,100);var tbl=RP(Math.min(tb[0],tb[0]+f*tw),tb[1],Math.max(tb[0],tb[0]+f*tw),tb[1]+8);
  var sc=[tb[0]+f*30,tb[1]-4];LY(s,sol,EP(sc[0]-6,sc[1]-2,5,3),0);LY(s,sol,EP(sc[0]+2,sc[1]-2,5,3),0);LY(s,sol,[[sc[0]+4,sc[1]-4],[sc[0]+f*30,sc[1]-10],[sc[0]+4,sc[1]]],0);
  var cl=[[tb[0]+f*8,tb[1]],[tb[0]+f*14,tb[1]-10],[tb[0]+f*(tw-6),tb[1]-12],[tb[0]+f*(tw-2),tb[1]]];DL(s,sol,cl,[[[tb[0]+f*20,tb[1]-6],[tb[0]+f*(tw-20),tb[1]-8]]],0);
  LY(s,sol,tbl,1.6,0);[tb[0]+f*6,tb[0]+f*(tw-6)].forEach(function(x){LY(s,sol,RP(x-3,tb[1]+8,x+3,fy),0);});
  var sh=[];var sx0=f>0?RR(R,170,180):4,sx1=f>0?296:RR(R,120,130);for(var r=0;r<3;r++){var y=30+r*30;sh.push([[sx0,y],[sx1,y]]);for(var b2=sx0+4;b2<sx1-14;b2+=RR(R,14,20)){sh.push(rect(b2,y-24,b2+RR(R,9,13),y));}}
  behind(s,sh,sol);return room(s,R,fy,sol.concat([RP(Math.min(sx0,sx1),4,Math.max(sx0,sx1),92)]));});

S('Copper alembic still',['Swan Neck to the Worm','Heart of the Run','Copper and Fire','Slow Drip, Clear Spirit','Distillery Corner'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),cx=150-f*RR(R,50,62),fb=fy-RR(R,40,46);
  var pot=vaseP(cx,fb,[[0,30],[10,44],[34,48],[54,40],[66,22],[74,12],[80,12]]);var o=sol.slice();
  var riv=[];[[18,46],[44,46],[60,32]].forEach(function(q){var row=[];for(var x=-q[1]+4;x<q[1]-2;x+=6)row.push([cx+x,fb-q[0]],[cx+x+3,fb-q[0]-1.5],[cx+x+6,fb-q[0]]);riv.push(row);});
  var hel=blob([[cx-14,fb-80],[cx-18,fb-96],[cx,fb-106],[cx+18,fb-96],[cx+14,fb-80]],4);
  var tub=[150+f*62,fy],tw=RR(R,34,38),th=RR(R,72,80);
  var neck=tube(curve([[cx+f*8,fb-100],[cx+f*50,fb-110],[tub[0]-f*20,fb-90],[tub[0]-f*4,fy-th+8]],6),function(u){return 5-u*2.5;});
  LY(s,sol,neck.P,0);LY(s,sol,hel,0);DL(s,sol,pot,riv,0);clipIn(s,hatch(RP(f>0?cx+18:cx-50,fb-80,f>0?cx+50:cx-18,fb),1.8,90),pot,o);
  var jug=[tub[0]+f*(tw+22),fy];LY(s,sol,[[tub[0]+f*tw,fy-22],[jug[0],fy-22],[jug[0],fy-18],[tub[0]+f*tw,fy-18]],0);
  var jp=vaseP(jug[0]+f*10,fy,[[0,12],[20,14],[30,8],[36,5],[40,6]]);LY(s,sol,jp,0);LS(s,sol,[[jug[0]+f*2,fy-17],[jug[0]+f*6,fy-30]]);
  var barrel=[[tub[0]-tw,fy-th],[tub[0]-tw-4,fy-th*0.5],[tub[0]-tw,fy],[tub[0]+tw,fy],[tub[0]+tw+4,fy-th*0.5],[tub[0]+tw,fy-th]];var bh=[[[tub[0]-tw-2,fy-th*0.2],[tub[0]+tw+2,fy-th*0.2]],[[tub[0]-tw-2,fy-th*0.8],[tub[0]+tw+2,fy-th*0.8]]];
  var st=[];for(var x2=tub[0]-tw+8;x2<tub[0]+tw;x2+=10)st.push([[x2,fy-th],[x2,fy]]);DL(s,sol,barrel,bh.concat(st),0);LY(s,sol,EP(tub[0],fy-th,tw,5),0);
  var furn=RP(cx-58,fb,cx+58,fy);var door=archP(cx,fy-4,16,14);var fl=[];for(var i=0;i<3;i++){var x3=cx-8+i*8;fl.push([x3-4,fy-4],[x3,fy-18-RR(R,0,8)],[x3+4,fy-4]);}LS(s,sol,fl);LY(s,sol,door,0);
  DL(s,sol,furn,[brickS(cx-58,fb,cx+58,fy,RR(R,13,15),RR(R,7,8))],0);
  var bg=[];bg.push(rows(4,296,8,fy-8,RR(R,8,9.5)));var sh=RP(150+f*20,40,150+f*140,46);bg.push(poly(sh));for(var b2=0;b2<4;b2++){var bx=150+f*(30+b2*26);bg.push(vaseP(bx,40,[[0,8],[14,8],[20,3],[26,3]]));}
  behind(s,bg,sol);var flr=[];floorS(flr,R,fy,RI(R,12,16));behind(s,flr,sol);return s;});

S('Basket wine press',['Free Run First','Turn of the Ratchet','Harvest Night','Must in the Tray','Slats and Staves'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),cx=150+RR(R,-20,20),tb=fy-RR(R,30,34),bw=RR(R,46,50),bh=RR(R,58,64);
  var pail=[cx+f*(bw+32),fy];var P1=[[pail[0]-16,fy-30],[pail[0]-13,fy],[pail[0]+13,fy],[pail[0]+16,fy-30]];LY(s,sol,EP(pail[0],fy-30,16,4),0);DL(s,sol,P1,[[[pail[0]-15,fy-20],[pail[0]+15,fy-20]],[[pail[0]-14,fy-8],[pail[0]+14,fy-8]]],0);
  LS(s,sol,curve([[cx+f*(bw+10),tb+4],[cx+f*(bw+20),tb+10],[pail[0],fy-28]],4));
  var lev=[[cx,tb-bh-30],[cx+f*70,tb-bh-46]];limb(s,sol,lev,2.6,2.2,0);LY(s,sol,RP(cx-10,tb-bh-38,cx+10,tb-bh-22),0);
  var scr=RP(cx-5,tb-bh-80,cx+5,tb-bh-22);DL(s,sol,scr,[zz(cx-5,cx+5,tb-bh-80,tb-bh-22,2)].map(function(z){return z;}),0);
  var beam=RP(cx-bw-14,tb-bh-16,cx+bw+14,tb-bh-4);LY(s,sol,beam,1.6,0);
  var o=sol.slice();var sl=[];for(var x=cx-bw+6;x<cx+bw;x+=7)sl.push([[x,tb-bh],[x,tb-4]]);var hp=[[[cx-bw,tb-bh*0.3],[cx+bw,tb-bh*0.3]],[[cx-bw,tb-bh*0.75],[cx+bw,tb-bh*0.75]]];
  var bk=RP(cx-bw,tb-bh,cx+bw,tb-4);DL(s,sol,bk,sl.concat(hp),0);LY(s,sol,EP(cx,tb-bh,bw,5),0);
  var tray=[[cx-bw-20,tb-8],[cx+bw+20,tb-8],[cx+bw+14,tb+6],[cx-bw-14,tb+6]];LY(s,sol,tray,0);LY(s,sol,[[cx+f*(bw+14),tb-4],[cx+f*(bw+28),tb],[cx+f*(bw+26),tb+6],[cx+f*(bw+12),tb+4]],0);
  [cx-bw,cx+bw].forEach(function(x){LY(s,sol,RP(x-5,tb+6,x+5,fy),0);});
  var bar=[];var bx0=cx-f*(bw+50);for(var k=0;k<2;k++){var x2=bx0-f*k*60,y2=fy-4;bar.push(ellipse(x2,y2-24,22,26));bar.push(ellipse(x2,y2-24,16,20));bar.push(ellipse(x2,y2-24,5,5));}
  var vis=[];for(var v=0;v<3;v++){var gx=cx-f*(bw+10)-f*v*18,gy=fy-6;vis.push(poly(EP(gx,gy,5,5)));}
  behind(s,bar.concat(vis),sol);
  var bg=[];bg.push(brickS(4,6,296,fy-6,RR(R,16,20),RR(R,8,9)));var arch=archP(150,fy-6,RR(R,100,120),RR(R,60,80));bg.push(arch);behind(s,bg,sol);
  var flr=[];floorS(flr,R,fy,RI(R,12,16));behind(s,flr,sol);return s;});

S('Fly rod and creel',['Morning Rise','Willow Basket, Cane Rod','Two Brown Trout','Dry Fly, Low Water','Lunch on the Bank'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,124,130),cx=150-f*RR(R,40,54),b=RR(R,178,184);
  var cw=RR(R,44,48),ch=RR(R,46,52);
  var trout=fishP([cx+f*(cw+70),b-10],[cx+f*(cw+12),b-14],12,0.5);var o=sol.slice();var spots=[];for(var i=0;i<8;i++){var x=cx+f*(cw+RR(R,24,60)),y=b-12+RR(R,-4,3);spots.push(poly(EP(x,y,1.3,1.3)));}
  eye(s,cx+f*(cw+62),b-13,1.6);DL(s,sol,trout.P,spots,0);var tt=tailF([cx+f*(cw+12),b-14],-f,0,14);LY(s,sol,tt,0);
  var lid=[[cx-cw,b-ch],[cx-cw+4,b-ch-12],[cx+cw-4,b-ch-12],[cx+cw,b-ch]];var hole=EP(cx+f*cw*0.4,b-ch-6,8,3);LY(s,sol,hole,1.2,0);
  var wv=[];for(var y=b-ch-10;y<b-ch;y+=3)wv.push(wave(cx-cw+4,cx+cw-4,y,1,5,y));DL(s,sol,lid,wv,0);
  var bask=[[cx-cw,b-ch],[cx-cw+4,b],[cx+cw-4,b],[cx+cw,b-ch]];var weave=[],d=1;for(var y2=b-ch+4;y2<b;y2+=4.5){var row=[];for(var x2=cx-cw;x2<=cx+cw;x2+=6)row.push([x2,y2],[x2+3,y2+2.2]);if(d<0)row.reverse();A(weave,row);d=-d;}
  DL(s,sol,bask,[weave],0);var strap=curve([[cx-cw+6,b-ch-8],[cx-cw+16,b-ch-26],[cx+cw-16,b-ch-26],[cx+cw-6,b-ch-8]],6);var ST=tube(strap,function(){return 2.2;});LY(s,sol,ST.P,0);
  var rb=[cx-f*(cw+30),b+4],rt=[f>0?296:4,RR(R,40,54)];var rod=tube([rb,lerp(rb,rt,0.5),rt],function(u){return 2.8-u*2.2;});
  var reel=EP(rb[0]+f*18,rb[1]-6,9,9);var o2=sol.slice();behind(s,[spiral(rb[0]+f*18,rb[1]-6,1,6,2)],o2);LY(s,sol,reel,0);
  var grip=lens(rb,lerp(rb,rt,0.1),3.6);DL(s,sol,grip,[zz(rb[0],lerp(rb,rt,0.1)[0],rb[1]-12,rb[1]+4,2)].map(function(z){return z;}).slice(0,0),0);LY(s,sol,rod.P,0);
  LS(s,sol,curve([rt,[rt[0]-f*30,rt[1]+40],[150,gy-10],[150-f*80,gy+6]],8));
  var net=[[150+f*110,b],[150+f*92,b-56]];limb(s,sol,net,1.8,1.6,0);var nr=EP(150+f*84,b-70,11,14);var o3=sol.slice();behind(s,[zz(150+f*73,150+f*95,b-84,b-56,4)],o3);LY(s,sol,nr,0);
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(tufts(4,296,gy,RR(R,5,8),R));bg.push(rows(4,296,gy+4,196,RR(R,6,7)));
  var rv=[[4,gy-30],[296,gy-30]];bg.push(rv);bg.push(waterS(R,4,296,gy-26,gy-4,5,1));for(var t2=0;t2<RI(R,3,5);t2++){var tx=RR(R,10,290);bg.push(rush(tx,gy-30,RR(R,20,40),RR(R,-6,6)));}
  hills(bg,R,gy-32,RR(R,18,28),RR(R,3.8,4.4));return fin(s,R,bg,sol,gy-36);});

S('Skittle alley',['Nine Pins Standing','Back Room of the Inn','Alley Cat','All Down','Chalk the Score'],function(R){
  var s=[],sol=[],f=sgn(R),vx=150+RR(R,-14,14),vy=RR(R,70,78),ey=RR(R,104,110),fy=196;
  var pinsY=ey+4;var pp=[];[[0,0],[-1,1],[1,1],[-2,2],[0,2],[2,2],[-1,3],[1,3],[0,4]].forEach(function(q){pp.push([vx+q[0]*7,pinsY-q[1]*3.2]);});
  pp.sort(function(a,b){return b[1]-a[1];});pp.forEach(function(p){var P=vaseP(p[0],p[1],[[0,2.4],[6,3],[11,1.6],[14,2.2],[17,1.6]]);LY(s,sol,P,0);});
  var ball=EP(vx+f*30,178,16,16);var o=sol.slice();behind(s,[arc(vx+f*30,178,16,6,0.3,PI-0.3),poly(EP(vx+f*34,172,2,2)),poly(EP(vx+f*26,172,2,2))],o);LY(s,sol,ball,0);
  var lw0=vx-RR(R,90,100),lw1=vx+RR(R,90,100),ew0=vx-34,ew1=vx+34;
  var lane=[[lw0,fy],[ew0,ey],[ew1,ey],[lw1,fy]];var bd=[];for(var i=1;i<8;i++){var t=i/8;bd.push([[lw0+(lw1-lw0)*t,fy],[ew0+(ew1-ew0)*t,ey]]);}for(var j=1;j<6;j++){var y=ey+(fy-ey)*Math.pow(j/6,1.6);bd.push([[lw0+(ew0-lw0)*(fy-y)/(fy-ey),y],[lw1+(ew1-lw1)*(fy-y)/(fy-ey),y]]);}
  DL(s,sol,lane,bd,0);
  var back=RP(ew0-8,ey-40,ew1+8,ey);var cush=[];for(var r=0;r<4;r++)cush.push([[ew0-8,ey-8-r*8],[ew1+8,ey-8-r*8]]);DL(s,sol,back,cush,0);
  var lamp=[vx,RR(R,24,30)];LY(s,sol,[[lamp[0]-16,lamp[1]+12],[lamp[0]-6,lamp[1]],[lamp[0]+6,lamp[1]],[lamp[0]+16,lamp[1]+12]],1.4,0);LS(s,sol,[[lamp[0],4],[lamp[0],lamp[1]]]);
  var lw=[[4,4],[ew0-8,ey-40],[ew0-8,ey],[lw0,fy],[4,fy]],rw=[[296,4],[ew1+8,ey-40],[ew1+8,ey],[lw1,fy],[296,fy]];
  var bg=[];var pl=[];for(var k=0;k<16;k++){var t2=k/16;pl.push([[4+(ew0-8-4)*t2,4+(ey-40-4)*t2],[4+(ew0-8-4)*t2,fy-(fy-ey)*t2]]);pl.push([[296-(296-ew1-8)*t2,4+(ey-40-4)*t2],[296-(296-ew1-8)*t2,fy-(fy-ey)*t2]]);}
  var bench=[[4,150],[lw0+10,150]];pl.push(bench);
  var sb=RP(f>0?ew1+30:ew0-70,ey-60,f>0?ew1+70:ew0-30,ey-26);pl.push(poly(sb));pl.push(rows(sb[0][0]+4,sb[1][0]-4,sb[0][1]+5,sb[2][1]-4,5));
  A(bg,pl);bg.push(lw);bg.push(rw);behind(s,bg,sol);
  var ceil=[[ew0-8,ey-40],[ew1+8,ey-40]];behind(s,[ceil,rows(ew0-8,ew1+8,6,ey-42,6)],sol);return s;});

S('Dragline excavator',['Walking Giant','Bucket Down the Bench','Strip Mine Morning','Four Hundred Tons Turning','Cable and Boom'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,148,154),cx=150-f*RR(R,60,76);
  var tip=[cx+f*RR(R,150,164),RR(R,22,30)],bb=[cx+f*30,gy-34];
  var bk=[tip[0]-f*RR(R,10,24),gy+RR(R,10,18)];var bucket=[[bk[0]-f*16,bk[1]-14],[bk[0]+f*18,bk[1]-14],[bk[0]+f*22,bk[1]+6],[bk[0]-f*12,bk[1]+8]];
  LY(s,sol,bucket,0);behind(s,[comb(bk[0]-12,bk[0]+12,bk[1]+8,-4,6)],sol.slice(0,-1));
  LS(s,sol,[[tip[0],tip[1]],[bk[0],bk[1]-20],[bk[0]-f*16,bk[1]-14]]);LS(s,sol,[[bk[0],bk[1]-20],[bk[0]+f*18,bk[1]-14]]);LS(s,sol,[[cx+f*40,gy-44],[bk[0]-f*16,bk[1]-6]]);
  var ux=tip[0]-bb[0],uy=tip[1]-bb[1],L=Math.hypot(ux,uy);ux/=L;uy/=L;var nx=-uy,ny=ux,w=7;
  var b1=[bb[0]+nx*w,bb[1]+ny*w],b2=[bb[0]-nx*w,bb[1]-ny*w],t1=[tip[0]+nx*2,tip[1]+ny*2],t2=[tip[0]-nx*2,tip[1]-ny*2];
  var lat=[b1];for(var i=1;i<=16;i++){var t=i/16;lat.push(i%2?lerp(b2,t2,t):lerp(b1,t1,t));}var BM=[b1,t1,t2,b2];DL(s,sol,BM,[lat],0);LY(s,sol,EP(tip[0],tip[1],5,5),0);
  var mast=[cx-f*10,gy-110];LS(s,sol,[mast,tip]);LS(s,sol,[mast,[cx-f*60,gy-50]]);limb(s,sol,[[cx-f*4,gy-56],mast],3,2,0);
  var cab=RP(cx-56,gy-60,cx+56,gy-18);var o=sol.slice();var win=[RP(cx+f*30-10,gy-54,cx+f*30+10,gy-42)];
  var ribs=[];for(var x=cx-50;x<cx+50;x+=8)ribs.push([[x,gy-58],[x,gy-22]]);LY(s,sol,win[0],0);DL(s,sol,cab,ribs,0);
  var roof=[[cx-58,gy-60],[cx-50,gy-70],[cx+50,gy-70],[cx+58,gy-60]];LY(s,sol,roof,1.6,0);
  var tub=EP(cx,gy-10,72,10);LY(s,sol,RP(cx-40,gy-18,cx+40,gy-10),1.6,0);LY(s,sol,tub,0);
  var shoe=RP(cx-f*60-30,gy-24,cx-f*60+30,gy-4);LY(s,sol,shoe,1.8,90);
  var bg=[];var bench=[[4,gy],[cx+f*90,gy],[cx+f*96,gy+18],[f>0?296:4,gy+18]];bg.push(bench);bg.push(rows(4,296,gy+22,196,RR(R,6,7)));
  var spoil=[];for(var k=0;k<3;k++){var sx=cx-f*(60+k*60),sh=RR(R,30,50);spoil.push([[sx-50,gy],[sx,gy-sh],[sx+50,gy]]);}spoil.forEach(function(P){bg.push(P);A(bg,hatch(P,RR(R,3.4,4),RR(R,40,70)*f));});
  gnd(bg,R,gy,RR(R,4.4,5.2));return fin(s,R,bg,sol,gy-2);});

S('Bucket wheel excavator',['Biggest Machine on Earth','Teeth on the Wheel','Lignite Face','Slow Bite','Conveyor to the Horizon'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,158,164),wc=[150+f*RR(R,88,100),RR(R,74,84)],wr=RR(R,40,44);
  var bks=[];for(var i=0;i<12;i++){var a=i*TAU/12+R()*0.2,p=[wc[0]+Math.cos(a)*wr,wc[1]+Math.sin(a)*wr],a2=a+0.35;var q=[wc[0]+Math.cos(a2)*(wr+12),wc[1]+Math.sin(a2)*(wr+12)],r2=[wc[0]+Math.cos(a+0.5)*wr,wc[1]+Math.sin(a+0.5)*wr];bks.push([p,q,r2]);}
  bks.forEach(function(B){LY(s,sol,[B[0],B[1],[B[1][0]+(B[2][0]-B[0][0])*0.3,B[1][1]+(B[2][1]-B[0][1])*0.3],B[2]],1.2,0);});
  wheelL(s,sol,wc[0],wc[1],wr,12);
  var mc=[150-f*30,gy-60];var ux=wc[0]-mc[0],uy=wc[1]-mc[1],L=Math.hypot(ux,uy);ux/=L;uy/=L;var nx=-uy,ny=ux;
  var bm=[[mc[0]+nx*9,mc[1]+ny*9],[wc[0]+nx*7,wc[1]+ny*7],[wc[0]-nx*7,wc[1]-ny*7],[mc[0]-nx*9,mc[1]-ny*9]];var lat=[bm[0]];for(var k=1;k<=14;k++)lat.push(k%2?lerp(bm[3],bm[2],k/14):lerp(bm[0],bm[1],k/14));DL(s,sol,bm,[lat],0);
  var cw=[150-f*130,gy-80];LS(s,sol,[[150-f*20,gy-110],wc]);LS(s,sol,[[150-f*20,gy-110],cw]);
  var cwb=RP(cw[0]-18,cw[1]-10,cw[0]+18,cw[1]+16);LY(s,sol,cwb,2,0);var cbm=[[150-f*30,gy-66],[cw[0],cw[1]],[cw[0],cw[1]+10],[150-f*30,gy-54]];LY(s,sol,cbm,0);
  var mast=[[150-f*24,gy-62],[150-f*20,gy-112],[150-f*16,gy-62]];LY(s,sol,mast,0);
  var house=RP(150-f*4-34,gy-74,150-f*4+34,gy-38);var o=sol.slice();LY(s,sol,RP(150-30,gy-70,150-18,gy-62),0);DL(s,sol,house,[rows(150-f*4-32,150-f*4+32,gy-68,gy-42,6)],0);
  var turn=EP(150,gy-34,46,7);LY(s,sol,turn,0);
  [150-60,150+60].forEach(function(x){var C=[[x-34,gy-24],[x+34,gy-24],[x+40,gy-12],[x+34,gy],[x-34,gy],[x-40,gy-12]];var o2=sol.slice();LY(s,sol,C,0);clipIn(s,[zz(x-38,x+38,gy-24,gy,4)],C,o2);});
  LY(s,sol,RP(150-80,gy-34,150+80,gy-26),1.6,0);
  var bg=[];var face=[[wc[0]-f*10,gy],[wc[0]+f*20,wc[1]+wr+4],[f>0?296:4,wc[1]+wr-20],[f>0?296:4,gy]];bg.push(face);A(bg,hatch(face,RR(R,2.6,3),f*60));
  bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+5,196,RR(R,5,6)));
  var terr=[];for(var t=0;t<3;t++){var y=gy-40-t*24;terr.push([[f>0?4:296,y],[150-f*(t*40-20),y],[150-f*(t*40-10),y+8]]);}A(bg,terr);
  return fin(s,R,bg,sol,gy-90);});

S('Bullock cart under a tree',['Unyoked at Noon','Wheels Taller than a Man','Shade by the Well','Market Day Done','Wooden Axle, Long Road'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,166,172),cx=150-f*RR(R,10,24),wr=RR(R,34,38),wcY=gy-wr;
  wheelL(s,sol,cx+f*6,wcY,wr,12);
  var bed=[[cx-60,wcY-14],[cx+60,wcY-14],[cx+62,wcY-4],[cx-62,wcY-4]];var o=sol.slice();
  var sides=[];for(var x=cx-56;x<=cx+56;x+=10)sides.push([[x,wcY-14],[x,wcY-44]]);sides.push([[cx-58,wcY-44],[cx+58,wcY-44]]);sides.push([[cx-58,wcY-30],[cx+58,wcY-30]]);
  LY(s,sol,bed,1.6,0);behind(s,sides,sol);
  var pole=[[cx+f*58,wcY-8],[cx+f*150,gy-34]];limb(s,sol,pole,3,2.4,0);var stand=[[cx+f*138,gy-34],[cx+f*130,gy],[cx+f*146,gy]];LS(s,sol,stand);
  var yoke=tube(curve([[cx+f*130,gy-50],[cx+f*140,gy-40],[cx+f*160,gy-40],[cx+f*170,gy-50]],4),function(){return 3;});LY(s,sol,yoke.P,0);
  var sack=blob([[cx-40,wcY-44],[cx-30,wcY-60],[cx-10,wcY-62],[cx,wcY-44]],4);LY(s,sol,sack,1.6,40);
  var tx=cx-f*RR(R,90,110);var tr=[[tx-10,gy],[tx-6,gy-70],[tx+6,gy-70],[tx+10,gy]];var o2=sol.slice();LY(s,sol,tr,0);clipIn(s,[zz(tx-10,tx+10,gy-70,gy,3)],tr,o2);
  var can=scallop(tx,gy-100,RR(R,80,90),RR(R,40,46),RI(R,12,16),0.12);can.pop();LY(s,sol,can,RR(R,3,3.6),RR(R,30,60)*f);
  var well=[150+f*RR(R,100,116),gy];LY(s,sol,RP(well[0]-20,gy-22,well[0]+20,gy),0);LY(s,sol,EP(well[0],gy-22,20,4),0);behind(s,[brickS(well[0]-20,gy-22,well[0]+20,gy,8,5)],sol.slice(0,-2));
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));hills(bg,R,gy-2,RR(R,14,24),RR(R,4,4.8));
  return fin(s,R,bg,sol,gy-4);});

S('Flying boat on a bay',['Mail Run to the Islands','Hull Down, Wings High','Four Props Turning','Lagoon Landing','Clipper Days'],function(R){
  var s=[],sol=[],f=sgn(R),wy=RR(R,128,134),cx=150+RR(R,-10,10);
  var nose=[cx+f*110,wy-22],tail=[cx-f*110,wy-46];
  var hull=[[nose[0],nose[1]],[nose[0]-f*10,wy-38],[cx,wy-42],[tail[0],tail[1]],[tail[0]+f*20,wy-38],[cx-f*20,wy-10],[cx+f*20,wy-4],[nose[0]-f*10,wy-6]];hull=blob(hull,5);
  var wins=[];for(var i=0;i<7;i++){var x=cx+f*(60-i*14);wins.push(rect(x-4,wy-32,x+4,wy-26));}var o=sol.slice();
  var fl=[[cx-f*10,wy-6],[cx+f*20,wy-6]];
  var wing=[[cx-150*0+cx*0+cx-0,wy-60]];var wy0=wy-64,wx0=cx-f*10;
  var eng=[];for(var e=0;e<4;e++){var ex=cx+(e-1.5)*42+f*10,ey=wy0+4;eng.push([ex,ey]);}
  eng.forEach(function(E){var P=[[E[0]-6,E[1]],[E[0]-5,E[1]+10],[E[0]+5,E[1]+10],[E[0]+6,E[1]]];var pr=EP(E[0],E[1]+12,18,3);LY(s,sol,pr,0);LY(s,sol,P,0);});
  var W=[[cx-150+4,wy0],[cx+150-4,wy0],[cx+150-8,wy0-6],[cx-150+8,wy0-6]];W=[[6,wy0],[294,wy0],[290,wy0-6],[10,wy0-6]];LY(s,sol,W,1.6,0);
  [30,270].forEach(function(x){LY(s,sol,lens([x-12,wy-8],[x+12,wy-8],4),0);LS(s,sol,[[x,wy-10],[x,wy0]]);});
  [[cx-24,wy-40],[cx+24,wy-40]].forEach(function(p){LS(s,sol,[p,[p[0],wy0]]);});
  DL(s,sol,hull,wins.concat([[[nose[0]-f*16,wy-30],[nose[0]-f*24,wy-30],[nose[0]-f*24,wy-24],[nose[0]-f*12,wy-24]]]),0);clipIn(s,hatch(RP(cx-120,wy-14,cx+120,wy),1.6,0),hull,o);
  var fin2_=[[tail[0]+f*10,wy-44],[tail[0]-f*4,wy-80],[tail[0]-f*14,wy-80],[tail[0]-f*10,wy-46]];LY(s,sol,fin2_,0);LY(s,sol,[[tail[0]+f*20,wy-50],[tail[0]-f*20,wy-54],[tail[0]-f*20,wy-50]],0);
  var ref=[];for(var r=0;r<5;r++){var y=wy+5+r*6,w=110-r*16;ref.push(wave(cx-w,cx+w,y,1.4,8,r));}behind(s,ref,sol);
  var bg=[];var isl=[[f>0?4:296,wy],[f>0?60:240,wy-24],[f>0?110:190,wy-14],[f>0?150:150,wy]];bg.push(isl);A(bg,hatch(isl,3.2,40));
  return seaSky(s,R,bg,sol,wy);});

S('Rowing boat on the shingle',['Pulled Up Past the Tide','Clinker Built','Oars Shipped','Painter to the Post','Low Water, No Wind'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,138,146),cx=150+RR(R,-14,14),L=RR(R,100,110),bt=gy+RR(R,10,16);
  var st=[cx+f*L,bt-34],sn=[cx-f*L,bt-28];
  var gun=curve([sn,[cx,bt-22],st],10),keel=curve([[sn[0]+f*6,sn[1]+4],[cx-f*30,bt+14],[cx+f*40,bt+12],[st[0]-f*2,st[1]+30],st],10);
  var hull=gun.concat(keel.slice().reverse());
  var strakes=[];for(var k=1;k<4;k++){var t=k/4;strakes.push(gun.map(function(p,i){var q=keel[Math.round(i/(gun.length-1)*(keel.length-1))];return lerp(p,q,t);}));}
  var oars=[];[[-1],[1]].forEach(function(q,i){var a=[cx-f*50+i*14,bt-30-i*4],b=[cx+f*70+i*10,bt-46-i*6];oars.push([a,b]);oars.push(lens(b,[b[0]+f*30,b[1]-6],5));});
  var inner=curve([[sn[0]+f*10,sn[1]-2],[cx,bt-26],[st[0]-f*8,st[1]-2]],10).concat(curve([[st[0]-f*8,st[1]+4],[cx,bt-18],[sn[0]+f*10,sn[1]+4]],10));
  var o=sol.slice();A(s,oars);behind(s,[poly(inner)].concat([[[cx-f*20,bt-24],[cx-f*20,bt-16]],[[cx+f*30,bt-26],[cx+f*30,bt-18]]]),o);DL(s,sol,hull,strakes,0);clipIn(s,hatch(RP(cx-L,bt-20,cx+L,bt+8),2,f*10),hull,o);
  var post=[150-f*RR(R,120,130),gy+30];LY(s,sol,RP(post[0]-5,post[1]-40,post[0]+5,post[1]),0);LS(s,sol,curve([sn,[lerp(sn,[post[0],post[1]-30],0.5)[0],sn[1]+14],[post[0],post[1]-30]],6));
  var peb=[];for(var p=0;p<RI(R,22,30);p++){var x=RR(R,6,294),y=RR(R,gy+6,192),r=RR(R,3,6);if(Math.abs(x-cx)<L&&y<bt+6)continue;peb.push([x,y,r]);}peb.sort(function(a,b){return b[1]-a[1];});peb.forEach(function(q){LY(s,sol,EP(q[0],q[1],q[2],q[2]*0.6),R()<0.3?1.2:0,0);});
  var bg=[];var wy=gy-RR(R,16,22);bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+5,196,RR(R,6,7.5)));bg.push(wave(4,296,gy-2,1.6,24,0));
  return seaSky(s,R,bg,sol,wy);});

S('Fish ladder at a weir',['Salmon on the Steps','Pool by Pool Upstream','Autumn Run','The Way Around','Leap at the Fourth'],function(R){
  var s=[],sol=[],f=sgn(R),ry=RR(R,160,166),wt=RR(R,86,94),wx0=f>0?4:150+RR(R,10,20),wx1=f>0?150-RR(R,10,20):296;
  var lx0=f>0?wx1+6:4,lx1=f>0?296:wx0-6,n=5,stepW=(lx1-lx0)/n,stepH=(ry-wt)/n;
  var fishes=[];var leapS=f>0?2:2;for(var i=0;i<n;i++){var xL=f>0?lx0+i*stepW:lx1-(i+1)*stepW,y=wt+i*stepH;fishes.push([xL,y]);}
  var lp=fishes[leapS],fx=lp[0]+stepW*0.5,fy0=lp[1]-RR(R,14,20);var F=fishP([fx+f*18,fy0-10],[fx-f*16,fy0+6],8,0.5);eye(s,fx+f*12,fy0-8,1.4);LY(s,sol,F.P,1.4,f*40);LY(s,sol,tailF([fx-f*16,fy0+6],-f*0.9,0.4,10),0);
  var spl=[];for(var k=0;k<5;k++){var a=-PI+k*PI/4;spl.push([fx,lp[1]+stepH*0.2],[fx+Math.cos(a)*12,lp[1]+stepH*0.2+Math.sin(a)*8]);}LS(s,sol,spl);
  for(var i2=0;i2<n;i2++){var xL2=f>0?lx0+i2*stepW:lx1-(i2+1)*stepW,y2=wt+i2*stepH,P=RP(xL2,y2,xL2+stepW,y2+stepH);var o=sol.slice();
    var wall=f>0?[[xL2+stepW-4,y2+stepH*0.2],[xL2+stepW-4,y2+stepH],[xL2+stepW,y2+stepH],[xL2+stepW,y2+stepH*0.2]]:[[xL2,y2+stepH*0.2],[xL2,y2+stepH],[xL2+4,y2+stepH],[xL2+4,y2+stepH*0.2]];
    LY(s,sol,wall,0);DL(s,sol,P,[waterS(R,xL2+2,xL2+stepW-2,y2+stepH*0.3,y2+stepH-2,3.4,0.8)],0);
    var fall=[];for(var x=f>0?xL2+stepW-2:xL2+2,c=0;c<4;c++)fall.push([[x+f*(c*1.5),y2+stepH*0.2],[x+f*(c*1.5+2),y2+stepH+4]]);behind(s,fall,sol);}
  var side=[[lx0,wt+stepH*n],[lx0,wt],[lx1,wt+stepH*n+4]];var sw=[[lx0,ry],[lx1,ry],[lx1,ry+10],[lx0,ry+10]];LY(s,sol,sw,1.6,0);
  var cur=[];for(var c2=0;c2<RI(R,18,24);c2++){var x2=wx0+(wx1-wx0)*c2/22;cur.push([x2,wt+4],[x2+RR(R,-2,2),ry-4]);}var weir=RP(wx0,wt,wx1,ry);LY(s,sol,RP(wx0,wt-6,wx1,wt),1.6,0);DL(s,sol,weir,[cur],0);
  var foam=[];for(var fx2=wx0;fx2<wx1;fx2+=8)A(foam,arc(fx2+4,ry,4,4,PI,TAU));LS(s,sol,foam);
  var bg=[];bg.push(waterS(R,4,296,ry+12,196,RR(R,5,6),1.2));bg.push([[4,wt-6],[296,wt-6]]);bg.push(waterS(R,4,296,wt-30,wt-8,5,1));
  for(var t=0;t<RI(R,4,6);t++){var tx=RR(R,10,290);var c=scallop(tx,wt-56,RR(R,18,26),RR(R,16,22),9,0.12);c.pop();bg.push(poly(c));A(bg,hatch(c,3,50));}
  return fin(s,R,bg,sol,wt-32);});

S('Colonnade in a piazza',['Shadows Between Columns','Afternoon Arcade','Twelve Columns Deep','Pigeons and Travertine','Where the Square Ends'],function(R){
  var s=[],sol=[],f=sgn(R),vx=150+f*RR(R,90,110),vy=RR(R,92,98),gy=RR(R,174,180),n=8;
  var x0=f>0?14:286,top0=RR(R,30,36),h0=gy-top0;
  var cols=[];for(var i=0;i<n;i++){var t=1-Math.pow(0.8,i),x=x0+(vx-x0)*t,b=gy+(vy-gy)*t,h=h0*(1-t),w=Math.max(3,13*(1-t));cols.push([x,b,h,w]);}
  cols.forEach(function(C,i){var x=C[0],b=C[1],h=C[2],w=C[3];if(h<10)return;var cap=RP(x-w*1.4,b-h,x+w*1.4,b-h+w*0.9),base=RP(x-w*1.3,b-w*0.8,x+w*1.3,b),sh=RP(x-w,b-h+w*0.9,x+w,b-w*0.8);
    LY(s,sol,cap,0);LY(s,sol,base,0);DL(s,sol,sh,[[[x-w*0.3,b-h+w],[x-w*0.3,b-w]],[[x+w*0.4,b-h+w],[x+w*0.4,b-w]]],0);clipIn(s,hatch(RP(x-f*w,b-h,x-f*w*0.2,b),1.6,90),sh,sol.slice(0,-1));});
  var c0=cols[0],cl=cols[n-1];var ent=[[c0[0]-f*20,c0[1]-c0[2]-4],[cl[0],cl[1]-cl[2]-4],[cl[0],cl[1]-cl[2]-12],[c0[0]-f*20,c0[1]-c0[2]-24]];LY(s,sol,ent,0);
  var arches=[];for(var a=0;a<n-1;a++){var A0=cols[a],A1=cols[a+1],mx=(A0[0]+A1[0])/2,top=A0[1]-A0[2]+A0[3];var wd=Math.abs(A1[0]-A0[0])/2-A0[3];if(wd<3)continue;arches.push(arc(mx,top+wd*0.6,wd,wd*0.6,PI,TAU));}behind(s,arches,sol);
  var inner=[[c0[0],c0[1]-c0[2]],[vx,vy],[vx,vy]];var wall=[[c0[0]+f*40,gy],[c0[0]+f*40,c0[1]-c0[2]+20],[vx+f*6,vy-8],[vx+f*6,vy]];var o=sol.slice();
  var doors=[];for(var d=1;d<n-1;d++){var C=cols[d],xx=C[0]+f*28*(1-d/n),hh=C[2]*0.5;doors.push(archP(xx,C[1]-C[2]*0.02,C[3]*1.2,hh*0.6));}behind(s,doors,sol);
  var pav=[];for(var k=1;k<12;k++){var xb=(f>0?4:296)+(f>0?1:-1)*k*30;pav.push([[xb,196],[vx,vy]]);}for(var j=1;j<6;j++){var y=gy+(196-gy)*j/6;pav.push([[4,y],[296,y]]);}
  var fountain=[150-f*RR(R,40,60),RR(R,170,178)];LY(s,sol,EP(fountain[0],fountain[1],30,7),0);LY(s,sol,RP(fountain[0]-30,fountain[1]-12,fountain[0]+30,fountain[1]),0);LY(s,sol,RP(fountain[0]-4,fountain[1]-36,fountain[0]+4,fountain[1]-12),0);LY(s,sol,EP(fountain[0],fountain[1]-36,14,3),0);LS(s,sol,[[fountain[0],fountain[1]-38],[fountain[0]-10,fountain[1]-50],[fountain[0]-16,fountain[1]-34]]);
  var bg=[];A(bg,pav.map(function(p){return p;}));bg.push([[4,gy],[296,gy]]);var bld=[[f>0?296:4,gy],[f>0?296:4,RR(R,60,70)],[vx,vy-30],[vx,gy]];bg.push(bld);A(bg,hatch(bld,RR(R,6,7),90));
  return fin(s,R,bg,sol,gy-2);});

S('Monsoon clouds over a village',['The Rains Arrive','Dark Wall from the Sea','Paddies Filling','First Drops on Thatch','Afternoon Downpour'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,134,140);
  var huts=[];for(var h=0;h<RI(R,3,4);h++){huts.push([60+h*RR(R,56,66)+RR(R,-8,8),gy+RR(R,-2,6),RR(R,22,28)]);}
  huts.forEach(function(H1){var x=H1[0],b=H1[1],w=H1[2];var roof=[[x-w-8,b-w*0.9],[x,b-w*2],[x+w+8,b-w*0.9]];var o=sol.slice();LY(s,sol,roof,0);clipIn(s,[zz(x-w-8,x+w+8,b-w*2,b-w*0.9,2.4)],roof,o);
    var wall=RP(x-w,b-w*0.9,x+w,b);var dr=RP(x-5,b-w*0.7,x+5,b);DL(s,sol,wall,[poly(dr),rows(x-w+2,x-8,b-w*0.8,b-2,4)],0);});
  for(var p=0;p<RI(R,2,3);p++){var px=pick(R,[RR(R,10,40),RR(R,260,290)]),pb=gy+2,ph=RR(R,80,100),lean=RR(R,-14,14);var tr=tube(curve([[px,pb],[px+lean*0.5,pb-ph*0.5],[px+lean,pb-ph]],5),function(u){return 3-u;});
    var top=[px+lean,pb-ph];for(var l=0;l<7;l++){var an=-PI+l*PI/6+RR(R,-0.1,0.1),L=RR(R,30,38);LS(s,sol,pinn(top,[top[0]+Math.cos(an)*L,top[1]+Math.sin(an)*L*0.6+10],6,5,1.6));}LY(s,sol,tr.P,0);}
  var bg=[];var paddy=[];for(var y=gy+6;y<196;y+=RR(R,10,14)){paddy.push([[4,y],[296,y]]);}A(bg,paddy);for(var r=0;r<4;r++){var py=gy+10+r*14;for(var x2=8;x2<292;x2+=RR(R,12,18))bg.push([[x2,py],[x2-2,py-5],[x2,py],[x2+2,py-5]]);}
  bg.push([[4,gy],[296,gy]]);hills(bg,R,gy-2,RR(R,16,24),RR(R,4,5));
  var cl=[];for(var c=0;c<4;c++){var cx=30+c*80+RR(R,-10,10),cy=RR(R,30,46),P=scallop(cx,cy,RR(R,52,62),RR(R,24,32),RI(R,9,12),0.16);P.pop();cl.push(P);}
  behind(s,bg,sol);var o2=sol.slice();cl.forEach(function(P){behind(s,[poly(P)],o2);o2.push(P);});
  var base=[[4,RR(R,60,70)]];for(var x3=4;x3<=296;x3+=10)base.push([x3,RR(R,64,74)]);var CB=[[4,4],[296,4]].concat(base.slice().reverse());clipIn(s,hatch(CB,RR(R,2.6,3.2),RR(R,10,25)),CB,o2.slice(sol.length));
  var rain=[];for(var x4=6;x4<294;x4+=RR(R,5,7)){var y0=RR(R,70,78);rain.push([[x4,y0],[x4-RR(R,10,16),gy-RR(R,2,30)]]);}var rr=[],d=1;rain.forEach(function(q){if(d>0)rr.push(q[0],q[1]);else rr.push(q[1],q[0]);d=-d;});behind(s,[rr],sol.concat(cl));
  return s;});

S('Swing boats at a fair',['Pull the Sally','Higher, Higher','Painted Gondolas','Village Fair, Late Summer','Up and Over the Bar'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,168,174),top=RR(R,30,36),x0=RR(R,40,54),x1=300-x0;
  var n=3,bars=[];for(var i=0;i<n;i++)bars.push(x0+26+i*(x1-x0-52)/(n-1));
  bars.forEach(function(x,i){var sw=i===1?RR(R,-0.55,0.55):RR(R,-0.15,0.15),L=RR(R,86,94),pv=[x,top+6],c=[x+Math.sin(sw)*L,top+6+Math.cos(sw)*L];
    var boat=[[-30,-14],[30,-14],[24,0],[-24,0]].map(function(p){var cs=Math.cos(sw),sn=Math.sin(sw);return [c[0]+p[0]*cs-p[1]*sn,c[1]+p[0]*sn+p[1]*cs];});
    var bow=[[-30,-14],[-36,-24],[-26,-12]].map(function(p){var cs=Math.cos(sw),sn=Math.sin(sw);return [c[0]+p[0]*cs-p[1]*sn,c[1]+p[0]*sn+p[1]*cs];}),stn=[[30,-14],[36,-24],[26,-12]].map(function(p){var cs=Math.cos(sw),sn=Math.sin(sw);return [c[0]+p[0]*cs-p[1]*sn,c[1]+p[0]*sn+p[1]*cs];});
    LY(s,sol,bow,0);LY(s,sol,stn,0);var o=sol.slice();DL(s,sol,boat,[[lerp(boat[0],boat[3],0.5),lerp(boat[1],boat[2],0.5)]],0);clipIn(s,[zz(c[0]-30,c[0]+30,c[1]-14,c[1]+4,3)],poly([lerp(boat[0],boat[3],0.5),lerp(boat[1],boat[2],0.5),boat[2],boat[3]]),o);
    [boat[0],boat[1]].forEach(function(q){LS(s,sol,[pv,lerp(pv,q,0.98)]);});
    var sal=lerp(pv,c,0.55);LS(s,sol,curve([pv,[sal[0]+12,sal[1]],[sal[0]+6,sal[1]+24]],4));LY(s,sol,lens([sal[0]+6,sal[1]+18],[sal[0]+6,sal[1]+30],3),1,90);});
  var beam=RP(x0,top,x1,top+6);LY(s,sol,beam,1.6,0);
  [[x0,-1],[x1,1]].forEach(function(q){var x=q[0];LY(s,sol,[[x-2,top],[x-26,gy],[x-20,gy],[x+2,top+8]],0);LY(s,sol,[[x+2,top],[x+26,gy],[x+20,gy],[x-2,top+8]],0);});
  var flags=[];var fl=[[4,RR(R,14,20)],[x0,top]];var c2=lerp(fl[0],fl[1],0.5);var L2=quad(fl[0],[c2[0],c2[1]+12],fl[1],14);var fs=[L2[0]];for(var k=1;k<L2.length;k++){fs.push(L2[k]);if(k%2===0)A(fs,[[L2[k][0]+3,L2[k][1]+8],L2[k]]);}
  var fr=[[x1,top],[296,RR(R,14,20)]];var c3=lerp(fr[0],fr[1],0.5);var L3=quad(fr[0],[c3[0],c3[1]+12],fr[1],14);var fs2=[L3[0]];for(var k2=1;k2<L3.length;k2++){fs2.push(L3[k2]);if(k2%2===0)A(fs2,[[L3[k2][0]+3,L3[k2][1]+8],L3[k2]]);}
  LS(s,sol,fs);LS(s,sol,fs2);
  var bg=[];gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));var tx=pick(R,[RR(R,90,110),RR(R,190,210)]);var tent=[[tx-40,gy],[tx-40,gy-30],[tx,gy-60],[tx+40,gy-30],[tx+40,gy]];bg.push(tent);A(bg,hatch(RP(tx-40,gy-30,tx+40,gy),8,90));
  hills(bg,R,gy-2,RR(R,16,26),RR(R,4,5));behind(s,bg,sol);behind(s,[rows(4,296,6,gy-30,RR(R,6.5,7.5))],sol);return s;});

S('Disc harrow by a hedge',['Breaking the Clods','Gangs of Steel Plates','After the Plough','Headland, Late Afternoon','Waiting for Spring'],function(R){
  var s=[],sol=[],f=sgn(R),gy=RR(R,128,134),cx=150+RR(R,-14,14),cy=RR(R,156,162);
  var gangs=[[cx-f*40,cy+10,0.35*f],[cx+f*40,cy-6,-0.35*f]];
  gangs.forEach(function(G){var n=8;for(var i=n-1;i>=0;i--){var t=(i-(n-1)/2)*11,x=G[0]+t*Math.cos(G[2]),y=G[1]+t*Math.sin(G[2]);var D=EP(x,y,6,18);var o=sol.slice();behind(s,[poly(EP(x,y,3,8))],o);LY(s,sol,D,0);}
    var e=[G[0]-44*Math.cos(G[2]),G[1]-44*Math.sin(G[2])],e2=[G[0]+44*Math.cos(G[2]),G[1]+44*Math.sin(G[2])];LS(s,sol,[e,e2]);});
  var fr=[[cx-f*70,cy-24],[cx+f*70,cy-38],[cx+f*72,cy-32],[cx-f*68,cy-18]];LY(s,sol,fr,1.4,0);
  gangs.forEach(function(G){LS(s,sol,[[G[0],G[1]-18],[G[0],cy-24-(G[0]-cx+f*70)*0.1]]);});
  var bar=[[cx+f*70,cy-34],[cx+f*130,cy-44]];limb(s,sol,bar,2.4,2,0);LY(s,sol,EP(cx+f*132,cy-44,4,4),0);
  var seat=[cx-f*20,cy-60];LS(s,sol,curve([[cx-f*10,cy-28],[seat[0]+f*6,seat[1]+20],seat],4));LY(s,sol,arc(seat[0],seat[1],12,6,PI,TAU).concat([[seat[0]+12,seat[1]],[seat[0]-12,seat[1]]]),1.4,0);
  var bg=[];bg.push([[4,gy],[296,gy]]);furrows(bg,R,gy,RI(R,16,20));
  var hedge=[];var hx=4;var hp=[[4,gy]];while(hx<296){hx+=RR(R,14,22);hp.push([Math.min(296,hx-6),gy-RR(R,26,40)],[Math.min(296,hx),gy-RR(R,14,22)]);}hp.push([296,gy]);
  var tree=[pick(R,[RR(R,40,80),RR(R,220,260)]),gy-30];var tc=scallop(tree[0],gy-80,RR(R,34,40),RR(R,30,36),10,0.14);tc.pop();
  var o=sol.slice();LY(s,sol,tc,RR(R,3,3.4),40);LY(s,sol,RP(tree[0]-4,gy-50,tree[0]+4,gy-24),0);LY(s,sol,hp,RR(R,2.6,3),f*50);
  return fin(s,R,bg,sol,gy-26);});


// ---- batch 33 Daily Super Sketch: a walled kitchen garden seen from directly above (type 3) ----
MASTER={name:'Walled kitchen garden from above',titles:['From the Bell Tower','Four Beds and a Dipping Pond','Brick Walls, Straight Rows','Plan View, Early Summer','What the Rooks See','The Four Quarters'],build:function(R){
  var s=[],sol=[],f=sgn(R),cx=150,cy=100,pw=RR(R,6,8);
  function zh(x0,x1,y0,y1,step){var p=[],d=1;for(var y=y0;y<=y1+0.01;y+=step){if(d>0)p.push([x0,y],[x1,y]);else p.push([x1,y],[x0,y]);d=-d;}return p;}
  var qa=[22,22,cx-pw,cy-pw],qb=[cx+pw,22,278,cy-pw],qc=[22,cy+pw,cx-pw,178],qd=[cx+pw,cy+pw,278,178];
  if(f<0){var tq=qa;qa=qb;qb=tq;tq=qc;qc=qd;qd=tq;}
  // --- centre: dipping pond in a ring of clipped box
  var o=sol.slice();behind(s,[spiral(cx,cy,2,RR(R,9,10),RR(R,2.5,3.5))],o);var pond=EP(cx,cy,12,12);LY(s,sol,pond,0);
  var ring=scallop(cx,cy,19,19,16,0.12);ring.pop();LY(s,sol,ring,0);
  // --- quarter C: fruit trees seen from above, each with a shadow falling the same way
  var tn=RI(R,2,3),trees=[];for(var i=0;i<tn;i++)for(var j=0;j<2;j++){var x=qc[0]+(i+0.5)*(qc[2]-qc[0])/tn+RR(R,-4,4),y=qc[1]+(j+0.5)*(qc[3]-qc[1])/2+RR(R,-3,3);trees.push([x,y,RR(R,15,19)]);}
  trees.forEach(function(T){var P=scallop(T[0],T[1],T[2],T[2],RI(R,9,12),0.14);P.pop();var o2=sol.slice();behind(s,[spiral(T[0],T[1],2,T[2]*0.6,1.6)],o2);LY(s,sol,P,0);clipIn(s,hatch(EP(T[0]+T[2]*0.5,T[1]+T[2]*0.4,T[2]*0.7,T[2]*0.6),1.8,40),P,o2);});
  trees.forEach(function(T){var sh=EP(T[0]+T[2]*0.7,T[1]+T[2]*0.6,T[2],T[2]*0.8);behind(s,hatch(sh,2,-40),sol);});
  // --- quarter B: cabbages in a grid, each a rosette
  var cc=RI(R,4,5),cr=RI(R,3,3),cw=(qb[2]-qb[0])/cc,ch=(qb[3]-qb[1])/cr;
  for(var a=0;a<cc;a++)for(var b=0;b<cr;b++){var x2=qb[0]+(a+0.5)*cw+RR(R,-2,2),y2=qb[1]+(b+0.5)*ch+RR(R,-2,2),r=Math.min(cw,ch)*RR(R,0.32,0.38);var o3=sol.slice();
    behind(s,[spiral(x2,y2,1,r*0.6,2.2,R()*TAU)],o3);var P2=scallop(x2,y2,r,r,7,0.22);P2.pop();LY(s,sol,P2,0);}
  behind(s,[zh(qb[0]+2,qb[2]-2,qb[1]+3,qb[3]-3,RR(R,4.5,5.5))],sol);
  // --- quarter A: glasshouse against the wall, cold frames below it
  var gx0=qa[0]+6,gx1=qa[2]-6,gy0=qa[1]+2,gy1=qa[1]+RR(R,26,30);var gh=RP(gx0,gy0,gx1,gy1);var o4=sol.slice();behind(s,[zz(gx0,gx1,gy0,gy1,RR(R,5,6)),[[gx0,(gy0+gy1)/2],[gx1,(gy0+gy1)/2]]],o4);LY(s,sol,gh,0);
  var nf=3,fw=(gx1-gx0-8)/nf,fy0=gy1+8,fy1=qa[3]-6;for(var k=0;k<nf;k++){var X0=gx0+k*(fw+4),F=RP(X0,fy0,X0+fw,fy1);var o5=sol.slice();behind(s,[[[X0,fy0],[X0+fw,fy1]],[[X0+fw*0.5,fy0],[X0+fw*0.5,fy1]]],o5);LY(s,sol,F,0);clipIn(s,hatch(RP(X0,fy0,X0+fw*0.5,fy1),2.4,60),F,o5);}
  // --- quarter D: bean wigwams in a row, carrot rows, and the tool shed in the corner
  var shx=f>0?qd[2]-34:qd[0]+2,sh=RP(shx,qd[3]-30,shx+32,qd[3]-2);var mx=shx+16;var o6=sol.slice();behind(s,[[[shx,qd[3]-30],[mx-6,qd[3]-16],[shx,qd[3]-2]],[[shx+32,qd[3]-30],[mx+6,qd[3]-16],[shx+32,qd[3]-2]],[[mx-6,qd[3]-16],[mx+6,qd[3]-16]]],o6);LY(s,sol,sh,0);
  clipIn(s,hatch(poly([[shx,qd[3]-30],[mx-6,qd[3]-16],[mx+6,qd[3]-16],[shx+32,qd[3]-30]]),1.8,0),sh,o6);
  var wn=RI(R,3,4);for(var w=0;w<wn;w++){var wx=qd[0]+(w+0.5)*(qd[2]-qd[0])/wn,wy=qd[1]+18,rw=9;var o7=sol.slice();var X=[[wx-rw,wy-rw],[wx+rw,wy+rw],[wx,wy],[wx+rw,wy-rw],[wx-rw,wy+rw]];behind(s,[X],o7);var P3=scallop(wx,wy,rw+3,rw+3,8,0.25);P3.pop();LY(s,sol,P3,0);}
  var cr0=qd[1]+36,rowsC=[];for(var y3=cr0;y3<qd[3]-6;y3+=RR(R,8,9)){var rr=[];for(var x3=qd[0]+4;x3<(f>0?shx-4:qd[2]-4);x3+=4){if(f<0&&x3<shx+36)continue;rr.push([x3,y3],[x3+2,y3-3],[x3+4,y3]);}if(rr.length)rowsC.push(rr);}
  behind(s,[serp(rowsC)],sol);
  // --- wheelbarrow on the cross path, a gardener's basket by it
  var bx=cx+RR(R,-3,3),by=cy+f*RR(R,40,56);var brw=[[bx-6,by-10],[bx+6,by-10],[bx+8,by+8],[bx-8,by+8]];LY(s,sol,brw,1.4,0);LS(s,sol,[[bx-5,by+8],[bx-6,by+20]]);LS(s,sol,[[bx+5,by+8],[bx+6,by+20]]);LY(s,sol,RP(bx-1.5,by-16,bx+1.5,by-10),0);
  // --- bed edges (box hedging) and soil rows
  [qa,qc].forEach(function(Q){behind(s,[zh(Q[0]+2,Q[2]-2,Q[1]+3,Q[3]-3,RR(R,6,7))],sol);});
  [qa,qb,qc,qd].forEach(function(Q){var e=[[Q[0],Q[1]],[Q[2],Q[1]],[Q[2],Q[3]],[Q[0],Q[3]],[Q[0],Q[1]]];behind(s,[e],sol);});
  // --- path around the inside of the wall, gravel speckle as one long stroke
  var pg=RR(R,6,7),pv=[zh(cx-pw,cx+pw,22,cy-19,pg),zh(cx-pw,cx+pw,cy+19,178,pg),zz(22,cx-19,cy-pw,cy+pw,pg),zz(cx+19,278,cy-pw,cy+pw,pg)];behind(s,pv,sol);
  var pp=RR(R,8,10),per=[zz(22,278,12,22,pp),zz(22,278,178,188,pp),zh(12,22,12,188,pp),zh(278,288,12,188,pp)];behind(s,per,sol);
  // --- the wall: coping as a ladder all round, gate gap at the bottom with two gate leaves
  var gt0=cx-12,gt1=cx+12;
  var wall=[];wall.push(zz(4,296,4,12,RR(R,5,6)));wall.push(zh(4,12,12,188,RR(R,5,6)));wall.push(zh(288,296,12,188,RR(R,5,6)));wall.push(zz(4,gt0,188,196,RR(R,5,6)));wall.push(zz(gt1,296,188,196,RR(R,5,6)));
  wall.push([[12,12],[288,12],[288,188],[gt1,188]]);wall.push([[gt0,188],[12,188],[12,12]]);wall.push([[gt0,188],[gt0-8,180]]);wall.push([[gt1,188],[gt1+8,180]]);
  behind(s,wall,sol);
  // --- espalier pears trained on the inner face of the wall: one zigzag branch line along a side
  var ex=f>0?20:280,esp=[[ex,30]];for(var y5=34;y5<cy-10;y5+=10){esp.push([ex,y5],[ex+f*4,y5-3],[ex,y5],[ex-f*0,y5]);}behind(s,[esp],sol);
  return s;}};


return {number:33,startedOn:"2026-12-13",notes:NOTES33,master:MASTER||undefined,subjects:SUBJ};
})();
