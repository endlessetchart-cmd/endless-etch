// Endless Etch — batch 30. 48 subjects for 2026-12-10 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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


var NOTES30="Batch 30 (Dec 10). Review of Dec 8-9 plays: strongest were the Ship's engine room Super Sketch (held its 20 minutes, read clearly), chhatri pavilions, caravanserai gateway, shot tower, angelfish, upright piano, beehive huts and the general store; architecture and frontal objects keep winning. Muddled: pipefish, giraffe weevil, potoo, treehopper, thorny devil, oxbow lake. Stiff: fossa, muntjac, vicuna, Q4 heads with one horn-like ear. Lessons kept: one line, extras touching; behind()/clipIn(); LY front to back; clipIn hatches need sol holes; scale small creatures up; long slanted hatch over many short strokes; spirals not hatched rings; never clip a zigzag or serpentine to a box smaller than itself (every pass becomes its own stroke: the type case went 992 -> 359 strokes and 21s -> 4s planner by drawing fills inside boxes directly); facade() behind many solids stalls the planner; never H/hatch with gap 0. Daily Super Sketch: Printer's type case, a close-up that fills the screen (type 2); previous two were Farmers' market from above (type 3) and Rainforest stream (type 4).";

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

// ---- batch 30 chunk A: objects, kitchen, household ----
S('Hi-hat cymbals',['Chick and Splash','Closed on the Two and Four','Brass Under the Lamp','Foot Down, Sticks Up','Rehearsal Room Corner'],function(R){
  var s=[],sol=[],fy=RR(R,174,178),cx=RR(R,118,140),f=sgn(R),ty=RR(R,66,74),cw=RR(R,48,54);
  // clutch rod, bell and the top cymbal with its lathe grooves; bottom cymbal just under it
  LY(s,sol,RP(cx-1.2,ty-24,cx+1.2,ty-6),0);LY(s,sol,RP(cx-4,ty-12,cx+4,ty-7),0);s.push([[cx-4,ty-10],[cx+4,ty-10]]);
  var bell=EP(cx,ty-3,cw*0.22,cw*0.07);LY(s,sol,bell,0.9,0);
  var top=EP(cx,ty,cw,cw*0.15);LY(s,sol,top,0);clipIn(s,[flatY(spiral(cx,ty,cw*0.25,cw*0.96,RI(R,6,8),R()*6),ty,0.15)],top,[bell]);
  var bot=EP(cx,ty+5,cw*0.98,cw*0.15);LY(s,sol,bot,1.6,RR(R,-8,8));
  // stand: rod, tube, tripod legs and the pedal with its chain
  var sb=fy-RR(R,38,44);LY(s,sol,RP(cx-1.2,ty+6,cx+1.2,ty+40),0);LY(s,sol,RP(cx-3,ty+40,cx+3,sb),0);H(s,RP(cx,ty+40,cx+3,sb),1.2,90);
  LY(s,sol,RP(cx-5,sb-6,cx+5,sb),0);[-1,1].forEach(function(d){limb(s,sol,[[cx,sb],[cx+d*18,sb+20],[cx+d*30,fy]],2,1.6,0,0);});limb(s,sol,[[cx,sb],[cx-f*4,sb+18],[cx-f*8,fy-2]],2,1.6,0,0);
  var ped=[[cx-6,fy-2],[cx+f*36,fy-12],[cx+f*40,fy-8],[cx-2,fy+1]];LY(s,sol,ped,1.2,f*20);s.push([[cx,sb],[cx+f*2,fy-8]]);
  // snare drum on its stand beside it, two sticks across the head
  var sx=cx+f*RR(R,92,104),sbb=fy-RR(R,40,46),rx=RR(R,30,34);
  [0.35,0.6].forEach(function(t,i){var a=[sx-rx*0.9,sbb-22-4*i],b=[sx+rx*1.1,sbb-30+8*i];limb(s,sol,[a,lerp(a,b,0.5),b],1.6,1.1,0,0);});
  var head=EP(sx,sbb-20,rx,rx*0.28);LY(s,sol,head,0);var shell=[[sx-rx,sbb-20],[sx-rx,sbb]].concat(arc(sx,sbb,rx,rx*0.28,PI,0)).concat([[sx+rx,sbb],[sx+rx,sbb-20]]);
  LY(s,sol,shell,0);clipIn(s,[zz(sx-rx,sx+rx,sbb-24,sbb+10,RR(R,4,5))],shell,[]);s.push(arc(sx,sbb-16,rx,rx*0.28,0,PI));s.push(arc(sx,sbb-4,rx,rx*0.28,0,PI));
  [-1,1,0].forEach(function(d){limb(s,sol,[[sx,sbb+6],[sx+d*12,sbb+20],[sx+d*22,fy]],1.6,1.3,0,0);});
  // music stand at the back on the other side
  var mx=cx-f*RR(R,84,96);var desk=[[mx-24,96],[mx+24,92],[mx+26,122],[mx-22,126]];LY(s,sol,desk,0);s.push(rows(mx-18,mx+18,102,118,4).map(function(p){return [p[0],p[1]-(p[0]-mx)*0.08];}));
  LS(s,sol,[[mx,124],[mx,fy-16]]);[-1,1].forEach(function(d){LS(s,sol,[[mx,fy-16],[mx+d*16,fy]]);});
  return room(s,R,fy,sol);});

S('Stovetop percolator',['Bubbling in the Knob','Camp Coffee, Indoors','First Pot of the Day','Glass Top Gurgle','Aluminum and Steam'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,130,150),ty=RR(R,150,156),b=ty-10;
  // percolator: glass knob, domed lid, tapering body, spout and the black handle
  var h=RR(R,84,92),w0=RR(R,22,25),w1=RR(R,30,33),top=b-h;
  s.push(curve([[cx+2,top-22],[cx-6,top-36],[cx+4,top-50],[cx-3,top-64]],6));
  var knob=lathe(cx,[top-20,top-17,top-12,top-8],[4,6,6,4]);LY(s,sol,knob,0);s.push([[cx-5,top-15],[cx+5,top-15]]);
  var lid=[[cx-w0-1,top+2]].concat(quad([cx-w0-1,top+2],[cx,top-16],[cx+w0+1,top+2],14).slice(1));LY(s,sol,lid,0);clipIn(s,[flatY(spiral(cx,top+2,3,w0,3,0),top+2,0.6)],lid,[knob]);
  var body=lathe(cx,[top+2,top+8,b-10,b],[w0,w0,w1,w1-2]);LY(s,sol,body,0);
  clipIn(s,[zz(cx+f*w0*0.25,cx+f*(w1+2),top,b,2.1)],body,[]);s.push([[cx-w0,top+8],[cx+w0,top+8]]);s.push([[cx-w1+1,b-10],[cx+w1-1,b-10]]);
  var sp=[[cx+f*(w0-1),top+22],[cx+f*(w0+18),top+4],[cx+f*(w0+22),top+2],[cx+f*(w0+20),top+10],[cx+f*(w0+3),top+40]];LY(s,sol,sp,0);
  var hdl=[[cx-f*(w0+1),top+12],[cx-f*(w0+20),top+16],[cx-f*(w0+22),top+30],[cx-f*(w1+12),b-20],[cx-f*(w1+1),b-16],[cx-f*(w1+6),b-26],[cx-f*(w0+12),top+24],[cx-f*(w0+1),top+22]];
  LY(s,sol,hdl,1.2,f*40);
  // gas burner grate under it, blue flame teeth, the stove top and a tin of coffee
  var gr=[[cx-46,b],[cx+46,b],[cx+46,b+4],[cx-46,b+4]];LY(s,sol,gr,0);for(var i=-4;i<=4;i++){s.push([[cx+i*10,b+4],[cx+i*10+2,b+9]]);}
  var fl=[[cx-30,b+10]];for(var x=cx-30;x<cx+30;x+=4)fl.push([x+2,b+5],[x+4,b+10]);s.push(fl);
  var st=RP(4,b+10,296,ty);LY(s,sol,st,0);s.push(rows(8,292,b+13,ty-2,3));
  var tx=cx-f*RR(R,84,96);var tin=lathe(tx,[b-46,b-42,b],[18,18,18]);LY(s,sol,EP(tx,b-46,18,5),0);LY(s,sol,tin,0);s.push(RP(tx-14,b-34,tx+14,b-14));clipIn(s,[zz(tx-14,tx+14,b-34,b-14,2.6)],RP(tx-14,b-34,tx+14,b-14),[]);
  var mx=cx+f*RR(R,78,90);mug(s,sol,mx,b,12,18,1.4,-f);
  // tiled backsplash
  var t=[],g=RR(R,9,11);H(t,RP(4,4,296,b+10),g,0);H(t,RP(4,4,296,b+10),g,90);A(t,hatch(RP(4,4,296,b+10),g*2,45));behind(s,t,sol);return s;});

S('Nutcracker with walnuts',['Winter Evening Shells','Crack and Pick','Hinged Iron','The Hard Part','After Dinner Nuts'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),ty=RR(R,150,158);
  // lever nutcracker: two long handles hinged at one end, a walnut caught between the jaws
  var hx=cx-f*RR(R,70,76),hy=ty-RR(R,36,42),a=RR(R,0.12,0.2);
  var nx=hx+f*26,ny=hy+4;var nut=blob([[nx-8,ny-2],[nx-3,ny-9],[nx+5,ny-9],[nx+9,ny-1],[nx+5,ny+7],[nx-4,ny+7]],5);
  LY(s,sol,EP(hx,hy,6,6),0);s.push(circle(hx,hy,2));
  var up=tube([[hx,hy-2],[hx+f*60,hy-12],[hx+f*130,hy-22]],function(u){return 4-u*1.5;});LY(s,sol,up.P,0);clipIn(s,[rows(hx-140,hx+140,hy-30,hy,1.8)],up.P,[]);
  LY(s,sol,nut,0);clipIn(s,[curve([[nx-8,ny],[nx-3,ny-3],[nx+3,ny+2],[nx+8,ny-1]],4),zz(nx-9,nx+9,ny-9,ny+8,2)],nut,[]);
  var lo=tube([[hx,hy+4],[hx+f*60,hy+10],[hx+f*130,hy+12]],function(u){return 4-u*1.5;});LY(s,sol,lo.P,0);
  [up,lo].forEach(function(t){var e=t.P[Math.floor(t.P.length/2)];});
  // bowl of walnuts behind, shells and a pick on the table
  var bx=cx+f*RR(R,40,60),by=ty-6,bw=RR(R,46,52);var bowl=[[bx-bw,by-26]].concat(quad([bx-bw,by-26],[bx-bw*0.8,by],[bx,by],10).slice(1)).concat(quad([bx,by],[bx+bw*0.8,by],[bx+bw,by-26],10).slice(1));
  LY(s,sol,bowl,0);clipIn(s,[zz(bx-bw,bx+bw,by-26,by,2.8)],bowl.filter(function(p){return (p[0]-bx)*f>-bw*0.1;}).concat([[bx+f*bw*-0.1,by-26]]),[]);s.push(EP(bx,by-26,bw,5).concat([[bx+bw,by-26]]));
  for(var i=0;i<RI(R,5,6);i++){var wx=bx-bw*0.7+i*bw*0.3+RR(R,-3,3),wy=by-30-(i%2)*7;var W=EP(wx,wy,8,7);LY(s,sol,W,0);s.push([[wx,wy-7],[wx+RR(R,-1,1),wy+7]]);s.push(arc(wx-2,wy,4,5,PI*0.6,PI*1.4));}
  for(var k=0;k<RI(R,4,6);k++){var sx=cx+RR(R,-110,110),sy=ty+RR(R,-6,-2);if(Math.abs(sx-bx)<bw+6)continue;s.push(arc(sx,sy,RR(R,3,5),3,PI,TAU).concat([[sx-4,sy]]));}
  var px=cx+f*RR(R,-20,10);limb(s,sol,[[px-28,ty-3],[px,ty-5],[px+24,ty-6]],1.4,0.6,0,0);
  return onTable(s,R,ty,sol);});

S('Mantel clock',['Above the Fireplace','Tick in the Parlor','Westminster Hour','The Clock Nobody Winds','Quarter Past Seven'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),my=RR(R,96,104);
  // tombstone-shaped clock with a round face, hands, feet and a carved base
  var cw=RR(R,40,44),ch=RR(R,56,62),b=my-4,top=b-ch;
  var face=[cx,b-ch*0.55],fr=cw*0.62;
  var hh=RR(R,0,TAU),mh=RR(R,0,TAU);s.push([[face[0],face[1]],[face[0]+Math.cos(hh)*fr*0.5,face[1]+Math.sin(hh)*fr*0.5]]);s.push([[face[0],face[1]],[face[0]+Math.cos(mh)*fr*0.8,face[1]+Math.sin(mh)*fr*0.8]]);
  for(var i=0;i<12;i++){var a=i*TAU/12;s.push([[face[0]+Math.cos(a)*fr*0.86,face[1]+Math.sin(a)*fr*0.86],[face[0]+Math.cos(a)*fr*0.98,face[1]+Math.sin(a)*fr*0.98]]);}
  LY(s,sol,EP(face[0],face[1],fr,fr),0);LY(s,sol,EP(face[0],face[1],fr+3,fr+3),0);
  var body=[[cx-cw,b-6],[cx-cw,top+cw*0.6]].concat(arc(cx,top+cw*0.6+2,cw,cw*0.6+2,PI,TAU).slice(1)).concat([[cx+cw,b-6]]);LY(s,sol,body,0);
  clipIn(s,[zz(cx+f*cw*0.55,cx+f*cw,top,b,2)],body,[]);var base=RP(cx-cw-6,b-6,cx+cw+6,b);LY(s,sol,base,1.4,0);[-1,1].forEach(function(d){LY(s,sol,EP(cx+d*(cw-2),b+1,4,2),0);});
  // candlesticks and a photo frame along the mantel
  [-1,1].forEach(function(d){var x=cx+d*RR(R,68,76),cb=b,ch2=RR(R,36,44);var fl=blob([[x,cb-ch2-14],[x+2.5,cb-ch2-6],[x,cb-ch2-3],[x-2.5,cb-ch2-6]],4);LY(s,sol,fl,0);
    LY(s,sol,RP(x-3,cb-ch2,x+3,cb-18),0);H(s,RP(x,cb-ch2,x+3,cb-18),1,90);LY(s,sol,lathe(x,[cb-18,cb-14,cb-6,cb],[8,4,4,10]),0);});
  var px=cx-f*RR(R,108,118);var pf=RP(px-14,b-36,px+14,b);LY(s,sol,pf,0);s.push(rect(px-10,b-32,px+10,b-4));s.push(arc(px,b-14,6,8,PI,TAU));s.push(circle(px,b-24,3.5));
  // the mantel shelf and fireplace below with logs and a flame, brick surround
  var shelf=RP(14,my-4,286,my+4);LY(s,sol,shelf,0);s.push(rows(18,282,my-2,my+3,1.8));
  var fx0=cx-62,fx1=cx+62,fy=194,op=[[fx0,fy],[fx0,my+46]].concat(arc(cx,my+46,62,26,PI,TAU).slice(1)).concat([[fx1,fy]]);
  for(var l=0;l<3;l++){var lx=cx-30+l*22,ly=fy-10-(l===1?10:0);var LG=rot(RP(lx-26,ly-6,lx+26,ly+6),lx,ly,(l-1)*0.15);LY(s,sol,LG,0);s.push(rot(rows(lx-24,lx+24,ly-4,ly+4,3),lx,ly,(l-1)*0.15));}
  var fl2=[[cx-36,fy-24]];for(var x=cx-36;x<cx+36;x+=RR(R,7,10)){var hgt=RR(R,18,34);fl2.push([x+3,fy-24-hgt],[x+6,fy-26]);}LY(s,sol,fl2.concat([[cx+40,fy-24]]),0);
  s.push(op);clipIn(s,[rows(fx0,fx1,my+20,fy,2.4)],op.concat([[fx1,fy],[fx0,fy]]),[]);
  var sur=RP(24,my+4,276,196);clipIn(s,[brickS(24,my+4,276,196,RR(R,16,20),7)],sur,[op.concat([[fx0,fy]])]);s.push([[24,my+4],[24,196]]);s.push([[276,my+4],[276,196]]);
  var w=[];H(w,RP(4,4,296,my-4),RR(R,6.5,8),90);behind(s,w,sol);return s;});

S('Hurricane lamp on a sill',['Storm Season Light','Glass Chimney Glow','Wick Turned Low','Window Watch','Power Out on the Coast'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,135,160),sy=RR(R,160,166);
  // lamp: brass base, fuel fount, collar with wick key, bulbous glass chimney, flame and bail handle
  var b=sy-2,fl=b-62;
  var flame=blob([[cx,fl-16],[cx+4,fl-6],[cx+3,fl],[cx-3,fl],[cx-4,fl-6]],4);LY(s,sol,flame,0);s.push([[cx,fl+2],[cx,fl-4]]);
  var gl=lathe(cx,[b-102,b-94,b-78,b-62,b-48,b-40],[8,9,22,26,20,14]);s.push(poly(gl));clipIn(s,[zz(cx+f*12,cx+f*27,b-100,b-40,2.4)],gl,[flame]);sol.push(gl);
  var col=RP(cx-16,b-40,cx+16,b-34);LY(s,sol,col,0);LY(s,sol,EP(cx+f*20,b-37,3.5,3.5),0);
  var fount=lathe(cx,[b-34,b-28,b-14,b-8],[16,24,26,16]);LY(s,sol,fount,0);clipIn(s,[zz(cx+f*8,cx+f*28,b-36,b-6,1.8)],fount,[]);
  LY(s,sol,lathe(cx,[b-8,b-4,b],[10,18,20]),1.4,0);
  s.push(arc(cx,b-60,30,46,PI*1.05,TAU-0.05));
  // window: sash with panes, rain streaks outside, sill and a curtain edge
  var wx0=RR(R,40,60),wx1=300-RR(R,40,60),wy0=RR(R,14,20);var win=RP(wx0,wy0,wx1,sy-8);s.push(poly(win));
  var pane=[];var mx=(wx0+wx1)/2,my=(wy0+sy-8)/2;pane.push([[mx,wy0],[mx,sy-8]]);pane.push([[wx0,my],[wx1,my]]);pane.push([[wx0+4,wy0+4],[wx1-4,wy0+4],[wx1-4,sy-12],[wx0+4,sy-12],[wx0+4,wy0+4]]);behind(s,pane,sol);
  var rain=[];for(var x=wx0+8;x<wx1-6;x+=RR(R,7,10)){var y0=RR(R,wy0+6,wy0+30);rain.push([[x,y0],[x-3,y0+RR(R,14,26)]]);}
  var outside=[];A(outside,hatch(RP(wx0+4,wy0+4,wx1-4,sy-12),RR(R,5,6),RR(R,62,72)));behind(s,outside,sol.concat([RP(mx-2,wy0,mx+2,sy-8),RP(wx0,my-2,wx1,my+2)]));
  var sill=RP(wx0-12,sy-8,wx1+12,sy);LY(s,sol,sill,1.6,0);s.push([[wx0-12,sy],[wx0-12,sy+8],[wx1+12,sy+8],[wx1+12,sy]]);
  var ccx=wx0-4,cur=[[4,4],[ccx+16,4]].concat(curve([[ccx+16,4],[ccx+8,60],[ccx+14,120],[ccx+6,sy-8]],6)).concat([[4,sy-8]]);LY(s,sol,cur,0);clipIn(s,[zz(4,ccx+20,4,sy,3.2)],cur,[]);
  var wl=[];H(wl,RP(4,4,296,196),RR(R,7,9),90);behind(s,wl,sol.concat([win]));return s;});

S('Cast-iron radiator',['Clank at Six','Warm Wool Socks','Under the Tall Window','Steam Heat','Hissing Valve'],function(R){
  var s=[],sol=[],f=sgn(R),fy=RR(R,176,180),cx=RR(R,140,160);
  // socks drying on the top, then the radiator: columns with rounded tops and ornate bands, valve, feet, pipe
  var n=RI(R,9,11),cw=RR(R,10,11),rw=n*cw,x0=cx-rw/2,top=fy-RR(R,62,68),bot=fy-8;
  for(var k=0;k<2;k++){var sx=x0+rw*(0.25+k*0.45),sock=[[sx,top-4],[sx+12,top-4],[sx+12,top+22],[sx+20,top+28],[sx+18,top+34],[sx+4,top+30],[sx,top+24]];LY(s,sol,sock,0);clipIn(s,[rows(sx-2,sx+22,top+2,top+34,3)],sock,[]);s.push([[sx-1,top+2],[sx+13,top+2]]);}
  for(var i=0;i<n;i++){var x=x0+i*cw,col=[[x+1,bot]].concat(arc(x+cw/2,top+cw/2,cw/2-1,cw/2,PI,TAU)).concat([[x+cw-1,bot]]);LY(s,sol,col,0);
    s.push([[x+cw/2,top+8],[x+cw/2,bot-6]]);[top+14,bot-14].forEach(function(y){s.push(EP(x+cw/2,y,cw*0.3,2.5).concat([[x+cw*0.8,y]]));});if(i%2===0)H(s,RP(x+cw*0.62,top+20,x+cw-1.5,bot-20),1.3,90);}
  LY(s,sol,RP(x0-2,top+cw*0.8,x0+rw+2,top+cw*0.8+3),0);LY(s,sol,RP(x0-2,bot-4,x0+rw+2,bot),0);[x0+6,x0+rw-6].forEach(function(x){LY(s,sol,RP(x-3,bot,x+3,fy),0);});
  var vx=x0-f*0+(f>0?x0-14:x0+rw+14);var v=[[vx-5,bot-14],[vx+5,bot-14],[vx+5,bot-4],[vx-5,bot-4]];LY(s,sol,v,0);LY(s,sol,EP(vx,bot-20,7,2.5),0);LS(s,sol,[[vx,bot-18],[vx,bot-14]]);
  LY(s,sol,RP(vx-2.5,bot-4,vx+2.5,fy),0);
  // tall window above with a blind, skirting board, floorboards
  var wx0=cx-RR(R,56,64),wx1=cx+RR(R,56,64),win=RP(wx0,8,wx1,top-14);s.push(poly(win));s.push(rect(wx0+5,12,wx1-5,top-18));
  var bl=RP(wx0+5,12,wx1-5,RR(R,40,60));LY(s,sol,bl,0);s.push(rows(wx0+5,wx1-5,16,bl[2][1]-2,3.2));s.push([[cx,bl[2][1]],[cx,bl[2][1]+12]]);LY(s,sol,EP(cx,bl[2][1]+14,2.5,2.5),0);
  var pn=[];pn.push([[cx,bl[2][1]],[cx,top-18]]);pn.push([[wx0+5,(bl[2][1]+top-18)/2],[wx1-5,(bl[2][1]+top-18)/2]]);A(pn,hatch(RP(wx0+5,bl[2][1],wx1-5,top-18),RR(R,6,7),55));behind(s,pn,sol);
  LY(s,sol,RP(wx0-8,top-14,wx1+8,top-9),0);
  return room(s,R,fy,sol.concat([win]),'stripes');});

