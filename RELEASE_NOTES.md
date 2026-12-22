# DPF/OPF Monitor v0.2.9 — Audio Alerts & OPF Diagnostics

### Regeneration alerts
- On compatible head units, the BMW gong is enabled by default. Choose which stages to hear under **Settings → Instrument cluster notification settings → Audio Notification Settings**.
- Audio, KOMBI and Assisted Driving View tests cycle through **Requested → In progress → Completed** every two seconds. Test while parked.
- Adjust the Assisted Driving View card from 60% to 140%. **Reset** restores X 1244, Y 100 and 100% zoom. Existing positions are preserved.

### OPF readings and diagnostic reports
- On B58 controllers with F150 `0F26B4`, automatic polling skips `54B6` and `54B7`. Use **Live Data → OPF → Read once** with raw replies enabled to check them manually.
- The filter view shows outlet temperature when available. Injection duration targets are labelled separately from measured values.
- Diagnostic QR reports include more raw UDS replies. Updated Italian and Simplified Chinese translations.

**Compatibility** — Audio works independently of Cluster Render. Gong availability depends on the head unit. Petrol alerts require explicit ECU regeneration signals, which remain unverified on `0F26B4`.
