#!/usr/bin/env python3
"""Letters of the sign on the tower: contours of RC Display (font.py) as polygons, written to src/glyphs.json.
   pip install fonttools brotli;  python3 tools/type/glyphs.py "INTERACTIVE 3D TOUR RAUL CIOLEA" """
import sys,json,os
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
f=TTFont(os.path.join(R,'assets','fonts','rc-display.woff2'));gs=f.getGlyphSet();cm=f.getBestCmap();U=f['head'].unitsPerEm
out={}
for ch in sorted(set(sys.argv[1] if len(sys.argv)>1 else 'INTERACTIVE 3D TOUR RAUL CIOLEA')-{' '}):
    g=gs[cm[ord(ch)]];pen=DecomposingRecordingPen(gs);g.draw(pen);C=[];cur=[]
    def q(a,b,c,n):
        for i in range(1,n+1):
            t=i/n;cur.append(((1-t)**2*a[0]+2*t*(1-t)*b[0]+t*t*c[0],(1-t)**2*a[1]+2*t*(1-t)*b[1]+t*t*c[1]))
    def k(a,b,c,d,n):
        for i in range(1,n+1):
            t=i/n;s=1-t;cur.append(tuple(s**3*a[j]+3*s*s*t*b[j]+3*s*t*t*c[j]+t**3*d[j] for j in(0,1)))
    for op,p in pen.value:
        if op=='moveTo': cur=[p[0]]
        elif op=='lineTo': cur.append(p[0])
        elif op=='qCurveTo':
            a=cur[-1];P=list(p)
            if P[-1] is None:                         # closed curve without an on-curve point
                P=P[:-1];s=((P[0][0]+P[-1][0])/2,(P[0][1]+P[-1][1])/2);cur=[s];a=s;P.append(s)
            for i in range(len(P)-1):
                b=P[i];c=P[i+1] if i==len(P)-2 else ((P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2)
                q(a,b,c,max(2,min(7,int(((abs(a[0]-c[0])+abs(a[1]-c[1]))/U)*22)+1)));a=c
        elif op=='curveTo': k(cur[-1],*p,8)
        elif op in('closePath','endPath'):
            c=[];
            for v in cur:
                v=(round(v[0]/U,4),round(v[1]/U,4))
                if not c or c[-1]!=v: c.append(v)
            if len(c)>1 and c[0]==c[-1]: c.pop()
            if len(c)>2: C.append(c)
    ar=lambda c:sum(c[i][0]*c[(i+1)%len(c)][1]-c[(i+1)%len(c)][0]*c[i][1] for i in range(len(c)))/2
    big=max(C,key=lambda c:abs(ar(c)))
    if ar(big)>0: C=[c[::-1] for c in C]                # outside runs clockwise
    out[ch]=[round(g.width/U,4),C]
json.dump(out,open(os.path.join(R,'src','glyphs.json'),'w'),separators=(',',':'))
print(''.join(out),sum(len(c) for v in out.values() for c in v[1]),'points')
