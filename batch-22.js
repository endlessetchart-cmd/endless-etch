// Endless Etch — batch 22. 48 subjects for 2026-12-02 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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

// ---- batch 22 chunk A: objects and indoor things ----
S('Weathervane on a barn',['Rooster on the Ridge','Which Way the Weather','Turning in the Gust','Above the Hayloft','North Wind Coming'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,138,162),gy=RR(R,184,188),d=sgn(R),vt=RR(R,12,17),cupT=vt+44,pk=cupT+30,e=pk+RR(R,30,36);
  var Q=Qf(cx,vt+16,0.95,d);
  var roo=Q([[-16,0],[-22,-8],[-20,-17],[-12,-12],[-6,-6],[2,-7],[6,-13],[5,-18],[9,-22],[13,-19],[13,-15],[18,-13],[13,-10],[11,-4],[5,1],[-6,2]]);LY(s,sol,roo,1.1,d*30);
  s.push(Q([[-2,2],[-2,6]]));s.push(Q([[4,1],[4,6]]));
  var ah=Q([[30,0],[30,2],[40,6],[30,10],[30,8]]),at=Q([[-36,4],[-44,-2],[-40,6],[-44,14]]);LY(s,sol,ah,1,0);LY(s,sol,at,0);s.push(Q([[-40,6],[30,6]]));
  var c0=vt+34;s.push([[cx-26,c0],[cx+26,c0]]);s.push([[cx-11,c0+5],[cx+11,c0-5]]);
  [[cx-26,c0],[cx+26,c0],[cx-11,c0+5],[cx+11,c0-5]].forEach(function(p){LY(s,sol,EP(p[0],p[1],2.4,2.4),0.8,0);});
  LY(s,sol,EP(cx,vt+2,2.2,2.2),0.8,0);s.push([[cx,vt+4],[cx,cupT]]);
  var cr=[[cx-21,cupT+12],[cx,cupT],[cx+21,cupT+12]];LY(s,sol,cr,1.6,d*60);
  var cb=RP(cx-14,cupT+12,cx+14,pk+3);LY(s,sol,cb,0);var lv=RP(cx-10,cupT+15,cx+10,pk);s.push(poly(lv));clipIn(s,[zz(cx-9,cx+9,cupT+15,pk,2.2).map(function(p,i){return [p[0],p[1]];})],lv);
  var hl=RP(cx-13,e-24,cx+13,e-3);LY(s,sol,hl,0);s.push([[cx-13,e-24],[cx+13,e-3]]);s.push([[cx+13,e-24],[cx-13,e-3]]);H(s,[[cx-13,e-24],[cx,e-13.5],[cx-13,e-3]],1.6,90);
  var tr=[[cx-100,e+3],[cx-79,e-24],[cx,pk-5],[cx+79,e-24],[cx+100,e+3]];
  var G=[[cx-92,e],[cx-73,e-22],[cx,pk],[cx+73,e-22],[cx+92,e]];LY(s,sol,G.concat([[cx+100,e+3]]).concat(tr.slice().reverse()).concat([[cx-92,e]]).slice(0,-1),0);
  clipIn(s,[zz(cx-90,cx+90,pk,e,RR(R,4.4,5.2))],G,[hl]);
  var D1=RP(cx-34,e+20,cx,gy),D2=RP(cx,e+20,cx+34,gy);[D1,D2].forEach(function(D,i){LY(s,sol,D,0);var a=D[0],b=D[2];s.push(rect(a[0]+3,a[1]+3,b[0]-3,b[1]-3));s.push([[a[0]+3,a[1]+3],[b[0]-3,b[1]-3]]);s.push([[b[0]-3,a[1]+3],[a[0]+3,b[1]-3]]);
    if((i===0)===(d>0))clipIn(s,hatch(D,2.4,45),RP(a[0]+3,a[1]+3,b[0]-3,b[1]-3));});
  var w1=RP(cx-76,e+16,cx-58,e+34),w2=RP(cx+58,e+16,cx+76,e+34);[w1,w2].forEach(function(W){LY(s,sol,W,0);var a=W[0],b=W[2];s.push([[(a[0]+b[0])/2,a[1]],[(a[0]+b[0])/2,b[1]]]);s.push([[a[0],(a[1]+b[1])/2],[b[0],(a[1]+b[1])/2]]);H(s,RP(a[0],a[1],b[0],(a[1]+b[1])/2),1.4,45);});
  s.push([[cx-34,e+18],[cx+34,e+18]]);
  var W=RP(cx-88,e,cx+88,gy);LY(s,sol,W,0);clipIn(s,[zz(cx-88,cx+88,e,gy,RR(R,4.6,5.6))],W,[D1,D2,w1,w2]);
  var sx=cx+d*RR(R,112,126),sr=RR(R,13,16);cylS(s,sol,sx,gy,sr,RR(R,90,110),2.2,90);s.push(arc(sx,gy-100,sr,sr*0.9,PI,TAU));
  bg.push(comb(4,296,gy-2,9,7));bg.push([[4,gy-7],[296,gy-7]]);
  return plain2(s,R,bg,sol,gy,RR(R,14,20),true);});

S('Wishing well',['Pennies Down the Dark','Bucket and Crank','Make It a Good One','Cool Water, Old Stones','Garden Wishes'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,135,165),gy=RR(R,182,188),d=sgn(R),rx=RR(R,44,50),ry=rx*0.26,wt=gy-RR(R,36,42),pt=wt-RR(R,74,82);
  var by=wt-RR(R,22,30),bk=[[cx-8,by-12],[cx+8,by-12],[cx+6,by],[cx-6,by]];LY(s,sol,bk,0);s.push(zz(cx-7,cx+7,by-9,by-4,2.2).slice(0,2));s.push([[cx-7.5,by-8],[cx+7.5,by-8]]);s.push([[cx-6.6,by-3],[cx+6.6,by-3]]);
  s.push(arc(cx,by-12,8,7,PI,TAU));s.push([[cx,by-19],[cx,pt+22]]);
  var rf=[[cx-rx-14,pt+8],[cx,pt-28],[cx+rx+14,pt+8]];LY(s,sol,rf,0);clipIn(s,[scallopRows(cx-rx-16,cx+rx+16,pt-24,pt+10,7,4.5)],rf);s.push([[cx-rx-16,pt+10],[cx+rx+16,pt+10]]);
  var ax=RP(cx-rx+4,pt+19,cx+rx-4,pt+25),dr=RP(cx-14,pt+15,cx+14,pt+29);LY(s,sol,dr,0);clipIn(s,[zz(cx-14,cx+14,pt+15,pt+29,2.4)],dr);LY(s,sol,ax,0);
  var hx=cx+d*(rx+4);s.push([[hx,pt+22],[hx+d*10,pt+22],[hx+d*10,pt+36],[hx+d*14,pt+36]]);
  [-1,1].forEach(function(k){var P=RP(cx+k*(rx-2)-4,pt+8,cx+k*(rx-2)+4,wt+1);LY(s,sol,P,k===d?1.6:0,90);});
  var op=EP(cx,wt,rx*0.84,ry*0.8);var rim=EP(cx,wt,rx,ry);LY(s,sol,op,1.1,0);LY(s,sol,rim,0);
  var side=[[cx-rx,wt],[cx-rx,gy]].concat(arc(cx,gy,rx,ry,PI,0)).concat([[cx+rx,gy],[cx+rx,wt]]);LY(s,sol,side,0);
  var st=[];for(var y=wt+5,row=0;y<gy+ry;y+=RR(R,6,7.5),row++){var ln=arc(cx,y,rx,ry,PI,0);st.push(row%2?ln.slice().reverse():ln);for(var a=0.25+(row%2)*0.15;a<PI-0.1;a+=RR(R,0.33,0.42)){var xx=cx+rx*Math.cos(PI-a),yy=y+ry*Math.sin(PI-a);st.push([[xx,yy],[xx,yy+6]]);}}
  clipIn(s,st,side.concat([[cx-rx,wt]]));shadeE(s,cx,(wt+gy)/2+ry*0.5,rx,(gy-wt)/2+ry*0.5,2.6,90,d,0.55);
  for(var i=0;i<RI(R,2,3);i++){var bx=cx+sgn(R)*RR(R,rx+30,rx+90);bush(s,sol,R,bx,gy+2,RR(R,14,22),RR(R,16,26),2);}
  bg.push(tufts(4,296,gy,4,R));return plain2(s,R,bg,sol,gy,RR(R,16,26),true);});

S('Kettle barbecue grill',['Coals Going Gray','Lid On, Ten Minutes','Backyard Sunday','Smoke Over the Fence','Charcoal and Patience'],function(R){
  var s=[],sol=[],cx=RR(R,135,165),gy=RR(R,184,190),d=sgn(R),r=RR(R,38,44),cy=gy-RR(R,72,80);
  for(var i=0;i<2;i++){var sx=cx+(i?8:-6)*d;s.push(steam(sx,cy-r*0.86-6,RR(R,30,46),R()*6));}
  var hd=[[cx-12,cy-r*0.86-6],[cx+12,cy-r*0.86-6],[cx+12,cy-r*0.86-2],[cx-12,cy-r*0.86-2]];LY(s,sol,hd,1,0);s.push([[cx-8,cy-r*0.86-2],[cx-8,cy-r*0.86+2]]);s.push([[cx+8,cy-r*0.86-2],[cx+8,cy-r*0.86+2]]);
  var vx=cx-d*r*0.45,vy=cy-r*0.62,vt=EP(vx,vy,6,3);LY(s,sol,vt,0);s.push([[vx-4,vy],[vx+4,vy]]);
  var lid=arc(cx,cy,r,r*0.86,PI,TAU);LY(s,sol,lid,0);shadeE(s,cx,cy,r,r*0.86,2,80,d,0.45);s.push([[cx-r-2,cy],[cx+r+2,cy]]);
  var hl=[[cx-d*r*0.6,cy+3],[cx-d*(r+9),cy+3],[cx-d*(r+9),cy+7],[cx-d*r*0.62,cy+7]];LY(s,sol,hl,1,0);
  var bowl=[[cx-r,cy+2]].concat(arc(cx,cy+2,r,r*0.8,PI,0).reverse()).concat([[cx+r,cy+2]]);bowl=arc(cx,cy+2,r,r*0.8,0,PI);LY(s,sol,bowl,0);
  clipIn(s,[rows(cx-r,cx+r,cy+10,cy+r,RR(R,4,5))],bowl);var bv=EP(cx,cy+r*0.72,5,2.4);s.push(poly(bv));
  var ash=[[cx-16,gy-26],[cx+16,gy-26],[cx+12,gy-21],[cx-12,gy-21]];LY(s,sol,ash,1,0);
  var lb=cy+r*0.55;[[-0.8,-1],[0.8,1],[0.1,0]].forEach(function(q){var x0=cx+q[0]*r*0.6,x1=cx+q[1]*r*1.15,P=lens([x0,lb],[x1,gy-6],1.6);LY(s,sol,P,0);if(q[1]!==0)tyre(s,sol,x1,gy-6,6,1.2);});
  var sh=[[cx-d*(r+56),gy-46],[cx-d*(r+18),gy-46]];var tbl=RP(Math.min(sh[0][0],sh[1][0]),gy-50,Math.max(sh[0][0],sh[1][0]),gy-44);LY(s,sol,tbl,1.4,0);
  var tx0=tbl[0][0],tx1=tbl[1][0];s.push([[tx0+4,gy-44],[tx0+4,gy]]);s.push([[tx1-4,gy-44],[tx1-4,gy]]);s.push([[tx0+4,gy-18],[tx1-4,gy-18]]);
  var pl=EP((tx0+tx1)/2,gy-53,15,3.5);LY(s,sol,pl,0);for(var k=0;k<3;k++){var cc=EP((tx0+tx1)/2-7+k*7,gy-56,3,2);LY(s,sol,cc,0.9,0);}
  var f=[];floorS(f,R,gy-4,RI(R,14,18));behind(s,f,sol);
  behind(s,[[[4,gy-96],[296,gy-96]],[[4,gy-90],[296,gy-90]],zz(4,296,gy-90,gy-4,RR(R,6,7.5))],sol);
  return sky2(s,R,gy-97,sol);});

S('Hand of playing cards',['Full House, Maybe','Ace on Top','Fanned and Hopeful','Kitchen Table Poker','Read Them Again'],function(R){
  var s=[],sol=[],cx=RR(R,130,160),py=RR(R,168,176),n=5,sp=RR(R,0.2,0.26),cw=26,ch=38,suits=['h','d','s','c'];
  function pip(x,y,r,k){var P;if(k==='h'){P=heartP(x,y,r);LY(s,sol,P,0.9,0);}else if(k==='d'){P=diamondP(x,y,r);LY(s,sol,P,0.9,0);}
    else if(k==='s'){P=heartP(x,y,r).map(function(p){return [p[0],2*y-p[1]+r*0.2];});LY(s,sol,P,0.9,0);s.push([[x,y+r*0.3],[x-r*0.4,y+r*1.1],[x+r*0.4,y+r*1.1],[x,y+r*0.3]]);}
    else{[[0,-0.45],[-0.45,0.15],[0.45,0.15]].forEach(function(o){LY(s,sol,EP(x+o[0]*r,y+o[1]*r,r*0.42,r*0.42),0.9,0);});s.push([[x,y],[x-r*0.35,y+r*1.05],[x+r*0.35,y+r*1.05],[x,y]]);}}
  for(var i=n-1;i>=0;i--){var a=(i-(n-1)/2)*sp,c=[cx,py-ch-6],k=pick(R,suits);
    var P=rot(rrect(cx-cw,py-ch*2-6,cx+cw,py-6,4),cx,py+30,a);
    var tl=rot([[cx-cw+7,py-ch*2+4]],cx,py+30,a)[0];
    if(i===n-1){var cc=rot([[cx,py-ch-6]],cx,py+30,a)[0];pip(cc[0],cc[1],10,k);var br=rot([[cx+cw-7,py-14]],cx,py+30,a)[0];pip(br[0],br[1],3.4,k);}
    pip(tl[0],tl[1]+6,3.4,k);var lt=rot([[cx-cw+4,py-ch*2+2],[cx-cw+7,py-ch*2-4+12],[cx-cw+10,py-ch*2+2]],cx,py+30,a);s.push(lt.map(function(p){return [p[0],p[1]];}));
    LY(s,sol,P,0);if(i<n-1)behind(s,[rot(rrect(cx-cw+3,py-ch*2-3,cx+cw-3,py-9,3),cx,py+30,a).concat([rot([[cx+cw-3,py-ch*2+1]],cx,py+30,a)[0]])],sol.slice(0,-1));}
  var d=sgn(R),chx=cx+d*RR(R,92,108);for(var j=0;j<3;j++){var x=chx+(j-1)*26*d,hgt=RR(R,10,26),cb=py+RR(R,-2,8)-j*6,P2=[[x-11,cb-hgt],[x-11,cb]].concat(arc(x,cb,11,3.4,PI,0)).concat([[x+11,cb],[x+11,cb-hgt]]);
    LY(s,sol,EP(x,cb-hgt,11,3.4),0);s.push(EP(x,cb-hgt,6,1.8).concat([[x+6,cb-hgt]]));LY(s,sol,P2,0);clipIn(s,[zz(x-11,x+11,cb-hgt,cb+3,2.2)],P2);
    for(var yy=cb-hgt+3;yy<cb;yy+=3)s.push(arc(x,yy,11,3.4,0.15,PI-0.15));}
  var gx=cx-d*RR(R,96,110),gl=[[gx-10,py-36],[gx+10,py-36],[gx+8,py-2],[gx-8,py-2]];LY(s,sol,gl,0);s.push(EP(gx,py-36,10,2.6).concat([[gx+10,py-36]]));clipIn(s,[rows(gx-10,gx+10,py-24,py-3,1.8)],gl);for(var q=0;q<2;q++)s.push(rect(gx-5+q*4,py-31+q*3,gx+1+q*4,py-25+q*3));
  var rail=[];for(var x2=4;x2<=296;x2+=4)rail.push([x2,24+6*Math.sin(x2/300*PI)]);var bgS=[rail,[[4,14]].concat(rail.map(function(p){return [p[0],p[1]-10];}))];
  bgS.push(serp(hatch([[4,4],[296,4],[296,16],[4,16]],2.2,0)));var fr=[],dd=1;for(var y2=36;y2<196;y2+=RR(R,7.5,8.5)){fr.push(dd>0?[[4,y2],[296,y2]]:[[296,y2],[4,y2]]);dd=-dd;}bgS.push(serp(fr));
  behind(s,bgS,sol);return s;});

S('Arcade cabinet',['High Score, Initials Only','One More Credit','Glow in the Back Room','Insert Coin','Joystick Summer'],function(R){
  var s=[],sol=[],fy=RR(R,182,188),d=sgn(R);
  function cab(cx,sc,front){var T=fy-150*sc,Y=function(v){return fy-(150-v)*sc;},X=function(v){return cx+v*sc;};
    var mq=RP(X(-34),T,X(34),Y(18));LY(s,sol,mq,0);if(front){for(var k=0;k<3;k++){var st=leafStar(X(-12+k*12),Y(9),4*sc,-PI/2);s.push(poly(st));}}
    var bz=RP(X(-30),Y(22),X(30),Y(76)),scr=RP(X(-24),Y(28),X(24),Y(70));
    if(front){LY(s,sol,scr,0);for(var r=0;r<2;r++)for(var c=0;c<4;c++){var ax=X(-14+c*9),ay=Y(36+r*10);s.push([[ax-3,ay+3],[ax-3,ay],[ax-1.5,ay-2],[ax+1.5,ay-2],[ax+3,ay],[ax+3,ay+3],[ax+1.5,ay+1.5],[ax-1.5,ay+1.5],[ax-3,ay+3]]);}
      s.push([[X(-4),Y(66)],[X(4),Y(66)],[X(4),Y(64)],[X(1),Y(64)],[X(0),Y(61)],[X(-1),Y(64)],[X(-4),Y(64)],[X(-4),Y(66)]]);s.push([[X(-24),Y(56)],[X(-14),Y(56)]]);s.push([[X(10),Y(56)],[X(20),Y(56)]]);}
    LY(s,sol,bz,0);if(front)clipIn(s,hatch(bz,1.6,45),bz,[scr]);
    var cp=[[X(-34),Y(80)],[X(34),Y(80)],[X(40),Y(96)],[X(-40),Y(96)]];
    if(front){var jb=EP(X(-16),Y(76),3.4*sc,3.4*sc);LY(s,sol,jb,1,0);s.push([[X(-16),Y(78)],[X(-16),Y(87)]]);LY(s,sol,EP(X(-16),Y(88),6*sc,2*sc),0);for(var b=0;b<3;b++){LY(s,sol,EP(X(6+b*9),Y(86+(b%2)*-2),3*sc,1.8*sc),0.8,0);}}
    LY(s,sol,cp,0);var lo=RP(X(-34),Y(96),X(34),fy);
    if(front){var cd=RP(X(-12),Y(108),X(12),Y(134));LY(s,sol,cd,0);s.push(rect(X(-7),Y(113),X(-3),Y(121)));s.push(rect(X(3),Y(113),X(7),Y(121)));s.push([[X(-6),Y(128)],[X(6),Y(128)]]);}
    LY(s,sol,lo,0);if(front)clipIn(s,[zz(X(-34),X(34),Y(98),fy,3.6)],lo,[cd]);else s.push(rect(X(-24),Y(104),X(24),Y(126)));
    var sp=d*16*sc,side=[[X(34*d),T],[X(34*d)+sp,T-8*sc],[X(34*d)+sp,fy-6*sc],[X(34*d),fy]];if(d<0)side=[[X(-34),T],[X(-34)-16*sc,T-8*sc],[X(-34)-16*sc,fy-6*sc],[X(-34),fy]];
    LY(s,sol,side,front?2:2.6,90);s.push([[X(-34),T],[X(-34)+(d>0?16*sc:0),T-8*sc],[X(34)+(d>0?16*sc:-0),T-8*sc]]);}
  var cx=RR(R,140,160);cab(cx,1,true);cab(cx-d*RR(R,84,96),0.86,false);cab(cx+d*RR(R,78,90),0.8,false);
  room(s,R,fy,sol,'stripes');return s;});

