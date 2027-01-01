// Endless Etch — batch 52. 48 subjects for 2027-01-01 (each plays about three times, shuffled per round) plus the Daily Super Sketch.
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
SUBJ.length=0;MASTER=null;
// ---- batch 52 helpers ----
function f52(R){return R()<0.5?-1:1;}
// one-stroke star of spokes inside an ellipse (wafer patterns, citrus segments)
function spokes52(cx,cy,rx,ry,n,a0,k){var p=[],k2=k||0.25;for(var i=0;i<n;i++){var a=(a0||0)+i*TAU/n;p.push([cx,cy],[cx+Math.cos(a)*rx*0.92,cy+Math.sin(a)*ry*0.92],[cx+Math.cos(a+PI/n)*rx*k2,cy+Math.sin(a+PI/n)*ry*k2]);}p.push([cx,cy]);return p;}
// vertical wavy strand from (x,y0) down to y1
function strand52(x,y0,y1,amp,ph){var p=[];for(var y=y0;y<=y1;y+=2)p.push([x+amp*Math.sin(y/3+ph),y]);return p;}
// cone pointing down: rim at y, tip at y+h
function cone52(cx,y,w,h){return [[cx-w,y],[cx+w,y],[cx+w*0.12,y+h],[cx-w*0.12,y+h]];}
// round fluted tart/cup seen slightly from above
function flute52(cx,cy,rx,ry,n){var p=[];for(var i=0;i<=n*2;i++){var a=i*PI/n*1,r=i%2?1:0.9;p.push([cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r]);}return p;}
// torus ring bread seen from above at an angle
function ring52(s,sol,cx,cy,rx,ry,g,a){var O=EP(cx,cy,rx,ry),I=EP(cx,cy-ry*0.1,rx*0.42,ry*0.36);LY(s,sol,I,0);var o2=sol.slice();clipIn(s,[hatch(O,g,a)],O,o2);LY(s,sol,O,0);return O;}

S('Potato ricer over a pot',['Riced, Not Mashed','Steam Through the Holes','Sunday Lunch Ready','Squeeze Twice','Butter Waiting'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,150,156),cx=150-f*RR(R,22,34),b=ty+RR(R,9,13),prx=RR(R,40,46),ph=RR(R,40,46);
  var hy=b-ph-RR(R,16,22),hr=RR(R,16,19),top=hy-RR(R,24,28);
  // lever over the hopper and the lower handle, pivot at the back
  limb(s,sol,[[cx-f*hr-3,top-6],[cx,top-12],[cx+f*60,top-16],[cx+f*104,top-20]],3.4,2.6,1.4,0);
  LY(s,sol,EP(cx-f*hr-3,top-6,3.4,3.4),0);LS(s,sol,[[cx,top-12],[cx,top+4]]);LY(s,sol,EP(cx,top+5,hr*0.85,2.6),0);
  limb(s,sol,[[cx+f*hr,top+4],[cx+f*60,top+2],[cx+f*104,top-4]],3.2,2.6,1.4,0);
  // hopper with its perforations
  LY(s,sol,EP(cx,top,hr,3.6),0);var P=[[cx-hr,top],[cx+hr,top],[cx+hr*0.8,hy],[cx-hr*0.8,hy]];lat50(s,sol,P,RR(R,2.6,3.2));LY(s,sol,P,0);
  // strands of potato falling into the pot
  for(var k=0;k<7;k++){LS(s,sol,strand52(cx-hr*0.7+k*hr*0.23,hy,b-ph+2,1.1,k*1.3));}
  // pot, side handles, steam
  LY(s,sol,arc(cx-f*(prx+2),b-ph+10,7,5,PI/2,1.5*PI).concat([[cx-f*prx,b-ph+5]]).map(function(p){return f>0?p:[2*cx-p[0],p[1]];}),0);
  LY(s,sol,EP(cx,b-ph,prx*0.86,prx*0.2),0);LS(s,sol,scallop(cx,b-ph-1,prx*0.6,prx*0.1,7,0.25));cyl50(s,sol,cx,b,prx,ph,1.8,f,0);
  // potatoes on a board
  var bx=cx+f*RR(R,82,92);for(var i=0,n=RI(R,3,4);i<n;i++){var x=bx-16+i*11+RR(R,-2,2),y=b-12-(i%2)*6;fruit46(s,sol,x,y,8,6,1.4,f,0);LS(s,sol,[[x-2,y-1],[x-1,y]]);}
  board42(s,sol,bx-30,bx+30,b-6,7);
  wallT(s,R,ty,sol);return s;});

S('Pizzelle iron with wafers',['Anise on the Air','Snowflake Press','Twelve Seconds a Side','Cooling on the Rack','Grandmother\'s Iron'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,152,158),cx=150-f*RR(R,30,44),cy=ty-RR(R,10,14),rx=RR(R,30,34),ry=rx*0.4;
  // the open iron: lower plate with pattern, upper plate raised behind, two long handles
  var low=EP(cx,cy,rx,ry);LY(s,sol,EP(cx,cy,rx*0.75,ry*0.75),0);clipIn(s,[spokes52(cx,cy,rx*0.75,ry*0.75,12,0.1,0.4)],low,sol.slice());LY(s,sol,low,0);
  var sk=arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+5,rx,ry,PI,0));LY(s,sol,sk,1.4,90);
  var ucy=cy-rx*0.95,up=EP(cx,ucy,rx,rx*0.82);LY(s,sol,EP(cx,ucy,rx*0.74,rx*0.6),0);clipIn(s,[spokes52(cx,ucy,rx*0.74,rx*0.6,12,0.1,0.4)],up,sol.slice());LY(s,sol,up,0);
  shX(s,sol,EP(cx,ucy,rx+3,rx*0.82+3),cx-rx-3,cx+rx+3,1.4,f*60);LY(s,sol,EP(cx,ucy,rx+3,rx*0.82+3),0);
  limb(s,sol,[[cx+f*rx,cy],[cx+f*(rx+40),cy-2],[cx+f*(rx+84),cy-4]],3,2.4,1.5,0);
  limb(s,sol,[[cx+f*rx*0.7,ucy+rx*0.6],[cx+f*(rx+38),ucy+4],[cx+f*(rx+82),ucy-2]],3,2.4,1.5,0);
  // stack of wafers on a plate, one leaning
  var px=cx+f*RR(R,86,98),py=ty+RR(R,8,12),n=RI(R,5,7);
  for(var i=0;i<n;i++){var y=py-4-i*3.2,w=RR(R,19,22);var W=EP(px+RR(R,-2,2),y,w,w*0.34);if(i===n-1){clipIn(s,[spokes52(px,y,w*0.8,w*0.28,10,0.2,0.4)],W,sol.slice());}LY(s,sol,W,0);}
  plateS(s,sol,px,py,30);
  var lx=px-f*30,ly=py-16;var L=EP(lx,ly,14,18);clipIn(s,[spokes52(lx,ly,12,15,10,0,0.4)],L,sol.slice());LY(s,sol,L,0);
  wallT(s,R,ty,sol);return s;});

S('Chinois over a stockpot',['Fine Mesh, Slow Drip','Clear Stock','The Last Pressing','Pestle in the Cone','Bones Simmered Long'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,152,158),cx=150-f*RR(R,10,24),b=ty+RR(R,10,14),prx=RR(R,44,50),ph=RR(R,46,52);
  var ry=RR(R,24,28),cw=RR(R,26,30),ch=RR(R,56,64),cy=b-ph-RR(R,30,36);
  // wooden pestle standing in the cone
  var pt=cy-RR(R,26,32);LY(s,sol,EP(cx+f*4,pt,4,4),0);limb(s,sol,[[cx+f*4,pt+3],[cx+f*2,cy+10],[cx,cy+ch*0.55]],2.2,6,1.6,90);
  LY(s,sol,EP(cx,cy,cw,cw*0.22),0);var C=cone52(cx,cy,cw,ch);lat50(s,sol,C,2.4);LY(s,sol,C,0);
  // long handle and the hook resting on the rim
  limb(s,sol,[[cx-f*cw,cy+1],[cx-f*(cw+36),cy-8],[cx-f*(cw+70),cy-14]],2.6,2.2,0);LY(s,sol,EP(cx-f*(cw+72),cy-15,3.4,3.4),0);
  LS(s,sol,[[cx+f*cw,cy],[cx+f*(cw+8),cy+2],[cx+f*(cw+8),cy+8]]);
  // drips falling into the pot
  for(var d=0;d<3;d++){var y=cy+ch+4+d*7;LY(s,sol,[[cx,y],[cx+1.2,y+3],[cx,y+4.5],[cx-1.2,y+3]],0);}
  // pot with ladle hooked on the side
  LY(s,sol,EP(cx,b-ph,prx*0.88,prx*0.2),0);LS(s,sol,rows(cx-prx*0.6,cx+prx*0.6,b-ph-3,b-ph+3,2));
  var lx=cx+f*(prx-6);limb(s,sol,[[lx,b-ph+2],[lx+f*6,b-ph-30],[lx+f*8,b-ph-48]],1.8,1.6,0);
  cyl50(s,sol,cx,b,prx,ph,1.8,f,0);LS(s,sol,[[cx-prx*0.95,b-ph*0.8],[cx+prx*0.95,b-ph*0.8]]);
  // onion and carrot on a board
  var bx=cx-f*RR(R,84,94);fruit46(s,sol,bx,b-14,11,10,1.4,-f,0);LS(s,sol,[[bx,b-24],[bx+2,b-30]]);
  LY(s,sol,[[bx+f*12,b-4],[bx+f*46,b-10],[bx+f*46,b-4]],1.6,90);board42(s,sol,bx-24,bx+(f>0?50:24),b-4,6);
  wallT(s,R,ty,sol);return s;});

S('Cleaver on a butcher\'s block',['End Grain, Deep Cuts','One Clean Blow','Market Morning','Ash Handle, Steel Edge','Rested in the Block'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,158,164),cx=150+f*RR(R,-6,8),bw=RR(R,62,70),bh=RR(R,36,42),d=RR(R,22,26),top=ty-bh;
  // cleaver standing in the top face at an angle
  var a=f*RR(R,0.12,0.22),bc=[cx-f*10,top-d*0.5-28];
  var blade=rot(RP(bc[0]-34,bc[1]-26,bc[0]+34,bc[1]+30),bc[0],bc[1],a);var hole=rot(EP(bc[0]+f*24,bc[1]-16,4,4),bc[0],bc[1],a);
  LY(s,sol,hole,0);var sp=rot([[bc[0]-34,bc[1]+18],[bc[0]+34,bc[1]+18]],bc[0],bc[1],a);LS(s,sol,sp);
  var hd=rot(RP(bc[0]-f*34-(f>0?44:0),bc[1]-24,bc[0]-f*34+(f>0?0:44),bc[1]-12),bc[0],bc[1],a);
  [0.3,0.6].forEach(function(t){var q=lerp(hd[0],hd[1],t),q2=lerp(hd[3],hd[2],t);LY(s,sol,EP((q[0]+q2[0])/2,(q[1]+q2[1])/2,1.8,1.8),0);});LY(s,sol,hd,1.3,0);
  shX(s,sol,blade,bc[0]+f*10,bc[0]+f*40,1.5,f*-20);LY(s,sol,blade,0);
  // the block: end-grain top with growth rings, shaded side, legs
  var T=[[cx-bw,top],[cx+bw,top],[cx+bw-8,top-d],[cx-bw+8,top-d]];var rc=[cx+f*RR(R,10,30),top-d*0.5];
  clipIn(s,[spiral(rc[0],rc[1],2,bw*1.2,RR(R,9,11),0).map(function(p){return [p[0],rc[1]+(p[1]-rc[1])*0.35];})],T,sol.slice());
  LS(s,sol,[[cx-bw*0.3,top-d*0.2],[cx-bw*0.1,top-d*0.6]]);LS(s,sol,[[cx+bw*0.2,top-d*0.15],[cx+bw*0.5,top-d*0.4]]);LY(s,sol,T,0);
  var F=RP(cx-bw,top,cx+bw,ty);LS(s,sol,rows(cx-bw,cx+bw,top+6,ty-4,6));LY(s,sol,F,0);
  [cx-bw+6,cx+bw-14].forEach(function(x){LY(s,sol,RP(x,ty,x+8,ty+18),1.6,90);});
  // garlic and an onion half beside
  var gx=cx-f*(bw+34);LY(s,sol,[[gx-10,ty+12],[gx-12,ty+2],[gx-4,ty-6],[gx,ty-12],[gx+4,ty-6],[gx+12,ty+2],[gx+10,ty+12]],0);LS(s,sol,[[gx,ty-10],[gx-3,ty+12]]);LS(s,sol,[[gx,ty-10],[gx+4,ty+12]]);
  var ox=cx+f*(bw+30);LY(s,sol,EP(ox,ty+8,14,5),0);LS(s,sol,spiral(ox,ty+8,1,12,4,0).map(function(p){return [p[0],ty+8+(p[1]-ty-8)*0.36];}));LY(s,sol,arc(ox,ty+8,14,10,0,PI).concat([[ox-14,ty+8]]),1.5,0);
  room46(s,sol,R,ty+18);return s;});

S('Lemon squeezer with lemons',['Pressed Glass Ridges','Half a Lemon Left','Juice Before Breakfast','Pips in the Moat','Sharp and Bright'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,152,158),cx=150-f*RR(R,18,30),b=ty+RR(R,10,14),dr=RR(R,46,52);
  // lemon half pressed onto the dome
  var lc=[cx,b-44];LY(s,sol,EP(lc[0],lc[1]+6,22,6),0);var lh=arc(lc[0],lc[1]+6,22,20,PI,TAU).concat([[lc[0]+22,lc[1]+6]]);LY(s,sol,lh,1.6,f*30);
  // ridged dome, moat with juice and pips, spout and handle
  var dome=arc(cx,b-14,20,28,PI,TAU).concat([[cx+20,b-14]]);var rd=[];for(var i=0;i<=8;i++){var a=PI+i*PI/8;rd.push([cx,b-42],[cx+Math.cos(a)*20,b-14+Math.sin(a)*2]);}
  clipIn(s,[rd],dome,sol.slice());LY(s,sol,dome,0);
  LY(s,sol,EP(cx,b-14,dr*0.8,dr*0.16),0);LS(s,sol,rows(cx-dr*0.7,cx-24,b-16,b-11,1.6));LS(s,sol,rows(cx+24,cx+dr*0.7,b-16,b-11,1.6));
  for(var p=0;p<3;p++)LY(s,sol,EP(cx+f*(28+p*6),b-13,1.4,0.9),0);
  LY(s,sol,EP(cx,b-14,dr,dr*0.22),0);LY(s,sol,[[cx-f*dr,b-16],[cx-f*(dr+12),b-18],[cx-f*dr,b-10]],0);
  LY(s,sol,arc(cx+f*(dr+2),b-12,8,6,-PI/2,PI/2).map(function(q){return f>0?q:[2*(cx+f*(dr+2))-q[0],q[1]];}).concat([[cx+f*dr,b-6]]),0);
  var bowl=arc(cx,b-14,dr,dr*0.22,0,PI).concat(arc(cx,b-2,dr*0.7,4,PI,0));LY(s,sol,bowl,1.6,90);
  // whole lemons, a cut half showing segments, a glass of juice
  var x0=cx+f*RR(R,86,96);for(var j=0;j<2;j++){var x=x0+f*j*24,y=b-10-j*4,P=[[x-15,y],[x-11,y-8],[x,y-11],[x+11,y-8],[x+15,y],[x+11,y+8],[x,y+10],[x-11,y+8]];P=blob(P,4);LY(s,sol,P,1.5,f*40);LS(s,sol,[[x+f*15,y],[x+f*19,y-1]]);}
  var hx=cx-f*RR(R,80,90),hy=b-10;var H0=EP(hx,hy,14,10);clipIn(s,[spokes52(hx,hy,11,8,9,0.2,0.3)],H0,sol.slice());LY(s,sol,EP(hx,hy,11,8),0);LY(s,sol,H0,0);
  var gx=hx-f*4;LY(s,sol,EP(gx,hy-52,10,2.6),0);var G=[[gx-10,hy-52],[gx+10,hy-52],[gx+8,hy-16],[gx-8,hy-16]];clipIn(s,[hatch(RP(gx-10,hy-40,gx+10,hy-16),2.2,0)],G,sol.slice());LY(s,sol,G,0);
  wallT(s,R,ty,sol);return s;});

