# DPF/OPF Monitor v0.2.6

## Find missing readings

Open **Overview → Issues?** or **Settings → Diagnostic readings** on diesel or petrol. The report shows the engine profile, identified controller and failed readings with their UDS or OBD codes. Visit the affected page first, then photograph the report while parked. Scroll to capture the full list.

## More petrol data

Supported controllers can now provide additional OPF temperatures, total mass in grams, distance since the last successful regeneration, average regeneration interval, lambda, injection duration and eVANOS targets. Availability varies by [DME family](https://github.com/sas46/idrive7_dpf_app/blob/v0.2.6/PETROL_DME_MAPPING.md). Petrol monitoring remains a read-only preview tested with simulated replies.

## 3D VIEW

Ignition now appears below VANOS. **Ignition Animation defaults to Off**, including when upgrading from v0.2.5. To enable it, open **Settings → Various settings → Ignition Animation**. Ignition and VANOS animations run at a steady speed independent of engine RPM.

Includes updated Italian and Simplified Chinese translations. iDrive 8 hardware remains unverified.
