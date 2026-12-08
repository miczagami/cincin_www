"""Turn the 2x PNG captures in ./final into the WebP files the site serves (public/screens/)."""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'public', 'screens')
NAMES = {
    'scan-confirm': 'scan', 'play': 'play-wheel', 'results': 'results', 'open': 'find-a-game',
    'lobby': 'lobby', 'setup-2': 'taste-levels', 'palate-2': 'palate-profile',
    'wrapped': 'palate-wrapped', 'club': 'club-standings', 'season-end': 'season-awards',
}
for src, dst in NAMES.items():
    im = Image.open(os.path.join(HERE, 'final', f'{src}.png')).convert('RGB')
    im = im.resize((600, round(im.height * 600 / im.width)), Image.LANCZOS)
    im.save(os.path.join(OUT, f'{dst}.webp'), 'WEBP', quality=82, method=6)
    print(dst)
