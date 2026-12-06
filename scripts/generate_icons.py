"""Generate 192x192 and 512x512 PWA PNG icons featuring Remi the Rhodesian Ridgeback."""
from PIL import Image, ImageDraw
import os


def draw_remi_icon(size: int, out_path: str) -> None:
    s = size / 512.0
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Background rounded square (#0F766E)
    radius = int(104 * s)
    draw.rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=(15, 118, 110, 255))

    # Subtle inner ring
    draw.ellipse(
        [int(48 * s), int(48 * s), int(464 * s), int(464 * s)],
        fill=(17, 94, 89, 255),
    )

    # Floppy ears (#9A5423)
    draw.polygon(
        [
            (int(142 * s), int(188 * s)),
            (int(96 * s), int(250 * s)),
            (int(108 * s), int(336 * s)),
            (int(156 * s), int(324 * s)),
            (int(168 * s), int(224 * s)),
        ],
        fill=(148, 79, 32, 255),
    )
    draw.polygon(
        [
            (int(370 * s), int(188 * s)),
            (int(416 * s), int(250 * s)),
            (int(404 * s), int(336 * s)),
            (int(356 * s), int(324 * s)),
            (int(344 * s), int(224 * s)),
        ],
        fill=(148, 79, 32, 255),
    )

    # Head (#C97A40 wheaten red)
    draw.ellipse(
        [int(140 * s), int(134 * s), int(372 * s), int(374 * s)],
        fill=(201, 122, 64, 255),
    )

    # Subtle dorsal ridge crest on forehead
    draw.polygon(
        [
            (int(242 * s), int(152 * s)),
            (int(256 * s), int(112 * s)),
            (int(270 * s), int(152 * s)),
        ],
        fill=(132, 67, 24, 255),
    )

    # Muzzle (#E6A973)
    draw.ellipse(
        [int(194 * s), int(258 * s), int(318 * s), int(350 * s)],
        fill=(230, 169, 115, 255),
    )

    # Nose (#2A1B12)
    draw.ellipse(
        [int(230 * s), int(266 * s), int(282 * s), int(300 * s)],
        fill=(42, 27, 18, 255),
    )

    # Smile
    draw.arc(
        [int(228 * s), int(296 * s), int(284 * s), int(328 * s)],
        start=15,
        end=165,
        fill=(42, 27, 18, 255),
        width=max(2, int(6 * s)),
    )

    # Eyes
    for cx in (208, 304):
        draw.ellipse(
            [int((cx - 15) * s), int(208 * s), int((cx + 15) * s), int(238 * s)],
            fill=(42, 27, 18, 255),
        )
        draw.ellipse(
            [int((cx - 5) * s), int(214 * s), int((cx + 6) * s), int(225 * s)],
            fill=(255, 255, 255, 255),
        )

    # ICU Teal Collar + Gold Tag
    draw.arc(
        [int(156 * s), int(312 * s), int(356 * s), int(404 * s)],
        start=20,
        end=160,
        fill=(20, 184, 166, 255),
        width=max(4, int(22 * s)),
    )
    draw.ellipse(
        [int(236 * s), int(384 * s), int(276 * s), int(424 * s)],
        fill=(253, 230, 138, 255),
        outline=(180, 83, 9, 255),
        width=max(2, int(4 * s)),
    )

    img.save(out_path, "PNG")


if __name__ == "__main__":
    os.makedirs("public", exist_ok=True)
    draw_remi_icon(192, "public/icon-192.png")
    draw_remi_icon(512, "public/icon-512.png")
    print("Generated public/icon-192.png and public/icon-512.png")
