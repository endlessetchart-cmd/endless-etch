// Endless Etch — batch 54. 48 subjects for 2027-01-03 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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


// ---- batch 41 ----
SUBJ.length=0;MASTER=null;var NOTES41="";
// ---- batch 41 helpers ----
// budgerigar perched with feet on (x,b), facing f, size sz
function budgie41(s,sol,R,x,b,sz,f){var hc=[x+f*sz*0.35,b-sz*3.0],r=sz*0.8;
  var bk=[[hc[0]+f*r*0.75,hc[1]-r*0.15],[hc[0]+f*(r+sz*0.45),hc[1]+r*0.3],[hc[0]+f*r*0.7,hc[1]+r*0.55]];LY(s,sol,bk,0);
  LY(s,sol,EP(hc[0]+f*r*0.75,hc[1]-r*0.3,r*0.22,r*0.16),0);eye(s,hc[0]+f*r*0.3,hc[1]-r*0.1,r*0.2);
  var head=EP(hc[0],hc[1],r,r*0.95);clipIn(s,[scallopRows(hc[0]-r,hc[0]+r,hc[1]-r*0.2,hc[1]+r,sz*0.45,sz*0.3)],RP(hc[0]-r,hc[1]+r*0.05,hc[0]-f*r*0.1,hc[1]+r),sol.slice());LY(s,sol,head,0);
  var wing=blob([[x+f*sz*0.3,b-sz*2.3],[x-f*sz*0.6,b-sz*2.0],[x-f*sz*1.0,b-sz*0.6],[x-f*sz*0.2,b-sz*0.4],[x+f*sz*0.4,b-sz*1.4]],5);
  clipIn(s,[scallopRows(x-sz*1.4,x+sz*0.8,b-sz*2.4,b-sz*0.3,sz*0.5,sz*0.36)],wing,sol.slice());LY(s,sol,wing,0);
  var body=blob([[x+f*sz*0.9,b-sz*2.4],[x+f*sz*1.0,b-sz*1.2],[x+f*sz*0.4,b-sz*0.1],[x-f*sz*0.6,b-sz*0.2],[x-f*sz*0.8,b-sz*1.6],[x,b-sz*2.6]],5);
  LY(s,sol,body,sz*0.36,f*-30);LY(s,sol,tube(curve([[x-f*sz*0.4,b-sz*0.4],[x-f*sz*0.9,b+sz*1.4],[x-f*sz*1.5,b+sz*3.2]],5),function(u){return sz*0.32*(1-u*0.5);}).P,sz*0.3,f*60);
  s.push([[x+f*sz*0.1,b-sz*0.2],[x,b],[x+f*sz*0.4,b+sz*0.3]]);s.push([[x+f*sz*0.4,b-sz*0.2],[x+f*sz*0.4,b],[x+f*sz*0.7,b+sz*0.3]]);return body;}
// small songbird with long tail held at angle ta (radians from horizontal behind), streaked breast
function sbird41(s,sol,R,x,b,sz,f,ta,streak){var hc=[x+f*sz*0.9,b-sz*2.2];bHead(s,sol,hc,sz*0.55,f>0?0.1:PI-0.1,sz*0.7,sz*0.14);
  var body=blob([[x+f*sz*1.3,b-sz*1.6],[x+f*sz*0.9,b-sz*0.5],[x,b-sz*0.2],[x-f*sz*1.2,b-sz*0.9],[x-f*sz*0.8,b-sz*1.8],[x+f*sz*0.4,b-sz*2.1]],5);
  var wing=blob([[x+f*sz*0.6,b-sz*1.7],[x-f*sz*0.6,b-sz*1.8],[x-f*sz*1.5,b-sz*1.0],[x-f*sz*0.3,b-sz*0.8]],4);
  wingV(s,sol,wing,[x+f*sz*0.6,b-sz*1.4],7);
  if(streak){var st=[],d=1;for(var i=0;i<6;i++){var px=x+f*sz*(0.9-i*0.25),py=b-sz*(1.3-((i%3)*0.3));st.push([px,py],[px-f*sz*0.1,py+sz*0.35],[px,py]);}clipIn(s,[st],body,sol.slice());}
  LY(s,sol,body,0);var te=[x-f*sz*1.0-Math.cos(ta)*f*sz*2.6,b-sz*1.1-Math.sin(ta)*sz*2.6];
  LY(s,sol,tube([[x-f*sz*0.9,b-sz*1.1],lerp([x-f*sz*0.9,b-sz*1.1],te,0.5),te],function(u){return sz*0.32;}).P,sz*0.3,0);
  s.push([[x+f*sz*0.1,b-sz*0.3],[x,b],[x+f*sz*0.5,b]]);s.push([[x-f*sz*0.3,b-sz*0.3],[x-f*sz*0.3,b],[x+f*sz*0.1,b]]);return body;}
// streaked tile / honeycomb of round holes for bee hotel: small spiral dots in one block
function dotHole41(s,cx,cy,r){s.push(spiral(cx,cy,0.4,r,Math.max(1.5,r/1.2),0));return s;}



// ---- batch 42 additions ----
// row of small diamonds along a line (clove heads, studs, rivets) in one stroke
function dia42(x0,x1,y,step,sz,R){var p=[[x0,y]];for(var x=x0+step/2;x<x1;x+=step){var j=R?RR(R,-0.6,0.6):0;p.push([x-sz,y+j],[x,y-sz+j],[x+sz,y+j],[x,y+sz+j],[x-sz,y+j]);}p.push([x1,y]);return p;}
// warty fruit outline: blob with small bumps along it
function warty42(P,every,h){var out=[];for(var i=0;i<P.length;i++){var a=P[i];out.push(a);if(i%every===0&&i+1<P.length){var b=P[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;out.push([a[0]+dx/2-dy/l*h,a[1]+dy/2+dx/l*h]);}}return out;}
// rounded-ish cupcake swirl: stacked shrinking arcs as one stroke
function swirl42(cx,b,w,h,n){var p=[],d=1;for(var i=0;i<n;i++){var t=i/n,ww=w*(1-t*0.75),y=b-h*t;var a=arc(cx,y,ww,h/n*0.9,PI,TAU);if(d<0)a.reverse();A(p,a);d=-d;}p.push([cx,b-h-2]);return p;}
// a tabletop plank board seen from the front
function board42(s,sol,x0,x1,y,h){var P=[[x0,y],[x1,y],[x1-3,y+h],[x0+3,y+h]];LY(s,sol,P,0);behind(s,[[[x0+3,y+h*0.45],[x1-3,y+h*0.45]]],sol.slice(0,-1));return P;}
// knife lying on a surface
function knife42(s,sol,x,y,L,f){var bl=[[x,y],[x+f*L*0.6,y-1],[x+f*L*0.62,y+3.5],[x,y+3]];LY(s,sol,bl,0);var hd=RP(Math.min(x,x-f*L*0.38),y-0.5,Math.max(x,x-f*L*0.38),y+3.8);LY(s,sol,hd,1.2,90);return s;}


// ---- batch 43 helpers ----
function heart43(cx,cy,r,sy){var p=[];for(var i=0;i<40;i++){var t=i/40*TAU,x=16*Math.pow(Math.sin(t),3),y=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));p.push([cx+x*r/16,cy+y*r/16*(sy||1)]);}return p;}
function cookie43(s,sol,R,cx,cy,r,heart){var w=heart?heart43(cx,cy,r*0.3,0.5):EP(cx,cy,r*0.3,r*0.15);LY(s,sol,w,0.9,0);
  var top=scallop(cx,cy,r,r*0.48,RI(R,9,12),0.08);top.pop();LY(s,sol,top,0);
  LY(s,sol,arc(cx,cy,r*1.06,r*0.5,0,PI).concat(arc(cx,cy+3.2,r*1.06,r*0.5,PI,0)),1.2,90);return top;}
// crescent opening upward, half-width r, rotated by a, squashed by sy
function cres43(cx,cy,r,a,sy){var P=quad([-r,0],[0,r*1.25],[r,0],10).concat(quad([r,0],[0,r*0.45],[-r,0],10).slice(1));P.pop();
  return P.map(function(p){var x=p[0]*Math.cos(a)-p[1]*Math.sin(a),y=p[0]*Math.sin(a)+p[1]*Math.cos(a);return [cx+x,cy+y*sy];});}
// songbird perched with feet on y=b, facing f; o: {hg head hatch gap, bg breast hatch gap, stripe, ta tail angle}
function song43(s,sol,R,x,b,sz,f,o){o=o||{};var hc=[x+f*sz*0.95,b-sz*2.3],r=sz*0.55,tip=[hc[0]+f*(r+sz*0.5),hc[1]+sz*0.08];
  LY(s,sol,[[hc[0]+f*r*0.6,hc[1]-sz*0.14],tip,[hc[0]+f*r*0.6,hc[1]+sz*0.14]],0);eye(s,hc[0]+f*r*0.3,hc[1]-r*0.15,Math.max(1,r*0.2));
  if(o.stripe)LS(s,sol,arc(hc[0]+f*r*0.25,hc[1]-r*0.1,r*0.75,r*0.5,PI*1.1,PI*1.9));
  var H0=EP(hc[0],hc[1],r,r);LY(s,sol,H0,o.hg||0,f*20);
  var wing=blob([[x+f*sz*0.6,b-sz*1.75],[x-f*sz*0.6,b-sz*1.85],[x-f*sz*1.6,b-sz*1.0],[x-f*sz*0.4,b-sz*0.75],[x+f*sz*0.35,b-sz*1.15]],4);
  LY(s,sol,wing,sz*0.2,f*30);for(var k=0;k<3;k++){var yy=b-sz*(1.0+k*0.2);LS(s,sol,[[x-f*sz*(0.2+k*0.3),yy-sz*0.4],[x-f*sz*(0.9+k*0.25),yy]]);}
  var body=blob([[x+f*sz*1.35,b-sz*1.6],[x+f*sz*0.95,b-sz*0.55],[x,b-sz*0.25],[x-f*sz*1.25,b-sz*0.9],[x-f*sz*0.8,b-sz*1.85],[x+f*sz*0.4,b-sz*2.15]],5);
  if(o.bg){var hb=[];H(hb,RP(x-sz*0.2*f-sz,b-sz*1.9,x+f*sz*1.5,b-sz*0.2),o.bg,f*-25);clipIn(s,hb,body,sol.slice());}
  if(o.spots){var sp=[];for(var i=0;i<7;i++){var px=x+f*sz*(1.05-i*0.17),py=b-sz*(1.45-(i%3)*0.27);sp.push([px,py],[px-f*sz*0.08,py+sz*0.22],[px,py]);}clipIn(s,[sp],body,sol.slice());}
  LY(s,sol,body,0);var ta=o.ta==null?0.5:o.ta,te=[x-f*sz*1.0-Math.cos(ta)*f*sz*2.4,b-sz*1.05+Math.sin(ta)*sz*2.4];
  LY(s,sol,tube([[x-f*sz*0.9,b-sz*1.1],lerp([x-f*sz*0.9,b-sz*1.1],te,0.5),te],function(){return sz*0.32;}).P,sz*0.3,0);
  LS(s,sol,[[x+f*sz*0.15,b-sz*0.35],[x+f*sz*0.25,b],[x+f*sz*0.65,b]]);LS(s,sol,[[x-f*sz*0.25,b-sz*0.35],[x-f*sz*0.25,b],[x+f*sz*0.1,b]]);return body;}
// duck floating with waterline wy; o: {hg head hatch, crest, cheek, back hatch gap, bill long}
function duck43(s,sol,R,x,wy,sz,f,o){o=o||{};var hc=[x+f*sz*1.15,wy-sz*1.75],r=sz*0.5,bl=o.bill||0.55;
  var bill=[[hc[0]+f*r*0.75,hc[1]-sz*0.12],[hc[0]+f*(r+sz*bl),hc[1]+sz*0.12],[hc[0]+f*(r+sz*bl*0.9),hc[1]+sz*0.26],[hc[0]+f*r*0.7,hc[1]+sz*0.22]];LY(s,sol,bill,0);
  eye(s,hc[0]+f*r*0.25,hc[1]-r*0.1,Math.max(1,r*0.17));
  if(o.cheek)LY(s,sol,EP(hc[0]+f*r*0.35,hc[1]+r*0.45,r*0.28,r*0.22),0);
  var hp=o.crest?blob([[hc[0]+f*r,hc[1]],[hc[0]+f*r*0.2,hc[1]-r*1.1],[hc[0]-f*r*1.4,hc[1]-r*0.7],[hc[0]-f*r*0.9,hc[1]+r*0.4],[hc[0]+f*r*0.3,hc[1]+r*0.95]],5):EP(hc[0],hc[1],r,r*0.95);
  LY(s,sol,hp,o.hg||0,f*25);
  var neck=[[hc[0]-f*r*0.6,hc[1]+r*0.6],[x+f*sz*0.35,wy-sz*0.85],[x+f*sz*1.25,wy-sz*0.55],[hc[0]+f*r*0.55,hc[1]+r*0.7]];LY(s,sol,neck,o.ng||0,f*25);
  var body=blob([[x+f*sz*1.35,wy-sz*0.35],[x+f*sz*0.7,wy-sz*0.95],[x-f*sz*0.6,wy-sz*0.95],[x-f*sz*1.7,wy-sz*0.75],[x-f*sz*1.5,wy-sz*0.2],[x-f*sz*0.2,wy+sz*0.12],[x+f*sz*1.0,wy+sz*0.02]],5);
  if(o.back){var bk=[];for(var k=0;k<4;k++){var yy=wy-sz*(0.85-k*0.13);bk.push([[x+f*sz*0.6,yy],[x-f*sz*1.5,yy+sz*0.15]]);}clipIn(s,bk,body,sol.slice());}
  if(o.side){var sd=[];H(sd,RP(x-sz*1.6,wy-sz*0.55,x+sz*1.6,wy+sz*0.2),o.side,f*15);clipIn(s,sd,body,sol.slice());}
  LY(s,sol,body,0);var rf=[],d=1;for(var j=0;j<4;j++){var yy2=wy+3+j*3.2,w=wave(x-sz*1.6+j*3,x+sz*1.4-j*3,yy2,0.7,7,j);if(d<0)w.reverse();A(rf,w);d=-d;}LS(s,sol,rf);return body;}
function jar43(s,sol,x,b,w,h,g){var lid=RP(x-w*0.8,b-h-5,x+w*0.8,b-h+1);LY(s,sol,lid,g||1.2,90);var P=[[x-w,b]].concat(arc(x-w+4,b-h+5,4,5,PI,1.5*PI)).concat(arc(x+w-4,b-h+5,4,5,1.5*PI,TAU)).concat([[x+w,b]]);LY(s,sol,P,0);return P;}


// ---- batch 44 ----
SUBJ.length=0;MASTER=null;var NOTES44="Batch 44 (Dec 24). Review of Dec 22-23 plays: the Advent wreath Super Sketch held its 20 minutes but its zigzag greenery crowded the candles; strongest regulars were quartz cluster, spice stall in a souk, skaters on a frozen canal, agate slice, gritter lorry, ice cream maker, gondola lift, cheese dome. Weak: pond skaters and comb jelly lost in water rows, bearded vulture read as a gull, horned lizard tiny on its rock, metal detector and seed tray muddled, bitter melon hard to read; too many subjects sat small against full-frame background rows. Lessons kept: one line, extras touching; LY front to back; behind()/clipIn(); keep subjects big; no side-on walking quadrupeds; spirals not hatched rings; tiny closed shapes are slow; one zz zigzag beats many hatch lines; a zigzag clipped around small holes (chimneys) shatters into dozens of strokes, so clip to the outline only and draw the holes on top; search history.json by keyword. Daily Super Sketch: Christmas market from above (type 3, view from above, no sky); previous two were Toymaker's workshop (type 1) and Advent wreath on the table (type 2).";
// ---- batch 44 helpers ----
function f44(R){return R()<0.5?-1:1;}
// rotated ellipse (open, for LY)
function rE44(cx,cy,rx,ry,a){return EP(0,0,rx,ry).map(function(p){var c=Math.cos(a),sn=Math.sin(a);return [cx+p[0]*c-p[1]*sn,cy+p[0]*sn+p[1]*c];});}
// candle with flame: bottom b, centre x
function candle44(s,sol,x,b,w,h,g){var fl=[[x,b-h-12],[x+3,b-h-5],[x,b-h-1],[x-3,b-h-5]];LY(s,sol,fl,0);LS(s,sol,[[x,b-h-1],[x,b-h+1]]);var P=RP(x-w,b-h,x+w,b);LY(s,sol,P,g||0,90);return P;}
// a chain of paper links along a curve
function links44(s,sol,pts,sz){var c=curve(pts,10),L=0,acc=0,out=[];for(var i=1;i<c.length;i++){var d=Math.hypot(c[i][0]-c[i-1][0],c[i][1]-c[i-1][1]);acc+=d;if(acc>=sz*1.6){acc=0;var a=Math.atan2(c[i][1]-c[i-1][1],c[i][0]-c[i-1][0]);out.push([c[i],a]);}}
  out.forEach(function(q,k){var P=k%2?rE44(q[0][0],q[0][1],sz,sz*0.28,q[1]):rE44(q[0][0],q[0][1],sz,sz*0.62,q[1]);LY(s,sol,P,k%3===0?1.1:0,q[1]*57+60);});return c;}
// wooden coin / disc seen at an angle with foil ridges
function coin44(s,sol,cx,cy,r,g){var P=EP(cx,cy,r,r*0.42);LY(s,sol,P,0);var rim=[[cx-r,cy],[cx-r,cy+3]].concat(arc(cx,cy+3,r,r*0.42,PI,0)).concat([[cx+r,cy]]);LY(s,sol,rim,g||1,90);LS(s,sol,arc(cx,cy,r*0.72,r*0.3,0,TAU));return P;}
// generic box seen front-on with right side
function box44(s,sol,x0,y0,x1,y1,d,g,a){var top=[[x0,y0],[x0+d,y0-d*0.6],[x1+d,y0-d*0.6],[x1,y0]],side=[[x1,y0],[x1+d,y0-d*0.6],[x1+d,y1-d*0.6],[x1,y1]];LY(s,sol,RP(x0,y0,x1,y1),g||0,a||0);LY(s,sol,top,0);LY(s,sol,side,1.4,90);}
// tree with a spreading crown of scallops (hatched), trunk to b
function crown44(s,sol,R,cx,cy,rx,ry,g,a){var P=scallop(cx,cy,rx,ry,RI(R,10,14),0.09);P.pop();var sh=[];H(sh,P.filter(function(p){return p[1]>cy-ry*0.2;}),g,a);clipIn(s,sh,P,sol.slice());LY(s,sol,P,0);return P;}
// recursive branching from p at angle a, length L
function branch44(out,p,a,L,depth,R,spread){if(depth<=0||L<3)return;var q=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L];out.push([p,q]);var n=2;for(var i=0;i<n;i++){branch44(out,q,a+(i?1:-1)*spread*(0.7+0.6*R()),L*RR(R,0.62,0.78),depth-1,R,spread);}}
// tuft of grass as one zigzag stroke
function tuft44(x,b,w,h,R){var p=[[x-w,b]],n=Math.round(w/1.6);for(var i=0;i<=n;i++){var xx=x-w+i*2*w/n;p.push([xx+RR(R,-2,2),b-h*RR(R,0.5,1)],[xx+w/n,b]);}return p;}
// rough rock face as hatched blob
function rock44(s,sol,R,cx,cy,rx,ry,g,a){var P=blob([[cx-rx,cy+ry*0.6],[cx-rx*0.8,cy-ry*0.4],[cx-rx*0.2,cy-ry],[cx+rx*0.6,cy-ry*0.8],[cx+rx,cy],[cx+rx*0.7,cy+ry*0.7],[cx,cy+ry]],4);LY(s,sol,P,g||0,a||RR(R,20,60));return P;}



// ---- batch 45 helpers ----
function f45(R){return R()<0.5?-1:1;}
// straight strip from p0 to p1, half-widths w0..w1 (polygon)
function strip45(p0,p1,w0,w1){var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
  return [[p0[0]+nx*w0,p0[1]+ny*w0],[p1[0]+nx*w1,p1[1]+ny*w1],[p1[0]-nx*w1,p1[1]-ny*w1],[p0[0]-nx*w0,p0[1]-ny*w0]];}
// points along a line
function line45(p0,p1,n){var o=[];for(var i=0;i<=n;i++)o.push(lerp(p0,p1,i/n));return o;}
// profile tube along straight axis p0->p1 with half-width function
function prof45(p0,p1,wf,n){return tube(line45(p0,p1,n||24),wf).P;}
// zigzag across a strip from p0 to p1 of half-width w (one stroke), step along axis
function zzA45(p0,p1,w,step){var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy)||1,nx=-dy/L*w,ny=dx/L*w,p=[],k=1;for(var t=0;t<=L;t+=step){var c=[p0[0]+dx*t/L,p0[1]+dy*t/L];p.push([c[0]+nx*k,c[1]+ny*k]);k=-k;}return p;}
// knife: handle from p0 for hl, then blade to p1 (blade half-width w)
function knife45(s,sol,p0,p1,w,hl){var dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy),u=[dx/L,dy/L],n=[-u[1],u[0]],hb=[p0[0]+u[0]*hl,p0[1]+u[1]*hl];
  var bl=[[hb[0]+n[0]*w*0.9,hb[1]+n[1]*w*0.9]].concat(quad([hb[0]+n[0]*w,hb[1]+n[1]*w],[p1[0]-u[0]*L*0.25+n[0]*w*1.1,p1[1]-u[1]*L*0.25+n[1]*w*1.1],p1,10)).concat([[hb[0]-n[0]*w*0.4,hb[1]-n[1]*w*0.4]]);
  LY(s,sol,strip45([hb[0]-u[0]*3,hb[1]-u[1]*3],[hb[0]+u[0]*1,hb[1]+u[1]*1],w*1.5,w*1.5),0);
  var H0=strip45(p0,hb,w*0.75,w*0.8);LY(s,sol,H0,1.3,Math.atan2(dy,dx)*57+80);LY(s,sol,bl,0);s.push([[hb[0]+n[0]*w*0.3,hb[1]+n[1]*w*0.3],lerp([hb[0]+n[0]*w*0.3,hb[1]+n[1]*w*0.3],p1,0.85)]);return bl;}
// ellipse rim seen from the side with depth (dish): top ellipse plus front skirt
function dish45(s,sol,cx,y,rx,ry,d,g){var top=EP(cx,y,rx,ry);LY(s,sol,EP(cx,y,rx*0.8,ry*0.8),0);LY(s,sol,top,0);var sk=arc(cx,y,rx,ry,0,PI).concat(arc(cx,y+d,rx*0.86,ry*0.86,PI,0));LY(s,sol,sk,g||0,90);return top;}
// spiral-shaded ball (no hatching cost of closed rings)
function ballS45(s,sol,cx,cy,r,turns){LY(s,sol,EP(cx,cy,r,r),0);s.push(spiral(cx+r*0.15,cy+r*0.15,0.6,r*0.82,turns||3,0));return s;}

