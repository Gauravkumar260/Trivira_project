// Refactored to use mock data for frontend-only build
import { Review, mockReviews } from '@/data/reviews';

export interface CreateReviewData {
  name: string;
  rating: number;
  title: string;
  comment: string;
}

const STORAGE_KEY = 'trivira_reviews';

// Simulate network delay
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const getStoredReviews = (): Review[] | null => {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch (e) {
    console.error('Failed to parse reviews from local storage', e);
    return null;
  }
};

const setStoredReviews = (reviews: Review[]) => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
};

export const getReviews = async (): Promise<Review[]> => {
  await delay(500); // Simulate loading

  const stored = getStoredReviews();
  if (stored) {
    return stored;
  }

  // Return a copy to avoid mutation issues if we were manipulating it in memory
  return [...mockReviews];
};

export const createReview = async (data: CreateReviewData): Promise<Review> => {
  await delay(800); // Simulate API call
  const newReview: Review = {
    _id: Math.random().toString(36).substr(2, 9),
    ...data,
    createdAt: new Date().toISOString(),
  };
  
  const currentReviews = getStoredReviews() || [...mockReviews];
  const updatedReviews = [...currentReviews, newReview];
  setStoredReviews(updatedReviews);

  return newReview;
};
