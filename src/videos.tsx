// @ts-nocheck
// Starter video series: 5 short videos in 10 languages, files in public/videos/v<n>_<lang>.mp4
// (poster frames in public/videos/v<n>_<lang>.jpg). Made from on-screen text, so they play fine on mute.
import { useState } from "react";
import { PlayCircle } from "lucide-react";
import { track } from "./growth";

export const VIDEO_LANGS = {"en": "English", "hi": "हिंदी", "bn": "বাংলা", "te": "తెలుగు", "mr": "मराठी", "ta": "தமிழ்", "gu": "ગુજરાતી", "kn": "ಕನ್ನಡ", "ml": "മലയാളം", "pa": "ਪੰਜਾਬੀ"};
const HEAD = {"en": "Starter videos", "hi": "शुरुआती वीडियो", "bn": "শুরুর ভিডিও", "te": "ప్రారంభ వీడియోలు", "mr": "सुरुवातीचे व्हिडिओ", "ta": "தொடக்க வீடியோக்கள்", "gu": "શરૂઆતના વીડિયો", "kn": "ಆರಂಭಿಕ ವೀಡಿಯೊಗಳು", "ml": "തുടക്കക്കാർക്കുള്ള വീഡിയോകൾ", "pa": "ਸ਼ੁਰੂਆਤੀ ਵੀਡੀਓ"};
const TITLES = {"en": {"t": ["Your first trade", "What is a stop-loss?", "Reading candlesticks", "Intraday or delivery?", "How much should I buy?"], "s": ["Practise with ₹10,00,000 of virtual money. Zero risk.", "Your safety net on every trade.", "Each candle tells a short story of the price.", "Two ways to hold a trade.", "Let your stop-loss decide the size."]}, "hi": {"t": ["आपका पहला ट्रेड", "स्टॉप-लॉस क्या है?", "कैंडलस्टिक पढ़ना", "इंट्राडे या डिलीवरी?", "कितना ख़रीदूँ?"], "s": ["₹10,00,000 के वर्चुअल पैसे से अभ्यास करें। कोई जोखिम नहीं।", "हर ट्रेड में आपका सुरक्षा जाल।", "हर कैंडल भाव की एक छोटी कहानी बताती है।", "ट्रेड रखने के दो तरीके।", "साइज़ आपका स्टॉप-लॉस तय करे।"]}, "bn": {"t": ["আপনার প্রথম ট্রেড", "স্টপ-লস কী?", "ক্যান্ডেলস্টিক পড়া", "ইন্ট্রাডে না ডেলিভারি?", "কতটা কিনব?"], "s": ["₹10,00,000 ভার্চুয়াল টাকায় অনুশীলন করুন। কোনো ঝুঁকি নেই।", "প্রতিটি ট্রেডে আপনার নিরাপত্তা জাল।", "প্রতিটি ক্যান্ডেল দামের একটি ছোট গল্প বলে।", "ট্রেড রাখার দুটি উপায়।", "সাইজ ঠিক করুক আপনার স্টপ-লস।"]}, "te": {"t": ["మీ మొదటి ట్రేడ్", "స్టాప్-లాస్ అంటే ఏమిటి?", "క్యాండిల్‌స్టిక్‌లు చదవడం", "ఇంట్రాడే లేదా డెలివరీ?", "ఎంత కొనాలి?"], "s": ["₹10,00,000 వర్చువల్ డబ్బుతో సాధన చేయండి. ఎలాంటి రిస్క్ లేదు.", "ప్రతి ట్రేడ్‌లో మీ భద్రతా వల.", "ప్రతి క్యాండిల్ ధర గురించి ఒక చిన్న కథ చెబుతుంది.", "ట్రేడ్ ఉంచుకునే రెండు పద్ధతులు.", "సైజును మీ స్టాప్-లాస్ నిర్ణయించనివ్వండి."]}, "mr": {"t": ["तुमचा पहिला ट्रेड", "स्टॉप-लॉस म्हणजे काय?", "कँडलस्टिक वाचणे", "इंट्राडे की डिलिव्हरी?", "किती खरेदी करू?"], "s": ["₹10,00,000 च्या आभासी पैशांनी सराव करा. कोणताही धोका नाही.", "प्रत्येक ट्रेडमधील तुमचे सुरक्षा जाळे.", "प्रत्येक कँडल भावाची एक छोटी गोष्ट सांगते.", "ट्रेड ठेवण्याचे दोन प्रकार.", "साइज तुमचा स्टॉप-लॉस ठरवू द्या."]}, "ta": {"t": ["உங்கள் முதல் டிரேடு", "ஸ்டாப்-லாஸ் என்றால் என்ன?", "கேண்டில்ஸ்டிக் படித்தல்", "இன்ட்ராடேவா, டெலிவரியா?", "எவ்வளவு வாங்க வேண்டும்?"], "s": ["₹10,00,000 மெய்நிகர் பணத்தில் பயிற்சி செய்யுங்கள். எந்த அபாயமும் இல்லை.", "ஒவ்வொரு டிரேடிலும் உங்கள் பாதுகாப்பு வலை.", "ஒவ்வொரு கேண்டிலும் விலையின் ஒரு சிறு கதை சொல்கிறது.", "டிரேடை வைத்திருக்க இரண்டு வழிகள்.", "அளவை உங்கள் ஸ்டாப்-லாஸ் தீர்மானிக்கட்டும்."]}, "gu": {"t": ["તમારો પહેલો ટ્રેડ", "સ્ટોપ-લોસ એટલે શું?", "કૅન્ડલસ્ટિક વાંચવું", "ઇન્ટ્રાડે કે ડિલિવરી?", "કેટલું ખરીદું?"], "s": ["₹10,00,000 ના વર્ચ્યુઅલ પૈસાથી પ્રેક્ટિસ કરો. કોઈ જોખમ નથી.", "દરેક ટ્રેડમાં તમારી સુરક્ષા જાળ.", "દરેક કૅન્ડલ ભાવની એક નાની વાર્તા કહે છે.", "ટ્રેડ રાખવાની બે રીત.", "સાઇઝ તમારો સ્ટોપ-લોસ નક્કી કરે."]}, "kn": {"t": ["ನಿಮ್ಮ ಮೊದಲ ಟ್ರೇಡ್", "ಸ್ಟಾಪ್-ಲಾಸ್ ಎಂದರೇನು?", "ಕ್ಯಾಂಡಲ್‌ಸ್ಟಿಕ್ ಓದುವುದು", "ಇಂಟ್ರಾಡೇ ಅಥವಾ ಡೆಲಿವರಿ?", "ಎಷ್ಟು ಖರೀದಿಸಬೇಕು?"], "s": ["₹10,00,000 ವರ್ಚುವಲ್ ಹಣದಿಂದ ಅಭ್ಯಾಸ ಮಾಡಿ. ಯಾವುದೇ ಅಪಾಯವಿಲ್ಲ.", "ಪ್ರತಿ ಟ್ರೇಡ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಸುರಕ್ಷತಾ ಬಲೆ.", "ಪ್ರತಿ ಕ್ಯಾಂಡಲ್ ಬೆಲೆಯ ಒಂದು ಸಣ್ಣ ಕಥೆ ಹೇಳುತ್ತದೆ.", "ಟ್ರೇಡ್ ಹಿಡಿಯುವ ಎರಡು ವಿಧಗಳು.", "ಗಾತ್ರವನ್ನು ನಿಮ್ಮ ಸ್ಟಾಪ್-ಲಾಸ್ ನಿರ್ಧರಿಸಲಿ."]}, "ml": {"t": ["നിങ്ങളുടെ ആദ്യ ട്രേഡ്", "സ്റ്റോപ്പ്-ലോസ് എന്താണ്?", "കാൻഡിൽസ്റ്റിക് വായിക്കാം", "ഇൻട്രാഡേയോ ഡെലിവറിയോ?", "എത്ര വാങ്ങണം?"], "s": ["₹10,00,000 വെർച്വൽ പണം ഉപയോഗിച്ച് പരിശീലിക്കൂ. ഒരു റിസ്കുമില്ല.", "ഓരോ ട്രേഡിലും നിങ്ങളുടെ സുരക്ഷാ വല.", "ഓരോ കാൻഡിലും വിലയുടെ ഒരു ചെറുകഥ പറയുന്നു.", "ട്രേഡ് കൈവശം വയ്ക്കാൻ രണ്ട് വഴികൾ.", "വലുപ്പം നിങ്ങളുടെ സ്റ്റോപ്പ്-ലോസ് തീരുമാനിക്കട്ടെ."]}, "pa": {"t": ["ਤੁਹਾਡਾ ਪਹਿਲਾ ਟ੍ਰੇਡ", "ਸਟਾਪ-ਲਾਸ ਕੀ ਹੈ?", "ਕੈਂਡਲਸਟਿਕ ਪੜ੍ਹਨਾ", "ਇੰਟਰਾਡੇ ਜਾਂ ਡਿਲੀਵਰੀ?", "ਕਿੰਨਾ ਖਰੀਦਾਂ?"], "s": ["₹10,00,000 ਦੇ ਵਰਚੁਅਲ ਪੈਸਿਆਂ ਨਾਲ ਅਭਿਆਸ ਕਰੋ। ਕੋਈ ਜੋਖਮ ਨਹੀਂ।", "ਹਰ ਟ੍ਰੇਡ ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਰੱਖਿਆ ਜਾਲ।", "ਹਰ ਕੈਂਡਲ ਭਾਅ ਦੀ ਇੱਕ ਛੋਟੀ ਕਹਾਣੀ ਦੱਸਦੀ ਹੈ।", "ਟ੍ਰੇਡ ਰੱਖਣ ਦੇ ਦੋ ਤਰੀਕੇ।", "ਸਾਈਜ਼ ਤੁਹਾਡਾ ਸਟਾਪ-ਲਾਸ ਤੈਅ ਕਰੇ।"]}};
const LS = "pr_video_lang";