S('Brass balance scales',['Weighed and Found','Even at Last','Half a Pound of Pears','Apothecary Counter','Tipping Point'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),ty=RR(R,176,182),t=RR(R,-0.08,0.08),bt=ty-RR(R,128,136),L=RR(R,74,82);
  var c=Math.cos(t),sn=Math.sin(t),pL=[cx-L*c,bt-L*sn],pR=[cx+L*c,bt+L*sn],hd=RR(R,54,60);
  function pan(p,cont){var py=p[1]+hd,P=arc(p[0],py,26,9,0,PI);var rimE=EP(p[0],py,26,4.5);
    if(cont==='w'){for(var i=0;i<3;i++){var r=9-i*2.4;cylS(s,sol,p[0]+(i-1)*1.5,py-2-i*6.6,r,6,1.2,90);}}
    else{fruit(s,sol,p[0]-8,py-11,9,10,1.3,1);fruit(s,sol,p[0]+9,py-9,8,9,1.3,-1);s.push([[p[0]-8,py-21],[p[0]-6,py-25]]);}
    LY(s,sol,rimE,0);LY(s,sol,P,1.6,0);[-26,0,26].forEach(function(o){s.push([[p[0]+o,py-(o?0:4)],[p[0],p[1]+2]]);});}
  pan(pL,R()<0.5?'w':'f');pan(pR,'w');
  var bm=lens(pL,pR,3.2);LY(s,sol,bm,0);s.push(zz(cx-8,cx+8,bt-3,bt+3,2));LY(s,sol,EP(pL[0],pL[1],3,3),0.8,0);LY(s,sol,EP(pR[0],pR[1],3,3),0.8,0);
  var nd=[[cx,bt],[cx-18*sn+0,bt-30*c]];s.push([[cx-1,bt],[cx-18*sn,bt-30]]);LY(s,sol,EP(cx,bt,5,5),1,0);
  var dial=[[cx-14,bt-24]].concat(arc(cx,bt,24,24,-PI/2-0.6,-PI/2+0.6));s.push(arc(cx,bt,24,24,-PI/2-0.6,-PI/2+0.6));
  var col=RP(cx-4,bt+5,cx+4,ty-20);LY(s,sol,col,1.4,90);s.push(turned(cx,bt+20,ty-24,6));
  var b1=EP(cx,ty-18,22,5);LY(s,sol,b1,0);var b2=[[cx-22,ty-18],[cx-30,ty-6]].concat(arc(cx,ty-6,30,6,PI,0)).concat([[cx+22,ty-18]]);LY(s,sol,b2,2,90);
  var bx=cx+sgn(R)*RR(R,100,116),bw=RR(R,12,16);sideBox(s,sol,bx-bw,ty-24,bx+bw,ty,8,1.6);s.push(EP(bx+4,ty-30,5,1.6));
  return wallT(s,R,ty,sol);});

S('Crank apple peeler',['Round and Round, Unbroken','One Long Ribbon','Pie Day Machine','Turn the Handle Slowly','Cast Iron Helper'],function(R){
  var s=[],sol=[],ty=RR(R,158,166),d=sgn(R),cx=RR(R,140,160),ay=ty-RR(R,64,72),gx=cx-d*RR(R,44,52),gr=RR(R,24,28);
  var ax=cx+d*RR(R,30,36);var ap=EP(ax,ay,20,21);LY(s,sol,ap,0);clipIn(s,[spiral(ax,ay,2,20,4.4,0)],ap);s.push(curve([[ax,ay-21],[ax+2,ay-28],[ax+6,ay-30]],4));
  var rib=[];for(var i=0;i<=40;i++){var tt=i/40;rib.push([ax+d*(4+tt*10)+6*Math.sin(tt*14),ay+21+tt*(ty-ay-14)]);}s.push(rib);var rib2=rib.map(function(p){return [p[0]+4,p[1]];});s.push(rib2);
  var bl=[[ax-d*4,ay+26],[ax-d*2,ay+10],[ax+d*3,ay+8],[ax+d*6,ay+26]];LY(s,sol,bl,1,0);s.push([[ax-d*4,ay+26],[gx+d*6,ty-30]]);
  var sp=RP(Math.min(gx,ax+d*24),ay-1.6,Math.max(gx,ax+d*24),ay+1.6);LY(s,sol,sp,0);var pr=[[ax+d*20,ay-6],[ax+d*26,ay-6],[ax+d*26,ay+6],[ax+d*20,ay+6]];LY(s,sol,pr,1,90);
  var hx=gx+gr*0.7*-d,hy=ay+gr*0.7;s.push([[gx,ay],[hx,hy]]);var kn=EP(hx-d*6,hy,6,3.4);LY(s,sol,kn,1.2,0);
  var gw=[];var GP=wheelG(gw,gx,ay,gr,RI(R,28,34),5,R()*TAU,R);behind(s,gw,sol);sol.push(GP);
  var fr=[[gx-6,ay+gr],[gx+6,ay+gr],[gx+10,ty-8],[gx-10,ty-8]];LY(s,sol,fr,1.8,90);
  var cl=[[gx-22,ty-12],[gx+22,ty-12],[gx+22,ty-4],[gx-22,ty-4]];LY(s,sol,cl,1.2,0);var jw=[[gx-6,ty-4],[gx+6,ty-4],[gx+6,ty+10],[gx-6,ty+10]];LY(s,sol,jw,0);s.push([[gx,ty+10],[gx,ty+18]]);s.push([[gx-8,ty+18],[gx+8,ty+18]]);
  var bx=cx+d*RR(R,96,110),bw=EP(bx,ty-22,30,7);for(var k=0;k<3;k++){var fx=bx-14+k*14,fy=ty-30-(k%2)*6;fruit(s,sol,fx,fy,9,9,1.4,d);s.push([[fx,fy-9],[fx+1,fy-13]]);}
  var bowl=[[bx-30,ty-22]].concat(arc(bx,ty-22,30,18,PI,0).reverse()).concat([[bx+30,ty-22]]);bowl=arc(bx,ty-22,30,18,0,PI);LY(s,sol,bw,0);LY(s,sol,bowl,0);clipIn(s,[rows(bx-30,bx+30,ty-14,ty-4,2.4)],bowl);
  return wallT(s,R,ty,sol);});

S('Seismograph drum',['Quiet Night, One Tremor','The Needle Remembers','Paper Turning Slowly','Deep Ground Listening','Four Past Three'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,140,160),cy=ty-RR(R,64,70),L=RR(R,84,94),r=RR(R,26,30),d=sgn(R);
  var arm=[[cx+d*20,cy-r-10],[cx-d*(L-10),cy-r-30]];var sty=[cx+d*20,cy-r+2];
  var pv=RP(cx-d*(L-4)-6,cy-r-50,cx-d*(L-4)+6,ty-18);LY(s,sol,pv,1.4,90);s.push([[sty[0],sty[1]],[cx+d*20,cy-r-12],[cx-d*(L-4),cy-r-38]]);
  var wt=EP(cx-d*(L-30),cy-r-34,9,9);LY(s,sol,wt,1.2,30);
  var body=RP(cx-L*0.62,cy-r,cx+L*0.62,cy+r);LY(s,sol,EP(cx+L*0.62,cy,7,r),0);LY(s,sol,body,0);
  var tr=[],dd=1;for(var y=cy-r+4;y<cy+r-2;y+=RR(R,3.6,4.2)){var row=[],quake=R()<0.18;for(var x=cx-L*0.6;x<=cx+L*0.6;x+=1.6){var amp=0.5*Math.sin(x*1.7+y);if(quake&&Math.abs(x-cx)<20)amp=(R()-0.5)*7;row.push([x,y+amp]);}if(dd<0)row.reverse();A(tr,row);dd=-dd;}clipIn(s,[tr],body);
  LY(s,sol,EP(cx-L*0.62,cy,7,r),0.9,0);s.push([[cx-L*0.62-12,cy],[cx-L*0.62-6,cy]]);
  [-1,1].forEach(function(k){var P=RP(cx+k*(L*0.62+10)-4,cy-6,cx+k*(L*0.62+10)+4,ty-16);LY(s,sol,P,k===d?1.4:0,90);s.push([[cx+k*L*0.62,cy],[cx+k*(L*0.62+10),cy]]);});
  var base=RP(cx-L-8,ty-16,cx+L+8,ty);LY(s,sol,base,0);s.push([[cx-L-8,ty-11],[cx+L+8,ty-11]]);
  for(var q=0;q<3;q++){var dx=cx-L*0.5+q*L*0.5,dl=EP(dx,ty-6,3.2,3.2);s.push(poly(dl));s.push([[dx,ty-6],[dx+2,ty-8]]);}
  var bx=cx+d*RR(R,112,122);var bk=RP(bx-12,ty-30,bx+12,ty);LY(s,sol,bk,0);clipIn(s,[rows(bx-12,bx+12,ty-26,ty-2,3)],bk);LY(s,sol,EP(bx,ty-38,7,7),0);s.push([[bx,ty-38],[bx+4,ty-41]]);
  return wallT(s,R,ty,sol);});

S('Traffic light at a crossing',['Wait for the Green','Red at Midnight','Corner of Fifth','Stripes and Signals','Walk Now'],function(R){
  var s=[],sol=[],gy=RR(R,128,136),d=sgn(R),px=RR(R,150,175)+d*30;
  var hx=px,ht=RR(R,22,30);for(var i=0;i<3;i++){var ly=ht+10+i*20,L=EP(hx,ly,7,7);LY(s,sol,L,i===((R()*3)|0)?0:1.4,0);s.push(arc(hx,ly,10,9,PI+0.3,TAU-0.3));}
  var hb=rrect(hx-12,ht,hx+12,ht+62,4);LY(s,sol,hb,0);var bp=RP(hx-16,ht-2,hx+16,ht+64);LY(s,sol,bp,0);clipIn(s,[zz(hx-16,hx+16,ht-2,ht+64,3)],bp,[hb]);
  var pb=RP(hx-d*20-9,gy-60,hx-d*20+9,gy-40);LY(s,sol,pb,0);s.push([[hx-d*20-5,gy-56],[hx-d*20-5,gy-44],[hx-d*20+1,gy-50],[hx-d*20-5,gy-56]]);s.push([[hx-d*11,gy-50],[hx,gy-50]]);
  var pole=RP(hx-3,ht+64,hx+3,gy+20);LY(s,sol,pole,1.4,90);LY(s,sol,RP(hx-8,gy+14,hx+8,gy+22),0);
  var vy=gy-RR(R,40,60),vx=RR(R,130,170),cb=gy+22,P=function(x,y){return [vx+(x-vx)*(y-vy)/(cb-vy),y];};
  var cw=[];for(var k=-5;k<6;k++){var x0=150+k*26,x1=x0+14;cw.push(poly([[x0,196],[x1,196],P(x1,cb+4).map(function(v,j){return j?cb+4:v;}),[x0,cb+4]].slice(0,2).concat([[vx+(x1-vx)*(cb+4-vy)/(196-vy),cb+4],[vx+(x0-vx)*(cb+4-vy)/(196-vy),cb+4]])));}
  cw.forEach(function(Q){LY(s,sol,Q.slice(0,-1),2,0);});
  s.push([[4,cb],[296,cb]]);s.push([[4,cb+4],[296,cb+4]]);
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push(rows(4,296,gy+4,cb-2,RR(R,4,5)));
  var x=4;while(x<296){var w=RR(R,40,62),h=RR(R,56,100),B=RP(x,gy-h,Math.min(296,x+w),gy);bg.push(poly(B));for(var r=0;r<Math.floor(h/22);r++)for(var c=0;c<2;c++){var wx=x+7+c*(w/2),wy=gy-h+8+r*22;if(wx+9<x+w-2&&wy+12<gy-4&&(r+c)%2===0){bg.push(rect(wx,wy,wx+9,wy+12));}}bg.push([[x,gy-h+5],[Math.min(296,x+w),gy-h+5]]);x+=w;}
  behind(s,bg,sol);return sky2(s,R,gy-3,sol);});

S('Mirror ball over a dance floor',['Saturday, Half Past Eleven','A Thousand Small Moons','Spinning Slow','Last Song of the Night','Light on the Tiles'],function(R){
  var s=[],sol=[],cx=RR(R,135,165),cy=RR(R,58,64),r=RR(R,34,38),d=sgn(R);
  var B=EP(cx,cy,r,r);var g=[];for(var k=1;k<10;k++){var yy=cy-r+k*2*r/10,w=Math.sqrt(Math.max(0,r*r-(yy-cy)*(yy-cy)));g.push([[cx-w,yy],[cx+w,yy]]);}
  for(var m=1;m<10;m++){var ph=-PI/2+m*PI/10,xr=r*Math.sin(ph);g.push(arc(cx,cy,Math.abs(xr)+0.01,r,-PI/2,PI/2).map(function(p){return [cx+(p[0]-cx)*(xr<0?-1:1),p[1]];}));}
  var sh=d>0?arc(cx,cy,r,r,-PI/2,PI/2).concat(arc(cx,cy,r*0.35,r,PI/2,-PI/2)):arc(cx,cy,r,r,PI/2,1.5*PI).concat(arc(cx,cy,r*0.35,r,1.5*PI,PI/2));
  for(var f=0;f<RI(R,6,9);f++){var fx=cx+RR(R,-r*0.6,r*0.6),fy=cy+RR(R,-r*0.6,r*0.6);if(Math.hypot(fx-cx,fy-cy)<r*0.7){var st=leafStar(fx,fy,4,R());s.push(poly(st));}}
  clipIn(s,g,B);clipIn(s,hatch(sh,1.8,30),B);LY(s,sol,B,0);
  s.push([[cx,cy-r],[cx,6]]);LY(s,sol,RP(cx-6,4,cx+6,8),0);
  var fy=RR(R,128,136),vx=cx+RR(R,-20,20),vy=fy-60;
  var beams=[];for(var b=0;b<RI(R,6,8);b++){var a=PI*0.15+b*PI*0.7/7+RR(R,-0.05,0.05),ex=cx+Math.cos(a)*200,ey=cy+Math.sin(a)*200;var t=(fy+30-cy)/Math.max(1,(ey-cy));var e=[cx+(ex-cx)*Math.min(1,t),cy+(ey-cy)*Math.min(1,t)];var st2=[cx+Math.cos(a)*r,cy+Math.sin(a)*r];beams.push([st2,e]);var spot=EP(e[0],Math.min(190,e[1]),9,3);beams.push(poly(spot));}
  behind(s,beams,sol);
  var tl=[];furrows(tl,R,fy,RI(R,14,18),vx);var m2=RI(R,5,7),p=[],dd=1;for(var j=1;j<=m2;j++){var y2=fy+(196-fy)*Math.pow(j/m2,1.4);p.push(dd>0?[4,y2]:[296,y2],dd>0?[296,y2]:[4,y2]);dd=-dd;}tl.push(p);behind(s,tl,sol);
  var wl=[];var cur=[],dd2=1;for(var y3=fy-4;y3>8;y3-=RR(R,4,5)){cur.push(dd2>0?[4,y3]:[296,y3],dd2>0?[296,y3]:[4,y3]);dd2=-dd2;}wl.push(cur);
  [-1,1].forEach(function(k){var x0=k<0?4:296,x1=150+k*RR(R,96,110),cp=[[x0,8],[x1,8],[x1+k*12,fy-30],[x0,fy+6]];LY(s,sol,cp,0);var fo=[];for(var t=0.12;t<1;t+=0.12){var xa=x0+(x1-x0)*t;fo.push(curve([[xa,8],[xa+k*8*t,fy*0.5],[xa+k*12*t,fy-24]],5));}clipIn(s,[serp(fo)],cp);s.push([[x0,8],[x1,8]]);});
  behind(s,wl,sol);
  return s;});

S('Zoetrope',['Horses in the Slots','Spin and Peek','Moving Picture, 1870','The Galloping Drum','Twelve Frames a Turn'],function(R){
  var s=[],sol=[],ty=RR(R,168,174),cx=RR(R,138,162),rx=RR(R,60,68),ry=rx*0.3,top=ty-RR(R,92,100),mid=top+RR(R,32,38);
  var inner=[];for(var i=0;i<6;i++){var a=PI+0.25+i*(PI-0.5)/5,x=cx+rx*0.82*Math.cos(a),y=top+ry*0.82*Math.sin(a)+20;var P=M(HORSE,x,y,0.26,i%2?1:1);inner.push(poly(P));}
  var rimT=EP(cx,top,rx,ry),opn=EP(cx,top,rx-3,ry-1);
  var back=arc(cx,top,rx-3,ry-1,PI,TAU);var wallIn=back.concat(arc(cx,top+30,rx-3,ry-1,0,PI).reverse().reverse());
  clipIn(s,inner,[[cx-rx+3,top],[cx+rx-3,top],[cx+rx-3,top+28],[cx-rx+3,top+28]]);
  var band=[[cx-rx,top]].concat(arc(cx,top,rx,ry,PI,0)).concat([[cx+rx,top],[cx+rx,mid]]).concat(arc(cx,mid,rx,ry,0,PI)).concat([[cx-rx,mid]]);
  var sl=[],n=RI(R,13,16);for(var k=1;k<n;k++){var x=cx-rx*Math.cos(k*PI/n),y0=top+ry*Math.sin(k*PI/n),w=1.4*Math.sin(k*PI/n);sl.push(rect(x-w,y0+4,x+w,y0+22));}
  A(s,sl);s.push(rimT.concat([rimT[0]]));
  var low=[[cx-rx,mid]].concat(arc(cx,mid,rx,ry,PI,0)).concat([[cx+rx,mid],[cx+rx,ty-28]]).concat(arc(cx,ty-28,rx,ry,0,PI)).concat([[cx-rx,ty-28]]);
  LY(s,sol,band.slice(0,-1).concat(arc(cx,mid,rx,ry,0,PI)),0);s.push(arc(cx,mid,rx,ry,0,PI));
  var lowP=[[cx-rx,mid]].concat(arc(cx,mid,rx,ry,PI,0).reverse()).concat([[cx+rx,mid],[cx+rx,ty-28]]).concat(arc(cx,ty-28,rx,ry,0,PI)).concat([[cx-rx,ty-28]]);
  lowP=[[cx-rx,mid],[cx+rx,mid],[cx+rx,ty-28]].concat(arc(cx,ty-28,rx,ry,0,PI)).concat([[cx-rx,ty-28]]);
  LY(s,sol,lowP,0);clipIn(s,[boardsC(cx,rx,mid,ty-20,RI(R,18,24))],lowP);shadeE(s,cx,(mid+ty-28)/2,rx,(ty-28-mid)/2+ry,2.2,90,sgn(R),0.6);
  var sp=RP(cx-3,ty-26,cx+3,ty-12);LY(s,sol,sp,1.2,90);var bs=EP(cx,ty-10,26,6);LY(s,sol,bs,0);var bb=[[cx-26,ty-10],[cx-28,ty-2]].concat(arc(cx,ty-2,28,6,PI,0)).concat([[cx+26,ty-10]]);LY(s,sol,bb,1.6,90);
  var stx=cx+sgn(R)*RR(R,96,110),strip=[[stx-26,ty-6],[stx+24,ty-10],[stx+26,ty-4],[stx-24,ty]];LY(s,sol,strip,0);for(var f=0;f<4;f++){var fx=stx-18+f*12;s.push(poly(M(HORSE,fx,ty-2-f*1,0.14,1)));}
  return wallT(s,R,ty,sol);});

