const rules = 'https://renegadegamestudios.com/pdf-kids-on-brooms/';
const preview = 'https://d1vzi28wh99zvq.cloudfront.net/pdf_previews/314452-sample.pdf';
const characterSheet = 'https://www.huntersentertainment.com/_files/ugd/3e98ae_e71c64db8d47481c93178740da537d5c.pdf';
const classSchedule = 'https://www.huntersentertainment.com/_files/ugd/3e98ae_564e5af7030d41188890079b3f760a24.pdf';

function record(id, title, summary, body, details = {}, visibility = 'everyone') {
  return { id, title, summary, body, details, visibility };
}

function reference(id, title, summary, body, category, url, source, visibility = 'everyone') {
  return record(id, title, summary, body, { category, url, source }, visibility);
}

export const seed = {
  classes: [],
  instructors: [],
  students: [],
  notes: [],
  exams: [],
  library: [
    reference('hizli-zar', 'Zar, zorluk ve Lucky Break', 'İlgili özellik zarını atın ve sonucu hedefle karşılaştırın.',
      'Anlatıcı, neyi nasıl yaptığınıza göre özelliği ve zorluğu belirler. Zarın en yüksek yüzü geldiyse ve ham toplam hedefin altındaysa aynı zarı yeniden atıp ekleyin. Ham toplam hedefi bulduğunda durun ve uygun bonusları ekleyin. Sonucun hedefe eşit olması başarı için yeterlidir.',
      'Hızlı Başvuru', rules, 'Kids on Brooms temel kural kitabı · s. 43–47'),
    reference('hizli-jeton', 'Zorluk jetonları', 'Üç jetonla başlayın. Kesinleşen her başarısız denemeden sonra bir jeton alın.',
      'Bir jeton, sonraki bir denemenin sonucuna normalde +1 ekler. Planlı bir eylemde diğer oyuncular, nasıl yardım ettiklerini anlatarak Anlatıcı onayıyla jeton harcayabilir. Bazı güçlü yanların kendi jeton giderleri veya istisnaları vardır.',
      'Hızlı Başvuru', characterSheet, 'Hunters Entertainment · Resmî karakter kâğıdı, temel kitap s. 46–47, 90–91'),
    reference('hizli-buyuler', 'Büyü atmak', 'Etkisini tarif edin. Anlatıcı özelliği ve zorluğu belirlesin.',
      'Anlatıcı etkinin gerçekliği ne kadar değiştirdiğine, alanına, süresine ve deneyiminize bakar. Zorluğu başlamadan öğrenirsiniz. Uygun özellik zarının yanına büyü d4’ünü ekleyin ve geçerli bonusları uygulayın. İsteksiz bir canlı hedefe doğrudan etki eden büyüyü iki tarafın karşılıklı büyü denemesiyle çözün.',
      'Hızlı Başvuru', rules, 'Kids on Brooms temel kural kitabı · s. 52–58'),
    reference('hizli-planli-ani', 'Planlı eylem ve ani karar', 'Hazırlık varsa özellik zarının yarısını almak bir seçenektir.',
      'Anlatıcı sahnenin yeterince elverişli olduğuna karar verirse planlı, büyüsüz bir deneme için zar atın veya zarın en yüksek değerinin yarısını kullanın. Ani kararda zar gerekir ve normalde başkaları jetonla yardım edemez. Korkuyla yüzleşmek de ani karara yol açabilir.',
      'Hızlı Başvuru', rules, 'Kids on Brooms temel kural kitabı · s. 46–51'),
    reference('el-kitabi-karakter', 'Karakter oluşturma', 'Bir arketip, motivasyon, korku ve okulda ilişkiler belirleyin.',
      'd4, d6, d8, d10, d12 ve d20’yi Brains, Brawn, Fight, Flight, Grit ve Charm arasında birer kez dağıtın. Sınıf kademenizi, güçlü yanlarınızı ve kusurlarınızı seçin. Asanızın ağacı ve çekirdeği, süpürgeniz, hayvan yoldaşınız ve çantanız için ayrıntılar ekleyin.',
      'El Kitabı', characterSheet, 'Hunters Entertainment · Resmî karakter kâğıdı, temel kitap s. 11–42'),
    reference('el-kitabi-ozellikler', 'Altı özellik', 'Yapmaya çalıştığınız şey kadar yaklaşımınız da hangi zarı seçeceğinizi belirler.',
      'Brains akıl yürütme ve araştırma, Brawn beden gücü, Fight mücadele, Flight kaçış ve hızlı manevra, Grit direnç ve sebat, Charm ise sosyal etki için başlangıç noktalarıdır. Aynı kapı için bir mekanizmayı çözmek Brains, kapıyı kaldırmak Brawn gerektirebilir.',
      'El Kitabı', rules, 'Kids on Brooms temel kural kitabı · s. 23–27, 44–45'),
    reference('el-kitabi-okul', 'Okulu birlikte kurmak', 'Kampüs, dersler ve öğrenci ilişkileri oyun sırasında şekillenir.',
      'Önce okulun tonunu ve masanın sınırlarını belirleyin. Her oyuncu bir kampüs ayrıntısı önerebilir: bir yer, bir ders veya okul hakkında dolaşan bir söylenti. Apate’nin okul kayıtlarını Anlatıcı masanızın kararlarına göre güncelleyebilir.',
      'El Kitabı', preview, 'Kids on Brooms yayınevi önizlemesi · s. 3–5'),
    reference('el-kitabi-ders-isaretleri', 'Dersler ve ilerleme işaretleri', 'Öğrendiklerinizi macerada kullandığınızda dersinizde ilerleyin.',
      'Çok oturumlu oyunda dönem için üç ders seçilir. Oturum sonunda Anlatıcıyla birlikte kullandığınız derslerden en çok ikisini işaretleyin, her derse en fazla bir işaret verin. Bir derste toplam 2, 6 ve 10 işaret, ilgili büyü alanında sırasıyla +1, +3 ve +5’lik uzmanlık basamakları açar. Okulun sınav sonuçları ayrı bir hikâye kaydıdır.',
      'El Kitabı', classSchedule, 'Hunters Entertainment · Resmî ders çizelgesi, temel kitap s. 36'),
    reference('el-kitabi-npc', 'NPC kullanımı', 'NPC’yi masada hatırlatacak bir davranış ve bir motivasyon yazın.',
      'NPC kâğıdına öğrencilerin bildiği ilişki ve görevleri ekleyin. Gizli amaçlar, saklanan bilgiler ve yalnızca Anlatıcının uygulayacağı ayrıntılar için özel alanı kullanın. Bir NPC’nin sahnedeki tavrını, istediği şey ve bu isteği dile getirme biçimi belirlesin.',
      'El Kitabı', rules, 'Kids on Brooms temel kural kitabı · Anlatıcı bölümü s. 67–81'),
    reference('resmi-karakter', 'Karakter kâğıdı PDF', 'Hunters Entertainment’ın ücretsiz, tek sayfalık karakter kâğıdı.',
      'Arketip, özellik zarları, zorluk jetonları, asa, süpürge ve güçlü yanlar için alanlar içerir.',
      'Resmî Kaynak', characterSheet, 'Hunters Entertainment · PDF'),
    reference('resmi-cizelge', 'Ders çizelgesi PDF', 'Hafta içi dersleri ve ilerleme işaretlerini kâğıtta takip edin.',
      'Resmî şablonda sabah, öğleden sonra, ders dışı etkinlik ve gece satırları ile ders işaretleri için ayrı bir bölüm bulunur.',
      'Resmî Kaynak', classSchedule, 'Hunters Entertainment · PDF'),
    reference('resmi-kurallar', 'Kids on Brooms temel kural kitabı', 'Türkçe başvuru kartlarının dayandığı özgün oyun kitabı.',
      'Jonathan Gilmour, Doug Levandowski ve Spenser Starke’ın oyunu için Renegade Game Studios’un dijital sürüm sayfası.',
      'Resmî Kaynak', rules, 'Renegade Game Studios · Dijital sürüm'),
    reference('resmi-onizleme', 'Temel kitabın ücretsiz önizlemesi', 'Oyun tanıtımı, masanın sınırları ve okulu birlikte kurma hakkında yayınevi örneği.',
      'İngilizce önizleme, kitabın içindekiler sayfasını ve giriş bölümlerini içerir.',
      'Resmî Kaynak', preview, 'DriveThruRPG · Yayınevi önizlemesi'),
    reference('resmi-ekler', 'Free Content Friday ekleri', 'Renegade’in ücretsiz Kids on Brooms içerik derlemesi.',
      'Anlatıcı, okuluna uygun yayımlanmış macera ve ek materyalleri derlemenin sayfasından inceleyebilir.',
      'Resmî Kaynak', 'https://renegadegamestudios.com/kids-on-brooms-free-content-friday-september-2021/', 'Renegade Game Studios · Ücretsiz derleme', 'staff'),
    reference('resmi-ilk-gun', 'First Day Finders ve Lost on the Nis', 'Doug Levandowski’nin iki okul macerası.',
      'Yayınevi sayfası maceraların tanıtımlarını ve indirme bağlantılarını içerir. Bu materyaller Anlatıcıya yöneliktir.',
      'Resmî Kaynak', 'https://renegadegamestudios.com/blog/free-content-for-kids-on-brooms-and-outbreak-undead/', 'Renegade Game Studios · Ücretsiz maceralar', 'staff'),
  ],
  abilities: [],
  characters: [],
};
