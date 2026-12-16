// Sample landscapes. The files and photographers are listed in VISUAL-CREDITS.md.
export const album = [
    { id: "zrh2", width: 502, height: 740, alt: "Snow-covered mountains reflected in a lake at dusk" },
    { id: "kix0", width: 493, height: 740, alt: "A narrow street leading to a pagoda at sunset" },
    { id: "icn0", width: 555, height: 740, alt: "The city skyline in golden evening light" },
    { id: "cju4", width: 740, height: 493, alt: "A small island off the coast" },
    { id: "zrh0", width: 740, height: 493, alt: "Sunset over a mountain lake" },
    { id: "hkt0", width: 740, height: 416, alt: "Longtail boats near a limestone island" },
    { id: "icn3", width: 740, height: 493, alt: "A busy street with a mountain in the distance" },
    { id: "icn6", width: 493, height: 740, alt: "City towers against the mountains at dusk" },
    { id: "cju2", width: 493, height: 740, alt: "The ocean seen from a hilltop" },
    { id: "cju5", width: 740, height: 416, alt: "A view of the sea from a cliff" },
    { id: "kix2", width: 493, height: 740, alt: "A pagoda rising above green trees" },
    { id: "kix4", width: 555, height: 740, alt: "A pagoda above the surrounding rooftops" },
    { id: "hkt5", width: 740, height: 416, alt: "A longtail boat heading toward an island" },
    { id: "hkt3", width: 740, height: 493, alt: "Two longtail boats on a sandy beach" },
    { id: "zrh5", width: 740, height: 493, alt: "Steep peaks towering over a lake" },
]
export const covers = { journal: "ridge", print: "fields" }
export const photo = (id: string) => `/scenes/${id}.webp`
