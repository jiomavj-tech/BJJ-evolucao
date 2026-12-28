from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import base64, json
root=Path('ux-audit')
names={'inicio':'Início','diario':'Diário • registro','diario-historico':'Diário • histórico','biblioteca':'Biblioteca • topo','biblioteca-busca':'Biblioteca • busca','ajustes':'Ajustes • perfil','ajustes-backup':'Ajustes • backup'}
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',24)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
pages=[]
for k,title in names.items():
    canvas=Image.new('RGB',(824,944),'#f4f5f7')
    d=ImageDraw.Draw(canvas)
    d.text((15,10),title,fill='#17251b',font=font)
    d.text((15,43),'Produção v1.0 / cache v11',fill='#334858',font=small)
    d.text((429,43),'Candidata v1.2 / cache v12',fill='#334858',font=small)
    for x,version in [(15,'base'),(419,'candidate')]:
        im=Image.open(root/f'{version}-{k}.png').convert('RGB')
        canvas.paste(im,(x,68))
    d.text((15,919),'390 × 844 px • Chromium simulado • dados sintéticos • mesma origem/perfil isolado',fill='#334858',font=small)
    out=root/f'comparativo-{k}.jpg'
    canvas.save(out,quality=88,optimize=True)
    pages.append(canvas)
    data=base64.b64encode(out.read_bytes()).decode()
    for i in range(0,len(data),3000): print(f'UXIMG:{k}:{i//3000:04d}:{data[i:i+3000]}')
pages[0].save(root/'comparativo-bjj-390.pdf',save_all=True,append_images=pages[1:],resolution=120.0)
