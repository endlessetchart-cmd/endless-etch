// Endless Etch — batch 19. 48 subjects for 2026-11-29 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

// ---- batch 19 chunk A: animals ----
S('Pronghorn',['Fastest on the Sagebrush','White Rump Signal','High Plains Sprinter','Pronged and Watching','Antelope Wind'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),gy=RR(R,176,182),by=gy-RR(R,44,48);
  var head=blob([[cx+d*58,by-74],[cx+d*70,by-82],[cx+d*80,by-74],[cx+d*90,by-62],[cx+d*86,by-56],[cx+d*70,by-58],[cx+d*58,by-62]],4);LY(s,sol,head,0);
  s.push(circle(cx+d*72,by-72,1.6));s.push([[cx+d*84,by-60],[cx+d*88,by-59]]);
  [[-4,0],[5,3]].forEach(function(o){var hx=cx+d*(66+o[0]);s.push([[hx,by-80],[hx+d*o[1],by-96],[hx-d*3,by-106]]);s.push([[hx+d*o[1]*0.6,by-90],[hx+d*(o[1]+6),by-94]]);});
  s.push([[cx+d*62,by-80],[cx+d*56,by-90],[cx+d*60,by-79]]);
  var neck=[[cx+d*30,by-30],[cx+d*56,by-66],[cx+d*68,by-60],[cx+d*46,by-22]];LY(s,sol,neck,0);s.push(zz(Math.min(cx+d*44,cx+d*58),Math.max(cx+d*44,cx+d*58),by-48,by-40,3));
  lg(s,sol,cx+d*30,by-8,gy,5,d*2);lg(s,sol,cx-d*34,by-12,gy,6,-d*4);
  var body=blob([[cx-d*50,by-28],[cx-d*30,by-36],[cx+d*20,by-36],[cx+d*42,by-30],[cx+d*46,by-12],[cx+d*30,by],[cx-d*30,by],[cx-d*52,by-12]],5);LY(s,sol,body,0);
  topH(s,body,by-16,RR(R,1.8,2.2),d*65);s.push(curve([[cx-d*52,by-18],[cx-d*40,by-22],[cx-d*36,by-8],[cx-d*44,by-2]],5));s.push(curve([[cx-d*30,by-10],[cx,by-14],[cx+d*30,by-10]],5));
  lg(s,sol,cx+d*20,by-6,gy-3,4.5,d*3,1.4);lg(s,sol,cx-d*24,by-8,gy-3,5,-d*2,1.4);
  for(var i=0;i<RI(R,4,6);i++){var bx=RR(R,10,290);if(Math.abs(bx-cx)<70)continue;bush(s,sol,R,bx,gy+RR(R,0,6),RR(R,10,18),RR(R,10,16),2.2);}
  return plain2(s,R,bg,sol,gy-RR(R,10,22),RR(R,16,26));});

S('Yak',['Skirt of the High Pass','Butter Tea Country','Horns Over the Snowline','Shaggy at Four Thousand','Slow Climb, Prayer Wind'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),gy=RR(R,178,184),by=gy-RR(R,30,34);
  var head=blob([[cx+d*60,by-50],[cx+d*78,by-54],[cx+d*88,by-40],[cx+d*86,by-24],[cx+d*74,by-20],[cx+d*62,by-30]],4);LY(s,sol,head,0);
  s.push(circle(cx+d*76,by-42,1.8));s.push(fringe(Math.min(cx+d*62,cx+d*86),Math.max(cx+d*62,cx+d*86),by-24,8,3,R));
  horn(s,sol,[[cx+d*66,by-50],[cx+d*50,by-62],[cx+d*52,by-80],[cx+d*62,by-84]],4,1.2,1.2,30);horn(s,sol,[[cx+d*82,by-52],[cx+d*96,by-64],[cx+d*94,by-80],[cx+d*86,by-84]],4,1.2,0);
  lg(s,sol,cx+d*34,by-6,gy,6,d*1);lg(s,sol,cx-d*36,by-6,gy,7,-d*2);
  var body=blob([[cx-d*62,by-38],[cx-d*30,by-50],[cx+d*20,by-66],[cx+d*52,by-56],[cx+d*64,by-30],[cx+d*50,by+4],[cx,by+8],[cx-d*56,by+4],[cx-d*68,by-14]],5);LY(s,sol,body,RR(R,1.9,2.3),d*-70);
  var sk=[];for(var x=cx-62;x<cx+60;x+=3)sk.push([x,interpY(body.filter(function(p){return p[1]>by-10;}).sort(function(a,b){return a[0]-b[0];}),x)]);s.push(fringe(cx-60,cx+58,by+2,RR(R,14,18),3,R));
  var tl=[[cx-d*66,by-30],[cx-d*78,by-10],[cx-d*74,by+10]];s.push(curve(tl,5));s.push(fringe(Math.min(cx-d*80,cx-d*70),Math.max(cx-d*80,cx-d*70),by+8,10,2.5,R));
  lg(s,sol,cx+d*24,by,gy-3,5,d*2,1.4);lg(s,sol,cx-d*26,by,gy-3,6,-d*1,1.4);
  var pk=[[4,gy-50]];for(var x2=4,i=0;x2<=296;x2+=RR(R,30,50),i++)pk.push([x2,gy-RR(R,40,60)-(i%2)*RR(R,20,40)]);pk.push([296,gy-46]);bg.push(pk);H(bg,pk.concat([[296,gy-12],[4,gy-12]]),RR(R,4.5,5.5),RR(R,50,70));
  return snowBG(s,R,bg,sol,gy-RR(R,8,14));});

S('Peregrine falcon on a ledge',['Fastest Thing in the Sky','Cliff Edge Lookout','Moustache of a Hunter','Before the Stoop','Granite Perch'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,135,165),ly=RR(R,150,158);
  var hd=EP(cx+d*6,ly-92,15,14);LY(s,sol,hd,0);var cap=hd.filter(function(p){return p[1]<ly-92||(d>0?p[0]<cx+4:p[0]>cx+8);});H(s,cap,1.2,30);
  s.push(circle(cx+d*12,ly-94,3.2));s.push(circle(cx+d*12,ly-94,1.2));s.push([[cx+d*14,ly-90],[cx+d*10,ly-80],[cx+d*4,ly-76]]);
  var bk=[[cx+d*19,ly-96],[cx+d*27,ly-90],[cx+d*22,ly-84],[cx+d*18,ly-88]];LY(s,sol,bk,0.8,0);
  var body=blob([[cx-d*10,ly-82],[cx+d*16,ly-80],[cx+d*24,ly-56],[cx+d*18,ly-26],[cx+d*6,ly-10],[cx-d*8,ly-12],[cx-d*16,ly-40]],6);LY(s,sol,body,0);
  for(var y=ly-70;y<ly-16;y+=RR(R,5,6))for(var x=cx-8;x<cx+18;x+=6)s.push([[x,y],[x+2,y+2],[x+4,y]]);
  var wing=blob([[cx-d*10,ly-80],[cx-d*20,ly-60],[cx-d*24,ly-24],[cx-d*30,ly+4],[cx-d*14,ly-14],[cx-d*4,ly-40]],5);LY(s,sol,wing,1.6,d*60);
  [-4,6].forEach(function(o){s.push([[cx+o,ly-12],[cx+o,ly],[cx+o-4,ly+2]]);s.push([[cx+o,ly],[cx+o+5,ly+2]]);});
  var cl=[[4,ly],[cx+d*-20,ly],[cx+d*60,ly-2],[cx+d*90,ly+20],[cx+d*96,196],[4,196]];if(d<0)cl=[[296,ly],[cx+20,ly],[cx-60,ly-2],[cx-90,ly+20],[cx-96,196],[296,196]];
  LY(s,sol,cl,0);behind(s,hatch(cl,RR(R,2.6,3.2),RR(R,60,75)),[RP(0,0,300,ly+3)]);for(var k=0;k<5;k++){var yy=ly+8+k*7;s.push([[d>0?4:296,yy],[d>0?RR(R,40,90):RR(R,210,260),yy+RR(R,-3,3)]]);}
  bg.push(hills(bg,R,190,RR(R,20,30),5));bg.push(waterS(R,4,296,175,194,6,1));return fin2(s,R,bg,sol,150);});

S('Poodle',['Pompoms and Pride','Groomed for the Show','Sitting Pretty','Curls on Parade','Best in the Parlor'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,140,160),fy=RR(R,176,182);
  var head=blob([[cx+d*8,fy-110],[cx+d*24,fy-120],[cx+d*40,fy-112],[cx+d*62,fy-104],[cx+d*60,fy-96],[cx+d*36,fy-94],[cx+d*14,fy-92]],4);LY(s,sol,head,0);
  s.push(circle(cx+d*34,fy-106,1.8));s.push(circle(cx+d*60,fy-100,2));
  var top=scallop(cx+d*20,fy-122,15,10,9,0.18);top.pop();LY(s,sol,top,1.2,30);
  var ear=scallop(cx+d*8,fy-88,10,18,8,0.2);ear.pop();LY(s,sol,ear,1.3,-30);
  var collar=RP(cx-d*2-8,fy-82,cx+d*18+8,fy-78);var neck=[[cx-d*4,fy-92],[cx+d*20,fy-92],[cx+d*22,fy-62],[cx-d*8,fy-58]];LY(s,sol,neck,0);s.push(zz(Math.min(cx-d*4,cx+d*20),Math.max(cx-d*4,cx+d*20),fy-82,fy-77,2.5));
  var chest=scallop(cx+d*4,fy-52,24,22,12,0.14);chest.pop();LY(s,sol,chest,0);s.push(spiral(cx+d*4,fy-52,1,16,4));
  [[cx+d*10,1],[cx-d*6,0]].forEach(function(l){var x=l[0];LY(s,sol,RP(x-3,fy-34,x+3,fy-14),0);var pm=scallop(x,fy-9,7,6,7,0.2);pm.pop();LY(s,sol,pm,l[1]?1.2:0,45);});
  var hip=scallop(cx-d*34,fy-24,22,18,11,0.16);hip.pop();LY(s,sol,hip,0);s.push(spiral(cx-d*34,fy-24,1,14,3.5));
  var tail=[[cx-d*52,fy-30],[cx-d*62,fy-52]];s.push(tail);var tp=scallop(cx-d*64,fy-60,8,9,7,0.2);tp.pop();LY(s,sol,tp,1.2,30);
  var mid=[[cx-d*30,fy-42],[cx+d*0,fy-50],[cx+d*0,fy-30],[cx-d*30,fy-20]];LY(s,sol,mid,1.6,d*60);
  var cush=EP(cx-d*14,fy-2,74,7);LY(s,sol,cush,0);s.push(zz(cx-80,cx+52,fy-3,fy+3,6));H(s,ear,1,60);
  return room(s,R,fy-RR(R,10,16),sol,'stripes');});

S('Crayfish in a stream',['Under the Flat Stone','Claws Up in the Current','Mudbug at Dusk','Backwards Escape','Pebble Bottom'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),cy=RR(R,112,124);
  var segs=[];for(var i=0;i<6;i++){var x=cx-d*(30+i*11),w=12-i*1.2;var P=rrect(Math.min(x-6,x+6),cy-w,Math.max(x-6,x+6),cy+w,4);segs.push(P);}
  var fan=[[cx-d*92,cy],[cx-d*108,cy-16],[cx-d*114,cy],[cx-d*108,cy+16]];
  var cara=blob([[cx+d*30,cy],[cx+d*16,cy-16],[cx-d*20,cy-18],[cx-d*30,cy],[cx-d*20,cy+18],[cx+d*16,cy+16]],5);LY(s,sol,cara,0);
  s.push(curve([[cx+d*10,cy-14],[cx,cy],[cx+d*10,cy+14]],4));H(s,cara.filter(function(p){return p[1]<cy-2;}),1.6,d*40);
  [[-1,40],[1,40]].forEach(function(c){var sy=c[0];var arm=[[cx+d*24,cy+sy*10],[cx+d*40,cy+sy*20],[cx+d*56,cy+sy*20]];s.push(curve(arm,5));
    var cl=blob([[cx+d*54,cy+sy*14],[cx+d*80,cy+sy*12],[cx+d*104,cy+sy*18],[cx+d*82,cy+sy*28],[cx+d*56,cy+sy*28]],4);LY(s,sol,cl,1.3,30);
    s.push([[cx+d*84,cy+sy*20],[cx+d*106,cy+sy*24]]);
    s.push(curve([[cx+d*30,cy+sy*4],[cx+d*60,cy+sy*10],[cx+d*90,cy+sy*4],[cx+d*120,cy-sy*10]],5));});
  s.push(circle(cx+d*31,cy-4,1.8));s.push(circle(cx+d*31,cy+4,1.8));
  for(var j=0;j<4;j++){var lx=cx+d*(6-j*8);s.push([[lx,cy-16],[lx+d*6,cy-30],[lx+d*2,cy-40]]);s.push([[lx,cy+16],[lx+d*6,cy+30],[lx+d*2,cy+40]]);}
  segs.forEach(function(P,i){LY(s,sol,P,i%2?1.4:0,90);});LY(s,sol,fan,1.2,0);
  var bed=[];for(var x=4;x<=296;x+=4)bed.push([x,176+3*Math.sin(x/27)]);
  for(var k=0;k<RI(R,6,9);k++){var sx=RR(R,10,290),sw=RR(R,10,22);LY(s,sol,stone(R,sx-sw,176-sw*0.7,sx+sw,182),2,RR(R,20,70));}
  bg.push(bed);bg.push(rows(4,296,182,194,4));bg.push(waterS(R,4,296,10,170,RR(R,6.5,7.5),1.4));
  for(var q=0;q<3;q++){var wx=RR(R,10,290);bg.push(curve([[wx,176],[wx+6,140],[wx-4,100],[wx+8,60]],6));}
  behind(s,bg,sol);return s;});

S('Barn owl on a post',['Heart-Faced Hunter','Silent Over the Stubble','Ghost of the Hayfield','Dusk Patrol','Ears Like Dishes'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),py=RR(R,130,138);
  var face=[[cx,py-80],[cx-10,py-92],[cx-24,py-90],[cx-26,py-74],[cx-16,py-58],[cx,py-50],[cx+16,py-58],[cx+26,py-74],[cx+24,py-90],[cx+10,py-92]];face=blob(face,4);LY(s,sol,face,0);
  s.push(circle(cx-10,py-76,3));s.push(circle(cx+10,py-76,3));H(s,EP(cx-10,py-76,2.2,2.2),0.8,0);H(s,EP(cx+10,py-76,2.2,2.2),0.8,0);s.push([[cx,py-84],[cx,py-68],[cx-2,py-64]]);
  s.push(curve([[cx-16,py-60],[cx-20,py-70],[cx-18,py-84]],4));s.push(curve([[cx+16,py-60],[cx+20,py-70],[cx+18,py-84]],4));
  var head=blob([[cx,py-100],[cx-30,py-92],[cx-34,py-70],[cx-24,py-52],[cx+24,py-52],[cx+34,py-70],[cx+30,py-92]],5);LY(s,sol,head,1.5,40);
  var body=blob([[cx-28,py-56],[cx-34,py-30],[cx-24,py-4],[cx,py+2],[cx+24,py-4],[cx+34,py-30],[cx+28,py-56]],5);LY(s,sol,body,0);
  for(var y=py-44;y<py-6;y+=7)for(var x=cx-14;x<=cx+14;x+=9)s.push(circle(x+(y%2)*3,y,0.9));
  var w1=blob([[cx-28,py-50],[cx-40,py-20],[cx-30,py+4],[cx-20,py-14]],4),w2=blob([[cx+28,py-50],[cx+40,py-20],[cx+30,py+4],[cx+20,py-14]],4);LY(s,sol,w1,1.4,60);LY(s,sol,w2,1.4,-60);
  [-8,8].forEach(function(o){s.push([[cx+o-4,py+4],[cx+o,py],[cx+o+4,py+4]]);});
  var post=RP(cx-12,py+3,cx+12,196);LY(s,sol,post,RR(R,2,2.4),90);s.push(RP(cx-14,py+2,cx+14,py+6));
  var fy=py+RR(R,10,20);bg.push([[4,fy],[296,fy]]);bg.push([[4,fy+14],[296,fy+14]]);for(var fx=10;fx<296;fx+=RR(R,38,48))bg.push(RP(fx-3,fy-10,fx+3,194));
  var gy=RR(R,168,176);gnd(bg,R,gy);bg.push(tufts(4,296,gy,5,R));hills(bg,R,gy-2,RR(R,14,22),5);
  return fin2(s,R,bg,sol,gy-3);});

