MediLab X 10.4.28    |    SpeedX POS-80 receipt fix for Windows

Use with a POS-80 thermal receipt printer that accepts ESC/POS raster images.
Install the 10.4.28 software update from Settings > Software Updates.
Close MediLab X completely, then extract this full ZIP to a new folder.
Run 2_FIX_POS80.cmd once. Node.js is needed as for the previous print patch.
This supports the original desktop print handler or the 10.4.25 one. Do not
undo the previous patch first. Unknown desktop code is left alone.
Keep this folder for 3_UNDO_PRINT_PATCH.cmd if needed.

Reopen a receipt. Choose POS-80 and Direct. Check for "POS-80 direct" on
the status line. Press Test Print only once. You should see the POS-80
test line plus MEDILAB X, TEST PRINT, 0123456789 and the end line.
Only use Print Both after the digits are legible. The two copies are separate
Windows jobs. Each requests a feed and full cut. Actual blade behavior depends
on the printer. Use an individual button if one copy is already queued.

If you see only the first line, the printer may not accept raster images.
If the slip is completely blank, stop. Check the printer's own self-test,
thermal roll orientation and Windows queue. Use Mode > Windows dialog for
individual receipts if that route works. Do not repeatedly click Print Both.

Printer data goes directly to the installed POS-80 queue. The application
does not save a separate file with the receipt image. It does not install a
driver or change Windows printer defaults. The backup is in Documents under
MediLabX_Print_Patch_Backups. Do not delete AppData or the backup.
