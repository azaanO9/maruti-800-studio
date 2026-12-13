import * as T from 'three'

// The solver stores XYZ displacements in a 14 x 7 x 7 lattice, Z fastest.
// A linearly filtered volume performs the same eight-corner interpolation as
// the CPU snapshot. Values in the texture are millimetres, local to the car.
const data = new Uint16Array(14 * 7 * 7 * 4)
const field = new T.Data3DTexture(data, 7, 7, 14)
field.type = T.HalfFloatType
field.minFilter = field.magFilter = T.LinearFilter
field.needsUpdate = true
const live = { value: false }
const roots = [new T.Vector4(0, 0, 0, 0)]
const code = `
attribute vec4 impactBind;
uniform bool impactLive;
uniform highp sampler3D impactField;
uniform vec4 impactRoots[32];
vec3 bendPanel(vec3 pos) {
  if (!impactLive || impactBind.w == 0.) return pos;
  vec4 root = impactRoots[int(impactBind.w * 65535. + .5)];
  vec3 p = pos + root.xyz;
  vec3 d = texture(impactField, impactBind.xyz).xyz;
  float x = abs(p.x);
  if (x < 855.) return pos + d;
  float h = sign(p.x);
  float rail = texture(impactField, vec3(impactBind.x, 1.5/7., h < 0. ? .5/14. : 13.5/14.)).x;
  float compression = clamp(-h * rail, 0., 580.);
  if (compression <= 7.) return pos + d;
  float severity = min(1., (compression - 7.) / 258.);
  if (root.w == 1. && x > 1109. && x < 1371.) {
    float t = (x - 1109.) / 261.5;
    d.yz += vec2(27.,16.*sign(p.z))*sin(3.14159265*t)*sin(25.1327412*t)*severity;
  } else if (root.w >= 2.) {
    float t = max(0., 1. - p.z*p.z/(238.*238.));
    d.x += h * severity * (root.w + (.38*(362.-p.y)+56.)*t);
    d.y -= severity*(11.+15.*t);
  } else if (p.y > 407.) {
    float upper = clamp((p.y-460.)/217.,0.,1.);
    float buckle = min(1.,abs(d.x)/106.);
    if (h < 0.) {
      float u = clamp((x-910.)/637.,0.,1.);
      float rise = clamp((p.y-603.)/101.,0.,1.);
      float wing = clamp((abs(p.z)-501.)/112.,0.,1.);
      d.x += compression*.244*u*u*upper;
      float skew = u-.675-.00015*p.z-.074*sin(p.z*.0101);
      float phase = max(0.,1.-abs(skew)*(skew>0. ? 3.5 : 1.87));
      float fold = pow(phase,1.3)*min(1.,u*4.)*min(1.,(1.-u)*8.);
      float loft = .53*sqrt(540.*max(0.,compression*.365-8.))*rise;
      d.y += loft*(fold+.08*u)*(1.-.53*wing);
      d.z += sign(p.z)*wing*severity*(22.*sin(9.*u)+24.*phase+7.*sin(33.*u+p.y*.014))*rise;
    }
    d.y += buckle*(.38+.62*upper)*(17.*sin(.029*p.x+.009*p.z)+8.*sin(.059*p.x+.014*p.z));
    if(p.y<530.) d.x += h*buckle*(5.*sin(.022*p.z+.028*p.y)+.068*(p.y-448.));
  }
  return pos+d;
}
`
const patched = new WeakSet()
export function bindMaterial(m) {
  if (patched.has(m)) return
  patched.add(m)
  const prior = m.onBeforeCompile,
    key = m.customProgramCacheKey()
  m.defaultAttributeValues = { ...m.defaultAttributeValues, impactBind: [0, 0, 0, 0] }
  m.customProgramCacheKey = () => key + '-impact'
  m.onBeforeCompile = function (shader, renderer) {
    prior.call(this, shader, renderer)
    shader.uniforms.impactField = { value: field }
    shader.uniforms.impactLive = live
    shader.uniforms.impactRoots = { value: roots }
    shader.vertexShader =
      code +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed = bendPanel(transformed);',
      )
    // Use bent triangle slopes during motion. Snapshot normals are smoothed on the CPU.
    if (m.isMeshStandardMaterial)
      shader.fragmentShader =
        'uniform bool impactLive;\n' +
        shader.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          `#include <normal_fragment_begin>
        if (impactLive) {
          vec3 slope = cross(dFdx(vViewPosition), dFdy(vViewPosition));
          if(dot(slope,slope)>1.e-22) normal=normalize(mix(normal, normalize(slope), .68));
        }`,
        )
  }
}

export function installSkin(batches) {
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })
  bindMaterial(depth)
  for (const b of batches) {
    // Fracture ribbons follow the actual glass vertices on the CPU.
    if (!b.weights || b.columns || b.part.startsWith('mirror')) continue
    const { mesh, weights: w, part, unit } = b
    const type = part.startsWith('plate') ? (part.endsWith('-mount') ? 32 : 68) : unit === 'structure' ? 1 : 0
    const p = mesh.parent.position,
      root = new T.Vector4(p.x, p.y, p.z, type)
    let id = roots.findIndex((x, i) => i && x.equals(root))
    if (id < 0) id = roots.push(root) - 1
    if (id >= 32) throw Error('Too many deformation groups')
    const bind = new Uint16Array(w.length)
    for (let i = 0; i < w.length; i += 4) {
      const n = w[i] / 3
      bind[i] = Math.round((((n % 7) + w[i + 3] + 0.5) * 65535) / 7)
      bind[i + 1] = Math.round((((Math.floor(n / 7) % 7) + w[i + 2] + 0.5) * 65535) / 7)
      bind[i + 2] = Math.round(((Math.floor(n / 49) + w[i + 1] + 0.5) * 65535) / 14)
      bind[i + 3] = id
    }
    mesh.geometry.setAttribute('impactBind', new T.BufferAttribute(bind, 4, true))
    mesh.customDepthMaterial = depth
    bindMaterial(b.m)
    b.gpu = true
  }
  while (roots.length < 32) roots.push(roots[0])
}
export function streamSkin(delta, on) {
  live.value = on
  if (!on) return
  for (let i = 0, j = 0; i < delta.length; i += 3, j += 4) {
    data[j] = T.DataUtils.toHalfFloat(delta[i])
    data[j + 1] = T.DataUtils.toHalfFloat(delta[i + 1])
    data[j + 2] = T.DataUtils.toHalfFloat(delta[i + 2])
  }
  field.needsUpdate = true
}