S('Jumping spider',['Eight Eyes, All on You','Small Leaper','Fuzzy Hunter on a Leaf','Looking Up at You','Measured Pounce'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),cy=RR(R,96,106);
  var ceph=blob([[cx-34,cy-26],[cx+34,cy-26],[cx+40,cy+6],[cx+26,cy+24],[cx-26,cy+24],[cx-40,cy+6]],5);
  [[-14,0,10],[14,0,10],[-31,-6,5],[31,-6,5]].forEach(function(e){var P=EP(cx+e[0],cy+e[1],e[2],e[2]);LY(s,sol,P,0);s.push(circle(cx+e[0],cy+e[1],e[2]*0.6));H(s,EP(cx+e[0],cy+e[1],e[2]*0.55,e[2]*0.55),e[2]>6?1.2:0.8,30);s.push(circle(cx+e[0]-e[2]*0.3,cy+e[1]-e[2]*0.35,e[2]*0.18));});
  [-10,10].forEach(function(o){LY(s,sol,EP(cx+o,cy+28,6,8),1,0);});
  LY(s,sol,ceph,0);H(s,ceph.filter(function(p){return p[1]<cy-12;}),1.6,0);s.push(fringe(cx-38,cx+38,cy-26,-6,3,R));
  var abd=EP(cx,cy-52,30,26);LY(s,sol,abd,0);for(var c=0;c<4;c++)s.push([[cx-14+c*2,cy-70+c*7],[cx,cy-64+c*7],[cx+14-c*2,cy-70+c*7]]);H(s,abd.filter(function(p){return p[0]>cx+4;}).concat([[cx+4,cy-26]]),RR(R,1.6,2),45);
  for(var k=0;k<4;k++){[-1,1].forEach(function(sd){var x0=cx+sd*(26+k*4),y0=cy+8-k*8,a=sd*(0.3+k*0.35);var k1=[x0+sd*(30+k*6),y0-30+k*10],k2=[x0+sd*(56+k*4),y0+28-k*2];
    limb(s,sol,[[x0,y0],k1,k2],5-k*0.4,2.4,k===0?1.2:0,30);});}
  var leaf=lens([20,170],[290,150],46);LY(s,sol,leaf,0);s.push(curve([[20,170],[150,158],[290,150]],6));for(var v=40;v<280;v+=RR(R,22,30)){var y=170-(v-20)*20/270;s.push([[v,y],[v+24,y-34]]);s.push([[v,y],[v+24,y+30]]);}
  behind(s,[serp((function(){var r=[];for(var y=6;y<194;y+=RR(R,6,7))r.push([[4,y],[296,y]]);return r;})())],sol);return s;});

S('Elk bugling',['Autumn Call','Rut in the Meadow','Antlers to the Sky','Bugle at First Frost','Bull of the Valley'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,130,150),gy=RR(R,178,184),by=gy-RR(R,48,52);
  var head=blob([[cx+d*52,by-60],[cx+d*64,by-70],[cx+d*84,by-86],[cx+d*90,by-80],[cx+d*74,by-58],[cx+d*60,by-50]],4);LY(s,sol,head,0);
  s.push(circle(cx+d*66,by-66,1.6));s.push([[cx+d*88,by-82],[cx+d*93,by-78]]);
  var bx=cx+d*60,bb=by-70,ant=[[bx,bb],[bx-d*10,bb-30],[bx-d*24,bb-54],[bx-d*44,bb-70]];s.push(curve(ant,5));
  [[0.3,[-8,-22]],[0.5,[8,-20]],[0.7,[6,-24]],[0.9,[-2,-18]]].forEach(function(t){var c=curve(ant,5),p=c[Math.floor(t[0]*(c.length-1))];s.push([p,[p[0]+d*t[1][0],p[1]+t[1][1]]]);});
  var ant2=[[bx+d*6,bb+2],[bx+d*2,bb-28],[bx-d*8,bb-52],[bx-d*24,bb-72]];s.push(curve(ant2,5));
  [[0.4,[10,-18]],[0.7,[10,-20]]].forEach(function(t){var c=curve(ant2,5),p=c[Math.floor(t[0]*(c.length-1))];s.push([p,[p[0]+d*t[1][0],p[1]+t[1][1]]]);});
  for(var b=0;b<3;b++)s.push(curve([[cx+d*(90+b*3),by-84-b*4],[cx+d*(100+b*6),by-92-b*6],[cx+d*(96+b*10),by-102-b*6]],4));
  var neck=blob([[cx+d*30,by-36],[cx+d*50,by-62],[cx+d*66,by-54],[cx+d*48,by-18]],4);LY(s,sol,neck,1.6,d*70);s.push(fringe(Math.min(cx+d*32,cx+d*50),Math.max(cx+d*32,cx+d*50),by-14,8,3,R));
  lg(s,sol,cx+d*30,by-8,gy,6,d*3);lg(s,sol,cx-d*36,by-10,gy,7,-d*4);
  var body=blob([[cx-d*56,by-30],[cx-d*30,by-38],[cx+d*24,by-40],[cx+d*46,by-26],[cx+d*40,by],[cx-d*30,by+2],[cx-d*58,by-10]],5);LY(s,sol,body,0);
  var rump=blob([[cx-d*56,by-30],[cx-d*44,by-34],[cx-d*40,by-12],[cx-d*54,by-8]],3);s.push(poly(rump));belly(s,body,by-14,1.8,d*70);
  lg(s,sol,cx+d*20,by-6,gy-3,5,d*2,1.4);lg(s,sol,cx-d*26,by-6,gy-3,6,-d*2,1.4);
  for(var m=0;m<3;m++)s.push(curve([[cx+d*(92+m*8),by-80],[cx+d*(104+m*10),by-84-m*4]],3));
  return plain2(s,R,bg,sol,gy-RR(R,14,22),RR(R,14,22));});

S('Mandrill',['Blue Ridges, Red Nose','Painted Face of the Forest','Elder of the Troop','Colors of Authority','Sitting in the Undergrowth'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,182,188),hy=RR(R,74,82);
  var nose=[[cx-6,hy-16],[cx+6,hy-16],[cx+8,hy+24],[cx,hy+30],[cx-8,hy+24]];LY(s,sol,nose,1.1,90);
  [-1,1].forEach(function(sd){var rg=blob([[cx+sd*8,hy-14],[cx+sd*22,hy-8],[cx+sd*24,hy+16],[cx+sd*10,hy+26]],4);LY(s,sol,rg,0);for(var k=0;k<4;k++)s.push(curve([[cx+sd*(10+k*3),hy-10+k*2],[cx+sd*(13+k*3),hy+8],[cx+sd*(11+k*2.5),hy+22-k]],4));});
  s.push(circle(cx-12,hy-22,2.4));s.push(circle(cx+12,hy-22,2.4));s.push([[cx-20,hy-28],[cx-4,hy-26]]);s.push([[cx+4,hy-26],[cx+20,hy-28]]);
  var mouth=blob([[cx-10,hy+28],[cx+10,hy+28],[cx+6,hy+40],[cx-6,hy+40]],3);LY(s,sol,mouth,0);
  var head=blob([[cx,hy-46],[cx-30,hy-36],[cx-36,hy-6],[cx-28,hy+30],[cx,hy+46],[cx+28,hy+30],[cx+36,hy-6],[cx+30,hy-36]],5);LY(s,sol,head,0);
  s.push(quills(cx,hy-6,32,34,-PI*0.85,-PI*0.15,6,12,R));s.push(fringe(cx-30,cx+30,hy+40,10,3,R));
  var arm1=limb(s,sol,[[cx-34,hy+50],[cx-44,hy+80],[cx-30,gy-4]],9,6,0),arm2=limb(s,sol,[[cx+34,hy+50],[cx+44,hy+80],[cx+30,gy-4]],9,6,1.6,70);
  s.push(comb(cx-40,cx-20,gy,6,4));s.push(comb(cx+20,cx+40,gy,6,4));
  var body=blob([[cx-40,hy+30],[cx+40,hy+30],[cx+56,hy+70],[cx+44,gy],[cx-44,gy],[cx-56,hy+70]],5);LY(s,sol,body,0);sideShade(s,body,0.35,1.8,70,false);
  for(var y=hy+44;y<gy-8;y+=RR(R,8,10))s.push(curve([[cx-50,y],[cx-40,y+4],[cx-30,y]],3));
  return plain2(s,R,bg,sol,gy-RR(R,20,30),RR(R,14,22));});

S('Water buffalo',['Wallow at Noon','Paddy Field Partner','Horns Swept Back','Mud to the Knees','Slow Afternoon Soak'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),wy=RR(R,140,148),by=wy+RR(R,4,8);
  var head=blob([[cx+d*48,by-48],[cx+d*68,by-52],[cx+d*84,by-34],[cx+d*80,by-18],[cx+d*62,by-20],[cx+d*50,by-30]],4);LY(s,sol,head,0);
  s.push(circle(cx+d*66,by-40,1.8));s.push(circle(cx+d*80,by-24,1.4));
  horn(s,sol,[[cx+d*56,by-50],[cx+d*30,by-64],[cx+d*6,by-62],[cx-d*8,by-50]],6,1.5,1.4,30);horn(s,sol,[[cx+d*70,by-52],[cx+d*96,by-66],[cx+d*118,by-58],[cx+d*126,by-44]],6,1.5,1.4,-30);
  var body=blob([[cx-d*70,by-30],[cx-d*40,by-44],[cx+d*30,by-46],[cx+d*56,by-28],[cx+d*50,by+20],[cx-d*66,by+20]],5);LY(s,sol,body,RR(R,1.9,2.3),d*60);
  var water=[[4,wy],[296,wy],[296,196],[4,196]];var rp=[];for(var y=wy+4;y<194;y+=RR(R,5,6.5)){var w=wave(4,296,y,1.2,RR(R,14,22),R()*6);rp.push(w);}
  s.push([[4,wy],[296,wy]]);behind(s,[serp(rp)],[]);
  for(var r=0;r<3;r++)s.push(EP(cx,wy+2+r*3,80+r*14,3+r*2).filter(function(p){return p[1]>=wy;}));
  for(var k=0;k<RI(R,3,5);k++){var rx=RR(R,10,290);if(Math.abs(rx-cx)<90)continue;for(var j=0;j<5;j++)bg.push([[rx+j*3,wy],[rx+j*3+RR(R,-4,4),wy-RR(R,18,34)]]);}
  var pal=RR(R,30,270);if(Math.abs(pal-cx)>60){bg.push(curve([[pal,wy],[pal+4,wy-40],[pal+2,wy-80]],5));for(var f=0;f<6;f++){var a=f/6*PI+PI;bg.push(quad([pal+2,wy-80],[pal+2+30*Math.cos(a)*0.6,wy-92],[pal+2+34*Math.cos(a),wy-80+14*Math.abs(Math.sin(a))],8));}}
  hills(bg,R,wy-1,RR(R,14,24),5);return fin2(s,R,bg,sol,wy-3);});

S('Bullfinch on a twig',['Rose Breast in Frost','Winter Bud Thief','Plump on the Blackthorn','Pink and Charcoal','Quiet in the Hedge'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),cy=RR(R,90,100);
  var cap=blob([[cx+d*6,cy-48],[cx+d*26,cy-52],[cx+d*40,cy-40],[cx+d*24,cy-34],[cx+d*6,cy-36]],4);LY(s,sol,cap,1,0);
  s.push(circle(cx+d*30,cy-34,2.4));var bk=blob([[cx+d*40,cy-38],[cx+d*50,cy-30],[cx+d*40,cy-24]],3);LY(s,sol,bk,0.8,0);
  var body=blob([[cx-d*20,cy-40],[cx+d*20,cy-50],[cx+d*44,cy-30],[cx+d*36,cy+6],[cx+d*6,cy+28],[cx-d*28,cy+18],[cx-d*36,cy-10]],6);LY(s,sol,body,0);
  for(var y=cy-18;y<cy+20;y+=4)s.push([[cx+d*4,y],[cx+d*30-Math.abs(y-cy)*0.4,y+1]]);
  var wing=blob([[cx-d*30,cy-24],[cx+d*8,cy-26],[cx+d*16,cy+4],[cx-d*20,cy+14],[cx-d*44,cy+10]],5);LY(s,sol,wing,1.6,d*30);s.push(curve([[cx-d*24,cy-6],[cx,cy-8],[cx+d*12,cy-6]],3));
  var tail=[[cx-d*30,cy+8],[cx-d*62,cy+20],[cx-d*62,cy+28],[cx-d*24,cy+18]];LY(s,sol,tail,1,0);
  var br=[[4,cy+42],[cx-60,cy+36],[cx,cy+30],[cx+80,cy+22],[296,cy+18]];var B=tube(curve(br,6),function(u){return 4-u*2;});LY(s,sol,B.P,1.4,20);
  [-6,6].forEach(function(o){s.push([[cx+o,cy+24],[cx+o,cy+31]]);});
  for(var k=0;k<RI(R,4,6);k++){var c=curve(br,6),p=c[Math.floor((0.1+k*0.16)*(c.length-1))],up=k%2?-1:1,q=[p[0]+RR(R,10,20),p[1]-up*RR(R,14,22)];s.push([p,q]);LY(s,sol,EP(q[0],q[1],2.6,3.4),0.8,0);for(var f=0;f<5;f++){var a=f/5*TAU;s.push([[q[0],q[1]],[q[0]+5*Math.cos(a),q[1]+5*Math.sin(a)]]);}}
  behind(s,[serp((function(){var r=[];for(var y=6;y<194;y+=RR(R,6.5,7.5))r.push(wave(4,296,y,0.6,RR(R,40,70),y));return r;})())],sol);return s;});