S('Siphon coffee maker',['Water Climbs the Glass','Two Globes and a Flame','Laboratory Breakfast','The Drawdown','Bloom in the Funnel'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,154,160),cx=150+f*RR(R,-14,0),b=ty+RR(R,8,12);
  var lr=RR(R,26,30),lc=[cx,b-26-lr];
  // upper funnel chamber with coffee bloom and its tube into the lower globe
  var ut=lc[1]-lr-RR(R,58,66),uw=RR(R,22,25);var U=[[cx-uw,ut],[cx+uw,ut],[cx+uw,ut+34],[cx+6,ut+50],[cx-6,ut+50],[cx-uw,ut+34]];
  LY(s,sol,EP(cx,ut,uw,4),0);clipIn(s,[hatch(RP(cx-uw,ut+16,cx+uw,ut+52),1.8,0)],U,sol.slice());LS(s,sol,scallop(cx,ut+15,uw*0.9,2.4,8,0.4));LY(s,sol,U,0);
  LY(s,sol,RP(cx-4,ut+50,cx+4,lc[1]-lr+10),0);LY(s,sol,RP(cx-9,lc[1]-lr-2,cx+9,lc[1]-lr+6),1.2,90);
  // lower globe, partly full
  var G=EP(lc[0],lc[1],lr,lr);clipIn(s,[hatch(RP(cx-lr,lc[1]+lr*0.35,cx+lr,lc[1]+lr),2,f*20)],G,sol.slice());LS(s,sol,arc(lc[0],lc[1],lr*0.7,lr*0.7,-2.4,-1.6));LY(s,sol,G,0);
  // stand: clamp, rod, base, spirit burner with flame
  var rx=cx-f*(lr+18);LY(s,sol,RP(Math.min(rx,cx-f*uw),ut+22,Math.max(rx,cx-f*uw),ut+27),0);LY(s,sol,RP(Math.min(rx,cx-f*lr),lc[1]-3,Math.max(rx,cx-f*lr),lc[1]+3),0);
  LY(s,sol,RP(rx-2,ut+10,rx+2,b-6),1,90);
  var fx=cx;LY(s,sol,[[fx-3,b-14],[fx-5,b-20],[fx,b-30],[fx+5,b-20],[fx+3,b-14]],0);LY(s,sol,RP(fx-10,b-14,fx+10,b-11),0);pot51(s,sol,fx,b,[[0,12],[6,14],[10,10],[11,6]],1.4,f,[],0.25);
  disc50(s,sol,cx-f*10,b+2,lr+30,5,3,1.2);
  // tin of beans and a cup
  var tx=cx+f*RR(R,74,84);cyl50(s,sol,tx,b,16,36,1.6,f,0);LS(s,sol,[[tx-16,b-24],[tx+16,b-24]]);
  var mx=cx-f*RR(R,82,92);cup37(s,sol,mx,b,14,f);
  wallT(s,R,ty,sol);return s;});

S('Chasen and a matcha bowl',['Whisked to Foam','Hundred Tines','Green Before Noon','Bamboo and Clay','The Scoop and the Tin'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,154,160),b=ty+RR(R,10,14),bx=150-f*RR(R,30,42),br=RR(R,40,46);
  // bowl with frothy tea
  LY(s,sol,EP(bx,b-38,br*0.86,br*0.2),0);LS(s,sol,scallop(bx,b-38,br*0.6,br*0.12,12,0.15));
  var bowl=[[bx-br,b-38]].concat(quad([bx-br,b-38],[bx-br*0.95,b],[bx,b],12).slice(1)).concat(quad([bx,b],[bx+br*0.95,b],[bx+br,b-38],12).slice(1));
  shX(s,sol,bowl,bx+f*br*0.3,bx+f*br,1.6,90);LS(s,sol,wave(bx-br*0.8,bx+br*0.8,b-20,1.6,9,0));LY(s,sol,EP(bx,b-38,br,br*0.22),0);LY(s,sol,bowl,0);
  // the whisk standing on its handle: tines curl outward, inner core
  var wx=bx+f*RR(R,72,80),wt=b-RR(R,96,104),hb=b-2,hm=b-40;
  var core=EP(wx,wt+18,6,12);LY(s,sol,core,0);var tn=[];for(var i=0;i<=16;i++){var u=i/16,x=wx-13+26*u,top=wt+8-Math.sin(u*PI)*8;tn.push([wx+(x-wx)*0.3,hm],[x,wt+24],[x+(x<wx?-2:2),top]);}LS(s,sol,tn);
  var bulb=blob([[wx-6,hm],[wx-15,wt+24],[wx-12,wt+2],[wx,wt-4],[wx+12,wt+2],[wx+15,wt+24],[wx+6,hm]],5);LY(s,sol,bulb,0);
  var H0=RP(wx-6,hm,wx+6,hb);LS(s,sol,[[wx-6,hm+16],[wx+6,hm+16]]);LY(s,sol,H0,1.6,90);
  // scoop resting on the tin of matcha
  var tx=bx-f*RR(R,70,80);LY(s,sol,[[tx-f*28,b-52],[tx+f*30,b-44],[tx+f*30,b-42],[tx-f*28,b-49]],0);
  cyl50(s,sol,tx,b,15,40,1.6,f,0);LS(s,sol,[[tx-15,b-32],[tx+15,b-32]]);
  // a cloth folded under the bowl
  LY(s,sol,[[bx-br-14,b+4],[bx+br+14,b+4],[bx+br+8,b-6],[bx-br-8,b-6]],2,f*45);
  wallT(s,R,ty,sol);return s;});

S('Sugar loaf with nippers',['A Pound Off the Cone','Blue Paper Wrapping','Snip a Lump','Tea in the Parlour','Sweetness by Weight'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,154,160),b=ty+RR(R,9,13),lx=150-f*RR(R,24,36),lw=RR(R,32,36),lh=RR(R,106,116);
  // the loaf: rounded cone, lower half in paper with string
  var L=[[lx-lw,b]].concat(quad([lx-lw,b],[lx-lw*0.5,b-lh*1.05],[lx,b-lh],14).slice(1)).concat(quad([lx,b-lh],[lx+lw*0.5,b-lh*1.05],[lx+lw,b],14).slice(1));
  var wy=b-lh*RR(R,0.38,0.46);clipIn(s,[hatch(RP(lx-lw-2,wy,lx+lw+2,b),2,f*30)],L,sol.slice());
  var wl=lw*(1-(b-wy)/lh*0.55);LS(s,sol,wave(lx-wl,lx+wl,wy,1.4,6,0));LS(s,sol,[[lx-lw*0.9,b-14],[lx+lw*0.9,b-12]]);
  LS(s,sol,[[lx-f*6,b-lh+30],[lx-f*14,b-lh+50]]);LS(s,sol,[[lx+f*8,b-lh+18],[lx+f*2,b-lh+40]]);LY(s,sol,L,0);
  // nippers lying on the table: two curved blades on a pivot, long handles
  var nx=lx+f*RR(R,74,86),ny=b-6;
  var j1=quad([nx,ny-24],[nx+f*14,ny-34],[nx+f*20,ny-22],10),j2=quad([nx,ny-24],[nx+f*16,ny-14],[nx+f*20,ny-20],10);
  LY(s,sol,EP(nx,ny-24,3.4,3.4),0);LY(s,sol,tube(j1,function(u){return 2.6-1.4*u;}).P,0);LY(s,sol,tube(j2,function(u){return 2.6-1.4*u;}).P,0);
  limb(s,sol,[[nx,ny-24],[nx-f*30,ny-10],[nx-f*56,ny+4]],2.6,2,0);limb(s,sol,[[nx,ny-24],[nx-f*22,ny-6],[nx-f*42,ny+8]],2.6,2,0);
  // broken lumps and a cup with saucer
  for(var i=0;i<RI(R,4,6);i++){var x=nx+f*(30+i*9)+RR(R,-2,2),y=b-4-RR(R,0,4),w=RR(R,3,5);LY(s,sol,[[x-w,y],[x-w*0.6,y-w*1.4],[x+w*0.8,y-w],[x+w,y]],1,40);}
  var cx2=lx-f*RR(R,74,82);cup37(s,sol,cx2,b,14,-f);
  wallT(s,R,ty,sol);return s;});

S('Butter mould and pats',['Thistle on Every Pat','Pressed in the Dairy','Scotch Hands','Cold Water Rinse','Salted, Shaped, Stamped'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,152,158),b=ty+RR(R,10,14);
  // the plunger mould standing: knob, shaft, collar, cup
  var mx=150-f*RR(R,40,54),mr=RR(R,22,26),mh=RR(R,30,34);
  LY(s,sol,EP(mx,b-mh-46,7,6),1.4,0);LY(s,sol,RP(mx-3,b-mh-40,mx+3,b-mh-6),1,90);cyl50(s,sol,mx,b,mr,mh,1.8,f,4);
  // three stamped pats on a plate: each with a thistle pattern
  var px=mx+f*RR(R,78,88),py=b-4;
  for(var i=0;i<3;i++){var x=px-24+i*24,y=py-8-(i===1?3:0),P=EP(x,y,11,5);LY(s,sol,P,0);LS(s,sol,[[x,y+4],[x,y-2],[x-3,y-3],[x,y-4],[x+3,y-3],[x,y-2]]);
    LY(s,sol,arc(x,y,11,5,0,PI).concat(arc(x,y+4,11,5,PI,0)),0);}
  plateS(s,sol,px,py,40);
  // a pair of ridged scotch hands leaning on a crock
  var cx=mx-f*RR(R,44,52);[0,1].forEach(function(k){var x=cx+f*k*12,P=[[x-8,b-70],[x+8,b-70],[x+9,b-36],[x-9,b-36]];clipIn(s,[zz(x-9,x+9,b-70,b-36,2.4)],P,sol.slice());LY(s,sol,P,0);LY(s,sol,RP(x-2,b-90,x+2,b-70),0);});
  var crock=[[cx-24,b],[cx-26,b-30],[cx-20,b-40],[cx+24,b-40],[cx+30,b-30],[cx+28,b]];LY(s,sol,EP(cx+2,b-40,22,4),0);shX(s,sol,crock,cx+f*10,cx+f*30,1.6,90);LY(s,sol,crock,0);
  wallT(s,R,ty,sol);return s;});

S('Kakigori shaved ice',['Snow in a Glass','Strawberry Down One Side','Crank the Wheel','August Afternoon','Fluffed Like Cloud'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,154,160),b=ty+RR(R,10,14),gx=150+f*RR(R,30,44);
  // the mound of ice in a footed glass, syrup down one side, spoon
  var gr=RR(R,30,34),gy=b-RR(R,30,34),mh=RR(R,50,56);
  limb(s,sol,[[gx+f*6,gy-mh*0.7],[gx+f*16,gy-mh-10],[gx+f*24,gy-mh-22]],1.6,1.4,0);
  var M=scallop(gx,gy-mh*0.45,gr,mh*0.62,9,0.06);M.pop();M=M.filter(function(p){return p[1]<=gy;});clipIn(s,[hatch(RP(f>0?gx:gx-gr-4,gy-mh-6,f>0?gx+gr+4:gx,gy),2,f*-50)],M,sol.slice());LY(s,sol,M,0);
  var bowl=[[gx-gr-4,gy]].concat(quad([gx-gr-4,gy],[gx-gr,gy+14],[gx,gy+16],10).slice(1)).concat(quad([gx,gy+16],[gx+gr,gy+14],[gx+gr+4,gy],10).slice(1));LY(s,sol,EP(gx,gy,gr+4,4),0);LY(s,sol,bowl,0);
  LY(s,sol,RP(gx-2,gy+16,gx+2,b-4),0);LY(s,sol,EP(gx,b-2,14,3),0);
  // the hand-crank shaver behind: frame, wheel, block holder
  var sx=gx-f*RR(R,88,98),st=b-RR(R,120,128);
  LY(s,sol,EP(sx,st,16,16),0);LS(s,sol,spokes52(sx,st,14,14,6,0.3,0.1));limb(s,sol,[[sx+f*16,st],[sx+f*24,st+6]],2,2,0);LY(s,sol,EP(sx+f*26,st+8,3,3),0);
  LY(s,sol,RP(sx-4,st+16,sx+4,st+30),0);LY(s,sol,RP(sx-14,st+30,sx+14,st+48),2,90);
  var fr=[[sx-30,b],[sx-24,st+20],[sx-20,st+20],[sx-24,b-30],[sx+24,b-30],[sx+20,st+20],[sx+24,st+20],[sx+30,b]];LY(s,sol,fr,1.8,90);LY(s,sol,RP(sx-24,b-26,sx+24,b),0);clipIn(s,[hatch(RP(sx-24,b-26,sx+24,b),3,f*40)],RP(sx-24,b-26,sx+24,b),sol.slice(0,-1));
  LY(s,sol,RP(sx-30,b-34,sx+30,b-28),1.2,0);LY(s,sol,arc(sx,b-26,18,8,0,PI).concat([[sx-18,b-26]]),1.6,0);
  // syrup bottle
  var yx=gx+f*RR(R,56,62);LY(s,sol,RP(yx-3,b-62,yx+3,b-54),0);pot51(s,sol,yx,b,[[0,10],[30,10],[36,6],[44,3],[48,3]],1.6,f,[18],0.25);
  wallT(s,R,ty,sol);return s;});

S('Tray of pastéis de nata',['Blistered Custard','Cinnamon on the Side','Out of the Hot Oven','Twelve Still Warm','Flaky to the Crumb'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,150,156),cx=150-f*RR(R,0,12),tw=RR(R,98,108),td=RR(R,42,48),tb=ty+RR(R,16,20);
  // tarts in rows on the tray, back rows first in the list so they sit behind
  var rowsN=2,cols=4;var tarts=[];
  for(var r=0;r<rowsN;r++)for(var c=0;c<cols;c++){var v=(r+0.5)/rowsN,y=tb-6-v*(td-10),hw=tw-v*10,x=cx-hw+((c+0.5)/cols)*2*hw;tarts.push([x,y,20-v*3]);}
  tarts.sort(function(a,b){return b[1]-a[1];});
  tarts.forEach(function(t){var x=t[0],y=t[1],r=t[2];var top=EP(x,y-6,r,r*0.42);var sp=[];for(var k=0;k<1;k++){var a=RR(R,0,TAU),q=[x+Math.cos(a)*r*0.4,y-6+Math.sin(a)*r*0.18];sp.push(EP(q[0],q[1],r*0.22,r*0.12));}
    sp.forEach(function(P){LY(s,sol,P,0.9,40);});LY(s,sol,EP(x,y-6,r*0.78,r*0.32),0);LY(s,sol,top,0);LY(s,sol,arc(x,y-6,r,r*0.42,0,PI).concat(arc(x,y,r*0.85,r*0.3,PI,0)),1.2,90);});
  // the tray: rim and shaded front edge
  var T=[[cx-tw-8,tb],[cx+tw+8,tb],[cx+tw-4,tb-td],[cx-tw+4,tb-td]];LY(s,sol,T,0);LY(s,sol,RP(cx-tw-8,tb,cx+tw+8,tb+5),1.4,0);
  // cinnamon shaker and sugar bowl
  var sx=cx+f*(tw+26);LY(s,sol,EP(sx,ty-34,8,6),1.4,0);cyl50(s,sol,sx,ty+6,9,36,1.6,f,0);
  wallT(s,R,ty,sol);return s;});

S('Baumkuchen on a cake stand',['Rings Like a Tree','Layer on Layer on Layer','Turned on the Spit','A Slice Shows Its Age','Glazed for the Holiday'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,156,162),b=ty+RR(R,9,13),cx=150-f*RR(R,30,40),ch=RR(R,40,46),cr=RR(R,42,46),st=b-RR(R,36,40);
  // cake: a wedge cut out at the front shows the rings
  var top=st-ch,hole=EP(cx,top,cr*0.3,cr*0.08);LY(s,sol,hole,0);
  var wa=f>0?[0.25,1.1]:[PI-1.1,PI-0.25];var wedge=[[cx,top]].concat(arc(cx,top,cr,cr*0.26,wa[0],wa[1])).concat(arc(cx,st,cr,cr*0.26,wa[1],wa[0])).concat([[cx,st]]);
  var face=[[cx+Math.cos(wa[0])*cr*0.3,top+Math.sin(wa[0])*cr*0.08],[cx+Math.cos(wa[0])*cr,top+Math.sin(wa[0])*cr*0.26],[cx+Math.cos(wa[0])*cr,st+Math.sin(wa[0])*cr*0.26],[cx+Math.cos(wa[0])*cr*0.3,st+Math.sin(wa[0])*cr*0.08]];
  var rg=[];for(var t=0.38;t<1;t+=0.08){var a=lerp(face[0],face[1],t),c=lerp(face[3],face[2],t);rg.push([a,c]);}LS(s,sol,serp(rg));LY(s,sol,face,0);
  var body=arc(cx,top,cr,cr*0.26,0,PI).concat(arc(cx,st,cr,cr*0.26,PI,0));LY(s,sol,EP(cx,top,cr,cr*0.26),0);
  var bands=[];for(var y=top+5;y<st;y+=5)bands.push(arc(cx,y,cr,cr*0.26,0.05,PI-0.05));LS(s,sol,serp(bands));shX(s,sol,body,cx-f*cr*0.4,cx-f*cr,1.8,90);LY(s,sol,body,0);
  // glaze drips
  // stand: plate and pedestal
  LY(s,sol,EP(cx,st+4,cr+16,6),0);pot51(s,sol,cx,b,[[0,20],[4,18],[10,7],[b-st-4,5],[b-st,14]],1.4,f,[],0.25);
  // a slice on a plate with a fork
  var px=cx+f*RR(R,80,90),py=b-4;var sl=[[px-18,py-6],[px+14,py-14],[px+16,py-2],[px-16,py+4]];var rr=[];for(var u=0.15;u<1;u+=0.12){rr.push([lerp(sl[0],sl[1],u),lerp(sl[3],sl[2],u)]);}LS(s,sol,serp(rr));LY(s,sol,sl,0);
  var kx=cx-f*RR(R,78,88);LY(s,sol,[[kx-10,b-6],[kx+10,b-6],[kx+8,b-30],[kx-8,b-30]],1.6,f*45);LY(s,sol,RP(kx-2,b-62,kx+2,b-30),1,90);
  plateS(s,sol,px,py,30);LY(s,sol,[[px+f*34,py-2],[px+f*58,py-8],[px+f*58,py-6],[px+f*34,py]],0);
  wallT(s,R,ty,sol);return s;});

