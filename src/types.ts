export interface WaterLog {
  id: string;
  amount: number; // in ml
  timestamp: number;
}

export interface UserSettings {
  dailyGoal: number; // in ml
  reminderEnabled: boolean;
  reminderInterval: number; // in minutes
  weight: number; // in kg (optional for goal calculation)
}

export interface AppState {
  logs: WaterLog[];
  settings: UserSettings;
}
