# DPF/OPF Monitor v0.2.8 — OPF Readings & Assisted Driving View

### KOMBI notifications on iDrive 7
- With a compatible Cluster Render, notifications move to a timed card on the right when Assisted Driving View is visible. Ongoing alerts return to the map when it closes.
- While parked, open **Settings → Instrument cluster notification settings → Position with Assisted Driving View**. Use **Test ON/OFF**, the arrows or the iDrive controller to adjust X/Y in 1 or 10 px steps.

**Experimental:** Automatic switching has been tested with a simulated renderer. The card may briefly cover the BC widget. Its initial position still needs in-car validation.

### Petrol monitoring
- OPF views prioritize internal filter temperature and identify the source of alternative readings. Unsupported fields are hidden.
- A brief timeout can retain the last valid reading until it expires. Three consecutive NRC 31 replies pause that identifier for the session.
- VANOS now shows actual minus target deviations when units match. Removed the valve overlap readout and diagram.

### Diagnostic reports
- Petrol QR reports include per-identifier response counts and raw OPF temperature samples.
- If scanning opens a search, select **Copy via email draft** and scan again. Copy the text from the draft and discard it without sending.
- Updated Italian and Simplified Chinese translations.
