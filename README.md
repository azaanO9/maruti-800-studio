# Maruti Suzuki 800 · Type 3

[**Open the 3D studio**](https://azaano9.github.io/maruti-800-studio/) · [**Download the complete ZIP**](https://github.com/azaanO9/maruti-800-studio/releases/download/v0.6.0/Maruti800-Studio06.zip) · [**Blender model**](https://github.com/azaanO9/maruti-800-studio/releases/download/v0.6.0/Type3.blend) · [**Animated GLB**](https://github.com/azaanO9/maruti-800-studio/releases/download/v0.6.0/Type3.glb)

A right-hand-drive Maruti 800 with an opening bonnet, four doors, tailgate and fuel flap. Inspect 56 assemblies, explore the F8D engine or take the car over the suspension test lane.

![Maruti 800 Type 3 in the studio](previews/Type3.jpg)

## Studio 06

[Open the rear view](https://azaano9.github.io/maruti-800-studio/#rear) and select **Brake**, **Indicators** or **Reverse**. The new [Type 3 rear lights](engineering/LAMPS.md) have a separate red stop chamber, clear circular indicator, shaped reverse lens and lower reflector. In **Components** select a tail lamp and drag **Separation** to inspect its internal pieces.

![Earlier assembly and the new lamp photographed from the same virtual camera](previews/RearLampComparison.jpg)
![Brake, indicator and reverse modes in the viewer](previews/RearLampModes.jpg)

The body has refitted windscreen edges, door seals and wheel arch returns. Raise the bonnet to see the stamped inner panel and moving prop. Lift the tailgate to follow the two telescoping stays. The fuel flap has its own hinge, filler cup and cap.

| [Engine and bonnet](previews/Engine.jpg) | [Right-hand-drive interior](previews/Interior.jpg) |
| --- | --- |
| ![Engine bay](previews/Engine.jpg) | ![Interior](previews/Interior.jpg) |
| [Running gear](previews/FrontWheel.jpg) | [Separated assemblies](previews/Exploded.jpg) |
| ![Wheel and hub](previews/FrontWheel.jpg) | ![Exploded view](previews/Exploded.jpg) |

## Work with the model

Extract the [release ZIP](https://github.com/azaanO9/maruti-800-studio/releases/tag/v0.6.0) and open **Studio.html** in desktop Chrome or Edge with WebGL 2 enabled. The viewer works offline. GitHub’s automatic source archive includes the viewer and scripts. The full release ZIP adds the large editable exports.

| File | Use |
| --- | --- |
| `Type3.blend` | Blender 4.5 LTS, 6,383 editable meshes, 4,250,872 quads, native materials and packed studio HDR. Select **M800 \| Controls → Object Properties → Custom Properties** to move parts. |
| `Type3.glb` | 16 collections, eight animation clips, PBR materials and vertex shading. Y up, metres. |
| `Type3.obj`, `Type3-mm.obj` | Static, 94.45% quad faces. Metres with Y up or millimetres with Z up. Keep `Type3.mtl` next to either file. |
| `Paint-UV.svg`, `Paint-UV.json` | Shared body paint layout at 8192 px. Use the SVG as a guide for liveries. |

[Launch a test impact](https://azaano9.github.io/maruti-800-studio/#impact), then select **Inspect parts**. Pull out the damaged part, isolate it and compare it with the original. **Put back on car** preserves the damage. **Repair** clears it.

## Source and verification

Use Node.js 22.12 or later. Run `npm ci`, then `node build.cjs` to rebuild the offline viewer. Run `node --max-old-space-size=5000 export.mjs` for the editable exports. Follow the [guide](GUIDE.md#rebuild-and-verify) for the Blender build, lighting bake and tests. Run `node pages.cjs` to refresh the GitHub Pages files in `docs/`.

The assembled model measures 3,335 × 1,440 × 1,405 mm excluding mirrors, with a 2,175 mm wheelbase. This independent reconstruction uses photographs, diagrams and the owner's manual. Internal details are partly estimated. Audio is synthesised by default and the impact model is illustrative. See the [reference audit](engineering/AUDIT.md) and [test results](checks/RESULTS.md).

Anyone may download and use the project. Third-party assets retain their own terms. See the [battery credit and modifications](accessory-source/CREDITS.txt), [Three.js licence](Three-LICENSE.txt), [font licence](Font-LICENSE.txt) and [other sources](GUIDE.md#sources). This project has no manufacturer affiliation.
