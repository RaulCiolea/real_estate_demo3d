import cv2,os
T=os.environ['RE_WORK']+'/tex/';O=os.path.dirname(os.path.abspath(__file__))+'/../../assets/tex/'
q={'floor_c.ppm':(4096,82),'floor_n.ppm':(2048,80),'floor_r.pgm':(2048,75),'walnut_c.ppm':(1024,84),'calacatta_c.ppm':(2048,86),'terrazzo_c.ppm':(2048,78),'balcony_c.ppm':(2048,80),'blackmarble_c.ppm':(1024,86),'darkstone_c.ppm':(512,82),'weave_c.pgm':(1024,72),'weave_n.ppm':(1024,72),'rug1_c.ppm':(1536,78),'rug2_c.ppm':(1024,78),'rug2_n.ppm':(1024,70),'plaster_n.ppm':(512,86),'art_c.png':(3072,86),'herring_c.pgm':(512,74),'herring_n.ppm':(512,74),'leather_n.ppm':(512,74),'brushed_r.pgm':(512,72)}
t=0
for f,(w,k) in q.items():
    im=cv2.imread(T+f);
    if im.shape[1]>w:im=cv2.resize(im,(w,round(im.shape[0]*w/im.shape[1])),interpolation=cv2.INTER_AREA)
    o=O+f.split('.')[0]+'.webp';cv2.imwrite(o,im,[cv2.IMWRITE_WEBP_QUALITY,k]);t+=os.path.getsize(o);print(f,im.shape,os.path.getsize(o)//1024,'KB')
print(t/1e6)
