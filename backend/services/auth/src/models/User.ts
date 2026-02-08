import mongoose from "mongoose";

export interface IUser {
  _id: mongoose.Types.ObjectId;
  googleId: string;
  email: string;
  name: string;
  createdAt: Date;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    googleId: { type: String, required: true, unique: true },
    email: { type: String, required: true, default: "" },
    name: { type: String, required: true, default: "" },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

export const User = mongoose.model<IUser>("User", userSchema);
