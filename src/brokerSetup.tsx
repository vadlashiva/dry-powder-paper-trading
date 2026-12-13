// @ts-nocheck
import { useEffect, useRef, useState } from "react";
import { loadLang, saveLang } from "./i18n";
import { track } from "./growth";
import { SafetyBox, AngelKeyGuide, liveKeyHint } from "./comfort";

// Where "Open a free Angel One account" goes. If you join Angel One's referral programme,
// put your referral link here instead.
export const ANGEL_OPEN_ACCOUNT_URL = "https://www.angelone.in/open-demat-account";

// Optional setup videos (about 2 minutes each, e.g. unlisted YouTube links), one per language.
// A "Watch the 2-minute video" button appears on the setup screen for each language that has a link.
export const SETUP_VIDEOS = { en: "", hi: "", kn: "" };

// Optional screenshots for each setup step. Put images in public/setup/ named
// <broker>-step1.png … <broker>-step4.png (e.g. angel-step2.png); a step without an image shows text only.
function StepShot({ broker, step }) {
  const [ok, setOk] = useState(true);
  useEffect(() => setOk(true), [broker, step]);
  if (!ok) return null;
  return <img className="setupShot" src={`/setup/${broker}-step${step}.png`} alt="" loading="lazy" onError={() => setOk(false)} />;
}