S('Magic lantern',['Slides After Supper','Moon on the Parlour Wall','Brass and Lamp Smoke','The Travelling Show','Picture in the Dark'],function(R){
  var s=[],sol=[],ty=RR(R,168,174),d=sgn(R),lx=150-d*RR(R,56,70),bw=RR(R,30,34),bh=RR(R,40,46),by=ty-14;
  var sx=150+d*RR(R,62,76),sy=RR(R,34,42),sr=RR(R,34,40),scrn=EP(sx,sy+sr,sr,sr);
  var pic=[];pic.push(circle(sx-d*10,sy+sr-12,8));H(pic,EP(sx-d*10,sy+sr-12,8,8),1.6,0);pic.push([[sx-sr+4,sy+sr+14],[sx-12,sy+sr+4],[sx,sy+sr+12],[sx+14,sy+sr+2],[sx+sr-4,sy+sr+14]]);pic.push(wave(sx-sr+6,sx+sr-6,sy+sr+22,1,10,0));
  clipIn(s,pic,scrn);LY(s,sol,scrn,0);var fr=EP(sx,sy+sr,sr+5,sr+5);LY(s,sol,fr,0);clipIn(s,[spiral(sx,sy+sr,sr+0.8,sr+4.4,2.2,0)],fr,[scrn]);
  var lens0=[lx+d*(bw+24),by-bh*0.55];
  var beams=[[lens0,[sx-d*sr*0.2,sy+sr-sr*0.95]],[lens0,[sx-d*sr*0.2,sy+sr+sr*0.95]],[lens0,[sx-d*sr*0.75,sy+sr]]];
  var tube=[[lx+d*bw,by-bh*0.55-9],[lx+d*(bw+24),by-bh*0.55-7],[lx+d*(bw+24),by-bh*0.55+7],[lx+d*bw,by-bh*0.55+9]];LY(s,sol,EP(lens0[0],lens0[1],3,7),1,0);LY(s,sol,tube,0);clipIn(s,[zz(Math.min(lx+d*bw,lens0[0]),Math.max(lx+d*bw,lens0[0]),by-bh,by,3)],tube);
  var sl=RP(lx+d*bw-3,by-bh*0.55-16,lx+d*bw+3,by-bh*0.55+16);LY(s,sol,sl,1,90);
  var ch=RP(lx-6,by-bh-30,lx+6,by-bh);LY(s,sol,RP(lx-10,by-bh-36,lx+10,by-bh-30),1.2,0);LY(s,sol,ch,0);clipIn(s,[rows(lx-6,lx+6,by-bh-26,by-bh-4,4)],ch);s.push(steam(lx,by-bh-38,18,R()*6));
  var box=RP(lx-bw,by-bh,lx+bw,by);LY(s,sol,box,0);var dr=EP(lx,by-bh*0.5,bw*0.36,bh*0.28);s.push(poly(dr));H(s,dr,1.5,0);s.push(rect(lx-bw+4,by-bh+4,lx+bw-4,by-4));
  sideBox(s,sol,lx-bw-4,by,lx+bw+4,ty,4,1.6);
  var sty=[];for(var y=10;y<ty-20;y+=RR(R,5,6.5))sty.push([[4,y],[296,y]]);var sky=serp(sty);behind(s,beams,sol);var t=[];tableS(t,R,ty,'none');behind(s,t,sol);behind(s,[sky],sol.concat([poly(beams[0].concat([beams[1][1],beams[0][1]]).slice(0,3))]));
  return s;});

S('Stereoscope viewer',['Two Pictures, One Place','Holiday in Depth','Parlour Travels','Look Closer','The Same Arch Twice'],function(R){
  var s=[],sol=[],ty=RR(R,170,176),d=sgn(R),cx=RR(R,140,160),hy=ty-RR(R,70,78);
  var hx=cx-d*RR(R,60,70),cx2=cx+d*RR(R,52,62);
  var card=RP(cx2-34,hy-30,cx2+34,hy+12);
  [-1,1].forEach(function(k){var px=cx2+k*16,P=RP(px-14,hy-24,px+14,hy+4);var pic=[];pic.push([[px-14,hy-2],[px-6,hy-8],[px+2,hy-4],[px+14,hy-10]]);pic.push(archP(px+2,hy+4,6,12));pic.push([[px-10,hy+4],[px-10,hy-14]]);pic.push(circle(px-10,hy-17,3));clipIn(s,pic,P);s.push(poly(P));});
  LY(s,sol,card,0);s.push(EP(cx2,hy+8,2,1.2).concat([[cx2+2,hy+8]]));
  var hl=[[cx2-36,hy-4],[cx2-40,hy+16],[cx2+40,hy+16],[cx2+36,hy-4]];LY(s,sol,[[cx2-38,hy+12],[cx2+38,hy+12],[cx2+38,hy+16],[cx2-38,hy+16]],1,0);
  var rod=RP(Math.min(hx,cx2),hy+14,Math.max(hx,cx2),hy+18);LY(s,sol,rod,0);
  var hood=[[hx-d*2,hy-22],[hx+d*30,hy-14],[hx+d*30,hy+30],[hx-d*2,hy+40]];hood=hood.map(function(p){return p;});
  var l1=EP(hx+d*4,hy-2,7,9),l2=EP(hx+d*4,hy+20,7,9);
  LY(s,sol,l1,0);LY(s,sol,l2,0);s.push(EP(hx+d*4,hy-2,4,5).concat([[hx+d*4+4,hy-2]]));s.push(EP(hx+d*4,hy+20,4,5).concat([[hx+d*4+4,hy+20]]));
  LY(s,sol,hood,1.8,d*60);var hd=[[hx+d*8,hy+34],[hx+d*14,hy+36],[hx+d*12,ty-4],[hx+d*4,ty-4]];LY(s,sol,hd,1.4,90);
  var sb=cx+d*RR(R,100,112),st=[];for(var i=0;i<RI(R,5,7);i++){var o=RR(R,-3,3);var P=RP(sb-24+o,ty-4-i*4,sb+24+o,ty-i*4);LY(s,sol,P,0);}
  return wallT(s,R,ty,sol);});

S('Postbox on a street corner',['Last Collection 5:30','A Letter Home','Corner Sentinel','Cast Iron and Paint','Mailed in the Rain'],function(R){
  var s=[],sol=[],gy=RR(R,176,182),d=sgn(R),cx=RR(R,140,160),rx=RR(R,20,23),h=RR(R,92,100);
  var ct=gy-h;var cap=[[cx-rx-3,ct]].concat(arc(cx,ct,rx+3,rx*0.9,PI,TAU)).concat([[cx+rx+3,ct]]);LY(s,sol,EP(cx,ct-rx*0.9-3,4,3),1,0);LY(s,sol,cap,0);clipIn(s,[rows(cx-rx-3,cx+rx+3,ct-rx,ct,2.6)],cap);
  var lip=RP(cx-rx-4,ct,cx+rx+4,ct+5);LY(s,sol,lip,0);
  var slot=RP(cx-12,ct+14,cx+12,ct+18);LY(s,sol,slot,0.9,0);s.push([[cx-15,ct+12],[cx+15,ct+12]]);
  var pl=RP(cx-9,ct+28,cx+9,ct+42);LY(s,sol,pl,0);s.push([[cx-5,ct+32],[cx+5,ct+32]]);s.push([[cx-5,ct+36],[cx+5,ct+36]]);
  var dr=RP(cx-12,ct+48,cx+12,ct+72);s.push(poly(dr));LY(s,sol,EP(cx+8,ct+60,1.5,1.5),0);
  var body=RP(cx-rx,ct+5,cx+rx,gy-8);LY(s,sol,body,0);sideShade(s,body,0.32,2,90,d<0);
  var bs=RP(cx-rx-4,gy-8,cx+rx+4,gy);LY(s,sol,bs,1.6,0);
  var lx=cx+d*RR(R,80,96);var lt=[[lx-10,30],[lx+10,30],[lx+7,52],[lx-7,52]];LY(s,sol,[[lx-12,30],[lx,20],[lx+12,30]],1.4,0);LY(s,sol,lt,0);s.push([[lx,30],[lx,52]]);
  var lp=RP(lx-2.5,52,lx+2.5,gy);LY(s,sol,lp,1,90);LY(s,sol,RP(lx-6,gy-10,lx+6,gy),0);
  var bg=[];bg.push([[4,gy],[296,gy]]);bg.push([[4,gy+5],[296,gy+5]]);var slabs=[];for(var y=gy+10,r2=0;y<196;y+=RR(R,8,10),r2++){slabs.push([[4,y],[296,y]]);for(var x=4+(r2%2)*16;x<296;x+=32)slabs.push([[x,y],[x,Math.min(196,y+8)]]);}A(bg,slabs);
  bg.push(brickS(4,gy-RR(R,70,86),296,gy,RR(R,13,15),RR(R,6,7)));
  var wt=gy-78;behind(s,bg,sol);return sky2(s,R,gy-RR(R,70,86)-1,sol);});

S('Mahjong tiles',['Bamboo and Circles','Waiting on the East Wind','The Last Tile','Clack of Ivory','Sunday Table'],function(R){
  var s=[],sol=[],ty=RR(R,166,172),cx=RR(R,140,160),n=RI(R,7,8),tw=RR(R,24,26),th=tw*1.32,d=sgn(R);
  var x0=cx-n*tw/2;
  for(var i=0;i<n;i++){var x=x0+i*tw,P=RP(x,ty-th,x+tw-1,ty);var kind=i<3?'c':(i<6?'b':'c'),num=1+((i*3+((R()*5)|0))%7);
    var fx=x+(tw-1)/2,fy=ty-th/2;
    if(kind==='c'){var pts=[[0,0]];if(num===2)pts=[[0,-0.25],[0,0.25]];else if(num===3)pts=[[-0.25,-0.28],[0,0],[0.25,0.28]];else if(num>=4)pts=[[-0.22,-0.24],[0.22,-0.24],[-0.22,0.24],[0.22,0.24]];
      pts.forEach(function(q){var r=num===1?6:3.6;var E=EP(fx+q[0]*tw,fy+q[1]*th,r,r);LY(s,sol,E,0);s.push(EP(fx+q[0]*tw,fy+q[1]*th,r*0.45,r*0.45).concat([[fx+q[0]*tw+r*0.45,fy+q[1]*th]]));});}
    else{var cols=num>3?3:Math.max(2,num);for(var c=0;c<cols;c++){var bx=fx+(c-(cols-1)/2)*5.5;var S1=RP(bx-1.4,fy-th*0.36,bx+1.4,fy-1),S2=RP(bx-1.4,fy+1,bx+1.4,fy+th*0.36);LY(s,sol,S1,0);LY(s,sol,S2,0);s.push([[bx-1.4,fy-th*0.18],[bx+1.4,fy-th*0.18]]);s.push([[bx-1.4,fy+th*0.18],[bx+1.4,fy+th*0.18]]);}}
    LY(s,sol,rrect(x+2,ty-th+2,x+tw-3,ty-2,2),0);LY(s,sol,P,0);}
  s.push([[x0,ty+4],[x0+n*tw-1,ty+4]]);H(s,RP(x0,ty,x0+n*tw-1,ty+4),1.4,0);
  var wy=ty-th-RR(R,22,28),wn=RI(R,9,11),ww=tw*0.86;for(var lev=1;lev>=0;lev--){for(var j=0;j<wn;j++){var X=cx-wn*ww/2+j*ww,Y=wy-lev*7;var T=RP(X,Y-th*0.45,X+ww-1,Y);LY(s,sol,[[X,Y-th*0.45],[X+ww-1,Y-th*0.45],[X+ww-1,Y-th*0.45-5],[X,Y-th*0.45-5]],0);LY(s,sol,T,lev?0:0,0);}}
  var dx=cx+d*RR(R,104,116);var dc=RP(dx-7,ty-10,dx+7,ty);LY(s,sol,dc,0);s.push(EP(dx,ty-5,1.6,1.6).concat([[dx+1.6,ty-5]]));LY(s,sol,[[dx-7,ty-10],[dx-3,ty-14],[dx+11,ty-14],[dx+7,ty-10]],0);LY(s,sol,[[dx+7,ty-10],[dx+11,ty-14],[dx+11,ty-4],[dx+7,ty]],1,90);
  var rail=[];var fr=[],dd=1;for(var y2=24;y2<196;y2+=RR(R,8,9.5)){fr.push(dd>0?[[4,y2],[296,y2]]:[[296,y2],[4,y2]]);dd=-dd;}
  behind(s,[serp(fr),[[4,18],[296,18]],serp(hatch([[4,4],[296,4],[296,18],[4,18]],2.4,0))],sol);return s;});

S('Go board with stones',['Black to Play','Ko Fight in the Corner','Two Eyes to Live','Slate and Shell','Midgame, Late Autumn'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,140,160),by=RR(R,160,168),top=RR(R,62,70),hw=RR(R,92,100),tw=hw*0.72,N=13;
  var Q=[[cx-tw,top],[cx+tw,top],[cx+hw,by],[cx-hw,by]],m=0.06;
  var stones=[],used={};for(var i=0;i<RI(R,26,34);i++){var u=RI(R,1,N-2),v=RI(R,1,N-2),key=u+','+v;if(used[key])continue;used[key]=1;stones.push([u,v,R()<0.5]);}
  stones.sort(function(a,b){return b[1]-a[1];});
  function G(u,v){return bil(Q,m+(1-2*m)*u/(N-1),m+(1-2*m)*v/(N-1));}
  stones.forEach(function(st){var p=G(st[0],st[1]),w=(hw+tw)/N*0.8*(0.85+0.3*st[1]/N),E=EP(p[0],p[1]-1,w*0.5,w*0.32);LY(s,sol,E,st[2]?1.1:0,0);if(!st[2])s.push(arc(p[0],p[1]-1,w*0.32,w*0.18,PI*1.1,PI*1.6));});
  var gl=[];for(var k=0;k<N;k++){var a=G(k,0),b=G(k,N-1);gl.push(k%2?[b,a]:[a,b]);}var gl2=[];for(var k2=0;k2<N;k2++){var a2=G(0,k2),b2=G(N-1,k2);gl2.push(k2%2?[b2,a2]:[a2,b2]);}
  behind(s,[serp(gl),serp(gl2)],sol);[[3,3],[9,3],[3,9],[9,9],[6,6]].forEach(function(q){var p=G(q[0],q[1]);if(!used[q[0]+','+q[1]]){var E=EP(p[0],p[1],1.4,1);LY(s,sol,E,0.6,0);}});
  var side=[[cx-hw,by],[cx+hw,by],[cx+hw,by+14],[cx-hw,by+14]];LY(s,sol,Q,0);LY(s,sol,side,0);clipIn(s,[rows(cx-hw,cx+hw,by+3,by+13,3)],side);
  [[cx-hw+10,by+14],[cx+hw-10,by+14]].forEach(function(p){LY(s,sol,RP(p[0]-6,by+14,p[0]+6,by+22),1.4,90);});
  [-1,1].forEach(function(k){var bx=cx+k*(hw+RR(R,22,28)),byy=by-RR(R,4,10),lid=EP(bx,byy-22,20,6);LY(s,sol,EP(bx,byy-29,6,2),0);LY(s,sol,lid,0);var pot=[[bx-20,byy-22]].concat(arc(bx,byy-22,24,22,PI,0).reverse()).concat([[bx+20,byy-22]]);pot=arc(bx,byy-22,22,20,0,PI);LY(s,sol,pot,1.8,k>0?60:-60);});
  return wallT(s,R,RR(R,46,52),sol);});

// ---- batch 22 chunk B: shops, food, plants, places ----
S('Ice cream van',['Chimes Down the Street','Two Scoops, Please','Parked by the Park Gate','Summer on Wheels','Sprinkles Extra'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),d=sgn(R),cx=RR(R,140,160),L=RR(R,94,104),top=gy-RR(R,88,94);
  var X=function(v){return cx+d*v;};
  var ck=[[X(-28),top-6],[X(-18),top-6],[X(-20),top-36],[X(-26),top-36]];var sc=EP(X(-23),top-40,9,7);LY(s,sol,sc,0);H(s,EP(X(-23),top-42,9,5),2,30);LY(s,sol,ck,0);clipIn(s,[hatch(ck,2,45)[0]||[],].concat(hatch(ck,2,-45)),ck);
  var wl=[X(-L+26),X(L-30)];wl.forEach(function(x){tyre(s,sol,x,gy-12,12,1.3);});
  var aw=[[X(-44),top+20],[X(36),top+20],[X(40),top+30],[X(-48),top+30]];LY(s,sol,aw,0);clipIn(s,[zz(Math.min(X(-48),X(40)),Math.max(X(-48),X(40)),top+20,top+30,4)],aw);s.push(bumps(Math.min(X(-48),X(40)),Math.max(X(-48),X(40)),top+30,3,8));
  var hw=RP(Math.min(X(-40),X(32)),top+34,Math.max(X(-40),X(32)),top+58);LY(s,sol,hw,0);s.push([[X(-4),top+34],[X(-4),top+58]]);
  for(var i=0;i<3;i++){var ix=X(-30+i*12);s.push([[ix-3,top+52],[ix+3,top+52],[ix,top+57],[ix-3,top+52]]);s.push(arc(ix,top+50,3.4,3,PI,TAU));}
  var sh=RP(Math.min(X(-44),X(36)),top+58,Math.max(X(-44),X(36)),top+62);LY(s,sol,sh,1,0);
  for(var j=0;j<3;j++){var px=X(-L+18+j*14),py=gy-40;var cn=[[px-5,py-6],[px+5,py-6],[px,py+8]];LY(s,sol,cn,1.4,60);LY(s,sol,EP(px,py-9,5.6,4.6),0);}
  var cab=[[X(L-44),top+10],[X(L-12),top+10],[X(L),top+46],[X(L),gy-12],[X(L-44),gy-12]];var ws=[[X(L-40),top+14],[X(L-14),top+14],[X(L-5),top+44],[X(L-40),top+44]];LY(s,sol,ws,1.8,d*70);LY(s,sol,cab,0);s.push(EP(X(L-3),gy-28,2.6,3.4));
  var body=RP(Math.min(X(-L),X(L-44)),top,Math.max(X(-L),X(L-44)),gy-12);LY(s,sol,body,0);
  s.push(scallopOutline([[X(-L),top+70],[X(L),top+70]]).length?[[X(-L),top+70],[X(L),top+70]]:[]);H(s,RP(Math.min(X(-L),X(L)),top+70,Math.max(X(-L),X(L)),gy-12),2.4,0);
  var roof=RP(Math.min(X(-L-2),X(L-42)),top-6,Math.max(X(-L-2),X(L-42)),top);LY(s,sol,roof,1.2,0);
  bg.push(tufts(4,296,gy,3,R));for(var t=0;t<RI(R,2,3);t++)treeR(bg,R,RR(R,10,290),gy-2,RR(R,12,18),2.6);
  return plain2(s,R,bg,sol,gy,RR(R,12,20),true);});

S('Hot dog cart',['Mustard, No Onions','Lunch on the Corner','Umbrella and Steam','Two for Five','Noon Rush'],function(R){
  var s=[],sol=[],gy=RR(R,176,182),d=sgn(R),cx=RR(R,140,160),cw=RR(R,46,52),ct=gy-RR(R,62,68),ut=ct-RR(R,70,78);
  var um=[[cx-60,ut+22],[cx,ut],[cx+60,ut+22]].concat(arc(cx,ut+22,60,8,0,PI).filter(function(p,i){return false;}));var ume=[[cx-62,ut+22]];for(var k=0;k<=8;k++){var x=cx-62+k*124/8;ume.push([x,ut+22]);if(k<8)A(ume,arc(x+7.75,ut+22,7.75,4,PI,0).reverse().slice(1));}
  var U=[[cx,ut]].concat(ume);LY(s,sol,EP(cx,ut-3,2.5,2.5),0);LY(s,sol,U,0);var gores=[];for(var g=0;g<=6;g++){var x2=cx-62+g*124/6;gores.push([[cx,ut],[x2,ut+22]]);}A(s,gores);H(s,[[cx,ut],[cx-62+124*3/6,ut+22],[cx-62+124*4/6,ut+22]],1.8,0);H(s,[[cx,ut],[cx-62,ut+22],[cx-62+124/6,ut+22]],1.8,0);
  s.push([[cx,ut+22],[cx,ct-8]]);
  for(var st=0;st<2;st++)s.push(steam(cx-12+st*20,ct-10,18,R()*6));
  var b1=RP(cx+d*cw*0.55-3,ct-20,cx+d*cw*0.55+3,ct-4);LY(s,sol,b1,1,90);var b2=RP(cx+d*cw*0.75-3,ct-18,cx+d*cw*0.75+3,ct-4);LY(s,sol,b2,0);s.push([[cx+d*cw*0.55,ct-20],[cx+d*cw*0.55,ct-24]]);
  var lid=[[cx-cw+8,ct-4],[cx-cw+12,ct-10],[cx+cw*0.3,ct-10],[cx+cw*0.34,ct-4]];LY(s,sol,lid,0);clipIn(s,[zz(cx-cw+8,cx+cw*0.34,ct-10,ct-4,2.4)],lid);
  var box=RP(cx-cw,ct-4,cx+cw,gy-20);LY(s,sol,box,0);s.push(rect(cx-cw+5,ct+2,cx+cw-5,gy-26));var sg=RP(cx-cw*0.6,ct+8,cx+cw*0.6,ct+22);LY(s,sol,sg,0);
  var dog=[[cx-14,ct+15]].concat(arc(cx-14,ct+15,4,4,PI/2,1.5*PI)).concat([[cx+14,ct+11]]).concat(arc(cx+14,ct+15,4,4,-PI/2,PI/2)).concat([[cx-14,ct+19]]);s.push(dog);s.push(wave(cx-12,cx+12,ct+15,1,8,0));
  clipIn(s,[rows(cx-cw+5,cx+cw-5,ct+26,gy-27,3.2)],RP(cx-cw+5,ct+24,cx+cw-5,gy-26));
  s.push([[cx-d*cw,ct+8],[cx-d*(cw+22),ct-4],[cx-d*(cw+26),ct-4]]);
  tyre(s,sol,cx-cw*0.5,gy-12,12,1.2);tyre(s,sol,cx+cw*0.5,gy-12,12,1.2);s.push([[cx+d*cw,gy-20],[cx+d*(cw+6),gy]]);
  return streetBG(s,R,gy,sol);});

