export type UiLanguage = "English" | "Tamil" | "Hindi";

export const TRANSLATIONS: Record<
  UiLanguage,
  {
    navHowItWorks: string;
    navFeatures: string;
    navInterviewers: string;
    navPricing: string;
    navFaq: string;
    ctaStart: string;
    ctaExplore: string;
    dashboard: string;
    analytics: string;
    arena: string;
    coach: string;
    freePlan: string;
    signOut: string;
    signIn: string;
    heroTitlePrefix: string;
    heroTitleHighlight: string;
    heroSubtitle: string;
  }
> = {
  English: {
    navHowItWorks: "How It Works",
    navFeatures: "Features",
    navInterviewers: "AI Interviewers",
    navPricing: "Pricing",
    navFaq: "FAQ",
    ctaStart: "Start Your AI Interview",
    ctaExplore: "Explore Features",
    dashboard: "Dashboard",
    analytics: "Analytics",
    arena: "AI Arena",
    coach: "Career Coach",
    freePlan: "Free Plan",
    signOut: "Sign Out",
    signIn: "Sign In",
    heroTitlePrefix: "Face the Interview. Master the Experience.",
    heroTitleHighlight: "Get Hired.",
    heroSubtitle:
      "Experience corporate-grade technical, behavioral, and panel interviews inside a Microsoft Teams & Google Meet style video room—led by photorealistic AI-generated interviewers who listen, remember, interrupt naturally, and evaluate every answer.",
  },
  Tamil: {
    navHowItWorks: "செயல்முறை",
    navFeatures: "அம்சங்கள்",
    navInterviewers: "AI நேர்காணலர்கள்",
    navPricing: "திட்டங்கள்",
    navFaq: "கேள்விகள்",
    ctaStart: "AI நேர்காணலைத் தொடங்குக",
    ctaExplore: "அம்சங்களைப் பார்க்க",
    dashboard: "முகப்பு",
    analytics: "பகுப்பாய்வு",
    arena: "பயிற்சி அரங்கம்",
    coach: "தொழில் வழிகாட்டி",
    freePlan: "இலவச திட்டம்",
    signOut: "வெளியேறு",
    signIn: "உள்நுழைக",
    heroTitlePrefix: "நேர்காணலை எதிர்கொள்ளுங்கள். அனுபவத்தை வெல்லுங்கள்.",
    heroTitleHighlight: "வேலை பெறுங்கள்.",
    heroSubtitle:
      "Microsoft Teams மற்றும் Google Meet போன்ற வீடியோ அறையில், உங்கள் பதில்களைப் புரிந்துகொண்டு தொடர் கேள்விகள் கேட்கும் நிஜமான AI நேர்காணலர்களுடன் பயிற்சி செய்யுங்கள்.",
  },
  Hindi: {
    navHowItWorks: "यह कैसे काम करता है",
    navFeatures: "विशेषताएँ",
    navInterviewers: "AI साक्षात्कारकर्ता",
    navPricing: "योजनाएँ",
    navFaq: "प्रश्न",
    ctaStart: "अपना AI इंटरव्यू शुरू करें",
    ctaExplore: "फीचर्स देखें",
    dashboard: "डैशबोर्ड",
    analytics: "एनालिटिक्स",
    arena: "AI अखाड़ा",
    coach: "करियर कोच",
    freePlan: "मुफ़्त प्लान",
    signOut: "लॉग आउट",
    signIn: "साइन इन",
    heroTitlePrefix: "इंटरव्यू का सामना करें। अनुभव में महारत हासिल करें।",
    heroTitleHighlight: "नौकरी पाएँ।",
    heroSubtitle:
      "Microsoft Teams और Google Meet जैसे वीडियो रूम में फोटोरियलिस्टिक AI इंटरव्यूअर के साथ कॉर्पोरेट तकनीकी, HR और पैनल इंटरव्यू का अभ्यास करें।",
  },
};