S('Simit seller\'s tray',['Sesame by the Ferry','Rings on a Board','Morning on the Pier','Tea in a Tulip Glass','Still Warm, Two Coins'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,166,172),cx=150-f*RR(R,6,16),ty=gy-RR(R,62,68),tr=RR(R,62,68);
  // stacked rings on the round tray, back ones first so the front overlaps
  var pos=[];for(var r=0;r<2;r++)for(var c=0;c<4-r;c++)pos.push([cx-tr*0.62+c*tr*0.42+r*tr*0.2,ty-6-r*12]);
  pos.sort(function(a,b){return b[1]-a[1];});pos.forEach(function(p){ring52(s,sol,p[0],p[1],tr*0.22,tr*0.11,1.4,RR(R,20,60));});
  LY(s,sol,EP(cx,ty,tr,tr*0.24),0);LY(s,sol,arc(cx,ty,tr,tr*0.24,0,PI).concat(arc(cx,ty+5,tr,tr*0.24,PI,0)),1.4,90);
  // folding stand: crossed legs
  var L1=strip45([cx-tr*0.6,gy],[cx+tr*0.4,ty+6],2.2,2.2),L2=strip45([cx+tr*0.6,gy],[cx-tr*0.4,ty+6],2.2,2.2);LY(s,sol,L1,0);LY(s,sol,L2,0);
  // tea glass on a saucer on a stool
  var gx=cx+f*(tr+36),gb=gy-32;LY(s,sol,EP(gx,gb+2,12,3),0);var gl=[[gx-7,gb-26],[gx+7,gb-26],[gx+4,gb-14],[gx+6,gb-4],[gx+5,gb],[gx-5,gb],[gx-6,gb-4],[gx-4,gb-14]];clipIn(s,[hatch(RP(gx-8,gb-20,gx+8,gb),1.6,0)],gl,sol.slice());LY(s,sol,gl,0);
  LY(s,sol,RP(gx-16,gb+4,gx+16,gb+8),0);LY(s,sol,[[gx-14,gb+8],[gx-12,gy],[gx-9,gy],[gx-10,gb+8]],0);LY(s,sol,[[gx+14,gb+8],[gx+12,gy],[gx+9,gy],[gx+10,gb+8]],0);
  // pier railing and water behind
  var bg=[];var ry=gy-RR(R,60,70);bg.push([[4,ry],[296,ry]]);for(var x=10;x<296;x+=RR(R,22,26))bg.push([[x,ry],[x,gy]]);bg.push([[4,ry+14],[296,ry+14]]);
  bg.push(waterS(R,4,296,ry-40,ry-4,5,1));bg.push([[4,ry-44],[296,ry-44]]);gnd(bg,R,gy);behind(s,bg,sol);sky(s,R,ry-45,sol);return s;});

S('Pupusas on a griddle',['Cheese at the Seam','Curtido on the Side','Pat, Pat, Flip','Corn and Loroco','Saturday Comal'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,152,158),cx=150-f*RR(R,24,34),cy=ty-RR(R,6,10),rx=RR(R,62,68),ry=rx*0.3;
  // pupusas on the comal, with char spots
  var n=RI(R,4,5);for(var i=0;i<n;i++){var a=PI*0.15+i*PI*0.7/(n-1)+PI*(i%2),x=cx+Math.cos(a)*rx*0.5,y=cy-4+Math.sin(a)*ry*0.45;
    var P=EP(x,y,15,5.4);LY(s,sol,EP(x+RR(R,-4,4),y+RR(R,-1,1),3,1.2),0.8,0);LY(s,sol,EP(x+RR(R,-6,6),y+RR(R,-1.5,1.5),2.4,1),0.8,0);LY(s,sol,P,0);LY(s,sol,arc(x,y,15,5.4,0,PI).concat(arc(x,y+3,15,5.4,PI,0)),0);}
  LY(s,sol,EP(cx,cy,rx,ry),0);LY(s,sol,arc(cx,cy,rx,ry,0,PI).concat(arc(cx,cy+4,rx,ry,PI,0)),1.4,90);
  // the stand and the fire under it
  [-1,1].forEach(function(k){LY(s,sol,[[cx+k*rx*0.8,cy+4],[cx+k*rx*0.9,ty+14],[cx+k*rx*0.82,ty+14]],0);});
  LS(s,sol,flames49(cx-rx*0.6,cx+rx*0.6,ty+12,RR(R,10,14),R));
  // bowl of curtido and a jar of salsa
  var bx=cx+f*RR(R,90,98),by=ty+8;var cur=[];for(var k=0;k<9;k++)cur.push([bx-18+k*4.5,by-16-(k%2)*4]);LS(s,sol,cur);
  var bowl=arc(bx,by-14,22,5,0,PI).concat(quad([bx+22,by-14],[bx+18,by+2],[bx,by+2],8)).concat(quad([bx,by+2],[bx-18,by+2],[bx-22,by-14],8));LY(s,sol,EP(bx,by-14,22,5),0);LY(s,sol,bowl,1.6,f*40);
  var jx=bx-f*4,jb=by-24;jar43(s,sol,jx,jb,9,22,1.2);
  wallT(s,R,ty+12,sol);return s;});

// ---- batch 52 chunk B: birds, animals, insects, places outdoors ----
// long-legged bird standing at b: body, neck, head, bill, two legs
function wader52(s,sol,R,x,b,sz,f,o){o=o||{};var leg=sz*(o.leg||1.6),by=b-leg-sz*0.5,hc=[x+f*sz*(o.hx||1.1),by-sz*(o.ny||1.6)],hr=sz*(o.hr||0.36);
  var bl=sz*(o.bl||0.7);var bill=[[hc[0]+f*hr*0.7,hc[1]-hr*0.25],[hc[0]+f*(hr+bl),hc[1]+hr*(o.droop||0.2)],[hc[0]+f*hr*0.7,hc[1]+hr*0.35]];LY(s,sol,bill,0);
  eye(s,hc[0]+f*hr*0.25,hc[1]-hr*0.2,Math.max(1,hr*0.2));if(o.crest){var c=[];for(var i=0;i<5;i++){var a=-PI/2-f*(0.2+i*0.18);c.push([hc[0]+f*hr*0.4,hc[1]-hr*0.6],[hc[0]+f*hr*0.4+Math.cos(a)*hr*1.6*f,hc[1]-hr*0.6+Math.sin(a)*hr*1.6]);}LS(s,sol,c);}
  var H0=EP(hc[0],hc[1],hr,hr*0.9);LY(s,sol,H0,o.hg||0,0);
  limb(s,sol,[[x+f*sz*0.7,by-sz*0.3],[x+f*sz*0.9,by-sz*0.9],[hc[0]-f*hr*0.3,hc[1]+hr*0.6]],sz*0.3,hr*0.75,o.ng||0,f*30);
  var wing=blob([[x+f*sz*0.7,by-sz*0.35],[x-f*sz*0.2,by-sz*0.55],[x-f*sz*1.6,by-sz*0.1],[x-f*sz*0.6,by+sz*0.3],[x+f*sz*0.4,by+sz*0.2]],4);LY(s,sol,wing,o.wg||sz*0.12,f*35);
  var body=blob([[x+f*sz*1.0,by-sz*0.2],[x+f*sz*0.4,by-sz*0.6],[x-f*sz*0.8,by-sz*0.5],[x-f*sz*1.5,by-sz*0.15],[x-f*sz*0.6,by+sz*0.45],[x+f*sz*0.6,by+sz*0.4]],5);LY(s,sol,body,0);
  lg(s,sol,x+f*sz*0.15,by+sz*0.35,b,1.2,f*sz*0.15,0);lg(s,sol,x-f*sz*0.25,by+sz*0.35,b,1.2,-f*sz*0.2,0);
  LS(s,sol,[[x+f*sz*0.15,b],[x+f*sz*0.55,b]]);LS(s,sol,[[x-f*sz*0.45,b],[x-f*sz*0.05,b]]);return body;}
// lumpy mound or rock outcrop, shaded
function mound52(s,sol,R,cx,b,w,h,g,a){var P=blob([[cx-w,b],[cx-w*0.7,b-h*0.45],[cx-w*0.35,b-h*0.8],[cx-w*0.1,b-h],[cx+w*0.2,b-h*0.85],[cx+w*0.55,b-h*0.55],[cx+w,b]],5);LY(s,sol,P,g||0,a||0);return P;}
// a stand of serpentine vertical poles with strings (hop garden)
function veinsLeaf52(s,sol,p0,p1,w,g){return leaf46(s,sol,p0,p1,w,g);}

S('Seriema on a termite mound',['Lookout at Noon','Crest Up, Legs Long','Cerrado Sentinel','The Mound Is Mine','Call Across the Grass'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,168,174),mx=150-f*RR(R,6,20),mh=RR(R,62,70),mw=RR(R,44,50),top=gy-mh;
  wader52(s,sol,R,mx+f*4,top+6,RR(R,19,22),f,{leg:1.9,crest:1,bl:0.75,ny:1.7,hg:0,wg:2});
  var M=blob([[mx-mw,gy],[mx-mw*0.7,gy-mh*0.4],[mx-mw*0.45,gy-mh*0.85],[mx-mw*0.1,top],[mx+mw*0.25,top+4],[mx+mw*0.5,gy-mh*0.55],[mx+mw*0.8,gy-mh*0.25],[mx+mw,gy]],5);
  var ch=[];for(var i=0;i<4;i++){var x=mx-mw*0.5+i*mw*0.33;ch.push([[x,gy-4],[x+RR(R,-4,4),gy-mh*RR(R,0.4,0.7)]]);}clipIn(s,[serp(ch)],M,sol.slice());shX(s,sol,M,mx+f*mw*0.1,mx+f*mw,1.8,f*60);LY(s,sol,M,0);
  var bg=[];bush(s,sol,R,mx+f*RR(R,90,110),gy,RR(R,24,30),RR(R,26,32),2);bg.push(tufts(4,296,gy,6,R));savannaBG(s,R,bg,sol,gy);return s;});

S('Sandgrouse at a waterhole',['Feathers Like a Sponge','Last Drink Before Dawn','Painted for the Sand','Flying in from Far','Three at the Edge'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,130,136),wy=gy+RR(R,18,22);
  // two birds at the edge, one drinking, scalloped plumage
  var x1=150-f*RR(R,20,34),b1=wy-2,sz=RR(R,22,25);var bd=birdS(s,sol,R,x1,b1,sz,f,{bl:0.3,wg:2.2});
  var x2=x1+f*RR(R,84,96);birdS(s,sol,R,x2,wy+2,sz*0.78,-f,{bl:0.3,wg:2});
  // the pool, mud edge with tracks, dunes beyond
  var pool=blob([[30,wy],[150,wy-4],[270,wy],[280,wy+16],[150,wy+26],[20,wy+18]],6);waterIn(s,R,pool,wy-2,wy+28,RR(R,4,5),sol.slice());LY(s,sol,pool,0);
  var tr=[];for(var k=0;k<6;k++){var tx=40+k*36+RR(R,-4,4),ty2=wy+34+RR(R,-2,4);tr.push([tx-3,ty2-3],[tx,ty2],[tx+3,ty2-3],[tx,ty2],[tx,ty2+3]);}LS(s,sol,tr);
  var bg=[];dunesBG(s,R,bg,sol,gy);return s;});

S('Tropicbird on a cliff ledge',['Two Long Streamers','Ledge Above the Swell','White Against the Rock','Bosun Bird','Wind Off the Sea'],function(R){
  var s=[],sol=[],f=f52(R),lx=150-f*RR(R,20,34),ly=RR(R,104,112),sz=RR(R,20,23);
  // bird crouched on the ledge, black eye stripe, two long tail streamers trailing down
  var tb=[lx-f*sz*1.5,ly-sz*0.9];LS(s,sol,quad(tb,[tb[0]-f*50,tb[1]+10],[tb[0]-f*92,tb[1]+RR(R,24,34)],14));LS(s,sol,quad(lerp(tb,[lx,ly-sz],0.1),[tb[0]-f*48,tb[1]+18],[tb[0]-f*84,tb[1]+RR(R,40,50)],14));
  var bd=birdS(s,sol,R,lx,ly,sz,f,{bl:0.55,bill:0.25,wg:2.4});LS(s,sol,[[lx+f*sz*0.6,ly-sz*2],[lx+f*sz*1.4,ly-sz*1.9]]);
  // cliff with ledges and strata, waves at the foot
  var C=f>0?[[4,ly],[lx+70,ly],[lx+64,ly+12],[lx+80,ly+40],[lx+70,ly+70],[lx+96,196],[4,196]]:[[296,ly],[lx-70,ly],[lx-64,ly+12],[lx-80,ly+40],[lx-70,ly+70],[lx-96,196],[296,196]];
  var st=[];for(var y=ly+6;y<196;y+=RR(R,5.5,7))st.push([[f>0?4:296,y],[lx+f*RR(R,60,90),y+RR(R,-3,3)]]);clipIn(s,[serp(st)],C,sol.slice());shX(s,sol,C,lx+f*30,lx+f*100,2.4,f*60);LY(s,sol,C,0);
  var U=f>0?[[4,ly-sz*3.4],[lx-30,ly-sz*3.6],[lx+20,ly-sz*3.2],[lx+50,ly-sz*3.6],[lx+60,4],[4,4]]:[[296,ly-sz*3.4],[lx+30,ly-sz*3.6],[lx-20,ly-sz*3.2],[lx-50,ly-sz*3.6],[lx-60,4],[296,4]];
  var bg=[];seaG(s,R,sol,RR(R,128,136),bg);return s;});

S('Darter drying its wings',['Snakebird','Spread to the Sun','Wet Feathers, Still Water','Needle Bill Resting','Snag Above the Lagoon'],function(R){
  var s=[],sol=[],f=f52(R),cx=150+f*RR(R,-6,6),py=RR(R,110,116),sz=RR(R,16,18);
  // snaky neck and dagger bill, upright body, wings held wide
  var hc=[cx+f*sz*0.8,py-sz*4.4];LY(s,sol,[[hc[0]+f*3,hc[1]-2],[hc[0]+f*sz*1.6,hc[1]+3],[hc[0]+f*3,hc[1]+3]],0);LY(s,sol,EP(hc[0],hc[1],sz*0.3,sz*0.26),0);eye(s,hc[0]+f*1.5,hc[1]-1,1);
  limb(s,sol,[[cx,py-sz*2.2],[cx-f*sz*0.5,py-sz*3],[cx+f*sz*0.4,py-sz*3.6],[hc[0]-f*2,hc[1]+2]],sz*0.28,sz*0.18,0);
  var body=blob([[cx-sz*0.55,py-sz*2.4],[cx+sz*0.55,py-sz*2.4],[cx+sz*0.6,py-sz*0.6],[cx,py+sz*0.2],[cx-sz*0.6,py-sz*0.6]],5);LY(s,sol,body,0);
  [-1,1].forEach(function(k){var root=[cx+k*sz*0.5,py-sz*2.1];var W=[root,[cx+k*sz*2.4,py-sz*3.3],[cx+k*sz*4.4,py-sz*3],[cx+k*sz*5.2,py-sz*1.6],[cx+k*sz*4.6,py-sz*0.4],[cx+k*sz*3.4,py+sz*0.2],[cx+k*sz*2,py-sz*0.4],[cx+k*sz*0.6,py-sz*0.8]];
    var fe=[];for(var i=1;i<=9;i++){var q=lerp(W[3],W[6],i/10);fe.push(root,q);}clipIn(s,[fe,hatch(RP(cx+k*sz*0.5-(k<0?sz*1.6:0),py-sz*3.4,cx+k*sz*2.1+(k<0?sz*1.6:0),py),1.8,k*40)],W,sol.slice());LY(s,sol,W,0);});
  var tail=[[cx-sz*0.3,py-sz*0.2],[cx+sz*0.3,py-sz*0.2],[cx+sz*0.5,py+sz*1.6],[cx-sz*0.5,py+sz*1.6]];LY(s,sol,tail,1.4,90);
  // dead snag in the water
  limb(s,sol,[[cx-60,py+4],[cx,py+2],[cx+70,py+8]],5,4,2,20);limb(s,sol,[[cx+f*30,py+6],[cx+f*36,py+40],[cx+f*34,152]],8,10,2.2,80);limb(s,sol,[[cx-f*44,py+4],[cx-f*60,py-20]],3,2,0);
  var bg=[];reedBed(bg,R,4,296,150,16,34,RI(R,12,16));bg.push(waterS(R,4,296,154,195,5,1));bg.push([[4,150],[296,150]]);hills(bg,R,148,RR(R,10,16),0);fin(s,R,bg,sol,140);return s;});

