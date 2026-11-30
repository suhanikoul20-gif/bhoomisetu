/* BhoomiSetu – what the agent says to the farmer, in Kannada, Hindi and English.
 * Kannada and Hindi lines should be reviewed by a native speaker before a pilot. */
(function (g) {
  'use strict';
  const BS = (g.BS = g.BS || {});

  const M = {
    greet: {
      en: 'Namaskara! I am BhoomiSetu. Tell me what you want to do with your land: take a loan, sell it, or transfer it to the heirs.',
      kn: 'ನಮಸ್ಕಾರ! ನಾನು ಭೂಮಿಸೇತು. ನಿಮ್ಮ ಜಮೀನಿನ ಬಗ್ಗೆ ಏನು ಮಾಡಬೇಕು ಹೇಳಿ: ಸಾಲ ಪಡೆಯುವುದೇ, ಮಾರಾಟ ಮಾಡುವುದೇ, ಅಥವಾ ವಾರಸುದಾರರ ಹೆಸರಿಗೆ ಮಾಡಿಸುವುದೇ?',
      hi: 'नमस्ते! मैं भूमिसेतु हूँ। बताइए, अपनी ज़मीन के साथ क्या करना है: लोन लेना, बेचना, या वारिसों के नाम करवाना?',
    },
    ask_goal: {
      en: 'Do you want a loan, to sell, or to transfer the land to the heirs?',
      kn: 'ನಿಮಗೆ ಸಾಲ ಬೇಕೇ, ಜಮೀನು ಮಾರಬೇಕೇ, ಅಥವಾ ವಾರಸುದಾರರ ಹೆಸರಿಗೆ ಮಾಡಿಸಬೇಕೇ?',
      hi: 'आपको लोन चाहिए, ज़मीन बेचनी है, या वारिसों के नाम करवानी है?',
    },
    not_understood: {
      en: 'Sorry, I didn’t catch that. You can say: loan, sell, or transfer to heirs.',
      kn: 'ಕ್ಷಮಿಸಿ, ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ. ‘ಸಾಲ’, ‘ಮಾರಾಟ’ ಅಥವಾ ‘ವಾರಸು ಖಾತೆ’ ಎಂದು ಹೇಳಬಹುದು.',
      hi: 'माफ़ कीजिए, मैं समझ नहीं पाया। आप कह सकते हैं: लोन, बेचना, या वारिसों के नाम।',
    },
    goal_ack_BORROW: {
      en: 'Understood: you want a loan against this land. First, may I read your land records?',
      kn: 'ಸರಿ, ಈ ಜಮೀನಿನ ಮೇಲೆ ಸಾಲ ಬೇಕು. ಮೊದಲು ನಿಮ್ಮ ಭೂ ದಾಖಲೆಗಳನ್ನು ನೋಡಲು ಅನುಮತಿ ಕೊಡುತ್ತೀರಾ?',
      hi: 'समझ गया: आपको इस ज़मीन पर लोन चाहिए। पहले, क्या मैं आपके ज़मीन के रिकॉर्ड देख सकता हूँ?',
    },
    goal_ack_SELL: {
      en: 'Understood: you want to sell. First, may I read your land records?',
      kn: 'ಸರಿ, ನೀವು ಜಮೀನು ಮಾರಾಟ ಮಾಡಬೇಕು. ಮೊದಲು ನಿಮ್ಮ ಭೂ ದಾಖಲೆಗಳನ್ನು ನೋಡಲು ಅನುಮತಿ ಕೊಡುತ್ತೀರಾ?',
      hi: 'समझ गया: आपको ज़मीन बेचनी है। पहले, क्या मैं आपके ज़मीन के रिकॉर्ड देख सकता हूँ?',
    },
    goal_ack_INHERIT: {
      en: 'Understood: you want the land in the heirs’ names. First, may I read your land records?',
      kn: 'ಸರಿ, ಜಮೀನನ್ನು ವಾರಸುದಾರರ ಹೆಸರಿಗೆ ಮಾಡಿಸಬೇಕು. ಮೊದಲು ನಿಮ್ಮ ಭೂ ದಾಖಲೆಗಳನ್ನು ನೋಡಲು ಅನುಮತಿ ಕೊಡುತ್ತೀರಾ?',
      hi: 'समझ गया: ज़मीन वारिसों के नाम करवानी है। पहले, क्या मैं आपके ज़मीन के रिकॉर्ड देख सकता हूँ?',
    },
    consent_ok: {
      en: 'Thank you. Reading your Pahani, mutation register, encumbrance certificate and survey sketch.',
      kn: 'ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ಪಹಣಿ, ಮ್ಯುಟೇಷನ್ ರಿಜಿಸ್ಟರ್, ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರ ಮತ್ತು ಸರ್ವೆ ನಕ್ಷೆಯನ್ನು ನೋಡುತ್ತಿದ್ದೇನೆ.',
      hi: 'धन्यवाद। आपकी पहणी, म्यूटेशन रजिस्टर, भार प्रमाणपत्र (EC) और सर्वे नक्शा देख रहा हूँ।',
    },
    consent_no: {
      en: 'Okay. I won’t read any records. Ask me again whenever you are ready.',
      kn: 'ಸರಿ. ನಾನು ಯಾವುದೇ ದಾಖಲೆಯನ್ನು ನೋಡುವುದಿಲ್ಲ. ನೀವು ಸಿದ್ಧವಾದಾಗ ಮತ್ತೆ ಕೇಳಿ.',
      hi: 'ठीक है। मैं कोई रिकॉर्ड नहीं देखूँगा। जब तैयार हों, फिर से पूछिए।',
    },
    records_done: {
      en: 'Found survey number {sy} in {village}: {extent} on the Pahani.',
      kn: '{village} ಗ್ರಾಮದ ಸರ್ವೆ ನಂಬರ್ {sy} ಸಿಕ್ಕಿದೆ: ಪಹಣಿಯಲ್ಲಿ {extent}.',
      hi: '{village} गाँव का सर्वे नंबर {sy} मिला: पहणी में {extent}।',
    },
    issues_found: {
      en: 'I found {n} problems:',
      kn: '{n} ಸಮಸ್ಯೆಗಳು ಸಿಕ್ಕಿವೆ:',
      hi: 'मुझे {n} समस्याएँ मिलीं:',
    },
    no_issues: {
      en: 'Good news: your records are clean. No problems found.',
      kn: 'ಒಳ್ಳೆಯ ಸುದ್ದಿ: ನಿಮ್ಮ ದಾಖಲೆಗಳು ಸರಿಯಾಗಿವೆ. ಯಾವುದೇ ಸಮಸ್ಯೆ ಇಲ್ಲ.',
      hi: 'अच्छी ख़बर: आपके रिकॉर्ड साफ़ हैं। कोई समस्या नहीं मिली।',
    },
    issue_DECEASED_OWNER: {
      en: 'The late {name} is still the owner on the Pahani.',
      kn: 'ಮೃತರಾದ {name} ಅವರ ಹೆಸರು ಇನ್ನೂ ಪಹಣಿಯಲ್ಲಿ ಮಾಲೀಕರಾಗಿ ಇದೆ.',
      hi: 'स्वर्गीय {name} अब भी पहणी में मालिक के रूप में दर्ज हैं।',
    },
    issue_NAME_MISMATCH: {
      en: 'The name is spelled differently in two records: {a} / {b}.',
      kn: 'ಎರಡು ದಾಖಲೆಗಳಲ್ಲಿ ಹೆಸರು ಬೇರೆ ಬೇರೆ ರೀತಿ ಇದೆ: {a} / {b}.',
      hi: 'दो रिकॉर्ड में नाम अलग-अलग लिखा है: {a} / {b}।',
    },
    issue_AREA_MISMATCH: {
      en: 'The area on the Pahani ({a}) and on the survey sketch ({b}) do not match.',
      kn: 'ಪಹಣಿಯ ವಿಸ್ತೀರ್ಣ ({a}) ಮತ್ತು ಸರ್ವೆ ನಕ್ಷೆಯ ವಿಸ್ತೀರ್ಣ ({b}) ಹೊಂದುತ್ತಿಲ್ಲ.',
      hi: 'पहणी का रकबा ({a}) और सर्वे नक्शे का रकबा ({b}) मेल नहीं खाते।',
    },
    issue_ENCUMBRANCE: {
      en: 'There is an active loan of {amt} with {lender} on this land.',
      kn: 'ಈ ಜಮೀನಿನ ಮೇಲೆ {lender} ನಲ್ಲಿ {amt} ಸಾಲ ಬಾಕಿ ಇದೆ.',
      hi: 'इस ज़मीन पर {lender} का {amt} का लोन बाकी है।',
    },
    issue_NO_PARTITION: {
      en: 'The land is held jointly and has not been partitioned.',
      kn: 'ಜಮೀನು ಜಂಟಿಯಾಗಿದೆ, ಇನ್ನೂ ಪಾಲು ವಿಭಾಗ ಆಗಿಲ್ಲ.',
      hi: 'ज़मीन साझा है और अभी तक बँटवारा नहीं हुआ है।',
    },
    issue_JOINT_OWNERS: {
      en: 'All co-owners will need to sign the loan papers.',
      kn: 'ಸಾಲದ ದಾಖಲೆಗಳಿಗೆ ಎಲ್ಲಾ ಸಹ-ಮಾಲೀಕರು ಸಹಿ ಮಾಡಬೇಕಾಗುತ್ತದೆ.',
      hi: 'लोन के कागज़ों पर सभी सह-मालिकों को दस्तख़त करने होंगे।',
    },
    issue_HEIR_DISPUTE: {
      en: '{name} does not agree yet.',
      kn: '{name} ಅವರು ಇನ್ನೂ ಒಪ್ಪಿಲ್ಲ.',
      hi: '{name} अभी सहमत नहीं हैं।',
    },
    combine_fix: {
      en: 'I will fix the name spelling in the same application, so you make one trip instead of two.',
      kn: 'ಹೆಸರಿನ ತಿದ್ದುಪಡಿಯನ್ನೂ ಅದೇ ಅರ್ಜಿಯಲ್ಲಿ ಸೇರಿಸುತ್ತೇನೆ, ಎರಡು ಬಾರಿ ಹೋಗುವ ಬದಲು ಒಮ್ಮೆ ಹೋದರೆ ಸಾಕು.',
      hi: 'नाम का सुधार भी उसी आवेदन में जोड़ दूँगा, ताकि दो की जगह एक ही चक्कर लगे।',
    },
    ask_contact_heirs: {
      en: 'This needs consent from {names}. Shall I call them?',
      kn: 'ಇದಕ್ಕೆ {names} ಅವರ ಒಪ್ಪಿಗೆ ಬೇಕು. ಅವರಿಗೆ ಕರೆ ಮಾಡಲೇ?',
      hi: 'इसके लिए {names} की सहमति चाहिए। क्या मैं उन्हें कॉल करूँ?',
    },
    heir_consented: {
      en: '{name} has agreed.',
      kn: '{name} ಅವರು ಒಪ್ಪಿದ್ದಾರೆ.',
      hi: '{name} सहमत हो गए हैं।',
    },
    heir_objected: {
      en: '{name} does not agree: {reason}. I won’t take sides. I suggest free mediation through the District Legal Services Authority.',
      kn: '{name} ಅವರು ಒಪ್ಪುತ್ತಿಲ್ಲ. ನಾನು ಯಾರ ಪರವೂ ನಿಲ್ಲುವುದಿಲ್ಲ. ಜಿಲ್ಲಾ ಕಾನೂನು ಸೇವೆಗಳ ಪ್ರಾಧಿಕಾರದ ಉಚಿತ ಮಧ್ಯಸ್ಥಿಕೆಯನ್ನು ಸೂಚಿಸುತ್ತೇನೆ.',
      hi: '{name} सहमत नहीं हैं। मैं किसी का पक्ष नहीं लूँगा। मैं ज़िला विधिक सेवा प्राधिकरण से मुफ़्त मध्यस्थता का सुझाव देता हूँ।',
    },
    heirs_declined: {
      en: 'Okay, I won’t contact anyone. Without their consent the transfer cannot move forward.',
      kn: 'ಸರಿ, ನಾನು ಯಾರನ್ನೂ ಸಂಪರ್ಕಿಸುವುದಿಲ್ಲ. ಅವರ ಒಪ್ಪಿಗೆ ಇಲ್ಲದೆ ಖಾತೆ ಬದಲಾವಣೆ ಮುಂದುವರಿಯುವುದಿಲ್ಲ.',
      hi: 'ठीक है, मैं किसी से संपर्क नहीं करूँगा। उनकी सहमति के बिना नामांतरण आगे नहीं बढ़ेगा।',
    },
    app_drafted: {
      en: 'I have prepared the {app} application. Shall I submit it?',
      kn: '{app} ಅರ್ಜಿಯನ್ನು ಸಿದ್ಧಪಡಿಸಿದ್ದೇನೆ. ಸಲ್ಲಿಸಲೇ?',
      hi: 'मैंने {app} का आवेदन तैयार कर दिया है। क्या जमा कर दूँ?',
    },
    app_submitted: {
      en: 'Submitted. The office may take a few weeks. I will remember your case and follow up.',
      kn: 'ಅರ್ಜಿ ಸಲ್ಲಿಸಲಾಗಿದೆ. ಕಚೇರಿ ಉತ್ತರಿಸಲು ಕೆಲವು ವಾರಗಳು ಬೇಕಾಗಬಹುದು. ನಿಮ್ಮ ಪ್ರಕರಣವನ್ನು ನೆನಪಿಟ್ಟುಕೊಂಡು ವಿಚಾರಿಸುತ್ತೇನೆ.',
      hi: 'आवेदन जमा हो गया। दफ़्तर को कुछ हफ़्ते लग सकते हैं। मैं आपका केस याद रखूँगा और फ़ॉलो-अप करूँगा।',
    },
    submit_declined: {
      en: 'Okay, I have saved the draft. It will not be submitted until you say so.',
      kn: 'ಸರಿ, ಅರ್ಜಿಯನ್ನು ಉಳಿಸಿಟ್ಟಿದ್ದೇನೆ. ನೀವು ಹೇಳುವವರೆಗೆ ಸಲ್ಲಿಸುವುದಿಲ್ಲ.',
      hi: 'ठीक है, मसौदा सहेज लिया है। आपके कहे बिना जमा नहीं करूँगा।',
    },
    app_rejected: {
      en: 'The office returned the application: {reason}. Don’t worry, I have a new plan.',
      kn: 'ಕಚೇರಿ ಅರ್ಜಿಯನ್ನು ಹಿಂತಿರುಗಿಸಿದೆ: {reason}. ಚಿಂತಿಸಬೇಡಿ, ಹೊಸ ಯೋಜನೆ ಸಿದ್ಧವಿದೆ.',
      hi: 'दफ़्तर ने आवेदन लौटा दिया: {reason}। चिंता मत कीजिए, मेरे पास नई योजना है।',
    },
    replan_doc: {
      en: 'Next step: get the {doc}. Shall I book help at the JanAI Café on {date}?',
      kn: 'ಮುಂದಿನ ಹೆಜ್ಜೆ: {doc} ಪಡೆಯಬೇಕು. {date} ರಂದು ಜನ್‌AI ಕೆಫೆಯಲ್ಲಿ ಸಹಾಯ ಬುಕ್ ಮಾಡಲೇ?',
      hi: 'अगला कदम: {doc} लेना है। क्या {date} को जनAI कैफ़े में मदद बुक कर दूँ?',
    },
    doc_declined: {
      en: 'Okay. When you have the {doc}, tell me and I will re-submit.',
      kn: 'ಸರಿ. {doc} ಸಿಕ್ಕಾಗ ತಿಳಿಸಿ, ಮತ್ತೆ ಸಲ್ಲಿಸುತ್ತೇನೆ.',
      hi: 'ठीक है। जब {doc} मिल जाए, बताइए, मैं दोबारा जमा कर दूँगा।',
    },
    doc_obtained: {
      en: 'The {doc} is ready. Re-submitting the application with it.',
      kn: '{doc} ಸಿದ್ಧವಾಗಿದೆ. ಅದರೊಂದಿಗೆ ಅರ್ಜಿಯನ್ನು ಮತ್ತೆ ಸಲ್ಲಿಸುತ್ತಿದ್ದೇನೆ.',
      hi: '{doc} तैयार है। उसके साथ आवेदन दोबारा जमा कर रहा हूँ।',
    },
    app_approved_succession: {
      en: 'Approved! The Pahani now shows the heirs’ names.',
      kn: 'ಅನುಮೋದನೆ ಸಿಕ್ಕಿದೆ! ಈಗ ಪಹಣಿಯಲ್ಲಿ ವಾರಸುದಾರರ ಹೆಸರುಗಳಿವೆ.',
      hi: 'मंज़ूरी मिल गई! अब पहणी में वारिसों के नाम दर्ज हैं।',
    },
    app_scheduled_survey: {
      en: 'The survey team will measure the land on {date}. Until then, I use the smaller area, to be safe.',
      kn: '{date} ರಂದು ಸರ್ವೆ ತಂಡ ಜಮೀನು ಅಳತೆ ಮಾಡುತ್ತದೆ. ಅಲ್ಲಿಯವರೆಗೆ, ಸುರಕ್ಷತೆಗಾಗಿ ಕಡಿಮೆ ವಿಸ್ತೀರ್ಣವನ್ನೇ ಬಳಸುತ್ತೇನೆ.',
      hi: '{date} को सर्वे टीम ज़मीन नापेगी। तब तक, सावधानी के लिए छोटा रकबा ही मानूँगा।',
    },
    app_scheduled_mediation: {
      en: 'Free mediation is set for {date}. This is paused until the family agrees.',
      kn: '{date} ರಂದು ಉಚಿತ ಮಧ್ಯಸ್ಥಿಕೆ ನಿಗದಿಯಾಗಿದೆ. ಕುಟುಂಬ ಒಪ್ಪುವವರೆಗೆ ಇದನ್ನು ತಡೆಹಿಡಿಯಲಾಗಿದೆ.',
      hi: '{date} को मुफ़्त मध्यस्थता तय है। परिवार की सहमति तक इसे रोका गया है।',
    },
    noc_todo: {
      en: 'Before any sale, the {amt} loan with {lender} must be closed and a no-dues certificate taken. I have added this to your to-do list.',
      kn: 'ಮಾರಾಟಕ್ಕೆ ಮೊದಲು {lender} ನಲ್ಲಿರುವ {amt} ಸಾಲವನ್ನು ತೀರಿಸಿ, ಬಾಕಿ ಇಲ್ಲದ ಪ್ರಮಾಣಪತ್ರ ಪಡೆಯಬೇಕು. ಇದನ್ನು ನಿಮ್ಮ ಕೆಲಸದ ಪಟ್ಟಿಗೆ ಸೇರಿಸಿದ್ದೇನೆ.',
      hi: 'बिक्री से पहले {lender} का {amt} का लोन चुकाकर नो-ड्यूज़ प्रमाणपत्र लेना होगा। मैंने इसे आपकी कामों की सूची में जोड़ दिया है।',
    },
    valuation_done: {
      en: 'Your land is likely worth {low} to {high}. Confidence: {conf}.',
      kn: 'ನಿಮ್ಮ ಜಮೀನಿನ ಅಂದಾಜು ಮೌಲ್ಯ {low} ರಿಂದ {high}. ವಿಶ್ವಾಸ ಮಟ್ಟ: {conf}.',
      hi: 'आपकी ज़मीन की अनुमानित क़ीमत {low} से {high} है। भरोसा: {conf}।',
    },
    value_unlocked: {
      en: 'Clean records unlock about {amt} more value.',
      kn: 'ದಾಖಲೆಗಳು ಸರಿಯಾದ ಮೇಲೆ ಸುಮಾರು {amt} ಹೆಚ್ಚಿನ ಮೌಲ್ಯ ಸಿಗುತ್ತದೆ.',
      hi: 'रिकॉर्ड साफ़ होने से लगभग {amt} ज़्यादा क़ीमत खुलती है।',
    },
    report_ready: {
      en: 'Your Land Trust Report is ready. Share it with {target}?',
      kn: 'ನಿಮ್ಮ ಭೂ ವಿಶ್ವಾಸ ವರದಿ ಸಿದ್ಧವಾಗಿದೆ. {target} ಅವರಿಗೆ ಕಳುಹಿಸಲೇ?',
      hi: 'आपकी लैंड ट्रस्ट रिपोर्ट तैयार है। क्या इसे {target} को भेज दूँ?',
    },
    shared: {
      en: 'Shared with {target}. They can now see your verified file.',
      kn: '{target} ಅವರಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ. ಅವರು ಈಗ ನಿಮ್ಮ ಪರಿಶೀಲಿತ ಕಡತವನ್ನು ನೋಡಬಹುದು.',
      hi: '{target} को भेज दी गई। अब वे आपकी सत्यापित फ़ाइल देख सकते हैं।',
    },
    not_shared: {
      en: 'Okay, the report stays with you. Nothing was shared.',
      kn: 'ಸರಿ, ವರದಿ ನಿಮ್ಮ ಬಳಿಯೇ ಇರುತ್ತದೆ. ಏನನ್ನೂ ಹಂಚಿಕೊಂಡಿಲ್ಲ.',
      hi: 'ठीक है, रिपोर्ट आपके पास ही रहेगी। कुछ भी साझा नहीं किया गया।',
    },
    blocked: {
      en: 'This cannot go ahead until the family agrees. I have prepared everything else, so you are ready when they do.',
      kn: 'ಕುಟುಂಬ ಒಪ್ಪುವವರೆಗೆ ಇದು ಮುಂದುವರಿಯುವುದಿಲ್ಲ. ಉಳಿದ ಎಲ್ಲವನ್ನೂ ಸಿದ್ಧಪಡಿಸಿದ್ದೇನೆ, ಅವರು ಒಪ್ಪಿದ ತಕ್ಷಣ ನೀವು ಸಿದ್ಧರಾಗಿರುತ್ತೀರಿ.',
      hi: 'परिवार की सहमति तक यह आगे नहीं बढ़ सकता। बाकी सब मैंने तैयार कर दिया है, ताकि सहमति होते ही आप तैयार रहें।',
    },
    wait_office: {
      en: 'Waiting for the office to reply.',
      kn: 'ಕಚೇರಿಯ ಉತ್ತರಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದ್ದೇನೆ.',
      hi: 'दफ़्तर के जवाब का इंतज़ार कर रहा हूँ।',
    },
    case_done: {
      en: 'All done for now. Ask me anything about your land.',
      kn: 'ಸದ್ಯಕ್ಕೆ ಎಲ್ಲಾ ಮುಗಿದಿದೆ. ನಿಮ್ಮ ಜಮೀನಿನ ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಿ.',
      hi: 'अभी के लिए सब हो गया। अपनी ज़मीन के बारे में कुछ भी पूछिए।',
    },
  };

  /** Short labels used inside messages and approval cards */
  const L = {
    yes: { en: 'Yes', kn: 'ಹೌದು', hi: 'हाँ' },
    no: { en: 'No', kn: 'ಬೇಡ', hi: 'नहीं' },
    conf_HIGH: { en: 'High', kn: 'ಹೆಚ್ಚು', hi: 'ऊँचा' },
    conf_MEDIUM: { en: 'Medium', kn: 'ಮಧ್ಯಮ', hi: 'मध्यम' },
    conf_LOW: { en: 'Low', kn: 'ಕಡಿಮೆ', hi: 'कम' },
    app_succession_mutation: { en: 'succession mutation (transfer to heirs)', kn: 'ವಾರಸು ಖಾತೆ ಬದಲಾವಣೆ', hi: 'विरासत नामांतरण (दाखिल-खारिज)' },
    app_survey_request: { en: 'survey (11E) measurement', kn: 'ಸರ್ವೆ ಅಳತೆ', hi: 'सर्वे नाप' },
    app_mediation_referral: { en: 'free mediation', kn: 'ಉಚಿತ ಮಧ್ಯಸ್ಥಿಕೆ', hi: 'मुफ़्त मध्यस्थता' },
    doc_family_tree: { en: 'family tree certificate (Vamshavruksha)', kn: 'ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ', hi: 'वंशवृक्ष प्रमाणपत्र' },
    reason_family_tree_missing: { en: 'the family tree certificate was not attached', kn: 'ವಂಶವೃಕ್ಷ ಪ್ರಮಾಣಪತ್ರ ಲಗತ್ತಿಸಿಲ್ಲ', hi: 'वंशवृक्ष प्रमाणपत्र संलग्न नहीं था' },
    and: { en: 'and', kn: 'ಮತ್ತು', hi: 'और' },
  };

  function t(key, lang = 'en', params = {}) {
    const entry = M[key];
    if (!entry) return key;
    return BS.util.fill(entry[lang] || entry.en, params);
  }
  function label(key, lang = 'en') {
    const entry = L[key];
    if (!entry) return key;
    return entry[lang] || entry.en;
  }
  function joinNames(names, lang = 'en') {
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' ' + label('and', lang) + ' ' + names[names.length - 1];
  }

  BS.i18n = { M, L, t, label, joinNames, LANGS: { kn: 'ಕನ್ನಡ', hi: 'हिंदी', en: 'English' } };
})(typeof window !== 'undefined' ? window : globalThis);
