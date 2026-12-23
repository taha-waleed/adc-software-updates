MediLab X 10.4.25 — Direct thermal printing (one-time Windows bridge)
1. Back up MediLab patient records using your usual software workflow.
2. Extract this ZIP, close MediLab X, run 2_ENABLE_DIRECT_PRINT.cmd.
   Run as administrator if Windows denies writing to the installation folder.
   Node.js is required, as with the prior updater repair.
3. Open MediLab X and install the official 10.4.25 HTML update.
4. Open a test receipt. Select the thermal printer and paper width (80 or 58 mm).
   The Windows default printer is offered automatically. The last successfully
   selected printer is remembered. Click Print Both (2 Copies).
5. Enable auto-cutter / cut at end of document in the thermal printer driver's
   Printing Preferences. Each copy is queued as a distinct one-copy print job;
   actual cutting depends on your printer/driver. Test using synthetic data.
   If one job fails, the interface reports which copy was already queued.
   Use the individual copy button to retry only a missing copy.

Only the matching MediLab native print handler and a receipt-specific preload
are changed. The updater and clinical HTML, stored records and other app.asar
entries are preserved. Unknown installation source is rejected safely.
For a custom installation folder, run the .cmd with the full folder as argument.
To revert, close MediLab and run 3_UNDO_PRINT_PATCH.cmd from this same folder.
The original app.asar hash is verified before restoration. Keep this folder.
Do not delete AppData. Physical Windows printing/cutting must be verified on
your actual device; this package cannot guarantee driver-level cutter behavior.
