// src/lib/types.ts
// Shapes of data. The value lists and their types live in domain.ts.
import type { Accommodation, FacilityType, PostPriority, Province, Rating } from './domain';

export type { Accommodation, FacilityType, PostPriority, Province, Rating };

export type Facility = {
  id: string;
  name: string;
  province: Province;
  district: string;
  facilityType: FacilityType;
  postPriority: PostPriority;
  isApproved: boolean;
};

/** One row of the public directory (a facility plus its review statistics). */
export type DirectoryFacility = {
  id: string;
  slug: string;
  name: string;
  province: Province;
  district: string;
  facilityType: FacilityType;
  postPriority: PostPriority;
  reviewCount: number;
  // Averages are null until a facility has 3+ approved reviews (small-sample honesty)
  avgOverall: number | null;
  avgLearning: number | null;
  avgSupport: number | null;
  avgSafety: number | null;
  avgWorkload: number | null;
  typicalAccommodation: Accommodation | null;
};

/**
 * What a VISITOR may see. Deliberately has NO reviewerName and NO reviewerContact:
 * if public UI code tries to use them, TypeScript refuses to compile.
 */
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
  createdAt: string;
  isOlder: boolean; // true when the review is over 12 months old
};