// ---- batch 46 ----
SUBJ.length=0;MASTER=null;
// ---- batch 46 helpers ----
function f46(R){return R()<0.5?-1:1;}
// wall and floorboards behind furniture standing on the floor at fy
function room46(s,sol,R,fy){var t=[];floorS(t,R,fy,RI(R,12,16));var k=pick(R,['stripes','diag','panel']),W=[[4,4],[296,4],[296,fy],[4,fy]];
  if(k==='stripes')A(t,hatchEO([W],RR(R,6,7.5),90));else if(k==='diag'){var g=RR(R,9,11);A(t,hatchEO([W],g,40));A(t,hatchEO([W],g,-40));}
  else{t.push([[4,fy-34],[296,fy-34]]);t.push(rows(4,296,RR(R,9,11),fy-38,RR(R,8,10)));t.push(zz(4,296,fy-34,fy,RR(R,9,12)));}
  behind(s,t,sol);return s;}
// outdoor ground + sky
function out46(s,sol,R,gy,bg){bg=bg||[];gnd(bg,R,gy);behind(s,bg,sol);sky(s,R,gy-1,sol);return s;}
// fruit: closed ellipse with crescent shading on one side, clipped
function fruit46(s,sol,cx,cy,rx,ry,g,side,a){var P=EP(cx,cy,rx,ry);var sh=side>0?arc(cx,cy,rx,ry,-PI/2,PI/2).concat(arc(cx+rx*0.1,cy,rx*0.45,ry*0.95,PI/2,-PI/2)):arc(cx,cy,rx,ry,PI/2,1.5*PI).concat(arc(cx-rx*0.1,cy,rx*0.45,ry*0.95,1.5*PI,PI/2));
  clipIn(s,[hatch(sh,g,a||0)],P,sol.slice());LY(s,sol,P,0);return P;}
// a leaf with a midrib and side veins as one zigzag
function leaf46(s,sol,p0,p1,w,g){var L=lens(p0,p1,w);var v=[],n=7;for(var i=1;i<n;i++){var c=lerp(p0,p1,i/n),dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),nx=-dy/l*w*0.8,ny=dx/l*w*0.8,c2=lerp(p0,p1,(i+0.6)/n);v.push(c,[c2[0]+(i%2?nx:-nx),c2[1]+(i%2?ny:-ny)],c);}
  clipIn(s,[[p0].concat(v).concat([p1])],L,sol.slice());if(g)clipIn(s,[hatch(L,g,Math.atan2(p1[1]-p0[1],p1[0]-p0[0])*57+70)],L,sol.slice());LY(s,sol,L,0);return L;}
// sky-only backdrop for branch close-ups: everything open gets sky rows
function air46(s,sol,R){skyFill(s,196,RR(R,6.5,7.5),RR(R,5,6),5,sol);return s;}
// circle-ish knob
function knob46(s,sol,x,y,r,g){var P=EP(x,y,r,r);LY(s,sol,P,g||0,45);return P;}
// one-stroke row of short ticks around an arc (dial scale)
function ticks46(cx,cy,r0,r1,a0,a1,n){var p=[],d=1;for(var i=0;i<=n;i++){var a=a0+(a1-a0)*i/n,c=Math.cos(a),sn=Math.sin(a),q0=[cx+c*r0,cy+sn*r0],q1=[cx+c*(i%5?r1:r1+2),cy+sn*(i%5?r1:r1+2)];if(d>0)p.push(q0,q1);else p.push(q1,q0);d=-d;}return p;}
// strings: parallel lines from p0s to p1s as one zigzag-free set
function strings46(s,sol,a0,a1,b0,b1,n){for(var i=0;i<n;i++){var t=n>1?i/(n-1):0;LS(s,sol,[lerp(a0,a1,t),lerp(b0,b1,t)]);}}
// fiddle-shaped body along axis p0(bottom)->p1(top), half-width profile function
function body46(p0,p1,wf,n){return prof45(p0,p1,wf,n||40);}
var NOTES46="";
// ---- batch 47 ----
SUBJ.length=0;MASTER=null;
// ---- batch 47 chunk A: kitchen, household, toys ----
// small helpers for this batch
function f47(R){return R()<0.5?-1:1;}
// a vertical body of revolution: half-width profile wf(t) t=0 bottom..1 top, from base b up h, centred cx
function rev47(cx,b,h,wf,n){n=n||24;var L=[],Rr=[];for(var i=0;i<=n;i++){var t=i/n,w=wf(t),y=b-h*t;L.push([cx-w,y]);Rr.push([cx+w,y]);}return L.concat(Rr.reverse());}
// shade the right (side>0) or left part of a polygon between fractions of its bbox
function sh47(s,sol,P,side,frac,g,a){var x0=1e9,x1=-1e9;P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);});var w=x1-x0;
  if(side>0)shX(s,sol,P,x1-w*frac,x1+1,g,a);else shX(s,sol,P,x0-1,x0+w*frac,g,a);}
function bird47(s,sol,R,x,y,sz,dir,o){o=o||{};var lean=o.lean||0.35,tl=o.tail||1.2,bk=o.beak||0.45;
  var bc=[x-dir*sz*0.15,y-sz*0.95],body=rot(EP(bc[0],bc[1],sz*0.95,sz*0.62),bc[0],bc[1],-dir*lean);
  var hc=[x+dir*sz*0.55,y-sz*1.75],head=EP(hc[0],hc[1],sz*0.42,sz*0.4);
  var eye=EP(hc[0]+dir*sz*0.12,hc[1]-sz*0.06,sz*0.07,sz*0.07);
  var beak=[[hc[0]+dir*sz*0.36,hc[1]-sz*0.1],[hc[0]+dir*sz*(0.38+bk),hc[1]+sz*(o.hook?0.12:0.02)],[hc[0]+dir*sz*0.36,hc[1]+sz*0.12]];
  var wing=rot(lens([bc[0]+dir*sz*0.5,bc[1]-sz*0.25],[bc[0]-dir*sz*0.95,bc[1]+sz*0.35],sz*0.32),bc[0],bc[1],0);
  var t0=[bc[0]-dir*sz*0.8,bc[1]+sz*0.35],tail=[[t0[0]+dir*sz*0.12,t0[1]-sz*0.12],[t0[0]-dir*sz*0.25*tl,t0[1]+sz*1.2*tl],[t0[0]-dir*sz*0.02,t0[1]+sz*1.28*tl],[t0[0]+dir*sz*0.25,t0[1]+sz*0.1]];
  LY(s,sol,eye,0);LY(s,sol,beak,o.dark?0:0,0);if(o.capG)clipIn(s,[hatch(head,o.capG,30)],arc(hc[0],hc[1],sz*0.42,sz*0.4,PI,TAU).concat([hc]),[eye]);
  LY(s,sol,head,0);
  if(o.bars){var bars=[];for(var k=1;k<5;k++){var q=lerp(tail[0],tail[1],k/5),q2=lerp(tail[3],tail[2],k/5);bars.push(q,q2,q);}clipIn(s,[bars],tail,sol.slice());}
  clipIn(s,[hatch(wing,o.wg||1.6,dir*30)],wing,sol.slice());LY(s,sol,wing,0);
  var cut=[];if(o.spots)for(var k2=0;k2<6;k2++)LS(s,sol,EP(bc[0]+RR(R,-sz*0.5,sz*0.4),bc[1]+RR(R,-sz*0.1,sz*0.4),1.2,1.2).concat([[bc[0],bc[1]]].slice(0,0)));
  if(o.breast)clipIn(s,[hatch(body,o.breast,dir*-60)],RP(bc[0]-sz*0.2+dir*sz*0.1,bc[1]-sz,bc[0]+dir*sz*1.2,bc[1]+sz),sol.slice());
  LY(s,sol,body,0);LY(s,sol,tail,o.tg||0,90);
  LS(s,sol,[[x-dir*sz*0.1,y-sz*0.4],[x-dir*sz*0.1,y],[x+dir*sz*0.18,y]]);LS(s,sol,[[x+dir*sz*0.18,y-sz*0.4],[x+dir*sz*0.2,y],[x+dir*sz*0.45,y]]);
  return body;}
function branch47(s,sol,R,p0,p1,w0,w1,g){var P=strip45(p0,p1,w0,w1);clipIn(s,[zzA45(p0,p1,Math.min(w0,w1)*0.8,RR(R,5,8))],P,sol.slice());if(g)clipIn(s,[hatch(P,g,30)],P,sol.slice());LY(s,sol,P,0);return P;}

function jar47(s,sol,R,x,b,w,h,kind){var wf=function(t){return t>0.86?w*0.72:w*(1-0.08*Math.pow(t,3));},body=rev47(x,b,h,wf,14);
  var lid=kind==='cloth'?[[x-w*0.85,b-h-2],[x-w*0.6,b-h-8],[x+w*0.6,b-h-8],[x+w*0.85,b-h-2],[x+w*0.7,b-h+4],[x-w*0.7,b-h+4]]:RP(x-w*0.78,b-h-5,x+w*0.78,b-h+1);
  LY(s,sol,lid,kind==='cloth'?0:1.2,kind==='cloth'?0:90);if(kind==='cloth')LS(s,sol,[[x-w*0.72,b-h+1],[x+w*0.72,b-h+1]]);
  var lab=RR(R,0,1)<0.6,fillY=lab?b-h*0.27:b-h*RR(R,0.45,0.8);
  if(lab){var L=RP(x-w*0.6,b-h*0.55,x+w*0.6,b-h*0.3);LY(s,sol,L,0);LS(s,sol,[[x-w*0.4,b-h*0.43],[x+w*0.4,b-h*0.43]]);}
  var fr=(b-fillY)/h,FP=rev47(x,b-0.6,h*fr-0.6,function(t){return wf(t*fr)-0.6;},8);LS(s,sol,hatch(FP,RR(R,1.6,2.4),RR(R,-50,50))[0]||[[x,b],[x,b-1]]);LS(s,sol,arc(x,fillY,w*0.98,1.6,0,PI));
  LY(s,sol,body,0);return body;}
function crock47(s,sol,R,x,b,w,h){var body=rev47(x,b,h,function(t){return w*(0.82+0.22*Math.sin(t*PI*0.85));},16);
  var rim=EP(x,b-h,w*0.86,3);LY(s,sol,rim,0);LS(s,sol,[[x-w*0.95,b-h*0.72],[x+w*0.95,b-h*0.72]]);sh47(s,sol,body,RR(R,0,1)<0.5?1:-1,0.32,1.8,80);LY(s,sol,body,0);return body;}

// ---- batch 48 helpers ----
function f48(R){return R()<0.5?-1:1;}
function slab48(cx,cy,w,d,k){k=k||0.18;return [[cx-w,cy+d],[cx-w*(1-k),cy-d],[cx+w*(1-k),cy-d],[cx+w,cy+d]];}
function seam48(s,sol,cx,cy,r,a,g){var P=rot(EP(cx,cy,r,r*0.72),cx,cy,a);var sm=rot(arc(cx,cy-r*0.1,r*0.8,r*0.5,PI*1.1,PI*1.9),cx,cy,a);var pl=[];for(var i=0;i<0;i++){var q=sm[Math.min(sm.length-1,Math.round(i*(sm.length-1)/4))];pl.push(q,[q[0],q[1]+2],q);}
  LS(s,sol,sm.concat(pl.length?[sm[sm.length-1]]:[]));if(g)clipIn(s,[hatch(P,g,40)],rot(arc(cx,cy,r,r*0.72,0.1,PI*0.9).concat([[cx,cy]]),cx,cy,a),sol.slice());LY(s,sol,P,0);return P;}
function nodes48(s,sol,p0,p1,w,n,g){var P=strip45(p0,p1,w,w);for(var i=1;i<n;i++){var q=lerp(p0,p1,i/n),dx=p1[0]-p0[0],dy=p1[1]-p0[1],L=Math.hypot(dx,dy),nx=-dy/L*(w+1.2),ny=dx/L*(w+1.2);LS(s,sol,[[q[0]-nx,q[1]-ny],[q[0]+nx,q[1]+ny]]);}
  if(g)stripes(s,sol,P,g,Math.atan2(p1[1]-p0[1],p1[0]-p0[0])*180/PI);LY(s,sol,P,0);return P;}
function rug48(s,sol,R,cx,y,w,d){var P=slab48(cx,y,w,d,0.08),I=slab48(cx,y,w-12,d-6,0.08);LS(s,sol,zz(cx-w+18,cx+w-18,y-d+8,y+d-8,RR(R,8,10)));LY(s,sol,I,0);LS(s,sol,OP(P));sol.push(P);
  var fr=[];for(var x=P[0][0];x<=P[3][0];x+=5)fr.push([x,y+d],[x,y+d+5],[x,y+d]);LS(s,sol,fr);return P;}
function bigLeaf48(s,sol,p0,p1,w,g,veins){var L=lens(p0,p1,w);var v=[p0];var n=veins||6,dx=p1[0]-p0[0],dy=p1[1]-p0[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l;
  for(var i=1;i<n;i++){var c=lerp(p0,p1,i/n),c2=lerp(p0,p1,Math.min(1,(i+0.7)/n)),k=Math.sin(PI*i/n)*w*0.4;v.push(c,[c2[0]+nx*k,c2[1]+ny*k],c,[c2[0]-nx*k,c2[1]-ny*k],c);}v.push(p1);
  LS(s,sol,v);if(g)clipIn(s,[hatch(L,g,Math.atan2(dy,dx)*180/PI+60)],L,sol.slice());LY(s,sol,L,0);return L;}
function legs48(s,sol,c,w,h,sp,dir){var out=[];for(var i=0;i<3;i++){var x=c[0]+(i-1)*w*0.5;[-1,1].forEach(function(sd){var k=[x+sd*w*0.3,c[1]+sd*h*0.9],e=[x+sd*w*0.25+(i-1)*sp,c[1]+sd*h*1.9];LS(s,sol,[[x,c[1]],k,e]);});}}
// ---- batch 49 ----
SUBJ.length=0;MASTER=null;
function band49(cx,cy,rx,ry,h){return arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+h,rx,ry,PI,0));}
function pan49(s,sol,cx,cy,rx,ry,h,g){LS(s,sol,EP(cx,cy,rx*0.9,ry*0.9));LY(s,sol,EP(cx,cy,rx,ry),0);LY(s,sol,band49(cx,cy,rx,ry,h),g||2,90);}
function prof49(cx,b,prof){return vaseP(cx,b,prof);}
function flames49(x0,x1,b,h,R){var p=[[x0,b]],n=Math.max(3,Math.round((x1-x0)/9));for(var i=0;i<n;i++){var xa=x0+(x1-x0)*(i+0.5)/n,xb=x0+(x1-x0)*(i+1)/n,hh=h*RR(R,0.5,1);p.push([xa-2,b-hh*0.55],[xa+RR(R,-2,2),b-hh],[xa+2,b-hh*0.5],[xb,b]);}return p;}
function wallP49(s,R,sol,y){var t=[];A(t,planks(4,4,296,y,RR(R,11,13),true));t.push([[4,y],[296,y]]);behind(s,t,sol);}


// ---- batch 50 ----
// batch 50 helpers
function cyl50(s,sol,cx,b,rx,h,g,f,grain,ryk){var ry=rx*(ryk||0.3);var top=EP(cx,b-h,rx,ry);LY(s,sol,top,0);
  var P=[[cx-rx,b-h],[cx-rx,b]].concat(arc(cx,b,rx,ry,PI,0)).concat([[cx+rx,b],[cx+rx,b-h]]);
  if(g)shX(s,sol,P,cx+f*rx*0.4,cx+f*(rx+1),g,90);if(grain)clipIn(s,[zz(cx-rx+grain/2,cx+rx,b-h,b+ry,grain)],P,sol.slice());LY(s,sol,P,0);return P;}
// flat disc in perspective with a thickness (pan, griddle, drum): returns top ellipse
function disc50(s,sol,cx,cy,rx,ry,d,g){var top=EP(cx,cy,rx,ry);LY(s,sol,top,0);var sk=arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+d,rx,ry,PI,0));LY(s,sol,sk,g||0,90);return top;}
function lat50(s,sol,P,g){var t=[];lattice(t,P,g);clipIn(s,t,P,sol.slice());}
// a stick/handle as a strip from p0 to p1 with half-width w, optional hatch
function stick50(s,sol,p0,p1,w,g){var P=strip45(p0,p1,w,w);LY(s,sol,P,g||0,Math.atan2(p1[1]-p0[1],p1[0]-p0[0])*57+70);return P;}
// burner/hob ring under a pan: grate arms plus flames
function hob50(s,sol,R,cx,y,rx){LS(s,sol,flames49(cx-rx*0.7,cx+rx*0.7,y,RR(R,8,12),R));var g=[[cx-rx,y+3],[cx+rx,y+3]];LS(s,sol,g);LS(s,sol,[[cx-rx,y+3],[cx-rx,y+9]]);LS(s,sol,[[cx+rx,y+3],[cx+rx,y+9]]);}
// a stove body: box with oven door and knobs, top at y
function stove50(s,sol,R,x0,x1,y,fy){var P=RP(x0,y,x1,fy);var door=RP(x0+10,y+20,x1-10,fy-10);LY(s,sol,rect(x0+24,y+26,x1-24,y+34).slice(0,4),0);LY(s,sol,door,0);
  for(var i=0;i<4;i++){var kx=x0+14+i*(x1-x0-28)/3;LY(s,sol,EP(kx,y+10,3.2,3.2),0);}LS(s,sol,[[x0,y+18],[x1,y+18]]);shX(s,sol,P,x1-12,x1,2,90);LY(s,sol,P,0);return P;}

// ---- batch 51 ----
SUBJ.length=0;MASTER=null;
// ---- batch 51 helpers ----
function f51(R){return R()<0.5?-1:1;}
function wid51(prof,h){for(var i=1;i<prof.length;i++){if(prof[i][0]>=h){var a=prof[i-1],b=prof[i],t=(h-a[0])/Math.max(0.001,b[0]-a[0]);return a[1]+(b[1]-a[1])*t;}}return prof[prof.length-1][1];}
// turned vessel from a profile [[height, half-width],...]: rings, side shading, outline
function pot51(s,sol,cx,b,prof,g,f,rings,k){k=k||0.22;var P=vaseP(cx,b,prof);(rings||[]).forEach(function(h){var w=wid51(prof,h);LS(s,sol,arc(cx,b-h,w,w*k,0.05,PI-0.05));});
  if(g){var mw=0;prof.forEach(function(q){mw=Math.max(mw,q[1]);});shX(s,sol,P,cx+f*mw*0.35,cx+f*(mw+1),g,90);}LY(s,sol,P,0);return P;}
// leaning/standing box with a shaded side face
function blk51(s,sol,x0,y0,x1,y1,d,f,g){var side=f>0?[[x1,y0],[x1+d,y0-d*0.6],[x1+d,y1-d*0.6],[x1,y1]]:[[x0,y0],[x0-d,y0-d*0.6],[x0-d,y1-d*0.6],[x0,y1]];
  var top=f>0?[[x0,y0],[x0+d,y0-d*0.6],[x1+d,y0-d*0.6],[x1,y0]]:[[x1,y0],[x1-d,y0-d*0.6],[x0-d,y0-d*0.6],[x0,y0]];var fr=RP(x0,y0,x1,y1);LY(s,sol,fr,0);LY(s,sol,side,g||1.8,90);LY(s,sol,top,0);return fr;}
// zigzag of short vertical teeth inside a band (weave, stitching)
function stitch51(x0,x1,y0,y1,step){return zz(x0,x1,y0,y1,step);}

// ---- batch 52 ----
function f52(R){return R()<0.5?-1:1;}
function spokes52(cx,cy,rx,ry,n,a0,k){var p=[],k2=k||0.25;for(var i=0;i<n;i++){var a=(a0||0)+i*TAU/n;p.push([cx,cy],[cx+Math.cos(a)*rx*0.92,cy+Math.sin(a)*ry*0.92],[cx+Math.cos(a+PI/n)*rx*k2,cy+Math.sin(a+PI/n)*ry*k2]);}p.push([cx,cy]);return p;}
function strand52(x,y0,y1,amp,ph){var p=[];for(var y=y0;y<=y1;y+=2)p.push([x+amp*Math.sin(y/3+ph),y]);return p;}
function cone52(cx,y,w,h){return [[cx-w,y],[cx+w,y],[cx+w*0.12,y+h],[cx-w*0.12,y+h]];}
function flute52(cx,cy,rx,ry,n){var p=[];for(var i=0;i<=n*2;i++){var a=i*PI/n*1,r=i%2?1:0.9;p.push([cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r]);}return p;}
function ring52(s,sol,cx,cy,rx,ry,g,a){var O=EP(cx,cy,rx,ry),I=EP(cx,cy-ry*0.1,rx*0.42,ry*0.36);LY(s,sol,I,0);var o2=sol.slice();clipIn(s,[hatch(O,g,a)],O,o2);LY(s,sol,O,0);return O;}
function wader52(s,sol,R,x,b,sz,f,o){o=o||{};var leg=sz*(o.leg||1.6),by=b-leg-sz*0.5,hc=[x+f*sz*(o.hx||1.1),by-sz*(o.ny||1.6)],hr=sz*(o.hr||0.36);
  var bl=sz*(o.bl||0.7);var bill=[[hc[0]+f*hr*0.7,hc[1]-hr*0.25],[hc[0]+f*(hr+bl),hc[1]+hr*(o.droop||0.2)],[hc[0]+f*hr*0.7,hc[1]+hr*0.35]];LY(s,sol,bill,0);
  eye(s,hc[0]+f*hr*0.25,hc[1]-hr*0.2,Math.max(1,hr*0.2));if(o.crest){var c=[];for(var i=0;i<5;i++){var a=-PI/2-f*(0.2+i*0.18);c.push([hc[0]+f*hr*0.4,hc[1]-hr*0.6],[hc[0]+f*hr*0.4+Math.cos(a)*hr*1.6*f,hc[1]-hr*0.6+Math.sin(a)*hr*1.6]);}LS(s,sol,c);}
  var H0=EP(hc[0],hc[1],hr,hr*0.9);LY(s,sol,H0,o.hg||0,0);
  limb(s,sol,[[x+f*sz*0.7,by-sz*0.3],[x+f*sz*0.9,by-sz*0.9],[hc[0]-f*hr*0.3,hc[1]+hr*0.6]],sz*0.3,hr*0.75,o.ng||0,f*30);
  var wing=blob([[x+f*sz*0.7,by-sz*0.35],[x-f*sz*0.2,by-sz*0.55],[x-f*sz*1.6,by-sz*0.1],[x-f*sz*0.6,by+sz*0.3],[x+f*sz*0.4,by+sz*0.2]],4);LY(s,sol,wing,o.wg||sz*0.12,f*35);
  var body=blob([[x+f*sz*1.0,by-sz*0.2],[x+f*sz*0.4,by-sz*0.6],[x-f*sz*0.8,by-sz*0.5],[x-f*sz*1.5,by-sz*0.15],[x-f*sz*0.6,by+sz*0.45],[x+f*sz*0.6,by+sz*0.4]],5);LY(s,sol,body,0);
  lg(s,sol,x+f*sz*0.15,by+sz*0.35,b,1.2,f*sz*0.15,0);lg(s,sol,x-f*sz*0.25,by+sz*0.35,b,1.2,-f*sz*0.2,0);
  LS(s,sol,[[x+f*sz*0.15,b],[x+f*sz*0.55,b]]);LS(s,sol,[[x-f*sz*0.45,b],[x-f*sz*0.05,b]]);return body;}