function initialLang(appLang) {
  try { const v = localStorage.getItem(LS); if (v && TITLES[v]) return v; } catch { /* storage unavailable */ }
  if (TITLES[appLang]) return appLang;
  const nav = (navigator.language || "").slice(0, 2);
  return TITLES[nav] ? nav : "en";
}

export function StarterVideos({ appLang = "en" }) {
  const [lang, setLangRaw] = useState(() => initialLang(appLang));
  const [open, setOpen] = useState(0);
  const setLang = (l) => { setLangRaw(l); try { localStorage.setItem(LS, l); } catch { /* storage unavailable */ } track("video_lang", { lang: l }); };
  const t = TITLES[lang];
  return (
    <div className="starterVideos">
      <div className="learnTabHead">
        <h3><PlayCircle size={17} /> {HEAD[lang]}</h3>
        <select className="videoLang" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Video language">
          {Object.entries(VIDEO_LANGS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
      </div>
      {open > 0 && (
        <div className="videoPlayer">
          <video key={`${open}_${lang}`} src={`/videos/v${open}_${lang}.mp4`} poster={`/videos/v${open}_${lang}.jpg`} controls autoPlay playsInline preload="metadata"
            onPlay={() => track("video_play", { v: open, lang })} onEnded={() => { track("video_done", { v: open, lang }); if (open < 5) setOpen(open + 1); }} />
        </div>
      )}
      <div className="videoList">
        {t.t.map((title, i) => (
          <button key={i} type="button" className={`videoItem ${open === i + 1 ? "videoOn" : ""}`} onClick={() => setOpen(i + 1)}>
            <img src={`/videos/v${i + 1}_${lang}.jpg`} alt="" loading="lazy" />
            <span><b>{i + 1}. {title}</b><span className="dim">{t.s[i]}</span></span>
          </button>
        ))}
      </div>
    </div>
  );
}

export const VIDEO_CSS = `
.starterVideos { margin-bottom: 22px; }
.videoLang { background: var(--surface); color: var(--text); border: 1px solid var(--border); border-radius: 8px; padding: 6px 8px; font: inherit; font-size: 13px; }
.videoPlayer { display: flex; justify-content: center; margin: 10px 0 14px; }
.videoPlayer video { width: min(360px, 100%); aspect-ratio: 9 / 16; border-radius: 14px; background: #000; }
.videoList { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; }
.videoItem { display: flex; gap: 10px; align-items: center; text-align: left; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 8px; color: var(--text); cursor: pointer; font: inherit; }
.videoItem img { width: 54px; height: 96px; object-fit: cover; border-radius: 8px; flex: none; background: #0A1430; }
.videoItem > span { display: flex; flex-direction: column; gap: 4px; font-size: 13px; line-height: 1.35; }
.videoItem .dim { font-size: 12px; }
.videoOn { border-color: var(--accent); }
`;
