/**
 * ============================================================================
 * CYN EARN — USER PANEL CONFIGURATION FILE (config.js)
 * ============================================================================
 * এই ফাইলটি এডিট করে আপনার Bot Token, Bot Username এবং Firebase Config বসান।
 * তারপর পুরো user-panel ফোল্ডারের ফাইলগুলো আপনার GitHub Repository-তে আপলোড করুন।
 * ============================================================================
 */

window.APP_CONFIG = {
  // ১. অ্যাপের ব্র্যান্ডিং (Admin Panel থেকেও পরে পরিবর্তন করা যাবে)
  APP_NAME: "CYN Earn",
  APP_HANDLE: "cynearn",
  CURRENCY: "USDT",

  // ২. টেলিগ্রাম বট কনফিগারেশন (এখানে আপনার BotFather এর টোকেন ও ইউজারনেম দিন)
  TELEGRAM: {
    // @BotFather থেকে পাওয়া আপনার বটের টোকেন এখানে বসান
    // উদাহরণ: "7123456789:AAHxyz1234567890abcdefghijklmnop"
    BOT_TOKEN: "9001961468:AAE_FmjaLcqiZSwqJ7vOUGNiBUQJrbSZNbg",

    // আপনার বটের ইউজারনেম (@ ছাড়া লিখুন, যেমন: "cynearnbot")
    BOT_USERNAME: "cyneranx_bot",

    // যদি @BotFather এ /newapp দিয়ে আলাদা Short Name বানান তবে এখানে দিন (খালি রাখলে Main Mini App লিংক ?startapp= কাজ করবে)
    MINI_APP_SHORTNAME: "",

    // এডমিনের টেলিগ্রাম Numeric Chat ID (উইথড্র রিকোয়েস্ট আসলে এই আইডিতে মেসেজ যাবে)
    // নিজের আইডি জানতে @userinfobot এ মেসেজ দিন
    ADMIN_CHAT_ID: "7180835255",

    // পেমেন্ট প্রুফ বা নোটিফিকেশন চ্যানেল ইউজারনেম বা আইডি (ঐচ্ছিক, না থাকলে খালি রাখুন "")
    PAYMENT_CHANNEL_ID: "",

    // নতুন ইউজার অ্যাপে জয়েন করলে বটে অটোমেটিক স্টার্ট/ওয়েলকাম মেসেজ পাঠাবে কি না
    SEND_WELCOME_MESSAGE: true,

    // অফিসিয়াল সাপোর্ট ও কমিউনিটি লিংক
    SUPPORT_URL: "https://t.me/cynearn_support",
    COMMUNITY_URL: "https://t.me/cynearn_official"
  },

  // ৩. Firebase Realtime Database কনফিগারেশন
  // Firebase Console -> Project Settings -> Web App থেকে পাওয়া তথ্য এখানে বসান।
  // (যতক্ষণ এখানে আসল apiKey ও databaseURL না বসাবেন, ততক্ষণ ডেমো/প্রিভিউ মোডে কাজ করবে)
  FIREBASE_CONFIG: {
 apiKey: "AIzaSyBLKGKLm7geQvaaQVlAGi9-KfLwDoeX4og",
  authDomain: "quick-earn-zone--min.firebaseapp.com",
  databaseURL: "https://quick-earn-zone--min-default-rtdb.firebaseio.com",
  projectId: "quick-earn-zone--min",
  storageBucket: "quick-earn-zone--min.firebasestorage.app",
  messagingSenderId: "72136185458",
  appId: "1:72136185458:web:940f0bbc25b1ac949854eb"};

  // ৪. ডিফল্ট অ্যাড নেটওয়ার্ক সেটিংস (Admin Panel থেকেও লাইভ পরিবর্তন করা যাবে)
  ADS_DEFAULT: {
    // Monetag Rewarded Interstitial Zone ID (যেমন: "8912345")
    monetagZoneId: "",
    // Adsgram Block ID (যেমন: "int-4521")
    adsgramBlockId: "",
    // GigaPub App/Placement ID (ঐচ্ছিক)
    gigapubId: "",
    // ডিরেক্ট লিংক অ্যাড (যদি SDK সেট না থাকে বা Instant Offer এ ব্যবহার করতে চান)
    sponsoredDirectUrl: "https://telegram.org",
    instantOfferDirectUrl: "https://ton.org",
    watchDurationSec: 8
  },

  // ৫. ডিফল্ট রিওয়ার্ড ও উইথড্র সেটিংস (Admin Panel থেকে যেকোনো সময় আপডেট করা যাবে)
  DEFAULTS: {
    welcomeBonus: 0.002,          // নতুন ইউজার জয়েন বোনাস (USDT)
    sponsoredAdReward: 0.002,     // Sponsored Ad প্রতি ভিউ আয়
    instantOfferReward: 0.0015,   // Instant Offer প্রতি ভিউ আয়
    dailyAdQuota: 20,             // প্রতিদিন সর্বোচ্চ কয়টি অ্যাড দেখা যাবে
    adCooldownSec: 5,             // প্রতিটি অ্যাডের মাঝে বিরতি (সেকেন্ড)
    referralBonus: 0.02,          // বন্ধু জয়েন করে ১টি টাস্ক বা অ্যাড দেখলে রেফার বোনাস (USDT)
    referralCommissionPercent: 10,// বন্ধুর টাস্ক/অ্যাড আয়ের ওপর কমিশন (%)
    minWithdrawUsdt: 10.00,       // সর্বনিম্ন উইথড্র (USDT)
    withdrawFeeUsdt: 0.00         // উইথড্র ফি (USDT)
  }
};
