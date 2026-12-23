(() => {
  const V = window.VERI, $ = (s, k = document) => k.querySelector(s), $$ = (s, k = document) => [...k.querySelectorAll(s)]
  const bul = (l, id) => V[l].find(x => x.id === id), LISTE = { oda: 'ODALAR', model: 'MODELLER', yuzey: 'YUZEYLER', kol: 'KOLLAR', duvar: 'DUVARLAR' }
  const anlat = d => `${bul('MODELLER', d.model).ad} kapı, ${bul('YUZEYLER', d.yuzey).ad}, ${bul('KOLLAR', d.kol).ad.toLocaleLowerCase('tr')} kol`
  const bildir = m => { const b = $('#bildirim'); b.textContent = m; b.classList.add('acik'); clearTimeout(bildir.t); bildir.t = setTimeout(() => b.classList.remove('acik'), 2600) }

  // Sahne: yeni katman yüklenince eskisinin üstüne belirir
  function ciz(s, d, ani) {
    const onceki = JSON.parse(s.dataset.sahne).oda; s.dataset.sahne = JSON.stringify(d); const o = V.OLCU[d.oda]
    const isler = katmanlar(d, V.OLCU).map(async k => {
      const yer = $(`[data-yer="${k.yer}"]`, s); if (yer.dataset.url === undefined) yer.dataset.url = $('img', yer)?.getAttribute('src') || ''
      if (yer.dataset.url === k.url) return
      yer.dataset.url = k.url; if (!k.url) return { yer, k }
      const i = new Image(); i.alt = ''; i.src = k.url; try { await Promise.race([i.decode(), new Promise(r => i.onload = () => setTimeout(r, 300))]) } catch { return yer.dataset.url === k.url && (yer.dataset.url = null) }
      return { yer, k, i }
    })
    const no = s._no = (s._no || 0) + 1; if (ani && $$('img', s).map(i => i.getAttribute('src')).join() !== katmanlar(d, V.OLCU).map(k => k.url).filter(Boolean).join()) $('.sahne-ic', s).style.visibility = 'hidden'
    const bekle = setTimeout(() => s.classList.add('yukleniyor'), 250)
    return Promise.all(isler).then(l => {
      clearTimeout(bekle); if (no !== s._no) { return }
      s.classList.remove('yukleniyor'); $('.sahne-ic', s).style.visibility = ''
      // Oda değişince bütün görüntü birlikte geçer, aynı odada yalnız değişen katman
      const hareket = !ani && !matchMedia('(prefers-reduced-motion: reduce)').matches && !document.hidden, odaDegisti = (s._oda || onceki) !== d.oda; s._oda = d.oda
      const sol = (e, a, b) => Promise.race([e.animate([{ opacity: a }, { opacity: b }], { duration: 320, easing: 'ease-out', fill: 'forwards' }).finished, new Promise(r => setTimeout(r, 700))])
      if (odaDegisti && hareket) { const e = $('.sahne-ic', s).cloneNode(true); $$('[data-yer]', e).forEach(x => x.removeAttribute('data-yer')); e.style.setProperty('--kx', getComputedStyle(s).getPropertyValue('--kx')); s.append(e); sol(e, 1, 0).finally(() => e.remove()) }
      s.style.setProperty('--kx', (o.kapi[0] + o.kapi[2] / 2) / o.W); s.setAttribute('aria-label', `${bul('ODALAR', d.oda)?.ad || 'Ürün görseli'}: ${anlat(d)}`)
      katmanlar(d, V.OLCU).forEach(k => {
        const yer = $(`[data-yer="${k.yer}"]`, s), eski = $$('img', yer), simdi = eski.at(-1)
        yer.style.cssText = stil(k.kutu)
        if (!k.url) return eski.forEach(e => e.remove())
        if (simdi?.getAttribute('src') === k.url) return
        const i = l.find(x => x && x.yer === yer && x.k.url === k.url)?.i || Object.assign(new Image(), { src: k.url, alt: '' })
        yer.append(i); if (eski.length && hareket && !odaDegisti) sol(i, 0, 1).finally(() => eski.forEach(e => e.remove())); else eski.forEach(e => e.remove())
      })
    })
  }

  // Teklif listesi bu tarayıcıda tutulur
  const oku = () => { try { return (JSON.parse(localStorage.getItem('pemosan-liste')) || []).filter(d => ['model', 'yuzey', 'kol'].every(a => bul(LISTE[a], d[a]))) } catch { return [] } }
  const say = () => { const n = oku().reduce((a, d) => a + d.adet, 0); $$('[data-sayi]').forEach(e => { e.textContent = n; e.hidden = !n }) }
  const yaz = l => { try { localStorage.setItem('pemosan-liste', JSON.stringify(l)) } catch { bildir('Tarayıcı listeyi kaydetmeye izin vermiyor') } say() }
  const ekle = d => {
    const l = oku(), a = l.find(x => ['model', 'yuzey', 'kol'].every(k => x[k] === d[k])); if (a) a.adet++; else l.push({ model: d.model, yuzey: d.yuzey, kol: d.kol, adet: 1 })
    yaz(l); bildir(`${anlat(d)} listeye eklendi`)
  }

  // Seçim formu
  $$('form[data-tasarla]').forEach(f => {
    const s = $('.sahne', f), q = new URLSearchParams(location.search), sabit = JSON.parse(f.dataset.tasarla)
    for (const [a, l] of Object.entries(LISTE)) { const v = q.get(a); if (v && bul(l, v)) { const r = $(`input[name="${a}"][value="${v}"]`, f); if (r) r.checked = true; else if (a in sabit && a !== 'model' && sabit.oda !== 'studyo') sabit[a] = v } }
    const durum = () => ({ ...sabit, ...Object.fromEntries(new FormData(f)) })
    const yenile = ilk => {
      const d = durum(); ciz(s, d, ilk)
      for (const a of Object.keys(LISTE)) { const e = $(`[data-secili="${a}"]`, f); if (e) e.textContent = bul(LISTE[a], d[a]).ad }
      $$('[data-canli]').forEach(a => a.href = adres(a.dataset.canli, { ...d, oda: a.dataset.oda || d.oda }))
      $$('[data-mini] .sahne').forEach(m => { const e = JSON.parse(m.dataset.sahne); ciz(m, { ...e, yuzey: d.yuzey, kol: d.kol }) })
      if (!ilk && f.hasAttribute('data-adres')) history.replaceState(null, '', adres(location.pathname.split('/').pop() || './', d))
    }
    f.addEventListener('change', () => yenile()); f.addEventListener('submit', e => e.preventDefault()); yenile(true)
    f.addEventListener('click', async e => {
      const b = e.target.closest('[data-is]'); if (!b) return; const d = durum()
      if (b.dataset.is === 'ekle') ekle(d)
      if (b.dataset.is === 'paylas') {
        const u = new URL(adres('tasarla.html', { duvar: '0', ...d, oda: d.oda === 'studyo' ? 'salon' : d.oda }), location.href).href
        if (navigator.share && matchMedia('(pointer: coarse)').matches) navigator.share({ title: anlat(d), url: u }).catch(() => { }); else kopyala(u, 'Bağlantı kopyalandı')
      }
      if (b.dataset.is === 'indir') {
        const o = V.OLCU[d.oda], c = Object.assign(document.createElement('canvas'), { width: o.W, height: o.H }), x = c.getContext('2d')
        try {
          for (const k of katmanlar(d, V.OLCU)) if (k.url) { const i = new Image(); i.src = k.url; await i.decode(); x.drawImage(i, k.kutu.left * o.W / 100, k.kutu.top * o.H / 100, k.kutu.width * o.W / 100, k.kutu.height * o.H / 100) }
          const bl = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)), a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(bl), download: `pemosan-${d.oda}-${d.model}-${d.yuzey}.jpg` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); bildir('Görsel indirildi')
        } catch { bildir('Görsel hazırlanamadı, sayfayı yenileyip tekrar deneyin') }
      }
    })
    // Dar ekranda oda yana kaydırılabilir
    let x0, k0, w; s.addEventListener('pointerdown', e => { const ic = $('.sahne-ic', s); w = ic.offsetWidth; if (w <= s.offsetWidth + 2) return; x0 = e.clientX; const yarim = s.offsetWidth / 2 / w; k0 = Math.min(1 - yarim, Math.max(yarim, +getComputedStyle(s).getPropertyValue('--kx'))); s.setPointerCapture(e.pointerId) })
    s.addEventListener('pointermove', e => { if (x0 != null) s.style.setProperty('--kx', Math.min(1, Math.max(0, k0 - (e.clientX - x0) / w))) })
    for (const t of ['pointerup', 'pointercancel']) s.addEventListener(t, () => x0 = null)
  })
  const kopyala = (m, t) => navigator.clipboard ? navigator.clipboard.writeText(m).then(() => bildir(t), () => prompt('Kopyalayın:', m)) : prompt('Kopyalayın:', m)

  // Koleksiyon süzgeci
  const kf = $('form[data-suz]')
  if (kf) {
    const uygula = () => {
      const d = Object.fromEntries(new FormData(kf)); let n = 0
      $$('[data-tip]').forEach(k => {
        k.hidden = !!d.tip && k.dataset.tip !== d.tip; if (!k.hidden) n++
        const y = d.yuzey || k.dataset.kapak, s = $('.sahne', k), e = JSON.parse(s.dataset.sahne); if (e.yuzey !== y) ciz(s, { ...e, yuzey: y })
        $('a', k).href = `kapi-${k.dataset.id}.html` + (d.yuzey ? `?yuzey=${y}` : ''); $('[data-yad]', k).textContent = bul('YUZEYLER', y).ad
      })
      $('[data-adet]').textContent = `${n} model`; history.replaceState(null, '', location.pathname + ([...new URLSearchParams(d)].some(x => x[1]) ? '?' + new URLSearchParams(Object.entries(d).filter(x => x[1])) : ''))
    }
    new URLSearchParams(location.search).forEach((v, a) => { const r = $$('input', kf).find(i => i.name === a && i.value === v); if (r) r.checked = true })
    kf.addEventListener('change', uygula); uygula()
  }

  // Teklif sayfası
  const tf = $('form[data-teklif]')
  if (tf) {
    const kap = $('[data-liste]'), listele = () => {
      const l = oku(); $('[data-bos]').hidden = !!l.length; kap.innerHTML = ''
      l.forEach((d, i) => {
        const li = document.createElement('li'), ad = anlat(d)
        li.innerHTML = `<a href="kapi-${d.model}.html?yuzey=${d.yuzey}&kol=${d.kol}">${sahneHTML({ ...d, oda: 'studyo' }, V.OLCU, '')}</a><div><strong>${bul('MODELLER', d.model).ad}</strong><span>${bul('YUZEYLER', d.yuzey).ad}, ${bul('KOLLAR', d.kol).ad.toLocaleLowerCase('tr')} kol</span><div class="adet"><button type="button" aria-label="Azalt: ${ad}">−</button><output>${d.adet}</output><button type="button" aria-label="Artır: ${ad}">+</button><button type="button" class="metin">Çıkar</button></div></div>`
        const [az, art, sil] = $$('button', li); az.disabled = d.adet < 2
        az.onclick = () => { l[i].adet--; yaz(l); listele() }; art.onclick = () => { l[i].adet++; yaz(l); listele() }; sil.onclick = () => { l.splice(i, 1); yaz(l); listele() }; kap.append(li)
      })
    }
    const mesaj = () => {
      const d = Object.fromEntries(new FormData(tf)), l = oku()
      return ['Merhaba, iç kapı için teklif almak istiyorum.', '', ...l.map(x => `${x.adet} adet ${anlat(x)}`), ...(l.length ? [''] : []), `Ad: ${d.ad}`, `Telefon: ${d.telefon}`, d.il ? `İl / ilçe: ${d.il}` : null, d.not ? `Not: ${d.not}` : null].filter(x => x !== null).join('\n')
    }
    tf.addEventListener('submit', e => e.preventDefault())
    tf.addEventListener('click', e => {
      const b = e.target.closest('[data-yol]'); if (!b) return; if (!tf.reportValidity()) return
      const m = encodeURIComponent(mesaj())
      if (b.dataset.yol === 'whatsapp') window.open(`https://wa.me/${V.AYAR.whatsapp.replace(/\D/g, '')}?text=${m}`, '_blank', 'noopener')
      if (b.dataset.yol === 'eposta') location.href = `mailto:${V.AYAR.eposta}?subject=${encodeURIComponent('Kapı teklifi')}&body=${m}`
      if (b.dataset.yol === 'kopyala') kopyala(mesaj(), 'Mesaj kopyalandı')
    }); listele()
  }
  say()
})()
