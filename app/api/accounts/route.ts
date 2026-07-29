import Account from "@/database/account.model";

import handleError from "@/lib/handlers/error";
import { ForbiddenError, ValidationError } from "@/lib/http-errors";
import dbConnect from "@/lib/mongoose";
import { AccountSchema, UserSchema } from "@/lib/validations";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    await dbConnect();
    const accounts = await Account.find();
    return NextResponse.json(
      {
        success: true,
        data: accounts,
      },
      { status: 200 },
    );
  } catch (error) {
    return handleError(error, "api") as APIErrorResponse;
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const body = await request.json();
    const validatedData = AccountSchema.safeParse(body);
    if (!validatedData.success) {
      throw new ValidationError(validatedData.error.flatten().fieldErrors);
    }
    const {  name,userId,provider,providerAccountId } = validatedData.data;

    const existingAccount = await Account.findOne({
        provider:validatedData.data.provider,
        providerAccountId: validatedData.data.providerAccountId,
     });
    if (existingAccount) {
      throw new ForbiddenError("An account with the same provider and provider already exists ");
    }
   

    const newAccount = await Account.create(validatedData);
    return NextResponse.json(
      {
        success: true,
        data: newAccount,
      },
      { status: 201 },
    );
  } catch (error) {
    return handleError(error, "api") as APIErrorResponse;
  }
}
