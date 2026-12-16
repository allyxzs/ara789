#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460): telefone de lata
cliente-servidor; o GIF estica o fio e pendura a etiqueta da quebra."""
from PIL import Image, ImageDraw, ImageFont
import os
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
W, H = 820, 460

def fonte(tam, negrito=False):
    nomes = ["/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf" if negrito
             else "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
             "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
    for n in nomes:
        if os.path.exists(n):
            return ImageFont.truetype(n, tam)
    return ImageFont.load_default()

def lata(d, x, rotulo, sub):
    d.rounded_rectangle([x, 150, x + 150, 340], radius=18, fill=(200, 204, 208), outline=(125, 132, 140), width=4)
    for dx in range(18, 150, 28):
        d.line([x + dx, 156, x + dx, 334], fill=(174, 180, 186), width=7)
    d.rectangle([x + 8, 150, x + 142, 172], fill=(227, 231, 234))
    d.rectangle([x + 22, 222, x + 128, 262], fill=(247, 234, 210), outline=(122, 92, 62), width=2)
    d.text((x + 75, 242), rotulo, font=fonte(19, True), fill=(43, 33, 24), anchor="mm")
    d.text((x + 75, 292), sub, font=fonte(14), fill=(74, 58, 40), anchor="mm")

def cena(quadro=11):
    img = Image.new("RGB", (W, H), (242, 223, 186))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 352, W, H], fill=(154, 111, 66))
    d.text((410, 34), "ARA 789", font=fonte(15, True), fill=(146, 43, 33), anchor="mm")
    d.text((410, 66), "gRPC Studio", font=fonte(34, True), fill=(43, 33, 24), anchor="mm")
    d.text((410, 100), "o numero do campo e o contrato", font=fonte(16), fill=(122, 92, 62), anchor="mm")
    lata(d, 60, "cliente", "v1")
    lata(d, 610, "servidor", "v2 - Pedidos")
    # fio catenaria aproximada; sobe conforme o quadro (esticando)
    flecha = 96 - min(quadro, 8) * 7
    pontos = []
    for i in range(41):
        t = i / 40
        x = 210 + t * 400
        y = 240 + flecha * 4 * t * (1 - t)
        pontos.append((x, y))
    d.line(pontos, fill=(93, 70, 48), width=4)
    if quadro >= 7:
        y = 240 + flecha + 8
        d.line([410, y, 410, y + 22], fill=(93, 70, 48), width=3)
        d.rounded_rectangle([292, y + 22, 528, y + 64], radius=6, fill=(255, 248, 230), outline=(192, 57, 43), width=3)
        d.text((410, y + 43), "numero 3 reutilizado!", font=fonte(17, True), fill=(146, 43, 33), anchor="mm")
    # central de cabos
    for i, cor in enumerate([(192, 57, 43), (36, 113, 163), (34, 153, 84), (183, 149, 11), (43, 33, 24), (43, 33, 24)]):
        x = 320 + i * 38
        d.ellipse([x, 392, x + 26, 418], fill=cor, outline=(93, 70, 48), width=4)
    return img

def main():
    os.makedirs(os.path.join(RAIZ, "assets"), exist_ok=True)
    cena(11).save(os.path.join(RAIZ, "assets", "print.png"))
    quadros = [cena(q) for q in range(12)]
    quadros[0].save(os.path.join(RAIZ, "assets", "demo.gif"), save_all=True,
                    append_images=quadros[1:], duration=200, loop=0)
    print("print.png e demo.gif gerados")

if __name__ == "__main__":
    main()
