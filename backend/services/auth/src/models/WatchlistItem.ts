import mongoose from "mongoose";

export interface IAsteroidData {
  fullName?: string;
  shortName?: string;
  neo?: boolean;
  pha?: boolean;
  orbitClass?: { name: string; code: string };
  orbit?: {
    periodDays?: number;
    moid?: number;
    elements?: Record<string, { value: number; unit: string | null }>;
  };
  physPar?: Record<string, number | string | null>;
  caData?: Array<{
    date: string;
    distAu: number;
    distKm: number;
    vRelKmS: number;
    body: string;
  }>;
  moidAu?: number | null;
}

export interface IWatchlistItem {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  designation: string;
  name: string;
  asteroidData?: IAsteroidData;
  addedAt: Date;
}

const watchlistItemSchema = new mongoose.Schema<IWatchlistItem>(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    designation: { type: String, required: true },
    name: { type: String, required: true },
    asteroidData: { type: mongoose.Schema.Types.Mixed },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

watchlistItemSchema.index({ userId: 1, designation: 1 }, { unique: true });

export const WatchlistItem = mongoose.model<IWatchlistItem>("WatchlistItem", watchlistItemSchema);
