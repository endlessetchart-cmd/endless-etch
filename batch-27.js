// Endless Etch — batch 27. 48 subjects for 2026-12-07 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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


// ---- batch 27 chunk A: animals, birds, insects, sea life, plants ----
S('Aye-aye on a branch',['Tapping for Grubs','The Long Finger','Ears Like Radar','Midnight Forager','Listening to Wood'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,135,165),by=RR(R,128,136);
  // big round eyes and leaf-shaped ears on a small head
  var hd=[cx+f*30,by-38];
  [0,1].forEach(function(i){var ex=hd[0]+f*(i?-4:5),ey=hd[1]-2;s.push(circle(ex,ey,3.6));H(s,EP(ex+f*0.6,ey,1.8,1.8),0.7,0);});
  var nose=EP(hd[0]+f*13,hd[1]+5,2.2,1.6);LY(s,sol,nose,0.8,0);
  var head=blob([[hd[0]-f*9,hd[1]-6],[hd[0]+f*4,hd[1]-10],[hd[0]+f*14,hd[1]+2],[hd[0]+f*10,hd[1]+9],[hd[0]-f*6,hd[1]+9]],5);LY(s,sol,head,0);
  clipIn(s,furT(head,3,2.2).length?[furT(head,3,2.2)]:[],RP(0,0,300,200));
  [[-1,1],[0.6,0.9]].forEach(function(e){var c=[hd[0]-f*4+e[0]*9,hd[1]-20*e[1]],ear=rot(EP(c[0],c[1],10*e[1],15*e[1]),c[0],c[1],e[0]*0.35);LY(s,sol,ear,0);s.push(rot(arc(c[0],c[1]+2,6*e[1],10*e[1],PI*0.7,PI*2.3),c[0],c[1],e[0]*0.35));});
  // the long thin middle finger tapping the bark
  var hand=[cx+f*26,by-6];var fin_=curve([hand,[hand[0]+f*8,hand[1]-6],[hand[0]+f*20,hand[1]-4],[hand[0]+f*24,by-1]],6);LS(s,sol,fin_);
  limb(s,sol,[[cx+f*16,by-28],[cx+f*20,by-14],hand],3.2,2.2,0,0);
  limb(s,sol,[[cx-f*16,by-20],[cx-f*20,by-10],[cx-f*14,by-3]],4,2.6,0,0);
  // shaggy body, hatched dark fur, bushy tail curling down
  var body=blob([[cx-f*26,by-6],[cx-f*24,by-30],[cx,by-40],[cx+f*22,by-34],[cx+f*22,by-14],[cx+f*4,by-4]],6);LY(s,sol,body,0);
  clipIn(s,hatch(RP(cx-40,by-50,cx+40,by),2.4,f*55),body);s.push(furT(body,4,2.6));
  var tl=tube(curve([[cx-f*22,by-12],[cx-f*42,by+4],[cx-f*46,by+34],[cx-f*36,by+56]],7),function(u){return 7+6*Math.sin(u*PI);});
  LY(s,sol,tl.P,0);clipIn(s,[zz(cx-70,cx+70,by-20,by+70,4)],tl.P);s.push(furT(tl.P,5,2.4));
  // the branch, leaves at the tips, the night forest
  bough(s,sol,R,[[4,by+RR(R,8,14)],[80,by+2],[180,by+4],[296,by-RR(R,8,20)]],9,6,2.4);
  for(var i=0;i<3;i++){var lx=f>0?RR(R,30,90):RR(R,210,270);spray(s,sol,R,[lx,by-4],RI(R,3,4),sgn(R));}
  forestBG(s,R,bg,sol,RR(R,180,186));return s;});

S('Numbat on a log',['Striped Back, Sunny Log','Termite Hunter','Banded Anteater','Woodland Morning','Tail Like a Bottlebrush'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),ly=RR(R,138,146);
  var hd=[cx+f*48,ly-26];
  s.push(circle(hd[0]+f*2,hd[1]-3,2.2));s.push([[hd[0]-f*8,hd[1]-1],[hd[0]+f*14,hd[1]+2]]);
  var head=blob([[hd[0]-f*10,hd[1]-8],[hd[0]+f*4,hd[1]-9],[hd[0]+f*22,hd[1]+2],[hd[0]+f*20,hd[1]+5],[hd[0]-f*8,hd[1]+8]],5);LY(s,sol,head,0);
  LY(s,sol,lens([hd[0]-f*4,hd[1]-8],[hd[0]-f*8,hd[1]-18],4),0);
  // legs
  [[cx+f*30,0],[cx+f*22,1],[cx-f*22,0],[cx-f*30,1]].forEach(function(q){lg(s,sol,q[0],ly-26,ly-9,4,f*2,q[1]?1.2:0);});
  var body=blob([[cx+f*40,ly-34],[cx+f*20,ly-42],[cx-f*20,ly-42],[cx-f*40,ly-30],[cx-f*34,ly-14],[cx+f*36,ly-16]],6);LY(s,sol,body,0);
  // white bands across the rear half
  var bands=[];for(var k=0;k<5;k++){var x=cx-f*(6+k*7);bands.push(RP(Math.min(x,x-f*4),ly-46,Math.max(x,x-f*4),ly-12));}
  bands.forEach(function(B){clipIn(s,hatch(B,1.2,0),body);});clipIn(s,hatch(RP(cx-50,ly-46,cx+50,ly-12),2.4,f*-30),body,bands.concat([RP(Math.min(cx+f*10,cx+f*50),ly-46,Math.max(cx+f*10,cx+f*50),ly-12)]));
  var tl=tube(curve([[cx-f*38,ly-30],[cx-f*54,ly-48],[cx-f*58,ly-78],[cx-f*50,ly-96]],7),function(u){return 5+3*Math.sin(u*PI);});LY(s,sol,tl.P,0);s.push(furT(tl.P,2,3.4));
  // the fallen log across the frame with a hollow end
  logH(s,sol,f>0?RR(R,30,50):RR(R,30,50),ly+10,RR(R,15,18),RR(R,200,220),3.6);
  plain2(s,R,bg,sol,RR(R,166,172),RR(R,18,26));return s;});

S('Maned wolf in tall grass',['Fox on Stilts','Red Coat, Black Socks','Above the Grass','Dusk on the Cerrado','Long-Legged Wanderer'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,140,160),gy=RR(R,178,184);
  // grass in front of the legs
  for(var g=0;g<3;g++){var gx0=RR(R,10,200);s.push(grass(gx0,gx0+RR(R,60,90),gy-g*2,RR(R,16,26),3.5,R));}
  var hd=[cx+f*44,gy-112];
  s.push(circle(hd[0]+f*3,hd[1]-2,1.8));
  var head=blob([[hd[0]-f*10,hd[1]-6],[hd[0]+f*6,hd[1]-7],[hd[0]+f*20,hd[1]+3],[hd[0]+f*18,hd[1]+6],[hd[0]-f*6,hd[1]+9]],5);LY(s,sol,head,0);
  [[-1,0],[1,-0.3]].forEach(function(e){var b=[hd[0]-f*4+e[0]*4,hd[1]-6],t=[b[0]-f*4+e[0]*5,b[1]-18];var ear=lens(b,t,5);LY(s,sol,ear,0);s.push([b,lerp(b,t,0.8)]);});
  // black stockings: four long legs, dark from the knee down
  [[cx+f*30,0,1],[cx+f*20,1,1],[cx-f*22,0,1],[cx-f*32,1,1]].forEach(function(q){var P=limb(s,sol,[[q[0],gy-80],[q[0]+f*(q[1]?3:-2),gy-44],[q[0]+f*1,gy-1]],5,3,0,0);clipIn(s,hatch(RP(q[0]-8,gy-46,q[0]+8,gy),1.2,90),P);s.push([[q[0]-f*2,gy],[q[0]+f*5,gy]]);});
  var neck=limb(s,sol,[[cx+f*26,gy-88],[cx+f*36,gy-100],[hd[0]-f*4,hd[1]+4]],10,7,0,0);clipIn(s,hatch(neck,1.6,f*30),neck);
  var body=blob([[cx+f*38,gy-98],[cx,gy-100],[cx-f*40,gy-94],[cx-f*44,gy-74],[cx-f*10,gy-68],[cx+f*38,gy-72]],6);LY(s,sol,body,0);
  clipIn(s,hatch(RP(cx-50,gy-100,cx+50,gy-60),2.8,f*-20),body);
  var tl=tube(curve([[cx-f*42,gy-90],[cx-f*54,gy-76],[cx-f*56,gy-48]],6),function(u){return 3+4*Math.sin(u*PI*0.8);});LY(s,sol,tl.P,0);clipIn(s,hatch(RP(cx-80,gy-70,cx+80,gy-50),1.2,0),tl.P);
  savannaBG(s,R,bg,sol,gy-RR(R,30,40));return s;});

S('Dik-dik under a thorn bush',['Tiny Antelope, Big Eyes','In the Thorn Shade','Pair at Noon','Nose Like a Trunk','Quiet in the Scrub'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,135,165),gy=RR(R,170,176),sz=RR(R,0.95,1.1);
  function dik(x,sc,dir,horns){var hd=[x+dir*22*sc,gy-46*sc];
    s.push(circle(hd[0]+dir*2*sc,hd[1]-1*sc,2.6*sc));H(s,EP(hd[0]+dir*2*sc,hd[1]-1*sc,1.4*sc,1.4*sc),0.7,0);s.push(circle(hd[0]+dir*1*sc,hd[1]-1*sc,4.6*sc));
    if(horns)LY(s,sol,lens([hd[0]-dir*2*sc,hd[1]-6*sc],[hd[0]-dir*5*sc,hd[1]-16*sc],1.4),1,0);
    var head=blob([[hd[0]-dir*6*sc,hd[1]-6*sc],[hd[0]+dir*6*sc,hd[1]-6*sc],[hd[0]+dir*15*sc,hd[1]+5*sc],[hd[0]+dir*13*sc,hd[1]+8*sc],[hd[0]-dir*3*sc,hd[1]+7*sc]],5);LY(s,sol,head,0);
    var ear=lens([hd[0]-dir*4*sc,hd[1]-4*sc],[hd[0]-dir*14*sc,hd[1]-12*sc],4*sc);LY(s,sol,ear,0);
    [[x+dir*12*sc,0],[x+dir*7*sc,1],[x-dir*10*sc,0],[x-dir*15*sc,1]].forEach(function(q){lg(s,sol,q[0],gy-22*sc,gy-1,2.2*sc,dir*q[1],q[1]?1.1:0);});
    var nk=limb(s,sol,[[x+dir*10*sc,gy-30*sc],[hd[0]-dir*2*sc,hd[1]+6*sc]],6*sc,4.5*sc,0,0);
    var body=blob([[x+dir*16*sc,gy-36*sc],[x,gy-38*sc],[x-dir*18*sc,gy-34*sc],[x-dir*19*sc,gy-24*sc],[x+dir*14*sc,gy-20*sc]],6);LY(s,sol,body,0);clipIn(s,hatch(RP(x-30,gy-50*sc,x+30,gy-26*sc),2.2,dir*25),body);}
  dik(cx+f*10,sz,f,true);dik(cx-f*36,sz*0.85,-f,false);
  // thorn bush: twisted stems and a flat crown hatched, thorns as little ticks
  var tx=cx+f*RR(R,30,50),crown=blob([[tx-90,gy-86],[tx-40,gy-104],[tx+30,gy-108],[tx+90,gy-92],[tx+70,gy-80],[tx-70,gy-78]],6).map(function(p){return [Math.max(5,Math.min(295,p[0])),p[1]];});
  LY(s,sol,crown,2.2,f*20);s.push(scallopOutline(crown));
  [[-6,-40],[0,-12],[4,18],[8,44]].forEach(function(o){var st=curve([[tx+o[0],gy],[tx+o[0]+o[1]*0.3,gy-40],[tx+o[0]+o[1],gy-82]],6);LS(s,sol,st);LS(s,sol,st.map(function(p,i){return [p[0]+2-i*0.03,p[1]];}));var m=st[Math.floor(st.length*0.6)];LS(s,sol,[m,[m[0]-o[1]*0.4-6,m[1]-14]]);});
  savannaBG(s,R,bg,sol,gy);return s;});

S('Kakapo on the forest floor',['Owl-Faced Parrot','Moss-Green Night Walker','Heavy Bird, No Flight','Waiting in the Ferns','Whiskered Beak'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,130,160),gy=RR(R,172,178);
  var hd=[cx+f*34,gy-70];
  // big owl-like facial disc, whisker feathers, eye, heavy hooked beak
  s.push(circle(hd[0]+f*6,hd[1]-6,3.4));H(s,EP(hd[0]+f*6,hd[1]-6,1.8,1.8),0.7,0);
  var beak=blob([[hd[0]+f*12,hd[1]-2],[hd[0]+f*22,hd[1]],[hd[0]+f*24,hd[1]+10],[hd[0]+f*18,hd[1]+16],[hd[0]+f*12,hd[1]+8]],4);LY(s,sol,beak,0);s.push(quad([hd[0]+f*12,hd[1]+6],[hd[0]+f*18,hd[1]+6],[hd[0]+f*22,hd[1]+10],6));
  var face=EP(hd[0]+f*8,hd[1]+2,19,17);LY(s,sol,face,0);var wh=[];for(var k=0;k<22;k++){var a=k/22*TAU;wh.push([hd[0]+f*10,hd[1]+2],[hd[0]+f*8+19*Math.cos(a),hd[1]+2+17*Math.sin(a)]);}clipIn(s,[wh],face,[EP(hd[0]+f*6,hd[1]-6,4.4,4.4),beak]);
  var crown=EP(hd[0]-f*4,hd[1]-6,22,20);LY(s,sol,crown,0);clipIn(s,[scallopRows(hd[0]-30,hd[0]+30,hd[1]-26,hd[1]+14,8,5)],crown);
  // feet with toes, plump body with barred moss-green feathers, folded wing
  [[cx+f*12,0],[cx-f*8,1]].forEach(function(q){LY(s,sol,[[q[0]-4,gy-1],[q[0]-3,gy-12],[q[0]+3,gy-12],[q[0]+4,gy-1]],0);s.push([[q[0]-9,gy],[q[0]+11,gy],[q[0]+1,gy],[q[0]+6,gy-3]]);});
  var body=blob([[cx+f*34,gy-50],[cx+f*14,gy-78],[cx-f*22,gy-74],[cx-f*48,gy-44],[cx-f*56,gy-16],[cx-f*20,gy-8],[cx+f*28,gy-18]],6);LY(s,sol,body,0);
  var wing=blob([[cx+f*14,gy-62],[cx-f*28,gy-60],[cx-f*58,gy-20],[cx-f*30,gy-22],[cx,gy-36]],5);LY(s,sol,wing,0);
  var bars=[];for(var j=0;j<9;j++){var t=j/9;bars.push(quad(lerp([cx+f*12,gy-60],[cx-f*52,gy-24],t),[lerp([cx+f*12,gy-60],[cx-f*52,gy-24],t)[0]-f*4,lerp([cx+f*12,gy-60],[cx-f*52,gy-24],t)[1]+12],lerp([cx,gy-38],[cx-f*30,gy-22],t),5));}clipIn(s,bars,wing);clipIn(s,hatch(wing,2.2,f*-40),wing);
  clipIn(s,[scallopRows(cx-70,cx+70,gy-80,gy-6,10,7)],body,[wing]);
  // ferns and leaf litter around him
  for(var j2=0;j2<4;j2++){var fx=RR(R,8,292),d=fx<150?1:-1;LS(s,sol,fern([fx,gy],[fx+d*10,gy-30],[fx+d*RR(R,30,50),gy-RR(R,30,50)],44));}
  forestBG(s,R,bg,sol,gy);return s;});

S('Bowerbird at its bower',['Avenue of Sticks','Blue Treasures','Courtship Stage','Collector\'s Display','The Builder Waits'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,110,130),gy=RR(R,150,156);cx=f>0?cx:300-cx;
  // the bird beside the bower on its display mat, side view, holding a blue feather
  var bx=cx+f*RR(R,84,96),by=gy+RR(R,22,28),hd=[bx+f*18,by-46];
  s.push(circle(hd[0]+f*3,hd[1]-2,2.2));var bk=[[hd[0]+f*7,hd[1]-3],[hd[0]+f*18,hd[1]+1],[hd[0]+f*7,hd[1]+4]];LY(s,sol,bk,0);
  LY(s,sol,lens([hd[0]+f*16,hd[1]+1],[hd[0]+f*30,hd[1]+8],2.6),1,0);
  LY(s,sol,EP(hd[0],hd[1],9,8.5),2,30);
  [[bx-3,0],[bx+5,1]].forEach(function(q){s.push([[q[0],by-12],[q[0]+f*2,by],[q[0]+f*7,by]]);});
  var body=rot(EP(bx,by-26,20,13),bx,by-26,-f*0.5);LY(s,sol,body,0);clipIn(s,hatch(body,1.8,f*30),body);
  var wing=rot(EP(bx-f*4,by-24,15,8),bx-f*4,by-24,-f*0.45);LY(s,sol,wing,1.6,f*40);
  var tl=[[bx-f*14,by-14],[bx-f*36,by-2],[bx-f*34,by+4],[bx-f*12,by-6]];LY(s,sol,tl,1.6,f*-20);
  // blue treasures laid out on the mat: caps, feathers, berries, a peg
  for(var k=0;k<RI(R,10,13);k++){var px=cx+RR(R,-60,110)*f,py=RR(R,gy+8,190);if(Math.abs(px-bx)<26&&py<by+4)continue;var t=k%3;
    if(t===0)LY(s,sol,EP(px,py,4.5,2.2),1,0);else if(t===1){var fl=lens([px,py],[px+RR(R,10,16),py-RR(R,1,4)],2.6);LY(s,sol,fl,0);s.push([[px,py],[px+12,py-2]]);}else{LY(s,sol,EP(px,py,2.6,2.6),0);s.push(circle(px,py,1));}}
  // the bower: two walls of twigs leaning in over a narrow avenue, seen from the front
  [-1,1].forEach(function(side){var p=[],d=1;for(var i=0;i<22;i++){var x=cx+side*(10+i*1.6),top=[cx+side*RR(R,0,8),gy-RR(R,64,78)+i*1.2];var mid=[lerp([x,gy],top,0.5)[0]+side*4,lerp([x,gy],top,0.5)[1]];
      var st=quad([x,gy],mid,top,6);if(d<0)st.reverse();A(p,st);d=-d;}LS(s,sol,p);
    sol.push([[cx+side*8,gy],[cx+side*46,gy],[cx+side*12,gy-80],[cx+side*1,gy-80]]);});
  var avenue=[[cx-8,gy],[cx+8,gy],[cx+3,gy-40],[cx-3,gy-40]];LY(s,sol,avenue,0);clipIn(s,hatch(avenue,1.4,0),avenue);
  // the twig mat in front
  var mat=[[cx-60,gy],[cx+60,gy],[cx+76,gy+14],[cx-76,gy+14]];LY(s,sol,mat,0);var tw=[];for(var m=0;m<14;m++){var x0=cx+RR(R,-70,60);tw.push([[x0,gy+RR(R,2,12)],[x0+RR(R,10,20),gy+RR(R,2,12)]]);}clipIn(s,tw,mat);
  forestBG(s,R,bg,sol,gy);return s;});

S('Turaco on a branch',['Crested and Crimson','Green Bird, Red Flash','Rainforest Crown','Tail Down, Crest Up','Calling in the Canopy'],function(R){
  var s=[],sol=[],bg=[],f=sgn(R),cx=RR(R,135,165),by=RR(R,112,122);
  var hd=[cx+f*10,by-58];
  // crest of rounded tufts, white eye patch, short bill
  s.push(circle(hd[0]+f*3,hd[1]-1,2));s.push(arc(hd[0]+f*2,hd[1]+3,6,2,0,PI));
  LY(s,sol,[[hd[0]+f*7,hd[1]-2],[hd[0]+f*15,hd[1]+2],[hd[0]+f*7,hd[1]+5]],1,90);
  var head=EP(hd[0],hd[1],9,8);LY(s,sol,head,0);
  var crest=[];for(var k=0;k<6;k++){var a=-PI/2-f*(k*0.22-0.3),b=[hd[0]+Math.cos(a)*7,hd[1]+Math.sin(a)*7],t=[hd[0]-f*k*2+Math.cos(a)*18,hd[1]-14+Math.sin(a)*6-k];crest.push(lens(b,t,2.4));}
  crest.forEach(function(c){LY(s,sol,c,0);});
  var nk=limb(s,sol,[[cx+f*4,by-38],[hd[0]-f*2,hd[1]+6]],8,6,0,0);
  // wing with red primaries shown as hatched panel, long tail hanging below the branch
  var wing=blob([[cx+f*8,by-40],[cx-f*14,by-36],[cx-f*24,by-6],[cx-f*6,by-14]],5);LY(s,sol,wing,0);clipIn(s,hatch(wing,1.4,f*60),wing);
  [0,1,2].forEach(function(i){s.push(quad([cx+f*2-f*i*6,by-38+i*2],[cx-f*10-f*i*4,by-24],[cx-f*20,by-8+i],6));});
  var body=blob([[cx+f*10,by-44],[cx-f*12,by-42],[cx-f*18,by-8],[cx+f*4,by-2],[cx+f*12,by-20]],6);LY(s,sol,body,0);clipIn(s,[scallopRows(cx-30,cx+30,by-46,by,6,4)],body);
  var tl=[[cx-f*14,by-10],[cx-f*4,by-6],[cx-f*14,by+62],[cx-f*26,by+60]];LY(s,sol,tl,0);clipIn(s,hatch(tl,2,90),tl);
  [[cx+f*2,0],[cx-f*6,1]].forEach(function(q){s.push([[q[0],by-4],[q[0],by+2],[q[0]+f*5,by+3]]);});
  bough(s,sol,R,[[4,by+RR(R,2,10)],[100,by+4],[200,by+2],[296,by-RR(R,4,16)]],7,5,2.2);
  for(var j=0;j<3;j++){var lx=f>0?RR(R,200,270):RR(R,30,100);spray(s,sol,R,[lx,by],RI(R,3,4),sgn(R));}
  forestBG(s,R,bg,sol,RR(R,182,188));return s;});

