# Apate Büyü Akademisi

Kids on Brooms masası için Türkçe bir okul portalı ve hızlı başvuru arşivi. Kampüs bölümünde haftalık ders programı, eğitmenler, öğrenciler, ders notları ve sınavlar bulunur. Masa bölümünde oyuncu ve NPC karakter kâğıtları, patlayan zar aracı, Zorluk Jetonu sayacı, el kitabı, hızlı başvuru ve yetenek kataloğu yer alır.

## Hesaplar

| Kullanıcı | Rol | Erişim |
| --- | --- | --- |
| `admin` | Yönetici | Anlatıcı ile aynı okul ve karakter düzenleme araçları |
| `Alaz` | Anlatıcı | Okul ve arşiv kayıtları, oyuncu kâğıtları, açık ve gizli NPC’ler |
| `Evrim` | Oyuncu | Okul arşivi, açık NPC’ler, kendi karakter kâğıtları |
| `Ahmet` | Oyuncu | Okul arşivi, açık NPC’ler, kendi karakter kâğıtları |

Hesaplar ilk açılışta `APATE_BOOTSTRAP_PASSWORDS` ortam değişkenindeki başlangıç parolalarıyla oluşturulur. İlk girişte yeni bir parola belirlenir. Sonraki girişlerde kullanıcı adı ve seçilen parola kullanılır. Anlatıcı ders, program, eğitmen, öğrenci, not, sınav, arşiv kartı ve yetenek kayıtlarını doğrudan portalda düzenler.

## Yerel çalışma

Node.js 22.13 veya üzeri gerekir. Dört kullanıcı için başlangıç parolalarını `APATE_BOOTSTRAP_PASSWORDS` adındaki bir JSON nesnesi olarak ortamda ayarla. Ardından `npm start` çalıştır ve [yerel portalı](http://127.0.0.1:3000/) aç. `npm run dev` kod değişikliklerinde sunucuyu yeniler. `npm run check` JavaScript dosyalarını denetler. Varsayılan SQLite dizini `data/`, dinleme adresi `127.0.0.1:3000`.

## VPS yayını

Hedef adres [apate.evrimmutlu.io](https://apate.evrimmutlu.io/). Compose projesi `apate`, servis adı `apate-app`, Caddy hedefi `apate-app:3000` ve kalıcı veritabanı birimi `apate_school-data`. `/opt/apate/.env` dosyasıyla ilk yayın yapılandırılır ve `bash /opt/apate/scripts/deploy-vps.sh` çalıştırılır. Betik mevcut Caddy rotalarını karşılaştırır, Apate servisini doğrular ve TLS üzerinden portalı kontrol eder. Caddy yapılandırma yedekleri `/opt/apate/caddy-backups/` altında tutulur. SQLite birimi kaydedilmiş okul ve karakter verilerini içerir.

## Kaynaklar ve portreler

Arşivde kısa Türkçe kurallar, kaynak sayfa numaraları ve resmî karakter kâğıdı, ders programı, el kitabı ve ücretsiz ek macera bağlantıları bulunur. Tam kural kitabına yayınevi bağlantısından erişilir. [Hunters Entertainment](https://www.huntersentertainment.com/kidsonbikesrpg), [Renegade Game Studios](https://renegadegamestudios.com/pdf-kids-on-brooms/)

Karakter editörü `mizuki2633` tarafından oluşturulan Picrew aracını dışarıda açar. Karakter kâğıdına paylaşım hakkı olan bir portre dosyası yüklenebilir. [Picrew karakter yapıcı](https://picrew.me/en/image_maker/22819/)

## Kampüs görseli

[apate-campus.webp](public/images/apate-campus.webp), yerleşik ImageGen aracıyla üretilen özgün bir kampüs görselinden hazırlandı.

<details>
<summary>Görsel istemi</summary>

> Create a wide hero environment image, 3:2 or panoramic landscape, for Apate, an original Turkish tabletop fantasy magical academy web portal. Cinematic dark-academia matte painting, realistic finely detailed architecture and atmosphere, amber windows and lanterns in a secluded late-19th-century academy of stone towers, observatory with a narrow brass dome, arched bridge and cedar woods on craggy terraces above a fog-filled river valley. Blue-black muted shadows and toasted amber gold dusk lighting, warm sparking pinpoints, hazy amber moon through clouds above the right half. Composition is deliberately asymmetric for a website banner: academy silhouette and details occupy the RIGHT 62%, main building close to right side, LEFT 38% quieter nearly black shadow and dark translucent natural fog with minimal details, to provide legibility for the title overlaid by HTML. Keep main tower horizons halfway down, designed for a centered wide crop. Warm amber-charcoal, no purple, no photographic framing, no interface, no people, absolutely no text, no lettering, no logos or known fictional franchise imagery.

</details>
