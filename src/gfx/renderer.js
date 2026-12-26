// 渲染管线：场景+AO → 泛光 → 体积光/调色/色调映射 → 抗锯齿
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { N8AOPass } from 'n8ao'
import { G, HEAD } from './materials.js'

export class Stage {
  constructor() {
    const r = this.r = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.domElement.id = 'gl'
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1, .1, 420); this.scene.fog = new THREE.FogExp2('#cde', .012)
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.normalBias = .035; this.sun.shadow.bias = -.0004; this.sun.shadow.radius = 2.2; this.scene.add(this.sun, this.sun.target); this.hemi = new THREE.HemisphereLight('#bcd', '#463', .5); this.scene.add(this.hemi)
    this.sky = makeSky(); this.scene.add(this.sky); this.pm = new THREE.PMREMGenerator(r)
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType })); this.ao = new N8AOPass(this.scene, this.cam, 1, 1)
    Object.assign(this.ao.configuration, { aoRadius: 1.1, distanceFalloff: 1, intensity: 1.55, gammaCorrection: false, halfRes: true, aoSamples: 12, denoiseSamples: 6, denoiseRadius: 10 }); this.ao.configuration.color = new THREE.Color('#0b1420')
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .34, .65, .92); this.fin = new ShaderPass(FINAL); this.fx = new ShaderPass(FXAA); this.fx.renderToScreen = true
    this.comp.addPass(this.ao); this.comp.addPass(this.bloom); this.comp.addPass(this.fin); this.comp.addPass(this.fx)
    this.quality = -1; this.scale = 1; this.setQuality(2); this.shake = 0; this.fade = 0
    addEventListener('resize', () => this.resize())
  }
  setQuality(q) { // 0 流畅 1 均衡 2 精致
    if (q === this.quality) return; this.quality = q; this.ao.enabled = true; this.ao.configuration.aoSamples = [6, 9, 14][q]; this.ao.beautyRenderTarget.samples = [0, 2, 4][q]; const s = [1024, 2048, 4096][q]; this.sun.shadow.mapSize.set(s, s); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.maxPR = [.8, 1, 1.5][q]; this.resize(); this.onQuality?.(q)
  }
  resize() { const w = innerWidth, h = innerHeight; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); const pr = Math.min(devicePixelRatio, this.maxPR) * this.scale; this.r.setPixelRatio(pr); this.r.setSize(w, h); this.comp.setPixelRatio(pr); this.comp.setSize(w, h); this.fx.uniforms.px.value.set(1 / (w * pr), 1 / (h * pr)); this.fin.uniforms.asp.value = w / h }
  theme(t) { // 应用天气/时间主题
    this.t = t; const d = new THREE.Vector3(...t.sun).normalize(); G.uSunDir.value.copy(d); G.uSunCol.value.set(t.sunCol).multiplyScalar(t.night ? .35 : 1); G.uFogSun.value.set(t.fogSun).multiplyScalar(t.fogSunK ?? .5); G.uFogH.value = t.fogH ?? .5; G.uSnow.value = t.snow || 0; G.uWind.value = t.wind ?? 1; G.uRim.value.set(t.rim || '#8fb0d8').multiplyScalar(t.rimK ?? .7)
    this.sun.color.set(t.sunCol); this.sun.intensity = t.sunI; this.hemi.color.set(t.hemi); this.hemi.groundColor.set(t.ground); this.hemi.intensity = t.hemiI * 2.1; this.scene.fog.color.set(t.fog); this.scene.fog.density = t.fogD; const u = this.sky.material.uniforms; u.top.value.set(t.skyTop); u.mid.value.set(t.skyMid); u.hor.value.set(t.fog); u.sunC.value.set(t.sunCol); u.cloud.value = t.cloud ?? .5; u.night.value = t.night ? 1 : 0; u.mount.value.set(t.mount || t.fog)
    const f = this.fin.uniforms; f.expo.value = (t.expo || 1) * 1.12; f.tint.value.set(t.tint || '#fff'); f.sat.value = t.sat ?? 1.08; f.ray.value = t.ray ?? .5; f.rayC.value.set(t.sunCol); f.lift.value.set(t.lift || '#000'); this.bloom.strength = t.bloom ?? .34
    const s = new THREE.Scene(), sk = makeSky(); for (const k in u) sk.material.uniforms[k].value = u[k].value; sk.material.uniforms.env.value = 1; s.add(sk); this.scene.environment?.dispose?.(); this.scene.environment = this.pm.fromScene(s, .02, .1, 1000).texture; this.scene.environmentIntensity = (t.envI ?? .6) * 1.5
  }
  render(dt, focus) {
    const S = this.sun, d = G.uSunDir.value, c = S.shadow.camera, R = this.shadowR || 34; if (c.right !== R) { Object.assign(c, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 170 }); c.updateProjectionMatrix() }
    const tx = 2 * R / S.shadow.mapSize.x, up = new THREE.Vector3(0, 1, 0), rx = new THREE.Vector3().crossVectors(up, d).normalize(), ry = new THREE.Vector3().crossVectors(d, rx), f = focus.clone(); const a = f.dot(rx), b = f.dot(ry); f.addScaledVector(rx, Math.round(a / tx) * tx - a).addScaledVector(ry, Math.round(b / tx) * tx - b) // 对齐纹素，阴影不抖
    S.target.position.copy(f); S.position.copy(f).addScaledVector(d, 85); this.sky.position.copy(this.cam.position)
    const u = this.fin.uniforms, sp = d.clone().multiplyScalar(200).add(this.cam.position).project(this.cam), front = new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion).dot(d); u.sunP.value.set(sp.x * .5 + .5, sp.y * .5 + .5); u.sunK.value = THREE.MathUtils.smoothstep(front, .1, .6); u.tDepth.value = this.ao.beautyRenderTarget.depthTexture; u.time.value = G.uTime.value; u.fade.value = this.fade
    this.comp.render(dt)
  }
}
export function makeSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...G, top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, mount: { value: new THREE.Color() }, cloud: { value: .5 }, night: { value: 0 }, env: { value: 0 } },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;gl_Position.z*=.99999;}',
    fragmentShader: HEAD + `varying vec3 vD;uniform vec3 top,mid,hor,sunC,mount;uniform float cloud,night,env;
void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(hor,mid,smoothstep(0.,.22,y));c=mix(c,top,smoothstep(.12,.75,y));float sd=max(dot(d,uSunDir),0.);
c+=uFogSun*pow(sd,5.)*(1.-y*.6);c+=sunC*(pow(sd,60.)*.35+pow(sd,900.)*mix(6.,2.,night));if(env<.5)c+=sunC*smoothstep(mix(.99965,.9991,night),mix(.99975,.9993,night),sd)*mix(26.,3.,night);
if(d.y>.02){vec2 p=d.xz/(d.y+.16)*1.15;vec3 q=vec3(p*1.3+uTime*.006,uTime*.004);float n=fbm(q+fbm(q*1.7)*.9);float cl=smoothstep(.62-cloud*.32,.80-cloud*.16,n)*smoothstep(.02,.2,d.y);float n2=fbm(q+vec3(uSunDir.xz*.22,0.)+fbm(q*1.7)*.9);float lit=clamp(.55+(n-n2)*4.5,0.,1.);vec3 cc=mix(mix(mid,hor,.4)*.78,sunC*.55+hor*.62,lit);c=mix(c,cc,cl*.85);
if(night>.5){vec3 s=d*170.;vec3 id=floor(s);float h=h13(id);float st=smoothstep(.42,.0,length(fract(s)-.5))*step(.992,h);c+=st*(1.-cl)*vec3(.9,.95,1.2)*(1.2+sin(uTime*3.+h*900.));float mw=fbm(d*3.+vec3(0,d.x*2.,0));c+=vec3(.12,.13,.26)*smoothstep(.35,.7,mw)*smoothstep(.5,.0,abs(dot(d,normalize(vec3(.6,.5,-.4)))))*(1.-cl);}}
float az=atan(d.x,d.z);for(int i=0;i<3;i++){float f=float(i);vec3 q=vec3(cos(az),sin(az),f*7.)*(2.2+f*1.5);float h=(.20-f*.052)*(.35+1.05*fbm(q*1.6))+.012*vn(q*22.);float e=smoothstep(h+.0022,h-.0022,d.y);vec3 mc=mix(mount,hor,.72-f*.24);mc=mix(mc,vec3(.9,.95,1.)*mix(1.,.3,night),uSnow*.5*smoothstep(.02,h,d.y)*vn(q*14.));mc+=uFogSun*pow(sd,5.)*.6;mc=mix(hor+uFogSun*pow(sd,5.),mc,smoothstep(-.02,h,d.y)*.85+.0);c=mix(c,mc,e);}
if(d.y<0.)c=mix(c,hor*.55,smoothstep(0.,-.25,d.y)*env);gl_FragColor=vec4(c,1.);}` })
  const s = new THREE.Mesh(new THREE.SphereGeometry(100, 48, 32), m); s.frustumCulled = false; s.renderOrder = 5; return s
}
const FINAL = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, sunP: { value: new THREE.Vector2() }, sunK: { value: 0 }, expo: { value: 1 }, sat: { value: 1 }, ray: { value: .5 }, rayC: { value: new THREE.Color() }, tint: { value: new THREE.Color(1, 1, 1) }, lift: { value: new THREE.Color(0, 0, 0) }, time: { value: 0 }, asp: { value: 1.7 }, danger: { value: 0 }, hurt: { value: 0 }, fade: { value: 0 }, scope: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 vUv;uniform sampler2D tDiffuse,tDepth;uniform vec2 sunP;uniform float sunK,expo,sat,ray,time,asp,danger,hurt,fade,scope;uniform vec3 rayC,tint,lift;
vec3 aces(vec3 v){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=A*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);return clamp(B*v,0.,1.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 uv=vUv;vec2 q=uv-.5;float r2=dot(q,q);vec2 ca=q*(r2*.0045+hurt*.012);vec3 c=vec3(texture2D(tDiffuse,uv-ca).r,texture2D(tDiffuse,uv).g,texture2D(tDiffuse,uv+ca).b);
if(sunK>.001&&ray>.001){vec2 dl=(sunP-uv);float L=length(dl*vec2(asp,1.));dl*=min(1.,.75/max(L,.001))/22.;vec2 p=uv+dl*ign(gl_FragCoord.xy);float a=0.,w=1.;for(int i=0;i<22;i++){float dp=texture2D(tDepth,clamp(p,.001,.999)).r;vec2 o=(p-sunP)*vec2(asp,1.);a+=step(.99999,dp)*w*exp(-dot(o,o)*5.);w*=.955;p+=dl;}c+=rayC*a/22.*ray*sunK*1.35;}
c*=expo*tint;c=c+lift*(1.-clamp(dot(c,vec3(.33)),0.,1.));c=aces(c*1.12);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=pow(c,vec3(1./2.2));
c=mix(c,c*c*(3.-2.*c),.22);float vg=smoothstep(.95,.25,length(q*vec2(1.05,1.15)));c*=mix(.62,1.,vg);
float e=smoothstep(.32,.78,length(q*vec2(1.1,1.2)));c=mix(c,vec3(.85,.08,.05)*(.4+l),e*danger*(.55+.25*sin(time*14.)));c=mix(c,vec3(.62,.05,.22),e*hurt*.8);
if(scope>.01){float d=length(q*vec2(asp,1.));float m=smoothstep(.44,.47,d);c=mix(c,c*.08,m*scope);}
c*=1.-fade;c+=(ign(gl_FragCoord.xy+time*60.)-.5)/200.;gl_FragColor=vec4(c,1.);}`
}
const FXAA = {
  uniforms: { tDiffuse: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: FINAL.vertexShader,
  fragmentShader: `varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 px;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec3 m=texture2D(tDiffuse,vUv).rgb,nw=texture2D(tDiffuse,vUv+vec2(-1,-1)*px).rgb,ne=texture2D(tDiffuse,vUv+vec2(1,-1)*px).rgb,sw=texture2D(tDiffuse,vUv+vec2(-1,1)*px).rgb,se=texture2D(tDiffuse,vUv+vec2(1,1)*px).rgb;float lm=L(m),a=L(nw),b=L(ne),c=L(sw),d=L(se),mn=min(lm,min(min(a,b),min(c,d))),mx=max(lm,max(max(a,b),max(c,d)));
vec3 o=m;if(mx-mn>max(.04,mx*.1)){vec2 dir=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float rd=max((a+b+c+d)*.03125,.0078);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+rd),-8.,8.)*px;vec3 A=.5*(texture2D(tDiffuse,vUv+dir*(1./3.-.5)).rgb+texture2D(tDiffuse,vUv+dir*(2./3.-.5)).rgb),B=A*.5+.25*(texture2D(tDiffuse,vUv-dir*.5).rgb+texture2D(tDiffuse,vUv+dir*.5).rgb);float lb=L(B);o=(lb<mn||lb>mx)?A:B;}
vec3 bl=(nw+ne+sw+se)*.25;o+=(o-bl)*.16;gl_FragColor=vec4(o,1.);}`
}