S('Orchid mantis on a flower',['Petal That Hunts','Pink Ambush','Hidden in Bloom','Legs Like Petals','Waiting on the Orchid'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,92,100),K=1.45;
  function k(p){return [cx+(p[0]-cx)*K,cy+(p[1]-cy)*K];}function kk(P){return P.map(k);}
  // mantis on the lip of the bloom: triangular head, raptorial forelegs, petal lobes on the walking legs
  var hd=[cx+f*16,cy-34];
  [-1,1].forEach(function(d){s.push(kk(circle(hd[0]+d*5,hd[1]-2,2.2)));LS(s,sol,kk(curve([[hd[0]+d*3,hd[1]-6],[hd[0]+d*10,hd[1]-20],[hd[0]+d*20,hd[1]-26]],5)));});
  LY(s,sol,kk([[hd[0]-8,hd[1]-4],[hd[0]+8,hd[1]-4],[hd[0],hd[1]+8]]),0);
  [-1,1].forEach(function(d){var a=[hd[0]+d*4,hd[1]+12],b=[hd[0]+d*14,hd[1]+4],c=[hd[0]+d*10,hd[1]-6];LY(s,sol,kk(tube(curve([a,b],4),function(){return 2.2;}).P),0);LY(s,sol,kk(lens(b,c,2.2)),0.8,0);});
  LY(s,sol,kk(tube(curve([[hd[0],hd[1]+6],[cx+f*10,cy-14]],4),function(u){return 3+u;}).P),0);
  [[-1,0],[1,0],[-1,1],[1,1]].forEach(function(q){var p=[cx+f*8+q[0]*3,cy-12+q[1]*8],ft=[p[0]+q[0]*24,p[1]+10+q[1]*6];var lobe=kk(lens(lerp(p,ft,0.2),lerp(p,ft,0.6),5));LY(s,sol,lobe,0);clipIn(s,hatch(lobe,1.2,40),lobe);LY(s,sol,kk(tube(curve([p,ft],4),function(){return 1.1;}).P),0);});
  var abd=kk(blob([[cx+f*12,cy-16],[cx+f*2,cy-22],[cx-f*20,cy-8],[cx-f*24,cy+2],[cx-f*4,cy-2]],5));LY(s,sol,abd,0);var seg=[];for(var j=1;j<6;j++){var t=j/6;seg.push(k(lerp([cx+f*8,cy-22],[cx-f*16,cy-8],t)),k(lerp([cx+f*4,cy-6],[cx-f*20,cy+4],t)));}clipIn(s,[seg],abd);
  // the orchid: five petals, a frilled lip, a curved stem and two broad leaves
  var petals=[];for(var p=0;p<5;p++){var a=-PI/2+p*TAU/5+RR(R,-0.1,0.1),L=RR(R,48,56),tip=[cx+Math.cos(a)*L,cy+Math.sin(a)*L*0.85];petals.push(kk(lens([cx,cy],tip,RR(R,15,18))));}
  var lip=kk(scallop(cx,cy+18,16,12,9,0.15).slice(0,-1));LY(s,sol,lip,0);clipIn(s,hatch(lip,1.6,90),lip);
  LY(s,sol,kk(EP(cx,cy,7,6)),0);petals.forEach(function(P){LY(s,sol,P,0);var m=P[Math.floor(P.length/4)];s.push([k([cx,cy]),m]);clipIn(s,hatch(P,3,60),P,sol.slice(0,-1));});
  var st=curve([k([cx,cy+40]),[cx-f*20,cy+88],[cx-f*8,196]],6);LS(s,sol,st);LS(s,sol,st.map(function(q){return [q[0]+2.5,q[1]];}));
  [[-1,1],[1,0.8]].forEach(function(q){var b=[cx-f*8,192],t=[b[0]+q[0]*RR(R,80,100),b[1]-RR(R,26,40)*q[1]];var lf=lens(b,t,14);LY(s,sol,lf,0);s.push([b,t]);clipIn(s,hatch(lf,2.6,q[0]*30),lf);});
  behind(s,[rows(4,296,8,194,RR(R,6.5,7.5))],sol);return s;});

S('Lacewing on a leaf',['Glass Wings, Gold Eyes','Lace in the Light','Aphid Hunter at Rest','Net-Veined','Evening on the Leaf'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,90,100),ang=RR(R,-0.25,0.25);
  function Rt(P){return rot(P,cx,cy,ang);}
  // body and eyes
  var hd=Rt([[cx+f*42,cy]])[0];[0].forEach(function(){s.push(circle(hd[0],hd[1]-3,3));s.push(circle(hd[0],hd[1]+3,3));});
  Rt([[cx+f*44,cy-2],[cx+f*80,cy-30]]).length;
  [-1,1].forEach(function(d){LS(s,sol,curve(Rt([[cx+f*44,cy+d*2],[cx+f*70,cy+d*14],[cx+f*100,cy+d*24]]),6));});
  var body=Rt(blob([[cx+f*40,cy-3],[cx,cy-3],[cx-f*40,cy-1],[cx-f*40,cy+1],[cx,cy+3],[cx+f*40,cy+3]],4));LY(s,sol,body,0);
  for(var l=0;l<3;l++){var p=Rt([[cx+f*(20+l*8),cy]])[0];[-1,1].forEach(function(d){limb(s,sol,[p,[p[0]+f*6,p[1]+d*14],[p[0]-f*4,p[1]+d*24]],1,0.7,0,0);});}
  // four long wings held roof-like, each with a fine vein net
  [[-1,0],[1,0],[-1,1],[1,1]].forEach(function(q){var root=[cx+f*(24-q[1]*6),cy],tip=[cx-f*(70-q[1]*8),cy+q[0]*(30-q[1]*10)];var W=Rt(lens(root,tip,13-q[1]*3));LY(s,sol,W,0);
    var vn=[],L=24,d=1;for(var i=1;i<L;i++){var t=i/L,a=lerp(root,tip,t),o=(13-q[1]*3)*Math.sin(t*PI);var A1=[a[0],a[1]-o],B1=[a[0],a[1]+o];if(d>0)vn.push(A1,B1);else vn.push(B1,A1);d=-d;}
    clipIn(s,[Rt(vn),Rt([root,tip])],W);});
  // the leaf: midrib, side veins, serrated edge, shaded half
  var lr=Rt([[cx+f*120,cy+60]])[0],lt=Rt([[cx-f*130,cy-40]])[0];var leaf=lens(lr,lt,62);LY(s,sol,leaf,0);s.push([lr,lt]);
  for(var v=1;v<9;v++){var t=v/9,m=lerp(lr,lt,t),dx=lt[0]-lr[0],dy=lt[1]-lr[1],L2=Math.hypot(dx,dy),nx=-dy/L2,ny=dx/L2,w=62*Math.sin(t*PI)*0.9;[-1,1].forEach(function(d){var e=[m[0]+nx*w*d+dx/L2*20,m[1]+ny*w*d+dy/L2*20];clipIn(s,[quad(m,lerp(m,e,0.5),e,6)],leaf,sol.slice(0,-1));});}
  clipIn(s,hatch(leaf,2.4,RR(R,20,50)),leaf,[poly([lr,lt,[lt[0]+500,lt[1]-500]])]);
  behind(s,[rows(4,296,8,194,RR(R,6,7.5))],sol);return s;});

S('Tiger beetle on the sand',['Fastest Legs in the Dunes','Jaws Open, Running','Sun-Hot Hunter','Spotted Wing Cases','Sprint and Stop'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,96,104),ang=RR(R,-0.5,0.5)+PI/2*0;
  function Rt(P){return rot(P,cx,cy,ang);}
  // top view: sickle jaws, big eyes, pronotum, elytra with pale spots, six long legs
  var hd=[cx+56,cy];
  [-1,1].forEach(function(d){LY(s,sol,Rt(lens([hd[0]+6,cy+d*6],[hd[0]+22,cy+d*1],3)),1,0);LY(s,sol,Rt(EP(hd[0],cy+d*9,5,5)),0);LS(s,sol,curve(Rt([[hd[0]+4,cy+d*10],[hd[0]+18,cy+d*22],[hd[0]+34,cy+d*28]]),5));});
  var head=Rt(EP(hd[0],cy,10,11));LY(s,sol,head,0);
  var pro=Rt(EP(cx+36,cy,12,13));LY(s,sol,pro,0);clipIn(s,hatch(pro,1.6,60),pro);
  var ely=Rt(blob([[cx+24,cy-18],[cx-20,cy-24],[cx-56,cy-14],[cx-62,cy],[cx-56,cy+14],[cx-20,cy+24],[cx+24,cy+18]],6));
  var spots=[];[[-0,-14,5],[-0,14,5],[-30,-16,4],[-30,16,4],[-48,-8,4],[-48,8,4]].forEach(function(o){var c=Rt([[cx+o[0],cy+o[1]]])[0];var P=EP(c[0],c[1],o[2],o[2]*0.7);spots.push(P);s.push(poly(P));});
  [[2,-14],[-14,-20],[-40,-12]].forEach(function(){});
  // legs first so they tuck under the body
  [[24,1],[0,1],[-26,1]].forEach(function(q,i){[-1,1].forEach(function(d){var p=Rt([[cx+q[0],cy+d*16]])[0],kn=Rt([[cx+q[0]+(i-1)*14+10,cy+d*46]])[0],ft=Rt([[cx+q[0]+(i-1)*30,cy+d*74]])[0];limb(s,sol,[p,kn],2.2,1.6,0,0);limb(s,sol,[kn,ft],1.5,1,0,0);});});
  LY(s,sol,ely,0);s.push(Rt([[cx+24,cy],[cx-60,cy]]));clipIn(s,hatch(ely,1.8,f*30),ely,spots);
  // sand ripples, a few grains and a shadow
  var sh=Rt(EP(cx-6,cy+6,70,30));LY(s,sol,sh,0);clipIn(s,hatch(sh,2,0),sh,[ely,pro,head]);
  var gr=[];for(var k=0;k<RI(R,10,16);k++){var px=RR(R,10,290),py=RR(R,10,190);gr.push(EP(px,py,RR(R,1,2.4),RR(R,0.8,1.6)).concat([[px+1,py]]));}A(gr,[waterS(R,4,296,8,194,RR(R,5,6.5),1.4)]);behind(s,gr,sol);return s;});

S('Mantis shrimp at its burrow',['Rainbow Boxer','Club Ready','Eyes on Stalks','Doorway in the Rubble','Fastest Punch in the Sea'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),bedY=RR(R,152,158),K=1.3;
  function k(p){return [cx+(p[0]-cx)*K,bedY+(p[1]-bedY)*K];}function kk(P){return P.map(k);}
  var hd=[cx+f*40,bedY-42];
  [-1,1].forEach(function(d){var e=[hd[0]+f*10+d*3,hd[1]-14+d*3];LY(s,sol,kk(EP(e[0],e[1],4,3)),1,0);LS(s,sol,kk([[hd[0]+f*4,hd[1]-4],e]));LS(s,sol,kk(curve([[hd[0]+f*8,hd[1]-2],[hd[0]+f*30,hd[1]-30+d*6],[hd[0]+f*44,hd[1]-52+d*10]],6)));});
  LY(s,sol,kk(lens([hd[0]+f*10,hd[1]],[hd[0]+f*28,hd[1]-6],3)),1.2,0);
  [0,1].forEach(function(i){var a=[hd[0]+f*2,hd[1]+6+i*3],b=[hd[0]+f*22,hd[1]+14+i*4],c=[hd[0]+f*10,hd[1]+24+i*4];LY(s,sol,kk(tube(curve([a,b],4),function(){return 3.4;}).P),0);var club=kk(lens(b,c,4));LY(s,sol,club,1,90);});
  var sp=curve([[hd[0],hd[1]],[cx,bedY-36],[cx-f*40,bedY-26],[cx-f*58,bedY-12]],8);var tb=tube(sp,function(u){return 13-4*u;});var TP=kk(tb.P);LY(s,sol,TP,0);
  var segs=[];for(var j=1;j<9;j++){var i=Math.floor(j/9*(sp.length-1)),a=sp[Math.max(0,i-1)],b=sp[Math.min(sp.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,w=14-4*j/9;segs.push(kk([[sp[i][0]-dy/l*w,sp[i][1]+dx/l*w],[sp[i][0]+dy/l*w,sp[i][1]-dx/l*w]]));}
  clipIn(s,segs,TP);clipIn(s,hatch(TP,2.4,f*-50),TP,[kk(EP(hd[0],hd[1],10,10))]);
  var tp=sp[sp.length-1];for(var q=-2;q<=2;q++){var e=[tp[0]-f*16,tp[1]+q*7];LY(s,sol,kk(lens(tp,e,3.4)),0);}
  [0,1,2,3].forEach(function(i){var p=sp[Math.floor((0.25+i*0.13)*(sp.length-1))];s.push(kk([[p[0],p[1]+10],[p[0]-f*3,p[1]+18]]));});
  // burrow mouth ringed with rubble, shell fragments, a tuft of seagrass
  var bm=[cx-f*96,bedY+10];var hole=EP(bm[0],bm[1],28,10);LY(s,sol,hole,0);clipIn(s,hatch(hole,1.2,0),hole);
  for(var r=0;r<RI(R,10,13);r++){var a2=r/12*TAU,p2=[bm[0]+Math.cos(a2)*36,bm[1]+Math.sin(a2)*14];LY(s,sol,blob([[p2[0]-6,p2[1]],[p2[0],p2[1]-5],[p2[0]+6,p2[1]],[p2[0],p2[1]+4]],3),R()<0.5?1.4:0,45);}
  var gx=cx+f*RR(R,90,110);gx=Math.max(20,Math.min(280,gx));for(var g=0;g<6;g++)LS(s,sol,curve([[gx+g*3,bedY+4],[gx+g*3+RR(R,-6,6),bedY-30],[gx+g*4+RR(R,-10,10),bedY-RR(R,50,70)]],5));
  underwater(s,R,sol,bedY);return s;});

S('Sea pens on the seabed',['Feathers in the Current','Soft Coral Quills','Glow in the Dark Water','Grove on the Mud','Swaying Colony'],function(R){
  var s=[],sol=[],bedY=RR(R,150,160),n=RI(R,4,6);
  var xs=[];for(var i=0;i<n;i++)xs.push(20+(i+RR(R,0.2,0.8))*260/n);
  xs.sort(function(a,b){return Math.abs(b-150)-Math.abs(a-150);}).reverse();
  xs.forEach(function(x,i){var h=RR(R,70,120)*(i===0?1.15:1),lean=RR(R,-18,18),b=[x,bedY+RR(R,0,8)],top=[x+lean,b[1]-h];
    var st=curve([b,[x+lean*0.3,b[1]-h*0.3],top],8);var W=RR(R,14,20);
    var outline=tube(st.slice(Math.floor(st.length*0.25)),function(u){return W*Math.sin(Math.min(1,u*1.15)*PI*0.95+0.15);});LY(s,sol,outline.P,0);
    s.push(plume(st.slice(Math.floor(st.length*0.25)),W*0.85,2));
    var stalk=tube(st.slice(0,Math.floor(st.length*0.27)+1),function(){return 3;});LY(s,sol,stalk.P,0);clipIn(s,hatch(stalk.P,1.2,0),stalk.P);
    LY(s,sol,EP(b[0],b[1]+1,7,2.4),0);});
  // a brittle sea star and a few pebbles touching the bed
  var bx=RR(R,40,260),by=bedY+RR(R,14,24);for(var a=0;a<5;a++){var an=a*TAU/5+R(),e=[bx+Math.cos(an)*20,by+Math.sin(an)*8];LS(s,sol,curve([[bx,by],[lerp([bx,by],e,0.5)[0]+3,lerp([bx,by],e,0.5)[1]],e],5));}LY(s,sol,EP(bx,by,4,2.5),1,0);
  underwater(s,R,sol,bedY);return s;});

S('Feather stars on coral',['Arms Unfurled','Night Feeding on the Reef','Crinoids in Bloom','Coral Perch','Curled Feather Arms'],function(R){
  var s=[],sol=[],bedY=RR(R,168,176),cx=RR(R,130,170);
  // feather stars perched on the coral head, arms curling, each arm a feathery plume
  var perches=[[cx+RR(R,-50,-30),bedY-RR(R,78,90)],[cx+RR(R,20,50),bedY-RR(R,92,104)],[cx+RR(R,-10,10),bedY-RR(R,52,60)]];
  perches.forEach(function(c,j){var n=RI(R,7,9),sc=j===2?0.7:1;for(var k=0;k<n;k++){var a=-PI*0.05-k*(PI*1.1)/(n-1)+RR(R,-0.1,0.1),L=RR(R,32,44)*sc,curl=sgn(R)*RR(R,0.6,1.2),
      pts=[c,[c[0]+Math.cos(a)*L*0.5,c[1]+Math.sin(a)*L*0.5],[c[0]+Math.cos(a+curl*0.4)*L*0.9,c[1]+Math.sin(a+curl*0.4)*L*0.9],[c[0]+Math.cos(a+curl)*L*0.8,c[1]+Math.sin(a+curl)*L*0.8]];
      LS(s,sol,plume(pts,3.2*sc,2));}
    LY(s,sol,EP(c[0],c[1],5*sc,4*sc),1,0);});
  // the coral head: lumpy boulder with brain-coral grooves, a fan coral behind
  var head=blob([[cx-100,bedY],[cx-90,bedY-50],[cx-40,bedY-70],[cx+10,bedY-60],[cx+60,bedY-86],[cx+100,bedY-50],[cx+110,bedY]],6);LY(s,sol,head,0);
  var gv=[];for(var y=bedY-84;y<bedY;y+=5.5)gv.push(wave(cx-120,cx+120,y,1.2,RR(R,22,30),R()*6));clipIn(s,gv,head);
  var fx=cx+sgn(R)*RR(R,110,130),fan=[];fx=Math.max(30,Math.min(270,fx));for(var b=0;b<9;b++){var an=-PI/2+(b-4)*0.18;fan.push(curve([[fx,bedY],[fx+Math.cos(an)*30,bedY-40],[fx+Math.cos(an)*55,bedY-80+Math.abs(b-4)*6]],5));}
  fan.forEach(function(st){LS(s,sol,st);});var mesh=[];for(var m=1;m<6;m++){var arcP=arc(fx,bedY,m*13,m*15,-PI*0.85,-PI*0.15);mesh.push(arcP);}A(mesh,[]);behind(s,mesh,sol);
  underwater(s,R,sol,bedY);return s;});

S('Giant tube worms at a vent',['Red Plumes in the Dark','Life at the Smoker','Deep Sea Chimney','Warm Water, No Sun','Colony at the Vent'],function(R){
  var s=[],sol=[],bg=[],bedY=RR(R,172,180),vx=RR(R,170,230);vx=sgn(R)>0?vx:300-vx;
  // a cluster of white tubes with plumes, crowded at the chimney foot
  var n=RI(R,9,12),tubes=[];for(var i=0;i<n;i++){var x=vx+(i-n/2)*RR(R,9,12)+RR(R,-3,3),h=RR(R,40,80),lean=RR(R,-10,10);tubes.push([x,h,lean]);}
  tubes.sort(function(a,b){return a[1]-b[1];});
  tubes.forEach(function(t){var b=[t[0],bedY],top=[t[0]+t[2],bedY-t[1]];var tb=tube(curve([b,[t[0]+t[2]*0.4,bedY-t[1]*0.5],top],6),function(){return 3.4;});
    var pl=lens(top,[top[0]+t[2]*0.4,top[1]-RR(R,14,20)],6);LY(s,sol,pl,1.1,90);LY(s,sol,tb.P,0);var rings=[];for(var y=bedY-6;y>top[1]+4;y-=RR(R,5,8))rings.push([[t[0]-6,y],[t[0]+8,y]]);clipIn(s,rings,tb.P);});
  // the black smoker: knobbly chimney, smoke billowing as a column of scallops
  var cw=RR(R,16,20),top=bedY-RR(R,110,130),ch=blob([[vx-cw*1.6,bedY],[vx-cw,bedY-40],[vx-cw*0.7,top+20],[vx-cw*0.4,top],[vx+cw*0.5,top],[vx+cw*0.8,top+30],[vx+cw*1.2,bedY-30],[vx+cw*1.8,bedY]],5);
  LY(s,sol,ch,2,RR(R,60,80));
  var sm=[];var y0=top,x0=vx;while(y0>12){var r=RR(R,8,14)+(top-y0)*0.08;sm.push(scallop(x0,y0-r*0.6,r,r*0.7,7,0.2));x0+=RR(R,-6,6);y0-=r*1.1;}
  sm.forEach(function(P){var Q=P.slice(0,-1);LY(s,sol,Q,0);clipIn(s,[spiral(Q.reduce(function(a,p){return a+p[0];},0)/Q.length,Q.reduce(function(a,p){return a+p[1];},0)/Q.length,1,r*0.6,3,R()*6)],Q);});
  // crabs and mussels at the base, rocky floor, dark water
  var mx=vx-sgn(R)*RR(R,60,90);mx=Math.max(30,Math.min(270,mx));for(var k=0;k<RI(R,6,9);k++){var px=mx+RR(R,-30,30),py=bedY-RR(R,0,8);LY(s,sol,rot(EP(px,py,6,3),px,py,R()-0.5),1,30);}
  var cb=[mx+RR(R,-10,10),bedY-14];LY(s,sol,EP(cb[0],cb[1],9,6),1.4,0);[-1,1].forEach(function(d){for(var l=0;l<3;l++)LS(s,sol,[[cb[0]+d*6,cb[1]+2],[cb[0]+d*14,cb[1]-2+l*3],[cb[0]+d*18,cb[1]+8+l*2]]);});
  bg.push([[4,bedY],[296,bedY]]);H(bg,[[4,bedY],[296,bedY],[296,196],[4,196]],3,RR(R,20,40));A(bg,[rows(4,296,8,bedY-4,RR(R,5.5,6.5))]);behind(s,bg,sol);return s;});

S('Welwitschia in the desert',['Two Leaves, A Thousand Years','Tattered Ribbons','Fog-Drinker','Desert Survivor','Cones at the Crown'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,135,165),gy=RR(R,128,136);
  // the woody crown with cones on stalks
  for(var c=0;c<RI(R,5,7);c++){var a=-PI/2+(c-3)*0.3,b=[cx+Math.cos(a)*10,gy-14+Math.sin(a)*4],t=[b[0]+Math.cos(a)*14,b[1]+Math.sin(a)*14];LS(s,sol,[b,t]);var cn=lens(t,[t[0]+Math.cos(a)*7,t[1]+Math.sin(a)*7],2.6);LY(s,sol,cn,0.9,90);}
  var crown=blob([[cx-30,gy],[cx-22,gy-16],[cx,gy-20],[cx+22,gy-16],[cx+30,gy]],5);LY(s,sol,crown,0);clipIn(s,[rows(cx-30,cx+30,gy-18,gy,2.4)],crown);
  // two great strap leaves split into curling ribbons spreading over the sand
  [-1,1].forEach(function(d){var nR=RI(R,4,6);for(var r=0;r<nR;r++){var w=RR(R,7,11),L=RR(R,90,130),off=(r-nR/2)*RR(R,8,12),
      pts=[[cx+d*20,gy-4+off*0.2],[cx+d*50,gy+6+off*0.6],[cx+d*L*0.8,gy+20+off+RR(R,-10,10)],[cx+d*L,gy+30+off*1.2+RR(R,-14,14)]];pts=pts.map(function(p){return [Math.max(6,Math.min(294,p[0])),Math.min(192,p[1])];});
      var rb=tube(curve(pts,8),function(u){return w*(1-u*0.5);});LY(s,sol,rb.P,0);var c=curve(pts,8),gr=[];for(var k=-2;k<=2;k++)gr.push(c.map(function(p,i){return [p[0],p[1]+k*w*0.2*(1-i/c.length*0.5)];}));clipIn(s,[serp(gr)],rb.P);}});
  // stones and a distant dune line, hot sky
  for(var k2=0;k2<5;k2++){var sx=RR(R,10,290),sy=RR(R,gy+40,190);LY(s,sol,EP(sx,sy,RR(R,3,6),RR(R,2,3)),1.2,30);}
  dunesBG(s,R,bg,sol,gy-RR(R,4,10));return s;});