S('Ceiling fan with a light',['Slow Turn in July','Blades Over the Bed','Pull Chain Summer','Looking Up from the Pillow','Lazy Air'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,74,82),a0=R()*TAU;
  // view from below: light bowl, motor housing, four blades in perspective, downrod and canopy, pull chains
  var bowl=EP(cx,cy+16,16,10);LY(s,sol,bowl,0);clipIn(s,[flatY(spiral(cx,cy+16,2,15,3,0),cy+16,0.66)],bowl,[]);
  var ch=[];for(var y=cy+26;y<cy+50;y+=3)ch.push([cx+RR(R,-0.5,0.5),y]);s.push(ch);LY(s,sol,blob([[cx,cy+50],[cx+3,cy+54],[cx,cy+58],[cx-3,cy+54]],3),0);
  var mot=EP(cx,cy,26,11);LY(s,sol,mot,0);s.push(arc(cx,cy+2,26,11,0,PI));H(s,arc(cx,cy+2,26,11,0.15,PI-0.15).concat(arc(cx,cy,24,9,PI-0.2,0.2)),1.4,90);
  for(var k=0;k<4;k++){var a=a0+k*TAU/4,c=Math.cos(a),sn=Math.sin(a);var ax=[cx+c*22,cy+sn*9],tip=[cx+c*128,cy+sn*54];
    var nx=-sn*0.42,ny=c,wi=RR(R,13,15);var bl=[[ax[0]+nx*6,ax[1]+ny*3],[tip[0]+nx*wi,tip[1]+ny*wi*0.42],[tip[0]-nx*wi,tip[1]-ny*wi*0.42],[ax[0]-nx*6,ax[1]-ny*3]];
    bl=[bl[0]].concat(quad(bl[1],[tip[0]+c*8,tip[1]+sn*3.5],bl[2],8)).concat([bl[3]]);LY(s,sol,bl,0);clipIn(s,[rows(cx-140,cx+140,cy-60,cy+60,RR(R,2.4,3))],bl,[]);}
  LY(s,sol,RP(cx-3,8,cx+3,cy-8),0);LY(s,sol,lathe(cx,[4,10],[14,8]),0);
  // the ceiling and the top of the walls: crown moulding corner lines and a skylight
  var c=[];c.push([[4,RR(R,150,160)],[RR(R,60,80),RR(R,120,130)],[300-RR(R,60,80),RR(R,120,130)],[296,RR(R,150,160)]]);
  var cl=c[0];c.push([[cl[1][0],cl[1][1]],[cl[1][0],196]]);c.push([[cl[2][0],cl[2][1]],[cl[2][0],196]]);
  A(c,hatch([[4,cl[0][1]],[cl[1][0],cl[1][1]],[cl[1][0],196],[4,196]],RR(R,4.5,5.5),90));A(c,hatch([[296,cl[3][1]],[cl[2][0],cl[2][1]],[cl[2][0],196],[296,196]],RR(R,4.5,5.5),90));
  var wy=RR(R,160,170),wx=pick(R,[RR(R,110,130),RR(R,170,190)]);c.push(rect(wx-24,wy,wx+24,196));c.push([[wx,wy],[wx,196]]);
  c.push(rows(4,296,6,cl[1][1]-6,RR(R,4.6,5.4)));var cw2=cl[2][0]-cl[1][0];c.push(rect(cl[1][0]+cw2*0.6,cl[1][1]+14,cl[1][0]+cw2*0.9,cl[1][1]+60));
  behind(s,c,sol);return s;});

S('Lava lamp',['Slow Wax Weather','Rising and Falling','Groovy Den','Warm Blobs','Midnight Glow'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),ty=RR(R,158,164);
  // cone base, tapered bottle with blobs drifting inside, small cap
  var b=ty-2,bb=b-40,bt=bb-RR(R,86,94);
  LY(s,sol,lathe(cx,[bt-12,bt],[6,10]),0);
  var bot=lathe(cx,[bt,bb],[10,24]);
  var blobs=[];var n=RI(R,4,5);for(var i=0;i<n;i++){var t=(i+0.5)/n,y=bt+8+t*(bb-bt-14),wmax=10+t*14-3,r=RR(R,5,Math.min(9,wmax)),x=cx+RR(R,-wmax+r,wmax-r);
    var B=blob([[x,y-r*1.3],[x+r,y-r*0.3],[x+r*0.8,y+r],[x-r*0.6,y+r*1.1],[x-r,y-r*0.2]],5);blobs.push(B);}
  var pool=[[cx-23,bb-4]].concat(curve([[cx-23,bb-4],[cx-10,bb-10],[cx,bb-16],[cx+8,bb-9],[cx+23,bb-4]],5)).concat([[cx+24,bb]]).concat([[cx-24,bb]]);blobs.push(pool);
  blobs.forEach(function(B){s.push(poly(B));H(s,B,1.4,f*40);});s.push(poly(bot));clipIn(s,[zz(cx+f*12,cx+f*26,bt,bb,2.6)],bot,blobs);sol.push(bot);
  var base=lathe(cx,[bb,bb+12,b-4,b],[24,20,30,30]);LY(s,sol,base,0);clipIn(s,[rows(cx-32,cx+32,bb+2,b,2)],base,[]);
  // glow lines around it, side table, a stack of records and a couch arm
  var gl=[];for(var k=0;k<10;k++){var a=-PI*0.1-k*PI*0.09;gl.push([[cx+Math.cos(a)*44,bt+40+Math.sin(a)*30],[cx+Math.cos(a)*58,bt+40+Math.sin(a)*40]]);}gl.forEach(function(g){g.forEach(function(p){if(f<0)p[0]=2*cx-p[0];});});behind(s,gl,sol);
  var rx=cx+f*RR(R,60,70);for(var r=0;r<RI(R,4,6);r++){var y=b-r*4;LY(s,sol,RP(rx-26+RR(R,-2,2),y-4,rx+26+RR(R,-2,2),y),0);}
  var cx2=cx-f*RR(R,110,120);var arm=[[cx2-40,196],[cx2-40,ty-20]].concat(arc(cx2,ty-20,40,22,PI,TAU).slice(1)).concat([[cx2+40,196]]);LY(s,sol,arm,0);clipIn(s,[zz(cx2-40,cx2+40,ty-44,196,3.4)],arm,[]);
  return wallT(s,R,ty,sol);});

S('High chair with a bib',['Breakfast Throne','Spoon Practice','Strapped In for Peas','Tray Full of Crumbs','Little Seat at the Table'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,135,160),fy=RR(R,176,180);
  // tray with a bowl and spoon, seat, back with spindles, bib over the back, splayed legs with a footrest
  var sy=fy-RR(R,70,76),ty=sy-16,bw=26;
  var bowl=[[cx+f*28-12,ty-8],[cx+f*28+12,ty-8],[cx+f*28+8,ty-1],[cx+f*28-8,ty-1]];LY(s,sol,bowl,0);s.push(EP(cx+f*28,ty-8,12,2.4).concat([[cx+f*28+12,ty-8]]));limb(s,sol,[[cx+f*30,ty-10],[cx+f*40,ty-20],[cx+f*46,ty-24]],1.2,0.8,0,0);
  var tray=[[cx+f*bw*0.2,ty],[cx+f*(bw+40),ty],[cx+f*(bw+44),ty+5],[cx+f*bw*0.2,ty+5]];LY(s,sol,tray,1.4,0);LY(s,sol,[[cx+f*(bw+24),ty+5],[cx+f*(bw+26),ty+5],[cx+f*bw*0.6,sy],[cx+f*bw*0.4,sy]],0);
  var bib=[[cx-f*bw*0.9,sy-46],[cx-f*bw*0.2,sy-46],[cx-f*bw*0.1,sy-30]].concat(arc(cx-f*bw*0.5,sy-24,bw*0.45,16,f>0?0:PI,f>0?PI:0)).concat([[cx-f*bw*0.95,sy-30]]);
  LY(s,sol,bib,0);clipIn(s,[scallopRows(cx-bw*2,cx+bw*2,sy-40,sy,5,3)],bib,[]);
  var back=[[cx-f*bw,sy],[cx-f*(bw+6),sy-60],[cx-f*(bw-14),sy-64],[cx-f*(bw-16),sy]];LY(s,sol,back,0);for(var i=0;i<3;i++){var t=(i+1)/4;s.push([[cx-f*(bw+3-t*20),sy-58],[cx-f*(bw-t*16),sy-4]]);}
  var seat=[[cx-f*bw,sy],[cx+f*bw,sy],[cx+f*bw,sy+6],[cx-f*bw,sy+6]];LY(s,sol,seat,1.4,0);
  [[-bw+2,-bw-16],[bw-2,bw+16],[-bw+8,-bw-6],[bw-8,bw+6]].forEach(function(l,i){var P=tube([[cx+f*l[0],sy+6],[cx+f*l[1],fy]],function(){return 2.2;});LY(s,sol,P.P,i<2?0:1.2,90);});
  LY(s,sol,RP(cx-bw-10,fy-26,cx+bw+10,fy-22),0);
  // a spill of cereal on the floor and the kitchen table edge behind
  for(var k=0;k<RI(R,5,8);k++){var x=cx+RR(R,-50,50),y=fy+RR(R,4,12);s.push(EP(x,y,2,1.2).concat([[x+2,y]]));}
  var tx=cx+f*RR(R,90,100);var tb=RP(tx-60,fy-62,tx+60,fy-56);LY(s,sol,tb,1.4,0);[tx-50,tx+50].forEach(function(x){LY(s,sol,RP(x-3,fy-56,x+3,fy),0);});
  var jug=lathe(tx,[fy-92,fy-86,fy-62],[8,12,14]);LY(s,sol,jug,0);s.push(arc(tx+f*14,fy-78,6,8,-PI/2,PI/2).map(function(p){return [f>0?p[0]:2*tx-p[0],p[1]];}));
  return room(s,R,fy,sol);});

S('Hatbox with a hat',['Saved for Sundays','Ribbon and Felt','Out of the Closet','Grandmother\'s Hat','Ready for the Races'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,130,150),ty=RR(R,158,164);
  // brimmed hat with band and bow, sitting on the tilted lid; round striped box with a cord handle
  var b=ty-4,bw=RR(R,46,52),bh=RR(R,54,60),top=b-bh,ry=bw*0.28;
  var lidC=[cx+f*6,top-8];var lid=rot(EP(lidC[0],lidC[1],bw+3,ry+1),lidC[0],lidC[1],-f*0.12);
  var hc=[lidC[0]+f*4,lidC[1]-12];var crown=[[hc[0]-20,hc[1]]].concat(quad([hc[0]-20,hc[1]],[hc[0]-22,hc[1]-32],[hc[0],hc[1]-30],10).slice(1)).concat(quad([hc[0],hc[1]-30],[hc[0]+22,hc[1]-32],[hc[0]+20,hc[1]],10).slice(1));
  var bow=[[hc[0]+f*14,hc[1]-8],[hc[0]+f*24,hc[1]-16],[hc[0]+f*26,hc[1]-4],[hc[0]+f*14,hc[1]-6],[hc[0]+f*20,hc[1]+4],[hc[0]+f*12,hc[1]+6]];LY(s,sol,bow,0);
  var band=RP(hc[0]-21,hc[1]-8,hc[0]+21,hc[1]);LY(s,sol,band,1.2,0);LY(s,sol,crown,0);clipIn(s,[zz(hc[0]-22,hc[0]+22,hc[1]-32,hc[1],2.4)],crown.filter(function(p){return (p[0]-hc[0])*f>-4;}).concat([[hc[0]-f*4,hc[1]]]),[]);s.push(quad([hc[0]-8,hc[1]-28],[hc[0],hc[1]-20],[hc[0]+8,hc[1]-28],6));
  var brim=EP(hc[0],hc[1]+1,38,9);LY(s,sol,brim,0);s.push(arc(hc[0],hc[1]+1,32,6,0.2,PI-0.2));
  LY(s,sol,lid,0);var rim=rot([[lidC[0]-bw-3,lidC[1]],[lidC[0]-bw-3,lidC[1]+7]].concat(arc(lidC[0],lidC[1]+7,bw+3,ry+1,PI,0)).concat([[lidC[0]+bw+3,lidC[1]]]),lidC[0],lidC[1],-f*0.12);LY(s,sol,rim,1.4,90);
  s.push(curve([[cx-bw*0.5,top+ry*0.6],[cx,top-30],[cx+bw*0.5,top+ry*0.6]],6));
  var body=[[cx-bw,top],[cx-bw,b]].concat(arc(cx,b,bw,ry,PI,0)).concat([[cx+bw,b],[cx+bw,top]]);LY(s,sol,body,0);
  var st=[];for(var x=cx-bw+6;x<cx+bw;x+=12)st.push([[x,top],[x,b+ry*Math.sqrt(Math.max(0,1-Math.pow((x-cx)/bw,2)))]]);clipIn(s,st,body,[]);
  H(s,RP(cx+f*bw*0.55,top,cx+f*bw,b),1.6,90);
  // gloves and a second box behind
  var gx=cx-f*RR(R,82,92);var glove=[[gx-18,ty],[gx-14,ty-8],[gx+6,ty-10],[gx+12,ty-16],[gx+16,ty-14],[gx+14,ty-6],[gx+20,ty-4],[gx+18,ty]];LY(s,sol,glove,0);s.push(rows(gx-14,gx+4,ty-6,ty-1,2.4));
  var x2=cx+f*RR(R,78,86),r2=RR(R,30,34);LY(s,sol,EP(x2,b-36,r2,r2*0.28),0);var b2=[[x2-r2,b-36],[x2-r2,b]].concat(arc(x2,b,r2,r2*0.28,PI,0)).concat([[x2+r2,b],[x2+r2,b-36]]);LY(s,sol,b2,0);clipIn(s,[hatch(b2,RR(R,3,3.6),45)[0]||[]].concat(hatch(b2,RR(R,6,7),-45)),b2,[]);
  return onTable(s,R,ty,sol);});

S('Rain gauge on a fence post',['Half an Inch Overnight','Measured Weather','Morning Reading','The Garden Keeps Count','After the Squall'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),px=RR(R,120,170);
  // gauge: clear tube with marks and water level, funnel top, bracket on a weathered post
  var gt=gy-RR(R,118,126),gb=gt+70,wl=gb-RR(R,14,30);
  var fun=[[px-14,gt],[px+14,gt],[px+7,gt+10],[px-7,gt+10]];LY(s,sol,fun,0);H(s,fun,1.6,0);
  var tubeP=RP(px-7,gt+10,px+7,gb);s.push(poly(tubeP));for(var y=gt+16;y<gb-2;y+=4)s.push([[px-7,y],[px-7+(Math.round((y-gt)/4)%5===0?7:3.5),y]]);
  clipIn(s,[waterS(R,px-8,px+8,wl,gb,1.6,0.3)],tubeP,[]);s.push(wave(px-7,px+7,wl,0.6,6,0));sol.push(tubeP);
  LY(s,sol,RP(px-10,gb,px+10,gb+5),0);
  var post=RP(px+8,gt+12,px+30,gy);LY(s,sol,post,0);s.push([[px+8,gt+12],[px+19,gt+4],[px+30,gt+12]]);clipIn(s,[rows(px,px+34,gt,gy,3).map(function(p){return [p[0],p[1]+Math.sin(p[0]*0.3)];})],post,[]);
  [gt+28,gb+3].forEach(function(y){LY(s,sol,RP(px+4,y-2,px+10,y+2),0);});
  // fence rails off to one side, a robin on the rail, vegetable rows and a shed
  var rx1=f>0?296:4;[gt+40,gt+80].forEach(function(y){var rl=[[px+19,y],[rx1,y+RR(R,-3,3)],[rx1,y+6],[px+19,y+6]];LY(s,sol,rl,0);});
  var fx=px+f*RR(R,70,90);LY(s,sol,RP(fx-8,gt+30,fx+8,gy),0);perched(s,px+f*RR(R,40,54),gt+40,RR(R,5,6),f);
  var rows2=[];for(var k=0;k<5;k++){var y=gy+6+k*6;rows2.push(tufts(4,296,y,4,R));}A(bg,rows2);
  var sx=px-f*RR(R,90,110);var shed=[[sx-30,gy],[sx-30,gy-40],[sx,gy-60],[sx+30,gy-40],[sx+30,gy]];bg.push(poly(shed));H(bg,[[sx-30,gy-40],[sx,gy-60],[sx+30,gy-40]],2,0);bg.push(rect(sx-8,gy-30,sx+8,gy));bg.push(rows(sx-30,sx+30,gy-38,gy-2,4));
  bg.push([[4,gy],[296,gy]]);hills(bg,R,gy-2,RR(R,14,22),5);
  return fin(s,R,bg,sol,gy-3);});

S('Curling stone on the ice',['Hurry Hard','Into the House','Granite on Pebble','Last Rock of the End','The Draw to the Button'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,120,150),sy=RR(R,150,156);
  // stone: handle, polished top, dark granite band, striker band
  var rx=RR(R,46,50),ry=rx*0.32,h=RR(R,28,32),top=sy-h;
  var hd=tube(curve([[cx-f*24,top-2],[cx-f*24,top-14],[cx+f*10,top-16],[cx+f*36,top-12]],6),function(){return 3.4;});LY(s,sol,hd.P,1.2,90);LY(s,sol,RP(cx-f*28-3,top-6,cx-f*20+3,top+2),0);
  var tp=EP(cx,top,rx*0.92,ry*0.92);LY(s,sol,tp,0);s.push(EP(cx,top,rx*0.55,ry*0.55).concat([[cx+rx*0.55,top]]));
  var bd=[[cx-rx*0.92,top],[cx-rx,top+h*0.35]].concat(arc(cx,top+h*0.35,rx,ry,PI,0).reverse().reverse()).concat([[cx+rx,top+h*0.35],[cx+rx*0.92,top]]);
  var band=[[cx-rx,top+h*0.35],[cx-rx,sy-h*0.25]].concat(arc(cx,sy-h*0.25,rx,ry,PI,0)).concat([[cx+rx,sy-h*0.25]]).concat(arc(cx,top+h*0.35,rx,ry,0,PI));
  LY(s,sol,band,0);clipIn(s,[zz(cx-rx,cx+rx,top,sy+ry,1.6)],band,[]);
  var low=[[cx-rx,sy-h*0.25],[cx-rx*0.9,sy]].concat(arc(cx,sy,rx*0.9,ry*0.9,PI,0)).concat([[cx+rx*0.9,sy],[cx+rx,sy-h*0.25]]);LY(s,sol,low,0);H(s,low.filter(function(p){return (p[0]-cx)*f>rx*0.3;}).concat([[cx+f*rx*0.3,sy]]),1.4,90);
  LY(s,sol,[[cx-rx*0.92,top],[cx-rx,top+h*0.35],[cx+rx,top+h*0.35],[cx+rx*0.92,top]],0);
  // a broom head sweeping ahead, the house rings, hog line, boards at the back, a second stone far off
  var bx=cx+f*RR(R,92,104),by=sy+RR(R,4,10);var bh=rot(RP(bx-24,by-6,bx+24,by+4),bx,by,f*0.2);LY(s,sol,bh,1.4,0);LY(s,sol,tube([[bx,by-6],[bx-f*20,by-80],[bx-f*30,by-120]],function(){return 2.4;}).P,0);
  var ic=[],hc=[cx+f*RR(R,40,70),sy+RR(R,14,22)];[110,80,50,22].forEach(function(r){ic.push(EP(hc[0],hc[1],r,r*0.16).concat([[hc[0]+r,hc[1]]]));});
  ic.push([[4,RR(R,108,114)],[296,RR(R,108,114)]]);ic.push(rows(4,296,RR(R,94,98),104,3.2));
  var x2=cx-f*RR(R,90,110),y2=RR(R,118,122);ic.push(EP(x2,y2,14,4).concat([[x2+14,y2]]));ic.push(rect(x2-14,y2,x2+14,y2+6));ic.push([[x2,y2-4],[x2+f*12,y2-6]]);
  behind(s,ic,sol);var back=[];back.push(RP(4,70,296,92));back.push(zz(4,296,70,92,RR(R,14,18)));A(back,hatch(RP(4,4,296,70),RR(R,3.6,4.2),90));back.push(rows(4,296,126,194,RR(R,7,9)));behind(s,back,sol);return s;});

