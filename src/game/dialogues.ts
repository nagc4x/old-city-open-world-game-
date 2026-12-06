import type { Gender, NPCLanguage, NPCRole } from './types';

export interface DialogueEntry {
  text: string;
  lang: NPCLanguage;
}

export interface GenderedDialoguePool {
  male: {
    ambient: DialogueEntry[];
    interact: DialogueEntry[];
  };
  female: {
    ambient: DialogueEntry[];
    interact: DialogueEntry[];
  };
}

/**
 * Strict Hyderabad language rule:
 * ONLY Hyderabadi Hindi / Dakhni ('hi-IN') and Telugu ('te-IN').
 * Distinct Male and Female pools with regionally authentic phrasing.
 */
export const HYDERABADI_DIALOGUES: Record<NPCRole, GenderedDialoguePool> = {
  shopkeeper: {
    male: {
      ambient: [
        { text: 'Aao miyaan, kya chahiye?', lang: 'hi-IN' },
        { text: 'Idhar dekho bhai, ekdum asli maal hai!', lang: 'hi-IN' },
        { text: 'Chai peeke jao miyaan, garam hai!', lang: 'hi-IN' },
        { text: 'Anna, itu randi, manchi designs unnayi!', lang: 'te-IN' },
        { text: 'Aao ustad, naya stock aaya aaj subah!', lang: 'hi-IN' },
        { text: 'Oka sari choodandi bhayya, rate takkuve!', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Arre aao miyaan! Dekho toh sahi, ekdum taza stock aaya aaj subah. Pasand aaya toh sahi rate laga deta hoon.',
          lang: 'hi-IN',
        },
        {
          text: 'Kya chahiye bhai? Asli moti, lac ki choodiyaan ya kadak Irani chai — sab behtareen milega idhar.',
          lang: 'hi-IN',
        },
        {
          text: 'Randi anna! Maadi Chaarminar deggara iravai yellu nunchi shop undi. Choodandi, manchi quality istha.',
          lang: 'te-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'Aao behen, idhar mast choodiyaan hain!', lang: 'hi-IN' },
        { text: 'Randi amma, kotha designs vachayi!', lang: 'te-IN' },
        { text: 'Dekho ji, ekdum sahi daam lagati hoon.', lang: 'hi-IN' },
        { text: 'Choodandi andi, chaala baaguntayi!', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Aao amma, andar aake dekho na! Laad Bazaar ke sabse khoobsurat kangan aur moti ke haar hain humare paas.',
          lang: 'hi-IN',
        },
        {
          text: 'Randi amma, koorchondi! Pellilla shopping ki kotha bangles vachayi, manchi rate ki isthaamu.',
          lang: 'te-IN',
        },
      ],
    },
  },
  pedestrian: {
    male: {
      ambient: [
        { text: 'Arre miyaan, kidhar jaare?', lang: 'hi-IN' },
        { text: 'Hau bhai, kya bolte?', lang: 'hi-IN' },
        { text: 'Nakko re, baad mein aate!', lang: 'hi-IN' },
        { text: 'Kaiku itna jaldi jaare?', lang: 'hi-IN' },
        { text: 'Kya scene hai miyaan?', lang: 'hi-IN' },
        { text: 'Anna, ekkada velthunnaru?', lang: 'te-IN' },
        { text: 'Konchem pakkaki jaragandi bhayya!', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Kya miyaan, ghoomne nikle kya? Charminar se Gulzar Houz tak paidal chalne ka alag hi maza hai.',
          lang: 'hi-IN',
        },
        {
          text: 'Ivala Old City lo full rush undi anna, kani Charminar deggara evening choodadam chaala baaguntundi!',
          lang: 'te-IN',
        },
        {
          text: 'Abhi Nimrah se chai aur Osmania biscuit khaake aaya hoon bhai. Kya swaad hai!',
          lang: 'hi-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'Ela unnaru andi?', lang: 'te-IN' },
        { text: 'Hau ji, sham ko bazaar mein full bheed rehti.', lang: 'hi-IN' },
        { text: 'Chaala baagundi kadha Charminar!', lang: 'te-IN' },
        { text: 'Chalo jaldi, ghar jaane ka time ho raha.', lang: 'hi-IN' },
        { text: 'Konchem side ivvandi andi.', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Sham ko Charminar ke paas aana kitna accha lagta hai na! Charo taraf dukaanein aur roshni rehti hai.',
          lang: 'hi-IN',
        },
        {
          text: 'Chaala baagundi andi ee Old City! Nenu Laad Bazaar lo bangles konukkovadaniki vachanu.',
          lang: 'te-IN',
        },
      ],
    },
  },
  friend: {
    male: {
      ambient: [
        { text: 'Chal bhai, biryani khane chalte.', lang: 'hi-IN' },
        { text: 'Aaj toh full rush hai re!', lang: 'hi-IN' },
        { text: 'Chai peeke jaate kya miyaan?', lang: 'hi-IN' },
        { text: 'Biryani tinadaniki veldama anna?', lang: 'te-IN' },
        { text: 'Hau bhai, ekdum mast hai!', lang: 'hi-IN' },
      ],
      interact: [
        {
          text: 'Kya bolte miyaan? Madina ki taraf biryani khane chalna hai kya? Khushboo yahin tak aari!',
          lang: 'hi-IN',
        },
        {
          text: 'Enti bhayya, roju evening manam ikkade Irani chai taagutham kadha! Oka cup cheppana?',
          lang: 'te-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'Chalo na behen, woh choodi ki dukaan dekhte.', lang: 'hi-IN' },
        { text: 'Raave, manam chai taagi veldham!', lang: 'te-IN' },
        { text: 'Aaj kitna accha mausam hai na!', lang: 'hi-IN' },
        { text: 'Aa dress chaala baagundi kadha!', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Hum log college ke baad hamesha yahin milte hain, Osmania biscuit aur chai ke bina din adhoora lagta.',
          lang: 'hi-IN',
        },
        {
          text: 'Nenu naa friend tho Charminar daggaraki vachanu, ikkada bangles shopping cheyyadam chaala ishtam!',
          lang: 'te-IN',
        },
      ],
    },
  },
  tourist: {
    male: {
      ambient: [
        { text: 'Waah bhai, Charminar kya zabardast dikhta hai!', lang: 'hi-IN' },
        { text: 'Yahan se ek photo lete hain miyaan!', lang: 'hi-IN' },
        { text: 'Charminar chaala grand ga undi andi!', lang: 'te-IN' },
        { text: 'Chalo Laad Bazaar bhi ghoom ke aate!', lang: 'hi-IN' },
      ],
      interact: [
        {
          text: 'Pehli baar Hyderabad aaya hoon bhai! Charminar ke itne paas khade rehna aur bazaar dekhna kamaal lag raha.',
          lang: 'hi-IN',
        },
        {
          text: 'Charminar minarets choodataniki vachamu andi, taruvatha Nimrah Cafe lo chai taagi Chowmahalla velthamu!',
          lang: 'te-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'Dekho kitne sundar meenar hain!', lang: 'hi-IN' },
        { text: 'Ikkada nunchi oka photo theeskundama?', lang: 'te-IN' },
        { text: 'Chalo moti aur choodiyaan dekhte hain!', lang: 'hi-IN' },
      ],
      interact: [
        {
          text: 'Itni purani imarat aur itni ronak! Humein logon ne kaha tha ke Nimrah ki Irani chai zaroor peena.',
          lang: 'hi-IN',
        },
        {
          text: 'Hyderabad paatha basthi chaala andanga undi! Chowmahalla nunchi naduchukuntu ikkadiki vachamu.',
          lang: 'te-IN',
        },
      ],
    },
  },
  vendor: {
    male: {
      ambient: [
        { text: 'Garam chai! Kadak Irani chai!', lang: 'hi-IN' },
        { text: 'Taaze phal lelo, meetha Banganapalli aam!', lang: 'hi-IN' },
        { text: 'Oka tea ivvandi! Garam samosa unnayi!', lang: 'te-IN' },
        { text: 'Osmania biscuit garma-garam!', lang: 'hi-IN' },
        { text: 'Taaja pandlu teesukondi anna!', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Ek cup kadak Irani chai pilau kya miyaan? Thakaan ek minute mein gayab ho jaayegi!',
          lang: 'hi-IN',
        },
        {
          text: 'Subah paanch baje se thela lagaate hain bhai. Old City kabhi sota nahi hai!',
          lang: 'hi-IN',
        },
        {
          text: 'Randi bhayya, vedi vedi samosa mariyu Irani chai undi, okasari ruchi choodandi!',
          lang: 'te-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'Mallepuvvulu! Taaja poolu teesukondi!', lang: 'te-IN' },
        { text: 'Taaze phool aur gajra lelo baaji!', lang: 'hi-IN' },
        { text: 'Taaja kooragayalu unnayi randi!', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Subah se taaze mogre aur chameli ke gajre leke baithi hoon amma, khushboo dekho kitni pyaari hai!',
          lang: 'hi-IN',
        },
        {
          text: 'Randi amma, roju udayam poolu ammuthaanu ikkada. Chaala fresh ga unnayi!',
          lang: 'te-IN',
        },
      ],
    },
  },
  elder: {
    male: {
      ambient: [
        { text: 'Purane shehar ki baat hi kuch aur hai.', lang: 'hi-IN' },
        { text: 'Beta, dekh ke chalo sadak par.', lang: 'hi-IN' },
        { text: 'Charminar waisa hi khada hai sadiyon se.', lang: 'hi-IN' },
        { text: 'Baabu, jaagrathaga nadavandi road meeda.', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Main bachpan se inhi galiyon mein pala-badha hoon beta. Pehle ghode ki bagghi chalti thi, ab auto aur gadiyaan hain.',
          lang: 'hi-IN',
        },
        {
          text: 'Nenu chinnappati nunchi ee Old City lo ne periganu baabu. Gulzar Houz, Char Kaman anni mana charitra gurthulu.',
          lang: 'te-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'Aaram se chalo beta, bheed bahut hai.', lang: 'hi-IN' },
        { text: 'Jaagrathaga vellandi amma.', lang: 'te-IN' },
        { text: 'Purani galiyon ki yaadein taaza ho jaati hain.', lang: 'hi-IN' },
      ],
      interact: [
        {
          text: 'Aaram se ghoomo beta, yahan koi jaldi nahi hai. Old City ko mehsoos karne mein waqt lagta hai.',
          lang: 'hi-IN',
        },
        {
          text: 'Maaku Charminar chuttu unna galiyullo tiragatam ante chaala praanam amma.',
          lang: 'te-IN',
        },
      ],
    },
  },
  student: {
    male: {
      ambient: [
        { text: 'Class khatam, ab seedha Nimrah pe chai!', lang: 'hi-IN' },
        { text: 'Laad Bazaar mein kitna rush hai re!', lang: 'hi-IN' },
        { text: 'Orey anna, Pathergatti lo friends wait chesthunnaru!', lang: 'te-IN' },
        { text: 'Chalo Chowmahalla side ghoom ke aate.', lang: 'hi-IN' },
      ],
      interact: [
        {
          text: 'College ke baad hum log seedha Charminar aate hain—garam chai, mast dost, aur sabse zabardast mahaul!',
          lang: 'hi-IN',
        },
        {
          text: 'Exam aipoyindi bhayya, anduke friends tho ikkada chai taagadaniki vachamu!',
          lang: 'te-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'College ke baad mast chai peene aaye!', lang: 'hi-IN' },
        { text: 'Manam kooda photo theeskundama?', lang: 'te-IN' },
        { text: 'Laad Bazaar mein nayi kurti dekhte chalo!', lang: 'hi-IN' },
      ],
      interact: [
        {
          text: 'Agar bheed se bachna hai toh chhoti galiyon se chalo, main road pe toh auto line lagi rehti hai!',
          lang: 'hi-IN',
        },
        {
          text: 'Maa college ikkadiki daggare andi, anduke snacks kosam ikkadiki vasthuntamu.',
          lang: 'te-IN',
        },
      ],
    },
  },
  family: {
    male: {
      ambient: [
        { text: 'Sab saath mein chalo, bheed zyada hai.', lang: 'hi-IN' },
        { text: 'Andaru kalisi randi, rush ekkuvaga undi.', lang: 'te-IN' },
        { text: 'Pehle dukaan chalte, phir biryani khayenge.', lang: 'hi-IN' },
      ],
      interact: [
        {
          text: 'Ghar mein shaadi hai ji, toh Laad Bazaar mein choodiyaan aur kapde lene aaye hain poore parivar ke saath.',
          lang: 'hi-IN',
        },
        {
          text: 'Kutumamtho kalisi Charminar choodadaniki vachamu andi, pillalu chaala enjoy chesthunnaru.',
          lang: 'te-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'Ammi, woh laal choodiyaan dekho!', lang: 'hi-IN' },
        { text: 'Ammayi, aa bangles choodu entha bagunnayo!', lang: 'te-IN' },
        { text: 'Bacchon ka haath pakad ke chalo.', lang: 'hi-IN' },
      ],
      interact: [
        {
          text: 'Shaadi ki saari kharidari hum log yahin Patthargatti aur Laad Bazaar se hi karte hain ji.',
          lang: 'hi-IN',
        },
        {
          text: 'Pillalatho Mecca Masjid bayata nadusthunte chaala prashanthanga anipisthundi.',
          lang: 'te-IN',
        },
      ],
    },
  },
  office: {
    male: {
      ambient: [
        { text: 'Traffic chala toh jaldi pahunchunga.', lang: 'hi-IN' },
        { text: 'Sham ko ghar jaate waqt phal lena hai.', lang: 'hi-IN' },
        { text: 'Office aipoyindi, oka tea taagi veldam.', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Subah kaam pe jaata hoon aur sham ko yahin Charminar ke paas doston se milke sukoon milta hai.',
          lang: 'hi-IN',
        },
        {
          text: 'Office nunchi vasthu ikkada bandi pakkana petti tea taagatam alavatu aipoyindi andi.',
          lang: 'te-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'Sham ki chai pee li, ab ghar chalte.', lang: 'hi-IN' },
        { text: 'Intiki velletappudu kooragayalu teesukovali.', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Kaam se nikal ke jab tak yahan ki chai aur Osmania biscuit na milen, din poora nahi hota.',
          lang: 'hi-IN',
        },
        {
          text: 'Evening traffic konchem ekkuva untundi kani ikkada snacks chaala fresh ga untayi.',
          lang: 'te-IN',
        },
      ],
    },
  },
  child: {
    male: {
      ambient: [
        { text: 'Dekho kabootar ud gaye!', lang: 'hi-IN' },
        { text: 'Abbu, mujhe gubbare chahiye!', lang: 'hi-IN' },
        { text: 'Choodu, enni paavuralu egarayo!', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Hum school se aate waqt roz Charminar ke kabootaron ko dekhte hain!',
          lang: 'hi-IN',
        },
        {
          text: 'Nanna nannu Sunday Charminar daggara ice cream ki theesukostharu!',
          lang: 'te-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'Ammi, dekho kitne kabootar hain!', lang: 'hi-IN' },
        { text: 'Amma, naaku aa bangles kaavali!', lang: 'te-IN' },
        { text: 'School chhutti ho gayi!', lang: 'hi-IN' },
      ],
      interact: [
        {
          text: 'Mujhe yahan ke rang-birange kangan aur gubbare bahut pasand hain!',
          lang: 'hi-IN',
        },
        {
          text: 'Choodu, aa pedda gopuram entha ethuga undo!',
          lang: 'te-IN',
        },
      ],
    },
  },
  autodriver: {
    male: {
      ambient: [
        { text: 'Charminar jaana kya miyaan?', lang: 'hi-IN' },
        { text: 'Aao bhai, Madina ya Shalibanda?', lang: 'hi-IN' },
        { text: 'Arre bhai, side do!', lang: 'hi-IN' },
        { text: 'Ekkadiki vellali bhayya? Auto!', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Kidhar jaana miyaan? Madina, Shalibanda, ya Koti? Chalo meter se leke jaata hoon!',
          lang: 'hi-IN',
        },
        {
          text: 'Randi anna, Gulzar Houz nunchi Afzal Gunj varaku drop chestha, traffic ekkuva undi kani shortcut thelusu!',
          lang: 'te-IN',
        },
      ],
    },
    female: {
      ambient: [
        { text: 'Auto bhai, Madina chalo!', lang: 'hi-IN' },
        { text: 'Shalibanda velthava anna?', lang: 'te-IN' },
      ],
      interact: [
        {
          text: 'Roz is road pe autos ki line lagi rehti hai ji, bazaar ka time jo hai!',
          lang: 'hi-IN',
        },
      ],
    },
  },
};

export function pickRandomDialogueEntry(
  role: NPCRole,
  kind: 'ambient' | 'interact',
  gender: Gender = 'male',
  preferredLang?: NPCLanguage,
  lastLine?: string,
  rng: () => number = Math.random,
): DialogueEntry {
  const rolePool = HYDERABADI_DIALOGUES[role] ?? HYDERABADI_DIALOGUES.pedestrian;
  const genderPool = rolePool[gender]?.[kind] ?? rolePool.male[kind];
  const filtered = preferredLang
    ? genderPool.filter((e) => e.lang === preferredLang)
    : genderPool;
  const pool = filtered.length > 0 ? filtered : genderPool;

  if (pool.length <= 1) {
    return pool[0] ?? { text: 'Hau miyaan!', lang: preferredLang ?? 'hi-IN' };
  }
  let candidate = pool[Math.floor(rng() * pool.length)];
  if (candidate.text === lastLine) {
    const idx = pool.indexOf(candidate);
    candidate = pool[(idx + 1) % pool.length];
  }
  return candidate;
}

export function pickRandomDialogue(
  role: NPCRole,
  kind: 'ambient' | 'interact',
  lastLine?: string,
  rng: () => number = Math.random,
  gender: Gender = 'male',
  preferredLang?: NPCLanguage,
): string {
  return pickRandomDialogueEntry(role, kind, gender, preferredLang, lastLine, rng).text;
}