S('Letterpress printing press',['Ink on the Disc','Kiss Impression','Wedding Cards, Fifty','Treadle and Flywheel','Old Foundry Type'],function(R){
  var s=[],sol=[],fy=RR(R,182,188),d=sgn(R),cx=RR(R,140,160)-d*10,fwx=cx+d*RR(R,64,72),fwy=fy-RR(R,70,78),fr=RR(R,36,42);
  var hub=[fwx,fwy];var fw=spokeW(s,sol,fwx,fwy,fr,6);
  var disc=EP(cx-d*6,fy-138,30,9);LY(s,sol,disc,0);s.push(spiral(cx-d*6,fy-138,2,24,3,0).map(function(p){return [p[0],fy-138+(p[1]-fy+138)*0.3];}));
  var arm1=lens([cx-d*30,fy-128],[cx+d*24,fy-70],2.4);LY(s,sol,arm1,0);var arm2=lens([cx+d*14,fy-130],[cx+d*30,fy-70],2.2);LY(s,sol,arm2,0);
  [0,1].forEach(function(i){var ry=fy-124+i*10;var rl=RP(cx-d*22-0,ry-2.5,cx+d*14,ry+2.5);rl=RP(Math.min(cx-d*22,cx+d*14),ry-2.5,Math.max(cx-d*22,cx+d*14),ry+2.5);LY(s,sol,rl,0);});
  var bed=RP(cx-d*36-6,fy-120,cx-d*36+6,fy-60);bed=RP(Math.min(cx-d*42,cx-d*30),fy-122,Math.max(cx-d*42,cx-d*30),fy-58);LY(s,sol,bed,1.4,90);
  var pl=RP(Math.min(cx-d*2,cx+d*10),fy-118,Math.max(cx-d*2,cx+d*10),fy-62);LY(s,sol,pl,0);clipIn(s,[rows(Math.min(cx-d*2,cx+d*10),Math.max(cx-d*2,cx+d*10),fy-114,fy-64,4)],pl);
  s.push([[fwx,fwy],[cx+d*8,fy-90]]);
  var frame=[[cx-d*48,fy],[cx-d*44,fy-60],[cx-d*28,fy-96],[cx+d*30,fy-96],[cx+d*40,fy-60],[cx+d*46,fy]];LY(s,sol,frame,0);clipIn(s,hatch(frame,2.6,d*80),frame);
  var tr=[[cx-d*40,fy-4],[cx+d*60,fy-14],[cx+d*62,fy-10],[cx-d*40,fy]];LY(s,sol,tr,0);
  var cab=RP(Math.min(cx-d*84,cx-d*150),fy-74,Math.max(cx-d*84,cx-d*150),fy);var x0=Math.min(cx-d*84,cx-d*150),x1=Math.max(cx-d*84,cx-d*150);
  var drw=[];for(var y=fy-70;y<fy-6;y+=10){drw.push([[x0+4,y],[x1-4,y],[x1-4,y+8],[x0+4,y+8],[x0+4,y]]);drw.push(rect((x0+x1)/2-4,y+3,(x0+x1)/2+4,y+5));}A(s,drw);LY(s,sol,cab,0);
  var tc=[[x0-4,fy-74],[x0+6,fy-92],[x1+6,fy-92],[x1-4,fy-74]];LY(s,sol,tc,0);var g=[];for(var k=1;k<6;k++){var t=k/6;g.push([lerp(tc[0],tc[3],t),lerp(tc[1],tc[2],t)]);}for(var m=1;m<3;m++){var u=m/3;g.push([lerp(tc[0],tc[1],u),lerp(tc[3],tc[2],u)]);}clipIn(s,[serp(g)],tc);
  room(s,R,fy,sol,'stripes');return s;});

S('Telephone switchboard',['Number, Please','Plugs and Patch Cords','The Night Exchange','Hold the Line','Lamps Blinking Amber'],function(R){
  var s=[],sol=[],fy=RR(R,182,188),cx=RR(R,140,160),w=RR(R,92,102),pt=RR(R,24,30),dy=RR(R,118,124);
  var jacks=[];for(var r=0;r<5;r++)for(var c=0;c<12;c++){jacks.push([cx-w+14+c*(2*w-28)/11,pt+14+r*15]);}
  var cords=[];for(var i=0;i<RI(R,5,7);i++){var a=pick(R,jacks),bx=cx-w+20+i*(2*w-40)/6,by=dy+8;var mid=[(a[0]+bx)/2+RR(R,-10,10),by+RR(R,18,32)];var c1=quad([bx,by],mid,[a[0],a[1]+3],18);s.push(c1);
    LY(s,sol,RP(a[0]-1.5,a[1]+2,a[0]+1.5,a[1]+8),0);}
  var hs=[[cx+w-16,pt-4],[cx+w-4,pt-4]];var hb=arc(cx+w-10,pt+10,9,10,PI,TAU);s.push(hb);LY(s,sol,EP(cx+w-19,pt+12,3,4),1,0);LY(s,sol,EP(cx+w-1,pt+12,3,4),1,0);s.push([[cx+w-19,pt+15],[cx+w-30,pt+30]]);LY(s,sol,EP(cx+w-30,pt+32,4,3),0.9,0);
  jacks.forEach(function(j,i){s.push(circle(j[0],j[1],2));if(i%5===0){s.push(circle(j[0],j[1]-6,1.4));}});
  var pan=RP(cx-w,pt,cx+w,dy-4);LY(s,sol,pan,0);s.push(rect(cx-w+6,pt+4,cx+w-6,dy-10));
  var sh=[[cx-w-6,dy-4],[cx+w+6,dy-4],[cx+w+14,dy+10],[cx-w-14,dy+10]];
  for(var p=0;p<14;p++){var px=cx-w+8+p*(2*w-16)/13;LY(s,sol,RP(px-1.6,dy-2,px+1.6,dy+4),0.8,0);}
  for(var q=0;q<6;q++){var kx=cx-w+20+q*(2*w-40)/5;s.push([[kx,dy+4],[kx,dy+1],[kx+2,dy-1]]);}
  LY(s,sol,sh,0);var cab=RP(cx-w-14,dy+10,cx+w+14,fy);LY(s,sol,cab,0);clipIn(s,[zz(cx-w-14,cx+w+14,dy+14,fy,RR(R,5,6))],cab);
  var sx=cx+sgn(R)*RR(R,30,50);var seat=EP(sx,fy-38,14,4);LY(s,sol,seat,1,0);s.push([[sx-10,fy-36],[sx-14,fy]]);s.push([[sx+10,fy-36],[sx+14,fy]]);s.push([[sx,fy-34],[sx,fy]]);s.push([[sx-12,fy-16],[sx+12,fy-16]]);
  var side=[[cx+w,pt],[cx+w+12,pt-6],[cx+w+12,dy-8],[cx+w,dy-4]];LY(s,sol,side,2.2,90);
  room(s,R,fy,sol,'stripes');return s;});

S("Butcher's shop front",['Sausages in the Window','Quality Since Grandad','Saturday Joint','Hooks and Hams','Sawdust on the Floor'],function(R){
  var s=[],sol=[],gy=RR(R,176,182),cx=RR(R,140,160),w=RR(R,110,120),st=RR(R,30,36),aw=st+RR(R,26,30);
  var sign=RP(cx-w,st,cx+w,st+18);LY(s,sol,sign,0);s.push(rect(cx-w+4,st+4,cx+w-4,st+14));for(var k=0;k<4;k++){var x=cx-w*0.5+k*w/3;s.push(leafStar(x,st+9,3,-PI/2).concat([[x,st+6]]));}
  var awn=[[cx-w-4,st+20],[cx+w+4,st+20],[cx+w+12,aw],[cx-w-12,aw]];LY(s,sol,awn,0);var str=[];for(var x2=cx-w-12;x2<cx+w+12;x2+=12)str.push(poly([[x2,aw],[x2+6,aw],[x2+6*0.8+4,st+20],[x2+4,st+20]]));clipIn(s,[serp(hatch(awn,10,90))].concat(str.map(function(P){return hatch(P.slice(0,-1),1.6,90)[0]||[];})),awn);
  s.push(bumps(cx-w-12,cx+w+12,aw,4,12));
  var dw=RP(cx+w*0.48,aw+8,cx+w*0.86,gy);var win=RP(cx-w*0.9,aw+10,cx+w*0.4,gy-24);
  var rail=aw+16;var hams=[];for(var h=0;h<RI(R,5,7);h++){var hx=cx-w*0.8+h*w*1.1/6+RR(R,-3,3),hl=RR(R,26,36);s.push([[hx,rail],[hx,rail+5]]);if(h%2){var P=blob([[hx,rail+5],[hx+8,rail+12],[hx+9,rail+hl*0.7],[hx,rail+hl],[hx-9,rail+hl*0.7],[hx-8,rail+12]],5);LY(s,sol,P,0);clipIn(s,[spiral(hx,rail+hl*0.6,1,7,2,0)],P);}
    else{var sg=[];for(var q=0;q<4;q++){var y0=rail+5+q*9;sg.push(EP(hx,y0+4,3,4.4));}sg.forEach(function(E){LY(s,sol,E,1,0);});}}
  s.push([[cx-w*0.88,rail],[cx+w*0.38,rail]]);
  var cnt=RP(cx-w*0.88,gy-44,cx+w*0.38,gy-26);for(var t=0;t<RI(R,4,6);t++){var tx=cx-w*0.8+t*20;var tr=EP(tx,gy-47,8,3);LY(s,sol,tr,1,0);s.push([[tx,gy-50],[tx+2,gy-56],[tx+7,gy-56],[tx+7,gy-52]]);}
  LY(s,sol,cnt,1.6,0);var glass=RP(cx-w*0.9,aw+10,cx+w*0.4,gy-24);LY(s,sol,glass,0);clipIn(s,[[[cx-w*0.84,aw+50],[cx-w*0.6,aw+18]],[[cx-w*0.8,aw+64],[cx-w*0.5,aw+22]]],glass);
  LY(s,sol,dw,0);s.push(rect(cx+w*0.53,aw+14,cx+w*0.81,aw+50));H(s,RP(cx+w*0.53,aw+14,cx+w*0.81,aw+50),2.2,45);s.push(rect(cx+w*0.53,aw+56,cx+w*0.81,gy-6));LY(s,sol,EP(cx+w*0.52,gy-32,1.6,1.6),0);
  var tiles=RP(cx-w,gy-24,cx+w*0.46,gy);LY(s,sol,tiles,0);var tg=[];for(var x3=cx-w+8;x3<cx+w*0.46;x3+=8)tg.push([[x3,gy-24],[x3,gy]]);tg.push([[cx-w,gy-12],[cx+w*0.46,gy-12]]);clipIn(s,[serp(tg.slice(0,-1)),tg[tg.length-1]],tiles);
  var fac=RP(cx-w,st,cx+w,gy);LY(s,sol,fac,0);
  var bg=[];bg.push([[4,gy],[296,gy]]);var sl=[];for(var y=gy+6,r2=0;y<196;y+=RR(R,6,8),r2++){sl.push([[4,y],[296,y]]);}A(bg,sl);bg.push(brickS(4,4,296,gy,RR(R,13,15),RR(R,6,7)));
  behind(s,bg,sol);return s;});

S("Fishmonger's counter",['Caught This Morning','On Crushed Ice','Mackerel, Bright Eyed','The Catch Laid Out','Lemons and Silver'],function(R){
  var s=[],sol=[],ty=RR(R,148,154),cx=RR(R,140,160);
  function fish(x,y,L,a,dir){var Q=function(P){return rot(P.map(function(p){return [x+p[0]*dir,y+p[1]];}),x,y,a);};
    var body=Q(lens([-L/2,0],[L/2,0],L*0.24));var tail=Q([[-L/2+2,0],[-L/2-L*0.18,-L*0.13],[-L/2-L*0.13,0],[-L/2-L*0.18,L*0.13]]);
    var e=Q([[L*0.36,-L*0.03]])[0];eye(s,e[0],e[1],Math.max(1.4,L*0.035));s.push(Q([[L*0.28,-L*0.12],[L*0.25,0],[L*0.28,L*0.12]]));
    clipIn(s,[Q(scallopRows(-L*0.3,L*0.22,-L*0.12,L*0.1,5,3.2)),Q(rows(-L*0.45,L*0.45,-L*0.15,-L*0.07,1.6))],body);LY(s,sol,body,0);LY(s,sol,tail,1.2,0);}
  var n=RI(R,6,7);for(var i=0;i<n;i++){var row=i%2,fx=cx-105+i*210/(n-1)+RR(R,-4,4),fy=ty-(row?18:40)+RR(R,-2,2);fish(fx,fy,RR(R,54,62),RR(R,-0.12,0.12),row?1:-1);}
  for(var l=0;l<RI(R,3,4);l++){var lx=cx-90+l*60+RR(R,-8,8),ly=ty-RR(R,6,12),L1=EP(lx,ly,7,5);LY(s,sol,L1,0);s.push([[lx+7,ly],[lx+9,ly-1]]);}
  for(var t=0;t<RI(R,3,4);t++){var tx=cx-100+t*70+RR(R,0,12),tg=RP(tx-8,ty-74,tx+8,ty-64);LY(s,sol,tg,0);s.push([[tx-5,ty-70],[tx+4,ty-70]]);s.push([[tx,ty-64],[tx,ty-50]]);}
  var ice=[[4,ty-56],[296,ty-56],[296,ty],[4,ty]];var ic=[],dd=1;for(var y=ty-54;y<ty;y+=4.2){var b=bumps(4,296,y,2,6);if(dd<0)b.reverse();A(ic,b);dd=-dd;}clipIn(s,[ic],ice,sol.slice());s.push([[4,ty-56],[296,ty-56]]);
  var fr=RP(4,ty,296,ty+10);LY(s,sol,fr,1.6,0);var cab=[];cab.push(zz(4,296,ty+10,196,RR(R,7,9)));behind(s,cab,sol);
  var bg=[];var g=RR(R,11,13);H(bg,RP(4,4,296,ty-58),g,0);H(bg,RP(4,4,296,ty-58),g,90);bg.push([[4,ty-58],[296,ty-58]]);behind(s,bg,sol);return s;});

S('Bookshop window',['Browsers Welcome','Second-Hand, First Love','Stacks in the Bay','Bell Over the Door','Rainy Day Reading'],function(R){
  var s=[],sol=[],gy=RR(R,176,182),cx=RR(R,140,160),d=sgn(R),w=RR(R,112,122),st=RR(R,22,28);
  var bx0=cx-w+8,bx1=cx+w*0.36,by0=st+36,by1=gy-28;
  var stacks=[];var x=bx0+6;while(x<bx1-14){var sw=RR(R,16,24),nB=RI(R,4,9),y=by1-4;for(var b=0;b<nB;b++){var hh=RR(R,4,6),o=RR(R,-2,2);var B=RP(x+o,y-hh,x+sw+o,y);if(y-hh<by0+18)break;stacks.push(B);y-=hh;}x+=sw+RR(R,4,8);}
  stacks.forEach(function(B){LY(s,sol,B,0);s.push([[B[0][0]+3,(B[0][1]+B[2][1])/2],[B[1][0]-3,(B[0][1]+B[2][1])/2]]);});
  var stand=[];for(var k=0;k<RI(R,3,5);k++){var sx=bx0+10+k*RR(R,30,40);if(sx>bx1-14)break;var P=rot(RP(sx,by0+6,sx+14,by0+30),sx+7,by0+30,RR(R,-0.15,0.15));LY(s,sol,P,0);s.push(P.slice(0,2).map(function(p){return [p[0],p[1]+5];}));}
  var shelf=RP(bx0,by0+32,bx1,by0+35);LY(s,sol,shelf,1,0);
  var sill=RP(bx0-4,by1,bx1+4,by1+5);LY(s,sol,sill,1.2,0);var win=RP(bx0,by0,bx1,by1);LY(s,sol,win,0);s.push([[(bx0+bx1)/2,by0],[(bx0+bx1)/2,by0+6]]);
  var gl=[];for(var c=1;c<4;c++)gl.push([[bx0+c*(bx1-bx0)/4,by0],[bx0+c*(bx1-bx0)/4,by0+6]]);A(s,gl);s.push([[bx0,by0+6],[bx1,by0+6]]);
  var dx0=cx+w*0.48,dx1=cx+w*0.86,dr=RP(dx0,st+30,dx1,gy);LY(s,sol,EP((dx0+dx1)/2,st+24,3,3),1,0);s.push([[(dx0+dx1)/2,st+21],[(dx0+dx1)/2,st+12]]);
  LY(s,sol,dr,0);s.push(rect(dx0+4,st+34,dx1-4,st+72));for(var r=1;r<3;r++)s.push([[dx0+4,st+34+r*12.7],[dx1-4,st+34+r*12.7]]);s.push(rect(dx0+4,st+78,dx1-4,gy-6));LY(s,sol,EP(dx0+5,gy-40,1.6,1.6),0);
  var sgn2=RP(cx-w,st,cx+w,st+20);LY(s,sol,sgn2,0);s.push(rect(cx-w+5,st+4,cx+w-5,st+16));s.push(wave(cx-w*0.5,cx+w*0.5,st+10,1.4,12,0));
  var bench=[cx-w-30,gy];if(bench[0]>20){var bs=RP(bench[0]-20,gy-16,bench[0]+20,gy-13);LY(s,sol,bs,0);s.push([[bench[0]-16,gy-13],[bench[0]-16,gy]]);s.push([[bench[0]+16,gy-13],[bench[0]+16,gy]]);}
  var fac=RP(cx-w,st,cx+w,gy);LY(s,sol,fac,0);clipIn(s,[rows(cx-w,cx+w,st+24,gy,RR(R,5,6))],fac,[win,dr,sill,RP(bx0-4,by1,bx1+4,gy)]);
  var pl=RP(bx0-4,by1+5,bx1+4,gy);s.push(poly(pl));H(s,pl,2.4,0);
  cobbles(s,R,gy,sol);var bg=[];var x2=4;while(x2<296){var ww=RR(R,46,64),hh2=RR(R,30,60);bg.push(poly(RP(x2,st-hh2+50,Math.min(296,x2+ww),gy)));x2+=ww;}behind(s,bg,sol);return sky2(s,R,gy-2,sol);});