S('Rafflesia on the forest floor',['Biggest Bloom','Five Spotted Petals','Corpse Flower','Bloom Without Leaves','Vine-Born Giant'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,135,165),cy=RR(R,122,130),rx=RR(R,100,110),ry=rx*0.4;
  // the central cup: rim ring, spiked disc inside, seen from a low angle
  var sp=[];for(var k=0;k<12;k++){var a=PI+k/11*PI,p=[cx+Math.cos(a)*16,cy-16+Math.sin(a)*5];sp.push([p[0],p[1]],[p[0],p[1]-6],[p[0],p[1]]);}s.push(sp);
  LY(s,sol,EP(cx,cy-16,24,8),0);var rim=EP(cx,cy-16,34,12);LY(s,sol,rim,0);clipIn(s,[spiral(cx,cy-16,25,33,2,0).map(function(p){return [p[0],cy-16+(p[1]-cy+16)*0.36];})],rim,[EP(cx,cy-16,24,8)]);
  var cup=[[cx-34,cy-16],[cx-32,cy+2],[cx+32,cy+2],[cx+34,cy-16]];LY(s,sol,cup,0);clipIn(s,hatch(cup,2.2,90),cup);
  // five broad round-tipped petals spread flat, each with pale warts
  var ph=-PI/2+RR(R,-0.2,0.2);for(var p=0;p<5;p++){var a=ph+p*TAU/5,c=[cx+Math.cos(a)*rx*0.6,cy+Math.sin(a)*ry*0.6+4],P=EP(c[0],c[1],rx*0.36,ry*0.62);
    LY(s,sol,P,0);var w=[];for(var q=0;q<4;q++){var t=q/5*TAU+R(),x=c[0]+Math.cos(t)*rx*0.2,y=c[1]+Math.sin(t)*ry*0.32;w.push(EP(x,y,3.4,2));}clipIn(s,w,P);s.push(arc(c[0],c[1],rx*0.3,ry*0.5,a+PI*0.6,a+PI*1.4));}
  // the host vine snaking across the floor, a closed bud like a cabbage, leaf litter
  var vine=curve([[4,cy+56],[60,cy+46],[120,cy+64],[200,cy+50],[296,cy+60]],8);var vt=tube(vine,function(){return 3.4;});LY(s,sol,vt.P,2,0);
  var bx=cx+sgn(R)*RR(R,110,124);bx=Math.max(24,Math.min(276,bx));var bud=EP(bx,cy+40,14,12);LY(s,sol,bud,0);s.push(arc(bx,cy+40,10,12,PI*0.6,PI*1.4));s.push(arc(bx,cy+40,10,12,-PI*0.4,PI*0.4));
  for(var l=0;l<RI(R,5,7);l++){var lx=RR(R,10,290),ly=RR(R,cy+70,192);LY(s,sol,lens([lx,ly],[lx+RR(R,10,16),ly+RR(R,-4,4)],3.2),0);}
  forestBG(s,R,bg,sol,cy+RR(R,4,10));return s;});


// ---- batch 27 chunk B: plants, weather, places, vehicles ----
S('Quiver trees at dusk',['Aloe Forest, Last Light','Branches Like Candelabra','Desert Sentinels','Golden Bark, Grey Sky','Namib Evening'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,164,170),n=RI(R,2,3);
  function qtree(x,b,sz){var top=b-sz*56;
    // forked branches drawn as paired lines, each tip crowned with a rosette of spiky leaves
    var lv=[[x,top]];for(var d=0;d<3;d++){var nl=[];lv.forEach(function(p){[-1,1].forEach(function(sd){var q=[p[0]+sd*sz*RR(R,8,12)/(d*0.5+1),p[1]-sz*RR(R,9,12)/(d*0.4+1)];nl.push(q);
        var w=sz*(2.6-d*0.6);LS(s,sol,[[p[0]-w,p[1]],[q[0]-w*0.7,q[1]]]);LS(s,sol,[[p[0]+w,p[1]],[q[0]+w*0.7,q[1]]]);});});lv=nl;}
    lv.forEach(function(p){var ros=[];for(var k=0;k<11;k++){var a=-PI+0.1+k*(PI-0.2)/10,e=[p[0]+Math.cos(a)*sz*8,p[1]+Math.sin(a)*sz*7];ros.push(p,e);}ros.push(p);LS(s,sol,ros);});
    var tr=[[x-sz*9,b],[x-sz*5,top+10],[x-sz*3,top],[x+sz*3,top],[x+sz*5,top+10],[x+sz*10,b]];LY(s,sol,tr,0);var sc=[];for(var y=top+6;y<b;y+=RR(R,5,7)){sc.push(arc(x,y,sz*6,2.5,0.2,PI-0.2));}clipIn(s,sc,tr);clipIn(s,hatch(tr,2,80),tr,[RP(x-sz*20,0,x,200)]);}
  var xs=[];for(var i=0;i<n;i++)xs.push(40+(i+RR(R,0.2,0.8))*220/n);
  xs.forEach(function(x,i){qtree(x,gy+RR(R,0,10),i===0?RR(R,1.5,1.7):RR(R,1,1.3));});
  // boulders at the feet, setting sun on the horizon, ridges behind
  for(var r=0;r<RI(R,4,6);r++){var rx=RR(R,10,290),rr=RR(R,6,12);LY(s,sol,blob([[rx-rr,gy+4],[rx-rr*0.6,gy-rr*0.8],[rx+rr*0.5,gy-rr],[rx+rr,gy+4]],4),2,50);}
  var hy=gy-RR(R,24,30);gnd(bg,R,gy);var hp=hills(bg,R,gy-2,RR(R,22,30),4);sunH(bg,RR(R,40,260),Math.min(hy,gy-26),RR(R,10,14));return fin(s,R,bg,sol,gy-3);});

S('Cycad in a courtyard',['Living Fossil','Fronds Like Feathers','Older Than Flowers','Cone at the Heart','Shade in the Quad'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,135,165),gy=RR(R,166,172);
  // a stout scaly trunk in a stone urn, crowned by stiff pinnate fronds and a central cone
  var top=gy-RR(R,64,72),urnT=gy-30;
  var cone=lens([cx,top+2],[cx,top-22],8);LY(s,sol,cone,0);clipIn(s,[scallopRows(cx-10,cx+10,top-22,top+2,4,3)],cone);
  var nf=RI(R,9,12);for(var k=0;k<nf;k++){var a=-PI+0.15+k*(PI-0.3)/(nf-1)+RR(R,-0.05,0.05),L=RR(R,70,96),sag=Math.abs(Math.cos(a))*RR(R,16,30),
      pts=[[cx,top],[cx+Math.cos(a)*L*0.5,top+Math.sin(a)*L*0.5-4],[cx+Math.cos(a)*L,top+Math.sin(a)*L*0.75+sag]];pts=pts.map(function(p){return [Math.max(6,Math.min(294,p[0])),Math.max(6,p[1])];});
    LS(s,sol,plume(pts,RR(R,11,13),2));}
  var tr=[[cx-14,urnT],[cx-12,top+4],[cx+12,top+4],[cx+14,urnT]];LY(s,sol,tr,0);clipIn(s,[scallopRows(cx-16,cx+16,top+4,urnT,6,4)],tr);
  var urn=[[cx-30,urnT],[cx+30,urnT],[cx+24,gy-8],[cx+14,gy-6],[cx+16,gy],[cx-16,gy],[cx-14,gy-6],[cx-24,gy-8]];LY(s,sol,urn,0);s.push([[cx-28,urnT+5],[cx+28,urnT+5]]);clipIn(s,hatch(urn,2,90),urn,[RP(cx-40,0,cx+5,200)]);
  // arcaded courtyard walls behind, flagstones in front
  var w=[],arches=[];var ay=gy-6,ah=RR(R,60,70);for(var x=4;x<296;x+=RR(R,46,54)){var A_=archP(x+24,ay,15,ah-30);arches.push(A_.concat([[x+9,ay]]));}
  arches.forEach(function(P){w.push(P);});var holes=arches.map(function(P){return P.slice(0,-1);});
  HX(w,[RP(4,ay-ah-14,296,ay)].concat(holes),RR(R,4.6,5.6),0);w.push([[4,ay-ah-14],[296,ay-ah-14]]);w.push([[4,ay-ah-18],[296,ay-ah-18]]);
  holes.forEach(function(P){var c=P.reduce(function(a,p){return [a[0]+p[0]/P.length,a[1]+p[1]/P.length];},[0,0]);A(w,hatch(P,2.2,90));});
  behind(s,w,sol);cobbles(s,R,gy,sol);return sky(s,R,ay-ah-19,sol);});

S('Mammatus clouds over a farm',['Pouches in the Sky','After the Storm','Heavy Underside','Strange Light on the Barn','Sky Like Bubble Wrap'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,160,166),f=sgn(R);
  // a barn, silo and trees small under a vast sky of hanging pouches
  var bx=f>0?RR(R,50,90):RR(R,210,250),bw=RR(R,30,36),bh=RR(R,18,22);
  var roof=[[bx-bw*0.6,gy-bh],[bx,gy-bh-16],[bx+bw*0.6,gy-bh]];LY(s,sol,roof,1.6,0);var barn=RP(bx-bw*0.5,gy-bh,bx+bw*0.5,gy);LY(s,sol,barn,0);clipIn(s,hatch(barn,2,90),barn,[RP(bx-6,gy-12,bx+6,gy)]);s.push(rect(bx-6,gy-12,bx+6,gy));s.push([[bx-6,gy-12],[bx+6,gy],[bx-6,gy],[bx+6,gy-12]]);
  var sx=bx+bw*0.8;LY(s,sol,[[sx-6,gy],[sx-6,gy-38]].concat(arc(sx,gy-38,6,6,PI,TAU)).concat([[sx+6,gy]]),0);s.push(zz(sx-6,sx+6,gy-36,gy,2.4));
  for(var t=0;t<RI(R,4,6);t++){var tx=bx+(f>0?1:-1)*RR(R,40,140);if(tx<8||tx>292)continue;treeR(s,R,tx,gy,RR(R,5,7),1.8);}
  s.push(comb(4,296,gy,4,6));
  // the mammatus: rows of rounded pouches hanging from the cloud base, each shaded on its underside
  var base=RR(R,30,40),pouches=[];for(var r=0;r<3;r++){var y=base+r*RR(R,20,24),w=RR(R,42,50)-r*4,off=(r%2)*w/2+RR(R,-4,4);for(var x=4-off;x<300;x+=w){pouches.push([[x+w/2,y],w/2,RR(R,11,15)-r]);}}
  pouches.reverse().forEach(function(q){var c=q[0],P=arc(c[0],c[1],q[1],q[2],0,PI).map(function(p){return [Math.max(4,Math.min(296,p[0])),p[1]];});var Q=P.concat([[c[0]-q[1],c[1]-q[2]],[c[0]+q[1],c[1]-q[2]]]);
    var sh=[];for(var m=1;m<4;m++)sh.push(arc(c[0]+q[1]*0.05*m,c[1]-m*1.2,q[1]*(1-m*0.12),q[2]*(1-m*0.18),0.15+m*0.12,PI*0.75));var zzz=serp(sh);LS(s,sol,P.concat([P[P.length-1]]));LS(s,sol,zzz);sol.push(Q);});
  var top=[[4,4],[296,4],[296,base],[4,base]];behind(s,[rows(4,296,6,base,3)],sol);sol.push(top);
  gnd(bg,R,gy);hills(bg,R,gy-2,RR(R,10,16),4);behind(s,bg,sol);
  var sk=[];var y2=gy-20;while(y2>base+44){sk.push(y2);y2-=RR(R,7,9);}behind(s,[serp(sk.map(function(y){return [[4,y],[296,y]];}))],sol);return s;});

S('Ice cave entrance',['Blue Mouth of the Glacier','Into the Cold','Scalloped Ceiling','Meltwater Floor','Light Through Ice'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,170),gy=RR(R,160,168),f=sgn(R);
  // a small figure for scale at the threshold, rope and ice axe
  var px=cx+f*RR(R,20,40),py=gy+RR(R,6,10);LY(s,sol,EP(px,py-26,3,3),0);LY(s,sol,[[px-4,py-22],[px+4,py-22],[px+5,py-10],[px-5,py-10]],1.2,90);lg(s,sol,px-2,py-10,py,2,0,0);lg(s,sol,px+2,py-10,py,2,f*1,0);
  s.push([[px+f*5,py-20],[px+f*10,py-8],[px+f*12,py-8]]);
  // the arched opening, dark inside with scalloped ice, icicles along the lip
  var w=RR(R,80,96),h=RR(R,82,96),mouth=[[cx-w,gy]].concat(cubic([cx-w,gy],[cx-w*0.95,gy-h*1.1],[cx+w*0.95,gy-h*1.1],[cx+w,gy],40)).concat([[cx+w,gy]]);
  var inner=[[cx-w*0.55,gy]].concat(cubic([cx-w*0.55,gy],[cx-w*0.5,gy-h*0.65],[cx+w*0.5,gy-h*0.65],[cx+w*0.55,gy],30));
  var ic=[];for(var x=cx-w*0.85;x<cx+w*0.85;x+=RR(R,6,10)){var yy=gy-h*0.75*Math.sqrt(Math.max(0,1-Math.pow((x-cx)/(w*0.95),2)))-h*0.05;ic.push([x-2,yy],[x,yy+RR(R,8,18)],[x+2,yy]);}
  s.push(ic);
  LY(s,sol,inner,0);clipIn(s,hatch(inner,1.6,0),inner);
  var ring=[mouth,inner];var sc=[];for(var k=0;k<5;k++){var t=0.62+k*0.08;sc.push(cubic([cx-w*t,gy],[cx-w*t*0.95,gy-h*t*1.05],[cx+w*t*0.95,gy-h*t*1.05],[cx+w*t,gy],30));}
  LY(s,sol,mouth,0);clipIn(s,sc.map(function(c){return scallopOutline(c);}),mouth,[inner]);
  // the glacier above with crevasses, the snowfield in front with a meltwater stream
  var gl=[[4,gy-h*0.6],[cx-w,gy-h*0.9],[cx-w*0.3,gy-h*1.2],[cx+w*0.4,gy-h*1.15],[cx+w,gy-h*0.95],[296,gy-h*0.7],[296,gy],[4,gy]];
  var cr=[];for(var c=0;c<RI(R,7,10);c++){var x0=RR(R,10,290),y0=RR(R,gy-h*1.1,gy-h*0.4);cr.push([[x0,y0],[x0+RR(R,-4,4),y0+RR(R,8,16)],[x0+RR(R,-3,3),y0+RR(R,16,24)]]);}
  bg.push(poly(gl.slice(0,6).concat([[296,gy],[4,gy]])).slice(0,6));A(bg,cr);HX(bg,[gl],RR(R,4,5),RR(R,15,30)*sgn(R));
  var st=[];for(var y=gy+4;y<196;y+=4){var xx=cx+Math.sin(y/8)*6;st.push([xx-6-(y-gy)*0.5,y],[xx+6+(y-gy)*0.5,y]);}bg.push(st);
  snowBG(s,R,bg,sol,gy);return s;});

S('Rime ice on a fence',['Frozen Fog Feathers','Wind-Side White','Morning of Hoar','Posts in Crystal','Still and Bitter'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,150,158),f=sgn(R);
  // a post-and-rail fence receding, every post and rail growing feathery rime on its windward side
  var n=RI(R,5,6),vx=f>0?RR(R,240,280):RR(R,20,60),posts=[];
  for(var i=0;i<n;i++){var t=Math.pow(i/(n-1),1.3),x=lerp([f>0?30:270,0],[vx,0],t)[0],sc=1-t*0.7,b=gy+30*(1-t);posts.push([x,b,sc]);}
  posts.forEach(function(p,i){var x=p[0],b=p[1],sc=p[2],h=70*sc,w=5*sc;var P=RP(x-w,b-h,x+w,b);LY(s,sol,P,0);clipIn(s,hatch(P,1.6,90),P);
    var rime=[];for(var y=b-h;y<b-4;y+=3*sc+1)rime.push([x-f*w,y],[x-f*(w+RR(R,4,9)*sc),y-RR(R,2,4)*sc],[x-f*w,y+1]);s.push(rime);
    if(i<n-1){var q=posts[i+1];[0.3,0.65].forEach(function(r){var a=[x,b-h*r],c=[q[0],q[1]-q[2]*70*r],rl=[[a[0],a[1]-3*sc],[c[0],c[1]-3*q[2]],[c[0],c[1]+3*q[2]],[a[0],a[1]+3*sc]];LY(s,sol,rl,0);
      var fr=[],L=Math.hypot(c[0]-a[0],c[1]-a[1]);for(var k=0;k<L;k+=3){var m=lerp(a,c,k/L),ss=lerp([sc,0],[q[2],0],k/L)[0];fr.push([m[0],m[1]-3*ss],[m[0]+RR(R,-2,2),m[1]-3*ss-RR(R,4,8)*ss],[m[0]+1,m[1]-3*ss]);}s.push(fr);});}});
  // a frosted hawthorn bush and seed heads
  var hx=f>0?RR(R,90,130):RR(R,170,210);var br=[];for(var b2=0;b2<9;b2++){var a=-PI/2+(b2-4)*0.28,L=RR(R,30,50),e=[hx+Math.cos(a)*L,gy-4+Math.sin(a)*L];br.push(curve([[hx,gy],[lerp([hx,gy],e,0.5)[0]+RR(R,-6,6),lerp([hx,gy],e,0.5)[1]],e],5));}
  br.forEach(function(st){LS(s,sol,st);var fr=[];for(var k=2;k<st.length;k+=2)fr.push(st[k],[st[k][0]-f*RR(R,3,6),st[k][1]-RR(R,1,3)],st[k]);LS(s,sol,fr);});
  for(var g=0;g<RI(R,6,9);g++){var gx=RR(R,10,290);LS(s,sol,[[gx,gy+RR(R,10,36)],[gx+RR(R,-3,3),gy-RR(R,6,16)]]);}
  // white field, fog bank hiding the hills, low sun disc
  bg.push([[4,gy],[296,gy]]);var fl=[],d=1;for(var y=gy+6;y<195;y+=RR(R,7,10)){if(d>0)fl.push([4,y],[296,y]);else fl.push([296,y],[4,y]);d=-d;}bg.push([[4,gy]].concat(fl));
  var sx=RR(R,60,240),sy=gy-RR(R,50,70);bg.push(circle(sx,sy,10));behind(s,bg,sol);return sky2(s,R,gy-1,sol.concat([EP(sx,sy,11,11)]));});

S('Tulou roundhouse',['Earth Fortress Village','Ring of Rooms','Tiled Circle','Clan Under One Roof','Rice Fields Around the Ring'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,160,166),rx=RR(R,90,100),ry=rx*0.24,h=RR(R,52,60);
  // one gate, rows of small windows high up, the rammed-earth drum, the deep tiled roof ring
  var gate=archP(cx,gy+ry*0.95,9,12);LY(s,sol,gate,0);clipIn(s,hatch(gate,1.4,90),gate);
  for(var row=0;row<2;row++)for(var a=0.3;a<PI-0.25;a+=RR(R,0.24,0.3)){var x=cx-Math.cos(a)*rx*0.9,y=gy+Math.sin(a)*ry-h*0.45-row*13;var W=RP(x-2,y-4,x+2,y+4);LY(s,sol,W,0);s.push([[x,y-4],[x,y+4]]);}
  var roofLow=gy-h,roofTop=roofLow-RR(R,14,18),rO=rx+RR(R,10,12),rI=rx*0.68,eRy=ry*1.15,iRy=ry*0.68;
  var roof=[[cx-rO,roofLow]].concat(arc(cx,roofLow,rO,eRy,PI,0).slice(1)).concat([[cx+rI,roofTop]]).concat(arc(cx,roofTop,rI,iRy,0,-PI).slice(1));
  LY(s,sol,roof,0);var tl=[];for(var k=0;k<=44;k++){var a2=PI-k/44*PI;tl.push([cx+Math.cos(a2)*rI,roofTop+Math.sin(a2)*iRy],[cx+Math.cos(a2)*rO,roofLow+Math.sin(a2)*eRy],[cx+Math.cos(a2)*rI,roofTop+Math.sin(a2)*iRy]);}clipIn(s,[tl],roof);
  var far=[];for(var k2=0;k2<=30;k2++){var a3=PI+k2/30*PI;far.push([cx+Math.cos(a3)*rI,roofTop+Math.sin(a3)*iRy],[cx+Math.cos(a3)*rI*0.86,roofTop+6+Math.sin(a3)*iRy*0.8],[cx+Math.cos(a3)*rI,roofTop+Math.sin(a3)*iRy]);}clipIn(s,[far],RP(0,0,300,200),sol.slice(0,-1).concat([]));
  var court=arc(cx,roofTop+6,rI*0.86,iRy*0.8,PI,TAU);s.push(court);var cin=court.concat(arc(cx,roofTop,rI,iRy,0,-PI).reverse());
  var drum=[[cx-rx,gy-h]].concat(arc(cx,gy,rx,ry,PI,0).slice(0)).concat([[cx+rx,gy-h]]);
  LY(s,sol,drum,0);var ew=[];for(var y2=gy-h+8;y2<gy+ry;y2+=RR(R,6,8))ew.push(arc(cx,y2,rx,ry,0.1,PI-0.1));clipIn(s,ew,drum);clipIn(s,hatch(drum,2.2,80),drum,[RP(cx-rx*0.55,0,cx+300,300)]);
  // terraced rice fields in front, banana palms, hills behind
  var fl=[];for(var t=0;t<4;t++){var y=gy+ry+6+t*RR(R,6,8);fl.push(wave(4,296,y,1.6,RR(R,60,90),R()*6));}
  bg.push(serp(fl));for(var p=0;p<2;p++){var px=p?RR(R,cx+rx+16,290):RR(R,10,cx-rx-16);if(px<8||px>292)continue;bg.push([[px,gy+4],[px,gy-34]]);for(var l=0;l<5;l++){var a4=-PI/2+(l-2)*0.6;bg.push(lens([px,gy-34],[px+Math.cos(a4)*22,gy-34+Math.sin(a4)*14+8],4));}}
  gnd(bg,R,gy+ry);hills(bg,R,gy-h*0.5,RR(R,30,44),5);return fin(s,R,bg,sol,gy-h*0.5-3);});

