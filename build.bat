@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo ========================================
echo   بناء تطبيق حجوزات الترحال
echo ========================================
echo.
npm run build && npm run electron:build
echo.
echo تم إنشاء التطبيق بنجاح!
echo الملف التنفيذي موجود في: release\
echo.
pause
