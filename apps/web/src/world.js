// Low-poly scene. All geometry is original. Ported from design/mockups/world.js.
import * as THREE from "three";
export function buildWorld(cv,MOOD,calm){
  const T=THREE,C=c=>new T.Color(c),R=(a,b)=>a+Math.random()*(b-a);
  const gl=new T.WebGLRenderer({canvas:cv,antialias:true});gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFSoftShadowMap;gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;
  const S=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,400);S.fog=new T.Fog('#333',30,120);
  const mat=(c,o)=>new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.85,...o});
  const mesh=(g,m,x=0,y=0,z=0,par=S)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;par.add(o);return o};
  const hash=(x,y,z)=>{const s=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453;return s-Math.floor(s)-.5};
  const rough=(g,a)=>{const q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),r=n=>+n.toFixed(2);q.setXYZ(i,x+a*hash(r(x),r(y),r(z)),y+a*hash(r(y),r(z),r(x)),z+a*hash(r(z),r(x),r(y)))}g.computeVertexNormals();return g};
  const gy=(x,z)=>.09*Math.sqrt(Math.max(0,100-x*x-z*z));

  // sky, sun or moon, stars
  const sky=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:C('#000')},b:{value:C('#000')}},vertexShader:'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 a,b;varying vec3 v;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.28,.42,v.y)),1.);\n#include <colorspace_fragment>\n}'});
  S.add(new T.Mesh(new T.SphereGeometry(200,24,16),sky));
  const orbM=new T.MeshBasicMaterial({fog:false,toneMapped:false}),orb=new T.Mesh(new T.CircleGeometry(8,40),orbM);S.add(orb);
  const haloM=new T.MeshBasicMaterial({fog:false,transparent:true,opacity:.13,depthWrite:false}),halo=new T.Mesh(new T.CircleGeometry(11,40),haloM);S.add(halo);
  const pts=(n,f,o)=>{const g=new T.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(f(i),i*3);g.setAttribute('position',new T.BufferAttribute(a,3));const q=new T.Points(g,new T.PointsMaterial({transparent:true,depthWrite:false,...o}));q.frustumCulled=false;S.add(q);return q};
  const stars=pts(700,()=>{const u=R(0,6.283),y=R(-.25,1),r=Math.sqrt(1-Math.min(1,y*y));return[u&&Math.cos(u)*r*170,y*170,Math.sin(u)*r*170]},{size:1.1,color:'#fff',fog:false});

  // light
  const hemi=new T.HemisphereLight('#fff','#39406b',1),dir=new T.DirectionalLight('#fff',2);dir.position.set(-9,15,9);dir.castShadow=true;dir.shadow.mapSize.set(2048,2048);Object.assign(dir.shadow.camera,{left:-13,right:13,top:13,bottom:-13});dir.shadow.bias=-.0006;dir.shadow.normalBias=.04;
  const rim=new T.DirectionalLight('#fff',1.6);rim.position.set(8,7,-14);const fire=new T.PointLight('#ff8a35',30,16,1.7);S.add(hemi,dir,rim,fire);

  // islands
  const isle=(r,x,y,z,det)=>{const g=rough(new T.IcosahedronGeometry(r,det),r*.05),q=g.attributes.position,c=[];for(let i=0;i<q.count;i++){const v=q.getY(i);q.setY(i,v>0?v*.09:v*(.75+.35*Math.abs(hash(+q.getX(i).toFixed(1),1,+q.getZ(i).toFixed(1)))))}
    for(let i=0;i<q.count;i+=3){const yy=(q.getY(i)+q.getY(i+1)+q.getY(i+2))/3,t=C(yy>-.1*r*.1?'#5f9a45':yy>-r*.2?'#8a6138':'#5d5668').offsetHSL(0,0,hash(i,yy,2)*.05);for(let j=0;j<3;j++)c.push(t.r,t.g,t.b)}
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();return mesh(g,mat('#fff',{vertexColors:true}),x,y,z)};
  isle(10,0,0,0,5);
  const pine=(x,y,z,s,par=S)=>{const g=new T.Group();g.position.set(x,y,z);g.scale.setScalar(s);par.add(g);mesh(new T.CylinderGeometry(.12,.18,.8,6),mat('#5b3b22'),0,.4,0,g);[0,1,2].forEach(i=>mesh(new T.ConeGeometry(.95-i*.24,1.15,7),mat(['#28583c','#30694a','#3a7c56'][i]),0,1.1+i*.62,0,g).rotation.y=i);return g};
  [[6.600,-4.300,1.35],[7.900,-1,1],[4.600,-7,1.500],[-8.500,.4,1],[-7.800,2.900,.8],[8.600,1.100,.8]].forEach(([x,z,s])=>pine(x,gy(x,z)-.05,z,s));
  // castle
  const wall=mat('#a49c8d'),wall2=mat('#8a8276'),roof=mat('#8f2f2f'),dark=mat('#1d1712'),cs=new T.Group();cs.position.set(-4.300,gy(-4.3,-4.600)-.15,-4.600);cs.rotation.y=.42;S.add(cs);
  const merl=(w,x,y,z,ry)=>{const n=Math.round(w/.55),g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;cs.add(g);for(let i=0;i<n;i++)mesh(new T.BoxGeometry(.3,.34,.34),wall,(i-(n-1)/2)*w/n,.17,0,g)};
  mesh(new T.BoxGeometry(5.200,2.700,.5),wall,0,1.350,1.700,cs);mesh(new T.BoxGeometry(5.200,2.700,.5),wall2,0,1.350,-1.700,cs);[-2.600,2.600].forEach(x=>mesh(new T.BoxGeometry(.5,2.700,3.400),wall2,x,1.350,0,cs));
  merl(4.400,0,2.700,1.700,0);merl(3,-2.600,2.700,0,1.571);merl(3,2.600,2.700,0,1.571);
  mesh(new T.BoxGeometry(2.500,4.600,2.200),wall,0,2.300,-.3,cs);merl(2.500,0,4.600,.7,0);merl(2.500,0,4.600,-1.300,0);merl(2,-1.150,4.600,-.3,1.571);merl(2,1.150,4.600,-.3,1.571);
  [[-2.600,1.700],[2.600,1.700],[-2.600,-1.700],[2.600,-1.700]].forEach(([x,z])=>{mesh(new T.CylinderGeometry(.72,.8,4,8),wall,x,2,z,cs);mesh(new T.CylinderGeometry(.86,.86,.3,8),wall2,x,4.050,z,cs);mesh(new T.ConeGeometry(.98,1.500,8),roof,x,4.950,z,cs)});
  mesh(new T.BoxGeometry(1.250,1.700,.12),dark,0,.85,1.950,cs);const ar=mesh(new T.CylinderGeometry(.625,.625,.12,12),dark,0,1.700,1.950,cs);ar.rotation.x=Math.PI/2;for(let i=-2;i<3;i++)mesh(new T.BoxGeometry(.05,2.200,.05),wall2,i*.24,1.100,2.030,cs);
  const lit=new T.MeshBasicMaterial({color:'#ffc766',toneMapped:false});[[-.6,3.600,.82],[.6,3.600,.82],[-2.600,3,2.490],[2.600,3,2.490]].forEach(([x,y,z])=>mesh(new T.BoxGeometry(.22,.5,.06),lit,x,y,z,cs));
  mesh(new T.CylinderGeometry(.04,.04,2,5),dark,0,5.600,-.3,cs);const flag=mesh(new T.BoxGeometry(1.100,.6,.04),mat('#d8b132'),.57,6.250,-.3,cs);
  const path=mat('#a98d62');for(let i=0;i<7;i++){const t=i/6,x=-3.300+t*2.700+Math.sin(t*4)*.5,z=-2.300+t*4.500,o=mesh(new T.CylinderGeometry(.62,.66,.1,7),path,x,gy(x,z)-.01,z);o.castShadow=false;o.rotation.y=i}
  const far=[];
  const tuft=new T.InstancedMesh(new T.ConeGeometry(.05,.36,3),mat('#7fbd55'),520),d=new T.Object3D();
  for(let i=0;i<520;i++){const a=R(0,6.283),r=Math.sqrt(R(.04,1))*9;d.position.set(Math.cos(a)*r,gy(Math.cos(a)*r,Math.sin(a)*r)+.1,Math.sin(a)*r);d.rotation.set(R(-.3,.3),R(0,3),R(-.3,.3));d.scale.setScalar((Math.abs(d.position.x-4.400)<2.700&&Math.abs(d.position.z-4)<2)||(d.position.x<-.5&&d.position.z<-1.800&&d.position.x>-8)?0:R(.6,1.5));d.updateMatrix();tuft.setMatrixAt(i,d.matrix)}tuft.receiveShadow=true;S.add(tuft);

  // centrepiece: a great tree, or a crystal outcrop
  const tree=new T.Group(),rock=new T.Group();tree.position.set(1.8,gy(1.8,-1.500)-.1,-1.500);rock.position.copy(tree.position);S.add(tree,rock);
  const bark=mat('#5e3d25'),leaf=mat('#2f6b45',{emissive:'#000'}),leaf2=mat('#2f6b45',{emissive:'#000'});
  mesh(rough(new T.CylinderGeometry(.55,1.05,4.200,8,3).toNonIndexed(),.18),bark,0,2,0,tree);
  for(let i=0;i<5;i++){const a=i*1.257,o=mesh(new T.ConeGeometry(.36,1.9,5),bark,Math.cos(a)*1,.25,Math.sin(a)*1,tree);o.rotation.set(Math.sin(a)*1.15,0,-Math.cos(a)*1.15)}
  [[0,6.300,0,2.300],[-1.900,5,.500,1.7],[1.900,5.100,.3,1.750],[.2,4.900,1.7,1.5],[.3,5.200,-1.8,1.7],[-1,7.500,-.3,1.300],[1.100,7.500,.2,1.400]].forEach(([x,y,z,r],i)=>mesh(rough(new T.IcosahedronGeometry(r,1),.42),i%2?leaf:leaf2,x,y,z,tree));
  const gem=mat('#fff',{roughness:.2,metalness:.1,emissive:'#fff',emissiveIntensity:.5}),stone=mat('#5a5768');
  [[0,.4,0,2.100],[-1.700,.2,.8,1.200],[1.700,.2,.5,1.350]].forEach(([x,y,z,r])=>mesh(rough(new T.IcosahedronGeometry(r,1),.5),stone,x,y,z,rock));
  [[0,3.500,0,.85,5.600,0,.05],[-1.200,2.500,.4,.6,3.900,.1,.42],[1.300,2.700,.2,.64,4.200,0,-.38],[.5,2,1.300,.45,2.900,.42,-.12],[-.6,2,1.400,.4,2.500,.5,.2],[.3,2.500,-1.300,.6,3.600,-.4,0],[2.100,1.500,.9,.32,1.900,.3,-.7]].forEach(([x,y,z,r,h,rx,rz])=>{const g=new T.CylinderGeometry(r*.75,r,h*.72,6),o=mesh(g,gem,x,y,z,rock);o.rotation.set(rx,0,rz);mesh(new T.ConeGeometry(r*.75,h*.28,6),gem,0,h*.5,0,o)});
  const glow=new T.PointLight('#fff',0,15,1.6);glow.position.set(1.8,3.500,1.500);S.add(glow);

  // campfire
  const fp=[1.200,gy(1.2,4.200),4.200];fire.position.set(fp[0],fp[1]+1,fp[2]);const fg=new T.Group();fg.position.set(...fp);S.add(fg);
  for(let i=0;i<9;i++){const a=i*.698;mesh(rough(new T.IcosahedronGeometry(.2,0),.08),stone,Math.cos(a)*.72,.06,Math.sin(a)*.72,fg)}
  for(let i=0;i<3;i++){const o=mesh(new T.CylinderGeometry(.1,.1,1.100,6),bark,0,.16,0,fg);o.rotation.set(1.450,0,i*1.047,'ZXY');o.rotation.set(Math.PI/2,0,i*1.047)}
  const fl=[['#ff5a1f',.42,1.250],['#ff9d2e',.3,.95],['#ffe27a',.17,.6]].map(([c,r,h])=>{const o=new T.Mesh(new T.ConeGeometry(r,h,6),new T.MeshBasicMaterial({color:c,toneMapped:false}));o.geometry.translate(0,h/2,0);o.position.y=.12;fg.add(o);return o});

  // fletcher sitting on a log
  const man=new T.Group();man.position.set(-1.300,gy(-1.3,3.700),3.700);man.rotation.y=.62;man.scale.setScalar(1.15);S.add(man);
  const lg=mesh(new T.CylinderGeometry(.36,.4,2.300,8),bark,0,.32,-.1,man);lg.rotation.z=Math.PI/2;
  const cloth=mat('#2f7d4f'),cloth2=mat('#245f3d'),skin=mat('#d9a27a'),trou=mat('#5a4a3a'),boot=mat('#33261c');
  mesh(rough(new T.BoxGeometry(.8,1,.48).toNonIndexed(),.06),cloth,0,1.200,-.05,man);mesh(new T.BoxGeometry(.84,.12,.52),boot,0,.8,-.05,man);
  [-.22,.22].forEach(x=>{mesh(new T.BoxGeometry(.27,.27,.8),trou,x,.72,.3,man);mesh(new T.BoxGeometry(.24,.6,.25),trou,x,.36,.62,man);mesh(new T.BoxGeometry(.27,.18,.42),boot,x,.09,.7,man)});
  const head=new T.Group();head.position.set(0,1.95,0);man.add(head);mesh(new T.BoxGeometry(.44,.48,.42),skin,0,0,.02,head);mesh(new T.CylinderGeometry(.56,.6,.07,8),cloth2,0,.27,0,head);const hood=mesh(new T.ConeGeometry(.33,.95,7),cloth2,0,.74,-.05,head);hood.rotation.x=-.16;mesh(new T.BoxGeometry(.4,.3,.12),mat("#d9d3c4"),0,-.24,.2,head);[-.1,.1].forEach(x=>mesh(new T.BoxGeometry(.06,.07,.03),boot,x,.03,.24,head));
  const arm=x=>{const g=new T.Group();g.position.set(x,1.600,0);man.add(g);mesh(new T.BoxGeometry(.22,.62,.24),cloth,0,-.25,0,g);const f=new T.Group();f.position.y=-.52;f.rotation.x=-1.1;g.add(f);mesh(new T.BoxGeometry(.18,.5,.19),skin,0,-.2,0,f);g.rotation.x=-.5;return g},aL=arm(-.5),aR=arm(.5);
  const hold=new T.Group();hold.position.set(0,1.150,.78);man.add(hold);

  // finished goods: 28 slots, like an inventory
  const make=m=>{const [t,c]=m.look,g=new T.Group(),w=mat('#a97a45'),a=mat(c,['dart','bar','coins','neck'].includes(t)?{metalness:.35,roughness:.35}:{});
    if(t==='bow'){mesh(new T.TorusGeometry(.62,.07,5,12,2.300),a,0,0,0,g).rotation.z=-1.150;if(!m.name.endsWith('(u)'))mesh(new T.CylinderGeometry(.015,.015,1.130,3),mat('#fff'),.26,0,0,g)}
    else if(t==='dart'||t==='arrow'){const L=t==='dart'?.55:.95;mesh(new T.CylinderGeometry(.04,.04,L,5),w,0,0,0,g);if(t==='dart')mesh(new T.ConeGeometry(.13,.36,4),a,0,L/2+.14,0,g);[0,1.571].forEach(r=>mesh(new T.BoxGeometry(.24,.22,.02),mat('#fff'),0,-L/2+.08,0,g).rotation.y=r)}
    else if(t==='plank')mesh(new T.BoxGeometry(.3,1,.09),a,0,0,0,g);else if(t==='bar')mesh(new T.CylinderGeometry(.2,.28,.8,4),a,0,0,.05,g);
    else if(t==='leather')mesh(rough(new T.CylinderGeometry(.42,.46,.07,7).toNonIndexed(),.1),a,0,0,0,g).rotation.x=1.571;
    else if(t==='clay')mesh(rough(new T.IcosahedronGeometry(.34,0),.14),a,0,0,.1,g);
    else if(t==='neck'){mesh(new T.TorusGeometry(.3,.045,5,12),mat('#e8c14a',{metalness:.4,roughness:.3}),0,0,0,g);mesh(new T.OctahedronGeometry(.16),a,0,-.34,.04,g)}
    else [[0,0,0],[.22,.1,0],[-.12,.2,.05],[.05,-.2,.06]].forEach(([x,y,z])=>mesh(new T.CylinderGeometry(.2,.2,.07,9),a,x,y,z+.04,g).rotation.x=1.571);return g};
  const rug=mesh(new T.BoxGeometry(4.200,.06,2.400),mat('#9c2f3b'),4.400,gy(4.4,4)+.1,4);rug.rotation.set(.03,-.28,-.05);mesh(new T.BoxGeometry(3.800,.07,2.050),mat('#c4514f'),0,.005,0,rug);
  let goods=[],n=0,puff=0;
  const slots=m=>{goods.forEach(g=>rug.remove(g));goods=[];for(let i=0;i<28;i++){const g=make(m);g.position.set(-1.600+(i%7)*.53,.16,-.72+Math.floor(i/7)*.48);g.rotation.set(-Math.PI/2,0,m.look[0]==='bow'?.9:-.5);g.userData.s=m.look[0]==='bow'?.56:.68;g.scale.setScalar(.001);g.visible=false;rug.add(g);goods.push(g)}n=0};
  const spell=new T.Mesh(new T.IcosahedronGeometry(.5,1),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:0,toneMapped:false,depthWrite:false}));S.add(spell);let magic=false,glowy=false;

  // particles
  const motes=pts(90,()=>[R(-8,8),R(.8,8),R(-7,7)],{size:.13,color:'#ffe27a',blending:T.AdditiveBlending});
  const emb=pts(26,()=>[fp[0]+R(-.2,.2),fp[1]+R(.3,3.500),fp[2]+R(-.2,.2)],{size:.1,color:'#ffae4a',blending:T.AdditiveBlending});
  const rg=new T.BufferGeometry(),ra=new Float32Array(900*6);for(let i=0;i<900;i++){const x=R(-24,24),y=R(-6,22),z=R(-20,16);ra.set([x,y,z,x+.09,y+.75,z],i*6)}rg.setAttribute('position',new T.BufferAttribute(ra,3));const rainM=new T.LineBasicMaterial({color:'#bfe8e2',transparent:true,opacity:0}),rain=new T.LineSegments(rg,rainM);rain.frustumCulled=false;S.add(rain);
  const FN=420,fv=[],fw=pts(FN,()=>[0,-99,0],{size:.24,vertexColors:true,opacity:0,blending:T.AdditiveBlending});fw.geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(FN*3),3));for(let i=0;i<FN;i++)fv.push([0,0,0]);
  const party=()=>{if(calm)return;const q=fw.geometry.attributes,cs=['#ffe14d','#ff5a7a','#58d3e6','#8dff9e'];for(let i=0;i<FN;i++){const b=i%4,c=C(cs[b]);q.position.setXYZ(i,[-4,5,0,8][b],[9,10,12,7.500][b],-2);const u=R(0,6.283),v=Math.acos(R(-1,1)),s=R(3.500,5.500);fv[i]=[Math.sin(v)*Math.cos(u)*s,Math.cos(v)*s,Math.sin(v)*Math.sin(u)*s];q.color.setXYZ(i,c.r,c.g,c.b)}q.position.needsUpdate=q.color.needsUpdate=true;fw.material.opacity=1};

  // state
  let mood=MOOD.afk,kind='tree',want=C('#2f6b45'),swing=0,grow=1,gv=0,flash=0,boltAt=4,yaw=0,ty=0,px=0,py=0,drag=null,W=1,H=1,first=true;
  const show=m=>{const [t,c,sc,col]=m.look;mood=MOOD[m.style];kind=sc;want=C(col);magic=m.skill==='Magic';glowy=magic||col==='#35c4d6';cloth.color.set(magic?'#3352a8':'#2f7d4f');cloth2.color.set(magic?'#27408a':'#245f3d');grow=calm?1:.35;gv=0;ty+=calm?0:.3*(Math.abs(ty)>.4?-Math.sign(ty):1);slots(m);hold.clear();
    if(magic){mesh(new T.CylinderGeometry(.05,.06,2.300,6),bark,.45,.35,0,hold);mesh(new T.IcosahedronGeometry(.2,0),gem,.45,1.600,0,hold)}else{const h=make(m);h.rotation.z=1.350;hold.add(h)}};

  const act=()=>{swing=1;if(n>=28){n=0;goods.forEach(g=>{g.visible=false;g.scale.setScalar(.001)});puff=1}goods[n]&&(goods[n].visible=true);n++;const v=new T.Vector3(0,2.900,0).applyMatrix4(man.matrixWorld).project(cam);return[(v.x+1)/2*W-36,(1-v.y)/2*H]};
  const size=()=>{W=cv.clientWidth||1;H=cv.clientHeight||1;gl.setSize(W,H,false);cam.aspect=W/H;cam.fov=W<600?42:36;cam.setViewOffset(W,H,0,-H*.02,W,H);cam.updateProjectionMatrix()};size();const ro=new ResizeObserver(size);ro.observe(cv);
  addEventListener('pointermove',e=>{px=e.clientX/W-.5;py=e.clientY/H-.5;if(drag!==null){ty-=(e.clientX-drag)*.006;drag=e.clientX}});cv.addEventListener('pointerdown',e=>{drag=e.clientX});['pointerup','pointercancel'].forEach(x=>addEventListener(x,()=>drag=null));
  const L=(c,t,a)=>c.lerp(typeof t==='string'?C(t):t,a),clock=new T.Clock();let time=0;
  const frame=()=>{const dt=Math.min(.05,clock.getDelta()),a=first?1:1-Math.exp(-dt*2.600),mv=calm?0:1;first=false;time+=dt;
    L(sky.uniforms.a.value,mood.top,a);L(sky.uniforms.b.value,mood.bot,a);L(S.fog.color,mood.bot,a);L(orbM.color,mood.orb,a);L(haloM.color,mood.orb,a);L(dir.color,mood.dir,a);L(rim.color,mood.orb,a);L(hemi.color,mood.dir,a);
    stars.material.opacity+=(mood.star-stars.material.opacity)*a;rainM.opacity+=(mood.rain*.42-rainM.opacity)*a;dir.intensity+=(mood.di-dir.intensity)*a;
    if(mood.rain&&mv&&(boltAt-=dt)<0){flash=1;boltAt=R(5,11)}flash*=Math.exp(-dt*5);hemi.intensity=mood.hemi+flash*2.500;
    fire.intensity=mood.fire*(1+mv*(.12*Math.sin(time*11)+.09*Math.sin(time*23)));fl.forEach((f,i)=>{f.scale.set(1,1+mv*.2*Math.sin(time*(9+i*4)+i),1);f.rotation.y=time*(1+i)});
    gv+=((1-grow)*90-gv*9)*dt;grow+=gv*dt;tree.visible=kind==='tree';rock.visible=!tree.visible;tree.scale.setScalar(Math.max(.05,grow));rock.scale.setScalar(Math.max(.05,grow));tree.rotation.z=mv*.012*Math.sin(time*(mood.rain?2.600:.9));
    L(leaf.color,want,a*2>1?1:a*2);leaf2.color.copy(leaf.color).offsetHSL(.015,0,.05);const mg=kind==='tree'&&glowy;leaf.emissive.copy(leaf.color).multiplyScalar(mg?.4:0);leaf2.emissive.copy(leaf.emissive);L(gem.color,want,a);gem.emissive.copy(gem.color);gem.emissiveIntensity=.5+mv*.16*Math.sin(time*2);glow.color.copy(want);glow.intensity=kind==='rock'||mg?42:0;
    swing=Math.max(0,swing-dt*1.700);const w=Math.sin(swing*Math.PI);aR.rotation.x=-.5-w*.75;aL.rotation.x=-.5+w*.18;hold.position.y=1.150+w*(magic?.5:.1);spell.visible=magic&&swing>0;if(spell.visible){const e=1-swing;spell.material.color.copy(want);spell.material.opacity=.75*swing;spell.position.set(-1+e*2.800,2.900+Math.sin(e*3.100)*1.700,4-e*5);spell.scale.setScalar(.35+e*3)}flag.rotation.y=mv*.25*Math.sin(time*3);head.rotation.x=.16+w*.12;
    goods.forEach(g=>{if(g.visible)g.scale.setScalar(g.scale.x+(g.userData.s-g.scale.x)*(1-Math.exp(-dt*9)))});
    if(mv){const q=motes.geometry.attributes.position;for(let i=0;i<q.count;i++){q.setY(i,q.getY(i)+dt*(.2+(i%5)*.07));q.setX(i,q.getX(i)+Math.sin(time+i)*dt*.3);if(q.getY(i)>9)q.setY(i,.8)}q.needsUpdate=true;L(motes.material.color,mg||kind==='rock'?want:C('#ffe27a'),a);
      const e=emb.geometry.attributes.position;for(let i=0;i<e.count;i++){e.setY(i,e.getY(i)+dt*(1+(i%4)*.3));e.setX(i,e.getX(i)+Math.sin(time*3+i)*dt*.35);if(e.getY(i)>fp[1]+3.800)e.setXYZ(i,fp[0]+R(-.2,.2),fp[1]+.3,fp[2]+R(-.2,.2))}e.needsUpdate=true;
      if(rainM.opacity>.02){rain.position.y-=dt*24;if(rain.position.y<-9)rain.position.y+=9}
      if(fw.material.opacity>.01){const f=fw.geometry.attributes.position;for(let i=0;i<FN;i++){const v=fv[i];v[1]-=dt*2.500;f.setXYZ(i,f.getX(i)+v[0]*dt,f.getY(i)+v[1]*dt,f.getZ(i)+v[2]*dt)}f.needsUpdate=true;fw.material.opacity*=Math.exp(-dt*1.100)}
      far.forEach((o,i)=>o.position.y+=Math.sin(time*.5+i*2)*dt*.25)}
    yaw+=(ty-yaw)*(1-Math.exp(-dt*3));const q=yaw+mv*(.09*Math.sin(time*.13)-px*.16),D=Math.max(25,30/Math.max(.6,W/H));
    cam.position.set(Math.sin(q)*D,8.200+mv*(py*2+.15*Math.sin(time*.4)),Math.cos(q)*D);cam.lookAt(.2,2.300,0);
    orb.position.set(-Math.sin(q-.2)*120,14,-Math.cos(q-.2)*120);orb.lookAt(cam.position);halo.position.copy(orb.position).multiplyScalar(1.01);halo.lookAt(cam.position);
    gl.render(S,cam)};
  gl.setAnimationLoop(frame);return{show,act,party}
}