function mound52(s,sol,R,cx,b,w,h,g,a){var P=blob([[cx-w,b],[cx-w*0.7,b-h*0.45],[cx-w*0.35,b-h*0.8],[cx-w*0.1,b-h],[cx+w*0.2,b-h*0.85],[cx+w*0.55,b-h*0.55],[cx+w,b]],5);LY(s,sol,P,g||0,a||0);return P;}
function veinsLeaf52(s,sol,p0,p1,w,g){return leaf46(s,sol,p0,p1,w,g);}
function stones52(s,sol,R,P,x0,x1,y0,y1,rh){var r=[],d=1;for(var y=y0;y<y1;y+=rh){var row=[[d>0?x0:x1,y]],xs=[];for(var x=x0+RR(R,4,10);x<x1-3;x+=RR(R,8,14))xs.push(x);if(d<0)xs.reverse();
  xs.forEach(function(x){row.push([x,y],[x+RR(R,-1.5,1.5),y+rh],[x,y]);});row.push([d>0?x1:x0,y]);r.push(row);d=-d;}r.forEach(function(row){clipIn(s,[row],P,sol.slice());});}
function bamboo52(s,sol,x,y0,y1,w,g){var P=RP(x-w,y0,x+w,y1);var n=[];for(var y=y0+RR2(14);y<y1-4;y+=18)n.push([[x-w,y],[x+w,y]]);LS(s,sol,serp(n));if(g)shX(s,sol,P,x+w*0.3,x+w,g,90);LY(s,sol,P,0);return P;}
function roof52(s,sol,cx,y,w,h,flare,g){var P=[[cx-w-flare,y-flare*0.5]].concat(quad([cx-w-flare,y-flare*0.5],[cx-w*0.7,y-h*0.3],[cx-w*0.5,y-h],10).slice(1)).concat([[cx+w*0.5,y-h]]).concat(quad([cx+w*0.5,y-h],[cx+w*0.7,y-h*0.3],[cx+w+flare,y-flare*0.5],10).slice(1)).concat([[cx+w,y],[cx-w,y]]);
  var t=[];for(var x=cx-w;x<=cx+w;x+=g||4)t.push([[x,y],[cx+(x-cx)*0.5,y-h]]);clipIn(s,[serp(t)],P,sol.slice());LY(s,sol,P,0);LY(s,sol,RP(cx-w*0.55,y-h-4,cx+w*0.55,y-h),1.2,0);return P;}
function stoneWallLine52(R,y){var p=[[4,y]];for(var x=4;x<296;x+=RR(R,6,10))p.push([x+3,y-RR(R,3,6)],[x+6,y]);p.push([296,y]);return p;}
function roofLine52(cx,y,w,h){return [[cx-w,y],[cx-w*0.6,y-h],[cx+w*0.6,y-h],[cx+w,y]];}
function floorDiag52(gy){var p=[],d=1;for(var x=4;x<300;x+=7){if(d>0)p.push([x,gy],[x+20,196]);else p.push([x+20,196],[x,gy]);d=-d;}return p;}
function f53(R){return R()<0.5?-1:1;}
function ticks53(s,sol,P,a,b,n,w){var L=[],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*w,ny=dx/l*w;for(var i=0;i<=n;i++){var p=lerp(a,b,i/n);L.push([[p[0]-nx,p[1]-ny],[p[0]+nx,p[1]+ny]]);}clipIn(s,[serp(L)],P,sol.slice());}
function mx53(P,cx,f){return f>0?P:P.map(function(p){return [2*cx-p[0],p[1]];});}
function gable53(s,sol,x0,x1,y,h,ov,g,a){var R0=[[x0-ov,y],[(x0+x1)/2,y-h],[x1+ov,y]];LY(s,sol,R0,g||0,a||0);return R0;}
function win53(s,sol,x,y,w,h){LS(s,sol,[[x+w/2,y],[x+w/2,y+h]]);LS(s,sol,[[x,y+h/2],[x+w,y+h/2]]);LY(s,sol,RP(x,y,x+w,y+h),0);}
function thatch53(s,sol,R,P,y0,y1,step){var rw=[];for(var y=y0;y<y1;y+=step){var r=[];for(var x=4;x<296;x+=RR(R,3,4.5))r.push([x,y],[x+1,y+step*0.9],[x+2,y]);rw.push(r);}clipIn(s,[serp(rw)],P,sol.slice());}
function logs53(s,sol,x0,x1,y0,y1,d){var L=[];for(var y=y0;y<y1;y+=d)L.push([[x0,y],[x1,y]]);LS(s,sol,serp(L));for(var y2=y0+d/2;y2<y1;y2+=d){LY(s,sol,EP(x0-2,y2,3,d*0.45),0);LY(s,sol,EP(x1+2,y2,3,d*0.45),0);}}
function perchScene53(s,sol,R,f,bx,by,sz,o,ang){var b0=[4,by+RR(R,-6,6)],b1=[296,by+Math.tan(ang||0)*292];var yb=interpY([b0,b1],bx);
  song43(s,sol,R,bx,yb-2,sz,f,o);branch47(s,sol,R,b0,b1,6,4,0);return yb;}
function star53(cx,cy,r,n,a0){var p=[];for(var i=0;i<n*2;i++){var a=a0+i*PI/n,rr=i%2?r*0.5:r;p.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr]);}return p;}
SUBJ.length=0;MASTER=null;

// ---- batch 54 ----
// ---- batch 54 helpers ----
function f54(R){return R()<0.5?-1:1;}
// round-topped tree: canopy first, trunk behind it
function tree54(s,sol,R,x,b,sz,g){var c=scallop(x,b-sz*1.6,sz,sz*0.85,RI(R,7,10),0.12);c.pop();LY(s,sol,c,g||0,RR(R,30,60));LY(s,sol,RP(x-2,b-sz*0.9,x+2,b),0);return c;}
// fan palm / pandanus style frond from p, angle a, length L (one closed leaf with a midrib)
function frond54(s,sol,p,a,L,w,g){var q=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L],P=lens(p,q,w);LS(s,sol,[p,q]);LY(s,sol,P,g||0,a*180/PI+90);return P;}
// background: ground, rolling hills and sky
function land54(s,R,sol,gy,hh,bg){bg=bg||[];gnd(bg,R,gy);hills(bg,R,gy-2,hh==null?RR(R,16,28):hh,4);return fin(s,R,bg,sol,gy-3);}
// background: water below wy, far shore hills and sky
function shore54(s,R,sol,wy,hh,bg){bg=bg||[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.1));hills(bg,R,wy-1,hh==null?RR(R,10,18):hh,4.5);return fin(s,R,bg,sol,wy-2);}
// a tiled lean-to or pitched roof filled with tile rows
function tiles54(s,sol,R,P,y0,y1,step){var r=[];for(var y=y0;y<y1;y+=step)r.push(bumps(4,296,y,1.6,RR(R,5,6)));clipIn(s,[serp(r)],P,sol.slice());}
// railing of balusters between x0 and x1
function rail54(s,sol,x0,x1,y0,y1,step){LY(s,sol,RP(x0,y0-3,x1,y0),0);LS(s,sol,zz(x0+2,x1-2,y0,y1,step));LS(s,sol,[[x0,y1],[x1,y1]]);}

// ---- batch 54 chunk A: places, buildings, boats and vehicles ----
S('Chinampa gardens on a canal',['Floating Fields','Willows at the Edges','Market Canoe at Dawn','Mud Lifted from the Lake','Rows of Maize and Chard'],function(R){
  var s=[],sol=[],f=f54(R),wy=RR(R,130,136),cx=150+f*RR(R,30,60),cy=wy+RR(R,30,36);
  // canoe with crates of produce and a punting pole
  var C=[[cx-58,cy-7],[cx+58,cy-7],[cx+46,cy+5],[cx-46,cy+5]];
  LS(s,sol,[[cx+f*34,cy-7],[cx+f*70,cy-80]]);
  for(var i=0;i<3;i++){var x=cx-38+i*26;var B=RP(x,cy-20,x+20,cy-7);LS(s,sol,bumps(x+1,x+19,cy-20,3,5));LY(s,sol,B,i%2?1.4:0,90);}
  LS(s,sol,[[cx-58,cy-3],[cx+54,cy-3]]);shY(s,sol,C,cy-3,cy+5,1.4,0);LY(s,sol,C,0);
  // two garden plots with crop rows and willows along their edges
  [[4,118+f*20],[182+f*20,296]].forEach(function(sp,k){var x0=sp[0],x1=sp[1],top=wy-RR(R,20,26);var P=[[x0,wy],[x1,wy],[x1,top],[x0,top]];
    for(var t=0;t<3;t++){var x=x0+14+t*(x1-x0-28)/2;poplar(s,sol,R,x,top+1,RR(R,62,74),RR(R,8,10),2.2);}
    LS(s,sol,tufts(x0+4,x1-4,top+7,6,R));LS(s,sol,tufts(x0+4,x1-4,top+14,6,R));
    LY(s,sol,RP(x0,wy-5,x1,wy),1.3,k?-30:30);LY(s,sol,P,0);});
  return shore54(s,R,sol,wy,RR(R,14,22));});

S('Shieling hut in the hills',['Summer Grazing','Turf on the Roof','Peat Smoke at Evening','High Pasture','Drystone and Sod'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,160,168),cx=150+f*RR(R,-20,20),w=RR(R,54,60),h=RR(R,30,34);
  // low doorway and a tiny window, drystone walls, turf roof with grass tufts
  var dw=[cx-f*18-8,gy-24,cx-f*18+8,gy];LY(s,sol,RP(dw[0],dw[1],dw[2],dw[3]),1.6,90);
  LY(s,sol,RP(cx+f*20-5,gy-22,cx+f*20+5,gy-14),0);
  var W=RP(cx-w,gy-h,cx+w,gy);stones52(s,sol,R,W,cx-w,cx+w,gy-h,gy,RR(R,6,7.5));LY(s,sol,W,0);
  var rf=blob([[cx-w-8,gy-h+2],[cx-w*0.5,gy-h-20],[cx,gy-h-26],[cx+w*0.5,gy-h-20],[cx+w+8,gy-h+2]],5);
  LS(s,sol,tufts(cx-w*0.6,cx+w*0.6,gy-h-22,6,R));shY(s,sol,rf,gy-h-30,gy-h+4,2.2,f*25);LY(s,sol,rf,0);
  LS(s,sol,[[cx+f*w*0.3,gy-h-24],[cx+f*w*0.3,gy-h-34],[cx+f*w*0.3+f*6,gy-h-34],[cx+f*w*0.3+f*6,gy-h-22]]);
  // a burn running down, stepping stones, a few sheep-dotted boulders
  var bx=cx-f*RR(R,90,110),burn=curve([[bx,gy],[bx+f*10,gy+12],[bx-f*6,gy+22],[bx+f*14,196]],6);LS(s,sol,burn);LS(s,sol,translate(burn,f*12,0));
  for(var i=0;i<3;i++){var rx=cx+f*RR(R,80,120)-i*f*16,ry=gy+6+i*9;LY(s,sol,EP(rx,ry,6-i,3.5-i*0.5),1.2,60);}
  var bg=[];peaks(bg,R,gy-6,RR(R,40,56),RI(R,3,4),3.6);return land54(s,R,sol,gy,RR(R,18,26),bg);});

S('Cob cottage with a thatched roof',['Earth Walls, Warm Inside','Thatch to the Eaves','Lime-Washed and Round','Roses by the Door','Built from the Field'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,168,174),cx=150+f*RR(R,-12,12),w=RR(R,78,86),h=RR(R,42,48);
  // rose bushes and a gate in front
  var rx=cx-f*RR(R,50,64);var rb=scallop(rx,gy-10,14,10,9,0.18);rb.pop();for(var i=0;i<4;i++)LY(s,sol,EP(rx-8+i*5,gy-14+(i%2)*6,2,2),0);LY(s,sol,rb,1.6,40);
  LS(s,sol,comb(cx+f*60-20,cx+f*60+20,gy,-12,4));
  // door with a little porch, small deep-set windows with rounded corners
  var dx=cx+f*10;LY(s,sol,[[dx-12,gy-30],[dx,gy-40],[dx+12,gy-30]],0);LY(s,sol,RP(dx-8,gy-30,dx+8,gy),1.5,90);
  [cx-f*38,cx+f*44].forEach(function(x){win53(s,sol,x-8,gy-h+8,16,14);});
  var W=rrect(cx-w,gy-h,cx+w,gy,6);shX(s,sol,W,cx+f*w*0.6,cx+f*w,1.8,90);LY(s,sol,W,0);
  // thick rounded thatch with a ridge pattern and a chimney
  var ch=cx-f*w*0.45;LY(s,sol,RP(ch-6,gy-h-46,ch+6,gy-h-24),0);
  var T=blob([[cx-w-10,gy-h+6],[cx-w*0.8,gy-h-26],[cx-w*0.4,gy-h-40],[cx+w*0.4,gy-h-40],[cx+w*0.8,gy-h-26],[cx+w+10,gy-h+6]],6);
  LS(s,sol,scallopRows(cx-w*0.5,cx+w*0.5,gy-h-36,gy-h-30,10,4));thatch53(s,sol,R,T,gy-h-40,gy-h+6,RR(R,4.5,5.5));LY(s,sol,T,0);
  tree54(s,sol,R,cx+f*(w+30),gy,RR(R,20,24),2.4);
  return land54(s,R,sol,gy,RR(R,18,26));});

S('Dogon cliff granaries',['Under the Escarpment','Thatched Caps in a Row','Millet Kept High','Village at the Scarp','Mud Towers, Straw Hats'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,176,182);
  // square mud granaries with conical thatch caps, in two rows
  var xs=[];for(var x=28;x<280;x+=RR(R,34,40))xs.push(x);
  xs.forEach(function(x,i){var b=gy-(i%2)*RR(R,20,26),w=RR(R,11,14),h=RR(R,28,36);var cap=[[x-w-5,b-h],[x,b-h-RR(R,18,24)],[x+w+5,b-h]];
    var cp=[];for(var k=-w;k<=w;k+=4)cp.push([[x+k*1.2,b-h],[x,b-h-18]]);clipIn(s,[serp(cp)],cap,sol.slice());LY(s,sol,cap,0);
    LY(s,sol,RP(x-3,b-h+8,x+3,b-h+16),0);var G=RP(x-w,b-h,x+w,b);shX(s,sol,G,x+f*w*0.4,x+f*w,1.6,90);LY(s,sol,G,0);});
  // the long cliff face with ledges and cave houses behind
  var cl=[];for(var x2=4;x2<=296;x2+=6)cl.push([x2,RR(R,46,56)+8*Math.sin(x2/40)]);var CL=[[4,gy-24]].concat(cl).concat([[296,gy-24]]);
  var st=[];for(var y=60;y<gy-24;y+=RR(R,7,9))st.push(wave(4,296,y,1.5,RR(R,30,50),R()*6));clipIn(s,[serp(st)],CL,sol.slice());
  for(var c=0;c<6;c++){var x3=30+c*45+RR(R,-8,8),y3=RR(R,76,110);LY(s,sol,archP(x3,y3,6,6),0);}
  LY(s,sol,CL,0);
  var bg=[];gnd(bg,R,gy);return fin(s,R,bg,sol,gy-24);});

S('Yaodong cave homes',['Rooms Dug into Loess','Arched Doors in a Terrace','Cool in Summer','The Courtyard Below Ground','Paper Windows, Yellow Earth'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,172,178),n=3,aw=RR(R,32,36),tp=RR(R,62,70);
  // three arched cave fronts with lattice windows and doors, drying corn hung between
  for(var i=0;i<n;i++){var cx=54+i*96;var A0=archP(cx,gy,aw,gy-tp-aw-30);
    var win=archP(cx+f*12,gy-34,12,18);lat50(s,sol,win,4.5);LY(s,sol,win,0);
    LY(s,sol,RP(cx-f*18-8,gy-44,cx-f*18+8,gy),1.5,90);
    if(i<n-1){var hx=cx+48;for(var k=0;k<3;k++)LY(s,sol,EP(hx-6+k*6,gy-60+k*3,2.6,8),1,90);LS(s,sol,[[hx-8,gy-70],[hx+8,gy-70]]);}
    var inn=archP(cx,gy,aw-6,gy-tp-aw-24);LS(s,sol,inn);LY(s,sol,A0,0);}
  // the loess cliff with a parapet, brick facing, steps, and fields above
  var F=RP(4,tp-12,296,gy);var ly=[];for(var y=tp-8;y<gy;y+=RR(R,6,8))ly.push(wave(4,296,y,1,RR(R,24,40),R()*6));clipIn(s,[serp(ly)],F,sol.slice());
  LY(s,sol,RP(4,tp-18,296,tp-12),0);LS(s,sol,comb(4,296,tp-18,-6,8));LY(s,sol,F,0);
  var bg=[];hills(bg,R,tp-20,RR(R,14,22),4);bg.push(tufts(4,296,tp-20,5,R));var fl=[];floorS(fl,R,gy,RI(R,12,16));behind(s,fl,sol);
  return fin(s,R,bg,sol,tp-21);});

S('Trabocco fishing platform',['Nets on Long Arms','Stilts over the Adriatic','The Catch Comes Up','Wooden Spider','Calm Sea, Early Light'],function(R){
  var s=[],sol=[],f=f54(R),wy=RR(R,132,138),px=150-f*RR(R,30,50),py=wy-RR(R,34,40);
  // hut on the platform with a tiled roof
  var hw=28;LY(s,sol,RP(px-8,py-22,px+8,py-8),1.4,90);var rf=[[px-hw-6,py-24],[px,py-40],[px+hw+6,py-24]];tiles54(s,sol,R,rf,py-38,py-24,4);LY(s,sol,rf,0);
  var hut=RP(px-hw,py-24,px+hw,py);LS(s,sol,planks(px-hw,py-24,px+hw,py,5,true).reduce(function(a,b,i){return a.concat(i%2?b.slice().reverse():b);},[]));LY(s,sol,hut,0);
  // deck with a rail, stilts down into the sea
  LY(s,sol,RP(px-50,py,px+60,py+5),1.2,0);rail54(s,sol,px-50,px-hw-2,py-10,py,4);
  for(var x=px-46;x<px+60;x+=RR(R,12,16)){LS(s,sol,[[x,py+5],[x+RR(R,-4,4),wy+24]]);}
  LS(s,sol,zz(px-46,px+56,py+8,wy-4,12));
  // long antenna arms reaching out over the water with the square net hanging from them
  var ax=px+f*60,tip=[ax+f*110,py-60];LS(s,sol,[[ax,py],[tip[0],tip[1]]]);LS(s,sol,[[ax,py-20],[tip[0]-f*10,tip[1]+4]]);
  var n0=[tip[0]-f*44,wy-8],n1=[tip[0]+f*8,wy-8];var N=[[n0[0],n0[1]],[n1[0],n1[1]],[n1[0]-f*4,wy+10],[n0[0]+f*4,wy+10]];lat50(s,sol,N,4);LY(s,sol,N,0);
  LS(s,sol,[[tip[0],tip[1]],[n1[0],n1[1]]]);LS(s,sol,[[tip[0]-f*30,tip[1]+14],[n0[0],n0[1]]]);
  // long catwalk back to the rocky shore
  var sx=f>0?4:296;LY(s,sol,RP(Math.min(sx,px-50),py+1,Math.max(sx,px-50),py+4),0);
  rocks(s,sol,R,f>0?4:230,f>0?70:296,wy+30,26,3);
  return shore54(s,R,sol,wy,RR(R,8,14));});

S('Mashrabiya balcony',['Lattice for the Breeze','Seen but Not Seen','Carved Cedar Screen','Afternoon Through the Grille','A Jar Left to Cool'],function(R){
  var s=[],sol=[],f=f54(R),cx=150+f*RR(R,-10,10),w=RR(R,62,68),top=RR(R,34,40),bot=RR(R,128,134);
  // the projecting screened box: cornice, turned-lattice panels, corbels below
  var hood=[[cx-w-8,top],[cx+w+8,top],[cx+w+2,top-14],[cx-w-2,top-14]];LS(s,sol,scallopRows(cx-w,cx+w,top-10,top-4,8,3.5));LY(s,sol,hood,0);
  var panes=[];for(var i=0;i<3;i++){var x0=cx-w+4+i*(2*w-8)/3,x1=x0+(2*w-8)/3-4;panes.push(RP(x0,top+6,x1,bot-18));}
  panes.forEach(function(P){var x0=P[0][0],x1=P[1][0];var d=[];for(var y=top+10;y<bot-18;y+=6){var r=[];for(var x=x0;x<x1;x+=6)r.push([x,y],[x+3,y+3],[x+6,y]);d.push(r);}clipIn(s,[serp(d)],P,sol.slice());
    for(var y2=top+12;y2<bot-20;y2+=12)for(var x2=x0+5;x2<x1-3;x2+=12)LY(s,sol,EP(x2,y2,1.6,1.6),0);LY(s,sol,P,0);});
  var B=RP(cx-w,top,cx+w,bot);LY(s,sol,RP(cx-w,bot-16,cx+w,bot),1.4,0);LY(s,sol,B,0);
  [cx-w+10,cx,cx+w-10].forEach(function(x){LY(s,sol,[[x-8,bot],[x+8,bot],[x+2,bot+22],[x-2,bot+22]],1.2,90);});
  // a clay water jar on a small ledge of the screen
  fruit46(s,sol,cx+f*(w+18),bot-14,10,12,1.5,f,0);
  // the stone house wall: ashlar blocks and a door below
  LY(s,sol,archP(cx-f*w*0.5,196,16,28),1.6,90);
  var Wl=RP(4,4,296,196);LS(s,sol,brickS(4,4,296,196,RR(R,26,32),RR(R,11,13)));LY(s,sol,Wl,0);return s;});