const TEXT = {
  en: {
    goBack: "Back", backSignIn: "Back to sign in",
    startTitle: "How do you want to practise?", startSub: "Pick one. You can switch any time.",
    realBtn: "Real market", realSub: "Live NSE prices from your own broker account (Angel One, FYERS and others).",
    simBtn: "Simulated market", simSub: "Practice prices, no broker needed. You choose the trend.",
    trendTitle: "Set the trend", trendSub: "Choose how the simulated market should move. You can change it any time from the practice bar.",
    trendLabel: "Trend", trendUp: "Uptrend: prices rise", trendDown: "Downtrend: prices fall", trendSide: "Sideways: prices stay in a range",
    startSim: "Start simulated market",
    oneTapYes: "Yes, log in with Angel One",
    oneTapNote: "You log in on Angel One's own page with your client ID, PIN and the code it asks for, then come straight back here. No app to create, no key to copy.",
    ownKey: "Use my own SmartAPI key instead",
    loginTitle: "Log in with Angel One", loginSub: "Log in on Angel One's own page with your client ID, PIN and the code it asks for. You'll come straight back here, connected.", loginBtn: "Log in with Angel One",
    newTab: "Opens in a new tab. Come back to this tab when you are done.",
    backT: "Welcome back!", back2: "Copy the app name and redirect URL below into the broker site.", back3: "Copied your key? Paste it in the box below.", backTo: (b) => `Switch to ${b} tab`,
    practice: "Practise now with a simulated market", practiceSub: "No broker needed. Prices are simulated, not real, and you can connect your broker any time for live prices.",
    signupNote: "No SmartAPI login yet? Click Sign Up on that site and register free with your Angel One client ID.",
    openFirst: "Open the API site first. Next unlocks after that.", already: "I'm already logged in there",
    gotKey: "I've copied my API Key",
    noKeyT: "No key yet?", noKey: "Your API Key appears on the API site only after you create the app (Steps 1 and 2). Open the site, create the app, then come back. This page remembers your step.",
    restart: "Start again from Step 1", explore: "Explore the preview meanwhile",
    didYouMean: "Your paste had more than one code in it. Tap the one that is your key:", stuckT: "Still stuck?", stuckP: "Send us a screenshot of the broker's API page with the key covered, and we'll tell you exactly what to copy. Your step is saved, so you can practise now and finish later.", stuckMail: "Email us for help",
    qTitle: "Do you have an Angel One account?",
    qSub: "PaperRally uses your own free Angel One connection for live market prices. Your money and holdings are never touched.",
    yes: "Yes, I have Angel One", no: "No, not yet", other: "I use another broker (FYERS, Upstox, Kotak Neo, ICICI Direct, Shoonya)",
    noTitle: "Open a free Angel One account",
    noSub: "Opening an Angel One account is free and done online. Keep your PAN, Aadhaar and bank details ready. Once your account is active, come back here to connect.",
    openAcc: "Open a free Angel One account", haveNow: "I have my account now", backPreview: "Back to the preview",
    video: "Watch the 2-minute video",
    title: "Connect your broker", reconnectTitle: (b) => `Reconnect ${b}`,
    reconnectSub: (b) => `${b} logins end each day. Log in again to continue practising.`,
    reconnect: (b) => `Reconnect ${b}`, changeKey: "Change broker or key",
    intro: "Your own free broker API opens PaperRally. It takes about 3 minutes, once.",
    step: (n) => `Step ${n} of 3`, next: "Next", back: "Back", copy: "Copy", copied: "Copied",
    s1t: "Open your broker's API site", s1: (b) => `Open the ${b} API site in a new tab and log in with your ${b} account. Keep this page open.`, s1b: (b) => `Open ${b} API site`,
    s2t: "Create your app", s2: "Click My Profile, then + ADD APP, and enter these details:",
    app: "App Name", redirect: "Redirect URL", ip: "Primary Static IP", ipFind: "Find my IP", ipBusy: "Finding…",
    ipNote: "Finding your IP asks ipify.org. Leave the Post back and Secondary fields blank.", ipFail: "Couldn't find it. Search Google for \"what is my IP\".",
    s3t: "Copy your key", s3: "Click Add. In My Smart API & Apps, click the eye icon beside your API Key and copy it. Don't copy any Secret Key.",
    s4t: (b) => `Paste your key and connect ${b}`, label: "SmartAPI key", connect: (b) => `Connect ${b}`,
    bad: "That doesn't look right. Copy it again from your broker's site.",
    badEmpty: "Paste your key first.", badSecret: "That looks like the Secret Key. Go back to your app on the broker's site and copy the API Key instead (the short one).", badShort: "That key is too short. Click the eye icon beside API Key and copy the whole key.", badChars: "That has extra text in it. Copy only the key itself, nothing else.", cleaned: "We removed extra spaces or text from what you pasted.", show: "Show", hide: "Hide", paste: "Paste",
    note: (b) => `Your keys stay on this device. Enter your PIN or OTP only on ${b}'s own page. PaperRally can't place real orders, and all trades here use virtual money.`,
    helpT: "Having trouble?", h1: "Login page shows an error: check the Redirect URL matches exactly, including the last /.", h2: "Stuck on Connecting: your key may be wrong. Choose Use a different key.", h3: "Prices missing: wait about 15 seconds the first time.",
    choose: "Choose your broker",
    chooseSub: "You need an account with one of these brokers.",
    more: "More brokers can be added later.",
    s2a: "Click My Profile, then + ADD APP, and enter these details:",
    s2f: "Click Create App and choose a non-trading app (market data only, no static IP needed). Enter these details, accept the terms and click Create:",
    s2u: "Click New App and enter these details:",
    s3a: "Click Add. Click the eye icon beside your API Key and copy it. Don't copy any Secret Key.",
    s3f: "Your app now shows on the dashboard. Copy its App ID (it ends in -100) and its Secret ID. Your client ID (like XS12345) is not the App ID.",
    s3u: "Save the app, then copy its API Key and API Secret.",
    yesFyers: "I have FYERS",
    s1f: "Open the FYERS API dashboard in a new tab and log in with your FYERS client ID, PIN and the code from your authenticator app. Keep this page open.",
    s2fPerm: "If it asks for permissions, tick only the data ones (quotes and history). PaperRally never needs order permission.",
    gotKeyF: "I've copied my App ID and Secret ID",
    secretLabelF: "Secret ID",
    noKeyF: "Your App ID appears on the FYERS API dashboard only after you create the app (Steps 1 and 2). Open the dashboard, create the app, then come back. This page remembers your step.",
    badClientId: "That's your FYERS client ID, used for logging in. Paste the App ID from the API dashboard instead (it ends in -100).",
    badSuffix: "A FYERS App ID ends in -100 (or -200 for a trading app). Copy the whole App ID from the API dashboard.",
    badSecretShort: "Paste the Secret ID too. It's shown next to the App ID on the API dashboard.",
    badSwapped: "The App ID and Secret ID look swapped. The App ID is the one that ends in -100.",
    hf1: "FYERS login page shows an error: the Redirect URL in your FYERS app must match exactly, including the last /.",
    hf2: "Can't find the Secret ID? Open your app on the FYERS API dashboard. The Secret ID is shown beside the App ID.",
    hf3: "FYERS logins end at 6:30 AM every day. Tap Reconnect FYERS each morning.",
    badStep2: (b) => `That's the App Name or Redirect URL you copied in Step 2, not your key. Go back to the ${b} site, find your new app and copy its ${b === "FYERS" ? "App ID" : "API Key"}, then paste it here.`,
    badEmail: "That looks like an email address. Paste the key from your app on the broker's API site instead.",
    secretLabel: "Secret",
    s1k: "Open Kotak Neo (the app or neo.kotaksecurities.com) in a new tab and log in. Keep this page open.",
    s2k: "Go to More (or Invest), then Trade API, then API Dashboard. Click TOTP Registration and add Kotak to an authenticator app such as Google Authenticator. Then create an application under Your Applications. You can use this name:",
    s3k: "Copy the Access token shown for your application. Enter it here with your registered mobile number and your client code (UCC, shown under Profile).",
    s2i: "Log in with your ICICI Direct user ID, password and OTP. Click Register an App and enter these details. Leave the static IP blank:",
    s3i: "Click Submit, then View Apps. Copy your app's API Key and Secret Key exactly as shown (they may contain symbols such as ~ or #).",
    s1sh: "Open Shoonya web in a new tab and log in with your Shoonya user ID, password and authenticator code. Keep this page open.",
    s2sh: "Open your profile and find the API key / OAuth app section. Create an app with these details:",
    s3sh: "Copy the app's Client ID and Secret. Enter them here with your Shoonya user ID (the one you log in with).",
    mobileLabel: "Registered mobile number", uccLabel: "Client code (UCC)", uidLabel: "Shoonya user ID", secretLabelI: "Secret Key",
    totpLabel: "TOTP (6-digit code from your authenticator app)", mpinLabel: "MPIN (your 6-digit Kotak MPIN)",
    badMobile: "Enter the 10-digit mobile number registered with Kotak.", badUcc: "Enter your Kotak client code (UCC). It's under Profile in Kotak Neo.",
    badUid: "Enter your Shoonya user ID.", badTotp: "Enter the 6-digit code from your authenticator app.", badMpin: "Enter your MPIN.",
    kotakNote: "Your TOTP and MPIN are sent only to Kotak, through PaperRally's secure relay, to start today's read-only session. They're never saved.",
    kotakReconnectSub: "Kotak logins end each day. Enter today's TOTP and your MPIN to continue practising.",
    connecting: "Connecting…",
  },
  hi: {
    goBack: "पीछे", backSignIn: "साइन-इन पर वापस",
    startTitle: "आप कैसे अभ्यास करना चाहते हैं?", startSub: "एक चुनें। आप कभी भी बदल सकते हैं।",
    realBtn: "असली मार्केट", realSub: "आपके अपने ब्रोकर खाते (Angel One, FYERS आदि) से लाइव NSE भाव।",
    simBtn: "सिम्युलेटेड मार्केट", simSub: "अभ्यास के भाव, ब्रोकर की ज़रूरत नहीं। ट्रेंड आप चुनें।",
    trendTitle: "ट्रेंड चुनें", trendSub: "सिम्युलेटेड मार्केट कैसे चले, यह चुनें। प्रैक्टिस बार से इसे कभी भी बदल सकते हैं।",
    trendLabel: "ट्रेंड", trendUp: "अपट्रेंड: भाव बढ़ेंगे", trendDown: "डाउनट्रेंड: भाव गिरेंगे", trendSide: "साइडवेज़: भाव एक दायरे में रहेंगे",
    startSim: "सिम्युलेटेड मार्केट शुरू करें",
    oneTapYes: "हाँ, Angel One से लॉगिन करें",
    oneTapNote: "आप Angel One के अपने पेज पर अपनी क्लाइंट ID, PIN और माँगे गए कोड से लॉगिन करते हैं, फिर सीधे यहाँ लौट आते हैं। न ऐप बनाना, न key कॉपी करना।",
    ownKey: "इसकी जगह अपनी SmartAPI key इस्तेमाल करें",
    loginTitle: "Angel One से लॉगिन करें", loginSub: "Angel One के अपने पेज पर अपनी क्लाइंट ID, PIN और माँगे गए कोड से लॉगिन करें। आप जुड़कर सीधे यहाँ लौट आएँगे।", loginBtn: "Angel One से लॉगिन करें",
    newTab: "नए टैब में खुलेगा। काम पूरा होने पर इस टैब पर वापस आएँ।",
    backT: "वापसी पर स्वागत है!", back2: "नीचे दिया ऐप नाम और रीडायरेक्ट URL ब्रोकर साइट में कॉपी करें।", back3: "Key कॉपी कर ली? नीचे के बॉक्स में पेस्ट करें।", backTo: (b) => `${b} टैब पर जाएँ`,
    practice: "अभी सिम्युलेटेड मार्केट में अभ्यास करें", practiceSub: "किसी ब्रोकर की ज़रूरत नहीं। कीमतें सिम्युलेटेड हैं, असली नहीं; लाइव कीमतों के लिए कभी भी अपना ब्रोकर जोड़ सकते हैं।",
    signupNote: "SmartAPI लॉगिन नहीं है? उस साइट पर Sign Up पर क्लिक करें और अपने Angel One क्लाइंट ID से मुफ़्त रजिस्टर करें।",
    openFirst: "पहले API साइट खोलें। उसके बाद आगे बटन खुलेगा।", already: "मैं वहाँ पहले से लॉगिन हूँ",
    gotKey: "मैंने अपनी API Key कॉपी कर ली",
    noKeyT: "अभी key नहीं है?", noKey: "आपकी API Key ऐप बनाने के बाद ही API साइट पर दिखती है (चरण 1 और 2)। साइट खोलें, ऐप बनाएँ, फिर यहाँ लौटें। यह पेज आपका चरण याद रखता है।",
    restart: "चरण 1 से फिर शुरू करें", explore: "तब तक प्रीव्यू देखें",
    didYouMean: "आपके पेस्ट में एक से ज़्यादा कोड हैं। जो आपकी key है उस पर टैप करें:", stuckT: "अब भी अटके हैं?", stuckP: "ब्रोकर के API पेज का स्क्रीनशॉट भेजें (key ढककर), हम बताएँगे कि ठीक क्या कॉपी करना है। आपका चरण सेव है, अभी अभ्यास करें और बाद में पूरा करें।", stuckMail: "मदद के लिए ईमेल करें",
    qTitle: "क्या आपका Angel One खाता है?",
    qSub: "PaperRally लाइव मार्केट कीमतों के लिए आपके अपने मुफ़्त Angel One कनेक्शन का उपयोग करता है। आपके पैसे और होल्डिंग्स को कभी छुआ नहीं जाता।",
    yes: "हाँ, मेरा Angel One खाता है", no: "नहीं, अभी नहीं", other: "मैं दूसरा ब्रोकर उपयोग करता/करती हूँ (FYERS, Upstox, Kotak Neo, ICICI Direct, Shoonya)",
    noTitle: "मुफ़्त Angel One खाता खोलें",
    noSub: "Angel One खाता खोलना मुफ़्त है और ऑनलाइन होता है। अपना PAN, आधार और बैंक विवरण तैयार रखें। खाता चालू होने के बाद जोड़ने के लिए यहाँ वापस आएँ।",
    openAcc: "मुफ़्त Angel One खाता खोलें", haveNow: "अब मेरा खाता है", backPreview: "प्रीव्यू पर वापस जाएँ",
    video: "2 मिनट का वीडियो देखें",
    title: "अपना ब्रोकर जोड़ें", reconnectTitle: (b) => `${b} फिर से जोड़ें`,
    reconnectSub: (b) => `${b} लॉगिन हर दिन समाप्त होता है। अभ्यास जारी रखने के लिए फिर से लॉगिन करें।`,
    reconnect: (b) => `${b} फिर से जोड़ें`, changeKey: "ब्रोकर या key बदलें",
    intro: "आपके अपने मुफ़्त ब्रोकर API से PaperRally खुलता है। इसमें एक बार लगभग 3 मिनट लगते हैं।",
    step: (n) => `चरण ${n} / 3`, next: "आगे", back: "पीछे", copy: "कॉपी", copied: "कॉपी हो गया",
    s1t: "अपने ब्रोकर की API साइट खोलें", s1: (b) => `${b} की API साइट नए टैब में खोलें और अपने ${b} खाते से लॉगिन करें। यह पेज खुला रखें।`, s1b: (b) => `${b} API साइट खोलें`,
    s2t: "अपना ऐप बनाएँ", s2: "My Profile पर क्लिक करें, फिर + ADD APP पर, और ये विवरण भरें:",
    app: "App Name", redirect: "Redirect URL", ip: "Primary Static IP", ipFind: "मेरा IP खोजें", ipBusy: "खोज रहे हैं…",
    ipNote: "IP खोजने के लिए ipify.org से पूछा जाता है। Post back और Secondary खाली छोड़ें।", ipFail: "नहीं मिला। Google पर \"what is my IP\" खोजें।",
    s3t: "अपनी key कॉपी करें", s3: "Add पर क्लिक करें। My Smart API & Apps में API Key के पास आँख के चिह्न पर क्लिक करके उसे कॉपी करें। Secret Key कॉपी न करें।",
    s4t: (b) => `अपनी key पेस्ट करके ${b} जोड़ें`, label: "SmartAPI key", connect: (b) => `${b} जोड़ें`,
    bad: "यह सही नहीं लगता। अपने ब्रोकर की साइट से फिर से कॉपी करें।",
    badEmpty: "पहले अपनी key पेस्ट करें।", badSecret: "यह Secret Key लगती है। ब्रोकर की साइट पर अपने ऐप में जाएँ और API Key (छोटी वाली) कॉपी करें।", badShort: "यह key बहुत छोटी है। API Key के पास आँख के चिह्न पर क्लिक करें और पूरी key कॉपी करें।", badChars: "इसमें अतिरिक्त टेक्स्ट है। केवल key ही कॉपी करें।", cleaned: "आपने जो पेस्ट किया उसमें से अतिरिक्त स्पेस या टेक्स्ट हटा दिया गया।", show: "दिखाएँ", hide: "छिपाएँ", paste: "पेस्ट करें",
    note: (b) => `आपकी keys इसी डिवाइस पर रहती हैं। अपना PIN या OTP केवल ${b} के पेज पर डालें। PaperRally असली ऑर्डर नहीं दे सकता, यहाँ सभी ट्रेड वर्चुअल पैसे से होते हैं।`,
    helpT: "कोई समस्या?", h1: "लॉगिन पेज पर त्रुटि: जाँचें कि Redirect URL अंतिम / सहित बिल्कुल वही है।", h2: "Connecting पर अटका है: key गलत हो सकती है। दूसरी key उपयोग करें चुनें।", h3: "कीमतें नहीं दिख रहीं: पहली बार लगभग 15 सेकंड प्रतीक्षा करें।",
    choose: "अपना ब्रोकर चुनें",
    chooseSub: "इनमें से किसी एक ब्रोकर में आपका खाता होना चाहिए।",
    more: "बाद में और ब्रोकर जोड़े जा सकते हैं।",
    s2a: "My Profile पर क्लिक करें, फिर + ADD APP पर, और ये विवरण भरें:",
    s2f: "Create App पर क्लिक करें और non-trading ऐप चुनें (केवल मार्केट डेटा, स्टैटिक IP की ज़रूरत नहीं)। ये विवरण भरें, शर्तें स्वीकार करें और Create पर क्लिक करें:",
    s2u: "New App पर क्लिक करें और ये विवरण भरें:",
    s3a: "Add पर क्लिक करें। API Key के पास आँख के चिह्न पर क्लिक करके उसे कॉपी करें। Secret Key कॉपी न करें।",
    s3f: "अब आपका ऐप डैशबोर्ड पर दिखेगा। उसकी App ID (जो -100 पर ख़त्म होती है) और Secret ID कॉपी करें। आपकी क्लाइंट ID (जैसे XS12345) App ID नहीं है।",
    s3u: "ऐप सहेजें, फिर उसका API Key और API Secret कॉपी करें।",
    yesFyers: "मेरे पास FYERS है",
    s1f: "नए टैब में FYERS API डैशबोर्ड खोलें और अपनी FYERS क्लाइंट ID, PIN और ऑथेंटिकेटर ऐप के कोड से लॉगिन करें। यह पेज खुला रखें।",
    s2fPerm: "अगर अनुमतियाँ (permissions) पूछे, तो केवल डेटा वाली (quotes और history) चुनें। PaperRally को ऑर्डर की अनुमति कभी नहीं चाहिए।",
    gotKeyF: "मैंने App ID और Secret ID कॉपी कर लिए",
    secretLabelF: "Secret ID",
    noKeyF: "आपकी App ID, FYERS API डैशबोर्ड पर ऐप बनाने के बाद ही दिखती है (चरण 1 और 2)। डैशबोर्ड खोलें, ऐप बनाएँ, फिर वापस आएँ। यह पेज आपका चरण याद रखता है।",
    badClientId: "यह आपकी FYERS क्लाइंट ID है, जो लॉगिन के लिए है। इसकी जगह API डैशबोर्ड से App ID पेस्ट करें (जो -100 पर ख़त्म होती है)।",
    badSuffix: "FYERS App ID -100 पर ख़त्म होती है (ट्रेडिंग ऐप के लिए -200)। API डैशबोर्ड से पूरी App ID कॉपी करें।",
    badSecretShort: "Secret ID भी पेस्ट करें। यह API डैशबोर्ड पर App ID के पास दिखती है।",
    badSwapped: "App ID और Secret ID आपस में बदल गए लगते हैं। App ID वह है जो -100 पर ख़त्म होती है।",
    hf1: "FYERS लॉगिन पेज पर त्रुटि: आपके FYERS ऐप का Redirect URL बिल्कुल वैसा ही होना चाहिए, आख़िरी / समेत।",
    hf2: "Secret ID नहीं मिल रही? FYERS API डैशबोर्ड पर अपना ऐप खोलें। Secret ID, App ID के पास दिखती है।",
    hf3: "FYERS लॉगिन हर दिन सुबह 6:30 बजे ख़त्म होता है। हर सुबह FYERS दोबारा जोड़ें पर टैप करें।",
    badStep2: (b) => `यह चरण 2 में कॉपी किया गया App Name या Redirect URL है, आपकी key नहीं। ${b} की साइट पर जाएँ, अपना नया ऐप खोलें और उसकी ${b === "FYERS" ? "App ID" : "API Key"} कॉपी करके यहाँ पेस्ट करें।`,
    badEmail: "यह ईमेल पता लगता है। इसकी जगह ब्रोकर की API साइट पर अपने ऐप की key पेस्ट करें।",
    secretLabel: "Secret",
    s1k: "नए टैब में Kotak Neo (ऐप या neo.kotaksecurities.com) खोलें और लॉग इन करें। यह पेज खुला रखें।",
    s2k: "More (या Invest) में जाएँ, फिर Trade API, फिर API Dashboard। TOTP Registration पर क्लिक करें और Kotak को Google Authenticator जैसे ऑथेंटिकेटर ऐप में जोड़ें। फिर Your Applications में एक application बनाएँ। यह नाम इस्तेमाल कर सकते हैं:",
    s3k: "अपनी application का Access token कॉपी करें। इसे यहाँ अपने रजिस्टर्ड मोबाइल नंबर और क्लाइंट कोड (UCC, Profile में दिखता है) के साथ डालें।",
    s2i: "अपने ICICI Direct यूज़र ID, पासवर्ड और OTP से लॉग इन करें। Register an App पर क्लिक करें और ये विवरण भरें। Static IP खाली छोड़ें:",
    s3i: "Submit पर क्लिक करें, फिर View Apps। अपनी ऐप का API Key और Secret Key बिल्कुल वैसे ही कॉपी करें जैसे दिखते हैं (इनमें ~ या # जैसे चिह्न हो सकते हैं)।",
    s1sh: "नए टैब में Shoonya वेब खोलें और अपने Shoonya यूज़र ID, पासवर्ड और ऑथेंटिकेटर कोड से लॉग इन करें। यह पेज खुला रखें।",
    s2sh: "अपनी प्रोफ़ाइल खोलें और API key / OAuth app वाला हिस्सा ढूँढें। इन विवरणों के साथ एक ऐप बनाएँ:",
    s3sh: "ऐप का Client ID और Secret कॉपी करें। इन्हें यहाँ अपने Shoonya यूज़र ID (जिससे आप लॉग इन करते हैं) के साथ डालें।",
    mobileLabel: "रजिस्टर्ड मोबाइल नंबर", uccLabel: "क्लाइंट कोड (UCC)", uidLabel: "Shoonya यूज़र ID", secretLabelI: "Secret Key",
    totpLabel: "TOTP (ऑथेंटिकेटर ऐप का 6 अंकों का कोड)", mpinLabel: "MPIN (आपका 6 अंकों का Kotak MPIN)",
    badMobile: "Kotak में रजिस्टर्ड 10 अंकों का मोबाइल नंबर डालें।", badUcc: "अपना Kotak क्लाइंट कोड (UCC) डालें। यह Kotak Neo में Profile के नीचे है।",
    badUid: "अपना Shoonya यूज़र ID डालें।", badTotp: "ऑथेंटिकेटर ऐप का 6 अंकों का कोड डालें।", badMpin: "अपना MPIN डालें।",
    kotakNote: "आपका TOTP और MPIN केवल Kotak को, PaperRally के सुरक्षित रिले से, आज का केवल-पढ़ने वाला सेशन शुरू करने के लिए भेजा जाता है। इन्हें कभी सेव नहीं किया जाता।",
    kotakReconnectSub: "Kotak लॉगिन हर दिन खत्म होता है। अभ्यास जारी रखने के लिए आज का TOTP और अपना MPIN डालें।",
    connecting: "जुड़ रहा है…",
  },
  kn: {
    goBack: "ಹಿಂದೆ", backSignIn: "ಸೈನ್-ಇನ್‌ಗೆ ಹಿಂತಿರುಗಿ",
    startTitle: "ನೀವು ಹೇಗೆ ಅಭ್ಯಾಸ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?", startSub: "ಒಂದನ್ನು ಆರಿಸಿ. ಯಾವಾಗ ಬೇಕಾದರೂ ಬದಲಾಯಿಸಬಹುದು.",
    realBtn: "ನಿಜವಾದ ಮಾರುಕಟ್ಟೆ", realSub: "ನಿಮ್ಮ ಸ್ವಂತ ಬ್ರೋಕರ್ ಖಾತೆಯಿಂದ (Angel One, FYERS ಇತ್ಯಾದಿ) ಲೈವ್ NSE ಬೆಲೆಗಳು.",
    simBtn: "ಸಿಮ್ಯುಲೇಟೆಡ್ ಮಾರುಕಟ್ಟೆ", simSub: "ಅಭ್ಯಾಸದ ಬೆಲೆಗಳು, ಬ್ರೋಕರ್ ಬೇಡ. ಟ್ರೆಂಡ್ ನೀವೇ ಆರಿಸಿ.",
    trendTitle: "ಟ್ರೆಂಡ್ ಆರಿಸಿ", trendSub: "ಸಿಮ್ಯುಲೇಟೆಡ್ ಮಾರುಕಟ್ಟೆ ಹೇಗೆ ಚಲಿಸಬೇಕು ಎಂದು ಆರಿಸಿ. ಪ್ರಾಕ್ಟೀಸ್ ಬಾರ್‌ನಿಂದ ಯಾವಾಗ ಬೇಕಾದರೂ ಬದಲಾಯಿಸಬಹುದು.",
    trendLabel: "ಟ್ರೆಂಡ್", trendUp: "ಏರುಗತಿ: ಬೆಲೆಗಳು ಏರುತ್ತವೆ", trendDown: "ಇಳಿಗತಿ: ಬೆಲೆಗಳು ಇಳಿಯುತ್ತವೆ", trendSide: "ಸಮತಟ್ಟು: ಬೆಲೆಗಳು ಒಂದು ವ್ಯಾಪ್ತಿಯಲ್ಲಿ ಇರುತ್ತವೆ",
    startSim: "ಸಿಮ್ಯುಲೇಟೆಡ್ ಮಾರುಕಟ್ಟೆ ಆರಂಭಿಸಿ",
    oneTapYes: "ಹೌದು, Angel One ನಿಂದ ಲಾಗಿನ್ ಮಾಡಿ",
    oneTapNote: "Angel One ನ ಸ್ವಂತ ಪುಟದಲ್ಲಿ ನಿಮ್ಮ ಕ್ಲೈಂಟ್ ID, PIN ಮತ್ತು ಅದು ಕೇಳುವ ಕೋಡ್‌ನಿಂದ ಲಾಗಿನ್ ಮಾಡಿ, ನಂತರ ನೇರವಾಗಿ ಇಲ್ಲಿಗೆ ಮರಳುತ್ತೀರಿ. ಆ್ಯಪ್ ರಚಿಸುವುದಿಲ್ಲ, key ನಕಲಿಸುವುದಿಲ್ಲ.",
    ownKey: "ಬದಲಿಗೆ ನನ್ನದೇ SmartAPI key ಬಳಸಿ",
    loginTitle: "Angel One ನಿಂದ ಲಾಗಿನ್ ಮಾಡಿ", loginSub: "Angel One ನ ಸ್ವಂತ ಪುಟದಲ್ಲಿ ನಿಮ್ಮ ಕ್ಲೈಂಟ್ ID, PIN ಮತ್ತು ಅದು ಕೇಳುವ ಕೋಡ್‌ನಿಂದ ಲಾಗಿನ್ ಮಾಡಿ. ಸಂಪರ್ಕಗೊಂಡು ನೇರವಾಗಿ ಇಲ್ಲಿಗೆ ಮರಳುತ್ತೀರಿ.", loginBtn: "Angel One ನಿಂದ ಲಾಗಿನ್ ಮಾಡಿ",
    newTab: "ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತದೆ. ಕೆಲಸ ಮುಗಿದ ಮೇಲೆ ಈ ಟ್ಯಾಬ್‌ಗೆ ಹಿಂತಿರುಗಿ.",
    backT: "ಮರಳಿ ಸ್ವಾಗತ!", back2: "ಕೆಳಗಿನ ಆ್ಯಪ್ ಹೆಸರು ಮತ್ತು ರೀಡೈರೆಕ್ಟ್ URL ಅನ್ನು ಬ್ರೋಕರ್ ಸೈಟ್‌ಗೆ ಕಾಪಿ ಮಾಡಿ.", back3: "Key ಕಾಪಿ ಮಾಡಿದಿರಾ? ಕೆಳಗಿನ ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಪೇಸ್ಟ್ ಮಾಡಿ.", backTo: (b) => `${b} ಟ್ಯಾಬ್‌ಗೆ ಹೋಗಿ`,
    practice: "ಈಗಲೇ ಸಿಮ್ಯುಲೇಟೆಡ್ ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಅಭ್ಯಾಸ ಮಾಡಿ", practiceSub: "ಬ್ರೋಕರ್ ಬೇಕಿಲ್ಲ. ಬೆಲೆಗಳು ಸಿಮ್ಯುಲೇಟೆಡ್, ನಿಜವಲ್ಲ; ಲೈವ್ ಬೆಲೆಗಳಿಗಾಗಿ ಯಾವಾಗ ಬೇಕಾದರೂ ನಿಮ್ಮ ಬ್ರೋಕರ್ ಸಂಪರ್ಕಿಸಬಹುದು.",
    signupNote: "SmartAPI ಲಾಗಿನ್ ಇಲ್ಲವೇ? ಆ ಸೈಟ್‌ನಲ್ಲಿ Sign Up ಕ್ಲಿಕ್ ಮಾಡಿ, ನಿಮ್ಮ Angel One ಕ್ಲೈಂಟ್ ID ಯಿಂದ ಉಚಿತವಾಗಿ ನೋಂದಾಯಿಸಿ.",
    openFirst: "ಮೊದಲು API ಸೈಟ್ ತೆರೆಯಿರಿ. ನಂತರ ಮುಂದೆ ಬಟನ್ ತೆರೆಯುತ್ತದೆ.", already: "ನಾನು ಅಲ್ಲಿ ಈಗಾಗಲೇ ಲಾಗಿನ್ ಆಗಿದ್ದೇನೆ",
    gotKey: "ನನ್ನ API Key ನಕಲಿಸಿದ್ದೇನೆ",
    noKeyT: "ಇನ್ನೂ key ಇಲ್ಲವೇ?", noKey: "ಆ್ಯಪ್ ರಚಿಸಿದ ನಂತರವೇ API Key ಸೈಟ್‌ನಲ್ಲಿ ಕಾಣುತ್ತದೆ (ಹಂತ 1 ಮತ್ತು 2). ಸೈಟ್ ತೆರೆಯಿರಿ, ಆ್ಯಪ್ ರಚಿಸಿ, ನಂತರ ಇಲ್ಲಿಗೆ ಬನ್ನಿ. ಈ ಪುಟ ನಿಮ್ಮ ಹಂತವನ್ನು ನೆನಪಿಡುತ್ತದೆ.",
    restart: "ಹಂತ 1 ರಿಂದ ಮತ್ತೆ ಪ್ರಾರಂಭಿಸಿ", explore: "ಅಲ್ಲಿಯವರೆಗೆ ಪ್ರಿವ್ಯೂ ನೋಡಿ",
    didYouMean: "ನೀವು ಅಂಟಿಸಿದ್ದರಲ್ಲಿ ಒಂದಕ್ಕಿಂತ ಹೆಚ್ಚು ಕೋಡ್‌ಗಳಿವೆ. ನಿಮ್ಮ key ಯಾವುದೋ ಅದನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ:", stuckT: "ಇನ್ನೂ ಸಮಸ್ಯೆಯೇ?", stuckP: "ಬ್ರೋಕರ್ API ಪುಟದ ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಕಳುಹಿಸಿ (key ಮುಚ್ಚಿ), ಏನನ್ನು ನಕಲಿಸಬೇಕು ಎಂದು ತಿಳಿಸುತ್ತೇವೆ. ನಿಮ್ಮ ಹಂತ ಉಳಿಸಲಾಗಿದೆ, ಈಗ ಅಭ್ಯಾಸ ಮಾಡಿ ನಂತರ ಮುಗಿಸಿ.", stuckMail: "ಸಹಾಯಕ್ಕಾಗಿ ಇಮೇಲ್ ಮಾಡಿ",
    qTitle: "ನಿಮ್ಮ ಬಳಿ Angel One ಖಾತೆ ಇದೆಯೇ?",
    qSub: "ಲೈವ್ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳಿಗಾಗಿ PaperRally ನಿಮ್ಮದೇ ಉಚಿತ Angel One ಸಂಪರ್ಕವನ್ನು ಬಳಸುತ್ತದೆ. ನಿಮ್ಮ ಹಣ ಮತ್ತು ಹೋಲ್ಡಿಂಗ್ಸ್ ಅನ್ನು ಎಂದಿಗೂ ಮುಟ್ಟುವುದಿಲ್ಲ.",
    yes: "ಹೌದು, ನನ್ನ ಬಳಿ Angel One ಇದೆ", no: "ಇಲ್ಲ, ಇನ್ನೂ ಇಲ್ಲ", other: "ನಾನು ಬೇರೆ ಬ್ರೋಕರ್ ಬಳಸುತ್ತೇನೆ (FYERS, Upstox, Kotak Neo, ICICI Direct, Shoonya)",
    noTitle: "ಉಚಿತ Angel One ಖಾತೆ ತೆರೆಯಿರಿ",
    noSub: "Angel One ಖಾತೆ ತೆರೆಯುವುದು ಉಚಿತ ಮತ್ತು ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಆಗುತ್ತದೆ. ನಿಮ್ಮ PAN, ಆಧಾರ್ ಮತ್ತು ಬ್ಯಾಂಕ್ ವಿವರಗಳನ್ನು ಸಿದ್ಧವಾಗಿಡಿ. ಖಾತೆ ಸಕ್ರಿಯವಾದ ನಂತರ ಸಂಪರ್ಕಿಸಲು ಇಲ್ಲಿಗೆ ಹಿಂತಿರುಗಿ.",
    openAcc: "ಉಚಿತ Angel One ಖಾತೆ ತೆರೆಯಿರಿ", haveNow: "ಈಗ ನನ್ನ ಖಾತೆ ಇದೆ", backPreview: "ಪ್ರಿವ್ಯೂಗೆ ಹಿಂತಿರುಗಿ",
    video: "2 ನಿಮಿಷದ ವೀಡಿಯೊ ನೋಡಿ",
    title: "ನಿಮ್ಮ ಬ್ರೋಕರ್ ಸಂಪರ್ಕಿಸಿ", reconnectTitle: (b) => `${b} ಮತ್ತೆ ಸಂಪರ್ಕಿಸಿ`,
    reconnectSub: (b) => `${b} ಲಾಗಿನ್ ಪ್ರತಿದಿನ ಮುಗಿಯುತ್ತದೆ. ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಲು ಮತ್ತೆ ಲಾಗಿನ್ ಮಾಡಿ.`,
    reconnect: (b) => `${b} ಮತ್ತೆ ಸಂಪರ್ಕಿಸಿ`, changeKey: "ಬ್ರೋಕರ್ ಅಥವಾ key ಬದಲಿಸಿ",
    intro: "ನಿಮ್ಮದೇ ಉಚಿತ ಬ್ರೋಕರ್ API ಯಿಂದ PaperRally ತೆರೆಯುತ್ತದೆ. ಒಮ್ಮೆ ಸುಮಾರು 3 ನಿಮಿಷ ಬೇಕು.",
    step: (n) => `ಹಂತ ${n} / 3`, next: "ಮುಂದೆ", back: "ಹಿಂದೆ", copy: "ನಕಲಿಸಿ", copied: "ನಕಲಾಗಿದೆ",
    s1t: "ನಿಮ್ಮ ಬ್ರೋಕರ್ API ಸೈಟ್ ತೆರೆಯಿರಿ", s1: (b) => `${b} API ಸೈಟ್ ಅನ್ನು ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆದು ನಿಮ್ಮ ${b} ಖಾತೆಯಿಂದ ಲಾಗಿನ್ ಮಾಡಿ. ಈ ಪುಟವನ್ನು ತೆರೆದಿಡಿ.`, s1b: (b) => `${b} API ಸೈಟ್ ತೆರೆಯಿರಿ`,
    s2t: "ನಿಮ್ಮ ಆ್ಯಪ್ ರಚಿಸಿ", s2: "My Profile, ನಂತರ + ADD APP ಕ್ಲಿಕ್ ಮಾಡಿ, ಈ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ:",
    app: "App Name", redirect: "Redirect URL", ip: "Primary Static IP", ipFind: "ನನ್ನ IP ಹುಡುಕಿ", ipBusy: "ಹುಡುಕುತ್ತಿದೆ…",
    ipNote: "IP ಹುಡುಕಲು ipify.org ಅನ್ನು ಕೇಳಲಾಗುತ್ತದೆ. Post back ಮತ್ತು Secondary ಖಾಲಿ ಬಿಡಿ.", ipFail: "ಸಿಗಲಿಲ್ಲ. Google ನಲ್ಲಿ \"what is my IP\" ಹುಡುಕಿ.",
    s3t: "ನಿಮ್ಮ key ನಕಲಿಸಿ", s3: "Add ಕ್ಲಿಕ್ ಮಾಡಿ. My Smart API & Apps ನಲ್ಲಿ API Key ಪಕ್ಕದ ಕಣ್ಣಿನ ಚಿಹ್ನೆ ಕ್ಲಿಕ್ ಮಾಡಿ ನಕಲಿಸಿ. Secret Key ನಕಲಿಸಬೇಡಿ.",
    s4t: (b) => `ನಿಮ್ಮ key ಅಂಟಿಸಿ ${b} ಸಂಪರ್ಕಿಸಿ`, label: "SmartAPI key", connect: (b) => `${b} ಸಂಪರ್ಕಿಸಿ`,
    bad: "ಇದು ಸರಿಯಾಗಿ ಕಾಣುತ್ತಿಲ್ಲ. ನಿಮ್ಮ ಬ್ರೋಕರ್ ಸೈಟ್‌ನಿಂದ ಮತ್ತೆ ನಕಲಿಸಿ.",
    badEmpty: "ಮೊದಲು ನಿಮ್ಮ key ಅಂಟಿಸಿ.", badSecret: "ಇದು Secret Key ತರಹ ಕಾಣುತ್ತದೆ. ಬ್ರೋಕರ್ ಸೈಟ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಆ್ಯಪ್‌ಗೆ ಹೋಗಿ API Key (ಚಿಕ್ಕದು) ನಕಲಿಸಿ.", badShort: "ಈ key ತುಂಬಾ ಚಿಕ್ಕದಾಗಿದೆ. API Key ಪಕ್ಕದ ಕಣ್ಣಿನ ಚಿಹ್ನೆ ಕ್ಲಿಕ್ ಮಾಡಿ ಪೂರ್ತಿ key ನಕಲಿಸಿ.", badChars: "ಇದರಲ್ಲಿ ಹೆಚ್ಚುವರಿ ಪಠ್ಯ ಇದೆ. key ಮಾತ್ರ ನಕಲಿಸಿ.", cleaned: "ನೀವು ಅಂಟಿಸಿದ್ದರಿಂದ ಹೆಚ್ಚುವರಿ ಸ್ಪೇಸ್ ಅಥವಾ ಪಠ್ಯ ತೆಗೆದುಹಾಕಲಾಗಿದೆ.", show: "ತೋರಿಸಿ", hide: "ಮರೆಮಾಡಿ", paste: "ಅಂಟಿಸಿ",
    note: (b) => `ನಿಮ್ಮ keys ಈ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತವೆ. ನಿಮ್ಮ PIN ಅಥವಾ OTP ಅನ್ನು ${b} ಪುಟದಲ್ಲಿ ಮಾತ್ರ ನಮೂದಿಸಿ. PaperRally ನಿಜವಾದ ಆರ್ಡರ್ ಮಾಡಲಾಗದು, ಇಲ್ಲಿನ ಎಲ್ಲ ವಹಿವಾಟುಗಳು ವರ್ಚುವಲ್ ಹಣದಿಂದ.`,
    helpT: "ಸಮಸ್ಯೆ ಇದೆಯೇ?", h1: "ಲಾಗಿನ್ ಪುಟದಲ್ಲಿ ದೋಷ: Redirect URL ಕೊನೆಯ / ಸಹಿತ ಸರಿಯಾಗಿದೆಯೇ ಪರಿಶೀಲಿಸಿ.", h2: "Connecting ನಲ್ಲಿ ನಿಂತಿದೆ: key ತಪ್ಪಿರಬಹುದು. ಬೇರೆ key ಬಳಸಿ ಆಯ್ಕೆಮಾಡಿ.", h3: "ಬೆಲೆಗಳು ಕಾಣುತ್ತಿಲ್ಲ: ಮೊದಲ ಬಾರಿ ಸುಮಾರು 15 ಸೆಕೆಂಡು ಕಾಯಿರಿ.",
    choose: "ನಿಮ್ಮ ಬ್ರೋಕರ್ ಆಯ್ಕೆಮಾಡಿ",
    chooseSub: "ಇವುಗಳಲ್ಲಿ ಒಂದರಲ್ಲಿ ನಿಮ್ಮ ಖಾತೆ ಇರಬೇಕು.",
    more: "ನಂತರ ಇನ್ನಷ್ಟು ಬ್ರೋಕರ್‌ಗಳನ್ನು ಸೇರಿಸಬಹುದು.",
    s2a: "My Profile, ನಂತರ + ADD APP ಕ್ಲಿಕ್ ಮಾಡಿ, ಈ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ:",
    s2f: "Create App ಕ್ಲಿಕ್ ಮಾಡಿ ಮತ್ತು non-trading ಆ್ಯಪ್ ಆಯ್ಕೆ ಮಾಡಿ (ಮಾರುಕಟ್ಟೆ ಡೇಟಾ ಮಾತ್ರ, ಸ್ಟ್ಯಾಟಿಕ್ IP ಬೇಕಿಲ್ಲ). ಈ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ, ಷರತ್ತುಗಳನ್ನು ಒಪ್ಪಿ Create ಕ್ಲಿಕ್ ಮಾಡಿ:",
    s2u: "New App ಕ್ಲಿಕ್ ಮಾಡಿ ಈ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ:",
    s3a: "Add ಕ್ಲಿಕ್ ಮಾಡಿ. API Key ಪಕ್ಕದ ಕಣ್ಣಿನ ಚಿಹ್ನೆ ಕ್ಲಿಕ್ ಮಾಡಿ ನಕಲಿಸಿ. Secret Key ನಕಲಿಸಬೇಡಿ.",
    s3f: "ಈಗ ನಿಮ್ಮ ಆ್ಯಪ್ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಕಾಣುತ್ತದೆ. ಅದರ App ID (-100 ರಲ್ಲಿ ಕೊನೆಗೊಳ್ಳುತ್ತದೆ) ಮತ್ತು Secret ID ನಕಲಿಸಿ. ನಿಮ್ಮ ಕ್ಲೈಂಟ್ ID (ಉದಾ. XS12345) App ID ಅಲ್ಲ.",
    s3u: "ಆ್ಯಪ್ ಉಳಿಸಿ, ನಂತರ ಅದರ API Key ಮತ್ತು API Secret ನಕಲಿಸಿ.",
    yesFyers: "ನನ್ನ ಬಳಿ FYERS ಇದೆ",
    s1f: "ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ FYERS API ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ ಮತ್ತು ನಿಮ್ಮ FYERS ಕ್ಲೈಂಟ್ ID, PIN ಮತ್ತು ಆಥೆಂಟಿಕೇಟರ್ ಆ್ಯಪ್‌ನ ಕೋಡ್‌ನಿಂದ ಲಾಗಿನ್ ಮಾಡಿ. ಈ ಪುಟವನ್ನು ತೆರೆದಿಡಿ.",
    s2fPerm: "ಅನುಮತಿಗಳನ್ನು (permissions) ಕೇಳಿದರೆ, ಡೇಟಾ ಸಂಬಂಧಿತವನ್ನು (quotes ಮತ್ತು history) ಮಾತ್ರ ಆಯ್ಕೆ ಮಾಡಿ. PaperRally ಗೆ ಆರ್ಡರ್ ಅನುಮತಿ ಎಂದಿಗೂ ಬೇಕಿಲ್ಲ.",
    gotKeyF: "ನಾನು App ID ಮತ್ತು Secret ID ನಕಲಿಸಿದ್ದೇನೆ",
    secretLabelF: "Secret ID",
    noKeyF: "ನಿಮ್ಮ App ID, FYERS API ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ಆ್ಯಪ್ ರಚಿಸಿದ ನಂತರವೇ ಕಾಣುತ್ತದೆ (ಹಂತ 1 ಮತ್ತು 2). ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ, ಆ್ಯಪ್ ರಚಿಸಿ, ನಂತರ ಹಿಂತಿರುಗಿ. ಈ ಪುಟ ನಿಮ್ಮ ಹಂತವನ್ನು ನೆನಪಿಡುತ್ತದೆ.",
    badClientId: "ಇದು ಲಾಗಿನ್‌ಗೆ ಬಳಸುವ ನಿಮ್ಮ FYERS ಕ್ಲೈಂಟ್ ID. ಬದಲಿಗೆ API ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಿಂದ App ID ಅಂಟಿಸಿ (ಅದು -100 ರಲ್ಲಿ ಕೊನೆಗೊಳ್ಳುತ್ತದೆ).",
    badSuffix: "FYERS App ID -100 ರಲ್ಲಿ ಕೊನೆಗೊಳ್ಳುತ್ತದೆ (ಟ್ರೇಡಿಂಗ್ ಆ್ಯಪ್‌ಗೆ -200). API ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಿಂದ ಪೂರ್ಣ App ID ನಕಲಿಸಿ.",
    badSecretShort: "Secret ID ಕೂಡ ಅಂಟಿಸಿ. ಅದು API ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ App ID ಪಕ್ಕದಲ್ಲಿ ಕಾಣುತ್ತದೆ.",
    badSwapped: "App ID ಮತ್ತು Secret ID ಅದಲುಬದಲಾಗಿರುವಂತೆ ಕಾಣುತ್ತದೆ. -100 ರಲ್ಲಿ ಕೊನೆಗೊಳ್ಳುವುದೇ App ID.",
    hf1: "FYERS ಲಾಗಿನ್ ಪುಟದಲ್ಲಿ ದೋಷ: ನಿಮ್ಮ FYERS ಆ್ಯಪ್‌ನ Redirect URL ಕೊನೆಯ / ಸಹಿತ ನಿಖರವಾಗಿ ಹೊಂದಿಕೆಯಾಗಬೇಕು.",
    hf2: "Secret ID ಸಿಗುತ್ತಿಲ್ಲವೇ? FYERS API ಡ್ಯಾಶ್‌ಬೋರ್ಡ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಆ್ಯಪ್ ತೆರೆಯಿರಿ. Secret ID, App ID ಪಕ್ಕದಲ್ಲಿ ಕಾಣುತ್ತದೆ.",
    hf3: "FYERS ಲಾಗಿನ್ ಪ್ರತಿದಿನ ಬೆಳಿಗ್ಗೆ 6:30 ಕ್ಕೆ ಮುಗಿಯುತ್ತದೆ. ಪ್ರತಿ ಬೆಳಿಗ್ಗೆ FYERS ಮರುಸಂಪರ್ಕಿಸಿ ಟ್ಯಾಪ್ ಮಾಡಿ.",
    badStep2: (b) => `ಇದು ಹಂತ 2 ರಲ್ಲಿ ನಕಲಿಸಿದ App Name ಅಥವಾ Redirect URL, ನಿಮ್ಮ key ಅಲ್ಲ. ${b} ಸೈಟ್‌ಗೆ ಹೋಗಿ, ನಿಮ್ಮ ಹೊಸ ಆ್ಯಪ್ ತೆರೆಯಿರಿ ಮತ್ತು ಅದರ ${b === "FYERS" ? "App ID" : "API Key"} ನಕಲಿಸಿ ಇಲ್ಲಿ ಅಂಟಿಸಿ.`,
    badEmail: "ಇದು ಇಮೇಲ್ ವಿಳಾಸದಂತೆ ಕಾಣುತ್ತದೆ. ಬದಲಿಗೆ ಬ್ರೋಕರ್‌ನ API ಸೈಟ್‌ನಲ್ಲಿರುವ ನಿಮ್ಮ ಆ್ಯಪ್‌ನ key ಅಂಟಿಸಿ.",
    secretLabel: "Secret",
    s1k: "ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ Kotak Neo (ಆ್ಯಪ್ ಅಥವಾ neo.kotaksecurities.com) ತೆರೆದು ಲಾಗಿನ್ ಮಾಡಿ. ಈ ಪುಟವನ್ನು ತೆರೆದಿಡಿ.",
    s2k: "More (ಅಥವಾ Invest) ಗೆ ಹೋಗಿ, ನಂತರ Trade API, ನಂತರ API Dashboard. TOTP Registration ಕ್ಲಿಕ್ ಮಾಡಿ ಮತ್ತು Kotak ಅನ್ನು Google Authenticator ನಂತಹ ಆಥೆಂಟಿಕೇಟರ್ ಆ್ಯಪ್‌ಗೆ ಸೇರಿಸಿ. ನಂತರ Your Applications ನಲ್ಲಿ ಒಂದು application ರಚಿಸಿ. ಈ ಹೆಸರನ್ನು ಬಳಸಬಹುದು:",
    s3k: "ನಿಮ್ಮ application ನ Access token ನಕಲಿಸಿ. ಅದನ್ನು ನಿಮ್ಮ ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ಕ್ಲೈಂಟ್ ಕೋಡ್ (UCC, Profile ನಲ್ಲಿ ಕಾಣುತ್ತದೆ) ಜೊತೆಗೆ ಇಲ್ಲಿ ನಮೂದಿಸಿ.",
    s2i: "ನಿಮ್ಮ ICICI Direct ಯೂಸರ್ ID, ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು OTP ಯಿಂದ ಲಾಗಿನ್ ಮಾಡಿ. Register an App ಕ್ಲಿಕ್ ಮಾಡಿ ಈ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ. Static IP ಖಾಲಿ ಬಿಡಿ:",
    s3i: "Submit ಕ್ಲಿಕ್ ಮಾಡಿ, ನಂತರ View Apps. ನಿಮ್ಮ ಆ್ಯಪ್‌ನ API Key ಮತ್ತು Secret Key ಅನ್ನು ಕಾಣುವಂತೆಯೇ ನಕಲಿಸಿ (ಅವುಗಳಲ್ಲಿ ~ ಅಥವಾ # ನಂತಹ ಚಿಹ್ನೆಗಳು ಇರಬಹುದು).",
    s1sh: "ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ Shoonya ವೆಬ್ ತೆರೆದು ನಿಮ್ಮ Shoonya ಯೂಸರ್ ID, ಪಾಸ್‌ವರ್ಡ್ ಮತ್ತು ಆಥೆಂಟಿಕೇಟರ್ ಕೋಡ್‌ನಿಂದ ಲಾಗಿನ್ ಮಾಡಿ. ಈ ಪುಟವನ್ನು ತೆರೆದಿಡಿ.",
    s2sh: "ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ತೆರೆದು API key / OAuth app ವಿಭಾಗವನ್ನು ಹುಡುಕಿ. ಈ ವಿವರಗಳೊಂದಿಗೆ ಒಂದು ಆ್ಯಪ್ ರಚಿಸಿ:",
    s3sh: "ಆ್ಯಪ್‌ನ Client ID ಮತ್ತು Secret ನಕಲಿಸಿ. ಅವುಗಳನ್ನು ನಿಮ್ಮ Shoonya ಯೂಸರ್ ID (ಲಾಗಿನ್‌ಗೆ ಬಳಸುವುದು) ಜೊತೆಗೆ ಇಲ್ಲಿ ನಮೂದಿಸಿ.",
    mobileLabel: "ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ", uccLabel: "ಕ್ಲೈಂಟ್ ಕೋಡ್ (UCC)", uidLabel: "Shoonya ಯೂಸರ್ ID", secretLabelI: "Secret Key",
    totpLabel: "TOTP (ಆಥೆಂಟಿಕೇಟರ್ ಆ್ಯಪ್‌ನ 6 ಅಂಕಿಯ ಕೋಡ್)", mpinLabel: "MPIN (ನಿಮ್ಮ 6 ಅಂಕಿಯ Kotak MPIN)",
    badMobile: "Kotak ನಲ್ಲಿ ನೋಂದಾಯಿಸಿದ 10 ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.", badUcc: "ನಿಮ್ಮ Kotak ಕ್ಲೈಂಟ್ ಕೋಡ್ (UCC) ನಮೂದಿಸಿ. ಅದು Kotak Neo ನಲ್ಲಿ Profile ಅಡಿಯಲ್ಲಿದೆ.",
    badUid: "ನಿಮ್ಮ Shoonya ಯೂಸರ್ ID ನಮೂದಿಸಿ.", badTotp: "ಆಥೆಂಟಿಕೇಟರ್ ಆ್ಯಪ್‌ನ 6 ಅಂಕಿಯ ಕೋಡ್ ನಮೂದಿಸಿ.", badMpin: "ನಿಮ್ಮ MPIN ನಮೂದಿಸಿ.",
    kotakNote: "ನಿಮ್ಮ TOTP ಮತ್ತು MPIN ಅನ್ನು ಇಂದಿನ ಓದಲು-ಮಾತ್ರ ಸೆಷನ್ ಪ್ರಾರಂಭಿಸಲು, PaperRally ಯ ಸುರಕ್ಷಿತ ರಿಲೇ ಮೂಲಕ Kotak ಗೆ ಮಾತ್ರ ಕಳುಹಿಸಲಾಗುತ್ತದೆ. ಅವುಗಳನ್ನು ಎಂದಿಗೂ ಉಳಿಸಲಾಗುವುದಿಲ್ಲ.",
    kotakReconnectSub: "Kotak ಲಾಗಿನ್ ಪ್ರತಿದಿನ ಮುಗಿಯುತ್ತದೆ. ಅಭ್ಯಾಸ ಮುಂದುವರಿಸಲು ಇಂದಿನ TOTP ಮತ್ತು ನಿಮ್ಮ MPIN ನಮೂದಿಸಿ.",
    connecting: "ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ…",
  },
};
const LANGS = [["en", "English"], ["hi", "हिंदी"], ["kn", "ಕನ್ನಡ"]];