S('Puppet theater',['Curtain Up at Four','The Squabbling Pair','Painted Forest Stage','Behind the Little Curtain','Applause, Small Hands'],function(R){
  var s=[],sol=[],fy=RR(R,184,190),cx=RR(R,140,160),w=RR(R,74,82),ot=RR(R,20,26),sb=RR(R,104,110),st=ot+RR(R,30,34);
  [-1,1].forEach(function(k,i){var px=cx+k*RR(R,18,28),hy=sb-RR(R,34,40);var hd=EP(px,hy,8,9);LY(s,sol,hd,0);eye(s,px-3,hy-2,1);eye(s,px+3,hy-2,1);s.push(arc(px,hy+2,4,3,0.3,PI-0.3));
    if(i)s.push([[px-9,hy-6],[px,hy-18],[px+9,hy-6]]);else{s.push([[px-9,hy-5],[px-6,hy-13],[px,hy-9],[px+6,hy-13],[px+9,hy-5]]);}
    var bd=[[px-6,hy+8],[px+6,hy+8],[px+12,sb],[px-12,sb]];LY(s,sol,bd,i?1.6:0,i?45:0);if(!i)clipIn(s,[zz(px-12,px+12,hy+10,sb,3)],bd);
    var arm=[[px+k*-10,hy+18],[px+k*-18,hy+10]];s.push(arm);LY(s,sol,EP(px+k*-19,hy+9,2.4,2.4),0);});
  var bdP=RP(cx-w+14,st,cx+w-14,sb);var back=[];for(var t=0;t<RI(R,4,6);t++){var tx=cx-w+24+t*(2*w-48)/5;back.push(poly(scallop(tx,st+24+RR(R,0,8),9,10,7,0.1).slice(0,-1)));back.push([[tx,st+34],[tx,sb]]);}back.push(wave(cx-w+14,cx+w-14,sb-10,2,24,0));
  clipIn(s,back,bdP,sol.slice());
  [-1,1].forEach(function(k){var x0=cx+k*(w-14),x1=cx+k*(w-36),cp=[[x0,st],[x1-k*4,st],[x1,sb*0.55+st*0.45],[x0,sb]];LY(s,sol,cp,0);var fo=[];for(var t2=0.2;t2<1;t2+=0.22){fo.push([lerp(cp[0],cp[1],t2),lerp(cp[3],[x1,sb*0.55+st*0.45],t2)]);}A(s,fo);s.push([[x1,sb*0.55+st*0.45],[x0,sb*0.6+st*0.4]]);});
  var val=[[cx-w+14,st],[cx+w-14,st]];s.push(bumps(cx-w+14,cx+w-14,st+8,5,12));s.push(val[0].concat?val:val);
  LY(s,sol,bdP,0);
  var arch=[[cx-w,sb+2],[cx-w,ot+14]].concat(quad([cx-w,ot+14],[cx,ot-14],[cx+w,ot+14],20).slice(1)).concat([[cx+w,sb+2]]);
  var front=arch.concat([[cx-w,sb+2]]);LY(s,sol,front.slice(0,-1).concat([[cx-w+14,sb],[cx-w+14,st],[cx+w-14,st],[cx+w-14,sb]]).slice(0,0).concat(arch),0);
  var fr=[];fr.push(zz(cx-w,cx-w+14,ot+12,sb,3));fr.push(zz(cx+w-14,cx+w,ot+12,sb,3));A(s,fr);var crown=[];for(var c=0;c<5;c++){var sx=cx-30+c*15;crown.push(poly(leafStar(sx,ot+6-Math.abs(c-2)*2,4,-PI/2)));}A(s,crown);
  var bs=RP(cx-w-6,sb+2,cx+w+6,fy-6);LY(s,sol,bs,0);clipIn(s,[zz(cx-w-6,cx+w+6,sb+2,fy-6,RR(R,6,7))],bs);LY(s,sol,RP(cx-w-10,fy-6,cx+w+10,fy),1.4,0);
  room(s,R,fy,sol,'stripes');return s;});

S('Baklava on a tray',['Forty Layers, Honey','Pistachio Diamonds','After the Feast','Syrup Still Warm','With Tea, Always'],function(R){
  var s=[],sol=[],ty=RR(R,172,178),cx=RR(R,130,150),rx=RR(R,82,90),ry=rx*0.38,cy=ty-ry-8,d=sgn(R);
  var gx=cx+d*(rx+RR(R,36,44));[0,1].forEach(function(i){var x=gx+i*d*26,b=ty-2-i*4;var gl=[[x-7,b-34],[x+7,b-34],[x+4,b-20],[x+7,b-8],[x+5,b],[x-5,b],[x-7,b-8],[x-4,b-20]];LY(s,sol,EP(x,b,10,3),0);LY(s,sol,gl,0);clipIn(s,[rows(x-7,x+7,b-28,b-2,1.8)],gl);LY(s,sol,EP(x,b-34,7,1.8),0);s.push(steam(x,b-36,14,R()*6));});
  var top=EP(cx,cy,rx-8,ry-3);var cut=[];var g=RR(R,17,19);var L1=[],L2=[];for(var u=-200;u<200;u+=g){L1.push([[cx+u-60,cy-60],[cx+u+60,cy+60]].map(function(p){return [p[0],cy+(p[1]-cy)*0.4];}));L2.push([[cx+u+60,cy-60],[cx+u-60,cy+60]].map(function(p){return [p[0],cy+(p[1]-cy)*0.4];}));}
  clipIn(s,[serp(L1),serp(L2)],top);var dots=[];for(var k=0;k<RI(R,18,26);k++){var a=R()*TAU,rr=Math.sqrt(R())*0.8,px=cx+(rx-14)*rr*Math.cos(a),py=cy+(ry-6)*rr*Math.sin(a);dots.push(EP(px,py,1.2,0.8).concat([[px+1.2,py]]));}A(s,dots);
  LY(s,sol,top,0);var side=[[cx-rx+8,cy]].concat(arc(cx,cy,rx-8,ry-3,PI,0)).concat([[cx+rx-8,cy],[cx+rx-8,cy+8]]).concat(arc(cx,cy+8,rx-8,ry-3,0,PI)).concat([[cx-rx+8,cy+8]]);side=[[cx-rx+8,cy],[cx+rx-8,cy],[cx+rx-8,cy+8]].concat(arc(cx,cy+8,rx-8,ry-3,0,PI)).concat([[cx-rx+8,cy+8]]);
  LY(s,sol,side,0);clipIn(s,[rows(cx-rx,cx+rx,cy+1,cy+ry+8,2.4)],side);
  var tray=EP(cx,cy+6,rx,ry+2);LY(s,sol,tray,0);s.push(EP(cx,cy+6,rx+4,ry+4).concat([[cx+rx+4,cy+6]]));var rim=[[cx-rx-4,cy+6],[cx-rx,cy+12]].concat(arc(cx,cy+12,rx,ry+2,PI,0)).concat([[cx+rx+4,cy+6]]);rim=[[cx-rx-4,cy+6],[cx+rx+4,cy+6],[cx+rx,cy+12]].concat(arc(cx,cy+12,rx,ry+2,0,PI)).concat([[cx-rx,cy+12]]);LY(s,sol,rim,1.4,0);
  return wallT(s,R,ty,sol);});

S('Persimmons on a branch',['Lanterns in November','Bare Tree, Orange Fruit','Left for the Birds','Frost Sweetens Them','Hachiya Hanging'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),y0=RR(R,40,60);
  var br=[[4,y0+RR(R,10,30)],[80,y0+RR(R,0,14)],[160,y0+RR(R,-6,10)],[230,y0+RR(R,4,18)],[296,y0+RR(R,-10,10)]].map(function(p){return [d>0?p[0]:300-p[0],p[1]];});
  var sp=curve(br,10);var t=tube(sp,function(u){return 5-3*u;});
  var fr=[];var fx=[0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9];fx.forEach(function(f,i){if(R()<0.2)return;var p=sp[Math.floor(f*(sp.length-1))],L=RR(R,8,22),r=RR(R,11,14),cy=p[1]+L+r;fr.push([p,cy,r]);});
  fr.forEach(function(q){var p=q[0],cy=q[1],r=q[2];var st=leafStar(p[0],cy-r*0.85,r*0.55,-PI/2+0.3);LY(s,sol,st,0);var P=EP(p[0],cy,r,r*0.9);LY(s,sol,P,0);shadeE(s,p[0],cy,r,r*0.9,1.3,70,d,0.1);s.push([[p[0]-r*0.4,cy-r*0.3],[p[0]-r*0.2,cy-r*0.5]]);s.push([[p[0],p[1]],[p[0],cy-r*0.9]]);});
  var tw=[];for(var k=0;k<RI(R,7,9);k++){var p2=sp[RI(R,8,sp.length-8)],a=-PI/2+RR(R,-0.9,0.9),L2=RR(R,20,40),e=[p2[0]+Math.cos(a)*L2,p2[1]+Math.sin(a)*L2];tw.push(curve([p2,[(p2[0]+e[0])/2+RR(R,-4,4),(p2[1]+e[1])/2],e],5));if(R()<0.7)leafL(s,sol,e,[e[0]+RR(R,-14,14),e[1]-RR(R,8,14)],4,1.4);}
  A(s,tw);LY(s,sol,t.P,0);behind(s,[serp(hatch(t.P,1.6,70))],sol.slice(0,-1));
  var hy=RR(R,150,162);bg.push([[4,hy],[296,hy]]);var hl=hills(bg,R,hy-2,RR(R,24,36),4.5);var fl=[],dd=1;for(var y=hy+6;y<196;y+=RR(R,6,8)){fl.push(dd>0?[[4,y],[296,y]]:[[296,y],[4,y]]);dd=-dd;}bg.push(serp(fl));
  for(var h=0;h<RI(R,2,3);h++){var hx=RR(R,30,270);bg.push([[hx-10,hy],[hx-10,hy-10],[hx,hy-18],[hx+10,hy-10],[hx+10,hy]]);}
  return fin2(s,R,bg,sol,hy-3);});

S('Romanesco cauliflower',['Fractal Supper','Spirals All the Way Down','Green Minarets','Market Geometry','Count the Cones'],function(R){
  var s=[],sol=[],ty=RR(R,172,178),cx=RR(R,140,160),hr=RR(R,58,64),hy=ty-RR(R,64,70),ga=PI*(3-Math.sqrt(5)),a0=R()*TAU;
  var fl=[];for(var i=0;i<RI(R,44,50);i++){var rr=Math.sqrt(i/50)*0.95,a=i*ga+a0,x=cx+hr*rr*Math.cos(a),y=hy+hr*0.5*rr*Math.sin(a)-hr*0.75*(1-rr*rr);var sz=10*(1.25-rr*0.55);fl.push([x,y,sz,rr]);}
  fl.sort(function(a,b){return b[1]-a[1];});
  fl.forEach(function(f){var x=f[0],y=f[1],z=f[2];var P=[[x-z,y+z*0.4],[x-z*0.4,y-z*0.35],[x,y-z*1.3],[x+z*0.4,y-z*0.35],[x+z,y+z*0.4]];var Pp=P.concat([[x,y+z*0.6]]);LY(s,sol,Pp,0);s.push(spiral(x,y-z*0.2,0.6,z*0.55,1.4,R()*TAU));});
  var head=[[cx-hr-4,hy+hr*0.25]].concat(arc(cx,hy+hr*0.25,hr+4,hr*0.4,PI,0).reverse()).concat([[cx+hr+4,hy+hr*0.25]]);
  [-1,1].forEach(function(k){for(var j=0;j<2;j++){var lx=cx+k*(hr*0.5+j*18),lp=[[cx+k*10,ty-6],[lx+k*30,hy+hr*0.1-j*12],[lx+k*44,hy+hr*0.5+j*8],[cx+k*20,ty-4]];var P=blob(lp,5);LY(s,sol,P,0);s.push([[cx+k*12,ty-6],[lx+k*36,hy+hr*0.3-j*4]]);behind(s,[serp(hatch(P,2.2,k*50))],sol.slice(0,-1));}});
  var bd=[[cx-hr-30,ty-6],[cx+hr+40,ty-6],[cx+hr+46,ty],[cx-hr-24,ty]];LY(s,sol,bd,0);s.push(rows(cx-hr-26,cx+hr+42,ty-4,ty-1,2.4));
  var kx=cx+sgn(R)*(hr+RR(R,50,60)),kn=lens([kx-30,ty-10],[kx+22,ty-14],2.4);LY(s,sol,kn,0);var kh=RP(Math.min(kx+22,kx+44),ty-17,Math.max(kx+22,kx+44),ty-10);LY(s,sol,kh,1.4,0);
  return wallT(s,R,ty,sol);});

S('Stepwell',['Thirteen Flights Down','Water at the Bottom','Stairs Into Shade','Cool in the Heat','Geometry of Thirst'],function(R){
  var s=[],sol=[],cx=RR(R,145,155),top=RR(R,34,40),n=RI(R,6,7),bh=(176-top)/n,bot=top+n*bh;
  var levels=[];for(var i=0;i<=n;i++){var y=top+i*bh,hw=140-i*(140-RR(R,24,30))/n;levels.push([y,hw]);}
  var wb=levels[n],water=RP(cx-wb[1],wb[0],cx+wb[1],196);LY(s,sol,water,0);clipIn(s,[waterS(R,4,296,wb[0]+4,195,4,0.9)],water);
  for(var j=n-1;j>=0;j--){var a=levels[j],b=levels[j+1];var band=[[cx-a[1],a[0]],[cx+a[1],a[0]],[cx+b[1],b[0]],[cx-b[1],b[0]]];
    var mid=(a[0]+b[0])/2;s.push([[cx-a[1]+(a[1]-b[1])*0.5,mid],[cx+a[1]-(a[1]-b[1])*0.5,mid]]);
    var stp=[],dd=1,st=RR(R,10,14);for(var x=cx-b[1];x<cx+b[1]-st;x+=st*2){stp.push([x,b[0]],[x+st*0.5,mid],[x+st,b[0]]);}
    var sth=[];for(var q=0;q<stp.length;q+=3){var t0=stp[q],t1=stp[q+1],t2=stp[q+2];sth.push([t0,t1,t2]);}
    sth.forEach(function(T){s.push(T);var Hh=[];for(var u=1;u<4;u++){var yy=T[0][1]-u*(T[0][1]-T[1][1])/4,f=u/4;Hh.push([[T[0][0]+(T[1][0]-T[0][0])*f,yy],[T[2][0]-(T[2][0]-T[1][0])*f,yy]]);}A(s,Hh);});
    s.push([[cx-a[1],a[0]],[cx-b[1],b[0]]]);s.push([[cx+a[1],a[0]],[cx+b[1],b[0]]]);
    var side=[[cx-a[1],a[0]],[cx-a[1]+(a[1]-b[1])*0.5,mid],[cx-b[1],b[0]]];H(s,side,2,0);var side2=[[cx+a[1],a[0]],[cx+a[1]-(a[1]-b[1])*0.5,mid],[cx+b[1],b[0]]];H(s,side2,2,0);
    s.push([[cx-a[1],a[0]],[cx+a[1],a[0]]]);if(j%2===0)clipIn(s,[rows(cx-a[1],cx+a[1],a[0]+2,mid-1,2.6)],band,sth.map(function(T){return T;}));sol.push(band);}
  var pv=[];[-1,1].forEach(function(k){var px=cx+k*RR(R,96,112),P=RP(px-14,top-22,px+14,top);LY(s,sol,P,0);s.push(archP(px,top,7,8));var dm=[[px-16,top-22]].concat(arc(px,top-22,16,12,PI,TAU)).concat([[px+16,top-22]]);LY(s,sol,dm,1.6,70);s.push([[px,top-34],[px,top-40]]);});
  s.push([[4,top],[296,top]]);H(s,RP(4,top,cx-140,196),2.4,60);H(s,RP(cx+140,top,296,196),2.4,60);
  return sky2(s,R,top-1,sol);});

S('Ziggurat',['Stairway to the Shrine','Mud Brick and Sun','Three Terraces Up','Plain of Two Rivers','Temple Mountain'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),cx=RR(R,140,160),tiers=3,w0=RR(R,124,132),h0=RR(R,32,36);
  var sw=RR(R,13,16),y=gy,ws=[];for(var i=0;i<tiers;i++){var w=w0*(1-i*0.27),h=h0*(1-i*0.1);ws.push([w,y-h,y]);y-=h;}
  var sh=RP(cx-14,y-24,cx+14,y);LY(s,sol,[[cx-18,y-24],[cx,y-34],[cx+18,y-24]],1.4,0);LY(s,sol,sh,0);s.push(archP(cx,y,5,10));
  var stair=[[cx-sw,gy],[cx-sw*0.55,ws[2][1]],[cx+sw*0.55,ws[2][1]],[cx+sw,gy]];LY(s,sol,[[cx-sw-4,gy],[cx-sw*0.55-3,ws[2][1]],[cx-sw*0.55,ws[2][1]],[cx-sw,gy]],1.2,90);LY(s,sol,[[cx+sw,gy],[cx+sw*0.55,ws[2][1]],[cx+sw*0.55+3,ws[2][1]],[cx+sw+4,gy]],1.2,90);
  LY(s,sol,stair,0);var sr=[];for(var yy=ws[2][1]+3;yy<gy;yy+=3){var f=(yy-ws[2][1])/(gy-ws[2][1]),hw=sw*0.55+(sw-sw*0.55)*f;sr.push([[cx-hw,yy],[cx+hw,yy]]);}clipIn(s,[serp(sr)],stair);
  [-1,1].forEach(function(k){var x=cx+k*w0*0.55,st2=[[x-6,gy],[x-4,ws[0][1]],[x+4,ws[0][1]],[x+6,gy]];LY(s,sol,st2,0);var r2=[];for(var y2=ws[0][1]+3;y2<gy;y2+=3)r2.push([[x-6,y2],[x+6,y2]]);clipIn(s,[serp(r2)],st2);});
  for(var j=tiers-1;j>=0;j--){var t=ws[j],P=[[cx-t[0],t[2]],[cx-t[0]+6,t[1]],[cx+t[0]-6,t[1]],[cx+t[0],t[2]]];LY(s,sol,P,0);clipIn(s,[brickS(cx-t[0],t[1]+2,cx+t[0],t[2],RR(R,12,14),RR(R,5.5,6.5))],P);
    var nich=[];for(var x2=cx-t[0]+14;x2<cx+t[0]-14;x2+=16)nich.push([[x2,t[1]+4],[x2,t[2]-2]]);behind(s,nich,sol.slice(0,-1).concat([]));}
  for(var p=0;p<RI(R,3,5);p++){var px=pick(R,[RR(R,10,cx-w0-20),RR(R,cx+w0+20,290)]);if(px<8||px>292)continue;var ph=RR(R,30,46);bg.push(curve([[px,gy],[px+2,gy-ph*0.5],[px-1,gy-ph]],5));for(var f2=0;f2<5;f2++){var a=PI+0.3+f2*(PI-0.6)/4;bg.push(quad([px-1,gy-ph],[px-1+Math.cos(a)*10,gy-ph+Math.sin(a)*10-4],[px-1+Math.cos(a)*16,gy-ph+Math.sin(a)*6+6]));}}
  return plain2(s,R,bg,sol,gy,RR(R,8,14),true);});

S('Sluice gate on a canal',['Lifting the Gate','White Water Under','Water Board, 1912','Turn the Wheel','Level by Level'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),gy=RR(R,104,112),d=sgn(R),gw=RR(R,46,52),gt=gy-RR(R,58,66),lift=RR(R,14,22);
  var hw=spokeW(s,sol,cx,gt-14,RR(R,13,15),6);var scr=RP(cx-2,gt-1,cx+2,gy-lift-10);LY(s,sol,scr,0);s.push(zz(cx-2,cx+2,gt,gy-lift-12,2).slice(0,6));
  var beam=RP(cx-gw-8,gt,cx+gw+8,gt+8);LY(s,sol,beam,1.6,0);
  var gate=RP(cx-gw+6,gy-lift-12,cx+gw-6,gy-lift+18);LY(s,sol,gate,0);clipIn(s,[zz(cx-gw+6,cx+gw-6,gy-lift-12,gy-lift+18,RR(R,5,6)),[[cx-gw+6,gy-lift+3],[cx+gw-6,gy-lift+3]]],gate);
  [-1,1].forEach(function(k){var P=RP(cx+k*gw-6,gt+8,cx+k*gw+6,gy+30);LY(s,sol,P,k===d?1.6:0,90);});
  var rush=[];for(var i=0;i<6;i++){var yy=gy-lift+20+i*3.6;rush.push(wave(cx-gw+6,cx+gw-6,yy,1.4,8,i));}
  var spl=[];for(var j=0;j<RI(R,5,7);j++){var sx=cx-gw+10+j*(2*gw-20)/6;spl.push(quad([sx,gy+30],[sx+RR(R,-6,6),gy+18],[sx+RR(R,-10,10),gy+24]));}A(s,spl);
  var op=RP(cx-gw+6,gy-lift+18,cx+gw-6,gy+30);clipIn(s,[serp(rush),zz(cx-gw+6,cx+gw-6,gy-lift+38,gy+30,3)],op);
  var vx=cx,vy=gy-30,P=function(x,y){return [vx+(x-vx)*(y-vy)/(196-vy),y];};
  var lw=[P(-60,196),[cx-gw-6,gy+30],[cx-gw-6,gy+16],[P(-60,196)[0],180]];lw=[[4,196],[cx-gw-6,gy+30],[cx-gw-6,gy+12],[4,150]];var rw=[[296,196],[cx+gw+6,gy+30],[cx+gw+6,gy+12],[296,150]];
  [lw,rw].forEach(function(W){LY(s,sol,W,0);var lines=[];for(var t=0.1;t<1;t+=0.1)lines.push([lerp(W[0],W[1],t),lerp(W[3],W[2],t)]);for(var u=0.2;u<1;u+=0.2)lines.push([lerp(W[0],W[3],u),lerp(W[1],W[2],u)]);clipIn(s,[serp(lines)],W);});
  var water=[[cx-gw-6,gy+30],[cx+gw+6,gy+30],[296,196],[4,196]];clipIn(s,[waterS(R,4,296,gy+34,195,RR(R,5,6),1.4)],water);
  var bg=[];bg.push([[4,gy+12],[cx-gw-6,gy+12]]);bg.push([[cx+gw+6,gy+12],[296,gy+12]]);var up=RP(cx-gw-6,gy-6,cx+gw+6,gy+12);bg.push(waterS(R,cx-gw-6,cx+gw+6,gy-4,gy+10,4,0.6));
  bg.push(tufts(4,cx-gw-10,gy+12,6,R));bg.push(tufts(cx+gw+10,296,gy+12,6,R));for(var t2=0;t2<2;t2++)treeR(bg,R,pick(R,[RR(R,20,cx-gw-30),RR(R,cx+gw+30,280)]),gy+10,RR(R,12,16),2.4);
  return fin2(s,R,bg,sol,gy+9);});

