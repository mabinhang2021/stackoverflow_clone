import { model, models, Schema, Document, Types } from "mongoose";

export interface IAccount {
  name: string;
  image?: string;
  email: string;
  password?: string;
  provider: string;
  providerAccountId: string;
  userId: Types.ObjectId;
}

export interface IAccountDoc extends IAccount, Document{}

const AccountSchema = new Schema<IAccount>(
  {
    name: { type: String, required: true },
    image: { type: String },

    password: { type: String },
    provider: { type: String, required: true },
    providerAccountId: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true },
);

const Account = models?.Account || model<IAccount>("Account", AccountSchema);

export default Account;