function CopyRow({ label, value, t }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* the value is on screen to copy by hand */ }
  };
  return (
    <div className="setupRow">
      <div><span className="dim">{label}</span><b className="mono">{value}</b></div>
      <button type="button" className="btn btnGhost" onClick={copy}>{done ? t.copied : t.copy}</button>
    </div>
  );
}

function useSetupLang() {
  const [lang, setLangState] = useState(() => {
    let saved = null;
    try { saved = localStorage.getItem("pr_lang"); } catch { /* storage unavailable */ }
    if (!saved) { const nav = (navigator.language || "").slice(0, 2); if (nav === "hi" || nav === "kn") return nav; }
    const l = loadLang(); return TEXT[l] ? l : "en";
  });
  const setLang = (l) => { setLangState(l); saveLang(l); track("setup_lang", { lang: l }); };
  const langs = (
    <><div className="dim setupLangLabel">Language / भाषा / ಭಾಷೆ</div><div className="setupLangs" role="group" aria-label="Language">
      {LANGS.map(([id, name]) => <button key={id} type="button" aria-pressed={lang === id} className={lang === id ? "setupLangOn" : ""} onClick={() => setLang(id)}>{name}</button>)}
    </div></>
  );
  return { lang, t: TEXT[lang], langs };
}

// A "Back" button at the top of every setup screen.
function BackTop({ t, onBack, label = "" }) {
  if (!onBack) return null;
  return <button type="button" className="setupBack" onClick={() => { track("setup_back", { label: label || "back" }); onBack(); }}>← {label || t.goBack}</button>;
}

