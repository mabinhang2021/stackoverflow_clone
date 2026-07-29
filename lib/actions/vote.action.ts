"use server";
import action from "../handlers/action";
import handleError from "../handlers/error";
import mongoose, { ClientSession } from "mongoose";

import {
  CreateVoteSchema,
  HasVotedSchema,
  UpdateVoteCountSchema,
} from "../validations";
import { Answer, Question, Vote } from "@/database";
import { revalidatePath } from "next/cache";
import ROUTES from "@/constants/routes";
import { after } from "next/server";
import { createInteraction } from "./interaction.action";

export async function updateVoteCount(
  params: UpdateVoteCountParams,
  session?: ClientSession,
): Promise<ActionResponse> {
  const validationResult = await action({
    params,
    schema: UpdateVoteCountSchema,
  });

  if (validationResult instanceof Error)
    return handleError(validationResult) as ErrorResponse;

  const { targetId, voteType, targetType, change } = validationResult.params!;

  const Model = targetType === "question" ? Question : Answer;

  const voteField = voteType === "upvote" ? "upvotes" : "downvotes";

  try {
    const result = await Model.findByIdAndUpdate(
      targetId,
      { $inc: { [voteField]: change } },
      { new: true, session },
    );
    if (!result) {
      return handleError(
        new Error(`Failed to update vote count`),
      ) as ErrorResponse;
    }
    return { success: true, data: result };
  } catch (error) {
    return handleError(error) as ErrorResponse;
  }
}

export async function createVote(
  params: CreateVoteParams,
): Promise<ActionResponse> {
  const validationResult = await action({
    params,
    schema: CreateVoteSchema,
    authorize: true,
  });

  if (validationResult instanceof Error)
    return handleError(validationResult) as ErrorResponse;

  const { targetId, voteType, targetType } = validationResult.params!;
  const userId = validationResult.session?.user?.id;

  if (!userId)
    return handleError(new Error("User not authenticated")) as ErrorResponse;

  const session = await mongoose.startSession();

  session.startTransaction();

  try {
    const Model = targetType === "question" ? Question : Answer;

    const contentDoc = await Model.findById(targetId).session(session);
    if (!contentDoc) throw new Error("Content not found");

    const contentAuthorId = contentDoc.author.toString();
    const existingVote = await Vote.findOne({
      author: userId,
      actionId: targetId,
      actionType: targetType,
    }).session(session);
    if (existingVote) {
      if (existingVote.voteType === voteType) {
        //if the user has already voted with the same type, remove the vote
        await Vote.deleteOne({ _id: existingVote._id }).session(session);
        await updateVoteCount(
          { targetId, voteType, targetType, change: -1 },
          session,
        );
      } else {
        //if the user has already voted with a different type, update the vote
        await Vote.findByIdAndUpdate(
          existingVote._id,
          { voteType },
          { new: true, session },
        );
        await updateVoteCount(
          { targetId, voteType:existingVote.voteType, targetType, change: -1 },
          session,
        );
        await updateVoteCount(
          { targetId, voteType, targetType, change: 1 },
          session,
        );
      }
    } else {
      //if the user has not voted yet, create a new vote
      await Vote.create(
        [
          {
            author: userId,
            actionId: targetId,
            actionType: targetType,
            voteType,
          },
        ],
        { session },
      );
      await updateVoteCount(
        { targetId, voteType, targetType, change: 1 },
        session,
      );
    }

    after(async () => {
      await createInteraction({
        action: voteType,
        actionId: targetId,
        actionTarget: targetType,
        authorId: contentAuthorId,
      });
    });
    await session.commitTransaction();
    session.endSession();
    revalidatePath(ROUTES.QUESTION(targetId));
    return { success: true };
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    return handleError(error) as ErrorResponse;
  } finally {
    await session.endSession();
  }
}

export async function hasVoted(
  params: HasVotedParams,
): Promise<ActionResponse<HasVotedResponse>> {
  const validationResult = await action({
    params,
    schema: HasVotedSchema,
    authorize: true,
  });
  if (validationResult instanceof Error)
    return handleError(validationResult) as ErrorResponse;

  const { targetId, targetType } = validationResult.params!;
  const userId = validationResult.session?.user?.id;

  if (!userId)
    return handleError(new Error("User not authenticated")) as ErrorResponse;

  try {
    const existingVote = await Vote.findOne({
      author: userId,
      actionId: targetId,
      actionType: targetType,
    });
    if (!existingVote) {
      return {
        success: false,
        data: {
          hasUpvoted: false,
          hasDownvoted: false,
        },
      };
    }
    return {
      success: true,
      data: {
        hasUpvoted: existingVote?.voteType === "upvote" || false,
        hasDownvoted: existingVote?.voteType === "downvote" || false,
      },
    };
  } catch (error) {
    return handleError(error) as ErrorResponse;
  }
}
