# Type 3 rear combination lamps

![Original Studio assembly and rebuilt assembly](../previews/RearLampComparison.jpg)

## Which lamp is fitted?

The references span more than one production series. The [Lumax lighting catalogue, printed page 22](https://www.lumaxworld.in/aftermarket/downloads/lumax-catlouge.pdf#page=24) separates the 1997–2005 T2 from the 2005–2014 T3. The T3 entries are 029-RCU-NL and 029-RCU-NR. The older drawing in the supplied owner's manual and the earlier rear-view renders show a different optical layout. The project uses the later exterior with the right-hand-drive, five-speed AC mechanical study.

I used the [K D Type 3 replacement lamp photos](https://kdcarpartshub.com/products/k-d-tail-light-back-light-assembly-for-maruti-800-type-3-2005-2014) and [right-hand lamp listing](https://www.partsbigboss.in/tail-lamp-assembly-maruti-800-type-3-rhs-lt.html) for the lens divisions, perimeter, screw positions and side return. The fitted-car photos informed the relationship between hatch, quarter and bumper. Replacement parts can differ from factory fit. The catalogue identifies a family of parts and supplies no calibrated lens surface.

## Geometry

The [combination unit](../combination.mjs) has a curved red casing, a tapered upper stop chamber, a circular clear indicator with an amber bulb, a wide shaped reverse lens and a narrow lower reflector between two screw pockets. Modelled ribs, prisms, reflectors and sockets can be separated from the carrier. [The hatch lining](../rear-lining.mjs) sits behind the opening and covers the inboard mounting flange. No lamp photographs are mapped onto the car.

| Assembled model feature | Projected width × height |
| --- | --- |
| Lens envelope | 210.6 × 237.7 mm |
| Circular indicator | 86.7 × 86.8 mm |
| Reverse lens | 146.0 × 65.9 mm |
| Lower reflector | 133.4 × 26.2 mm |

These are [mesh measurements](../checks/lamp-fit.json) taken after fitting the transverse curvature. They describe the reconstruction only. Prism pitch, wall thickness, optical output and the hidden construction are estimates.

## Inspect

Choose **Rear** or **Quarter** and try **Brake**, **Indicators** and **Reverse**. In **Components**, select a rear lamp and raise **Separation**. The [fit check](../checks/lamp-fit.mjs) checks the projected proportions and four key sightlines in each assembly, plus 152 samples per side. The [browser test](../checks/rear.cjs) checks both assemblies, lit states, indicator flashing and the hatch cycle.

![Brake, amber indicator and reverse illumination](../previews/RearLampModes.jpg)
