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

// Retain the true reflector topology and its radial rings in the batches.
// The lit lamp follows the facets even when it fills the whole screen.
export function reflectorFinish(batches, optical) {
  for (const b of batches) {
    if (b.m !== optical) continue
    const g = b.mesh.geometry, p = g.attributes.position
    const dish = new p.constructor(new Float32Array(p.count * 2), 2)
    for (const {label,cols,rows,first} of b.members) {
      if (!label.endsWith('/ Scalloped reflector') || !rows || !cols) continue
      for (let k=0;k<2*cols*rows;k++) dish.setXY(first+k,(k%cols)/(cols-1),1+(Math.floor(k/cols)%rows)/(rows-1))
    }
    g.setAttribute('dishUV',dish)
  }
  optical.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute vec2 dishUV; varying vec2 bowl;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bowl = dishUV;')
    shader.fragmentShader = 'varying vec2 bowl;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float r = max(0.,bowl.y-1.);
      float phase = (6.2831853*15.)*bowl.x + .8*r;
      float glint = max(0.,dot(normal,normalize(vViewPosition)));
      float band = .5+.5*cos(phase+glint*3.);
      float ring = .5+.5*sin(25.13274*r+cos(phase)*.42);
      float hotspot = exp(-3.4*r*r);
      float rimAccent = 1.-smoothstep(0.,.087,abs(r-.923));
      float transmission = .048+.035*ring+.095*pow(glint,6.)+.65*band*band*(.61+.39*ring)+.94*hotspot+.21*rimAccent;
      float soften = max(smoothstep(1.4,4.3,length(vViewPosition)),smoothstep(.31,2.5,fwidth(phase)));
      vec3 glow = mix(transmission,.68+.2*transmission,soften)*mix(vec3(1.,.83,.62),vec3(1.),hotspot);
      totalEmissiveRadiance *= mix(vec3(1.),glow,step(.99,bowl.y));
      `)
  }
  optical.customProgramCacheKey=()=> 'scalloped-bowl'
}

// The bulb illuminates the stepped surface behind the lens. Model-space
// coordinates keep its centre fixed when the optical pack is pulled out.
// The incidence angle is computed from each physical prism's normal.
export function combinationFinish(batches) {
  const lamps = new Map([
    ['Rear stop', [602,739,38,34]],
    ['Stop optic', [602,739,38,34]],
    ['Turn reflector', [606,663,34,35]],
    ['Reversing parabola', [550,611,49,25]]
  ])
  for (const m of new Set(batches.map(b=>b.m))) {
    if(!lamps.has(m.name)) continue
    const [z,y,w,h] = lamps.get(m.name)
    m.onBeforeCompile = shader => {
      shader.vertexShader='varying vec2 localRay;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', `#include <begin_vertex>
        localRay = vec2(abs(position.z)-${z}.,position.y-${y}.);`)
      shader.fragmentShader='varying vec2 localRay;\n'+shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        vec2 region = localRay / vec2(${w}.,${h}.);
        float inc = max(0.,dot(normal,normalize(vViewPosition)));
        float footprint = 1. - smoothstep(.7,3.8,length(fwidth(localRay)));
        float facet = mix(.39, pow(inc,9.),footprint);
        float r2 = dot(region,region);
        float core = exp(-5.9*r2);
        float pool = exp(-1.05*r2);
        float energy = .045 + (1.25*core + .65*pool + .36)*(.18 + .94*facet);
        totalEmissiveRadiance *= energy;
        `).replace('#include <opaque_fragment>',`
        // The cavity absorbs the light that misses the silvered steps.
        outgoingLight *= mix(1.,.48+.81*facet,footprint);
        #include <opaque_fragment>`)
    }
    m.customProgramCacheKey=()=> 'rear-optic-'+m.name
  }
}
