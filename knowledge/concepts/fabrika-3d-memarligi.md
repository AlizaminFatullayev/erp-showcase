---
{
  "project": "erp-showcase",
  "aliases": [
    "3D fabrik",
    "zona əlavə etmək",
    "kamera",
    "GLB model"
  ]
}
---
# 3D fabrikin memarlığı

ERP saytının 3D fabriki xarici model faylı olmadan, kodla qurulub (2026-12-30).

- Qərar: GLB modelləri yox, prosedur həndəsə. Səbəb: lisenziya riski və yükləmə çəkisi yoxdur, hər detal ayrıca seçilə bilir.
- Qərar: bütün zonaların mövqeyi, kamerası və ERP modulları bir faylda saxlanır: `src/features/factory/data/zones.ts`.
- Qərar: ana səhifədə hero, fabrik və material yolu bölmələri eyni canvas-ı paylaşır. Səbəb: WebGL bir dəfə yüklənir, kamera kəsilmir.
- Seçim və solğunlaşma material dəyişməklə yox, shader uniform-ları ilə göstərilir.
- Render tələb olduqda işləyir, daimi dövr yoxdur.
- Qərar (AELI, 2026-12-30): Tools bölməsində CNC dəzgahının içi hologram kimi göstərilir və oradakı dəzgahlar ana səhifədəki fabrikdəkilərlə eynidir. Bunun üçün hər dəzgahın bir modeli var: `src/features/machines/models/`.
- AELI (2026-12-31) 10-dan çox yeni CNC dəzgahı istədi: 12 dəzgah əlavə olundu, cəmi 17, altı qrupda. Yeni 12 dəzgah yalnız Tools bölməsindədir, fabrikin döşəməsində yoxdur.
- Döşəmə əksi və işıqlanma yalnız güclü kompüterdə açılır, kadrlar yavaşlayanda özü sönür.
- AELI (2026-12-30): sayt istədiyi qədər axıcı deyildi. Ölçmə: ana səhifə hər kadrda 1568 çəkiliş edirdi. Uzaqdan görünən zonalar birləşdirildi, tam keyfiyyətdə 603, ən yüngül səviyyədə 204 qaldı.
- Qərar: keyfiyyət səviyyəsi səhnə görünməzdən əvvəl gizli kadrlarla ölçülüb seçilir. Səbəb: ziyarətçi ləngiməni görməsin.
- Qərar: kamera GSAP tween ilə yox, yay (spring) ilə hərəkət edir. Səbəb: tween kəsiləndə sıfır sürətdən başlayır və silkələnir. three.js forumunda da kəsilə bilən, sürəti saxlayan hərəkət tövsiyə olunur: https://discourse.threejs.org/t/scroll-base-animation-jerking-while-when-scroll-fast-or-scroll-reverse/45256

Mənbə: Claude-un mühəndislik qərarları, AELI-nin 2026-12-30 tarixli layihə tapşırığı əsasında.

