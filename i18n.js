"use strict";
// English and Hebrew. The English text is the key: t("Play") is "ניגון" in Hebrew.
// In the HTML, data-t marks text to translate and data-tl an aria-label (and title).
// A page listens for the "lang" event to redo what it wrote itself.
const HE = {
  // the timeline
  "Play": "ניגון", "Pause": "עצירה", "Find yours": "איפה שלי?", "Share": "שיתוף", "Download": "הורדה", "Close": "סגירה",
  "Turn sound on": "להפעיל צליל", "Mute": "להשתיק", "About Hikari": "על היקארי", "About": "אודות", "Nights": "לילות", "The light wall": "קיר האורות",
  "Move through the festival": "תנועה לאורך הפסטיבל", "Find your drawing": "מצאו את הציור שלכם",
  "Hikari logo: a red gate with the character for light": "הלוגו של היקארי: שער אדום עם הסימן היפני לאור", "Hikari logo": "הלוגו של היקארי",
  "Hikari on Instagram, @hikari_torii": "היקארי באינסטגרם, @hikari_torii",
  "Five nights of light": "חמישה לילות של אור",
  "People walked up to a light wall at the festival and drew about 1,200 pictures. Scroll to move through time. Stop, and a drawing paints itself. Each one leaves a star.":
    "אנשים ניגשו לקיר אורות בפסטיבל וציירו בערך 1,200 ציורים. גללו כדי לנוע בזמן. עצרו, והציור יצייר את עצמו. כל ציור משאיר כוכב.",
  "Enter": "כניסה", "What is this?": "מה זה?",
  "the wall saw: ": "הקיר ראה: ", "the wall had no idea": "לקיר לא היה מושג", "not recognized": "לא זוהה",
  "path rebuilt from the finished picture": "סדר הציור שוחזר מהתמונה הסופית", "drawn in the real order": "מצויר בסדר האמיתי", "path partly rebuilt": "סדר הציור שוחזר בחלקו",
  "Link copied": "הקישור הועתק", "Picture saved": "התמונה נשמרה", "The picture didn't work. Try again.": "התמונה לא הצליחה. נסו שוב.",
  "The drawings didn't load. Check the connection and reload the page.": "הציורים לא נטענו. בדקו את החיבור וטענו את הדף מחדש.",
  "drawings": "ציורים", "scans": "סריקות", "squares of light": "ריבועים של אור", "the wall recognized": "ציורים שהקיר זיהה",
  "shapes it knew but never spotted": "צורות שהקיר הכיר ולא זיהה אף פעם",
  "Follow @hikari_torii": "עקבו אחרי \u2066@hikari_torii\u2069", "What was Hikari-E?": "מה זה היה היקארי-E?", "Back to the first night": "חזרה ללילה הראשון",
  "Every star is a drawing": "כל כוכב הוא ציור", "Tap one to open it.": "געו בכוכב כדי לפתוח אותו.", "What the wall saw most": "מה הקיר ראה הכי הרבה", "Never recognized": "לא זוהו אף פעם",
  "fire, stick figure": "אש, איש קו",

  // the About page
  "Back to the nights": "חזרה ללילות",
  "A wall of light that draws back": "קיר של אור שמצייר בחזרה",
  "Hikari-E stood in the desert at Midburn 2026, by Har Tzin. Hikari (光) is Japanese for light, and the wall was built like a red wooden gate.":
    "היקארי-E עמד במדבר במידברן 2026, ליד הר צין. היקארי (光) פירושו אור ביפנית, והקיר נבנה כמו שער עץ אדום.",
  "Anyone could walk up, draw something and press SCAN. If the wall recognized the drawing, it came alive with a show made for it.":
    "כל אחד ואחת יכלו לגשת, לצייר משהו וללחוץ SCAN. אם הקיר זיהה את הציור, הוא התעורר לחיים עם מופע שנוצר במיוחד בשבילו.",
  "Festival drawings painting themselves on the wall": "ציורים מהפסטיבל מציירים את עצמם על הקיר",
  "What happened at the wall": "מה קרה ליד הקיר",
  "You drew": "ציירתם",
  "A joystick moved the cursor, a glowing knob picked the colour, and holding DRAW painted. Hold still, and it filled the whole area.":
    "ג'ויסטיק הזיז את הסמן, כפתור זוהר בחר צבע, ולחיצה על DRAW ציירה. מי שהחזיק בלי לזוז מילא את כל השטח.",
  "It looked": "הוא הסתכל",
  "SCAN sent a beam of light over your drawing while a computer in the desert worked out what it was. It had no internet.":
    "SCAN שלח קרן אור על הציור, ובינתיים מחשב במדבר ניסה להבין מה זה. בלי אינטרנט.",
  "It answered": "הוא ענה",
  "It knew 139 shapes, and they set off 128 shows across the whole wall. Fourteen of them were games you played with the same joystick.":
    "הוא הכיר 139 צורות, והן הפעילו 128 מופעים על כל הקיר. ארבעה-עשר מהם היו משחקים ששיחקתם עם אותו ג'ויסטיק.",
  "Or it didn't": "או שלא",
  "When it had no idea, an old Midburn veteran told you so, in Hebrew. The more you missed in a row, the more fed up he got.":
    "כשלא היה לו מושג, ותיק מידברן זקן אמר לכם את זה בפנים. ככל שפספסתם יותר ברצף, נמאס לו יותר.",
  "The podium": "העמדה",
  "This red box stood a few steps in front of the wall. Everything you drew started here.": "הקופסה האדומה הזאת עמדה כמה צעדים מול הקיר. כל ציור התחיל כאן.",
  "Drawing of the podium: a red box with a white top, a colour dial, a joystick and the DRAW, UNDO and SCAN buttons": "ציור של העמדה: קופסה אדומה עם משטח לבן, חוגת צבעים, ג'ויסטיק וכפתורי DRAW, UNDO ו-SCAN",
  "The colour dial": "חוגת הצבעים",
  "Turn it to pick a colour. The knob glowed in the colour you chose.": "מסובבים כדי לבחור צבע. הכפתור זהר בצבע שבחרתם.",
  "The joystick": "הג'ויסטיק",
  "It moved the cursor around the wall.": "הזיז את הסמן על הקיר.",
  "Hold it while you move to paint. Hold it still to fill an area.": "מחזיקים ומזיזים כדי לצייר. מחזיקים בלי לזוז כדי למלא שטח.",
  "It took back your last square. Hold it to take back more.": "ביטל את הריבוע האחרון. מחזיקים כדי לבטל עוד.",
  "Press it when you're done, and see what the wall thinks.": "לוחצים כשמסיימים, ורואים מה הקיר חושב.",
  "Cards to trade": "קלפים להחלפה",
  "We made 120 trading cards. Each had a shape the wall knew, a silly attack and a hint about its show. You didn't have to copy the picture. Your own version counted.":
    "הכנו 120 קלפים להחלפה. בכל קלף הייתה צורה שהקיר הכיר, מתקפה מטופשת ורמז למופע. לא היה צריך להעתיק את התמונה. גם הגרסה שלכם נחשבה.",
  "We gave the cards away during the event. Some camps got a card and an animation designed especially for them.":
    "חילקנו את הקלפים במתנה במהלך האירוע. כמה קאמפים קיבלו קלף ואנימציה שעוצבו במיוחד בשבילם.",
  "The cat card: 130 HP, attack Pastry Comet": "קלף החתול: 130 נקודות, מתקפת שביט מאפה",
  "The mushroom card: 90 HP, attack Shroom Boom": "קלף הפטרייה: 90 נקודות, מתקפת בום פטריות",
  "The Torii Gate card: 100 HP, attack Gate of Light": "קלף שער טורי: 100 נקודות, מתקפת שער האור",
  "The back of every card: find the wall, draw what's on the card your own way, press Scan": "הגב של כל קלף: מצאו את הקיר, ציירו את מה שבקלף בסגנון שלכם, לחצו Scan",
  "Cat": "חתול", "Mushroom": "פטרייה", "Torii Gate": "שער טורי", "The back, with how to play": "הגב, עם הוראות המשחק",
  "A necklace that kept your drawing":
    "שרשרת ששומרת את הציור",
  "We made red necklaces with the Hikari torii symbol and gave them away at the event. Each one could save a drawing.":
    "הכנו שרשראות אדומות עם סמל הטורי של היקארי וחילקנו אותן במתנה באירוע. כל שרשרת יכלה לשמור ציור.",
  "Put the symbol on the podium and draw, and the necklace kept it. Come back later, put it down again, and your drawing was back on the wall, ready for you or a friend to carry on.":
    "מניחים את הסמל על העמדה ומציירים, והשרשרת זוכרת. חוזרים אחר כך, מניחים שוב, והציור חוזר לקיר, מוכן שתמשיכו אותו, אתם או חברים.",
  "Drawing of the necklace: a red pendant with the Hikari torii symbol on a cord":
    "ציור של השרשרת: תליון אדום עם סמל הטורי של היקארי על חוט",
  "A wall that remembered": "קיר שזוכר",
  "When nobody was drawing, the wall replayed what people had drawn before, square by square, in the order they painted it.":
    "כשאף אחד לא צייר, הקיר ניגן מחדש את מה שאנשים ציירו קודם, ריבוע אחרי ריבוע, בסדר שבו צויר.",
  "What it was made of": "ממה זה היה עשוי",
  "A surface of 1.5 by 1.8 metres, with 36 rows of LED strip and 3,240 lights. Three lights made one square, so every drawing had 30 by 36 squares.":
    "משטח של 1.5 על 1.8 מטר, עם 36 שורות של פס לד ו-3,240 נורות. שלוש נורות יצרו ריבוע אחד, אז בכל ציור היו 30 על 36 ריבועים.",
  "Five nights in numbers": "חמישה לילות במספרים",
  "drawings on this site": "ציורים באתר הזה", "presses of SCAN": "לחיצות על SCAN", "squares of light, at least": "ריבועים של אור, לפחות", "drawings the wall recognized": "ציורים שהקיר זיהה",
  "Eight pictures of what happened. Download them and post them: they're made for Instagram.": "שמונה תמונות של מה שקרה. אפשר להוריד ולפרסם: הן מותאמות לאינסטגרם.",
  "The festival in eight pictures": "הפסטיבל בשמונה תמונות",
  "Download all 8": "הורדת כל ה-8",
  "See the charts as tables": "הגרפים כטבלאות",
  "hearts": "לבבות", "smiling faces": "פרצופים מחייכים", "penises": "בולבולים",
  "shapes the wall knew but never recognized, like Pikachu and the watermelon": "צורות שהקיר הכיר ולא זיהה אף פעם, כמו פיקאצ'ו ואבטיח",
  "We counted the hearts, faces and penises by eye too, including the ones the wall missed.": "את הלבבות, הפרצופים והבולבולים ספרנו גם בעין, כולל אלה שהקיר פספס.", "drawings in the busiest hour, Wednesday from 02:00": "ציורים בשעה העמוסה ביותר, יום רביעי מ-02:00",
  "About this site": "על האתר הזה",
  "Here you can scroll through the drawings people scanned from 2 to 7 November 2026, in order. Some replay exactly as they were painted. For the others only the scanned picture was saved, so their path is rebuilt, and the page says so.":
    "כאן אפשר לגלול בין הציורים שאנשים סרקו בין 2 ל-7 בנובמבר 2026, לפי הסדר. חלקם מוצגים בדיוק כמו שצוירו. מהאחרים נשמרה רק התמונה שנסרקה, ולכן סדר הציור שלהם שוחזר, וזה כתוב ליד הציור.",
  "We took out hate symbols. Everything else is here the way people drew it, rude ones included. A drawing being here is a record of what happened at the wall, not our message.":
    "הוצאנו סמלי שנאה. כל השאר כאן כמו שאנשים ציירו, כולל הגסים. ציור שמופיע כאן הוא תיעוד של מה שקרה ליד הקיר, לא מסר שלנו.",
  "Around the wall are 3D versions of other works from Midburn 2026. Most of their makers are credited at the end of the timeline.":
    "מסביב לקיר יש גרסאות תלת-ממד של יצירות אחרות ממידברן 2026. לרוב היוצרים יש קרדיט בסוף ציר הזמן.",
  "Is one of the drawings yours, or do you want it taken down? Write to us on Instagram with its number.":
    "אחד הציורים שלכם, או שאתם רוצים שנוריד אותו? כתבו לנו באינסטגרם עם המספר שלו.",
  "See the drawings": "לציורים",
  "Hikari-E was an artwork shown at Midburn 2026. This is our own page, not an official Midburn site.": "היקארי-E היה מיצב שהוצג במידברן 2026. זה דף שלנו, לא אתר רשמי של מידברן.",
};

