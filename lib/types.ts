export type UserRole = "client" | "photographer" | "admin"

export interface User {
  id: string
  email: string
  fullname?: string
  role: UserRole
  avatar?: string
  createdAt: Date
  phoneNumber: string
  preferredLocale: string
  timezone: string
  countryCode: string
  preferredCurrency: string
  profile_image_url?: string
}

export interface users {
   id: string
  email: string
  fullname:string;
  role:string;
  profile_image_url:string;
  
}

export interface PhotographerProfile {
  id: string
  userId: string
  bio: string
  fullname:string;
  specialties: string[]
  location: string
  hourlyRateMinor: string
  currencyCode: string
  rating: number
  reviewCount?: number
  portfolioImages: string[];
  profile_image_url:string;
  availability: boolean;
}

export interface profiles{
  id:string;
  userId:string;
  phoneNumber:string;
  imageUrl:string;
  bio:string;
  website:string;
  location:string;
  updatedAt:string;
}


export interface  portfolio {
  id:string;
  image_url:string;
  photographer_id:string;
  title:string;
  description:string;
  display_order:string;
}

export interface Booking {
  id: string
  clientId: string
  photographerId: string
  date: Date
  duration: number
  location: string
  type: string
  status: "pending" | "confirmed" | "completed" | "cancelled"
  totalPriceMinor: string
  currencyCode: string
  notes?: string
}

export interface Review {
  id: string
  bookingId: string
  clientId: string
  photographerId: string
  rating: number
  comment: string
  createdAt: Date
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: Date;
  read: boolean;
}

export interface Job {
  id: string
  clientId: string
  title: string
  description: string
  location: string
  category: string
  date: Date
  durationHours: number
  totalPriceMinor: string
  currencyCode: string
  status: "open" | "filled" | "cancelled" | "completed"
  createdAt: Date
}

export interface JobApplication {
  id: string;
  jobId: string;
  photographerId: string;
  message: string;
  bidAmountMinor: string | null;
  currencyCode: string | null;
  status: "pending" | "accepted" | "rejected";
  isRead: boolean;
  created_at: Date;
  jobs:Job;
}

export type WebsiteContent = {
  theme: {
    primaryColor: string;
    backgroundColor: string;
    textColor: string;
    fontFamily: "sans" | "serif";
  };

  sections: {
    hero: {
      enabled: boolean;
      heading: string;
      description: string;
      ctaText: string;
      imagePortfolioId: string | null;
    };

    about: {
      enabled: boolean;
      biography: string;
      imagePortfolioId: string | null;
    };

    portfolio: {
      enabled: boolean;
      title: string;
      portfolioItemIds: string[];
    };

    services: {
      enabled: boolean;
      serviceIds: string[];
    };

    testimonials: {
      enabled: boolean;
    };

    contact: {
      enabled: boolean;
      email: string;
      phone: string | null;
      instagram: string | null;
    };
  };

  sectionOrder: (
    | "hero"
    | "about"
    | "portfolio"
    | "services"
    | "testimonials"
    | "contact"
  )[];
};