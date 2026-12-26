// English source strings. This object defines the Dictionary type, so every
// other language must provide exactly the same keys (checked by TypeScript).
//
// Placeholders use {name} syntax and are filled by interpolate() or
// interpolateRich() from lib/i18n/format.ts.

export const en = {
  meta: {
    title: 'SHOBHA',
    description: 'Corporate governance for Bangladeshi limited companies',
  },

  language: {
    switcherLabel: 'Language',
  },

  common: {
    back: 'Back',
    later: 'later',
    signIn: 'Sign in',
    signOut: 'Sign out',
    needHelp: 'Need help?',
    contactSupport: 'Contact SHOBHA support',
    edit: 'Edit',
    done: 'Done',
    notSet: 'Not set',
    stepOf: 'Step {current} of {total}',
    alreadyHaveAccount: 'Already have an account?',
    listSeparator: ', ',
  },

  roles: {
    secretary: 'Company Secretary',
    md: 'Managing Director',
    director: 'Director',
  },

  companyTypes: {
    private: 'Private limited',
    public: 'Public limited, not listed',
    listed: 'Listed company',
  },

  companyStatus: {
    draft: 'Draft',
    live: 'Live',
    suspended: 'Suspended',
  },

  extractionStatus: {
    pending: 'pending',
    processing: 'processing',
    completed: 'completed',
    failed: 'failed',
  },

  landing: {
    nav: {
      howItWorks: 'How it works',
      whoItsFor: "Who it's for",
      security: 'Security',
    },
    badge: 'Corporate governance for Bangladeshi limited companies',
    title: 'The board, in order.',
    subtitle:
      "SHOBHA keeps your company's RJSC records, board meetings, resolutions and compliance dates in one verified place. Your Company Secretary runs it. Your directors see it.",
    secretaryCard: {
      badge: 'Runs it',
      body: 'Runs SHOBHA for the company: records, letters, resolutions and the compliance calendar.',
      cta: 'Create Secretary account',
    },
    mdCard: {
      badge: 'Approves',
      body: 'Confirms the Secretary once, then approves letters and resolutions from a phone.',
      cta: 'Create MD account',
    },
    invited: {
      title: 'Got an email from SHOBHA?',
      body: 'Open the link in the email to accept an invitation or answer a confirmation request.',
      companiesAct: 'Built for the Companies Act 1994',
      formsReady: 'Schedule X and Form XII ready',
      bilingual: 'English and বাংলা',
    },
    security: {
      logoAlt: 'Security',
      title: "Nothing is shown until it's verified",
      secretariesTitle: 'Board-approved Secretaries only',
      secretariesBody:
        "Every Secretary needs a board resolution, the certified Form XII and the MD's confirmation.",
      directorsTitle: 'Every director is told',
      directorsBody:
        'When a Secretary is set for a company, every director on Form XII gets a message.',
      recordTitle: 'A record of every action',
      recordBody:
        'Who uploaded, approved or changed anything, and when. Nothing is silently deleted.',
    },
    footer: {
      copyright: '© 2026 SHOBHA · Made in Bangladesh',
      about: 'About',
      contact: 'Contact',
      terms: 'Terms',
      privacy: 'Privacy',
    },
  },

  onboarding: {
    sidebar: {
      roleLabel: '{role} · Private limited',
      title: 'Five steps to bring your company onto SHOBHA',
      notice: 'Nothing about your company is visible to anyone until you are verified.',
    },
    steps: {
      secretary: [
        { title: 'Create your account', subtitle: 'Name, email, mobile, password' },
        { title: 'Confirm your email', subtitle: 'One-time code' },
        { title: 'Add your company', subtitle: 'Name and RJSC number' },
        { title: 'Authorisation pack', subtitle: '6 documents and your MD' },
        { title: 'MD confirms, we verify', subtitle: 'Email link, then our check' },
      ],
      md: [
        { title: 'Create your account', subtitle: 'Name, email, mobile, password' },
        { title: 'Confirm your email', subtitle: 'One-time code' },
        { title: 'Add your company', subtitle: 'Name and RJSC number' },
        { title: 'Secretary details', subtitle: 'Name and contact' },
        { title: 'Invite Secretary', subtitle: 'Email link to the Secretary' },
      ],
    },

    account: {
      secretaryTitle: 'Create your Secretary account',
      mdTitle: 'Create your Managing Director account',
      intro: 'This is your personal login. You add your company in the next steps.',
      joiningAs: 'I am joining as',
      invited: "I've been invited",
      fullName: 'Full name',
      fullNameHelp: 'We match this name with your NID and the board resolution later.',
      fullNamePlaceholder: 'Your full name',
      workEmail: 'Work email',
      mobileNumber: 'Mobile number',
      password: 'Password',
      confirmPassword: 'Confirm password',
      rules: {
        minLength: 'At least {count} characters',
        number: 'One number',
        capital: 'One capital letter',
        notNameOrEmail: 'Not your name or email',
      },
      agreementTitle: 'Your agreement',
      agreeTerms: "I agree to SHOBHA's {terms} and {privacy}.",
      terms: 'Terms',
      privacyPolicy: 'Privacy Policy',
      authorised:
        "I am authorised to act as Company Secretary and to upload my company's documents.",
      submit: 'Continue — send my codes',
    },

    codes: {
      title: 'Confirm your email',
      intro: 'We sent a 6-digit code to your email. Enter it below to show the address is yours.',
      emailTitle: 'Code sent by email',
      sentTo: 'to {destination}',
      changeEmail: 'Change email',
      waiting: 'Waiting',
      resendIn: 'Resend code in {time}',
      resend: 'Send a new code',
      resent: 'New code sent. Check your email.',
      checkSpam: 'Not there? Check spam or promotions.',
      phoneLaterTitle: 'Mobile number',
      phoneLater:
        "We'll confirm your mobile number later, once text messages are switched on. Until then, codes and links come by email.",
      notice:
        'Codes expire in 10 minutes. SHOBHA will never ask you for a code by phone or message.',
      submit: 'Confirm and continue',
      startAgain: 'Start again',
    },

    company: {
      title: 'Add your company',
      secretaryIntro:
        "First check whether your company is already on SHOBHA. If it isn't, add it using the details on its Certificate of Incorporation.",
      mdIntro:
        'Search for your company or add it using details from the Certificate of Incorporation.',
      searchLabel: 'Company name or RJSC registration number',
      searchPlaceholder: 'Search for your company...',
      noMatch: 'No company matching "{query}" is on SHOBHA yet. Add it below.',
      noneFound: 'No company found. Add it below.',
      detailsTitle: 'Company details',
      nameExact: 'Company name, exactly as on the certificate',
      name: 'Company name',
      rjscNumber: 'RJSC registration number',
      rjscHelp: 'For example {example}',
      incorporationDate: 'Date of incorporation',
      datePlaceholder: 'DD/MM/YYYY',
      type: 'Type of company',
      registeredOffice: 'Registered office address',
      checkNotice:
        'We check these details against the Certificate of Incorporation you upload next. Nothing about this company is visible to anyone else until it is verified.',
      duplicateNotice:
        "If your company is already on SHOBHA, it appears in the search above. A company can't be added twice: ask its Secretary or MD to invite you instead.",
      found:
        "A company with these details is already on SHOBHA. You can't add it again: ask its Company Secretary or Managing Director to invite you.",
      searchAgain: 'Search again',
      editing: 'You can change these details until you submit your application.',
      namePlaceholder: 'As shown on the certificate',
      addressPlaceholder: 'House, road, area, city and postcode',
      listedLater: 'Listed companies can join later.',
      search: 'Search',
      secretarySubmit: 'Continue — upload documents',
      mdSubmit: 'Continue — add Secretary details',
    },

    documents: {
      boardResolution: {
        label: 'Board resolution',
        description: 'Appoints you as Company Secretary and allows you to use SHOBHA',
      },
      certificateOfIncorporation: {
        label: 'Certificate of Incorporation',
        description: 'Issued by RJSC',
      },
      formXII: {
        label: 'Form XII',
        description: 'Latest certified copy',
      },
      moaAndAoa: {
        label: 'MoA and AoA',
        description: 'Memorandum and Articles of Association',
      },
      scheduleX: {
        label: 'Schedule X',
        description: 'From the latest AGM',
      },
      nid: {
        label: 'Your NID',
        description: 'Front and back',
      },
    },

    pack: {
      title: 'Upload your authorisation pack',
      intro:
        "These {count} documents prove that the company exists and that its board chose you. Only you and SHOBHA's review team can open them.",
      progress: '{uploaded} of {total} uploaded',
      fileRules: 'PDF, JPG or PNG · up to 10 MB each',
      uploaded: 'Uploaded',
      useTemplate: 'Use our template',
      replace: 'Replace',
      upload: 'Upload',
      uploading: 'Uploading…',
      remove: 'Remove',
      nidFront: 'Front',
      nidBack: 'Back',
      uploadFailed: 'The upload did not finish. Check your connection and try again.',
      docsMissing: 'Upload every document before you submit.',
      mdMissing: "Add the MD's details before you submit.",
      docsSubmit: 'Continue — add MD details',

      mdTitle: 'Who is your Managing Director?',
      mdIntro:
        "The MD confirms that you are the company's Secretary. When you submit, we'll email them a link.",
      mdName: "MD's full name, as in Form XII",
      mdMobile: "MD's mobile number",
      mdMobileHelp: "Their own mobile, not the office line. It can't be your number.",
      mdEmail: "MD's email",
      mdEmailHelp: "We send the confirmation link here. It can't be your email.",
      mdConfirm: 'This person is shown as Managing Director in the Form XII I uploaded.',
      mdChoseYou: 'Your Managing Director invited you, so these are their details from SHOBHA. Check they match the Form XII.',
      mdSubmit: 'Continue — check and submit',

      reviewTitle: 'Check and submit',
      reviewIntro:
        "When you submit, we send the MD a link to confirm you. You can't change these details while the request is waiting.",
      company: 'Company',
      documents: 'Documents',
      name: 'Name',
      rjscNumber: 'RJSC number',
      type: 'Type',
      mobile: 'Mobile',
      email: 'Email',
      directorsNotice:
        "After your company is verified, you'll add each director's mobile number, and every director will be told that you manage the company on SHOBHA.",
      declaration:
        "I confirm these are true copies of the company's documents, and that its board has appointed me as Company Secretary.",
      reviewSubmit: 'Submit for verification',
    },


    invitation: {
      eyebrow: 'Invitation',
      title: 'Set up {company} on SHOBHA',
      intro: '{md}, Managing Director of {company}, invited you to join as its Company Secretary.',
      sentTo: 'The invitation was sent to {email}. Sign up or sign in with this address.',
      createAccount: 'Create your account',
      signIn: 'I already have an account — sign in',
      accept: 'Accept and continue',
      acceptIntro: 'You are signed in as {email}. Accepting adds you to {company} as Company Secretary. Next, you upload the authorisation pack.',
      wrongEmail: 'You are signed in as {email}, but this invitation was sent to another address. Sign out and use the invited email.',
      signOut: 'Sign out',
      opening: 'Opening your invitation…',
      invalidTitle: 'This invitation cannot be used',
      invalid: 'The link is incomplete, was replaced by a newer invitation, or has already been used. Ask the Managing Director to send you a new one.',
      expiredTitle: 'This invitation has expired',
      expired: 'Invitation links work for 7 days. Ask the Managing Director to send you a new one.',
      busy: 'You are already part of a company that is signing up. Finish or withdraw that first.',
      notSecretary: 'This account was created as a Managing Director. Invitations for Company Secretaries need a Secretary account.',
      sentTitle: 'Invitation sent',
      sentReplace: 'Sending again replaces the earlier invitation: its link stops working.',
    },
    mdConfirm: {
      steps: [
        { title: 'Your account', subtitle: 'Sign in or sign up' },
        { title: 'Check the request', subtitle: 'Company and documents' },
        { title: 'Confirm', subtitle: 'Or decline with a reason' },
      ],
      eyebrow: 'Request to confirm',
      title: 'Confirm {secretary} as Company Secretary',
      intro: '{secretary} has asked to manage {company} on SHOBHA as its Company Secretary, and named you as Managing Director.',
      company: 'Company',
      name: 'Name',
      rjscNumber: 'RJSC number',
      type: 'Type',
      incorporated: 'Incorporated',
      sentTo: 'This request was sent to {email}. Sign in or create an account with this address to see the documents and confirm.',
      createAccount: 'Create your account',
      signIn: 'I already have an account — sign in',
      documents: 'Documents {secretary} uploaded',
      view: 'View',
      declaration: 'I confirm that {secretary} is the Company Secretary of {company} and that its board authorised them to act for the company on SHOBHA.',
      confirm: 'Confirm {secretary}',
      wrongEmail: 'You are signed in as {email}, but this request was sent to another address. Sign out and use that address.',
      notMd: 'This account was created as a Company Secretary. Confirming a Secretary needs a Managing Director account.',
      busy: 'You are already part of a company that is signing up. Finish or withdraw that first.',
      signOut: 'Sign out',
      declineTitle: "Don't recognise this request?",
      declineIntro: 'Declining stops the request. We tell {secretary} your reason.',
      declineShow: 'Decline this request',
      reason: 'Reason',
      reasonPlaceholder: 'For example: this person is not our Company Secretary',
      decline: 'Decline request',
      declinedTitle: 'You declined the request',
      declined: 'We have told {secretary}. Nothing about {company} is visible on SHOBHA.',
      opening: 'Opening the request…',
      invalidTitle: 'This link cannot be used',
      invalid: 'The link is incomplete, was replaced by a newer one, or the request has already been answered.',
      expiredTitle: 'This link has expired',
      expired: 'Confirmation links work for 7 days. Ask the Company Secretary to send it again.',
    },
    status: {
      awaitingMd: 'Waiting for {md} to confirm you',
      awaitingMdIntro: 'We emailed {md} a link to confirm you as Company Secretary. We will email you as soon as they answer.',
      awaitingSecretary: 'Waiting for {secretary} to accept',
      awaitingSecretaryIntro: 'We emailed {secretary} an invitation. Once they accept, they upload the authorisation pack.',
      preparingPack: '{secretary} is preparing the authorisation pack',
      preparingPackIntro: '{secretary} has joined {company} on SHOBHA and is uploading the documents.',
      underReview: 'SHOBHA is checking the documents',
      underReviewIntro: 'This usually takes 1 to 2 working days. We will email you when it is done.',
      changesRequested: 'SHOBHA needs some changes',
      changesRequestedSecretary: 'Read the note below, fix the pack and submit it again.',
      changesRequestedMd: 'Your Company Secretary has been asked to fix the pack.',
      approved: '{company} is verified',
      approvedIntro: 'Your company is live on SHOBHA.',
      mdDeclined: 'The Managing Director did not confirm you',
      rejected: 'SHOBHA could not verify {company}',
      withdrawn: 'The request was withdrawn',
      closedIntro: 'Nothing about {company} is visible on SHOBHA. You can start again at any time.',
      noteFromMd: 'Note from the Managing Director',
      noteFromShobha: 'Note from SHOBHA',

      companyAdded: 'Company added',
      companyAddedDetail: '{date} · {company}',
      secretaryAccepts: '{secretary} accepts the invitation',
      invitationSent: 'Invitation sent to {email} · the link works until {date}',
      accepted: 'Accepted',
      packSubmitted: 'Authorisation pack submitted',
      packPending: 'Board resolution, Form XII, certificates and NID',
      packDone: '{date} · {count} files',
      mdConfirms: '{md} confirms you',
      mdLinkSent: 'Email sent to {email} · the link works until {date}',
      mdConfirmed: 'Confirmed on {date}',
      youConfirmed: 'You confirmed {secretary}',
      shobhaChecks: 'SHOBHA checks the papers',
      shobhaChecksDetail: 'Usually 1 to 2 working days',
      goesLive: '{company} goes live',
      goesLiveDetail: "Your company's page opens and you can start",

      resendMd: 'Send the link again',
      resendSecretary: 'Send the invitation again',
      resendAt: 'You can send it again at {time}',
      resent: 'Sent. The earlier link no longer works.',
      sendLimit: 'It has been sent the most times allowed. Contact SHOBHA support.',
      changeMd: "Correct the MD's details",
      changeMdTitle: "Correct the Managing Director's details",
      changeMdSubmit: 'Save and send a new link',
      changeMdDone: 'Saved. We sent a new link; the earlier one no longer works.',
      changeSecretary: 'Invite someone else',
      fixPack: 'Fix the pack',
      startAgain: 'Start again',
      goToDashboard: 'Go to your dashboard',
      notice: 'Nothing about {company} is visible to anyone else until it is verified.',
      withdraw: 'Withdraw this request',
      withdrawConfirm: 'Withdrawing stops the request, and any links already sent stop working. You can start again later.',
      withdrawYes: 'Yes, withdraw',
      withdrawNo: 'Keep the request',
    },
    secretaryDetails: {
      title: 'Who is your Company Secretary?',
      intro:
        "Your Company Secretary will manage compliance documents and board meetings on SHOBHA. We'll email them an invitation link.",
      fullName: "Secretary's full name",
      fullNamePlaceholder: 'Full name as per official records',
      workEmail: "Secretary's work email",
      mobile: "Secretary's mobile number",
      mobileHelp: "Their own mobile, not the office line. It can't be your number.",
      workEmailHelp: "We send the invitation here. It can't be your email.",
      notice:
        'The Secretary will need to upload authorisation documents including the board resolution, Form XII, and incorporation certificate to complete setup.',
      submit: 'Continue — review and send invitation',
    },

  },

  auth: {
    tagline: 'Corporate Governance Platform',
    email: 'Email Address',
    emailPlaceholder: 'you@company.com',
    password: 'Password',
    fullName: 'Full Name',
    fullNamePlaceholder: 'Your full name',
    minPasswordPlaceholder: 'Minimum 6 characters',
    login: {
      title: 'Sign in to your account',
      passwordPlaceholder: 'Your password',
      submitting: 'Signing in...',
      noAccount: "Don't have an account?",
      createAccount: 'Create an account',
      failed: 'An error occurred during login',
    },
    signup: {
      title: 'Create Your Account',
      subtitle: 'Managing Director Account Setup',
      companySection: 'Company Information',
      companyName: 'Company Name',
      companyNamePlaceholder: 'Your Company Limited',
      registrationNumber: 'Registration Number',
      submit: 'Create Account',
      submitting: 'Creating account...',
      failed: 'An error occurred during signup',
    },
    invite: {
      loading: 'Loading...',
      verifying: 'Verifying invitation...',
      invalidTitle: 'Invalid Invitation',
      invalidLink: 'Invalid invitation link',
      invalidOrExpired: 'Invalid or expired invitation link',
      title: 'Accept Invitation',
      invitedTo: "You've been invited to join {company} as a Company Secretary",
      confirmPassword: 'Confirm Password',
      confirmPasswordPlaceholder: 'Re-enter password',
      passwordsMismatch: 'Passwords do not match',
      passwordTooShort: 'Password must be at least {count} characters',
      submit: 'Accept & Create Account',
      submitting: 'Creating account...',
      failed: 'Failed to accept invitation',
    },
  },

  dashboard: {
    welcome: 'Welcome to SHOBHA',
    welcomeName: 'Welcome, {name}',
    companyInfo: 'Company Information',
    companyName: 'Company Name',
    registrationNumber: 'Registration Number',
    status: 'Status',
    md: {
      inviteTitle: 'Invite Company Secretary',
      nextSteps: 'Next Steps',
      steps: [
        'Invite your Company Secretary to complete the setup',
        'Upload company founding documents',
        'Confirm director information',
        'Publish company profile',
      ],
    },
    secretary: {
      uploadTitle: 'Upload Company Documents',
      uploadIntro:
        "Upload the company's founding documents (Memorandum, Articles of Association, Form IX, etc.) to extract company information and director details automatically.",
      uploadedTitle: 'Uploaded Documents',
      uploadedOn: '{type} • Uploaded {date}',
      empty: 'No documents uploaded yet',
    },
  },

  inviteForm: {
    emailPlaceholder: 'secretary@company.com',
    submit: 'Invite Secretary',
    submitting: 'Inviting...',
    success: 'Secretary invitation created successfully',
    failed: 'Failed to send invitation',
    shareLink: 'Share this invitation link with your secretary:',
    copy: 'Copy',
    copied: 'Link copied to clipboard!',
  },

  uploadForm: {
    documentType: 'Document Type',
    selectType: 'Select document type',
    types: {
      memorandum: 'Memorandum of Association',
      articles: 'Articles of Association',
      form_ix: 'Form IX (Incorporation Certificate)',
      form_xii: 'Form XII (Directors List)',
      other: 'Other Document',
    },
    file: 'Upload File',
    chooseFile: 'Upload a file',
    dragDrop: 'or drag and drop',
    fileRules: 'PDF, PNG, JPG up to 10MB',
    selected: 'Selected: {name}',
    submit: 'Upload Document',
    submitting: 'Uploading...',
    success: 'Document uploaded successfully! Processing will begin shortly.',
    failed: 'Failed to upload document',
    missing: 'Please select a file and document type',
    badType: 'Only PDF and image files (JPEG, PNG) are allowed',
    tooLarge: 'File size must be less than 10MB',
  },

  // Labels for document_type values stored in the database. Values with no
  // label here are shown as stored.
  documentTypes: {
    moa: 'Memorandum of Association',
    aoa: 'Articles of Association',
    form_xii: 'Form XII',
    schedule_x: 'Schedule X',
    other: 'Other',
  },

  // Field errors from lib/validations (ValidationCode). Shared by every form.
  emails: {
    secretaryInvite: {
      subject: '{md} invites you to set up {company} on SHOBHA',
      body:
        'Dear {secretary},\n\n{md}, Managing Director of {company}, has invited you to set up the company on SHOBHA as its Company Secretary.\n\nCreate your account and continue here:\n{link}\n\nUse this email address when you sign up. The link works until {expires}. If you were not expecting this, ignore this email.',
    },
    mdConfirmed: {
      subject: 'Your Managing Director confirmed you for {company}',
      body:
        'Dear {secretary},\n\n{md} confirmed you as Company Secretary of {company}. SHOBHA now checks the documents, usually within 1 to 2 working days. We will email you when it is done.\n\nSee where it stands:\n{link}',
    },
    mdDeclined: {
      subject: 'Your Managing Director declined the request for {company}',
      body:
        'Dear {secretary},\n\nThe Managing Director did not confirm you as Company Secretary of {company}, so the request has stopped. Their reason:\n\n"{reason}"\n\nIf this is a mistake, speak to your Managing Director and start again on SHOBHA.',
    },
    mdConfirmation: {
      subject: 'Please confirm {secretary} as Company Secretary of {company}',
      body:
        'Dear {md},\n\n{secretary} has asked to manage {company} on SHOBHA as its Company Secretary, and named you as Managing Director.\n\nPlease check the request and confirm or decline it here:\n{link}\n\nThe link works until {expires}. If you do not know about this request, decline it or ignore this email.',
    },
  },
  validation: {
    required: 'This field is required',
    tooLong: 'This is too long',
    emailInvalid: 'Enter a valid email address',
    mobileInvalid: 'Enter a valid Bangladesh mobile number, for example 01712345678',
    passwordWeak: 'Password does not meet all the rules',
    passwordsMismatch: 'Passwords do not match',
    mustAgree: 'You must agree to the terms',
    mustConfirm: 'Please confirm this to continue',
    rjscInvalid: 'Enter the RJSC registration number as shown on the certificate',
    dateInvalid: 'Enter a valid date',
    dateInFuture: 'The date cannot be in the future',
    choiceInvalid: 'Choose one of the options',
    sameAsOwnEmail: "Enter the other person's email, not your own",
    codeInvalid: 'Enter the 6-digit code',
    codeWrong: 'That code is wrong or has expired. Check the latest email, or send a new code.',
    sameAsOwnMobile: "Enter the other person's mobile number, not your own",
    fileTooBig: 'The file is larger than 10 MB',
    fileTypeWrong: 'Upload a PDF, JPG or PNG file',
  },

  // Translations for known error codes from Supabase Auth and our own Server
  // Actions. The English text matches the message the server already sends.
  // Codes whose server message varies (e.g. weak_password) are left out on
  // purpose, so their original message is shown.
  errors: {
    invalid_credentials: 'Invalid login credentials',
    email_exists: 'A user with this email address has already been registered',
    user_already_exists: 'User already registered',
    email_not_confirmed: 'Email not confirmed',
    invalid_invitation: 'Invalid or expired invitation',
    user_creation_failed: 'User creation failed',
    missing_fields: 'Missing required fields',
    // Service errors (lib/server/result.ts, ServiceErrorCode).
    invalid_input: 'Please check the highlighted fields',
    unauthenticated: 'Please sign in again',
    forbidden: "You don't have permission to do this",
    not_found: 'We could not find what you were looking for',
    invalid_state: 'This step is no longer available. Refresh the page to see the latest status',
    conflict: 'Someone else changed this at the same time. Refresh and try again',
    rate_limited: 'Too many attempts. Please wait a little and try again',
    expired: 'This link or code has expired',
    company_exists: 'This company is already on SHOBHA',
    internal: 'Something went wrong on our side. Please try again',
  },
}

export type Dictionary = typeof en