S('Sod house on the prairie',['Walls Cut from Turf','Homestead of Earth','Grass on the Roof','One Window, One Door','Wind Across the Plain'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,170),gy=RR(R,148,156),w=RR(R,56,66),wh=RR(R,30,34),f=sgn(R);
  // a wagon wheel leaning on the wall, a plough, a stovepipe from the roof
  var ww=[cx+f*(w+12),gy-14];spokeW(s,sol,ww[0],ww[1],14,10);
  var door=RP(cx-f*18-7,gy-24,cx-f*18+7,gy);LY(s,sol,door,0);s.push(zz(door[0][0]+2,door[1][0]-2,gy-22,gy,3));
  var wn=RP(cx+f*18-8,gy-22,cx+f*18+8,gy-10);LY(s,sol,wn,0);s.push([[wn[0][0],gy-16],[wn[1][0],gy-16]]);s.push([[cx+f*18,gy-22],[cx+f*18,gy-10]]);
  // walls of stacked sod bricks with grass fringes, a low roof of turf with grass growing
  var wall=RP(cx-w,gy-wh,cx+w,gy);
  var pipe=RP(cx+f*30-2,gy-wh-24,cx+f*30+2,gy-wh-4);LY(s,sol,pipe,0);LY(s,sol,RP(cx+f*30-4,gy-wh-27,cx+f*30+4,gy-wh-24),0);
  var roof=[[cx-w-6,gy-wh+2],[cx-w+4,gy-wh-12],[cx+w-4,gy-wh-12],[cx+w+6,gy-wh+2]];LY(s,sol,roof,0);clipIn(s,[rows(cx-w-6,cx+w+6,gy-wh-10,gy-wh,3.4)],roof);
  LS(s,sol,tufts(cx-w+2,cx+w-2,gy-wh-12,5,R));
  LY(s,sol,wall,0);var br=[],row=0;for(var y=gy-wh;y<gy;y+=6,row++){br.push([[cx-w,y],[cx+w,y]]);for(var x=cx-w+(row%2)*7;x<cx+w;x+=14)br.push([[x,y],[x,y+6]]);br.push(grass(cx-w,cx+w,y+6,1.6,3,R));}
  clipIn(s,br,wall,[door,wn]);
  // a plough left in the yard and the endless grass
  var px=cx-f*RR(R,90,110);px=Math.max(20,Math.min(280,px));LS(s,sol,[[px-16,gy+18],[px+10,gy+8],[px+22,gy-6]]);LS(s,sol,[[px+10,gy+8],[px+26,gy+2]]);LY(s,sol,[[px-18,gy+18],[px-8,gy+14],[px-4,gy+20],[px-16,gy+22]],1.2,0);
  var hs=[cx+f*RR(R,96,116),gy+2];hs[0]=Math.max(30,Math.min(270,hs[0]));var hy=[[hs[0]-22,hs[1]]].concat(cubic([hs[0]-22,hs[1]],[hs[0]-20,hs[1]-40],[hs[0]+20,hs[1]-40],[hs[0]+22,hs[1]],20));LY(s,sol,hy,0);clipIn(s,hatch(hy,2.2,f*60),hy);clipIn(s,[scallopOutline(hy.slice(1))],RP(0,0,300,200));
  bg.push(comb(4,296,gy-2,10,12));bg.push([[4,gy-8],[296,gy-8]]);plain2(s,R,bg,sol,gy,RR(R,14,22));return s;});

S('Belvedere on a hilltop',['Columns and a Dome','View Over the Valley','Garden Folly in the Wind','Little Temple Above','Seat with a Prospect'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,170),gy=RR(R,128,136),nc=RI(R,5,6),r=RR(R,30,36);
  // round open pavilion: steps, columns, entablature, a ribbed dome with a finial
  var st=[];for(var k=0;k<3;k++){var P=RP(cx-r-12-k*6,gy+k*5,cx+r+12+k*6,gy+5+k*5);st.push(P);}st.reverse().forEach(function(P){LY(s,sol,P,0);});
  var cols=[];for(var c=0;c<nc;c++){var x=cx-r+c*(2*r)/(nc-1);var P=RP(x-2.6,gy-44,x+2.6,gy);cols.push(P);LY(s,sol,RP(x-4,gy-47,x+4,gy-44),0);LY(s,sol,RP(x-4,gy-3,x+4,gy),0);LY(s,sol,P,0);s.push([[x+1,gy-44],[x+1,gy-3]]);}
  var ent=RP(cx-r-6,gy-56,cx+r+6,gy-47);LY(s,sol,ent,0);s.push([[cx-r-6,gy-52],[cx+r+6,gy-52]]);
  var dome=[[cx-r-4,gy-56]].concat(arc(cx,gy-56,r+4,r*0.8,PI,TAU).slice(1));LY(s,sol,dome,0);
  var rib=[];for(var k2=1;k2<8;k2++){var a=PI+k2*PI/8;rib.push(quad([cx+Math.cos(a)*(r+4),gy-56],[cx+Math.cos(a)*(r+4)*0.7,gy-56-r*0.7],[cx,gy-56-r*0.8],8));}clipIn(s,rib,dome);clipIn(s,hatch(dome,2,60),dome,[RP(0,0,cx,300)]);
  s.push([[cx,gy-56-r*0.8],[cx,gy-56-r*0.8-10]]);LY(s,sol,EP(cx,gy-56-r*0.8-12,3,3),0);
  var inside=RP(cx-r,gy-47,cx+r,gy);clipIn(s,hatch(inside,2.4,90),inside,cols);sol.push(inside);
  // a path winding up the hill, cypresses, the valley far below with fields
  var path=curve([[cx+r*0.5,gy+15],[cx+30,gy+32],[cx+10,gy+50],[cx+30,196]],8);var pt=tube(path,function(u){return 3+u*7;});LY(s,sol,pt.P,0);
  [cx-r-30,cx+r+28].forEach(function(x,i){if(R()<0.85)cypress(s,sol,x+RR(R,-6,6),gy+6,RR(R,40,54),RR(R,6,8),2,0);});
  var hill=[[4,196],[4,gy+40]].concat(curve([[4,gy+40],[cx-90,gy+10],[cx,gy+2],[cx+90,gy+12],[296,gy+44]],8)).concat([[296,196]]);bg.push(hill.slice(1,-1));HX(bg,[hill,pt.P],RR(R,4,5),RR(R,15,25));
  var fl=[];for(var y=gy+20;y<gy+40;y+=5)fl.push([[4,y],[296,y]]);bg.push(serp(fl));hills(bg,R,gy+14,RR(R,18,30),0);return fin(s,R,bg,sol,gy-2);});

S('Hawker\'s noodle cart',['Steam at Midnight','Bowls Under a Bulb','Two Stools and a Wok','Broth on the Corner','Night Market Supper'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,135,165),gy=RR(R,168,174),f=sgn(R);
  // two stools and a folding table, bowls with steam, a stool's legs
  var tx=cx+f*RR(R,80,96);var tb=RP(tx-24,gy-34,tx+24,gy-30);LY(s,sol,tb,0);[tx-20,tx+20].forEach(function(x){s.push([[x,gy-30],[x,gy]]);});
  [tx-8,tx+10].forEach(function(x){LY(s,sol,[[x-7,gy-38],[x+7,gy-38],[x+5,gy-34],[x-5,gy-34]],0);s.push(steam(x,gy-40,22,R()*6));});
  [tx-30,tx+30].forEach(function(x){LY(s,sol,EP(x,gy-18,7,2.2),0);s.push([[x-5,gy-17],[x-6,gy]]);s.push([[x+5,gy-17],[x+6,gy]]);});
  // the cart: canopy with a scalloped valance and hanging bulb, glass case, wok on the burner, big pot, wheels
  var w=RR(R,52,58),ty=gy-46;
  var bl=[cx,ty-48];s.push([[cx,ty-62],[cx,ty-52]]);LY(s,sol,EP(bl[0],bl[1],3.5,4.5),0);var rays=[];for(var k=0;k<8;k++){var a=k*TAU/8;rays.push([[bl[0]+Math.cos(a)*7,bl[1]+Math.sin(a)*7],[bl[0]+Math.cos(a)*11,bl[1]+Math.sin(a)*11]]);}A(s,rays);
  var can=[[cx-w-8,ty-62],[cx+w+8,ty-62],[cx+w+4,ty-74],[cx-w-4,ty-74]];LY(s,sol,can,0);clipIn(s,hatch(can,3,90),can);
  var val=[[cx-w-8,ty-62]];for(var x=cx-w-8;x<cx+w+8;x+=8)A(val,arc(x+4,ty-62,4,5,PI,0));s.push(val);
  [cx-w-2,cx+w+2].forEach(function(x){LS(s,sol,[[x,ty-62],[x,ty]]);});
  var pot=[cx+f*30,ty];LY(s,sol,[[pot[0]-14,pot[1]],[pot[0]-14,pot[1]-22],[pot[0]+14,pot[1]-22],[pot[0]+14,pot[1]]],0);LY(s,sol,EP(pot[0],pot[1]-22,14,3),0);s.push(steam(pot[0],pot[1]-26,26,R()*6));s.push(steam(pot[0]+6,pot[1]-26,20,R()*6));
  var wk=[cx-f*14,ty];LY(s,sol,[[wk[0]-18,wk[1]-6]].concat(arc(wk[0],wk[1]-6,18,7,0,PI).reverse()).concat([[wk[0]+18,wk[1]-6]]),1.4,0);LS(s,sol,[[wk[0]+f*18,wk[1]-6],[wk[0]+f*30,wk[1]-12]]);
  var gc=RP(cx-w+4,ty-40,cx-8,ty-14);LY(s,sol,gc,0);for(var n=0;n<3;n++)s.push(quad([gc[0][0]+4,ty-34+n*7],[gc[0][0]+20,ty-38+n*7],[gc[1][0]-4,ty-32+n*7],6));
  var body=RP(cx-w,ty,cx+w,gy-12);LY(s,sol,body,0);clipIn(s,[rows(cx-w,cx+w,ty+4,gy-14,3.6)],body,[RP(cx-14,ty+6,cx+14,gy-18)]);s.push(rect(cx-14,ty+6,cx+14,gy-18));
  [cx-w+14,cx+w-14].forEach(function(x){tyre(s,sol,x,gy-10,10,1.6);});LS(s,sol,[[cx+f*w,ty+10],[cx+f*(w+18),ty+4]]);
  // shuttered shopfronts and a string of lanterns behind
  var fr=[];for(var x2=4;x2<296;x2+=RR(R,50,64)){fr.push([[x2,gy-6],[x2,gy-120]]);}fr.push([[4,gy-120],[296,gy-120]]);H(fr,RP(4,gy-118,296,gy-6),RR(R,4,5),0);
  var ln=[];for(var x3=10;x3<290;x3+=RR(R,26,34)){var yy=gy-128+6*Math.sin(x3/40);ln.push(EP(x3,yy+6,4,5));}var cord=[];for(var x4=4;x4<=296;x4+=4)cord.push([x4,gy-128+6*Math.sin(x4/40)]);fr.push(cord);A(fr,ln);
  road(fr,R,gy);behind(s,fr,sol);return sky(s,R,gy-131,sol);});

S('Boatyard with a hull on stocks',['Planked and Waiting','Ribs in the Shed','Caulking Season','Ready for the Slip','Shipwright\'s Yard'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,170),gy=RR(R,160,166),f=sgn(R),L=RR(R,104,118),H2=RR(R,40,46);
  // the clinker hull on blocks and shores, a ladder against it, a sawhorse with a plank
  var lx=cx-f*20;ladder(s,[lx,gy],[lx+f*12,gy-H2-26],10,7);sol.push(poly([[lx-8,gy],[lx+8,gy],[lx+f*12+8,gy-H2-26],[lx+f*12-8,gy-H2-26]]));
  var sh=f>0?1:-1;[-0.6,-0.1,0.4].forEach(function(t){var x=cx+t*L;LS(s,sol,[[x-14,gy],[x-4,gy-H2*0.5]]);});
  var hb=gy-14,hull=[[cx-L*sh,hb-H2]].concat(cubic([cx-L*sh,hb-H2],[cx-L*0.7*sh,hb+4],[cx+L*0.6*sh,hb+4],[cx+L*sh,hb-H2*1.2],36)).concat([[cx+L*sh,hb-H2*1.2],[cx-L*sh,hb-H2]]);
  LY(s,sol,hull,0);var pl=[];for(var k=1;k<7;k++){var t=k/7;pl.push(cubic([cx-L*sh,hb-H2+t*H2*0.1],[cx-L*0.7*sh,hb+4-(1-t)*H2*0.9],[cx+L*0.6*sh,hb+4-(1-t)*H2*0.9],[cx+L*sh,hb-H2*1.2+t*H2*0.1],30));}clipIn(s,pl,hull);
  clipIn(s,hatch(hull,2.2,f*20),hull,[RP(0,0,300,hb-H2*0.45)]);LY(s,sol,[[cx+L*sh,hb-H2*1.2],[cx+L*sh+sh*8,hb-H2*1.4],[cx+L*sh+sh*4,hb-H2*0.6]],0);
  [-0.5,0,0.5].forEach(function(t){var x=cx+t*L;LY(s,sol,RP(x-8,hb-2,x+8,gy),1.6,0);});
  var sx=cx+f*RR(R,110,124);sx=Math.max(20,Math.min(280,sx));LY(s,sol,RP(sx-22,gy-22,sx+22,gy-18),0);[-16,16].forEach(function(o){LS(s,sol,[[sx+o-4,gy],[sx+o,gy-18],[sx+o+4,gy]]);});
  // the open shed: posts, a rafter roof, tools hung on the back wall; the slipway down to water
  var sw=RR(R,140,150),top=gy-RR(R,104,112);[cx-sw,cx+sw].forEach(function(x){x=Math.max(6,Math.min(294,x));bg.push([[x,gy],[x,top]]);});
  var rf=[[cx-sw-10,top+4],[cx,top-30],[cx+sw+10,top+4]].map(function(p){return [Math.max(4,Math.min(296,p[0])),Math.max(5,p[1])];});bg.push(rf);var rr=[];for(var x=cx-sw;x<cx+sw;x+=RR(R,14,18))rr.push([[x,top+4],[x,top+4-30*(1-Math.abs(x-cx)/sw)]]);A(bg,rr);
  H(bg,RP(Math.max(5,cx-sw),top+6,Math.min(295,cx+sw),gy-2),RR(R,5,6),90);
  for(var t2=0;t2<RI(R,3,5);t2++){var tx=RR(R,cx-sw+20,cx+sw-20),ty=top+RR(R,20,40);bg.push([[tx,ty],[tx+RR(R,-4,4),ty+RR(R,14,26)]]);}
  bg.push([[4,gy],[296,gy]]);var sl=[],d=1;for(var y=gy+5;y<196;y+=5){if(d>0)sl.push([4,y],[296,y]);else sl.push([296,y],[4,y]);d=-d;}bg.push([[4,gy]].concat(sl));
  behind(s,bg,sol);return sky(s,R,Math.max(10,top-31),sol.concat([poly(rf.concat([[rf[2][0],gy],[rf[0][0],gy]]))]));});

S('Draisine on a park path',['Running Machine','Before Pedals','Wooden Hobby Horse','Feet on the Gravel','Sunday in 1820'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,135,165),gy=RR(R,166,172),f=sgn(R),r=RR(R,22,25);
  // the wooden walking machine: two spoked wheels, a beam, a saddle, an arm rest, the steering bar
  var w1=[cx-f*48,gy-r],w2=[cx+f*48,gy-r];
  LY(s,sol,RP(cx+f*30-1.5,gy-r-26,cx+f*30+1.5,gy-r-10),0);LY(s,sol,RP(cx+f*24,gy-r-28,cx+f*40,gy-r-25).map(function(p){return [Math.min(p[0],p[0]),p[1]];}),0);
  var arm=[[cx+f*6,gy-r-24],[cx+f*20,gy-r-24],[cx+f*20,gy-r-20],[cx+f*6,gy-r-20]];LY(s,sol,arm,0);LS(s,sol,[[cx+f*13,gy-r-20],[cx+f*13,gy-r-10]]);
  var saddle=blob([[cx-f*18,gy-r-14],[cx-f*4,gy-r-18],[cx+f*8,gy-r-14],[cx-f*6,gy-r-10]],4);LY(s,sol,saddle,1.4,0);
  var beam=[[cx-f*54,gy-r-6],[cx+f*54,gy-r-6],[cx+f*54,gy-r-12],[cx-f*54,gy-r-12]];LY(s,sol,beam,0);clipIn(s,[rows(cx-60,cx+60,gy-r-11,gy-r-7,2)],beam);
  LY(s,sol,RP(cx+f*48-2,gy-r-28,cx+f*48+2,gy-r),0);
  [w1,w2].forEach(function(w){var P=EP(w[0],w[1],r,r);LY(s,sol,P,0);s.push(circle(w[0],w[1],r-3));for(var k=0;k<12;k++){var a=k*TAU/12;s.push([[w[0]+3*Math.cos(a),w[1]+3*Math.sin(a)],[w[0]+(r-3)*Math.cos(a),w[1]+(r-3)*Math.sin(a)]]);}LY(s,sol,EP(w[0],w[1],3.4,3.4),1,0);});
  // gravel path curving away, a bench, park trees and railings
  var bx=f>0?RR(R,22,40):RR(R,260,278);LY(s,sol,RP(bx-20,gy-22,bx+20,gy-18),0);LY(s,sol,RP(bx-20,gy-34,bx+20,gy-28),0);[bx-16,bx+16].forEach(function(x){LS(s,sol,[[x,gy-34],[x,gy]]);});
  var pa=[[4,196],[4,gy+6],[296,gy-4],[296,196]];bg.push([[4,gy+6],[296,gy-4]]);var gv=[],dd=1;for(var yy=gy+10;yy<195;yy+=RR(R,6,8)){var row=[];for(var xx=4;xx<296;xx+=RR(R,8,14))row.push([xx,yy+RR(R,-1,1)]);if(dd<0)row.reverse();A(gv,row);dd=-dd;}bg.push([[4,gy+6]].concat(gv));
  bg.push(comb(4,296,gy-8,18,8));bg.push([[4,gy-24],[296,gy-24]]);
  for(var t=0;t<RI(R,3,4);t++)treeR(bg,R,RR(R,20,280),gy-8,RR(R,16,22),2.4);
  hills(bg,R,gy-8,RR(R,10,16),0);return fin(s,R,bg,sol,gy-11);});

S('Chuck wagon at camp',['Supper on the Trail','Coffee at the Tailgate','Canvas and Cast Iron','Cook\'s Wagon','Evening Halt'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,160),gy=RR(R,164,170),f=sgn(R);
  // campfire with a coffee pot on a tripod, a dutch oven, logs to sit on
  var fx=cx-f*RR(R,90,100);fx=Math.max(30,Math.min(270,fx));LS(s,sol,[[fx-16,gy],[fx,gy-36],[fx+16,gy]]);LS(s,sol,[[fx,gy-36],[fx,gy-22]]);
  LY(s,sol,[[fx-6,gy-22],[fx+6,gy-22],[fx+8,gy-10],[fx-8,gy-10]],1.4,0);LS(s,sol,[[fx+7,gy-18],[fx+12,gy-22]]);
  var fl=[];for(var k=0;k<5;k++){var x=fx-10+k*5;fl.push([x-2,gy],[x,gy-RR(R,8,14)],[x+2,gy]);}s.push(fl);LY(s,sol,[[fx-16,gy],[fx+16,gy],[fx+12,gy+4],[fx-12,gy+4]],1.2,0);
  logH(s,sol,fx+20,gy+14,6,40,3);
  // the wagon: chuck box at the back with its hinged table down, canvas bows, big wheels, the tongue
  var wx=cx+f*30,bw=RR(R,64,72),by=gy-30;
  var cb=RP(f>0?wx-bw-16:wx+bw,by-34,f>0?wx-bw:wx+bw+16,by);LY(s,sol,cb,0);clipIn(s,[rows(cb[0][0],cb[1][0],by-30,by-2,6)],cb);
  var tab=[[f>0?wx-bw-16:wx+bw+16,by-14],[f>0?wx-bw-40:wx+bw+40,by-12],[f>0?wx-bw-40:wx+bw+40,by-9],[f>0?wx-bw-16:wx+bw+16,by-11]];LY(s,sol,tab,0);LS(s,sol,[tab[1],[tab[1][0]+f*4,gy]]);
  LY(s,sol,EP(tab[1][0]+f*8,by-16,4,2),0);
  [[wx-bw*0.6,18],[wx+bw*0.6,15]].forEach(function(q){spokeW(s,sol,q[0],gy-q[1],q[1],12);});
  var bed=RP(wx-bw,by-10,wx+bw,by+4);LY(s,sol,bed,0);clipIn(s,hatch(bed,2,0),bed);
  var cov=[[wx-bw,by-10]].concat(cubic([wx-bw,by-10],[wx-bw-4,by-60],[wx+bw+4,by-60],[wx+bw,by-10],30));LY(s,sol,cov,0);var bows=[];for(var b=-2;b<=2;b++){var x=wx+b*bw*0.4;bows.push([[x,by-10],[x,by-10-44*(1-Math.pow(b*0.4,2))]]);}clipIn(s,bows,cov);
  LS(s,sol,[[f>0?wx+bw:wx-bw,by],[f>0?wx+bw+40:wx-bw-40,gy-4]]);
  // the prairie at dusk with mesas and a horse remuda far off
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));var m=[[4,gy-2]],x2=4;while(x2<296){var mw=RR(R,30,60),mh=RR(R,14,30);m.push([x2+4,gy-mh],[x2+mw-4,gy-mh],[x2+mw,gy-2]);x2+=mw+RR(R,10,30);}m.push([296,gy-2]);bg.push(m.map(function(p){return [Math.min(296,p[0]),p[1]];}));
  sunH(bg,RR(R,80,220),gy-2,RR(R,10,14));return fin(s,R,bg,sol,gy-3);});