S('Claw machine',['One More Try','The Prize Is Right There','Three Prongs, No Grip','Arcade Lights','Almost Had It'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),fy=RR(R,178,182);
  // cabinet: marquee, glass box with the claw and a heap of soft toys, control panel, chute
  var w=RR(R,52,56),x0=cx-w,x1=cx+w,mt=RR(R,10,16),gt=mt+26,gb=gt+RR(R,78,84),pb=gb+18;
  var cl=[cx+RR(R,-20,20),gt+RR(R,20,34)];LS(s,sol,[[cl[0],gt+4],[cl[0],cl[1]-6]]);LY(s,sol,RP(cl[0]-6,cl[1]-8,cl[0]+6,cl[1]),0);
  [-1,0,1].forEach(function(d){limb(s,sol,[[cl[0]+d*4,cl[1]],[cl[0]+d*10,cl[1]+8],[cl[0]+d*6,cl[1]+16]],1.3,0.9,0,0);});
  LY(s,sol,RP(x0+4,gt+2,x1-4,gt+6),0);
  var hy=gb-RR(R,26,32);var toys=[];for(var i=0;i<7;i++){var tx=x0+12+i*(2*w-24)/6+RR(R,-3,3),tyy=hy+(i%2)*10+RR(R,-3,3),r=RR(R,8,10);
    var T=blob([[tx-r,tyy+r*0.6],[tx-r*0.9,tyy-r*0.4],[tx-r*0.5,tyy-r*1.1],[tx,tyy-r*0.8],[tx+r*0.5,tyy-r*1.1],[tx+r*0.9,tyy-r*0.4],[tx+r,tyy+r*0.6]],4);toys.push(T);}
  toys.sort(function(a,b){return b[0][1]-a[0][1];});toys.forEach(function(T,i){LY(s,sol,T,i%3===0?1.6:0,45);var c=T[0],e=[(T[6*4][0]+T[0][0])/2,T[12][1]+4];});
  var heap=RP(x0+4,hy+4,x1-4,gb);clipIn(s,[rows(x0,x1,hy,gb,2.2)],heap,[]);
  var glass=RP(x0,gt,x1,gb);s.push(poly(glass));clipIn(s,[[[x0+8,gb-10],[x0+30,gt+10]],[[x0+14,gb-10],[x0+36,gt+10]]],glass,[]);sol.push(glass);
  var mq=RP(x0-4,mt,x1+4,gt);LY(s,sol,mq,0);var bulbs=[];for(var x=x0;x<=x1;x+=8)bulbs.push([x,mt+3],[x+2,mt+6],[x+4,mt+3]);s.push(bulbs);s.push(rect(x0+10,mt+10,x1-10,gt-5));s.push(rows(x0+12,x1-12,mt+12,gt-7,3));
  var panel=[[x0-6,gb],[x1+6,gb],[x1+10,pb],[x0-10,pb]];LY(s,sol,panel,0);var jx=cx-f*20;LY(s,sol,EP(jx,gb-6,4,4),0);LY(s,sol,RP(jx-1.5,gb-3,jx+1.5,gb+6),0);LY(s,sol,EP(cx+f*20,gb+9,6,3),1,0);
  var body=RP(x0-6,pb,x1+6,fy);LY(s,sol,body,0);var ch=RP(cx+f*10,pb+14,cx+f*40,pb+34);LY(s,sol,ch,1.6,0);LY(s,sol,RP(cx-f*28-6,pb+10,cx-f*28+6,pb+24),0);s.push([[cx-f*28,pb+13],[cx-f*28,pb+21]]);
  clipIn(s,[zz(x1-10,x1+6,pb,fy,2.2)],RP(x1-10,pb,x1+6,fy),[ch]);
  // a second cabinet behind, patterned arcade carpet
  var x2=cx+f*RR(R,100,112);var c2=RP(x2-34,mt+20,x2+34,fy-4);LY(s,sol,c2,0);clipIn(s,[zz(x2-34,x2+34,mt+20,fy,3)],c2,[]);
  var cp=[];var fl=[[4,fy],[296,fy],[296,196],[4,196]];cp.push([[4,fy],[296,fy]]);A(cp,hatch(fl,4,30));A(cp,hatch(fl,4,-30));A(cp,hatch(RP(4,4,296,fy),RR(R,8,9),90));behind(s,cp,sol);return s;});

S('Bird bath in a garden',['Splash Before Breakfast','Sparrow Spa','Stone Bowl, Shallow','Garden Visitors','Morning Dip'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174),f=sgn(R),cx=RR(R,135,165);
  // two birds on the rim, the shallow bowl with ripples, fluted pedestal, square plinth
  var ry=gy-RR(R,70,76),rw=RR(R,52,58);
  perched(s,cx-f*rw*0.6,ry-2,RR(R,6,7),f);if(R()<0.8)perched(s,cx+f*rw*0.5,ry-2,RR(R,5,6),-f);
  var rim=EP(cx,ry,rw,rw*0.18);LY(s,sol,rim,0);clipIn(s,[waterS(R,cx-rw,cx+rw,ry-6,ry+8,2,0.4)],EP(cx,ry,rw*0.85,rw*0.14),[]);
  var bowl=[[cx-rw,ry]].concat(quad([cx-rw,ry],[cx-rw*0.6,ry+24],[cx,ry+24],10).slice(1)).concat(quad([cx,ry+24],[cx+rw*0.6,ry+24],[cx+rw,ry],10).slice(1));LY(s,sol,bowl,0);
  clipIn(s,[zz(cx-rw,cx+rw,ry,ry+26,RR(R,3,3.6))],bowl.filter(function(p){return (p[0]-cx)*f>0;}).concat([[cx,ry]]),[]);
  var ped=lathe(cx,[ry+20,ry+30,gy-20,gy-12],[10,12,14,22]);LY(s,sol,ped,0);clipIn(s,[zz(cx-24,cx+24,ry+20,gy-12,4)],ped,[]);
  LY(s,sol,RP(cx-28,gy-12,cx+28,gy),1.6,0);
  // flower border behind, hedge and stepping stones
  var fb=[];for(var k=0;k<RI(R,9,12);k++){var x=RR(R,8,292),h=RR(R,22,46);fb.push([[x,gy],[x+RR(R,-3,3),gy-h]]);fb.push(scallop(x,gy-h-4,5,5,6,0.3));}A(bg,fb);
  var hd=[];var hy=gy-RR(R,56,64),top=[[4,hy]];for(var x=4;x<=296;x+=8)top.push([x+4,hy-RR(R,2,6)],[x+8,hy]);hd.push(top);A(hd,hatch([[4,hy],[296,hy],[296,gy],[4,gy]],2.6,RR(R,60,75)));A(bg,hd);
  var stp=[];for(var j=0;j<4;j++){var x=cx+f*(40+j*40),y=gy+8+j*7;stp.push(EP(x,y,14,4).concat([[x+14,y]]));}behind(s,stp,sol);
  gnd(bg,R,gy);return fin(s,R,bg,sol,hy-2);});

S('Amaryllis in a pot',['Four Trumpets','December Bloom','Stalk on the Sill','Red Before Christmas','Open All at Once'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,135,160),ty=RR(R,166,172);
  // four trumpet flowers at the top of a tall stalk, strap leaves, the bulb in a clay pot
  var pb=ty-2,pt=pb-RR(R,38,42),st=pt-RR(R,66,74),sx=cx+f*RR(R,4,10);
  [-PI*0.88,-PI*0.62,-PI*0.38,-PI*0.12].forEach(function(a0){var a=a0+RR(R,-0.08,0.08),L=RR(R,26,32),fc=[sx+Math.cos(a)*L,st+Math.sin(a)*L*0.8-6];
    LY(s,sol,EP(fc[0],fc[1],3,3),0.8,0);for(var m=0;m<5;m++){var am=a+(m-2)*0.25;s.push([fc,[fc[0]+Math.cos(am)*12,fc[1]+Math.sin(am)*12]]);}
    var sq=RR(R,0.7,0.85),rot0=R()*PI;for(var k=0;k<6;k++){var pa=rot0+k*PI/3,tip=[fc[0]+Math.cos(pa)*21,fc[1]+Math.sin(pa)*21*sq];var P=lens(fc,tip,6.5);LY(s,sol,P,0);s.push([lerp(fc,tip,0.25),lerp(fc,tip,0.8)]);if(k%2===0)H(s,P,1.5,pa*180/PI+90);}
    LY(s,sol,tube([[sx,st],lerp([sx,st],fc,0.5),fc],function(){return 1.4;}).P,0);});
  var stalk=tube([[sx,st],[sx-f*2,(st+pt)/2],[cx,pt-6]],function(){return 2.6;});LY(s,sol,stalk.P,0);
  for(var l=0;l<3;l++){var d=l-1,lp=[[cx+d*6,pt-6],[cx+d*26+f*4,pt-50],[cx+d*44,pt-70-l*6]];var lt=tube(curve(lp,6),function(u){return 4.5*(1-u*0.8);});LY(s,sol,lt.P,0);s.push(curve(lp,6).slice(0,-6));}
  var bulb=blob([[cx-16,pt],[cx-12,pt-12],[cx,pt-16],[cx+12,pt-12],[cx+16,pt]],4);LY(s,sol,bulb,0);s.push(arc(cx,pt-2,10,10,PI*1.2,PI*1.8));
  var pot=[[cx-30,pt],[cx+30,pt],[cx+24,pb],[cx-24,pb]];var rim=RP(cx-33,pt-2,cx+33,pt+8);LY(s,sol,rim,0);LY(s,sol,pot,0);clipIn(s,[zz(cx+f*8,cx+f*34,pt,pb,2.2)],pot,[]);
  LY(s,sol,EP(cx,pb+2,34,4),0);
  // a window frame behind, snow outside, a ribbon on the pot
  s.push(curve([[cx-28,pt+18],[cx-8,pt+22],[cx+10,pt+16],[cx+26,pt+20]],5));
  var w=[];var wx0=cx-RR(R,90,100),wx1=cx+RR(R,90,100);w.push(rect(wx0,10,wx1,ty-14));w.push([[cx,10],[cx,ty-14]]);w.push([[wx0,(ty-4)/2],[wx1,(ty-4)/2]]);
  for(var k2=0;k2<RI(R,14,20);k2++){var x=RR(R,wx0+6,wx1-6),y=RR(R,16,ty-20);w.push([[x-1.5,y],[x+1.5,y]]);}behind(s,w,sol);
  return wallT(s,R,ty,sol.concat([RP(wx0,10,wx1,ty-14)]));});

S('Kohlrabi on a cutting board',['Space Turnip','Leaves Like Antennae','Halved for the Slaw','Market Haul','Purple Globe'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,125,145),ty=RR(R,160,166);
  // whole kohlrabi: globe with leaf stalks shooting out of its sides, a halved one, knife, board
  var b=ty-10,r=RR(R,30,34),c=[cx,b-r];
  for(var i=0;i<6;i++){var a=-PI*0.15-i*PI*0.14,p0=[c[0]+Math.cos(a)*r*0.8,c[1]+Math.sin(a)*r*0.8],p1=[c[0]+Math.cos(a)*(r+RR(R,30,50)),c[1]+Math.sin(a)*(r+RR(R,40,64))];
    var lp=[p0,lerp(p0,p1,0.5),p1];var tip=p1,lf=blob([tip,[tip[0]+RR(R,-14,14)+Math.cos(a)*16,tip[1]+Math.sin(a)*18],[tip[0]+Math.cos(a)*26,tip[1]+Math.sin(a)*30-6],[tip[0]+Math.cos(a)*14+8,tip[1]+Math.sin(a)*12]],4);
    LY(s,sol,lf,0);s.push([tip,[tip[0]+Math.cos(a)*22,tip[1]+Math.sin(a)*24-4]]);LY(s,sol,tube(lp,function(){return 1.6;}).P,0);}
  var G=EP(c[0],c[1],r,r*0.92);LY(s,sol,G,0);shadeE(s,c[0],c[1],r,r*0.92,1.6,70,f,0.25);
  for(var k=0;k<3;k++){var a2=PI*(0.2+k*0.25);s.push(arc(c[0]+Math.cos(a2)*r*0.6,c[1]+Math.sin(a2)*r*0.6,3,2,0,TAU));}
  var hx=cx+f*RR(R,70,78),hr=RR(R,22,25);var half=[[hx-hr,b]].concat(arc(hx,b,hr,hr*0.95,PI,TAU).slice(1));LY(s,sol,half,0);s.push(spiral(hx,b-hr*0.45,1,hr*0.55,2,0));s.push(arc(hx,b,hr*0.82,hr*0.78,PI,TAU));
  var kx=cx-f*RR(R,52,62),kn=[[kx-f*50,b+2],[kx+f*20,b-2],[kx+f*24,b+2],[kx-f*50,b+5]];LY(s,sol,kn,0);var hk=RP(Math.min(kx+f*20,kx+f*54),b-2,Math.max(kx+f*20,kx+f*54),b+4);LY(s,sol,hk,1.4,0);
  var bd=[[cx-110,b+6],[cx+110,b+6],[cx+114,ty],[cx-114,ty]];LY(s,sol,bd,0);s.push(rows(cx-108,cx+108,b+8,ty-1,2.8));
  return onTable(s,R,ty,sol);});

// ---- batch 30 chunk B: places, vehicles, plants, weather ----
S('Root cellar in a hillside',['Potatoes Till Spring','Door into the Hill','Cool and Dark','Winter Larder','Under the Sod'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,170,176),f=sgn(R),cx=RR(R,130,170);
  // stone arch face with a plank door, set into a grassy mound; a lantern hook, crates and a path
  var aw=RR(R,40,46),ah=RR(R,48,54),dw=RR(R,18,21),dh=ah-10;
  var door=[[cx-dw,gy],[cx-dw,gy-dh+dw]].concat(arc(cx,gy-dh+dw,dw,dw,PI,TAU).slice(1)).concat([[cx+dw,gy]]);LY(s,sol,EP(cx+f*dw*0.6,gy-dh*0.45,2,2),0);
  LY(s,sol,RP(cx-dw+2,gy-dh*0.75,cx+dw-2,gy-dh*0.75+4),0);LY(s,sol,RP(cx-dw+2,gy-14,cx+dw-2,gy-10),0);
  LY(s,sol,door,0);clipIn(s,[zz(cx-dw,cx+dw,gy-dh,gy,4.4)],door,[]);
  var arch=[[cx-aw,gy],[cx-aw,gy-ah+aw]].concat(arc(cx,gy-ah+aw,aw,aw,PI,TAU).slice(1)).concat([[cx+aw,gy]]);
  var vs=[];for(var k=0;k<=10;k++){var a=PI+k*PI/10;vs.push([[cx+Math.cos(a)*(dw+1),gy-dh+dw+Math.sin(a)*(dw+1)],[cx+Math.cos(a)*aw,gy-ah+aw+Math.sin(a)*aw]]);}
  [-1,1].forEach(function(d){for(var y=gy-6;y>gy-dh+dw;y-=RR(R,6,8))vs.push([[cx+d*(dw+1),y],[cx+d*aw,y]]);});
  s.push(arch);clipIn(s,vs,arch.concat([[cx-aw,gy]]),[door]);sol.push(arch.concat([[cx-aw,gy]]));
  for(var c=0;c<2;c++){var x=cx+f*(aw+18+c*26),C=RP(x-11,gy-18-(c?0:0),x+11,gy);LY(s,sol,C,0);s.push(rows(x-11,x+11,gy-15,gy-2,4.5));s.push(scallop(x,gy-20,10,3,6,0.25));}
  // the mound with a sod roof edge, a vent pipe, grass, a farmhouse corner far behind
  var mh=gy-ah-RR(R,22,30),mw=RR(R,120,140);var mound=[[cx-mw,gy]].concat(curve([[cx-mw,gy],[cx-mw*0.6,mh+10],[cx,mh],[cx+mw*0.6,mh+10],[cx+mw,gy]],10)).concat([[cx+mw,gy]]);
  var vp=cx-f*24;LY(s,sol,RP(vp-3,mh-16,vp+3,mh+4),0);LY(s,sol,RP(vp-6,mh-20,vp+6,mh-16),0);
  s.push(mound);var gr=[];for(var y=mh+4;y<gy;y+=RR(R,5,6))gr.push(tufts(cx-mw,cx+mw,y,3.5,R));clipIn(s,gr,mound,[arch.concat([[cx-aw,gy]])]);sol.push(mound);
  var px=cx-f*RR(R,0,0);var path=[];path.push([[cx-dw-4,gy],[cx-dw-24,196]]);path.push([[cx+dw+4,gy],[cx+dw+24,196]]);for(var y2=gy+5;y2<196;y2+=6)path.push(EP(cx+RR(R,-8,8),y2,RR(R,4,6),1.6).concat([[cx+6,y2]]));behind(s,path,sol);
  var hx=cx-f*RR(R,140,160);bg.push([[hx-40,gy],[hx-40,gy-70],[hx,gy-100],[hx+40,gy-70],[hx+40,gy]]);bg.push(rows(hx-40,hx+40,gy-66,gy-2,5));win(bg,hx-12,gy-58,24,22,0);
  gnd(bg,R,gy);return fin(s,R,bg,sol,gy-3);});

S('Smokehouse',['Hickory Haze','Hams Hung High','Slow Fire Out Back','Smoke from the Ridge Vent','Cure and Wait'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174),f=sgn(R),cx=RR(R,135,165);
  // small board-and-batten house with a ridge vent cupola, smoke drifting, a firebox at the side, woodpile
  var w=RR(R,38,42),eh=gy-RR(R,62,68),rh=eh-RR(R,30,34);
  var sm=curve([[cx,rh-16],[cx+f*14,rh-40],[cx+f*4,rh-62],[cx+f*30,rh-86],[cx+f*20,rh-110],[cx+f*46,rh-130]],8);var sm2=sm.map(function(p,i){return [p[0]+f*(8+i*0.2),p[1]+4];});LY(s,sol,sm.concat(sm2.reverse()),0);
  var cup=[[cx-10,rh+2],[cx-10,rh-10],[cx-14,rh-10],[cx,rh-20],[cx+14,rh-10],[cx+10,rh-10],[cx+10,rh+2]];LY(s,sol,cup,0);s.push(rows(cx-9,cx+9,rh-8,rh,2.4));
  var roof=[[cx-w-8,eh+2],[cx,rh],[cx+w+8,eh+2]];LY(s,sol,roof.concat([[cx+w+8,eh+6],[cx-w-8,eh+6]]),0);clipIn(s,[zz(cx-w-8,cx+w+8,rh,eh+6,3.6)],roof.concat([[cx+w+8,eh+6],[cx-w-8,eh+6]]),[cup]);
  var door=RP(cx-12,gy-46,cx+12,gy);LY(s,sol,EP(cx+f*8,gy-24,1.6,1.6),0);LY(s,sol,door,0);s.push([[cx-12,gy-46],[cx+12,gy]]);s.push(rows(cx-12,cx+12,gy-40,gy-6,17));
  var body=RP(cx-w,eh+6,cx+w,gy);s.push(poly(body));var bat=[];for(var x=cx-w+6;x<cx+w;x+=6)bat.push([[x,eh+6],[x,gy]]);clipIn(s,bat,body,[door]);H(s,RP(cx+f*w*0.6,eh+6,cx+f*w,gy),1.8,90);sol.push(body);
  var fx=cx+f*(w+26);var fb=[[fx-16,gy],[fx-16,gy-22],[fx+16,gy-22],[fx+16,gy]];LY(s,sol,fb,0);s.push(brickS(fx-16,gy-22,fx+16,gy,8,5.5));LY(s,sol,RP(fx-6,gy-12,fx+6,gy),0);
  LS(s,sol,[[cx+f*w,gy-10],[fx-f*16,gy-10]]);
  // woodpile with log ends, chopping block and axe, a fence
  var wx=cx-f*RR(R,74,84);for(var r=0;r<3;r++)for(var c=0;c<4-r;c++){var x=wx-30+c*16+r*8,y=gy-6-r*11;LY(s,sol,EP(x,y,6,5.5),0);s.push(spiral(x,y,0.6,4,1.5,c));}
  var bx=cx+f*RR(R,92,104);limb(s,sol,[[bx+f*2,gy-20],[bx+f*14,gy-34],[bx+f*20,gy-44]],1.3,1.1,0,0);LY(s,sol,RP(bx-12,gy-20,bx+12,gy),0);s.push(EP(bx,gy-20,12,3));H(s,RP(bx,gy-18,bx+12,gy),1.6,90);
  bg.push(comb(4,296,gy-2,RR(R,16,20),RR(R,8,10)));bg.push([[4,gy-14],[296,gy-14]]);
  gnd(bg,R,gy);hills(bg,R,gy-18,RR(R,18,28),5);return fin(s,R,bg,sol,gy-3);});

