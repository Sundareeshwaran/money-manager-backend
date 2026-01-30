import mongoose, { Schema, Document } from "mongoose";

export interface IAccount extends Document {
  name: string;
  type: "cash" | "bank" | "wallet";
  balance: number;
  icon: string;
  color: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const accountSchema = new Schema<IAccount>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["cash", "bank", "wallet"],
      required: true,
    },
    balance: {
      type: Number,
      default: 0,
    },
    icon: {
      type: String,
      default: "Wallet",
    },
    color: {
      type: String,
      default: "#10b981",
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model<IAccount>("Account", accountSchema);