S('Banksia flower',['Bottlebrush in Bloom','Candles in the Scrub','Honeyeater Lunch','Serrated and Golden','Bushland Lantern'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),fy=RR(R,46,56),fh=RR(R,70,80),fw=RR(R,17,20),d=sgn(R);
  var F=[[cx-fw,fy+fh]].concat(arc(cx,fy+fw,fw,fw,PI,TAU)).concat([[cx+fw,fy+fh]]).concat(arc(cx,fy+fh,fw,fw*0.5,0,PI));
  var br=[],dd=1;for(var y=fy+2;y<fy+fh+fw*0.5;y+=2.6){var row=[];for(var x=cx-fw-4;x<=cx+fw+4;x+=2.6)row.push([x,y+((x/2.6)%2<1?0:1.6)]);if(dd<0)row.reverse();A(br,row);dd=-dd;}
  var tips=[];for(var k=0;k<RI(R,16,22);k++){var a=RR(R,-PI*0.9,-PI*0.1),yy=RR(R,fy+8,fy+fh-6);var side=R()<0.5?-1:1,x0=cx+side*fw,cyy=yy;tips.push(quad([x0,cyy],[x0+side*6,cyy-2],[x0+side*8,cyy+3],6));}A(s,tips);
  clipIn(s,[br],F);shadeE(s,cx,fy+fh*0.55,fw,fh*0.55,1.3,60,d,0.5);LY(s,sol,F,0);
  var stm=[[cx,fy+fh+fw*0.5],[cx+d*6,fy+fh+40],[cx+d*2,196]];var st=tube(curve(stm,6),function(){return 2.4;});
  for(var l=0;l<RI(R,7,9);l++){var t=0.15+l*0.1,p=st.L[Math.floor(t*(st.L.length-1))],side2=l%2?1:-1,a2=side2>0?RR(R,-0.5,0.2):PI+RR(R,-0.2,0.5),L=RR(R,48,64),e=[p[0]+Math.cos(a2)*L,p[1]+Math.sin(a2)*L*0.6+RR(R,-10,16)];
    var lf=lens(p,e,RR(R,5,7));var sl=lf.slice(0,Math.floor(lf.length/2));var tooth=spikes(lf,3,2.4,-1);LY(s,sol,lf,0);s.push(tooth);s.push([p,e]);if(l%2)behind(s,[serp(hatch(sl.concat([e]),1.6,a2*180/PI+70))],sol.slice(0,-1));}
  LY(s,sol,st.P,1.2,90);
  var ox=cx-d*RR(R,70,86),oy=RR(R,90,110),oc=EP(ox,oy,12,24);LY(s,sol,oc,0);for(var f=0;f<9;f++){var a3=f*0.7,px=ox+8*Math.cos(a3),py=oy+18*Math.sin(a3);var lp=EP(px,py,2.6,1.8);LY(s,sol,lp,0.7,0);}clipIn(s,[zz(ox-12,ox+12,oy-24,oy+24,2.4)],oc,sol.slice(-9));s.push([[ox,oy+24],[ox+d*14,oy+60],[cx+d*3,170]]);
  var bg=[];var gy=RR(R,166,176);bg.push([[4,gy],[296,gy]]);bg.push(tufts(4,296,gy,8,R));var fl=[],d3=1;for(var y3=gy+6;y3<196;y3+=6){fl.push(d3>0?[[4,y3],[296,y3]]:[[296,y3],[4,y3]]);d3=-d3;}bg.push(serp(fl));hills(bg,R,gy-2,RR(R,18,28),4.5);
  return fin2(s,R,bg,sol,gy-3);});

S('Trilobite fossil',['Five Hundred Million Years','Shale from the Quarry','Before the Fishes','Segments in Stone','Cambrian Sea Floor'],function(R){
  var s=[],sol=[],cx=RR(R,145,155),cy=RR(R,86,94),L=RR(R,72,78),Wd=RR(R,50,54),a=RR(R,-0.25,0.25);
  var T=function(P){return rot(P,cx,cy,a);};
  var head=T([[cx-Wd,cy-L*0.42]].concat(arc(cx,cy-L*0.42,Wd,L*0.55,PI,TAU)).concat([[cx+Wd,cy-L*0.42]]).concat([[cx+Wd+8,cy-L*0.2],[cx+Wd*0.7,cy-L*0.4],[cx-Wd*0.7,cy-L*0.4],[cx-Wd-8,cy-L*0.2]]));
  var gl=T([[cx-10,cy-L*0.42]].concat(arc(cx,cy-L*0.5,10,L*0.42,PI,TAU)).concat([[cx+10,cy-L*0.42]]));
  var eL=T(EP(cx-Wd*0.5,cy-L*0.6,6,4)),eR=T(EP(cx+Wd*0.5,cy-L*0.6,6,4));
  var seg=[];for(var i=0;i<11;i++){var y=cy-L*0.4+i*L*0.09,w=Wd*(1-i*0.045);seg.push(T(arc(cx,y-2,w,4,0.15,PI-0.15).reverse()));}
  var pyg=T([[cx-Wd*0.5,cy+L*0.6]].concat(arc(cx,cy+L*0.6,Wd*0.5,L*0.3,0,PI).reverse()).concat([[cx+Wd*0.5,cy+L*0.6]]));
  var axis=T([[cx-9,cy-L*0.42],[cx-7,cy+L*0.75],[cx+7,cy+L*0.75],[cx+9,cy-L*0.42]]);
  var body=T([[cx-Wd,cy-L*0.42],[cx-Wd*0.5,cy+L*0.6]].concat(arc(cx,cy+L*0.6,Wd*0.5,L*0.3,PI,0).reverse()).concat([[cx+Wd*0.5,cy+L*0.6],[cx+Wd,cy-L*0.42]]));
  LY(s,sol,eL,1,0);LY(s,sol,eR,1,0);LY(s,sol,gl,1.4,90);clipIn(s,[serp(seg.concat([]))],body);s.push(axis.slice(0,2));s.push(axis.slice(2));
  clipIn(s,[serp(hatch(T([[cx,cy-L*0.4],[cx+Wd,cy-L*0.4],[cx+Wd*0.5,cy+L*0.7],[cx,cy+L*0.7]]),2,60))],body);
  LY(s,sol,head,0);LY(s,sol,pyg,0);LY(s,sol,body,0);
  var slab=blob([[cx-120,cy+60],[cx-128,cy-10],[cx-96,cy-70],[cx-20,cy-82],[cx+80,cy-74],[cx+124,cy-30],[cx+118,cy+50],[cx+60,cy+82],[cx-60,cy+84]],6);
  var crk=[];crk.push(curve([[cx-120,cy+20],[cx-90,cy+30],[cx-70,cy+60],[cx-64,cy+82]],5));crk.push(curve([[cx+90,cy-70],[cx+80,cy-40],[cx+100,cy-10],[cx+122,cy]],5));
  var layers=[];for(var y2=cy-90;y2<cy+90;y2+=RR(R,5,7))layers.push(wave(cx-130,cx+130,y2,1.2,RR(R,30,60),R()*6));
  A(s,crk);clipIn(s,[serp(layers)],slab,sol.slice());LY(s,sol,slab,0);
  var ty=cy+RR(R,84,90);var lb=RP(cx+70,ty+2,cx+120,ty+16);LY(s,sol,lb,0);s.push([[cx+76,ty+7],[cx+112,ty+7]]);s.push([[cx+76,ty+11],[cx+100,ty+11]]);
  var bg=[];tableS(bg,R,Math.min(186,ty),'none');behind(s,bg,sol);return s;});

// ---- batch 22 chunk C: birds, animals, sea life, insects ----
// perched bird facing right in local units (feet at 0,0); o = {beak, tail:'fork'|'long'|'fan'|'short', crest, dark, hatch}
function birdP(s,sol,x,y,sc,dir,o,rotA){o=o||{};var Q=function(P){var p=M(P,x,y,sc,dir);return rotA?rot(p,x,y,rotA):p;};
  var bl=o.beak||7,ey=Q([[17,-25]])[0];
  var beak=o.hook?Q([[20,-29],[27,-29],[30,-24],[27,-20],[26,-23],[21,-22]]):Q([[21,-27],[21+bl,-25.5+(o.curve?2:0)],[21,-23.5]]);LY(s,sol,beak,0);
  eye(s,ey[0],ey[1],Math.max(0.9,1.3*sc));
  if(o.crest)s.push(Q([[13,-28],[10,-36],[16,-30],[15,-37],[19,-29]]));
  if(o.mask)H(s,Q([[12,-27],[21,-27],[21,-23],[13,-22]]),0.9,0);
  var wing=Q([[-14,-6],[-6,-14],[6,-16],[10,-9],[4,-4],[-8,-2]]);var wb=blob(wing,4);LY(s,sol,wb,o.dark?1.2:0,dir*25);if(!o.dark)clipIn(s,[Q(scallopRows(-14,10,-14,-2,5,3.4))],wb);
  var tail;if(o.tail==='fork')tail=Q([[-10,-4],[-30,4],[-22,0],[-32,10],[-12,0]]);else if(o.tail==='long')tail=Q([[-10,-4],[-44,14],[-46,18],[-12,1]]);else if(o.tail==='streamer')tail=Q([[-10,-4],[-28,4],[-42,9],[-28,7],[-12,1]]);else if(o.tail==='fan')tail=Q([[-10,-4],[-26,-2],[-28,6],[-12,1]]);else tail=Q([[-10,-4],[-22,2],[-20,6],[-11,0]]);
  LY(s,sol,tail,o.dark?1.2:0,0);
  var body=blob(Q([[-12,-4],[-8,-14],[2,-17],[8,-21],[12,-28],[18,-30],[22,-26],[20,-19],[14,-12],[9,-4],[0,0],[-9,-1]]),5);LY(s,sol,body,o.dark?1.2:(o.hatch||0),dir*-30);
  if(o.breast)clipIn(s,[Q(rows(8,22,-20,-6,1.6))],body);
  s.push(Q([[2,-1],[2,1],[5,1]]));s.push(Q([[6,-2],[6,1],[9,1]]));return body;}
function fishS(s,sol,x,y,L,a,dir,g){var Q=function(P){return rot(P.map(function(p){return [x+p[0]*dir,y+p[1]];}),x,y,a);};
  var body=Q(lens([-L/2,0],[L/2,0],L*0.22));var tail=Q([[-L/2+2,0],[-L/2-L*0.2,-L*0.15],[-L/2-L*0.14,0],[-L/2-L*0.2,L*0.15]]);var e=Q([[L*0.34,-L*0.03]])[0];
  eye(s,e[0],e[1],Math.max(1,L*0.03));s.push(Q([[L*0.26,-L*0.1],[L*0.23,0],[L*0.26,L*0.1]]));if(g)clipIn(s,[Q(scallopRows(-L*0.3,L*0.2,-L*0.1,L*0.1,4.4,3))],body);LY(s,sol,body,0);LY(s,sol,tail,1.1,0);return body;}

S('Raven on a stone wall',['One for Sorrow','Black Against the Fog','Wall Keeper','Ink-Feathered','Watching the Lane'],function(R){
  var s=[],sol=[],bg=[],gy=RR(R,176,182),d=sgn(R),wy=gy-RR(R,48,56),x=RR(R,135,165);
  birdP(s,sol,x,wy-2,RR(R,2.2,2.5),d,{beak:11,tail:'fan',dark:1});
  for(var i=0;i<RI(R,1,2);i++){var fx=x+d*RR(R,60,90);s.push(quad([fx,wy],[fx+4,wy-6],[fx+12,wy-8]));s.push([[fx+3,wy-3],[fx+6,wy-6]]);}
  var W=wall(s,R,4,296,gy,gy-wy,RR(R,18,24));sol.push(RP(4,wy-2,296,gy));
  bg.push(tufts(4,296,gy,5,R));for(var t=0;t<RI(R,2,3);t++)treeR(bg,R,RR(R,10,290),gy-RR(R,20,30),RR(R,10,14),2.6);
  return plain2(s,R,bg,sol,gy-RR(R,24,30),RR(R,10,18),true);});

S('Macaw on a perch',['Red, Blue, Loud','Rainforest Talker','Clever Beak','Feathers Like Paint','Morning Squawk'],function(R){
  var s=[],sol=[],d=sgn(R),x=RR(R,130,160),py=RR(R,112,120),sc=RR(R,2.6,2.9);
  var nut=EP(x+d*76,py-6,6,5);
  var B=birdP(s,sol,x,py,sc,d,{hook:1,tail:'long',mask:1});
  var face=M([[14,-24],[19,-24],[19,-20],[14,-20]],x,py,sc,d);s.push(zz(Math.min(face[0][0],face[1][0]),Math.max(face[0][0],face[1][0]),face[0][1],face[2][1],2));
  var pr=RP(x-80,py,x+80,py+6);LY(s,sol,pr,1.2,0);s.push([[x-60,py+6],[x-60,196]]);s.push([[x+60,py+6],[x+60,196]]);LY(s,sol,RP(x-64,190,x+64,196),1.4,0);
  var cup=[[x+d*48-8,py]].concat(arc(x+d*48,py,8,7,PI,0).reverse()).concat([[x+d*48+8,py]]);cup=arc(x+d*48,py-1,9,8,0,PI);LY(s,sol,cup,1.4,0);
  var bg=[];for(var i=0;i<RI(R,7,9);i++){var lx=RR(R,10,290),ly=RR(R,10,180),a=RR(R,0,TAU),L=RR(R,34,52);var e=[lx+Math.cos(a)*L,ly+Math.sin(a)*L];var lf=lens([lx,ly],e,L*0.3);bg.push(poly(lf));bg.push([[lx,ly],e]);}
  for(var v=0;v<3;v++){var vx=RR(R,10,290);bg.push(curve([[vx,4],[vx+RR(R,-20,20),60],[vx+RR(R,-20,20),130],[vx,196]],6));}
  behind(s,bg,sol);var fl=[],dd=1;for(var y=6;y<196;y+=RR(R,8,9)){fl.push(dd>0?[[4,y],[296,y]]:[[296,y],[4,y]]);dd=-dd;}behind(s,[serp(fl)],sol.concat(bg.filter(function(q){return q.length>6&&Math.hypot(q[0][0]-q[q.length-1][0],q[0][1]-q[q.length-1][1])<1;})));return s;});

S('Nuthatch on a tree trunk',['Headfirst Down the Oak','Upside-Down Forager','Bark and Acorn','Little Climber','Winter Woods Visitor'],function(R){
  var s=[],sol=[],d=sgn(R),tx=RR(R,130,170),tw=RR(R,40,48),by=RR(R,90,110);
  var bx=tx+d*(tw+22);birdP(s,sol,bx,by,RR(R,2,2.2),d,{beak:9,tail:'short',mask:1,breast:1});var stub=RP(Math.min(tx+d*tw,bx+d*14),by,Math.max(tx+d*tw,bx+d*14),by+6);LY(s,sol,stub,1.4,0);
  var acx=bx+d*30,ac=EP(acx,by+2,5,6.5);LY(s,sol,ac,0);var cp=[[acx-5.5,by-2]].concat(arc(acx,by-2,5.5,4,PI,TAU));LY(s,sol,cp,1,0);s.push([[acx,by+8],[acx,by+6]]);
  var T=[[tx-tw,4],[tx+tw,4],[tx+tw+8,196],[tx-tw-8,196]];var bark=[];for(var i=0;i<RI(R,9,12);i++){var x0=tx-tw+(i+0.5)*2*tw/11+RR(R,-2,2);var pts=[];for(var y=4;y<=196;y+=8)pts.push([x0+(x0-tx)*0.12*(y/196)+RR(R,-2,2),y]);bark.push(pts);}
  for(var j=0;j<RI(R,10,14);j++){var yy=RR(R,10,190),xx=tx+RR(R,-tw,tw);bark.push([[xx-3,yy],[xx+3,yy+1]]);}
  clipIn(s,bark,T);sideShade(s,T,0.3,2,80,d>0);LY(s,sol,T,0);
  var hole=EP(tx+d*tw*0.4,40,5,7);
  var br=[[tx-d*tw,RR(R,60,80)],[tx-d*(tw+60),RR(R,40,60)],[tx-d*(tw+140),RR(R,20,40)]];var bt=tube(curve(br,8),function(u){return 7-5*u;});LY(s,sol,bt.P,1.8,30);
  var bg=[];for(var k=0;k<RI(R,2,4);k++){var x2=RR(R,10,290),w2=RR(R,8,14);if(Math.abs(x2-tx)<tw+30)continue;bg.push([[x2,4],[x2,196]]);bg.push([[x2+w2,4],[x2+w2,196]]);H(bg,RP(x2,4,x2+w2*0.5,196),2.4,90);}
  var gy=RR(R,176,182);bg.push([[4,gy],[296,gy]]);bg.push(tufts(4,296,gy,5,R));var fl=[],dd=1;for(var y2=gy+5;y2<196;y2+=5){fl.push(dd>0?[[4,y2],[296,y2]]:[[296,y2],[4,y2]]);dd=-dd;}bg.push(serp(fl));
  return fin2(s,R,bg,sol,gy-1);});

S('Waxwings in a berry tree',['Rowan Raiders','Crests and Red Berries','Winter Feast','Six on the Branch','Silky Visitors'],function(R){
  var s=[],sol=[],d=sgn(R),y0=RR(R,96,110);
  var br=curve([[4,y0+RR(R,10,20)],[90,y0],[180,y0+RR(R,-8,8)],[296,y0-RR(R,10,24)]].map(function(p){return [d>0?p[0]:300-p[0],p[1]];}),10);
  var n=3;for(var i=0;i<n;i++){var p=br[Math.floor((0.18+i*0.64/(n-1))*(br.length-1))];birdP(s,sol,p[0],p[1]-2,RR(R,1.5,1.7),(i%2?-1:1)*d,{beak:5,tail:'short',crest:1,mask:1,breast:1});}
  for(var c=0;c<RI(R,3,4);c++){var q=br[RI(R,6,br.length-6)],cy=q[1]+RR(R,10,16);s.push([[q[0],q[1]],[q[0],cy-4]]);for(var b=0;b<RI(R,4,6);b++){var bx=q[0]+RR(R,-7,7),by=cy+RR(R,-3,7);var E=EP(bx,by,2.4,2.4);LY(s,sol,E,0.9,0);s.push([[q[0],cy-4],[bx,by-2.4]]);}}
  var tw=[];for(var k=0;k<RI(R,6,8);k++){var q2=br[RI(R,4,br.length-4)],a=RR(R,-2.6,-0.5),L=RR(R,26,50),e=[q2[0]+Math.cos(a)*L,q2[1]+Math.sin(a)*L];tw.push(curve([q2,[(q2[0]+e[0])/2+RR(R,-5,5),(q2[1]+e[1])/2],e],5));leafL(s,sol,e,[e[0]+RR(R,-10,10),e[1]-RR(R,8,12)],3,0);}
  A(s,tw);var bt=tube(br,function(u){return 4.5-2*u;});LY(s,sol,bt.P,1.6,70);
  var hy=RR(R,156,168),bg=[];bg.push([[4,hy],[296,hy]]);hills(bg,R,hy-2,RR(R,20,30),4.5);var fl=[],dd=1;for(var y=hy+6;y<196;y+=7){fl.push(dd>0?[[4,y],[296,y]]:[[296,y],[4,y]]);dd=-dd;}bg.push(serp(fl));for(var h=0;h<RI(R,3,5);h++)pineT(bg,RR(R,10,290),hy,RR(R,0.7,1),2.2);
  return fin2(s,R,bg,sol,hy-3);});