let LANG = "en";
try { LANG = localStorage.lang || (/^(he|iw)\b/i.test(navigator.language) ? "he" : "en"); } catch (e) { /* private mode */ }
const t = s => LANG === "he" && HE[s] || s;

function applyLang() {
  const he = LANG === "he", root = document.documentElement;
  root.lang = LANG;
  root.classList.toggle("he", he);
  document.querySelectorAll("[data-dir]").forEach(e => e.dir = he ? "rtl" : "ltr");
  document.querySelectorAll("[data-t]").forEach(e => {
    if (!e.dataset.t) e.dataset.t = e.textContent.replace(/\s+/g, " ").trim();
    e.textContent = t(e.dataset.t);
  });
  document.querySelectorAll("[data-tl]").forEach(e => {
    const a = e.tagName === "IMG" ? "alt" : "aria-label";
    if (!e.dataset.tl) e.dataset.tl = e.getAttribute(a);
    e.setAttribute(a, t(e.dataset.tl));
    if (e.title) e.title = t(e.dataset.tl);
  });
  document.querySelectorAll(".lang").forEach(b => {         // the button names the other language, in that language
    b.textContent = he ? (b.dataset.short ? "EN" : "English") : (b.dataset.short ? "עב" : "עברית");
    b.lang = he ? "en" : "he";
    b.setAttribute("aria-label", he ? "Switch to English" : "מעבר לעברית");
  });
}

function setLang(lang) {
  LANG = lang;
  try { localStorage.lang = lang; } catch (e) { /* private mode */ }
  applyLang();
  dispatchEvent(new Event("lang"));
}
document.addEventListener("click", e => { if (e.target.closest(".lang")) setLang(LANG === "he" ? "en" : "he"); });
applyLang();