S('Underground cistern',['Forest of Columns','Drip in the Dark','Arches over Still Water','Below the Old City','Reflections Under Stone'],function(R){
  var s=[],sol=[],wy=RR(R,148,154),vx=RR(R,130,170);
  // rows of columns receding toward a vanishing point, joined by round arches, standing in still water
  var depths=[1,0.6,0.36];
  depths.forEach(function(d,di){var sp=RR(R,64,70)*d,cw=8*d,top=wy-(wy-12)*d*0.92,n=Math.ceil(150/sp)+1,off=(di%2)*sp*0.5+RR(R,-3,3)*d;
    var cols=[];for(var k=-n;k<=n;k++){var x=vx+k*sp+off;if(x<-6||x>306)continue;cols.push(x);}
    cols.forEach(function(x){var cap=RP(x-cw*1.5,top+6*d,x+cw*1.5,top+12*d),col=RP(x-cw,top+12*d,x+cw,wy);
      LY(s,sol,cap,0);LY(s,sol,col,0);if(di<2)clipIn(s,[zz(x+cw*0.2,x+cw,top+12*d,wy,di?2.2:2)],col,[]);if(di===0){s.push(EP(x,top+40,cw,2.4).concat([[x+cw,top+40]]));}});
    for(var c=0;c+1<cols.length;c++){var a=cols[c],b=cols[c+1],m=(a+b)/2,r=(b-a)/2-cw*1.5;if(r<2)continue;
      var ar=[[a+cw*1.5,top+6*d]].concat(arc(m,top+6*d,r,r*0.8,PI,TAU).slice(1)).concat([[b-cw*1.5,top+6*d]]);s.push(ar);
      var spn=[[a+cw*1.5,top+6*d]].concat(arc(m,top+6*d,r,r*0.8,PI,TAU).slice(1)).concat([[b-cw*1.5,top+6*d],[b-cw*1.5,top-r*0.8-6*d],[a+cw*1.5,top-r*0.8-6*d]]);
      if(di===0)LY(s,sol,spn,0);else{LY(s,sol,spn,di>1?1.8:0,0);}
      if(di===0)clipIn(s,[brickS(a,top-r-14,b,top+6*d,RR(R,9,11),5)],spn,[]);}});
  // still water: reflections of the front columns as broken verticals, ripple rows, a fallen drop's rings
  var wt=[];wt.push([[4,wy],[296,wy]]);wt.push(waterS(R,4,296,wy+4,194,RR(R,4.5,5.5),0.8));behind(s,wt,sol);
  var rf=[];var sp0=RR(R,64,70);for(var x=vx-3*sp0;x<300;x+=sp0){if(x>8&&x<292)rf.push(rows(x-6,x+6,wy+5,192,RR(R,6,8)));}
  var rx=vx+RR(R,-60,60),ry=RR(R,wy+18,wy+30);[10,18,26].forEach(function(r){rf.push(EP(rx,ry,r,r*0.18).concat([[rx+r,ry]]));});behind(s,rf,sol);
  // darkness at the far end: vault shading behind everything
  return s;});

S('Windcatcher towers',['Breeze from the Roofs','Mud Brick Chimneys','Desert Air Conditioning','Slots to the North','Old Quarter at Noon'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,170,176),f=sgn(R);
  // a row of flat-roofed mud houses with tall square badgir towers, slotted at the top
  var xs=[RR(R,50,70),RR(R,140,160),RR(R,230,250)];var hs=[RR(R,96,110),RR(R,120,134),RR(R,84,96)];
  xs.forEach(function(tx,i){var tw=RR(R,13,16),th=gy-hs[i],hb=gy-RR(R,44,54);
    var tower=RP(tx-tw,th,tx+tw,hb);s.push([[tx-tw-2,th],[tx+tw+2,th],[tx+tw+2,th-4],[tx-tw-2,th-4],[tx-tw-2,th]]);
    for(var k=0;k<4;k++){var sx=tx-tw+3+k*(2*tw-6)/3.5;var sl=RP(sx,th+4,sx+3,th+30);LY(s,sol,sl,0.9,90);}
    s.push([[tx-tw,th+34],[tx+tw,th+34]]);LY(s,sol,tower,0);H(s,RP(tx+f*tw*0.3,th+34,tx+f*tw,hb),1.8,90);});
  var x=4,houses=[];while(x<296){var w=RR(R,46,62),h=RR(R,40,56),P=RP(x,gy-h,Math.min(296,x+w),gy);houses.push(P);x+=w;}
  houses.forEach(function(P,i){var x0=P[0][0],x1=P[1][0],top=P[0][1];s.push(poly(P));s.push([[x0,top+4],[x1,top+4]]);
    var dx=(x0+x1)/2+RR(R,-8,8);var door=[[dx-6,gy],[dx-6,gy-14]].concat(arc(dx,gy-14,6,6,PI,TAU).slice(1)).concat([[dx+6,gy]]);s.push(door);clipIn(s,[zz(dx-6,dx+6,gy-20,gy,2)],door,[]);
    if(x1-x0>40){var wx=x0+8;s.push(rect(wx,top+12,wx+7,top+20));}
    var tex=[];for(var j=0;j<RI(R,3,5);j++){var tx=RR(R,x0+4,x1-10),ty=RR(R,top+8,gy-6);tex.push([[tx,ty],[tx+RR(R,4,8),ty+RR(R,-1,1)]]);}clipIn(s,tex,P,[door]);
    if(i%2===0)H(s,RP(x1-6,top+4,x1,gy),1.6,90);});
  // walls with a lane and domes behind, palm, sky
  houses.forEach(function(P){sol.push(P);});
  var lane=[];lane.push([[4,gy],[296,gy]]);for(var y=gy+5;y<196;y+=RR(R,5,7))lane.push(wave(4,296,y,0.8,RR(R,40,70),R()*6));behind(s,lane,sol);
  var dx2=RR(R,90,210),dome=[[dx2-26,gy-60]].concat(arc(dx2,gy-60,26,28,PI,TAU).slice(1));bg.push(dome.concat([[dx2-26,gy-60]]));H(bg,dome,2.4,70);bg.push(RP(dx2-28,gy-60,dx2+28,gy-40).concat([[dx2-28,gy-60]]));
  var px=pick(R,[RR(R,20,40),RR(R,260,280)]);bg.push(curve([[px,gy-40],[px+4,gy-80],[px+2,gy-110]],6));for(var k2=0;k2<6;k2++){var a=-PI/2+(k2-2.5)*0.5;bg.push(curve([[px+2,gy-110],[px+2+Math.cos(a)*16,gy-110+Math.sin(a)*12-4],[px+2+Math.cos(a)*28,gy-110+Math.sin(a)*12+8]],4));}
  return fin(s,R,bg,sol,gy-3);});

S('Noria water wheel',['The Groaning Wheel','Buckets to the Aqueduct','River Lifts Itself','Turned by the Current','Old Irrigation'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,160,166),f=sgn(R),cx=RR(R,120,150),r=RR(R,62,68),cy=wy-r+RR(R,14,20);
  // the great wheel: rim, spokes, paddles and pots around the edge, hub on a stone pier
  var a0=R()*TAU;var hub=EP(cx,cy,7,7);LY(s,sol,hub,1,0);
  var pier=RP(cx-f*4-10,cy-4,cx-f*4+10,wy+4);
  for(var k=0;k<16;k++){var a=a0+k*TAU/16,p=[cx+Math.cos(a)*(r+2),cy+Math.sin(a)*(r+2)];var bx=RP(p[0]-3.5,p[1]-3.5,p[0]+3.5,p[1]+3.5);LY(s,sol,rot(bx,p[0],p[1],a),0);}
  s.push(circle(cx,cy,r));s.push(circle(cx,cy,r-6));var sp=[];for(var k2=0;k2<12;k2++){var a2=a0+k2*TAU/12;sp.push([[cx+Math.cos(a2)*7,cy+Math.sin(a2)*7],[cx+Math.cos(a2)*(r-6),cy+Math.sin(a2)*(r-6)]]);}
  for(var k3=0;k3<12;k3++){var a3=a0+k3*TAU/12,a4=a0+(k3+5)*TAU/12;sp.push([[cx+Math.cos(a3)*(r-6),cy+Math.sin(a3)*(r-6)],[cx+Math.cos(a4)*(r-6),cy+Math.sin(a4)*(r-6)]]);}
  clipIn(s,sp,EP(cx,cy,r-6,r-6),[hub]);sol.push(EP(cx,cy,r+6,r+6));
  // aqueduct on arches leading off to one side at the top of the wheel, trough with water
  var ay=cy-r-4,ax1=f>0?296:4;var aq=[[cx+f*10,ay],[ax1,ay],[ax1,wy],[cx+f*10,wy]];var holes=[];
  for(var x=cx+f*(r+14);(x-ax1)*f<-14;x+=f*34){var ar=[[x,wy],[x,ay+40]].concat(arc(x+f*12,ay+40,12,14,f>0?PI:TAU,f>0?TAU:PI).slice(1)).concat([[x+f*24,wy]]);holes.push(ar);s.push(ar);}
  s.push(poly(aq));clipIn(s,[brickS(Math.min(cx,ax1),ay,Math.max(cx,ax1),wy,RR(R,14,16),6)],aq,holes.concat([EP(cx,cy,r+6,r+6)]));sol.push(aq);
  LY(s,sol,RP(Math.min(cx+f*10,ax1),ay-6,Math.max(cx+f*10,ax1),ay),1.2,0);
  // river with the wheel dipping in, reeds, far bank with a mosque dome
  var riv=[];riv.push(waterS(R,4,296,wy+2,194,RR(R,5,6),1.1));riv.push([[4,wy],[296,wy]]);behind(s,riv,sol);
  var bx=cx-f*RR(R,96,116);reedBed(bg,R,bx-24,bx+24,wy,16,34,7);
  var dx=cx-f*RR(R,70,90);bg.push(RP(dx-22,wy-40,dx+22,wy).concat([[dx-22,wy-40]]));var dm=[[dx-18,wy-40]].concat(arc(dx,wy-40,18,20,PI,TAU).slice(1));bg.push(dm.concat([[dx-18,wy-40]]));H(bg,dm,2.2,60);
  var mx=dx-f*36;bg.push(RP(mx-5,wy-86,mx+5,wy).concat([[mx-5,wy-86]]));bg.push([[mx-6,wy-86],[mx,wy-96],[mx+6,wy-86]]);
  bg.push([[4,wy-2],[296,wy-2]]);return fin(s,R,bg,sol,wy-3);});

S('Longhouse',['Hall of the Hearth','Smoke Hole Rising','Turf and Timber','Winter Gathering','Keel-Shaped Roof'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,140,160),hw=RR(R,108,116);
  // long low hall: bowed ridge like an upturned keel, shingled roof, carved gable posts, smoke from the ridge
  var eave=gy-RR(R,28,34),ridgeMid=eave-RR(R,52,58),ridgeEnd=ridgeMid-RR(R,8,14);
  var smx=cx+f*RR(R,10,30),sm=curve([[smx,ridgeMid+2],[smx-f*6,ridgeMid-20],[smx+f*6,ridgeMid-40],[smx-f*4,ridgeMid-62]],6);s.push(sm);
  var ridge=curve([[cx-hw+8,ridgeEnd],[cx-hw*0.5,ridgeMid-2],[cx,ridgeMid],[cx+hw*0.5,ridgeMid-2],[cx+hw-8,ridgeEnd]],10);
  var eav=curve([[cx-hw-6,eave-6],[cx-hw*0.5,eave+2],[cx,eave+3],[cx+hw*0.5,eave+2],[cx+hw+6,eave-6]],10);
  var roof=ridge.concat(eav.slice().reverse());LY(s,sol,roof,0);clipIn(s,[scallopRows(cx-hw-10,cx+hw+10,ridgeMid-10,eave+6,RR(R,7,8),RR(R,5,6))],roof,[]);
  [-1,1].forEach(function(d){var gx=cx+d*(hw-8);LY(s,sol,curve([[gx,ridgeEnd+4],[gx+d*6,ridgeEnd-8],[gx+d*14,ridgeEnd-12],[gx+d*12,ridgeEnd-4]],5).concat([[gx+d*8,ridgeEnd+2]]),0);});
  var wall=[[cx-hw,eave-4],[cx+hw,eave-4],[cx+hw-2,gy],[cx-hw+2,gy]];var dx=cx+RR(R,-30,30),door=RP(dx-9,gy-24,dx+9,gy);s.push(poly(door));H(s,door,2,90);
  s.push(poly(wall));var planks=[];for(var x=cx-hw+5;x<cx+hw;x+=5)planks.push([[x,eave],[x,gy]]);clipIn(s,planks,wall,[door]);sol.push(wall);sol.push(door);
  // shields leaning by the door, a small boat on rollers, fjord and mountains behind
  for(var k=0;k<2;k++){var sx=dx+f*(18+k*14);LY(s,sol,EP(sx,gy-10,7,9),0);s.push(circle(sx,gy-10,2));s.push([[sx-7,gy-10],[sx+7,gy-10]]);}
  var bx=cx-f*RR(R,0,0)+(f>0?-1:1)*0;var wy=gy-RR(R,8,12);bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy-14,wy-2,3,0.6));bg.push([[4,wy-16],[296,wy-16]]);
  peaks(bg,R,wy-16,RR(R,50,70),RI(R,3,4),2.8);gnd(bg,R,gy);return fin(s,R,bg,sol,wy-17);});

S('Crofter\'s cottage',['Ropes and Stones','Peat Smoke on the Wind','Island Croft','Thatch Held Down','Lazy Beds Below'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,135,165);
  // low drystone cottage with rounded thatch netted by ropes and hanging stones, chimney, peat stack
  var hw=RR(R,62,70),eave=gy-RR(R,30,34),rt=eave-RR(R,30,36);
  var chx=cx+f*(hw-14);LY(s,sol,RP(chx-6,rt-14,chx+6,rt+8),0);s.push(curve([[chx,rt-16],[chx+f*10,rt-30],[chx+f*4,rt-44],[chx+f*18,rt-58]],6));
  var th=[[cx-hw-4,eave+2]].concat(curve([[cx-hw-4,eave+2],[cx-hw+6,rt+6],[cx,rt],[cx+hw-6,rt+6],[cx+hw+4,eave+2]],10));LY(s,sol,th,0);
  var net=[];for(var x=cx-hw+4;x<cx+hw;x+=RR(R,9,11)){net.push([[x,interpY(th,x)],[x+(x-cx)*0.06,eave+2]]);}for(var y=rt+12;y<eave;y+=10)net.push([[cx-hw,y],[cx+hw,y]]);clipIn(s,net,th,[]);
  for(var x2=cx-hw+4;x2<cx+hw;x2+=RR(R,9,11)){var st=EP(x2,eave+6,3,3.6);LY(s,sol,st,1,0);}
  var dw=10,dx=cx-f*RR(R,10,20),door=RP(dx-dw,gy-24,dx+dw,gy);LY(s,sol,door,0);H(s,door,2.4,90);[-1,1].forEach(function(d){var wx=cx+d*hw*0.6;s.push(rect(wx-7,eave+8,wx+7,eave+20));sol.push(RP(wx-7,eave+8,wx+7,eave+20));});
  var wall=RP(cx-hw,eave+2,cx+hw,gy);s.push(poly(wall));var stones=[];for(var y2=eave+5,r=0;y2<gy;y2+=RR(R,5,6),r++){var row=[];for(var x3=cx-hw+(r%2)*5;x3<cx+hw;x3+=RR(R,8,12))row.push([[x3,y2-3],[x3+RR(R,5,9),y2-3]]);A(stones,row);}
  clipIn(s,stones,wall,sol.slice(-2).concat([door]));sol.push(wall);
  // peat stack, sheep, a dyke and the lazy-bed ridges down to the sea
  var px=cx+f*(hw+RR(R,28,36));var peat=[[px-20,gy],[px-14,gy-22],[px+14,gy-22],[px+20,gy]];LY(s,sol,peat,0);clipIn(s,[brickS(px-22,gy-22,px+22,gy,9,4.5)],peat,[]);
  sheep(s,sol,cx-f*RR(R,92,104),gy+RR(R,10,16),RR(R,9,11),-f);
  var dy=gy-RR(R,4,8);bg.push(wall2(R,4,296,dy));
  var sy=gy-RR(R,36,44);bg.push([[4,sy],[296,sy]]);bg.push(waterS(R,4,296,sy+4,dy-8,4.5,0.8));hills(bg,R,sy,RR(R,16,24),4);
  var lb=[];for(var y4=gy+6;y4<196;y4+=RR(R,6,7))lb.push(wave(4,296,y4,1.4,RR(R,40,60),R()*6));A(bg,lb);bg.push([[4,gy],[296,gy]]);
  return fin(s,R,bg,sol,sy-1);});
function wall2(R,x0,x1,y){var p=[[x0,y]],x=x0;while(x<x1){var w=RR(R,5,9);p.push([x+w*0.5,y-RR(R,4,7)],[Math.min(x1,x+w),y]);x+=w;}return p;}

S('Outdoor ice rink',['Skating Under String Lights','Figure Eights','Cold Cheeks, Warm Cocoa','Rink in the Square','Holding Hands on Blades'],function(R){
  var s=[],sol=[],gy=RR(R,128,134),f=sgn(R);
  // skaters gliding, the boards, string lights on poles, a tree and the town behind
  var n=RI(R,3,4);for(var i=0;i<n;i++){var x=40+i*(220/(n-1))+RR(R,-10,10),b=gy+RR(R,26,56),h=RR(R,40,48),d=i%2?1:-1;
    var lean=d*RR(R,0.1,0.25);var sk0=s.length,so0=sol.length;figure(s,sol,x,b,h,d,RR(R,0.05,0.3));LY(s,sol,RP(x-h*0.14,b-2,x+h*0.16,b),0);
    for(var q=sk0;q<s.length;q++)s[q]=rotateAbout(s[q],x,b,lean);for(var q2=so0;q2<sol.length;q2++)sol[q2]=rotateAbout(sol[q2],x,b,lean);
    s.push([[x-d*h*0.3,b+2],[x-d*h*0.9,b+4]].concat(arc(x-d*h*1.1,b+10,h*0.25,6,d>0?-PI/2:PI*1.5,d>0?-PI*1.5:-PI/2)));}
  var ice=[];ice.push(rows(4,296,gy+10,194,RR(R,5,6)));behind(s,ice,sol);
  var bd=RP(4,gy-8,296,gy+4);LY(s,sol,bd,0);s.push(zz(4,296,gy-8,gy+4,RR(R,24,30)));
  var poles=[RR(R,20,40),RR(R,140,160),RR(R,260,280)],ly=gy-RR(R,78,86);poles.forEach(function(x){LY(s,sol,RP(x-1.5,ly,x+1.5,gy-8),0);});
  for(var p=0;p<2;p++){var x0=poles[p],x1=poles[p+1],st=quad([x0,ly],[(x0+x1)/2,ly+26],[x1,ly],20);s.push(st);for(var j=3;j<st.length-1;j+=5){var b2=st[j];LY(s,sol,blob([[b2[0],b2[1]+1],[b2[0]+2,b2[1]+4],[b2[0],b2[1]+7],[b2[0]-2,b2[1]+4]],2),0);}}
  var tx=RR(R,80,110)+(f>0?110:0);var tr=[];A(tr,pine(tx,gy-8,RR(R,1.3,1.5)));tr.forEach(function(t,i){LY(s,sol,t.slice(0,-1),i?2:0,60);});
  var town=[],sky0=[[4,gy-8]],x=4;while(x<296){var h=RR(R,60,96),w=RR(R,40,60);sky0.push([x,gy-h],[Math.min(296,x+w),gy-h]);if(R()<0.7)town.push(win([],x+w/2-8,gy-h+14,16,18,0)[0]);x+=w;}sky0.push([296,gy-8]);town.push(sky0);H(town,sky0,RR(R,4.6,5.4),90);behind(s,town,sol);behind(s,[rows(4,296,6,gy-100,RR(R,4.5,5.2))],sol);return s;});

S('Cranberry bog harvest',['Floating Red','Corralling the Berries','Flooded Field in October','Booms and Waders','Bog Harvest'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,98,106),f=sgn(R);
  // the floating mat of berries gathered inside a boom, workers in waders pushing it, a conveyor truck
  var cx=RR(R,130,170),bw=RR(R,96,110),bh=RR(R,34,40),by=RR(R,150,158);
  var w1=cx-f*RR(R,30,50),w2=cx+f*RR(R,20,40);[w1,w2].forEach(function(x,i){var y=by-bh+RR(R,6,16);var t=figure(s,sol,x,y,RR(R,40,46),i?-f:f,0.2);
    LY(s,sol,tube([[x+(i?-f:f)*8,y-30],[x+(i?-f:f)*20,y-8],[x+(i?-f:f)*24,y+4]],function(){return 1.2;}).P,0);});
  var boom=[];for(var i=0;i<=40;i++){var a=i/40*TAU;boom.push([cx+Math.cos(a)*bw,by+Math.sin(a)*bh]);}LY(s,sol,boom.slice(0,-1),0);
  var inner=EP(cx,by,bw-4,bh-3);s.push(poly(inner));clipIn(s,[scallopRows(cx-bw,cx+bw,by-bh,by+bh,RR(R,6.5,7.5),RR(R,4.4,5))],inner,sol.slice(0,-1));
  var ct=cx+f*(bw+RR(R,14,24)),cvy=by-20;var conv=tube([[cx+f*bw*0.8,by-6],[ct,cvy-30],[ct+f*30,cvy-56]],function(){return 4;});LY(s,sol,conv.P,0);clipIn(s,[zz(cx-200,cx+200,cvy-70,by,4)],conv.P,[]);
  var tr=[[ct+f*20,cvy-30],[ct+f*80,cvy-30],[ct+f*80,cvy+10],[ct+f*20,cvy+10]];var trk=tr.map(function(p){return [Math.min(296,Math.max(4,p[0])),p[1]];});LY(s,sol,trk,0);s.push(rows(Math.min(trk[0][0],trk[1][0]),Math.max(trk[0][0],trk[1][0]),cvy-26,cvy+8,4));
  // flooded bog with dikes, a line of trees and a pump house
  var fl=[];fl.push([[4,wy],[296,wy]]);fl.push(waterS(R,4,296,wy+4,194,RR(R,6,7),0.9));fl.push([[4,wy+12],[296,wy+12]]);behind(s,fl,sol);
  var ph=pick(R,[RR(R,30,60),RR(R,240,270)]);bg.push([[ph-16,wy],[ph-16,wy-20],[ph,wy-30],[ph+16,wy-20],[ph+16,wy]]);bg.push(rect(ph-5,wy-14,ph+5,wy));
  var tl=[[4,wy]];for(var x=4;x<296;x+=RR(R,10,16))tl.push([x+5,wy-RR(R,14,26)],[x+10,wy-RR(R,6,10)]);tl.push([296,wy]);bg.push(tl);H(bg,tl,2.4,70);
  return fin(s,R,bg,sol,wy-8);});

