import type { InteriorType, NPCRole, ShopCategory } from './types';

export interface BusinessRecord {
  id: string;
  businessName: string;
  category: ShopCategory;
  buildingType: 'commercial_shop' | 'heritage_shop' | 'cafe_dining' | 'residential_mixed';
  signboardEnglish: string;
  signboardLocal: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  interiorType: InteriorType;
  openingHours: string;
  npcRoles: NPCRole[];
  interactions: ('enter' | 'talk' | 'sit')[];
}

export interface SignEntry {
  key: string;
  category: ShopCategory;
  businessName: string;
  localScripts: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  interiorType: InteriorType;
}

const CATEGORY_BUSINESS_CATALOG: Record<
  ShopCategory,
  {
    interiorType: InteriorType;
    openingHours: string;
    bgColor: string;
    textColor: string;
    accentColor: string;
    variants: { name: string; local: string }[];
  }
> = {
  chai: {
    interiorType: 'irani_cafe',
    openingHours: '05:00 AM – 11:30 PM',
    bgColor: '#1f4e3d',
    textColor: '#fef9c3',
    accentColor: '#f59e0b',
    variants: [
      { name: 'OLD CITY IRANI CAFE', local: 'ایران چائے · ओल्ड सिटी ईरानी कैफे · ఓల్డ్ సిటీ ఇరానీ కేఫ్' },
      { name: 'CHARMINAR TEA CORNER', local: 'چارمینار چائے · चारमीनार टी · చార్మినార్ టీ కార్నర్' },
      { name: 'ROYAL CHAI HOUSE', local: 'شاہی چائے · रॉयल चाय · రాయల్ చాయ్ హౌస్' },
      { name: 'DECCAN IRANI HOTEL', local: 'دکن ہوٹل · दक्कन ईरानी · దక్కన్ ఇరానీ హోటల్' },
      { name: 'GULZAR CHAI POINT', local: 'گلزار چائے · गुलज़ार चाय · గుల్జార్ చాయ్' },
      { name: 'NIZAMI CHAI & BUN', local: 'نظامی چائے · निज़ामी चाय · నిజామీ చాయ్' },
    ],
  },
  biryani: {
    interiorType: 'biryani_restaurant',
    openingHours: '11:00 AM – 12:00 AM',
    bgColor: '#14532d',
    textColor: '#fefce8',
    accentColor: '#facc15',
    variants: [
      { name: 'DECCAN BIRYANI HOUSE', local: 'دکن بریانی · दक्कन बिरयानी · దక్కన్ బిర్యానీ హౌస్' },
      { name: 'OLD CITY FOOD POINT', local: 'فوڈ پوائنٹ · ओल्ड सिटी फ़ूड · ఓల్డ్ సిటీ ఫుడ్ పాయింట్' },
      { name: 'HYDERABAD KITCHEN', local: 'حیدرآباد کچن · हैदराबाद किचन · హైదరాబాద్ కిచెన్' },
      { name: 'SHAHI DUM HANDI', local: 'شاہی ہانڈی · शाही दम हांडी · షాహీ దమ్ హండీ' },
      { name: 'GOLCONDA ZAFRANI BIRYANI', local: 'زعفرانی بریانی · ज़ाफ़रानी · జాఫ్రానీ బిర్యానీ' },
      { name: 'MADINA HALEEM & KABAB', local: 'حلیم و کباب · हलीम कबाब · హలీమ్ & కబాబ్' },
    ],
  },
  pearls: {
    interiorType: 'pearl_jewellery',
    openingHours: '10:00 AM – 09:30 PM',
    bgColor: '#122938',
    textColor: '#f8fafc',
    accentColor: '#eab308',
    variants: [
      { name: 'DECCAN PEARLS', local: 'دکن موتی · दक्कन पर्ल्स · దక్కన్ ముత్యాలు' },
      { name: 'ROYAL PEARL COLLECTION', local: 'شاہی موتی · रॉयल पर्ल्स · రాయల్ పెర్ల్స్' },
      { name: 'OLD CITY JEWELLERS', local: 'جواہرات · ओल्ड सिटी ज्वैलर्स · ఓల్డ్ సిటీ జ్యువెలర్స్' },
      { name: 'NIZAMI MOTI MAHAL', local: 'نظامی موتی · निज़ामी मोती · నిజామీ మోతీ మహల్' },
      { name: 'PATHERGATTI PEARL EMPORIUM', local: 'پتھر گٹی موتی · पत्थरगट्टी पर्ल्स · పత్తర్ గట్టి ముత్యాలు' },
      { name: 'CHARMINAR MOTI BAZAAR', local: 'موتی بازار · मोती बाज़ार · మోతీ బజార్' },
    ],
  },
  bangles: {
    interiorType: 'bangle_shop',
    openingHours: '09:30 AM – 10:30 PM',
    bgColor: '#7a192a',
    textColor: '#fde68a',
    accentColor: '#f59e0b',
    variants: [
      { name: 'LAAD LAC BANGLE PALACE', local: 'لاڈ چوڑی محل · लाड़ चूड़ी महल · లాడ్ గాజులు' },
      { name: 'NOOR BRIDAL CHOODI', local: 'نور کنگن · नूर कंगन · నూర్ కంగన్' },
      { name: 'SHAHI KANGAN BAZAAR', local: 'شاہی کنگن · शाही कंगन · షాహీ గాజులు' },
      { name: 'GULZAR BANGLE HOUSE', local: 'گلزار چوڑی · गुलज़ार चूड़ी · గుల్జార్ గాజులు' },
      { name: 'SUHAGAN LAC BANGLES', local: 'سہاگن چوڑی · सुहागन चूड़ी · సుహాగన్ గాజులు' },
      { name: 'MEENA BANGLE CORNER', local: 'مینا چوڑی · मीना कंगन · మీనా గాజుల షాప్' },
    ],
  },
  clothing: {
    interiorType: 'clothing_store',
    openingHours: '10:00 AM – 10:00 PM',
    bgColor: '#4c1d3d',
    textColor: '#fdf2f8',
    accentColor: '#f59e0b',
    variants: [
      { name: 'DECCAN FASHION HOUSE', local: 'دکن فیشن · दक्कन फ़ैशन · దక్కన్ ఫ్యాషన్ హౌస్' },
      { name: 'OLD CITY GARMENTS', local: 'گارمنٹس · ओल्ड सिटी गारमेंट्स · ఓల్డ్ సిటీ గార్మెంట్స్' },
      { name: 'ROYAL SILK COLLECTION', local: 'شاہی ریشم · रॉयल सिल्क · రాయల్ సిల్క్స్' },
      { name: 'PATHERGATTI ZARI & SAREES', local: 'زری ساڑھی · ज़री साड़ी · పత్తర్ గట్టి శారీస్' },
      { name: 'NIZAMI SHERWANI TAILORS', local: 'شیروانی ٹیلر · शेरवानी · నిజామీ షేర్వాణీ' },
      { name: 'KHAZANA DUPATTA & SUITS', local: 'خزانہ سوٹس · खज़ाना सूट्स · ఖజానా డ్రెస్సెస్' },
    ],
  },
  bakery: {
    interiorType: 'bakery',
    openingHours: '06:00 AM – 11:00 PM',
    bgColor: '#5c3317',
    textColor: '#fef3c7',
    accentColor: '#f59e0b',
    variants: [
      { name: 'CITY BAKERY & BISCUITS', local: 'سٹی بیکری · सिटी बेकरी · సిటీ బేకరీ' },
      { name: 'DECCAN BAKERS', local: 'دکن بیکرز · दक्कन बेकर्स · దక్కన్ బేకర్స్' },
      { name: 'OLD CITY BISCUIT HOUSE', local: 'بسکٹ ہاؤس · बिस्कुट हाउस · ఓల్డ్ సిటీ బిస్కెట్స్' },
      { name: 'SHAHI BUN & PASTRY', local: 'شاہی بیکری · शाही बन · షాహీ బన్ బేకరీ' },
      { name: 'CHARMINAR DILPASAND BAKERS', local: 'دلپسند بیکرز · दिलपसंद · దిల్‌పసంద్ బేకర్స్' },
    ],
  },
  shoes: {
    interiorType: 'general_store',
    openingHours: '10:00 AM – 09:30 PM',
    bgColor: '#3b2416',
    textColor: '#fef3c7',
    accentColor: '#f59e0b',
    variants: [
      { name: 'DECCAN JUTTI HOUSE', local: 'دکن جوتی · दक्कन जूती · దక్కన్ ఫుట్‌వేర్' },
      { name: 'NAWABI MOJARI & CHAPPAL', local: 'نوابی موجری · नवाबी मोजरी · నవాబీ చెప్పులు' },
      { name: 'OLD CITY FOOTWEAR', local: 'فٹ ویئر · फुटवेयर · ఓల్డ్ సిటీ ఫుట్‌వేర్' },
      { name: 'CHARMINAR LEATHER SHOES', local: 'چمڑے کے جوتے · लेदर शूज़ · లెదర్ షూస్' },
    ],
  },
  mobile: {
    interiorType: 'general_store',
    openingHours: '10:00 AM – 10:00 PM',
    bgColor: '#0f172a',
    textColor: '#e0f2fe',
    accentColor: '#38bdf8',
    variants: [
      { name: 'CHARMINAR MOBILE ZONE', local: 'موبائل زون · मोबाइल ज़ोन · మొబైల్ జోన్' },
      { name: 'DECCAN TELECOM & REPAIR', local: 'موبائل ریپیئر · मोबाइल रिपेयर · మొబైల్ రిపేర్' },
      { name: 'MADINA SMARTPHONES', local: 'اسمارٹ فون · स्मार्टफ़ोन · స్మార్ట్‌ఫోన్స్' },
      { name: 'PATHERGATTI MOBILE MART', local: 'موبائل مارٹ · मोबाइल मार्ट · మొబైల్ మార్ట్' },
    ],
  },
  electronics: {
    interiorType: 'general_store',
    openingHours: '10:00 AM – 09:30 PM',
    bgColor: '#1e293b',
    textColor: '#f8fafc',
    accentColor: '#60a5fa',
    variants: [
      { name: 'MADINA ELECTRONICS', local: 'مدینہ الیکٹرانکس · मदीना इलेक्ट्रॉनिक्स · మదీనా ఎలక్ట్రానిక్స్' },
      { name: 'DECCAN APPLIANCES', local: 'الیکٹریکل · इलेक्ट्रिकल · దక్కన్ ఎలక్ట్రికల్స్' },
      { name: 'SHALIBANDA FAN & LIGHTS', local: 'پنکھا و لائٹ · फ़ैन लाइट · ఫ్యాన్ & లైట్స్' },
      { name: 'OLD CITY RADIO & TV', local: 'ریڈیو ٹی وی · इलेक्ट्रॉनिक्स · రేడియో & టీవీ' },
    ],
  },
  grocery: {
    interiorType: 'grocery_store',
    openingHours: '07:00 AM – 10:30 PM',
    bgColor: '#3f6212',
    textColor: '#fef9c3',
    accentColor: '#facc15',
    variants: [
      { name: 'DECCAN KIRANA & SPICES', local: 'دکن کرانہ · दक्कन किराना · దక్కన్ కిరాణా' },
      { name: 'MIR ALAM MASALA STORE', local: 'مسالہ اسٹور · मसाला स्टोर · మసాలా స్టోర్' },
      { name: 'SHAHI DRY FRUITS & KIRANA', local: 'خشک میوہ · ड्राई फ्रूट्स · డ్రై ఫ్రూట్స్' },
      { name: 'OLD CITY PROVISIONS', local: 'جنرل پروویژن · किराना स्टोर · కిరాణా స్టోర్' },
    ],
  },
  sweets: {
    interiorType: 'bakery',
    openingHours: '08:00 AM – 10:30 PM',
    bgColor: '#881337',
    textColor: '#fff1f2',
    accentColor: '#fbbf24',
    variants: [
      { name: 'SHAHI MITHAI HOUSE', local: 'شاہی مٹھائی · शाही मिठाई · షాహీ స్వీట్స్' },
      { name: 'DECCAN JAUZI HALWA', local: 'جوزی حلوہ · जौज़ी हलवा · జౌజీ హల్వా' },
      { name: 'GULZAR BADAM & MITHAI', local: 'بادام مٹھائی · बादाम मिठाई · బాదాం స్వీట్స్' },
      { name: 'NIZAMI QURBANI SWEETS', local: 'قربانی سویٹس · मिठाई घर · నిజామీ స్వీట్స్' },
    ],
  },
  fruit: {
    interiorType: 'grocery_store',
    openingHours: '07:00 AM – 10:00 PM',
    bgColor: '#166534',
    textColor: '#fef9c3',
    accentColor: '#84cc16',
    variants: [
      { name: 'GULZAR FRESH FRUITS', local: 'تازہ پھل · ताज़ा फल · తాజా పండ్లు' },
      { name: 'DECCAN MANGO & MELON', local: 'آم و تربوز · आम खरबूजा · మామిడి పండ్లు' },
      { name: 'SHAHI JUICE & FRUITS', local: 'فروٹ جوس · फ्रूट जूस · ఫ్రూట్ జ్యూస్' },
    ],
  },
  vegetables: {
    interiorType: 'grocery_store',
    openingHours: '06:00 AM – 09:30 PM',
    bgColor: '#14532d',
    textColor: '#ecfccb',
    accentColor: '#a3e635',
    variants: [
      { name: 'SUBZI MANDI FRESH', local: 'سبزی منڈی · सब्ज़ी मंडी · కూరగాయలు' },
      { name: 'PATEL MARKET GREENS', local: 'تازہ ترکاری · हरी सब्ज़ी · తాజా కూరగాయలు' },
      { name: 'MIR ALAM MANDI STORE', local: 'منڈی سبزی · मंडी स्टोर · మండి కూరగాయలు' },
    ],
  },
  meat: {
    interiorType: 'general_store',
    openingHours: '06:30 AM – 09:00 PM',
    bgColor: '#7f1d1d',
    textColor: '#fef2f2',
    accentColor: '#fca5a5',
    variants: [
      { name: 'DECCAN MUTTON & POULTRY', local: 'مٹن شاپ · मटन शॉप · మటన్ & చికెన్' },
      { name: 'OLD CITY FRESH MEAT', local: 'تازہ گوشت · फ्रेश मीट · ఫ్రెష్ మీట్' },
      { name: 'SHALIBANDA POULTRY MART', local: 'پولٹری مارٹ · चिकन मटन · పౌల్ట్రీ మార్ట్' },
    ],
  },
  paan: {
    interiorType: 'general_store',
    openingHours: '09:00 AM – 12:30 AM',
    bgColor: '#064e3b',
    textColor: '#ecfdf5',
    accentColor: '#34d399',
    variants: [
      { name: 'MEETHA PAAN MAHAL', local: 'میٹھا پان · मीठा पान · మీఠా పాన్' },
      { name: 'SHAHI BANARASI PAAN', local: 'بنارسی پان · बनारसी पान · బనారసీ పాన్' },
      { name: 'CHARMINAR PAAN CORNER', local: 'پان کارنر · पान कॉर्नर · పాన్ కార్నర్' },
    ],
  },
  flowers: {
    interiorType: 'general_store',
    openingHours: '05:30 AM – 09:30 PM',
    bgColor: '#9a3412',
    textColor: '#fef9c3',
    accentColor: '#facc15',
    variants: [
      { name: 'PHOOL BAZAAR GARLANDS', local: 'پھول بازار · फूल बाज़ार · పూల మార్కెట్' },
      { name: 'MOGRA & CHAMELI FLOWERS', local: 'موگرا ہار · मोगरा फूल · మల్లె పూలు' },
      { name: 'GULZAR FLOWER HOUSE', local: 'گلزار پھول · गुलज़ार फूल · గుల్జార్ ఫ్లవర్స్' },
    ],
  },
  perfume: {
    interiorType: 'pearl_jewellery',
    openingHours: '09:30 AM – 10:00 PM',
    bgColor: '#312e81',
    textColor: '#fef3c7',
    accentColor: '#fbbf24',
    variants: [
      { name: 'DECCAN ATTAR HOUSE', local: 'دکن عطر · दक्कन अत्तर · దక్కన్ అత్తర్' },
      { name: 'ROYAL OUDH PERFUMERY', local: 'شاہی عود · शाही ऊद · రాయల్ ఊద్' },
      { name: 'NIZAMI KHUSHBOO ATTAR', local: 'خوشبو عطر · खुशबू अत्तर · అత్తర్ పర్ఫ్యూమ్స్' },
    ],
  },
  general: {
    interiorType: 'general_store',
    openingHours: '08:00 AM – 10:00 PM',
    bgColor: '#334155',
    textColor: '#f8fafc',
    accentColor: '#38bdf8',
    variants: [
      { name: 'OLD CITY GENERAL STORES', local: 'جنرل اسٹور · जनरल स्टोर · జనరల్ స్టోర్' },
      { name: 'SHALIBANDA TRADERS', local: 'ٹریڈرز · ट्रेडर्स · శాలిబండ ట్రేడర్స్' },
      { name: 'DECCAN BAZAAR MART', local: 'دکن مارٹ · दक्कन मार्ट · దక్కన్ మార్ట్' },
      { name: 'CHARMINAR VARIETY EMPORIUM', local: 'ورائٹی اسٹور · वैरायटी स्टोर · వెరైటీ స్టోర్' },
    ],
  },
};

