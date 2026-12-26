// Huấn luyện viên: giải thích từng bước và từng nước, suy ra từ trạng thái thật của khối.
const Coach = (() => {
  const N = Core.COLOR, F = Core.FACES, W = { U: 'trên', D: 'đáy', F: 'trước', B: 'sau', L: 'trái', R: 'phải' };
  const SL = [...Core.CF, ...Core.EF], key = a => [...a].sort().join('');
  const HOME = SL.map(f => key(f.map(i => i / 9 | 0)));
  const loc = (s, k) => SL.find(f => key(f.map(i => s[i])) === k);
  const faces = f => f.map(i => F[i / 9 | 0]);
  function place(f) { const a = faces(f), side = a.filter(x => 'FB'.includes(x)).concat(a.filter(x => 'LR'.includes(x))).map(x => W[x]).join(' '); return `${a.includes('U') ? 'tầng trên' : a.includes('D') ? 'tầng đáy' : 'tầng giữa'}, phía ${side}`; }
  const name = k => `${k.length === 3 ? 'góc' : 'cạnh'} ${[...k].map(c => N[c]).join('–')}`;
  const home = (s, k) => { const f = loc(s, k); return f.every(i => s[i] === s[(i / 9 | 0) * 9 + 4]); };
  const lvl = f => { const a = faces(f); return a.includes('U') ? 2 : a.includes('D') ? 0 : 1; };
  const list = a => a.length > 2 ? `${a.slice(0, 2).map(name).join(', ')} và ${a.length - 2} mảnh nữa` : a.map(name).join(' và ');
  const right = s => HOME.filter(k => home(s, k)).length;
  const yel = s => [0, 1, 2, 3, 5, 6, 7, 8].filter(i => s[i] === s[4]).length;

  // Mảnh cần nhìn trong một bước
  function targets(step, s) {
    if (step.t) return step.t.map(key); const st = step.stage, y = String(s[4]);
    if (st === 'Cross') return HOME.filter(k => k.length === 2 && k.includes(String(s[31])));
    if (/Dấu cộng vàng|Khớp cạnh/.test(st)) return HOME.filter(k => k.length === 2 && k.includes(y));
    if (/góc vàng/i.test(st)) return HOME.filter(k => k.length === 3 && k.includes(y));
    if (/OLL|PLL/.test(st)) return HOME.filter(k => k.includes(y)); return [];
  }
  // Giải thích từng nước của một bước
  function moves(step, s0) {
    const T = targets(step, s0), S = [s0]; step.alg.forEach(t => S.push(Core.apply(S[S.length - 1], [t])));
    const last = /vàng|OLL|PLL/.test(step.stage), safe = HOME.filter(k => home(s0, k) && !T.includes(k) && !(last && k.includes(String(s0[4])))), out = [];
    step.alg.forEach((t, i) => {
      const a = S[i], b = S[i + 1], L = [];
      if (/^[xyz]/.test(t)) { out.push(step.stage === 'Chuẩn bị' ? 'Chỉ đổi cách cầm. Để trắng ở dưới thì tầng cần làm tiếp luôn nằm trên, dễ nhìn hơn.' : 'Chỉ đổi cách cầm, không mảnh nào đổi chỗ so với nhau. Làm vậy để chỗ cần xử lý nằm ngay trước mặt, dùng đúng công thức đã thuộc.'); return; }
      if (step.stage === 'Lời giải ngắn') { out.push(`Sau nước này có ${right(b)}/20 mảnh đúng chỗ. Lời giải do máy tìm: từng nước riêng lẻ không mang ý nghĩa, các mảnh chỉ khớp dồn dập ở mấy nước cuối.`); return; }
      const U = /^U/.test(t), broke = safe.filter(k => home(a, k) && !home(b, k)), back = safe.filter(k => !home(a, k) && home(b, k));
      if (!last && T.length < 3) for (const k of T) {
        const p = loc(a, k), q = loc(b, k), mv = p !== q, turned = !mv && p.some(x => a[x] !== b[x]);
        if (!mv && !turned) continue; const was = home(a, k), ok = home(b, k), n = name(k);
        if (ok) L.push(`${cap(n)} vào đúng chỗ.`); else if (was) L.push(`Tạm rời ${n} khỏi chỗ đúng.`);
        else if (lvl(q) > lvl(p)) L.push(`Nhấc ${n} từ ${place(p)} lên ${place(q)}.`); else if (lvl(q) < lvl(p)) L.push(`Đưa ${n} xuống ${place(q)}.`); else L.push(`Dời ${n} sang ${place(q)}.`);
      } else if (step.stage === 'Cross') { const f = T.filter(k => home(b, k) && !home(a, k)); if (f.length) L.push(`${cap(list(f))} vào đúng chỗ.`); }
      if (broke.length) { let when = ''; for (let j = i + 1; j < step.alg.length; j++) if (broke.every(k => home(S[j + 1], k))) { when = `, tới nước ${j + 1} (${step.alg[j]}) sẽ về lại`; break; } L.push(`Tạm mượn chỗ của ${list(broke)}${when}.`); }
      if (back.length) L.push(`Trả ${list(back)} về đúng chỗ.`);
      if (last && i === step.alg.length - 1) L.push(/OLL|cộng vàng/.test(step.stage) ? `Mặt trên giờ có ${yel(b) + 1}/9 ô vàng.` : `Giờ có ${right(b)}/20 mảnh đúng chỗ.`);
      if (!L.length) L.push(U ? (T.length && T.length < 3 && T.every(k => loc(a, k) === loc(b, k)) ? 'Mảnh đang xử lý đứng yên. Nước này đổi thứ nằm phía trên khe vừa mở, để lúc hạ xuống khe nhận đúng mảnh.' : 'Chỉ tầng trên dịch đi, các mảnh đã xong ở dưới không bị đụng tới.') : last ? 'Nước trung gian của công thức: đổi chỗ các mảnh tầng trên trong lúc khe bên dưới đang mở.' : 'Dọn đường: mở sẵn vị trí để nước sau đưa mảnh cần làm vào.');
      else if (U && !broke.length && !back.length && !last) L.push('Chỉ tầng trên xoay nên phần dưới vẫn nguyên.');
      out.push(L.join(' '));
    });
    return out;
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);
  // Giải thích theo giai đoạn: nhận biết, vì sao công thức đúng, lỗi hay gặp
  const ST = {
    'Dấu cộng trắng': ['Tìm cạnh có màu trắng. Màu còn lại cho biết nó thuộc mặt bên nào.', 'Tâm không bao giờ đổi chỗ, nên tâm quyết định vị trí đúng của mọi cạnh. Làm cạnh trước vì khi đó góc còn tự do, có nhiều đường đi.', 'Đủ dấu cộng trắng nhưng màu bên lệch tâm thì vẫn chưa đúng.'],
    'Bốn góc trắng': ['Tìm góc có trắng ở tầng trên. Hai màu còn lại là hai mặt kề bên chỗ của nó.', 'Công thức có ba phần: nhấc khe lên, xoay tầng trên để đón góc, hạ khe xuống. Nhấc bao nhiêu thì hạ bấy nhiêu nên dấu cộng trở về nguyên vẹn.', 'Đừng bỏ nước cuối: thiếu nó dấu cộng sẽ hỏng.'],
    'Tầng giữa': ['Tìm cạnh ở tầng trên không có màu vàng, xoay cho màu phía trước trùng tâm.', 'Nửa đầu mang góc trắng dưới khe lên gặp cạnh và ghép thành cặp. Nửa sau hạ cả cặp xuống, nên tầng đáy lành lại đúng lúc cạnh vào chỗ.', 'Nhìn màu ở mặt trên của cạnh để chọn trái hay phải, không nhìn màu phía trước.'],
    'Dấu cộng vàng': ['Chỉ nhìn bốn cạnh mặt trên: một chấm, chữ L hay vạch ngang.', 'F mở khe, đoạn R U R\' U\' đổi chỗ các mảnh khi khe đang mở, F\' đóng lại. Kết quả chỉ còn cạnh tầng trên bị lật, hai tầng dưới nguyên vẹn. Cạnh lật luôn theo số chẵn nên không bao giờ gặp thế có đúng một hoặc ba cạnh vàng.', 'Đặt chữ L ở phía sau bên trái, vạch thì nằm ngang. Đặt sai hướng sẽ phải làm thêm lần nữa.'],
    'Khớp cạnh vàng': ['Xoay tầng trên xem có mấy cạnh trùng màu tâm bên.', 'Sune mang một cặp góc–cạnh đi một vòng quanh tầng trên rồi trả về khe cũ, nên thứ tự các cạnh vàng đổi mà dấu cộng vàng vẫn giữ.', 'Góc vàng bị xáo ở bước này là bình thường, hai bước sau sẽ xử lý.'],
    'Đặt góc vàng đúng chỗ': ['Tìm góc có ba màu trùng ba mặt quanh nó, kể cả khi đang xoắn.', 'Đây là giao hoán tử: làm A, làm B, rồi hoàn tác A và hoàn tác B. Vì A và B chỉ chung một mảnh nên cuối cùng chỉ ba góc đổi chỗ, mọi thứ khác về như cũ.', 'Chỉ xét góc đúng chỗ hay chưa, chưa cần vàng quay lên.'],
    'Lật góc vàng': ['Nhìn góc trước bên phải phía trên: vàng chưa ở trên thì lật nó.', 'Hai lần R\' D\' R D xoắn góc đó một phần ba vòng. Tầng dưới tạm rối, nhưng tổng độ xoắn của tám góc luôn tròn vòng, nên khi góc cuối xong thì tầng dưới tự về đúng.', 'Chỉ xoay tầng trên để đổi góc. Xoay cả khối ở giữa chừng là hỏng.'],
    'Cross': ['Trong 15 giây quan sát, tìm bốn cạnh trắng và nghĩ trước cả chuỗi.', 'Máy đã duyệt hết mọi thế của bốn cạnh, đây là chuỗi ngắn nhất. Người chơi giỏi làm cross ở đáy để mắt rảnh tìm cặp F2L.', 'Đừng làm từng cạnh rời rạc; một nước thường phục vụ hai cạnh.'],
    'F2L': ['Tìm góc trắng rồi tìm cạnh có đúng hai màu còn lại của góc.', 'Ghép góc và cạnh thành cặp ở tầng trên rồi mới chèn, nên một lần mở khe xong được hai mảnh. Cách cơ bản phải mở khe hai lần, vì thế F2L tiết kiệm nhiều nước.', 'Trong lúc tay chèn cặp này, mắt phải tìm cặp kế tiếp.'],
    'OLL': ['Chỉ nhìn các ô vàng: hình ở mặt trên và ô vàng ở mặt bên.', 'Mỗi công thức mở khe, xoay các mảnh tầng trên rồi đóng khe, nên chỉ hướng của tầng cuối thay đổi. Có 57 thế, mỗi thế một công thức.', 'Xoay tầng trên cho đúng hướng hình trước khi bắt đầu.'],
    'PLL': ['Mặt trên đã vàng hết. Nhìn màu mặt bên: tìm hai góc cùng màu và khối đôi.', 'Công thức chỉ đổi chỗ các mảnh tầng trên, không lật mảnh nào, nên mặt vàng vẫn giữ nguyên.', 'Sau PLL thường còn một nước U để khớp, hãy đoán trước nó.'],
    'Lời giải ngắn': ['Không cần nhận biết gì, chỉ làm đúng thứ tự.', 'Thuật toán hai pha: pha đầu đưa khối về nhóm chỉ cần xoay U, D và nửa vòng các mặt khác, pha sau giải nốt. Mọi khối đều giải được trong tối đa 20 nước.', 'Sai một nước là hỏng cả chuỗi. Muốn học cách giải, hãy chọn Cơ bản hoặc Nâng cao.'],
    'Chuẩn bị': ['Tìm tâm trắng và tâm xanh lá.', 'Mọi hướng dẫn phía sau tính theo cách cầm này, nên cầm sai là mọi nước đều sai.', '']
  };
  return { moves, targets, stage: s => ST[s] };
})();
