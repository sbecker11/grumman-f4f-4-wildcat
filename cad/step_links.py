# Links each assembly step to its 3D view: on the bench sheets (blue headings, and a QR code for the printed page) and in the README's table.
#   python3 cad/step_links.py             both, from build_steps.json. A sheet that already has its links is left alone
# standard/bench_sheet.py runs it after making a new sheet.   Needs: pip install pypdf pypdfium2 reportlab qrcode
import io, json, pathlib, sys
CAD=pathlib.Path(__file__).resolve().parent; ROOT=CAD.parent; SITE='https://sbecker11.github.io/grumman-f4f-4-wildcat/cad-animation.html'; TABLE='https://github.com/sbecker11/grumman-f4f-4-wildcat#build-steps-in-3d'
C=json.loads((CAD/'build_steps.json').read_text(encoding='utf-8')); MM=72/25.4
QR={'ordered':(0,133,8),'standard':(1,16,13)}                       # page, and the code's lower left corner in mm
def url(d,q):
    if not q: return f'{SITE}?gear={d["gear"]}&pos=0&play=1&view=iso&hide=rodnm,kiton'
    return f'{SITE}?gear={d["gear"]}&'+('' if 'pos=' in q else 'pos=0&')+f'view=iso&{q}&focus=1'
def stamp(k):
    import pypdfium2 as pdfium, qrcode
    from pypdf import PdfReader, PdfWriter; from pypdf.annotations import Link
    from reportlab.pdfgen import canvas
    d=C[k]; f=CAD/'print'/d['sheet']; raw=f.read_bytes(); R=PdfReader(io.BytesIO(raw))
    if any('/Annots' in p for p in R.pages): print(f.name,'already has its links'); return
    doc=pdfium.PdfDocument(raw); n,qx,qy=QR[k]; tp=doc[n].get_textpage(); H=doc[n].get_height(); start=tp.search('5. Assemble').get_next()[0]; buf=io.BytesIO(); c=canvas.Canvas(buf,pagesize=(doc[n].get_width(),H)); links=[]
    for title,q in d['steps']:
        hit=tp.search(title,index=start,match_case=True).get_next()
        if not hit: sys.exit(f'{f.name}: no step called "{title}"')
        i,m=hit; start=i+m; b=[tp.get_charbox(j) for j in range(i,i+m)]; x0,y0,x1,y1=min(a[0] for a in b),min(a[1] for a in b),max(a[2] for a in b),max(a[3] for a in b)
        c.setStrokeColorRGB(.12,.39,.78); c.setLineWidth(.9); c.line(x0,y0-1.3,x1,y0-1.3); links.append(((x0-14,y0-2.5,x1+1,y1+2),url(d,q)))
    q=qrcode.QRCode(border=0,error_correction=qrcode.constants.ERROR_CORRECT_M); q.add_data(TABLE); q.make(); M=q.get_matrix(); S=19*MM/len(M); X,Y=qx*MM,qy*MM
    c.setFillGray(0)
    for r,row in enumerate(M):
        for col,on in enumerate(row):
            if on: c.rect(X+col*S,Y+(len(M)-1-r)*S,S+.05,S+.05,stroke=0,fill=1)
    c.setFillColorRGB(.12,.39,.78); c.setFont('Helvetica-Bold',8.5); c.drawString(X+21.5*MM,Y+14*MM,'See each step in 3D')
    c.setFillGray(.1); c.setFont('Helvetica',7.8)
    for i,t in enumerate(('On screen: click a step\u2019s blue underline.','On paper: scan, then tap the step.')): c.drawString(X+21.5*MM,Y+(10-3.6*i)*MM,t)
    c.save(); W=PdfWriter(clone_from=R); W.pages[n].merge_page(PdfReader(io.BytesIO(buf.getvalue())).pages[0])
    for r,u in links: W.add_annotation(n,Link(rect=r,url=u,border=[0,0,0]))
    W.add_annotation(n,Link(rect=(X,Y,X+75*MM,Y+19*MM),url=TABLE,border=[0,0,0]))
    o=io.BytesIO(); W.write(o); f.write_bytes(o.getvalue()); (ROOT/'docs/bench-sheets'/('standard.pdf' if k=='standard' else 'ordered-parts.pdf')).write_bytes(o.getvalue()); print('linked',f.name,len(links),'steps')
def readme():
    p=ROOT/'README.md'; s=p.read_text(encoding='utf-8'); a,b='<!-- steps: made by cad/step_links.py -->','<!-- /steps -->'; L=[[(t.rstrip('.,'),url(C[k],q)) for t,q in C[k]['steps']] for k in ('ordered','standard')]
    cell=lambda l,i:f'[{l[i][0]}]({l[i][1]})' if i<len(l) else ''
    t='\n'.join(['| Step | '+C['ordered']['name']+' | '+C['standard']['name']+' |','|---|---|---|']+[f'| {i+1} | {cell(L[0],i)} | {cell(L[1],i)} |' for i in range(max(map(len,L)))])
    i,j=s.index(a)+len(a),s.index(b); p.write_text(s[:i]+'\n\n'+t+'\n\n'+s[j:],encoding='utf-8'); print('README table')
if __name__=='__main__':
    for k in ('ordered','standard'): stamp(k)
    readme()
