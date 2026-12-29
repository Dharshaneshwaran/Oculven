@echo off
setlocal
pushd "%~dp0.." || exit /b 1
if not exist build mkdir build
set "FX=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319"
if not exist "%FX%\csc.exe" set "FX=%WINDIR%\Microsoft.NET\Framework\v4.0.30319"
if not exist "%FX%\csc.exe" (
  echo Install the Windows .NET Framework 4.x compiler and WPF assemblies.
  exit /b 1
)
"%FX%\csc.exe" /nologo /target:winexe /out:build\EyeGaze.exe /reference:"%FX%\WPF\WindowsBase.dll" /reference:"%FX%\WPF\PresentationCore.dll" /reference:"%FX%\WPF\PresentationFramework.dll" /reference:"%FX%\System.Xaml.dll" controller\EyeGaze.cs
if errorlevel 1 exit /b 1
start "" /wait "build\EyeGaze.exe" --selftest
if errorlevel 1 exit /b 1
echo Controller built and offline checks passed.
popd
