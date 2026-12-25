// Sanskar's avatar: eyes that follow the pointer, changing expressions and blinking.
// Drawn over a cut-out mask, so it can sit on any colour.
// It gets ready in the background, a little per frame, so the page never freezes.
export function startAvatar(portrait) {
  let show=null,want=false,job=null;
  const wake=on=>{want=on;show?.(on)};
  // Called once the opening has played; until then the still picture stands in.
  wake.ready=()=>job??=prepare(portrait).then(f=>{show=f;show?.(want)}).catch(()=>{});
  return wake;
}
const nextFrame=()=>new Promise(requestAnimationFrame);
async function prepare(portrait) {
  const image=portrait?.querySelector('img');
  if(!image)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const eyelidImage=new Image();
  eyelidImage.src='/assets/avatar/eyelids.webp';
  const baseImage=new Image();baseImage.src='/assets/avatar/neutral.webp';
  const maskImage=new Image();maskImage.src='/assets/avatar/mask.webp';
  const poseNames=['happy','surprised','thinking','amused','sleepy','wink','angry','eyelids'];
  const poseImages=poseNames.map(name=>{const img=new Image();img.src=`/assets/avatar/${name}.webp`;return img});
  const canvas=document.createElement('canvas');
  canvas.className='character-live';
  canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});
  if(!gl)return;
  const vertex=`attribute vec2 position; varying vec2 uv; void main(){uv=vec2(position.x*.5+.5,.5-position.y*.5);gl_Position=vec4(position,0.,1.);}`;
  const fragment=`precision highp float;
    varying vec2 uv; uniform sampler2D face; uniform sampler2D closedFace; uniform sampler2D cutout; uniform vec2 size;
    uniform vec2 gaze; uniform vec4 expression; uniform vec2 lids; uniform vec2 browTilt;
    uniform sampler2D poseA; uniform sampler2D poseB;
    uniform float poseBlend; uniform float poseWeight; uniform vec2 gazeOpen;
    uniform vec2 browsA; uniform vec2 browsB; uniform vec4 mouthA; uniform vec4 mouthB;
    float region(vec2 p,vec2 c,vec2 r);
    vec2 morphFeatures(vec2 p,vec2 brows,vec4 mouth){
      vec2 targetBrows=mix(vec2(643.),mix(browsA,browsB,poseBlend),poseWeight);
      vec4 targetMouth=mix(vec4(600.,1054.,160.,40.),mix(mouthA,mouthB,poseBlend),poseWeight);
      vec2 q=p;
      q.y+=(brows.x-targetBrows.x)*region(p,vec2(432.,targetBrows.x),vec2(175.,115.))*(1.-smoothstep(662.,686.,p.y));
      q.y+=(brows.y-targetBrows.y)*region(p,vec2(778.,targetBrows.y),vec2(165.,110.))*(1.-smoothstep(662.,686.,p.y));
      vec2 aligned=mouth.xy+(p-targetMouth.xy)*mouth.zw/targetMouth.zw;
      q+= (aligned-p)*region(p,targetMouth.xy,vec2(270.,145.))*smoothstep(970.,1000.,p.y);
      return q;
    }
    vec4 posed(vec2 p){return mix(texture2D(poseA,morphFeatures(p,browsA,mouthA)/size),texture2D(poseB,morphFeatures(p,browsB,mouthB)/size),poseBlend);}
    uniform vec4 shapeA; uniform vec4 shapeB;
    // Align the upper/lower lash seams before blending, including half-closed eyes.
    float eyeY(float y,vec2 target,vec2 source){
      float lo=target.x-target.y,hi=target.x+target.y;
      if(y<lo)return mix(697.,source.x-source.y,clamp((y-697.)/max(1.,lo-697.),0.,1.));
      if(y>hi)return mix(source.x+source.y,855.,clamp((y-hi)/max(1.,855.-hi),0.,1.));
      return mix(source.x-source.y,source.x+source.y,clamp((y-lo)/max(1.,hi-lo),0.,1.));
    }
    float region(vec2 p,vec2 c,vec2 r){float d=length((p-c)/r);return 1.-smoothstep(.35,1.,d);}
    vec4 eye(vec4 original,vec2 p,vec2 center,vec2 radius,float blink){
      float nx=(p.x-center.x)/(radius.x+9.);
      float top=center.y-68.+40.*nx*nx;
      float bottom=center.y+63.-20.*nx*nx;
      float area=1.-smoothstep(.96,1.06,length((p-center)/vec2(radius.x+15.,75.)));
      float nosePad=center.x<600.?smoothstep(517.,530.,p.x):1.-smoothstep(684.,697.,p.x);
      area*=1.-nosePad*smoothstep(787.,800.,p.y);
      // Gaze falls off before the lash seam: only the eye interior moves.
      float openness=center.x<600.?gazeOpen.x:gazeOpen.y;
      vec2 source=p-gaze*region(p,center,vec2(radius.x*.87,radius.y*.82))*openness;
      vec2 a=center.x<600.?shapeA.xy:shapeA.zw;
      vec2 b=center.x<600.?shapeB.xy:shapeB.zw;
      vec2 neutral=vec2(774.,53.);
      vec2 target=mix(neutral,mix(a,b,poseBlend),poseWeight);
      float warp=1.-smoothstep(.78,1.12,abs(nx));
      vec2 pa=source,pb=source,pn=source;
      pa.y=mix(source.y,eyeY(source.y,target,a),warp);
      pb.y=mix(source.y,eyeY(source.y,target,b),warp);
      pn.y=mix(source.y,eyeY(source.y,target,neutral),warp);
      vec4 expressionEye=mix(texture2D(poseA,pa/size),texture2D(poseB,pb/size),poseBlend);
      // Closing lids occlude a round iris; they must never squash the eyeball.
      float aperture=smoothstep(target.x-target.y-2.+14.*nx*nx,target.x-target.y+2.+14.*nx*nx,p.y)*(1.-smoothstep(target.x+target.y-2.-8.*nx*nx,target.x+target.y+2.-8.*nx*nx,p.y));
      vec4 openEye=mix(texture2D(poseA,source/size),texture2D(poseB,source/size),poseBlend);
      if(a.y<8.)openEye=texture2D(poseB,source/size);
      if(b.y<8.)openEye=texture2D(poseA,source/size);
      expressionEye=mix(expressionEye,openEye,aperture*smoothstep(3.,10.,target.y));
      vec4 eyeColor=mix(texture2D(face,mix(pn,source,aperture)/size),expressionEye,poseWeight);
      vec4 result=mix(original,eyeColor,area);
      // No second eyelid may cover expression pixels, even during a transition.
      if(poseWeight>.02)return result;
      float closedY=center.y+30.-10.*nx*nx;
      float upper=mix(top,closedY,blink);
      float lower=mix(bottom,closedY,blink);
      float lid=max(1.-smoothstep(upper-3.,upper+3.,p.y),smoothstep(lower-3.,lower+3.,p.y))*area*smoothstep(0.,.12,blink);
      lid=mix(lid,area,smoothstep(.85,1.,blink));
      // Real shaded eyelid texture, including the curved lash line and folds.
      // Remap it with the moving lid instead of painting a flat skin-colored cover.
      vec2 lidSource=p;
      if(p.y>top && p.y<bottom){
        if(p.y<=upper)lidSource.y=mix(top,closedY,clamp((p.y-top)/max(1.,upper-top),0.,1.));
        else if(p.y>=lower)lidSource.y=mix(closedY,bottom,clamp((p.y-lower)/max(1.,bottom-lower),0.,1.));
      }
      return mix(result,texture2D(closedFace,lidSource/size),lid);
    }
    void main(){
      vec2 p=uv*size; vec2 source=p;
      // Independent brows and mouth corners make each expression readable at hero size.
      // Wider falloff keeps the original texture smooth and leaves the face outline fixed.
      float browShift=(expression.x+browTilt.x*(p.x-436.)/130.)*region(p,vec2(436.,643.),vec2(147.,64.));
      browShift+=(expression.y+browTilt.y*(p.x-763.)/130.)*region(p,vec2(763.,643.),vec2(145.,64.));
      // Keep both the sampling region and its falloff above the glasses frame.
      source.y+=min(browShift,max(0.,682.-p.y))*(1.-smoothstep(660.,684.,p.y));
      source.y+=expression.z*region(p,vec2(444.,1039.),vec2(105.,82.));
      source.y+=expression.w*region(p,vec2(748.,1039.),vec2(105.,82.));
      vec4 color=texture2D(face,morphFeatures(source,vec2(643.),vec4(600.,1054.,160.,40.))/size);
      // Registered expression patches leave the silhouette, hair, glasses and background untouched.
      float brows=max(1.-smoothstep(.88,1.,length((p-vec2(432.,610.))/vec2(177.,125.))),1.-smoothstep(.88,1.,length((p-vec2(778.,625.))/vec2(168.,110.))));
      brows*=1.-smoothstep(677.,687.,p.y);
      brows*=smoothstep(555.,595.,p.y)+ (1.-smoothstep(555.,595.,p.y))*(1.-smoothstep(550.,620.,p.x));
      float mouth=1.-smoothstep(.88,1.,length((p-vec2(600.,1058.))/vec2(275.,150.)));
      float cheeks=max(region(p,vec2(340.,961.),vec2(65.,81.)),region(p,vec2(855.,961.),vec2(65.,81.)))*.65;
      color=mix(texture2D(face,p/size),color,max(brows,max(mouth,cheeks)));
      color=mix(color,posed(p),max(brows,max(mouth,cheeks))*poseWeight);
      color=eye(color,p,vec2(429.,774.),vec2(91.,53.),lids.x);
      color=eye(color,p,vec2(778.,774.),vec2(94.,53.),lids.y);
      // The picture was made on black, so its edges are already multiplied by the mask.
      float solid=texture2D(cutout,uv).r;
      gl_FragColor=vec4(min(color.rgb,vec3(solid)),solid);
    }`;
  function compile(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);return shader}
  let program;
  try{
    program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
    const parallel=gl.getExtension('KHR_parallel_shader_compile');
    if(parallel)while(!gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR))await nextFrame();
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  }catch{return}
  gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(program,'face'),0);
  const eyelidTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,eyelidTexture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(program,'closedFace'),1);
  const maskTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,maskTexture);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(gl.getUniformLocation(program,'cutout'),4);
  gl.uniform1i(gl.getUniformLocation(program,'poseA'),2);
  gl.uniform1i(gl.getUniformLocation(program,'poseB'),3);
  const poseTextures=[];
  const uniforms=Object.fromEntries(['size','gaze','expression','lids','browTilt','poseBlend','poseWeight','gazeOpen','shapeA','shapeB','browsA','browsB','mouthA','mouthB'].map(key=>[key,gl.getUniformLocation(program,key)]));
  const browShapes=[[643,643],[570,590],[628,665],[643,625],[643,643],[643,660],[661,661],[643,643]];
  const mouthShapes=[[600,1055,178,52],[600,1080,112,48],[600,1054,145,32],[600,1042,168,40],[600,1054,155,32],[600,1054,165,36],[600,1054,140,32],[600,1054,160,40]];
  const eyeShapes=[[762,43,762,43],[770,60,770,60],[774,53,774,53],[774,53,774,53],[799,28,799,28],[774,53,776,2],[766,42,766,42],[802,2,802,2]];
  let fromWeight=0,toWeight=0;
  let previousPose=0,currentPose=0,poseWeight=0,openEyes=[1,1];
  let drawn=0,ready=false,visible=false,frame=0,last=0,elapsed=0,nextBlink=2.4,blinkStart=-10,nextMood=.7,mood=-1,moodStart=0;
  let pointer=null,gazeX=0,gazeY=0;
  const neutral={name:'neutral',face:[0,0,0,0],lids:[0,0],tilt:[0,0]};
  const moods=[
    {name:'happy',pose:0,face:[0,0,0,0],lids:[0,0],tilt:[0,0]},
    {name:'amused',pose:3,face:[0,0,0,0],lids:[0,0],tilt:[0,0]},
    {name:'thinking',pose:2,face:[0,0,0,0],lids:[0,0],tilt:[0,0]},
    {name:'focused',face:[-15,-15,-17,-17],lids:[0,0],tilt:[-13,13]},
    {name:'sleepy',pose:4,face:[0,0,0,0],lids:[0,0],tilt:[0,0],open:[.15,.15]},
    {name:'wink',pose:5,face:[0,0,0,0],lids:[0,0],tilt:[0,0],open:[1,0]},
    {name:'delighted',face:[19,19,32,32],lids:[0,0],tilt:[-5,5]},
    {name:'skeptical',face:[-10,29,-10,12],lids:[0,0],tilt:[-9,6]},
    {name:'concerned',face:[12,12,-21,-21],lids:[0,0],tilt:[15,-15]},
    {name:'content',pose:7,face:[0,0,0,0],lids:[0,0],tilt:[0,0],open:[0,0]},
    {name:'surprised',pose:1,face:[0,0,0,0],lids:[0,0],tilt:[0,0]},
    {name:'angry',pose:6,face:[0,0,0,0],lids:[0,0],tilt:[0,0],open:[.35,.35]}
  ];
  const face=[0,0,0,0],lid=[0,0],tilt=[0,0];
  let moodBag=[0,11,10,2,1,4,5,6,7,8,3,9];
  function chooseMood(){
    if(!moodBag.length){
      moodBag=moods.map((_,index)=>index);
      for(let i=moodBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[moodBag[i],moodBag[j]]=[moodBag[j],moodBag[i]]}
      if(moodBag[0]===mood)[moodBag[0],moodBag[1]]=[moodBag[1],moodBag[0]];
    }
    const oldPose=moods[mood]?.pose;
    mood=moodBag.shift();moodStart=elapsed;nextMood=elapsed+1.5;
    fromWeight=poseWeight;toWeight=moods[mood].pose!==undefined?1:0;
    blinkStart=-10;
    previousPose=currentPose;
    if(moods[mood].pose!==undefined){currentPose=moods[mood].pose;if(oldPose===undefined)previousPose=currentPose}
    portrait.dataset.expression=moods[mood].name;
  }
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function resize(){
    const rect={width:portrait.offsetWidth,height:portrait.offsetHeight};
    if(!rect.width)return;
    const scale=Math.min(rect.width/1195,rect.height/1316)*clamp(devicePixelRatio||1,1,2);
    canvas.width=Math.max(1,Math.round(1195*Math.min(1,scale)));canvas.height=Math.max(1,Math.round(1316*Math.min(1,scale)));
    gl.viewport(0,0,canvas.width,canvas.height);
  }
  function draw(time){
    frame=0;
    if(!ready||!visible||document.hidden||motion.matches)return;
    const passed=last?(time-last)/1000:0;
    const dt=Math.min(passed,.05);last=time;elapsed+=passed;
    if(elapsed>nextMood)chooseMood();
    const rect=portrait.getBoundingClientRect();
    const tx=pointer?clamp((pointer.x-(rect.left+rect.width*.5))/(innerWidth*.42),-1,1)*12:0;
    const ty=pointer?clamp((pointer.y-(rect.top+rect.height*.59))/(innerHeight*.4),-1,1)*7:0;
    const eyeEase=1-Math.exp(-dt*12),moodEase=1-Math.exp(-dt*6);
    gazeX+=(tx-gazeX)*eyeEase;gazeY+=(ty-gazeY)*eyeEase;
    const target=moods[mood]||neutral;
    // Defer spontaneous blinks until the eyes have settled and there is time
    // to reopen before the next expression. Sleepy/wink/closed poses own their lids.
    const canBlink=target.pose===undefined&&Math.max(...target.lids)<.5&&
      poseWeight<.02&&elapsed-moodStart>.55&&nextMood-elapsed>.32;
    if(elapsed>nextBlink&&canBlink){blinkStart=elapsed;nextBlink=elapsed+2.6+Math.random()*3.4}
    face.forEach((value,index)=>{face[index]+=(target.face[index]-value)*moodEase});
    lid.forEach((value,index)=>{lid[index]+=(target.lids[index]-value)*moodEase;tilt[index]+=(target.tilt[index]-tilt[index])*moodEase});
    const blinkTime=elapsed-blinkStart;
    const closed=blinkTime>=0&&blinkTime<.19?Math.sin(Math.PI*blinkTime/.19):0;
    const age=elapsed-moodStart;
    const transition=clamp(age/.48,0,1);
    const eased=transition*transition*transition*(transition*(transition*6-15)+10);
    poseWeight=fromWeight+(toWeight-fromWeight)*eased;
    openEyes=openEyes.map((value,index)=>value+((target.open?.[index]??1)-value)*moodEase);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,eyelidTexture);
    gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,poseTextures[previousPose]);
    gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,poseTextures[currentPose]);
    gl.uniform1f(uniforms.poseBlend,eased);
    gl.uniform4fv(uniforms.shapeA,eyeShapes[previousPose]);gl.uniform4fv(uniforms.shapeB,eyeShapes[currentPose]);
    gl.uniform2fv(uniforms.browsA,browShapes[previousPose]);gl.uniform2fv(uniforms.browsB,browShapes[currentPose]);
    gl.uniform4fv(uniforms.mouthA,mouthShapes[previousPose]);gl.uniform4fv(uniforms.mouthB,mouthShapes[currentPose]);
    gl.uniform1f(uniforms.poseWeight,poseWeight);gl.uniform2fv(uniforms.gazeOpen,openEyes);
    gl.uniform2f(uniforms.size,1195,1316);gl.uniform2f(uniforms.gaze,gazeX,gazeY);
    gl.uniform4fv(uniforms.expression,face);gl.uniform2fv(uniforms.browTilt,tilt);
    gl.uniform2f(uniforms.lids,Math.max(closed,lid[0]),Math.max(closed,lid[1]));
    gl.drawArrays(gl.TRIANGLES,0,6);
    // Swap the still picture for the live one only once it has really been drawn.
    if(++drawn===3)portrait.classList.add('character-animated');
    frame=requestAnimationFrame(draw);
  }
  function sync(){cancelAnimationFrame(frame);frame=0;last=0;if(!ready||motion.matches){portrait.classList.remove('character-animated');drawn=0}if(ready&&visible&&!document.hidden&&!motion.matches)frame=requestAnimationFrame(draw)}
  let starting=false;
  async function start(){
    if(ready||starting||[baseImage,maskImage,eyelidImage,...poseImages].some(img=>!img.complete||!img.naturalWidth))return;
    starting=true;
    try{
      // Upload a bounded, decoded copy: large image sets must not exhaust GPU texture memory.
      const staging=document.createElement('canvas');staging.width=768;staging.height=846;
      const stagingContext=staging.getContext('2d');
      if(!stagingContext)return;
      const upload=img=>{stagingContext.clearRect(0,0,768,846);stagingContext.drawImage(img,0,0,768,846);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,staging)};
      // Unpacked away from the page's own thread where the browser can, so scrolling stays smooth.
      const unpack=async img=>{try{return await createImageBitmap(await(await fetch(img.src)).blob(),{colorSpaceConversion:'none'})}catch{await img.decode();return null}};
      const fill=async(unit,tex,img)=>{const map=await unpack(img);await nextFrame();gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,tex);if(map){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map);map.close()}else upload(img)};
      await fill(gl.TEXTURE0,texture,baseImage);await fill(gl.TEXTURE4,maskTexture,maskImage);await fill(gl.TEXTURE1,eyelidTexture,eyelidImage);
      poseTextures.length=0;
      for(const img of poseImages){
        const tex=gl.createTexture();await fill(gl.TEXTURE2,tex,img);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        if(gl.getError()!==gl.NO_ERROR)throw new Error('Expression texture unavailable');poseTextures.push(tex);
      }
    }catch{return}
    portrait.append(canvas);ready=true;resize();sync();
  }
  addEventListener('pointermove',event=>{if(event.pointerType!=='touch')pointer={x:event.clientX,y:event.clientY}},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{pointer=null},{passive:true});
  addEventListener('blur',()=>{pointer=null});
  document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);
  new ResizeObserver(resize).observe(portrait);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();ready=false;sync()});
  [baseImage,maskImage].forEach(img=>{if(img.complete)start();else img.addEventListener('load',start,{once:true})});
  if(eyelidImage.complete)start();else eyelidImage.addEventListener('load',start,{once:true});
  poseImages.forEach(img=>{if(img.complete)start();else img.addEventListener('load',start,{once:true})});
  return on=>{if(on===visible)return;visible=on;sync()};
}
