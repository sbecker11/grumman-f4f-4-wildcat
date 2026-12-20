#!/bin/bash
cd /home/claude/cad5
run(){ for k in $(seq $1 8 $2); do e=$((k+8)); f=$(printf "sweep_parts/%03d_%03d.json" $k $e); [ -f $f ] || python3 sweep_chunk.py $k $e >> drive5.log 2>&1; done; }
run 0 56 & run 64 112 & wait; echo DONE >> drive5.log
