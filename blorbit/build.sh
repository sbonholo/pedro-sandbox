#!/bin/sh
# wraps page.html into the complete standalone index.html
{ printf '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'; sed '/^<canvas id="c"/,$d' page.html; printf '</head>\n<body>\n'; sed -n '/^<canvas id="c"/,$p' page.html; printf '</body>\n</html>\n'; } > index.html
