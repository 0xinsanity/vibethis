"""Generate PNG icons for the Vibe Code It? Chrome extension."""
import struct, zlib, math, os

def make_png(width, height, pixels):
    def chunk(tag, data):
        c = zlib.crc32(tag + data) & 0xffffffff
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', c)
    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0))
    raw = b''
    for y in range(height):
        raw += b'\x00'
        for x in range(width):
            r, g, b, a = pixels[y * width + x]
            raw += bytes([r, g, b, a])
    idat = chunk(b'IDAT', zlib.compress(raw, 9))
    iend = chunk(b'IEND', b'')
    return sig + ihdr + idat + iend

def lerp(a, b, t):
    return int(a + (b - a) * t)

def star_verts(cx, cy, outer_r, inner_r, n=5):
    verts = []
    for i in range(n * 2):
        angle = math.radians(-90 + i * 180 / n)
        r = outer_r if i % 2 == 0 else inner_r
        verts.append((cx + r * math.cos(angle), cy + r * math.sin(angle)))
    return verts

def point_in_poly(x, y, poly):
    inside = False
    j = len(poly) - 1
    for i, (xi, yi) in enumerate(poly):
        xj, yj = poly[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi) + xi):
            inside = not inside
        j = i
    return inside

def draw_icon(size):
    bg_top = (109, 40, 217)    # purple
    bg_bot = (15, 118, 60)     # green
    gold = (255, 214, 0, 255)
    transparent = (0, 0, 0, 0)

    r_corner = max(2, size // 5)
    cx = cy = size / 2.0
    verts = star_verts(cx, cy, size * 0.41, size * 0.17)

    pixels = []
    for y in range(size):
        for x in range(size):
            # Rounded corners
            ccx, ccy = None, None
            if x < r_corner and y < r_corner:
                ccx, ccy = r_corner, r_corner
            elif x >= size - r_corner and y < r_corner:
                ccx, ccy = size - r_corner - 1, r_corner
            elif x < r_corner and y >= size - r_corner:
                ccx, ccy = r_corner, size - r_corner - 1
            elif x >= size - r_corner and y >= size - r_corner:
                ccx, ccy = size - r_corner - 1, size - r_corner - 1
            if ccx is not None and ((x - ccx)**2 + (y - ccy)**2)**0.5 > r_corner:
                pixels.append(transparent)
                continue

            # Diagonal gradient background
            t = (x + y) / (size * 2 - 2)
            bg = (lerp(bg_top[0], bg_bot[0], t),
                  lerp(bg_top[1], bg_bot[1], t),
                  lerp(bg_top[2], bg_bot[2], t), 255)

            # Gold star (sample centre of pixel)
            pixels.append(gold if point_in_poly(x + 0.5, y + 0.5, verts) else bg)

    return pixels

def save_icon(size, path):
    data = make_png(size, size, draw_icon(size))
    with open(path, 'wb') as f:
        f.write(data)
    print(f'  Created {path} ({size}x{size})')

os.makedirs('extension/icons', exist_ok=True)
print('Generating star icons...')
save_icon(16, 'extension/icons/icon16.png')
save_icon(48, 'extension/icons/icon48.png')
save_icon(128, 'extension/icons/icon128.png')
print('Done.')
