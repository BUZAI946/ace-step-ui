$WshShell = New-Object -ComObject WScript.Shell

$Shortcut1 = $WshShell.CreateShortcut("$env:USERPROFILE\Desktop\ACE Start.lnk")
$Shortcut1.TargetPath = "C:\Users\32142\ace-step-ui\start_bg.bat"
$Shortcut1.WorkingDirectory = "C:\Users\32142\ace-step-ui"
$Shortcut1.Save()

$Shortcut2 = $WshShell.CreateShortcut("$env:USERPROFILE\Desktop\ACE Stop.lnk")
$Shortcut2.TargetPath = "C:\Users\32142\ace-step-ui\stop_bg.bat"
$Shortcut2.WorkingDirectory = "C:\Users\32142\ace-step-ui"
$Shortcut2.Save()

Write-Host "Shortcuts created on Desktop"
