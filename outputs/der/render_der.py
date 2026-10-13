from PIL import Image, ImageDraw, ImageFont
import re
from pathlib import Path
root=Path.cwd()
schema=(root/'prisma/schema.prisma').read_text()
models={}
for name, body in re.findall(r'model (\w+) \{(.*?)\n\}',schema,re.S):
 rows=[]
 for line in body.strip().splitlines():
  bits=line.split()
  if len(bits)<2: continue
  field,typ=bits[:2]
  if typ.rstrip('?[]') not in ['String','Decimal','Json','DateTime','Int','Role','OpportunityStage','SaleType','ProjectStatus','PaymentStatus','ExpenseCategory']: continue
  key='PK' if '@id' in bits else 'FK' if field.endswith('Id') else ''
  if '@unique' in bits: key+= ' UQ'
  rows.append((key.strip(),field,typ))
 models[name]=rows
W,H=2350,2180
im=Image.new('RGB',(W,H),'#f6f8fb'); d=ImageDraw.Draw(im)
fpath='C:/Windows/Fonts/arial.ttf'; bold='C:/Windows/Fonts/arialbd.ttf'
f=ImageFont.truetype(fpath,25); fb=ImageFont.truetype(bold,28); title=ImageFont.truetype(bold,42); small=ImageFont.truetype(fpath,22)
d.text((65,35),'PG Pinturas — Diagrama Entidade-Relacionamento',font=title,fill='#192e43')
d.text((65,92),'Esquema atual • 10 tabelas • PK: chave primária | FK: chave estrangeira | UQ: valor único | ?: opcional',font=small,fill='#526579')
pos={'User':(65,170),'Seller':(65,570),'Customer':(65,1060),'Opportunity':(845,170),'Sale':(845,780),'Project':(845,1390),'Payment':(1645,170),'Commission':(1645,590),'ProjectUpdate':(1645,1050),'Expense':(1645,1510)}
bw=580
boxes={n:(x,y,x+bw,y+64+len(models[n])*37+20) for n,(x,y) in pos.items()}
def edge(a,b,ca,cb,kind='cross',lane=0):
 A=boxes[a]; B=boxes[b]
 if kind=='down':
  p=(A[0]+bw/2,A[3]); q=(B[0]+bw/2,B[1]); pts=[p,q]
 elif kind=='left':
  p=(A[0],A[1]+85+lane*25); q=(B[2],B[1]+85+lane*25); mid=(p[0]+q[0])/2; pts=[p,(mid,p[1]),(mid,q[1]),q]
 else:
  p=(A[2],A[1]+85+lane*26); q=(B[0],B[1]+85+lane*26); mid=(p[0]+q[0])/2+lane*25; pts=[p,(mid,p[1]),(mid,q[1]),q]
 d.line(pts,fill='#7b8fa3',width=3)
 for pt,txt in [(p,ca),(q,cb)]:
  x,y=pt
  ox=10 if x==A[2] or x==B[2] else -55
  if kind=='down':
   ox=10
   if pt==p: y+=40
  bb=d.textbbox((x+ox,y-30),txt,font=small);d.rectangle((bb[0]-3,bb[1]-2,bb[2]+3,bb[3]+2),fill='#f6f8fb');d.text((x+ox,y-30),txt,font=small,fill='#20394f')
edge('User','Seller','1','0..1','down')
edge('Seller','Customer','0..1','0..N','down')
edge('Seller','Opportunity','1','0..N',lane=0)
edge('Seller','Sale','1','0..N',lane=1)
edge('Seller','Project','1','0..N',lane=2)
edge('Customer','Opportunity','1','0..N',lane=3)
edge('Customer','Sale','1','0..N',lane=4)
edge('Customer','Project','1','0..N',lane=5)
edge('Opportunity','Sale','0..1','0..N','down')
edge('Sale','Project','1','0..1','down')
edge('Sale','Payment','1','0..N',lane=0)
edge('Sale','Commission','1','0..N',lane=1)
edge('Project','ProjectUpdate','1','0..N',lane=2)
edge('Project','Expense','0..1','0..N',lane=3)
labels={'User':'Usuários','Seller':'Vendedores','Customer':'Clientes','Opportunity':'Oportunidades','Sale':'Vendas','Project':'Obras','Payment':'Parcelas / recebíveis','Commission':'Comissões','ProjectUpdate':'Histórico da obra','Expense':'Despesas'}
for name,box in boxes.items():
 x,y,x2,y2=box
 d.rounded_rectangle(box,radius=9,fill='white',outline='#8195a8',width=2)
 d.rounded_rectangle((x,y,x2,y+61),radius=9,fill='#234760')
 d.rectangle((x,y+40,x2,y+61),fill='#234760')
 d.text((x+17,y+15),name+' · '+labels[name],font=fb,fill='white')
 for i,(key,field,typ) in enumerate(models[name]):
  yy=y+75+i*37
  if i%2==1: d.rectangle((x+2,yy-3,x2-2,yy+33),fill='#f3f6f9')
  d.text((x+13,yy),key,font=small,fill='#355e7f')
  d.text((x+95,yy),field,font=f,fill='#192e43')
  d.text((x+365,yy),typ,font=small,fill='#526579')
d.text((65,2080),'1 = exatamente um     0..1 = opcional     0..N = zero ou vários',font=fb,fill='#234760')
d.text((65,2125),'Representa o schema.prisma; não inclui os ajustes futuros de metas mensais, autenticação e endereço da obra.',font=small,fill='#526579')
im.save(root/'outputs/der/der-pg-pinturas.png')
