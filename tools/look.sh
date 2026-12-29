#!/bin/zsh
# look.sh <species> <out.png> <cols> <w> <h> '<json items>'  - one picture with many views of the 3D stage
S=${SCRATCH:-/tmp}; n=$(python3 -c "import json,sys;print(-(-len(json.loads(sys.argv[1]))//int(sys.argv[2])))" "$6" $3)
python3 - "$@" "$n" > $S/look-$1-$$.json <<'PY'
import json,sys
_,sp,out,c,w,h,items,n=sys.argv; c,w,h,n=int(c),int(w),int(h),int(n)
print(json.dumps({"url":f"http://127.0.0.1:8801/debug.html?sp={sp}&sh=32","w":c*w,"h":n*h,"dpr":1,"mobile":False,"limit":28,"logs":8,"steps":[{"until":"window.ready","max":12000},{"eval":f"sheet({items},{c},{w},{h})"},{"wait":120},{"shot":out}]}))
PY
node $(dirname $0)/shot.mjs $S/look-$1-$$.json | grep -v favicon | cut -c1-1500; rm -f $S/look-$1-$$.json
