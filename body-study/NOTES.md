# Maruti 800 Type 3 body study · Studio 04

The model follows the late Indian AC body seen in the [2012 walkaround](https://www.youtube.com/watch?v=R_yiyrbPjd0). The requested 1997 onwards period spans more than one front and rear treatment. The [Team-BHP visual history](https://www.team-bhp.com/forum/indian-car-scene/258652-maruti-800-tribute-car-put-india-wheels.html) helped distinguish the facelifts.

## Shape evidence

| Evidence | Observations applied to the model |
| --- | --- |
| [Walkaround at 12–18 s](https://www.youtube.com/watch?v=R_yiyrbPjd0&t=12s) and [Jammu AC BS III car](https://www.gaadibazaar.in/buy-used-maruti-suzuki-800-2000-2008-ac-bs-iii-for-sale-in-jammu-1684849116733-1) | Curved bonnet lip, low black mesh grille, rounded rectangular H4 reflector with a relieved inboard corner, offset pilot lamp and horizontal flutes outboard. |
| [Walkaround at 22–26 s](https://www.youtube.com/watch?v=R_yiyrbPjd0&t=22s) and [55 s](https://www.youtube.com/watch?v=R_yiyrbPjd0&t=55s) | Gentle return into the front wing, small oval repeaters, curved front shutline, a rear door cut following the flatter rear wheel opening, filler flap and bumper ends. |
| [Walkaround at 36–45 s](https://www.youtube.com/watch?v=R_yiyrbPjd0&t=36s), [CarDekho rear photo](https://images10.gaadi.com/usedcar_image/4623592/original/processed_293d8f6480000f1c5f8eec82b73d7d0f.jpg) and [CarWale rear photo](https://imgd.aeplcdn.com/640X480/image/used/5de82tlpto77.jpg?fit=true&qp=80) | Red wraparound combination lamps, lower clear band, circular optic and a shallow pressed ledge under the two badges. The fuel filler is on the left. |
| [Additional 800 AC model supplied by the user](https://sketchfab.com/3d-models/maruti-800-ac-adcc7ff83891422d9f3dcaf55debc073) | The BHP3D preview, credited to REVOLZ MODDING, informed the lamp and lower intake profiles visually. No mesh or texture was imported from the preview. |

## Assembly references

The [Brembo catalogue for the 1991–2006 Maruti 800](https://www.bremboparts.com/europe/en/catalogue/maruti-800-0-8/000008562-1) informed the solid front disc diameter and thickness (215 × 10 mm), centre diameter (86 mm) and rear braking surface diameter (180 mm). The model uses these as proxies. Castings, fixings and fit to the later AC variant are estimates.

The battery incorporates six parts from [Car Battery by vinish.dev](https://vinish.dev/free-3d-models/car-parts), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [original GLB](https://vinish-models.pages.dev/car-parts/car-battery.glb) was adapted to a [197 × 129 × 227 mm B20 replacement size](https://battery4u.in/product-category/car-battery-price/maruti-suzuki-car-battery/maruti-800-car-battery/). The carry strap was removed and the posts moved under insulated covers. The assembly adds finishes, markings, tray, brackets, hold-down bridge, clamps and cables. Preserve [the source and modification notice](../accessory-source/CREDITS.txt).

## Measurement method

The user's sheets specify the nominal body dimensions. Length is 3335 mm, width excluding mirrors is 1440 mm, height is 1405 mm and axle spacing is 2175 mm. In the closed model, x increases from front to rear, y increases upwards from ground level and z increases outwards on the left. The wheel centres use the front and rear tracks of 1225 and 1220 mm from sheet 9. Sheet 11 lists 1215 and 1200 mm. The closed geometry measures 3334.99 × 1440.00 × 1404.88 mm from vertex extrema, expanding to about 1644.15 mm wide with mirrors. These decimals describe the digital model.

1. The side sheet `db1a3421` spans approximately 1136 pixels in length and 487 pixels in height. Scale each axis independently. Test a seven-pixel vertical median against the two adjacent bands to locate dark edges. `side-features.csv` starts each row with height in millimetres followed by candidate x coordinates. The candidates include trim, wheel details and panel edges.
2. At 36 height stations in the end sheet `32248d20`, sample five rows on each side. Median the two-sided silhouettes and scale to a 720 mm nominal half-width. In the depth/normal/clay composite `be02b41d`, take paired 3 × 3 median samples at eight lateral offsets per end after masking the dark background. `end-sections.csv` records the two sets of 36 rows. Columns beginning `z_code` store grayscale image intensity, with the offset in millimetres in the column name. Blank cells fall outside usable pixels. Brightness in the front and rear passes has different ranges.
3. Use depth falloff, normal transitions, clay highlights and photo observations to choose the curvature of the panels. Fit smooth cubic sections for the shoulder, door boundaries, roof roll and tailgate. Different superellipse profiles define the two wheel openings. Apply a smooth transverse correction to adjoining moving parts in the assembled pose. Reproject the adjusted model and compare against the same sheets.
4. `previous.csv` and `fit.csv` give the previous and current sheet comparisons. The half-width test uses 27 heights from 460–900 and 1110–1380 mm to avoid the tyres and mirrors. At each station it compares the average front and rear sheet half-width against the widest model vertex within 2 mm of that height, excluding mirrors. The seam test compares the midpoint between the two model edges with the matching dark edge in the side image.

| Mean absolute difference from the fitted drawing | Samples | Previous | Current |
| --- | ---: | ---: | ---: |
| Half-width | 27 | 29.8 mm | 3.4 mm |
| Front wing to front door | 8 | 42.5 mm | 2.5 mm |
| Front door to rear door | 8 | 5.9 mm | 0.2 mm |
| Rear door to quarter panel | 5 | 12.6 mm | 4.3 mm |

These are in-sample drawing residuals. One reference pixel represents approximately 3 mm. The depth composite lacks a metric depth scale, camera calibration and matched side passes. Photographs, video frames and these residuals cannot establish physical tolerances. The body is a reconstruction with estimated local relief. An independent scan or calibrated physical measurements would be needed to check the surfaces against a particular car.

## Panel coordinates

`model-sections.csv` samples 18 model surfaces, including door skins, wings, pillars, upper, lower and side bumper patches, bonnet, roof and tailgate. The file includes 1,890 positions. Each surface has five sections of 21 points. Section and station are the normalised surface parameters. The last column measures the signed displacement along the listed axis from the chord between the section endpoints at that parameter. For an apron this includes the wrap around the corner. It does not measure material thickness. At the central cross-sections the reconstructed bonnet rises about 17.5 mm, the tailgate projects about 24.7 mm and the roof rises 36 mm above their respective chords.

## Orthographic depth check

`depth-check.csv` pairs the raw image codes with depths measured by intersecting the assembled triangles along x. Each end has 36 heights and 15 lateral positions, including the centre and seven mirrored pairs. The image code is shared by the two sides. Model rays run independently from x = −1667.5 mm at the front and x = +1667.5 mm at the rear. The first hit includes transparent glass and lenses. Blank depth means the ray missed the model. A blank code means the reference sample was masked. Of 1080 rays, 920 hit a surface.

At a height of 850 mm, the bonnet falls back from 400.76 mm on centre to 468.87 mm at z = +500 mm. The reference fades from 198 to 187. On the rear at the same stations, the tailgate falls back from 76.59 mm to 98.64 mm as the code falls from 189 to 182. Other stations disagree. At 620 mm height the centre ray strikes a grille support rib at 108.50 mm. The ray at z = +500 mm reaches the lens at 90.47 mm. The support sits 18.03 mm farther back although the centre code is brighter. Most of the 12 rays that have a code but miss the mesh pass near the mirror outlines. The composite and 3D model differ in small details and registration. The image codes support qualitative comparisons only.

## Inside surfaces and joints

The [assembly map and pivot table](../GUIDE.md#assembly-source-map) identify the editable modules and the 12 named pivots. Studio 04 adds wing and quarter returns, hemmed openings, liners and mounting hardware. The bumper ends and intake have inside walls, mounts and reinforcement beams. Lamp covers sit over separate optics, light sources, sockets and housings. The frame rails, suspension, steering links, brakes, battery mount and interior fittings remain separable. The GLB contains clips for the four doors, bonnet, tailgate and coupled steering. The browser supplies the moving suspension and damage.

`solids.mjs` preserves the fitted exterior and constructs an inner layer and edge walls for each open grid. It joins periodic edges and closes tube ends. Near tight bends it smooths the offset direction locally while maintaining the distance between paired vertices.

| Selected digital parts | Nominal paired offset |
| --- | ---: |
| Roof | 0.84 mm |
| Bonnet, wings, door skins and rear quarters | 0.85 mm |
| Flared edge | 0.88 mm |
| Tailgate | 1.05 mm |
| Door returns and arch hems | 1.10 mm |
| Wheel tubs | 2.00 mm |
| Bumper shells and intake | 3.50 mm |
| Safety glass | 3.90 mm |
| Headlamp cover | 2.10 mm |
| Amber front cover | 2.00 mm |
| Rear prismatic cover | 1.80 mm |
| Side repeater cover | 0.70 mm |

### Static checks

- [Solid audit](../checks/solids.json) checked 4,026 meshes individually, welding positions within 0.0003 mm. It found 2,086,612 welded positions, 6,228,204 edges and 5,657 connected shells. Boundary edges, non-manifold edges, inconsistent winding, flat or collapsed triangles, negative volumes and volumes below the 0.000001 mm³ threshold all counted zero.
- In 473 grid shells, 714,829 paired offsets ranged from 0.55 to 56.2 mm. The largest belongs to a brake caliper bridge. The largest paired length error was below 0.000084 mm. At 274 tight-radius vertices, the projection along the exterior normal fell below 75% of the paired distance, with a minimum near 43%. All offsets pointed inward. Normal thickness can therefore be smaller than the nominal offset.
- Projected triangle area remained positive throughout the linear sweep between the two layers for 1,354,632 triangle pairs. The minimum projected area ratio was about 0.19. Three inward rays on each of 87 selected parts all hit the corresponding inner surface. These local tests do not establish freedom from self-intersections, interference between parts, or dynamic clearance. No factory gauges were measured.
- [Export checks](../checks/asset-results.json) reported 4,152,136 GLB triangles with zero validator errors and warnings. The OBJ preserves 1,994,286 quads and 163,564 triangles in 4,026 objects. [Component checks](../checks/component-results.json) cover 35 selections including whole-car views. Raising the front-left hub by 70 mm shortened the tested link from 511.65 to 443.65 mm while its upper anchor remained at (−981, 774, 497) mm. This verifies movement in one pose. It does not establish real spring rates or impact behaviour.

## Reproduction

With project dependencies installed, run the following commands in the project directory. The first command expects the original user JPEGs with their clipboard filenames. The saved tables let the other commands run without the source images.

```powershell
node body-study/measure.mjs "folder-containing-the-reference-jpegs"
node body-study/compare.mjs
node body-study/depth-check.mjs
node body-study/sections.mjs
node body-study/check.mjs
node checks/solids.mjs
```

The [build sequence](../GUIDE.md#rebuild-and-verify) also lists battery conversion, shading, exports, packaging, browser checks and asset validation.