export function getAllSignCatalogEntries(): SignEntry[] {
  const entries: SignEntry[] = [];
  (Object.keys(CATEGORY_BUSINESS_CATALOG) as ShopCategory[]).forEach((cat) => {
    const meta = CATEGORY_BUSINESS_CATALOG[cat];
    meta.variants.forEach((v, idx) => {
      entries.push({
        key: `${cat}_${idx}`,
        category: cat,
        businessName: v.name,
        localScripts: v.local,
        bgColor: meta.bgColor,
        textColor: meta.textColor,
        accentColor: meta.accentColor,
        interiorType: meta.interiorType,
      });
    });
  });
  return entries;
}

/**
 * Deterministically assigns a category-accurate business record and unique signboard key
 * so no two neighboring shops on the same street share identical names or mismatched signage.
 */
export function assignBusinessRecordForBuilding(
  buildingId: string,
  category: ShopCategory,
  sequenceIndex: number,
  enterable: boolean,
): BusinessRecord {
  const meta = CATEGORY_BUSINESS_CATALOG[category] ?? CATEGORY_BUSINESS_CATALOG.general;
  const variantIdx = sequenceIndex % meta.variants.length;
  const variant = meta.variants[variantIdx];

  return {
    id: `${buildingId}_biz`,
    businessName: variant.name,
    category,
    buildingType:
      category === 'chai' || category === 'biryani'
        ? 'cafe_dining'
        : category === 'pearls' || category === 'bangles' || category === 'clothing'
          ? 'heritage_shop'
          : 'commercial_shop',
    signboardEnglish: variant.name,
    signboardLocal: variant.local,
    bgColor: meta.bgColor,
    textColor: meta.textColor,
    accentColor: meta.accentColor,
    interiorType: meta.interiorType,
    openingHours: meta.openingHours,
    npcRoles:
      category === 'chai' || category === 'biryani'
        ? ['shopkeeper', 'pedestrian', 'friend']
        : ['shopkeeper', 'family', 'pedestrian'],
    interactions: enterable ? ['enter', 'talk', 'sit'] : ['talk'],
  };
}

export function getSignKeyForBusiness(category: ShopCategory, sequenceIndex: number): string {
  const meta = CATEGORY_BUSINESS_CATALOG[category] ?? CATEGORY_BUSINESS_CATALOG.general;
  return `${category}_${sequenceIndex % meta.variants.length}`;
}

export function getInteriorLabel(interiorType: InteriorType): string {
  switch (interiorType) {
    case 'irani_cafe':
      return 'Irani Chai Cafe';
    case 'biryani_restaurant':
      return 'Hyderabadi Biryani House';
    case 'bangle_shop':
      return 'Lac Bangles Showroom';
    case 'pearl_jewellery':
      return 'Deccan Pearls & Jewellery';
    case 'clothing_store':
      return 'Silk & Ethnic Garments';
    case 'bakery':
      return 'Osmania Bakery & Sweets';
    case 'grocery_store':
      return 'Kirana & Spice Provision';
    case 'general_store':
      return 'Old City Bazaar Store';
    case 'residential_house':
      return 'Old City Deccan Home';
  }
}