S('Oriel window over a lane',['Bay Above the Cobbles','Leaded Lights','Watching the Street','Carved Bracket, Old Oak','Half-Timbered Corner'],function(R){
  var s=[],sol=[],f=f54(R),cx=150+f*RR(R,-14,14),w=RR(R,48,54),top=RR(R,34,40),bot=RR(R,104,110);
  // the oriel: three faces of leaded glass, roof cap, carved bracket tapering below
  var fr=[[cx-w*0.55,top],[cx+w*0.55,top],[cx+w*0.55,bot],[cx-w*0.55,bot]],lf=[[cx-w,top+6],[cx-w*0.55,top],[cx-w*0.55,bot],[cx-w,bot-6]],rt=[[cx+w*0.55,top],[cx+w,top+6],[cx+w,bot-6],[cx+w*0.55,bot]];
  [fr,lf,rt].forEach(function(P,i){var x0=P[0][0],x1=P[1][0];var L=[];for(var x=x0+4;x<x1;x+=7)L.push([[x,top-4],[x+14,bot+4]]);for(var x2=x0-10;x2<x1;x2+=7)L.push([[x2+14,top-4],[x2,bot+4]]);clipIn(s,[serp(L)],P,sol.slice());LS(s,sol,[[x0,(top+bot)/2],[x1,(top+bot)/2]]);LY(s,sol,P,0);});
  LY(s,sol,[[cx-w-4,top+6],[cx-w*0.55,top-12],[cx+w*0.55,top-12],[cx+w+4,top+6]],1.4,0);
  var br=[[cx-w,bot-6],[cx+w,bot-6],[cx+w*0.3,bot+34],[cx,bot+40],[cx-w*0.3,bot+34]];LS(s,sol,spiral(cx,bot+20,1,8,2,0));LY(s,sol,br,1.6,f*30);
  // timber framing of the upper storey, plastered panels, a shop door below
  var fr2=[];for(var x=14;x<296;x+=RR(R,38,44))fr2.push([[x,4],[x,150]]);fr2.push([[4,150],[296,150]]);fr2.push([[4,40],[296,40]]);for(var x3=14;x3<280;x3+=80)fr2.push([[x3,40],[x3+40,150]]);
  behind(s,fr2,sol);behind(s,hatch(RP(4,4,296,150),4.5,f*60),sol);var dx=cx+f*90;LY(s,sol,archP(dx,196,14,20),1.6,90);win53(s,sol,cx-f*80-14,158,28,24);
  var jt=[];jt.push([[4,150],[296,150]]);cobbles(s,R,182,sol);return s;});

S('Chiva bus on a mountain road',['Painted Ladder Bus','Sacks on the Roof','Switchback to Market','Wooden Benches, Open Sides','Colours for the Climb'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,160,166),cx=150+f*RR(R,-12,12),w=RR(R,84,90),h=RR(R,54,60),top=gy-14-h;
  // wheels with spokes
  [cx-f*(w-26),cx+f*(w-30)].forEach(function(x){spokeW(s,sol,x,gy-6,14,8);});
  // roof rack piled with sacks, bundles and a bicycle wheel
  for(var i=0;i<5;i++){var x=cx-w+14+i*32;LY(s,sol,blob([[x-12,top-2],[x-10,top-14],[x+2,top-18],[x+12,top-12],[x+12,top-2]],4),1.4,i%2?45:-45);}
  LY(s,sol,RP(cx-w+4,top-4,cx+w-4,top),0);
  // open sides with bench rows, painted bands of zigzags and diamonds
  var body=[[cx-w,gy-14],[cx+w-12,gy-14],[cx+w,gy-30],[cx+w,top],[cx-w,top]];if(f<0)body=body.map(function(p){return [2*cx-p[0],p[1]];});
  for(var k=0;k<6;k++){var x0=cx-w+8+k*((2*w-30)/6);LY(s,sol,RP(x0,top+6,x0+(2*w-30)/6-4,top+26),0);}
  LS(s,sol,zz(cx-w+2,cx+w-2,top+30,top+38,5));LS(s,sol,[[cx-w,top+30],[cx+w,top+30]]);LS(s,sol,[[cx-w,top+38],[cx+w,top+38]]);
  for(var d=cx-w+10;d<cx+w-10;d+=16)LY(s,sol,[[d,top+44],[d+6,top+40],[d+12,top+44],[d+6,top+48]],0);
  shY(s,sol,body,top+48,gy-14,1.6,0);LY(s,sol,body,0);
  // hood and grille at the front
  var hx=cx+f*w,hood=[[hx,gy-14],[hx+f*26,gy-14],[hx+f*26,gy-36],[hx,gy-40]];LS(s,sol,zz(hx+f*20,hx+f*25,gy-34,gy-16,3));LY(s,sol,hood,0);
  // the road, a crash barrier and mountains
  var bg=[];road(bg,R,gy);peaks(bg,R,gy-20,RR(R,50,70),RI(R,3,4),3.4);return fin(s,R,bg,sol,gy-1);});

S('Bamboo train on the rails',['Norry on One Track','Lift It Off for the Other','Rice Sacks and a Motor','Flat Bed, Fast Wind','Through the Paddy'],function(R){
  var s=[],sol=[],f=f54(R),ry=RR(R,150,156),cx=150+f*RR(R,-14,14),w=RR(R,74,80);
  // two axles on bogie wheels, a flat bamboo bed, a small motor with a belt
  [cx-w*0.6,cx+w*0.6].forEach(function(x){wheel(s,x,ry-8,10,6,1.4);LS(s,sol,[[x-10,ry-8],[x+10,ry-8]]);sol.push(EP(x,ry-8,10,10));});
  var mx=cx-f*w*0.75;LY(s,sol,RP(mx-12,ry-36,mx+12,ry-20),1.4,90);LY(s,sol,EP(mx,ry-40,8,4),0);LS(s,sol,[[mx+f*10,ry-24],[cx-f*w*0.6,ry-12]]);
  for(var i=0;i<4;i++){var x=cx-w*0.3+i*24*f;LY(s,sol,blob([[x-10,ry-20],[x-9,ry-32],[x+9,ry-32],[x+10,ry-20]],4),1.6,45);}
  var bed=RP(cx-w,ry-20,cx+w,ry-14);var bb=[];for(var x2=cx-w;x2<cx+w;x2+=3)bb.push([[x2,ry-20],[x2+1,ry-14]]);clipIn(s,[serp(bb)],bed,sol.slice());LY(s,sol,bed,0);
  // the single track on its sleepers, paddy fields with rice tufts, palms
  var tr=[];tr.push([[4,ry+2],[296,ry+2]]);tr.push([[4,ry+5],[296,ry+5]]);tr.push(zz(4,296,ry+5,ry+12,9));behind(s,tr,sol);
  var p=[];for(var y=ry+18;y<196;y+=8)p.push(tufts(4,296,y,5,R));behind(s,[serp(p)],sol);
  [40,260].forEach(function(x){var t=[x,ry-70];for(var k=0;k<5;k++)frond54(s,sol,t,-PI/2+(k-2)*0.6,26,3.5,0);LY(s,sol,strip45([x,ry],t,3,2),0);});
  return land54(s,R,sol,ry+2,RR(R,10,16));});

S('Bangka boat on a reef shore',['Bamboo Outriggers','Pulled Up on Coral Sand','Island Hopping','Twin Floats, Blue Water','Longtail at Rest'],function(R){
  var s=[],sol=[],f=f54(R),wy=RR(R,118,124),cx=150+f*RR(R,-14,14),cy=wy+RR(R,34,40),L=RR(R,94,100);
  // hull with a painted stripe, a canopy on posts, engine and long tail shaft
  var hull=[[cx-L,cy-10],[cx+L,cy-14],[cx+L-20,cy+6],[cx-L+26,cy+8]];
  var cw=40;LY(s,sol,[[cx-cw,cy-34],[cx+cw,cy-34],[cx+cw+6,cy-30],[cx-cw-6,cy-30]],1.4,0);[cx-cw+4,cx+cw-4].forEach(function(x){LS(s,sol,[[x,cy-30],[x,cy-12]]);});
  var ex=cx-f*(L-14);LY(s,sol,RP(ex-6,cy-24,ex+6,cy-14),1.2,90);LS(s,sol,[[ex,cy-16],[ex-f*36,cy+10]]);
  LS(s,sol,[[cx-L+6,cy-6],[cx+L-6,cy-10]]);shY(s,sol,hull,cy-3,cy+8,1.4,0);LY(s,sol,hull,0);
  // two bamboo outriggers on curved booms
  [-1,1].forEach(function(d){var fy=cy+d*18;LY(s,sol,RP(cx-L*0.8,fy-1.6,cx+L*0.8,fy+1.6),0);[-0.4,0.4].forEach(function(t){LS(s,sol,quad([cx+L*t,cy-10],[cx+L*t,fy-16*d],[cx+L*t+6,fy],8));});});
  // shallow water over the reef and a palm shore
  var bg=[];bg.push(waterS(R,4,296,wy+4,195,RR(R,6,7),1.1));for(var k=0;k<3;k++){var px=40+k*100+RR(R,-10,10),pb=wy-2;var t=[px+RR(R,-6,6),pb-60];for(var j=0;j<6;j++){var a=-PI*0.1-j*PI*0.16;var q=[t[0]+Math.cos(a)*24,t[1]+Math.sin(a)*12+8];bg.push(quad(t,[t[0]+Math.cos(a)*14,t[1]-6],q,8));}bg.push(quad([px,pb],[px+4,pb-30],t,10));}
  bg.push([[4,wy],[296,wy]]);bg.push(sand([],R,wy-6,4)[0].filter(function(p){return p[1]<wy;}));return fin(s,R,bg,sol,wy-6);});

S('Balsa raft under sail',['Nine Logs Lashed','Square Sail, Trade Wind','Drifting West','A Hut on the Deck','Days of Open Water'],function(R){
  var s=[],sol=[],f=f54(R),wy=RR(R,130,136),cx=150+f*RR(R,-16,16),ry=wy+RR(R,14,18),w=RR(R,80,86);
  // big square sail with a face of sunburst seams, bipod mast, a steering oar
  var sp=[[cx-46,ry-106],[cx+46,ry-106],[cx+42,ry-40],[cx-42,ry-40]];var sm=[];for(var k=0;k<7;k++){var x=cx-40+k*13.3;sm.push([x,ry-104],[x,ry-42]);}
  LS(s,sol,serp(sm.reduce(function(a,p,i){if(i%2==0)a.push([p]);else a[a.length-1].push(p);return a;},[])));LS(s,sol,spiral(cx,ry-74,1,14,2.2,0));LY(s,sol,sp,0);
  LY(s,sol,RP(cx-50,ry-110,cx+50,ry-106),0);LS(s,sol,[[cx-20,ry-6],[cx,ry-116],[cx+20,ry-6]]);
  // cabin of woven bamboo
  var hb=[[cx+f*20,ry-6],[cx+f*60,ry-6],[cx+f*60,ry-26],[cx+f*20,ry-26]];lat50(s,sol,hb,4);LY(s,sol,[[cx+f*16,ry-26],[cx+f*40,ry-38],[cx+f*64,ry-26]],1.4,0);LY(s,sol,hb,0);
  LS(s,sol,[[cx-f*w,ry-4],[cx-f*(w+26),ry+24]]);LY(s,sol,EP(cx-f*(w+26),ry+24,4,8),0);
  // the logs, round ends showing, lashings
  var raft=RP(cx-w,ry-6,cx+w,ry+6);for(var i=0;i<5;i++)LY(s,sol,EP(cx+f*w-f*2,ry-4+i*2.5,2.4,1.4),0);var lg=[];for(var y=ry-4;y<ry+6;y+=2.5)lg.push([[cx-w,y],[cx+w,y]]);LS(s,sol,serp(lg));
  for(var x2=cx-w+16;x2<cx+w;x2+=28)LS(s,sol,zz(x2,x2+6,ry-6,ry+6,1.5));LY(s,sol,raft,0);
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+4,195,RR(R,5,6),1.3));return fin(s,R,bg,sol,wy-1);});

S('Pandanus tree on a beach',['Stilt Roots in the Sand','Screw Pine','Fruit Like a Pineapple','Leaning to the Lagoon','Spiral of Long Leaves'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,160,166),bx=150-f*RR(R,20,40),crown=[bx+f*RR(R,40,54),RR(R,52,60)];
  // the fruit hanging from the crown
  var fx=crown[0]-f*6,fy=crown[1]+22;var Fp=EP(fx,fy,12,15);lat50(s,sol,Fp,3.6);LY(s,sol,Fp,0);
  // long strappy leaves fanning from two crowns
  var c2=[crown[0]-f*44,crown[1]+14];[crown,c2].forEach(function(c,ci){for(var k=0;k<9;k++){var a=-PI*0.95+k*PI*0.24+RR(R,-0.08,0.08);var L=RR(R,40,54)*(ci?0.8:1);
    var q=[c[0]+Math.cos(a)*L,c[1]+Math.sin(a)*L*0.7+(Math.abs(Math.cos(a))>0.5?L*0.2:0)];var P=lens(c,q,3.2);LY(s,sol,P,0);LS(s,sol,spikes(quad(c,[(c[0]+q[0])/2,Math.min(c[1],q[1])-6],q,12),2,1.6,1));}});
  // leaning ringed trunk branching, stilt roots fanning into the sand
  var tr=strip45([bx,gy-24],crown,6,4);var rg=[];for(var t=0;t<1;t+=0.06){var p=lerp([bx,gy-24],crown,t);rg.push([[p[0]-7,p[1]+1],[p[0]+7,p[1]-1]]);}clipIn(s,[serp(rg)],tr,sol.slice());LY(s,sol,tr,0);
  LY(s,sol,strip45(lerp([bx,gy-24],crown,0.5),c2,4,3),0);
  for(var r=0;r<5;r++){var rx=bx-16+r*8;LS(s,sol,quad([bx+(r-2)*2,gy-26],[rx,gy-14],[rx+(r-2)*4,gy],8));}
  // shells on the sand, lagoon behind
  LY(s,sol,EP(bx+f*70,gy+14,5,3),0);LY(s,sol,spiral(bx+f*90,gy+22,0.8,5,2,0).concat([[bx+f*95,gy+22]]),0);
  var bg=[];gnd(bg,R,gy);bg.push(waterS(R,4,296,gy-22,gy-4,5,1));bg.push([[4,gy-26],[296,gy-26]]);return fin(s,R,bg,sol,gy-27);});

// ---- batch 54 chunk B: animals, birds, insects, trees and flowers ----
// background: seabed with ripples and the water column above as slow waves
function deep54(s,R,sol,y,kelp,still){var bg=[];seabed(bg,R,y,kelp||0);var w=[];for(var yy=y-8;yy>6;yy-=RR(R,still?9:5.2,still?11:6))w.push(wave(4,296,yy,still?0.6:1.2,RR(R,30,50),R()*6));bg.push(serp(w));behind(s,bg,sol);return s;}
// mudflat / shallows: wet sand ripples below gy, a distant shoreline, sky
function flats54(s,R,sol,gy,bg){bg=bg||[];bg.push([[4,gy],[296,gy]]);var r=[];for(var y=gy+5;y<196;y+=RR(R,6,8))r.push(wave(4,296,y,1.4,RR(R,18,30),R()*6));bg.push(serp(r));hills(bg,R,gy-2,RR(R,6,12),5);return fin(s,R,bg,sol,gy-3);}

S('Sea robin on the seabed',['Walking on Its Fins','Wings Spread Underwater','Gurnard Feeling for Crabs','Six Little Legs','Sandy Bottom, Bright Fins'],function(R){
  var s=[],sol=[],f=f54(R),by=RR(R,150,156),cx=150+f*RR(R,-10,10),L=RR(R,104,112);
  var n=[cx+f*L*0.55,by-24],t=[cx-f*L*0.55,by-30];var fp=fishP(n,t,RR(R,27,30),0.6);
  // bony armoured head with a big eye, long spread pectoral 'wings' with rays
  eye(s,n[0]-f*12,by-32,3.2);LS(s,sol,[[n[0]-f*20,by-40],[n[0]-f*22,by-14]]);
  // the walking feeler rays under the chin
  for(var k=0;k<3;k++){var x=n[0]-f*(18+k*7);LS(s,sol,[[x,by-16],[x+f*4,by-6],[x+f*1,by+1]]);}
  LY(s,sol,fp.P,0);shY(s,sol,fp.P,by-50,by-34,1.6,f*20);
  [[-1,0.6],[1,0.4]].forEach(function(w){var root=lerp(n,t,0.35),tip1=[root[0]-f*50,root[1]+w[0]*34-10],tip2=[root[0]-f*20,root[1]+w[0]*44];var W=[root,tip1,[ (tip1[0]+tip2[0])/2-f*6,(tip1[1]+tip2[1])/2+w[0]*6],tip2];
    var ry=[];for(var i=0;i<8;i++){var q=lerp(tip1,tip2,i/7);ry.push(root,q);}LS(s,sol,ry);LS(s,sol,scallopOutline(quad(tip1,[(tip1[0]+tip2[0])/2-f*10,(tip1[1]+tip2[1])/2+w[0]*8],tip2,12)));LY(s,sol,W,0);});
  var tf=tailF(t,-f,-0.05,18);LY(s,sol,tf,1.3,90);
  LS(s,sol,spikes(fp.top.slice(6,18),2,5,1));
  // shells and a small crab on the sand
  LY(s,sol,EP(cx-f*110,by+18,7,4),1.2,0);LY(s,sol,[[cx+f*100,by+22],[cx+f*110,by+12],[cx+f*120,by+22]],1.2,90);
  return deep54(s,R,sol,by+4,RI(R,2,3));});

S('Tripod fish on the deep floor',['Standing on Three Rays','Facing the Current','Waiting in the Dark','Stilts on the Ooze','Four Thousand Metres Down'],function(R){
  var s=[],sol=[],f=f54(R),by=RR(R,160,166),cx=150+f*RR(R,-10,10),h=RR(R,50,56);
  // long slender body propped on two pelvic stilts and a tail stilt; feeler fins raised forward
  var n=[cx+f*56,by-h],t=[cx-f*48,by-h+4];var fp=fishP(n,t,RR(R,15,17),0.5);eye(s,n[0]-f*7,by-h-2,1.6);
  LS(s,sol,quad([n[0]-f*14,by-h-6],[n[0]+f*10,by-h-40],[n[0]+f*44,by-h-46],12));LS(s,sol,quad([n[0]-f*16,by-h-5],[n[0]+f*6,by-h-34],[n[0]+f*36,by-h-50],12));
  LY(s,sol,fp.P,0);shY(s,sol,fp.P,by-h+2,by-h+12,1.3,0);
  LS(s,sol,[[cx+f*16,by-h+8],[cx+f*22,by]]);LS(s,sol,[[cx+f*10,by-h+8],[cx+f*4,by]]);
  LS(s,sol,quad(t,[t[0]-f*20,t[1]+20],[t[0]-f*30,by],10));LY(s,sol,EP(t[0]-f*4,t[1]-6,8,4),0);
  LS(s,sol,spikes(fp.top.slice(8,22),2,3,1));
  // marine snow drifting down close to the fish, brittle stars and sea pens around
  for(var i=0;i<5;i++){var sx=cx-f*(70+i*24),sy=by+8+i*6;var st=[];for(var k=0;k<5;k++){var a=k*TAU/5+i;st.push([sx,sy],[sx+Math.cos(a)*10,sy+Math.sin(a)*5]);}st.push([sx,sy]);LS(s,sol,st);LY(s,sol,EP(sx,sy,2.5,1.5),0);}
  for(var j=0;j<5;j++){var px=cx+f*(66+j*18),pb=by+2;var P=lens([px,pb],[px+3,pb-30-j*6],4);LY(s,sol,P,0);LS(s,sol,comb(px-3,px+3,pb-6,-4,2));}
  return deep54(s,R,sol,by+2,0,0);});

S('Vampire squid in the deep',['Cloak of Webbing','Blue Eyes in the Dark','Drifting Like a Bell','Eight Arms, One Cape','Midnight Zone'],function(R){
  var s=[],sol=[],f=f54(R),cx=150+f*RR(R,-14,14),cy=RR(R,78,86),r=RR(R,26,30);
  // mantle with its two ear-like fins, large eyes
  var M=blob([[cx-r*0.7,cy],[cx-r*0.8,cy-r*0.9],[cx,cy-r*1.6],[cx+r*0.8,cy-r*0.9],[cx+r*0.7,cy]],6);
  eye(s,cx-r*0.38,cy-r*0.1,4.4);eye(s,cx+r*0.38,cy-r*0.1,4.4);LY(s,sol,EP(cx-r*0.38,cy-r*0.1,6.5,6),0);LY(s,sol,EP(cx+r*0.38,cy-r*0.1,6.5,6),0);
  [-1,1].forEach(function(d){LY(s,sol,EP(cx+d*r*0.95,cy-r*1.05,r*0.35,r*0.22),1.3,d*40);});
  LY(s,sol,M,0);shY(s,sol,M,cy-r*1.6,cy-r*0.9,1.6,f*30);
  // the umbrella of webbed arms spread wide with rows of cirri, arm tips dark
  var n=8,tips=[];for(var i=0;i<n;i++){var a=PI*0.05+i*PI*0.9/(n-1);tips.push([cx+Math.cos(a)*r*3.4,cy+Math.sin(a)*r*2.6+r*0.2]);}
  tips.forEach(function(p,i){LS(s,sol,(spikes(quad([cx,cy+r*0.2],[(cx+p[0])/2,(cy+p[1])/2+6],p,14),2,3,i%2?1:-1)));LY(s,sol,EP(p[0],p[1],3,3),1,0);});
  var web=[[cx,cy]];tips.forEach(function(p,i){if(i)web=web.concat(quad(tips[i-1],[(tips[i-1][0]+p[0])/2,(tips[i-1][1]+p[1])/2-10],p,8).slice(1));else web.push(p);});web.push([cx,cy]);
  var wr=[];for(var k=0;k<10;k++){var rr=r*(1+k*0.26);wr.push(arc(cx,cy+r*0.2,rr*1.2,rr*0.92,PI*0.05,PI*0.95));}clipIn(s,[serp(wr)],web,sol.slice());LY(s,sol,web,0);
  // faint glow spots and drifting marine snow touching the water lines
  var bg=[];var w=[];for(var yy=8;yy<194;yy+=RR(R,5,5.6))w.push(wave(4,296,yy,0.8,RR(R,40,60),R()*6));bg.push(serp(w));behind(s,bg,sol);return s;});

S('Godwit on the mudflats',['Probing the Tide Line','Long Bill, Slight Upturn','Autumn Passage','Wet Mud Shine','Feeding Before the Flood'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,138,144),x=150+f*RR(R,-20,0),sz=RR(R,26,29);
  wader52(s,sol,R,x,gy+22,sz,f,{leg:1.4,bl:1.5,droop:-0.15,ny:1.0,hx:1.2,wg:2.2});
  // the bill's reflection and footprints in the mud, a second godwit further off
  LS(s,sol,wave(x-f*40,x+f*60,gy+30,1,10,0));
  var x2=x-f*RR(R,96,110);wader52(s,sol,R,x2,gy+4,sz*0.55,f,{leg:1.4,bl:1.6,droop:0.35,ny:0.6,hx:1.3,wg:1.8});
  for(var i=0;i<4;i++){var px=x+f*(50+i*14),py=gy+36+i*4;LS(s,sol,[[px-3,py+3],[px,py],[px+3,py+3]]);LS(s,sol,[[px,py],[px,py-3]]);}
  return flats54(s,R,sol,gy);});