S('Hay baler in a field',['Square Bales Dropping','Windrows to Blocks','Late Summer Pickup','Twine and Straw','Trailing the Tractor'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,150,156),f=sgn(R),bx=RR(R,150,180);bx=f>0?bx:300-bx;
  // bales lying behind in a row, the baler with its pickup reel, chute and wheel, drawn by a small tractor
  for(var k=0;k<RI(R,3,4);k++){var x=bx-f*(80+k*34),y=gy+RR(R,10,24);if(x<12||x>288)continue;var P=RP(x-12,y-9,x+12,y);LY(s,sol,[[x-12,y-9],[x-6,y-13],[x+18,y-13],[x+12,y-9]],0);LY(s,sol,[[x+12,y-9],[x+18,y-13],[x+18,y-4],[x+12,y]],1.4,90);LY(s,sol,P,0);clipIn(s,hatch(P,1.8,0),P);s.push([[x-4,y-9],[x-4,y]]);s.push([[x+4,y-9],[x+4,y]]);}
  var body=RP(bx-34,gy-38,bx+30,gy-10);var ch=[[bx-f*34,gy-24],[bx-f*60,gy-14],[bx-f*60,gy-8],[bx-f*34,gy-14]];LY(s,sol,ch,0);s.push(zz(Math.min(ch[0][0],ch[1][0]),Math.max(ch[0][0],ch[1][0]),gy-22,gy-10,4));
  tyre(s,sol,bx-f*10,gy-12,12,1.6);var pk=EP(bx+f*22,gy-8,14,8);LY(s,sol,pk,0);var tines=[];for(var t=0;t<10;t++){var a=t/10*TAU;tines.push([bx+f*22+Math.cos(a)*12,gy-8+Math.sin(a)*7],[bx+f*22+Math.cos(a)*16,gy-8+Math.sin(a)*10]);}s.push(tines);
  LY(s,sol,body,0);clipIn(s,[rows(bx-34,bx+30,gy-34,gy-12,4)],body);s.push(circle(bx+f*12,gy-30,5));LY(s,sol,RP(bx-6,gy-46,bx+6,gy-38),1.4,0);
  var tx=bx+f*80;LS(s,sol,[[bx+f*30,gy-20],[tx-f*24,gy-16]]);
  tyre(s,sol,tx-f*14,gy-16,16,1.4);tyre(s,sol,tx+f*20,gy-9,9,1.4);var hood=[[tx-f*4,gy-34],[tx+f*28,gy-30],[tx+f*28,gy-18],[tx-f*4,gy-18]];LY(s,sol,hood,0);clipIn(s,[rows(Math.min(tx-f*4,tx+f*28),Math.max(tx-f*4,tx+f*28),gy-32,gy-20,3)],hood);
  var cab=[[tx-f*24,gy-62],[tx-f*2,gy-62],[tx-f*2,gy-30],[tx-f*24,gy-30]];LY(s,sol,cab,0);s.push(rect(Math.min(tx-f*21,tx-f*5),gy-58,Math.max(tx-f*21,tx-f*5),gy-42));LS(s,sol,[[tx+f*18,gy-34],[tx+f*18,gy-48]]);
  // stubble rows in perspective, unbaled windrows, a hedge line
  var fr=[];furrows(fr,R,gy,RI(R,18,22),bx);A(bg,fr);for(var w=0;w<3;w++){var y=gy+12+w*14;bg.push(wave(4,296,y,2,RR(R,10,16),R()*6));}
  for(var h=0;h<RI(R,4,6);h++)treeR(bg,R,RR(R,10,290),gy,RR(R,7,10),2);hills(bg,R,gy-2,RR(R,12,20),4);return fin(s,R,bg,sol,gy-3);});

S('Sail barge on an estuary',['Tan Sails on the Tide','Spritsail and Leeboard','Mud and Mainsail','Homeward with the Ebb','Red-Brown Canvas'],function(R){
  var s=[],sol=[],bg=[],wy=RR(R,138,146),cx=RR(R,135,165),f=sgn(R);
  // flat hull with a leeboard, the spritsail with its sprit, topsail, foresail and mizzen
  var L=RR(R,90,100),hull=[[cx-L,wy-8],[cx+L,wy-12],[cx+L-10,wy+6],[cx-L+6,wy+6]];
  var lb=[[cx+f*20,wy-6],[cx+f*34,wy-6],[cx+f*30,wy+18],[cx+f*22,wy+18]];LY(s,sol,lb,1.4,90);
  LY(s,sol,hull,0);clipIn(s,hatch(hull,1.6,0),hull);s.push([[cx-L,wy-4],[cx+L,wy-8]]);
  var mx=cx+f*10,top=wy-RR(R,120,128);top=Math.max(8,top);
  var main=[[mx-f*2,wy-12],[mx-f*2,top+20],[mx-f*62,top+8],[mx-f*70,wy-14]];LY(s,sol,main,0);
  var sprit=[[mx-f*2,wy-20],[mx-f*68,top+6]];s.push(sprit);var seams=[];for(var k=1;k<6;k++){var t=k/6;seams.push([lerp(main[0],main[3],t),lerp(main[1],main[2],t)]);}clipIn(s,seams,main);clipIn(s,hatch(main,2.4,f*80),main,[]);
  var tops=[[mx-f*2,top+18],[mx-f*2,top],[mx-f*34,top+12]];LY(s,sol,tops,0);clipIn(s,hatch(tops,2.4,f*80),tops);
  var fore=[[mx+f*2,top+20],[cx+f*(L+16),wy-12],[mx+f*6,wy-16]];LY(s,sol,fore,0);s.push([lerp(fore[0],fore[1],0.5),lerp(fore[2],fore[1],0.5)]);
  LS(s,sol,[[mx,wy-12],[mx,top-6]]);LS(s,sol,[[cx+f*L,wy-12],[cx+f*(L+16),wy-12]]);
  var mz=[[cx-f*(L-6),wy-10],[cx-f*(L-6),wy-40],[cx-f*(L+10),wy-14]];LY(s,sol,mz,1.8,f*60);
  // estuary: mudbanks, marsh grass, a channel marker, waves
  var mk=cx+f*RR(R,110,130);mk=Math.max(14,Math.min(286,mk));LS(s,sol,[[mk,wy+10],[mk,wy-26]]);LY(s,sol,[[mk-5,wy-26],[mk+5,wy-26],[mk,wy-36]],1.2,0);
  var mud=[[4,wy+40],[60,wy+30],[120,wy+44],[120,196],[4,196]];if(f<0)mud=mud.map(function(p){return [300-p[0],p[1]];});LY(s,sol,mud,0);clipIn(s,[rows(4,296,wy+34,196,4)],mud);LS(s,sol,grass(f>0?4:180,f>0?120:296,wy+38,6,3,R));
  bg.push([[4,wy-4],[296,wy-4]]);var ma=[];for(var x=4;x<296;x+=RR(R,10,20))ma.push([x,wy-4],[x+3,wy-RR(R,8,12)],[x+6,wy-4]);bg.push(ma);
  bg.push([[4,wy]].concat(waterS(R,4,296,wy+4,195,RR(R,5.5,6.5),1.1)));return fin2(s,R,bg,sol,wy-9);});

S('Windsock at an airfield',['Which Way the Wind','Orange Cone, Grey Sky','Grass Strip Morning','Half-Full Sock','Crosswind Today'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,156,162),f=sgn(R),px=RR(R,70,110);px=f>0?px:300-px;
  // the mast with its cage, the striped sock streaming out, a little biplane parked, the hangar
  var top=gy-RR(R,96,106),ang=RR(R,-0.25,0.05),L=RR(R,74,86);
  var ring=[px,top+4];var sock=[];for(var k=0;k<=20;k++){var t=k/20,x=ring[0]+f*L*t*Math.cos(ang),y=ring[1]+L*t*Math.sin(ang)*f+t*t*14,w=10*(1-t*0.55)+Math.sin(t*12)*0.8;sock.push([x,y-w,x,y+w]);}
  var P=sock.map(function(q){return [q[0],q[1]];}).concat(sock.slice().reverse().map(function(q){return [q[2],q[3]];}));LY(s,sol,P,0);
  for(var b=0;b<5;b++){if(b%2)continue;var i0=b*4,i1=b*4+4;var band=sock.slice(i0,i1+1).map(function(q){return [q[0],q[1]];}).concat(sock.slice(i0,i1+1).reverse().map(function(q){return [q[2],q[3]];}));clipIn(s,hatch(band,1.4,90),band);}
  for(var b2=1;b2<5;b2++){var q=sock[b2*4];s.push([[q[0],q[1]],[q[2],q[3]]]);}
  LY(s,sol,EP(ring[0],ring[1],3,11),0);var mast=RP(px-2,top,px+2,gy);LY(s,sol,mast,1.2,90);LS(s,sol,[[px-12,gy],[px,gy-30],[px+12,gy]]);
  // a parked high-wing plane on the grass
  var ax=px+f*RR(R,90,110),ay=gy+RR(R,10,16);LY(s,sol,[[ax-30,ay-30],[ax+30,ay-30],[ax+30,ay-26],[ax-30,ay-26]],0);
  var fus=[[ax-f*24,ay-24],[ax+f*14,ay-26],[ax+f*22,ay-18],[ax+f*14,ay-12],[ax-f*30,ay-18],[ax-f*44,ay-22],[ax-f*46,ay-34],[ax-f*40,ay-34]];LY(s,sol,fus,0);s.push(rect(Math.min(ax-f*4,ax+f*8),ay-24,Math.max(ax-f*4,ax+f*8),ay-18));
  LS(s,sol,[[ax+f*22,ay-26],[ax+f*22,ay-10]]);[ax-f*2,ax+f*10].forEach(function(x){LS(s,sol,[[x,ay-12],[x,ay-4]]);LY(s,sol,EP(x,ay-3,3.4,3.4),1,0);});LS(s,sol,[[ax-f*4,ay-26],[ax-f*16,ay-30]]);LS(s,sol,[[ax+f*6,ay-26],[ax+f*16,ay-30]]);
  // hangar with curved roof, runway edge markers, the grass strip
  var hx=f>0?RR(R,200,250):RR(R,50,100);var hg=[[hx-40,gy-4],[hx-40,gy-30]].concat(arc(hx,gy-30,40,22,PI,TAU).slice(1)).concat([[hx+40,gy-4]]);bg.push(hg);var hr=[];for(var x=hx-36;x<hx+40;x+=6)hr.push([[x,gy-4],[x,gy-30-22*Math.sqrt(Math.max(0,1-Math.pow((x-hx)/40,2)))]]);A(bg,hr);
  var mk=[];for(var x2=10;x2<296;x2+=RR(R,26,32))mk.push(RP(x2,gy+3,x2+5,gy+6));A(bg,mk.map(poly));
  gnd(bg,R,gy-4);hills(bg,R,gy-6,RR(R,10,18),4);return fin(s,R,bg,sol.concat([hg.concat([[hx+40,gy-4],[hx-40,gy-4]])]),gy-7);});

S('Ship\'s capstan on deck',['Heave and Walk Round','Bars in the Drumhead','Brass Pawls Clicking','Raising the Anchor','Round and Round'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,150),gy=RR(R,150,156),f=sgn(R);
  // the capstan: drumhead with bar sockets, waisted barrel with whelps, pawl ring; bars pushed in, rope round the barrel
  var dh=gy-64,w=RR(R,30,34);
  for(var k=0;k<4;k++){var a=k*PI/4+RR(R,0.15,0.3),dx=Math.cos(a),dy=Math.sin(a)*0.3;var b=[[cx+dx*w*0.8,dh+dy*w*0.8],[cx+dx*w*3.4,dh+dy*w*3.4]];var tb=tube(b,function(u){return 3.4-u*0.8;});LY(s,sol,tb.P,0);clipIn(s,[[b[0],b[1]]],tb.P);}
  var top=EP(cx,dh,w,w*0.28);LY(s,sol,top,0);s.push(circle(cx,dh,5).map(function(p){return [p[0],dh+(p[1]-dh)*0.3];}));
  for(var k2=0;k2<8;k2++){var a2=k2*TAU/8;LY(s,sol,RP(cx+Math.cos(a2)*w*0.7-2,dh+Math.sin(a2)*w*0.2-1,cx+Math.cos(a2)*w*0.7+2,dh+Math.sin(a2)*w*0.2+1),0);}
  var drum=[[cx-w,dh],[cx-w,dh+9]].concat(arc(cx,dh+9,w,w*0.28,PI,0)).concat([[cx+w,dh]]);LY(s,sol,drum,0);clipIn(s,hatch(drum,1.8,90),drum,[RP(cx-w,0,cx,300)]);
  var rope=[];for(var r=0;r<4;r++){var y=dh+22+r*6;rope.push(arc(cx,y,w*0.6,w*0.16,0,PI));}rope.forEach(function(st){LS(s,sol,st);LS(s,sol,st.map(function(p){return [p[0],p[1]+4];}));});
  var tail=curve([[cx+w*0.6,dh+40],[cx+w*1.6,dh+50],[cx+w*2.4,gy+10],[cx+w*3.6,gy+16]],6);LS(s,sol,tail);LS(s,sol,tail.map(function(p){return [p[0],p[1]+3.5];}));
  var barrel=[[cx-w*0.8,dh+10],[cx-w*0.55,dh+30],[cx-w*0.8,gy-8],[cx+w*0.8,gy-8],[cx+w*0.55,dh+30],[cx+w*0.8,dh+10]];
  LY(s,sol,barrel,0);var wh=[];for(var k3=-3;k3<=3;k3++){var x=cx+k3*w*0.2;wh.push([[x,dh+10],[x,gy-8]]);}clipIn(s,wh,barrel);clipIn(s,hatch(barrel,1.8,90),barrel,[RP(cx-w,0,cx+w*0.3,300)]);
  var base=[[cx-w*1.1,gy-8]].concat(arc(cx,gy-8,w*1.1,w*0.3,PI,0)).concat([[cx+w*1.1,gy-2]]).concat(arc(cx,gy-2,w*1.1,w*0.3,0,PI));LY(s,sol,base,0);
  var pw=[];for(var k4=0;k4<12;k4++){var a4=PI*k4/11;pw.push([cx-Math.cos(a4)*w*1.1,gy-2+Math.sin(a4)*w*0.3],[cx-Math.cos(a4)*w*1.1,gy-8+Math.sin(a4)*w*0.3]);}clipIn(s,[pw],base);
  // a hatch grating, the ship's bell on its post, a lifebuoy on the bulwark, deck planking, sea beyond
  var hx=cx-f*RR(R,96,106);hx=Math.max(44,Math.min(256,hx));var hg=[[hx-34,gy+12],[hx+34,gy+12],[hx+40,gy+30],[hx-40,gy+30]];LY(s,sol,hg,0);var gr=[];for(var q=1;q<8;q++){var t=q/8;gr.push([lerp(hg[0],hg[1],t),lerp(hg[3],hg[2],t)]);}for(var q2=1;q2<4;q2++){var t2=q2/4;gr.push([lerp(hg[0],hg[3],t2),lerp(hg[1],hg[2],t2)]);}clipIn(s,gr,hg);
  var bp=cx+f*RR(R,88,100);bp=Math.max(30,Math.min(270,bp));LY(s,sol,[[bp-10,gy-52],[bp-8,gy-66]].concat(arc(bp,gy-66,8,8,PI,TAU).slice(1)).concat([[bp+10,gy-52]]),0);s.push([[bp,gy-52],[bp,gy-46]]);LY(s,sol,EP(bp,gy-45,2,2),0);LY(s,sol,RP(bp-14,gy-78,bp+14,gy-74),0);
  [bp-12,bp+12].forEach(function(x){LS(s,sol,[[x,gy-74],[x,gy]]);});
  var bw=gy-RR(R,72,80);var lb=[f>0?RR(R,30,60):RR(R,240,270),bw+28];var buoy=EP(lb[0],lb[1],12,12);LY(s,sol,EP(lb[0],lb[1],6,6),0);LY(s,sol,buoy,0);clipIn(s,[zz(lb[0]-12,lb[0]+12,lb[1]-12,lb[1]+12,3)],buoy,[EP(lb[0],lb[1],6,6)]);
  var bl=[[4,bw],[296,bw],[296,bw+10],[4,bw+10]];var stan=[];for(var x2=12;x2<296;x2+=RR(R,26,32))stan.push([[x2,bw+10],[x2,gy-2]]);
  var fl=[];furrows(fl,R,gy,RI(R,16,20),cx);behind(s,fl,sol);var bk=[rows(4,296,bw+14,gy-4,RR(R,6,7))];behind(s,bk.concat(stan),sol);LY(s,sol,bl,0);clipIn(s,[rows(4,296,bw+3,bw+8,2.6)],bl);
  bg.push([[4,bw-1],[296,bw-1]]);bg.push(waterS(R,4,296,bw-RR(R,30,40),bw-3,5,1));behind(s,bg,sol);return sky2(s,R,bw-RR(R,32,42),sol);});


// ---- batch 27 chunk C: machines, instruments, tools, kitchen, food, toys, furniture ----
S('Steam hammer in a forge',['One Blow, Then Another','Billet Under the Tup','Iron Glows, Floor Shakes','Forgeman\'s Lever','The Great Hammer'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),fy=RR(R,170,176),f=sgn(R);
  // a forgeman with tongs holding the glowing billet on the anvil, the tup above it
  var ay=fy-32,bil=[cx-14,ay-6];
  var glow=[];for(var k=0;k<10;k++){var a=-PI+k*PI/9;glow.push([[bil[0]+14+Math.cos(a)*16,bil[1]+Math.sin(a)*12],[bil[0]+14+Math.cos(a)*24,bil[1]+Math.sin(a)*18]]);}
  var billet=RP(bil[0]-4,bil[1]-5,bil[0]+30,bil[1]+5);LY(s,sol,billet,0);clipIn(s,[rows(bil[0]-4,bil[0]+30,bil[1]-3,bil[1]+4,2.4)],billet);
  var mx=cx-f*70;LS(s,sol,[[bil[0]+(f>0?-4:30),bil[1]],[mx+f*16,ay-20]]);LS(s,sol,[[bil[0]+(f>0?-4:30),bil[1]+3],[mx+f*16,ay-16]]);
  LY(s,sol,EP(mx,ay-64,7,8),0);var tor=[[mx-10,ay-54],[mx+10,ay-54],[mx+12,ay-20],[mx-12,ay-20]];LY(s,sol,tor,0);var apr=[[mx-9,ay-46],[mx+9,ay-46],[mx+10,fy-12],[mx-10,fy-12]];clipIn(s,hatch(apr,1.8,90),apr);
  limb(s,sol,[[mx+f*8,ay-50],[mx+f*14,ay-34],[mx+f*16,ay-20]],3.4,2.8,0,0);lg(s,sol,mx-5,ay-20,fy,4,0,0);lg(s,sol,mx+5,ay-20,fy,4,f*3,0);
  A(s,glow.filter(function(_,i){return i%2===0;}));
  // the hammer: tall double A-frame standards, the cylinder at the top, piston rod, the tup, the anvil block
  var tup=RP(cx-12,ay-44,cx+12,ay-16);LY(s,sol,tup,0);clipIn(s,hatch(tup,1.6,0),tup);
  var rod=RP(cx-2.4,ay-104,cx+2.4,ay-44);LY(s,sol,rod,1,90);
  var anv=[[cx-22,ay],[cx+22,ay],[cx+26,ay+10],[cx+30,fy],[cx-30,fy],[cx-26,ay+10]];LY(s,sol,anv,0);clipIn(s,hatch(anv,2,90),anv,[RP(cx-40,0,cx-6,300)]);
  var cyl=RP(cx-20,ay-136,cx+20,ay-104);LY(s,sol,cyl,0);clipIn(s,[rows(cx-20,cx+20,ay-132,ay-108,4)],cyl);LY(s,sol,RP(cx-24,ay-140,cx+24,ay-136),0);LY(s,sol,RP(cx-24,ay-104,cx+24,ay-100),0);
  LS(s,sol,[[cx+20,ay-128],[cx+40,ay-128],[cx+40,4]]);LS(s,sol,[[cx+20,ay-124],[cx+44,ay-124],[cx+44,4]]);
  [-1,1].forEach(function(d){var leg=[[cx+d*24,ay-100],[cx+d*30,ay-100],[cx+d*64,fy],[cx+d*48,fy]];LY(s,sol,leg,0);clipIn(s,hatch(leg,2.2,d*-70),leg);var rv=[];for(var t=0.15;t<1;t+=0.17){var p=lerp([cx+d*27,ay-100],[cx+d*56,fy],t);rv.push(circle(p[0],p[1],1.2));}A(s,rv.length?[]:[]);});
  // brick forge hearth with a hood behind, chains, the floor
  var hx=cx+f*RR(R,96,112);hx=Math.max(36,Math.min(264,hx));var hearth=RP(hx-30,fy-34,hx+30,fy);var hood=[[hx-30,fy-34],[hx-18,fy-80],[hx-8,fy-80],[hx-8,4],[hx+8,4],[hx+8,fy-80],[hx+18,fy-80],[hx+30,fy-34]];
  LY(s,sol,hearth,0);s.push(brickS(hx-30,fy-34,hx+30,fy,10,5));LY(s,sol,hood,0);clipIn(s,hatch(hood,2.4,90),hood);var fl2=[];for(var k2=0;k2<5;k2++){var x=hx-16+k2*8;fl2.push([x-3,fy-34],[x,fy-34-RR(R,6,12)],[x+3,fy-34]);}s.push(fl2);
  room(s,R,fy,sol,'stripes');return s;});

