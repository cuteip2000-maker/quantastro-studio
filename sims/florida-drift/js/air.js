// Air and light shared by every scene: sun through drifting gaps in the cloud cover, and weathering of large
// plain surfaces. Both work from the world position, so all materials agree on where a shadow falls.
const WORLD_POS = 'cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz';
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\(([^;]*)\);/, m => `${m}
 { vec2 cq=(${WORLD_POS}).xz*.027; float cv=sin(cq.x+1.7*sin(cq.y*.7+.4))+sin(cq.y*1.3+1.9*sin(cq.x*.6+2.))+.5*sin(cq.x*2.7+cq.y*2.1+sin(cq.y*3.)); directLight.color*=mix(.34,1.,smoothstep(-1.25,-.35,cv)); }`);
const WEATHER = `float wh3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float wn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(wh3(i),wh3(i+vec3(1,0,0)),f.x),mix(wh3(i+vec3(0,1,0)),wh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh3(i+vec3(0,0,1)),wh3(i+vec3(1,0,1)),f.x),mix(wh3(i+vec3(0,1,1)),wh3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n`;
// weather(): broad stains, streaks running down walls, dirt near the ground and (bump) a fine rough grain
function weather(mat, k = 1, bump = 0) {
  const prev = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { prev && prev.call(mat, s, r);
    s.fragmentShader = s.fragmentShader.replace('void main() {', WEATHER + 'void main() {').replace('#include <color_fragment>', `#include <color_fragment>
 { vec3 wp=${WORLD_POS}; float up=abs((vec4(normalize(vNormal),0.)*viewMatrix).y), wd=length(vViewPosition), nf=1.-smoothstep(25.,140.,wd);
   float a=wn3(wp*.045)*.6+wn3(wp*.21+7.)*.4, b=mix(.5,wn3(wp*1.7)*.6+wn3(wp*6.3)*.4,nf), st=mix(.5,wn3(vec3(wp.x*1.9,wp.y*.09,wp.z*1.9)),1.-smoothstep(60.,260.,wd));
   float wall=1.-smoothstep(.35,.75,up), m=1.+${k.toFixed(2)}*((a-.5)*.62+(b-.5)*.46+wall*(st-.5)*.34-wall*.34*exp(-max(wp.y,0.)*1.1)); diffuseColor.rgb*=clamp(m,.35,1.4); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.03,.98,.9),clamp((a-.45)*2.,0.,1.)*${k.toFixed(2)}); }`);
    if (bump) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { float wd=length(vViewPosition), fd=1.-smoothstep(12.,70.,wd); if(fd>0.){ vec3 wp=${WORLD_POS}; float h=(wn3(wp*3.1)*.5+wn3(wp*9.)*.32+wn3(wp*27.)*.18)*${bump.toFixed(3)}*fd; vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px); float dt=dot(px,r1); normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(h)*r1+dFdy(h)*r2)); } }`); };
  mat.customProgramCacheKey = () => 'weather' + k + bump + (prev ? prev.toString().length : ''); return mat;
}
weather(MAT.matte, .8, .03); weather(MAT.rough, 1, .07);
