import type { Dictionary } from './en'

// Bangla strings. Typed as Dictionary, so TypeScript rejects missing or extra
// keys. Placeholders ({name}) must match the English string they replace.
//
// Terms follow Bangladeshi corporate usage: সংঘস্মারক (MoA), সংঘবিধি (AoA),
// নিগমন সনদ (Certificate of Incorporation). Form, schedule and RJSC numbers
// stay in Latin script so they match the official documents.

export const bn: Dictionary = {
  meta: {
    title: 'SHOBHA',
    description: 'বাংলাদেশি লিমিটেড কোম্পানির জন্য কর্পোরেট গভর্ন্যান্স',
  },

  language: {
    switcherLabel: 'ভাষা',
  },

  common: {
    back: 'পিছনে',
    later: 'শীঘ্রই',
    signIn: 'সাইন ইন',
    signOut: 'সাইন আউট',
    needHelp: 'সাহায্য লাগবে?',
    contactSupport: 'SHOBHA সাপোর্টে যোগাযোগ করুন',
    edit: 'সম্পাদনা',
    done: 'সম্পন্ন',
    notSet: 'দেওয়া হয়নি',
    stepOf: 'ধাপ {current}/{total}',
    alreadyHaveAccount: 'আগে থেকেই অ্যাকাউন্ট আছে?',
    listSeparator: ', ',
  },

  roles: {
    secretary: 'কোম্পানি সচিব',
    md: 'ব্যবস্থাপনা পরিচালক',
    director: 'পরিচালক',
  },

  companyTypes: {
    private: 'প্রাইভেট লিমিটেড',
    public: 'পাবলিক লিমিটেড, তালিকাভুক্ত নয়',
    listed: 'তালিকাভুক্ত কোম্পানি',
  },

  companyStatus: {
    draft: 'খসড়া',
    live: 'সক্রিয়',
    suspended: 'স্থগিত',
  },

  extractionStatus: {
    pending: 'অপেক্ষমাণ',
    processing: 'প্রক্রিয়াধীন',
    completed: 'সম্পন্ন',
    failed: 'ব্যর্থ',
  },

  landing: {
    nav: {
      howItWorks: 'কীভাবে কাজ করে',
      whoItsFor: 'কাদের জন্য',
      security: 'নিরাপত্তা',
    },
    badge: 'বাংলাদেশি লিমিটেড কোম্পানির জন্য কর্পোরেট গভর্ন্যান্স',
    title: 'বোর্ড, সুশৃঙ্খলভাবে।',
    subtitle:
      'SHOBHA আপনার কোম্পানির RJSC রেকর্ড, বোর্ড সভা, রেজোলিউশন ও কমপ্লায়েন্সের তারিখ এক যাচাইকৃত জায়গায় রাখে। আপনার কোম্পানি সচিব এটি পরিচালনা করেন। আপনার পরিচালকেরা তা দেখেন।',
    secretaryCard: {
      badge: 'পরিচালনা করেন',
      body: 'কোম্পানির পক্ষে SHOBHA পরিচালনা করেন: রেকর্ড, চিঠি, রেজোলিউশন ও কমপ্লায়েন্স ক্যালেন্ডার।',
      cta: 'সচিব অ্যাকাউন্ট খুলুন',
    },
    mdCard: {
      badge: 'অনুমোদন দেন',
      body: 'একবার সচিবকে নিশ্চিত করেন, তারপর ফোন থেকেই চিঠি ও রেজোলিউশন অনুমোদন করেন।',
      cta: 'এমডি অ্যাকাউন্ট খুলুন',
    },
    invited: {
      title: 'আপনার কোম্পানি সচিব আমন্ত্রণ জানিয়েছেন?',
      body: 'আমন্ত্রণ গ্রহণ করতে আপনার এসএমএস বা ইমেইলে পাঠানো লিংকটি ব্যবহার করুন।',
      companiesAct: 'কোম্পানি আইন ১৯৯৪ অনুযায়ী তৈরি',
      formsReady: 'শিডিউল X ও ফর্ম XII প্রস্তুত',
      bilingual: 'English ও বাংলা',
    },
    security: {
      logoAlt: 'নিরাপত্তা',
      title: 'যাচাই না হওয়া পর্যন্ত কিছুই দেখানো হয় না',
      secretariesTitle: 'শুধু বোর্ড-অনুমোদিত সচিব',
      secretariesBody:
        'প্রত্যেক সচিবের জন্য বোর্ড রেজোলিউশন, সত্যায়িত ফর্ম XII এবং এমডির নিশ্চিতকরণ প্রয়োজন।',
      directorsTitle: 'প্রত্যেক পরিচালককে জানানো হয়',
      directorsBody:
        'কোনো কোম্পানির সচিব নির্ধারিত হলে ফর্ম XII-এ থাকা প্রত্যেক পরিচালক একটি বার্তা পান।',
      recordTitle: 'প্রতিটি কাজের রেকর্ড',
      recordBody:
        'কে কখন কী আপলোড, অনুমোদন বা পরিবর্তন করেছেন। নীরবে কিছুই মুছে ফেলা হয় না।',
    },
    footer: {
      copyright: '© ২০২৬ SHOBHA · বাংলাদেশে তৈরি',
      about: 'আমাদের সম্পর্কে',
      contact: 'যোগাযোগ',
      terms: 'শর্তাবলি',
      privacy: 'গোপনীয়তা',
    },
  },

  onboarding: {
    sidebar: {
      roleLabel: '{role} · প্রাইভেট লিমিটেড',
      title: 'পাঁচ ধাপে আপনার কোম্পানিকে SHOBHA-তে আনুন',
      notice: 'আপনি যাচাই না হওয়া পর্যন্ত আপনার কোম্পানি সম্পর্কে কোনো কিছুই কারও কাছে দৃশ্যমান নয়।',
    },
    steps: {
      secretary: [
        { title: 'অ্যাকাউন্ট খুলুন', subtitle: 'নাম, ইমেইল, মোবাইল, পাসওয়ার্ড' },
        { title: 'ফোন ও ইমেইল নিশ্চিত করুন', subtitle: 'দুটি ওয়ান-টাইম কোড' },
        { title: 'কোম্পানি যোগ করুন', subtitle: 'নাম ও RJSC নম্বর' },
        { title: 'অনুমোদন প্যাক', subtitle: '৬টি নথি ও আপনার এমডি' },
        { title: 'এমডি নিশ্চিত করেন, আমরা যাচাই করি', subtitle: 'এসএমএস লিংক, তারপর আমাদের যাচাই' },
      ],
      md: [
        { title: 'অ্যাকাউন্ট খুলুন', subtitle: 'নাম, ইমেইল, মোবাইল, পাসওয়ার্ড' },
        { title: 'ফোন ও ইমেইল নিশ্চিত করুন', subtitle: 'দুটি ওয়ান-টাইম কোড' },
        { title: 'কোম্পানি যোগ করুন', subtitle: 'নাম ও RJSC নম্বর' },
        { title: 'সচিবের তথ্য', subtitle: 'নাম ও যোগাযোগ' },
        { title: 'সচিবকে আমন্ত্রণ', subtitle: 'সচিবকে এসএমএস লিংক' },
      ],
    },

    account: {
      secretaryTitle: 'আপনার সচিব অ্যাকাউন্ট খুলুন',
      mdTitle: 'আপনার ব্যবস্থাপনা পরিচালক অ্যাকাউন্ট খুলুন',
      intro: 'এটি আপনার ব্যক্তিগত লগইন। পরের ধাপগুলোতে আপনি আপনার কোম্পানি যোগ করবেন।',
      joiningAs: 'আমি যে ভূমিকায় যোগ দিচ্ছি',
      invited: 'আমি আমন্ত্রণ পেয়েছি',
      fullName: 'পূর্ণ নাম',
      fullNameHelp: 'পরে আমরা এই নামটি আপনার এনআইডি ও বোর্ড রেজোলিউশনের সঙ্গে মিলিয়ে দেখব।',
      fullNamePlaceholder: 'আপনার পূর্ণ নাম',
      workEmail: 'অফিসের ইমেইল',
      mobileNumber: 'মোবাইল নম্বর',
      password: 'পাসওয়ার্ড',
      confirmPassword: 'পাসওয়ার্ড নিশ্চিত করুন',
      rules: {
        minLength: 'অন্তত {count}টি অক্ষর',
        number: 'একটি সংখ্যা',
        capital: 'একটি বড় হাতের ইংরেজি অক্ষর',
        notNameOrEmail: 'আপনার নাম বা ইমেইল নয়',
      },
      agreementTitle: 'আপনার সম্মতি',
      agreeTerms: 'আমি SHOBHA-এর {terms} এবং {privacy} মেনে নিচ্ছি।',
      terms: 'শর্তাবলি',
      privacyPolicy: 'গোপনীয়তা নীতি',
      authorised:
        'আমি কোম্পানি সচিব হিসেবে কাজ করতে এবং আমার কোম্পানির নথি আপলোড করতে অনুমোদিত।',
      submit: 'এগিয়ে যান — আমার কোড পাঠান',
      errors: {
        fullNameRequired: 'পূর্ণ নাম দিতে হবে',
        emailInvalid: 'একটি সঠিক ইমেইল দিতে হবে',
        mobileRequired: 'মোবাইল নম্বর দিতে হবে',
        passwordsMismatch: 'পাসওয়ার্ড দুটি মেলেনি',
        termsRequired: 'আপনাকে শর্তাবলিতে সম্মত হতে হবে',
        authorisationRequired: 'আপনাকে অনুমোদন নিশ্চিত করতে হবে',
      },
    },

    codes: {
      title: 'আপনার ফোন ও ইমেইল নিশ্চিত করুন',
      intro: 'আমরা দুটি ৬-অঙ্কের কোড পাঠিয়েছি: একটি এসএমএসে, একটি ইমেইলে। দুটিই লিখুন।',
      smsTitle: 'এসএমএসে পাঠানো কোড',
      emailTitle: 'ইমেইলে পাঠানো কোড',
      sentTo: 'প্রাপক: {destination}',
      changeNumber: 'নম্বর বদলান',
      changeEmail: 'ইমেইল বদলান',
      phoneConfirmed: 'ফোন নিশ্চিত হয়েছে',
      waiting: 'অপেক্ষমাণ',
      mismatch: 'কোডটি মেলেনি। আর {count} বার চেষ্টা করতে পারবেন।',
      resendIn: '{time} পরে আবার কোড পাঠানো যাবে',
      checkSpam: 'পাননি? স্প্যাম বা প্রোমোশনস ফোল্ডার দেখুন।',
      notice:
        'কোডের মেয়াদ ১০ মিনিট। SHOBHA কখনো ফোন বা বার্তায় আপনার কাছে কোড চাইবে না।',
      submit: 'নিশ্চিত করে এগিয়ে যান',
    },

    company: {
      title: 'আপনার কোম্পানি যোগ করুন',
      secretaryIntro:
        'প্রথমে দেখুন আপনার কোম্পানি SHOBHA-তে আগে থেকেই আছে কি না। না থাকলে নিগমন সনদের তথ্য দিয়ে যোগ করুন।',
      mdIntro: 'আপনার কোম্পানি খুঁজুন, অথবা নিগমন সনদের তথ্য দিয়ে যোগ করুন।',
      searchLabel: 'কোম্পানির নাম বা RJSC নিবন্ধন নম্বর',
      searchPlaceholder: 'আপনার কোম্পানি খুঁজুন...',
      noMatch: '"{query}" নামে কোনো কোম্পানি এখনো SHOBHA-তে নেই। নিচে যোগ করুন।',
      noneFound: 'কোনো কোম্পানি পাওয়া যায়নি। নিচে যোগ করুন।',
      detailsTitle: 'কোম্পানির তথ্য',
      nameExact: 'কোম্পানির নাম, সনদে যেমন আছে হুবহু',
      name: 'কোম্পানির নাম',
      rjscNumber: 'RJSC নিবন্ধন নম্বর',
      rjscHelp: 'যেমন {example}',
      incorporationDate: 'নিগমনের তারিখ',
      datePlaceholder: 'দিন/মাস/বছর',
      type: 'কোম্পানির ধরন',
      registeredOffice: 'নিবন্ধিত কার্যালয়ের ঠিকানা',
      checkNotice:
        'পরের ধাপে আপনি যে নিগমন সনদ আপলোড করবেন, তার সঙ্গে আমরা এই তথ্য মিলিয়ে দেখি। যাচাই না হওয়া পর্যন্ত এই কোম্পানি সম্পর্কে কোনো কিছুই অন্য কারও কাছে দৃশ্যমান নয়।',
      duplicateNotice:
        'আপনার কোম্পানি SHOBHA-তে আগে থেকে থাকলে ওপরের সার্চে দেখা যাবে। একটি কোম্পানি দুবার যোগ করা যায় না: তার বদলে এর সচিব বা এমডিকে আপনাকে আমন্ত্রণ জানাতে বলুন।',
      search: 'খুঁজুন',
      secretarySubmit: 'এগিয়ে যান — নথি আপলোড করুন',
      mdSubmit: 'এগিয়ে যান — সচিবের তথ্য দিন',
    },

    documents: {
      boardResolution: {
        label: 'বোর্ড রেজোলিউশন',
        description: 'আপনাকে কোম্পানি সচিব নিয়োগ দেয় এবং SHOBHA ব্যবহারের অনুমতি দেয়',
      },
      certificateOfIncorporation: {
        label: 'নিগমন সনদ',
        description: 'RJSC কর্তৃক ইস্যুকৃত',
      },
      formXII: {
        label: 'ফর্ম XII',
        description: 'সর্বশেষ সত্যায়িত কপি',
      },
      moaAndAoa: {
        label: 'MoA ও AoA',
        description: 'সংঘস্মারক ও সংঘবিধি',
      },
      scheduleX: {
        label: 'শিডিউল X',
        description: 'সর্বশেষ বার্ষিক সাধারণ সভা (এজিএম) থেকে',
      },
      nid: {
        label: 'আপনার এনআইডি',
        description: 'সামনে ও পেছনে',
      },
    },

    pack: {
      title: 'আপনার অনুমোদন প্যাক আপলোড করুন',
      intro:
        'এই {count}টি নথি প্রমাণ করে যে কোম্পানিটির অস্তিত্ব আছে এবং এর বোর্ড আপনাকে বেছে নিয়েছে। শুধু আপনি এবং SHOBHA-এর পর্যালোচনা দল এগুলো খুলতে পারবেন।',
      progress: '{total}টির মধ্যে {uploaded}টি আপলোড হয়েছে',
      fileRules: 'PDF, JPG বা PNG · প্রতিটি সর্বোচ্চ ১০ MB',
      uploaded: 'আপলোড হয়েছে',
      useTemplate: 'আমাদের টেমপ্লেট ব্যবহার করুন',
      replace: 'বদলান',
      upload: 'আপলোড',
      docsSubmit: 'এগিয়ে যান — এমডির তথ্য দিন',

      mdTitle: 'আপনার ব্যবস্থাপনা পরিচালক কে?',
      mdIntro:
        'এমডি নিশ্চিত করেন যে আপনিই কোম্পানির সচিব। আপনি জমা দিলে আমরা তাঁকে এসএমএসে একটি লিংক পাঠাব।',
      mdName: 'এমডির পূর্ণ নাম, ফর্ম XII-এ যেমন আছে',
      mdMobile: 'এমডির মোবাইল নম্বর',
      mdMobileHelp: 'তাঁর নিজের মোবাইল, অফিসের লাইন নয়। এটি আপনার নম্বর হতে পারবে না।',
      mdEmail: 'এমডির ইমেইল (ঐচ্ছিক)',
      mdConfirm: 'আমার আপলোড করা ফর্ম XII-এ এই ব্যক্তি ব্যবস্থাপনা পরিচালক হিসেবে উল্লেখিত আছেন।',
      mdSubmit: 'এগিয়ে যান — যাচাই করে জমা দিন',

      reviewTitle: 'যাচাই করে জমা দিন',
      reviewIntro:
        'আপনি জমা দিলে আমরা এমডিকে আপনাকে নিশ্চিত করার একটি লিংক পাঠাই। অনুরোধটি অপেক্ষমাণ থাকা অবস্থায় এই তথ্য বদলানো যাবে না।',
      company: 'কোম্পানি',
      documents: 'নথি',
      name: 'নাম',
      rjscNumber: 'RJSC নম্বর',
      type: 'ধরন',
      mobile: 'মোবাইল',
      email: 'ইমেইল',
      directorsNotice:
        'আপনার কোম্পানি যাচাই হওয়ার পর আপনি প্রত্যেক পরিচালকের মোবাইল নম্বর যোগ করবেন, এবং প্রত্যেক পরিচালককে জানানো হবে যে আপনি SHOBHA-তে কোম্পানিটি পরিচালনা করছেন।',
      declaration:
        'আমি নিশ্চিত করছি যে এগুলো কোম্পানির নথির সঠিক কপি, এবং এর বোর্ড আমাকে কোম্পানি সচিব হিসেবে নিয়োগ দিয়েছে।',
      reviewSubmit: 'যাচাইয়ের জন্য জমা দিন',
    },

    secretaryWaiting: {
      eyebrow: 'জমা দেওয়া হয়েছে · {step}',
      title: '{name}-এর নিশ্চিতকরণের অপেক্ষায়',
      intro:
        'আমরা তাঁকে একটি লিংকসহ এসএমএস পাঠিয়েছি। তিনি নিশ্চিত করলেই আপনি একটি এসএমএস ও একটি ইমেইল পাবেন।',
      submitted: 'জমা দেওয়া হয়েছে',
      submittedDetail: 'আজ, {time} · {company} · {count}টি নথি',
      mdConfirms: 'এমডি নিশ্চিত করেন',
      mdConfirmsDetail: '{phone} নম্বরে এসএমএস পাঠানো হয়েছে · লিংকটি ৭ দিন কার্যকর',
      shobhaChecks: 'SHOBHA কাগজপত্র যাচাই করে',
      shobhaChecksDetail: 'সাধারণত এমডি নিশ্চিত করার ১–২ কর্মদিবস পরে',
      goesLive: '{company} চালু হয়',
      goesLiveDetail: 'আপনার কোম্পানির পেজ খুলবে এবং আপনি কাজ শুরু করতে পারবেন',
      noReply: 'এমডি সাড়া দেননি?',
      resendSms: 'আবার এসএমএস পাঠান',
      resendIn: 'আবার এসএমএস পাঠান · {hours} ঘণ্টা পরে',
      changeNumber: 'এমডির নম্বর বদলান',
      notice: 'যাচাই না হওয়া পর্যন্ত {company} সম্পর্কে কোনো কিছুই অন্য কারও কাছে দৃশ্যমান নয়।',
      withdraw: 'অনুরোধ প্রত্যাহার করুন',
    },

    secretaryDetails: {
      title: 'আপনার কোম্পানি সচিব কে?',
      intro:
        'আপনার কোম্পানি সচিব SHOBHA-তে কমপ্লায়েন্স নথি ও বোর্ড সভা পরিচালনা করবেন। আমরা তাঁকে এসএমএসে একটি আমন্ত্রণ লিংক পাঠাব।',
      fullName: 'সচিবের পূর্ণ নাম',
      fullNamePlaceholder: 'সরকারি রেকর্ড অনুযায়ী পূর্ণ নাম',
      workEmail: 'সচিবের অফিসের ইমেইল',
      mobile: 'সচিবের মোবাইল নম্বর',
      mobileHelp: 'আমন্ত্রণের এসএমএস পাওয়ার জন্য তাঁর ব্যক্তিগত মোবাইল নম্বর।',
      notice:
        'সেটআপ সম্পন্ন করতে সচিবকে বোর্ড রেজোলিউশন, ফর্ম XII ও নিগমন সনদসহ অনুমোদনের নথি আপলোড করতে হবে।',
      submit: 'এগিয়ে যান — যাচাই করে আমন্ত্রণ পাঠান',
    },

    mdWaiting: {
      eyebrow: 'আমন্ত্রণ পাঠানো হয়েছে · {step}',
      title: 'সচিবের সেটআপ সম্পন্ন করার অপেক্ষায়',
      intro:
        'আমরা একটি লিংকসহ এসএমএস আমন্ত্রণ পাঠিয়েছি। তিনি অনুমোদন প্রক্রিয়া সম্পন্ন করলে আপনি একটি নোটিফিকেশন পাবেন।',
      companyCreated: 'কোম্পানি তৈরি হয়েছে',
      companyCreatedDetail: 'আজ, {time} · আপনার কোম্পানির প্রোফাইল প্রস্তুত',
      secretaryAccepts: 'সচিব আমন্ত্রণ গ্রহণ করেন',
      secretaryAcceptsDetail: '{phone} নম্বরে এসএমএস পাঠানো হয়েছে · লিংকটি ৭ দিন সক্রিয়',
      secretaryUploads: 'সচিব নথি আপলোড করেন',
      secretaryUploadsDetail: 'বোর্ড রেজোলিউশন, ফর্ম XII, সনদ এবং পরিচয় যাচাই',
      youConfirm: 'আপনি সচিবকে নিশ্চিত করেন',
      youConfirmDetail: 'সচিবকে অনুমোদন দিতে আমরা আপনাকে একটি এসএমএস লিংক পাঠাব',
      goesLive: 'কোম্পানি চালু হয়',
      goesLiveDetail: 'SHOBHA-এর যাচাইয়ের পর (১–২ কর্মদিবস)',
      resendInvitation: 'আবার আমন্ত্রণ এসএমএস পাঠান',
      changeDetails: 'সচিবের তথ্য বদলান',
      notice: 'সব নথি যাচাই না হওয়া পর্যন্ত আপনার কোম্পানি অন্য কারও কাছে দৃশ্যমান হবে না।',
      goToDashboard: 'ড্যাশবোর্ডে যান',
    },
  },

  auth: {
    tagline: 'কর্পোরেট গভর্ন্যান্স প্ল্যাটফর্ম',
    email: 'ইমেইল ঠিকানা',
    emailPlaceholder: 'you@company.com',
    password: 'পাসওয়ার্ড',
    fullName: 'পূর্ণ নাম',
    fullNamePlaceholder: 'আপনার পূর্ণ নাম',
    minPasswordPlaceholder: 'অন্তত ৬টি অক্ষর',
    login: {
      title: 'আপনার অ্যাকাউন্টে সাইন ইন করুন',
      passwordPlaceholder: 'আপনার পাসওয়ার্ড',
      submitting: 'সাইন ইন হচ্ছে...',
      noAccount: 'অ্যাকাউন্ট নেই?',
      createAccount: 'অ্যাকাউন্ট খুলুন',
      failed: 'সাইন ইন করার সময় একটি সমস্যা হয়েছে',
    },
    signup: {
      title: 'আপনার অ্যাকাউন্ট খুলুন',
      subtitle: 'ব্যবস্থাপনা পরিচালকের অ্যাকাউন্ট সেটআপ',
      companySection: 'কোম্পানির তথ্য',
      companyName: 'কোম্পানির নাম',
      companyNamePlaceholder: 'Your Company Limited',
      registrationNumber: 'নিবন্ধন নম্বর',
      submit: 'অ্যাকাউন্ট খুলুন',
      submitting: 'অ্যাকাউন্ট খোলা হচ্ছে...',
      failed: 'সাইন আপ করার সময় একটি সমস্যা হয়েছে',
    },
    invite: {
      loading: 'লোড হচ্ছে...',
      verifying: 'আমন্ত্রণ যাচাই করা হচ্ছে...',
      invalidTitle: 'অবৈধ আমন্ত্রণ',
      invalidLink: 'আমন্ত্রণ লিংকটি সঠিক নয়',
      invalidOrExpired: 'আমন্ত্রণ লিংকটি সঠিক নয় বা এর মেয়াদ শেষ হয়ে গেছে',
      title: 'আমন্ত্রণ গ্রহণ করুন',
      invitedTo: 'আপনাকে {company}-এ কোম্পানি সচিব হিসেবে যোগ দিতে আমন্ত্রণ জানানো হয়েছে',
      confirmPassword: 'পাসওয়ার্ড নিশ্চিত করুন',
      confirmPasswordPlaceholder: 'আবার পাসওয়ার্ড লিখুন',
      passwordsMismatch: 'পাসওয়ার্ড দুটি মেলেনি',
      passwordTooShort: 'পাসওয়ার্ডে অন্তত {count}টি অক্ষর থাকতে হবে',
      submit: 'গ্রহণ করে অ্যাকাউন্ট খুলুন',
      submitting: 'অ্যাকাউন্ট খোলা হচ্ছে...',
      failed: 'আমন্ত্রণ গ্রহণ করা যায়নি',
    },
  },

  dashboard: {
    welcome: 'SHOBHA-তে স্বাগতম',
    welcomeName: 'স্বাগতম, {name}',
    companyInfo: 'কোম্পানির তথ্য',
    companyName: 'কোম্পানির নাম',
    registrationNumber: 'নিবন্ধন নম্বর',
    status: 'অবস্থা',
    md: {
      inviteTitle: 'কোম্পানি সচিবকে আমন্ত্রণ জানান',
      nextSteps: 'পরবর্তী ধাপ',
      steps: [
        'সেটআপ সম্পন্ন করতে আপনার কোম্পানি সচিবকে আমন্ত্রণ জানান',
        'কোম্পানির প্রতিষ্ঠাকালীন নথি আপলোড করুন',
        'পরিচালকদের তথ্য নিশ্চিত করুন',
        'কোম্পানির প্রোফাইল প্রকাশ করুন',
      ],
    },
    secretary: {
      uploadTitle: 'কোম্পানির নথি আপলোড করুন',
      uploadIntro:
        'কোম্পানির তথ্য ও পরিচালকদের বিবরণ স্বয়ংক্রিয়ভাবে বের করতে কোম্পানির প্রতিষ্ঠাকালীন নথি (সংঘস্মারক, সংঘবিধি, ফর্ম IX ইত্যাদি) আপলোড করুন।',
      uploadedTitle: 'আপলোড করা নথি',
      uploadedOn: '{type} • আপলোড: {date}',
      empty: 'এখনো কোনো নথি আপলোড করা হয়নি',
    },
  },

  inviteForm: {
    emailPlaceholder: 'secretary@company.com',
    submit: 'সচিবকে আমন্ত্রণ জানান',
    submitting: 'আমন্ত্রণ পাঠানো হচ্ছে...',
    success: 'সচিবের আমন্ত্রণ তৈরি হয়েছে',
    failed: 'আমন্ত্রণ পাঠানো যায়নি',
    shareLink: 'এই আমন্ত্রণ লিংকটি আপনার সচিবের সঙ্গে শেয়ার করুন:',
    copy: 'কপি',
    copied: 'লিংক ক্লিপবোর্ডে কপি হয়েছে!',
  },

  uploadForm: {
    documentType: 'নথির ধরন',
    selectType: 'নথির ধরন বাছাই করুন',
    types: {
      memorandum: 'সংঘস্মারক (Memorandum of Association)',
      articles: 'সংঘবিধি (Articles of Association)',
      form_ix: 'ফর্ম IX (নিগমন সনদ)',
      form_xii: 'ফর্ম XII (পরিচালকদের তালিকা)',
      other: 'অন্যান্য নথি',
    },
    file: 'ফাইল আপলোড',
    chooseFile: 'একটি ফাইল আপলোড করুন',
    dragDrop: 'অথবা টেনে এনে ছাড়ুন',
    fileRules: 'PDF, PNG, JPG · সর্বোচ্চ ১০MB',
    selected: 'নির্বাচিত: {name}',
    submit: 'নথি আপলোড করুন',
    submitting: 'আপলোড হচ্ছে...',
    success: 'নথি আপলোড হয়েছে! শিগগিরই প্রক্রিয়াকরণ শুরু হবে।',
    failed: 'নথি আপলোড করা যায়নি',
    missing: 'একটি ফাইল ও নথির ধরন বাছাই করুন',
    badType: 'শুধু PDF ও ছবি ফাইল (JPEG, PNG) গ্রহণযোগ্য',
    tooLarge: 'ফাইলের আকার ১০MB-এর কম হতে হবে',
  },

  documentTypes: {
    moa: 'সংঘস্মারক',
    aoa: 'সংঘবিধি',
    form_xii: 'ফর্ম XII',
    schedule_x: 'শিডিউল X',
    other: 'অন্যান্য',
  },

  validation: {
    required: 'এই ঘরটি পূরণ করতে হবে',
    tooLong: 'লেখাটি অনুমোদিত দৈর্ঘ্যের চেয়ে বড়',
    emailInvalid: 'একটি সঠিক ইমেইল দিতে হবে',
    mobileInvalid: 'একটি সঠিক বাংলাদেশি মোবাইল নম্বর দিন, যেমন 01712345678',
    passwordWeak: 'পাসওয়ার্ডটি সব শর্ত পূরণ করেনি',
    passwordsMismatch: 'পাসওয়ার্ড দুটি মেলেনি',
    mustAgree: 'আপনাকে শর্তাবলিতে সম্মত হতে হবে',
    mustConfirm: 'চালিয়ে যেতে এটি নিশ্চিত করুন',
    rjscInvalid: 'সার্টিফিকেটে যেভাবে আছে সেভাবে RJSC নিবন্ধন নম্বর লিখুন',
    dateInvalid: 'একটি সঠিক তারিখ দিন',
    dateInFuture: 'তারিখটি ভবিষ্যতের হতে পারবে না',
    choiceInvalid: 'একটি বিকল্প বেছে নিন',
    sameAsOwnEmail: 'এখানে অন্যজনের ইমেইল দিন, আপনার নিজের নয়',
    codeInvalid: '৬ সংখ্যার কোডটি লিখুন',
  },

  errors: {
    invalid_credentials: 'লগইনের তথ্য সঠিক নয়',
    email_exists: 'এই ইমেইল ঠিকানা দিয়ে আগেই একটি অ্যাকাউন্ট খোলা হয়েছে',
    user_already_exists: 'এই ব্যবহারকারী আগেই নিবন্ধিত',
    email_not_confirmed: 'ইমেইল এখনো নিশ্চিত করা হয়নি',
    invalid_invitation: 'আমন্ত্রণটি সঠিক নয় বা এর মেয়াদ শেষ হয়ে গেছে',
    user_creation_failed: 'ব্যবহারকারী তৈরি করা যায়নি',
    missing_fields: 'প্রয়োজনীয় তথ্য অনুপস্থিত',
    invalid_input: 'চিহ্নিত ঘরগুলো দেখে ঠিক করুন',
    unauthenticated: 'অনুগ্রহ করে আবার সাইন ইন করুন',
    forbidden: 'এই কাজটি করার অনুমতি আপনার নেই',
    not_found: 'আপনি যা খুঁজছেন তা পাওয়া যায়নি',
    invalid_state: 'এই ধাপটি এখন আর করা যাবে না। সর্বশেষ অবস্থা দেখতে পাতাটি রিফ্রেশ করুন',
    conflict: 'একই সময়ে অন্য কেউ এটি পরিবর্তন করেছেন। রিফ্রেশ করে আবার চেষ্টা করুন',
    rate_limited: 'অনেকবার চেষ্টা করা হয়েছে। একটু অপেক্ষা করে আবার চেষ্টা করুন',
    expired: 'এই লিংক বা কোডের মেয়াদ শেষ হয়ে গেছে',
    company_exists: 'এই কোম্পানিটি আগে থেকেই SHOBHA-তে আছে',
    internal: 'আমাদের দিকে একটি সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন',
  },
}
