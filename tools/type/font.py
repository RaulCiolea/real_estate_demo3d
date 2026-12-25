#!/usr/bin/env python3
"""Builds the display face of the site, "RC Display", from Marcellus (SIL Open Font License 1.1, Reserved Font Name "Marcellus").
Three changes: the figures 3, 5, 6 and 9 stand on the line at the height of the capitals, so that "3D" and floor numbers sit level;
the Romanian letters with a comma below, which the font does not have, are put together from its own s, t and comma accent;
Latin and Romanian live in one file. The same outlines become the letters of the sign on the tower (glyphs.py).
   pip install fonttools brotli;  python3 tools/type/font.py marcellus-latin.woff2 marcellus-latin-ext.woff2"""
import sys,os,tempfile
from fontTools.ttLib import TTFont
from fontTools import merge,subset
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','fonts');T=tempfile.mkdtemp();P=[]
for i,p in enumerate(sys.argv[1:3]):
    f=TTFont(p);f.flavor=None;q=os.path.join(T,f'{i}.ttf');f.save(q);P.append(q)
f=merge.Merger().merge(P);cm=f.getBestCmap();gs=f.getGlyphSet();CAP,OVER=1434,24
for ch,(lo,hi,kx) in {'0':(-OVER,CAP+OVER,.80),'3':(-OVER,CAP+OVER,.93),'5':(-OVER,CAP,.95),'9':(-OVER,CAP+OVER,.93),'6':(-OVER,CAP+OVER,.95)}.items():
    n=cm[ord(ch)];b=BoundsPen(gs);gs[n].draw(b);x0,y0,x1,y1=b.bounds;ky=(hi-lo)/(y1-y0);pen=TTGlyphPen(None);gs[n].draw(TransformPen(pen,(kx,0,0,ky,x0-x0*kx,lo-y0*ky)));f['glyf'][n]=pen.glyph();w,l=f['hmtx'][n];f['hmtx'][n]=(round(w-(x1-x0)*(1-kx)),round(x0))
b=BoundsPen(gs);gs['commaaccent'].draw(b);mid=(b.bounds[0]+b.bounds[2])/2
for u,base,shift in((0x219,'s',0),(0x21b,'t',25),(0x218,'S',0),(0x21a,'T',0)):
    g=cm[ord(base)];b=BoundsPen(gs);gs[g].draw(b);n='uni%04X'%u;pen=TTGlyphPen(gs);pen.addComponent(g,(1,0,0,1,0,0));pen.addComponent('commaaccent',(1,0,0,1,round((b.bounds[0]+b.bounds[2])/2-mid+shift),0))
    f['glyf'][n]=pen.glyph();f['hmtx'][n]=f['hmtx'][g];f.setGlyphOrder([*[x for x in f.getGlyphOrder() if x!=n],n])
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap[u]=n
name=f['name'];name.names=[r for r in name.names if r.nameID in(0,13,14)]
for i,s in {1:'RC Display',2:'Regular',3:'RC Display 1.0',4:'RC Display',5:'Version 1.000',6:'RCDisplay-Regular',10:'Modified from a typeface by Astigmatic. Lining figures 3, 5, 6, 9, narrower zero; Romanian comma letters.'}.items(): name.setName(s,i,3,1,0x409)
o=subset.Options();o.flavor='woff2';o.layout_features=['kern','liga'];o.name_IDs=['*'];o.hinting=False;o.notdef_outline=True
s=subset.Subsetter(o);s.populate(unicodes=[*range(0x20,0x7f),*range(0xa0,0x100),0x102,0x103,0x218,0x219,0x21a,0x21b,0x15e,0x15f,0x162,0x163,0x2013,0x2014,0x2018,0x2019,0x201a,0x201c,0x201d,0x201e,0x2026,0x20ac]);s.subset(f)
out=os.path.join(R,'rc-display.woff2');f.flavor='woff2';f.save(out);print(out,os.path.getsize(out),'bytes',len(f.getBestCmap()),'characters')
