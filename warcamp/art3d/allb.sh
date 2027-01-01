P=/home/claude/bl/bin/python
for k in 1 2 3 4 5; do $P build.py keep $k r/keep$k.png 1 56; done
$P build.py portal 0 r/portal.png 1 56; $P build.py logo 0 r/logo.png 1 48
for s in 1 2 3; do for c in 0 1 2 3 4 5; do $P build.py tent $c$s r/tent${c}_$s.png 1 48; done; done; echo DONEB