S('Weather balloon launch',['Noon Sounding','Letting Go','Radiosonde Away','Up Through the Wind','Twice a Day'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,170,176),f=sgn(R),cx=RR(R,130,160);
  // the big latex balloon straining upward, its cord and the instrument box, two people releasing it
  var bc=[cx+f*RR(R,6,16),RR(R,46,54)],br=RR(R,36,40);var bal=blob([[bc[0],bc[1]-br],[bc[0]+br*0.95,bc[1]-br*0.2],[bc[0]+br*0.6,bc[1]+br*0.7],[bc[0],bc[1]+br],[bc[0]-br*0.6,bc[1]+br*0.7],[bc[0]-br*0.95,bc[1]-br*0.2]],6);
  LY(s,sol,bal,0);s.push(arc(bc[0]-br*0.3,bc[1]-br*0.3,br*0.4,br*0.5,PI*1.1,PI*1.6));shadeE(s,bc[0],bc[1],br*0.9,br*0.9,2.2,60,f,0.45);
  var nk=[bc[0],bc[1]+br];LY(s,sol,RP(nk[0]-3,nk[1],nk[0]+3,nk[1]+6),0);var bx=[nk[0]-f*8,nk[1]+54];s.push(curve([[nk[0],nk[1]+6],[nk[0]-f*4,nk[1]+30],[bx[0],bx[1]-6]],6));
  var box=RP(bx[0]-6,bx[1]-6,bx[0]+6,bx[1]+6);LY(s,sol,box,1.2,0);s.push([[bx[0],bx[1]+6],[bx[0],bx[1]+18]]);
  var p1=figure(s,sol,bx[0]+f*12,gy,RR(R,52,56),-f,0.5);var p2=figure(s,sol,cx-f*RR(R,50,60),gy,RR(R,50,54),f,0.3);
  var clip=[];clip.push(RP(cx-f*RR(R,50,60)+f*10-6,gy-50,cx-f*RR(R,50,60)+f*10+6,gy-36));
  // weather station: hut with louvres, anemometer mast, a fence, wind sock
  var hx=cx-f*RR(R,100,116);var hut=RP(hx-22,gy-44,hx+22,gy-14);LY(s,sol,hut,0);s.push(rows(hx-20,hx+20,gy-40,gy-18,3));LY(s,sol,[[hx-26,gy-44],[hx,gy-54],[hx+26,gy-44]],0);[hx-18,hx+18].forEach(function(x){LY(s,sol,RP(x-1.5,gy-14,x+1.5,gy),0);});
  var mx=cx+f*RR(R,96,110),mt=gy-RR(R,100,110);LY(s,sol,RP(mx-1.5,mt,mx+1.5,gy),0);for(var k=0;k<3;k++){var a=k*TAU/3+R(),e=[mx+Math.cos(a)*14,mt+Math.sin(a)*5];s.push([[mx,mt],e]);LY(s,sol,arc(e[0],e[1],3.5,3.5,0,PI).concat([[e[0]-3.5,e[1]]]),0);}
  LY(s,sol,[[mx,mt+16],[mx+f*24,mt+19],[mx+f*24,mt+25],[mx,mt+28]],0);s.push(zz(mx,mx+f*24,mt+17,mt+27,6));
  bg.push(comb(4,296,gy,RR(R,10,14),RR(R,10,12)));bg.push([[4,gy-8],[296,gy-8]]);gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,10,18),5);return fin(s,R,bg,sol,gy-3);});

S('Trimaran under sail',['Three Hulls Flying','Spray off the Float','Reaching Across the Bay','Lifted Ama','Fast and Flat'],function(R){
  var s=[],sol=[],wy=RR(R,138,146),f=sgn(R),cx=RR(R,130,160);
  // three hulls joined by crossbeams (one float lifted), tall mast with a big main and jib
  var hl=RR(R,116,124),hy=wy+RR(R,8,12);
  var mx=cx+f*RR(R,4,10),mt=RR(R,10,16),boom=hy-RR(R,14,18);
  var jib=[[mx,mt+12],[cx+f*hl*0.5,hy-10],[mx+f*6,boom+6]];LY(s,sol,jib,0);s.push(rows(Math.min(mx,cx+f*hl*0.5),Math.max(mx,cx+f*hl*0.5),boom-30,boom+2,6).filter(function(){return false;}));
  var main=[[mx,mt],[mx-f*12,mt+30],[mx-f*hl*0.42,boom],[mx,boom]];var mq=curve([[mx,mt],[mx-f*20,mt+40],[mx-f*hl*0.42,boom]],8);var MP=[[mx,mt]].concat(mq.slice(1)).concat([[mx,boom]]);
  LY(s,sol,MP,0);for(var k=1;k<5;k++){var y=mt+k*(boom-mt)/5;s.push([[mx,y],[interpXmain(MP,y),y]]);}
  s.push(curve([[mx,mt+8],[mx-f*16,(mt+boom)/2],[mx-f*hl*0.3,boom-2]],6));H(s,jib,2.6,f*60);
  LY(s,sol,RP(mx-1.5,mt,mx+1.5,hy),0);LY(s,sol,RP(Math.min(mx,mx-f*hl*0.44),boom-1.5,Math.max(mx,mx-f*hl*0.44),boom+1.5),0);
  var main_h=[[cx-hl*0.55,hy-6],[cx+hl*0.6,hy-6],[cx+hl*0.5,hy+4],[cx-hl*0.5,hy+4]];if(f<0)main_h=main_h.map(function(p){return [2*cx-p[0],p[1]];});LY(s,sol,main_h,0);H(s,main_h,1.6,0);
  var ama=rot([[cx-hl*0.4,hy-30],[cx+hl*0.45,hy-30],[cx+hl*0.38,hy-24],[cx-hl*0.36,hy-24]],cx,hy-27,-f*0.04);LY(s,sol,ama,0);
  [-0.25,0.2].forEach(function(t){LY(s,sol,[[cx+f*hl*t-2,hy-27],[cx+f*hl*t+2,hy-27],[cx+f*hl*t+8,hy+16],[cx+f*hl*t+4,hy+16]],0);});
  var ama2=[[cx-hl*0.38,hy+14],[cx+hl*0.44,hy+14],[cx+hl*0.36,hy+20],[cx-hl*0.34,hy+20]];if(f<0)ama2=ama2.map(function(p){return [2*cx-p[0],p[1]];});LY(s,sol,ama2,1.4,0);
  // spray and wake, open water to the horizon, a headland
  var spr=[];for(var j=0;j<6;j++){var x=cx+f*(hl*0.45+j*4),y=hy+16-j*3;spr.push([[x,y],[x+f*8,y-6-j]]);}behind(s,spr,sol);
  var sea=[];sea.push([[4,wy-40],[296,wy-40]]);sea.push(waterS(R,4,296,wy-36,194,RR(R,5,6),1.1));var hx=cx-f*RR(R,90,120);hills(sea,R,wy-40,RR(R,14,20),4);behind(s,sea,sol);
  var sk=[];skyFill(sk,wy-42,7.5,5.5,5,[]);behind(s,sk,sol);return s;});
function interpXmain(P,y){for(var i=1;i<P.length-1;i++){var a=P[i-1],b=P[i];if((a[1]-y)*(b[1]-y)<=0){var t=b[1]===a[1]?0:(y-a[1])/(b[1]-a[1]);return a[0]+t*(b[0]-a[0]);}}return P[1][0];}

S('Quad bike on a trail',['Mud to the Axles','Ridge Trail Run','Four Fat Tires','Back Forty Patrol','Dust Behind'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,135,160);
  // ATV: four knobbly wheels, fenders, seat, handlebar with lamp, front and rear racks with a box
  var wr=RR(R,19,21),wb=RR(R,48,52),fx=cx+f*wb,bx=cx-f*wb,wc=gy-wr;
  [fx,bx].forEach(function(x){var T=EP(x,wc,wr,wr);LY(s,sol,T,0);var tr=[];for(var k=0;k<20;k++){var a=k*TAU/20;tr.push([x+Math.cos(a)*wr,wc+Math.sin(a)*wr],[x+Math.cos(a+0.08)*(wr-4),wc+Math.sin(a+0.08)*(wr-4)]);}tr.push(tr[0]);clipIn(s,[tr],EP(x,wc,wr+0.5,wr+0.5),[]);
    LY(s,sol,EP(x,wc,wr*0.5,wr*0.5),0);s.push(circle(x,wc,3));for(var k2=0;k2<5;k2++){var a2=k2*TAU/5;s.push([[x+Math.cos(a2)*3,wc+Math.sin(a2)*3],[x+Math.cos(a2)*wr*0.5,wc+Math.sin(a2)*wr*0.5]]);}});
  var hb=[cx+f*(wb-10),wc-46];LY(s,sol,RP(hb[0]-f*0-14,hb[1]-2,hb[0]+14,hb[1]+2),0);LY(s,sol,EP(hb[0]+f*12,hb[1]+10,5,5),1,0);s.push([[hb[0],hb[1]],[hb[0]-f*6,wc-24]]);
  [fx,bx].forEach(function(x){var fe=[[x-wr-6,wc-4],[x-wr+2,wc-wr-10],[x+wr-2,wc-wr-10],[x+wr+6,wc-4],[x+wr+2,wc-4],[x+wr-6,wc-wr-5],[x-wr+6,wc-wr-5],[x-wr-2,wc-4]];LY(s,sol,fe,0);});
  var rk=RP(bx-wr-4,wc-wr-20,bx+wr+4,wc-wr-14);LY(s,sol,rk,0);s.push(zz(bx-wr-4,bx+wr+4,wc-wr-20,wc-wr-14,4));var box=RP(bx-16,wc-wr-40,bx+16,wc-wr-20);LY(s,sol,box,0);H(s,box,2.2,45);
  var seat=[[cx-f*10,wc-34],[cx+f*22,wc-34],[cx+f*24,wc-28],[cx-f*12,wc-28]];LY(s,sol,seat,1.2,0);
  var body=[[bx+f*wr,wc-wr-6],[fx-f*wr,wc-wr-6],[fx-f*wr+f*4,wc-8],[bx+f*wr-f*4,wc-8]];LY(s,sol,body,0);clipIn(s,[zz(cx-60,cx+60,wc-wr-6,wc-8,3)],body,[]);
  // the dirt trail with ruts curving away, fence posts, hills and a lone oak
  var tr2=[];tr2.push(curve([[cx-120,196],[cx-40,gy-4],[cx+40,gy-30],[cx+140,gy-46]],8));tr2.push(curve([[cx+120,196],[cx+60,gy-2],[cx+70,gy-28],[cx+150,gy-42]],8));
  for(var y=gy+5;y<196;y+=6)tr2.push(wave(cx-100,cx+100,y,0.8,30,R()*6));behind(s,tr2,sol);
  for(var p=0;p<6;p++){var x=20+p*52;bg.push([[x,gy-10],[x,gy-30]]);}bg.push([[4,gy-24],[296,gy-24]]);
  var ox=pick(R,[RR(R,30,60),RR(R,240,270)]);var cr=scallop(ox,gy-62,28,18,9,0.12);bg.push(cr);H(bg,cr.slice(0,-1),2.2,60);bg.push(RP(ox-3,gy-46,ox+3,gy-26).concat([[ox-3,gy-46]]));
  gnd(bg,R,gy);hills(bg,R,gy-24,RR(R,20,32),5);return fin(s,R,bg,sol,gy-25);});

S('Jet ski at the dock',['Tied Up for Lunch','Lake Weekend','Throttle at Rest','Wake Still Settling','Personal Watercraft'],function(R){
  var s=[],sol=[],wy=RR(R,132,140),f=sgn(R),cx=RR(R,130,160);
  // the craft: pointed hull with a rubbing strip, seat, steering column and handlebar, rope to a cleat
  var L=RR(R,74,80),hy=wy+4;var hull=[[cx-f*L,hy-10],[cx-f*L*0.6,hy-16],[cx+f*L*0.6,hy-16],[cx+f*L*1.1,hy-6],[cx+f*L*0.9,hy+6],[cx-f*L*0.95,hy+6]];
  var col=[[cx+f*16,hy-16],[cx+f*22,hy-40],[cx+f*30,hy-40],[cx+f*30,hy-16]];LY(s,sol,RP(cx+f*20-10,hy-44,cx+f*20+14,hy-40),0);LY(s,sol,col,0);H(s,col,1.6,f*70);
  var seat=[[cx-f*L*0.6,hy-16],[cx-f*L*0.55,hy-24],[cx+f*14,hy-24],[cx+f*16,hy-16]];LY(s,sol,seat,0);s.push(rows(Math.min(cx-f*L*0.55,cx+f*14),Math.max(cx-f*L*0.55,cx+f*14),hy-22,hy-18,2));
  LY(s,sol,hull,0);clipIn(s,[zz(cx-L*1.2,cx+L*1.2,hy-16,hy+6,3.4)],hull.filter(function(p){return p[1]>hy-12;}).concat([[cx+f*L*1.1,hy-6]]),[]);s.push([[cx-f*L,hy-6],[cx+f*L*1.05,hy-4]]);
  // dock with posts and cleat, rope, life ring, a pontoon boat and the far shore
  var dx=f>0?4:296,de=cx-f*L*0.9;var dock=[[dx,wy-12],[de,wy-12],[de,wy-6],[dx,wy-6]];LY(s,sol,dock,0);s.push(zz(Math.min(dx,de),Math.max(dx,de),wy-12,wy-6,RR(R,6,8)));
  for(var x=de;(x-dx)*f<0;x-=f*RR(R,28,34)){LY(s,sol,RP(x-3,wy-20,x+3,wy+18),0);}
  s.push(curve([[cx-f*L*0.95,hy-6],[cx-f*L*1.1,wy],[de,wy-12]],5));
  var lx=de-f*20;LY(s,sol,EP(lx,wy-24,9,9),0);s.push(circle(lx,wy-24,5));
  var wat=[];wat.push([[4,wy],[296,wy]]);wat.push(waterS(R,4,296,wy+4,194,RR(R,5.5,6.5),1.1));behind(s,wat,sol);
  var shore=[],sy=wy-RR(R,28,34);shore.push([[4,sy],[296,sy]]);shore.push(waterS(R,4,296,sy+4,wy-4,RR(R,4.5,5.5),0.7));var tl=[[4,sy]];for(var x2=4;x2<296;x2+=RR(R,8,12))tl.push([x2+4,sy-RR(R,10,20)],[x2+8,sy-RR(R,3,6)]);tl.push([296,sy]);shore.push(tl);A(shore,hatch(tl,2.4,70));
  behind(s,shore,sol);var sk=[];skyFill(sk,sy-6,7.5,5.5,5,[]);behind(s,sk,sol.concat([poly(tl)]));return s;});

S('Golf cart on a fairway',['Front Nine, Morning','Canopy and Clubs','Down the Cart Path','Between Shots','Par Four Ahead'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,164,170),f=sgn(R),cx=RR(R,130,155);
  // cart: canopy roof on posts, windscreen, bench seat, body, small wheels, a bag of clubs on the back
  var wr=RR(R,10,11),fx=cx+f*RR(R,44,48),bx=cx-f*RR(R,42,46),wc=gy-wr;
  [fx,bx].forEach(function(x){LY(s,sol,EP(x,wc,wr,wr),0);s.push(circle(x,wc,wr*0.55));H(s,EP(x,wc,wr*0.55,wr*0.55),1.2,0);});
  var bgx=bx-f*8;var bag=[[bgx-9,wc-18],[bgx-11,wc-64],[bgx+11,wc-64],[bgx+9,wc-18]];for(var c=0;c<4;c++){var x=bgx-8+c*5;LY(s,sol,EP(x,wc-72-c%2*4,3,2.5),0);LY(s,sol,RP(x-0.8,wc-70,x+0.8,wc-64),0);}
  LY(s,sol,bag,0);clipIn(s,[zz(bgx-12,bgx+12,wc-64,wc-18,3)],bag,[]);
  var roof=[[cx-f*60,RR(R,50,56)],[cx+f*58,RR(R,50,56)],[cx+f*56,62],[cx-f*58,62]];LY(s,sol,roof,0);s.push(rows(Math.min(cx-f*58,cx+f*56),Math.max(cx-f*58,cx+f*56),55,61,2.2));
  var ws=[[cx+f*30,62],[cx+f*36,62],[cx+f*44,wc-30],[cx+f*38,wc-30]];LY(s,sol,ws,0);LY(s,sol,RP(cx-f*44-1.5,62,cx-f*44+1.5,wc-30),0);
  var wheel=[cx+f*26,wc-38];LY(s,sol,rot(EP(wheel[0],wheel[1],8,2.5),wheel[0],wheel[1],-f*0.9),0);s.push([wheel,[cx+f*34,wc-24]]);
  var back=RP(cx-f*30-4,wc-64,cx-f*30+4,wc-34);LY(s,sol,back,0);var seat=[[cx-f*34,wc-34],[cx+f*6,wc-34],[cx+f*8,wc-28],[cx-f*34,wc-28]];LY(s,sol,seat,1.4,0);
  var body=[[bx-f*16,wc-30],[cx+f*40,wc-30],[fx+f*14,wc-16],[fx+f*14,wc-2],[bx-f*16,wc-2]];LY(s,sol,body,0);clipIn(s,[rows(cx-90,cx+90,wc-26,wc-4,3)],body,[]);
  // fairway stripes, a green with a flag, bunker, trees
  var fw=[];for(var k=0;k<7;k++){var y=gy+k*5;fw.push([[4,y],[296,y]]);}A(bg,fw);
  var gx=cx-f*RR(R,90,110),gy2=gy-RR(R,30,40);bg.push(EP(gx,gy2,36,6).concat([[gx+36,gy2]]));bg.push([[gx+f*6,gy2],[gx+f*6,gy2-42]]);bg.push([[gx+f*6,gy2-42],[gx+f*20,gy2-38],[gx+f*6,gy2-34]]);
  var bk=EP(gx+f*44,gy2+8,20,4);bg.push(bk.concat([bk[0]]));H(bg,bk,1.6,0);
  for(var t=0;t<RI(R,3,5);t++){var tx=RR(R,10,290),tr=scallop(tx,gy-60,RR(R,14,20),RR(R,14,18),8,0.12);bg.push(tr);H(bg,tr.slice(0,-1),2.6,60);bg.push([[tx,gy-46],[tx,gy-36]]);}
  bg.push([[4,gy-36],[296,gy-36]]);gnd(bg,R,gy,6,0);return fin(s,R,bg,sol,gy-37);});

S('Orange tree in a tub',['Citrus on the Terrace','Winter Fruit','Square Planter, Round Crown','Smell of Blossom','Brought In for the Frost'],function(R){
  var s=[],sol=[],gy=RR(R,174,178),f=sgn(R),cx=RR(R,135,160);
  // clipped round crown with oranges and leaves, a straight trunk, the wooden Versailles tub on a tiled terrace
  var tb=gy-2,tt=tb-RR(R,40,44),tw=RR(R,26,29),crc=[cx,tt-RR(R,64,72)],cr=RR(R,46,50);
  var oranges=[];for(var i=0;i<RI(R,7,9);i++){var a=R()*TAU,d=RR(R,0.3,0.85)*cr,p=[crc[0]+Math.cos(a)*d,crc[1]+Math.sin(a)*d*0.9];if(oranges.some(function(o){return Math.hypot(o[0]-p[0],o[1]-p[1])<14;}))continue;oranges.push(p);}
  oranges.forEach(function(o){var O=EP(o[0],o[1],5.5,5.5);LY(s,sol,O,0);shadeE(s,o[0],o[1],5.5,5.5,1.2,60,f,0.3);});
  var crown=scallop(crc[0],crc[1],cr,cr*0.9,14,0.1);crown.pop();LY(s,sol,crown,0);
  var lv=[];for(var y=crc[1]-cr;y<crc[1]+cr;y+=RR(R,4.5,5.5)){var row=[];for(var x=crc[0]-cr;x<crc[0]+cr;x+=RR(R,7,9))row.push([x,y],[x+2.5,y-3],[x+5,y]);lv.push(row);}clipIn(s,[serp(lv)],crown,oranges.map(function(o){return EP(o[0],o[1],5.5,5.5);}));
  LY(s,sol,RP(cx-3.5,crc[1]+cr*0.85,cx+3.5,tt),0);H(s,RP(cx,crc[1]+cr*0.85,cx+3.5,tt),1.2,90);
  var rim=RP(cx-tw-3,tt-4,cx+tw+3,tt);LY(s,sol,rim,0);[-1,1].forEach(function(d){LY(s,sol,EP(cx+d*(tw+2),tt-7,3,3),0);});
  var tub=RP(cx-tw,tt,cx+tw,tb-6);LY(s,sol,tub,0);s.push(rect(cx-tw+5,tt+5,cx+tw-5,tb-11));s.push([[cx-tw+5,tt+5],[cx+tw-5,tb-11]]);s.push([[cx+tw-5,tt+5],[cx-tw+5,tb-11]]);
  H(s,RP(cx+f*(tw-5),tt,cx+f*tw,tb-6),1.2,90);[-1,1].forEach(function(d){LY(s,sol,RP(cx+d*tw-3,tb-6,cx+d*tw+3,tb),0);});
  // terrace: balustrade, tiled floor, a second smaller tub, a watering can
  var b=[],by=gy-RR(R,64,70);b.push([[4,by],[296,by]]);b.push([[4,by+6],[296,by+6]]);for(var x2=8;x2<296;x2+=12){b.push(arc(x2+4,by+18,4,10,PI*0.5,PI*1.5));b.push(arc(x2+4,by+18,4,10,-PI*0.5,PI*0.5));}b.push([[4,by+30],[296,by+30]]);b.push(rows(4,296,by+34,gy-1,RR(R,5,6)));behind(s,b,sol);
  var fl=[];fl.push([[4,gy],[296,gy]]);for(var k=0;k<4;k++)fl.push([[4,gy+k*5+4],[296,gy+k*5+4]]);for(var x3=-200;x3<500;x3+=24)fl.push([[150+(x3-150)*0.55,gy],[x3,196]]);behind(s,fl,sol);
  var sk=[];skyFill(sk,by-1,7.5,5.5,5,[]);behind(s,sk,sol);return s;});

