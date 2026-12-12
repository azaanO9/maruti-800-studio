// Fine grain follows model coordinates, so it remains fixed on moving doors
// and wheel hubs. Filter the weave at a distance to avoid crawling pixels.
export function surfaceFinish(meshes) {
  const seen = new Set()
  for (let b of meshes) {
    let m = b.m
    if (seen.has(m)) continue
    seen.add(m)
    if (m.name === 'Tint') {
      m.forceSinglePass = true
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          float grazing = 1. - clamp(abs(dot(normalize(vViewPosition),normal)),.0,1.);
          float coat = pow(grazing, 2.8);
          diffuseColor.a = gl_FrontFacing ? (.31 + .56*coat) : (.22+.15*coat);
          outgoingLight = outgoingLight*(.91+.53*coat)+vec3(.066,.094,.113)*coat;
          #include <opaque_fragment>`,
        )
      }
      m.customProgramCacheKey = () => 'glazing'
      continue
    }
    const fabric = /Velour|Seat inserts|Door insert/.test(m.name)
    if (
      !fabric &&
      !/Warm grey textured vinyl|Rim grain|ABS|Tire|Basalt|Dash vinyl|Charcoal moulding/.test(m.name)
    )
      continue
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 shopPosition;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nshopPosition=position;',
        )
      shader.fragmentShader =
        'varying vec3 shopPosition;\n' +
        shader.fragmentShader.replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        vec3 posMM=shopPosition;
        float footprint=length(fwidth(posMM));
        float amp = 1.-smoothstep(.48,3.6,footprint);
        vec3 a=fract(floor(posMM*1.62)*vec3(.1016,.1329,.0973));
        a+=dot(a,a.yzx+31.71);
        vec3 speckle=fract((a.xxy+a.yzz)*a.zyx)-.5;
        normal=normalize(normal + speckle*amp*.098);
        diffuseColor.rgb*=1.+amp*.108*speckle.g;
        ${
          fabric
            ? `
        float twill=sin(3.14*posMM.z)*sin(3.14*(posMM.y-posMM.x));
        diffuseColor.rgb *= 1.+amp*.22*twill;
        `
            : ''
        }
      `,
        )
    }
    m.customProgramCacheKey = () => (fabric ? 'fabric' : 'injection')
  }
}
