reg add "HKLM\SYSTEM\CurrentControlSet\Services\Bthport\Parameters" /v DiscoverableMode /t REG_DWORD /d 2 /f
reg add "HKLM\Software\Microsoft\Bluetooth\sys" /v ScanMode /t REG_DWORD /d 3 /f
reg add "HKLM\SOFTWARE\Microsoft\PolicyManager\default\Bluetooth" /v AllowDiscoverableMode /t REG_DWORD /d 1 /f

reg add "HKLM\SYSTEM\CurrentControlSet\Services\BTHPORT\Parameters" /v RadioEnable /t REG_DWORD /d 1 /f
reg add "HKLM\SYSTEM\CurrentControlSet\Services\BTHPORT\Parameters\Radio Management" /v Enable /t REG_DWORD /d 1 /f
reg add "HKLM\Software\Microsoft\Bluetooth\sys" /v Power /t REG_DWORD /d 1 /f

reg add "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Bluetooth\Settings" /v DisablePromptOnSecurePairing /t REG_DWORD /d 1 /f
reg add "HKLM\SOFTWARE\Microsoft\Windows\CurrentVersion\Bluetooth\Settings" /v AutoAcceptPairingRequests /t REG_DWORD /d 1 /f
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Bluetooth\DefaultSettings" /v Enable /t REG_DWORD /d 1 /f

reg add "HKLM\SOFTWARE\Microsoft\PolicyManager\current\device\Bluetooth" /v AllowDiscoverableMode /t REG_DWORD /d 1 /f
reg add "HKLM\SYSTEM\CurrentControlSet\Services\BTHPORT\Parameters" /v "Write Scan Enable" /t REG_BINARY /d 03 /f

reg add "HKLM\SYSTEM\CurrentControlSet\Services\BTHPORT\Parameters" /v "COD Major" /t REG_DWORD /d 4 /f
reg add "HKLM\SYSTEM\CurrentControlSet\Services\BTHPORT\Parameters" /v "COD Type" /t REG_DWORD /d 5 /f