S('Sarus cranes in a wetland',['Tallest of the Flying Birds','Red Heads Above the Reeds','The Pair Dances','Monsoon Pools','Trumpeting at Dusk'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,168,174),sz=RR(R,24,27);
  // two tall cranes, one with wings lifted in display
  var x1=150+f*RR(R,20,34),x2=150-f*RR(R,40,54);
  wader52(s,sol,R,x1,gy,sz,-f,{leg:2.4,bl:0.9,ny:2.2,hx:0.8,hg:1.2,ng:1.6,wg:2.4});
  var wb=gy-sz*3.2;var W=[[x2,wb],[x2-f*sz*2.4,wb-sz*2.2],[x2-f*sz*3,wb-sz*1.2],[x2-f*sz*1.6,wb+sz*0.2]];LS(s,sol,fan([x2,wb],quad(W[1],[x2-f*sz*3.4,wb-sz*1.8],W[3],10),1,0.9));LY(s,sol,W,0);
  wader52(s,sol,R,x2,gy+6,sz*0.95,f,{leg:2.4,bl:0.9,ny:2.4,hx:0.9,hg:1.2,ng:1.6,wg:2.4});
  // reeds and a shallow pool with ripples
  var bg=[];for(var k=0;k<14;k++){var rx=RR(R,6,294),rh=RR(R,20,46);bg.push(quad([rx,gy],[rx+RR(R,-4,4),gy-rh*0.6],[rx+RR(R,-8,8),gy-rh],6));}
  bg.push(tufts(4,296,gy,8,R));var r=[];for(var y=gy+5;y<196;y+=RR(R,6,7))r.push(wave(4,296,y,1.1,RR(R,20,30),R()*6));bg.push(serp(r));
  hills(bg,R,gy-4,RR(R,10,16),4.5);return fin(s,R,bg,sol,gy-5);});

S('Adjutant stork on a rooftop',['Bald Head, Big Bill','Sentinel on the Tiles','Pouch at the Throat','City Scavenger','Shoulders Hunched Grey'],function(R){
  var s=[],sol=[],f=f54(R),ry=RR(R,132,138),x=150+f*RR(R,-10,10),sz=RR(R,26,29);
  // hunched stork: huge wedge bill, bare head, hanging pouch, stilt legs on the ridge
  var hc=[x+f*sz*0.9,ry-sz*4.0];var bill=[[hc[0]+f*4,hc[1]-6],[hc[0]+f*sz*2.1,hc[1]+sz*0.8],[hc[0]+f*4,hc[1]+7]];LS(s,sol,[[hc[0]+f*6,hc[1]],[hc[0]+f*sz*1.8,hc[1]+sz*0.7]]);LY(s,sol,bill,0);
  eye(s,hc[0],hc[1]-2,1.6);LY(s,sol,EP(hc[0],hc[1],7,6.5),0);
  var pouch=blob([[x+f*sz*0.5,ry-sz*3.3],[x+f*sz*0.9,ry-sz*2.9],[x+f*sz*0.7,ry-sz*2.2],[x+f*sz*0.3,ry-sz*2.6]],4);LY(s,sol,pouch,0);
  LY(s,sol,strip45([hc[0]-f*2,hc[1]+5],[x+f*sz*0.4,ry-sz*2.8],4,6),0);
  var ruff=scallop(x+f*sz*0.1,ry-sz*2.8,sz*0.5,sz*0.3,10,0.25);ruff.pop();LY(s,sol,ruff,0);
  var body=blob([[x+f*sz*0.7,ry-sz*2.5],[x,ry-sz*2.8],[x-f*sz*1.2,ry-sz*2.3],[x-f*sz*1.5,ry-sz*1.4],[x-f*sz*0.6,ry-sz*1.2],[x+f*sz*0.6,ry-sz*1.6]],5);
  var wing=blob([[x+f*sz*0.5,ry-sz*2.4],[x-f*sz*1.0,ry-sz*2.3],[x-f*sz*1.7,ry-sz*1.2],[x-f*sz*0.5,ry-sz*1.3]],4);LY(s,sol,wing,2.2,f*40);LY(s,sol,body,0);
  lg(s,sol,x-f*sz*0.1,ry-sz*1.3,ry-2,1.6,f*3,0);lg(s,sol,x+f*sz*0.3,ry-sz*1.3,ry-2,1.6,f*5,0);
  // tiled ridge and roof slope, a chimney pot, wires and town roofs behind
  var rf=[[4,ry],[296,ry],[296,196],[4,196]];tiles54(s,sol,R,rf,ry+4,196,6);LY(s,sol,RP(4,ry-3,296,ry+2),1.2,0);
  var cx=x-f*RR(R,90,110);LY(s,sol,RP(cx-8,ry-34,cx+8,ry-3),0);LS(s,sol,brickS(cx-8,ry-34,cx+8,ry-3,8,5));
  var bg=[];for(var k=0;k<6;k++){var bx=4+k*50,bh=RR(R,20,40);bg.push([[bx,ry],[bx,ry-bh],[bx+25,ry-bh-12],[bx+50,ry-bh],[bx+50,ry]]);}bg.push(quad([4,ry-60],[150,ry-44],[296,ry-64],20));return fin(s,R,bg,sol,ry-3);});

S('Razorbill on a ledge',['Black Back, White Front','Blade of a Bill','Colony Above the Swell','Standing Upright','Salt Spray Ledge'],function(R){
  var s=[],sol=[],f=f54(R),ly=RR(R,128,134),x=150+f*RR(R,-6,6),sz=RR(R,30,33);
  // upright auk: dark back and head, white breast, deep bill with a white stripe
  var hc=[x+f*sz*0.15,ly-sz*2.6];var bill=[[hc[0]+f*sz*0.35,hc[1]-sz*0.18],[hc[0]+f*sz*1.1,hc[1]+sz*0.05],[hc[0]+f*sz*0.35,hc[1]+sz*0.28]];LS(s,sol,[[hc[0]+f*sz*0.7,hc[1]-sz*0.1],[hc[0]+f*sz*0.7,hc[1]+sz*0.2]]);LY(s,sol,bill,1,90);
  LS(s,sol,[[hc[0]-f*sz*0.05,hc[1]-sz*0.12],[hc[0]+f*sz*0.32,hc[1]-sz*0.15]]);eye(s,hc[0]+f*sz*0.05,hc[1]-sz*0.02,1.6);
  var H0=EP(hc[0],hc[1],sz*0.38,sz*0.34);LY(s,sol,H0,1.3,0);
  var breast=blob([[x+f*sz*0.35,ly-sz*2.2],[x+f*sz*0.55,ly-sz*1.2],[x+f*sz*0.25,ly-sz*0.2],[x-f*sz*0.1,ly-sz*0.4],[x,ly-sz*1.6]],5);LY(s,sol,breast,0);
  var back=blob([[x+f*sz*0.35,ly-sz*2.3],[x-f*sz*0.35,ly-sz*2.3],[x-f*sz*0.6,ly-sz*1.2],[x-f*sz*0.7,ly],[x+f*sz*0.1,ly-sz*0.2],[x+f*sz*0.5,ly-sz*1.2]],5);LY(s,sol,back,1.3,f*30);
  LS(s,sol,[[x-f*sz*0.5,ly-sz*1.5],[x-f*sz*0.3,ly-sz*0.5]]);LY(s,sol,[[x,ly],[x+f*sz*0.5,ly+2],[x+f*sz*0.1,ly-3]],0);
  // a second bird behind, the rock ledge with strata and guano streaks, sea below
  var x2=x-f*RR(R,70,80);LY(s,sol,blob([[x2,ly-sz*1.5],[x2+f*sz*0.4,ly-sz*0.8],[x2,ly-sz*0.05],[x2-f*sz*0.4,ly-sz*0.8]],5),1.4,f*30);LY(s,sol,EP(x2,ly-sz*1.7,sz*0.25,sz*0.22),1.3,0);
  var L=[[4,ly],[296,ly-RR(R,2,6)],[296,196],[4,196]];var st=[];for(var y=ly+6;y<196;y+=RR(R,6,8))st.push(wave(4,296,y,1.6,RR(R,30,50),R()*6));clipIn(s,[serp(st)],L,sol.slice());
  for(var k=0;k<4;k++){var gx=RR(R,20,280);LS(s,sol,[[gx,ly],[gx+RR(R,-3,3),ly+RR(R,14,26)]]);}LY(s,sol,L,0);
  var bg=[];bg.push([[4,ly-40],[296,ly-40]]);bg.push(waterS(R,4,296,ly-36,ly-2,5,1));return fin(s,R,bg,sol,ly-41);});

S('Tody on a twig',['Tiny Green, Red Throat','Caribbean Jewel','Flat Bill Pointing Up','Perched in the Shade','Smallest on the Branch'],function(R){
  var s=[],sol=[],f=f54(R),bx=150+f*RR(R,-10,10),by=RR(R,124,130),sz=RR(R,32,35);
  // plump little bird with a long flat bill, red throat patch, short tail
  var hc=[bx+f*sz*0.55,by-sz*1.9];var bill=[[hc[0]+f*sz*0.35,hc[1]-3],[hc[0]+f*sz*1.5,hc[1]+sz*0.05],[hc[0]+f*sz*0.35,hc[1]+5]];LY(s,sol,bill,0);
  eye(s,hc[0]+f*sz*0.12,hc[1]-3,2.4);var thr=blob([[hc[0]+f*sz*0.3,hc[1]+5],[hc[0]+f*sz*0.1,hc[1]+sz*0.5],[hc[0]-f*sz*0.1,hc[1]+sz*0.2]],4);LY(s,sol,thr,1.1,0);
  var H0=EP(hc[0],hc[1],sz*0.45,sz*0.42);LY(s,sol,H0,1.6,f*60);
  var body=blob([[bx+f*sz*0.6,by-sz*1.5],[bx+f*sz*0.5,by-sz*0.6],[bx,by-sz*0.2],[bx-f*sz*0.8,by-sz*0.6],[bx-f*sz*0.7,by-sz*1.4],[bx,by-sz*1.8]],5);
  var wing=blob([[bx+f*sz*0.3,by-sz*1.5],[bx-f*sz*0.8,by-sz*1.3],[bx-f*sz*1.1,by-sz*0.7],[bx-f*sz*0.2,by-sz*0.7]],4);LY(s,sol,wing,1.8,f*40);LY(s,sol,body,0);shY(s,sol,body,by-sz*0.7,by,1.4,f*-20);
  LY(s,sol,[[bx-f*sz*0.7,by-sz*0.8],[bx-f*sz*1.5,by-sz*0.3],[bx-f*sz*1.3,by-sz*0.1],[bx-f*sz*0.6,by-sz*0.6]],1.4,0);
  LS(s,sol,[[bx,by-sz*0.2],[bx,by]]);LS(s,sol,[[bx+f*5,by-sz*0.2],[bx+f*5,by]]);
  // twig with leaves, a second branch and tropical leaves behind
  branch47(s,sol,R,[4,by+6],[296,by-6],5,3,0);for(var k=0;k<5;k++){var p=[30+k*60,by+4-k*2.4];leafL(s,sol,p,[p[0]+RR(R,14,22),p[1]+RR(R,14,24)],5,2);}
  var bg=[];bg.push(rows(4,296,8,194,RR(R,5.5,6.5)));behind(s,bg,sol);return s;});

S('Skink on a warm rock',['Basking at Noon','Glossy Scales','Stripes to the Tail','Still Until It Isn\'t','Sun on Granite'],function(R){
  var s=[],sol=[],f=f54(R),ry=RR(R,118,124),cx=150+f*RR(R,-10,10);
  // long glossy body with stripes, a tapering tail curving off the rock, small splayed legs
  var sp=curve([[cx+f*70,ry-6],[cx+f*30,ry-10],[cx-f*20,ry-8],[cx-f*70,ry-2],[cx-f*110,ry+18],[cx-f*120,ry+40]],8);
  var T=tube(sp,function(u){return u<0.08?4+u*80:Math.max(0.8,10*(1-Math.pow(u,0.8)));});
  [0.18,0.45].forEach(function(u){var i=Math.round(u*(sp.length-1)),p=sp[i];[-1,1].forEach(function(d){LS(s,sol,[[p[0],p[1]],[p[0]+f*8,p[1]+d*14],[p[0]+f*14,p[1]+d*16]]);LS(s,sol,[[p[0]+f*8,p[1]+d*14],[p[0]+f*10,p[1]+d*19]]);});});
  eye(s,cx+f*66,ry-9,1.6);LS(s,sol,sp.slice(4,Math.round(sp.length*0.7)).map(function(p){return [p[0],p[1]-3];}));LS(s,sol,sp.slice(4,Math.round(sp.length*0.7)).map(function(p){return [p[0],p[1]+3];}));
  var sc=[];for(var i=3;i<sp.length*0.8;i+=2){var p=sp[i];sc.push([p[0],p[1]-6],[p[0]-f*2,p[1]+6]);}clipIn(s,[sc],T.P,sol.slice());LY(s,sol,T.P,0);
  // the granite boulder with crystals and lichen spots, rocks behind
  var B=blob([[10,196],[20,ry+10],[80,ry-2],[180,ry-8],[270,ry+4],[292,196]],6);for(var k=0;k<10;k++){var lx=RR(R,30,270),ly=RR(R,ry+14,186);LY(s,sol,scallop(lx,ly,5,3,7,0.2).slice(0,-1),0);}
  shY(s,sol,B,ry+30,196,3,f*20);LY(s,sol,B,0);
  var bg=[];rocks(bg,[],R,4,296,ry+20,40,4);bg.push(tufts(4,296,ry+20,8,R));return fin(s,R,bg,sol,ry+19);});

S('Lantern bug on a trunk',['Long Painted Snout','Bark and Spots','Lanternfly at Rest','Wings Like Batik','Night Forest Visitor'],function(R){
  var s=[],sol=[],f=f54(R),cx=150+f*RR(R,-6,6),cy=RR(R,104,110),a=RR(R,-0.2,0.2);
  // long upturned snout, spotted forewings, eyes, legs gripping the bark
  var sn=strip45([cx+f*28,cy-6],[cx+f*96,cy-40],7,3);ticks53(s,sol,sn,[cx+f*36,cy-10],[cx+f*90,cy-38],10,4);LY(s,sol,sn,0);LY(s,sol,EP(cx+f*96,cy-40,4,4),1,0);
  eye(s,cx+f*26,cy-12,2.6);eye(s,cx+f*26,cy+2,2.6);LY(s,sol,EP(cx+f*20,cy-5,10,12),0);
  var fw=blob([[cx+f*12,cy-16],[cx-f*40,cy-34],[cx-f*90,cy-20],[cx-f*96,cy-2],[cx-f*40,cy+4],[cx+f*12,cy+4]],5);
  for(var k=0;k<7;k++){var p=[cx-f*RR(R,0,82),cy-RR(R,2,26)];LY(s,sol,EP(p[0],p[1],RR(R,3,5),RR(R,2.4,4)),1,0);}
  LS(s,sol,curve([[cx+f*8,cy-6],[cx-f*40,cy-16],[cx-f*86,cy-10]],6));LY(s,sol,fw,0);
  var hw=blob([[cx-f*30,cy+2],[cx-f*86,cy+6],[cx-f*90,cy+26],[cx-f*40,cy+24]],5);LY(s,sol,hw,1.4,f*20);
  [[10,18],[0,20],[-12,20]].forEach(function(l){LS(s,sol,[[cx+f*l[0],cy+6],[cx+f*(l[0]+6),cy+l[1]],[cx+f*(l[0]+14),cy+l[1]+6]]);});
  // the tree trunk: deep vertical bark furrows
  var bk=[];for(var x=4;x<=296;x+=RR(R,4.5,6)){var pts=[];for(var y=4;y<=196;y+=8)pts.push([x+RR(R,-2,2),y]);bk.push(pts);}behind(s,[serp(bk)],sol);
  var cr=[];for(var y2=10;y2<196;y2+=RR(R,14,20)){var xx=RR(R,4,260);cr.push([[xx,y2],[xx+RR(R,10,30),y2+2]]);}behind(s,cr,sol);return s;});

S('Owlfly on a grass stem',['Clubbed Antennae','Not a Dragonfly','Wings Held Like a Tent','Dusk Meadow','Still on the Stalk'],function(R){
  var s=[],sol=[],f=f54(R),sx=150-f*RR(R,20,30),cy=RR(R,88,96);
  // grass stem with seed head
  LS(s,sol,quad([sx,196],[sx-f*4,cy+40],[sx,cy-50],14));var sh=raceme(sx,cy-90,40,4,R);LY(s,sol,sh.slice(0,-1),0);
  // the owlfly clinging: long abdomen along the stem, big eyes, long clubbed antennae
  var hd=[sx+f*6,cy-34];eye(s,hd[0]+f*2,hd[1]-2,3);LY(s,sol,EP(hd[0],hd[1],6,6),0);
  [-1,1].forEach(function(d){var e=[hd[0]+f*60,hd[1]-30+d*10];LS(s,sol,quad(hd,[hd[0]+f*30,hd[1]-34+d*6],e,12));LY(s,sol,EP(e[0],e[1],3.6,2.6),1,0);});
  var ab=strip45([sx+f*4,cy-26],[sx+f*4,cy+54],5,2.6);ticks53(s,sol,ab,[sx+f*4,cy-20],[sx+f*4,cy+50],12,3);LY(s,sol,ab,0);
  // wings held roof-wise out to the side with a vein net
  [[1,-0.3],[1,0.25]].forEach(function(w,i){var root=[sx+f*8,cy-24+i*6],tip=[root[0]+f*110,root[1]+w[1]*100+40];var Wp=lens(root,tip,9-i);var vn=[];for(var t=0.15;t<0.95;t+=0.1){var q=lerp(root,tip,t);vn.push([q[0]-2,q[1]-8],[q[0]+2,q[1]+8]);}clipIn(s,[vn],Wp,sol.slice());LS(s,sol,[root,tip]);LY(s,sol,Wp,0);});
  [[-6,10],[-4,16],[-2,22]].forEach(function(l){LS(s,sol,[[sx+f*4,cy-20+l[1]],[sx-f*6,cy-20+l[1]+4]]);});
  // meadow grasses and seed heads
  var bg=[];for(var k=0;k<10;k++){var gx=RR(R,4,296),gh=RR(R,50,120);bg.push(quad([gx,196],[gx+RR(R,-10,10),196-gh*0.6],[gx+RR(R,-20,20),196-gh],8));}
  bg.push(tufts(4,296,196,20,R));return fin(s,R,bg,sol,194);});

S('Candelabra tree on a hillside',['Euphorbia on the Slope','Arms Raised Together','Thorny Ridges','Dry Season Sentinel','A Tree Like a Lamp'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,168,174),cx=150+f*RR(R,-12,12),tb=gy,tt=gy-RR(R,40,46);
  // many upturned ribbed arms branching from a short trunk, rising into a rounded crown
  var arms=RI(R,7,9);for(var i=0;i<arms;i++){var t=i/(arms-1),bx=cx+(t-0.5)*RR(R,24,30),h=RR(R,72,96)-Math.abs(t-0.5)*40;var ox=(t-0.5)*RR(R,140,170);
    var pts=[[bx,tt],[bx+ox*0.55,tt-6],[cx+ox,tt-16],[cx+ox,tt-h]];var c=curve(pts,6);var T=tube(c,function(u){return 6.5;});
    var rb=[];for(var k=0;k<c.length;k+=3){rb.push([c[k][0]-2,c[k][1]]);rb.push([c[k][0]+2,c[k][1]]);}clipIn(s,[rb],T.P,sol.slice());LS(s,sol,c);LY(s,sol,T.P,0);}
  var tr=RP(cx-9,tt,cx+9,tb);LS(s,sol,zz(cx-8,cx+8,tt+2,tb-2,3));LY(s,sol,tr,0);
  // rocks and dry grass, acacias and the slope
  rocks(s,sol,R,cx+f*60,cx+f*130,gy+6,20,3);
  var bg=[];gnd(bg,R,gy);acacia(bg,cx-f*110,gy-4,14);hills(bg,R,gy-2,RR(R,30,44),4);bg.push(tufts(4,296,gy,7,R));return fin(s,R,bg,sol,gy-3);});

S('Silk floss tree in bloom',['Pink Over the Plaza','Thorns on a Green Trunk','Pods of Kapok','Bottle-Bellied','Petals on the Path'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,176,182),cx=150+f*RR(R,-10,10);
  // crown of five-petalled flowers scattered over leafy masses
  var fl=[];for(var i=0;i<7;i++){var a=PI+i*PI/6,rr=RR(R,0.6,0.95);fl.push([cx+Math.cos(a)*110*rr,80+Math.sin(a)*60*rr]);}
  fl.forEach(function(p){var P=[];for(var k=0;k<10;k++){var a=k*PI/5,r=k%2?3:8;P.push([p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r]);}LS(s,sol,spokes52(p[0],p[1],3,3,5,0,0.3));LY(s,sol,P,0);});
  for(var j=0;j<5;j++){var c=[cx+(j-2)*42,RR(R,44,70)];LY(s,sol,scallop(c[0],c[1],RR(R,34,40),RR(R,22,28),RI(R,9,12),0.14).slice(0,-1),3,RR(R,30,60));}
  // branches up from a bulging, thorn-studded trunk
  [-1,-0.4,0.4,1].forEach(function(d){LY(s,sol,strip45([cx+d*8,gy-66],[cx+d*70,80],5,2.5),0);});
  var tr=blob([[cx-10,gy-70],[cx-22,gy-30],[cx-18,gy],[cx+18,gy],[cx+22,gy-30],[cx+10,gy-70]],5);
  for(var k2=0;k2<10;k2++){var tx=cx+RR(R,-14,14),ty=RR(R,gy-62,gy-6);LY(s,sol,[[tx-2.5,ty+2],[tx,ty-3],[tx+2.5,ty+2]],0);}
  shX(s,sol,tr,cx+f*6,cx+f*24,1.6,90);LY(s,sol,tr,0);
  // fallen petals on the path, a bench
  for(var p2=0;p2<6;p2++)LY(s,sol,EP(RR(R,20,280),RR(R,gy+6,192),3,1.6),0);
  var bx=cx-f*90;LY(s,sol,RP(bx-24,gy-14,bx+24,gy-11),0);LY(s,sol,RP(bx-24,gy-26,bx+24,gy-22),0);legsR(s,sol,[bx-20,bx+20],gy-11,gy,1.5,0);
  var bg=[];cobbles(s,R,gy,sol);return fin(s,R,bg,sol,gy-1);});

