"""Generate original 120px and 180px pixel-art app icons, using only stdlib."""
import sys,struct,zlib
from pathlib import Path
def make(n,path):
    size=60
    pix=[[(18,35,43) for _ in range(size)] for _ in range(size)]
    def rect(x,y,w,h,c):
        for j in range(max(0,y),min(size,y+h)):
            for i in range(max(0,x),min(size,x+w)): pix[j][i]=c
    rect(0,0,60,60,(16,31,37))
    rect(5,5,50,50,(34,60,65))
    rect(7,7,46,46,(20,41,49))
    # Road and a low pixel city with a network signal overhead.
    rect(5,44,50,8,(63,83,82))
    for i in range(11,51,7): rect(i,47,4,1,(219,218,169))
    for x,h,c in [(12,19,(100,150,135)),(23,29,(141,177,151)),(38,23,(87,138,142))]:
        rect(x,44-h,10,h,c)
        for yy in range(48-h,42,6):
            for xx in [x+2,x+6]: rect(xx,yy,2,3,(231,222,173))
    rect(26,9,8,3,(167,237,183));rect(21,13,18,3,(167,237,183));rect(27,17,6,3,(167,237,183))
    rect(8,8,5,5,(167,237,183));rect(47,8,5,5,(167,237,183))
    def chunk(t,d):return struct.pack(">I",len(d))+t+d+struct.pack(">I",zlib.crc32(t+d)&0xffffffff)
    raw=b"".join(b"\0"+bytes(v for x in range(n) for v in pix[y*size//n][x*size//n]) for y in range(n))
    img=b"\x89PNG\r\n\x1a\n"+chunk(b"IHDR",struct.pack(">IIBBBBB",n,n,8,2,0,0,0))+chunk(b"IDAT",zlib.compress(raw,9))+chunk(b"IEND",b"")
    path.write_bytes(img)
root=Path(sys.argv[1]);make(120,root/"AppIcon60@2x.png");make(180,root/"AppIcon60@3x.png")
