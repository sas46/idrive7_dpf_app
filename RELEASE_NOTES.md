# DPF Monitor v0.2.0-alpha.1

- The experimental Regeneration page displays the diagnostic index reported by the engine ECU and the variant name when the index is recognized.
- To collect test results, enable **Settings → Experimental → Enable regeneration page**, select **Demo data → Never**, and open **Regeneration**. Report the DDE line and the regeneration status displayed below the page title.
- Vehicle access is read-only in this alpha. The two-step driving regeneration request is available in explicit demo mode only. Testing a vehicle request will require a later build.

## v0.1.16

- Recognize both observed DDE encodings of DID `44BB`. Values `1` and `6` mean **Regeneration requested**, and `2` and `4` mean **Regeneration running**. The mapping also applies to KOMBI notifications.
- Show readable regeneration states in Live Data and retain the original DDE value in Raw view.
- Show distances between regenerations in History and skip intervals with missing or out-of-order readings.
- Add an experimental two-step **FORCE REGEN** preview. It sends no command to the DDE.

The SDK-free package was verified and all four local tests passed. On-vehicle validation on the reported G21 320d is pending.
