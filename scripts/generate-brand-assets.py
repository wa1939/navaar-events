from pathlib import Path
import subprocess
ROOT=Path(__file__).resolve().parent.parent

def svg(w,h,body):return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>\n'
def box(x,y,w,h,color,r=0):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{color}"/>'
def writepng(output,s,size):
 out=subprocess.run(['rsvg-convert','-w',str(size)],input=s.encode(),capture_output=True,check=True).stdout
 output.write_bytes(out)
def typeface(x,y,size,weight,color,text,ls=0):return f'<text x="{x}" y="{y}" fill="{color}" font-family="DejaVu Sans, sans-serif" font-size="{size}" font-weight="{weight}" letter-spacing="{ls}">{text}</text>'

# Timetable: three types of blocks and a start marker.
def blocks(ink,contrast):
 return box(2,4,12,9,ink)+box(2,16,7,12,ink)+box(12,16,12,5,ink)+box(12,24,8,4,ink)+box(20,2,11,9,contrast)
ink,paper,poppy='#282137','#faf8f2','#ff6038'
pub=ROOT/'public'; icons=pub/'icons'; art=ROOT/'src/assets/brand';art.mkdir(parents=True,exist_ok=True)
logo=lambda mono=False,mask=False:svg(64,64,('' if mono else box(0,0,64,64,ink,0 if mask else 12))+f'<g transform="translate({14 if mask else 10} {14 if mask else 10}) scale({1.12 if mask else 1.37})">'+blocks('#fff' if mono else paper,'#fff' if mono else poppy)+'</g>')
(art/'logo-mark.svg').write_text(logo());(pub/'favicon.svg').write_text(logo())
for target,size in [('icons/icon-192.png',192),('icons/icon-512.png',512),('icons/apple-touch-icon.png',180),('notification-icon.png',192),('icons/badge-96.png',96),('icons/icon-maskable-192.png',192),('icons/icon-maskable-512.png',512)]:writepng(pub/target,logo('badge' in target,'maskable' in target),size)
for name,clr in [('logo-white.svg',paper),('logo.svg',ink)]:
 (art/name).write_text(svg(196,42,'<g transform="translate(0 5)">'+blocks(clr,poppy)+'</g>'+typeface(40,34,36,700,clr,'Navaar',-1.6)))
artwork=box(0,0,1200,630,paper)+box(0,0,24,630,poppy)+typeface(88,102,22,700,ink,'PROGRAMME   /   VENUE   /   PEOPLE',3)+box(88,143,1024,3,ink)
artwork+=typeface(77,351,145,700,ink,'Navaar',-8)+typeface(90,450,42,400,ink,'Your day, in order.',-1)+typeface(90,552,25,700,ink,'Agenda, passes and updates in one place.')
artwork+='<g transform="translate(797 186) scale(10)">'+blocks(ink,poppy)+'</g>'
writepng(pub/'og-image.png',svg(1200,630,artwork),1200)
