/** One review as a profile lists it: who gave it, for which order, and what they said. */
export interface ReceivedReview {
  /** The review itself (client reviews only; a partner's rating of a client has none). */
  reviewId?: string;
  /** Whether clients see it; an admin can hide a client review. */
  isPublic?: boolean;
  orderId: string;
  referenceCode: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  fromName: string | null;
}

/** GET /partner-review/me/received: the signed-in person's profile summary. */
export interface MyReviews {
  /** 0 before the first review. */
  rating: number;
  count: number;
  reviews: ReceivedReview[];
  completedOrders: number;
  /** Client: what they spent on completed orders. Partner and specialist: income after the platform's commission. */
  totalAmount: number;
}
