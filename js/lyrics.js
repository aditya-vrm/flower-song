/**
 * Synchronized Lyrics & 12-Chapter Scenic Progression
 * Song: Ravyn Lenae - Love Me Not (Official Music Video).mp3 (~218.72s)
 *
 * Easily fine-tune any line by adjusting `time` (start in seconds),
 * `end` (fade-out start in seconds), or `text`.
 */
window.ValleyConfig = window.ValleyConfig || {};

window.ValleyConfig.ZONES = [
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

window.ValleyConfig.LYRICS = [
  // Spoken Intro
  { time: 0.4, end: 2.6, text: "How did I get here?" },
  { time: 3.1, end: 6.4, text: "Hey, Ray\u2026 come home" },
  { time: 11.7, end: 16.8, text: "Come home" },

  // Verse 1
  { time: 22.6, end: 26.3, text: "See, right now, I need you, I'll meet you somewhere now" },
  { time: 26.7, end: 30.5, text: "You up now, I see you, I get you, take care now" },
  { time: 30.9, end: 34.7, text: "Slow down, be cool, I miss you, come here now" },
  { time: 35.1, end: 38.9, text: "It's yours now, keep it, I'll hold out until now" },
  { time: 39.3, end: 41.2, text: "I need you right now" },
  { time: 41.5, end: 43.7, text: "Once I leave you, I'm strung out" },
  { time: 44.0, end: 47.6, text: "If I get you, I'm slowly breaking down" },

  // Chorus 1
  { time: 48.1, end: 51.9, text: "And oh, it's hard to see you, but I wish you were right here" },
  { time: 52.3, end: 56.1, text: "Oh, it's hard to leave you when I get you everywhere" },
  { time: 56.5, end: 60.3, text: "All this time I'm thinking we could never be a pair" },
  { time: 60.7, end: 64.5, text: "Oh, no, I don't need you, but I miss you, come here" },
  { time: 64.9, end: 68.6, text: "And oh, it's hard to see you, but I wish you were right here" },
  { time: 69.0, end: 72.8, text: "Oh, it's hard to leave you when I get you everywhere" },
  { time: 73.2, end: 77.0, text: "All this time I'm thinking I'm strong enough to sink in" },
  { time: 77.4, end: 81.8, text: "Oh, no, I don't need you, but I miss you, come here" },

  // Post-Chorus 1
  { time: 82.3, end: 84.1, text: "He love me not, he loves me" },
  { time: 84.4, end: 86.2, text: "He holds me tight, then lets me go" },
  { time: 86.6, end: 88.4, text: "He love me not, he loves me" },
  { time: 88.7, end: 91.1, text: "He holds me tight, then lets me go" },

  // Verse 2
  { time: 91.6, end: 95.4, text: "Soon as you leave me, we always lose connection" },
  { time: 95.8, end: 99.6, text: "It's getting messy, I'm fiending for your affection" },
  { time: 100.0, end: 103.8, text: "Don't loosen your grip, got a hold on me" },
  { time: 104.2, end: 107.9, text: "Now, forever, let's get back together" },

  // Pre-Chorus
  { time: 108.3, end: 112.1, text: "Lord, take it, so far away" },
  { time: 112.5, end: 116.3, text: "I'm faded, pray we don't break" },
  { time: 116.7, end: 118.6, text: "I want you to" },
  { time: 119.0, end: 123.3, text: "Take me up and down and round and round again" },

  // Chorus 2
  { time: 124.3, end: 128.1, text: "And oh, it's hard to see you, but I wish you were right here" },
  { time: 128.5, end: 132.3, text: "Oh, it's hard to leave you when I get you everywhere" },
  { time: 132.7, end: 136.5, text: "All this time I'm thinking we could never be a pair" },
  { time: 136.9, end: 140.7, text: "Oh, no, I don't need you, but I miss you, come here" },
  { time: 141.1, end: 144.9, text: "And oh, it's hard to see you, but I wish you were right here" },
  { time: 145.3, end: 149.0, text: "Oh, it's hard to leave you when I get you everywhere" },
  { time: 149.4, end: 153.2, text: "All this time I'm thinking I'm strong enough to sink in" },
  { time: 153.6, end: 157.8, text: "Oh, no, I don't need you, but I miss you, come here" },

  // Post-Chorus 2
  { time: 158.2, end: 160.0, text: "He love me not, he loves me" },
  { time: 160.3, end: 162.1, text: "He holds me tight, then lets me go" },
  { time: 162.4, end: 164.2, text: "He love me not, he loves me" },
  { time: 164.5, end: 166.3, text: "He holds me tight, then lets me go" },
  { time: 166.6, end: 168.4, text: "He love me not, he loves me" },
  { time: 168.7, end: 170.5, text: "He holds me tight, then lets me go" },
  { time: 170.8, end: 172.6, text: "He love me not, he loves me" },
  { time: 172.9, end: 174.8, text: "He holds me tight, then lets me go" },

  // Bridge
  { time: 175.1, end: 178.9, text: "You call and say that you're sorry at the end of the night" },
  { time: 179.3, end: 183.0, text: "Wake up in the morning, everything's alright" },
  { time: 183.4, end: 187.1, text: "At the end of the story, you're holding me tight" },
  { time: 187.5, end: 191.2, text: "I don't need to worry, am I out of my mind?" },

  // Final Chorus
  { time: 191.6, end: 195.4, text: "And oh, it's hard to see you, but I wish you were right here" },
  { time: 195.8, end: 199.6, text: "Oh, it's hard to leave you when I get you everywhere" },
  { time: 200.0, end: 203.7, text: "All this time I'm thinking I'm strong enough to sink in" },
  { time: 204.1, end: 208.3, text: "Oh, no, I don't need you, but I miss you, come here" },

  // Outro
  { time: 208.8, end: 215.5, text: "Mmm\u2026" }
];