S('Rain tree over a pasture',['Umbrella of Shade','Leaves Fold Before Rain','Cattle Come at Noon','Wide as the Field','Epiphytes on Every Limb'],function(R){
  var s=[],sol=[],f=f54(R),gy=RR(R,160,166),cx=150+f*RR(R,-10,10),ct=RR(R,34,40),cb=ct+RR(R,44,50);
  // the huge flat-topped dome of foliage, almost the width of the picture
  var C=[[6,cb]].concat(cubic([6,cb],[20,ct-10],[280,ct-10],[294,cb],30)).concat([[294,cb]]);
  var lv=scallopRows(8,292,cb-6,cb,10,5);LS(s,sol,lv);var sh=[];H(sh,C,3,f*15);clipIn(s,sh,C,sol.slice());LY(s,sol,C,0);
  // spreading limbs with ferns perched on them, short massive trunk
  [[-1,0.9],[-0.5,0.55],[0.5,0.6],[1,0.92]].forEach(function(d){var e=[cx+d[0]*130*d[1],cb-2];var L=strip45([cx+d[0]*8,gy-50],e,7,3);LY(s,sol,L,0);
    var m=lerp([cx,gy-50],e,0.6);LS(s,sol,fan([m[0],m[1]-2],arc(m[0],m[1]-2,10,8,PI*1.1,PI*1.9),1,0.95));});
  var T=blob([[cx-14,gy-56],[cx-20,gy-10],[cx-30,gy],[cx+30,gy],[cx+20,gy-10],[cx+14,gy-56]],5);shX(s,sol,T,cx+f*4,cx+f*30,1.8,90);LY(s,sol,T,0);
  // a cow resting in the shade and a fence line
  var kx=cx+f*RR(R,60,80);LY(s,sol,blob([[kx-22,gy+8],[kx-20,gy-6],[kx+14,gy-8],[kx+22,gy+8]],5),0);LY(s,sol,EP(kx+f*26,gy-2,7,6),0);LY(s,sol,[[kx+f*24,gy-8],[kx+f*30,gy-14],[kx+f*28,gy-6]],0);
  var bg=[];gnd(bg,R,gy);bg.push(comb(4,296,gy-2,14,12));bg.push([[4,gy-10],[296,gy-10]]);hills(bg,R,gy-4,RR(R,10,16),4.5);return fin(s,R,bg,sol,gy-5);});

S('Passion flower on a trellis',['Crown of Filaments','Tendrils Reaching','Ten Petals, Five Stamens','Wall in Late Summer','Fruit to Follow'],function(R){
  var s=[],sol=[],f=f54(R),cx=150+f*RR(R,-20,-6),cy=RR(R,92,100),r=RR(R,46,50);
  // the big flower: three-part stigma, five stamens, ring of wavy filaments, ten petals
  LS(s,sol,spokes52(cx,cy,10,10,3,-PI/2,0.2));LY(s,sol,EP(cx,cy,4,4),0);
  for(var k=0;k<5;k++){var a=k*TAU/5;var e=[cx+Math.cos(a)*14,cy+Math.sin(a)*14];LS(s,sol,[[cx,cy],e]);LY(s,sol,EP(e[0],e[1],4,2.2),0);}
  var fil=[];for(var i=0;i<60;i++){var a2=i*TAU/60,r0=r*0.34,r1=r*0.78+(i%2)*3;fil.push([cx+Math.cos(a2)*r0,cy+Math.sin(a2)*r0],[cx+Math.cos(a2+0.05)*r1,cy+Math.sin(a2+0.05)*r1]);}LS(s,sol,fil);
  LY(s,sol,EP(cx,cy,r*0.34,r*0.34),0);LS(s,sol,circle(cx,cy,r*0.5));
  for(var p=0;p<10;p++){var a3=p*TAU/10+0.3;var tip=[cx+Math.cos(a3)*r,cy+Math.sin(a3)*r];LY(s,sol,lens([cx,cy],tip,8),0);}
  // a bud, three-lobed leaves, curling tendrils on the vine
  var bd=[cx+f*96,cy-40];LY(s,sol,EP(bd[0],bd[1],7,12),1.2,0);LS(s,sol,[[bd[0],bd[1]+12],[bd[0]-f*10,bd[1]+40]]);
  var vn=[[4,cy+70],[cx-f*20,cy+40],[cx+f*60,cy+20],[cx+f*130,cy-10],[296,cy-60]];vine(s,vn,R);
  for(var l=0;l<4;l++){var lp=[cx+f*(40+l*36),cy+26-l*16];var L3=[];for(var q=0;q<3;q++){var a4=-PI/2+(q-1)*0.8;L3.push(lens(lp,[lp[0]+Math.cos(a4)*22,lp[1]+Math.sin(a4)*22],6));}L3.forEach(function(P){LY(s,sol,P,1.4,60);});}
  // the trellis and the wall behind
  var bg=[];lattice(bg,RP(4,4,296,196),RR(R,20,24));bg.push(brickS(4,4,296,196,30,12));behind(s,bg,sol);return s;});

// ---- batch 54 chunk C: instruments, food, instruments of science, games ----
// lute-family body: pear/round bowl from neck joint n toward the tail, width w
function bowl54(cx,cy,rx,ry,f,k){var p=[];for(var i=0;i<=40;i++){var a=i/40*TAU,x=Math.cos(a),y=Math.sin(a);var sq=x*f<0?1:(k||0.75);p.push([cx+x*rx*(x*f>0?1:1)*(x*f>0?sq:1),cy+y*ry*(x*f>0?0.75+0.25*(1-x*f):1)]);}p.pop();return p;}
// plucked instrument lying on the table, tail toward -f, neck toward +f
function lute54(s,sol,R,f,cx,cy,rx,ry,L,nw,frets,pegs,round){
  var hd=[cx+f*(rx*0.6+L),cy-L*0.18];var nk=strip45([cx+f*rx*0.6,cy],hd,nw,nw*0.8);
  for(var k=0;k<pegs;k++){var p=lerp(hd,[hd[0]+f*24,hd[1]-6],0.2+k*0.8/pegs);LS(s,sol,[[p[0],p[1]-3],[p[0],p[1]-9]]);LY(s,sol,EP(p[0],p[1]-10,2.2,2.2),0);}
  LY(s,sol,strip45(hd,[hd[0]+f*24,hd[1]-6],nw*0.9,nw*0.6),0);
  strings46(s,sol,[cx-f*rx*0.6,cy-3],[cx-f*rx*0.6,cy+3],[hd[0],hd[1]-2],[hd[0],hd[1]+2],4);
  LY(s,sol,RP(cx-f*rx*0.62-2,cy-6,cx-f*rx*0.62+2,cy+6),0);
  if(frets)ticks53(s,sol,nk,lerp([cx+f*rx*0.6,cy],hd,0.06),lerp([cx+f*rx*0.6,cy],hd,0.95),frets,nw+1);LY(s,sol,nk,0);
  if(round){LY(s,sol,EP(cx+f*rx*0.15,cy,rx*0.2,rx*0.2),0);}else{LS(s,sol,circle(cx+f*rx*0.2,cy,rx*0.18));}
  var B=round?EP(cx,cy,rx,ry):blob([[cx+f*rx,cy],[cx+f*rx*0.5,cy-ry*0.8],[cx-f*rx*0.2,cy-ry],[cx-f*rx,cy-ry*0.6],[cx-f*rx*1.05,cy],[cx-f*rx,cy+ry*0.6],[cx-f*rx*0.2,cy+ry],[cx+f*rx*0.5,cy+ry*0.8]],5);
  shY(s,sol,B,cy+ry*0.35,cy+ry,1.6,f*20);LY(s,sol,B,0);return B;}
// steam wisps rising from (x,y)
function steam54(s,sol,x,y,h){LS(s,sol,strand52(x,y-h,y,2.6,x));}

S('Cuatro on a chair',['Four Strings, Llanero Night','Joropo Rhythm Waiting','Small Guitar, Big Sound','Tuned for the Harp','Rush Seat, Cedar Top'],function(R){
  var s=[],sol=[],f=f54(R),fy=RR(R,176,182),cx=150+f*RR(R,-10,10),seat=fy-RR(R,58,64);
  // the cuatro leaning upright against the chair back
  var ic=[cx+f*6,seat-6];var nk=strip45([ic[0],ic[1]-34],[ic[0]+f*10,ic[1]-118],5,4.2);
  LY(s,sol,strip45([ic[0]+f*10,ic[1]-118],[ic[0]+f*12,ic[1]-140],5,4),0);for(var k=0;k<4;k++){var y=ic[1]-122-k*5;LY(s,sol,EP(ic[0]+f*11+f*7,y,2,2),0);}
  strings46(s,sol,[ic[0]-4,ic[1]+20],[ic[0]+4,ic[1]+20],[ic[0]+f*10-3,ic[1]-118],[ic[0]+f*10+3,ic[1]-118],4);LY(s,sol,RP(ic[0]-8,ic[1]+18,ic[0]+8,ic[1]+22),0);
  ticks53(s,sol,nk,[ic[0]+f*1,ic[1]-38],[ic[0]+f*9,ic[1]-114],12,6);LY(s,sol,nk,0);
  LY(s,sol,EP(ic[0]+f*2,ic[1]-14,7,7),0);LS(s,sol,circle(ic[0]+f*2,ic[1]-14,10));
  var B=blob([[ic[0],ic[1]-38],[ic[0]+18,ic[1]-30],[ic[0]+15,ic[1]-10],[ic[0]+24,ic[1]+14],[ic[0]+16,ic[1]+32],[ic[0],ic[1]+36],[ic[0]-16,ic[1]+32],[ic[0]-24,ic[1]+14],[ic[0]-15,ic[1]-10],[ic[0]-18,ic[1]-30]],5);
  shX(s,sol,B,ic[0]+f*10,ic[0]+f*26,1.6,90);LY(s,sol,B,0);
  // the ladder-back chair with a woven rush seat
  var w=42;var S0=[[cx-w,seat],[cx+w,seat],[cx+w-6,seat+10],[cx-w+6,seat+10]];lat50(s,sol,S0,4);LY(s,sol,S0,0);
  [cx-w+4,cx+w-4].forEach(function(x){LY(s,sol,RP(x-3,seat-86,x+3,fy),0);LY(s,sol,EP(x,seat-88,4,4),0);});
  for(var r=0;r<3;r++)LY(s,sol,rrect(cx-w+6,seat-80+r*22,cx+w-6,seat-70+r*22,3),0);
  LY(s,sol,RP(cx-w+4,fy-24,cx+w-4,fy-21),0);
  // a hat hanging on the chair post, tiled floor and whitewashed wall
  var hx=cx-f*(w+4),hy=seat-70;LY(s,sol,EP(hx,hy+6,20,5),0);LY(s,sol,blob([[hx-10,hy+5],[hx-9,hy-10],[hx+9,hy-10],[hx+10,hy+5]],4),1.6,0);
  return room(s,R,fy,sol);});

S('Saz on a cushion',['Long Neck, Many Frets','Pear of Mulberry Wood','Ballad in the Evening','Plectrum of Cherry Bark','Tied Gut Frets'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,122,128),cx=150-f*RR(R,60,70),cy=ty+RR(R,4,8);
  lute54(s,sol,R,f,cx,cy,RR(R,36,40),RR(R,27,30),RR(R,140,150),4.5,RI(R,16,20),5,0);
  // the embroidered cushion with tassels under the bowl
  var C=blob([[cx-60,ty+30],[cx-64,ty+14],[cx-20,ty+8],[cx+50,ty+10],[cx+62,ty+22],[cx+58,ty+38],[cx-50,ty+40]],5);
  var em=[];for(var k=0;k<5;k++)em.push(zz(cx-54,cx+54,ty+14+k*5,ty+17+k*5,5));clipIn(s,[serp(em)],C,sol.slice());
  [[cx-62,ty+34],[cx+60,ty+32]].forEach(function(p){LS(s,sol,comb(p[0]-4,p[0]+4,p[1]+8,6,2));});LY(s,sol,C,0);
  // a glass of tea on a saucer
  var gx=cx+f*RR(R,160,176);LY(s,sol,EP(gx,ty+28,12,3),0);var G=[[gx-6,ty+26],[gx-8,ty+14],[gx-5,ty+6],[gx-7,ty-4],[gx+7,ty-4],[gx+5,ty+6],[gx+8,ty+14],[gx+6,ty+26]];shY(s,sol,G,ty+8,ty+26,1.4,0);LY(s,sol,G,0);steam54(s,sol,gx,ty-6,26);
  var t=[];tableS(t,R,ty+40,'none');behind(s,t,sol);var k2=[];lattice(k2,RP(4,4,296,ty+36),RR(R,14,18));behind(s,k2,sol);return s;});

S('Sanxian on a stand',['Three Strings, Snake Skin','Fretless and Long','Storyteller\'s Lute','Square Drum of a Body','Tea House Interval'],function(R){
  var s=[],sol=[],f=f54(R),fy=RR(R,176,182),cx=150+f*RR(R,-14,14),by=fy-RR(R,60,66);
  // rounded-square body with a skin face, long fretless neck rising, pegbox bent back
  var top=by-RR(R,118,124);var nk=strip45([cx,by-22],[cx+f*4,top],4.2,3.6);
  var hb=[[cx+f*4,top],[cx+f*10,top-20]];LY(s,sol,strip45(hb[0],hb[1],4,3),0);for(var k=0;k<3;k++){var p=lerp(hb[0],hb[1],0.3+k*0.3);LS(s,sol,[[p[0]-8,p[1]],[p[0]+8,p[1]]]);LY(s,sol,EP(p[0]-9,p[1],2,2),0);LY(s,sol,EP(p[0]+9,p[1],2,2),0);}
  strings46(s,sol,[cx-3,by+14],[cx+3,by+14],[cx+f*4-2,top],[cx+f*4+2,top],3);LY(s,sol,RP(cx-7,by+4,cx+7,by+7),0);LY(s,sol,nk,0);
  var face=rrect(cx-21,by-21,cx+21,by+21,9);var sk=[];for(var i=0;i<9;i++)sk.push(scallop(cx,by,20,20,12,0).slice(0,0));var sc=[];for(var y=by-18;y<by+18;y+=4){var r=[];for(var x=cx-18;x<cx+18;x+=4)r.push([x,y],[x+2,y+2],[x+4,y]);sc.push(r);}clipIn(s,[serp(sc)],face,sol.slice());LY(s,sol,face,0);
  var B=rrect(cx-26,by-26,cx+26,by+26,11);shX(s,sol,B,cx+f*14,cx+f*26,1.4,90);LY(s,sol,B,0);
  // the wooden stand, a fan and a teacup on a side table
  LY(s,sol,[[cx-30,by+26],[cx+30,by+26],[cx+34,by+32],[cx-34,by+32]],1.2,0);LY(s,sol,RP(cx-4,by+32,cx+4,fy-6),0);LY(s,sol,[[cx-30,fy],[cx,fy-8],[cx+30,fy]],0);
  var tx=cx-f*RR(R,88,98),th=fy-48;LY(s,sol,EP(tx,th-8,8,2.5),0);LY(s,sol,blob([[tx-8,th-8],[tx-6,th-1],[tx+6,th-1],[tx+8,th-8]],4),1.2,0);
  var fan=arc(tx+f*20,th-2,22,22,PI*1.1,PI*1.9);LS(s,sol,fan.reduce(function(a,p,i){if(i%3==0)a.push([tx+f*20,th-2],p);return a;},[]));LY(s,sol,[[tx+f*20,th-2]].concat(fan),0);
  LY(s,sol,RP(tx-24,th,tx+24,th+4),0);legsR(s,sol,[tx-20,tx+20],th+4,fy,2,0);
  return room(s,R,fy,sol);});

S('Güiro and scraper',['Gourd with Grooves','Rasp of the Rhythm','Son in the Kitchen','Scratch, Scratch, Tap','Two Finger Holes'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,130,136),cx=150-f*RR(R,6,16),cy=ty-RR(R,22,26),rx=RR(R,74,80),ry=RR(R,20,23);
  // the long gourd with carved ridges, finger holes, the wire scraper resting against it
  var sx=cx+f*RR(R,40,50);LY(s,sol,RP(sx-12,ty-4,sx+22,ty),0);for(var k=0;k<6;k++)LS(s,sol,[[sx-10+k*5,ty-4],[sx-10+k*5+f*26,ty-46]]);LY(s,sol,strip45([sx,ty-2],[sx+f*28,ty-52],3,2),0);
  var hx=cx-f*rx*0.3;LY(s,sol,EP(hx,cy-ry*0.2,4,3),1,0);LY(s,sol,EP(hx+f*12,cy-ry*0.3,4,3),1,0);
  var G=blob([[cx+f*rx,cy-ry*0.2],[cx+f*rx*0.6,cy-ry],[cx-f*rx*0.5,cy-ry*0.9],[cx-f*rx*1.05,cy-ry*0.2],[cx-f*rx*0.95,cy+ry*0.6],[cx,cy+ry],[cx+f*rx*0.7,cy+ry*0.6]],6);
  var gr=[];for(var x=cx-rx*0.6;x<cx+rx*0.6;x+=3.2)gr.push([[x,cy-ry],[x,cy+ry]]);clipIn(s,[serp(gr)],blob([[cx-rx*0.62,cy-ry],[cx+rx*0.62,cy-ry],[cx+rx*0.62,cy+ry],[cx-rx*0.62,cy+ry]],2),[EP(hx,cy-ry*0.2,4,3),EP(hx+f*12,cy-ry*0.3,4,3)]);
  LY(s,sol,EP(cx+f*rx*0.98,cy+ry*0.2,4,6),0);LY(s,sol,G,0);
  // maracas and a clave pair, tablecloth and wall
  var mx=cx-f*RR(R,100,110);LY(s,sol,EP(mx,ty-16,11,13),1.6,45);LY(s,sol,strip45([mx,ty-3],[mx+f*24,ty],2.4,2),0);
  LY(s,sol,strip45([cx-20,ty+6],[cx+50,ty+4],3,3),1,0);LY(s,sol,strip45([cx-10,ty+14],[cx+60,ty+12],3,3),1,0);
  return wallT(s,R,ty,sol);});

S('Idli steamer stack',['Four Trays of Dimples','Breakfast Is Steaming','Fermented Overnight','Coconut Chutney Aside','Soft as Cloud'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,132,138),cx=150+f*RR(R,-20,-6);
  // stack of round dimpled plates on a central rod, each holding white idlis
  LY(s,sol,EP(cx,ty-110,6,3),0);LY(s,sol,RP(cx-2,ty-110,cx+2,ty-16),0);
  for(var k=0;k<4;k++){var y=ty-24-k*22,r=RR(R,38,40);for(var i=-1;i<=1;i++)LY(s,sol,arc(cx+i*24,y-2,10,4,PI,TAU).concat([[cx+i*24+10,y-2]]),0);
    var P=[[cx-r,y],[cx+r,y]].concat(arc(cx,y,r,6,0,PI).slice(1));LS(s,sol,comb(cx-r+4,cx+r-4,y+3,-2,6));LY(s,sol,P,0);}
  // the pot below with handles
  var pot=[[cx-42,ty-16],[cx+42,ty-16],[cx+40,ty-2]].concat(arc(cx,ty-2,40,6,0,PI).slice(1));LS(s,sol,[[cx-50,ty-12],[cx-42,ty-12]]);LS(s,sol,[[cx+42,ty-12],[cx+50,ty-12]]);shX(s,sol,pot,cx+f*20,cx+f*42,1.6,90);LY(s,sol,pot,0);
  // a banana leaf with idlis, sambar and chutney bowls
  var lx=cx+f*RR(R,90,100);for(var j=0;j<3;j++)LY(s,sol,arc(lx-14+j*14,ty+6,8,4,PI,TAU).concat([[lx-6+j*14,ty+6]]),0);
  var L=lens([lx-40,ty+10],[lx+40,ty+6],12);LS(s,sol,[[lx-40,ty+10],[lx+40,ty+6]]);LY(s,sol,L,0);
  [[lx+f*10,ty-16],[lx-f*40,ty-20]].forEach(function(p,i){LY(s,sol,EP(p[0],p[1]-6,11,3),i?1.2:0,0);LY(s,sol,[[p[0]-11,p[1]-6]].concat(arc(p[0],p[1]-6,11,9,PI,0)).concat([[p[0]+11,p[1]-6]]),0);});
  steam54(s,sol,cx-16,ty-118,30);steam54(s,sol,cx+14,ty-118,26);
  return wallT(s,R,ty,sol);});

S('Momo steamer basket',['Pleats Pinched by Hand','Bamboo Lid Lifted','Twelve in a Ring','Chili Sauce Close By','Himalayan Supper'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,136,142),cx=150+f*RR(R,-16,-4),r=RR(R,70,76),ry=r*0.42,by=ty-12;
  // the open basket: rim seen from above, dumplings with pleated tops
  var pts=[];for(var i=0;i<9;i++){var a=i*TAU/9;pts.push([cx+Math.cos(a)*r*0.6,by-ry*0.9+Math.sin(a)*ry*0.55]);}pts.push([cx,by-ry*0.9]);
  pts.sort(function(a,b){return b[1]-a[1];}).forEach(function(p){var D=blob([[p[0]-13,p[1]+4],[p[0]-10,p[1]-6],[p[0],p[1]-12],[p[0]+10,p[1]-6],[p[0]+13,p[1]+4]],4);LS(s,sol,fan([p[0],p[1]-12],[[p[0]-8,p[1]-2],[p[0]-4,p[1]],[p[0],p[1]+1],[p[0]+4,p[1]],[p[0]+8,p[1]-2]],1,0.85));LY(s,sol,D,0);});
  LY(s,sol,EP(cx,by-ry*0.9,r*0.92,ry*0.86),0);LY(s,sol,EP(cx,by-ry*0.9,r,ry),0);
  var side=[[cx-r,by-ry*0.9],[cx-r,by]].concat(arc(cx,by,r,ry*0.55,PI,0).slice(1)).concat([[cx+r,by-ry*0.9]]);var sl=[];for(var x=cx-r;x<cx+r;x+=4)sl.push([[x,by-ry*0.9],[x,by+ry*0.6]]);clipIn(s,[serp(sl)],side,sol.slice());LS(s,sol,arc(cx,by-4,r,ry*0.55,0,PI));LY(s,sol,side,0);
  // the lid leaning behind, sauce bowl, chopsticks
  var lx=cx+f*RR(R,94,104);LY(s,sol,EP(lx,ty-4,14,4),0);LY(s,sol,[[lx-14,ty-4]].concat(arc(lx,ty-4,14,10,PI,0)).concat([[lx+14,ty-4]]),0);var sc=EP(lx,ty-4,10,2.4);LY(s,sol,sc,1,0);
  LY(s,sol,strip45([lx-24,ty+12],[lx+40,ty+4],1.6,1.2),0);LY(s,sol,strip45([lx-24,ty+16],[lx+40,ty+10],1.6,1.2),0);
  var L2=EP(cx-f*r*0.4,by-ry*2.9,r*0.8,ry*0.5);steam54(s,sol,cx-20,by-ry*1.3-20,40);steam54(s,sol,cx+20,by-ry*1.3-20,36);
  return wallT(s,R,ty,sol);});

