' Runs update.ps1 without a flashing window
Dim dir: dir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
CreateObject("WScript.Shell").Run "powershell -NoProfile -ExecutionPolicy Bypass -File """ & dir & "\update.ps1""", 0, False