S('Toad on a mossy stone',['Warts and Wisdom','After the Rain','Golden Eye','Garden Watchman','Sitting Out the Shower'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),sy=RR(R,124,132);
  var eye1=EP(cx+d*30,sy-52,9,8);LY(s,sol,eye1,0);s.push([[cx+d*22,sy-52],[cx+d*38,sy-52]]);H(s,EP(cx+d*30,sy-52,3,6),0.8,0);
  var eye2=EP(cx+d*4,sy-56,8,7);LY(s,sol,eye2,0);
  s.push(curve([[cx+d*50,sy-36],[cx+d*30,sy-32],[cx,sy-36]],4));
  var fl=limb(s,sol,[[cx+d*30,sy-24],[cx+d*42,sy-8],[cx+d*40,sy]],8,5,0);s.push(comb(cx+d*34,cx+d*48,sy,-3,4));
  var hl=blob([[cx-d*20,sy-24],[cx-d*44,sy-26],[cx-d*56,sy-6],[cx-d*34,sy],[cx-d*14,sy-6]],4);LY(s,sol,hl,1.8,d*40);
  var body=blob([[cx+d*50,sy-38],[cx+d*36,sy-58],[cx,sy-62],[cx-d*36,sy-46],[cx-d*50,sy-20],[cx-d*30,sy],[cx+d*20,sy-2],[cx+d*48,sy-20]],6);LY(s,sol,body,0);
  for(var k=0;k<24;k++){var a=R()*PI+PI,r=R()*0.85,x=cx+Math.cos(a)*44*r,y=sy-30+Math.sin(a)*28*r;s.push(circle(x,y,RR(R,1.4,2.8)));}
  var gl=blob([[cx+d*20,sy-48],[cx-d*20,sy-40],[cx-d*24,sy-36],[cx+d*18,sy-42]],3);s.push(poly(gl));
  var st=blob([[cx-110,sy+30],[cx-90,sy+2],[cx-40,sy-4],[cx+60,sy-2],[cx+110,sy+12],[cx+120,sy+50],[cx-120,sy+52]],6);LY(s,sol,st,0);
  s.push(fringe(cx-88,cx+100,sy+2,6,2.5,R));behind(s,hatch(st,RR(R,3,3.6),RR(R,-30,-15)),[RP(0,0,300,sy+10)]);
  var gy=sy+50;gnd(bg,R,gy);for(var j=0;j<RI(R,4,7);j++){var fx=RR(R,10,290),dd=sgn(R);bg.push(fern([fx,gy],[fx+dd*10,gy-40],[fx+dd*30,gy-RR(R,40,60)],50));}
  bg.push(serp((function(){var r=[];for(var y=6;y<gy-4;y+=RR(R,6.5,7.5))r.push(wave(4,296,y,0.8,RR(R,30,50),y));return r;})()));
  behind(s,bg,sol);return s;});

// ---- batch 19 chunk B: kitchen, food, objects, instruments ----
S('Meat grinder',['Crank and Clamp','Sausage Day','Cast Iron Mincer','Grandmother\'s Table Edge','Turn Slowly'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,140,160),ty=RR(R,150,158);
  var hop=[[cx-30,ty-110],[cx+30,ty-110],[cx+14,ty-80],[cx-14,ty-80]];LY(s,sol,hop,0);s.push(EP(cx,ty-110,30,5));
  var bar=blob([[cx-22,ty-80],[cx+40,ty-80],[cx+52,ty-72],[cx+52,ty-50],[cx+40,ty-44],[cx-22,ty-44]],3);if(d<0)bar=bar.map(function(p){return [2*cx-p[0],p[1]];});LY(s,sol,bar,0);
  sideShade(s,bar,0.3,1.6,90,false);s.push(zz(cx-16,cx+30,ty-78,ty-46,8));
  var ex=cx+d*52,pl=EP(ex+d*4,ty-62,6,18);LY(s,sol,pl,0);for(var a=0;a<6;a++){var an=a/6*TAU;s.push([[ex+d*4,ty-62],[ex+d*4+4*Math.cos(an),ty-62+14*Math.sin(an)]]);}
  var cx2=cx-d*22,arm=[[cx2,ty-62],[cx2-d*20,ty-62],[cx2-d*24,ty-100]];limb(s,sol,arm,3,3,0);var kn=rrect(Math.min(cx2-d*28,cx2-d*20)-2,ty-120,Math.max(cx2-d*28,cx2-d*20)+2,ty-98,3);LY(s,sol,kn,1,90);
  var leg=[[cx-12,ty-44],[cx+12,ty-44],[cx+8,ty],[cx-8,ty]];LY(s,sol,leg,1.6,70);var cl=RP(cx-6,ty,cx+6,ty+22);LY(s,sol,cl,0);s.push(rows(cx-6,cx+6,ty+4,ty+20,3));
  var sc=RP(cx-4,ty+22,cx+4,ty+34);LY(s,sol,sc,0);s.push(EP(cx,ty+34,10,3));
  var bx=cx+d*RR(R,70,90),bowl=[[bx-24,ty-10]].concat(arc(bx,ty-10,24,10,PI,0).reverse()).concat([[bx+24,ty-10]]);LY(s,sol,bowl,1.6,80);
  var mince=[];for(var k=0;k<5;k++)mince.push(curve([[ex+d*10,ty-62+k*3],[ex+d*16,ty-44+k],[bx-d*10+k*4,ty-20]],5));A(s,mince);
  return onT(s,R,ty,sol);});

S('Soft-boiled egg in a cup',['Breakfast at Seven','Toast Soldiers Waiting','Runny in the Middle','Shell Tapped Open','Sunday Spoon'],function(R){
  var s=[],sol=[],cx=RR(R,130,160),ty=RR(R,160,168),eh=RR(R,44,50);
  var top=EP(cx,ty-62-eh*0.55,20,5);var yolk=EP(cx,ty-62-eh*0.55,11,3);LY(s,sol,yolk,0.8,0);LY(s,sol,top,0);
  var zig=[];for(var i=0;i<=12;i++){var a=PI+i/12*PI;zig.push([cx+21*Math.cos(-a+PI),ty-62-eh*0.55+(i%2?4:-2)]);}s.push(zig);
  var egg=[[cx-21,ty-62-eh*0.55]].concat(cubic([cx-21,ty-62-eh*0.55],[cx-24,ty-50],[cx-20,ty-46],[cx,ty-44],10)).concat(cubic([cx,ty-44],[cx+20,ty-46],[cx+24,ty-50],[cx+21,ty-62-eh*0.55],10));LY(s,sol,egg,0);
  sideShade(s,egg,0.3,1.4,70,false);
  var cup=[[cx-26,ty-58]].concat(arc(cx,ty-58,26,26,PI,0).reverse()).concat([[cx+26,ty-58]]);var stem=[[cx-8,ty-32],[cx+8,ty-32],[cx+10,ty-10],[cx-10,ty-10]];var foot=EP(cx,ty-6,26,6);
  LY(s,sol,cup,0);s.push(EP(cx,ty-58,26,4));var band=[];for(var x=cx-22;x<=cx+22;x+=6)band.push([x,ty-48+4*Math.sin((x-cx)/6)]);s.push(band);H(s,arc(cx,ty-58,26,26,0.15*PI,0.85*PI).concat([[cx-20,ty-48],[cx+20,ty-48]]),RR(R,1.6,2),70);
  LY(s,sol,stem,1.4,90);LY(s,sol,foot,0);s.push(EP(cx,ty-6,20,3));
  var sp=[[cx+30,ty-74],[cx+60,ty-4]];var bowl=EP(cx+26,ty-82,5,9);LY(s,sol,rotateAbout(bowl,cx+26,ty-82,-0.4),1,0);s.push(sp);
  var px=cx+RR(R,60,80),plate=EP(px+30,ty-4,48,8);for(var t=0;t<RI(R,3,4);t++){var x=px+t*18,toast=RP(x,ty-16-t*3,x+14,ty-6);LY(s,sol,toast,0);s.push(RP(x+2,ty-14-t*3,x+12,ty-8));}
  LY(s,sol,plate,0);s.push(EP(px+30,ty-4,36,5));
  var sx=cx-RR(R,60,80),salt=[[sx-8,ty-2],[sx-6,ty-30]].concat(arc(sx,ty-30,6,6,PI,TAU)).concat([[sx+8,ty-2]]);LY(s,sol,salt,1.4,90);for(var h=0;h<3;h++)s.push(circle(sx-3+h*3,ty-34,0.6));
  return onT(s,R,ty,sol);});

S('Pizza on a peel',['Out of the Fire','Blistered Crust','Basil Last','Friday Supper','Hot Off the Stone'],function(R){
  var s=[],sol=[],cx=RR(R,130,150),cy=RR(R,118,126),ty=RR(R,160,166);
  var leaves=[];for(var b=0;b<RI(R,4,6);b++){var a=R()*TAU,r=RR(R,8,40),x=cx+r*Math.cos(a),y=cy+r*0.42*Math.sin(a);var L=lens([x-5,y],[x+5,y-2],2.5);LY(s,sol,L,0);s.push([[x-5,y],[x+5,y-2]]);}
  for(var p=0;p<RI(R,7,10);p++){var a2=R()*TAU,r2=RR(R,10,46),x2=cx+r2*Math.cos(a2),y2=cy+r2*0.42*Math.sin(a2);var P=EP(x2,y2,6,2.8);LY(s,sol,P,0.9,0);}
  var crust=EP(cx,cy,62,26);var inner=EP(cx,cy,52,21);s.push(poly(inner));
  var chz=[];for(var k=0;k<RI(R,8,12);k++){var a3=R()*TAU,r3=RR(R,5,44);chz.push(blob([[cx+r3*Math.cos(a3)-6,cy+r3*0.42*Math.sin(a3)],[cx+r3*Math.cos(a3),cy+r3*0.42*Math.sin(a3)-3],[cx+r3*Math.cos(a3)+6,cy+r3*0.42*Math.sin(a3)],[cx+r3*Math.cos(a3),cy+r3*0.42*Math.sin(a3)+3]],3));}
  chz.forEach(function(P){s.push(poly(P));});behind(s,hatch(inner,RR(R,2.2,2.6),20),chz.concat(sol));LY(s,sol,crust,0);
  for(var j=0;j<10;j++){var a4=j/10*TAU+R();s.push(circle(cx+57*Math.cos(a4),cy+23.5*Math.sin(a4),1.5));}
  var peel=EP(cx,cy+4,74,32);LY(s,sol,peel,0);s.push(EP(cx,cy+4,70,30));var hd=tube([[cx+70,cy+8],[cx+150,cy+40],[296,cy+56]],function(){return 4;});LY(s,sol,hd.P,1.4,20);
  return onT(s,R,ty,sol);});

S('Turnips with greens',['Purple Shoulders','Pulled This Morning','Root Cellar Bound','Soil Still On','Winter Roots'],function(R){
  var s=[],sol=[],ty=RR(R,160,168),n=RI(R,3,4),x0=RR(R,80,100);
  for(var i=0;i<n;i++){var cx=x0+i*RR(R,40,48),cy=ty-RR(R,22,28)-(i%2)*6,r=RR(R,18,22);
    for(var l=0;l<3;l++){var lx=cx+RR(R,-6,6),tip=[lx+RR(R,-40,40),cy-r-RR(R,50,80)];var L=lens([cx,cy-r],tip,RR(R,8,12));LY(s,sol,L,0);s.push(curve([[cx,cy-r],[(cx+tip[0])/2+4,(cy-r+tip[1])/2],tip],4));
      var sc=scallopOutline?0:0;}
    var tu=[[cx,cy+r+14],[cx-3,cy+r+4]].concat(arc(cx,cy,r,r*0.9,PI*0.6,PI*2.4)).concat([[cx+3,cy+r+4]]);LY(s,sol,tu,0);
    H(s,arc(cx,cy,r,r*0.9,PI*1.05,PI*1.95).concat(arc(cx,cy-r*0.25,r*0.9,r*0.3,-0.05*PI,-0.95*PI)),RR(R,1.5,1.8),RR(R,20,40));
    s.push(curve([[cx,cy+r+14],[cx+RR(R,-8,8),cy+r+24],[cx+RR(R,-14,14),ty]],4));}
  var cl=RP(30,ty-14,270,ty);var cloth=[[20,ty-2],[280,ty-2]];s.push(cloth);s.push(zz(24,276,ty-2,ty+4,8));
  var bx=x0+n*46+RR(R,10,20),bk=[[bx-26,ty]].concat(arc(bx,ty-30,26,26,0.15*PI,0.85*PI).reverse()).concat([[bx+26,ty]]);
  return onT(s,R,ty,sol);});

S('Kiwi fruit halves',['Black Seeds in Green','Fuzzy Outside','Cut Through the Middle','Sunburst Inside','Breakfast Fruit'],function(R){
  var s=[],sol=[],ty=RR(R,160,168),cx=RR(R,110,130);
  function half(x,y,rx,ry){var P=EP(x,y,rx,ry);LY(s,sol,P,0);s.push(EP(x,y,rx-4,ry-4));var c=EP(x,y,rx*0.3,ry*0.3);s.push(poly(c));
    for(var i=0;i<18;i++){var a=i/18*TAU;s.push([[x+rx*0.32*Math.cos(a),y+ry*0.32*Math.sin(a)],[x+rx*0.8*Math.cos(a),y+ry*0.8*Math.sin(a)]]);s.push(EP(x+rx*0.42*Math.cos(a+0.17),y+ry*0.42*Math.sin(a+0.17),1.6,0.9));}
    H(s,EP(x,y,rx*0.25,ry*0.25),0.9,0);}
  half(cx,ty-34,36,30);half(cx+RR(R,76,84),ty-40,34,34);
  var wx=cx-RR(R,56,66),wh=blob([[wx-26,ty-4],[wx-30,ty-30],[wx-10,ty-46],[wx+20,ty-42],[wx+30,ty-20],[wx+22,ty-2]],5);LY(s,sol,wh,0);for(var k=0;k<40;k++){var a2=R()*TAU,r2=R()*0.9;var px=wx+r2*26*Math.cos(a2),py=ty-24+r2*20*Math.sin(a2);s.push([[px,py],[px+1.5,py-1.5]]);}
  sideShade(s,wh,0.3,1.4,70,false);
  var kn=[[cx+150,ty-6],[cx+200,ty-12]];var kb=lens([cx+150,ty-6],[cx+200,ty-12],3);LY(s,sol,kb,0);var kh=rrect(cx+196,ty-18,cx+236,ty-8,3);LY(s,sol,kh,1.4,0);
  var board=rrect(cx-100,ty-4,cx+250>292?292:cx+250,ty+4,3);LY(s,sol,board,0);
  return onT(s,R,ty-4,sol);});

S('Trifle in a glass bowl',['Layers You Can Count','Custard, Sponge, Cream','Party Centerpiece','Berries on Top','Holiday Pudding'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),ty=RR(R,166,172),bw=RR(R,62,68),by=ty-26,bt=ty-118;
  for(var b=0;b<RI(R,7,10);b++){var x=cx+RR(R,-bw*0.7,bw*0.7),y=bt-RR(R,2,8);LY(s,sol,EP(x,y,5,4),1,0);}
  var cream=[[cx-bw,bt]];for(var x2=cx-bw;x2<=cx+bw;x2+=10)A(cream,arc(x2+5,bt,5,6,PI,TAU).slice(1));LY(s,sol,cream,0);
  var bowl=[[cx-bw,bt],[cx-bw,by-6]].concat(quad([cx-bw,by-6],[cx-bw,by],[cx-bw+10,by],6)).concat([[cx+bw-10,by]]).concat(quad([cx+bw-10,by],[cx+bw,by],[cx+bw,by-6],6)).concat([[cx+bw,bt]]);
  s.push(poly(bowl));var L=[bt+16,bt+34,bt+56,bt+72];L.forEach(function(y,i){s.push(wave(cx-bw,cx+bw,y,1.5,RR(R,18,26),i));});
  clipIn(s,[rows(cx-bw,cx+bw,bt+2,bt+15,3)],bowl);for(var k=0;k<6;k++){var sx=cx-bw+10+k*22;s.push(rrect(sx,bt+36,sx+16,bt+54,3));}
  clipIn(s,[zz(cx-bw,cx+bw,bt+57,by-2,4)],bowl);for(var j=0;j<6;j++)s.push(circle(cx-bw+12+j*21,bt+25,4));
  sol.push(bowl);var st=[[cx-14,by],[cx+14,by],[cx+8,ty-8],[cx-8,ty-8]];LY(s,sol,st,1.4,90);var ft=EP(cx,ty-4,40,6);LY(s,sol,ft,0);
  var spx=cx+bw+RR(R,20,30);s.push([[spx,ty-6],[spx+40,ty-10]]);LY(s,sol,EP(spx,ty-6,6,3),0.8,0);
  return onT(s,R,ty,sol);});