S('Handpan drum',['Steel Shell, Soft Notes','Dimpled Tone Fields','Played with the Fingertips','Two Domes Joined','Ring of Notes'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,98,106),rx=RR(R,92,100),ry=rx*0.5;
  // top shell: the central ding, a ring of oval tone fields each with a dimple, seen at an angle
  var ding=EP(cx,cy-4,16,9);LY(s,sol,EP(cx,cy-5,7,4),0);LY(s,sol,ding,0);clipIn(s,[spiral(cx,cy-4,8,15,2,0).map(function(p){return [p[0],cy-4+(p[1]-cy+4)*0.58];})],ding,[EP(cx,cy-5,7,4)]);
  var n=RI(R,8,9);for(var k=0;k<n;k++){var a=-PI/2+k*TAU/n+RR(R,-0.05,0.05),c=[cx+Math.cos(a)*rx*0.62,cy-4+Math.sin(a)*ry*0.6],sz=1-0.15*Math.sin(a);
    var fld=rot(EP(c[0],c[1],17*sz,9*sz),c[0],c[1],a*0.12);var dim=EP(c[0],c[1],6*sz,3*sz);LY(s,sol,dim,0);LY(s,sol,fld,0);clipIn(s,hatch(fld,1.6,0),fld,[dim]);}
  var top=EP(cx,cy,rx,ry);LY(s,sol,top,0);var shine=arc(cx,cy,rx*0.9,ry*0.85,PI*1.1,PI*1.4);s.push(shine);
  // rim seam and the lower shell, a hand resting on the edge, the wooden stand
  var low=[[cx-rx,cy]].concat(arc(cx,cy+10,rx,ry*0.9,PI,0)).concat([[cx+rx,cy]]);LY(s,sol,low,0);s.push(arc(cx,cy+3,rx,ry,0.05,PI-0.05));clipIn(s,hatch(low,2,70),low,[RP(cx-rx,0,cx+rx*0.2,300)]);
  var st=[[cx-50,cy+ry+4],[cx+50,cy+ry+4]];[-1,1].forEach(function(d){LS(s,sol,[[cx+d*40,cy+ry+2],[cx+d*70,196]]);LS(s,sol,[[cx+d*36,cy+ry+2],[cx+d*56,196]]);});LS(s,sol,[[cx-60,cy+ry+30],[cx+60,cy+ry+30]]);
  // a rug with a fringe and a woven wall behind
  var rug=[[20,180],[280,180],[290,196],[10,196]];LY(s,sol,rug,0);clipIn(s,[zz(10,290,180,196,6)],rug);
  var w=[];room(w,R,174,[],'diag');behind(s,w,sol);return s;});

S('Pipa on a silk cushion',['Pear-Shaped Lute','Four Strings, Many Frets','Silk and Rosewood','Plucked Like Rain','Bent Neck, Tuning Pegs'],function(R){
  var s=[],sol=[],f=sgn(R),cx=RR(R,140,160),cy=RR(R,104,112),ang=RR(R,-0.55,-0.35)*f;
  function Q(P){return rot(P,cx,cy,ang);}
  // the pear body, frets up the neck, four strings, the bent-back pegbox with pegs, a sound bridge
  var body=Q(blob([[cx+60,cy],[cx+50,cy-30],[cx+10,cy-34],[cx-30,cy-18],[cx-44,cy],[cx-30,cy+18],[cx+10,cy+34],[cx+50,cy+30]],7));
  var neck=Q([[cx-40,cy-8],[cx-112,cy-6],[cx-112,cy+6],[cx-40,cy+8]]);var head=Q([[cx-112,cy-6],[cx-132,cy-10],[cx-136,cy+4],[cx-112,cy+6]]);
  var pegs=[];[[-118,-1],[-126,-1],[-118,1],[-126,1]].forEach(function(p){pegs.push(Q(lens([cx+p[0],cy+p[1]*8],[cx+p[0]-4,cy+p[1]*20],2.4)));});pegs.forEach(function(P){LY(s,sol,P,1,0);});
  var str=[];for(var k=-1.5;k<=1.5;k+=1)str.push(Q([[cx+44,cy+k*2.6],[cx-112,cy+k*2]]));A(s,str);
  var br=Q(RP(cx+38,cy-10,cx+42,cy+10));LY(s,sol,br,0);
  var frets=[];for(var j=0;j<14;j++){var x=cx-48-j*j*0.35-j*3.6;if(x<cx-110)break;frets.push(Q(RP(x-1.4,cy-8,x+1.4,cy+8)));}
  for(var j2=0;j2<4;j2++){var x2=cx-28+j2*12;frets.push(Q(lens([x2,cy-10-j2*3],[x2,cy+10+j2*3],1.6)));}
  frets.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,head,0);clipIn(s,hatch(head,1.4,0),head);LY(s,sol,neck,0);
  LY(s,sol,body,0);var grain=[];for(var g=-30;g<=30;g+=4)grain.push(Q(quad([cx+58,cy+g*0.6],[cx,cy+g*1.05],[cx-42,cy+g*0.3],10)));clipIn(s,grain,body);
  // a tassel hanging from the pegbox, the round silk cushion with embroidered rings, the tabletop
  var tp=Q([[cx-130,cy+6]])[0];LS(s,sol,[tp,[tp[0],tp[1]+24]]);var ts=[[tp[0]-5,tp[1]+36],[tp[0]-2,tp[1]+24],[tp[0]+2,tp[1]+24],[tp[0]+5,tp[1]+36]];LY(s,sol,ts,0);s.push(zz(tp[0]-4,tp[0]+4,tp[1]+26,tp[1]+36,1.4));
  var cu=[cx+RR(R,-10,10),cy+52];var cush=EP(cu[0],cu[1],120,26);LY(s,sol,cush,0);for(var r=0;r<3;r++)s.push(EP(cu[0],cu[1]-2,110-r*30,22-r*6).concat([[cu[0]+110-r*30,cu[1]-2]]));clipIn(s,hatch(cush,3,20),cush,[EP(cu[0],cu[1]-2,90,18)]);
  wallT(s,R,cu[1]+16,sol);return s;});

S('Udu drum on a woven mat',['Clay Pot, Low Voice','Side Hole Bass','Water Drop Tone','Hands on Terracotta','Earth Drum'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),ty=RR(R,150,158),f=sgn(R);
  // the round clay pot with a short neck and a second hole in the side; incised dots and bands
  var r=RR(R,50,56),cy=ty-r+2;
  var mouth=EP(cx,cy-r-12,12,4);LY(s,sol,mouth,0);s.push(EP(cx,cy-r-12,8,2.6).concat([[cx+8,cy-r-12]]));H(s,EP(cx,cy-r-12,7,2),0.9,0);
  var nk=[[cx-12,cy-r-12],[cx-10,cy-r+2],[cx+10,cy-r+2],[cx+12,cy-r-12]];LY(s,sol,nk,0);
  var sh=[cx+f*r*0.45,cy-r*0.1];var hole=EP(sh[0],sh[1],11,9);LY(s,sol,hole,0);clipIn(s,hatch(EP(sh[0],sh[1],8,6.5),1,0),hole);s.push(EP(sh[0],sh[1],8,6.5).concat([[sh[0]+8,sh[1]]]));
  var pot=EP(cx,cy,r,r*0.95);LY(s,sol,pot,0);
  var bands=[arc(cx,cy-r*0.45,r*0.88,r*0.18,0.05,PI-0.05),arc(cx,cy+r*0.35,r*0.93,r*0.2,0.05,PI-0.05)];bands.forEach(function(b){clipIn(s,[b],pot,[hole]);});
  var dots=[];for(var k=0;k<14;k++){var a=0.25+k*(PI-0.5)/13,x=cx-Math.cos(a)*r*0.9,y=cy-r*0.1+Math.sin(a)*r*0.12;dots.push(EP(x,y,1.4,1.4).concat([[x+1.4,y]]));}clipIn(s,dots,pot,[hole]);
  clipIn(s,hatch(pot,1.8,f*60),pot,[hole,EP(cx-f*r*0.35,cy-r*0.25,r*0.75,r*0.7)]);
  // a second smaller pot behind, a pair of shakers, the woven mat with a plaited border, a plain wall
  var c2=[cx-f*RR(R,90,104),ty-22];c2[0]=Math.max(30,Math.min(270,c2[0]));LY(s,sol,EP(c2[0],c2[1]-24,7,2.4),0);var p2=EP(c2[0],c2[1],24,22);LY(s,sol,p2,0);clipIn(s,hatch(p2,2.2,f*-50),p2);
  var sx=cx+f*RR(R,86,100);sx=Math.max(26,Math.min(274,sx));[0,1].forEach(function(i){var c=[sx+i*18,ty-8-i*2];LY(s,sol,EP(c[0],c[1],8,7),0);s.push(scallopOutline(EP(c[0],c[1],8,7)));LS(s,sol,[[c[0],c[1]+7],[c[0]+i*4-2,ty+6]]);});
  var mat=[[18,ty-6],[282,ty-6],[292,196],[8,196]];LY(s,sol,mat,0);var wv=[];for(var y=ty-2;y<196;y+=5){var row=[];for(var x2=10;x2<292;x2+=10)row.push([[x2,y],[x2+5,y+5]]);A(wv,row);}var wz=[];for(var y2=ty-2;y2<194;y2+=5)wz.push(zz(10,292,y2,y2+5,5));clipIn(s,wz,mat);
  var w=[];room(w,R,ty-6,[],'stripes');behind(s,w,sol);return s;});

S('Drawknife on a shaving horse',['Sitting to Shape','Foot on the Treadle','Spokes from Green Ash','Pull Toward You','Shavings on the Grass'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,174,180),f=sgn(R),cx=RR(R,140,160);
  function X(x){return cx+f*(x-150);}function XP(P){return P.map(function(p){return [X(p[0]),p[1]];});}
  // side view: the bench on splayed legs, the sloping bridge, the billet clamped under the dumbhead, the drawknife resting on it
  var by=gy-40;
  var dk=XP([[176,by-56],[226,by-74]]);var blade=lens(dk[0],dk[1],3);[[0,-1],[1,1]].forEach(function(q){var e=dk[q[0]],h=[e[0]+f*q[1]*2,e[1]+12];LY(s,sol,lens(e,[e[0]+f*q[1]*4,e[1]+22],3.2),1.4,0);});LY(s,sol,blade,1,0);
  var bil=XP([[150,by-44],[250,by-78],[252,by-70],[152,by-36]]);LY(s,sol,bil,0);clipIn(s,[rows(0,300,by-80,by-34,2.6)],bil);
  var dh=XP([[146,by-58],[166,by-58],[166,by-44],[146,by-44]]);LY(s,sol,dh,1.4,90);
  var arm=XP([[152,by-44],[160,by-44],[146,gy-14],[138,gy-14]]);LY(s,sol,arm,0);var tr=XP([[120,gy-16],[156,gy-16],[156,gy-11],[120,gy-11]]);LY(s,sol,tr,0);LY(s,sol,EP(X(154),by-2,2.6,2.6),0);
  var bridge=XP([[120,by-14],[270,by-64],[272,by-56],[126,by-4]]);LY(s,sol,bridge,0);clipIn(s,[rows(0,300,by-66,by-2,3)],bridge);LS(s,sol,XP([[250,by-50],[250,by+2]]));LS(s,sol,XP([[254,by-52],[254,by+2]]));
  var bench=XP([[40,by-6],[270,by-6],[270,by+4],[40,by+4]]);LY(s,sol,bench,0);clipIn(s,[rows(0,300,by-4,by+4,2.4)],bench);
  [[54,-12],[70,8],[240,-8],[258,12]].forEach(function(o){LS(s,sol,XP([[o[0],by+4],[o[0]+o[1],gy]]));LS(s,sol,XP([[o[0]+3,by+4],[o[0]+o[1]+3,gy]]));});
  // shavings under the horse, a pile of finished spokes, a chopping block
  for(var k=0;k<RI(R,8,11);k++){var px=X(RR(R,150,260)),py=gy+RR(R,2,14);LS(s,sol,spiral(px,py,0.5,RR(R,3,5),1.6,R()*6).map(function(p){return [p[0],py+(p[1]-py)*0.6];}));}
  var sp=X(RR(R,20,36));for(var j=0;j<6;j++){var y=gy-4-Math.floor(j/3)*5,x0=sp-24+(j%3)*3+(j>2?6:0);LY(s,sol,lens([x0,y],[x0+44,y-2],2.2),0);}
  forestBG(s,R,bg,sol,gy);return s;});

S('Froe splitting shingles',['Mallet on the Blade','Riving Oak','Shakes for the Roof','Twist and Pry','Bolt by Bolt'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,135,165),gy=RR(R,170,176),f=sgn(R);
  // the froe driven into a bolt of oak standing on a stump, the club mallet resting against it
  var by=gy-48,bw=RR(R,28,32),bh=RR(R,34,40);
  var hd=[cx+f*bw*0.2,by-bh];var blade=[[cx-bw-6,hd[1]-2],[cx+bw+6,hd[1]-2],[cx+bw+6,hd[1]+10],[cx-bw-6,hd[1]+10]];
  var eye=[cx+f*(bw+6),hd[1]+4];var hdl=[[eye[0],eye[1]],[eye[0]+f*4,eye[1]-56]];var ht=tube(hdl,function(){return 3.4;});LY(s,sol,ht.P,0);clipIn(s,[rows(eye[0]-6,eye[0]+8,eye[1]-56,eye[1],5)],ht.P);
  LY(s,sol,EP(eye[0],eye[1],6,7),0);LY(s,sol,blade,0);clipIn(s,hatch(blade,1.6,0),blade);
  var mal=[cx-f*(bw+36),gy-6];var mh=tube([[mal[0],mal[1]],[mal[0]+f*10,mal[1]-40]],function(){return 3;});LY(s,sol,mh.P,0);var mhead=rot(rrect(mal[0]+f*6-10,mal[1]-74,mal[0]+f*6+10,mal[1]-38,6),mal[0]+f*8,mal[1]-56,f*0.25);LY(s,sol,mhead,0);clipIn(s,[rows(mal[0]-20,mal[0]+30,mal[1]-76,mal[1]-36,3.4)],mhead);
  var bolt=[[cx-bw,by],[cx-bw,by-bh],[cx+bw,by-bh],[cx+bw,by]];var top=EP(cx,by-bh,bw,7);LY(s,sol,top,0);s.push(spiral(cx,by-bh,1,bw*0.9,6,0).map(function(p){return [p[0],by-bh+(p[1]-by+bh)*0.25];}));
  LY(s,sol,bolt,0);var cr=[];for(var x=cx-bw+6;x<cx+bw;x+=RR(R,6,9))cr.push([[x,by-bh],[x+RR(R,-2,2),by]]);clipIn(s,cr,bolt);
  var stump=[[cx-bw-12,by],[cx+bw+12,by],[cx+bw+18,gy],[cx-bw-18,gy]];var sTop=EP(cx,by,bw+12,8);LY(s,sol,sTop,0);LY(s,sol,stump,0);clipIn(s,hatch(stump,2.2,90),stump);
  // a stack of riven shingles, chips on the ground, the woodpile behind, trees
  var sx=cx+f*RR(R,90,108);sx=Math.max(40,Math.min(260,sx));for(var k=0;k<7;k++){var y=gy-4-k*5,o=(k%2)*4;var sh=[[sx-34+o,y],[sx+34+o,y-2],[sx+34+o,y-6],[sx-34+o,y-4]];LY(s,sol,sh,0);}
  for(var c=0;c<RI(R,10,14);c++){var px=RR(R,cx-80,cx+80),py=gy+RR(R,4,18);LY(s,sol,[[px,py],[px+RR(R,4,8),py-2],[px+RR(R,2,6),py+2]],0);}
  var wp=[];var wx=cx-f*RR(R,70,90);for(var r=0;r<2;r++)for(var q=0;q<4-r;q++){var lx=wx-40+q*16+r*8,ly=gy-30-r*14;wp.push(EP(lx,ly,7,7));}wp.forEach(function(P){var c2=P.reduce(function(a,p){return [a[0]+p[0]/P.length,a[1]+p[1]/P.length];},[0,0]);LY(s,sol,P,0);s.push(spiral(c2[0],c2[1],1,5,2,0));});
  forestBG(s,R,bg,sol,gy);return s;});

S('Hand quern grinding grain',['Stone on Stone','Turning the Upper','Flour at the Rim','Kitchen Floor Mill','Grain in the Eye'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),ty=RR(R,150,156),f=sgn(R);
  // two round stones: the upper with its feed eye and a wooden handle, the lower on a cloth, flour drifting at the rim
  var r=RR(R,62,70),hy=ty-26;
  var hd=[cx+f*r*0.6,hy-12];var ht=tube([[hd[0],hd[1]],[hd[0]+f*4,hd[1]-44]],function(u){return 4-u;});LY(s,sol,ht.P,0);clipIn(s,hatch(ht.P,1.4,90),ht.P);
  var eye=EP(cx,hy-12,12,4);LY(s,sol,eye,0);H(s,EP(cx,hy-12,9,3),0.9,0);var gr=[];for(var k=0;k<9;k++){var x=cx+RR(R,-10,10),y=hy-12+RR(R,-3,2);gr.push(EP(x,y,1.6,1).concat([[x+1.6,y]]));}A(s,gr);
  var top=EP(cx,hy-12,r,r*0.26);LY(s,sol,top,0);var pk=[];for(var k2=0;k2<26;k2++){var a=R()*TAU,rr=RR(R,18,r-6),x2=cx+Math.cos(a)*rr,y2=hy-12+Math.sin(a)*rr*0.26;pk.push([[x2,y2],[x2+1.4,y2+0.6]]);}clipIn(s,pk,top,[eye]);
  var up=[[cx-r,hy-12],[cx-r,hy+6]].concat(arc(cx,hy+6,r,r*0.26,PI,0)).concat([[cx+r,hy-12]]);LY(s,sol,up,0);clipIn(s,hatch(up,3,90),up,[RP(cx-r,0,cx+r*0.4,300)]);
  var lo=[[cx-r-4,hy+8],[cx-r-4,hy+24]].concat(arc(cx,hy+24,r+4,r*0.27,PI,0)).concat([[cx+r+4,hy+8]]);LY(s,sol,lo,0);clipIn(s,hatch(lo,2.6,90),lo,[RP(cx-r-4,0,cx+r*0.5,300)]);
  var fl=[[cx-r-30,ty+12]].concat(arc(cx,ty+12,r+30,r*0.36,PI,0)).concat(arc(cx,ty+10,r+8,r*0.26,0,PI));LY(s,sol,fl,0);var fd=[];for(var j=0;j<30;j++){var a2=R()*PI,x3=cx+Math.cos(a2)*RR(R,r+10,r+26),y3=ty+12+Math.sin(a2)*RR(R,6,20);fd.push(EP(x3,y3,0.9,0.6).concat([[x3+0.9,y3]]));}clipIn(s,fd,fl);
  // a basket of grain, a wooden scoop, a sack, the cloth and the tiled floor
  var bk=[cx-f*RR(R,104,116),ty-10];bk[0]=Math.max(30,Math.min(270,bk[0]));var bs=[[bk[0]-24,bk[1]-20],[bk[0]+24,bk[1]-20],[bk[0]+18,bk[1]+14],[bk[0]-18,bk[1]+14]];LY(s,sol,EP(bk[0],bk[1]-20,24,6),0);LY(s,sol,bs,0);var wv=[];for(var y4=bk[1]-16;y4<bk[1]+14;y4+=4)wv.push(zz(bk[0]-24,bk[0]+24,y4,y4+4,4));clipIn(s,wv,bs);
  var sk=[cx+f*RR(R,104,116),ty-16];sk[0]=Math.max(30,Math.min(270,sk[0]));var sack=blob([[sk[0]-20,sk[1]+26],[sk[0]-22,sk[1]-6],[sk[0]-8,sk[1]-30],[sk[0]+8,sk[1]-30],[sk[0]+22,sk[1]-6],[sk[0]+20,sk[1]+26]],5);LY(s,sol,sack,0);clipIn(s,[zz(sk[0]-24,sk[0]+24,sk[1]-30,sk[1]+28,3)],sack);s.push([[sk[0]-10,sk[1]-22],[sk[0]+10,sk[1]-22]]);
  var w=[];room(w,R,ty-6,[],'tiles');behind(s,w,sol);return s;});

S('Mandoline slicer and cucumbers',['Paper-Thin Rounds','Mind Your Fingers','Slices Falling','Blade and Guard','Salad in a Minute'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),ty=RR(R,150,156),f=sgn(R);
  function X(x){return cx+f*(x-150);}function XP(P){return P.map(function(p){return [X(p[0]),p[1]];});}
  // the slicer leaning on its leg: a long flat deck seen side-on, the blade gap, the hand guard gripping a cucumber
  var d0=[60,ty-6],d1=[230,ty-86];var dir=[(d1[0]-d0[0]),(d1[1]-d0[1])],L=Math.hypot(dir[0],dir[1]);dir=[dir[0]/L,dir[1]/L];var nrm=[dir[1],-dir[0]];
  function P(t,o){return [X(d0[0]+dir[0]*t+nrm[0]*o),d0[1]+dir[1]*t+nrm[1]*o];}
  var gd=[P(118,4),P(150,4),P(150,26),P(118,26)];var knob=[P(130,26),P(138,26),P(138,40),P(130,40)];LY(s,sol,knob,0);LY(s,sol,EP(P(134,44)[0],P(134,44)[1],8,4),0);LY(s,sol,gd,0);clipIn(s,[zz(0,300,0,200,3)],gd);
  var cuc=[P(104,6),P(166,6),P(166,24),P(104,24)];var cuP=blob(cuc,4);LY(s,sol,cuP,0);clipIn(s,hatch(cuP,2.2,Math.atan2(dir[1],dir[0])*57*f),cuP);
  var deck=[P(0,0),P(L,0),P(L,-6),P(0,-6)];var gap=[P(78,0.5),P(88,0.5),P(88,-6.5),P(78,-6.5)];
  LY(s,sol,gap,0);LS(s,sol,[P(78,0),P(88,-3)]);LY(s,sol,deck,0);clipIn(s,[[P(0,-3),P(L,-3)]],deck,[gap]);
  LS(s,sol,[P(L-10,-6),[X(d1[0]-6),ty+30]]);LS(s,sol,[P(L-14,-6),[X(d1[0]-10),ty+30]]);
  // slices falling from the blade into a bowl, the cut cucumber and whole one on the board, tiles
  var fall=P(84,-10);for(var k=0;k<3;k++){var c=[fall[0]+f*RR(R,-6,6),fall[1]+10+k*10];LY(s,sol,EP(c[0],c[1],5,2),0);}
  var bw=[fall[0]+f*4,ty+30];var sl=[];for(var j=0;j<RI(R,8,11);j++){var sx=bw[0]+RR(R,-30,30),sy=bw[1]-RR(R,12,18);sl.push(EP(sx,sy,6,2.4));}sl.forEach(function(Q){LY(s,sol,Q,0);});LY(s,sol,EP(bw[0],bw[1]-12,38,6),0);var bowl=[[bw[0]-38,bw[1]-12]].concat(arc(bw[0],bw[1]-12,38,24,0,PI).reverse());LY(s,sol,bowl,0);clipIn(s,hatch(bowl,2.4,f*40),bowl);
  var wc=[X(RR(R,18,34)),ty+34];var whole=lens([wc[0]-26,wc[1]],[wc[0]+26,wc[1]-4],8);LY(s,sol,whole,0);clipIn(s,hatch(whole,2.2,10),whole);
  for(var j2=0;j2<4;j2++){var lx=X(RR(R,230,280)),ly=ty+RR(R,30,42);var Q=EP(lx,ly,6,2.6);LY(s,sol,Q,0);s.push(circle(lx,ly,3).map(function(p){return [p[0],ly+(p[1]-ly)*0.4];}));}
  var bd=[[14,ty+20],[286,ty+20],[292,ty+46],[8,ty+46]];LY(s,sol,bd,0);clipIn(s,[rows(8,292,ty+24,ty+46,4)],bd);
  var t=[];tableS(t,R,ty+46,'tiles');behind(s,t,sol);return s;});

