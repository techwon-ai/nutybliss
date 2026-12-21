import sys, os, numpy as np, onnxruntime as ort
from PIL import Image
M = os.environ.get('MODELS', 'models')
so = ort.SessionOptions(); so.intra_op_num_threads = os.cpu_count()
ES = ort.InferenceSession(f'{M}/esrgan.onnx', so, providers=['CPUExecutionProvider'])
BR = None

def esrgan(img):  # img: HxWx3 float 0..1 -> 4x
    T, O = 64, 8; S = 4
    h, w, _ = img.shape
    pad = np.pad(img, ((O, O + T), (O, O + T), (0, 0)), mode='reflect')
    out = np.zeros(((h) * S, (w) * S, 3), np.float32)
    step = T - 2 * O
    for y in range(0, h, step):
        for x in range(0, w, step):
            tile = pad[y:y + T, x:x + T].transpose(2, 0, 1)[None].astype(np.float32)
            r = ES.run(None, {'input.1': tile})[0][0].transpose(1, 2, 0)
            core = r[O * S:(O + step) * S, O * S:(O + step) * S]
            hh = min(step, h - y) * S; ww = min(step, w - x) * S
            out[y * S:y * S + hh, x * S:x * S + ww] = core[:hh, :ww]
    return np.clip(out, 0, 1)

def mask(img):  # HxWx3 0..1 -> HxW alpha 0..1
    global BR
    if BR is None: BR = ort.InferenceSession(f'{M}/birefnet_lite.onnx', so, providers=['CPUExecutionProvider'])
    h, w, _ = img.shape
    x = np.asarray(Image.fromarray((img * 255).astype(np.uint8)).resize((1024, 1024), Image.BICUBIC), np.float32) / 255
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    m = BR.run(None, {'input_image': x.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]
    if m.min() < 0 or m.max() > 1: m = 1 / (1 + np.exp(-m))
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255

def product(src, dst):
    a = np.asarray(Image.open(src).convert('RGB'), np.float32) / 255
    up = esrgan(a)
    al = mask(up)
    rgba = np.dstack([up, al])
    Image.fromarray((rgba * 255 + .5).astype(np.uint8), 'RGBA').save(dst, 'WEBP', quality=92, method=6)
    print('product', os.path.basename(dst), up.shape[1], 'x', up.shape[0], 'alpha mean %.2f' % al.mean())

def logo(src, dst):
    a = np.asarray(Image.open(src).convert('RGB'), np.float32) / 255
    up = esrgan(esrgan(a))  # 16x
    al = np.clip((1 - up.min(axis=2)) * 1.08, 0, 1)  # white -> transparent
    al[al < 0.04] = 0
    rgb = np.where(al[..., None] > 0, (up - (1 - al[..., None])) / np.maximum(al[..., None], 1e-3), 0)
    rgba = np.dstack([np.clip(rgb, 0, 1), al])
    im = Image.fromarray((rgba * 255 + .5).astype(np.uint8), 'RGBA')
    im = im.crop(im.getbbox())
    im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
    im.save(dst, 'WEBP', quality=95, method=6)
    a = np.asarray(im).copy(); r, g, b = (a[..., i].astype(int) for i in range(3))
    dark = (r - np.maximum(g, b)) < 60           # everything except the red 'i'
    a[dark, :3] = 255
    Image.fromarray(a, 'RGBA').save(dst.replace('.webp', '-white.webp'), 'WEBP', quality=95, method=6)
    print('logo', os.path.basename(dst), im.size)

if __name__ == '__main__':
    kind, src, dst = sys.argv[1:4]
    (product if kind == 'product' else logo)(src, dst)
