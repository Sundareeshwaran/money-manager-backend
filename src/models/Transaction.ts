import mongoose, { Schema, Document, Types } from "mongoose";

export interface ITransaction extends Document {
  amount: number;
  type: "income" | "expense";
  category: Types.ObjectId;
  account: Types.ObjectId;
  division: "office" | "personal";
  description: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
}

const transactionSchema = new Schema<ITransaction>(
  {
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    type: {
      type: String,
      enum: ["income", "expense"],
      required: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    account: {
      type: Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },
    division: {
      type: String,
      enum: ["office", "personal"],
      default: "personal",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
);

// Virtual to check if transaction is editable (within 12 hours)
transactionSchema.virtual("isEditable").get(function () {
  const twelveHoursAgo = new Date(Date.now() - 12 * 60 * 60 * 1000);
  return this.createdAt > twelveHoursAgo;
});

// Include virtuals when converting to JSON
transactionSchema.set("toJSON", { virtuals: true });
transactionSchema.set("toObject", { virtuals: true });

export default mongoose.model<ITransaction>("Transaction", transactionSchema);
