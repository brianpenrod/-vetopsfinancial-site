import * as THREE from 'three';

const studioProbes=new WeakMap();
export function getStudioProbe(renderer){return studioProbes.get(renderer)??null;}

export function lightStudio(renderer,scene){
  // A photographic studio: large softboxes separated by dark reflection cards.
  const studio=new THREE.Scene();studio.background=new THREE.Color(0x1c2028);
  const geometry=new THREE.PlaneGeometry(1,1),materials=[];
  function softbox(position,size,color,intensity){
    const material=new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity),side:THREE.DoubleSide});
    materials.push(material);const card=new THREE.Mesh(geometry,material);
    card.position.set(...position);card.scale.set(...size,1);card.lookAt(0,0,0);studio.add(card);
  }
  softbox([-3,5,4],[5,4],0xfff3df,5.5);
  softbox([2,6,-2],[7,.8],0xffffff,7);
  softbox([5,1,-4],[2.2,5],0xc8dcff,4.5);
  softbox([-5,0,-1],[1.1,4],0xffd7a2,2.5);
  softbox([1,-3,5],[6,1.2],0xcbd8e4,1.4);
  const pmrem=new THREE.PMREMGenerator(renderer),target=pmrem.fromScene(studio,.025,.1,30);
  scene.environment=target.texture;scene.environmentIntensity=1.05;
  geometry.dispose();materials.forEach(m=>m.dispose());
  // Separate warmed studio variant for exhibit metals (shared studio / scene.environment stays untouched).
  const exhibitStudio=new THREE.Scene();exhibitStudio.background=new THREE.Color(0x4c4030);
  const exhibitGeo=new THREE.PlaneGeometry(1,1),exhibitMats=[];
  function exhibitSoftbox(position,size,color,intensity){
    const material=new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity),side:THREE.DoubleSide});
    exhibitMats.push(material);const card=new THREE.Mesh(exhibitGeo,material);
    card.position.set(...position);card.scale.set(...size,1);card.lookAt(0,0,0);exhibitStudio.add(card);
  }
  exhibitSoftbox([-3,5,4],[5.5,4.2],0xffe8c2,4.2);
  exhibitSoftbox([2,6,-2],[7,.9],0xfff1d6,5.0);
  exhibitSoftbox([5,1,-4],[2.2,5],0xdde6f2,1.8);
  exhibitSoftbox([-5,0,-1],[1.8,4.5],0xffcf8a,3.6);
  exhibitSoftbox([1,-3,5],[6.5,1.8],0xffe2b5,2.6);
  exhibitSoftbox([4.5,1.5,4.5],[3.2,3.6],0xffdfa8,2.4);
  const probeTarget=pmrem.fromScene(exhibitStudio,.025,.1,30);
  studioProbes.set(renderer,probeTarget.texture);
  exhibitGeo.dispose();exhibitMats.forEach(m=>m.dispose());pmrem.dispose();
  const lights=[];
  const ambient=new THREE.HemisphereLight(0xc8d6e5,0x16181b,.28);scene.add(ambient);
  function light(color,intensity,position){const l=new THREE.DirectionalLight(color,intensity);l.position.set(...position);scene.add(l);lights.push({light:l,intensity});}
  light(0xfff0da,2.1,[-3,5,6]);light(0xc6dcff,1.8,[4,3,-4]);light(0xffffff,.5,[-5,-1,3]);
  return {envMap:probeTarget.texture,setOpeningLevel(t){for(const item of lights)item.light.intensity=item.intensity*(.68+.32*t);scene.environmentIntensity=.78+.27*t;}};
}

export function createHeroKeyLight(scene,exhibitSpecs){
  const byId=new Map(exhibitSpecs.map(s=>[s.id,s]));
  const spot=new THREE.SpotLight(0xfff1dd,0,8.6,.29,.42,2);
  spot.visible=false;
  spot.castShadow=false;
  spot.shadow.mapSize.set(2048,2048);
  spot.shadow.bias=-.0003;
  spot.shadow.normalBias=.02;
  spot.shadow.camera.near=1.4;
  spot.shadow.camera.far=9.0;
  const target=new THREE.Object3D();
  spot.target=target;
  scene.add(spot);
  scene.add(target);
  let activeId=null;
  function aim(id){
    activeId=id&&byId.has(id)?id:null;
    if(!activeId){
      spot.visible=false;spot.intensity=0;spot.castShadow=false;
      return;
    }
    const spec=byId.get(activeId);
    const [x,y,z]=spec.position,a=spec.angle;
    const fx=Math.sin(a),fz=Math.cos(a),rx=Math.cos(a),rz=-Math.sin(a);
    if(activeId==='plaque'){
      target.position.set(x+fx*1.1,y,z+fz*1.1);
      spot.position.set(x+fx*4.1-rx*.7,y+2.2,z+fz*4.1-rz*.7);
      spot.angle=.34;spot.distance=8.6;spot.intensity=28;
    }else{
      // Aim tight warm-neutral cone onto the active exhibit pedestal; zero spill onto workbench.
      target.position.set(x,y-1.26,z);
      const lat=activeId==='watch'?-.55:.55;
      spot.position.set(x+fx*1.25+rx*lat,y+4.15,z+fz*1.25+rz*lat);
      spot.angle=.29;spot.distance=8.6;spot.intensity=38;
    }
    target.updateMatrixWorld();
    spot.shadow.camera.updateProjectionMatrix();
    spot.visible=true;spot.castShadow=true;
  }
  return {light:spot,target,aim,get activeId(){return activeId;}};
}

export function finishMetal(material){
  const name=material.name.toLowerCase();
  const cast=name.includes('cast'),dark=name.includes('charcoal')||name.includes('blackened')||name.includes('dark');
  const gold=/gold|bronze|copper|warm/.test(name);
  material.roughness=cast?.42:dark?.4:gold?.29:.265;
  if(name.includes('friction')){material.roughness=.72;material.metalness=.16;}
  material.envMapIntensity=1.0;
  material.userData.baseColor=material.color.clone();
  material.userData.baseRoughness=material.roughness;
  // Procedural roughness variation adds machining grain without shipping source textures.
  // fwidth filtering fades subpixel lines instead of allowing them to shimmer during rotation.
  material.onBeforeCompile=shader=>{
    shader.uniforms.finishStrength={value:cast?.035:.023};
    shader.uniforms.finishFrequency={value:cast?170:620};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFinishPosition;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvFinishPosition = position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vFinishPosition;
      uniform float finishStrength;
      uniform float finishFrequency;
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      float phase = vFinishPosition.x * finishFrequency;
      float bandVisibility = 1.0 - smoothstep(0.5, 3.0, fwidth(phase));
      float grainPhase = dot(vFinishPosition, vec3(157.0, 241.0, 173.0));
      float grainVisibility = 1.0 - smoothstep(0.5, 3.0, fwidth(grainPhase));
      float finishGrain = sin(phase) * bandVisibility * 0.65 + sin(grainPhase) * grainVisibility * 0.35;
      roughnessFactor = clamp(roughnessFactor + finishGrain * finishStrength, 0.12, 0.9);
    `);
  };
  material.customProgramCacheKey=()=> 'vetops-machining-v1';
  return material;
}
