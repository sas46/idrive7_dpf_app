# DPF Monitor v0.2.0

- Added an experimental driving regeneration request. Enable it under **Settings → Experimental → Enable regeneration page**. It is off by default.
- Added two-step confirmation, a **REGEN LOCKED** warning and a ten-minute cooldown. A locked DDE or an unknown lock status prevents sending.
- Added blue **Too cold** indicators for coolant and exhaust temperatures.
- Improved regeneration detection with DIDs 467E and 5372 alongside 44BB.
- Added an ID8 wide layout and listed the same package for ID7 and ID8 in MGU Store.
- Updated the background monitoring explanation, glow plug colors, Italian and Simplified Chinese translations, and Store description.

**Vehicle testing** — The new request and ID8 compatibility have only been tested in simulation. On a vehicle, confirming the request writes the DDE fuel counter since the last regeneration (QFL) to 200 L. The DDE decides whether and when to start a driving cycle. Stationary regeneration is not supported. Incorrect use may damage the DPF or engine.

Thanks to Giuseppe Salatino for the ID8 work and Hubert Rybak for documenting the request method.
