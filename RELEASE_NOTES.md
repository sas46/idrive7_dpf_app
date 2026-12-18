# DPF/OPF Monitor v0.2.2

DPF Monitor is now **DPF/OPF Monitor**. The new icon shows both filters. The package ID is unchanged, so existing installations can update in place.

### What's new

- **Raw Live Data** — Use the top-left button to cycle through DPF, EGR and Glow plugs on diesel, or OPF, Combustion, VANOS, Air / Turbo and Ignition on petrol.
- **EGR** — The coolant reading now shows engine coolant from CDS. The separate EGR cooler signal (49A3) returned implausible values on a cold engine. It is now requested and displayed as raw bytes only in the EGR diagnostic table.
- **Glow plugs** — The cylinder head stays visible during temporary signal loss. Missing readings appear as dashes.
- **Ignition and VANOS** — Reduced animation memory use and frame rate. The app releases cached graphics when you leave the view.
- **Languages and documentation** — Updated Italian and Simplified Chinese translations. The README now includes animated previews of OPF Overview, Ignition and VANOS.

### Compatibility

Tested in the emulator. On-vehicle validation of these changes is pending, including stability on MGU hardware. The author has no access to an iDrive 8 vehicle for testing.

Petrol monitoring is read-only and depends on the DME variant. The experimental diesel feature requests regeneration while driving. The DDE decides when the cycle starts. Stationary regeneration is unavailable.
