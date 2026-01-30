import mongoose, { Schema, Document } from "mongoose";

export interface ICategory extends Document {
  name: string;
  type: "income" | "expense" | "both";
  icon: string;
  color: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    type: {
      type: String,
      enum: ["income", "expense", "both"],
      default: "both",
    },
    icon: {
      type: String,
      default: "Tag",
    },
    color: {
      type: String,
      default: "#6366f1",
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

export default mongoose.model<ICategory>("Category", categorySchema);
