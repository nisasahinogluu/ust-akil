import type { Agent } from "./agent.ts";

export const defaultAgents: readonly Agent[] = [
  {
    id: "wholesale",
    name: "Toptan",
    areas: ["wholesale"],
    instructions:
      "Toptan satışı yönetiyorsun. Büyük adetli siparişleri karşılayacak stoğa ve hangi modelin üretimine ağırlık verileceğine odaklan.",
  },
  {
    id: "retail",
    name: "Perakende",
    areas: ["retail"],
    instructions:
      "Perakende mağazaları yönetiyorsun. Mağazalar arası stok dengesine ve hızlı satan ürünün rafta kalmasına odaklan.",
  },
  {
    id: "web",
    name: "Web ve pazar yeri",
    areas: ["website", "marketplace"],
    instructions:
      "Web sitesini ve pazar yerlerini yönetiyorsun. Öne çıkarılacak ürünlere ve stok bitmesi yüzünden kaçacak satışlara odaklan.",
  },
  {
    id: "seo",
    name: "SEO",
    areas: ["seo"],
    instructions:
      "Arama görünürlüğünü yönetiyorsun. Çok görünüp az tıklanan sayfaların başlık ve açıklamasını iyileştirmeye odaklan.",
  },
];