S('Hoarfrost on a farm gate',['White Morning','Five Bars, Furred','Frost Feathers','Before the Sun Gets Here','Cold Enough to See'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,140,160);
  // five-bar gate with a diagonal brace, every rail furred with frost spikes; hanging post with hinges, latch
  var x0=cx-RR(R,96,104),x1=cx+RR(R,96,104),gt=gy-RR(R,70,76),gb=gy-10;
  var rails=[];for(var i=0;i<5;i++){var y=gt+i*(gb-gt)/4;rails.push(RP(x0,y-2.5,x1,y+2.5));}
  rails.forEach(function(P){var y=P[0][1];var fr=[];for(var x=x0;x<x1;x+=RR(R,2.5,3.5)){fr.push([x,y],[x+RR(R,-1,1),y-RR(R,2,5)]);}s.push(fr);LY(s,sol,P,0);});
  var brace=tube([[x0+4,gb],[x1-4,gt]],function(){return 2.4;});var bfr=[];var bp=curve([[x0+4,gb-3],[x1-4,gt-3]],40);bp.forEach(function(p,i){if(i%2===0)bfr.push(p,[p[0]-1,p[1]-RR(R,3,5)]);});s.push(bfr);LY(s,sol,brace.P,0);
  [x0,x1].forEach(function(x,i){LY(s,sol,RP(x-3,gt-4,x+3,gb+3),0);});
  var hp=f>0?x0-10:x1+10;var post=RP(hp-8,gt-16,hp+8,gy+2);LY(s,sol,post,0);s.push(zz(hp-8,hp+8,gt-16,gy,3));[gt+6,gb-6].forEach(function(y){LY(s,sol,RP(Math.min(hp,f>0?x0:x1),y-2,Math.max(hp,f>0?x0:x1),y+2),0);});
  var lp=f>0?x1+10:x0-10;LY(s,sol,RP(lp-7,gt-12,lp+7,gy+2),0);LY(s,sol,RP(lp-10,gt+12,lp+10,gt+16),0);
  // frosted grass, a hedge on each side, field with a tree beyond, low sun
  var gr=[];for(var y2=gy;y2<196;y2+=RR(R,4,5))gr.push(tufts(4,296,y2,5,R));behind(s,gr,sol);
  var hg=[];[[4,Math.min(x0,x1)-16],[Math.max(x0,x1)+16,296]].forEach(function(r){if(r[1]-r[0]<6)return;var t=[[r[0],gy]];for(var x=r[0];x<r[1];x+=6)t.push([x+3,gy-RR(R,40,50)],[x+6,gy-RR(R,30,38)]);t.push([r[1],gy]);hg.push(t);A(hg,hatch(t,2.6,60));});behind(s,hg,sol);
  var fy=gy-RR(R,30,36);bg.push([[4,fy],[296,fy]]);var tx=RR(R,60,240);bg.push([[tx,fy],[tx,fy-30]]);for(var k=0;k<6;k++){var a=-PI/2+(k-2.5)*0.4;bg.push(curve([[tx,fy-24],[tx+Math.cos(a)*14,fy-24+Math.sin(a)*14],[tx+Math.cos(a)*24,fy-24+Math.sin(a)*22]],4));}
  for(var y3=fy+4;y3<gy;y3+=5)bg.push([[4,y3],[296,y3]]);var sx=RR(R,60,240);bg.push(circle(sx,fy-14,10));
  return fin(s,R,bg,sol,fy-1);});

// ---- batch 30 chunk C: animals, birds, insects, food ----
S('Bluebird at a nest box',['Rent Paid in Song','Moving Day in April','Box on the Fence Line','Blue on the Roof','Front Door, Round'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174),f=sgn(R),cx=RR(R,130,160);
  // a bluebird on the roof of the box, another at the round entrance hole; box on a post with a slanted roof
  var bw=RR(R,26,29),bt=RR(R,64,70),bb=bt+RR(R,62,68);
  var B1=birdS(s,sol,R,cx-f*6,bt-6,RR(R,13,14),f,{wg:1.8});H(s,B1.filter(function(p){return p[1]>(B1[0][1]);}).slice(0,0).concat([]),2,0);
  var hc=[cx,bt+24];var B2=birdS(s,sol,R,cx+f*(bw+6),hc[1]+16,RR(R,11,12),-f,{wg:1.8});
  var roof=[[cx-bw-8,bt+2],[cx+bw+8,bt-8],[cx+bw+8,bt-2],[cx-bw-8,bt+8]];LY(s,sol,roof,0);s.push(zz(cx-bw-8,cx+bw+8,bt-8,bt+8,6).filter(function(p){return true;}).slice(0,0).concat([[cx-bw-8,bt+5],[cx+bw+8,bt-5]]));
  var hole=EP(hc[0],hc[1],7,7);s.push(poly(hole));H(s,hole,1.2,0);LY(s,sol,RP(hc[0]-1.5,hc[1]+10,hc[0]+1.5,hc[1]+16),0);
  var box=[[cx-bw,bt+6],[cx+bw,bt-4],[cx+bw,bb],[cx-bw,bb]];s.push(poly(box));clipIn(s,[rows(cx-bw,cx+bw,bt,bb,RR(R,6,7))],box,[hole]);H(s,RP(cx+f*bw*0.7,bt,cx+f*bw,bb),1.6,90);sol.push(box);sol.push(hole);
  var post=RP(cx-6,bb,cx+6,gy);LY(s,sol,post,0);s.push(zz(cx-6,cx+6,bb,gy,3));
  // meadow with a wire fence, wildflowers and a far tree line
  var fn=[];for(var x=8;x<296;x+=RR(R,40,50))fn.push([[x,gy],[x,gy-36]]);[gy-30,gy-20,gy-10].forEach(function(y){fn.push([[4,y],[296,y+RR(R,-2,2)]]);});behind(s,fn,sol);
  for(var k=0;k<RI(R,8,12);k++){var x=RR(R,8,292),h=RR(R,10,24);bg.push([[x,gy],[x,gy-h]]);bg.push(scallop(x,gy-h-3,3.5,3.5,6,0.3));}
  var tl=[[4,gy-44]];for(var x2=4;x2<296;x2+=RR(R,10,14))tl.push([x2+5,gy-44-RR(R,8,18)],[x2+10,gy-44-RR(R,2,6)]);tl.push([296,gy-44]);bg.push(tl);A(bg,hatch(tl.concat([[296,gy-44]]),2.6,60));
  bg.push([[4,gy-44],[296,gy-44]]);plain2(s,R,bg,sol,gy,0,true);return fin(s,R,bg,sol,gy-45);});

S('Fox kits at the den',['Four Ears, One Burrow','First Days Outside','Waiting for Supper','Sand at the Entrance','Den Under the Root'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,135,160);
  // two kits sitting up near the burrow mouth, a third peeking out
  function kit(x,b,sz,d,peek){var hc=[x+d*sz*0.2,b-sz*(peek?0.9:2.6)];
    [-1,1].forEach(function(e){var E=[[hc[0]+e*sz*0.25,hc[1]-sz*0.35],[hc[0]+e*sz*0.6,hc[1]-sz*1.1],[hc[0]+e*sz*0.75,hc[1]-sz*0.2]];LY(s,sol,E,0);s.push([[hc[0]+e*sz*0.35,hc[1]-sz*0.35],[hc[0]+e*sz*0.6,hc[1]-sz*0.95]]);});
    var muz=[[hc[0]-sz*0.35,hc[1]+sz*0.05],[hc[0]+d*sz*0.95,hc[1]+sz*0.25],[hc[0]+d*sz*0.95,hc[1]+sz*0.42],[hc[0]+sz*0.1,hc[1]+sz*0.55]];
    LY(s,sol,EP(hc[0]+d*sz*0.95,hc[1]+sz*0.3,1.6,1.6),0.6,0);eye(s,hc[0]+d*sz*0.3,hc[1]-sz*0.05,1.4);LY(s,sol,muz,0);
    var head=blob([[hc[0]-sz*0.7,hc[1]],[hc[0]-sz*0.3,hc[1]-sz*0.45],[hc[0]+sz*0.4,hc[1]-sz*0.45],[hc[0]+sz*0.7,hc[1]+sz*0.1],[hc[0]+sz*0.2,hc[1]+sz*0.6],[hc[0]-sz*0.5,hc[1]+sz*0.5]],4);LY(s,sol,head,0);
    if(peek)return head;
    var tail=tube(curve([[x-d*sz*0.6,b-sz*0.3],[x-d*sz*1.4,b-sz*0.2],[x-d*sz*1.8,b+sz*0.0]],5),function(u){return sz*(0.25+0.15*Math.sin(u*PI));});
    LY(s,sol,[[x+d*sz*0.15,b-sz*1.8],[x+d*sz*0.3,b-sz*0.8],[x+d*sz*0.45,b],[x+d*sz*0.15,b],[x+d*sz*0.05,b-sz*0.8]],0);
    var body=blob([[x-sz*0.1,b-sz*2.1],[x+d*sz*0.5,b-sz*1.6],[x+d*sz*0.6,b-sz*0.5],[x+d*sz*0.2,b],[x-d*sz*0.7,b],[x-d*sz*0.9,b-sz*0.8],[x-d*sz*0.6,b-sz*1.7]],5);LY(s,sol,body,0);
    clipIn(s,[zz(x-sz*1.2,x+sz*1.2,b-sz*2.2,b,2)],body.filter(function(p){return (p[0]-x)*d<sz*0.1;}).concat([[x-d*sz*0.2,b]]),[]);LY(s,sol,tail.P,1.8,60);return body;}
  var hx=cx+RR(R,-10,10),hb=gy-RR(R,4,8),sz=RR(R,13,15);
  kit(hx-f*48,gy,sz,f,false);kit(hx+f*46,gy+2,sz*0.95,-f,false);
  kit(hx,hb-2,sz*0.85,f,true);
  // burrow mouth in a sandy bank under tree roots, spoil heap, grass
  var mouth=[[hx-30,hb]].concat(arc(hx,hb,30,22,PI,TAU).slice(1));LY(s,sol,mouth,0);clipIn(s,[rows(hx-30,hx+30,hb-22,hb,2)],mouth,sol.slice(0,-1));
  var bank=[[4,gy-48]].concat(curve([[4,gy-48],[hx-80,gy-56],[hx,gy-62],[hx+80,gy-52],[296,gy-46]],8)).concat([[296,gy],[4,gy]]);
  var rootsS=[];for(var r=0;r<RI(R,5,7);r++){var x0=hx+RR(R,-70,70);rootsS.push(curve([[x0,gy-58],[x0+RR(R,-20,20),gy-40],[x0+RR(R,-30,30),gy-24]],5));}
  var sp=[];sp.push(curve([[hx-90,gy],[hx-40,gy-6],[hx+40,gy-6],[hx+90,gy]],6));for(var y=gy-4;y<gy+14;y+=4)sp.push(wave(hx-80,hx+80,y,0.8,12,R()*6));
  clipIn(s,rootsS.concat([zz(4,296,gy-62,gy,RR(R,5,6))]),bank,sol);s.push(bank.slice(0,-2));behind(s,sp,sol);sol.push(bank);
  var trunk=[];var tx=hx+f*RR(R,30,60);trunk.push(RP(tx-14,4,tx+14,gy-56));A(trunk,hatch(RP(tx,4,tx+14,gy-56),2.2,90));A(bg,trunk);
  gnd(bg,R,gy);bg.push(tufts(4,296,gy-48,6,R));return fin(s,R,bg,sol,gy-60);});

S('Prairie dogs at the burrow',['Sentry Duty','Town on the Plains','Jump-Yip','Upright and Alert','Kissing Cousins'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,135,160);
  // three upright prairie dogs on a dirt mound, paws tucked, one greeting another
  function pd(x,b,h,d){var hc=[x+d*h*0.06,b-h*0.86];LY(s,sol,EP(hc[0]+d*h*0.16,hc[1]+h*0.02,1.3,1.3),0.5,0);eye(s,hc[0]+d*h*0.04,hc[1]-h*0.04,1.4);
    s.push(arc(hc[0]-d*h*0.07,hc[1]-h*0.1,h*0.04,h*0.035,PI,TAU));var head=EP(hc[0],hc[1],h*0.16,h*0.13);LY(s,sol,head,0);
    [-1,1].forEach(function(e){limb(s,sol,[[x+e*h*0.08,b-h*0.62],[x+d*h*0.1+e*h*0.04,b-h*0.55],[x+d*h*0.14+e*h*0.04,b-h*0.48]],h*0.045,h*0.035,0,0);});
    var body=blob([[x-h*0.13,b-h*0.74],[x+h*0.13,b-h*0.74],[x+h*0.22,b-h*0.35],[x+h*0.2,b-h*0.05],[x,b],[x-h*0.2,b-h*0.05],[x-h*0.22,b-h*0.35]],5);LY(s,sol,body,0);
    clipIn(s,[zz(x-h*0.25,x+h*0.25,b-h*0.8,b,2.2)],body.filter(function(p){return (p[0]-x)*d<-h*0.03;}).concat([[x-d*h*0.03,b]]),[]);
    LY(s,sol,[[x-d*h*0.18,b-h*0.06],[x-d*h*0.36,b-h*0.02],[x-d*h*0.34,b+1],[x-d*h*0.16,b]],1,0);return body;}
  var my=gy-RR(R,14,18);var h=RR(R,48,54);pd(cx-f*36,my,h,f);pd(cx-f*6,my+2,h*0.9,-f);pd(cx+f*52,my+8,h*0.8,-f);
  var hole=EP(cx+f*20,my+3,12,3.5);s.push(poly(hole));H(s,hole,1,0);sol.push(hole);
  var mound=[[cx-100,gy+4]].concat(curve([[cx-100,gy+4],[cx-60,my+2],[cx+40,my-2],[cx+100,gy+4]],8));LY(s,sol,mound.concat([[cx+100,gy+4]]),0);clipIn(s,[rows(cx-100,cx+100,my-4,gy+4,3)],mound,[]);
  // short-grass prairie, a hawk on a post, distant buttes
  var px=cx-f*RR(R,110,126);LY(s,sol,RP(px-3,gy-50,px+3,gy),0);birdS(s,sol,R,px,gy-50,RR(R,8,9),-f,{wg:1.6});
  for(var k=0;k<RI(R,3,5);k++){var hx=RR(R,10,290);bg.push(EP(hx,gy+RR(R,6,20),RR(R,6,10),2).concat([[hx+6,gy+10]]));}
  bg.push(tufts(4,296,gy,4,R));var by=gy-RR(R,20,26);bg.push([[4,by],[296,by]]);var bt=[[4,by]],x=RR(R,20,60);bt.push([x,by],[x+10,by-30],[x+60,by-32],[x+70,by]);var x2=RR(R,180,240);bt.push([x2,by],[x2+8,by-20],[x2+40,by-22],[x2+48,by],[296,by]);bg.push(bt);H(bg,bt,2.4,70);
  plain2(s,R,bg,sol,gy,0,true);return fin(s,R,bg,sol,by-1);});

S('Plover on the shore',['Run and Stop','Ringed at the Tideline','Pebble-Colored','Wet Sand Sprint','Small Bird, Big Beach'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,166),f=sgn(R),cx=RR(R,130,160);
  // ringed plover: round body, neck band, short bill, eye stripe; reflection on wet sand; a second bird running
  var sz=RR(R,22,24),B=birdS(s,sol,R,cx,gy,sz,f,{bill:0.05,bl:0.35,wg:2.4});
  var hc=[cx+f*sz*0.95,gy-sz*1.2-sz*0.75];s.push([[hc[0]-f*sz*0.45,hc[1]-sz*0.05],[hc[0]+f*sz*0.45,hc[1]+sz*0.05]]);H(s,[[hc[0]-sz*0.3,hc[1]+sz*0.28],[hc[0]+sz*0.3,hc[1]+sz*0.28],[hc[0]+sz*0.3,hc[1]+sz*0.48],[hc[0]-sz*0.3,hc[1]+sz*0.48]],1.2,0);
  var band=[[cx+f*sz*0.4,gy-sz*1.95],[cx+f*sz*1.2,gy-sz*1.6],[cx+f*sz*1.2,gy-sz*1.35],[cx+f*sz*0.4,gy-sz*1.65]];H(s,band,1.2,0);
  var x2=cx-f*RR(R,90,110);birdS(s,sol,R,x2,gy+RR(R,6,12),sz*0.6,f,{bill:0.05,bl:0.35,wg:1.8});
  var refl=[];refl.push(flatY(B,gy,-0.5).map(function(p){return [p[0],p[1]+2];}));A(refl,hatch(flatY(B,gy,-0.5).map(function(p){return [p[0],p[1]+2];}),3,0));behind(s,refl,sol);
  // shells and pebbles, foam lines of the last wave, the sea and a far headland
  for(var k=0;k<RI(R,6,9);k++){var px=RR(R,10,290),py=RR(R,gy+6,192);if(Math.abs(px-cx)<40&&py<gy+30)continue;s.push(arc(px,py,RR(R,2,4),2,PI,TAU).concat([[px-3,py]]));}
  var fm=[];for(var j=0;j<3;j++){var y=gy-RR(R,10,30)+j*4;fm.push(wave(4,296,y,2,RR(R,18,30),R()*6));}behind(s,fm,sol);
  var wy=gy-RR(R,40,46);bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,gy-34,RR(R,4.5,5.5),1));sandFlat(bg,R,gy-30);
  var hh=[[4,wy]],hx=pick(R,[RR(R,40,80),RR(R,220,260)]);hh.push([hx-60,wy],[hx-30,wy-20],[hx+20,wy-24],[hx+50,wy]);hh.push([296,wy]);bg.push(hh);H(bg,hh,2.4,60);
  return fin(s,R,bg,sol,wy-1);});

S('Moorhen on a pond',['Red Shield, Yellow Tip','Jerking Through the Reeds','Pond Hen','Ripples Behind','Among the Lily Pads'],function(R){
  var s=[],sol=[],wy=RR(R,128,136),f=sgn(R),cx=RR(R,135,160);
  // swimming moorhen: dark body with a white flank line, cocked tail, frontal shield and bill
  var sz=RR(R,24,27),by=wy+4;var hc=[cx+f*sz*1.15,by-sz*1.3];
  var bill=[[hc[0]+f*sz*0.2,hc[1]-sz*0.3],[hc[0]+f*sz*0.55,hc[1]-sz*0.05],[hc[0]+f*sz*0.95,hc[1]+sz*0.12],[hc[0]+f*sz*0.5,hc[1]+sz*0.2],[hc[0]+f*sz*0.25,hc[1]+sz*0.15]];LY(s,sol,bill,0);s.push([[hc[0]+f*sz*0.62,hc[1]-0],[hc[0]+f*sz*0.62,hc[1]+sz*0.18]]);
  eye(s,hc[0]+f*sz*0.05,hc[1]-sz*0.05,2.4);var head=EP(hc[0],hc[1],sz*0.38,sz*0.32);LY(s,sol,head,1.2,f*30);
  var neck=tube([[cx+f*sz*0.6,by-sz*0.6],[hc[0]-f*sz*0.05,hc[1]+sz*0.3]],function(u){return sz*(0.32-0.08*u);});LY(s,sol,neck.P,1.4,f*40);
  var tail=[[cx-f*sz*1.1,by-sz*0.7],[cx-f*sz*1.6,by-sz*1.3],[cx-f*sz*1.75,by-sz*1.2],[cx-f*sz*1.5,by-sz*0.5]];LY(s,sol,tail,0);s.push([[cx-f*sz*1.6,by-sz*1.25],[cx-f*sz*1.35,by-sz*0.75]]);
  var body=blob([[cx+f*sz*1.0,by-sz*0.4],[cx+f*sz*0.6,by-sz*0.85],[cx-f*sz*0.4,by-sz*0.95],[cx-f*sz*1.3,by-sz*0.7],[cx-f*sz*1.3,by],[cx+f*sz*0.9,by]],6);LY(s,sol,body,0);
  var fl=curve([[cx+f*sz*0.6,by-sz*0.45],[cx-f*sz*0.2,by-sz*0.55],[cx-f*sz*1.0,by-sz*0.45]],5);s.push(fl);
  clipIn(s,[rows(cx-sz*2,cx+sz*2,by-sz,by,1.7)],body,[]);
  // lily pads with a flower, reeds, ripple rings, the far bank with willows
  var pads=[];for(var k=0;k<RI(R,3,5);k++){var px=RR(R,20,280),py=RR(R,wy+16,186);if(Math.abs(px-cx)<60&&py<wy+34)continue;var rr=RR(R,12,18),P=arc(px,py,rr,rr*0.3,0.3,TAU-0.1);P.push([px,py]);LY(s,sol,P,0);s.push([[px,py],[px+rr*0.8,py-rr*0.1]]);}
  var rp=[];[1.6,2.2,2.8].forEach(function(m){rp.push(EP(cx-f*sz*1.0,by+2,sz*m,sz*m*0.16).concat([[cx-f*sz*1.0+sz*m,by+2]]));});behind(s,rp,sol);
  var rx=pick(R,[RR(R,10,40),RR(R,250,280)]);var rd=[];reedBed(rd,R,rx-20,rx+30,wy+6,30,70,9);behind(s,rd,sol);
  var w=[];w.push([[4,wy],[296,wy]]);w.push(waterS(R,4,296,wy+4,194,RR(R,5.5,6.5),1));behind(s,w,sol);
  var bank=[];var by2=wy-RR(R,8,12);bank.push([[4,by2],[296,by2]]);bank.push(rows(4,296,by2+3,wy-2,3));for(var t=0;t<RI(R,2,3);t++){var tx=RR(R,30,270),tr=[[tx,by2]];for(var j=0;j<9;j++){var a=PI+j*PI/8;tr.push([tx+Math.cos(a)*30,by2-30+Math.sin(a)*26]);tr.push([tx+Math.cos(a)*24,by2-6]);}bank.push(tr);}behind(s,bank,sol);
  var sk=[];skyFill(sk,by2-2,7.5,5.5,5,[]);behind(s,sk,sol);return s;});

