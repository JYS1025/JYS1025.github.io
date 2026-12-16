# Visual credits

The Music card uses three original synthesized demo recordings, “Afterglow”, “Low Tide” and “Night Bus”.
The Photographs card is a selection of the sample Unsplash scenes credited below.
The paper record sleeves use the same sample photographs. Replace the selections in `components/sections/home-media.tsx` when personal media is ready.

The playground's steering network is trained locally on synthetic steering examples with `node scripts/train-driver.mjs`.
Imitation adapts the turns and timing of a short in-memory recording to the next ring. Driving data is never uploaded.

The About page uses the blue and white KAIST logos from [KAIST’s official visual identity resources](https://www.kaist.ac.kr/kr/html/kaist/010401.html) to identify the author's affiliation.

The About page features [BB-8 rolling robot](https://sketchfab.com/3d-models/bb-8-rolling-robot-9ee6fcde4f014ac6b8e11227e55ce499) by [paukoff](https://sketchfab.com/paukoff), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The supplied [original GLB](https://huggingface.co/datasets/allenai/objaverse/blob/main/glbs/000-075/9ee6fcde4f014ac6b8e11227e55ce499.glb) was adapted into `public/bb-8.glb`. The web version keeps the original texture, combines the meshes into a body and a dome with a shared pivot, and removes the background, floor, dust, shadow and recorded animation. The page supplies its own lighting, contact shadow, rolling motion and pointer tracking. The static illustration in `public/bb-8.svg` is the fallback when WebGL is unavailable.

The archived globe texture, `public/land.png`, uses [Natural Earth shaded relief](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-shaded-relief/) and [land polygons](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/) at 1:50m. Both datasets are [public domain](https://www.naturalearthdata.com/about/terms-of-use/).

The home previews and the optional rolling camera prototype use landscape photographs from [Unsplash](https://unsplash.com/license). These are illustrative images. Each link leads to the original image and photographer.

- `ridge.webp` · [Rolling hills bathed in warm sunset light](https://unsplash.com/photos/rolling-hills-bathed-in-warm-sunset-light-i0nK0UTw1kE)
- `fields.webp` · [Rolling hills with trees and fields at sunset by T](https://unsplash.com/photos/rolling-hills-with-trees-and-fields-at-sunset-t-trAwWFkBY)
- `icn0.webp` · [City skyline at golden hour by Comodo](https://unsplash.com/photos/city-skyline-at-golden-hour-oZP1jWGxVpA)
- `icn3.webp` · [A busy city street with a mountain in the background by Ji Yong Won](https://unsplash.com/photos/a-busy-city-street-with-a-mountain-in-the-background-DJ7P4eIiNks)
- `icn6.webp` · [City skyline with modern buildings and mountains at dusk by IRa Kang](https://unsplash.com/photos/city-skyline-with-modern-buildings-and-mountains-at-dusk-_2FQPqwyHws)
- `kix0.webp` · [Traditional street with pagoda at sunset by PJH](https://unsplash.com/photos/traditional-street-with-pagoda-at-sunset-ErFt-wgrOFg)
- `kix2.webp` · [A japanese pagoda rises above green trees by Johan Mouchet](https://unsplash.com/photos/a-japanese-pagoda-rises-above-green-trees-B7Ra-lA09Ik)
- `kix4.webp` · [A japanese pagoda rises above surrounding buildings by Yash Banka](https://unsplash.com/photos/a-japanese-pagoda-rises-above-surrounding-buildings-tX-7RYjOhlo)
- `zrh0.webp` · [Sunset over a serene mountain lake](https://unsplash.com/photos/sunset-over-a-serene-mountain-lake-1Kcgpq1ap9E)
- `zrh2.webp` · [Snow-capped mountains reflected in a lake at sunset](https://unsplash.com/photos/snow-capped-mountains-reflected-in-a-lake-at-sunset-3epCdVoYCds)
- `zrh5.webp` · [Mountains tower over a serene lake](https://unsplash.com/photos/mountains-tower-over-a-serene-lake-JzlFykB6YBQ)
- `hkt0.webp` · [Longtail boats on a tropical beach with a rocky island](https://unsplash.com/photos/longtail-boats-on-a-tropical-beach-with-a-rocky-island-DX1e0lTvJuc)
- `hkt3.webp` · [Two longtail boats rest on a sandy beach by bartosz wojciechowski](https://unsplash.com/photos/two-longtail-boats-rest-on-a-sandy-beach-0Bm-H8WCHRQ)
- `hkt5.webp` · [A longtail boat sails towards a tropical island](https://unsplash.com/photos/a-longtail-boat-sails-towards-a-tropical-island-iqJur83Y99E)
- `cju2.webp` · [A view of the ocean from the top of a hill by Finn](https://unsplash.com/photos/a-view-of-the-ocean-from-the-top-of-a-hill-8ARZHqosDC4)
- `cju4.webp` · [A body of water with a small island in the distance by Anna Ladusch](https://unsplash.com/photos/a-body-of-water-with-a-small-island-in-the-distance-BB7UQRuJDLU)
- `cju5.webp` · [A view of the ocean from a cliff by Jie Yeu Teoh](https://unsplash.com/photos/a-view-of-the-ocean-from-a-cliff-JZPzPUSeTR8)
