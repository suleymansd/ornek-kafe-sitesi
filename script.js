// Gerçek kullanımda işletmenin numarası ülke koduyla yazılır (yalnız rakam).
// Boşken düğme hiçbir yere gitmez, örnek site açıklamasını gösterir.
const WHATSAPP_NUMARASI = "";

// Gün: 0 Pazar ... 6 Cumartesi. Listede olmayan gün kapalıdır.
const SAATLER = { 0: [9, 22], 2: [8, 21], 3: [8, 21], 4: [8, 21], 5: [8, 21], 6: [9, 22] };
const GUNLER = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

const form = document.getElementById("rez-form");
const { ad, kisi, gun, saat } = form.elements;
const masalar = [...document.querySelectorAll('input[name="masa"]')];
const mesaj = document.getElementById("mesaj");
const kisiNot = document.getElementById("kisi-not");
const wp = document.getElementById("wp");
const wpNot = document.getElementById("wp-not");
const saatYaz = (s) => String(Math.floor(s)).padStart(2, "0") + (s % 1 ? ".30" : ".00");

// Kafenin saati, ziyaretçinin saat diliminden bağımsız olarak İstanbul'a göredir.
function istanbul() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Istanbul", year: "numeric", month: "numeric", day: "numeric",
    hour: "numeric", minute: "numeric", hourCycle: "h23",
  }).formatToParts(new Date()).map((x) => [x.type, Number(x.value)]));
  return { tarih: new Date(p.year, p.month - 1, p.day), saat: p.hour + p.minute / 60 };
}

function gunleriDoldur() {
  const bugun = istanbul().tarih;
  for (let i = 1; i <= 10; i++) {
    const t = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() + i);
    if (!SAATLER[t.getDay()]) continue;
    const o = new Option(t.toLocaleDateString("tr-TR", { day: "numeric", month: "long", weekday: "long" }));
    o.dataset.gun = t.getDay();
    gun.add(o);
  }
}

function saatleriDoldur() {
  const onceki = saat.value || "10.30";
  const [ac, kapa] = SAATLER[gun.selectedOptions[0].dataset.gun];
  saat.replaceChildren();
  for (let s = ac; s <= kapa - 1; s += 0.5) saat.add(new Option(saatYaz(s)));
  saat.value = onceki;
  if (!saat.value) saat.selectedIndex = 0;
}

function masaDegisti() {
  const m = masalar.find((x) => x.checked);
  const sinir = Number(m.dataset.kisi);
  const onceki = Number(kisi.value) || 2;
  kisi.replaceChildren(...Array.from({ length: sinir }, (_, i) => new Option(i + 1 + " kişi", i + 1)));
  kisi.value = Math.min(onceki, sinir);
  kisiNot.textContent = `${m.dataset.ad} en fazla ${sinir} kişilik.` + (sinir < 8 ? " Daha kalabalıksan uzun masayı seç." : "");
  document.querySelectorAll(".masa").forEach((g) => g.classList.toggle("secili", g.dataset.masa === m.value));
  yaz();
}

function yaz() {
  const m = masalar.find((x) => x.checked);
  const isim = ad.value.trim();
  mesaj.textContent = `Merhaba${isim ? ", ben " + isim : ""}. ${gun.value} saat ${saat.value} için ${kisi.value} kişilik yer ayırtmak istiyorum. Masa ${m.value}, ${m.dataset.ad.toLocaleLowerCase("tr")} boş mu?`;
  wpNot.classList.remove("acik");
  if (WHATSAPP_NUMARASI) wp.href = `https://wa.me/${WHATSAPP_NUMARASI}?text=${encodeURIComponent(mesaj.textContent)}`;
}

function durumYaz() {
  const s = istanbul();
  const g = s.tarih.getDay();
  const bugun = SAATLER[g];
  const el = document.getElementById("durum");
  if (bugun && s.saat >= bugun[0] && s.saat < bugun[1]) {
    el.textContent = `Şu an açığız, bugün kapanış ${saatYaz(bugun[1])}.`;
  } else {
    let i = bugun && s.saat < bugun[0] ? 0 : 1;
    while (!SAATLER[(g + i) % 7]) i++;
    const ne = i === 0 ? "bugün" : i === 1 ? "yarın" : GUNLER[(g + i) % 7];
    el.textContent = `Şu an kapalıyız. Açılış ${ne} ${saatYaz(SAATLER[(g + i) % 7][0])}.`;
  }
  el.hidden = false;
}

gunleriDoldur();
saatleriDoldur();
masaDegisti();
durumYaz();

masalar.forEach((m) => m.addEventListener("change", masaDegisti));
document.querySelectorAll(".masa").forEach((g) => g.addEventListener("click", () => {
  masalar.find((m) => m.value === g.dataset.masa).checked = true;
  masaDegisti();
}));
gun.addEventListener("change", () => { saatleriDoldur(); yaz(); });
[kisi, saat].forEach((x) => x.addEventListener("change", yaz));
ad.addEventListener("input", yaz);
form.addEventListener("submit", (e) => e.preventDefault());
wp.addEventListener("click", (e) => {
  if (WHATSAPP_NUMARASI) return;
  e.preventDefault();
  wpNot.classList.add("acik");
});
