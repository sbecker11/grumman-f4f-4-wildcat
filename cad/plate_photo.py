# Cut the kit's backplate out of the photo of its front face, and place it on the modelled backplane.
#   python3 cad/plate_photo.py <photo>     needs opencv-python-headless and numpy
# Writes cad/viewer/plate-photo.webp (the grey part, clear around it) and plate-photo.json (its corners in model mm:
# x from the airplane's centre line, z above the plate's bottom edge). cad/build_animation.py bundles both into the viewer.
import sys, json, pathlib, cv2, numpy as np
OUT=pathlib.Path(__file__).resolve().parent/'viewer'
im=cv2.imread(sys.argv[1]); H,W=im.shape[:2]; assert (W,H)==(3024,4032),'outline below was marked on the 3024 x 4032 photo'
F=1200/1659; sm=cv2.resize(im,(1200,1600),interpolation=cv2.INTER_AREA)   # points below are in a 1659-wide copy
P=lambda a:(np.array(a)*F).astype(np.int32)
# rough outline (just outside the part) and a core that is certainly the part; GrabCut finds the edge between them
rough=[(510,575),(620,535),(780,500),(780,460),(812,460),(815,500),(980,535),(1080,565),(1200,630),(1310,740),(1400,870),(1440,970),(1500,965),(1500,1050),(1455,1050),(1465,1180),(1530,1180),(1530,1235),(1475,1240),(1475,1370),(1380,1530),(1210,1760),(1040,1845),(860,1885),(840,1770),(765,1770),(740,1880),(640,1865),(440,1765),(300,1590),(145,1380),(130,1250),(90,1240),(90,1180),(145,1180),(155,1060),(75,1060),(75,980),(170,975),(180,925),(251,928),(251,895),(205,890),(290,740),(410,630)]
core=[(540,600),(800,530),(1040,590),(1290,790),(1390,960),(1420,1200),(1420,1360),(1150,1690),(480,1690),(200,1360),(200,1000),(270,900),(430,680)]
m=np.full(sm.shape[:2],cv2.GC_BGD,np.uint8); cv2.fillPoly(m,[P(rough)],cv2.GC_PR_FGD); cv2.fillPoly(m,[P(core)],cv2.GC_FGD)
cv2.grabCut(sm,m,None,np.zeros((1,65)),np.zeros((1,65)),8,cv2.GC_INIT_WITH_MASK)
a=((m==1)|(m==3)).astype(np.uint8)*255
cs,_=cv2.findContours(a,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); a[:]=0; cv2.drawContours(a,[max(cs,key=cv2.contourArea)],-1,255,-1)   # one piece, no specks
a=cv2.GaussianBlur(a,(0,0),1.2)
# scale: the plate measures 44.42 mm wide just below its side stubs (calipers, Dec 26) by 45.79 mm tall without the top stub; its centre line runs from the top tab to the keel notch
L,R,T,B,C=[v*F for v in (143,1465,513,1870,796)]; sx=44.42/(R-L); sz=45.79/(B-T)
ys,xs=np.where(a>8); x0,x1,y0,y1=xs.min()-3,xs.max()+4,ys.min()-3,ys.max()+4
cv2.imwrite(str(OUT/'plate-photo.webp'),np.dstack([sm,a])[y0:y1,x0:x1],[cv2.IMWRITE_WEBP_QUALITY,88])
r=lambda v:round(float(v),3); j={'x':[r((x0-C)*sx),r((x1-C)*sx)],'z':[r((B-y1)*sz),r((B-y0)*sz)]}
(OUT/'plate-photo.json').write_text(json.dumps(j)+'\n'); print(j,(OUT/'plate-photo.webp').stat().st_size,'bytes')

