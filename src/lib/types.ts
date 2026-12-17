export type Rating = 1 | 2 | 3 | 4 | 5;

export type Province =
  | 'Western Cape'
  | 'Gauteng'
  | 'Eastern Cape'
  | 'KwaZulu-Natal'
  | 'Limpopo'
  | 'Mpumalanga'
  | 'Free State'
  | 'North West'
  | 'Northern Cape';

export type FacilityType =
  | 'District Hospital'
  | 'Regional Hospital'
  | 'Tertiary / Central Hospital'
  | 'Community Day Centre (CDC)'
  | 'Community Health Centre (CHC)'
  | 'Primary Healthcare Clinic';

export type PostPriority = 'Rural' | 'Peri-Urban' | 'Urban';

export type Accommodation =
  | 'Provided on-site (Good)'
  | 'Provided on-site (Basic)'
  | 'Off-site hospital quarters'
  | 'Must arrange private rental'
  | 'Not recommended';

export type Facility = {
  id: string;
  name: string;
  province: Province;
  district: string;
  facilityType: FacilityType;
  postPriority: PostPriority;
  isApproved: boolean;
};

export type PublicReview = {
  id: string;
  facilityId: string;
  placementYear: number;
  overallRating: Rating;
  learningOppsRating: Rating;
  seniorSupportRating: Rating;
  safetyFacilityRating: Rating;
  workloadRating: Rating;
  accommodationProvided: Accommodation;
  departmentsRotated: string;
  wishIKnew: string;
  bestThing: string;
  biggestChallenge: string;
  additionalNotes?: string;
  voiceNoteUrl?: string;
  createdAt: 
};