S('Balance scale with weights',['Even at Last','Weighed and Found','Brass Pans','Ounce by Ounce','The Apothecary\'s Measure'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),ty=RR(R,166,172),tilt=RR(R,-0.12,0.12),py=ty-120;
  var beamL=[cx-80,py+(-80)*Math.sin(tilt)],beamR=[cx+80,py+80*Math.sin(tilt)];
  [beamL,beamR].forEach(function(e,i){var pan=[[e[0]-30,e[1]+60]].concat(arc(e[0],e[1]+60,30,10,PI,0).reverse()).concat([[e[0]+30,e[1]+60]]);
    if(i===0){for(var w=0;w<3;w++){var wx=e[0]-16+w*12,wh=6+w*3;LY(s,sol,RP(wx-4,e[1]+60-wh,wx+4,e[1]+60),1,90);LY(s,sol,EP(wx,e[1]+58-wh,2,1.5),0);}}
    else{for(var a=0;a<5;a++)LY(s,sol,EP(e[0]-16+a*8,e[1]+56-(a%2)*4,4,4),1,30);}
    LY(s,sol,pan,1.4,0);s.push(EP(e[0],e[1]+60,30,3));s.push([[e[0]-28,e[1]+60],e,[e[0]+28,e[1]+60]]);s.push([[e[0],e[1]],[e[0],e[1]+60]]);});
  var beam=tube([beamL,[cx,py],beamR],function(u){return 3-Math.abs(u-0.5)*2;});LY(s,sol,beam.P,0);s.push(circle(cx,py,5));
  var ptr=[[cx-2,py],[cx,py+40],[cx+2,py]];s.push(ptr);s.push(arc(cx,py+40,14,6,0.2*PI,0.8*PI));
  var col=[[cx-6,py+4],[cx+6,py+4],[cx+8,ty-14],[cx-8,ty-14]];LY(s,sol,col,1.4,90);s.push(turned(cx,py+20,ty-16,8));
  var base=rrect(cx-40,ty-14,cx+40,ty,4);LY(s,sol,base,2,0);s.push(rrect(cx-46,ty-4,cx+46,ty,2));
  return onT(s,R,ty,sol);});

S('Fishing reel and tackle box',['Before Dawn on the Pier','Line and Lure','Tangled Afternoon','Gone Fishing','Spinners and Hooks'],function(R){
  var s=[],sol=[],cx=RR(R,100,120),ty=RR(R,166,172);
  var rc=[cx,ty-62],rr=26;var sp=EP(rc[0],rc[1],rr,rr);LY(s,sol,EP(rc[0]+rr+6,rc[1]-4,4,4),0);var hdl=[[rc[0],rc[1]],[rc[0]+rr+6,rc[1]-4]];s.push(hdl);
  LY(s,sol,sp,0);s.push(spiral(rc[0],rc[1],3,rr-4,5));s.push(circle(rc[0],rc[1],rr-2));
  var ft=[[rc[0]-10,rc[1]-rr],[rc[0]-6,rc[1]-rr-10],[rc[0]+6,rc[1]-rr-10],[rc[0]+10,rc[1]-rr]];s.push(ft);
  var rod=tube([[4,rc[1]-rr-14],[rc[0],rc[1]-rr-10],[296,rc[1]-rr-50]],function(u){return 3-u*2;});LY(s,sol,rod.P,0);clipIn(s,[zz(4,rc[0]-20,rc[1]-rr-20,rc[1]-rr-4,3)],rod.P);
  s.push(curve([[rc[0],rc[1]-rr+4],[rc[0]+60,rc[1]-rr-20],[rc[0]+120,rc[1]-rr-30],[296,rc[1]-rr-48]],8));
  var bx=cx+RR(R,50,70),bw=110,bh=40,by=ty-bh;var lid=[[bx,by],[bx+12,by-40],[bx+bw+12,by-40],[bx+bw,by]];LY(s,sol,lid,0);
  for(var c=0;c<4;c++){var x=bx+8+c*26;var tr=RP(x,by-34+c*0,x+22,by-4);s.push(tr);
    var it=c%3;if(it===0)s.push(curve([[x+4,by-28],[x+12,by-20],[x+8,by-10],[x+16,by-6]],4));else if(it===1){s.push(lens([x+4,by-20],[x+18,by-14],3));s.push([[x+18,by-14],[x+20,by-10],[x+17,by-9]]);}else{s.push(circle(x+8,by-20,3));s.push(circle(x+14,by-12,3));}}
  var box=RP(bx,by,bx+bw,ty);LY(s,sol,box,RR(R,2,2.4),90);s.push(RP(bx+bw/2-8,by+6,bx+bw/2+8,by+12));
  var hx=bx+bw+20;
  return onT(s,R,ty,sol);});

S('Snowshoes',['Leaning by the Door','Deep Powder Day','Rawhide and Ash','Tracks to the Cabin','After the Storm'],function(R){
  var s=[],sol=[],cx=RR(R,130,160),gy=RR(R,176,182);
  function shoe(x,a){var c=[x,gy-60];var P=blob([[c[0],c[1]-60],[c[0]+22,c[1]-40],[c[0]+20,c[1]+20],[c[0],c[1]+58],[c[0]-20,c[1]+20],[c[0]-22,c[1]-40]],6);P=rotateAbout(P,x,gy,a);
    LY(s,sol,P,0);var inner=rotateAbout(scaleAbout(P,c[0],c[1],0.84),x,gy,0);s.push(poly(inner));var web=[];clipIn(s,[].concat(hatch(inner,4,45+a*57),hatch(inner,4,-45+a*57)),inner);
    var bar=rotateAbout([[x-18,gy-70],[x+18,gy-70]],x,gy,a);s.push(bar);var bind=rotateAbout(RP(x-8,gy-80,x+8,gy-64),x,gy,a);s.push(bind);}
  shoe(cx-26,-0.16);shoe(cx+26,0.14);
  var cab=[[4,4],[cx-60,4],[cx-60,gy],[4,gy]];var logs=[];for(var y=10;y<gy;y+=10)logs.push([[cx+60,y],[296,y]]);
  var wall=RP(cx+60,4,296,gy);var wall2=RP(4,4,cx-60,gy);
  var lg2=[];for(var y2=8;y2<gy;y2+=10){lg2.push([[4,y2],[296,y2]]);}behind(s,lg2,sol);behind(s,[serp((function(){var r=[];for(var y=12;y<gy;y+=10)r.push(wave(4,296,y+4,1,40,y));return r;})())],sol);
  var dr=RP(cx-50,30,cx+50,gy);
  var sn=[];for(var x=4;x<=296;x+=4)sn.push([x,gy-RR(R,0,4)-6*Math.sin(x/40)]);s.push(sn);behind(s,[rows(4,296,gy+4,194,RR(R,6,8))],[]);
  return s;});

S('Ice skates',['Hung by the Laces','Pond Frozen Through','Figure Eights','Blades Sharpened','Winter Afternoon Waiting'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),pg=[cx,RR(R,28,36)];
  LY(s,sol,EP(pg[0],pg[1],5,5),1,0);
  function skate(x,top,fx){var b=top+90;var boot=[[x-fx*14,top],[x+fx*10,top],[x+fx*12,b-30],[x+fx*40,b-22],[x+fx*44,b-8],[x-fx*18,b-8],[x-fx*20,b-40]];LY(s,sol,boot,0);
    for(var e=0;e<7;e++){var ey=top+8+e*8;s.push(circle(x-fx*8,ey,1.2));s.push(circle(x+fx*6,ey,1.2));s.push([[x-fx*8,ey],[x+fx*6,ey+8]]);}
    H(s,[[x-fx*18,b-34],[x-fx*20,b-8],[x+fx*44,b-8],[x+fx*40,b-22],[x+fx*12,b-30]],1.6,fx*20);
    var bl=[[x-fx*22,b+6],[x+fx*46,b+6]].concat(arc(x+fx*46,b+2,4,4,PI/2,-PI/2*fx).slice(1));s.push([[x-fx*12,b-8],[x-fx*12,b+6]]);s.push([[x+fx*34,b-8],[x+fx*34,b+6]]);s.push(rrect(x-fx*24>x+fx*50?x+fx*50:x-fx*24,b+4,x-fx*24>x+fx*50?x-fx*24:x+fx*50,b+8,2));
    s.push(curve([[x-fx*2,top],[x+fx*(-10),top-30],pg],5));}
  skate(cx-34,pg[1]+40,-1);skate(cx+34,pg[1]+46,1);
  var ben=RP(cx-110,160,cx+110,168);LY(s,sol,ben,1.4,0);LY(s,sol,RP(cx-100,168,cx-92,196),1.2,90);LY(s,sol,RP(cx+92,168,cx+100,196),1.2,90);var w=[];var g=RR(R,6.5,7.5);for(var y=4;y<196;y+=g)w.push([[4,y],[296,y]]);var vv=[];for(var x=20;x<296;x+=RR(R,40,60))vv.push([[x,4],[x,196]]);
  behind(s,[serp(w)],sol);behind(s,[zz(4,296,4,196,RR(R,38,46))].map(function(z){return z;}),sol);
  return s;});

S('Wicker picnic basket',['Gingham and Lemonade','Lunch Under the Oak','Lid Propped Open','Sandwiches for Two','Afternoon in the Grass'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,176,182),bw=RR(R,62,70),bh=RR(R,46,52),top=gy-bh;
  var bot=[cx+bw*0.6,top-30];LY(s,sol,[[bot[0]-4,top-2],[bot[0]-4,top-40],[bot[0]+4,top-40],[bot[0]+4,top-2]],1,90);LY(s,sol,arc(bot[0],top-42,8,4,PI,TAU).concat([[bot[0]+8,top-2],[bot[0]-8,top-2]]),0);
  var bread=blob([[cx-bw*0.5,top-2],[cx-bw*0.4,top-16],[cx-bw*0.05,top-18],[cx+bw*0.1,top-6]],4);LY(s,sol,bread,0);for(var k=0;k<3;k++)s.push([[cx-bw*0.4+k*10,top-14],[cx-bw*0.35+k*10,top-8]]);
  var hd=arc(cx,top,bw*0.7,bh*0.9,PI,TAU);var hP=tube(hd,function(){return 2.5;});LY(s,sol,hP.P,0);
  var lid=[[cx-bw,top],[cx-bw-10,top-40],[cx+bw-30,top-58],[cx+bw-20,top-18]];
  var body=[[cx-bw,top],[cx+bw,top],[cx+bw-6,gy],[cx-bw+6,gy]];LY(s,sol,body,0);
  var wv=[];for(var y=top+5;y<gy;y+=5){var r=[];for(var x=cx-bw+4;x<=cx+bw-4;x+=6)r.push([x,y+((x+y)%12<6?1.2:-1.2)]);wv.push(r);}clipIn(s,[serp(wv)],body);for(var x2=cx-bw+8;x2<cx+bw;x2+=12)s.push([[x2,top],[x2-0.5,gy]]);
  var cl=[[cx-140,gy+4],[cx+140,gy+4],[cx+120,194],[cx-150,194]];s.push(poly(cl));clipIn(s,[].concat(hatch(cl,8,0),hatch(cl,8,90)),cl,[body]);sol.push(cl);
  gnd(bg,R,gy-10);bg.push(tufts(4,296,gy-10,4,R));var tx=pick(R,[RR(R,20,50),RR(R,250,280)]);treeR(bg,R,tx,gy-10,RR(R,26,32),2.4);hills(bg,R,gy-12,RR(R,14,22),5);
  return fin2(s,R,bg,sol,gy-13);});

S('Tennis racket and balls',['Match Point Pending','Strings Just Restrung','Clay Court Morning','Three Balls Left','Between Sets'],function(R){
  var s=[],sol=[],cx=RR(R,130,150),ty=RR(R,166,172),a=RR(R,-0.5,-0.3);
  for(var b=0;b<3;b++){var bx=cx+70+b*RR(R,24,28),by=ty-12-(b===1?18:0);var P=EP(bx,by,11,11);LY(s,sol,P,0);s.push(curve([[bx-10,by-4],[bx-2,by],[bx-4,by+10]],4));s.push(curve([[bx+10,by+4],[bx+2,by],[bx+4,by-10]],4));shadeE(s,bx,by,11,11,1.4,60,1,0.4);}
  var hc=[cx,ty-60];var head=rotateAbout(EP(hc[0],hc[1],46,36),hc[0],hc[1],a);LY(s,sol,head,0);var inn=rotateAbout(EP(hc[0],hc[1],40,30),hc[0],hc[1],a);s.push(poly(inn));
  clipIn(s,[].concat(hatch(inn,5,a*57),hatch(inn,5,a*57+90)),inn);
  var th=rotateAbout([[hc[0]+44,hc[1]-8],[hc[0]+70,hc[1]],[hc[0]+44,hc[1]+8]],hc[0],hc[1],a);s.push(th);
  var gr=rotateAbout(RP(hc[0]+70,hc[1]-6,hc[0]+140,hc[1]+6),hc[0],hc[1],a);LY(s,sol,gr,0);clipIn(s,[zz(hc[0]+60,hc[0]+150,hc[1]-60,hc[1]+60,5)].map(function(z){return rotateAbout(z,hc[0],hc[1],a+0.6);}),gr);
  var net=[];return onT(s,R,ty,sol);});

S('Flute and music stand',['Practice Hour','Silver Breath','Etude in the Afternoon','Page Turned Early','Before the Recital'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),fy=RR(R,176,182);
  var fa=RR(R,-0.35,-0.2),f0=[cx-120,fy-30],L=230;var dir=[Math.cos(fa),Math.sin(fa)],nrm=[-dir[1],dir[0]];
  function at(t,o){return [f0[0]+dir[0]*t+nrm[0]*o,f0[1]+dir[1]*t+nrm[1]*o];}
  for(var k=0;k<12;k++){var t=60+k*13;LY(s,sol,EP.apply(null,at(t,-4).concat([3.2,3.2])),k%3===0?0.8:0,0);s.push([at(t,-4),at(t+6,-6)]);}
  var tube1=[at(0,-3),at(L,-3),at(L,3),at(0,3)];LY(s,sol,tube1,0);s.push([at(0,0),at(L,0)]);[40,120,200].forEach(function(t){s.push([at(t,-3),at(t,3)]);});
  s.push(EP.apply(null,at(18,-3).concat([4,2])));
  var mx=cx+RR(R,30,50),dt=fy-150,desk=[[mx-50,dt],[mx+50,dt-6],[mx+54,dt+56],[mx-46,dt+62]];LY(s,sol,desk,0);
  for(var st=0;st<4;st++){var y=dt+8+st*12;for(var l=0;l<5;l++)s.push([[mx-44,y+l*2],[mx+48,y+l*2-5]]);for(var n=0;n<4;n++){var nx=mx-34+n*22+RR(R,-3,3),ny=y+RR(R,0,8);s.push(circle(nx,ny,1.6));s.push([[nx+1.6,ny],[nx+1.6,ny-8]]);}}
  var lip=[[mx-48,dt+62],[mx+56,dt+56],[mx+56,dt+60],[mx-48,dt+66]];LY(s,sol,lip,0.8,0);
  var pole=RP(mx+2,dt+64,mx+6,fy-30);LY(s,sol,pole,0);[-1,0,1].forEach(function(o){s.push([[mx+4,fy-30],[mx+4+o*30,fy+4]]);});
  return room(s,R,fy-RR(R,8,14),sol,'stripes');});