S('Bellbird calling from a branch',['Wattles Down, Bill Wide','Loudest in the Forest','Clang Through the Canopy','One Note, Far Off','Three Wattles'],function(R){
  var s=[],sol=[],f=f52(R),bx=150-f*RR(R,6,18),by=RR(R,120,128),sz=RR(R,15,17);
  // the bird: open bill, three dangling wattles
  var hc=[bx+f*sz*0.95,by-sz*2.3],r=sz*0.6;
  for(var i=0;i<3;i++){var a=[hc[0]+f*(r*0.4+i*3),hc[1]+r*0.3];LS(s,sol,curve([a,[a[0]+f*(2+i),a[1]+sz*0.8],[a[0]-f*(1+i),a[1]+sz*1.6+i*3]],6));}
  LY(s,sol,[[hc[0]+f*r*0.6,hc[1]-r*0.25],[hc[0]+f*(r+sz*0.6),hc[1]-r*0.8],[hc[0]+f*r*0.8,hc[1]]],0);LY(s,sol,[[hc[0]+f*r*0.7,hc[1]+r*0.05],[hc[0]+f*(r+sz*0.6),hc[1]+r*0.5],[hc[0]+f*r*0.6,hc[1]+r*0.4]],0);
  eye(s,hc[0]+f*r*0.25,hc[1]-r*0.25,1.4);LY(s,sol,EP(hc[0],hc[1],r,r*0.92),0);
  var wing=blob([[bx+f*sz*0.4,by-sz*1.9],[bx-f*sz*0.6,by-sz*1.9],[bx-f*sz*1.5,by-sz*1.0],[bx-f*sz*0.3,by-sz*0.6],[bx+f*sz*0.4,by-sz*1.1]],4);LY(s,sol,wing,1.8,f*35);
  var tail=[[bx-f*sz*0.6,by-sz*0.6],[bx-f*sz*1.6,by+sz*0.8],[bx-f*sz*1.0,by+sz*1.0],[bx-f*sz*0.1,by-sz*0.3]];LY(s,sol,tail,1.4,f*40);
  var body=blob([[bx+f*sz*0.9,by-sz*2.0],[bx+f*sz*1.0,by-sz*1.0],[bx+f*sz*0.3,by-sz*0.1],[bx-f*sz*0.6,by-sz*0.3],[bx-f*sz*0.9,by-sz*1.5],[bx,by-sz*2.3]],5);LY(s,sol,body,0);
  LS(s,sol,[[bx,by-sz*0.2],[bx,by+1]]);LS(s,sol,[[bx+f*sz*0.4,by-sz*0.3],[bx+f*sz*0.4,by+1]]);
  // branch with leaves and berries
  var p0=[f>0?4:296,by+RR(R,4,10)],p1=[f>0?296:4,by-RR(R,6,14)];branch47(s,sol,R,p0,p1,7,4,0);
  for(var k=0;k<RI(R,5,7);k++){var t=RR(R,0.05,0.95),q=lerp(p0,p1,t);if(Math.abs(q[0]-bx)<sz*2.4)continue;var d=k%2?-1:1;leaf46(s,sol,q,[q[0]+RR(R,-20,20),q[1]+d*RR(R,18,26)],7,0);}
  var bg=[];forestBG(s,R,bg,sol,RR(R,176,182));return s;});

S('Paddlefish in a river',['Spoon-Billed Swimmer','Older Than Dinosaurs','Filtering the Current','Muddy Water Giant','Long Snout Ahead'],function(R){
  var s=[],sol=[],f=f52(R),cy=RR(R,92,104),nx=150+f*RR(R,110,124),tx=150-f*RR(R,96,108);
  // long paddle snout, open gill cover, shark-like tail, a few smaller fish
  var n=[nx-f*54,cy+4],fp=fishP(n,[tx,cy-2],RR(R,34,38),0.55);
  var sn=[[n[0]+f*2,cy-4],[n[0]+f*30,cy-8],[n[0]+f*52,cy-6],[n[0]+f*54,cy+2],[n[0]+f*30,cy+4],[n[0]+f*2,cy+10]];LY(s,sol,sn,0);LS(s,sol,[[n[0]+f*6,cy+2],[n[0]+f*48,cy-2]]);
  var t=[tx,cy-2],ux=-f,uy=0;LY(s,sol,[[t[0]+f*2,t[1]-4],[t[0]-f*30,t[1]-30],[t[0]-f*18,t[1]],[t[0]-f*26,t[1]+20],[t[0]+f*2,t[1]+4]],1.6,f*60);
  LY(s,sol,[[n[0]-f*40,cy+12],[n[0]-f*52,cy+30],[n[0]-f*62,cy+14]],0);LY(s,sol,[[tx+f*70,cy-24],[tx+f*56,cy-42],[tx+f*46,cy-22]],0);LY(s,sol,[[tx+f*66,cy+18],[tx+f*54,cy+34],[tx+f*46,cy+16]],0);
  var gill=quad([n[0]-f*30,cy-16],[n[0]-f*42,cy+4],[n[0]-f*30,cy+22],10);LS(s,sol,gill);eye(s,n[0]-f*8,cy-2,1.6);LS(s,sol,arc(n[0]-f*4,cy+10,8,3,0.2,PI-0.2));
  clipIn(s,[hatch(fp.P,2,f*15)],RP(Math.min(tx,n[0]),cy-40,Math.max(tx,n[0]),cy-6),sol.slice().concat([]));LY(s,sol,fp.P,0);
  // riverbed, stones, weed, murky water rows
  var bed=RR(R,166,172);rocks(s,sol,R,20,280,bed+8,14,RI(R,6,8));for(var w=0;w<3;w++){var wx=RR(R,30,270);LS(s,sol,curve([[wx,bed],[wx+6,bed-30],[wx-4,bed-60],[wx+4,bed-80]],6));}
  underwater(s,R,sol,bed);return s;});

S('Guitarfish on the sand',['Half Ray, Half Shark','Buried to the Eyes','Shallow Bay Floor','Sand Over the Back','Shape of a Lute'],function(R){
  var s=[],sol=[],f=f52(R),cx=150+f*RR(R,-10,4),cy=RR(R,120,128);
  // seen from above at an angle: wedge-shaped head and pectorals, long body, two dorsal fins, tail fin
  var hx=cx+f*RR(R,62,70);var D=[[hx+f*26,cy],[hx,cy-26],[cx-f*10,cy-30],[cx-f*36,cy-12],[cx-f*110,cy-6],[cx-f*120,cy],[cx-f*110,cy+6],[cx-f*36,cy+12],[cx-f*10,cy+30],[hx,cy+26]];D=blob(D,5);
  var tl=[[cx-f*112,cy-2],[cx-f*130,cy-18],[cx-f*138,cy],[cx-f*130,cy+14],[cx-f*112,cy+2]];LY(s,sol,tl,0);
  [cx-f*40,cx-f*76].forEach(function(x){LY(s,sol,[[x+f*6,cy-1],[x-f*8,cy-12],[x-f*12,cy-1]],1.2,90);});
  eye(s,hx-f*4,cy-6,1.6);eye(s,hx-f*4,cy+6,1.6);LS(s,sol,[[hx+f*22,cy],[cx-f*100,cy]]);
  var sp=[];for(var k=0;k<14;k++){var q=[cx+RR(R,-90,50)*f,cy+RR(R,-18,18)];sp.push(q,[q[0]+1,q[1]+1]);}LS(s,sol,sp);
  clipIn(s,[hatch(D,RR(R,2.6,3),f*30)],RP(cx-130,cy-40,cx+130,cy-6),sol.slice());LY(s,sol,D,0);
  
  // sand ripples and scattered shells, water above
  var bg=[];bg.push([[4,74],[296,74]]);for(var y=82,d=1;y<196;y+=RR(R,7,9),d=-d){var w=wave(4,296,y,1.8,RR(R,26,40),R()*6);if(d<0)w.reverse();bg.push(w);}
  bg.push(waterS(R,4,296,8,70,6,1));behind(s,bg,sol);return s;});

S('Lungfish in a drying pool',['Breathing Air','Waiting for the Rain','Mud Season','Old Gulp','Fins Like Ribbons'],function(R){
  var s=[],sol=[],f=f52(R),cy=RR(R,128,134),nx=150+f*RR(R,84,94),tx=150-f*RR(R,90,100);
  // eel-like body, thread-like paired fins, head nosing up toward the surface
  var n=[nx,cy-14],fp=fishP(n,[tx,cy+4],RR(R,22,26),0.5);
  LS(s,sol,curve([[nx-f*30,cy+6],[nx-f*36,cy+24],[nx-f*28,cy+40],[nx-f*36,cy+52]],6));LS(s,sol,curve([[tx+f*80,cy+12],[tx+f*74,cy+30],[tx+f*82,cy+44]],6));
  LY(s,sol,[[tx+f*60,cy-6],[tx,cy-2],[tx-f*14,cy+4],[tx,cy+12],[tx+f*60,cy+14]],1.4,90);
  eye(s,nx-f*10,cy-16,1.6);LS(s,sol,arc(nx-f*4,cy-10,6,3,0.3,PI-0.3));
  var sp=[];for(var k=0;k<10;k++){var q=[tx+f*RR(R,20,150),cy+RR(R,-8,10)];sp.push(EP(q[0],q[1],2,1.4));}sp.forEach(function(P){LY(s,sol,P,0);});
  shY(s,sol,fp.P,cy,cy+30,1.8,f*10);LY(s,sol,fp.P,0);
  // the pool: shrinking water, cracked mud banks
  var wy=cy-RR(R,40,46);var P=[[20,wy],[280,wy],[268,178],[32,178]];var bg=[];
  bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,24,276,wy+6,174,RR(R,5.5,6.5),1));var cr=[];for(var i=0;i<14;i++){var x=RR(R,8,292),y=RR(R,182,194);cr.push([[x,y],[x+RR(R,-8,8),y-4],[x+RR(R,-6,6),y-8]]);}A(bg,cr);
  bg.push([[4,178],[296,178]]);var mud=[];for(var y=wy-6;y>wy-50;y-=6)mud.push([[4,y],[296,y]]);bg.push(serp(mud));behind(s,bg,sol);sky(s,R,wy-52,sol);return s;});

S('Birdwing butterfly on a hibiscus',['Green and Gold Wings','The Largest Flight','Nectar at Noon','Rainforest Edge','Pinned by Sunlight'],function(R){
  var s=[],sol=[],f=f52(R),cx=150+f*RR(R,-8,8),cy=RR(R,70,80);
  // open wings with vein rays and pale bands, long body, antennae
  var bd=[[cx-3,cy-22],[cx+3,cy-22],[cx+3,cy+26],[cx,cy+34],[cx-3,cy+26]];LY(s,sol,bd,1.2,0);LY(s,sol,EP(cx,cy-25,4,4),0);
  LS(s,sol,quad([cx-1,cy-28],[cx-8,cy-44],[cx-16,cy-50],8));LS(s,sol,quad([cx+1,cy-28],[cx+8,cy-44],[cx+16,cy-50],8));
  [-1,1].forEach(function(k){var fw=[[cx+k*3,cy-18],[cx+k*48,cy-44],[cx+k*100,cy-40],[cx+k*92,cy-24],[cx+k*60,cy-2],[cx+k*4,cy+2]];var hw=[[cx+k*4,cy+2],[cx+k*52,cy+2],[cx+k*62,cy+26],[cx+k*40,cy+44],[cx+k*14,cy+38],[cx+k*3,cy+20]];
    var fv=[];for(var i=1;i<6;i++){fv.push([cx+k*4,cy-8],lerp(fw[2],fw[4],i/6*1.1-0.05));}clipIn(s,[fv,hatch(RP(cx+k*40-(k<0?40:0),cy-46,cx+k*100+(k<0?60:0),cy-30),1.6,k*30)],fw,sol.slice());LY(s,sol,fw,0);
    var hv=[];for(var j=1;j<5;j++){hv.push([cx+k*4,cy+8],lerp(hw[1],hw[3],j/5));}clipIn(s,[hv],hw,sol.slice());[0.35,0.6].forEach(function(t){var q=lerp(hw[1],hw[3],t);LY(s,sol,EP(q[0]-k*8,q[1]-2,4,3),1,0);});LY(s,sol,hw,0);});
  // the hibiscus below: five petals, long stamen column, leaves
  var hx=cx+f*RR(R,10,24),hy=cy+RR(R,72,80);LS(s,sol,[[cx,cy+34],[hx-f*2,hy-16]]);LY(s,sol,EP(hx-f*2,hy-18,3,3),0);
  for(var p=0;p<5;p++){var a=-PI/2+p*TAU/5+0.3,q=[hx+Math.cos(a)*34,hy+Math.sin(a)*20];var P=blob([[hx,hy],[hx+Math.cos(a-0.5)*30,hy+Math.sin(a-0.5)*18],q,[hx+Math.cos(a+0.5)*30,hy+Math.sin(a+0.5)*18]],4);LS(s,sol,[[hx,hy],lerp([hx,hy],q,0.7)]);LY(s,sol,P,0);}
  leaf46(s,sol,[hx-30,hy+20],[hx-90,hy+50],14,0);leaf46(s,sol,[hx+30,hy+18],[hx+96,hy+36],14,0);limb(s,sol,[[hx,hy+16],[hx+f*8,196]],3,4,0);
  var bg=[];forestBG(s,R,bg,sol,RR(R,184,190));return s;});

S('Tiger moth on a foxglove',['Cream and Black Forewings','Warning in Orange','Bells Up the Stem','Midsummer Dusk','Garden Wall Visitor'],function(R){
  var s=[],sol=[],f=f52(R),fx=150-f*RR(R,30,44);
  // foxglove spike: bells hanging down one side, buds at the top
  var stem=curve([[fx,192],[fx+f*4,140],[fx,80],[fx+f*6,24]],8);LS(s,sol,stem);
  for(var i=0;i<9;i++){var t=0.2+i*0.07,q=stem[Math.floor(t*(stem.length-1))],w=17-i*1.2,L=30-i*1.8;var bl=[[q[0],q[1]],[q[0]+f*w*1.4,q[1]+2],[q[0]+f*w*1.8,q[1]+L*0.5],[q[0]+f*w*1.2,q[1]+L],[q[0]+f*w*0.2,q[1]+L*0.85]];
    LY(s,sol,EP(q[0]+f*w*1.1,q[1]+L*0.8,w*0.45,3),0);LY(s,sol,bl,i%2?0:2,f*70);}
  for(var j=0;j<3;j++){var qq=stem[stem.length-1-j*4];LY(s,sol,EP(qq[0]+f*3,qq[1]+3,3,5),0);}
  for(var l=0;l<3;l++){var b0=[fx,186-l*12];leaf46(s,sol,b0,[b0[0]-f*(50-l*8),b0[1]-RR(R,4,14)],10,0);leaf46(s,sol,b0,[b0[0]+f*(44-l*8),b0[1]-RR(R,4,14)],9,0);}
  // moth resting on a bell at the side, wings tented, blotched forewing pattern
  var mx=fx+f*RR(R,70,84),my=RR(R,96,106);var hw=[[mx,my],[mx+f*40,my-8],[mx+f*56,my+10],[mx+f*20,my+20]];LY(s,sol,hw,1.6,f*60);
  var fw=[[mx-f*4,my-4],[mx+f*52,my-24],[mx+f*66,my-8],[mx+f*20,my+10]];var bl2=[];for(var k=0;k<5;k++){var q2=lerp([mx,my-6],[mx+f*56,my-14],k/5+0.08);bl2.push(EP(q2[0],q2[1]+RR(R,-2,4),RR(R,3,5),RR(R,2,4)));}
  bl2.forEach(function(P){LY(s,sol,P,1,0);});LY(s,sol,fw,0);LY(s,sol,EP(mx-f*4,my-2,5,4),0);LS(s,sol,quad([mx-f*7,my-4],[mx-f*16,my-16],[mx-f*12,my-24],6));
  LS(s,sol,[[mx+f*10,my+12],[fx+f*24,my+24]]);
  // garden wall behind
  var bg=[];bg.push(brickS(4,40,296,196,RR(R,22,26),RR(R,10,12)));bg.push([[4,40],[296,40]]);behind(s,bg,sol);sky(s,R,39,sol);return s;});

S('Woodlouse on a mossy log',['Fourteen Small Legs','Plates Like Armour','Under the Bark','Damp Morning','Rolled, Then Unrolled'],function(R){
  var s=[],sol=[],f=f52(R),cx=150+f*RR(R,-10,4),cy=RR(R,96,104);
  // big close view: overlapping segment plates, antennae, legs beneath, tail prongs
  var L=RR(R,74,82),W=RR(R,36,40),n=7;
  LS(s,sol,quad([cx+f*L,cy-6],[cx+f*(L+30),cy-30],[cx+f*(L+44),cy-22],10));LS(s,sol,quad([cx+f*L,cy+4],[cx+f*(L+32),cy+20],[cx+f*(L+46),cy+10],10));
  var lg2=[];for(var i=0;i<7;i++){var x=cx+f*(L*0.7-i*L*0.22);lg2.push([[x,cy+W*0.6],[x+f*6,cy+W*0.6+10],[x+f*2,cy+W*0.6+16]]);}lg2.forEach(function(p){LS(s,sol,p);});
  LY(s,sol,[[cx-f*L,cy-4],[cx-f*(L+12),cy-10],[cx-f*(L+12),cy-6],[cx-f*L,cy]],0);LY(s,sol,[[cx-f*L,cy+4],[cx-f*(L+12),cy+10],[cx-f*(L+12),cy+6],[cx-f*L,cy+8]],0);
  var head=EP(cx+f*L*0.92,cy,W*0.3,W*0.5);LY(s,sol,head,0);eye(s,cx+f*L*0.96,cy-W*0.25,1.4);
  var body=EP(cx,cy,L,W);var seg=[];for(var k=1;k<=n*1.3;k++){var x2=cx+f*(L*0.78-k*L*1.6/(n*1.3)),hh=W*Math.sqrt(Math.max(0,1-Math.pow((x2-cx)/L,2)));seg.push(arc(x2-f*6,cy,8,hh,f>0?-PI/2:PI/2,f>0?PI/2:1.5*PI));}
  clipIn(s,[serp(seg)],body,sol.slice());shY(s,sol,body,cy+W*0.3,cy+W,1.6,f*20);LS(s,sol,[[cx-f*L*0.9,cy],[cx+f*L*0.8,cy]].map(function(p){return [p[0],p[1]-W*0.1];}));LY(s,sol,body,0);
  // the log: bark furrows and moss tufts, leaf litter below
  var lt=cy+W*0.6+14,lb=lt+RR(R,40,46);var Lg=RP(4,lt,296,lb);var bk=[];for(var y=lt+7;y<lb;y+=7)bk.push(wave(4,296,y,1.6,RR(R,18,30),R()*6));clipIn(s,[serp(bk)],Lg,sol.slice());
  LS(s,sol,scallop(60,lt,40,4,10,0.6).filter(function(p){return p[1]<=lt+1;}));LS(s,sol,scallop(230,lt,46,4,12,0.6).filter(function(p){return p[1]<=lt+1;}));LY(s,sol,Lg,0);
  var bg=[];bg.push(rows(4,296,lb+5,195,6));forestBG(s,R,bg,sol,lt);return s;});