// First screen after signing in: real market (connect a broker) or simulated market.
export function MarketChoice({ brand, onReal, onSim, onBack }) {
  const { t, langs } = useSetupLang();
  return (
    <div className="authCard angelCard">
      <BackTop t={t} onBack={onBack} label={t.backSignIn} />
      {brand}{langs}
      <h1>{t.startTitle}</h1>
      <div className="authSub">{t.startSub}</div>
      <div className="marketChoices">
        <button type="button" className="marketChoice marketChoiceReal" onClick={() => { track("start_choice", { choice: "real" }); onReal(); }}>
          <span className="marketChoiceIcon" aria-hidden="true">📈</span>
          <span><b>{t.realBtn}</b><span className="dim">{t.realSub}</span></span>
        </button>
        <button type="button" className="marketChoice marketChoiceSim" onClick={() => { track("start_choice", { choice: "sim" }); onSim(); }}>
          <span className="marketChoiceIcon" aria-hidden="true">🎯</span>
          <span><b>{t.simBtn}</b><span className="dim">{t.simSub}</span></span>
        </button>
      </div>
    </div>
  );
}

export const trendLabel = (t, mode) => ({ up: t.trendUp, down: t.trendDown, sideways: t.trendSide }[mode] || "");
export const TREND_TEXT = (lang) => TEXT[lang] || TEXT.en;