S('Millipede on a log',['Hundreds of Small Steps','Rolling Along the Bark','Armored Segments','Slow Train','Damp and Mossy'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),ly=RR(R,120,128);
  // a long segmented millipede curving along the top of a log, legs rippling underneath
  var n=RI(R,26,30),sp=[];var x0=cx-f*120,amp=RR(R,8,12);for(var i=0;i<=n;i++){var t=i/n;sp.push([x0+f*t*220,ly-16+Math.sin(t*PI*1.6+0.4)*amp*(1-t*0.3)]);}
  var c=curve(sp,3),L=c.length;
  var legs=[],lgp=[];for(var i2=2;i2<L-2;i2+=1){var a=c[i2],b=c[i2+1],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;if(ny<0){nx=-nx;ny=-ny;}
    var w=6.5,base=[a[0]+nx*w*0.6,a[1]+ny*w*0.6],ft=[a[0]+nx*(w+4)+dx/l*(i2%2?2:-2),a[1]+ny*(w+4)];lgp.push(base,ft,base);}
  s.push(lgp);
  var hd=c[L-1],hd2=c[L-4];var ang=Math.atan2(hd[1]-hd2[1],hd[0]-hd2[0]);LY(s,sol,EP(hd[0]+Math.cos(ang)*4,hd[1]+Math.sin(ang)*4,6,5),0);
  [-1,1].forEach(function(e){var b=[hd[0]+Math.cos(ang)*8,hd[1]+Math.sin(ang)*8+e*2];s.push(curve([b,[b[0]+Math.cos(ang+e*0.4)*8,b[1]+Math.sin(ang+e*0.4)*8-3],[b[0]+Math.cos(ang+e*0.6)*14,b[1]+Math.sin(ang+e*0.6)*14]],4));});
  var body=tube(c,function(u){return 6.5*(0.6+0.4*Math.sin(Math.min(1,u*1.2)*PI*0.5+0.0))*(u>0.96?0.9:1);});LY(s,sol,body.P,0);
  var seg=[];for(var k=1;k<body.L.length-1;k+=2)seg.push([body.L[k],body.R[k]]);s.push(serp(seg));
  // the log: bark ridges, cut end with rings, moss tufts, fungus brackets, leaf litter
  var lx0=8,lx1=270,lr=RR(R,30,34),lc=ly+lr-6;if(f<0){lx0=30;lx1=292;}
  var log=f>0?[[lx0,lc-lr],[lx1,lc-lr]].concat(arc(lx1,lc,lr*0.45,lr,-PI/2,PI/2).slice(1)).concat([[lx0,lc+lr]]):[[lx1,lc-lr],[lx0,lc-lr]].concat(arc(lx0,lc,lr*0.45,lr,-PI/2,PI*1.5).reverse().slice(0,1)).concat(arc(lx0,lc,lr*0.45,lr,PI*1.5,PI/2).slice(1)).concat([[lx1,lc+lr]]);
  for(var m=0;m<RI(R,2,3);m++){var fx=RR(R,40,240),fy=lc+RR(R,0,lr*0.6);var br=[[fx-12,fy]].concat(arc(fx,fy,12,6,PI,0)).concat([[fx-12,fy]]);LY(s,sol,br,0);s.push(arc(fx,fy,8,3,0,PI));}
  LY(s,sol,log,0);var bk=[];for(var y=lc-lr+4;y<lc+lr;y+=RR(R,5.5,6.5))bk.push(wave(lx0,lx1,y,0.9,RR(R,14,24),y));clipIn(s,[serp(bk)],log,[]);
  var ex=f>0?lx1:lx0;s.push(spiral(ex,lc,1,lr*0.38,4,0).map(function(p){return [ex+(p[0]-ex),lc+(p[1]-lc)*lr/(lr*0.45)];}));
  var lit=[];for(var j=0;j<RI(R,10,14);j++){var x=RR(R,8,292),y=RR(R,lc+lr+4,192);lit.push(lens([x,y],[x+RR(R,8,14),y+RR(R,-4,4)],3));}for(var y2=lc+lr+2;y2<196;y2+=5)lit.push([[4,y2],[296,y2]]);behind(s,lit,sol);
  var bgS=[];forestBG(bgS,R,[],sol,lc+lr);A(s,bgS);return s;});

S('Stoat in winter white',['Ermine','Black Tip, White Coat','Snow Hunter','Up on Its Hind Legs','Quick Through the Drift'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,135,160);
  // a stoat standing up on a snowy log, long body, short legs, black tail tip
  var b=gy-RR(R,18,22),h=RR(R,70,76),x=cx;
  var hc=[x+f*8,b-h];eye(s,hc[0]+f*6,hc[1]-2,1.8);LY(s,sol,EP(hc[0]+f*16,hc[1]+3,1.6,1.4),0.6,0);
  [-1,1].forEach(function(e){LY(s,sol,arc(hc[0]-f*4+e*5,hc[1]-9,4,4,PI,TAU).concat([[hc[0]-f*4+e*5-4,hc[1]-9]]),0);});
  var head=blob([[hc[0]-f*10,hc[1]+2],[hc[0]-f*6,hc[1]-9],[hc[0]+f*6,hc[1]-8],[hc[0]+f*16,hc[1]+1],[hc[0]+f*14,hc[1]+5],[hc[0],hc[1]+8]],4);LY(s,sol,head,0);
  [-1,1].forEach(function(e){s.push([[hc[0]+f*14,hc[1]+3],[hc[0]+f*24,hc[1]+e*4]]);});
  limb(s,sol,[[x+f*6,b-h*0.62],[x+f*14,b-h*0.55],[x+f*16,b-h*0.48]],3,2.2,0,0);
  var body=tube(curve([[hc[0]-f*2,hc[1]+6],[x+f*2,b-h*0.6],[x-f*2,b-h*0.25],[x-f*6,b-4]],6),function(u){return 7+4*u;});LY(s,sol,body.P,0);
  limb(s,sol,[[x-f*2,b-10],[x+f*6,b-4],[x+f*10,b-1]],4,3,0,0);
  var tl=tube(curve([[x-f*12,b-8],[x-f*28,b-10],[x-f*40,b-20],[x-f*46,b-34]],6),function(u){return 3.2;});LY(s,sol,tl.P,0);var tip=tl.P.slice(Math.floor(tl.L.length*0.65),tl.L.length).concat(tl.P.slice(tl.P.length-Math.ceil(tl.L.length*0.35)));H(s,tip,1,30);
  // the snowy log, drifts with blue shadow hatching, a few spruce, sky
  var lg=[[cx-110,b],[cx+110,b-6],[cx+112,b+12],[cx-108,b+16]];var snowTop=curve([[cx-112,b+2],[cx-60,b-6],[cx,b-4],[cx+60,b-10],[cx+112,b-6]],6);
  LY(s,sol,snowTop.concat([[cx+112,b],[cx-112,b+4]]),0);LY(s,sol,lg,0);clipIn(s,[rows(cx-120,cx+120,b,b+16,3)],lg,[]);LY(s,sol,EP(f>0?cx-108:cx+110,b+6,4,9),0);
  var dr=[];for(var k=0;k<3;k++){var dy=gy+k*9;dr.push(curve([[4,dy+RR(R,-3,3)],[100,dy-RR(R,2,6)],[200,dy+RR(R,0,4)],[296,dy-RR(R,0,4)]],6));}A(dr,hatch([[4,gy+20],[296,gy+18],[296,196],[4,196]],RR(R,4,5),RR(R,-20,-10)));behind(s,dr,sol);
  for(var t=0;t<RI(R,3,4);t++){var tx=RR(R,10,290);if(Math.abs(tx-cx)<50)continue;A(bg,pine(tx,gy-6,RR(R,1.3,1.8)));}
  bg.push([[4,gy-6],[296,gy-6]]);return fin(s,R,bg,sol,gy-7);});

S('Grass snake by the pond',['Yellow Collar','Basking on the Stone','S-Curve in the Sun','Harmless and Hurried','Pond Edge Hunter'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),gy=RR(R,150,156);
  // a long grass snake in loose S-curves over a flat stone, head raised, collar marks, tongue out
  var pts=[],n=7,x0=cx-f*120;for(var i=0;i<=n;i++){var t=i/n;pts.push([x0+f*t*230,gy-14+Math.sin(t*PI*2.2)*RR(R,12,18)-(i===n?20:0)]);}
  var c=curve(pts,6),L=c.length;var hd=c[L-1],h2=c[L-6],ang=Math.atan2(hd[1]-h2[1],hd[0]-h2[0]);
  var tip=[hd[0]+Math.cos(ang)*14,hd[1]+Math.sin(ang)*14];s.push([tip,[tip[0]+Math.cos(ang)*6,tip[1]+Math.sin(ang)*6-2],tip,[tip[0]+Math.cos(ang)*6,tip[1]+Math.sin(ang)*6+2]]);
  var head=rot(blob([[hd[0]-4,hd[1]-6],[hd[0]+8,hd[1]-5],[hd[0]+14,hd[1]],[hd[0]+8,hd[1]+5],[hd[0]-4,hd[1]+6]],4),hd[0],hd[1],ang);eye(s,hd[0]+Math.cos(ang)*6+Math.sin(ang)*-2,hd[1]+Math.sin(ang)*6-2,1.6);LY(s,sol,head,0);
  var col=tube(c.slice(L-12,L-6),function(){return 6;});H(s,col.P,1,ang*180/PI+90);
  var body=tube(c,function(u){return u<0.08?6*u/0.08+0.5:6;});LY(s,sol,body.P,0);
  var sc=[];for(var k=2;k<body.L.length-12;k+=3){sc.push([body.L[k],lerp(body.L[k+1],body.R[k+1],0.5),body.R[k+2]]);}sc.forEach(function(st){s.push(st);});
  // flat stone, pebbles, pond edge with rushes, a frog on a pad
  var st=blob([[cx-90,gy+6],[cx-80,gy-18],[cx-10,gy-26],[cx+70,gy-22],[cx+100,gy-4],[cx+80,gy+12],[cx-40,gy+14]],6);LY(s,sol,st,0);clipIn(s,[rows(cx-110,cx+110,gy-30,gy+16,RR(R,3.6,4.2))],st,sol.slice(0,-1));
  for(var p=0;p<RI(R,4,6);p++){var px=RR(R,10,290),py=RR(R,gy+20,190);LY(s,sol,EP(px,py,RR(R,4,8),RR(R,2.5,4)),0);}
  var wy=gy-RR(R,40,46),bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,gy-24,RR(R,4.5,5.5),0.9));reedBed(bg,R,4,296,wy,20,50,8);
  var gnd2=[];for(var y=gy-20;y<196;y+=RR(R,8,10))gnd2.push(wave(4,296,y,0.8,RR(R,30,50),R()*6));A(bg,gnd2);
  behind(s,bg,sol);var sk=[];skyFill(sk,wy-2,7.5,5.5,5,[]);behind(s,sk,sol);return s;});

S('Dingo on red sand',['Desert Dog','Ears Up at Dusk','Spinifex Country','Lone Trotter','Ginger Coat'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,166,172),f=sgn(R),cx=RR(R,140,158);
  var o={cx:cx,gy:gy,L:RR(R,86,92),H:RR(R,32,35),leg:RR(R,40,44),f:f,nl:RR(R,16,19),nu:RR(R,0.6,0.8),hl:28,hh:16,lw:3.4,g:2.2,ear:0.34,bodyG:0};
  var hd=q4hd(o);s.push([[hd[0]+f*24,hd[1]+5],[hd[0]+f*14,hd[1]+8]]);
  var q=Q4(s,sol,R,o);topH(s,q.body,q.top+o.H*0.4,2.2,f*25);belly(s,q.body,q.bot-4,1.4,0);
  var tl=tube(curve([q.tail,[q.tail[0]-f*16,q.tail[1]+10],[q.tail[0]-f*26,q.tail[1]+26],[q.tail[0]-f*24,q.tail[1]+38]],6),function(u){return 3+3*Math.sin(u*PI*0.8);});LY(s,sol,tl.P,2,f*60);
  // red sand ripples, spinifex hummocks, a lone desert oak, a long mesa
  for(var k=0;k<RI(R,4,6);k++){var x=RR(R,10,290);if(Math.abs(x-cx)<60)continue;var y=gy+RR(R,4,22),sp=[[x-16,y]];for(var a=0;a<9;a++){var t=PI+a*PI/8;sp.push([x+Math.cos(t)*16,y+Math.sin(t)*12],[x+Math.cos(t)*6,y]);}sp.push([x+16,y]);LY(s,sol,sp,0);}
  sand(bg,R,gy+4,RR(R,5,6));bg.push([[4,gy],[296,gy]]);
  var ox=pick(R,[RR(R,30,60),RR(R,240,270)]);bg.push([[ox,gy],[ox,gy-46]]);for(var b=0;b<7;b++){var a2=-PI/2+(b-3)*0.35;bg.push([[ox,gy-40],[ox+Math.cos(a2)*18,gy-40+Math.sin(a2)*24]]);}
  var my=gy-RR(R,10,14),mesa=[[4,my],[RR(R,60,90),my],[RR(R,96,110),my-34],[RR(R,190,210),my-36],[RR(R,214,230),my],[296,my]];bg.push(mesa);H(bg,mesa,2.6,80);bg.push(rows(4,296,my+2,gy-2,3.6));
  return fin(s,R,bg,sol,my-1);});

S('Caracal in the grass',['Tufted Ears','Lynx of the Desert','Crouched to Spring','Red Cat, Black Tufts','Bird Catcher'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,168,174),f=sgn(R),cx=RR(R,140,158);
  var o={cx:cx,gy:gy,L:RR(R,84,90),H:RR(R,34,37),leg:RR(R,38,42),f:f,nl:RR(R,10,12),nu:RR(R,0.5,0.7),hl:24,hh:20,lw:3.6,g:2.2,ear:0.48,bodyG:0};
  var hd=q4hd(o);
  // long black ear tufts, face lines and whiskers
  var et=[hd[0]-f*24*0.55,hd[1]-20*1.55];s.push([et,[et[0]-f*2,et[1]-12],[et[0]+f*2,et[1]-2],[et[0]+f*4,et[1]-12]]);
  s.push([[hd[0]+f*10,hd[1]-6],[hd[0]+f*6,hd[1]+6]]);[-1,0,1].forEach(function(e){s.push([[hd[0]+f*22,hd[1]+6],[hd[0]+f*36,hd[1]+6+e*4]]);});
  var q=Q4(s,sol,R,o);topH(s,q.body,q.top+o.H*0.4,2.2,f*20);belly(s,q.body,q.bot-4,1.4,0);
  var tl=tube(curve([q.tail,[q.tail[0]-f*10,q.tail[1]+14],[q.tail[0]-f*14,q.tail[1]+26]],5),function(){return 3.4;});LY(s,sol,tl.P,1.4,f*50);
  // tall dry grass in front and behind, an acacia, termite mound
  var gr=[];for(var k=0;k<3;k++){var y=gy+4+k*8;gr.push(tufts(4,296,y,RR(R,10,16),R));}A(s,gr);
  var tm=cx-f*RR(R,100,120);var tmP=[[tm-20,gy],[tm-12,gy-30],[tm-6,gy-52],[tm+2,gy-46],[tm+8,gy-28],[tm+18,gy]];LY(s,sol,tmP,0);clipIn(s,[zz(tm-22,tm+22,gy-54,gy,3.2)],tmP,[]);
  return savannaBG(s,R,bg,sol,gy);});

S('Damselfly on a stem',['Needle at Rest','Wings Folded Back','Azure Afternoon','Glass Wings Over the Pond','Perched on a Rush'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,130,160);
  // a big close-up: slim banded abdomen along a rush stem, thorax, wide-set eyes, four veined wings held together
  var sy=RR(R,92,100),ax0=cx-f*20,ax1=cx+f*RR(R,110,120);var head=[cx-f*48,sy-4];
  [-1,1].forEach(function(e){LY(s,sol,EP(head[0]-f*2,head[1]+e*7,5.5,5.5),1,0);});LY(s,sol,EP(head[0]+f*4,head[1],5,8),0);
  var wingsP=[];for(var w=0;w<2;w++){var root=[cx-f*26,sy-4-w*2],tip=[cx+f*RR(R,64,74),sy-22-w*10];var W=lens(root,tip,7);wingsP.push(W);}
  wingsP.forEach(function(W,i){LY(s,sol,W,0);var r=W[0],t=W[Math.floor(W.length/2)];var v=[];for(var k=1;k<10;k++){var p=lerp(r,t,k/10);v.push([p[0],p[1]-5],[p[0]+f*3,p[1]+5]);}clipIn(s,[v],W,[]);s.push([r,t]);});
  var th=blob([[cx-f*42,sy-6],[cx-f*30,sy-10],[cx-f*18,sy-6],[cx-f*18,sy+4],[cx-f*32,sy+6],[cx-f*42,sy+4]],4);LY(s,sol,th,1.4,60);
  var ab=tube([[cx-f*18,sy],[cx+f*40,sy+2],ax1===0?[0,0]:[ax1,sy+6]],function(u){return 2.6-u*0.6;});LY(s,sol,ab.P,0);for(var k2=2;k2<ab.L.length;k2+=3)s.push([ab.L[k2],ab.R[k2]]);H(s,ab.P.slice(ab.L.length-4,ab.L.length).concat(ab.P.slice(-4)),0.9,90);
  for(var l=0;l<3;l++){var b=[cx-f*(38-l*7),sy+4];limb(s,sol,[b,[b[0]-f*4+l*f*2,sy+10],[b[0]-f*2+l*f*3,sy+16]],1,0.7,0,0);}
  // the rush stem, its seed head, more rushes and water with a reflection, lily pad
  var st=tube([[cx-f*60,196],[cx-f*36,sy+18],[cx-f*24,10]],function(){return 2.6;});LY(s,sol,st.P,0);LY(s,sol,EP(cx-f*25,26,4,10),0);H(s,EP(cx-f*25,26,4,10),1.4,30);
  var bg=[];for(var r=0;r<RI(R,5,7);r++){var rx=RR(R,10,290);if(Math.abs(rx-cx)<40)continue;bg.push(quad([rx,196],[rx+RR(R,-6,6),110],[rx+RR(R,-14,14),RR(R,20,60)],10));}
  var wy=RR(R,150,156);bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,194,RR(R,5,6),1));var pd=EP(cx+f*60,wy+20,30,6);bg.push(pd.concat([pd[0]]));
  bg.push(rows(4,296,6,wy-4,RR(R,8,9)));behind(s,bg,sol);return s;});

S('Pine marten on a branch',['Treetop Weasel','Cream Bib in the Pines','Bushy Tail, Quick Feet','Hunting the Canopy','Night Climber'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),by=RR(R,110,118);
  // marten walking along a thick branch: long body, cream bib, rounded ears, bushy tail hanging
  var x=cx,b=by-6;var o={cx:x,gy:b,L:RR(R,70,76),H:RR(R,22,25),leg:RR(R,14,16),f:f,nl:RR(R,12,14),nu:RR(R,0.35,0.5),hl:20,hh:14,lw:3.2,g:2.2,ear:0.2,bodyG:0};
  var hd=q4hd(o);s.push(arc(hd[0]+f*4,hd[1]+10,8,6,0,PI));
  var q=Q4(s,sol,R,o);topH(s,q.body,q.top+o.H*0.55,2,f*25);
  var tl=tube(curve([q.tail,[q.tail[0]-f*14,q.tail[1]+16],[q.tail[0]-f*18,q.tail[1]+40],[q.tail[0]-f*10,q.tail[1]+56]],6),function(u){return 4+5*Math.sin(u*PI*0.9);});LY(s,sol,tl.P,0);clipIn(s,[zz(q.tail[0]-40,q.tail[0]+40,q.tail[1],q.tail[1]+64,2.2)],tl.P,[]);
  // the pine branch and trunk with needles in sprays, cones, other trunks behind
  var bp=[[f>0?4:296,by+10],[cx-f*40,by+4],[cx+f*60,by],[cx+f*130,by-8]];bough(s,sol,R,bp,7,3,2.6);
  var tx=f>0?RR(R,26,40):RR(R,260,274);var tr=RP(tx-14,4,tx+14,196);LY(s,sol,tr,0);clipIn(s,[zz(tx-14,tx+14,4,196,3.2)],tr,[]);
  for(var k=0;k<RI(R,2,3);k++){var p=curve(bp,6)[Math.floor(RR(R,0.3,0.95)*curve(bp,6).length)];var nd=[];for(var j=0;j<9;j++){var a=-PI*0.9+j*PI*0.1;nd.push([p[0],p[1]],[p[0]+Math.cos(a)*14,p[1]+Math.sin(a)*14]);}behind(s,[nd],sol);}
  var cn=cx+f*RR(R,80,100);LY(s,sol,EP(cn,by+8,5,9),0);H(s,EP(cn,by+8,5,9),1.8,40);H(s,EP(cn,by+8,5,9),1.8,-40);
  var bgS=[];for(var t=0;t<4;t++){var x2=RR(R,60,280);bgS.push([[x2,4],[x2,196]]);bgS.push([[x2+8,4],[x2+8,196]]);}bgS.push(rows(4,296,6,194,RR(R,7,8)));behind(s,bgS,sol);return s;});

