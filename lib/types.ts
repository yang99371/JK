export type TripItem = {
  id: string;
  trip_id: string;
  day_index: number;
  sort_order: number;
  time_slot: string | null;
  title: string | null;
  location: string | null;
  activity: string | null;
  cost: number | null;
  tip: string | null;
};

export type BudgetDetail = {
  transport: number;
  hotel: number;
  food: number;
  ticket: number;
  other: number;
  total: number;
};

export type Trip = {
  id: string;
  user_id: string;
  title: string;
  destination: string;
  start_date: string | null;
  days: number;
  people: number;
  budget: number | null;
  tags: string[];
  preferences: string | null;
  summary: string | null;
  budget_json: BudgetDetail | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
};

export type TripWithItems = Trip & { trip_items: TripItem[] };

export type GenerateInput = {
  destination: string;
  startDate: string;
  days: number;
  people: number;
  budget: number;
  tags: string[];
  preferences?: string;
};

export type AiTrip = {
  title: string;
  summary: string;
  days: {
    day: number;
    theme: string;
    items: {
      time: string;
      title: string;
      location: string;
      activity: string;
      cost: number;
      tip: string;
    }[];
  }[];
  budget: BudgetDetail;
  tips: string[];
};