// Simulated market: choose the trend, then start.
export function SimTrendPicker({ brand, onStart, onBack, initial = "up" }) {
  const { t, langs } = useSetupLang();
  const [mode, setMode] = useState(initial || "up");
  return (
    <div className="authCard angelCard">
      <BackTop t={t} onBack={onBack} />
      {brand}{langs}
      <h1>{t.trendTitle}</h1>
      <div className="authSub">{t.trendSub}</div>
      <label htmlFor="simTrend">{t.trendLabel}</label>
      <select id="simTrend" className="trendSelect" value={mode} onChange={(e) => setMode(e.target.value)}>
        <option value="up">{t.trendUp}</option>
        <option value="down">{t.trendDown}</option>
        <option value="sideways">{t.trendSide}</option>
      </select>
      <button type="button" className="btn btnBull authSubmit" onClick={() => { track("sim_trend_chosen", { mode, from: "start" }); onStart(mode); }}>{t.startSim}</button>
    </div>
  );
}

// First question for a new user: do they already have an Angel One account?
export function AccountQuestion({ brand, onYes, onOther, onBack, onPractice, onFyers = undefined, oneTap = false, onOwnKey = undefined }) {
  const { lang, t, langs } = useSetupLang();
  const [noAccount, setNoAccount] = useState(false);
  if (noAccount) {
    return (
      <div className="authCard angelCard">
        <BackTop t={t} onBack={() => setNoAccount(false)} />
        {brand}{langs}
        <h1>{t.noTitle}</h1>
        <div className="authSub">{t.noSub}</div>
        <div className="setupChoices">
          <a className="btn btnBull setupOpen" href={ANGEL_OPEN_ACCOUNT_URL} target="_blank" rel="noopener noreferrer" onClick={() => track("setup_open_account_click")}>{t.openAcc}</a>
          <button type="button" className="btn btnGhost" onClick={() => { track("setup_account_ready"); onYes(); }}>{t.haveNow}</button>
        </div>
        {onPractice && <PracticeBox t={t} onPractice={() => onPractice("no_account")} />}
        <button type="button" className="setupLink" onClick={() => { track("setup_other_broker", { from: "no_account" }); onOther(); }}>{t.other}</button>
      </div>
    );
  }
  return (
    <div className="authCard angelCard">
      <BackTop t={t} onBack={onBack} />
      {brand}{langs}
      <h1>{t.qTitle}</h1>
      <div className="authSub">{t.qSub}</div>
      <div className="setupChoices">
        <button type="button" className="btn btnBull" onClick={() => { track("setup_has_account", { answer: "yes", oneTap }); onYes(); }}>{oneTap ? t.oneTapYes : t.yes}</button>
        <button type="button" className="btn btnGhost" onClick={() => { track("setup_has_account", { answer: "no" }); setNoAccount(true); }}>{t.no}</button>
      </div>
      {oneTap && <div className="dim angelNote">{t.oneTapNote}</div>}
      {onFyers && <button type="button" className="btn btnGhost setupFyers" onClick={() => { track("setup_has_account", { answer: "fyers" }); onFyers(); }}>{t.yesFyers}</button>}
      <SafetyBox lang={lang} />
      {onPractice && <PracticeBox t={t} onPractice={() => onPractice("question")} />}
      <button type="button" className="setupLink" onClick={() => { track("setup_other_broker", { from: "question" }); onOther(); }}>{t.other}</button>
      {oneTap && onOwnKey && <><br /><button type="button" className="setupLink" onClick={() => { track("setup_own_key", { from: "question" }); onOwnKey(); }}>{t.ownKey}</button></>}
    </div>
  );
}

