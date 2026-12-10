from PIL import Image,ImageDraw
from pathlib import Path
# Original procedural pixel sprites. Columns: animation frames; rows: action x direction.
W,H=48,64
for appearance in ('standard','glasses','hijab'):
 for uniform in ('navy','royal'):
  sheet=Image.new('RGBA',(W*4,H*24)); blue='#214b88' if uniform=='royal' else '#16366a'; light='#3865a0' if uniform=='royal' else '#285087'
  for act in range(6):
   for direction in range(4):
    for f in range(4):
     im=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(im); bob=[0,1,0,1][f] if act==1 else 0; seated=act>=2; y=6+bob+(9 if seated else 0); skin='#e6b58d'; dark='#202c40'; back=direction==2; side=direction in (1,3); sign=1 if direction==1 else -1
     def box(coords,c):d.rectangle(coords,fill=c)
     # shoes and legs, walking stride
     stride=[-4,0,4,0][f] if act==1 else 0
     box((16,42+y,21,53+y- (9 if seated else 0)),dark);box((26,42+y,31,53+y-(9 if seated else 0)),dark)
     if not seated:
      box((13,52+y+stride//2,22,55+y+stride//2),'#151d2b');box((25,52+y-stride//2,34,55+y-stride//2),'#151d2b')
     else:box((14,53,23,57),'#151d2b');box((26,53,35,57),'#151d2b')
     d.polygon([(15,y+21),(31,y+21),(35,y+27),(32,y+43),(16,y+43),(13,y+27)],fill=blue);box((16,y+24,19,y+40),light);box((30,y+28,32,y+42),'#10264c')
     arm=[0,2,0,-2][f] if act in (1,2,5) else 0
     for x,offset in [(10,arm),(33,-arm)]:
      box((x,y+25+offset,x+5,y+37+offset),blue);box((x,y+36+offset,x+5,y+40+offset),skin)
     if not back:
      d.line([(19,y+23),(24,y+34),(29,y+23)],fill='#e3b749',width=1);box((22,y+34,26,y+39),'#f2f3e8');box((28,y+27,31,y+28),'#e3b749')
     d.rounded_rectangle((12,y,35,y+24),radius=7,fill='#202631' if appearance!='hijab' else '#153971')
     if not back:
      d.rounded_rectangle((15,y+6,32,y+22),radius=4,fill=skin);box((16,y+7,30,y+9),'#d79d77')
      if side:box((24+sign*4,y+12,25+sign*4,y+14),'#292936')
      else:box((19,y+12,20,y+14),'#292936');box((27,y+12,28,y+14),'#292936')
      box((22,y+18,26,y+18),'#ad735b')
      if appearance=='glasses':d.rectangle((16,y+10,22,y+15),outline='#242c3a');d.rectangle((25,y+10,31,y+15),outline='#242c3a');d.line((22,y+12,25,y+12),fill='#242c3a')
     if appearance=='hijab':d.polygon([(12,y+9),(15,y+20),(24,y+25),(33,y+20),(35,y+9),(37,y+30),(24,y+34),(10,y+30)],fill='#1d427e');
     if act==3:box((15,y+32,32,y+42),'#f0e7d7');box((23,y+32,24,y+42),'#a6a7a5')
     if act==4:box((30,y+28,37,y+36),'#f7f7ef');d.rectangle((37,y+30,39,y+34),outline='#f7f7ef')
     # Extra pixel-level garment and facial detailing.
     if not back:
      d.line((18,y+24,21,y+28),fill='#8ba4c0');d.line((30,y+24,27,y+28),fill='#8ba4c0');d.line((24,y+40,24,y+43),fill='#10264c')
      if appearance!='hijab':
       d.line((16,y+4,28,y+3),fill='#404958',width=1);d.line((17,y+5,25,y+4),fill='#343e4d')
      if act!=3:
       d.point((25,y+39),fill='#d8ac45');d.point((25,y+42),fill='#d8ac45')
      if not side:
       d.point((19,y+12),fill='#faf4e9');d.point((27,y+12),fill='#faf4e9');d.point((24,y+16),fill='#c18b6d')
     else:d.line((19,y+25,30,y+25),fill=light)
     sheet.alpha_composite(im,(f*W,(act*4+direction)*H))
  sheet.save(Path(__file__).resolve().parents[1]/'web'/'assets'/f'sprite-{appearance}-{uniform}.png')