S('Whip spider on a cave wall',['Long Feelers in the Dark','Flat Against the Rock','Torch Beam Visitor','Spiny Arms Folded','Cave Mouth Hunter'],function(R){
  var s=[],sol=[],f=f52(R),cx=150+f*RR(R,-10,6),cy=RR(R,92,100);
  // body, spiny raptorial arms, two whip legs sweeping out, six walking legs
  var cep=EP(cx+f*16,cy,20,16),ab=EP(cx-f*20,cy,22,12);
  [[-1,0.9],[1,-0.9]].forEach(function(p){var k=p[0];LS(s,sol,curve([[cx+f*20,cy+k*10],[cx+f*60,cy+k*40],[cx+f*120,cy+k*60],[cx+f*130,cy+k*86]],10));});
  [[0.3,-1],[0.1,-1],[-0.1,-1],[0.3,1],[0.1,1],[-0.1,1]].forEach(function(q,i){var x0=cx+f*q[0]*40,k=q[1],a=[x0,cy+k*10],m=[x0+f*(i%3-1)*30,cy+k*42],e=[x0+f*(i%3-1)*56,cy+k*66];LY(s,sol,tube([a,m,e],function(u){return 1.8-0.8*u;}).P,0);});
  [-1,1].forEach(function(k){var a=[cx+f*32,cy+k*6],m=[cx+f*48,cy+k*24],e=[cx+f*60,cy+k*6];LY(s,sol,tube(curve([a,m,e],6),function(u){return 2.6;}).P,0);LS(s,sol,spikes(curve([a,m,e],6),2,4,k));});
  eye(s,cx+f*30,cy-4,1.4);eye(s,cx+f*30,cy+4,1.4);LS(s,sol,[[cx+f*16,cy-12],[cx+f*16,cy+12]]);LY(s,sol,cep,1.6,f*30);
  var rg=[];for(var x=-36;x<-4;x+=5)rg.push(arc(cx-f*(4-x)+f*-16,cy,3,11*Math.sqrt(1-Math.pow((x+20)/24,2)),-PI/2,PI/2));clipIn(s,[serp(rg)],ab,sol.slice());LY(s,sol,ab,0);
  // rough rock wall with cracks and a lit patch
  var bg=[];for(var i=0;i<9;i++){var x0=RR(R,10,290),y0=RR(R,10,190);bg.push([[x0,y0],[x0+RR(R,-20,20),y0+RR(R,10,24)],[x0+RR(R,-30,30),y0+RR(R,24,40)]]);}
  bg.push(waterS(R,4,296,8,194,RR(R,4.6,5.2),1.6));
  behind(s,bg,sol);return s;});

S('Kauri tree in the forest',['Trunk Like a Column','Two Thousand Years Up','Bark Falling in Flakes','Above the Tree Ferns','Northland Giant'],function(R){
  var s=[],sol=[],f=f52(R),tx=150+f*RR(R,-12,4),tw=RR(R,22,26),cr=RR(R,34,40);
  // tree ferns in front, then the massive straight trunk, crown of branches at the top
  [tx-f*RR(R,70,90),tx+f*RR(R,64,84)].forEach(function(x,i){var top=RR(R,120,134);LY(s,sol,RP(x-3,top,x+3,190),1.2,90);for(var k=0;k<5;k++){var a=-PI+0.3+k*(PI-0.6)/4,e=[x+Math.cos(a)*44,top+Math.sin(a)*22+16];LS(s,sol,pinn([x,top],e,6,7,4));}});
  var T=[[tx-tw,192],[tx-tw*0.82,cr],[tx+tw*0.82,cr],[tx+tw,192]];var fl=[];for(var i=0;i<8;i++){var y=RR(R,cr+10,186),x=tx+RR(R,-tw*0.7,tw*0.7);fl.push(EP(x,y,RR(R,3,6),RR(R,2,3)));}fl.forEach(function(P){LS(s,sol,poly(P));});
  shX(s,sol,T,tx+f*tw*0.3,tx+f*tw,1.8,90);LY(s,sol,T,0);
  var crown=[];for(var b=0;b<5;b++){var a0=-PI/2+(b-2)*0.5,e=[tx+Math.cos(a0)*RR(R,70,96),cr+Math.sin(a0)*30+RR(R,-4,8)];limb(s,sol,[[tx,cr+6],lerp([tx,cr],e,0.5),e],5,2.5,0);crown.push(e);}
  crown.forEach(function(e){bush(s,sol,R,e[0],e[1]+6,RR(R,20,26),RR(R,14,18),2.2);});
  var bg=[];forestBG(s,R,bg,sol,192);return s;});

S('Travertine terraces',['White Steps of Stone','Pools Above Pools','Warm Water Falling','Calcium Cascade','Barefoot on the Rim'],function(R){
  var s=[],sol=[],f=f52(R);
  // stepped pools: each rim a scalloped curve, water rows inside, drips over the lip
  var n=4,y0=RR(R,66,74),dy=(186-y0)/n;
  for(var i=n-1;i>=0;i--){}
  for(var i=0;i<n;i++){var y=186-i*dy,w=140-i*14+RR(R,-6,6),cx=150+f*(i%2?10:-6);var rim=[];for(var x=cx-w;x<=cx+w;x+=3)rim.push([x,y-dy*0.55+2.5*Math.sin((x-cx)/7+i)]);
    var P=[[cx-w,y]].concat(rim).concat([[cx+w,y]]);var dr=[];for(var x2=cx-w+8;x2<cx+w;x2+=RR(R,8,12))dr.push([[x2,y-dy*0.5],[x2+RR(R,-1,1),y]]);
    clipIn(s,[serp(dr)],P,sol.slice());
    var pool=[[cx-w+6,y-dy*0.55],[cx+w-6,y-dy*0.55],[cx+w-14,y-dy*0.95],[cx-w+14,y-dy*0.95]];waterIn(s,R,pool,y-dy,y-dy*0.5,3.6,sol.slice());LY(s,sol,P,0);}
  // hills and sky behind
  var bg=[];hills(bg,R,y0,RR(R,16,26),2.6);fin(s,R,bg,sol,y0-20);return s;});

S('Hop garden with poles',['Bines up the Strings','Picking Time in Kent','Cones in the Wind','Rows to the Oast','Green Curtains'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,150,156),vx=150+f*RR(R,20,50);
  // tall poles in perspective rows with wirework, strings climbing, bines covered in cones
  var front=[];for(var i=0;i<5;i++){var x=24+i*63+RR(R,-4,4);front.push(x);}
  front.forEach(function(x,i){var top=RR(R,14,22);var cones=[];for(var y=top+16;y<gy-10;y+=RR(R,7,9)){var xx=x+(i%2?8:-8)*Math.sin(y/14);cones.push(EP(xx,y,3,4));}
    cones.forEach(function(P){LY(s,sol,P,0);});LS(s,sol,curve([[x,gy],[x+6,gy-50],[x-6,gy-100],[x+4,top+10]],8));LY(s,sol,RP(x+18,top,x+22,gy),1,90);
    LS(s,sol,[[x+20,top],[x,top+8]]);});
  LS(s,sol,[[4,RR(R,16,20)],[296,RR(R,16,20)]]);
  // receding rows toward the vanishing point
  var bg=[];for(var j=0;j<5;j++){var x=24+j*63+20,tx=vx+(x-vx)*0.25;bg.push([[x,gy],[tx,gy-34]]);bg.push([[x,18],[tx,gy-80]]);}
  for(var k=1;k<5;k++){var t=k/5;var xs=[];for(var j2=0;j2<6;j2++){var x2=4+j2*58,xt=vx+(x2-vx)*(1-t*0.75);xs.push([[xt,gy-t*34],[xt,18+t*(gy-98)]]);}A(bg,xs);}
  var oy=gy-34;bg.push([[vx-26,oy],[vx-26,oy-24],[vx-20,oy-40],[vx-14,oy-24],[vx-14,oy]]);gnd(bg,R,gy);behind(s,bg,sol);sky(s,R,gy-35,sol);return s;});

S('Pirogue on a river',['Carved from One Trunk','Paddling Upstream','Morning on the Niger','Pole and Paddle','Cargo of Gourds'],function(R){
  var s=[],sol=[],f=f52(R),wy=RR(R,118,124),cx=150+f*RR(R,-10,10),L=RR(R,116,124);
  // long dugout with a paddler kneeling, gourds and a basket aboard
  var px=cx-f*L*0.45,pb=wy-2;LY(s,sol,EP(px,pb-44,6,6),0);limb(s,sol,[[px,pb-38],[px-f*2,pb-18]],5,6,1.4,90);
  limb(s,sol,[[px,pb-32],[px+f*14,pb-26],[px+f*22,pb-38]],2,1.6,0);var pd=[[px+f*30,pb-56],[px+f*14,pb+12]];LS(s,sol,pd);LY(s,sol,lens([px+f*14,pb+4],[px+f*10,pb+24],4),0);
  for(var g=0;g<3;g++){var gx=cx+f*(g*22-6);fruit46(s,sol,gx,pb-8,9,8,1.4,f,0);LS(s,sol,[[gx,pb-16],[gx+2,pb-20]]);}
  LY(s,sol,[[cx+f*58,pb-2],[cx+f*60,pb-20],[cx+f*84,pb-20],[cx+f*82,pb-2]],0);lat50(s,sol,[[cx+f*58,pb-2],[cx+f*60,pb-20],[cx+f*84,pb-20],[cx+f*82,pb-2]],3);
  var hull=[[cx-L,wy-8],[cx-L*0.8,wy-4],[cx+L*0.8,wy-4],[cx+L,wy-8],[cx+L*0.86,wy+6],[cx-L*0.86,wy+6]];LY(s,sol,EP(cx,wy-4,L*0.82,3.4),0);shY(s,sol,hull,wy-2,wy+6,1.6,0);LY(s,sol,hull,0);
  LS(s,sol,wave(cx-L,cx+L,wy+10,1.2,10,0));
  // far bank with palms and huts, water
  var bg=[];var by=wy-RR(R,24,30);bg.push([[4,by],[296,by]]);for(var h=0;h<RI(R,2,3);h++){var hx=RR(R,20,280);bg.push([[hx-12,by],[hx-12,by-10],[hx,by-20],[hx+12,by-10],[hx+12,by]]);}
  for(var p=0;p<3;p++){var tx=RR(R,10,290);bg.push([[tx,by],[tx+2,by-30]]);bg.push([[tx-12,by-24],[tx+2,by-30],[tx+14,by-24]]);}
  bg.push(waterS(R,4,296,by+5,195,RR(R,5.5,6.5),1.1));behind(s,bg,sol);sky(s,R,by-1,sol);return s;});

S('Pedicab at the kerb',['Fare for Two','Canopy Against the Sun','Waiting at the Corner','Three Wheels, One Rider','Bell on the Handlebar'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,166,172),cx=150+f*RR(R,-10,4),wr=RR(R,20,23);
  // rear passenger seat with canopy, front rider's frame and wheel
  var rx=cx-f*44,fx=cx+f*72;
  [rx-f*6,fx].forEach(function(x){spokeW(s,sol,x,gy-wr,wr,14);});
  var can=[[rx-f*44,gy-112],[rx+f*30,gy-112],[rx+f*36,gy-96],[rx+f*30,gy-62],[rx-f*44,gy-62],[rx-f*48,gy-96]];var ribs=[];for(var i=1;i<5;i++){var x=rx-f*44+f*i*15;ribs.push([[x,gy-112],[x,gy-62]]);}
  clipIn(s,[serp(ribs)],can,sol.slice());LS(s,sol,fringe(rx-f*44-(f<0?0:0),rx+f*30,gy-96,4,4,R).map(function(p){return [p[0],p[1]];}));LY(s,sol,can,0);
  LY(s,sol,[[rx-f*36,gy-40],[rx+f*24,gy-40],[rx+f*28,gy-30],[rx-f*36,gy-30]],1.6,0);LY(s,sol,RP(Math.min(rx-f*36,rx-f*30),gy-62,Math.max(rx-f*36,rx-f*30),gy-30),1.6,90);
  LY(s,sol,[[rx-f*40,gy-30],[rx+f*30,gy-30],[rx+f*26,gy-18],[rx-f*36,gy-18]],0);
  var sd=[rx+f*58,gy-60];LY(s,sol,RP(sd[0]-6,sd[1]-3,sd[0]+6,sd[1]),0);LS(s,sol,[[rx+f*30,gy-24],sd,[fx,gy-wr]]);LS(s,sol,[[sd[0],sd[1]],[rx+f*52,gy-wr]]);
  LS(s,sol,[[fx,gy-wr],[fx-f*8,gy-72],[fx-f*20,gy-76]]);LY(s,sol,EP(fx-f*4,gy-74,2.6,2.6),0);LY(s,sol,EP(rx+f*52,gy-wr,5,5),0);
  // street: kerb, shopfronts behind
  var bg=[];bg.push([[4,gy+6],[296,gy+6]]);bg.push(RP(4,gy-6,296,gy).concat([[4,gy-6]]));A(bg,[rows(4,296,gy+12,194,7)]);var sx=4;while(sx<290){var w=RR(R,56,72),h=RR(R,90,120);bg.push([[sx,gy-6],[sx,gy-6-h],[sx+w,gy-6-h],[sx+w,gy-6]]);bg.push(RP(sx+8,gy-6-h+12,sx+w-8,gy-6-h+28).concat([[sx+8,gy-6-h+12]]));bg.push(zz(sx,sx+w,gy-6-h+32,gy-6-h+40,5));bg.push(brickS(sx,gy-6-h+42,sx+w,gy-6,12,7));sx+=w+RR(R,4,8);}
  behind(s,bg,sol);sky(s,R,gy-130,sol);return s;});

// ---- batch 52 chunk C: tools, instruments, buildings ----
// dry-stone courses inside a polygon: rows of irregular stones (one stroke per row)
function stones52(s,sol,R,P,x0,x1,y0,y1,rh){var r=[],d=1;for(var y=y0;y<y1;y+=rh){var row=[[d>0?x0:x1,y]],xs=[];for(var x=x0+RR(R,4,10);x<x1-3;x+=RR(R,8,14))xs.push(x);if(d<0)xs.reverse();
  xs.forEach(function(x){row.push([x,y],[x+RR(R,-1.5,1.5),y+rh],[x,y]);});row.push([d>0?x1:x0,y]);r.push(row);d=-d;}r.forEach(function(row){clipIn(s,[row],P,sol.slice());});}
// bamboo tube with nodes, vertical
function bamboo52(s,sol,x,y0,y1,w,g){var P=RP(x-w,y0,x+w,y1);var n=[];for(var y=y0+RR2(14);y<y1-4;y+=18)n.push([[x-w,y],[x+w,y]]);LS(s,sol,serp(n));if(g)shX(s,sol,P,x+w*0.3,x+w,g,90);LY(s,sol,P,0);return P;}
// tiled curved roof band with ridge (east Asian)
function roof52(s,sol,cx,y,w,h,flare,g){var P=[[cx-w-flare,y-flare*0.5]].concat(quad([cx-w-flare,y-flare*0.5],[cx-w*0.7,y-h*0.3],[cx-w*0.5,y-h],10).slice(1)).concat([[cx+w*0.5,y-h]]).concat(quad([cx+w*0.5,y-h],[cx+w*0.7,y-h*0.3],[cx+w+flare,y-flare*0.5],10).slice(1)).concat([[cx+w,y],[cx-w,y]]);
  var t=[];for(var x=cx-w;x<=cx+w;x+=g||4)t.push([[x,y],[cx+(x-cx)*0.5,y-h]]);clipIn(s,[serp(t)],P,sol.slice());LY(s,sol,P,0);LY(s,sol,RP(cx-w*0.55,y-h-4,cx+w*0.55,y-h),1.2,0);return P;}

S('Secateurs and rose stems',['Cut Above the Bud','Pruning Day','Thorns and Steel','Winter Roses','The Spring Clicks Back'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,152,158),b=ty+RR(R,10,14),cx=150-f*RR(R,10,22),cy=b-RR(R,26,32);
  // secateurs lying open: curved blade and anvil, pivot bolt, spring, two handles with grips
  var pv=[cx+f*26,cy];LY(s,sol,EP(pv[0],pv[1],4.4,4.4),0);LY(s,sol,EP(pv[0],pv[1],1.8,1.8),0);
  var bl=[[pv[0],pv[1]-4]].concat(quad([pv[0],pv[1]-4],[pv[0]+f*24,pv[1]-14],[pv[0]+f*42,pv[1]-6],10).slice(1)).concat(quad([pv[0]+f*42,pv[1]-6],[pv[0]+f*24,pv[1]-2],[pv[0]+f*4,pv[1]+2],10).slice(1));LY(s,sol,bl,0);
  var an=[[pv[0],pv[1]+3],[pv[0]+f*30,pv[1]+8],[pv[0]+f*34,pv[1]+14],[pv[0],pv[1]+9]];LY(s,sol,an,1.4,0);
  LS(s,sol,[[pv[0]-f*10,pv[1]-4],[pv[0]-f*14,pv[1]],[pv[0]-f*10,pv[1]+4],[pv[0]-f*14,pv[1]+8]]);
  var h1=strip45([pv[0]-f*6,pv[1]-4],[cx-f*70,cy-18],5,6),h2=strip45([pv[0]-f*6,pv[1]+4],[cx-f*70,cy+16],5,6);[h1,h2].forEach(function(H0){clipIn(s,[hatch(H0,1.6,f*20)],H0,sol.slice());LY(s,sol,H0,0);});
  // cut rose stems with thorns and leaves, a bloom, a trug edge
  for(var i=0;i<3;i++){var y=b-6-i*7,x0=cx-f*RR(R,60,80),x1=cx+f*RR(R,70,110);var st=[[x0,y],[x1,y-RR(R,4,10)]];LS(s,sol,spikes(curve([st[0],lerp(st[0],st[1],0.5),st[1]],8),3,3,i%2?1:-1));
    leaf46(s,sol,lerp(st[0],st[1],0.6),[lerp(st[0],st[1],0.6)[0]+f*10,y-16],6,0);}
  var rx=cx+f*RR(R,104,116),ry=b-24;LS(s,sol,spiral(rx,ry,1.5,13,3,0));LY(s,sol,scallop(rx,ry,15,13,6,0.15).slice(0,-1),0);
  wallT(s,R,ty,sol);return s;});

