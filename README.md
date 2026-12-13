# Maruti Suzuki 800 · Type 3

**[Launch the interactive 3D studio](https://azaano9.github.io/maruti-800-studio/)** · [Watch the 86-second trailer](https://azaano9.github.io/maruti-800-studio/trailer/)

**[Download Studio 05.2 with the editable models (ZIP)](https://github.com/azaanO9/maruti-800-studio/releases/latest/download/Maruti800-Studio05.zip)** · [Release notes](https://github.com/azaanO9/maruti-800-studio/releases/latest) · [User guide](GUIDE.md)

Explore a right-hand-drive Maruti 800 in a 3D showroom in your browser. Open the doors, lift the bonnet, inspect the F8D engine or take the car around a test track.

![Studio 05 exterior, right-hand-drive cabin and engine bay](Studio05-Views.jpg)

## Crash inspection

[Open the test track](https://azaano9.github.io/maruti-800-studio/#impact) and select **Launch**. After the collision, choose **Inspect parts**. Pull a damaged assembly away from the vehicle, isolate it or compare its shape with the original. **Put back on car** preserves the damage. **Repair** clears it.

![Inspecting a pulled-out bonnet after a barrier impact](previews/ImpactInspection.jpg)

Studio 05.2 moves live body deformation to the GPU. Pausing for inspection and export produces a detailed CPU snapshot. Timing and limitations are in the [verification record](checks/RESULTS.md).

[Inspect the updated rear view](https://azaano9.github.io/maruti-800-studio/#rear) · [See the tail lamp up close](previews/RearLampDetail.jpg)

Studio 05.1 refines the rear door and tailgate seams, reshapes the wheel arch returns and separates the red stop lenses from the clear reversing strips. The trailer shows the original Studio 05 build.

## Use the viewer offline

1. Download the complete ZIP above and extract it.
2. Open **Studio.html** in desktop Chrome or Edge with hardware acceleration enabled. No account, installation or server is required.
3. Select **Present** for a guided tour. In **Components**, choose an assembly, move the separation slider and select a part to isolate it. Choose **Test track** to try the speed breakers and impact scenarios.

GitHub’s **Code → Download ZIP** includes the offline viewer and source. The **complete release** also includes the large editable exports.

| File | Contents |
| --- | --- |
| `Studio.html` | Standalone interactive viewer with 56 inspection views |
| `Type3.glb` | Animated model with 16 collections and seven clips, Y up, metres |
| `Type3-mm.obj` | Editable mesh, Z up, millimetres |
| `Type3.obj` | Editable mesh, Y up, metres |
| `Type3.mtl` | Materials for both OBJ files. Keep it beside the OBJ when importing. |

![Body dimensions, suspension, rear axle and instrument panel](Studio05-Assemblies.jpg)

## Rebuild or inspect the model

With Node.js 22.12 or later, run `npm ci` followed by `node build.cjs` to rebuild the viewer. Run `node export.mjs` to generate the model files. See the [build and test steps](GUIDE.md#rebuild-and-verify), [reference audit](engineering/AUDIT.md) and [validation results](checks/RESULTS.md).

The reconstruction uses the 3,335 × 1,440 × 1,405 mm body envelope and a 2,175 mm wheelbase. Some mechanical and internal geometry is estimated. Audio is synthesised by default. The driving and impact demonstrations are illustrative and unsuitable for safety analysis.

## Use and credits

Anyone may download and use this project. Third-party assets remain subject to their own terms. See the [battery attribution and modifications](accessory-source/CREDITS.txt), [Three.js licence](Three-LICENSE.txt), [font licence](Font-LICENSE.txt) and [guide](GUIDE.md) for credits and references. This is an independent reconstruction with no manufacturer affiliation.


## GitHub Pages

The live preview is served from `docs/` on `main`. After rebuilding the viewer, run `node pages.cjs` to regenerate the web entry point and script from `Studio.html`. The trailer page and its media live in `docs/trailer/`.
