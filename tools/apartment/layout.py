import json,os
HERE=os.path.dirname(os.path.abspath(__file__));c=json.load(open(os.environ['RE_WORK']+'/apt/col.json'))
src=open(HERE+'/shell.py').read();ns={}
exec("H=2.70\n"+src[src.index('ROOMS={'):src.index('SOLID=[')],ns)
rooms=[[k,[list(r) for r in v[0]]] for k,v in ns['ROOMS'].items()]+[['hall',[list(o[:4])]] for o in ns['OPEN'][:4]]+[['balcony1',[[-4.38,3.90,2.30,5.92]]],['balcony2',[[2.64,2.44,5.30,4.32]]]]
g=lambda q:[round(v,3) for v in q]
# the glass doors stay closed for free walking but the tour may pass through the open half
W=[g(q) for q in c['walls']]
# merge along z
W.sort(key=lambda q:(q[0],q[2],q[1]));M=[]
for q in W:
    if M and M[-1][0]==q[0] and M[-1][2]==q[2] and abs(M[-1][3]-q[1])<1e-6:M[-1][3]=q[3]
    else:M.append(q)
# floor taken by the bathroom doors once they stand open in the hall
leaves={'door_bathroom1':[.550,-2.95,.594,-2.15],'door_bathroom2':[-1.890,-2.95,-1.846,-2.15]}
json.dump(dict(walls=M,fixtures=[g(q) for q in c['fixtures']],rooms=rooms,leaves=leaves),open(HERE+'/../../src/layout.json','w'));print(len(W),len(M),len(c['fixtures']))
