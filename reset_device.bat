@echo off
color 0B
title Terhal Reservations - Device Reset Tool
echo =========================================================
echo       [ أداة محاكاة جهاز جديد - نظام ترحال ]
echo =========================================================
echo.
echo سيتم الان حثف جميع البيانات المحلية المسجلة مسبقا
echo لكي يعمل البرنامج وكانه تم تثبيته لاول مرة على هذا الجهاز.
echo.
echo يرجى التاكيد للمتابعة...
pause

echo.
echo [1] جاري اغلاق البرنامج اذا كان يعمل...
taskkill /IM "Terhal Reservations.exe" /F /T >nul 2>&1
taskkill /IM "electron.exe" /F /T >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2] جاري مسح الذاكرة المحلية وقاعدة البيانات...
:: مسح مجلد بيانات الانتاج
rd /s /q "%APPDATA%\Terhal Reservations" >nul 2>&1
:: مسح مجلد بيانات التطوير
rd /s /q "%APPDATA%\vite_react_shadcn_ts" >nul 2>&1
rd /s /q "%APPDATA%\Electron" >nul 2>&1

echo.
echo =========================================================
echo ✅ تمت التهيئة بنجاح! 
echo الجهاز الان نظيف تماما وجاهز للتجربة كجهاز جديد.
echo =========================================================
echo.
echo اضغط اي زر للخروج...
pause >nul
exit
