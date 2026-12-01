/**
 * Words that usually mean a listing breaks campus or Malaysian rules. Matching listings are not blocked,
 * just flagged for the admin, who makes the final call.
 */
const RULES: { label: string; words: string[] }[] = [
  { label: "Vape / tobacco", words: ["vape", "vapes", "e-cig", "ecig", "pod", "juice vape", "liquid vape", "rokok", "cigarette", "tobacco", "shisha", "tembakau"] },
  { label: "Alcohol", words: ["alcohol", "beer", "wine", "whisky", "vodka", "arak", "liquor", "soju"] },
  { label: "Drugs / medicine", words: ["ganja", "weed", "cannabis", "kratom", "ketum", "pil kuda", "syabu", "antibiotic", "prescription", "ubat kuat", "pil kurus", "slimming pill", "steroid"] },
  { label: "Weapons", words: ["gun", "pistol", "airsoft", "knife", "pisau lipat", "parang", "taser", "pepper spray", "spray lada", "bullet", "peluru"] },
  { label: "Fake / copied goods", words: ["replica", "first copy", "copy ori", "aaa grade", "kw", "counterfeit", "tiruan", "ori 1:1"] },
  { label: "Academic cheating", words: ["buat assignment", "assignment service", "ghost writer", "exam answer", "skema jawapan", "jawapan peperiksaan", "tolong buat tesis", "essay writing service"] },
  { label: "Gambling / adult", words: ["judi", "betting", "casino", "togel", "4d", "18sx", "porn", "lucah", "escort"] },
  { label: "Money scams", words: ["get rich", "duit cepat", "pelaburan", "investment return", "forex", "crypto signal", "skim cepat kaya", "pinjaman", "ah long", "loan"] },
];

const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const COMPILED = RULES.map((r) => ({ label: r.label, re: new RegExp(`(^|[^\\p{L}\\p{N}])(${r.words.map(escape).join("|")})(?=$|[^\\p{L}\\p{N}])`, "iu") }));

/** Returns the rule labels a piece of text matches, with the word that matched. */
export function flagText(...parts: (string | null | undefined)[]) {
  const text = parts.filter(Boolean).join(" \n ");
  const hits: string[] = [];
  for (const r of COMPILED) {
    const m = text.match(r.re);
    if (m) hits.push(`${r.label} ("${m[2]}")`);
  }
  return hits;
}

/** Simple checks for contact details or links in places they shouldn't be (e.g. to dodge the platform). */
export function looksLikeOffPlatform(text: string) {
  return /(wa\.me|t\.me|bit\.ly|tinyurl|https?:\/\/(?!.*(uitm|fsg))\S+)/i.test(text);
}
