import * as THREE from 'three';

// A small, private-to-the-gems lighting probe: narrow bright cards separated by dark space.
// Metal and room materials continue to use their own reflection probes.
export function createJewelLighting(renderer,options={}){
 const active=!!options.enabled;
 const baseStudio=new THREE.Scene();baseStudio.background=new THREE.Color(.035,.045,.065);
 const baseCards=[];
 for(const [pos,size,color,power] of [
  [[-3,5,4],[1.1,3.5],0xffffff,13],[[4,3,2],[.55,2.4],0xcce4ff,10],
  [[2,-2,5],[2,.35],0xffffff,8],[[-4,0,-3],[1.4,2],0xffead2,6],
  [[1,5,-4],[3,.45],0xffffff,9],[[0,-4,-2],[.7,1.2],0xc9dfff,5],
 ]){const m=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(power)}));m.position.set(...pos);m.lookAt(0,0,0);baseStudio.add(m);baseCards.push(m);}
 const generator=new THREE.PMREMGenerator(renderer),baseProbe=generator.fromScene(baseStudio,.015,.1,30);
 baseCards.forEach(c=>{c.geometry.dispose();c.material.dispose();});

 let gemProbe=baseProbe;
 if(active){
  // Strictly achromatic neutral diamond jeweler's tent (zero blue cast):
  // mid-silver base + broad pure-white softboxes + sharp pure-black contrast flags + subtle warm gold bounce below.
  const gemStudio=new THREE.Scene();gemStudio.background=new THREE.Color(0x6c6d70);
  const gemCards=[];
  const addCard=(pos,size,color,power)=>{
   const m=new THREE.Mesh(new THREE.PlaneGeometry(...size),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(power),side:THREE.DoubleSide}));
   m.position.set(...pos);m.lookAt(0,0,0);gemStudio.add(m);gemCards.push(m);
  };
  // Pure white brilliance softboxes
  addCard([-2.8,5.4,3.4],[4.6,3.6],0xffffff,4.6);
  addCard([3.4,4.8,2.6],[4.0,3.2],0xffffff,4.2);
  addCard([0.0,6.2,-0.4],[5.6,3.6],0xffffff,5.2);
  addCard([-4.8,2.2,-1.6],[3.4,3.0],0xffffff,3.8);
  addCard([4.8,2.0,-2.2],[3.4,3.0],0xffffff,3.8);
  addCard([0.0,2.2,5.6],[4.0,2.4],0xffffff,4.2);
  addCard([-1.4,4.4,-5.0],[4.2,2.8],0xffffff,4.4);
  // Crisp HDR pin-light strips (drive specular scintillation & delicate edge fire)
  addCard([-2.0,4.5,4.3],[0.7,2.1],0xffffff,13.0);
  addCard([2.7,3.6,3.9],[0.6,1.9],0xfafcff,12.0);
  addCard([0.4,5.8,1.8],[1.5,0.45],0xffffff,14.0);
  addCard([-4.2,1.0,3.2],[0.55,1.8],0xfffaf0,11.0);
  addCard([4.2,1.2,2.8],[0.55,1.8],0xffffff,11.0);
  addCard([1.6,4.6,-4.2],[1.3,0.45],0xffffff,12.0);
  // Crisp neutral black contrast flags (produces sharp dark diamond arrows/facets)
  addCard([0.2,3.1,4.4],[1.3,1.5],0x030304,1.0);
  addCard([-3.4,3.6,2.0],[1.2,1.6],0x030304,1.0);
  addCard([3.7,3.0,-0.6],[1.3,1.7],0x030304,1.0);
  addCard([-1.4,4.8,-2.4],[1.4,1.4],0x030304,1.0);
  addCard([2.2,-1.1,4.4],[1.5,1.4],0x030304,1.0);
  addCard([-2.7,-0.9,3.8],[1.4,1.4],0x030304,1.0);
  addCard([0.6,-2.0,-4.2],[1.8,1.5],0x030304,1.0);
  addCard([-4.2,-1.2,-2.2],[1.5,1.5],0x030304,1.0);
  addCard([4.0,-1.6,-2.4],[1.5,1.5],0x030304,1.0);
  addCard([0.0,1.2,-5.0],[1.6,1.5],0x030304,1.0);
  // Subtle lower warm-gold bounce from gold prongs & band
  addCard([0.0,-5.4,1.2],[5.0,2.8],0xffebd0,1.5);
  addCard([-3.2,-3.6,2.2],[2.4,1.6],0xffe4be,1.7);
  addCard([3.2,-3.6,2.2],[2.4,1.6],0xffe4be,1.7);

  gemProbe=generator.fromScene(gemStudio,.003,.1,30);
  gemCards.forEach(c=>{c.geometry.dispose();c.material.dispose();});
 }
 generator.dispose();

 function applyDiamondShader(mat,dispersionVal){
  mat.onBeforeCompile=shader=>{
   shader.uniforms.uGemDispersion={value:dispersionVal};
   shader.vertexShader=shader.vertexShader
    .replace('#include <common>','#include <common>\nvarying vec3 vGemLocalPos;\nvarying vec3 vGemWorldPos;\nvarying vec3 vGemBasisX;\nvarying vec3 vGemBasisY;\nvarying vec3 vGemBasisZ;')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
     vGemLocalPos = position;
     vGemWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
     vGemBasisX = normalize((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
     vGemBasisY = normalize((modelMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
     vGemBasisZ = normalize((modelMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
    `);
   shader.fragmentShader=shader.fragmentShader
    .replace('#include <envmap_physical_pars_fragment>',`#include <envmap_physical_pars_fragment>
     varying vec3 vGemLocalPos;
     varying vec3 vGemWorldPos;
     varying vec3 vGemBasisX;
     varying vec3 vGemBasisY;
     varying vec3 vGemBasisZ;
     uniform float uGemDispersion;
     vec3 gemEnvSample(vec3 dirWorld, float mip){
      #ifdef ENVMAP_TYPE_CUBE_UV
       return textureCubeUV(envMap, envMapRotation * normalize(dirWorld), mip).rgb;
      #else
       return vec3(0.0);
      #endif
     }
     vec3 gemLocalToWorld(vec3 v){
      return normalize(vGemBasisX * v.x + vGemBasisY * v.y + vGemBasisZ * v.z);
     }
     vec3 gemWorldToLocal(vec3 v){
      return normalize(vec3(dot(v, vGemBasisX), dot(v, vGemBasisY), dot(v, vGemBasisZ)));
     }
     // Analytical ray-plane intersection against a 17-plane Tolkowsky round brilliant polyhedron
     // (8 pavilion mains + 8 crown bezels + 1 table) in unit-radius normalized stone coordinates.
     bool gemHitPoly(vec3 ro, vec3 rd, out float bestT, out vec3 bestN){
      bestT = 1e6;
      bestN = vec3(0.0, 1.0, 0.0);
      // Table plane: y = 0.34
      {
       vec3 n = vec3(0.0, 1.0, 0.0);
       float den = dot(rd, n);
       if(den > 1e-4){
        float t = (0.34 - dot(ro, n)) / den;
        if(t > 1e-3 && t < bestT){ bestT = t; bestN = n; }
       }
      }
      // 8 pavilion mains (40.75 deg tilt) + 8 crown bezels (34.5 deg tilt, offset 22.5 deg)
      for(int k = 0; k < 8; k++){
       float aP = float(k) * 0.78539816;
       vec3 nP = vec3(cos(aP) * 0.6528, -0.7575, sin(aP) * 0.6528);
       float denP = dot(rd, nP);
       if(denP > 1e-4){
        float t = (0.6528 - dot(ro, nP)) / denP;
        if(t > 1e-3 && t < bestT){ bestT = t; bestN = nP; }
       }
       float aC = aP + 0.39269908;
       vec3 nC = vec3(cos(aC) * 0.5664, 0.8241, sin(aC) * 0.5664);
       float denC = dot(rd, nC);
       if(denC > 1e-4){
        float t = (0.5664 - dot(ro, nC)) / denC;
        if(t > 1e-3 && t < bestT){ bestT = t; bestN = nC; }
       }
      }
      return bestT < 1e5;
     }
     vec3 gemTraceChannel(vec3 ro, vec3 vLoc, vec3 nLoc, float ior){
      vec3 rd = refract(-vLoc, nLoc, 1.0 / ior);
      if(length(rd) < 1e-4) rd = reflect(-vLoc, nLoc);
      vec3 p = ro;
      vec3 accum = vec3(0.0);
      float throughput = 1.0;
      for(int bounce = 0; bounce < 3; bounce++){
       float t; vec3 hitN;
       if(!gemHitPoly(p, rd, t, hitN)) break;
       p = p + rd * t;
       vec3 exitDir = refract(rd, -hitN, ior);
       if(length(exitDir) > 1e-4){
        // Fresnel split at internal exit face
        float cosI = clamp(dot(rd, hitN), 0.0, 1.0);
        float rF = 0.172 + 0.828 * pow(1.0 - cosI, 4.0);
        accum += throughput * (1.0 - rF) * gemEnvSample(gemLocalToWorld(exitDir), 0.0);
        throughput *= rF * 0.92;
       }
       // Total internal reflection (TIR) off pavilion/crown back into stone
       rd = reflect(rd, -hitN);
      }
      accum += throughput * gemEnvSample(gemLocalToWorld(rd), 0.02);
      return accum;
     }
    `)
    .replace('#include <tonemapping_fragment>',`
     #ifdef ENVMAP_TYPE_CUBE_UV
     {
      vec3 Vw = normalize(cameraPosition - vGemWorldPos);
      vec3 Nw = normalize(transformDirectionByInverseViewMatrix(normal, viewMatrix));
      float ndv = clamp(dot(Nw, Vw), 0.0, 1.0);
      float fresnel = 0.172 + 0.828 * pow(1.0 - ndv, 4.5);

      vec3 vLoc = gemWorldToLocal(Vw);
      vec3 nLoc = gemWorldToLocal(Nw);

      bool isCenter = vGemLocalPos.y > 1.05;
      // Map stone coordinates into unit brilliant-cut space (center stone exact bounds; eternity stones per-stone radial frame)
      vec3 ro;
      if(isCenter){
       ro = (vGemLocalPos - vec3(0.0, 1.62, 0.0)) / 0.49;
      }else{
       vec3 rad = normalize(vec3(vGemLocalPos.x, vGemLocalPos.y, 0.0) + vec3(0.0, 1e-4, 0.0));
       vec3 tanA = vec3(-rad.y, rad.x, 0.0);
       vec3 tanB = vec3(0.0, 0.0, 1.0);
       float ang = atan(vGemLocalPos.y, vGemLocalPos.x);
       float stepA = 6.2831853 / 21.0;
       float cAng = (floor((ang + 3.14159265) / stepA) + 0.5) * stepA - 3.14159265;
       vec3 stoneC = vec3(cos(cAng), sin(cAng), 0.0) * 1.01;
       vec3 d = (vGemLocalPos - stoneC) / 0.135;
       ro = vec3(dot(d, tanA), dot(d, rad), dot(d, tanB));
       vLoc = normalize(vec3(dot(vLoc, tanA), dot(vLoc, rad), dot(vLoc, tanB)));
       nLoc = normalize(vec3(dot(nLoc, tanA), dot(nLoc, rad), dot(nLoc, tanB)));
      }

      // Physical diamond Cauchy dispersion (refined spectral fire on facet edges without cartoon color blocks)
      float dSpread = 0.065 * uGemDispersion;
      float rCh = gemTraceChannel(ro, vLoc, nLoc, 2.417 - dSpread).r;
      float gCh = gemTraceChannel(ro, vLoc, nLoc, 2.417).g;
      float bCh = gemTraceChannel(ro, vLoc, nLoc, 2.417 + dSpread * 1.25).b;
      vec3 internalTIR = vec3(rCh, gCh, bCh);

      // Exterior mirror-like surface reflection off the mesh's flat-shaded facet
      vec3 surfRefl = gemEnvSample(reflect(-Vw, Nw), 0.0);

      // Subtle fire chroma preservation without tinting neutral white facets
      float luma = dot(internalTIR, vec3(0.299, 0.587, 0.114));
      vec3 chroma = internalTIR - vec3(luma);
      vec3 balanced = vec3(pow(max(luma, 0.0), 1.12)) + chroma * 1.35;

      vec3 diamondHDR = (balanced * (1.0 - fresnel * 0.5) + surfRefl * fresnel * 1.15) * (envMapIntensity * 0.36);

      gl_FragColor.rgb = mix(gl_FragColor.rgb * 0.10, max(diamondHDR, vec3(0.0)), 0.94);
     }
     #endif
     #include <tonemapping_fragment>
    `);
  };
  mat.customProgramCacheKey=()=>'vetops-diamond-tir-v4';
 }

 return {
  probeTexture:gemProbe.texture,
  baseProbeTexture:baseProbe.texture,
  material(name){
   const mat=new THREE.MeshPhysicalMaterial({name,color:0xf4f8ff,metalness:0,roughness:.025,transmission:.62,thickness:.32,ior:2.417,dispersion:.14,envMap:baseProbe.texture,envMapIntensity:1.45,clearcoat:1,clearcoatRoughness:.015,flatShading:true});
   mat.userData.originalMaterialState={
    envMap:baseProbe.texture,envMapIntensity:1.45,opacity:1,
    dispersion:.14,transmission:.62,thickness:.32,roughness:.025,ior:2.417,
    color:mat.color.clone(),specularIntensity:mat.specularIntensity,
    onBeforeCompile:mat.onBeforeCompile,customProgramCacheKey:mat.customProgramCacheKey,
   };
   if(active){
    mat.userData.studioRole='diamond';
    mat.color.setHex(0xffffff);
    mat.roughness=.01;
    mat.transmission=.94;
    mat.thickness=.42;
    mat.envMap=gemProbe.texture;
    mat.envMapIntensity=options.envMapIntensity??2.6;
    mat.dispersion=options.dispersion??.45;
    mat.clearcoat=1;
    mat.clearcoatRoughness=.008;
    if(options.enhancedDiamond!==false){
     applyDiamondShader(mat,mat.dispersion);
    }
   }
   return mat;
  }
 };
}

export function addFacetGlints(mesh,enhanced=false){
 const g=mesh.geometry,positions=g.attributes.position,index=g.index,points=[],normals=[];
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),normal=new THREE.Vector3(),ab=new THREE.Vector3(),center=new THREE.Vector3();
 const count=(index?index.count:positions.count)/3;
 // Sample actual facet centers, never billboard stars floating around the jewelry.
 for(let t=0;t<count;t+=Math.max(1,Math.floor(count/180))){
  const at=k=>index?index.getX(t*3+k):t*3+k;
  a.fromBufferAttribute(positions,at(0));b.fromBufferAttribute(positions,at(1));c.fromBufferAttribute(positions,at(2));
  normal.subVectors(c,b).cross(ab.subVectors(a,b)).normalize();
  center.copy(a).add(b).add(c).multiplyScalar(1/3).addScaledVector(normal,.0015);
  points.push(...center);normals.push(...normal);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
 const isCenter=/center/i.test(mesh.name||'');
 const material=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:THREE.AdditiveBlending,toneMapped:false,
  uniforms:{strength:{value:1}},
  vertexShader:enhanced?`varying float vFlash; varying vec3 vTint;
  void main(){
   vec4 mv=modelViewMatrix*vec4(position,1.0);vec3 N=normalize(normalMatrix*normal);vec3 V=normalize(-mv.xyz);
   vec3 L1=normalize(mat3(viewMatrix)*normalize(vec3(-.5,1.,1.)));
   vec3 L2=normalize(mat3(viewMatrix)*normalize(vec3(1.,.25,.7)));
   vec3 L3=normalize(mat3(viewMatrix)*normalize(vec3(.25,.92,.55)));
   float f1=pow(max(dot(reflect(-L1,N),V),0.),24.);
   float f2=pow(max(dot(reflect(-L2,N),V),0.),28.);
   float f3=pow(max(dot(reflect(-L3,N),V),0.),20.);
   vFlash=max(max(f1,f2),f3*.85)*smoothstep(.08,.38,dot(N,V));
   vec3 fireA=vec3(.82,.92,1.);vec3 fireB=vec3(1.,.95,.86);vec3 fireC=vec3(.94,.88,1.);
   vTint=f1>f2?mix(fireC,fireA,step(f3,f1)):mix(fireB,fireA,step(f2,f3));
   float baseSz=${isCenter?'135.':'90.'};
   float maxSz=${isCenter?'20.':'13.'};
   gl_PointSize=clamp(baseSz/max(1.,-mv.z),5.,maxSz)*smoothstep(.02,.28,vFlash);
   gl_Position=projectionMatrix*mv;
  }`:`varying float vFlash; varying vec3 vTint;
  void main(){
   vec4 mv=modelViewMatrix*vec4(position,1.0);vec3 N=normalize(normalMatrix*normal);vec3 V=normalize(-mv.xyz);
   vec3 L1=normalize(mat3(viewMatrix)*normalize(vec3(-.5,1.,1.)));
   vec3 L2=normalize(mat3(viewMatrix)*normalize(vec3(1.,.25,.7)));
   float f1=pow(max(dot(reflect(-L1,N),V),0.),36.);
   float f2=pow(max(dot(reflect(-L2,N),V),0.),48.);
   vFlash=max(f1,f2)*smoothstep(.12,.45,dot(N,V));
   vTint=mix(vec3(.72,.85,1.),vec3(1.,.95,.85),step(f2,f1));
   gl_PointSize=clamp(140./max(1.,-mv.z),6.,28.)*smoothstep(.015,.25,vFlash);
   gl_Position=projectionMatrix*mv;
  }`,
  fragmentShader:`uniform float strength;varying float vFlash;varying vec3 vTint;
  void main(){vec2 p=gl_PointCoord-.5;float r=length(p);
   float core=exp(-r*r*130.);float crossRay=exp(-abs(p.x)*100.)*exp(-abs(p.y)*8.)+exp(-abs(p.y)*100.)*exp(-abs(p.x)*8.);
   float alpha=(core+crossRay*${enhanced?'.42':'.38'})*vFlash*strength*${enhanced?'1.05':'1.0'};
   if(alpha<.012)discard;gl_FragColor=vec4(vTint,alpha);
  }`,
 });
 const glints=new THREE.Points(geometry,material);glints.name='Facet reflections';glints.frustumCulled=false;mesh.add(glints);return material;
}