S('Oud',['Pear-Shaped Song','Eleven Strings','Rosewood and Gut','Evening Taqsim','Bent-Back Neck'],function(R){
  var s=[],sol=[],cx=RR(R,130,150),cy=RR(R,108,116),a=RR(R,-0.35,-0.2);
  var body=blob([[cx-70,cy],[cx-50,cy-44],[cx,cy-50],[cx+40,cy-30],[cx+56,cy],[cx+40,cy+30],[cx,cy+50],[cx-50,cy+44]],6);body=rotateAbout(body,cx,cy,a);LY(s,sol,rotateAbout(RP(cx+52,cy-7,cx+130,cy+7),cx,cy,a),0);
  var neck=rotateAbout(RP(cx+52,cy-7,cx+130,cy+7),cx,cy,a);function PB(P){return rotateAbout(rotateAbout(P,cx+130,cy,0.6),cx,cy,a);}var pb=PB([[cx+130,cy-7],[cx+170,cy-6],[cx+170,cy+6],[cx+130,cy+7]]);LY(s,sol,pb,1.2,0);
  for(var p=0;p<5;p++){s.push(PB([[cx+136+p*7,cy-6],[cx+136+p*7,cy-16]]));s.push(PB([[cx+139+p*7,cy+6],[cx+139+p*7,cy+16]]));}
  LY(s,sol,body,0);var ros=rotateAbout(EP(cx+8,cy,12,12),cx,cy,a);s.push(poly(ros));s.push(rotateAbout(EP(cx+8,cy,7,7),cx,cy,a));
  for(var i=0;i<8;i++){var an=i/8*TAU;s.push(rotateAbout([[cx+8,cy],[cx+8+11*Math.cos(an),cy+11*Math.sin(an)]],cx,cy,a));}
  var ribs=[];for(var r=-40;r<=40;r+=8)ribs.push(rotateAbout([[cx-70,cy+r*0.2],[cx+56,cy+r]],cx,cy,a));clipIn(s,ribs,body,[ros]);
  var br=rotateAbout(RP(cx-44,cy-12,cx-38,cy+12),cx,cy,a);LY(s,sol,br,0);
  for(var k=-5;k<=5;k+=2)s.push(rotateAbout([[cx-41,cy+k],[cx+134,cy+k*0.6]],cx,cy,a));
  var pk=rotateAbout(RP(cx-30,cy-40,cx+20,cy-34),cx,cy,a);
  var fy=RR(R,176,182);var rug=[[10,fy],[290,fy],[296,196],[4,196]];s.push(poly(rug));s.push(zz(20,280,fy+4,fy+10,8));
  return room(s,R,fy-2,sol,'stripes');});

S('Koto',['Thirteen Bridges','Paulownia Floor Harp','Plucked Under Lanterns','Silk Strings, Low Room','Autumn Moon Tuning'],function(R){
  var s=[],sol=[],fy=RR(R,176,182),x0=RR(R,20,30),x1=RR(R,270,280),y0=fy-RR(R,56,64),y1=fy-14;
  var top=[[x0,y0+14],[x1,y0],[x1,y0+12],[x0,y0+28]];var side=[[x0,y0+28],[x1,y0+12],[x1,y0+30],[x0,y1]];
  for(var b=0;b<13;b++){var t=0.18+b*0.055+RR(R,-0.01,0.01),bx=x0+(x1-x0)*t,yt=y0+14-(14)*t,yb=y0+28-16*t;var br=[[bx-3,yb-1],[bx,yt-6],[bx+3,yb-1]];LY(s,sol,br,0);}
  LY(s,sol,top,0);LY(s,sol,side,RR(R,2,2.4),80);
  for(var k=0;k<13;k++){var f=k/12;s.push([[x0+6,y0+15+f*12],[x1-4,y0+1+f*10]]);}
  var leg=[[x0+10,y1],[x0+20,y1],[x0+20,fy],[x0+10,fy]];LY(s,sol,leg,1,90);var leg2=[[x1-20,y0+30],[x1-10,y0+30],[x1-10,fy-8],[x1-20,fy-8]];LY(s,sol,leg2,1,90);
  var cu=EP(150,fy+8,60,6);LY(s,sol,cu,0);
  var lx=pick(R,[RR(R,40,60),RR(R,230,250)]),lan=[[lx-14,40],[lx+14,40],[lx+18,70],[lx+14,100],[lx-14,100],[lx-18,70]];LY(s,sol,lan,0);s.push(rows(lx-16,lx+16,46,96,7));s.push([[lx,4],[lx,40]]);
  var sc=RP(4,4,296,fy-8),f=[];var g=RR(R,24,30);for(var x=4;x<=296;x+=g)f.push([[x,4],[x,fy-8]]);for(var y=4;y<fy-8;y+=g*1.3)f.push([[4,y],[296,y]]);behind(s,f,sol);
  var fl=[];floorS(fl,R,fy-6,RI(R,10,14));behind(s,fl,sol);behind(s,[[[4,fy-8],[296,fy-8]]],sol);
  return s;});

S('Castanets',['Click of the Fingers','Flamenco Night','Shells of Wood','Heels and Rhythm','Pair on a Red Cord'],function(R){
  var s=[],sol=[],ty=RR(R,164,170),cx=RR(R,130,150);
  function cast(x,y,a,o){var P=rotateAbout(blob([[x-34,y],[x-24,y-30],[x+10,y-38],[x+36,y-20],[x+36,y+10],[x+10,y+28],[x-24,y+24]],6),x,y,a);LY(s,sol,P,0);
    s.push(rotateAbout(EP(x+2,y-2,22,18),x,y,a));H(s,rotateAbout(EP(x+2,y-2,22,18).slice(0,-1),x,y,a),1.5,30+o);H(s,P,2.6,-40+o);
    var ear=rotateAbout([[x-34,y-6],[x-44,y-8],[x-44,y+6],[x-34,y+4]],x,y,a);s.push(ear);s.push(rotateAbout(circle(x-40,y-1,2),x,y,a));return P;}
  var sh=[[cx-120,ty]].concat(curve([[cx-120,ty],[cx-110,ty-30],[cx-90,ty-36],[cx-70,ty-20],[cx-60,ty]],5));LY(s,sol,sh,0);behind(s,hatch(sh,3,45),[]);behind(s,hatch(sh,3,-45),[]);s.push(fringe(cx-120,cx-58,ty,-6,2.5,R));
  cast(cx,ty-60,RR(R,-0.3,0),0);cast(cx+RR(R,70,80),ty-46,RR(R,0,0.3),60);
  s.push(curve([[cx-42,ty-62],[cx-70,ty-40],[cx-40,ty-20],[cx+20,ty-6],[cx+40,ty-46]],6));
  var fan=[[cx+130,ty-4]];for(var i=0;i<=8;i++){var an=PI+i/8*PI*0.8;fan.push([cx+130+60*Math.cos(an+0.4),ty-4+60*Math.sin(an+0.4)]);}fan.push([cx+130,ty-4]);LY(s,sol,fan,0);
  for(var j=0;j<=8;j++){var an2=PI+j/8*PI*0.8;s.push([[cx+130,ty-4],[cx+130+58*Math.cos(an2+0.4),ty-4+58*Math.sin(an2+0.4)]]);}s.push(arc(cx+130,ty-4,40,40,PI+0.4,PI*1.8+0.4));
  return onT(s,R,ty,sol);});

// ---- batch 19 chunk C: vehicles, places ----
S('Road grader',['Long Blade, Slow Pass','Gravel Road Repair','Leveling the County Line','Six Wheels and a Blade','Spring Road Work'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),gy=RR(R,176,182);
  function W(x,r){tyre(s,sol,x,gy-r,r,1.3);}
  W(cx+d*96,20);W(cx-d*58,20);W(cx-d*102,20);
  var cab=[[cx-d*92,gy-50],[cx-d*88,gy-98],[cx-d*40,gy-98],[cx-d*36,gy-50]];LY(s,sol,cab,0);win(s,Math.min(cx-d*84,cx-d*48),gy-92,36,26,0);
  var eng=[[cx-d*30,gy-40],[cx-d*30,gy-66],[cx-d*124,gy-66],[cx-d*128,gy-40]];var engB=RP(Math.min(cx-d*126,cx-d*36),gy-62,Math.max(cx-d*126,cx-d*36),gy-40);LY(s,sol,engB,RR(R,2.2,2.6),90);
  var fr=tube([[cx-d*36,gy-56],[cx+d*30,gy-70],[cx+d*96,gy-52]],function(){return 5;});LY(s,sol,fr.P,1.4,d*20);
  var bl=[[cx-d*30,gy-6],[cx+d*50,gy-2]];var blade=tube(curve([[cx-d*26,gy-2],[cx+d*12,gy-10],[cx+d*54,gy-4]],5),function(){return 4;});LY(s,sol,blade.P,1.2,0);
  s.push([[cx,gy-64],[cx+d*10,gy-8]]);s.push([[cx+d*20,gy-66],[cx+d*24,gy-8]]);s.push(circle(cx+d*16,gy-30,10));
  var ex=[cx-d*60,gy-98];s.push([ex,[ex[0],gy-108]]);LY(s,sol,RP(ex[0]-2,gy-116,ex[0]+2,gy-98),0);
  var pile=[];for(var x=4;x<=296;x+=3)pile.push([x,gy-(Math.abs(x-cx-d*20)<70?0:4)+RR(R,-1,1)]);
  s.push(serp([wave(4,296,gy,0.6,8,0),wave(4,296,gy+4,0.8,10,1)]));
  bg.push(rows(4,296,gy+8,194,RR(R,5,6)));for(var c=0;c<RI(R,3,5);c++){var tx=RR(R,10,290);if(Math.abs(tx-cx)<130)continue;bg.push([[tx,gy],[tx,gy-30]]);bg.push(rect(tx-9,gy-42,tx+9,gy-30));}
  hills(bg,R,gy-2,RR(R,20,34),5);return fin2(s,R,bg,sol,gy-3);});

S('Punt on a river',['Pole and Glide','Under the Willows','Summer Afternoon on the Cam','Slow Water, Straw Hats','Push Off the Bottom'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),wy=RR(R,140,146);
  var px=cx+d*70,pl=tube([[px+d*16,wy-110],[px,wy-30],[px-d*14,wy+40]],function(){return 1.6;});LY(s,sol,pl.P,0);
  var man=[px,wy-20];LY(s,sol,EP(man[0],wy-78,7,7),0);var hat=[[man[0]-14,wy-84],[man[0]+14,wy-84],[man[0]+8,wy-90],[man[0]-8,wy-90]];LY(s,sol,hat,1,0);
  var torso=[[man[0]-8,wy-70],[man[0]+8,wy-70],[man[0]+9,wy-40],[man[0]-9,wy-40]];LY(s,sol,torso,0);s.push([[man[0]-6,wy-40],[man[0]-8,wy-14]]);s.push([[man[0]+6,wy-40],[man[0]+8,wy-14]]);
  s.push([[man[0]+d*6,wy-66],[px+d*10,wy-80]]);s.push([[man[0]+d*6,wy-60],[px+d*4,wy-56]]);
  var p2=[cx-d*40,wy-26];LY(s,sol,EP(p2[0],wy-46,6,6),0);var sh=EP(p2[0],wy-30,10,12);LY(s,sol,sh,1.3,40);var parasol=arc(p2[0]-d*10,wy-60,26,14,PI,TAU).concat([[p2[0]+16-d*10,wy-60]]);LY(s,sol,parasol,0);s.push([[p2[0]-d*10,wy-60],[p2[0]-d*4,wy-30]]);
  var hull=[[cx-100,wy-18],[cx+100,wy-18],[cx+96,wy-2],[cx-96,wy-2]];LY(s,sol,hull,0);s.push(rows(cx-98,cx+98,wy-14,wy-4,4));s.push(RP(cx-98,wy-22,cx+98,wy-18));
  var ref=[];for(var y=wy+4;y<wy+20;y+=4)ref.push(wave(cx-96,cx+96,y,1.4,10,y));s.push(serp(ref));
  s.push([[4,wy],[296,wy]]);behind(s,[waterS(R,4,296,wy+4,194,RR(R,6,7),1)],sol);
  var wx=pick(R,[RR(R,20,50),RR(R,250,280)]);bg.push([[wx-4,wy],[wx-2,wy-60],[wx+2,wy-60],[wx+4,wy]]);for(var k=0;k<14;k++){var sx=wx-40+k*6;bg.push(curve([[wx,wy-60],[sx,wy-70+Math.abs(sx-wx)*0.2],[sx+RR(R,-2,2),wy-RR(R,4,20)]],5));}
  var bank=[];for(var x=4;x<=296;x+=4)bank.push([x,wy-6-3*Math.sin(x/23)]);bg.push(bank);hills(bg,R,wy-6,RR(R,14,24),5);
  return fin2(s,R,bg,sol,wy-8);});

S('Coracle',['Round Boat, One Paddle','Willow and Tar','River Fisherman','Spinning Downstream','Basket on the Water'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),wy=RR(R,140,148);
  var man=[cx+4,wy-30];LY(s,sol,EP(man[0],wy-76,8,8),0);LY(s,sol,[[man[0]-12,wy-66],[man[0]+12,wy-66],[man[0]+14,wy-30],[man[0]-14,wy-30]],1.6,60);
  var pad=tube([[cx-60,wy+20],[cx-20,wy-30],[cx+30,wy-90]],function(){return 1.8;});LY(s,sol,pad.P,0);var bl=lens([cx-74,wy+34],[cx-50,wy+10],7);LY(s,sol,bl,1,0);
  s.push([[man[0]-10,wy-60],[cx-14,wy-38]]);s.push([[man[0]+10,wy-58],[cx+4,wy-60]]);
  var rim=EP(cx,wy-24,60,12);var bowl=[[cx-60,wy-24]].concat(arc(cx,wy-20,60,26,PI,0).reverse()).concat([[cx+60,wy-24]]);LY(s,sol,bowl,0);
  var wv=[];for(var i=-5;i<=5;i++){wv.push(quad([cx+i*10,wy-24+Math.sqrt(1-Math.pow(i/6,2))*12],[cx+i*11,wy-4],[cx+i*8,wy+4],5));}A(s,wv);
  for(var y=wy-16;y<wy+4;y+=5)s.push(arc(cx,y-4,60-(y-wy+16)*0.8,10,0.05*PI,0.95*PI));
  s.push(poly(rim));sol.push(rim);
  var ref=[];for(var y2=wy+10;y2<wy+28;y2+=4)ref.push(wave(cx-50,cx+50,y2,1.2,8,y2));s.push(serp(ref));
  s.push([[4,wy],[296,wy]]);behind(s,[waterS(R,4,296,wy+4,194,RR(R,6,7),1)],sol);
  var bank=[];for(var x=4;x<=296;x+=4)bank.push([x,wy-4-4*Math.sin(x/31)]);bg.push(bank);for(var r=0;r<RI(R,8,12);r++){var rx=RR(R,6,294);if(Math.abs(rx-cx)<70)continue;bg.push([[rx,wy-4],[rx+RR(R,-4,4),wy-RR(R,20,40)]]);}
  for(var t=0;t<RI(R,3,4);t++){var tx=RR(R,20,280);if(Math.abs(tx-cx)<80)continue;treeR(bg,R,tx,wy-6,RR(R,18,26),2.6);}
  hills(bg,R,wy-6,RR(R,18,28),5);return fin2(s,R,bg,sol,wy-8);});