S('House martins on a wire',['Gathering to Leave','Notes on a Stave','September Line-Up','Forked Tails, Waiting','Before the Long Flight'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),wy=RR(R,74,86),sag=RR(R,8,14);
  var W=quad([4,wy],[150,wy+sag*2],[296,wy],40);var W2=quad([4,wy+18],[150,wy+18+sag*2],[296,wy+18],40);
  var n=RI(R,6,8),xs=[];for(var i=0;i<n;i++)xs.push(30+i*240/(n-1)+RR(R,-8,8));
  xs.forEach(function(x,i){var y=interpY(W,x);birdP(s,sol,x,y,RR(R,0.95,1.05),R()<0.75?d:-d,{beak:4,tail:'fork',breast:1});});
  for(var j=0;j<2;j++){var x2=60+j*RR(R,120,160),y2=interpY(W2,x2);birdP(s,sol,x2,y2,0.95,-d,{beak:4,tail:'fork'});}
  s.push(W);s.push(W2);
  var px=d>0?RR(R,240,262):RR(R,38,60),pole=RP(px-4,wy-24,px+4,196);LY(s,sol,RP(px-22,wy-4,px+22,wy+2),1.2,0);LY(s,sol,pole,1.6,90);[-16,16].forEach(function(o){LY(s,sol,EP(px+o,wy-6,2.4,3),0.8,0);});
  var gy=RR(R,166,174);var bx=RR(R,60,200);var barn=[[bx,gy],[bx,gy-26],[bx+16,gy-40],[bx+32,gy-26],[bx+32,gy]];bg.push(barn);bg.push(zz(bx+2,bx+30,gy-24,gy,4));
  bg.push(tufts(4,296,gy,4,R));return plain2(s,R,bg,sol,gy,RR(R,14,22),true);});

S('Bobcat on a log',['Tufted Ears, Calm Eyes','Dusk at the Woodpile','Short Tail, Long Patience','Spotted and Still','The Quiet Cat'],function(R){
  var s=[],sol=[],bg=[],cx=RR(R,140,160),ly=RR(R,150,158),hy=ly-RR(R,98,104),d=sgn(R);
  var ey=hy+2;[-1,1].forEach(function(k){var e=EP(cx+k*10,ey,4.6,3.4);LY(s,sol,e,0);s.push([[cx+k*10,ey-3],[cx+k*10,ey+3]]);});
  var nose=[[cx-4,hy+12],[cx+4,hy+12],[cx,hy+16]];LY(s,sol,nose,0.8,0);s.push([[cx,hy+16],[cx,hy+19]]);s.push(arc(cx-4,hy+19,4,3,0,PI));s.push(arc(cx+4,hy+19,4,3,0,PI));
  for(var w=0;w<3;w++){s.push([[cx-8,hy+17+w*2],[cx-26,hy+14+w*4]]);s.push([[cx+8,hy+17+w*2],[cx+26,hy+14+w*4]]);}
  [-1,1].forEach(function(k){var ear=[[cx+k*10,hy-14],[cx+k*20,hy-34],[cx+k*24,hy-10]];LY(s,sol,ear,0);s.push([[cx+k*20,hy-34],[cx+k*21,hy-44]]);H(s,[[cx+k*14,hy-16],[cx+k*20,hy-30],[cx+k*21,hy-14]],1.2,0);});
  var ruff=[];for(var a=0.15;a<PI-0.15;a+=0.2){var r1=26,r2=31+(Math.round(a*10)%2)*3;ruff.push([cx+Math.cos(a)*r1,hy+4+Math.sin(a)*22],[cx+Math.cos(a+0.1)*r2,hy+4+Math.sin(a+0.1)*26]);}
  var head=blob([[cx-24,hy-6],[cx-14,hy-16],[cx,hy-18],[cx+14,hy-16],[cx+24,hy-6],[cx+28,hy+12],[cx+16,hy+26],[cx,hy+28],[cx-16,hy+26],[cx-28,hy+12]],5);s.push(ruff);
  clipIn(s,[[[cx-6,hy-16],[cx-4,hy-6]],[[cx,hy-18],[cx,hy-7]],[[cx+6,hy-16],[cx+4,hy-6]]],head);LY(s,sol,head,0);
  [-1,1].forEach(function(k){var lg=[[cx+k*8,hy+40],[cx+k*14,ly-6],[cx+k*24,ly-6],[cx+k*24,ly],[cx+k*6,ly],[cx+k*4,hy+44]];LY(s,sol,lg,0);s.push([[cx+k*14,ly-3],[cx+k*14,ly]]);s.push([[cx+k*19,ly-3],[cx+k*19,ly]]);});
  var body=blob([[cx-26,hy+26],[cx-36,hy+60],[cx-34,ly-4],[cx+34,ly-4],[cx+36,hy+60],[cx+26,hy+26]],5);spots(s,body,R,RI(R,10,14),2.2,0);LY(s,sol,body,0);sideShade(s,body,0.28,2,70,d<0);
  var tl=[[cx+d*30,ly-6],[cx+d*46,ly-10],[cx+d*52,ly-4],[cx+d*36,ly-1]];LY(s,sol,tl,1.4,0);
  var lg2=logH(s,sol,cx-120,ly+12,RR(R,14,16),240,4);
  forestBG(s,R,bg,sol,RR(R,178,184));return s;});

S('Coyote howling',['Song for the Mesa','Night Chorus','One Voice, Then Many','Muzzle to the Sky','High Desert Evening'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,130,160),gy=RR(R,160,168),sc=RR(R,1.25,1.4);
  var Q=Qf(cx,gy,sc,d);
  var C=Q([[-34,0],[-38,-10],[-34,-30],[-24,-46],[-10,-54],[0,-62],[8,-78],[16,-96],[22,-104],[30,-114],[34,-112],[30,-104],[28,-98],[26,-88],[30,-82],[26,-76],[18,-66],[14,-48],[16,-26],[18,-8],[22,0],[12,0],[8,-10],[4,-24],[-6,-28],[-14,-20],[-10,-8],[-4,-2],[-10,0]]);
  var body=blob(C,3);
  s.push(Q([[16,-96],[12,-108],[20,-100]]));eye(s,Q([[20,-92]])[0][0],Q([[20,-92]])[0][1],1.2);s.push(Q([[30,-112],[28,-106]]));
  var tail=blob(Q([[-34,-6],[-50,-2],[-62,6],[-54,8],[-36,2]]),4);LY(s,sol,tail,1.6,d*20);
  LY(s,sol,body,0);clipIn(s,[Q(rows(-40,10,-56,-30,2.2))],body);clipIn(s,[Q(zz(8,24,-96,-70,2))],body);H(s,Q([[-30,-14],[-10,-24],[-6,-4],[-26,-2]]),2,40);
  var rk=crag(s,sol,R,blob([[cx-70,gy+30],[cx-60,gy-2],[cx-20,gy-6],[cx+30,gy-4],[cx+70,gy+2],[cx+80,gy+30]],5),2.8);
  for(var m=0;m<2;m++){var mx=m?RR(R,30,90):RR(R,210,270),mw=RR(R,30,44),mh=RR(R,30,50),my=gy+4;var P=[[mx-mw-12,my],[mx-mw,my-mh],[mx+mw,my-mh],[mx+mw+12,my]];bg.push(poly(P));H(bg,[[mx+mw*0.3,my-mh],[mx+mw,my-mh],[mx+mw+12,my],[mx+mw*0.4,my]],2.2,90);bg.push([[mx-mw+4,my-mh+8],[mx+mw-4,my-mh+8]]);}
  var sx=pick(R,[RR(R,20,60),RR(R,240,280)]);bg.push([[sx,gy+10],[sx,gy-40]].concat(arc(sx,gy-40,4,4,PI,TAU)).concat([[sx+4,gy-40],[sx+4,gy+10]]));bg.push([[sx,gy-20],[sx-10,gy-20],[sx-10,gy-30]]);
  var mo=EP(cx+d*90,40,12,12);
  return plain2(s,R,bg,sol,gy+6,RR(R,6,12),false);});

S('Sea anemone',['Tentacles in the Swell','Soft Flower of the Reef','Stinging Garden','Open at High Tide','A Fish Calls It Home'],function(R){
  var s=[],sol=[],cx=RR(R,140,160),by=RR(R,150,158),r=RR(R,34,40),d=sgn(R);
  var fx=cx+d*RR(R,20,30),fy=by-r-RR(R,30,40);var fb=fishS(s,sol,fx,fy,RR(R,26,30),RR(R,-0.2,0.2),d,0);var bnd=[];for(var k=0;k<3;k++){var bx=fx+d*(-8+k*8);bnd.push([[bx,fy-6],[bx+d*1,fy+6]]);}clipIn(s,bnd,fb);
  var mouth=EP(cx,by-r*0.9,r*0.4,r*0.14);var tn=[];for(var i=0;i<RI(R,26,32);i++){var a=PI+0.1+i*(PI-0.2)/30+RR(R,-0.05,0.05),bx2=cx+Math.cos(a)*r*0.9,by2=by-r*0.9+Math.sin(a)*r*0.25,L=RR(R,40,58),fa=-PI/2+Math.cos(a)*1.25+RR(R,-0.15,0.15),ex=bx2+Math.cos(fa)*L,ey=by2+Math.sin(fa)*L;
    var mx=(bx2+ex)/2,my=(by2+ey)/2,nx=-(ey-by2)/L,ny=(ex-bx2)/L,w=RR(R,-8,8);var t=tube(curve([[bx2,by2],[mx+nx*w,my+ny*w],[ex,ey]],8),function(u){return 2.2*(1-u)+0.5;});tn.push(t.P);}
  tn.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,mouth,1,0);
  var col=[[cx-r*0.95,by-r*0.9],[cx-r*0.85,by]].concat(arc(cx,by,r*0.8,r*0.2,PI,0)).concat([[cx+r*0.8,by],[cx+r*0.9,by-r*0.9]]);LY(s,sol,col,0);clipIn(s,[boardsC(cx,r*0.85,by-r*0.9,by+6,14)],col);
  var rock=crag(s,sol,R,blob([[cx-110,196],[cx-100,by+4],[cx-50,by-6],[cx+40,by-4],[cx+100,by+6],[cx+120,196]],5),2.8);
  for(var w=0;w<RI(R,3,4);w++){var wx=pick(R,[RR(R,10,cx-90),RR(R,cx+90,290)]),pts=[];for(var t2=0;t2<=8;t2++)pts.push([wx+5*Math.sin(t2*0.9+w),by+10-RR(R,70,110)*t2/8]);s.push(curve(pts,5));}
  underwater(s,R,sol,RR(R,176,184));return s;});

S('Salmon leaping a falls',['Upstream, Always','Over the Ledge','Silver in the Spray','Homeward Jump','Run of the River'],function(R){
  var s=[],sol=[],d=sgn(R),ly=RR(R,104,112),cx=RR(R,140,160);
  [[cx+d*10,ly-RR(R,26,34),RR(R,46,52),-d*0.5],[cx-d*58,ly-RR(R,8,14),RR(R,36,42),-d*0.8]].forEach(function(f){var b=fishS(s,sol,f[0],f[1],f[2],f[3],d,1);});
  var spray=[];for(var i=0;i<RI(R,8,12);i++){var sx=RR(R,30,270);spray.push(quad([sx,ly],[sx+RR(R,-6,6),ly-RR(R,8,16)],[sx+RR(R,-10,10),ly-RR(R,2,6)]));}A(s,spray);
  var lip=[[4,ly]];for(var x=4;x<=296;x+=6)lip.push([x,ly+RR(R,-1.5,1.5)]);s.push(lip);
  var fall=RP(4,ly,296,ly+46);var fl=[];for(var x2=6;x2<296;x2+=RR(R,4,6))fl.push(curve([[x2,ly],[x2+1,ly+16],[x2-1,ly+30],[x2+RR(R,-2,2),ly+46]],4));clipIn(s,[serp(fl)],fall);
  var foam=[],dd=1;for(var y=ly+46;y<ly+60;y+=3.6){var b=bumps(4,296,y,2.4,8);if(dd<0)b.reverse();A(foam,b);dd=-dd;}s.push(foam);
  [-1,1].forEach(function(k){var rx=k<0?4:296,P=blob([[rx,ly-40],[rx+k*-40,ly-30],[rx+k*-56,ly+4],[rx+k*-50,ly+60],[rx,ly+70]],5);crag(s,sol,R,P,2.4);});
  var pool=waterS(R,4,296,ly+64,195,RR(R,5,6),1.2);behind(s,[pool],sol);
  var bg=[];var up=waterS(R,4,296,ly-28,ly-4,4,0.8);bg.push([[4,ly-30],[296,ly-30]]);bg.push(up);for(var t=0;t<RI(R,4,6);t++)pineT(bg,RR(R,10,290),ly-30,RR(R,0.9,1.3),2.2);
  return fin2(s,R,bg,sol,ly-31);});

S('Sailfish',['Fastest in the Blue','Sail Up, Bill Forward','Herding the Bait Ball','Open Ocean Sprinter','Flash of Cobalt'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,135,160),cy=RR(R,108,118),L=RR(R,150,166);
  var X=function(v){return cx+d*v;};
  var bill=[[X(L*0.42),cy-4],[X(L*0.42+46),cy-1],[X(L*0.42),cy+1]];LY(s,sol,bill,0);
  var e=[X(L*0.36),cy-5];eye(s,e[0],e[1],2.2);s.push([[X(L*0.3),cy-10],[X(L*0.27),cy+2],[X(L*0.3),cy+10]]);
  var pf=[[X(L*0.24),cy+6],[X(L*0.12),cy+24],[X(L*0.16),cy+8]];LY(s,sol,pf,1.2,0);
  var body=lens([X(-L*0.5),cy],[X(L*0.44),cy-2],15);var tail=[[X(-L*0.46),cy],[X(-L*0.62),cy-24],[X(-L*0.56),cy],[X(-L*0.62),cy+24]];
  var bars=[];for(var b=0;b<9;b++){var bx=X(-L*0.3+b*L*0.07);bars.push([[bx,cy-15],[bx,cy+15]]);}clipIn(s,[serp(bars)],body);clipIn(s,[rows(cx-L,cx+L,cy-14,cy-6,1.8)],body);
  LY(s,sol,body,0);LY(s,sol,tail,1.6,0);
  var sail=[[X(L*0.28),cy-12],[X(L*0.2),cy-62],[X(L*0.04),cy-74],[X(-L*0.12),cy-66],[X(-L*0.3),cy-30],[X(-L*0.36),cy-12]];var sb=blob(sail,4);var sp=[];for(var k=0;k<11;k++){var t=k/10,b0=[X(L*0.26-t*L*0.6),cy-13],tp=[X(L*0.24-t*L*0.62),cy-60+Math.abs(t-0.4)*60];sp.push([b0,tp]);}clipIn(s,[serp(sp)],sb);clipIn(s,[spots_s(sb,R)],sb);LY(s,sol,sb,0);
  var bait=[];var bx2=X(L*0.5+RR(R,50,70)),by2=cy+RR(R,-10,20);for(var i=0;i<RI(R,22,28);i++){var a=R()*TAU,r=Math.sqrt(R())*30,fx=bx2+Math.cos(a)*r,fy=by2+Math.sin(a)*r*0.7;if(fx<10||fx>290)continue;var f=lens([fx-5,fy],[fx+5,fy],1.8);LY(s,sol,f,0);s.push([[fx-5,fy],[fx-8,fy-2],[fx-8,fy+2],[fx-5,fy]]);}
  underwater(s,R,sol,RR(R,180,188));return s;});
function spots_s(P,R){var p=[];for(var i=0;i<14;i++){var x=0,y=0;}return p.length?p:[[[0,0],[0,0]]];}

S('Sperm whale',['Deep Diver','The Great Square Head','Into the Dark Water','Sounding','Old Bull of the Atoll'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,140,160),cy=RR(R,104,114),L=RR(R,236,250);
  var X=function(v){return cx+d*v;};
  var P=[[X(L*0.5),cy-26],[X(L*0.5),cy+8],[X(L*0.44),cy+20],[X(L*0.1),cy+26],[X(-L*0.2),cy+18],[X(-L*0.4),cy+6],[X(-L*0.48),cy+2],[X(-L*0.48),cy-2],[X(-L*0.36),cy-8],[X(-L*0.14),cy-18],[X(L*0.04),cy-28],[X(L*0.3),cy-32],[X(L*0.46),cy-31]];var body=blob(P,4);
  var jaw=[[X(L*0.38),cy+16],[X(L*0.08),cy+22]];var e=[X(L*0.2),cy+8];eye(s,e[0],e[1],1.8);s.push(jaw);for(var t=0;t<6;t++){var tx=X(L*0.34-t*L*0.04);s.push([[tx,cy+17-t*0.6],[tx,cy+14-t*0.6]]);}
  var fl=[[X(L*0.12),cy+20],[X(L*0.04),cy+36],[X(L*0.0),cy+34],[X(L*0.04),cy+20]];LY(s,sol,fl,1.2,0);
  var fk=[[X(-L*0.46),cy],[X(-L*0.52),cy-22],[X(-L*0.56),cy-26],[X(-L*0.5),cy],[X(-L*0.56),cy+26],[X(-L*0.52),cy+22]];fk=[[X(-L*0.44),cy],[X(-L*0.5),cy-24],[X(-L*0.57),cy-28],[X(-L*0.52),cy-4],[X(-L*0.57),cy+22],[X(-L*0.5),cy+20]];LY(s,sol,fk,1.4,0);
  var wr=[];for(var i=0;i<RI(R,14,18);i++){var wx=X(RR(R,-L*0.36,L*0.0)),wy=cy+RR(R,-12,14);wr.push(wave(Math.min(wx,wx+d*20),Math.max(wx,wx+d*20),wy,0.8,8,R()*6));}
  clipIn(s,wr,body);clipIn(s,[rows(cx-L,cx+L,cy-34,cy-8,2.2)],body);LY(s,sol,body,0);
  var dk=[];for(var k=0;k<3;k++){var hx=X(-L*0.16-k*L*0.06);dk.push([[hx-4,cy-17+k*2],[hx,cy-21+k*2],[hx+4,cy-17+k*2]]);}A(s,dk);
  var rays=[];for(var r2=0;r2<RI(R,5,7);r2++){var rx=RR(R,20,280);rays.push([[rx,10],[rx+RR(R,-30,30)+40,120]]);}
  var bub=[];var bx=X(L*0.46),by=cy-30;for(var b=0;b<5;b++){var E=EP(bx+d*b*2,by-b*7-4,1.8+b*0.4,1.8+b*0.4);bub.push(poly(E));}A(s,bub);
  behind(s,rays,sol);s.push([[4,8],[296,8]]);var up=waterS(R,4,296,12,186,RR(R,7,8),1);behind(s,[up],sol);return s;});

