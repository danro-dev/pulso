Unicode true
!include MUI2.nsh
!include x64.nsh
Name "Pulse"
OutFile "..\..\dist\Pulso-Windows-x64.exe"
RequestExecutionLevel admin
InstallDir "$PROGRAMFILES64\Pulso"
!define MUI_ICON "..\..\icons\icon.ico"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Function .onInit
 MessageBox MB_OKCANCEL|MB_ICONINFORMATION "Pulse records network activity and file access on this device for two years by default. It starts a background monitor with Windows and queries Spamhaus and DB-IP lists. It can block applications automatically. Requires WebView2. Local data is preserved on uninstall." /SD IDOK IDOK +2
 Abort
FunctionEnd
Section "Pulso"
 SetShellVarContext all
 SetOutPath "$INSTDIR"
 File "setup.ps1"
 IfFileExists "$WINDIR\Sysnative\WindowsPowerShell\v1.0\powershell.exe" 0 +3
 StrCpy $1 "$WINDIR\Sysnative\WindowsPowerShell\v1.0\powershell.exe"
 Goto +2
 StrCpy $1 "powershell.exe"
 IfFileExists "$INSTDIR\pulso-agent.exe" 0 install
 nsExec::ExecToLog '"$1" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$INSTDIR\setup.ps1" -StopOnly'
 Pop $0
 install:
 File "..\..\target\release\pulso.exe"
 File "..\..\target\release\pulso-agent.exe"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Pulso" "DisplayName" "Pulse"
 WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Pulso" "DisplayVersion" "0.1.0"
 WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Pulso" "Publisher" "danro-dev"
 WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Pulso" "NoModify" 1
 WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Pulso" "NoRepair" 1
 WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Pulso" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Pulso" "DisplayIcon" "$INSTDIR\pulso.exe"
 CreateShortcut "$SMPROGRAMS\Pulse.lnk" "$INSTDIR\pulso.exe"
 CreateShortcut "$SMSTARTUP\Pulse Tray.lnk" "$INSTDIR\pulso.exe" "--notify"
 nsExec::ExecToLog '"$1" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$INSTDIR\setup.ps1"'
 Pop $0
 StrCmp $0 0 done
 MessageBox MB_ICONSTOP "Failed to start Pulse. Check the PulsoAgent scheduled task." /SD IDOK
 SetErrorLevel 2
 Abort
 done:
SectionEnd
Section "Uninstall"
 SetShellVarContext all
 IfFileExists "$WINDIR\Sysnative\WindowsPowerShell\v1.0\powershell.exe" 0 +3
 StrCpy $1 "$WINDIR\Sysnative\WindowsPowerShell\v1.0\powershell.exe"
 Goto +2
 StrCpy $1 "powershell.exe"
 nsExec::ExecToLog '"$1" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "$INSTDIR\setup.ps1" -Uninstall'
 Pop $0
 StrCmp $0 0 cleanup
 Abort
 cleanup:
 Delete "$SMPROGRAMS\Pulse.lnk"
 Delete "$SMSTARTUP\Pulse Tray.lnk"
 Delete "$SMPROGRAMS\Pulso.lnk"
 Delete "$SMSTARTUP\Pulso Notificaciones.lnk"
 Delete "$INSTDIR\pulso.exe"
 Delete "$INSTDIR\pulso-agent.exe"
 Delete "$INSTDIR\setup.ps1"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\Pulso"
SectionEnd