S('Dirt bike',['Mud to the Fenders','Trail Above the Quarry','Knobby Tires','Sunday Scramble','Rest at the Hilltop'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),gy=RR(R,174,180),r=RR(R,30,33);
  var fw=[cx+d*72,gy-r],rw=[cx-d*66,gy-r];
  [fw,rw].forEach(function(w){var P=EP(w[0],w[1],r,r);LY(s,sol,P,0);s.push(spikes?circle(w[0],w[1],r):0);s.push(circle(w[0],w[1],r*0.72));HX(s,[P,EP(w[0],w[1],r*0.72,r*0.72)],1.4,30);
    var tq=[];for(var k=0;k<=40;k++){var a=k/40*TAU;tq.push([w[0]+(k%2?r+2.5:r)*Math.cos(a),w[1]+(k%2?r+2.5:r)*Math.sin(a)]);}s.push(tq);
    for(var sp=0;sp<12;sp++){var b=sp/12*TAU;s.push([w,[w[0]+r*0.7*Math.cos(b),w[1]+r*0.7*Math.sin(b)]]);}s.push(circle(w[0],w[1],4));});
  var fork=tube([[fw[0],fw[1]],[cx+d*48,gy-104]],function(){return 3;});LY(s,sol,fork.P,1,0);
  var bar=[[cx+d*40,gy-112],[cx+d*60,gy-108]];s.push(bar);s.push([[cx+d*48,gy-104],[cx+d*48,gy-112]]);
  var ff=[[cx+d*54,gy-r-36],[cx+d*96,gy-r-30],[cx+d*86,gy-r-26]];s.push(ff);
  var tank=blob([[cx+d*40,gy-96],[cx+d*10,gy-102],[cx-d*20,gy-92],[cx-d*10,gy-80],[cx+d*34,gy-80]],4);LY(s,sol,tank,0);
  var seat=[[cx-d*16,gy-92],[cx-d*80,gy-90],[cx-d*84,gy-84],[cx-d*16,gy-84]];LY(s,sol,seat,1.2,0);
  var rf=[[cx-d*60,gy-84],[cx-d*104,gy-80],[cx-d*100,gy-74],[cx-d*56,gy-76]];LY(s,sol,rf,0);
  var eng=rrect(Math.min(cx-d*18,cx+d*28),gy-78,Math.max(cx-d*18,cx+d*28),gy-46,5);LY(s,sol,eng,0);s.push(rows(Math.min(cx-d*14,cx+d*24),Math.max(cx-d*14,cx+d*24),gy-74,gy-50,4));
  s.push([[cx-d*18,gy-60],rw]);s.push([[cx-d*10,gy-50],[rw[0],rw[1]+4]]);var ex=tube(curve([[cx+d*20,gy-60],[cx+d*30,gy-40],[cx-d*20,gy-56],[cx-d*70,gy-70]],5),function(){return 2.5;});LY(s,sol,ex.P,0);
  var fr=[[cx+d*40,gy-92],[cx+d*24,gy-46],[cx-d*18,gy-80]];s.push(fr);
  var tr=[];for(var x=4;x<=296;x+=4)tr.push([x,gy+3*Math.sin(x/30)]);s.push(tr);
  gnd(bg,R,gy+2);bg.push(tufts(4,296,gy,5,R));var pk=[[4,gy-30]];for(var x2=4;x2<=296;x2+=RR(R,28,40))pk.push([x2,gy-RR(R,30,70)]);pk.push([296,gy-36]);bg.push(pk);H(bg,pk.concat([[296,gy-2],[4,gy-2]]),RR(R,4,5),RR(R,50,70));
  return fin2(s,R,bg,sol,gy-3);});

S('Camper van at a campsite',['Pop Top, Pine Shade','Coffee on the Step','Weekend Off-Grid','Awning Out','Lake Just Beyond'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,130,150),gy=RR(R,174,180);
  tyre(s,sol,cx+d*52,gy-14,14,1.3);tyre(s,sol,cx-d*56,gy-14,14,1.3);
  var ch=[cx+d*104,gy-30];
  var body=[[cx-d*86,gy-14],[cx-d*86,gy-92],[cx+d*50,gy-92],[cx+d*70,gy-70],[cx+d*86,gy-56],[cx+d*86,gy-14]];LY(s,sol,body,0);
  s.push([[cx-d*86,gy-48],[cx+d*86,gy-48]]);H(s,[[cx-d*86,gy-48],[cx+d*86,gy-48],[cx+d*86,gy-14],[cx-d*86,gy-14]],RR(R,2.2,2.6),90);
  var ws=[[cx+d*48,gy-86],[cx+d*66,gy-68],[cx+d*66,gy-58],[cx+d*48,gy-58]];LY(s,sol,ws,0);for(var w=0;w<3;w++){var wx=cx-d*(70-w*36);win(s,Math.min(wx,wx+d*28),gy-84,28,22,0);}
  var top=[[cx-d*80,gy-92],[cx-d*70,gy-114],[cx+d*36,gy-110],[cx+d*44,gy-92]];LY(s,sol,top,0);s.push(zz(Math.min(cx-d*74,cx+d*38),Math.max(cx-d*74,cx+d*38),gy-108,gy-94,6));
  var aw=[[cx-d*86,gy-90],[cx-d*150,gy-80],[cx-d*150,gy-74],[cx-d*86,gy-84]];LY(s,sol,aw,0);s.push([[cx-d*146,gy-76],[cx-d*146,gy]]);
  var tb=RP(Math.min(cx-d*140,cx-d*112),gy-24,Math.max(cx-d*140,cx-d*112),gy-20);LY(s,sol,tb,0);s.push([[cx-d*136,gy-20],[cx-d*132,gy]]);s.push([[cx-d*116,gy-20],[cx-d*120,gy]]);
  for(var k=0;k<3;k++)s.push(curve([[cx-d*126,gy-26],[cx-d*(126+k*6),gy-40],[cx-d*(122+k*4),gy-54]],4));LY(s,sol,EP(cx-d*126,gy-28,4,3),0);
  gnd(bg,R,gy);for(var t=0;t<RI(R,4,7);t++){var tx=RR(R,10,290);if(Math.abs(tx-cx)<110)continue;pineT(bg,tx,gy,RR(R,1.4,2.2),2.4);}
  hills(bg,R,gy-2,RR(R,26,40),5);return fin2(s,R,bg,sol,gy-3);});

S('Circus big top',['Ringmaster\'s Evening','Canvas and Flags','The Show Comes to Town','Striped Under the Stars','Two Shows Daily'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,176,182),pk=gy-RR(R,140,150),w=RR(R,120,130);
  var fl=[[cx,pk],[cx,pk-20],[cx+14,pk-15],[cx,pk-10]];s.push(fl);
  var roof=[[cx-w,gy-62]].concat(quad([cx-w,gy-62],[cx-w*0.4,gy-80],[cx,pk],12)).concat(quad([cx,pk],[cx+w*0.4,gy-80],[cx+w,gy-62],12));LY(s,sol,roof,0);
  for(var i=-4;i<=4;i++){var x=cx+i*w/4.5;s.push([[cx,pk],[x,gy-64-Math.max(0,8-Math.abs(i)*2)]]);}
  for(var j=-4;j<4;j+=2){var x0=cx+j*w/4.5,x1=cx+(j+1)*w/4.5;behind(s,hatch([[cx,pk],[x0,gy-64],[x1,gy-64]],RR(R,2.6,3),70+j*4),[]);}
  var scal=[[cx-w,gy-62]];for(var x2=cx-w;x2<cx+w;x2+=12)A(scal,arc(x2+6,gy-62,6,6,PI,0).slice(1));s.push(scal);
  var wall=RP(cx-w+6,gy-62,cx+w-6,gy);LY(s,sol,wall,0);var st=[];for(var x3=cx-w+6,c=0;x3<cx+w-6;x3+=14,c++)if(c%2)st.push(RP(x3,gy-56,x3+14,gy));st.forEach(function(P){H(s,P,2.4,90);});
  var door=[[cx-16,gy],[cx-16,gy-34]].concat(arc(cx,gy-34,16,16,PI,TAU)).concat([[cx+16,gy]]);s.push(door);H(s,RP(cx-14,gy-32,cx+14,gy),1.4,0);
  [[cx-w*0.55,pk+34],[cx+w*0.55,pk+34]].forEach(function(p){s.push([[p[0],p[1]+8],[p[0],p[1]-12],[p[0]+10,p[1]-8],[p[0],p[1]-4]]);});
  bg.push(flagLine([4,gy-120],[cx-2,pk+4],14,6,6));bg.push(flagLine([cx+2,pk+4],[296,gy-120],14,6,6));
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));return fin2(s,R,bg,sol,gy-3);});

S('Shipwreck on the sand',['Ribs at Low Tide','What the Storm Left','Bones of a Schooner','Salt and Timber','Ghost of the Shoals'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),gy=RR(R,150,158);
  var keel=[[cx-d*110,gy-4],[cx+d*100,gy+2]];var kl=tube(curve([[cx-d*110,gy],[cx,gy+4],[cx+d*100,gy+2]],6),function(){return 3;});LY(s,sol,kl.P,1.2,0);
  var stem=tube(curve([[cx+d*100,gy+2],[cx+d*116,gy-30],[cx+d*120,gy-70]],6),function(){return 3.5;});LY(s,sol,stem.P,1.2,90);
  for(var i=0;i<RI(R,8,10);i++){var x=cx-d*96+d*i*22,h=RR(R,50,80)*(1-Math.abs(i-4.5)/9);var rib=tube(curve([[x,gy+2],[x-d*14,gy-h*0.5],[x-d*6,gy-h]],5),function(u){return 3-u*1.6;});LY(s,sol,rib.P,i%2?1.2:0,90);}
  var pl=[[cx-d*80,gy-14],[cx-d*10,gy-24],[cx+d*50,gy-18]];var plank=tube(curve(pl,5),function(){return 3;});LY(s,sol,plank.P,1,0);
  var mast=tube([[cx-d*20,gy],[cx+d*30,gy-110]],function(u){return 3.5-u*1.5;});LY(s,sol,mast.P,1.4,60);s.push(curve([[cx+d*28,gy-104],[cx+d*60,gy-60],[cx+d*70,gy-6]],5));
  for(var b=0;b<RI(R,2,4);b++){var bx=RR(R,10,290);if(Math.abs(bx-cx)<130)continue;LY(s,sol,EP(bx,gy+20,RR(R,8,14),5),1.4,0);}
  s.push(tufts?wave(4,296,gy+30,2,30,0):0);var sand=[];for(var y=gy+8;y<194;y+=RR(R,6,8))sand.push(wave(4,296,y,1.4,RR(R,24,40),y));behind(s,[serp(sand)],sol);
  var sy=gy-RR(R,20,28);bg.push([[4,sy],[296,sy]]);bg.push(serp([wave(4,296,sy+6,2,20,0),wave(4,296,sy+11,2,26,1),wave(4,296,sy+16,1.5,30,2)]));
  return fin2(s,R,bg,sol,sy-2);});

S('Railway tunnel in a hillside',['Into the Dark','Portal of Cut Stone','Last Light Before the Hill','Smoke Out the Far End','Line Through the Ridge'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,130,170),gy=RR(R,178,184),tw=RR(R,40,46),th=RR(R,50,56);
  var ar=archP(cx,gy-20,tw,th);LY(s,sol,ar,0);H(s,ar,1.9,0);
  var pt=[[cx-tw-26,gy-20],[cx-tw-26,gy-20-th-tw-22],[cx+tw+26,gy-20-th-tw-22],[cx+tw+26,gy-20]];var vs=[];for(var k=0;k<11;k++){var a=PI+k/10*PI;vs.push([[cx+tw*Math.cos(a),gy-20-th+tw*Math.sin(a)],[cx+(tw+12)*Math.cos(a),gy-20-th+(tw+12)*Math.sin(a)]]);}A(s,vs);s.push(arc(cx,gy-20-th,tw+12,tw+12,PI,TAU));
  s.push(poly(pt));behind(s,[brickS(cx-tw-26,gy-20-th-tw-22,cx+tw+26,gy-20,RR(R,12,15),7)],[ar,arc(cx,gy-20-th,tw+12,tw+12,PI,TAU).concat([[cx+tw,gy-20],[cx-tw,gy-20]])]);sol.push(pt);
  s.push(RP(cx-tw-30,gy-24-th-tw-22,cx+tw+30,gy-20-th-tw-22));
  var tr=[];var vx=cx,vy=gy-26;[-1,1].forEach(function(sd){s.push([[cx+sd*tw*0.5,gy-20],[cx+sd*70,196]]);});
  var sl=[];for(var y=gy-16;y<196;y+=Math.max(3,(y-gy+30)*0.3)){var f=(y-gy+20)/(196-gy+20);sl.push([[cx-tw*0.6-f*30,y],[cx+tw*0.6+f*30,y]]);}A(s,sl);
  var hill=[[4,gy-30]];for(var x=4;x<=296;x+=8)hill.push([x,gy-20-th-tw-24-50*Math.sin((x-4)/292*PI)*RR(R,0.8,1)+Math.abs(x-cx)*0.1]);hill.push([296,gy-20]);
  bg.push(hill);H(bg,hill.concat([[296,gy],[4,gy]]),RR(R,4,5),RR(R,20,40));for(var t=0;t<RI(R,4,7);t++){var tx=RR(R,10,290);if(Math.abs(tx-cx)<80)continue;treeR(bg,R,tx,interpY(hill,tx)+20,RR(R,8,12),2.2);}
  gnd(bg,R,gy);return fin2(s,R,bg,sol,Math.min(gy-3,90));});

S('Rock arch in the desert',['Window in the Sandstone','Sky Through Stone','Ten Thousand Winters','Red Rock Gateway','Light Through the Span'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,174,180),w=RR(R,90,100),h=RR(R,100,110);
  var out=[[cx-w-10,gy]].concat(curve([[cx-w-10,gy],[cx-w-4,gy-h*0.6],[cx-w*0.6,gy-h],[cx,gy-h-8],[cx+w*0.6,gy-h+2],[cx+w+4,gy-h*0.5],[cx+w+12,gy]],6));
  var inn=[[cx-w+26,gy]].concat(curve([[cx-w+26,gy],[cx-w+20,gy-h*0.5],[cx-w*0.4,gy-h+28],[cx,gy-h+24],[cx+w*0.4,gy-h+30],[cx+w-22,gy-h*0.4],[cx+w-18,gy]],6));
  var shape=out.concat(inn.slice().reverse());LY(s,sol,shape,0);HX(s,[shape],RR(R,2.6,3),RR(R,-15,15));
  for(var k=0;k<5;k++){var y=gy-h+10+k*16;s.push(curve([[cx-w-6+k*2,y+30],[cx-w+10,y+26]],2));s.push(curve([[cx+w+8-k*2,y+30],[cx+w-12,y+26]],2));}
  for(var b=0;b<RI(R,3,5);b++){var bx=RR(R,10,290);if(Math.abs(bx-cx)<w+20)continue;var bw=RR(R,10,22);LY(s,sol,stone(R,bx-bw,gy-bw,bx+bw,gy+2),2,60);}
  var cac=RR(R,cx-w+40,cx+w-40);var cP=[[cac-4,gy],[cac-4,gy-40],[cac+4,gy-40],[cac+4,gy]];LY(s,sol,cP,0);s.push([[cac-4,gy-24],[cac-12,gy-24],[cac-12,gy-34]]);s.push([[cac+4,gy-18],[cac+12,gy-18],[cac+12,gy-30]]);
  var mesa=[[4,gy-30],[30,gy-30],[36,gy-70],[90,gy-70],[96,gy-30],[210,gy-30],[216,gy-56],[262,gy-56],[268,gy-30],[296,gy-30]];bg.push(mesa);H(bg,mesa.concat([[296,gy],[4,gy]]),RR(R,4.5,5.5),RR(R,60,70));
  gnd(bg,R,gy);return fin2(s,R,bg,sol,gy-31);});