S('Tuatara on a rock',['Living Fossil','Third Eye, Slow Heart','Island Elder','Spines Along the Back','Older Than the Dinosaurs'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,140,160),ry=RR(R,128,136);
  var sp=[[cx-d*110,ry+18],[cx-d*80,ry+6],[cx-d*40,ry-6],[cx,ry-10],[cx+d*36,ry-12],[cx+d*60,ry-20],[cx+d*76,ry-20]];var c=curve(sp,8);
  var t=tube(c,function(u){return u<0.5?1.5+u*36:(u<0.86?19.5-(u-0.5)*30:8.7-(u-0.86)*50);});
  var e=c[Math.floor(c.length*0.93)];eye(s,e[0],e[1]-2,1.8);s.push([[e[0]+d*8,e[1]+2],[e[0]-d*6,e[1]+3]]);
  var legs=[[0.5,1],[0.75,-1]];legs.forEach(function(q){var p=c[Math.floor(q[0]*(c.length-1))];var L=[[p[0],p[1]+10],[p[0]+d*12,p[1]+22],[p[0]+d*6,p[1]+30]];var lg=tube(L,function(){return 4;});LY(s,sol,lg.P,0);for(var f=0;f<3;f++)s.push([[p[0]+d*6,p[1]+30],[p[0]+d*(2+f*5),p[1]+35]]);});
  var crest=spikes((d>0?t.R.slice().reverse():t.L).slice(Math.floor(t.L.length*0.2),Math.floor(t.L.length*0.9)),2,6,d>0?-1:1);
  s.push(crest);LY(s,sol,t.P,0);var sc=[];for(var i=0;i<c.length;i+=3){var a=t.L[i],b=t.R[t.R.length-1-i];sc.push([a,b]);}clipIn(s,[serp(sc)],t.P);spots(s,t.P,R,RI(R,8,12),1.6,0);
  var rk=crag(s,sol,R,blob([[cx-140,196],[cx-130,ry+12],[cx-60,ry+16],[cx+20,ry+8],[cx+90,ry+14],[cx+140,ry+30],[cx+150,196]],5),2.8);
  for(var k=0;k<RI(R,2,3);k++){var fx=pick(R,[RR(R,8,60),RR(R,240,292)]);bg.push(fern([fx,ry+20],[fx+RR(R,-10,10),ry-10],[fx+sgn(R)*RR(R,20,40),ry-RR(R,30,50)],50));}
  bg.push([[4,ry+20],[296,ry+20]]);return seaSky(s,R,bg,sol,RR(R,96,104));});

S('Chrysalis on a twig',['Waiting to Unfold','Jade Lantern','Gold Dots, Green Case','Fresh Wings Drying','Two Weeks Inside'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),ty=RR(R,40,50),cx=RR(R,130,150);
  var tw=curve([[4,ty+RR(R,0,10)],[100,ty],[200,ty+RR(R,-4,8)],[296,ty-RR(R,4,10)]].map(function(p){return [d>0?p[0]:300-p[0],p[1]];}),10);
  var y1=interpY(tw,cx),cy=y1+44;var ch=blob([[cx,y1+6],[cx+12,y1+18],[cx+14,y1+40],[cx+8,y1+60],[cx,y1+66],[cx-8,y1+60],[cx-14,y1+40],[cx-12,y1+18]],5);
  s.push([[cx,y1],[cx,y1+6]]);var band=[];for(var i=0;i<7;i++){var bx=cx-11+i*3.6;band.push(EP(bx,y1+24,1.2,1.2).concat([[bx+1.2,y1+24]]));}A(s,band);s.push(arc(cx,y1+26,13,3,0,PI));for(var j=0;j<4;j++){var gx=cx-8+j*5.4;s.push(EP(gx,y1+50,1,1).concat([[gx+1,y1+50]]));}
  LY(s,sol,ch,0);sideShade(s,ch,0.3,1.4,80,d<0);
  var bx2=cx+d*RR(R,76,92),by2=interpY(tw,bx2);var emp=blob([[bx2,by2+6],[bx2+10,by2+20],[bx2+9,by2+44],[bx2+3,by2+52],[bx2-3,by2+52],[bx2-9,by2+44],[bx2-10,by2+20]],5);s.push([[bx2,by2],[bx2,by2+6]]);
  var ft=[bx2,by2+30];var wings=[[[0,0],[-34,-12],[-44,4],[-36,26],[-12,30],[0,8]],[[0,0],[34,-12],[44,4],[36,26],[12,30],[0,8]],[[0,10],[-24,34],[-26,52],[-12,58],[0,30]],[[0,10],[24,34],[26,52],[12,58],[0,30]]];
  wings.forEach(function(w,k){var P=blob(w.map(function(p){return [ft[0]+p[0]*0.9,ft[1]+p[1]*0.9];}),4);LY(s,sol,P,0);var vn=[];for(var v=1;v<w.length-1;v++)vn.push([[ft[0],ft[1]+(k>1?9:0)],[ft[0]+w[v][0]*0.75,ft[1]+w[v][1]*0.75]]);clipIn(s,vn,P);
    var rim=P.map(function(p){return [ft[0]+(p[0]-ft[0])*0.82,ft[1]+(p[1]-ft[1])*0.82];});clipIn(s,[serp(hatch(P,1.6,30))],P,[rim]);});
  var bd=lens([ft[0],ft[1]-8],[ft[0],ft[1]+46],3);LY(s,sol,bd,1,90);s.push([[ft[0],ft[1]-8],[ft[0]-6,ft[1]-18]]);s.push([[ft[0],ft[1]-8],[ft[0]+6,ft[1]-18]]);s.push([[ft[0],ft[1]-4],[bx2,by2+40]]);
  LY(s,sol,emp,0);s.push([[bx2-6,by2+10],[bx2-2,by2+30],[bx2+3,by2+14]]);
  for(var l=0;l<RI(R,3,5);l++){var p=tw[RI(R,4,tw.length-4)],e=[p[0]+RR(R,18,34)*sgn(R),p[1]+RR(R,-14,10)];leafL(s,sol,p,e,RR(R,6,8),1.6);}
  var tb=tube(tw,function(u){return 3.4-1.4*u;});LY(s,sol,tb.P,1.4,70);
  var gy=RR(R,170,178);bg.push([[4,gy],[296,gy]]);bg.push(tufts(4,296,gy,8,R));for(var f=0;f<RI(R,4,6);f++){var fx=RR(R,10,290),fh=RR(R,30,60);bg.push([[fx,gy],[fx,gy-fh]]);var fc=scallop(fx,gy-fh-5,7,6,8,0.25);bg.push(fc);H(bg,fc.slice(0,-1),1.6,0);}
  return plain2(s,R,bg,sol,gy,RR(R,14,22),true);});

S('Hercules beetle',['Horns Like Calipers','Strongest for Its Size','Jungle Heavyweight','Olive Shell, Black Horn','Night Wanderer'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),cx=RR(R,135,160),ly=RR(R,138,146);
  var X=function(v){return cx+d*v;};
  var hU=tube(curve([[X(10),ly-58],[X(48),ly-76],[X(86),ly-72],[X(104),ly-56]],8),function(u){return 5-3.6*u;});var teeth=spikes(hU.R.slice(4,hU.R.length-6),4,3,d>0?-1:1);
  var hL=tube(curve([[X(26),ly-36],[X(54),ly-44],[X(80),ly-50]],8),function(u){return 3.4-2.4*u;});
  LY(s,sol,hU.P,1.2,0);s.push(teeth);LY(s,sol,hL.P,1,0);
  var hd=blob([[X(14),ly-44],[X(28),ly-46],[X(34),ly-36],[X(26),ly-28],[X(14),ly-30]],4);LY(s,sol,hd,1.1,0);
  var pr=blob([[X(-8),ly-60],[X(14),ly-62],[X(22),ly-50],[X(18),ly-34],[X(-6),ly-32]],5);LY(s,sol,pr,0);clipIn(s,[rows(cx-40,cx+40,ly-60,ly-34,1.6)],pr);
  var el=blob([[X(-8),ly-58],[X(-60),ly-56],[X(-82),ly-44],[X(-80),ly-28],[X(-50),ly-22],[X(-8),ly-28]],5);var sp2=[];for(var i=0;i<RI(R,10,16);i++){var px=X(RR(R,-70,-14)),py=ly+RR(R,-50,-30);if(pip([px,py],el))sp2.push(EP(px,py,RR(R,1.4,2.6),RR(R,1,1.8)).concat([[px+1.4,py]]));}
  clipIn(s,sp2,el);s.push([[X(-8),ly-42],[X(-80),ly-40]]);var hl=[[X(-20),ly-52],[X(-60),ly-50],[X(-60),ly-46],[X(-20),ly-48]];LY(s,sol,el,0);
  var legs=[];[[0,8],[-24,-6],[-48,-20]].forEach(function(q,i){var hx=X(q[0]-4),hy=ly-30;var fx=X(q[0]+q[1]+(i?-10:20)),fy=ly-2;var kn=[X(q[0]+q[1]*0.4+(i?-12:14)),ly-16];var L1=tube([[hx,hy],kn,[fx,fy]],function(){return 1.8;});LY(s,sol,L1.P,0);s.push([[fx,fy],[fx+d*4,fy+2]]);s.push(spikes([[hx,hy],kn,[fx,fy]],1,2,1));});
  var lg=logH(s,sol,cx-150,ly+16,RR(R,16,18),300,6);
  forestBG(s,R,bg,sol,RR(R,180,186));return s;});

S('Bee-eaters on a branch',['Rainbow on a Twig','Catch of the Morning','Three in a Row','Long Tails, Bright Throats','Hunting from the Perch'],function(R){
  var s=[],sol=[],bg=[],d=sgn(R),y0=RR(R,98,108);
  var br=curve([[4,y0+RR(R,14,24)],[100,y0+RR(R,0,6)],[200,y0-RR(R,0,8)],[296,y0-RR(R,10,20)]].map(function(p){return [d>0?p[0]:300-p[0],p[1]];}),10);
  var n=3;for(var i=0;i<n;i++){var p=br[Math.floor((0.25+i*0.25)*(br.length-1))],dir=i===1?-d:d;var B=birdP(s,sol,p[0],p[1]-1,RR(R,1.9,2.1),dir,{beak:12,curve:1,tail:'streamer',mask:1});
    if(i===0){var tip=M([[34,-25]],p[0],p[1]-1,2,dir)[0];var bee=EP(tip[0]+dir*4,tip[1],4,2.6);LY(s,sol,bee,0);clipIn(s,[zz(tip[0],tip[0]+dir*8,tip[1]-3,tip[1]+3,1.8)],bee);s.push([[tip[0]+dir*4,tip[1]-2],[tip[0]+dir*2,tip[1]-7],[tip[0]+dir*7,tip[1]-4]]);}}
  var tw=[];for(var k=0;k<RI(R,3,5);k++){var q=br[RI(R,4,br.length-4)],a=RR(R,0.6,2.4),L=RR(R,24,40),e=[q[0]+Math.cos(a)*L,q[1]+Math.sin(a)*L];tw.push([q,e]);}A(s,tw);
  var bt=tube(br,function(u){return 4-2*u;});LY(s,sol,bt.P,1.6,60);
  var gy=RR(R,166,176);bg.push([[4,gy],[296,gy]]);bg.push(tufts(4,296,gy,6,R));var ax=pick(R,[RR(R,30,70),RR(R,230,270)]);acacia(bg,ax,gy-2,RR(R,12,15));var bk=[];for(var y=gy+6;y<196;y+=6)bk.push([[4,y],[296,y]]);bg.push(serp(bk));hills(bg,R,gy-2,RR(R,12,20),4.5);
  return fin2(s,R,bg,sol,gy-3);});

S('Sea slug on a rock',['Frills and Feelers','Slow Jewel of the Shallows','Rock Pool Dancer','Painted Wanderer','Tide-Line Drifter'],function(R){
  var s=[],sol=[],d=sgn(R),cx=RR(R,140,160),by=RR(R,128,136),L=RR(R,140,156);
  var sp=[[cx-d*L*0.5,by],[cx-d*L*0.2,by-6],[cx+d*L*0.15,by-8],[cx+d*L*0.45,by-2]];var c=curve(sp,8);var t=tube(c,function(u){return 6+12*Math.sin(Math.PI*Math.min(1,u*1.1));});
  var top=t.R.slice().reverse();if(d<0)top=t.L.slice();var cer=[];for(var i=4;i<top.length-6;i+=1){var p=top[i],h=RR(R,14,24);var cr=lens(p,[p[0]+RR(R,-6,6),p[1]-h],2.2);cer.push(cr);}
  cer.forEach(function(P,i){LY(s,sol,P,i%3===0?0.9:0,0);});
  var hd=c[c.length-1];[[-4,-14],[4,-16]].forEach(function(o){var rh=tube([[hd[0]-d*6,hd[1]-6],[hd[0]-d*6+o[0],hd[1]+o[1]]],function(u){return 1.8-u;});LY(s,sol,rh.P,0);s.push(spiral(hd[0]-d*6+o[0],hd[1]+o[1]+4,0.5,1.6,2,0));});
  s.push([[hd[0],hd[1]+4],[hd[0]+d*10,hd[1]+10]]);
  LY(s,sol,t.P,0);var stp=[];for(var j=0;j<c.length;j+=4){stp.push([t.L[j],t.R[t.R.length-1-j]]);}clipIn(s,[serp(stp)],t.P);spots(s,t.P,R,RI(R,6,9),1.8,0);
  var rk=crag(s,sol,R,blob([[cx-140,196],[cx-130,by+12],[cx-60,by+10],[cx+40,by+12],[cx+120,by+8],[cx+150,196]],5),2.8);
  for(var w=0;w<RI(R,3,5);w++){var wx=pick(R,[RR(R,10,cx-L*0.55),RR(R,cx+L*0.55,290)]),wy=by+12;if(wx<8||wx>292)continue;var pts=[];for(var k=0;k<=7;k++)pts.push([wx+6*Math.sin(k*1.1+w),wy-RR(R,60,90)*k/7]);var cc=curve(pts,5);s.push(cc);for(var q=6;q<cc.length-2;q+=8)s.push(quad(cc[q],[cc[q][0]+8,cc[q][1]-6],[cc[q][0]+12,cc[q][1]-2]));}
  underwater(s,R,sol,RR(R,180,186));return s;});

// ---- batch 22 Daily Super Sketch: a close-up that fills the screen (type 2) ----
MASTER={name:'Geode split open',titles:['Cathedral in a Stone','Agate Rings, Amethyst Heart','The Hollow Inside','Split on the Workbench','A Million Years of Rain'],build:function(R){
  var s=[],sol=[],cx=150+RR(R,-6,6),cy=100+RR(R,-3,3),rx=RR(R,134,138),ry=RR(R,88,91),ph=[R()*TAU,R()*TAU,R()*TAU],am=[RR(R,0.04,0.07),RR(R,0.03,0.05),RR(R,0.02,0.03)];
  function sh(th){return 1+am[0]*Math.sin(3*th+ph[0])+am[1]*Math.sin(5*th+ph[1])+am[2]*Math.sin(7*th+ph[2]);}
  // squash toward a slightly lower-left centre for inner rings so the bands are thicker on one side
  var ox=RR(R,-10,10),oy=RR(R,4,9);
  function pt(th,k,j){var r=sh(th)*k*(1+(j||0)*Math.sin(9*th+k*20)*0.02),c=[cx+ox*(1-k),cy+oy*(1-k)];return [c[0]+rx*r*Math.cos(th),c[1]+ry*r*Math.sin(th)];}
  function ring(k,j){var p=[];for(var i=0;i<=120;i++)p.push(pt(i/120*TAU,k,j));return p;}
  function spir(k0,k1,turns,j){var p=[],n=Math.ceil(turns*120);for(var i=0;i<=n;i++){var t=i/n;p.push(pt(t*turns*TAU,k0+(k1-k0)*t,j));}return p;}
  var kc=RR(R,0.5,0.55),cav=ring(kc,2).slice(0,-1);
  // --- the crystal-lined hollow: back crystals small and shaded, front crystals long, drawn front to back ---
  var cr=[],n=RI(R,30,34);
  for(var i=0;i<n;i++){var th=i/n*TAU+RR(R,-0.05,0.05),b=pt(th,kc*0.99,2),c=[cx+ox*(1-kc),cy+oy*(1-kc)];var dx=c[0]-b[0],dy=c[1]-b[1],L0=Math.hypot(dx,dy);
    var a=Math.atan2(dy,dx)+RR(R,-0.35,0.35),L=L0*RR(R,0.32,0.6),w=RR(R,4.5,7.5);cr.push({b:b,a:a,L:L,w:w,z:L});}
  cr.sort(function(p,q){return q.z-p.z;});
  cr.forEach(function(k,idx){var ca=Math.cos(k.a),sa=Math.sin(k.a),nx=-sa,ny=ca,b=k.b;
    var BL=[b[0]+nx*k.w,b[1]+ny*k.w],BR=[b[0]-nx*k.w,b[1]-ny*k.w],SL=[BL[0]+ca*k.L*0.7,BL[1]+sa*k.L*0.7],SR=[BR[0]+ca*k.L*0.7,BR[1]+sa*k.L*0.7],T=[b[0]+ca*k.L,b[1]+sa*k.L];
    var P=[BL,SL,T,SR,BR];var M0=[b[0]+ca*k.L*0.7,b[1]+sa*k.L*0.7];
    behind(s,[[b,M0,T],[SL,M0,SR]],sol.slice());if(idx%2===0)behind(s,hatch([BL,SL,T,M0,b],1.5,k.a*180/PI+90),sol.slice());LY(s,sol,P,0);});
  // deep back of the hollow: small points and a dark centre
  var core=ring(kc*0.42,3).slice(0,-1),back=[];for(var j=0;j<RI(R,12,16);j++){var t2=R()*TAU,rr=RR(R,0.15,0.4)*kc,bp=pt(t2,rr,0),hh=RR(R,4,8),aa=RR(R,-PI,0);back.push([[bp[0]-3,bp[1]],[bp[0]+Math.cos(aa)*hh,bp[1]+Math.sin(aa)*hh],[bp[0]+3,bp[1]]]);}
  behind(s,back,sol);behind(s,[serp(hatch(core,1.3,20))],sol);
  behind(s,[cav.concat([cav[0]])],sol);sol.push(cav);
  // --- agate bands from the hollow out to the rind: single rings, tight spiral bands, and a wavy band ---
  var k=kc+0.02,bands=[];
  while(k<0.84){var r0=R();if(r0<0.3){var k1=k+RR(R,0.025,0.04);bands.push(spir(k,k1,RI(R,3,4),1));k=k1+RR(R,0.012,0.02);}
    else if(r0<0.45){var wv=[];for(var q=0;q<=180;q++){var th3=q/180*TAU,p0=pt(th3,k,1),c3=[cx+ox*(1-k),cy+oy*(1-k)],f=1+0.02*Math.sin(th3*24);wv.push([c3[0]+(p0[0]-c3[0])*f,c3[1]+(p0[1]-c3[1])*f]);}bands.push(wv);k+=RR(R,0.025,0.035);}
    else{bands.push(ring(k,1));k+=RR(R,0.018,0.03);}}
  A(s,bands);
  // quartz rim just inside the rind: a sparkle band of short radial ticks in one stroke
  var tk=[],kq=0.885;for(var q2=0;q2<=150;q2++){var th4=q2/150*TAU,a1=pt(th4,kq,0),a2=pt(th4+0.01,kq+0.03,0);tk.push(a1,a2,a1);}s.push(tk);
  // the rough rind: a tight spiral band (one stroke), outer edge with a few chips
  s.push(spir(0.92,1,RI(R,4,5),0));var out=ring(1,0);for(var c4=0;c4<RI(R,5,8);c4++){var i4=RI(R,0,119);out[i4]=lerp(out[i4],[cx,cy],RR(R,0.01,0.03));}s.push(out);
  var outer=ring(1.0,0).slice(0,-1);sol.push(outer);
  // --- the bench it lies on, only in the corners: wood grain rows ---
  var gr=[],dd=1;for(var y=6;y<196;y+=RR(R,5.2,6)){var w2=wave(4,296,y,0.8,RR(R,40,80),R()*6);if(dd<0)w2.reverse();gr.push(w2);dd=-dd;}
  behind(s,[serp(gr)],sol);return s;}};

NOTES22="Batch 22 (Dec 2). Review of Nov 30-Dec 1 plays: strongest were baker's kitchen at dawn (the Super Sketch held its 20 minutes well), backgammon board, bowling alley, geraniums in window boxes, crowded bookshelf, barrel organ, snowy owl, flower shop front, cenote. Weak: dalmatian and wildebeest (side-view quadrupeds still read as boxes on legs), weevil on an acorn muddled, rose in a bud vase and alarm clock too sparse, studio microphone lost in its zigzag wall. Lessons kept: one line, extras touching; behind()/clipIn(); LY front to back; merge tiny strokes; spots on light rows; front-facing or sitting animals beat side views; give small objects a setting; vary still-life walls. New: tube() reverses its R array in place, so pair t.L[i] with t.R[len-1-i] for cross-lines; keep perched birds around scale 1 when several share a wire. Daily Super Sketch: Geode split open, a close-up that fills the screen (type 2); previous two were Monastery cloister from above (type 3) and Baker's kitchen at dawn (type 1).";


return {number:22,startedOn:"2026-12-02",notes:NOTES22,master:MASTER||undefined,subjects:SUBJ};
})();
