; Inno Setup script for My Singing Band.
; Don't run this directly - run build.ps1, which gathers Python, ffmpeg and
; the launcher into installer\build first, then compiles this.

#define AppName "My Singing Band"
#ifndef AppVersion
  #define AppVersion "0.1.0"
#endif
#define AppExe "MySingingBand.exe"

[Setup]
AppId={{5A001770-8139-4980-AEAB-3214E5A4CB0D}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=Misael Barcelona Jr.
AppComments=Split any song into a cartoon band and play with every part.
; per-user install: no admin prompt, and the app can install its own packages
PrivilegesRequired=lowest
DefaultDirName={localappdata}\Programs\{#AppName}
DisableProgramGroupPage=yes
DisableDirPage=auto
OutputDir=..\dist
OutputBaseFilename=MySingingBand-Setup-{#AppVersion}
SetupIconFile=assets\icon.ico
UninstallDisplayIcon={app}\icon.ico
UninstallDisplayName={#AppName}
WizardStyle=modern
Compression=lzma2/max
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=yes

[Tasks]
Name: "desktopicon"; Description: "Put a shortcut on the desktop"; GroupDescription: "Shortcuts:"

[Files]
Source: "build\{#AppExe}"; DestDir: "{app}"; Flags: ignoreversion
Source: "assets\icon.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\server.py"; DestDir: "{app}\app"; Flags: ignoreversion
Source: "..\separate.py"; DestDir: "{app}\app"; Flags: ignoreversion
Source: "constraints.txt"; DestDir: "{app}\app"; Flags: ignoreversion
Source: "..\LICENSE"; DestDir: "{app}"; Flags: ignoreversion
Source: "build\ffmpeg-license\*"; DestDir: "{app}\bin"; Flags: ignoreversion
Source: "..\static\*"; DestDir: "{app}\app\static"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "build\python\*"; DestDir: "{app}\python"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "build\ffmpeg.exe"; DestDir: "{app}\bin"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\{#AppName}"; Filename: "{app}\{#AppExe}"; IconFilename: "{app}\icon.ico"
Name: "{autodesktop}\{#AppName}"; Filename: "{app}\{#AppExe}"; IconFilename: "{app}\icon.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\{#AppExe}"; Description: "Start My Singing Band now (the song splitter downloads in the background)"; Flags: postinstall nowait skipifsilent

[UninstallDelete]
; packages the app installed into its private Python on first launch
Type: filesandordirs; Name: "{app}\python"
Type: filesandordirs; Name: "{app}\app"

[Code]
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  DataDir: String;
begin
  if CurUninstallStep = usPostUninstall then
  begin
    DataDir := ExpandConstant('{localappdata}\MySingingBand');
    if DirExists(DataDir) then
      if SuppressibleMsgBox('Also delete your split songs and the downloaded AI models?' #13#10 +
                '(' + DataDir + ')', mbConfirmation, MB_YESNO or MB_DEFBUTTON2, IDNO) = IDYES then
        DelTree(DataDir, True, True, True);
  end;
end;