S('Cobbled alley with steps',['Up to the Old Town','Shutters and Geraniums','Steps Worn Smooth','Lane Behind the Square','Shade at Noon'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,186,190),ty=RR(R,98,106);
  var lw=RR(R,70,80),rw=RR(R,70,80);
  var Lw=[[4,4],[cx-lw*0.4,4],[cx-lw*0.4,ty],[cx-lw,gy],[4,gy]],Rw=[[296,4],[cx+rw*0.4,4],[cx+rw*0.4,ty],[cx+rw,gy],[296,gy]];
  LY(s,sol,Lw,0);LY(s,sol,Rw,0);
  for(var i=0;i<4;i++){var y=20+i*36;win(s,30,y,24,22,0);s.push(RP(26,y-2,58,y));s.push(RP(26,y+22,58,y+26));var bx=[[30,y+26]];for(var f=0;f<5;f++)A(bx,arc(33+f*5,y+26,2.5,3,PI,0).slice(1));s.push(bx);
    win(s,246,y+6,24,22,0);s.push(RP(240,y+4,248,y+30));s.push(RP(268,y+4,276,y+30));}
  behind(s,[rows(4,cx-lw*0.4,8,gy,RR(R,7,9))],[RP(26,4,62,196)]);behind(s,hatch(Rw,RR(R,2.4,2.8),70),[RP(236,4,280,196)]);
  var n=RI(R,7,9),st=[];for(var k=0;k<n;k++){var f0=k/n,f1=(k+1)/n,y0=gy-(gy-ty)*f0,y1=gy-(gy-ty)*f1,xl=cx-lw+(lw*0.6)*f0,xr=cx+rw-(rw*0.6)*f0;st.push([[xl,y0],[xr,y0]]);st.push([[xr,y0],[xr,y1+((y0-y1)*0.4)]]);
    st.push([[xl,y1+(y0-y1)*0.4],[xr,y1+(y0-y1)*0.4]]);}A(s,st);
  var arch=archP(cx,ty,lw*0.4-2,10);s.push(arch);behind(s,hatch(RP(cx-lw*0.4,4,cx+rw*0.4,ty),RR(R,4,5),0),[arch]);
  var lamp=[cx-lw*0.4-14,60];s.push([[cx-lw*0.4,60],lamp]);LY(s,sol,[[lamp[0]-6,lamp[1]],[lamp[0]+6,lamp[1]],[lamp[0]+4,lamp[1]+14],[lamp[0]-4,lamp[1]+14]],1,0);
  return s;});

S('Yucca in bloom',['Candle of the Desert','Spike of White Bells','Bayonets and Blossom','Moth Season','Flowering on the Mesa'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,176,182),ry=gy-RR(R,60,66);
  var st=tube([[cx,ry],[cx+RR(R,-6,6),ry-60],[cx+RR(R,-4,4),24]],function(u){return 2.4-u*1.4;});
  for(var b=0;b<RI(R,16,20);b++){var t=b/19,y=ry-20-t*(ry-40),side=b%2?1:-1,w=(1-t)*22+6,x=cx+side*RR(R,2,w),bell=[[x-4,y-4],[x+4,y-4],[x+5,y+4]].concat(arc(x,y+4,5,3,0,PI)).concat([[x-5,y+4]]);LY(s,sol,bell,0);s.push([[x,y-4],[cx,y-8]]);}
  LY(s,sol,st.P,0);
  for(var l=0;l<RI(R,17,20);l++){var a=PI+l/19*PI+RR(R,-0.05,0.05),L=RR(R,40,62),tip=[cx+L*Math.cos(a)*1.2,ry+10+L*Math.sin(a)*0.9];var lf=lens([cx,ry+14],tip,RR(R,2.5,3.5));LY(s,sol,lf,l%3===0?1:0,90);}
  var trunk=[[cx-8,gy],[cx-6,ry+14],[cx+6,ry+14],[cx+8,gy]];LY(s,sol,trunk,0);s.push(fringe(cx-8,cx+8,ry+16,20,2,R));H(s,trunk,2,30);
  for(var r=0;r<RI(R,3,5);r++){var rx=RR(R,10,290);if(Math.abs(rx-cx)<70)continue;var rw=RR(R,10,20);LY(s,sol,stone(R,rx-rw,gy-rw*0.8,rx+rw,gy+2),2,60);}
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,3,R));var mesa=[[4,gy-24],[40,gy-24],[46,gy-60],[110,gy-62],[116,gy-24],[296,gy-28]];bg.push(mesa);H(bg,mesa.concat([[296,gy-2],[4,gy-2]]),RR(R,4.5,5.5),70);
  return fin2(s,R,bg,sol,gy-25);});

S('Cork oak',['Stripped to the Red','Bark Harvest Year','Montado Shade','Old Tree, Thick Coat','Number Painted on the Trunk'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,176,182);
  var tr=[[cx-16,gy],[cx-14,gy-50],[cx-40,gy-80],[cx-30,gy-84],[cx-6,gy-64],[cx+4,gy-90],[cx+14,gy-88],[cx+12,gy-60],[cx+44,gy-84],[cx+52,gy-78],[cx+16,gy-46],[cx+18,gy]];LY(s,sol,tr,0);
  var stripped=[[cx-15,gy-4],[cx+17,gy-4],[cx+16,gy-30],[cx-15,gy-34]];s.push(poly(stripped));H(s,stripped,1.4,0);
  behind(s,[serp((function(){var r=[];for(var x=cx-14;x<cx+16;x+=3.5)r.push([[x,gy-36],[x+RR(R,-2,2),gy-90]]);return r;})())],[stripped,RP(0,0,300,gy-92)]);
  var cr=[];var cy=gy-110;var crown=scallop(cx,cy,RR(R,110,120),RR(R,34,40),RI(R,14,18),0.12);crown.pop();crown=crown.filter(function(p){return p[1]<gy-74||Math.abs(p[0]-cx)>60;});
  LY(s,sol,crown,0);behind(s,hatch(crown,RR(R,2.6,3),RR(R,20,40)),[RP(0,cy+6,300,200)]);behind(s,hatch(crown,RR(R,4,4.6),RR(R,-30,-10)),[RP(0,0,300,cy+6)]);
  for(var k=0;k<RI(R,2,4);k++){var px=RR(R,20,280);if(Math.abs(px-cx)<60)continue;var pig=blob([[px-14,gy-10],[px-10,gy-20],[px+10,gy-22],[px+18,gy-14],[px+14,gy-4],[px-12,gy-4]],4);LY(s,sol,pig,1.4,60);s.push([[px-8,gy-4],[px-8,gy]]);s.push([[px+10,gy-4],[px+10,gy]]);}
  gnd(bg,R,gy);bg.push(tufts(4,296,gy,4,R));hills(bg,R,gy-2,RR(R,14,24),5);return fin2(s,R,bg,sol,gy-3);});

S('Crocuses in the grass',['First Color of March','Purple Through the Thaw','Cups Open to the Sun','Lawn in Early Spring','Little Flames'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,150,160),n=RI(R,7,10);
  for(var i=0;i<n;i++){var x=20+i*260/(n-1)+RR(R,-8,8),b=gy+RR(R,0,30),h=RR(R,40,70),sz=RR(R,8,12)*(0.7+0.4*(b-gy)/30);
    var top=b-h,cup=[[x-sz,top]].concat(quad([x-sz,top],[x-sz*0.9,top+sz*1.8],[x,top+sz*2.1],6)).concat(quad([x,top+sz*2.1],[x+sz*0.9,top+sz*1.8],[x+sz,top],6));
    var pet=[[x-sz,top],[x-sz*0.5,top-sz*1.3],[x,top-sz*0.2],[x+sz*0.5,top-sz*1.4],[x+sz,top]];LY(s,sol,cup.concat(pet.slice(1).reverse()).concat([[x-sz,top]]),0);
    var mid=[[x,top-sz*0.2],[x,top+sz*2]];s.push(mid);if(i%2)H(s,cup,1.3,70);else H(s,cup,2,-30);
    s.push([[x,top+sz*2.1],[x,b]]);for(var l=0;l<3;l++){var lx=x+(l-1)*3;s.push([[x,b],[lx+(l-1)*6,b-h*RR(R,0.6,0.9)]]);}}
  var p=[],d=1;for(var y=gy-4;y<196;y+=RR(R,4.5,5.5)){var g=grass(4,296,y,RR(R,4,6),RR(R,4,6),R);if(d<0)g.reverse();A(p,g);d=-d;}behind(s,[p],sol);
  var fy=gy-RR(R,40,50);bg.push([[4,fy],[296,fy]]);for(var x2=10;x2<296;x2+=RR(R,12,16))bg.push(RP(x2,fy-30,x2+8,fy));bg.push([[4,fy-22],[296,fy-22]]);
  behind(s,bg,sol);return sky2(s,R,fy-31,sol);});

S('Dahlias in a vase',['Pompoms on the Mantel','Late Summer Cut','Petal on Petal','Garden Brought Indoors','Dinner-Plate Blooms'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),ty=RR(R,166,172),vy=ty-70;
  var heads=[[cx,vy-80,26],[cx-46,vy-56,22],[cx+48,vy-60,22],[cx-20,vy-36,16],[cx+24,vy-30,16]];
  heads.forEach(function(h,i){var x=h[0]+RR(R,-4,4),y=h[1]+RR(R,-4,4),r=h[2];for(var ring=0;ring<3;ring++){var rr=r*(1-ring*0.3),n=10+ring*-2;var P=[];for(var k=0;k<=n*3;k++){var a=k/(n*3)*TAU+ring*0.3;var bump=Math.abs(Math.sin(a*n/2));P.push([x+rr*(0.75+0.25*bump)*Math.cos(a),y+rr*(0.75+0.25*bump)*Math.sin(a)]);}
      if(ring===0)LY(s,sol,P.slice(0,-1),0);else s.push(P);}
    for(var k2=0;k2<12;k2++){var a2=k2/12*TAU;s.push([[x+r*0.25*Math.cos(a2),y+r*0.25*Math.sin(a2)],[x+r*0.72*Math.cos(a2),y+r*0.72*Math.sin(a2)]]);}H(s,EP(x,y,r*0.22,r*0.22),1,0);
    s.push(curve([[x,y+r*0.6],[(x+cx)/2,(y+vy)/2+10],[cx+(x-cx)*0.15,vy+4]],5));});
  for(var l=0;l<4;l++){var a3=PI*(1.1+l*0.27),tip=[cx+70*Math.cos(a3),vy-10+30*Math.sin(a3)];var L=lens([cx+(l-1.5)*6,vy],tip,8);LY(s,sol,L,1.4,30);}
  var vase=[[cx-20,vy]].concat(curve([[cx-20,vy],[cx-34,vy+30],[cx-26,ty-4],[cx+26,ty-4],[cx+34,vy+30],[cx+20,vy]],6));LY(s,sol,vase,0);sideShade(s,vase,0.35,1.6,70,false);s.push(EP(cx,vy,20,4));
  var pt=[cx+RR(R,60,80),ty-4];LY(s,sol,EP(pt[0],pt[1],12,4),1,0);
  return onT(s,R,ty,sol);});

S('Icicles on the eaves',['After the Freeze','Dripping at Noon','Teeth of the Roof','January Glass','Cold Snap'],function(R){
  var s=[],sol=[],bg=[],ey=RR(R,56,66);
  var roof=[[4,4],[296,4],[296,ey],[4,ey]];LY(s,sol,roof,0);behind(s,[rows(4,296,8,ey-10,RR(R,5,6))],[]);s.push(RP(4,ey-10,296,ey));
  var sn=[[4,ey-10]];for(var x=4;x<=296;x+=6)sn.push([x,ey-14-RR(R,0,4)]);sn.push([296,ey-10]);s.push(sn);
  var ic=[];for(var x2=8;x2<292;x2+=RR(R,6,11)){var L=RR(R,10,70)*(0.5+0.5*Math.abs(Math.sin(x2/40))),w=RR(R,2.5,4);var P=[[x2-w,ey],[x2-w*0.4,ey+L*0.6],[x2,ey+L],[x2+w*0.4,ey+L*0.6],[x2+w,ey]];LY(s,sol,P,0);if(L>30)s.push([[x2-w*0.3,ey+4],[x2-w*0.1,ey+L*0.7]]);ic.push(P);}
  var wy=ey+RR(R,40,50);var wd=RP(RR(R,60,90),wy,RR(R,170,200),196);
  var wall=RP(4,ey,296,196);var lg=[];for(var y=ey+6;y<196;y+=RR(R,9,11))lg.push(wave(4,296,y,0.8,60,y));behind(s,[serp(lg)],sol.concat([wd]));
  LY(s,sol,wd,0);var mx=(wd[0][0]+wd[1][0])/2;s.push([[mx,wy],[mx,196]]);s.push([[wd[0][0],wy+40],[wd[1][0],wy+40]]);
  behind(s,hatch(wd,RR(R,4,5),RR(R,30,50)),[]);
  return s;});

S('Sun setting over the sea',['Last Light on the Swell','Golden Path to Shore','Evening Watch','Half a Sun Left','Low Tide at Dusk'],function(R){
  var s=[],sol=[],bg=[],hy=RR(R,110,120),sx=RR(R,110,190),sr=RR(R,28,36);
  var sun=arc(sx,hy,sr,sr,PI,TAU);s.push(sun.concat([[sx+sr,hy]]));for(var k=1;k<4;k++)s.push(arc(sx,hy,sr+k*8,sr+k*8,PI*1.05,PI*1.95));
  s.push([[4,hy],[296,hy]]);
  var path=[];for(var y=hy+4,i=0;y<194;y+=RR(R,4,5),i++){var w=sr*(0.9+i*0.12),x0=sx-w*RR(R,0.6,1),x1=sx+w*RR(R,0.6,1);path.push([[x0,y],[x1,y]]);}A(s,path);
  var sea=[];for(var y2=hy+4;y2<194;y2+=RR(R,5,6)){sea.push(wave(4,296,y2,1,RR(R,12,24),y2));}
  var holes=path.map(function(p){return [[p[0][0]-4,p[0][1]-2],[p[1][0]+4,p[0][1]-2],[p[1][0]+4,p[0][1]+2],[p[0][0]-4,p[0][1]+2]];});
  var rk=[[4,196],[4,hy+40],[30,hy+34],[56,hy+50],[70,hy+70],[64,196]];if(R()<0.5)rk=rk.map(function(p){return [300-p[0],p[1]];});LY(s,sol,rk,0);H(s,rk,2.4,60);
  behind(s,[serp(sea)],holes.concat(sol));
  var cl=[];for(var c=0;c<3;c++){var cy=hy-RR(R,30,70),cx2=RR(R,40,260),cw=RR(R,40,70);var P=[[cx2-cw,cy]].concat(arc(cx2-cw*0.4,cy,cw*0.4,8,PI,TAU).slice(1)).concat(arc(cx2+cw*0.3,cy,cw*0.6,12,PI,TAU).slice(1));P.push([cx2-cw,cy]);LY(s,sol,P,0);clipIn(s,[rows(cx2-cw,cx2+cw*0.9,cy-10,cy,2.5)],P);}
  var sk=[];var y3=hy-3;while(y3>6){sk.push([[4,y3],[296,y3]]);y3-=RR(R,5,7)+(hy-y3)*0.03;}behind(s,[serp(sk)],sol.concat([sun.concat([[sx+sr,hy]]),arc(sx,hy,sr+26,sr+26,PI,TAU)]));
  return s;});

