# Maruti Suzuki 800 Type 3  ·  Studio 06 · MPI AC

Open **Studio.html** in desktop Chrome or Edge with WebGL 2 and hardware acceleration. It runs locally with the model, engine synthesiser, lights and road environment embedded. Initial mesh construction can take several seconds. Reload an older tab to pick up the new build.

Select **Rear** or add `#rear` to the viewer URL to start at the tailgate. The painted shoulders overlap the closed hatch slightly to conceal its two outer seams. The hatch remains a separate moving part. Use **Brake**, **Indicators** and **Reverse** to light the three chambers independently in Rear or Quarter. **Lights** sets the running lights. Compare the [three operating states](previews/RearLampModes.jpg) with the [lamp reference notes](engineering/LAMPS.md). Select either tail lamp in Components and adjust the spread to examine the separate lenses and housings.

## Inspect the reconstruction

Open **Vehicle inspector → Components → Body-in-white**. Use **Service dimensions** for the 41 spans on drawings 9-19 and 9-20. Green indicates a fitted service span within 0.5 mm. Orange flags a discrepancy under the symmetric registration. The positions are inferred. Choose **Underbody** for the view from below, **Transparent body** to see the mechanical layout through the car and **Drive path** for the crank, clutch, gearbox, differential and two front shafts.

The eight numbered inspections correspond to the supplied catalogue images. Choose **57A** to see the coil suspension or **60** for the bearings and drums. Move **Separation** to zero to assemble. Click geometry to identify it, then use **Isolate part** and **Back to assembly**. **Exploded vehicle → Individual parts** offsets the source meshes radially within the exploded groups. It is a spatial spread and does not enforce a service removal sequence. **Whole vehicle** restores the car.

The [audit](engineering/AUDIT.md) identifies the version, catalogue substitutions and estimated measurements. [Fit report](checks/RESULTS.md) covers limits. The supplied **Maruti 800 Owners Manual - Petrol.pdf** is the primary specification. The alternate catalogue numbers are research leads only.

## Present the model

Choose **Present** in the top bar for a nine-part walkthrough of the live model. The tour moves from the assembled car to an exploded view, a headlamp, a front fender, moving front suspension, the crash structure, the right-hand-drive cabin, the engine and the rear three-quarter view. Use **Space** for pause and resume, **←** or **→** for the previous or next chapter and **Esc** to return to the showroom. Click a progress segment to jump to its chapter. Orbit or zoom to pause for a closer inspection. On a phone, use the play icon and the on-screen transport controls.

## Inspect individual assemblies

In **Vehicle inspector**, select any of the 56 views under **Components**. The stacked-layers button jumps straight to **Exploded vehicle**. Drag **Separation** on assemblies that have removable layers. Bring the slider back to zero to see how the parts meet. Click **Fit** after zooming or panning to frame the selected part again. Drag underneath an isolated assembly to inspect its underside. Choose **Whole vehicle** or a camera in the bottom dock to return.

- For the headlamp, raise **Separation** and orbit around the back to see the bulb socket, dust boot, adjuster and connector.
- Choose **Front fender** to separate the outer wing, wheelhouse and repeater. Choose **Rear brake** to expose the shoes and return springs inside the drum.
- Choose **Suspension**, **Front suspension** or **Rear suspension**. Drag **Wheel travel** from −60 mm to +85 mm. The demonstrator applies equal displacement to the hubs. The speed-breaker test uses independent wheel inputs.
- Choose **Crash structure** to see the bumper beams, crush boxes, floor rails and sill connections. The test track's **Chassis** button exposes the structure and running gear during a drive or after a collision.

Use **Auto orbit** to rotate around the car or component hands-free. Dragging pauses the rotation. In **Access**, press a button or the corresponding highlighted region in the plan view to move a closure. **Open all** and **Close all** operate all six. The chevron minimises the inspector. Scroll inside the panel and swipe the camera dock on small screens.

## Inspect the car

Drag to orbit, right-drag to pan, scroll to zoom and double-click a part to focus. Press H to hide or show the controls. Left and right are from the seated driver's perspective. Choose **Cabin** for the dashboard or **Driver** for the seat view. The Access panel controls all four doors, the bonnet, tailgate, front windows and steering. Use **Fuel flap** to lift the small panel on the left rear quarter. The trim toggle adds side rub strips. Choose a paint swatch or use the colour picker. The Lights button illuminates the lamp materials.