S('Sack truck with sacks',['Two Wheels and a Lip','Corn to the Mill','Leaning Back to Go','Hessian Load','Warehouse Floor'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,170,176),wx=150-f*RR(R,6,18),wr=RR(R,16,18);
  // sacks on the toe plate, the frame leaning back, handles
  var lean=f*0.28,base=[wx+f*14,gy-4];function T(x,y){return rot([[x,y]],base[0],base[1],-lean)[0];}
  for(var k=0;k<2;k++){var y0=gy-6-k*38;var sk=blob([T(base[0]-f*30,y0),T(base[0]-f*34,y0-20),T(base[0]-f*26,y0-36),T(base[0]+f*2,y0-38),T(base[0]+f*6,y0-18),T(base[0]+f*2,y0)],4);
    var ht=[];lattice(ht,sk,2.8);clipIn(s,ht,sk,sol.slice());LY(s,sol,sk,0);}
  var tie=T(base[0]-f*14,gy-86);LS(s,sol,[[tie[0]-4,tie[1]-6],tie,[tie[0]+4,tie[1]-6]]);
  var r1=strip45(T(base[0]+f*4,gy-2),T(base[0]+f*4,gy-120),2.4,2.4),r2=strip45(T(base[0]+f*12,gy-2),T(base[0]+f*12,gy-120),2.4,2.4);LY(s,sol,r1,0);LY(s,sol,r2,0);
  [40,80].forEach(function(h){LS(s,sol,[T(base[0]+f*4,gy-h),T(base[0]+f*12,gy-h)]);});
  [T(base[0]+f*4,gy-120),T(base[0]+f*12,gy-120)].forEach(function(p){LY(s,sol,tube([p,[p[0]+f*6,p[1]-6],[p[0]+f*14,p[1]-8]],function(){return 2.2;}).P,1,0);});
  LY(s,sol,[[base[0]-f*36,gy-2],[base[0]+f*12,gy-2],[base[0]+f*12,gy+1],[base[0]-f*36,gy+1]],0);
  spokeW(s,sol,base[0]+f*14,gy-wr,wr,10);
  // warehouse: stacked sacks behind, plank floor, door
  var bg=[];var sx=wx+f*RR(R,70,90);for(var r=0;r<3;r++)for(var c=0;c<3-r;c++){var x=sx+f*(c*30+r*15),y=gy-16-r*22;bg.push(poly(EP(x,y,15,11)));}
  bg.push(rows(4,296,gy,196,6));var dx=wx-f*RR(R,90,100);bg.push([[dx-30,gy],[dx-30,gy-110],[dx+30,gy-110],[dx+30,gy]]);bg.push(zz(dx-30,dx+30,gy-110,gy,6));
  bg.push(rows(4,296,10,gy-2,RR(R,7,9)));behind(s,bg,sol);return s;});

S('Wooden hand plane with shavings',['Curls Off the Edge','Beech Body, Iron Blade','Tune the Wedge','Long Grain Morning','Sharp and Set Fine'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,150,156),cx=150-f*RR(R,6,18),pb=ty-RR(R,6,10),L=RR(R,76,84),ph=RR(R,26,30);
  // shavings curling out of the mouth
  var mx=cx-f*6;for(var i=0;i<3;i++){LS(s,sol,spiral(mx+f*(14+i*16),pb-ph-14-i*4,2,10+i*2,1.6,i));}
  // wedge and iron sticking up, front horn, body with grain
  LY(s,sol,[[mx-f*4,pb-ph],[mx-f*14,pb-ph-26],[mx-f*6,pb-ph-28],[mx+f*4,pb-ph]],1.4,90);LY(s,sol,[[mx+f*2,pb-ph],[mx-f*6,pb-ph-34],[mx+f*0,pb-ph-36],[mx+f*8,pb-ph]],0);
  LY(s,sol,EP(cx+f*(L-18),pb-ph-10,6,8),1.6,0);var tote=blob([[mx-f*14,pb-ph],[mx-f*22,pb-ph-30],[mx-f*44,pb-ph-34],[mx-f*56,pb-ph-22],[mx-f*48,pb-ph]],4);LY(s,sol,EP(mx-f*38,pb-ph-18,7,5),0);LY(s,sol,tote,1.6,f*30);LY(s,sol,RP(cx+f*(L-21)-(0),pb-ph-4,cx+f*(L-15),pb-ph),0);
  var B=[[cx-L,pb],[cx-L,pb-ph+6],[cx-L+6,pb-ph],[cx+L-6,pb-ph],[cx+L,pb-ph+6],[cx+L,pb]];var gr=[];for(var y=pb-ph+4;y<pb-2;y+=3)gr.push(wave(cx-L,cx+L,y,0.8,RR(R,20,30),y));clipIn(s,[serp(gr)],B,sol.slice());shX(s,sol,B,cx+f*L*0.5,cx+f*L,1.6,90);
  var top=[[cx-L+6,pb-ph],[cx+L-6,pb-ph],[cx+L-10,pb-ph-6],[cx-L+10,pb-ph-6]];LY(s,sol,top,0);LY(s,sol,B,0);
  // board in the vice with a fresh face, loose shavings on the bench
  var bd=[[4,pb],[296,pb],[296,pb+10],[4,pb+10]];LY(s,sol,bd,0);clipIn(s,[hatch(RP(4,pb,296,pb+10),2.6,0)],bd,sol.slice());
  for(var k=0;k<4;k++){var x=RR(R,30,270);if(Math.abs(x-cx)<L)continue;LS(s,sol,spiral(x,ty+14,2,9,1.5,k));}
  var bg=[];tableS(bg,R,ty+6,'none');var tl=[];for(var t=0;t<6;t++){var x2=20+t*48;tl.push([[x2,20],[x2,80]]);tl.push(RP(x2-6,80,x2+6,96).concat([[x2-6,80]]));}A(bg,tl);bg.push([[4,20],[296,20]]);bg.push(rows(4,296,100,ty,5));A(bg,hatchEO([[[4,22],[296,22],[296,96],[4,96]]],6,90));behind(s,bg,sol);return s;});

S('Fretsaw at a bench pin',['Deep Throat Frame','Fine Blade, Slow Curve','Silver Sheet, Pierced','The V-Slot','Saw Dust on the Pin'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,120,128),px=150+f*RR(R,-6,8);
  // saw: deep C-frame, vertical blade through the work, handle below
  var bx=px+f*RR(R,6,14),top=ty-RR(R,50,56),bot=ty+RR(R,48,54),dp=RR(R,70,78);
  LS(s,sol,[[bx,top+4],[bx,bot-4]]);
  var fr=tube([[bx,top],[bx-f*dp*0.6,top-4],[bx-f*dp,top+10],[bx-f*dp,bot-10],[bx-f*dp*0.6,bot+4],[bx,bot]],function(){return 2.6;});LY(s,sol,fr.P,0);
  [top,bot].forEach(function(y){LY(s,sol,RP(bx-4,y-4,bx+4,y+4),0);LY(s,sol,EP(bx+f*8,y,3,3),0);});
  limb(s,sol,[[bx,bot+4],[bx,bot+20],[bx,bot+40]],6,7,1.6,90);
  // sheet of metal with pierced pattern on the bench pin
  var sh=[[px-f*60,ty-6],[px+f*60,ty-10],[px+f*64,ty+2],[px-f*56,ty+6]];var hole=[];for(var i=0;i<4;i++){var hx=px-f*40+f*i*24;hole.push(heartP?heartP(hx,ty-2,4):EP(hx,ty-2,4,3));}hole.forEach(function(P){LY(s,sol,P,0);});LY(s,sol,sh,1.4,f*70);
  var pin=[[px-f*20,ty+6],[px+f*80,ty+2],[px+f*84,ty+14],[px-f*20,ty+18]];LY(s,sol,[[bx-f*8,ty+2],[bx,ty+12],[bx+f*8,ty+2]],0);LY(s,sol,pin,0);clipIn(s,[hatch(pin,2.2,0)],pin,sol.slice(0,-1));
  LY(s,sol,RP(Math.min(px-f*20,px-f*30),ty+18,Math.max(px-f*20,px-f*30),ty+34),1.4,90);
  // bench edge and drawer with tools, wall
  var bg=[];bg.push([[4,ty+18],[296,ty+18]]);bg.push(RP(4,ty+34,296,196).concat([[4,ty+34]]));bg.push(RP(40,ty+46,260,ty+70).concat([[40,ty+46]]));bg.push([[140,ty+56],[160,ty+56]]);
  var tools=[];for(var t=0;t<6;t++){var x=24+t*50;tools.push([[x,20],[x,64]]);tools.push(poly(EP(x,70,4,6)));}A(bg,tools);bg.push(rows(4,296,10,ty+14,RR(R,5,6)));behind(s,bg,sol);return s;});

S('Bobbin lace pillow',['Pins Hold the Pattern','Forty Bobbins','Cross, Twist, Cross','Lace by the Window','Spangles Jingling'],function(R){
  var s=[],sol=[],f=f52(R),cx=150+f*RR(R,-8,8),cy=RR(R,108,114),pr=RR(R,84,90),pry=pr*0.42;
  // bobbins hanging over the front edge in pairs, with bead spangles
  var n=RI(R,12,14);for(var i=0;i<n;i++){var x=cx-pr*0.62+i*pr*1.24/(n-1),y0=cy+pry*0.55+RR(R,-2,2),y1=y0+RR(R,22,30);LS(s,sol,[[x,cy-6],[x,y0]]);
    var bb=[[x-2,y0],[x+2,y0],[x+2.6,y1],[x,y1+3],[x-2.6,y1]];LY(s,sol,EP(x,y1+6,2.6,2.6),0);LY(s,sol,bb,0);}
  // the worked lace across the pillow: zigzag ground with pins along the edge
  var lace=[];for(var k=0;k<14;k++){var x=cx-pr*0.6+k*pr*0.09;lace.push([x,cy-26],[x+pr*0.045,cy-12],[x,cy+2]);}LS(s,sol,lace);
  var pins=[];for(var p=0;p<14;p++){var x2=cx-pr*0.6+p*pr*0.09;pins.push([x2,cy-26],[x2,cy-32],[x2,cy-26]);}LS(s,sol,pins);LY(s,sol,RP(cx-pr*0.62,cy-28,cx+pr*0.62,cy+4),0);
  // pattern card and the bolster pillow
  var card=[[cx-pr*0.66,cy-36],[cx+pr*0.66,cy-36],[cx+pr*0.7,cy+8],[cx-pr*0.7,cy+8]];LY(s,sol,card,0);
  var P=EP(cx,cy,pr,pry);clipIn(s,[hatch(P,2.4,f*30)],RP(cx+f*pr*0.3-(f<0?pr:0),cy-pry,cx+f*pr*0.3+(f>0?pr:0),cy+pry),sol.slice());LY(s,sol,P,0);
  // stand legs and a basket of thread
  LY(s,sol,[[cx-pr*0.5,cy+pry],[cx-pr*0.6,192],[cx-pr*0.54,192],[cx-pr*0.42,cy+pry]],0);LY(s,sol,[[cx+pr*0.5,cy+pry],[cx+pr*0.6,192],[cx+pr*0.54,192],[cx+pr*0.42,cy+pry]],0);
  var kx=cx+f*(pr+30);for(var b2=0;b2<3;b2++)LY(s,sol,EP(kx-10+b2*10,170,5,5),0);var bk=[[kx-20,170],[kx+20,170],[kx+16,190],[kx-16,190]];lat50(s,sol,bk,3);LY(s,sol,bk,0);
  room46(s,sol,R,180);return s;});

S('Magnifier over a map',['Contour Lines, Close','Planning the Route','Glass Over the Valley','Where the Path Forks','Brass Rim, Old Paper'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,176,182);
  // magnifier: rim and handle, the lens shows enlarged contours
  var lx=150+f*RR(R,-20,0),ly=RR(R,90,98),lr=RR(R,36,40);var L=EP(lx,ly,lr,lr*0.86);
  var big=[];for(var k=0;k<6;k++)big.push(wave(lx-lr,lx+lr,ly-lr+8+k*12,5,40,k*0.7));clipIn(s,[serp(big)],L,sol.slice());LS(s,sol,arc(lx,ly,lr*0.7,lr*0.6,-2.6,-1.9));
  LY(s,sol,L,0);var Rim=EP(lx,ly,lr+4,lr*0.86+4);LY(s,sol,Rim,0);
  var h=strip45([lx+f*(lr*0.7),ly+lr*0.7],[lx+f*(lr+60),ly+lr+34],5,6);clipIn(s,[hatch(h,1.6,f*40)],h,sol.slice());LY(s,sol,h,0);
  // the map: folded paper on the table, contours, a dashed path, a compass rose, a pencil
  var M=[[24,30],[276,22],[284,ty-8],[16,ty-2]];var co=[];for(var c=0;c<15;c++)co.push(wave(16,284,36+c*9.5,3,RR(R,30,46),c*1.1));
  var path=[];for(var x=30;x<270;x+=10){path.push([[x,150-Math.sin(x/40)*30],[x+5,150-Math.sin((x+5)/40)*30]]);}path.forEach(function(p){clipIn(s,[p],M,sol.slice());});
  var rx=f>0?250:50;LS(s,sol,spokes52(rx,52,12,12,8,0,0.25));
  clipIn(s,[serp(co)],M,sol.slice());LS(s,sol,[[100,26],[106,ty-4]]);LS(s,sol,[[196,24],[200,ty-6]]);LY(s,sol,M,0);
  var pc=[[lx-f*90,ty-6],[lx-f*30,ty-30],[lx-f*28,ty-26],[lx-f*88,ty-2]];LY(s,sol,pc,1.4,f*-20);
  var bg=[];bg.push(rows(4,296,ty,196,5));bg.push([[4,ty],[296,ty]]);A(bg,hatchEO([[[4,4],[296,4],[296,ty],[4,ty]]],RR(R,7,8),35));behind(s,bg,sol);return s;});

S('Water clock with a float',['Drop by Drop','The Hours Rising','Float and Pointer','Before Pendulums','Bronze Basin Time'],function(R){
  var s=[],sol=[],f=f52(R),ty=RR(R,160,166),b=ty+RR(R,8,12),cx=150+f*RR(R,4,16);
  // upper tank on a stand drips into the tall vessel; float rod with pointer against a scale
  var ux=cx-f*RR(R,62,70),ut=b-RR(R,128,136);cyl50(s,sol,ux,ut+30,22,30,1.6,f,0);LY(s,sol,RP(ux-16,ut+30,ux+16,b),0);clipIn(s,[zz(ux-16,ux+16,ut+30,b,8)],RP(ux-16,ut+30,ux+16,b),sol.slice(0,-1));
  var sp=[[ux+f*20,ut+20],[cx-f*10,ut+24],[cx-f*10,ut+30]];LY(s,sol,tube(sp,function(){return 1.6;}).P,0);
  for(var d=0;d<3;d++){var y=ut+36+d*8;LY(s,sol,[[cx-f*10,y],[cx-f*10+1.2,y+3],[cx-f*10,y+4.5],[cx-f*10-1.2,y+3]],0);}
  var vt=ut+62,vw=RR(R,26,30);var ry=b-RR(R,32,40);LY(s,sol,RP(cx-1.5,ut+10,cx+1.5,ry-4),0);LY(s,sol,[[cx,ut+12],[cx+f*40,ut+10],[cx+f*40,ut+14]],0);LY(s,sol,RP(cx-10,ry-4,cx+10,ry),1,0);
  var V=RP(cx-vw,vt,cx+vw,b);clipIn(s,[waterS(R,cx-vw,cx+vw,ry+2,b-2,3,0.6)],V,sol.slice());LY(s,sol,EP(cx,vt,vw,4),0);LY(s,sol,V,0);
  // hour scale on a board behind the pointer
  var sx=cx+f*44,sc=[];for(var y2=ut+4;y2<b-8;y2+=8)sc.push([[sx,y2],[sx+f*(y2%16?8:14),y2]]);LS(s,sol,serp(sc));LY(s,sol,RP(Math.min(sx-4,sx+f*24),ut,Math.max(sx-4,sx+f*24),b),0);
  disc50(s,sol,cx-f*20,b+2,110,5,3,1.2);
  wallT(s,R,ty,sol);return s;});

