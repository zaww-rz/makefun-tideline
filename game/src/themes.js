// themes.js — 12 harbors. Each theme is a full palette + skyline recipe so
// every harbor reads differently while one renderer draws them all.
export const THEMES = [
  { id:'dawnport', name:'Dawnport', sky:['#2b4a7a','#7fb2d9','#ffd9a0'], sea:'#1d5f7a', deep:'#123c52', hill:'#3a5a6b', sun:'#ffe9a8', sunY:.16, roofs:['#b5482f','#8f3a2a','#c96a3a'], walls:['#f2d8a7','#e8b98a','#d9e2e8','#f6ead2'], accent:'#ffb703', fog:.05 },
  { id:'ember', name:'Ember Quay', sky:['#3a1f4d','#a14a6b','#ff9e5e'], sea:'#274b73', deep:'#16283f', hill:'#4a2c4a', sun:'#ffb27a', sunY:.24, roofs:['#5b2a86','#7a2e5a','#3d2c8f'], walls:['#f4c99b','#e88ca0','#f6e3c5','#cdb4e8'], accent:'#ffd166', fog:.08 },
  { id:'mist', name:'Misthaven', sky:['#5a6b7a','#9db4bd','#dfe9e4'], sea:'#3d6b72', deep:'#24464c', hill:'#54686a', sun:'#f4f1de', sunY:.12, roofs:['#46606b','#5d7a72','#37474f'], walls:['#e8ece7','#cfd8d3','#f2ead8','#b9c9c4'], accent:'#e76f51', fog:.22 },
  { id:'coral', name:'Coral Bay', sky:['#0f6f9f','#37b6d9','#b8f1e8'], sea:'#0e7c86', deep:'#075264', hill:'#1d7a6b', sun:'#fff3b0', sunY:.14, roofs:['#e4572e','#f2a03d','#d1495b'], walls:['#fff1d6','#ffd6a5','#caffbf','#fdffb6'], accent:'#ff5d8f', fog:.03 },
  { id:'night', name:'Lantern Night', sky:['#0b1026','#1d2b53','#3a4a7a'], sea:'#14264a', deep:'#0a1428', hill:'#1a2438', sun:'#f4f1de', sunY:.13, roofs:['#2a3a6b','#46306b','#1f4a5a'], walls:['#8a9bb8','#a8b8d0','#7a8aa8','#c0c8dc'], accent:'#ffd166', fog:.10 },
  { id:'frost', name:'Frost Pier', sky:['#7aa7c7','#b8d4e8','#eef6fb'], sea:'#3a7ca5', deep:'#1d4e6b', hill:'#8aa8b8', sun:'#fff8e1', sunY:.18, roofs:['#546e7a','#78909c','#455a64'], walls:['#f7fbfc','#e3eef4','#d7e6ee','#ffffff'], accent:'#e4572e', fog:.14 },
  { id:'storm', name:'Stormreach', sky:['#2e3a47','#55677a','#93a5b5'], sea:'#274b5e', deep:'#142b38', hill:'#33424e', sun:'#dfe6ea', sunY:.10, roofs:['#37474f','#5a4632','#263238'], walls:['#b0bec5','#90a4ae','#cfd8dc','#a1887f'], accent:'#ffca28', fog:.16 },
  { id:'gold', name:'Gilded Harbor', sky:['#7a4a1f','#d98e4a','#ffe3a3'], sea:'#2a6b7a', deep:'#17424e', hill:'#6b4a2c', sun:'#fff0b3', sunY:.20, roofs:['#8f2d2d','#a85a2a','#6b3a8f'], walls:['#ffe8b3','#f7d08a','#fff3d6','#eac98f'], accent:'#d1495b', fog:.05 },
  { id:'jade', name:'Jade Inlet', sky:['#14532d','#2e8b6b','#b7e4c7'], sea:'#14707a', deep:'#0a444e', hill:'#1b5e4b', sun:'#fefae0', sunY:.15, roofs:['#9d0208','#6a040f','#370617'], walls:['#fefae0','#faedcd','#e9edc9','#ccd5ae'], accent:'#ffb703', fog:.07 },
  { id:'rose', name:'Rosewater', sky:['#6b2d5b','#c65d8f','#ffd6e0'], sea:'#3a5a8c', deep:'#1f3355', hill:'#5b3a5e', sun:'#ffe5ec', sunY:.22, roofs:['#7f1d4d','#a4133c','#5c164e'], walls:['#ffe5ec','#ffc2d4','#fff0f3','#f8bbd0'], accent:'#06d6a0', fog:.06 },
  { id:'iron', name:'Ironworks Dock', sky:['#3c3c44','#6b6b76','#b8b0a0'], sea:'#2f4f5e', deep:'#18303c', hill:'#45454e', sun:'#f2e6c9', sunY:.16, roofs:['#5a3a2e','#6e4a2f','#3e3e46'], walls:['#c9b8a3','#a89880','#d8cbb8','#8f8578'], accent:'#ff8c42', fog:.12 },
  { id:'aurora', name:'Aurora Fjord', sky:['#06121f','#0d2b3e','#14524a'], sea:'#0d3a4a', deep:'#061e2a', hill:'#122a33', sun:'#e0fbfc', sunY:.12, roofs:['#173a4a','#1f4a3a','#2a2a5e'], walls:['#a8c8c0','#8ab8b0','#c8ded8','#7aa8a0'], accent:'#80ffdb', fog:.09 },
];
export const LEVELS_PER_HARBOR = 6;
export const SCENE_COUNT = THEMES.length * LEVELS_PER_HARBOR; // 72
export const DIFFS_PER_SCENE = 8;
export const TOTAL_DIFFS = SCENE_COUNT * DIFFS_PER_SCENE; // 576