S('Playground slide',['Wheee, Again','Up the Ladder, Down Again','Recess at Last','Warm Steel in July','Empty Park, Sunday Morning'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,130,150),gy=RR(R,176,182),th=RR(R,100,110),tx=cx-d*40;
  var plat=RP(Math.min(tx-18,tx+18),gy-th-4,Math.max(tx-18,tx+18),gy-th+2);LY(s,sol,plat,1.2,0);
  var rail=[[tx-18,gy-th-4],[tx-18,gy-th-28],[tx+18,gy-th-28],[tx+18,gy-th-4]];s.push(rail);s.push([[tx-18,gy-th-16],[tx+18,gy-th-16]]);
  var sl=[[tx+d*18,gy-th+2],[tx+d*40,gy-th+10],[cx+d*90,gy-18],[cx+d*120,gy-10]];var ch=tube(curve(sl,6),function(){return 7;});LY(s,sol,ch.P,0);var lip=tube(curve(sl,6).map(function(p){return [p[0],p[1]-6];}),function(){return 1.5;});s.push(poly(lip.P));
  H(s,ch.P,RR(R,2.2,2.6),d*35);
  var lx=tx-d*20;s.push([[lx,gy],[lx+d*10,gy-th]]);s.push([[lx-d*16,gy],[lx-d*6,gy-th]]);for(var k=1;k<9;k++){var f=k/9;s.push([[lx-d*16+d*10*f,gy-th*f],[lx+d*10*f,gy-th*f]]);}
  [tx-18,tx+18].forEach(function(x){LY(s,sol,RP(x-2,gy-th,x+2,gy),0);});LY(s,sol,RP(cx+d*88,gy-16,cx+d*92,gy),0);
  var sand=[];for(var x2=4;x2<=296;x2+=4)sand.push([x2,gy+2*Math.sin(x2/14)]);s.push(sand);behind(s,[rows(4,296,gy+6,194,RR(R,4,5))],[]);
  var swx=pick(R,[RR(R,20,40),RR(R,250,270)]);bg.push([[swx-30,gy],[swx-20,gy-80],[swx+20,gy-80],[swx+30,gy]]);bg.push([[swx-6,gy-80],[swx-6,gy-26]]);bg.push([[swx+6,gy-80],[swx+6,gy-26]]);bg.push(RP(swx-8,gy-26,swx+8,gy-22));
  for(var t=0;t<RI(R,2,4);t++){var tx2=RR(R,10,290);if(Math.abs(tx2-cx)<120||Math.abs(tx2-swx)<40)continue;treeR(bg,R,tx2,gy,RR(R,16,24),2.4);}
  bg.push([[4,gy-20],[296,gy-20]]);for(var fx=8;fx<296;fx+=12)bg.push([[fx,gy-20],[fx,gy-34]]);bg.push([[4,gy-32],[296,gy-32]]);
  gnd(bg,R,gy-2,3.4);return fin2(s,R,bg,sol,gy-35);});

S('Treasure chest',['Pieces of Eight','Buried at Low Tide','Lid Thrown Open','X Marked the Spot','Gold in the Lantern Light'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),gy=RR(R,170,176),bw=RR(R,66,74),bh=RR(R,50,56),top=gy-bh;
  for(var c=0;c<RI(R,10,14);c++){var x=cx+RR(R,-bw*0.8,bw*0.8),y=top-RR(R,2,16);LY(s,sol,EP(x,y,6,2.5),0);}
  var pile=[[cx-bw+6,top]].concat(arc(cx,top,bw-6,18,PI,TAU).slice(1));LY(s,sol,pile,0);for(var k=0;k<14;k++){var a=PI+R()*PI,r=R()*0.8;s.push(EP(cx+(bw-10)*r*Math.cos(a),top+16*r*Math.sin(a),4,2));}
  var neck=[[cx+20,top-30],[cx+40,top-46],[cx+34,top-50]];s.push(curve([[cx-30,top-4],[cx-10,top-24],[cx+20,top-30],[cx+38,top-20]],5));for(var p=0;p<8;p++){var b=curve([[cx-30,top-4],[cx-10,top-24],[cx+20,top-30],[cx+38,top-20]],5)[p*4];if(b)s.push(circle(b[0],b[1],2));}
  var lid=[[cx-bw,top],[cx-bw+6,top-60],[cx+bw-6,top-60],[cx+bw,top]];var lidA=[[cx-bw+4,top-56]].concat(arc(cx,top-56,bw-4,14,PI,TAU).slice(1)).concat([[cx+bw-4,top-56]]);
  var L2=[[cx-bw,top],[cx-bw+4,top-56]].concat(arc(cx,top-56,bw-4,14,PI,TAU).slice(1)).concat([[cx+bw,top]]);LY(s,sol,L2,0);s.push(rows(cx-bw+6,cx+bw-6,top-50,top-6,5));
  var box=RP(cx-bw,top,cx+bw,gy);LY(s,sol,box,0);behind(s,[rows(cx-bw,cx+bw,top+8,gy-2,8)],[]);[cx-bw+10,cx+bw-18].forEach(function(x){var st=RP(x,top,x+8,gy);s.push(st);H(s,st,1.2,0);});
  var lk=RP(cx-8,top+4,cx+8,top+22);s.push(lk);s.push(circle(cx,top+12,2.5));s.push([[cx,top+14],[cx,top+19]]);
  var sand=[];for(var y=gy+4;y<196;y+=RR(R,5,6))sand.push(wave(4,296,y,1.2,RR(R,20,30),y));behind(s,[serp(sand)],sol);s.push([[4,gy],[296,gy]]);
  var sx=pick(R,[RR(R,20,40),RR(R,260,280)]);var shv=[[sx,gy+8],[sx+14,gy-80]];s.push(shv);LY(s,sol,[[sx-6,gy+8],[sx+6,gy+8],[sx+4,gy+24],[sx-4,gy+24]],1,0);
  var wy=gy-RR(R,30,40);bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,gy-4,6,1));var pm=pick(R,[RR(R,40,80),RR(R,220,260)]);bg.push(curve([[pm,wy],[pm+6,wy-50],[pm+4,wy-90]],5));
  for(var f=0;f<6;f++){var a2=PI+f/5*PI;bg.push(quad([pm+4,wy-90],[pm+4+24*Math.cos(a2),wy-104],[pm+4+38*Math.cos(a2),wy-88+10*Math.abs(Math.sin(a2))],8));}
  return fin2(s,R,bg,sol,wy-2);});

S('Piggy bank',['Saving for Something','Coin Slot Smile','Rattle When Shaken','Rainy Day Fund','Porcelain Pig'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,140,160),ty=RR(R,166,172),cy=ty-52;
  var sn=EP(cx+d*58,cy+2,10,14);LY(s,sol,sn,0);s.push(EP(cx+d*58,cy-2,2,3));s.push(EP(cx+d*58,cy+6,2,3));
  s.push(circle(cx+d*40,cy-12,2.4));var ear=[[cx+d*24,cy-34],[cx+d*30,cy-54],[cx+d*42,cy-32]];LY(s,sol,ear,1,0);
  [[cx+d*30,1],[cx-d*28,0]].forEach(function(l){var P=RP(l[0]-6,cy+28,l[0]+6,ty);LY(s,sol,P,l[1]?0:1.2,90);});
  var body=EP(cx,cy,56,38);LY(s,sol,body,0);shadeE(s,cx,cy,56,38,RR(R,1.8,2.2),70,-d,0.45);
  var slot=RP(cx-12,cy-37,cx+12,cy-34);s.push(slot);s.push(arc(cx-d*10,cy+2,30,24,-PI*0.6,-PI*0.2));
  [[cx+d*22,0],[cx-d*34,1]].forEach(function(l){var P=RP(l[0]-6,cy+28,l[0]+6,ty);LY(s,sol,P,1.2,90);});
  s.push(curve([[cx-d*56,cy-4],[cx-d*68,cy-10],[cx-d*64,cy-20],[cx-d*72,cy-16]],5));
  var cs=cx+d*RR(R,90,110);for(var c=0;c<RI(R,4,6);c++){LY(s,sol,EP(cs,ty-3-c*4,12,3.5),0);}var c2=cs+d*30;LY(s,sol,EP(c2,ty-10,8,8),1,30);s.push(circle(c2,ty-10,5));
  return onT(s,R,ty,sol);});

S('Cheval mirror',['Tilted Toward the Window','Getting Ready','Mahogany Frame','The Room Reflected','Before the Party'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),fy=RR(R,180,186),mh=RR(R,110,120),mw=RR(R,40,46),my=fy-30-mh/2;
  var fr=EP(cx,my,mw,mh/2);var inn=EP(cx,my,mw-6,mh/2-6);
  LY(s,sol,fr,0);s.push(poly(inn));HX(s,[fr,inn],1.2,90);
  var ref=[[cx-mw+10,my+20],[cx-mw+30,my-30]];for(var k=0;k<5;k++)s.push([[cx-mw+12+k*6,my+30-k*4],[cx-mw+26+k*6,my-20-k*4]]);
  var win2=RP(cx+4,my-30,cx+mw-12,my+10);clipIn(s,[[[cx+4,my-30],[cx+mw,my-30],[cx+mw,my+10],[cx+4,my+10],[cx+4,my-30]],[[cx+20,my-30],[cx+20,my+10]],[[cx+4,my-10],[cx+mw,my-10]]],inn);
  [-1,1].forEach(function(sd){var px=cx+sd*(mw+8);LY(s,sol,RP(px-3,my-mh*0.2,px+3,fy-10),1,90);s.push(circle(px,my,4));LY(s,sol,EP(px,my-mh*0.2-4,4,4),0);
    s.push(curve([[px,fy-10],[px+sd*14,fy-4],[px+sd*24,fy]],4));s.push(curve([[px,fy-10],[px-sd*12,fy-4],[px-sd*18,fy]],4));});
  s.push([[cx-mw-8,fy-14],[cx+mw+8,fy-14]]);
  var ch=[cx+RR(R,80,100),fy];var chair=[[ch[0]-20,fy],[ch[0]-20,fy-40],[ch[0]+20,fy-40],[ch[0]+20,fy]];var bk=[[ch[0]+14,fy-40],[ch[0]+16,fy-90],[ch[0]+24,fy-90],[ch[0]+22,fy-40]];LY(s,sol,bk,1.4,90);LY(s,sol,RP(ch[0]-22,fy-44,ch[0]+24,fy-38),1,0);
  s.push([[ch[0]-20,fy-38],[ch[0]-20,fy]]);s.push([[ch[0]+20,fy-38],[ch[0]+20,fy]]);var dr=blob([[ch[0]-20,fy-44],[ch[0]+10,fy-60],[ch[0]+20,fy-44],[ch[0]+6,fy-20]],4);
  return room(s,R,fy-RR(R,8,14),sol,pick(R,['stripes','diag']));});

// ---- batch 19 Daily Super Sketch: Redwood grove with ferns (type 4, natural scene, no buildings) ----
MASTER={name:'Redwood grove with ferns',titles:['Cathedral of Bark','Fog Drip Morning','Two Thousand Years Tall','Sword Ferns at the Feet','Light Through the Crowns'],build:function(R){
  var s=[],sol=[],gy=RR(R,160,166);
  // foreground ferns and sorrel
  var fxs=[RR(R,20,50),RR(R,120,170),RR(R,240,280)];for(var f=0;f<3;f++){var fx=fxs[f],fb=RR(R,188,194);for(var fr=0;fr<4;fr++){var dd=fr%2?1:-1,a=(0.15+0.22*Math.floor(fr/2)+RR(R,0,0.12))*dd,L=RR(R,48,64);var tip=[fx+Math.sin(a)*L*1.2,fb-Math.cos(a)*L];s.push(fern([fx,fb],[fx+Math.sin(a)*L*0.4,fb-L*0.8],tip,L));}sol.push(blob([[fx-26,fb],[fx-22,fb-22],[fx-8,fb-46],[fx+8,fb-46],[fx+22,fb-22],[fx+26,fb]],4));}
  // fallen log across the floor
  var lx=RR(R,60,120),ly=gy+RR(R,10,14);logH(s,sol,lx,ly,RR(R,10,13),RR(R,100,120),3.6);
  for(var m=0;m<RI(R,3,5);m++){var mx=lx+RR(R,20,100),cap=arc(mx,ly-11,RR(R,5,8),RR(R,3,5),PI,TAU);LY(s,sol,cap.concat([[mx+2,ly-11],[mx+2,ly-16+RR(R,0,4)],[mx-2,ly-14],[mx-2,ly-11]]),1,0);}
  // trunks: near (wide), mid, far (thin) - drawn front to back
  var xs=[],tiers=[[RI(R,2,3),RR(R,22,28),3,1],[RI(R,3,4),RR(R,10,13),4,0.85],[RI(R,4,6),RR(R,4,6),9,0.7]];
  tiers.forEach(function(tr,ti){for(var i=0;i<tr[0];i++){var x=4+(i+RR(R,0.15,0.85))*292/tr[0],w=tr[1]*RR(R,0.85,1.15),b=gy-ti*10;
      var P=[[x-w*1.5,b+6]].concat(quad([x-w*1.5,b+6],[x-w,b],[x-w*0.95,b-30],6)).concat([[x-w*0.75,4],[x+w*0.75,4]]).concat(quad([x+w*0.95,b-30],[x+w,b],[x+w*1.5,b+6],6));
      LY(s,sol,P,0);var fur=[];for(var k=-w*0.7;k<=w*0.7;k+=tr[2]){var p=[];for(var y=b;y>4;y-=12)p.push([x+k*(0.8+0.2*(y-4)/(b-4))+RR(R,-0.8,0.8),y]);fur.push(p);}
      var hl=sol.slice(0,-1);behind(s,[serp(fur)],hl);if(ti===0)behind(s,hatch([[x+w*0.3,4],[x+w*0.75,4],[x+w*0.95,b-30],[x+w*1.4,b+4],[x+w*0.3,b+4]],2.6,90),hl);
      if(ti<2&&R()<0.6){var by=RR(R,30,80);s.push([[x+w*0.8,by],[x+w*0.8+RR(R,10,24),by-RR(R,6,12)]]);}}});
  // light shafts slanting down between the trunks, and the forest floor
  var bg=[];var ang=RR(R,58,68)*PI/180,dx=Math.cos(ang)/Math.sin(ang)*(gy-20);for(var b2=0;b2<3;b2++){var x0=RR(R,20,90)+b2*RR(R,80,95),bw2=RR(R,18,30);H(bg,[[x0,4],[x0+bw2,4],[x0+bw2+dx,gy-20],[x0+dx,gy-20]],RR(R,2.2,2.6),ang*180/PI);}
  bg.push(serp((function(){var r=[];for(var y=10;y<gy-20;y+=RR(R,7,8))r.push(wave(4,296,y,0.8,60,y));return r;})()));
  var floor=[];for(var y2=gy-20;y2<196;y2+=RR(R,4.5,5.5))floor.push(wave(4,296,y2,1,RR(R,10,18),y2));bg.push(serp(floor));
  for(var c=0;c<RI(R,4,6);c++){var cx=RR(R,8,292),cy=RR(R,gy-14,194);bg.push(leafStar(cx,cy,3,R()*6).concat([[cx+3,cy]]));}
  behind(s,bg,sol);return s;}};

var NOTES19="Batch 19 (Nov 29). Review of Nov 27-28 plays: Marina from above (Super Sketch, type 3) held its 20 minutes and read well. Strong: dartboard, candelabra, chandelier, apple orchard, atlas moth, cockatoo, snowflake, fountain pen, Roman amphitheatre, tagine, croquembouche. Weak: toboggan and stone quarry unreadable; manatee and mudskipper lost in water rows; cassowary and lyrebird swallowed by vertical trunk stripes; Brussels sprout stalk read as a skewer; protea and rondavels sparse; ski lift full of connector lines. Changes: still-lifes stay big and central; animals mostly on open plains (plain2) instead of forest stripes. New lesson: never LY() an open zigzag stroke such as fern(): it is treated as a solid and shredded into hundreds of pieces (12 s planner); push it plainly and add a small hull to sol. Lessons kept: one line, keep extras touching; behind()/clipIn() for backgrounds; animals need a bold silhouette, separate legs, one shaded side; skyFill blocked by spanning lines. Daily Super Sketch: Redwood grove with ferns, a natural scene with no buildings (type 4); previous two were Marina from above (type 3) and Tree rings up close (type 2).";

return {number:19,startedOn:"2026-11-29",notes:NOTES19,master:MASTER||undefined,subjects:SUBJ};
})();
