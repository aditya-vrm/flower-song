/**
 * 12 Scenic Chapters & Atmospheric Sky Keyframes (0.0 -> 1.0)
 */
window.Valley = window.Valley || {};

window.Valley.CHAPTERS = [
  { numeral: "01", name: "Midnight Awakening", subtitle: "Stems rise beneath a quiet crescent moon", start: 0.0, end: 0.083 },
  { numeral: "02", name: "The Astral Meadow", subtitle: "Fireflies gather in deep starlit indigo", start: 0.083, end: 0.166 },
  { numeral: "03", name: "Pre-Dawn Mist", subtitle: "A violet hush settles across the valley floor", start: 0.166, end: 0.25 },
  { numeral: "04", name: "Rose Dawn", subtitle: "First warm light touches the sleeping petals", start: 0.25, end: 0.333 },
  { numeral: "05", name: "Golden Sunrise", subtitle: "Sunbeams break over distant rolling ridges", start: 0.333, end: 0.416 },
  { numeral: "06", name: "Morning Breeze", subtitle: "Soft clouds drift across crisp azure air", start: 0.416, end: 0.5 },
  { numeral: "07", name: "Sunlit Day Meadow", subtitle: "Wildflowers open wide to radiant afternoon sky", start: 0.5, end: 0.583 },
  { numeral: "08", name: "Alpine Mountains", subtitle: "Snow-dusted peaks climb above the pine ridges", start: 0.583, end: 0.666 },
  { numeral: "09", name: "The Great Waterfall", subtitle: "Silver cascades plunge into sunlit mist", start: 0.666, end: 0.75 },
  { numeral: "10", name: "Blossom Wind Valley", subtitle: "Loose petals drift across warm canyon haze", start: 0.75, end: 0.833 },
  { numeral: "11", name: "Crimson Sunset", subtitle: "Amber dusk paints the hills before nightfall", start: 0.833, end: 0.916 },
  { numeral: "12", name: "Starlit Finale Horizon", subtitle: "A calm wide horizon beneath returning stars", start: 0.916, end: 1.0 }
];

window.Valley.SKY_KEYFRAMES = [
  { p: 0.0, top: [5, 6, 11], mid: [8, 10, 19], bot: [13, 16, 28], daylight: 0.0 },
  { p: 0.09, top: [8, 12, 28], mid: [15, 22, 48], bot: [24, 34, 66], daylight: 0.04 },
  { p: 0.18, top: [20, 18, 44], mid: [44, 32, 68], bot: [84, 52, 82], daylight: 0.14 },
  { p: 0.27, top: [38, 32, 66], mid: [112, 58, 88], bot: [216, 128, 112], daylight: 0.35 },
  { p: 0.36, top: [54, 84, 130], mid: [206, 136, 102], bot: [246, 206, 132], daylight: 0.68 },
  { p: 0.45, top: [68, 132, 188], mid: [134, 186, 226], bot: [216, 236, 250], daylight: 0.94 },
  { p: 0.54, top: [46, 118, 184], mid: [108, 180, 228], bot: [204, 234, 248], daylight: 1.0 },
  { p: 0.63, top: [54, 120, 178], mid: [122, 178, 218], bot: [212, 232, 244], daylight: 0.96 },
  { p: 0.72, top: [46, 106, 158], mid: [110, 168, 208], bot: [198, 228, 238], daylight: 0.92 },
  { p: 0.8, top: [68, 100, 140], mid: [156, 134, 154], bot: [228, 176, 144], daylight: 0.65 },
  { p: 0.89, top: [34, 34, 68], mid: [124, 62, 92], bot: [226, 136, 92], daylight: 0.32 },
  { p: 1.0, top: [8, 11, 22], mid: [15, 20, 38], bot: [24, 30, 52], daylight: 0.02 }
];