S('Dhol with sticks',['Bhangra Beat','Thick Stick, Thin Stick','Rope Laced Tight','Harvest Festival','Heard Three Fields Away'],function(R){
  var s=[],sol=[],f=f52(R),cx=150+f*RR(R,-10,4),cy=RR(R,112,118),L=RR(R,64,70),r=RR(R,38,42);
  // sticks resting across the drum
  LY(s,sol,strip45([cx-f*40,cy-r-6],[cx+f*70,cy-r-36],2.6,2.6),1,0);LY(s,sol,strip45([cx-f*20,cy-r-2],[cx+f*80,cy-r-14],1.2,1.2),0);
  // the barrel drum on its side: near drumhead, rope lacing in a zigzag, shoulder strap
  var hx=cx+f*L;LY(s,sol,EP(hx,cy,r*0.34,r*0.92),0);LY(s,sol,EP(hx,cy,r*0.4,r),0);
  var B=[[cx-f*L,cy-r*0.9],[cx-f*L*0.2,cy-r*1.05],[hx,cy-r],[hx,cy+r],[cx-f*L*0.2,cy+r*1.05],[cx-f*L,cy+r*0.9]];
  var lace=[];for(var i=0;i<=12;i++){var t=i/12,x=cx-f*L+f*2*L*t,yy=i%2?cy-r*0.98:cy+r*0.98;lace.push([cx-f*L+(f*2*L)*t,i%2?cy-r*(0.9+0.15*Math.sin(t*PI)):cy+r*(0.9+0.15*Math.sin(t*PI))]);}
  clipIn(s,[lace,hatch(B,RR(R,2.4,2.8),f*80)],B,sol.slice());LY(s,sol,B,0);LY(s,sol,EP(cx-f*L,cy,r*0.36,r*0.9),0);
  LS(s,sol,quad([cx-f*L*0.7,cy-r],[cx,cy-r-60],[cx+f*L*0.7,cy-r],12));
  // a durrie rug and floor cushions behind
  var bg=[];var fy=cy+r+8;bg.push(RP(20,fy-4,280,fy+20).concat([[20,fy-4]]));bg.push(zz(26,274,fy,fy+16,8));floorS(bg,R,fy+20,12);
  bg.push([[4,fy-4],[296,fy-4]]);A(bg,hatchEO([[[4,4],[296,4],[296,fy-4],[4,fy-4]]],RR(R,9,11),40));A(bg,hatchEO([[[4,4],[296,4],[296,fy-4],[4,fy-4]]],RR(R,9,11),-40));behind(s,bg,sol);return s;});

S('Sarangi with its bow',['Hundred Colours Voice','Sympathetic Strings','Bowed on the Lap','Raga at Midnight','Carved from One Block'],function(R){
  var s=[],sol=[],f=f52(R),cx=150-f*RR(R,20,32),b=RR(R,170,176),h=RR(R,140,150),w=RR(R,30,34);
  // bow across the instrument
  LY(s,sol,strip45([cx+f*60,b-30],[cx-f*40,b-h+20],2,2),0);LS(s,sol,[[cx+f*56,b-24],[cx-f*44,b-h+26]]);
  // the body: waisted base with skin, upper neck box with tuning pegs, sympathetic string pegs along the side
  var t=b-h;var pegs=[];for(var i=0;i<4;i++){var y=t+8+i*9;LY(s,sol,RP(cx-w*0.55-10,y-2,cx-w*0.55,y+2),0);LY(s,sol,RP(cx+w*0.55,y-2,cx+w*0.55+10,y+2),0);}
  for(var j=0;j<9;j++){var y2=t+48+j*7;LY(s,sol,EP(cx+f*(w*0.5+4),y2,2.4,2),0);}
  var st=[];for(var k=0;k<5;k++){var x=cx-6+k*3;st.push([[x,t+6],[x,b-20]]);}LS(s,sol,serp(st));LY(s,sol,RP(cx-9,b-22,cx+9,b-18),0);
  var skin=[[cx-w,b-58],[cx+w,b-58],[cx+w*0.9,b-4],[cx,b],[cx-w*0.9,b-4]];LY(s,sol,skin,2.2,f*30);
  var body=[[cx-w*0.55,t],[cx+w*0.55,t],[cx+w*0.55,b-82],[cx+w*0.75,b-70],[cx+w*0.6,b-62],[cx+w,b-58],[cx+w,b-58],[cx-w,b-58],[cx-w*0.6,b-62],[cx-w*0.75,b-70],[cx-w*0.55,b-82]];
  shX(s,sol,body,cx+f*w*0.2,cx+f*w,1.6,90);LY(s,sol,body,0);
  // a low wooden stool and a cushion beside
  var sx=cx+f*RR(R,90,100);LY(s,sol,EP(sx,b-32,26,6),0);LY(s,sol,arc(sx,b-32,26,6,0,PI).concat(arc(sx,b-26,26,6,PI,0)),1.6,90);LY(s,sol,[[sx-20,b-26],[sx-22,b],[sx-18,b],[sx-16,b-26]],0);LY(s,sol,[[sx+20,b-26],[sx+22,b],[sx+18,b],[sx+16,b-26]],0);
  room46(s,sol,R,b);return s;});

S('Khene bamboo mouth organ',['Sixteen Pipes in Two Rows','Breath In, Breath Out','Mekong Evening','Reeds of Silver','Lam Song Begins'],function(R){
  var s=[],sol=[],f=f52(R),cx=150+f*RR(R,-10,6),wy=RR(R,128,134),n=7;
  // two raft rows of tall pipes bound through a carved windchest
  var ht=[RR(R,10,14)];for(var i=0;i<n;i++){}
  var wc=blob([[cx-16,wy-10],[cx,wy-16],[cx+16,wy-10],[cx+18,wy+8],[cx,wy+14],[cx-18,wy+8]],4);LS(s,sol,[[cx,wy+14],[cx,wy+30]]);LY(s,sol,EP(cx,wy+32,5,3),0);LY(s,sol,wc,1.6,f*40);
  for(var r=0;r<2;r++){for(var k=0;k<n;k++){var dx=(k-(n-1)/2)*5.2+(r?2.6:0),x=cx+dx,top=10+Math.abs(k-(n-1)/2)*RR(R,5,7)+(r?6:0),bot=wy+40+Math.abs(k-3)*6;
    var P=RP(x-2.8,top,x+2.8,bot);LY(s,sol,P,r?1.2:0,90);}}
  var bands=[];[40,80,wy+28].forEach(function(y){bands.push([[cx-22,y],[cx+22,y]]);});bands.forEach(function(p){LS(s,sol,p);});
  // a woven mat and a low table with a lamp
  var bg=[];var fy=RR(R,182,186);bg.push([[4,fy],[296,fy]]);bg.push(zz(4,296,fy,196,4));
  var tx=cx+f*RR(R,84,96);bg.push(RP(tx-34,fy-30,tx+34,fy-26).concat([[tx-34,fy-30]]));bg.push([[tx-28,fy-26],[tx-28,fy]]);bg.push([[tx+28,fy-26],[tx+28,fy]]);bg.push([[tx-6,fy-30],[tx-8,fy-44],[tx+8,fy-44],[tx+6,fy-30]]);bg.push(steam(tx,fy-46,14,0));
  A(bg,hatchEO([[[4,4],[296,4],[296,fy],[4,fy]]],RR(R,4,4.6),90));behind(s,bg,sol);return s;});

S('Angklung on a stand',['Shake, Don\'t Strike','Bamboo Pairs in Tune','One Note Each','Sundanese Rack','Rattle of Octaves'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,176,180);
  // a row of angklung hanging on a rack: each a frame with two or three tuned tubes in a slotted base tube
  var n=RI(R,4,5),x0=40,step=(260-40)/(n-1);LY(s,sol,RP(20,34,280,40),1.4,0);
  for(var i=0;i<n;i++){var x=x0+i*step,sc=1-i*0.1,h=96*sc,w=22*sc,top=44;
    LS(s,sol,[[x,40],[x,top]]);var fr=[[x-w,top],[x+w,top],[x+w,top+h],[x-w,top+h]];LS(s,sol,poly(fr));LS(s,sol,[[x-w,top+h*0.45],[x+w,top+h*0.45]]);
    [-0.45,0.4].forEach(function(o,j){var tw=4*sc,tx=x+o*w,tt=top+h*(j?0.3:0.12);var T=[[tx-tw,tt],[tx+tw,tt],[tx+tw,top+h-6],[tx-tw,top+h-6]];var cut=[[tx-tw,tt+20*sc],[tx+tw,tt+14*sc]];LS(s,sol,cut);shX(s,sol,T,tx,tx+tw,1.2,90);LY(s,sol,T,0);});
    LY(s,sol,RP(x-w-4,top+h-6,x+w+4,top+h+2),1.2,0);}
  [22,278].forEach(function(x){LY(s,sol,RP(x-4,30,x+4,gy),1.4,90);LY(s,sol,RP(x-14,gy-4,x+14,gy),0);});
  room46(s,sol,R,gy);return s;});

S('Clochán beehive hut',['Corbelled Without Mortar','Monk\'s Cell on the Hill','Stone over Stone','Atlantic Wind Outside','A Thousand Winters'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,158,164),cx=150-f*RR(R,6,20),w=RR(R,66,72),h=RR(R,92,100);
  // the dome of overlapping courses, low lintel doorway
  var D=[[cx-w,gy]].concat(quad([cx-w,gy],[cx-w*1.02,gy-h*1.3],[cx,gy-h],14).slice(1)).concat(quad([cx,gy-h],[cx+w*1.02,gy-h*1.3],[cx+w,gy],14).slice(1));
  var dr=[[cx+f*w*0.15,gy],[cx+f*w*0.15,gy-30],[cx+f*w*0.45,gy-30],[cx+f*w*0.45,gy]];LY(s,sol,RP(Math.min(cx+f*w*0.1,cx+f*w*0.5),gy-36,Math.max(cx+f*w*0.1,cx+f*w*0.5),gy-30),0);LY(s,sol,dr,2,90);
  stones52(s,sol,R,D,cx-w,cx+w,gy-h-2,gy,RR(R,7,8));shX(s,sol,D,cx-f*w*0.3,cx-f*w,2.4,f*60);LY(s,sol,D,0);
  // drystone wall and a second ruined hut behind, sea cliff and grass
  var wx=cx+f*RR(R,96,110);var W2=[[wx-40,gy],[wx-40,gy-22],[wx+40,gy-26],[wx+40,gy]];stones52(s,sol,R,W2,wx-40,wx+40,gy-26,gy,6);LY(s,sol,W2,0);
  var bg=[];bg.push(tufts(4,296,gy,6,R));hills(bg,R,gy-30,RR(R,14,22),3);gnd(bg,R,gy);fin(s,R,bg,sol,gy-40);return s;});

S('Talayot stone tower',['Bronze Age Watch','Cyclopean Courses','Minorca Morning','Wild Olive at the Base','Older Than the Road'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,166,172),cx=150-f*RR(R,0,14),bw=RR(R,74,82),tw=RR(R,58,64),h=RR(R,96,104);
  // truncated cone of huge rough blocks, a dark entrance
  var T=[[cx-bw,gy],[cx-tw,gy-h],[cx+tw,gy-h],[cx+bw,gy]];var ex=cx+f*RR(R,10,24);var E=[[ex-8,gy],[ex-8,gy-28],[ex+8,gy-28],[ex+8,gy]];LY(s,sol,E,1.8,90);LY(s,sol,RP(ex-14,gy-34,ex+14,gy-28),0);
  var bl=[],d=1;for(var y=gy-12,row=0;y>gy-h;y-=RR(R,12,15),row++){var hw=bw-(bw-tw)*(gy-y)/h;var r=[[d>0?cx-hw-2:cx+hw+2,y]],xs=[];for(var x=cx-hw+RR(R,10,22);x<cx+hw-8;x+=RR(R,18,28))xs.push(x);if(d<0)xs.reverse();xs.forEach(function(x){r.push([x,y],[x+RR(R,-3,3),y+12],[x,y]);});r.push([d>0?cx+hw+2:cx-hw-2,y]);bl.push(r);d=-d;}
  bl.forEach(function(r){clipIn(s,[r],T,sol.slice());});shX(s,sol,T,cx+f*bw*0.3,cx+f*bw,2.2,f*70);LY(s,sol,T,0);
  // wild olive and rubble, fields and sky
  var ox=cx-f*(bw+34);limb(s,sol,[[ox,gy],[ox+f*4,gy-26],[ox-f*6,gy-40]],4,2,1.6,80);bush(s,sol,R,ox-f*4,gy-30,RR(R,26,30),RR(R,22,26),2);rocks(s,sol,R,cx+f*bw-(f>0?0:60),cx+f*bw+(f>0?60:0),gy+4,10,3);
  var bg=[];bg.push(stoneWallLine52(R,gy-8));outdoorG(s,R,sol,gy,bg);return s;});
function stoneWallLine52(R,y){var p=[[4,y]];for(var x=4;x<296;x+=RR(R,6,10))p.push([x+3,y-RR(R,3,6)],[x+6,y]);p.push([296,y]);return p;}

S('Pailou gateway',['Three Bays, Five Roofs','Memorial Arch','Lion at Each Foot','Painted Brackets','Through to the Temple'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,170,176),cx=150+f*RR(R,-4,4),W=RR(R,112,118),ph=RR(R,72,80);
  // roofs: tall central, lower sides
  var cy=gy-ph-18;roof52(s,sol,cx,cy,34,18,10,4);roof52(s,sol,cx-W*0.62,cy+22,26,14,8,4);roof52(s,sol,cx+W*0.62,cy+22,26,14,8,4);
  // brackets and beams with panels
  var beam=RP(cx-W,cy,cx+W,cy+16);var pn=[];for(var x=cx-W+8;x<cx+W;x+=18)pn.push(RP(x,cy+3,x+12,cy+13));pn.forEach(function(P){LY(s,sol,P,1,0);});LY(s,sol,beam,0);
  LY(s,sol,RP(cx-W*0.38,cy+26,cx+W*0.38,cy+34),1.2,0);
  // four columns on stone bases, lions at the outer feet
  [-W*0.95,-W*0.38,W*0.38,W*0.95].forEach(function(o){var x=cx+o;LY(s,sol,RP(x-8,gy-12,x+8,gy),0);LY(s,sol,RP(x-5,cy+16,x+5,gy-12),1.6,90);});
  [-1,1].forEach(function(k){var lx=cx+k*(W+16);LY(s,sol,EP(lx,gy-36,9,8),0);LS(s,sol,spiral(lx,gy-36,1,6,2,0));LY(s,sol,[[lx-10,gy-28],[lx+10,gy-28],[lx+12,gy-8],[lx-12,gy-8]],1.6,k*40);LY(s,sol,RP(lx-14,gy-8,lx+14,gy),0);});
  // paved approach, trees, temple roof beyond
  var bg=[];var tr=roofLine52(cx,gy-ph+8,90,20);bg.push(tr);furrows(bg,R,gy,10,cx);bg.push([[4,gy],[296,gy]]);
  [30,270].forEach(function(x){A(bg,[poly(scallop(x,gy-70,22,30,8,0.12).slice(0,-1))]);bg.push([[x,gy],[x,gy-44]]);});behind(s,bg,sol);sky(s,R,gy-1,sol);return s;});
function roofLine52(cx,y,w,h){return [[cx-w,y],[cx-w*0.6,y-h],[cx+w*0.6,y-h],[cx+w,y]];}

S('Riad courtyard fountain',['Orange Tree in the Corner','Tiles Around the Basin','Cool Air at Noon','Arches on Four Sides','Water in the Centre'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,160,166),cx=150+f*RR(R,-6,6);
  // the fountain: star-shaped basin with zellige tiles, a bowl on a column, falling water
  var bw=RR(R,62,68);LS(s,sol,steam(cx,gy-56,10,0).map(function(p){return [p[0],p[1]];}));LY(s,sol,EP(cx,gy-56,20,5),0);LY(s,sol,arc(cx,gy-56,20,5,0,PI).concat(quad([cx+20,gy-56],[cx+14,gy-44],[cx,gy-44],6)).concat(quad([cx,gy-44],[cx-14,gy-44],[cx-20,gy-56],6)),1.4,90);
  LY(s,sol,RP(cx-4,gy-44,cx+4,gy-14),1,90);LY(s,sol,EP(cx,gy-14,bw*0.8,bw*0.16),0);
  var bs=[[cx-bw,gy-14],[cx+bw,gy-14],[cx+bw,gy],[cx-bw,gy]];var tl=[];for(var x=cx-bw;x<cx+bw;x+=8)tl.push([x,gy-14],[x+4,gy-7],[x,gy],[x+4,gy-7],[x+8,gy-14]);clipIn(s,[tl],bs,sol.slice());LY(s,sol,bs,0);
  // orange tree in a pot to one side
  var ox=cx-f*RR(R,94,104);var cr=scallop(ox,gy-90,28,24,9,0.12).slice(0,-1);for(var o=0;o<5;o++)LY(s,sol,EP(ox+RR(R,-18,18),gy-90+RR(R,-14,14),3,3),0);LY(s,sol,cr,0);clipIn(s,[hatch(cr,2.4,40)],cr,sol.slice(0,-1));
  LY(s,sol,RP(ox-2,gy-66,ox+2,gy-26),0);pot51(s,sol,ox,gy,[[0,12],[20,16],[26,18]],1.6,f,[22],0.25);
  // arcades around the courtyard: horseshoe arches, tiled dado, upper gallery with balustrade
  var bg=[];for(var i=0;i<4;i++){var ax=46+i*70;bg.push(archP(ax,gy,22,70));A(bg,hatch(archP(ax,gy-18,16,48),2.4,90));bg.push(archP(ax,gy-86,14,36));}
  bg.push([[4,gy-80],[296,gy-80]]);bg.push(zz(4,296,gy-80,gy-72,4));bg.push(zz(4,296,gy-18,gy,6));bg.push([[4,gy-18],[296,gy-18]]);bg.push(floorDiag52(gy));
  bg.push([[4,20],[296,20]]);behind(s,bg,sol);sky(s,R,19,sol);return s;});
