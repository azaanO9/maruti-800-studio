# Studio 05.3 · verification record

The measurement checks cover the neutral MPI AC reconstruction and the poses described below. The reference drawings belong to the user. [Audit and source register](../engineering/AUDIT.md).

| Check | Result |
| --- | --- |
| Body envelope, length × width × height | 3334.99 × 1440.00 × 1404.88 mm excluding the mirrors. Round to 3335 × 1440 × 1405 mm. |
| Wheel centres | X −1090 and +1085 mm, 2175 mm wheelbase. Front track 1215 mm, rear 1200 mm. Hub height 260 mm. Sidewall size follows the manual's 145/70 R12 nominal class. Tread and effective radius are approximate. |
| [Spans](../engineering/dimensions.csv) | 39 of 41 constrained distances fit within 0.5 mm. A–b is 12.06 mm long and C–b 11.07 mm long. These residuals describe the fitted point network only. |
| [Neutral packaging](../engineering/fit.json) | Vertical sampling against bonnet skin, lining and reinforcing ribs found a minimum gap of 9.56 mm at the battery marking and 11.56 mm at the intake. The lowest fixed underbody surface sampled was 171 mm above ground. Flexible flaps reach 153.15 mm. |
| [Closures](../engineering/sweeps.json) | Seven opening fractions per side with the other panels closed. Sampled minimum skin separations of 3.256 mm between front doors and wings, 3.042 mm between rear doors and front doors, 3.918 mm between rear doors and quarters, 2.38 mm between bonnet and crowns. Liftgate skin vertices stayed outside the 15 mm search band of the quarters. |
| [Running gear](clearance.json) | 57 upper wheelhouse rays at each corner in three straight-ahead poses. Minimum gaps at rest of 84.33 mm front and 122.12 mm rear. At +85 mm they measured 19.06 mm and 37.12 mm. Rotors and drums centred radially on the four hubs. |
| [Motion](component-results.json) | The left front damper axis shortened from 495.51 to 429.31 mm for 70 mm vertical wheel travel with the upper endpoint fixed. The steering, CV and brake hose movements in the viewer use two-point bindings. |
| Cabin | Brake pedal centre 576 mm ahead of the driver cushion centre. Clutch, brake and accelerator centres at Y +215, +338 and +461 mm in the engineering frame. Reach is estimated. |
| [Mesh audit](solids.json) | 5,071 objects, 6,708 connected shells, 3,399,099 render vertices, 593 grid shells. Zero open boundaries, nonmanifold edges, collapsed triangles, inconsistent windings or zero-volume shells in the per-object audit. 261 of 261 inner-wall probes succeeded. |
| [glTF](asset-results.json) | 4,980,476 triangles, 16 top-level groups and 7 rotation clips. Khronos validator returned zero errors and warnings. [Independent reopen](roundtrip.json) confirms the dimensions and return of the joints to neutral. |
| [OBJ](topology.json) | 2,382,742 quads and 214,992 triangles. 91.72% quads by face count. 5,087,972 paired edges. The [unit check](../engineering/units.json) compared every vertex and normal, plus the face records of both OBJs. |
| [Rear view](rear.cjs) | Chrome opened at the rear, raised and closed the tailgate, switched the stop optics on and off with the lights and isolated both lamp assemblies with the spread set to 98%. |
| [Impact inspection](impact-review.cjs) | Full-width, offset and mirror scenarios in Chrome. Checked extraction, isolation, original mesh comparison, paused clock, return, resume and repair. The offset GLB passed glTF validation. |
| Crash update timing | On the development machine, 24 sampled deformation calls after a 50 km/h barrier launch averaged 329 ms in 05.1 and 12 ms in 05.2. Each sample followed four physics steps. Timings cover CPU deformation work only and exclude rendering, frame uploads and paused snapshots. |
| Browser | Components, service spans, individual isolation, spread and restoration, travel, inspection passes, open panels, steering, driving, impact export, right-hand-drive view and F8D section tested in Chrome. |

## Remaining limits

The model is an editable visual reconstruction. No laser scan, VIN-specific manufacturing drawings, measured joint tolerances, suspension hardpoint survey or crash-test data were available. Closed volumes and a small span residual do not establish manufacturing accuracy. These are sampled unsigned distances. They cannot rule out intersections between wiring, floor and trim, castings, clips, wheel or steering parts at full lock, or simultaneous door movement. A weld path, full kinematic constraint and interference solver are absent.

The F8D internals illustrate the crank, pistons, SOHC and valve train. The clutch, gear envelopes, differential, fuel system, harnesses, instruments and HVAC are simplified. Gear teeth, exact ratios, fluid passages, pin-level wiring, complete reverse idler and synchroniser mechanisms, and all fastener variants have not been established. Some panels are built from several closed patches. A class-A surface model and a production UV layout are absent.

The showroom and track use the same source geometry. The driving, deformation, damage and sound systems are demonstrations. The optional local recording importer is available. Default sound remains synthesised. Do not use this model to assess crashworthiness or specify repairs.