**Engine** opens the bonnet. **F8D** shows an illustrative section with an RPM slider at 1/60 speed. Grid follows the model's patch boundaries and shows triangulated hardware where applicable. Clay removes material colour. Depth is a relative view-space depth pass centred on the focus point. Normal shows camera-space surface normals. Beams displays the deformable lattice.

### Dimensions and surface measurements

Choose **Dimensions**, then **Side**, **Front**, **Rear** or **Top**. These orthographic views hold rotation fixed for direct comparisons. The labels show the closed-body design dimensions, including wheelbase from the side and track width from either end. Use the stock, closed pose for reference comparisons.

Click two visible surfaces to sample their 3D positions, depth from the selected nominal plane and straight-line distance in millimetres. A third click begins another measurement. Esc clears the points. The first intersected triangle counts, including glass. Moveable parts should be set before picking. The readings describe this digital mesh. The displayed precision does not establish the accuracy of the real car.

The vehicle is 3335 × 1440 × 1405 mm to the nearest millimetre, excluding mirrors, with 2175 mm between the wheel centres. The 1215 mm front and 1200 mm rear tracks follow the MPI manual. Across both mirrors the model spans about 1644 mm. The model uses the later AC / MPFI front and rear details, steel wheels and right-hand-drive cabin, combining details from the post-1997 photographs and drawings. The side strips are present in the editable asset and hidden by default in the showroom.

## Test track

Choose a scenario, set launch speed and grip, then click **Launch**. Press **W** to accelerate, **S** to brake and reverse, **A** and **D** to steer, **Space** for the handbrake, **P** to pause, **C** to switch cameras and **R** to reset. Arrow keys and the on-screen controls work too. The driving demonstration automatically selects among five forward speed bands. Use **¼ speed** for close inspection. The centre and driver's side mirrors use separate rear-facing track views in Driver mode. These are simplified camera feeds and omit the vehicle itself.

| Scenario | What to try |
| --- | --- |
| Full-width impact | Launch at 50 km/h. Use Inspect impact and then Nose to look at the lamp lenses and windscreen. |
| Offset impact | Repeat at the same speed. Compare the loaded right corner, left headlamp, steering and yaw with the full-width run. |
| Speed breakers | Choose Wheelcam and 35 km/h. Repeat with 50%, 100% and 150% height. Changing the height resets the run. |
| Mirror strikes | Use Orbit and launch straight at 45 km/h. The two posts catch the left and then right mirrors. Try quarter speed. |
| Free drive | Start from rest with W. Compare braking and cornering as grip changes. |

### Inspect individual parts after a crash

Use **Test track → Launch**. Once damage appears, **Inspect parts** in the damage readout pauses the simulation and pulls out the first affected assembly. **Inspect impact** starts with the whole vehicle. Pick another part on the car or in the list. The list includes breakage, reported faults and parts with at least 2 mm of local mesh displacement.

**Pull out** moves a display copy up to 1 m. **Isolate** hides the car for a closer look. **Show original** toggles the intact mesh where available. **Max mesh shift** is the largest local vertex displacement from the original shape in this simulation. It excludes pull-out distance and wheel motion. Rigid translations can contribute, so the figure cannot establish material damage or repair cost. Broken mirrors are shown at their mounting location for inspection.

**Put back on car** or Escape returns to the damaged vehicle. **Resume drive** continues with the same damage. These controls leave the simulation and deformed GLB export intact.

**Inspect impact** pauses and hides obstacles. Drag in Orbit or Nose to inspect the damage, use Beams for the lattice, **Chassis** for the exposed running gear and rails, or choose **Save deformed GLB** for the static car in its current pose. Detached world debris is excluded. **Push panel** changes the cursor to apply a local impulse on click. Clicking the glass or a mirror can break it. Select Push panel again to orbit. **Repair** restores the car in place. **Reset** returns to the start. Switching to the showroom clears damage.

The suspension lane uses nominal heights of 75, 55, 93, 93, 54, 54 and 125 mm, with an isolated hump on each side and a final raised table. Wheel travel is signed displacement relative to the body. Positive indicates compression. Lift indicates unloaded tyres. Peak travel is the maximum absolute excursion. Vertical g is the sprung body's peak vertical acceleration excluding gravity.

### Audio

