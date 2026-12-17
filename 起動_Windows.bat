@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
    py -3 serve.py
    goto :end
)
where python >nul 2>nul
if not errorlevel 1 (
    python serve.py
    goto :end
)
echo Python 3 was not found. See README.md for local server alternatives.
:end
pause
