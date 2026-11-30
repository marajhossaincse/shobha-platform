export type UserRole = 'secretary' | 'md' | 'director'

export type OnboardingStep = {
  number: number
  title: string
  subtitle: string
  status: 'pending' | 'active' | 'completed'
}

export type SecretaryOnboardingData = {
  // Step 1: Create account
  fullName: string
  workEmail: string
  mobileNumber: string
  password: string
  confirmPassword: string
  agreedToTerms: boolean
  authorisedToAct: boolean

  // Step 2: Confirm codes
  phoneCode: string
  emailCode: string
  phoneConfirmed: boolean
  emailConfirmed: boolean

  // Step 3: Add company
  companySearchQuery: string
  companyName: string
  rjscNumber: string
  incorporationDate: string
  companyType: 'private' | 'public' | 'listed'
  registeredOfficeAddress: string

  // Step 4: Upload documents
  documents: {
    boardResolution?: File | null
    certificateOfIncorporation?: File | null
    formXII?: File | null
    moaAndAoa?: File | null
    scheduleX?: File | null
    nid?: File | null
  }
  documentsUploaded: {
    boardResolution: boolean
    certificateOfIncorporation: boolean
    formXII: boolean
    moaAndAoa: boolean
    scheduleX: boolean
    nid: boolean
  }

  // Step 4: MD details
  mdFullName: string
  mdMobileNumber: string
  mdEmail?: string
  mdConfirmedInFormXII: boolean

  // Step 5: Verification
  submittedAt?: Date
  mdConfirmedAt?: Date
  verifiedAt?: Date
}

export type MDOnboardingData = {
  // Step 1: Create account
  fullName: string
  workEmail: string
  mobileNumber: string
  password: string
  confirmPassword: string
  agreedToTerms: boolean

  // Step 2: Confirm codes
  phoneCode: string
  emailCode: string
  phoneConfirmed: boolean
  emailConfirmed: boolean

  // Step 3: Add company
  companySearchQuery: string
  companyName: string
  rjscNumber: string
  incorporationDate: string
  companyType: 'private' | 'public' | 'listed'
  registeredOfficeAddress: string

  // Step 4: Secretary details
  secretaryFullName: string
  secretaryWorkEmail: string
  secretaryMobileNumber: string

  // Step 5: Invite secretary
  invitationSentAt?: Date
  secretaryAcceptedAt?: Date
}

export type DocumentType =
  | 'boardResolution'
  | 'certificateOfIncorporation'
  | 'formXII'
  | 'moaAndAoa'
  | 'scheduleX'
  | 'nid'

export type DocumentUploadStatus = {
  type: DocumentType
  label: string
  description: string
  status: 'pending' | 'uploading' | 'uploaded' | 'error'
  fileName?: string
  fileSize?: number
  progress?: number
  errorMessage?: string
}

export const DOCUMENT_LABELS: Record<DocumentType, { label: string; description: string }> = {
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
}

export const PASSWORD_REQUIREMENTS = {
  minLength: 10,
  requireNumber: true,
  requireCapital: true,
  cannotContainNameOrEmail: true,
}
