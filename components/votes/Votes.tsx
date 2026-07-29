"use client";
import React, { use } from "react";
import Image from "next/image";
import { formatNumber } from "@/lib/utils";
import { useSession } from "next-auth/react";
import { toast } from "@/hooks/use-toast";
import { createVote } from "@/lib/actions/vote.action";

interface VotesProps {
  upvotes: number;
  downvotes: number;

  targetType: "question" | "answer";
  targetId: string;
  hasVotedPromise: Promise<ActionResponse<HasVotedResponse>>;
}

const Votes = ({
  upvotes,
  downvotes,
  targetType,
  targetId,
  hasVotedPromise,
}: VotesProps) => {
  const session = useSession();
  const userId = session.data?.user?.id;

  const { success, data } = use(hasVotedPromise);

  const [isLoading, setIsLoading] = React.useState(false);
  const { hasUpvoted, hasDownvoted } = data || {  };

  const handleVote = async (voteType: "upvote" | "downvote") => {
    if (!userId)
      return toast({
        title: "You need to be logged in to vote",
        description: "Please login to vote",
        variant: "destructive",
      });
    setIsLoading(true);

    try {
        const result = await createVote({
            targetId,targetType,voteType
        })
        if(!result.success){
        return toast({
            title: "failed to vote",
            description: result.error?.message || "Failed to register vote",
            variant: "destructive",
        })
        }

      const successMessage =
        voteType === "upvote"
          ? `Upvote ${!hasUpvoted ? "added" : "removed"} successfully`
          : `Downvote ${!hasDownvoted ? "added" : "removed"} successfully`;
    
        toast({
            title:successMessage,
            description:`Your ${voteType} has been ${!hasUpvoted ? "added" : "removed"} successfully`,
        })
        } catch (error) {
      toast({
        title: "Something went wrong",
        description: "Your vote was not registered. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-center gap-2.5">
      <div className="flex-center gap-1.5">
        <Image
          src={success &&hasUpvoted ? "/icons/upvoted.svg" : "/icons/upvote.svg"}
          alt="upvote icon"
          width={18}
          height={18}
          className={`cursor-pointer ${isLoading && "opacity-50"}`}
          aria-label="upvote button"
          onClick={() => !isLoading && handleVote("upvote")}
        />
        <div className="flex-center background-light700_dark400 min-w-5 rounded-sm p-1">
          <p className="subtle-medium text-dark400_light900">
            {formatNumber(upvotes)}
          </p>
        </div>
      </div>

      <div className="flex-center gap-1.5">
        <Image
          src={success && hasDownvoted ? "/icons/downvoted.svg" : "/icons/downvote.svg"}
          alt="downvote icon"
          width={18}
          height={18}
          className={`cursor-pointer ${isLoading && "opacity-50"}`}
          aria-label="downvote button"
          onClick={() => !isLoading && handleVote("downvote")}
        />
        <div className="flex-center background-light700_dark400 min-w-5 rounded-sm p-1">
          <p className="subtle-medium text-dark400_light900">
            {formatNumber(downvotes)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Votes;
