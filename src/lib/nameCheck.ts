/**
 * هل الاسم ده شكله اسم شخص بجد؟ (نفس الملف في الأدمن وموقع العميل)
 * جوجل بيجيب اسم الحساب زي ما هو: بلد، لقب، اسم قناة، إيموجي… فبنسأل صاحبه «نناديك بإيه؟».
 * الشك بس: مفيش اسم بيترفض. اللي يأكد إنه اسمه بيتساب.
 */
const fold = (s: string) =>
  s.normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f\u064B-\u0652\u0640\u200b-\u200f\u2066-\u2069]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[øØ]/g, 'o').replace(/[ƏəЭ]/g, 'e').toLowerCase()
    // فرانكو: Mo7amed / A7med / 3omar
    .replace(/(?<=[a-z])[79]|[79](?=[a-z])/g, 'h').replace(/3(?=[a-z])|(?<=[a-z])3/g, 'a').replace(/2(?=[a-z])|(?<=[a-z])2/g, 'a').replace(/(?<=[a-z])5|5(?=[a-z])/g, 'kh');

const AR_NAMES = 'احمد محمد محمود مصطفي علي عمر عمرو حسن حسين حسام يوسف ابراهيم خالد كريم طارق سعيد سيد السيد سامي سمير سامح شادي هاني وليد ياسر ياسين زياد مروان معاذ اسلام ايمن اشرف عادل عماد عصام جمال كمال نادر ناصر نور نبيل وائل وجيه رضا رمضان شعبان رجب صلاح طه ادم بلال تامر حازم حاتم حماده حمزه حمدي خليل رامي رائد زكريا زين سليم سليمان سيف شريف صابر صالح ضياء عبدالله عبدالرحمن عبدالرحيم عبدالعزيز عثمان عيسي غريب فادي فارس فؤاد فاروق فتحي فريد فوزي قاسم لؤي ماجد مازن مالك ماهر مجدي مدحت مراد مسعد معتز منصور مهند موسي مؤمن هشام هيثم يحيي يونس انس اياد باسم براء بكر جابر رافت سعد شاكر عاطف عامر عزت علاء مهاب نجيب مينا جرجس بيتر كيرلس مارك مايكل عوف بدر انور ايهاب اسماعيل عمار راشد فهد سلطان تركي متعب فاطمه مريم منه سلمي ساره نورهان اسماء ايه اميره امل امال ايمان بسمه جني حبيبه حنان دينا دعاء رانيا رحمه ريم رنا روان زينب سهير شيماء شهد شروق شيرين عبير غاده لبني ليلي مني مي نادين نجلاء ندي نرمين نهي هاله هبه هدي هند ياسمين يارا جنه ملك مروه';
const EN_NAMES = 'ahmed ahmad mohamed mohammed muhammad mohammad mohamad muhammed mohmed mohamd mahmoud mahmod mostafa mustafa moustafa ali omar omer amr hassan hasan hussein hossam yousef youssef yusuf yousif yosef ibrahim ebrahim khaled khalid karim kareem tarek tariq said saeed saied sayed elsayed sami samy samir sameh shady shadi hany hani walid waleed yasser yaser yassin yaseen ziad zeyad marwan moaz eslam islam ayman ashraf adel emad essam gamal kamal nader nasser nour nabil wael reda ramadan ragab salah taha adam belal bilal tamer hazem hatem hamada hamza hamdy khalil ramy rami raed zakaria zain zein selim soliman seif saif sherif sharif saber saleh abdullah abdallah abdelrahman abdulrahman abdalrahman abdelaziz abdelhamed osman eissa issa fady fadi fares faris fouad farouk fathy farid fawzy kasem qasem loay maged majed mazen malek maher magdy medhat morad mosad mosaad moataz mansour mansor mohanad mousa mussa momen hesham hisham haitham yehia yahya younes yunus anas anass eyad iyad basem baraa bakr gaber saad shaker atef amer amir ezzat alaa mina george peter kerolos mark michael john hashem abker aouf badr anwar ehab ismail ammar shaher fatma mariam maryam menna salma sara sarah nourhan asmaa aya amira amal eman iman basma habiba hanan dina doaa rania rahma reem rana rawan zeinab shaimaa shahd shreen sherine laila layla mona mai nada nadine nermin noha hala heba huda hoda hend yasmin yasmine yara marwa malak';
const NAMES = new Set([...AR_NAMES.split(' '), ...EN_NAMES.split(' ')]);
/** كلام مش أسماء ناس (بلاد، رتب، حسابات، ألقاب نت) */
const NOT_NAMES = new Set(('فلسطين مصر سوريا السودان السعوديه ليبيا العراق القاهره الزقازيق الاهلي الزمالك العمل شغل حساب جديد قديم موبايل تليفون محل شركه مكتب صالون حلاق تيتو ملك ملوك الملك اسد الاسد القلب الحب حبيبي مجهول زائر عميل زبون اختبار تجربه لا يوجد بدون اسم اكشنه '
  + 'palestine egypt syria sudan cairo zagazig work office shop store company account user guest test admin customer mobile phone new old gmail google samsung iphone official channel gaming gamer game yt tv king queen boss master joker killer ghost lion love my me you nis earn money kids family baby none null unknown name noname').split(' '));

const known = (w: string) => NAMES.has(w) || NAMES.has(w.replace(/^(ال|el-?|al-?)/, '')) || /^(عبد|abd|abou|abo|abu|ابو)./.test(w) || /^(عبد|abd|abdel|abdul|abou|abo|abu|ابو|د|dr|m|eng|م)$/.test(w);

export function oddName(raw: string | null | undefined): boolean {
  const name = (raw ?? '').trim();
  if (name.length < 2) return true;
  if (/\p{Extended_Pictographic}/u.test(name)) return true;
  const f = fold(name);
  if (/@|https?:|www\.|\.com/.test(f)) return true;
  // أرقام لوحدها (hassan 61998) أو رموز جوه الاسم
  if (/(^|[\s_.-])\d+($|[\s_.-])|\d{3,}/.test(f) || /[_*#$%^&+=<>[\]{}|\\/~!؟?]/.test(f)) return true;
  const words = f.replace(/[.,'’`()"-]+/g, ' ').split(/\s+/).filter(Boolean);
  if (!words.length || !words.some((w) => /\p{L}{2}/u.test(w))) return true;
  // نفس الحرف ٣ مرات ورا بعض: Ahmeeeed
  if (words.some((w) => /(\p{L})\1\1/u.test(w))) return true;
  // نفس الكلام متكرر: «Dana kids Dana kids»
  const half = words.length / 2;
  if (words.length >= 4 && words.length % 2 === 0 && words.slice(0, half).join(' ') === words.slice(half).join(' ')) return true;
  // أول كلمة اسم معروف: تمام مهما كان اللي بعدها (Ahmed The Joker)
  if (known(words[0]!) && !(words.length === 1 && NOT_NAMES.has(words[0]!))) return false;
  if (words.some((w) => NOT_NAMES.has(w))) return true;
  if (words.slice(1).some(known)) return false;
  // كلمة واحدة مش معروفة (LeloO, MARO)، أو كلمتين قصيرين (Ze Zo)
  return words.length === 1 || words.every((w) => w.length <= 3);
}

/** محتاجين نسأله؟ لو أكد الاسم ده بنفسه قبل كده، لأ */
export function shouldAskName(p: { full_name?: string | null; name_confirmed?: string | null } | null | undefined): boolean {
  const name = p?.full_name?.trim() ?? '';
  return !!name && name !== (p?.name_confirmed ?? '').trim() && oddName(name);
}
