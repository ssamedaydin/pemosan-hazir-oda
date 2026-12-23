// Hem derlemede hem tarayıcıda kullanılır: bir tasarım durumunu görüntü katmanlarına çevirir.
(function (k) {
  const yuzde = (kutu, o) => ({ left: kutu[0] / o.W * 100, top: kutu[1] / o.H * 100, width: kutu[2] / o.W * 100, height: kutu[3] / o.H * 100 })
  k.katmanlar = function (d, olcu) {
    const o = olcu[d.oda], st = d.oda === 'studyo', l = []
    if (!st) l.push({ yer: 'zemin', url: `g/${d.oda}/d${d.duvar}.webp`, kutu: { left: 0, top: 0, width: 100, height: 100 } })
    l.push({ yer: 'kapi', url: `g/${d.oda}/${d.model}-${d.yuzey}.webp`, kutu: st ? { left: 0, top: 0, width: 100, height: 100 } : yuzde(o.kapi, o) })
    l.push({ yer: 'kol', url: d.kol === 'siyah' ? '' : `g/${d.oda}/kol-${d.kol}.webp`, kutu: yuzde(o.kol, o) })
    return l
  }
  k.stil = b => Object.entries(b).map(([a, v]) => `${a}:${+v.toFixed(4)}%`).join(';')
  k.sahneHTML = function (d, olcu, alt, tembel) {
    const o = olcu[d.oda], kx = (o.kapi[0] + o.kapi[2] / 2) / o.W
    return `<div class="sahne" role="img" aria-label="${alt}" data-sahne='${JSON.stringify(d)}' style="--oran:${o.W / o.H};--kx:${kx.toFixed(4)}"><div class="sahne-ic">` +
      k.katmanlar(d, olcu).map(x => `<div class="kat" data-yer="${x.yer}" style="${k.stil(x.kutu)}">${x.url ? `<img src="${x.url}" alt=""${tembel ? ' loading="lazy"' : ''} decoding="sync">` : ''}</div>`).join('') + '</div></div>'
  }
  k.adres = (sayfa, d) => sayfa + '?' + new URLSearchParams(Object.fromEntries(['oda', 'model', 'yuzey', 'kol', 'duvar'].filter(a => d[a] != null && d[a] !== 'studyo').map(a => [a, d[a]])))
})(globalThis)
