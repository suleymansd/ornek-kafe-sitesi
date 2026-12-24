/* Pencereönü örnek sitesi. Dış istek yapılmaz, form verisi yalnızca bellekte tutulur. */
(() => {
'use strict';
const $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)];
const AYLAR = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const GUNLER = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
const ALANLAR = { pencere: ['Pencere önü', 4], ic: ['İç salon', 12], bahce: ['Bahçe', 10] };
const EN_UZAK = 60, SURE = 90, ON_SURE = 30; // gün, dakika, dakika

/* ---- Tarih: gün 'YYYY-AA-GG', saat gün içi dakika. Hep İstanbul saatiyle. ---- */
const iki = n => String(n).padStart(2, '0');
const simdi = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { gun: `${p.year}-${p.month}-${p.day}`, dk: +p.hour * 60 + +p.minute };
};
const utc = g => new Date(g + 'T00:00:00Z');
const ekle = (g, n) => { const d = utc(g); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const haftaGunu = g => utc(g).getUTCDay();
const saatler = g => { const h = haftaGunu(g); return h === 1 ? null : (h === 0 || h === 6) ? [540, 1320] : [480, 1260]; };
const saatYaz = dk => `${iki(Math.floor(dk / 60))}.${iki(dk % 60)}`;
const gunYaz = g => { const d = utc(g); return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${GUNLER[d.getUTCDay()]}`; };
const uygunSaatler = g => {
  const s = saatler(g), n = simdi(); if (!s || g < n.gun) return [];
  const l = [];
  for (let t = s[0]; t <= s[1] - SURE; t += 30) l.push({ t, acik: g > n.gun || t >= n.dk + ON_SURE });
  return l;
};
const gunUygun = g => { const b = simdi().gun; return g >= b && g <= ekle(b, EN_UZAK) && uygunSaatler(g).some(x => x.acik); };

/* ---- Açık/kapalı bilgisi ---- */
(() => {
  const n = simdi(), s = saatler(n.gun), el = $('#durum'), EK = { 1260: '’e', 1320: '’ye', 480: '’de', 540: '’da' };
  if (s && n.dk >= s[0] && n.dk < s[1]) { el.textContent = `Şu an açık, saat ${saatYaz(s[1])}${EK[s[1]]} kadar`; el.classList.add('acik'); }
  else {
    let g = n.gun; if (!s || n.dk >= s[1]) do g = ekle(g, 1); while (!saatler(g));
    const ne = g === n.gun ? 'bugün' : g === ekle(n.gun, 1) ? 'yarın' : GUNLER[haftaGunu(g)].toLocaleLowerCase('tr') + ' günü';
    const a = saatler(g)[0]; el.textContent = `Şu an kapalı, ${ne} ${saatYaz(a)}${EK[a]} açılıyor`;
  }
  $$('.saat-tablo tr').forEach(r => { if (r.dataset.gun.split(' ').includes(String(haftaGunu(n.gun)))) { r.classList.add('bugun'); r.setAttribute('aria-current', 'date'); } });
})();

/* ---- Mobil gezinme ---- */
const nav = $('#gezinme'), ac = $('.menu-ac');
const navDurum = a => { nav.classList.toggle('acik', a); ac.setAttribute('aria-expanded', a); ac.textContent = a ? 'Kapat' : 'Menü'; };
ac.addEventListener('click', () => navDurum(!nav.classList.contains('acik')));
nav.addEventListener('click', e => { if (e.target.closest('a')) navDurum(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('acik')) { navDurum(false); ac.focus(); } });

/* ---- Menü sekmeleri ---- */
const sekmeler = $$('[role=tab]');
const sekmeSec = (s, odak) => sekmeler.forEach(b => {
  const sec = b === s; b.setAttribute('aria-selected', sec); b.tabIndex = sec ? 0 : -1;
  $('#' + b.getAttribute('aria-controls')).hidden = !sec; if (sec && odak) b.focus();
});
sekmeler.forEach((b, i) => {
  b.addEventListener('click', () => sekmeSec(b));
  b.addEventListener('keydown', e => {
    const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: sekmeler.length - 1 }[e.key];
    if (n !== undefined) { e.preventDefault(); sekmeSec(sekmeler[(n + sekmeler.length) % sekmeler.length], true); }
  });
});
sekmeSec(sekmeler[0]);

/* ---- Rezervasyon ---- */
const ADIMLAR = ['kisi', 'gun', 'saat', 'alan', 'iletisim', 'ozet'], ADLAR = ['Kişi', 'Gün', 'Saat', 'Bölüm', 'İletişim', 'Özet'];
const bos = () => ({ kisi: null, gun: null, saat: null, alan: null, ad: '', tel: '', notu: '' });
let r = bos(), adim = 0, ay = simdi().gun.slice(0, 7);
const form = $('#rez-form'), kutu = $('#rez-kutu'), yan = $('.rez-yan'), onay = $('#onay');
const hata = (id, m = '') => {
  const p = $('#h-' + id), a = $('#' + id); p.textContent = m;
  if (a && a.matches('input')) m ? a.setAttribute('aria-invalid', 'true') : a.removeAttribute('aria-invalid');
  return !m;
};
const telTemiz = v => { let t = v.replace(/\D/g, ''); if (t.startsWith('0090')) t = t.slice(4); else if (t.startsWith('90') && t.length === 12) t = t.slice(2); return t.replace(/^0/, ''); };
const telYaz = v => telTemiz(v).replace(/^(\d{3})(\d{3})(\d{2})(\d{2})$/, '0$1 $2 $3 $4');
const telHata = v => !v.trim() ? 'Cep telefonunuzu yazın.' : /[^\d\s()+\-.]/.test(v) || !/^5\d{9}$/.test(telTemiz(v)) ? 'Numara 05 ile başlayan 11 haneli bir cep telefonu olmalı.' : '';
const deger = { kisi: () => r.kisi && `${r.kisi} kişi`, gun: () => r.gun && gunYaz(r.gun), saat: () => r.saat !== null && saatYaz(r.saat), alan: () => r.alan && ALANLAR[r.alan][0], iletisim: () => r.ad.trim() && !telHata(r.tel) && r.ad.trim(), ozet: () => '' };
const DOGRULA = {
  kisi: () => hata('kisi', r.kisi ? '' : 'Kaç kişi geleceğinizi seçin.'),
  gun: () => hata('gun', !r.gun ? 'Takvimden bir gün seçin.' : gunUygun(r.gun) ? '' : 'Bu gün artık uygun değil. Başka bir gün seçin.'),
  saat: () => hata('saat', r.saat === null ? 'Bir saat seçin.' : uygunSaatler(r.gun).some(x => x.t === r.saat && x.acik) ? '' : 'Bu saat artık uygun değil. Başka bir saat seçin.'),
  alan: () => hata('alan', !r.alan ? 'Oturmak istediğiniz bölümü seçin.' : r.kisi <= ALANLAR[r.alan][1] ? '' : 'Bu bölüm kişi sayınız için küçük. Başka bir bölüm seçin.'),
  iletisim: () => {
    const a = r.ad.trim(), x = hata('ad', !a ? 'Adınızı ve soyadınızı yazın.' : /\p{L}{2,}/u.test(a) ? '' : 'Ad en az iki harften oluşmalı.'), y = hata('tel', telHata(r.tel));
    if (!x) $('#ad').focus(); else if (!y) $('#tel').focus();
    return x && y;
  },
  ozet: () => true
};
/* Önceki bir yanıt değişince artık geçerli olmayan seçimi kaldırır ve nedenini söyler. */
const uyumla = () => {
  if (r.alan && r.kisi && r.kisi > ALANLAR[r.alan][1]) { hata('alan', `${ALANLAR[r.alan][0]} ${r.kisi} kişi için küçük, yeniden seçin.`); r.alan = null; }
  if (r.saat !== null && r.gun && !uygunSaatler(r.gun).some(x => x.t === r.saat && x.acik)) { hata('saat', `${saatYaz(r.saat)} bu gün için uygun değil, yeniden seçin.`); r.saat = null; }
};
const takvimCiz = () => {
  const [y, m] = ay.split('-').map(Number), b = simdi().gun, son = ekle(b, EN_UZAK), ilk = `${ay}-01`, kac = new Date(Date.UTC(y, m, 0)).getUTCDate();
  $('#ay').textContent = `${AYLAR[m - 1]} ${y}`;
  $('#onceki').disabled = ay <= b.slice(0, 7); $('#sonraki').disabled = ay >= son.slice(0, 7);
  const kap = $('#gunler'); kap.replaceChildren();
  ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].forEach(x => { const s = document.createElement('span'); s.textContent = x; s.setAttribute('aria-hidden', 'true'); kap.append(s); });
  for (let i = 1; i <= kac; i++) {
    const g = `${ay}-${iki(i)}`, d = document.createElement('button'), ok = gunUygun(g);
    d.type = 'button'; d.textContent = i; d.dataset.gun = g; d.disabled = !ok;
    d.setAttribute('aria-label', `${gunYaz(g)}${g === b ? ', bugün' : ''}${ok ? '' : haftaGunu(g) === 1 ? ', kapalı' : ', seçilemez'}`);
    d.setAttribute('aria-pressed', g === r.gun); if (g === b) d.className = 'bugun';
    if (i === 1) d.style.gridColumnStart = (haftaGunu(ilk) + 6) % 7 + 1;
    kap.append(d);
  }
};
const saatCiz = () => {
  $('#saat-gun').textContent = `${gunYaz(r.gun)} için uygun saatler`;
  const kap = $('#saatler'), l = uygunSaatler(r.gun); kap.replaceChildren();
  [['Sabah', 0, 720], ['Öğleden sonra', 720, 1020], ['Akşam', 1020, 1440]].forEach(([ad, a, b]) => {
    const s = l.filter(x => x.t >= a && x.t < b); if (!s.length) return;
    const g = document.createElement('div'); g.className = 'saat-grup'; g.innerHTML = `<p>${ad}</p><div></div>`;
    s.forEach(x => g.lastChild.insertAdjacentHTML('beforeend', `<label class="hap"><input type="radio" name="saat" value="${x.t}"${x.acik ? '' : ' disabled'}${x.t === r.saat ? ' checked' : ''}><span>${saatYaz(x.t)}</span></label>`));
    kap.append(g);
  });
};
const ozetYaz = el => {
  const s = [['Kişi', `${r.kisi} kişi`], ['Gün', gunYaz(r.gun)], ['Saat', saatYaz(r.saat)], ['Bölüm', ALANLAR[r.alan][0]], ['Ad soyad', r.ad.trim()], ['Telefon', telYaz(r.tel)]];
  if (r.notu.trim()) s.push(['Not', r.notu.trim()]);
  el.replaceChildren(...s.map(([a, b]) => { const d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; d.append(t, v); return d; }));
};
const ulasilir = i => ADIMLAR.slice(0, i).every(k => deger[k]());
const yanCiz = () => {
  $$('.adimlar button').forEach((b, i) => {
    $('.ad-deger', b).textContent = deger[ADIMLAR[i]]() || ''; b.disabled = i !== adim && !ulasilir(i);
    i === adim ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
  });
  const o = ADIMLAR.slice(0, 4).filter((k, i) => i !== adim).map(k => deger[k]()).filter(Boolean).join(', '), m = $('#rez-mobil');
  m.innerHTML = '<b></b><span></span>'; m.firstChild.textContent = `Adım ${adim + 1} / 6, ${ADLAR[adim].toLocaleLowerCase('tr')}`; m.lastChild.textContent = o;
  $('.ilerleme i').style.width = `${(adim + 1) / 6 * 100}%`;
};
const git = (i, odak = true) => {
  adim = i; const k = ADIMLAR[i];
  $$('.adim').forEach(a => a.hidden = a.dataset.adim !== k);
  $$('[name=kisi]').forEach(x => x.checked = +x.value === r.kisi);
  if (k === 'gun') { if (r.gun) ay = r.gun.slice(0, 7); takvimCiz(); }
  if (k === 'saat') saatCiz();
  if (k === 'alan') $$('[name=alan]').forEach(x => {
    const [, en] = ALANLAR[x.value], dar = r.kisi > en; x.disabled = dar; x.checked = x.value === r.alan;
    $(`[data-kapasite=${x.value}]`).textContent = dar ? `En çok ${en} kişi, sizin için küçük` : `En çok ${en} kişi`;
  });
  if (k === 'ozet') ozetYaz($('#ozet'));
  $('#geri').hidden = i === 0; $('#ileri').textContent = k === 'ozet' ? 'Onaylayın' : 'Devam edin';
  yanCiz();
  if (odak) { $(`[data-adim=${k}] h3`).focus({ preventScroll: true }); if (kutu.getBoundingClientRect().top < 60) kutu.scrollIntoView({ block: 'start' }); }
};
form.addEventListener('change', e => {
  const { name, value } = e.target;
  if (name === 'kisi' || name === 'saat') r[name] = +value; else if (name === 'alan') r.alan = value; else return;
  hata(name); uyumla(); yanCiz();
});
form.addEventListener('input', e => { const { name, value } = e.target; if (['ad', 'tel', 'notu'].includes(name)) { r[name] = value; if (name !== 'notu' && $('#h-' + name).textContent) hata(name); yanCiz(); } });
$('#gunler').addEventListener('click', e => { const b = e.target.closest('[data-gun]'); if (!b) return; r.gun = b.dataset.gun; hata('gun'); uyumla(); $$('[data-gun]', $('#gunler')).forEach(x => x.setAttribute('aria-pressed', x === b)); yanCiz(); });
$('#gunler').addEventListener('keydown', e => {
  const f = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key], b = e.target.closest('[data-gun]'); if (!f || !b) return;
  e.preventDefault(); let g = b.dataset.gun;
  for (let i = 0; i < EN_UZAK; i++) { g = ekle(g, f); if (gunUygun(g)) { if (g.slice(0, 7) !== ay) { ay = g.slice(0, 7); takvimCiz(); } $(`[data-gun="${g}"]`).focus(); return; } }
});
const ayGit = n => { const d = utc(ay + '-01'); d.setUTCMonth(d.getUTCMonth() + n); ay = d.toISOString().slice(0, 7); takvimCiz(); };
$('#onceki').addEventListener('click', () => ayGit(-1)); $('#sonraki').addEventListener('click', () => ayGit(1));
$('#geri').addEventListener('click', () => git(adim - 1));
$('.adimlar').addEventListener('click', e => { const b = e.target.closest('button'); if (b && +b.dataset.git !== adim) git(+b.dataset.git); });
form.addEventListener('submit', e => {
  e.preventDefault();
  const k = ADIMLAR[adim];
  if (k !== 'ozet') {
    if (DOGRULA[k]()) git(adim + 1);
    else if (k !== 'iletisim') $(`[data-adim=${k}] :is(input,button[data-gun]):not(:disabled)`)?.focus();
    return;
  }
  const y = ADIMLAR.findIndex(a => !DOGRULA[a]()); if (y > -1) { git(y); return; } // sayfa uzun süre açık kaldıysa
  ozetYaz($('#onay-ozet')); form.hidden = yan.hidden = true; onay.hidden = false;
  kutu.scrollIntoView({ block: 'start' }); $('#onay-baslik').focus({ preventScroll: true });
});
$('#yeni').addEventListener('click', () => { r = bos(); form.reset(); ['kisi', 'gun', 'saat', 'alan', 'ad', 'tel'].forEach(k => hata(k)); ay = simdi().gun.slice(0, 7); onay.hidden = true; form.hidden = yan.hidden = false; git(0); });
$$('[data-alan]').forEach(b => b.addEventListener('click', () => {
  if (!onay.hidden) $('#yeni').click();
  r.alan = b.dataset.alan; hata('alan'); uyumla(); if (adim === 3) git(3, false); else yanCiz();
  if (!r.alan && ulasilir(3)) git(3, false);
  $('#rezervasyon').scrollIntoView(); $('.adim:not([hidden]) h3').focus({ preventScroll: true });
}));

/* ---- .ics ---- */
const icsZaman = (g, dk) => { const d = utc(g); d.setUTCMinutes(dk - 180); return d.toISOString().replace(/[-:]|\.\d{3}/g, ''); }; // Türkiye UTC+3
const icsKac = s => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const icsKatla = s => { const e = new TextEncoder(); let o = '', n = 0; for (const c of s) { const b = e.encode(c).length; if (n + b > 74) { o += '\r\n '; n = 1; } o += c; n += b; } return o; };
$('#ics').addEventListener('click', () => {
  const not = `Örnek rezervasyon. Pencereönü kurgusal bir işletmedir, gerçek bir masa ayrılmadı.\n${r.kisi} kişi, ${ALANLAR[r.alan][0]}${r.notu.trim() ? '\nNot: ' + r.notu.trim() : ''}`;
  const t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Synasit//Pencereonu ornek//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${Date.now()}@ornek.example`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`, `DTSTART:${icsZaman(r.gun, r.saat)}`, `DTEND:${icsZaman(r.gun, r.saat + SURE)}`, `SUMMARY:${icsKac(`Pencereönü, ${r.kisi} kişi (örnek)`)}`, `LOCATION:${icsKac('Örnek Mahallesi, Kurgu Sokak No: 0, Örnek İlçe')}`, `DESCRIPTION:${icsKac(not)}`, 'END:VEVENT', 'END:VCALENDAR'].map(icsKatla).join('\r\n') + '\r\n';
  const u = URL.createObjectURL(new Blob([t], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
  a.href = u; a.download = `pencereonu-${r.gun}.ics`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
});
git(0, false);

/* ---- Grup talebi ---- */
const gg = $('#g-gun'); gg.min = ekle(simdi().gun, 1); gg.max = ekle(simdi().gun, 365);
$('#grup-form').addEventListener('submit', e => {
  e.preventDefault();
  const k = $('#g-kisi'), t = $('#g-tel'), n = Number(k.value), g = gg.value;
  const s = [[k, hata('g-kisi', !k.value ? 'Kişi sayısını yazın.' : !Number.isInteger(n) || n < 1 ? 'Kişi sayısı tam sayı olmalı.' : n < 13 ? '12 kişiye kadar olan masaları yukarıdaki rezervasyon formundan ayırtın.' : n > 40 ? 'En fazla 40 kişi ağırlayabiliyoruz.' : '')],
    [gg, hata('g-gun', !g ? 'Bir gün seçin.' : g < gg.min ? 'Yarından itibaren bir gün seçin.' : g > gg.max ? 'En fazla bir yıl sonrasını seçebilirsiniz.' : haftaGunu(g) === 1 ? 'Pazartesi kapalıyız. Başka bir gün seçin.' : '')],
    [t, hata('g-tel', telHata(t.value))]];
  const y = s.find(x => !x[1]); if (y) { y[0].focus(); return; }
  const o = $('#grup-sonuc'), b = document.createElement('b'), p = document.createElement('p');
  b.textContent = `${$('#g-tur').value}, ${n} kişi, ${gunYaz(g)}`;
  p.textContent = 'Bu bir örnek site, talebiniz hiçbir yere gönderilmedi. Gerçek sitede işletme bu bilgilerle sizi arar.';
  o.replaceChildren(b, p); o.hidden = false; e.target.hidden = true; o.focus();
});
['g-kisi', 'g-gun', 'g-tel'].forEach(i => $('#' + i).addEventListener('input', () => hata(i)));

/* ---- Mobil sabit düğme, form görünürken çekilir ---- */
new IntersectionObserver(([e]) => $('#sabit').classList.toggle('gizle', e.isIntersecting), { rootMargin: '-15% 0px -15% 0px' }).observe($('#rezervasyon'));
})();