S('Börek in a round tray',['Spiral of Filo','Cheese and Spinach','Cut in Wedges','Golden from the Oven','Sunday Morning Tray'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,138,144),cx=150+f*RR(R,-14,-2),cy=ty-24,r=RR(R,80,86),ry=r*0.38;
  // coiled pastry seen at an angle: a long spiral rope with flaky ticks, a cut wedge lifted
  var sp=spiral(cx,cy,2,r*0.88,RR(R,4.4,5),0).map(function(p){return [p[0],cy+(p[1]-cy)*ry/r];});
  var fl=[];for(var i=0;i<sp.length;i+=4){var p=sp[i];fl.push(p,[p[0]+1.5,p[1]-2]);}
  var w=[[cx,cy],[cx+f*r*0.95,cy-ry*0.2],[cx+f*r*0.75,cy+ry*0.65]];var W2=w.map(function(p){return [p[0]+f*18,p[1]-14];});
  LY(s,sol,W2.concat([[W2[2][0],W2[2][1]+8],[W2[1][0],W2[1][1]+8]]),0);LY(s,sol,W2,1.4,f*30);
  LY(s,sol,strip45([cx+f*r*0.5,cy-20],[cx+f*(r+40),cy-44],3,6),0);
  clipIn(s,[fl],EP(cx,cy,r,ry),sol.concat([w]));LS(s,sol,sp);
  // the copper tray rim, tray shadow and a glass of ayran
  LY(s,sol,EP(cx,cy,r,ry),0);LY(s,sol,EP(cx,cy+4,r+8,ry+5),0);var rim=[[cx-r-8,cy+4],[cx-r-8,cy+10]].concat(arc(cx,cy+10,r+8,ry+5,PI,0).slice(1)).concat([[cx+r+8,cy+4]]);shX(s,sol,rim,cx+f*(r-20),cx+f*(r+8),1.4,90);LY(s,sol,rim,0);
  var gx=cx-f*RR(R,112,120);var G=[[gx-9,ty],[gx-11,ty-38],[gx+11,ty-38],[gx+9,ty]];LY(s,sol,EP(gx,ty-38,11,3),0);shY(s,sol,G,ty-30,ty,1.6,0);LY(s,sol,G,0);
  return wallT(s,R,ty,sol);});

S('Canelés on a cooling rack',['Dark Caramel Crust','Fluted Copper Moulds','Rum and Vanilla','Bordeaux Afternoon','Custard at the Heart'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,134,140),cx=150,ry=ty-14;
  // six fluted little cakes in two rows on the wire rack, tops dark and glossy
  var pos=[];for(var i=0;i<4;i++)pos.push([cx-84+i*56+RR(R,-3,3),ry+2]);for(var j=0;j<3;j++)pos.push([cx-56+j*56+RR(R,-3,3),ry-24]);
  pos.forEach(function(p,k){var h=28,w0=15,w1=11;var top=EP(p[0],p[1]-h,w1,3.4);var B=[[p[0]-w0,p[1]],[p[0]-w1,p[1]-h],[p[0]+w1,p[1]-h],[p[0]+w0,p[1]]];
    LY(s,sol,top,1,0);var fl=[];for(var t=-3;t<=3;t++)fl.push([[p[0]+t*w0/3.6,p[1]],[p[0]+t*w1/3.6,p[1]-h]]);clipIn(s,[serp(fl)],B,sol.slice());shX(s,sol,B,p[0]+f*4,p[0]+f*w0,1.2,90);LY(s,sol,B,0);});
  // copper moulds stacked at the side
  var mx=cx+f*RR(R,110,118);LY(s,sol,EP(mx,ry-62,14,3.6),0);LY(s,sol,[[mx-14,ry-62],[mx-17,ry-34],[mx+17,ry-34],[mx+14,ry-62]],1.6,90);LY(s,sol,EP(mx,ry-34,17,4),0);
  // the rack grid
  var rk=RP(cx-130,ry-30,cx+130,ry+8);var g=[];for(var x=cx-128;x<cx+130;x+=15)g.push([[x,ry-30],[x-6,ry+8]]);for(var y=ry-26;y<ry+8;y+=9)g.push([[cx-130,y],[cx+130,y]]);clipIn(s,g,rk,sol.slice());LS(s,sol,rk.concat([rk[0]]));
  legsR(s,sol,[cx-124,cx+124],ry+8,ty,1.5,0);
  return wallT(s,R,ty,sol);});

S('Hot cross buns in a tin',['Glazed and Crossed','Spice in the Kitchen','Fresh from the Tray','Twelve Pulled Apart','Good Friday Morning'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,138,144),cx=150+f*RR(R,-10,0),w=RR(R,104,110),d=RR(R,44,48);
  // the buns packed in rows in the tin, seen from the front and slightly above, each with its cross
  var rows=3,cols=5;for(var r=rows-1;r>=0;r--)for(var c=0;c<cols;c++){var x=cx-w+22+c*(2*w-44)/(cols-1)+(r%2)*4,y=ty-16-r*d*0.33,rr=RR(R,18,20);
    var B=EP(x,y-10,rr,rr*0.62);LS(s,sol,[[x-rr*0.8,y-10],[x+rr*0.8,y-10]]);LS(s,sol,[[x,y-10-rr*0.5],[x,y-10+rr*0.5]]);if(r===0)shY(s,sol,B,y-4,y,1.2,0);LY(s,sol,B,0);}
  var tin=[[cx-w,ty-d*0.9],[cx+w,ty-d*0.9],[cx+w+6,ty],[cx-w-6,ty]];var fr=RP(cx-w-6,ty-14,cx+w+6,ty);shX(s,sol,fr,cx+f*(w-16),cx+f*(w+6),1.4,90);LY(s,sol,fr,0);LY(s,sol,tin,0);
  // a butter dish and knife, a cloth
  var bx=cx-f*RR(R,60,80);LY(s,sol,strip45([bx-30,ty+14],[bx+30,ty+10],2,1.4),0);
  LY(s,sol,RP(cx+f*w-24,ty+4,cx+f*w+10,ty+16),1.2,45);
  return wallT(s,R,ty,sol);});

S('Lamingtons on a board',['Chocolate and Coconut','Squares of Sponge','Afternoon Tea Stall','Jam Through the Middle','Dipped and Rolled'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,138,144),cx=150+f*RR(R,-12,0);
  // cubes stacked in a pyramid: speckled coconut faces, a cut one showing its jam layer
  var sz=RR(R,26,28),pos=[[-1.5,0],[-0.5,0],[0.5,0],[1.5,0],[-1,1],[0,1],[1,1],[-0.5,2],[0.5,2]];
  pos.slice().reverse().forEach(function(q){var x=cx+q[0]*sz*1.05,y=ty-10-q[1]*sz;var Fc=RP(x-sz/2,y-sz,x+sz/2,y),Tp=[[x-sz/2,y-sz],[x+sz/2,y-sz],[x+sz/2+8,y-sz-6],[x-sz/2+8,y-sz-6]];
    var dots=[];for(var yy=y-sz+3;yy<y;yy+=4)dots.push(zz(x-sz/2,x+sz/2,yy,yy+1.6,2.4));clipIn(s,[serp(dots)],Fc,sol.slice());LY(s,sol,Fc,0);LY(s,sol,Tp,0);});
  var cxx=cx+f*RR(R,94,100),cy=ty-10;var half=RP(cxx-sz/2,cy-sz,cxx+sz/2,cy);LS(s,sol,[[cxx-sz/2+3,cy-sz/2],[cxx+sz/2-3,cy-sz/2]]);LS(s,sol,[[cxx-sz/2+3,cy-sz/2+3],[cxx+sz/2-3,cy-sz/2+3]]);
  var rim=[];for(var k=0;k<6;k++)rim.push([[cxx-sz/2,cy-sz+k*sz/5],[cxx-sz/2+3,cy-sz+k*sz/5]]);LS(s,sol,serp(rim));LY(s,sol,half,0);
  // the wooden board with grain and a handle, a cup of tea
  var Bd=RP(cx-120,ty-10,cx+130,ty);var gr=[];for(var y2=ty-8;y2<ty;y2+=2.4)gr.push(wave(cx-120,cx+130,y2,0.6,30,y2));clipIn(s,[serp(gr)],Bd,sol.slice());LY(s,sol,Bd,0);
  var tx=cx-f*RR(R,120,126);LY(s,sol,EP(tx,ty-34,12,3),0);LY(s,sol,[[tx-12,ty-34]].concat(arc(tx,ty-34,12,14,PI,0)).concat([[tx+12,ty-34]]),1.4,0);
  return wallT(s,R,ty+8,sol);});

S('Salak fruit in a basket',['Snake-Skin Fruit','Scales Like a Cobra','Sweet and Sour Inside','Market in Java','Peeled to Three Lobes'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,138,144),cx=150+f*RR(R,-14,-4),r=RR(R,64,70);
  // a pile of pear-shaped fruits, each covered in overlapping scales, one peeled to its lobes
  var fr=[[-40,-24],[0,-30],[40,-24],[-20,-50],[20,-52]];fr.sort(function(a,b){return b[1]-a[1];}).forEach(function(q){var x=cx+q[0]+RR(R,-3,3),y=ty-14+q[1];
    var P=blob([[x,y-18],[x+12,y-6],[x+13,y+8],[x,y+16],[x-13,y+8],[x-12,y-6]],5);var sc=[];for(var yy=y-14;yy<y+16;yy+=4)sc.push(bumps(x-14,x+14,yy,2.4,4));clipIn(s,[serp(sc)],P,sol.slice());LY(s,sol,P,0);LS(s,sol,[[x,y-18],[x,y-24]]);});
  var px=cx+f*(r+40);for(var l=0;l<3;l++){var a=-PI/2+(l-1)*0.9;LY(s,sol,lens([px,ty-4],[px+Math.cos(a)*20,ty-4+Math.sin(a)*16],7),0);}LY(s,sol,blob([[px-14,ty],[px-8,ty-6],[px+8,ty-6],[px+14,ty]],3),1,0);
  // the woven basket
  var B=[[cx-r,ty-40],[cx+r,ty-40],[cx+r-10,ty],[cx-r+10,ty]];var wv=[];for(var y=ty-36;y<ty;y+=5)wv.push(zz(cx-r,cx+r,y,y+4,4));clipIn(s,[serp(wv)],B,sol.slice());LY(s,sol,RP(cx-r-3,ty-44,cx+r+3,ty-40),0);LY(s,sol,B,0);
  LS(s,sol,quad([cx-r+10,ty-44],[cx,ty-140],[cx+r-10,ty-44],20));
  return wallT(s,R,ty,sol);});

S('Marine chronometer in its box',['Greenwich Time at Sea','Gimballed Brass','Wound Every Day','Longitude Found','Mahogany and Glass'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,144,150),cx=150+f*RR(R,-10,10),r=RR(R,38,41),cy=ty-62;
  // dial: hour ring with numerals as ticks, seconds subdial, power-reserve arc, two hands
  var tk=[];for(var i=0;i<60;i++){var a=i*TAU/60,l=i%5?3:7;tk.push([cx+Math.cos(a)*r*0.88,cy+Math.sin(a)*r*0.88],[cx+Math.cos(a)*(r*0.88-l),cy+Math.sin(a)*(r*0.88-l)],[cx+Math.cos(a+TAU/120)*r*0.88,cy+Math.sin(a+TAU/120)*r*0.88]);}LS(s,sol,tk);
  var ha=RR(R,0,TAU),ma=RR(R,0,TAU);LY(s,sol,lens([cx,cy],[cx+Math.cos(ha)*r*0.5,cy+Math.sin(ha)*r*0.5],2.4),0);LY(s,sol,lens([cx,cy],[cx+Math.cos(ma)*r*0.78,cy+Math.sin(ma)*r*0.78],1.8),0);
  LS(s,sol,circle(cx,cy+r*0.45,r*0.2));LS(s,sol,arc(cx,cy-r*0.3,r*0.25,r*0.25,PI*1.1,PI*1.9));
  LY(s,sol,EP(cx,cy,3,3),0);LS(s,sol,circle(cx,cy,r*0.92));LY(s,sol,EP(cx,cy,r,r),0);LS(s,sol,spiral(cx,cy,r+1,r+6,2.2,0));LY(s,sol,EP(cx,cy,r+7,r+7),0);
  // gimbal pivots, the open box with brass corners, the lid raised behind
  LY(s,sol,EP(cx-r-10,cy,4,4),0);LY(s,sol,EP(cx+r+10,cy,4,4),0);
  var bw=r+24,bt=cy+10;var inner=RP(cx-bw+6,cy-r-12,cx+bw-6,bt);LS(s,sol,rows(cx-bw+6,cx+bw-6,cy-r-10,bt-2,6));
  LY(s,sol,inner,0);var Bx=RP(cx-bw,bt,cx+bw,ty);[cx-bw,cx+bw-10].forEach(function(x){LY(s,sol,RP(x,bt,x+10,bt+8),1,90);LY(s,sol,RP(x,ty-8,x+10,ty),1,90);});
  LY(s,sol,RP(cx-6,bt+14,cx+6,bt+24),0);var gr=[];for(var y=bt+3;y<ty;y+=3)gr.push(wave(cx-bw,cx+bw,y,0.8,24,y));clipIn(s,[serp(gr)],Bx,sol.slice());LY(s,sol,Bx,0);
  var lid=[[cx-bw,cy-r-12],[cx+bw,cy-r-12],[cx+bw-6,cy-r-40],[cx-bw+6,cy-r-40]];LY(s,sol,lid,2,0);
  // a chart and dividers on the table
  var dx=cx-f*(bw+34);LS(s,sol,[[dx,ty-40],[dx-8,ty+6]]);LS(s,sol,[[dx,ty-40],[dx+10,ty+6]]);LY(s,sol,EP(dx,ty-42,3,3),0);
  var ch=[[cx+f*(bw+10),ty+2],[cx+f*(bw+80),ty+2],[cx+f*(bw+74),ty+14],[cx+f*(bw+4),ty+14]];LS(s,sol,wave(cx+f*(bw+14),cx+f*(bw+70),ty+8,1.4,10,0));LY(s,sol,ch,0);
  return wallT(s,R,ty,sol);});

S('Postal scale with letters',['Weighed Before Posting','Brass Pan, Sliding Weight','Rates by the Ounce','The Morning Post','Sealed and Stamped'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,138,144),cx=150+f*RR(R,-20,-10);
  // candlestick-style scale: round pan on a column, arc dial with a pointer, heavy base
  var py=ty-100;LY(s,sol,RP(cx-30,py-12,cx+30,py-4),1.4,0);LY(s,sol,EP(cx,py,40,6),0);LY(s,sol,RP(cx-4,py+4,cx+4,py+20),0);
  var dc=[cx,py+44];var ring=arc(dc[0],dc[1],26,26,PI*1.1,PI*1.9);var tk=[];ring.forEach(function(p,i){if(i%2==0){var a=Math.atan2(p[1]-dc[1],p[0]-dc[0]);tk.push(p,[dc[0]+Math.cos(a)*(i%6?22:18),dc[1]+Math.sin(a)*(i%6?22:18)],p);}});LS(s,sol,tk);
  var pa=RR(R,PI*1.3,PI*1.7);LS(s,sol,[[dc[0],dc[1]],[dc[0]+Math.cos(pa)*24,dc[1]+Math.sin(pa)*24]]);LY(s,sol,EP(dc[0],dc[1],3,3),0);
  LY(s,sol,EP(dc[0],dc[1],30,30),0);LY(s,sol,RP(cx-6,dc[1]+30,cx+6,ty-14),1.2,90);var base=[[cx-34,ty],[cx-26,ty-14],[cx+26,ty-14],[cx+34,ty]];shX(s,sol,base,cx+f*10,cx+f*34,1.4,90);LY(s,sol,base,0);
  // a stack of envelopes with stamps, a fan of letters, a pen in a stand
  var ex=cx+f*RR(R,96,104);for(var k=0;k<4;k++){var y=ty-k*7;var E=RP(ex-40+k*3,y-7,ex+40+k*2,y);LY(s,sol,E,0);}
  var top=[[ex-34,ty-28],[ex+36,ty-28],[ex+30,ty-56],[ex-40,ty-56]];LS(s,sol,[[ex-40,ty-56],[ex-2,ty-40],[ex+30,ty-56]]);LY(s,sol,RP(ex+18,ty-54,ex+28,ty-44),1,0);LY(s,sol,top,0);
  var lx=cx-f*RR(R,90,100);LY(s,sol,strip45([lx,ty-12],[lx+f*30,ty-80],2,1.4),0);LY(s,sol,EP(lx,ty-8,14,5),1.4,0);
  return wallT(s,R,ty,sol);});

S('Bell jar over a fern',['Kept in Glass','A Small Damp World','Victorian Parlour','Fronds Under the Dome','Breathing Slowly'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,144,150),cx=150+f*RR(R,-12,12),w=RR(R,52,56),h=RR(R,112,118);
  // the fern: arching fronds with pinnae from a mossy mound
  for(var k=0;k<6;k++){var a=-PI/2+(k-2.5)*0.42;var tip=[cx+Math.cos(a)*64,ty-20+Math.sin(a)*70];var c=quad([cx,ty-18],[cx+Math.cos(a)*30,ty-20+Math.sin(a)*60],tip,16);
    var pn=[];for(var i=2;i<c.length-1;i++){var p=c[i],q=c[i-1],dx=p[0]-q[0],dy=p[1]-q[1],l=Math.hypot(dx,dy)||1,len=9*(1-i/c.length)+2;pn.push(p,[p[0]-dy/l*len,p[1]+dx/l*len],p,[p[0]+dy/l*len,p[1]-dx/l*len],p);}LS(s,sol,pn);}
  var M=blob([[cx-30,ty-6],[cx-20,ty-22],[cx+20,ty-22],[cx+30,ty-6]],4);LS(s,sol,bumps(cx-30,cx+30,ty-8,3,6));LY(s,sol,M,0);
  // the glass dome with a knob and highlight stripes, wooden base
  var G=[[cx-w,ty-6],[cx-w,ty-h+w]].concat(arc(cx,ty-h+w,w,w,PI,TAU).slice(1)).concat([[cx+w,ty-6]]);
  LY(s,sol,EP(cx,ty-h-6,6,6),0);LY(s,sol,RP(cx-3,ty-h,cx+3,ty-h+2),0);
  LS(s,sol,quad([cx-w+8,ty-24],[cx-w+6,ty-h+30],[cx-w*0.4,ty-h+10],10));LS(s,sol,quad([cx-w+14,ty-30],[cx-w+12,ty-h+36],[cx-w*0.3,ty-h+18],10));LS(s,sol,G);sol.push(G);
  var Bs=[[cx-w-10,ty],[cx-w-6,ty-8],[cx+w+6,ty-8],[cx+w+10,ty]];shX(s,sol,Bs,cx+f*(w-10),cx+f*(w+10),1.4,90);LY(s,sol,Bs,0);
  // a lamp and a book beside it
  var bx=cx-f*(w+56);LY(s,sol,RP(bx-24,ty-14,bx+24,ty),1.4,0);LY(s,sol,RP(bx-20,ty-24,bx+22,ty-14),0);
  var lx=cx+f*(w+50);LY(s,sol,[[lx-20,ty-60],[lx+20,ty-60],[lx+12,ty-86],[lx-12,ty-86]],1.6,90);LY(s,sol,RP(lx-3,ty-60,lx+3,ty-8),0);LY(s,sol,EP(lx,ty-4,14,4),0);
  return wallT(s,R,ty,sol);});

S('Wimshurst machine',['Sparks Between the Balls','Two Discs Turning','Leyden Jars Charging','Crank and Crackle','Static on a Dry Day'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,146,152),cx=150+f*RR(R,-8,8),r=RR(R,50,54),cy=ty-r-30;
  // the discharge rods with brass balls and a spark gap, above the discs
  var g=RR(R,6,10);[-1,1].forEach(function(d){var b=[cx+d*(g+6),cy-r-14];LY(s,sol,EP(b[0],b[1],6,6),0);LY(s,sol,strip45(b,[cx+d*r*1.1,cy-r+6],1.6,1.6),0);LY(s,sol,EP(cx+d*r*1.2,cy-r+10,4,4),0);LY(s,sol,RP(cx+d*r*1.2-2,cy-r+14,cx+d*r*1.2+2,ty-20),0);});
  LS(s,sol,[[cx-g,cy-r-14],[cx-g/3,cy-r-18],[cx+g/3,cy-r-11],[cx+g,cy-r-14]]);
  // the disc with foil sectors, neutralizer bar and combs, axle
  LY(s,sol,EP(cx,cy,6,6),0);LS(s,sol,[[cx-r*0.8,cy+r*0.6],[cx+r*0.8,cy-r*0.6]]);
  var sec=[];for(var i=0;i<16;i++){var a=i*TAU/16;sec.push([cx+Math.cos(a)*r*0.5,cy+Math.sin(a)*r*0.5],[cx+Math.cos(a)*r*0.9,cy+Math.sin(a)*r*0.9],[cx+Math.cos(a+0.12)*r*0.9,cy+Math.sin(a+0.12)*r*0.9],[cx+Math.cos(a+0.12)*r*0.5,cy+Math.sin(a+0.12)*r*0.5]);}sec.push(sec[0]);LS(s,sol,sec);
  LY(s,sol,EP(cx,cy,r,r),0);LY(s,sol,EP(cx+f*5,cy,r,r),0);
  // the two leyden jars and the wooden frame and base with crank
  [-1,1].forEach(function(d){var jx=cx+d*r*1.2;var J=RP(jx-9,ty-22,jx+9,ty-4);shY(s,sol,J,ty-14,ty-4,1.2,0);LY(s,sol,J,0);});
  LY(s,sol,RP(cx-6,cy+4,cx+6,ty-4),1.2,90);var cr=[cx+f*(r*0.6),cy+r*0.9];LS(s,sol,[[cx,cy],[cr[0],cr[1]]]);LY(s,sol,EP(cr[0],cr[1],3,5),0);
  var B=RP(cx-r*1.5,ty-6,cx+r*1.5,ty);LY(s,sol,B,1.2,0);
  return wallT(s,R,ty,sol);});

