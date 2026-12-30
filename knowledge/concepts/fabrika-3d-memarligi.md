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
- Döşəmə əksi və işıqlanma yalnız güclü kompüterdə açılır, kadrlar yavaşlayanda özü sönür.

Mənbə: Claude-un mühəndislik qərarları, AELI-nin 2026-12-30 tarixli layihə tapşırığı əsasında.

