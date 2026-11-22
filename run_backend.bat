@echo off
setlocal
echo ===================================================
echo Starting AMDSF FastAPI Backend on http://127.0.0.1:8000
echo ===================================================

REM Try Python 3.13 specific path if python command is not in PATH
set "PY_EXE="
where python >nul 2>nul
if %errorlevel%==0 (
    set "PY_EXE=python"
) else (
    if exist "C:\Users\kanak\AppData\Local\Programs\Python\Python313\python.exe" (
        set "PY_EXE=C:\Users\kanak\AppData\Local\Programs\Python\Python313\python.exe"
    ) else if exist "C:\Users\kanak\AppData\Local\Programs\Python\Launcher\py.exe" (
        set "PY_EXE=C:\Users\kanak\AppData\Local\Programs\Python\Launcher\py.exe -3.13"
    ) else (
        echo [ERROR] Python not found in PATH or standard installation path.
        pause
        exit /b 1
    )
)

echo Using Python: %PY_EXE%
%PY_EXE% -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
pause