S('Steamer basket of dumplings',['Pleats and Steam','Dim Sum Sunday','Lid Lifted','Twelve Folds Each','Bamboo and Vinegar'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,135,155),ty=RR(R,158,164);
  // bamboo steamer, lid leaning beside it, pleated dumplings inside, steam, chopsticks and a dipping dish
  var b=ty-6,rx=RR(R,62,68),ry=rx*0.3,h=RR(R,30,34),top=b-h;
  for(var k=0;k<3;k++){var x=cx-28+k*28;s.push(curve([[x,top-10],[x-6,top-30],[x+4,top-48],[x-3,top-64]],6));}
  var dm=[];for(var i=0;i<5;i++){var dx=cx-rx*0.62+i*rx*0.31,dy=top-ry*0.1+(i%2)*6-3;dm.push([dx,dy]);}
  dm.forEach(function(p){var D=[[p[0]-13,p[1]+2]].concat(quad([p[0]-13,p[1]+2],[p[0]-12,p[1]-18],[p[0],p[1]-16],8).slice(1)).concat(quad([p[0],p[1]-16],[p[0]+12,p[1]-18],[p[0]+13,p[1]+2],8).slice(1));LY(s,sol,D,0);
    var pl=[];for(var j=-3;j<=3;j++)pl.push([p[0]+j*1.6,p[1]-15],[p[0]+j*3.2,p[1]-6],[p[0]+j*1.6+0.8,p[1]-15]);s.push(pl);s.push(arc(p[0],p[1]-4,10,4,PI*0.1,PI*0.9));});
  var mouth=EP(cx,top,rx,ry);LY(s,sol,mouth,0);s.push(EP(cx,top,rx-4,ry-2).concat([[cx+rx-4,top]]));clipIn(s,[hatch(mouth,3,0)[0]||[]],EP(cx,top,rx-4,ry-2),sol.slice(0,-1));
  var side=[[cx-rx,top],[cx-rx,b]].concat(arc(cx,b,rx,ry,PI,0)).concat([[cx+rx,b],[cx+rx,top]]);LY(s,sol,side,0);
  var bands=[];for(var y=top+4;y<b;y+=RR(R,5,6))bands.push(arc(cx,y,rx,ry,0,PI));A(s,bands);var sl=[];for(var x2=cx-rx+8;x2<cx+rx;x2+=10)sl.push([[x2,top+ry*0.8],[x2,b+ry*0.9]]);clipIn(s,sl,side.concat([[cx-rx,top]]),[]);
  var lx=cx+f*(rx+30);var lid=rot(EP(lx,b-30,30,34),lx,b-30,f*0.2);LY(s,sol,lid,0);clipIn(s,[rotateAbout(zz(lx-34,lx+34,b-66,b,3.6),lx,b-30,f*0.2)],lid,[]);
  var dsx=cx-f*(rx+34);LY(s,sol,EP(dsx,b-2,20,6),0);s.push(EP(dsx,b-2,14,4).concat([[dsx+14,b-2]]));H(s,EP(dsx,b-2,14,4),1.2,0);
  [0,1].forEach(function(i){var a=[cx-f*(rx+10)+i*5,b+4],e=[cx+f*(rx*0.3)+i*8,b+10];LY(s,sol,tube([a,e],function(u){return 1.6-u*0.6;}).P,0);});
  return onTable(s,R,ty,sol);});

S('Apple crumble in a dish',['Sunday Pudding','Golden Crumbs','Custard on the Side','Bubbling at the Edges','Second Spoonful'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,130,150),ty=RR(R,158,164);
  // oval baking dish with a crumbly top and fruit bubbling at the rim, a serving spoon, custard jug, apples
  var b=ty-6,rx=RR(R,70,76),ry=rx*0.3,h=RR(R,22,26),top=b-h;
  var sp=[[cx+f*10,top-4],[cx+f*rx*0.7,top-30],[cx+f*rx*0.9,top-40]];LY(s,sol,EP(cx+f*8,top-2,10,4),0);LY(s,sol,tube(sp,function(){return 2;}).P,0);
  var crumbs=[];for(var r=0;r<5;r++){var y=top-ry*0.7+r*ry*0.35;var row=[];for(var x=cx-rx;x<cx+rx;x+=RR(R,4,6))row.push([x,y+RR(R,-1.5,1.5)],[x+2,y-RR(R,1,3)]);crumbs.push(row);}
  var inner=EP(cx,top,rx-6,ry-3);s.push(poly(inner));clipIn(s,[serp(crumbs)],inner,sol.slice());
  for(var k=0;k<RI(R,4,6);k++){var x2=cx+RR(R,-rx*0.7,rx*0.7),y2=top+RR(R,-ry*0.4,ry*0.4);LY(s,sol,blob([[x2-4,y2],[x2,y2-2],[x2+4,y2],[x2,y2+2]],2),0);}
  sol.push(inner);var rim=EP(cx,top,rx,ry);LY(s,sol,rim,0);
  var side=[[cx-rx,top],[cx-rx*0.94,b]].concat(arc(cx,b,rx*0.94,ry*0.94,PI,0)).concat([[cx+rx*0.94,b],[cx+rx,top]]);LY(s,sol,side,0);clipIn(s,[zz(cx-rx,cx+rx,top,b+ry,3.4)],side.filter(function(p){return (p[0]-cx)*f>0;}).concat([[cx,top]]),[]);
  [-1,1].forEach(function(d){LY(s,sol,EP(cx+d*(rx+6),top+4,8,4),0);});
  var jx=cx-f*(rx+40);var jug=lathe(jx,[b-44,b-40,b-20,b],[10,12,16,14]);LY(s,sol,[[jx+f*0-10,b-44],[jx-f*18,b-50],[jx-10,b-40]].map(function(p){return [f>0?p[0]:2*jx-p[0],p[1]];}),0);LY(s,sol,jug,0);s.push(arc(jx+f*16,b-28,7,9,-PI/2,PI/2).map(function(p){return [f>0?p[0]:2*jx-p[0],p[1]];}));H(s,RP(jx+f*4,b-40,jx+f*14,b-2),1.6,90);
  var ax=cx+f*(rx+36);[0,1].forEach(function(i){var x=ax+i*f*24,y=b-10-i*4;fruit(s,sol,x,y,12,11,1.4,f);LY(s,sol,[[x,y-11],[x+2,y-17]],0);});
  return onTable(s,R,ty,sol);});

S('Candy apples on sticks',['Fairground Red','Glazed and Glossy','Harvest Fair Treats','Three on the Paper','Sticky Fingers'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,135,155),ty=RR(R,158,164);
  // three glazed apples standing on their sticks: highlight, drips pooling at the base, a bag of nuts
  var b=ty-6,xs=[cx-62,cx,cx+62];
  xs.forEach(function(x,i){var r=RR(R,22,25),c=[x,b-r-2];var stick=RP(x-2.5,c[1]-r-46,x+2.5,c[1]-r+4);LY(s,sol,stick,0);
    var hl=arc(c[0]-r*0.4,c[1]-r*0.35,r*0.35,r*0.25,PI*1.1,PI*1.7);s.push(hl);
    var ap=blob([[x-r,c[1]-r*0.2],[x-r*0.6,c[1]-r*0.95],[x-r*0.1,c[1]-r*0.8],[x+r*0.6,c[1]-r*0.95],[x+r,c[1]-r*0.2],[x+r*0.7,c[1]+r*0.8],[x,c[1]+r*0.95],[x-r*0.7,c[1]+r*0.8]],6);LY(s,sol,ap,0);
    clipIn(s,[zz(x-r,x+r,c[1]-r,c[1]+r,RR(R,2.2,2.6))],ap.filter(function(p){return (p[0]-x)*f>-r*0.2;}).concat([[x-f*r*0.2,c[1]+r]]),[]);
    var pool=[[x-r*1.1,b]].concat(curve([[x-r*1.1,b],[x-r*0.8,b-4],[x+r*0.8,b-4],[x+r*1.1,b]],5)).concat([[x+r*1.1,b+3],[x-r*1.1,b+3]]);LY(s,sol,pool,1.2,0);});
  // wax paper sheet, a paper bag of peanuts, bunting edge behind
  var pp=[[cx-110,b+3],[cx+110,b-2],[cx+120,ty],[cx-118,ty+2]];LY(s,sol,pp,0);
  var bx=cx+f*RR(R,108,118);var bag=[[bx-16,ty],[bx-14,ty-40],[bx-6,ty-44],[bx+6,ty-40],[bx+16,ty-44],[bx+14,ty]];LY(s,sol,bag,0);s.push(zz(bx-14,bx+14,ty-40,ty-30,4));for(var k=0;k<3;k++)s.push(EP(bx-8+k*8,ty-46,3.5,2.2).concat([[bx-4.5+k*8,ty-46]]));
  var bn=[],by=RR(R,26,34);bn.push([[4,by],[296,by]]);for(var x=8;x<290;x+=22)bn.push([[x,by],[x+11,by+16],[x+22,by]]);behind(s,bn,sol);
  return onTable(s,R,ty,sol);});

S('Crepe in a pan',['Thin as Paper','Folded in Quarters','The First One Never Works','Sugar and Lemon','Flip Practice'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,125,145),ty=RR(R,160,166);
  // flat crepe pan seen at an angle, a folded crepe with lacy browning, spatula, batter jug, lemon halves
  var b=ty-8,rx=RR(R,64,70),ry=rx*0.32,top=b-6;
  var cr=[[cx-rx*0.5,top+ry*0.2],[cx+rx*0.1,top-ry*0.55],[cx+rx*0.55,top+ry*0.3],[cx,top+ry*0.5]];LY(s,sol,cr,0);clipIn(s,[scallopRows(cx-rx,cx+rx,top-ry,top+ry,5,2.6)],cr,[]);s.push([[cx-rx*0.5,top+ry*0.2],[cx+rx*0.55,top+ry*0.3]]);
  var spa=[[cx+f*rx*0.4,top+2],[cx+f*rx*0.8,top-6],[cx+f*rx*0.85,top-2],[cx+f*rx*0.45,top+6]];LY(s,sol,spa,0);LY(s,sol,tube([[cx+f*rx*0.85,top-4],[cx+f*(rx+50),top-24]],function(){return 1.8;}).P,1,f*30);
  var pan=EP(cx,top,rx,ry);LY(s,sol,pan,0);s.push(EP(cx,top,rx-5,ry-2).concat([[cx+rx-5,top]]));clipIn(s,[flatY(spiral(cx,top,4,rx-6,5,0),top,0.32)],EP(cx,top,rx-5,ry-2),sol.slice(0,-1));
  var side=[[cx-rx,top],[cx-rx+2,b]].concat(arc(cx,b,rx-2,ry,PI,0)).concat([[cx+rx-2,b],[cx+rx,top]]);LY(s,sol,side,1.4,0);
  var hd=tube([[cx-f*rx,top+2],[cx-f*(rx+70),top+12]],function(){return 4;});LY(s,sol,hd.P,0);clipIn(s,[zz(cx-rx-90,cx+rx+90,top-6,top+20,3)],hd.P,[]);
  var bur=EP(cx,b+ry*0.4,rx*0.8,ry*0.5);LY(s,sol,bur,0);
  var jx=cx+f*(rx+40);var jug=lathe(jx,[b-50,b-44,b-20,b],[11,13,17,15]);LY(s,sol,jug,0);s.push(arc(jx-f*18,b-30,7,10,PI/2,PI*1.5).map(function(p){return [f>0?p[0]:2*jx-p[0],p[1]];}));clipIn(s,[waterS(R,jx-18,jx+18,b-30,b,2.4,0.4)],jug,[]);
  var lx=cx-f*(rx+4),ly=ty+4;[0,1].forEach(function(i){var x=lx-f*i*28;LY(s,sol,EP(x,ly,12,5),0);for(var k=0;k<8;k++){var a=k*PI/4;s.push([[x,ly],[x+Math.cos(a)*10,ly+Math.sin(a)*4]]);}});
  return wallT(s,R,ty,sol);});

// ---- batch 30 Daily Super Sketch: a close-up that fills the screen (type 2) ----
MASTER={name:'Printer\'s type case',titles:['California Job Case','Sorts in Their Boxes','Mind Your P\'s and Q\'s','Lower Case, Literally','Setting a Line by Hand'],build:function(R){
  var s=[],sol=[],bg=[],tilt=RR(R,-0.025,0.025);
  // --- foreground: composing stick lying across the case with a set line of type, tweezers, a few loose sorts ---
  var sc=[RR(R,170,200),RR(R,44,56)],sa=RR(R,-0.32,-0.18),SL=RR(R,96,106);
  var stick=rot([[sc[0]-SL,sc[1]-9],[sc[0]+SL,sc[1]-9],[sc[0]+SL,sc[1]+9],[sc[0]-SL,sc[1]+9]],sc[0],sc[1],sa);
  var knee=rot(RP(sc[0]-SL+6,sc[1]-12,sc[0]-SL+14,sc[1]+9),sc[0],sc[1],sa);LY(s,sol,knee,1.2,90);
  var scr=rot(EP(sc[0]-SL+10,sc[1]-16,4.5,4.5),sc[0],sc[1],sa);LY(s,sol,scr,0);
  var line=rot(RP(sc[0]-SL+14,sc[1]-7,sc[0]+RR(R,10,40),sc[1]+3),sc[0],sc[1],sa);LY(s,sol,line,0);clipIn(s,[rotateAbout(zz(sc[0]-SL,sc[0]+SL,sc[1]-8,sc[1]+4,2.3),sc[0],sc[1],sa)],line,[]);
  LY(s,sol,stick,0);clipIn(s,[rotateAbout(rows(sc[0]-SL,sc[0]+SL,sc[1]+4,sc[1]+8.5,2.2),sc[0],sc[1],sa)],stick,[line,knee]);
  var tw=[RR(R,60,90),RR(R,150,166)],ta=RR(R,0.15,0.35);[-1,1].forEach(function(e){var P=rot(lens([tw[0]-46,tw[1]+e*1.5],[tw[0]+46,tw[1]+e*5],2.2),tw[0],tw[1],ta);LY(s,sol,P,0);});
  for(var l=0;l<RI(R,4,6);l++){var lx=RR(R,30,270),ly=RR(R,90,176),P=rot(RP(lx-3,ly-4.5,lx+3,ly+4.5),lx,ly,R()*PI);if(sol.some(function(Q){return pip([lx,ly],Q);}))continue;LY(s,sol,P,1.1,0);}
  // big wooden poster letters standing in two of the deep boxes
  function block(x,y,w,h,ch){var B=RP(x,y,x+w,y+h);var g=[];var m=4,X0=x+m,X1=x+w-m,Y0=y+m,Y1=y+h-m,XM=(X0+X1)/2,YM=(Y0+Y1)/2;
    if(ch==='A')g=[[X0,Y1],[XM-2,Y0],[XM+2,Y0],[X1,Y1],[X1-6,Y1],[XM+2,YM+4],[XM-2,YM+4],[X0+6,Y1],[X0,Y1]];
    else if(ch==='E')g=[[X0,Y0],[X1,Y0],[X1,Y0+5],[X0+6,Y0+5],[X0+6,YM-2],[X1-4,YM-2],[X1-4,YM+2],[X0+6,YM+2],[X0+6,Y1-5],[X1,Y1-5],[X1,Y1],[X0,Y1],[X0,Y0]];
    else g=[[X0,Y0],[X0+6,Y0],[X0+6,Y1-5],[X1,Y1-5],[X1,Y1],[X0,Y1],[X0,Y0]];
    LY(s,sol,g,1.2,45);LY(s,sol,B,0);s.push([[x,y],[x+3,y-3],[x+w+3,y-3],[x+w+3,y+h-3],[x+w,y+h]]);return B;}
  // --- the case: frame, rows of compartments, partitions ---
  var X0=8,X1=292,Y0=8,Y1=184;
  var heights=[16,17,19,21,23,25,28];var tot=heights.reduce(function(a,b){return a+b;},0),k0=(Y1-Y0-8)/tot;heights=heights.map(function(h){return h*k0;});
  var parts=[],comps=[],y=Y0+4,letters=['A','E','L'],li=0;
  for(var r=0;r<heights.length;r++){var h=heights[r],xs=[X0+4],x=X0+4;var pool=r<2?[18,20,24,26]:r<4?[22,26,30,34]:[30,36,44,52];
    while(x<X1-4){var w=pick(R,pool);if(X1-4-x<w+10)w=X1-4-x;x+=w;xs.push(x);}
    for(var c=0;c+1<xs.length;c++)comps.push({x0:xs[c]+1.2,x1:xs[c+1]-1.2,y0:y+1.2,y1:y+h-1.2,r:r});
    var st=[[X0+4,y]];xs.slice(1,-1).forEach(function(px){st.push([px-1,y],[px-1,y+h],[px+1,y+h],[px+1,y]);});st.push([X1-4,y]);parts.push(st);
    if(r>0)parts.push([[X0+4,y-1.2],[X1-4,y-1.2]]);y+=h;}
  parts.push([[X0+4,y],[X1-4,y]]);
  // contents of each box: heaps of sorts, rows of sort faces, or bare wood
  var big=comps.filter(function(c){return c.x1-c.x0>30&&c.r>=4;});
  for(var b2=0;b2<2&&big.length;b2++){var c=big.splice(Math.floor(R()*big.length),1)[0];c.letter=letters[li++];}
  comps.forEach(function(c){var w=c.x1-c.x0,h=c.y1-c.y0,P=RP(c.x0,c.y0,c.x1,c.y1);
    if(c.letter){block(c.x0+w*0.15,c.y0+h*0.12,Math.min(w*0.7,h*1.1),h*0.78,c.letter);return;}
    var t=R();
    if(t<0.42){var hy=c.y0+h*RR(R,0.25,0.5),heap=[[c.x0,c.y1]].concat(curve([[c.x0,c.y1-h*0.15],[c.x0+w*0.3,hy],[c.x0+w*0.7,hy+h*0.08],[c.x1,c.y1-h*0.2]],4)).concat([[c.x1,c.y1]]);
      H(bg,heap,RR(R,1.6,2),90);bg.push(heap.slice(1,-1));}
    else if(t<0.72){var g=RR(R,2.6,3);if(R()<0.5)bg.push(rows(c.x0+0.6,c.x1-0.6,c.y0+g/2,c.y1-0.6,g));else bg.push(zz(c.x0+0.6,c.x1-0.6,c.y0+0.6,c.y1-0.6,g));}
    else if(t<0.9){var wv=[];for(var yy=c.y0+2.5;yy<c.y1-1;yy+=RR(R,3,3.8))wv.push(wave(c.x0+0.6,c.x1-0.6,yy,0.5,RR(R,8,14),yy));bg.push(serp(wv));}
    else{bg.push([[c.x0+1,c.y1-1],[c.x0+w*0.4,c.y0+h*0.3]]);bg.push(rows(c.x0+1,c.x1-1,c.y1-h*0.25,c.y1-1,1.8));}});
  A(bg,parts);
  // the case frame: thick rails with grain, the brass label holder and finger pull on the front rail
  var outer=RP(X0-4,Y0-4,X1+4,Y1+10),inner=RP(X0+4,Y0+4,X1-4,y);bg.push(poly(outer));bg.push(poly(inner));
  var gr=[];for(var yy2=Y0-2;yy2<Y1+10;yy2+=RR(R,2.6,3.2))gr.push(wave(X0-4,X1+4,yy2,0.7,RR(R,20,40),yy2*0.7));var frame=[];var gt=[],gb2=[];gr.forEach(function(w){if(w[0][1]<Y0+4)gt.push(w);else if(w[0][1]>y)gb2.push(w);});if(gt.length)clipIn(frame,[serp(gt)],RP(X0-4,Y0-4,X1+4,Y0+4),[]);if(gb2.length)clipIn(frame,[serp(gb2)],RP(X0-4,y,X1+4,Y1+10),[]);frame.push(zz(X0-4,X0+4,Y0+4,y,2.6));frame.push(zz(X1-4,X1+4,Y0+4,y,2.6));A(bg,frame);
  var lh=RP(130,y+3,170,Y1+7);bg.push(poly(lh));bg.push(rect(134,y+5,166,Y1+5));bg.push(rows(138,162,y+7,Y1+4,2.4));bg.push(arc(150,Y1+10,10,6,PI,TAU));
  [[X0,Y0],[X1,Y0],[X0,Y1+6],[X1,Y1+6]].forEach(function(p){bg.push(EP(p[0],p[1],1.8,1.8).concat([[p[0]+1.8,p[1]]]));});
  // the bench top showing around the edges
  var bench=[];bench.push(rows(4,296,4,Y0-5,2.6));bench.push(rows(4,296,Y1+11,196,2.6));
  var all=bg.concat(bench).map(function(st){return rotateAbout(st,150,100,tilt);});
  behind(s,all,sol);return s;}};

return {number:30,startedOn:"2026-12-10",notes:(typeof NOTES30!=="undefined"?NOTES30:""),master:MASTER||undefined,subjects:SUBJ};
})();
