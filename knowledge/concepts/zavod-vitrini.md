---
{
  "project": "erp-showcase",
  "aliases": [
    "zavod vitrini",
    "showcase",
    "alıcı səhifəsi",
    "ERPNext qoşmaq",
    "dəzgah modeli əlavə etmək"
  ]
}
---
# Zavod vitrini

`/showcase/` zavodun alıcıya görüşdən əvvəl göndərdiyi səhifədir (2026-12-31): dəzgahlar və hədləri, ölçmə hesabatı, rəfdəki material.

- AELI-nin 2026-12-31 tarixli hesabatı və tapşırığı: sayt qalır, yanına alıcı üçün sübut göstərən bölmə qurulur. 3D yalnız kliklə açılır, demo rəqəmlər işarələnir, dəzgah markaları yazılmır.
- Bütün məlumat `src/data/demo-plant.json` faylındadır. Sahələrin izahı `docs/SCHEMA.md`, qərarlar `docs/PLAN.md`, sınaqlar `docs/TEST-REPORT.md`.
- Qərar: koddan qurulan dəzgahlar glTF-ə çıxarılır, hissələrin adı saxlanır. Səbəb: müştərinin CAD modeli kod dəyişmədən onu əvəz edə bilsin.
- Qərar: ERPNext açarı brauzerə yazılmır. Məlumat yığım vaxtı və ya serverdə oxunacaq. Bu, sonrakı mərhələdir.
- Dərs: telefon eni yoxlanarkən yalnız `scrollWidth - innerWidth` yetmir, çünki ikisi birlikdə böyüyür. Ekranın öz eni ilə müqayisə lazımdır.
- Dərs: OrbitControls canvas-ın üst elementinə `touch-action: none` yazır və telefonda sürüşdürməni bağlayır. `touch-pan-y!` sinfi bunu geri qaytarır.

Mənbə: AELI-nin 2026-12-31 tarixli tapşırığı, `docs/TEST-REPORT.md` və Claude-un mühəndislik qərarları.