S('Ticker tape machine under a dome',['Prices on a Paper Ribbon','Chattering Brass','The Market Opens','Glass Dome, Fast Type','Tape Curling to the Floor'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,142,148),cx=150+f*RR(R,-20,-10),w=RR(R,34,38),h=RR(R,90,96);
  // the paper tape: a long ribbon spilling out and curling across the table and off the edge
  var tp=curve([[cx+f*8,ty-44],[cx+f*60,ty-40],[cx+f*90,ty-14],[cx+f*120,ty+2],[cx+f*150,ty+6],[cx+f*150,ty+40]],8);var T=tube(tp,function(){return 3;});
  var mk=[];for(var i=4;i<tp.length-6;i+=3){var p=tp[i];mk.push([p[0],p[1]-1],[p[0]+1,p[1]+1]);}LS(s,sol,mk);LY(s,sol,T.P,0);
  // the mechanism: type wheel, inked roller, magnets and the tape spool on top
  LY(s,sol,EP(cx,ty-44,10,10),1.2,0);LY(s,sol,EP(cx-f*18,ty-44,6,6),0);[-1,1].forEach(function(d){LY(s,sol,RP(cx+d*14-5,ty-30,cx+d*14+5,ty-12),0);LS(s,sol,zz(cx+d*14-4,cx+d*14+4,ty-28,ty-14,2));});
  LY(s,sol,EP(cx,ty-74,18,18),0);LS(s,sol,spiral(cx,ty-74,2,16,4,0));LY(s,sol,RP(cx-2,ty-56,cx+2,ty-54),0);
  // the glass dome, the round base
  var G=[[cx-w,ty-8],[cx-w,ty-h+w]].concat(arc(cx,ty-h+w,w,w,PI,TAU).slice(1)).concat([[cx+w,ty-8]]);LS(s,sol,quad([cx-w+6,ty-20],[cx-w+4,ty-h+24],[cx-w*0.4,ty-h+8],10));LS(s,sol,G);sol.push(G);
  var Bs=[[cx-w-8,ty],[cx-w-4,ty-8],[cx+w+4,ty-8],[cx+w+8,ty]];shX(s,sol,Bs,cx+f*(w-8),cx+f*(w+8),1.4,90);LY(s,sol,Bs,0);
  // a telephone-less desk: an inkwell and a ledger
  var lx=cx-f*RR(R,80,90);LY(s,sol,[[lx-36,ty],[lx+36,ty],[lx+30,ty-8],[lx-30,ty-8]],0);LS(s,sol,[[lx,ty-8],[lx,ty]]);LS(s,sol,rows(lx-26,lx-4,ty-7,ty-1,2));
  LY(s,sol,EP(lx,ty-22,6,2),0);LY(s,sol,RP(lx-7,ty-22,lx+7,ty-8),1.4,90);
  return wallT(s,R,ty,sol);});

S('Leyden jars on a shelf',['Charge in a Bottle','Foil Inside and Out','Chain to the Knob','Cabinet of Sparks','Lined Up by Size'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,144,150),n=4,x0=150-f*110;
  // four jars of falling size: foil coating on the lower half, brass rod and knob, a chain
  for(var i=0;i<n;i++){var x=x0+f*i*66,w=RR(R,20,22)-i*2.5,h=RR(R,74,80)-i*10,top=ty-h;
    LY(s,sol,EP(x,top-24,5.5,5.5),0);LY(s,sol,RP(x-1.6,top-18,x+1.6,top+4),0);var cap=EP(x,top,w,4.5);LY(s,sol,cap,1,0);
    var J=RP(x-w,top,x+w,ty);var fo=RP(x-w,ty-h*0.55,x+w,ty);var fh=[];for(var y=ty-h*0.55+2;y<ty;y+=3)fh.push([[x-w,y],[x+w,y]]);clipIn(s,[serp(fh)],fo,sol.slice());LS(s,sol,[[x-w,ty-h*0.55],[x+w,ty-h*0.55]]);LY(s,sol,J,0);
    if(i<n-1)LS(s,sol,quad([x,top-24],[x+f*33,top-6],[x+f*66,ty-h+10-24],10));}
  // the shelf with brackets and a glass-fronted cabinet door frame behind
  var sh=RP(4,ty,296,ty+6);LY(s,sol,sh,1.2,0);[40,260].forEach(function(x){LY(s,sol,[[x,ty+6],[x+16,ty+6],[x,ty+24]],0);});
  var bg=[];bg.push(rect(20,8,280,ty-2));bg.push([[150,8],[150,ty-2]]);bg.push(brickS(4,ty+6,296,196,26,10));bg.push(rows(4,296,10,ty-2,RR(R,9,11)));behind(s,bg,sol);return s;});

S('Carrom board with strikers',['Corner Pockets Waiting','Flick of a Finger','Powder on the Board','Queen in the Centre','Verandah Match'],function(R){
  var s=[],sol=[],f=f54(R),cx=150,cy=RR(R,110,116),w=RR(R,120,126),d=RR(R,62,66);
  // the board in perspective: wide wooden frame, corner pockets, baselines, centre circles
  var top=cy-d,bot=cy+d,tw=w*0.72;var In=[[cx-w+12,bot-8],[cx+w-12,bot-8],[cx+tw-8,top+6],[cx-tw+8,top+6]];
  var pcs=[];for(var i=0;i<9;i++){var a=i*TAU/9,rr=i===0?0:16;pcs.push([cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*0.5]);}
  pcs.forEach(function(p,i){LY(s,sol,EP(p[0],p[1],6,3),i%2?1:0,0);});LS(s,sol,circle(cx,cy,1).map(function(){return [cx,cy];}));
  LS(s,sol,EP(cx,cy,30,14).concat([[cx+30,cy]]));LS(s,sol,spiral(cx,cy,32,40,1,0).map(function(p){return [p[0],cy+(p[1]-cy)*0.45];}));
  var stk=[cx+f*40,bot-24];LY(s,sol,EP(stk[0],stk[1],9,4.5),0);
  [[cx-w+30,bot-24],[cx+w-30,bot-24],[cx-tw+24,top+20],[cx+tw-24,top+20]].forEach(function(p,i){LY(s,sol,EP(p[0],p[1],8,4),1,0);LS(s,sol,[[p[0],p[1]],[p[0]+(p[0]<cx?-1:1)*12,p[1]+(i<2?8:-8)]]);});
  LS(s,sol,[[cx-w*0.6,bot-30],[cx+w*0.6,bot-30]]);LS(s,sol,[[cx-w*0.6,bot-36],[cx+w*0.6,bot-36]]);LS(s,sol,[[cx-tw*0.6,top+22],[cx+tw*0.6,top+22]]);LS(s,sol,[[cx-tw*0.6,top+26],[cx+tw*0.6,top+26]]);
  LY(s,sol,In,0);var O=[[cx-w,bot],[cx+w,bot],[cx+tw,top],[cx-tw,top]];var fr=[];for(var k=0;k<4;k++)fr.push(lerp(O[k],In[k],0.5));LS(s,sol,poly(fr));clipIn(s,[hatch(O,2.6,f*30)],O,sol.concat([In]).slice());LY(s,sol,O,0);
  LY(s,sol,RP(cx-w,bot,cx+w,bot+8),1.4,90);
  // the patterned floor
  var bg=[];lattice(bg,RP(4,4,296,196),RR(R,18,22));behind(s,bg,sol);return s;});

S('Pachisi cloth board',['Cross of Embroidered Squares','Cowries Thrown','Home in the Centre','Four Players, Four Colours','Courtyard Game'],function(R){
  var s=[],sol=[],f=f54(R),cx=150,cy=RR(R,104,110),sq=RR(R,14,15),k=0.5;
  // the cross-shaped cloth in perspective: four arms of 3 x 8 squares round a home square
  function P(x,y){return [cx+x*sq*(1+y*0.02),cy+y*sq*k];}
  var home=[P(-1.5,-1.5),P(1.5,-1.5),P(1.5,1.5),P(-1.5,1.5)];LS(s,sol,[home[0],home[2]]);LS(s,sol,[home[1],home[3]]);
  var arms=[[[-1.5,-9.5],[1.5,-1.5]],[[-1.5,1.5],[1.5,9.5]],[[-9.5,-1.5],[-1.5,1.5]],[[1.5,-1.5],[9.5,1.5]]];
  arms.forEach(function(a){var g=[];for(var x=a[0][0];x<=a[1][0]+0.01;x++)g.push([P(x,a[0][1]),P(x,a[1][1])]);for(var y=a[0][1];y<=a[1][1]+0.01;y++)g.push([P(a[0][0],y),P(a[1][0],y)]);LS(s,sol,serp(g));
    [[0.2],[0.8]].forEach(function(t){});});
  // safe squares marked with a cross, pieces (beehive pawns) on the arms, cowrie shells beside
  [[0,-6],[0,6],[-6,0],[6,0],[-1,-9],[1,9]].forEach(function(q){var c=P(q[0],q[1]);LS(s,sol,[[c[0]-3,c[1]-2],[c[0]+3,c[1]+2]]);LS(s,sol,[[c[0]+3,c[1]-2],[c[0]-3,c[1]+2]]);});
  for(var i=0;i<6;i++){var c=P(RI(R,-1,1)+(i<3?0:RI(R,-7,7)),i<3?RI(R,-8,8):RI(R,-1,1));LY(s,sol,[[c[0]-4,c[1]],[c[0]-3,c[1]-8]].concat(arc(c[0],c[1]-8,3,3,PI,TAU)).concat([[c[0]+4,c[1]]]),i%2?1:0,90);}
  LY(s,sol,poly(home),1.4,45);
  for(var j=0;j<6;j++){var x=cx+f*RR(R,100,136),y=cy+RR(R,20,60);LY(s,sol,EP(x,y,5,3.4),0);LS(s,sol,[[x-3,y],[x+3,y]]);}
  // fringe on the cloth ends and a courtyard floor of stone flags
  var e=[P(-1.5,9.5),P(1.5,9.5)];LS(s,sol,comb(e[0][0],e[1][0],e[0][1],-5,2));
  var bg=[];floorS(bg,R,cy-60,RI(R,22,26));var e2=[P(-1.5,-9.5),P(1.5,-9.5)];LS(s,sol,comb(e2[0][0],e2[1][0],e2[0][1],5,2));behind(s,bg,sol);var wl=[];wl.push(brickS(4,4,296,cy-62,30,12));behind(s,wl,sol);return s;});

S('Cup and ball toy',['Catch It on the Spike','Bilboquet','String Swing','One More Try','Turned Beech Toy'],function(R){
  var s=[],sol=[],f=f54(R),ty=RR(R,138,144),cx=150-f*RR(R,30,40);
  // the handle standing in a holder, the cup on top, the ball swinging out on its string
  var cupY=ty-96;var C=[[cx-18,cupY-8]].concat(arc(cx,cupY-8,18,16,PI,0).reverse().slice(0)).concat([[cx+18,cupY-8]]);
  LY(s,sol,EP(cx,cupY-8,18,5),0);var CB=[[cx-18,cupY-8]].concat(arc(cx,cupY-8,18,18,PI,0).map(function(p){return [p[0],cupY-8+(cupY-8-p[1])*-1];}).slice(1));
  shX(s,sol,CB,cx+f*6,cx+f*18,1.4,90);LY(s,sol,CB,0);
  var hd=turned(cx,cupY+10,ty-14,6);LY(s,sol,hd,0);LY(s,sol,EP(cx,ty-6,22,6),1.4,0);
  var bx=cx+f*RR(R,90,110),by=ty-RR(R,70,90);LS(s,sol,quad([cx,cupY+20],[(cx+bx)/2,ty-10],[bx,by],20));
  var B=EP(bx,by,16,16);LY(s,sol,EP(bx-f*4,by-14,3,1.4),0);shadeE(s,bx,by,16,16,1.4,70,f,0.35);LY(s,sol,B,0);
  // other turned toys: a top and a stack of rings on a peg
  var tx=cx-f*RR(R,74,84);LY(s,sol,[[tx,ty],[tx-14,ty-14],[tx-10,ty-20],[tx+10,ty-20],[tx+14,ty-14]],1.2,0);LY(s,sol,RP(tx-2,ty-30,tx+2,ty-20),0);
  var rx=cx+f*RR(R,140,150);for(var k=0;k<4;k++)LY(s,sol,EP(rx,ty-6-k*9,18-k*3,4.5),k%2?1.2:0,0);LY(s,sol,RP(rx-2,ty-50,rx+2,ty-6),0);
  return wallT(s,R,ty,sol);});

// ---- batch 54 master: a close-up (type 2): the strandline, seen from just above the sand ----
function whelk54(s,sol,R,cx,cy,sz,a){var sp=[],n=4;for(var i=0;i<=n*24;i++){var t=i/(n*24),r=sz*(0.12+0.88*Math.pow(t,1.3));var an=a+t*n*TAU;sp.push([cx+Math.cos(an)*r*1.15,cy+Math.sin(an)*r*0.8]);}
  var O=blob([[cx+Math.cos(a)*sz*1.2,cy+Math.sin(a)*sz*0.8],[cx+Math.cos(a+1.6)*sz*1.1,cy+Math.sin(a+1.6)*sz*0.9],[cx+Math.cos(a+3.1)*sz*1.2,cy+Math.sin(a+3.1)*sz*0.85],[cx+Math.cos(a+4.6)*sz*1.0,cy+Math.sin(a+4.6)*sz*0.8],[cx+Math.cos(a+5.6)*sz*1.5,cy+Math.sin(a+5.6)*sz*0.6]],6);
  var ap=blob([[cx+Math.cos(a+5.3)*sz*0.6,cy+Math.sin(a+5.3)*sz*0.5],[cx+Math.cos(a+5.7)*sz*1.35,cy+Math.sin(a+5.7)*sz*0.55],[cx+Math.cos(a+6.1)*sz*0.9,cy+Math.sin(a+6.1)*sz*0.8]],5);LY(s,sol,ap,1.2,40);
  var rb=[];for(var k=0;k<sp.length;k+=3){var p=sp[k];rb.push(p,[p[0]+1.4,p[1]+1.4],p);}LS(s,sol,rb);LY(s,sol,O,0);shadeE(s,cx,cy,sz*1.1,sz*0.8,1.6,60,1,0.4);return O;}
function scallop54(s,sol,cx,cy,r,a){var hinge=[cx+Math.cos(a)*r*0.9,cy+Math.sin(a)*r*0.9];var edge=arc(cx,cy,r,r*0.85,a+PI*0.62,a+PI*1.38);var sc=scallopOutline(edge);
  LS(s,sol,fan(hinge,edge,2,0.96));var ear=[hinge,[hinge[0]+Math.cos(a+PI/2)*r*0.4,hinge[1]+Math.sin(a+PI/2)*r*0.4],[hinge[0]-Math.cos(a+PI/2)*r*0.4,hinge[1]-Math.sin(a+PI/2)*r*0.4]];LY(s,sol,ear,0);
  var P=[hinge].concat(sc);LY(s,sol,P,0);return P;}
function wrack54(s,sol,R,p,a,L,w,depth,bl){var q=[p[0]+Math.cos(a)*L,p[1]+Math.sin(a)*L];var P=lens(p,q,w*1.9);
  if(depth>0){wrack54(s,sol,R,q,a-RR(R,0.35,0.6),L*RR(R,0.7,0.85),w*0.85,depth-1,bl);wrack54(s,sol,R,q,a+RR(R,0.35,0.6),L*RR(R,0.7,0.85),w*0.85,depth-1,bl);}
  else LY(s,sol,EP(q[0],q[1],w*1.3,w*1.3),1,45);
  if(bl&&depth===1){var m=lerp(p,q,0.5);LY(s,sol,EP(m[0],m[1],w*0.9,w*1.5),0);}
  LS(s,sol,[p,q]);LY(s,sol,P,0);}
MASTER={name:'Strandline with shells and wrack',titles:['What the Tide Left','High Water Mark','Wrack and Whelk','Morning After a Storm','Shells in a Line','Salt, Sand, Bladders'],build:function(R){
  var s=[],sol=[],f=f54(R);function X(x){return f>0?x:300-x;}
  // a big whelk and a scallop in the foreground corners
  whelk54(s,sol,R,X(64),146,RR(R,38,42),RR(R,0,TAU));
  scallop54(s,sol,X(236),148,RR(R,42,46),-PI/2+RR(R,-0.4,0.4));
  // a crab carapace with legs, on its back edge
  var cc=[X(150),RR(R,160,166)];LS(s,sol,comb(cc[0]-20,cc[0]+20,cc[1]-2,-5,6));
  [-1,1].forEach(function(d){for(var k=0;k<4;k++){var b=[cc[0]+d*16,cc[1]-6+k*4];LS(s,sol,[b,[b[0]+d*12,b[1]-4+k*2],[b[0]+d*20,b[1]+6+k*3]]);}LY(s,sol,[[cc[0]+d*14,cc[1]-10],[cc[0]+d*26,cc[1]-22],[cc[0]+d*32,cc[1]-18],[cc[0]+d*20,cc[1]-8]],1.2,30);});
  var CP=blob([[cc[0]-22,cc[1]],[cc[0]-20,cc[1]-12],[cc[0],cc[1]-16],[cc[0]+20,cc[1]-12],[cc[0]+22,cc[1]],[cc[0],cc[1]+6]],5);LS(s,sol,zz(cc[0]-18,cc[0]+18,cc[1]-12,cc[1]-10,4));shY(s,sol,CP,cc[1]-2,cc[1]+6,1.3,0);LY(s,sol,CP,0);
  // two razor shells and a mermaid's purse
  [[X(110),120,0.35],[X(128),132,0.5]].forEach(function(r){var a=f>0?r[2]:PI-r[2];var p0=[r[0],r[1]],p1=[r[0]+Math.cos(a)*70,r[1]+Math.sin(a)*24];var P=strip45(p0,p1,5,5);var gl=[];for(var t=0.1;t<1;t+=0.12){var q=lerp(p0,p1,t);gl.push([q[0],q[1]-5],[q[0]+2,q[1]+5]);}LS(s,sol,gl);LY(s,sol,EP(p0[0],p0[1],4,5),0);LY(s,sol,P,0);});
  var mp=[X(206),96];var M=rrect(mp[0]-14,mp[1]-8,mp[0]+14,mp[1]+8,4);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){var b=[mp[0]+c[0]*14,mp[1]+c[1]*8];LS(s,sol,spiral(b[0]+c[0]*8,b[1]+c[1]*6,0.6,4,1.6,0).concat([b]).reverse());});shY(s,sol,M,mp[1]-8,mp[1]+8,1.4,20);LY(s,sol,M,0);
  // cockles and pebbles scattered along the line
  for(var i=0;i<4;i++){var p=[X(RR(R,20,280)),RR(R,40,110)];if(Math.abs(p[0]-mp[0])<30&&Math.abs(p[1]-mp[1])<24)continue;var r=RR(R,7,10);var C=EP(p[0],p[1],r,r*0.85);LS(s,sol,fan([p[0],p[1]-r*0.85],arc(p[0],p[1],r*0.9,r*0.75,PI*0.15,PI*0.85),3,0.95));LY(s,sol,C,0);}
  for(var j=0;j<4;j++){var q2=[X(RR(R,160,290)),RR(R,12,60)];LY(s,sol,blob([[q2[0]-8,q2[1]],[q2[0]-4,q2[1]-6],[q2[0]+7,q2[1]-5],[q2[0]+9,q2[1]+3],[q2[0],q2[1]+6]],4),0);}
  // a gull feather lying across the sand
  var fa=[X(30),40],fb=[X(124),20];var vane=lens(fa,fb,9);LS(s,sol,fan(lerp(fa,fb,0.5),vane.slice(0,Math.floor(vane.length/2)),2,0.9));LS(s,sol,[fa,fb]);LY(s,sol,vane,0);LS(s,sol,[fa,[fa[0]-(fb[0]-fa[0])*0.15,fa[1]-(fb[1]-fa[1])*0.15]]);
  // a coil of old rope
  var rc=[X(262),52];LS(s,sol,spiral(rc[0],rc[1],3,20,3.2,0).map(function(p){return [p[0],rc[1]+(p[1]-rc[1])*0.7];}));var rt=[];for(var a2=0;a2<TAU*3;a2+=0.4){var rr=3+17*a2/(TAU*3);rt.push([rc[0]+Math.cos(a2)*rr,rc[1]+Math.sin(a2)*rr*0.7],[rc[0]+Math.cos(a2+0.15)*(rr+2),rc[1]+Math.sin(a2+0.15)*(rr+2)*0.7]);}LS(s,sol,rt);LY(s,sol,EP(rc[0],rc[1],22,16),0);LS(s,sol,curve([[rc[0]-f*22,rc[1]+4],[rc[0]-f*40,rc[1]+18],[rc[0]-f*52,rc[1]+10]],6));
  // bladderwrack fronds forking across the middle in a long tangle, with a kelp holdfast
  wrack54(s,sol,R,[X(8),96],f>0?-0.1:PI+0.1,46,4.4,2,1);
  wrack54(s,sol,R,[X(300-8),84],f>0?PI+0.15:-0.15,42,4.2,2,1);
  var hf=[X(150),80];for(var k3=0;k3<7;k3++){var a3=PI*0.15+k3*PI*0.12;LS(s,sol,quad(hf,[hf[0]+Math.cos(a3)*8,hf[1]+Math.sin(a3)*4],[hf[0]+Math.cos(a3)*14,hf[1]+Math.sin(a3)*10],6));}
  var st=curve([hf,[X(170),64],[X(196),60],[X(230),70]],8);var T=tube(st,function(u){return 3-u*1.4;});LY(s,sol,T.P,0);var bl=lens(st[st.length-1],[X(290),110],16);LS(s,sol,zz(X(236),X(282),76,104,6).map(function(p){return p;}));LY(s,sol,bl,1.8,f*40);
  // bird footprints wandering through, a worm cast
  for(var k4=0;k4<5;k4++){var fp=[X(30+k4*22),176+(k4%2)*8];LS(s,sol,[[fp[0]-4,fp[1]-5],[fp[0],fp[1]],[fp[0]+4,fp[1]-5]]);LS(s,sol,[[fp[0],fp[1]],[fp[0],fp[1]-6]]);}
  LS(s,sol,spiral(X(280),186,0.6,6,2.4,0));
  // rippled wet sand under everything, with a band of tiny wrack bits marking the tide line
  var bg=[];var rw=[];for(var y=6;y<196;y+=RR(R,6.2,6.8))rw.push(wave(4,296,y+6*Math.sin(y/30),1.3,RR(R,16,24),R()*6));bg.push(serp(rw));
  var tl=[];for(var x=4;x<296;x+=3)tl.push([x,88+14*Math.sin(x/50)+RR(R,-4,4)]);bg.push(tl);behind(s,bg,sol);
  return s;}};

var NOTES54="Batch 54 (Jan 3). Review of Jan 1-2 plays: the hammam Super Sketch was the best interior yet (dome of star skylights, arches, navel stone) and the polder from the air held up; strongest regulars were pailou gateway, clochan hut, kura storehouse, darter, cleaver on its block, woodlouse, talayot. Weak: paddlefish and guitarfish lost in water rows, khene and angklung drowned in vertical stripes, sugar loaf and secateurs tiny on big plain walls, travertine terraces muddled, lorikeet lost in diagonal hatch, hop garden a tangle of lines. Lessons kept: one line, extras touching; LY front to back; clipIn/shX BEFORE the LY of the same shape; buildings, boats and standing birds read best, furry animals and fish in water rows do not; keep small still-lifes big against the wall; many small closed shapes slow the planner; search history.json by keyword, it is very full. Daily Super Sketch: Strandline with shells and wrack (type 2, close-up, no horizon: whelk, scallop, razor shells, crab carapace, bladderwrack, mermaid's purse, feather, rope coil on rippled sand); previous two were Inside a hammam (type 1) and Polder seen from the air (type 3).";

return {number:54,startedOn:"2027-01-03",notes:NOTES54,master:MASTER,subjects:SUBJ};
})();
