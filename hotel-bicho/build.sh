#!/bin/sh
# page.html is the source; this wraps it into the standalone index.html
{ printf '<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<style>[hidden]{display:none!important}</style>\n'; sed '/^<\/style>$/a </head>\n<body>' page.html; printf '</body>\n</html>\n'; } > index.html