Click Audio to enable sound. Open **Engine sound** for volume, the [2002 800 recording by REVLIMITS](https://www.youtube.com/watch?v=ZDW1rQMD6eA), or local recording import. Select a supported audio or video file, choose a steady section, set its original engine RPM, preview with Listen and select Use loop. The decoded sample stays in memory for the session. Choose Synth to switch back. The default is synthesised three-cylinder sound with load, gear, suspension, tyre, glass and impact layers. The linked recording is not redistributed.

## Editable files

- **Type3.blend** opens in Blender 4.5 LTS. Select **00 | Rig → M800 | Controls** and expand **Object Properties → Custom Properties**. Use the seven opening sliders, wheel roll, steering, speedometer and lamp controls. Close the panels and centre the steering before applying **Separation**. The file contains 6,383 editable mesh objects with split normals, UVs and a packed HDR. Open **START HERE** in the text editor for a quick reference.
- **Type3.glb** holds 6,383 meshes with PBR materials, vertex shading and 8,751,628 triangles. Sixteen collections organise the body, cabin and mechanical systems. Import this file for portable animation clips.
- **Type3.obj** and **Type3.mtl** provide the static car with split normals, 6,383 named objects and 109 material definitions. Keep the two files together. Both OBJ exports and the Blender scene retain 4,250,872 quads and 249,884 triangles. Quads account for 94.45% of faces. Import grouped by object for panel editing. Positions are welded within individual parts.
- **Paint-UV.svg** locates 605 charts across 155 painted objects. Export a raster copy at 8192 × 8192 if you need a painting guide. Apply the artwork through the **Paint UV** map on the body paint in Blender. Other materials use local UVs. **Paint-UV.json** contains chart data, and **Type3-Assembly.json** records the source pivots, materials, linkages and part assignments.
- **Type3-mm.obj** uses engineering coordinates in millimetres. X points rearwards, Y to the driver's right, Z upwards. Use the same MTL. Its origin lies on the ground at the centre of the length and width. The surface probe and engineering CSV files use these axes.
- The rendering source uses millimetres. Type3.glb and Type3.obj use metres with +Y up, the nose towards −X and the driver's left towards +Z. The viewer supplies runtime movement, the illustrative cutaway, mirror views, damage, lights, track and sound.

### Assembly source map

| Source | Geometry and behaviour |
| --- | --- |
| `datums.mjs`, `monocoque.mjs`, `survey.js` | Service span fitting, stamped structure, reference overlay |
| `powertrain.mjs`, `services.mjs`, `fascia.mjs`, `figures.js` | Transverse drive, lines and harnesses, instrument panel, catalogue selections |
| `model.mjs` | Master dimensions, fitted surfaces, door and lid pivots, roof, pillars, glass, wipers, mirrors, wheels and powertrain |
| `wings.mjs` | Wing and quarter panel returns, rolled lips, wheel tubs, mounting rails, fasteners, fuel flap and side repeaters |
| `aprons.mjs` | Bumper faces and side wraps, intake throat, grille supports, plate stays and impact beams |
| `lamps.mjs`, `combination.mjs`, `rear-finish.mjs`, `rear-lining.mjs` | Headlamp and rear optics, bulbs, sockets, carriers, flanges and rear trim |
| `screen.mjs`, `side-finish.mjs`, `front-finish.mjs`, `relief.mjs` | Glazing and pillar transitions, window seals, body edges, recesses and detail surfaces |
| `bonnet.mjs`, `hatch-stays.mjs`, `filler.mjs` | Bonnet pressing and prop, articulated hatch supports, filler recess and hinged flap |
| `wheel-finish.mjs`, `motor-finish.mjs`, `interior-finish.mjs` | Wheel stamping, powertrain fittings and cabin trim |
| `paint-uv.mjs`, `export.mjs`, `blender/build.py` | Paint layout, shared animation hierarchy, model exports and native Blender scene |
| `chassis.mjs` | Rails and kick-ups, crush boxes, control arms, tie rods, driveshafts, trailing arms, rear beam, springs and telescoping dampers |
| `brakes.mjs` | Front discs, calipers and pads, rear drums, shoes and return springs |
| `accessory.mjs` | Fitted battery, terminals, mountings and leads |
| `cabin.mjs`, `fittings.mjs` | Right-hand-drive cabin, seats, armrests, map pockets, latches, trim and bellows |
| `solids.mjs` | Panel backs and edge walls, thickness control at tight radii, periodic seams and tube ends |
| `showcase.js`, `studio.css`, `index.html` | Presentation, line icons, inspector layout and controls |
| `assemble.js`, `parts.js`, `view.js` | Viewer assembly, part selection and rendering |
| `physics.mjs`, `damage.js`, `crash-skin.js`, `impact-inspector.js` | Driving, suspension and deformation in the interactive build |

### Pivots and motion

The following are nominal renderer pivots (X, up, left) in millimetres. Each ± pair uses the positive value for the left side. For individual GLB previews, play one 3.4-second clip at a time. The four doors, bonnet, tailgate and fuel flap have separate clips. **Turn left** coordinates the two front hubs with the steering wheel.

| Joint | Centre (x, y, z) | Motion |
| --- | --- | --- |
| Front L / R | −765, 815, ±661 | Front door hinges about Y |
| Rear L / R | 166, 815, ±661 | Rear door hinges about Y |
| Bonnet | −841, 894, 0 | Lift about Z |
| Tailgate | 1184, 1366, 0 | Lift about Z |
| Fuel flap | 1240, 754, 679 | Open about Y |
| Steer L / R | −1090, 260, ±607.5 | Front wheels steer about Y |
| Axle L / R | 1085, 260, ±600 | Rear wheel centres |
| Steering | −170, 824, −337 | Steering wheel about local X |
| Speedometer | −332, 875, −329 | Needle about local X |

### Geometry checks and limits

The earlier [body study](body-study/NOTES.md) covers the photo references, drawing alignment, 1,890 coordinates on 18 surfaces and 1,080 end-view rays. The 76 side-profile stations in `checks/outline.csv` have a mean absolute top-outline difference of 6.6 mm against image 10, reaching 48 mm near the rear. The same reference sheets guided the fit. They lack a calibrated metric depth scale and matching side passes. A physical scan or factory CAD would be needed to establish independent accuracy.

The static [solid audit](checks/solids.json) found 9,356 connected shells across 6,383 meshes. After positional welding within each mesh, the audit found no boundary edges, non-manifold edges, winding conflicts, collapsed triangles or zero-volume shells. All 249 spot checks on 83 parts reached the corresponding inside surface. [Asset validation](checks/asset-results.json) reported no glTF errors or warnings. The [component test](checks/component-results.json) exercises selection and suspension linkage movement. These tests cover digital geometry and selected poses. They cannot rule out self-intersections, contact between separate components or collisions during movement and deformation. Hidden details and gauges are estimates. The shared UV layout covers painted parts. Other materials may reuse coordinates.

The live renderer streams a 14 × 7 × 7 deformation field to the GPU. Glass and lens fracture paths follow CPU vertices. Pausing for inspection or export builds a full-resolution snapshot and can briefly delay the switch.

The model uses a 240 Hz plastic spring lattice and trilinear interpolation with additional panel buckling driven by local longitudinal compression. A separate chassis calculation integrates tyre slip, suspension, front-wheel drive, braking, yaw, roll and pitch. Impacts can bend wheels, reduce engine output, deform panels, crack or perforate lamp covers, break glass and shear mirrors. The damage thresholds, suspension rates, grip, vehicle mass distribution and engine response are estimates. Barriers use planar contact and body panels remain attached. It does not simulate full rollovers, sheet-metal tearing or validated occupant safety. High-energy impacts can produce visible intersections. Slow devices may run below real time.

Peak impact is the normal closing speed. Peak deformation is the largest single-axis plastic anchor displacement.

The 665 kg demonstration uses a torque curve estimated around [the reported five-speed output](https://www.team-bhp.com/forum/indian-car-scene/258652-maruti-800-tribute-car-put-india-wheels.html) of 62 Nm at 3000 rpm and 45 bhp at 6000 rpm. Page 50 supplies the first three recommended upper road speeds. The remaining envelopes, wheel torque approximation, shift timing and operating RPM are illustrative. Exact gear ratios and tooth profiles are unavailable. The 68.5 mm bore and 72 mm stroke are from the manual. The animated F8D section is a separate teaching model. The exported internals are static.

## Sources

- See [rear lamp references](engineering/LAMPS.md) for the later Type 3 optics and the distinction from earlier variants. The short bonnet stay uses the opening sequence on page 46 of the supplied manual. Additional under-bonnet references include the [five-speed restoration](https://www.vroomvroomrestoration.in/services/cars/2000-maruti-800.html) and [four-speed owner photographs](https://www.team-bhp.com/forum/test-drives-initial-ownership-reports/232263-perfect-city-car-rs-50-000-only-my-maruti-800-4-speed.html). Their pressings and equipment can differ from this MPI car.
- [2012 800 AC walkaround](https://www.youtube.com/watch?v=R_yiyrbPjd0&t=12s) and the supplied [Sketchfab AC preview by BHP3D, crediting REVOLZ MODDING](https://sketchfab.com/3d-models/maruti-800-ac-adcc7ff83891422d9f3dcaf55debc073). Only visual observations were used.
- The battery adapts **Car Battery** by [vinish.dev](https://vinish.dev/free-3d-models/car-parts), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Six components from the [source GLB](https://vinish-models.pages.dev/car-parts/car-battery.glb) were scaled for a [197 × 129 × 227 mm B20 envelope](https://battery4u.in/product-category/car-battery-price/maruti-suzuki-car-battery/maruti-800-car-battery/). The strap was removed, terminals repositioned, finishes and markings changed, and tray, bridge, clamps and leads added. Retain [the credit and modification notice](accessory-source/CREDITS.txt) when redistributing.
- The [Brembo Maruti 800 catalogue](https://www.bremboparts.com/europe/en/catalogue/maruti-800-0-8/000008562-1) supplies proxy dimensions for the solid 215 × 10 mm front disc with 86 mm centre and 180 mm rear drum braking diameter. The listing covers 1991–2006. Later AC casting details and clearances are estimated.
- [Maruti 800 brochure](https://autocatalogarchive.com/wp-content/uploads/2021/11/Suzuki-Maruti-800-2006-IN.pdf) and [800 AC specifications](https://www.carwale.com/maruti-suzuki-cars/800-2000-2008/ac/)
- [Owner's manual](https://manualzz.com/doc/65075829/maruti-suzuki-800-owner-s-manual) and [service manual](https://www.manualslib.com/manual/2075205/Maruti-Suzuki-Maruti-800.html)
- Photo references for the [front](https://www.carwale.com/used/banswara/maruti-suzuki-800/37d7hzmv/), [rear](https://www.carwale.com/used/sabarkantha/maruti-suzuki-800/m4b5z0ql/), [cabin](https://www.olx.in/item/cars-c84-used-maruti-suzuki-800-in-mudickal-marampilly-iid-1835475676) and [engine bay](https://www.cartrade.com/second-hand/tirupati/maruti-suzuki-800/aglhan2e/)
- CC0 lighting from Poly Haven, [Studio Small 08](https://polyhaven.com/a/studio_small_08) and [Derelict Airfield 01](https://polyhaven.com/a/derelict_airfield_01)

## Rebuild and verify

Use Node 22.12 or later and npm. Run the following inside the extracted directory.

```powershell
npm ci
node accessory-source/convert.mjs
node occlusion.mjs
node --max-old-space-size=5000 export.mjs
node build.cjs
node body-study/check.mjs
node engineering/validate.mjs
node engineering/sweeps.mjs
node engineering/units.cjs
node checks/solids.mjs
node verify.mjs
node checks/asset.cjs
node checks/topology.cjs
node checks/roundtrip.mjs
node checks/paint-uv.cjs
node checks/clearance.mjs
node checks/lamp-fit.mjs
node checks/rear-lining.mjs
node checks/stays.mjs
node checks/bonnet.mjs
node checks/filler-fit.mjs
node checks/tank-clearance.mjs
node checks/seam-audit.mjs
node checks/nose.mjs
node checks/rear-fit.mjs
node checks/side-check.mjs
node checks/cabin-fit.mjs
node checks/engine.mjs
node checks/running-check.mjs
node checks/suspension-check.mjs
node checks/toecheck.mjs
node checks/lock-clearance.mjs
node checks/kinematics.cjs
node checks/cabin-controls.cjs
node checks/present.cjs
node checks/components.cjs
node checks/rear.cjs
node checks/inspect.cjs
node checks/qa.cjs
node checks/impacts.cjs Barrier Offset Bumps Mirror
node checks/impact-review.cjs
node audio-work/qa.cjs
```

To recreate the Blender scene from the exported OBJ, MTL and assembly data, make sure Blender 4.5 is on your path. Run the following commands from the same directory. The first command replaces Type3.blend, so save any manual edits under a different name first.

```powershell
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/build.py -- .
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python blender/check.py -- .
```

The browser checks need Chrome. The optional checks/study.cjs and body-study/measure.mjs scripts need the user's original clipboard images. The measured CSV files are included. The development entry point index.html uses studio.js generated by build.cjs. The embedded Studio.html works independently. Three.js and Helvetiker notices accompany the source.