S('Garlic press with cloves',['Squeeze and Scrape','Crushed Not Chopped','Three Cloves Peeled','Kitchen Lever','Pungent Morning'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),ty=RR(R,142,148),f=sgn(R);
  function X(x){return cx+f*(x-150);}function XP(P){return P.map(function(p){return [X(p[0]),p[1]];});}
  // side view, open: the hinge, the lower handle with its perforated cup, the upper handle with the plunger lifted above the cup
  var hg=[X(70),ty-34];
  var up=tube(XP([[70,ty-34],[130,ty-70],[230,ty-96]]),function(u){return 6-u*2;});
  var plunger=XP([[94,ty-46],[118,ty-46],[118,ty-40],[94,ty-40]]);var pst=XP([[103,ty-52],[109,ty-52],[109,ty-46],[103,ty-46]]);
  LY(s,sol,plunger,0);LY(s,sol,pst,0);LY(s,sol,EP(hg[0],hg[1],5,5),0);LY(s,sol,up.P,0);clipIn(s,[rows(0,300,ty-104,ty-30,2.6)],up.P,[]);
  var cup=XP([[88,ty-34],[124,ty-34],[122,ty-8],[90,ty-8]]);var clove=XP([[96,ty-38],[106,ty-46],[116,ty-38]]);LY(s,sol,clove,0);
  LY(s,sol,cup,0);clipIn(s,hatch(cup,1.6,90),cup);var bot=EP(X(106),ty-8,16,3);var dots=[];for(var k=0;k<8;k++)dots.push([[X(92)+k*f*4,ty-6],[X(92)+k*f*4,ty-2]]);A(s,dots);
  var mash=scallop(X(106),ty-2,10,3,6,0.3);mash.pop();LY(s,sol,mash,1,0);
  var low=tube(XP([[124,ty-20],[180,ty-18],[250,ty-14]]),function(u){return 6-u*1.5;});LY(s,sol,low.P,0);clipIn(s,hatch(low.P,1.8,0),low.P);LS(s,sol,XP([[70,ty-34],[88,ty-22]]));
  // a head of garlic, loose cloves, papery skins, a spoon of crushed garlic
  var gh=[X(RR(R,230,250)),ty+34];var cl=[];for(var c=0;c<5;c++){var a=-PI*0.9+c*PI*0.2,p=[gh[0]+Math.cos(a)*14,gh[1]-4+Math.sin(a)*8];cl.push(quad([gh[0],gh[1]+14],p,[gh[0],gh[1]-26],10));}
  var head=[[gh[0]-24,gh[1]+4]].concat(arc(gh[0],gh[1],24,18,PI,TAU*0.999)).concat([[gh[0]+24,gh[1]+4],[gh[0]+6,gh[1]+16],[gh[0]-6,gh[1]+16]]);
  LY(s,sol,[[gh[0]-2,gh[1]-18],[gh[0]-1,gh[1]-30],[gh[0]+2,gh[1]-30],[gh[0]+3,gh[1]-18]],0);LY(s,sol,head,0);clipIn(s,cl,head);
  for(var j=0;j<3;j++){var lx=X(RR(R,140,200)),ly=ty+RR(R,30,46);var Q=[[lx-8,ly+4]].concat(quad([lx-8,ly+4],[lx-6,ly-10],[lx+8,ly-12],8)).concat(quad([lx+8,ly-12],[lx+4,ly+2],[lx-8,ly+4],8));LY(s,sol,Q,0);s.push(quad([lx-4,ly+2],[lx,ly-6],[lx+6,ly-10],6));}
  var sp=[X(RR(R,40,60)),ty+26];var bowl=EP(sp[0],sp[1],18,7);var m2=scallop(sp[0],sp[1]-3,10,4,7,0.2);m2.pop();LY(s,sol,m2,0);clipIn(s,hatch(m2,1.2,30),m2);LY(s,sol,bowl,0);LY(s,sol,tube([[sp[0]-f*18,sp[1]],[sp[0]-f*50,sp[1]-4]],function(){return 2.6;}).P,0);
  var bd=rrect(16,ty+8,284,ty+56,10);LY(s,sol,bd,0);clipIn(s,[rows(16,284,ty+12,ty+54,4.2)],bd);
  wallT(s,R,ty+8,sol);return s;});

S('Babka on a board',['Chocolate Swirl Loaf','Twisted and Glazed','Sliced at the End','Sunday Bake','Ribbons of Cocoa'],function(R){
  var s=[],sol=[],cx=RR(R,135,160),ty=RR(R,128,136),f=sgn(R);
  // a twisted loaf: braided top ridges, the cut end showing the swirled layers, two slices fallen forward
  var L=RR(R,74,82),H2=RR(R,40,46),ex=cx+f*L;
  var sl=[[ex+f*30,ty+18],[ex+f*66,ty+26]];sl.forEach(function(c,i){var P=rrect(c[0]-14,c[1]-30,c[0]+14,c[1]+6,8);P=rot(P,c[0],c[1],f*(0.25+i*0.2));LY(s,sol,P,0);var sw=[];for(var k=0;k<5;k++){sw.push(rot(quad([c[0]-12,c[1]-24+k*6],[c[0]+RR(R,-6,6),c[1]-30+k*8],[c[0]+12,c[1]-22+k*6],8),c[0],c[1],f*(0.25+i*0.2)));}clipIn(s,sw,P);});
  var face=rrect(ex-f*2-22,ty-H2-6,ex-f*2+22,ty+4,12);var swirl=[];for(var k2=0;k2<6;k2++){swirl.push(quad([ex-20,ty-H2+2+k2*7],[ex+RR(R,-14,14),ty-H2-4+k2*8],[ex+20,ty-H2+4+k2*7],10));}
  var crust=[[cx-f*L,ty]].concat(cubic([cx-f*L,ty],[cx-f*L,ty-H2*1.3],[ex,ty-H2*1.4],[ex,ty-H2*0.2],30)).concat([[ex,ty]]);
  LY(s,sol,face,0);clipIn(s,swirl,face);clipIn(s,hatch(face,2.6,45),face,[]);
  LY(s,sol,crust,0);var tw=[];for(var k3=0;k3<9;k3++){var x=cx-f*L+f*k3*(L*2/9);tw.push(cubic([x,ty],[x+f*6,ty-H2*0.8],[x+f*20,ty-H2*1.1],[x+f*26,ty-H2*0.9],10));}clipIn(s,tw,crust);clipIn(s,hatch(crust,2,f*-40),crust,[RP(0,0,300,ty-H2*0.5)]);
  var gl=[];for(var k4=0;k4<6;k4++){var x2=cx+RR(R,-L*0.8,L*0.6)*f;gl.push([[x2,ty-H2*1.05],[x2+RR(R,-2,2),ty-H2*0.6]]);}A(s,gl);
  // the bread knife across the board, crumbs, the board with a handle, the counter and tiles
  var kn=[[cx-f*60,ty+30],[cx+f*20,ty+40]];LY(s,sol,lens(kn[0],kn[1],4),0);s.push(zz(Math.min(kn[0][0],kn[1][0])+4,Math.max(kn[0][0],kn[1][0])-4,ty+31,ty+36,2).slice(0,0));var kh=tube([kn[0],[kn[0][0]-f*30,kn[0][1]-4]],function(){return 3.4;});LY(s,sol,kh.P,1.4,0);
  for(var c=0;c<RI(R,8,12);c++){var px=ex+f*RR(R,0,60),py=ty+RR(R,28,44);s.push(EP(px,py,1.2,0.8).concat([[px+1.2,py]]));}
  var bd=rrect(18,ty+4,282,ty+50,12);var bh=f>0?RP(4,ty+18,18,ty+30):RP(282,ty+18,296,ty+30);LY(s,sol,bh,0);LY(s,sol,bd,0);clipIn(s,[rows(18,282,ty+10,ty+48,5)],bd);
  var t=[];tableS(t,R,ty+50,'tiles');behind(s,t,sol);return s;});

S('Shakshuka in a pan',['Eggs in Red Sauce','Straight from the Pan','Breakfast for Four','Cumin and Peppers','Bread for Dipping'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),cy=RR(R,108,116),f=sgn(R);
  // seen from above at an angle: the skillet with eggs nested in tomato sauce, herbs scattered, a handle
  var rx=RR(R,92,100),ry=rx*0.52;
  var eggs=[];for(var k=0;k<RI(R,4,5);k++){var a=k*TAU/5+R()*0.4,c=[cx+Math.cos(a)*rx*0.45,cy+Math.sin(a)*ry*0.45];eggs.push(c);}
  eggs.forEach(function(c){var y=EP(c[0],c[1],7,4.4);LY(s,sol,y,0);clipIn(s,hatch(y,1.1,0),y,[EP(c[0]-2,c[1]-1.5,2,1.2)]);var w=scallop(c[0],c[1],17,9.5,7,0.12);w.pop();LY(s,sol,w,0);});
  for(var h=0;h<RI(R,10,14);h++){var x=cx+RR(R,-rx*0.7,rx*0.7),y2=cy+RR(R,-ry*0.6,ry*0.6);LS(s,sol,leafStar(x,y2,3,R()*6));}
  var sauce=EP(cx,cy,rx*0.88,ry*0.84);LY(s,sol,sauce,0);var bub=[];for(var b=0;b<26;b++){var t=R()*TAU,r=Math.sqrt(R())*0.85,bx=cx+Math.cos(t)*rx*0.85*r,by=cy+Math.sin(t)*ry*0.8*r;bub.push(EP(bx,by,RR(R,1.4,2.6),RR(R,1,1.6)).concat([[bx+1.6,by]]));}clipIn(s,bub,sauce);clipIn(s,hatch(sauce,3.4,f*25),sauce,bub.map(function(B){return B.slice(0,-1);}));
  var rim=EP(cx,cy,rx,ry);LY(s,sol,rim,0);var side=[[cx-rx,cy]].concat(arc(cx,cy+10,rx,ry,PI,0)).concat([[cx+rx,cy]]);LY(s,sol,side,0);clipIn(s,hatch(side,3.2,90),side,[RP(cx-rx,0,cx,300),EP(cx,cy,rx,ry)]);
  var hd=tube([[cx+f*rx*0.98,cy+4],[cx+f*(rx+60),cy+14]],function(u){return 5-u;});var hdP=hd.P.map(function(p){return [Math.max(4,Math.min(296,p[0])),p[1]];});LY(s,sol,hdP,0);clipIn(s,hatch(hdP,1.8,0),hdP);
  // torn bread, a small bowl of herbs, a folded napkin, wooden table
  var br=[cx-f*RR(R,110,124),cy+56];br[0]=Math.max(30,Math.min(270,br[0]));var bread=blob([[br[0]-26,br[1]+6],[br[0]-20,br[1]-10],[br[0]+16,br[1]-14],[br[0]+28,br[1]],[br[0]+10,br[1]+12]],5);LY(s,sol,bread,0);clipIn(s,hatch(bread,2.4,30),bread,[EP(br[0]+4,br[1]-2,16,7)]);
  var bw=[cx+f*RR(R,40,60),cy+ry+30];LY(s,sol,EP(bw[0],bw[1]-6,16,5),0);var bwl=[[bw[0]-16,bw[1]-6]].concat(arc(bw[0],bw[1]-6,16,12,PI,0));LY(s,sol,bwl,1.6,90);
  var nap=[[cx-f*120,cy-70],[cx-f*70,cy-80],[cx-f*60,cy-50],[cx-f*110,cy-40]].map(function(p){return [Math.max(5,Math.min(295,p[0])),p[1]];});LY(s,sol,nap,0);clipIn(s,[zz(0,300,cy-90,cy-30,6)],nap);
  behind(s,[rows(4,296,6,194,RR(R,8,10))],sol);var kn=[];for(var k2=0;k2<RI(R,4,6);k2++){var y3=RR(R,10,190);kn.push([[4,y3],[296,y3+RR(R,-2,2)]]);}behind(s,kn.slice(0,0),sol);return s;});

S('Cup-and-ball toy',['Catch on the Spike','Wooden Kendama Cousin','String and Swing','One More Try','Turned Maple'],function(R){
  var s=[],sol=[],cx=RR(R,130,150),ty=RR(R,160,166),f=sgn(R);
  // a hand-turned cup on a long handle held upright in a block; the ball swinging up on its string toward the cup
  var top=ty-136,cr=28;
  var rim=EP(cx,top,cr,7);var cup=[[cx-cr,top]].concat(arc(cx,top,cr,32,0,PI).reverse());
  var hdl=[[cx-7,top+30],[cx-6,ty-52],[cx-12,ty-40],[cx-12,ty-20],[cx+12,ty-20],[cx+12,ty-40],[cx+6,ty-52],[cx+7,top+30]];
  LY(s,sol,EP(cx,top,20,4.6),0);H(s,EP(cx,top+1,16,3),1.2,0);LY(s,sol,rim,0);LY(s,sol,cup,0);clipIn(s,hatch(cup,2.2,f*60),cup,[RP(cx-f*40,0,cx,300)]);clipIn(s,[[[cx-26,top+12],[cx+26,top+12]],[[cx-18,top+22],[cx+18,top+22]]],cup);
  LY(s,sol,hdl,0);clipIn(s,[rows(cx-12,cx+12,ty-48,ty-22,3.6)],hdl);clipIn(s,hatch(hdl,2,90),hdl,[RP(cx-14,0,cx+f*2,300)]);
  var bc=[cx+f*RR(R,84,100),top+RR(R,-6,14)];var hole=EP(bc[0]-f*6,bc[1]+8,3.4,3.4);var ball=EP(bc[0],bc[1],19,19);LY(s,sol,hole,0.9,0);LY(s,sol,ball,0);clipIn(s,[spiral(bc[0],bc[1],2,17,5,0)],ball,[hole,EP(bc[0]+f*6,bc[1]-6,6,5)]);
  LS(s,sol,curve([[cx+f*6,top+40],[cx+f*34,top+70],[bc[0]-f*8,bc[1]+50],[bc[0]-f*6,bc[1]+19]],6));
  for(var k=0;k<3;k++)s.push(arc(cx,top+40,70+k*10,80+k*10,f>0?-PI*0.42:-PI*0.58-0.4,f>0?-PI*0.42+0.4:-PI*0.58));
  // the base block, a wooden box of toys with a spinning top and a yo-yo beside, shelf and wall
  var st=[[cx-34,ty-20],[cx+34,ty-20],[cx+38,ty],[cx-38,ty]];LY(s,sol,st,0);clipIn(s,[rows(cx-38,cx+38,ty-16,ty,3)],st);
  var bx=cx-f*RR(R,96,108);bx=Math.max(50,Math.min(250,bx));var lid=[[bx-40,ty-46],[bx+40,ty-46],[bx+50,ty-58],[bx-30,ty-58]];
  var top2=[bx+RR(R,-14,0),ty-62];LY(s,sol,[[top2[0]-14,top2[1]],[top2[0],top2[1]+16],[top2[0]+14,top2[1]]].concat(arc(top2[0],top2[1],14,5,0,-PI).slice(1)),1.6,90);LY(s,sol,RP(top2[0]-2,top2[1]-14,top2[0]+2,top2[1]-4),0);
  LY(s,sol,lid,0);var box=RP(bx-40,ty-46,bx+40,ty);LY(s,sol,box,0);clipIn(s,[rows(bx-40,bx+40,ty-42,ty,5)],box);s.push(rect(bx-12,ty-30,bx+12,ty-20));
  var yy=[cx+f*RR(R,70,90),ty-14];yy[0]=Math.max(20,Math.min(280,yy[0]));LY(s,sol,EP(yy[0],yy[1],14,14),0);s.push(circle(yy[0],yy[1],5));s.push(circle(yy[0],yy[1],10));
  wallT(s,R,ty,sol);return s;});

S('Bentwood chair',['Steam-Bent Beech','Café Classic','Six Pieces and a Few Screws','Curves by the Window','Hoop and Spindle'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),fy=RR(R,176,182),f=sgn(R);
  // the bentwood loops: a hoop back, a round caned seat, splayed legs and the leg ring; a coat over the back
  var sy=fy-64,sr=RR(R,36,40);
  var seat=EP(cx,sy,sr,sr*0.32);var cane=[];for(var k=-sr;k<sr;k+=4){cane.push([[cx+k,sy-sr*0.32],[cx+k+10,sy+sr*0.32]]);cane.push([[cx+k+10,sy-sr*0.32],[cx+k,sy+sr*0.32]]);}
  var lp=[[-0.8,1],[0.8,1],[-0.4,0.6],[0.5,0.6]];
  var backs=[];[-1,1].forEach(function(d){backs.push(curve([[cx+d*sr*0.8,sy+2],[cx+d*sr*0.9,sy-40],[cx+d*sr*0.6,sy-86],[cx,sy-100]],6));});
  var hoopOut=backs[0].concat(backs[1].slice().reverse());var hoopIn=curve([[cx-sr*0.55,sy-6],[cx-sr*0.6,sy-50],[cx-sr*0.35,sy-80],[cx,sy-88],[cx+sr*0.35,sy-80],[cx+sr*0.6,sy-50],[cx+sr*0.55,sy-6]],6);
  var inner=curve([[cx-sr*0.3,sy-6],[cx-sr*0.36,sy-46],[cx-sr*0.1,sy-64],[cx+sr*0.1,sy-64],[cx+sr*0.36,sy-46],[cx+sr*0.3,sy-6]],6);
  LY(s,sol,seat,0);s.push(EP(cx,sy,sr-4,sr*0.32-2).concat([[cx+sr-4,sy]]));clipIn(s,cane,EP(cx,sy,sr-4,sr*0.32-2));
  var apron=[[cx-sr,sy]].concat(arc(cx,sy+6,sr,sr*0.32,PI,0)).concat([[cx+sr,sy]]);LY(s,sol,apron,0);
  LS(s,sol,hoopOut);LS(s,sol,hoopIn);LS(s,sol,inner);LS(s,sol,inner.map(function(p){return [p[0]+2.4,p[1]];}));
  var legs=[[-0.7,-1.3],[0.7,1.3],[-0.3,-0.6],[0.35,0.7]];legs.forEach(function(l){var top=[cx+l[0]*sr,sy+6],bot=[cx+l[1]*sr*0.62,fy];LS(s,sol,[top,bot]);LS(s,sol,[[top[0]+2.6,top[1]],[bot[0]+2.6,bot[1]]]);});
  s.push(EP(cx,fy-26,sr*0.72,sr*0.2).concat([[cx+sr*0.72,fy-26]]));
  // a coat hung on the back, a café table with a cup, the window, the floor
  var ct=[cx+f*RR(R,84,100),fy];ct[0]=Math.max(40,Math.min(260,ct[0]));LY(s,sol,EP(ct[0],ct[1]-72,6,2),0);LY(s,sol,[[ct[0]-6,ct[1]-74],[ct[0]-5,ct[1]-84],[ct[0]+5,ct[1]-84],[ct[0]+6,ct[1]-74]],0);LY(s,sol,EP(ct[0],ct[1]-64,34,7),0);
  LY(s,sol,RP(ct[0]-3,ct[1]-62,ct[0]+3,ct[1]-4),1.2,90);LY(s,sol,[[ct[0]-20,ct[1]],[ct[0],ct[1]-8],[ct[0]+20,ct[1]]],0);
  var wx=cx-f*RR(R,100,110);wx=Math.max(40,Math.min(260,wx));var wn=RP(wx-30,fy-160,wx+30,fy-80);var w=[];room(w,R,fy,[],'stripes');behind(s,w,sol.concat([wn]));s.push(rect(wx-30,fy-160,wx+30,fy-80));s.push([[wx,fy-160],[wx,fy-80]]);s.push([[wx-30,fy-120],[wx+30,fy-120]]);
  var cur=[];for(var k2=0;k2<3;k2++)cur.push(quad([wx-34-k2*3,fy-164],[wx-40-k2*4,fy-120],[wx-34-k2*2,fy-76],8));A(s,cur);return s;});

S('Sundew with a fly',['Sticky Dew, Sweet Trap','Tentacles Closing','Glistening Bog Plant','Caught in the Morning','Drops on Red Hairs'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),gy=RR(R,176,182),f=sgn(R);
  // a rosette of spoon-shaped leaves on stalks, each fringed with tentacles tipped with dew; one leaf curling round a fly
  var n=RI(R,6,8),lv=[];for(var k=0;k<n;k++){var a=-PI+0.25+k*(PI-0.5)/(n-1)+RR(R,-0.08,0.08),L=RR(R,90,120);lv.push([a,L]);}
  lv.sort(function(p,q){return Math.abs(q[0]+PI/2)-Math.abs(p[0]+PI/2);});
  var flyLeaf=Math.floor(n/2);
  lv.forEach(function(q,i){var a=q[0],L=q[1],tip=[cx+Math.cos(a)*L,gy+Math.sin(a)*L*0.95],b=[cx+Math.cos(a)*L*0.45,gy+Math.sin(a)*L*0.45];
    var pad=lens(b,tip,13);var tent=[],m=pad.length;for(var j=0;j<m;j+=2){var p=pad[j],dx=p[0]-(b[0]+tip[0])/2,dy=p[1]-(b[1]+tip[1])/2,l=Math.hypot(dx,dy)||1,e=[p[0]+dx/l*8,p[1]+dy/l*8];tent.push(p,e,p);tent.push();}
    LS(s,sol,tent);var dew=[];for(var j2=0;j2<m;j2+=4){var p2=pad[j2],dx2=p2[0]-(b[0]+tip[0])/2,dy2=p2[1]-(b[1]+tip[1])/2,l2=Math.hypot(dx2,dy2)||1;dew.push(circle(p2[0]+dx2/l2*9.5,p2[1]+dy2/l2*9.5,1.6));}A(s,dew);
    if(i===flyLeaf){var fc=lerp(b,tip,0.6);LY(s,sol,EP(fc[0],fc[1]-3,4,2.6),1,0);[-1,1].forEach(function(d){LY(s,sol,rot(lens([fc[0],fc[1]-4],[fc[0]+d*12,fc[1]-10],3.2),fc[0],fc[1],0),0);});LY(s,sol,EP(fc[0]+4,fc[1]-3,2,2),0.8,0);}
    LY(s,sol,pad,0);clipIn(s,hatch(pad,1.8,a*57+90),pad);LS(s,sol,[[cx,gy],b]);LS(s,sol,[[cx+2,gy],[b[0]+2,b[1]]]);});
  // a flower stalk rising with buds, moss and pebbles, a bog pool
  var fs=curve([[cx+f*4,gy],[cx+f*10,gy-80],[cx+f*20,gy-150]],8);LS(s,sol,fs);for(var b2=0;b2<4;b2++){var p3=fs[fs.length-1-b2*5];LY(s,sol,EP(p3[0]+f*4,p3[1]+2,3,4),0.9,0);}
  var moss=[];for(var x=8;x<292;x+=5)moss.push([x,gy],[x+2,gy-RR(R,3,6)],[x+4,gy]);LS(s,sol,moss);
  var pool=[[4,gy+4],[296,gy+4],[296,196],[4,196]];behind(s,[waterS(R,4,296,gy+8,195,5,1)],sol);
  behind(s,[rows(4,296,8,gy-6,RR(R,6.5,7.5))],sol);return s;});