function PracticeBox({ t, onPractice }) {
  return (
    <div className="practiceBox">
      <button type="button" className="btn btnGhost practiceBtn" onClick={onPractice}>{t.practice}</button>
      <div className="dim angelNote">{t.practiceSub}</div>
    </div>
  );
}

// Clean what people paste: hidden characters, spaces, quotes and labels like "API Key:".
export function cleanKey(raw: string): string {
  let v = (raw || "").replace(/[\u200B-\u200D\u2060\uFEFF\u00A0]/g, " ").trim();
  v = v.replace(/^(smart\s*api\s*)?(api\s*)?(key|app\s*id|secret(\s*(id|key))?|api\s*secret)\s*[:=-]\s*/i, "");
  v = v.replace(/^["'`]+|["'`]+$/g, "");
  // A paste with words around the key ("API Key abcd1234 (copy)", or a whole row from the broker's page):
  // keep the single word that looks like a key. If there's no single clear key, keep everything as before.
  const looksLikeKey = (w) => /^[A-Za-z0-9_-]{6,}$/.test(w) && /\d/.test(w) && !/^https?:|paperrally/i.test(w);
  const words = v.split(/\s+/).map((w) => w.replace(/^[("'`[]+|[)"'`\].,;:]+$/g, "")).filter(Boolean);
  if (words.length > 1) {
    const keys = words.filter(looksLikeKey);
    if (keys.length === 1) return keys[0];
  }
  // One "word" glued to labels or symbols, like "key:abcd1234|copy" or "\u2022abcd1234\u2022": keep the one part that looks like a key.
  if (/[^A-Za-z0-9_\s-]/.test(v) && !/^https?:|paperrally|@/i.test(v)) {
    const parts = v.split(/[^A-Za-z0-9_-]+/).filter(looksLikeKey);
    if (parts.length === 1) return parts[0];
  }
  // A full stop or bracket picked up from the end of a sentence is never part of a key.
  return v.replace(/\s+/g, "").replace(/^[([]+|[)\].,;:]+$/g, "");
}
// FYERS shows the App ID and Secret ID side by side, and people often copy both at once.
// If one paste holds an App ID (ending -100 or -200) and exactly one other key-like part, split them.
export function splitFyersPair(raw: string): { appId: string; secret: string } | null {
  const parts = (raw || "").replace(/[​-‍⁠﻿ ]/g, " ")
    .replace(/(app\s*id|secret(\s*id)?)\s*[:=]?/gi, " ")
    .split(/[^A-Za-z0-9_-]+/).filter((w) => w.length >= 6);
  const ids = parts.filter((w) => /-(100|200)$/.test(w));
  const rest = parts.filter((w) => !/-(100|200)$/.test(w) && /^[A-Za-z0-9]{6,}$/.test(w));
  if (ids.length === 1 && rest.length === 1) return { appId: ids[0], secret: rest[0] };
  // Glued together with nothing between them: "XB12ABCD9Z-100K7QP2MZX1A".
  const m = parts.length === 1 && parts[0].match(/^([A-Za-z0-9]{6,}-(?:100|200))([A-Za-z0-9]{6,})$/);
  return m ? { appId: m[1], secret: m[2] } : null;
}
// When a paste holds several key-like codes (say the API Key and the Secret Key, or a whole table row),
// cleanKey can't tell which is the key. Offer each one as a button instead of an error.
export function keyCandidates(brokerId: string, raw: string): string[] {
  const words = (raw || "").replace(/[\u200B-\u200D\u2060\uFEFF\u00A0]/g, " ").split(/[^A-Za-z0-9_-]+/)
    .filter((w) => w.length >= 6 && w.length <= 40 && /\d/.test(w) && /[A-Za-z]/.test(w));
  const seen = new Set<string>();
  const out = words.filter((w) => !seen.has(w) && seen.add(w) && !(brokerId === "angel" && UUID_RE.test(w)));
  // Angel One API keys are short (about 8 characters): show those first.
  if (brokerId === "angel") out.sort((a, b) => Math.abs(a.length - 8) - Math.abs(b.length - 8));
  return out.slice(0, 4);
}
const RAW_KEY_BROKERS = new Set(["kotak", "icici", "shoonya"]);
// Raw keys are only stripped of hidden characters and outer spaces.
export const trimKey = (raw: string): string => (raw || "").replace(/[\u200B-\u200D\u2060\uFEFF\u00A0]/g, " ").trim();
const UUID_RE =/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Why a key can't be right, or "" if it looks fine. Angel One's Secret Key is a long UUID; its API Key is short.
export function keyProblem(brokerId: string, key: string): string {
  if (!key) return "empty";
  // Most rejected pastes were PaperRally's own App Name or Redirect URL, still on the clipboard from Step 2.
  if (/paperrally|^https?:|^www\./i.test(key)) return "step2";
  if (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(key)) return "email";
  // Kotak, ICICI and Shoonya keys can contain symbols and vary in shape, so only the basic checks apply.
  if (RAW_KEY_BROKERS.has(brokerId)) return key.length < 4 ? "short" : "";
  if (brokerId === "angel" && UUID_RE.test(key)) return "secret";
  if (brokerId === "fyers" && /^[A-Za-z]{2}\d{4,6}$/.test(key)) return "clientid";
  if (!/^[A-Za-z0-9_-]+$/.test(key)) return "chars";
  if (key.length < 6) return "short";
  if (brokerId === "fyers" && !/-(100|200)$/.test(key)) return "suffix";
  return "";
}

// Opens the broker's API site in its own named window so PaperRally stays open in this tab.
// On a desktop it opens as a window beside this one, so both are visible for copy-paste;
// clicking again brings the same window forward instead of piling up tabs.
let brokerWin = null;
function openBrokerSite(e, url) {
  const wide = typeof window !== "undefined" && window.matchMedia?.("(pointer: fine) and (min-width: 1100px)").matches;
  if (brokerWin && !brokerWin.closed) {
    e.preventDefault();
    try { brokerWin.focus(); } catch { /* ignore */ }
    return;
  }
  if (!wide) return; // phones/tablets: the link's own target="_blank" opens a new tab
  const w = Math.round(Math.min(1100, window.screen.availWidth * 0.55));
  const h = Math.round(window.screen.availHeight * 0.9);
  const left = Math.round((window.screen.availLeft || 0) + window.screen.availWidth - w);
  const win = window.open(url, "pr_broker_site", `popup,width=${w},height=${h},left=${left},top=0`);
  if (!win) return; // popup blocked: fall back to the normal new tab
  e.preventDefault();
  try { win.opener = null; } catch { /* ignore */ }
  brokerWin = win;
}

export function BrokerSetup({ brokers, broker, hasKey, error, onChoose, onConnect, onReconnect, onForget, onPreview, brand, onPractice = undefined, supportHref = "", firstLogin = false, onOwnKey = undefined, onBack = undefined }) {
  const { lang, t, langs } = useSetupLang();
  const stepKey = `pr_setup_step_${broker?.id || ""}`;
  const [step, setStepRaw] = useState(() => { try { return Math.min(3, Math.max(1, +localStorage.getItem(stepKey) || 1)); } catch { return 1; } });
  const setStep = (n) => { setStepRaw(n); try { localStorage.setItem(stepKey, String(n)); } catch { /* storage unavailable */ } };
  useEffect(() => { try { setStepRaw(Math.min(3, Math.max(1, +localStorage.getItem(stepKey) || 1))); } catch { setStepRaw(1); } }, [broker?.id]);
  const siteKey = `pr_setup_site_${broker?.id || ""}`;
  const [siteOpened, setSiteOpenedRaw] = useState(() => { try { return !!localStorage.getItem(siteKey); } catch { return false; } });
  const markSite = () => { setSiteOpenedRaw(true); try { localStorage.setItem(siteKey, "1"); } catch { /* storage unavailable */ } };
  // When the person comes back from the broker's site, greet them and point at what to do next.
  const awayRef = useRef(false);
  const [welcomeBack, setWelcomeBack] = useState(false);
  const goneToSite = () => { awayRef.current = true; setWelcomeBack(false); };
  useEffect(() => {
    const back = () => {
      if (document.visibilityState !== "visible" || !awayRef.current) return;
      awayRef.current = false;
      setWelcomeBack(true);
      track("setup_returned_from_site", { broker: broker?.id });
      setTimeout(() => document.getElementById("brokerKey")?.focus({ preventScroll: false }), 150);
    };
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => { document.removeEventListener("visibilitychange", back); window.removeEventListener("focus", back); };
  }, [broker?.id]);
  // Record each setup step the person reaches. Reaching step 3 means they've created the app on the broker's site.
  useEffect(() => {
    if (!broker || hasKey) return;
    track("setup_step", { step, broker: broker.id });
    if (step === 3) track("setup_app_created", { broker: broker.id });
  }, [step, broker?.id, hasKey]);
  const [key, setKey] = useState("");
  const [secret, setSecret] = useState("");
  const [extra, setExtra] = useState({ mobile: "", ucc: "", uid: "" });
  const [otp, setOtp] = useState({ totp: "", mpin: "" });
  const [busy, setBusy] = useState(false);
  const raw = !!broker?.rawKeys;
  const clean = (v) => (raw ? trimKey(v) : cleanKey(v));
  const [bad, setBad] = useState("");
  const [lastRaw, setLastRaw] = useState(""); // what was last pasted, before cleaning
  const [fails, setFails] = useState(0); // rejected attempts on the key step
  const [cleaned, setCleaned] = useState(false);
  const [showKey, setShowKey] = useState(true);
  const [ip, setIp] = useState("");
  const [ipState, setIpState] = useState("idle");
  const redirect = `${window.location.origin}/`;
  const appName = window.location.hostname.replace(/^www\./, "");
  const findIp = async () => {
    setIpState("busy");
    try {
      const r = await fetch("https://api.ipify.org?format=json");
      setIp((await r.json()).ip);
      setIpState("idle");
      track("setup_ip_found", { broker: broker.id });
    } catch { setIpState("failed"); track("setup_ip_failed", { broker: broker.id }); }
  };
  // Angel One asks for a static IP in Step 2: fetch it as soon as the step opens, so there's nothing to click.
  useEffect(() => {
    if (broker?.id === "angel" && step === 2 && !hasKey && !ip && ipState === "idle") findIp();
  }, [step, broker?.id, hasKey]);
  // One-tap paste on phones, where long-press paste is fiddly. Hidden where the browser can't read the clipboard.
  const canPaste = typeof navigator !== "undefined" && !!navigator.clipboard?.readText;
  const pasteKey = async () => {
    try {
      const raw = await navigator.clipboard.readText();
      if (takeFyersPair(raw)) return;
      const v = clean(raw);
      setLastRaw(raw);
      if (v) { setKey(v); setBad(""); setCleaned(v !== raw); track("setup_paste_button", { broker: broker.id }); }
    } catch { /* permission refused: the person can still long-press and paste */ }
  };
  // FYERS: a paste with both the App ID and the Secret ID fills both boxes.
  const takeFyersPair = (raw) => {
    if (broker?.id !== "fyers") return false;
    const pair = splitFyersPair(raw);
    if (!pair) return false;
    setKey(pair.appId); setSecret(pair.secret); setBad(""); setCleaned(true);
    track("setup_fyers_pair_split", { broker: broker.id });
    return true;
  };
  // Boxes beyond the key: Kotak's mobile and client code, Shoonya's user ID, and Kotak's TOTP and MPIN.
  const extraProblem = () => {
    const ex = broker.extra || [];
    if (ex.includes("mobile") && !/^\d{10}$/.test(extra.mobile.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, ""))) return "mobile";
    if (ex.includes("ucc") && !extra.ucc.trim()) return "ucc";
    if (ex.includes("uid") && !extra.uid.trim()) return "uid";
    if (broker.formLogin && !/^\d{6}$/.test(otp.totp.trim())) return "totp";
    if (broker.formLogin && !otp.mpin.trim()) return "mpin";
    return "";
  };
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const pair = broker.id === "fyers" && !secret.trim() ? splitFyersPair(key) : null;
    const k = pair ? pair.appId : clean(key);
    const sec = pair ? pair.secret : clean(secret);
    if (k !== key || sec !== secret) { setKey(k); setSecret(sec); setCleaned(true); }
    const swapped = broker.id === "fyers" && /-(100|200)$/.test(sec) && !/-(100|200)$/.test(k);
    const problem = (swapped ? "swapped" : "") || keyProblem(broker.id, k)
      || (broker.needsSecret && sec.length < 6 ? "secret_short" : "") || extraProblem();
    if (problem) {
      // For "chars", record which characters got in the way (as code points, never the key itself) so the cleaner can learn them.
      const badChars = problem === "chars" ? [...new Set([...k].filter((c) => !/[A-Za-z0-9_-]/.test(c)))].slice(0, 6).map((c) => c.codePointAt(0).toString(16)) : undefined;
      track("setup_key_invalid", { broker: broker.id, reason: problem, len: k.length, cleaned: k !== key, badChars, attempt: fails + 1 });
      setFails((f) => f + 1);
      return setBad(problem);
    }
    track("setup_key_entered", { broker: broker.id, cleaned: k !== key });
    try { localStorage.removeItem(stepKey); } catch { /* storage unavailable */ }
    const c = { key: k, secret: sec, ...Object.fromEntries((broker.extra || []).map((id) => [id, extra[id].trim()])), ...(broker.formLogin ? otp : {}) };
    if (!broker.formLogin) return onConnect(c);
    setBusy(true);
    try { await onConnect(c); } finally { setBusy(false); setOtp({ totp: "", mpin: "" }); }
  };
  const reconnectWithForm = async (e) => {
    e.preventDefault();
    if (busy) return;
    const p = !/^\d{6}$/.test(otp.totp.trim()) ? "totp" : !otp.mpin.trim() ? "mpin" : "";
    if (p) return setBad(p);
    track("reconnect_click", { broker: broker.id });
    setBusy(true);
    try { await onReconnect(otp); } finally { setBusy(false); setOtp({ totp: "", mpin: "" }); }
  };
  const badMsg = { empty: t.badEmpty, secret: t.badSecret, short: t.badShort, chars: t.badChars, clientid: t.badClientId,
    suffix: t.badSuffix, secret_short: t.badSecretShort, swapped: t.badSwapped, step2: t.badStep2(broker?.name || ""),
    email: t.badEmail, mobile: t.badMobile, ucc: t.badUcc, uid: t.badUid, totp: t.badTotp, mpin: t.badMpin }[bad] || t.bad;
  const liveProblem = broker ? keyProblem(broker.id, clean(key)) : "";
  const otpBoxes = (
    <>
      <label htmlFor="brokerTotp">{t.totpLabel}</label>
      <input id="brokerTotp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp.totp} onChange={(e) => { setOtp({ ...otp, totp: e.target.value.replace(/\D/g, "") }); setBad(""); }} />
      <label htmlFor="brokerMpin">{t.mpinLabel}</label>
      <input id="brokerMpin" type="password" inputMode="numeric" autoComplete="off" maxLength={8} value={otp.mpin} onChange={(e) => { setOtp({ ...otp, mpin: e.target.value.replace(/\D/g, "") }); setBad(""); }} />
      <div className="dim angelNote">{t.kotakNote}</div>
    </>
  );
  const isF = broker?.id === "fyers";
  if (!broker) {
    return (
      <div className="authCard angelCard">
        <BackTop t={t} onBack={onBack} />
        {brand}{langs}
        <h1>{t.choose}</h1>
        <div className="authSub">{t.chooseSub}</div>
        <div className="setupBrokers">
          {Object.values(brokers).filter((b) => !b.simulated).map((b) => <button key={b.id} type="button" className="btn btnGhost" onClick={() => { track("setup_broker_chosen", { broker: b.id }); onChoose(b.id); }}>{b.name}</button>)}
        </div>
        {error && <div className="authError" role="alert">{error}</div>}
        <div className="dim angelNote">{t.more}</div>
        {onPractice && <PracticeBox t={t} onPractice={() => onPractice("setup_choose")} />}
      </div>
    );
  }
  const name = broker.name;
  if (hasKey && broker.formLogin) {
    return (
      <form className="authCard angelCard" onSubmit={reconnectWithForm}>
        <BackTop t={t} onBack={onBack} />
        {brand}{langs}
        <h1>{t.reconnectTitle(name)}</h1>
        <div className="authSub">{t.kotakReconnectSub}</div>
        {otpBoxes}
        {(bad || error) && <div className="authError" role="alert">{bad ? badMsg : error}</div>}
        <button type="submit" className="btn btnBull authSubmit" disabled={busy}>{busy ? t.connecting : t.reconnect(name)}</button>
        <button type="button" className="setupLink" onClick={() => { track("setup_change_key", { broker: broker.id }); onForget(); }}>{t.changeKey}</button>
      </form>
    );
  }
  if (hasKey) {
    return (
      <div className="authCard angelCard">
        <BackTop t={t} onBack={onBack} />
        {brand}{langs}
        <h1>{firstLogin ? t.loginTitle : t.reconnectTitle(name)}</h1>
        <div className="authSub">{firstLogin ? t.loginSub : t.reconnectSub(name)}</div>
        {error && <div className="authError" role="alert">{error}</div>}
        <button type="button" className="btn btnBull authSubmit" onClick={() => { track(firstLogin ? "setup_one_tap_click" : "reconnect_click", { broker: broker.id }); onReconnect(); }}>{firstLogin ? t.loginBtn : t.reconnect(name)}</button>
        <div className="dim angelNote">{t.note(name)}</div>
        {firstLogin && onPractice && <PracticeBox t={t} onPractice={() => onPractice("one_tap")} />}
        {firstLogin && onOwnKey && <button type="button" className="setupLink" onClick={() => { track("setup_own_key", { from: "login" }); onOwnKey(); }}>{t.ownKey}</button>}
        {firstLogin && onOwnKey && <br />}
        <button type="button" className="setupLink" onClick={() => { track("setup_change_key", { broker: broker.id }); onForget(); }}>{t.changeKey}</button>
      </div>
    );
  }
  const s1 = { fyers: t.s1f, kotak: t.s1k, shoonya: t.s1sh }[broker.id] || t.s1(name);
  const s2 = { angel: t.s2a, fyers: t.s2f, upstox: t.s2u, kotak: t.s2k, icici: t.s2i, shoonya: t.s2sh }[broker.id];
  const s3 = { angel: t.s3a, fyers: t.s3f, upstox: t.s3u, kotak: t.s3k, icici: t.s3i, shoonya: t.s3sh }[broker.id];
  const exBox = (id, label, props = {}) => (
    <>
      <label htmlFor={`broker_${id}`}>{label}</label>
      <input id={`broker_${id}`} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} value={extra[id]} onChange={(e) => { setExtra({ ...extra, [id]: e.target.value }); setBad(""); }} {...props} />
    </>
  );
  return (
    <form className="authCard angelCard" onSubmit={submit}>
      <BackTop t={t} onBack={step > 1 ? () => setStep(step - 1) : onBack} />
      {brand}{langs}
      <h1>{t.title}</h1>
      <div className="authSub">{t.intro}</div>
      <div className="setupProgress" role="progressbar" aria-valuemin={1} aria-valuemax={3} aria-valuenow={step}><span style={{ width: `${Math.round((step * 100) / 3)}%` }} /></div>
      <div className="dim setupStepNo">{t.step(step)}</div>
      {SETUP_VIDEOS[lang] && broker.id === "angel" && (
        <a className="btn btnGhost setupVideo" href={SETUP_VIDEOS[lang]} target="_blank" rel="noopener noreferrer" onClick={() => track("setup_video_open", { lang, step })}>{t.video}</a>
      )}
      <StepShot broker={broker.id} step={step} />
      {welcomeBack && step > 1 && (
        <div className="setupWelcome" role="status">
          <span><b>{t.backT}</b> {step === 2 ? t.back2 : t.back3}</span>
          <a className="setupLink" href={broker.site} target="_blank" rel="noopener noreferrer" onClick={(e) => { openBrokerSite(e, broker.site); goneToSite(); }}>{t.backTo(name)} ↗</a>
        </div>
      )}
      {step === 1 && (<>
        <h2>{t.s1t}</h2><p>{s1}</p>
        <a className="btn btnGhost setupOpen" href={broker.site} target="_blank" rel="noopener noreferrer" onClick={(e) => { openBrokerSite(e, broker.site); goneToSite(); markSite(); track("setup_api_site_opened", { broker: broker.id }); setStep(2); }}>{t.s1b(name)} <span aria-hidden="true">↗</span></a>
        <div className="dim setupNewTab">{t.newTab}</div>
        {broker.id === "angel" && <div className="dim angelNote">{t.signupNote}</div>}
        {!siteOpened && <button type="button" className="setupLink" onClick={() => { markSite(); track("setup_already_logged_in", { broker: broker.id }); setStep(2); }}>{t.already}</button>}
      </>)}
      {step === 2 && (<>
        <h2>{t.s2t}</h2><p>{s2}</p>
        <CopyRow label={t.app} value={appName} t={t} />
        {!broker.noRedirect && <CopyRow label={t.redirect} value={redirect} t={t} />}
        {isF && <div className="dim angelNote">{t.s2fPerm}</div>}
        {broker.id === "angel" && (<>
          {ip ? <CopyRow label={t.ip} value={ip} t={t} /> : (
            <div className="setupRow">
              <div><span className="dim">{t.ip}</span></div>
              <button type="button" className="btn btnGhost" disabled={ipState === "busy"} onClick={findIp}>{ipState === "busy" ? t.ipBusy : t.ipFind}</button>
            </div>
          )}
          <div className="dim angelNote">{ipState === "failed" ? t.ipFail : t.ipNote}</div>
        </>)}
      </>)}
      {step === 3 && (<>
        <h2>{t.s3t}</h2><p>{s3}</p>
        {broker.id === "angel" && !key.trim() && <AngelKeyGuide lang={lang} />}
        <label htmlFor="brokerKey">{broker.keyLabel}</label>
        <div className="setupKeyRow" style={{ display: "flex", gap: 8 }}>
          <input id="brokerKey" style={{ flex: 1 }} type={showKey ? "text" : "password"} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} value={key}
            onChange={(e) => { setKey(e.target.value); setBad(""); setCleaned(false); }}
            onPaste={(e) => { setLastRaw(e.clipboardData.getData("text")); if (takeFyersPair(e.clipboardData.getData("text"))) { e.preventDefault(); return; } const v = clean(e.clipboardData.getData("text")); if (v) { e.preventDefault(); setKey(v); setBad(""); setCleaned(v !== e.clipboardData.getData("text")); } }} />
          {canPaste && <button type="button" className="btn btnGhost" onClick={pasteKey}>{t.paste}</button>}
          <button type="button" className="btn btnGhost" onClick={() => setShowKey(!showKey)}>{showKey ? t.hide : t.show}</button>
        </div>
        {broker.needsSecret && (<>
          <label htmlFor="brokerSecret">{isF ? t.secretLabelF : broker.id === "icici" ? t.secretLabelI : t.secretLabel}</label>
          <input id="brokerSecret" type="password" autoComplete="off" spellCheck={false} value={secret} onChange={(e) => { setSecret(e.target.value); setBad(""); }} />
        </>)}
        {(broker.extra || []).includes("mobile") && exBox("mobile", t.mobileLabel, { inputMode: "tel", placeholder: "98xxxxxxxx" })}
        {(broker.extra || []).includes("ucc") && exBox("ucc", t.uccLabel)}
        {(broker.extra || []).includes("uid") && exBox("uid", t.uidLabel)}
        {broker.formLogin && otpBoxes}
        {!bad && (liveProblem === "step2" || liveProblem === "email") && (
          <div className="authError" role="alert">{liveProblem === "step2" ? t.badStep2(name) : t.badEmail}</div>
        )}
        {(() => { const h = !bad && !raw && liveProblem !== "step2" && liveProblem !== "email" && liveKeyHint(broker.id, clean(key), keyProblem(broker.id, clean(key)), lang); return h ? <div className={`keyHint ${h.kind}`} role="status">{h.kind === "ok" ? "✓ " : ""}{h.text}</div> : null; })()}
        {cleaned && !bad && <div className="dim angelNote">{t.cleaned}</div>}
        {broker.id === "angel" && (bad === "secret" || bad === "short" || bad === "chars") && <AngelKeyGuide lang={lang} />}
        {(bad || error) && <div className="authError" role="alert">{bad ? badMsg : error}</div>}
        {(() => {
          if (raw || !["chars", "short", "secret", "suffix", "step2"].includes(bad)) return null;
          const picks = keyCandidates(broker.id, lastRaw || key).filter((c) => c !== key && !keyProblem(broker.id, c));
          if (!picks.length) return null;
          return (
            <div className="keyPicks">
              <div className="dim">{t.didYouMean}</div>
              <div className="keyPicksRow">{picks.map((c) => (
                <button key={c} type="button" className="btn btnGhost mono" onClick={() => { setKey(c); setBad(""); setCleaned(true); track("setup_key_pick", { broker: broker.id }); }}>{c}</button>
              ))}</div>
            </div>
          );
        })()}
        {fails >= 2 && bad && (
          <div className="setupStuck">
            <b>{t.stuckT}</b>
            <p className="dim">{t.stuckP}</p>
            <div className="keyPicksRow">
              {supportHref && <a className="btn btnGhost" href={supportHref} onClick={() => track("setup_stuck_email", { broker: broker.id, reason: bad })}>{t.stuckMail}</a>}
              {onPractice && <button type="button" className="btn btnGhost" onClick={() => { track("setup_stuck_practice", { broker: broker.id }); onPractice("setup_stuck"); }}>{t.practice}</button>}
            </div>
          </div>
        )}
        <button type="submit" className="btn btnBull authSubmit" disabled={!key.trim() || busy}>{busy ? t.connecting : t.connect(name)}</button>
        {!key.trim() && (
          <div className="setupNoKey">
            <b>{t.noKeyT}</b>
            <p className="dim">{isF ? t.noKeyF : t.noKey}</p>
            <a className="btn btnGhost" href={broker.site} target="_blank" rel="noopener noreferrer" onClick={(e) => { openBrokerSite(e, broker.site); goneToSite(); markSite(); track("setup_api_site_opened", { broker: broker.id, from: "nokey" }); }}>{t.s1b(name)} <span aria-hidden="true">↗</span></a>
            <button type="button" className="setupLink" onClick={() => { track("setup_restart", { broker: broker.id }); setStep(1); }}>{t.restart}</button>
          </div>
        )}
        <SafetyBox lang={lang} />
        <details className="setupHelp"><summary>{t.helpT}</summary><ul>{(isF ? [t.hf1, t.hf2, t.hf3] : [t.h1, t.h2, t.h3]).map((h) => <li key={h}>{h}</li>)}</ul></details>
      </>)}
      <div className="setupNav">
        {step > 1 && <button type="button" className="btn btnGhost" onClick={() => setStep(step - 1)}>{t.back}</button>}
        {step < 3 && <button type="button" className="btn btnBull" onClick={() => setStep(step + 1)}>{t.next}</button>}
      </div>
      {onPractice && <PracticeBox t={t} onPractice={() => onPractice(`setup_step${step}`)} />}
      {onPreview && <button type="button" className="setupLink" onClick={() => { track("setup_to_preview", { broker: broker.id, step }); onPreview(); }}>{t.explore}</button>}
    </form>
  );
}
