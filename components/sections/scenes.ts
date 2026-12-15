// Sample landscapes. The files and photographers are listed in VISUAL-CREDITS.md.
// Covers and the gallery deliberately share one photo list.
export const album = [
    { code: "ICN", photos: ["icn3", "icn0", "icn6"] },
    { code: "CJU", photos: ["cju4", "cju2", "cju5"] },
    { code: "KIX", photos: ["kix0", "kix2", "kix4"] },
    { code: "HKT", photos: ["hkt5", "hkt0", "hkt3"] },
    { code: "ZRH", photos: ["zrh0", "zrh2", "zrh5"] },
]
export const covers = { journal: "ridge", print: "fields" }
export const photo = (id: string) => `/scenes/${id}.webp`
