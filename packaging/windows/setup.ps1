# Requires administrator. Never use user-writable paths for the elevated task.
param([switch]$Uninstall, [switch]$StopOnly)
$ErrorActionPreference = 'Stop'
try {
$task = 'PulsoAgent'
$dir = Join-Path $env:ProgramW6432 'Pulso'
$state = 'C:\ProgramData\Pulso'
if ($env:SystemRoot -ne 'C:\Windows') {throw 'Pulso requires Windows on C:'}
if (Get-ScheduledTask -TaskName $task -TaskPath '\' -ErrorAction SilentlyContinue) {
 Stop-ScheduledTask -TaskName $task -TaskPath '\'
 Unregister-ScheduledTask -TaskName $task -TaskPath '\' -Confirm:$false
}
Get-Process -Name 'pulso','pulso-agent' -ErrorAction SilentlyContinue | Where-Object { $_.Path -in @("$dir\pulso.exe","$dir\pulso-agent.exe") } | Stop-Process -Force
Start-Sleep -Milliseconds 500
if ($StopOnly) {
 return
}
if ($Uninstall) {
 Get-NetFirewallRule -DisplayName 'Pulso-*' -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -match '^Pulso-[a-f0-9]{64}$' } | Remove-NetFirewallRule
 return
}
$me = [System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value
if (Test-Path -LiteralPath $state) {
 $item = Get-Item -LiteralPath $state -Force
 if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {throw 'Unexpected reparse point in data path'}
 $owner = [System.IO.Directory]::GetAccessControl($state).GetOwner([System.Security.Principal.SecurityIdentifier]).Value
 if ($owner -notin @('S-1-5-32-544','S-1-5-18')) {throw 'Untrusted data directory'}
} else {
 New-Item -ItemType Directory -Path $state -ErrorAction Stop | Out-Null
}
$acl = New-Object System.Security.AccessControl.DirectorySecurity
$acl.SetSecurityDescriptorSddlForm("O:BAG:BAD:P(A;OICI;FA;;;SY)(A;OICI;FA;;;BA)(A;OICI;0x1200a9;;;$me)")
[System.IO.Directory]::SetAccessControl($state, $acl)
$act = New-ScheduledTaskAction -Execute "$dir\pulso-agent.exe" -Argument '--agent' -WorkingDirectory $dir
$trigger = New-ScheduledTaskTrigger -AtStartup
$settings = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName $task -TaskPath '\' -Action $act -Trigger $trigger -Settings $settings -User 'SYSTEM' -RunLevel Highest -Force | Out-Null
Start-ScheduledTask -TaskName $task -TaskPath '\'
for ($i = 0; $i -lt 10; $i++) {
 if ((Get-ScheduledTask -TaskName $task -TaskPath '\').State -eq 'Running') { break }
 Start-Sleep -Seconds 1
}
if ((Get-ScheduledTask -TaskName $task -TaskPath '\').State -ne 'Running') { throw 'Pulso could not start. Check Task Scheduler.' }
for ($i = 0; $i -lt 15; $i++) {
 & "$dir\pulso-agent.exe" --status *> $null
 if ($LASTEXITCODE -eq 0) { break }
 Start-Sleep -Seconds 1
}
} catch {
 $_ | Format-List -Force | Out-String | Set-Content -Path "$env:TEMP\pulso-setup.log" -Encoding UTF8
 throw
}
