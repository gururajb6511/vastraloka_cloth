#!/bin/bash
# 1-Click Launch for Owner Admin Portal
xdg-open "http://localhost:8000/admin.html" 2>/dev/null || sensible-browser "http://localhost:8000/admin.html" 2>/dev/null || x-www-browser "http://localhost:8000/admin.html" 2>/dev/null || echo "Open http://localhost:8000/admin.html in your browser"
