// 材质工厂：统一注入风、积雪、轮廓光、程序化布料/毛发等着色器片段
import * as THREE from 'three'
export const G = {
  uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(.4, .7, .3).normalize() }, uSunCol: { value: new THREE.Color(1, .9, .7) }, uFogSun: { value: new THREE.Color(1, .8, .5) },
  uFogH: { value: .05 }, uSnow: { value: 0 }, uWind: { value: 1 }, uPlayer: { value: new THREE.Vector3() }, uRim: { value: new THREE.Color(.5, .6, .8) }, uHit: { value: new THREE.Vector4(0, -99, 0, 0) }
}
export const HEAD = `uniform float uTime,uSnow,uWind,uFogH;uniform vec3 uSunDir,uSunCol,uFogSun,uPlayer,uRim;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.5+vn(p*2.03)*.25+vn(p*4.1)*.125+vn(p*8.2)*.0625;}
`
// —— 自定义雾：带高度衰减和朝向太阳的散射 ——
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif'
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogV=mvPosition.xyz;\n#endif'
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor;uniform float fogDensity;varying vec3 vFogV;
#ifndef HAS_HEAD
uniform vec3 uSunDir,uFogSun;uniform float uFogH;
#endif
#endif`
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
{vec3 wd=(vec4(vFogV,0.)*viewMatrix).xyz;float fd=length(vFogV);vec3 fdir=wd/max(fd,.001);float hy=cameraPosition.y+wd.y*.6;
float dens=fogDensity*mix(1.,exp(-max(hy,0.)*.12)*1.8,clamp(uFogH,0.,1.));float ff=1.-exp(-dens*dens*fd*fd);
vec3 fc=fogColor+uFogSun*pow(max(dot(fdir,uSunDir),0.),5.);gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,clamp(ff,0.,1.));}
#endif`
let uid = 0
export function patch(mat, o = {}) {
  const key = o.key || 'p' + uid++
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, G, o.uniforms || {})
    sh.vertexShader = '#define HAS_HEAD\n' + HEAD + 'varying vec3 vBind,vWPos;\n' + (o.vpars || '') + '\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.vnormal || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind=position;\n' + (o.vert || ''))
      .replace('#include <project_vertex>', `vec4 wp0=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp0=instanceMatrix*wp0;
#endif
wp0=modelMatrix*wp0;${o.world || ''}
vWPos=wp0.xyz;vec4 mvPosition=viewMatrix*wp0;gl_Position=projectionMatrix*mvPosition;`)
      .replace('#include <worldpos_vertex>', '#if defined(USE_ENVMAP)||defined(DISTANCE)||defined(USE_SHADOWMAP)||defined(USE_TRANSMISSION)\nvec4 worldPosition=wp0;\n#endif')
    if (!o.depth) sh.fragmentShader = '#define HAS_HEAD\n' + HEAD + 'varying vec3 vBind,vWPos;\n' + (o.fpars || '') + `
vec3 bumpN(vec3 n,float h,float s){vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,n),r2=cross(n,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*n-s*g);}
` + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.color || ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.rough || ''))
      .replace('#include <normal_fragment_begin>', (o.noFlip ? '#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;' : '#include <normal_fragment_begin>'))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.normal || ''))
      .replace('#include <opaque_fragment>', (o.light || '') + '\n#include <opaque_fragment>')
    if (!o.depth) { // bumpN 需要 vViewPosition，挪到其声明之后
      const f = sh.fragmentShader, i = f.indexOf('vec3 bumpN('), j = f.indexOf('\n', i), fn = f.slice(i, j)
      sh.fragmentShader = f.slice(0, i) + f.slice(j); sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vViewPosition;', 'varying vec3 vViewPosition;\n' + fn)
    }
    o.after?.(sh)
  }
  mat.customProgramCacheKey = () => key; mat.userData.patchKey = key
  return mat
}
const RIM = (k = 1) => `{vec3 V=normalize(vViewPosition);float fr=pow(1.-clamp(dot(normal,V),0.,1.),3.);vec3 wn=(vec4(normal,0.)*viewMatrix).xyz;outgoingLight+=uRim*fr*${k.toFixed(2)}*(.35+.65*max(wn.y,0.))*(.3+diffuseColor.rgb);}`
const PAT = {
  none: { color: '', bump: '' },
  plaid: { color: `{vec3 b=vBind*vec3(1.,1.,1.);float a=atan(b.x,b.z+.0001);float hx=abs(b.x)>.27?b.y*1.0+abs(b.x):a*.2;float hy=abs(b.x)>.27?(abs(b.x)-b.y)*1.:b.y;
float s1=smoothstep(.46,.5,abs(fract(hx*7.5)-.5)*2.*.5+.25),s2=smoothstep(.46,.5,abs(fract(hy*7.5)-.5)*2.*.5+.25);diffuseColor.rgb*=mix(1.,.24,s1*.62)*mix(1.,.24,s2*.62);
float t1=smoothstep(.03,.015,abs(fract(hx*7.5+.0)-.5)),t2=smoothstep(.03,.015,abs(fract(hy*7.5+.0)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.62,.35)*max(diffuseColor.r,.15),max(t1,t2)*.55);diffuseColor.rgb*=.9+.2*vn(vBind*220.);}`, bump: `normal=bumpN(normal,sin(vBind.x*900.)*sin(vBind.y*900.)*.0006+vn(vBind*28.)*.005,.8);` },
  knit: { color: `{float a=atan(vBind.x,vBind.z)*26.;float r=.5+.5*sin(a);float w=.5+.5*sin(vBind.y*420.+abs(fract(a/6.283)-.5)*7.);diffuseColor.rgb*=.55+.5*r*(.7+.3*w);}`, bump: `{float a=atan(vBind.x,vBind.z)*26.;normal=bumpN(normal,(sin(a)*.004+sin(vBind.y*420.+abs(fract(a/6.283)-.5)*7.)*.0016),1.1);}` },
  canvas: { color: `diffuseColor.rgb*=.82+.25*vn(vBind*vec3(300.,120.,300.))*vn(vBind*vec3(120.,300.,120.))+.18*vn(vBind*14.);`, bump: `normal=bumpN(normal,vn(vBind*vec3(260.,260.,260.))*.0012+vn(vBind*18.)*.008,.9);` },
  leather: { color: `diffuseColor.rgb*=.72+.4*vn(vBind*32.)+.12*vn(vBind*150.);`, bump: `normal=bumpN(normal,vn(vBind*140.)*.0016+vn(vBind*40.)*.003,1.);` },
  skin: { color: `diffuseColor.rgb*=.95+.08*vn(vBind*60.);`, bump: `normal=bumpN(normal,vn(vBind*190.)*.0007,.7);`, light: `{float w=clamp(dot(normalize((vec4(normal,0.)*viewMatrix).xyz),uSunDir)*.5+.5,0.,1.);outgoingLight+=diffuseColor.rgb*vec3(.32,.07,.03)*uSunCol*(1.-w)*w*1.2;}` },
  wood: { color: `{float g=vn(vBind*vec3(60.,7.,60.));diffuseColor.rgb*=.68+.5*g+.12*sin(vBind.y*30.+g*9.);}`, bump: `normal=bumpN(normal,vn(vBind*vec3(90.,9.,90.))*.003,1.);` },
  metal: { color: `diffuseColor.rgb*=.75+.35*vn(vBind*vec3(40.,190.,40.));`, bump: `normal=bumpN(normal,vn(vBind*70.)*.0012,.7);` },
  paint: { color: `{float w=smoothstep(.60,.72,fbm(vWPos*0.+vBind*7.));diffuseColor.rgb=mix(diffuseColor.rgb*(.9+.16*vn(vBind*9.)),vec3(.25,.13,.07),w*.7);}`, bump: `normal=bumpN(normal,vn(vBind*60.)*.0012,.6);` },
  feather: { color: `{vec2 q=vec2(atan(vBind.x,vBind.z)*9.,vBind.y*24.);float row=floor(q.y);q.x+=mod(row,2.)*.5;vec2 f=fract(q)-vec2(.5,.0);float e=length(vec2(f.x*1.15,(f.y-.95)*.95));float sc=smoothstep(1.0,.72,e)*smoothstep(.0,.25,f.y+.12);diffuseColor.rgb*=.62+.55*sc;diffuseColor.rgb*=.93+.12*sin(f.x*40.);}`, bump: `` }
}
// 角色、道具用标准材质；pattern 决定程序化纹理
export function stdMat(o = {}) {
  const p = PAT[o.pattern || 'none'], m = new (o.clear ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color: o.color || '#fff', roughness: o.rough ?? .75, metalness: o.metal || 0, vertexColors: !!o.vc, side: o.side || THREE.FrontSide, emissive: o.emissive || '#000', emissiveIntensity: o.ei ?? 1, envMapIntensity: o.env ?? 1, map: o.map || null })
  if (o.clear) { m.clearcoat = o.clear; m.clearcoatRoughness = .06 }
  return patch(m, { key: 'std_' + (o.pattern || 'none') + '_' + (o.rim ?? 1) + (o.snow ? 's' : '') + (o.clear ? 'c' : ''), color: p.color + (o.snow ? 'SNOWC' : '').replace('SNOWC', SNOW), normal: p.bump, light: (p.light || '') + RIM(o.rim ?? 1) })
}
export const SNOW = `{vec3 sn=(vec4(normalize(vNormal),0.)*viewMatrix).xyz;float sw=smoothstep(.35,.7,sn.y+vn(vWPos*3.)*.35-.15)*uSnow;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.93,1.),sw);}`
export function furMat(o = {}) {
  const u = { uLen: { value: o.len || .04 }, uDens: { value: o.dens || 95 }, uComb: { value: new THREE.Vector3(...(o.comb || [0, -1, -.25])) }, uCurl: { value: o.curl || 0 }, uThin: { value: o.thin ?? 1 } }
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.FrontSide, envMapIntensity: .9 })
  return patch(m, {
    key: 'fur', uniforms: u,
    vpars: 'attribute float aShell,aFur;varying float vShell,vFur;uniform float uLen;uniform vec3 uComb;',
    vert: `{vShell=aShell;vFur=aFur;vec3 nn=normalize(normal);vec3 cb=uComb-nn*dot(uComb,nn);float cl=.65+.7*vn(position*21.);transformed+=nn*uLen*aShell*aFur*cl;transformed+=cb*uLen*aShell*aShell*.75*aFur*cl;}`,
    fpars: 'varying float vShell,vFur;uniform float uDens,uCurl,uThin,uLen;uniform vec3 uComb;',
    color: `if(vFur<.03)discard;
{vec3 p=vBind*uDens+vec3(sin(vShell*6.+vBind.y*70.),0.,cos(vShell*5.+vBind.x*70.))*uCurl*vShell;vec3 ip=floor(p-.5);float md=9.;vec3 mh=vec3(0.);
for(int i=0;i<8;i++){vec3 c=ip+vec3(i&1,(i>>1)&1,(i>>2)&1);vec3 h=h33(c);vec3 dv=c+.15+.7*h-p;float dd=dot(dv,dv);if(dd<md){md=dd;mh=h;}}
float hl=.45+.55*mh.x;float rr=uThin*.62*(1.-.8*vShell/hl);if(vShell>hl||sqrt(md)>rr)discard;
diffuseColor.rgb*=mix(.38,1.22,pow(vShell,.8))*(.82+.36*mh.y);diffuseColor.rgb*=.85+.3*vn(vBind*19.);}`,
    normal: `normal=normalize(normal+(vec3(vn(vBind*uDens*.8),vn(vBind*uDens*.8+7.),vn(vBind*uDens*.8+13.))-.5)*.7);`,
    light: `{vec3 V=normalize(vViewPosition);float fr=pow(1.-clamp(dot(normal,V),0.,1.),2.5);vec3 ls=(viewMatrix*vec4(uSunDir,0.)).xyz;float bk=pow(clamp(dot(-V,ls)*.5+.5,0.,1.),2.);outgoingLight+=fr*vShell*(uRim*.5+uSunCol*bk*.9)*(.2+diffuseColor.rgb);}`
  })
}
export function canvasTex(w, h, fn, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x, w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = o.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t
}
export function eyeMat(o = {}) { // 眼球：球体 v 坐标从瞳孔中心向外
  const { iris = '#6a3d1c', iris2 = '#c98a3d', pupil = .16, size = .4, sclera = '#f6f1e6' } = o
  const t = canvasTex(256, 512, (x, w, h) => {
    x.fillStyle = sclera; x.fillRect(0, 0, w, h); const S = size * h
    const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, iris2); g.addColorStop(.75, iris); g.addColorStop(1, '#1a0e08'); x.fillStyle = g; x.fillRect(0, 0, w, S)
    for (let i = 0; i < 260; i++) { x.strokeStyle = Math.random() < .5 ? 'rgba(255,220,150,.22)' : 'rgba(30,10,0,.25)'; const X = Math.random() * w; x.beginPath(); x.moveTo(X, S * .3); x.lineTo(X + 4, S * (.6 + .35 * Math.random())); x.stroke() }
    x.fillStyle = '#070505'; x.fillRect(0, 0, w, pupil * h)
  })
  const m = new THREE.MeshPhysicalMaterial({ map: t, roughness: .25, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.1 }); return m
}
