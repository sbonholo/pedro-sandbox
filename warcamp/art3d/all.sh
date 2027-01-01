for i in 0 1 2 3 4 5; do for k in $2; do /home/claude/bl/bin/python land.py $i $k $1/${k}$i.png $3 $4 2>&1 | grep -E "ok|Error|error|line|cam"; done; done; echo DONE