function floorDiag52(gy){var p=[],d=1;for(var x=4;x<300;x+=7){if(d>0)p.push([x,gy],[x+20,196]);else p.push([x+20,196],[x,gy]);d=-d;}return p;}

S('Minka farmhouse',['Thatch Steep for Snow','Smoke Through the Gable','Rice Drying by the Door','Farmhouse in the Valley','Beams Black with Soot'],function(R){
  var s=[],sol=[],f=f52(R),gy=RR(R,158,164),cx=150+f*RR(R,-8,8),W=RR(R,96,104),wh=RR(R,36,40),rh=RR(R,64,70);
  // steep thatched hip roof with a smoke gable
  var rt=gy-wh-rh;var roof=[[cx-W-12,gy-wh+4],[cx-W*0.4,rt],[cx+W*0.4,rt],[cx+W+12,gy-wh+4]];
  var gab=[[cx-16,rt],[cx,rt-16],[cx+16,rt]];LY(s,sol,gab,1.4,90);LS(s,sol,steam(cx,rt-18,18,0));
  var th=[];for(var y=rt+6;y<gy-wh;y+=6){var t=(y-rt)/(gy-wh-rt),hw=W*0.4+(W*0.6+12)*t;th.push(wave(cx-hw,cx+hw,y,1.2,5,y));}clipIn(s,[serp(th)],roof,sol.slice());shX(s,sol,roof,cx+f*W*0.4,cx+f*(W+14),2.6,f*70);LY(s,sol,roof,0);
  // walls: timber frame with shoji and an open earth-floor door, rice drying racks
  var Wl=RP(cx-W,gy-wh,cx+W,gy);var fr=[];for(var x=cx-W+20;x<cx+W;x+=20)fr.push([[x,gy-wh],[x,gy]]);var dx=cx+f*W*0.3;LY(s,sol,RP(dx-12,gy-wh+4,dx+12,gy),2,90);
  for(var k=0;k<3;k++){var sx=cx-f*(W*0.7-k*24);LY(s,sol,RP(sx-8,gy-wh+6,sx+8,gy-8),0);LS(s,sol,serp([[[sx-8,gy-wh+14],[sx+8,gy-wh+14]],[[sx-8,gy-wh+22],[sx+8,gy-wh+22]]]));}
  clipIn(s,[serp(fr)],Wl,sol.slice());LY(s,sol,Wl,0);
  var rx=cx+f*(W+40);var rk=[[rx-24,gy],[rx-24,gy-40],[rx+24,gy-40],[rx+24,gy]];LS(s,sol,[[rx-24,gy-30],[rx+24,gy-30]]);var sheaves=[];for(var i=0;i<6;i++)sheaves.push([rx-20+i*8,gy-30],[rx-18+i*8,gy-14],[rx-16+i*8,gy-30]);LS(s,sol,sheaves);LS(s,sol,poly(rk).slice(0,4));
  // terraced fields and hills
  var bg=[];peaks(bg,R,gy-30,RR(R,30,46),3,2.8);gnd(bg,R,gy);fin(s,R,bg,sol,gy-50);return s;});

S('Lock keeper\'s cottage',['Gates Swing at Noon','Paddle and Windlass','Narrow Water','Roses by the Balance Beam','Waiting for the Boat'],function(R){
  var s=[],sol=[],f=f52(R),wy=RR(R,150,156),cx=150-f*RR(R,30,44);
  // lock gates with balance beams in the foreground
  var gx=cx+f*RR(R,96,110);[[-1],[1]].forEach(function(o,i){var x=gx+o[0]*22;var G=RP(x-18,wy-30,x+18,wy+24);clipIn(s,[zz(x-18,x+18,wy-30,wy+24,9)],G,sol.slice());LY(s,sol,G,0);
    LY(s,sol,strip45([x-o[0]*16,wy-34],[x+o[0]*60,wy-40],3,3),1.2,0);LY(s,sol,RP(x-3,wy-48,x+3,wy-30),0);});
  // cottage: brick with a porch, chimney, windows
  var hw=RR(R,58,64),hh=RR(R,52,58),ht=wy-hh;var rf=[[cx-hw-8,ht],[cx,ht-36],[cx+hw+8,ht]];LY(s,sol,RP(cx+f*28-5,ht-34,cx+f*28+5,ht-14),1.4,90);LY(s,sol,rf,2,f*70);
  var dr=RP(cx-8,wy-30,cx+8,wy);LY(s,sol,[[cx-16,wy-30],[cx,wy-42],[cx+16,wy-30]],0);LY(s,sol,dr,0);
  [cx-hw*0.6,cx+hw*0.6].forEach(function(x){win(s,x-10,ht+12,20,16,0);LY(s,sol,RP(x-10,ht+12,x+10,ht+28),0);});
  var Hs=RP(cx-hw,ht,cx+hw,wy);clipIn(s,[brickS(cx-hw,ht,cx+hw,wy,12,6)],Hs,sol.slice());LY(s,sol,Hs,0);
  // canal water, towpath, hedges
  var bg=[];bg.push([[4,wy],[296,wy]]);bg.push(waterS(R,4,296,wy+6,195,RR(R,5.5,6.5),1.1));for(var t=0;t<3;t++){var tx=RR(R,10,290);bg.push(poly(scallop(tx,wy-60,18,24,8,0.12).slice(0,-1)));bg.push([[tx,wy],[tx,wy-36]]);}
  behind(s,bg,sol);sky(s,R,wy-1,sol);return s;});

// ---- batch 52 master: a view from above (type 3): a polder from the air ----
MASTER={name:'Polder seen from the air',titles:['Fields Below Sea Level','Canals Ruled Straight','Patchwork from the Plane','Mills Along the Dyke','Drained by Hand and Wind','Low Country, High Up'],build:function(R){
  var s=[],sol=[],f=f52(R),ang=f*RR(R,0.16,0.26),C=[150,100];
  var FR=[[4,4],[296,4],[296,196],[4,196]];
  // map field coordinates (u across, v down; a little wider than the screen) to the rotated aerial view
  function P(u,v){var x=-40+u*380,y=-40+v*280,dx=x-C[0],dy=y-C[1],c=Math.cos(ang),sn=Math.sin(ang);return [C[0]+dx*c-dy*sn,C[1]+dx*sn+dy*c];}
  function inF(p){return p[0]>-10&&p[0]<310&&p[1]>-10&&p[1]<210;}
  var us=[0],vs=[0];var u=0;while(u<1){u+=RR(R,0.15,0.22);us.push(Math.min(1,u));}var v=0;while(v<1){v+=RR(R,0.18,0.26);vs.push(Math.min(1,v));}
  var cw=0.012,dk=1;vs.forEach(function(vv,j){if(j>0&&j<vs.length-1&&Math.abs(vv-0.5)<Math.abs(vs[dk]-0.5))dk=j;});// the dyke runs along one of the v-lines
  // ---- mills on the dyke, farmsteads and a village, a barge: objects first, so the fields pass behind them ----
  function mill(p,a,r){var cap=EP(p[0],p[1],r*0.55,r*0.55);LY(s,sol,cap,1.2,0);
    for(var k=0;k<4;k++){var aa=a+k*PI/2,e=[p[0]+Math.cos(aa)*r*3,p[1]+Math.sin(aa)*r*3],n=[-Math.sin(aa)*r*0.45,Math.cos(aa)*r*0.45],b0=[p[0]+Math.cos(aa)*r*0.8,p[1]+Math.sin(aa)*r*0.8];
      var Sl=[b0,[b0[0]+n[0]*2,b0[1]+n[1]*2],[e[0]+n[0]*2,e[1]+n[1]*2],e];var z=[];for(var t=0;t<=8;t++){var q=lerp(b0,e,t/8);z.push(t%2?[q[0]+n[0]*2,q[1]+n[1]*2]:q);}clipIn(s,[z],Sl,sol.slice());LY(s,sol,Sl,0);LS(s,sol,[p,e]);}
    var oc=[];for(var j=0;j<8;j++){var b=j*PI/4+0.2;oc.push([p[0]+Math.cos(b)*r,p[1]+Math.sin(b)*r]);}shX(s,sol,oc,p[0],p[0]+f*r,1.4,f*60);LY(s,sol,oc,0);}
  function barn(c,w,h,a){var Q=rot(RP(c[0]-w,c[1]-h,c[0]+w,c[1]+h),c[0],c[1],a);var r0=lerp(Q[0],Q[3],0.5),r1=lerp(Q[1],Q[2],0.5);var half=[Q[0],Q[1],r1,r0],hl=[];for(var t=0.15;t<1;t+=0.2)hl.push([lerp(Q[0],r0,t),lerp(Q[1],r1,t)]);
    clipIn(s,[serp(hl)],half,sol.slice());LS(s,sol,[r0,r1]);LY(s,sol,Q,0);return Q;}
  var dv=vs[dk],mills=RI(R,2,3);for(var m=0;m<mills;m++){var mu=0.2+m*0.6/(mills-1)+RR(R,-0.04,0.04),mp=P(mu,dv);if(inF(mp))mill(mp,RR(R,0,PI/2)+ang,RR(R,11,13));}
  // village of small roofs and a church in one corner block
  var vi=RI(R,0,us.length-3),vj=dk+1<vs.length-1?dk+1:dk-1;var vc=P((us[vi]+us[vi+1])/2,(vs[vj]+vs[vj+1])/2);
  barn([vc[0]+RR(R,-6,6),vc[1]],16,5,ang);var tw=rot(RP(vc[0]+18,vc[1]-4,vc[0]+26,vc[1]+4),vc[0],vc[1],ang);LY(s,sol,tw,1.2,0);
  for(var h=0;h<RI(R,5,7);h++){var hc=[vc[0]+RR(R,-44,44),vc[1]+RR(R,-30,30)];if(Math.hypot(hc[0]-vc[0],hc[1]-vc[1])<22)continue;barn(hc,RR(R,6,9),RR(R,3.4,4.4),ang+(h%2?PI/2:0));}
  // scattered farmsteads: barn plus house, an orchard of round crowns
  for(var fm=0;fm<RI(R,3,4);fm++){var fi=RI(R,0,us.length-2),fj=RI(R,0,vs.length-2);if(fj===vj&&fi===vi)continue;var c=P(us[fi]+(us[fi+1]-us[fi])*0.25,vs[fj]+(vs[fj+1]-vs[fj])*0.3);if(!inF(c))continue;
    barn(c,12,6,ang);barn([c[0]+16*Math.cos(ang+PI/2)+10,c[1]+16*Math.sin(ang+PI/2)],6,4,ang+PI/2);}
  // barge on the main canal
  var bi=RI(R,1,us.length-2),bp=P(us[bi],RR(R,0.3,0.7));var bl=rot(lens([bp[0],bp[1]-20],[bp[0],bp[1]+20],5),bp[0],bp[1],ang);LY(s,sol,rot(RP(bp[0]-3,bp[1]-6,bp[0]+3,bp[1]+6),bp[0],bp[1],ang),1.2,0);LY(s,sol,bl,0);
  LS(s,sol,rot(wave(bp[0]-1,bp[0]+1,bp[1]+22,0,4,0).concat([[bp[0]-3,bp[1]+40],[bp[0],bp[1]+24],[bp[0]+3,bp[1]+40]]),bp[0],bp[1],ang));
  // ---- the dyke: road between two tree hedges, seen from above ----
  var d0=P(0,dv-cw*3.2),d1=P(1,dv-cw*3.2),e0=P(0,dv+cw*3.2),e1=P(1,dv+cw*3.2);var bg=[];
  function hedge(a,b,side){var p=[],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.floor(L/9),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;for(var i=0;i<=n;i++){var q=[a[0]+ux*i*9,a[1]+uy*i*9];p.push(q,[q[0]+ux*4.5-uy*side*5,q[1]+uy*4.5+ux*side*5]);}return p;}
  bg.push(hedge(d0,d1,-1));bg.push(hedge(e0,e1,1));bg.push([P(0,dv-cw),P(1,dv-cw)]);bg.push([P(0,dv+cw),P(1,dv+cw)]);
  // ---- canals: double banks with water ripples, along every grid line except the dyke ----
  us.forEach(function(uu,i){if(i===0||i===us.length-1)return;bg.push([P(uu-cw,0),P(uu-cw,1)]);bg.push([P(uu+cw,0),P(uu+cw,1)]);var w=[];for(var t=0;t<=1.001;t+=0.008){w.push(P(uu+Math.sin(t*TAU*24)*cw*0.35,t));}bg.push(w);});
  vs.forEach(function(vv,j){if(j===0||j===vs.length-1||j===dk)return;bg.push([P(0,vv-cw),P(1,vv-cw)]);bg.push([P(0,vv+cw),P(1,vv+cw)]);});
  // ---- fields: each block gets its own crop pattern as one serpentine stroke ----
  var kinds=['rows','rowsX','zig','bulbs','grass','rows','zig','rowsX','grass'];var glassDone=0;
  for(var i=0;i<us.length-1;i++)for(var j=0;j<vs.length-1;j++){
    var top=j===dk+0?vs[j]+cw*3.4:vs[j]+cw*1.2,bot=j+1===dk?vs[j+1]-cw*3.4:vs[j+1]-cw*1.2,lft=us[i]+cw*1.2,rgt=us[i+1]-cw*1.2;if(j===dk-0&&false)continue;
    var A0=P(lft,top),B0=P(rgt,top),C0=P(rgt,bot),D0=P(lft,bot);var k=pick(R,kinds),L=[],g;if(!glassDone&&R()<0.15){k='glass';glassDone=1;}
    // some blocks split in two by a ditch
    if(k==='rows'||k==='bulbs'){g=k==='bulbs'?RR(R,2.2,2.8):RR(R,3,3.8);var n=Math.max(2,Math.round(Math.hypot(D0[0]-A0[0],D0[1]-A0[1])/g));for(var r=0;r<=n;r++){var t=r/n;if(k==='bulbs'&&Math.floor(r/5)%2)continue;L.push([lerp(A0,D0,t),lerp(B0,C0,t)]);}}
    else if(k==='rowsX'){g=RR(R,3.2,4);var n2=Math.max(2,Math.round(Math.hypot(B0[0]-A0[0],B0[1]-A0[1])/g));for(var r2=0;r2<=n2;r2++){var t2=r2/n2;L.push([lerp(A0,B0,t2),lerp(D0,C0,t2)]);}}
    else if(k==='zig'){g=RR(R,5,6.5);var n3=Math.max(2,Math.round(Math.hypot(D0[0]-A0[0],D0[1]-A0[1])/g));for(var r3=0;r3<=n3;r3++){var t3=r3/n3,a=lerp(A0,D0,t3),b=lerp(B0,C0,t3),row=[],m2=10;for(var q=0;q<=m2;q++){var pq=lerp(a,b,q/m2),off=q%2?g*0.4:0;row.push([pq[0]+off*Math.sin(ang),pq[1]-off*Math.cos(ang)]);}L.push(row);}}
    else if(k==='glass'){g=RR(R,6,7);var n4=Math.max(2,Math.round(Math.hypot(D0[0]-A0[0],D0[1]-A0[1])/g)),n5=Math.max(2,Math.round(Math.hypot(B0[0]-A0[0],B0[1]-A0[1])/g));for(var r4=0;r4<=n4;r4++)L.push([lerp(A0,D0,r4/n4),lerp(B0,C0,r4/n4)]);var L2=[];for(var r5=0;r5<=n5;r5++)L2.push([lerp(A0,B0,r5/n5),lerp(D0,C0,r5/n5)]);bg.push(serp(L2));}
    else {g=RR(R,7,9);var n6=Math.max(1,Math.round(Math.hypot(D0[0]-A0[0],D0[1]-A0[1])/g));for(var r6=0;r6<=n6;r6+=1){var t6=r6/n6;var a6=lerp(A0,D0,t6),b6=lerp(B0,C0,t6);L.push(wave(0,1,0,0,1,0).length?[a6,lerp(a6,b6,0.35),[lerp(a6,b6,0.5)[0]+1,lerp(a6,b6,0.5)[1]+1],b6]:[a6,b6]);}}
    bg.push(serp(L));}
  bg.forEach(function(st){clipIn(s,[st],FR,sol.slice());});
  return s;}};

var NOTES52="Batch 52 (Jan 1). Review of Dec 30-31 plays: strongest were the billabong Super Sketch, gamelan gongs, palafitos, ksar granaries, dzong, chorten with flags, tetsubin, traveller's palm and packhorse bridge. Weak: velvet worm, sea spider and sifaka read poorly, Jacob's ladder and baori stepwell abstract, colobus a dark lump, molinillo and cherry stoner sparse; many still-lifes leave two thirds of the frame to wall rows. Lessons kept: one line, extras touching; LY front to back; clipIn/shX BEFORE the LY of the same shape; never pre-alternate rows that go into serp(); many small closed shapes and clipped serpentines across lots of objects make the planner slow (pastry trays, terraces): fewer, bigger pieces; buildings, instruments and standing birds read best; search history.json by keyword, it is very full. Daily Super Sketch: Polder seen from the air (type 3, view from above, no sky: rotated grid of canals, crop-pattern fields as one serpentine each, a dyke with hedges, windmills seen from above, farmsteads, a barge); previous two were Sail loft (type 1) and Billabong under river gums (type 4).";
return {number:52,startedOn:"2027-01-01",notes:NOTES52,master:MASTER,subjects:SUBJ};
})();
