from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc",30)
def sheet(out,cols,w,items):
    ims=[]
    for p,t in items:
        i=Image.open("shots/"+p).convert("RGB");i=i.resize((w,int(i.height*w/i.width)));o=Image.new("RGB",(w,i.height+46),"#14171d");o.paste(i,(0,46));ImageDraw.Draw(o).text((12,8),t,font=f,fill="white");ims.append(o)
    h=max(i.height for i in ims);S=Image.new("RGB",(cols*w,-(-len(ims)//cols)*h),"#14171d")
    for k,i in enumerate(ims):S.paste(i,(k%cols*w,k//cols*h))
    S.save(out,quality=88)
sheet("preview/proof/damage.jpg",3,760,[(f"d1/{c}_{l}.png",f"{c.title()}, {t}") for c in("falcon","ember","tide","formula","kente","shogun") for l,t in(("1light","light"),("2medium","medium"),("3hard","hard"))])
sheet("preview/proof/tree_stop.jpg",2,560,[("test/phone_treestop.png","Lamp post, 60 mph, Gas still held"),("l1/phone_crash.png","Tree, 60 mph")])
sheet("preview/proof/real_life.jpg",2,900,[("l1/ipad_garage.png","Garage"),("l1/ipad_fuel.png","Petrol station"),("l1/ipad_works.png","Roadworks"),("l1/ipad_rain.png","Rain"),("l1/ipad_dusk.png","Evening"),("more/traffic.png","Traffic hit")])
