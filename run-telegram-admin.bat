@echo off
chcp 65001 > nul
color 0B
title Telegram Admin Bot Listener

echo ==========================================================
echo        جاري تشغيل بوت إدارة نظام ترحال (تيليجرام)
echo ==========================================================
echo.
echo يرجى الانتظار قليلاً...
node admin-bot.cjs
echo.
pause