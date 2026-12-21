// Polar sky over a mountain lake. Draw the terrain only once per size.
// A frame moves the light curtains and samples their reflection on the water.
export function polarLake(canvas, rose) {
  const tau = 2 * Math.PI, { sin, cos, pow } = Math;
  const w = canvas.width, h = canvas.height, shore = Math.floor(h * .693);
  const frame = canvas.getContext('2d', {alpha:false,willReadFrequently:true});
  let seed = 85432;
  const rand = () => (seed = 16807 * seed % 2147483647) / 2147483647;
  const layer = (width=w, height=shore) => {
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    return c.getContext('2d',{willReadFrequently:true});
  };
  const gradient = (c, a, b, colors) => {
    const g = c.createLinearGradient(0, a, 0, b);
    colors.forEach((v,i) => g.addColorStop(i / (colors.length-1), v));
    return g;
  };
  function glow(c,x,y,r,colour) {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,colour); g.addColorStop(1,colour.slice(0,7)+'00');
    c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r);
  }
  const sky=layer(), coast=layer(), delta=layer(w,h-shore), ctx=layer();
  sky.fillStyle=gradient(sky,0,shore,rose
    ? ['#080e30','#221946','#6b346e','#eb8782','#ffc586']
    : ['#030922','#071a3a','#0d3964','#3168a4','#ce9faa']);
  sky.fillRect(0,0,w,shore);
  const scale=Math.min(w,h);
  glow(sky,w*.63,shore,scale*.37,rose?'#ffda9960':'#beafff61');
  for(let i=0;i<w*shore/285;i++){
    const x=rand()*w,y=rand()*shore*.84,r=pow(rand(),7)*1.02+.26;
    sky.globalAlpha=(.4+rand()*.54)*(1-y/shore);
    sky.fillStyle=rand()<.8?'#dceaff':'#ffe5cd';
    sky.beginPath();sky.arc(x,y,r,0,tau);sky.fill();
    if(r>1.17)glow(sky,x,y,r*5,'#85c5ff77');
  }
  sky.globalAlpha=1;
  const mx=w*.808,my=h*.216,mr=scale*.026;
  glow(sky,mx,my,mr*5,'#a2d4ff39');
  glow(sky,mx,my,mr*1.6,'#ffe9cc44');
  const moon=layer(Math.ceil(mr*3), Math.ceil(mr*3));
  moon.fillStyle='#ffefd6';moon.beginPath();moon.arc(mr*1.5,mr*1.5,mr,0,tau);moon.fill();
  moon.globalCompositeOperation='destination-out';moon.beginPath();moon.arc(mr*1.19,mr*1.2,mr,0,tau);moon.fill();
  sky.drawImage(moon.canvas,mx-1.5*mr,my-1.5*mr);

  function ridge(profile, rough) {
    const y = new Float32Array(w+1);
    function edge(a,b) {
      if(b-a<2)return;
      const m=(a+b)>>1;
      y[m]=(y[a]+y[b])*.5 + (rand()-.5)*rough*pow((b-a)/w,.81)*h;
      edge(a,m);edge(m,b);
    }
    const xx=i=>Math.round(profile[i][0]*w);
    profile.forEach((pt,i)=>{y[xx(i)]=pt[1]*h;if(i)edge(xx(i-1),xx(i));});
    return y;
  }
  function mountain(profile,high,low,lit,rough) {
    const ys=ridge(profile,rough);
    const top=Math.min(...ys);
    coast.fillStyle=gradient(coast,top,shore,[high,low]);
    coast.beginPath();coast.moveTo(0,shore);
    for(let x=0;x<w;x++)coast.lineTo(x,ys[x]);
    coast.lineTo(w,shore);coast.closePath();coast.fill();
    if(lit){
      coast.save();coast.clip();
      const depth=shore-top;
      for(let x=1;x<w;x++){
        const slope=(ys[Math.min(x+5,w)]-ys[Math.max(x-5,0)])/10;
        const ice=Math.max(0,1-(ys[x]-top)/(.64*depth));
        const side=x<w*.55?1:-1;
        const len=(.07+.45*ice)*depth*(.38+.35*rand()+.17*sin(x*.13)+.1*sin(x*.35));
        coast.globalAlpha=Math.min(.92,(.06+Math.max(0,side*slope))*(.13+.45*ice));
        coast.fillStyle=lit;
        coast.beginPath();coast.moveTo(x,ys[x]-.8);coast.lineTo(x+2,ys[x+1]-.8);
        for(let i=1;i<=5;i++){
          const drop=len*i/5;
          coast.lineTo(x-side*drop*(.52+.16*sin(.052*x+i*.85)+.13*rand()),ys[x]+drop);
        }
        coast.fill();
      }
      coast.restore();
    }
    return ys;
  }
  mountain([[0,.43],[.17,.54],[.28,.445],[.41,.56],[.49,.505],[.59,.589],[.73,.45],[.8,.52],[1,.398]],
    rose?'#a75477':'#586496',rose?'#ffb582':'#e0adb6','#ffe8d9',.48);
  mountain([[0,.487],[.09,.42],[.153,.467],[.18,.44],[.36,.584],[.45,.54],[.56,.64],[.71,.548],[.825,.42],[.89,.48],[1,.37]],
    rose?'#533166':'#1a3762',rose?'#ac627e':'#758cbe',rose?'#ffd3ac':'#c6daff',.53);
  mountain([[0,.49],[.15,.554],[.3,.62],[.46,.65],[.55,.666],[.7,.636],[.86,.55],[1,.5]],
    rose?'#38234c':'#152950',rose?'#69346a':'#3c5a88',null,.25);
  const slopes=mountain([[0,.53],[.08,.57],[.2,.608],[.38,.68],[.5,.69],[.63,.678],[.8,.638],[.95,.58],[1,.54]],
    '#091834',rose?'#371e42':'#152f53',null,.16);
  function pine(c,x,y,size,ink) {
    c.fillStyle=ink;
    c.fillRect(x-size*.014,y-size,size*.028,size);
    for(let i=0;i<12;i++){
      const span=size*(.018+i*.014)*(.66+rand()*.52),t=y-size+i*size*.062;
      c.beginPath();c.moveTo(x,t);c.lineTo(x-span,t+size*.22);
      c.lineTo(x,t+size*.17);c.lineTo(x+span,t+size*.21);c.fill();
    }
  }
  for(let x=0;x<w;x+=1+rand()*2)pine(coast,x,slopes[Math.floor(x)]+1,2+rand()*h*.018*Math.abs(x/w-.5)*2,'#0d203c');
  for(let i=0;i<108;i++){
    const x=(i<72?.722:.28)*w+(rand()+rand()-1)*.095*w;
    const y=shore-rand()*Math.max(1,shore-slopes[Math.floor(x)])*.47;
    const r=rand()*1.12+.32;
    glow(coast,x,y,6*r,'#ff934848');
    coast.fillStyle=i%3?'#ffc181':'#ffedcb';coast.fillRect(x,y,r*1.4,r);
  }
  // Foreground headlands and pine silhouettes frame the lake.
  for(const side of [0,1]){
    const limit=w*(side?.19:.25);
    for(let x=0;x<limit;x++){
      const u=x/limit,px=side?w-x-1:x,y=h*(.042+.14*pow(1-u,1.3)+.008*sin(12*u+side));
      const size=(1-u)*(.03+.14*rand())*h;
      const ink='#050f24';
      coast.fillStyle=ink;coast.fillRect(px,shore-y*.32,1,y*.32);
      if(rand()<.38)pine(coast,px,shore-y*.15,size,ink);
    }
  }

  // Reusable luminous profiles. They are sampled at different heights per column.
  function curtain(base,mid,tip) {
    const tex=layer(1,400);
    const g=tex.createLinearGradient(0,0,0,400);
    for(const [at,col] of [[0,tip+'00'],[.32,tip+'22'],[.58,mid+'55'],[.75,mid+'97'],[.85,base+'d5'],[.87,base+'98'],[.89,base+'32'],[.96,mid+'08'],[1,mid+'00']]) g.addColorStop(at,col);
    tex.fillStyle=g;tex.fillRect(0,0,1,400);const data=tex.getImageData(0,0,1,400).data;
    const rgb=new Float32Array(data.length);
    for(let i=0;i<rgb.length;i+=4)for(let k=0;k<3;k++)rgb[i+k]=data[i+k]*data[i+3]/255;
    return rgb;
  }
  const emerald=rose?curtain('#ffb183','#ec4469','#eb4ace'):curtain('#48ff81','#04ed75','#0886be');
  const violet=rose?curtain('#fe5e99','#c337a3','#873aff'):curtain('#61acfa','#7843e2','#8a26bf');
  const lake=h-shore;
  delta.fillStyle=gradient(delta,0,lake,['#030f2636','#04142f8c','#021026ec']);
  delta.fillRect(0,0,w,lake);
  for(let i=0;i<w*lake/26;i++){
    const x=rand()*w,y=rand()*lake,s=y/lake;
    delta.fillStyle=rand()<.6?'#010b222e':'#89cdff0f';
    delta.fillRect(x,y,rand()*(2+28*s),.3+rand());
  }
  const skyPixels=sky.getImageData(0,0,w,shore), skyBase=skyPixels.data.slice();
  const data=skyPixels.data;
  return function draw(seconds) {
    const t=seconds*.16;
    data.set(skyBase);
    for(let k=0;k<3;k++){
      const colors=k===1?emerald:violet;
      for(let x=0;x<w;x++){
        const u=x/w, a=u*9+1.6*k+.54*sin(t*.71+k);
        const fold=sin(a+.48*sin(2*a+t)+.13*sin(5*a-t));
        const edge=.326+.056*k+.085*fold+.027*sin(2*a+t*.5)+.058*sin(6*u-1.4+t*.6)+.02*sin(18*u+t*1.3);
        const length=(.37+.14*sin(6*u+2*k+t)+.035*sin(a*8-t*2)+.052*pow(sin(x*19.42+k),2))*h;
        const strands=.77+.09*sin(72*a+5*t)+.1*cos(17*a-2*t)+.04*cos(219*a+t);
        const density=(.57+.36*cos(1.48*a+t)+.07*sin(19*a+t))*(k===1?1.12:.64);
        const light=density*strands, top=edge*h-.86*length;
        const end=Math.min(shore,top+length), step=400/length;
        for(let y=Math.max(0,Math.ceil(top)), i=(y*w+x)*4;y<end;y++,i+=w*4){
          const j=Math.floor((y-top)*step)*4;
          data[i]+=colors[j]*light;
          data[i+1]+=colors[j+1]*light;
          data[i+2]+=colors[j+2]*light;
        }
      }
    }
    ctx.putImageData(skyPixels,0,0);
    ctx.drawImage(coast.canvas,0,0);
    frame.drawImage(ctx.canvas,0,0);
    for(let y=0;y<lake;y++){
      const v=y/lake, swell=sin(y*11.47+t*2)+sin(y*2.7-t*1.5)+.4*sin(y*82.4);
      const sy=Math.min(shore-1,Math.floor(shore-y*1.34+swell*(1+v*5)));
      const dx=swell*(.6+7*v);
      frame.drawImage(ctx.canvas,0,sy,w,1,-17+dx,shore+y,w+34,1);
    }
    frame.drawImage(delta.canvas,0,shore);
  };
}