S('Glass terrarium',['A Garden Under Glass','Moss, Fern and Pebbles','Its Own Weather','Tiny Forest on a Sill','Condensation Morning'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),ty=RR(R,160,166),f=sgn(R);
  // a domed glass case on a wooden base: fern, moss mounds, a stone, a little mushroom, condensation drops
  var w=RR(R,70,78),h=RR(R,100,110),top=ty-h;
  var base=RP(cx-w-8,ty-10,cx+w+8,ty);var inside=[[cx-w,ty-10],[cx-w,top+40]].concat(arc(cx,top+40,w,40,PI,TAU).slice(1)).concat([[cx+w,ty-10]]);
  var soil=[[cx-w,ty-10],[cx-w,ty-30]].concat(curve([[cx-w,ty-30],[cx-30,ty-38],[cx+20,ty-32],[cx+w,ty-40]],6)).concat([[cx+w,ty-10]]);
  var drops=[];for(var k=0;k<14;k++){var a=PI+R()*PI,rr=RR(R,0.7,0.95),x=cx+Math.cos(a)*w*rr,y=top+40+Math.sin(a)*40*rr;if(y>ty-50)continue;drops.push(EP(x,y,1.4,2));}drops.forEach(function(P){LY(s,sol,P,0);});
  var mu=[cx+f*30,ty-36];LY(s,sol,[[mu[0]-10,mu[1]-10]].concat(arc(mu[0],mu[1]-10,10,8,PI,TAU).slice(1)),1.4,0);LY(s,sol,RP(mu[0]-2,mu[1]-10,mu[0]+2,mu[1]),0);
  var fx=cx-f*20;for(var fr=0;fr<6;fr++){var a2=-PI/2+(fr-2.5)*0.36,e=[fx+Math.cos(a2)*RR(R,46,60),ty-34+Math.sin(a2)*RR(R,46,60)];LS(s,sol,fern([fx,ty-34],[lerp([fx,ty-34],e,0.5)[0]-f*4,lerp([fx,ty-34],e,0.5)[1]],e,40));}
  var st=blob([[cx+f*48,ty-30],[cx+f*54,ty-44],[cx+f*66,ty-44],[cx+f*70,ty-30]],4);LY(s,sol,st,1.8,40);
  for(var m=0;m<3;m++){var mc=[cx+RR(R,-w*0.7,w*0.7),ty-34];var mo=[[mc[0]-14,mc[1]+2]].concat(arc(mc[0],mc[1]+2,14,8,PI,TAU).slice(1));LY(s,sol,mo,0);s.push(scallopOutline(mo.slice(1,-1)));}
  LY(s,sol,soil,0);var ly=[];for(var y=ty-28;y<ty-10;y+=4)ly.push(wave(cx-w,cx+w,y,1,14,R()*6));clipIn(s,ly,soil);var peb=[];for(var p=0;p<10;p++){var px=cx+RR(R,-w+6,w-6),py=ty+RR(R,-26,-14);peb.push(EP(px,py,2.4,1.6).concat([[px+2.4,py]]));}clipIn(s,peb,soil);
  var knob=EP(cx,top-4,6,5);LY(s,sol,knob,0);LY(s,sol,inside,0);s.push(arc(cx,top+40,w-8,32,PI*1.15,PI*1.4));s.push([[cx-w+8,top+46],[cx-w+8,ty-60]]);
  LY(s,sol,base,0);clipIn(s,[rows(cx-w-8,cx+w+8,ty-7,ty,2.4)],base);
  // a windowsill with a pot plant and the view of rooftops beyond
  var pp=[cx-f*RR(R,110,120),ty];pp[0]=Math.max(26,Math.min(274,pp[0]));var pot=[[pp[0]-14,ty-24],[pp[0]+14,ty-24],[pp[0]+10,ty],[pp[0]-10,ty]];LY(s,sol,pot,1.8,90);for(var l=0;l<5;l++){var a3=-PI/2+(l-2)*0.45;leafB(s,sol,[pp[0],ty-24],[pp[0]+Math.cos(a3)*26,ty-24+Math.sin(a3)*26],5);}
  var t=[];tableS(t,R,ty,'none');var win=[[[4,ty-130],[296,ty-130]],[[150,ty-130],[150,ty]]];A(t,win);var rf=[];var x2=4;while(x2<296){var bw=RR(R,30,50),bh=RR(R,20,50);rf.push([[x2,ty-8],[x2,ty-8-bh],[x2+bw,ty-8-bh],[x2+bw,ty-8]]);x2+=bw;}A(t,rf);A(t,[rows(4,296,ty-126,ty-12,RR(R,7,8))]);behind(s,t,sol);return s;});

S('Coffee roaster drum',['Beans Turning Brown','First Crack','Cooling Tray Spinning','Smoke from the Chimney','Small Batch Morning'],function(R){
  var s=[],sol=[],cx=RR(R,135,160),fy=RR(R,174,180),f=sgn(R);
  // the drum roaster: hopper on top, round faceplate with sight glass and trier, chute dropping beans into the cooling tray
  var dc=[cx+f*10,fy-96],dr=RR(R,30,34);
  var fp=EP(dc[0],dc[1],dr,dr);var sg=EP(dc[0]-f*10,dc[1]-8,7,7);LY(s,sol,sg,0);H(s,EP(dc[0]-f*10,dc[1]-8,5,5),1,0);LY(s,sol,RP(dc[0]+f*6-8,dc[1]-2,dc[0]+f*6+8,dc[1]+3),0);LY(s,sol,tube([[dc[0]+f*14,dc[1]],[dc[0]+f*30,dc[1]+4]],function(){return 2;}).P,0);
  var bolts=[];for(var k=0;k<10;k++){var a=k*TAU/10;bolts.push(circle(dc[0]+Math.cos(a)*(dr-4),dc[1]+Math.sin(a)*(dr-4),1.2));}A(s,bolts);LY(s,sol,fp,0);
  var ch=[[dc[0]-f*4,dc[1]+dr-4],[dc[0]+f*14,dc[1]+dr-4],[dc[0]+f*30,fy-40],[dc[0]+f*16,fy-40]];LY(s,sol,ch,0);
  var tray=[dc[0]+f*30,fy-34],tr=RR(R,40,46);var tP=EP(tray[0],tray[1],tr,tr*0.28);var beans=[];for(var b=0;b<40;b++){var t=R()*TAU,rr=Math.sqrt(R())*0.86,x=tray[0]+Math.cos(t)*tr*rr,y=tray[1]+Math.sin(t)*tr*0.26*rr;beans.push(EP(x,y,2,1.2));}
  beans.forEach(function(P){s.push(P.concat([P[0]]));});LY(s,sol,tP,0);var arms=[];for(var a2=0;a2<4;a2++){var an=a2*PI/2+0.3;arms.push([[tray[0],tray[1]],[tray[0]+Math.cos(an)*tr*0.9,tray[1]+Math.sin(an)*tr*0.25]]);}A(s,arms);
  var tside=[[tray[0]-tr,tray[1]]].concat(arc(tray[0],tray[1]+8,tr,tr*0.28,PI,0)).concat([[tray[0]+tr,tray[1]]]);LY(s,sol,tside,1.4,90);LS(s,sol,[[tray[0]-tr*0.6,tray[1]+12],[tray[0]-tr*0.6,fy]]);LS(s,sol,[[tray[0]+tr*0.6,tray[1]+12],[tray[0]+tr*0.6,fy]]);
  var hop=[[dc[0]-20,dc[1]-dr-36],[dc[0]+20,dc[1]-dr-36],[dc[0]+6,dc[1]-dr-6],[dc[0]-6,dc[1]-dr-6]];LY(s,sol,hop,0);clipIn(s,hatch(hop,2,90),hop,[RP(dc[0]-30,0,dc[0],300)]);
  var body=RP(dc[0]-dr-16,dc[1]-dr-6,dc[0]+dr+16,fy-30);LY(s,sol,body,0);clipIn(s,hatch(body,2.2,90),body,[RP(dc[0]-dr-16,0,dc[0]-dr*0.2,300)]);
  var base=RP(dc[0]-dr-22,fy-30,dc[0]+dr+22,fy);LY(s,sol,base,0);clipIn(s,[rows(dc[0]-dr-22,dc[0]+dr+22,fy-26,fy,4)],base);
  var flue=[[dc[0]-f*(dr+6),dc[1]-dr-6],[dc[0]-f*(dr+6),4]];LS(s,sol,flue);LS(s,sol,[[flue[0][0]-f*8,flue[0][1]],[flue[0][0]-f*8,4]]);
  // sacks of green beans stacked, a scoop, the brick wall of the shop, the floor
  var sx=cx-f*RR(R,96,108);sx=Math.max(30,Math.min(270,sx));for(var q=0;q<3;q++){var c=[sx+(q-1)*30+(q===2?-15:0),fy-16-(q===2?28:0)];var P=blob([[c[0]-17,c[1]+14],[c[0]-18,c[1]-8],[c[0]-6,c[1]-16],[c[0]+6,c[1]-16],[c[0]+18,c[1]-8],[c[0]+17,c[1]+14]],5);LY(s,sol,P,0);clipIn(s,[zz(c[0]-20,c[0]+20,c[1]-16,c[1]+14,3.4)],P,[RP(c[0]-10,c[1]-6,c[0]+10,c[1]+4)]);s.push(rect(c[0]-10,c[1]-6,c[0]+10,c[1]+4));}
  var w=[];floorS(w,R,fy,RI(R,14,18));w.push(brickS(4,6,296,fy-6,RR(R,18,22),RR(R,8,10)));behind(s,w,sol);return s;});

// ---- batch 27 Daily Super Sketch: a natural scene, no buildings, no sky (type 4) ----
MASTER={name:'Rainforest stream',titles:['Under the Green Roof','Where the Water Falls','Buttress and Fern','Mist in the Understory','A Frog on the Stone'],build:function(R){
  var s=[],sol=[],f=sgn(R);
  function X(x){return f>0?x:300-x;}function XP(P){return P.map(function(p){return [X(p[0]),p[1]];});}
  // ---- foreground: broad leaves rising from the lower corners ----
  [[16,196,70,150,16],[30,196,96,168,12],[284,196,236,152,15],[270,196,212,174,11]].forEach(function(q){var b=[X(q[0]),q[1]],t=[X(q[2]),q[3]],L=lens(b,t,q[4]);LY(s,sol,L,0);s.push([b,t]);
    var vn=[],d=1;for(var k=1;k<8;k++){var m=lerp(b,t,k/8),dx=t[0]-b[0],dy=t[1]-b[1],l=Math.hypot(dx,dy),w=q[4]*Math.sin(k/8*PI)*0.95,a=[m[0]-dy/l*w+dx/l*6,m[1]+dx/l*w+dy/l*6],c=[m[0]+dy/l*w+dx/l*6,m[1]-dx/l*w+dy/l*6];if(d>0)vn.push(a,m,c);else vn.push(c,m,a);d=-d;}clipIn(s,[vn],L);});
  // ---- a frog on a stone in the stream ----
  var fr=[X(RR(R,166,180)),RR(R,150,156)];
  s.push(circle(fr[0]+f*6,fr[1]-9,2));LY(s,sol,EP(fr[0]+f*6,fr[1]-9,3.6,3.6),0);var frog=blob([[fr[0]-f*10,fr[1]],[fr[0]-f*8,fr[1]-8],[fr[0]+f*4,fr[1]-11],[fr[0]+f*12,fr[1]-6],[fr[0]+f*10,fr[1]]],4);
  LY(s,sol,[[fr[0]-f*12,fr[1]+1],[fr[0]-f*16,fr[1]-4],[fr[0]-f*6,fr[1]-2]],0);LY(s,sol,frog,1.6,f*30);
  var st0=blob([[fr[0]-24,fr[1]+12],[fr[0]-22,fr[1]],[fr[0],fr[1]-3],[fr[0]+24,fr[1]],[fr[0]+26,fr[1]+12]],4);LY(s,sol,st0,0);H(s,[[fr[0]-24,fr[1]+5],[fr[0]+26,fr[1]+5],[fr[0]+26,fr[1]+12],[fr[0]-24,fr[1]+12]],2,0);
  // ---- boulders lining the stream, each shaded on its lower half ----
  var bl=[[92,146,26,16],[218,136,22,14],[116,110,16,10],[188,104,15,9],[66,172,26,14],[244,166,22,12]];
  bl.forEach(function(b){var c=[X(b[0]),b[1]],P=blob([[c[0]-b[2],c[1]+b[3]*0.6],[c[0]-b[2]*0.8,c[1]-b[3]*0.5],[c[0]-b[2]*0.1,c[1]-b[3]],[c[0]+b[2]*0.7,c[1]-b[3]*0.6],[c[0]+b[2],c[1]+b[3]*0.6]],5);
    LY(s,sol,P,0);H(s,P.filter(function(p){return p[1]>=c[1]-b[3]*0.1;}),2.2,f*20);s.push(scallopOutline(arc(c[0],c[1]-b[3]*0.2,b[2]*0.8,b[3]*0.75,PI*1.15,PI*1.85)));});
  // ---- the waterfall pouring off a ledge under the canopy into a pool ----
  var lipY=RR(R,36,42),fx=X(RR(R,148,158)),fw=RR(R,15,18),poolY=RR(R,84,90);
  var fall=[[fx-fw,lipY],[fx+fw,lipY],[fx+fw+3,poolY],[fx-fw-3,poolY]];var fl=[],d2=1;for(var x=fx-fw+2;x<fx+fw;x+=RR(R,2.6,3.6)){var w2=[];for(var y=lipY+2;y<=poolY-1;y+=2)w2.push([x+0.7*Math.sin(y/5+x),y]);if(d2<0)w2.reverse();A(fl,w2);d2=-d2;}
  var mist=[];for(var m=0;m<4;m++)mist.push(arc(fx,poolY,fw+6+m*5,3+m*1.6,PI*1.02,PI*1.98));
  LY(s,sol,fall,0);s.push(fl);A(s,mist);
  var cliff=[[fx-fw-44,poolY+4],[fx-fw-40,poolY-14],[fx-fw-30,poolY-22],[fx-fw-34,lipY+16],[fx-fw-22,lipY+6],[fx-fw-14,lipY-6],[fx-2,lipY-10],[fx+fw+12,lipY-6],[fx+fw+24,lipY+8],[fx+fw+30,lipY+20],[fx+fw+28,poolY-20],[fx+fw+40,poolY-12],[fx+fw+46,poolY+4]];LY(s,sol,cliff,0);clipIn(s,hatch(cliff,2.4,f*-60),cliff,[RP(fx-fw-4,0,fx+fw+4,300)]);
  var led=[],d3=1;for(var y2=lipY+4;y2<poolY+2;y2+=RR(R,10,13)){var row=[[fx-fw-40,y2],[fx+fw+40,y2+RR(R,-2,2)]];if(d3<0)row.reverse();A(led,row);d3=-d3;}clipIn(s,[led],cliff);
  // ---- the stream winding toward us ----
  var leftB=curve(XP([[150-30,poolY+2],[120,106],[96,132],[52,164],[10,196]]),6),rightB=curve(XP([[150+30,poolY+2],[184,106],[210,128],[252,160],[292,196]]),6);
  var stream=leftB.concat(rightB.slice().reverse());var ws=[];for(var y3=poolY+6;y3<196;y3+=RR(R,5.6,6.6))ws.push(wave(4,296,y3,0.8+(y3-poolY)*0.01,RR(R,12,18)+(y3-poolY)*0.12,R()*6));
  behind(s,[leftB,rightB],sol);clipIn(s,ws,stream,sol);sol.push(stream);
  // ---- tree ferns on the far bank, each a scaly trunk and a crown of fronds ----
  [[232,124,80],[268,146,104]].forEach(function(t){var b=[X(t[0]+RR(R,-4,4)),t[1]],top=[b[0]+f*RR(R,-6,6),b[1]-t[2]];
    for(var k3=0;k3<7;k3++){var a3=-PI+0.3+k3*(PI-0.6)/6,L=RR(R,48,62),e=[top[0]+Math.cos(a3)*L,top[1]+Math.sin(a3)*L*0.55+Math.abs(Math.cos(a3))*18];e=[Math.max(5,Math.min(295,e[0])),Math.max(5,e[1])];LS(s,sol,plume([top,[lerp(top,e,0.5)[0],lerp(top,e,0.5)[1]-6],e],8,3));}
    var tr=tube([b,lerp(b,top,0.5),top],function(u){return 4.6-u*1.4;});LY(s,sol,tr.P,0);clipIn(s,[zz(b[0]-6,b[0]+6,top[1],b[1],3)],tr.P);});
  // ---- the great buttress tree on the near bank, lianas hanging, epiphytes on the bark ----
  var tx=X(RR(R,42,52)),tb=RR(R,150,156),tw=RR(R,16,19);
  for(var l=0;l<3;l++){var lx=X(RR(R,72,128)),ly=RR(R,96,130);var c4=curve([[lx,4],[lx+RR(R,-6,6),ly*0.5],[lx+RR(R,-10,10),ly]],8);LS(s,sol,c4);var e4=c4[c4.length-1];for(var q=0;q<3;q++)LY(s,sol,lens(e4,[e4[0]+RR(R,-10,10),e4[1]+RR(R,7,12)],3),0);}
  for(var e2=0;e2<2;e2++){var ey=RR(R,46,120),ex=tx+f*tw*0.85;for(var q2=0;q2<4;q2++){var a4=-PI/2+(q2-1.5)*0.5;LY(s,sol,lens([ex,ey],[ex+Math.cos(a4)*14*f,ey+Math.sin(a4)*12],3.2),0);}}
  [[-1,44,1],[1,36,0.8],[-1,24,0.6]].forEach(function(q){var root=[tx+q[0]*tw*0.6,tb-q[1]],foot=[tx+q[0]*q[1]*1.2,tb+10*q[2]];var P=[root].concat(quad(root,[foot[0]-q[0]*12,root[1]+q[1]*0.2],foot,10)).concat([[tx+q[0]*tw*0.3,tb+5]]);LY(s,sol,P,2.2,f*80);});
  var trunk=[[tx-tw,tb],[tx-tw*0.8,4],[tx+tw*0.8,4],[tx+tw,tb]];LY(s,sol,trunk,0);var bark=[];for(var bx=tx-tw+2;bx<tx+tw;bx+=RR(R,3.4,4.6)){var col=[];for(var y4=4;y4<=tb;y4+=4)col.push([bx+0.9*Math.sin(y4/9+bx),y4]);bark.push(col);}clipIn(s,[serp(bark)],trunk);
  // ---- the canopy ceiling: leaf clusters across the top ----
  for(var x3=-6;x3<310;x3+=RR(R,32,40)){var cy=RR(R,12,22),P2=scallop(x3,cy,RR(R,20,26),RR(R,10,13),7,0.18);P2.pop();P2=P2.map(function(p){return [Math.max(4,Math.min(296,p[0])),Math.max(4,p[1])];});LY(s,sol,P2,0);H(s,P2.filter(function(p){return p[1]>=cy;}),2.4,RR(R,10,30));}
  // ---- the dim understory behind: slim trunks, ferns on the banks, misty rows ----
  var bg=[];for(var t2=0;t2<RI(R,4,6);t2++){var px=RR(R,10,290),pw=RR(R,4,7);bg.push([[px,4],[px,176],[px+pw,176],[px+pw,4]]);}
  for(var g=0;g<RI(R,2,3);g++){var gx=X(RR(R,60,280)),gy2=RR(R,90,120);bg.push(fern([gx,gy2],[gx+RR(R,-10,10),gy2-14],[gx+RR(R,-26,26),gy2-RR(R,14,24)],26));}
  var bank=[[4,poolY+10],[296,poolY+10],[296,196],[4,196]];HX(bg,[bank,stream],RR(R,4.8,5.6),f*RR(R,20,35));bg.push(rows(4,296,30,poolY+8,RR(R,6.6,7.6)));behind(s,bg,sol);return s;}};

NOTES27="Batch 27 (Dec 7). Review of Dec 5-6 plays: strongest were the Open sewing box Super Sketch (clear compartments, legible for all 20 minutes), oil derrick, tide mill, tollbooth bridge, peonies, orb weaver, market cross, profiteroles and the tombolo. Muddled: brittle star (the rock swallows it), cockchafer lost on its leaf, strangler fig, snow cornice, Battenberg perspective, pasta maker, diabolo. Stiff or sparse: serval, oryx, horse box, clockwork mouse, hawk moth, flounder, soldering iron. Hop cones floated off the bine. Lessons kept: one line, extras touching; behind()/clipIn(); LY front to back; attach leaves to branches; small objects need size and a setting; long slanted hatch, not many short strokes; hatched overlaps fragment into hundreds of tiny strokes and stall the planner (hatch lower halves, or use arcs); small closed spots cost the planner most, so draw them as open curves. Daily Super Sketch: Rainforest stream, a natural scene with no buildings and no sky (type 4); previous two were Open sewing box (type 2) and Saltworks from above (type 3).";

return {number:27,startedOn:"2026-12-07",notes:NOTES27,master:MASTER||undefined,subjects:SUBJ};
})();
