#!/bin/bash
# 1-Click Launch for Customer Storefront
xdg-open "http://localhost:8000/" 2>/dev/null || sensible-browser "http://localhost:8000/" 2>/dev/null || x-www-browser "http://localhost:8000/" 2>/dev/null || echo "Open http://localhost:8000/ in your browser"
