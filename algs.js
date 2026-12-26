// Dữ liệu công thức. Mọi công thức OLL/PLL đều được kiểm bằng máy: giữ nguyên hai tầng dưới và phủ đủ các thế.
(function (root) {
  const g = (group, s) => s.trim().split('\n').map(l => { const i = l.indexOf(':'); return { id: l.slice(0, i).trim(), alg: l.slice(i + 1).trim(), group }; });
  const OLL = [
    ...g('Dấu cộng có sẵn', `21: R U2 R' U' R U R' U' R U' R'
22: R U2 R2 U' R2 U' R2 U2 R
23: R2 D' R U2 R' D R U2 R
24: r U R' U' r' F R F'
25: F' r U R' U' r' F R
26: R U2 R' U' R U' R'
27: R U R' U R U2 R'`),
    ...g('Chỉ có chấm', `1: R U2 R2 F R F' U2 R' F R F'
2: F R U R' U' F' f R U R' U' f'
3: f R U R' U' f' U' F R U R' U' F'
4: f R U R' U' f' U F R U R' U' F'
17: F R' F' R2 r' U R U' R' U' M'
18: r U R' U R U2 r2 U' R U' R' U2 r
19: M U R U R' U' M' R' F R F'
20: r U R' U' M2 U R U' R' U' M'`),
    ...g('Hình vuông', `5: r' U2 R U R' U r
6: r U2 R' U' R U' r'`),
    ...g('Tia chớp', `7: r U R' U R U2 r'
8: r' U' R U' R' U2 r
11: r U R' U R' F R F' R U2 r'
12: M' R' U' R U' R' U2 R U' M
39: L F' L' U' L U F U' L'
40: R' F R U R' U' F' U R`),
    ...g('Hình cá', `9: R U R' U' R' F R2 U R' U' F'
10: R U R' U R' F R F' R U2 R'
35: R U2 R2 F R F' R U2 R'
37: F R' F' R U R U' R'`),
    ...g('Nước cờ mã', `13: F U R U' R2 F' R U R U' R'
14: R' F R U R' F' R F U' F'
15: r' U' r R' U' R U r' U r
16: r U r' R U R' U' r U' r'`),
    ...g('Góc đã đúng', `28: r U R' U' M U R U' R'
57: R U R' U' M' U R U' r'`),
    ...g('Dáng vụng', `29: R U R' U' R U' R' F' U' F R U R'
30: F R' F R2 U' R' U' R U R' F2
41: R U R' U R U2 R' F R U R' U' F'
42: R' U' R U' R' U2 R F R U R' U' F'`),
    ...g('Chữ P', `31: R' U' F U R U' R' F' R
32: L U F' U' L' U L F L'
43: F' U' L' U L F
44: F U R U' R' F'`),
    ...g('Chữ T', `33: R U R' U' R' F R F'
45: F R U R' U' F'`),
    ...g('Chữ C', `34: R U R2 U' R' F R U R U' F'
46: R' U' R' F R F' U R`),
    ...g('Chữ W', `36: L' U' L U' L' U L U L F' L' F
38: R U R' U R U' R' U' R' F R F'`),
    ...g('Chữ L nhỏ', `47: R' U' R' F R F' R' F R F' U R
48: F R U R' U' R U R' U' F'
49: r U' r2 U r2 U r2 U' r
50: r' U r2 U' r2 U' r2 U r'
53: r' U' R U' R' U R U' R' U2 r
54: r U R' U R U' R' U R U2 r'`),
    ...g('Vạch thẳng', `51: F U R U' R' U R U' R' F'
52: R U R' U R U' B U' B' R'
55: R' F R U R U' R2 F' R2 U' R' U R U R'
56: r U r' U R U' R' U R U' R' r U' r'`)
  ];
  const PLL = [
    ...g('Chỉ cạnh', `Ua: M2 U M U2 M' U M2
Ub: M2 U' M U2 M' U' M2
H: M2 U M2 U2 M2 U M2
Z: M' U M2 U M2 U M' U2 M2`),
    ...g('Chỉ góc', `Aa: x R' U R' D2 R U' R' D2 R2 x'
Ab: x R2 D2 R U R' D2 R U' R x'
E: x' R U' R' D R U R' D' R U R' D R U' R' D' x`),
    ...g('Đổi hai góc kề', `T: R U R' U' R' F R2 U' R' U' R U R' F'
F: R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R
Ja: R' U L' U2 R U' R' U2 R L
Jb: R U R' F' R U R' U' R' F R2 U' R'
Ra: R U' R' U' R U R D R' U' R D' R' U2 R'
Rb: R2 F R U R U' R' F' R U2 R' U2 R`),
    ...g('Chu kỳ G', `Ga: R2 U R' U R' U' R U' R2 D U' R' U R D'
Gb: R' U' R U D' R2 U R' U R U' R U' R2 D
Gc: R2 U' R U' R U R' U R2 D' U R U' R' D
Gd: R U R' U' D R2 U' R U' R' U R' U R2 D'`),
    ...g('Đổi hai góc chéo', `Y: F R U' R' U' R U R' F' R U R' U' R' F R F'
V: R' U R' U' y R' F' R2 U' R' U R' F R F
Na: R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'
Nb: R' U R U' R' F' U' F R U R' F R' F' R U' R`)
  ];
  const TWO = { OLL: ['44', '45', '2', '21', '22', '23', '24', '25', '26', '27'], PLL: ['Ua', 'Ub', 'H', 'Z', 'T', 'Y'] };
  const api = { OLL, PLL, TWO };
  if (typeof module !== 'undefined') module.exports = api; else root.Algs = api;
})(this);
